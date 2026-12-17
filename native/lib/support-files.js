'use strict';
// Only inert document/data files are accepted. Never render arbitrary HTML/SVG.
const MAX_FILE_BYTES=1250000;
const MAX_FILES=2;
const MAX_TOTAL_BYTES=2500000;
const MIME=Object.freeze({
 png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',
 pdf:'application/pdf',txt:'text/plain',csv:'text/csv',tsv:'text/tab-separated-values',
 json:'application/json',md:'text/markdown',log:'text/plain',sql:'text/plain',py:'text/plain',
 js:'text/plain',r:'text/plain',do:'text/plain',sps:'text/plain',xml:'text/plain',
 yaml:'text/plain',yml:'text/plain',ipynb:'application/json',
 xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 xls:'application/vnd.ms-excel',xlsm:'application/vnd.ms-excel.sheet.macroEnabled.12',
 ods:'application/vnd.oasis.opendocument.spreadsheet',
 docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 doc:'application/msword',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 sav:'application/octet-stream',dta:'application/octet-stream'
});
const IMAGES=new Set(['png','jpg','jpeg','webp','gif']);
const TEXT=new Set(['txt','csv','tsv','json','md','log','sql','py','js','r','do','sps','xml','yaml','yml','ipynb']);
function err(message) { const e=new Error(message);e.status=400;e.code='BAD_ATTACHMENT';throw e; }
function cleanFileName(value){
 if(typeof value!=='string'||!value.trim()||value.length>8192)err('Tên tệp đính kèm không hợp lệ.');
 const raw=value.normalize('NFC').replace(/^.*[\\/]/,'').replace(/[\u0000-\u001f\u007f<>:"|?*]/g,'_').trim();
 const dot=raw.lastIndexOf('.');
 if(dot<1||dot===raw.length-1||raw.startsWith('.'))err('Tên tệp cần có phần mở rộng hợp lệ.');
 const ext=raw.slice(dot).toLowerCase();
 if(!/^\.[a-z0-9]{1,10}$/.test(ext))err('Định dạng tệp không hợp lệ.');
 const stem=raw.slice(0,dot);
 const name=(stem.length>105?stem.slice(0,76)+'…'+stem.slice(-16):stem)+ext;
 if(!name||name.length>140)err('Tên tệp không hợp lệ.');
 return name;
}
function validMagic(buf,ext){
 if(ext==='png')return buf.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
 if(ext==='jpg'||ext==='jpeg')return buf.length>=3&&buf[0]===0xff&&buf[1]===0xd8&&buf[2]===0xff;
 if(ext==='gif')return ['GIF87a','GIF89a'].includes(buf.subarray(0,6).toString('ascii'));
 if(ext==='webp')return buf.subarray(0,4).toString('ascii')==='RIFF'&&buf.subarray(8,12).toString('ascii')==='WEBP';
 if(ext==='pdf')return buf.subarray(0,5).toString('ascii')==='%PDF-';
 if(['xlsx','xlsm','docx','pptx','ods'].includes(ext))return buf.subarray(0,2).toString('ascii')==='PK';
 if(ext==='xls'||ext==='doc')return buf.subarray(0,8).equals(Buffer.from('d0cf11e0a1b11ae1','hex'));
 return true;
}
function normalizeAttachments(value) {
 if(value==null)return [];
 if(!Array.isArray(value)||value.length>MAX_FILES)err('Mỗi tin nhắn được đính kèm tối đa 2 tệp.');
 let total=0;
 return value.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))err('Tệp đính kèm không hợp lệ.');
  const name=cleanFileName(item.name);
  const ext=name.split('.').pop().toLowerCase();
  if(!Object.prototype.hasOwnProperty.call(MIME,ext))err('Định dạng .'+ext+' chưa được hỗ trợ. Không nhận tệp thực thi hoặc HTML/SVG.');
  if(typeof item.data!=='string'||item.data.length<4||item.data.length>Math.ceil(MAX_FILE_BYTES*4/3)+10||
     !/^[A-Za-z0-9+/]+={0,2}$/.test(item.data)||item.data.length%4!==0)err('Dữ liệu tệp không hợp lệ hoặc quá lớn.');
  const bytes=Buffer.from(item.data,'base64');
  if(!bytes.length||bytes.length>MAX_FILE_BYTES||bytes.toString('base64')!==item.data)
    err('Tệp vượt giới hạn 1,25 MB hoặc không hợp lệ.');
  if(!validMagic(bytes,ext))err('Định dạng thực tế của '+name+' không khớp phần mở rộng.');
  total+=bytes.length;if(total>MAX_TOTAL_BYTES)err('Tổng kích thước tệp vượt quá 2,5 MB.');
  let preview='';
  if(typeof item.preview==='string'){
    preview=item.preview.slice(0,12000).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim();
  }
  if(TEXT.has(ext)){
    if(!preview)preview=bytes.toString('utf8').slice(0,12000);
  }else if(!['xlsx','xls','xlsm','ods'].includes(ext)){preview='';}
  return {name,mime:MIME[ext],ext,size:bytes.length,bytes,preview};
 });
}
function isImage(mime){return Object.values(MIME).includes(mime)&&mime.startsWith('image/');}
function allowedNames(){return Object.keys(MIME).map(x=>'.'+x).join(',');}
module.exports={MIME,IMAGES,TEXT,MAX_FILE_BYTES,MAX_FILES,MAX_TOTAL_BYTES,
  cleanFileName,normalizeAttachments,isImage,allowedNames};
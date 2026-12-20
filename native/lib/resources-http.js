'use strict';
const auth=require('./auth');
const resources=require('./resources');
function error(res,e){
 const known=e instanceof resources.ResourceError;
 const status=known?e.status:e?.status===401?401:503;
 if(status===503)console.error('[PandaStudy resources]',e?.code||'UNAVAILABLE');
 return res.status(status).json({ok:false,code:known?e.code:status===401?'LOGIN_REQUIRED':'RESOURCE_UNAVAILABLE',
  error:known?e.message:status===401?'Vui lòng đăng nhập Google để tiếp tục.':'Thư viện đang tạm gián đoạn. Vui lòng thử lại.'});
}
function body(req){
 if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))
  throw new resources.ResourceError(415,'JSON_REQUIRED','Chỉ nhận dữ liệu JSON.');
 if(req.headers.origin&&req.headers.origin!==auth.origin(req)||
    req.headers['sec-fetch-site']==='cross-site')
  throw new resources.ResourceError(403,'ORIGIN_REJECTED','Yêu cầu không cùng trang PandaStudy.');
 let data=req.body;
 if(typeof data==='string'){
  if(data.length>1050000)throw new resources.ResourceError(413,'TOO_LARGE','Gói dữ liệu lớn hơn giới hạn.');
  try{data=JSON.parse(data)}catch{throw new resources.ResourceError(400,'INVALID_JSON','JSON không hợp lệ.')}
 }
 if(!data||typeof data!=='object'||Array.isArray(data)||JSON.stringify(data).length>1050000)
  throw new resources.ResourceError(400,'INVALID_JSON','Dữ liệu không hợp lệ.');
 return data;
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({ok:false,error:'Phương thức không hỗ trợ.'})}
 try{
  const who=await auth.billingIdentity(req,res);
  const action=String(req.query?.action||'list');
  if(req.method==='GET'){
   if(action==='list')return res.json({ok:true,...await resources.list(who,{kind:req.query?.kind,review:req.query?.review==='1',mine:req.query?.mine==='1'}),isAdmin:resources.admin(who)});
   if(action==='inquiries')return res.json({ok:true,...await resources.listInquiries(who)});
   if(action==='myInquiries')return res.json({ok:true,...await resources.myInquiries(who)});
   if(action==='info')return res.json({ok:true,...await resources.downloadInfo(who,req.query?.id)});
   if(action==='chunk'){
    const buf=await resources.downloadChunk(who,req.query?.id,req.query?.index);
    res.setHeader('Content-Type','application/octet-stream');
    res.setHeader('Content-Length',String(buf.length));
    res.setHeader('Content-Disposition','attachment; filename="part.bin"');
    return res.status(200).end(buf);
   }
   throw new resources.ResourceError(400,'UNKNOWN_ACTION','Chức năng không tồn tại.');
  }
  const data=body(req);
  if(data.action==='begin')return res.status(201).json({ok:true,...await resources.beginUpload(who,data)});
  if(data.action==='chunk')return res.json({ok:true,...await resources.uploadChunk(who,data)});
  if(data.action==='finish')return res.json({ok:true,...await resources.finishUpload(who,data)});
  if(data.action==='moderate')return res.json({ok:true,...await resources.moderate(who,data)});
  if(data.action==='inquiry')return res.status(201).json({ok:true,...await resources.inquiry(who,data)});
  if(data.action==='reportTransfer')return res.json({ok:true,...await resources.reportTransfer(who,data)});
  if(data.action==='inquiryStatus')return res.json({ok:true,...await resources.updateInquiry(who,data)});
  throw new resources.ResourceError(400,'UNKNOWN_ACTION','Chức năng không tồn tại.');
 }catch(e){return error(res,e)}
};


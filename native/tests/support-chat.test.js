'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const support=require('../lib/support-chat');

test('administrator is a server-verified Google identity',()=>{
 const user={sub:'google-id-123',email:'TrangNguyen11850@gmail.com',email_verified:true};
 assert.equal(support.isAdmin(user),true);
 assert.equal(support.isAdmin({...user,email:'bennten008@gmail.com'}),true);
 const prior=process.env.BILLING_ADMIN_EMAILS;
 try{process.env.BILLING_ADMIN_EMAILS='trangnguyen11850@gmail.com';
  assert.equal(require('../lib/billing').isAdmin({...user,email:'bennten008@gmail.com'}),true);
 }finally{if(prior===undefined)delete process.env.BILLING_ADMIN_EMAILS;else process.env.BILLING_ADMIN_EMAILS=prior;}
 assert.equal(support.isAdmin({...user,email:'someone@example.com'}),false);
 assert.throws(()=>support.isAdmin({...user,email_verified:false}),/đăng nhập lại/);
 assert.throws(()=>support.isAdmin({...user,sub:''}),/đăng nhập lại/);
 assert.throws(()=>support.requireAdmin({...user,email:'regular@example.com'}),e=>e.status===403);
});

test('message validation rejects empty, dangerous and oversized messages',()=>{
 assert.equal(support.cleanMessage('  Xin chào\n  '),'Xin chào');
 assert.equal(support.cleanMessage('a\u0000b'),'ab');
 assert.throws(()=>support.cleanMessage(''),e=>e.status===400);
 assert.throws(()=>support.cleanMessage(42),e=>e.status===400);
 assert.throws(()=>support.cleanMessage('x'.repeat(3001)),e=>e.status===400);
});

test('presence tabs validate random-looking per-tab identifiers',()=>{
 assert.equal(support.cleanTabId('12345678-1234-1234-1234-123456789abc'),'12345678-1234-1234-1234-123456789abc');
 for(const bad of ['short','abc/def','',null])assert.throws(()=>support.cleanTabId(bad),e=>e.status===400);
});

test('chat API prohibits unauthenticated requests and blocks unsafe methods',async()=>{
 const api=require('../lib/support-chat-http');
 const result={statusCode:200,headers:{},response:null};
 const res={setHeader(k,v){result.headers[k]=v;},status(code){result.statusCode=code;return this;},json(body){result.response=body;return this;}};
 await api({method:'DELETE',headers:{}},res);
 assert.equal(result.statusCode,405);
 assert.equal(result.headers.Allow,'GET, POST');
});

test('Vercel Hobby routes support through existing billing function, not an extra serverless entrypoint',async()=>{
 const path=require('node:path');
 const fs=require('node:fs');
 const config=require('../vercel.json');
 const route=(config.rewrites||[]).find(x=>x.source==='/api/support-chat');
 assert.equal(route?.destination,'/api/billing?service=support');
 assert.equal(fs.existsSync(path.join(__dirname,'../api/support-chat.js')),false);
 const billingApi=require('../api/billing');
 const response={statusCode:200,headers:{},payload:null};
 const res={setHeader(k,v){response.headers[k]=v;},status(code){response.statusCode=code;return this;},json(body){response.payload=body;return this;}};
 await billingApi({method:'DELETE',query:{service:'support'},headers:{}},res);
 assert.equal(response.statusCode,405);
 assert.equal(response.headers.Allow,'GET, POST');
 const entries=fs.readdirSync(path.join(__dirname,'../api'),{withFileTypes:true});
 const total=entries.filter(e=>e.isFile() && e.name.endsWith('.js')).length+
   fs.readdirSync(path.join(__dirname,'../api/auth')).filter(n=>n.endsWith('.js')).length;
 assert.ok(total<=12,'Hobby has at most 12 serverless entrypoints, got '+total);
});

test('images and data files are validated before private storage',()=>{
 const files=require('../lib/support-files');
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(40,1)]);
 const csv=Buffer.from('variable,value\nV1,3\nV2,4','utf8');
 const attachments=files.normalizeAttachments([
  {name:'loi.png',data:png.toString('base64')},
  {name:'data.csv',data:csv.toString('base64'),preview:'variable,value\nV1,3'}
 ]);
 assert.equal(attachments.length,2);
 assert.equal(attachments[0].mime,'image/png');
 assert.equal(attachments[0].size,png.length);
 assert.equal(attachments[1].preview,'variable,value\nV1,3');
 const longName='A'.repeat(260)+'.png';
 const named=files.normalizeAttachments([{name:longName,data:png.toString('base64')}]);
 assert.equal(named[0].name.endsWith('.png'),true);
 assert.ok(named[0].name.length<140);
 assert.ok(named[0].name.includes('…'));
 assert.equal(files.isImage(attachments[0].mime),true);
 assert.throws(()=>files.normalizeAttachments([{name:'virus.exe',data:csv.toString('base64')}]),/chưa được hỗ trợ/);
 assert.throws(()=>files.normalizeAttachments([{name:'logo.svg',data:csv.toString('base64')}]),/chưa được hỗ trợ/);
 assert.throws(()=>files.normalizeAttachments([{name:'fake.png',data:csv.toString('base64')}]),/không khớp/);
 assert.throws(()=>files.normalizeAttachments([{name:'big.csv',data:Buffer.alloc(1250001,65).toString('base64')}]),/quá lớn|vượt/);
 assert.throws(()=>files.normalizeAttachments([
  {name:'a.csv',data:csv.toString('base64')},
  {name:'b.csv',data:csv.toString('base64')},
  {name:'c.csv',data:csv.toString('base64')}
 ]),/2 tệp/);
 assert.throws(()=>files.normalizeAttachments([{name:'bad.csv',data:'a@ba'}]),/không hợp lệ/);
});

test('Panda AI uses direct Gemini REST for image/PDF diagnosis and Groq for text', async()=>{
 const ai=require('../lib/support-ai');
 const png=Buffer.from('89504e470d0a1a0a','hex');
 const context={
  message:{id:'1',body:'Lỗi khi nhập CSV của tôi'},
  recent:[{sender_role:'user',body:'Mình tải file không được'}],
  attachments:[
   {file_name:'loi.png',mime_type:'image/png',size_bytes:png.length,content:png,preview:''},
   {file_name:'soso.pdf',mime_type:'application/pdf',size_bytes:8,content:Buffer.from('%PDF-1.5'),preview:''},
   {file_name:'bang.csv',mime_type:'text/csv',size_bytes:8,content:Buffer.from('a,b\n1,2'),preview:'a,b\n1,2'}
  ]
 };
 const envKeys=['GEMINI_API_KEY','GOOGLE_API_KEY','GROQ_API_KEY','PANDA_AI_PROVIDER'];
 const oldEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
 const previousFetch=global.fetch;
 try{
   for(const key of envKeys)delete process.env[key];
   assert.equal(ai.ready(),false);
   await assert.rejects(()=>ai.diagnose({},context),e=>e.code==='AI_KEY_MISSING');
   process.env.GEMINI_API_KEY='example-gemini-developer-api-key-safe-for-tests';
   assert.equal(ai.ready(),true);
   assert.equal(ai.info().supportsImages,true);
   let sent;
   global.fetch=async(url,opts)=>{
      sent={url,headers:opts.headers,body:JSON.parse(opts.body)};
      return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'**1. Nguyên nhân:** sai tên cột.'},{text:' **2. Kiểm tra:** tên Excel và Forms.'}]}}]})};
   };
   const response=await ai.diagnose({},context);
   assert.equal(response.provider,'gemini');
   assert.match(response.text,/Nguyên nhân/);
   assert(sent.url.includes('/models/gemini-3.5-flash-lite:generateContent'));
   assert.equal(sent.headers['x-goog-api-key'],process.env.GEMINI_API_KEY);
   assert.equal(sent.body.contents[0].role,'user');
   assert(sent.body.contents[0].parts.some(x=>x.inlineData&&x.inlineData.mimeType==='image/png'));
   assert(sent.body.contents[0].parts.some(x=>x.inlineData&&x.inlineData.mimeType==='application/pdf'));
   assert(!JSON.stringify(sent.body).includes('AI_GATEWAY_API_KEY'));
   global.fetch=async()=>({ok:false,status:403,json:async()=>({error:{status:'PERMISSION_DENIED'}})});
   await assert.rejects(()=>ai.diagnose({},context),e=>e.code.includes('GEMINI_403')&&/API.*từ chối/.test(e.message));
   delete process.env.GEMINI_API_KEY;
   process.env.GROQ_API_KEY='example-groq-developer-api-key-safe-for-tests';
   global.fetch=async(url,opts)=>{
      sent={url,headers:opts.headers,body:JSON.parse(opts.body)};
      return {ok:true,json:async()=>({choices:[{message:{content:'Kiểm tra đúng cột dữ liệu và tên câu hỏi.'}}]})};
   };
   const groq=await ai.diagnose({},context);
   assert.equal(groq.provider,'groq');
   assert.equal(groq.model,'openai/gpt-oss-20b');
   assert.equal(sent.url,'https://api.groq.com/openai/v1/chat/completions');
   assert.match(sent.headers.Authorization,/^Bearer /);
   assert.match(JSON.stringify(sent.body),/không có quyền xem trực tiếp/);
   assert(!JSON.stringify(sent.body).includes('inlineData'));
   assert.equal(ai.info().supportsImages,false);
   process.env.PANDA_AI_PROVIDER='gemini';
   assert.equal(ai.ready(),false,'Explicit Gemini selection must not silently send private data to Groq');
 } finally {
   global.fetch=previousFetch;
   for(const key of envKeys){
     if(oldEnv[key]===undefined)delete process.env[key];else process.env[key]=oldEnv[key];
   }
 }
});

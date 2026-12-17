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

test('Panda AI uses server-only credentials, reads images/PDF and formats practical guidance',async()=>{
 const ai=require('../lib/support-ai');
 const png=Buffer.from('89504e470d0a1a0a','hex');
 const context={
  message:{id:'1',body:'Lỗi import file'},
  recent:[{sender_role:'user',body:'Mình tải file không được'}],
  attachments:[
   {file_name:'screenshot.png',mime_type:'image/png',size_bytes:png.length,content:png,preview:''},
   {file_name:'bang.csv',mime_type:'text/csv',size_bytes:8,content:Buffer.from('a,b\n1,2'),preview:'a,b\n1,2'},
   {file_name:'ketqua.sav',mime_type:'application/octet-stream',size_bytes:3,content:Buffer.from('abc'),preview:''}
  ]
 };
 assert.equal(ai.ready({headers:{}}),false);
 const parts=ai.contentParts(context);
 assert(parts.some(x=>x.type==='image_url'&&x.image_url.url.startsWith('data:image/png;base64,')));
 assert(parts.some(x=>x.type==='text'&&x.text.includes('a,b')));
 assert(parts.some(x=>x.type==='text'&&x.text.includes('AI chưa trích xuất')));
 const original=global.fetch;
 const oldKey=process.env.AI_GATEWAY_API_KEY,oldOidc=process.env.VERCEL_OIDC_TOKEN;
 const oldVercel=process.env.VERCEL,oldVercelEnv=process.env.VERCEL_ENV;
 let apiCall;
 try{
  // A user-supplied x-vercel-oidc-token header is not trusted outside Vercel.
  const platformHeader='example.jwt-part.containing-token-over-30-characters';
  assert.equal(ai.ready({headers:{'x-vercel-oidc-token':platformHeader}}),false);
  // Vercel injects the OIDC header in live Functions, NOT process.env.
  process.env.VERCEL='1';process.env.VERCEL_ENV='production';
  assert.equal(ai.ready({headers:{'x-vercel-oidc-token':platformHeader}}),true);
  delete process.env.VERCEL;delete process.env.VERCEL_ENV;
  process.env.VERCEL_OIDC_TOKEN='local-verified-test-oidc-token-at-least-30-characters';
  global.fetch=async(_url,init)=>{
   apiCall={url:_url,body:JSON.parse(init.body)};
   return {ok:true,json:async()=>({choices:[{message:{content:'1. Kiểm tra tên cột, kiểm tra 2. Sửa ánh xạ'}}]})};
  };
  const response=await ai.diagnose({headers:{}},context);
  assert(response.text.includes('Kiểm tra'));
  assert.equal(apiCall.url,'https://ai-gateway.vercel.sh/v1/chat/completions');
  assert.equal(apiCall.body.model,'google/gemini-3-flash');
  assert(apiCall.body.messages.some(m=>m.role==='system'&&m.content.includes('Nguyên nhân')));
  global.fetch=async()=>({ok:false,status:403,json:async()=>({error:{code:'customer_verification_required'}})});
  await assert.rejects(()=>ai.diagnose({headers:{}},context),e=>
    e.code==='AI_CUSTOMER_VERIFICATION_REQUIRED'&&e.message.includes('phương thức thanh toán'));
  global.fetch=async()=>({ok:false,status:403,json:async()=>({error:{code:'model_access_denied'}})});
  await assert.rejects(()=>ai.diagnose({headers:{}},context),e=>
    e.code==='AI_UPSTREAM_403_model_access_denied'&&e.message.includes('quyền truy cập'));
 }finally{
  global.fetch=original;
  if(oldOidc===undefined)delete process.env.VERCEL_OIDC_TOKEN;else process.env.VERCEL_OIDC_TOKEN=oldOidc;
  if(oldKey===undefined)delete process.env.AI_GATEWAY_API_KEY;else process.env.AI_GATEWAY_API_KEY=oldKey;
  if(oldVercel===undefined)delete process.env.VERCEL;else process.env.VERCEL=oldVercel;
  if(oldVercelEnv===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=oldVercelEnv;
 }
});

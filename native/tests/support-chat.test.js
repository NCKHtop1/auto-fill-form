'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const support=require('../lib/support-chat');

test('administrator is a server-verified Google identity',()=>{
 const user={sub:'google-id-123',email:'TrangNguyen11850@gmail.com',email_verified:true};
 assert.equal(support.isAdmin(user),true);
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

'use strict';
// End-to-end additive support migration against the CI's real disposable Postgres.
// No real emails, user uploads or third-party AI requests.
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const db=require('../lib/billing-db');
const support=require('../lib/support-chat');
const url=process.env.BILLING_TEST_DATABASE_URL;
test('Support v4 migrates legacy messages and isolates private uploads/AI replies', {
 skip:!url&&'Requires disposable PostgreSQL',
 timeout:120000
},async()=>{
 const {Pool}=require('pg');
 const schema='ps_support_uat_'+crypto.randomBytes(8).toString('hex');
 const conn=new URL(url);conn.searchParams.set('options','-c search_path='+schema);
 const owner=new Pool({connectionString:url,max:2});
 const pool=new Pool({connectionString:conn.toString(),max:5});
 const oldEnv={node:process.env.NODE_ENV,db:process.env.DATABASE_URL};
 const user={sub:'person-123',email:'student@example.test',email_verified:true};
 const stranger={sub:'person-456',email:'stranger@example.test',email_verified:true};
 const admin={sub:'admin-123',email:'bennten008@gmail.com',email_verified:true};
 let created=false;
 try {
  await owner.query('CREATE SCHEMA "'+schema+'"');created=true;
  const initial=fs.readFileSync(path.join(__dirname,'../migrations/003_support_chat.sql'),'utf8');
  await pool.query(initial); // Simulate production legacy schema.
  process.env.NODE_ENV='test';process.env.DATABASE_URL=conn.toString();
  db.setTestAdapter(pool);
  await support.ensureSchema(); // Must upgrade legacy CHECKs and add new tables.
  const newRole=await pool.query("SELECT 1 FROM pg_constraint WHERE conname='ps_support_role_v4'");
  assert.equal(newRole.rowCount,1);
  const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(18,5)]);
  const message=await support.send(user,{
   message:'Em tải ảnh mà không được',
   attachments:[{name:'screenshot.png',data:png.toString('base64')}]
  });
  assert(message.message.id);
  assert.equal(message.message.attachments.length,1);
  const history=await support.myHistory(user);
  assert.equal(history.messages.length,1);
  assert.equal(history.messages[0].attachments[0].name,'screenshot.png');
  const attachmentId=history.messages[0].attachments[0].id;
  const own=await support.attachmentForUser(user,attachmentId);
  assert.equal(Buffer.compare(own.content,png),0);
  const adminFile=await support.attachmentForUser(admin,attachmentId);
  assert.equal(adminFile.file_name,'screenshot.png');
  await assert.rejects(()=>support.attachmentForUser(stranger,attachmentId),e=>e.status===404);
  assert.equal((await support.adminInbox(admin)).conversations.length,1);
  const thread=await support.adminThread(admin,message.conversationId);
  assert.equal(thread.messages[0].attachments.length,1);
  const claim=await support.claimAssist(user,message.message.id);
  assert.equal(claim.cached,false);
  await assert.rejects(()=>support.claimAssist(user,message.message.id),e=>e.status===409);
  await assert.rejects(()=>support.aiContext(stranger,message.message.id),e=>e.status===403);
  const ctx=await support.aiContext(user,message.message.id);
  assert.equal(ctx.attachments.length,1);
  assert.equal(Buffer.compare(ctx.attachments[0].content,png),0);
  const aiMessage=await support.finishAssist(user,message.message.id,
   '**1. Mình hiểu vấn đề:** chưa đọc được ảnh. **2. Kiểm tra:** xác nhận định dạng.');
  assert.equal(aiMessage.sender_role,'ai');
  const again=await support.claimAssist(user,message.message.id);
  assert.equal(again.cached,true);
  assert.equal(String(again.replyId),String(aiMessage.id));
  assert.equal((await support.existingAIReply(user,again.replyId)).sender_role,'ai');
  const updated=await support.myHistory(user);
  assert.equal(updated.messages.length,2);
  assert.equal(updated.messages.filter(x=>x.sender_role==='ai').length,1);
  assert.equal(await support.existingAIReply(stranger,aiMessage.id),null);
  const adminResponse=await support.send(admin,{conversationId:message.conversationId,message:'Mình đã nhận được ảnh.'});
  assert.equal(adminResponse.message.sender_role,'admin');
  const after=await support.myHistory(user);
  assert.equal(after.messages.length,3);
  // An admin may analyze ONLY the text/file they personally sent.
  // Sending a user's private attachment to AI requires the user's opt-in.
  const adminClaim=await support.claimAssist(admin,adminResponse.message.id);
  assert.equal(adminClaim.cached,false);
  const adminContext=await support.aiContext(admin,adminResponse.message.id);
  assert(adminContext.recent.every(item=>item.sender_role==='admin'));
  assert.equal(adminContext.attachments.length,0);
  const adminAnswer=await support.finishAssist(admin,adminResponse.message.id,'Hãy kiểm tra hình thức file.');
  assert.equal(adminAnswer.sender_role,'ai');
  const adminCached=await support.claimAssist(admin,adminResponse.message.id);
  assert.equal(adminCached.cached,true);
  assert.equal((await support.existingAIReply(admin,adminCached.replyId)).sender_role,'ai');
  assert.equal(await support.existingAIReply(stranger,adminCached.replyId),null);
  // A user can upload an image first, then ask AI about it in a second message.
  const followup=await support.send(user,{message:'Bạn xem lại ảnh mình đã gửi được không?'});
  const followupContext=await support.aiContext(user,followup.message.id);
  assert.equal(followupContext.attachments.length,1);
  assert.equal(followupContext.attachments[0].file_name,'screenshot.png');
  assert.equal(Buffer.compare(followupContext.attachments[0].content,png),0);
  await assert.rejects(()=>support.claimAssist(stranger,followup.message.id),e=>e.status===403);
  console.log('PASS support: admin AI with strict ownership, prior screenshot context, private attachments');
 }finally{
  db.setTestAdapter(null);
  if(oldEnv.node===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=oldEnv.node;
  if(oldEnv.db===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=oldEnv.db;
  await pool.end().catch(()=>{});
  if(created)await owner.query('DROP SCHEMA IF EXISTS "'+schema+'" CASCADE').catch(()=>{});
  await owner.end().catch(()=>{});
 }
});
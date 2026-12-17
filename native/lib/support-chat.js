'use strict';

/**
 * PandaStudy live support: durable, private 1:1 conversations in the existing
 * PostgreSQL database. Admin authority is derived from a verified Google
 * identity server-side, never from the email supplied by a browser.
 */
const db = require('./billing-db');
const auth = require('./auth');
const files = require('./support-files');
const ADMIN_EMAIL = 'trangnguyen11850@gmail.com';
const ADMIN_EMAILS = new Set([ADMIN_EMAIL, 'bennten008@gmail.com']);
const HEARTBEAT_TTL_SECONDS = 85;
const MAX_MESSAGE_LENGTH = 3000;
let schemaPromise;

class SupportError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
function fail(status, code, message) { throw new SupportError(status, code, message); }
function verified(user) {
  if (!user || user.email_verified !== true || typeof user.sub !== 'string' ||
      !user.sub || user.sub.length > 255 || typeof user.email !== 'string' ||
      user.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email))
    fail(401, 'SIGN_IN_REQUIRED', 'Hãy đăng nhập lại bằng tài khoản Google đã xác minh.');
  return {sub:user.sub, email:user.email.toLowerCase(), email_verified:true};
}
function isAdmin(user) { return !!user && ADMIN_EMAILS.has(verified(user).email); }
function requireAdmin(user) {
  if (!isAdmin(user)) fail(403, 'ADMIN_ONLY', 'Chỉ quản trị viên PandaStudy có quyền truy cập hộp thư.');
}

// This schema is fully additive and isolated from billing. In serverless
// environments, a transactional advisory lock prevents concurrent initial
// requests from racing through CREATE TABLE. The migration is also documented
// in migrations/003_support_chat.sql for controlled DBA deployments.
const schema = [
  'CREATE TABLE IF NOT EXISTS ps_support_conversations (' +
    'id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, ' +
    'user_sub VARCHAR(255) NOT NULL UNIQUE, ' +
    'user_email VARCHAR(254) NOT NULL, ' +
    'created_at TIMESTAMPTZ NOT NULL DEFAULT now(), ' +
    'updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), ' +
    'last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(), ' +
    'last_admin_read_at TIMESTAMPTZ, last_user_read_at TIMESTAMPTZ)',
  'CREATE TABLE IF NOT EXISTS ps_support_messages (' +
    'id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, ' +
    'conversation_id BIGINT NOT NULL REFERENCES ps_support_conversations(id) ON DELETE CASCADE, ' +
    'sender_sub VARCHAR(255) NOT NULL, sender_role VARCHAR(8) NOT NULL ' +
    "CHECK (sender_role IN ('user','admin','ai')), " +
    'body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 8000), ' +
    'created_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE INDEX IF NOT EXISTS ps_support_messages_room_idx ON ps_support_messages(conversation_id,id DESC)',
  'CREATE INDEX IF NOT EXISTS ps_support_messages_sender_idx ON ps_support_messages(sender_sub,created_at DESC)',
  'CREATE INDEX IF NOT EXISTS ps_support_conversations_recent_idx ON ps_support_conversations(last_message_at DESC)',
  'CREATE TABLE IF NOT EXISTS ps_support_admin_tabs (' +
    'tab_id VARCHAR(64) PRIMARY KEY, admin_sub VARCHAR(255) NOT NULL, ' +
    'heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE INDEX IF NOT EXISTS ps_support_admin_tabs_active_idx ON ps_support_admin_tabs(heartbeat_at DESC)',
  // Incremental migration for databases that already have user/admin chat.
  "DO $upgrade$ BEGIN " +
   "IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() " +
   "AND table_name='ps_support_messages' AND column_name='body' AND character_maximum_length IS NOT NULL) THEN " +
   "ALTER TABLE ps_support_messages ALTER COLUMN body TYPE TEXT; END IF; " +
   "IF EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_messages_sender_role_check') THEN " +
   "ALTER TABLE ps_support_messages DROP CONSTRAINT ps_support_messages_sender_role_check; END IF; " +
   "IF EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_messages_body_check') THEN " +
   "ALTER TABLE ps_support_messages DROP CONSTRAINT ps_support_messages_body_check; END IF; " +
   "IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_role_v4') THEN " +
   "ALTER TABLE ps_support_messages ADD CONSTRAINT ps_support_role_v4 CHECK(sender_role IN ('user','admin','ai')); END IF; " +
   "IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_body_v4') THEN " +
   "ALTER TABLE ps_support_messages ADD CONSTRAINT ps_support_body_v4 CHECK(length(trim(body)) BETWEEN 1 AND 8000); END IF; " +
   "END $upgrade$",
  'ALTER TABLE ps_support_messages ADD COLUMN IF NOT EXISTS reply_to_message_id BIGINT REFERENCES ps_support_messages(id) ON DELETE SET NULL',
  "CREATE UNIQUE INDEX IF NOT EXISTS ps_support_ai_reply_once_idx ON ps_support_messages(reply_to_message_id) WHERE sender_role='ai' AND reply_to_message_id IS NOT NULL",
  'CREATE TABLE IF NOT EXISTS ps_support_attachments (' +
    'id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, ' +
    'message_id BIGINT NOT NULL REFERENCES ps_support_messages(id) ON DELETE CASCADE, ' +
    'file_name VARCHAR(140) NOT NULL, mime_type VARCHAR(110) NOT NULL, ' +
    'size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 1250000), ' +
    'content BYTEA NOT NULL, preview TEXT NOT NULL DEFAULT \'\', ' +
    'created_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE INDEX IF NOT EXISTS ps_support_attachment_msg_idx ON ps_support_attachments(message_id)',
  'CREATE TABLE IF NOT EXISTS ps_support_ai_jobs (' +
    'message_id BIGINT PRIMARY KEY REFERENCES ps_support_messages(id) ON DELETE CASCADE, ' +
    'user_sub VARCHAR(255) NOT NULL, status VARCHAR(12) NOT NULL, attempts SMALLINT NOT NULL DEFAULT 1, ' +
    'started_at TIMESTAMPTZ NOT NULL DEFAULT now(), finished_at TIMESTAMPTZ, reply_message_id BIGINT)',
  'CREATE INDEX IF NOT EXISTS ps_support_ai_jobs_user_idx ON ps_support_ai_jobs(user_sub,started_at DESC)'
];
async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = db.transaction(async client => {
      await client.query('SELECT pg_advisory_xact_lock(2026121401)');
      for (const statement of schema) await client.query(statement);
    }).catch(err => { schemaPromise = null; throw err; });
  }
  return schemaPromise;
}
async function currentUser(req,res) {
  const user = await auth.billingIdentity(req,res);
  return verified(user);
}
function validId(value) {
  if (!/^\d{1,15}$/.test(String(value || ''))) fail(400,'BAD_CONVERSATION','Cuộc trò chuyện không hợp lệ.');
  return String(value);
}
function validBefore(value) {
  if (value == null || value === '') return null;
  return validId(value);
}
function cleanMessage(value) {
  if (typeof value !== 'string') fail(400,'BAD_MESSAGE','Vui lòng nhập nội dung tin nhắn.');
  const s = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
  if (!s || s.length > MAX_MESSAGE_LENGTH) fail(400,'BAD_MESSAGE','Tin nhắn cần có từ 1 đến 3.000 ký tự.');
  return s;
}
function cleanTabId(value) {
  const s = String(value || '');
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(s)) fail(400,'BAD_TAB','Không xác định được phiên trực tuyến.');
  return s;
}
async function online() {
  const r = await db.query(
    "SELECT EXISTS(SELECT 1 FROM ps_support_admin_tabs WHERE heartbeat_at > now() - interval '" +
    HEARTBEAT_TTL_SECONDS + " seconds') AS online"
  );
  return !!r.rows[0].online;
}
async function heartbeat(user,tabId,active) {
  requireAdmin(user);
  const tab = cleanTabId(tabId);
  if (active) {
    await db.query('INSERT INTO ps_support_admin_tabs(tab_id,admin_sub,heartbeat_at) VALUES ($1,$2,now()) ' +
      'ON CONFLICT(tab_id) DO UPDATE SET admin_sub=EXCLUDED.admin_sub,heartbeat_at=now()', [tab,user.sub]);
  } else {
    await db.query('DELETE FROM ps_support_admin_tabs WHERE tab_id=$1 AND admin_sub=$2', [tab,user.sub]);
  }
  return {online:await online()};
}
async function ownConversation(user) {
  const r=await db.query('SELECT id,user_email,last_message_at,last_admin_read_at,last_user_read_at ' +
    'FROM ps_support_conversations WHERE user_sub=$1',[user.sub]);
  return r.rows[0] || null;
}
async function messages(conversationId,before=null) {
  const values=[validId(conversationId)];
  let condition = 'conversation_id=$1';
  if(before) { values.push(validBefore(before)); condition+=' AND id < $2'; }
  const r=await db.query('SELECT m.id,m.sender_role,m.body,m.created_at, ' +
    "COALESCE((SELECT json_agg(json_build_object('id',a.id,'name',a.file_name,'mime',a.mime_type,'size',a.size_bytes) ORDER BY a.id) " +
    "FROM ps_support_attachments a WHERE a.message_id=m.id),'[]'::json) AS attachments " +
    'FROM ps_support_messages m WHERE ' + condition.replace('conversation_id=', 'm.conversation_id=').replace(' AND id <', ' AND m.id <') + ' ORDER BY m.id DESC LIMIT 81',values);
  const items=r.rows.slice(0,80).reverse();
  return {items,hasMore:r.rows.length>80};
}
async function myHistory(user,before) {
  const conversation=await ownConversation(user);
  if (!conversation) return {conversation:null,messages:[],hasMore:false,unread:0};
  const result=await messages(conversation.id,before);
  const unread=await db.query("SELECT count(*)::integer AS count FROM ps_support_messages " +
    "WHERE conversation_id=$1 AND sender_role='admin' AND " +
    "(created_at > $2::timestamptz OR $2::timestamptz IS NULL)",
    [conversation.id,conversation.last_user_read_at]);
  return {conversation:{id:conversation.id},messages:result.items,hasMore:result.hasMore,unread:unread.rows[0].count};
}
async function adminInbox(user) {
  requireAdmin(user);
  const r=await db.query(
    'SELECT c.id,c.user_email,c.last_message_at,c.created_at, ' +
    "COALESCE((SELECT count(*)::integer FROM ps_support_messages m WHERE m.conversation_id=c.id AND m.sender_role='user' " +
    'AND (c.last_admin_read_at IS NULL OR m.created_at > c.last_admin_read_at)),0) AS unread, ' +
    'last.body AS last_body,last.sender_role AS last_sender ' +
    'FROM ps_support_conversations c LEFT JOIN LATERAL ' +
    '(SELECT body,sender_role FROM ps_support_messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) last ON TRUE ' +
    'ORDER BY c.last_message_at DESC LIMIT 100'
  );
  return {conversations:r.rows,totalUnread:r.rows.reduce((s,x)=>s+(Number(x.unread)||0),0)};
}
async function adminThread(user,id,before) {
  requireAdmin(user);
  const conv=await db.query('SELECT id,user_email,created_at FROM ps_support_conversations WHERE id=$1',[validId(id)]);
  if(!conv.rowCount) fail(404,'NOT_FOUND','Không tìm thấy cuộc trò chuyện.');
  const result=await messages(id,before);
  return {conversation:conv.rows[0],messages:result.items,hasMore:result.hasMore};
}
async function markRead(user,id) {
  const admin=isAdmin(user);
  const cid=admin ? validId(id) : null;
  const result=admin ?
    await db.query('UPDATE ps_support_conversations SET last_admin_read_at=now() WHERE id=$1 RETURNING id',[cid]) :
    await db.query('UPDATE ps_support_conversations SET last_user_read_at=now() WHERE user_sub=$1 RETURNING id',[user.sub]);
  return {read:result.rowCount>0};
}
async function send(user,input) {
  let attachments=[];
  try {attachments=files.normalizeAttachments(input.attachments);} catch(e) {
    fail(e.status||400,e.code||'BAD_ATTACHMENT',e.message);
  }
  const text=(typeof input.message==='string' && input.message.trim())?
    cleanMessage(input.message):attachments.length?
    '📎 Đã gửi '+attachments.length+' tệp đính kèm':cleanMessage(input.message);
  const selected=input.conversationId;
  const targetAdmin=selected !== undefined && selected !== null && String(selected)!=='';
  if(targetAdmin) requireAdmin(user);
  return db.transaction(async client => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user.sub]);
    const limit=targetAdmin?60:12;
    const cnt=await client.query("SELECT count(*)::integer AS n FROM ps_support_messages " +
      "WHERE sender_sub=$1 AND created_at > now()-interval '1 minute'",[user.sub]);
    if(cnt.rows[0].n>=limit) fail(429,'RATE_LIMIT','Bạn gửi quá nhanh. Vui lòng thử lại sau một phút.');
    let id;
    if(targetAdmin) {
      id=validId(selected);
      const check=await client.query('SELECT id FROM ps_support_conversations WHERE id=$1',[id]);
      if(!check.rowCount) fail(404,'NOT_FOUND','Cuộc trò chuyện không tồn tại.');
    } else {
      const result=await client.query('INSERT INTO ps_support_conversations(user_sub,user_email) VALUES ($1,$2) ' +
        'ON CONFLICT(user_sub) DO UPDATE SET user_email=EXCLUDED.user_email,updated_at=now() RETURNING id',
        [user.sub,user.email]);
      id=result.rows[0].id;
    }
    if(attachments.length) {
      const usage=await client.query('SELECT COALESCE(sum(a.size_bytes),0)::bigint AS total, count(*)::integer AS files ' +
        'FROM ps_support_attachments a JOIN ps_support_messages m ON m.id=a.message_id ' +
        "WHERE m.sender_sub=$1 AND m.created_at > now()-interval '1 day'",[user.sub]);
      if(Number(usage.rows[0].total)+attachments.reduce((sum,a)=>sum+a.size,0)>15000000||
         Number(usage.rows[0].files)+attachments.length>25)
        fail(429,'FILE_QUOTA','Tài khoản đã đạt giới hạn tệp trong 24 giờ, vui lòng thử lại sau.');
    }
    const role=targetAdmin?'admin':'user';
    const posted=await client.query('INSERT INTO ps_support_messages(conversation_id,sender_sub,sender_role,body) ' +
      'VALUES ($1,$2,$3,$4) RETURNING id,sender_role,body,created_at',[id,user.sub,role,text]);
    const column=targetAdmin?'last_admin_read_at':'last_user_read_at';
    await client.query('UPDATE ps_support_conversations SET updated_at=now(),last_message_at=now(),' +
      column + '=now() WHERE id=$1',[id]);
    const metadata=[];
    for(const a of attachments){
      const result=await client.query(
        'INSERT INTO ps_support_attachments(message_id,file_name,mime_type,size_bytes,content,preview) ' +
        'VALUES($1,$2,$3,$4,$5,$6) RETURNING id,file_name,mime_type,size_bytes',
        [posted.rows[0].id,a.name,a.mime,a.size,a.bytes,a.preview]);
      const row=result.rows[0];
      metadata.push({id:row.id,name:row.file_name,mime:row.mime_type,size:row.size_bytes});
    }
    return {conversationId:id,message:{...posted.rows[0],attachments:metadata}};
  });
}

async function attachmentForUser(user,fileId){
  const id=validId(fileId);
  const r=await db.query(
    'SELECT a.file_name,a.mime_type,a.size_bytes,a.content '+
    'FROM ps_support_attachments a JOIN ps_support_messages m ON m.id=a.message_id '+
    'JOIN ps_support_conversations c ON c.id=m.conversation_id '+
    'WHERE a.id=$1 AND (c.user_sub=$2 OR $3::boolean) LIMIT 1',
    [id,user.sub,isAdmin(user)]);
  if(!r.rowCount)fail(404,'FILE_NOT_FOUND','Tệp đính kèm không tồn tại hoặc không có quyền xem.');
  return r.rows[0];
}
async function claimAssist(user,messageId) {
  const id=validId(messageId);
  return db.transaction(async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user.sub]);
    const msg=await client.query(
      'SELECT m.id,m.body,m.conversation_id FROM ps_support_messages m ' +
      'JOIN ps_support_conversations c ON c.id=m.conversation_id ' +
      "WHERE m.id=$1 AND m.sender_sub=$2 AND m.sender_role IN ('user','admin')",[id,user.sub]);
    if(!msg.rowCount)fail(403,'NOT_YOUR_MESSAGE','Chỉ có thể nhờ AI phân tích tin nhắn do bạn gửi.');
    const job=await client.query('SELECT status,attempts,started_at,reply_message_id FROM ps_support_ai_jobs WHERE message_id=$1',[id]);
    if(job.rowCount){
      const j=job.rows[0];
      if(j.status==='complete'&&j.reply_message_id)
        return {cached:true,replyId:j.reply_message_id};
      if(j.status==='processing'&&Date.now()-new Date(j.started_at).getTime()<120000)
        fail(409,'AI_PROCESSING','AI đang phân tích tin nhắn này. Vui lòng kiểm tra lại sau.');
      if(j.attempts>=3)fail(429,'AI_RETRY_LIMIT','Đã thử phân tích quá nhiều lần. Hãy gửi câu hỏi mới.');
      if(Date.now()-new Date(j.started_at).getTime()<30000)
        fail(429,'AI_RETRY_DELAY','Vui lòng thử lại sau 30 giây.');
    }
    const recent=await client.query('SELECT count(*)::integer AS minute FROM ps_support_ai_jobs '+
      "WHERE user_sub=$1 AND started_at>now()-interval '10 minutes'",[user.sub]);
    const daily=await client.query('SELECT count(*)::integer AS day FROM ps_support_ai_jobs '+
      "WHERE user_sub=$1 AND started_at>now()-interval '1 day'",[user.sub]);
    const global=await client.query('SELECT count(*)::integer AS total FROM ps_support_ai_jobs ' +
      "WHERE started_at>now()-interval '1 day'");
    if(recent.rows[0].minute>=4||daily.rows[0].day>=24||global.rows[0].total>=120)
      fail(429,'AI_QUOTA','AI đã đạt giới hạn hỗ trợ trong thời gian này. Bạn vẫn có thể nhắn quản trị viên.');
    await client.query('INSERT INTO ps_support_ai_jobs(message_id,user_sub,status,started_at) '+
      "VALUES($1,$2,'processing',now()) ON CONFLICT(message_id) DO UPDATE " +
      "SET status='processing',attempts=ps_support_ai_jobs.attempts+1,started_at=now(),finished_at=NULL",
      [id,user.sub]);
    return {cached:false,message:msg.rows[0]};
  });
}
async function aiContext(user,messageId) {
  const id=validId(messageId);
  const msg=await db.query(
    'SELECT m.id,m.body,m.conversation_id FROM ps_support_messages m '+
    'JOIN ps_support_conversations c ON c.id=m.conversation_id '+
    "WHERE m.id=$1 AND m.sender_sub=$2 AND m.sender_role IN ('user','admin')",[id,user.sub]);
  if(!msg.rowCount)fail(403,'NOT_YOUR_MESSAGE','Không tìm thấy tin nhắn của bạn.');
  const adminRequest=isAdmin(user);
  // When an admin asks AI, never forward the customer's messages or attachments
  // without their explicit opt-in. Only process that admin's own sent content.
  const recent=await db.query('SELECT sender_role,body FROM ps_support_messages '+
    'WHERE conversation_id=$1 AND id <= $2'+(adminRequest?' AND sender_sub=$3':'')+
    ' ORDER BY id DESC LIMIT 12',
    adminRequest?[msg.rows[0].conversation_id,id,user.sub]:[msg.rows[0].conversation_id,id]);
  // A user commonly uploads a screenshot first, then sends the question. Include
  // at most 2 recent files owned by the requestor, not files from other people.
  const attachments=await db.query(
    'SELECT a.file_name,a.mime_type,a.size_bytes,a.content,a.preview '+
    'FROM ps_support_attachments a JOIN ps_support_messages m ON m.id=a.message_id '+
    'JOIN ps_support_messages target ON target.id=$3 '+
    'WHERE m.conversation_id=$1 AND m.sender_sub=$2 AND m.id <= $3 '+
    "AND m.created_at>=target.created_at-interval '2 hours' "+
    'ORDER BY m.id DESC,a.id DESC LIMIT 2',[msg.rows[0].conversation_id,user.sub,id]);
  return {message:msg.rows[0],recent:recent.rows.reverse(),attachments:attachments.rows};
}
async function finishAssist(user,messageId,reply) {
  const id=validId(messageId),body=String(reply||'').trim().slice(0,7800);
  if(!body)fail(503,'AI_EMPTY','AI chưa trả về nội dung. Vui lòng thử lại.');
  return db.transaction(async client=>{
    const job=await client.query('SELECT status FROM ps_support_ai_jobs WHERE message_id=$1 AND user_sub=$2',[id,user.sub]);
    if(!job.rowCount)fail(403,'AI_JOB_NOT_FOUND','Không tìm thấy yêu cầu AI của bạn.');
    const msg=await client.query('SELECT m.conversation_id FROM ps_support_messages m '+
      'JOIN ps_support_conversations c ON c.id=m.conversation_id WHERE m.id=$1 AND m.sender_sub=$2 AND m.sender_role IN ('user','admin')',[id,user.sub]);
    if(!msg.rowCount)fail(403,'NOT_YOUR_MESSAGE','Không tìm thấy tin nhắn của bạn.');
    const inserted=await client.query(
      'INSERT INTO ps_support_messages(conversation_id,sender_sub,sender_role,body,reply_to_message_id) '+
      "VALUES($1,'system:ai','ai',$2,$3) ON CONFLICT DO NOTHING " +
      'RETURNING id,sender_role,body,created_at',
      [msg.rows[0].conversation_id,body,id]);
    let result=inserted.rows[0];
    if(!result){const old=await client.query(
      "SELECT id,sender_role,body,created_at FROM ps_support_messages WHERE reply_to_message_id=$1 AND sender_role='ai'",[id]);
      result=old.rows[0];}
    await client.query("UPDATE ps_support_ai_jobs SET status='complete',reply_message_id=$1,finished_at=now() WHERE message_id=$2",
      [result.id,id]);
    await client.query('UPDATE ps_support_conversations SET updated_at=now(),last_message_at=now() WHERE id=$1',
      [msg.rows[0].conversation_id]);
    return {...result,attachments:[]};
  });
}
async function failAssist(user,messageId,code){
  await db.query("UPDATE ps_support_ai_jobs SET status='failed',finished_at=now() " +
    'WHERE message_id=$1 AND user_sub=$2',[validId(messageId),user.sub]);
}
async function existingAIReply(user,replyId){
  const r=await db.query("SELECT m.id,m.body,m.sender_role,m.created_at FROM ps_support_messages m " +
    'JOIN ps_support_messages original ON original.id=m.reply_to_message_id '+
    "WHERE m.id=$1 AND original.sender_sub=$2 AND m.sender_role='ai'",[validId(replyId),user.sub]);
  return r.rows[0]?{...r.rows[0],attachments:[]}:null;
}
module.exports={ADMIN_EMAIL,ADMIN_EMAILS,HEARTBEAT_TTL_SECONDS,SupportError,verified,isAdmin,requireAdmin,
  ensureSchema,currentUser,online,heartbeat,myHistory,adminInbox,adminThread,markRead,send,
  attachmentForUser,claimAssist,aiContext,finishAssist,failAssist,existingAIReply,
  cleanMessage,cleanTabId};

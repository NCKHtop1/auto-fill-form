'use strict';

/**
 * PandaStudy live support: durable, private 1:1 conversations in the existing
 * PostgreSQL database. Admin authority is derived from a verified Google
 * identity server-side, never from the email supplied by a browser.
 */
const db = require('./billing-db');
const auth = require('./auth');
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
    "CHECK (sender_role IN ('user','admin')), " +
    'body VARCHAR(3000) NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 3000), ' +
    'created_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE INDEX IF NOT EXISTS ps_support_messages_room_idx ON ps_support_messages(conversation_id,id DESC)',
  'CREATE INDEX IF NOT EXISTS ps_support_messages_sender_idx ON ps_support_messages(sender_sub,created_at DESC)',
  'CREATE INDEX IF NOT EXISTS ps_support_conversations_recent_idx ON ps_support_conversations(last_message_at DESC)',
  'CREATE TABLE IF NOT EXISTS ps_support_admin_tabs (' +
    'tab_id VARCHAR(64) PRIMARY KEY, admin_sub VARCHAR(255) NOT NULL, ' +
    'heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE INDEX IF NOT EXISTS ps_support_admin_tabs_active_idx ON ps_support_admin_tabs(heartbeat_at DESC)'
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
  const r=await db.query('SELECT id,sender_role,body,created_at FROM ps_support_messages WHERE ' +
    condition + ' ORDER BY id DESC LIMIT 81',values);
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
  const text=cleanMessage(input.message);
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
    const role=targetAdmin?'admin':'user';
    const posted=await client.query('INSERT INTO ps_support_messages(conversation_id,sender_sub,sender_role,body) ' +
      'VALUES ($1,$2,$3,$4) RETURNING id,sender_role,body,created_at',[id,user.sub,role,text]);
    const column=targetAdmin?'last_admin_read_at':'last_user_read_at';
    await client.query('UPDATE ps_support_conversations SET updated_at=now(),last_message_at=now(),' +
      column + '=now() WHERE id=$1',[id]);
    return {conversationId:id,message:posted.rows[0]};
  });
}
module.exports={ADMIN_EMAIL,ADMIN_EMAILS,HEARTBEAT_TTL_SECONDS,SupportError,verified,isAdmin,requireAdmin,
  ensureSchema,currentUser,online,heartbeat,myHistory,adminInbox,adminThread,markRead,send,
  cleanMessage,cleanTabId};

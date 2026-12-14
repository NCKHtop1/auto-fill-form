'use strict';

const auth = require('../lib/auth');
const support = require('../lib/support-chat');

function error(res,cause) {
  const code=cause instanceof support.SupportError?cause.code:
    cause.status===401?'SIGN_IN_REQUIRED':'SUPPORT_UNAVAILABLE';
  const status=cause instanceof support.SupportError?cause.status:
    cause.status===401?401:503;
  if(status===503) console.error('[PandaStudy support]',cause.code || 'UNAVAILABLE');
  return res.status(status).json({ok:false,code,
    error:status===503?'Chat đang tạm gián đoạn. Tin nhắn chưa được gửi, vui lòng thử lại.':
      cause.message || 'Không xử lý được yêu cầu.'});
}
function readBody(req) {
  if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))
    throw new support.SupportError(415,'JSON_REQUIRED','Vui lòng gửi dữ liệu JSON.');
  const requestOrigin=req.headers.origin;
  if((requestOrigin && requestOrigin!==auth.origin(req)) ||
      String(req.headers['sec-fetch-site']||'').toLowerCase()==='cross-site')
    throw new support.SupportError(403,'ORIGIN_REJECTED','Yêu cầu không cùng tên miền PandaStudy.');
  let data=req.body;
  if(typeof data==='string') {
    if(data.length>5000) throw new support.SupportError(413,'TOO_LARGE','Nội dung quá dài.');
    try { data=JSON.parse(data); }
    catch { throw new support.SupportError(400,'INVALID_JSON','Dữ liệu JSON không hợp lệ.'); }
  }
  if(!data||Array.isArray(data)||typeof data!=='object'||JSON.stringify(data).length>5000)
    throw new support.SupportError(400,'INVALID_JSON','Dữ liệu gửi lên không hợp lệ.');
  return data;
}

module.exports=async function handler(req,res) {
  res.setHeader('Cache-Control','no-store, private');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','POST'].includes(req.method)) {
    res.setHeader('Allow','GET, POST');
    return res.status(405).json({ok:false,error:'Phương thức không được hỗ trợ.'});
  }
  try {
    const user=await support.currentUser(req,res);
    await support.ensureSchema();
    if(req.method==='GET') {
      const action=String(req.query?.action||'status');
      if(action==='status') return res.json({ok:true,isAdmin:support.isAdmin(user),online:await support.online()});
      if(action==='me') return res.json({ok:true,isAdmin:support.isAdmin(user),
        online:await support.online(),...(await support.myHistory(user,req.query?.before))});
      if(action==='inbox') return res.json({ok:true,...(await support.adminInbox(user))});
      if(action==='thread') return res.json({ok:true,...(await support.adminThread(user,
        req.query?.conversationId,req.query?.before))});
      throw new support.SupportError(400,'UNKNOWN_ACTION','Chức năng không tồn tại.');
    }
    const input=readBody(req);
    if(input.action==='send') return res.status(201).json({ok:true,...(await support.send(user,input))});
    if(input.action==='read') return res.json({ok:true,...(await support.markRead(user,input.conversationId))});
    if(input.action==='presence') return res.json({ok:true,...(await support.heartbeat(user,input.tabId,
      input.active===true))});
    throw new support.SupportError(400,'UNKNOWN_ACTION','Chức năng không tồn tại.');
  } catch(cause) { return error(res,cause); }
};

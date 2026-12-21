'use strict';
const db=require('./billing-db');
const billing=require('./billing');
const support=require('./support-chat');
const curated=require('./curated-datasets');
const CHUNK_BYTES=600*1024,MAX_BYTES=12*1024*1024;
let initialized=null;
class ResourceError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code}}
function fail(status,code,message){throw new ResourceError(status,code,message)}
function userIdentity(u){return support.verified(u)}
function admin(u){return support.isAdmin(u)}
function requireAdmin(u){support.requireAdmin(u)}
function string(v,max,required=true){
 const s=(typeof v==='string'?v:'').replace(/[\u0000-\u0008\u000B-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
 if((required&&!s)||s.length>max)fail(400,'INVALID_TEXT','Thông tin trống hoặc quá dài.');
 return s;
}
function ident(v){const s=String(v??'');if(!/^[1-9]\d{0,16}$/.test(s))fail(400,'INVALID_ID','Mã không hợp lệ.');return s}
function fileName(v){const s=string(v,180).split(/[\\/]/).pop();if(!s||s.startsWith('.')||/[<>"\u0000-\u001f]/.test(s))fail(400,'INVALID_FILE','Tên tệp không hợp lệ.');return s}
const exts={ebook:['pdf','epub','mp4'],dataset:['csv','tsv','xlsx','xls','sav','dta','json','zip']};
function fileExt(kind,name){const ext=name.split('.').pop().toLowerCase();if(!exts[kind]?.includes(ext))fail(415,'FILE_TYPE','Chỉ nhận video MP4, Ebook PDF/EPUB hoặc dữ liệu CSV/TSV/XLSX/XLS/SAV/DTA/JSON/ZIP.');return ext}
function magicOK(ext,buf){
 const first=buf.subarray(0,8);
 if(ext==='mp4')return buf.length>=16&&first.toString('ascii',4,8)==='ftyp';
 if(ext==='pdf')return first.toString('ascii').startsWith('%PDF-');
 if(['epub','xlsx','zip'].includes(ext))return first.subarray(0,4).equals(Buffer.from([80,75,3,4]));
 if(ext==='xls')return first.equals(Buffer.from([208,207,17,224,161,177,26,225]));
 if(ext==='sav')return first.toString('ascii').startsWith('$FL2')||first.toString('ascii').startsWith('$FL3');
 if(ext==='json'){try{JSON.parse(buf.toString('utf8'));return true}catch{return false}}
 return buf.length>0;
}
const schema=[
 "CREATE TABLE IF NOT EXISTS ps_resources (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,kind VARCHAR(10) NOT NULL CHECK(kind IN ('ebook','dataset')),owner_sub VARCHAR(255) NOT NULL,owner_email VARCHAR(254) NOT NULL,title VARCHAR(160) NOT NULL,summary VARCHAR(1600) NOT NULL,subject VARCHAR(90) NOT NULL,methodology VARCHAR(220) NOT NULL DEFAULT '',sample_size INTEGER,material_kind VARCHAR(24) NOT NULL,rights_statement VARCHAR(400) NOT NULL,price_vnd INTEGER NOT NULL DEFAULT 0 CHECK(price_vnd BETWEEN 0 AND 50000000),file_name VARCHAR(180) NOT NULL,file_ext VARCHAR(12) NOT NULL,expected_bytes INTEGER NOT NULL CHECK(expected_bytes BETWEEN 1 AND 12582912),uploaded_bytes INTEGER NOT NULL DEFAULT 0,expected_chunks INTEGER NOT NULL CHECK(expected_chunks BETWEEN 1 AND 21),chunk_count INTEGER NOT NULL DEFAULT 0,status VARCHAR(12) NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','pending','published','rejected','hidden')),review_note VARCHAR(500) NOT NULL DEFAULT '',created_at TIMESTAMPTZ NOT NULL DEFAULT now(),reviewed_at TIMESTAMPTZ)",
 "CREATE INDEX IF NOT EXISTS ps_resources_public_idx ON ps_resources(kind,status,created_at DESC)",
 "CREATE INDEX IF NOT EXISTS ps_resources_owner_idx ON ps_resources(owner_sub,created_at DESC)",
 "CREATE TABLE IF NOT EXISTS ps_resource_chunks (resource_id BIGINT NOT NULL REFERENCES ps_resources(id) ON DELETE CASCADE,chunk_index INTEGER NOT NULL CHECK(chunk_index BETWEEN 0 AND 20),content BYTEA NOT NULL,PRIMARY KEY(resource_id,chunk_index))",
 "CREATE TABLE IF NOT EXISTS ps_resource_requests (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,requester_sub VARCHAR(255) NOT NULL,requester_email VARCHAR(254) NOT NULL,resource_id BIGINT REFERENCES ps_resources(id) ON DELETE SET NULL,kind VARCHAR(14) NOT NULL CHECK(kind IN ('buy','custom')),topic VARCHAR(180) NOT NULL,details VARCHAR(2500) NOT NULL,status VARCHAR(12) NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','fulfilled','closed')),created_at TIMESTAMPTZ NOT NULL DEFAULT now())",
 "ALTER TABLE ps_resource_requests ADD COLUMN IF NOT EXISTS receipt_confirmed_at TIMESTAMPTZ",
 "ALTER TABLE ps_resource_requests ADD COLUMN IF NOT EXISTS reported_at TIMESTAMPTZ",
 "CREATE INDEX IF NOT EXISTS ps_resource_requests_owner_idx ON ps_resource_requests(requester_sub,created_at DESC)",
 "CREATE TABLE IF NOT EXISTS ps_curated_catalog (dataset_key VARCHAR(90) PRIMARY KEY,resource_id BIGINT NOT NULL UNIQUE REFERENCES ps_resources(id) ON DELETE RESTRICT,created_at TIMESTAMPTZ NOT NULL DEFAULT now())"
];
async function seedCuratedCatalogue(client){
 // A transaction advisory lock in ensureSchema serializes concurrent cold starts.
 // Seed only original synthetic education datasets; never replace moderated files.
 // Preserve the quoted amount before updating any listing, including legacy orders.
 await client.query("ALTER TABLE ps_resource_requests ADD COLUMN IF NOT EXISTS quoted_vnd INTEGER");
 await client.query(`UPDATE ps_resource_requests q SET quoted_vnd=COALESCE(
   substring(q.details from '^Mua tài liệu · ([0-9]{1,8}) VND$')::integer,r.price_vnd)
   FROM ps_resources r WHERE q.resource_id=r.id AND q.kind='buy' AND q.quoted_vnd IS NULL`);
 const entries=curated.catalogue();
 const known=await client.query('SELECT dataset_key FROM ps_curated_catalog WHERE dataset_key=ANY($1::varchar[])',[entries.map(e=>e.key)]);
 const seeded=new Set(known.rows.map(x=>x.dataset_key));
 for(const product of entries){
  if(seeded.has(product.key)){
   await client.query(`UPDATE ps_resources r SET price_vnd=$2 FROM ps_curated_catalog c
    WHERE r.id=c.resource_id AND c.dataset_key=$1 AND r.owner_sub='system:pandastudy-curated'
    AND r.price_vnd BETWEEN 1 AND 499999`,[product.key,product.priceVnd]);
   continue;
  }
  const binary=Buffer.from(product.csv,'utf8');
  if(binary.length<1||binary.length>MAX_BYTES)throw new Error('Invalid bundled synthetic dataset size.');
  const created=await client.query(
   "INSERT INTO ps_resources(kind,owner_sub,owner_email,title,summary,subject,methodology,sample_size,material_kind,rights_statement,price_vnd,file_name,file_ext,expected_bytes,uploaded_bytes,expected_chunks,chunk_count,status,review_note,reviewed_at) VALUES('dataset',$1,$2,$3,$4,$5,$6,$7,'synthetic',$8,$9,$10,'csv',$11,$11,1,1,'published',$12,now()) RETURNING id",
   ['system:pandastudy-curated','catalog@pandastudy.info.vn',product.title,product.summary,
    product.subject,product.methodology,product.sampleSize,product.rightsStatement,
    product.priceVnd,product.fileName,binary.length,
    'PandaStudy tạo nội dung mô phỏng phục vụ thực hành. Không phải phản hồi người tham gia thật.']
  );
  const id=created.rows[0].id;
  await client.query('INSERT INTO ps_resource_chunks(resource_id,chunk_index,content) VALUES($1,0,$2)',[id,binary]);
  await client.query('INSERT INTO ps_curated_catalog(dataset_key,resource_id) VALUES($1,$2)',[product.key,id]);
 }
 await client.query("UPDATE ps_resources SET price_vnd=500000 WHERE kind='dataset' AND price_vnd BETWEEN 1 AND 499999");
}

async function ensureSchema(){
 if(!initialized)initialized=db.transaction(async client=>{
  await client.query('SELECT pg_advisory_xact_lock(426142,20261220)');
  for(const statement of schema)await client.query(statement);
  await seedCuratedCatalogue(client);
 }).catch(e=>{initialized=null;throw e});
 await initialized;
}
const previews=new Map();
function present(r,privateData=false){
 if(!r)return null;
 const obj={id:String(r.id),kind:r.kind,title:r.title,summary:r.summary,subject:r.subject,
  methodology:r.methodology,sampleSize:r.sample_size,materialKind:r.material_kind,
  priceVnd:r.price_vnd,sizeBytes:r.expected_bytes,ext:r.file_ext,status:r.status,createdAt:r.created_at};
 if(r.owner_sub==='system:pandastudy-curated'){
  const product=curated.PRODUCTS.find(p=>p.fileName===r.file_name);
  if(product){
   obj.catalogKey=product.key;obj.groups=product.groups;
   if(!previews.has(product.key)){
    const rows=curated.datasetCsv(product).trim().split('\n').map(row=>row.split(','));
    const distribution={};
    // Only fixed synthetic products expose aggregate item frequencies.
    for(const [prefix,n] of product.groups)for(let i=1;i<=n;i++){
     const key=prefix+i,column=rows[0].indexOf(key),counts=[0,0,0,0,0];
     for(let k=1;k<rows.length;k++)counts[Number(rows[k][column])-1]++;
     distribution[key]=counts;
    }
    previews.set(product.key,{preview:rows.slice(0,4),distribution:product.groups.length?distribution:undefined});
   }
   Object.assign(obj,previews.get(product.key));
  }
 }
 if(privateData)Object.assign(obj,{ownerEmail:r.owner_email,reviewNote:r.review_note||'',
  fileName:r.file_name,uploadedBytes:r.uploaded_bytes,expectedChunks:r.expected_chunks,chunkCount:r.chunk_count});
 return obj;
}
async function list(user,{kind,mine,review}={}){
 const u=userIdentity(user),isAdmin=admin(u);
 await ensureSchema();
 if(kind&&kind!=='ebook'&&kind!=='dataset')fail(400,'KIND','Loại không hợp lệ.');
 if(review&&!isAdmin)fail(403,'ADMIN_ONLY','Chỉ quản trị viên được duyệt.');
 let sql,params;
 if(review){sql="SELECT * FROM ps_resources WHERE status <> 'uploading'";params=[]}
 else if(mine){sql="SELECT * FROM ps_resources WHERE owner_sub=$1";params=[u.sub]}
 else {sql="SELECT * FROM ps_resources WHERE status='published'";params=[]}
 if(kind){params.push(kind);sql+=' AND kind=$'+params.length}
 sql+=' ORDER BY created_at DESC LIMIT '+(review?'100':'70');
 const r=await db.query(sql,params);
 return {resources:r.rows.map(x=>present(x,!!(mine||review)))};
}
async function beginUpload(user,data){
 const u=userIdentity(user),staff=admin(u),kind=data?.kind;
 if(!['dataset','ebook'].includes(kind))fail(400,'KIND','Loại không hợp lệ.');
 if(!staff)fail(403,'ADMIN_ONLY','Chỉ quản trị viên đăng tài liệu lên cửa hàng.');
 if(data.rightsConfirmed!==true)fail(400,'RIGHTS','Bạn cần xác nhận có quyền công bố tài liệu.');
 const title=string(data.title,160),summary=string(data.summary,1600),subject=string(data.subject,90);
 const method=string(data.methodology,220,false),rights=string(data.rightsStatement,400);
 const name=fileName(data.fileName),ext=fileExt(kind,name);
 const size=Number(data.sizeBytes);
 if(!Number.isSafeInteger(size)||size<1||size>MAX_BYTES)fail(413,'SIZE','Giới hạn mỗi tệp là 12 MB.');
 const chunks=Math.ceil(size/CHUNK_BYTES);
 let sample=null,price=0;
 if(kind==='dataset'){
  sample=data.sampleSize==null||data.sampleSize===''?null:Number(data.sampleSize);
  if(sample!==null&&(!Number.isSafeInteger(sample)||sample<1||sample>1000000))fail(400,'SAMPLE','Cỡ mẫu không hợp lệ.');
 }
 {
  price=Number(data.priceVnd??0);
  if(kind==='dataset'&&price>0&&price<500000)fail(400,'PRICE','Giá bán data tối thiểu 500.000 đ. Chọn 0 nếu miễn phí.');
  if(!Number.isSafeInteger(price)||price<0||price>50000000)fail(400,'PRICE','Giá không hợp lệ.');
 }
 const material=kind==='ebook'?(ext==='mp4'?'video':'educational'):data.materialKind;
 if(kind==='dataset'&&!['synthetic','licensed','public'].includes(material))
  fail(400,'SOURCE','Phải khai báo dữ liệu mô phỏng, có phép hoặc công khai.');
 await ensureSchema();
 return db.transaction(async client=>{
  const usage=await client.query("SELECT count(*)::integer AS n,COALESCE(sum(expected_bytes),0)::bigint AS bytes FROM ps_resources WHERE owner_sub=$1 AND created_at>now()-interval '24 hours'",[u.sub]);
  if(usage.rows[0].n>=(staff?12:3)||Number(usage.rows[0].bytes)+size>(staff?120*1024*1024:24*1024*1024))fail(429,'UPLOAD_LIMIT','Bạn đã đạt giới hạn upload trong 24 giờ.');
  const sql='INSERT INTO ps_resources(kind,owner_sub,owner_email,title,summary,subject,methodology,sample_size,material_kind,rights_statement,price_vnd,file_name,file_ext,expected_bytes,expected_chunks) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id';
  const r=await client.query(sql,[kind,u.sub,u.email,title,summary,subject,method,sample,material,rights,price,name,ext,size,chunks]);
  return {id:String(r.rows[0].id),chunkBytes:CHUNK_BYTES,totalChunks:chunks};
 });
}
function decode(data){
 if(typeof data!=='string'||data.length>CHUNK_BYTES*4/3+8||!/^[A-Za-z0-9+/]+={0,2}$/.test(data)||data.length%4!==0)
  fail(400,'INVALID_CHUNK','Dữ liệu tải lên không hợp lệ.');
 const b=Buffer.from(data,'base64');
 if(!b.length||b.length>CHUNK_BYTES||b.toString('base64')!==data)fail(400,'INVALID_CHUNK','Phần tệp quá lớn hoặc sai mã hóa.');
 return b;
}
async function uploadChunk(user,data){
 const u=userIdentity(user),id=ident(data.id),index=Number(data.index),buf=decode(data.data);
 if(!Number.isSafeInteger(index)||index<0||index>=21)fail(400,'CHUNK','Số phần tệp không hợp lệ.');
 await ensureSchema();
 return db.transaction(async client=>{
  const res=await client.query('SELECT owner_sub,status,expected_bytes,uploaded_bytes,expected_chunks,chunk_count FROM ps_resources WHERE id=$1 FOR UPDATE',[id]);
  const r=res.rows[0];if(!r||r.owner_sub!==u.sub)fail(404,'NOT_FOUND','Tệp không thuộc tài khoản.');
  if(r.status!=='uploading'||index!==r.chunk_count||index>=r.expected_chunks)fail(409,'UPLOAD_STATE','Phần tệp sai thứ tự hoặc đã hoàn tất.');
  if(r.uploaded_bytes+buf.length>r.expected_bytes)fail(413,'UPLOAD_SIZE','Tệp vượt dung lượng khai báo.');
  await client.query('INSERT INTO ps_resource_chunks(resource_id,chunk_index,content) VALUES($1,$2,$3)',[id,index,buf]);
  await client.query('UPDATE ps_resources SET uploaded_bytes=uploaded_bytes+$1,chunk_count=chunk_count+1 WHERE id=$2',[buf.length,id]);
  return {id,received:index+1,total:r.expected_chunks};
 });
}
async function finishUpload(user,data){
 const u=userIdentity(user),id=ident(data.id);await ensureSchema();
 return db.transaction(async client=>{
  const x=await client.query('SELECT * FROM ps_resources WHERE id=$1 FOR UPDATE',[id]);
  const r=x.rows[0];if(!r||r.owner_sub!==u.sub)fail(404,'NOT_FOUND','Tệp không thuộc tài khoản.');
  if(r.status!=='uploading')fail(409,'UPLOAD_STATE','Tệp đã hoàn tất.');
  if(r.uploaded_bytes!==r.expected_bytes||r.chunk_count!==r.expected_chunks)fail(409,'INCOMPLETE','Thiếu một phần tệp.');
  const chunks=await client.query('SELECT content FROM ps_resource_chunks WHERE resource_id=$1 ORDER BY chunk_index',[id]);
  if(chunks.rows.length!==r.expected_chunks)fail(409,'INCOMPLETE','Thiếu một phần tệp.');
  const buf=Buffer.concat(chunks.rows.map(row=>Buffer.from(row.content)));
  if(buf.length!==r.expected_bytes||!magicOK(r.file_ext,buf))fail(415,'CONTENT','Nội dung không khớp định dạng tệp.');
  const out=await client.query("UPDATE ps_resources SET status='pending' WHERE id=$1 RETURNING *",[id]);
  return {resource:present(out.rows[0],true)};
 });
}
async function moderate(user,data){
 requireAdmin(user);await ensureSchema();
 if(!['published','rejected','hidden'].includes(data.status))fail(400,'STATUS','Trạng thái không hợp lệ.');
 const note=string(data.note||'',500,false),id=ident(data.id);
 const r=await db.query("UPDATE ps_resources SET status=$1,review_note=$2,reviewed_at=now() WHERE id=$3 AND status<>'uploading' RETURNING *",[data.status,note,id]);
 if(!r.rowCount)fail(404,'NOT_FOUND','Không có tệp hoàn chỉnh.');
 return {resource:present(r.rows[0],true)};
}
async function getOwnedOrPublic(user,id){
 const u=userIdentity(user);await ensureSchema();
 const x=await db.query('SELECT * FROM ps_resources WHERE id=$1',[ident(id)]);
 const r=x.rows[0];if(!r||r.status!=='published'&&r.owner_sub!==u.sub&&!admin(u))fail(404,'NOT_FOUND','Tài liệu chưa công bố hoặc bạn không có quyền.');
 if(r.status==='uploading')fail(409,'UPLOAD_STATE','Tệp chưa hoàn tất.');
 if(r.price_vnd>0&&r.owner_sub!==u.sub&&!admin(u)){
  const approval=await db.query("SELECT 1 FROM ps_resource_requests WHERE resource_id=$1 AND requester_sub=$2 AND kind='buy' AND status='fulfilled' LIMIT 1",[r.id,u.sub]);
  if(!approval.rowCount)fail(403,'ORDER_REQUIRED','Tài liệu có phí chỉ tải được sau khi quản trị viên xác nhận đã giao hàng.');
 }
 return r;
}
async function downloadInfo(user,id){
 const r=await getOwnedOrPublic(user,id);
 return {name:r.file_name,bytes:r.expected_bytes,chunks:r.expected_chunks,ext:r.file_ext};
}
async function downloadChunk(user,id,index){
 const r=await getOwnedOrPublic(user,id),i=Number(index);
 if(!Number.isSafeInteger(i)||i<0||i>=r.expected_chunks)fail(400,'CHUNK','Số phần tệp không hợp lệ.');
 const rows=await db.query('SELECT content FROM ps_resource_chunks WHERE resource_id=$1 AND chunk_index=$2',[r.id,i]);
 if(!rows.rowCount)fail(404,'NOT_FOUND','Không tìm thấy phần tệp.');
 return Buffer.from(rows.rows[0].content);
}
async function inquiry(user,data){
 const u=userIdentity(user),kind=data.kind==='buy'?'buy':'custom';
 if(data.confirmed!==true)fail(400,'CONSENT','Đây chỉ là yêu cầu tư vấn, cần xác nhận trước khi gửi.');
 const resourceId=kind==='buy'?ident(data.resourceId):null;
 let topic,details,quoted=null;
 if(!resourceId){topic=string(data.topic,180);details=string(data.details,2500)}
 await ensureSchema();
 return db.transaction(async client=>{
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['ps-shop:'+u.sub]);
  if(resourceId){
   const product=(await client.query("SELECT title,price_vnd FROM ps_resources WHERE id=$1 AND status='published' AND price_vnd>0 FOR SHARE",[resourceId])).rows[0];
   if(!product)fail(404,'NOT_FOUND','Sản phẩm không có sẵn.');
   const existing=await client.query("SELECT id FROM ps_resource_requests WHERE requester_sub=$1 AND resource_id=$2 AND kind='buy' AND status<>'closed' ORDER BY id DESC LIMIT 1",[u.sub,resourceId]);
   if(existing.rowCount)return {requestId:String(existing.rows[0].id)};
   if(data.expectedPriceVnd!=null&&Number(data.expectedPriceVnd)!==product.price_vnd)fail(409,'PRICE_CHANGED','Giá đã thay đổi. Tải lại trang để xem giá mới trước khi đặt.');
   quoted=product.price_vnd;
   topic=product.title;
   details='Mua tài liệu · '+product.price_vnd+' VND';
  }
  const rate=await client.query("SELECT count(*)::integer AS n FROM ps_resource_requests WHERE requester_sub=$1 AND created_at>now()-interval '1 day'",[u.sub]);
  if(rate.rows[0].n>=5)fail(429,'RATE_LIMIT','Bạn đã gửi quá nhiều yêu cầu hôm nay.');
  const r=await client.query('INSERT INTO ps_resource_requests(requester_sub,requester_email,resource_id,kind,topic,details,quoted_vnd) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',[u.sub,u.email,resourceId,kind,topic,details,quoted]);
  if(resourceId)return {requestId:String(r.rows[0].id)};
  return {requestId:String(r.rows[0].id),message:'Đã gửi yêu cầu, chưa phát sinh thanh toán. Quản trị viên sẽ liên hệ qua email Google.'};
 });
}
async function listInquiries(user){
 requireAdmin(user);await ensureSchema();
 const r=await db.query('SELECT q.id,q.requester_email,q.resource_id,q.kind,q.topic,q.details,q.status,q.created_at,q.reported_at,q.receipt_confirmed_at,r.title,COALESCE(q.quoted_vnd,r.price_vnd) AS price_vnd FROM ps_resource_requests q LEFT JOIN ps_resources r ON r.id=q.resource_id ORDER BY (q.status IN (\'new\',\'contacted\')) DESC,q.created_at DESC LIMIT 80');
 return {requests:r.rows.map(x=>({...x,id:String(x.id),resource_id:x.resource_id==null?null:String(x.resource_id)}))};
}
async function myInquiries(user){
 const u=userIdentity(user);await ensureSchema();
 const r=await db.query("SELECT q.id,q.kind,q.topic,q.status,q.created_at,q.resource_id,q.reported_at,q.receipt_confirmed_at,r.status AS availability,r.title AS resource_title,COALESCE(q.quoted_vnd,r.price_vnd) AS price_vnd FROM ps_resource_requests q LEFT JOIN ps_resources r ON r.id=q.resource_id WHERE q.requester_sub=$1 ORDER BY q.created_at DESC",[u.sub]);
 const ready=billing.purchasesEnabled()&&!billing.getConfigStatus().missing.length;
 return {email:u.email,bank:ready?billing.BANK:null,shopEmail:process.env.PANDA_SHOP_EMAIL||'trangnguyen11850.marketing@gmail.com',
  requests:r.rows.map(x=>({id:String(x.id),reported:!!x.reported_at,receiptSent:!!x.receipt_confirmed_at,available:x.availability==='published',kind:x.kind,topic:x.topic,status:x.status,
   createdAt:x.created_at,resourceId:x.resource_id==null?null:String(x.resource_id),
   resourceTitle:x.resource_title,priceVnd:x.price_vnd}))};
}
async function reportTransfer(user,data){
 const u=userIdentity(user);await ensureSchema();
 const change=data.receiptSent===true
  ? "receipt_confirmed_at=COALESCE(receipt_confirmed_at,now()) WHERE reported_at IS NOT NULL AND"
  : "reported_at=COALESCE(reported_at,now()) WHERE";
 const result=await db.query("UPDATE ps_resource_requests SET "+change+" id=$1 AND requester_sub=$2 AND kind='buy' AND status IN ('new','contacted') RETURNING id",[ident(data.id),u.sub]);
 if(!result.rowCount)fail(404,'ORDER','Không tìm thấy đơn đang chờ xác nhận.');
 return {reported:true};
}
async function updateInquiry(user,data){
 requireAdmin(user);await ensureSchema();
 if(!['new','contacted','fulfilled','closed'].includes(data.status))fail(400,'STATUS','Trạng thái không hợp lệ.');
 if(data.status==='fulfilled'&&data.confirmedFulfillment!==true)
  fail(400,'FULFILL_CONFIRM','Quản trị viên phải xác nhận đã kiểm tra giao dịch trước khi mở tải cho người mua.');
 const id=ident(data.id);
 const r=await db.query("UPDATE ps_resource_requests SET status=$1 WHERE id=$2 AND ($1 <> 'fulfilled' OR (kind='buy' AND resource_id IS NOT NULL)) RETURNING id,status",[data.status,id]);
 if(!r.rowCount)fail(404,'NOT_FOUND','Không tìm thấy yêu cầu hợp lệ.');
 return {id:String(r.rows[0].id),status:r.rows[0].status};
}
module.exports={ResourceError,CHUNK_BYTES,MAX_BYTES,ensureSchema,admin,userIdentity,magicOK,
 list,beginUpload,uploadChunk,finishUpload,moderate,downloadInfo,downloadChunk,
 inquiry,listInquiries,myInquiries,reportTransfer,updateInquiry};



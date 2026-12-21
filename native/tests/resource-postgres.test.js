'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const db=require('../lib/billing-db');
const api=require('../lib/resources');
const url=process.env.BILLING_TEST_DATABASE_URL;
const ordinary={sub:'panda-reader',email:'reader@example.test',email_verified:true};
const other={sub:'other-reader',email:'other@example.test',email_verified:true};
const staff={sub:'admin-panda',email:'bennten008@gmail.com',email_verified:true};
function uploadForm(kind,file,more={}){
 return {kind,title:kind==='ebook'?'Tài liệu tự biên soạn':'Data khảo sát mô phỏng',summary:'Dành cho học tập và kiểm thử mô hình',
  subject:'SPSS',methodology:'Cronbach EFA',materialKind:'synthetic',sampleSize:50,priceVnd:kind==='dataset'?500000:120000,
  rightsStatement:'Tài liệu do chính mình biên soạn, có quyền đăng công khai.',fileName:kind==='ebook'?'book.pdf':'sample.csv',
  sizeBytes:file.length,rightsConfirmed:true,...more};
}
test('Resource library uploads, moderation, paid dataset protection and enquiry (real PostgreSQL)',{
 skip:!url&&'Requires disposable PostgreSQL',timeout:120000
},async()=>{
 const {Pool}=require('pg');
 const schema='ps_res_uat_'+crypto.randomBytes(8).toString('hex'),owner=new Pool({connectionString:url});
 const conn=new URL(url);conn.searchParams.set('options','-c search_path='+schema);
 const pool=new Pool({connectionString:conn.toString(),max:4});
 const oldNode=process.env.NODE_ENV,oldDB=process.env.DATABASE_URL;
 let created=false;
 try{
  await owner.query('CREATE SCHEMA "'+schema+'"');created=true;
  process.env.NODE_ENV='test';process.env.DATABASE_URL=conn.toString();
  db.setTestAdapter(pool);
  await api.ensureSchema();
  const seeded=(await api.list(ordinary,{kind:'dataset'})).resources.sort((a,b)=>a.priceVnd-b.priceVnd);
  assert.equal(seeded.length,10,'Ten genuine files must be seeded before users access the shop');
  assert.deepEqual(seeded.map(x=>x.priceVnd).sort((a,b)=>a-b),[500000,550000,550000,600000,650000,650000,700000,750000,800000,850000]);
  assert(seeded.every(x=>x.materialKind==='synthetic'&&x.sampleSize>100&&x.ext==='csv'));
  const catalogueRows=await pool.query('SELECT count(*)::integer AS total FROM ps_curated_catalog');
  assert.equal(catalogueRows.rows[0].total,10);
  await assert.rejects(()=>api.downloadInfo(ordinary,seeded[0].id),e=>e.status===403);
  const curatedStaff=await api.downloadInfo(staff,seeded[0].id);
  const curatedCsv=(await api.downloadChunk(staff,seeded[0].id,0)).toString('utf8');
  assert.equal(curatedCsv.trim().split('\n').length,seeded[0].sampleSize+1);
  assert(curatedCsv.includes('gioitinh,tuoi,nhom,kenh'));
  assert.equal(curatedStaff.bytes,Buffer.byteLength(curatedCsv));
  const pdf=Buffer.from('%PDF-1.5\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n','ascii');
  await assert.rejects(()=>api.beginUpload(ordinary,uploadForm('ebook',pdf)),e=>e.status===403);
  const submit=await api.beginUpload(staff,uploadForm('ebook',pdf,{priceVnd:0}));
  assert.equal(submit.totalChunks,1);
  assert.equal(submit.chunkBytes,600*1024);
  await assert.rejects(()=>api.beginUpload(ordinary,uploadForm('dataset',pdf)),e=>e.status===403);
  await assert.rejects(()=>api.uploadChunk(other,{id:submit.id,index:0,data:pdf.toString('base64')}),e=>e.status===404);
  await api.uploadChunk(staff,{id:submit.id,index:0,data:pdf.toString('base64')});
  await assert.rejects(()=>api.uploadChunk(staff,{id:submit.id,index:0,data:pdf.toString('base64')}),e=>e.status===409);
  const done=await api.finishUpload(staff,{id:submit.id});
  assert.equal(done.resource.status,'pending');
  assert.equal((await api.list(staff,{kind:'ebook'})).resources.length,0);
  assert.equal((await api.list(staff,{kind:'ebook',mine:true})).resources[0].status,'pending');
  await assert.rejects(()=>api.downloadInfo(other,submit.id),e=>e.status===404);
  assert.equal((await api.list(staff,{review:true})).resources.filter(x=>x.kind==='ebook').length,1);
  await api.moderate(staff,{id:submit.id,status:'published'});
  assert.equal((await api.list(other,{kind:'ebook'})).resources.length,1);
  assert.equal((await api.downloadInfo(other,submit.id)).name,'book.pdf');
  assert.equal(Buffer.compare(await api.downloadChunk(other,submit.id,0),pdf),0);
  await assert.rejects(()=>api.downloadChunk(other,submit.id,9),e=>e.status===400);
  await assert.rejects(()=>api.moderate(ordinary,{id:submit.id,status:'rejected'}),e=>e.status===403);
  const data=Buffer.from('age,l1,l2\n20,4,5\n21,3,4\n','utf8');
  await assert.rejects(()=>api.beginUpload(staff,uploadForm('dataset',data,{priceVnd:499999})),e=>e.status===400);
  await assert.rejects(()=>api.inquiry(ordinary,{kind:'buy',resourceId:seeded[0].id,expectedPriceVnd:150000,confirmed:true}),e=>e.status===409);
  const sale=await api.beginUpload(staff,uploadForm('dataset',data));
  await api.uploadChunk(staff,{id:sale.id,index:0,data:data.toString('base64')});
  await api.finishUpload(staff,{id:sale.id});
  await api.moderate(staff,{id:sale.id,status:'published'});
  const products=(await api.list(other,{kind:'dataset'})).resources;
  assert.equal(products.length,11);
  const customSale=products.find(x=>x.id===sale.id);
  assert(customSale);
  assert.equal(customSale.priceVnd,500000);
  assert.equal(customSale.materialKind,'synthetic');
  await assert.rejects(()=>api.downloadInfo(other,sale.id),e=>e.status===403);
  assert.equal((await api.downloadInfo(staff,sale.id)).ext,'csv');
  const order=await api.inquiry(ordinary,{kind:'buy',resourceId:sale.id,topic:'Mua data mẫu SPSS',details:'Đề nghị báo giá và phạm vi sử dụng',confirmed:true});
  assert(order.requestId);
  const custom=await api.inquiry(other,{kind:'custom',topic:'Dữ liệu theo mẫu',details:'Tự xây dựng dữ liệu mô phỏng cho bài thực hành',confirmed:true});
  assert(custom.requestId);
  const curatedOrder=await api.inquiry(other,{kind:'buy',resourceId:seeded[0].id,topic:'Mua bộ dữ liệu thực hành có sẵn',details:'Cần tệp CSV mô phỏng để luyện EFA',confirmed:true});
  await assert.rejects(()=>api.downloadInfo(other,seeded[0].id),e=>e.status===403);
  await api.updateInquiry(staff,{id:curatedOrder.requestId,status:'fulfilled',confirmedFulfillment:true});
  assert.equal((await api.downloadInfo(other,seeded[0].id)).ext,'csv');
  assert.equal((await api.listInquiries(staff)).requests.length,3);
  await assert.rejects(()=>api.listInquiries(other),e=>e.status===403);
  await api.updateInquiry(staff,{id:order.requestId,status:'contacted'});
  assert.equal((await api.myInquiries(ordinary)).requests[0].status,'contacted');
  await assert.rejects(()=>api.updateInquiry(ordinary,{id:order.requestId,status:'fulfilled',confirmedFulfillment:true}),e=>e.status===403);
  await assert.rejects(()=>api.updateInquiry(staff,{id:order.requestId,status:'fulfilled'}),e=>e.status===400);
  await assert.rejects(()=>api.updateInquiry(staff,{id:custom.requestId,status:'fulfilled',confirmedFulfillment:true}),e=>e.status===404);
  await api.updateInquiry(staff,{id:order.requestId,status:'fulfilled',confirmedFulfillment:true});
  assert.equal((await api.myInquiries(ordinary)).requests[0].status,'fulfilled');
  assert.equal((await api.downloadInfo(ordinary,sale.id)).ext,'csv');
  assert.equal(Buffer.compare(await api.downloadChunk(ordinary,sale.id,0),data),0);
  await assert.rejects(()=>api.downloadInfo(other,sale.id),e=>e.status===403);
  const untrusted=await api.beginUpload(staff,uploadForm('ebook',Buffer.from('fake'),{fileName:'wrong.pdf',sizeBytes:4}));
  await api.uploadChunk(staff,{id:untrusted.id,index:0,data:Buffer.from('fake').toString('base64')});
  await assert.rejects(()=>api.finishUpload(staff,{id:untrusted.id}),e=>e.status===415);
  assert.equal((await api.list(staff,{kind:'ebook'})).resources.length,1);
  const paid=await api.beginUpload(staff,uploadForm('ebook',pdf));
  await api.uploadChunk(staff,{id:paid.id,index:0,data:pdf.toString('base64')});
  await api.finishUpload(staff,{id:paid.id});
  await api.moderate(staff,{id:paid.id,status:'published'});
  const purchase={kind:'buy',resourceId:paid.id,confirmed:true,priceVnd:0};
  const book=await api.inquiry(ordinary,purchase);
  assert.equal((await api.inquiry(ordinary,purchase)).requestId,book.requestId);
  await assert.rejects(()=>api.reportTransfer(other,{id:book.requestId}),e=>e.status===404);
  await assert.rejects(()=>api.reportTransfer(ordinary,{id:book.requestId,receiptSent:true}),e=>e.status===404);
  await api.reportTransfer(ordinary,{id:book.requestId});
  await assert.rejects(()=>api.reportTransfer(other,{id:book.requestId,receiptSent:true}),e=>e.status===404);
  await api.reportTransfer(ordinary,{id:book.requestId,receiptSent:true});
  await pool.query('UPDATE ps_resources SET price_vnd=900000 WHERE id=$1',[paid.id]);
  const row=(await api.myInquiries(ordinary)).requests.find(x=>x.id===book.requestId);
  assert.equal(row.priceVnd,120000);assert.equal(row.reported,true);assert.equal(row.receiptSent,true);
  await assert.rejects(()=>api.downloadChunk(ordinary,paid.id,0),e=>e.status===403);
  await api.updateInquiry(staff,{id:book.requestId,status:'fulfilled',confirmedFulfillment:true});
  assert.deepEqual(await api.downloadChunk(ordinary,paid.id,0),pdf);
  await assert.rejects(()=>api.downloadInfo(other,paid.id),e=>e.status===403);
  assert.equal(seeded[0].preview.length,4);
  for(const item of seeded){
   if(!item.groups.length){assert.equal(item.distribution,undefined);continue}
   assert.equal(Object.keys(item.distribution).length,item.groups.reduce((a,g)=>a+g[1],0));
   for(const counts of Object.values(item.distribution)){
    assert.equal(counts.length,5);
    assert.equal(counts.reduce((a,n)=>a+n,0),item.sampleSize);
   }
  }
  assert.equal(customSale.distribution,undefined);
  const firstColumn=seeded[0].preview[0][5];
  const histogram=[0,0,0,0,0];
  for(const line of curatedCsv.trim().split('\n').slice(1))histogram[Number(line.split(',')[5])-1]++;
  assert.deepEqual(seeded[0].distribution[firstColumn],histogram);
  assert.equal(seeded[0].preview[0].join(','),curatedCsv.split('\n')[0]);
  assert.equal(api.magicOK('mp4',pdf),false);
  const clip=Buffer.from('000000206674797069736f6d0000020069736f6d','hex');
  const video=await api.beginUpload(staff,uploadForm('ebook',clip,{fileName:'lesson.mp4'}));
  await api.uploadChunk(staff,{id:video.id,index:0,data:clip.toString('base64')});
  await api.finishUpload(staff,{id:video.id});
  await api.moderate(staff,{id:video.id,status:'published'});
  await assert.rejects(()=>api.downloadInfo(ordinary,video.id),e=>e.status===403);
  const videoOrder=await api.inquiry(ordinary,{kind:'buy',resourceId:video.id,confirmed:true});
  await api.updateInquiry(staff,{id:videoOrder.requestId,status:'fulfilled',confirmedFulfillment:true});
  assert.deepEqual(await api.downloadChunk(ordinary,video.id,0),clip);
  await pool.query("UPDATE ps_resources SET price_vnd=150000 WHERE id=$1",[seeded[0].id]);
  await pool.query("UPDATE ps_resource_requests SET quoted_vnd=NULL,details='Mua tài liệu · 150000 VND' WHERE id=$1",[curatedOrder.requestId]);
  delete require.cache[require.resolve('../lib/resources')];
  const updated=require('../lib/resources');
  const after=(await updated.list(other,{kind:'dataset'})).resources;
  assert.equal(after.length,11);
  assert.equal(after.find(x=>x.id===seeded[0].id).priceVnd,500000);
  assert.equal((await updated.myInquiries(other)).requests.find(x=>x.id===curatedOrder.requestId).priceVnd,150000);
  console.log('PASS: private uploads and moderation, download controls, licensed data enquiries');
 }finally{
  db.setTestAdapter(null);
  if(oldNode===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=oldNode;
  if(oldDB===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=oldDB;
  await pool.end().catch(()=>{});
  if(created)await owner.query('DROP SCHEMA IF EXISTS "'+schema+'" CASCADE').catch(()=>{});
  await owner.end().catch(()=>{});
 }
});


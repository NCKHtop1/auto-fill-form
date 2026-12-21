'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const curated=require('../lib/curated-datasets');

test('PandaStudy offers ten reproducible paid synthetic teaching datasets',()=>{
 const items=curated.catalogue();
 assert.equal(items.length,10);
 assert.deepEqual(items.map(x=>x.priceVnd).sort((a,b)=>a-b),[500000,550000,550000,600000,650000,650000,700000,750000,800000,850000]);
 assert.deepEqual(Array.from(new Set(items.map(x=>x.subject))).sort(),['AMOS','SPSS','SmartPLS','Stata']);
 for(const item of items){
  assert.equal(item.materialKind,'synthetic');
  assert.match(item.summary,/mô phỏng/);
  assert.match(item.rightsStatement,/không sử dụng dữ liệu cá nhân/);
  assert.equal(item.csv,curated.datasetCsv(item),'deterministic production content');
  const lines=item.csv.trim().split('\n');
  assert.equal(lines.length,item.sampleSize+1);
  assert(Buffer.byteLength(item.csv,'utf8')>1500);
  assert(Buffer.byteLength(item.csv,'utf8')<600*1024,'one protected SQL chunk');
  const labels=lines[0].split(',');
  assert.equal(new Set(labels).size,labels.length,'headers unique');
  if(!item.groups.length){
   const data=lines.slice(1).map(row=>row.split(',').map(Number));
   assert(data.every(row=>row.length===labels.length&&row.every(Number.isFinite)));
   if(labels.includes('doanh_nghiep'))assert.equal(new Set(data.map(row=>row[1]+':'+row[2])).size,600);
   if(labels.includes('roi_dich_vu'))assert.deepEqual([...new Set(data.map(row=>row[5]))].sort(),[0,1]);
   if(labels.includes('thang'))assert(data.every((row,i)=>row[1]*12+row[2]===2013*12+i+1));
   continue;
  }
  assert.deepEqual(labels.slice(0,5),['id','gioitinh','tuoi','nhom','kenh']);
  assert.equal(labels.length,item.groups.reduce((count,g)=>count+g[1],5));
  for(let i=1;i<lines.length;i++){
   const cells=lines[i].split(',');
   assert.equal(cells.length,labels.length);
   assert.equal(Number(cells[0]),i);
   for(let j=5;j<cells.length;j++){
    const value=Number(cells[j]);
    assert(Number.isInteger(value)&&value>=1&&value<=5);
   }
  }
 }
});


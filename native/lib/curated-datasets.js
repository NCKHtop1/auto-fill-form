'use strict';

/**
 * Original PandaStudy synthetic practice datasets, NOT collected survey responses.
 * The fixed seeds and model descriptions make catalogue rows reproducible.
 * Prices reflect a proposed educational-data catalogue, not a claim of real respondents.
 */
const PRODUCTS=Object.freeze([
 Object.freeze({
  key:'ps-spss-online-shopping-v1',
  title:'SPSS · Hành vi mua sắm trực tuyến (180 mẫu mô phỏng)',
  summary:'180 dòng dữ liệu mô phỏng Likert 1–5 để thực hành thống kê mô tả, Cronbach Alpha, EFA và hồi quy. Các nhóm biến CL (chất lượng), GT (giá trị), NT (niềm tin), YD (ý định mua); có tuổi, giới tính và kênh mua. Không phải dữ liệu khảo sát thật.',
  subject:'SPSS',methodology:'Cronbach Alpha · EFA · Hồi quy tuyến tính',
  sampleSize:180,priceVnd:500000,seed:231501,
  fileName:'pandastudy_spss_muasam_180_mophong.csv',
  groups:[['CL',4],['GT',4],['NT',4],['YD',3]]
 }),
 Object.freeze({
  key:'ps-spss-service-satisfaction-v1',
  title:'SPSS · Chất lượng dịch vụ & sự hài lòng (260 mẫu mô phỏng)',
  summary:'260 dòng dữ liệu mô phỏng Likert 1–5, gồm CS (cơ sở vật chất), DU (đáp ứng), TC (tin cậy), HL (hài lòng), TT (tiếp tục sử dụng). Dành cho thực hành Alpha, EFA, hồi quy đa biến và kiểm tra phân nhóm. Không phải dữ liệu khảo sát thật.',
  subject:'SPSS',methodology:'Cronbach Alpha · EFA · Hồi quy đa biến',
  sampleSize:260,priceVnd:550000,seed:231502,
  fileName:'pandastudy_spss_dichvu_260_mophong.csv',
  groups:[['CS',4],['DU',4],['TC',4],['HL',4],['TT',3]]
 }),
 Object.freeze({
  key:'ps-smartpls-education-ai-v1',
  title:'SmartPLS · Chấp nhận AI trong học tập (320 mẫu mô phỏng)',
  summary:'320 dòng dữ liệu mô phỏng Likert 1–5, gồm HI (hữu ích), DS (dễ sử dụng), TD (thái độ), YN (ý định), SD (sử dụng); có nhóm tuổi và đặc điểm người học. Dùng luyện mô hình đo lường, PLS-SEM và bootstrap. Không phải dữ liệu khảo sát thật.',
  subject:'SmartPLS',methodology:'PLS-SEM · Outer loadings · HTMT · Bootstrapping',
  sampleSize:320,priceVnd:650000,seed:231503,
  fileName:'pandastudy_smartpls_aihoctap_320_mophong.csv',
  groups:[['HI',4],['DS',4],['TD',4],['YN',4],['SD',3]]
 }),
 Object.freeze({
  key:'ps-amos-brand-experience-v1',
  title:'AMOS · Trải nghiệm thương hiệu & lòng trung thành (450 mẫu mô phỏng)',
  summary:'450 dòng dữ liệu mô phỏng Likert 1–5, gồm HT (hình ảnh), NB (nhận biết), CX (cảm xúc), HL (hài lòng), TT (trung thành). Dùng thực hành CFA, mô hình SEM và kiểm tra giả thuyết; không cam kết chỉ số phù hợp mô hình. Không phải dữ liệu khảo sát thật.',
  subject:'AMOS',methodology:'CFA · SEM · Phân tích mối quan hệ biến tiềm ẩn',
  sampleSize:450,priceVnd:800000,seed:231504,
  fileName:'pandastudy_amos_thuonghieu_450_mophong.csv',
  groups:[['HT',4],['NB',4],['CX',4],['HL',4],['TT',3]]
 }),
 ...[
  ['spss-work','SPSS','Gắn kết và ý định nghỉ việc',240,550000,'Lương, hỗ trợ, áp lực, gắn kết, ý định nghỉ việc','Alpha · EFA · Hồi quy đa biến',['LU','HT','AL','GK','NV']],
  ['pls-green','SmartPLS','Tiêu dùng xanh của Gen Z',360,700000,'Nhận thức, chuẩn chủ quan, giá trị, thái độ, ý định mua xanh','PLS-SEM · Trung gian · Bootstrap',['NT','CC','GT','TD','YD']],
  ['amos-wallet','AMOS','Niềm tin vào ví điện tử',420,750000,'Bảo mật, tiện ích, rủi ro, niềm tin, tiếp tục sử dụng','CFA · SEM · Giá trị phân biệt',['BM','TI','RR','NT','SD']],
  ['stata-panel','Stata','Đòn bẩy và hiệu quả doanh nghiệp',600,850000,'60 doanh nghiệp × 10 năm (2015–2024). Mỗi dòng là một doanh nghiệp trong một năm. Quy mô là log tài sản, đòn bẩy, tăng trưởng và ROA tính theo %.','Dữ liệu bảng · FE/RE · Hausman',[]],
  ['stata-logit','Stata','Khách hàng rời dịch vụ thuê bao',800,650000,'Mỗi dòng là một thuê bao. Phí tháng tính bằng nghìn đồng, số lần hỗ trợ tính trong quý. Rời dịch vụ và tự động gia hạn có mã 1 = có, 0 = không.','Logit · Probit · Hiệu ứng biên',[]],
  ['spss-sales','SPSS','Mùa vụ trong doanh số bán lẻ',144,600000,'144 tháng liên tục từ 2013 đến 2024. Chi quảng cáo và doanh thu tính bằng triệu đồng. Khuyến mãi có mã 1 = có, 0 = không.','Chuỗi thời gian · Mùa vụ · ARIMA',[]]
 ].map(([id,subject,name,sampleSize,priceVnd,description,methodology,keys],i)=>Object.freeze({
  key:'ps-'+id+'-v1',subject,sampleSize,priceVnd,seed:231505+i,methodology,
  fileName:'pandastudy_'+id+'_'+sampleSize+'_mophong.csv',
  title:subject+' · '+name+' ('+sampleSize+' dòng mô phỏng)',
  summary:sampleSize+' dòng mô phỏng. '+description+(keys.length?'. Mỗi nhóm có 4 biến Likert 1–5.':'')+' Chỉ dùng để thực hành.',
  groups:keys.map(key=>[key,4])
 }))
]);
const RIGHTS='PandaStudy tự tạo dữ liệu tổng hợp bằng mã giả lập cố định; không sử dụng dữ liệu cá nhân hay phản hồi khảo sát thật. Chỉ dùng giảng dạy, học và kiểm thử phương pháp.';
function rng(seed){
 let state=seed>>>0;
 return ()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 };
}
function standardNormal(random){
 const u=Math.max(1e-9,random()),v=random();
 return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
}
function likert(x){return Math.max(1,Math.min(5,Math.round(x)))}
function numericCsv(item,random){
 const noise=()=>standardNormal(random);
 const rows=[];
 if(item.key==='ps-stata-panel-v1'){
  rows.push('id,doanh_nghiep,nam,ln_tai_san,don_bay_pct,tang_truong_pct,roa_pct');
  for(let firm=1;firm<=60;firm++){
   const scale=10+noise(),effect=2*noise(),base=25+random()*45;
   for(let t=0;t<10;t++){
    const assets=scale+.07*t+.1*noise(),debt=Math.min(97,Math.max(1,base+8*noise())),growth=6+12*noise();
    const roa=9+effect+.6*(assets-10)-.09*debt+.16*growth+2.5*noise()-(t===5?3:0);
    rows.push([rows.length,firm,2015+t,...[assets,debt,growth,roa].map(x=>x.toFixed(2))].join(','));
   }
  }
 }else if(item.key==='ps-stata-logit-v1'){
  rows.push('id,so_thang,phi_thang_nghin,lan_ho_tro,tu_gia_han,roi_dich_vu');
  for(let i=1;i<=item.sampleSize;i++){
   const months=1+Math.floor(random()*60),fee=50+Math.floor(400*random()),support=Math.floor(6*random()),auto=Number(random()<.55);
   const score=-1.6-.035*months+.004*fee+.35*support-.95*auto;
   rows.push([i,months,fee,support,auto,Number(random()<1/(1+Math.exp(-score)))].join(','));
  }
 }else if(item.key==='ps-spss-sales-v1'){
  rows.push('id,nam,thang,quang_cao_trieu,khuyen_mai,doanh_thu_trieu');
  let residual=0;
  for(let t=0;t<item.sampleSize;t++){
   const ads=15+random()*30,promo=Number(random()<.25);
   residual=.55*residual+18*noise();
   const sales=260+1.8*t+45*Math.cos(Math.PI*t/6)+ads*2.5+promo*55+residual;
   rows.push([t+1,2013+Math.floor(t/12),1+t%12,ads.toFixed(2),promo,sales.toFixed(2)].join(','));
  }
 }else throw Error('Missing dataset generator');
 return rows.join('\n')+'\n';
}
function datasetCsv(item){
 if(!item||!PRODUCTS.some(p=>p.key===item.key))throw new Error('Unknown curated dataset.');
 const random=rng(item.seed),head=['id','gioitinh','tuoi','nhom','kenh'];
 if(!item.groups.length)return numericCsv(item,random);
 for(const group of item.groups)
  for(let j=1;j<=group[1];j++)head.push(group[0]+j);
 const rows=[head.join(',')];
 for(let i=0;i<item.sampleSize;i++){
  const common=standardNormal(random);
  const personal=standardNormal(random);
  const background=standardNormal(random);
  const row=[i+1,1+Math.floor(random()*2),18+Math.floor(random()*37),
   1+Math.floor(random()*4),1+Math.floor(random()*3)];
  let previous=0;
  for(let g=0;g<item.groups.length;g++){
   const [prefix,count]=item.groups[g];
   // Shared factors create interpretable, imperfect covariance for practice.
   // Individual item error avoids manufacturing guaranteed significance/fit.
   const latent=.47*common+.42*standardNormal(random)+.27*personal+
      .15*background+(g>0?.18*previous:0);
   previous=latent;
   for(let j=0;j<count;j++){
    const idiosyncratic=.74*standardNormal(random);
    const value=3.04+.66*latent+idiosyncratic+((j%2)-.5)*.14;
    row.push(likert(value));
   }
  }
  rows.push(row.join(','));
 }
 return rows.join('\n')+'\n';
}
function catalogue(){
 return PRODUCTS.map(p=>Object.freeze({
  ...p,materialKind:'synthetic',rightsStatement:RIGHTS,
  csv:datasetCsv(p)
 }));
}
module.exports={PRODUCTS,RIGHTS,catalogue,datasetCsv};

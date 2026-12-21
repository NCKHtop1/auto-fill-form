(function(){
'use strict';
const main=document.querySelector('main'),blog=document.getElementById('blog');
if(!main||!blog)return;
function create(sectionId,heading){
 const node=document.createElement('section');node.id=sectionId;node.className='section-block hidden ps-market';node.setAttribute('aria-label',heading);
 return node;
}
const data=create('data','Gian hàng dữ liệu mẫu'),ebooks=create('ebooks','Video và Ebook PandaStudy');
data.innerHTML=[
 '<div id="psCatalog"><div class="ps-market-hero"><h2>Data có sẵn</h2>',
 '<p>Giá từ 500.000 đ/bộ. Xem trước 3 dòng mẫu và phương pháp phân tích. Dữ liệu mô phỏng dùng để luyện tập, không thay thế khảo sát thật.</p>',
 '<a href="/samples/pandastudy_spss_demo_synthetic.csv" download>Tải miễn phí bộ dữ liệu mẫu CSV (120 dòng)</a><div class="ps-tools"><button id="psWatch" type="button">▶ Cách mua và tải data · 42 giây</button><button id="psAudio" type="button" aria-pressed="false">Âm nhấp chuột · Tắt</button></div></div>',
 '<div class="ps-resource-toolbar"><input type="search" id="psSearch" aria-label="Tìm bộ dữ liệu" placeholder="Tìm đề tài, cỡ mẫu, EFA, hồi quy…">',
 '<select id="psDataFilter" aria-label="Lọc dữ liệu"><option value="">Tất cả</option><option>SPSS</option>',
 '<option>Stata</option><option>AMOS</option><option>SmartPLS</option><option>Khác</option></select></div>',
 '<p id="psShareNotice" role="status"></p><details id="psCompare" hidden><summary>So sánh nhanh</summary><div id="psCompareBody"></div></details>',
 '<div id="psDataGrid" class="ps-resource-grid" aria-live="polite"></div>',
 '</div>',
 '<div id="psInstall" class="ps-market-panel" hidden><h2>Hỗ trợ cài phần mềm</h2>',
 '<p>Chọn phần mềm và hệ điều hành. PandaStudy sẽ kiểm tra khả năng tương thích và báo phí qua email. Bạn cần có giấy phép hợp lệ hoặc dùng bản thử nghiệm chính thức.</p>',
 '<form id="psInstallForm" class="ps-market-form"><label>Phần mềm<select name="program"><option>SPSS</option><option>Stata</option><option>AMOS</option><option>SmartPLS</option><option>EViews</option></select></label>',
 '<label>Hệ điều hành<select name="os"><option>Windows 11</option><option>Windows 10</option><option>macOS</option><option>Khác</option></select></label>',
 '<label class="ps-wide">Phiên bản cần cài hoặc lỗi đang gặp<textarea name="notes" maxlength="1500" placeholder="Ví dụ: Trường cấp SPSS 29, mình cần hỗ trợ kích hoạt. Không gửi mật khẩu hay mã bản quyền."></textarea></label>',
 '<button>Gửi yêu cầu hỗ trợ</button></form><p id="psInstallStatus" role="status"></p></div>',
 '<div class="ps-market-panel" id="psDataOrder">',
 '<h3>Đặt bộ dữ liệu theo đề bài</h3>',
 '<p>Hãy mô tả số lượng mẫu, biến, phương pháp phân tích và định dạng mong muốn. ',
 'Quản trị viên sẽ trao đổi báo giá riêng; biểu mẫu này <strong>không thu tiền</strong> và không trừ phiếu Google Form.</p>',
 '<form class="ps-market-form" id="psDataInquiryForm">',
 '<label>Chủ đề / tên mô hình <input name="topic" maxlength="180" required placeholder="Ví dụ: Mô hình chất lượng dịch vụ"></label>',
 '<label>Phần mềm / phương pháp <select name="method"><option>SPSS</option><option>Stata</option><option>AMOS</option>',
 '<option>SmartPLS</option><option>Excel / CSV</option><option>Khác</option></select></label>',
 '<label class="ps-wide">Yêu cầu chi tiết <textarea name="details" maxlength="2300" required placeholder="Mục tiêu học tập, biến quan sát, cỡ mẫu mong muốn, định dạng và thời hạn..."></textarea></label>',
 '<label class="ps-check ps-wide"><input type="checkbox" name="confirmed" required> ',
 '<span>Tôi hiểu đây là yêu cầu tư vấn, chưa phát sinh thanh toán; dữ liệu phải được sử dụng đúng mục đích và không giả làm khảo sát thực tế.</span></label>',
 '<button type="submit">Gửi yêu cầu đến quản trị viên</button></form>',
 '<p class="ps-resource-status" id="psDataOrderStatus" role="status"></p></div>',
 '<div id="psDatasetAdmin" class="ps-market-panel" hidden>',
 '<h3>Quản trị viên · Đăng bộ dữ liệu có sẵn</h3>',
 '<p>Chỉ xuất bản tệp mà bạn sở hữu hoặc được phép phân phối. Dữ liệu tổng hợp/mô phỏng phải được ghi rõ.',
 ' Giá là giá bộ dữ liệu, không liên quan số phiếu PandaStudy.</p>',
 '<form class="ps-market-form" id="psDataUploadForm">',
 '<label>Tên bộ dữ liệu <input name="title" maxlength="160" required></label>',
 '<label>Phần mềm <select name="subject"><option>SPSS</option><option>Stata</option><option>AMOS</option><option>SmartPLS</option><option>Khác</option></select></label>',
 '<label>Phương pháp / mô hình <input name="methodology" maxlength="220" placeholder="Cronbach, EFA, CFA, SEM..."></label>',
 '<label>Cỡ mẫu <input name="sampleSize" type="number" min="1" max="1000000"></label>',
 '<label>Nguồn gốc <select name="materialKind" required><option value="synthetic">Dữ liệu mô phỏng</option>',
 '<option value="licensed">Được phép phân phối</option><option value="public">Dữ liệu công khai hợp lệ</option></select></label>',
 '<label>Giá (0 hoặc từ 500.000 đ) <input name="priceVnd" type="number" min="0" max="50000000" step="1000" value="0" required></label>',
 '<label class="ps-wide">Mô tả biến, kết cấu và kết quả mẫu <textarea name="summary" maxlength="1600" required></textarea></label>',
 '<label class="ps-wide">Căn cứ quyền sử dụng / giấy phép <input name="rightsStatement" maxlength="400" required></label>',
 '<label class="ps-wide">Tải dữ liệu (CSV/XLSX/XLS/SAV/DTA/JSON/ZIP, tối đa 12 MB) ',
 '<input name="file" type="file" accept=".csv,.tsv,.xlsx,.xls,.sav,.dta,.json,.zip" required></label>',
 '<label class="ps-check ps-wide"><input type="checkbox" name="rightsConfirmed" required><span>Tôi có quyền chia sẻ/bán tệp này,',
 ' không chứa thông tin cá nhân chưa được phép và không trình bày dữ liệu mô phỏng là khảo sát thật.</span></label>',
 '<button type="submit">Tải lên & gửi duyệt</button></form>',
 '<p id="psDataUploadStatus" class="ps-resource-status" role="status"></p></div>'
].join('');
ebooks.innerHTML=[
 '<div class="ps-resource-toolbar"><h2 id="psShelfTitle">Ebook</h2><button id="psReloadEbooks" class="ps-secondary" type="button">Làm mới</button></div>',
 '<div id="psEbookGrid" class="ps-resource-grid" aria-live="polite"></div>',
 '<div class="ps-market-panel" id="psEbookUploadPanel" hidden>',
 '<h3>Quản trị viên · Đăng bán Ebook hoặc video</h3>',
 '<p>Nhập giá bán, tải tệp rồi duyệt đăng ở cuối trang. Giá 0 đồng cho phép tải miễn phí.</p>',
 '<form class="ps-market-form" id="psEbookUploadForm">',
 '<label>Giá bán (VNĐ)<input name="priceVnd" type="number" min="0" max="50000000" step="1000" placeholder="Nhập giá" required></label>',
 '<label>Tên tài liệu <input name="title" required maxlength="160"></label>',
 '<label>Chủ đề <select name="subject"><option>SPSS</option><option>Stata</option><option>AMOS</option><option>SmartPLS</option>',
 '<option>Excel / Phân tích dữ liệu</option><option>Nghiên cứu khoa học</option><option>Khác</option></select></label>',
 '<label class="ps-wide">Giới thiệu nội dung <textarea name="summary" maxlength="1600" required></textarea></label>',
 '<label class="ps-wide">Tác giả / nguồn / giấy phép chia sẻ <input name="rightsStatement" maxlength="400" required placeholder="Tên tác giả và quyền chia sẻ..."></label>',
 '<label class="ps-wide">Tệp PDF, EPUB hoặc video MP4 (tối đa 12 MB)<input name="file" type="file" accept=".pdf,.epub,.mp4" required></label>',
 '<label class="ps-check ps-wide"><input type="checkbox" name="rightsConfirmed" required><span>Tôi có quyền chia sẻ hợp pháp tài liệu,',
 ' không tải nội dung vi phạm bản quyền và đồng ý để PandaStudy kiểm duyệt trước khi đăng.</span></label>',
 '<button type="submit">Gửi duyệt</button></form>',
 '<p id="psEbookUploadStatus" class="ps-resource-status" role="status"></p></div>',
 '<div class="ps-market-panel" id="psMinePanel" hidden><h3>Tài liệu của tôi</h3><div id="psMyEbooks"></div></div>',
 '<div class="ps-market-panel" id="psLibraryAdmin" hidden><h3>Quản trị viên · Duyệt tài liệu</h3>',
 '<div id="psPendingResources"></div><h3 style="margin-top:24px">Quản lý đơn hàng · Ebook, video và data</h3>',
 '<div id="psResourceInquiries"></div></div>'
].join('');
blog.after(data,ebooks);
const $=selector=>document.querySelector(selector);
const status=(node,message,error=false)=>{if(!node)return;node.textContent=message||'';node.classList.toggle('is-error',error)};
const node=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
const humanSize=n=>(Number(n||0)/1048576).toFixed(2)+' MB';
async function api(action,{method='GET',params={},body}={}){
 let url='/api/resources';
 const opts={credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(30000)};
 if(method==='GET')url+='?'+new URLSearchParams({action,...params});
 else{opts.method=method;opts.headers['Content-Type']='application/json';opts.body=JSON.stringify({action,...body})}
 let response;
 try{response=await fetch(url,opts)}
 catch(e){throw new Error(e?.name==='TimeoutError'?'Hết thời gian chờ máy chủ. Hãy kiểm tra trạng thái trước khi gửi lại.':'Không kết nối được thư viện.')}
 const json=await response.json().catch(()=>({}));
 if(!response.ok||!json.ok)throw new Error(json.error||'Có lỗi HTTP '+response.status);
 return json;
}
let isAdmin=false,datasets=[],bookList=[],loading=false;
function badge(text){return node('span','',text)}
function empty(place,message){place.replaceChildren(node('div','ps-resource-empty',message))}
const models={
 'ps-spss-work-v1':['SPSS 03',['Lương','Hỗ trợ','Áp lực'],'Gắn kết → Ý định nghỉ việc','Điều gì khiến nhân viên muốn ở lại?'],
 'ps-pls-green-v1':['PLS 02',['Nhận thức','Chuẩn chủ quan','Giá trị'],'Thái độ → Ý định mua xanh','Thái độ có đóng vai trò trung gian trong mua sắm xanh?'],
 'ps-amos-wallet-v1':['AMOS 02',['Bảo mật','Tiện ích','Rủi ro'],'Niềm tin → Tiếp tục sử dụng','Niềm tin có giúp ví điện tử giữ chân người dùng?'],
 'ps-stata-panel-v1':['Stata 01',['Đòn bẩy','Quy mô','Tăng trưởng'],'ROA','Đòn bẩy liên quan thế nào đến ROA của cùng doanh nghiệp qua các năm?'],
 'ps-stata-logit-v1':['Stata 02',['Thời gian','Phí tháng','Hỗ trợ','Tự gia hạn'],'Rời dịch vụ','Thuê bao nào có khả năng rời dịch vụ cao hơn?'],
 'ps-spss-sales-v1':['SPSS 04',['Thời gian','Quảng cáo','Khuyến mãi'],'Doanh thu','Doanh thu biến động theo mùa như thế nào?'],
 'ps-spss-online-shopping-v1':['SPSS 01',['Chất lượng','Giá trị','Niềm tin'],'Ý định mua','Yếu tố nào gắn với ý định mua hàng online?'],
 'ps-spss-service-satisfaction-v1':['SPSS 02',['Cơ sở vật chất','Đáp ứng','Tin cậy'],'Hài lòng → Tiếp tục sử dụng','Khách hàng hài lòng hơn có muốn quay lại?'],
 'ps-smartpls-education-ai-v1':['PLS 01',['Hữu ích','Dễ sử dụng','Thái độ'],'Ý định → Sử dụng','Điều gì khiến sinh viên muốn sử dụng AI để học?'],
 'ps-amos-brand-experience-v1':['AMOS 01',['Hình ảnh','Nhận biết','Cảm xúc'],'Hài lòng → Trung thành','Trải nghiệm thương hiệu có liên quan đến lòng trung thành?']
};
function diagram(model){
 const box=node('div','ps-model');
 const left=node('div','ps-factors');
 model[1].forEach(t=>left.append(node('span','',t)));
 box.append(left,node('span','ps-arrow','→'),node('strong','',model[2]));
 box.setAttribute('aria-label','Mô hình gợi ý để thực hành');
 return box;
}
const detail=node('dialog','ps-detail');
detail.setAttribute('aria-labelledby','psDetailTitle');
document.body.append(detail);
detail.addEventListener('click',e=>{if(e.target===detail)detail.close()});
const movie=node('dialog','ps-movie');
movie.setAttribute('aria-label','Hướng dẫn mua data');
const dismiss=node('button','ps-secondary','Đóng ×'),video=node('video');
video.controls=true;video.playsInline=true;video.preload='none';
video.src='/panda-shop.mp4?v=1';
movie.append(dismiss,video);document.body.append(movie);
dismiss.onclick=()=>movie.close();
movie.onclose=()=>video.pause();
function playGuide(){
 document.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause()});
 movie.showModal();video.play().catch(()=>{});
}
$('#psWatch').onclick=playGuide;
let audio;
const sound=$('#psAudio');
function soundState(enabled){
 sound.textContent='Âm nhấp chuột · '+(enabled?'Bật':'Tắt');
 sound.setAttribute('aria-pressed',String(enabled));
}
try{soundState(localStorage.getItem('psShopClicks')==='1')}catch{}
sound.onclick=()=>{
 soundState(sound.getAttribute('aria-pressed')!=='true');
 try{localStorage.setItem('psShopClicks',sound.getAttribute('aria-pressed')==='true'?'1':'0')}catch{}
};
document.addEventListener('click',e=>{
 const btn=e.target.closest('#psCatalog button,.ps-detail button,.ps-flow button');
 if(!btn||btn.id==='psWatch'||!e.isTrusted)return;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&btn.animate)
  btn.animate([{scale:'1'},{scale:'.965'},{scale:'1'}],{duration:170});
 if(sound.getAttribute('aria-pressed')!=='true')return;
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  tone.frequency.setValueAtTime(940,t);tone.frequency.exponentialRampToValueAtTime(390,t+.05);
  gain.gain.setValueAtTime(.045,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.07);
  tone.connect(gain).connect(audio.destination);tone.start(t);tone.stop(t+.08);
 }catch{soundState(false)}
});
const activeOrders=new Map();
function orderAction(item,button){
 const saved=activeOrders.get(item.id);
 button.textContent=saved?(saved.status==='fulfilled'?'Tải lại':saved.receiptSent?'Xem đối soát':saved.reported?'Gửi biên lai':'Tiếp tục thanh toán'):button.dataset.label;
 button.onclick=()=>{
  const order=activeOrders.get(item.id);
  if(!item.priceVnd||order?.status==='fulfilled')return download(item);
  if(order)return resumeOrder(order).catch(e=>alert(e.message));
  return checkout(item,button);
 };
}
function updateButtons(){
 document.querySelectorAll('[data-product-action]').forEach(btn=>{
  const item=[...datasets,...bookList].find(x=>x.id===btn.dataset.productAction);
  if(item)orderAction(item,btn);
 });
}
function showDistribution(item,panel){
 if(!item.distribution||!Object.keys(item.distribution).length)return;
 const section=node('section','ps-distribution'),head=node('div','ps-chart-head');
 const field=node('select');field.setAttribute('aria-label','Chọn biến quan sát');
 for(const key of Object.keys(item.distribution))field.append(new Option(key,key));
 head.append(node('h3','','Phân bố điểm theo biến'),field);
 const graph=node('div','ps-bars'),summary=node('p');
 summary.setAttribute('aria-live','polite');
 function change(){
  const counts=item.distribution[field.value],total=counts.reduce((a,b)=>a+b,0);
  const mean=counts.reduce((a,b,i)=>a+b*(i+1),0)/total;
  summary.textContent=field.value+' · '+total+' dòng mô phỏng · Trung bình '+mean.toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2})+'/5';
  graph.replaceChildren();
  counts.forEach((n,i)=>{
   const line=node('div','ps-bar'),track=node('div'),fill=node('span');
   fill.style.width=(100*n/total)+'%';track.append(fill);
   line.append(node('span','',i+1+' điểm'),track,node('strong','',n+' dòng'));graph.append(line);
  });
 }
 field.onchange=change;change();
 section.append(head,summary,graph);panel.append(section);
}
function displayTitle(item){
 return models[item.catalogKey]?item.title.split(' · ').pop().split(' (')[0]:item.title;
}
function comparison(items){
 const body=$('#psCompareBody');body.replaceChildren();
 $('#psCompare summary').textContent='So sánh nhanh · '+items.length+' bộ dữ liệu';
 $('#psCompare').hidden=items.length<2;
 for(const item of items){
  const line=node('div','ps-compare-row');
  const title=node('button','ps-secondary',displayTitle(item));
  title.onclick=()=>openDataset(item);
  const n=item.groups?.reduce((a,g)=>a+g[1],0);
  line.append(title,node('span','',item.subject+(item.sampleSize?' · '+item.sampleSize+' mẫu':'')+(n?' · '+n+' biến':'')),
    node('span','',item.methodology||item.ext.toUpperCase()),node('strong','',item.priceVnd?money(item.priceVnd):'Miễn phí'));
  body.append(line);
 }
}
function openDataset(item){
 if(!item)return;
 const btn=node('button');
 btn.dataset.label=item.priceVnd?'Mua bộ dữ liệu':'Tải dữ liệu mẫu';
 orderAction(item,btn);
 showDetails(item,models[item.catalogKey],btn);
}
const requestId=()=>/^#data\/([1-9]\d*)$/.exec(location.hash)?.[1];
function openShared(){
 const id=requestId();if(!id||detail.open)return;
 const item=datasets.find(x=>x.id===id);
 if(item)openDataset(item);
 else $('#psShareNotice').textContent='Bộ dữ liệu này không còn trong danh mục. Bạn có thể chọn bộ khác bên dưới.';
}
detail.addEventListener('close',()=>{
 if(requestId())history.replaceState(null,'','#data');
});
function shareButton(item){
 const share=node('button','ps-secondary','Sao chép liên kết');
 share.onclick=async()=>{
  const url=location.origin+location.pathname+'#data/'+item.id;
  try{await navigator.clipboard.writeText(url);share.textContent='Đã sao chép'}catch{prompt('Liên kết bộ dữ liệu',url)}
 };
 return share;
}
function showDetails(item,model,btn){
 const panel=node('div','ps-detail-body'),title=node('h2','',item.title);
 title.id='psDetailTitle';
 const close=node('button','ps-secondary','Đóng ×');close.onclick=()=>detail.close();
 const bar=node('div','ps-detail-bar');
 bar.append(node('strong','',model?.[0]||item.subject),close);
 panel.append(bar,title,node('p','',item.summary));
 if(model){
  panel.append(node('h3','','Mô hình gợi ý'),diagram(model),node('p','','Đây là giả thuyết để luyện tập. Hãy tự kiểm định trên dữ liệu mô phỏng.'));
  if(item.groups){
   const keys=node('div','ps-resource-tags');
   item.groups.forEach(([key,n],i)=>keys.append(badge(key+'1–'+key+n+' · '+[...model[1],...model[2].split(' → ')][i])));
   panel.append(keys);
  }
 }
 if(item.preview?.length){
  const wrap=node('div','ps-table-scroll'),table=node('table');
  item.preview.forEach((row,i)=>{
   const tr=node('tr');row.forEach(v=>tr.append(node(i?'td':'th','',v)));table.append(tr);
  });
  wrap.append(table);
  panel.append(node('h3','','Xem trước 3 dòng trong tệp CSV'),wrap,node('small','','Cuộn ngang để xem các cột.'+(item.groups?.length?' Các biến quan sát dùng thang Likert 1–5.':'')));
 }
 showDistribution(item,panel);
 panel.append(node('h3','','Bạn nhận được gì?'),node('p','','01 tệp '+item.ext.toUpperCase()+' · '+humanSize(item.sizeBytes)+(item.methodology?' · '+item.methodology:'')));
 if(item.priceVnd&&!activeOrders.has(item.id))panel.append(node('p','','Tạo đơn, chuyển khoản đúng mã và gửi biên lai qua email. Sau khi PandaStudy xác nhận, bạn có thể tải tệp trong Đơn hàng của tôi.'));
 const buy=node('button','',btn.textContent+' · '+(item.priceVnd?money(item.priceVnd):'Miễn phí'));
 buy.onclick=()=>{detail.close();btn.click()};
 const foot=node('div','ps-detail-actions');foot.append(buy);
 if(item.kind==='dataset')foot.append(shareButton(item));
 panel.append(foot);
 detail.replaceChildren(panel);detail.showModal();detail.scrollTop=0;
}
function resourceCard(item){
 const card=node('article','ps-resource-card');
 const tags=node('div','ps-resource-tags'),model=models[item.catalogKey];
 const video=item.ext==='mp4';
 tags.append(badge(model?.[0]||item.subject),badge(item.ext.toUpperCase()));
 card.dataset.subject=item.subject;
 if(item.kind==='dataset')tags.append(badge(item.materialKind==='synthetic'?'Dữ liệu mô phỏng':item.materialKind==='public'?'Dữ liệu công khai':'Được phép phân phối'));
 card.append(tags,node('h4','',model?item.title.split(' · ').pop().split(' (')[0]:item.title));
 if(model){
  const count=item.groups?.reduce((n,g)=>n+g[1],0);
  card.append(node('p','ps-question',model[3]),diagram(model),node('p','ps-count',count?item.sampleSize+' mẫu · '+count+' biến quan sát · Likert 1–5':item.sampleSize+' dòng · '+({Stata:item.catalogKey.includes('panel')?'60 doanh nghiệp × 10 năm':'Biến kết quả 0/1',SPSS:'12 năm theo tháng'}[item.subject])));
 }else{
  card.append(node('p','',item.summary));
  if(item.sampleSize)card.append(node('p','ps-resource-meta',item.sampleSize+' mẫu'));
 }
 if(item.methodology)card.append(node('p','ps-resource-meta',item.methodology));
 card.append(node('p','ps-resource-price',item.priceVnd>0?money(item.priceVnd):'Miễn phí'));
 const buttons=node('div','ps-buy-row');
 const btn=node('button','',item.priceVnd>0?(video?'Mua video':item.kind==='ebook'?'Mua Ebook':'Mua bộ dữ liệu'):(video?'Tải video':item.kind==='ebook'?'Tải Ebook':'Tải dữ liệu mẫu'));
 btn.type='button';btn.dataset.productAction=item.id;btn.dataset.label=btn.textContent;orderAction(item,btn);
 const view=node('button','ps-secondary',model?'Xem mẫu':'Xem chi tiết');
 view.type='button';view.onclick=()=>showDetails(item,model,btn);
 buttons.append(view,btn);card.append(buttons);
 return card;
}
const starter=node('article','ps-starter');
starter.innerHTML=`
 <div class="ps-book-jacket"><small>PANDASTUDY　/　01</small><strong>Đọc dữ liệu<br>từ con số 0</strong><span>Thực hành với 120 dòng CSV</span></div>
 <div class="ps-starter-copy"><span class="ps-market-eyebrow">SỔ TAY MIỄN PHÍ</span>
 <h3>Từ bảng khảo sát đến kết quả đầu tiên</h3>
 <p>Học cách đọc tên cột, đếm tần số và kiểm tra điểm trung bình. Bạn có thể làm bài ngay trong trình duyệt hoặc mở tệp bằng Excel.</p>
 <button type="button" aria-expanded="false" aria-controls="psLesson">Đọc và thực hành</button>
 <a class="ps-shop-mail" href="/samples/pandastudy_spss_demo_synthetic.csv" download>Tải CSV miễn phí ↓</a></div>
 <section id="psLesson" hidden>
 <h3>1. Nhận biết từng cột</h3>
 <p>Mỗi dòng là một quan sát mô phỏng. <b>id</b> là mã dòng, <b>nhom</b> là nhóm A, B hoặc C, <b>tuoi</b> là tuổi. Mười cột còn lại thuộc ba nhóm DV, TH và HL với điểm từ 1 đến 5. Đừng đưa cột mã dòng vào phép tính điểm.</p>
 <h3>2. Đếm tần số</h3>
 <p>Ví dụ, cột DV1 nằm ở cột D của tệp. Trong Excel, dùng <code>=COUNTIF(D2:D121,4)</code> để đếm số dòng đạt 4 điểm. Nếu Excel dùng dấu chấm phẩy để phân cách tham số, hãy thay dấu phẩy trong công thức.</p>
 <div id="psLessonChart" aria-live="polite"></div>
 <h3>3. Thử kiểm tra kết quả</h3>
 <form id="psQuiz"><label for="psAnswer">Trong cột DV1, bao nhiêu dòng đạt ít nhất 4 điểm?</label><div class="ps-quiz-row"><input type="number" min="0" max="120" required id="psAnswer" placeholder="Số dòng"><button>Kiểm tra</button></div><p role="status" id="psFeedback"></p></form>
 <details><summary>Cách tính và đối chiếu trong Excel</summary><p>DV1 có 33 dòng ở mức 4 và 8 dòng ở mức 5. Tổng cộng là 41/120 dòng, khoảng 34,2%. Bạn có thể kiểm tra bằng <code>=COUNTIF(D2:D121,"&gt;=4")</code>. Điểm trung bình là 370/120 ≈ 3,08, tính bằng <code>=AVERAGE(D2:D121)</code>.</p></details>
 <p>Đây là kết quả của tệp mô phỏng. Chỉ dùng các con số này để luyện tập.</p>
 <a href="#blog/huong-dan-spss" class="ps-shop-mail">Đọc tiếp bài hướng dẫn SPSS →</a>
 </section>`;
const lesson=starter.querySelector('#psLesson'),readButton=starter.querySelector('button');
readButton.onclick=async()=>{
 lesson.hidden=!lesson.hidden;readButton.setAttribute('aria-expanded',String(!lesson.hidden));
 if(lesson.hidden)return;
 lesson.scrollIntoView({block:'start'});
 const chart=$('#psLessonChart');
 if(chart.children.length)return;
 chart.textContent='Đang đọc tệp mẫu…';
 try{
  const response=await fetch('/samples/pandastudy_spss_demo_synthetic.csv');
  if(!response.ok)throw Error();
  const [header,...rows]=(await response.text()).trim().split(/\r?\n/).map(row=>row.split(','));
  if(rows.length!==120||header[3]!=='DV1')throw Error();
  const distribution={};
  header.slice(3).forEach((key,i)=>{
   const counts=[0,0,0,0,0];
   for(const row of rows)counts[Number(row[i+3])-1]++;
   distribution[key]=counts;
  });
  chart.replaceChildren();showDistribution({distribution},chart);
 }catch{chart.textContent='Chưa tải được biểu đồ. Bạn có thể mở tệp CSV để thực hành.'}
};
starter.querySelector('form').onsubmit=event=>{
 event.preventDefault();
 $('#psFeedback').textContent=Number($('#psAnswer').value)===41?'Chính xác! 33 + 8 = 41 dòng, chiếm khoảng 34,2%.':'Chọn DV1 trong biểu đồ rồi cộng số dòng ở cả hai mức 4 và 5 nhé.';
};
const freeVideo=node('article','ps-free-video');
freeVideo.innerHTML='<video controls playsinline preload="none" poster="/panda-tour.jpg" aria-label="Làm quen với PandaStudy" src="/panda-tour.mp4?v=20261222"></video><div><span class="ps-market-eyebrow">MIỄN PHÍ · 42 GIÂY</span><h3>Làm quen với PandaStudy</h3><p>Ghép dữ liệu với câu hỏi Google Form, xem mẫu trước khi mua và tìm tài liệu theo môn học.</p><a href="#ebooks" class="ps-shop-mail">Thử bài tập với 120 dòng CSV →</a></div>';
const guideLink=node('button','ps-secondary','▶ Hướng dẫn mua và tải data');
guideLink.type='button';guideLink.onclick=playGuide;
freeVideo.querySelector('div').append(document.createElement('br'),guideLink);
$('#psEbookGrid').before(starter,freeVideo);
const videoMode=()=>location.hash==='#videos';
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function render(){
 const filter=$('#psDataFilter').value,query=normalize($('#psSearch').value.trim());
 const visible=datasets.filter(x=>(!filter||x.subject===filter)&&normalize([x.title,x.methodology,x.summary,x.sampleSize,models[x.catalogKey]?.[0]].join(' ')).includes(query)).sort((x,y)=>x.priceVnd-y.priceVnd);
 comparison(visible);
 const grid=$('#psDataGrid');grid.replaceChildren();
 if(!visible.length){
  empty(grid,'Không tìm thấy bộ dữ liệu phù hợp.');
  const reset=node('button','ps-secondary','Xóa bộ lọc'),custom=node('a','ps-shop-mail','Đặt data theo yêu cầu →');
  reset.onclick=()=>{$('#psSearch').value='';$('#psDataFilter').value='';render()};
  custom.href='#custom';grid.firstChild.append(document.createElement('br'),reset,custom);
 }
 else visible.forEach(x=>grid.append(resourceCard(x)));
 const books=$('#psEbookGrid');books.replaceChildren();
 const items=bookList.filter(x=>(x.ext==='mp4')===videoMode());
 books.hidden=!items.length;
 items.forEach(x=>books.append(resourceCard(x)));
}
async function load(){
 if(loading)return;
 loading=true;
 try{
  const [d,e]=await Promise.all([api('list',{params:{kind:'dataset'}}),api('list',{params:{kind:'ebook'}})]);
  datasets=d.resources;bookList=e.resources;isAdmin=!!d.isAdmin;
  $('#psDatasetAdmin').hidden=!isAdmin||!(location.hash==='#data'||requestId());$('#psLibraryAdmin').hidden=!isAdmin;
  document.querySelectorAll('.ps-admin-jump').forEach(button=>button.hidden=!isAdmin);
  $('#psEbookUploadPanel').hidden=!isAdmin;$('#psMinePanel').hidden=!isAdmin;
  render();
  const jobs=[loadMyOrders().catch(err=>empty($('#psMyDataOrders'),err.message))];
  if(isAdmin)jobs.push(loadMine().catch(err=>empty($('#psMyEbooks'),err.message)),loadReview().catch(err=>empty($('#psPendingResources'),err.message)),loadRequests().catch(err=>empty($('#psResourceInquiries'),err.message)));
  await Promise.all(jobs);
  const resume=orderData?.requests.find(x=>x.id===savedOrder()&&x.kind==='buy');
  if(resume&&!current&&!requestId())resumeOrder(resume,true);
  else if(!flow.open)openShared();
 }catch(e){$('#psEbookGrid').hidden=false;empty($('#psDataGrid'),'Không thể tải danh mục: '+e.message);empty($('#psEbookGrid'),'Không thể tải tài liệu: '+e.message)}
 finally{loading=false}
}
async function loadMine(){
 const result=await api('list',{params:{kind:'ebook',mine:'1'}});
 const list=$('#psMyEbooks');list.replaceChildren();
 if(!result.resources.length){empty(list,'Bạn chưa tải tài liệu nào lên.');return}
 for(const r of result.resources){
  const row=node('div','ps-resource-review');
  row.append(node('strong','',r.title),node('small','',r.status==='published'?'Đã đăng':r.status==='pending'?'Chờ duyệt':r.status==='rejected'?'Bị từ chối':r.status==='hidden'?'Đã ẩn':'Đang tải'));
  if(r.reviewNote)row.append(node('small','',r.reviewNote));
  list.append(row);
 }
}
const orders=node('section','ps-market-panel ps-orders');
orders.id='psOrders';
orders.innerHTML='<div class="ps-resource-toolbar"><h3>Đơn hàng của tôi</h3><button type="button" class="ps-secondary">Cập nhật đơn</button></div><div id="psMyDataOrders" aria-live="polite"></div>';
orders.querySelector('button').onclick=()=>loadMyOrders().catch(e=>alert(e.message));
function mountOrders(){
 const shelf=videoMode()||location.hash==='#ebooks';
 const target=shelf?$('#psEbookGrid'):$('#psDatasetAdmin');
 if(shelf)target.after(orders);else target.before(orders);
}
const money=value=>Number(value).toLocaleString('vi-VN')+' đ';
const code=id=>'PSDH'+String(id).padStart(6,'0');
function mail(to,subject,body,label){
 const a=node('a','ps-shop-mail',label);
 a.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 return a;
}
// The server owns purchase progress. Only the open order ID is kept in this tab.
const flow=node('dialog','ps-flow');
flow.setAttribute('aria-labelledby','psStepTitle');
document.body.append(flow);
const stepNames=['Xác nhận','Chuyển tiền','Biên lai','Đối soát','Tải tệp'];
let current=null,refreshTimer,orderData,fetchVersion=0;
function remember(id){
 try{if(id)sessionStorage.setItem('psOpenOrder',id);else sessionStorage.removeItem('psOpenOrder')}catch{}
}
function savedOrder(){try{return sessionStorage.getItem('psOpenOrder')}catch{return null}}
function stopFlow(){
 clearInterval(refreshTimer);current=null;remember(null);
 if(flow.open)flow.close();
}
flow.addEventListener('cancel',e=>{e.preventDefault();stopFlow()});
function stepOf(r){
 if(!r)return 1;
 if(r.status==='closed')return 0;
 if(r.status==='fulfilled')return 5;
 return r.receiptSent?4:r.reported?3:2;
}
function orderTitle(r){return r.resourceTitle||r.topic}
function actionButton(label,work,css='ps-next'){
 const btn=node('button',css,label);btn.type='button';
 btn.onclick=async()=>{
  if(btn.disabled)return;
  btn.disabled=true;
  const panel=btn.closest('.ps-flow-body');
  const error=panel?.querySelector('.ps-flow-error');
  if(error)error.textContent='';
  try{await work(btn)}
  catch(e){if(error)error.textContent=e.message;else alert(e.message)}
  finally{btn.disabled=false}
 };
 return btn;
}
function checkout(item){
 if(!orderData)return loadMyOrders().then(()=>startFlow(item,activeOrders.get(item.id))).catch(e=>alert(e.message));
 startFlow(item,activeOrders.get(item.id));
}
function startFlow(item,r){
 current={item,id:r?.id,step:null,busy:false};
 remember(r?.id);
 drawStep(r);
}
async function resumeOrder(r,fresh=false){
 if(!fresh){
  const hash=location.hash;
  const result=await loadMyOrders();
  if(hash!==location.hash||flow.open)return;
  r=result.requests.find(row=>row.id===r.id);
  if(!r)throw Error('Không tìm thấy đơn trong tài khoản đang đăng nhập.');
 }
 startFlow({id:r.resourceId,title:orderTitle(r),priceVnd:r.priceVnd},r);
}
async function syncFlow(ctx,manual=false){
 if(current!==ctx||ctx.busy||!ctx.id)return;
 ctx.busy=true;
 try{
  const result=await loadMyOrders();
  if(ctx!==current)return;
  const r=result.requests.find(x=>x.id===ctx.id);
  if(!r){stopFlow();return}
  if(stepOf(r)!==ctx.step)drawStep(r);
  else if(manual)flow.querySelector('.ps-flow-info').textContent='Đã kiểm tra. Đơn vẫn đang chờ đối soát.';
 }catch(e){if(current===ctx)flow.querySelector('.ps-flow-error').textContent='Chưa cập nhật được đơn. '+e.message}
 finally{ctx.busy=false}
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&current?.id)syncFlow(current);
});
function drawStep(r){
 clearInterval(refreshTimer);
 const ctx=current,item=ctx.item,step=stepOf(r);
 ctx.step=step;
 const {email,bank,shopEmail}=orderData;
 const top=node('div','ps-flow-top');
 const back=actionButton('Đóng ×',stopFlow,'ps-exit');
 top.append(node('span','',step?'BƯỚC '+step+' / 5':'ĐƠN ĐÃ ĐÓNG'),back);
 const track=node('ol','ps-track');
 stepNames.forEach((label,i)=>{
  const li=node('li',i+1<step?'done':i+1===step?'now':'');
  if(i+1===step)li.setAttribute('aria-current','step');
  li.append(node('b','',i+1<step?'✓':i+1),node('span','',label));track.append(li);
 });
 const panel=node('div','ps-flow-body'),heading=node('h2','',[
  'Đơn này đã đóng','Kiểm tra đơn hàng','Chuyển khoản ngân hàng','Gửi biên lai qua email','Chờ PandaStudy xác nhận','Tài liệu đã sẵn sàng'
 ][step]);
 heading.id='psStepTitle';heading.tabIndex=-1;
 const description=node('div','ps-line-item');
 description.append(node('strong','',r?orderTitle(r):item.title),node('b','',money(r?.priceVnd??item.priceVnd)));
 if(r)description.append(node('small','',code(r.id)+' · '+email));
 else description.append(node('small','','Tài khoản nhận tệp · '+email));
 panel.append(heading,description);
 const note=(s,style='')=>panel.append(node('p',style,s));
 const actions=node('div','ps-flow-actions'),info=node('div','ps-flow-info'),err=node('div','ps-flow-error');
 info.setAttribute('role','status');err.setAttribute('role','alert');
 function contact(){
  const ref=r?code(r.id):item.title;
  panel.append(mail(shopEmail,ref+' · Hỗ trợ đơn hàng','Chào PandaStudy, mình cần hỗ trợ với '+ref+'.','Liên hệ PandaStudy'));
 }
 function advance(label,task){
  actions.append(actionButton(label,async()=>{
   if(ctx.busy)return;
   ctx.busy=true;
   try{
    if(!ctx.retry){
     await task();
     ctx.retry=true;
    }
    const result=await loadMyOrders();
    if(current!==ctx)return;
    const updated=result.requests.find(x=>x.id===ctx.id);
    if(!updated)throw Error('Chưa tìm thấy đơn. Hãy cập nhật lại.');
    ctx.retry=false;drawStep(updated);
    if(isAdmin)loadRequests().catch(()=>{});
   }catch(e){
    if(current===ctx&&ctx.retry){
     actions.firstChild.textContent='Cập nhật trạng thái đơn';
     throw Error('Đã ghi nhận thao tác. Không chuyển tiền lại. Hãy cập nhật trạng thái đơn.');
    }
    throw e;
   }finally{ctx.busy=false}
  }));
 }
 if(step===1){
  note('Sau khi tạo đơn, bạn sẽ thấy số tài khoản và mã chuyển khoản riêng. PandaStudy sẽ mở quyền tải khi quản trị viên xác nhận tiền vào.');
  if(!bank){note('Tạm dừng nhận chuyển khoản. Vui lòng liên hệ để được hỗ trợ.');contact()}
  else advance('Tạo đơn và tiếp tục →',async()=>{
   const result=await api('inquiry',{method:'POST',body:{kind:'buy',resourceId:item.id,expectedPriceVnd:item.priceVnd,topic:item.title,details:'Đặt mua tài liệu',confirmed:true}});
   ctx.id=result.requestId;if(current===ctx)remember(ctx.id);
  });
 }else if(step===2&&bank&&r.available&&r.priceVnd>0){
  note('Mở ứng dụng ngân hàng, chuyển đúng số tiền và giữ lại ảnh biên lai.');
  note(bank.bankName+' · '+bank.accountName,'ps-bank');
  copyField(panel,'Số tài khoản',bank.accountNumber);
  copyField(panel,'Số tiền (VND)',String(r.priceVnd));
  copyField(panel,'Nội dung',code(r.id));
  note('Nếu đã chuyển tiền cho mã này, hãy tiếp tục mà không chuyển lại.','ps-hint');
  advance('Tôi đã chuyển khoản →',()=>api('reportTransfer',{method:'POST',body:{id:r.id}}));
 }else if(step===3){
  note('Đã ghi nhận thông báo chuyển khoản. Bạn không cần chuyển lại.','ps-hint');
  note('Mở email soạn sẵn, đính kèm ảnh biên lai rồi nhấn Gửi trong ứng dụng email. Sau đó quay lại đây.');
  copyField(panel,'Gửi tới',shopEmail);
  const link=mail(shopEmail,code(r.id)+' - '+orderTitle(r),'Chào PandaStudy,\nMã đơn: '+code(r.id)+'\nTài liệu: '+orderTitle(r)+'\nGiá: '+money(r.priceVnd)+'\nEmail nhận tệp: '+email+'\nNhờ bạn kiểm tra biên lai đính kèm và xác nhận đơn giúp mình.','Mở email soạn sẵn');
  panel.append(link);
  note('Nếu ứng dụng không mở, gửi email thủ công với tiêu đề '+code(r.id)+'.','ps-hint');
  advance('Tôi đã gửi biên lai →',()=>api('reportTransfer',{method:'POST',body:{id:r.id,receiptSent:true}}));
 }else if(step===4){
  note('Bạn đã báo gửi biên lai. Quản trị viên sẽ kiểm tra tiền vào. Không cần chuyển khoản thêm.','ps-hint');
  note('Khi đơn được duyệt, màn hình này tự chuyển sang bước tải tệp. Bạn cũng có thể đóng cửa sổ và quay lại Đơn hàng của tôi.');
  contact();
  actions.append(actionButton('Kiểm tra ngay',()=>syncFlow(ctx,true)));
 }else if(step===5&&r.available){
  note('PandaStudy đã xác nhận thanh toán. Nhấn nút bên dưới để lưu tệp. Bạn có thể tải lại trong Đơn hàng của tôi.');
  actions.append(actionButton('Tải tài liệu đã mua',async()=>{
   info.textContent='Đang chuẩn bị tệp…';
   try{await download(item,true);info.textContent='Đã chuyển tệp cho trình duyệt. Bạn có thể kiểm tra thư mục Tải xuống.'}
   catch(e){info.textContent='';throw e}
  }));
 }else{
  note(step===0?'Không chuyển tiền cho mã này.':'Tài liệu hoặc thông tin thanh toán đang tạm ngưng. Vui lòng không chuyển khoản.');
  contact();
 }
 if(step===3||step===4)refreshTimer=setInterval(()=>{if(!document.hidden)syncFlow(ctx)},20000);
 panel.append(info,err,actions);
 flow.replaceChildren(top,...(step?[track]:[]),panel);
 if(!flow.open)flow.showModal();
 heading.focus({preventScroll:true});flow.scrollTop=0;
}
function copyField(place,label,value){
 const line=node('div','ps-shop-field');
 const copy=node('button','ps-secondary','Sao chép');
 copy.type='button';copy.setAttribute('aria-label','Sao chép '+label);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(value);copy.textContent='Đã chép'}catch{prompt(label,value)}};
 line.append(node('span','',label),node('strong','',value),copy);place.append(line);
}
const labels={new:'Đã tiếp nhận',contacted:'Đang liên hệ',fulfilled:'Đã mở tải',closed:'Đã đóng'};
window.PandaShop = {
 async history(email){
  const data=await api('myInquiries');
  if(data.email!==email)throw Error('Tài khoản đã thay đổi. Vui lòng tải lại trang.');
  return data.requests.map(r=>{
   const step=stepOf(r),buy=r.kind==='buy',paused=buy&&((step===2&&(!data.bank||!r.available))||(step===5&&!r.available));
   return {title:orderTitle(r),code:code(r.id),createdAt:r.createdAt,priceVnd:r.priceVnd,
    pending:['new','contacted'].includes(r.status),
    label:paused?'Tạm dừng':buy?['Đã đóng','','Chờ chuyển khoản','Cần gửi biên lai','Chờ đối soát','Đã mở tải'][step]:labels[r.status],
    next:paused?'Xem hỗ trợ':buy&&['','','Tiếp tục thanh toán','Gửi biên lai','Xem đối soát','Tải tài liệu'][step],
    async resume(valid,close){
     const latest=await loadMyOrders();
     if(!valid())return;
     const order=latest.requests.find(x=>x.id===r.id);
     if(latest.email!==email||!order)throw Error('Không tìm thấy đơn trong tài khoản này.');
     close();
     await resumeOrder(order,true);
    }};
  });
 }
};
async function loadMyOrders(){
 const version=++fetchVersion;
 const result=await api('myInquiries');
 if(version<fetchVersion&&orderData)return orderData;
 orderData=result;
 activeOrders.clear();
 for(const order of result.requests){
  if(order.kind==='buy'&&order.status!=='closed'&&!activeOrders.has(order.resourceId))activeOrders.set(order.resourceId,order);
 }
 updateButtons();
 const place=orders.querySelector('#psMyDataOrders');place.replaceChildren();
 const pending=result.requests.find(r=>r.kind==='buy'&&['new','contacted'].includes(r.status))||
  result.requests.find(r=>r.kind==='buy'&&r.status==='fulfilled'&&r.available);
 for(const banner of document.querySelectorAll('.ps-resume')){
  banner.hidden=!pending;
  if(pending){
   const next=stepOf(pending);
   banner.textContent=code(pending.id)+' · Bước '+next+'/5 · '+['','','Tiếp tục thanh toán','Gửi biên lai','Xem đối soát','Tải tài liệu đã mua'][next]+' →';
   banner.onclick=()=>resumeOrder(pending).catch(e=>alert(e.message));
  }
 }
 if(!result.requests.length)place.append(node('p','','Bạn chưa có đơn hàng. Chọn tài liệu để bắt đầu.'));
 for(const r of result.requests){
  const row=node('div','ps-shop-order ps-order-card'),buy=r.kind==='buy',title=orderTitle(r);
  const content=node('div');
  content.append(node('strong','',title),node('small','',code(r.id)+(r.priceVnd?' · '+money(r.priceVnd):'')));
  row.append(content);
  if(buy&&r.status!=='closed'){
   const step=stepOf(r);
   row.append(actionButton(['','','Tiếp tục chuyển khoản','Gửi biên lai','Chờ đối soát','Tải tài liệu'][step],()=>resumeOrder(r),'ps-secondary'));
  }else row.append(node('small','',labels[r.status]));
  place.append(row);
 }
 return result;
}
async function loadReview(){
 const result=await api('list',{params:{review:'1'}});
 const place=$('#psPendingResources');place.replaceChildren();
 const pending=result.resources.filter(x=>x.status==='pending');
 if(!pending.length){empty(place,'Không có tài liệu cần duyệt.');return}
 for(const r of pending){
  const row=node('div','ps-resource-review');
  row.append(node('strong','',(r.ext==='mp4'?'VIDEO':r.kind.toUpperCase())+' · '+r.title+' · '+money(r.priceVnd)+' · '+r.ownerEmail+' · '+humanSize(r.sizeBytes)));
  const view=node('button','ps-secondary','Tải để kiểm tra');view.type='button';view.addEventListener('click',()=>download(r));
  const approve=node('button','', 'Duyệt đăng');approve.type='button';approve.addEventListener('click',()=>moderate(r,'published'));
  const reject=node('button','ps-secondary','Từ chối');reject.type='button';reject.addEventListener('click',()=>moderate(r,'rejected'));
  row.append(view,approve,reject);place.append(row);
 }
}
async function moderate(item,decision){
 const note=decision==='rejected'?prompt('Lý do từ chối (không bắt buộc):')||'':'';
 if(decision==='published'&&!confirm('Bạn đã xem tệp, kiểm tra quyền chia sẻ, bảo mật và nội dung trước khi công bố?'))return;
 try{await api('moderate',{method:'POST',body:{id:item.id,status:decision,note}});await load()}
 catch(e){alert('Không cập nhật được: '+e.message)}
}
async function loadRequests(){
 const result=await api('inquiries');
 const out=$('#psResourceInquiries');out.replaceChildren();
 const tools=node('div','ps-admin-filter');
 const search=node('input');search.type='search';search.placeholder='Mã đơn, email, tên tài liệu…';search.setAttribute('aria-label','Tìm đơn hàng');
 const filter=node('select');filter.setAttribute('aria-label','Trạng thái đơn hàng');
 for(const [id,name] of [['all','Tất cả'],['review','Chờ đối soát'],['support','Yêu cầu hỗ trợ'],['fulfilled','Đã mở tải'],['closed','Đã đóng']])filter.append(new Option(name,id));
 const refresh=node('button','ps-secondary','Làm mới');refresh.onclick=()=>loadRequests().catch(e=>alert(e.message));
 const total=node('small');total.setAttribute('aria-live','polite');
 tools.append(search,filter,refresh,total);out.append(tools);
 const rows=[];
 function filterRequests(){
  const q=normalize(search.value.trim()),state=filter.value;
  let count=0;
  for(const [box,r] of rows){
   const pending=['new','contacted'].includes(r.status);
   const matches=state==='all'||state===r.status||(state==='review'&&r.reported_at&&pending)||(state==='support'&&r.kind==='custom'&&pending);
   box.hidden=!matches||!normalize([code(r.id),r.title,r.topic,r.requester_email].join(' ')).includes(q);
   if(!box.hidden)count++;
  }
  total.textContent=count+' / '+rows.length+' đơn'+(rows.length===80?' (80 đơn gần đây, ưu tiên đơn đang xử lý)':'');
 }
 search.oninput=filterRequests;filter.onchange=filterRequests;
 if(!result.requests.length){out.append(node('p','','Chưa có đơn hàng.'));return}
 for(const r of result.requests){
  const box=node('div','ps-resource-review');
  const text=node('div','');
  const ref=code(r.id),title=r.title||r.topic;
  text.append(node('strong','',ref+' · '+title+' · '+r.requester_email),node('p','',r.details),node('small','',r.created_at?new Date(r.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):''));
  const flag=node('small','ps-report-label');text.append(flag);
  function showFlag(){flag.textContent=r.reported_at&&['new','contacted'].includes(r.status)?(r.receipt_confirmed_at?'Khách đã báo gửi biên lai':'Khách đã báo chuyển khoản'):''}
  showFlag();box.append(text);
  if(r.kind==='custom')box.append(mail(r.requester_email,'PandaStudy · '+ref,'Chào bạn,\nMình đã nhận yêu cầu '+r.topic+'.\n','Trả lời qua email'));
  if(r.kind==='buy'&&r.resource_id){
   const file=node('button','ps-secondary','Tải tệp để gửi');file.onclick=()=>download({id:r.resource_id,title});
   box.append(file,mail(r.requester_email,'PandaStudy · '+ref,'Chào bạn,\nPandaStudy gửi bạn tài liệu '+title+' theo đơn '+ref+'.\nCảm ơn bạn!','Soạn email (tự đính kèm tệp)'));
  }
  const select=node('select','');
  const statuses=r.kind==='buy'?['new','contacted','fulfilled','closed']:['new','contacted','closed'];
  for(const status of statuses){const o=node('option','',labels[status]);o.value=status;o.selected=status===r.status;select.append(o)}
  select.addEventListener('change',async()=>{
   const previous=r.status;
   let confirmedFulfillment=false;
   if(select.value==='fulfilled'){
    confirmedFulfillment=confirm('CHỈ chọn OK khi bạn đã kiểm tra thanh toán hợp lệ và quyền giao tài liệu. Hệ thống sẽ mở quyền tải file cho đúng tài khoản Google của người mua. Tiếp tục?');
    if(!confirmedFulfillment){select.value=previous;return}
   }
   select.disabled=true;
   try{await api('inquiryStatus',{method:'POST',body:{id:r.id,status:select.value,confirmedFulfillment}});r.status=select.value;showFlag();filterRequests();await loadMyOrders().catch(e=>alert(e.message))}
   catch(e){select.value=previous;alert(e.message)}finally{select.disabled=false}
  });
  box.append(select);out.append(box);rows.push([box,r]);
 }
 filterRequests();
}
$('#psDataInquiryForm').addEventListener('submit',async ev=>{
 ev.preventDefault();
 const form=ev.currentTarget,btn=form.querySelector('button[type=submit]'),s=$('#psDataOrderStatus');
 btn.disabled=true;status(s,'Đang gửi yêu cầu...');
 try{
  const f=new FormData(form);
  const topic=String(f.get('topic')||'').trim(),method=String(f.get('method')||'').trim();
  const details='Phương pháp: '+method+'. '+String(f.get('details')||'').trim();
  const kind='custom';
  const result=await api('inquiry',{method:'POST',body:{kind,topic,details,confirmed:f.has('confirmed')}});
  status(s,result.message);form.reset();await loadMyOrders();
  if(isAdmin)await loadRequests();
 }catch(e){status(s,e.message,true)}
 finally{btn.disabled=false}
});
async function uploadFile(form,kind,s){
 const btn=form.querySelector('button[type=submit]');
 const f=new FormData(form),file=f.get('file');
 if(!(file instanceof File)||!file.size)throw new Error('Hãy chọn tệp hợp lệ.');
 if(file.size>12*1024*1024)throw new Error('Tệp lớn hơn 12 MB. Hãy chia nhỏ hoặc nén tài liệu.');
 const data={
  kind,title:String(f.get('title')||''),summary:String(f.get('summary')||''),
  subject:String(f.get('subject')||''),methodology:String(f.get('methodology')||''),
  sampleSize:f.get('sampleSize')||null,priceVnd:Number(f.get('priceVnd')),
  materialKind:kind==='dataset'?String(f.get('materialKind')):'educational',
  rightsStatement:String(f.get('rightsStatement')||''),fileName:file.name,
  sizeBytes:file.size,rightsConfirmed:f.has('rightsConfirmed')
 };
 try{
  btn.disabled=true;status(s,'Đang chuẩn bị tệp…');
  const init=await api('begin',{method:'POST',body:data});
  const chunks=init.totalChunks;
  for(let i=0;i<chunks;i++){
   const part=file.slice(i*init.chunkBytes,(i+1)*init.chunkBytes);
   const bytes=new Uint8Array(await part.arrayBuffer());
   let bin='';for(let j=0;j<bytes.length;j+=8192)bin+=String.fromCharCode(...bytes.subarray(j,j+8192));
   await api('chunk',{method:'POST',body:{id:init.id,index:i,data:btoa(bin)}});
   status(s,'Đang tải: '+Math.round((i+1)/chunks*100)+'% ('+(i+1)+'/'+chunks+' phần)');
  }
  await api('finish',{method:'POST',body:{id:init.id}});
  status(s,'Đã nhận tệp. Tài liệu đang chờ quản trị viên kiểm duyệt; chưa công bố.');
  form.reset();await load();
 }finally{btn.disabled=false}
}
for(const [formId,kind,statusId] of [['psEbookUploadForm','ebook','psEbookUploadStatus'],['psDataUploadForm','dataset','psDataUploadStatus']]){
 $('#'+formId).addEventListener('submit',async ev=>{
  ev.preventDefault();const s=$('#'+statusId);
  try{await uploadFile(ev.currentTarget,kind,s)}catch(e){status(s,'Không tải được: '+e.message,true)}
 });
}
async function download(item,raise=false){
 try{
  const info=await api('info',{params:{id:item.id}});
  const chunks=[];
  for(let i=0;i<info.chunks;i++){
   const res=await fetch('/api/resources?'+new URLSearchParams({action:'chunk',id:item.id,index:String(i)}),
    {credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(30000)});
   if(!res.ok)throw new Error('Tải tệp thất bại ở phần '+(i+1)+' (HTTP '+res.status+').');
   chunks.push(await res.arrayBuffer());
  }
  const blob=new Blob(chunks,{type:'application/octet-stream'});
  if(blob.size!==info.bytes)throw new Error('Dung lượng tệp tải về không khớp.');
  const url=URL.createObjectURL(blob),a=node('a');
  a.href=url;a.download=info.name||'tai-lieu';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),20000);
 }catch(e){if(raise)throw e;alert('Không tải được tài liệu: '+e.message)}
}
$('#psSearch').addEventListener('input',render);
$('#psInstallForm').addEventListener('submit',async ev=>{
 ev.preventDefault();
 const form=ev.currentTarget,f=new FormData(form),btn=form.querySelector('button'),s=$('#psInstallStatus');
 btn.disabled=true;
 try{
  const result=await api('inquiry',{method:'POST',body:{kind:'custom',topic:'Hỗ trợ cài '+f.get('program'),details:f.get('os')+' · '+f.get('notes'),confirmed:true}});
  status(s,result.message);form.reset();await loadMyOrders();
 }catch(e){status(s,e.message,true)}finally{btn.disabled=false}
});
for(const page of [data,ebooks]){
 const shortcut=node('button','ps-secondary ps-orders-link','Đơn hàng của tôi ↓');
 shortcut.onclick=()=>{orders.scrollIntoView({block:'start'});loadMyOrders().catch(e=>alert(e.message))};
 const jump=node('button','ps-secondary ps-admin-jump','Quản trị · Duyệt tài liệu và đơn hàng ↓');
 jump.hidden=true;
 jump.onclick=()=>$('#psLibraryAdmin').scrollIntoView({block:'start'});
 const banner=node('button','ps-resume');banner.hidden=true;
 page.prepend(shortcut,jump,banner);
}
$('#psDataFilter').addEventListener('change',render);
$('#psReloadEbooks').addEventListener('click',load);
function onRoute(){
 if(movie.open)movie.close();
 if(flow.open)stopFlow();
 freeVideo.querySelector('video').pause();
 freeVideo.hidden=!videoMode();starter.hidden=videoMode();
 const hash=requestId()?'#data':location.hash;
 $('#psShareNotice').textContent='';
 if(detail.open)detail.close();
 if(!['#data','#custom','#software','#ebooks','#videos'].includes(hash))return;
 $('#psCatalog').hidden=hash!=='#data';
 $('#psInstall').hidden=hash!=='#software';
 $('#psDataOrder').hidden=hash!=='#custom';
 $('#psDatasetAdmin').hidden=!isAdmin||hash!=='#data';
 $('#psShelfTitle').textContent=videoMode()?'Video thực hành phân tích dữ liệu':'Ebook PandaStudy';
 (videoMode()||hash==='#ebooks'?ebooks:data).append($('#psLibraryAdmin'));
 mountOrders();render();load();
}
// Return to a shared lesson or catalogue item after the same-tab Google login.
const storeRoute=/^#(?:data(?:\/[1-9]\d*)?|custom|software|ebooks|videos|how|about|faq|blog(?:\/[a-z0-9-]+)?)$/;
$('#psAuthGate .ps-auth-google')?.addEventListener('click',()=>{
 try{
  sessionStorage.removeItem('psReturn');
  if(storeRoute.test(location.hash))sessionStorage.setItem('psReturn',JSON.stringify({route:location.hash,at:Date.now()}));
 }catch{}
});
addEventListener('pandastudy:auth-ready',()=>{
 try{
  const target=JSON.parse(sessionStorage.getItem('psReturn'));
  sessionStorage.removeItem('psReturn');
  if(location.hash==='#app'&&target&&storeRoute.test(target.route)&&Date.now()-target.at<600000)location.replace(target.route);
 }catch{}
});
addEventListener('hashchange',onRoute);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onRoute);else onRoute();
})();


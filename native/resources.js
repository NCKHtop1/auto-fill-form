(function(){
'use strict';
const main=document.querySelector('main'),blog=document.getElementById('blog');
if(!main||!blog)return;
function create(sectionId,heading){
 const node=document.createElement('section');node.id=sectionId;node.className='section-block hidden ps-market';node.setAttribute('aria-label',heading);
 return node;
}
const data=create('data','Gian hàng dữ liệu mẫu'),ebooks=create('ebooks','Thư viện Ebook PandaStudy');
data.innerHTML=[
 '<div class="ps-market-hero"><span class="ps-market-eyebrow">PANDASTUDY · DATA STORE</span>',
 '<h2>Dữ liệu mẫu có sẵn & dịch vụ theo yêu cầu</h2>',
 '<p>Khám phá bộ dữ liệu thực hành SPSS, AMOS, SmartPLS với giá niêm yết rõ ràng, tệp CSV có thể bàn giao. ', 
 'Mọi bộ dữ liệu mô phỏng đều được ghi nhãn; không được dùng như phản hồi khảo sát thực tế.</p>',
 '<div class="ps-market-guide"><span>SPSS · Cronbach · EFA · Hồi quy</span><span>AMOS · CFA · SEM</span>',
 '<span>SmartPLS · PLS-SEM</span><span>150K – 450K / bộ</span><span>Dữ liệu mô phỏng / được phép chia sẻ</span></div></div>',
 '<div class="ps-resource-toolbar"><h3>Dữ liệu thực hành có sẵn · 150.000–450.000đ</h3>',
 '<select id="psDataFilter" aria-label="Lọc dữ liệu"><option value="">Tất cả</option><option>SPSS</option>',
 '<option>AMOS</option><option>SmartPLS</option><option>Khác</option></select></div>',
 '<div id="psDataGrid" class="ps-resource-grid" aria-live="polite"></div>',
 '<div class="ps-market-panel"><h3>Thử trước một bộ dữ liệu mẫu miễn phí</h3>',
 '<p><strong>PandaStudy Synthetic SPSS Demo</strong> — tệp CSV gồm 120 dòng quan sát giả lập, 10 biến Likert DV/TH/HL và nhóm đối tượng để luyện ghép cột, thống kê mô tả, EFA và hồi quy. <strong>Đây là dữ liệu hoàn toàn mô phỏng, không phải phản hồi khảo sát thực tế và không dùng làm bằng chứng nghiên cứu.</strong></p>',
 '<a class="ps-resource-demo-link" href="/samples/pandastudy_spss_demo_synthetic.csv" download="pandastudy_spss_demo_synthetic.csv">Tải miễn phí bộ dữ liệu mẫu CSV (120 dòng)</a></div>',
 '<div class="ps-market-panel" id="psDataOrder">',
 '<h3>Đặt bộ dữ liệu theo đề bài</h3>',
 '<p>Hãy mô tả số lượng mẫu, biến, phương pháp phân tích và định dạng mong muốn. ',
 'Quản trị viên sẽ trao đổi báo giá riêng; biểu mẫu này <strong>không thu tiền</strong> và không trừ phiếu Google Form.</p>',
 '<form class="ps-market-form" id="psDataInquiryForm">',
 '<label>Chủ đề / tên mô hình <input name="topic" maxlength="180" required placeholder="Ví dụ: Mô hình chất lượng dịch vụ"></label>',
 '<label>Phần mềm / phương pháp <select name="method"><option>SPSS</option><option>AMOS</option>',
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
 '<label>Phần mềm <select name="subject"><option>SPSS</option><option>AMOS</option><option>SmartPLS</option><option>Khác</option></select></label>',
 '<label>Phương pháp / mô hình <input name="methodology" maxlength="220" placeholder="Cronbach, EFA, CFA, SEM..."></label>',
 '<label>Cỡ mẫu <input name="sampleSize" type="number" min="1" max="1000000"></label>',
 '<label>Nguồn gốc <select name="materialKind" required><option value="synthetic">Dữ liệu mô phỏng</option>',
 '<option value="licensed">Được phép phân phối</option><option value="public">Dữ liệu công khai hợp lệ</option></select></label>',
 '<label>Giá (VNĐ) <input name="priceVnd" type="number" min="0" max="50000000" step="1000" value="0" required></label>',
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
 '<div class="ps-market-hero"><span class="ps-market-eyebrow">PANDASTUDY · EBOOK LIBRARY</span>',
 '<h2>Ebook PandaStudy</h2>',
 '<p>Sách thực hành do PandaStudy biên soạn. Chọn sách, chuyển khoản theo mã đơn và gửi biên lai qua email. Sau khi xác nhận, bạn có thể tải lại sách trong Đơn hàng của tôi.</p>',
 '<div class="ps-market-guide"><span>PDF · EPUB</span><span>Nhận qua email hoặc tải trực tiếp</span></div></div>',
 '<div class="ps-resource-toolbar"><h3>Tủ sách thực hành</h3><button id="psReloadEbooks" class="ps-secondary" type="button">Làm mới</button></div>',
 '<div id="psEbookGrid" class="ps-resource-grid" aria-live="polite"></div>',
 '<div class="ps-market-panel" id="psEbookUploadPanel" hidden>',
 '<h3>Quản trị viên · Đăng bán Ebook</h3>',
 '<p>Nhập giá bán, tải tệp rồi duyệt đăng ở cuối trang. Giá 0 đồng cho phép tải miễn phí.</p>',
 '<form class="ps-market-form" id="psEbookUploadForm">',
 '<label>Giá bán (VNĐ)<input name="priceVnd" type="number" min="0" max="50000000" step="1000" placeholder="Nhập giá" required></label>',
 '<label>Tên Ebook <input name="title" required maxlength="160"></label>',
 '<label>Chủ đề <select name="subject"><option>SPSS</option><option>AMOS</option><option>SmartPLS</option>',
 '<option>Excel / Phân tích dữ liệu</option><option>Nghiên cứu khoa học</option><option>Khác</option></select></label>',
 '<label class="ps-wide">Giới thiệu nội dung <textarea name="summary" maxlength="1600" required></textarea></label>',
 '<label class="ps-wide">Tác giả / nguồn / giấy phép chia sẻ <input name="rightsStatement" maxlength="400" required placeholder="Tên tác giả và quyền chia sẻ..."></label>',
 '<label class="ps-wide">Tệp Ebook (PDF/EPUB, tối đa 12 MB)<input name="file" type="file" accept=".pdf,.epub" required></label>',
 '<label class="ps-check ps-wide"><input type="checkbox" name="rightsConfirmed" required><span>Tôi có quyền chia sẻ hợp pháp tài liệu,',
 ' không tải nội dung vi phạm bản quyền và đồng ý để PandaStudy kiểm duyệt trước khi đăng.</span></label>',
 '<button type="submit">Gửi Ebook xét duyệt</button></form>',
 '<p id="psEbookUploadStatus" class="ps-resource-status" role="status"></p></div>',
 '<div class="ps-market-panel" id="psMinePanel" hidden><h3>Ebook của tôi</h3><div id="psMyEbooks"></div></div>',
 '<div class="ps-market-panel" id="psLibraryAdmin" hidden><h3>Quản trị viên · Duyệt tài liệu</h3>',
 '<div id="psPendingResources"></div><h3 style="margin-top:24px">Quản lý đơn hàng · Ebook và data</h3>',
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
function resourceCard(item){
 const card=node('article','ps-resource-card');
 const tags=node('div','ps-resource-tags');
 tags.append(badge(item.subject),badge(item.ext.toUpperCase()));
 if(item.kind==='dataset')tags.append(badge(item.materialKind==='synthetic'?'Dữ liệu mô phỏng':item.materialKind==='public'?'Dữ liệu công khai':'Được phép phân phối'));
 card.append(tags,node('h4','',item.title),node('p','',item.summary));
 if(item.methodology)card.append(node('p','ps-resource-meta','Phương pháp: '+item.methodology));
 if(item.sampleSize)card.append(node('p','ps-resource-meta','Cỡ mẫu: '+Number(item.sampleSize).toLocaleString('vi-VN')));
 card.append(node('p','ps-resource-meta',humanSize(item.sizeBytes)));
 card.append(node('p','ps-resource-price',item.priceVnd>0?money(item.priceVnd):'Miễn phí'));
 const btn=node('button','',item.priceVnd>0?(item.kind==='ebook'?'Mua Ebook':'Mua bộ dữ liệu'):(item.kind==='ebook'?'Tải Ebook':'Tải dữ liệu mẫu'));
 btn.type='button';btn.onclick=()=>item.priceVnd>0?checkout(item,btn):download(item);
 card.append(btn);
 return card;
}
function render(){
 const filter=$('#psDataFilter').value;
 const visible=datasets.filter(x=>!filter||x.subject===filter);
 const grid=$('#psDataGrid');grid.replaceChildren();
 if(!visible.length)empty(grid,'Chưa có bộ dữ liệu đã được duyệt ở nhóm này. Bạn có thể gửi yêu cầu dữ liệu theo đề bài bên dưới.');
 else visible.forEach(x=>grid.append(resourceCard(x)));
 const books=$('#psEbookGrid');books.replaceChildren();
 if(!bookList.length)empty(books,'PandaStudy đang chuẩn bị Ebook đầu tiên. Bạn có thể xem các bộ dữ liệu thực hành tại mục Mua data mẫu.');
 else bookList.forEach(x=>books.append(resourceCard(x)));
}
async function load(){
 if(loading)return;
 loading=true;
 try{
  const [d,e]=await Promise.all([api('list',{params:{kind:'dataset'}}),api('list',{params:{kind:'ebook'}})]);
  datasets=d.resources;bookList=e.resources;isAdmin=!!d.isAdmin;
  $('#psDatasetAdmin').hidden=!isAdmin;$('#psLibraryAdmin').hidden=!isAdmin;
  $('#psEbookUploadPanel').hidden=!isAdmin;$('#psMinePanel').hidden=!isAdmin;
  render();await loadMyOrders();
  if(isAdmin)await loadMine();
  if(isAdmin)await Promise.all([loadReview(),loadRequests()]);
 }catch(e){empty($('#psDataGrid'),'Không thể tải danh mục: '+e.message);empty($('#psEbookGrid'),'Không thể tải Ebook: '+e.message)}
 finally{loading=false}
}
async function loadMine(){
 const result=await api('list',{params:{kind:'ebook',mine:'1'}});
 const list=$('#psMyEbooks');list.replaceChildren();
 if(!result.resources.length){empty(list,'Bạn chưa tải Ebook nào lên.');return}
 for(const r of result.resources){
  const row=node('div','ps-resource-review');
  row.append(node('strong','',r.title),node('small','',r.status==='published'?'Đã đăng':r.status==='pending'?'Chờ duyệt':r.status==='rejected'?'Bị từ chối':r.status==='hidden'?'Đã ẩn':'Đang tải'));
  if(r.reviewNote)row.append(node('small','',r.reviewNote));
  list.append(row);
 }
}
const orders=node('section','ps-market-panel ps-orders');
orders.innerHTML='<div class="ps-resource-toolbar"><h3>Đơn hàng của tôi</h3><button type="button" class="ps-secondary">Cập nhật đơn</button></div><div id="psMyDataOrders" aria-live="polite"></div>';
orders.querySelector('button').onclick=()=>loadMyOrders().catch(e=>alert(e.message));
function mountOrders(){
 const page=location.hash==='#ebooks'?ebooks:data;
 page.querySelector('.ps-market-hero').after(orders);
}
const money=value=>Number(value).toLocaleString('vi-VN')+' đ';
const code=id=>'PSDH'+String(id).padStart(6,'0');
function mail(to,subject,body,label){
 const a=node('a','ps-shop-mail',label);
 a.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 return a;
}
async function checkout(item,button){
 if(!confirm('Tạo đơn '+item.title+' với giá '+money(item.priceVnd)+'? Bạn sẽ xem thông tin chuyển khoản ở bước tiếp theo.'))return;
 button.disabled=true;
 try{
  const result=await api('inquiry',{method:'POST',body:{kind:'buy',resourceId:item.id,topic:item.title,details:'Đặt mua tài liệu',confirmed:true}});
  await loadMyOrders(result.requestId);
  if(isAdmin)await loadRequests();
 }catch(e){alert(e.message+' Hãy kiểm tra Đơn hàng của tôi trước khi thử lại.')}
 finally{button.disabled=false}
}
function copyField(place,label,value){
 const line=node('div','ps-shop-field');
 const copy=node('button','ps-secondary','Sao chép');
 copy.type='button';copy.setAttribute('aria-label','Sao chép '+label);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(value);copy.textContent='Đã chép'}catch{prompt(label,value)}};
 line.append(node('span','',label),node('strong','',value),copy);place.append(line);
}
const labels={new:'Đã tiếp nhận',contacted:'Đang liên hệ',fulfilled:'Đã mở tải',closed:'Đã đóng'};
async function loadMyOrders(focusId){
 const result=await api('myInquiries');
 const place=$('#psMyDataOrders');place.replaceChildren();
 if(!result.requests.length){place.append(node('p','','Chọn tài liệu → Chuyển khoản theo mã đơn → Gửi biên lai qua email → Nhận tệp sau khi xác nhận.'));return}
 for(const r of result.requests){
  const row=node('details','ps-shop-order'),buy=r.kind==='buy',title=r.resourceTitle||r.topic;
  const pending=buy&&['new','contacted'].includes(r.status);
  const state=pending?(r.reported?'Chờ đối soát':'Chờ chuyển khoản'):labels[r.status];
  const head=node('summary','',code(r.id)+' · '+title);
  head.append(node('span','',state));row.append(head);
  if(buy&&r.priceVnd)row.append(node('h4','',money(r.priceVnd)+' · '+result.email));
  if(r.status==='fulfilled'&&buy&&r.resourceId){
   const btn=node('button','','Tải tài liệu đã mua');btn.type='button';
   btn.onclick=()=>download({id:r.resourceId,title});row.append(btn);
  }else if(pending){
   const bank=result.bank,ref=code(r.id);
   if(bank&&r.available&&r.priceVnd>0&&!r.reported){
    row.append(node('h4','','1. Chuyển khoản đúng số tiền và nội dung'),node('p','',bank.bankName+' · '+bank.accountName));
    copyField(row,'Số tài khoản',bank.accountNumber);
    copyField(row,'Số tiền (VND)',String(r.priceVnd));
    copyField(row,'Nội dung',ref);
    row.append(node('h4','','2. Gửi email kèm biên lai'));
   }else row.append(node('p','',r.reported?'Đã ghi nhận thông báo. Vui lòng không chuyển lại.':'Tạm dừng chuyển khoản. Hãy liên hệ PandaStudy để kiểm tra đơn.'));
   row.append(node('p','','Gửi đến '+result.shopEmail+' từ email đặt hàng. Hãy đính kèm biên lai khi mở ứng dụng email.'),
    mail(result.shopEmail,ref+' - '+title,'Chào PandaStudy,\nMã đơn: '+ref+'\nTài liệu: '+title+'\nGiá: '+money(r.priceVnd)+'\nEmail nhận tệp: '+result.email+'\nNhờ bạn kiểm tra và xác nhận đơn giúp mình.','Mở email soạn sẵn'));
   if(!r.reported&&r.available&&bank){
    const btn=node('button','','Tôi đã chuyển khoản');btn.type='button';
    btn.onclick=async()=>{
     if(!confirm('Bạn đã chuyển khoản cho đơn '+ref+'? Quản trị viên sẽ kiểm tra tiền vào trước khi mở tải.'))return;
     btn.disabled=true;
     try{await api('reportTransfer',{method:'POST',body:{id:r.id}});await loadMyOrders(r.id)}
     catch(e){alert(e.message)}finally{btn.disabled=false}
    };row.append(btn);
   }
   row.append(node('p','','Sau khi đối soát, PandaStudy sẽ mở quyền tải tại đây hoặc gửi tệp qua email. Chọn “Cập nhật đơn” để kiểm tra.'));
  }else if(!buy)row.append(node('p','','Yêu cầu theo đề bài · PandaStudy sẽ trao đổi qua email.'));
  else row.append(node('p','','Đơn đã đóng. Vui lòng không chuyển khoản.'));
  place.append(row);
  if(focusId===r.id){row.open=true;row.scrollIntoView({block:'center'})}
 }
}
async function loadReview(){
 const result=await api('list',{params:{review:'1'}});
 const place=$('#psPendingResources');place.replaceChildren();
 const pending=result.resources.filter(x=>x.status==='pending');
 if(!pending.length){empty(place,'Không có tài liệu cần duyệt.');return}
 for(const r of pending){
  const row=node('div','ps-resource-review');
  row.append(node('strong','',r.kind.toUpperCase()+' · '+r.title+' · '+money(r.priceVnd)+' · '+r.ownerEmail+' · '+humanSize(r.sizeBytes)));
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
 if(!result.requests.length){empty(out,'Chưa có yêu cầu mua hoặc đặt dữ liệu.');return}
 for(const r of result.requests){
  const box=node('div','ps-resource-review');
  const text=node('div','');
  const ref=code(r.id),title=r.title||r.topic;
  text.append(node('strong','',ref+' · '+title+' · '+r.requester_email),node('p','',r.details),node('small','',r.reported_at?'Khách đã báo chuyển khoản':''));
  box.append(text);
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
   try{await api('inquiryStatus',{method:'POST',body:{id:r.id,status:select.value,confirmedFulfillment}});r.status=select.value;await loadMyOrders()}
   catch(e){select.value=previous;alert(e.message)}
  });
  box.append(select);out.append(box);
 }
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
 const btn=form.querySelector('button[type=submit]');btn.disabled=true;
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
  status(s,'Đang tạo yêu cầu upload...');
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
async function download(item){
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
 }catch(e){alert('Không tải được tài liệu: '+e.message)}
}
$('#psDataFilter').addEventListener('change',render);
$('#psReloadEbooks').addEventListener('click',load);
function onRoute(){
 const hash=location.hash;
 if(hash==='#data'||hash==='#ebooks'){mountOrders();load()}
}
addEventListener('hashchange',onRoute);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onRoute);else onRoute();
})();


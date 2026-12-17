(function () {
'use strict';
const FAQ=[
['Làm sao để nhập Google Form vào PandaStudy?','Bước 1: Đăng nhập Google.\nBước 2: Mở Google Form mà bạn có quyền quản lý, sao chép URL đầy đủ dạng /edit.\nBước 3: Tại PandaStudy, chọn phần Thiết lập form và dán link để nhập.\nBước 4: Kiểm tra số lượng câu hỏi, loại câu hỏi và thông tin bắt buộc trước khi tạo dữ liệu.\nLưu ý: Mẫu cần mở đúng quyền và phải đang chấp nhận câu trả lời nếu dự định gửi thử hợp lệ.'],
['Tôi cần chuẩn bị file Excel, CSV hay JSON thế nào?','Dòng đầu tiên nên là tên cột rõ ràng, không trùng nhau. Dữ liệu mỗi người hoặc mỗi bản ghi nằm trên một dòng. Bạn có thể nhập Excel (.xlsx), CSV hoặc JSON theo đúng hướng dẫn nhập liệu trên trang.\nSau khi tải lên, kiểm tra phần xem trước, chọn ghép cột Excel với câu hỏi Google Form. Hệ thống sẽ báo lỗi nếu câu hỏi bắt buộc bị thiếu dữ liệu. Không gửi dữ liệu nghiên cứu nhạy cảm vào chat hỗ trợ.'],
['Tại sao cột Excel không tự ghép đúng câu hỏi?','PandaStudy chỉ có thể tự gợi ý khi tên cột và nhãn câu hỏi đủ rõ, không gây nhầm lẫn. Nếu khác dấu, khác cách viết hoặc nhiều cột trùng nội dung, bạn cần chọn thủ công.\nTrong phần ánh xạ, chọn đúng cột tương ứng từng câu hỏi. Kiểm tra kỹ câu hỏi bắt buộc và dữ liệu trống, sau đó chạy bước kiểm tra lại.'],
['Tùy chọn Random đều, tỷ lệ tùy chỉnh và giá trị cố định khác nhau gì?','Random đều: các đáp án hợp lệ được lựa chọn với xác suất gần như bằng nhau, không bảo đảm tỷ lệ chính xác trong mẫu nhỏ.\nTỷ lệ tùy chỉnh: bạn quy định tỷ trọng mong muốn của mỗi lựa chọn; tổng các tỷ lệ cần bằng 100%.\nGiá trị cố định: mọi dòng dùng cùng một lựa chọn đã chọn.\nChỉ sử dụng dữ liệu mô phỏng cho mục đích kiểm thử, minh họa hoặc học tập; không tạo câu trả lời giả cho nghiên cứu thật.'],
['Cách xử lý thang Likert và câu hỏi dạng lưới?','Với thang Likert, cần bảo đảm giá trị tương ứng đúng nhãn đáp án trên Google Form. Có thể dùng nhãn chữ hoặc mã theo thứ tự lựa chọn khi giao diện hỗ trợ.\nVới câu hỏi dạng lưới, xem từng hàng lưới như một biến riêng. Ghép từng hàng với cột dữ liệu tương ứng, kiểm tra các hàng bắt buộc, rồi xem lại bản xem trước trước khi xuất.'],
['Bước 4, 5, 6a, 6b và 6c làm gì?','Bước 4: thiết lập và kiểm tra kế hoạch dữ liệu.\nBước 5: xuất CSV xem trước; thao tác này KHÔNG gửi phản hồi vào Google Form.\nBước 6a: gửi một dòng thử vào biểu mẫu thử nghiệm mà bạn sở hữu hoặc được cho phép.\nBước 6b: chỉ sau khi xác minh dòng thử thành công, gửi các dòng còn lại theo đúng quyền được cấp.\nBước 6c: đối chiếu số phản hồi và báo cáo kết quả. Nếu không xác nhận được kết quả, không tự ý gửi lại vì có nguy cơ trùng.'],
['Tại sao hệ thống báo lỗi khi gửi Google Form?','Một số nguyên nhân thường gặp: biểu mẫu đã đóng, yêu cầu đăng nhập/giới hạn một phản hồi, thiếu trường bắt buộc, dạng câu hỏi chưa hỗ trợ, sai ánh xạ, đường dẫn không hợp lệ hoặc máy chủ Google phản hồi không xác định.\nĐọc chính xác thông báo lỗi, sửa cấu hình rồi kiểm tra lại. Nếu kết quả lần gửi trước không rõ, hãy đối chiếu Google Forms hoặc Sheet trước khi thử lại để tránh phản hồi trùng.'],
['Nạp tiền và số lượt sử dụng hoạt động thế nào?','Mở mục Nạp tiền trên PandaStudy, xem gói và chi phí hiển thị tại thời điểm thao tác, rồi thực hiện theo thông tin thanh toán chính thức trong trang. Sau khi báo đã chuyển khoản, yêu cầu có thể cần quản trị viên kiểm tra, xác nhận.\nSố dư gắn với tài khoản Google đã xác minh. Không gửi mật khẩu, OTP, ảnh giấy tờ hay thông tin ngân hàng nhạy cảm qua chat. Nếu nạp tiền chưa được cộng, cung cấp mã đơn hàng và thời điểm chuyển khoản để quản trị viên kiểm tra.'],
['Tôi không thấy số lượt được cộng sau chuyển khoản?','Kiểm tra bạn đã đăng nhập đúng tài khoản Google sử dụng để tạo đơn. Vào mục Nạp tiền xem trạng thái yêu cầu, số tiền và mã đơn.\nNếu vẫn chờ duyệt, quản trị viên cần xác nhận giao dịch trước khi cộng lượt. Bạn có thể nhắn mã đơn hàng và thời điểm giao dịch tại đây; không gửi mật khẩu, OTP hoặc thông tin thẻ.'],
['PandaStudy có hỗ trợ tư vấn SPSS, Stata và Python không?','PandaStudy có blog và các hướng dẫn thực hành phân tích dữ liệu với SPSS, Stata, Python. Bạn có thể đọc các bài trong mục Blog để tìm hiểu cách kiểm tra dữ liệu, xử lý missing, xây dựng lệnh và diễn giải kết quả.\nNếu muốn tư vấn một tình huống cụ thể, hãy mô tả câu hỏi nghiên cứu, loại biến, phần mềm và thông báo lỗi. Tránh gửi dữ liệu cá nhân hoặc toàn bộ dữ liệu khảo sát lên chat.'],
['Chat với quản trị viên có phải AI trả lời không?','Không. Nút Gửi chuyển tin tới quản trị viên thật. Nút Hỏi AI dùng API AI do quản trị viên cấu hình (Gemini hoặc Groq), các tin trả lời được ghi nhãn Panda AI. FAQ là lời giải thích có sẵn.']
];
const root=document.createElement('div');root.id='ps-support-root';root.hidden=true;
root.innerHTML='<button class="ps-support-launch" type="button" aria-expanded="false" aria-controls="psSupportPanel"><img src="/panda.svg" alt=""><span style="text-align:left"><span class="ps-support-status"><span class="ps-support-dot"></span><span class="ps-support-label">Hỏi đáp & hỗ trợ</span></span><small class="ps-support-caption">Câu hỏi thường gặp · Chat trực tiếp</small></span><span class="ps-support-count" hidden></span></button><section id="psSupportPanel" class="ps-support-panel" role="dialog" aria-label="Trung tâm hỗ trợ PandaStudy" hidden><header class="ps-support-head"><div class="ps-support-head-top"><img src="/panda.svg" alt=""><div><h2>Trung tâm hỗ trợ</h2><p class="ps-support-head-status">Đang kết nối...</p></div><button class="ps-support-close" type="button" aria-label="Đóng cửa sổ">×</button></div><div class="ps-support-tabs" role="tablist" aria-label="Chức năng hỗ trợ"><button type="button" data-support-tab="faq" aria-selected="true">Câu hỏi phổ biến</button><button type="button" data-support-tab="chat" aria-selected="false">Chat quản trị viên</button></div></header><div class="ps-support-content" id="psSupportFaq"></div><div class="ps-support-content" id="psSupportChat" hidden></div><form class="ps-support-compose" id="psSupportCompose" hidden><div class="ps-support-files" id="psSupportFiles" hidden></div><div class="ps-support-compose-line"><label class="ps-support-attach" title="Đính kèm ảnh hoặc file dữ liệu" aria-label="Đính kèm tệp">📎<input type="file" id="psSupportFileInput" multiple accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.csv,.tsv,.json,.txt,.xlsx,.xls,.xlsm,.ods,.doc,.docx,.pptx,.md,.log,.sql,.py,.js,.r,.do,.sps,.sav,.dta,.xml,.yaml,.yml,.ipynb"></label><textarea aria-label="Tin nhắn hỗ trợ" maxlength="3000" rows="2" placeholder="Mô tả vấn đề, dán ảnh Ctrl+V hoặc đính kèm file…"></textarea><button class="ps-support-send" type="submit">Gửi</button><button class="ps-support-ask-ai" type="button" title="Gửi tin nhắn cho quản trị viên và nhờ Panda AI phân tích chi tiết">✨ Hỏi AI</button></div><p class="ps-support-privacy">Chọn Hỏi AI: nội dung và dữ liệu mẫu được gửi tới dịch vụ AI. Ẩn thông tin nhạy cảm trước khi gửi. Tối đa 2 tệp, 1,25 MB/tệp.</p><p class="ps-support-ai-state" id="psSupportAIState" aria-live="polite" hidden><span class="ps-support-ai-state-label"></span><a class="ps-support-ai-setup-link" href="https://vercel.com/ngochailuong/auto-fill-form/settings/environment-variables" target="_blank" rel="noopener noreferrer" hidden>Thiết lập Gemini / Groq API key</a></p><p class="ps-support-compose-error" role="alert" aria-live="assertive" hidden></p><p class="ps-support-busy" aria-live="polite" hidden></p></form></section>';
document.body.append(root);
const $=sel=>root.querySelector(sel), launch=$('.ps-support-launch'),panel=$('.ps-support-panel'),faq=$('#psSupportFaq'),chat=$('#psSupportChat'),compose=$('#psSupportCompose'),textarea=$('textarea');
let admin=false,online=false,opened=false,tab='faq',activeConversation=null,latestMessages=[],hasMore=false,unread=0,loading=false,verified=false,lastReadAt=0,aiReady=false,sending=false,aiProvider='Google Gemini',aiSupportsImages=true;
let pendingFiles=[];
let refreshQueued=false;
const tabId=(()=>{try{return crypto.randomUUID()}catch{return 'tab-'+Math.random().toString(36).slice(2).padEnd(18,'0')}})();
function el(name,cls,text){const item=document.createElement(name);if(cls)item.className=cls;if(text!==undefined)item.textContent=text;return item}
function errorText(error){return error&&error.message?error.message:'Không kết nối được. Vui lòng thử lại.'}
async function request(action,method='GET',params={}) {
 let url='/api/support-chat';
 const opt={credentials:'same-origin',cache:'no-store',headers:{'Accept':'application/json'}};
 // Bounded request time so a hung upload cannot lock the form indefinitely.
 opt.signal=AbortSignal.timeout(action==='assist'?55000:method==='POST'?35000:18000);
 if(method==='GET'){url+='?'+new URLSearchParams({action,...params})}else{opt.method='POST';opt.headers['Content-Type']='application/json';opt.body=JSON.stringify({action,...params})}
 let response;
 try{response=await fetch(url,opt);}
 catch(error){
   if(error.name==='TimeoutError'||error.name==='AbortError')
     throw new Error('Kết nối quá lâu. Chưa xác nhận được tin đã gửi; hãy kiểm tra lịch sử chat trước khi gửi lại để tránh trùng.');
   throw new Error('Không kết nối được tới PandaStudy. Hãy thử kiểm tra mạng.');
 }
 const data=await response.json().catch(()=>({}));
 if(!response.ok||!data.ok) {
   if(response.status===413)throw new Error('Tệp hoặc yêu cầu tải lên quá lớn. Hãy giảm dung lượng rồi thử lại.');
   throw new Error(data.error||'Dịch vụ hỗ trợ chưa sẵn sàng (HTTP '+response.status+').');
 }
 return data;
}
function renderStatus(){
 $('.ps-support-dot').classList.toggle('online',online);
 $('.ps-support-label').textContent=online?'Quản trị viên online':'Hỏi đáp & hỗ trợ';
 $('.ps-support-caption').textContent=online?'● Đang trực tuyến · Nhắn ngay':'Câu hỏi phổ biến · Để lại tin nhắn';
 $('.ps-support-head-status').textContent=online?'● Quản trị viên đang trực tuyến':'Quản trị viên đang offline · Vẫn nhận tin nhắn';
 const badge=$('.ps-support-count');badge.hidden=unread<=0;badge.textContent=unread>99?'99+':String(unread);
 if(admin){root.querySelector('[data-support-tab="chat"]').textContent='Hộp thư quản trị'+(unread?' ('+unread+')':'');}
 $('.ps-support-ask-ai').hidden=false;
 $('.ps-support-ask-ai').textContent=admin?'✨ Gửi & AI':'✨ Hỏi AI';
 // AI cannot be used until Vercel AI Gateway is activated. Keep this button
 // clickable so the person sees a clear explanation instead of a silent grey CTA.
 $('.ps-support-ask-ai').disabled=sending;
 $('.ps-support-ask-ai').classList.toggle('ps-support-ask-ai-offline',!aiReady);
 $('.ps-support-ask-ai').title=aiReady?'Gửi tin và nhận hướng dẫn từ Panda AI':'Xem vì sao Panda AI chưa sẵn sàng';
 const availability=$('#psSupportAIState');
 availability.hidden=aiReady;
 $('.ps-support-ai-state-label').textContent=admin?
  'Panda AI chưa có API key. Quản trị viên hãy thêm GEMINI_API_KEY hoặc GROQ_API_KEY vào Vercel Environment Variables.':
  'Panda AI chưa được cấu hình API key. Bạn vẫn có thể gửi ảnh/file và nhắn quản trị viên.';
 $('.ps-support-ai-setup-link').hidden=!(admin&&!aiReady);
  if(aiReady&&!aiSupportsImages) $('.ps-support-privacy').textContent='Panda AI đang dùng '+aiProvider+' chỉ hỗ trợ văn bản. Ảnh/PDF không được đọc trực tiếp; hãy mô tả lỗi hoặc gửi CSV.';
 $('.ps-support-privacy').textContent=admin?
    'Gửi: trả lời người dùng. Gửi & AI: chỉ phân tích tin/file do chính bạn gửi, không tự chuyển dữ liệu người dùng cho AI. Ẩn thông tin nhạy cảm.':
    'Gửi: nhắn quản trị viên. Hỏi AI: phân tích tin và ảnh/file bạn đã gửi gần đây (2 giờ), kể cả khi ô nhập trống. Ẩn dữ liệu nhạy cảm; tối đa 2 tệp, 1,25 MB/tệp.';
}
function faqList(){
 faq.replaceChildren();
 faq.append(el('p','ps-support-intro','Chọn một câu hỏi để đọc hướng dẫn chi tiết. Nếu vẫn cần hỗ trợ, bạn có thể nhắn trực tiếp cho quản trị viên.'));
 const list=el('div','ps-support-faq');
 FAQ.forEach(([question],index)=>{const button=el('button','',question);button.type='button';button.addEventListener('click',()=>faqDetail(index));list.append(button)});
 faq.append(list);
}
function faqDetail(index){
 faq.replaceChildren();
 const back=el('button','ps-support-back','← Tất cả câu hỏi');back.type='button';back.onclick=faqList;
 const box=el('div','ps-support-answer');box.append(el('h3','',FAQ[index][0]),el('p','',FAQ[index][1]));
 const next=el('button','ps-support-action','Tôi vẫn cần hỗ trợ →');next.type='button';next.onclick=()=>showTab('chat');
 faq.append(back,box);box.append(next);
}
function showTab(next){
 tab=next;faq.hidden=tab!=='faq';chat.hidden=tab!=='chat';compose.hidden=tab!=='chat';
 root.querySelectorAll('[data-support-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.supportTab===tab?'true':'false'));
 if(tab==='chat'){if(verified)refreshChat();else chatLoading('Đang kết nối bộ phận hỗ trợ…');textarea.focus()}else{compose.hidden=true;faqList()}
}
function fmt(date){try{return new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}).format(new Date(date))}catch{return ''}}
function bubble(msg){
 const mine=admin?msg.sender_role==='admin':msg.sender_role==='user';
 const ai=msg.sender_role==='ai';
 const b=el('div','ps-support-bubble'+(mine?' mine':'')+(ai?' ps-support-ai-bubble':''));
 if(ai)b.append(el('strong','ps-support-ai-title','✨ Panda AI · Gợi ý chẩn đoán (có thể cần kiểm tra lại)'));
 const body=el('div','ps-support-bubble-body');
 String(msg.body||'').split(/(\*\*[^*]+\*\*)/g).forEach(part=>{
   if(part.startsWith('**')&&part.endsWith('**'))body.append(el('strong','',part.slice(2,-2)));
   else body.append(document.createTextNode(part));
 });
 b.append(body);
 const attachments=Array.isArray(msg.attachments)?msg.attachments:[];
 for(const attachment of attachments){
   const link=el('a','ps-support-file-link',attachment.name+' · '+Math.round(Number(attachment.size||0)/1024)+' KB');
   link.href='/api/support-chat?action=attachment&id='+encodeURIComponent(String(attachment.id));
   link.target='_blank';link.rel='noopener noreferrer';
   link.setAttribute('download',attachment.name||'tai-lieu');
   if(String(attachment.mime||'').startsWith('image/')){
     const thumb=el('img','ps-support-file-thumb');
     thumb.src=link.href;thumb.loading='lazy';thumb.alt='Ảnh đính kèm: '+attachment.name;
     const media=el('a','ps-support-file-image');
     media.href=link.href;media.target='_blank';media.rel='noopener noreferrer';media.append(thumb);b.append(media);
   }
   b.append(link);
 }
 b.append(el('small','',fmt(msg.created_at)));return b;
}
function chatLoading(text){chat.replaceChildren(el('p','ps-support-empty',text))}
function renderMessages(){
 chat.replaceChildren();const wrap=el('div','ps-support-chat');
 if(admin&&activeConversation){const back=el('button','ps-support-back','← Tất cả hội thoại');back.type='button';back.onclick=()=>{activeConversation=null;refreshChat()};wrap.append(back)}
 if(hasMore&&latestMessages.length){const more=el('button','ps-support-more','Tải tin nhắn cũ hơn');more.type='button';more.onclick=loadOlder;wrap.append(more)}
 const bubbles=el('div','ps-support-bubbles');latestMessages.forEach(msg=>bubbles.append(bubble(msg)));
 if(!latestMessages.length)bubbles.append(el('p','ps-support-empty','Bạn có thể mô tả vấn đề hoặc gửi câu hỏi. Tin nhắn sẽ được lưu để quản trị viên phản hồi.'));
 wrap.append(bubbles);chat.append(wrap);chat.scrollTop=chat.scrollHeight;
}
async function loadOlder(){
 if(!hasMore||!latestMessages.length)return;
 const before=String(latestMessages[0].id);
 try {
  const res=await request(admin?'thread':'me','GET',admin?{conversationId:activeConversation,before}:{before});
  const newOnes=res.messages||[];latestMessages=[...newOnes,...latestMessages];hasMore=!!res.hasMore;renderMessages();
 }catch(e){showError(e)}
}
function showError(e){
 const node=$('.ps-support-compose-error');
 if(!compose.hidden){node.hidden=false;node.textContent=errorText(e);return;}
 const old=chat.querySelector('.ps-support-error');if(old)old.remove();
 chat.prepend(el('p','ps-support-error',errorText(e)));
}
function clearError(){const node=$('.ps-support-compose-error');node.hidden=true;node.textContent='';}
async function refreshChat(){
 if(!verified)return;
 if(loading){refreshQueued=true;return;}
 loading=true;
 try{
  if(admin&&!activeConversation){
    compose.hidden=true;
    const data=await request('inbox');
    unread=data.totalUnread||0;renderStatus();chat.replaceChildren();
    chat.append(el('p','ps-support-intro','Hộp thư riêng tư. Chọn một cuộc trò chuyện để xem và trả lời.'));
    const conversations=data.conversations||[];
    if(!conversations.length)chat.append(el('p','ps-support-empty','Chưa có tin nhắn từ người dùng.'));
    for(const conversation of conversations){
      const btn=el('button','ps-support-thread-button');btn.type='button';
      const heading=el('strong','',conversation.user_email);if(Number(conversation.unread)>0)heading.append(el('b','',' '+conversation.unread+' mới'));
      btn.append(heading,el('small','',(conversation.last_body||'Chưa có tin nhắn').slice(0,110)+' · '+fmt(conversation.last_message_at)));
      btn.onclick=()=>{activeConversation=String(conversation.id);latestMessages=[];refreshChat()};chat.append(btn);
    }
  } else {
    const data=await request(admin?'thread':'me','GET',admin?{conversationId:activeConversation}:{});
    latestMessages=data.messages||[];hasMore=!!data.hasMore;
    if(!admin)unread=data.unread||0;
    renderStatus();renderMessages();
    if((admin&&activeConversation)||(!admin&&data.conversation)){
      const now=Date.now();
      if(now-lastReadAt>6000){lastReadAt=now;request('read','POST',{conversationId:admin?activeConversation:undefined}).catch(()=>{});if(!admin){unread=0;renderStatus()}}
    }
    compose.hidden=false;
  }
 }catch(e){chatLoading(errorText(e));compose.hidden=true}
 finally{loading=false;if(refreshQueued){refreshQueued=false;Promise.resolve().then(refreshChat)}}
}
async function refreshStatus(){
 try{
  const data=await request('status');online=!!data.online;admin=!!data.isAdmin;aiReady=!!data.aiAvailable;aiProvider=data.aiProvider||'AI';aiSupportsImages=data.aiSupportsImages!==false;verified=true;renderStatus();
 }catch(e){online=false;verified=false;aiReady=false;renderStatus();if(opened&&tab==='chat')chatLoading(errorText(e))}
}
async function pulse(){
 if(!admin||document.visibilityState==='hidden')return;
 try{await request('presence','POST',{tabId,active:true});online=true;renderStatus()}catch{online=false;renderStatus()}
}
async function leave(){if(admin){try{await request('presence','POST',{tabId,active:false})}catch{}}}
function toggle(){opened=!opened;panel.hidden=!opened;launch.setAttribute('aria-expanded',String(opened));if(opened){showTab(tab)}else{launch.focus()}}
launch.addEventListener('click',toggle);$('.ps-support-close').addEventListener('click',toggle);
root.querySelectorAll('[data-support-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.supportTab)));
const MAX_ATTACH_BYTES=1250000,MAX_ATTACH_COUNT=2;
function safeFileName(name){
 const raw=String(name||'file').replace(/^.*[\\/]/,'').replace(/[\u0000-\u001f<>:"|?*]/g,'_').trim();
 const dot=raw.lastIndexOf('.');
 const ext=dot>=0?raw.slice(dot).toLowerCase():'.png';
 const stem=dot>=0?raw.slice(0,dot):raw;
 const base=stem.length>105?stem.slice(0,76)+'-'+stem.slice(-16):stem;
 return (base||'file')+ext;
}
function shortFileName(value,max=40){
 const name=String(value||'file');if(name.length<=max)return name;
 const pos=name.lastIndexOf('.');const ext=pos>0?name.slice(pos):'';
 return name.slice(0,Math.max(8,max-11-ext.length))+'…'+name.slice(-8-ext.length);
}
const extensions=new Set('png jpg jpeg webp gif pdf csv tsv json txt xlsx xls xlsm ods doc docx pptx md log sql py js r do sps sav dta xml yaml yml ipynb'.split(' '));
function showBusy(message){
 const node=$('.ps-support-busy');node.hidden=!message;node.textContent=message||'';
}
function renderPendingFiles(){
 const box=$('#psSupportFiles');box.replaceChildren();box.hidden=pendingFiles.length===0;
 pendingFiles.forEach((file,index)=>{
   const item=el('span','ps-support-file-chip','📎 '+shortFileName(file.name)+' ('+Math.round(file.size/1024)+' KB)');
   item.title=file.name;
   const remove=el('button','ps-support-remove-file','×');remove.type='button';remove.title='Gỡ tệp';remove.setAttribute('aria-label','Gỡ tệp '+file.name);
   remove.addEventListener('click',()=>{pendingFiles.splice(index,1);renderPendingFiles()});item.append(remove);box.append(item);
 });
}
function addFiles(files){
 for(const file of files){
   if(pendingFiles.length>=MAX_ATTACH_COUNT){showError(new Error('Tối đa 2 tệp mỗi tin nhắn.'));break}
   const name=String(file.name||'').split(/[\\/]/).pop(),ext=name.split('.').pop().toLowerCase();
   if(!extensions.has(ext)){showError(new Error('Định dạng '+ext+' chưa hỗ trợ. Không nhận tệp thực thi hoặc HTML/SVG.'));continue}
   if(!file.size||file.size>MAX_ATTACH_BYTES){showError(new Error('Mỗi tệp phải nhỏ hơn 1,25 MB. Hãy trích phần dữ liệu mẫu hoặc chụp ảnh lỗi.'));continue}
   pendingFiles.push(file);
 }
 renderPendingFiles();
}
function base64(bytes){
 let result='';for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(result);
}
async function prepareAttachment(file){
 const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
 const ext=file.name.split('.').pop().toLowerCase();
 let preview='';
 if(['csv','tsv','json','txt','md','log','sql','py','js','r','do','sps','xml','yaml','yml','ipynb'].includes(ext)){
   preview=new TextDecoder('utf-8').decode(bytes).slice(0,12000);
 }else if(['xlsx','xls','xlsm','ods'].includes(ext)&&window.XLSX?.read){
   try{
     const book=window.XLSX.read(bytes,{type:'array',cellDates:true});
     const name=book.SheetNames[0],sheet=book.Sheets[name];
     const rows=window.XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:''});
     preview='Sheet: '+name+'\n'+rows.slice(0,35).map(row=>row.slice(0,16).map(x=>String(x).slice(0,100)).join(' | ')).join('\n');
     preview=preview.slice(0,12000);
   }catch{preview='';}
 }
 return {name:safeFileName(file.name),data:base64(bytes),preview};
}
async function callPandaAI(messageId){
 showBusy('Panda AI đang phân tích câu hỏi, ảnh và file gần đây…');
 try{
   await request('assist','POST',{messageId:String(messageId)});
   await refreshChat();
 }catch(error){
   showError(new Error('Panda AI chưa trả lời: '+errorText(error)));
 }
}
async function sendWithMode(askAI){
 if(sending)return;
 const message=textarea.value.trim(),hasFiles=pendingFiles.length>0;
 if(!message&&!hasFiles&&!askAI)return;
 if(admin&&!activeConversation){showError(new Error('Hãy chọn cuộc trò chuyện cần hỗ trợ.'));return}
 if(askAI&&!aiReady){
  showError(new Error(admin?
    'Panda AI chưa có API key. Hãy tạo key từ Google AI Studio hoặc Groq, thêm GEMINI_API_KEY hoặc GROQ_API_KEY vào Vercel Environment Variables, rồi deploy lại. Không cần AI Gateway.':
    'Panda AI hiện chưa được quản trị viên kích hoạt. Bạn có thể bấm Gửi để nhắn ảnh/file cho quản trị viên, hoặc xem Câu hỏi phổ biến để tự kiểm tra lỗi.'));
  return;
 }
 // If a user first sends a screenshot, then clicks Hỏi AI with an empty input,
 // use that last original message rather than silently doing nothing.
 const existing=askAI&&!message&&!hasFiles?
   [...latestMessages].reverse().find(msg=>msg.sender_role===(admin?'admin':'user')):null;
 if(askAI&&!message&&!hasFiles&&!existing){
   showError(new Error('Hãy gửi một tin nhắn hoặc ảnh trước, rồi chọn Hỏi AI.'));return;
 }
 clearError();
 sending=true;$('.ps-support-send').disabled=true;renderStatus();
 try{
   if(existing){
     await callPandaAI(existing.id);
   }else{
     showBusy(hasFiles?'Đang kiểm tra và gửi tệp đính kèm…':'Đang gửi tin nhắn…');
     const attachments=await Promise.all(pendingFiles.map(prepareAttachment));
     const sent=await request('send','POST',{message,attachments,...(admin?{conversationId:activeConversation}:{})});
     textarea.value='';pendingFiles=[];renderPendingFiles();
     await refreshChat();
     if(askAI)await callPandaAI(sent.message.id);
   }
 }catch(error){
   showError(error);
 }finally{
   sending=false;showBusy('');$('.ps-support-send').disabled=false;renderStatus();textarea.focus();
 }
}
$('#psSupportFileInput').addEventListener('change',event=>{
 addFiles([...event.target.files]);event.target.value='';
});
textarea.addEventListener('paste',event=>{
 const items=[...(event.clipboardData?.items||[])];
 const images=items.filter(item=>item.kind==='file'&&item.type.startsWith('image/')).map(item=>item.getAsFile()).filter(Boolean);
 if(!images.length)return;
 event.preventDefault();
 addFiles(images.map((file,index)=>{
   const type=file.type==='image/jpeg'?'jpg':file.type==='image/webp'?'webp':file.type==='image/gif'?'gif':'png';
   return new File([file],'anh-dan-'+Date.now()+'-'+index+'.'+type,{type:file.type});
 }));
});
panel.addEventListener('dragover',event=>{if(event.dataTransfer?.types?.includes('Files'))event.preventDefault()});
panel.addEventListener('drop',event=>{
 if(!event.dataTransfer?.files?.length)return;
 event.preventDefault();if(tab!=='chat')showTab('chat');
 addFiles([...event.dataTransfer.files]);
});
$('.ps-support-ask-ai').addEventListener('click',()=>sendWithMode(true));
compose.addEventListener('submit',event=>{event.preventDefault();sendWithMode(false)});

textarea.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();compose.requestSubmit()}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&opened)toggle()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){refreshStatus().then(pulse);if(opened&&tab==='chat')refreshChat()}else leave()});
window.addEventListener('pagehide',()=>{if(admin)navigator.sendBeacon&&navigator.sendBeacon('/api/support-chat',new Blob([JSON.stringify({action:'presence',tabId,active:false})],{type:'application/json'}))});
async function initialize(){
 if(document.body.dataset.authenticated!=='true')return;
 root.hidden=false;
 await refreshStatus();if(admin)await pulse();
 if(opened&&tab==='chat'&&verified)await refreshChat();
}
window.addEventListener('pandastudy:auth-ready',initialize);
if(document.body.dataset.authenticated==='true')initialize();
faqList();renderStatus();
setInterval(()=>{if(document.body.dataset.authenticated!=='true')return;refreshStatus().then(pulse);if(opened&&tab==='chat')refreshChat()},25000);
})();
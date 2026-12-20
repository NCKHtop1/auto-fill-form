'use strict';
const auth=require('../lib/auth');
const forms=require('../lib/forms');
// OAuth proves Google identity; formResponse uses the published respondent page,
// not the editor-only Google Forms API.
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({ok:false,error:'Chỉ hỗ trợ GET.'});
 const reasons=[];
 const configured=auth.configured();
 let session=null,formId='',publicForm=null;
 if(!configured)reasons.push('Chưa cấu hình Google OAuth trên Vercel.');
 if(configured){
  try{session=await auth.session(req,res);}
  catch(e){reasons.push(e.status===401?'Cần kết nối lại Google.':'Không xác minh được phiên Google.');}
 }
 const formUrl=typeof req.query?.formUrl==='string'?req.query.formUrl.trim():'';
 if(!formUrl)reasons.push('Hãy nhập Google Form ở Bước 2.');
 else{
  try{formId=forms.formIdFromUrl(formUrl);}
  catch(e){reasons.push(e.message);}
 }
 let formAllowed=false;
 if(session&&formId){
  try{
   publicForm=await forms.loadPublicForm(formUrl);
   if(!publicForm.acceptingResponses)reasons.push('Form chưa mở nhận phản hồi công khai.');
   else if(!publicForm.questions.length)reasons.push('Form chưa có câu hỏi để gửi.');
   else if(publicForm.unsupportedNavigation&&!publicForm.hasEarlySubmit){
    const reason=publicForm.navigationReason;
    const note=reason==='choice_jump'
     ?'Form có lựa chọn bỏ qua một số phần. Muốn điền đủ câu hỏi, hãy chọn “Tiếp tục đến phần tiếp theo” cho lựa chọn đó trong Google Forms.'
     :reason==='section_jump'
     ?'Một phần của Form đang chuyển thẳng sang phần khác. Hãy đổi “Sau phần này” thành “Tiếp tục đến phần tiếp theo” trong Google Forms.'
     :'Cấu trúc các phần của Google Form chưa xác định được. Hãy kiểm tra lại thứ tự các phần.';
    reasons.push(note);
   }
   else if(publicForm.questions.some(q=>!q.supported)&&!publicForm.hasEarlySubmit)
    reasons.push('Form có câu hỏi chưa hỗ trợ: '+publicForm.questions.filter(q=>!q.supported).slice(0,2).map(q=>q.title).join(', ')+'.');
   else formAllowed=true;
  }catch(e){reasons.push(e.message||'Không mở được trang trả lời Google Form.');}
 }
 return res.status(200).json({ok:true,canSend:!!session&&formAllowed,configured,
  signedIn:!!session,formAllowed,accessMode:publicForm?.accessMode||null,
  editorVerified:false,canReadPublicSheet:true,earlySubmitSupported:!!publicForm?.hasEarlySubmit,
  notes:publicForm?.hasEarlySubmit?[publicForm.unsupportedNavigation?'Form có thêm nhánh nhảy phần chưa hỗ trợ: chỉ dòng chọn nhánh nộp sớm hợp lệ mới được gửi.':'Nhận diện nhánh nộp sớm. Chỉ các câu thuộc đường đi được chọn mới bắt buộc.']:[],reasons});
};

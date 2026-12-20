'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const forms=require('../lib/forms');
const qa=require('../lib/qa-submit');
const RESP='https://docs.google.com/forms/d/e/earlyFixture/viewform';
const POST='https://docs.google.com/forms/d/e/earlyFixture/formResponse';
const ID='EarlySubmitTest';
function items(exit=-3){
 return [
  [100,'Sàng lọc',null,8,null],
  [101,'Bạn là sinh viên?',null,2,[[1001,[['Có',null,-2],['Không',null,exit]],1]]],
  [200,'Thông tin sinh viên',null,8,null],
  [102,'Bạn học ngành nào?',null,0,[[1002,null,1]]],
  [103,'Email (bắt buộc sau nhánh Có)',null,0,[[1003,null,1]]],
  [300,'Cảm ơn',null,8,null],
  [104,'Góp ý',null,0,[[1004,null,0]]]
 ];
}
function html(data=items()){
 const m=[];m[0]='Khảo sát';m[1]=data;m[8]='Khảo sát';
 return '<html><form action="'+POST+'">'+
  '<input name="fbzx" type="hidden" value="10002">'+
  '<input type="hidden" name="partialResponse" value="[null,null,&quot;10002&quot;]">'+
  '<input type="hidden" name="pageHistory" value="0">'+
  '</form><script>var FB_PUBLIC_LOAD_DATA_ = '+JSON.stringify([null,m])+';</script></html>';
}
function parse(data=items()){return forms.parsePublicFormHtml(html(data),ID,RESP)}
function get(page=html()){return {ok:true,status:200,url:RESP,text:async()=>page}}
function saved(){return {ok:true,status:200,url:POST,text:async()=>'<html><p>Your response has been recorded</p></html>'}}
test('Public form explicitly routes Không to Submit and supports linear Có path',()=>{
 const form=parse();
 assert.equal(form.pageCount,3);
 assert.equal(form.unsupportedNavigation,false);
 assert.equal(form.hasEarlySubmit,true);
 const no=qa.plannedPath(form,{'101':'Không'});
 assert.equal(no.pageHistory,'0');
 assert.equal(no.earlySubmit,true);
 assert.equal(no.skipped,3);
 assert.deepEqual(no.questions.map(q=>q.id),['101']);
 assert.deepEqual([...qa.prepareFields(form,{'101':'Không'})],[['entry.1001','Không']]);
 const yes=qa.plannedPath(form,{'101':'Có','102':'IT','103':'student@demo.test'});
 assert.equal(yes.pageHistory,'0,1,2');
 assert.equal(yes.earlySubmit,false);
 assert.equal(yes.questions.length,4);
});
test('Early Submit sends first page only, never invents skipped required answers, confirms one Google POST',async()=>{
 const form=parse();
 const calls=[];
 const result=await qa.sendOne({form,answers:{'101':'Không','102':'Wrong-dead-value'},fetchImpl:async(url,opt)=>{
  calls.push(opt.method);
  if(opt.method==='GET')return get();
  assert.equal(url,POST);
  const body=new URLSearchParams(opt.body);
  assert.equal(body.get('pageHistory'),'0');
  assert.equal(body.get('entry.1001'),'Không');
  assert.equal(body.has('entry.1002'),false);
  assert.equal(body.has('entry.1003'),false);
  assert.equal(body.has('entry.1004'),false);
  return saved();
 }});
 assert.deepEqual(calls,['GET','POST']);
 assert.equal(result.status,'page-confirmed');
 assert.equal(result.delivery,'confirmed');
 assert.equal(result.earlySubmit,true);
 assert.equal(result.skippedQuestions,3);
 assert.equal(result.visitedPageCount,1);
});
test('YES route requires downstream required answers, blocks preflight before any fetch',async()=>{
 const form=parse();
 let calls=0;
 await assert.rejects(()=>qa.sendOne({form,answers:{101:'Có'},fetchImpl:()=>{calls++}}),/Thiếu câu trả lời/);
 assert.equal(calls,0);
});
test('Early Submit changed to an unsupported skip before dispatch: blocked with zero POST',async()=>{
 const form=parse();
 const revised=items(300);
 let posts=0;
 const result=await qa.sendOne({form,answers:{101:'Không'},fetchImpl:async(url,opt)=>{
  if(opt.method==='POST'){posts++;return saved()}
  return get(html(revised));
 }});
 assert.equal(posts,0);
 assert.equal(result.status,'failed');
 assert.equal(result.delivery,'not_sent');
});
test('Unrecognized choice navigation is rejected (never bypass other sections)',()=>{
 const form=parse(items(300));
 assert.equal(form.unsupportedNavigation,true);
 assert.equal(form.navigationReason,'choice_jump');
 assert.throws(()=>qa.prepareFields(form,{101:'Không'}),/bỏ qua phần khác|chỉnh điều hướng/);
});


test('Unselected unsupported jump does not block safe No -> Submit path',async()=>{
 const altered=items();
 altered[1][4][0][1][0]=['Có',null,300]; // Yes jumps to section three, not supported
 const form=parse(altered);
 assert.equal(form.unsupportedNavigation,true);
 assert.equal(form.hasEarlySubmit,true);
 assert.equal(qa.plannedPath(form,{'101':'Không'}).pageHistory,'0');
 assert.deepEqual([...qa.prepareFields(form,{'101':'Không'})],[['entry.1001','Không']]);
 assert.throws(()=>qa.prepareFields(form,{'101':'Có'}),/hỗ trợ|Đường đi/);
 const outcome=await qa.sendOne({form,answers:{101:'Không'},fetchImpl:async(_url,opt)=>
  opt.method==='GET'?get(html(altered)):saved()});
 assert.equal(outcome.status,'page-confirmed');
 assert.equal(outcome.earlySubmit,true);
});

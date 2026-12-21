/* PandaStudy page tabs. Only changes visibility; app, blog and QA state remain mounted. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const views=['home','app','blog','data','ebooks','how','about'];
 function currentHash(){
  try{return decodeURIComponent(location.hash.slice(1)).trim();}
  catch{return location.hash.slice(1);}
 }
 function screenFor(hash){
  if(hash==='blog'||hash==='blog-viet-bai'||hash.startsWith('blog/'))return 'blog';
  if(/^data\/\d+$/.test(hash)||['custom','software'].includes(hash))return 'data';
  if(hash==='videos')return 'ebooks';
  if(hash==='faq')return 'about'; // Legacy link opens FAQ inside About.
  if(['data','ebooks','how','about'].includes(hash))return hash;
  if(!hash||hash==='home'||hash==='top')return 'home';
  const el=$(hash);
  if(hash==='qaRunStep'||hash==='app'||el?.closest('#app'))return 'app';
  return 'home';
 }
 function route(){
  const hash=currentHash(),screen=screenFor(hash);
  $('home')?.classList.toggle('hidden',screen!=='home');
  document.querySelector('.steps-strip')?.classList.toggle('hidden',screen!=='home');
  for(const id of views.filter(x=>x!=='home')){
   $(id)?.classList.toggle('hidden',id!==screen&&!(id==='app'&&screen==='home'));
  }
  document.body.dataset.pandaPage=screen;
  const group={home:'app',app:'app',ebooks:'blog',how:'about'}[screen]||screen;
  if(screen!=='how')document.querySelector('#how video')?.pause();
  document.querySelectorAll('.ps-subnav a').forEach(link=>{
   const current=hash.startsWith('data/')?'data':hash==='faq'?'faq':hash.startsWith('blog')?'blog':hash;
   if(link.hash==='#'+current)link.setAttribute('aria-current','page');
   else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('#mainNav a').forEach(link=>{
   const href=link.getAttribute('href');
   const chosen='#'+group;
   if(href===chosen)link.setAttribute('aria-current','page');
   else link.removeAttribute('aria-current');
  });
  // A hash target may have been hidden at the instant the browser navigated.
  // Reveal it first, then scroll. Blog article scrolling is owned by blog.js.
  if(screen==='blog')return;
  requestAnimationFrame(()=>{
   if(screen==='home'){if(hash==='home'||hash==='top')window.scrollTo({top:0,behavior:'instant'});return;}
   const target=['custom','software','videos'].includes(hash)?$(screen):$(hash)||$(screen);
   if(target&&!target.classList.contains('hidden'))
    target.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 function init(){
  const groups=[
   [['data'],[['data','Data có sẵn'],['software','Hỗ trợ cài phần mềm'],['custom','Đặt data theo yêu cầu']]],
   [['blog','ebooks'],[['blog','Blog'],['videos','Video thực hành'],['ebooks','Ebook']]],
   [['about','how'],[['about','Liên hệ & cộng đồng'],['how','Video hướng dẫn'],['faq','Câu hỏi thường gặp']]]
  ];
  for(const [screens,links] of groups)for(const screen of screens){
   const nav=document.createElement('nav');nav.className='ps-subnav';nav.setAttribute('aria-label','Chuyên mục '+screen);
   for(const [id,title] of links){
    const a=document.createElement('a');a.href='#'+id;a.textContent=title;nav.append(a);
   }
   $(screen)?.prepend(nav);
  }
  addEventListener('hashchange',route);
  route();
 }
 // During deferred script execution readyState is interactive but other
 // deferred scripts (resources.js) may not yet have registered their pages.
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',init);
 else init();
})();

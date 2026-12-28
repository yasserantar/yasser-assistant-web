'use strict';
const form=document.querySelector('#command-form');
const input=document.querySelector('#command');
const review=document.querySelector('#review');
const destination=document.querySelector('#destination');
const execute=document.querySelector('#execute');
const status=document.querySelector('#status');
function clearReview(){
 review.hidden=true;
 execute.removeAttribute('href');
 status.textContent='';
}
function prepare(){
 clearReview();
 const action=window.YasserCore.parse(input.value);
 if(!action){
  status.textContent='الطلب غير مدعوم أو مش واضح. جرّب أمر واحد من الأمثلة.';
  return;
 }
 destination.textContent=action.label;
 execute.href=action.url;
 execute.textContent=action.kind==='call'?'افتح تطبيق الاتصال':action.kind==='place'?'افتح الخرائط':'افتح الرابط';
 review.hidden=false;
 execute.focus();
}
form.addEventListener('submit',event=>{event.preventDefault();prepare();});
input.addEventListener('input',clearReview);
document.querySelector('#cancel').addEventListener('click',()=>{
 clearReview();
 status.textContent='الطلب اتلغى.';
 input.focus();
});
for(const button of document.querySelectorAll('[data-command]')){
 button.addEventListener('click',()=>{input.value=button.dataset.command;prepare();});
}
window.addEventListener('pageshow',clearReview);
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

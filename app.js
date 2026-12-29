'use strict';
const form=document.querySelector('#command-form');
const input=document.querySelector('#command');
const review=document.querySelector('#review');
const destination=document.querySelector('#destination');
const execute=document.querySelector('#execute');
const status=document.querySelector('#status');
const phone=document.querySelector('#phone');
const locale=document.querySelector('#locale');
const voiceStatus=document.querySelector('#voice-status');
let spoken='قول طلب واحد، أو اختار الاتصال لو معاك رقم.';
function clearReview(){
 review.hidden=true;
 execute.removeAttribute('href');
 status.textContent='';
}
function prepare(text=input.value){
 clearReview();
 const action=window.YasserCore.parse(text);
 if(!action){
  status.textContent='الطلب غير مدعوم أو مش واضح. جرّب أمر واحد من الأمثلة.';
  spoken=status.textContent;
  return;
 }
 destination.textContent=action.label;
 execute.href=action.url;
 execute.textContent=action.kind==='call'?'افتح تطبيق الاتصال':action.kind==='place'?'افتح الخرائط':'افتح الرابط';
 spoken=action.kind==='call'?'الرقم جاهز. راجعه واضغط افتح تطبيق الاتصال.':'جهزت الطلب. راجع التفاصيل واضغط متابعة.';
 review.hidden=false;
 execute.focus();
}
form.addEventListener('submit',event=>{event.preventDefault();prepare();});
input.addEventListener('input',clearReview);
phone.addEventListener('input',clearReview);
document.querySelector('#dial-form').addEventListener('submit',event=>{
 event.preventDefault();
 prepare('اتصل على '+phone.value.trim());
});
document.querySelector('#cancel').addEventListener('click',()=>{
 clearReview();
 status.textContent='الطلب اتلغى.';
 spoken=status.textContent;
 input.focus();
});
for(const button of document.querySelectorAll('[data-command]')){
 button.addEventListener('click',()=>{input.value=button.dataset.command;prepare();});
}
window.addEventListener('pageshow',clearReview);
document.querySelector('#speak').addEventListener('click',()=>{
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
  voiceStatus.textContent='النطق الصوتي مش متاح في المتصفح.';
  return;
 }
 speakReply(spoken);
});
function speakReply(message){
 const speech=new SpeechSynthesisUtterance(message);
 const voices=window.speechSynthesis.getVoices();
 const exact=voices.find(voice=>voice.lang.toLowerCase()===locale.value.toLowerCase());
 const arabic=exact||voices.find(voice=>/^ar(?:-|$)/i.test(voice.lang));
 speech.lang=arabic?.lang||locale.value;
 if(arabic)speech.voice=arabic;
 voiceStatus.textContent=exact?'':arabic?'هستخدم الصوت العربي المتاح على الجهاز.':'النطق يعتمد على الأصوات المتاحة في الجهاز.';
 speech.onerror=()=>{voiceStatus.textContent='تعذر النطق. اتأكد إن فيه صوت عربي متاح في إعدادات الجهاز.';};
 window.speechSynthesis.cancel();
 window.speechSynthesis.speak(speech);
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition;
document.querySelector('#listen').addEventListener('click',()=>{
 if(recognition){recognition.stop();return;}
 if(!Recognition){
  voiceStatus.textContent='اضغط ميكروفون الكيبورد عشان تملي الأمر.';
  input.focus();
  return;
 }
 const session=new Recognition();
 recognition=session;
 session.lang=locale.value;
 session.onresult=event=>{
  input.value=event.results[0][0].transcript.slice(0,160);
  prepare();
 };
 session.onerror=()=>{voiceStatus.textContent='الإملاء المباشر مش متاح حاليًا. جرّب ميكروفون الكيبورد.';};
 session.onend=()=>{recognition=null;};
 try {
  session.start();
  voiceStatus.textContent='اتكلم الآن. الإملاء بيستخدم خدمة الصوت في جهازك أو متصفحك.';
 }catch {
  recognition=null;
  voiceStatus.textContent='تعذر تشغيل الميكروفون. جرّب ميكروفون الكيبورد.';
 }
});
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

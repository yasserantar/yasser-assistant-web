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
const root=document.documentElement;
const languageButton=document.querySelector('#language');
const themeButton=document.querySelector('#theme');
let recognition;
const translated=[...document.querySelectorAll('[data-en]')].map(element=>({element,ar:element.textContent,en:element.dataset.en}));
const dynamic=new Map();
function readPreference(key){
 try{return localStorage.getItem(key);}catch{return null;}
}
function savePreference(key,value){
 try{localStorage.setItem(key,value);}catch{}
}
function message(element,ar,en){
 if(ar||en)dynamic.set(element,{ar,en});
 else dynamic.delete(element);
 element.textContent=root.lang==='en'?en:ar;
}
function setTheme(theme){
 root.dataset.theme=theme;
 const light=theme==='light';
 document.querySelector('meta[name="theme-color"]').content=light?'#F2F0EA':'#121214';
 message(themeButton,light?'غامق':'فاتح',light?'Dark':'Light');
 themeButton.setAttribute('aria-label',root.lang==='ar'?(light?'التبديل للغامق':'التبديل للفاتح'):(light?'Switch to dark mode':'Switch to light mode'));
 savePreference('ya-theme-choice',theme);
}
function setLanguage(lang){
 root.lang=lang;
 root.dir=lang==='ar'?'rtl':'ltr';
 for(const item of translated)item.element.textContent=item[lang];
 for(const [element,pair] of dynamic)element.textContent=pair[lang];
 languageButton.textContent=lang==='ar'?'EN':'عربي';
 languageButton.lang=lang==='ar'?'en':'ar';
 languageButton.setAttribute('aria-label',lang==='ar'?'Switch to English':'التبديل للعربية');
 input.placeholder=lang==='ar'?'افتحلي واتساب':'Open WhatsApp';
 phone.placeholder=lang==='ar'?'+٢٠ أو +٩٦٦':'+20 or +966';
 review.setAttribute('aria-label',lang==='ar'?'مراجعة الطلب':'Review request');
 document.querySelector('.masthead').setAttribute('aria-label',lang==='ar'?'التفضيلات':'Preferences');
 document.title=lang==='ar'?'مساعد ياسر':'Yasser Assistant';
 setTheme(root.dataset.theme==='light'?'light':'dark');
 savePreference('ya-lang',lang);
}
root.dataset.theme=readPreference('ya-theme-choice')==='light'?'light':'dark';
setLanguage(readPreference('ya-lang')==='en'?'en':'ar');
themeButton.addEventListener('click',()=>setTheme(root.dataset.theme==='light'?'dark':'light'));
languageButton.addEventListener('click',()=>setLanguage(root.lang==='ar'?'en':'ar'));
const defaultReply='قول طلب واحد، أو اختار الاتصال لو معاك رقم.';
let spoken=defaultReply;
let currentSpeech;
function abortRecognition(){
 if(!recognition)return;
 const session=recognition;
 recognition=null;
 session.abort();
 message(voiceStatus,'','');
}
function clearReview(){
 spoken=defaultReply;
 review.hidden=true;
 execute.removeAttribute('href');
 message(status,'','');
}
function prepare(text=input.value){
 clearReview();
 const action=window.YasserCore.parse(text);
 if(!action){
  spoken='الطلب غير مدعوم أو مش واضح. جرّب أمر واحد من الأمثلة.';
  message(status,spoken,'That request is unclear or unsupported. Try one of the examples.');
  return;
 }
 destination.textContent=action.label;
 execute.href=action.url;
 if(action.kind==='call')message(execute,'افتح تطبيق الاتصال','Open Phone');
 else if(action.kind==='place')message(execute,'افتح الخرائط','Open Maps');
 else message(execute,'افتح الرابط','Open link');
 spoken=action.kind==='call'?'الرقم جاهز. راجعه واضغط افتح تطبيق الاتصال.':'جهزت الطلب. راجع التفاصيل واضغط متابعة.';
 review.hidden=false;
 execute.focus();
}
form.addEventListener('submit',event=>{event.preventDefault();abortRecognition();prepare();});
input.addEventListener('input',()=>{abortRecognition();clearReview();});
phone.addEventListener('input',()=>{abortRecognition();clearReview();});
document.querySelector('#dial-form').addEventListener('submit',event=>{
 event.preventDefault();
 abortRecognition();
 prepare('اتصل على '+phone.value.trim());
});
document.querySelector('#cancel').addEventListener('click',()=>{
 clearReview();
 abortRecognition();
 spoken='الطلب اتلغى.';
 message(status,spoken,'Request cancelled.');
 input.focus();
});
for(const button of document.querySelectorAll('[data-command]')){
 button.addEventListener('click',()=>{
  abortRecognition();
  input.value=root.lang==='en'?button.dataset.commandEn:button.dataset.command;
  prepare();
 });
}
window.addEventListener('pageshow',clearReview);
window.addEventListener('pagehide',abortRecognition);
locale.addEventListener('change',abortRecognition);
document.querySelector('#speak').addEventListener('click',()=>{
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
  message(voiceStatus,'النطق الصوتي مش متاح في المتصفح.','Speech playback is unavailable in this browser.');
  return;
 }
 speakReply(spoken);
});
function speakReply(text){
 abortRecognition();
 const speech=new SpeechSynthesisUtterance(text);
 const voices=window.speechSynthesis.getVoices();
 const exact=voices.find(voice=>voice.lang.toLowerCase()===locale.value.toLowerCase());
 const arabic=exact||voices.find(voice=>/^ar(?:-|$)/i.test(voice.lang));
 speech.lang=arabic?.lang||locale.value;
 if(arabic)speech.voice=arabic;
 if(exact)message(voiceStatus,'','');
 else message(voiceStatus,'النطق يعتمد على الأصوات العربية المتاحة في الجهاز.','Playback depends on the Arabic voices available on this device.');
 currentSpeech=speech;
 speech.onerror=event=>{
  if(currentSpeech!==speech||['canceled','interrupted'].includes(event.error))return;
  message(voiceStatus,'تعذر النطق. اتأكد إن فيه صوت عربي متاح في إعدادات الجهاز.','Could not play speech. Check that an Arabic voice is available in device settings.');
 };
 window.speechSynthesis.cancel();
 window.speechSynthesis.speak(speech);
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
document.querySelector('#listen').addEventListener('click',()=>{
 if(recognition){abortRecognition();message(voiceStatus,'تم إيقاف الإملاء.','Dictation stopped.');return;}
 if(!Recognition){
  message(voiceStatus,'اضغط ميكروفون الكيبورد عشان تملي الأمر.','Use your keyboard microphone to dictate.');
  input.focus();
  return;
 }
 const session=new Recognition();
 let failed=false;
 recognition=session;
 session.lang=locale.value;
 clearReview();
 message(voiceStatus,'اتكلم الآن. الإملاء بيستخدم خدمة الصوت في جهازك أو متصفحك.','Speak now. Dictation uses your device or browser speech service.');
 session.onresult=event=>{
  if(recognition!==session)return;
  message(voiceStatus,'','');
  input.value=event.results[0][0].transcript.slice(0,160);
  prepare();
 };
 session.onerror=()=>{
  if(recognition!==session)return;
  failed=true;
  message(voiceStatus,'جرّب ميكروفون الكيبورد.','Try your keyboard microphone.');
 };
 session.onend=()=>{
  if(recognition!==session)return;
  recognition=null;
  if(!failed)message(voiceStatus,'','');
 };
 try {
  session.start();
 }catch {
  recognition=null;
  message(voiceStatus,'تعذر تشغيل الميكروفون. جرّب ميكروفون الكيبورد.','Could not start the microphone. Try keyboard dictation.');
 }
});
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

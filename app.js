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
const mascot=document.querySelector('#mascot');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let moodTimer,talkFrame;
function mood(state){
 clearTimeout(moodTimer);
 cancelAnimationFrame(talkFrame);
 mascot.style.setProperty('--open','0');
 mascot.dataset.state=state;
 if(state==='happy'||state==='sorry')moodTimer=setTimeout(()=>mood('idle'),1700);
 if(state==='talk'&&!calm.matches){
  const start=performance.now();
  const tick=now=>{
   const k=(now-start)/1000;
   if(k>1&&!window.speechSynthesis?.speaking){mood('idle');return;}
   mascot.style.setProperty('--open',Math.max(0,Math.sin(k*17)*.5+Math.sin(k*7.3)*.35+.15).toFixed(3));
   talkFrame=requestAnimationFrame(tick);
  };
  talkFrame=requestAnimationFrame(tick);
 }
}
(function blink(){
 setTimeout(()=>{
  if(!calm.matches){mascot.classList.add('blink');setTimeout(()=>mascot.classList.remove('blink'),140);}
  blink();
 },2400+Math.random()*3200);
})();
const styleButtons=[...document.querySelectorAll('#styles button')];
function setStyle(name){
 if(!styleButtons.some(button=>button.dataset.style===name))name='glass';
 root.dataset.style=name;
 for(const button of styleButtons)button.setAttribute('aria-pressed',String(button.dataset.style===name));
 savePreference('ya-style',name);
}
for(const button of styleButtons)button.addEventListener('click',()=>setStyle(button.dataset.style));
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
 document.querySelector('#styles').setAttribute('aria-label',lang==='ar'?'شكل المساعد':'Assistant style');
 mascot.setAttribute('aria-label',lang==='ar'?'اتكلم مع المساعد':'Talk to the assistant');
 document.querySelector('#shortcut-url').setAttribute('aria-label',lang==='ar'?'عنوان الاختصار':'Shortcut address');
 document.title=lang==='ar'?'مساعد ياسر':'Yasser Assistant';
 setTheme(root.dataset.theme==='light'?'light':'dark');
 savePreference('ya-lang',lang);
}
root.dataset.theme=readPreference('ya-theme-choice')==='light'?'light':'dark';
setStyle(readPreference('ya-style')||'glass');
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
 mood('idle');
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
  mood('sorry');
  return;
 }
 destination.textContent=action.label;
 execute.href=action.url;
 if(action.kind==='call')message(execute,'افتح تطبيق الاتصال','Open Phone');
 else if(action.kind==='place')message(execute,'افتح الخرائط','Open Maps');
 else message(execute,'افتح الرابط','Open link');
 spoken=action.kind==='call'?'الرقم جاهز. راجعه واضغط افتح تطبيق الاتصال.':'جهزت الطلب. راجع التفاصيل واضغط متابعة.';
 review.hidden=false;
 mood('happy');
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
function receiveCommand(){
 clearReview();
 const params=new URLSearchParams(location.hash.slice(1));
 if(!params.has('q'))return;
 const asked=params.get('q');
 history.replaceState(null,'',location.pathname);
 abortRecognition();
 input.value='';
 if(!asked || asked.length>160 || params.getAll('q').length!==1 || /[\r\n]/.test(asked)){
  message(status,'طلب غير صالح.','Invalid request.');return;
 }
 input.value=asked;
 prepare();
}
window.addEventListener('pageshow',()=>{
 if(location.search){
  history.replaceState(null,'',location.pathname);
  clearReview();
  message(status,'حدّث الاختصار للعنوان الجديد من قسم Siri لحماية نص طلبك.','Update your shortcut address in the Siri section for privacy.');
  return;
 }
 receiveCommand();
});
window.addEventListener('hashchange',receiveCommand);
function stopVoice(){
 abortRecognition();
 currentSpeech=null;
 window.speechSynthesis?.cancel();
 mood('idle');
}
window.addEventListener('pagehide',stopVoice);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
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
 const voices=window.speechSynthesis.getVoices().filter(v=>v.localService===true);
 const exact=voices.find(voice=>voice.lang.toLowerCase()===locale.value.toLowerCase());
 const arabic=exact||voices.find(voice=>/^ar(?:-|$)/i.test(voice.lang));
 if(!arabic){message(voiceStatus,'مفيش صوت عربي محلي متاح حالياً.','No local Arabic voice available.');return;}
 speech.lang=arabic.lang;
 if(arabic)speech.voice=arabic;
 if(exact)message(voiceStatus,'','');
 else message(voiceStatus,'النطق يعتمد على الأصوات العربية المتاحة في الجهاز.','Playback depends on the Arabic voices available on this device.');
 currentSpeech=speech;
 speech.onstart=()=>{if(currentSpeech===speech)mood('talk');};
 speech.onend=()=>{if(currentSpeech===speech)mood('idle');};
 speech.onerror=event=>{
  if(currentSpeech!==speech||['canceled','interrupted'].includes(event.error))return;
  mood('sorry');
  message(voiceStatus,'تعذر النطق. اتأكد إن فيه صوت عربي متاح في إعدادات الجهاز.','Could not play speech. Check that an Arabic voice is available in device settings.');
 };
 window.speechSynthesis.cancel();
 window.speechSynthesis.speak(speech);
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
document.querySelector('#listen').addEventListener('click',()=>{
 if(recognition){abortRecognition();message(voiceStatus,'تم إيقاف الإملاء.','Dictation stopped.');return;}
 let session;
 try{
  session=new Recognition();
  if(!('processLocally' in session))throw Error();
  session.processLocally=true;
  if(session.processLocally!==true)throw Error();
 }catch{
  message(voiceStatus,'الإملاء المحلي غير متاح. اكتب الأمر هنا.','On-device dictation unavailable. Type instead.');
  input.focus();return;
 }
 stopVoice();
 let failed=false;
 recognition=session;
 session.lang=locale.value;
 const limit=setTimeout(()=>{if(recognition===session)abortRecognition();},20000);
 clearReview();
 mood('listen');
 message(voiceStatus,'اتكلم الآن. الإملاء محلي لمدة ٢٠ ثانية بحد أقصى.','Speak now. On-device dictation stops after 20 seconds.');
 session.onresult=event=>{
  if(recognition!==session)return;
  message(voiceStatus,'','');
  const transcript=event.results[0][0].transcript;
  abortRecognition();
  if(transcript.length>160){message(status,'الطلب طويل.','Request too long.');return;}
  input.value=transcript;
  prepare();
 };
 session.onerror=()=>{
  if(recognition!==session)return;
  failed=true;
  mood('sorry');
  message(voiceStatus,'الإملاء المحلي تعذّر. اكتب الأمر.','Local dictation failed. Type instead.');
 };
 session.onend=()=>{
  clearTimeout(limit);
  if(recognition!==session)return;
  recognition=null;
  if(!failed){message(voiceStatus,'','');if(mascot.dataset.state==='listen')mood('idle');}
 };
 try {
  session.start();
 }catch {
  recognition=null;
  mood('sorry');
  message(voiceStatus,'تعذر تشغيل الميكروفون. الإملاء المحلي تعذّر. اكتب الأمر.','Could not start the microphone. Type instead.');
 }
});
const copyButton=document.querySelector('#copy-url');
copyButton.addEventListener('click',async()=>{
 const field=document.querySelector('#shortcut-url');
 try{
  await navigator.clipboard.writeText(field.value);
  message(copyButton,'اتنسخ ✓','Copied ✓');
 }catch{
  field.focus();
  field.setSelectionRange(0,field.value.length);
  message(copyButton,'العنوان متحدد، انسخه','Address selected, copy it');
 }
 setTimeout(()=>message(copyButton,'انسخ العنوان','Copy the address'),2500);
});
mascot.addEventListener('click',()=>document.querySelector('#listen').click());
if('serviceWorker' in navigator){
 const hadWorker=Boolean(navigator.serviceWorker.controller);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(hadWorker&&review.hidden&&!input.value&&!phone.value)location.reload();
 },{once:true});
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

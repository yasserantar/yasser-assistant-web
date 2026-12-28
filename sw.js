const scope=self.registration.scope;
const prefix='yasser-web:'+scope+':';
const version=prefix+'v1';
const files=['./','./index.html','./style.css','./app.js','./core.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'].map(path=>new URL(path,scope).href);
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==version).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!files.includes(request.url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(version);
  try{
   const result=await fetch(request);
   if(result.ok)await cache.put(request,result.clone());
   return result;
  }catch(error){
   const stored=await cache.match(request);
   if(stored)return stored;
   throw error;
  }
 })());
});

const scope=self.registration.scope;
const prefix='yasser-web:'+scope+':';
const version=prefix+'v7';
const files=['./','./index.html','./style.css','./app.js','./core.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./mascot.webp'].map(path=>new URL(path,scope).href);
self.addEventListener('install',event=>{
 const fresh=files.map(url=>new Request(url,{cache:'reload'}));
 event.waitUntil(caches.open(version).then(cache=>cache.addAll(fresh)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==version).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(request.mode==='navigate')url.search='';
 if(!files.includes(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(version);
  return await cache.match(url.href)||fetch(request);
 })());
});

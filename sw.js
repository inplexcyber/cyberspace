const PREFIX='cyberspace-';
const CACHE=PREFIX+'v6';
const BASE=new URL(self.registration.scope);
const ASSETS=['./','./index.html','./manifest.json','./icon.svg'];
const INDEX=new URL('./index.html',BASE).href;
const ASSET_URLS=new Set(ASSETS.map(path=>new URL(path,BASE).href));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path=>new Request(new URL(path,BASE),{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Only serve this app's shell; APIs and other apps are left alone.
  if(url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
  const isAppPage=url.pathname===BASE.pathname||url.pathname===new URL(INDEX).pathname;
  if(request.mode==='navigate'&&isAppPage){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(request,{cache:'no-cache'});
        if(!response.ok)throw new Error('Navigation unavailable');
        await cache.put(INDEX,response.clone()).catch(()=>{});
        return response;
      }catch(error){
        return await cache.match(INDEX)||Response.error();
      }
    })());
  }else if(ASSET_URLS.has(url.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return await cache.match(request)||await fetch(request);
    })());
  }
});

// Only serve a completed, user-requested pack within this site's scope.
const scope=self.registration.scope;
const meta='lab-offline-meta:'+scope;
const pointer=new URL('offline-active',scope).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
let activePack;
self.addEventListener('message',e=>{
 if(e.data?.type==='pack-ready')activePack=null;
});
async function installed(){
 if(activePack)return activePack;
 const res=await caches.match(pointer,{cacheName:meta});
 if(!res)return null;
 const data=await res.json();
 if(!data.name.startsWith('lab-offline:'+scope))return null;
 return activePack=data;
}
async function serve(request,key,documentRequest){
 let cached;
 try{
  const active=await installed();
  if(active){
   const store=await caches.open(active.name);
   cached=await store.match(key,{ignoreSearch:documentRequest||key.startsWith(scope+'assets/')&&!key.includes('/models/')});
  }
 }catch{}
 if(!cached)return fetch(request);
 if(!documentRequest)return cached;
 // Prefer fresh HTML, but keep the local copy available on an unreliable link.
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),1800);
 try{
  const res=await fetch(request,{signal:controller.signal});
  return res.ok?res:cached;
 }catch{return cached}
 finally{clearTimeout(timeout)}
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.headers.has('X-Lab-Prepare')||req.method!=='GET'||!req.url.startsWith(scope)||req.headers.has('range'))return;
 const path=req.url.slice(scope.length).split(/[?#]/)[0];
 const doc=req.mode==='navigate'&&['','index.html','48-model-review.html','experiment-examples.html'].includes(path);
 if(!doc&&!/^(assets\/|(?:exhibit|collection|sculpture(?:-legacy)?|catalogue|language|lab)\.(?:css|js|svg)$)/.test(path))return;
 event.respondWith(serve(req,doc?scope+(path||'index.html'):req.url,doc));
});

// Downloads are started only by the visitor, never by the normal page load.
(()=>{
 const scope=new URL('./',document.baseURI).href;
 const meta='lab-offline-meta:'+scope,pointer=scope+'offline-active',partial=scope+'offline-partial';
 let supported=false;try{supported=!!(window.isSecureContext&&navigator.serviceWorker&&window.caches&&window.crypto?.subtle)}catch{}
 const text=(zh,en)=>window.PhysicsLocale?.locale==='en'?en:zh;
 let job=null,active=null,state='idle',done=0,total=0,bytesDone=0,bytesTotal=0;
 let scheduled=false;
 function recorded(item){
  done++;bytesDone+=item.bytes;
  if(!scheduled){
   scheduled=true;
   requestAnimationFrame(()=>{scheduled=false;if(state==='downloading')paint()});
  }
 }
 async function hash(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function paint(){
  const box=document.querySelector('#offline-pack');
  if(!box)return;
  const labels={
   idle:text('提前保存全部 48 个实验、图库和范例，约 42 MB。请保持本页打开，完成后可在同一浏览器断网演示。','Save all 48 experiments, images and examples (about 42 MB). Keep this page open. Use the same browser offline.'),
   starting:text('正在检查浏览器和可用资源…','Checking browser and files…'),
   downloading:text('正在保存并校验','Saving and verifying')+' · '+Math.floor(100*bytesDone/bytesTotal)+'%　'+(bytesDone/1e6).toFixed(1)+' / '+(bytesTotal/1e6).toFixed(1)+' MB',
   repair:text('本机离线包缺少部分文件。联网后只需补齐缺失内容。','Some files are missing. Reconnect to repair the local copy.'),
   update:text('已保存旧版，联网更新后可离线使用当前版本。','A previous copy is saved. Update online to use this version offline.'),
   paused:text('已暂停，继续时会复用已保存的文件。','Paused. Saved files will be reused.'),
   ready:text('已准备好。断网后请用这个浏览器打开原链接。清除网站数据后需重新准备。','Ready. Open the same link in this browser offline. Clearing site data removes saved files.'),
   error:text('未能完成。请检查网络和浏览器存储空间，再继续准备。','Check the connection and browser storage, then resume.'),
   changed:text('网站已更新，请联网刷新后重新准备。','The site has changed. Refresh online and prepare again.'),
   unavailable:text('当前浏览器不支持离线保存，可继续在线使用。','Offline storage is unavailable in this browser. Online experiments still work.')
  };
  box.querySelector('strong').textContent=text('离线演示','Offline presentation');
  box.querySelector('p').textContent=labels[state];
  const bar=box.querySelector('progress');bar.hidden=state!=='downloading';bar.max=bytesTotal||1;bar.value=bytesDone;
  bar.setAttribute('aria-label',text('离线准备进度','Offline preparation progress'));
  const button=box.querySelector('button');
  button.hidden=state==='unavailable'||state==='changed'||(state==='ready'&&!navigator.onLine);
  button.textContent=job?text('暂停','Pause'):state==='ready'?text('检查更新','Check for updates'):state==='idle'?text('准备离线演示','Prepare offline'):state==='repair'?text('修复离线包','Repair'):state==='update'?text('更新离线包','Update'):text('继续准备','Resume');
 }
 const abortError=()=>new DOMException('Stopped','AbortError');
 async function download(url,signal){
  const controller=new AbortController(),cancel=()=>controller.abort();
  if(signal.aborted)throw abortError();
  signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,45000);
  try{
   const response=await fetch(url,{signal:controller.signal,cache:'no-store',headers:{'X-Lab-Prepare':'1'}});
   if(!response.ok)throw Error('HTTP '+response.status);
   return {bytes:await response.arrayBuffer(),type:response.headers.get('content-type')};
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
 }
 async function save(store,item,signal,localOnly=false){
  // A previously verified file must still match the new manifest before reuse.
  const url=new URL(item.url,scope);
  if(!url.href.startsWith(scope))throw Error('Invalid file');
  for(let attempt=0;attempt<2;attempt++){
   if(signal.aborted)throw abortError();
   try{
    let hit,inPlace=false;
    if(!attempt){
     hit=await store.match(url);inPlace=!!hit;
     if(!hit&&active&&active.name!==store.packName){
      // Reuse an earlier URL only after the content hash matches this release.
      hit=await caches.match(url,{cacheName:active.name,ignoreSearch:true});
     }
     if(!hit&&url.pathname.endsWith('.glb.p2'))hit=await caches.match(url,{cacheName:'physics-models-p1'});
    }
    if(!hit&&localOnly)return false;
    const {bytes,type}=hit?{bytes:await hit.arrayBuffer(),type:hit.headers.get('content-type')}:await download(url,signal);
    if(bytes.byteLength!==item.bytes||await hash(bytes)!==item.sha)throw Error('Invalid content');
    if(signal.aborted)throw abortError();
    if(!inPlace)await store.put(url,new Response(bytes,{headers:{'Content-Type':type||'application/octet-stream','X-Lab-Verified':'1'}}));
    return true;
   }catch(error){
    if(signal.aborted||attempt||error.name==='QuotaExceededError')throw error;
    if(localOnly)return false;
   }
  }
 }
 async function pictures(store,pack,signal){
  const missing=new Set();
  for(const item of pack.items){
   if(await save(store,item,signal,true))recorded(item);
   else missing.add(item);
  }
  if(!missing.size)return;
  // Sparse repair uses individual URLs. Never redownload an entire pack for a single missing image.
  if(missing.size===pack.items.length){
   let body;
   try{body=(await download(new URL(pack.url,scope),signal)).bytes}
   catch(e){if(signal.aborted)throw e}
   if(body){
    let offset=0;
    for(const item of pack.items){
     if(signal.aborted)throw abortError();
     const bytes=body.slice(offset,offset+item.bytes);offset+=item.bytes;
     if(bytes.byteLength!==item.bytes||await hash(bytes)!==item.sha)continue;
     const type=item.url.endsWith('.webp')?'image/webp':'image/jpeg';
     await store.put(new URL(item.url,scope),new Response(bytes,{headers:{'Content-Type':type,'X-Lab-Verified':'1'}}));
     missing.delete(item);recorded(item);
    }
   }
  }
  for(const item of missing){await save(store,item,signal);recorded(item)}
 }
 function tasks(plan){
  const remaining=new Map(plan.items.map(item=>[item.url,item]));
  const packs=(plan.packs||[]).map(pack=>{
   if(!/^assets\/offline\/gallery-\d+\.bin\?v=[0-9a-f]+$/.test(pack.url))throw Error('Invalid group');
   const items=pack.files.map(file=>{
    const item=remaining.get(file);
    if(!item||!/^assets\/(precision-previews|exhibit-gallery)\/[a-z0-9-]+\.(jpg|webp)$/.test(file))throw Error('Invalid image');
    remaining.delete(file);return item;
   });
   return {url:pack.url,items};
  });
  return [...remaining.values(),...packs];
 }
 async function prepare(){
  if(job){job.abort();return}
  const ticket=new AbortController(),signal=ticket.signal;
  job=ticket;state='starting';paint();
  try{
   const {bytes}=await download(scope+'offline-files.json',signal);
   const plan=JSON.parse(new TextDecoder().decode(bytes));
   const script=document.querySelector('script[src^="exhibit.js"]');
   if(plan.revision!==window.PhysicsGraphicsRevision||!plan.items.some(f=>new URL(f.url,scope).href===script.src)){
    state='changed';return;
   }
   await navigator.serviceWorker.register(scope+'offline-worker.js',{scope,updateViaCache:'none'});
   let timeout;
   const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Worker unavailable')),20000)})]).finally(()=>clearTimeout(timeout));
   if(registration.scope!==scope||signal.aborted)throw abortError();
   const name='lab-offline:'+scope+plan.id,store=await caches.open(name);
   store.packName=name;
   const metadata=await caches.open(meta);
   const saved=await metadata.match(pointer);
   active=saved?await saved.json():null;
   await metadata.put(partial,new Response(JSON.stringify({name,script:script.src})));
   const queue=tasks(plan);
   done=bytesDone=0;total=plan.items.length;
   bytesTotal=plan.items.reduce((sum,item)=>sum+item.bytes,0);
   state='downloading';paint();
   let cursor=0;
   async function lane(){
    while(cursor<queue.length&&!signal.aborted){
     const item=queue[cursor++];
     if(item.items){await pictures(store,item,signal);continue}
     await save(store,item,signal);
     recorded(item);
    }
   }
   const lanes=Array.from({length:4},lane);
   try{await Promise.all(lanes)}catch(e){const stopped=signal.aborted;ticket.abort();await Promise.allSettled(lanes);state=stopped?'paused':'error';return}
   if(signal.aborted)throw abortError();
   if(done!==total||bytesDone!==bytesTotal)throw Error("Incomplete pack");
   const next={name,id:plan.id,revision:plan.revision,total,script:script.src};
   await metadata.put(pointer,new Response(JSON.stringify(next)));
   await metadata.delete(partial).catch(()=>{});
   navigator.serviceWorker.controller?.postMessage({type:'pack-ready'});
   const old=active;active=next;state='ready';
   if(old&&old.name!==name&&old.name.startsWith('lab-offline:'+scope))await caches.delete(old.name).catch(()=>{});
  }catch{state=signal.aborted?'paused':'error'}
  finally{job=null;paint()}
 }
 window.mountOffline=async()=>{
  const box=document.querySelector('#offline-pack');
  if(!box)return;
  box.querySelector('button').onclick=prepare;
  if(!supported){state='unavailable';paint();return}
  paint();
  if(job||state==='error'||state==='changed')return;
  try{
   const script=document.querySelector('script[src^="exhibit.js"]').src;
   const [saved,interrupted]=await Promise.all([pointer,partial].map(key=>caches.match(key,{cacheName:meta})));
   const existing=saved?await saved.json():null;
   const pending=interrupted?await interrupted.json():null;
   let next='idle';
   if(pending?.script===script&&await caches.has(pending.name))next='paused';
   else if(existing){
    if(existing.script!==script||existing.revision!==window.PhysicsGraphicsRevision)next='update';
    else next=await caches.has(existing.name)&&(await (await caches.open(existing.name)).keys()).length===existing.total?'ready':'repair';
   }
   if(!job&&box.isConnected){active=existing;state=next}
  }catch{if(!job)state='unavailable'}
  paint();
 };
 document.addEventListener('physics-studio:language',paint);
 window.addEventListener('online',paint);window.addEventListener('offline',paint);
})();

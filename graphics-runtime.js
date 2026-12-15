/* One active graphics engine; the numerical experiment remains independent. */
(()=>{'use strict';
const profile=window.PhysicsCompatibility,engines=window.PhysicsRendererEngines||(window.PhysicsRendererEngines={});
let engine=null,loading=null,chosen='',failed=false,latest=null,noticeState='',lastHost=null;
const errors=[],t=s=>window.PhysicsLocale?.t(s)??s;
const pendingScripts=new Set();
function current(){return window.PhysicsStudio?.state;}
function isCurrent(){const s=current();return s?.page==='model'&&s.model?.id===latest?.[0]?.id;}
let warm;
let initialUrls=/*asset-urls*/{};
function beginSelection(){
 if(window.PhysicsStudio||document.hidden||!initialUrls)return;
 const id=location.hash.match(/^#model\/([a-z0-9-]+)(?:\/preset\/[0-2])?$/)?.[1];
 if(!id||!Object.prototype.hasOwnProperty.call(initialUrls,id)){cancelWarm();return}
 if(profile.mode==='pending')profile.classify();
 if(profile.mode==='2d'){failed=true;return;}
 if(!programHint){
  programHint=document.createElement('link');programHint.rel='preload';programHint.as='script';
  programHint.href=(profile.mode==='187'?'sculpture.js':'sculpture-legacy.js')+'?v='+window.PhysicsGraphicsRevision;
  document.head.append(programHint);
 }
 warmModel(id,true);
}
profile.finishEntry=()=>{
 initialUrls=null;
 window.removeEventListener('hashchange',beginSelection);
};
// Exact, content-addressed compressed files only. Storage denial is harmless.
const storeName='physics-models-p1';
// Reuse verified v41-v47 downloads without re-fetching during the upgrade.
profile.legacyResponses=new WeakMap();
profile.streams=/*stream-files*/{};
profile.streamResponse=new WeakMap();
profile.fetchPacked=async(url,signal)=>{
 let cached;
 try{
  const store=await caches.open(storeName);
  cached=await store.match(url);
  if(!cached){
   for(const format of ['p2','p1']){
    cached=await store.match(url.replace('.glb.p3','.glb.'+format));
    if(cached){profile.legacyResponses.set(cached,format);break}
   }

  }
 }catch{}
 if(signal.aborted)throw new DOMException('Canceled','AbortError');
 if(cached)return cached;
 const id=new URL(url,document.baseURI).pathname.split('/').pop().split('.')[0];
 const spec=profile.streams[id];
 if(spec&&navigator.onLine!==false&&!navigator.serviceWorker?.controller&&globalThis.crypto?.subtle&&window.ReadableStream){
  const path=new URL(url,document.baseURI);
  path.pathname=path.pathname.replace(/\.p3$/,'.p4');path.search='?v='+spec.digest;
  let response;
  try{response=await caches.match(path.href,{cacheName:storeName})}catch{}
  const fromCache=!!response;
  response=response||await fetch(path.href,{signal});
  profile.streamResponse.set(response,{...spec,url:path.href,fromCache});
  return response;
 }
 return fetch(url,{signal});
};
profile.keepPacked=async(url,bytes)=>{
 try{
  const cache=await caches.open(storeName);
  if(bytes){
   if(!await cache.match(url))await cache.put(url,new Response(bytes));
   const keys=await cache.keys();
   for(const key of keys.slice(0,Math.max(0,keys.length-48)))await cache.delete(key);
   }else{
   await cache.delete(url);
   await cache.delete(url.replace('.glb.p3','.glb.p2'));
   await cache.delete(url.replace('.glb.p3','.glb.p1'));
  }
 }catch{}
};
function cancelWarm(){
 if(!warm)return;
 clearTimeout(warm.timer);warm.control.abort();warm=null;
}
function warmModel(id=current()?.model?.id,intent=false){
 const info=window.PrecisionManifest?.[id]||(initialUrls?.[id]?{url:initialUrls[id]}:null);
 if(!info||window.PrecisionAssets?.[id]||document.hidden||(!intent&&current().sceneView!=='3d'))return;
 if(warm?.id===id&&!warm.control.signal.aborted)return;
 cancelWarm();
 const control=new AbortController(),timer=setTimeout(()=>{control.abort();if(warm?.control===control)warm=null;},60000);
 const promise=profile.fetchPacked(info.url.replace('.glb','.glb.p3'),control.signal).catch(()=>null);
 warm={id,control,timer,promise};
}
// Prepare one selected file, without activating WebGL or changing the route.
let intentTimer,intentTarget,programHint;
const preparedPages=new WeakSet();
function stopIntent(){clearTimeout(intentTimer);intentTarget=null;}
function prepare(event){
 const target=event.target.closest?.('[data-open],a[href^="#model/"]');
 if(!target||target.dataset.returnFocus||!target.closest("#app")||target===intentTarget||loading||failed||current()?.page==='model')return;
 const net=navigator.connection;
 if(document.hidden||!matchMedia('(hover:hover) and (pointer:fine)').matches||
    net?.saveData||/2g|3g/.test(net?.effectiveType)||net?.downlink<2||event.pointerType==='touch')return;
 const id=target.dataset.open||target.hash?.split('/')[1];
 if(!window.PrecisionManifest?.[id]||!id)return;
 stopIntent();intentTarget=target;
 intentTimer=setTimeout(()=>{
  const page=document.querySelector('#app')?.firstElementChild;
  if(!page||preparedPages.has(page)||!target.isConnected||engine?.hasAsset(id)||loading||current()?.page==='model'||document.hidden)return;
  if(!(target.matches(':hover')||document.activeElement===target))return;
  preparedPages.add(page);warmModel(id,true);
  // A preload only downloads bytes. Capability probing and execution wait for selection.
  if(!engine&&!programHint&&window.WebGL2RenderingContext&&window.WeakRef&&window.FinalizationRegistry){
   programHint=document.createElement('link');
   programHint.rel='preload';programHint.as='script';programHint.fetchPriority='low';
   programHint.href='sculpture.js?v='+window.PhysicsGraphicsRevision;
   document.head.append(programHint);
  }
 },260);
}
for(const name of ['pointerover','focusin'])document.addEventListener(name,prepare);
for(const name of ['pointerout','focusout'])document.addEventListener(name,e=>{
 if(intentTarget?.contains(e.target)&&!intentTarget.contains(e.relatedTarget))stopIntent();
});
document.addEventListener('visibilitychange',stopIntent);
profile.takeWarm=id=>{
 if(warm?.id!==id){cancelWarm();return null}
 const task=warm;warm=null;clearTimeout(task.timer);return task;
};
function applyView(mode){if(mode==='2d')cancelWarm();const h=document.querySelector('#sculpture-host'),c=document.querySelector('#scene');if(h)h.hidden=mode==='2d';if(c)c.style.visibility=mode==='2d'?'visible':'hidden';if(mode==='2d')engine?.cancelPendingAssets?.(null);engine?.setView(mode);}
function twoD(){queueMicrotask(()=>{if(current()?.page==='model')document.querySelector('button[data-scene-view="2d"]')?.click();});}
function notice(state,force=false){
 const panel=document.querySelector('.scene-panel');if(!panel)return;
 let box=panel.querySelector('.graphics-notice');
 if(state&&state===noticeState&&box&&!force)return;
 noticeState=state;
 if(!state){box?.remove();return;}
 if(!box){box=document.createElement('aside');box.className='graphics-notice';box.dataset.languageIgnore='';box.setAttribute('role','status');panel.querySelector('.spatial-toolbar')?.after(box);}
 const message=state==='lost'?'三维显示暂时中断，正在恢复。你可以继续二维分析。':state==='asset'?'器件资源未能完整载入，可以重试或继续二维分析。':'此设备暂不能打开交互三维，已为你显示可操作的二维分析。';
 box.replaceChildren();const p=document.createElement('p');p.textContent=t(message);const actions=document.createElement('div');
 const retry=document.createElement('button');retry.type='button';retry.textContent=t('重新尝试三维');retry.onclick=()=>{failed=false;if(engine)engine.retry?.();else loading=null;chosen='';profile.mode='pending';document.querySelector('button[data-scene-view="3d"]')?.click();};
 const picture=document.createElement('a');picture.href='48-model-review.html';picture.textContent=t('查看器件图库');
 const analysis=document.createElement('button');analysis.type='button';analysis.textContent=t('继续二维分析');analysis.onclick=twoD;actions.append(analysis,retry,picture);box.append(p,actions);
}
function preview(show){
 const h=document.querySelector('#sculpture-host');if(!h)return;
 let box=h.querySelector('.graphics-preview');
 if(!show){box?.remove();return;}
 const key=current().model.id+'-p'+current().preset;
 if(box?.dataset.key===key)return;
 box?.remove();
 box=document.createElement('div');box.dataset.key=key;box.className='graphics-preview';box.dataset.languageIgnore='';const image=document.createElement('img'),s=current();image.src='assets/exhibit-gallery/'+s.model.id+'-p'+s.preset+'.webp?v=36';image.alt=t('器件结构预览');
 const text=document.createElement('p');text.textContent=t('正在载入交互三维，实验参数已准备好');const button=document.createElement('button');button.type='button';button.textContent=t('先看二维分析');button.onclick=twoD;box.append(image,text,button);h.append(box);
}
function fail(reason){cancelWarm();failed=true;profile.mode='2d';preview(false);notice(reason||'unavailable');twoD();}
function script(runtime,attempt){return new Promise((resolve,reject)=>{
 const el=document.createElement('script'),url=new URL(runtime==='187'?'sculpture.js':'sculpture-legacy.js',document.baseURI);url.searchParams.set('v',window.PhysicsGraphicsRevision||'39');if(attempt)url.searchParams.set('graphics-retry',String(attempt));el.src=url.href;el.async=true;
 pendingScripts.add(runtime);
 const timer=setTimeout(()=>{const error=new Error('Graphics resource timed out');error.pending=true;reject(error);},45000);
 el.onload=()=>{clearTimeout(timer);pendingScripts.delete(runtime);engines[runtime]?resolve(engines[runtime]):reject(new Error('Graphics program did not initialize'));};
 el.onerror=()=>{clearTimeout(timer);pendingScripts.delete(runtime);reject(new Error('Graphics resource unavailable'));};
 document.head.append(el);
});}
// Numerical results stay live during a drag. Commit geometry on release or a short rest.
let slider=null,waiting=false,quietTimer;
function commitRange(){
 clearTimeout(quietTimer);
 if(!waiting)return;
 waiting=false;
 document.querySelector('[data-adjusting]')?.removeAttribute('data-adjusting');
 const s=current();
 if(s?.page==='model'&&s.sceneView==='3d'&&!document.hidden&&engine)engine.render(s.model,s.params,s.time);
}
function release(){slider=null;commitRange()}
document.addEventListener('pointerdown',e=>{
 release();
 if(e.target.matches('input[type=range][data-museum-param],input[type=range][data-param]'))slider=e.target;
},true);
document.addEventListener('input',e=>{
 if(e.target!==slider||current()?.sceneView!=='3d'||!engine?.ready)return;
 waiting=true;
 const host=document.querySelector('#sculpture-host');
 if(host&&!host.hasAttribute('data-adjusting'))host.dataset.adjusting=window.PhysicsLocale?.locale==='en'?'Release to update the apparatus':'松开滑块更新装置';
 clearTimeout(quietTimer);quietTimer=setTimeout(commitRange,160);
},true);
for(const name of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(name,release,name!=='blur');
document.addEventListener('visibilitychange',release);
profile.adjusting=()=>waiting;
function ensure(){
 if(engine||loading||failed)return;
 chosen=warm?.id===current()?.model?.id&&['187','162'].includes(profile.mode)?profile.mode:profile.classify();if(chosen==='2d'){fail();return;}
 if(engines[chosen]){engine=engines[chosen];return;}
 // A delayed or partially executed script must never run for a second time.
 if(pendingScripts.has(chosen)||window.PhysicsRendererExecution?.[chosen]){fail();return;}
 preview(true);warmModel();
 loading=(async()=>{for(let attempt=0;attempt<2;attempt++){
  try{engine=await script(chosen,attempt);failed=false;profile.mode=chosen;if(isCurrent()&&current().sceneView==='3d'&&!document.hidden)engine.render(...latest);return;}
  catch(error){if(error.pending||window.PhysicsRendererExecution?.[chosen]||attempt===1){errors.push({stage:'graphics-loading',runtime:chosen,message:error.message});fail();return;}}
 }})().finally(()=>{loading=null;});
}
const bridge={
 render(...args){latest=args;if(document.hidden)return;if(waiting&&slider?.isConnected)return;if(waiting)release();const h=document.querySelector('#sculpture-host');if(lastHost!==h){lastHost=h;if(noticeState)notice(noticeState);}
  if(warm&&warm.id!==args[0].id)cancelWarm();if(!engine){ensure();return;}engine.render(...args);
  if(!engine.available){fail();return;}
  if(h?.dataset.error){preview(false);notice('asset');return;}
  if(!engine.ready&&engine.contextState!=='lost'&&h?.querySelector('.precision-load-state[data-state="loading"]:not([hidden])'))preview(true);
  if(engine.ready){if(noticeState)notice('');if(h?.querySelector('.graphics-preview'))preview(false);}
 },
 setView(mode){applyView(mode);if(failed)notice('unavailable');if(mode==='3d'){if(failed)twoD();else ensure();}},
 get runtimeId(){return engine?.runtimeId||'pending'},get available(){return failed?false:engine?engine.available:true},get ready(){return !waiting&&!!engine?.ready},get active(){return engine?.active||''},get mechanismCount(){return Object.keys(window.PrecisionManifest||{}).length},get errors(){return errors.concat(engine?.errors||[])},
 get contextState(){return engine?.contextState||'loading'},get lightingState(){return engine?.lightingState||{ready:false}},get frameStats(){return engine?.frameStats||{}},get cameraState(){return engine?.cameraState||{}},get surfaceStats(){return engine?.surfaceStats||{}},get partInspection(){return engine?.partInspection||null},get inspectionTarget(){return engine?.inspectionTarget||null},get sceneTypes(){return Object.fromEntries(Object.entries(window.PrecisionManifest||{}).map(([id,v])=>[id,v.title]))},
 capture(){if(!bridge.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.capture()},preview(){if(!bridge.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.preview()},
};
for(const name of ['reset','detail','photograph','toggleLabels','refreshLanguage','inspectPart','retry','cancelPendingAssets'])bridge[name]=(...args)=>engine?.[name]?.(...args);
window.PhysicsSculpture=bridge;
window.addEventListener('hashchange',beginSelection);
beginSelection();
document.addEventListener('physics-studio:graphics',event=>{if(event.detail.runtimeId!==bridge.runtimeId)return;if(event.detail.state==='lost'){preview(false);notice('lost');}});
document.addEventListener('physics-studio:language',()=>{if(noticeState)notice(noticeState,true);});
function suspend(){stopIntent();if(!current()&&!document.hidden&&initialUrls)return;if(document.hidden||current()?.page!=='model'||current()?.model?.id!==warm?.id)cancelWarm();if(!current()||current().page!=='model'||document.hidden)engine?.cancelPendingAssets?.(null);}
window.addEventListener('hashchange',()=>setTimeout(suspend,0));document.addEventListener('visibilitychange',suspend);window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',event=>{if(event.persisted&&engine){engine.refreshLanguage();}});
})();

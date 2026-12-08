/* One active graphics engine; the numerical experiment remains independent. */
(()=>{'use strict';
const profile=window.PhysicsCompatibility,engines=window.PhysicsRendererEngines||(window.PhysicsRendererEngines={});
let engine=null,loading=null,chosen='',failed=false,latest=null,noticeState='',lastHost=null;
const errors=[],t=s=>window.PhysicsLocale?.t(s)??s;
const pendingScripts=new Set();
function current(){return window.PhysicsStudio?.state;}
function isCurrent(){const s=current();return s?.page==='model'&&s.model?.id===latest?.[0]?.id;}
function applyView(mode){const h=document.querySelector('#sculpture-host'),c=document.querySelector('#scene');if(h)h.hidden=mode==='2d';if(c)c.style.visibility=mode==='2d'?'visible':'hidden';if(mode==='2d')engine?.cancelPendingAssets?.(null);engine?.setView(mode);}
function twoD(){queueMicrotask(()=>{if(current()?.page==='model')document.querySelector('[data-scene-view="2d"]')?.click();});}
function notice(state,force=false){
 const panel=document.querySelector('.scene-panel');if(!panel)return;
 let box=panel.querySelector('.graphics-notice');
 if(state&&state===noticeState&&box&&!force)return;
 noticeState=state;
 if(!state){box?.remove();return;}
 if(!box){box=document.createElement('aside');box.className='graphics-notice';box.dataset.languageIgnore='';box.setAttribute('role','status');panel.querySelector('.spatial-toolbar')?.after(box);}
 const message=state==='lost'?'三维显示暂时中断，正在恢复。你可以继续二维分析。':state==='asset'?'器件资源未能完整载入，可以重试或继续二维分析。':'此设备暂不能打开交互三维，已为你显示可操作的二维分析。';
 box.replaceChildren();const p=document.createElement('p');p.textContent=t(message);const actions=document.createElement('div');
 const retry=document.createElement('button');retry.type='button';retry.textContent=t('重新尝试三维');retry.onclick=()=>{failed=false;if(engine)engine.retry?.();else loading=null;chosen='';profile.mode='pending';document.querySelector('[data-scene-view="3d"]')?.click();};
 const picture=document.createElement('a');picture.href='48-model-review.html';picture.textContent=t('查看器件图库');
 const analysis=document.createElement('button');analysis.type='button';analysis.textContent=t('继续二维分析');analysis.onclick=twoD;actions.append(analysis,retry,picture);box.append(p,actions);
}
function preview(show){
 const h=document.querySelector('#sculpture-host');if(!h)return;
 let box=h.querySelector('.graphics-preview');
 if(!show){box?.remove();return;}
 if(box)return;
 box=document.createElement('div');box.className='graphics-preview';box.dataset.languageIgnore='';const image=document.createElement('img'),s=current();image.src='assets/exhibit-gallery/'+s.model.id+'-p'+s.preset+'.webp';image.alt=t('器件结构预览');
 const text=document.createElement('p');text.textContent=t('正在载入交互三维，实验参数已准备好');const button=document.createElement('button');button.type='button';button.textContent=t('先看二维分析');button.onclick=twoD;box.append(image,text,button);h.append(box);
}
function fail(reason){failed=true;profile.mode='2d';preview(false);notice(reason||'unavailable');twoD();}
function script(runtime,attempt){return new Promise((resolve,reject)=>{
 const el=document.createElement('script'),url=new URL(runtime==='187'?'sculpture.js':'sculpture-legacy.js',document.baseURI);url.searchParams.set('v',window.PhysicsGraphicsRevision||'39');if(attempt)url.searchParams.set('graphics-retry',String(attempt));el.src=url.href;el.async=true;
 pendingScripts.add(runtime);
 const timer=setTimeout(()=>{const error=new Error('Graphics resource timed out');error.pending=true;reject(error);},45000);
 el.onload=()=>{clearTimeout(timer);pendingScripts.delete(runtime);engines[runtime]?resolve(engines[runtime]):reject(new Error('Graphics program did not initialize'));};
 el.onerror=()=>{clearTimeout(timer);pendingScripts.delete(runtime);reject(new Error('Graphics resource unavailable'));};
 document.head.append(el);
});}
function ensure(){
 if(engine||loading||failed)return;
 chosen=profile.classify();if(chosen==='2d'){fail();return;}
 if(engines[chosen]){engine=engines[chosen];return;}
 // A delayed or partially executed script must never run for a second time.
 if(pendingScripts.has(chosen)||window.PhysicsRendererExecution?.[chosen]){fail();return;}
 preview(true);
 loading=(async()=>{for(let attempt=0;attempt<2;attempt++){
  try{engine=await script(chosen,attempt);failed=false;profile.mode=chosen;preview(false);if(isCurrent()&&current().sceneView==='3d'&&!document.hidden)engine.render(...latest);return;}
  catch(error){if(error.pending||window.PhysicsRendererExecution?.[chosen]||attempt===1){errors.push({stage:'graphics-loading',runtime:chosen,message:error.message});fail();return;}}
 }})().finally(()=>{loading=null;});
}
const bridge={
 render(...args){latest=args;if(document.hidden)return;const h=document.querySelector('#sculpture-host');if(lastHost!==h){lastHost=h;if(noticeState)notice(noticeState);}
  if(!engine){ensure();return;}engine.render(...args);
  if(!engine.available){fail();return;}
  if(h?.dataset.error){notice('asset');return;}
  if(engine.ready){notice('');preview(false);}
 },
 setView(mode){applyView(mode);if(failed)notice('unavailable');if(mode==='3d'){if(failed)twoD();else ensure();}},
 get runtimeId(){return engine?.runtimeId||'pending'},get available(){return failed?false:engine?engine.available:true},get ready(){return !!engine?.ready},get active(){return engine?.active||''},get mechanismCount(){return Object.keys(window.PrecisionManifest||{}).length},get errors(){return errors.concat(engine?.errors||[])},
 get contextState(){return engine?.contextState||'loading'},get lightingState(){return engine?.lightingState||{ready:false}},get frameStats(){return engine?.frameStats||{}},get cameraState(){return engine?.cameraState||{}},get surfaceStats(){return engine?.surfaceStats||{}},get partInspection(){return engine?.partInspection||null},get inspectionTarget(){return engine?.inspectionTarget||null},get sceneTypes(){return Object.fromEntries(Object.entries(window.PrecisionManifest||{}).map(([id,v])=>[id,v.title]))},
 capture(){if(!engine?.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.capture()},preview(){if(!engine?.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.preview()},
};
for(const name of ['reset','detail','photograph','toggleLabels','refreshLanguage','inspectPart','retry','cancelPendingAssets'])bridge[name]=(...args)=>engine?.[name]?.(...args);
window.PhysicsSculpture=bridge;
document.addEventListener('physics-studio:graphics',event=>{if(event.detail.runtimeId!==bridge.runtimeId)return;if(event.detail.state==='lost')notice('lost');});
document.addEventListener('physics-studio:language',()=>{if(noticeState)notice(noticeState,true);});
function suspend(){if(!current()||current().page!=='model'||document.hidden)engine?.cancelPendingAssets?.(null);}
window.addEventListener('hashchange',()=>setTimeout(suspend,0));document.addEventListener('visibilitychange',suspend);window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',event=>{if(event.persisted&&engine){engine.refreshLanguage();}});
})();

/* Physics Studio — interface and project orchestration. Physics is in models/. */
(() => {
 'use strict';
 const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icons={home:'M3 10 12 3l9 7M5 9v11h5v-6h4v6h5V9',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',folder:'M3 6h7l2 3h9v11H3z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',upload:'M12 16V3m-4 4 4-4 4 4M4 14v6h16v-6',download:'M12 3v13m-4-4 4 4 4-4M4 16v5h16v-5',arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',play:'m8 4 12 8-12 8z',pause:'M8 5v14M16 5v14',reset:'M4 10a8 8 0 1 1 1 8M4 4v6h6',step:'m5 5 10 7-10 7zM19 5v14',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',save:'M4 3h14l3 3v15H3V3zM7 3v6h10V3M7 21v-8h10v8',compare:'M8 3v18M16 3v18M3 7h10M11 17h10',info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',menu:'M4 6h16M4 12h16M4 18h16',close:'m5 5 14 14M5 19 19 5',check:'m4 12 5 5L20 6',plus:'M12 4v16M4 12h16',chart:'M4 3v17h17M7 15l4-5 4 2 5-7',book:'M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-1-7-2-10 1zm0 0v16',spark:'m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',image:'M3 3h18v18H3zM3 16l6-7 5 6 3-4 4 5M16 7h.01',clock:'M12 7v5l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'};
 const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[n]||icons.spark}"/></svg>`;
 const chapters=['','质点运动学','牛顿运动定律','动量与能量守恒','刚体转动与流体','静电场','导体与电介质','恒定磁场','电磁感应与电磁场','振动','波动','光学','气体动理论','热力学基础','相对论','量子物理','原子核与粒子物理'];
 const models=window.PHYSICS_MODELS.sort((a,b)=>a.chapter-b.chapter);
 const palette=['#91e4ce','#89b7e2','#e7c18e','#d99bb8','#a2a0e0'];
 const state={page:'home',filter:'all',query:'',model:null,params:{},preset:0,time:0,running:true,speed:1,tab:'curves',comparison:null,scan:null,fit:null,result:null,note:'',name:'',lastFrame:0,lastCompute:0,presentation:false,presentationScroll:0};
 let chartData=null,toastTimer=0,renderId=0;
 let catalogReturn=null;
 let catalogLayout='cards';
 const fmt=(v,d=4)=>{if(typeof v!=='number')return String(v??'—');if(!Number.isFinite(v))return '超出范围';if(v===0)return '0';const a=Math.abs(v);return (a>=1e5||a<1e-3)?v.toExponential(Math.max(0,d-1)):Number(v.toPrecision(d)).toString()};
 const defaults=m=>Object.fromEntries(m.params.map(p=>[p.key,p.value]));
 function sanitize(m,values){const p=defaults(m);for(const def of m.params){const v=values?.[def.key];if(def.options){if(def.options.some(o=>String(o.value)===String(v)))p[def.key]=def.options.find(o=>String(o.value)===String(v)).value;}else if(v!==null&&v!==''&&Number.isFinite(Number(v))){let n=Number(v);if(Number.isInteger(def.step)&&def.step>=1)n=def.min+Math.round((n-def.min)/def.step)*def.step;p[def.key]=Math.min(def.max,Math.max(def.min,n));}}return p;}
 function notify(message){$('#toast').textContent=message;$('#toast').classList.add('toast');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('toast'),3200);}
 function download(name,content,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function canvasSize(canvas){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(r.width<1||r.height<1)return null;const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);return{ctx,w:r.width,h:r.height};}
 let lastPlot;
 function drawVisiblePlot(){
  const canvas=$('#scene');
  if(!canvas)return;
  const key=[state.model.id,state.time,JSON.stringify(state.params),canvas.clientWidth,canvas.clientHeight,window.devicePixelRatio,document.documentElement.lang].join('|');
  if(lastPlot?.canvas===canvas&&lastPlot.key===key)return;
  drawModel(canvas,state.model,state.params,state.time);
  lastPlot={canvas,key};
 }
 function drawModel(canvas,m,p,t){if(!canvas||!m)return;const c=canvasSize(canvas);if(!c)return;const {ctx,w,h}=c;ctx.clearRect(0,0,w,h);ctx.fillStyle='#10171b';ctx.fillRect(0,0,w,h);ctx.save();try{const notes=m.draw(ctx,w,h,p,t);window.PhysicsSceneAnnotations?.update(canvas,notes);}catch(e){ctx.restore();ctx.fillStyle='#ddb6a0';ctx.font='12px Segoe UI';ctx.fillText('场景绘制异常，请调整参数或重置',18,35);console.error(m.id,e);return;}ctx.restore();}
 function hydrateIcons(root=document){$$('[data-icon]',root).forEach(e=>e.innerHTML=ico(e.dataset.icon));}
 function updateNavigation(){ $$('.nav-button').forEach(e=>e.classList.toggle('active',e.dataset.page===state.page));$$('[data-chapter]').forEach(e=>e.classList.toggle('active',state.page==='library'&&Number(state.filter)===Number(e.dataset.chapter)));$('#crumb').textContent=state.page==='home'?'探索':state.page==='library'?'模型库':state.page==='projects'?'项目':state.model?.title||'实验';$('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');$('#sidebar').inert=getComputedStyle($('#sidebar')).transform!=='none'&&!$('#sidebar').classList.contains('open'); }
 function go(page,filter='all'){if(page==='home'||page==='projects')catalogReturn=null;state.page=page;state.filter=filter;state.presentation=false;document.body.classList.remove('presentation');const before=renderId;location.hash=page==='library'&&filter!=='all'?`library/${filter}`:page;if(renderId===before)render();}
 function openModel(id,preset=0,project=null,writeHash=true){const m=models.find(x=>x.id===id);if(!m){notify('未找到这个模型');return;}if(state.page==='library')catalogReturn={filter:state.filter,query:state.query,scroll:window.scrollY,id,
    page:document.querySelector('.collection-page'),layout:catalogLayout,locale:document.documentElement.lang};
 state.model=m;state.preset=Math.min(Math.max(preset,0),m.presets.length-1);state.params=sanitize(m,project?.params||m.presets[state.preset].values);const savedTime=Number.isFinite(project?.time)&&project.time>=0?project.time:0;mechanismEndTime=window.PhysicsMechanisms?.horizon(m,state.params)??Infinity;state.time=Math.min(savedTime,mechanismEndTime);state.running=!window.PhysicsCompatibility?.reducedMotion&&state.time<mechanismEndTime;const timeClamped=Number.isFinite(project?.time)&&project.time>state.time;state.speed=1;state.tab='curves';state.comparison=null;state.scan=null;state.fit=null;state.name=project?.name||m.title;state.note=project?.note||'';state.page='model';state.lastCompute=0;const target=state.preset ? `model/${id}/preset/${state.preset}` : `model/${id}`;
 if(writeHash&&location.hash.slice(1)!==target)location.hash=target;
 render();if(timeClamped)notify('项目已载入，时间已定位到演示区间末帧');}
 function render(){previewWatcher?.disconnect();previewWatcher=null;renderId++;lastPlot=null;
  if(state.page!=='model'){delete document.body.dataset.sceneView;delete document.body.dataset.coordinateModel;state.presentation=false;document.body.classList.remove('presentation','precision-params-open');}
  document.body.dataset.page=state.page;updateNavigation();if(state.page==='home')renderHome();else if(state.page==='library')renderLibrary();else if(state.page==='projects')renderProjects();else renderStudio();hydrateIcons($('#app'));requestAnimationFrame(drawPreviews);window.scrollTo({top:0,behavior:'instant'});}
 let previewWatcher=null;
 function observePreviews(root){
  const images=root.querySelectorAll('img[data-preview-src]');
  function start(img){
   img.src=img.dataset.previewSrc;
   delete img.dataset.previewSrc;
  }
  if(!window.IntersectionObserver){images.forEach(start);return;}
  if(!previewWatcher)previewWatcher=new IntersectionObserver((entries,observer)=>{
   for(const {target,isIntersecting} of entries){
    if(!isIntersecting||!target.isConnected||!target.dataset.previewSrc)continue;
    observer.unobserve(target);start(target);
   }
  },{rootMargin:'320px 0px'});
  images.forEach(img=>previewWatcher.observe(img));
 }
 function card(m,index=0){return `<button class="model-card" data-open="${esc(m.id)}"><div class="card-preview">${window.PhysicsPreviews?.[m.id]?`<img class="spatial-preview" decoding="async" ${index<3?'src':'data-preview-src'}="${window.PhysicsPreviews[m.id]}" alt="" loading="${index<3?'eager':'lazy'}">`:`<canvas data-preview="${esc(m.id)}" aria-hidden="true"></canvas>`}<span class="card-badge">${m.chapter<9?'VOL. I':'VOL. II'} / ${String(m.chapter).padStart(2,'0')}</span><span class="card-play">${ico('play')}</span></div><div class="card-info"><h3>${esc(m.title)}${ico('arrow')}</h3><p>${esc(m.description)}</p><div class="card-meta"><span>${esc(chapters[m.chapter])}</span><b>${m.presets.length} 个上手范例</b></div></div></button>`;}
 function chapterTile(ch){const count=models.filter(m=>m.chapter===ch).length;return `<button class="chapter-tile" data-chapter="${ch}"><strong>${String(ch).padStart(2,'0')}</strong><span><b>${esc(chapters[ch])}</b><small>${count} 个交互模型 · ${count*3} 个范例</small></span>${ico('arrow')}</button>`;}
 function featured(){const ids=['venturi-flow','standing-wave','nuclear-binding'];return ids.map(id=>models.find(m=>m.id===id)).filter(Boolean).concat(models.slice(0,3)).filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i).slice(0,3);}
 function pressLinks(){
  if(document.documentElement.hasAttribute('data-standalone'))return '';
  return `<div class="press-links"><a href="48-model-review.html">器件近景图库 ${ico('arrow')}</a><a href="experiment-examples.html">范例对照 ${ico('arrow')}</a><button type="button" data-offline-open>${ico('download')}离线演示</button></div>`;
 }
 const featuredStudies=[
  {id:'rotating-coil',name:'交流发电机',material:'assets/precision-previews/rotating-coil.jpg?v=9e824adc9fffff',prompt:'转动线圈，观察磁通量与感应电动势的相位关系。'},
  {id:'particle-conservation',name:'分层粒子探测器',material:'assets/press-detector.webp?v=39ad076eee9749',prompt:'沿探测器中的粒子轨迹，检验碰撞前后的守恒关系。'},
  {id:'thin-film',name:'薄膜与牛顿环',material:'assets/press-rings.webp?v=d7ee10054767a3',prompt:'调节空气隙，观察明暗环的位置与间距。'},
  {id:'oscillator-energy',name:'弹簧振子',material:'assets/press-spring.webp?v=039db1d40f7bc5',prompt:'追踪一个振动周期内动能与势能的转化。'}
 ];
 function showFeatured(index){
  const study=featuredStudies[index],model=models.find(m=>m.id===study.id);
  $('#featured-study').innerHTML=`<button class="specimen-photo" data-open="${study.id}" aria-label="打开${esc(study.name)}"><img src="${study.material}" alt="${esc(study.name)}的三维器件近景"><span>${ico('expand')} 查看三维模型</span></button>
   <div class="specimen-copy"><p class="edition">第 ${model.chapter} 章 · ${esc(chapters[model.chapter])}</p><h3>${esc(study.name)}</h3><p>${esc(study.prompt)}</p><div class="specimen-examples">${model.presets.map((example,k)=>`<a href="#model/${model.id}/preset/${k}"><small>${String(k+1).padStart(2,'0')}</small>${esc(example.name)}${ico('arrow')}</a>`).join('')}</div></div>`;
  $$('[data-feature]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.feature)===index)));
  hydrateIcons($('#featured-study'));
 }
 function mountOrbit(){
  const root=$('#orbit-demo'),m=models.find(x=>x.id==='magnetic-orbit');
  const reference=m.presets[0].values;
  let selection=1,paused=!!window.PhysicsCompatibility?.reducedMotion;
  const lang=(zh,en)=>window.PhysicsLocale?.locale==='en'?en:zh;
  function paint(){
   root.innerHTML=`<div class="orbit-copy"><div class="orbit-kicker">${lang('电子　 /　匀强磁场','ELECTRON　 /　 UNIFORM FIELD')}</div>
    <h2 id="orbit-question">${lang('回旋半径与周期','Orbit radius and period')}</h2>
    <div class="orbit-options" role="group" aria-label="${lang('选择实验条件','Experiment conditions')}">${[lang('初始条件','Reference'),lang('速率加倍','Double speed'),lang('磁场加倍','Double field')].map((label,i)=>`<button data-case="${i}">${label}</button>`).join('')}</div>
    <div aria-live="polite" aria-atomic="true" id="orbit-result"></div>
    <div class="orbit-law"><span>r = mv / (|q|B)</span><span>T = 2πm / (|q|B)</span></div></div>
    <div class="orbit-plate"><div class="orbit-top"><span>${lang('电子轨道　·　磁场垂直向外','Electron orbit · B out of page')}</span><button id="orbit-pause"></button></div>
     <svg viewBox="0 0 460 275" role="img" aria-label="${lang('电子从同一点向右射入，虚线为初始轨道','Electrons enter to the right from the same point. Dashed circle shows the reference orbit.')}">
     <defs><pattern id="mag-dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="3" stroke="#60857c" fill="none"/><circle cx="16" cy="16" r="1" fill="#89afa1"/></pattern></defs>
     <rect width="460" height="275" fill="url(#mag-dots)" opacity=".45"/>
     <path d="M40 250H420" stroke="#9eb6a8" opacity=".4"/><path d="M230 250h50l-6 -4m6 4-6 4" fill="none" stroke="#ebd4a2"/><text x="287" y="254" fill="#ebd4a2" font-style="italic">v</text>
     <g id="orbit-lines"></g></svg>
     <div class="orbit-key"><span>┄　${lang('初始轨道','Reference')}</span><span>${lang('同一比例 · 慢放示意','Same scale · slow motion')}</span></div></div>`;
   root.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{selection=+b.dataset.case;update()});
   $('#orbit-pause').onclick=()=>{paused=!paused;playState()};

   update();hydrateIcons(root);
  }
  function conditions(){return {...reference,speed:reference.speed*(selection===1?2:1),field:reference.field*(selection===2?2:1)}}
  function playState(){
   root.classList.toggle('orbit-paused',paused);
   $('#orbit-pause').textContent=paused?lang('播放','Play'):lang('暂停','Pause');
  }
  function update(){
   const p=conditions(),[r,t]=m.compute(p,0).metrics,[r0,t0]=m.compute(reference,0).metrics;
   root.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.case===selection)));
   const note=[lang('电子垂直射入匀强磁场。每次只改变一个条件，比较轨道半径和周期。','The electron enters perpendicular to a uniform field. Change one variable and compare the time per turn.'),lang('速率加倍，轨道周长也加倍。电子绕行一周所需的时间保持不变。','Twice the speed, twice the distance. One turn takes exactly the same time.'),lang('速率不变，磁场加倍。半径和周期都减半，电子在原来的一圈时间里绕了两圈。','At fixed speed, doubling the field halves both radius and period. Two turns now take the time of one.')][selection];
   $('#orbit-result').innerHTML=`<p class="orbit-settings">v = ${p.speed} × 10⁶ m/s　　 B = ${p.field} mT</p><div class="orbit-readings"><div>${lang('回旋半径','Radius')} <b>${r.value.toFixed(3)} <small>mm</small></b></div><div>${lang('回旋周期','Period')} <b>${t.value.toFixed(3)} <small>ns</small></b></div></div><p class="orbit-note">${note}</p>`;
   const radius=56*r.value/r0.value;
   const ring=(a,color,period,dashed)=>`<g transform="translate(230 ${250-a})"><circle r="${a}" fill="none" stroke="${color}" stroke-width="${dashed?1.5:2}" stroke-dasharray="${dashed?'5 5':'none'}"/><g class="orbit-run" style="animation-duration:${period}s"><circle cy="${a}" r="10" fill="${color}" opacity=".15"/><circle cy="${a}" r="4.5" fill="${color}"/></g></g>`;
   $('#orbit-lines').innerHTML=(selection?ring(56,'#e2c68a',6,true):'')+ring(radius,'#82efd2',6*t.value/t0.value,false);
   root.querySelector('.orbit-key span').style.visibility=selection?'visible':'hidden';
   playState();
  }
  root.refreshLocale=paint;paint();
 }
 document.addEventListener('physics-studio:language',()=>$('#orbit-demo')?.refreshLocale?.());
 function renderHome(){
  const volumes=[['上册','力学与电磁学',0,8],['下册','波动、热学与近代物理',8,16]];
  $('#app').innerHTML=`<div class="press-home publication-home">
   <section class="optical-cover" aria-labelledby="cover-title">
    <div class="optical-art" aria-hidden="true"></div>
    <div class="optical-title"><p class="edition">东南大学 · 物理实验数字展厅</p>
     <h1 id="cover-title">大学物理<br><em>交互实验室</em></h1>
     <p class="optical-intro">从力学到近代物理，探索器件、现象与定律。</p>
     <div class="cover-actions"><button data-page="library">浏览全部实验 ${ico('arrow')}</button><button data-open="magnetic-orbit">进入电子束实验 ${ico('arrow')}</button></div>
    </div>
    <div class="optical-caption">光学　／　三棱镜色散示意</div>
   </section>
   <div class="press-index"><dl><div><dd>48</dd><dt>交互实验</dt></div><div><dd>144</dd><dt>上手范例</dt></div><div><dd>16</dd><dt>教材章节</dt></div></dl>${pressLinks()}</div>

   <section class="press-section feature-section"><div class="press-heading"><h2>实验特写</h2><div class="feature-switch" role="group" aria-label="选择特写实验">${featuredStudies.map((v,i)=>`<button data-feature="${i}" aria-pressed="${i===0}">${esc(v.name)}</button>`).join('')}</div></div><div id="featured-study" class="specimen-panel"></div></section>
   <section class="press-section"><div class="press-heading"><h2>按章节探索</h2></div><div class="volume-grid">${volumes.map(([book,title,start,end])=>`<div class="volume-panel"><div class="volume-heading"><span>${book}</span><h3>${title}</h3></div><div class="volume-chapters">${chapters.slice(1+start,1+end).map((ch,i)=>`<button data-chapter="${start+i+1}"><small>${String(start+i+1).padStart(2,'0')}</small>${esc(ch)}</button>`).join('')}</div></div>`).join('')}</div></section>
  </div>`;
  $$('[data-feature]').forEach(b=>b.onclick=()=>showFeatured(Number(b.dataset.feature)));
  showFeatured(0);

 }
 function renderLibrary(){
  const saved=catalogReturn;catalogReturn=null;
  if(saved?.page&&saved.filter===state.filter&&saved.query===state.query&&saved.layout===catalogLayout&&saved.locale===document.documentElement.lang){
   $('#app').replaceChildren(saved.page);
   observePreviews(saved.page);
   return;
  }
  const titles={all:'物理实验展廊', upper:'上册 · 力学与电磁学', lower:'下册 · 波、热与近代物理'};
  const heading=titles[state.filter]||chapters[Number(state.filter)];
  const volumes=[['all','全部'],['upper','上册'],['lower','下册']];
  const featuredModel=state.filter==='all'?models.find(m=>m.id==='rotating-coil'):matchedModels('',state.filter)[0]?.model;
  const feature=featuredModel&&window.PhysicsPreviews?.[featuredModel.id]
   ?`<button class="catalog-feature" data-open="${esc(featuredModel.id)}" aria-label="打开${esc(featuredModel.title)}">
      <img src="${esc(window.PhysicsPreviews[featuredModel.id])}" alt="" fetchpriority="high">
      <span>${esc(featuredModel.title)} ${ico('arrow')}</span></button>`:'';

  $('#app').innerHTML=`<section class="page collection-page">
    <header class="collection-head"><div><p class="edition">《物理学》第七版 · 实验目录</p><h1>${esc(heading)}</h1>${pressLinks()}</div>${feature}</header>
    <div class="catalog-controls">
     <div class="library-search">${ico('search')}<input type="search" id="library-query" aria-label="搜索模型或范例" placeholder="搜索实验、范例或物理概念" value="${esc(state.query)}"></div>
     <div class="filter-row" role="group" aria-label="册别">${volumes.map(([key,title])=>`<button class="filter ${state.filter===key?'active':''}" aria-pressed="${state.filter===key}" data-filter="${key}">${title}</button>`).join('')}</div>
     <label class="chapter-select">章节<select id="choose-chapter"><option value="">选择章节</option>${chapters.slice(1).map((ch,i)=>`<option value="${i+1}" ${state.filter===i+1?'selected':''}>${i+1} · ${esc(ch)}</option>`).join('')}</select></label>
    </div>
    <div class="catalog-display"><div class="result-count" id="result-count" role="status" aria-live="polite"></div>
     <div class="catalog-layout" role="group" aria-label="目录显示方式"><button data-catalog-layout="cards">器件图览</button><button data-catalog-layout="examples">范例清单</button></div>
    </div><div class="cards library-cards" id="library-cards"></div>
   </section>`;
  $('#choose-chapter').onchange=e=>go('library',e.target.value?Number(e.target.value):'all');
  $('#library-query').oninput=e=>{state.query=e.target.value;updateLibraryCards();};
  $$('[data-catalog-layout]').forEach(button=>button.onclick=()=>{catalogLayout=button.dataset.catalogLayout;updateLibraryCards();});
  updateLibraryCards();
 }
 const searchText=text=>String(text??'').normalize('NFKC').toLowerCase().trim();
 const indexedModels=new Map();
 function matchedModels(query,filter='all'){
  const terms=searchText(query).split(/\s+/).filter(Boolean);
  return models.flatMap(model=>{
   const inVolume=filter==='upper'&&model.chapter<=8||filter==='lower'&&model.chapter>=9;
   if(filter!=='all'&&!inVolume&&model.chapter!==Number(filter))return [];
   if(!terms.length)return [{model,matches:model.presets.map((_,i)=>i)}];
   if(!indexedModels.has(model)){
    const summary=searchText([model.id,model.title,model.subtitle,model.description,model.explanation,model.formula,chapters[model.chapter],window.PhysicsLocale?.searchText(model.id)].join(' '));
    indexedModels.set(model,model.presets.map(p=>summary+' '+searchText([p.name,p.description,window.PhysicsEnglish?.[p.name],window.PhysicsEnglish?.[p.description]].join(' '))));
   }
   const matches=indexedModels.get(model).flatMap((text,i)=>terms.every(term=>text.includes(term))?[i]:[]);
   return matches.length?[{model,matches}]:[];
  });
 }
 function presetEntry(model,i){
  const preset=model.presets[i];
  return `<a href="#model/${model.id}/preset/${i}" aria-label="${esc(model.title+'，'+preset.name)}">${esc(preset.name)}${ico('arrow')}</a>`;
 }
 function updateLibraryCards(){
  const results=matchedModels(state.query,state.filter);
  const count=results.reduce((n,r)=>n+r.matches.length,0);
  $('#result-count').textContent=`${results.length} 个实验 · ${count} 个范例`;
  $$('[data-catalog-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.catalogLayout===catalogLayout)));
  const target=$('#library-cards');
  target.classList.toggle('example-list',catalogLayout==='examples');
  // Cache only the current catalogue's rows. Search results keep their DOM,
  // decoded images and keyboard targets when adjacent matches change.
  const pool=target.rowPool||(target.rowPool=new Map());
  const row=(key,make)=>{
   if(!pool.has(key)){
    const template=document.createElement('template');template.innerHTML=make();
    pool.set(key,template.content.firstElementChild);
   }
   return pool.get(key);
  };
  const wanted=results.map(({model,matches},index)=>row(catalogLayout+':'+model.id+':'+matches.join(','),()=>{
   const links=()=>matches.map(i=>presetEntry(model,i)).join('');
   if(catalogLayout==='examples')return `<article class="catalog-row">
     <div><small>第 ${model.chapter} 章 · ${esc(chapters[model.chapter])}</small><h2><button data-open="${model.id}">${esc(model.title)}</button></h2></div>
     <div class="catalog-examples">${links()}</div></article>`;
   return matches.length===model.presets.length?card(model,index):`<article class="catalog-match">${card(model,index)}<div class="catalog-examples">${links()}</div></article>`;
  }));
  if(!wanted.length)wanted.push(row('empty',()=>'<div class="empty"><h2>没有匹配的实验</h2><button class="btn" id="clear-catalog">查看全部实验</button></div>'));
  const keep=new Set(wanted);
  for(const node of Array.from(target.children))if(!keep.has(node)){
   for(const img of node.querySelectorAll('[data-preview-src]'))previewWatcher?.unobserve(img);
   node.remove();
  }
  let next=target.firstElementChild;
  for(const node of wanted){
   if(next===node)next=next.nextElementSibling;
   else target.insertBefore(node,next);
  }
  // Keep the displayed rows and a bounded set of recent searches.
  if(pool.size>96)for(const [key,node] of pool){
   if(!keep.has(node))pool.delete(key);
   if(pool.size<=96)break;
  }
  if(!results.length)$('#clear-catalog').onclick=()=>{state.query='';go('library','all');};
  if(catalogLayout==='cards'){
   observePreviews(target);
   if(target.querySelector('canvas[data-preview]'))requestAnimationFrame(drawPreviews);
  }
 }
 function drawPreviews(){ $$('canvas[data-preview]').forEach(c=>{const m=models.find(x=>x.id===c.dataset.preview),target=canvasSize(c);if(!m||!target)return;const off=document.createElement('canvas');off.width=660;off.height=380;const ctx=off.getContext('2d');ctx.fillStyle='#10171b';ctx.fillRect(0,0,660,380);ctx.save();try{m.draw(ctx,660,380,defaults(m),.7);}catch(e){console.error(m.id,e);}ctx.restore();target.ctx.fillStyle='#10171b';target.ctx.fillRect(0,0,target.w,target.h);target.ctx.drawImage(off,0,59,660,270,0,0,target.w,target.h);}); }
 function paramControls(m){return m.params.map(def=>`<div class="param-control"><label class="param-label" for="p-${esc(def.key)}"><span>${esc(def.label)}</span><span class="unit">${esc(def.unit||'')}</span></label>${def.options?`<select class="param-option" id="p-${esc(def.key)}" data-param="${esc(def.key)}">${def.options.map(o=>`<option value="${esc(o.value)}" ${String(state.params[def.key])===String(o.value)?'selected':''}>${esc(o.label)}</option>`).join('')}</select>`:`<div class="param-line"><input type="range" id="p-${esc(def.key)}" data-param="${esc(def.key)}" min="${def.min}" max="${def.max}" step="${def.step}" value="${state.params[def.key]}" aria-label="${esc(def.label)}"><input class="param-number" type="number" data-number="${esc(def.key)}" min="${def.min}" max="${def.max}" step="${def.step}" value="${state.params[def.key]}" aria-label="${esc(def.label)}精确数值"></div><div class="param-limits"><span>${fmt(def.min)}</span><span>${fmt(def.max)}</span></div>`}</div>`).join('');}
 function sceneKey(model){
  const spec=window.PhysicsSceneKeys?.[model.id];
  if(!spec)return '';
  const isColour=value=>/^#[0-9a-f]{6}$/i.test(value||'');
  const stops=(spec.phaseScale?.stops||[]).filter(stop=>isColour(stop.color)&&
   Number.isFinite(stop.position)&&stop.position>=0&&stop.position<=1);
  const swatches=spec.items.slice(0,3).map(item=>{
   const phase=stops.length>1&&item.label.includes('相位');
   const pigment=phase
    ? 'linear-gradient(90deg,'+stops.map(stop=>stop.color+' '+100*stop.position+'%').join(',')+')'
    : isColour(item.color)?item.color:'#75847a';
   return `<span class="scene-key-item" data-kind="${esc(item.kind)}" data-phase="${phase}" data-variable="${!item.color&&!phase}"><i style="--key-color:${pigment}"></i><span>${esc(item.label)}</span></span>`;
  });
  return `<div class="scene-key" id="scene-key" role="group" aria-label="图例"><b>图例</b><div class="scene-key-items">${swatches.join('')}</div><span class="scene-key-note">${esc(spec.note||'')}</span></div>`;
 }
 function renderStudio(){state.dataSnapshot=null;const m=state.model;if(!m){go('home');return;}state.result=safeCompute();$('#app').innerHTML=`<section class="studio-page"><div class="lab-breadcrumb"><button class="text-button" id="back-to-collection">${ico('back')} 返回实验展廊</button><span>第 ${m.chapter} 章 · ${esc(chapters[m.chapter])}</span></div><div class="studio-head"><div class="studio-title"><div class="eyebrow">${esc(m.subtitle||'')}</div><h1>${esc(m.title)}</h1><p>${esc(m.description)}</p></div><div class="studio-head-actions"><button class="btn small ghost" id="save-project">${ico('save')}保存项目</button><button class="btn small ghost" id="export-menu">${ico('download')}导出</button>${m.id==='magnetic-orbit'?'<button class="btn small ghost" id="compare-orbits">轨道对照</button>':''}<button class="btn small ghost" id="mechanism-open">机理</button><button class="btn small" id="presentation">${ico('expand')}${state.presentation?'退出演示':'演示模式'}</button></div></div><nav class="lab-jumps" aria-label="实验页内导航"><button data-jump="lab-stage">实验装置</button><button data-jump="lab-parameters">调节参数</button><button data-jump="lab-analysis">数据分析</button></nav><div class="experiment-presets"><div class="preset-caption"><span>选择范例</span></div><div class="preset-choices">${m.presets.map((p,i)=>`<button class="preset-choice ${i===state.preset?'active':''}" data-preset-choice="${i}" aria-pressed="${i===state.preset}"><small>0${i+1}</small><span>${esc(p.name)}</span>${ico('arrow')}</button>`).join('')}</div></div><div class="studio-layout"><div class="studio-main"><section class="scene-panel" id="lab-stage" tabindex="-1" aria-label="实验装置"><div class="panel-head"><span><span class="status-dot"></span> 实验展台 <small>LIVE SIMULATION</small></span><span class="tiny">MODEL ${String(models.indexOf(m)+1).padStart(2,'0')} / ${esc(chapters[m.chapter])}</span></div><div class="spatial-toolbar"><div class="view-toggle"><button class="active" aria-pressed="true" data-scene-view="3d">空间展示</button><button aria-pressed="false" data-scene-view="2d">二维分析</button></div><span id="sculpture-status">正在准备三维展台</span><div class="precision-tools"><button id="precision-params" class="precision-params-control" aria-expanded="false">实验参数</button><button id="precision-detail" aria-pressed="false">细节近看</button><button id="precision-phenomenon" aria-pressed="false">现象视角</button><button id="precision-labels" aria-pressed="true">标注</button><label class="precision-exposure">曝光<input type="range" id="precision-exposure" aria-label="三维曝光" min=".7" max="1.3" value="1" step=".05"></label></div><button id="reset-camera" class="text-button">重置视角</button></div>${sceneKey(m)}<div class="scene-wrap"><div id="sculpture-host"></div><div class="scene-corner scene-corner-tl"></div><div class="scene-corner scene-corner-br"></div><canvas class="scene-canvas" id="scene" aria-label="${esc(m.title)}动态仿真"></canvas><div id="sculpture-kind" class="sculpture-kind">三维器件 · 尺寸按展示缩放</div></div><div class="scene-controls"><div><button class="play-button" id="play-toggle" aria-label="暂停">${ico(state.running?'pause':'play')}</button><button class="icon-button" id="step-button" aria-label="单步推进" title="单步推进">${ico('step')}</button><button class="icon-button" id="reset-time" aria-label="重置时间" title="重置时间">${ico('reset')}</button><span class="time-value" id="time-readout">${esc(timeReadout())}</span></div><div><span class="stage-caption">PLAYBACK</span><select id="speed" class="speed-select" aria-label="播放速度">${[.25,.5,1,2].map(v=>`<option value="${v}" ${v===state.speed?'selected':''}>${v}×</option>`).join('')}</select><button class="btn small ghost" id="capture-comparison">${ico('compare')}记录对比</button></div></div><div class="readout-heading"><span>关键观测量</span><small>MEASUREMENTS</small></div><div class="metrics" id="metrics"></div></section><section class="analysis-panel" id="lab-analysis" tabindex="-1" aria-label="观测数据与分析"><div class="analysis-title"><div><h2>观测数据与分析</h2></div></div><div class="tabs" role="tablist" aria-label="分析方式">${[['curves','实时曲线'],['scan','扫描与拟合'],['compare','方案对比'],['data','数据表'],['theory','模型与验证'],['notes','探究笔记']].map(([k,v])=>`<button role="tab" id="lab-tab-${k}" aria-controls="analysis-body" tabindex="${state.tab===k?0:-1}" aria-selected="${state.tab===k}" class="tab ${state.tab===k?'active':''}" data-tab="${k}">${v}</button>`).join('')}</div><div class="analysis-body" role="tabpanel" tabindex="0" aria-labelledby="lab-tab-${state.tab}" id="analysis-body"></div></section></div><aside class="studio-side"><section class="param-panel" id="lab-parameters" tabindex="-1" aria-label="调节实验参数"><div class="panel-head"><span>调节实验条件 <small>PARAMETERS</small></span><button class="text-button" id="reset-params">恢复范例</button></div><div class="param-body"><label for="preset-select" class="field-label" style="margin-top:0">选择上手范例</label><select class="preset-select" id="preset-select">${m.presets.map((p,i)=>`<option value="${i}" ${i===state.preset?'selected':''}>0${i+1} / ${esc(p.name)}</option>`).join('')}</select><div id="parameter-controls">${paramControls(m)}</div></div><div class="param-bottom">修改参数后从初始条件重新计算。<button class="return-to-stage" data-jump="lab-stage">查看实验装置 ${ico('arrow')}</button></div></section><section class="guide-panel"><div class="panel-head"><span>${ico('spark')} 范例向导</span><span class="tiny">QUICK START</span></div><div class="guide-body" id="guide-body"></div></section></aside></div></section>`;renderMetrics();renderGuide();renderAnalysis();attachStudio();}
 function safeCompute(p=state.params,t=state.time){try{return state.model.compute(p,t);}catch(e){console.error(e);return{metrics:[],series:[],xLabel:'',yLabel:'',note:'当前参数无法计算，请恢复范例。'};}}
 function renderMetrics(){const el=$('#metrics');if(!el)return;const stamp=JSON.stringify([state.result.metrics,innerWidth<640,document.documentElement.lang]);
 if(el.metricStamp===stamp)return;
 el.metricStamp=stamp;
 const n=Math.min(4,(state.result.metrics||[]).length)||1;el.style.gridTemplateColumns=`repeat(${innerWidth<640?Math.min(2,n):n},minmax(0,1fr))`;el.innerHTML=(state.result.metrics||[]).slice(0,4).map(v=>`<div class="metric"><div class="metric-label">${esc(v.label)}</div><div class="metric-value" title="${esc(v.value)} ${esc(v.unit)}">${esc(fmt(v.value))}<span class="metric-unit">${esc(v.unit)}</span></div></div>`).join('');}
 let guideReadyObserver;
 function clearGuideWait(){guideReadyObserver?.disconnect();guideReadyObserver=null;}
 function renderGuide(){clearGuideWait();$('#active-exhibit-guide')?.remove();$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));const p=state.model.presets[state.preset];state.guideIndex=-1;$('#guide-body').innerHTML=`<p class="guide-intro">${esc(p.description)}</p>${(p.steps||[]).map((s,i)=>`<button class="guide-step" data-guide-step="${i}"><span class="step-dot">${i+1}</span><span>${esc(s)}</span></button>`).join('')}<div class="guide-actions"><button class="btn small" id="guide-next">跟随范例引导 ${ico('arrow')}</button><span id="guide-progress"></span></div><div class="guide-insight"><b>观察与理解</b>${esc(p.insight||'改变一个参数，比较结果变化。')}</div>`;$('#guide-next').onclick=()=>guideStep(state.guideIndex+1);$$('[data-guide-step]').forEach(b=>b.onclick=()=>guideStep(Number(b.dataset.guideStep)));}
 function endGuide(completed=false){clearGuideWait();
  state.guideIndex=-1;$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));$$('[data-guide-step]').forEach(e=>e.classList.remove('current'));$('#active-exhibit-guide')?.remove();
  $('#guide-next').innerHTML='重新跟随引导 '+ico('reset');$('#guide-progress').textContent=completed?'已浏览全部步骤':'已退出引导';
  notify(completed?'范例引导结束，可以继续自由调整或记录对比':'已退出范例引导');const back=$('#guide-next');if(back&&back.getClientRects().length&&getComputedStyle(back).visibility!=='hidden')back.focus({preventScroll:true});else $('#lab-stage').focus({preventScroll:true});
 }
 function guideStep(i){clearGuideWait();
  const steps=state.model.presets[state.preset].steps||[];if(i>=steps.length){endGuide(true);return;}if(i<0)return;
  const fromController=document.activeElement?.closest('#active-exhibit-guide');
  if(state.presentation)$('#presentation').click();
  state.guideIndex=i;$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));$$('[data-guide-step]').forEach(e=>e.classList.toggle('current',Number(e.dataset.guideStep)===i));
  $('#guide-next').innerHTML='下一步 '+ico('arrow');$('#guide-progress').textContent=(i+1)+' / '+steps.length;
  let bar=$('#active-exhibit-guide');if(!bar){bar=document.createElement('section');bar.id='active-exhibit-guide';bar.className='active-exhibit-guide';bar.setAttribute('aria-label','范例引导');$('.experiment-presets').before(bar);}
  bar.innerHTML='<div class="guide-current" aria-live="polite"><small>范例引导 · '+(i+1)+' / '+steps.length+'</small><span>'+esc(steps[i])+'</span></div><div class="guide-buttons"><button data-guide-prev '+(i===0?'disabled':'')+'>上一步</button><button data-guide-next>'+(i===steps.length-1?'完成引导':'下一步')+'</button><button data-guide-stop>退出引导</button></div>';
  bar.querySelector('[data-guide-prev]').onclick=()=>guideStep(state.guideIndex-1);bar.querySelector('[data-guide-next]').onclick=()=>guideStep(state.guideIndex+1);bar.querySelector('[data-guide-stop]').onclick=()=>{endGuide(false);$('#guide-next').focus({preventScroll:true});};
  const area=window.PhysicsGuideRoutes?.[state.model.id]?.[state.preset]?.[i]||'s';let target;
  const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  if(area==='p'){
   target=$('#parameter-controls');if(!visible(target))$('#precision-params')?.click();
  }else if(['c','a','d'].includes(area)){
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');
   state.tab=area==='c'?'curves':area==='a'?'scan':'data';syncTabs();renderAnalysis();target=area==='d'?$('#observation-record'):$('.analysis-panel');
  }else if(area==='m'){
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');target=$('#metrics');
  }else{
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');
   if(area==='v'&&state.sceneView!=='2d')$('button[data-scene-view="2d"]').click();
   if(state.sceneView==='3d'){
    const host=$('#sculpture-host'),modelId=state.model.id,preset=state.preset;
    const reveal=()=>{const section=$('[data-section="true"]');if(section&&section.getAttribute('aria-pressed')!=='true')section.click();else if(!section&&$('#precision-phenomenon')?.getAttribute('aria-pressed')!=='true')$('#precision-phenomenon')?.click();};
    const loaded=()=>window.PhysicsSculpture?.ready&&host?.dataset.ready==='true'&&host.dataset.asset===modelId;
    if(loaded())reveal();else if(host){guideReadyObserver=new MutationObserver(()=>{if(state.model?.id!==modelId||state.preset!==preset||state.guideIndex!==i||state.sceneView!=='3d'){clearGuideWait();return;}if(loaded()){clearGuideWait();reveal();}});guideReadyObserver.observe(host,{attributes:true,attributeFilter:['data-ready','data-asset']});}
   }
   target=$('.scene-wrap');
  }
  if(!visible(target))target=$('#lab-stage');target.classList.add('guide-focus');bar.dataset.target=target.id||target.className;bar.dataset.area=area;
  window.PhysicsLocale?.translateTree(bar);requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth',block:'center'}));
  if(fromController)bar.querySelector('[data-guide-next]').focus({preventScroll:true});
 }

 let mechanismEndTime=Infinity;
 function timeReadout(){return `t = ${fmt(state.time)} ${state.model?.timeUnit||'s'}${Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime?' · 演示区间结束':''}`;}
 function advanceModelTime(delta){
  if(state.time<mechanismEndTime)state.time=Math.min(mechanismEndTime,state.time+delta);
  else if(!Number.isFinite(mechanismEndTime))state.time+=delta;
  if(Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime){state.running=false;syncPlay();refreshResult(true);}
 }
 function mechanismHTML(m){
  const entry=window.PhysicsMechanisms?.records[m.id];
  if(!entry)return '';
  return '<section class="mechanism-content"><h3>作用过程</h3><p>'+esc(entry.flow)+'</p><h3>能量与守恒关系</h3><p>'+esc(entry.energy)+'</p></section>';
 }
 function syncParamAvailability(){
  if(!state.model)return;
  mechanismEndTime=window.PhysicsMechanisms?.horizon(state.model,state.params)??Infinity;
  const inactive=new Set(window.PhysicsMechanisms?.inactive(state.model.id,state.params)||[]);
  for(const control of $$('.param-control')){
   const input=control.querySelector('[data-param],[data-number]');if(!input)continue;
   const key=input.dataset.param||input.dataset.number,disabled=inactive.has(key);
   for(const node of control.querySelectorAll('input,select'))node.disabled=disabled;
   control.classList.toggle('param-inactive',disabled);
   let hint=control.querySelector('.param-inactive-hint');
   if(disabled&&!hint){hint=document.createElement('small');hint.className='param-inactive-hint';hint.textContent='当前模式不使用此参数';control.append(hint);}
   if(hint)hint.hidden=!disabled;
  }
 }
 function attachStudio(){
 syncParamAvailability();
  $('#back-to-collection').onclick=()=>{
   const previous=catalogReturn;
   state.query=previous?.query||'';
   go('library',previous?.filter||'all');
   if(previous)requestAnimationFrame(()=>{
    const card=document.querySelector(`#library-cards [data-open="${previous.id}"]`);
    if(card){card.dataset.returnFocus='true';card.focus({preventScroll:true});delete card.dataset.returnFocus;}
    window.scrollTo({top:previous.scroll,behavior:'instant'});
   });
  };
  state.sceneView='3d';document.body.dataset.sceneView='3d';document.body.dataset.coordinateModel=String(['matter-wave-uncertainty','infinite-well','quantum-tunneling','lorentz-spacetime','relativistic-energy'].includes(state.model.id));$$('button[data-scene-view]').forEach(e=>e.onclick=()=>{state.sceneView=e.dataset.sceneView;document.body.dataset.sceneView=state.sceneView;window.PhysicsSculpture?.setView(state.sceneView);$$('button[data-scene-view]').forEach(b=>{b.classList.toggle('active',b===e);b.setAttribute('aria-pressed',String(b===e));});$('.spatial-toolbar').dataset.mode=state.sceneView;window.PhysicsSceneAnnotations?.setVisible(state.sceneView==='2d');$('#sculpture-kind').hidden=state.sceneView==='2d';if(state.sceneView==='2d')drawModel($('#scene'),state.model,state.params,state.time);});$('#reset-camera').onclick=()=>window.PhysicsSculpture?.reset(); $('#play-toggle').onclick=()=>{const restart=!state.running&&Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime;if(restart)state.time=0;state.running=!state.running;syncPlay();if(restart||!state.running)refreshResult(true);};$('#step-button').onclick=()=>{state.running=false;if(state.time<mechanismEndTime)state.time=Math.min(mechanismEndTime,state.time+.02*(state.model.timeScale||1));syncPlay();refreshResult(true);};$('#reset-time').onclick=()=>{state.time=0;refreshResult(true);};$('#speed').onchange=e=>state.speed=Number(e.target.value);$('#preset-select').onchange=e=>{state.preset=Number(e.target.value);resetParams();};$('#reset-params').onclick=resetParams;$('#capture-comparison').onclick=captureComparison;if($('#compare-orbits'))$('#compare-orbits').onclick=()=>{
    showModal('轨道对照','<section id="orbit-demo" data-language-ignore aria-labelledby="orbit-question"></section>');
    $('#modal').classList.add('orbit-dialog');
    $('#modal').addEventListener('close',()=>{$('#modal').classList.remove('orbit-dialog');$('#orbit-demo')?.remove()},{once:true});
    mountOrbit();
  };$('#mechanism-open').onclick=()=>{showModal('模型机理 · '+state.model.title,'<div class="theory"><div class="formula-block">'+esc(state.model.formula)+'</div>'+mechanismHTML(state.model)+'<h3>适用条件</h3><ul>'+state.model.assumptions.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul><h3>操作验证</h3><ol>'+state.model.presets[state.preset].steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p>'+esc(state.model.presets[state.preset].insight)+'</p></div>');};$('#save-project').onclick=saveDialog;$('#export-menu').onclick=exportDialog;$('#presentation').onclick=()=>{const entering=!state.presentation;if(entering)state.presentationScroll=window.scrollY;state.presentation=entering;document.body.classList.toggle('presentation',entering);document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');$('#presentation').innerHTML=ico('expand')+(entering?'退出演示':'演示模式');requestAnimationFrame(()=>{window.scrollTo({top:entering?0:state.presentationScroll,behavior:'instant'});drawChart();drawModel($('#scene'),state.model,state.params,state.time);});};$('#parameter-controls').addEventListener('input',paramInput);$('#parameter-controls').addEventListener('change',paramChange);if(window.PhysicsCompatibility?.mode==='2d')$('button[data-scene-view="2d"]').click(); }
 function syncPlay(){const el=$('#play-toggle');if(el){el.innerHTML=ico(state.running?'pause':'play');el.setAttribute('aria-label',state.running?'暂停':'运行');}}
 function resetParams(){const m=state.model;history.replaceState(history.state,'',state.preset?`#model/${m.id}/preset/${state.preset}`:`#model/${m.id}`);$$('[data-preset-choice]').forEach(e=>{const active=Number(e.dataset.presetChoice)===state.preset;e.classList.toggle('active',active);e.setAttribute('aria-pressed',String(active));});state.params=sanitize(state.model,state.model.presets[state.preset].values);state.time=0;state.scan=null;state.fit=null;$('#parameter-controls').innerHTML=paramControls(state.model);syncParamAvailability();renderGuide();state.result=safeCompute();renderMetrics();renderAnalysis();}
 function paramInput(e){if(!e.target.dataset.param&&!e.target.dataset.number)return;const key=e.target.dataset.param||e.target.dataset.number,def=state.model.params.find(p=>p.key===key);if(!def)return;let value=e.target.value;if(def.options){value=def.options.find(x=>String(x.value)===value)?.value??def.value;}else{if(value===''||!Number.isFinite(Number(value)))return;if(e.target.dataset.number&&Number.isInteger(def.step)&&def.step>=1&&e.target.validity.stepMismatch)return;value=Number(value);if(value<def.min||value>def.max){if(e.target.dataset.number)return;value=Math.min(def.max,Math.max(def.min,value));}}state.params[key]=value;syncParamAvailability();$$('[data-param],[data-number]',$('#parameter-controls')).filter(x=>(x.dataset.param||x.dataset.number)===key&&x!==e.target).forEach(x=>x.value=value);state.time=0;state.scan=null;state.fit=null;refreshResult(true);if(state.tab==='scan'||state.tab==='compare'||state.tab==='theory')renderAnalysis();}
 function paramChange(e){if(!e.target.dataset.number){if(e.target.dataset.param)paramInput(e);return;}const def=state.model.params.find(p=>p.key===e.target.dataset.number);const n=Number(e.target.value);if(e.target.value===''||!Number.isFinite(n)||n<def.min||n>def.max||(Number.isInteger(def.step)&&def.step>=1&&e.target.validity.stepMismatch)){e.target.value=state.params[def.key];notify(`请输入 ${def.min} 至 ${def.max} 之间、符合步长 ${def.step} 的数值`);}else paramInput(e);}
 let lastComputedTime;
 function refreshResult(force=false){lastComputedTime=state.time;state.result=safeCompute();renderMetrics();document.dispatchEvent(new CustomEvent('physics-studio:result',{detail:{modelId:state.model.id,params:{...state.params},result:state.result}}));if(state.tab==='curves'){chartData=state.result;drawChart();}if(force&&state.tab==='data')renderAnalysis();$('#time-readout')&&($('#time-readout').textContent=timeReadout());}
 function chartMarkup(){return '<div class="chart-legend" id="chart-legend"></div><div class="chart-wrap"><canvas id="chart" class="chart-canvas" aria-label="数值结果曲线"></canvas><div class="chart-tooltip" id="chart-tooltip"></div></div><div id="chart-note" class="chart-note"></div>';}
 function renderAnalysis(){const body=$('#analysis-body');if(!body)return;chartData=null;
 if(state.tab==='curves'){body.innerHTML=`<div class="analysis-toolbar"><span class="subtle">${esc(state.result.yLabel||'模型输出')}</span><button class="text-button chart-export" id="export-chart">${ico('image')}保存图表</button></div>${chartMarkup()}`;chartData=state.result;$('#export-chart').onclick=exportChart;}
 else if(state.tab==='scan'){const numeric=state.model.params.filter(p=>!p.options),metrics=(safeCompute(state.params,0).metrics||[]).filter(m=>typeof m.value==='number');body.innerHTML=`<div class="analysis-toolbar"><select id="scan-param" aria-label="扫描参数">${numeric.map(p=>`<option value="${esc(p.key)}" ${state.scan?.key===p.key?'selected':''}>${esc(p.label)} / ${esc(p.unit||'无量纲')}</option>`).join('')}</select><select id="scan-metric" aria-label="扫描输出量">${metrics.map((m,i)=>`<option value="${i}" ${state.scan?.metricIndex===i?'selected':''}>${esc(m.label)}</option>`).join('')}</select><select id="scan-clock" aria-label="扫描时刻"><option value="current">当前实验时刻</option><option value="initial" ${state.scan?.clock==='initial'?'selected':''}>初始时刻 t = 0</option></select><button class="btn small primary" id="run-scan" ${!numeric.length||!metrics.length?'disabled':''}>${ico('chart')}运行扫描</button><button class="btn small" id="import-csv">${ico('upload')}导入 CSV</button></div><p class="chart-note">运行时锁定所选时刻与其他参数，在可调刻度上取最多 61 个样点。</p>${chartMarkup()}<div class="analysis-toolbar"><select id="fit-kind" aria-label="拟合模型"><option value="linear">线性拟合 y = ax + b</option><option value="power">幂律拟合 y = axᵇ</option><option value="exponential">指数拟合 y = a·exp(bx)</option></select><button class="btn small" id="run-fit" ${state.scan?'':'disabled'}>拟合扫描数据</button><button class="text-button" id="scan-csv" ${state.scan?'':'disabled'}>${ico('download')}两列 CSV</button><button class="text-button" id="scan-record" ${state.scan?'':'disabled'}>含条件的记录</button></div><div id="fit-output"></div>`;$('#run-scan').onclick=runScan;$('#import-csv').onclick=csvImportDialog;$('#run-fit').onclick=runFit;$('#scan-csv').onclick=()=>exportCSV(state.scan);$('#scan-record').onclick=()=>exportCSV(state.scan,true);chartData=state.scan;if(state.fit)showFit();}
 else if(state.tab==='compare'){body.innerHTML=`<div class="analysis-toolbar"><button class="btn small" id="compare-capture">${ico('compare')}将当前方案设为基准</button>${state.comparison?'<button class="text-button" id="compare-clear">清除基准</button>':''}</div>${state.comparison?`<div class="chart-note">基准记录于 t = ${fmt(state.comparison.time)} ${esc(state.model.timeUnit||'s')}；当前曲线按相同时间计算。虚线为基准，实线为当前方案。</div>${chartMarkup()}<div id="comparison-details"></div>`:'<div class="comparison-empty"><b>先留下一个基准，再改变条件。</b>点击“记录对比”，然后修改参数或选择另一个范例，就能比较两组曲线与结果。</div>'}`;$('#compare-capture').onclick=captureComparison;if(state.comparison){$('#compare-clear').onclick=()=>{state.comparison=null;renderAnalysis();};renderComparison();}}
 else if(state.tab==='data'){
  const key=state.model.id+':'+state.preset+JSON.stringify(state.params);if(!state.dataSnapshot||state.dataSnapshot.key!==key){const stamp=state.time;state.dataSnapshot={...safeCompute(state.params,stamp),kind:'measurement-snapshot',time:stamp,params:{...state.params},key};}const snapshot=state.dataSnapshot,stamp=snapshot.time;
  body.innerHTML='<div class="analysis-toolbar"><span class="subtle">取样时刻 t = '+fmt(stamp,7)+' '+esc(state.model.timeUnit||'s')+'</span><button class="btn small" id="refresh-observations">刷新取样</button><button class="text-button chart-export" id="data-csv">'+ico('download')+'导出 CSV</button></div><h3 class="observations-heading">全部观测量</h3><div class="data-scroll observation-record" id="observation-record" tabindex="-1"><table><thead><tr><th>观测量</th><th>数值</th><th>单位</th></tr></thead><tbody>'+snapshot.metrics.map(v=>'<tr data-observation><td>'+esc(v.label)+'</td><td class="sample-value">'+esc(fmt(v.value,7))+'</td><td>'+esc(v.unit||'')+'</td></tr>').join('')+'</tbody></table></div><h3 class="observations-heading">曲线采样</h3>'+dataTable(snapshot)+'<p class="chart-note">本页固定取样，刷新可读取新时刻；导出的观测量与曲线均对应本次取样。</p>';
  $('#refresh-observations').onclick=()=>{state.dataSnapshot=null;renderAnalysis();$('#refresh-observations')?.focus({preventScroll:true});};$('#data-csv').onclick=()=>exportCSV(snapshot);
 }
 else if(state.tab==='theory'){let checks;try{checks=state.model.validate?.()||[];}catch(e){checks=[{name:'模型验证',pass:false,detail:e.message}];}body.innerHTML=`<div class="theory"><div class="formula-block">${esc(state.model.formula)}</div>${mechanismHTML(state.model)}<details><summary>补充推导与说明</summary><p>${esc(state.model.explanation)}</p></details><h3>模型假设与适用范围</h3><ul>${(state.model.assumptions||[]).map(a=>`<li>${esc(a)}</li>`).join('')}</ul><h3>内置物理基准检查</h3><p>以下为模型的固定基准与不变量检查，不代表任意参数下的实测误差。</p>${checks.map(c=>`<div class="validation"><span class="${c.pass?'pass':'fail'}">${ico(c.pass?'check':'info')}</span><div><strong>${esc(c.name)}</strong><p>${esc(c.detail)}</p></div></div>`).join('')}<p>教材对应：《物理学》第七版${state.model.chapter<=8?'上':'下'}册，第${state.model.chapter}章。场景与数据均为模型计算或示意，具体范围见上方说明。</p></div>`;}
 else if(state.tab==='notes'){body.innerHTML=`<label class="field-label" for="experiment-name">项目名称</label><input class="text-field" id="experiment-name" value="${esc(state.name)}"><label class="field-label" for="experiment-notes">探究记录</label><textarea class="text-field notes-box" id="experiment-notes" placeholder="研究问题、改变的条件、观察到的结果、尚待验证的解释…">${esc(state.note)}</textarea><div class="analysis-toolbar" style="margin-top:14px"><button class="btn small primary" id="notes-save">保存项目与笔记</button><button class="btn small" id="report-export">${ico('download')}导出实验摘要</button></div><p class="chart-note">笔记随项目保存。摘要包含当前模型、参数、数值结果、适用条件和你的记录。</p>`;$('#experiment-name').oninput=e=>state.name=e.target.value;$('#experiment-notes').oninput=e=>state.note=e.target.value;$('#notes-save').onclick=saveDialog;$('#report-export').onclick=exportReport;}
 if($('#active-exhibit-guide')?.dataset.area==='d')$('#observation-record')?.classList.add('guide-focus');
 if($('#chart')){requestAnimationFrame(drawChart);$('#chart').onpointermove=chartHover;$('#chart').onpointerleave=()=>{$('#chart-tooltip').style.display='none';};}}
 function dataTable(data){const rows=[];for(const s of data.series||[])for(const [x,y] of s.points||[])rows.push([s.name,x,y]);return `<div class="data-scroll"><table><thead><tr><th>曲线</th><th>${esc(data.xLabel||'x')}</th><th>${esc(data.yLabel||'y')}</th></tr></thead><tbody>${rows.slice(0,800).map(r=>`<tr><td>${esc(r[0])}</td><td>${fmt(r[1],7)}</td><td>${fmt(r[2],7)}</td></tr>`).join('')}</tbody></table></div>${rows.length>800?'<p class="chart-note">界面显示前800条记录，CSV包含全部数据。</p>':''}`;}
 function captureComparison(){state.comparison={params:{...state.params},time:state.time,result:JSON.parse(JSON.stringify(safeCompute()))};state.tab='compare';syncTabs();renderAnalysis();notify('已记录基准方案；现在可以修改参数进行对比');}
 function renderComparison(){const old=state.comparison,now=safeCompute(state.params,old.time);chartData={xLabel:now.xLabel,yLabel:now.yLabel,series:[...(old.result.series||[]).map((s,i)=>({...s,name:`基准 · ${s.name}`,color:s.color||palette[i%5],dashed:true})),...(now.series||[]).map((s,i)=>({...s,name:`当前 · ${s.name}`,color:s.color||palette[i%5]}))]};const diffs=state.model.params.filter(p=>String(old.params[p.key])!==String(state.params[p.key]));$('#comparison-details').innerHTML=`<div class="chart-note">${diffs.length?`已改变：${diffs.map(p=>`${esc(p.label)} ${esc(old.params[p.key])} → ${esc(state.params[p.key])} ${esc(p.unit||'')}`).join('；')}`:'两组参数相同，曲线应重合。'}</div><div class="data-scroll"><table><thead><tr><th>输出量</th><th>基准</th><th>当前</th><th>变化</th></tr></thead><tbody>${now.metrics.map((v,i)=>{const prev=old.result.metrics[i];return `<tr><td>${esc(v.label)} / ${esc(v.unit)}</td><td>${fmt(prev?.value)}</td><td>${fmt(v.value)}</td><td>${typeof v.value==='number'&&typeof prev?.value==='number'?fmt(v.value-prev.value):'—'}</td></tr>`;}).join('')}</tbody></table></div>`;}
 function runScan(){
  const model=state.model;
  const key=$('#scan-param').value;
  const def=model.params.find(param=>param.key===key);
  if(!def)return;
  const metricIndex=Number($('#scan-metric').value);
  const clock=$('#scan-clock').value;
  const time=clock==='initial'?0:state.time;
  const params={...state.params};
  try {
   const ticks=Math.round((def.max-def.min)/def.step);
   const intervals=Math.min(60,ticks);
   const points=[];
   let metric;
   for(let i=0;i<=intervals;i++){
    const index=intervals?Math.round(i*ticks/intervals):0;
    const value=Math.min(def.max,Number((def.min+index*def.step).toPrecision(12)));
    const result=model.compute({...params,[key]:value},time);
    metric=result.metrics.filter(item=>typeof item.value==='number')[metricIndex];
    if(!metric||!Number.isFinite(metric.value))throw Error('所选输出量在此范围内无法计算');
    points.push([value,metric.value]);
   }
   state.scan={kind:'model',key,metricIndex,clock,time,params,
    xLabel:def.label+' / '+(def.unit||'无量纲'),yLabel:metric.label+' / '+(metric.unit||'无量纲'),
    series:[{name:metric.label,color:palette[0],points}],
    note:'扫描时刻 t = '+fmt(time,7)+' '+(model.timeUnit||'s')+'，共 '+points.length+' 个取样点。'};
   state.fit=null;
   renderAnalysis();
   notify('已完成 '+points.length+' 组参数计算');
  }catch(error){notify('扫描失败，'+error.message);}
 }
 function runFit(){if(!state.scan)return;try{if(!window.PhysicsAnalysis)throw Error('分析组件未加载');state.fit=window.PhysicsAnalysis.fit(state.scan.series[0].points,$('#fit-kind').value);showFit();}catch(e){notify(e.message);}}
 function csvImportDialog(){showModal('导入测量数据',`<div class="modal-copy"><p>导入两列数据：第一列为 x，第二列为 y。第一行可以填写带单位的列名；其余行必须为有限数值。支持逗号、制表符或分号分隔，文件上限 1 MB。</p><p>例如：<br><code>质量 m (kg),周期 T (s)<br>0.25,0.785398<br>1,1.570796<br>4,3.141593</code></p><p>导入数据会替换当前扫描结果，可直接选择拟合方式。修改模型参数会清除此分析，原始文件不受影响。</p></div><div class="modal-actions"><button class="btn primary" id="choose-csv">${ico('upload')}选择数据文件</button></div>`);$('#choose-csv').onclick=()=>$('#csv-file').click();}
 function showFit(){if(!state.fit||!state.scan)return;const f=state.fit;$('#fit-output').innerHTML=`<div class="fit-results">${esc(f.equation)}<br>R² = ${fmt(f.r2,6)} &nbsp; RMSE = ${fmt(f.rmse,6)}<br><span class="chart-note">幂律与指数拟合在对数域优化；R²、RMSE按原始输出量计算。拟合关系仅对当前数据范围有意义。</span></div><details class="fit-residuals"><summary>查看残差（原始 y 单位）</summary><div class="fit-table"><table><thead><tr><th>x</th><th>观测 − 拟合</th></tr></thead><tbody>${f.residuals.map(([x,r])=>`<tr><td>${fmt(x,6)}</td><td>${fmt(r,6)}</td></tr>`).join('')}</tbody></table></div></details>`;chartData={...state.scan,series:[...state.scan.series,{name:'拟合',color:palette[2],dashed:true,points:state.scan.series[0].points.map(([x])=>[x,f.predict(x)])}]};drawChart();}
 function syncTabs(){ $$('[data-tab]').forEach(e=>{e.classList.toggle('active',e.dataset.tab===state.tab);e.setAttribute('aria-selected',String(e.dataset.tab===state.tab));e.tabIndex=e.dataset.tab===state.tab?0:-1;$('#analysis-body')?.setAttribute('aria-labelledby','lab-tab-'+state.tab);}); }
 function sameCurves(a,b){
  if(!a||a.length!==b.length)return false;
  return a.every((s,i)=>{
   const q=b[i];
   if(s.name!==q.name||s.color!==q.color||s.dashed!==q.dashed||s.points.length!==q.points.length)return false;
   for(let j=0;j<s.points.length;j++){
    const x=s.points[j],y=q.points[j];
    if(x.length!==y.length||x[0]!==y[0]||x[1]!==y[1])return false;
   }
   return true;
  });
 }
 function drawChart(){const canvas=$('#chart');if(!canvas||!chartData)return;const c=canvasSize(canvas);if(!c)return;const {ctx,w,h}=c;
 const plotKey=JSON.stringify([w,h,canvas.width,canvas.height,document.documentElement.lang,chartData.kind,chartData.xLabel,chartData.yLabel,chartData.note]);
 if(canvas._curveKey===plotKey&&sameCurves(canvas._curves,chartData.series||[]))return;
 canvas._curveKey=plotKey;canvas._curves=chartData.series;
 ctx.physicsLiteralLabels=chartData.kind==='imported'?new Set([chartData.xLabel,chartData.yLabel]):null;ctx.clearRect(0,0,w,h);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);const all=(chartData.series||[]).flatMap(s=>s.points||[]).filter(p=>p.length>=2&&p.every(Number.isFinite));if(!all.length){ctx.fillStyle='#819ba6';ctx.font='12px Segoe UI';ctx.fillText('运行计算后，曲线将在这里显示。',20,50);return;}let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(const [x,y]of all){xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}if(xmin===xmax){xmin-=1;xmax+=1;}if(ymin===ymax){const pad=Math.abs(ymin)*.1||1;ymin-=pad;ymax+=pad;}const yr=ymax-ymin;ymin-=yr*.08;ymax+=yr*.08;const pad={l:66,r:22,t:19,b:47},pw=Math.max(10,w-pad.l-pad.r),ph=Math.max(10,h-pad.t-pad.b);const px=x=>pad.l+(x-xmin)/(xmax-xmin)*pw,py=y=>pad.t+(ymax-y)/(ymax-ymin)*ph;canvas._plot={xmin,xmax,ymin,ymax,pad,pw,ph,w,h};ctx.font='10px Consolas';ctx.lineWidth=1;for(let i=0;i<=4;i++){const y=pad.t+ph*i/4;ctx.strokeStyle='#e0e8d5';ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillStyle='#8c9e79';ctx.textAlign='right';ctx.fillText(fmt(ymax-(ymax-ymin)*i/4,3),pad.l-10,y+3);const x=pad.l+pw*i/4;ctx.strokeStyle='#eef2e8';ctx.beginPath();ctx.moveTo(x,pad.t);ctx.lineTo(x,pad.t+ph);ctx.stroke();ctx.textAlign='center';ctx.fillText(fmt(xmin+(xmax-xmin)*i/4,3),x,h-29);}ctx.fillStyle='#7c9563';ctx.font='10px Segoe UI';ctx.textAlign='center';ctx.fillText(chartData.xLabel||'x',pad.l+pw/2,h-7);ctx.save();ctx.translate(12,pad.t+ph/2);ctx.rotate(-Math.PI/2);ctx.fillText(chartData.yLabel||'y',0,0);ctx.restore();ctx.save();ctx.beginPath();ctx.rect(pad.l,pad.t,pw,ph);ctx.clip();(chartData.series||[]).forEach((s,i)=>{ctx.beginPath();ctx.strokeStyle=chartColor(s.color||palette[i%5]);ctx.lineWidth=s.dashed?1.4:1.8;ctx.setLineDash(s.dashed?[5,5]:[]);let start=true;for(const p of s.points||[]){if(!p.every(Number.isFinite)){start=true;continue;}if(start){ctx.moveTo(px(p[0]),py(p[1]));start=false;}else ctx.lineTo(px(p[0]),py(p[1]));}ctx.stroke();});ctx.restore();ctx.setLineDash([]);const legend=$('#chart-legend');if(legend)legend.innerHTML=(chartData.series||[]).map((s,i)=>`<span><i class="legend-dot" style="background:${chartColor(s.color||palette[i%5])}"></i>${esc(s.name)}</span>`).join('');if($('#chart-note'))$('#chart-note').textContent=chartData.note||'';}
 function chartColor(c){return ({'#75e0ca':'#4c7d2c','#91e4ce':'#4c7d2c','#80b7ef':'#4c8195','#89b7e2':'#4c8195','#edc38c':'#b08a0d','#e7c18e':'#b08a0d','#d99bb8':'#a06580','#d99c91':'#a06580','#a2a0e0':'#7772a4'})[c]||safeColor(c);}
 function safeColor(v){return /^#[0-9a-f]{3,8}$/i.test(v)?v:palette[0];}
 function chartHover(e){const canvas=e.currentTarget,a=canvas._plot,tooltip=$('#chart-tooltip');if(!a||!chartData||!tooltip)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,x=a.xmin+(mx-a.pad.l)/a.pw*(a.xmax-a.xmin);if(mx<a.pad.l||mx>a.pad.l+a.pw){tooltip.style.display='none';return;}const rows=(chartData.series||[]).map(s=>{let best=null;for(const p of s.points||[])if(p.every(Number.isFinite)&&(!best||Math.abs(p[0]-x)<Math.abs(best[0]-x)))best=p;return best?`${esc(s.name)}: ${fmt(best[1],5)}`:'';}).filter(Boolean);tooltip.innerHTML=`x ≈ ${fmt(x,5)}<br>${rows.join('<br>')}`;tooltip.style.display='block';tooltip.style.left=Math.max(5,Math.min(mx+12,r.width-210))+'px';tooltip.style.top='25px';}
 function exportCSV(data=safeCompute(),withConditions=false){if(!data)return;const localeText=v=>window.PhysicsLocale?.t(v)??v;if(data.kind!=='imported')data={...data,xLabel:localeText(data.xLabel),yLabel:localeText(data.yLabel),note:localeText(data.note),series:data.series.map(s=>({...s,name:localeText(s.name)}))};const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';if(!withConditions&&(data.kind==='model'||data.kind==='imported')){
   const rows=[[data.xLabel,data.yLabel],...data.series[0].points];
   const content=rows.map(row=>row.map(cell).join(',')).join('\r\n');
   download(state.model.id+'-scan.csv','\ufeff'+content,'text/csv;charset=utf-8');
   notify('已导出可重新导入的两列数据');
   return;
  }
  const rows=[['模型',state.model.title],['数据类型',data.kind==='imported'?'外部导入数据':'数值模型输出'],['数据说明',data.note||''],...(data.kind==='imported'?[]:[['时间',data.time??state.time,state.model.timeUnit||'s'],...state.model.params.map(p=>['参数',p.label,(data.params??state.params)[p.key],p.unit||''])]),...(data.kind==='imported'?[]:(data.metrics||[]).map(v=>['观测量',v.label,v.value,v.unit||''])),['曲线',data.xLabel||'x',data.yLabel||'y']];for(const s of data.series||[])for(const p of s.points||[])rows.push([s.name,...p]);download(`${state.model.id}-data.csv`,'\ufeff'+rows.map(row=>row.map((v,i)=>cell((data.kind==='imported'&&i>0)?v:localeText(v))).join(',')).join('\r\n'),'text/csv;charset=utf-8');notify('已导出数据');}
 function exportChart(){const c=$('#chart');if(!c){notify('请先打开曲线或参数扫描页');return;}const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=state.model.id+'-chart.png';a.click();}
 function projectData(){return{format:'physics-studio',version:1,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:state.name||state.model.title,modelId:state.model.id,preset:state.preset,params:{...state.params},time:state.time,note:state.note,savedAt:new Date().toISOString()};}
 function loadProjects(){try{const v=JSON.parse(localStorage.getItem('physics-studio-projects-v1')||'[]');return Array.isArray(v)?v:[];}catch{return[];}}
 function storeProject(data){try{const list=loadProjects().filter(p=>!(p.modelId===data.modelId&&p.name===data.name));list.unshift(data);localStorage.setItem('physics-studio-projects-v1',JSON.stringify(list.slice(0,80)));return true;}catch{return false;}}
 function saveDialog(){showModal('保存实验项目',`<label class="field-label" for="save-name">项目名称</label><input class="text-field" id="save-name" maxlength="100" value="${esc(state.name)}"><p class="chart-note">保存模型、范例、当前参数、时间和探究笔记。浏览器本地保存用于快速打开；下载项目文件便于备份与分享。</p><div class="modal-actions"><button class="btn" id="save-file">${ico('download')}下载项目文件</button><button class="btn primary" id="save-local">保存到我的项目</button></div>`);const collect=()=>{state.name=$('#save-name').value.trim()||state.model.title;return projectData();};$('#save-local').onclick=()=>{if(storeProject(collect())){closeModal();notify('项目已保存，可从“我的项目”打开');}else notify('浏览器未允许本地保存，请下载项目文件');};$('#save-file').onclick=()=>{const data=collect();download(`${state.model.id}-project.json`,JSON.stringify(data,null,2),'application/json');closeModal();notify('项目文件已下载');};}
 function renderProjects(){const list=loadProjects();$('#app').innerHTML=`<section class="page"><div class="eyebrow">YOUR RESEARCH SPACE</div><div class="page-heading"><div><h1>我的项目</h1><p>保存一个条件，留住一次发现。项目可以继续运行，也可以导出分享。</p></div><button class="btn" id="projects-import">${ico('upload')}导入项目</button></div>${list.length?list.map((p,i)=>`<div class="project-card"><div><div class="eyebrow">SAVED EXPERIMENT</div><h3>${esc(p.name)}</h3><p>${esc(models.find(m=>m.id===p.modelId)?.title||p.modelId)} · ${esc(new Date(p.savedAt).toLocaleString('zh-CN'))}</p></div><div class="project-actions"><button class="btn small primary" data-project-open="${i}">继续实验 ${ico('arrow')}</button><button class="icon-button" data-project-download="${i}" aria-label="下载项目">${ico('download')}</button><button class="icon-button" data-project-delete="${i}" aria-label="删除本地项目">${ico('trash')}</button></div></div>`).join(''):`<div class="empty">${ico('folder')}<h2>从一次实验开始</h2><p>在实验工作台保存项目，它就会出现在这里。</p><button class="btn primary" data-page="library">选择一个模型 ${ico('arrow')}</button></div>`}<p class="section-foot">项目保存在当前浏览器中。需要长期保留时，请下载 JSON 项目文件。</p></section>`;$('#projects-import').onclick=()=>$('#project-file').click();$$('[data-project-open]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectOpen)];openModel(p.modelId,p.preset,p);});$$('[data-project-download]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectDownload)];download(p.modelId+'-project.json',JSON.stringify(p,null,2),'application/json');});$$('[data-project-delete]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectDelete)];showModal('删除本地项目',`<p class="modal-copy">从此浏览器移除“<span data-user-content>${esc(p.name)}</span>”？已下载的项目文件不受影响。</p><div class="modal-actions"><button class="btn" data-close>取消</button><button class="btn danger" id="confirm-delete">删除项目</button></div>`);$('#confirm-delete').onclick=()=>{try{localStorage.setItem('physics-studio-projects-v1',JSON.stringify(loadProjects().filter(x=>x.id!==p.id)));closeModal();renderProjects();notify('已删除本地记录');}catch{notify('无法修改本地存储');}};});}
 function exportExhibitPhoto(){
  const model=state.model, preset=model.presets[state.preset];
  const host=document.querySelector('#sculpture-host');
  if(host?.dataset.asset!==model.id || host.dataset.ready!=='true')throw Error('模型载入后即可导出');
  const photo=window.PhysicsSculpture.photograph();
  const frameTime=Number(host.dataset.frameTime);
  const metrics=model.compute(state.params,frameTime).metrics.slice(0,4);
  const poster=document.createElement('canvas');
  const unit=photo.width/1600, margin=48;
  poster.width=photo.width;poster.height=Math.ceil(photo.height+unit*260);
  const ctx=poster.getContext('2d');
  ctx.scale(unit,unit);
  const photoHeight=photo.height/unit;
  ctx.fillStyle='#f4f4eb';ctx.fillRect(0,0,1600,poster.height/unit);
  ctx.fillStyle='#284d3e';ctx.fillRect(0,0,1600,6);
  ctx.font='34px "Songti SC", SimSun, serif';ctx.fillText(model.title,margin,76);
  ctx.textAlign='right';ctx.font='19px "Microsoft YaHei", sans-serif';ctx.fillText('大学物理  /  '+preset.name,1600-margin,74);ctx.textAlign='left';
  ctx.drawImage(photo,0,110,1600,photoHeight);
  const footer=110+photoHeight, column=(1600-2*margin)/Math.max(1,metrics.length);
  ctx.fillStyle='#bdc9bd';ctx.fillRect(0,footer,1600,1);
  metrics.forEach((m,i)=>{
   const x=margin+column*i;
   ctx.fillStyle='#526b5b';ctx.font='18px "Microsoft YaHei", sans-serif';ctx.fillText(m.label,x,footer+44,column-12);
   ctx.fillStyle='#263d33';ctx.font='29px Georgia, "Microsoft YaHei", serif';ctx.fillText(fmt(m.value)+' '+(m.unit||''),x,footer+85,column-12);
  });
  ctx.font='16px "Microsoft YaHei", sans-serif';ctx.fillStyle='#5c705f';
  ctx.fillText(window.PhysicsSceneKeys?.[model.id]?.note||'',margin,footer+126,1440);
  poster.toBlob(blob=>{
   if(!blob){notify('图像生成失败，请重试');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=model.id+'-exhibit.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),10000);closeModal();
  },'image/png');
 }
 function captureScene2D(){const canvas=$('#scene');drawModel(canvas,state.model,state.params,state.time);return window.PhysicsSceneAnnotations?.capture(canvas)||canvas.toDataURL();}
 function exportDialog(){showModal('导出当前实验',`<div class="modal-copy"><p>保存数据、图表或完整项目，便于进一步分析和课堂展示。</p></div><div class="detail-grid"><button class="btn" id="export-project-json">${ico('folder')}项目 JSON</button><button class="btn" id="export-current-csv">${ico('chart')}曲线数据 CSV</button>${state.sceneView==='3d'?'<button class="btn" id="export-exhibit-png">展品宣传图 PNG</button>':''}<button class="btn" id="export-scene-png">${ico('image')}场景图片 PNG</button><button class="btn" id="export-summary">${ico('book')}实验摘要 HTML</button></div>`);$('#export-project-json').onclick=()=>{download(state.model.id+'-project.json',JSON.stringify(projectData(),null,2),'application/json');closeModal();};$('#export-current-csv').onclick=()=>{exportCSV();closeModal();};const posterButton=$('#export-exhibit-png');if(posterButton)posterButton.onclick=()=>{try{exportExhibitPhoto();}catch(error){notify(error.message);}};$('#export-scene-png').onclick=()=>{try{const a=document.createElement('a');a.href=state.sceneView==='3d'?window.PhysicsSculpture.capture():captureScene2D();a.download=state.model.id+'-scene.png';a.click();closeModal();}catch(error){notify(error.message);}};$('#export-summary').onclick=()=>{exportReport();closeModal();};}
 function exportReport(){let snapshot;try{if(state.sceneView==='3d'){if(!window.PhysicsSculpture?.ready){notify('请在模型更新完成后导出图像。');return;}snapshot=window.PhysicsSculpture.capture();}else snapshot=captureScene2D();}catch(error){notify(error.message);return;}const m=state.model,r=safeCompute();const html=`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><title data-user-content>${esc(state.name)} · ${esc(window.PhysicsLocale?.t('实验摘要')||'实验摘要')}</title><style>body{max-width:850px;margin:45px auto;padding:0 25px;color:#23342f;font:15px/1.9 'Microsoft YaHei',sans-serif}h1{font-size:28px}h2{font-size:18px;margin-top:28px}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid #ddd;padding:9px}pre{white-space:pre-wrap;background:#f0f6f3;padding:20px}small{color:#64766d}img{max-width:100%}@media print{body{margin:15px auto}}</style><h1 data-user-content>${esc(state.name)}</h1><small>Physics Studio · ${esc(new Date().toLocaleString('zh-CN'))} · 数值模型探究</small><h2>问题与模型</h2><p>${esc(m.description)}</p><p>${esc(m.presets[state.preset].description)}</p><pre>${esc(m.formula)}</pre>${mechanismHTML(m)}<h2>参数与初始条件</h2><table><tr><th>参数</th><th>数值</th><th>单位</th></tr>${m.params.map(p=>`<tr><td>${esc(p.label)}</td><td>${esc(state.params[p.key])}</td><td>${esc(p.unit||'')}</td></tr>`).join('')}</table><p>记录时间：${fmt(state.time)} ${esc(m.timeUnit||'s')}</p><h2>模型输出</h2><table>${r.metrics.map(v=>`<tr><td>${esc(v.label)}</td><td>${esc(fmt(v.value,7))}</td><td>${esc(v.unit||'')}</td></tr>`).join('')}</table><h2>实验画面</h2><img alt="模拟场景" src="${snapshot}"><h2>探究笔记</h2><pre ${state.note?'data-user-content':''}>${esc(state.note||'尚未填写。请结合实际运行结果记录观察与解释。')}</pre><h2>模型假设</h2><ul>${m.assumptions.map(a=>`<li>${esc(a)}</li>`).join('')}</ul><p>数据来自模型计算，图中示意对象的比例与物理坐标以模型说明为准。本摘要不是实物实验记录。</p><h2>教材对应</h2><p>《物理学》第七版${m.chapter<=8?'上':'下'}册，第${m.chapter}章 ${esc(chapters[m.chapter])}。东南大学等七所工科院校编，高等教育出版社。</p><small>软件由 AI 辅助开发；当前摘要由参数与计算结果生成，笔记由使用者填写。</small></html>`;download(m.id+'-summary.html',window.PhysicsLocale?.exportHTML(html)||html,'text/html;charset=utf-8');notify('已导出可打印实验摘要');}
 function showModal(title,body){$('#modal-content').innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button class="icon-button" data-close aria-label="关闭">${ico('close')}</button></div>${body}`;if(!$('#modal').open)$('#modal').showModal();}
 function closeModal(){$('#modal').close();}
 function showSearch(){
  showModal('查找实验与范例',`<div class="library-search">${ico('search')}<input type="search" id="global-query" placeholder="输入实验、范例或物理概念" aria-label="查找模型"></div><div class="search-results" id="search-results"></div>`);
  const update=()=>{
   const results=matchedModels($('#global-query').value);
   $('#search-results').innerHTML=results.map(({model,matches})=>{
    const specific=matches.length<model.presets.length;
    return (specific?matches:[0]).map(i=>`<button class="search-result" data-open="${model.id}" data-open-preset="${i}"><span>${esc(model.title)}${specific?` · ${esc(model.presets[i].name)}`:''}</span><small>第 ${model.chapter} 章 ${ico('arrow')}</small></button>`).join('');
   }).join('')||'<p class="subtle">没有匹配的实验，请缩短关键词。</p>';
  };
  $('#global-query').oninput=update;
  update();
  $('#global-query').focus();
 }
 const offlinePanel='<section id="offline-pack" data-language-ignore><strong></strong><p role="status"></p><progress hidden aria-label="Download"></progress><button class="btn" type="button"></button></section>';
 document.addEventListener('click',e=>{
  if(!e.target.closest('[data-offline-open]'))return;
  showModal('离线演示',offlinePanel);
  window.mountOffline();
 });
 function showHelp(){showModal('第一次使用 Physics Studio',`<div class="modal-copy"><p><b>01 / 从范例开始</b><br>选择一个模型，右侧有“快速体验、对比实验、自由探究”三组预设。场景和曲线已为你配置好。</p><p><b>02 / 改变一个条件</b><br>使用滑块或输入具体数值。参数修改后从初始条件重新计算。</p><p><b>03 / 留下基准，再比较</b><br>点击“记录对比”，改变参数，查看曲线和数值的差别。</p><p><b>04 / 扫描与保存</b><br>批量扫描参数，尝试拟合；保存项目、数据、图片或实验摘要。</p><p>快捷键：<b>/</b> 搜索，<b>空格</b> 运行/暂停，<b>Esc</b> 退出演示。输入文字时快捷键不会触发。</p></div>${offlinePanel}<div class="modal-actions"><button class="btn primary" data-close>开始探索 ${ico('arrow')}</button></div>`);window.mountOffline();}
 function drawHero(t){const canvas=$('#hero-canvas');if(!canvas)return;const q=canvasSize(canvas);if(!q)return;const{ctx:c,w,h}=q;c.fillStyle='#e9efde';c.fillRect(0,0,w,h);const x=w*.76,y=h*.53,ww=w*.45,dd=h*.46;const glow=c.createRadialGradient(x,y,0,x,y,w*.48);glow.addColorStop(0,'#d1dfba');glow.addColorStop(1,'#e9efde');c.fillStyle=glow;c.fillRect(w*.38,0,w*.62,h);c.save();c.translate(x,y+dd*.5);c.scale(1,.18);const sh=c.createRadialGradient(0,0,0,0,0,ww*.6);sh.addColorStop(0,'#36532822');sh.addColorStop(1,'#36532800');c.fillStyle=sh;c.fillRect(-ww*.7,-ww*.7,ww*1.4,ww*1.4);c.restore();const z=(u,v)=>{const r=Math.hypot(u-.15,v*.8),r2=Math.hypot(u+.22,v*.8);return (Math.sin(r*19-t*.8)+Math.sin(r2*19-t*.8))*h*.025;};for(let j=0;j<39;j++){const v=j/38-0.5,v2=v+1/38;c.beginPath();for(let i=0;i<=90;i++){const u=i/90-.5,xx=x+u*ww+v*ww*.25,yy=y+v*dd-z(u,v);i?c.lineTo(xx,yy):c.moveTo(xx,yy);}for(let i=90;i>=0;i--){const u=i/90-.5;c.lineTo(x+u*ww+v2*ww*.25,y+v2*dd-z(u,v2));}c.closePath();c.fillStyle=j%3===0?'#92af6450':'#6f924e19';c.fill();c.beginPath();for(let i=0;i<=90;i++){const u=i/90-.5,xx=x+u*ww+v*ww*.25,yy=y+v*dd-z(u,v);i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.strokeStyle=j%6===0?'#bda22c80':'#4c7d2c50';c.lineWidth=j%6===0?1.3:.8;c.stroke();}for(const u of[-.22,.15]){const xx=x+u*ww,yy=y-z(u,0);c.beginPath();c.arc(xx,yy,5,0,Math.PI*2);c.fillStyle='#fdd000';c.shadowColor='#d0bd4877';c.shadowBlur=17;c.fill();c.shadowBlur=0;c.beginPath();c.arc(xx,yy,13,0,Math.PI*2);c.strokeStyle='#4c7d2c55';c.stroke();}c.fillStyle='#7f925c';c.font='italic 19px Georgia';c.fillText('ψ = ψ₁ + ψ₂',x-ww*.08,h*.18);}
 function animate(ms){if(document.hidden){state.lastFrame=0;requestAnimationFrame(animate);return;}const dt=state.lastFrame?Math.min((ms-state.lastFrame)/1000,.08):0;state.lastFrame=ms;if(state.page==='model'&&state.model){if(state.running&&!$('#modal').open&&(state.sceneView==='2d'||window.PhysicsSculpture?.available===false||(window.PhysicsSculpture?.ready&&window.PhysicsSculpture.active===state.model.id)))advanceModelTime(dt*state.speed*(state.model.timeScale||1));if(state.sceneView==='2d'||!window.PhysicsSculpture?.available)drawVisiblePlot();if(state.sceneView!=='2d')window.PhysicsSculpture?.render(state.model,state.params,state.time);if((state.lastCompute===0||(state.running&&!$('#modal').open&&state.time!==lastComputedTime))&&ms-state.lastCompute>130){state.lastCompute=ms;refreshResult();}}requestAnimationFrame(animate);}
 document.addEventListener('click',e=>{const close=e.target.closest('[data-close]');if(close){closeModal();return;}const open=e.target.closest('[data-open]');if(open){closeModal();openModel(open.dataset.open,Number(open.dataset.openPreset||0));return;}const chapter=e.target.closest('[data-chapter]');if(chapter){state.query='';go('library',Number(chapter.dataset.chapter));return;}const page=e.target.closest('button[data-page]');if(page){state.query='';go(page.dataset.page);return;}const filter=e.target.closest('[data-filter]');if(filter){go('library',filter.dataset.filter);return;}const preset=e.target.closest('[data-preset-choice]');if(preset){state.preset=Number(preset.dataset.presetChoice);$('#preset-select').value=String(state.preset);resetParams();return;}const tab=e.target.closest('[data-tab]');if(tab){state.tab=tab.dataset.tab;syncTabs();renderAnalysis();}});
 $('#project-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>2e6){notify('项目文件应小于2 MB');return;}try{const p=JSON.parse(await file.text());if(p.format!=='physics-studio'||p.version!==1||typeof p.modelId!=='string'||!p.params||typeof p.params!=='object')throw Error('项目格式不匹配');if(!models.some(m=>m.id===p.modelId))throw Error('项目引用了未知模型');p.name=String(p.name||'导入项目').slice(0,100);p.note=String(p.note||'').slice(0,30000);p.preset=Number.isInteger(p.preset)&&p.preset>=0&&p.preset<3?p.preset:0;openModel(p.modelId,p.preset,p);if(!Number.isFinite(p.time)||p.time<=state.time)notify('项目已载入，可继续运行');}catch(err){notify(`无法导入：${err.message}`);}});
 $('#csv-file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1e6){notify('CSV文件应小于1 MB');return;}try{const data=window.PhysicsAnalysis.parseCSV(await f.text());state.scan={kind:'imported',source:f.name,xLabel:data.xLabel,yLabel:data.yLabel,series:[{name:'导入数据',color:palette[0],points:data.points}],note:`外部导入：${f.name}，${data.points.length} 个点；单位和测量来源由文件提供者确定。`};state.fit=null;closeModal();state.tab='scan';syncTabs();renderAnalysis();notify(`已导入 ${data.points.length} 个数据点`);}catch(err){notify(`导入失败：${err.message}`);}});
 $('#search-button').onclick=showSearch;$('#import-button').onclick=()=>$('#project-file').click();$('#help-button').onclick=showHelp;$('#menu-button').onclick=()=>{const open=$('#sidebar').classList.toggle('open');$('#sidebar').inert=!open;$('#menu-button').setAttribute('aria-expanded',String(open));if(open)$('#close-navigation').focus();};$('#close-navigation').onclick=()=>{$('#menu-button').click();$('#menu-button').focus();};$('.brand').onclick=e=>{e.preventDefault();go('home');};$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
 document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||$('#modal').open)return;if(e.key==='/'){e.preventDefault();showSearch();}if(e.code==='Space'&&state.page==='model'&&!e.repeat&&!e.target.closest('button,a,[role=tab],[contenteditable=true]')){e.preventDefault();$('#play-toggle')?.click();}if(e.key==='Escape'&&state.presentation){$('#presentation')?.click();}});
 document.addEventListener('click',event=>{
  const jump=event.target.closest('[data-jump]');if(!jump)return;
  const target=document.getElementById(jump.dataset.jump);if(!target)return;
  target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#sidebar').classList.contains('open')){$('#menu-button').click();$('#menu-button').focus();return;}
  if(!event.target.matches('[role=tab]'))return;
  const tabs=$$('[role=tab]',event.target.closest('[role=tablist]')),i=tabs.indexOf(event.target);
  const move={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i-1+tabs.length)%tabs.length,Home:0,End:tabs.length-1};
  if(!Object.hasOwn(move,event.key))return;
  event.preventDefault();const target=tabs[move[event.key]];target.focus();target.click();
 });
 document.addEventListener('visibilitychange',()=>{state.lastFrame=0;});window.addEventListener('resize',()=>{drawPreviews();drawChart();if(state.page==='model')renderMetrics();});window.addEventListener('popstate',route);
 function route(){const hash=location.hash.slice(1).split('/');if(hash[0]==='model'&&hash[1]){const hasPreset=hash[2]==='preset'&&/^[0-2]$/.test(hash[3]||'');const preset=hasPreset?Number(hash[3]):0;
   if(state.page!=='model'||state.model?.id!==hash[1]||state.preset!==preset)openModel(hash[1],preset,null,false);}else if(['library','projects','home'].includes(hash[0])){const filter=['upper','lower'].includes(hash[1])?hash[1]:Number(hash[1])>=1&&Number(hash[1])<=16?Number(hash[1]):'all';if(state.page===hash[0]&&state.filter===filter&&document.body.dataset.page===hash[0]&&$('#app').firstElementChild)return;state.page=hash[0];state.filter=filter;render();}else{state.page='home';render();}}
 for(let i=1;i<=16;i++){const b=document.createElement('button');b.dataset.chapter=i;b.innerHTML=`<span class="chapter-num">${String(i).padStart(2,'0')}</span>${esc(chapters[i])}`;$(i<=8?'#upper-nav':'#lower-nav').append(b);}$('#nav-count').textContent=models.length;hydrateIcons();
 window.PhysicsStudio={models,state,openModel,go,sanitize,refreshResult,renderAnalysis,runScan,runFit,render,fmt,refreshLanguage(){drawChart();if(state.sceneView==='2d')drawModel($('#scene'),state.model,state.params,state.time);}};
 window.PhysicsCompatibility?.finishEntry?.();window.finishFirstView?.();
 if(!models.length){$('#app').innerHTML='<div class="loading-note">模型组件尚未加载。请完整解压软件文件夹后打开 index.html。</div>';}else route();if(new URLSearchParams(location.search).get('exhibit')==='1'&&['magnetic-orbit','photoelectric-effect'].includes(state.model?.id)&&!state.presentation)$('#presentation')?.click();requestAnimationFrame(animate);
})();

// Clicks during transfer set the actual route. The full app takes over that route.
(()=>{
 const rows=/*MODELS*/[];
 const root=document.getElementById('app');
 let en=false;
 try{en=localStorage.getItem('physics-studio.locale')==='en'}catch{}
 const t=(zh,english)=>en?english:zh;
 const title=row=>row[en?2:1];
 const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
 const style=document.createElement('style');
 style.textContent=`
 body[data-opening] .top-actions,body[data-opening] .mobile-menu,body[data-opening] .exhibition-nav,body[data-opening] .footer{visibility:hidden}
 .start-catalog{max-width:1400px;padding:32px 5%;margin:auto;color:#234536}
 .start-catalog h1{font:500 clamp(28px,3vw,46px)/1.3 var(--press-serif);margin:14px 0 28px}
 .start-catalog nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:0 24px}
 .start-catalog a{display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 0;color:#244735;text-decoration:none;border-bottom:1px solid #ccd6ca}
 .start-catalog a:hover{text-decoration:underline}
 .start-catalog small{color:#756039;font:14px Georgia,serif}
 .start-catalog img{display:block;width:100%;max-height:46vh;object-fit:contain;background:#f0f2ec}
 .start-catalog p{font-size:15px;line-height:1.6}
 `;
 function show(){
  if(window.PhysicsStudio)return;
  const parts=location.hash.slice(1).split('/');
  const row=parts[0]==='model'&&rows.find(item=>item[0]===parts[1]);
  document.body.dataset.page='home';
  root.dataset.languageIgnore='';
  if(row){
   const preset=parts[2]==='preset'&&/^[0-2]$/.test(parts[3])?parts[3]:'0';
   root.innerHTML='<section class="start-catalog"><a href="#library">'+t('← 实验目录','← Experiments')+'</a><h1>'+title(row)+'</h1><img alt="'+t('装置预览','Apparatus preview')+'" src="assets/exhibit-gallery/'+row[0]+'-p'+preset+'.webp?v=36"><p role="status">'+t('正在加载交互实验…','Loading the interactive experiment…')+'</p></section>';
  }else if(parts[0]==='library'){
   root.innerHTML='<section class="start-catalog"><a href="#home">'+t('← 展厅首页','← Home')+'</a><h1>'+t('物理实验展廊','Physics experiments')+'</h1><nav>'+rows.map((r,i)=>'<a href="#model/'+r[0]+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+title(r)+'</a>').join('')+'</nav></section>';
  }else if(parts[0]==='projects'){
   root.innerHTML='<p class="start-catalog">'+t('正在读取本机项目…','Opening saved projects…')+'</p>';
  }else{
   root.innerHTML='<div class="press-home publication-home"><section class="optical-cover"><div class="optical-art" aria-hidden="true"></div><div class="optical-title"><p class="edition">'+t('东南大学 · 物理实验数字展厅','Southeast University · Digital Physics Exhibition')+'</p><h1>'+t('大学物理<br><em>交互实验室</em>','University Physics<br><em>Interactive Laboratory</em>')+'</h1><p class="optical-intro">'+t('从力学到近代物理，探索器件、现象与定律。','Explore instruments and physical laws, from mechanics to modern physics.')+'</p><div class="cover-actions"><button data-start="library">'+t('浏览全部实验','Browse all experiments')+arrow+'</button><button data-start="model/magnetic-orbit">'+t('进入电子束实验','Open the electron-beam experiment')+arrow+'</button></div></div><div class="optical-caption">'+t('光学　／　三棱镜色散示意','Optics / Prism dispersion · illustration')+'</div></section></div>';
   root.querySelectorAll('[data-start]').forEach(button=>button.onclick=()=>{location.hash=button.dataset.start});
  }
 }
 document.head.append(style);
 document.body.dataset.opening='';
 if(en)document.documentElement.dataset.locale='en';
 addEventListener('hashchange',show);
 window.finishFirstView=()=>{
  removeEventListener('hashchange',show);
  delete document.body.dataset.opening;
  delete document.body.dataset.page;
  delete root.dataset.languageIgnore;
  style.remove();
  delete window.finishFirstView;
 };
 show();
})();

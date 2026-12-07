(() => {
 const sections=[...document.querySelectorAll('[data-section]')];
 const query=document.querySelector('#query'), chapter=document.querySelector('#chapter'), jump=document.querySelector('#jump'), dialog=document.querySelector('dialog');
 function filter(){
   const term=query.value.trim().toLocaleLowerCase(); let count=0;
   for(const section of sections){
     const matchesChapter=!chapter.value||chapter.value===section.dataset.ch;
     const examples=[...section.querySelectorAll('[data-example]')]; let visible=0;
     const matchesTitle=(section.dataset.title+' '+(window.PhysicsLocale?.t(section.dataset.title)||'')+' '+(window.PhysicsLocale?.searchText(section.dataset.id||section.id)||'')).toLocaleLowerCase().includes(term);
     for(const item of examples){
       item.hidden=!(matchesTitle||item.textContent.toLocaleLowerCase().includes(term)); if(!item.hidden)visible++;
     }
     section.hidden=!matchesChapter||!(examples.length?visible:matchesTitle);
     if(!section.hidden)count+=examples.length?visible:1;
     if(jump){const option=jump.querySelector('option[value="'+section.id+'"]');option.hidden=section.hidden;}
   }
   document.querySelector('#count').textContent=count+(jump?' 个范例':' 项实验');
   document.querySelector('.empty').hidden=!!count;
 }
 document.addEventListener('physics-studio:language',filter);query.addEventListener('input',filter);chapter.addEventListener('change',filter);
 document.querySelector('[data-clear]').onclick=()=>{query.value='';chapter.value='';filter();query.focus();};
 if(jump)jump.onchange=()=>{const section=document.getElementById(jump.value);section?.scrollIntoView();jump.value='';};
 let active;
 function setView(container,view){
   const card=container===dialog?active:container;
   const img=container.querySelector('img');
   img.src='assets/exhibit-gallery/'+card.dataset.id+'-'+view+'.webp?v=33';
   const btn=container.querySelector('[data-view="'+view+'"]');
   img.alt=card.dataset.title+' · '+btn.textContent;
   for(const b of container.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b===btn));
 }
 document.addEventListener('click',e=>{
   const view=e.target.closest('[data-view]');if(view){setView(view.closest('dialog,article'),view.dataset.view);return;}
   const photo=e.target.closest('[data-zoom]');if(!photo)return;
   active=photo.closest('[data-id]');dialog.querySelector('h2').textContent=active.dataset.title;
   dialog.querySelector('.launch').href=active.querySelector('.launch').href;
   setView(dialog,active.querySelector('[data-view][aria-pressed="true"]').dataset.view);dialog.showModal();
 });
 if(dialog)dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 filter();
})();

(() => {
 const sections=[...document.querySelectorAll('[data-section]')];
 const query=document.querySelector('#query'), chapter=document.querySelector('#chapter'), jump=document.querySelector('#jump'), dialog=document.querySelector('dialog');
 const normalize=value=>String(value||'').normalize('NFKC').trim().toLowerCase();
 const rows=sections.map(section=>{
   const examples=Array.from(section.querySelectorAll('[data-example]'),item=>({item,source:item.textContent}));
   const option=jump?.querySelector('option[value="'+section.id+'"]');
   const title=section.dataset.title;
   const summary=normalize([title,window.PhysicsEnglish?.[title],window.PhysicsLocale?.searchText(section.dataset.id||section.id)].join(' '));
   return {section,examples,option,summary};
 });
 function indexText(){
   for(const row of rows){
     row.text=row.summary+' '+normalize(window.PhysicsLocale?.t(row.section.dataset.title));
     for(const e of row.examples)e.text=normalize(e.source+' '+e.item.textContent);
   }
 }
 function filter(){
   const term=normalize(query.value);let count=0;
   for(const {section,examples,option,text} of rows){
     const matchesChapter=!chapter.value||chapter.value===section.dataset.ch;
     const matchesTitle=text.includes(term);
     let visible=0;
     for(const {item,text} of examples){
       const show=matchesTitle||text.includes(term);
       if(item.hidden===show)item.hidden=!show;
       if(show)visible++;
     }
     const show=matchesChapter&&(examples.length?visible>0:matchesTitle);
     if(section.hidden===show)section.hidden=!show;
     if(show)count+=examples.length||1;
     if(option&&option.hidden!==section.hidden)option.hidden=section.hidden;
   }
   const countBox=document.querySelector('#count');
   const label=count+(jump?' 个范例':' 项实验');
   if(countBox.dataset.value!==label){countBox.dataset.value=label;countBox.textContent=label;}
   document.querySelector('.empty').hidden=!!count;
 }
 indexText();
 document.addEventListener('physics-studio:language',()=>{indexText();filter()});
 query.addEventListener('input',filter);chapter.addEventListener('change',filter);
 document.querySelector('[data-clear]').onclick=()=>{query.value='';chapter.value='';filter();query.focus();};
 if(jump)jump.onchange=()=>{const section=document.getElementById(jump.value);section?.scrollIntoView();jump.value='';};
 let active;
 function setView(container,view){
   const card=container===dialog?active:container;
   const img=container.querySelector('img');
   img.src='assets/exhibit-gallery/'+card.dataset.id+'-'+view+'.webp?v=36';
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

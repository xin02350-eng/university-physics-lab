const {pw,base,chrome}=require('./config.cjs');
const assert=require('node:assert/strict');
(async()=>{
 for(const type of ['chromium','webkit','firefox']){
  const b=await pw[type].launch(type==='chromium'&&chrome?{executablePath:chrome}:{});
  try{
   const p=await b.newPage({viewport:type==='webkit'?{width:390,height:844}:{width:1366,height:768}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
   p.setDefaultTimeout(12000);
   await p.goto(base+'#library');
   const cards=p.locator('#library-cards .model-card');
   assert.equal(await cards.count(),48);
   await p.evaluate(()=>window.firstCard=document.querySelector('.model-card'));
   await p.fill('#library-query','电子');
   assert(await cards.count()>0&&await cards.count()<48);
   await p.evaluate(()=>window.savedPage=document.querySelector('.collection-page'));
   await cards.first().click();
   await p.waitForFunction(()=>PhysicsStudio.state.page==='model');
   await p.evaluate(()=>document.querySelector('#back-to-collection').click());
   assert(await p.evaluate(()=>savedPage===document.querySelector('.collection-page')&&document.querySelector('#library-query').value==='电子'));
   await p.click('#language-toggle');
   await p.fill('#library-query','');
   assert(await p.evaluate(()=>firstCard===document.querySelector('.model-card')));
   await p.waitForFunction(()=>!/[一-龥]/.test(firstCard.querySelector('h3').innerText));
   await p.click('[data-catalog-layout="examples"]');
   assert.equal(await p.locator('#library-cards a').count(),144);
   await p.click('[data-catalog-layout="cards"]');
   await p.fill('#library-query','zz-no-match-zz');
   await p.click('#clear-catalog');
   assert.equal(await cards.count(),48);
   await p.evaluate(async()=>{
    const imgs=[...document.querySelectorAll('.spatial-preview')];
    for(const img of imgs){
     if(img.complete&&img.naturalWidth)continue;
     img.scrollIntoView({block:'center'});
     await new Promise((ok,no)=>{
      const t=setTimeout(()=>no(Error('Missing '+img.outerHTML)),6000);
      function check(){if(img.complete&&img.naturalWidth){clearTimeout(t);ok()}else requestAnimationFrame(check)}
      check();
     });
    }
   });
   assert.equal(await p.locator('#library-cards img[src]').count(),48);
   for(const f of ['48-model-review.html','experiment-examples.html']){
    await p.goto(new URL(f,base).href);
    await p.waitForSelector('#language-toggle');
    const visible=p.locator('[data-section]:not([hidden])');
    assert.equal(await visible.count(),48);
    await p.selectOption('#chapter','1');
    const chapterCount=await visible.count();assert(chapterCount>0&&chapterCount<48);
    await p.fill('#query','zz-no-match-zz');assert.equal(await visible.count(),0);
    await p.click('[data-clear]');assert.equal(await visible.count(),48);
    await p.click('#language-toggle');
    if(f.startsWith('48')){
     await p.locator('article [data-view="detail"]').first().click();
     await p.locator('[data-zoom]').first().click();
     await p.waitForFunction(()=>document.querySelector('dialog[open] img')?.naturalWidth>0);
     await p.click('dialog [data-close]');
    }else assert.equal(await p.locator('[data-example]:not([hidden])').count(),144);
   }
   assert.deepEqual(errors,[]);console.log(type,'PASS');
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});

const {pw,base,chrome}=require('./config.cjs'),assert=require('assert/strict');
(async()=>{
 const b=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  const ctx=await b.newContext({viewport:{width:1366,height:768}});
  const errors=[];
  let p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);
  await p.click('[data-offline-open]');
  let corrupt=true,attempts=0;
  await p.route('**/assets/models/rc-circuit.glb.p3*',r=>{
   if(!corrupt)return r.continue();
   attempts++;
   return r.fulfill({status:200,body:'incomplete'});
  });
  await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack progress').value>5);
  await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('暂停'));
  await p.reload();
  await p.click('[data-offline-open]');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已暂停'));
  await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已准备好')||document.querySelector('#offline-pack p').innerText.includes('未能完成'),null,{timeout:180000});
  assert.equal(attempts,2);
  assert((await p.innerText('#offline-pack p')).includes('未能完成'));
  assert.equal(await p.evaluate(async()=>!!await caches.match(new URL('offline-active',location.href))),false);
  corrupt=false;
  await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已准备好'),null,{timeout:45000});
  console.log('verified recovery PASS');
  assert((await p.innerText('#offline-pack p')).includes('已准备好'));
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForFunction(()=>window.PhysicsStudio?.models.length===48);
  await p.click('.cover-actions [data-open]');
  await p.waitForFunction(()=>PhysicsSculpture.ready&&PhysicsSculpture.active==='magnetic-orbit');
  await p.reload();await p.waitForFunction(()=>window.PhysicsSculpture?.ready&&PhysicsSculpture.active==='magnetic-orbit');
  console.log('offline reload PASS');
  await p.close();p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'#model/rc-circuit');
  await p.waitForFunction(()=>window.PhysicsSculpture?.ready&&PhysicsSculpture.active==='rc-circuit');
  await p.click('button[data-scene-view="2d"]');
  assert(await p.locator('#scene').isVisible());
  await p.click('#language-toggle');
  assert.equal(await p.evaluate(()=>PhysicsLocale.locale),'en');
  for(const name of ['48-model-review.html','experiment-examples.html']){
   await p.goto(new URL(name,base).href);
   await p.waitForFunction(()=>document.querySelector('[data-section] img')?.naturalWidth>0);
   assert.equal(await p.locator('[data-section]').count(),48);
   await p.fill('#query','zz-no-match-zz');
   assert.equal(await p.locator('[data-section]:visible').count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log('offline new tab, RC, 2D, English and galleries PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

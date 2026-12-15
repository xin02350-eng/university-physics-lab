const {pw,chrome,base}=require('./config.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#model/rc-circuit');
  await page.waitForFunction(()=>window.PhysicsSculpture?.ready&&document.querySelector('#sculpture-host')?.dataset.ready==='true');
  const before=await page.evaluate(()=>{
   window.labels=document.querySelector('.precision-label-layer');
   return {camera:PhysicsSculpture.cameraState,time:PhysicsStudio.state.time,metrics:PhysicsStudio.state.result.metrics};
  });
  await page.click('#language-toggle');
  await page.waitForFunction(()=>PhysicsLocale.locale==='en'&&PhysicsSculpture.ready);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert(await page.evaluate(()=>labels&&labels===document.querySelector('.precision-label-layer')));
  const after=await page.evaluate(()=>({camera:PhysicsSculpture.cameraState,time:PhysicsStudio.state.time,metrics:PhysicsStudio.state.result.metrics}));
  assert.deepEqual(after,before);
  await page.click('[data-scene-view="2d"]');
  await page.waitForTimeout(300);
  await page.evaluate(()=>{
   window.drawCount=0;
   const c=document.querySelector('#scene').getContext('2d'),clear=c.clearRect.bind(c);
   c.clearRect=(...args)=>{drawCount++;return clear(...args)};
  });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>drawCount),0);
  await page.setViewportSize({width:1130,height:780});
  await page.waitForFunction(()=>drawCount>0);
  const resized=await page.evaluate(()=>drawCount);
  await page.click('#play-toggle');
  await page.waitForFunction(n=>drawCount>n+3&&PhysicsStudio.state.time>0,resized);
  assert.deepEqual(errors,[]);
  console.log('PASS language reuse, paused plot, resize and playback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

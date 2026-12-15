const {pw,base,chrome}=require('./config.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  let release;
  const held=new Promise(resolve=>release=resolve);
  await p.route('**/exhibit.js?*',async route=>{await held;await route.continue()});
  await p.goto(base,{waitUntil:'commit'});
  await p.click('[data-start="library"]');
  assert.equal(await p.locator('#app nav a').count(),48);
  await p.click('#app a[href="#model/photoelectric-effect"]');
  await p.waitForSelector('.start-catalog img');
  assert(await p.evaluate(()=>!window.PhysicsStudio));
  release();
  await p.waitForFunction(()=>window.PhysicsSculpture?.ready&&PhysicsSculpture.active==='photoelectric-effect');
  assert.equal(await p.locator('.start-catalog').count(),0);
  const host=p.locator('#sculpture-host');
  const size=()=>host.locator('canvas').first().evaluate(c=>[c.width,c.height]);
  const initial=await size();
  await p.waitForTimeout(2000);
  const scale=await host.getAttribute('data-motion-scale');
  assert(+scale>0&&+scale<=1);
  assert.deepEqual(await size(),initial);
  const rect=await host.boundingBox();
  const before=await p.evaluate(()=>PhysicsSculpture.cameraState);
  await p.mouse.move(rect.x+rect.width*.53,rect.y+rect.height*.52);
  await p.mouse.down();
  await p.mouse.move(rect.x+rect.width*.63,rect.y+rect.height*.56,{steps:15});
  await p.mouse.up();
  assert.notDeepEqual(await p.evaluate(()=>PhysicsSculpture.cameraState),before);
  await p.click('#play-toggle');
  await p.waitForFunction(()=>!PhysicsStudio.state.running&&document.querySelector('#sculpture-host').dataset.motionScale==='1');
  const pixels=await p.evaluate(async()=>{
   const image=new Image();image.src=PhysicsSculpture.capture();await image.decode();
   return [image.width,image.height];
  });
  assert.deepEqual(pixels,initial);
  assert.deepEqual(errors,[]);
  console.log('PASS early selection, camera drag, restored full capture',scale,pixels);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

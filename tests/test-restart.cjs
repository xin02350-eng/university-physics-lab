const {pw,base,chrome,out}=require('./config.cjs');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const profile=fs.mkdtempSync(path.join(out,'restart-'));
const launch=()=>pw.chromium.launchPersistentContext(profile,{headless:true,...(chrome?{executablePath:chrome}:{})});
(async()=>{
 let ctx=await launch();
 try{
  let p=await ctx.newPage();
  const files=[];
  p.on('request',r=>{if(r.headers()['x-lab-prepare'])files.push(new URL(r.url()).pathname)});
  await p.route('**/offline/gallery-00.bin*',async route=>{
   const response=await route.fetch();
   const bytes=await response.body();bytes[12]^=1;
   await route.fulfill({response,body:bytes});
  });
  await p.goto(base);await p.click('[data-offline-open]');await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已准备好'),null,{timeout:120000});
  const pictures=files.filter(f=>/\/(precision-previews|exhibit-gallery)\//.test(f));
  assert.equal(pictures.length,1);
  assert.equal(files.filter(f=>f.endsWith('.bin')).length,12);
  console.log('Corrected one picture',pictures);
  await ctx.close();
  ctx=await launch();await ctx.setOffline(true);p=await ctx.newPage();
  await p.goto(base+'#model/magnetic-orbit');
  await p.waitForFunction(()=>window.PhysicsSculpture?.ready&&PhysicsSculpture.active==='magnetic-orbit');
  await p.goto(new URL('48-model-review.html',base).href);
  await p.waitForFunction(()=>document.querySelector('[data-zoom] img')?.naturalWidth>0);
  await p.locator('[data-zoom]').first().click();
  await p.click('dialog [data-view="detail"]');
  await p.waitForFunction(()=>document.querySelector('dialog img').src.includes('detail')&&document.querySelector('dialog img').naturalWidth>0);
  console.log('PASS offline after full browser restart, interactive model and detail view');
  await ctx.setOffline(false);
  await p.goto(base);
  await p.click('[data-offline-open]');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已准备好'));
  const downloads=[];
  p.on('request',r=>{if(r.headers()['x-lab-prepare'])downloads.push(new URL(r.url()).pathname)});
  await p.evaluate(async()=>{
   const scope=(await navigator.serviceWorker.ready).scope;
   const pack=await (await caches.match(scope+'offline-active',{cacheName:'lab-offline-meta:'+scope})).json();
   const store=await caches.open(pack.name);
   await store.delete(scope+'assets/exhibit-gallery/rc-circuit-p0.webp');
  });
  await p.keyboard.press('Escape');
  await p.click('[data-offline-open]');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('缺少'));
  await p.click('#offline-pack button');
  await p.waitForFunction(()=>document.querySelector('#offline-pack p').innerText.includes('已准备好'));
  assert.equal(downloads.length,2);
  assert(downloads[1].endsWith('rc-circuit-p0.webp'));
  console.log('PASS sparse repair: manifest + missing picture only');
 }finally{await ctx.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

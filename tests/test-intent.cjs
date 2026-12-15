const {pw,chrome,base}=require('./config.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try {
  for(const mode of ['hover','keyboard','save','slow','touch']){
   const page=await browser.newPage({viewport:{width:1366,height:850},hasTouch:mode==='touch'});
   const requests=[],errors=[];
   page.on('request',r=>{if(/\.glb|sculpture.*js/.test(r.url()))requests.push(r.url())});
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(mode=>{
    Object.defineProperty(navigator,'connection',{value:{saveData:mode==='save',effectiveType:'4g',downlink:mode==='slow'?1:10}});
    window.gpuCount=0;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...args){if(/webgl/.test(t))gpuCount++;return get.call(this,t,...args)};
   },mode);
   await page.goto(base);
   const button=page.locator('.cover-actions [data-open]');
   if(mode==='hover')await button.hover();else await button.focus();
   await page.waitForTimeout(650);
   assert.equal(await page.evaluate(()=>gpuCount),0);
   assert.equal(await page.evaluate(()=>PhysicsStudio.state.page),'home');
   console.log(mode,requests.length);
   if(mode==='save'||mode==='slow'||mode==='touch')assert.equal(requests.length,0);
   else{
    assert.equal(requests.length,2);
    await button.click();
    await page.waitForFunction(()=>PhysicsSculpture.ready);
    assert.equal(requests.length,2);
    const field=page.locator('[data-museum-param="field"]');
    const box=await field.boundingBox();
    await page.mouse.move(box.x+box.width*.32,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.94,box.y+box.height/2,{steps:24});
    await page.mouse.up();
    await page.waitForFunction(()=>PhysicsSculpture.ready&&document.querySelector('#sculpture-host').dataset.ready==='true');
    assert(await page.evaluate(()=>{
     const s=PhysicsStudio.state;
     return s.params.field>25&&s.params.field===Number(document.querySelector('[data-museum-param="field"]').value)
      &&Number(document.querySelector('[data-museum-reading]').innerText)===Number(s.model.compute(s.params,s.time).metrics[0].value.toPrecision(4))
      &&!document.querySelector('[data-adjusting]')&&PhysicsSculpture.capture().startsWith('data:image/png');
    }));
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

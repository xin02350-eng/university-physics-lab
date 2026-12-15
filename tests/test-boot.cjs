const {pw,chrome,base}=require('./config.cjs'),assert=require('assert/strict');
(async()=>{
 const b=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  for(const mode of ['js','css','both','persistent','partial']){
   const p=await b.newPage(),counts={js:0,css:0};
   await p.route(/\/exhibit\.(css|js)\?/,r=>{
    const kind=new URL(r.request().url()).pathname.split('.').pop();
    counts[kind]++;
    if(mode==='partial'&&kind==='js')return r.fulfill({contentType:'text/javascript',body:'window.starts=(window.starts||0)+1;throw Error("partial")'});
    if((mode==='persistent'&&kind==='js')||((mode===kind||mode==='both')&&counts[kind]===1))return r.fulfill({status:503,body:''});
    return r.continue();
   });
   await p.goto(base);
   if(mode==='partial'||mode==='persistent'){
    await p.locator('#startup-reload').waitFor({timeout:5000});
    assert.equal(counts.js,mode==='partial'?1:2);
    if(mode==='partial')assert.equal(await p.evaluate(()=>window.starts),1);
   }else{
    await p.locator('.cover-actions [data-open]').waitFor({timeout:5000});
    assert(await p.evaluate(()=>PhysicsStudio.models.length===48&&!document.querySelector('.shell').inert));
    await p.click('.cover-actions [data-page="library"]',{timeout:3000});
    assert.equal(await p.evaluate(()=>PhysicsStudio.state.page),'library');
    for(const k of ['css','js'])assert.equal(counts[k],mode===k||mode==='both'?2:1);
   }
   console.log(mode,counts);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

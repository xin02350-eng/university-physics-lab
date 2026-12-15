const {pw,base,chrome}=require('./config.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  for(const id of ['magnetic-orbit','rc-circuit','photoelectric-effect','rotating-coil']){
   const p=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
   p.setDefaultTimeout(25000);
   const errors=[],models=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.url().includes('.glb'))models.push(r.url())});
   await p.addInitScript(()=>{
    const fetchReal=window.fetch;
    window.fetch=async(url,options)=>{
     const res=await fetchReal(url,options);
     if(!String(url).includes('.glb.p4'))return res;
     const data=new Uint8Array(await res.arrayBuffer());
     const spec=Object.values(PhysicsCompatibility.streams).find(s=>s.size===data.length);
     return new Response(new ReadableStream({start(c){
      c.enqueue(data.slice(0,spec.first));
      window.finishTransfer=()=>{c.enqueue(data.slice(spec.first));c.close()};
     }}));
    };
   });
   await p.goto(base+'#model/'+id);
   await p.waitForFunction(()=>document.querySelector('#sculpture-host')?.dataset.precision==='refining'&&PhysicsSculpture.ready);
   const canvas=p.locator('#sculpture-host canvas').first();
   const state=()=>p.evaluate(()=>({camera:PhysicsSculpture.cameraState,params:PhysicsStudio.state.params,time:PhysicsStudio.state.time}));
   const start=await state();
   await canvas.press('ArrowRight');
   const rotated=await state();
   assert.notDeepEqual(rotated.camera,start.camera);
   await p.evaluate(()=>{window.previousCanvas=document.querySelector('#sculpture-host canvas');finishTransfer()});
   await p.waitForFunction(()=>document.querySelector('#sculpture-host').dataset.precision==='full');
   assert.deepEqual(await state(),rotated);
   assert(await p.evaluate(()=>previousCanvas===document.querySelector('#sculpture-host canvas')&&PhysicsSculpture.capture().startsWith('data:image/png')));
   assert.equal(models.length,1);assert.deepEqual(errors,[]);
   console.log('PASS before and after refinement',id);await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

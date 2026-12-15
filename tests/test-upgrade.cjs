const {pw,chrome,base,root}=require('./config.cjs');
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  for(const mode of ['cached-v44','cached-v47','damaged-v44','no-native-gzip']){
   const p=await browser.newPage();
   if(mode==='no-native-gzip')await p.addInitScript(()=>{window.DecompressionStream=undefined});
   await p.goto(base);
   const requests=[];
   p.on('request',r=>{if(r.url().includes('.glb'))requests.push(new URL(r.url()).pathname)});
   if(mode!=='no-native-gzip'){
    const bytes=mode==='damaged-v44'?'AA==':fs.readFileSync(path.join(root,'assets/models/rc-circuit.glb.'+(mode==='cached-v47'?'p2':'p1'))).toString('base64');
    await p.evaluate(async([data,format])=>{
     const url=PrecisionManifest['rc-circuit'].url.replace('.glb','.glb.'+format);
     await (await caches.open('physics-models-p1')).put(url,new Response(Uint8Array.from(atob(data),c=>c.charCodeAt(0))));
    },[bytes,mode==='cached-v47'?'p2':'p1']);
   }
   await p.evaluate(()=>PhysicsStudio.openModel('rc-circuit'));
   await p.waitForFunction(()=>PhysicsSculpture.ready&&document.querySelector('#sculpture-host').dataset.ready==='true');
   assert.equal(requests.length,mode.startsWith('cached-')?0:1);
   if(requests.length)assert(requests[0].endsWith(mode==='damaged-v44'?'.glb':'.glb.p3'));
   assert.deepEqual(await p.evaluate(()=>PhysicsSculpture.errors),[]);
   console.log(mode,'PASS');await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

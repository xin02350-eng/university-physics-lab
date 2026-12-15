const {pw,chrome,base,root}=require('./config.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const models=path.join(root,'assets/models');
const files=fs.readdirSync(models).filter(f=>f.endsWith('.glb'));
assert.equal(files.length,48);
for(const file of files){
 const src=fs.readFileSync(path.join(models,file));
 const packed=zlib.zstdDecompressSync(fs.readFileSync(path.join(models,file+'.p3')));
 const restored=Buffer.from(packed),n=packed.readUInt32LE(12);
 const manifest=JSON.parse(src.toString('utf8',20,20+n));
 for(const entry of manifest.accessors){
  const view=manifest.bufferViews[entry.bufferView];
  const offset=28+n+(view.byteOffset||0);
  const size=entry.componentType===5126?4:2;
  const fields=view.byteLength/size/entry.count;
  const sums=new Array(fields).fill(0);
  for(let i=0;i<entry.count;i++)for(let f=0;f<fields;f++){
   let diff=0;
   for(let k=size-1;k>=0;k--)diff=diff*256+packed[offset+(size*f+k)*entry.count+i];
   sums[f]=(sums[f]+diff)%(256**size);
   restored.writeUIntLE(sums[f],offset+size*(i*fields+f),size);
  }
 }
 assert.equal(sha(restored),sha(src),file);
}
console.log('48 lossless round trips');
(async()=>{
 const browser=await pw.chromium.launch(chrome?{executablePath:chrome}:{});
 try{
  const p=await browser.newPage();
  const requests=[],errors=[];
  p.on('request',r=>requests.push(r.url()));
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);
  assert(!requests.some(u=>/sculpture.*js|\.glb/.test(u)));
  await p.click('.cover-actions [data-open]');
  await p.waitForFunction(()=>PhysicsSculpture.ready);
  const url=requests.find(u=>/magnetic-orbit\.glb\.p[34]/.test(u));
  assert(url);
  await p.waitForFunction(async u=>!!(await caches.match(u)),url);
  await p.reload();
  await p.waitForFunction(()=>PhysicsSculpture.ready);
  assert.equal(requests.filter(u=>u.includes('magnetic-orbit.glb')).length,1);
  assert.deepEqual(errors,[]);
  console.log('Warm reload without model network transfer');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

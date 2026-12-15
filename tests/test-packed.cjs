const {pw,chrome,base,root}=require('./config.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const models=path.join(root,'assets/models');
const files=fs.readdirSync(models).filter(f=>f.endsWith('.glb'));
assert.equal(files.length,48);
for(const file of files){
 const src=fs.readFileSync(path.join(models,file));
 const packed=zlib.gunzipSync(fs.readFileSync(path.join(models,file+'.p1')));
 const restored=Buffer.from(packed),n=packed.readUInt32LE(12);
 for(const v of JSON.parse(packed.toString('utf8',20,20+n)).bufferViews){
  const start=28+n+(v.byteOffset||0),stride=v.target===34963?2:4;
  if(v.byteLength%stride)continue;
  const count=v.byteLength/stride;
  for(let i=0;i<v.byteLength;i++)restored[start+i]=packed[start+(i%stride)*count+Math.floor(i/stride)];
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
  const url=requests.find(u=>u.includes('magnetic-orbit.glb.p1'));
  assert(url);
  await p.waitForFunction(async u=>!!(await caches.match(u)),url);
  await p.reload();
  await p.waitForFunction(()=>PhysicsSculpture.ready);
  assert.equal(requests.filter(u=>u.includes('magnetic-orbit.glb')).length,1);
  assert.deepEqual(errors,[]);
  console.log('Warm reload without model network transfer');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

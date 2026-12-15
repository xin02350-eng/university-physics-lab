// Reversible byte-plane transform. Never quantize geometry or modify the GLB.
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const dir=path.join(__dirname,'assets/models');
let raw=0,packed=0;
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.glb'))){
 const b=fs.readFileSync(path.join(dir,file)),n=b.readUInt32LE(12),start=28+n;
 const j=JSON.parse(b.toString('utf8',20,20+n)),dst=Buffer.from(b);
 for(const v of j.bufferViews){
  const a=start+(v.byteOffset||0),len=v.byteLength;
  const stride=v.target===34963?2:4;
  if(len%stride)continue;
  let k=a;
  for(let c=0;c<stride;c++)for(let i=c;i<len;i+=stride)dst[k++]=b[a+i];
 }
 const data=zlib.gzipSync(dst,{level:9});
 fs.writeFileSync(path.join(dir,file+'.p1'),data);
 raw+=b.length;packed+=data.length;
 if(file.startsWith('magnetic'))console.log(file,b.length,data.length);
}
console.log({raw,packed});

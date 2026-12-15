// Reversible byte-plane transform. Never quantize geometry or modify the GLB.
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const dir=path.join(__dirname,'assets/models');
let raw=0,packed=0;
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.glb'))){
 const b=fs.readFileSync(path.join(dir,file)),n=b.readUInt32LE(12),start=28+n;
 const j=JSON.parse(b.toString('utf8',20,20+n)),dst=Buffer.from(b);
 // Separate each component, then delta-code its exact integer bit pattern.
 // No floating-point math or mesh simplification is involved.
 const seen=new Set();
 for(const acc of j.accessors){
  const v=j.bufferViews[acc.bufferView];
  const width=acc.componentType===5123?2:4;
  const lanes={SCALAR:1,VEC2:2,VEC3:3}[acc.type];
  const stride=width*lanes,offset=start+(v.byteOffset||0);
  if(![5123,5126].includes(acc.componentType)||!lanes||v.byteStride||acc.byteOffset||
     seen.has(v)||acc.count*stride!==v.byteLength||offset+v.byteLength>b.length)
   throw Error('Unsupported accessor in '+file);
  seen.add(v);
  for(let lane=0;lane<lanes;lane++){
   let last=0;
   for(let i=0;i<acc.count;i++){
    const word=b.readUIntLE(offset+i*stride+lane*width,width);
    const delta=word-last;
    last=word;
    for(let byte=0;byte<width;byte++)
     dst[offset+(lane*width+byte)*acc.count+i]=delta>>>(8*byte);
   }
  }
 }
 const data=zlib.zstdCompressSync(dst,{params:{[zlib.constants.ZSTD_c_compressionLevel]:15}});
 fs.writeFileSync(path.join(dir,file+'.p3'),data);
 raw+=b.length;packed+=data.length;
 if(file.startsWith('magnetic'))console.log(file,b.length,data.length);
}
console.log({raw,packed});

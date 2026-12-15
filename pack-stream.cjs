// Two Zstd frames in one HTTP response. The second restores every omitted bit.
const fs=require('fs'),z=require('zlib'),crypto=require('crypto'),path=require('path');
const metadata={};
const compress=b=>z.zstdCompressSync(b,{params:{[z.constants.ZSTD_c_compressionLevel]:15}});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const id of ['magnetic-orbit','photoelectric-effect','rc-circuit','rotating-coil']){
 const file=path.join(__dirname,'assets/models',id+'.glb');
 const src=fs.readFileSync(file),n=src.readUInt32LE(12),json=JSON.parse(src.toString('utf8',20,n+20));
 const head=Buffer.from(src),lo=Buffer.alloc(src.length),packed=Buffer.from(src);
 const bits=new Map();
 for(const mesh of json.meshes)for(const p of mesh.primitives){
  bits.set(p.attributes.NORMAL,15);
  // Only the decorative copper winding positions are refined. All collision
  // surfaces, anchors, calibrated dimensions and indices are exact from frame one.
  if(/^(Continuous layered Helmholtz winding|Resistive winding)/.test(mesh.name))bits.set(p.attributes.POSITION,9);
 }
 for(const [k,acc] of json.accessors.entries()){
  const v=json.bufferViews[acc.bufferView],off=28+n+(v.byteOffset||0),w=acc.componentType===5123?2:4;
  const lanes=v.byteLength/w/acc.count,mask=(1<<(bits.get(k)||0))-1;
  for(let l=0;l<lanes;l++){
   let last=0;
   for(let i=0;i<acc.count;i++){
    const a=off+(i*lanes+l)*w,word=src.readUIntLE(a,w),value=(word&~mask)>>>0;
    head.writeUIntLE(value,a,w);
    for(let j=0;j<w;j++){
     const b=off+(l*w+j)*acc.count+i;
     packed[b]=(value-last)>>>(j*8);lo[b]=(word&mask)>>>(j*8);
    }
    last=value;
   }
  }
 }
 const prefix=compress(packed),suffix=compress(lo);
 const bytes=Buffer.concat([prefix,suffix]);
 metadata[id]={first:prefix.length,size:bytes.length,sha256:hash(head),digest:hash(bytes)};
 fs.writeFileSync(file+'.p4',bytes);
 console.log(id,prefix.length,bytes.length,fs.statSync(file+'.p3').size);
}
fs.writeFileSync(path.join(__dirname,'stream-files.json'),JSON.stringify(metadata,null,2)+'\n');

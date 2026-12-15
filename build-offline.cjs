const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname,files=new Map();
function add(url){
 const name=url.split('?')[0];
 if(files.has(name))return;
 const bytes=fs.readFileSync(path.join(root,name));
 files.set(name,{url,bytes:bytes.length,sha:crypto.createHash('sha256').update(bytes).digest('hex')});
}
module.exports=function(revision){
 files.clear();
 for(const file of ['index.html','48-model-review.html','experiment-examples.html']){
  add(file);
  const html=fs.readFileSync(path.join(root,file),'utf8');
  for(const match of html.matchAll(/(?:src|href)="([\w.-]+\.(?:css|js)\?v=[\w-]+)"/g))add(match[1]);
 }
 for(const engine of ['sculpture.js','sculpture-legacy.js'])add(engine+'?v='+revision);
 for(const name of ['lab.svg','assets/optical-cover.webp','assets/seu-emblem-preview.jpg','assets/seu-emblem.jpg','assets/press-rings.webp','assets/press-spring.webp','assets/press-detector.webp'])add(name);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'precision-assets.js'),'utf8').match(/PrecisionManifest=(.+?);[\r\n]/)[1]);
 for(const {url} of Object.values(manifest))add(url.replace(/^\.\//,'').replace('.glb','.glb.p2'));
 for(const folder of ['precision-previews','exhibit-gallery']){
  for(const file of fs.readdirSync(path.join(root,'assets',folder)).sort())if(/\.(jpg|webp)$/.test(file))add('assets/'+folder+'/'+file);
 }
 const items=[...files.values()];
 const id=crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex').slice(0,20);
 fs.writeFileSync(path.join(root,'offline-files.json'),JSON.stringify({id,revision,items})+'\n');
 console.log('Offline pack:',items.length,'files,',items.reduce((sum,x)=>sum+x.bytes,0),'bytes');
};

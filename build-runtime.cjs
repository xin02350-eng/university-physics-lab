const fs=require('fs'),path=require('path'),crypto=require('crypto'),esbuild=require('esbuild');
const root=__dirname;
function packageRoot(name){let dir=path.dirname(require.resolve(name));while(!fs.existsSync(path.join(dir,'package.json'))){const up=path.dirname(dir);if(up===dir)throw Error('Package root not found: '+name);dir=up;}return dir;}
async function bundle(threeRoot,id,file){
 const result=await esbuild.build({entryPoints:[path.join(root,'src/precision-renderer.js')],bundle:true,minify:true,format:'iife',platform:'browser',target:'es2020',legalComments:'inline',write:false,nodePaths:require.resolve.paths('three'),banner:{js:'(window.PhysicsRendererExecution||(window.PhysicsRendererExecution={}))["'+id+'"]=true;'},plugins:[{name:'pinned-three',setup(build){build.onResolve({filter:/^three(?:\/|$)/},args=>({path:args.path==='three'?path.join(threeRoot,'build/three.module.js'):args.path.startsWith('three/addons/')?path.join(threeRoot,'examples/jsm',args.path.slice(13)):path.join(threeRoot,args.path.slice(6))}));}}]});
 return{file,data:result.outputFiles[0].contents};
}
(async()=>{
 const modern=process.env.PHYSICS_MODERN_THREE||packageRoot('three'),legacy=process.env.PHYSICS_LEGACY_THREE||packageRoot('three-legacy');
 for(const [folder,expected]of[[modern,'0.187.0'],[legacy,'0.162.0']])if(JSON.parse(fs.readFileSync(path.join(folder,'package.json'),'utf8')).version!==expected)throw Error('Unexpected Three.js version');
 const outputs=await Promise.all([bundle(modern,'187','sculpture.js'),bundle(legacy,'162','sculpture-legacy.js')]);
 const files=require('./entry-files.json');
 const read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const source=files.js.filter(f=>f!=='graphics-runtime.js').map(read).join('\n;\n');
 const registry=JSON.parse(read('precision-assets.js').match(/PrecisionManifest=(.+?);[\r\n]/)[1]);
 const paths=Object.fromEntries(Object.entries(registry).map(([id,v])=>[id,v.url]));
 const earlySource=read('compatibility.js')+'\n;'+read('graphics-runtime.js')
  .replace('/*stream-files*/{}',read('stream-files.json')).replace('/*asset-urls*/{}',JSON.stringify(paths));
 const early=(await esbuild.transform(earlySource,{charset:'utf8',minify:true,target:'es2020'})).code;
 const js=(await esbuild.transform(source,{charset:'utf8',minifyWhitespace:true,minifyIdentifiers:true,target:'es2020',legalComments:'inline'})).code;
 const catalogue=(await esbuild.transform(files.catalogue.map(read).join('\n;\n'),{charset:'utf8',minifyWhitespace:true,minifyIdentifiers:true,target:'es2020',legalComments:'inline'})).code;
 new (require('node:vm').Script)(catalogue);
 outputs.push({file:'collection.js',data:Buffer.from(catalogue)});
 const css=files.css.map(read).join('\n');
 // Preserve classic-script globals and existing CSS cascade.
 new (require('node:vm').Script)(js);
 outputs.push({file:'exhibit.js',data:Buffer.from(js)},{file:'exhibit.css',data:Buffer.from(css)});
 const digest=data=>crypto.createHash('sha256').update(data).digest('hex').slice(0,12);
 const revision=digest(Buffer.concat(outputs.slice(0,2).map(o=>Buffer.from(o.data))));
 for(const o of outputs)fs.writeFileSync(path.join(root,o.file),o.data);
 for(const name of ['index.html','48-model-review.html','experiment-examples.html']){
  const file=path.join(root,name);
  const html=read(name)
   .replace(/<!--entry-loader-->[\s\S]*?<!--end-loader-->/,()=>'<!--entry-loader--><script>'+early+'</script><!--end-loader-->')
   .replace(/<!--start-view-->[\s\S]*?<!--end-view-->/,()=>'<!--start-view-->'+require('./build-start.cjs')(read)+'<!--end-view-->')
   .replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")([\w./-]+\.(?:js|css))(?:\?[^"]*)?("[^>]*>)/g,(_,a,f,b)=>a+f+'?v='+digest(fs.readFileSync(path.join(root,f)))+b)
   .replace(/window\.PhysicsGraphicsRevision="[^"]*"/,'window.PhysicsGraphicsRevision="50-'+revision+'"');
  fs.writeFileSync(file,html);
 }
 require('./build-offline.cjs')('50-'+revision);
 console.log('COMPATIBILITY_BUILD',JSON.stringify({revision,files:outputs.map(o=>({file:o.file,bytes:o.data.length}))}));
})().catch(e=>{console.error(e.message);process.exitCode=1});

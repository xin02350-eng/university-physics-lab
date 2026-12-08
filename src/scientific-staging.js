/* Values printed over the authored reference panels come from the same
 * analytical state as the population/composition display. */
export function finishScientificStaging(A,root,model,params,animation){
 if(!['radioactive-decay','nuclear-binding'].includes(model.id))return animation;
 let encoded;root.traverse(o=>{if(encoded===undefined&&o.userData.scientificDataPlates)encoded=o.userData.scientificDataPlates});
 if(!encoded)return animation;
 const specs=typeof encoded==='string'?JSON.parse(encoded):encoded,textures=[],panels=[];
 const host=document.querySelector('#sculpture-host');
 const en=()=>window.PhysicsLocale?.locale==='en';
 const bilingualNote=(zh,english)=>{if(window.PhysicsEnglish)window.PhysicsEnglish[zh]=english;return en()?english:zh;};
 const captions={
  parent:()=>en()?'PARENT · N₁':'母核群体 · N₁',daughter:()=>en()?'DAUGHTER · N₂':'子核群体 · N₂',stable:()=>en()?'STABLE · Nₛ':'稳定产物 · Nₛ',
  expected:()=>en()?'EXPECTED NUCLEI':'期望核数',composition:()=>en()?'COMPOSITION ILLUSTRATION':'核子组成示意',
  comparison:()=>en()?'SAME Z + N · EQUAL MARKER SIZE':'同数目 Z + N · 标记尺寸相同',
  unbound:()=>en()?'NOT BOUND IN THIS APPROXIMATION':'本近似不支持束缚',binding:()=>en()?'LIQUID-DROP B / MeV':'液滴估算 B / MeV'
 };
 // The inclined faces are reference readouts, not containment vessels. A light
 // matte face and dark print stay legible without treating text as a light source.
 root.traverse(o=>{if(!o.isMesh||!/^Scientific_inclined_legend_face/.test(o.name))return;for(const m of[].concat(o.material)){m.color.set('#dfe4da');m.metalness=0;m.roughness=.72;m.clearcoat=0;}});
 const glyphs=[];
 if(model.id==='nuclear-binding'){
  A.dynamic.traverse(o=>{
   if(o.name==='Gaussian-composition-isodensity')o.material.opacity=.16;
   if(o.name==='Gaussian-composition-cut-faces')o.material.opacity=.28;
   if(o.isInstancedMesh)glyphs.push(o);
  });
  const matrix=new A.T.Matrix4(),position=new A.T.Vector3(),rotation=new A.T.Quaternion(),scale=new A.T.Vector3();
  glyphs.forEach((o,i)=>{o.name=i===0?'nuclear-proton-glyphs':'nuclear-neutron-glyphs';o.material.opacity=.94;o.userData.noAO=true;o.castShadow=o.receiveShadow=false;
   // Each mesh stores bound glyphs first, then the same separated nucleons.
   // Equal glyph size makes the comparison visual rather than implying that
   // a nucleon changes physical size on binding. Positions/counts stay intact.
   for(let k=o.count/2;k<o.count;k++){o.getMatrixAt(k,matrix);matrix.decompose(position,rotation,scale);matrix.compose(position,rotation,scale.set(1,1,1));o.setMatrixAt(k,matrix);}o.instanceMatrix.needsUpdate=true;o.boundingBox=o.boundingSphere=null;
  });
 }
 for(const spec of specs){
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=280;
  const texture=new A.T.CanvasTexture(canvas);texture.colorSpace=A.T.SRGBColorSpace;textures.push(texture);
  const mat=new A.T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  const mesh=A.mesh(new A.T.PlaneGeometry(spec.width,spec.height),mat);mesh.position.set(...spec.point);mesh.rotation.x=-Math.PI/2+(spec.angle||0);mesh.castShadow=mesh.receiveShadow=false;mesh.userData.noAO=true;mesh.name='scientific-exhibit-readout';
  panels.push({canvas,texture,index:spec.index,last:''});
 }
 root.addEventListener('removed',()=>{textures.forEach(t=>t.dispose());if(host){delete host.dataset.scientificReadouts;delete host.dataset.scientificDisplayKind;}});
 const format=n=>Math.abs(n)>=1e7?n.toExponential(3):Number(n.toPrecision(5)).toString();
 const base=animation.update.bind(animation);animation.update=(p,t)=>{
  base(p,t);const q=root.userData.precisionPhysics;
  const readouts=[];
  for(const panel of panels){
   let a,b,c,d,raw,accent;
   if(model.id==='radioactive-decay'){
    raw=[q.parent,q.daughter,q.stable][panel.index];a=[captions.parent,captions.daughter,captions.stable][panel.index]();b=format(raw);c=captions.expected();
    d=(en()?'Representative markers ':'代表点 ')+q.representativeCounts[panel.index]+' / 90';accent=['#315e9f','#b8524c','#29785e'][panel.index];
   }else if(panel.index===0){raw=q.Z+q.N;a='Z = '+q.Z+'    N = '+q.N;b='A = '+raw;c=captions.composition();d=en()?'NOT A MANY-BODY QUANTUM STATE':'不表示多体量子态';accent='#547caa';}
   else{raw=q.bindingMeV;a=captions.binding();b=format(raw);c=q.bound?captions.comparison():captions.unbound();d=en()?'COMPOSITION AND ENERGY REFERENCE':'组成与能量的理论参照';accent=q.bound?'#9c773b':'#547caa';}
   readouts.push({index:panel.index,raw,value:b,title:a,detail:c,secondary:d});
   const key=a+'/'+b+'/'+c+'/'+d;if(key===panel.last)continue;panel.last=key;
   const ctx=panel.canvas.getContext('2d');ctx.clearRect(0,0,960,280);ctx.textAlign='center';
   ctx.fillStyle=accent;ctx.fillRect(50,11,860,5);
   ctx.fillStyle='#203b30';ctx.font='600 37px Segoe UI, Microsoft YaHei, sans-serif';ctx.fillText(a,480,62,870);
   ctx.font='500 112px Segoe UI, sans-serif';ctx.fillText(b,480,166,860);
   ctx.font='500 32px Segoe UI, Microsoft YaHei, sans-serif';ctx.fillText(c,480,220,875);
   ctx.fillStyle='#3d5849';ctx.font='31px Segoe UI, Microsoft YaHei, sans-serif';ctx.fillText(d,480,263,875);panel.texture.needsUpdate=true;
  }
  const annotations=root.userData.precisionAnnotations||[];
  if(model.id==='radioactive-decay')annotations.forEach((a,i)=>{a.inspectNote='当前期望核数 '+format([q.parent,q.daughter,q.stable][i])+'；图示代表点为 '+q.representativeCounts[i];});
  if(model.id==='nuclear-binding'){
   Object.assign(q,{separatedGlyphScale:1,compositionDisplay:'Equal-size nucleon markers; translucent composition envelope, not a many-body wavefunction.'});
   if(annotations[0])annotations[0].inspectNote=bilingualNote('组成示意，不表示多体量子态。Z='+q.Z+', N='+q.N,'Composition illustration, not a many-body quantum state. Z='+q.Z+', N='+q.N);
   if(annotations[1])annotations[1].inspectNote=bilingualNote('两侧为同数目的核子：Z='+q.Z+', N='+q.N+'。标记尺寸相同，仅作图示。','The same nucleons on both sides: Z='+q.Z+', N='+q.N+'. Equal marker size is a display convention.');
   if(annotations[2])annotations[2].inspectNote=bilingualNote('液滴模型估算：B = '+format(q.bindingMeV)+' MeV'+(q.bound?'；与同数目自由核子比较。':'；本近似不支持束缚。'),'Liquid-drop estimate: B = '+format(q.bindingMeV)+' MeV'+(q.bound?'; compared with the same free nucleons.':'; no bound state in this approximation.'));
  }
  if(host){host.dataset.scientificDisplayKind=model.id;host.dataset.scientificReadouts=JSON.stringify({time:t,values:readouts,representativeCounts:q.representativeCounts||null,glyphCounts:glyphs.map(o=>o.count),equalGlyphScale:model.id==='nuclear-binding'?1:null});}
 };
 return animation;
}

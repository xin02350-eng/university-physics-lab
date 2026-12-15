import {decompress as unzstd} from 'fzstd';
import {gunzipSync} from 'fflate';
import {finishProbabilityCoordinates} from './probability-coordinates.js';
import {finishRelativityCoordinates} from './relativity-coordinates.js';
import {scientificCapture} from './scientific-capture.js';
import {finishScientificStaging} from './scientific-staging.js';
import {visibleBounds,inspectionTarget} from './component-inspection.js';
import {finishThinVessel} from './optical-finish.js';
import {galleryMaterial,gallerySurface} from './gallery-finish.js';
import {finishGeometry} from './finish-geometry.js';
/* Blender-authored GLB apparatus + scientific joint bindings. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createMuseumExhibit,MUSEUM_IDS,destroyMuseumInterface} from './electron-museum.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {EXHIBIT_PROFILES,ANNOTATION_BINDINGS} from './exhibit-profiles.js';
import {createUpperAnimations} from './precision-upper.js';
import {createWaveThermalAnimations} from './precision-waves-thermal.js';
import {createModernAnimations} from './precision-modern.js';
import {finishElectricalExhibit,electricalDisplayModel} from './electrical-exhibition.js';

const RUNTIME_ID=String(T.REVISION);
const cache=new Map(),loader=new GLTFLoader(),TAU=2*Math.PI;
let motionAO,fastMotion=false;
let contextLost=false,compatibilityAA;const pendingFetches=new Map();
function cancelPending(except){for(const [id,c]of pendingFetches)if(id!==except){c.abort();if(id===modelId){request++;signature='';ready=false;}}}
function sceneOwned(id){const s=window.PhysicsStudio?.state;return !document.hidden&&s?.page==='model'&&s.model?.id===id&&s.sceneView==='3d';}
let museumExhibit;
let renderer,composer,scene,camera,controls,host,asset,dynamic,modelId='',signature='',animation,request=0,homePose,dirty=true,ready=false,lastTime=NaN,lastPaint=0,currentModel,currentParams,currentTime=0,available=true,labelLayer,labelSvg,labelElements=[],showLabels=true,macro=false,viewMode='overall',followPoint=null;
let partSelection=null,partPanel=null;
const errorLog=[],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const PALETTE={green:'#426b46',teal:'#246f70',blue:'#3f6b82',amber:'#ae823f',red:'#a85e47',steel:'#8e9b98',pink:'#aa6b54'};
let brushRoughness,brushNormal,coatingRoughness,coatingNormal;
let laboratoryBackdrop,electronBackdrop,electronBloom,electronGrid,studioCardsEnvironment;
const electronLights=[];
let studioEnvironment='loading',environmentTarget,environmentNeedsRestore=false;
let canvasWidth=0,canvasHeight=0;
function livePixelRatio(width,height){
 const native=Math.max(1,window.devicePixelRatio||1);
 return Math.min(native,window.PhysicsCompatibility?.pixelRatioLimit||1.75,Math.max(1,Math.sqrt(2200000/(width*height))));
}
function finishTextures(){
 if(brushRoughness)return;
 const n=512,r=new Uint8Array(n*n*4),v=new Uint8Array(n*n*4),cr=new Uint8Array(n*n*4),cn=new Uint8Array(n*n*4),rows=new Float32Array(n);let seed=117;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<n;y++)rows[y]=random()-.5;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*4,grain=random()-.5,g=Math.round(248+rows[y]*5+grain*3);
  r[k]=r[k+1]=r[k+2]=g;r[k+3]=255;
  v[k]=128+Math.round(grain*2);v[k+1]=128+Math.round((rows[(y+1)%n]-rows[(y+n-1)%n])*2);v[k+2]=255;v[k+3]=255;
  const speck=random()-.5;cr[k]=cr[k+1]=cr[k+2]=Math.round(248+speck*8);cr[k+3]=255;cn[k]=128+Math.round(speck*3);cn[k+1]=128+Math.round((random()-.5)*3);cn[k+2]=255;cn[k+3]=255;
 }
 brushRoughness=new T.DataTexture(r,n,n);brushNormal=new T.DataTexture(v,n,n);
 for(const t of[brushRoughness,brushNormal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,12);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;}
 coatingRoughness=new T.DataTexture(cr,n,n);coatingNormal=new T.DataTexture(cn,n,n);for(const t of[coatingRoughness,coatingNormal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;}
}
function finishMetal(m,isotropic=false){
 if(!m.isMeshPhysicalMaterial){const p=new T.MeshPhysicalMaterial();T.MeshStandardMaterial.prototype.copy.call(p,m);p.defines={STANDARD:'',PHYSICAL:''};m=p;}
 m.dithering=true;m.clearcoat=0;
 if(/front surface mirror|protected aluminium/i.test(m.name)){m.roughness=.055;m.normalMap=null;m.roughnessMap=null;m.anisotropy=0;return m;}
 if(/hard anodize|instrument coating|powder coating/i.test(m.name)){finishTextures();m.color.multiplyScalar(1.65);m.metalness=Math.min(m.metalness,.45);m.roughness=Math.max(m.roughness,.44);m.roughnessMap=coatingRoughness;m.normalMap=coatingNormal;m.normalScale.set(.018,.018);m.anisotropy=0;m.clearcoat=.08;m.clearcoatRoughness=.4;return m;}
 if(/nickel electron optics/i.test(m.name)){m.metalness=.95;m.roughness=.18;m.normalMap=null;m.roughnessMap=null;m.anisotropy=0;return m;}
 if(/bead blasted/i.test(m.name)){finishTextures();m.roughness=Math.max(m.roughness,.43);m.roughnessMap=coatingRoughness;m.normalMap=coatingNormal;m.normalScale.set(.012,.012);m.anisotropy=0;return m;}
 if(/polyurethane insulated magnet wire|enamelled copper winding/i.test(m.name)){
  // A thin varnish produces a narrow highlight over the softer copper response.
  m.clearcoat=.45;m.clearcoatRoughness=.19;
  m.roughness=Math.max(m.roughness,.32);
  return m;
 }
 if(/silicone cable jacket/i.test(m.name)){
  m.metalness=0;m.roughness=.65;m.clearcoat=.045;m.clearcoatRoughness=.58;
  return m;
 }
 if(/PEEK|acetal|graphite|elastomer/i.test(m.name)){m.roughness=Math.max(m.roughness,.43);m.anisotropy=0;return m;}
 if(m.metalness>.6){
  if(!isotropic){finishTextures();m.roughnessMap=brushRoughness;m.normalMap=brushNormal;m.normalScale.set(.012,.012);m.anisotropy=0;}
  else{m.roughnessMap=null;m.normalMap=null;m.anisotropy=0;}
  m.roughness=Math.max(m.roughness,/aluminium/i.test(m.name)?.36:/copper|brass/i.test(m.name)?.34:.30);
 }else if(/enamel|ceramic|porcelain|alumina/i.test(m.name)){m.clearcoat=.10;m.clearcoatRoughness=.32;}
 return m;
}
class InstrumentAO extends GTAOPass{
 setSize(w,h){super.setSize(Math.max(1,Math.round(w*.65)),Math.max(1,Math.round(h*.65)));}
 render(r,w,b,dt,mask){const hidden=[];this.scene.traverse(o=>{if(!o.visible||!(o.isMesh||o.isSprite||o.isLine||o.isPoints))return;const ms=[].concat(o.material);if(!o.userData.alwaysAO&&(o.userData.noAO||ms.some(m=>m.transmission>.01||m.opacity<.85))){hidden.push(o);o.visible=false;}});try{super.render(r,w,b,dt,mask);}finally{for(const o of hidden)o.visible=true;}}
}
function paramHash(p){let h=2166136261;for(const c of JSON.stringify(p)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16);}
function adaptMaterialForContext(m){
 if(renderer?.capabilities.isWebGL2===false&&m?.transmission>0){
  // WebGL1 has no GLSL3 transmission sampler. Keep the same glass geometry
  // and calibrated contents, with reflective transparent shell shading.
  m.transmission=0;m.transparent=true;m.opacity=.12;m.depthWrite=false;m.clearcoat=Math.max(m.clearcoat||0,.25);m.needsUpdate=true;
 }
 return m;
}
function material(color,options={}){
 const {opacity=1,transmission=0,...rest}=options;
 const m=new T.MeshPhysicalMaterial({color,metalness:.08,roughness:.4,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide,transmission,thickness:.1,...rest});
 if(typeof rest.emissive==='boolean'){m.emissive.set(color);m.emissiveIntensity=rest.emissive?.1:0;}
 return m;
}
export function createPrecisionHelpers(dynamic){
 // Mesh transforms remain independent. Mutable paths and surfaces are never pooled.
 const spheres=new Map(),rods=new Map();
 function solid(pool,r,make){
  if(!pool.has(r))pool.set(r,make());
  return pool.get(r);
 }
 const mesh=(geometry,mat,parent=dynamic)=>{const o=new T.Mesh(geometry,mat);o.castShadow=mat.metalness>.6&&!(mat.transmission>0||mat.opacity<.6);o.receiveShadow=o.castShadow;parent.add(o);return o;};
 const setRod=(o,a,b)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);o.position.copy(A.add(B).multiplyScalar(.5));o.scale.y=Math.max(.000001,v.length());if(v.lengthSq()>1e-14)o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());};
 const rod=(a,b,r=.012,mat=material('#456b54'),parent=dynamic)=>{const o=mesh(solid(rods,r,()=>new T.CylinderGeometry(r,r,1,48)),mat,parent);setRod(o,a,b);return o;};
 const traceMaterials=new Map();const line=(points,color=PALETTE.teal,radius=.010,parent=dynamic)=>{const c=new T.Color(color),key=c.getHexString();let m=traceMaterials.get(key);if(!m){m=new T.MeshBasicMaterial({color:c,toneMapped:false});traceMaterials.set(key,m);}const o=tube(points,radius,m,parent);o.castShadow=false;o.receiveShadow=false;o.userData.noAO=true;return o;};
 const setLine=(o,points)=>{
  if(o.userData.tubeRadius){setTube(o,points);return;}
  let a=o.geometry.getAttribute('position');if(!a||a.count!==points.length){o.geometry.dispose();o.geometry=new T.BufferGeometry();a=new T.BufferAttribute(new Float32Array(points.length*3),3);o.geometry.setAttribute('position',a);}
  for(let i=0;i<points.length;i++)a.setXYZ(i,...points[i]);a.needsUpdate=true;o.geometry.computeBoundingSphere();
 };
 const ringTables=new Map();
 const setTube=(o,points)=>{
  const sides=o.userData.tubeSides||8,N=points.length,r=o.userData.tubeRadius;let g=o.geometry;
  if(!ringTables.has(sides))ringTables.set(sides,Array.from({length:sides},(_,j)=>[Math.cos(TAU*j/sides),Math.sin(TAU*j/sides)]));
  const ring=ringTables.get(sides);
  if(g.getAttribute('position')?.count!==N*sides){g.dispose();g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*sides*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*sides*3),3));const ind=[];for(let i=0;i<N-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;ind.push(a,b,a+sides,b,b+sides,a+sides);}g.setIndex(ind);o.geometry=g;}
  const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(),normal=new T.Vector3(),previous=new T.Vector3();
  for(let i=0;i<N;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(N-1,i+1)];tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(tangent.lengthSq()<1e-12)tangent.set(1,0,0);tangent.normalize();if(i){u.copy(previous).addScaledVector(tangent,-previous.dot(tangent));}if(!i||u.lengthSq()<1e-8){axis.set(Math.abs(tangent.y)<.9?0:1,Math.abs(tangent.y)<.9?1:0,0);u.crossVectors(axis,tangent);}u.normalize();v.crossVectors(tangent,u);previous.copy(u);for(let j=0;j<sides;j++){normal.copy(u).multiplyScalar(ring[j][0]).addScaledVector(v,ring[j][1]);const k=i*sides+j;pos.setXYZ(k,points[i][0]+r*normal.x,points[i][1]+r*normal.y,points[i][2]+r*normal.z);norm.setXYZ(k,normal.x,normal.y,normal.z);}}
  pos.needsUpdate=norm.needsUpdate=true;
  if(g.boundingBox)g.computeBoundingBox();
  g.computeBoundingSphere();
 };
 const tube=(points,r=.012,mat=material('#7d8988',{metalness:.9,roughness:.23}),parent=dynamic,sides=16)=>{const o=mesh(new T.BufferGeometry(),mat,parent);o.userData.tubeRadius=r;o.userData.tubeSides=sides;o.castShadow=mat.metalness>.6;o.receiveShadow=o.castShadow;o.userData.noAO=!o.castShadow;setTube(o,points);return o;};
 const surface=(nx,nz,fn,opts={})=>{
  const g=new T.BufferGeometry(),pos=new Float32Array((nx+1)*(nz+1)*3),col=new Float32Array(pos.length),indices=[];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1);}
  g.setIndex(indices);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
  const mat=material(opts.color||'#447b62',{opacity:opts.opacity??.5,roughness:.38,metalness:.08,vertexColors:true});const obj=mesh(g,mat);obj.castShadow=false;obj.receiveShadow=false;obj.frustumCulled=false;
  const c=new T.Color(),fallbackColor=new T.Color(opts.color||'#447b62');let colored=false;function update(f){let hasColor=false;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const q=f(i/nx,j/nz),k=(j*(nx+1)+i)*3;pos[k]=q[0];pos[k+1]=q[1];pos[k+2]=q[2];hasColor=hasColor||q[3]!==undefined&&q[3]!==null;if(q[3]?.isColor)c.copy(q[3]);else c.set(q[3]??'#ffffff');col[k]=c.r;col[k+1]=c.g;col[k+2]=c.b;}if(hasColor!==colored){mat.color.copy(hasColor?new T.Color('#ffffff'):fallbackColor);colored=hasColor;}g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}
  update(fn);return{mesh:obj,update};
 };
 return{T,TAU,dynamic,palette:PALETTE,material,mesh,rod,setRod,line,setLine,tube,setTube,surface,sphere:(r,mat,parent=dynamic)=>{const o=mesh(solid(spheres,r,()=>new T.SphereGeometry(r,48,32)),mat,parent);o.castShadow=r>.08&&mat.opacity>.9;return o;},clamp,spectrum:nm=>window.PhysicsScene.spectrum(nm)};
}
let benchContact;
function updateBenchContact(root){
 const support=root.getObjectByName('Machined_foundation');
 if(!support){if(benchContact)benchContact.visible=false;return;}
 if(!benchContact){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(128,128);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
   // Convolve a rectangular footprint with a smooth edge along both axes.
   const edge=n=>1-T.MathUtils.smootherstep(Math.abs((n+.5)/64-1),.61,.99);
   const a=(j*128+i)*4;
   pixels.data.set([47,56,50,Math.round(42*edge(i)*edge(j))],a);
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  benchContact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  benchContact.rotation.x=-Math.PI/2;benchContact.renderOrder=-1;benchContact.userData.noAO=true;scene.add(benchContact);
 }
 const bounds=new T.Box3().setFromObject(support),size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3());
 benchContact.visible=!bounds.isEmpty();
 benchContact.scale.set(size.x*1.22,size.z*1.28,1);
 benchContact.position.set(centre.x,.010,centre.z);
}
function rebuildStudioEnvironment(){
 const pmrem=new T.PMREMGenerator(renderer),studio=new T.Scene();studio.background=new T.Color('#62686a');
 const lightCard=(w,h,pos,rgb)=>{const m=new T.MeshBasicMaterial({color:new T.Color().setRGB(...rgb,T.LinearSRGBColorSpace),side:T.DoubleSide});const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(...pos);o.lookAt(0,1,0);studio.add(o);};
 lightCard(4.5,4,[-5,6,4],[2.2,2.12,1.95]);lightCard(3.2,5,[4,5,5],[3.0,3.05,3.1]);lightCard(6,2,[0,7,-3],[1.35,1.42,1.45]);lightCard(5,1.5,[0,4,-6],[1.65,1.75,1.80]);
 for(const x of [-3.4,3.4]){const o=new T.Mesh(new T.PlaneGeometry(1.8,5),new T.MeshBasicMaterial({color:'#292c2a',side:T.DoubleSide}));o.position.set(x,2.5,.5);o.lookAt(0,1,0);studio.add(o);}
 environmentTarget?.dispose();environmentTarget=pmrem.fromScene(studio,.04);studioCardsEnvironment=environmentTarget;scene.environment=environmentTarget.texture;studio.traverse(o=>{o.geometry?.dispose();for(const m of o.material?[].concat(o.material):[])m.dispose();});pmrem.dispose();
 studioEnvironment='gallery-cards';
 environmentNeedsRestore=false;
}
function init(target){
 if(renderer)return;
 host=target;renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.debug.onShaderError=()=>{throw new Error('当前显卡无法编译三维显示程序，请使用二维分析。');};
 renderer.localClippingEnabled=true;renderer.setPixelRatio(livePixelRatio(800,500));renderer.setSize(800,500,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=renderer.capabilities.isWebGL2===false?T.PCFSoftShadowMap:T.VSMShadowMap;
 scene=new T.Scene();const backdropCanvas=document.createElement('canvas');backdropCanvas.width=2;backdropCanvas.height=256;const backgroundContext=backdropCanvas.getContext('2d'),backgroundGradient=backgroundContext.createLinearGradient(0,0,0,256);backgroundGradient.addColorStop(0,'#f7f7f4');backgroundGradient.addColorStop(.55,'#f0f1ed');backgroundGradient.addColorStop(1,'#e4e7e2');backgroundContext.fillStyle=backgroundGradient;backgroundContext.fillRect(0,0,2,256);const backdrop=new T.CanvasTexture(backdropCanvas);backdrop.colorSpace=T.SRGBColorSpace;scene.background=backdrop;laboratoryBackdrop=backdrop;
 rebuildStudioEnvironment();

 camera=new T.PerspectiveCamera(32,1,.02,150);camera.position.set(7,4.8,9);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=true;controls.minDistance=.45;controls.maxDistance=32;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.485;controls.target.set(0,1.4,0);controls.addEventListener('change',()=>dirty=true);
 controls.addEventListener('start',()=>{dragging=true;dirty=true});
 controls.addEventListener('end',()=>{dragging=false;dirty=true});
 renderer.domElement.addEventListener('wheel',()=>{cameraMotionUntil=performance.now()+155;dirty=true},{passive:true});
 scene.add(new T.HemisphereLight('#fffdf8','#87918d',.47));scene.environmentIntensity=.90;
 const key=new T.DirectionalLight('#fffdf6',1.45);key.position.set(-4,8,5);key.castShadow=true;
 const shadowSize=Math.min(renderer.capabilities.maxTextureSize,2048);
 key.shadow.mapSize.set(shadowSize,shadowSize);keyShadow=key.shadow;fullShadowSize=shadowSize;
 Object.assign(key.shadow.camera,{left:-7,right:7,top:8,bottom:-6,near:.1,far:28});key.shadow.bias=-.00012;key.shadow.normalBias=.0035;key.shadow.radius=3.2;key.shadow.blurSamples=8;scene.add(key);
 const rim=new T.DirectionalLight('#e8eff4',.65);rim.position.set(6,5,-5);scene.add(rim);const fill=new T.DirectionalLight('#edf3f3',.38);fill.position.set(-5,3,-4);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({color:'#323a3c',opacity:.16}));floor.rotation.x=-Math.PI/2;floor.position.y=.0095;floor.receiveShadow=true;floor.userData.alwaysAO=true;scene.add(floor);
 const canvas=renderer.domElement;
 canvas.addEventListener('webglcontextlost',event=>{
  if(event.currentTarget!==renderer?.domElement)return;
  event.preventDefault();contextLost=true;ready=false;dirty=true;
  if(host){host.dataset.ready='false';host.dataset.contextState='lost';}loadState('lost');
  document.dispatchEvent(new CustomEvent('physics-studio:graphics',{detail:{state:'lost',runtimeId:RUNTIME_ID,modelId}}));
 });
 canvas.addEventListener('webglcontextrestored',event=>{
  if(event.currentTarget!==renderer?.domElement)return;
  contextLost=false;ready=false;available=true;signature='';dirty=true;lastTime=NaN;
  environmentNeedsRestore=true;
  if(host){delete host.dataset.error;host.dataset.contextState='restoring';host.dataset.ready='false';}
  document.dispatchEvent(new CustomEvent('physics-studio:graphics',{detail:{state:'restored',runtimeId:RUNTIME_ID,modelId}}));
 });
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','三维模型。方向键旋转，加减键缩放，Home 恢复视角。');
 canvas.addEventListener('keydown',event=>{
  if(!ready||event.ctrlKey||event.metaKey||event.altKey)return;
  const step=event.shiftKey?Math.PI/6:Math.PI/24;
  const offset=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  switch(event.key){
   case 'ArrowLeft': offset.theta-=step;break;
   case 'ArrowRight':offset.theta+=step;break;
   case 'ArrowUp':offset.phi-=step;break;
   case 'ArrowDown':offset.phi+=step;break;
   case '+':case '=':offset.radius/=1.15;break;
   case '-':case '_':offset.radius*=1.15;break;
   case 'Home':event.preventDefault();reset();return;
   default:return;
  }
  event.preventDefault();
  offset.phi=clamp(offset.phi,controls.minPolarAngle,controls.maxPolarAngle);
  offset.radius=clamp(offset.radius,controls.minDistance,controls.maxDistance);
  camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(offset));
  controls.update();dirty=true;
 });
 target.append(canvas);
 const gl1=renderer.capabilities.isWebGL2===false;const rt=new T.WebGLRenderTarget(800,500,{type:T.HalfFloatType,samples:gl1?0:4});composer=new EffectComposer(renderer,rt);composer.setPixelRatio(renderer.getPixelRatio());composer.addPass(new RenderPass(scene,camera));if(!gl1){const ao=new InstrumentAO(scene,camera,800,500);ao.updateGtaoMaterial({radius:.15,thickness:.22,distanceExponent:1.5,samples:16,screenSpaceRadius:false});ao.blendIntensity=.27;motionAO=ao;composer.addPass(ao);}
 electronBloom=new UnrealBloomPass(new T.Vector2(800,500),.12,.15,1.8);
 electronBloom.enabled=false;composer.addPass(electronBloom);composer.addPass(new OutputPass());
 if(gl1){compatibilityAA=new ShaderPass(FXAAShader);composer.addPass(compatibilityAA);}
 const darkCanvas=document.createElement('canvas');darkCanvas.width=2;darkCanvas.height=256;
 const darkContext=darkCanvas.getContext('2d'),darkGradient=darkContext.createLinearGradient(0,0,0,256);
 darkGradient.addColorStop(0,'#11171b');darkGradient.addColorStop(.55,'#1e282e');darkGradient.addColorStop(1,'#303b42');
 darkContext.fillStyle=darkGradient;darkContext.fillRect(0,0,2,256);
 electronBackdrop=new T.CanvasTexture(darkCanvas);electronBackdrop.colorSpace=T.SRGBColorSpace;
 electronGrid=new T.GridHelper(20,80,'#1c6970','#143b48');electronGrid.position.y=.002;
 electronGrid.material.transparent=true;electronGrid.material.opacity=.26;electronGrid.visible=false;scene.add(electronGrid);
 for(const [color,pos,intensity] of [['#30ead3',[.8,2.5,2.2],5],['#638cff',[-2,3,-2],7]]){
  const light=new T.PointLight(color,intensity,10,2);light.position.set(...pos);light.visible=false;
  scene.add(light);electronLights.push(light);
 }
}
async function verifyBuffer(buffer,info){
 if(globalThis.crypto?.subtle&&info?.sha256){const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==info.sha256)throw Error('模型版本校验不一致：'+info.title);}
 return buffer;
}
async function unpackModel(bytes,signal,legacy){
 const data=!legacy?unzstd(new Uint8Array(bytes)):typeof DecompressionStream==='function'
  ?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  :gunzipSync(new Uint8Array(bytes));
 if(signal.aborted)throw new DOMException('Canceled','AbortError');
 const view=new DataView(data.buffer,data.byteOffset,data.length);
 const n=view.getUint32(12,true),start=28+n;
 const json=JSON.parse(new TextDecoder().decode(data.subarray(20,20+n)));
 const dst=data.slice();
 if(legacy==='p1'){
  for(const v of json.bufferViews){
   const a=start+(v.byteOffset||0),len=v.byteLength,stride=v.target===34963?2:4;
   if(a<start||a+len>data.length)throw Error('Invalid model buffer');
   if(len%stride)continue;
   let k=a;
   for(let c=0;c<stride;c++)for(let i=c;i<len;i+=stride)dst[a+i]=data[k++];
  }
  return dst.buffer;
 }
 const out=new DataView(dst.buffer);
 for(const acc of json.accessors){
  const v=json.bufferViews[acc.bufferView],offset=start+(v.byteOffset||0);
  const width=acc.componentType===5123?2:4,lanes={SCALAR:1,VEC2:2,VEC3:3}[acc.type];
  const count=acc.count,stride=width*lanes;
  if(!lanes||count*stride!==v.byteLength||offset<start||offset+v.byteLength>data.length)
   throw Error('Invalid model buffer');
  for(let lane=0;lane<lanes;lane++){
   const first=offset+lane*width*count;
   let word=0,dest=offset+lane*width;
   for(let i=first;i<first+count;i++,dest+=stride){
    const low=data[i]|(data[i+count]<<8);
    if(width===2){
     word=(word+low)&65535;
     out.setUint16(dest,word,true);
    }else{
     word=(word+(low|(data[i+2*count]<<16)|(data[i+3*count]<<24)))>>>0;
     out.setUint32(dest,word,true);
    }
   }
  }
 }
 return dst.buffer;
}
// Read the complete topology first. The remainder restores low bits on the
// existing buffers, without replacing the user's camera, time or controls.
const refinements=new WeakMap(),levels=new WeakMap();
async function streamModel(response,spec,info,signal){
 const reader=response.body.getReader(),bytes=new Uint8Array(spec.size);
 let cursor=0;
 async function readTo(limit){
  while(cursor<limit){
   const {value,done}=await reader.read();
   if(done||signal.aborted||cursor+value.byteLength>bytes.length)throw Error('Incomplete geometry');
   bytes.set(value,cursor);cursor+=value.byteLength;
  }
 }
 await readTo(spec.first);
 const base=await unpackModel(bytes.slice(0,spec.first).buffer,signal);
 await verifyBuffer(base,spec);
 const complete=(async()=>{
  await readTo(spec.size);
  await verifyBuffer(bytes.buffer,{sha256:spec.digest});
  const residue=unzstd(bytes.subarray(spec.first)),exact=base.slice(0);
  const view=new DataView(exact),n=view.getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(exact,20,n)));
  if(residue.length!==exact.byteLength)throw Error('Invalid refinement');
  for(const a of json.accessors){
   if(a.componentType!==5126||a.type!=='VEC3')continue;
   const start=28+n+(json.bufferViews[a.bufferView].byteOffset||0);
   for(let l=0;l<3;l++){
    const k=start+l*4*a.count;
    for(let i=0;i<a.count;i++){
     const at=start+(3*i+l)*4;
     view.setUint16(at,view.getUint16(at,true)|residue[k+i]|(residue[k+a.count+i]<<8),true);
    }
   }
  }
  await verifyBuffer(exact,info);
  if(!spec.fromCache)window.PhysicsCompatibility.keepPacked(spec.url,bytes.buffer);
  return exact;
 })().catch(async()=>{
  window.PhysicsCompatibility.keepPacked(spec.url,null);
  if(signal.aborted)return null;
  const r=await fetch(new URL(info.url.replace(".glb",".glb.p3"),document.baseURI),{signal});
  if(!r.ok)return null;
  return verifyBuffer(await unpackModel(await r.arrayBuffer(),signal),info);
 }).catch(()=>null);
 if(spec.fromCache){const exact=await complete;if(!exact)throw Error('Invalid cached stream');return exact;}
 refinements.set(base,complete);
 return base;
}
async function refine(gltf,complete){
 const sceneRoot=gltf.scene;
 levels.set(sceneRoot,'refining');
 const exact=await complete;
 if(!exact)throw Error('Missing fine geometry');
 const parser=gltf.parser,n=new DataView(exact).getUint32(12,true);
 const attrs=parser.json.accessors;
 const changed=new Set();
 for(const mesh of parser.json.meshes)for(const p of mesh.primitives){
  changed.add(p.attributes.NORMAL);
  if(/^(Continuous layered Helmholtz winding|Resistive winding)/.test(mesh.name))changed.add(p.attributes.POSITION);
 }
 await Promise.all([...changed].filter(i=>i!=null).map(async i=>{
  const attr=await parser.getDependency('accessor',i),acc=attrs[i];
  const start=28+n+(parser.json.bufferViews[acc.bufferView].byteOffset||0);
  attr.array.set(new Float32Array(exact,start,acc.count*3));attr.needsUpdate=true;
 }));
 // UV repair can produce an unindexed copy. Synchronize its normals too.
 const done=new Set();
 sceneRoot.traverse(o=>{
  const src=originals.get(o.geometry),g=o.geometry;
  if(!src||done.has(g))return;
  done.add(g);originals.delete(g);
  for(const key of ['normal','position']){
   const from=src.getAttribute(key),to=g.getAttribute(key);
   if(!from||!to||from===to)continue;
   if(src.index&&!g.index){
    for(let i=0;i<to.count;i++){const k=src.index.getX(i);to.setXYZ(i,from.getX(k),from.getY(k),from.getZ(k))}
   }else to.array.set(from.array);
   to.needsUpdate=true;
  }
 });
 levels.set(sceneRoot,'full');
 if(currentSource===sceneRoot){dirty=true;shadowKey='';}
}
const originals=new WeakMap();
let currentSource,cameraMotionUntil=0;
async function fetchModel(id,info){
 const warm=window.PhysicsCompatibility?.takeWarm?.(id);
 let retryPacked=false;
 for(let attempt=0;attempt<2;attempt++){
  const control=(!attempt&&warm)?warm.control:new AbortController();
  pendingFetches.set(id,control);
  let expired=control.signal.aborted,streaming=false;
  const timer=setTimeout(()=>{expired=true;control.abort();},60000);
  try{
   const url=new URL(info.url,document.baseURI);
   if(!attempt||retryPacked)url.pathname+='.p3';
   const response=attempt?await fetch(url.href,{signal:control.signal}):await (warm?.promise||window.PhysicsCompatibility.fetchPacked(url.href,control.signal));
   const progressive=window.PhysicsCompatibility.streamResponse.get(response);
   retryPacked=retryPacked||!!progressive;
   if(!response?.ok)throw Error('模型文件载入失败：'+id);
   const spec=progressive;
   if(spec&&response.body){
    let base;
    try{base=await streamModel(response,spec,info,control.signal)}
    catch(error){window.PhysicsCompatibility.keepPacked(spec.url,null);throw error}
    streaming=refinements.has(base);
    if(streaming)refinements.get(base).finally(()=>clearTimeout(timer));
    return base;
   }
   const bytes=await response.arrayBuffer();
   const legacy=window.PhysicsCompatibility.legacyResponses.get(response);
   const buffer=attempt&&!retryPacked?bytes:await unpackModel(bytes,control.signal,legacy);
   if(buffer.byteLength<12||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error('Invalid model');
   await verifyBuffer(buffer,info);
   if((!attempt||retryPacked)&&!legacy&&!response.headers.has('X-Lab-Verified')&&globalThis.crypto?.subtle&&info.sha256)window.PhysicsCompatibility.keepPacked(url.href,bytes);
   return buffer;
   }catch(error){
   if((control.signal.aborted&&!expired)||attempt)throw error;
   window.PhysicsCompatibility.keepPacked(info.url.replace('.glb','.glb.p3'),null);
  }
  finally{if(!streaming)clearTimeout(timer);if(pendingFetches.get(id)===control)pendingFetches.delete(id);}
 }
}
async function loadAsset(id){
 if(cache.has(id)){const p=cache.get(id);cache.delete(id);cache.set(id,p);return p;}
 const promise=(async()=>{
  const entry=window.PrecisionAssets?.[id],info=window.PrecisionManifest?.[id];let buffer;
  if(entry){const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(entry):Uint8Array.from(atob(entry),c=>c.charCodeAt(0));buffer=typeof DecompressionStream==='function'?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzipSync(bytes).buffer;}
  else{if(!info?.url)throw Error('模型资源清单尚未就绪：'+id);buffer=await fetchModel(id,info);}
  if(buffer.byteLength<12||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error('模型文件格式无效：'+id);
  if(entry)await verifyBuffer(buffer,info);
  // Do not spend CPU on a scene left during download or validation.
  if(!sceneOwned(id))throw new DOMException('Canceled','AbortError');
  const gltf=await new Promise((resolve,reject)=>loader.parse(buffer,'',resolve,reject));
  const finished=new Map();gltf.scene.traverse(o=>{if(!o.isMesh)return;const n=o.name.toLowerCase().replace(/[ -]+/g,'_'),isotropic=/^(projectile|orbit_particle|conductive_electrode|solid_spherical_test_body|charge_marker)/.test(n),satinStage=/^(machined_foundation|perforated_breadboard|sample_platform)/.test(n),original=[].concat(o.material),mats=original.map(m=>{if(m.transmission)return m.clone();const surface=gallerySurface(n),key=m.uuid+':'+surface+(satinStage?':satin-stage':isotropic?':isotropic':':machined');if(!finished.has(key)){const finalMaterial=finishMetal(m.clone(),isotropic||satinStage);if(satinStage){finalMaterial.roughness=Math.max(.55,finalMaterial.roughness);finalMaterial.normalMap=null;finalMaterial.roughnessMap=null;finalMaterial.anisotropy=0;}finished.set(key,galleryMaterial(finalMaterial,surface,{isotropic}));}return finished.get(key);});o.material=Array.isArray(o.material)?mats:mats[0];for(const m of mats){if((m.normalMap||m.roughnessMap)&&!isotropic){const original=o.geometry;o.geometry=finishGeometry(original);if(original!==o.geometry&&refinements.has(buffer))originals.set(o.geometry,original);}if(m.transmission){o.geometry.computeBoundingBox();const dimensions=o.geometry.boundingBox.getSize(new T.Vector3());m.thickness=Math.max(.001,Math.min(dimensions.x,dimensions.y,dimensions.z));m.attenuationDistance=6;m.attenuationColor=new T.Color('#e1eee8');m.envMapIntensity=.85;m.depthWrite=true;m.clearcoat=0;const thinVessel=/spherical|borosilicate|evacuated|chamber_(front|top|outer)|bored_inner/.test(n);if(thinVessel){m.transmission=1;m.transparent=false;m.opacity=1;m.ior=1.47;m.roughness=.025;m.envMapIntensity=.68;m.thickness=n.includes('vacuum_beam_bulb')?.008:n.includes('borosilicate')?.020:n.includes('evacuated')?.025:.018;}if(['photoelectric-effect','magnetic-orbit'].includes(id)){m.color.set('#f9fbfa');m.attenuationColor.set('#f2f4f2');m.attenuationDistance=18;m.envMapIntensity=.22;m.roughness=.008;if('specularIntensity'in m)m.specularIntensity=.40;}if(n.includes('pressure_riser'))m.thickness=.006;else if(n.includes('glass_pressure_tube'))m.thickness=.011;else if(n.includes('dielectric')){m.thickness=.34;m.ior=1.49;}else if(n.includes('end_window'))m.thickness=.014;if(id==='magnetic-orbit'&&n.startsWith('spherical_vacuum_beam_bulb')){m.transmission=0;m.transparent=true;m.opacity=.085;m.depthWrite=false;m.roughness=.045;m.metalness=0;m.userData.galleryThinVessel=true;m.color.set('#f5fafb');m.opacity=.045;m.envMapIntensity=.95;m.clearcoat=.65;m.clearcoatRoughness=.07;}if(id==='photoelectric-effect'&&/evacuated|photocell_chamber|borosilicate/.test(n)){m.transmission=0;m.transparent=true;m.opacity=.055;m.depthWrite=false;m.roughness=.07;m.metalness=0;m.userData.galleryThinVessel=true;m.color.set('#eff5f4');m.envMapIntensity=.85;m.clearcoat=.65;m.clearcoatRoughness=.07;}if(id==='photoelectric-effect'&&n.startsWith('sealed_phototube_end_window'))m.userData.galleryThinVessel=true;if(Number.isFinite(o.userData.metrologyOpticalThickness))m.thickness=Math.max(.0001,o.userData.metrologyOpticalThickness);if(/polycarbonate/i.test(m.name))m.ior=1.586;}}
   o.castShadow=!mats.some(m=>m.transmission||m.opacity<.65);o.receiveShadow=o.castShadow;
  });
  if(refinements.has(buffer)){
   const complete=refinements.get(buffer);refinements.delete(buffer);
   refine(gltf,complete).catch(()=>{levels.set(gltf.scene,'limited');if(currentSource===gltf.scene)dirty=true;});
  }
  return gltf.scene;
 })();cache.set(id,promise);promise.catch(()=>{if(cache.get(id)===promise)cache.delete(id);});return promise;
}
// Keep a smaller decoded set on touch and low-memory devices. Compressed
// files remain in the verified disk cache when the browser allows storage.
const decodedLimit=(navigator.deviceMemory<=4||window.matchMedia?.('(pointer:coarse)').matches)?3:6;
function trimAssetCache(){while(cache.size>decodedLimit){const key=[...cache.keys()].find(k=>k!==modelId);if(!key)break;const old=cache.get(key);cache.delete(key);old.then(root=>{const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of[].concat(o.material))ms.add(m);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}).catch(()=>{});}}
function clear(){
 museumExhibit?.dispose(!MUSEUM_IDS.has(modelId));museumExhibit=null;
 inspectElectrons(false);
 if(asset)scene.remove(asset);if(dynamic){scene.remove(dynamic);const geometries=new Set(),mats=new Set();dynamic.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);});geometries.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
 // Source GLB geometry stays cached; per-run cloned materials are disposable.
 if(asset){const mats=new Set();asset.traverse(o=>{if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);});mats.forEach(m=>m.dispose());}
 asset=null;dynamic=null;animation=null;labelElements=[];labelLayer?.remove();labelSvg?.remove();
}
function setStatus(text){const el=document.querySelector('#sculpture-status');if(el&&el.textContent!==text)el.textContent=text;}
function loadState(state){
 if(state==="ready"&&host?.querySelector(".precision-load-state")?.hidden)return;
 if(!host)return;let box=host.querySelector('.precision-load-state');
 if(!box){box=document.createElement('div');box.className='precision-load-state';host.append(box);}
 box.hidden=state==='ready';box.dataset.state=state;
 if(state==='lost'){box.setAttribute('role','status');box.innerHTML='<span class="load-eyebrow">实验展台</span><strong>正在恢复三维显示</strong><p>实验条件与当前时刻已保留</p><button id="precision-retry" type="button">重试三维</button>'; }else if(state==='error'){box.setAttribute('role','alert');box.innerHTML='<span class="load-eyebrow">实验展台</span><strong>模型暂未载入</strong><p>请稍后重试，或切换其他实验。</p><button id="precision-retry" type="button">重新载入</button>';}
 else if(state==='loading'){box.setAttribute('role','status');box.innerHTML='<span class="load-indicator"></span><span class="load-eyebrow">实验展台</span><strong>正在准备器件</strong><p>载入三维模型与表面细节</p>';}
}

function styleElectronStage(){
 const active=MUSEUM_IDS.has(modelId);
 if(scene){scene.background=laboratoryBackdrop;scene.environmentIntensity=1.05;scene.environment=studioCardsEnvironment?.texture;}
 if(electronBloom)electronBloom.enabled=false;
 if(electronGrid)electronGrid.visible=false;
 for(const light of electronLights)light.visible=false;
 document.body.classList.remove('electron-lab');
 document.body.classList.toggle('museum-exhibit',active);
}
const electronViews={
 'magnetic-orbit':{point:[-.03,2,.1425],radius:.90,direction:[.10,.09,1]},
 'photoelectric-effect':{point:[.26,1.40,0],radius:1.48,direction:[.18,.13,1]}
};
let inspectionParts=new Map();
function inspectElectrons(active){
 for(const [part,visible] of inspectionParts)part.visible=visible;
 inspectionParts.clear();
 if(active&&asset)for(const root of [asset,dynamic])root?.traverse(part=>{
  if(part.userData.electronPeripheral||/^(Spherical_vacuum_beam_bulb|Evacuated_borosilicate_tube|Sealed_phototube_end_window)/.test(part.name)){
   inspectionParts.set(part,part.visible);part.visible=false;
  }
 });
 host?.querySelector('.electron-charge-readout')?.remove();
 if(asset)asset.userData.electronVectorsEnabled=active||!!museumExhibit?.section;
 host?.classList.toggle('electron-inspection',active);
 if(host)host.dataset.electronInspection=String(active);
}
function updateViewButtons(){
 controls.minDistance=viewMode==='part'?.08:.45;
 refreshPartPanel();
 styleElectronStage();
 museumExhibit?.onCameraMode?.(viewMode);
 const gunView=document.querySelector('[data-gun-view]');if(gunView)gunView.setAttribute('aria-pressed',String(viewMode==='detail'));
 if(museumExhibit){document.querySelector('[data-section="true"]')?.setAttribute('aria-pressed',String(museumExhibit.section&&viewMode!=='detail'));document.querySelector('[data-section="false"]')?.setAttribute('aria-pressed',String(!museumExhibit.section&&viewMode!=='detail'));}
 document.querySelector('#precision-detail')?.setAttribute('aria-pressed',String(viewMode==='detail'));
 document.querySelector('#precision-phenomenon')?.setAttribute('aria-pressed',String(viewMode==='phenomenon'));
 document.querySelector('#precision-labels')?.setAttribute('aria-pressed',String(showLabels));
 let button=document.querySelector('#precision-electrons');
 if(electronViews[modelId]){
  if(!button){
   button=document.createElement('button');button.id='precision-electrons';button.type='button';
   button.textContent='观察电子';button.title='放大电子路径并剖开玻璃包壳';
   document.querySelector('#precision-phenomenon')?.after(button);
  }
  button.setAttribute('aria-pressed',String(viewMode==='electron'));
 }else button?.remove();
 inspectElectrons(viewMode==='electron'||(viewMode==='detail'&&modelId==='magnetic-orbit'));
 if(museumExhibit?.section&&asset)asset.userData.electronVectorsEnabled=true;
 if(host)host.dataset.viewMode=viewMode;
}
function electronFocus(){return new T.Vector3(...electronViews[modelId].point);}
function observeElectrons(){
 if(!ready||!electronViews[modelId])return;
 if(viewMode==='electron'){reset();return;}
 const profile=electronViews[modelId];
 const center=electronFocus(),direction=new T.Vector3(...profile.direction).normalize();
 const distance=profile.radius/Math.tan(T.MathUtils.degToRad(16))/Math.min(1,camera.aspect);
 controls.target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);
 viewMode='electron';macro=false;followPoint=null;controls.update();dirty=true;updateViewButtons();
}

// Fit the perspective frustum to oriented part bounds. Keeping the camera axis
// midway between the limiting projected edges improves balance on asymmetric rigs.
export function measureFraming(assetRoot,dynamicRoot,aspect=1.6,id=''){
 const direction=new T.Vector3(...(EXHIBIT_PROFILES[id]?.hero||[.5,.4,1])).normalize();
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize();
 const up=new T.Vector3().crossVectors(direction,right);
 const verticalSlope=Math.tan(T.MathUtils.degToRad(16));
 const horizontalSlope=verticalSlope*Math.max(.1,aspect);
 const bounds=new T.Box3(),point=new T.Vector3();
 const wholeBench=true;
 let leftLimit=Infinity,rightLimit=-Infinity,bottomLimit=Infinity,topLimit=-Infinity;
 let nearest=-Infinity,farthest=Infinity;
 function includePoint(x,y,z,transform){
  point.set(x,y,z);
  if(transform)point.applyMatrix4(transform);
  if(id==='acoustic-doppler')point.y=Math.max(0,point.y);
  bounds.expandByPoint(point);
  const depth=point.dot(direction),horizontal=point.dot(right),vertical=point.dot(up);
  nearest=Math.max(nearest,depth);farthest=Math.min(farthest,depth);
  rightLimit=Math.max(rightLimit,horizontal+depth*horizontalSlope);
  leftLimit=Math.min(leftLimit,horizontal-depth*horizontalSlope);
  topLimit=Math.max(topLimit,vertical+depth*verticalSlope);
  bottomLimit=Math.min(bottomLimit,vertical-depth*verticalSlope);
 }
 function includeBox(box,transform){
  if(!box||box.isEmpty())return;
  const lo=box.min,hi=box.max;
  for(let i=0;i<8;i++)includePoint(i&1?hi.x:lo.x,i&2?hi.y:lo.y,i&4?hi.z:lo.z,transform);
 }
 function include(object){
  if(!object.visible||(!wholeBench&&object.userData.ignoreForSubjectFraming))return;
  if(object.geometry){
   const owner=object.isInstancedMesh?object:object.geometry;
   if(!owner.boundingBox)owner.computeBoundingBox();
   includeBox(owner.boundingBox,object.matrixWorld);
  }
  for(const child of object.children)include(child);
 }
 for(const root of [assetRoot,dynamicRoot]){root.updateWorldMatrix(true,true);include(root);}
 if(id==='acoustic-doppler')includeBox(new T.Box3(new T.Vector3(-6.5,0,-3.8),new T.Vector3(4.5,5.1,3.8)));
 if(bounds.isEmpty())throw Error('No visible geometry to frame: '+id);
 const depthCentre=(nearest+farthest)*.5;
 const center=right.clone().multiplyScalar((rightLimit+leftLimit)*.5)
  .addScaledVector(up,(topLimit+bottomLimit)*.5).addScaledVector(direction,depthCentre);
 const cameraDepth=Math.max((rightLimit-leftLimit)/(2*horizontalSlope),
  (topLimit-bottomLimit)/(2*verticalSlope),nearest+.12);
 const distance=Math.max(.6,(cameraDepth-depthCentre)*1.16);
 const size=bounds.getSize(new T.Vector3());
 if(![distance,...center.toArray(),...size.toArray()].every(Number.isFinite))throw Error('Nonfinite camera framing: '+id);
 return {size,center,direction,distance};
}
function setCamera(preserve=false,prior){
 const aspect=host.clientWidth/Math.max(1,host.clientHeight);
 let {size,center,direction,distance}=measureFraming(asset,dynamic,aspect,modelId);
 if(museumExhibit?.section){
  const p=museumExhibit.focus;
  const target=new T.Vector3(...p.point),axis=new T.Vector3(...p.direction).normalize();
  const fit=p.radius/Math.tan(T.MathUtils.degToRad(16))/Math.min(1,aspect);
  center.copy(target);direction.copy(axis);distance=fit;
  homePose={target,position:target.clone().addScaledVector(axis,fit)};
 }else homePose={target:center.clone(),position:center.clone().addScaledVector(direction,distance)};controls.target.copy(center);camera.position.copy(homePose.position);macro=false;viewMode='overall';followPoint=null;
 if(!preserve)partSelection=null;
 if(preserve&&prior){viewMode=prior.viewMode||'overall';let part=viewMode==='part'?partInfo():null;if(viewMode==='part'&&!part){viewMode='overall';partSelection=null;}const target=part?.center||(viewMode==='electron'?electronFocus():viewMode==='detail'?detailFocus():center);controls.target.copy(target);camera.position.copy(target).addScaledVector(prior.direction,viewMode==='electron'?electronViews[modelId].radius/Math.tan(T.MathUtils.degToRad(16))/Math.min(1,aspect):viewMode==='part'?partDistance(part.radius):viewMode==='detail'?Math.max(.5,prior.distance||2):Math.max(4,distance*clamp(prior.ratio,.50,1.8)));macro=viewMode==='detail'||viewMode==='part';if(macro)followPoint=target.clone();}
 host.dataset.cameraFit=JSON.stringify({size:size.toArray(),distance,aspect,position:camera.position.toArray()});controls.update();updateViewButtons();
}
function makeLabels(){
 labelLayer=document.createElement('div');labelLayer.className='precision-label-layer';labelLayer.setAttribute('aria-label','模型部件标注');host.append(labelLayer);
 labelSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');labelSvg.classList.add('precision-leaders');host.append(labelSvg);
 const info=window.PrecisionManifest?.[modelId];labelElements=(info?.labels||[]).map((v,i)=>{const node=asset.getObjectByName(v.node);if(!node)return null;const semantic=asset.userData.precisionAnnotations?.[i],spec=semantic?.position?null:ANNOTATION_BINDINGS[modelId]?.[i],target=spec?asset.getObjectByName(spec.node):null;if(semantic?.position&&node.parent)node.position.copy(node.parent.worldToLocal(new T.Vector3(...semantic.position)));const el=document.createElement('button');el.type='button';el.className='precision-callout';el.innerHTML=`<i>${String(i+1).padStart(2,'0')}</i><b></b>`;let text=semantic?.text||v.text;if(modelId==='magnetic-orbit'&&i===2)text=currentParams.species==='proton'?'理想质子注入点':'电子束源';if(modelId==='entropy-processes'&&currentParams.mode==='free')text=['左侧气体初态','移除隔板与膨胀通道','右侧膨胀空间'][i];el.querySelector('b').textContent=text;el.setAttribute('aria-label',text);el.title=text;
  el.onclick=()=>inspectPart(i);
  labelLayer.append(el);const line=document.createElementNS('http://www.w3.org/2000/svg','path');const tip=document.createElementNS('http://www.w3.org/2000/svg','circle');tip.setAttribute('r','2.4');labelSvg.append(line,tip);return{node,el,line,tip,index:i,binding:target?{node:target,offset:spec.local}:null};}).filter(Boolean);
}
function attr(el,name,value){
 const str=String(value);
 if(el.getAttribute(name)!==str)el.setAttribute(name,str);
}
function positionLabels(){
 if(!labelLayer)return;if(labelLayer.hidden===showLabels)labelLayer.hidden=!showLabels;if(labelSvg.hidden!==!showLabels)labelSvg.hidden=!showLabels; if(!showLabels)return;
 const width=host.clientWidth,height=host.clientHeight;
 host.classList.toggle('compact-callouts',width<=480);
 attr(labelSvg,'viewBox',`0 0 ${width} ${height}`);
 const columns=[[],[]];
 for(const label of labelElements){
  const live=asset?.userData.precisionAnnotations?.[label.index];
  const anchor=live?.position ? new T.Vector3(...live.position) :
   label.binding ? label.binding.node.localToWorld(new T.Vector3(...label.binding.offset)) : label.node.getWorldPosition(new T.Vector3());
  anchor.project(camera);
  const x=(anchor.x*.5+.5)*width,y=(.5-anchor.y*.5)*height;
  const visible=Math.abs(anchor.z)<1 && x>4 && x<width-4 && y>8 && y<height-12 &&
   !(viewMode==='detail' && modelId==='projectile' && label.index!==0) && !(viewMode==='electron' && modelId==='photoelectric-effect' && label.index===1);
  if(label.el.hidden===visible)label.el.hidden=!visible;
  label.line.style.display=label.tip.style.display=visible?'':'none';
  if(!visible)continue;
  const caption=label.el.lastElementChild;
  if(live?.text){const text=window.PhysicsLocale?.t(live.text)||live.text;attr(caption,'data-i18n-key',live.text);attr(label.el,'data-i18n-aria',live.text);if(caption.textContent!==text)caption.textContent=text;attr(label.el,'aria-label',text);}
  if(label.el.tabIndex!==0)label.el.tabIndex=0;const canonical='近看 · '+(live?.text||window.PrecisionManifest?.[modelId]?.labels?.[label.index]?.text||caption.textContent);attr(label.el,'data-i18n-title',canonical);attr(label.el,'title',window.PhysicsLocale?.t(canonical)||canonical);
  label.el.removeAttribute('aria-expanded');attr(label.el,'aria-controls','precision-part-inspector');
  columns[Number(x>=width/2)].push({label,x,y,w:label.el.offsetWidth,h:label.el.offsetHeight});
 }
 for(const [side,entries] of columns.entries()){
  entries.sort((a,b)=>a.y-b.y);
  let next=9;
  for(const entry of entries){
   entry.top=Math.max(next,entry.y-entry.h/2);
   next=entry.top+entry.h+6;
  }
  let limit=height-42;
  for(const entry of entries.slice().reverse()){
   entry.top=Math.max(3,Math.min(entry.top,limit-entry.h));
   limit=entry.top-6;
  }
  for(const {label,x,y,w,h,top} of entries){
   const left=side?width-w-10:10, start=side?left:left+w, mid=top+h/2;
   label.el.style.transform=`translate(${left}px,${top}px)`;
   const elbow=x+Math.sign(start-x)*Math.min(Math.abs(x-start)*.45,Math.abs(y-mid),22);
   attr(label.line,'d',`M ${start} ${mid} H ${elbow} L ${x} ${y}`);
   attr(label.tip,'cx',x);attr(label.tip,'cy',y);
  }
 }

}
function reflectLoadedExhibit(m){
 const descriptor=window.PrecisionManifest?.[m.id];
 host.dataset.asset=m.id;
 host.dataset.assetHash=descriptor?.sha256||descriptor?.assetSha256||'';
 updateViewButtons();
 const badge=document.querySelector('#sculpture-kind');const notes={'acoustic-doppler':'球面波前 · 波面运动已减速','rotating-coil':'磁极剖开展示 · 几何按展示缩放','compton-scattering':'探测器结构剖视 · 理想点角度散射','hydrogen-spectrum':'能级与概率分布示意 · 非经典电子轨道','matter-wave-uncertainty':'复振幅与概率包络 · 空间按展示缩放','infinite-well':'势阱内概率密度 · 空间按展示缩放','quantum-tunneling':'复波函数与势垒 · 波幅采用同一比例','radioactive-decay':'代表性核群体 · 数量读数为期望值','nuclear-binding':'核子组成与结合能示意','particle-conservation':'守恒与阈值筛查 · 候选末态轨迹示意'};if(badge)badge.textContent=notes[m.id]||(m.chapter>=14?'物理空间表达 · 尺度按展示缩放':'独立实验装配 · 尺度按展示缩放');
}
async function build(m,p,t,preserve){
 if(!preserve)partSelection=null;const token=++request;ready=false;host.dataset.ready='false';delete host.dataset.error;loadState(preserve?'ready':'loading');setStatus(preserve?'正在更新器件…':'正在载入精细模型…');const prior=homePose?{direction:camera.position.clone().sub(controls.target).normalize(),ratio:camera.position.distanceTo(controls.target)/homePose.position.distanceTo(homePose.target),distance:camera.position.distanceTo(controls.target),viewMode,macro,museumSection:museumExhibit?.section}:null;
 try{
  const source=await loadAsset(m.id);if(token!==request)return;if(!sceneOwned(m.id)){signature='';return;}
  clear();currentSource=source;asset=source.clone(true);asset.traverse(o=>{if(o.material)o.material=Array.isArray(o.material)?o.material.map(m=>finishThinVessel(m.clone(),T)):finishThinVessel(o.material.clone(),T);});scene.add(asset);updateBenchContact(asset);trimAssetCache();dynamic=new T.Group();dynamic.name='physical-field-and-motion';scene.add(dynamic);
  const displayModel=electricalDisplayModel(m);
  if(m.id==='magnetic-orbit')asset.userData.museumLinearOrbit=true;
  const A=createPrecisionHelpers(dynamic),factories={...createUpperAnimations(A),...createWaveThermalAnimations(A),...createModernAnimations(A)};
   if(!factories[m.id])throw Error('缺少独立物理动画：'+m.id);animation=finishRelativityCoordinates(A,asset,displayModel,p,finishProbabilityCoordinates(A,asset,displayModel,p,finishScientificStaging(A,asset,displayModel,p,finishElectricalExhibit(A,asset,displayModel,p,factories[m.id](asset,displayModel,p)))));
   if(MUSEUM_IDS.has(m.id)){
    museumExhibit=createMuseumExhibit(A,asset,displayModel,host,{section:preserve?prior?.museumSection:undefined,onView:()=>{setCamera(false);dirty=true;}});
    const baseUpdate=animation.update.bind(animation);
    const instrumentReading=displayModel.compute(p,0);
    animation.update=(params,time)=>{
     baseUpdate(params,time);
     museumExhibit?.update(params,instrumentReading);
    };
   }else destroyMuseumInterface(host);
   animation.update(p,t);if(renderer.capabilities.isWebGL2===false)scene.traverse(o=>{for(const m of o.material?[].concat(o.material):[])adaptMaterialForContext(m);});asset.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);setCamera(preserve,prior);makeLabels();ready=true;lastTime=NaN;dirty=true;reflectLoadedExhibit(m);setStatus('拖动旋转 · 滚轮缩放 · 精细装配');
  host.dataset.ready='false';
 }catch(e){if(token!==request)return;if(!sceneOwned(m.id)||e.name==='AbortError'){signature='';return;}errorLog.push({id:m.id,message:e.message});console.error('Precision model error',m.id,e);setStatus('模型载入失败：'+e.message);host.dataset.error=e.message;loadState('error');ready=false;}
}
function applyPose(p,t){
 if(!animation.timeInvariant||!Number.isFinite(lastTime)){
    animation.update(p,t);dirty=true;
    if(viewMode==='part'&&partSelection){const part=partInfo();if(part&&followPoint){const delta=part.center.clone().sub(followPoint);controls.target.add(delta);camera.position.add(delta);followPoint=part.center.clone();}}
    if(viewMode==='detail'&&EXHIBIT_PROFILES[modelId]?.detail.track){
     asset.updateMatrixWorld(true);const f=detailFocus();
     if(followPoint){const d=f.clone().sub(followPoint);controls.target.add(d);camera.position.add(d);}
     followPoint=f;
    }
   }
 lastTime=t;
 if(animation.timeInvariant)host.dataset.frameTime=String(t);
}
let coverRoot,sectionCovers=[];
function prepareFrameView(){
  if(coverRoot!==asset){
    coverRoot=asset;sectionCovers=[];
    asset?.traverse(o=>{if(o.userData.gallerySectionCover)sectionCovers.push(o)});
  }
  for(const cover of sectionCovers)cover.visible=viewMode!=='detail'&&viewMode!=='phenomenon';
  camera.layers.enable(1);if(((viewMode==='detail'||(viewMode==='part'&&!partInfo()?.auxiliary))&&currentModel?.chapter<14)||((currentModel?.chapter>=5&&currentModel?.chapter<=8||modelId==='photoelectric-effect')&&viewMode==='overall'&&!museumExhibit?.section))camera.layers.disable(1);
}
// Measure consecutive active frames, never loading time or a background gap.
// Only the offscreen passes change resolution. Canvas, labels and captures
// retain their full display dimensions throughout the interaction.
let shadowKey='',keyShadow,fullShadowSize,headroom=0;
let qualityStep=0,previousPaint=0,elapsed=0,samples=0,dragging=false,appliedRatio=0;
let cameraBusy=false;
function resetBudget(){
 qualityStep=0;previousPaint=0;elapsed=0;samples=0;headroom=0;
}
function motionBudget(active,now){
 if(!active){previousPaint=elapsed=samples=0;return}
 const dt=now-previousPaint;previousPaint=now;
 if(dt<8||dt>220)return;
 elapsed+=dt;samples++;
 if(samples<12)return;
 const avg=elapsed/samples;
 headroom=avg<18?headroom+1:0;
 if(avg>31&&qualityStep<2)qualityStep+=avg>55?2:1;
 else if(headroom>=8&&qualityStep>0){qualityStep--;headroom=0;}
 qualityStep=Math.min(2,qualityStep);
 elapsed=samples=0;
}
function configurePasses(active){
 const variableShadow=active&&qualityStep>0&&modelId!=='magnetic-orbit'&&modelId!=='photoelectric-effect';
 const shadowSize=variableShadow?Math.min(fullShadowSize,1024):fullShadowSize;
 if(keyShadow&&keyShadow.mapSize.x!==shadowSize){
  keyShadow.mapSize.set(shadowSize,shadowSize);
  keyShadow.map?.dispose();keyShadow.map=null;
  keyShadow.mapPass?.dispose();keyShadow.mapPass=null;
  renderer.shadowMap.needsUpdate=true;
 }
 const native=renderer.getPixelRatio();
 const step=active&&cameraBusy&&canvasWidth*canvasHeight*native*native>950000?Math.max(qualityStep,1):qualityStep;
 const ratio=active&&step?Math.min(native,step===1?Math.max(.9,native*.78):Math.max(.75,native*.60)):native;
 if(appliedRatio===ratio)return;
 composer.setPixelRatio(ratio);
 if(compatibilityAA)compatibilityAA.uniforms.resolution.value.set(1/(canvasWidth*ratio),1/(canvasHeight*ratio));
 appliedRatio=ratio;
 host.dataset.motionScale=String(ratio/native);
}
function updateViewport(){
  const W=Math.round(host.clientWidth),H=Math.round(host.clientHeight);if(!W||!H)return false;
  const ratio=livePixelRatio(W,H);
  if(canvasWidth!==W||canvasHeight!==H||renderer.getPixelRatio()!==ratio){
   const prior=homePose?{direction:camera.position.clone().sub(controls.target).normalize(),ratio:camera.position.distanceTo(controls.target)/homePose.position.distanceTo(homePose.target),distance:camera.position.distanceTo(controls.target),viewMode,macro,museumSection:museumExhibit?.section}:null;
   canvasWidth=W;canvasHeight=H;resetBudget();appliedRatio=0;
   if(renderer.getPixelRatio()!==ratio){renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);}
   renderer.setSize(W,H,false);composer.setSize(W,H);camera.aspect=W/H;camera.updateProjectionMatrix();
   if(compatibilityAA)compatibilityAA.uniforms.resolution.value.set(1/(W*ratio),1/(H*ratio));
   if(ready&&prior)setCamera(true,prior);
   dirty=true;
  }
 return true;
}
function syncDisplayedFrame(){
 if(motionAO)motionAO.enabled=true;
 if(renderer){renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}
 const live=window.PhysicsStudio?.state,p=live?.model?.id===modelId?live.params:currentParams,t=live?.model?.id===modelId?live.time:currentTime;
 if(!ready||host?.dataset.ready!=='true'||!p||modelId+JSON.stringify(p)!==signature)throw Error('请在模型更新完成后导出图像。');
 if(lastTime!==t)applyPose(p,t);if(!updateViewport())throw Error('请在模型更新完成后导出图像。');asset.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);prepareFrameView();controls.update();configurePasses(false);composer.render();positionLabels();host.dataset.frameTime=String(t);dirty=false;
}
function render(m,p,t){
 if(contextLost||document.hidden)return;cancelPending(m.id);
 const target=document.querySelector('#sculpture-host');if(!target)return;
 try{
  init(target);if(environmentNeedsRestore)rebuildStudioEnvironment();const previousHost=host;host=target;if(host.dataset.environment!==studioEnvironment){host.dataset.environment=studioEnvironment;host.dataset.environmentReady=String(studioEnvironment!=='loading');}currentModel=m;currentParams=p;currentTime=t;
  if(renderer.domElement.parentElement!==target){
   target.append(renderer.domElement);
   if(labelLayer)target.append(labelLayer);
   if(labelSvg)target.append(labelSvg);
   if(ready&&modelId===m.id){
    animation?.mountPanel?.(target);
    museumExhibit?.mount(target);
    museumExhibit?.update(p,m.compute(p,t));
    reflectLoadedExhibit(m);
    if(previousHost?.dataset.cameraFit)target.dataset.cameraFit=previousHost.dataset.cameraFit;
   }else if(!ready){
    if(previousHost?.dataset.error)signature='';
    loadState('loading');
   }
   const exposure=document.querySelector('#precision-exposure');
   if(exposure)exposure.value=String(renderer.toneMappingExposure);
   dirty=true;
  }
  const sig=m.id+JSON.stringify(p);if(sig!==signature){const preserve=modelId===m.id;if(!preserve){resetBudget();dragging=false;}modelId=m.id;signature=sig;build(m,p,t,preserve);}
  if(!updateViewport())return;
  refreshPartPanel();
  const now=performance.now();
  if(ready&&lastTime!==t&&(now-lastPaint>=14||!Number.isFinite(lastTime))){
   applyPose(p,t);
  }
  const cameraActive=dragging||now<cameraMotionUntil;
  if(cameraBusy!==cameraActive){cameraBusy=cameraActive;dirty=true;}
  const playing=window.PhysicsStudio?.state.running&&!animation?.timeInvariant;
  const moving=!!(ready&&(cameraActive||playing)&&!document.querySelector('#modal')?.open);
  if(moving!==fastMotion){fastMotion=moving;dirty=true;}
  controls.update();
  if(dirty){
   prepareFrameView();
   motionBudget(moving,now);
   configurePasses(moving);
   if(motionAO)motionAO.enabled=!moving;
   // Only static apparatus can reuse shadows. Dynamic traces do not cast.
   const key=[modelId,viewMode,museumExhibit?.section,camera.layers.mask].join(':');
   const staticRig=modelId==='magnetic-orbit'||modelId==='photoelectric-effect'||(cameraActive&&!playing);

   renderer.shadowMap.autoUpdate=!moving||key!==shadowKey||host.dataset.ready!=='true'||!staticRig;
   if(renderer.shadowMap.autoUpdate)shadowKey=key;
   if(renderer.shadowMap.autoUpdate)renderer.shadowMap.needsUpdate=true;
   composer.render();positionLabels();
   attr(host,'data-camera-pose',JSON.stringify({position:camera.position.toArray(),target:controls.target.toArray()}));
   if(ready){
    attr(host,'data-precision',levels.get(currentSource)||'full');
    host.dataset.frameTime=String(lastTime);attr(host,'data-param-hash',paramHash(p));
    if(host.dataset.ready!=='true'){host.dataset.ready='true';host.dataset.contextState='ready';host.dataset.graphicsAPI=renderer.capabilities.isWebGL2===false?'webgl1':'webgl2';host.dataset.runtimeId=RUNTIME_ID;loadState('ready');}
    setStatus(levels.get(currentSource)==='limited'?'细节未完整载入，可刷新重试':dynamic?.userData.mechanismStatus||(host.clientWidth<=480?'拖动旋转 · 点编号看标注':'拖动旋转 · 滚轮缩放'));
   }
   dirty=false;lastPaint=now;
  }
 }catch(e){available=false;errorLog.push({id:m.id,message:e.message});console.error(e);setStatus('三维显示发生错误：'+e.message);}
}
function partInfo(){return inspectionTarget(T,asset,modelId,partSelection,window.PrecisionManifest?.[modelId],ANNOTATION_BINDINGS,dynamic);}
function partDistance(radius){return Math.max(.10,radius/Math.tan(T.MathUtils.degToRad(camera.fov/2))*1.10/Math.min(1,camera.aspect));}
function refreshPartPanel(){
 if(!host)return;
 if(!partPanel){partPanel=document.createElement('div');partPanel.className='precision-part-inspector';partPanel.innerHTML='<div><strong></strong><small hidden></small></div><button type="button">返回概览</button>';partPanel.id='precision-part-inspector';partPanel.setAttribute('role','region');partPanel.setAttribute('aria-label','局部近看');partPanel.querySelector('button').onclick=()=>{const index=partSelection?.index;reset();labelElements.find(l=>l.index===index)?.el.focus({preventScroll:true});};}
 if(partPanel.parentElement!==host)host.append(partPanel);
 const info=viewMode==='part'?partInfo():null;if(partPanel.hidden!==!info)partPanel.hidden=!info;document.body.classList.toggle('part-inspection',!!info);
 if(info){const canonical='近看 · '+info.title;partPanel.querySelector('strong').dataset.i18nKey=canonical;const text=window.PhysicsLocale?.t(canonical)||canonical;if(partPanel.querySelector('strong').textContent!==text)partPanel.querySelector('strong').textContent=text;const note=partPanel.querySelector('small');note.hidden=!info.note;note.dataset.i18nKey=info.note;const textNote=window.PhysicsLocale?.t(info.note)||info.note;if(note.textContent!==textNote)note.textContent=textNote;}
}
function inspectPart(index){
 if(!ready||!asset||!Number.isInteger(index))return false;
 const live=asset.userData.precisionAnnotations?.[index],label=window.PrecisionManifest?.[modelId]?.labels?.[index];if(!label)return false;
 partSelection={id:modelId,index,nodeName:live?.inspectNode||null,title:MUSEUM_IDS.has(modelId)&&viewMode==='detail'?live?.text:null};const info=partInfo();if(!info){partSelection=null;return false;}
 const direction=info.direction?new T.Vector3(...info.direction).normalize():camera.position.clone().sub(controls.target).normalize();viewMode='part';macro=true;followPoint=info.center.clone();controls.minDistance=.08;controls.target.copy(info.center);camera.position.copy(info.center).addScaledVector(direction,partDistance(info.radius));controls.update();dirty=true;updateViewButtons();return true;
}
function detailFocus(){if(modelId==='magnetic-orbit'&&currentParams?.species==='proton'){const boundary=asset?.getObjectByName('ideal-proton-injection');if(boundary){const box=visibleBounds(T,boundary);if(!box.isEmpty())return box.getCenter(new T.Vector3());}}const d=EXHIBIT_PROFILES[modelId]?.detail;if(!d)return homePose.target.clone();const n=d.node?asset?.getObjectByName(d.node):null;if(n){const b=visibleBounds(T,n);if(!b.isEmpty())return b.getCenter(new T.Vector3());}return new T.Vector3(...d.point);}
function reset(){if(!homePose)return;partSelection=null;controls.target.copy(homePose.target);camera.position.copy(homePose.position);macro=false;viewMode='overall';followPoint=null;controls.update();dirty=true;updateViewButtons();}
function detail(){if(!homePose||!ready)return;if(viewMode==='detail'){reset();return;}if(museumExhibit&&!museumExhibit.section)document.querySelector('[data-section="true"]')?.click();const p=EXHIBIT_PROFILES[modelId],center=detailFocus(),direction=p?.detail.direction?new T.Vector3(...p.detail.direction).normalize():camera.position.clone().sub(controls.target).normalize(),distance=(p?.detail.radius||.8)/Math.tan(T.MathUtils.degToRad(16))*1.10/Math.min(1,camera.aspect);viewMode='detail';macro=true;followPoint=center.clone();controls.target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);controls.update();dirty=true;updateViewButtons();}
function phenomenon(){if(!homePose)return;if(viewMode==='phenomenon'){reset();return;}const p=EXHIBIT_PROFILES[modelId]?.phenomenon||{direction:[.2,1,1],zoom:.95};viewMode='phenomenon';macro=false;followPoint=null;controls.target.copy(homePose.target);camera.position.copy(homePose.target).addScaledVector(new T.Vector3(...p.direction).normalize(),homePose.position.distanceTo(homePose.target)*p.zoom);controls.update();dirty=true;updateViewButtons();}
function labels(){showLabels=!showLabels;dirty=true;updateViewButtons();}
document.addEventListener('click',e=>{if(window.PhysicsSculpture?.runtimeId!==RUNTIME_ID)return;if(e.target.closest('#precision-retry')){if(contextLost){renderer?.forceContextRestore();return;}if(!window.PrecisionManifest?.[modelId]){location.reload();return;}signature='';dirty=true;}if(e.target.closest('#precision-electrons'))observeElectrons();if(e.target.closest('#precision-detail'))detail();if(e.target.closest('#precision-phenomenon'))phenomenon();if(e.target.closest('#precision-labels'))labels();const b=e.target.closest('#precision-params');if(b){const open=document.body.classList.toggle('precision-params-open');b.setAttribute('aria-expanded',String(open));}});
document.addEventListener('input',e=>{if(window.PhysicsSculpture?.runtimeId!==RUNTIME_ID||!renderer)return;if(e.target.id==='precision-exposure'){renderer.toneMappingExposure=+e.target.value;dirty=true;}});
// Render the current pose at the requested resolution and restore the live buffers.
function photograph(){
 syncDisplayedFrame();
 const width=host.clientWidth,height=host.clientHeight;
 const oldRatio=renderer.getPixelRatio();
 const ratio=Math.min(2560/Math.max(width,height),4);
 const photo=document.createElement('canvas');
 try{
  renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
  composer.setPixelRatio(ratio);composer.setSize(width,height);
  composer.render();
  photo.width=renderer.domElement.width;photo.height=renderer.domElement.height;
  photo.getContext('2d').drawImage(renderer.domElement,0,0);
 }finally{
  renderer.setPixelRatio(oldRatio);renderer.setSize(width,height,false);
  composer.setPixelRatio(oldRatio);composer.setSize(width,height);dirty=true;
 }
 return scientificCapture(photo,host);
}
const publicAPI={hasAsset:id=>cache.has(id),cancelPendingAssets:cancelPending,get runtimeId(){return RUNTIME_ID},get contextState(){return contextLost?'lost':ready?'ready':'loading'},retry(){if(contextLost)renderer?.forceContextRestore();else{available=true;signature='';dirty=true;}},refreshLanguage(){
 // Only these instruments bake language into canvas textures during assembly.
 if(['matter-wave-uncertainty','infinite-well','quantum-tunneling','lorentz-spacetime','relativistic-energy','radioactive-decay','nuclear-binding'].includes(modelId))signature='';
 lastTime=NaN;dirty=true;
},render,reset,detail,photograph,toggleLabels:labels,capture:()=>{syncDisplayedFrame();return scientificCapture(renderer.domElement,host).toDataURL('image/png')},preview:()=>{syncDisplayedFrame();return scientificCapture(renderer.domElement,host).toDataURL('image/jpeg',.84)},get available(){return available},get ready(){return ready},get mechanismCount(){return Object.keys(window.PrecisionManifest||{}).length},get active(){return modelId},get errors(){return errorLog},get lightingState(){return{mode:scene?.environment===studioCardsEnvironment?.texture?'gallery-cards':'studio-hdr',intensity:scene?.environmentIntensity,ready:studioEnvironment!=='loading'};},get surfaceStats(){const finishes={},repaired=[];asset?.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){const kind=m.userData.manufacturedFinish||m.name;finishes[kind]=(finishes[kind]||0)+1;}if(o.geometry.userData.repairedUVFaces)repaired.push({name:o.name,faces:o.geometry.userData.repairedUVFaces});});return{finishes,repaired};},get frameStats(){return{renders:renderer?.info.render.frame,geometries:renderer?.info.memory.geometries,textures:renderer?.info.memory.textures,triangles:renderer?.info.render.triangles,drawCalls:renderer?.info.render.calls}},get inspectionTarget(){const i=partInfo();return i?{title:i.title,nodes:i.nodes,unresolved:i.unresolved,auxiliary:i.auxiliary,center:i.center.toArray(),radius:i.radius,note:i.note}:null;},inspectPart,get partInspection(){return partSelection?{...partSelection}:null},get cameraState(){return{position:camera?.position.toArray(),target:controls?.target.toArray()}},get sceneTypes(){return Object.fromEntries(Object.entries(window.PrecisionManifest||{}).map(([id,v])=>[id,v.title]));},setView(mode){if(mode==='2d'&&museumExhibit)reset();const el=document.querySelector('#sculpture-host'),canvas=document.querySelector('#scene');if(el)el.hidden=mode==='2d';if(canvas)canvas.style.visibility=mode==='2d'?'visible':'hidden';}};
export {T,GLTFLoader,createUpperAnimations,createWaveThermalAnimations,createModernAnimations};
(window.PhysicsRendererEngines||(window.PhysicsRendererEngines={}))[RUNTIME_ID]=publicAPI;

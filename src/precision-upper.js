/* Physics-to-joint bindings for the upper volume. Instrument geometry and wire
 * routes are authored in Blender; parameter-dependent winding surfaces are
 * refitted to those routes. Analytic vectors/tracers remain separate overlays.
 * Time is physical time, already scaled by UI. */
import {Brush,Evaluator,SUBTRACTION} from 'three-bvh-csg';
import {MeshBVH} from 'three-mesh-bvh';
import {carrierVisual} from './electron-visuals.js';
// A reused GLB mesh may appear under several transforms. Only reuse a world
// space tree when both the exact transform and the source buffers still match.
const contactTrees=new WeakMap();
function contactTree(T,mesh){
 const source=mesh.geometry,position=source.attributes.position,index=source.index;
 const list=contactTrees.get(source)||[];
 const hit=list.find(c=>c.position===position&&c.version===position.version&&
   c.index===index&&c.indexVersion===index?.version&&c.matrix.equals(mesh.matrixWorld));
 if(hit)return hit.tree;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',position.clone());
 if(index)geometry.setIndex(index.clone());
 geometry.applyMatrix4(mesh.matrixWorld);
 const tree=new MeshBVH(geometry,{indirect:true});
 list.unshift({position,version:position.version,index,indexVersion:index?.version,matrix:mesh.matrixWorld.clone(),tree});
 if(list.length>3)list.pop();
 contactTrees.set(source,list);
 return tree;
}
export function createUpperAnimations(A) {
  const {T,dynamic,clamp,TAU}=A;
  const G=9.81,K=8.9875517923e9,MU0=4e-7*Math.PI;
  const colors={green:'#316d55',blue:'#367d9a',amber:'#ba8738',red:'#ad6258'};
  const mat=c=>A.material(c,{roughness:.42,metalness:.12});
  const materials=Object.fromEntries(Object.entries(colors).map(([k,c])=>[k,mat(c)]));
  const node=(r,n)=>{const o=r.getObjectByName(n);if(!o)throw new Error(`Precision upper asset ${r.name||'(scene)'} is missing joint "${n}"`);return o;};
  const part=(r,prefix)=>{let found;r.traverse(o=>{if(!found&&o.name.startsWith(prefix))found=o;});if(!found)throw new Error(`Precision upper asset joint "${r.name}" is missing part "${prefix}"`);return found;};
  const metric=(m,p,t,i)=>m.compute(p,t).metrics[i].value;
  const metadata=(root,key,fallback)=>{let value=root.userData[key];if(value===undefined)root.traverse(o=>{if(value===undefined&&o.userData[key]!==undefined)value=o.userData[key];});return value??fallback;};
  function firstSphereContact(root,ball,at,flight,radius,speedBound,extraRoots=[]){
    const started=globalThis.performance?.now()??Date.now(),epsilon=2e-6,swept=new T.Box3();for(let i=0;i<=160;i++)swept.expandByPoint(new T.Vector3(...at(flight*i/160)));swept.expandByScalar(radius+.001);root.updateMatrixWorld(true);const colliders=[];let queries=0;
    const insideRoot=(o,parent)=>{for(let p=o;p;p=p.parent)if(p===parent)return true;return false;},receiver=root.getObjectByName('realistic-impact-receiver');
    const visited=new Set();for(const assembly of[root,...extraRoots]){assembly.updateMatrixWorld(true);assembly.traverse(mesh=>{if(visited.has(mesh)||!mesh.isMesh||!mesh.geometry?.attributes.position||insideRoot(mesh,ball))return;visited.add(mesh);for(let p=mesh;p;p=p.parent)if(!p.visible)return;const bounds=new T.Box3().setFromObject(mesh);if(!bounds.intersectsBox(swept))return;colliders.push({mesh,tree:null,bounds,name:mesh.name,receiver:!!receiver&&insideRoot(mesh,receiver)});});}
      const distance=t=>{const center=new T.Vector3(...at(t));let best=Infinity,hit=null;for(const collider of colliders){if(collider.bounds.distanceToPoint(center)>best)continue;queries++;if(!collider.tree)collider.tree=contactTree(T,collider.mesh);const result=collider.tree.closestPointToPoint(center,{},0,best);if(result&&result.distance<best){best=result.distance;hit={name:collider.name,receiver:collider.receiver,point:result.point.toArray(),triangle:result.faceIndex};}}return{gap:best-radius,hit,center};};
      let time=0,previous=0,steps=0;for(;steps<8192;steps++){const sample=distance(time);if(sample.gap<=epsilon){if(sample.gap<0&&time>previous){let lo=previous,hi=time;for(let j=0;j<32;j++){const mid=(lo+hi)/2;if(distance(mid).gap>epsilon)lo=mid;else hi=mid;}time=lo;}const contact=distance(time);if(time===0&&contact.gap< -epsilon)throw Error('Sphere emission overlaps '+contact.hit?.name);return{time,position:at(time),obstacle:contact.hit?.name,receiver:!!contact.hit?.receiver,point:contact.hit?.point,triangle:contact.hit?.triangle,clearance:contact.gap,steps:steps+1,queries,candidateMeshes:colliders.length,rebuildMilliseconds:(globalThis.performance?.now()??Date.now())-started};}
        if(time>=flight||!Number.isFinite(sample.gap))return{time:flight,position:at(flight),receiver:true,steps:steps+1,queries,candidateMeshes:colliders.length,rebuildMilliseconds:(globalThis.performance?.now()??Date.now())-started};previous=time;const next=Math.min(flight,time+.9*sample.gap/Math.max(speedBound,1e-9));if(next===time)throw Error('Continuous sphere clearance search stalled');time=next;}
      throw Error('Sphere first-contact search exceeded its convergence budget');

  }
  const state=(id,m,p,t)=>{const f=globalThis.PhysicsViewData?.[id];if(!f)throw new Error(`Missing PhysicsViewData[${id}]`);return f(p,t,m);};
  const line=(pts,c='green',r=.012)=>A.line(pts,colors[c]||c,r);
  const bead=(r=.055,c='amber')=>A.sphere(r,materials[c]);
  const position=(o,v)=>o.position.set(...v);
  const arrow=(c='blue',fine=false)=>{const width=fine?.004:.014,lengthHead=fine?.055:.13,radiusHead=fine?.018:.052,ink=fine?new T.MeshBasicMaterial({color:colors[c],toneMapped:false}):materials[c];const shaft=A.rod([0,0,0],[0,.1,0],width,ink);const head=A.mesh(new T.ConeGeometry(radiusHead,lengthHead,16),ink);shaft.layers.set(1);head.layers.set(1);return {parts:[shaft,head],set(a,b){const d=new T.Vector3(...b).sub(new T.Vector3(...a)),length=d.length();shaft.visible=head.visible=length>1e-8;if(length<=1e-8)return;d.normalize();const tip=new T.Vector3(...b),base=tip.clone().addScaledVector(d,-Math.min(lengthHead,length*.4));A.setRod(shaft,a,base.toArray());head.position.copy(base).addScaledVector(d,Math.min(lengthHead/2,length*.2));head.scale.setScalar(Math.min(1,length/(lengthHead*2.5)));head.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);}};};
  const inspectGroup=(name,objects)=>{const g=new T.Group();g.name=name;dynamic.add(g);for(const o of objects.filter(Boolean))g.add(o);return g;};
  const circle=(cx,cy,cz,r,plane='xy')=>Array.from({length:97},(_,i)=>{const a=TAU*i/96;return plane==='xz'?[cx+r*Math.cos(a),cy,cz+r*Math.sin(a)]:[cx+r*Math.cos(a),cy+r*Math.sin(a),cz];});
  const recolor=(o,c,opacity)=>o.traverse(x=>{if(!x.isMesh)return;x.material=Array.isArray(x.material)?x.material.map(z=>z.clone()):x.material.clone();for(const z of Array.isArray(x.material)?x.material:[x.material]){z.color.set(c);if(opacity!==undefined){z.transparent=true;z.opacity=opacity;z.depthWrite=false;}}});
  // A missing pointer identifies an older GLB, not permission to construct a
  // replacement instrument. All angles are local to the authored gauge root.
  const gauge=(root,name,{min=0,max,unit,metricIndex})=>{
    const dial=root.getObjectByName(name),pointer=dial?.getObjectByName('gauge-pointer');
    return value=>{if(!dial)return;const fraction=clamp((value-min)/(max-min),0,1);
      const readingState={value,unit,min,max,metricIndex,polarity:Math.sign(value),overRange:value>max,underRange:value<min,pointerAvailable:!!pointer,fraction};
      dial.userData.precisionGauge=readingState;if(pointer){pointer.rotation.z=Math.PI*.75-Math.PI*1.5*fraction;pointer.userData.precisionGauge=readingState;}
    };
  };
  const wheelSpin=(root,x)=>root.traverse(o=>{if(o.name.startsWith('wheel-')){const radius=o.userData.realisticRollingRadius;o.rotation.z=-x/(Number.isFinite(radius)&&radius>0?radius:.13);}});
  const roundedWireRoute=(points,radius=.020,steps=8)=>{const result=[points[0].slice()];for(let i=1;i<points.length-1;i++){const p=new T.Vector3(...points[i-1]),q=new T.Vector3(...points[i]),r=new T.Vector3(...points[i+1]),left=p.sub(q),right=r.sub(q),distance=Math.min(radius,left.length()*.25,right.length()*.25);if(distance<1e-8)continue;const start=q.clone().addScaledVector(left.normalize(),distance),end=q.clone().addScaledVector(right.normalize(),distance);result.push(start.toArray());for(let j=1;j<=steps;j++){const u=j/steps;result.push(start.clone().multiplyScalar((1-u)**2).addScaledVector(q,2*u*(1-u)).addScaledVector(end,u*u).toArray());}}result.push(points.at(-1).slice());return result;};
  function fitWindingWire(mesh,points,radius){
    // Refit an authored physical lead once per parameter build. Its original
    // cached GLB geometry remains immutable; the new owned surface has caps.
    mesh.geometry=new T.BufferGeometry();mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.setScalar(1);mesh.userData.tubeRadius=radius;mesh.userData.tubeSides=16;A.setTube(mesh,points);
    const g=mesh.geometry,sides=16,sideCount=g.attributes.position.count,positions=new Float32Array((sideCount+2*(sides+1))*3),normals=new Float32Array(positions.length),indices=Array.from(g.index.array);positions.set(g.attributes.position.array);normals.set(g.attributes.normal.array);
    for(let end=0;end<2;end++){const base=sideCount+end*(sides+1),ring=end?sideCount-sides:0,centre=points[end?points.length-1:0],direction=new T.Vector3(...centre).sub(new T.Vector3(...points[end?points.length-2:1])).normalize();for(let j=0;j<=sides;j++){const k=base+j;positions.set(j===sides?centre:positions.subarray((ring+j)*3,(ring+j+1)*3),k*3);normals.set(direction.toArray(),k*3);}for(let j=0;j<sides;j++){const a=base+j,b=base+(j+1)%sides,c=base+sides;indices.push(...(end?[c,a,b]:[c,b,a]));}}
    g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();mesh.layers.set(0);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.noAO=false;mesh.userData.precisionPhysicalWindingWire={points:points.map(p=>p.slice()),radius};
  }
  const rectangle=(u,x0=-2.2,x1=2.2,z0=-.8,z1=.8,y=.45)=>{const lengths=[x1-x0,z1-z0,x1-x0,z1-z0],L=lengths.reduce((a,b)=>a+b,0);let q=((u%1)+1)%1*L;if(q<lengths[0])return[x0+q,y,z0];q-=lengths[0];if(q<lengths[1])return[x1,y,z0+q];q-=lengths[1];if(q<lengths[2])return[x1-q,y,z1];q-=lengths[2];return[x0,y,z1-q];};
  const result={};

  result.projectile=(root,m,p)=>{
    const barrel=node(root,'barrel'),ball=node(root,'projectile');
    const a=p.angle*Math.PI/180,vx=p.v*Math.cos(a),vy=p.v*Math.sin(a);
    const flight=metric(m,p,0,1),range=metric(m,p,0,0),apex=metric(m,p,0,2);
    // One spatial scale for both axes preserves gravity and launch angle.
    const s=Math.min(5/Math.max(range,.01),2.45/Math.max(apex,.01));
    const groundY=metadata(root,'realisticLaunchGroundY',.65),pivotOffset=metadata(root,'realisticLauncherPivotOffset',null),retreat=metadata(root,'kinematicLaunchMuzzleRetreat',0),launchY=groundY+p.height*s;
    barrel.rotation.z=a;barrel.position.y=launchY-retreat*Math.sin(a);
    const elevation=node(root,'launcher-elevation'),support=node(root,'launcher-support');
    if(pivotOffset!==null){barrel.position.x=-2.5-retreat*Math.cos(a);const pivotX=-2.5-pivotOffset*Math.cos(a),pivotY=launchY-pivotOffset*Math.sin(a);elevation.position.set(pivotX,pivotY,0);support.position.set(pivotX,(.32+pivotY-.10)/2,-.35);support.scale.y=pivotY-.42;const foot=root.getObjectByName('Launcher_elevation_foot');if(foot){foot.position.x=pivotX;foot.position.z=-.35;}}
    else{elevation.position.y=barrel.position.y-.07;support.scale.y=barrel.position.y-.42;support.position.y=(.32+barrel.position.y-.1)/2;}
    const at=t=>[-2.5+vx*t*s,groundY+(p.height+vy*t-G*t*t/2)*s,0];
    const trajectory=line(Array.from({length:161},(_,i)=>at(flight*i/160)),'green',.009);
    trajectory.name='projectile-ideal-trajectory';
    if(pivotOffset!==null){trajectory.layers.set(1);const receiver=root.getObjectByName('realistic-impact-receiver'),landingX=-2.5+range*s;if(receiver)receiver.position.x=landingX;const annotations=root.userData.precisionAnnotations||=[{},{},{}];if(metadata(root,'metrologyVersion',0)>=15)annotations[0]={...annotations[0],text:'弹簧发射器与观察窗',position:barrel.localToWorld(new T.Vector3(-.75,0,.110)).toArray()};annotations[1]={...annotations[1],text:'理想抛射轨迹',position:at(flight*.55),inspectNode:'projectile-ideal-trajectory'};annotations[2]={...annotations[2],text:'落点与水平射程',position:[landingX,receiver?.userData.contactTop??groundY-metadata(root,'realisticProjectileRadius',.085),.25]};}
    const contact=retreat>0?firstSphereContact(root,ball,at,flight,metadata(root,'realisticProjectileRadius',.085),s*Math.max(Math.hypot(vx,vy),Math.hypot(vx,vy-G*flight))):null;
    if(contact)root.userData.precisionProjectileContact=contact;
    const velocity=arrow('blue'),gravity=arrow('amber');
    return {update(p,t){const u=clamp(t,0,contact?.time??flight),q=at(u),captured=!!contact&&t>=contact.time;position(ball,q);dynamic.userData.mechanismStatus=captured&&!contact.receiver?'返撞捕获 · 运动止于首次接触；曲线与读数为理想解':'';velocity.set(q,[q[0]+(captured?0:vx*s*.15),q[1]+(captured?0:(vy-G*u)*s*.15),q[2]]);gravity.set(q,[q[0],q[1]-.32,q[2]]);}};
  };
  result['circular-motion']=(root,m,p)=>{
    const rotor=node(root,'rotor'),displayRadius=.40+(p.r-.2)/4.8,particleZ=metadata(root,'metrologyOrbitParticleZ',.15),traceZ=metadata(root,'metrologyOrbitTraceZ',.18);node(root,'radial-arm');
    for(const name of['orbit-particle','Inertia_bead_clamp','Radial_clamp_lock'])node(rotor,name).position.x=displayRadius;
    root.userData.precisionPhysics={...root.userData.precisionPhysics,displayRadius,physicalRadius:p.r,mappingNote:'Display radius = 0.40 + (physical radius - 0.2) / 4.8; scene distances use schematic scaling.'};
    const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[1]={...annotations[1],text:'旋转半径（示意缩放）'};
    const orbitTrace=line(circle(0,1.8,traceZ,displayRadius),'green',.008);orbitTrace.layers.set(1);const v=arrow('blue'),a=arrow('amber');inspectGroup('circular-acceleration-vector',a.parts);
    return {update(p,t){const w=TAU/p.period,ang=w*t,c=Math.cos(ang),s=Math.sin(ang),q=[displayRadius*c,1.8+displayRadius*s,particleZ+.07];rotor.rotation.z=ang;
      annotations[1].position=rotor.localToWorld(new T.Vector3(displayRadius/2,0,.08)).toArray();
      // The slider changes the schematic orbit; vector magnitudes retain the
      // physical radius and a fixed scale across parameter changes.
      const vl=.012*w*p.r,al=.0015*w*w*p.r;v.set(q,[q[0]-vl*s,q[1]+vl*c,q[2]]);a.set(q,[q[0]-al*c,q[1]-al*s,q[2]]);}};
  };
  result['river-crossing']=(root,m,p)=>{
    const boat=node(root,'boat'),q=state('river-crossing',m,p,0);
    const uniform=metadata(root,'metrologyRiverUniformScale',false);boat.rotation.y=-q.headingRad;let sx=4.5/Math.max(p.width,Math.abs(q.drift),1),halfSpan=1.1;
    if(uniform){boat.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(boat),origin=boat.getWorldPosition(new T.Vector3()),extentX=Math.max(Math.abs(bounds.min.x-origin.x),Math.abs(bounds.max.x-origin.x)),extentZ=Math.max(Math.abs(bounds.min.z-origin.z),Math.abs(bounds.max.z-origin.z)),halfX=metadata(root,'metrologyFlumeInnerHalfX',2.93),halfZ=metadata(root,'metrologyFlumeInnerHalfZ',1.46),margin=.025,maxWidth=2*(halfZ-extentZ-margin),maxDrift=2*(halfX-extentX-margin);if(maxWidth<=0||maxDrift<=0)throw Error('Finite boat envelope does not fit the flume');sx=Math.min(maxWidth/p.width,Math.abs(q.drift)>1e-10?maxDrift/Math.abs(q.drift):Infinity);halfSpan=p.width*sx/2;for(const [name,z,c]of[['source',halfSpan,'green'],['target',-halfSpan,'amber']]){const datum=line([[-halfX+.05,.485,z],[halfX-.05,.485,z]],c,.003);datum.name='metrology-'+name+'-bank-reference';datum.layers.set(1);}root.userData.precisionRiverMapping={uniform:true,scale:sx,physicalWidth:p.width,displayWidth:p.width*sx,physicalDrift:q.drift,displayDrift:q.drift*sx,sourceBankZ:halfSpan,targetBankZ:-halfSpan,hullMargin:margin,arrivalDefinition:'The boat origin crosses the bank-reference section; outer tank walls are containment, not the model river banks.'};const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[0]={...annotations[0],text:'起始岸参考截面（非槽壁）',position:[-q.drift*sx/2,.58,halfSpan]};annotations[1]={...annotations[1],text:'船参考点与对水航向（统一比例）'};annotations[2]={...annotations[2],text:'目标岸参考截面（非槽壁）',position:[q.drift*sx/2,.58,-halfSpan]};}
    const offset=-q.drift*sx/2,at=u=>[offset+q.vx*u*sx,.49,uniform?halfSpan-q.vy*u*sx:1.1-2.2*q.vy*u/p.width];
    line([at(0),at(q.endTime)],'amber',.009);
    const particles=Array.from({length:35},(_,i)=>({b:bead(.023,'blue'),x:(i*.61803398875)%1,z:((i*.38196601125)%1)*2.1-1.05}));
    return {update(p,t){const v=state('river-crossing',m,p,t);position(boat,at(v.time));if(uniform){dynamic.userData.mechanismStatus='统一比例映射；到岸按船参考点跨越岸参考截面定义，箱壁不代表河岸';root.userData.precisionAnnotations[1].position=boat.localToWorld(new T.Vector3(0,.12,.015)).toArray();}for(const j of particles)position(j.b,[-2.6+5.2*((j.x+p.current*t*sx/5.2)%1),.47,j.z]);}};
  };
  function configureRamp(root,p){const ramp=node(root,'ramp'),a=p.angle*Math.PI/180;ramp.rotation.z=a;
    const padOffset=metadata(root,'kinematicRampPadOffset',null);
    for(const [name,x]of[['ramp-support-1',1.4],['ramp-support-2',4.4]]){const o=node(root,name),head=o.children.find(v=>v.name.startsWith('kinematic-ramp-head')),fork=o.children.find(v=>v.name.startsWith('kinematic-ramp-fork'));o.scale.setScalar(1);const column=part(o,'Telescoping_upright');
      if(padOffset!==null&&head&&fork){const qx=-2.6+x*Math.cos(a)+padOffset*Math.sin(a),qy=.65+x*Math.sin(a)-padOffset*Math.cos(a),height=qy-.10-.25;o.position.set(qx,.25,0);column.scale.y=height;column.position.y=height/2;head.position.y=fork.position.y=qy-.25;head.rotation.z=a;fork.rotation.z=0;part(o,'Support_height_lock').position.y=.08;}
      else{const height=.65+x*Math.sin(a)-.25;o.position.set(-2.6+x*Math.cos(a),.25,0);column.scale.y=height;column.position.y=height/2;part(o,'Support_height_lock').position.y=height*.5;}}
    return ramp;}
  result['incline-friction']=(root,m,p)=>{
    configureRamp(root,p);const cart=node(root,'cart'),weight=arrow('amber'),normal=arrow('blue'),friction=arrow('red');
    return {update(p,t){const q=state('incline-friction',m,p,t),x=4.85-4.5*q.s/p.length;cart.position.set(x,.29,0);const a=q.angle,v=[-2.6+x*Math.cos(a)-.29*Math.sin(a),.65+x*Math.sin(a)+.29*Math.cos(a),.3],fs=.006;
      weight.set(v,[v[0],v[1]-p.m*G*fs,v[2]]);normal.set(v,[v[0]-Math.sin(a)*q.normal*fs,v[1]+Math.cos(a)*q.normal*fs,v[2]]);friction.set(v,[v[0]+Math.cos(a)*q.friction*fs,v[1]+Math.sin(a)*q.friction*fs,v[2]]);}};
  };
  result['atwood-machine']=(root,m,p)=>{
    const pulley=node(root,'pulley'),left=node(root,'mass-left'),right=node(root,'mass-right');node(root,'rope-left').visible=false;node(root,'rope-right').visible=false;
    const ropes=[A.rod([-.48,3,0],[-.48,1.8,0],.019,materials.green),A.rod([.48,3,0],[.48,1.8,0],.019,materials.green)];
    const arc=A.tube(Array.from({length:65},(_,i)=>{const a=Math.PI*i/64;return[.48*Math.cos(a),3+.48*Math.sin(a),0];}),.019,materials.green);
    if(metadata(root,'realisticVersion',0)>=13)for(const rope of[...ropes,arc]){rope.castShadow=true;rope.receiveShadow=true;rope.userData.noAO=false;}
    // One fixed display scale preserves both masses' common displacement while
    // keeping their hanger eyes below the sheave over the supported mass range.
    const a=metric(m,p,0,0),scale=.07;
    const hangerTop=mass=>{let hanger;mass.traverse(o=>{if(!hanger&&/^Mass_hanger\d*$/.test(o.name))hanger=o;});if(!hanger)return .35;mass.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(hanger),top=bounds.getCenter(new T.Vector3());top.y=bounds.max.y;return mass.worldToLocal(top).y;};
    const leftTop=hangerTop(left),rightTop=hangerTop(right);
    return {update(p,t){const u=clamp(t,0,1.5),s=.5*a*u*u*scale;left.position.y=1.55+s;right.position.y=1.55-s;pulley.rotation.z=-s/.48;A.setRod(ropes[0],[-.48,3,0],[-.48,left.position.y+leftTop,0]);A.setRod(ropes[1],[.48,3,0],[.48,right.position.y+rightTop,0]);}};
  };
  result['collision-lab']=(root,m,p)=>{
    const left=node(root,'cart-left'),right=node(root,'cart-right'),v1=metric(m,p,0,0),v2=metric(m,p,0,1),tc=1.6;
    // A single common affine map for both bodies and both collision phases.
    const all=[p.u1*-tc,p.u2*-tc,v1*2.4,v2*2.4,0],lo=Math.min(...all),hi=Math.max(...all),s=3.4/Math.max(hi-lo,1),cx=-(lo+hi)*s/2;
    left.position.y=right.position.y=.555;
    const va=arrow('red'),vb=arrow('blue');
    return {update(p,t){const u=clamp(t,0,4),a=u<tc?p.u1:v1,b=u<tc?p.u2:v2,x1=cx-.525+a*(u-tc)*s,x2=cx+.525+b*(u-tc)*s;left.position.x=x1;right.position.x=x2;wheelSpin(left,x1);wheelSpin(right,x2);va.set([x1,1,.15],[x1+a*.07,1,.15]);vb.set([x2,1.15,.15],[x2+b*.07,1.15,.15]);}};
  };
  result['work-braking']=(root,m,p)=>{
    const vehicle=node(root,'vehicle'),stop=metric(m,p,0,1),distance=metric(m,p,0,0),s=4.8/distance,v=arrow('blue'),f=arrow('red');
    line([[-2.4,.18,.65],[2.4,.18,.65]],'amber',.008);
    return {update(p,t){const u=clamp(t,0,stop),x=-2.4+s*(p.v*u-.5*p.mu*G*u*u),speed=Math.max(0,p.v-p.mu*G*u);vehicle.position.x=x;wheelSpin(vehicle,x+2.4);v.set([x,.95,.1],[x+speed*.035,.95,.1]);f.set([x,.65,.4],[x-(u<stop?p.mu*p.m*G*.008:0),.65,.4]);}};
  };
  result['rolling-race']=(root,m,p)=>{
    configureRamp(root,p);const roller=node(root,'roller'),radius=.28+(p.radius-.1)*(.37/.7);roller.scale.setScalar(radius/.32);
    const shapes={cylinder:node(roller,'roller-cylinder'),sphere:node(roller,'roller-sphere'),ring:node(roller,'roller-ring'),adjustable:node(roller,'roller-adjustable')};
    const selected=Math.abs(p.beta-.5)<1e-9?'cylinder':Math.abs(p.beta-.4)<1e-9?'sphere':Math.abs(p.beta-1)<1e-9?'ring':'adjustable';
    for(const[key,shape]of Object.entries(shapes))shape.visible=key===selected;
    // Bound the complete finite weight/fastener assembly inside the rim bore;
    // beta remains the ideal inertia parameter, not a measurement of this rig.
    shapes.adjustable.updateWorldMatrix(true,true);const inverse=shapes.adjustable.matrixWorld.clone().invert(),point=new T.Vector3(),rim=part(shapes.adjustable,'Adjustable_inertia_rim');let rimBore=Infinity;
    rim.traverse(o=>{const attr=o.geometry?.attributes.position;if(!attr)return;const matrix=inverse.clone().multiply(o.matrixWorld);for(let j=0;j<attr.count;j++){point.fromBufferAttribute(attr,j).applyMatrix4(matrix);rimBore=Math.min(rimBore,Math.hypot(point.x,point.y));}});
    const envelopeLimit=rimBore-.004;let maxMassCentre=.27;
    for(let i=0;i<4;i++){const mass=node(shapes.adjustable,'mass-'+i),angle=i*TAU/4,dx=Math.cos(angle),dy=Math.sin(angle),origin=mass.getWorldPosition(new T.Vector3()).applyMatrix4(inverse);mass.traverse(o=>{const attr=o.geometry?.attributes.position;if(!attr)return;const matrix=inverse.clone().multiply(o.matrixWorld);for(let j=0;j<attr.count;j++){point.fromBufferAttribute(attr,j).applyMatrix4(matrix).sub(origin);const along=point.x*dx+point.y*dy,acrossSquared=Math.max(0,point.x*point.x+point.y*point.y-along*along);maxMassCentre=Math.min(maxMassCentre,Math.sqrt(Math.max(0,envelopeLimit*envelopeLimit-acrossSquared))-along);}});}
    maxMassCentre=Math.max(0,maxMassCentre);const massRadius=maxMassCentre*Math.sqrt(p.beta);for(let i=0;i<4;i++){const a=i*TAU/4;node(shapes.adjustable,'mass-'+i).position.set(massRadius*Math.cos(a),massRadius*Math.sin(a),0);}
    root.userData.precisionPhysics={...root.userData.precisionPhysics,idealInertiaParameter:p.beta,massCentreDisplayRadius:massRadius,maxMassCentreDisplayRadius:maxMassCentre,massAssemblyEnvelopeLimit:envelopeLimit};
    if(selected==='adjustable'){const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[1]={...annotations[1],text:'可调重块（行程示意，不反算惯量）'};}
    return {update(p,t){const q=state('rolling-race',m,p,t);roller.position.set(4.85-4.5*q.s/p.length,.06+radius,0);roller.rotation.z=q.rotation;}};
  };
  result['venturi-flow']=(root,m,p)=>{
    node(root,'venturi-shell').visible=false;node(root,'throat').visible=false;
    const left=node(root,'pressure-left'),right=node(root,'pressure-right'),q=state('venturi-flow',m,p,0),pressureGauge=gauge(root,'Differential_pressure_gauge',{min:-250,max:250,unit:'kPa',metricIndex:0}),normalized=metadata(root,'kinematicVenturiNormalize',false),ratio=p.r2/p.r1,radialNorm=normalized?1/Math.max(1,ratio):1,pressureDatum=normalized?1.80:1.72;
    pressureGauge(metric(m,p,0,0));
    // Closed cross-section of a real hollow glass wall: outer axial profile,
    // outlet annulus, reversed bore profile, and inlet annulus. The lathe axis
    // is rotated onto X, retaining the model's exact wide-to-narrow taper.
    const profile=[];for(let i=0;i<=120;i++){const u=i/120;profile.push(new T.Vector2(.535*q.radiusAt(u)/p.r1*radialNorm,-2.7+5.4*u));}
    for(let i=120;i>=0;i--){const u=i/120;profile.push(new T.Vector2(.5*q.radiusAt(u)/p.r1*radialNorm,-2.7+5.4*u));}profile.push(profile[0].clone());
    const glass=A.material('#e5f1ef',{roughness:.045,metalness:0,opacity:1,transmission:1});glass.side=T.DoubleSide;glass.thickness=.035;glass.ior=1.517;glass.attenuationDistance=4;glass.depthWrite=true;
    let wallGeometry=new T.LatheGeometry(profile,64);
    if(normalized){
      const started=globalThis.performance?.now()??Date.now(),evaluator=new Evaluator(),brushes=new Set(),ports=[];evaluator.useGroups=false;evaluator.attributes=['position','normal','uv'];let keep=null;
      try{wallGeometry.rotateZ(-Math.PI/2);wallGeometry.translate(0,1.2,0);wallGeometry.clearGroups();let body=new Brush(wallGeometry,glass);brushes.add(body);body.updateMatrixWorld(true);
        for(const column of[left,right]){const u=clamp((column.position.x+2.7)/5.4,0,1),sideScale=q.radiusAt(u)/p.r1*radialNorm,innerRadius=.5*sideScale,outerRadius=.535*sideScale,bottom=1.2+Math.max(innerRadius*.25,innerRadius-.06),top=1.2+outerRadius+.08,cutterGeometry=new T.CylinderGeometry(.038,.038,top-bottom,48);cutterGeometry.translate(column.position.x,(top+bottom)/2,0);cutterGeometry.clearGroups();const cutter=new Brush(cutterGeometry,glass),target=new Brush(new T.BufferGeometry(),glass);brushes.add(cutter);brushes.add(target);cutter.updateMatrixWorld(true);target.updateMatrixWorld(true);body=evaluator.evaluate(body,cutter,SUBTRACTION,target);ports.push({x:column.position.x,bottom,top,holeRadius:.038,riserInnerRadius:.030,innerRadius,outerRadius});}
        wallGeometry=body.geometry;keep=wallGeometry;wallGeometry.computeBoundingBox();wallGeometry.computeBoundingSphere();root.userData.precisionVenturiPorts={booleanOperations:2,ports,rebuildMilliseconds:(globalThis.performance?.now()??Date.now())-started,disposedTemporaryGeometries:brushes.size-1};
      }finally{for(const brush of brushes){brush.disposeCacheData();if(brush.geometry!==keep)brush.geometry.dispose();}}
    }
    const wall=A.mesh(wallGeometry,glass);wall.name='venturi-glass-wall';wall.userData.precisionVenturiWall=true;if(!normalized){wall.rotation.z=-Math.PI/2;wall.position.y=1.2;}
    const outletRadius=.5*ratio*radialNorm;
    if(normalized){const cradleRadius=metadata(root,'kinematicVenturiCradleRadius',.58);for(const side of['left','right']){const sideScale=radialNorm*(side==='right'?ratio:1);node(root,'venturi-flange-'+side).scale.set(1,sideScale,sideScale);const cradle=node(root,'venturi-cradle-'+side);cradle.scale.set(1,sideScale,sideScale);cradle.traverse(o=>{if(o.userData.metrologyCradleFastener)o.scale.x=sideScale;});const stem=root.getObjectByName(side==='left'?'kinematic-venturi-support-left':'venturi-support-right');if(stem){const tip=1.2-cradleRadius*sideScale;stem.scale.y=tip-.3475;stem.position.y=(.3475+tip)/2;}}}
    else{node(root,'venturi-flange-right').scale.setScalar(outletRadius/.5);node(root,'venturi-cradle-right').scale.setScalar(outletRadius/.5);const outletSupport=node(root,'venturi-support-right'),supportTop=1.2-outletRadius-.04;outletSupport.scale.y=supportTop-.35;outletSupport.position.y=(.35+supportTop)/2;}
    // Port bases enter the actual parameter-dependent bore through its glass
    // wall; their tops meet the pressure-column datum without disconnected tubing.
    for(const[name,column]of[['pressure-port-left',left],['pressure-port-right',right]]){const port=node(root,name),u=clamp((column.position.x+2.7)/5.4,0,1),base=1.2+(normalized?.535:.5)*q.radiusAt(u)/p.r1*radialNorm;port.position.set(column.position.x,base,0);port.scale.y=pressureDatum-base;}
    const pressureScale=.0012;for(const[o,val]of[[left,q.p1],[right,q.p2]]){o.scale.y=Math.max(.001,val*pressureScale);o.position.y=pressureDatum;}
    if(normalized){const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[0]={...annotations[0],position:[left.position.x,pressureDatum+left.scale.y+.07,0]};annotations[1]={...annotations[1],position:[right.position.x,pressureDatum+right.scale.y+.07,0]};annotations[2]={...annotations[2],position:[0,1.2+.535*q.radiusAt(.5)/p.r1*radialNorm,0]};}
    // Tube physical axial length is explicitly one metre. A volume coordinate
    // (not uniform x) conserves flux and accelerates tracers in the throat.
    const volume=p.flow*.001;const particles=Array.from({length:42},(_,i)=>({b:bead(.025,i%3?'green':'amber'),f:i/42,phi:i*2.3999632297,r:.7*Math.sqrt((i%7+.5)/7)}));
    const bins=240,cum=[0];for(let i=1;i<=bins;i++){const ra=q.radiusAt((i-.5)/bins)*.01;cum.push(cum.at(-1)+Math.PI*ra*ra/bins);}const total=cum.at(-1);
    return {update(p,t){for(const o of particles){const f=(o.f+volume*Math.max(t,0)/total)%1,u=q.positionAt(f),rad=.5*q.radiusAt(u)/p.r1*radialNorm;position(o.b,[-2.7+5.4*u,1.2+rad*o.r*Math.cos(o.phi),rad*o.r*Math.sin(o.phi)]);}}};
  };
  result['electric-dipole']=(root,m,p)=>{
    const left=node(root,'charge-left'),right=node(root,'charge-right'),probe=node(root,'charge-probe');
    const sep=clamp(p.distance*2,1,3.2),s=sep/p.distance,cy=1.5;
    left.position.x=-sep/2;right.position.x=sep/2;recolor(part(left,'Conductive_electrode'),p.q1>=0?colors.red:colors.blue);recolor(part(right,'Conductive_electrode'),p.q2>=0?colors.red:colors.blue);
    const charges=[[-p.distance/2,p.q1],[p.distance/2,p.q2]],field=(x,y,z)=>{let out=[0,0,0];for(const [cx,q]of charges){const d=[x-cx,y,z],r=Math.max(Math.hypot(...d),.025),f=K*q*1e-9/(r*r*r);out=out.map((v,j)=>v+d[j]*f);}return out;};
    // Sparse meridian samples retain the rotationally symmetric 3D Coulomb
    // field. Midpoint steps follow normalized E; negative seeds integrate
    // backwards, while arrowheads always follow the physical field direction.
    for(const[cx,Q]of charges){if(!Q)continue;for(let az=0;az<6;az++)for(let j=1;j<=4;j++){const polar=Math.PI*j/5,phi=TAU*az/6+(Q<0?Math.PI/6:0),core=.16/s;let x=cx+core*Math.cos(polar),y=core*Math.sin(polar)*Math.cos(phi),z=core*Math.sin(polar)*Math.sin(phi);const pts=[];
      for(let k=0;k<260;k++){const world=[x*s,cy+y*s,z*s];if(Math.abs(world[0])>2.8||world[1]<.25||world[1]>3.25||Math.abs(world[2])>1.5||charges.some(([xx])=>Math.hypot(x-xx,y,z)<.15/s))break;pts.push(world);const f=field(x,y,z),mag=Math.hypot(...f);if(mag<1e-9)break;const step=.025/s*Math.sign(Q),mid=[x+step*f[0]/mag/2,y+step*f[1]/mag/2,z+step*f[2]/mag/2],fm=field(...mid),mm=Math.hypot(...fm);if(mm<1e-9)break;x+=step*fm[0]/mm;y+=step*fm[1]/mm;z+=step*fm[2]/mm;}
      if(pts.length>1){const path=line(pts,Q>0?'red':'blue',.005);path.layers.set(1);path.userData.precisionFieldLine={charge:Q,integration:'Coulomb midpoint',direction:Math.sign(Q)};
        if(az%2===0&&j%2===0&&pts.length>8){const q=pts[Math.floor(pts.length*.52)],f=new T.Vector3(...field(q[0]/s,(q[1]-cy)/s,q[2]/s)).normalize(),head=A.mesh(new T.ConeGeometry(.023,.07,10),materials[Q>0?'red':'blue']);head.position.set(...q);head.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),f);head.layers.set(1);head.userData.precisionFieldDirection=f.toArray();}
      }
    }}
    inspectGroup('coulomb-field-display',dynamic.children.filter(o=>o.userData.precisionFieldLine||o.userData.precisionFieldDirection));
    root.userData.precisionAnnotations||=[{},{},{}];root.userData.precisionAnnotations[1]={text:'三维库仑电场线',position:[0,1.5,0],inspectNode:'coulomb-field-display',inspectPoint:[0,1.5,0],inspectRadius:2,inspectAllowEmpty:true,inspectNote:!p.q1&&!p.q2?'当前电荷为零，电场线为空':''};
    const py=clamp(cy+p.probe*s,.35,3.15);probe.position.set(0,py,0);const v=arrow('amber'),q=state('electric-dipole',m,p,0),mag=Math.hypot(q.Ex,q.Ey),len=.42*Math.tanh(mag/120);
    v.set([0,py,.12],[mag?len*q.Ex/mag:0,py+(mag?len*q.Ey/mag:0),.12]);return {update(){}};
  };
  result['gauss-sphere']=(root,m,p)=>{
    const volume=node(root,'charge-volume'),shell=node(root,'gaussian-shell'),q=state('gauss-sphere',m,p,0),s=1.25/Math.max(q.R,q.rg),R=q.R*s,rg=q.rg*s;
    volume.scale.setScalar(R/.62);recolor(volume,colors.green,p.type==='shell'?.1:.075);
    // Only the analytic population below depicts charge. The opaque template
    // markers would otherwise become a second, ghosted population in the glass.
    volume.traverse(o=>{if(o.name.startsWith('Charge_marker'))o.visible=false;});
    // The Blender shell is a named coordinate joint. The Gaussian integration
    // surface itself is mathematical geometry, transparent to internal charge.
    shell.visible=false;
    const surfaceStart=dynamic.children.length;
    const skinMat=A.material(colors.amber,{opacity:.035,roughness:.6});skinMat.side=T.DoubleSide;skinMat.depthWrite=false;
    const skin=A.mesh(new T.SphereGeometry(rg,40,24),skinMat);skin.position.set(0,1.65,0);
    line(circle(0,1.65,0,rg),'amber',.006);line(circle(0,1.65,0,rg,'xz'),'amber',.006);
    line(Array.from({length:97},(_,i)=>[0,1.65+rg*Math.cos(TAU*i/96),rg*Math.sin(TAU*i/96)]),'amber',.006);
    for(const phi of[-Math.PI/4,Math.PI/4])line(circle(0,1.65+rg*Math.sin(phi),0,rg*Math.cos(phi),'xz'),'amber',.004);
    inspectGroup('gaussian-integration-surface',dynamic.children.slice(surfaceStart));
    for(let j=0;j<36;j++){const y=1-2*(j+.5)/36,phi=j*2.3999632297,r=Math.sqrt(1-y*y),d=[r*Math.cos(phi),y,r*Math.sin(phi)],a=d.map((v,k)=>v*rg+(k===1?1.65:0)),len=.36*Math.tanh(q.E/120);arrow('blue').set(a,a.map((v,k)=>v+d[k]*len));}
    // Sparse interior dots make volume charge distinct from a hollow shell.
    for(let j=0;j<60;j++){const a=j*2.3999632297,y=1-2*(j+.5)/60,r=Math.sqrt(1-y*y),rad=R*(p.type==='shell'?1:Math.cbrt(((j*37)%61+.5)/61));const b=bead(.021,'green');position(b,[rad*r*Math.cos(a),1.65+rad*y,rad*r*Math.sin(a)]);}
    const probe=bead(.055,'amber');position(probe,[rg,1.65,0]);const sample=arrow('blue');sample.set([rg,1.65,0],[rg+.36*Math.tanh(q.E/120),1.65,0]);inspectGroup('gaussian-field-sample',[probe,...sample.parts]);return {update(){}};
  };
  result['dielectric-capacitor']=(root,m,p)=>{
    const left=node(root,'plate-left'),right=node(root,'plate-right'),dielectric=node(root,'dielectric'),q=state('dielectric-capacitor',m,p,0),gap=.65+(p.gap-.5)*1.35/7.5;
    left.position.x=-gap/2;right.position.x=gap/2;
    // Scale the active plate faces alone. Feet and machined terminal details
    // retain their sizes, while the stalk spans from foot to electrode edge.
    const areaScale=Math.sqrt(p.area/300);
    for(const plate of[left,right]){const face=part(plate,'Polished_capacitor_electrode');face.scale.set(1,areaScale,areaScale);part(plate,'Insulating_electrode_foot').position.y=-1.16;const stalk=part(plate,'Electrode_stalk'),bottom=-.9*areaScale,height=bottom+1.12;stalk.position.y=(-1.12+bottom)/2;stalk.scale.y=height/.1;plate.traverse(o=>{if(o.name.startsWith('Electrode_rear_stiffener')){o.scale.y=face.scale.y;o.position.z=Math.sign(o.position.z)*.50*face.scale.z;o.position.y=face.position.y-.03*face.scale.y;}if(o.parent===plate&&['Insulating_binding_post','Terminal_spindle','Terminal_cap','Terminal_retaining_washer'].some(prefix=>o.name.startsWith(prefix)))o.position.y+=.9*(areaScale-1);});}
    const slab=part(dielectric,'Dielectric_slab');slab.scale.set((gap-.075)/.34,areaScale,areaScale);recolor(slab,colors.green,.12);if(metadata(root,'realisticVersion',0)>=13){for(const mat of [].concat(slab.material)){mat.color.set('#e5dfc6');mat.opacity=1;mat.transparent=false;mat.depthWrite=true;mat.transmission=.92;mat.roughness=.06;mat.ior=1.49;mat.thickness=Math.max(.015,gap-.075);mat.attenuationColor?.set('#dbd3b8');mat.attenuationDistance=3;}}
    const bar=part(dielectric,'Dielectric_handling_bar');bar.scale.set((gap-.17)/.42,1,areaScale);bar.position.y=(dielectric.userData.realisticSlabRadius??.825)*areaScale+.05;part(dielectric,'Insertion_handle').position.y=bar.position.y+.1;
    const code=part(dielectric,'Dielectric_medium_code');code.position.y=bar.position.y+.051;code.position.z=(dielectric.userData.realisticLegendZ??.35)*areaScale;
    if(metadata(root,'capacitorBiasSockets',false)){
      const connected=p.mode==='voltage';
      const leads=[];
      for(const [side,suffix,plate] of [[-1,'positive',left],[1,'negative',right]]){
        const lug=node(plate,'Cell_plate_eye_'+suffix);
        lug.position.y+=.9*(areaScale-1);
        const plug=node(root,'Cell_lead_plug_'+suffix);
        const seat=connected?plug.userData.connectedPosition:plug.userData.parkPosition;
        plug.position.fromArray(seat);
        const [px,py,pz]=seat,ex=plate.position.x,ey=plate.position.y+lug.position.y;
        const outer=side*Math.max(Math.abs(ex)+.48,Math.abs(px)+.26);
        const controls=[[ex+side*.15,ey,0],[ex+side*.27,ey,0],[ex+side*.38,ey-.10,.12],
          [outer,ey*.57,.55],[px+side*.26,py+.38,.85],[px,py+.38,pz],[px,py+.174,pz]];
        const wire=node(root,'Cell_flexible_lead_'+suffix);
        fitWindingWire(wire,roundedWireRoute(controls,.14,12),.025);
        leads.push({wire,seat:seat.slice(),crimp:controls[0]});
      }
      const indicator=node(root,'Cell_bias_connection_indicator').material;
      indicator.color.set(connected?'#64874c':'#323b37');
      indicator.emissive?.set(connected?'#41692f':'#000000');
      root.userData.capacitorBoundary={connected,leads:leads.map(({wire,seat,crimp})=>({name:wire.name,seat,crimp}))};
      const dispose=()=>{leads.forEach(({wire})=>wire.geometry.dispose());root.removeEventListener('removed',dispose);};
      root.addEventListener('removed',dispose);
    }
    for(let j=0;j<5;j++)for(let k=0;k<3;k++){const y=1.6+(j-2)*.24*areaScale,z=(k-1)*.3*areaScale,len=Math.min(gap*.78,.1+.001*Math.sqrt(q.E));arrow('blue').set([-len/2,y,z],[len/2,y,z]);}
    return {update(){}};
  };
  function circuit(root,m,p,rc){node(root,rc?'capacitor-core':'coil-core');const sw=node(root,'switch-arm');if(rc)node(root,'resistor-core');sw.rotation.y=rc?(p.mode==='charge'?0:.45):(p.mode==='on'?0:.45);
    const authoredRoutes=metadata(root,'kinematicCircuitRoutes',null),routes=typeof authoredRoutes==='string'?JSON.parse(authoredRoutes):authoredRoutes;
    if(routes)for(const name of['Common storage branch','Supply to charge contact','Battery bypass return']){if(!Array.isArray(routes[name])||routes[name].length<2||routes[name].some(point=>!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)))throw Error('Invalid authored circuit route: '+name);}
    const stored=metadata(root,rc?'instrumentStorageRoutes':'instrumentCoilTerminalRoutes',null),connected=typeof stored==='string'?JSON.parse(stored):stored;if(metadata(root,'instrumentVersion',0)>=17&&!connected)throw Error('Connected storage routes missing from instrument v17');if(connected)for(const key of rc?['positive','negative']:['front','rear']){if(!Array.isArray(connected[key])||connected[key].length<2||connected[key].some(point=>!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)))throw Error('Invalid connected storage route: '+key);}
    const common=[0,.48,-.8],sourceOn=rc?p.mode==='charge':p.mode==='on',positive=rc?[1.4,1.38,0]:[1.5,.65,-.72],negative=rc?[1.6,1.38,0]:[1.5,.65,.72];
    const encodedSeries=metadata(root,'seriesAmmeterCircuit',null);
    const series=typeof encodedSeries==='string'?JSON.parse(encodedSeries):encodedSeries;
    const route=[common],hiddenSegments=new Set();
    function append(points,hidden=false){
      for(const point of points){
        const last=route.at(-1);
        if(Math.hypot(...point.map((value,i)=>value-last[i]))<1e-9)continue;
        if(hidden)hiddenSegments.add(route.length-1);
        route.push(point.slice());
      }
    }
    append(series?.common??routes?.['Common storage branch']??[[1.5,.45,-.8]]);
    append(rc&&connected?connected.positive:[positive]);
    if(rc)hiddenSegments.add(route.length-1);
    if(rc)append(connected?connected.negative:[negative]);else{
      // The visible copper winding, rather than a shortcut through the iron
      // core, carries the current cue. End leads clear the solid core surface.
      const turns=metadata(root,'metrologyCoilTurns',20),radius=metadata(root,'metrologyCoilRadius',.3),length=metadata(root,'metrologyCoilLength',.94),samples=Math.max(480,Math.ceil(turns*24));append(connected?connected.front:[[1.5+radius,.65,-.72]]);
      for(let i=0;i<=samples;i++){const u=i/samples,a=TAU*turns*u;append([[1.5+radius*Math.cos(a),.88+radius*Math.sin(a),-length/2+length*u]]);}
      append(connected?connected.rear:[[1.5+radius,.65,.72],negative]);
    }
    append([[1.5,.45,.8]]);
    if(series){
      append(series.meterIn);
      append([series.meterNegative],true);
      append(series.meterOut);
      append(series.resistor);
      append(sourceOn?series.return:series.returnToTee);
      if(sourceOn){
        append(series.negativeFeed);
        append([series.positiveFeed[0]],true);
        append(series.positiveFeed);
        append(series.supplyToContact);
      }else append(series.bypass.slice().reverse());
    }else{
      append([[.6,.45,.8],[.425,.62,.8],[-.425,.62,.8],[-.6,.45,.8],[-.9,.45,.8]]);
      if(sourceOn){
        append([[-2.2,.47,.8]]);
        append(routes?.['Supply to charge contact']??[[-2.2,.47,-.8],[-2.2,.45,-1.2],[.56,.45,-1.2],[.56,.48,-.8]]);
      }else append(routes?.['Battery bypass return']?.slice().reverse()??[[-.9,.45,-1],[-.9,.63,-1.2],[-.9,.55,-1.32],[.5,.52,-1.32]]);
    }
    const selectorAngle=sourceOn?0:.45;
    append([[.56*Math.cos(selectorAngle),.48,-.8-.56*Math.sin(selectorAngle)],common]);
    if(routes)root.userData.precisionCircuitRoute={authored:true,connectedStorage:!!connected,seriesAmmeter:!!series,sourceOn,points:route.map(point=>point.slice()),hiddenSegments:[...hiddenSegments]};
    const cumulative=[0];for(let i=1;i<route.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(...route[i].map((v,k)=>v-route[i-1][k])));const routeLength=cumulative.at(-1);
    const atDistance=distance=>{const d=((distance%routeLength)+routeLength)%routeLength;let lo=0,hi=route.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(cumulative[mid]<=d)lo=mid;else hi=mid;}const fraction=(d-cumulative[lo])/(cumulative[hi]-cumulative[lo]);return{point:route[lo].map((v,k)=>v+(route[hi][k]-v)*fraction),hidden:hiddenSegments.has(lo)};};
    const tracerRadius=series ? .057 : .034;
    const dots=Array.from({length:22},(_,i)=>({b:bead(tracerRadius,'amber'),u:i/22})),currentDirection=arrow('amber'),currentGauge=gauge(root,'Moving_coil_ammeter',{min:rc?-24:0,max:24,unit:rc?'mA':'A',metricIndex:rc?2:1});let field=[],charge;
    for(const dot of dots)dot.b.layers.set(1);
    if(rc&&!series){charge=A.mesh(new T.BoxGeometry(.25,.6,.38),A.material(colors.blue,{opacity:.3}));charge.position.set(1.5,.8,0);charge.layers.set(1);}else if(!rc){for(let j=0;j<6;j++)field.push(arrow('blue'));}
    return {update(p,t){const r=m.compute(p,Math.max(0,t)),current=r.metrics[rc?2:1].value*(rc?.001:1),tau=r.metrics[0].value;
      currentGauge(r.metrics[rc?2:1].value);const currentLength=.36*Math.tanh(current*(rc?1000:.5));currentDirection.set([0,.91,.8],[-currentLength,.91,.8]);
      // Integrating the exponential current avoids constant-speed current cues.
      const I0=rc?p.voltage/(p.resistance*1000):p.voltage/p.resistance,phase=rc?I0*tau*(1-Math.exp(-Math.max(0,t)/tau))*(p.mode==='charge'?1:-1):I0*(p.mode==='on'?Math.max(0,t)-tau*(1-Math.exp(-Math.max(0,t)/tau)):tau*(1-Math.exp(-Math.max(0,t)/tau)));
      for(const o of dots){const at=atDistance(o.u*routeLength+phase*(rc?600:.42));o.b.visible=!at.hidden&&Math.abs(current)>(rc?1e-7:1e-5);position(o.b,at.point);o.b.scale.setScalar(.5+.5*Math.tanh(Math.abs(current)*(rc?1000:.5)));}
      if(charge){charge.scale.y=Math.max(.001,r.metrics[1].value/24);charge.material.opacity=.08+.5*r.metrics[1].value/24;}else if(!rc){const len=.8*Math.tanh(Math.abs(current)/5);for(let j=0;j<field.length;j++){const x=1.5+(j%3-1)*.1,y=.83+Math.floor(j/3)*.1;field[j].set([x,y,.66],[x,y,.66+len]);}}
    }};
  }
  result['rc-circuit']=(r,m,p)=>circuit(r,m,p,true);
  result['rl-circuit']=(r,m,p)=>circuit(r,m,p,false);
  result['parallel-wires']=(root,m,p)=>{
    const left=node(root,'wire-left'),right=node(root,'wire-right'),q=state('parallel-wires',m,p,0),sep=.7+3*p.distance;left.position.x=-sep/2;right.position.x=sep/2;
    const flow=[];for(const[x,I]of[[-sep/2,q.I1],[sep/2,q.I2]]){for(const r of[.3,.55,.8]){const circleTrace=line(circle(x,1.65,0,r,'xz'),'blue',.006),directionBead=bead(.028,'blue');circleTrace.layers.set(1);directionBead.layers.set(1);flow.push({x,r,I,b:directionBead});}const a=arrow('amber');a.set([x,1.3,.15],[x,1.3+I*.018,.15]);}
    const f1=arrow('red'),f2=arrow('red'),len=.6*Math.tanh(q.forcePerLength/1e-4),sign=q.attract?1:-1;f1.set([-sep/2,2.35,.1],[-sep/2+sign*len,2.35,.1]);f2.set([sep/2,2.35,.1],[sep/2-sign*len,2.35,.1]);
    return {update(p,t){for(const o of flow){const a=-Math.sign(o.I)*t*.5;position(o.b,[o.x+o.r*Math.cos(a),1.65,o.r*Math.sin(a)]);}}};
  };
  result['magnetic-orbit']=(root,m,p)=>{
    node(root,'chamber');const radius=metric(m,p,0,0)*.001,period=metric(m,p,0,1)*1e-9;
    // Species-specific spatial scale is stated by UI physical-radius readout;
    // within either species speed and field change visible radius monotonically.
    const mass=p.species==='proton'?1.67262192369e-27:9.1093837015e-31;
    const rMin=mass*.2e6/(1.602176634e-19*.03);
    // The supported range spans 750:1: a logarithmic instrument radius avoids
    // saturation and retains every speed/B change, with physical r in readouts.
    const scale=metadata(root,'realisticBeamDisplayScale',1),beamZ=.25*scale,logFraction=Math.log(radius/rMin)/Math.log(750),maxDisplayRadius=metadata(root,'kinematicBeamRadiusMax',null),r=metadata(root,'museumLinearOrbit',false)?clamp((.46+.19*(p.speed-.2)/4.8)*(10/p.field),.23,.65):maxDisplayRadius===null?scale*(.4+.9*logFraction):.4*scale+(maxDisplayRadius-.4*scale)*logFraction,fixedGunX=metadata(root,'metrologyFixedGunX',null),centreX=fixedGunX===null?0:fixedGunX-r,sign=p.species==='electron'?1:-1,markerRadius=metadata(root,'metrologyBeamMarkerRadius',.066*scale),particle=bead(markerRadius,p.species==='electron'?'blue':'red'),v=arrow('blue',metadata(root,'museumLinearOrbit',false)),f=arrow('amber',metadata(root,'museumLinearOrbit',false)),cy=2;
    particle.layers.set(1);
    const gun=node(root,'electron-gun'),gunX=fixedGunX??r,leads=[];gun.position.set(gunX,cy,beamZ);gun.scale.setScalar(scale);gun.rotation.z=p.species==='electron'?0:Math.PI;
    const idealInjection=gun.getObjectByName('ideal-proton-injection'),proton=p.species==='proton';
    if(idealInjection)for(const child of gun.children)child.visible=child===idealInjection?proton:!proton;
    root.userData.precisionBeamSource={species:p.species,kind:proton?'ideal-proton-boundary':'thermionic-electron-gun',thermalCathode:!proton};
    const nativeHarness=root.getObjectByName(String(metadata(root,'electronGunHarnessNode34','')).replace(/[ -]+/g,'_'));if(nativeHarness)nativeHarness.visible=!proton;
    if(metadata(root,'realisticBeamFeedthrough',false)&&!metadata(root,'authoredGunFeedHarness34',false)&&!proton){const steel=A.material('#91a09d',{metalness:.8,roughness:.25}),endY=cy+(p.species==='proton'?.39:-.39)*scale,startY=metadata(root,'realisticBeamSocketY',.45);for(const delta of[-.035,0,.035]){const dx=delta*scale,lead=A.tube([[dx,startY,0],[dx,1.25,0],[gunX+dx,endY,beamZ]],.006*scale,steel);lead.name='Gun-electrical-feed-lead-'+leads.length;leads.push(lead);}}
    const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[1]={...annotations[1],position:[centreX,cy+r,beamZ]};
    const atPhase=phi=>[centreX+r*Math.cos(phi),cy+sign*r*Math.sin(phi),beamZ];let contact=null;
    if(fixedGunX!==null){particle.name='metrology-beam-spot';contact=firstSphereContact(root,particle,atPhase,TAU,markerRadius,r,leads);if(!contact.obstacle||contact.time<=1e-6)throw Error('Fixed beam source lacks a valid returning-beam absorber');const beam=line(Array.from({length:161},(_,i)=>atPhase(contact.time*i/160)),'green',metadata(root,'metrologyBeamTraceRadius',.004));beam.name='metrology-visible-beam';beam.userData.physicalBeam=true;beam.material.metalness=0;beam.material.color.set(proton?'#b87955':'#7bc8a6').multiplyScalar(1.2);const reference=new T.Line(new T.BufferGeometry().setFromPoints(circle(centreX,cy,beamZ,r).map(p=>new T.Vector3(...p))),new T.LineDashedMaterial({color:colors.green,dashSize:.035,gapSize:.030,transparent:true,opacity:.30}));reference.name='metrology-ideal-orbit-reference';reference.computeLineDistances();reference.layers.set(1);dynamic.add(reference);annotations[1].text='细束返回枪体后吸收；完整圆与T为理想参考';root.userData.precisionBeamContact={...contact,phaseStop:contact.time,circleCentre:[centreX,cy,beamZ],displayRadius:r,markerRadius,traceRadius:metadata(root,'metrologyBeamTraceRadius',.004),sourcePosition:atPhase(0),absorptionPosition:atPhase(contact.time),representation:'Repeated new tracer emissions; the full circle and T are ideal references.'};}
    else line(circle(centreX,cy,beamZ,r),'green',.01);
    // Offset field direction glyphs from the beam to leave its path readable.
    const fieldStart=dynamic.children.length;

    for(const part of dynamic.children.slice(fieldStart))part.userData.electronPeripheral=true;
    const traceColor=p.species==='electron'?'#43b99c':'#d98a62';
    particle.material=new T.MeshBasicMaterial({color:traceColor,toneMapped:false});
    particle.castShadow=particle.receiveShadow=false;
    const beamSamples=[];
    particle.material.transparent=true;particle.material.opacity=.20;
    const stopPhase=contact?.time??TAU;
    if(contact){
      const halo=A.tube(Array.from({length:193},(_,i)=>atPhase(stopPhase*i/192)),
        metadata(root,'metrologyBeamTraceRadius',.004)*1.6,
        new T.MeshBasicMaterial({color:new T.Color(traceColor).multiplyScalar(1.1),opacity:.05,transparent:true,depthWrite:false,toneMapped:false}));
      halo.name='beam-persistence-envelope';halo.userData.noAO=true;
    }

    return {update(p,t){const totalPhase=TAU*Math.max(0,t)*1e-9/period;let phi=totalPhase,emission=0;if(contact){emission=Math.floor(totalPhase/contact.time);phi=totalPhase-emission*contact.time;if(emission>0&&phi<1e-9){phi=contact.time;emission--;}else if(contact.time-phi<1e-9)phi=contact.time;dynamic.userData.mechanismStatus='细束返回枪体后吸收；完整圆与T为理想参考';particle.userData.emissionIndex=emission;particle.userData.absorbed=phi===contact.time;}for(const sample of beamSamples){
        const samplePhase=((totalPhase+sample.offset*stopPhase)%stopPhase+stopPhase)%stopPhase;
        sample.visual.set(atPhase(samplePhase),atPhase(Math.max(0,samplePhase-.085)),true);
      }
      const a=sign*phi,c=Math.cos(a),s=Math.sin(a),q=[centreX+r*c,cy+r*s,beamZ],stopped=!!contact&&phi===contact.time;position(particle,q);particle.visible=true;v.set(q,[q[0]-(stopped?0:sign*.25*s),q[1]+(stopped?0:sign*.25*c),beamZ]);f.set(q,[q[0]-(stopped?0:.2*c),q[1]-(stopped?0:.2*s),beamZ]);for(const part of [...v.parts,...f.parts])part.visible=!!root.userData.electronVectorsEnabled;}};
  };
  result['motional-emf']=(root,m,p)=>{
    const bar=node(root,'sliding-bar'),q=state('motional-emf',m,p,0),beads=Array.from({length:18},(_,i)=>({b:bead(.034,'amber'),u:i/18}));
    const force=arrow('red'),velocity=arrow('blue');for(let ix=0;ix<6;ix++)for(let iz=0;iz<3;iz++)arrow('blue').set([-2.2+ix*.8,1,-.6+iz*.6],[-2.2+ix*.8,.75,-.6+iz*.6]);
    return {update(p,t){const u=clamp(t,0,7.2/p.speed),x=-1.8+clamp(p.speed*u*.5,0,3.6);bar.position.x=x;const active=true;
      const route=[[-2.6,.65,-.85],[x,.65,-.85],[x,.83,-.85],[x,.83,.85],[x,.65,.85],[-2.6,.65,.85],[-2.6,.65,-.85]],cumulative=[0];
      for(let i=1;i<route.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(...route[i].map((v,k)=>v-route[i-1][k])));const length=cumulative.at(-1);
      for(const o of beads){o.b.visible=active;const distance=(((o.u-q.current*u*.04)%1)+1)%1*length;let i=1;while(i<route.length-1&&cumulative[i]<distance)i++;const f=(distance-cumulative[i-1])/(cumulative[i]-cumulative[i-1]);position(o.b,route[i-1].map((v,k)=>v+(route[i][k]-v)*f));}
      velocity.set([x,1,.05],[x+(active?p.speed*.08:0),1,.05]);force.set([x,.82,.2],[x-(active?.6*Math.tanh(q.force/2):0),.82,.2]);}};
  };
  result['rotating-coil']=(root,m,p)=>{
    const rotor=node(root,'rotor');const scale=.82*Math.sqrt(p.area/200);let coils=0;rotor.traverse(o=>{if(o.name.startsWith('Rectangular_coil_turn')){o.scale.setScalar(scale);coils++;}});if(!coils)throw Error('Rotating coil asset is missing Rectangular_coil_turn meshes');rotor.getObjectByName('coil-former')?.scale.setScalar(scale);
    const encoded=metadata(root,'instrumentGeneratorWinding',null),winding=typeof encoded==='string'?JSON.parse(encoded):encoded;
    if(metadata(root,'instrumentVersion',0)>=17&&!winding)throw Error('Winding construction metadata missing from instrument v17');
    if(winding){
      const leads=[],owned=[],lift=x=>winding.crossoverHeight*Math.max(0,1-(x/winding.crossoverHalfWidth)**2)**2;
      rotor.traverse(mesh=>{if(!mesh.name.startsWith('Rectangular_coil_turn'))return;const reference=JSON.parse(mesh.userData.instrumentWindingPath),points=reference.map(point=>[point[0]*scale,point[1]*scale,lift(point[0]*scale)]);fitWindingWire(mesh,points,winding.wireRadius*scale);owned.push(mesh.geometry);});
      const former=node(rotor,'coil-former');former.scale.setScalar(1);const frame=part(former,'Rounded_insulating_winding_former');frame.updateMatrix();frame.geometry=frame.geometry.clone().applyMatrix4(frame.matrix);frame.position.set(0,0,0);frame.quaternion.identity();frame.scale.setScalar(1);const positions=frame.geometry.attributes.position;for(let i=0;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i),baseZ=positions.getZ(i)-lift(x);positions.setXYZ(i,x*scale,y*scale,baseZ*scale+lift(x*scale));}positions.needsUpdate=true;frame.geometry.computeVertexNormals();frame.geometry.computeBoundingBox();frame.geometry.computeBoundingSphere();owned.push(frame.geometry);
      for(const spec of winding.leads){const controls=spec.controls.map((point,i)=>i<2?[point[0]*scale,point[1]*scale,i===0?lift(point[0]*scale):point[2]]:point.slice()),points=roundedWireRoute(controls),mesh=node(rotor,spec.name.replace(/[ -]/g,'_'));fitWindingWire(mesh,points,winding.wireRadius*scale);owned.push(mesh.geometry);leads.push({name:mesh.name,ringY:spec.ringY,points,radius:winding.wireRadius*scale});}
      const disposeWinding=()=>{owned.forEach(g=>g.dispose());root.removeEventListener('removed',disposeWinding);};root.addEventListener('removed',disposeWinding);
      const outer=winding.supportOuterX*scale,inner=winding.supportInnerX,reference=winding.supportOuterX-winding.supportInnerX;for(const[side,suffix]of[[-1,'left'],[1,'right']]){const spoke=node(rotor,'Generator_winding_support_'+suffix);spoke.position.x=side*(outer+inner)/2;spoke.scale.x=(outer-inner)/reference;}
      root.userData.precisionWindingRepresentation={displayTurns:winding.displayTurns,calculationTurns:p.turns,schematic:true,scale,leads};const annotations=root.userData.precisionAnnotations||=[{},{},{}];annotations[0]={...annotations[0],text:`绕组示意${winding.displayTurns}匝；计算N=${p.turns}`};dynamic.userData.mechanismStatus=`绕组显示${winding.displayTurns}匝为结构示意；计算采用N=${p.turns}`;
    }
    for(const x of[-1.4,0,1.4])for(const y of[1,1.7,2.4])arrow('blue').set([x,y,-.7],[x,y,.55]);
    const normal=arrow('green'),emf=arrow('amber');
    return {update(p,t){const q=state('rotating-coil',m,p,t);rotor.rotation.y=q.angle;normal.set([0,1.7,0],[.65*Math.sin(q.angle),1.7,.65*Math.cos(q.angle)]);const len=.8*Math.tanh(q.emf/4);emf.set([1.7,.9,0],[1.7,.9+len,0]);}};
  };
  return result;
}

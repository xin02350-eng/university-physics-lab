/* Electrical instrument displays and visual cues. All values come from the
 * existing numerical model. No independent animation clock or measurement noise.
 */
const IDS=new Set(['electric-dipole','gauss-sphere','dielectric-capacitor','rc-circuit','parallel-wires','magnetic-orbit','motional-emf','rl-circuit','rotating-coil','photoelectric-effect']);
const staticFields=new Set(['electric-dipole','gauss-sphere','dielectric-capacitor']);

// The joint animation, panel and engraved displays read the same point in time.
// Each parameter rebuild gets a new cache, including when callers mutate a
// previously used parameter object in place.
export function electricalDisplayModel(model){
 if(!IDS.has(model.id))return model;
 const displayModel=Object.create(model);
 let lastParams,lastTime,lastResult;
 displayModel.compute=function(params,time=0){
  const instant=staticFields.has(model.id)?0:time;
  if(params!==lastParams||instant!==lastTime||!lastResult){
   lastResult=model.compute(params,instant);
   lastTime=instant;
   lastParams=params;
  }
  return lastResult;
 };
 return displayModel;
}
export function finishElectricalExhibit(A,root,m,p,animation){
 if(!IDS.has(m.id))return animation;
 const {T,dynamic}=A,ownedTextures=[],updates=[];
 const meta=key=>{let v;root.traverse(o=>{if(v===undefined&&o.userData[key]!==undefined)v=o.userData[key];});return v;};
 const numeric=(v,n=3)=>Number.isFinite(v)?v.toFixed(n):'—';
 function instrumentDisplay(point,width,height,paint){
  if(!point)return;
  const c=document.createElement('canvas');c.width=768;c.height=288;
  const ctx=c.getContext('2d'),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;ownedTextures.push(texture);
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.FrontSide}),o=A.mesh(new T.PlaneGeometry(width,height),material);o.position.set(...point);o.name='electrical-analytical-display';o.castShadow=o.receiveShadow=false;
  let last='';updates.push((p,t,result)=>{const key=paint(ctx,result,p,t,true);if(key===last)return;last=key;ctx.fillStyle='#09251f';ctx.fillRect(0,0,768,288);paint(ctx,result,p,t,false);texture.needsUpdate=true;});
 }
 const text=(ctx,s,x,y,size,color='#dfe9bd')=>{ctx.fillStyle=color;ctx.font=`500 ${size}px Consolas,monospace`;ctx.textAlign='left';ctx.fillText(s,x,y);};
 if(m.id==='rc-circuit'||m.id==='rl-circuit'){
  const rc=m.id==='rc-circuit';
  instrumentDisplay(meta('electricalSupplyDisplay'),.496,.186,(ctx,r,p,t,key)=>{
   const on=rc?p.mode==='charge':p.mode==='on',current=r.metrics[rc?2:1].value;
   if(key)return `${p.voltage}/${on}/${numeric(current,3)}`;
   text(ctx,on?'SOURCE CONNECTED':'SOURCE ISOLATED',30,48,29,'#93b7a4');
   text(ctx,numeric(p.voltage,2),28,160,94);text(ctx,'V SET',470,153,38,'#b6c9a4');
   text(ctx,`${numeric(current,3)} ${rc?'mA':'A'} / LOOP`,30,245,38,'#e4bf78');
  });
 }
 if(m.id==='magnetic-orbit')instrumentDisplay(meta('fineBeamControlDisplay'),1.016,.211,(ctx,r,p,t,key)=>{
  if(key)return String(p.field)+'/'+r.metrics[2].value;
  text(ctx,'FIELD / mT',24,48,27,'#a2b8a3');
  text(ctx,'ENERGY / eV',405,48,27,'#a2b8a3');
  text(ctx,numeric(p.field,2),24,165,69,'#d4dfbd');
  const energy=r.metrics[2].value;
  text(ctx,energy>=10000?energy.toExponential(2):numeric(energy,2),405,165,61,'#d4dfbd');
  text(ctx,'MODEL CONDITIONS',24,253,22,'#819c8a');
 });
 if(m.id==='rotating-coil')instrumentDisplay(meta('electricalVoltageDisplay'),.536,.188,(ctx,r,p,t,key)=>{
  const emf=r.metrics[3].value,peak=r.metrics[0].value;
  if(key)return `${numeric(emf,2)}/${Math.floor(t*15)}/${peak}`;
  text(ctx,'INDUCED EMF / V',24,43,26,'#96b9a7');
  text(ctx,`${emf>=0?'+':''}${numeric(emf,2)}`,24,152,83);
  text(ctx,`PEAK ${numeric(peak,2)} V`,24,241,29,'#c4d3a5');
  ctx.strokeStyle='#31574b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(455,142);ctx.lineTo(742,142);ctx.stroke();
  ctx.strokeStyle='#e5bf79';ctx.lineWidth=4;ctx.beginPath();
  for(let i=0;i<=120;i++){const u=i/120,v=peak?Math.sin(2*Math.PI*(p.frequency*t+u-1)):0,x=455+u*284,y=142-v*72;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
 });
 if(m.id==='dielectric-capacitor'){
  const gap=.65+(p.gap-.5)*1.35/7.5,area=Math.sqrt(p.area/300),q=window.PhysicsViewData[m.id](p,0,m),strength=.22+.78*Math.tanh(Math.abs(q.Q)/15);
  const geometry=new T.SphereGeometry(.019,16,12);
  for(const side of[-1,1]){
   const color=side<0?'#b36248':'#3e8291',mat=A.material(color,{metalness:0,roughness:.6,emissive:color,emissiveIntensity:.12,transparent:true,opacity:strength});
   const dots=new T.InstancedMesh(geometry,mat,16),matrix=new T.Matrix4();
   for(let j=0;j<4;j++)for(let k=0;k<4;k++){
    matrix.makeTranslation(side*(gap/2-.033),1.6+(j-1.5)*.35*area,(k-1.5)*.27*area);
    dots.setMatrixAt(j*4+k,matrix);
   }
   dots.instanceMatrix.needsUpdate=true;
   dots.computeBoundingBox();dots.computeBoundingSphere();
   dots.layers.set(1);dots.name='plate-charge-density-symbol';dynamic.add(dots);
   root.addEventListener('removed',()=>dots.dispose());
  }
 }
 if(m.id==='rc-circuit'){
  // A visible ten-segment charge indicator leaves the foil cutaway clear.
  const segments=[];
  for(let j=0;j<10;j++){
   const mat=A.material('#357b67',{metalness:.03,roughness:.4,emissive:'#56a88b',emissiveIntensity:0});
   const o=A.mesh(new T.BoxGeometry(.038,.039,.008),mat);o.position.set(1.65,.48+j*.054,.210);o.name='capacitor-charge-indicator';segments.push(o);
  }
  updates.push((p,t,r)=>{const fraction=Math.max(0,Math.min(1,r.metrics[1].value/p.voltage));segments.forEach((o,j)=>{const active=fraction>=(j+.5)/10;o.material.color.set(active?'#3d957d':'#263e36');o.material.emissiveIntensity=active?.38:0;});});
 }
 // Live semantic observation strip lives beside the model, so changing a
 // setting has a legible physical consequence even on a small viewport.
 const host=document.querySelector('#sculpture-host');
 const panel=host?document.createElement('div'):null;
 function mountPanel(target){
  const wrap=target?.closest('.scene-wrap');
  if(panel&&wrap&&wrap.nextElementSibling!==panel)wrap.after(panel);
 }
 if(panel){
  panel.className='electrical-observation';panel.setAttribute('role','group');panel.setAttribute('aria-label','电学实时观测');
  panel.innerHTML='<span class="electrical-observation-state"></span><span class="electrical-observation-values"><span><small></small><b></b></span><span><small></small><b></b></span></span>';
  mountPanel(host);
  const state=panel.querySelector('.electrical-observation-state');
  const fields=Array.from(panel.querySelectorAll('.electrical-observation-values > span'),el=>({name:el.querySelector('small'),value:el.querySelector('b')}));
  updates.push((p,t,r)=>{
   let caption='';
   switch(m.id){
    case 'rc-circuit':caption=p.mode==='charge'?'电源接入 · 电容充电':'电源隔离 · 电容经电阻放电';break;
    case 'rl-circuit':caption=p.mode==='on'?'电源接入 · 电流建立':'电源隔离 · 电感续流';break;
    case 'electric-dipole':caption=p.q1===0&&p.q2===0?'两个源电荷均为零':p.q1*p.q2<0?'异号电荷 · 场线由正指向负':p.q1*p.q2>0?'同号电荷 · 比较叠加后的场':'单电荷 · 观察径向电场';break;
    case 'gauss-sphere':caption=p.probe<p.radius?(p.type==='shell'?'壳内场强为零 · 包围电荷为零':'球内积分面 · 包围部分电荷'):'球外积分面 · 包围全部电荷';break;
    case 'dielectric-capacitor':caption=p.mode==='charge'?'固定电荷 · 电压随介电常数变化':'电源接入 · 固定电压，电荷随介质变化';break;
    case 'parallel-wires':caption=p.direction==='same'?'同向电流 · 相互吸引':'反向电流 · 相互排斥';break;
    case 'magnetic-orbit':caption=`${p.species==='electron'?'电子':'质子'} · 半径按对数映射展示`;break;
    case 'motional-emf':caption=p.speed*t<7.2?'导体切割磁场 · 磁阻力反向':'展示行程结束 · 读数保留理想模型';break;
    case 'rotating-coil':caption='开路电动势 · 显示绕组8匝，计算采用设定N';break;
    case 'photoelectric-effect':caption=p.intensity<=0?'光源关闭 · 无光电子发射':r.metrics[0].value>0?'超过截止频率 · 光电子发射':'未超过截止频率 · 无光电子发射';break;
   }
   const fmt=v=>{const x=v.value;return Number.isFinite(x)?(Math.abs(x)>0&&(Math.abs(x)<.001||Math.abs(x)>=1e5)?x.toExponential(2):Number(x.toPrecision(4)).toString()):'—';};
   const shown=(m.id==='rotating-coil'?[r.metrics[3],r.metrics[2]]:m.id==='rc-circuit'?[r.metrics[1],r.metrics[2]]:m.id==='rl-circuit'?[r.metrics[1],r.metrics[2]]:r.metrics.slice(0,2));
   if(state.textContent!==caption)state.textContent=caption;
   shown.forEach((v,i)=>{
    const field=fields[i],value=`${fmt(v)} ${v.unit}`;
    if(field.name.textContent!==v.label)field.name.textContent=v.label;
    if(field.value.textContent!==value)field.value.textContent=value;
   });
  });
 }
 const clear=()=>{ownedTextures.forEach(t=>t.dispose());panel?.remove();root.removeEventListener('removed',clear);};root.addEventListener('removed',clear);
 const originalUpdate=animation.update.bind(animation);
 return {...animation,mountPanel,timeInvariant:staticFields.has(m.id),update(p,t){
  originalUpdate(p,t);
  const result=updates.length?m.compute(p,t):null;
  updates.forEach(fn=>fn(p,t,result));
 }};
}

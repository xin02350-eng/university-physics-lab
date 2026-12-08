/* Coordinate ink for mathematical exhibits. All ticks use the adapter's actual
 * common scale; the printed diagrams add no apparatus and cast no shadows. */
export function finishRelativityCoordinates(A,root,model,params,animation){
 if(!['lorentz-spacetime','relativistic-energy'].includes(model.id))return animation;
 const T=A.T,spacetime=model.id==='lorentz-spacetime',physics=root.userData.precisionPhysics;
 if(!physics)return animation;
 const group=new T.Group();group.name='relativity-coordinate-ink';A.dynamic.add(group);
 const resources=[],labels=[],ticks=[];let host=document.querySelector('#sculpture-host');
 const en=()=>window.PhysicsLocale?.locale==='en';
 const words=(zh,english)=>en()?english:zh;
 const ink='#304a46',blue='#3d6b91',green='#286f66',gold='#8d6028';
 const format=n=>{
  if(Math.abs(n)<1e-10)return '0';
  if(Math.abs(n)>=1e5)return n.toExponential(2).replace('e+','×10^').replace('e-','×10^−');
  return Number(n.toPrecision(4)).toString().replace('-','−');
 };
 const finish=o=>{o.castShadow=o.receiveShadow=false;o.userData.noAO=true;o.userData.relativityCoordinate=true;return o;};
 const line=(a,b,color=ink,r=.004)=>{const o=A.line([a,b],color,r,group);finish(o);return o;};
 function arrow(a,b,color=ink){
  line(a,b,color,.005);const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
  const mat=new T.MeshBasicMaterial({color,toneMapped:false});resources.push(mat);
  const mesh=finish(A.mesh(new T.ConeGeometry(.021,.07,12),mat,group));mesh.position.set(...b).addScaledVector(d,-.035);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);
 }
 function label(position,width,height,copy,{color=ink,card=false,font=42}={}){
  const canvas=document.createElement('canvas');canvas.width=card?1536:768;canvas.height=card?240:Math.round(768*height/width);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const mat=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
  const sprite=finish(new T.Sprite(mat));sprite.name=card?'relativity-coordinate-caption':'relativity-axis-label';sprite.position.set(...position);sprite.scale.set(width,height,1);sprite.renderOrder=9;group.add(sprite);
  resources.push(texture,mat);labels.push({canvas,texture,sprite,copy,color,card,font,last:''});return sprite;
 }
 function ruler(axis,origin,scale,extent,step,{color=ink,vertical=false,labelOffset=[0,0,0],labelWidth=.34,showLabel=()=>true}={}){
  const point=value=>origin.map((x,k)=>x+axis[k]*value*scale);
  arrow(point(-extent),point(extent),color);
  const count=Math.floor((extent+1e-9)/step);
  for(let k=-count;k<=count;k++){
   const value=k*step,p=point(value),a=p.slice(),b=p.slice();
   // Tick crossbars lie in the x–ct plane, except for the transverse z ruler.
   const cross=vertical?[1,0,0]:[0,1,0];
   for(let j=0;j<3;j++){a[j]-=cross[j]*.025;b[j]+=cross[j]*.025;}
   const mark=line(a,b,color,.003);mark.name='relativity-calibrated-tick';mark.userData.coordinateTick={axis:axis.slice(),value,point:p.slice()};
   ticks.push({axis:axis.slice(),value,point:p.slice()});
   if(k===0||!showLabel(value))continue;
   label(p.map((x,j)=>x+labelOffset[j]),labelWidth,.105,()=>format(value),{color,font:57});
  }
 }
 const niceStep=range=>{const power=10**Math.floor(Math.log10(range)),n=range/power;return (n>=5?5:n>=3?3:n>=2?2:1)*power;};
 const legend=document.createElement('div');legend.className='relativity-coordinate-legend';legend.setAttribute('role','note');
 legend.style.cssText='position:relative;min-width:0;max-width:100%;padding:9px 14px 8px;background:#f1f3ed;border-top:1px solid #c7d0c6;color:#29473f;font:12px/1.45 Segoe UI,Microsoft YaHei,sans-serif;box-sizing:border-box;overflow-wrap:anywhere;';
 const legendElements=Array.from({length:3},(_,i)=>{const row=document.createElement('div');if(i===0)row.style.fontWeight='600';legend.append(row);return row;});
 const visibilityObserver=typeof MutationObserver!=='undefined'?new MutationObserver(()=>{legend.hidden=!!host?.hidden;}):null;
 const mountLegend=target=>{
  host=target||host;visibilityObserver?.disconnect();if(!host)return;
  const wrap=host.closest('.scene-wrap');
  if(wrap&&wrap.nextElementSibling!==legend)wrap.after(legend);
  legend.hidden=!!host.hidden;visibilityObserver?.observe(host,{attributes:true,attributeFilter:['hidden']});
 };mountLegend(host);
 let display,legendCopy,legendLast='';
 if(spacetime){
  const scale=1/physics.unitsPerWorldUnit,origin=[0,1.5,0],extent=1.2/scale,step=niceStep(extent/2);
  ruler([1,0,0],origin,scale,extent,step,{labelOffset:[0,-.105,.06]});
  ruler([0,1,0],origin,scale,extent,step,{vertical:true,labelOffset:[-.19,0,.06],labelWidth:.32});
  // z is the second spatial coordinate of the cone; it has exactly the same
  // metre-to-world conversion as x and ct. Only the forward half carries
  // number labels so the three origin-crossing rulers remain readable.
  ruler([0,0,1],origin,scale,extent,step,{color:ink,labelOffset:[.14,-.08,0],labelWidth:.33,showLabel:value=>value>0});
  const beta=params.beta,coincident=Math.abs(beta)<1e-10,norm=Math.sqrt(1+beta*beta);
  label([1.40,1.55,.035],coincident?.78:.39,.15,()=> coincident?'x, x′ / m':'x / m',{font:51});
  label([.16,2.57,.035],coincident?.90:.48,.15,()=> coincident?'ct, ct′ / m':'ct / m',{font:51});
  label([0,1.66,1.48],.43,.15,()=> 'z / m',{font:51});
  label([-.12,1.42,.06],.16,.12,()=> 'O',{font:56});
  if(!coincident){
   const near=Math.abs(beta)<.3,xLabel=[1.30/norm,1.5+beta*1.30/norm+(near?.21:0),.065],ctLabel=[beta*1.12/norm+(near?.64:.16),1.5+1.12/norm,.065];
   label(xLabel,.39,.15,()=> 'x′ / m',{color:blue,font:49});
   label(ctLabel,.45,.15,()=> 'ct′ / m',{color:green,font:49});
   if(near){line([1.30/norm,1.5+beta*1.30/norm,.065],xLabel,blue,.0025);line([beta*1.12/norm,1.5+1.12/norm,.065],ctLabel,green,.0025);}
  }
  label([params.eventX*scale+.10,Math.min(2.52,1.5+299792458*params.eventTime*1e-6*scale+.12),.10],.15,.12,()=> 'E',{color:gold,font:56});
  legendCopy=()=>{
   const ct=299792458*params.eventTime*1e-6,x=params.eventX,g=1/Math.sqrt(1-beta*beta),xp=g*(x-beta*ct),ctp=g*(ct-beta*x);
   return [words('光锥为光传播边界：(ct)² = x² + z² · x、z、ct 同尺度 / m','LIGHT CONE = LIGHT PROPAGATION BOUNDARY: (ct)² = x² + z² · x, z, ct SHARE ONE METRE SCALE')+(coincident?words(' · β=0，坐标系重合',' · β=0, FRAMES COINCIDE'):''),
    words('事件 E：','EVENT E: ')+'x = '+format(x)+' m,  ct = '+format(ct)+' m   |   x′ = '+format(xp)+' m,  ct′ = '+format(ctp)+' m',
    's² = (ct)² − x² − z² = (ct′)² − x′² − z′² = '+format(physics.interval)+' m²'];
  };
  display={kind:'lorentz-spacetime',origin,scale,units:'m',axes:['x','ct','z'],equalScale:true,ticks,interval:physics.interval,
   lightCone:'(ct)^2 = x^2 + z^2',lorentzConvention:'x′=γ(x−βct), ct′=γ(ct−βx); z′=z',event:{x:params.eventX,ct:299792458*params.eventTime*1e-6,z:0}};
 }else{
  const scale=physics.worldScale,origin=[0,.4,0],maxEnergy=2.25/scale,momentumMax=Math.sqrt(maxEnergy*maxEnergy-1),step=niceStep(momentumMax/2);
  ruler([1,0,0],origin,scale,momentumMax,step,{color:blue,labelOffset:[0,-.105,.06],labelWidth:.25});
  ruler([0,0,1],origin,scale,momentumMax,step,{color:blue,labelOffset:[.10,-.10,0],labelWidth:.25});
  // E≥0: the ruler starts at zero; the shell starts at E/(m0c²)=1.
  arrow(origin,[0,.4+maxEnergy*scale,0],green);
  const energyStep=maxEnergy<=4?1:niceStep(maxEnergy/3);
  for(let value=energyStep;value<=maxEnergy+1e-9;value+=energyStep){
   const p=[0,.4+value*scale,0],mark=line([-.025,p[1],0],[.025,p[1],0],green,.003);mark.name='relativity-calibrated-tick';
   mark.userData.coordinateTick={axis:[0,1,0],value,point:p};ticks.push({axis:[0,1,0],value,point:p});
   label([-.14,p[1],.06],.18,.105,()=>format(value),{color:green,font:57});
  }
  label([-.10,.36,.06],.16,.12,()=> '0',{font:56});
  label([momentumMax*scale-.02,.70,0],1.14,.16,()=> 'pₓc / (m₀c²)',{color:blue,font:40});
  label([.06,.78,momentumMax*scale-.10],1.14,.16,()=> 'pzc / (m₀c²)',{color:blue,font:40});
  label([.52,2.57,.035],1.07,.16,()=> 'E / (m₀c²)',{color:green,font:42});
  label([-.65,.4+scale,.04],1.06,.23,()=>[words('静止点 · E/(m₀c²) = 1','REST POINT · E/(m₀c²) = 1'),'pₓ = pz = 0'],{color:green,font:33});
  legendCopy=()=>[
   words('正能量质壳 · 三轴以 m₀c² 归一化（无量纲）','POSITIVE-ENERGY MASS SHELL · DIMENSIONLESS AXES NORMALIZED BY m₀c²'),
   '(E/m₀c²)² − (pₓc/m₀c²)² − (pzc/m₀c²)² = 1',
   'm₀c² = '+format(physics.restEnergy)+' MeV   |   E/m₀c² = '+format(physics.total/physics.restEnergy)+'   |   pc/m₀c² = '+format(physics.pc/physics.restEnergy)
  ];
  display={kind:'relativistic-energy',origin,scale,units:'dimensionless',normalization:'m₀c²',energyUnitMeV:physics.restEnergy,axes:['pₓc/(m₀c²)','E/(m₀c²)','pzc/(m₀c²)'],equalScale:true,ticks,
   normalized:{E:physics.total/physics.restEnergy,pxc:physics.pc/physics.restEnergy,pzc:0},invariant:1,massShell:'(E/m₀c²)²−(pₓc/m₀c²)²−(pzc/m₀c²)²=1; E>0'};
 }
 const paint=()=>{
  for(const l of labels){
   const copy=[].concat(l.copy()),key=copy.join('\n');if(key===l.last)continue;l.last=key;
   const c=l.canvas.getContext('2d'),w=l.canvas.width,h=l.canvas.height;c.clearRect(0,0,w,h);
   c.fillStyle=l.card?'rgba(248,249,245,.96)':'rgba(248,249,245,.88)';c.beginPath();c.roundRect(3,3,w-6,h-6,l.card?16:20);c.fill();
   if(l.card){c.strokeStyle='#bac5bd';c.lineWidth=2;c.stroke();c.fillStyle=green;c.fillRect(28,21,6,h-42);}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=l.color;
   const fontSize=l.card?l.font:l.font/80*h;
   c.font=`${l.card?'500':'600'} ${fontSize}px Segoe UI, Microsoft YaHei, sans-serif`;
   const lineHeight=l.card?64:h/(copy.length+.55),start=(h-(copy.length-1)*lineHeight)/2;
   copy.forEach((text,i)=>c.fillText(text,w/2,start+i*lineHeight,w-(l.card?80:24)));l.texture.needsUpdate=true;
   l.sprite.userData.coordinateText=key;
  }
 };
 const base=animation.update.bind(animation);animation.update=(p,t)=>{
  base(p,t);paint();const legendRows=legendCopy(),key=legendRows.join('\n');
  if(key!==legendLast){legendLast=key;legendRows.forEach((row,i)=>{legendElements[i].textContent=row;});legend.setAttribute('aria-label',legendRows.join('；'));}
  display.legendRows=legendRows;display.phaseLegend=false;physics.coordinateDisplay=display;
  if(host){host.dataset.relativityCoordinates=JSON.stringify({...display,language:en()?'en':'zh'});}
 };
 const previousMount=animation.mountPanel?.bind(animation);animation.mountPanel=target=>{previousMount?.(target);mountLegend(target);};
 root.addEventListener('removed',()=>{resources.forEach(r=>r.dispose());visibilityObserver?.disconnect();legend.remove();if(host)delete host.dataset.relativityCoordinates;});
 return animation;
}

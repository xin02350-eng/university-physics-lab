/* Museum presentation for two electron exhibits. Section cuts affect the
 * display only; the existing model supplies trajectories and measured values. */
export const MUSEUM_IDS=new Set(['magnetic-orbit','photoelectric-effect']);

function setParameter(key,value){
 const input=document.querySelector('#p-'+key);
 if(!input)return;
 input.value=String(value);
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
function slider(model,key,label){
 const p=model.params.find(item=>item.key===key);
 return '<label class="museum-control"><span>'+label+'</span><output data-value="'+key+'"></output>'+
  '<input type="range" data-museum-param="'+key+'" aria-label="'+label+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'"></label>';
}
function markup(model){
 const magnetic=model.id==='magnetic-orbit';
 return '<div class="museum-story-heading"><p class="museum-topic">'+(magnetic?'洛伦兹力':'光电效应')+'</p>'+
  '<h2>'+(magnetic?'电子束<br>磁偏转':'光电效应')+'</h2>'+
  '<p class="museum-explain">'+(magnetic?'理想均匀磁场中的回旋运动。根据输入条件计算半径、周期与动能。':'波长与材料逸出功决定最大光电子动能，光强决定理想饱和电流。')+'</p></div>'+
  '<div class="museum-measure"><span>'+(magnetic?'当前回旋半径':'最大光电子动能')+'</span><div><strong data-museum-reading></strong><small>'+(magnetic?'mm':'eV')+'</small></div></div>'+
  '<div class="museum-experiment"><h3>'+(magnetic?'磁场条件':'光源条件')+'</h3>'+
  '<div class="museum-comparisons">'+(magnetic?'<button data-museum-field="10">10 mT</button><button data-museum-field="20">20 mT</button>':'<button data-museum-intensity="1">1 mW/cm²</button><button data-museum-intensity="2">2 mW/cm²</button>')+'</div>'+
  slider(model,magnetic?'field':'wavelength',magnetic?'磁感应强度':'入射波长')+
  slider(model,magnetic?'speed':'intensity',magnetic?'入射速率':'光强')+
  (magnetic?'<button type="button" class="museum-quarter-turn" data-quarter-turn title="暂停并按理论时钟推进四分之一回旋周期">推进 ¼ 周期</button>':'')+
  '<p class="museum-result" data-museum-result></p></div>'+
  '<div class="museum-relation">'+(magnetic?'r = <span class="museum-fraction"><span>mv</span><span>|q|B</span></span>':'K<sub>max</sub> = hν − W')+'</div>'+
  '<button class="museum-all-params" type="button">全部参数与范例说明 ↗</button>'+
  '<p class="museum-scale">剖视与轨道采用示意缩放，数值由理想模型计算。</p>';
}
function mountInterface(host,model,onView,section){
 const titleBlock=document.querySelector('.studio-title');
 if(titleBlock&&!titleBlock.querySelector('.museum-brand-mark')){const seal=document.querySelector('.university-brand .seu-seal')?.cloneNode(true);if(seal){seal.classList.add('museum-brand-mark');titleBlock.prepend(seal);}}
 const heading=document.querySelector('.studio-head-actions');
 if(heading&&!heading.querySelector('.museum-example')){
  const example=document.createElement('select');example.className='museum-example';example.setAttribute('aria-label','选择范例');
  for(const [i,preset]of model.presets.entries()){const option=document.createElement('option');option.value=String(i);option.textContent=preset.name;example.append(option);}
  example.onchange=()=>document.querySelector('[data-preset-choice="'+example.value+'"]')?.click();
  const tools=document.createElement('button');tools.type='button';tools.className='museum-tools-toggle';tools.textContent='工具';tools.setAttribute('aria-expanded','false');
  tools.onclick=()=>{const open=document.body.classList.toggle('museum-tools-open');tools.setAttribute('aria-expanded',String(open));};
  const params=document.createElement('button');params.type='button';params.className='museum-parameters-toggle';params.textContent='参数';params.onclick=()=>document.querySelector('#precision-params')?.click();
  heading.prepend(example,params,tools);
 }
 const toolbar=document.querySelector('.spatial-toolbar');
 for(const id of ['save-project','export-menu']){const action=document.getElementById(id);if(action&&toolbar&&!toolbar.contains(action))toolbar.append(action);}
 const wrap=host.closest('.scene-wrap');
 let layout=wrap.closest('.museum-layout');
 if(!layout){
  layout=document.createElement('div');layout.className='museum-layout';
  wrap.before(layout);layout.append(wrap);
 }
 let story=layout.querySelector('.museum-story');
 if(!story){
  story=document.createElement('aside');story.className='museum-story';
  story.setAttribute('aria-label','现象讲解与操作');layout.append(story);
 }
 if(story.dataset.model!==model.id){
  story.dataset.model=model.id;story.innerHTML=markup(model);
  story.addEventListener('input',event=>{
   const key=event.target.dataset.museumParam;
   if(key)setParameter(key,Number(event.target.value));
  });
  story.addEventListener('click',event=>{
   const field=event.target.closest('[data-museum-field]');
   const intensity=event.target.closest('[data-museum-intensity]');
   if(field)setParameter('field',Number(field.dataset.museumField));
   if(intensity)setParameter('intensity',Number(intensity.dataset.museumIntensity));
   if(event.target.closest('[data-quarter-turn]')){
    const lab=window.PhysicsStudio;if(lab?.state.model?.id!=='magnetic-orbit')return;
    if(lab.state.running)document.querySelector('#play-toggle')?.click();
    lab.state.time+=lab.state.model.compute(lab.state.params,0).metrics[1].value/4;lab.refreshResult(true);
   }
   if(event.target.closest('.museum-all-params'))document.querySelector('#precision-params')?.click();
  });
 }
 let mode=wrap.querySelector('.museum-view-switch');
 if(!mode){
  mode=document.createElement('div');mode.className='museum-view-switch';
  mode.setAttribute('role','group');mode.setAttribute('aria-label','展品显示方式');
  mode.innerHTML='<button type="button" data-section="true">轨迹分析</button><button type="button" data-section="false">完整装置</button><button type="button" data-gun-view>电子枪</button>';
  wrap.append(mode);
  mode.addEventListener('click',event=>{
   const button=event.target.closest('[data-section]');
   if(button){document.querySelector('button[data-scene-view="3d"]')?.click();mode.onMuseumView?.(button.dataset.section==='true');}
   if(event.target.closest('[data-gun-view]')){document.querySelector('button[data-scene-view="3d"]')?.click();mode.onMuseumView?.(true);document.querySelector('#precision-detail')?.click();}
  });
 }
 let key=wrap.querySelector('.museum-vector-key');
 if(!key){key=document.createElement('div');key.className='museum-vector-key';wrap.append(key);}
 key.innerHTML=model.id==='magnetic-orbit'?'<span><i style="background:#367d9a"></i>速度方向</span><span><i style="background:#ba8738"></i>磁力方向</span><span><i style="background:#789a8d"></i>磁场方向</span>':'<span><i data-light-key></i>入射光</span><span><i style="background:#50bfa5"></i>光电子</span>';
 key.hidden=!section;
 const anatomy=mode.querySelector('[data-gun-view]');if(anatomy)anatomy.textContent=model.id==='magnetic-orbit'?'电子枪':'发射表面';
 mode.onMuseumView=onView;
 for(const button of mode.querySelectorAll('[data-section]'))button.setAttribute('aria-pressed',String((button.dataset.section==='true')===section));
 const panel=layout.querySelector('.electrical-observation');
 if(panel)layout.after(panel);
 const side=document.querySelector('.studio-side');
 if(side&&!side.querySelector('.museum-drawer-close')){const close=document.createElement('button');close.className='museum-drawer-close';close.textContent='关闭参数';close.onclick=()=>document.querySelector('#precision-params')?.click();side.prepend(close);}
 return {story,wrap,layout,mode,key};
}
export function destroyMuseumInterface(host){
 const wrap=host?.closest('.scene-wrap'),layout=wrap?.closest('.museum-layout');
 if(layout){layout.before(wrap);layout.remove();}
 wrap?.querySelector('.museum-view-switch')?.remove();wrap?.querySelector('.museum-vector-key')?.remove();
}
export function createMuseumExhibit(A,root,model,host,options){
 if(!MUSEUM_IDS.has(model.id))return null;
 const {T,dynamic}=A;
 const magnetic=model.id==='magnetic-orbit',proton=magnetic&&root.userData.precisionBeamSource?.species==='proton';
 const originalVisibility=new Map(),originalMaterials=new Map();
 const markerCanvas=document.createElement('canvas');markerCanvas.width=markerCanvas.height=128;
 const markerContext=markerCanvas.getContext('2d');
 const markerTexture=new T.CanvasTexture(markerCanvas);markerTexture.colorSpace=T.SRGBColorSpace;
 const marker=new T.Sprite(new T.SpriteMaterial({map:markerTexture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
 marker.scale.set(.13,.13,1);marker.name='museum-charge-symbol';marker.userData.noAO=true;dynamic.add(marker);
 let markerKind='';

 const planeBack=new T.Plane(new T.Vector3(0,0,-1),.04);
 const planeRight=new T.Plane(new T.Vector3(-1,0,0),-1.14);
 const gunSection=new T.Plane(new T.Vector3(0,0,-1),.1425);
 const dark=new T.MeshStandardMaterial({color:'#627068',metalness:.18,roughness:.55});
 const white=new T.MeshStandardMaterial({color:'#e9ede6',metalness:.02,roughness:.56});
 const pedestal=A.mesh(new T.CylinderGeometry(magnetic?1.12:3.36,magnetic?1.12:3.36,.14,128),white);
 pedestal.scale.z=magnetic?.55:.46;pedestal.position.y=magnetic?.86:.16;pedestal.name='museum-display-plinth';
 const rim=A.mesh(new T.CylinderGeometry(magnetic?1.14:3.38,magnetic?1.14:3.38,.034,128),dark);
 rim.scale.z=pedestal.scale.z;rim.position.y=magnetic?.794:.094;rim.name='museum-display-plinth-rim';
 for(const mesh of [pedestal,rim]){mesh.castShadow=mesh.receiveShadow=true;mesh.userData.noAO=false;}
 const annotationPositions=(root.userData.precisionAnnotations||[]).map((v,i)=>v.position?.slice()||root.getObjectByName(window.PrecisionManifest?.[model.id]?.labels?.[i]?.node)?.getWorldPosition(new T.Vector3()).toArray());
 const annotationTexts=(root.userData.precisionAnnotations||[]).map((v,i)=>magnetic&&i===1?'电子束轨迹':v.text||window.PrecisionManifest?.[model.id]?.labels?.[i]?.text);
 const contourPoints=Array.from({length:129},(_,i)=>new T.Vector3(.831*Math.cos(i*Math.PI*2/128),2+.831*Math.sin(i*Math.PI*2/128),.04));
 const edge=A.mesh(new T.TorusGeometry(.831,.006,10,128),new T.MeshPhysicalMaterial({color:'#d5e3da',roughness:.16,metalness:0,transmission:.45,transparent:true,opacity:.65,depthWrite:false,ior:1.47,thickness:.006}));edge.position.set(0,2,.04);
 edge.name='museum-cut-edge';edge.userData.noAO=true;dynamic.add(edge);
 const supportPoints=new T.CatmullRomCurve3([[0,1.05,0],[0,1.26,.10],[.18,1.49,.24],[.45,1.72,.27],[.55,1.92,.258],[.55,2,.258]].map(p=>new T.Vector3(...p)));
 const carrier=A.tube(supportPoints.getPoints(64).map(p=>p.toArray()),.009,new T.MeshStandardMaterial({color:'#aeb6ae',metalness:.65,roughness:.30}));
 carrier.name='museum-simplified-carrier';
 const fieldGroup=new T.Group();fieldGroup.name='museum-field-direction';dynamic.add(fieldGroup);
 const fieldInk=new T.MeshBasicMaterial({color:'#789a8d',transparent:true,opacity:.68,toneMapped:false});
 for(const x of[-.22,.22])for(const y of[1.80,2.25]){
  A.rod([x,y,-.20],[x,y,-.10],.002,fieldInk,fieldGroup);
  const head=A.mesh(new T.ConeGeometry(.009,.03,12),fieldInk,fieldGroup);
  head.position.set(x,y,-.085);head.rotation.x=Math.PI/2;head.userData.noAO=true;
 }
 let cameraMode='overall',hasVisibleCarrier=false,latestParams;
 let section=options.section===true,ui,lastReading='';
 function restore(){
  for(const [object,visible]of originalVisibility)object.visible=visible;
  for(const [object,material]of originalMaterials){
   for(const m of[].concat(object.material))m.dispose();
   object.material=material;
  }
  originalVisibility.clear();originalMaterials.clear();
 }
 function apply(){
  restore();
  if(magnetic){
   const labels=root.userData.precisionAnnotations||=[];
   const names=section?['磁场区域','电子轨迹','电子枪']:annotationTexts;
   for(let i=0;i<3;i++){labels[i]||={};labels[i].text=names[i];if(i===0)labels[i].position=section?[-.20,2.25,-.1]:annotationPositions[i];}
  }
  pedestal.visible=rim.visible=section;marker.visible=false;edge.visible=carrier.visible=section&&magnetic;fieldGroup.visible=section&&magnetic&&cameraMode!=='detail';
  if(section){
   root.traverse(object=>{
    const n=object.name;
    if(n==='exhibit-foundation'||/^(Fine_beam_controller|Fine_beam_display|Fine_beam_control|Magnetic_control_label|Beam_control_label|Controller_model_legend|Controller_panel_fastener|V20_(etched_instrument_plaque|exhibit_title|exhibit_subtitle|plaque_screw|coil_input|positive_coil_feed|negative_coil_feed))/.test(n)){
     originalVisibility.set(object,object.visible);object.visible=false;
    }
    if(magnetic&&cameraMode==='detail'&&/^(Fixed_gun_anode_mount_band|Fixed_gun_compliant_mount_liner|Gun_anode_band_pinch_pin|Gun_clamp_rear_web)/.test(n)){originalVisibility.set(object,object.visible);object.visible=false;}
    if(magnetic&&/^(Helmholtz_phenolic_coil_former|Open_coil_retention_rim|Coil_rim_retention_bridge|Adjustable_support_foot|Ground_support_post|Support_screw|Neck_to_gun_insulating_carrier|Neck_support_retaining_ferrule|Carrier_ceramic_socket_liner|V20_coil_terminal_mount)/.test(n)){
     originalVisibility.set(object,object.visible);object.visible=false;
    }
    if(magnetic&&/^V20_(series_coil|exposed_winding|positive_coil|negative_coil|coil_terminal|coil_input)/.test(n)){originalVisibility.set(object,object.visible);object.visible=false;}
    if(!object.isMesh)return;
    const glass=/^(Spherical_vacuum_beam_bulb|Evacuated_borosilicate_tube|Sealed_phototube_end_window)/.test(n);
    const coil=/Helmholtz|coil_retention|Coil_rim|Coil_spool|Coil_insulating|Coil_flange|Coil_former|Continuous_layered|Winding_return/.test(n);
    if(magnetic&&coil){originalVisibility.set(object,object.visible);object.visible=false;}
    const pos=new T.Box3().setFromObject(object).getCenter(new T.Vector3());
    const gun=magnetic&&/Wehnelt_focusing|Conical_accelerating|Gun_anode|Electron_optics_tie_rod|Tie_rod_insulating_spacer|Anode_retaining_screw|Cathode_ceramic_cup|Ideal_proton_injection_aperture|Ideal_proton_boundary_spacer|Ideal_proton_return_stop/.test(n);
    if(!glass&&!gun&&!(magnetic&&coil))return;
    originalMaterials.set(object,object.material);
    const mats=[].concat(object.material).map(material=>{
     const m=material.clone();m.clippingPlanes=[glass?planeBack:gun?gunSection:planeRight];m.clipShadows=true;m.side=T.DoubleSide;
     if(glass){m.transmission=0;m.transparent=true;m.opacity=.03;m.depthWrite=false;m.color.set('#a6c8b7');m.roughness=.24;m.metalness=0;}
     return m;
    });
    object.material=Array.isArray(object.material)?mats:mats[0];
   });
   for(const object of dynamic.children){
    if(magnetic&&object.name.startsWith('Gun-electrical-feed-lead')){originalVisibility.set(object,object.visible);object.visible=false;}
   }
   const beam=dynamic.getObjectByName('metrology-visible-beam');
   if(beam){originalMaterials.set(beam,beam.material);beam.material=beam.material.clone();beam.material.color.set(proton?'#a16c4b':'#26764f');}
   const envelope=dynamic.getObjectByName('beam-persistence-envelope');
   if(envelope){originalVisibility.set(envelope,envelope.visible);envelope.visible=false;}
   for(const object of dynamic.children){
    if(object.name==='electrical-analytical-display'){
     originalVisibility.set(object,object.visible);object.visible=false;
    }
   }
  }
  if(ui)for(const button of ui.mode.querySelectorAll('[data-section]'))button.setAttribute('aria-pressed',String((button.dataset.section==='true')===section));
  if(ui)ui.key.hidden=!section;
  host.dataset.museumSection=String(section);
 }
 function mount(target){
  host=target;lastReading='';markerKind='';
  ui=mountInterface(host,model,value=>{section=value;apply();options.onView();},section);
  if(ui)ui.key.hidden=!section;
  host.dataset.museumSection=String(section);
 }
 root.updateMatrixWorld(true);mount(host);apply();
 let controller;
 const onResult=event=>{
  if(event.detail.modelId===model.id&&(window.PhysicsCompatibility?.adjusting?.()||document.querySelector('button[data-scene-view="2d"].active')))controller.update(event.detail.params,event.detail.result);
 };
 controller={
  get section(){return section;},
  get focus(){return magnetic?{point:[-.15,1.92,.04],radius:1.16,direction:[.34,.16,1]}:{point:[-.25,1.34,0],radius:1.58,direction:[.16,.18,1]};},
  mount,
  onCameraMode(mode){
   const changed=cameraMode!==mode;cameraMode=mode;if(changed)apply();ui.key.hidden=!section||mode==='detail';
   const title=ui.story.querySelector('h2'),explanation=ui.story.querySelector('.museum-explain');
   if(magnetic){
    title.innerHTML=mode==='detail'?(proton?'质子入射边界':'电子枪结构'):proton?'质子<br>理论对比':'电子束<br>磁偏转';
    ui.mode.querySelector('[data-gun-view]').textContent=proton?'入射边界':'电子枪';
    explanation.textContent=proton?'给定质子入射速度与方向，比较质量和电荷符号对轨迹的影响。此边界不描述质子的产生过程。':mode==='detail'?"间接加热阴极，独立聚焦与加速电极。H1/H2 为加热端，K 为阴极，G 为聚焦电极，A 为阳极。入射速度直接给定，未求解枪内电场；可见束迹采用稀薄气体辉光的示踪表达。":'理想均匀磁场中的回旋运动。根据输入条件计算半径、周期与动能。';
    ui.story.querySelector('.museum-measure>span').textContent=mode==='detail'?'入射动能':'当前回旋半径';
    ui.story.querySelector('.museum-measure small').textContent=mode==='detail'?'eV':'mm';
   }else{
    title.innerHTML=mode==='detail'?'光电阴极':'光电效应';
    explanation.textContent=mode==='detail'?'光子能量与逸出功之差给出最大光电子动能。':'波长与材料逸出功决定最大光电子动能，光强决定理想饱和电流。';
   }
   if(magnetic){
    const anatomy=mode==='detail';
    ui.story.querySelector('.museum-experiment h3').textContent=anatomy?'调节入射速率':'磁场条件';
    ui.story.querySelector('.museum-comparisons').hidden=anatomy;
    ui.story.querySelector('[data-quarter-turn]').hidden=anatomy;
    ui.story.querySelector('[data-museum-param="field"]').closest('label').hidden=anatomy;
    ui.story.querySelector('.museum-relation').innerHTML=anatomy?'E = ½mv²':'r = <span class="museum-fraction"><span>mv</span><span>|q|B</span></span>';
   }
   lastReading='';
   if(latestParams)controller.update(latestParams,model.compute(latestParams,0));
   if(magnetic){
    const annotations=root.userData.precisionAnnotations||=[];
    const names=mode==='detail'?(proton?['回返吸收面','入射边界','孔径']:['热阴极','聚焦筒','加速阳极']):section?['磁场区域',proton?'质子轨迹':'电子轨迹',proton?'理想注入点':'电子枪']:proton?['亥姆霍兹线圈','质子轨迹','理想注入点']:annotationTexts;
    const nodes=proton?['Ideal_proton_return_stop','Ideal_proton_boundary_spacer','Ideal_proton_injection_aperture']:['Oxide_cathode_emitter','Wehnelt_focusing_cylinder','Conical_accelerating_anode'];
    for(let i=0;i<3;i++){
     annotations[i]||={};annotations[i].text=names[i];if(mode==='detail')annotations[i].inspectNode=nodes[i];else delete annotations[i].inspectNode;
     if(mode==='detail'){const part=root.getObjectByName(nodes[i]);if(part)annotations[i].position=part.getWorldPosition(new T.Vector3()).toArray();}
     else annotations[i].position=section&&i===0?[-.20,2.25,-.1]:annotationPositions[i];
    }
   }
fieldGroup.visible=section&&magnetic&&mode!=='detail';marker.visible=false;},
  update(params,result){
   latestParams=params;
   if(!magnetic){const swatch=ui.key.querySelector('[data-light-key]');if(swatch)swatch.style.background=window.PhysicsScene.spectrum(params.wavelength);}
   const kind=magnetic&&params.species==='proton'?'p⁺':'e⁻';
   if(kind!==markerKind){
    markerKind=kind;
    if(magnetic&&cameraMode!=='detail')ui.story.querySelector('h2').innerHTML=kind==='p⁺'?'质子<br>理论对比':'电子束<br>磁偏转';
    markerContext.clearRect(0,0,128,128);
    markerContext.font='italic 57px Georgia';markerContext.textAlign='center';markerContext.textBaseline='middle';
    markerContext.strokeStyle='#fffef8';markerContext.lineWidth=6;markerContext.strokeText(kind,64,60);
    markerContext.fillStyle=kind==='p⁺'?'#a66a4f':'#235f40';markerContext.fillText(kind,64,60);markerTexture.needsUpdate=true;
   }
   const point=magnetic?dynamic.getObjectByName('metrology-beam-spot'):dynamic.children.find(o=>o.name==='photoelectron'&&o.visible);
   hasVisibleCarrier=!!point;marker.visible=false;
   if(point){marker.position.copy(point.position);marker.position.z+=.09;marker.position.y+=.055;}
   const example=document.querySelector('.museum-example');if(example&&document.activeElement!==example)example.value=document.querySelector('[data-preset-choice].active')?.dataset.presetChoice||'0';
   if(magnetic){
    const anatomy=cameraMode==='detail';
    for(const name of ['metrology-visible-beam','metrology-ideal-orbit-reference','metrology-beam-spot']){const part=dynamic.getObjectByName(name);if(part)part.visible=!anatomy;}
    edge.visible=carrier.visible=section&&!anatomy;
   }
   const reading=result.metrics[magnetic&&cameraMode==='detail'?2:0].value;
   const text=Number.isFinite(reading)?Number(reading.toPrecision(4)).toString():'—';
   if(text!==lastReading){ui.story.querySelector('[data-museum-reading]').textContent=text;lastReading=text;}
   for(const input of ui.story.querySelectorAll('[data-museum-param]')){
    const key=input.dataset.museumParam;if(document.activeElement!==input&&Number(input.value)!==params[key])input.value=params[key];
    const value=ui.story.querySelector('[data-value="'+key+'"]');
    const display=params[key]+(key==='field'?' mT':key==='speed'?' ×10⁶ m/s':key==='wavelength'?' nm':' mW/cm²');if(value.textContent!==display)value.textContent=display;
   }
   for(const button of ui.story.querySelectorAll('[data-museum-field]')){const pressed=String(Number(button.dataset.museumField)===params.field);if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);}
   for(const button of ui.story.querySelectorAll('[data-museum-intensity]')){const pressed=String(Number(button.dataset.museumIntensity)===params.intensity);if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);}
   const rawRadius=(.46+.19*(params.speed-.2)/4.8)*(10/params.field);
   const resultText=magnetic&&cameraMode==='detail'?'非相对论近似 · E ∝ v²':magnetic?(rawRadius<.23||rawRadius>.65?'轨道已自动缩放，请以当前半径读数为准。':'均匀磁场 · 入射方向与磁场垂直'):params.intensity===0?'光源已关闭。':reading===0?'光子能量低于逸出阈值':'单光子过程 · 理想饱和收集条件';
   const explanation=ui.story.querySelector('[data-museum-result]');if(explanation.dataset.i18nKey!==resultText)explanation.dataset.i18nKey=resultText;const translated=window.PhysicsLocale?.t(resultText)||resultText;if(explanation.textContent!==translated)explanation.textContent=translated;
   if(magnetic){
    const raw=(.46+.19*(params.speed-.2)/4.8)*(10/params.field);
    const scale=ui.story.querySelector('.museum-scale'),text=raw<.23||raw>.65?'轨道已自动缩放以适应观察窗，读数为理论计算值。':'同种粒子、同速率的磁场对比使用共同尺度；跨粒子种类单独缩放，物理半径见读数。';if(scale.dataset.i18nKey!==text)scale.dataset.i18nKey=text;const translated=window.PhysicsLocale?.t(text)||text;if(scale.textContent!==translated)scale.textContent=translated;
   }
  },
  dispose(removeInterface=false){document.removeEventListener('physics-studio:result',onResult);restore();markerTexture.dispose();if(removeInterface)destroyMuseumInterface(host);}
 };
 document.addEventListener('physics-studio:result',onResult);
 return controller;
}

document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.body.classList.contains('museum-exhibit')&&!document.querySelector('dialog[open]')){
  document.body.classList.remove('precision-params-open','museum-tools-open');
  document.querySelector('#precision-params')?.setAttribute('aria-expanded','false');
 }
});

document.addEventListener('click',event=>{if(event.target.closest('.spatial-toolbar button')){document.body.classList.remove('museum-tools-open');document.querySelector('.museum-tools-toggle')?.setAttribute('aria-expanded','false');}});

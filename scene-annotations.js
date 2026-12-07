/* Readable 2D figure notes, shared by the live view and image exports. */
(()=>{'use strict';
const records=new WeakMap(),t=s=>window.PhysicsLocale?.t(s)??String(s);
function setVisible(visible){for(const box of document.querySelectorAll('[data-scene-notes]')){box.hidden=!visible;box.closest('.scene-panel').dataset.figureMode=visible?'2d':'3d';}}
function update(canvas,notes){
 if(canvas.id!=='scene'||!notes?.modelId)return;
 records.set(canvas,notes);
 const panel=canvas.closest('.scene-panel'),wrap=canvas.closest('.scene-wrap');if(!panel||!wrap)return;
 let box=panel.querySelector('[data-scene-notes]');if(!box){box=document.createElement('section');box.className='scene-annotations';box.dataset.sceneNotes='';box.dataset.languageIgnore='';wrap.after(box);}
 const label=t('二维图说明');if(box.getAttribute('aria-label')!==label)box.setAttribute('aria-label',label);
 const content={footer:notes.footer.map(t),legend:notes.legend.map(([s,color])=>[t(s),color])},key=JSON.stringify(content);
 if(box.physicsContentKey!==key){
  box.physicsContentKey=key;box.replaceChildren();
  if(content.legend.length){const row=document.createElement('div');row.className='scene-annotation-legend';for(const [text,color]of content.legend){const item=document.createElement('span'),swatch=document.createElement('i');swatch.style.backgroundColor=color;swatch.setAttribute('aria-hidden','true');item.append(swatch,document.createTextNode(text));row.append(item);}box.append(row);}
  for(const text of content.footer){const p=document.createElement('p');p.textContent=text;box.append(p);}
 }
 setVisible(window.PhysicsStudio?.state.sceneView==='2d'||window.PhysicsSculpture?.available===false);
}
function wrap(c,text,width){const lines=[];let row='';for(const token of String(text).match(/\S+\s*|\s+/g)||[]){if(c.measureText(row+token).width<=width){row+=token;continue;}if(row.trim()){lines.push(row.trim());row='';}if(c.measureText(token).width<=width){row=token;continue;}for(const char of token){if(row&&c.measureText(row+char).width>width){lines.push(row.trim());row='';}row+=char;}}if(row.trim())lines.push(row.trim());return lines;}
function capture(source){
 const notes=records.get(source);if(!notes)return source.toDataURL();
 const scale=source.width/notes.width,pad=16*scale,font=12*scale,leading=19*scale,out=document.createElement('canvas'),c=out.getContext('2d');c.font=`${font}px Segoe UI,Microsoft YaHei,sans-serif`;
 const rows=[];for(const [text,color]of notes.legend){const lines=wrap(c,t(text),source.width-pad*2-22*scale);lines.forEach((text,i)=>rows.push({text,color:i?null:color,indent:22*scale}));}for(const text of notes.footer)for(const line of wrap(c,t(text),source.width-pad*2))rows.push({text:line});
 out.width=source.width;out.height=source.height+Math.ceil(pad*2+rows.length*leading);c.drawImage(source,0,0);c.fillStyle='#f5f7f0';c.fillRect(0,source.height,out.width,out.height-source.height);c.fillStyle='#c5d0c0';c.fillRect(0,source.height,out.width,Math.max(1,scale));c.font=`${font}px Segoe UI,Microsoft YaHei,sans-serif`;c.textBaseline='top';
 rows.forEach((row,i)=>{const y=source.height+pad+i*leading;if(row.color){c.fillStyle=row.color;c.fillRect(pad,y+7*scale,13*scale,2*scale);}c.fillStyle='#304d3e';c.fillText(row.text,pad+(row.indent||0),y);});
 return out.toDataURL('image/png');
}
window.PhysicsSceneAnnotations={update,setVisible,capture};
})();

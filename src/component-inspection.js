import {INSPECTION_SUBJECTS} from './inspection-subjects.js';
const boundsVersions=new WeakMap(),nodeMaps=new WeakMap();
const key=s=>s.replace(/[ .-]+/g,'_').toLowerCase();
function find(root,name){if(!root)return null;let map=nodeMaps.get(root);if(!map){map=new Map();root.traverse(o=>{if(!map.has(key(o.name)))map.set(key(o.name),o)});nodeMaps.set(root,map);}return map.get(key(name));}
const shown=o=>{if(!o)return false;for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function visibleBounds(T,root){const box=new T.Box3();if(!root)return box;root.updateWorldMatrix(true,true);function visit(o){if(!o.visible)return;if(o.geometry){const owner=o.isInstancedMesh?o:o.geometry,version=o.isInstancedMesh?o.instanceMatrix.version+':'+o.count:o.geometry.attributes.position?.version;if(!owner.boundingBox||boundsVersions.get(owner)!==version){owner.computeBoundingBox();boundsVersions.set(owner,version);}if(owner.boundingBox)box.union(owner.boundingBox.clone().applyMatrix4(o.matrixWorld));}for(const child of o.children)visit(child);}visit(root);return box;}
export function inspectionTarget(T,root,id,selection,manifest,bindings,dynamic){
 if(!root||!selection||selection.id!==id)return null;
 const index=selection.index,label=manifest?.labels?.[index];if(!label)return null;
 const live=root.userData.precisionAnnotations?.[index],binding=bindings[id]?.[index],raw=INSPECTION_SUBJECTS[id]?.[index],subject=typeof raw==='string'?{node:raw}:raw||{};
 const names=selection.nodeName?[selection.nodeName]:live?.inspectNodes|| (live?.inspectNode?[live.inspectNode]:subject.nodes||[subject.node||binding?.node].filter(Boolean)),targets=names.map(n=>find(root,n)||find(dynamic,n)).filter(shown);
 if(selection.nodeName&&!targets.length&&!live?.inspectAllowEmpty)return null;
 let center,radius=live?.inspectRadius||subject.radius||.55;
 if(subject.center)center=new T.Vector3(...subject.center);
 else if(live?.inspectRegion&&live?.inspectPoint)center=new T.Vector3(...live.inspectPoint);
 else if(targets.length){const box=new T.Box3();targets.forEach(o=>box.union(visibleBounds(T,o)));center=box.isEmpty()?(live?.inspectPoint?new T.Vector3(...live.inspectPoint):targets[0].getWorldPosition(new T.Vector3())):box.getCenter(new T.Vector3());if(!box.isEmpty()&&!subject.radius)radius=Math.max(.045,box.getSize(new T.Vector3()).length()*.575);}
 else if(live?.inspectPoint)center=new T.Vector3(...live.inspectPoint);
 else if(live?.position)center=new T.Vector3(...live.position);
 else{const anchor=root.getObjectByName(label.node);if(!anchor)return null;center=anchor.getWorldPosition(new T.Vector3());}
 if(![...center.toArray(),radius].every(Number.isFinite))return null;
 let auxiliary=!!subject.auxiliary||!!live?.inspectAuxiliary||!targets.length;for(const t of targets)t.traverse(o=>{if(o.layers.isEnabled(1))auxiliary=true;});
 let note=live?.inspectNote||'';if(id==='radioactive-decay'&&targets[0]?.isInstancedMesh&&targets[0].count===0){const q=root.userData.precisionPhysics,n=[q.parent,q.daughter,q.stable][index];note='当前期望核数 '+Number(n.toPrecision(5))+'；图示代表点为 0';}
 return{center,radius,title:selection.title||live?.text||label.text,index,nodeName:names[0]||null,nodes:targets.map(o=>o.name),unresolved:!!names.length&&!targets.length&&!live?.inspectAllowEmpty,direction:subject.direction,auxiliary,note};
}

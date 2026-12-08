import * as T from 'three';
const prepared=new WeakMap();
// Some CAD booleans leave collapsed UVs on caps and new cut faces. Anisotropic
// reflection needs a valid tangent frame there, even when the grain is subtle.
export function finishGeometry(source){
 if(prepared.has(source))return prepared.get(source);
 const p=source.getAttribute('position'),uv=source.getAttribute('uv'),index=source.index;
 const count=index?index.count:p.count;let collapsed=0;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();
 for(let i=0;i<count;i+=3){
  const ids=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
  a.fromBufferAttribute(p,ids[0]);b.fromBufferAttribute(p,ids[1]);c.fromBufferAttribute(p,ids[2]);
  ab.subVectors(b,a);ac.subVectors(c,a);if(ab.cross(ac).lengthSq()<1e-22)continue;
  if(!uv){collapsed++;continue;}
  const [j,k,l]=ids,area=(uv.getX(k)-uv.getX(j))*(uv.getY(l)-uv.getY(j))-(uv.getX(l)-uv.getX(j))*(uv.getY(k)-uv.getY(j));
  if(!Number.isFinite(area)||Math.abs(area)<1e-12)collapsed++;
 }
 if(!collapsed){prepared.set(source,source);return source;}
 const g=index?source.toNonIndexed():source.clone(),q=g.getAttribute('position'),coords=new Float32Array(q.count*2);
 g.computeBoundingBox();const bounds=g.boundingBox,size=bounds.getSize(new T.Vector3()),scale=Math.max(size.x,size.y,size.z,1e-6);
 for(let i=0;i<q.count;i+=3){
  a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,i+1);c.fromBufferAttribute(q,i+2);
  ab.subVectors(b,a);ac.subVectors(c,a);const n=ab.cross(ac),x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
  const axes=x>=y&&x>=z?[1,2]:y>=z?[0,2]:[0,1];
  for(let j=0;j<3;j++){a.fromBufferAttribute(q,i+j);coords[(i+j)*2]=(a.getComponent(axes[0])-bounds.min.getComponent(axes[0]))/scale;coords[(i+j)*2+1]=(a.getComponent(axes[1])-bounds.min.getComponent(axes[1]))/scale;}
  const k=i*2,area=(coords[k+2]-coords[k])*(coords[k+5]-coords[k+1])-(coords[k+4]-coords[k])*(coords[k+3]-coords[k+1]);
  // Tiny sliver faces can lose their UV area when a large offset is converted
  // to Float32. Remove that offset locally, without moving a single vertex.
  if(area===0){const u=q.getComponent(i,axes[0]),v=q.getComponent(i,axes[1]);for(let j=0;j<3;j++){coords[(i+j)*2]=(q.getComponent(i+j,axes[0])-u)/scale;coords[(i+j)*2+1]=(q.getComponent(i+j,axes[1])-v)/scale;}}
 }
 g.setAttribute('uv',new T.BufferAttribute(coords,2));g.deleteAttribute('tangent');
 g.userData.finishMapping='dominant-face projection';g.userData.repairedUVFaces=collapsed;
 prepared.set(source,g);return g;
}

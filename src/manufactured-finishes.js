import * as T from 'three';

// Small, reusable linear-data maps. No colour noise is painted onto clean parts.
// Grain alters the reflected light through roughness and normals only.
const cache=new Map();
function maps(kind){
 if(cache.has(kind))return cache.get(kind);
 const n=256,rough=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
 const h=new Float32Array(n*n),rows=new Float32Array(n);let seed=kind==='brushed'?8137:41591;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<n;y++)rows[y]=random()-.5;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=kind==='brushed'?rows[y]*.8+(random()-.5)*.2:random()-.5;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,k=i*4,z=h[i];
  const r=Math.round(237+z*(kind==='brushed'?28:20));
  rough[k]=rough[k+1]=rough[k+2]=r;rough[k+3]=255;
  const dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n];
  const dy=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];
  normal[k]=Math.round(128-dx*46);normal[k+1]=Math.round(128-dy*46);normal[k+2]=255;normal[k+3]=255;
 }
 const texture=(data,label)=>{const t=new T.DataTexture(data,n,n);t.name='manufactured-'+kind+'-'+label;t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='brushed'?3:10,kind==='brushed'?14:10);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 const result={rough:texture(rough,'roughness'),normal:texture(normal,'normal')};cache.set(kind,result);return result;
}
export function applyManufacturedFinish(m,kind,{isotropic=false}={}){
 m.normalMap=null;m.roughnessMap=null;m.anisotropy=0;m.clearcoat=0;m.clearcoatRoughness=.35;m.specularIntensity=1;
 const set=(color,metalness,roughness)=>{m.color.set(color);m.metalness=metalness;m.roughness=roughness;};
 let grain='',strength=0;
 switch(kind){
  case 'powder-coat':set('#303b3e',0,.48);grain='satin';strength=.055;m.specularIntensity=.65;break;
  case 'anodized':set('#394548',.38,.36);grain='satin';strength=.035;break;
  case 'blasted-anodized':set('#435054',.30,.48);grain='satin';strength=.045;break;
  case 'graphite':set('#333a3a',0,.66);grain='satin';strength=.045;m.specularIntensity=.45;break;
  case 'aluminium':set('#b9c1c3',.96,.42);grain=isotropic?'satin':'brushed';strength=.045;m.anisotropy=isotropic?0:.20;break;
  case 'nickel-steel':set('#bfc7c9',.98,.36);grain=isotropic?'satin':'brushed';strength=.028;m.anisotropy=isotropic?0:.18;break;
  case 'polished-nickel':set('#c4cbcc',.98,.17);break;
  case 'titanium':set('#8b9699',.95,.43);grain='satin';strength=.05;break;
  case 'resistance-wire':set('#858e91',.96,.33);break;
  case 'copper':set('#bc8053',.98,.32);grain=isotropic?'satin':'brushed';strength=.025;m.anisotropy=isotropic?0:.18;break;
  case 'brass':set('#b49a68',.98,.34);grain=isotropic?'satin':'brushed';strength=.025;m.anisotropy=isotropic?0:.18;break;
  case 'varnished-copper':set('#ae7041',.96,.28);m.clearcoat=.38;m.clearcoatRoughness=.16;break;
  case 'ceramic':set('#e4e2d7',0,.24);grain='satin';strength=.014;m.clearcoat=.32;m.clearcoatRoughness=.18;break;
  case 'enamel-fascia':set('#d5d9d5',0,.38);grain='satin';strength=.025;m.clearcoat=.14;m.clearcoatRoughness=.26;break;
  case 'rubber':set('#202527',0,.73);grain='satin';strength=.06;m.specularIntensity=.38;break;
  case 'acetal':set('#202a2d',0,.33);grain='satin';strength=.018;m.specularIntensity=.8;break;
  case 'peek':set('#a99b7b',0,.43);grain='satin';strength=.025;break;
  case 'black-peek':set('#293034',0,.40);grain='satin';strength=.025;break;
  case 'silicone-black':set('#202426',0,.58);grain='satin';strength=.025;m.specularIntensity=.50;break;
  case 'silicone-red':set('#983b31',0,.57);grain='satin';strength=.025;m.specularIntensity=.50;break;
  case 'terminal-red':set('#9f382e',0,.32);m.clearcoat=.15;m.clearcoatRoughness=.25;break;
  case 'terminal-black':set('#293b43',0,.32);m.clearcoat=.15;m.clearcoatRoughness=.25;break;
  case 'epoxy-laminate':set('#69736a',0,.48);grain='satin';strength=.035;break;
  case 'inscription':set('#182124',0,.75);break;
  case 'white-ink':set('#e5e7e1',0,.72);break;
 }
 if(grain&&!isotropic){const t=maps(grain);m.roughnessMap=t.rough;m.normalMap=t.normal;m.normalScale.set(strength,strength);}
 m.dithering=true;m.userData.manufacturedFinish=kind;return m;
}

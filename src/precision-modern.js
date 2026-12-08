// Physics overlays and joint animation only. The apparatus is authored in Blender.
// Time is already in each model's timeUnit; the renderer applies timeScale once.
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import {carrierVisual} from './electron-visuals.js';
const compositionEnvelopeCache = new Map();
export function createModernAnimations(A) {
  const T = A.T, TAU = Math.PI * 2;
  const C = { e: 1.602176634e-19, hb: 1.0545718176461565e-34, me: 9.1093837139e-31 };
  const colors = { green: '#426e57', teal: '#4d9290', amber: '#c39746', blue: '#547caa', pink: '#ad786f', ...A.palette };
  const clamp = A.clamp || ((x, a, b) => Math.max(a, Math.min(b, x)));
  const phase = x => ((x % 1) + 1) % 1;
  const phaseInk = new T.Color();
  const phaseColor = angle => phaseInk.setHSL(phase(angle / TAU), .64, .39);
  const metrics = (m, p, t = 0) => m.compute(p, t).metrics.map(x => x.value);
  const state = (m, p, t = 0) => {
    const f = globalThis.window?.PhysicsViewData?.[m.id];
    if (!f) throw new Error(`Missing PhysicsViewData adapter: ${m.id}`);
    return f(p, t, m);
  };
  const node = (root, name) => {
    const o = root.getObjectByName(name);
    if (!o) throw new Error(`Precision asset ${root.name || ''} is missing named node ${name}`);
    return o;
  };
  const requireNodes = (root, names) => names.map(name => node(root, name));
  const material = (name, options = {}) => A.material(colors[name] || name, { metalness: .25, roughness: .32, ...options });
  const sphere = (r, mat, p) => {
    const o = A.sphere(r, mat);
    if (p) o.position.set(...p);
    return o;
  };
  // Reuse the same centerline and indexed world-space tube buffers each frame.
  // A constant radius describes the drawn contour, never its wave amplitude.
  function curve(n, color, opacity = 1, radius = .009) {
    const points = Array.from({ length: n }, (_, i) => [i * .0001, 0, 0]);
    const o = A.tube(points, radius, material(color, { opacity }));
    o.userData.precisionCurve = true;
    o.frustumCulled = false;
    return { object: o, set(fn) {
      for (let i = 0; i < n; i++) {
        const p = fn(i / (n - 1), i);
        points[i][0] = p[0]; points[i][1] = p[1]; points[i][2] = p[2];
      }
      A.setTube(o, points);
    } };
  }
  function segment(a, b, color = 'teal', r = .012) { return A.rod(a, b, r, material(color)); }
  function arrow(a, b, color = 'teal', r = .014) {
    const group = new T.Group(); A.dynamic.add(group);
    const mat = material(color), shaft = A.rod(a, b, r, mat, group);
    const head = A.mesh(new T.ConeGeometry(r * 3.8, r * 10, 12), mat, group);
    const set = (x, y) => {
      const d = new T.Vector3(...y).sub(new T.Vector3(...x)), length = d.length();
      group.visible = length > 1e-8;
      if (!group.visible) return;
      A.setRod(shaft, x, y);
      head.position.set(...y).addScaledVector(d.normalize(), -r * 5);
      head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
    };
    set(a, b); return { object: group, set };
  }
  const meta = (root, values) => {
    if (values.complexBand || values.complexWave || values.complexField) {
      values.phaseEncoding = {
        quantity: 'arg psi', workingColorSpace: 'LinearSRGBColorSpace',
        hue: 'wrap(arg psi / (2 pi))', saturation: .64, lightness: .39,
        probabilityMeaning: 'Surface height represents the declared |psi|² scale; phase hue does not encode probability or add transmitted amplitude.',
        depthMeaning: 'Transverse display extrusion; not a second position variable or a measured transverse wavefunction.',
      };
    }
    root.userData.precisionPhysics = values;
  };
  function pointsInBall(count, radius) {
    return Array.from({ length: count }, (_, i) => {
      const y = 1 - 2 * (i + .5) / count, a = i * 2.399963229728653;
      const r = radius * Math.cbrt(((i * 37) % count + .5) / count), s = Math.sqrt(1 - y * y);
      return [r * s * Math.cos(a), r * y, r * s * Math.sin(a)];
    });
  }
  function instances(count, r, color, options={}) {
    const o = new T.InstancedMesh(new T.SphereGeometry(r, 32, 20), material(color, { metalness: 0, roughness: .82, ...options }), count);
    o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.frustumCulled = false; A.dynamic.add(o);
    const dummy = new T.Object3D();
    return { object: o, set(i, p, size = 1) {
      dummy.position.set(...p); dummy.scale.setScalar(size); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix);
    }, done() {
      o.instanceMatrix.needsUpdate = true;
      // InstancedMesh caches bounds independently of instanceMatrix/count.
      // Invalidate both when populations change, including empty -> populated,
      // so camera framing never reuses an earlier empty or undersized bound.
      o.boundingBox = null;
      o.boundingSphere = null;
    } };
  }

  function compositionEnvelope(points, key) {
    key += ':64-quarter';
    const clone=e=>({shell:e.shell.clone(),caps:e.caps.clone(),contours:e.contours,metadata:e.metadata});
    if (compositionEnvelopeCache.has(key)) {
      const e = compositionEnvelopeCache.get(key); compositionEnvelopeCache.delete(key); compositionEnvelopeCache.set(key, e); return clone(e);
    }
    // A scalar composition illustration: sum of isotropic Gaussians centred
    // on the exact representative FCC sites. This is not a wavefunction.
    const N = 64, sigma = .12, level = .55, extent = (Math.max(...points.flatMap(p => p.map(Math.abs))) + .42) / .78;
    const dummy = new T.MeshBasicMaterial(), marching = new MarchingCubes(N, dummy, false, false, 40000),field=new Float64Array(N*N*N),coordinates=Array.from({length:N},(_,i)=>(i-N/2)/(N/2)*extent);
    marching.isolation = level;
    // Separable Gaussian accumulation: exact same mixture, about 192 rather
    // than 262144 exponentials per position; no per-frame voxel rebuilding.
    for(const p of points){const axes=p.map(c=>coordinates.map(x=>Math.exp(-((x-c)**2)/(2*sigma*sigma))));for(let z=0;z<N;z++)for(let y=0;y<N;y++){const yz=axes[1][y]*axes[2][z],offset=z*N*N+y*N;for(let x=0;x<N;x++)field[offset+x]+=axes[0][x]*yz;}}
    for(let i=0;i<field.length;i++)marching.field[i]=field[i];
    marching.update();
    const count=marching.count;if(!count||count>marching.positionArray.length/3)throw Error('Composition isosurface has invalid/overflowed geometry');
    const shellPositions=[],shellNormals=[],segments=new Map(),capPositions=[],capNormals=[],capColors=[],cutKey=p=>p.map(x=>Math.round(x*1e5)).join(',');
    const vertex=i=>({p:[0,1,2].map(k=>marching.positionArray[i*3+k]*extent),n:[0,1,2].map(k=>marching.normalArray[i*3+k])});
    const clip=(poly,axis,positive)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ka=positive?a.p[axis]>=0:a.p[axis]<=0,kb=positive?b.p[axis]>=0:b.p[axis]<=0;if(ka)out.push(a);if(ka!==kb){const t=-a.p[axis]/(b.p[axis]-a.p[axis]),p=a.p.map((x,k)=>x+(b.p[k]-x)*t),n=a.n.map((x,k)=>x+(b.n[k]-x)*t);p[axis]=0;out.push({p,n});}}return out;};
    const shellPolygon=poly=>{if(poly.length<3)return;for(let j=1;j+1<poly.length;j++)for(const a of [poly[0],poly[j],poly[j+1]]){shellPositions.push(...a.p);shellNormals.push(...a.n);}for(let j=0;j<poly.length;j++){const a=poly[j].p,b=poly[(j+1)%poly.length].p,onX=Math.abs(a[0])+Math.abs(b[0])<1e-8&&a[2]>=-1e-8&&b[2]>=-1e-8,onZ=Math.abs(a[2])+Math.abs(b[2])<1e-8&&a[0]>=-1e-8&&b[0]>=-1e-8;if((onX||onZ)&&Math.hypot(...a.map((x,k)=>x-b[k]))>1e-7){const ka=cutKey(a),kb=cutKey(b),key=ka<kb?ka+'|'+kb:kb+'|'+ka;segments.set(key,[a,b]);}}};
    for(let i=0;i<count;i+=3){const triangle=[vertex(i),vertex(i+1),vertex(i+2)];shellPolygon(clip(triangle,0,false));shellPolygon(clip(clip(triangle,0,true),2,false));}
    const tone=value=>new T.Color('#087a66').lerp(new T.Color('#95d9b2'),1-Math.exp(-Math.max(0,value-level)/1.4));
    const capTriangle=(tri,normal)=>{const poly=[];for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],ka=a.value>=level,kb=b.value>=level;if(ka)poly.push(a);if(ka!==kb){const t=(level-a.value)/(b.value-a.value);poly.push({p:a.p.map((x,k)=>x+(b.p[k]-x)*t),value:level});}}for(let i=1;i+1<poly.length;i++){let v=[poly[0],poly[i],poly[i+1]];const a=new T.Vector3(...v[1].p).sub(new T.Vector3(...v[0].p)),b=new T.Vector3(...v[2].p).sub(new T.Vector3(...v[0].p));if(a.cross(b).dot(new T.Vector3(...normal))<0)v=[v[0],v[2],v[1]];for(const q of v){capPositions.push(...q.p);capNormals.push(...normal);const c=tone(q.value);capColors.push(c.r,c.g,c.b);}}};
    for(const axis of [0,2])for(let y=1;y<N-2;y++)for(let u=N/2;u<N-2;u++){
      const at=(i,j)=>{const x=axis===0?N/2:i,z=axis===0?i:N/2;return{p:[coordinates[x],coordinates[j],coordinates[z]],value:field[x+j*N+z*N*N]};},a=at(u,y),b=at(u+1,y),c=at(u+1,y+1),d=at(u,y+1),n=axis===0?[1,0,0]:[0,0,1];capTriangle([a,b,c],n);capTriangle([a,c,d],n);
    }
    const make=(positions,normals,colors)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();return g;};
    const adjacency=new Map();for(const [a,b]of segments.values())for(const [p,q]of [[a,b],[b,a]]){const key=cutKey(p);if(!adjacency.has(key))adjacency.set(key,[]);adjacency.get(key).push(q);}
    const unused=new Map(segments),contours=[];while(unused.size){const [edge,[a,b]]=unused.entries().next().value;unused.delete(edge);const path=[a,b];let current=b;for(let guard=0;guard<segments.size+2;guard++){const next=(adjacency.get(cutKey(current))||[]).find(q=>{const ka=cutKey(current),kb=cutKey(q),key=ka<kb?ka+'|'+kb:kb+'|'+ka;return unused.has(key);});if(!next)break;const ka=cutKey(current),kb=cutKey(next),edge=ka<kb?ka+'|'+kb:kb+'|'+ka;unused.delete(edge);path.push(next);current=next;}if(path.length>2)contours.push(path);}
    const metadata={sigma,level,resolution:N,section:'Actual front-right quarter removed; Gaussian-valued cut faces',meaning:'Gaussian mixture at exact representative FCC sites; not a many-body quantum state'},entry={shell:make(shellPositions,shellNormals),caps:make(capPositions,capNormals,capColors),contours,metadata};
    marching.geometry.dispose();dummy.dispose();compositionEnvelopeCache.set(key,entry);
    while(compositionEnvelopeCache.size>8){const first=compositionEnvelopeCache.keys().next().value,e=compositionEnvelopeCache.get(first);e.shell.dispose();e.caps.dispose();compositionEnvelopeCache.delete(first);}
    return clone(entry);
  }

  function integratedBlackbodyColor(temperature) {
    // Independently implemented mathematical fit, not a copied dataset/code:
    // Wyman, Sloan & Shirley, JCGT 2(2), 2013, Eq.4 and Table1 (CIE1931 2deg).
    // https://jcgt.org/published/0002/02/01/paper.pdf
    // XYZ -> linear-sRGB coefficients: W3C CSS Color4, color-conversion-code.
    // https://www.w3.org/TR/css-color-4/#color-conversion-code
    // No tabulated CIE data or third-party implementation is distributed.
    const lobes = [
      [[.362, 442, .0624, .0374], [1.056, 599.8, .0264, .0323], [-.065, 501.1, .0490, .0382]],
      [[.821, 568.8, .0213, .0247], [.286, 530.9, .0613, .0322]],
      [[1.217, 437, .0845, .0278], [.681, 459, .0385, .0725]],
    ];
    const xyz = [0, 0, 0], secondRadiationConstantNmK = 6.62607015e-34 * 299792458 / 1.380649e-23 * 1e9;
    for (let nm = 360; nm <= 830; nm++) {
      // Same Planck wavelength shape as models/modern.js. Common 2hc² and
      // nanometre conversion factors cancel from chromaticity and Y ratios.
      const radiance = 1 / (nm ** 5 * Math.expm1(secondRadiationConstantNmK / (nm * temperature)));
      const weight = nm === 360 || nm === 830 ? .5 : 1;
      for (let channel = 0; channel < 3; channel++) {
        let matching = 0;
        for (const [amplitude, center, left, right] of lobes[channel]) {
          const x = (nm - center) * (nm < center ? left : right);
          matching += amplitude * Math.exp(-.5 * x * x);
        }
        xyz[channel] += weight * radiance * matching;
      }
    }
    const [x, y, z] = xyz;
    const rgb = [
      12831 / 3959 * x - 329 / 214 * y - 1974 / 3959 * z,
      -851781 / 878810 * x + 1648619 / 878810 * y + 36519 / 878810 * z,
      705 / 12673 * x - 2585 / 12673 * y + 705 / 667 * z,
    ];
    const peak = Math.max(...rgb, 1e-50);
    // 1000K lies outside sRGB: clip negative components, without adding a
    // white offset. Retain scene-linear values; Three performs display encoding.
    const linearRGB = rgb.map(v => Math.max(0, v) / peak), total = x + y + z;
    return { linearRGB, xy: [x / total, y / total], luminance: y };
  }

  const adapters = {};
  adapters['lorentz-spacetime'] = (root, m, p) => {
    const [event] = requireNodes(root, ['event-marker', 'coordinate-rig']);
    const q = state(m, p), g = q.gamma, beta = p.beta;
    // E = x' gamma(1,beta) + ct' gamma(beta,1). Both projections
    // and the cone use one common x,z,ct scale, including large boosts.
    const X = [g * q.xPrime, g * beta * q.xPrime];
    const Y = [g * beta * q.ctPrime, g * q.ctPrime];
    const scale = 1.2 / Math.max(600, Math.abs(q.x), Math.abs(q.ct), ...X.map(Math.abs), ...Y.map(Math.abs));
    const coneGroup=new T.Group();coneGroup.name='lorentz-light-cone-display';A.dynamic.add(coneGroup);
    const origin = [0, 1.5, 0], to = ([x, ct], z = 0) => [x * scale, 1.5 + ct * scale, z];
    for (const sign of [-1, 1]) {
      const cone = A.surface(56, 24, (u, v) => {
        const r = 1.2 * v, a = TAU * u;
        return [r * Math.cos(a), 1.5 + sign * r, r * Math.sin(a)];
      }, { color: '#a96b25', opacity: .34 });
      cone.mesh.name='Lorentz-null-cone-surface';coneGroup.add(cone.mesh);
      cone.mesh.material.depthWrite = false;
      // Constant-ct sections and null generators belong to the very same cone.
      for (const r of [.6, 1.2]) {
        const ring = curve(129, '#9a6021', .95, .0045);
        ring.object.name = 'constant-ct-null-cone-section';coneGroup.add(ring.object);
        ring.set(u => [r * Math.cos(TAU * u), 1.5 + sign * r, r * Math.sin(TAU * u)]);
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = TAU * i / 4, generator = curve(65, '#9a6021', .75, .004);
      generator.object.name = 'null-cone-generator';coneGroup.add(generator.object);
      generator.set(u => {
        const ct = 1.2 * (2 * u - 1);
        return [ct * Math.cos(a), 1.5 + ct, ct * Math.sin(a)];
      });
    }
    const simultaneous = A.surface(40, 16, (u,v) => {
      const x=(2*u-1)*1.12;return[x,1.5+beta*x,(2*v-1)*.66];
    }, {color:'#3e7397',opacity:.23});simultaneous.mesh.name='Lorentz-simultaneity-plane';simultaneous.mesh.material.depthWrite=false;
    const ex = new T.Vector3(1, beta, 0).normalize(), et = new T.Vector3(beta, 1, 0).normalize();
    const frameGroup=new T.Group();frameGroup.name='lorentz-coordinate-frame';A.dynamic.add(frameGroup);frameGroup.add(simultaneous.mesh,segment([-1.45 * ex.x, 1.5 - 1.45 * ex.y, 0], [1.45 * ex.x, 1.5 + 1.45 * ex.y, 0], 'blue'));
    frameGroup.add(segment([-1.3 * et.x, 1.5 - 1.3 * et.y, 0], [1.3 * et.x, 1.5 + 1.3 * et.y, 0], 'teal'));
    const e = to([q.x, q.ct]); event.position.set(...e);
    segment(to(X), e, 'blue', .007); segment(to(Y), e, 'teal', .007);
    sphere(.027, material('blue'), to(X)); sphere(.027, material('teal'), to(Y));
    const clock = sphere(.042, material('teal'));
    meta(root, { unitsPerWorldUnit: 1 / scale, interval: q.interval, projection: 'Oblique Lorentz coordinates; cone has two spatial dimensions.', contours: 'Four constant-ct sections and four null generators; (ct)²=x²+z². Simultaneity plane ct=beta*x, observer worldline x=beta*ct.' });
    return { update(_p, t) {
      const u = phase(t * .18), ct = u * Math.min(600, 1.2 / scale);
      clock.position.set(beta * ct * scale, origin[1] + ct * scale, 0);
    } };
  };

  adapters['relativistic-energy'] = (root, m, p) => {
    requireNodes(root, ['energy-momentum-frame']);
    const q = state(m, p), maxGamma = Math.max(3, q.gamma * 1.12), pMax = Math.sqrt(maxGamma * maxGamma - 1);
    // Axis values are expressed in units of m0 c² (not independently scaled).
    const scale = 2.25 / maxGamma;
    const shell = A.surface(64, 36, (u, v) => {
      const r = pMax * v, a = TAU * u;
      return [r * Math.cos(a) * scale, .4 + Math.sqrt(1 + r * r) * scale, r * Math.sin(a) * scale];
    }, { color: '#247564', opacity: .40 });
    shell.mesh.name='positive-energy-mass-shell';
    shell.mesh.material.depthWrite = false;
    const pc = q.pc / q.rest, E = q.total / q.rest;
    const point = [pc * scale, .4 + E * scale, 0];
    sphere(.065, material('amber'), point);
    const projectionGroup=new T.Group();projectionGroup.name='energy-momentum-projection';A.dynamic.add(projectionGroup);projectionGroup.add(segment([point[0], .4, 0], point, 'blue', .008));
    projectionGroup.add(segment([0, point[1], 0], point, 'amber', .008));
    arrow([0, .4, 0], [0, .4 + scale, 0], 'teal').object.name='rest-energy-reference';
    for (let i = 1; i <= 4; i++) {
      const E = 1 + (maxGamma - 1) * i / 4, r = Math.sqrt(E * E - 1), ring = curve(161, '#205d50', .90, .0045);
      ring.object.name = 'mass-shell-iso-energy-section';
      ring.set(u => [r * Math.cos(TAU * u) * scale, .4 + E * scale, r * Math.sin(TAU * u) * scale]);
    }
    for (let i = 0; i < 4; i++) {
      const a = TAU * i / 4, meridian = curve(121, '#205d50', .72, .0035);
      meridian.object.name = 'mass-shell-meridian';
      meridian.set(u => { const r = u * pMax; return [r * Math.cos(a) * scale, .4 + Math.sqrt(1 + r * r) * scale, r * Math.sin(a) * scale]; });
    }
    meta(root, { energyUnitMeV: q.rest, worldScale: scale, total: q.total, pc: q.pc, restEnergy: q.rest, surface: 'E²-(pxc)²-(pzc)²=(m0c²)², E>0', contours: 'Four iso-energy rings/four meridians on one common rest-energy scale.' });
    return { update() {} };
  };

  adapters['blackbody-spectrum'] = (root, m, p) => {
    const [cavity] = requireNodes(root, ['cavity-shell', 'cavity-aperture', 'detector']);
    const ratios = [.75, 1, 1.25], temperatures = ratios.map(r => r * p.temperature);
    const sets = temperatures.map(temperature => m.compute({ ...p, temperature }).series[0].points);
    // Same linear radiance scale for every comparison, referenced to epsilon=1
    // so lowering emissivity does not get cancelled by vertical normalization.
    const reference = m.compute({ ...p, emissivity: 1, temperature: temperatures[2] }).series[0].points;
    const maximum = Math.max(...reference.map(x => x[1]), 1e-30), scale = 1.8 / maximum;
    const xAt = nm => -.9 + (nm - 100) / 3900 * 3.45;
    const spectralGroup=new T.Group();spectralGroup.name='blackbody-spectral-comparison';A.dynamic.add(spectralGroup);
    sets.forEach((points, j) => {
      // Keep the mathematical spectral comparison in front of the optical
      // train, clear of the real detector post and the cavity's beam axis.
      const z = .9 + (j - 1) * .44;
      const ribbon = A.surface(points.length - 1, 2, (u, v) => {
        const i = Math.min(points.length - 1, Math.round(u * (points.length - 1))), [nm, B] = points[i];
        return [xAt(nm), .52 + B * scale, z + (v - .5) * .15];
      }, { color: [colors.blue, colors.amber, colors.teal][j], opacity: j === 1 ? .7 : .3 });
      ribbon.mesh.material.depthWrite = false;spectralGroup.add(ribbon.mesh);
      const edge = curve(points.length, [colors.blue, colors.amber, colors.teal][j]);
      edge.set((_u, i) => [xAt(points[i][0]), .52 + points[i][1] * scale, z]);spectralGroup.add(edge.object);
    });
    const value = metrics(m, p), probe = [xAt(p.probe), .52 + value[2] * scale, .9];
    segment([probe[0], .5, .925], probe, 'amber', .007); sphere(.034, material('amber'), probe);
    const thermal = integratedBlackbodyColor(p.temperature), referenceThermal = integratedBlackbodyColor(5800);
    const emissionColor = new T.Color().setRGB(...thermal.linearRGB, T.LinearSRGBColorSpace);
    // Compress the enormous visible-radiance range for this fixed-exposure
    // teaching display. Emissivity multiplies intensity after this mapping,
    // so it cannot alter the calculated broadband chromaticity.
    const displayRadiance = Math.pow(thermal.luminance / referenceThermal.luminance, .12);
    const emissionIntensity = .9 * p.emissivity * displayRadiance;
    const diskMaterial = material(emissionColor.clone().multiplyScalar(.06 * p.emissivity * displayRadiance), {
      metalness: 0, roughness: .9, emissive: emissionColor, emissiveIntensity: emissionIntensity, side: T.FrontSide,
    });
    const emittingDisk = A.mesh(new T.CircleGeometry(.255, 64), diskMaterial);
    emittingDisk.name = 'thermal-emitting-aperture';
    emittingDisk.rotation.y = Math.PI / 2;
    emittingDisk.position.set(-1.24, 1.35, 0);
    emittingDisk.castShadow = false; emittingDisk.receiveShadow = false;
    const packetMaterial = material(emissionColor, {
      metalness: 0, roughness: .7, opacity: .55 * p.emissivity,
      emissive: emissionColor, emissiveIntensity: .2 * p.emissivity * displayRadiance,
    });
    const packets = Array.from({ length: 14 }, () => sphere(.018, packetMaterial));
    packets.forEach(o => { o.name = 'blackbody-radiation-packet'; });
    // The authored copper aperture annulus is a metal mechanical part. Its
    // material is intentionally untouched; the emitter lives inside its hole.
    meta(root, {
      temperatures, radianceScale: scale, probeRadiance: value[2],
      emissionGeometry: 'Representative broadband radiation bundles; no monochromatic Wien-peak tint.',
      thermalColor: {
        method: 'Planck radiance integrated 360–830nm at 1nm with Wyman–Sloan–Shirley CIE1931 analytic fit; XYZ to linear sRGB, peak normalization and negative-channel gamut clipping.',
        linearRGB: thermal.linearRGB, chromaticityXY: thermal.xy, emissionIntensity,
        displayExposure: 'Visible Y relative to 5800K raised to 0.12 for display dynamic-range compression; emissivity then multiplies intensity linearly. Screen color is approximate and tone-mapped.',
        sources: ['https://jcgt.org/published/0002/02/01/', 'https://www.w3.org/TR/css-color-4/#color-conversion-code'],
        attribution: 'Analytic mathematical coefficients only; no CIE dataset or third-party source implementation bundled.',
      },
    });
    return { update(_p, t) {
      packets.forEach((o, i) => { const u = phase(t * .3 + i / packets.length), a = i * 2.399; o.position.set(-1.2 + 2.55 * u, 1.35 + Math.sin(a) * .12 * u, Math.cos(a) * .12 * u); });
      cavity.userData.temperature = p.temperature;
    } };
  };

  adapters['photoelectric-effect'] = (root, m, p) => {
    const [cathode,anode] = requireNodes(root, ['cathode', 'anode', 'lamp', 'vacuum-envelope']);
    const q = metrics(m,p), K = q[0], current = q[4];
    const illuminated = p.intensity > 0, emitting = illuminated && K > 0 && current > 0;
    const microammeter = root.getObjectByName('Microammeter');
    const pointer = microammeter?.getObjectByName('gauge-pointer');
    const dialCurrent = current * 100, dialFullScale = 4000;
    const electronRadius = .013, photonRadius = .009;
    // Active planes are the material surfaces authored in metrology_modern.py.
    const cathodeFace = cathode.position.x + .0125;
    const anodeFace = anode.position.x - .0125;
    const sourceX = cathodeFace + electronRadius + .002;
    const collectorX = anodeFace - electronRadius - .002;
    const sourceY = cathode.position.y, sourceZ = cathode.position.z;
    const lightColor = A.spectrum(p.wavelength);
    const beam = curve(129, lightColor, .72, .005);
    beam.object.visible = illuminated;
    beam.object.name = 'photoelectric-incident-wave';
    beam.object.layers.set(1);
    beam.object.userData.noAO = true;
    const count = illuminated ? Math.max(2,Math.round(6*p.intensity)) : 0;
    const velocity = Math.sqrt(2*K*C.e/C.me);
    const electrons = Array.from({length:count},(_,i) => ({
      visual:carrierVisual(A,'photoelectron','#50bfa5',electronRadius),
      angle:i*2.3999632297,
      radius:.24*Math.sqrt((i+.5)/Math.max(1,count)),
      offset:i/Math.max(1,count)
    }));
    const photons = Array.from({length:count},(_,i) => ({
      visual:carrierVisual(A,'photoelectric-incident-photon',lightColor,photonRadius),
      offset:i/Math.max(1,count)
    }));
    // A short surface flash marks the absorption event at either electrode.
    function impactRing(x,color,name) {
      const ink = new T.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false});
      const ring = A.mesh(new T.RingGeometry(.025,.030,32),ink);
      ring.rotation.y = Math.PI/2;ring.position.set(x,sourceY,sourceZ);
      ring.name=name;ring.castShadow=ring.receiveShadow=false;ring.userData.noAO=true;
      return ring;
    }
    const emission = impactRing(cathodeFace+.002,lightColor,'photoemission-impact-flash');
    const collection = impactRing(anodeFace-.002,'#50bfa5','collector-impact-flash');
    const photonTravel = 1/.65;
    const electronTravel = velocity > 0 ? 1/(velocity*4e-7) : 1;
    const cycle = photonTravel + electronTravel + .18;
    meta(root,{emitted:emitting,maximumElectronSpeed:velocity,currentDensity:current,
      dialMicroamperePerSquareCentimeter:dialCurrent,dialFullScaleMicroamperePerSquareCentimeter:dialFullScale,
      lightCount:count,electronCount:emitting?count:0,sourcePlane:cathodeFace,collectorPlane:anodeFace,
      glyphRadius:electronRadius,transportCycle:cycle,
      flightTime:'Illustrative repeated absorption/emission/collection; representative speed follows sqrt(Kmax), counts follow light intensity.'});
    return {update(_p,t) {
      if(pointer)pointer.rotation.z=.75*Math.PI-1.5*Math.PI*clamp(dialCurrent/dialFullScale,0,1);
      beam.set(u=>[-1.94+(cathodeFace+1.94)*u,sourceY+.030*Math.sin(TAU*1.28*u/(p.wavelength*.0008)-t*4),sourceZ]);
      let emissionFlash=0,collectionFlash=0;
      photons.forEach((item,i)=>{
        const age=phase(Math.max(0,t)/cycle+item.offset)*cycle;
        const u=clamp(age/photonTravel,0,1);
        const a=electrons[i].angle,r=electrons[i].radius;
        const y=sourceY+r*Math.sin(a),z=sourceZ+r*Math.cos(a);
        const photonEnd=cathodeFace-photonRadius-.002;
        item.visual.set([-1.94+(photonEnd+1.94)*u,sourceY+(y-sourceY)*(.3+.7*u),sourceZ+(z-sourceZ)*(.3+.7*u)],
          [-1.94+(photonEnd+1.94)*Math.max(0,u-.07),sourceY+(y-sourceY)*(.3+.7*Math.max(0,u-.07)),sourceZ+(z-sourceZ)*(.3+.7*Math.max(0,u-.07))],illuminated&&age<photonTravel);
        const electronAge=age-photonTravel;
        const eu=clamp(electronAge/electronTravel,0,1);
        electrons[i].visual.set([sourceX+(collectorX-sourceX)*eu,y,z],
          [sourceX+(collectorX-sourceX)*Math.max(0,eu-.055),y,z],
          emitting&&electronAge>=0&&electronAge<electronTravel);
        const absorbed=illuminated?Math.max(0,1-Math.abs(age-photonTravel)/.12):0;
        const collected=emitting?Math.max(0,1-Math.abs(electronAge-electronTravel)/.12):0;
        if(absorbed>emissionFlash){emissionFlash=absorbed;emission.position.set(cathodeFace+.002,y,z);}
        if(collected>collectionFlash){collectionFlash=collected;collection.position.set(anodeFace-.002,y,z);}
      });
      emission.material.opacity=emissionFlash*.65;
      collection.material.opacity=collectionFlash*.55;
      emission.scale.setScalar(1+emissionFlash*2);
      collection.scale.setScalar(1+collectionFlash*2);
    }};
  };

  adapters['compton-scattering'] = (root, m, p) => {
    const [target, arm] = requireNodes(root, ['scattering-target', 'detector-arm', 'detector-shell']);
    const q = state(m, p), a = q.angle, direction = [Math.cos(a), Math.sin(a), 0];
    arm.rotation.z = a;
    const len = 1.9, incidentStart = -2.775, incoming = curve(241, 'amber'), outgoing = curve(241, 'pink');
    const photonIn = sphere(.045, material('amber')), photonOut = sphere(.045, material('pink'));
    const electron = sphere(.045, material('teal')), momentum = Math.hypot(q.px, q.py);
    photonIn.name = 'compton-incident-photon'; photonOut.name = 'compton-scattered-photon'; electron.name = 'compton-recoil-electron';
    const d = momentum > 0 ? [q.px / momentum, q.py / momentum, 0] : [0, 0, 0];
    if (q.hasRecoil) arrow([0, 1.5, .06], [d[0] * 1.1, 1.5 + d[1] * 1.1, .06], 'teal', .009);
    const drawWave = (object, start, dir, distance, wavelength, t) => {
      object.set(u => {
        const w = .052 * Math.sin(TAU * distance * u / (.05 * wavelength) - t * 4 * p.wavelength / wavelength);
        return [start[0] + dir[0] * u * distance - dir[1] * w, start[1] + dir[1] * u * distance + dir[0] * w, .02];
      });
    };
    meta(root, { angle: a, recoilDirection: d, energyInKeV: q.energyIn, energyOutKeV: q.energyOut, wavelengthRatio: q.lambdaOut / q.lambdaIn, detectorAxis: 'receiving acceptance cone centerline; annular coaxial head supports backscatter limit', transport: 'Chosen scattering geometry; no angular cross section or event probability sampled.' });
    return { update(_p, t) {
      const u = phase(t * .22), after = u >= .5;
      drawWave(incoming, [incidentStart, 1.5], [1, 0], -incidentStart - .1, q.lambdaIn, t);
      drawWave(outgoing, [0, 1.5], direction, len, q.lambdaOut, t);
      // Center the representative photon on the physical bore axis. A visual
      // depth offset would make its sphere clip the narrow coaxial opening.
      photonIn.visible = !after; photonIn.position.set(incidentStart * (1 - 2 * u), 1.5, 0);
      photonOut.visible = after; electron.visible = after && q.hasRecoil;
      const v = Math.max(0, (u - .5) * 2);
      photonOut.position.set(direction[0] * len * v, 1.5 + direction[1] * len * v, 0);
      electron.position.set(d[0] * 1.1 * v, 1.5 + d[1] * 1.1 * v, .07);
      target.userData.recoilEnergy = q.recoilEnergy;
    } };
  };

  adapters['hydrogen-spectrum'] = (root, m, p) => {
    requireNodes(root, ['orbital-volume', 'energy-scale', 'discharge-tube', 'spectrograph']);
    const q = state(m, p), yAt = E => .6 + (1 + E / Math.abs(q.levels[0].energy)) * 2.15;
    const ladder=new T.Group();ladder.name='hydrogen-energy-ladder';A.dynamic.add(ladder);q.levels.forEach(level => ladder.add(segment([.85, yAt(level.energy), -.28], [1.95, yAt(level.energy), .28], level.n === q.lower || level.n === q.upper ? 'amber' : 'blue', level.n === q.lower || level.n === q.upper ? .016 : .007)));
    const yu = yAt(q.energyUpper), yl = yAt(q.energyLower);
    ladder.add(arrow([1.38, yu, .34], [1.38, yl, .34], 'teal').object);
    // Spherically symmetric representative probability clouds. These are
    // occupancy symbols, not classical electron paths or resolved nlm states.
    const cloud = instances(160, .022, 'teal'), points = pointsInBall(160, .62);
    points.forEach((v, i) => cloud.set(i, [v[0] - .9, v[1] + 1.6, v[2]])); cloud.done();
    const photon = sphere(.012, material(A.spectrum(q.wavelength),{metalness:0,roughness:.8}));
    photon.name = 'hydrogen-emission-photon';
    const wave = curve(801, A.spectrum(q.wavelength), .5, .003);
    const emissionStart = new T.Vector3(-2.23, 1.4, 0), entrance = new T.Vector3(1.91, .8, .55);
    const opticalPath = entrance.clone().sub(emissionStart), pathLength = opticalPath.length();
    const transverse = new T.Vector3(-opticalPath.y, opticalPath.x, 0).normalize();
    const lines = Array.from({ length: 6 }, (_, i) => m.compute({ ...p, gap: i + 1 }).metrics[0].value);
    const lo = Math.min(...lines) * .9, hi = Math.max(...lines) * 1.1;
    const spectrograph=root.getObjectByName('spectrograph'),optics=spectrograph?.userData.metrologyOpticalPath;
    const localToWorld=p=>spectrograph.localToWorld(new T.Vector3(...p));
    const pixelY=nm=>-.077+.154*(nm-lo)/(hi-lo);
    const opticalPoints=optics?[new T.Vector3(...optics.sourceWorld),new T.Vector3(...optics.externalSteeringWorld),...optics.points.map(localToWorld)]:[emissionStart,entrance];
    if(optics)opticalPoints[opticalPoints.length-1]=localToWorld([.195,pixelY(q.wavelength),.18]);
    const lengths=opticalPoints.slice(1).map((p,i)=>p.distanceTo(opticalPoints[i])),totalOpticalLength=lengths.reduce((a,b)=>a+b,0);
    const along=distance=>{let s=clamp(distance,0,totalOpticalLength);for(let i=0;i<lengths.length;i++){if(s<=lengths[i]||i===lengths.length-1){const d=opticalPoints[i+1].clone().sub(opticalPoints[i]).normalize();return{point:opticalPoints[i].clone().addScaledVector(d,s),direction:d};}s-=lengths[i];}return{point:opticalPoints.at(-1).clone(),direction:new T.Vector3(1,0,0)};};
    lines.forEach((nm, i) => {
      if(optics){const a=localToWorld([.1948,pixelY(nm),.163]),b=localToWorld([.1948,pixelY(nm),.197]);segment(a.toArray(),b.toArray(),A.spectrum(nm),i+1===p.gap?.0022:.0012);return;}
      const x = 2.10 + (nm - lo) / (hi - lo) * .50;
      // The +Z receiving panel is separate from the -X entrance slit. Its
      // authored front surface is Z=.889; these narrow images sit just above it.
      segment([x, .55, .891], [x, 1.05, .891], A.spectrum(nm), i + 1 === p.gap ? .015 : .007);
    });
    meta(root, { photonWavelengthNm: q.wavelength, lower: q.lower, upper: q.upper, photonMarkerRadius:.012, opticalPath:optics?'Source -> external steering mirror -> axial entrance -> 45-degree folding mirror -> reflection grating -> CCD pixel. Reference geometric ray; Rydberg wavelength is exact, no grating efficiency/linewidth model.':'Legacy schematic direct optical path', opticalPathWorld:opticalPoints.map(p=>p.toArray()), cloud: 'Representative occupancy volume; no electron orbit or angular quantum state specified.', lineIntensities: 'Equal marker heights locate lines and do not predict intensities.' });
    return { update(_p, t) {
      const u = phase(t * .26); photon.position.copy(along(u*totalOpticalLength).point);
      wave.set(v => {
        const ray=along(v*totalOpticalLength),axis=Math.abs(ray.direction.y)<.9?new T.Vector3(0,1,0):new T.Vector3(0,0,1),normal=new T.Vector3().crossVectors(ray.direction,axis).normalize();
        if(optics)return ray.point.toArray();
        const displacement = .012 * Math.sin(TAU * v * totalOpticalLength / (.0008 * q.wavelength) - t * 4);
        return ray.point.addScaledVector(normal,displacement).toArray();
      });
      // No point follows the cloud boundary: only the emitted photon propagates.
    } };
  };

  adapters['matter-wave-uncertainty'] = (root, m, p) => {
    const q0 = metrics(m, p, 0), sigma0 = p.sigma, lambda = q0[0], tau = q0[4];
    const density = A.surface(200, 16, () => [0, .6, 0], { color: '#26715e', opacity: .42 });
    density.mesh.name='gaussian-probability-density';
    density.mesh.material.depthWrite = false;
    const initial = curve(301, 'amber', .60, .0035);
    const phaseBand = A.surface(2400,4,()=>[0,.49,0],{color:colors.teal,opacity:.74});phaseBand.mesh.name='complex-wave-phase-band';phaseBand.mesh.material.depthWrite=false;
    const densityProfiles = [-.45, 0, .45].map(z => ({ z, path: curve(301, '#205d50', .82, .0045) }));
    const densitySections = [-1, 0, 1].map(s => ({ s, path: curve(25, '#205d50', .44, .003) }));
    densityProfiles.forEach(({ path }) => { path.object.name = 'gaussian-probability-profile'; });
    densitySections.forEach(({ path }) => { path.object.name = 'gaussian-probability-transverse-section'; });
    const sigmaLeft = segment([0, .6, 0], [0, 1, 0], 'blue', .007), sigmaRight = segment([0, .6, 0], [0, 1, 0], 'blue', .007);
    meta(root, { frame: 'Comoving centroid; x is relative position. Surface depth is a display extrusion, not a second position variable.', initialSigmaNm: sigma0, wavelengthNm: lambda, probabilityContours: 'Three exact Gaussian profiles and x/σ=-1,0,1 sections.', complexBand: 'Hue=arg psi, half-width=0.48*sqrt(sigma0/sigma)*exp(-x²/(4sigma²)); height offset uses 0.16 Re psi in the same display coefficient. No helix/spring or per-case amplitude normalization.', timeUnits: 'fs' });
    return { update(_p, t) {
      const q = metrics(m, p, t), sigma = q[1], span = Math.max(5 * sigma0, 3 * sigma), scale = 2.5 / span;
      const densityHeight = x => 1.7 * sigma0 / sigma * Math.exp(-x * x / (2 * sigma * sigma));
      density.update((u, v) => { const x = (2 * u - 1) * span; return [x * scale, .6 + densityHeight(x), (v - .5) * .9]; });
      densityProfiles.forEach(({ z, path }) => path.set(u => { const x = (2 * u - 1) * span; return [x * scale, .6 + densityHeight(x), z]; }));
      densitySections.forEach(({ s, path }) => path.set(v => [s * sigma * scale, .6 + densityHeight(s * sigma), (v - .5) * .9]));
      initial.set(u => { const x = (2 * u - 1) * span; return [x * scale, .6 + 1.7 * Math.exp(-x * x / (2 * sigma0 * sigma0)), .48]; });
      const spread = t / tau, energyPhase = p.energy * C.e / C.hb * t * 1e-15;
      phaseBand.update((u,v) => {
        const x = (2 * u - 1) * span, amplitude = .48 * Math.sqrt(sigma0 / sigma) * Math.exp(-x * x / (4 * sigma * sigma));
        const angle = TAU * x / lambda + energyPhase + spread * x * x / (4 * sigma0 * sigma0 * (1 + spread * spread)) - .5 * Math.atan(spread);
        return [x * scale, .49 + .16*amplitude*Math.cos(angle), (2*v-1)*amplitude, phaseColor(angle)];
      });
      // Do not lengthen a physically subpixel wavelength. Fade only the
      // unresolved carrier; the probability envelope remains fully legible.
      const cycles = 2 * span / lambda + Math.abs(spread) * span * span / (2 * Math.PI * sigma0 * sigma0 * (1 + spread * spread));
      phaseBand.mesh.material.opacity = .74 * clamp((1100 - cycles) / 500, 0, 1);
      A.setRod(sigmaLeft, [-sigma * scale, .6, -.5], [-sigma * scale, .6 + densityHeight(sigma), -.5]);
      A.setRod(sigmaRight, [sigma * scale, .6, -.5], [sigma * scale, .6 + densityHeight(sigma), -.5]);
      root.userData.precisionAnnotations=[
       {text:'位置概率包络',position:[0,.6+densityHeight(0),0],inspectNode:'gaussian-probability-density'},
       {text:cycles>=1100?'载波相位（未解析）':'复波函数相位',position:[0,.49,0],inspectNode:'complex-wave-phase-band'},
       {text:'位置标准差 ±σ',position:[sigma*scale,.6+densityHeight(sigma),-.5],inspectPoint:[sigma*scale,1.1,-.5],inspectRadius:.55}
      ];
      root.userData.precisionPhysics.currentSigmaNm = sigma;
      root.userData.precisionPhysics.viewHalfWidthNm = span;
      root.userData.precisionPhysics.carrierResolved = cycles < 1100;
    } };
  };

  adapters['infinite-well'] = (root, m, p) => {
    requireNodes(root, ['wall-left', 'wall-right']);
    for(const name of ['wall-left','wall-right'])node(root,name).traverse(o=>{if(o.isMesh&&/Infinite[ _]potential[ _]boundary/i.test(o.name))for(const mat of [o.material].flat()){mat.color.set('#3e7397');mat.metalness=0;mat.roughness=.78;mat.transmission=0;mat.opacity=.18;mat.transparent=true;mat.depthWrite=false;}});
    const q = metrics(m, p), E = q[1], F = q[2], n = p.n, mix = p.mix;
    const surface = A.surface(240, 18, () => [0, .4, 0], { color: '#276e60', opacity: .46 });
    surface.mesh.name='well-probability-density';
    surface.mesh.material.depthWrite = false;
    const complexBand=A.surface(480,6,()=>[0,.63,0],{color:colors.teal,opacity:.70});complexBand.mesh.name='well-complex-phase-band';complexBand.mesh.material.depthWrite=false;
    const reference = curve(241, 'blue', .48, .0035);
    const densityProfiles = [-.4, 0, .4].map(z => ({ z, path: curve(481, '#205d50', .82, .0045) }));
    const densitySections = [0,.25,.5,.75,1].map(u => ({ u, path: curve(25, '#205d50', u === 0 || u === 1 ? .8 : .44, .003) }));
    densityProfiles.forEach(({ path }) => { path.object.name = 'well-probability-profile'; });
    densitySections.forEach(({ path }) => { path.object.name = 'well-probability-transverse-section'; });
    reference.set(u => [-2.5 + 5 * u, .4 + .65 * 2 * Math.sin(n * Math.PI * u) ** 2, -.5]);
    // A fixed common coefficient maps L |psi|² to display height, preserving
    // nodes, normalization under the shared x/L coordinate and mix amplitudes.
    meta(root, { widthNm: p.width, densityHeightScale: .65 * p.width, probabilityIntegral: 1, complexWave: 'Phase hue, half-width .30|sqrt(L)psi| and height .63+.08 Re(sqrt(L)psi); probability height .65 L|psi|². Fixed coefficients; no classical particle path.', probabilityContours: 'Three longitudinal profiles and five transverse sections, exact zero boundaries at both walls.', timeUnits: 'fs' });
    return { update(_p, t) {
      const theta = E * C.e / C.hb * t * 1e-15, phi = F * C.e / C.hb * t * 1e-15;
      const at = u => {
        if (u === 0 || u === 1) return [0, 0, 0];
        const a = Math.sqrt(2 * (1 - mix)) * Math.sin(n * Math.PI * u), b = Math.sqrt(2 * mix) * Math.sin((n + 1) * Math.PI * u);
        const re = a * Math.cos(theta) + b * Math.cos(phi), im = -a * Math.sin(theta) - b * Math.sin(phi);
        return [re, im, re * re + im * im];
      };
      surface.update((u, v) => [-2.5 + 5 * u, .4 + .65 * at(u)[2], (v - .5) * .8]);
      densityProfiles.forEach(({ z, path }) => path.set(u => [-2.5 + 5 * u, .4 + .65 * at(u)[2], z]));
      densitySections.forEach(({ u, path }) => path.set(v => [-2.5 + 5 * u, .4 + .65 * at(u)[2], (v - .5) * .8]));
      complexBand.update((u,v) => { const [re,im,probability]=at(u);return[-2.5+5*u,.63+.08*re,(2*v-1)*.30*Math.sqrt(probability),phaseColor(Math.atan2(im,re))]; });
      root.userData.precisionAnnotations=[
       {text:'阱内概率密度',position:[-1,.4+.65*at(.3)[2],.4],inspectNode:'well-probability-density'},
       {text:'硬壁边界',position:[-2.5,1.2,0],inspectNode:'wall-left'},
       {text:'叠加态复相位',position:[.8,.63,0],inspectNode:'well-complex-phase-band'}
      ];
    } };
  };

  adapters['quantum-tunneling'] = (root, m, p) => {
    const barrier = node(root, 'barrier'), q = metrics(m, p), transmission = q[0];
    const visualWidth = .4 + 1.6 * (p.width - .05) / 1.95, sx = visualWidth / p.width;
    const hScale = 2.3 / Math.max(p.height, p.energy), height = p.height * hScale;
    barrier.scale.x *= visualWidth; barrier.scale.y *= height;
    barrier.position.y = .4 + height / 2;
    // A potential region is a mathematical volume; restrained amber boundaries
    // keep its width and height visible against the light exhibit background.
    barrier.traverse(o => {
      if (!o.isMesh) return;
      for (const mat of [o.material].flat()) {
        if (/Rectangular[ _]potential[ _]volume/i.test(o.name)) {
          mat.color.set('#b89955'); mat.transmission = 0; mat.opacity = .12;
          mat.transparent = true; mat.depthWrite = false; mat.roughness = .3;
        } else if (/Potential[ _]boundary[ _]edge/i.test(o.name)) {
          mat.color.set('#8b6d36'); mat.metalness = 0; mat.roughness = .8;
        }
      }
    });
    const boundaryMat = material('#91652f', { metalness: 0, roughness: .8, opacity:.8 });
    for (const y of [.4, .4 + height]) {
      for (const z of [-.78, .78]) A.rod([-visualWidth / 2, y, z], [visualWidth / 2, y, z], .004, boundaryMat);
      for (const x of [-visualWidth / 2, visualWidth / 2]) A.rod([x, y, -.78], [x, y, .78], .004, boundaryMat);
    }
    const k = Math.sqrt(2 * C.me * p.energy * C.e) / C.hb * 1e-9;
    const above = p.energy > p.height, equal = Math.abs(p.energy - p.height) < 1e-9;
    const kappa = Math.sqrt(2 * C.me * Math.abs(p.energy - p.height) * C.e) / C.hb * 1e-9;
    const trig = d => equal ? [1, d, 0] : above ? [Math.cos(kappa * d), Math.sin(kappa * d) / kappa, -kappa * Math.sin(kappa * d)] : [Math.cosh(kappa * d), Math.sinh(kappa * d) / kappa, kappa * Math.sinh(kappa * d)];
    const [f0, s0, d0] = trig(-p.width);
    // Right boundary psi=1, psi'=ik. Decompose the propagated left boundary
    // into exp(+ikx) and exp(-ikx), then normalize incident amplitude to one.
    const ar = f0, ai = .5 * (k * s0 - d0 / k), den = ar * ar + ai * ai;
    const inv = [ar / den, -ai / den];
    const br = 0, bi = .5 * (k * s0 + d0 / k);
    const reflected = [(br * ar + bi * ai) / den, (bi * ar - br * ai) / den];
    const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    const rotate = (z, a) => cMul(z, [Math.cos(a), Math.sin(a)]);
    const left = -visualWidth / 2, right = visualWidth / 2, base = 1.2, domain = 2.7;
    const leftField=A.surface(400,8,()=>[0,.42,0],{color:colors.teal,opacity:.64}),internalField=A.surface(400,8,()=>[0,.42,0],{color:colors.amber,opacity:.64}),rightField=A.surface(400,8,()=>[0,.42,0],{color:colors.pink,opacity:.64});
    [leftField,internalField,rightField].forEach((field,i)=>{field.mesh.name=['total-incident-side-complex-field','barrier-complex-wave','transmitted-complex-wave'][i];field.mesh.material.depthWrite=false;});
    segment([-2.6, .4 + p.energy * hScale, .55], [2.6, .4 + p.energy * hScale, .55], 'amber', .005);
    meta(root, { transmission, reflection: 1 - transmission, internal: 'Exact stationary boundary matching, including growing/decaying components below barrier and the linear barrier-top limit.', complexField: 'Continuous total psi: height=.42+.55|psi|², hue=arg psi, shared display extrusion; left field is incident+reflected superposition. No amplitude equalization.', exactTransmittedAmplitude:Math.hypot(...inv), worldUnitsPerNm: sx, time: 'Schematic common phase, not a traversal time.' });
    return { update(_p, t) {
      const clock = -t * 3;
      const point=(x,amplitude,v)=>[x,.42+.55*(amplitude[0]**2+amplitude[1]**2),(v-.5)*.90,phaseColor(Math.atan2(amplitude[1],amplitude[0]))];
      const leftAmplitude=x=>{const a=rotate([1,0],k*(x-left)/sx+clock),b=rotate(reflected,-k*(x-left)/sx+clock);return[a[0]+b[0],a[1]+b[1]];};
      const barrierAmplitude=u=>{const [f,s]=trig((u-1)*p.width);return rotate(cMul(inv,[f,k*s]),clock);};
      leftField.update((u,v)=>{const x=-domain+(left+domain)*u;return point(x,leftAmplitude(x),v);});
      internalField.update((u,v)=>point(left+visualWidth*u,barrierAmplitude(u),v));
      rightField.update((u,v)=>{const x=right+(domain-right)*u;return point(x,rotate(inv,k*(x-right)/sx+clock),v);});
      const a=leftAmplitude(left),b=barrierAmplitude(0),c=barrierAmplitude(1),d=rotate(inv,clock);
      root.userData.precisionAnnotations=[
       {text:'入射与反射复振幅',position:[(-domain+left)/2,.42+.55*leftAmplitude((left-domain)/2).reduce((a,b)=>a+b*b,0),0],inspectNode:'total-incident-side-complex-field'},
       {text:'有限高势垒',position:[0,.4+height*.6,.78],inspectNode:'barrier'},
       {text:'透射复振幅',position:[(right+domain)/2,.42+.55*transmission,0],inspectNode:'transmitted-complex-wave'}
      ];
      root.userData.precisionPhysics.boundaryAmplitudeResidual=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]));
    } };
  };

  adapters['radioactive-decay'] = (root, m, p) => {
    requireNodes(root, ['parent-cloud', 'daughter-cloud', 'stable-cloud']);
    const total = 90, clouds = ['#315e9f', '#b8524c', '#29785e'].map(c => instances(total, .022, c));
    const positions = pointsInBall(total,.59);
    for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++)if(Math.hypot(...positions[i].map((x,k)=>x-positions[j][k]))<.044)throw Error('Representative statistical points overlap');
    const centers = [-2, 0, 2];
    clouds.forEach((cloud,i)=>{cloud.object.name=['decay-parent-population','decay-daughter-population','decay-stable-population'][i]});
    root.userData.precisionAnnotations=centers.map((x,i)=>({text:['母核群体','子核群体','稳定产物'][i],position:[x,1.8,0],inspectNode:clouds[i].object.name,inspectPoint:[x,1.5,0],inspectRadius:.75,inspectRegion:true}));
    const pulses = [sphere(.014, material('amber',{metalness:0,roughness:.8})), sphere(.014, material('amber',{metalness:0,roughness:.8}))];
    segment([-1.25, 1.5, .06], [-.75, 1.5, .06], 'blue', .006);
    segment([.75, 1.5, .06], [1.25, 1.5, .06], 'green', .006);
    meta(root, { representativeNuclei: total, representativeGlyphsPerNucleus:1, population: 'Largest-remainder representative allocation of deterministic Bateman expectations; exactly one nonmetal point per representative nucleus, no sampled decay histories.', glyphPacking: 'Fixed representative centers in radius .59; marker radius .022; exact all-pair clearance checked. This is a statistical population, not a nuclear spatial-distribution model.', timeUnits: 'absolute seconds' });
    return { update(_p, t) {
      const q = state(m, p, t), fractions = [q.parentFraction, q.daughterFraction, q.stableFraction];
      const exact = fractions.map(x => x * total), counts = exact.map(Math.floor);
      const order = [0, 1, 2].sort((a, b) => (exact[b] - counts[b]) - (exact[a] - counts[a]));
      for (let i = 0, left = total - counts.reduce((a, b) => a + b, 0); i < left; i++) counts[order[i]]++;
      clouds.forEach((cloud, j) => {
        cloud.object.count = counts[j];
        for (let i = 0; i < counts[j]; i++) {
          const v = positions[i];
          cloud.set(i,[centers[j]+v[0],1.5+v[1],v[2]]);
        }
        cloud.done();
      });
      [q.parentFraction / p.parentHalf, q.daughterFraction / p.daughterHalf].forEach((rate, i) => {
        const u = phase(Math.max(0, t) * .65 + i * .35); pulses[i].visible = t > 0 && rate > 1e-6;
        pulses[i].position.set(-1.25 + i * 2 + .5 * u, 1.5, .06);
        pulses[i].scale.setScalar(clamp(Math.sqrt(rate * Math.max(p.parentHalf, p.daughterHalf)), .2, 1));
      });
      Object.assign(root.userData.precisionPhysics, { parent: q.parent, daughter: q.daughter, stable: q.stable, time: q.time, representativeCounts: counts });
    } };
  };

  adapters['nuclear-binding'] = (root, m, p) => {
    node(root, 'nucleus-cluster');
    const q = state(m, p), radius = .035, packingRadius=.09, spacing = packingRadius * Math.SQRT2 * 1.04, candidates = [];
    // FCC nearest-neighbour distance is 2r*1.04, so no nucleons overlap.
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) for (let k = -7; k <= 7; k++) {
      if ((i + j + k) % 2 === 0) candidates.push([i * spacing, j * spacing, k * spacing]);
    }
    candidates.sort((a, b) => a.reduce((s, x) => s + x * x, 0) - b.reduce((s, x) => s + x * x, 0));
    const packed = candidates.slice(0, q.A), mean = [0, 1, 2].map(k => packed.reduce((s, x) => s + x[k], 0) / q.A);
    const densityPoints=packed.map(v=>v.map((x,k)=>x-mean[k]));
    const envelope=compositionEnvelope(densityPoints,`${q.Z}:${q.N}`),density=A.mesh(envelope.shell,material('#218f78',{metalness:0,roughness:.78,opacity:.46,emissive:'#082c24',emissiveIntensity:.10}));density.name='Gaussian-composition-isodensity';density.position.set(-.9,1.6,0);density.material.depthWrite=false;density.geometry.userData.compositionDensity=envelope.metadata;
    const cut=A.mesh(envelope.caps,material('#ffffff',{metalness:0,roughness:.86,opacity:.84,vertexColors:true}));cut.name='Gaussian-composition-cut-faces';cut.position.copy(density.position);cut.material.depthWrite=false;
    const contourMat=material('#096e5b',{metalness:0,roughness:.72,opacity:.96});for(const points of envelope.contours){const line=A.tube(points,.0042,contourMat);line.name='Gaussian-composition-section-contour';line.position.copy(density.position);}
    const proton = instances(q.Z * 2, radius, 'pink',{opacity:.72}), neutron = instances(q.N * 2, radius, 'blue',{opacity:.72});
    let zi = 0, ni = 0;
    packed.forEach((v, i) => { const c = i < q.Z ? proton : neutron, index = i < q.Z ? zi++ : ni++; c.set(index, [v[0] - mean[0] - .9, v[1] - mean[1] + 1.6, v[2] - mean[2]]); });
    // The separated tray uses exactly the same Z and N, at a smaller common
    // display radius, with non-overlapping lattice sites in three dimensions.
    zi = q.Z; ni = q.N;
    for (let i = 0; i < q.A; i++) {
      const x = 1 + (i % 8) * .145, z = -.58 + (Math.floor(i / 8) % 8) * .145, y = .58 + Math.floor(i / 64) * .145;
      const c = i < q.Z ? proton : neutron, index = i < q.Z ? zi++ : ni++;
      c.set(index, [x, y, z], .6);
    }
    proton.done(); neutron.done();
    const energy=A.surface(48,4,(u,v)=>[.04+.79*u,1.70+.12*Math.sin(Math.PI*u),.2+(v-.5)*.28*Math.abs(q.binding)/2200],{color:q.bound?colors.amber:colors.blue,opacity:.42});energy.mesh.name='binding-energy-transfer-ribbon';energy.mesh.material.depthWrite=false;
    if (q.bound) arrow([.04, 1.7, .2], [.83, 1.7, .2], 'amber', .009);
    else arrow([.83, 1.7, .2], [.04, 1.7, .2], 'blue', .009);
    envelope.shell.computeBoundingBox();root.userData.precisionAnnotations=[{text:'核子组成与密度示意',position:[-.9,1.6+envelope.shell.boundingBox.max.y*.7,0],inspectNode:'Gaussian-composition-isodensity'},{text:'同数目的分离核子',position:[1.5,.8,0],inspectPoint:[1.5,.8,0],inspectRadius:.85},{text:q.bound?'结合能释放':'液滴近似不支持束缚',position:[.435,1.7,.2],inspectNode:'binding-energy-transfer-ribbon'}];
    meta(root, { Z: q.Z, N: q.N, bound: q.bound, bindingMeV: q.binding, massDefectU: q.massDefect, packing: 'Unchanged FCC sites (packing radius .09); marker radius .035; exact Z/N counts on each side. Composition illustration, not a solved many-body wavefunction.', compositionEnvelope:envelope.metadata, envelopeGeneration:'64³ separable Gaussian accumulation cached per Z/N; actual quarter section/cut faces/contours; no per-frame voxel rebuild', energyRibbon: 'Width proportional to |binding energy| with fixed coefficient .28/2200; negative binding requires energy input.' });
    return { update() {} };
  };

  adapters['particle-conservation'] = (root, m, p) => {
    node(root, 'detector-barrel');
    const q = state(m, p), center = [0, 1.55, 0];
    const incoming = [sphere(.035, material('blue',{metalness:0,roughness:.8})), sphere(.035, material('pink',{metalness:0,roughness:.8}))];
    const outgoing = [sphere(.04, material('teal',{metalness:0,roughness:.8})), sphere(.04, material('amber',{metalness:0,roughness:.8}))];
    incoming.forEach(o => { o.name = 'collider-incident-particle'; });
    outgoing.forEach(o => { o.name = 'collider-final-particle'; });
    const tracks = [], d = [.42, .8, .4270831300812524];
    for (const sign of [-1, 1]) segment([sign * 2.8, 1.55, 0], [0, 1.55, 0], sign < 0 ? 'blue' : 'pink', .007);
    // A constant schematic axial magnetic field gives curvature proportional
    // to charge / momentum; photon candidates remain straight. Stop at the
    // first barrel exit, rather than drawing tracks through the detector.
    if (q.allowed && q.pc > 1e-10) for (let particle = 0; particle < 2; particle++) {
      const sign = particle === 0 ? 1 : -1, charge = particle === 0 ? -1 : 1;
      const curvature = p.reaction === 'photon' ? 0 : charge * 250 / q.pc;
      const at = s => {
        let y, z;
        if (Math.abs(curvature) < 1e-10) { y = sign * d[1] * s; z = sign * d[2] * s; }
        else { const a = curvature * s; y = sign * (d[1] * Math.sin(a) + d[2] * (1 - Math.cos(a))) / curvature; z = sign * (d[2] * Math.sin(a) - d[1] * (1 - Math.cos(a))) / curvature; }
        return [sign * d[0] * s, center[1] + y, z];
      };
      let length = 0;
      for (let s = .012; s <= 5; s += .012) { const v = at(s); if (Math.abs(v[0]) > .9 || Math.hypot(v[1] - center[1], v[2]) > 1.12) break; length = s; }
      const path = curve(301, particle ? 'amber' : 'teal', .8); path.object.name = 'collider-event-track'; path.set(u => at(u * length)); tracks.push({ path, at, length });
    }
    meta(root, { allowed: q.allowed, aboveThreshold: q.aboveThreshold, conserved: q.conserved, momentumMeVPerC: q.pc, magneticField: 'Schematic constant B along X; charged track curvature is inversely proportional to pc.', event: q.allowed ? 'Necessary screening passed; no cross section calculated.' : 'No final-state particles created.' });
    return { update(_p, t) {
      const u = phase(t * .22), after = u > .42, v = clamp((u - .42) / .58, 0, 1);
      incoming.forEach((o, i) => { o.visible = !after; o.position.set((i ? 1 : -1) * 2.8 * (1 - Math.min(1, u / .42)), 1.55, 0); });
      outgoing.forEach((o, i) => {
        o.visible = after && q.allowed;
        const track = tracks[i]; o.position.set(...(track ? track.at(v * track.length) : center));
      });
      tracks.forEach(track => {
        track.path.object.visible = after;
        const geometry = track.path.object.geometry;
        // A tube segment consists of eight quads (48 index entries).
        geometry.setDrawRange(0, Math.floor(v * 300) * (geometry.index.count / 300));
      });
    } };
  };
  return adapters;
}

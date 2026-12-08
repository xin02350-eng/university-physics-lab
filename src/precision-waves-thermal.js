/* Physics-to-transform adapters for the authored precision assets.
 * Input t is physical/model time: the caller has already applied timeScale.
 * All lengths below are display coordinates. Numerical data stays in the models.
 * Added geometry represents springs, rays, fields, waves or representative molecules.
 */
export function createWaveThermalAnimations(A) {
  const { T, dynamic, TAU = 2 * Math.PI } = A;
  const C = { green: '#426e59', teal: '#438486', amber: '#b58a3e', blue: '#527ba1', red: '#af7055', ...A.palette };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mod = (x, y = 1) => ((x % y) + y) % y;
  const state = (m, p, t) => {
    const f = globalThis.window?.PhysicsViewData?.[m.id];
    if (!f) throw Error(`Missing PhysicsViewData adapter: ${m.id}`);
    return f(p, t, m);
  };
  const joint = (root, name) => {
    const o = root.getObjectByName(name);
    if (!o) throw Error(`Precision asset ${root.name || ''} is missing joint: ${name}`);
    return o;
  };
  const optional = (root, name) => root.getObjectByName(name);
  const metric = (m, p, t, i) => m.compute(p, t).metrics[i].value;
  const metadata = (root, key, fallback) => { let value = root.userData[key]; if (value === undefined) root.traverse(o => { if (value === undefined && o.userData[key] !== undefined) value = o.userData[key]; }); return value ?? fallback; };
  const point = (o, p) => o.position.set(...p);
  function material(color, opacity = 1) {
    return A.material(color, { roughness: .4, metalness: .12, opacity });
  }
  // Fixed-size, reusable world-space buffers. No canvas or graph textures.
  function curve(n, color = C.teal, opacity = 1, physicalRadius = n === 2 ? .005 : .01, tubeSides = 16, capEnds = false) {
    const points = Array.from({ length: n }, (_, i) => [i * .0001, 0, 0]);
    const o = A.tube(points, physicalRadius, material(color, opacity), dynamic, tubeSides);
    o.frustumCulled = false;
    if (capEnds) {
      // Keep a complete closed solid boundary for contact classification.
      // Separate coincident cap faces below supply flat visual normals.
      const indices = Array.from(o.geometry.index.array), last = (n - 1) * tubeSides;
      for (let j = 1; j < tubeSides - 1; j++) indices.push(0,j+1,j,last,last+j,last+j+1);
      o.geometry.setIndex(indices); o.userData.closedPhysicalWire = true;
    }
    const caps = capEnds ? [0,1].map(i => { const cap = A.mesh(new T.CircleGeometry(physicalRadius, tubeSides), o.material, o); cap.name = 'physical-wire-flat-end-cap'; cap.userData.physicalWireCap = true; return cap; }) : [];
    const capAxis = new T.Vector3(0,0,1), capDirection = new T.Vector3();
    return { mesh: o, update(fn, count = n) {
      count = Math.max(2, Math.min(n, count));
      for (let i = 0; i < count; i++) {
        const q = fn(i / (count - 1), i);
        points[i][0] = q[0]; points[i][1] = q[1]; points[i][2] = q[2];
      }
      for (let i = count; i < n; i++) for (let j = 0; j < 3; j++) points[i][j] = points[count - 1][j];
      A.setTube(o, points);
      caps.forEach((cap, i) => {
        const end = i ? count - 1 : 0, inside = i ? count - 2 : 1;
        cap.position.set(...points[end]); capDirection.set(...points[end]).sub(new T.Vector3(...points[inside])).normalize();
        cap.quaternion.setFromUnitVectors(capAxis, capDirection);
      });
      o.geometry.setDrawRange(0, (count - 1) * (o.userData.tubeSides || 8) * 6);
    } };
  }
  function spring(color = '#839793', realistic = false, terminalMode = null) {
    const c = curve(650, color, 1, realistic ? .008 : .014, 24, !!terminalMode);
    c.mesh.name = 'physical-spring';
    c.mesh.userData.physicalTurns = 13; c.mesh.userData.pathSamples = 650;
    c.mesh.material.metalness = .9; c.mesh.material.roughness = .23;
    if (realistic) { c.mesh.castShadow = c.mesh.receiveShadow = true; c.mesh.userData.noAO = false; }
    const blend = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    // A straight terminal is exactly one closed 24-sided cylinder. Additional
    // collinear rings do not add shape, and needlessly rebuild large buffers.
    const endA = terminalMode ? curve(terminalMode === 'horizontal' ? 2 : 320, color, 1, realistic ? .008 : .014, 24, true) : null;
    const endB = terminalMode ? curve(terminalMode === 'horizontal' ? 2 : 160, color, 1, realistic ? .008 : .014, 24, true) : null;
    for (const [end, name] of [[endA, 'spring-terminal-a'], [endB, 'spring-terminal-b']]) if (end) {
      end.mesh.name = name; end.mesh.material.metalness = .9; end.mesh.material.roughness = .23;
      end.mesh.castShadow = end.mesh.receiveShadow = true; end.mesh.userData.noAO = false;
      end.mesh.userData.physicalSpringTerminal = terminalMode;
    }
    const upperHook = [];
    const add = (y, z) => upperHook.push([0, y, z]);
    const arc = (cy, cz, r, lo, hi) => { for (let i = 1; i <= 24; i++) { const a = lo + (hi - lo) * i / 24; add(cy + r * Math.cos(a), cz + r * Math.sin(a)); } };
    if (terminalMode === 'energy') {
      // Surround the fixed eye's LOWER .042..075 by ±.050 section.
      // Its upper section has only .010 clearance below the overhead beam.
      add(-.115, 0); add(-.099, 0);
      arc(-.099, -.015, .015, Math.PI / 2, 0);
      add(-.084, -.050); arc(-.075, -.050, .009, Math.PI, 1.5 * Math.PI);
      add(-.042, -.059); arc(-.042, -.050, .009, -Math.PI / 2, 0);
      add(-.033, -.020); add(-.034, 0); add(-.033, .050);
      arc(-.042, .050, .009, 0, Math.PI / 2); add(-.060, .059);
    }
    const upperLengths = [0];
    for (let i = 1; i < upperHook.length; i++) upperLengths.push(upperLengths[i - 1] + Math.hypot(upperHook[i][1] - upperHook[i - 1][1], upperHook[i][2] - upperHook[i - 1][2]));
    const upperLength = upperLengths.at(-1);
    return (a, b, radius = .095) => {
      // Attachment reference datums remain exactly the original wind(a,b).
      // The helix and terminal bends are separate physical portions of one wire.
      c.mesh.userData.attachmentDatumA = [...a]; c.mesh.userData.attachmentDatumB = [...b];
      const bodyA = [...a], bodyB = [...b];
      if (terminalMode === 'horizontal') { bodyA[0] += .025; bodyB[0] -= .09; }
      if (terminalMode === 'energy') { bodyA[1] -= .115; bodyB[1] += .065; }
      const axis = new T.Vector3(...bodyB).sub(new T.Vector3(...bodyA)), len = axis.length();
      axis.normalize();
      const u = new T.Vector3(0, 0, 1).cross(axis).normalize(), v = axis.clone().cross(u);
      c.update(q => {
        const e = blend(q / .05) * blend((1 - q) / .05), phi = q * TAU * 13;
        return bodyA.map((x, i) => x + axis.getComponent(i) * len * q + e * radius * (u.getComponent(i) * Math.cos(phi) + v.getComponent(i) * Math.sin(phi)));
      });
      if (terminalMode === 'horizontal') {
        endA.update(q => [a[0] - .02 + .045 * q, a[1], a[2]]);
        endB.update(q => [bodyB[0] + .09 * q, b[1], b[2]]);
      } else if (terminalMode === 'energy') {
        let segment = 1;
        endA.update(q => {
          const distance = q * upperLength;
          while (segment < upperHook.length - 1 && upperLengths[segment] < distance) segment++;
          const lo = upperHook[segment - 1], hi = upperHook[segment], s = (distance - upperLengths[segment - 1]) / (upperLengths[segment] - upperLengths[segment - 1]);
          return [a[0], a[1] + lo[1] + (hi[1] - lo[1]) * s, a[2] + lo[2] + (hi[2] - lo[2]) * s];
        });
        // The moving datum is the upper eye-wire section centre (.28+.055).
        // Hook inner radius .0122 clears its .012 round stock by .0002.
        endB.update(q => {
          if (q < .2) return [b[0], b[1] + .065 + (.0202 - .065) * q / .2, b[2]];
          const theta = 1.65 * Math.PI * (q - .2) / .8;
          return [b[0], b[1] + .0202 * Math.cos(theta), b[2] + .0202 * Math.sin(theta)];
        });
      }
    };
  }
  function arrow(color = C.amber, r = .016) {
    const mat = material(color), stem = A.rod([0, 0, 0], [0, .01, 0], r, mat), tip = A.mesh(new T.ConeGeometry(r * 3, r * 7, 12), mat);
    stem.layers.set(1); tip.layers.set(1);
    const y = new T.Vector3(0, 1, 0);
    const update = (a, b, visible = true) => {
      const d = new T.Vector3(...b).sub(new T.Vector3(...a)), length = d.length();
      stem.visible = tip.visible = visible && length > .002;
      if (!stem.visible) return;
      const n = d.normalize(), h = Math.min(r * 7, length * .35), end = new T.Vector3(...b).addScaledVector(n, -h * .5);
      A.setRod(stem, a, end.toArray());
      tip.position.copy(end); tip.quaternion.setFromUnitVectors(y, n); tip.scale.y = h / (r * 7);
    };update.parts=[stem,tip];return update;
  }
  function ball(r, color) { return A.sphere(r, material(color)); }
  function recolor(node, color) {
    const temperatureBodies = ['Thermal_reservoir', 'Calorimeter_body', 'Thermal_conduction_bridge', 'Thermal_contact_shoe'];
    node.traverse(o => {
      if (!o.isMesh || !o.material) return;
      // Temperature is encoded on the authored body, leaving its service panels,
      // fasteners, glass and insulating supports in their original materials.
      const name = o.name.replaceAll(' ', '_');
      if (!(o === node && name === 'hotplate') && !temperatureBodies.some(prefix => name.startsWith(prefix))) return;
      if (!o.userData.precisionMaterial) {
        o.material = Array.isArray(o.material) ? o.material.map(v => v.clone()) : o.material.clone();
        o.userData.precisionMaterial = true;
      }
      for (const m of [].concat(o.material)) if (m.color) m.color.copy(color);
    });
  }
  const temperatureColor = t => new T.Color(C.blue).lerp(new T.Color(C.red), clamp((t - 100) / 900));
  function attachLink(o, a, b) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a));
    o.position.set(...a).addScaledVector(d, .5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    o.scale.y = Math.max(.001, d.length());
    const shank = optional(o, 'Articulated_drive_link');
    if (shank?.userData.metrologyEndClearance) shank.scale.y = Math.max(.001, 1 - 2 * shank.userData.metrologyEndClearance / o.scale.y);
    for (const name of ['link-end-a', 'link-end-b']) {
      const end = optional(o, name);
      if (end) end.scale.y = 1 / o.scale.y;
    }
  }
  function damped(p, t) {
    // Exact source dampedState, including the repeated-root limit.
    const w0 = Math.sqrt(p.k / p.m), beta = p.b / (2 * p.m), d = beta * beta - w0 * w0;
    if (Math.abs(d) < 1e-10) return p.A * (1 + beta * t) * Math.exp(-beta * t);
    if (d < 0) { const wd = Math.sqrt(-d); return p.A * Math.exp(-beta * t) * (Math.cos(wd * t) + beta / wd * Math.sin(wd * t)); }
    const s = Math.sqrt(d), a = -beta + s, b = -beta - s;
    return p.A * (-b * Math.exp(a * t) + a * Math.exp(b * t)) / (a - b);
  }
  function horizontal(root, m, p) {
    const realistic = metadata(root, 'realisticVersion', 0) >= 13;
    const cart = joint(root, 'cart'), wind = spring(undefined, realistic, metadata(root, 'instrumentVersion', 0) >= 17 ? 'horizontal' : null), cue = arrow();
    cart.position.y = .555; // wheel center .535 minus R=.13 meets rail top .405
    const damper = m.id === 'damped-oscillator' ? joint(root, 'damper-piston') : null;
    const wheel = m.id === 'forced-resonance' ? joint(root, 'drive-wheel') : null;
    const link = wheel ? joint(root, 'drive-arm') : null;
    const anchor = joint(root, 'spring-left'), anchorX = anchor.position.x;
    anchor.position.y = .895;
    let pistonRod = null;
    if (damper) {
      damper.traverse(o => { if (o.isMesh) o.visible = false; });
      const steel = material('#91a09d'); if (realistic) { steel.metalness = .9; steel.roughness = .25; }
      pistonRod = A.rod([-1.78, .655, -.75], [-.43, .655, -.75], .025, steel);
      if (realistic) { pistonRod.castShadow = pistonRod.receiveShadow = true; pistonRod.userData.noAO = false; }
    }
    const wheelZ = wheel?.rotation.z || 0, damperX = damper?.position.x || 0;
    const pinion = wheel ? optional(root, 'metrology-driven-pinion') : null;
    const response = wheel ? m.compute(p, 0).metrics : null;
    const amplitudeScale = metadata(root, 'realisticCartAmplitudeScale', damper ? 2.4 : 3);
    return { update(p, t) {
      const w = Math.sqrt(p.k / p.m), phase = (wheel ? p.ratio : 1) * w * t;
      let x, drive = 0;
      if (wheel) {
        // Monotone bounded displacement mapping, fixed across frequency scans.
        // It retains resonance amplitude variation, including very large source A.
        x = 1.45 * Math.tanh(response[0].value / .5) * Math.cos(phase - response[1].value);
        drive = .12 * Math.cos(phase); wheel.rotation.z = wheelZ + phase;
        if (pinion) pinion.rotation.z = (pinion.userData.metrologyGearRatio || -1.75) * phase;
        attachLink(link, [-2.5 + drive, 1.5 + .12 * Math.sin(phase), .09], [-2.6 + drive, .895, .09]);
      } else x = damper ? amplitudeScale * damped(p, t) : amplitudeScale * metric(m, p, t, 2);
      cart.position.x = x;
      cart.traverse(o => {
        if (!o.name.startsWith('wheel-')) return;
        const radius = o.userData.realisticRollingRadius;
        o.rotation.z = -x / (Number.isFinite(radius) && radius > 0 ? radius : .13);
      });
      anchor.position.x = anchorX + drive;
      if (damper) { damper.position.x = damperX; A.setRod(pistonRod, [-1.78, .655, -.75], [x - .43, .655, -.75]); }
      wind([-2.54 + drive, .895, 0], [x - .495, .895, 0]);
      const value = wheel ? Math.cos(phase) : damper ? -x : p.view === 'v' ? -Math.sin(w * t + p.phi) : p.view === 'a' ? -Math.cos(w * t + p.phi) : Math.cos(w * t + p.phi);
      cue([x, 1.12, .2], [x + .55 * value, 1.12, .2]);
    } };
  }
  function energy(root, m, p) {
    const mass = joint(root, 'suspended-mass'), wind = spring(undefined, metadata(root, 'realisticVersion', 0) >= 13, metadata(root, 'instrumentVersion', 0) >= 17 ? 'energy' : null);
    const ribbons = [C.amber, C.blue].map(color => A.surface(48, 3, () => [0, 0, 0], { color, opacity: .66 }));
    const energyGroup=new T.Group();energyGroup.name='oscillator-energy-ribbons';dynamic.add(energyGroup);ribbons.forEach(o=>energyGroup.add(o.mesh));
    return { update(p, t) {
      const q = m.compute(p, t).metrics, phase = Math.sqrt(p.k / p.m) * t;
      mass.position.y = 1.45 + 1.1 * p.A * Math.cos(phase);
      wind([0, 3, 0], [0, mass.position.y + .335, 0], .12);
      ribbons.forEach((s, i) => {
        const f = clamp(q[i + 1].value / Math.max(q[0].value, 1e-12));
        s.update((u, v) => { const a = -.75 + u * 1.5 * f; return [1.65 + .72 * Math.cos(a), 1.45 + .72 * Math.sin(a), (i ? -.5 : .5) + (v - .5) * .12]; });
        s.mesh.visible = f > .0001;
      });
    } };
  }
  function beat(root, m, p) {
    const a = joint(root, 'oscillator-a'), b = joint(root, 'oscillator-b'), ma = joint(root, 'mirror-a'), mb = joint(root, 'mirror-b');
    const pa = a.position.clone(), pb = b.position.clone(), trace = curve(420, C.teal), tip = ball(.055, C.amber);
    trace.mesh.layers.set(1);trace.mesh.name='beat-composition-trace'; tip.layers.set(1);
    root.userData.precisionAnnotations||=[{},{},{}];root.userData.precisionAnnotations[1]={text:p.mode==='lissajous'?'正交振动合成':'同向振动合成与拍',inspectNode:'beat-composition-trace'};
    const duration = 4 / Math.min(p.f1, p.f2), beatSpan = 3 / Math.min(p.f1, p.f2);
    const flexures = [];
    root.traverse(o => {
      const data = o.userData;
      if (!o.isMesh || !Array.isArray(data.metrologyFlexureAnchor)) return;
      o.geometry = o.geometry.clone();
      // Dynamic owns the disposable buffer without reparenting the visible
      // leaf away from its fixed actuator frame or mutating cached GLB data.
      const owner = A.mesh(o.geometry, new T.MeshBasicMaterial()); owner.visible = false;
      owner.name = 'metrology-flexure-buffer-owner';
      const anchor = new T.Vector3(...data.metrologyFlexureAnchor), endRest = new T.Vector3(...data.metrologyFlexureEnd), d = endRest.clone().sub(anchor);
      const axis = d.clone().normalize(), u = new T.Vector3(1, 0, 0); u.addScaledVector(axis, -u.dot(axis)).normalize();
      const v = axis.clone().cross(u), position = o.geometry.attributes.position, scratch = new T.Vector3(), inverseMesh = o.matrix.clone().invert();
      const vertices = Array.from({ length: position.count }, (_, i) => {
        scratch.fromBufferAttribute(position, i).applyMatrix4(o.matrix);
        const section = Math.round(clamp(scratch.clone().sub(anchor).dot(d) / d.lengthSq()) * 16), center = anchor.clone().addScaledVector(d, section / 16);
        scratch.sub(center); return { section, x: scratch.dot(u), z: scratch.dot(v) };
      });
      const mirror = joint(root, data.metrologyFlexureMirror);
      flexures.push({ mesh: o, frame: o.parent, mirror, anchor, d, u, vertices, inverseMesh, moving: new T.Vector3(...data.metrologyFlexureMoving),
        sections: Array.from({ length: 17 }, () => ({ center: new T.Vector3(), u: new T.Vector3(), v: new T.Vector3() })),
        end: new T.Vector3(), endTangent: new T.Vector3(), tangent: new T.Vector3(), point: new T.Vector3(), inverseFrame: new T.Matrix4(), rotation: new T.Quaternion(), mirrorRotation: new T.Quaternion() });
    });
    return { update(p, t) {
      const q = state(m, p, t);
      a.position.copy(pa); b.position.copy(pb);
      ma.rotation.y = q.x1 * .2; mb.rotation.x = q.x2 * .2;
      for (const leaf of flexures) {
        leaf.mirror.updateWorldMatrix(true, false); leaf.frame.updateWorldMatrix(true, false);
        leaf.inverseFrame.copy(leaf.frame.matrixWorld).invert();
        leaf.end.copy(leaf.moving).applyMatrix4(leaf.mirror.matrixWorld).applyMatrix4(leaf.inverseFrame);
        leaf.frame.getWorldQuaternion(leaf.rotation).invert(); leaf.mirror.getWorldQuaternion(leaf.mirrorRotation); leaf.rotation.multiply(leaf.mirrorRotation);
        leaf.endTangent.copy(leaf.d).applyQuaternion(leaf.rotation);
        for (let i = 0; i <= 16; i++) {
          const s = i / 16, s2 = s * s, s3 = s2 * s, part = leaf.sections[i];
          part.center.copy(leaf.anchor).multiplyScalar(2*s3-3*s2+1).addScaledVector(leaf.d,s3-2*s2+s).addScaledVector(leaf.end,-2*s3+3*s2).addScaledVector(leaf.endTangent,s3-s2);
          leaf.tangent.copy(leaf.anchor).multiplyScalar(6*s2-6*s).addScaledVector(leaf.d,3*s2-4*s+1).addScaledVector(leaf.end,-6*s2+6*s).addScaledVector(leaf.endTangent,3*s2-2*s).normalize();
          part.u.copy(leaf.u).addScaledVector(leaf.tangent,-leaf.u.dot(leaf.tangent)).normalize(); part.v.crossVectors(leaf.tangent,part.u);
        }
        const position = leaf.mesh.geometry.attributes.position;
        leaf.vertices.forEach((vertex, i) => { const part = leaf.sections[vertex.section]; leaf.point.copy(part.center).addScaledVector(part.u,vertex.x).addScaledVector(part.v,vertex.z).applyMatrix4(leaf.inverseMesh); position.setXYZ(i,leaf.point.x,leaf.point.y,leaf.point.z); });
        position.needsUpdate = true; leaf.mesh.geometry.computeVertexNormals(); leaf.mesh.geometry.computeBoundingSphere();
      }
      const xy = u => p.mode === 'lissajous' ? [p.A * 1.8 * Math.cos(TAU * p.f1 * u), 1.7 + p.A * 1.05 * Math.cos(TAU * p.f2 * u + p.phi), .8] : [0, 0, 0];
      trace.update(u => {
        if (p.mode === 'lissajous') return xy(t - duration + duration * u);
        const tm = t + beatSpan * u;
        return [-2 + 4 * u, 1.7 + p.A * .52 * (Math.cos(TAU * p.f1 * tm) + Math.cos(TAU * p.f2 * tm + p.phi)), .8];
      });
      point(tip, p.mode === 'lissajous' ? xy(t) : [-2, 1.7 + q.sum * .52, .8]);
    } };
  }
  function string(root, m, p) {
    const standing = m.id === 'standing-wave';
    if (standing) { joint(root, 'clamp-left'); joint(root, 'clamp-right'); }
    else { joint(root, 'driver'); joint(root, 'absorber'); }
    const head = standing ? null : joint(root, 'shaker-head'), needle = standing ? null : joint(root, 'shaker-needle'), absorberHead = standing ? null : joint(root, 'absorber-head');
    const realistic = metadata(root, 'realisticVersion', 0) >= 13, cordRadius = realistic ? .006 : .014;
    // The metal guide clears the fixed absorber face. Its compliant stem is the
    // only part inserted into the viscoelastic block as the endpoint moves.
    const endX = realistic && !standing ? 2.48 : 2.5;
    if (absorberHead) absorberHead.position.x = endX;
    const line = curve(520, C.teal, 1, cordRadius), tag = ball(.06, C.amber), length = standing ? p.L : 8, ampScale = metadata(root, 'realisticStringAmplitudeScale', standing ? 6.5 : 1.3), baseline = standing ? 1.5 : 1.45;
    line.mesh.name=standing?'standing-string-wave':'travelling-string-wave';
    const connector = curve(2, C.teal, 1, cordRadius);
    if (standing) connector.update(u => [-2.6 + .1 * u, baseline, 0]);
    const leftSwivel = standing ? optional(root, 'standing-cord-swivel-left') : null;
    // The real fork and trunnions carry this boundary. A fictitious straight
    // cord behind the pivot would cross the rotating grip at nonzero slope.
    if (leftSwivel) connector.mesh.visible = false;
    const rightConnector = standing ? curve(2, C.teal, 1, cordRadius) : null;
    if (rightConnector) rightConnector.update(u => [2.5 + .1 * u, baseline, 0]);
    const nodes = standing ? Array.from({ length: p.n + 1 }, () => ball(.032, C.amber)) : [];
    tag.layers.set(1); nodes.forEach(o => o.layers.set(1));
    if (realistic) for (const cord of [line, connector, rightConnector].filter(Boolean)) { cord.mesh.material.metalness = 0; cord.mesh.material.roughness = .55; }
    return { update(p, t) {
      const q = state(m, p, t);
      line.update(u => [-2.5 + u * (endX + 2.5), baseline + ampScale * q.at(length * u), 0]);
      const x=standing?-2.5+2.5/p.n:0;root.userData.precisionAnnotations||=[{},{},{}];root.userData.precisionAnnotations[1]={text:standing?'驻波波腹':'介质质点与波形',position:[x,baseline+ampScale*q.at(standing?length/(2*p.n):length/2),0],inspectNode:line.mesh.name,inspectRegion:true,inspectPoint:[x,baseline,0],inspectRadius:standing?Math.min(1.2,2.4/p.n):1.4,inspectAuxiliary:true};
      if (leftSwivel) {
        const du = 1 / (line.mesh.geometry.attributes.position.count / line.mesh.userData.tubeSides - 1);
        leftSwivel.rotation.z = Math.atan2(ampScale * (q.at(length * du) - q.at(0)), 5 * du);
      }
      point(tag, [0, baseline + ampScale * q.at(length / 2), 0]);
      nodes.forEach((o, i) => point(o, [-2.5 + 5 * i / p.n, 1.5, 0]));
      if (!standing) {
        const y = baseline + ampScale * q.at(0);
        head.position.y = y;
        absorberHead.position.y = baseline + ampScale * q.at(length);
        attachLink(needle, [-2.7, 1.05, 0], [-2.7, y + metadata(root, 'shakerNeedleSocketEndY', 0), 0]);
        connector.update(u => [-2.7 + .2 * u, y, 0]);
      }
    } };
  }
  function interference(root, m, p) {
    const a = joint(root, 'source-left'), b = joint(root, 'source-right');
    // Finite actuator housings need clearance even at the minimum physical d.
    // Invert this display coordinate map below before evaluating exact paths.
    const displaySeparation = .32 + (p.d - .2) / 2.8 * 2.48, zScale = displaySeparation / p.d;
    a.position.z = displaySeparation / 2; b.position.z = -displaySeparation / 2;
    root.userData.precisionDipperLayout = { displayOnly: true, physicalSeparation: p.d, displaySeparation, zScale };
    // Anisotropic apparatus display coordinates are inverted before distance math.
    const colorA = new T.Color('#124f79'), colorB = new T.Color('#29a7a2');
    const realisticWater = metadata(root, 'realisticRippleMaterial', false), heightGain = metadata(root, 'realisticRippleHeightGain', .055), neutralWater = new T.Color('#ebf2ee');
    const width = realisticWater ? 5.9 : 5.3, depth = realisticWater ? 3.48 : 2.96;
    const waterColors = Array.from({ length: 64 }, (_, i) => colorA.clone().lerp(colorB, i / 63));
    // A.surface consumes each tuple immediately, so the hot vertex loop can
    // reuse these references without allocating a color or an array per sample.
    const vertex = [0, 0, 0, waterColors[0]];
    const evaluate = (u, v, t) => {
      const x = realisticWater ? (u - .5) * width : -2.65 + u * 5.3, z = realisticWater ? (v - .5) * depth : -1.48 + v * 2.96;
      const X = (x + 1.8) / 4.3 * p.L, Z = z / zScale;
      const r1 = Math.hypot(X, Z - p.d / 2), r2 = Math.hypot(X, Z + p.d / 2), k = TAU / p.lambda;
      const I = (2 + 2 * Math.cos(k * (r2 - r1) + p.phi)) / 4;
      const fade = realisticWater ? clamp((2.95 - Math.abs(x)) / .25) * clamp((1.74 - Math.abs(z)) / .20) : 1;
      const y = .5 + heightGain * fade * (Math.cos(k * r1 - TAU * t) + Math.cos(k * r2 - TAU * t + p.phi));
      vertex[0] = x; vertex[1] = y; vertex[2] = z; vertex[3] = realisticWater ? neutralWater : waterColors[Math.round(I * 63)];
      return vertex;
    };
    const cyclesX = width / 4.3 * p.L / p.lambda, cyclesZ = depth / zScale / p.lambda;
    const nx = Math.ceil(clamp(cyclesX * 8, 96, 384)), nz = Math.ceil(clamp(cyclesZ * 8, 80, 320));
    const water = A.surface(nx, nz, (u, v) => evaluate(u, v, 0), { opacity: .92 });water.mesh.name='interference-water-surface';
    root.userData.precisionSurfaceLOD = { displayOnly: true, nx, nz, paletteSize: 64, requestedSamplesPerCycle: 8, samplesPerCycleX: nx / cyclesX, samplesPerCycleZ: nz / cyclesZ, resolutionLimited: cyclesX * 8 > 384 || cyclesZ * 8 > 320 };
    Object.assign(water.mesh.material, { roughness: .1, clearcoat: .8, transmission: .18, opacity: .92, transparent: true, depthWrite: false });
    if (realisticWater) { Object.assign(water.mesh.material, { metalness: 0, roughness: .065, transmission: 1, opacity: 1, thickness: .15, ior: 1.333, attenuationDistance: 3, depthWrite: false }); water.mesh.material.attenuationColor.set('#9fc5bc'); water.mesh.userData.noAO = true; }
    return { update(p, t) { water.update((u, v) => evaluate(u, v, t)); } };
  }
  function doppler(root, m, p) {
    const source = joint(root, 'emitter'), observer = joint(root, 'observer');
    state(m, p, 0);
    const sphereGeometry = new T.SphereGeometry(1, 48, 24);
    const shellMaterial = new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .025, depthWrite: false, side: T.DoubleSide });
    const fronts = Array.from({ length: 16 }, () => ({
      shell: A.mesh(sphereGeometry, shellMaterial),
      circles: Array.from({ length: 3 }, () => curve(129, C.teal, .82, .014))
    }));
    const wavefrontGroup=new T.Group();wavefrontGroup.name='doppler-wavefront-display';dynamic.add(wavefrontGroup);for(const front of fronts)wavefrontGroup.add(front.shell,...front.circles.map(c=>c.mesh));
    for (const front of fronts) { front.shell.layers.set(1); front.circles.forEach(circle => circle.mesh.layers.set(1)); }
    const speedSource = arrow(C.teal), speedObserver = arrow(C.amber);
    // A continuously emitting source has a physical history before t=0. Front
    // centers stay at the source's historical medium coordinates after emission.
    const spaceScale = .043, maxRadius = 3.6, lifetime = maxRadius / (p.c * spaceScale), displaySlowdown = .018;
    const stride = p.f * lifetime <= 15 * 8 ? 8 : 12 * Math.ceil(p.f * lifetime / (15 * 12));
    const interval = stride / p.f;
    // Wrap only the visual transit, before source and observer could pass each
    // other or leave their apparatus. This does not alter the quantitative model.
    const transit = Math.min(.27, 1.15 / Math.max(.001, Math.abs(p.vs) * spaceScale), .65 / Math.max(.001, Math.abs(p.vo) * spaceScale), 2.15 / Math.max(.001, (p.vs + p.vo) * spaceScale));
    root.userData.precisionAnnotations = [
      { text: '运动声源与历史发射位置', position: [-1.2, 1.8, 0],inspectNode:'emitter' },
      { text: `球面波前 · 每 ${stride} 个声学周期抽样`, position: [0, 2.5, 0],inspectNode:'doppler-wavefront-display' },
      { text: '接收者与波前相遇', position: [1.9, 1.8, 0],inspectNode:'observer' }
    ];
    root.userData.dopplerSampling = { spaceScale, maxRadius, lifetime, stride, displaySlowdown, transit };
    return { update(p, t) {
      const now = mod(t * displaySlowdown, transit), sx = -1.2 + p.vs * now * spaceScale, ox = 1.9 - p.vo * now * spaceScale;
      source.position.x = sx; observer.position.x = ox;
      const emitted = Math.floor(now / interval);
      fronts.forEach((front, i) => {
        const emission = (emitted - i) * interval;
        const age = now - emission, radius = p.c * age * spaceScale, cx = sx - p.vs * age * spaceScale;
        const visible = age > .00001 && age <= lifetime;
        front.shell.visible = visible;
        front.shell.position.set(cx, 1.3, 0);
        front.shell.scale.setScalar(radius);
        front.circles.forEach((circle, plane) => {
          circle.mesh.visible = visible;
          if (visible) circle.update(u => {
            const a = radius * Math.cos(TAU * u), b = radius * Math.sin(TAU * u);
            return plane === 0 ? [cx + a, 1.3 + b, 0] : plane === 1 ? [cx + a, 1.3, b] : [cx, 1.3 + a, b];
          });
        });
      });
      speedSource([sx, 1.85, 0], [sx + p.vs / 220, 1.85, 0]);
      speedObserver([ox, 1.85, 0], [ox - p.vo / 220, 1.85, 0]);
    } };
  }
  function diffraction(root, m, p) {
    joint(root, 'laser'); joint(root, 'slit-carrier'); joint(root, 'screen');
    const screenStage = optional(root, 'Screen_stage'); if (screenStage) screenStage.position.x = 2.46;
    joint(root, 'slit-panel').visible = true;
    const data = m.compute(p, 0), values = data.series[0].points, n = Math.round(data.metrics[2].value), gap = .56 / Math.max(n, 2), width = n === 1 ? .28 * p.a / 100 : gap * p.a / data.metrics[1].value;
    // The contract explicitly permits the variable aperture mask. It has genuine
    // holes through an extruded opaque sheet, including the d=a touching limit.
    const shape = new T.Shape(); shape.absarc(0, 0, .352, 0, TAU, false);
    const halfHeight = Math.sqrt(.34 ** 2 - (((n - 1) * gap + width) / 2) ** 2) - .015;
    for (let i = 0; i < n; i++) {
      const center = (i - (n - 1) / 2) * gap, w = Math.max(.001, width), h = new T.Path();
      h.moveTo(center - w / 2, -halfHeight); h.lineTo(center - w / 2, halfHeight); h.lineTo(center + w / 2, halfHeight); h.lineTo(center + w / 2, -halfHeight); h.closePath(); shape.holes.push(h);
    }
    const mask = A.mesh(new T.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false }), material('#293f39'));
    mask.rotation.y = Math.PI / 2; mask.position.set(-.82, 1.4, 0);
    const wavelength = new T.Color(A.spectrum(p.lambda)), dark = new T.Color('#142a25');
    const screen = A.surface(values.length - 1, 1, (u, v) => {
      const intensity = values[Math.round(u * (values.length - 1))][1];
      return [2.321, .66 + v * 1.48, -.84 + u * 1.68, dark.clone().lerp(wavelength, Math.sqrt(Math.max(0, intensity)))];
    }, { opacity: 1 });
    // Screen irradiance is constant; photons reveal light propagation.
    const incoming = curve(2, wavelength), outgoing = [-.55, 0, .55].map(() => curve(2, wavelength, .45));
    incoming.update(u => [-2.1 + u * 1.27, 1.4, 0]);
    outgoing.forEach((o, i) => o.update(u => [-.77 + u * 3.08, 1.4, (i - 1) * .55 * u]));
    const photons = Array.from({ length: 9 }, () => ball(.022, wavelength));
    return { update(p, t) {
      photons.forEach((o, i) => { const u = mod(t * .45 + i / photons.length), x = -2.1 + 4.4 * u; point(o, [x, 1.4, x < -.8 ? 0 : (i % 3 - 1) * .55 * (x + .8) / 3.1]); });
      screen.mesh.visible = true;
    } };
  }
  function film(root, m, p) {
    const stack = joint(root, 'film-stack'), lens = joint(root, 'upper-lens');
    root.userData.precisionAnnotations = [
      { text: p.mode === 'rings' ? '平面玻璃基片' : '平行薄膜层' },
      p.mode === 'rings' ? { text: '平凸透镜与接触面',inspectNode:'upper-lens' } : { text: '界面与光程差', position: [0, 1.4, 0],inspectNode:'film-stack' },
      { text: '反射干涉观测' }
    ];
    lens.visible = p.mode === 'rings';
    // Full source multiple-reflection expression, not a two-ray approximation.
    const r01 = (p.n0 - p.n) / (p.n0 + p.n), r12 = (p.n - p.ns) / (p.n + p.ns);
    const reflect = d => { const co = Math.cos(4 * Math.PI * p.n * d / p.lambda); return clamp((r01 * r01 + r12 * r12 + 2 * r01 * r12 * co) / (1 + (r01 * r12) ** 2 + 2 * r01 * r12 * co)); };
    const color = new T.Color(A.spectrum(p.lambda)), base = new T.Color('#1a302c');
    const thickness = .035 + .23 * p.thickness / 1500;
    const layer = optional(root, 'film-layer');
    const upper = optional(root, 'film-upper');
    if (layer) {
      layer.scale.y = thickness / .015;
      layer.position.y = -.05 + thickness / 2;
      layer.visible = p.mode !== 'rings';
    }
    if (upper) { upper.position.y = -.05 + thickness + .0175; upper.visible = p.mode !== 'rings'; }
    if (p.mode === 'rings') { lens.scale.y = 1 / p.radius; lens.position.y = 1.3 - .08 / p.radius + p.thickness / 1500 * .04; }
    const radius = .845;
    let detector;
    if (p.mode === 'rings') {
      const cycles = 2 * p.n * (.002 ** 2 / (2 * p.radius)) * 1e9 / p.lambda;
      const nr = Math.max(128, Math.min(1536, Math.ceil(cycles * 12))), nt = 96, geo = new T.BufferGeometry(), pos = [], colors = [], indices = [];
      for (let j = 0; j <= nr; j++) for (let i = 0; i <= nt; i++) {
        const r = j / nr, a = TAU * i / nt, d = p.thickness + (r * .002) ** 2 / (2 * p.radius) * 1e9;
        const c = base.clone().lerp(color, Math.sqrt(reflect(d)));
        pos.push(Math.cos(a) * radius * r, 1.301, Math.sin(a) * radius * r); colors.push(c.r, c.g, c.b);
      }
      for (let j = 0; j < nr; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); geo.setIndex(indices); geo.computeVertexNormals();
      detector = A.mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    } else {
      detector = A.surface(1, 1, (u, v) => [-1.1 + u * 2.2, 1.3 + thickness + .041, -.8 + v * 1.6, base.clone().lerp(color, Math.sqrt(reflect(p.thickness)))], { opacity: .7 }).mesh;
    }
    const illumination = curve(2, color, .7);
    illumination.update(u => [-2 + 2 * u, 2.65, 0]);
    const paths = [curve(2, color, .6), curve(2, color, .4), curve(2, color, .4)];
    const y = p.mode === 'rings' ? 1.31 : 1.3 + thickness + .041;
    paths[0].update(u => [-.08 * u, 2.65 + (y - 2.65) * u, 0]);
    paths[1].mesh.visible = Math.abs(r01) > 1e-10;
    paths[1].update(u => [-.08 * (1 - u), y + (2.65 - y) * u, 0]);
    paths[2].mesh.visible = Math.abs(r12) > 1e-10;
    paths[2].update(u => [.14 * (1 - u), y - thickness + (2.65 - y + thickness) * u, 0]);
    const photon = ball(.025, color);
    return { update(p, t) {
      const u = mod(t * .7);
      point(photon, u < .6 ? [-2 + 2 * u / .6, 2.65, 0] : [-.08 * (u - .6) / .4, 2.65 + (y - 2.65) * (u - .6) / .4, 0]);
      detector.visible = stack.visible;
    } };
  }
  function polarization(root, m, p) {
    const optics = ['polarizer-a', 'polarizer-b', 'polarizer-c'].map(n => joint(root, n)), alpha = p.alpha * Math.PI / 180, beta = p.beta * Math.PI / 180;
    const supports = ['polarizer-support-a', 'polarizer-support-b', 'polarizer-support-c'].map(n => joint(root, n));
    const angles = [0, alpha, beta], axisX = new T.Vector3(1, 0, 0);
    optics.forEach((optic, i) => {
      optic.rotation.x = 0;
      let mark;
      optic.traverse(o => { if (o.isMesh && o.name.startsWith('Transmission_axis_mark')) mark = o; });
      if (!mark) throw Error(`Precision asset is missing transmission-axis mark: ${optic.name}`);
      const original = mark.quaternion.clone();
      const rotor = optional(optic, 'metrology-polarizer-rotor-' + ['a', 'b', 'c'][i]);
      if (rotor) { rotor.rotation.x = angles[i]; mark.quaternion.copy(original); }
      else mark.quaternion.copy(original).premultiply(new T.Quaternion().setFromAxisAngle(axisX, angles[i]));
      optic.visible = supports[i].visible = i < 2 || p.mode === 'triple';
    });
    const triple = p.mode === 'triple', output = metric(m, p, 0, 0) / p.I0;
    root.userData.precisionAnnotations = [
      { text: triple?'起偏器':'线偏振光基准', position: [-1.2, 2, 0],inspectNode:'polarizer-a' },
      { text: triple ? '中间偏振片' : '检偏器与透振方向', position: [.35, 2, 0],inspectNode:'polarizer-b' },
      { text: triple ? '检偏器与透振方向' : '透射偏振光', position: triple ? [1.8, 2, 0] : [2.15, 1.4, 0],inspectNode:triple?'polarizer-c':'polarization-output-field',inspectRegion:!triple,inspectPoint:[2.05,1.4,0],inspectRadius:.65,inspectAuxiliary:!triple,inspectAllowEmpty:!triple,inspectNote:output<1e-9?'当前检偏角下透射强度为零':'' }
    ];
    const sections = triple ? [[-2.5, -1.22, 1, 0, true], [-1.18, .33, .5, 0], [.37, 1.78, .5 * Math.cos(alpha) ** 2, alpha], [1.82, 2.65, output, beta]] : [[-2.5, -1.22, 1, 0], [-1.18, .33, 1, 0], [.37, 2.65, output, alpha]];
    const fields = sections.map(() => curve(90, C.blue)), orthogonal = triple ? curve(90, C.amber, .65) : null;
    fields.at(-1).mesh.name='polarization-output-field';
    fields.forEach(field => field.mesh.layers.set(1)); if (orthogonal) orthogonal.mesh.layers.set(1);
    return { update(p, t) {
      sections.forEach(([lo, hi, intensity, angle, unpolarized], i) => {
        fields[i].mesh.visible = intensity > 1e-9;
        const amp = .25 * Math.sqrt(intensity * p.I0 / 100);
        fields[i].update(u => { const x = lo + (hi - lo) * u, f = amp * Math.sin(x * TAU * 1.6 - t * 3); return [x, 1.4 + f * Math.cos(angle), f * Math.sin(angle)]; });
        if (unpolarized) orthogonal.update(u => { const x = lo + (hi - lo) * u; return [x, 1.4, amp * Math.sin(x * TAU * 1.6 - t * 3 + 1.1)]; });
      });
    } };
  }
  function thinLens(root, m, p) {
    const lens = joint(root, 'lens-carrier'), object = joint(root, 'object-carrier'), screen = joint(root, 'image-screen');
    const screenStage = optional(root, 'Screen_stage');
    joint(root, 'lens-positive').visible = p.type !== 'diverging'; joint(root, 'lens-negative').visible = p.type === 'diverging';
    const fixedObject = optional(root, 'object-arrow'); if (fixedObject) fixedObject.visible = false;
    const data = m.compute(p, 0).metrics, v = data[0].value, M = data[1].value, f = data[2].value, infinity = !!data[3].value;
    // Independent display scales keep the object height inside the lens aperture
    // and the actual rail saddles separated, while preserving the lens equation.
    const scale = Math.max(.68 / p.u, 2.35 / Math.max(p.u, Math.abs(f) * 1.4, infinity ? 0 : Math.min(250, Math.abs(v))));
    const x = -p.u * scale, h = p.height * .035, ix = v * scale, ih = M * h;
    const imageFits = !infinity && Math.abs(ix) <= 2.65 && Math.abs(ih) <= 1.1;
    const probeX = Math.min(1.9, .75 * p.u * scale / h);
    root.userData.precisionAnnotations = [
      { text: '物面与物距', position: [x, 1.4 + h, .04] },
      { text: '可换会聚与发散透镜' },
      imageFits ? { text: v > 0 ? '实像面与放大率' : '虚像与放大率', position: [ix, 1.4 + ih, .04] } :
        { text: infinity ? '平行出射光（像在无穷远）' : '像距与放大率', position: [probeX, 1.4 - h * probeX / (p.u * scale), .025] }
    ];
    // The frosted target is just behind the exact optical object plane, leaving
    // the arrow and incident rays visible without changing u, v or magnification.
    lens.position.x = 0; object.position.x = x - .035;
    screen.visible = !infinity && v > 0 && ix > .68 && ix < 2.65 && Math.abs(ih) < .75;
    if (screen.visible) screen.position.x = ix + .079;
    if (screenStage) { screenStage.visible = screen.visible; screenStage.position.x = screen.position.x + .06; }
    const rayGroup=new T.Group();rayGroup.name='thin-lens-imaging-rays';dynamic.add(rayGroup);
    const imageGroup=new T.Group();imageGroup.name='thin-lens-image-indicator';dynamic.add(imageGroup);
    const oa = arrow(C.green, .018), ia = arrow(C.blue, .018); oa([x, 1.4, .025], [x, 1.4 + h, .025]);
    ia([ix, 1.4, .04], [ix, 1.4 + ih, .04], !infinity && Math.abs(ix) <= 2.65 && Math.abs(ih) <= 1.1);imageGroup.add(...ia.parts);
    Object.assign(root.userData.precisionAnnotations[2],{inspectNode:imageFits?'thin-lens-image-indicator':'thin-lens-imaging-rays',inspectAllowEmpty:true,inspectPoint:[ix,1.4+ih/2,.04],inspectRadius:.40,inspectAuxiliary:true,inspectNote:infinity?'出射光平行，像在无穷远':!imageFits?'像位于当前绘图区之外，像距见读数':Math.abs(ih)<.002?'像高小于图示分辨率，放大率见读数':v<0?'虚像由反向延长线定位，不能用屏直接接收':''});
    const ray = (a, slope, color, endpoint = 2.7) => {
      const endX = Math.max(.001, Math.min(endpoint, slope > 0 ? (2.9 - a[1]) / slope : slope < 0 ? (.3 - a[1]) / slope : endpoint));
      const c = curve(2, color);rayGroup.add(c.mesh); c.update(u => [a[0] + (endX - a[0]) * u, a[1] + slope * (endX - a[0]) * u, a[2]]);
    };
    const incident = curve(2, C.amber); incident.update(u => [x * (1 - u), 1.4 + h, .025]);
    const centerIn = curve(2, C.red);rayGroup.add(incident.mesh,centerIn.mesh); centerIn.update(u => [x * (1 - u), 1.4 + h * (1 - u), .025]);
    ray([0, 1.4 + h, .025], -h / (f * scale), C.amber);
    ray([0, 1.4, .025], -h / (p.u * scale), C.red);
    if (!infinity && v < 0) {
      for (const [a, color] of [[[0, 1.4 + h, .025], C.amber], [[0, 1.4, .025], C.red]]) {
        // Separate short segments are genuine dashed backward extensions.
        for (let i = 0; i < 30; i += 2) {
          const q = i / 30, r = (i + 1) / 30, end = [ix, 1.4 + ih, .025];
          if (Math.abs(ix) > 2.7 || Math.abs(ih) > 1.2) break;
          const c = curve(2, color, .55);rayGroup.add(c.mesh); c.update(u => a.map((v, j) => v + (end[j] - v) * (q + (r - q) * u)));
        }
      }
    }
    return { update() {} };
  }
  // Representative gas particles: velocities are sampled from three independent
  // normal components, then advanced with wall reflections. No particle is used
  // to calculate p, T, entropy or heat; those always come from source compute.
  function ensemble(count, color, center, radius, initialHeight = null, seed = 1, trailCount = 0) {
    let rngState = seed >>> 0;
    const random = () => { rngState = (1664525 * rngState + 1013904223) >>> 0; return (rngState + .5) / 4294967296; };
    const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(TAU * random());
    const geo = new T.SphereGeometry(.033, 10, 7), mat = material(color), mesh = new T.InstancedMesh(geo, mat, count), matrix = new T.Matrix4();
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; dynamic.add(mesh);
    const particles = Array.from({ length: count }, () => {
      const pos = new T.Vector3(), vel = new T.Vector3(normal(), normal(), normal());
      do { pos.set((random() * 2 - 1) * radius, (random() * 2 - 1) * radius, (random() * 2 - 1) * radius); } while (initialHeight ? Math.hypot(pos.x, pos.z) > radius : pos.length() > radius);
      if (initialHeight) pos.y = .04 + random() * Math.max(.001, initialHeight - .08);
      return { pos, vel, originalPos: pos.clone(), originalVel: vel.clone(), physicalSpeed: 0 };
    });
    const ranked = particles.map((o, i) => ({ index: i, speed: o.vel.length() })).sort((a, b) => a.speed - b.speed);
    const trails = Array.from({ length: Math.min(trailCount, count) }, (_, i) => {
      const index = ranked[Math.round((i + .5) / trailCount * (count - 1))].index, path = curve(2, color, .6, .006);
      path.mesh.name = `representative-velocity-${seed}-${index}`;
      return { index, path };
    });
    let last = 0, lastHeight = initialHeight;
    function update(t, sigma, height = null, threshold = Infinity, colors = null, boxBounds = null, constrain = null) {
      // Seeking resets to seeded initial conditions; ordinary playback reuses state.
      if (t < last || t - last > 1) {
        particles.forEach(o => { o.pos.copy(o.originalPos); o.vel.copy(o.originalVel); });
        last = Math.max(0, t - 1);
      }
      const dt = Math.max(0, t - last), steps = Math.max(1, Math.ceil(dt * Math.max(.1, sigma) * 12)), ds = dt / steps * sigma;
      const rad = radius - .037;
      for (let index = 0; index < particles.length; index++) {
        const o = particles[index];
        if (height !== null && lastHeight !== null) o.pos.y = .04 + clamp((o.pos.y - .04) / Math.max(.001, lastHeight - .16), 0, 1) * Math.max(.001, height - .16);
        for (let step = 0; step < steps; step++) {
          o.pos.addScaledVector(o.vel, ds);
          if (boxBounds) {
            for (let axis = 0; axis < 3; axis++) {
              const lo = boxBounds[axis][0] + .037, hi = boxBounds[axis][1] - .037;
              let v = o.pos.getComponent(axis), w = o.vel.getComponent(axis);
              while (v < lo || v > hi) { if (v < lo) { v = 2 * lo - v; w = Math.abs(w); } if (v > hi) { v = 2 * hi - v; w = -Math.abs(w); } }
              o.pos.setComponent(axis, v); o.vel.setComponent(axis, w);
            }
          } else if (height !== null) {
            const horizontal = Math.hypot(o.pos.x, o.pos.z);
            if (horizontal > rad) {
              const nx = o.pos.x / horizontal, nz = o.pos.z / horizontal, dot = o.vel.x * nx + o.vel.z * nz;
              o.pos.x = nx * (2 * rad - horizontal); o.pos.z = nz * (2 * rad - horizontal);
              if (dot > 0) { o.vel.x -= 2 * dot * nx; o.vel.z -= 2 * dot * nz; }
            }
            const lo = .04, hi = Math.max(.041, height - .12);
            while (o.pos.y < lo || o.pos.y > hi) { if (o.pos.y < lo) { o.pos.y = 2 * lo - o.pos.y; o.vel.y = Math.abs(o.vel.y); } if (o.pos.y > hi) { o.pos.y = 2 * hi - o.pos.y; o.vel.y = -Math.abs(o.vel.y); } }
          } else {
            const distance = o.pos.length();
            if (distance > rad) { const n = o.pos.clone().divideScalar(distance), d = o.vel.dot(n); o.pos.copy(n).multiplyScalar(2 * rad - distance); if (d > 0) o.vel.addScaledVector(n, -2 * d); }
          }
          if (constrain) constrain(o.pos, o.vel);
        }
        // Final containment is explicit, including a moving/abruptly-seeked piston.
        if (height !== null && !boxBounds) { o.pos.y = clamp(o.pos.y, .04, Math.max(.041, height - .12)); const r = Math.hypot(o.pos.x, o.pos.z); if (r > rad) { o.pos.x *= rad / r; o.pos.z *= rad / r; } }
        if (constrain) constrain(o.pos, o.vel);
        matrix.makeTranslation(center[0] + o.pos.x, center[1] + o.pos.y, center[2] + o.pos.z); mesh.setMatrixAt(index, matrix);
        if (colors) mesh.setColorAt(index, o.vel.length() * sigma / .00125 >= threshold ? colors[1] : colors[0]);
      }
      mesh.instanceMatrix.needsUpdate = true; if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      trails.forEach(({ index, path }) => {
        const o = particles[index], speed = o.vel.length(), back = o.vel.clone().multiplyScalar(-1 / Math.max(speed, 1e-12));
        // A tail represents .22 s of the instantaneous velocity. Clip at the
        // spherical chamber wall; the velocity sampling and collisions are intact.
        const dot = o.pos.dot(back), wall = -dot + Math.sqrt(Math.max(0, dot * dot + rad * rad - o.pos.lengthSq()));
        const length = Math.min(.22 * speed * sigma, Math.max(0, wall));
        path.update(u => [center[0] + o.pos.x + back.x * length * (1 - u), center[1] + o.pos.y + back.y * length * (1 - u), center[2] + o.pos.z + back.z * length * (1 - u)]);
        path.mesh.userData.velocity = o.vel.toArray().map(v => v * sigma);
        path.mesh.userData.sampleDuration = .22;
      });
      last = t; lastHeight = height;
    }
    return { mesh, update };
  }
  const gasSigma = (temperature, molarMass = 28) => Math.sqrt(8.314462618 * temperature / (molarMass / 1000)) * .00125;
  function pressureGauge(root, name, metricIndex, label) {
    const dial = optional(root, name), pointer = dial && optional(dial, 'gauge-pointer');
    const annotations = root.userData.precisionAnnotations ||= [{}, {}, {}];
    annotations[2] ||= {};
    return actual => {
      const min = 0, max = 600, fraction = clamp((actual - min) / (max - min));
      const reading = { actual, value: actual, min, max, unit: 'kPa', metricIndex, overRange: actual > max, underRange: actual < min, fraction, pointerAvailable: !!pointer };
      root.userData.precisionGauge = reading;
      if (dial) dial.userData.precisionGauge = reading;
      if (pointer) {
        pointer.rotation.z = Math.PI * .75 - Math.PI * 1.5 * fraction;
        pointer.userData.precisionGauge = reading;
      }
      annotations[2].text = reading.overRange ? '压力表（超出示意量程）' : label;
    };
  }
  function idealGas(root, m, p) {
    const piston = joint(root, 'piston');
    const y = 1.3 + 1.3 * (p.V - 1) / 49, height = y - .55;
    piston.position.y = y;
    const gas = ensemble(Math.round(16 + p.n * 16), C.teal, [0, .55, 0], .87, height, 11);
    const pressure = m.compute(p, 0).metrics[0].value, force = arrow(C.amber);
    const gauge = pressureGauge(root, 'Cylinder_manometer', 0, '气体压强计');
    gauge(pressure);
    force([1.12, y, 0], [1.12, y + .6 * pressure / (pressure + 150), 0]);
    return { update(p, t) { gauge(m.compute(p, t).metrics[0].value); gas.update(t, gasSigma(p.T, p.M), height); } };
  }
  function maxwell(root, m, p) {
    joint(root, 'chamber-a'); joint(root, 'chamber-b'); m.compute(p, 0);
    const a = ensemble(64, C.teal, [-1.55, 1.35, 0], .94, null, 44, 6), b = ensemble(64, C.amber, [1.55, 1.35, 0], .94, null, 44, 6);
    const colorsA = [new T.Color(C.teal), new T.Color('#deb661')], colorsB = [new T.Color(C.blue), new T.Color('#deb661')];
    return { update(p, t) { a.update(t, gasSigma(p.T, p.M), null, p.threshold, colorsA); b.update(t, gasSigma(p.compare, p.M), null, p.threshold, colorsB); } };
  }
  function paths(root, m, p) {
    const piston = joint(root, 'piston'), hotplate = joint(root, 'hotplate'), gas = ensemble(Math.round(20 + p.n * 12), C.teal, [0, .55, 0], .81, 1.6, 71), heat = arrow(C.red), work = arrow(C.amber);
    const gauge = pressureGauge(root, 'Process_pressure_gauge', 5, '压力表与状态观测');
    const volumeEnd = p.mode === 'isochoric' ? p.V1 : p.V2, low = Math.min(p.V1, volumeEnd), high = Math.max(p.V1, volumeEnd);
    return { update(p, t) {
      const u = clamp(t), data = m.compute(p, u).metrics, V = p.mode === 'isochoric' ? p.V1 : p.V1 * Math.pow(p.V2 / p.V1, u), temp = data[4].value;
      gauge(data[5].value);
      const y = high === low ? 2.15 : 1.6 + 1.04 * (V - low) / (high - low);
      piston.position.y = y; gas.update(t, gasSigma(temp), y - .55); recolor(hotplate, temperatureColor(temp));
      const Q = data[1].value, W = data[0].value, active = u > 0 && u < 1;
      heat([-.98, .35 + (Q < 0 ? .55 : 0), .4], [-.98, .35 + (Q > 0 ? .55 : 0), .4], active && Math.abs(Q) > 1e-7);
      work([1.1, y + (W < 0 ? .55 : 0), 0], [1.1, y + (W > 0 ? .55 : 0), 0], active && Math.abs(W) > 1e-7);
    } };
  }
  function carnot(root, m, p) {
    const piston = joint(root, 'piston'), hot = joint(root, 'hot-reservoir'), cold = joint(root, 'cold-reservoir'), head = joint(root, 'transfer-head');
    const contactX = metadata(root, 'kinematicCarnotContactX', null), headY = metadata(root, 'kinematicCarnotHeadY', .49), parkZ = metadata(root, 'kinematicCarnotParkZ', 1.1);
    const crossSlide = optional(root, 'kinematic-thermal-cross-slide'), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    const curves = m.compute(p, 0).series, volumes = curves.flatMap(s => s.points.map(x => x[0])), vmin = Math.min(...volumes), vmax = Math.max(...volumes);
    recolor(hot, temperatureColor(p.Th)); recolor(cold, temperatureColor(p.Tc));
    const gas = ensemble(Math.round(20 + p.n * 16), C.teal, [0, .55, 0], .585, 1.6, 93), heat = arrow(C.red), work = arrow(C.amber);
    return { update(p, t) {
      const phase = mod(t) * 4, stage = Math.floor(phase), u = phase - stage, pts = curves[stage].points, sample = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(sample)), f = sample - i;
      const V = pts[i][0] * (1 - f) + pts[i + 1][0] * f, P = pts[i][1] * (1 - f) + pts[i + 1][1] * f, temperature = P * V / (p.n * 8.314462618);
      const y = 1.6 + .76 * (V - vmin) / Math.max(1e-12, vmax - vmin); piston.position.y = y;
      gas.update(t * 8, gasSigma(temperature), y - .55);
      // The authored two-axis slide withdraws from both contact faces before
      // crossing the engine. Smooth stage joins preserve continuous motion.
      // Thermodynamic stage values above remain the exact source computation.
      if (contactX !== null) {
        head.scale.x = 1; head.position.y = headY;
        if (!(stage % 2)) { head.position.x = stage === 0 ? -contactX : contactX; head.position.z = 0; }
        else {
          const from = stage === 1 ? -contactX : contactX, to = -from;
          head.position.x = u < .2 ? from : u > .8 ? to : from + (to - from) * smooth((u - .2) / .6);
          head.position.z = u < .2 ? parkZ * smooth(u / .2) : u > .8 ? parkZ * (1 - smooth((u - .8) / .2)) : parkZ;
        }
        if (crossSlide) crossSlide.position.z = head.position.z;
      } else {
        head.scale.x = .51 / .55;
        head.position.x = stage === 0 ? -.895 : stage === 2 ? .895 : -2.9;
        head.position.y = stage % 2 ? .35 : .65;
        head.position.z = 0;
      }
      heat(stage === 0 ? [-1.35, .8, .3] : [.95, 1, .3], stage === 0 ? [-.95, 1, .3] : [1.35, .8, .3], stage === 0 || stage === 2);
      work([1.05, y + (stage >= 2 ? .35 : 0), 0], [1.05, y + (stage < 2 ? .35 : 0), 0]);
    } };
  }
  function configuredExpansion(root, m, p, left, right, partition, valve) {
    const bulkLength = metadata(root, 'metrologyExpansionBulkLength', 3.3), minRatio = metadata(root, 'metrologyExpansionMinRatio', 1.1);
    if (p.ratio < minRatio - 1e-9) throw Error('The physical expansion apparatus requires ratio >= ' + minRatio + '; the ideal compute function still supports its mathematical limit.');
    const lengthLeft = bulkLength / p.ratio, lengthRight = bulkLength - lengthLeft;
    for (const [group, sense, fluidLength] of [[left, 1, lengthLeft], [right, -1, lengthRight]]) {
      const boxLength = fluidLength + .025, baseLength = group.userData.metrologyExpansionBaseLength || 1.675;
      group.position.x = -sense * (.075 + boxLength / 2);
      group.traverse(o => {
        const role = o.userData.metrologyExpansionRole, offset = o.userData.metrologyExpansionOffset || 0;
        if (role === 'long-panel') o.scale.x = boxLength / baseLength;
        else if (role === 'inner-end') o.position.x = sense * (boxLength / 2 + offset);
        else if (role === 'outer-end') o.position.x = -sense * (boxLength / 2 + offset);
        else if (role === 'base-rail') o.scale.x = Math.max(.18, boxLength - .10) / o.userData.metrologyExpansionBaseRailLength;
      });
    }
    const boundsLeft = [[-.0875 - lengthLeft + .040, -.20], [1.25 - .69, 1.25 + .69], [-.83, .83]];
    const boundsRight = [[.20, .0875 + lengthRight - .040], [1.25 - .69, 1.25 + .69], [-.83, .83]];
    if (boundsLeft[0][0] >= boundsLeft[0][1] || boundsRight[0][0] >= boundsRight[0][1]) throw Error('Expansion bulk chamber is too short for the representative particle clearance.');
    const radius = .033, count = Math.round(24 + p.n1 * 12), leftCount = Math.max(1, Math.round(count / p.ratio)), sigma = gasSigma(p.T1);
    let seed = 124;
    const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return (seed + .5) / 4294967296; };
    const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(TAU * random());
    const sample = bounds => new T.Vector3(...bounds.map(([lo, hi]) => lo + (hi - lo) * random()));
    const reflected = (origin, velocity, dt, bounds, out) => {
      for (let axis = 0; axis < 3; axis++) { const [lo, hi] = bounds[axis], span = hi - lo, q = mod(origin.getComponent(axis) + velocity.getComponent(axis) * dt - lo, 2 * span); out.setComponent(axis, lo + (q <= span ? q : 2 * span - q)); }
      return out;
    };
    const particles = Array.from({ length: count }, (_, i) => {
      const initial = sample(boundsLeft), velocity = new T.Vector3(normal(), normal(), normal()).multiplyScalar(sigma), start = .24 + .26 * i / count, finish = .82 + .14 * i / count;
      const target = sample(boundsRight), apertureAngle = TAU * random(), apertureRadius = .17 * Math.sqrt(random()), y = 1.25 + apertureRadius * Math.cos(apertureAngle), z = apertureRadius * Math.sin(apertureAngle);
      const departure = reflected(initial, velocity, start, boundsLeft, new T.Vector3());
      const path = [departure, new T.Vector3(-.20, y, z), new T.Vector3(0, y, z), new T.Vector3(.20, y, z), target], cumulative = [0];
      for (let j = 1; j < path.length; j++) cumulative.push(cumulative[j - 1] + path[j].distanceTo(path[j - 1]));
      return { initial, velocity, start, finish, target, path, cumulative, transfer: i >= leftCount };
    });
    const mesh = new T.InstancedMesh(new T.SphereGeometry(radius, 10, 7), material(C.teal), count), matrix = new T.Matrix4(), position = new T.Vector3();
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; mesh.name = 'representative-expansion-transport'; dynamic.add(mesh);
    const stroke = metadata(root, 'metrologyExpansionGateStroke', .62), lead = metadata(root, 'metrologyExpansionGateLead', .04), stem = joint(root, 'Metrology_gate_exposed_stem'), drive = optional(root, 'metrology-gate-drive');
    const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    root.userData.precisionExpansion = { method: 'Prescribed representative transfer paths, not molecular dynamics or a transient flow/PDE solution.', bulkLength, leftBulkLength: lengthLeft, rightBulkLength: lengthRight, idealVolumeRatio: p.ratio, connectorDeadVolume: 'Excluded from the ideal bulk-volume ratio.', boreRadius: .24, particleRadius: radius, portalRadius: .17, gateOpeningProgress: .18, earliestTransferProgress: .24, finalLeftRepresentatives: leftCount, finalRightRepresentatives: count - leftCount };
    root.userData.precisionAnnotations = [
      { text: '可重配置左腔 · 初态气体', position: [left.position.x, 2.05, .1],inspectNode:'gas-left' },
      { text: '中央真实刀闸 · 开孔后通流', position: [0, 2.42, 0],inspectNodes:['metrology-expansion-valve','partition'] },
      { text: '理想态示意 · 代表性粒子路径', position: [right.position.x, 2.05, .1],inspectNode:'gas-right' }
    ];
    return { update(p, t) {
      const q = state(m, p, t), progress = clamp(q.progress), lift = stroke * smooth(progress / .18);
      partition.visible = true; partition.position.set(0, 1.25 + lift, 0);
      valve.visible = true;
      A.setRod(stem, [0, .34 + lift, 0], [0, 1.12, 0]);
      if (drive) drive.rotation.y = TAU * lift / lead;
      particles.forEach((particle, i) => {
        if (!particle.transfer || progress <= particle.start) reflected(particle.initial, particle.velocity, progress, boundsLeft, position);
        else if (progress >= particle.finish) reflected(particle.target, particle.velocity, progress - particle.finish, boundsRight, position);
        else {
          const amount = smooth((progress - particle.start) / (particle.finish - particle.start)), distance = amount * particle.cumulative.at(-1);
          let j = 1; while (j < particle.path.length - 1 && particle.cumulative[j] < distance) j++;
          const segment = particle.cumulative[j] - particle.cumulative[j - 1];
          position.copy(particle.path[j - 1]).lerp(particle.path[j], segment > 0 ? (distance - particle.cumulative[j - 1]) / segment : 0);
          if (position.x > -.20 && position.x < .20 && 1.25 + lift - .33 < position.y + radius) throw Error('Representative expansion transfer attempted before the knife gate cleared the aperture.');
        }
        matrix.makeTranslation(position.x, position.y, position.z); mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      root.userData.precisionExpansion.gateLift = lift;
      root.userData.precisionExpansion.referenceProgress = progress;
    } };
  }
  function entropy(root, m, p) {
    const hot = joint(root, 'body-hot'), cold = joint(root, 'body-cold'), bridge = joint(root, 'contact-bridge'), left = joint(root, 'gas-left'), right = joint(root, 'gas-right');
    const contact = p.mode === 'contact'; hot.visible = cold.visible = bridge.visible = contact; left.visible = right.visible = !contact;
    const partition = optional(root, 'partition');
    const valve = optional(root, 'metrology-expansion-valve');
    if (valve) valve.visible = !contact;
    if (partition) partition.visible = !contact;
    if (contact) {
      root.userData.precisionAnnotations=[{text:'有限热体 1',position:[-1.3,1.4,0],inspectNode:'body-hot'},{text:'热接触通道',position:[0,1.25,.49],inspectNode:'contact-bridge'},{text:'有限热体 2',position:[1.3,1.4,0],inspectNode:'body-cold'}];
      const a = ensemble(28, C.red, [-1.3, 1.25, 0], .64, null, 23), b = ensemble(28, C.blue, [1.3, 1.25, 0], .64, null, 67), flow = Array.from({ length: 8 }, () => ball(.025, C.amber));
      return { update(p, t) {
        const q = state(m, p, t), dir = Math.sign(q.T1 - q.T2);
        recolor(hot, temperatureColor(q.T1)); recolor(cold, temperatureColor(q.T2));
        a.update(t, gasSigma(q.T1)); b.update(t, gasSigma(q.T2));
        flow.forEach((o, i) => { o.visible = q.progress < 1 && Math.abs(q.T1 - q.T2) > .01; point(o, [dir * (-.34 + .68 * mod(t * .7 + i / flow.length)), 1.25, .49]); });
      } };
    }
    if (valve && metadata(root, 'metrologyExpansionBulkLength', null) !== null) return configuredExpansion(root, m, p, left, right, partition, valve);
    // The reference-state interpolation is intentionally not a transient-flow claim.
    // Particles occupy the source adapter's V(u)/Vf, with no interpenetrating walls.
    const gas = ensemble(Math.round(24 + p.n1 * 12), C.teal, [0, 0, 0], .7, null, 124);
    if (partition) partition.position.x = -2.42 + 4.84 / p.ratio;
    let partitionHalfThickness = 0;
    partition?.traverse(o => {
      if (o.isMesh && o.name.startsWith('Removable_partition')) {
        const bounds = new T.Box3().setFromObject(o);
        partitionHalfThickness = (bounds.max.x - bounds.min.x) / 2;
      }
    });
    return { update(p, t) {
      const q = state(m, p, t), xmax = -2.42 + 4.84 * q.volumeFraction;
      if (partition) { partition.visible = q.progress === 0; }
      const passage = (position, velocity) => {
        if (Math.abs(position.x) >= .19) return;
        const y = position.y - 1.25, z = position.z, radius = Math.hypot(y, z);
        if (radius <= .19) return;
        const ny = y / radius, nz = z / radius, outward = velocity.y * ny + velocity.z * nz;
        position.y = 1.25 + ny * .19; position.z = nz * .19;
        if (outward > 0) { velocity.y -= 2 * outward * ny; velocity.z -= 2 * outward * nz; }
      };
      const accessibleMax = xmax - (q.progress === 0 ? partitionHalfThickness : 0);
      gas.update(t, gasSigma(q.T1), null, Infinity, null, [[-2.42, accessibleMax], [.62, 1.9], [-.68, .68]], passage);
    } };
  }
  return {
    'harmonic-motion': horizontal,
    'oscillator-energy': energy,
    'beat-lissajous': beat,
    'damped-oscillator': horizontal,
    'forced-resonance': horizontal,
    'travelling-wave': string,
    'standing-wave': string,
    'wave-interference': interference,
    'acoustic-doppler': doppler,
    'slit-diffraction': diffraction,
    'thin-film': film,
    'polarization': polarization,
    'thin-lens': thinLens,
    'ideal-gas': idealGas,
    'maxwell-speeds': maxwell,
    'thermodynamic-paths': paths,
    'carnot-cycle': carnot,
    'entropy-processes': entropy
  };
}

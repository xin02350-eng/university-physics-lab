/* Mathematical coordinates for the three one-dimensional quantum exhibits.
 * The coefficients below mirror the authored field adapters. They describe
 * those fields; they never rescale, normalize, or replace a wavefunction. */
export function finishProbabilityCoordinates(A, root, model, params, animation) {
  const id = model.id;
  if (!['matter-wave-uncertainty', 'infinite-well', 'quantum-tunneling'].includes(id)) return animation;
  const T = A.T, group = new T.Group(), textures = [], labels = [];
  let host = document.querySelector('#sculpture-host');
  const english = () => window.PhysicsLocale?.locale === 'en';
  const tr = (zh, en) => english() ? en : zh;
  const number = x => {
    if (x === 0) return '0';
    const a = Math.abs(x);
    return (a >= 10000 || a < .001 ? x.toExponential(2) : Number(x.toPrecision(3)).toString()).replace('-', '−');
  };
  const ink = '#29473f', amber = '#85612f', blue = '#3e6f9b';
  group.name = 'probability-coordinate-readouts';
  group.userData.ignoreForSubjectFraming = true;
  group.userData.noAO = true;
  A.dynamic.add(group);
  // These old etched asset captions refer to obsolete coordinate conventions.
  // In particular, the barrier's origin is its left interface, not its centre.
  root.traverse(o => {
    if (/^(Complex[ _]coordinates|Well[ _]boundary[ _]condition|Barrier[ _]interface[ _]coordinate|Incident[ _]channel|Transmitted[ _]channel)(?:[_. ]|$)/i.test(o.name)) o.visible = false;
  });
  const protect = o => {
    o.castShadow = o.receiveShadow = false;
    o.userData.noAO = true;
    o.userData.ignoreForSubjectFraming = true;
    return o;
  };
  const lineMaterial = color => new T.LineBasicMaterial({color, toneMapped: false});
  const axisMaterial = lineMaterial(ink), energyMaterial = lineMaterial(amber), sigmaMaterial = lineMaterial(blue);
  function line(points, material = axisMaterial, name = 'probability-coordinate-line') {
    const geometry = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)));
    const o = protect(new T.Line(geometry, material)); o.name = name; group.add(o); return o;
  }
  function positionLine(o, points) {
    const a = o.geometry.attributes.position;
    points.forEach((p, i) => a.setXYZ(i, ...p)); a.needsUpdate = true; o.geometry.computeBoundingSphere();
  }
  function textLabel(name, point, width, height, color = ink) {
    const canvas = document.createElement('canvas'); canvas.width = Math.round(128 * width / height); canvas.height = 128;
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; textures.push(texture);
    const mat = new T.SpriteMaterial({map: texture, transparent: true, depthWrite: false, toneMapped: false});
    const sprite = protect(new T.Sprite(mat)); sprite.name = name; sprite.position.set(...point); sprite.scale.set(width, height, 1); group.add(sprite);
    const spec = {canvas, texture, sprite, color, last: ''}; labels.push(spec); return spec;
  }
  function print(label, value) {
    if (label.last === value) return; label.last = value;
    const c = label.canvas.getContext('2d'), width = label.canvas.width; c.clearRect(0, 0, width, 128);
    c.font = '600 82px Segoe UI, Microsoft YaHei, sans-serif';
    const printWidth = Math.min(width - 12, c.measureText(value).width + 28);
    c.fillStyle = '#f0f2ed'; c.fillRect((width - printWidth) / 2, 8, printWidth, 112);
    c.fillStyle = label.color; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(value, width / 2, 67, width - 20); label.texture.needsUpdate = true;
  }
  const base = id === 'matter-wave-uncertainty' ? .6 : id === 'infinite-well' ? .4 : .42;
  const halfDomain = id === 'quantum-tunneling' ? 2.7 : 2.5, front = .99;
  line([[-halfDomain, base, front], [halfDomain, base, front]], axisMaterial, 'probability-position-axis');
  const xTicks = Array.from({length: 5}, (_, i) => {
    const x = -halfDomain + 2 * halfDomain * i / 4;
    line([[x, base, front], [x, base, front + .075]], axisMaterial, 'probability-position-tick');
    return textLabel('probability-position-value', [x, Math.max(.34, base - .13), front + .11], .59, .135);
  });
  const xTitle = textLabel('probability-position-title', [0, Math.max(.34, base - .30), 1.4], 1.30, .135);
  const densityMax = id === 'matter-wave-uncertainty' ? 1.7 : id === 'infinite-well' ? 2.6 : 2.2;
  const yAxisX = id === 'infinite-well' ? -2.5 : -halfDomain - .08;
  const yAxisZ = id === 'infinite-well' ? .82 : front;
  line([[yAxisX, base, yAxisZ], [yAxisX, base + densityMax, yAxisZ]], axisMaterial, 'probability-density-axis');
  const ySteps = id === 'matter-wave-uncertainty' ? 2 : 4;
  const yTicks = Array.from({length: ySteps + 1}, (_, i) => {
    const y = base + densityMax * i / ySteps;
    line([[yAxisX, y, yAxisZ], [yAxisX + .075, y, yAxisZ]], axisMaterial, 'probability-density-tick');
    return textLabel('probability-density-value', [yAxisX + (id === 'infinite-well' ? .22 : -.17), y - (id === 'matter-wave-uncertainty' && i === ySteps ? .075 : 0), yAxisZ], .36, .13);
  });
  const yTitle = textLabel('probability-density-title', [yAxisX + .77, base + densityMax - .12, yAxisZ], 1.38, .16);
  // The explanatory legend is typography in the viewer margin. It therefore
  // remains readable at every orbit angle without enlarging camera bounds or
  // introducing a solid plate that covers a small transmitted field.
  const legend = document.createElement('div'); legend.className = 'probability-coordinate-legend';
  legend.setAttribute('role', 'note');
  legend.style.cssText = 'position:relative;min-width:0;max-width:100%;padding:9px 14px 8px;background:#f1f3ed;border-top:1px solid #c7d0c6;color:#29473f;font:12px/1.45 Segoe UI,Microsoft YaHei,sans-serif;box-sizing:border-box;overflow-wrap:anywhere;';
  const legendRows = Array.from({length: 3}, (_, i) => { const row = document.createElement('div'); row.style.cssText = i === 0 ? 'font-weight:600;' : ''; legend.append(row); return row; });
  const phaseRow = document.createElement('div'); phaseRow.style.cssText = 'display:flex;align-items:center;gap:10px;margin-top:4px;flex-wrap:wrap;'; legend.append(phaseRow);
  const phaseTitle = document.createElement('span'); phaseTitle.style.cssText = 'white-space:nowrap;'; phaseRow.append(phaseTitle);
  const phaseScale = document.createElement('div'); phaseScale.style.cssText = 'width:220px;max-width:55%;display:flex;flex-direction:column;'; phaseRow.append(phaseScale);
  const phaseBand = document.createElement('div'), phaseNumbers = document.createElement('div');
  const phaseColors = Array.from({length: 65}, (_, i) => new T.Color().setHSL(i / 64, .64, .39).getStyle() + ' ' + (100 * i / 64) + '%');
  phaseBand.style.cssText = 'height:6px;background:linear-gradient(to right,' + phaseColors.join(',') + ');'; phaseScale.append(phaseBand);
  phaseNumbers.style.cssText = 'display:flex;justify-content:space-between;font-size:10px;line-height:1.25;';
  ['0', 'π/2', 'π', '3π/2', '2π'].forEach(value => { const label = document.createElement('span'); label.textContent = value; phaseNumbers.append(label); }); phaseScale.append(phaseNumbers);
  const depthNote = document.createElement('span'); phaseRow.append(depthNote);
  const visibilityObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => { legend.hidden = !!host?.hidden; }) : null;
  const mountLegend = target => {
    const wrap = target?.closest('.scene-wrap');
    if (wrap && wrap.nextElementSibling !== legend) wrap.after(legend);
    host = target || host; legend.hidden = !!host?.hidden;
    visibilityObserver?.disconnect();
    if (host) visibilityObserver?.observe(host, {attributes: true, attributeFilter: ['hidden']});
  };
  mountLegend(host);
  let legendKey = '', currentLegendRows = [];
  function drawLegend(rows) {
    const key = rows.join('/') + '/' + english(); if (key === legendKey) return; legendKey = key;
    currentLegendRows = rows;
    rows.forEach((value, i) => { legendRows[i].textContent = value; });
    phaseTitle.textContent = tr('色相 = arg ψ', 'Hue = arg ψ'); depthNote.textContent = tr('曲面纵深仅作延展显示', 'Surface depth is illustrative extrusion');
    legend.setAttribute('aria-label', rows.join('；') + '；' + phaseTitle.textContent + '；' + depthNote.textContent);
  }
  let sigmaTicks, interfaces, energyTicks, energyTitle;
  if (id === 'matter-wave-uncertainty') sigmaTicks = [-1, 1].map(() => line([[0, base, front], [0, base, front + .12]], sigmaMaterial, 'probability-sigma-position-tick'));
  if (id === 'quantum-tunneling') {
    interfaces = [0, 1].map(() => ({line: line([[0, base, front], [0, base, front + .16]], energyMaterial, 'probability-barrier-interface-tick'), label: textLabel('probability-barrier-interface-value', [0, Math.max(.34, base - .13), front + .11], .22, .135, amber)}));
    const ex = 2.78;
    line([[ex, .4, .85], [ex, 2.7, .85]], energyMaterial, 'probability-energy-axis');
    energyTicks = [0, .5, 1].map(f => {
      line([[ex - .06, .4 + 2.3 * f, .85], [ex, .4 + 2.3 * f, .85]], energyMaterial, 'probability-energy-tick');
      return textLabel('probability-energy-value', [ex + .20, .4 + 2.3 * f - (f === 1 ? .075 : 0), .85], .36, .13, amber);
    });
    energyTitle = textLabel('probability-energy-title', [2.30, 2.50, .85], 1.25, .16, amber);
  }
  root.addEventListener('removed', () => {
    textures.forEach(t => t.dispose());
    visibilityObserver?.disconnect();
    legend.remove();
    if (host?.dataset.probabilityCoordinateKind === id) { delete host.dataset.probabilityCoordinateKind; delete host.dataset.probabilityCoordinates; }
  });
  const baseUpdate = animation.update.bind(animation);
  animation.update = (p, t) => {
    baseUpdate(p, t);
    const q = root.userData.precisionPhysics || {}, metrics = model.compute(p, t).metrics.map(x => x.value);
    const report = {kind: id, time: t, locale: english() ? 'en' : 'zh', xUnit: 'nm', depthIsIllustrative: true, phaseQuantity: 'arg ψ'};
    print(xTitle, id === 'matter-wave-uncertainty' ? tr('x / nm · 随质心', 'x / nm · comoving') : 'x / nm');
    if (id === 'matter-wave-uncertainty') {
      const sigma = metrics[1], span = Math.max(5 * params.sigma, 3 * sigma), scale = 2.5 / span;
      const peak0 = 1 / (Math.sqrt(2 * Math.PI) * params.sigma), peak = 1 / (Math.sqrt(2 * Math.PI) * sigma);
      xTicks.forEach((label, i) => print(label, number(-span + 2 * span * i / 4)));
      yTicks.forEach((label, i) => print(label, number(peak0 * i / 2)));
      print(yTitle, '|ψ|² / nm⁻¹');
      [-1, 1].forEach((sign, i) => positionLine(sigmaTicks[i], [[sign * sigma * scale, base, front], [sign * sigma * scale, base, front + .12]]));
      drawLegend([
        tr('随质心的概率密度 / nm⁻¹ · 全空间积分 = 1', 'Comoving probability density / nm⁻¹ · full-space integral = 1') + '     σ = ' + number(sigma) + ' nm',
        tr('绿面：当前 |ψ|²；赭线：初态；蓝标：±σ', 'Green: current |ψ|²; ochre: initial state; blue ticks: ±σ') + '     t = ' + number(t) + ' fs',
        q.carrierResolved ? tr('横轴随 σ 自动缩放；峰值随展宽降低；色带半宽 ∝ |ψ|', 'x scale adapts to σ; peak falls as it spreads; band half-width ∝ |ψ|') : tr('横轴随 σ 自动缩放；峰值随展宽降低；载波未解析，相位带已隐藏', 'x scale adapts to σ; density peak falls; unresolved carrier phase band is hidden')
      ]);
      Object.assign(report, {xHalfWidthNm: span, worldUnitsPerNm: scale, densityUnit: 'nm⁻¹', densityWorldBaseline: base, worldUnitsPerDensity: 1.7 / peak0, densityPeakPerNm: peak, densityPeakWorldY: base + 1.7 * params.sigma / sigma, sigmaNm: sigma, xTicksNm: [-span, -span / 2, 0, span / 2, span], yTicksPerNm: [0, peak0 / 2, peak0], initialReference: '|ψ(x,0)|²', carrierResolved: q.carrierResolved});
    } else if (id === 'infinite-well') {
      xTicks.forEach((label, i) => print(label, i === 4 ? 'L=' + number(p.width) : number(p.width * i / 4)));
      yTicks.forEach((label, i) => print(label, number(i / p.width)));
      print(yTitle, '|ψ|² / nm⁻¹');
      drawLegend([
        tr('硬壁势阱 · 密度 / nm⁻¹ · 阱内概率积分 = 1', 'Hard-wall well · density / nm⁻¹ · probability integral = 1') + '     L = ' + number(p.width) + ' nm',
        tr('绿面：叠加态 |ψ|²；蓝线：低态本征密度', 'Green: superposed |ψ|²; blue: lower-state density') + '     t = ' + number(t) + ' fs',
        tr('阱壁 x = 0, L：ψ = 0；色带半宽 ∝ |ψ|', 'Walls x = 0, L: ψ = 0; band half-width ∝ |ψ|')
      ]);
      Object.assign(report, {xOriginWorld: -2.5, xRightWallWorld: 2.5, widthNm: p.width, worldUnitsPerNm: 5 / p.width, densityUnit: 'nm⁻¹', densityWorldBaseline: base, worldUnitsPerDensity: .65 * p.width, xTicksNm: [0, .25, .5, .75, 1].map(x => x * p.width), yTicksPerNm: [0, 1, 2, 3, 4].map(x => x / p.width), boundaryCondition: 'ψ(0)=ψ(L)=0', probabilityIntegral: 1});
    } else {
      const visualWidth = .4 + 1.6 * (p.width - .05) / 1.95, scale = visualWidth / p.width, left = -visualWidth / 2;
      const maxEnergy = Math.max(p.height, p.energy), xValues = xTicks.map((label, i) => (-halfDomain + 2 * halfDomain * i / 4 - left) / scale);
      const transmittedHeightWorld = .55 * metrics[0], displayResolutionHeightWorld = .003;
      const transmittedHeightUnresolved = transmittedHeightWorld < displayResolutionHeightWorld;
      // The centre tick is omitted to keep the two nearby interface labels
      // readable for the narrowest barrier. The outer domain ticks retain nm.
      xTicks.forEach((label, i) => { label.sprite.visible = i === 0 || i === 4; print(label, number(xValues[i])); });
      interfaces.forEach((item, i) => { const x = left + i * visualWidth; positionLine(item.line, [[x, base, front], [x, base, front + .16]]); item.label.sprite.position.x = x; print(item.label, i ? 'a' : '0'); });
      yTicks.forEach((label, i) => print(label, String(i))); print(yTitle, '|ψ / Aᵢₙ|²');
      energyTicks.forEach((label, i) => print(label, number(maxEnergy * i / 2))); print(energyTitle, tr('能量 / eV', 'Energy / eV'));
      drawLegend([
        tr('散射态相对强度（无量纲）· 入射振幅 Aᵢₙ = 1', 'Dimensionless scattering intensity · incident Aᵢₙ = 1') + '     a = ' + number(p.width) + ' nm',
        'E = ' + number(p.energy) + ' eV     U₀ = ' + number(p.height) + ' eV     T = ' + number(metrics[0]) + '     R = ' + number(metrics[1]) + tr('（通量比）', ' (flux ratios)'),
        transmittedHeightUnresolved ? tr('三域同尺度；透射高度低于图示分辨率，以 T 读数为准；色相仅表示相位，不表示穿越时间', 'Shared scale; transmitted height is below display resolution: use T. Hue is phase, not a traversal clock.') : tr('三域共用振幅尺度；示意相位不表示穿越时间', 'Shared amplitude scale; phase is not a traversal clock')
      ]);
      Object.assign(report, {xOriginWorld: left, xRightInterfaceWorld: -left, widthNm: p.width, worldUnitsPerNm: scale, intensityUnit: 'dimensionless', intensityWorldBaseline: base, worldUnitsPerIntensity: .55, incidentAmplitude: 1, normalizedProbabilityState: false, energyWorldBaseline: .4, worldUnitsPerEV: 2.3 / maxEnergy, energyTicksEV: [0, maxEnergy / 2, maxEnergy], interfaceLabels: ['0', 'a'], xEndpointNm: [xValues[0], xValues[4]], transmission: metrics[0], transmissionText: number(metrics[0]), reflection: metrics[1], transmittedHeightWorld, transmittedHeightUnresolved, displayResolutionHeightWorld, phaseTime: 'schematic common phase, not traversal time'});
    }
    report.legendRows = currentLegendRows;
    report.phaseLegend = true;
    report.phaseStopsRadians = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2, 2 * Math.PI];
    report.text = {xTitle: xTitle.last, yTitle: yTitle.last, xTicks: xTicks.filter(s => s.sprite.visible).map(s => s.last), yTicks: yTicks.map(s => s.last), legend: currentLegendRows, phase: phaseTitle.textContent, depth: depthNote.textContent};
    root.userData.probabilityCoordinates = report;
    if (host) { host.dataset.probabilityCoordinateKind = id; host.dataset.probabilityCoordinates = JSON.stringify(report); }
  };
  const previousMount = animation.mountPanel?.bind(animation);
  animation.mountPanel = target => { previousMount?.(target); mountLegend(target); };
  return animation;
}

(function () {
  'use strict';
  const all = window.PHYSICS_MODELS = window.PHYSICS_MODELS || [];
  const PI = Math.PI, TAU = 2 * PI, R = 8.314462618, KB = 1.380649e-23;
  const C = { mint: '#75e0ca', blue: '#80b7ef', amber: '#edc38c', pink: '#d99bb8', ink: '#10171b', faint: '#35474e', white: '#e5ecee' };
  const num = (key, label, unit, min, max, step, value) => ({ key, label, unit, min, max, step, value });
  const opt = (key, label, value, options) => ({ key, label, value, options: options.map(x => ({ value: x[0], label: x[1] })) });
  const preset = (name, description, values, steps, insight) => ({ name, description, values, steps, insight });
  const met = (label, value, unit) => ({ label, value, unit: unit || '' });
  const curve = (name, color, points) => ({ name, color, points });
  const sample = (a, b, f, n = 241) => Array.from({ length: n }, (_, i) => { const x = a + (b - a) * i / (n - 1); return [x, f(x)]; });
  const sinc = x => Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x;
  const near = (a, b, tol = 1e-8) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  function test(name, actual, expected, tol) { return { name, pass: Number.isFinite(actual) && near(actual, expected, tol), detail: `实际 ${actual.toPrecision(9)}；基准 ${expected.toPrecision(9)}` }; }
  function add(m) { m.timeScale = m.timeScale || 1; m.timeUnit = m.timeUnit || 's'; all.push(m); }
  function text(ctx, s, x, y, color = C.white, size = 12, align = 'left') { ctx.fillStyle = color; ctx.font = `${size}px Segoe UI`; ctx.textAlign = align; ctx.fillText(s, x, y); }
  function line(ctx, x1, y1, x2, y2, color = C.faint, width = 1) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  function dot(ctx, x, y, r, color) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = color; ctx.fill(); }
  function ring(ctx, x, y, r, color, width = 1) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  function arrow(ctx, x1, y1, x2, y2, color = C.mint) { line(ctx, x1, y1, x2, y2, color, 2); const a = Math.atan2(y2 - y1, x2 - x1); line(ctx, x2, y2, x2 - 8 * Math.cos(a - .45), y2 - 8 * Math.sin(a - .45), color, 2); line(ctx, x2, y2, x2 - 8 * Math.cos(a + .45), y2 - 8 * Math.sin(a + .45), color, 2); }
  function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function path(ctx, points, color, width = 2) { if (!points.length) return; ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]); points.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  function caption(ctx, w, title, sub) { text(ctx, title, 16, 25, C.white, 14); if (sub) text(ctx, sub, 16, 44, C.blue, 11); }
  function spring(ctx, x1, x2, y, amp = 10) { const p = [[x1, y], [x1 + 10, y]]; for (let i = 0; i < 20; i++) p.push([x1 + 10 + (x2 - x1 - 20) * i / 19, y + (i % 2 ? amp : -amp)]); p.push([x2 - 10, y], [x2, y]); path(ctx, p, C.blue); }
  function bar(ctx, x, y, w, h, fraction, color, label) { rect(ctx, x, y, w, h, C.faint); rect(ctx, x, y, w * Math.max(0, Math.min(1, fraction)), h, color); text(ctx, label, x, y - 7, color, 11); }
  function graph(ctx, x, y, w, h, points, xmin, xmax, ymin, ymax, color = C.mint) { line(ctx, x, y + h, x + w, y + h); line(ctx, x, y, x, y + h); path(ctx, points.map(p => [x + (p[0] - xmin) / (xmax - xmin) * w, y + h - (p[1] - ymin) / (ymax - ymin) * h]), color); }

  const harmonic = p => ({ omega: Math.sqrt(p.k / p.m), E: .5 * p.k * p.A * p.A });
  add({
    id: 'harmonic-motion', chapter: 9, title: '弹簧振子的相位', subtitle: 'HARMONIC MOTION',
    description: '改变质量、劲度与初相位，观察位置、速度及加速度之间的四分之一周期关系。',
    formula: 'ω = √(k/m)；x = A cos(ωt + φ)；v = −Aω sin(ωt + φ)；a = −ω²x',
    assumptions: ['水平理想弹簧，无摩擦且遵守胡克定律。', '质量集中在滑块；弹簧自身质量忽略；各曲线模式有各自明确的纵轴单位。'],
    explanation: '简谐运动的恢复力与位移成正比且方向相反，因而加速度始终指向平衡位置。固有角频率由劲度系数和质量决定，与振幅无关。位置达到极值时速度为零；通过平衡位置时速率最大。初相位只改变开始观察的时刻，不改变周期。可以切换位置、速度和加速度曲线，将动画中的运动方向与曲线斜率联系起来。',
    params: [num('m', '质量', 'kg', .1, 5, .1, 1), num('k', '劲度系数', 'N/m', 1, 80, 1, 16), num('A', '振幅', 'm', .02, .5, .01, .2), num('phi', '初相位', 'rad', -3.14, 3.14, .01, 0), opt('view', '曲线', 'x', [['x', '位移'], ['v', '速度'], ['a', '加速度']])],
    presets: [
      preset('从端点释放', '从最大伸长位置释放，寻找速度最大的时刻。', { m: 1, k: 16, A: .2, phi: 0, view: 'x' }, ['播放并观察首次通过平衡点。', '把曲线切换为速度。', '比较端点和中点的速度。'], '经过四分之一周期后到达平衡点，速率为 Aω。'),
      preset('质量加四倍', '比较较重滑块的周期。', { m: 4, k: 16, A: .2, phi: 0, view: 'v' }, ['记录显示的周期。', '将质量从 4 kg 改为 1 kg。', '比较两次周期和最大速率。'], '质量加四倍，周期加倍；同振幅下最大速率减半。'),
      preset('从平衡点出发', '用初相位选择开始的运动状态。', { m: .5, k: 8, A: .3, phi: 1.57, view: 'a' }, ['将时间归零。', '观察加速度接近零时的运动。', '将初相位改为 0 并比较。'], '初相位约为 π/2 时起点接近平衡位置，速度指向负方向。')
    ],
    compute(p, t = 0) { const q = harmonic(p), T = TAU / q.omega, f = { x: u => p.A * Math.cos(q.omega * u + p.phi), v: u => -p.A * q.omega * Math.sin(q.omega * u + p.phi), a: u => -p.A * q.omega ** 2 * Math.cos(q.omega * u + p.phi) }; const units = { x: 'm', v: 'm/s', a: 'm/s²' }; return { metrics: [met('周期', T, 's'), met('角频率', q.omega, 'rad/s'), met('当前位移', f.x(t), 'm'), met('当前速度', f.v(t), 'm/s')], xLabel: '时间 t / s', yLabel: `${p.view} / ${units[p.view]}`, series: [curve(p.view + '(t)', C.mint, sample(0, 3 * T, f[p.view]))] }; },
    draw(ctx, w, h, p, t) { const q = harmonic(p), x = p.A * Math.cos(q.omega * t + p.phi), v = -p.A * q.omega * Math.sin(q.omega * t + p.phi), cx = w * .6 + x / .5 * w * .19, y = h * .53; caption(ctx, w, '恢复力始终指向平衡点', '绿色滑块 · 蓝色弹簧 · 琥珀色速度'); rect(ctx, 20, y - 32, 8, 64, C.faint); line(ctx, 22, y + 28, w - 20, y + 28); line(ctx, w * .6, y - 38, w * .6, y + 40, C.faint); spring(ctx, 28, cx - 19, y); rect(ctx, cx - 19, y - 22, 38, 44, C.mint); arrow(ctx, cx, y - 39, cx + v / (p.A * q.omega) * 42, y - 39, C.amber); text(ctx, 'x = 0', w * .6, y + 56, C.blue, 11, 'center'); text(ctx, `x = ${x.toFixed(3)} m`, 20, h - 24, C.mint); },
    validate() { return [test('m=1 kg, k=4π² N/m 的周期为 1 s', TAU / Math.sqrt(4 * PI * PI), 1), test('端点速度为零', -2 * Math.sin(0), 0)]; }
  });

  add({
    id: 'oscillator-energy', chapter: 9, title: '振动的能量交换', subtitle: 'ENERGY IN PHASE SPACE',
    description: '在位置空间与相空间中同时研究动能、势能和振幅。',
    formula: 'E = ½kA²；U = ½kx²；K = ½mv²；v²/ω² + x² = A²',
    assumptions: ['一维无阻尼简谐振动，势能零点在平衡点。', '相图横轴 x、纵轴 v；能量曲线统一以焦耳为单位。'],
    explanation: '弹簧振子的总机械能在运动中保持不变，却不断在弹性势能与动能之间转换。位移达到振幅时全部能量储存在弹簧中；通过平衡点时全部转化为动能。相图中的轨迹为椭圆，每一点给出系统的位置和速度状态。能量与振幅的平方成正比，因此将振幅加倍需要四倍能量。改变质量会改变速度尺度而不改变给定振幅下的总能量。',
    params: [num('m', '质量', 'kg', .1, 5, .1, 1), num('k', '劲度系数', 'N/m', 1, 80, 1, 20), num('A', '振幅', 'm', .02, .5, .01, .2)],
    presets: [
      preset('能量接力', '跟踪一个周期内动能与势能的交替。', { m: 1, k: 20, A: .2 }, ['播放一个周期。', '在相图最左或最右端暂停。', '到相图上下端再次暂停。'], '相图左右端势能最大，上下端动能最大，总能量恒定。'),
      preset('振幅翻倍', '验证能量对振幅的平方依赖。', { m: 1, k: 20, A: .4 }, ['记录总机械能。', '将振幅改为 0.2 m。', '比较两次总能量。'], '振幅从 0.2 m 增至 0.4 m，总能量由 0.4 J 增至 1.6 J。'),
      preset('重物慢振', '观察质量对能量和相图的不同影响。', { m: 4, k: 20, A: .3 }, ['记录总能量与最大速度。', '将质量改为 1 kg。', '比较周期与相图速度标尺。'], '总能量不变，质量降为四分之一时最大速度加倍。')
    ],
    compute(p, t = 0) { const q = harmonic(p), T = TAU / q.omega; return { metrics: [met('总机械能', q.E, 'J'), met('动能', q.E * Math.sin(q.omega * t) ** 2, 'J'), met('势能', q.E * Math.cos(q.omega * t) ** 2, 'J'), met('最大速率', p.A * q.omega, 'm/s')], xLabel: '时间 t / s', yLabel: '能量 / J', series: [curve('势能 U', C.blue, sample(0, 2 * T, u => q.E * Math.cos(q.omega * u) ** 2)), curve('动能 K', C.amber, sample(0, 2 * T, u => q.E * Math.sin(q.omega * u) ** 2)), curve('总能量 E', C.mint, sample(0, 2 * T, () => q.E))] }; },
    draw(ctx, w, h, p, t) { const q = harmonic(p), a = q.omega * t, cx = w * .5, cy = h * .46, rx = w * .31, ry = h * .21; caption(ctx, w, '相空间中的等能椭圆', `x 标尺 ±${p.A.toFixed(2)} m · v 标尺 ±${(p.A * q.omega).toFixed(2)} m/s`); line(ctx, cx - rx - 16, cy, cx + rx + 16, cy); line(ctx, cx, cy - ry - 14, cx, cy + ry + 14); path(ctx, sample(0, TAU, u => u).map(z => [cx + rx * Math.cos(z[0]), cy + ry * Math.sin(z[0])]), C.mint); dot(ctx, cx + rx * Math.cos(a), cy + ry * Math.sin(a), 7, C.amber); text(ctx, 'x', cx + rx + 18, cy - 4, C.blue); text(ctx, 'v', cx + 8, cy - ry - 10, C.blue); bar(ctx, 22, h - 64, w - 44, 12, Math.sin(a) ** 2, C.amber, '动能 K'); bar(ctx, 22, h - 26, w - 44, 12, Math.cos(a) ** 2, C.blue, '势能 U'); },
    validate() { const p = { m: 2, k: 8, A: .5 }, q = harmonic(p), a = .73, x = p.A * Math.cos(a), v = -p.A * q.omega * Math.sin(a); return [test('任意相位下 K+U=E', .5 * p.m * v * v + .5 * p.k * x * x, 1), test('振幅加倍使能量四倍', harmonic({ ...p, A: 1 }).E / q.E, 4)]; }
  });

  add({
    id: 'beat-lissajous', chapter: 9, title: '拍与李萨如图', subtitle: 'SUPERPOSITION & LISSAJOUS',
    description: '切换同向叠加和垂直合成，比较频差包络与频率比闭合轨迹。',
    formula: 'x₁ = A cos(2πf₁t)；x₂ = A cos(2πf₂t + φ)；f拍 = |f₁−f₂|',
    assumptions: ['两个线性独立、等振幅、相干的简谐运动。', '拍模式显示 x₁+x₂；李萨如模式显示参数轨迹 (x₁,x₂)。'],
    explanation: '两个频率接近的同向振动相加时，快振动外有一个缓慢起伏的包络，这就是拍。每秒强度极大出现的次数等于两频率之差，而带符号包络本身有不同的周期。若两个振动相互垂直，时间成为参数，得到李萨如图。频率比为有理数时轨迹闭合，初相位决定轨迹的形状和方向。等频、相差四分之一周期时可以得到圆形轨迹。',
    params: [num('A', '单个振幅', 'm', .05, 1, .05, .5), num('f1', '频率 f₁', 'Hz', .5, 5, .1, 2), num('f2', '频率 f₂', 'Hz', .5, 5, .1, 2.2), num('phi', '相位差', 'rad', 0, 6.28, .01, 0), opt('mode', '合成方向', 'beat', [['beat', '同向：拍'], ['lissajous', '垂直：李萨如']])],
    presets: [
      preset('听得见的频差', '2 Hz 和 2.2 Hz 形成缓慢的拍。', { A: .5, f1: 2, f2: 2.2, phi: 0, mode: 'beat' }, ['观察包络连续两个最大值。', '记录时间间隔。', '把 f₂ 改为 2.4 Hz。'], '频差从 0.2 Hz 增至 0.4 Hz，拍周期从 5 s 缩为 2.5 s。'),
      preset('等频圆轨迹', '等频且相差 π/2 的垂直振动。', { A: .5, f1: 1, f2: 1, phi: 1.57, mode: 'lissajous' }, ['观察轨迹是否近似圆。', '将相位差改为 0。', '再改为 3.14 rad。'], '相位差为 0 或 π 时圆退化为方向不同的直线。'),
      preset('一比二闭合图', '研究简单有理频率比的图形。', { A: .7, f1: 1, f2: 2, phi: 0, mode: 'lissajous' }, ['沿亮点运动追踪闭合轨迹。', '把 f₂ 改为 2.1 Hz。', '改变相位差并比较交叉位置。'], '频率比改变后短时间内的轨迹不再重复原来的简单闭合形状。')
    ],
    compute(p) { const df = Math.abs(p.f1 - p.f2), dur = df > .01 ? Math.min(20, 2 / df) : 4 / p.f1; const sum = t => p.A * (Math.cos(TAU * p.f1 * t) + Math.cos(TAU * p.f2 * t + p.phi)); return { metrics: [met('拍频', df, 'Hz'), met('频率比 f₂/f₁', p.f2 / p.f1), met('最大合成振幅上界', 2 * p.A, 'm')], xLabel: p.mode === 'beat' ? '时间 t / s' : '水平位移 x₁ / m', yLabel: p.mode === 'beat' ? '合位移 / m' : '竖直位移 x₂ / m', series: p.mode === 'beat' ? [curve('合振动', C.mint, sample(0, dur, sum, 400)), curve('正包络', C.amber, sample(0, dur, t => 2 * p.A * Math.abs(Math.cos(PI * (p.f1 - p.f2) * t - p.phi / 2)))), curve('负包络', C.amber, sample(0, dur, t => -2 * p.A * Math.abs(Math.cos(PI * (p.f1 - p.f2) * t - p.phi / 2))))] : [curve('参数轨迹', C.mint, sample(0, 4 / Math.min(p.f1, p.f2), t => t, 400).map(z => [p.A * Math.cos(TAU * p.f1 * z[0]), p.A * Math.cos(TAU * p.f2 * z[0] + p.phi)]))] }; },
    draw(ctx, w, h, p, t) { caption(ctx, w, p.mode === 'beat' ? '同向振动：缓慢起伏的包络' : '垂直振动：频率比决定轨迹', '相干振动的线性合成'); if (p.mode === 'lissajous') { const cx = w / 2, cy = h * .57, s = Math.min(w * .34, h * .31); line(ctx, cx - s - 12, cy, cx + s + 12, cy); line(ctx, cx, cy - s - 12, cx, cy + s + 12); path(ctx, sample(0, 4 / Math.min(p.f1, p.f2), u => u, 400).map(z => [cx + s * Math.cos(TAU * p.f1 * z[0]), cy - s * Math.cos(TAU * p.f2 * z[0] + p.phi)]), C.mint); dot(ctx, cx + s * Math.cos(TAU * p.f1 * t), cy - s * Math.cos(TAU * p.f2 * t + p.phi), 7, C.amber); } else { const base = h * .6, span = w - 40, amp = h * .23; line(ctx, 20, base, w - 20, base); const dur = 6 / Math.min(p.f1, p.f2); path(ctx, sample(0, dur, u => u, 300).map(z => [20 + z[0] / dur * span, base - amp / 2 * (Math.cos(TAU * p.f1 * (z[0] + t)) + Math.cos(TAU * p.f2 * (z[0] + t) + p.phi))]), C.mint); text(ctx, `拍频 ${Math.abs(p.f2 - p.f1).toFixed(2)} Hz`, 20, h - 18, C.amber); } },
    validate() { return [test('2 Hz 与 2.2 Hz 的拍频', Math.abs(2 - 2.2), .2), test('等频 π/2 垂直振动半径平方恒定', Math.cos(.73) ** 2 + Math.cos(.73 + PI / 2) ** 2, 1)]; }
  });

  function dampedState(p, t) { const w0 = Math.sqrt(p.k / p.m), b = p.b / (2 * p.m), d = b * b - w0 * w0; let x, v; if (Math.abs(d) < 1e-10) { x = p.A * (1 + b * t) * Math.exp(-b * t); v = -p.A * b * b * t * Math.exp(-b * t); } else if (d < 0) { const wd = Math.sqrt(-d); x = p.A * Math.exp(-b * t) * (Math.cos(wd * t) + b / wd * Math.sin(wd * t)); v = -p.A * Math.exp(-b * t) * w0 * w0 / wd * Math.sin(wd * t); } else { const s = Math.sqrt(d), r1 = -b + s, r2 = -b - s; x = p.A * (-r2 * Math.exp(r1 * t) + r1 * Math.exp(r2 * t)) / (r1 - r2); v = p.A * r1 * r2 * (Math.exp(r2 * t) - Math.exp(r1 * t)) / (r1 - r2); } return { x, v, w0, b, E: .5 * p.k * x * x + .5 * p.m * v * v }; }
  add({
    id: 'damped-oscillator', chapter: 9, title: '阻尼的三种状态', subtitle: 'DAMPING REGIMES',
    description: '由同一初始伸长静止释放，跨越欠阻尼、临界阻尼和过阻尼。',
    formula: 'mẍ + bẋ + kx = 0；β = b/(2m)；b临界 = 2√(mk)；dE/dt = −bv²',
    assumptions: ['黏性阻力与速度成正比；无外驱动力。', '初始条件 x(0)=A，v(0)=0；精确分段解处理三种阻尼状态。'],
    explanation: '阻尼将机械能逐渐转化为环境内能。阻力较小时振子仍往复运动，但振幅随时间衰减；临界阻尼是振荡与不振荡的分界；过阻尼时两个指数衰减共同决定回归过程，增大阻力反而可能使回到平衡的后期过程更慢。这里保持初始位移和初始速度相同，避免把不同初始条件误判为阻尼效应。能量减少的瞬时速率等于阻力耗散功率。',
    params: [num('m', '质量', 'kg', .2, 4, .1, 1), num('k', '劲度系数', 'N/m', 1, 40, 1, 16), num('b', '阻尼系数', 'N·s/m', 0, 30, .1, 1), num('A', '初始伸长', 'm', .05, .5, .01, .3)],
    presets: [
      preset('欠阻尼', '弱阻力下观察过零和振幅衰减。', { m: 1, k: 16, b: 1, A: .3 }, ['播放并观察多次过零。', '记录阻尼比。', '把阻尼提高到 8 N·s/m。'], '阻尼比从 0.125 升至 1 后，振子不再越过平衡点。'),
      preset('临界回归', '从静止释放并观察临界回归。', { m: 1, k: 16, b: 8, A: .3 }, ['从时间零点开始。', '观察无过冲的回归。', '将阻尼改为 20 N·s/m。'], '临界阻尼处于分界，继续增加阻力会使晚期回归变慢。'),
      preset('过阻尼', '强阻力下比较短暂与缓慢两种指数过程。', { m: 1, k: 16, b: 20, A: .3 }, ['观察初始运动速度。', '查看位移曲线的长尾。', '逐步降低阻尼至 8。'], '过阻尼不会往复振荡，长时间行为由较慢的衰减根主导。')
    ],
    compute(p, t = 0) { const q = dampedState(p, t), dur = Math.min(40, Math.max(5, 8 / q.w0, p.b * 5 / p.k)); return { metrics: [met('阻尼比 ζ', q.b / q.w0), met('临界阻尼系数', 2 * Math.sqrt(p.m * p.k), 'N·s/m'), met('当前机械能', q.E, 'J'), met('当前耗散功率', p.b * q.v * q.v, 'W')], xLabel: '时间 t / s', yLabel: '位移 x / m', series: [curve('精确阻尼解', C.mint, sample(0, dur, u => dampedState(p, u).x))], note: q.b < q.w0 - 1e-8 ? '欠阻尼：振荡衰减' : q.b > q.w0 + 1e-8 ? '过阻尼：非振荡回归' : '临界阻尼：两特征根重合' }; },
    draw(ctx, w, h, p, t) { const q = dampedState(p, t), cx = w * .57 + q.x / .5 * w * .23, y = h * .48; caption(ctx, w, '机械能流向环境', `ζ = ${(q.b / q.w0).toFixed(2)} · 初速为零`); rect(ctx, 18, y - 32, 8, 92, C.faint); spring(ctx, 26, cx - 21, y - 12, 8); line(ctx, 26, y + 37, cx - 40, y + 37, C.amber, 3); rect(ctx, cx - 57, y + 27, 28, 20, C.faint); line(ctx, cx - 42, y + 37, cx, y + 37, C.amber, 3); rect(ctx, cx - 20, y - 32, 40, 65, C.mint); line(ctx, 20, y + 65, w - 20, y + 65); bar(ctx, 22, h - 28, w - 44, 13, q.E / (.5 * p.k * p.A * p.A), C.mint, '剩余机械能 / 初始机械能'); text(ctx, '黏性阻尼器', 32, y + 83, C.amber, 11); },
    validate() { const p = { m: 1, k: 16, b: 8, A: .3 }; return [test('临界阻尼 t=1 的解析位移', dampedState(p, 1).x, 1.5 * Math.exp(-4)), test('欠阻尼初速为零', dampedState({ ...p, b: 1 }, 0).v, 0), test('过阻尼初始位移', dampedState({ ...p, b: 20 }, 0).x, .3)]; }
  });

  const resonance = (p, w) => { const den = Math.hypot(p.k - p.m * w * w, p.b * w), A = p.F / den; return { A, phase: Math.atan2(p.b * w, p.k - p.m * w * w), power: .5 * p.b * w * w * A * A }; };
  add({
    id: 'forced-resonance', chapter: 9, title: '受迫振动与共振', subtitle: 'FORCED RESONANCE',
    description: '扫描驱动频率，区分位移共振峰、功率峰和相位滞后。',
    formula: 'A(Ω)=F₀/√[(k−mΩ²)²+(bΩ)²]；tanδ=bΩ/(k−mΩ²)；P̄=½bΩ²A²',
    assumptions: ['线性弹簧与黏性阻尼，b>0，显示暂态消失后的稳态。', '外力 F₀cos(Ωt)；动画位移比例随当前响应调整，数值幅度见指标。'],
    explanation: '受迫振动在暂态消失后以外力频率运动，振幅和相位由系统对该频率的响应决定。低频时位移与力接近同相，高频时接近反相，固有频率处滞后四分之一周期。阻尼减小会使共振峰更高更尖，但位移振幅最大的位置通常略低于固有频率。平均吸收功率的峰恰在固有频率，稳态吸收的能量全部由阻尼耗散，二者不要混淆。',
    params: [num('m', '质量', 'kg', .2, 4, .1, 1), num('k', '劲度系数', 'N/m', 2, 80, 1, 16), num('b', '阻尼系数', 'N·s/m', .1, 10, .1, .8), num('F', '外力振幅', 'N', .1, 5, .1, 1), num('ratio', '驱动/固有频率', '', .1, 3, .01, 1)],
    presets: [
      preset('共振现场', '驱动频率等于固有频率时研究相位和能量输入。', { m: 1, k: 16, b: .8, F: 1, ratio: 1 }, ['播放并比较力箭头与位移。', '记录响应振幅和相位。', '把频率比依次改为 0.5 与 2。'], '在固有频率处位移滞后外力 π/2，平均吸收功率达到峰值。'),
      preset('尖锐共振', '弱阻尼会放大窄频带内的响应。', { m: 1, k: 16, b: .2, F: 1, ratio: 1 }, ['记录共振幅度。', '将阻尼从 0.2 提高到 2。', '比较频率响应峰的高度和宽度。'], '共振幅度与阻尼成反比，阻尼增加使峰降低并展宽。'),
      preset('强阻尼响应', '比较位移峰与固有频率的差别。', { m: 1, k: 16, b: 4, F: 1, ratio: .71 }, ['在响应曲线寻找峰值。', '将频率比改为 1。', '比较幅度与平均功率。'], '此时位移峰约在频率比 0.707，功率峰仍在频率比 1。')
    ],
    compute(p) { const w0 = Math.sqrt(p.k / p.m), q = resonance(p, p.ratio * w0), wp = Math.sqrt(Math.max(0, p.k / p.m - p.b * p.b / (2 * p.m * p.m))); return { metrics: [met('稳态振幅', q.A, 'm'), met('相位滞后', q.phase, 'rad'), met('平均吸收功率', q.power, 'W'), met('位移峰频率比', wp / w0)], xLabel: '驱动频率 Ω / rad·s⁻¹', yLabel: '稳态振幅 / m', series: [curve('幅频响应', C.mint, sample(0, 3 * w0, w => resonance(p, w).A, 361))], note: '仅显示稳态；位移峰与功率峰一般不重合。' }; },
    draw(ctx, w, h, p, t) { const w0 = Math.sqrt(p.k / p.m), omega = p.ratio * w0, q = resonance(p, omega), phase = omega * t, x = Math.cos(phase - q.phase), cx = w * .58 + w * .17 * x, y = h * .48; caption(ctx, w, '驱动力与响应的相位差', `A = ${q.A.toFixed(3)} m · δ = ${(q.phase / PI).toFixed(2)}π`); rect(ctx, 19, y - 30, 8, 60, C.faint); spring(ctx, 27, cx - 20, y); rect(ctx, cx - 20, y - 25, 40, 50, C.mint); arrow(ctx, cx, y - 43, cx + 50 * Math.cos(phase), y - 43, C.amber); text(ctx, '外力 F(t)', 20, y - 57, C.amber, 11); const qmax = p.F / (p.b * w0), points = sample(.01, 3, r => resonance(p, r * w0).A); const ymax = Math.max(qmax, p.F / p.k) * 1.15; graph(ctx, 25, h - 80, w - 50, 50, points, 0, 3, 0, ymax); dot(ctx, 25 + p.ratio / 3 * (w - 50), h - 30 - q.A / ymax * 50, 5, C.amber); text(ctx, '0', 25, h - 12, C.blue, 10); text(ctx, 'Ω / ω₀ → 3', w - 25, h - 12, C.blue, 10, 'right'); },
    validate() { const p = { m: 1, k: 16, b: .8, F: 1 }; const q = resonance(p, 4); return [test('固有频率处 A=F₀/(bω₀)', q.A, .3125), test('固有频率处 δ=π/2', q.phase, PI / 2), test('稳态输入功率等于阻尼耗散', .5 * p.F * 4 * q.A * Math.sin(q.phase), q.power)]; }
  });

  add({
    id: 'travelling-wave', chapter: 10, title: '行波与质点运动', subtitle: 'TRAVELLING WAVE',
    description: '区分波形传播速度与介质质点的横向振动速度。',
    formula: 'y(x,t)=A cos(kx−sωt)；k=2π/λ；ω=2πf；c=fλ；vᵧ=∂y/∂t',
    assumptions: ['每次运行表示给定波速的无色散横波，采用线性小振幅近似。λ 与 f 的乘积指定该次波速。', '标记质点的水平坐标固定；s 取 ±1 决定传播方向。'],
    explanation: '行波把振动状态和能量从一处传到另一处，而介质质点只在自己的平衡位置附近振动。波速等于波长乘频率，描述等相位点的移动速度；质点速度来自对时间求导，方向和大小随相位改变。固定时刻的空间曲线与固定位置的时间曲线包含不同信息。图中琥珀色质点保持水平位置不变，便于避免将波峰运动误认为物质整体迁移。',
    params: [num('A', '振幅', 'm', .01, .2, .01, .1), num('lambda', '波长', 'm', .5, 4, .1, 2), num('f', '频率', 'Hz', .2, 3, .1, 1), opt('direction', '传播方向', 'right', [['right', '向右'], ['left', '向左']])],
    presets: [
      preset('质点留下', '追踪固定位置质点与向右移动的波峰。', { A: .1, lambda: 2, f: 1, direction: 'right' }, ['播放并注视琥珀色质点。', '跟踪一个波峰向右移动。', '比较波速和最大横向速率。'], '波峰向右传播，质点仅上下运动；两种速度意义不同。'),
      preset('同频、不同波速', '在频率不变时改变波长。', { A: .1, lambda: 4, f: 1, direction: 'right' }, ['记录波速。', '把波长改为 2 m。', '观察相同长度内波峰数目。'], '本参数化中保持频率，波长减半则波速减半。'),
      preset('反向传播', '比较传播方向反转后的质点相位。', { A: .15, lambda: 1.5, f: .5, direction: 'left' }, ['观察波峰移动方向。', '切换为向右传播。', '在同一时刻比较标记点运动。'], '改变 kx∓ωt 的符号关系就能反转传播方向。')
    ],
    compute(p, t = 0) { const k = TAU / p.lambda, om = TAU * p.f, s = p.direction === 'right' ? 1 : -1; return { metrics: [met('波速', p.f * p.lambda, 'm/s'), met('周期', 1 / p.f, 's'), met('波数', k, 'rad/m'), met('最大质点速率', p.A * om, 'm/s')], xLabel: '位置 x / m', yLabel: '横向位移 y / m', series: [curve('当前波形', C.mint, sample(0, 8, x => p.A * Math.cos(k * x - s * om * t)))], note: '波速由本参数组 fλ 指定。同一无色散介质的波速固定；固定 f 改 λ 表示比较不同波速条件。' }; },
    draw(ctx, w, h, p, t) { const y0 = h * .57, amp = h * .22 * p.A / .2, s = p.direction === 'right' ? 1 : -1, X = x => 24 + x / 8 * (w - 48), Y = x => y0 - amp * Math.cos(TAU / p.lambda * x - s * TAU * p.f * t); caption(ctx, w, '波传状态，质点作横向振动', `c = ${(p.f * p.lambda).toFixed(2)} m/s · 黄色点 x = 4 m`); line(ctx, 24, y0, w - 24, y0); path(ctx, sample(0, 8, x => x).map(z => [X(z[0]), Y(z[0])]), C.mint, 3); for (let x = 0; x <= 8; x += .25) dot(ctx, X(x), Y(x), x === 4 ? 7 : 2, x === 4 ? C.amber : C.mint); line(ctx, X(4), y0 - h * .25, X(4), y0 + h * .25, C.faint); arrow(ctx, w * .5 - s * 35, h - 37, w * .5 + s * 35, h - 37, C.blue); text(ctx, '传播方向', w * .5, h - 14, C.blue, 11, 'center'); },
    validate() { return [test('λ=2 m, f=3 Hz 的波速', 2 * 3, 6), test('平移一个波长后相位恢复', Math.cos(TAU * 1.37 + TAU), Math.cos(TAU * 1.37))]; }
  });

  function stringState(p) { const c = Math.sqrt(p.F / p.mu), lambda = 2 * p.L / p.n; return { c, lambda, f: c / lambda }; }
  add({
    id: 'standing-wave', chapter: 10, title: '弦的驻波与谐波', subtitle: 'STANDING STRING MODES',
    description: '用长度、张力、线密度和模态阶数研究固定端弦的共振频率。',
    formula: 'c=√(F/μ)；λₙ=2L/n；fₙ=nc/(2L)；y=A sin(nπx/L)cos(2πfₙt)',
    assumptions: ['柔软均匀弦，两端固定，张力恒定，小振幅横向振动。', '单一正规模态；忽略刚度、空气阻尼和驱动过程。'],
    explanation: '两列频率、振幅相同而传播方向相反的波叠加，可以形成具有固定波节和波腹的驻波。固定端要求端点始终为波节，只允许弦长等于半波长的整数倍，因此产生离散的谐波频率。相邻波节之间各质点同相振动，而跨过波节后相位反转。增加张力会提高波速与所有谐波频率；增加线密度会降低它们。驻波没有沿弦稳定移动的波峰。',
    params: [num('L', '弦长', 'm', .3, 3, .1, 1), num('F', '张力', 'N', 1, 100, 1, 25), num('mu', '线密度', 'kg/m', .005, .1, .005, .025), num('n', '模态阶数', '', 1, 6, 1, 2), num('A', '波腹振幅', 'm', .005, .1, .005, .05)],
    timeScale: .04,
    presets: [
      preset('第二谐波', '寻找弦中央固定不动的波节。', { L: 1, F: 25, mu: .025, n: 2, A: .05 }, ['播放并追踪中央质点。', '比较两侧波腹的运动方向。', '将阶数改为 1。'], '第二谐波有三个波节，中央波节两侧的波腹反相。'),
      preset('张力四倍', '检验张力与频率的平方根关系。', { L: 1, F: 100, mu: .025, n: 1, A: .05 }, ['记录基频。', '把张力改为 25 N。', '比较两次基频。'], '张力降低到四分之一，波速和基频都减半。'),
      preset('高阶模态', '通过六个半波长读取模态阶数。', { L: 2, F: 40, mu: .04, n: 6, A: .08 }, ['数出波腹。', '数出包括端点的波节。', '将弦长增至 3 m。'], '第六阶有六个波腹和七个波节，频率与长度成反比。')
    ],
    compute(p, t = 0) { const q = stringState(p); return { metrics: [met('模态频率', q.f, 'Hz'), met('波速', q.c, 'm/s'), met('波长', q.lambda, 'm'), met('波节数量', p.n + 1)], xLabel: '弦上位置 x / m', yLabel: '横向位移 y / m', series: [curve('瞬时驻波', C.mint, sample(0, p.L, x => p.A * Math.sin(p.n * PI * x / p.L) * Math.cos(TAU * q.f * t))), curve('振幅包络', C.blue, sample(0, p.L, x => p.A * Math.abs(Math.sin(p.n * PI * x / p.L))))] }; },
    draw(ctx, w, h, p, t) { const q = stringState(p), y = h * .55, X = x => 24 + x / p.L * (w - 48), amp = h * .23; caption(ctx, w, `第 ${p.n} 阶驻波 · 时间以 0.04 倍播放`, `f = ${q.f.toFixed(2)} Hz · λ = ${q.lambda.toFixed(2)} m`); line(ctx, 24, y, w - 24, y); rect(ctx, 18, y - 34, 6, 68, C.faint); rect(ctx, w - 24, y - 34, 6, 68, C.faint); path(ctx, sample(0, p.L, x => x).map(z => [X(z[0]), y - amp * Math.sin(p.n * PI * z[0] / p.L) * Math.cos(TAU * q.f * t)]), C.mint, 3); for (let i = 0; i <= p.n; i++) { dot(ctx, X(i * p.L / p.n), y, 5, C.amber); text(ctx, '节', X(i * p.L / p.n), y + 24, C.amber, 10, 'center'); } text(ctx, `弦长 L = ${p.L.toFixed(1)} m`, w / 2, h - 20, C.blue, 12, 'center'); },
    validate() { const p = { L: 1, F: 25, mu: .01, n: 1 }; return [test('给定弦基频 25 Hz', stringState(p).f, 25), test('第三谐波为基频三倍', stringState({ ...p, n: 3 }).f / stringState(p).f, 3), test('固定端位移为零', Math.sin(3 * PI), 0)]; }
  });

  const interference = (p, y) => { const r1 = Math.hypot(p.L, y - p.d / 2), r2 = Math.hypot(p.L, y + p.d / 2); return 2 + 2 * Math.cos(TAU * (r2 - r1) / p.lambda + p.phi); };
  add({
    id: 'wave-interference', chapter: 10, title: '双源波的相干干涉', subtitle: 'TWO-SOURCE INTERFERENCE',
    description: '从真实路径差计算屏上平均强度，比较同相与反相波源。',
    formula: 'Δr=r₂−r₁；I/I₀=2+2cos(2πΔr/λ+φ)；同相相长条件 Δr=mλ',
    assumptions: ['两个相干标量波源等振幅，忽略几何衰减与边界反射。', '曲线是时间平均强度；波前图表示相位，不代表水粒子的轨迹。'],
    explanation: '干涉不是两列波相遇后永久改变，而是同一点振动的线性叠加。同相波源在路径差为整波长处相长，在半整数波长处相消。改变源间距、波长或初相位会移动条纹。这里使用屏上各点到两个源的精确距离，而不是小角近似，因此也能观察离波源较近时条纹间距的不均匀。平均强度由相位差决定，波前动画展示相位传播而不是介质整体移动。',
    params: [num('lambda', '波长', 'm', .1, 2, .05, .5), num('d', '源间距', 'm', .2, 3, .1, 1.5), num('L', '屏距', 'm', .5, 8, .1, 3), num('phi', '源相位差', 'rad', 0, 6.28, .01, 0)],
    presets: [
      preset('相长与相消', '同相双源在屏幕中央产生亮纹。', { lambda: .5, d: 1.5, L: 3, phi: 0 }, ['观察中央强度。', '沿屏幕寻找第一个暗点。', '把波长从 0.5 m 降为 0.25 m。'], '波长变短，允许更多相长与相消方向，条纹变密。'),
      preset('中央暗纹', '将相位差改为 π，交换亮暗位置。', { lambda: .5, d: 1.5, L: 3, phi: 3.14 }, ['检查屏幕中央。', '将相位差改为 0。', '比较中央与相邻条纹。'], '中心路径差为零，反相源在中心接近完全相消。'),
      preset('近场路径差', '缩短屏距，检查条纹不再均匀分布。', { lambda: .3, d: 2, L: .8, phi: 0 }, ['比较中心附近和屏边的间距。', '将屏距增至 6 m。', '观察条纹分布如何趋向远场。'], '精确路径差自然包含近场几何效应，小角等间距公式只在适当范围成立。')
    ],
    timeUnit: '波源相位周期', timeScale: .35,
    compute(p) { return { metrics: [met('中央相对强度', interference(p, 0)), met('远场条纹间距近似', p.lambda * p.L / p.d, 'm'), met('间距/波长', p.d / p.lambda)], xLabel: '屏上坐标 y / m', yLabel: '平均强度 I/I₀', series: [curve('精确路径差强度', C.mint, sample(-3, 3, y => interference(p, y), 361))], note: '强度相对于单源强度；忽略距离导致的振幅衰减。' }; },
    draw(ctx, w, h, p, t) { caption(ctx, w, '相干波前与屏上平均强度', '同色圆线表示相位；进度单位为源周期'); const x = w * .17, cy = (h + 52) / 2, availableH = h - 92, sc = Math.min((w * .63) / p.L, availableH / 6), sep = p.d * sc, sx = x + p.L * sc, top = cy - 3 * sc, bottom = cy + 3 * sc; ctx.save(); ctx.beginPath(); ctx.rect(12, 54, w - 24, h - 72); ctx.clip(); const count = Math.ceil(Math.hypot(p.L, 3 + p.d / 2) / p.lambda) + 2; for (let j = 0; j < 2; j++) { const sy = cy + (j ? sep / 2 : -sep / 2), off = j ? p.phi / TAU : 0; for (let i = 0; i < count; i++) { const radius = (i + ((t - off) % 1 + 1) % 1) * p.lambda * sc; ring(ctx, x, sy, radius, j ? '#547f9d' : '#44776e'); } dot(ctx, x, sy, 6, j ? C.blue : C.mint); } for (let j = 0; j < 100; j++) { const yy = top + j / 100 * (bottom - top), I = interference(p, 3 - j / 100 * 6) / 4; rect(ctx, sx, yy, 12 + I * 22, (bottom - top) / 100 + 1, `rgba(117,224,202,${.08 + .92 * I})`); } ctx.restore(); text(ctx, 'S₁', x - 14, cy - sep / 2 - 12, C.mint); text(ctx, 'S₂', x - 14, cy + sep / 2 + 22, C.blue); text(ctx, '屏', sx + 6, h - 7, C.amber, 11); },
    validate() { const p = { L: 3, d: 1, lambda: .5, phi: 0 }; return [test('同相源中央强度为单源四倍', interference(p, 0), 4), test('反相源中央强度为零', interference({ ...p, phi: PI }, 0), 0), test('对称屏幕两点强度相等', interference(p, .7), interference(p, -.7))]; }
  });

  add({
    id: 'acoustic-doppler', chapter: 10, title: '声波多普勒效应', subtitle: 'ACOUSTIC DOPPLER',
    description: '分别移动声源与观察者，研究运动相对于介质的不同作用。',
    formula: 'f′=f(c+vₒ)/(c−vₛ)；λ前=(c−vₛ)/f；λ后=(c+vₛ)/f',
    assumptions: ['介质静止，声源和观察者在同一直线上，所有速度亚声速。', 'vₛ>0 表示声源朝观察者，vₒ>0 表示观察者朝声源；动画以固定物理时间窗口展示波前。'],
    explanation: '移动声源改变连续发射的波前之间的距离；移动观察者改变单位时间遇到波前的次数，所以二者在经典声学中的作用并不完全对称。声源朝观察者靠近时前方波长缩短，观察者迎着波前移动时接收频率也提高。公式中的速度都相对于介质测量，不能简单替换为彼此的相对速度。本模型限定亚声速，未模拟超声速冲击波和声爆。',
    params: [num('f', '发射频率', 'Hz', 100, 1200, 10, 440), num('c', '声速', 'm/s', 300, 360, 1, 343), num('vs', '声源朝向观察者速度', 'm/s', -120, 120, 5, 60), num('vo', '观察者朝向声源速度', 'm/s', -100, 100, 5, 0)],
    presets: [
      preset('靠近的声源', '仅声源移动时观察前方波前压缩。', { f: 440, c: 343, vs: 60, vo: 0 }, ['比较前方与后方波长。', '把声源速度改为 −60 m/s。', '比较接收频率。'], '靠近时频率升高，远离时降低，改变的是介质中的波长。'),
      preset('移动的听者', '声源静止，观察者迎面移动。', { f: 440, c: 343, vs: 0, vo: 60 }, ['检查前后波长是否相等。', '将观察者速度改为 −60 m/s。', '比较接收频率与声源移动情况。'], '波长不变，但观察者遇到波前的速率改变。'),
      preset('双向接近', '声源与观察者同时靠近。', { f: 600, c: 340, vs: 100, vo: 50 }, ['记录接收频率。', '将观察者速度设为 0。', '再将声源速度也设为 0。'], '两个靠近效应相乘，全部静止时恢复发射频率。')
    ],
    compute(p) { const received = p.f * (p.c + p.vo) / (p.c - p.vs); return { metrics: [met('接收频率', received, 'Hz'), met('前方波长', (p.c - p.vs) / p.f, 'm'), met('后方波长', (p.c + p.vs) / p.f, 'm'), met('声源马赫数', p.vs / p.c)], xLabel: '声源朝向观察者速度 / m·s⁻¹', yLabel: '接收频率 / Hz', series: [curve('多普勒频移', C.mint, sample(-120, 120, vs => p.f * (p.c + p.vo) / (p.c - vs)))], note: '示意波前按每若干声学周期抽样绘制；未绘出全部声波周期。' }; },
    draw(ctx, w, h, p, t) { caption(ctx, w, '相对于静止介质的运动', '圆形波前示意：抽样发射，非全部周期'); const cy = h * .58, sx = w * .4, ox = w * .84, scale = (w - 30) / 700, interval = .18, phase = (t % interval + interval) % interval; ctx.save(); ctx.beginPath(); ctx.rect(12, 58, w - 24, h - 78); ctx.clip(); for (let i = 0; i < 11; i++) { const age = phase + i * interval; ring(ctx, sx - p.vs * age * scale, cy, p.c * age * scale, i % 2 ? '#3c6d68' : '#5a9290'); } ctx.restore(); dot(ctx, sx, cy, 12, C.mint); dot(ctx, ox, cy, 11, C.amber); if (p.vs) arrow(ctx, sx, cy + 30, sx + p.vs / 120 * 40, cy + 30, C.mint); if (p.vo) arrow(ctx, ox, cy + 30, ox - p.vo / 100 * 40, cy + 30, C.amber); text(ctx, '声源 S', sx, cy - 22, C.mint, 12, 'center'); text(ctx, '观察者 O', ox, cy - 22, C.amber, 12, 'center'); text(ctx, `f′ = ${(p.f * (p.c + p.vo) / (p.c - p.vs)).toFixed(1)} Hz`, w / 2, h - 20, C.blue, 13, 'center'); },
    validate() { return [test('静止声源与观察者无频移', 440 * 343 / 343, 440), test('声源以半声速接近时频率加倍', 500 * 340 / (340 - 170), 1000), test('同速同向运动在本符号下抵消', 500 * (340 - 50) / (340 - 50), 500)]; }
  });

  function diffraction(p, theta) { const lambda = p.lambda * 1e-9, a = p.a * 1e-6, d = p.d * 1e-6, beta = PI * a * Math.sin(theta) / lambda; const env = sinc(beta) ** 2; if (p.mode === 'single') return env; const N = p.mode === 'double' ? 2 : p.N, alpha = PI * d * Math.sin(theta) / lambda; let array; if (Math.abs(Math.sin(alpha)) < 1e-9) array = 1; else array = (Math.sin(N * alpha) / (N * Math.sin(alpha))) ** 2; return env * array; }
  function diffractionSpan(p) { const lambda = p.lambda * 1e-3, envelope = 4 * lambda / p.a, N = p.mode === 'double' ? 2 : p.N; return Math.min(.25, envelope, p.mode === 'single' ? envelope : 24 / N * lambda / Math.max(p.a, p.d)); }
  add({
    id: 'slit-diffraction', chapter: 11, title: '单缝、双缝与光栅', subtitle: 'FRAUNHOFER DIFFRACTION',
    description: '把有限缝宽的衍射包络与多缝干涉因子分开研究。',
    formula: 'I/I(0)=(sinβ/β)²[sin(Nα)/(Nsinα)]²；β=πa sinθ/λ；α=πd sinθ/λ',
    assumptions: ['单色、相干、均匀照明，夫琅禾费远场标量衍射。', 'a 为缝宽，d 为中心间距；多缝模式将有效间距限定为不小于缝宽，避免缝重叠。', '每种模式均以自身轴上峰值归一化，不直接比较不同缝数的绝对光功率。'],
    explanation: '有限宽度的每条缝自身产生衍射包络，多条缝之间再产生干涉。单缝中央主极大两侧的第一零点满足 a sinθ=λ；双缝亮纹在包络内分布；增加缝数会使主极大变窄，并出现更细的次级结构。某些干涉极大若恰好落在单缝零点处，会产生缺级。归一化图形适合比较角宽和位置，不能据此断言增加缝数后绝对峰值不变。',
    params: [opt('mode', '孔径模式', 'double', [['single', '单缝'], ['double', '双缝'], ['grating', '多缝光栅']]), num('lambda', '波长', 'nm', 380, 750, 10, 550), num('a', '缝宽', 'μm', 5, 100, 1, 20), num('d', '缝中心间距', 'μm', 5, 200, 1, 80), num('N', '光栅缝数', '', 3, 12, 1, 6)],
    presets: [
      preset('包络中的双缝条纹', '观察双缝干涉如何受单缝包络调制。', { mode: 'double', lambda: 550, a: 20, d: 80, N: 6 }, ['比较中央亮纹和外侧亮纹。', '把缝宽增至 40 μm。', '观察缺失的干涉级次。'], '增大缝宽使包络变窄，部分干涉亮纹可能落在衍射零点。'),
      preset('单缝第一暗纹', '直接读取单缝中央主极大角宽。', { mode: 'single', lambda: 600, a: 30, d: 80, N: 6 }, ['找到中心两侧第一暗纹。', '将缝宽减半。', '比较中央主极大宽度。'], '缝宽减半，第一暗纹角度在小角条件下约加倍。'),
      preset('光栅锐化', '增大相干缝数使主峰变尖。', { mode: 'grating', lambda: 500, a: 10, d: 50, N: 12 }, ['记录主峰角位置。', '把缝数从 12 改为 3。', '比较峰的位置和宽度。'], '缝数改变峰宽而不改变由 d sinθ=mλ 决定的主峰位置。')
    ],
    compute(p) { const q = { ...p, d: Math.max(p.a, p.d) }, span = diffractionSpan(q); return { metrics: [met('单缝首暗纹角', Math.asin(p.lambda * 1e-3 / p.a) * 180 / PI, '°'), met(p.mode === 'single' ? '缝宽 a' : '有效缝距', p.mode === 'single' ? p.a : q.d, 'μm'), met('有效缝数', p.mode === 'single' ? 1 : p.mode === 'double' ? 2 : p.N)], xLabel: '衍射角 θ / °', yLabel: '归一化强度 I/I(0)', series: [curve('衍射强度', C.mint, sample(-span * 180 / PI, span * 180 / PI, deg => diffraction(q, deg * PI / 180), 399)), curve('单缝包络', C.amber, sample(-span * 180 / PI, span * 180 / PI, deg => diffraction({ ...q, mode: 'single' }, deg * PI / 180), 399))], note: p.mode !== 'single' && p.d < p.a ? '输入缝距小于缝宽，已使用有效缝距 d=a；图与指标均采用该值。' : '以轴上峰值归一化；角度使用精确正弦。多缝角窗随缝数与间距聚焦，以解析中央主峰。' }; },
    draw(ctx, w, h, p) { const q = { ...p, d: Math.max(p.a, p.d) }, N = p.mode === 'single' ? 1 : p.mode === 'double' ? 2 : p.N, span = diffractionSpan(q), left = 34, mid = w * .3, sx = w * .77, cy = h * .57; caption(ctx, w, '孔径结构与远场光强', `${N} 条缝 · 单缝衍射包络调制干涉`); rect(ctx, mid, 65, 7, h - 95, C.faint); const space = Math.min(18, (h - 115) / N), aperture = p.mode === 'single' ? Math.max(2, 16 * p.a / 100) : Math.max(2, space * p.a / q.d * .65); for (let i = 0; i < N; i++) { const yy = cy + (i - (N - 1) / 2) * space; rect(ctx, mid - 1, yy - aperture / 2, 9, aperture, C.mint); line(ctx, left, yy, mid - 5, yy, C.blue); } for (let j = 0; j < 160; j++) { const I = diffraction(q, (j / 159 * 2 - 1) * span); rect(ctx, sx, 65 + j / 160 * (h - 95), 28, (h - 95) / 160 + 1, `rgba(117,224,202,${Math.pow(I, .45)})`); } line(ctx, mid + 9, cy, sx - 5, cy, C.faint); text(ctx, '孔径', mid, h - 12, C.blue, 11, 'center'); text(ctx, '远场屏', sx + 14, h - 12, C.amber, 11, 'center'); },
    validate() { const p = { mode: 'single', a: 20, d: 80, lambda: 500, N: 6 }; return [test('所有模式轴上强度为一', diffraction({ ...p, mode: 'grating' }, 0), 1), test('单缝首暗纹强度为零', diffraction(p, Math.asin(.5 / 20)), 0), test('双缝半级路径差为暗纹', diffraction({ ...p, mode: 'double' }, Math.asin(.5 / (2 * 80))), 0)]; }
  });

  const filmReflect = (p, thicknessNm) => { const n0 = p.n0 || 1, r01 = (n0 - p.n) / (n0 + p.n), r12 = (p.n - p.ns) / (p.n + p.ns), delta = 4 * PI * p.n * thicknessNm / p.lambda, co = Math.cos(delta); return Math.max(0, Math.min(1, (r01 * r01 + r12 * r12 + 2 * r01 * r12 * co) / (1 + (r01 * r12) ** 2 + 2 * r01 * r12 * co))); };
  add({
    id: 'thin-film', chapter: 11, title: '薄膜与牛顿环', subtitle: 'THIN-FILM INTERFERENCE',
    description: '用完整法向入射薄膜反射公式研究平行膜和球面空气隙。',
    formula: 'r=(r₀₁+r₁₂eⁱδ)/(1+r₀₁r₁₂eⁱδ)；R=|r|²；δ=4πnt/λ；牛顿隙 t(r)=t₀+r²/(2R球)',
    assumptions: ['法向入射、无吸收、非磁性介质；可分别指定入射介质、膜与基底的折射率。', '牛顿环模式是球面薄隙的局部近似，玻璃→空气隙→玻璃为经典牛顿环；r≪R球。', '计入多次反射；单色图只用亮度表达反射率，不伪造白光色散。'],
    explanation: '薄膜上下界面的反射光具有由光程和反射相位共同决定的相位差，因此反射率随厚度周期变化。空气与较高折射率介质界面的反射会改变相位，而两界面的相位变化可能相同或相反。完整公式包含膜内多次反射，并保证无吸收情况下能量守恒。牛顿环把随半径平方增加的空气隙厚度映射为同心亮暗环；中心亮暗由接触厚度与界面性质共同决定。',
    params: [opt('mode', '几何', 'film', [['film', '平行薄膜'], ['rings', '球面薄隙：牛顿环']]), num('lambda', '真空波长', 'nm', 380, 750, 10, 550), num('n0', '入射介质折射率', '', 1, 2.5, .01, 1), num('n', '膜折射率', '', 1, 2.4, .01, 1.38), num('ns', '基底折射率', '', 1, 2.5, .01, 1.5), num('thickness', '膜厚/中心隙', 'nm', 0, 1500, 5, 100), num('radius', '球面曲率半径', 'm', .2, 3, .1, 1)],
    presets: [
      preset('四分之一波膜', '在玻璃上检查减反射条件。', { mode: 'film', lambda: 550, n0: 1, n: 1.38, ns: 1.5, thickness: 100, radius: 1 }, ['记录当前反射率。', '将厚度设为 0。', '比较接近 λ/(4n) 的反射率。'], '四分之一波厚度可减小反射；完全消反还需要 n²=n入射n基底。'),
      preset('空气隙暗中心', '观察玻璃间零接触厚度的经典牛顿环。', { mode: 'rings', lambda: 550, n0: 1.5, n: 1, ns: 1.5, thickness: 0, radius: 1 }, ['观察中心暗纹。', '将中心隙增至 140 nm。', '比较中心亮度与环的位置。'], '对称玻璃–空气–玻璃在零厚度处相消；约四分之一波空气隙使中心转亮。'),
      preset('改变环半径', '两界面均反射时比较曲率改变后的环半径。', { mode: 'rings', lambda: 600, n0: 1.5, n: 1, ns: 1.5, thickness: 0, radius: 1 }, ['观察第一亮环。', '将曲率半径增至 2 m。', '比较同阶环半径。'], '同阶环所需厚度固定，环半径随曲率半径的平方根增加。')
    ],
    compute(p) { const maxr = .002, isRing = p.mode === 'rings'; return { metrics: [met('当前/中心反射率', filmReflect(p, p.thickness) * 100, '%'), met('厚度周期', p.lambda / (2 * p.n), 'nm'), met('四分之一波厚度', p.lambda / (4 * p.n), 'nm')], xLabel: isRing ? '离轴半径 r / mm' : '膜厚 t / nm', yLabel: '反射率 / %', series: [curve('完整薄膜反射', C.mint, isRing ? sample(0, maxr * 1000, rmm => 100 * filmReflect(p, p.thickness + (rmm / 1000) ** 2 / (2 * p.radius) * 1e9)) : sample(0, 1500, d => 100 * filmReflect(p, d)))], note: p.n === p.n0 ? '当前入射介质与膜折射率相同，无上界面反射，厚度不产生干涉调制。' : '含两界面及膜内多次反射；牛顿环使用局部薄隙近似。' }; },
    draw(ctx, w, h, p) { caption(ctx, w, p.mode === 'rings' ? '单色球面膜的反射亮度' : '两界面反射与光程差', `R = ${(100 * filmReflect(p, p.thickness)).toFixed(2)}%`); if (p.mode === 'rings') { const cx = w / 2, cy = h * .57, rad = Math.min(w * .34, h * .33); for (let i = 100; i >= 1; i--) { const r = i / 100 * .002, I = filmReflect(p, p.thickness + r * r / (2 * p.radius) * 1e9); dot(ctx, cx, cy, i / 100 * rad, `rgb(${Math.round(25 + 200 * Math.sqrt(I))},${Math.round(35 + 210 * Math.sqrt(I))},${Math.round(38 + 180 * Math.sqrt(I))})`); } text(ctx, '边缘 r = 2 mm', w / 2, h - 12, C.blue, 11, 'center'); } else { const x = w * .22, y = h * .4, ww = w * .6, hh = 45 + p.thickness / 1500 * h * .18; rect(ctx, x, y, ww, hh, '#254c55'); rect(ctx, x, y + hh, ww, 35, '#3c4657'); line(ctx, x, y, x + ww, y, C.mint, 2); line(ctx, x, y + hh, x + ww, y + hh, C.blue, 2); arrow(ctx, x + ww * .3, 62, x + ww * .3, y - 3); arrow(ctx, x + ww * .45, y - 3, x + ww * .45, 67, C.amber); arrow(ctx, x + ww * .7, y + hh - 3, x + ww * .7, y + 3, C.pink); text(ctx, `n=${p.n.toFixed(2)}`, x + 8, y + 25, C.mint); text(ctx, `n基底=${p.ns.toFixed(2)}`, x + 8, y + hh + 24, C.blue); text(ctx, `厚度 ${p.thickness} nm`, w / 2, h - 15, C.amber, 12, 'center'); } },
    validate() { const p = { n: Math.sqrt(1.5), ns: 1.5, lambda: 550 }; return [test('零厚度恢复空气玻璃界面 4%', filmReflect(p, 0), .04), test('匹配折射率四分之一波膜消反', filmReflect(p, 550 / (4 * p.n)), 0), test('半波厚度恢复裸基底反射', filmReflect(p, 550 / (2 * p.n)), .04)]; }
  });

  add({
    id: 'polarization', chapter: 11, title: '偏振与马吕斯定律', subtitle: 'POLARIZATION ANALYZERS',
    description: '比较单检偏器与三片偏振片，解释交叉偏振片之间插片后的透光。',
    formula: '线偏振入射：I=I₀cos²θ；非偏振光首片：I₁=I₀/2；三片：I=½I₀cos²αcos²(β−α)',
    assumptions: ['理想线偏振片、无吸收损耗以外的额外损失，忽略波长依赖。', '单片模式为已线偏振光入射；三片模式为非偏振光入射，首片轴固定为 0°。'],
    explanation: '线偏振光的电场在检偏器透振方向上的投影决定透射振幅，强度与振幅平方成正比，因而出现余弦平方关系。非偏振光通过第一片理想偏振片后平均保留一半强度。两片互相垂直的偏振片完全消光，但在中间插入一片倾斜偏振片，会逐次改变透射光的偏振方向，使最终出现非零透光。这并不增加总能量，而是改变了后续投影的结果。',
    params: [opt('mode', '光路', 'single', [['single', '线偏振光与检偏器'], ['triple', '非偏振光与三片']]), num('I0', '入射强度', 'W/m²', 1, 100, 1, 50), num('alpha', '中片/检偏器角', '°', 0, 180, 1, 45), num('beta', '第三片角', '°', 0, 180, 1, 90)],
    presets: [
      preset('余弦平方', '旋转检偏器使强度从全透到消光。', { mode: 'single', I0: 50, alpha: 45, beta: 90 }, ['记录 45° 的强度。', '把检偏器转到 0°。', '再转到 90°。'], '45° 透过一半，0° 全透，90° 消光。'),
      preset('交叉间插片', '三片角度为 0°、45°、90°。', { mode: 'triple', I0: 80, alpha: 45, beta: 90 }, ['记录最后强度。', '把中片改为 0°。', '再改回 45°。'], '45° 中片使最终透光为 I₀/8；中片与首片重合时最终消光。'),
      preset('平行透振轴', '所有偏振片平行时观察首片的作用。', { mode: 'triple', I0: 100, alpha: 0, beta: 0 }, ['读取三片后的强度。', '将第三片改为 60°。', '比较后续投影导致的变化。'], '全平行时仍只有 I₀/2，非偏振光的第一片已损失一半强度。')
    ],
    compute(p) { const c2 = a => Math.cos(a * PI / 180) ** 2, I = p.mode === 'single' ? p.I0 * c2(p.alpha) : p.I0 / 2 * c2(p.alpha) * c2(p.beta - p.alpha); return { metrics: [met('透射强度', I, 'W/m²'), met('透射比例', 100 * I / p.I0, '%'), met('首片后强度', p.mode === 'single' ? p.I0 : p.I0 / 2, 'W/m²')], xLabel: '检偏器/中片角 α / °', yLabel: '透射强度 / W·m⁻²', series: [curve('马吕斯透射', C.mint, sample(0, 180, a => p.mode === 'single' ? p.I0 * c2(a) : p.I0 / 2 * c2(a) * c2(p.beta - a)))] }; },
    draw(ctx, w, h, p) { caption(ctx, w, p.mode === 'single' ? '电场投影决定透射振幅' : '逐片投影：0° → α → β', '椭圆表示平面偏振片的示意投影'); const n = p.mode === 'single' ? 2 : 3, y = h * .55, rx = Math.min(28, w * .08), ry = h * .22, xx = i => 40 + (w - 80) * i / Math.max(1, n - 1), angles = p.mode === 'single' ? [0, p.alpha] : [0, p.alpha, p.beta]; line(ctx, 14, y, w - 14, y, C.amber, 4); for (let i = 0; i < n; i++) { const x = xx(i), a = angles[i] * PI / 180; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = '#17363d'; ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.stroke(); const dx = Math.sin(a) * rx * .85, dy = Math.cos(a) * ry * .85; line(ctx, x - dx, y + dy, x + dx, y - dy, C.mint, 3); text(ctx, `${angles[i]}°`, x, y + ry + 23, C.mint, 12, 'center'); } const I = this.compute(p).metrics[0].value; text(ctx, `I出 / I入 = ${(I / p.I0).toFixed(3)}`, w / 2, h - 12, C.amber, 12, 'center'); },
    validate() { return [test('45° 检偏透射一半', Math.cos(PI / 4) ** 2, .5), test('三片 0°/45°/90° 透射 I₀/8', .5 * Math.cos(PI / 4) ** 4, .125), test('交叉偏振片消光', Math.cos(PI / 2) ** 2, 0)]; }
  });

  function lens(p) { const den = 1 / p.f - 1 / p.u; if (Math.abs(den) < 1e-10) return { infinity: true, v: 0, M: 0 }; const v = 1 / den; return { infinity: false, v, M: -v / p.u }; }
  add({
    id: 'thin-lens', chapter: 11, title: '薄透镜与成像', subtitle: 'THIN-LENS IMAGING',
    description: '跨越焦点观察实像、虚像、放大率及主光线。',
    formula: '1/f=1/u+1/v；M=−v/u；f>0 会聚，f<0 发散；u=f 时出射光平行',
    assumptions: ['近轴光线、理想薄透镜、实物位于透镜左侧，忽略像差。', 'u>0；v>0 表示右侧实像，v<0 表示左侧虚像；焦点处以平行光明确处理。', '接近焦点时像可能位于绘图区外，标注真实像距，不截断物理数值。'],
    explanation: '薄透镜公式把物距、焦距和像距联系起来。会聚透镜中物体位于焦外时产生倒立实像，位于焦内时产生正立虚像；发散透镜对实物产生正立缩小虚像。通过光心的近轴光线近似不偏折，平行光轴的入射光线在出射后经过像方焦点或其反向延长线。物体正好位于会聚透镜焦点时出射光平行，像在无穷远，有限像距不应被强行绘出。',
    params: [opt('type', '透镜类型', 'converging', [['converging', '会聚透镜 f>0'], ['diverging', '发散透镜 f<0']]), num('f', '焦距绝对值', 'cm', 1, 30, 1, 10), num('u', '物距', 'cm', 5, 100, 1, 30), num('height', '物高', 'cm', 1, 10, .5, 5)],
    presets: [
      preset('两倍焦距以外', '观察会聚透镜产生倒立缩小实像。', { type: 'converging', f: 10, u: 30, height: 5 }, ['追踪两条主光线交点。', '将物距改为 20 cm。', '比较物像大小。'], 'u=2f 时 v=2f，像与物等大且倒立。'),
      preset('放大镜', '物体移到焦内产生正立虚像。', { type: 'converging', f: 15, u: 10, height: 4 }, ['观察虚像位于物体同侧。', '将物距改为 15 cm。', '再改为 20 cm。'], '经过焦点时像经过无穷远，从正立虚像变为倒立实像。'),
      preset('发散透镜', '负焦距透镜产生缩小虚像。', { type: 'diverging', f: 15, u: 30, height: 5 }, ['比较物像方向。', '逐步增加物距。', '观察像距趋向何处。'], '实物的像始终正立缩小，物距很大时像趋近物方焦点。')
    ],
    compute(p) { const f = p.type === 'diverging' ? -p.f : p.f, q = lens({ ...p, f }), series = []; const branch = (a, b, name, color) => { if (b > a) series.push(curve(name, color, sample(a, b, u => lens({ f, u }).v, 181))); }; if (f < 0) branch(5, 100, '虚像分支', C.blue); else { branch(5, Math.min(100, 250 * f / (250 + f)), '虚像分支', C.blue); branch(Math.max(5, 250 * f / (250 - f)), 100, '实像分支', C.mint); } return { metrics: [met('像距（焦点处用状态说明）', q.v, 'cm'), met('横向放大率', q.M), met('带符号焦距', f, 'cm'), met('像在无穷远', q.infinity ? 1 : 0)], xLabel: '物距 u / cm', yLabel: '像距 v / cm', series, note: q.infinity ? '物体在焦点：出射平行光，像在无穷远；像距与放大率指标中的 0 仅为有限占位值。曲线分支在 |v|=250 cm 截止。' : q.v > 0 ? '右侧倒立实像；曲线分支在 |v|=250 cm 截止，近焦点的像可能在画面外。' : '左侧正立虚像，虚线为光线的反向延长线；曲线分支在 |v|=250 cm 截止。' }; },
    draw(ctx, w, h, p) { const f = p.type === 'diverging' ? -p.f : p.f, q = lens({ ...p, f }), cx = w * .51, cy = h * .53, scale = Math.min((w * .42) / Math.max(p.u, Math.abs(f) * 1.5, 20), (h * .27) / p.height), ox = cx - p.u * scale, oy = cy - p.height * scale, right = w - 18; caption(ctx, w, '近轴主光线构图', q.infinity ? '焦点处：出射光平行' : `v = ${q.v.toFixed(2)} cm · M = ${q.M.toFixed(2)}`); line(ctx, 12, cy, w - 12, cy); line(ctx, cx, 58, cx, h - 44, C.blue, 3); arrow(ctx, ox, cy, ox, oy, C.mint); text(ctx, '物', ox, cy + 20, C.mint, 11, 'center'); for (const sign of [-1, 1]) { const fx = cx + sign * Math.abs(f) * scale; dot(ctx, fx, cy, 3, C.amber); text(ctx, 'F', fx, cy + 18, C.amber, 10, 'center'); } const yEnd1 = oy + (right - cx) * p.height / f, yEnd2 = cy + (right - cx) * p.height / p.u; ctx.save(); ctx.beginPath(); ctx.rect(10, 54, w - 20, h - 85); ctx.clip(); line(ctx, ox, oy, cx, oy, C.amber, 2); line(ctx, cx, oy, right, yEnd1, C.amber, 2); line(ctx, ox, oy, right, yEnd2, C.pink, 2); if (!q.infinity) { const ix = cx + q.v * scale, iy = cy - q.M * p.height * scale; if (q.v < 0) { ctx.setLineDash([4, 4]); line(ctx, cx, oy, ix, iy, C.amber); line(ctx, cx, cy, ix, iy, C.pink); ctx.setLineDash([]); } arrow(ctx, ix, cy, ix, iy, C.blue); } ctx.restore(); if (!q.infinity && (cx + q.v * scale < 10 || cx + q.v * scale > w - 10 || Math.abs(q.M * p.height * scale) > h * .4)) text(ctx, '像超出当前视野；数值见指标', w / 2, h - 16, C.blue, 11, 'center'); else text(ctx, q.infinity ? '平行光束 → 无穷远像' : q.v > 0 ? '实像：光线实际相交' : '虚像：反向延长线相交', w / 2, h - 16, C.blue, 11, 'center'); },
    validate() { return [test('物在 2f 时像在 2f', lens({ f: 10, u: 20 }).v, 20), test('焦内 u=5,f=10 的虚像放大率', lens({ f: 10, u: 5 }).M, 2), test('焦点处识别无穷远', lens({ f: 10, u: 10 }).infinity ? 1 : 0, 1), test('发散透镜虚像距', lens({ f: -10, u: 20 }).v, -20 / 3)]; }
  });

  add({
    id: 'ideal-gas', chapter: 12, title: '理想气体状态与压强', subtitle: 'IDEAL GAS & KINETIC PRESSURE',
    description: '连接宏观状态方程与分子平动动能，检验等温和等容关系。',
    formula: 'pV=nRT；p=⅓ρvᵣₘₛ²；⟨ε平动⟩=3kBT/2；vᵣₘₛ=√(3RT/M)',
    assumptions: ['稀薄经典理想气体，热平衡，忽略分子间相互作用。', 'M 为摩尔质量；粒子画面仅为概念示意，不执行分子动力学或计算碰撞压强。'],
    explanation: '气体压强来自大量分子与容器壁交换动量的统计平均。理想气体状态方程给出压强、体积、温度和物质的量之间的关系，微观表达式则将压强连接到质量密度和分子速率平方的平均值。相同温度下不同气体的平均平动动能相同，但较轻分子的方均根速率更高。图中粒子只帮助理解概念，真正的定量结果直接来自状态方程和统计物理公式。',
    params: [num('n', '物质的量', 'mol', .1, 3, .1, 1), num('T', '温度', 'K', 100, 1000, 10, 300), num('V', '体积', 'L', 1, 50, 1, 24), num('M', '摩尔质量', 'g/mol', 2, 100, 1, 28), opt('view', '状态曲线', 'isotherm', [['isotherm', '等温 p–V'], ['isochore', '等容 p–T']])],
    presets: [
      preset('室温一摩尔', '观察接近常压的氮气状态。', { n: 1, T: 300, V: 24, M: 28, view: 'isotherm' }, ['记录压强。', '把体积从 24 L 改为 12 L。', '比较两次压强。'], '温度与物质的量固定时，体积减半，压强加倍。'),
      preset('等容升温', '固定容积时观察压强随温度线性增加。', { n: 1, T: 600, V: 20, M: 28, view: 'isochore' }, ['记录 600 K 的压强。', '将温度改为 300 K。', '比较分子平均动能与速率。'], '温度减半使压强与平均动能减半，方均根速率变为原来的 1/√2。'),
      preset('轻重气体', '相同温度比较氢与较重气体。', { n: 1, T: 300, V: 24, M: 2, view: 'isotherm' }, ['记录方均根速率与压强。', '将摩尔质量改为 32 g/mol。', '比较压强、平均动能和速率。'], '压强与平均平动动能不变，重分子的方均根速率更小。')
    ],
    compute(p) { const V = p.V * .001, M = p.M * .001; return { metrics: [met('气体压强', p.n * R * p.T / V / 1000, 'kPa'), met('方均根速率', Math.sqrt(3 * R * p.T / M), 'm/s'), met('单分子平均平动能', 1.5 * KB * p.T, 'J'), met('质量密度', p.n * M / V, 'kg/m³')], xLabel: p.view === 'isotherm' ? '体积 V / L' : '温度 T / K', yLabel: '压强 p / kPa', series: [curve(p.view === 'isotherm' ? '等温线' : '等容线', C.mint, p.view === 'isotherm' ? sample(1, 50, v => p.n * R * p.T / v) : sample(100, 1000, T => p.n * R * T / p.V))], note: '粒子动画为示意，未模拟实际分子碰撞。' }; },
    draw(ctx, w, h, p, t) { caption(ctx, w, '粒子运动示意 · 定量结果来自状态方程', '不是分子动力学仿真；粒子数量不代表真实分子数'); const x = 28, y = 68, ww = w - 56, hh = h - 113, speed = Math.sqrt(p.T / 300) * .2; ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.strokeRect(x, y, ww, hh); for (let i = 0; i < 28; i++) { const fx = ((i * .61803399 + t * speed * (i % 2 ? 1 : -1)) % 2 + 2) % 2, fy = ((i * .41421356 + t * speed * .7 * (i % 3 ? 1 : -1)) % 2 + 2) % 2, px = x + 8 + (fx > 1 ? 2 - fx : fx) * (ww - 16), py = y + 8 + (fy > 1 ? 2 - fy : fy) * (hh - 16); dot(ctx, px, py, 3, i % 4 ? C.mint : C.amber); } text(ctx, `${p.T} K · ${p.V} L · ${p.n.toFixed(1)} mol`, w / 2, h - 18, C.amber, 12, 'center'); },
    validate() { const T = 300, M = .028, n = 1, V = .024, rho = n * M / V, vrms2 = 3 * R * T / M; return [test('动力学压强与状态方程一致', rho * vrms2 / 3, n * R * T / V), test('等温压缩体积减半压强加倍', (n * R * T / (V / 2)) / (n * R * T / V), 2), test('阿伏伽德罗联系 R=NₐkB', 6.02214076e23 * KB, R)]; }
  });

  function maxwell(p, v, T = p.T) { const M = p.M / 1000, a = M / (2 * R * T); return 4 / Math.sqrt(PI) * a ** 1.5 * v * v * Math.exp(-a * v * v); }
  add({
    id: 'maxwell-speeds', chapter: 12, title: '麦克斯韦速率分布', subtitle: 'MAXWELL SPEED DISTRIBUTION',
    description: '比较最概然、平均与方均根速率，以及温度或分子质量引起的分布变化。',
    formula: 'f(v)=4π[M/(2πRT)]³ᐟ²v²e^(−Mv²/2RT)；vₚ=√(2RT/M)；v̄=√(8RT/πM)；vᵣₘₛ=√(3RT/M)',
    assumptions: ['三维平衡理想气体的速率概率密度，v≥0，经典非相对论范围。', '纵轴单位 s/m；面积表示概率。比较曲线始终使用同一摩尔质量。'],
    explanation: '同一温度下分子并不具有相同速率，而是服从连续的概率分布。速率空间的球壳体积因子使分布在零速率处为零，随后达到最概然速率，再以高斯尾部衰减。平均速率和方均根速率分别涉及一阶与二阶矩，通常都高于最概然速率。温度升高使分布向右移动且展宽，但总面积保持为一。摩尔质量增大时相同温度下分布向较低速率收缩。',
    params: [num('T', '温度', 'K', 100, 1500, 10, 300), num('M', '摩尔质量', 'g/mol', 2, 100, 1, 28), num('compare', '比较温度', 'K', 100, 1500, 10, 600), num('threshold', '速率阈值', 'm/s', 0, 4000, 50, 500)],
    presets: [
      preset('三种特征速率', '室温氮气中比较三种平均意义。', { T: 300, M: 28, compare: 600, threshold: 500 }, ['读取三种特征速率。', '找出曲线峰值位置。', '比较阈值以上概率。'], '最概然速率 < 平均速率 < 方均根速率；峰值不是平均值。'),
      preset('升温展宽', '高温分布更宽、更低且向右。', { T: 900, M: 28, compare: 300, threshold: 1000 }, ['比较两条分布峰。', '记录阈值以上概率。', '将主温度降至 300 K。'], '升温后高速分子比例上升，归一化面积仍为一。'),
      preset('轻分子高速', '比较氢气与氮气的速率尺度。', { T: 300, M: 2, compare: 600, threshold: 2000 }, ['记录氢气方均根速率。', '将摩尔质量改为 28 g/mol。', '比较速率尺度变化。'], '特征速率均与摩尔质量平方根的倒数成正比。')
    ],
    compute(p) { const a = R * p.T / (p.M / 1000), vmax = Math.sqrt(2 * R * Math.max(p.T, p.compare) / (p.M / 1000)) * 4.5, n = 1600, lower = Math.min(vmax, p.threshold), dv = (vmax - lower) / n; let prob = 0; for (let i = 0; i < n; i++) { const v = lower + (i + .5) * dv; prob += maxwell(p, v) * dv; } return { metrics: [met('最概然速率', Math.sqrt(2 * a), 'm/s'), met('平均速率', Math.sqrt(8 * a / PI), 'm/s'), met('方均根速率', Math.sqrt(3 * a), 'm/s'), met('阈值以上概率（数值积分）', prob * 100, '%')], xLabel: '速率 v / m·s⁻¹', yLabel: '速率概率密度 / s·m⁻¹', series: [curve(`${p.T} K`, C.mint, sample(0, vmax, v => maxwell(p, v), 361)), curve(`${p.compare} K`, C.amber, sample(0, vmax, v => maxwell(p, v, p.compare), 361))], note: '分布函数为三维速率分布；概率用中点积分，绘图区截在较高温度最概然速率的 4.5 倍。' }; },
    draw(ctx, w, h, p) { caption(ctx, w, '速率球壳的统计分布', '曲线面积 = 概率；此图为数值分布'); const vp = Math.sqrt(2 * R * p.T / (p.M / 1000)), vmax = Math.sqrt(2 * R * Math.max(p.T, p.compare) / (p.M / 1000)) * 3.6, ymax = Math.max(maxwell(p, vp), maxwell(p, Math.sqrt(2 * R * p.compare / (p.M / 1000)), p.compare)) * 1.12, x = 28, y = 64, ww = w - 52, hh = h - 108; const pts = sample(0, vmax, v => maxwell(p, v)); graph(ctx, x, y, ww, hh, pts, 0, vmax, 0, ymax); graph(ctx, x, y, ww, hh, sample(0, vmax, v => maxwell(p, v, p.compare)), 0, vmax, 0, ymax, C.amber); for (const [v, label, color] of [[vp, 'vₚ', C.blue], [Math.sqrt(8 * R * p.T / (PI * p.M / 1000)), 'v̄', C.pink], [Math.sqrt(3 * R * p.T / (p.M / 1000)), 'vᵣₘₛ', C.amber]]) { const xx = x + v / vmax * ww; line(ctx, xx, y + hh, xx, y + hh - 18, color, 2); text(ctx, label, xx, y + hh + 18, color, 11, 'center'); } text(ctx, `绿色 ${p.T} K / 琥珀 ${p.compare} K`, 28, h - 12, C.mint, 11); },
    validate() { const p = { T: 300, M: 28 }, vmax = 5000, n = 10000, dv = vmax / n; let area = 0, second = 0; for (let i = 0; i < n; i++) { const v = (i + .5) * dv, f = maxwell(p, v); area += f * dv; second += v * v * f * dv; } return [test('分布积分归一化', area, 1, 1e-6), test('二阶矩给出 3RT/M', second, 3 * R * p.T / .028, 1e-6)]; }
  });

  function gasPath(p, u) { const gamma = 1 + 2 / p.dof, x = u, ratio = p.V2 / p.V1, Cv = p.dof / 2 * R; let V, T, P, W, Q, dU; if (p.mode === 'isochoric') { V = p.V1; T = p.T1 + (p.T2 - p.T1) * x; W = 0; } else { V = p.V1 * Math.pow(ratio, x); if (p.mode === 'isothermal') { T = p.T1; W = p.n * R * p.T1 * Math.log(V / p.V1); } else if (p.mode === 'isobaric') { T = p.T1 * V / p.V1; W = p.n * R * p.T1 * (V / p.V1 - 1); } else { T = p.T1 * Math.pow(p.V1 / V, gamma - 1); W = p.n * Cv * (p.T1 - T); } } P = p.n * R * T / (V * .001); dU = p.n * Cv * (T - p.T1); Q = dU + W; return { V, T, P, W, Q, dU, gamma }; }
  add({
    id: 'thermodynamic-paths', chapter: 13, title: '热力学过程与第一定律', subtitle: 'THERMODYNAMIC PATHS',
    description: '在统一正号约定下比较等温、等压、等容与可逆绝热过程。',
    formula: 'ΔU=Q−W；W=∫p dV（气体对外做功为正）；U=nCᵥT；γ=1+2/f',
    assumptions: ['固定物质的量，理想气体，热容恒定；f 为有效自由度，Cᵥ=fR/2。', '过程准静态；绝热为可逆绝热。等容过程用 T₂，其他过程用 V₂，未参与的参数会明确说明。'],
    explanation: '内能是状态函数，但传热与做功依赖具体过程。这里约定气体吸热为正、气体对外做功为正，因此第一定律写作内能增加等于吸热减做功。等温理想气体内能不变，吸热全部转化为功；等容过程中无体积功；等压过程需要同时支付升温与膨胀所需能量；可逆绝热过程中无热交换，膨胀功来自内能下降。不同路径即使连接相关状态也可能具有不同的能量收支。',
    params: [opt('mode', '过程类型', 'isothermal', [['isothermal', '等温'], ['isobaric', '等压'], ['isochoric', '等容'], ['adiabatic', '可逆绝热']]), num('n', '物质的量', 'mol', .1, 3, .1, 1), num('T1', '初温', 'K', 150, 800, 10, 300), num('V1', '初体积', 'L', 2, 30, 1, 10), num('V2', '末体积（等容忽略）', 'L', 2, 50, 1, 20), num('T2', '末温（仅等容）', 'K', 100, 1000, 10, 600), opt('dof', '有效自由度', 3, [[3, '单原子：3'], [5, '双原子：5']])],
    presets: [
      preset('等温膨胀', '体积加倍时检查热与功相等。', { mode: 'isothermal', n: 1, T1: 300, V1: 10, V2: 20, T2: 600, dof: 3 }, ['记录末态内能变化。', '比较吸热与做功。', '切换为绝热过程。'], '等温时 ΔU=0、Q=W；绝热膨胀时 Q=0，温度下降。'),
      preset('等容加热', '不发生体积功时将温度加倍。', { mode: 'isochoric', n: 1, T1: 300, V1: 10, V2: 20, T2: 600, dof: 3 }, ['检查 p–V 图的竖直路径。', '比较 Q 与 ΔU。', '切换自由度为 5。'], '等容时 W=0，热量全部增加内能；更多自由度需要更多热量。'),
      preset('绝热压缩', '压缩时外界对气体做功并升温。', { mode: 'adiabatic', n: 1, T1: 300, V1: 20, V2: 5, T2: 600, dof: 5 }, ['观察末温升高。', '检查气体对外做功的负号。', '切换为等压压缩进行比较。'], '绝热压缩 Q=0、W<0、ΔU>0，外界做功转化为内能。')
    ],
    timeUnit: '演示进度', timeScale: .12,
    compute(p, t = 0) { const q = gasPath(p, 1), current = gasPath(p, Math.max(0, Math.min(1, t))); return { metrics: [met('末态累计对外做功 W', q.W, 'J'), met('末态累计吸热 Q', q.Q, 'J'), met('末态内能变化 ΔU', q.dU, 'J'), met('末温', q.T, 'K'), met('当前温度', current.T, 'K'), met('当前压强', current.P / 1000, 'kPa')], xLabel: '体积 V / L', yLabel: '压强 p / kPa', series: [curve('准静态路径', C.mint, sample(0, 1, u => u).map(z => { const r = gasPath(p, z[0]); return [r.V, r.P / 1000]; }))], note: p.mode === 'isochoric' ? '等容过程使用 T₂；V₂ 参数不参与。W>0 表示气体对外做功。' : '当前过程使用 V₂；T₂ 参数不参与，末温由过程方程确定。' }; },
    draw(ctx, w, h, p, t) { const u = Math.max(0, Math.min(1, t)), q = gasPath(p, u), end = gasPath(p, 1), x = w * .2, y = 70, ww = w * .42, hh = h - 118, frac = .25 + .6 * q.V / (p.mode === 'isochoric' ? p.V1 : Math.max(p.V1, p.V2)), py = y + hh * (1 - frac); caption(ctx, w, '活塞状态演示 · 末态停止', `u=${u.toFixed(2)} · T=${q.T.toFixed(1)} K · p=${(q.P / 1000).toFixed(1)} kPa`); rect(ctx, x, py, ww, y + hh - py, '#214a4b'); line(ctx, x, y, x, y + hh, C.blue, 3); line(ctx, x + ww, y, x + ww, y + hh, C.blue, 3); line(ctx, x, y + hh, x + ww, y + hh, C.blue, 3); rect(ctx, x - 4, py - 5, ww + 8, 10, C.amber); line(ctx, x + ww / 2, py - 5, x + ww / 2, py - 26, C.amber, 4); text(ctx, `V=${q.V.toFixed(1)} L`, x + ww / 2, y + hh - 10, C.mint, 11, 'center'); const tx = w * .69; text(ctx, `Q ${end.Q.toFixed(0)} J`, tx, h * .44, C.pink, 11); text(ctx, `W ${end.W.toFixed(0)} J`, tx, h * .56, C.amber, 11); text(ctx, `ΔU ${end.dU.toFixed(0)} J`, tx, h * .68, C.mint, 11); text(ctx, '末态：ΔU = Q − W', w / 2, h - 16, C.blue, 12, 'center'); },
    validate() { const p = { n: 1, T1: 300, V1: 10, V2: 20, T2: 600, dof: 3, mode: 'isothermal' }, iso = gasPath(p, 1), ad = gasPath({ ...p, mode: 'adiabatic' }, 1); return [test('等温膨胀功为 nRT ln2', iso.W, R * 300 * Math.log(2)), test('可逆绝热 Q=0', ad.Q, 0), test('绝热 pV^γ 守恒', ad.P * (ad.V ** ad.gamma), (R * 300 / .01) * (10 ** ad.gamma)), test('等容 W=0', gasPath({ ...p, mode: 'isochoric' }, 1).W, 0)]; }
  });

  function carnot(p) { const gamma = 1 + 2 / p.dof, factor = Math.pow(p.Th / p.Tc, 1 / (gamma - 1)), V1 = p.V1, V2 = V1 * p.ratio, V3 = V2 * factor, V4 = V1 * factor, Qh = p.n * R * p.Th * Math.log(p.ratio), Qc = p.n * R * p.Tc * Math.log(p.ratio); const paths = [sample(0, 1, s => s).map(z => { const V = V1 * Math.pow(p.ratio, z[0]); return [V, p.n * R * p.Th / (V * .001) / 1000]; }), sample(0, 1, s => s).map(z => { const V = V2 * Math.pow(factor, z[0]); const T = p.Th * Math.pow(V2 / V, gamma - 1); return [V, p.n * R * T / (V * .001) / 1000]; }), sample(0, 1, s => s).map(z => { const V = V3 / Math.pow(p.ratio, z[0]); return [V, p.n * R * p.Tc / (V * .001) / 1000]; }), sample(0, 1, s => s).map(z => { const V = V4 / Math.pow(factor, z[0]); const T = p.Tc * Math.pow(V4 / V, gamma - 1); return [V, p.n * R * T / (V * .001) / 1000]; })]; return { gamma, V1, V2, V3, V4, Qh, Qc, W: Qh - Qc, eta: 1 - p.Tc / p.Th, paths }; }
  add({
    id: 'carnot-cycle', chapter: 13, title: '卡诺循环与效率极限', subtitle: 'CARNOT ENGINE',
    description: '沿两条等温线与两条绝热线运行，检查循环净功与热库熵收支。',
    formula: 'η=1−Tc/Th；Qh=nRTh ln(V₂/V₁)；|Qc|=nRTc ln(V₂/V₁)；W=Qh−|Qc|',
    assumptions: ['完全可逆理想气体热机，恒定热容，Th>Tc；冷库温度始终取不大于 Th−10 K。', '四过程无耗散、无有限温差传热；效率为给定温度热库之间热机的理论上限。'],
    explanation: '卡诺热机由高温等温膨胀、绝热膨胀、低温等温压缩和绝热压缩构成。循环结束时工质回到初态，因此总内能变化为零，净吸热等于净功。可逆循环中高温吸热与低温放热的熵量大小相等，热库总熵变化为零。效率只取决于两个热库的绝对温度，与工质种类和循环大小无关，但每循环的功仍取决于物质的量和膨胀比。',
    params: [num('Th', '热库温度', 'K', 350, 1200, 10, 600), num('Tc', '冷库温度', 'K', 100, 340, 10, 300), num('n', '工质物质的量', 'mol', .1, 2, .1, 1), num('V1', '起点体积', 'L', 1, 10, 1, 3), num('ratio', '等温膨胀比', '', 1.2, 4, .1, 2), opt('dof', '有效自由度', 3, [[3, '单原子：3'], [5, '双原子：5']])],
    presets: [
      preset('一半热量变为功', '600 K 与 300 K 热库之间的可逆循环。', { Th: 600, Tc: 300, n: 1, V1: 3, ratio: 2, dof: 3 }, ['沿颜色依次追踪四条路径。', '比较吸热、放热与净功。', '检查效率是否为 50%。'], '循环净功等于 p–V 图包围面积，效率为 1−300/600=50%。'),
      preset('缩小温差', '温差变小时检查效率下降。', { Th: 400, Tc: 300, n: 1, V1: 3, ratio: 2, dof: 3 }, ['记录效率。', '将热库温度提高到 800 K。', '比较热库温差与效率。'], '在固定冷库温度下提高热库温度会提高理论效率。'),
      preset('扩大循环', '改变膨胀比与自由度，区分功和效率。', { Th: 600, Tc: 300, n: 1, V1: 3, ratio: 3, dof: 5 }, ['记录净功与效率。', '将膨胀比改为 1.5。', '再切换自由度为 3。'], '膨胀比改变循环功，自由度改变绝热线形状，但给定热库温度的效率不变。')
    ],
    timeUnit: '循环进度', timeScale: .08,
    compute(p) { const q = carnot(p); return { metrics: [met('可逆热机效率', 100 * q.eta, '%'), met('每循环净功', q.W, 'J'), met('从热库吸热', q.Qh, 'J'), met('向冷库放热量', q.Qc, 'J'), met('热库总熵变化', -q.Qh / p.Th + q.Qc / p.Tc, 'J/K')], xLabel: '体积 V / L', yLabel: '压强 p / kPa', series: q.paths.map((points, i) => curve(['高温等温膨胀', '绝热膨胀', '低温等温压缩', '绝热压缩'][i], [C.pink, C.amber, C.blue, C.mint][i], points)) }; },
    draw(ctx, w, h, p, t) { const q = carnot(p), x = 32, y = 64, ww = w - 60, hh = h - 110, maxV = q.V3 * 1.08, maxP = q.paths[0][0][1] * 1.12; caption(ctx, w, '可逆状态循环 · 非实际转速仿真', `η = ${(q.eta * 100).toFixed(1)}% · W = ${q.W.toFixed(0)} J / cycle`); q.paths.forEach((points, i) => graph(ctx, x, y, ww, hh, points, 0, maxV, 0, maxP, [C.pink, C.amber, C.blue, C.mint][i])); const index = Math.floor(((t % 1 + 1) % 1) * 964), phase = Math.floor(index / 241), idx = index % 241, point = q.paths[phase][idx]; dot(ctx, x + point[0] / maxV * ww, y + hh - point[1] / maxP * hh, 6, C.white); text(ctx, 'p', 17, y + 2, C.blue); text(ctx, 'V', w - 19, y + hh + 3, C.blue); text(ctx, '粉：热等温 · 蓝：冷等温 · 其余：绝热', 20, h - 15, C.blue, 10); },
    validate() { const p = { Th: 600, Tc: 300, n: 1, V1: 3, ratio: 2, dof: 3 }, q = carnot(p); let work = 0; q.paths.forEach(points => { for (let i = 1; i < points.length; i++) work += (points[i][1] + points[i - 1][1]) / 2 * (points[i][0] - points[i - 1][0]); }); return [test('600 K/300 K 效率为 50%', q.eta, .5), test('闭合 p–V 曲线积分等于净热', work, q.W, 2e-5), test('可逆热库总熵为零', -q.Qh / p.Th + q.Qc / p.Tc, 0), test('绝热回程温度恢复热库温度', p.Tc * Math.pow(q.V4 / q.V1, q.gamma - 1), p.Th)]; }
  });

  function entropyState(p, u) { const Cv = p.dof / 2 * R; if (p.mode === 'expansion') { const V = p.V1 * Math.pow(p.ratio, u); return { T1: p.T1, T2: p.T1, S: p.n1 * R * Math.log(V / p.V1), S1: p.n1 * R * Math.log(V / p.V1), S2: 0, Q: 0, Tf: p.T1 }; } const Tf = (p.n1 * p.T1 + p.n2 * p.T2) / (p.n1 + p.n2), T1 = p.T1 + (Tf - p.T1) * u, T2 = p.T2 + (Tf - p.T2) * u, S1 = p.n1 * Cv * Math.log(T1 / p.T1), S2 = p.n2 * Cv * Math.log(T2 / p.T2); return { T1, T2, S: S1 + S2, S1, S2, Q: p.n1 * Cv * (T1 - p.T1), Tf }; }
  add({
    id: 'entropy-processes', chapter: 13, title: '不可逆过程与熵增', subtitle: 'ENTROPY GENERATION',
    description: '比较真空自由膨胀和两个有限热体的热平衡，用可逆参考路径计算熵。',
    formula: '自由膨胀 ΔS=nR ln(Vf/Vi)；热平衡 Tf=(n₁T₁+n₂T₂)/(n₁+n₂)；ΔS=ΣnᵢCᵥln(Tf/Tᵢ)',
    assumptions: ['孤立整体、理想气体、恒定摩尔热容；自由膨胀进入真空，无功无热交换。', '热接触模式为两个刚性容器中的同类气体，仅交换热量、不混合，不计算混合熵。', '过程参数 u 是状态演示进度，不代表真实时间；动画不声称瞬态温度场或分子流模拟。', '三维双腔装置要求两腔均有正容积，体积比从 1.1 起；公式仍包含体积比为 1 的无膨胀极限，忽略阀门死体积。'],
    explanation: '熵是状态函数，实际不可逆过程中的熵变可以借助连接同一初末态的可逆参考过程计算。理想气体向真空自由膨胀时没有对外做功，也没有吸热，温度保持不变，但可访问的空间增大使熵增加。两个有限热体在孤立整体中接触，能量守恒决定共同末温，热体失去的熵小于冷体得到的熵，整体熵增加。图中的中间状态只是帮助理解的连续进度，并非真实过程动力学。',
    params: [opt('mode', '不可逆过程', 'contact', [['contact', '有限热体热接触'], ['expansion', '理想气体自由膨胀']]), num('n1', '气体/热体 1 物质的量', 'mol', .1, 3, .1, 1), num('n2', '热体 2 物质的量', 'mol', .1, 3, .1, 1), num('T1', '初温 T₁', 'K', 100, 1000, 10, 600), num('T2', '初温 T₂', 'K', 100, 1000, 10, 300), num('V1', '初体积（自由膨胀）', 'L', 1, 20, 1, 5), num('ratio', '自由膨胀体积比', '', 1.1, 5, .1, 2), opt('dof', '有效自由度', 3, [[3, '单原子：3'], [5, '双原子：5']])],
    timeUnit: '演示进度', timeScale: .12,
    presets: [
      preset('冷热接触', '等量 600 K 与 300 K 热体达到共同温度。', { mode: 'contact', n1: 1, n2: 1, T1: 600, T2: 300, V1: 5, ratio: 2, dof: 3 }, ['读取共同末温。', '比较两个热体熵变的符号。', '检查整体熵增。'], '共同温度为 450 K，整体能量守恒但总熵增加。'),
      preset('自由膨胀', '一摩尔气体进入两倍体积的真空空间。', { mode: 'expansion', n1: 1, n2: 1, T1: 300, T2: 300, V1: 5, ratio: 2, dof: 3 }, ['检查温度与吸热。', '记录体积加倍的熵变。', '把体积比改为 4。'], '温度不变，Q=W=0；体积比 4 的熵变是体积比 2 的两倍。'),
      preset('等温无温差', '相同温度的热体不产生热流和熵。', { mode: 'contact', n1: 1, n2: 2, T1: 400, T2: 400, V1: 5, ratio: 2, dof: 5 }, ['确认两热体初温相同。', '检查总熵变化。', '将 T₁ 提高到 800 K。'], '没有温差时熵产为零；增加温差后出现正的整体熵变。')
    ],
    compute(p, t = 0) { const q = entropyState(p, 1), current = entropyState(p, Math.max(0, Math.min(1, t))); return { metrics: [met('末态整体熵变', q.S, 'J/K'), met('末态部分 1 熵变', q.S1, 'J/K'), met('末态部分 2 熵变', q.S2, 'J/K'), met('平衡/末态温度', q.Tf, 'K'), met('末态热体 1 吸热', q.Q, 'J'), met('当前整体熵变', current.S, 'J/K')], xLabel: '状态演示进度 u（非时间）', yLabel: '熵变 / J·K⁻¹', series: [curve('整体', C.mint, sample(0, 1, u => entropyState(p, u).S)), curve('部分 1', C.pink, sample(0, 1, u => entropyState(p, u).S1)), curve('部分 2', C.blue, sample(0, 1, u => entropyState(p, u).S2))], note: p.mode === 'expansion' ? '自由膨胀使用 n₁、T₁、V₁ 和体积比；其他热体参数不参与。中间进度不是瞬态流场。' : '仅交换热、不混合；V₁ 与体积比不参与。进度只是满足能量守恒的状态插值。' }; },
    draw(ctx, w, h, p, t) { const u = Math.max(0, Math.min(1, t)), q = entropyState(p, u); caption(ctx, w, '孤立整体的熵不会减少', `u = ${u.toFixed(2)} · 演示进度；末态停止`); const x = 25, y = 75, ww = (w - 66) / 2, hh = h - 130; if (p.mode === 'contact') { const tempColor = T => `rgb(${Math.round(45 + T / 1000 * 155)},${Math.round(100 + (1 - T / 1000) * 65)},${Math.round(180 - T / 1000 * 95)})`; rect(ctx, x, y, ww, hh, tempColor(q.T1)); rect(ctx, x + ww + 16, y, ww, hh, tempColor(q.T2)); text(ctx, `${q.T1.toFixed(0)} K`, x + ww / 2, y + hh / 2, C.white, 16, 'center'); text(ctx, `${q.T2.toFixed(0)} K`, x + ww * 1.5 + 16, y + hh / 2, C.white, 16, 'center'); if (p.T1 !== p.T2 && u < 1) arrow(ctx, w / 2 + (p.T1 > p.T2 ? -19 : 19), y + hh + 15, w / 2 + (p.T1 > p.T2 ? 19 : -19), y + hh + 15, C.amber); } else { const full = w - 50, fill = 1 / p.ratio + (1 - 1 / p.ratio) * u; ctx.strokeStyle = C.blue; ctx.strokeRect(x, y, full, hh); rect(ctx, x + 2, y + 2, (full - 4) * fill, hh - 4, '#235650'); line(ctx, x + full / p.ratio, y, x + full / p.ratio, y + hh, C.faint, 2); text(ctx, '初始隔板位置', x + 8, y + 20, C.blue, 10); text(ctx, '空间占据示意', x + full / 2, y + hh / 2 + 10, C.mint, 12, 'center'); } text(ctx, `ΔS整体 = ${q.S.toFixed(3)} J/K`, w / 2, h - 14, C.mint, 13, 'center'); },
    validate() { const p = { mode: 'contact', n1: 1, n2: 1, T1: 600, T2: 300, dof: 3, V1: 5, ratio: 2 }, q = entropyState(p, 1); return [test('等量热体共同末温 450 K', q.Tf, 450), test('孤立双热体总能量守恒', (p.n1 + p.n2) * q.Tf, p.n1 * p.T1 + p.n2 * p.T2), test('等温热体熵产为零', entropyState({ ...p, T1: 300 }, 1).S, 0), test('自由膨胀熵变 nR ln2', entropyState({ ...p, mode: 'expansion' }, 1).S, R * Math.log(2)), test('无膨胀极限熵变为零', entropyState({ ...p, mode: 'expansion', ratio: 1 }, 1).S, 0)]; }
  });
})();

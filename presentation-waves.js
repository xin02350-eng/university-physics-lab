/* Exact, nonvisual state adapters. Input t has already received model.timeScale.
 * Lengths m, time s for waves; entropy uses source state progress (not seconds).
 * These adapters never mutate model parameters, metadata or compute functions.
 */
(function () {
  'use strict';
  const V = window.PhysicsViewData = window.PhysicsViewData || {};
  const TAU = 2 * Math.PI, R = 8.314462618;
  const clampProgress = t => Math.max(0, Math.min(1, t));

  V['beat-lissajous'] = function (p, t) {
    const phase1 = TAU * p.f1 * t, phase2 = TAU * p.f2 * t + p.phi;
    const x1 = p.A * Math.cos(phase1), x2 = p.A * Math.cos(phase2);
    const beatFrequency = Math.abs(p.f1 - p.f2);
    return { x1, x2, sum: x1 + x2, beatFrequency,
      beatPeriod: beatFrequency === 0 ? 0 : 1 / beatFrequency,
      envelope: 2 * p.A * Math.abs(Math.cos((phase1 - phase2) / 2)),
      phase1, phase2 };
  };

  V['travelling-wave'] = function (p, t) {
    const k = TAU / p.lambda, omega = TAU * p.f;
    const direction = p.direction === 'right' ? 1 : -1;
    const phase = x => k * x - direction * omega * t;
    return { k, omega, c: p.f * p.lambda, direction,
      at: x => p.A * Math.cos(phase(x)),
      velocityAt: x => direction * p.A * omega * Math.sin(phase(x)) };
  };

  V['standing-wave'] = function (p, t) {
    const speed = Math.sqrt(p.F / p.mu), k = p.n * Math.PI / p.L;
    const frequency = p.n * speed / (2 * p.L), omega = TAU * frequency;
    return { frequency, omega, k, speed,
      nodes: Array.from({ length: p.n + 1 }, (_, i) => i * p.L / p.n),
      at: x => p.A * Math.sin(k * x) * Math.cos(omega * t),
      velocityAt: x => -p.A * omega * Math.sin(k * x) * Math.sin(omega * t) };
  };

  V['acoustic-doppler'] = function (p) {
    // Source velocity >0 points toward observer; observer velocity >0 points
    // toward source. Both speeds are relative to the stationary medium, m/s.
    const ratio = (p.c + p.vo) / (p.c - p.vs);
    return { observed: p.f * ratio, ratio, sourceVelocity: p.vs,
      observerVelocity: p.vo, c: p.c, frequency: p.f };
  };

  V['entropy-processes'] = function (p, t, m) {
    const progress = clampProgress(t), r = m.compute(p, t), finalS = r.metrics[0].value;
    if (p.mode === 'expansion') {
      // Free ideal-gas expansion into vacuum: Q=W=0, T unchanged.
      // V(u)=V1*ratio^u matches the source entropyState, even at ratio=1.
      const S1 = p.n1 * R * Math.log(Math.pow(p.ratio, progress));
      return { progress, T1: p.T1, T2: p.T1, Tf: p.T1, S1, S2: 0,
        totalS: S1, finalS, Q1: 0, Q2: 0,
        volumeFraction: Math.pow(p.ratio, progress - 1), mode: p.mode };
    }
    const Cv = p.dof / 2 * R, Tf = (p.n1 * p.T1 + p.n2 * p.T2) / (p.n1 + p.n2);
    const T1 = p.T1 + (Tf - p.T1) * progress, T2 = p.T2 + (Tf - p.T2) * progress;
    const S1 = p.n1 * Cv * Math.log(T1 / p.T1), S2 = p.n2 * Cv * Math.log(T2 / p.T2);
    // Q1,Q2 are heat received by each rigid subsystem, J; their sum is zero.
    const Q1 = p.n1 * Cv * (T1 - p.T1), Q2 = p.n2 * Cv * (T2 - p.T2);
    return { progress, T1, T2, Tf, S1, S2, totalS: S1 + S2, finalS,
      Q1, Q2, volumeFraction: 1, mode: p.mode };
  };
})();

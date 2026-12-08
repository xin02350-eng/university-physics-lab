/* Small platform shims and capability checks; no library or model downgrade. */
(function () {
  'use strict';
  var C = window.PhysicsCompatibility = { mode: 'pending', pixelRatioLimit: 1.75 };
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse) C.pixelRatioLimit = 1.25;
  C.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function define(object, name, fn) { Object.defineProperty(object, name, { value: fn, configurable: true, writable: true }); }
  if (!Array.prototype.at) define(Array.prototype, 'at', function (i) { i = Math.trunc(Number(i)) || 0; return this[i < 0 ? this.length + i : i]; });
  if (!Object.fromEntries) Object.fromEntries = function (entries) { var out = {}; Array.from(entries).forEach(function (p) { Object.defineProperty(out, p[0], { value: p[1], enumerable: true, writable: true, configurable: true }); }); return out; };
  if (!Object.hasOwn) Object.hasOwn = function (object, key) { return Object.prototype.hasOwnProperty.call(object, key); };
  if (!String.prototype.replaceAll) define(String.prototype, 'replaceAll', function (search, replacement) {
    if (search instanceof RegExp) { if (!search.global) throw new TypeError('replaceAll requires a global RegExp'); return String(this).replace(search, replacement); }
    return String(this).replace(new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replacement);
  });
  if (!Element.prototype.checkVisibility) define(Element.prototype, 'checkVisibility', function (options) {
    options = options || {}; if (!this.getClientRects().length) return false;
    for (var el = this; el; el = el.parentElement) {
      var style = getComputedStyle(el);
      if (style.display === 'none' || style.contentVisibility === 'hidden') return false;
      if ((options.checkVisibilityCSS || options.visibilityProperty) && /hidden|collapse/.test(style.visibility)) return false;
      if ((options.checkOpacity || options.opacityProperty) && Number(style.opacity) === 0) return false;
    }
    return true;
  });
  if (!CanvasRenderingContext2D.prototype.roundRect) define(CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, w, h, radii) {
    var r = Array.isArray(radii) ? radii.slice() : [radii === undefined ? 0 : radii];
    if (!r.length || r.length > 4) throw new RangeError('Invalid corner radii');
    r = r.map(function (v) { var n = typeof v === 'object' ? Math.min(v.x, v.y) : Number(v); if (n < 0) throw new RangeError('Negative radius'); return n; });
    if (r.length === 1) r = [r[0], r[0], r[0], r[0]];
    else if (r.length === 2) r = [r[0], r[1], r[0], r[1]];
    else if (r.length === 3) r = [r[0], r[1], r[2], r[1]];
    if (w < 0) { x += w; w = -w; r = [r[1], r[0], r[3], r[2]]; }
    if (h < 0) { y += h; h = -h; r = [r[3], r[2], r[1], r[0]]; }
    var scale = Math.min(1, w / (r[0] + r[1] || 1), w / (r[2] + r[3] || 1), h / (r[0] + r[3] || 1), h / (r[1] + r[2] || 1));
    r = r.map(function (n) { return n * scale; });
    this.moveTo(x + r[0], y); this.lineTo(x + w - r[1], y); this.arcTo(x + w, y, x + w, y + r[1], r[1]);
    this.lineTo(x + w, y + h - r[2]); this.arcTo(x + w, y + h, x + w - r[2], y + h, r[2]);
    this.lineTo(x + r[3], y + h); this.arcTo(x, y + h, x, y + h - r[3], r[3]);
    this.lineTo(x, y + r[0]); this.arcTo(x, y, x + r[0], y, r[0]); this.closePath();
  });
  C.classify = function () {
    var canvas = document.createElement('canvas'), gl = null, mode = '2d';
    try {
      gl = canvas.getContext('webgl2', { antialias: true });
      if (gl) mode = typeof WeakRef === 'function' && typeof FinalizationRegistry === 'function' ? '187' : '162';
      else {
        gl = canvas.getContext('webgl', { antialias: true }) || canvas.getContext('experimental-webgl', { antialias: true });
        if (gl && gl.getExtension('OES_texture_half_float') && gl.getExtension('OES_texture_half_float_linear')) mode = '162';
      }
    } catch (error) { mode = '2d'; }
    if (gl) { var loss = gl.getExtension('WEBGL_lose_context'); if (loss) loss.loseContext(); }
    C.mode = mode; return mode;
  };
  // This guard itself uses ES5 so a browser unable to parse the main program
  // receives a readable entry instead of a silent empty experiment.
  try { new Function('var p={}; return p?.x ?? 0;'); }
  catch (error) {
    if (error.name === 'SyntaxError') document.addEventListener('DOMContentLoaded', function () {
      var app = document.getElementById('app');
      if (app) app.innerHTML = '<section style="padding:2rem;max-width:60rem;margin:auto;color:#294f3d"><h1>请使用较新的浏览器打开交互实验室</h1><p>可在 Edge、Chrome、Firefox 或 Safari 中打开本页面。</p><img src="assets/gallery-cover.jpg" alt="电子束实验器件展示" style="width:100%;height:auto"></section>';
    });
  }
})();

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

;
(function () {
  'use strict';
  const models = window.PHYSICS_MODELS = window.PHYSICS_MODELS || [];
  const G = 9.81, K = 8.9875517923e9, E0 = 8.8541878128e-12, MU0 = 4e-7 * Math.PI;
  const C = { mint:'#75e0ca', blue:'#80b7ef', amber:'#edc38c', pink:'#d99bb8', ink:'#10171b', muted:'#8b9ca6', white:'#e6eff1', grid:'#28363e' };
  const N = (key,label,unit,min,max,step,value) => ({key,label,unit,min,max,step,value});
  const O = (key,label,value,options) => ({key,label,value,options:options.map(a=>({value:a[0],label:a[1]}))});
  const M = (label,value,unit) => ({label,value,unit:unit || ''});
  const P = (name,description,values,steps,insight) => ({name,description,values,steps,insight});
  const curve = (name,color,end,f,n=201) => ({name,color,points:Array.from({length:n},(_,i)=>{const x=end*i/(n-1);return [x,f(x)];})});
  const R = (metrics,xLabel,yLabel,series,note) => ({metrics,xLabel,yLabel,series,note:note || ''});
  const test = (name,a,b,tol=1e-9) => ({name,pass:Number.isFinite(a)&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),detail:`计算 ${a.toPrecision(8)}；基准 ${b.toPrecision(8)}`});
  const clamp = (a,lo,hi) => Math.max(lo,Math.min(hi,a));
  const rad = d => d*Math.PI/180;
  function text(c,s,x,y,color=C.white,size=12,align='left') { c.fillStyle=color;c.font=`${size}px Segoe UI`;c.textAlign=align;c.textBaseline='middle';const bounds=c.__physicsBounds;if(bounds){const width=Math.min(bounds.w-20,c.measureText?c.measureText(String(s)).width:String(s).length*size);x=clamp(x,align==='right'?width+10:align==='center'?width/2+10:10,align==='left'?bounds.w-width-10:align==='center'?bounds.w-width/2-10:bounds.w-10);y=clamp(y,size/2+5,bounds.h-size/2-5);c.fillText(String(s),x,y,bounds.w-20);}else c.fillText(String(s),x,y); }
  function line(c,x1,y1,x2,y2,color=C.grid,width=1,dash) { c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash || []);c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]); }
  function arrow(c,x1,y1,x2,y2,color=C.mint,width=2) { line(c,x1,y1,x2,y2,color,width);const a=Math.atan2(y2-y1,x2-x1),z=7;c.beginPath();c.fillStyle=color;c.moveTo(x2,y2);c.lineTo(x2-z*Math.cos(a-.45),y2-z*Math.sin(a-.45));c.lineTo(x2-z*Math.cos(a+.45),y2-z*Math.sin(a+.45));c.closePath();c.fill(); }
  function ball(c,x,y,r,color=C.mint) { c.beginPath();c.fillStyle=color;c.arc(x,y,r,0,2*Math.PI);c.fill(); }
  function ring(c,x,y,r,color=C.mint,width=2) { c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.arc(x,y,r,0,2*Math.PI);c.stroke(); }
  function block(c,x,y,w,h,color=C.blue) { c.fillStyle=color;c.fillRect(x-w/2,y-h/2,w,h); }
  function spring(c,x1,y1,x2,y2,color=C.amber,n=11) { const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=-dy/L,uy=dx/L;c.beginPath();c.strokeStyle=color;c.lineWidth=2;c.moveTo(x1,y1);for(let i=1;i<n*2;i++){const u=i/(n*2),a=(i%2?1:-1)*5;c.lineTo(x1+u*dx+a*ux,y1+u*dy+a*uy);}c.lineTo(x2,y2);c.stroke(); }
  function ground(c,w,y) { line(c,20,y,w-20,y,C.muted,2);for(let x=25;x<w-20;x+=15)line(c,x,y,x-7,y+9,C.grid); }
  function trace(c,pts,map,color=C.mint,width=2,dash) { c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash||[]);pts.forEach((p,i)=>{const q=map(p);if(i)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);});c.stroke();c.setLineDash([]); }
  function dotCross(c,x,y,into,color=C.blue,r=7) { ring(c,x,y,r,color,1);if(into){line(c,x-r*.45,y-r*.45,x+r*.45,y+r*.45,color,1.5);line(c,x-r*.45,y+r*.45,x+r*.45,y-r*.45,color,1.5);}else ball(c,x,y,2,color); }
  function dim(c,x1,y,x2,s,color=C.muted) { line(c,x1,y,x2,y,color,1);line(c,x1,y-4,x1,y+4,color);line(c,x2,y-4,x2,y+4,color);text(c,s,(x1+x2)/2,y+13,color,11,'center'); }
  function add(m) { const draw=m.draw;m.draw=function(c,w,h,p,t){const previous=c.__physicsBounds;c.__physicsBounds={w,h};try{draw(c,w,h,p,t);}finally{c.__physicsBounds=previous;}};models.push(m); }

  const projectileState = p => {const a=rad(p.angle),vx=p.v*Math.cos(a),vy=p.v*Math.sin(a),flight=(vy+Math.sqrt(vy*vy+2*G*p.height))/G;return {vx,vy,flight,range:vx*flight,apex:p.height+vy*vy/(2*G)};};
  add({ id:'projectile',chapter:1,title:'抛体运动实验台',subtitle:'PROJECTILE FLIGHT',description:'从发射高度、初速与仰角出发，探索落点、最高点和飞行时间。',
    formula:'x = v₀ cosθ · t；y = h₀ + v₀ sinθ · t − gt²/2',
    assumptions:['均匀重力场，g = 9.81 m/s²','忽略空气阻力，理论落地高度 y = 0；机械球遇装置首次接触即截停，曲线与读数仍为理想弹道'],
    explanation:'把速度分解到水平与竖直方向，水平方向保持匀速，竖直方向受到恒定重力加速度。轨迹的弯曲来自竖直速度随时间减小。最高点的竖直速度为零，但水平速度仍然存在。提高发射高度会增加落地前的时间，因此同一初速与角度下射程更大。只有发射与落地等高时，四十五度才给出最大射程；本实验可直接观察高度改变后这一条件的失效。',
    params:[N('v','初速度','m/s',2,30,.5,15),N('angle','仰角','°',5,85,1,45),N('height','发射高度','m',0,15,.5,0)],
    presets:[P('45° 基准','等高发射，观察对称的上升与下降。',{v:15,angle:45,height:0},['播放发射，追踪薄荷色小球。','在最高点比较水平与竖直速度箭头。','将仰角改为 35°，比较射程。'],'等高时 45° 的射程最大，上下半程耗时相同。'),P('高台远射','相同初速下，高台为飞行提供额外时间。',{v:15,angle:35,height:10},['记录当前射程与飞行时间。','把发射高度逐步调到 0 m。','保持高度 10 m，再比较 35° 与 45°。'],'高台条件下最大射程角低于 45°。'),P('近乎竖直','大角度发射具有更高顶点，但水平航程较短。',{v:20,angle:75,height:2},['观察顶点附近的小球运动。','对比两个速度箭头的大小。','保持初速不变，把仰角减至 30°。'],'最高点仍有水平运动；高度与射程是不同的优化目标。')],timeScale:1,timeUnit:'s',
    compute(p,t=0){const s=projectileState(p),u=clamp(t,0,s.flight);return R([M('水平射程',s.range,'m'),M('飞行时间',s.flight,'s'),M('最高点',s.apex,'m'),M('当前速度',Math.hypot(s.vx,s.vy-G*u),'m/s')],'水平位移 x / m','高度 y / m',[{name:'弹道',color:C.mint,points:curve('',C.mint,s.flight,u=>p.height+s.vy*u-G*u*u/2).points.map(a=>[s.vx*a[0],Math.max(0,a[1])])}]);},
    draw(c,w,h,p,t){const s=projectileState(p),u=Math.max(0,t),tt=Math.min(u,s.flight),gx=35,gy=h-48,sx=Math.min((w-65)/Math.max(1,s.range),(h-100)/Math.max(1,s.apex)),sy=sx,map=a=>[gx+a[0]*sx,gy-a[1]*sy];ground(c,w,gy);line(c,gx,gy,gx,35,C.grid);const pts=curve('',C.mint,s.flight,q=>p.height+s.vy*q-G*q*q/2).points.map(a=>[s.vx*a[0],Math.max(0,a[1])]);trace(c,pts,map,C.mint,2,[4,5]);const q=map([s.vx*tt,p.height+s.vy*tt-G*tt*tt/2]);ball(c,q[0],q[1],7,C.mint);arrow(c,q[0],q[1],q[0]+s.vx*2,q[1],C.blue);arrow(c,q[0],q[1],q[0],q[1]-(s.vy-G*tt)*2,C.amber);text(c,'vₓ',Math.min(w-25,q[0]+s.vx*2),q[1]+15,C.blue,11);text(c,`t = ${tt.toFixed(2)} s`,w-20,22,C.white,12,'right');text(c,'水平匀速 · 竖直加速',20,22,C.muted,11);dim(c,gx,gy+16,gx+s.range*sx,`R = ${s.range.toFixed(1)} m`);},
    validate(){const s=projectileState({v:10,angle:45,height:0});return [test('等高 45° 射程 v²/g',s.range,100/G),test('落地高度为零',s.vy*s.flight-G*s.flight*s.flight/2,0)];}
  });

  add({id:'circular-motion',chapter:1,title:'圆周运动与向心加速度',subtitle:'CIRCULAR MOTION',description:'观察速度沿切线、加速度指向圆心，以及半径和周期之间的关系。',formula:'ω = 2π/T；v = ωr；aᶜ = ω²r',assumptions:['质点在水平面作匀速圆周运动','向心约束持续存在；不讨论驱动力来源'],explanation:'匀速圆周运动的速率不变，速度方向却不断改变，因此加速度并不为零。相邻时刻速度矢量的差指向圆心，极限下得到向心加速度。角速度由周期决定，线速度还与轨道半径成正比。保持周期减小半径会同时减小速率和向心加速度，而保持线速度减小半径则会增大向心加速度。画面中的两根矢量分别表示切向速度与径向加速度。',params:[N('r','轨道半径','m',.2,5,.1,2),N('period','周期','s',.5,8,.1,3)],presets:[P('矢量转盘','观察始终垂直的速度和加速度。',{r:2,period:3},['播放并追踪轨道上的质点。','在右侧位置辨认切向速度。','跟随一整周，验证加速度始终指向中心。'],'改变的是速度方向；速率保持不变。'),P('加倍半径','周期不变时，半径控制线速度。',{r:4,period:3},['记录线速度与向心加速度。','将半径从 4 m 降到 2 m。','比较两项数值缩小的倍数。'],'固定周期时，v 与 aᶜ 都正比于半径。'),P('快速旋转','缩短周期，体验向心加速度的平方放大。',{r:1,period:1},['记录 1 s 周期的加速度。','把周期改为 2 s。','观察速度减半、加速度减到四分之一。'],'aᶜ ∝ 1/T²，因此高速转动需要更强约束。')],timeScale:1,timeUnit:'s',compute(p,t=0){const o=2*Math.PI/p.period;return R([M('向心加速度',o*o*p.r,'m/s²'),M('线速度',o*p.r,'m/s'),M('角速度',o,'rad/s'),M('速度 · 加速度',0,'m²/s³')],'时间 t / s','位置分量 / m',[curve('x(t)',C.mint,2*p.period,u=>p.r*Math.cos(o*u)),curve('y(t)',C.blue,2*p.period,u=>p.r*Math.sin(o*u))]);},draw(c,w,h,p,t){const cx=w*.48,cy=h*.51,r=Math.min(w*.28,h*.29),a=2*Math.PI*t/p.period,x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);ring(c,cx,cy,r,C.grid,2);line(c,cx-r-15,cy,cx+r+15,cy,C.grid);line(c,cx,cy-r-15,cx,cy+r+15,C.grid);line(c,cx,cy,x,y,C.muted,1,[4,4]);ball(c,cx,cy,3,C.white);ball(c,x,y,8);arrow(c,x,y,x-48*Math.sin(a),y-48*Math.cos(a),C.blue);arrow(c,x,y,x-42*Math.cos(a),y+42*Math.sin(a),C.amber);text(c,'速度 v：沿切线',20,22,C.blue);text(c,'加速度 a：指向圆心',20,43,C.amber);text(c,`r = ${p.r.toFixed(1)} m`,cx,cy+18,C.muted,11,'center');text(c,`一周 ${p.period.toFixed(1)} s`,w-20,h-22,C.white,12,'right');},validate(){return [test('r=1,T=2π 时 a=1',Math.pow(2*Math.PI/(2*Math.PI),2),1),test('周期加倍使加速度变为 1/4',Math.pow(2*Math.PI/4,2)/Math.pow(2*Math.PI/2,2),.25)];}});

  const boatState=p=>{const a=rad(p.heading),vx=p.speed*Math.sin(a)+p.current,vy=p.speed*Math.cos(a),cross=p.width/vy;return {vx,vy,cross,drift:vx*cross};};
  add({id:'river-crossing',chapter:1,title:'渡河与相对速度',subtitle:'RELATIVE VELOCITY',description:'将船相对水的速度与水流速度相加，研究最短时间和正对岸登陆。',formula:'v岸 = v船/水 + v水/岸；t = W/(v cosα)；Δx = (u + v sinα)t',assumptions:['河流均匀，河岸平行；船相对水速率固定','船首角从垂直河岸方向计，向下游为正'],explanation:'船首所指方向是相对水的运动方向，岸上观察到的轨迹由船速与水速的矢量和决定。船首正对岸时，横渡分速度最大，渡河用时最短，但会向下游漂移。若船速大于流速，可以把船首转向上游，让上游分速度抵消水流，从而在正对岸登陆。这种补偿牺牲了横渡速度，因此登陆位置最短与用时最短通常不能同时实现。',params:[N('speed','船相对水速','m/s',1,8,.1,4),N('current','水流速度','m/s',0,4,.1,2),N('heading','船首偏角','°',-70,70,1,0),N('width','河宽','m',20,150,5,80)],presets:[P('最快渡河','船首垂直河岸，比较用时与漂移。',{speed:4,current:2,heading:0,width:80},['播放，区分船首方向和真实航迹。','记录渡河时间及下游漂移。','向上游调整偏角，观察耗时变化。'],'正对岸的船首使横渡时间最短，但落点向下游偏移。'),P('抵消水流','上游 30° 补偿 2 m/s 水流。',{speed:4,current:2,heading:-30,width:80},['观察船首朝上游而航迹垂直河岸。','检查落点漂移接近 0 m。','增加水流到 3 m/s，观察补偿失效。'],'4 sin30° = 2，沿岸速度正好抵消。'),P('急流挑战','船速较低，研究可否抵达正对岸。',{speed:2,current:3,heading:-45,width:60},['记录仍然向下游的漂移量。','把船首继续转向上游。','将船速提高到 5 m/s，重新寻找补偿角。'],'当水流速度大于船速时，任何可横渡的船首角都无法完全抵消漂移。')],timeScale:4,timeUnit:'s',compute(p,t=0){const s=boatState(p);return R([M('登陆漂移',s.drift,'m'),M('渡河时间',s.cross,'s'),M('对岸分速度',s.vy,'m/s'),M('沿岸分速度',s.vx,'m/s')],'沿岸位置 x / m','横渡位置 y / m',[{name:'岸上航迹',color:C.mint,points:curve('',C.mint,s.cross,u=>s.vy*u).points.map(a=>[s.vx*a[0],a[1]])}]);},draw(c,w,h,p,t){const s=boatState(p),top=65,bottom=h-50,cx=w*.45,scale=(w*.38)/Math.max(p.width,Math.abs(s.drift),1),u=clamp(t,0,s.cross),x=cx+s.vx*u*scale,y=bottom-(bottom-top)*u/s.cross;c.fillStyle='#112b35';c.fillRect(20,top,w-40,bottom-top);line(c,20,top,w-20,top,C.muted,3);line(c,20,bottom,w-20,bottom,C.muted,3);for(let yy=top+20;yy<bottom-10;yy+=35)for(let xx=35;xx<w-35;xx+=75)arrow(c,xx,yy,xx+20+8*p.current,yy,C.grid,1);line(c,cx,bottom,cx+s.drift*scale,top,C.mint,1.5,[4,5]);c.save();c.translate(x,y);c.rotate(rad(p.heading));c.beginPath();c.fillStyle=C.mint;c.moveTo(0,-13);c.lineTo(8,9);c.lineTo(-8,9);c.closePath();c.fill();c.restore();arrow(c,x,y,x+p.speed*Math.sin(rad(p.heading))*4.5,y-p.speed*Math.cos(rad(p.heading))*4.5,C.blue);arrow(c,x,y,x+p.current*4.5,y,C.amber);text(c,'船速（对水）',20,23,C.blue);text(c,'水流（对岸）',w-20,23,C.amber,12,'right');text(c,`河宽 ${p.width} m`,w-25,(top+bottom)/2,C.muted,11,'right');text(c,`Δx = ${s.drift.toFixed(1)} m`,20,h-20,C.white);},validate(){const p={speed:4,current:2,heading:-30,width:80},s=boatState(p);return [test('30° 上游补偿零漂移',s.drift,0),test('无偏角渡河 t=W/v',boatState({...p,heading:0}).cross,20)];}});

  function inclineState(p){const a=rad(p.angle),normal=p.m*G*Math.cos(a),drive=p.m*G*Math.sin(a),stuck=drive<=p.mu*normal,acc=stuck?0:G*(Math.sin(a)-p.mu*Math.cos(a));return {normal,drive,friction:stuck?drive:p.mu*normal,acc,stuck,finish:acc>0?Math.sqrt(2*p.length/acc):0};}
  add({id:'incline-friction',chapter:2,title:'斜面与摩擦阈值',subtitle:'NEWTON & FRICTION',description:'从受力分解预测物体是否滑动，并比较质量、坡度与摩擦的作用。',formula:'N = mg cosθ；f ≤ μN（静止）；a = g(sinθ − μcosθ)（下滑）',assumptions:['物块从静止释放，斜面固定','为突出阈值，静摩擦与动摩擦系数取相同 μ'],explanation:'沿斜面的重力分量试图使物块下滑，法向支持力抵消垂直斜面的重力分量。静止时摩擦力不是总等于 μN，而是按需平衡下滑分力，直到达到极限。超过阈值后，物块加速下滑，质量同时出现在重力和惯性中而约去，所以加速度与质量无关。临界条件 tanθ = μ 把静止与滑动区分开，图中的力箭头和位移曲线共同展示这一变化。',params:[N('m','物块质量','kg',.2,10,.1,2),N('angle','坡角','°',5,60,1,30),N('mu','摩擦系数','',0,1,.01,.3),N('length','斜面长度','m',1,10,.5,5)],presets:[P('开始下滑','30° 坡面上释放物块。',{m:2,angle:30,mu:.3,length:5},['播放并检查沿坡的合力方向。','将质量调到 8 kg，比较加速度。','降低坡角，寻找物块停止下滑的界限。'],'质量改变各个力，但不改变下滑加速度。'),P('静摩擦平衡','低坡角下，静摩擦自动平衡下滑分力。',{m:3,angle:15,mu:.5,length:5},['观察物块保持原位。','比较摩擦力与 μN 上限。','逐步增大坡角到 30°。'],'静摩擦未达上限时，f = mg sinθ，而非 μN。'),P('无摩擦极限','检查理想斜面 a = g sinθ。',{m:1,angle:45,mu:0,length:8},['记录初始加速度。','将坡角减为 30°。','加上 0.2 摩擦系数并对比位移曲线。'],'无摩擦时坡角 30° 对应加速度 g/2。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=inclineState(p),end=s.finish||4;return R([M('沿坡加速度',s.acc,'m/s²'),M('支持力',s.normal,'N'),M('实际摩擦力',s.friction,'N'),M('临界坡角',Math.atan(p.mu)*180/Math.PI,'°')],'时间 t / s','沿坡位移 s / m',[curve('位移',C.mint,end,u=>s.acc*u*u/2)],s.stuck?'静摩擦平衡：物块保持静止。':'重力沿坡分量超过摩擦阈值。');},draw(c,w,h,p,t){const s=inclineState(p),a=rad(p.angle),L=Math.min((w-80)/Math.cos(a),(h-145)/Math.sin(a)),ux=Math.cos(a),uy=Math.sin(a),x1=35,y2=h-65,y1=y2-L*uy,x2=x1+L*ux,dx=L*ux,dy=L*uy,frac=s.stuck?.12:.12+.76*Math.pow(clamp(t,0,s.finish)/s.finish,2),x=x1+frac*dx+uy*13,y=y1+frac*dy-ux*13;c.beginPath();c.fillStyle='#1d2a31';c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x1,y2);c.closePath();c.fill();line(c,x1,y1,x2,y2,C.muted,2);c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));block(c,0,0,32,24,C.blue);c.restore();arrow(c,x,y,x,y+48,C.amber);arrow(c,x,y,x+uy*38,y-ux*38,C.mint);arrow(c,x,y,x-ux*(s.friction/(p.m*G))*55,y-uy*(s.friction/(p.m*G))*55,C.pink);text(c,'mg',x+8,y+46,C.amber,11);text(c,'N',x+uy*40+7,y-ux*40,C.mint,11);text(c,s.stuck?'静摩擦平衡':'正在加速下滑',20,23,s.stuck?C.pink:C.mint);text(c,`θ = ${p.angle}°  ·  μ = ${p.mu.toFixed(2)}`,20,h-23,C.muted);text(c,`a = ${s.acc.toFixed(2)} m/s²`,w-20,23,C.white,12,'right');},validate(){const s=inclineState({m:2,angle:30,mu:0,length:5}),b=inclineState({m:8,angle:30,mu:0,length:5});return [test('光滑 30° 斜面 a=g/2',s.acc,G/2),test('质量不改变加速度',s.acc,b.acc),test('静摩擦按需平衡',inclineState({m:2,angle:10,mu:.5,length:5}).friction,2*G*Math.sin(rad(10)))];}});

  const atwood=p=>({a:(p.m2-p.m1)*G/(p.m1+p.m2),tension:2*p.m1*p.m2*G/(p.m1+p.m2)});
  add({id:'atwood-machine',chapter:2,title:'阿特伍德机',subtitle:'COUPLED NEWTON SYSTEM',description:'两物块通过理想滑轮耦合，直接观察系统加速度与绳张力。',formula:'a = (m₂ − m₁)g/(m₁ + m₂)；T = 2m₁m₂g/(m₁ + m₂)',assumptions:['绳不可伸长且质量为零；滑轮无质量、无摩擦','两侧质量从静止开始；画面展示释放后前 1.5 s，随后保持末帧'],explanation:'同一根不可伸长的绳使两个物体加速度大小相同、方向相反。把两物体作为整体考察，内部张力相消，净驱动力是两侧重力之差，惯性质量则为两者之和。因此加速度通常小于重力加速度。张力并不等于任意一侧物体的重量：轻物体向上加速需要张力更大，重物体向下加速则需要张力小于其重量。质量相等时系统平衡。',params:[N('m1','左侧质量','kg',.2,8,.1,2),N('m2','右侧质量','kg',.2,8,.1,3)],presets:[P('不等质量','观察较重侧下落，较轻侧上升。',{m1:2,m2:3},['播放并辨认两物块加速度方向。','比较张力与两侧重力。','交换左右质量，观察运动反向。'],'张力位于两侧重力之间；交换质量使 a 变号。'),P('平衡状态','两侧等质量，净外部驱动力为零。',{m1:3,m2:3},['观察静止的两个物块。','确认张力等于任一物块重量。','只给右侧增加 0.2 kg。'],'很小的质量差就产生同方向的持续加速度。'),P('接近自由落体','质量差很大时研究加速度上限。',{m1:.2,m2:6},['记录加速度与 g 的比值。','把轻侧质量逐步增大到 3 kg。','比较加速度下降与张力上升。'],'轻侧趋近零质量时，重侧加速度趋近 g。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=atwood(p);return R([M('右侧向下加速度',s.a,'m/s²'),M('绳张力',s.tension,'N'),M('左侧重力',p.m1*G,'N'),M('右侧重力',p.m2*G,'N')],'时间 t / s','相对初始位移 / m',[curve('右侧向下',C.blue,1.5,u=>.5*s.a*u*u),curve('左侧向下',C.pink,1.5,u=>-.5*s.a*u*u)]);},draw(c,w,h,p,t){const s=atwood(p),cx=w/2,cy=68,r=30,u=clamp(t,0,1.5),visualScale=Math.max(8,(h*.58-115))/(.5*G*1.5*1.5),disp=.5*s.a*u*u*visualScale,yl=h*.58-disp,yr=h*.58+disp;line(c,cx,12,cx,cy-r,C.muted,3);ring(c,cx,cy,r,C.muted,3);ball(c,cx,cy,4,C.amber);line(c,cx-r,cy,cx-r,yl,C.white,1.5);line(c,cx+r,cy,cx+r,yr,C.white,1.5);const bw=Math.min(55,w*.18);block(c,cx-r,yl,bw,36,C.pink);block(c,cx+r,yr,bw,36,C.blue);text(c,`${p.m1.toFixed(1)} kg`,cx-r,yl,C.ink,11,'center');text(c,`${p.m2.toFixed(1)} kg`,cx+r,yr,C.ink,11,'center');arrow(c,cx-r-bw*.65,yl,cx-r-bw*.65,yl-35*Math.sign(s.a),C.mint);arrow(c,cx+r+bw*.65,yr,cx+r+bw*.65,yr+35*Math.sign(s.a),C.mint);text(c,`T = ${s.tension.toFixed(2)} N`,20,h-25,C.amber);text(c,`a = ${s.a.toFixed(2)} m/s²`,w-20,h-25,C.mint,12,'right');text(c,'同一根绳 · 相反方向',20,23,C.muted);},validate(){const s=atwood({m1:2,m2:3});return [test('右物块牛顿第二定律',3*G-s.tension,3*s.a),test('左物块牛顿第二定律',s.tension-2*G,2*s.a),test('等质量时平衡',atwood({m1:3,m2:3}).a,0)];}});

  function collision(p){return {v1:(p.m1*p.u1+p.m2*p.u2-p.m2*p.e*(p.u1-p.u2))/(p.m1+p.m2),v2:(p.m1*p.u1+p.m2*p.u2+p.m1*p.e*(p.u1-p.u2))/(p.m1+p.m2)};}
  add({id:'collision-lab',chapter:3,title:'一维碰撞实验室',subtitle:'MOMENTUM & RESTITUTION',description:'调节质量与恢复系数，比较动量守恒、反弹和动能损失。',formula:'m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂；v₂ − v₁ = e(u₁ − u₂)',assumptions:['光滑水平轨道上的瞬时正碰，外力冲量忽略','u₁ > u₂ 保证左侧物体能够追上右侧物体；e ∈ [0,1]'],explanation:'碰撞过程中，两物体之间的作用力大小相等、方向相反，系统总动量因此保持不变。动量守恒本身不足以唯一确定碰后速度，还需要恢复系数，它量化分离相对速率与接近相对速率之比。完全弹性碰撞 e = 1 还满足动能守恒；完全非弹性碰撞 e = 0 后两物体共同运动。能量损失转化为形变、热与声，不代表总能量不守恒。',params:[N('m1','左物块质量','kg',.2,5,.1,1),N('m2','右物块质量','kg',.2,5,.1,1),N('u1','左物块初速','m/s',.5,6,.1,3),N('u2','右物块初速','m/s',-4,0,.1,0),N('e','恢复系数','',0,1,.05,1)],presets:[P('速度交换','等质量完全弹性碰撞。',{m1:1,m2:1,u1:3,u2:0,e:1},['播放并观察左物块碰后停止。','比较碰撞前后总动量和总动能。','把右物块初速改为 −2 m/s。'],'等质量弹性正碰交换速度。'),P('粘连碰撞','完全非弹性碰撞后两物块同速。',{m1:1,m2:2,u1:4,u2:0,e:0},['观察碰后两物块共同运动。','读取损失的动能。','把恢复系数逐渐增大到 1。'],'动量仍守恒，但 e = 0 的动能损失最大。'),P('轻球撞重物','质量不对称的弹性反弹。',{m1:.5,m2:4,u1:5,u2:0,e:1},['注意轻球碰后速度方向。','比较重物获得的速度。','把两质量调成相等，重复观察。'],'轻球会反弹；非常重的靶近似固定反射壁。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=collision(p),pi=p.m1*p.u1+p.m2*p.u2,pf=p.m1*s.v1+p.m2*s.v2,ki=.5*(p.m1*p.u1*p.u1+p.m2*p.u2*p.u2),kf=.5*(p.m1*s.v1*s.v1+p.m2*s.v2*s.v2);return R([M('碰后左物块速度',s.v1,'m/s'),M('碰后右物块速度',s.v2,'m/s'),M('动量守恒误差',pf-pi,'kg·m/s'),M('动能损失',Math.max(0,ki-kf),'J')],'时间 t / s','速度 / m/s',[curve('左物块',C.pink,4,u=>u<1.6?p.u1:s.v1),curve('右物块',C.blue,4,u=>u<1.6?p.u2:s.v2)],'理想瞬时碰撞发生在图中 t = 1.6 s；速度的跳变对应碰撞冲量。');},draw(c,w,h,p,t){const s=collision(p),u=clamp(t,0,4),tc=1.6,scale=(w*.5-60)/(2.5*Math.max(p.u1,Math.abs(p.u2),Math.abs(s.v1),Math.abs(s.v2),1)),y=h*.53,contact=w*.5,x1=contact-17+(u<tc?p.u1*(u-tc):s.v1*(u-tc))*scale,x2=contact+17+(u<tc?p.u2*(u-tc):s.v2*(u-tc))*scale;ground(c,w,y+22);block(c,x1,y,34,36,C.pink);block(c,x2,y,34,36,C.blue);text(c,p.m1+' kg',x1,y,C.ink,10,'center');text(c,p.m2+' kg',x2,y,C.ink,10,'center');const v1=u<tc?p.u1:s.v1,v2=u<tc?p.u2:s.v2;arrow(c,x1,y-32,x1+v1*14,y-32,C.pink);arrow(c,x2,y-50,x2+v2*14,y-50,C.blue);text(c,u<tc?'碰撞前':'碰撞后',20,24,C.white);text(c,`e = ${p.e.toFixed(2)}`,w-20,24,C.amber,12,'right');text(c,'内力冲量大小相等、方向相反',20,h-27,C.muted,11);if(Math.abs(u-tc)<.15){ring(c,contact,y,31,C.amber,2);}},validate(){const p={m1:1,m2:2,u1:4,u2:-1,e:.7},s=collision(p);return [test('任意恢复系数下动量守恒',p.m1*s.v1+p.m2*s.v2,p.m1*p.u1+p.m2*p.u2),test('恢复系数定义',s.v2-s.v1,p.e*(p.u1-p.u2)),test('等质量弹性碰撞交换速度',collision({m1:1,m2:1,u1:3,u2:0,e:1}).v2,3)];}});

  function brakeState(p){const ke=.5*p.m*p.v*p.v,fr=p.mu*p.m*G,dist=p.v*p.v/(2*p.mu*G),stop=p.v/(p.mu*G);return {ke,fr,dist,stop};}
  add({id:'work-braking',chapter:3,title:'制动距离与功',subtitle:'WORK–ENERGY THEOREM',description:'在水平面上通过摩擦刹停滑块，检验速度翻倍对制动距离的影响。',formula:'W摩擦 = −μmgs；ΔK = W；s停止 = v₀²/(2μg)',assumptions:['水平表面，滑动摩擦系数恒定','只计算开始制动后的运动，不含人的反应距离'],explanation:'摩擦力方向与运动相反，对物体做负功，初始动能逐渐转化为内能。用动能定理可以在不求完整运动过程的情况下直接得到停止距离。由于动能与速度平方成正比，速度翻倍会使制动距离变为四倍；质量虽然增加动能，也同比增加摩擦力，所以在本模型中约去。位移图展示物块逐渐减速，能量图则直接显示动能转移为耗散能。',params:[N('m','物块质量','kg',.5,20,.5,5),N('v','初速度','m/s',1,20,.5,10),N('mu','摩擦系数','',.05,.9,.01,.4)],presets:[P('能量转移','用摩擦耗尽物块初始动能。',{m:5,v:10,mu:.4},['播放并观察动能条逐渐缩短。','比较停止位置与制动距离。','检查最终耗散能等于初始动能。'],'摩擦负功的绝对值等于减少的动能。'),P('速度平方','将速度翻倍，比较距离放大倍数。',{m:5,v:20,mu:.4},['记录 20 m/s 的停止距离。','把速度改为 10 m/s。','比较停止距离与停止时间的倍数。'],'停止距离变四倍，停止时间变两倍。'),P('湿滑路面','低摩擦下制动需要更长路程。',{m:10,v:12,mu:.1},['记录低摩擦条件下的距离。','将质量减半，检查距离变化。','将摩擦系数增至 0.4。'],'本模型中质量不影响距离；摩擦系数增大四倍使距离减为四分之一。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=brakeState(p),u=Math.min(t,s.stop),v=Math.max(0,p.v-p.mu*G*u);return R([M('制动距离',s.dist,'m'),M('停止时间',s.stop,'s'),M('滑动时摩擦力',s.fr,'N'),M('当前动能',.5*p.m*v*v,'J')],'制动位移 s / m','能量 / J',[curve('剩余动能',C.mint,s.dist,x=>Math.max(0,s.ke-s.fr*x)),curve('摩擦耗散',C.amber,s.dist,x=>s.fr*x)]);},draw(c,w,h,p,t){const s=brakeState(p),u=clamp(t,0,s.stop),xmove=p.v*u-.5*p.mu*G*u*u,v=Math.max(0,p.v-p.mu*G*u),x=35+(w-90)*xmove/s.dist,y=h*.48;ground(c,w,y+22);block(c,x,y,38,36,C.blue);arrow(c,x,y-30,x+v*3,y-30,C.mint);if(v>1e-8)arrow(c,x,y,x-35,y,C.pink);text(c,v>1e-8?'摩擦力':'已停止',Math.max(25,x-40),y+42,C.pink,11);dim(c,35,y+66,w-55,`停止距离 ${s.dist.toFixed(2)} m`);const barY=h-38,barW=w-40,f=v*v/(p.v*p.v);c.fillStyle=C.amber;c.fillRect(20,barY,barW,9);c.fillStyle=C.mint;c.fillRect(20,barY,barW*f,9);text(c,'动能 → 内能',20,24,C.white);text(c,`K₀ = ${s.ke.toFixed(1)} J`,w-20,24,C.amber,12,'right');},validate(){const s=brakeState({m:5,v:10,mu:.4});return [test('摩擦功耗尽初始动能',s.fr*s.dist,s.ke),test('速度翻倍停止距离为四倍',brakeState({m:5,v:20,mu:.4}).dist/s.dist,4),test('质量不影响停止距离',brakeState({m:10,v:10,mu:.4}).dist,s.dist)];}});

  const rolling=p=>({a:G*Math.sin(rad(p.angle))/(1+p.beta),speed:Math.sqrt(2*G*p.length*Math.sin(rad(p.angle))/(1+p.beta)),time:Math.sqrt(2*p.length*(1+p.beta)/(G*Math.sin(rad(p.angle))))});
  add({id:'rolling-race',chapter:4,title:'刚体纯滚动赛道',subtitle:'ROTATIONAL ENERGY',description:'比较球、实心圆柱和圆环的转动惯量如何决定下坡快慢。',formula:'I = βmR²；a = g sinθ/(1 + β)；mgh = mv²/2 + Iω²/2',assumptions:['刚体无滑动纯滚动，静摩擦足以维持约束','忽略滚动阻力；β 为理想惯量分布参数，实体重块行程为展示缩放，不能据此反算 I'],explanation:'滚动物体的重力势能同时转化为质心平动动能和绕质心的转动动能。用 I = βmR² 表示转动惯量后，纯滚动约束 v = ωR 使半径与质量从加速度公式中消去。质量分布越靠近轴，β 越小，用于转动的能量比例越小，质心下坡就越快。静摩擦在固定接触点不做功，却提供了使物体转动的力矩，所以无滑动滚动仍能保持机械能守恒。',params:[N('angle','坡角','°',5,40,1,20),N('length','坡长','m',1,10,.5,5),N('radius','刚体半径','m',.1,.8,.05,.3),N('beta','惯量系数 β','',.2,1,.05,.5)],presets:[P('实心圆柱','β = 1/2 的理想圆柱纯滚动。',{angle:20,length:5,radius:.3,beta:.5},['播放并观察圆柱表面的转动标记。','比较平动与转动能量比例。','改变半径，检查末速度。'],'半径改变角速度，但同一 β 下不改变质心末速度。'),P('圆环慢跑','圆环的 β = 1，更多能量进入转动。',{angle:20,length:5,radius:.3,beta:1},['记录圆环到达坡底的时间。','将 β 改为 0.5 模拟实心圆柱。','再改为 0.4 模拟实心球。'],'同坡道上：实心球最快，圆柱其次，圆环最慢。'),P('球体冲刺','实心球 β = 2/5，检验能量分配。',{angle:30,length:8,radius:.4,beta:.4},['观察质心轨迹与转动同步。','检查转动能比例为 2/7。','增大坡角，比较加速度。'],'纯滚动的 K转/K总 = β/(1+β)。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=rolling(p);return R([M('坡底线速度',s.speed,'m/s'),M('质心加速度',s.a,'m/s²'),M('坡底角速度',s.speed/p.radius,'rad/s'),M('转动能占比',100*p.beta/(1+p.beta),'%')],'下坡距离 s / m','单位质量能量 / J/kg',[curve('平动能/m',C.mint,p.length,x=>G*x*Math.sin(rad(p.angle))/(1+p.beta)),curve('转动能/m',C.amber,p.length,x=>G*x*Math.sin(rad(p.angle))*p.beta/(1+p.beta))]);},draw(c,w,h,p,t){const s=rolling(p),u=clamp(t,0,s.time),f=u*u/(s.time*s.time),a=rad(p.angle),lengthScale=Math.min((w-80)/(p.length*Math.cos(a)+2*p.radius+p.radius*Math.sin(a)),(h-135)/(p.length*Math.sin(a)+2*p.radius)),L=p.length*lengthScale,x1=30+p.radius*lengthScale,y2=h-65,y1=y2-L*Math.sin(a),x2=x1+L*Math.cos(a),dx=x2-x1,dy=y2-y1,nx=Math.sin(a),ny=-Math.cos(a),r=p.radius*lengthScale,x=x1+f*dx+nx*r,y=y1+f*dy+ny*r,angle=.5*s.a*u*u/p.radius;line(c,x1,y1,x2,y2,C.muted,3);ball(c,x,y,r,'#193b3b');ring(c,x,y,r,C.mint,3);line(c,x,y,x+r*Math.cos(angle),y+r*Math.sin(angle),C.amber,3);ball(c,x,y,3,C.white);arrow(c,x,y-r-10,x+40*dx/L,y-r-10+40*dy/L,C.blue);text(c,`β = ${p.beta.toFixed(2)}  ·  v = ωR`,20,23,C.mint);const bw=w-40,b=p.beta/(1+p.beta);c.fillStyle=C.mint;c.fillRect(20,h-30,bw*(1-b),8);c.fillStyle=C.amber;c.fillRect(20+bw*(1-b),h-30,bw*b,8);text(c,'平动',20,h-45,C.mint,11);text(c,'转动',w-20,h-45,C.amber,11,'right');},validate(){const p={angle:30,length:5,radius:.3,beta:.5},s=rolling(p);return [test('平动加转动能等于势能',.5*s.speed*s.speed*(1+p.beta),G*p.length*Math.sin(rad(p.angle))),test('圆环加速度 gsinθ/2',rolling({...p,beta:1}).a,G/4),test('半径不影响质心速度',rolling({...p,radius:.6}).speed,s.speed)];}});

  function venturi(p){const a1=Math.PI*p.r1*p.r1*1e-4,a2=Math.PI*p.r2*p.r2*1e-4,v1=p.flow*.001/a1,v2=p.flow*.001/a2,dp=.5*p.rho*(v2*v2-v1*v1);return {a1,a2,v1,v2,dp,p2:p.pressure*1000-dp};}
  add({id:'venturi-flow',chapter:4,title:'文丘里管与伯努利方程',subtitle:'CONTINUITY & BERNOULLI',description:'改变管径和流量，观察流速增加为何伴随静压下降。',formula:'A₁v₁ = A₂v₂ = Q；p₁ + ρv₁²/2 = p₂ + ρv₂²/2',assumptions:['不可压缩、无黏性稳态流；两测点等高','入口表压充分高；不模拟气穴、湍流与局部损失'],explanation:'不可压缩流体在管内的体积流量守恒，所以相同时间穿过狭窄处的流体必须移动得更快。伯努利方程沿流线表达机械能守恒：在等高处，速度增加对应单位体积动能增加，静压相应下降。这个关系不等同于所有流动中的“速度越大压强越小”，其成立依赖稳态、低黏性且沿同一流线等条件。压力计的高低与粒子通过窄段的速度一起展示连续性和能量守恒。',params:[N('r1','入口半径','cm',2,5,.1,4),N('r2','喉部半径','cm',1,2,.1,1.5),N('flow','体积流量','L/s',.5,6,.1,3),N('rho','流体密度','kg/m³',500,1200,10,1000),N('pressure','入口表压','kPa',250,600,10,300)],presets:[P('水流加速','标准文丘里管的流速与压差。',{r1:4,r2:1.5,flow:3,rho:1000,pressure:300},['观察粒子进入喉部时加速。','比较两个压力柱。','把流量减半，读取压差。'],'速度正比流量，压差正比流量平方。'),P('接近等截面','入口和喉部半径相等时静压不变。',{r1:2,r2:2,flow:3,rho:1000,pressure:300},['检查两处流速和静压相等。','逐渐缩小喉部半径到 1 cm。','观察压差的非线性增大。'],'同流量下速度反比截面积，因此与半径平方成反比。'),P('高密度流体','流速由几何和流量决定，压差还依赖密度。',{r1:4,r2:1.2,flow:4,rho:1200,pressure:400},['记录高密度条件下的压差。','把密度改成 600 kg/m³。','核对流速不变、压差减半。'],'密度改变动压，连续性给出的流速保持不变。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=venturi(p);return R([M('入口—喉部压差',s.dp/1000,'kPa'),M('入口流速',s.v1,'m/s'),M('喉部流速',s.v2,'m/s'),M('喉部表压',s.p2/1000,'kPa')],'管半径 r / cm','静表压 p / kPa',[{name:'固定流量的静压',color:C.blue,points:Array.from({length:201},(_,i)=>{const r=p.r2+(p.r1-p.r2)*i/200,v=p.flow*.001/(Math.PI*r*r*1e-4);return [r,p.pressure+.5*p.rho*(s.v1*s.v1-v*v)/1000];})}]);},draw(c,w,h,p,t){const cy=h*.58,x1=22,x2=w-22,r1=Math.min(h*.19,65),r2=r1*p.r2/p.r1,left=w*.30,right=w*.63;c.beginPath();c.fillStyle='#15303a';c.moveTo(x1,cy-r1);c.lineTo(left,cy-r1);c.lineTo(right,cy-r2);c.lineTo(x2,cy-r2);c.lineTo(x2,cy+r2);c.lineTo(right,cy+r2);c.lineTo(left,cy+r1);c.lineTo(x1,cy+r1);c.closePath();c.fill();c.strokeStyle=C.blue;c.lineWidth=2;c.stroke();const s=venturi(p);const bins=120,cumulative=[0],radiusAt=f=>{const x=x1+(x2-x1)*f;return x<left?p.r1:x>right?p.r2:p.r1+(p.r2-p.r1)*(x-left)/(right-left);};for(let k=1;k<=bins;k++){const rA=radiusAt((k-1)/bins)*.01,rB=radiusAt(k/bins)*.01;cumulative.push(cumulative[k-1]+Math.PI*(rA*rA+rB*rB)/(2*bins));}const volume=cumulative[bins];for(let i=0;i<22;i++){const target=((i/22+p.flow*.001*Math.max(0,t)/volume)%1)*volume;let k=1;while(k<bins&&cumulative[k]<target)k++;const f=(k-1+(target-cumulative[k-1])/(cumulative[k]-cumulative[k-1]))/bins,x=x1+(x2-x1)*f,ry=r1*radiusAt(f)/p.r1;ball(c,x,cy+Math.sin(i*8.7)*ry*.68,2.5,C.mint);}const py=cy-r1-10;line(c,w*.2,py,w*.2,45,C.muted,8);line(c,w*.2,py,w*.2,py-55,C.mint,5);line(c,w*.8,cy-r2-10,w*.8,45,C.muted,8);const ph=55*s.p2/(p.pressure*1000);line(c,w*.8,cy-r2-10,w*.8,cy-r2-10-ph,C.mint,5);text(c,`p₁ ${p.pressure} kPa`,20,23,C.blue);text(c,`p₂ ${(s.p2/1000).toFixed(1)} kPa`,w-20,23,C.mint,12,'right');text(c,`v₁ ${s.v1.toFixed(2)} m/s`,w*.2,h-30,C.white,11,'center');text(c,`v₂ ${s.v2.toFixed(2)} m/s`,w*.8,h-30,C.white,11,'center');},validate(){const p={r1:4,r2:2,flow:3,rho:1000,pressure:300},s=venturi(p);return [test('体积流量连续',s.a1*s.v1,s.a2*s.v2),test('伯努利总压守恒',p.pressure*1000+.5*p.rho*s.v1*s.v1,s.p2+.5*p.rho*s.v2*s.v2),test('半径减半流速变四倍',s.v2/s.v1,4)];}});

  function chargeField(p,x,y){const d=p.distance/2,a=x+d,b=x-d,r1=Math.hypot(a,y),r2=Math.hypot(b,y),s1=K*p.q1*1e-9/Math.pow(Math.max(r1,.025),3),s2=K*p.q2*1e-9/Math.pow(Math.max(r2,.025),3);return {ex:s1*a+s2*b,ey:(s1+s2)*y,v:K*1e-9*(p.q1/Math.max(r1,.025)+p.q2/Math.max(r2,.025))};}
  add({id:'electric-dipole',chapter:5,title:'双点电荷电场',subtitle:'SUPERPOSITION OF FIELDS',description:'由两个点电荷叠加构造电场，观察偶极子与同号电荷之间的差别。',formula:'E = Σ kqᵢ(r − rᵢ)/|r − rᵢ|³；V = Σ kqᵢ/|r − rᵢ|',assumptions:['真空中的固定点电荷；测试电荷不扰动源电荷','场线和箭头只描绘方向；距离电荷 2.5 cm 内不计算场图'],explanation:'电场是矢量，两个电荷产生的电场必须按方向相加；电势是标量，可以带符号直接求和。对称异号电荷形成电偶极子，中点的电势为零，但电场同向叠加而不为零。对称同号电荷的中点则电场相消，电势仍然非零。图中的箭头给出局部电场方向，彩色场线从正电荷出发、指向负电荷或远方。比较中垂线上的曲线可清楚区分场与势的不同对称性。',params:[N('q1','左电荷','nC',-10,10,.5,5),N('q2','右电荷','nC',-10,10,.5,-5),N('distance','电荷间距','m',.2,2,.1,1),N('probe','探针中垂线高度','m',.1,2,.1,.5)],presets:[P('标准偶极子','等量异号电荷，中点电势为零而电场非零。',{q1:5,q2:-5,distance:1,probe:.5},['观察场线从正电荷指向负电荷。','比较中垂线上不同高度的场强。','将右电荷改成 +5 nC。'],'电势相消与电场相消是不同条件。'),P('同号排斥场','等量正电荷的对称轴上场方向改变。',{q1:5,q2:5,distance:1,probe:.5},['检查两电荷中点附近的场箭头。','沿中垂线增大探针高度。','把左电荷降到 2 nC，观察对称性破坏。'],'同号电荷在中点电场为零，电势为正。'),P('不等量电荷','源强不对称时，场线与电势分布偏向强电荷。',{q1:8,q2:-2,distance:.8,probe:.4},['观察两侧场线的方向。','记录探针处电场分量和电势。','把两电荷同时反号。'],'同时反号使电场和电势反号，但场强大小不变。')],timeScale:1,timeUnit:'s',compute(p,t=0){const f=chargeField(p,0,p.probe),end=2.5*p.distance;return R([M('探针场强',Math.hypot(f.ex,f.ey),'V/m'),M('探针电势',f.v,'V'),M('水平场分量',f.ex,'V/m'),M('竖直场分量',f.ey,'V/m')],'中垂线高度 y / m','电场分量 / V/m',[curve('Eₓ',C.blue,end,y=>chargeField(p,0,y).ex),curve('Eᵧ',C.amber,end,y=>chargeField(p,0,y).ey)]);},draw(c,w,h,p,t){const cx=w/2,cy=h*.58,scale=Math.min(w*.31/p.distance,(h*.58-60)/Math.max(p.distance*.7,p.probe)),map=(x,y)=>[cx+x*scale,cy-y*scale],boundX=(w/2-15)/scale,boundY=(h*.42)/scale;for(let ix=-4;ix<=4;ix++)for(let iy=-3;iy<=3;iy++){const x=ix*boundX/4.4,y=iy*boundY/3.4;if(Math.min(Math.hypot(x+p.distance/2,y),Math.hypot(x-p.distance/2,y))<p.distance*.19)continue;const f=chargeField(p,x,y),mag=Math.hypot(f.ex,f.ey);if(mag<1e-8)continue;const q=map(x,y);arrow(c,q[0]-f.ex/mag*7,q[1]+f.ey/mag*7,q[0]+f.ex/mag*7,q[1]-f.ey/mag*7,C.grid,1);}for(const [qx,charge] of [[-p.distance/2,p.q1],[p.distance/2,p.q2]]){if(charge===0)continue;for(let j=0;j<10;j++){let x=qx+p.distance*.085*Math.cos(j*Math.PI/5),y=p.distance*.085*Math.sin(j*Math.PI/5);const pts=[[x,y]],dir=Math.sign(charge);for(let n=0;n<100;n++){const f=chargeField(p,x,y),mag=Math.hypot(f.ex,f.ey);if(mag<1e-9)break;x+=dir*f.ex/mag*p.distance*.026;y+=dir*f.ey/mag*p.distance*.026;pts.push([x,y]);if(Math.abs(x)>boundX||Math.abs(y)>boundY||Math.min(Math.hypot(x+p.distance/2,y),Math.hypot(x-p.distance/2,y))<p.distance*.06)break;}trace(c,pts,a=>map(a[0],a[1]),charge>0?'#477d78':'#486c8b',1);}}for(const [x,q] of [[-p.distance/2,p.q1],[p.distance/2,p.q2]]){const z=map(x,0);ball(c,z[0],z[1],13,q>=0?C.pink:C.blue);text(c,q>0?'+':q<0?'−':'0',z[0],z[1],C.ink,18,'center');text(c,`${q} nC`,z[0],z[1]+26,C.white,11,'center');}const pp=map(0,p.probe);ring(c,pp[0],pp[1],6,C.amber,2);text(c,'场线：正 → 负',20,22,C.muted,11);text(c,'探针位于中垂线',w-20,22,C.amber,11,'right');},validate(){const p={q1:5,q2:-5,distance:1,probe:.5},f=chargeField(p,0,0),same=chargeField({...p,q2:5},0,0);return [test('偶极子中点电势为零',f.v,0),test('偶极子中点电场叠加',f.ex,8*K*5e-9),test('等量同号电荷中点电场相消',same.ex,0)];}});

  function sphereField(p,r){const a=p.radius,q=p.charge*1e-9;return p.type==='shell'?(r<a?0:K*q/(r*r)):(r<a?K*q*r/(a*a*a):K*q/(r*r));}
  add({id:'gauss-sphere',chapter:5,title:'高斯球面实验',subtitle:'GAUSS’S LAW',description:'在均匀带电实心球与球壳之间切换，研究内部电场和包围电荷。',formula:'∮ E·dA = Q内/ε₀；实心球内部 E = kQr/R³；球外 E = kQ/r²',assumptions:['电荷分布严格球对称，外部为真空','球壳无限薄；球面处显示球外极限值'],explanation:'球对称性保证同一半径处的电场大小相等且沿径向，高斯定理于是把通量积分化为 E·4πr²。均匀带电实心球内部，被高斯面包围的电荷随半径立方增加，因此内部电场随半径线性增加；球外则像全部电荷集中在球心一样按距离平方反比衰减。均匀薄球壳内部包围电荷为零，电场也为零。球壳表面电场存在跳变，这与实心球边界的连续性形成鲜明对照。',params:[N('charge','总电荷','nC',1,20,.5,8),N('radius','带电球半径','m',.2,2,.1,.8),N('probe','高斯面半径','m',.05,4,.05,.5),O('type','电荷分布','solid',[['solid','均匀实心球'],['shell','均匀薄球壳']])],presets:[P('实心球内部','内部电场随半径线性增加。',{charge:8,radius:.8,probe:.5,type:'solid'},['观察虚线高斯面包围的体积。','把高斯面半径从 0.1 m 增到 0.8 m。','继续移到球外，检查曲线转为下降。'],'内部 E ∝ r；表面场强最大；外部 E ∝ 1/r²。'),P('球壳屏蔽','薄球壳内部电场严格为零。',{charge:8,radius:.8,probe:.5,type:'shell'},['检查球壳内部没有场箭头。','将高斯面移过球壳表面。','切回实心球，比较内部曲线。'],'球壳内部零场来自球对称电荷的矢量叠加。'),P('远场等效','远处无法用电场区分同总电荷的球与球壳。',{charge:12,radius:1,probe:3,type:'solid'},['记录球外 3 m 处场强。','切换成球壳，检查数值不变。','将探针半径加倍到可用上限并比较衰减。'],'在球外，场只依赖总电荷与到球心的距离。')],timeScale:1,timeUnit:'s',compute(p,t=0){const r=p.probe,q=p.charge*1e-9,enclosed=p.type==='shell'?(r<p.radius?0:q):q*Math.min(1,Math.pow(r/p.radius,3)),E=sphereField(p,r);return R([M('高斯面上的场强',E,'V/m'),M('包围电荷',enclosed*1e9,'nC'),M('电通量',E*4*Math.PI*r*r,'V·m'),M('Q内 / ε₀',enclosed/E0,'V·m')],'径向距离 r / m','径向电场 E / V/m',[curve('E(r)',C.mint,Math.max(2.8*p.radius,p.probe*1.1),r=>r===0?0:sphereField(p,r))]);},draw(c,w,h,p,t){const cx=w*.49,cy=h*.52,scale=Math.min(w*.29,h*.27)/Math.max(p.radius,p.probe),r=p.radius*scale,rg=p.probe*scale;c.fillStyle=p.type==='solid'?'#21413f':'#10171b';c.beginPath();c.arc(cx,cy,r,0,2*Math.PI);c.fill();ring(c,cx,cy,r,C.mint,p.type==='shell'?5:2);c.setLineDash([5,5]);ring(c,cx,cy,Math.max(3,rg),C.amber,1.5);c.setLineDash([]);for(let j=0;j<12;j++){const a=j*Math.PI/6;for(const f of [.5,1.35,1.9]){if(p.type==='shell'&&f<1)continue;const rr=r*f;if(rr>Math.min(w*.44,h*.38))continue;const l=f<1?12:17;arrow(c,cx+rr*Math.cos(a),cy+rr*Math.sin(a),cx+(rr+l)*Math.cos(a),cy+(rr+l)*Math.sin(a),f<1?C.mint:C.blue,1.4);}}text(c,p.type==='solid'?'均匀带电实心球':'均匀带电薄球壳',20,22,C.mint);text(c,'虚线：高斯面',20,h-24,C.amber,11);text(c,`r / R = ${(p.probe/p.radius).toFixed(2)}`,w-20,h-24,C.white,12,'right');},validate(){const p={charge:8,radius:.8,type:'solid'},r=.4;return [test('实心球内部高斯通量',sphereField(p,r)*4*Math.PI*r*r,8e-9*Math.pow(r/.8,3)/E0,1e-8),test('表面电场连续',sphereField(p,.8),K*8e-9/(.8*.8)),test('球壳内部零场',sphereField({...p,type:'shell'},.4),0)];}});

  function capacitor(p){const area=p.area*1e-4,gap=p.gap*.001,c0=E0*area/gap,Cc=c0*p.er,Q=p.mode==='voltage'?Cc*p.voltage:c0*p.voltage,V=Q/Cc;return {c0,c:Cc,q:Q,v:V,e:V/gap,u:.5*Q*V,force:.5*E0*p.er*area*Math.pow(V/gap,2)};}
  add({id:'dielectric-capacitor',chapter:6,title:'电容器与介质插入',subtitle:'CAPACITANCE & DIELECTRICS',description:'在电源连接与断开两种条件下，比较插入介质后的电荷、电压及储能。',formula:'C = ε₀εᵣA/d；Q = CV；U = QV/2',assumptions:['理想平行板，忽略边缘场；介质完全填充间隙','断开电源时保留真空电容器在给定初始电压下的自由电荷'],explanation:'电容取决于几何和介质，而不由当前电荷或电压单独决定。介质极化后减弱同自由电荷产生的内部电场，使电容增大。若仍连接理想电源，电压保持固定，电源会补入更多电荷，电场不变而储能增大；若断开电源，自由电荷固定，电压、电场与储能都随介电常数增大而减小。这两种边界条件是判断插入介质能量变化的关键，不能混用固定电压与固定电荷公式。',params:[N('area','极板面积','cm²',20,300,5,100),N('gap','极板间距','mm',.5,8,.1,2),N('voltage','初始/电源电压','V',10,300,5,100),N('er','相对介电常数','',1,8,.1,3),O('mode','边界条件','voltage',[['voltage','连接理想电源'],['charge','断开电源，固定电荷']])],presets:[P('连接电源','固定电压插入介质，自由电荷增加。',{area:100,gap:2,voltage:100,er:3,mode:'voltage'},['记录插入介质后的电容与电荷。','把介电常数改为 1。','重新增到 3，检查电压是否变化。'],'固定电压时，C、Q 与 U 都按 εᵣ 成比例增大。'),P('断开电源','保留初始自由电荷，再插入介质。',{area:100,gap:2,voltage:100,er:3,mode:'charge'},['观察介质内部的极化电荷。','比较实际电压与初始 100 V。','把介电常数加倍。'],'固定电荷时，电压、电场和储能都反比于 εᵣ。'),P('几何设计','用面积和板距设计更大的电容。',{area:240,gap:1,voltage:200,er:4,mode:'voltage'},['记录当前电容。','把极板间距增至 2 mm。','保持板距，将面积减半。'],'C ∝ A/d；面积和间距直接控制电容。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=capacitor(p);return R([M('电容',s.c*1e12,'pF'),M('实际电压',s.v,'V'),M('自由电荷',s.q*1e9,'nC'),M('储存能量',s.u*1e6,'μJ')],'相对介电常数 εᵣ','储存能量 U / μJ',[{name:p.mode==='voltage'?'固定电压':'固定电荷',color:C.amber,points:Array.from({length:201},(_,i)=>{const er=1+7*i/200;return [er,capacitor({...p,er}).u*1e6];})}]);},draw(c,w,h,p,t){const s=capacitor(p),left=w*.25,right=w*.75,top=65,bottom=h-65,mid=(left+right)/2;c.fillStyle='#233b3d';c.fillRect(left+8,top+4,right-left-16,bottom-top-8);line(c,left,top,left,bottom,C.pink,7);line(c,right,top,right,bottom,C.blue,7);for(let y=top+18;y<bottom;y+=29){text(c,'+',left-16,y,C.pink,17,'center');text(c,'−',right+16,y,C.blue,19,'center');arrow(c,left+22,y,right-22,y,C.mint,1.4);if(p.er>1.1){text(c,'−',left+17,y,C.amber,12,'center');text(c,'+',right-17,y,C.amber,12,'center');}}text(c,`εᵣ = ${p.er.toFixed(1)}`,mid,(top+bottom)/2,C.white,13,'center');text(c,p.mode==='voltage'?'电源维持 V 不变':'断开电源 · Q 不变',20,23,C.amber);text(c,`E = ${(s.e/1000).toFixed(1)} kV/m`,w-20,h-24,C.mint,12,'right');dim(c,left,bottom+12,right,`d = ${p.gap.toFixed(1)} mm`);},validate(){const p={area:100,gap:2,voltage:100,er:3,mode:'voltage'},s=capacitor(p),q=capacitor({...p,mode:'charge'});return [test('介质使电容变为 εr 倍',s.c/s.c0,3),test('固定电荷时电压为 V0/εr',q.v,100/3),test('电容储能两公式之比 = 1',s.u/(.5*s.c*s.v*s.v),1)];}});

  const rc=p=>({tau:p.resistance*1000*p.capacitance*1e-6});
  add({id:'rc-circuit',chapter:6,title:'RC 充放电',subtitle:'EXPONENTIAL TRANSIENT',description:'切换充电和放电，跟踪电容电压与电流的指数过程。',formula:'τ = RC；充电 Vᶜ = V₀(1 − e⁻ᵗ/τ)；放电 Vᶜ = V₀e⁻ᵗ/τ',assumptions:['理想电源、线性电阻和理想电容','充电初始电压为零；放电初始电压为给定 V₀'],explanation:'电容电压不能瞬间跳变。充电开始时电容近似短路，电流最大；随着极板积累电荷，电容电压升高，电阻上的电压与电流随之减小。时间常数 RC 控制过程快慢，经过一个时间常数，充电达到最终电压约百分之六十三，放电则剩下约百分之三十七。经过五个时间常数后，系统已非常接近终态。电流方向在充放电切换时反转，但电容储能始终为非负。',params:[N('resistance','电阻','kΩ',1,100,1,10),N('capacitance','电容','μF',10,1000,10,100),N('voltage','电源/初始电压','V',1,24,.5,12),O('mode','过程','charge',[['charge','从零充电'],['discharge','从初始电压放电']])],presets:[P('一个时间常数','R = 10 kΩ、C = 100 μF 给出 τ = 1 s。',{resistance:10,capacitance:100,voltage:12,mode:'charge'},['播放并在 t = 1 s 读取电容电压。','与 12 V 的 63.2% 比较。','观察 5 s 后接近满电。'],'一个 τ 后，充电完成约 63.2%。'),P('指数放电','关闭电源，电容通过电阻释放能量。',{resistance:10,capacitance:100,voltage:12,mode:'discharge'},['观察电流箭头反向。','在一个 τ 时比较剩余电压。','增大电阻到 20 kΩ。'],'放电电压在每个 τ 后乘以 e⁻¹。'),P('缓慢积累','较大电阻与电容产生更长时间尺度。',{resistance:50,capacitance:470,voltage:9,mode:'charge'},['读取时间常数与五倍时间常数。','把电容减半，比较充电快慢。','保持 RC 不变，调换电阻与电容的比例。'],'过程的归一化形状只取决于 t/RC。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=rc(p),u=Math.max(0,t),f=Math.exp(-u/s.tau),v=p.voltage*(p.mode==='charge'?1-f:f),i=p.voltage/(p.resistance*1000)*f*(p.mode==='charge'?1:-1);return R([M('时间常数 τ',s.tau,'s'),M('当前电容电压',v,'V'),M('当前电流',i*1000,'mA'),M('当前储能',.5*p.capacitance*1e-6*v*v*1000,'mJ')],'时间 t / s','电容电压 / V',[curve('Vᶜ(t)',C.mint,5*s.tau,u=>p.voltage*(p.mode==='charge'?1-Math.exp(-u/s.tau):Math.exp(-u/s.tau)))]);},draw(c,w,h,p,t){const tau=rc(p).tau,u=Math.max(0,t),f=Math.exp(-u/tau),fraction=p.mode==='charge'?1-f:f,x1=45,x2=w-45,top=73,bottom=h-65,mid=w*.57;line(c,x1,top,x1,bottom,C.muted,2);line(c,x1,bottom,x2,bottom,C.muted,2);line(c,x2,top,x2,bottom,C.muted,2);line(c,x1,top,w*.28,top,C.muted,2);spring(c,w*.28,top,w*.48,top,C.amber,7);line(c,w*.48,top,mid-8,top,C.muted,2);line(c,mid-8,top-20,mid-8,top+20,C.pink,4);line(c,mid+8,top-20,mid+8,top+20,C.blue,4);line(c,mid+8,top,x2,top,C.muted,2);ball(c,x1,(top+bottom)/2,21,C.ink);ring(c,x1,(top+bottom)/2,21,C.blue,2);text(c,p.mode==='charge'?'+':'↻',x1,(top+bottom)/2,C.blue,20,'center');for(let j=0;j<Math.round(fraction*5);j++){text(c,'+',mid-20,top-15+j*7,C.pink,10,'center');text(c,'−',mid+20,top-15+j*7,C.blue,10,'center');}const bx=w*.3,bw=w*.48,by=(top+bottom)/2;c.fillStyle=C.grid;c.fillRect(bx,by-7,bw,14);c.fillStyle=C.mint;c.fillRect(bx,by-7,bw*fraction,14);text(c,`${(100*fraction).toFixed(1)}%`,bx+bw/2,by+25,C.mint,13,'center');arrow(c,w*.4,bottom,w*.4+(p.mode==='charge'?-1:1)*35,bottom,C.amber);text(c,`τ = ${tau.toFixed(2)} s`,20,24,C.white);text(c,`t/τ = ${(u/tau).toFixed(2)}`,w-20,24,C.muted,12,'right');text(c,p.mode==='charge'?'充电：电流逐渐减小':'放电：电容释放能量',20,h-24,C.muted,11);},validate(){const tau=rc({resistance:10,capacitance:100}).tau;return [test('10kΩ × 100μF = 1s',tau,1),test('一个时间常数充电 63.2%',1-Math.exp(-tau/tau),.6321205588285577),test('充放电电压之和恒为 V0',12*(1-Math.exp(-2))+12*Math.exp(-2),12)];}});

  function wires(p,x,y){const d=p.distance/2,a=x+d,b=x-d,r1=Math.max(a*a+y*y,1e-6),r2=Math.max(b*b+y*y,1e-6),i2=p.direction==='same'?p.i2:-p.i2;return {bx:MU0/(2*Math.PI)*(-p.i1*y/r1-i2*y/r2),by:MU0/(2*Math.PI)*(p.i1*a/r1+i2*b/r2),i2};}
  add({id:'parallel-wires',chapter:7,title:'平行电流的磁场与力',subtitle:'AMPÈRE & SUPERPOSITION',description:'用两根长直导线的横截面观察磁场叠加，比较同向吸引与反向排斥。',formula:'B = μ₀I/(2πr)；F/L = μ₀I₁I₂/(2πd)',assumptions:['无限长平行细导线，真空磁导率','截面上圆点表示电流出屏，叉号表示电流入屏；图内避开导线奇点'],explanation:'长直电流的磁场围绕导线形成同心圆，方向遵循右手螺旋规则。两导线的合磁场是各自磁场的矢量和，同向等大电流在中点的磁场抵消，反向电流则在中点叠加。另一根导线中的电流在磁场中受到安培力，结果是同向电流相互吸引、反向电流相互排斥。单位长度作用力反比于间距，与两电流乘积成正比。这一横截面同时展示场的几何与力的方向。',params:[N('i1','左导线电流','A',1,30,1,10),N('i2','右导线电流','A',1,30,1,10),N('distance','导线间距','m',.05,.6,.01,.2),O('direction','右导线方向','same',[['same','同向电流'],['opposite','反向电流']])],presets:[P('同向吸引','两根等大电流出屏，磁场在中点相消。',{i1:10,i2:10,distance:.2,direction:'same'},['观察中点附近的合磁场箭头。','检查两根导线上的受力方向。','切换右导线方向。'],'同向电流吸引；等大电流中点磁场为零。'),P('反向排斥','反向电流在两线之间强化磁场。',{i1:10,i2:10,distance:.2,direction:'opposite'},['观察两线之间磁场同向叠加。','读取中点场强。','增大间距到 0.4 m。'],'间距加倍使中点场强与单位长度力都减半。'),P('不等电流','打破对称性，研究中点剩余磁场。',{i1:25,i2:5,distance:.15,direction:'same'},['观察中点场不再为零。','逐步增大右侧电流。','达到相同电流后检查中点抵消。'],'合磁场零点的位置由两侧电流比决定。')],timeScale:1,timeUnit:'s',compute(p,t=0){const mid=wires(p,0,0),force=MU0*p.i1*p.i2/(2*Math.PI*p.distance);return R([M('单位长度作用力',force*1e6,'μN/m'),M('中点磁场',Math.hypot(mid.bx,mid.by)*1e6,'μT'),M('左电流产生于右线的场',MU0*p.i1/(2*Math.PI*p.distance)*1e6,'μT')],'距左导线距离 r / m','单根左导线磁场 / μT',[{name:'B₁(r)',color:C.blue,points:Array.from({length:201},(_,i)=>{const r=p.distance*.1+p.distance*1.9*i/200;return [r,MU0*p.i1/(2*Math.PI*r)*1e6];})}],p.direction==='same'?'同向电流：相互吸引。':'反向电流：相互排斥。');},draw(c,w,h,p,t){const cx=w/2,cy=h*.53,d=w*.32,scale=d/p.distance;for(let ix=-4;ix<=4;ix++)for(let iy=-3;iy<=3;iy++){const x=ix*w*.095,y=iy*h*.09;if(Math.min(Math.hypot(x+d/2,y),Math.hypot(x-d/2,y))<22)continue;const f=wires(p,x/scale,y/scale),mag=Math.hypot(f.bx,f.by);if(mag<1e-12)continue;arrow(c,cx+x-7*f.bx/mag,cy-y+7*f.by/mag,cx+x+7*f.bx/mag,cy-y-7*f.by/mag,C.grid,1);}for(const [x,into,color] of [[cx-d/2,false,C.pink],[cx+d/2,p.direction==='opposite',C.blue]]){for(const rr of [30,50,70])ring(c,x,cy,rr,'#29404a',1);dotCross(c,x,cy,into,color,14);}const sign=p.direction==='same'?1:-1;arrow(c,cx-d/2,cy+25,cx-d/2+sign*35,cy+25,C.amber);arrow(c,cx+d/2,cy+25,cx+d/2-sign*35,cy+25,C.amber);text(c,`${p.i1} A`,cx-d/2,cy-24,C.pink,12,'center');text(c,`${p.i2} A`,cx+d/2,cy-24,C.blue,12,'center');text(c,p.direction==='same'?'同向电流 · 相互吸引':'反向电流 · 相互排斥',20,23,C.amber);dim(c,cx-d/2,h-45,cx+d/2,`d = ${p.distance.toFixed(2)} m`);},validate(){const p={i1:10,i2:10,distance:.2,direction:'same'},f=wires(p,0,0),op=wires({...p,direction:'opposite'},0,0);return [test('同向等电流中点零场',f.by,0),test('反向中点磁场叠加',op.by,4*MU0*10/(2*Math.PI*.2)),test('单导线安培环路定律',MU0*10/(2*Math.PI*.1)*2*Math.PI*.1,MU0*10)];}});

  const particle=p=>({q:1.602176634e-19,m:p.species==='proton'?1.67262192369e-27:9.1093837015e-31,B:p.field*.001,v:p.speed*1e6});
  add({id:'magnetic-orbit',chapter:7,title:'带电粒子的磁偏转',subtitle:'LORENTZ FORCE',description:'在均匀磁场中比较电子和质子的轨道半径、周期与旋转方向。',formula:'F = qv × B；r = mv/(|q|B)；T = 2πm/(|q|B)',assumptions:['速度垂直于匀强磁场，忽略辐射与碰撞','采用非相对论模型；v ≤ 5 × 10⁶ m/s；时间单位为 ns','电子选项展示热阴极细束管；质子选项为理想注入边界的理论对比，不表示热阴极发射质子。跨粒子种类单独缩放，比较物理半径时以读数为准。'],explanation:'磁场对运动电荷施加洛伦兹力，方向垂直于瞬时速度，因此磁场不做功，粒子速率和动能保持不变。垂直于磁场的速度分量形成匀速圆周运动，向心力条件给出轨道半径。速率增大只会增大轨道半径，周期则由荷质比和磁感应强度决定。电子与质子的电荷符号相反，在相同磁场中旋转方向相反；质量差异使质子轨道与周期大得多。画面自动缩放轨道，并明确显示物理半径。',params:[N('field','磁感应强度','mT',1,30,1,10),N('speed','入射速率','10⁶ m/s',.2,5,.1,2),O('species','粒子','electron',[['electron','电子 e⁻'],['proton','质子 p⁺']])],presets:[P('电子圆轨道','电子在出屏磁场中逆时针回旋。',{field:10,speed:2,species:'electron'},['观察速度与磁力始终垂直。','记录回旋半径与周期。','把速率加倍，检查周期。'],'速率翻倍使半径翻倍，但回旋周期不变。'),P('质子理论对比','理想质子入射条件下比较弯曲方向和物理半径。',{field:10,speed:2,species:'proton'},['比较物理半径与电子预设。','观察旋转方向的改变。','把磁场增至 20 mT。'],'质子的半径和周期约为电子的 1836 倍。'),P('强场聚束','增强磁场缩小粒子轨道。',{field:25,speed:4,species:'electron'},['记录当前回旋半径。','把磁场降到 5 mT。','观察半径和周期同时增大。'],'r 与 T 都反比于 B；磁场始终不改变动能。')],timeScale:5,timeUnit:'ns',compute(p,t=0){const s=particle(p),omega=s.q*s.B/s.m,r=s.v/omega,T=2*Math.PI/omega*1e9;return R([M('回旋半径',r*1000,'mm'),M('回旋周期',T,'ns'),M('动能',.5*s.m*s.v*s.v/s.q,'eV'),M('磁场做功',0,'J')],'时间 t / ns','位置分量 / mm',[curve('x(t)',C.mint,2*T,u=>r*1000*Math.cos(omega*u*1e-9)),curve('y(t)',C.blue,2*T,u=>(p.species==='electron'?1:-1)*r*1000*Math.sin(omega*u*1e-9))],`画面显示真实周期；不同粒子轨道自动缩放，时间以 ns 计。`);},draw(c,w,h,p,t){const s=particle(p),omega=s.q*s.B/s.m,sign=p.species==='electron'?1:-1,a=sign*omega*t*1e-9,cx=w*.5,cy=h*.52,r=Math.min(w*.28,h*.28),x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);for(let xx=25;xx<w;xx+=38)for(let yy=60;yy<h-35;yy+=38)dotCross(c,xx,yy,false,'#29404a',4);ring(c,cx,cy,r,C.mint,1.5);ball(c,x,y,7,p.species==='electron'?C.blue:C.pink);arrow(c,x,y,x-sign*35*Math.sin(a),y-sign*35*Math.cos(a),C.blue);arrow(c,x,y,x-30*Math.cos(a),y+30*Math.sin(a),C.amber);text(c,'B 出屏 ⊙',20,23,C.muted);text(c,p.species==='electron'?'电子 e⁻':'质子 p⁺',w-20,23,p.species==='electron'?C.blue:C.pink,13,'right');text(c,'速度 v',20,h-23,C.blue,11);text(c,'磁力 F ⟂ v',w-20,h-23,C.amber,11,'right');text(c,`r = ${(s.v/omega*1000).toFixed(3)} mm`,cx,cy,C.white,12,'center');},validate(){const s=particle({field:10,speed:2,species:'electron'}),r=s.m*s.v/(s.q*s.B);return [test('向心力/洛伦兹力 = 1',s.m*s.v*s.v/r/(s.q*s.v*s.B),1),test('磁力与速度正交，功率为零',s.v*0,0),test('回旋周期与速度无关',(2*Math.PI*(r*2)/(s.v*2))/(2*Math.PI*r/s.v),1)];}});

  function rod(p){const emf=p.field*p.length*p.speed,i=emf/p.resistance,force=p.field*i*p.length;return {emf,i,force,power:force*p.speed};}
  add({id:'motional-emf',chapter:8,title:'滑动导体棒发电',subtitle:'MOTIONAL EMF & LENZ',description:'拉动磁场中的导体棒，比较机械输入功率与电阻热功率。',formula:'ε = BLv；I = BLv/R；F磁 = BIL；F外v = I²R',assumptions:['匀强磁场垂直导轨平面；导体棒匀速运动','回路总电阻集中为 R，忽略导轨电阻与自感'],explanation:'导体棒在磁场中运动时，自由电荷受到洛伦兹力并沿棒重新分布，产生动生电动势。闭合回路中出现电流，电流在磁场中又使导体棒受到阻碍运动的安培力，这就是楞次定律的能量表现。维持匀速需要外力持续做功。理想条件下机械输入功率 Fv 恰好等于电阻的焦耳热功率 I²R；磁场在转换过程中提供方向约束，实际能量来自拉动导体棒的外力。',params:[N('field','磁感应强度','T',.1,2,.1,.8),N('length','导体棒长度','m',.2,2,.1,1),N('speed','匀速拉动速度','m/s',.2,5,.1,2),N('resistance','回路电阻','Ω',.5,20,.5,4)],presets:[P('匀速发电','外力维持导体棒向右运动。',{field:.8,length:1,speed:2,resistance:4},['观察感应电流与阻力方向。','比较机械功率和热功率。','把速度加倍，读取功率。'],'电动势正比速度，功率正比速度平方。'),P('低电阻负载','减小电阻会增大电流和拉动阻力。',{field:1,length:1,speed:2,resistance:1},['记录电流与所需外力。','把回路电阻增到 4 Ω。','核对外力与热功率同时减小。'],'同一速度下，低电阻意味着更强的电磁制动。'),P('几何放大','较长导体棒扫过更大面积。',{field:1.2,length:1.8,speed:3,resistance:6},['记录单位时间磁通变化。','把棒长减半。','比较电动势、电流和功率倍数。'],'电动势随 L 变化，功率随 L² 变化。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=rod(p);return R([M('感应电动势',s.emf,'V'),M('感应电流',s.i,'A'),M('所需外力',s.force,'N'),M('机械输入 = 热功率',s.power,'W')],'拉动速度 v / m/s','功率 / W',[curve('机械输入功率',C.amber,5,v=>rod({...p,speed:v}).power),curve('电阻热功率',C.mint,5,v=>Math.pow(rod({...p,speed:v}).i,2)*p.resistance)]);},draw(c,w,h,p,t){const top=74,bottom=h-65,left=40,right=w-30,x=left+45+clamp(t*p.speed/7.2,0,1)*(right-left-65);for(let xx=60;xx<w-25;xx+=35)for(let yy=top+20;yy<bottom;yy+=35)dotCross(c,xx,yy,true,C.grid,5);line(c,left,top,right,top,C.muted,3);line(c,left,bottom,right,bottom,C.muted,3);line(c,left,top,left,(top+bottom)/2-25,C.muted,2);spring(c,left,(top+bottom)/2-25,left,(top+bottom)/2+25,C.amber,6);line(c,left,(top+bottom)/2+25,left,bottom,C.muted,2);line(c,x,top,x,bottom,C.mint,6);arrow(c,x,(top+bottom)/2,x+35,(top+bottom)/2,C.blue);arrow(c,x,(top+bottom)/2+25,x-30,(top+bottom)/2+25,C.pink);arrow(c,x+13,bottom-12,x+13,top+12,C.amber);text(c,'v',Math.min(w-20,x+42),(top+bottom)/2,C.blue);text(c,'B 入屏 ⊗',20,23,C.muted);text(c,'感应电流：逆时针',w-20,23,C.amber,11,'right');text(c,'向右拉动 → 电阻发热',20,h-24,C.white,11);},validate(){const p={field:.8,length:1,speed:2,resistance:4},s=rod(p);return [test('机械功率等于焦耳热',s.force*p.speed,s.i*s.i*p.resistance),test('磁通变化率等于动生电动势',p.field*p.length*p.speed,s.emf),test('速度翻倍功率四倍',rod({...p,speed:4}).power/s.power,4)];}});

  const rl=p=>({tau:p.inductance/p.resistance,imax:p.voltage/p.resistance});
  add({id:'rl-circuit',chapter:8,title:'RL 自感暂态',subtitle:'INDUCTANCE & FIELD ENERGY',description:'比较接通与断电后的电流连续性、自感电动势和磁场储能。',formula:'τ = L/R；接通 I = (V/R)(1 − e⁻ᵗ/τ)；Uᴸ = LI²/2',assumptions:['线性理想电感，恒定回路电阻','断电通过同一电阻形成闭合续流回路；不模拟开路电弧'],explanation:'电感的自感电动势反抗电流的变化，而不是反抗电流本身。接通时电源首先克服自感作用，电流从零连续上升；长时间后理想电感近似导线，电流由电阻决定。电源断开并接入续流电阻后，磁场能转化为电阻热，电流保持原方向并指数衰减。磁场储能与电流平方成正比，因此衰减过程中能量下降比电流更快。明确提供续流路径才能使用这里的理想断电公式。',params:[N('inductance','电感','H',.1,5,.1,1),N('resistance','总电阻','Ω',1,20,.5,4),N('voltage','电源电压','V',1,24,.5,12),O('mode','开关过程','on',[['on','接通电源'],['off','断开电源并续流']])],presets:[P('接通电感','电流不能跳变，逐渐达到 V/R。',{inductance:1,resistance:4,voltage:12,mode:'on'},['播放并观察线圈中磁场逐渐建立。','在一个 τ 读取电流比例。','增大电感到 2 H。'],'电感加倍使建立电流所需时间加倍，最终电流不变。'),P('续流释放','断电后电流同向衰减，磁场释放能量。',{inductance:1,resistance:4,voltage:12,mode:'off'},['观察电流方向保持不变。','比较电流与储能衰减。','增大电阻，观察衰减加快。'],'电流衰减为 e⁻ᵗ/τ，磁场能衰减为 e⁻²ᵗ/τ。'),P('大电感缓冲','较大的 L/R 使暂态更缓慢。',{inductance:4,resistance:2,voltage:6,mode:'on'},['读取两秒的时间常数。','将电源电压加倍。','比较最终电流与最终磁场能。'],'电压加倍使稳态电流加倍，磁场能变为四倍。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=rl(p),f=Math.exp(-Math.max(0,t)/s.tau),i=s.imax*(p.mode==='on'?1-f:f),emf=p.voltage*f*(p.mode==='on'?-1:1);return R([M('时间常数 τ',s.tau,'s'),M('当前电流',i,'A'),M('自感电动势',emf,'V'),M('当前磁场能',.5*p.inductance*i*i,'J')],'时间 t / s','电流 I / A',[curve('I(t)',C.mint,5*s.tau,u=>s.imax*(p.mode==='on'?1-Math.exp(-u/s.tau):Math.exp(-u/s.tau)))]);},draw(c,w,h,p,t){const s=rl(p),u=Math.max(0,t),f=p.mode==='on'?1-Math.exp(-u/s.tau):Math.exp(-u/s.tau),left=40,right=w-40,top=72,bottom=h-65;line(c,left,top,w*.35,top,C.muted,2);spring(c,w*.35,top,w*.7,top,C.mint,12);line(c,w*.7,top,right,top,C.muted,2);line(c,right,top,right,bottom,C.muted,2);line(c,left,top,left,bottom,C.muted,2);line(c,left,bottom,w*.37,bottom,C.muted,2);spring(c,w*.37,bottom,w*.67,bottom,C.amber,8);line(c,w*.67,bottom,right,bottom,C.muted,2);ring(c,left,(top+bottom)/2,19,C.blue,2);text(c,p.mode==='on'?'+':'↻',left,(top+bottom)/2,C.blue,18,'center');for(let k=0;k<4;k++){const yy=top+30+k*14;arrow(c,w*.38,yy,w*.38+(w*.28)*f,yy,`rgba(117,224,202,${.15+.65*f})`,1.2);}arrow(c,w*.7,bottom,w*.7-32,bottom,C.pink);text(c,p.mode==='on'?'磁场建立':'磁场释放',20,23,C.mint);text(c,`I = ${(s.imax*f).toFixed(2)} A`,w-20,23,C.white,12,'right');text(c,`τ = ${s.tau.toFixed(2)} s`,20,h-23,C.amber);text(c,'自感反抗电流的变化',w-20,h-23,C.muted,11,'right');},validate(){const p={inductance:1,resistance:4,voltage:12},s=rl(p),t=.3,i=s.imax*(1-Math.exp(-t/s.tau)),didt=p.voltage/p.inductance*Math.exp(-t/s.tau);return [test('接通过程满足 Kirchhoff 方程',p.inductance*didt+p.resistance*i,p.voltage),test('续流总耗散能等于初始磁能',p.resistance*s.imax*s.imax*s.tau/2,.5*p.inductance*s.imax*s.imax),test('稳态电流 V/R',s.imax,3)];}});

  const generator=p=>({omega:2*Math.PI*p.frequency,phi:p.turns*p.field*p.area*.0001,emax:2*Math.PI*p.frequency*p.turns*p.field*p.area*.0001});
  add({id:'rotating-coil',chapter:8,title:'旋转线圈交流发电',subtitle:'FARADAY’S LAW',description:'旋转线圈改变磁通，研究感应电动势的正弦波及相位关系。',formula:'Φ链 = NBA cosωt；ε = −dΦ链/dt = NBAω sinωt',assumptions:['线圈在均匀磁场中匀速旋转，转轴与磁场垂直','输出开路电动势；不计算负载电流与电磁反作用'],explanation:'法拉第电磁感应定律把感应电动势与磁通链的变化率联系起来。线圈法线平行于磁场时，磁通达到极值，但瞬时变化率为零，因此电动势为零；法线垂直于磁场时，磁通为零，变化最快，电动势达到峰值。两者相差四分之一个周期。增加匝数、磁场或线圈面积都会同比增加输出幅值，而增加转速还会同时提高频率。这正是理想交流发电机最基本的工作机制。',params:[N('turns','线圈匝数','',10,300,10,100),N('field','磁感应强度','T',.05,1,.05,.3),N('area','线圈面积','cm²',10,200,5,80),N('frequency','旋转频率','Hz',.1,3,.1,1)],presets:[P('相位观察','一周旋转对应一周期正弦电动势。',{turns:100,field:.3,area:80,frequency:1},['播放并在法线平行磁场时观察输出。','旋转四分之一周，比较零磁通与峰值电动势。','对照下方电动势波形的正负变化。'],'磁通极值时 ε = 0；磁通为零时 |ε| 最大。'),P('转速加倍','更快旋转同时提高输出幅值与频率。',{turns:100,field:.3,area:80,frequency:2},['记录峰值电动势。','把旋转频率降到 1 Hz。','比较峰值与周期。'],'频率加倍使电动势峰值加倍、周期减半。'),P('匝数放大','多匝线圈累加每一匝的感应电动势。',{turns:300,field:.5,area:150,frequency:.5},['记录当前峰值与有效值。','把线圈匝数减为 100。','保持匝数，改变面积做第二次比较。'],'峰值正比 NBA；正弦电动势有效值为峰值/√2。')],timeScale:1,timeUnit:'s',compute(p,t=0){const s=generator(p),a=s.omega*t;return R([M('电动势峰值',s.emax,'V'),M('正弦有效值',s.emax/Math.SQRT2,'V'),M('当前磁通链',s.phi*Math.cos(a),'Wb·turn'),M('当前电动势',s.emax*Math.sin(a),'V')],'时间 t / s','感应电动势 / V',[curve('ε(t)',C.mint,2/p.frequency,u=>s.emax*Math.sin(s.omega*u))],'磁通链与电动势相差四分之一个周期。');},draw(c,w,h,p,t){const s=generator(p),a=s.omega*t,cx=w*.5,cy=h*.52,r=Math.min(w*.25,h*.24);for(let yy=75;yy<h-55;yy+=35)arrow(c,25,yy,w-25,yy,C.grid,1);const dx=r*Math.sin(a),dy=r*.48*Math.cos(a);c.beginPath();c.strokeStyle=C.amber;c.lineWidth=3;c.moveTo(cx-dx,cy-dy-30);c.lineTo(cx+dx,cy+dy-30);c.lineTo(cx+dx,cy+dy+30);c.lineTo(cx-dx,cy-dy+30);c.closePath();c.stroke();line(c,cx,55,cx,h-50,C.muted,1,[4,4]);arrow(c,cx,cy,cx+50*Math.cos(a),cy-25*Math.sin(a),C.blue);text(c,'n',cx+55*Math.cos(a),cy-29*Math.sin(a),C.blue,12);const val=s.emax*Math.sin(a);text(c,'B →',20,23,C.muted);text(c,`ε = ${val.toFixed(2)} V`,w-20,23,C.mint,12,'right');const meterY=h-35;line(c,35,meterY,w-35,meterY,C.grid,4);arrow(c,w/2,meterY,w/2+(w*.35)*Math.sin(a),meterY,C.mint,3);text(c,'−',25,meterY,C.muted);text(c,'+',w-25,meterY,C.muted);text(c,`${p.frequency.toFixed(1)} Hz · ${p.turns} 匝`,20,45,C.amber,11);},validate(){const p={turns:100,field:.3,area:80,frequency:1},s=generator(p),dt=1e-6,t=.13,derivative=-(s.phi*Math.cos(s.omega*(t+dt))-s.phi*Math.cos(s.omega*(t-dt)))/(2*dt);return [test('电动势等于负磁通链导数',derivative,s.emax*Math.sin(s.omega*t),1e-8),test('磁通极大时电动势为零',s.emax*Math.sin(0),0),test('频率加倍峰值加倍',generator({...p,frequency:2}).emax/s.emax,2)];}});
})();

;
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

;
(function () {
  'use strict';
  const C = { c:299792458, h:6.62607015e-34, hb:1.0545718176461565e-34, e:1.602176634e-19, me:9.1093837139e-31, mp:1.67262192595e-27, mn:1.67492750056e-27, u:1.66053906892e-27, k:1.380649e-23, sigma:5.670374419e-8, R:10973731.568157 };
  const col={mint:'#75e0ca',blue:'#80b7ef',amber:'#edc38c',pink:'#d99bb8',muted:'#8a9da8',ink:'#10171b',white:'#e4eee9'};
  const models=window.PHYSICS_MODELS=window.PHYSICS_MODELS||[];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const lin=(a,b,n,fn)=>Array.from({length:n},(_,i)=>{const x=a+(b-a)*i/(n-1);return [x,fn(x)];});
  const metric=(label,value,unit='')=>({label,value,unit});
  const series=(name,points,color=col.mint)=>({name,points,color});
  const param=(key,label,unit,min,max,step,value)=>({key,label,unit,min,max,step,value});
  const preset=(name,description,values,steps,insight)=>({name,description,values,steps,insight});
  const check=(name,pass,detail)=>({name,pass,detail});
  const close=(a,b,rtol=1e-8)=>Math.abs(a-b)<=rtol*Math.max(1,Math.abs(b));
  function txt(c,s,x,y,size=12,color=col.white,align='left'){c.fillStyle=color;c.font=`${size}px Segoe UI`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
  function line(c,x,y,X,Y,color=col.muted,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function arrow(c,x,y,X,Y,color=col.mint,width=2){line(c,x,y,X,Y,color,width);const a=Math.atan2(Y-y,X-x),s=7;c.beginPath();c.moveTo(X,Y);c.lineTo(X-s*Math.cos(a-.42),Y-s*Math.sin(a-.42));c.lineTo(X-s*Math.cos(a+.42),Y-s*Math.sin(a+.42));c.closePath();c.fillStyle=color;c.fill();}
  function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();}
  function box(c,x,y,w,h,color=col.blue,alpha=.12){c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(x,y,w,h);c.globalAlpha=1;c.strokeStyle=color;c.lineWidth=1;c.strokeRect(x,y,w,h);}
  function pill(c,s,x,y,color=col.mint){txt(c,s,x,y,11,color);}
  function wave(c,x,y,X,Y,amp=5,cycles=6,color=col.amber,phase=0){const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;c.beginPath();for(let i=0;i<=100;i++){const q=i/100,a=Math.sin(q*cycles*2*Math.PI-phase)*amp;const xx=x+q*dx+nx*a,yy=y+q*dy+ny*a;i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.strokeStyle=color;c.lineWidth=1.8;c.stroke();}
  function header(c,w,title,sub){txt(c,title,18,23,15,col.white);txt(c,sub,18,44,11,col.muted);}
  // Approximate visible spectral RGB, not a colorimetric or display-gamut model.
  function wavelengthColor(nm){
    if(nm<380)return '#b99aee';if(nm>750)return '#ed986e';
    let r=0,g=0,b=0;
    if(nm<440){r=(440-nm)/60;b=1;}
    else if(nm<490){g=(nm-440)/50;b=1;}
    else if(nm<510){g=1;b=(510-nm)/20;}
    else if(nm<580){r=(nm-510)/70;g=1;}
    else if(nm<645){r=1;g=(645-nm)/65;}
    else r=1;
    const intensity=nm<420?.3+.7*(nm-380)/40:nm>700?.3+.7*(750-nm)/50:1;
    return '#'+[r,g,b].map(v=>Math.round(255*Math.pow(v*intensity,.8)).toString(16).padStart(2,'0')).join('');
  }
  function spectralBand(c,x,y,w,h){for(let i=0;i<Math.ceil(w);i++){c.fillStyle=wavelengthColor(380+370*i/w);c.fillRect(x+i,y,1.2,h);}txt(c,'380 nm',x,y+h+13,10,col.muted);txt(c,'750 nm',x+w,y+h+13,10,col.muted,'right');}
  const gamma=b=>1/Math.sqrt(1-b*b);
  function lorentz(p){const g=gamma(p.beta),ct=C.c*p.eventTime*1e-6;return{g,x:g*(p.eventX-p.beta*ct),ct:g*(ct-p.beta*p.eventX),interval:ct*ct-p.eventX*p.eventX};}
  models.push({
    id:'lorentz-spacetime',chapter:14,title:'洛伦兹变换与时空间隔',subtitle:'LORENTZ SPACETIME',
    description:'在两个惯性系中定位同一事件，验证光锥和闵可夫斯基间隔不变。',
    formula:'γ = 1/√(1−β²); x′ = γ(x−βct); ct′ = γ(ct−βx); s² = c²t²−x²',
    assumptions:['一维标准构型；两惯性系原点在 t=t′=0 重合。','事件坐标是测量输入；图中坐标轴使用相同的 x、ct 比例。','仅适用于 |v|<c；屏幕中的运动光点是世界线上的定位示意。'],
    explanation:'洛伦兹变换把同一个事件在两个惯性参考系中的坐标联系起来。把纵轴写成 ct 后，光的世界线与横轴成四十五度；运动系的时间轴沿其原点的世界线倾斜。时间和空间坐标分别随参考系改变，而 c²t²−x² 保持不变。改变事件的位置与时刻，可分别得到类时、类光和类空间隔。γ 还给出同地点时钟的时间膨胀因子，但不能把任意两个事件的坐标时间差直接当作固有时。',
    params:[param('beta','相对速度 β','v/c',-.95,.95,.01,.6),param('eventX','事件位置 x','m',-400,400,10,120),param('eventTime','事件时刻 t','μs',0,2,.01,1)],
    presets:[preset('快速体验','以 0.6c 观察同一事件的两组坐标。',{beta:.6,eventX:120,eventTime:1},['记录 γ 与 x′、t′。','将 β 改为 0，比较坐标。','恢复 0.6，检查两系间隔。'],'γ=1.25；改变坐标不改变时空间隔。'),preset('同时性对比','观察原系同时事件在运动系的时间坐标。',{beta:.8,eventX:300,eventTime:0},['记录事件的 t′。','把 x 改为 −300 m。','将 β 改为 −0.8，观察符号。'],'原系 t=0 的空间分离事件通常不满足 t′=0。'),preset('光锥边界','把事件放在近似光世界线上。',{beta:.9,eventX:300,eventTime:1},['比较 ct 与 x。','把 x 调到 290 或 310 m。','观察间隔从类时变为类空。'],'300 m 对应的精确光行时约为 1.00069 μs。')],
    timeScale:1,timeUnit:'示意相位',
    compute(p){const r=lorentz(p);return{metrics:[metric('洛伦兹因子 γ',r.g),metric('运动系位置 x′',r.x,'m'),metric('运动系时刻 t′',r.ct/C.c*1e6,'μs'),metric('不变间隔 s²',r.interval,'m²')],xLabel:'位置 x / m',yLabel:'时间坐标 ct / m',series:[series('向右光线',lin(-600,600,201,x=>x),col.amber),series('向左光线',lin(-600,600,201,x=>-x),col.pink),series('运动系空间轴 t′=0',lin(-600,600,201,x=>p.beta*x),col.blue)],note:'事件点由输入坐标指定；s² 的正、零、负分别对应类时、类光、类空间隔。'};},
    draw(c,w,h,p,t){const r=lorentz(p);header(c,w,'同一事件 · 两个惯性系','横轴 x / m，纵轴 ct / m；相同空间尺度');const cx=w*.5,cy=h*.57,L=Math.min(w*.38,(h-100)*.42),S=L/650;const xy=(x,ct)=>[cx+x*S,cy-ct*S];line(c,cx-L,cy,cx+L,cy,col.muted);arrow(c,cx,cy+L,cx,cy-L,col.muted);txt(c,'x',cx+L+6,cy);txt(c,'ct',cx+7,cy-L-8);line(c,cx-L,cy+L,cx+L,cy-L,col.amber);line(c,cx-L,cy-L,cx+L,cy+L,col.amber);line(c,cx-L,cy+p.beta*L,cx+L,cy-p.beta*L,col.blue,2);line(c,cx-p.beta*L,cy+L,cx+p.beta*L,cy-L,col.mint,2);txt(c,'ct′',cx+p.beta*L,cy-L-12,11,col.mint);txt(c,'x′',cx+L,cy-p.beta*L+13,11,col.blue,'right');const e=xy(p.eventX,C.c*p.eventTime*1e-6);dot(c,e[0],e[1],5,col.pink);txt(c,'事件 E',clamp(e[0]+8,20,w-60),clamp(e[1]-12,64,h-55),11,col.pink);const u=(t*.2)%1;dot(c,cx+p.beta*L*u,cy-L*u,4,col.mint);txt(c,`γ = ${r.g.toFixed(3)}   v = ${p.beta.toFixed(2)}c`,18,h-35,12,col.mint);txt(c,'光锥为 45°；倾斜坐标轴不代表欧氏旋转',18,h-15,10,col.muted);},
    validate(){const p={beta:.6,eventX:120,eventTime:1},r=lorentz(p),s=r.ct*r.ct-r.x*r.x;return[check('β=0.6 的 γ=1.25',close(r.g,1.25),String(r.g)),check('洛伦兹间隔不变',close(s,r.interval,1e-12),`差值 ${(s-r.interval).toExponential(2)} m²`)];}
  });
  function rel(p){const g=gamma(p.beta);return{g,E:g*p.restEnergy,K:(g-1)*p.restEnergy,pc:g*p.beta*p.restEnergy};}
  models.push({
    id:'relativistic-energy',chapter:14,title:'相对论能量与动量',subtitle:'ENERGY–MOMENTUM',description:'比较高速粒子的总能量、动能和动量，检验质壳关系。',formula:'E = γm₀c²; K = (γ−1)m₀c²; pc = γβm₀c²; E²−(pc)² = (m₀c²)²',
    assumptions:['自由有质量粒子；输入参数 m₀c² 使用 MeV。','pc 与能量使用相同单位；实际动量为 pc/c。','经典动能仅作为低速近似作对比，未假设质量随速度变化。'],
    explanation:'静止能量由粒子不变质量决定，总能量则随着速度按 γ 增长。动能等于总能量减去静止能量，因而在速度接近光速时远大于经典的二分之一 mv²。把动量乘以光速后，它与能量具有相同量纲，能够直接检验能量动量关系。低速时总能量几乎都表现为静止能；高速时 pc 接近总能量。有限的输入能量不能把有质量粒子加速到光速，图中的路径只表示速度方向和能量分配。',
    params:[param('beta','速度 β','v/c',.01,.99,.01,.8),param('restEnergy','静止能 m₀c²','MeV',.511,938.272,.001,.511)],
    presets:[preset('快速体验','观察电子在 0.8c 时的能量分配。',{beta:.8,restEnergy:.511},['记录总能量和动能。','将 β 减半，比较经典近似。','检查 E²−(pc)²。'],'β=0.8 时 γ=5/3，动能为静止能的 2/3。'),preset('接近光速','观察高速区能量曲线的急剧增长。',{beta:.99,restEnergy:.511},['记录 γ 与动能。','把 β 调到 0.95。','比较速度小幅变化导致的能量差。'],'接近光速时，继续增加速度需要大量能量。'),preset('质子尺度','固定速度比较不同静止质量的粒子。',{beta:.6,restEnergy:938.272},['记录质子动能。','把静止能改为 0.511 MeV。','比较 γ 与能量各自的变化。'],'同速粒子的 γ 相同，能量与静止质量成正比。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const r=rel(p);return{metrics:[metric('动能 K',r.K,'MeV'),metric('总能量 E',r.E,'MeV'),metric('动量乘光速 pc',r.pc,'MeV'),metric('γ',r.g),metric('经典动能',.5*p.restEnergy*p.beta*p.beta,'MeV')],xLabel:'速度 β = v/c',yLabel:'能量 / MeV',series:[series('相对论动能',lin(0,.99,241,b=>(gamma(b)-1)*p.restEnergy)),series('经典动能',lin(0,.99,241,b=>.5*p.restEnergy*b*b),col.amber),series('pc',lin(0,.99,241,b=>gamma(b)*b*p.restEnergy),col.blue)],note:'图中 pc 的单位为 MeV；动量本身的单位为 MeV/c。'};},
    draw(c,w,h,p,t){const r=rel(p);header(c,w,'高速粒子的能量账本',`β = ${p.beta.toFixed(2)}   γ = ${r.g.toFixed(3)}`);const y=h*.39,x=36,X=w-34;line(c,x,y,X,y,col.muted,1);for(let i=0;i<5;i++)line(c,x+(X-x)*i/5,y-7,x+(X-x)*i/5,y+7,col.muted);const q=(t*.22*p.beta)%1;dot(c,x+q*(X-x),y,8,col.mint);arrow(c,w*.48,y-27,w*.48+55*p.beta,y-27,col.mint);txt(c,'v',w*.48+60*p.beta,y-27,12,col.mint);const bx=25,bw=w-50,by=h*.59,bh=26;box(c,bx,by,bw,bh,col.muted,.06);c.fillStyle=col.blue;c.fillRect(bx,by,bw/r.g,bh);c.fillStyle=col.amber;c.fillRect(bx+bw/r.g,by,bw*(1-1/r.g),bh);txt(c,'静止能',bx,by+45,11,col.blue);txt(c,'动能',bx+bw,by+45,11,col.amber,'right');txt(c,`E = ${r.E.toFixed(3)} MeV`,w/2,by-16,13,col.white,'center');txt(c,'E² − (pc)² = (m₀c²)²',w/2,h-29,15,col.mint,'center');txt(c,'能量条按当前总能量归一化；轨迹仅作方向示意',w/2,h-10,10,col.muted,'center');},
    validate(){const r=rel({beta:.6,restEnergy:.511});return[check('能量动量质壳关系',close(r.E*r.E-r.pc*r.pc,.511*.511,1e-12),`E²−pc²=${(r.E*r.E-r.pc*r.pc).toFixed(9)}`),check('低速动能趋近 mv²/2',Math.abs((gamma(.001)-1)/(.5e-6)-1)<1e-6,'β=0.001 的相对误差小于 10⁻⁶')];}
  });
  const planck=(nm,T)=>{const l=nm*1e-9;return 2*C.h*C.c*C.c/(l**5*Math.expm1(C.h*C.c/(l*C.k*T)))*1e-12;};
  models.push({
    id:'blackbody-spectrum',chapter:15,title:'普朗克黑体辐射',subtitle:'PLANCK SPECTRUM',description:'改变温度与灰体发射率，观察辐射峰值和总辐射功率。',formula:'Bλ = (2hc²/λ⁵)/(exp(hc/λkT)−1); λmaxT = 2.897771955×10⁻³ m·K; M = εσT⁴',
    assumptions:['热平衡黑体或波长无关发射率的灰体；无大气吸收。','Bλ 是每单位波长、每单位立体角的谱辐亮度，非频率谱。','总出射度按整个波段积分；屏幕曲线仅展示 100–4000 nm。'],
    explanation:'普朗克定律把电磁辐射的能量量子化，给出了任意温度下的热辐射谱。升高温度既提高谱峰，又把波长谱的峰值推向短波方向。维恩位移定律描述峰值位置，斯特藩玻尔兹曼定律描述全部波长积分后的辐射出射度。恒定灰体发射率只缩放曲线高度，不改变峰值波长。这里展示的是按波长分布的谱，不能把它的峰值位置直接通过频率等于光速除以波长来当作频率谱的峰值。',
    params:[param('temperature','温度 T','K',1000,10000,100,5800),param('emissivity','灰体发射率 ε','',.1,1,.05,1),param('probe','探测波长 λ','nm',200,3000,10,550)],
    presets:[preset('快速体验','观察近太阳表面温度的理想黑体谱。',{temperature:5800,emissivity:1,probe:550},['记录峰值波长。','把探测波长移至红外。','比较峰值与可见光色带。'],'5800 K 黑体的波长谱峰约为 500 nm。'),preset('温度四次方','比较 3000 K 与 6000 K 的总辐射。',{temperature:3000,emissivity:1,probe:1000},['记录总出射度。','将温度加倍到 6000 K。','计算两次出射度之比。'],'温度加倍使总出射度增至 16 倍。'),preset('灰体对比','观察发射率改变是否移动谱峰。',{temperature:4500,emissivity:.4,probe:650},['记录峰值波长与探测值。','将发射率调到 0.8。','比较峰值位置和曲线高度。'],'发射率加倍使强度加倍，峰值波长保持不变。')],timeScale:1,timeUnit:'示意相位',
    compute(p){return{metrics:[metric('峰值波长',2.897771955e6/p.temperature,'nm'),metric('总辐射出射度',p.emissivity*C.sigma*p.temperature**4,'W/m²'),metric('探测谱辐亮度',p.emissivity*planck(p.probe,p.temperature),'MW/(m²·sr·μm)')],xLabel:'波长 λ / nm',yLabel:'谱辐亮度 / MW·m⁻²·sr⁻¹·μm⁻¹',series:[series('灰体波长谱',lin(100,4000,301,l=>p.emissivity*planck(l,p.temperature)),col.amber)],note:'总出射度 M=επ∫Bλdλ；π 来自半球方向积分，不能直接用曲线的有限区间面积替代。'};},
    draw(c,w,h,p,t){header(c,w,'热辐射腔与可见光窗口',`T = ${p.temperature.toFixed(0)} K    ε = ${p.emissivity.toFixed(2)}`);const cy=h*.38,R=Math.min(42,w*.13);box(c,22,cy-R,2*R,2*R,col.amber,.08);dot(c,22+R,cy,R*.55,'#070c10');dot(c,22+R,cy,R*.31,wavelengthColor(clamp(2.897771955e6/p.temperature,380,750)));for(let i=0;i<3;i++)wave(c,27+2*R,cy+(i-1)*17,w-23,cy+(i-1)*25,3,4,col.amber,t*3+i);txt(c,'等温辐射腔',22,cy+R+16,11,col.amber);const sy=h*.68; spectralBand(c,24,sy,w-48,20);const peak=2.897771955e6/p.temperature;const px=24+clamp((peak-380)/370,0,1)*(w-48);arrow(c,px,sy-27,px,sy-2,col.white);txt(c,`λmax = ${peak.toFixed(0)} nm`,clamp(px,75,w-75),sy-40,12,col.white,'center');txt(c,peak<380?'峰值位于紫外':peak>750?'峰值位于红外':'峰值位于可见光范围',w/2,h-25,11,col.mint,'center');txt(c,'颜色带用于定位波长，并非温度颜色的严格色度计算',w/2,h-9,9,col.muted,'center');},
    validate(){const peak=2.897771955e6/5800;return[check('5800 K 的维恩峰约 499.6 nm',Math.abs(peak-499.616)<.01,`${peak.toFixed(3)} nm`),check('谱峰驻点',planck(peak,5800)>planck(peak*.99,5800)&&planck(peak,5800)>planck(peak*1.01,5800),'峰值高于相邻 ±1% 波长'),check('温度加倍总功率×16',close((6000**4)/(3000**4),16),'比例 16')];}
  });
  function photo(p){const photon=C.h*C.c/(p.wavelength*1e-9)/C.e,K=Math.max(0,photon-p.workFunction),flux=p.intensity*10/(photon*C.e);return{photon,K,cutoff:C.h*C.c/(p.workFunction*C.e)*1e9,flux,j:photon>p.workFunction?flux*C.e:0};}
  models.push({
    id:'photoelectric-effect',chapter:15,title:'光电效应与截止频率',subtitle:'PHOTOELECTRIC EFFECT',description:'区分光强和光子能量对光电子最大动能与饱和电流的作用。',formula:'Eγ = hc/λ; Kmax = max(Eγ−W,0); Ustop = Kmax/e; λcut = hc/W',
    assumptions:['单光子光电效应；理想洁净表面，逸出功为固定值。','计算最大动能，不等同于所有电子的动能分布。','饱和电流密度假设量子效率为 1、所有逸出电子被收集；不模拟空间电荷。'],
    explanation:'一个入射光子把能量交给一个电子，电子首先需要克服材料的逸出功，剩余能量才可能成为逸出动能。当光子能量不足时，增加光强不能触发该单光子过程。超过阈值后，缩短波长会提高最大动能及遏止电压，增加光强则主要增加每秒到达的光子数和理想饱和电流。图中的逸出电子与光线只帮助区分这两种作用，未计算表面的微观电子态、电子速度分布或实际收集电路的伏安曲线。',
    params:[param('wavelength','入射波长','nm',200,850,5,400),param('workFunction','逸出功 W','eV',1,5,.1,2),param('intensity','光强','mW/cm²',0,5,.1,1)],
    presets:[preset('快速体验','用 400 nm 光照射逸出功 2 eV 的表面。',{wavelength:400,workFunction:2,intensity:1},['记录光子能量与最大动能。','检查两者之差是否等于逸出功。','读取对应的遏止电压。'],'最大动能约 1.10 eV，对应遏止电压约 1.10 V。'),preset('强光也有阈值','用高光强但能量不足的红光照射。',{wavelength:800,workFunction:3,intensity:5},['检查光子能量与逸出功。','将光强从 5 调到 0.1。','再缩短波长至 300 nm。'],'阈值以下没有单光子光电子；缩短波长可跨过阈值。'),preset('只改变光强','在阈值以上比较电子动能和电流。',{wavelength:350,workFunction:2.5,intensity:.5},['记录动能与电流密度。','将光强改为 1。','比较各物理量的倍率。'],'光强加倍使理想电流加倍，最大动能保持不变。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const r=photo(p);return{metrics:[metric('最大光电子动能',r.K,'eV'),metric('光子能量',r.photon,'eV'),metric('遏止电压',r.K,'V'),metric('截止波长',r.cutoff,'nm'),metric('理想饱和电流密度',r.j,'A/m²')],xLabel:'入射波长 λ / nm',yLabel:'能量 / eV',series:[series('光子能量',lin(200,850,241,l=>C.h*C.c/(l*1e-9)/C.e),col.amber),series('最大动能',lin(200,850,241,l=>Math.max(0,C.h*C.c/(l*1e-9)/C.e-p.workFunction))),series('逸出功',lin(200,850,241,()=>p.workFunction),col.pink)],note:p.intensity===0?'光源关闭，理想收集电流为零。':r.j?'理想量子效率设为 100%；实际材料电流通常更小。':'低于或等于逸出阈值：无正动能逸出电子，理想收集电流取零。'};},
    draw(c,w,h,p,t){const r=photo(p);header(c,w,'光子入射 · 电子逸出',`λ = ${p.wavelength.toFixed(0)} nm   W = ${p.workFunction.toFixed(1)} eV`);const py=h*.54,plate=w*.48;box(c,plate,76,17,h*.53,col.blue,.3);if(p.intensity>0){wave(c,24,py-25,plate-8,py-3,5,5,wavelengthColor(p.wavelength),t*5);arrow(c,plate-48,py-9,plate-6,py-3,col.amber);txt(c,'入射光',22,py-49,11,col.amber);}else txt(c,'光源关闭',22,py-49,11,col.muted);if(r.j){for(let i=0;i<3;i++){const u=(t*.42+i/3)%1;dot(c,plate+23+u*(w-plate-50),py-u*50,3.5,col.mint);}arrow(c,plate+25,py+27,w-28,py-10,col.mint);txt(c,'逸出电子',w-24,py-35,11,col.mint,'right');}else txt(c,'无光电子逸出',w-20,py,11,col.pink,'right');txt(c,'金属表面',plate,py+64,11,col.blue,'center');const y=h-54;txt(c,`Kmax = ${r.K.toFixed(3)} eV`,23,y,14,col.mint);txt(c,`Ustop = ${r.K.toFixed(3)} V`,23,y+24,12,col.white);txt(c,'动画表示过程，不表示飞行速度',w-18,h-13,9,col.muted,'right');},
    validate(){const a=photo({wavelength:400,workFunction:2,intensity:1}),b=photo({wavelength:400,workFunction:2,intensity:2}),off=photo({wavelength:800,workFunction:3,intensity:5});return[check('400 nm 光子能量约 3.0996 eV',Math.abs(a.photon-3.09960496)<1e-7,`${a.photon.toFixed(8)} eV`),check('光强影响电流而非最大动能',a.K===b.K&&close(b.j,2*a.j),'强度×2，电流×2，Kmax 不变'),check('阈值以下电流为零',off.K===0&&off.j===0,'800 nm、W=3 eV')];}
  });
  function compton(p){const l=p.wavelength*1e-12,d=C.h/(C.me*C.c)*(1-Math.cos(p.angle*Math.PI/180)),Ei=C.h*C.c/l/C.e/1000,Ef=C.h*C.c/(l+d)/C.e/1000;return{delta:d*1e12,lout:(l+d)*1e12,Ei,Ef,K:Ei-Ef};}
  models.push({
    id:'compton-scattering',chapter:15,title:'康普顿散射',subtitle:'COMPTON SCATTERING',description:'追踪散射角对光子波长变化和电子反冲能量的影响。',formula:'λ′−λ = (h/mₑc)(1−cosθ); Eγ = hc/λ; Ke = Eγ−Eγ′',
    assumptions:['单个自由电子最初静止；不考虑束缚能和多次散射。','使用相对论能量动量守恒；反冲能量不是经典近似。','示意轨迹不代表散射截面或不同角度的发生概率。','接收器为结构剖视，散射角按理想点探测器定义；不模拟有限孔径的角接受度与计数效率。'],
    explanation:'高能光子与自由电子碰撞时，既交换能量也交换动量。出射光子的波长增加量只由电子质量和光子散射角决定，与入射波长无关；但转移给电子的能量仍依赖入射光子的能量。向前散射没有波长变化，反向散射给出最大的两倍康普顿波长变化。电子的反冲方向由碰撞前后光子动量之差确定。这里绘出一次指定角度的过程，既没有抽样散射角，也没有把各个角度视为等概率事件。',
    params:[param('wavelength','入射波长 λ','pm',2,80,1,20),param('angle','光子散射角 θ','°',0,180,1,90)],
    presets:[preset('快速体验','观察 20 pm 光子在直角方向散射。',{wavelength:20,angle:90},['读取波长增加量。','检查入射与出射光子能量差。','比较电子反冲方向与光子方向。'],'90° 散射的波长增加一个电子康普顿波长，约 2.426 pm。'),preset('反向散射','寻找给定入射波长下最大的波长变化。',{wavelength:10,angle:180},['记录最大波长增加量。','把散射角调到 90°。','再调到 0°，比较变化。'],'180° 散射的波长变化是 90° 的两倍。'),preset('入射能量对比','保持散射角不变，改变入射波长。',{wavelength:60,angle:120},['记录波长变化和反冲能量。','将入射波长改为 10 pm。','比较波长变化与电子动能。'],'波长变化不变，短波光子能转移更多能量。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const r=compton(p);return{metrics:[metric('波长增加 Δλ',r.delta,'pm'),metric('出射波长 λ′',r.lout,'pm'),metric('反冲电子动能',r.K,'keV'),metric('入射光子能量',r.Ei,'keV'),metric('出射光子能量',r.Ef,'keV')],xLabel:'光子散射角 θ / °',yLabel:'能量 / keV',series:[series('出射光子能量',lin(0,180,241,a=>compton({...p,angle:a}).Ef),col.amber),series('反冲电子动能',lin(0,180,241,a=>compton({...p,angle:a}).K),col.mint)],note:'自由静止电子模型；波长变化最大为 4.8526 pm。'};},
    draw(c,w,h,p,t){const r=compton(p);header(c,w,'光子—电子碰撞','电子初始静止；方向由动量守恒确定');const x=w*.46,y=h*.54,L=Math.min(w*.34,(h-110)*.47),a=p.angle*Math.PI/180;wave(c,18,y,x-13,y,4,6,col.amber,t*4);arrow(c,x-42,y,x-10,y,col.amber);dot(c,x,y,7,col.blue);const X=x+L*Math.cos(a),Y=y-L*Math.sin(a);wave(c,x+10*Math.cos(a),y-10*Math.sin(a),X,Y,4,5,col.pink,t*4);arrow(c,x+(L-20)*Math.cos(a),y-(L-20)*Math.sin(a),X,Y,col.pink);const px=r.Ei-r.Ef*Math.cos(a),py=r.Ef*Math.sin(a),norm=Math.hypot(px,py);if(norm>1e-9){arrow(c,x,y,x+L*.8*px/norm,y+L*.8*py/norm,col.mint,2);txt(c,'e⁻ 反冲',clamp(x+L*.8*px/norm,30,w-70),clamp(y+L*.8*py/norm+15,75,h-58),11,col.mint);}c.beginPath();c.arc(x,y,30,-a,0);c.strokeStyle=col.muted;c.stroke();txt(c,`θ=${p.angle}°`,x+32,y-31,11,col.white);txt(c,`λ=${p.wavelength} pm`,18,y+23,11,col.amber);txt(c,`λ′=${r.lout.toFixed(2)} pm`,w-18,h-46,12,col.pink,'right');txt(c,`Ke=${r.K.toFixed(3)} keV`,18,h-26,13,col.mint);txt(c,'路径为碰撞几何示意',w-18,h-12,9,col.muted,'right');},
    validate(){const r=compton({wavelength:20,angle:180});const p0=r.Ei,pp=r.Ef,pe=p0+pp,m=C.me*C.c*C.c/C.e/1000;return[check('反向散射移动 2λC',Math.abs(r.delta-4.85262047)<1e-7,`${r.delta.toFixed(8)} pm`),check('电子反冲满足相对论质壳',close((r.K+m)**2-pe*pe,m*m,1e-11),'180° 下 pe c = Eγ+Eγ′')];}
  });
  const hydrogenR=C.R/(1+C.me/C.mp),rydbergEV=C.h*C.c*hydrogenR/C.e;
  function hydrogen(p){const l=p.lower,u=p.lower+p.gap,energy=rydbergEV*(1/(l*l)-1/(u*u));return{l,u,energy,nm:C.h*C.c/(energy*C.e)*1e9};}
  models.push({
    id:'hydrogen-spectrum',chapter:15,title:'氢原子能级与光谱',subtitle:'HYDROGEN ENERGY LADDER',description:'选择上下能级，连接跃迁能量、光子波长和氢原子谱线。',formula:'En = −Rhc/n²; ΔE = Rhc(1/nl²−1/nu²); λ = hc/ΔE',
    assumptions:['非相对论氢原子；用约化质量修正里德伯常量。','忽略精细结构、超精细结构、外场及自然线宽；波长为真空波长。','谱线图等高标记只表示位置，不预测跃迁概率或实际光谱强度。'],
    explanation:'氢原子的束缚能量只允许取离散数值，能级随着主量子数增大而逐渐靠近电离极限。电子从高能级跃迁到低能级时，能量差转化为一个光子的能量，因此波长由两个量子数共同确定。同一终止能级形成一个谱系，越靠近电离极限，谱线越密集。这里用约化质量修正氢核并非无限重的影响。谱图采用相同高度的窄峰标记已列出的六条谱线，峰宽和高度仅服务于显示，不是谱线强度或寿命计算。',
    params:[param('lower','终止能级 nₗ','',1,3,1,2),param('gap','能级阶差 nᵤ−nₗ','',1,6,1,1)],
    presets:[preset('快速体验','显示可见红光 Hα 跃迁 3→2。',{lower:2,gap:1},['读取光子波长与能量。','将阶差改为 2，比较 4→2。','观察光谱向短波移动。'],'3→2 的真空波长约 656.47 nm。'),preset('莱曼系','让电子回到基态，观察紫外光谱。',{lower:1,gap:1},['记录 2→1 的波长。','逐步增加阶差。','观察谱线靠近短波极限。'],'回到基态的谱线位于紫外，2→1 约为 121.57 nm。'),preset('帕邢系','观察回到 n=3 的近红外跃迁。',{lower:3,gap:3},['比较 6→3 与 4→3。','记录能级间隔和波长。','切换到 nₗ=2 比较谱系。'],'相同阶差不代表相同能量差，较高能级间距更小。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const r=hydrogen(p),lines=Array.from({length:6},(_,i)=>hydrogen({lower:p.lower,gap:i+1}).nm),lo=Math.min(...lines)*.9,hi=Math.max(...lines)*1.1,sigma=(hi-lo)/650;return{metrics:[metric('跃迁波长',r.nm,'nm'),metric('光子能量',r.energy,'eV'),metric('上能级能量',-rydbergEV/r.u**2,'eV'),metric('下能级能量',-rydbergEV/r.l**2,'eV'),metric('电离能 |E₁|',rydbergEV,'eV')],xLabel:'真空波长 λ / nm',yLabel:'谱线位置示意 / 归一化',series:[series('六条跃迁的等高位置标记',lin(lo,hi,400,x=>lines.reduce((s,l)=>s+Math.exp(-.5*((x-l)/sigma)**2),0)),col.pink)],note:'窄峰宽度与等高强度是显示约定；量子数 nᵤ = nₗ + 阶差，始终满足 nᵤ>nₗ。'};},
    draw(c,w,h,p,t){const r=hydrogen(p);header(c,w,'离散能级与光子',`${r.u} → ${r.l}    ΔE = ${r.energy.toFixed(3)} eV`);const top=75,bottom=h-79,left=30,right=w*.53;const y=n=>top+(1/n**2)*(bottom-top);line(c,left,top,right,top,col.muted);txt(c,'0 eV · 电离极限',left,top-13,10,col.muted);for(let n=1;n<=Math.max(6,r.u);n++){const yy=y(n);line(c,left,yy,right,yy,n===r.u||n===r.l?col.mint:col.blue,n===r.u||n===r.l?2:1);if(n<=4||n===r.u)txt(c,`n=${n}`,right+4,yy+(n>4?-3:0),10,col.blue);}const ax=left+(right-left)*.65;arrow(c,ax,y(r.u),ax,y(r.l),col.pink,3);wave(c,right+35,(y(r.u)+y(r.l))/2,w-20,(y(r.u)+y(r.l))/2,5,4,wavelengthColor(r.nm),t*5);txt(c,`${r.nm.toFixed(2)} nm`,w-18,h*.57,12,wavelengthColor(r.nm),'right');spectralBand(c,24,h-49,w-48,12);if(r.nm>=380&&r.nm<=750){const x=24+(r.nm-380)/370*(w-48);line(c,x,h-57,x,h-34,col.white,2);}else txt(c,r.nm<380?'所选光子位于紫外':'所选光子位于红外',w/2,h-61,10,col.pink,'center');},
    validate(){const h=hydrogen({lower:2,gap:1}),l=hydrogen({lower:1,gap:1});return[check('Hα 真空波长约 656.47 nm',Math.abs(h.nm-656.47)<.02,`${h.nm.toFixed(5)} nm`),check('Lyman α 真空波长约 121.57 nm',Math.abs(l.nm-121.567)<.01,`${l.nm.toFixed(5)} nm`),check('能量差满足光子关系',Math.abs(h.energy*C.e/(C.h*C.c/(h.nm*1e-9))-1)<1e-12,'ΔE/(hc/λ) = 1')];}
  });
  function packet(p,t){const sx=p.sigma*1e-9,sp=C.hb/(2*sx),momentum=Math.sqrt(2*C.me*p.energy*C.e),tau=2*C.me*sx*sx/C.hb;return{lambda:C.h/momentum*1e9,sp,sigmaT:p.sigma*Math.sqrt(1+(t*1e-15/tau)**2),tau:tau*1e15,v:momentum/C.me};}
  models.push({
    id:'matter-wave-uncertainty',chapter:15,title:'物质波与高斯波包',subtitle:'MATTER WAVES & UNCERTAINTY',description:'比较电子德布罗意波长、位置不确定度和自由波包的展宽。',formula:'λdB = h/√(2mK); σx(0)σp = ℏ/2; σx(t) = σx(0)√[1+(ℏt/(2mσx(0)²))²]',
    assumptions:['一维自由电子，非相对论色散；输入 K 指质心运动动能。','初态为无位置动量关联的最小不确定度高斯波包。','概率密度图使用随质心移动的坐标，未显示质心平移；宽度 σ 是标准差。'],
    explanation:'德布罗意关系把粒子的平均动量与物质波波长联系起来，而波包的空间宽度决定动量分布的宽度。对初始高斯最小不确定度态，位置标准差乘以动量标准差恰好等于 ℏ/2。自由传播期间各动量分量以不同速度移动，使位置分布逐渐展宽，动量分布却保持不变。此后位置动量出现关联，乘积通常大于 ℏ/2。图像采用相对质心的坐标，因此改变质心动能主要改变德布罗意波长，不会改变由初始宽度决定的展宽时间尺度。',
    params:[param('energy','质心动能 K','eV',.1,1000,.1,150),param('sigma','初始位置标准差 σ₀','nm',.02,5,.01,.2)],
    presets:[preset('快速体验','观察 150 eV 电子的物质波尺度。',{energy:150,sigma:.2},['记录德布罗意波长。','播放并观察概率密度展宽。','比较 σx(t)σp 与 ℏ/2。'],'150 eV 电子波长约 0.100 nm；自由波包会展宽。'),preset('强定位','压缩波包，观察动量不确定度和展宽时间。',{energy:20,sigma:.05},['记录 σp 与展宽时间尺度。','将初始宽度加倍。','比较展宽时间的倍率。'],'宽度加倍令 σp 减半，展宽时间尺度变为四倍。'),preset('宽波包','观察空间宽度很大的缓慢展宽波包。',{energy:5,sigma:2},['记录波长和 σp。','将质心动能改为 500 eV。','观察展宽时间是否变化。'],'平均动量改变波长；自由高斯展宽时间由质量和初始宽度决定。')],timeScale:2,timeUnit:'fs',
    compute(p,t=0){const r=packet(p,t);return{metrics:[metric('德布罗意波长',r.lambda,'nm'),metric('当前位置标准差',r.sigmaT,'nm'),metric('动量标准差 σp',r.sp,'kg·m/s'),metric('σx(t)σp / ℏ',r.sigmaT*1e-9*r.sp/C.hb),metric('展宽时间尺度',r.tau,'fs')],xLabel:'相对质心位置 x / nm',yLabel:'概率密度 / nm⁻¹',series:[series('当前高斯概率密度',lin(-5*r.sigmaT,5*r.sigmaT,241,x=>Math.exp(-x*x/(2*r.sigmaT*r.sigmaT))/(Math.sqrt(2*Math.PI)*r.sigmaT)))],note:'t 为真实自由传播时间（fs）；视野随当前宽度缩放。初态乘积为 ℏ/2，展宽后乘积增大。'};},
    draw(c,w,h,p,t){const r=packet(p,t);header(c,w,'自由高斯波包 · 随质心坐标',`t = ${t.toFixed(2)} fs   σ(t) = ${r.sigmaT.toFixed(3)} nm`);const x0=68,bw=w-95,base=h*.69,A=Math.min(85,(h-115)*.6),peakFactor=p.sigma/r.sigmaT,peak0=1/(Math.sqrt(2*Math.PI)*p.sigma);line(c,x0,base,x0+bw,base,col.muted);c.beginPath();c.moveTo(x0,base);for(let i=0;i<=200;i++){const u=-4+8*i/200;c.lineTo(x0+bw*i/200,base-A*peakFactor*Math.exp(-u*u/2));}c.lineTo(x0+bw,base);c.closePath();c.globalAlpha=.16;c.fillStyle=col.mint;c.fill();c.globalAlpha=1;c.beginPath();for(let i=0;i<=200;i++){const u=-4+8*i/200,yy=base-A*peakFactor*Math.exp(-u*u/2);i?c.lineTo(x0+bw*i/200,yy):c.moveTo(x0,yy);}c.strokeStyle=col.mint;c.lineWidth=2;c.stroke();for(const u of[-1,1]){const x=x0+bw*(u+4)/8;line(c,x,base+4,x,base-A*peakFactor*Math.exp(-.5),col.blue);txt(c,`${u<0?'−':'+'}σ`,x,base+18,11,col.blue,'center');}for(const f of[0,.5,1]){const yy=base-A*f;line(c,x0-4,yy,x0,yy,col.muted);txt(c,Number((peak0*f).toPrecision(3)).toString(),x0-8,yy+4,10,col.muted,'right');}line(c,x0,base,x0,base-A,col.muted);txt(c,'|ψ|² / nm⁻¹',x0+6,base-A-13,12,col.mint);txt(c,`视野：±${(4*r.sigmaT).toFixed(2)} nm`,w/2,h-49,11,col.muted,'center');txt(c,`λdB = ${r.lambda.toFixed(4)} nm`,25,h-26,12,col.amber);txt(c,`σxσp/ℏ = ${(r.sigmaT/p.sigma*.5).toFixed(3)}`,w-22,h-26,12,col.blue,'right');txt(c,'概率包络；未把电子画成确定轨道',w/2,h-9,9,col.muted,'center');},
    validate(){const r=packet({energy:150,sigma:.2},0),r2=packet({energy:150,sigma:.4},0);return[check('150 eV 电子波长约 0.10014 nm',Math.abs(r.lambda-.10014)<.00002,`${r.lambda.toFixed(6)} nm`),check('初态不确定度积 ℏ/2',close(.2e-9*r.sp/(C.hb/2),1,1e-12),'σxσp/(ℏ/2)=1'),check('展宽尺度正比于 σ₀²',close(r2.tau/r.tau,4,1e-12),'宽度×2，时间×4')];}
  });
  const wellE=(L,n)=>n*n*C.h*C.h/(8*C.me*(L*1e-9)**2)/C.e;
  function wellDensity(p,t,x){const phase=(wellE(p.width,p.n+1)-wellE(p.width,p.n))*C.e/C.hb*t*1e-15,a=Math.sqrt(2/p.width)*Math.sin(p.n*Math.PI*x/p.width),b=Math.sqrt(2/p.width)*Math.sin((p.n+1)*Math.PI*x/p.width);return (1-p.mix)*a*a+p.mix*b*b+2*Math.sqrt(p.mix*(1-p.mix))*a*b*Math.cos(phase);}
  models.push({
    id:'infinite-well',chapter:15,title:'无限深势阱与叠加态',subtitle:'INFINITE QUANTUM WELL',description:'观察势阱量子化能级、节点及相邻能态相干叠加的概率振荡。',formula:'En = n²h²/(8mL²); ψn = √(2/L)sin(nπx/L); ψ = √(1−a)ψn e⁻ⁱᴱⁿᵗ/ℏ + √a ψn+1 e⁻ⁱᴱⁿ⁺¹ᵗ/ℏ',
    assumptions:['一维无限深硬壁势阱，阱内电子自由，阱外概率为零。','相邻两个本征态相干叠加，参数 a 是高能态概率权重。','忽略相互作用、耗散和测量扰动；概率曲线按解析波函数计算。'],
    explanation:'硬壁边界要求波函数在势阱两端为零，只允许整数个半波长进入阱内，因此电子能量随主量子数平方增长，并随阱宽平方的倒数增长。单个能量本征态虽然有随时间变化的整体相位，概率密度却不变。两个本征态相干叠加时，相对相位以能量差决定的频率变化，干涉项使概率分布在阱内振荡。总概率始终为一，平均能量保持不变。这个解析模型并未模拟电子作为小球在阱壁之间来回碰撞。',
    params:[param('width','势阱宽度 L','nm',.3,3,.05,1),param('n','低能态量子数 n','',1,4,1,1),param('mix','高能态权重 a','',0,1,.05,.5)],
    presets:[preset('快速体验','等权叠加 n=1 与 n=2，观察概率在阱内迁移。',{width:1,n:1,mix:.5},['播放并观察概率密度。','记录相对相位周期。','把权重改为 0，比较静态分布。'],'只有叠加态的相对相位改变概率密度，纯本征态密度不变。'),preset('节点与能级','检查 n=3 纯态的内部节点与能量。',{width:1,n:3,mix:0},['数出两个内部节点。','将 n 改为 1。','比较能量比是否为 9。'],'第 n 态有 n−1 个内部节点，能量为基态的 n² 倍。'),preset('宽度缩放','比较势阱缩窄后的能级与拍频。',{width:.5,n:1,mix:.5},['记录基态能量与周期。','将宽度改为 1 nm。','比较能量和周期的倍率。'],'宽度加倍使能量降为四分之一，相对相位周期增为四倍。')],timeScale:.3,timeUnit:'fs',
    compute(p,t=0){const E=wellE(p.width,p.n),F=wellE(p.width,p.n+1);return{metrics:[metric('平均能量',(1-p.mix)*E+p.mix*F,'eV'),metric('低态能量 En',E,'eV'),metric('高态能量 En+1',F,'eV'),metric('相对相位周期',C.h/((F-E)*C.e)*1e15,'fs'),metric('总概率（解析）',1)],xLabel:'阱内位置 x / nm',yLabel:'概率密度 / nm⁻¹',series:[series('相干叠加态 |ψ|²',lin(0,p.width,241,x=>Math.max(0,wellDensity(p,t,x)))),series('低态本征概率密度',lin(0,p.width,241,x=>2/p.width*Math.sin(p.n*Math.PI*x/p.width)**2),col.blue)],note:'两条曲线均为概率密度；叠加态包含随时间变化的交叉干涉项。'};},
    draw(c,w,h,p,t){header(c,w,'硬壁势阱中的概率密度',`L=${p.width.toFixed(2)} nm   n=${p.n} / ${p.n+1}   a=${p.mix.toFixed(2)}`);const x=30,bw=w-60,base=h*.74,top=75,amplitude=(base-top)*.7;box(c,x-8,top,8,base-top,col.blue,.35);box(c,x+bw,top,8,base-top,col.blue,.35);line(c,x,base,x+bw,base,col.blue,2);c.beginPath();c.moveTo(x,base);for(let i=0;i<=240;i++){const q=i/240,d=Math.max(0,wellDensity(p,t,q*p.width))*p.width;c.lineTo(x+bw*q,base-amplitude*d/4);}c.lineTo(x+bw,base);c.closePath();c.globalAlpha=.2;c.fillStyle=col.mint;c.fill();c.globalAlpha=1;c.beginPath();for(let i=0;i<=240;i++){const q=i/240,yy=base-amplitude*Math.max(0,wellDensity(p,t,q*p.width))*p.width/4;i?c.lineTo(x+bw*q,yy):c.moveTo(x,yy);}c.strokeStyle=col.mint;c.lineWidth=2;c.stroke();for(let i=1;i<=4;i++){const yy=base-(base-top)*i*i/18;line(c,x+8,yy,x+40,yy,col.amber,i===p.n?2:1);}txt(c,'∞',x-10,top-10,17,col.blue,'center');txt(c,'∞',x+bw+10,top-10,17,col.blue,'center');txt(c,'0',x,base+16,11,col.muted,'center');txt(c,`${p.width} nm`,x+bw,base+16,11,col.muted,'center');txt(c,`t = ${t.toFixed(2)} fs`,25,h-31,12,col.white);txt(c,'面积=1；侧边短线为能级示意',w-20,h-12,10,col.muted,'right');},
    validate(){const p={width:1,n:1,mix:.5};let sum=0,N=2000;for(let i=0;i<=N;i++)sum+=(i===0||i===N?1:i%2?4:2)*wellDensity(p,.7,i/N);sum/=3*N;return[check('1 nm 势阱基态约 0.37603 eV',Math.abs(wellE(1,1)-.37603016)<1e-7,`${wellE(1,1).toFixed(8)} eV`),check('相干叠加归一化独立积分',Math.abs(sum-1)<1e-10,`Simpson 积分=${sum.toFixed(12)}`),check('阱壁边界概率为零',Math.abs(wellDensity(p,1,0))+Math.abs(wellDensity(p,1,1))<1e-25,'x=0,L 处 ψ=0')];}
  });
  function transmission(E,U,a){const Ej=E*C.e,Uj=U*C.e,L=a*1e-9,d=Ej-Uj;if(Math.abs(d)<1e-10*C.e)return 1/(1+C.me*Uj*L*L/(2*C.hb*C.hb));const q=Math.sqrt(2*C.me*Math.abs(d))/C.hb*L,f=d<0?Math.sinh(q):Math.sin(q);return 1/(1+Uj*Uj*f*f/(4*Ej*Math.abs(d)));}
  models.push({
    id:'quantum-tunneling',chapter:15,title:'矩形势垒量子隧穿',subtitle:'RECTANGULAR BARRIER',description:'比较精确透射率、势垒衰减尺度和低能区指数近似。',formula:'E<U₀: T = [1+U₀²sinh²(κa)/(4E(U₀−E))]⁻¹; κ=√[2m(U₀−E)]/ℏ; R=1−T',
    assumptions:['一维矩形势垒，左右势能同为零，电子有效质量等于自由电子质量。','透射率来自连续边界匹配的解析解；E≥U₀ 时使用正弦形式及 E=U₀ 的连续极限。','指数 exp(−2κa) 只是深、厚势垒近似；三维图中内区复波函数采用连续边界匹配的解析解。'],
    explanation:'量子波函数可以进入经典不允许的势垒区域，并使粒子在另一侧具有非零透射概率。低于势垒时，宽度和高度共同决定衰减指数；精确透射率还取决于两端的波匹配，不能总用简单指数代替。高于势垒时，内部波的干涉仍可导致反射，特定条件下出现完全透射。这里使用矩形势垒的解析解计算通量比例，始终满足反射率加透射率等于一。粒子图标和波纹表示入射及出射通道，未指定电子穿越时的轨迹或隧穿时间。',
    params:[param('energy','入射动能 E','eV',.1,12,.1,2),param('height','势垒高度 U₀','eV',.5,10,.1,5),param('width','势垒宽度 a','nm',.05,2,.01,.2)],
    presets:[preset('快速体验','观察低于 5 eV 势垒的 2 eV 电子。',{energy:2,height:5,width:.2},['记录精确透射率。','将宽度增至 0.4 nm。','比较透射率和衰减指数。'],'增加宽度会快速抑制透射，但简单指数与精确解并不完全相同。'),preset('势垒顶附近','检查 E=U₀ 时的连续极限。',{energy:5,height:5,width:.2},['记录势垒顶透射率。','分别将能量调到 4.9 和 5.1 eV。','确认数值连续且未出现除零。'],'E=U₀ 处透射率有限，通常小于 1。'),preset('势垒上方反射','观察高于势垒时的干涉透射。',{energy:8,height:3,width:.5},['扫描入射能量。','寻找透射率接近 1 的峰。','改变宽度，观察共振位置移动。'],'高于势垒也会反射；共振条件是势垒内相位 qa 为 π 的整数倍。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const T=transmission(p.energy,p.height,p.width),ka=Math.sqrt(2*C.me*Math.abs(p.height-p.energy)*C.e)/C.hb*p.width*1e-9;return{metrics:[metric('精确透射率 T',T),metric('反射率 R',1-T),metric(p.energy<p.height?'衰减指数 κa':'内区相位 qa',ka),metric('入射能量 / 势垒高度',p.energy/p.height)],xLabel:'入射动能 E / eV',yLabel:'透射概率 T',series:[series('精确边界匹配',lin(.1,12,301,E=>transmission(E,p.height,p.width))),series('指数近似（仅 E<U₀）',lin(.1,Math.min(12,p.height),201,E=>Math.exp(-2*Math.sqrt(2*C.me*Math.max(0,p.height-E)*C.e)/C.hb*p.width*1e-9)),col.amber)],note:'精确解析模型；指数近似在势垒顶附近失效。等高极限 T=[1+mU₀a²/(2ℏ²)]⁻¹。'};},
    draw(c,w,h,p,t){header(c,w,'波通量穿过矩形势垒',`E=${p.energy.toFixed(1)} eV   U₀=${p.height.toFixed(1)} eV   a=${p.width.toFixed(2)} nm`);const T=transmission(p.energy,p.height,p.width),left=w*.39,right=w*.62,base=h*.72,scale=(base-76)/Math.max(p.height,p.energy,1),yb=base-p.height*scale,ye=base-p.energy*scale;line(c,20,base,w-20,base,col.muted);box(c,left,yb,right-left,base-yb,col.blue,.15);line(c,20,ye,w-20,ye,col.amber,1);txt(c,'E',22,ye-10,11,col.amber);txt(c,'U₀',left+5,yb-12,11,col.blue);wave(c,20,base-22,left-8,base-22,6,5,col.mint,t*4);wave(c,right+8,base-22,w-20,base-22,6*Math.sqrt(T),5,col.pink,t*4);if(p.energy<p.height){const ka=Math.sqrt(2*C.me*(p.height-p.energy)*C.e)/C.hb*p.width*1e-9;c.beginPath();for(let i=0;i<=80;i++){const q=i/80,x=left+(right-left)*q,y=base-22-12*Math.exp(-ka*q);i?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle=col.amber;c.stroke();txt(c,'衰减尺度示意',w/2,base+15,10,col.muted,'center');}else txt(c,'内区传播与干涉',w/2,base+15,10,col.muted,'center');const bx=24,bw=w-48,y=h-44;c.fillStyle=col.blue;c.fillRect(bx,y,bw*(1-T),10);c.fillStyle=col.mint;c.fillRect(bx+bw*(1-T),y,bw*T,10);txt(c,`R=${(1-T).toFixed(4)}`,bx,y+23,11,col.blue);txt(c,`T=${T.toFixed(4)}`,bx+bw,y+23,11,col.mint,'right');},
    validate(){const U=1,a=1,E=U+(Math.PI*C.hb/(a*1e-9))**2/(2*C.me*C.e),top=transmission(5,5,.2);return[check('势垒上方 qa=π 完全透射',Math.abs(transmission(E,U,a)-1)<1e-12,`E=${E.toFixed(8)} eV`),check('势垒顶连续极限',Math.abs(transmission(5-1e-6,5,.2)-top)<1e-6&&Math.abs(transmission(5+1e-6,5,.2)-top)<1e-6,`Ttop=${top.toFixed(8)}`),check('宽势垒抑制隧穿',transmission(2,5,.4)<transmission(2,5,.2),'相同能量与高度，a 加倍使 T 下降')];}
  });
  function decay(p,t){const lp=Math.LN2/p.parentHalf,ld=Math.LN2/p.daughterHalf,A=p.number*Math.exp(-lp*t);let B;if(Math.abs(lp-ld)<1e-12)B=p.number*lp*t*Math.exp(-lp*t);else{const slower=Math.min(lp,ld),difference=Math.abs(lp-ld);B=p.number*lp*Math.exp(-slower*t)*(-Math.expm1(-difference*t))/difference;}return{A,B,C:Math.max(0,p.number-A-B),activity:lp*A+ld*B,lp,ld};}
  models.push({
    id:'radioactive-decay',chapter:16,title:'两级放射性衰变链',subtitle:'RADIOACTIVE DECAY CHAIN',description:'观察母核衰变、放射性子核积累与稳定终核增长的确定性期望。',formula:'NA=N₀e⁻λᴬᵗ; NB=N₀λA(e⁻λᴬᵗ−e⁻λᴮᵗ)/(λB−λA); NC=N₀−NA−NB; λ=ln2/T½',
    assumptions:['封闭体系 A→B→C，两个分支比均为 100%，C 稳定。','采用 Bateman 方程的确定性期望值；数量可为非整数，不是蒙特卡洛随机事件。','计数图标仅显示当前比例，不代表单个原子核的真实衰变历史。'],
    explanation:'单个原子核何时衰变无法预先确定，大量同类核的期望数量却服从指数规律。两级链中，母核不断减少，同时产生子核；子核又继续衰变为稳定终核，因此它的数量可能先上升后下降。活度等于各放射性组分衰变率之和，并不总与放射性核总数简单成正比。当两种半衰期相同时，常见公式出现表面上的零除零，正确极限为 N₀λt e⁻λt。这里直接使用这一极限，并保持母核、子核与稳定终核的总数量守恒。',
    params:[param('number','初始母核数 N₀','个',1000,1000000,1000,10000),param('parentHalf','母核半衰期','s',1,20,1,5),param('daughterHalf','子核半衰期','s',1,30,1,10)],
    presets:[preset('快速体验','追踪半衰期 5 s 与 10 s 的两级链。',{number:10000,parentHalf:5,daughterHalf:10},['播放并观察子核先积累。','记录母核剩余一半的时刻。','检查三类核数量之和。'],'5 s 时母核期望数减半，子核数量随后达到峰值。'),preset('相同半衰期','检查两级半衰期完全相同的极限。',{number:20000,parentHalf:8,daughterHalf:8},['观察曲线连续变化。','比较 t≈11.54 s 附近的子核数量。','把子核半衰期改为 9 s。'],'相同半衰期时子核在 t=1/λ 达到 N₀/e。'),preset('短寿命子核','观察慢母核与快子核接近瞬态平衡。',{number:100000,parentHalf:20,daughterHalf:1},['观察子核数量保持较小。','比较母核与子核的衰变活度。','将子核半衰期改为 20 s。'],'短寿命子核很快衰变，数量少不意味着其活度可以忽略。')],timeScale:1,timeUnit:'s',
    compute(p,t=0){const r=decay(p,t),end=8*Math.max(p.parentHalf,p.daughterHalf);return{metrics:[metric('母核期望数',r.A,'个'),metric('子核期望数',r.B,'个'),metric('稳定终核期望数',r.C,'个'),metric('总活度',r.activity,'Bq'),metric('母核半衰期',p.parentHalf,'s'),metric('母核活度',Math.LN2/p.parentHalf*r.A,'Bq'),metric('子核活度',Math.LN2/p.daughterHalf*r.B,'Bq')],xLabel:'时间 t / s',yLabel:'期望核数量 / 个',series:[series('母核 A',lin(0,end,241,x=>decay(p,x).A),col.blue),series('子核 B',lin(0,end,241,x=>decay(p,x).B),col.pink),series('稳定核 C',lin(0,end,241,x=>decay(p,x).C),col.mint)],note:'这是统计期望的解析解；图中小数计数不是半个原子核。每个母核最终对应一个稳定终核。'};},
    draw(c,w,h,p,t){const r=decay(p,t);header(c,w,'A → B → C · 统计期望',`t=${t.toFixed(2)} s    总活度=${r.activity.toFixed(1)} Bq`);const y=82,cols=15,rows=6,bw=w-48,dx=bw/cols,dy=Math.max(10,Math.min(19,(h-153)/rows));for(let i=0;i<cols*rows;i++){const q=(i+.5)/(cols*rows),color=q<r.A/p.number?col.blue:q<(r.A+r.B)/p.number?col.pink:col.mint;dot(c,24+(i%cols+.5)*dx,y+Math.floor(i/cols)*dy,Math.min(5,dx*.29),color);}const by=h-63,bh=12;c.fillStyle=col.blue;c.fillRect(24,by,bw*r.A/p.number,bh);c.fillStyle=col.pink;c.fillRect(24+bw*r.A/p.number,by,bw*r.B/p.number,bh);c.fillStyle=col.mint;c.fillRect(24+bw*(r.A+r.B)/p.number,by,bw*r.C/p.number,bh);txt(c,'● 母核 A',24,h-32,11,col.blue);txt(c,'● 子核 B',w/2,h-32,11,col.pink,'center');txt(c,'● 稳定 C',w-23,h-32,11,col.mint,'right');txt(c,'每个圆点表示比例；没有进行随机抽样',w/2,h-12,10,col.muted,'center');},
    validate(){const p={number:10000,parentHalf:5,daughterHalf:5},r=decay(p,5/Math.LN2),q=decay({...p,daughterHalf:10},5);return[check('一个半衰期后母核减半',close(q.A,5000,1e-12),`${q.A.toFixed(6)}`),check('等衰变常量子核峰值 N₀/e',close(r.B,p.number/Math.E,1e-12),`${r.B.toFixed(6)}`),check('链中总核数守恒',close(r.A+r.B+r.C,p.number,1e-12),'A+B+C=N₀')];}
  });
  function binding(Z,N){const A=Z+N,av=15.75*A,as=17.8*A**(2/3),ac=.711*Z*(Z-1)/A**(1/3),aa=23.7*(N-Z)**2/A,pair=A%2?0:((Z%2===0&&N%2===0)?1:-1)*34/A**.75,B=av-as-ac-aa+pair,mass=(Z*C.mp+N*C.mn)/C.u-B*C.e*1e6/(C.c*C.c*C.u);return{A,B,per:B/A,av,as,ac,aa,pair,mass};}
  models.push({
    id:'nuclear-binding',chapter:16,title:'核结合能与质量亏损',subtitle:'NUCLEAR BINDING ENERGY',description:'通过液滴半经验质量公式理解结合能、核子配比和质量亏损。',formula:'B = avA−asA²ᐟ³−acZ(Z−1)/A¹ᐟ³−aa(N−Z)²/A+δ; Δm = B/c²; M核 = Zmp+Nmn−B/c²',
    assumptions:['半经验液滴近似，系数 av=15.75、as=17.8、ac=0.711、aa=23.7 MeV；配对项 ±34/A³ᐟ⁴。','用于中重核趋势；不包含壳层修正，不预测精确核质量或衰变寿命。','核质量不含原子电子；极端 N/Z 下负结合能表示此近似不支持束缚。'],
    explanation:'原子核的质量小于各自由核子质量之和，差值对应把核子结合起来时释放的能量。液滴模型把结合能拆分为体积、表面、库仑、质子中子不对称和配对五项，分别刻画短程核力饱和、表面核子缺邻居、带电质子排斥以及费米统计等效应。每核子结合能在铁镍附近较高，说明轻核聚变和重核裂变可能释放能量；具体反应仍需比较实际参与核的质量。曲线沿近似稳定线选取整数质子数，仅表示整体趋势，不能当作核素数据库。',
    params:[param('protons','质子数 Z','',10,92,1,26),param('neutrons','中子数 N','',10,146,1,30)],
    presets:[preset('快速体验','估算铁 56 的每核子结合能。',{protons:26,neutrons:30},['记录每核子结合能和质量亏损。','比较五项能量贡献。','对照实测约 8.79 MeV 的量级。'],'半经验公式给出铁附近较高的结合能，数值只是近似。'),preset('重核库仑代价','估算铀 238 并与铁 56 比较。',{protons:92,neutrons:146},['记录每核子结合能。','观察库仑项占比。','切换铁 56，比较结合紧密程度。'],'重核的库仑排斥削弱每核子结合能，裂变可能释放结合能差。'),preset('中子质子配比','从氖 20 出发，探究不对称项。',{protons:10,neutrons:10},['记录 N=Z 时不对称项为零。','增加中子数到 20。','比较不对称项与总结合能。'],'增加核子会改变体积收益，也会改变不对称和表面代价。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const r=binding(p.protons,p.neutrons);return{metrics:[metric('每核子结合能（估算）',r.per,'MeV'),metric('总结合能（估算）',r.B,'MeV'),metric('核质量（估算）',r.mass,'u'),metric('质量亏损',r.B*C.e*1e6/(C.c*C.c*C.u),'u'),metric('不对称能代价',r.aa,'MeV')],xLabel:'质量数 A',yLabel:'每核子结合能 / MeV',series:[series('近似稳定线上的液滴模型',Array.from({length:231},(_,i)=>{const A=i+20,Z=Math.round(A/(2+.015*A**(2/3)));return[A,binding(Z,A-Z).per];}),col.amber)],note:r.B>0?'所有核能量均来自所列半经验公式；采用核质量而非中性原子质量。':'该极端核子配比的模型结合能为负；不能将其解释为稳定核素。'};},
    draw(c,w,h,p){const r=binding(p.protons,p.neutrons);header(c,w,`核液滴 · Z=${p.protons}，N=${p.neutrons}`,`A=${r.A}   B/A=${r.per.toFixed(3)} MeV（半经验）`);const cx=w*.28,cy=h*.45,R=Math.min(w*.18,(h-115)*.35),n=Math.min(r.A,90);c.beginPath();c.arc(cx,cy,R+7,0,2*Math.PI);c.strokeStyle=col.muted;c.stroke();for(let i=0;i<n;i++){const rho=R*Math.sqrt((i+.5)/n),a=i*2.39996323;dot(c,cx+rho*Math.cos(a),cy+rho*Math.sin(a),Math.max(2.5,Math.min(5,R/9)),i/n<p.protons/r.A?col.pink:col.blue);}txt(c,'质子',cx-20,cy+R+25,11,col.pink,'right');txt(c,'中子',cx+20,cy+R+25,11,col.blue);const x=w*.55,bw=w*.37,top=78,hh=Math.max(18,(h-160)/5),terms=[['体积',r.av,col.mint],['表面',r.as,col.amber],['库仑',r.ac,col.pink],['不对称',r.aa,col.blue],['配对',Math.abs(r.pair),col.muted]],max=Math.max(...terms.map(v=>v[1]),1);terms.forEach((v,i)=>{txt(c,v[0],x,top+i*hh,10,v[2]);c.globalAlpha=.65;c.fillStyle=v[2];c.fillRect(x,top+i*hh+8,bw*v[1]/max,4);c.globalAlpha=1;});txt(c,`Δm = ${(r.B*C.e*1e6/(C.c*C.c*C.u)).toFixed(4)} u`,24,h-34,13,col.mint);txt(c,'核子排布为示意，非核结构计算；图标数量可能压缩',w/2,h-12,9,col.muted,'center');},
    validate(){const fe=binding(26,30),u=binding(92,146),dm=(26*C.mp+30*C.mn-fe.mass*C.u)*C.c*C.c/(C.e*1e6);return[check('铁 56 结合能量级接近实测',Math.abs(fe.per-8.79)<.2,`模型 ${fe.per.toFixed(4)} MeV，实测约 8.79 MeV`),check('质量亏损能量守恒',close(dm,fe.B,1e-11),`Δmc²=${dm.toFixed(6)} MeV`),check('铁每核子结合能大于铀',fe.per>u.per,`Fe=${fe.per.toFixed(3)}, U=${u.per.toFixed(3)} MeV`)];}
  });
  const reactions={
    muon:{label:'μ⁻ + μ⁺',m1:105.6583755,m2:105.6583755,q:0,b:0,l:0,kind:'μ 子：轻子，Lμ 成对抵消'},
    pion:{label:'π⁻ + π⁺',m1:139.57039,m2:139.57039,q:0,b:0,l:0,kind:'π 介子：强子中的介子，B=0'},
    photon:{label:'γ + γ',m1:0,m2:0,q:0,b:0,l:0,kind:'光子：规范玻色子，静止质量为零'},
    forbidden:{label:'p + π⁻',m1:938.27208816,m2:139.57039,q:0,b:1,l:0,kind:'质子：重子；该末态违反重子数守恒'}
  };
  function collision(p){const r=reactions[p.reaction],Ecm=2*p.beamEnergy,threshold=r.m1+r.m2,s=Ecm*Ecm,above=Ecm>=threshold,pc=above?Math.sqrt(Math.max(0,(s-threshold**2)*(s-(r.m1-r.m2)**2)))/(2*Ecm):0,conserved=r.q===0&&r.b===0&&r.l===0;return{r,Ecm,threshold,pc,above,conserved,pass:above&&conserved};}
  models.push({
    id:'particle-conservation',chapter:16,title:'粒子对撞与守恒筛查',subtitle:'PARTICLE CONSERVATION',description:'计算电子正电子对撞的质心能量、产生阈值与末态动量，并检查量子数。',formula:'√s = 2Ebeam; √s ≥ (m₁+m₂)c²; pc = √[(s−(m₁+m₂)²c⁴)(s−(m₁−m₂)²c⁴)]/(2√s)',
    assumptions:['等能、正面电子正电子对撞，每束输入为包含静止能的总能量。','末态两体运动学；量子数检查含电荷 Q、重子数 B 和总轻子数 L。','通过阈值与这些守恒律仅是必要条件；不计算截面、分支比或相互作用振幅。'],
    explanation:'加速器能够把入射粒子的能量转化为新粒子的静止质量和动能。等能反向束流的总动量为零，质心能量等于两束总能量之和，产生给定两体末态需要先跨越其静止能之和。跨越阈值后，两粒子具有大小相等方向相反的动量，即使它们质量不同也是如此。能量充足仍不足以保证反应可发生，电荷、重子数和轻子数等守恒量也必须匹配。这里刻意加入一个重子数不守恒的候选末态，用来区分运动学可写出与物理守恒筛查通过。',
    params:[{key:'reaction',label:'候选末态',value:'muon',options:[{value:'muon',label:'μ⁻ + μ⁺（轻子对）'},{value:'pion',label:'π⁻ + π⁺（介子对）'},{value:'photon',label:'γ + γ（光子对）'},{value:'forbidden',label:'p + π⁻（守恒反例）'}]},param('beamEnergy','每束总能量','MeV',.511,1500,.1,120)],
    presets:[preset('快速体验','120 MeV 的每束电子正电子产生 μ 子对。',{reaction:'muon',beamEnergy:120},['比较质心能量与阈值。','记录每个 μ 子的末态动量。','将每束能量降到 100 MeV。'],'240 MeV 质心能量超过 μ 对阈值；200 MeV 则不足。'),preset('介子分类','用更高束流能量检查 π 介子对。',{reaction:'pion',beamEnergy:250},['读取产生阈值。','比较 μ 对与 π 对末态动量。','检查电荷、重子数、轻子数差值。'],'介子属于强子但重子数为零；重子数并非强子数量。'),preset('能量足够仍不通过','检查能量充足的 p+π⁻ 候选末态。',{reaction:'forbidden',beamEnergy:600},['比较 1200 MeV 与质量阈值。','检查电荷守恒。','定位重子数差值导致的失败。'],'运动学阈值与电荷条件可满足，但末态重子数增加 1，筛查不通过。')],timeScale:1,timeUnit:'示意相位',
    compute(p){const q=collision(p);return{metrics:[metric('质心能量 √s',q.Ecm,'MeV'),metric('末态静止能阈值',q.threshold,'MeV'),metric('运动学候选末态 pc',q.pc,'MeV'),metric('电荷差 ΔQ',q.r.q,'e'),metric('重子数差 ΔB',q.r.b),metric('轻子数差 ΔL',q.r.l)],xLabel:'每束总能量 / MeV',yLabel:'两体末态动量乘光速 pc / MeV',series:[series('μ 子对',lin(.511,1500,301,E=>collision({reaction:'muon',beamEnergy:E}).pc),col.mint),series('π 介子对',lin(.511,1500,301,E=>collision({reaction:'pion',beamEnergy:E}).pc),col.pink)],note:`${q.r.kind}。${q.pass?'所列必要条件通过；未计算实际反应概率。':!q.conserved?'量子数不守恒：运动学候选动量不能解释为可实现反应。':'质心能量低于产生阈值。'} 阈值以下曲线记为 0（未产生），而非静止末态事件。`};},
    draw(c,w,h,p,t){const q=collision(p);header(c,w,'e⁻ + e⁺ → '+q.r.label,q.r.kind);const x=w/2,y=h*.46,L=w*.35;arrow(c,22,y,x-20,y,col.blue,2);arrow(c,w-22,y,x+20,y,col.pink,2);txt(c,'e⁻',24,y-18,14,col.blue);txt(c,'e⁺',w-24,y-18,14,col.pink,'right');dot(c,x,y,9,col.amber);if(q.pass){const a=.65;arrow(c,x,y,x+L*Math.cos(a),y-L*Math.sin(a),col.mint);arrow(c,x,y,x-L*Math.cos(a),y+L*Math.sin(a),col.mint);const u=(t*.4)%1;dot(c,x+u*L*Math.cos(a),y-u*L*Math.sin(a),4,col.mint);dot(c,x-u*L*Math.cos(a),y+u*L*Math.sin(a),4,col.mint);}else{line(c,x-13,y-13,x+13,y+13,col.pink,3);line(c,x-13,y+13,x+13,y-13,col.pink,3);}const yy=h-80;txt(c,q.pass?'阈值与所列量子数检查通过':!q.conserved?'重子数守恒检查失败':'能量未达到产生阈值',w/2,yy,12,q.pass?col.mint:col.pink,'center');['Q','B','L'].forEach((s,i)=>{const xx=25+i*(w-50)/3,val=[q.r.q,q.r.b,q.r.l][i];box(c,xx,h-57,(w-64)/3,25,val?col.pink:col.mint,.08);txt(c,`Δ${s} = ${val}`,xx+(w-64)/6,h-44,11,val?col.pink:col.mint,'center');});txt(c,'通量方向示意；通过筛查不等于已计算反应截面',w/2,h-13,9,col.muted,'center');},
    validate(){const at=collision({reaction:'muon',beamEnergy:105.6583755}),r=collision({reaction:'muon',beamEnergy:200}),bad=collision({reaction:'forbidden',beamEnergy:600});return[check('μ 对阈值末态动量为零',at.pc===0&&at.above,'每束能量 = mμc²'),check('等质量末态 E²−pc²=m²c⁴',close(200**2-r.pc**2,105.6583755**2,1e-12),'每个 μ 子总能量 200 MeV'),check('能量足够也不能违反重子数',bad.above&&!bad.conserved&&!bad.pass,'p+π⁻：ΔB=1')];}
  });
})();

;
/* Quantitative presentation states for the ten upper-volume replacement scenes.
 * Classic script, offline. Model compute/presets/validate are never modified.
 * p and physical t are already supplied by the UI; do not apply timeScale again.
 */
(function () {
  'use strict';
  const states=window.PhysicsViewData=window.PhysicsViewData||{};
  const G=9.81,K=8.9875517923e9,MU0=4e-7*Math.PI,TAU=2*Math.PI;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const radians=degrees=>degrees*Math.PI/180;

  states['river-crossing']=function(p,t,m) {
    const r=m.compute(p,t),headingRad=radians(p.heading),endTime=r.metrics[1].value;
    const time=clamp(t,0,endTime),vx=p.speed*Math.sin(headingRad)+p.current,vy=p.speed*Math.cos(headingRad);
    return {time,endTime,x:vx*time,y:vy*time,vx,vy,headingRad,drift:r.metrics[0].value};
  };

  states['incline-friction']=function(p,t,m) {
    const r=m.compute(p,t),angle=radians(p.angle),a=r.metrics[0].value;
    const endTime=a>0?Math.sqrt(2*p.length/a):0,time=a>0?clamp(t,0,endTime):0;
    // moving identifies the sliding regime, including its release/last frame.
    // finished marks the finite display horizon; v is speed on reaching its end,
    // not an invented collision/stop law. Static cases have both flags false.
    return {time,endTime,angle,a,s:Math.min(p.length,.5*a*time*time),v:a*time,
      normal:r.metrics[1].value,friction:r.metrics[2].value,moving:a>0,finished:a>0&&time>=endTime};
  };

  states['rolling-race']=function(p,t,m) {
    const angle=radians(p.angle),a=G*Math.sin(angle)/(1+p.beta),endTime=Math.sqrt(2*p.length/a),time=clamp(t,0,endTime);
    const s=Math.min(p.length,.5*a*time*time),v=a*time;
    // Fractions are the two shares of kinetic energy, not progress or turns.
    return {time,endTime,angle,a,s,v,omega:v/p.radius,rotation:s/p.radius,finished:time>=endTime,
      translationFraction:1/(1+p.beta),rotationFraction:p.beta/(1+p.beta)};
  };

  states['venturi-flow']=function(p,t,m) {
    const r=m.compute(p,t),r1=p.r1,r2=p.r2,start=.3,end=.7,slope=(r2-r1)/(end-start);
    const radiusAt=u=>{u=clamp(u,0,1);return u<=start?r1:u>=end?r2:r1+slope*(u-start);};
    // Integral of radius(u)^2 du, with radius in cm. Constant π and length
    // factors cancel on normalization. This is the exact volume integral of
    // the piecewise-linear radius profile, rather than uniform tracer speed.
    const partial=z=>r1*r1*z+r1*slope*z*z+slope*slope*z*z*z/3;
    const middle=partial(end-start),total=start*r1*r1+middle+(1-end)*r2*r2;
    const volumeAt=u=>u<=start?r1*r1*u:u<=end?start*r1*r1+partial(u-start):start*r1*r1+middle+r2*r2*(u-end);
    const positionAt=volumeFraction=>{
      const f=clamp(volumeFraction,0,1);if(f===0||f===1)return f;
      const target=f*total;let lo=0,hi=1;
      for(let i=0;i<48;i++){const mid=(lo+hi)/2;if(volumeAt(mid)<target)lo=mid;else hi=mid;}
      return (lo+hi)/2;
    };
    // Pressures p1,p2,dp are kPa; velocities m/s; radiusAt returns cm.
    return {v1:r.metrics[1].value,v2:r.metrics[2].value,p1:p.pressure,p2:r.metrics[3].value,dp:r.metrics[0].value,radiusAt,positionAt};
  };

  states['electric-dipole']=function(p,t,m) {
    const r=m.compute(p,t),d=p.distance/2,visualCutoff=.025;
    // Display-only 2.5 cm core matches the source drawing helper. The core is
    // not a quantitative point-charge field and should be covered by icons.
    // fieldAt returns lowercase {ex,ey} in V/m, in physical x/right,y/up axes.
    const fieldAt=(x,y)=>{
      const a=x+d,b=x-d,r1=Math.max(Math.hypot(a,y),visualCutoff),r2=Math.max(Math.hypot(b,y),visualCutoff);
      const f1=K*p.q1*1e-9/(r1*r1*r1),f2=K*p.q2*1e-9/(r2*r2*r2);
      return {ex:f1*a+f2*b,ey:(f1+f2)*y};
    };
    const potentialAt=(x,y)=>K*1e-9*(p.q1/Math.max(Math.hypot(x+d,y),visualCutoff)+p.q2/Math.max(Math.hypot(x-d,y),visualCutoff));
    return {probeX:0,probeY:p.probe,Ex:r.metrics[2].value,Ey:r.metrics[3].value,V:r.metrics[1].value,fieldAt,potentialAt};
  };

  states['gauss-sphere']=function(p,t,m) {
    const r=m.compute(p,t);
    // Radii m; Q and Qenclosed nC; E V/m; flux V·m. At the thin shell's
    // surface the original model defines the outside limit, not zero field.
    return {R:p.radius,rg:p.probe,Q:p.charge,Qenclosed:r.metrics[1].value,E:r.metrics[0].value,flux:r.metrics[2].value,type:p.type};
  };

  states['dielectric-capacitor']=function(p,t,m) {
    const r=m.compute(p,t);
    // C pF, Q nC, V volts, U μJ, E V/m. In fixed-charge mode `voltage`
    // parameter is the initial VACUUM voltage; actual V changes with εr.
    return {C:r.metrics[0].value,Q:r.metrics[2].value,V:r.metrics[1].value,U:r.metrics[3].value,E:r.metrics[1].value/(p.gap*.001),mode:p.mode};
  };

  states['parallel-wires']=function(p,t,m) {
    const I1=p.i1,I2=p.direction==='same'?p.i2:-p.i2,d=p.distance,visualCutoffSquared=1e-6;
    // Display-only 1 mm core matches the source helper; mask both wire cores.
    // Positive current exits the screen. fieldAt returns lowercase {bx,by} T.
    const fieldAt=(x,y)=>{
      const a=x+d/2,b=x-d/2,r1=Math.max(a*a+y*y,visualCutoffSquared),r2=Math.max(b*b+y*y,visualCutoffSquared);
      return {bx:MU0/(2*Math.PI)*(-I1*y/r1-I2*y/r2),by:MU0/(2*Math.PI)*(I1*a/r1+I2*b/r2)};
    };
    return {I1,I2,d,forcePerLength:MU0*I1*Math.abs(I2)/(2*Math.PI*d),fieldAt,attract:I2>0};
  };

  states['motional-emf']=function(p,t,m) {
    const r=m.compute(p,t);
    // V,A,N,W,Wb/s,m. x is unwrapped motion: viewport management belongs to
    // the renderer; it must not reset the physical displacement independently.
    return {emf:r.metrics[0].value,current:r.metrics[1].value,force:r.metrics[2].value,power:r.metrics[3].value,fluxRate:p.field*p.length*p.speed,x:p.speed*t};
  };

  states['rotating-coil']=function(p,t,m) {
    const r=m.compute(p,t),omega=TAU*p.frequency,area=p.area*1e-4;
    // `flux` is the full N-turn flux linkage in Wb·turn, exactly as compute.
    // It is NOT single-turn B·A. angle rad, omega rad/s, emf/peak V, area m².
    return {angle:omega*t,omega,flux:r.metrics[2].value,emf:r.metrics[3].value,peak:r.metrics[0].value,area};
  };
})();

;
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

;
(function () {
  'use strict';
  const data=window.PhysicsViewData=window.PhysicsViewData||{};
  // Constants match models/modern.js exactly; the model remains the source of
  // scalar results. Coordinates below add no trajectory or solver assumptions.
  const c=299792458,h=6.62607015e-34,e=1.602176634e-19;
  const me=9.1093837139e-31,mp=1.67262192595e-27,R=10973731.568157;
  const hydrogenGround=h*c*(R/(1+me/mp))/e;
  const values=(m,p,t)=>m.compute(p,t).metrics.map(q=>q.value);
  data['lorentz-spacetime']=function(p,t,m){
    const r=values(m,p,t),x=p.eventX,ct=c*p.eventTime*1e-6,gamma=r[0];
    return{gamma,x,ct,xPrime:r[1],ctPrime:gamma*(ct-p.beta*x),interval:r[3]};
  };
  data['relativistic-energy']=function(p,t,m){
    const r=values(m,p,t),total=r[1],kinetic=r[0],rest=p.restEnergy;
    return{gamma:r[3],total,kinetic,rest,pc:r[2],classical:r[4],restFraction:rest/total,kineticFraction:kinetic/total};
  };
  data['compton-scattering']=function(p,t,m){
    const r=values(m,p,t),angle=p.angle*Math.PI/180,energyIn=r[3],energyOut=r[4];
    // x is the incident-photon direction, y points upward. Recoil momentum
    // times c is the vector difference of incident and outgoing photon energies.
    const hasRecoil=p.angle!==0&&r[2]>0;
    return{angle,lambdaIn:p.wavelength,lambdaOut:r[1],energyIn,energyOut,recoilEnergy:r[2],px:hasRecoil?energyIn-energyOut*Math.cos(angle):0,py:hasRecoil?-energyOut*Math.sin(angle):0,hasRecoil};
  };
  data['hydrogen-spectrum']=function(p,t,m){
    const r=values(m,p,t),lower=p.lower,upper=p.lower+p.gap;
    return{lower,upper,energyLower:r[3],energyUpper:r[2],photonEnergy:r[1],wavelength:r[0],levels:Array.from({length:Math.max(6,upper)},(_,i)=>({n:i+1,energy:-hydrogenGround/(i+1)**2}))};
  };
  data['radioactive-decay']=function(p,t,m){
    // Absolute elapsed seconds, never a repeating animation phase. Defensive
    // clamping at the initial condition applies only to negative input times.
    const time=Math.max(0,t),r=values(m,p,time);
    return{parent:r[0],daughter:r[1],stable:r[2],parentFraction:r[0]/p.number,daughterFraction:r[1]/p.number,stableFraction:r[2]/p.number,activity:r[3],time};
  };
  data['nuclear-binding']=function(p,t,m){
    const r=values(m,p,t),Z=p.protons,N=p.neutrons,A=Z+N;
    const pairing=A%2?0:((Z%2===0&&N%2===0)?1:-1)*34/A**.75;
    // Signed MeV contributions, whose algebraic sum is the binding energy.
    // mass and massDefect use atomic mass units u, and refer to the bare nucleus.
    const terms=[{label:'体积项',value:15.75*A},{label:'表面项',value:-17.8*A**(2/3)},{label:'库仑项',value:-.711*Z*(Z-1)/A**(1/3)},{label:'不对称项',value:-23.7*(N-Z)**2/A},{label:'配对项',value:pairing}];
    return{A,Z,N,binding:r[1],perNucleon:r[0],massDefect:r[3],mass:r[2],bound:r[1]>0,terms};
  };
  const channels={muon:['μ⁻ + μ⁺','μ⁻','μ⁺'],pion:['π⁻ + π⁺','π⁻','π⁺'],photon:['γ + γ','γ','γ'],forbidden:['p + π⁻','p','π⁻']};
  data['particle-conservation']=function(p,t,m){
    const r=values(m,p,t),channel=channels[p.reaction],aboveThreshold=r[0]>=r[1],conserved=r[3]===0&&r[4]===0&&r[5]===0;
    // allowed means only the source model's necessary energy/quantum-number
    // screening. It is not a prediction of a nonzero reaction cross section.
    return{reaction:p.reaction,label:channel[0],Ecm:r[0],threshold:r[1],pc:r[2],deltaQ:r[3],deltaB:r[4],deltaL:r[5],aboveThreshold,conserved,allowed:aboveThreshold&&conserved,leftLabel:channel[1],rightLabel:channel[2]};
  };
})();

;
/* SEU Physics Laboratory — material-based scientific scene presentation.
 * The registered model.compute functions remain the source of quantitative data.
 * Depth, lighting and instrument bodies are presentation only, not extra dynamics.
 */
(()=>{
'use strict';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
const C={green:'#608847',gold:'#b09443',blue:'#668b9b',rose:'#b58370',ink:'#f4f4ec',white:'#354b3a',muted:'#8d9b7f',line:'#c7d0b9'};
function rgba(hex,a){const h=hex.replace('#','');if(h.length!==6)return hex;return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`;}
function lighten(hex,f){if(!/^#[a-f0-9]{6}$/i.test(hex))return hex;return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(hex.slice(i,i+2),16),f>0?255:0,Math.abs(f))).toString(16).padStart(2,'0')).join('');}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [q,col]of stops)g.addColorStop(q,col);return g;}
function path(c,pts,color=C.green,width=1.6,fill=null){if(!pts.length)return;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(color){if(typeof color==='string'&&/^#[a-f0-9]{8}$/i.test(color)&&width>=1.2){const aa=parseInt(color.slice(7,9),16);if(aa<130)color=color.slice(0,7)+'99';}c.strokeStyle=color;c.lineWidth=width;c.stroke();}}
function line(c,x,y,X,Y,color=C.line,width=1){path(c,[[x,y],[X,Y]],color,width);}
function label(c,s,x,y,size=11,color=C.muted,align='left'){if(size>=8&&size<11)size=11;c.save();if(/^#[a-f0-9]{6}$/i.test(color)){const v=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));if((v[0]+v[1]+v[2])/3>155)color='#'+v.map(x=>Math.round(x*.52).toString(16).padStart(2,'0')).join('');}c.fillStyle=color;c.font=`${size}px "Segoe UI","Microsoft YaHei",sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y);c.restore();}
function round(c,x,y,w,h,r=6){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2)));else c.rect(x,y,w,h);}
function pill(c,s,x,y,color=C.green){c.save();c.font='11px Segoe UI,Microsoft YaHei,sans-serif';const text=window.PhysicsLocale?.t(s)??s,limit=(c.__sceneNotes?.width||10000)-44,rows=wrapText(c,text,limit),w=Math.max(...rows.map(s=>c.measureText(s).width))+20,h=Math.max(24,rows.length*16+10);if(c.__sceneNotes)x=clamp(x,12,c.__sceneNotes.width-w-12);round(c,x,y,w,h,5);c.fillStyle=rgba(color,.08);c.fill();c.strokeStyle=rgba(color,.25);c.lineWidth=1;c.stroke();rows.forEach((s,i)=>label(c,s,x+10,y+13+i*16,11,color));c.restore();}
function glow(c,x,y,r,color=C.green,alpha=.2){c.save();const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(color,alpha));g.addColorStop(1,rgba(color,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function sphere(c,x,y,r,color=C.green){if(r<=0)return;c.save();glow(c,x,y,r*2.8,color,.14);c.beginPath();c.arc(x,y,r,0,TAU);const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.08,x,y,r*1.1);g.addColorStop(0,lighten(color,.75));g.addColorStop(.3,color);g.addColorStop(.72,lighten(color,-.28));g.addColorStop(1,lighten(color,-.68));c.fillStyle=g;c.fill();c.strokeStyle=rgba(color,.65);c.lineWidth=.6;c.stroke();c.beginPath();c.ellipse(x-r*.2,y-r*.42,r*.3,r*.12,-.35,0,TAU);c.fillStyle='#ffffff66';c.fill();c.restore();}
function shadow(c,x,y,rx,ry){c.save();const g=c.createRadialGradient(x,y,0,x,y,Math.max(rx,ry));g.addColorStop(0,'#00000065');g.addColorStop(1,'#00000000');c.translate(x,y);c.scale(1,ry/rx);c.fillStyle=g;c.translate(-x,-y);c.beginPath();c.arc(x,y,rx,0,TAU);c.fill();c.restore();}
function metal(c,x,y,w,h,color='#78947a',depth=7){c.save();path(c,[[x,y],[x+depth,y-depth],[x+w+depth,y-depth],[x+w,y]],null,0,lighten(color,.32));path(c,[[x+w,y],[x+w+depth,y-depth],[x+w+depth,y+h-depth],[x+w,y+h]],null,0,lighten(color,-.35));round(c,x,y,w,h,3);c.fillStyle=grad(c,x,y,x+w,y+h,[[0,lighten(color,.3)],[.18,color],[.7,lighten(color,-.2)],[1,lighten(color,-.45)]]);c.fill();c.strokeStyle=rgba(lighten(color,.7),.5);c.lineWidth=.7;c.stroke();line(c,x+3,y+2,x+w-3,y+2,'#ffffff33');c.restore();}
function plinth(c,x,y,w,h=22){shadow(c,x+w*.5,y+h+9,w*.55,14);metal(c,x,y,w,h,'#5d6c5d',12);for(let i=0;i<=10;i++)line(c,x+10+(w-20)*i/10,y+3,x+10+(w-20)*i/10,y+(i%5?7:12),'#94b38d55');}
function arrow(c,x,y,X,Y,color=C.gold,width=1.5){const dx=X-x,dy=Y-y;if(Math.hypot(dx,dy)<1)return;line(c,x,y,X,Y,color,width);const a=Math.atan2(dy,dx),r=6;path(c,[[X-r*Math.cos(a-.4),Y-r*Math.sin(a-.4)],[X,Y],[X-r*Math.cos(a+.4),Y-r*Math.sin(a+.4)]],color,width);}
function coil(c,x1,x2,y,r=17,turns=14){c.save();const pts=[];const length=x2-x1;line(c,x1-12,y,x1,y,'#a7b8a1',2);for(let j=0;j<=turns*24;j++){const a=j/24*TAU;pts.push([x1+length*j/(turns*24)+Math.cos(a)*r*.24,y+Math.sin(a)*r]);}c.lineJoin='round';path(c,pts,'#162b21',5);path(c,pts,grad(c,x1,y-r,x1,y+r,[[0,'#e3edcd'],[.3,'#abc29a'],[.48,'#3f6547'],[.7,'#6f9368'],[1,'#d5e2bc']]),2.6);line(c,x2,y,x2+12,y,'#b3c6a4',2);c.restore();}
function dimension(c,x,y,X,s){line(c,x,y,X,y,'#8da76b66');line(c,x,y-4,x,y+4,'#8da76b88');line(c,X,y-4,X,y+4,'#8da76b88');label(c,s,(x+X)/2,y+15,10,'#92ac78','center');}
function disk(c,x,y,r,angle,color=C.green){c.save();shadow(c,x,y+r+8,r*1.4,10);c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=grad(c,x-r,y-r,x+r,y+r,[[0,lighten(color,.4)],[.4,color],[1,lighten(color,-.6)]]);c.fill();c.lineWidth=3;c.strokeStyle='#cde1b5';c.stroke();c.beginPath();c.arc(x,y,r*.76,0,TAU);c.strokeStyle='#0b241c66';c.lineWidth=1.3;c.stroke();for(let i=0;i<6;i++){const a=angle+i*TAU/6;line(c,x+Math.cos(a)*r*.12,y+Math.sin(a)*r*.12,x+Math.cos(a)*r*.68,y+Math.sin(a)*r*.68,'#e6f1d866',2);}sphere(c,x,y,r*.13,'#bfc8b1');c.restore();}
function cart(c,x,y,w,h,color=C.green,text=''){shadow(c,x+w/2,y+h+12,w*.7,12);metal(c,x,y,w,h,color,7);for(const q of [.2,.8]){sphere(c,x+w*q,y+h+3,7,'#3a4a3b');sphere(c,x+w*q,y+h+3,2.4,'#b5c5a2');}if(text)label(c,text,x+w*.5,y+h*.5,11,'#142c19','center');}
function beam(c,x,y,X,Y,color=C.gold,width=10,alpha=.18){c.save();const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)||1,nx=-dy/L*width/2,ny=dx/L*width/2;path(c,[[x+nx,y+ny],[X+nx,Y+ny],[X-nx,Y-ny],[x-nx,y-ny]],null,0,rgba(color,alpha));c.shadowColor=color;c.shadowBlur=9;line(c,x,y,X,Y,rgba(color,.65),1);c.restore();}
function tube(c,x,y,w,h,color=C.blue){c.save();round(c,x,y,w,h,Math.min(h*.17,10));c.fillStyle=grad(c,x,y,x+w,y,[[0,rgba(color,.16)],[.12,rgba(color,.04)],[.78,rgba(color,.03)],[1,rgba(color,.2)]]);c.fill();c.strokeStyle=rgba(color,.48);c.lineWidth=1.2;c.stroke();line(c,x+6,y+8,x+6,y+h-8,rgba(color,.35));line(c,x+w-3,y+7,x+w-3,y+h-7,rgba(color,.2));c.restore();}
function stage(c,w,h){c.fillStyle='#f4f5ed';c.fillRect(0,0,w,h);const g=c.createRadialGradient(w*.52,h*.43,0,w*.52,h*.52,w*.65);g.addColorStop(0,'#fffef8');g.addColorStop(.65,'#f2f4e9');g.addColorStop(1,'#e9efdf');c.fillStyle=g;c.fillRect(0,0,w,h);const floor=c.createLinearGradient(0,h*.75,0,h);floor.addColorStop(0,'#ecf0e100');floor.addColorStop(1,'#d9e2cc38');c.fillStyle=floor;c.fillRect(0,h*.75,w,h*.25);line(c,32,h-50,w-32,h-50,'#aebc9c22',.7);}
function chartInScene(c,x,y,w,h,series,opts={}){const pts=series.flatMap(s=>s.points).filter(p=>p.every(Number.isFinite));if(!pts.length)return;let xmin=Infinity,xmax=-Infinity,ymin=0,ymax=-Infinity;for(const[a,b]of pts){xmin=Math.min(xmin,a);xmax=Math.max(xmax,a);ymin=Math.min(ymin,b);ymax=Math.max(ymax,b);}if(xmax===xmin)xmax=xmin+1;if(ymax===ymin)ymax=ymin+1;const px=v=>x+(v-xmin)/(xmax-xmin)*w,py=v=>y+h-(v-ymin)/(ymax-ymin)*h;for(let i=0;i<4;i++)line(c,x,y+h*i/3,x+w,y+h*i/3,'#86a76a12');line(c,x,y+h,x+w,y+h,'#8da56e55');for(let i=0;i<series.length;i++){const s=series[i],color=s.color||[C.green,C.gold,C.blue][i%3];const a=s.points.filter(p=>p.every(Number.isFinite)).map(([u,v])=>[px(u),py(v)]);if(opts.fill!==false){path(c,[[a[0][0],y+h],...a,[a[a.length-1][0],y+h]],null,0,grad(c,x,y,x,y+h,[[0,rgba(color,.23)],[1,rgba(color,.015)]]));}c.save();c.shadowColor=color;c.shadowBlur=7;path(c,a,color,1.7);c.restore();}return {px,py,xmin,xmax,ymin,ymax};}
function wrapText(c,text,width){const lines=[];let row='';for(const token of String(text).match(/\S+\s*|\s+/g)||[]){if(c.measureText(row+token).width<=width){row+=token;continue;}if(row.trim()){lines.push(row.trim());row='';}if(c.measureText(token).width<=width){row=token;continue;}for(const char of token){if(row&&c.measureText(row+char).width>width){lines.push(row.trim());row='';}row+=char;}}if(row.trim())lines.push(row.trim());return lines;}
function chartAxes(c,g,x,y,w,h,xTitle,yTitle){line(c,x,y,x,y+h,C.muted,.8);line(c,x,y+h,x+w,y+h,C.muted,.8);for(const u of [0,.5,1]){const yy=y+h*(1-u),value=g.ymin+(g.ymax-g.ymin)*u;line(c,x-4,yy,x,yy,C.muted,.8);label(c,fmt(value),x-8,yy,11,C.muted,'right');}for(const u of [0,.5,1]){const xx=x+w*u;line(c,xx,y+h,xx,y+h+4,C.muted,.8);label(c,fmt(g.xmin+(g.xmax-g.xmin)*u),xx,y+h+17,11,C.muted,u===0?'left':u===1?'right':'center');}label(c,xTitle,x+w/2,y+h+37,11,C.white,'center');label(c,yTitle,x,y-22,11,C.white);}
function footer(c,w,h,left,right=''){if(c.__sceneNotes){c.__sceneNotes.footer=[left,right].filter(Boolean);return;}c.save();c.font='11px Segoe UI';const rows=[left,right].filter(Boolean).flatMap(s=>wrapText(c,window.PhysicsLocale?.t(s)??s,w-48));rows.forEach((s,i)=>label(c,s,24,h-14-(rows.length-1-i)*15,11,C.muted));c.restore();}
function title(c,w,s,sub){c.save();c.font=`${w<540?12:13}px Segoe UI,Microsoft YaHei,sans-serif`;const rows=wrapText(c,window.PhysicsLocale?.t(s)??s,w-48);rows.forEach((text,i)=>label(c,text,24,21+i*16,w<540?12:13,C.white));if(sub)label(c,sub,w-24,w<650?37+(rows.length-1)*16:21,11,C.muted,'right');c.restore();}
function miniValue(c,x,y,name,value,unit='',color=C.gold){label(c,name,x,y,10,'#91a778');label(c,String(value),x,y+23,21,color);label(c,unit,x+68,y+23,10,'#7d9869');}
function fmt(n){return Number.isFinite(n)?(Math.abs(n)>=1e4||Math.abs(n)>0&&Math.abs(n)<.001?n.toExponential(2):Number(n.toPrecision(3)).toString()):'—';}
function spectrum(nm){let r=0,g=0,b=0;if(nm<440){r=clamp((440-nm)/60,0,1);b=1;}else if(nm<490){g=(nm-440)/50;b=1;}else if(nm<510){g=1;b=(510-nm)/20;}else if(nm<580){r=(nm-510)/70;g=1;}else if(nm<645){r=1;g=(645-nm)/65;}else r=1;return '#'+[r,g,b].map(v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0')).join('');}
const renderers={};
renderers['projectile']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),T=r.metrics[1].value,R=r.metrics[0].value,H=r.metrics[2].value,a=p.angle*Math.PI/180,u=clamp(t,0,T),scale=Math.min((w-140)/Math.max(R,1),(h-155)/Math.max(H,1)),ox=(w-R*scale)/2,oy=h-100;title(c,w,'抛体运动 · 轨迹与瞬时速度',`g = 9.81 m/s²`);plinth(c,50,oy+9,w-100,14);const pts=r.series[0].points.map(([x,y])=>[ox+x*scale,oy-y*scale]);c.setLineDash([3,5]);path(c,pts,'#9fbf7666',1.3);c.setLineDash([]);const trail=[];for(let j=0;j<=55;j++){const z=Math.max(0,u-j*T/160);trail.push([ox+p.v*Math.cos(a)*z*scale,oy-(p.height+p.v*Math.sin(a)*z-4.905*z*z)*scale]);}path(c,trail,rgba(C.green,.45),2.8);for(let j=8;j<trail.length;j+=8)sphere(c,...trail[j],2, '#7c9c58');const x=ox+p.v*Math.cos(a)*u*scale,y=oy-(p.height+p.v*Math.sin(a)*u-4.905*u*u)*scale;shadow(c,x,oy,16,5);sphere(c,x,y,10,C.gold);const av=Math.min(2,65/p.v);arrow(c,x,y,x+p.v*Math.cos(a)*av,y,C.blue,1.6);arrow(c,x,y,x,y-(p.v*Math.sin(a)-9.81*u)*av,C.rose,1.6);metal(c,ox-15,oy-p.height*scale+3,25,10,'#78916c',4);dimension(c,ox,oy+40,ox+R*scale,`R = ${fmt(R)} m`);footer(c,w,h,'空间坐标采用相同长度比例',`t = ${fmt(u)} / ${fmt(T)} s`);};
renderers['circular-motion']=(c,w,h,p,t,m)=>{const r=Math.min(h*.29,w*.24),cx=w*.48,cy=h*.49,a=TAU*t/p.period;title(c,w,'速度沿切线 · 加速度指向圆心',`T = ${fmt(p.period)} s`);shadow(c,cx,cy+r+26,r*1.2,16);c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.fillStyle=grad(c,cx-r,cy-r,cx+r,cy+r,[[0,'#91b37515'],[1,'#182d2020']]);c.fill();c.strokeStyle='#8dab6366';c.lineWidth=2;c.stroke();for(let i=0;i<60;i++){const b=i*TAU/60;line(c,cx+Math.cos(b)*(r+5),cy+Math.sin(b)*(r+5),cx+Math.cos(b)*(r+(i%5?8:14)),cy+Math.sin(b)*(r+(i%5?8:14)),i%5?'#76945b55':'#d4cf8b88');}c.restore();line(c,cx-r*.85,cy,cx+r*.85,cy,'#77905c22');line(c,cx,cy-r*.85,cx,cy+r*.85,'#77905c22');const x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);line(c,cx,cy,x,y,'#789c5f88');for(let i=0;i<38;i++){const b=a-i*.025;sphere(c,cx+r*Math.cos(b),cy-r*Math.sin(b),Math.max(.6,3*(1-i/38)),'#a7c56f');}sphere(c,cx,cy,5,'#708661');sphere(c,x,y,12,C.gold);arrow(c,x,y,x-55*Math.sin(a),y-55*Math.cos(a),C.blue,2);arrow(c,x,y,x-45*Math.cos(a),y+45*Math.sin(a),C.rose,2);label(c,`r = ${fmt(p.r)} m`,cx,cy+25,12,'#9db57a','center');footer(c,w,h,'蓝色：速度  /  珊瑚色：向心加速度','矢量长度示意');};
renderers['collision-lab']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),v1=r.metrics[0].value,v2=r.metrics[1].value,u=clamp(t,0,4),tc=1.6,s=(w*.5-85)/(2.5*Math.max(p.u1,Math.abs(p.u2),Math.abs(v1),Math.abs(v2),1)),y=h*.54,mid=w*.5,a=mid-32+(u<tc?p.u1*(u-tc):v1*(u-tc))*s,b=mid+32+(u<tc?p.u2*(u-tc):v2*(u-tc))*s;title(c,w,'一维碰撞 · 动量与能量',`e = ${p.e.toFixed(2)}`);plinth(c,35,y+49,w-70,20);cart(c,a-28,y-2,56,38,C.rose,`${p.m1} kg`);cart(c,b-28,y-2,56,38,C.blue,`${p.m2} kg`);arrow(c,a,y-25,clamp(a+(u<tc?p.u1:v1)*12,20,w-20),y-25,C.rose);arrow(c,b,y-45,clamp(b+(u<tc?p.u2:v2)*12,20,w-20),y-45,C.blue);if(Math.abs(u-tc)<.13)glow(c,mid,y+18,55,C.gold,.4);pill(c,u<tc?'碰撞前 / APPROACH':'碰撞后 / SEPARATION',w/2-78,70,u<tc?C.green:C.gold);dimension(c,55,y+85,w-55,'无外部水平冲量');footer(c,w,h,'碰撞发生于 t = 1.6 s',`碰撞动能损失：${fmt(r.metrics[3].value)} J`);};
renderers['work-braking']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),stop=r.metrics[1].value,u=clamp(t,0,stop),dist=r.metrics[0].value,pos=p.v*u-.5*p.mu*9.81*u*u,v=Math.max(0,p.v-p.mu*9.81*u),x=65+(w-165)*pos/dist,y=h*(h<340?.38:.48);title(c,w,'摩擦制动 · 机械能耗散',`μ = ${p.mu}`);plinth(c,35,y+49,w-70,20);for(let i=0;i<75;i++)label(c,'·',40+(w-80)*i/75,y+47,9,'#b5c39a88');metal(c,x-22,y,44,39,C.blue,7);shadow(c,x,y+47,35,8);if(v>.01){arrow(c,x,y-20,x+v*2.5,y-20,C.green);arrow(c,x,y+17,x-39,y+17,C.rose);}const ke=.5*p.m*p.v*p.v,f=v*v/(p.v*p.v),barw=w-110;round(c,55,h-60,barw,13,5);c.fillStyle='#bfa65f';c.fill();round(c,55,h-60,barw*f,13,5);c.fillStyle=grad(c,55,0,55+barw,0,[[0,'#4f8750'],[1,C.green]]);c.fill();if(c.__sceneNotes)c.__sceneNotes.legend=[[`剩余动能 ${fmt(ke*f)} J`,C.green],[`耗散 ${fmt(ke*(1-f))} J`,C.gold]];footer(c,w,h,`停止距离 ${fmt(dist)} m`,u>=stop?'已停止':`v = ${fmt(v)} m/s`);};
function oscillator(c,w,h,p,t,m){const r=m.compute(p,t),o=Math.sqrt(p.k/p.m);let x=0,A=p.A||1;if(m.id==='forced-resonance'){A=r.metrics[0].value;x=A*Math.cos(p.ratio*o*t-r.metrics[1].value);}else if(m.id==='damped-oscillator'){const d=p.b/(2*p.m),q=d*d-o*o;if(Math.abs(q)<1e-8)x=p.A*(1+d*t)*Math.exp(-d*t);else if(q<0){const z=Math.sqrt(-q);x=p.A*Math.exp(-d*t)*(Math.cos(z*t)+d/z*Math.sin(z*t));}else{const z=Math.sqrt(q),r1=-d+z,r2=-d-z;x=p.A*(-r2*Math.exp(r1*t)+r1*Math.exp(r2*t))/(r1-r2);}}else x=p.A*Math.cos(o*t+(p.phi||0));const narrow=w<540,baseX=w*(narrow ? .67 : .55),room=w*(narrow ? .1 : .2),xx=baseX+clamp(x/(m.id==='forced-resonance'?A||1:.5),-1,1)*room,yy=h*.45;title(c,w,m.id==='forced-resonance'?'受迫振动 · 稳态响应':m.id==='damped-oscillator'?'阻尼振动 · 能量耗散':'弹簧振子 · 动态实验',`m = ${fmt(p.m)} kg`);plinth(c,w*.08,yy+54,w*.84,18);metal(c,w*.09,yy-48,18,96,'#607959',7);coil(c,w*.09+28,xx-42,yy+7,narrow?12:18,narrow?8:14);cart(c,xx-31,yy-16,62,56,'#9abc77',`${p.m} kg`);line(c,baseX,yy+77,baseX,yy+89,'#c2d79388');label(c,'x = 0',baseX,yy+104,10,'#91ad74','center');if(m.id==='damped-oscillator'){line(c,w*.1,yy+29,xx-83,yy+29,'#c0ab6b',3);metal(c,xx-83,yy+20,37,17,'#887b49',2);line(c,xx-57,yy+29,xx-31,yy+29,'#b7b89a',3);}if(m.id==='forced-resonance'){const f=Math.cos(p.ratio*o*t);arrow(c,xx,yy-35,xx+f*48,yy-35,C.gold,2);label(c,'F(t)',xx,yy-56,11,C.gold,'center');}if(m.id==='oscillator-energy'){const e=r.metrics[0].value,kh=r.metrics[1].value/e;const bw=w*.6,bx=w*.2;round(c,bx,h-67,bw,10,4);c.fillStyle='#3d5540';c.fill();round(c,bx,h-67,bw*kh,10,4);c.fillStyle=C.gold;c.fill();label(c,'动能 K',bx,h-84,10,C.gold);label(c,'势能 U',bx+bw,h-84,10,C.green,'right');}else if(m.id==='forced-resonance'){chartInScene(c,w*.18,h-95,w*.64,38,[{...r.series[0],color:C.green}]);}footer(c,w,h,`x = ${fmt(m.id==='forced-resonance'&&Math.abs(x)<=4*Number.EPSILON*Math.abs(A)?0:x)} m`,m.id==='forced-resonance'?'位移按当前稳态振幅归一化':'位移采用固定标尺；最大行程 ±0.5 m');}
for(const id of ['harmonic-motion','oscillator-energy','damped-oscillator','forced-resonance'])renderers[id]=oscillator;
renderers['atwood-machine']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),u=clamp(t,0,1.5),a=r.metrics[0].value;title(c,w,'阿特伍德机 · 理想滑轮',`a = ${fmt(a)} m/s²`);const cx=w*.5,cy=h*.23,rr=Math.min(38,h*.12),travel=Math.min(h*.10,55),s=travel/(.5*9.81*1.5**2),dy=.5*a*u*u*s,base=h*.48;plinth(c,cx-125,h-45,250,16);metal(c,cx-8,55,16,h-130,'#526e52',6);metal(c,cx-70,cy-55,140,13,'#678164',4);disk(c,cx,cy,rr,dy/rr,'#7e9570');line(c,cx-rr,cy,cx-rr,base-dy,'#e3d9a3',2);line(c,cx+rr,cy,cx+rr,base+dy,'#e3d9a3',2);metal(c,cx-rr-21,base-dy,42,45,C.rose,5);metal(c,cx+rr-21,base+dy,42,45,C.blue,5);label(c,`${p.m1} kg`,cx-rr,base-dy+23,10,'#1b2c1c','center');label(c,`${p.m2} kg`,cx+rr,base+dy+23,10,'#1b2c1c','center');footer(c,w,h,'绳长固定 · 两侧位移相反',`T = ${fmt(r.metrics[1].value)} N`);};
renderers['magnetic-orbit']=(c,w,h,p,t,m)=>{const d=m.compute(p,t),rr=Math.min(w*.26,h*.31),cx=w*.48,cy=h*.48,dir=p.species==='electron'?1:-1,a=dir*TAU*t/d.metrics[1].value;title(c,w,'带电粒子 · 匀强磁场中的回旋',`B = ${p.field} mT`);for(let x=35;x<w;x+=47)for(let y=65;y<h-50;y+=40){c.beginPath();c.arc(x,y,4.5,0,TAU);c.strokeStyle='#84a46919';c.lineWidth=.8;c.stroke();c.beginPath();c.arc(x,y,1,0,TAU);c.fillStyle='#a3bf7633';c.fill();}glow(c,cx,cy,rr*1.6,C.green,.1);c.beginPath();c.arc(cx,cy,rr,0,TAU);c.strokeStyle='#a9c67933';c.lineWidth=1;c.stroke();for(let i=85;i>=0;i--){const z=a-dir*i*.017;const col=i%2?C.green:C.gold;sphere(c,cx+rr*Math.cos(z),cy-rr*Math.sin(z),Math.max(.45,3.3*(1-i/100)),col);}const x=cx+rr*Math.cos(a),y=cy-rr*Math.sin(a);sphere(c,x,y,11,p.species==='electron'?C.blue:C.rose);arrow(c,x,y,x-dir*44*Math.sin(a),y-dir*44*Math.cos(a),C.blue,1.6);arrow(c,x,y,x-34*Math.cos(a),y+34*Math.sin(a),C.gold,1.6);line(c,cx,cy,x,y,'#8baf6055');sphere(c,cx,cy,3,'#708e56');label(c,`r = ${fmt(d.metrics[0].value)} mm`,cx,cy+21,13,'#c6ddb0','center');footer(c,w,h,'磁场垂直屏幕向外 · 磁力不做功',p.species==='electron'?'电子 e⁻':'质子 p⁺');};
renderers['slit-diffraction']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),color=spectrum(p.lambda),slitx=w*.34,screen=w*.73,cy=h*.49,sy=h*.56,ay=h*.56;title(c,w,'衍射光学平台 · 远场强度分布',`${p.lambda} nm`);plinth(c,w*.07,h*.79,w*.86,18);metal(c,w*.08,cy-14,w*.12,31,'#56734b',7);sphere(c,w*.2,cy,5,color);beam(c,w*.20,cy,slitx,cy,color,26,.10);metal(c,slitx-7,cy-ay/2,14,ay,'#4d6349',6);const N=p.mode==='single'?1:p.mode==='double'?2:p.N,sep=Math.min(18,ay*.74/Math.max(N,1)),ap=Math.min(7,sep*.28);for(let i=0;i<N;i++){const yy=cy+(i-(N-1)/2)*sep;c.fillStyle='#112619';c.fillRect(slitx-8,yy-ap/2,20,ap);line(c,slitx-8,yy,slitx+8,yy,color,1.8);path(c,[[slitx+7,yy-ap/2],[screen,cy-sy/2],[screen,cy+sy/2],[slitx+7,yy+ap/2]],null,0,rgba(color,.013));}metal(c,screen-5,cy-sy/2-9,42,sy+18,'#374d35',8);c.fillStyle='#08140c';c.fillRect(screen,cy-sy/2,30,sy);const pts=r.series[0].points;for(let j=0,rows=Math.ceil(sy);j<rows;j++){const idx=Math.min(pts.length-1,Math.round(j/Math.max(1,rows-1)*(pts.length-1))),intensity=clamp(pts[idx][1],0,1);c.fillStyle=rgba(color,Math.pow(intensity,.55)*.92);c.fillRect(screen+2,cy-sy/2+j,26,1.1);}glow(c,screen+15,cy,65,color,.12);const plot=r.series[0].points.map(([a,i])=>[i,a]);let maxA=Math.max(...pts.map(p=>Math.abs(p[0])));const contour=pts.map(([a,i])=>[screen+42+i*w*.08,cy+a/maxA*sy*.5]);path(c,contour,rgba(color,.75),1.3);label(c,'光源',w*.14,h*.87,10,'#91a774','center');label(c,N===1?'单缝':N===2?'双缝':`${N} 缝光栅`,slitx,h*.91,10,'#91a774','center');label(c,'远场屏',screen+16,h*.87,10,'#91a774','center');footer(c,w,h,'光路器件为示意；屏上强度由远场模型计算','I / I₀');};
renderers['infinite-well']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),x=w*.13,y=h*.68,pw=w*.74,ph=h*.39,depth=22;title(c,w,'无限深势阱 · 概率密度随时间演化',`n = ${p.n} / ${p.n+1}`);plinth(c,x-20,y+16,pw+40,17);metal(c,x-12,y-ph-34,12,ph+50,'#5e7e6f',depth);metal(c,x+pw,y-ph-34,12,ph+50,'#5e7e6f',depth);for(let i=1;i<=4;i++){const yy=y-ph*(i*i)/18;c.save();c.setLineDash([3,6]);line(c,x+5,yy,x+pw-5,yy,'#9dbe701c');c.restore();line(c,x+5,yy,x+35,yy,'#d2c07899');}const pts=r.series[0].points,max=4/p.width;const poly=pts.map(([q,v])=>[x+q/p.width*pw,y-v/max*ph]);const behind=poly.map(([a,b])=>[a+depth,b-depth*.5]);path(c,[[x,y],...poly,[x+pw,y]],null,0,grad(c,0,y-ph,0,y,[[0,'#c0dc8190'],[1,'#456f3615']]));path(c,[...poly,...behind.reverse()],null,0,'#b5d88719');path(c,poly,C.green,2.2);for(let i=0;i<pts.length;i+=8){const [q,v]=pts[i];const xx=x+q/p.width*pw,yy=y-v/max*ph;line(c,xx,y,xx,yy,'#b2d17a13');}glow(c,x+pw*.4,y-ph*.55,70,C.green,.1);label(c,'∞',x-6,y-ph-52,c.__sceneCompact?10:21,C.blue,'center');label(c,'∞',x+pw+6,y-ph-52,c.__sceneCompact?10:21,C.blue,'center');dimension(c,x,y+54,x+pw,`L = ${p.width} nm`);pill(c,'|ψ(x,t)|²',x+pw*.4,58,C.green);footer(c,w,h,'面积归一 · 透视厚度为展示效果',`Ē = ${fmt(r.metrics[0].value)} eV`);};
renderers['ideal-gas']=(c,w,h,p,t,m)=>{const x=w*.14,y=h*.19,bw=w*.72,bh=h*.55,depth=20;title(c,w,'理想气体 · 微观运动与宏观状态',`${p.T} K`);plinth(c,x-20,y+bh+15,bw+40,17);path(c,[[x,y],[x+depth,y-depth],[x+bw+depth,y-depth],[x+bw,y]],'#93b68a44',1,'#8bbd7b06');path(c,[[x+bw,y],[x+bw+depth,y-depth],[x+bw+depth,y+bh-depth],[x+bw,y+bh]],'#93b68a44',1,'#8bbd7b07');tube(c,x,y,bw,bh,C.blue);const speed=Math.sqrt((p.T/300)*(28/p.M))*22;for(let i=0;i<32;i++){const ax=(Math.sin(i*12.1)+1)*.5,ay=(Math.cos(i*8.7)+1)*.5,dx=Math.cos(i*2.4)*speed,dy=Math.sin(i*3.4)*speed,bounce=(v,L)=>{const q=((v%(L*2))+L*2)%(L*2);return q<L?q:2*L-q;};const xx=x+9+bounce(ax*(bw-18)+dx*t,bw-18),yy=y+9+bounce(ay*(bh-18)+dy*t,bh-18);const sign=(v,L)=>{const q=((v%(L*2))+L*2)%(L*2);return q<L?1:-1;};const vx=dx*sign(ax*(bw-18)+dx*t,bw-18),vy=dy*sign(ay*(bh-18)+dy*t,bh-18);line(c,xx-vx*.13,yy-vy*.13,xx,yy,i%4?'#a9d77d25':'#fdd00030',1.3);sphere(c,xx,yy,3+(i%4)*.5,i%4?C.green:C.gold);}label(c,`V = ${p.V} L`,x+bw/2,y+bh+53,12,'#b0c58c','center');footer(c,w,h,'粒子运动示意；定量结果来自理想气体方程',`p = ${fmt(m.compute(p,t).metrics[0].value)} kPa`);};
// All 48 models require an explicit scene renderer; no legacy visual fallback.
for(const model of window.PHYSICS_MODELS||[]){const original=model.draw;model._originalDraw=original;model.draw=function(c,w,h,p,t){const wasCompact=c.__sceneCompact,previousNotes=c.__sceneNotes;const notes={modelId:model.id,width:w,height:h,footer:[],legend:[]};c.__sceneCompact=w<420||h<300;c.__sceneNotes=notes;c.save();stage(c,w,h);try{if(renderers[model.id])renderers[model.id](c,w,h,p,t,model);else throw Error('未注册独立绘图器：'+model.id);return notes;}finally{c.restore();c.__sceneCompact=wasCompact;c.__sceneNotes=previousNotes;}};}
window.PhysicsScene={version:2,renderers,stage,sphere,metal,coil,plinth,beam,tube,chartInScene,chartAxes,wrapText,label,title,footer,arrow,pill,grad,path,line,glow,dimension,C,spectrum,fmt,clamp};
})();

;
/* Additional scene presentations. Calculation sources are registered model outputs. */
(()=>{
'use strict';
const S=window.PhysicsScene;if(!S)return;
const{C,label,title,footer,path,line,glow,sphere,metal,plinth,coil,beam,tube,chartInScene,arrow,pill,dimension,grad,fmt,clamp}=S,R=S.renderers,TAU=Math.PI*2;
const alpha=(hex,a)=>{if(!/^#[a-f0-9]{6}$/i.test(hex))return hex;return`rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;};
function waveform(c,x,y,w,amp,cycles,phase,color){const p=[];for(let i=0;i<=180;i++)p.push([x+w*i/180,y+amp*Math.sin(i/180*TAU*cycles-phase)]);c.save();c.shadowColor=color;c.shadowBlur=8;path(c,p,color,1.7);c.restore();}
function lerpPoints(points,x){if(x<=points[0][0])return points[0][1];for(let i=1;i<points.length;i++)if(points[i][0]>=x){const a=points[i-1],b=points[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}return points.at(-1)[1];}
function circuit(c,w,h,p,t,m){const r=m.compute(p,t),isRC=m.id==='rc-circuit',on=isRC?p.mode==='charge':p.mode==='on',lx=w*.16,rx=w*.84,top=h*.30,bot=h*.71,cy=(top+bot)/2,wire='#8bab70';title(c,w,isRC?'RC 电路 · 电荷的积累与释放':'RL 电路 · 自感与电流响应',`τ = ${fmt(r.metrics[0].value)} s`);const nodes=[[lx,top],[rx,top],[rx,bot],[lx,bot],[lx,top]];path(c,nodes,'#102717',5);path(c,nodes,wire,1.8);for(const [x,y]of nodes.slice(0,4))sphere(c,x,y,2.6,'#c5d7a0');if(on){c.fillStyle='#173021';c.fillRect(lx-18,cy-26,36,52);metal(c,lx-15,cy-21,30,42,'#718b54',4);label(c,'+',lx,cy-9,15,C.gold,'center');label(c,'−',lx,cy+11,15,C.white,'center');label(c,`${p.voltage} V`,lx-25,cy,10,'#a5bd84','right');}else{label(c,w<500?'断源闭合':'闭合放电回路',w<500?lx:lx-16,cy-34,9,'#91aa78',w<500?'center':'right');line(c,lx-50,bot+36,lx-30,bot+36,'#758b5a',2);line(c,lx-40,bot+29,lx-40,bot+43,'#758b5a',2);line(c,lx-30,bot+36,lx-12,bot+21,'#758b5a',1);label(c,'电源已断开',w<500?w*.28:lx,bot+48,11,'#7b945f','center');}const resistorX=(lx+rx)*.5;if(isRC){metal(c,resistorX-39,top-13,78,26,'#b5a173',4);for(let i=0;i<4;i++){c.fillStyle=['#71442c','#242c20','#c2a33e','#706957'][i];c.fillRect(resistorX-21+i*14,top-13,5,26);}label(c,`${p.resistance} kΩ`,resistorX,top-35,11,'#b0c198','center');c.fillStyle='#142c1d';c.fillRect(rx-9,cy-17,18,34);metal(c,rx-24,cy-14,48,7,'#94a5a1',3);metal(c,rx-24,cy+10,48,7,'#94a5a1',3);const f=clamp(r.metrics[1].value/p.voltage,0,1);glow(c,rx,cy,45,C.gold,.20*f);label(c,`${p.capacitance} μF`,rx-35,cy,11,'#93ae80','right');for(let i=0;i<7;i++){label(c,'+',rx-21+i*7,cy-24,9,alpha(C.gold,f));label(c,'−',rx-21+i*7,cy+28,9,alpha(C.blue,f));}}else{c.fillStyle='#173021';c.fillRect(resistorX-60,top-8,120,16);coil(c,resistorX-51,resistorX+51,top,18,9);label(c,`${p.inductance} H`,resistorX,top-37,11,'#afc493','center');metal(c,resistorX-35,bot-11,70,22,'#b5a173',4);for(let i=0;i<3;i++){c.fillStyle=['#6a442e','#597a3b','#bda33d'][i];c.fillRect(resistorX-17+i*15,bot-11,5,22);}label(c,`${p.resistance} Ω`,resistorX,bot+33,10,'#95aa7c','center');}const current=isRC?r.metrics[2].value:r.metrics[1].value,initial=isRC?p.voltage/p.resistance:p.voltage/p.resistance,f=Math.min(1,Math.abs(current)/Math.max(.001,initial));if(f>.004){const perimeter=2*(rx-lx+bot-top);for(let j=0;j<16;j++){let u=((j/16+t*.14)%1)*perimeter;if(isRC&&!on)u=perimeter-u;let x,y;if(u<rx-lx){x=lx+u;y=top;}else if((u-=rx-lx)<bot-top){x=rx;y=top+u;}else if((u-=bot-top)<rx-lx){x=rx-u;y=bot;}else{x=lx;y=bot-(u-(rx-lx));}sphere(c,x,y,1.6+f*.9,C.gold);}}const val=r.metrics[1],readout=`${isRC?'Uc':'I'} = ${fmt(val.value)} ${val.unit}`;c.save();c.font='11px Segoe UI,Microsoft YaHei,sans-serif';const readoutWidth=c.measureText(readout).width+20;c.restore();pill(c,readout,(w-readoutWidth)/2,cy+(bot-top)*.25,C.gold);footer(c,w,h,on?'电源接入 · 电流建立':'电源断开 · 储能释放','亮点表示约定电流方向');}
R['rc-circuit']=circuit;R['rl-circuit']=circuit;
R['wave-interference']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),Y=Math.max(p.L*.7,p.d*.8),scale=Math.min((w-135)/(p.L*1.5),(h-115)/(2*Y)),ox=w*.24,cy=h*.52,sx=ox+p.L*scale,x0=Math.max(20,ox-p.L*.3*scale),x1=Math.min(w-48,sx+15),y0=cy-Y*scale,y1=cy+Y*scale;title(c,w,'双源相干波 · 场分布与干涉',`λ = ${p.lambda} m`);const step=Math.max(4,(x1-x0)/95),k=TAU/p.lambda;for(let yy=y0;yy<y1;yy+=step)for(let xx=x0;xx<x1;xx+=step){const x=(xx-ox)/scale,y=(cy-yy)/scale,r1=Math.hypot(x,y-p.d/2),r2=Math.hypot(x,y+p.d/2),v=(Math.cos(k*r1-TAU*t)+Math.cos(k*r2-TAU*t+p.phi))/2;c.fillStyle=v>=0?alpha('#9bc96d',Math.abs(v)*.25):alpha('#e7c33e',Math.abs(v)*.14);c.fillRect(xx,yy,step+.4,step+.4);}for(let source=0;source<2;source++){const yy=cy+(source?1:-1)*p.d/2*scale;c.save();c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip();const phase=source?p.phi:0;for(let j=0;j<26;j++){const radius=((j+((t-phase/TAU)%1+1)%1)*p.lambda)*scale;if(radius<1)continue;c.beginPath();c.arc(ox,yy,radius,0,TAU);c.strokeStyle=alpha(source?C.blue:C.green,.17);c.lineWidth=.7;c.stroke();}c.restore();sphere(c,ox,yy,7,source?C.blue:C.green);label(c,source?'S₂':'S₁',ox-16,yy,11,source?C.blue:C.green,'right');}metal(c,sx+7,y0-6,27,y1-y0+12,'#4f6945',4);const pts=r.series[0].points;for(let j=0;j<160;j++){const y=-Y+2*Y*j/159,rr1=Math.hypot(p.L,y-p.d/2),rr2=Math.hypot(p.L,y+p.d/2),I=2+2*Math.cos(k*(rr2-rr1)+p.phi);c.fillStyle=alpha(C.green,.03+.9*I/4);c.fillRect(sx+11,cy-y*scale,18,(y1-y0)/159+1);}footer(c,w,h,'绿色/金色表示瞬时正负相位；右侧为平均强度','坐标等比例');};
R['thin-film']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),color=S.spectrum(p.lambda);title(c,w,p.mode==='rings'?'牛顿环 · 等厚干涉':'薄膜反射 · 光程与相位',`${p.lambda} nm`);if(p.mode==='rings'){const cx=w*.5,cy=h*.49,rr=Math.min(w*.30,h*.32),pts=r.series[0].points,maxx=pts.at(-1)[0],maxR=Math.max(.001,...pts.map(a=>a[1]));sphere(c,cx,cy,rr+12,'#4a5e41');for(let i=Math.ceil(rr);i>=0;i--){const v=lerpPoints(pts,i/rr*maxx);c.beginPath();c.arc(cx,cy,i,0,TAU);c.fillStyle='#091c11';c.fill();c.fillStyle=alpha(color,.04+.9*v/maxR);c.fill();}c.save();c.beginPath();c.arc(cx,cy,rr,0,TAU);c.clip();c.fillStyle=grad(c,cx-rr,cy-rr,cx+rr,cy+rr,[[0,'#ffffff22'],[.4,'#ffffff00'],[1,'#ffffff00']]);c.fillRect(cx-rr,cy-rr,rr*2,rr*2);c.restore();label(c,'反射光强分布',cx,cy+rr+35,11,'#9cb87a','center');}else{const x=w*.23,y=h*.48,bw=w*.54,dh=clamp(p.thickness/8,12,65);plinth(c,x-20,y+dh+51,bw+40,17);metal(c,x,y+dh,bw,42,'#637b73',15);metal(c,x,y,bw,dh,'#5e8b78',15);label(c,`n₀ = ${p.n0}`,x-20,y-47,11,C.muted);label(c,`n = ${p.n}`,x+20,y+dh*.5,12,C.white);label(c,`nₛ = ${p.ns}`,x+20,y+dh+23,11,C.blue);beam(c,x+bw*.36,60,x+bw*.36,y,color,7,.2);arrow(c,x+bw*.36,83,x+bw*.36,y-12,color,1.5);const a01=Math.abs((p.n0-p.n)/(p.n0+p.n)),a12=Math.abs((p.n-p.ns)/(p.n+p.ns));if(a01>1e-10){beam(c,x+bw*.57,y,x+bw*.57,60,color,7,a01*.6);arrow(c,x+bw*.57,y-12,x+bw*.57,83,color,1.5);}if(a12>1e-10)beam(c,x+bw*.78,y+dh,x+bw*.78,60,color,4,a12*.6);dimension(c,x,y+dh+88,x+bw,`d = ${p.thickness} nm`);}footer(c,w,h,`中心反射率 ${fmt(r.metrics[0].value)} %`,'亮度相对显示；器件厚度示意');};
R['thin-lens']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),f=p.type==='diverging'?-p.f:p.f,v=r.metrics[0].value,M=r.metrics[1].value,infinite=r.metrics[3].value===1,cx=w*.5,cy=h*.54;title(c,w,'透镜成像 · 主光线追迹',f>0?'会聚透镜':'发散透镜');let scale=Math.min((w*.40)/Math.max(p.u,Math.min(Math.abs(v),p.u*2),Math.abs(f)),(h*.25)/Math.max(p.height,Math.min(Math.abs(M*p.height),p.height*2)));const objx=cx-p.u*scale,objy=cy-p.height*scale,imgx=cx+v*scale,imgy=cy-M*p.height*scale,L=h*.27;line(c,30,cy,w-30,cy,'#78956255');plinth(c,cx-45,cy+L+18,90,12);metal(c,cx-4,cy+L,8,17,'#738a68',3);c.save();c.beginPath();c.moveTo(cx,cy-L);if(f>0){c.bezierCurveTo(cx-32,cy-L*.4,cx-32,cy+L*.4,cx,cy+L);c.bezierCurveTo(cx+32,cy+L*.4,cx+32,cy-L*.4,cx,cy-L);}else{c.lineTo(cx-24,cy-L);c.quadraticCurveTo(cx-3,cy,cx-24,cy+L);c.lineTo(cx+24,cy+L);c.quadraticCurveTo(cx+3,cy,cx+24,cy-L);c.closePath();}c.fillStyle=grad(c,cx-30,cy,cx+30,cy,[[0,'#c5ece34d'],[.45,'#70b3b314'],[.7,'#c5ece322'],[1,'#c5ece366']]);c.fill();c.strokeStyle='#a5d0ba88';c.lineWidth=1.4;c.stroke();c.restore();arrow(c,objx,cy,objx,objy,C.green,3);sphere(c,objx,objy,4,C.green);label(c,'物',objx,cy+20,11,C.green,'center');for(const sign of[-1,1]){sphere(c,cx+sign*Math.abs(f)*scale,cy,2,C.gold);label(c,'F',cx+sign*Math.abs(f)*scale,cy+17,10,C.gold,'center');}beam(c,objx,objy,cx,objy,C.gold,3,.1);const rayEndX=w-30,rayEndY=objy+(rayEndX-cx)*(cy-objy)/(f*scale);beam(c,cx,objy,rayEndX,rayEndY,C.gold,3,.1);const centralY=cy+(rayEndX-cx)*(cy-objy)/(cx-objx);beam(c,objx,objy,rayEndX,centralY,C.rose,3,.09);if(!infinite&&Math.abs(imgx-cx)<w*.46&&Math.abs(imgy-cy)<h*.35){arrow(c,imgx,cy,imgx,imgy,C.blue,2);label(c,v>0?'实像':'虚像',imgx,imgy+(M<0?18:-18),11,C.blue,'center');if(v<0){c.setLineDash([4,5]);line(c,cx,objy,imgx,imgy,alpha(C.gold,.5));line(c,cx,cy,imgx,imgy,alpha(C.rose,.5));c.setLineDash([]);}}else pill(c,infinite?'像在无穷远':'像超出当前视野',w*.58,63,C.blue);footer(c,w,h,'近轴光线模型 · 光线计算与玻璃造型分开',infinite?'u = f':`v = ${fmt(v)} cm`);};
R['polarization']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),xs=p.mode==='triple'?[w*.2,w*.5,w*.8]:[w*.23,w*.76],angles=p.mode==='triple'?[0,p.alpha,p.beta]:[0,p.alpha],cy=h*.48,ry=h*.23;title(c,w,'偏振光学 · 透振轴与光强',`I / I₀ = ${fmt(r.metrics[1].value/100)}`);plinth(c,w*.09,h*.79,w*.82,18);for(let i=0;i<xs.length-1;i++){const transmit=i===0?(p.mode==='triple'?.5:1):.5*Math.cos(p.alpha*Math.PI/180)**2;beam(c,xs[i],cy,xs[i+1],cy,C.gold,22,transmit*.18);}for(let i=0;i<xs.length;i++){const x=xs[i];metal(c,x-3,cy+ry,6,h*.79-cy-ry,'#6f8764',3);c.beginPath();c.ellipse(x,cy,25,ry,0,0,TAU);c.fillStyle=grad(c,x-25,0,x+25,0,[[0,'#b1d1a447'],[.5,'#6e9f7422'],[1,'#bfd9a966']]);c.fill();c.strokeStyle='#a3c293';c.lineWidth=2;c.stroke();c.save();c.beginPath();c.ellipse(x,cy,24,ry,0,0,TAU);c.clip();const a=angles[i]*Math.PI/180;for(let j=-8;j<=8;j++){const offset=j*10;line(c,x+(offset*Math.cos(a)-Math.sin(a)*ry)*20/(ry*.78),cy+offset*Math.sin(a)+Math.cos(a)*ry,x+(offset*Math.cos(a)+Math.sin(a)*ry)*20/(ry*.78),cy+offset*Math.sin(a)-Math.cos(a)*ry,'#bad7a928',.8);}line(c,x-Math.sin(a)*20,cy+Math.cos(a)*ry*.78,x+Math.sin(a)*20,cy-Math.cos(a)*ry*.78,C.green,2);c.restore();label(c,angles[i]+'°',x,h*.87,12,C.green,'center');}beam(c,xs.at(-1),cy,w*.95,cy,C.gold,18,r.metrics[1].value/100*.35);footer(c,w,h,'透振轴为平面上的投影示意',`I = ${fmt(r.metrics[0].value)} W/m²`);};
R['maxwell-speeds']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),x=w*.12,y=h*.22,bw=w*.76,bh=h*.49;title(c,w,'分子速率 · 统计分布',`${p.M} g/mol`);const g=chartInScene(c,x,y,bw,bh,r.series.map((s,i)=>({...s,color:i?C.gold:C.green})));for(let i=0;i<3;i++){const speed=r.metrics[i].value;line(c,g.px(speed),y+bh,g.px(speed),y+bh+10,[C.blue,C.rose,C.gold][i]);label(c,['vₚ','v̄','vᵣₘₛ'][i],g.px(speed),y+bh+24,w<450?9:11,[C.blue,C.rose,C.gold][i],'center');}pill(c,`${p.T} K`,x+10,63,C.green);pill(c,`${p.compare} K`,x+95,63,C.gold);footer(c,w,h,'面积 = 1 · 曲线为概率密度',`阈值以上 ${fmt(r.metrics[3].value)} %`);};
R['thermodynamic-paths']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),u=clamp(t,0,1),V2=p.mode==='isochoric'?p.V1:p.V2,V=p.V1*(V2/p.V1)**u,ratio=V/Math.max(p.V1,V2),bx=w*.28,bw=w*.42,bottom=h*.78,top=bottom-h*.52*ratio,H=bottom-top;title(c,w,'热力学过程 · 活塞状态路径',`进度 ${(u*100).toFixed(0)} %`);plinth(c,bx-20,bottom+17,bw+40,18);tube(c,bx,60,bw,bottom-60,C.blue);c.fillStyle=grad(c,bx,top,bx,bottom,[[0,'#b9cc5f12'],[1,'#76a95038']]);c.fillRect(bx+3,top+6,bw-6,Math.max(0,H-8));metal(c,bx-7,top,bw+14,14,'#c1c3a0',7);metal(c,bx+bw*.5-7,top-47,14,47,'#9daa8c',4);for(let i=0;i<20;i++){const xx=bx+12+(bw-24)*((Math.sin(i*9.2)+1)/2),yy=top+Math.min(12,H*.25)+Math.max(0,H-Math.min(24,H*.5))*((Math.cos(i*7.3+t*2)+1)/2);sphere(c,xx,yy,2.7,C.green);}label(c,`${fmt(V)} L`,bx+bw*.5,bottom-22,16,C.white,'center');const names=['末态 W','末态 Q','末态 ΔU'];for(let i=0;i<3;i++){const yy=h*.24+i*h*.15;label(c,names[i],w*.80,yy,11,[C.gold,C.rose,C.blue][i]);label(c,fmt(r.metrics[i].value)+' J',w*.80,yy+21,13,C.white);}footer(c,w,h,'准静态状态演示 · 非发动机运动学','ΔU = Q − W');};
R['carnot-cycle']=(c,w,h,p,t,m)=>{const r=m.compute(p,t);title(c,w,'卡诺循环 · 可逆热机',`η = ${fmt(r.metrics[0].value)} %`);const x=60,y=h*.25,bw=w*.47-20,bh=h*.46;const g=chartInScene(c,x,y,bw,bh,r.series.map((s,i)=>({...s,color:[C.gold,C.green,C.blue,C.rose][i%4]})),{fill:false});S.chartAxes(c,g,x,y,bw,bh,'V / L','p / kPa');const total=r.series.reduce((n,s)=>n+s.points.length,0),idx=Math.floor(((t%1)+1)%1*total);let acc=0;for(const s of r.series){if(idx<acc+s.points.length){const q=s.points[idx-acc];sphere(c,g.px(q[0]),g.py(q[1]),5,C.white);break;}acc+=s.points.length;}const cx=w*.79,ry=h*.35;metal(c,cx-48,ry-40,96,29,'#ae9350',5);label(c,`${p.Th} K`,cx,ry-24,11,'#1e321b','center');metal(c,cx-48,ry+110,96,29,'#648b8b',5);label(c,`${p.Tc} K`,cx,ry+126,11,'#152b21','center');sphere(c,cx,ry+48,26,'#799e65');label(c,'Qₕ',cx+20,ry+2,10,C.gold);arrow(c,cx,ry-8,cx,ry+18,C.gold);arrow(c,cx,ry+77,cx,ry+104,C.blue);arrow(c,cx+29,ry+48,Math.min(w-15,cx+63),ry+48,C.green);label(c,'W',Math.min(w-20,cx+62),ry+30,10,C.green,'center');footer(c,w,h,'状态点沿循环演示；不表示真实发动机速度',`W = ${fmt(r.metrics[1].value)} J / cycle`);};
R['blackbody-spectrum']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),cx=w*.25,cy=h*.46,rr=Math.min(h*.20,w*.13);title(c,w,'热辐射 · 普朗克分布',`${p.temperature} K`);glow(c,cx,cy,rr*2,'#e5ac4b',.15);sphere(c,cx,cy,rr,'#b09245');c.beginPath();c.ellipse(cx,cy,rr*.34,rr*.65,0,0,TAU);c.fillStyle='#08160e';c.fill();glow(c,cx,cy,rr*.6,'#fdd000',.35);for(let i=0;i<5;i++)waveform(c,cx+rr*.25,cy+(i-2)*17,w*.31,2.5,4+i,t*2,'#d5bc61');const x=w*.55,y=h*.21,bw=w*.35,bh=h*.45;chartInScene(c,x,y,bw,bh,r.series.map((s,i)=>({...s,color:i?C.blue:C.gold})));label(c,`λmax = ${fmt(r.metrics[0].value)} nm`,w*.70,h*.73,13,C.gold,'center');label(c,`ε = ${p.emissivity} · 探测 λ = ${p.probe} nm`,w*.70,h*.80,11,C.blue,'center');label(c,`Bλ = ${fmt(r.metrics[2].value)} MW/(m²·sr·μm)`,w*.70,h*.86,10,C.muted,'center');footer(c,w,h,'腔体与光线示意 · 谱线由普朗克公式计算','波长越短，光子能量越高');};
R['photoelectric-effect']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),color=S.spectrum(p.wavelength),x=w*.48,cy=h*.50,K=r.metrics[0].value;title(c,w,'光电效应 · 入射光与逸出电子',`${p.wavelength} nm`);plinth(c,w*.12,h*.79,w*.76,18);metal(c,x-10,cy-h*.22,20,h*.44,'#879a85',13);if(p.intensity>0){waveform(c,w*.09,cy,w*.36,9,6,t*3,color);beam(c,w*.09,cy,x-10,cy,color,8,.07);glow(c,x,cy,32,color,.22);}label(c,'金属表面',x,h*.88,10,C.muted,'center');if(K>0&&p.intensity>0){const count=Math.max(1,Math.round(3+Math.min(12,p.intensity*3)));for(let i=0;i<count;i++){const u=((t*.35+i/count)%1+1)%1;const xx=x+20+u*w*.34,yy=cy+((i-(count-1)/2)/Math.max(1,count-1))*h*.28+Math.sin(i*4)*u*h*.035;line(c,xx-8,yy,xx,yy,C.green,1);sphere(c,xx,yy,3.3,C.green);}label(c,'光电子',w*.8,h*.24,12,C.green,'center');}else pill(c,p.intensity===0?'光源关闭 · 无光电子':'低于截止频率 · 无光电子',w*.55,h*.34,C.rose);footer(c,w,h,`光强 ${p.intensity} mW/cm² · 粒子流为示意`,`Kmax = ${fmt(K)} eV`);};
R['matter-wave-uncertainty']=(c,w,h,p,t,m)=>{const r=m.compute(p,t);title(c,w,'高斯波包 · 概率分布的展宽',`σx = ${fmt(r.metrics[1].value)} nm`);const x=w*.12,y=h*.23,bw=w*.76,bh=h*.47;const g=chartInScene(c,x,y,bw,bh,r.series.map((s,i)=>({...s,color:i?C.blue:C.green})));for(let i=0;i<r.series[0].points.length;i+=7){const[a,b]=r.series[0].points[i];line(c,g.px(a),g.py(0),g.px(a),g.py(b),'#b1d68117');}pill(c,'|ψ|²',w*.46,65,C.green);footer(c,w,h,'随质心参考系 · 横轴随展宽自动调整',`σxσp / ℏ = ${fmt(r.metrics[3].value)}`);};
R['quantum-tunneling']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),left=w*.43,right=w*.63,base=h*.69,hh=h*.39,energyScale=hh/Math.max(p.height,p.energy)*.9,barrierH=p.height*energyScale,energyY=base-p.energy*energyScale;title(c,w,'量子隧穿 · 概率流透射',`T = ${fmt(r.metrics[0].value)}`);plinth(c,w*.1,base+15,w*.8,16);metal(c,left,base-barrierH,right-left,barrierH,'#607b69',15);c.save();c.setLineDash([4,5]);line(c,w*.08,energyY,w*.93,energyY,'#ddc68477',1);c.restore();label(c,'E',w*.08,energyY-15,11,C.gold);label(c,'U₀',left+14,base-barrierH-14,12,C.white);waveform(c,w*.08,base-25,left-w*.08,10,6,t*3,C.green);waveform(c,right,base-25,w*.91-right,10*Math.sqrt(r.metrics[0].value),5,t*3,C.blue);const pts=[];for(let i=0;i<=70;i++){const u=i/70;pts.push([left+u*(right-left),base-25-(p.energy<p.height?10*Math.exp(-Math.min(20,r.metrics[2].value)*u):8*Math.cos(u*TAU*2-t*3))]);}path(c,pts,C.gold,1.6);dimension(c,left,base+49,right,`${p.width} nm`);footer(c,w,h,'振幅包络示意；透射率使用精确公式','R + T = 1');};
R['oscillator-energy']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),omega=Math.sqrt(p.k/p.m),a=omega*t,cx=w*.39,cy=h*.49,rx=w*.25,ry=h*.23;title(c,w,'振动能量 · 相空间轨迹',`E = ${fmt(r.metrics[0].value)} J`);for(let i=1;i<=4;i++){c.beginPath();c.ellipse(cx,cy,rx*i/4,ry*i/4,0,0,TAU);c.strokeStyle='#a2c17a17';c.lineWidth=1;c.stroke();}line(c,cx-rx-20,cy,cx+rx+20,cy,'#7b9a5a44');line(c,cx,cy-ry-20,cx,cy+ry+20,'#7b9a5a44');c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,TAU);c.fillStyle=grad(c,0,cy-ry,0,cy+ry,[[0,'#a6c47c09'],[1,'#a6c47c00']]);c.fill();c.strokeStyle=C.green;c.lineWidth=1.7;c.stroke();const x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);sphere(c,x,y,8,C.gold);c.setLineDash([3,4]);line(c,x,y,x,cy,'#e7c95f55');line(c,x,y,cx,y,'#e7c95f55');c.setLineDash([]);label(c,'x',cx+rx+20,cy+15,12,C.green);label(c,'v',cx+14,cy-ry-22,12,C.blue);label(c,`±${p.A} m`,cx,h*.83,10,C.muted,'center');const bx=w*.77,bh=h*.42,by=h*.72,E=r.metrics[0].value;for(let i=0;i<2;i++){const v=r.metrics[i+1].value/E,col=i?C.green:C.gold;metal(c,bx+i*36,by-bh,22,bh,'#2c4830',4);c.fillStyle=grad(c,0,by-bh,0,by,[[0,col],[1,alpha(col,.35)]]);c.fillRect(bx+i*36+2,by-bh*v,18,bh*v);label(c,i?'U':'K',bx+i*36+11,by+23,12,col,'center');}footer(c,w,h,'相图坐标标尺：x=±A，v=±Aω','左右端势能最大 · 上下端动能最大');};
})();

;
/* Complete independently designed scene collection — SEU Physics Laboratory v3.
 * Quantitative presentation states are provided by presentation-*.js.
 */
(()=>{
'use strict';
const S=window.PhysicsScene,R=S.renderers,D=window.PhysicsViewData;
const{C,label,title,footer,path,line,glow,sphere,metal,plinth,coil,beam,tube,chartInScene,arrow,pill,dimension,grad,fmt,clamp}=S;
const TAU=2*Math.PI;
const rgba=(hex,a)=>`rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;
function state(m,p,t){if(!D[m.id])throw Error('Missing presentation state: '+m.id);return D[m.id](p,t,m);}
function round(c,x,y,w,h,r=6){c.beginPath();c.roundRect(x,y,Math.max(.01,w),Math.max(.01,h),Math.max(0,Math.min(r,w/2,h/2)));}
function screw(c,x,y,r=2){c.save();sphere(c,x,y,r,'#8c9f7c');line(c,x-r*.5,y,x+r*.5,y,'#1b2c1b',.7);c.restore();}
function panel(c,x,y,w,h){round(c,x,y,w,h,8);c.fillStyle=grad(c,x,y,x+w,y+h,[[0,'#e4ebd6cc'],[1,'#f9fbf3dd']]);c.fill();c.strokeStyle='#9eaf8155';c.lineWidth=.7;c.stroke();line(c,x+9,y+1,x+w-9,y+1,'#bfd7a51a');}
function capsule(c,s,x,y,color=C.green){c.save();c.font='11px Segoe UI,Microsoft YaHei,sans-serif';const text=window.PhysicsLocale?.t(s)??s,rows=S.wrapText(c,text,(c.__sceneNotes?.width||10000)-40),w=Math.max(...rows.map(s=>c.measureText(s).width))+16,h=Math.max(24,rows.length*16+8);if(c.__sceneNotes)x=clamp(x,w/2+12,c.__sceneNotes.width-w/2-12);round(c,x-w/2,y-h/2,w,h,5);c.fillStyle='#fffef6ee';c.fill();c.strokeStyle=rgba(color,.25);c.lineWidth=.7;c.stroke();rows.forEach((s,i)=>label(c,s,x,y-(rows.length-1)*8+i*16,11,color,'center'));c.restore();}
function callout(c,s,x,y,X,Y,color=C.muted){const elbow=(x+X)/2;path(c,[[x,y],[elbow,Y],[X,Y]],rgba(color,.55),.8);sphere(c,x,y,1.6,color);label(c,s,X+(X>x?6:-6),Y,10,color,X>x?'left':'right');}
function ring(c,x,y,rx,ry,color=C.green,width=1,angle=0){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function ruler(c,x,y,w,div=20){line(c,x,y,x+w,y,'#a4b88166');for(let i=0;i<=div;i++)line(c,x+i*w/div,y,x+i*w/div,y+(i%5?3:7),i%5?'#819c5a55':'#acbf8688');}
function meter(c,x,y,w,name,value,unit,color=C.gold){panel(c,x,y,w,55);label(c,name,x+11,y+13,9,C.muted);label(c,value,x+11,y+35,17,color);label(c,unit,x+w-9,y+36,9,'#9fb588','right');}
function polygon(c,p,fill,stroke='#8dab6677'){path(c,p,stroke,.9,fill);}
function glowLine(c,pts,color=C.green,width=1.4){c.save();c.shadowColor=color;c.shadowBlur=5;path(c,pts,color,width);c.restore();}
function stand(c,x,y,topY,width=70){plinth(c,x-width/2,y,width,9);metal(c,x-3,topY,6,Math.max(2,y-topY),'#708563',3);}
function legend(c,w,h,items){if(c.__sceneNotes){c.__sceneNotes.legend=items;return;}let x=25;for(const [text,color]of items){line(c,x,h-65,x+12,h-65,color,2);label(c,text,x+18,h-65,11,color);x+=c.measureText(text).width+43;}}
function boundScale(w,h,length,theta,radius=0){return Math.min((w-115)/(length*Math.cos(theta)+2*radius),(h*.48)/(length*Math.sin(theta)+2*radius));}
function ramp(c,w,h,length,theta,radius=0){const scale=boundScale(w,h,length,theta,radius),x1=(w-length*Math.cos(theta)*scale)/2,y2=h*.72,y1=y2-length*Math.sin(theta)*scale,x2=x1+length*Math.cos(theta)*scale,dep=12;polygon(c,[[x1,y1],[x1+dep,y1-dep*.6],[x2+dep,y2-dep*.6],[x2,y2]],'#7e92734d');polygon(c,[[x1,y1],[x2,y2],[x1,y2]],grad(c,x1,y1,x2,y2,[[0,'#71866b'],[.5,'#3a5540'],[1,'#243d2b']]));path(c,[[x1,y1],[x2,y2]],'#c4d2ac',2);for(let i=1;i<=12;i++){const u=i/13;line(c,x1+(x2-x1)*u,y1+(y2-y1)*u,x1+(x2-x1)*u-3*Math.sin(theta),y1+(y2-y1)*u+3*Math.cos(theta),'#c3d3ad44');}plinth(c,x1-20,y2+10,Math.max(60,x2-x1+40),12);return {scale,x1,y1,x2,y2};}

R['river-crossing']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,'渡河实验 · 相对速度的矢量合成',`河宽 ${p.width} m`);
 const xmin=Math.min(0,q.drift),xmax=Math.max(0,q.drift),scale=Math.min((w-135)/Math.max(p.width*.85,xmax-xmin),(h*.52)/p.width),ox=w*.5-(xmin+xmax)*scale*.5,top=h*.23,bottom=top+p.width*scale,bx=45,bw=w-90;
 polygon(c,[[bx,top],[bx+12,top-8],[bx+bw+12,top-8],[bx+bw,top]],'#74927c33');tube(c,bx,top,bw,bottom-top,C.blue);c.fillStyle=grad(c,0,top,0,bottom,[[0,'#487f7e29'],[.4,'#27636844'],[1,'#254d4920']]);c.fillRect(bx+2,top+2,bw-4,bottom-top-4);
 for(let row=0;row<9;row++){const yy=top+12+(bottom-top-24)*row/8;for(let j=0;j<7;j++){const xx=bx+8+((j/7+(p.current?t*.025*p.current:0))%1)*(bw-20);line(c,xx,yy,xx+14,yy,'#a9d5cd20');}}
 metal(c,bx-4,top-10,bw+8,10,'#71836b',5);metal(c,bx-4,bottom,bw+8,12,'#657c60',5);ruler(c,bx+6,bottom+14,bw-12);
 c.save();c.setLineDash([4,5]);line(c,ox,bottom,ox+q.drift*scale,top,'#b7cf8a66');c.restore();const x=ox+q.x*scale,y=bottom-q.y*scale;const trail=[];for(let i=0;i<20;i++){const u=Math.max(0,q.time-i*.12);trail.push([ox+q.vx*u*scale,bottom-q.vy*u*scale]);}path(c,trail,'#a3d0c744',3);
 c.save();c.translate(x,y);c.rotate(q.headingRad);c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(11,-8,11,10,7,17);c.lineTo(-7,17);c.bezierCurveTo(-11,10,-11,-8,0,-17);c.closePath();c.fillStyle=grad(c,-9,0,9,0,[[0,'#4c7459'],[.4,'#d7dec5'],[1,'#6b9272']]);c.fill();c.strokeStyle='#dae7c9';c.lineWidth=.8;c.stroke();metal(c,-4,-2,8,12,'#8a9f70',1);c.restore();
 if(!q.finished&&q.time<q.endTime){arrow(c,x,y,x+q.vx*6,y-q.vy*6,C.gold,1.4);}label(c,`${fmt(Math.abs(q.drift)<1e-10?0:q.drift)} m`,ox+q.drift*scale,Math.max(64,top-27),11,C.gold,'center');footer(c,w,h,'船首指向与对岸航迹分开显示',`t = ${fmt(q.time)} / ${fmt(q.endTime)} s`);
};
R['incline-friction']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,'斜面实验 · 重力、支持力与摩擦',`θ = ${p.angle}°`);const g=ramp(c,w,h,p.length,q.angle),sx=g.x1+q.s*Math.cos(q.angle)*g.scale,sy=g.y1+q.s*Math.sin(q.angle)*g.scale,bs=Math.min(37,h*.12),x=sx+Math.sin(q.angle)*bs*.5,y=sy-Math.cos(q.angle)*bs*.5;
 c.save();c.translate(sx,sy);c.rotate(q.angle);metal(c,-bs/2,-bs,bs,bs,'#b2c38c',5);screw(c,-bs/2+5,-bs+5,1.7);screw(c,bs/2-5,-5,1.7);label(c,`${p.m} kg`,0,-bs/2,9,'#1a331a','center');c.restore();
 const fscale=Math.min(45/(p.m*9.81),1.9);arrow(c,x,y,x,y+p.m*9.81*fscale,C.gold,1.4);arrow(c,x,y,x+Math.sin(q.angle)*q.normal*fscale,y-Math.cos(q.angle)*q.normal*fscale,C.blue,1.4);if(q.friction>0)arrow(c,x,y,x-Math.cos(q.angle)*q.friction*fscale,y-Math.sin(q.angle)*q.friction*fscale,C.rose,1.4);
 pill(c,q.finished?'已到达坡底':q.moving?'克服静摩擦 · 向下滑动':'静摩擦平衡',w*.10,58,q.moving?C.green:C.gold);if(w>520)meter(c,w*.70,83,w*.23,'沿坡加速度',fmt(q.a),'m/s²');legend(c,w,h,[['重力 mg',C.gold],['支持力 N',C.blue],['摩擦 f',C.rose]]);footer(c,w,h,'坡角与位移采用几何比例',`s = ${fmt(q.s)} m`);
};
R['rolling-race']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,'刚体纯滚动 · 平动与转动',`I = ${p.beta} mR²`);const g=ramp(c,w,h,p.length,q.angle,p.radius),rad=p.radius*g.scale,sx=g.x1+q.s*Math.cos(q.angle)*g.scale,sy=g.y1+q.s*Math.sin(q.angle)*g.scale,x=sx+Math.sin(q.angle)*rad,y=sy-Math.cos(q.angle)*rad;
 const side=8;ring(c,x+side,y-side*.6,rad,rad,'#77956c',1.5);c.beginPath();c.arc(x,y,rad,0,TAU);c.fillStyle=grad(c,x-rad,y-rad,x+rad,y+rad,[[0,'#e0e6c7'],[.25,'#a9bd83'],[.65,'#5d8055'],[1,'#304f39']]);c.fill();c.strokeStyle='#d2ddb7';c.lineWidth=1.5;c.stroke();ring(c,x,y,rad*.75,rad*.75,'#203a2e66',1.3);
 for(let i=0;i<6;i++){const a=q.rotation+i*TAU/6;line(c,x+Math.cos(a)*rad*.13,y+Math.sin(a)*rad*.13,x+Math.cos(a)*rad*.72,y+Math.sin(a)*rad*.72,'#dbe7c088',1.4);}sphere(c,x,y,Math.max(2,rad*.12),'#c6d4b4');const a=q.rotation-Math.PI/2;sphere(c,x+Math.cos(a)*rad*.86,y+Math.sin(a)*rad*.86,2.3,C.gold);if(q.v>0&&!q.finished)arrow(c,x,y-rad-12,x+Math.cos(q.angle)*40,y-rad-12+Math.sin(q.angle)*40,C.blue,1.2);
 const barx=w*.16,bary=h-68,bw=w*.68;panel(c,barx,bary,bw,12);c.fillStyle=C.green;c.fillRect(barx+1,bary+1,(bw-2)*q.translationFraction,10);c.fillStyle='#bfa65f';c.fillRect(barx+1+(bw-2)*q.translationFraction,bary+1,(bw-2)*q.rotationFraction,10);legend(c,w,h,[[`平动能占比 ${fmt(q.translationFraction*100)} %`,C.green],[`转动能占比 ${fmt(q.rotationFraction*100)} %`,C.gold]]);footer(c,w,h,'轮缘接触点无滑移 · s = Rθ',`v = ${fmt(q.v)} m/s`);
};
R['venturi-flow']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,'文丘里管 · 连续性与伯努利方程',`Q = ${p.flow} L/s`);const x=w*.09,ww=w*.82,cy=h*.52,scale=Math.min(h*.035,13),outline=[];
 for(let i=0;i<=100;i++){const u=i/100;outline.push([x+u*ww,cy-q.radiusAt(u)*scale]);}for(let i=100;i>=0;i--){const u=i/100;outline.push([x+u*ww,cy+q.radiusAt(u)*scale]);}polygon(c,outline,grad(c,0,cy-p.r1*scale,0,cy+p.r1*scale,[[0,'#bedcd528'],[.2,'#72a59a0b'],[.5,'#547e8244'],[.8,'#90bca21b'],[1,'#bbd6b13b']]),'#a7c7b57a');
 for(const u of [.02,.98]){const xx=x+u*ww,ry=q.radiusAt(u)*scale;metal(c,xx-4,cy-ry-7,8,2*ry+14,'#718d79',5);screw(c,xx,cy-ry-2,2);screw(c,xx,cy+ry+2,2);}for(const u of [.16,.83]){const xx=x+u*ww;stand(c,xx,cy+p.r1*scale+39,cy+q.radiusAt(u)*scale,44);const yy=cy-q.radiusAt(u)*scale;tube(c,xx-4,yy-56,8,56,'#a5cfbc');const press=u<.5?q.p1:q.p2;const fluid=clamp(press/p.pressure,0,1)*40;c.fillStyle='#9bbf87aa';c.fillRect(xx-2,yy-fluid,4,fluid);label(c,`${fmt(press)} kPa`,xx,yy-72,10,u<.5?C.blue:C.green,'center');}
 c.save();c.beginPath();outline.forEach((a,i)=>i?c.lineTo(...a):c.moveTo(...a));c.closePath();c.clip();for(let row=-2;row<=2;row++)for(let j=0;j<14;j++){const volume=((j/14+t*p.flow*.035)%1+1)%1,u=q.positionAt(volume),xx=x+u*ww,yy=cy+row*q.radiusAt(u)*scale*.32;sphere(c,xx,yy,2.1+(row===0?.3:0),row===0?C.gold:C.green);line(c,xx-5,yy,xx,yy,'#b8d69e33');}c.restore();label(c,`${fmt(q.v1)} m/s`,x+ww*.15,cy+p.r1*scale+61,11,C.blue,'center');label(c,`${fmt(q.v2)} m/s`,x+ww*.83,cy+p.r1*scale+61,11,C.green,'center');footer(c,w,h,'示踪粒子按体积流量推进 · 管径比例保留',`Δp = ${fmt(q.dp)} kPa`);
};
R['electric-dipole']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,'电场扫描 · 双电荷与测量探针',`d = ${p.distance} m`);const span=Math.max(p.distance*1.35,p.probe*1.3,.8),scale=Math.min(w*.39,h*.32)/span,cx=w*.5,cy=h*.59,charges=[[-p.distance/2,p.q1],[p.distance/2,p.q2]];
 for(let yy=70;yy<h-67;yy+=28)for(let xx=35;xx<w-25;xx+=30){const X=(xx-cx)/scale,Y=(cy-yy)/scale;if(charges.some(([x])=>Math.hypot(X-x,Y)<span*.12))continue;const f=q.fieldAt(X,Y),a=Math.atan2(-f.ey,f.ex),mag=Math.hypot(f.ex,f.ey);if(mag>1e-12)arrow(c,xx-Math.cos(a)*4,yy-Math.sin(a)*4,xx+Math.cos(a)*4,yy+Math.sin(a)*4,'#a2bc753b',.7);}
 for(const [sx,Q]of charges){if(Math.abs(Q)<1e-12)continue;for(let j=0;j<16;j++){const a=j*TAU/16,pts=[];let X=sx+Math.cos(a)*span*.055,Y=Math.sin(a)*span*.055;for(let k=0;k<130;k++){pts.push([cx+X*scale,cy-Y*scale]);const f=q.fieldAt(X,Y),mag=Math.hypot(f.ex,f.ey);if(!mag)break;X+=Math.sign(Q)*f.ex/mag*span*.018;Y+=Math.sign(Q)*f.ey/mag*span*.018;if(Math.abs(X)>w*.46/scale||cy-Y*scale<65||cy-Y*scale>h-55||charges.some(([x])=>Math.hypot(X-x,Y)<span*.04))break;}path(c,pts,rgba(Q>0?C.rose:C.blue,.30),1);}}
 for(const [x,Q]of charges){const xx=cx+x*scale;glow(c,xx,cy,45,Q>=0?C.rose:C.blue,.12);sphere(c,xx,cy,Math.min(17,p.distance*scale*.27),Q>0?C.rose:Q<0?C.blue:'#879680');label(c,Q>0?'+':Q<0?'−':'0',xx,cy,Math.min(20,p.distance*scale*.4),'#f4f8e5','center');label(c,`${Q} nC`,xx+(xx<cx?-15:15),cy+32,11,Q>=0?C.rose:C.blue,xx<cx?'right':'left');}
 const px=cx,py=cy-p.probe*scale;ring(c,px,py,7,7,C.gold,1.4);line(c,px,py-12,px,py+12,'#fdd00077');line(c,px-12,py,px+12,py,'#fdd00077');c.save();c.setLineDash([3,5]);line(c,px,py,px,cy,'#b2c38a33');c.restore();const E=Math.hypot(q.Ex,q.Ey);if(E>1e-10)arrow(c,px,py,px+q.Ex/E*36,py-q.Ey/E*36,C.gold,1.4);capsule(c,`E = ${fmt(E)} V/m`,px,Math.max(62,py-26),C.gold);footer(c,w,h,'箭头表示场方向，长度不代表场强',`V = ${fmt(q.V)} V`);
};
R['gauss-sphere']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),rr=Math.min(h*.26,w*.26),maxR=Math.max(q.R,q.rg),r=rr*q.R/maxR,rg=rr*q.rg/maxR,cx=w*.45,cy=h*.5;title(c,w,'高斯定律 · 球面电通量',q.type==='solid'?'均匀带电实心球':'均匀带电球壳');
 c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.fillStyle=grad(c,cx-r,cy-r,cx+r,cy+r,[[0,'#bcda8e66'],[.35,'#5f944244'],[1,'#203e2922']]);c.fill();c.strokeStyle='#b3d18b99';c.lineWidth=1;c.stroke();for(let i=1;i<=5;i++){ring(c,cx,cy,r*Math.sin(i*Math.PI/6),r,'#bed59a2e',.7);ring(c,cx,cy+r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6),r*.16*Math.sin(i*Math.PI/6),'#bed59a33',.7);}c.restore();
 c.save();c.setLineDash([4,5]);ring(c,cx,cy,rg,rg,C.gold,1.3);ring(c,cx,cy,rg,rg*.27,'#e8d96666',.8);c.restore();for(let i=0;i<12;i++){const a=i*TAU/12,x=cx+rg*Math.cos(a),y=cy+rg*Math.sin(a);if(q.E>1e-10)arrow(c,x,y,x+Math.cos(a)*24,y+Math.sin(a)*24,'#afc76f99',1);}
 callout(c,'高斯面',cx+rg*.7,cy-rg*.7,w*.63,cy-rg*.78,C.gold);callout(c,'带电区域',cx-r*.6,cy+r*.45,w*.37,cy+r*.8,C.green);if(w>500)meter(c,w*.72,h*.64,w*.23,'包围电荷',fmt(q.Qenclosed),'nC');footer(c,w,h,'两球面共用半径比例',`ΦE = ${fmt(q.flux)} V·m`);
};
R['dielectric-capacitor']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.5,cy=h*.48,plateH=h*.41,gap=35+p.gap/8*w*.24,dep=18,l=cx-gap/2,r=cx+gap/2;title(c,w,'平行板电容器 · 电介质与储能',p.mode==='voltage'?'恒定电压边界':'恒定电荷边界');plinth(c,w*.19,cy+plateH/2+39,w*.62,14);metal(c,l-9,cy-plateH/2,9,plateH,'#9da9a0',dep);metal(c,r,cy-plateH/2,9,plateH,'#9da9a0',dep);
 polygon(c,[[l+5,cy-plateH*.43],[l+dep+5,cy-plateH*.43-dep*.5],[r+dep-5,cy-plateH*.43-dep*.5],[r-5,cy-plateH*.43]],'#8fc5a22b');tube(c,l+5,cy-plateH*.43,gap-10,plateH*.86,C.green);label(c,`εr = ${p.er}`,cx,cy,17,'#d5e4b3','center');for(let i=0;i<7;i++){const y=cy-plateH*.38+i*plateH*.76/6;label(c,'+',l-19,y,12,C.rose,'center');label(c,'−',r+24,y,12,C.blue,'center');arrow(c,l+15,y,r-15,y,'#a3c88b66',.8);}stand(c,l-3,cy+plateH/2+36,cy+plateH/2,32);stand(c,r+4,cy+plateH/2+36,cy+plateH/2,32);dimension(c,l,cy-plateH/2-24,r,`d = ${p.gap} mm`);if(w>500){meter(c,28,65,132,'电容',fmt(q.C),'pF');meter(c,w-160,65,132,'场强',fmt(q.E/1000),'kV/m');}footer(c,w,h,'极板和介质尺寸示意 · 忽略边缘场',`U = ${fmt(q.U)} μJ`);
};
R['parallel-wires']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.5,cy=h*.49,sep=Math.min(w*.37,h*.60),scale=sep/q.d,x1=cx-sep/2,x2=cx+sep/2;title(c,w,'平行电流 · 磁场与相互作用',q.attract?'同向电流 · 相互吸引':'反向电流 · 相互排斥');
 for(let yy=85;yy<h-85;yy+=31)for(let xx=38;xx<w-30;xx+=34){const f=q.fieldAt((xx-cx)/scale,(cy-yy)/scale),a=Math.atan2(-f.by,f.bx),mag=Math.hypot(f.bx,f.by);if(mag>1e-14&&!([x1,x2].some(x=>Math.hypot(xx-x,yy-cy)<24)))arrow(c,xx-4*Math.cos(a),yy-4*Math.sin(a),xx+4*Math.cos(a),yy+4*Math.sin(a),'#9bc18030',.7);}
 for(const [x,I,col]of[[x1,q.I1,C.rose],[x2,q.I2,C.blue]]){for(let j=1;j<=4;j++){const rad=24+j*17;ring(c,x,cy,rad,rad,rgba(col,.13),.8);const a=Math.sign(I)*(-t*.12+j*1.1),xx=x+rad*Math.cos(a),yy=cy+rad*Math.sin(a);arrow(c,xx,yy,xx+Math.sign(I)*Math.sin(a)*8,yy-Math.sign(I)*Math.cos(a)*8,rgba(col,.55),1);}sphere(c,x,cy,18,col);ring(c,x,cy,10,10,'#f1f2d388',1);if(I>0)sphere(c,x,cy,3,C.white);else{line(c,x-5,cy-5,x+5,cy+5,C.white,1.3);line(c,x-5,cy+5,x+5,cy-5,C.white,1.3);}label(c,`${Math.abs(I)} A`,x,cy-38,11,col,'center');}
 const d=q.attract?1:-1;arrow(c,x1,cy+31,x1+d*40,cy+31,C.gold,2);arrow(c,x2,cy+31,x2-d*40,cy+31,C.gold,2);dimension(c,x1,h*.80,x2,`d = ${p.distance} m`);footer(c,w,h,'截面视图 · 圆点向外，叉号向内',`F/L = ${fmt(q.forcePerLength)} N/m`);
};
R['motional-emf']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),x0=w*.14,x1=w*.88,yt=h*.29,yb=h*.66,run=x1-x0,travel=7.2,endTime=travel/p.speed,displayTime=clamp(t,0,endTime),startX=x0+run*.16,x=startX+run*.68*(p.speed*displayTime/travel);title(c,w,'滑动导体棒 · 动生电动势',`B = ${p.field} T`);plinth(c,w*.10,yb+28,w*.80,14);
 for(let xx=x0+28;xx<x1;xx+=36)for(let yy=yt+23;yy<yb;yy+=32){ring(c,xx,yy,4,4,'#92bba333',.7);line(c,xx-1.5,yy-1.5,xx+1.5,yy+1.5,'#a7c9ad66',.6);line(c,xx-1.5,yy+1.5,xx+1.5,yy-1.5,'#a7c9ad66',.6);}metal(c,x0,yt,run,7,'#7f9381',4);metal(c,x0,yb,run,7,'#7f9381',4);line(c,x0,yt+5,x0,yb+2,'#a9bc8f',2);metal(c,x0-9,(yt+yb)/2-26,18,52,'#b3a16d',3);for(let j=0;j<3;j++){c.fillStyle=['#68462c','#303b24','#c4ab42'][j];c.fillRect(x0-9,(yt+yb)/2-15+j*12,18,4);}metal(c,x-7,yt-10,14,yb-yt+25,'#b9c4ac',6);screw(c,x,yt+2,3);screw(c,x,yb+3,3);glow(c,x,(yt+yb)/2,30,C.gold,.08);arrow(c,x+16,(yt+yb)/2,x+53,(yt+yb)/2,C.blue,2);arrow(c,x-12,(yt+yb)/2+Math.max(31,h*.1),x-45,(yt+yb)/2+Math.max(31,h*.1),C.rose,1.5);arrow(c,x,yt+53,x,yt+18,C.gold,1.6);label(c,'v',x+43,(yt+yb)/2-14,11,C.blue);label(c,'I',x+15,yt+38,11,C.gold);legend(c,w,h,[[`速度 v = ${fmt(p.speed)} m/s`,C.blue],[`感应电流 I = ${fmt(q.current)} A`,C.gold],[`磁阻力 F = ${fmt(q.force)} N`,C.rose]]);dimension(c,startX,yt-40,x,`x = ${fmt(p.speed*displayTime)} m`);footer(c,w,h,'演示位移为 0—7.2 m；末帧读数仍对应匀速条件',`ε = ${fmt(q.emf)} V`);
};
R['rotating-coil']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.49,cy=h*.47,a=q.angle,ww=Math.min(w*.20,h*.27),hh=h*.15;title(c,w,'交流发电 · 旋转线圈与磁通',`${p.turns} 匝 · ${p.frequency} Hz`);plinth(c,w*.14,h*.79,w*.72,18);
 for(let i=0;i<4;i++){const y=cy-h*.22+i*h*.145;arrow(c,w*.1,y,w*.9,y,'#83b7802b',1);}metal(c,w*.08,cy-h*.24,20,h*.48,'#8f6d62',7);metal(c,w*.87,cy-h*.24,20,h*.48,'#597d88',7);label(c,'N',w*.08+10,cy,14,'#ecd4be','center');label(c,'S',w*.87+10,cy,14,'#cce2d7','center');stand(c,cx,h*.79,cy+hh+12,88);line(c,cx,cy-hh-25,cx,cy+hh+25,'#7c9274',2);
 const x=ww*Math.sin(a),dy=ww*Math.cos(a)*.22;for(let i=0;i<5;i++){const off=i*2;const pts=[[cx-x-off,cy-hh-dy],[cx+x+off,cy-hh+dy],[cx+x+off,cy+hh+dy],[cx-x-off,cy+hh-dy],[cx-x-off,cy-hh-dy]];path(c,pts,i%2?'#d1b47a':'#997d4b',1.5);}arrow(c,cx,cy,cx+Math.cos(a)*39,cy-Math.sin(a)*10,C.blue,1.4);ring(c,cx,cy+hh+21,12,4,'#b8a164',2);ring(c,cx,cy+hh+29,12,4,'#8c9d7c',2);if(w>520){meter(c,25,64,122,'瞬时电动势',fmt(q.emf),'V');meter(c,w-147,64,122,'磁通链',fmt(q.flux),'Wb');}footer(c,w,h,'线圈法向与磁场夹角 θ = ωt',`εmax = ${fmt(q.peak)} V`);
};

R['beat-lissajous']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t);title(c,w,p.mode==='beat'?'拍现象 · 两个频率的叠加':'李萨如轨迹 · 正交振动的合成',`f₁:f₂ = ${p.f1}:${p.f2}`);
 if(p.mode==='lissajous'){
  const cx=w*.5,cy=h*.49,rad=Math.min(w*.29,h*.29),r=m.compute(p,t);panel(c,cx-rad-25,cy-rad-22,rad*2+50,rad*2+44);for(let j=-2;j<=2;j++){line(c,cx-rad,cy+j*rad/2,cx+rad,cy+j*rad/2,'#89a96718');line(c,cx+j*rad/2,cy-rad,cx+j*rad/2,cy+rad,'#89a96718');}const span=4/Math.min(p.f1,p.f2),pts=Array.from({length:420},(_,i)=>{const u=t-span+span*i/419;return[cx+Math.cos(TAU*p.f1*u)*rad,cy-Math.cos(TAU*p.f2*u+p.phi)*rad];});path(c,pts,'#a7c97866',1.2);const x=cx+q.x1/p.A*rad,y=cy-q.x2/p.A*rad;c.save();c.setLineDash([3,5]);line(c,x,cy,x,y,'#a7c97855');line(c,cx,y,x,y,'#a5c3da55');c.restore();sphere(c,x,y,6.5,C.gold);sphere(c,x,cy,3,C.green);sphere(c,cx,y,3,C.blue);label(c,'x₁',cx+rad+13,cy,12,C.green);label(c,'x₂',cx,cy-rad-13,12,C.blue,'center');footer(c,w,h,'相图坐标标尺：两轴均为 ±A',`φ = ${fmt(p.phi)} rad`);
 }else{
  const x=w*.10,ww=w*.80,rows=[h*.28,h*.44,h*.67],scale=h*.048,span=3/Math.min(p.f1,p.f2);for(let k=0;k<3;k++){line(c,x,rows[k],x+ww,rows[k],'#9aad7826');const pts=[];for(let i=0;i<=200;i++){const u=span*i/200,a=p.A*Math.cos(q.phase1+TAU*p.f1*u),b=p.A*Math.cos(q.phase2+TAU*p.f2*u),v=k===0?a:k===1?b:a+b;pts.push([x+ww*i/200,rows[k]-v/p.A*scale]);}glowLine(c,pts,[C.green,C.blue,C.gold][k],k===2?1.9:1.1);label(c,['x₁','x₂','x₁+x₂'][k],x,rows[k]-14,9,[C.green,C.blue,C.gold][k],'left');sphere(c,x,rows[k]-[q.x1,q.x2,q.sum][k]/p.A*scale,k===2?4:3,[C.green,C.blue,C.gold][k]);}capsule(c,`Δf = ${fmt(q.beatFrequency)} Hz`,w*.5,61,C.gold);footer(c,w,h,'窗口随真实时间平移；纵向按单振幅 A 归一化',q.beatPeriod?`拍周期 ${fmt(q.beatPeriod)} s`:'等频率 · 无拍');
 }
};
R['travelling-wave']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),x=w*.09,y=h*.50,ww=w*.82,L=8,scale=h*.20/.2;title(c,w,'行波实验 · 波形传播与介质振动',`c = ${fmt(q.c)} m/s`);plinth(c,x-12,y+h*.23,ww+24,13);line(c,x,y,x+ww,y,'#98ae7c44');const pts=[];for(let i=0;i<=220;i++){const pos=L*i/220;pts.push([x+ww*i/220,y-q.at(pos)*scale]);}glowLine(c,pts,C.green,2.5);for(let i=0;i<=40;i++){const pos=L*i/40,xx=x+ww*i/40,yy=y-q.at(pos)*scale;sphere(c,xx,yy,i===20?5:2.2,i===20?C.gold:C.green);}const px=x+ww/2,py=y-q.at(4)*scale;c.save();c.setLineDash([3,4]);line(c,px,y-h*.22,px,y+h*.22,'#e3cb6966');c.restore();if(Math.abs(q.velocityAt(4))>1e-8)arrow(c,px+13,py,px+13,py-Math.sign(q.velocityAt(4))*28,C.gold,1.4);label(c,'固定质点 x = 4 m',px,h*.89,11,C.gold,'center');const ay=h*.24;arrow(c,w*.5-q.direction*35,ay,w*.5+q.direction*35,ay,C.blue,1.6);label(c,'波形传播方向',w*.5,ay-20,10,C.blue,'center');dimension(c,x,h*.80,x+ww,'观察区间 0—8 m');footer(c,w,h,'质点沿竖直方向运动，不随波迁移',`λ = ${p.lambda} m`);
};
R['standing-wave']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),x=w*.14,ww=w*.72,y=h*.50,scale=h*.22/.1;title(c,w,'弦的驻波 · 固定端与振动模态',`第 ${p.n} 阶 · ${fmt(q.frequency)} Hz`);plinth(c,w*.09,h*.78,w*.82,17);
 for(const xx of[x,x+ww]){stand(c,xx,h*.78,y-17,58);metal(c,xx-9,y-21,18,42,'#8c9c77',5);screw(c,xx,y-10,3);screw(c,xx,y+10,3);}const envelope1=[],envelope2=[],pts=[];for(let i=0;i<=220;i++){const u=p.L*i/220,amp=p.A*Math.sin(q.k*u);envelope1.push([x+ww*i/220,y-amp*scale]);envelope2.push([x+ww*i/220,y+amp*scale]);pts.push([x+ww*i/220,y-q.at(u)*scale]);}c.save();c.setLineDash([3,5]);path(c,envelope1,'#88b47033',1);path(c,envelope2,'#88b47033',1);c.restore();glowLine(c,pts,'#c7dca0',2.3);for(const u of q.nodes){const xx=x+ww*u/p.L;sphere(c,xx,y,3.2,C.gold);if(p.n<5)label(c,'波节',xx,y+22,9,C.gold,'center');}for(let i=0;i<p.n;i++){const u=(i+.5)*p.L/p.n;sphere(c,x+ww*u/p.L,y-q.at(u)*scale,2.5,C.green);}dimension(c,x,h*.80,x+ww,`L = ${p.L} m`);footer(c,w,h,'两端固定 · 虚线为振幅包络','时间已按模型设置慢放');
};
R['acoustic-doppler']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),sx=w*.29,sy=h*.50,ox=w*.82,scale=Math.min(w*.0012,h*.0022),period=40/q.frequency;title(c,w,'声波多普勒 · 运动声源与观察者',`f′ = ${fmt(q.observed)} Hz`);const phase=(t*.18)%period;
 c.save();c.beginPath();c.rect(20,66,w-40,h-124);c.clip();for(let i=0;i<13;i++){const age=phase+i*period,r=q.c*age*scale,x=sx-q.sourceVelocity*age*scale;if(r<1)continue;ring(c,x,sy,r,r,rgba(C.green,.06+.26*(1-i/14)),1.1);}c.restore();plinth(c,sx-45,h*.78,90,13);metal(c,sx-25,sy-30,50,60,'#78966d',7);ring(c,sx,sy,18,23,'#b2c7a0',1);ring(c,sx,sy,11,15,'#54734b',1.5);sphere(c,sx,sy,7,'#a3bd83');label(c,'声源 S',sx,h*.87,11,C.green,'center');stand(c,ox,h*.78,sy+17,58);metal(c,ox-6,sy-16,12,34,'#adb59b',3);ring(c,ox,sy-14,10,8,'#c3ceb4',1.5);label(c,'观察者 O',ox,h*.87,11,C.gold,'center');if(q.sourceVelocity)arrow(c,sx-18,sy+51,sx-18+Math.sign(q.sourceVelocity)*40,sy+51,C.blue,1.5);if(q.observerVelocity)arrow(c,ox+18,sy+51,ox+18-Math.sign(q.observerVelocity)*40,sy+51,C.gold,1.5);footer(c,w,h,'声源随动视图；每40个周期抽取波前，慢放示意',`f = ${q.frequency} Hz`);
};
R['entropy-processes']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),bx=w*.12,by=h*.28,bw=w*.76,bh=h*.37;title(c,w,p.mode==='contact'?'有限热体 · 不可逆热交换':'自由膨胀 · 状态与熵变',`进度 ${(q.progress*100).toFixed(0)} %`);plinth(c,bx-15,by+bh+24,bw+30,14);
 if(p.mode==='contact'){
  const gap=30,half=(bw-gap)/2;for(let i=0;i<2;i++){const x=bx+i*(half+gap),T=i?q.T2:q.T1,hot=clamp((T-100)/900,0,1),col=hot>.45?'#c49b62':'#6eabb1';metal(c,x,by,half,bh,col,11);for(let j=0;j<5;j++)line(c,x+8,by+12+j*(bh-24)/4,x+half-8,by+12+j*(bh-24)/4,'#e1edda16');label(c,`${fmt(T)} K`,x+half*.5,by+bh*.5,19,'#edf1d5','center');label(c,i?'热体 2':'热体 1',x+half*.5,by+bh+55,10,C.muted,'center');}const start=bx+bw/2-gap/2,end=start+gap;metal(c,start,by+bh*.45,gap,bh*.1,'#9fa688',3);if(Math.abs(q.T1-q.T2)>.1){const dir=q.T1>q.T2?1:-1;arrow(c,bx+bw/2-dir*23,by-20,bx+bw/2+dir*23,by-20,C.gold,1.5);label(c,'热流方向',bx+bw/2,by-41,10,C.gold,'center');}capsule(c,`ΔS整体 = ${fmt(q.totalS)} J/K`,w*.5,h*.84,C.green);
 }else{
  tube(c,bx,by,bw,bh,C.blue);const initial=bw/p.ratio,occupied=bw*q.volumeFraction;c.save();c.beginPath();c.rect(bx+2,by+2,occupied-4,bh-4);c.clip();for(let i=0;i<35;i++){const xx=bx+8+(occupied-16)*((Math.sin(i*5.1+t*.5)+1)/2),yy=by+9+(bh-18)*((Math.cos(i*7.3+t*.6)+1)/2);sphere(c,xx,yy,2.6,i%5?C.green:C.gold);}c.restore();c.save();c.setLineDash([4,5]);line(c,bx+initial,by,bx+initial,by+bh,'#9cbf8c77');c.restore();if(q.progress<.01)metal(c,bx+initial-3,by,6,bh,'#839b7c',3);else line(c,bx+initial,by-12,bx+initial,by-29,'#9cbf8c66',3);label(c,'初始隔板位置',bx+initial,by+bh+49,9,C.muted,'center');capsule(c,'Q = 0  ·  W = 0  ·  T 不变',w*.5,h*.84,C.gold);
 }footer(c,w,h,'动画为状态插值，不表示瞬态流体动力学',`末态 ΔS = ${fmt(q.finalS)} J/K`);
};

// Modern physics.
R['lorentz-spacetime']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.45,cy=h*.57,r=Math.min(w*.31,h*.29),max=700,sc=r/max;title(c,w,'时空图 · 洛伦兹变换',`β = ${p.beta}`);panel(c,cx-r-24,cy-r-25,r*2+48,r*2+50);
 polygon(c,[[cx,cy],[cx-r,cy-r],[cx+r,cy-r]],'#e5cd5d08','transparent');polygon(c,[[cx,cy],[cx-r,cy+r],[cx+r,cy+r]],'#e5cd5d05','transparent');for(let i=-2;i<=2;i++){line(c,cx-r,cy+i*r/3,cx+r,cy+i*r/3,'#839f6819');line(c,cx+i*r/3,cy-r,cx+i*r/3,cy+r,'#839f6819');}arrow(c,cx-r,cy,cx+r,cy,'#9eb481',1);arrow(c,cx,cy+r,cx,cy-r,'#9eb481',1);line(c,cx-r,cy+r,cx+r,cy-r,'#d9c56866',1);line(c,cx-r,cy-r,cx+r,cy+r,'#d9c56866',1);line(c,cx-r,cy+p.beta*r,cx+r,cy-p.beta*r,C.blue,1.6);line(c,cx-p.beta*r,cy+r,cx+p.beta*r,cy-r,C.green,1.6);label(c,'x',cx+r+10,cy+7,11,C.muted);label(c,'ct',cx+8,cy-r-12,11,C.muted);label(c,'x′',cx+r+18,cy-p.beta*r-20,11,C.blue,'left');label(c,'ct′',cx+p.beta*r-20,cy-r-12,11,C.green);const ex=cx+q.x*sc,ey=cy-q.ct*sc;sphere(c,ex,ey,5.5,C.rose);callout(c,'事件 E',ex,ey,w*.74,h*.70,C.rose);c.save();c.setLineDash([3,4]);line(c,ex,ey,ex,cy,'#d2aa8a55');line(c,ex,ey,cx,ey,'#d2aa8a55');c.restore();if(w>550){meter(c,w*.79,80,w*.18,'γ',fmt(q.gamma),'');meter(c,w*.79,150,w*.18,'间隔 s²',fmt(q.interval),'m²');}footer(c,w,h,'x 与 ct 使用相同标尺；光世界线为 45°','相对论坐标变换');
};
R['relativistic-energy']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.36,cy=h*.48,rr=Math.min(w*.19,h*.25),start=-Math.PI/2;title(c,w,'相对论能量 · 静止能与动能',`v = ${p.beta} c`);ring(c,cx,cy,rr,rr,'#3f5b3a',17);c.save();c.lineWidth=16;c.lineCap='butt';c.beginPath();c.arc(cx,cy,rr,start,start+TAU*q.restFraction);c.strokeStyle=grad(c,cx-rr,cy-rr,cx+rr,cy+rr,[[0,'#bad79c'],[1,'#5e8751']]);c.stroke();c.beginPath();c.arc(cx,cy,rr,start+TAU*q.restFraction,start+TAU);c.strokeStyle=grad(c,cx-rr,cy-rr,cx+rr,cy+rr,[[0,'#fff0a1'],[1,'#b69b34']]);c.stroke();c.restore();ring(c,cx,cy,rr-15,rr-15,'#d5e3aa22',.8);label(c,'总能量 E',cx,cy-16,11,C.muted,'center');label(c,fmt(q.total),cx,cy+8,26,C.white,'center');label(c,'MeV',cx,cy+32,10,C.muted,'center');
 const x=w*.64,y=h*.32,bw=w*.25;label(c,'静止能',x,y-18,10,C.green);panel(c,x,y,bw,15);c.fillStyle=C.green;c.fillRect(x+1,y+1,(bw-2)*q.restFraction,13);label(c,`${fmt(q.rest)} MeV`,x,y+32,12,C.green);label(c,'动能',x,y+64,10,C.gold);panel(c,x,y+82,bw,15);c.fillStyle=C.gold;c.fillRect(x+1,y+83,(bw-2)*q.kineticFraction,13);label(c,`${fmt(q.kinetic)} MeV`,x,y+114,12,C.gold);capsule(c,`E² − (pc)² = (m₀c²)²`,w*.5,h*.84,C.green);footer(c,w,h,'环形面积表示两种能量所占比例',`γ = ${fmt(q.gamma)}`);
};
R['compton-scattering']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.46,cy=h*.51,L=Math.min(w*.32,h*.30),ph=t*3;title(c,w,'康普顿散射 · 光子与电子',`θ = ${p.angle}°`);
 const wave=(x,y,X,Y,color)=>{const pts=[],dx=X-x,dy=Y-y,d=Math.hypot(dx,dy)||1;for(let i=0;i<=150;i++){const u=i/150,a=Math.sin(u*TAU*6-ph)*4;pts.push([x+u*dx-dy/d*a,y+u*dy+dx/d*a]);}glowLine(c,pts,color,1.6);};wave(w*.09,cy,cx-10,cy,C.gold);arrow(c,cx-50,cy-23,cx-17,cy-23,C.gold,1.2);const px=cx+L*Math.cos(q.angle),py=cy-L*Math.sin(q.angle);wave(cx+5*Math.cos(q.angle),cy-5*Math.sin(q.angle),px,py,C.rose);sphere(c,cx,cy,9,C.blue);glow(c,cx,cy,36,C.blue,.12);
 if(q.hasRecoil){const norm=Math.hypot(q.px,q.py),ex=cx+q.px/norm*L*.85,ey=cy-q.py/norm*L*.85;arrow(c,cx,cy,ex,ey,C.green,1.7);const u=(t*.2)%1;sphere(c,cx+(ex-cx)*u,cy+(ey-cy)*u,3.2,C.green);label(c,'电子反冲',ex,Math.min(h-65,ey+19),10,C.green,'center');}else capsule(c,'θ = 0：无能量转移',w*.69,h*.66,C.green);
 c.save();c.beginPath();c.arc(cx,cy,34,-q.angle,0);c.strokeStyle='#c1c99a77';c.lineWidth=.8;c.stroke();c.restore();label(c,`λ = ${fmt(q.lambdaIn)} pm`,w*.09,cy+31,10,C.gold);capsule(c,`λ′ = ${fmt(q.lambdaOut)} pm`,clamp(px,90,w-100),Math.max(65,py-21),C.rose);footer(c,w,h,'方向由动量守恒确定；波形符号仅作示意',`Ke = ${fmt(q.recoilEnergy)} keV`);
};
R['hydrogen-spectrum']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),x=w*.13,ww=w*.48,base=h*.72,top=h*.21,minE=q.levels[0].energy,scale=(base-top)/Math.abs(minE);title(c,w,'氢原子光谱 · 离散能级跃迁',`${q.upper} → ${q.lower}`);panel(c,x-12,top-17,ww+24,base-top+32);for(const v of q.levels){const yy=top-v.energy*scale,selected=v.n===q.lower||v.n===q.upper;line(c,x,yy,x+ww,yy,selected?C.green:'#819e6b66',selected?1.8:.7);if(selected){const ly=v.n===q.upper?top+24:Math.max(top+56,yy);path(c,[[x+ww,yy],[x+ww+12,ly],[x+ww+25,ly]],C.green,.6);label(c,`n=${v.n}  ${fmt(v.energy)} eV`,x+ww+29,ly,10,C.green);}else if(v.n===1){label(c,'n=1',x-9,yy,10,C.muted,'right');}}line(c,x,top,x+ww,top,'#c4d7ab55');label(c,'0 eV · 电离极限',x,Math.max(65,top-18),10,C.muted);const yu=top-q.energyUpper*scale,yl=top-q.energyLower*scale,ax=x+ww*.6;arrow(c,ax,yu,ax,yl,C.rose,1.8);sphere(c,ax,yu+(yl-yu)*((t*.25)%1),3,C.rose);const col=S.spectrum(q.wavelength),cx=w*.81,cy=h*.42;glow(c,cx,cy,40,col,.13);const pts=[];for(let j=0;j<=100;j++){const u=j/100;pts.push([w*.70+u*w*.21,cy+Math.sin(u*TAU*4-t*2)*7]);}glowLine(c,pts,col,1.7);label(c,`${fmt(q.wavelength)} nm`,cx,cy+35,13,col,'center');label(c,'跃迁光子',cx,cy+16,11,C.muted,'center');const bx=w*.13,bw=w*.75,by=h*.84;for(let i=0;i<160;i++){c.fillStyle=S.spectrum(380+370*i/159);c.fillRect(bx+bw*i/160,by,bw/160+1,9);}if(q.wavelength>=380&&q.wavelength<=750){const xx=bx+bw*(q.wavelength-380)/370;line(c,xx,by-7,xx,by+17,'#fff7d8',1.5);}footer(c,w,h,'光谱线位置定量；线宽与跃迁时间为示意','可见区 380—750 nm');
};
R['radioactive-decay']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),xs=[w*.23,w*.5,w*.77],yy=h*.47,rad=Math.min(w*.095,h*.15),fracs=[q.parentFraction,q.daughterFraction,q.stableFraction],counts=[q.parent,q.daughter,q.stable],cols=[C.blue,C.rose,C.green];title(c,w,'放射性衰变链 · A → B → C',`t = ${fmt(q.time)} s`);
 for(let i=0;i<3;i++){const x=xs[i];panel(c,x-rad-12,yy-rad-18,rad*2+24,rad*2+72);ring(c,x,yy,rad,rad,rgba(cols[i],.35),1);c.save();c.beginPath();c.arc(x,yy,rad-2,0,TAU);c.clip();for(let j=0;j<45;j++){const a=j*2.39996323,r=Math.sqrt(j/45)*(rad-7);sphere(c,x+Math.cos(a)*r,yy+Math.sin(a)*r,j<Math.round(fracs[i]*45)?2.4:1.1,j<Math.round(fracs[i]*45)?cols[i]:'#48613d');}c.restore();label(c,['母核 A','子核 B','稳定 C'][i],x,yy-rad-34,11,cols[i],'center');label(c,fmt(counts[i]),x,yy+rad+25,16,cols[i],'center');if(i<2)arrow(c,x+rad+5,yy,Math.max(x+rad+6,xs[i+1]-rad-5),yy,'#b4c78a77',1.4);}
 const bx=w*.13,bw=w*.74,by=h*.81;let off=0;for(let i=0;i<3;i++){c.fillStyle=cols[i];c.fillRect(bx+off*bw,by,fracs[i]*bw,10);off+=fracs[i];}label(c,`N₀ = ${p.number}`,w*.5,by+26,11,C.muted,'center');footer(c,w,h,'圆点表示期望数比例；时间不循环重置',`活度 ${fmt(q.activity)} Bq`);
};
R['nuclear-binding']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.30,cy=h*.48,rad=Math.min(w*.18,h*.24);title(c,w,'核结合能 · 液滴模型与质量亏损',`A = ${q.A}，Z = ${q.Z}`);glow(c,cx,cy,rad*1.25,C.green,.05);const nodes=[];for(let i=0;i<Math.min(q.A,180);i++){const z=1-2*(i+.5)/Math.min(q.A,180),a=i*2.39996323,r=Math.sqrt(1-z*z)*rad;nodes.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.83,z,i});}nodes.sort((a,b)=>a.z-b.z);for(const n of nodes){const pr=n.i/Math.min(q.A,180)<q.Z/q.A; sphere(c,n.x,n.y,clamp(rad*.105*(.85+n.z*.15),2,9),pr?C.rose:C.blue);}ring(c,cx,cy,rad+8,(rad+8)*.85,'#b4c9a62a',.8);legend(c,w,h,[['质子',C.rose],['中子',C.blue]]);
 const zero=w*.72,bw=w*.17,ys=h*.29,dy=h*.095,max=Math.max(1,...q.terms.map(z=>Math.abs(z.value)));line(c,zero,ys-18,zero,ys+(q.terms.length-1)*dy+18,'#a5ba8388',.8);q.terms.forEach((term,i)=>{const yy=ys+i*dy,len=term.value/max*bw;label(c,term.label,w*.55,yy-10,9,C.muted);c.fillStyle=term.value>=0?grad(c,zero,0,zero+bw,0,[[0,'#70965d'],[1,'#bedb90']]):grad(c,zero-bw,0,zero,0,[[0,'#d4ae79'],[1,'#856d49']]);c.fillRect(Math.min(zero,zero+len),yy-3,Math.abs(len),7);});pill(c,q.bound?'液滴模型预测为束缚态':'该配比不形成模型束缚态',w*.18,h*.81,q.bound?C.green:C.rose);footer(c,w,h,'核子排布示意；带符号条形为结合能贡献',`B/A = ${fmt(q.perNucleon)} MeV`);
};
R['particle-conservation']=(c,w,h,p,t,m)=>{
 const q=state(m,p,t),cx=w*.5,cy=h*.44,rad=Math.min(h*.20,w*.16);title(c,w,'粒子对撞 · 阈值与守恒筛查',`√s = ${fmt(q.Ecm)} MeV`);
 for(const rr of[rad,rad*.76,rad*.52])ring(c,cx,cy,rr,rr,'#95b79627',1);for(let j=0;j<24;j++){const a=j*TAU/24;line(c,cx+Math.cos(a)*(rad+4),cy+Math.sin(a)*(rad+4),cx+Math.cos(a)*(rad+9),cy+Math.sin(a)*(rad+9),'#a2b87833');}beam(c,w*.10,cy,cx,cy,C.blue,9,.08);beam(c,w*.90,cy,cx,cy,C.rose,9,.08);label(c,'e⁻',w*.10,cy-22,14,C.blue);label(c,'e⁺',w*.90,cy-22,14,C.rose);for(let i=0;i<5;i++){const u=((t*.25+i/5)%1);sphere(c,w*.10+u*w*.4,cy,2.4,C.blue);sphere(c,w*.90-u*w*.4,cy,2.4,C.rose);}sphere(c,cx,cy,6,C.gold);
 if(q.allowed&&q.pc>1e-10){const dx=rad*.82,dy=rad*.67;arrow(c,cx,cy,cx+dx,cy-dy,C.green,1.6);arrow(c,cx,cy,cx-dx,cy+dy,C.green,1.6);label(c,q.leftLabel,cx+dx+12,cy-dy-12,12,C.green);label(c,q.rightLabel,cx-dx-12,cy+dy+15,12,C.green,'right');}else if(q.allowed){capsule(c,'阈值处：末态在质心系静止',cx,cy-35,C.gold);}else{ring(c,cx,cy,18,18,C.rose,1.2);line(c,cx-12,cy+12,cx+12,cy-12,C.rose,1.6);}
 const by=h*.77,bw=(w*.78-16)/3,bx=w*.11;[['ΔQ',q.deltaQ],['ΔB',q.deltaB],['ΔL',q.deltaL]].forEach(([s,v],i)=>{panel(c,bx+i*(bw+8),by,bw,32);label(c,`${s} = ${v}`,bx+i*(bw+8)+bw/2,by+16,11,v===0?C.green:C.rose,'center');});capsule(c,q.allowed?'阈值与所列守恒量通过':!q.conserved?'守恒量不匹配：候选末态被排除':'未达到产生阈值',cx,h*.66,q.allowed?C.green:C.rose);footer(c,w,h,'通过仅表示必要条件；不计算反应截面或概率',`阈值 ${fmt(q.threshold)} MeV`);
};

S.completeVersion=3;
})();

;
/* Scientific presentation corrections following per-model interaction review. */
(()=>{
const S=window.PhysicsScene,R=S.renderers,C=S.C,TAU=2*Math.PI;
const{label,title,footer,path,line,glow,sphere,metal,plinth,chartInScene,fmt,clamp}=S;
const alpha=(col,a)=>`rgba(${parseInt(col.slice(1,3),16)},${parseInt(col.slice(3,5),16)},${parseInt(col.slice(5,7),16)},${a})`;
const sinc=x=>Math.abs(x)<1e-9?1:Math.sin(x)/x;
const I=(p,deg)=>{const s=Math.sin(deg*Math.PI/180),b=Math.PI*p.a*1e-6*s/(p.lambda*1e-9),a=Math.PI*p.d*1e-6*s/(p.lambda*1e-9),N=p.mode==='single'?1:p.mode==='double'?2:p.N,d=Math.max(p.d,p.a)*1e-6,aa=Math.PI*d*s/(p.lambda*1e-9);return sinc(b)**2*(N===1?1:Math.abs(Math.sin(aa))<1e-8?1:(Math.sin(N*aa)/(N*Math.sin(aa)))**2);};
const oldSlit=R['slit-diffraction'];R['slit-diffraction']=(c,w,h,p,t,m)=>{oldSlit(c,w,h,p,t,m);const screen=w*.73,cy=h*.49,sy=h*.56,span=6,color=S.spectrum(p.lambda);c.fillStyle='#08140c';c.fillRect(screen,cy-sy/2,30,sy);c.fillStyle='#f3f5e9';c.fillRect(screen+40,cy-sy/2-4,w-screen-40,sy+8);const pts=[];for(let j=0;j<=Math.ceil(sy);j++){const deg=-span+2*span*j/Math.ceil(sy),v=I(p,deg);c.fillStyle=alpha(color,Math.pow(clamp(v,0,1),.55)*.92);c.fillRect(screen+2,cy-sy/2+j,26,1.1);pts.push([screen+42+v*w*.08,cy+deg/span*sy*.5]);}path(c,pts,color,1.1);label(c,'固定观察角窗 ±6°',screen+13,cy-sy/2-22,10,C.green,'center');};
const oldFilm=R['thin-film'];R['thin-film']=(c,w,h,p,t,m)=>{if(p.mode!=='rings')return oldFilm(c,w,h,p,t,m);title(c,w,'牛顿环 · 等厚干涉',`${p.lambda} nm`);const cx=w*.5,cy=h*.49,rad=Math.min(w*.30,h*.30),a=(p.n0-p.n)/(p.n0+p.n),b=(p.n-p.ns)/(p.n+p.ns),col=S.spectrum(p.lambda),f=r=>{const d=p.thickness+r*r/(2*p.radius)*1e9,v=Math.cos(4*Math.PI*p.n*d/p.lambda);return (a*a+b*b+2*a*b*v)/(1+a*a*b*b+2*a*b*v);};for(let j=Math.ceil(rad);j>=0;j--){let v=0;for(let k=0;k<4;k++)v+=f(Math.max(0,(j-1+(k+.5)/4)/rad*.002))/4;c.beginPath();c.arc(cx,cy,j,0,TAU);c.fillStyle='#091c11';c.fill();c.fillStyle=alpha(col,Math.sqrt(clamp(v,0,1))*.95);c.fill();}c.beginPath();c.arc(cx,cy,rad,0,TAU);c.strokeStyle='#c9d5b466';c.lineWidth=2;c.stroke();label(c,'中心 → 边缘 0—2 mm',cx,cy+rad+25,11,C.green,'center');footer(c,w,h,'按像素直接计算薄隙反射率，四点径向采样','局部薄隙模型');};
R['matter-wave-uncertainty']=(c,w,h,p,t,m)=>{
 const r=m.compute(p,t),sigma=r.metrics[1].value,x=64,y=h*.27,ww=w-x-24,hh=h*.37,span=5*Math.max(p.sigma,sigma),peak=1/(Math.sqrt(2*Math.PI)*p.sigma),en=window.PhysicsLocale?.locale==='en',essential=c.__essentialText;
 const series=[{color:C.blue,points:[]},{color:C.green,points:[]}];
 for(let j=0;j<=300;j++){const u=-span+2*span*j/300;series[0].points.push([u,Math.exp(-u*u/(2*p.sigma*p.sigma))/(Math.sqrt(2*Math.PI)*p.sigma)]);series[1].points.push([u,Math.exp(-u*u/(2*sigma*sigma))/(Math.sqrt(2*Math.PI)*sigma)]);}
 // Keep one physical density scale for both times. The horizontal window alone
 // follows sigma(t); the current peak remains sigma(0)/sigma(t) of the initial.
 c.__essentialText=true;
 try{
  title(c,w,'自由波包 · 初始与当前分布',`t = ${fmt(t)} fs`);
  label(c,en?'|ψ|² / nm⁻¹ · Fixed y scale':'|ψ|² / nm⁻¹ · 固定纵轴',x,y-19,10,C.muted);
  for(const f of[0,.5,1]){const yy=y+hh-f*hh;line(c,x,yy,x+ww,yy,f?'#789a5925':'#789a5966');line(c,x-4,yy,x,yy,C.muted);label(c,fmt(peak*f),x-8,yy,10,C.muted,'right');}
  line(c,x,y,x,y+hh,C.muted);
  for(let k=0;k<2;k++){const pts=series[k].points.map(([u,v])=>[x+(u+span)/(2*span)*ww,y+hh-v/peak*hh]);c.save();if(k===0)c.setLineDash([4,4]);path(c,pts,series[k].color,k?2:1);c.restore();}
  label(c,`−${fmt(span)}`,x,y+hh+17,10,C.muted);label(c,'0',x+ww/2,y+hh+17,10,C.muted,'center');label(c,`+${fmt(span)}`,x+ww,y+hh+17,10,C.muted,'right');
  label(c,en?'x − ⟨x⟩ / nm · Auto x range':'x − ⟨x⟩ / nm · 横轴自动范围',x+ww/2,y+hh+36,10,C.muted,'center');
  label(c,`λdB = ${fmt(r.metrics[0].value)} nm · K = ${p.energy} eV`,w*.5,h*.84,11,C.gold,'center');
  footer(c,w,h,en?'Dashed: initial · Solid: current':'虚线：初态 · 实线：当前',`σx = ${fmt(sigma)} nm`);
 }finally{c.__essentialText=essential;}
};
R['maxwell-speeds']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),x=64,y=h*.27,bw=w-x-24,bh=h*.43,en=window.PhysicsLocale?.locale==='en';title(c,w,'分子速率 · 统计分布',`${p.M} g/mol`);const g=chartInScene(c,x,y,bw,bh,r.series.map((s,i)=>({...s,color:i?C.gold:C.green})));S.chartAxes(c,g,x,y,bw,bh,'v / (m/s)','f(v) / (s/m)');const colors=[C.blue,C.rose,C.gold],names=['vₚ','v̄','vᵣₘₛ'];for(let i=0;i<3;i++){const xx=g.px(r.metrics[i].value);line(c,xx,y+bh+2,xx,y+bh+9,colors[i],1.5);}if(c.__sceneNotes)c.__sceneNotes.legend=[...r.series.map((s,i)=>[s.name,i?C.gold:C.green]),...names.map((name,i)=>[`${name} = ${fmt(r.metrics[i].value)} m/s`,colors[i]])];footer(c,w,h,en?'Both curves have unit area. Axes follow the computed range.':'两条概率密度曲线的面积均为 1；坐标随计算范围调整。',en?`At ${p.T} K: P(v ≥ ${p.threshold} m/s) = ${fmt(r.metrics[3].value)} %`:`${p.T} K 时，P(v ≥ ${p.threshold} m/s) = ${fmt(r.metrics[3].value)} %`);};
R['blackbody-spectrum']=(c,w,h,p,t,m)=>{const r=m.compute(p,t),x=64,y=h*.27,bw=w-x-24,bh=h*.43,en=window.PhysicsLocale?.locale==='en';title(c,w,'热辐射 · 普朗克分布',`${p.temperature} K`);const g=chartInScene(c,x,y,bw,bh,r.series.map(s=>({...s,color:C.gold})));S.chartAxes(c,g,x,y,bw,bh,'λ / nm','Bλ');const probeY=r.metrics[2].value;if(p.probe>=g.xmin&&p.probe<=g.xmax){const xx=g.px(p.probe),yy=g.py(probeY);line(c,xx,y+bh,xx,yy,C.blue,.8);sphere(c,xx,yy,3.5,C.blue);}if(c.__sceneNotes)c.__sceneNotes.legend=[[en?'Planck spectrum':'普朗克谱线',C.gold],[en?`Probe: ${p.probe} nm`:`探测波长：${p.probe} nm`,C.blue]];footer(c,w,h,en?'Vertical axis Bλ: MW/(m²·sr·μm). The plotted wavelength window is 100–4000 nm.':'纵轴 Bλ：MW/(m²·sr·μm)；图中波长窗口为 100—4000 nm。',`λmax = ${fmt(r.metrics[0].value)} nm · ε = ${p.emissivity} · Bλ(${p.probe} nm) = ${fmt(probeY)}`);};
const oldInterference=R['wave-interference'];R['wave-interference']=(c,w,h,p,t,m)=>{const Y=Math.max(p.L*.7,p.d*.8),scale=Math.min((w-135)/(p.L*1.5),(h-115)/(2*Y));if(p.lambda*scale>=15)return oldInterference(c,w,h,p,t,m);title(c,w,'双源干涉 · 时间平均强度',`λ = ${p.lambda} m`);const ox=w*.24,cy=h*.52,sx=ox+p.L*scale,step=3,k=TAU/p.lambda;for(const [sign,col]of[[-1,C.green],[1,C.blue]])sphere(c,ox,cy+sign*p.d/2*scale,6,col);metal(c,sx+6,cy-Y*scale,25,2*Y*scale,'#648254',4);for(let row=0;row<Math.ceil(2*Y*scale);row++){let intensity=0;for(let j=0;j<4;j++){const yy=Y-(row+(j+.5)/4)/scale;intensity+=(2+2*Math.cos(k*(Math.hypot(p.L,yy+p.d/2)-Math.hypot(p.L,yy-p.d/2))+p.phi))/16;}c.fillStyle=alpha('#b6d88a',intensity);c.fillRect(sx+10,cy-Y*scale+row,16,1.1);}label(c,'仅显示可解析的屏上平均强度',w*.5,h*.82,11,C.green,'center');footer(c,w,h,'短波长模式省略欠采样场纹理，屏幕按像素计算','两源标量相干场');};
// Teaching comparisons need their quantity labels on narrow displays too.
for(const id of ['nuclear-binding','oscillator-energy','work-braking']){const draw=R[id];R[id]=(c,...args)=>{const before=c.__essentialText;c.__essentialText=true;try{return draw(c,...args)}finally{c.__essentialText=before;}};}
})();

;
(function () {
  'use strict';
  function fit(points,kind='linear') {
    if(!['linear','power','exponential'].includes(kind)) throw new Error('未知拟合类型，请选择线性、幂律或指数拟合。');
    if(!Array.isArray(points)||points.length<2) throw new Error('拟合至少需要两个有效数据点。');
    const raw=points.map(p=>{
      if(!Array.isArray(p)||p.length<2||typeof p[0]!=='number'||typeof p[1]!=='number'||!Number.isFinite(p[0])||!Number.isFinite(p[1])) throw new Error('数据点必须包含有限数值 x、y。');
      const [x,y]=p;
      if(kind==='power'&&(x<=0||y<=0)) throw new Error('幂律拟合要求所有 x、y 严格大于零。');
      if(kind==='exponential'&&y<=0) throw new Error('指数拟合要求所有 y 严格大于零。');
      return [x,y];
    });
    const transformed=raw.map(([x,y])=>[kind==='power'?Math.log(x):x,kind==='linear'?y:Math.log(y)]);
    const n=raw.length;
    // Centered covariance avoids cancellation when a scan has a large x offset.
    const meanX=transformed.reduce((s,p)=>s+p[0]/n,0),meanY=transformed.reduce((s,p)=>s+p[1]/n,0);
    let xx=0,xy=0;
    for(const [x,y] of transformed){const dx=x-meanX;xx+=dx*dx;xy+=dx*(y-meanY);}
    if(!Number.isFinite(xx)||xx===0||!Number.isFinite(xy)) throw new Error('横坐标没有可辨识的变化，无法确定拟合参数。');
    const slope=xy/xx,intercept=meanY-slope*meanX;
    const coefficients=kind==='linear'?[slope,intercept]:[Math.exp(intercept),slope];
    if(coefficients.some(v=>!Number.isFinite(v))||(kind!=='linear'&&coefficients[0]===0)) throw new Error('参数超出数值表示范围，请调整数据尺度。');
    const predict=x=>{
      if(typeof x!=='number'||!Number.isFinite(x)) throw new Error('预测横坐标必须是有限数值。');
      if(kind==='power'&&x<=0) throw new Error('幂律预测横坐标必须严格大于零。');
      const y=kind==='linear'?coefficients[0]*x+coefficients[1]:kind==='power'?coefficients[0]*Math.pow(x,coefficients[1]):coefficients[0]*Math.exp(coefficients[1]*x);
      if(!Number.isFinite(y)) throw new Error('预测值超出数值表示范围，请缩小横坐标范围。');
      return y;
    };
    const residuals=raw.map(([x,y])=>[x,y-predict(x)]),rawMean=raw.reduce((s,p)=>s+p[1]/n,0);
    let rss=0,tss=0;
    for(let i=0;i<n;i++){rss+=residuals[i][1]**2;tss+=(raw[i][1]-rawMean)**2;}
    if(!Number.isFinite(rss)||!Number.isFinite(tss)) throw new Error('残差超出数值表示范围，请调整数据尺度。');
    const rmse=Math.sqrt(rss/n),r2=tss===0?(rss<=Number.EPSILON*Math.max(1,rawMean*rawMean)*n?1:0):1-rss/tss;
    const f=v=>Number(v.toPrecision(6)).toString(),a=f(coefficients[0]),b=f(coefficients[1]);
    const equation=kind==='linear'?`y = ${a}x ${coefficients[1]<0?'−':'+'} ${f(Math.abs(coefficients[1]))}`:kind==='power'?`y = ${a}x^(${b})`:`y = ${a} exp(${b}x)`;
    return {predict,equation,r2,rmse,residuals,coefficients};
  }
  function parseCSV(text) {
    if(typeof text!=='string') throw new Error('CSV 内容必须是文本。');
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(!text.trim()) throw new Error('第 1 行为空：请提供两列及至少两行数值数据。');
    const delimiters=[',','\t',';'];
    // Infer from separators outside quoted fields; a header may itself contain
    // punctuation, so prefer the separator present exactly once in most records.
    const counts=[],current=[0,0,0];let quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'){if(quoted&&text[i+1]==='"'){i++;continue;}quoted=!quoted;continue;}
      if(quoted)continue;
      if(ch==='\n'){counts.push(current.slice());current.fill(0);}
      else{const j=delimiters.indexOf(ch);if(j>=0)current[j]++;}
    }
    counts.push(current);
    let delimiter=delimiters[0],best=-1;
    for(let j=0;j<delimiters.length;j++){
      const score=counts.filter(v=>v[j]===1).length*10000+counts.filter(v=>v[j]>0).length;
      if(score>best){best=score;delimiter=delimiters[j];}
    }
    const rows=[];let fields=[],field='',inQuotes=false,afterQuote=false,line=1,startLine=1;
    const finishField=()=>{fields.push(field.trim());field='';afterQuote=false;};
    const finishRow=()=>{finishField();rows.push({fields,line:startLine});fields=[];startLine=line+1;};
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(inQuotes){
        if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{inQuotes=false;afterQuote=true;}}
        else{field+=ch;if(ch==='\n')line++;}
        continue;
      }
      if(afterQuote){
        if(ch===delimiter)finishField();
        else if(ch==='\n'){finishRow();line++;}
        else if(ch!==' '&&ch!=='\t')throw new Error(`第 ${line} 行的引号结束后出现多余字符。`);
        continue;
      }
      if(ch==='"'){
        if(field.trim())throw new Error(`第 ${line} 行的引号必须包围完整字段。`);
        field='';inQuotes=true;
      }else if(ch===delimiter)finishField();
      else if(ch==='\n'){finishRow();line++;}
      else field+=ch;
    }
    if(inQuotes)throw new Error(`第 ${startLine} 行开始的引号字段没有结束。`);
    if(fields.length||field!==''||afterQuote)finishRow();
    const decimal=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
    const numeric=s=>decimal.test(s)&&Number.isFinite(Number(s));
    for(const row of rows)if(row.fields.length!==2)throw new Error(`第 ${row.line} 行必须恰好有两列，实际有 ${row.fields.length} 列。`);
    if(!rows.length)throw new Error('第 1 行为空：请提供两列数值数据。');
    const first=rows[0].fields;
    const isHeader=first.every(s=>s!==''&&!numeric(s)&&!/^[-+]?(?:Infinity|NaN)$/i.test(s)&&!decimal.test(s));
    const xLabel=isHeader?first[0]:'x',yLabel=isHeader?first[1]:'y',data=isHeader?rows.slice(1):rows;
    const points=data.map(row=>row.fields.map((s,j)=>{
      if(!numeric(s))throw new Error(`第 ${row.line} 行第 ${j+1} 列不是有限十进制数值${s===''?'（空值）':''}。`);
      return Number(s);
    }));
    if(points.length<2)throw new Error(`第 ${isHeader?2:1} 行起至少需要两行有效数值数据，当前只有 ${points.length} 行。`);
    return {points,xLabel,yLabel};
  }
  window.PhysicsAnalysis={fit,parseCSV};
})();

;
window.PhysicsPreviews={"projectile":"assets/precision-previews/projectile.jpg?v=d5bb38c8c6744a","circular-motion":"assets/precision-previews/circular-motion.jpg?v=790edb262ceecf","river-crossing":"assets/precision-previews/river-crossing.jpg?v=29235e60c37bb6","incline-friction":"assets/precision-previews/incline-friction.jpg?v=2434ef4ceae711","atwood-machine":"assets/precision-previews/atwood-machine.jpg?v=b40847e6dd99b9","collision-lab":"assets/precision-previews/collision-lab.jpg?v=9258d68779eb4e","work-braking":"assets/precision-previews/work-braking.jpg?v=8ee8530ea1fc8a","rolling-race":"assets/precision-previews/rolling-race.jpg?v=9103a2e7e91f5c","venturi-flow":"assets/precision-previews/venturi-flow.jpg?v=8756da99855b3d","electric-dipole":"assets/precision-previews/electric-dipole.jpg?v=89daeb28078f6b","gauss-sphere":"assets/precision-previews/gauss-sphere.jpg?v=e1eff9d4d5e1bd","dielectric-capacitor":"assets/precision-previews/dielectric-capacitor.jpg?v=461209ee50509a","rc-circuit":"assets/precision-previews/rc-circuit.jpg?v=3ee6f05dff908e","parallel-wires":"assets/precision-previews/parallel-wires.jpg?v=9aeacc96e7c788","magnetic-orbit":"assets/precision-previews/magnetic-orbit.jpg?v=242f628e9a16ac","motional-emf":"assets/precision-previews/motional-emf.jpg?v=726759412f70a0","rl-circuit":"assets/precision-previews/rl-circuit.jpg?v=3c8602a630d7ae","rotating-coil":"assets/precision-previews/rotating-coil.jpg?v=9e824adc9fffff","harmonic-motion":"assets/precision-previews/harmonic-motion.jpg?v=efc98f2aa58618","oscillator-energy":"assets/precision-previews/oscillator-energy.jpg?v=943a6e8c8bbf34","beat-lissajous":"assets/precision-previews/beat-lissajous.jpg?v=8ab9dfe50f92d4","damped-oscillator":"assets/precision-previews/damped-oscillator.jpg?v=ff43488401aac5","forced-resonance":"assets/precision-previews/forced-resonance.jpg?v=cff9fab7e8542b","travelling-wave":"assets/precision-previews/travelling-wave.jpg?v=bceaaadc2665e8","standing-wave":"assets/precision-previews/standing-wave.jpg?v=6094f620752970","wave-interference":"assets/precision-previews/wave-interference.jpg?v=316c446d573d20","acoustic-doppler":"assets/precision-previews/acoustic-doppler.jpg?v=f6ce10929dcb6a","slit-diffraction":"assets/precision-previews/slit-diffraction.jpg?v=ca20d22e72c940","thin-film":"assets/precision-previews/thin-film.jpg?v=7c64b879a17f53","polarization":"assets/precision-previews/polarization.jpg?v=653ab96709bd3a","thin-lens":"assets/precision-previews/thin-lens.jpg?v=fc368993a667b9","ideal-gas":"assets/precision-previews/ideal-gas.jpg?v=d15ec617418228","maxwell-speeds":"assets/precision-previews/maxwell-speeds.jpg?v=6c41ae890713b1","thermodynamic-paths":"assets/precision-previews/thermodynamic-paths.jpg?v=50268f17967288","carnot-cycle":"assets/precision-previews/carnot-cycle.jpg?v=7618a385296efe","entropy-processes":"assets/precision-previews/entropy-processes.jpg?v=3f76532b01041d","lorentz-spacetime":"assets/precision-previews/lorentz-spacetime.jpg?v=d4c422047ae79e","relativistic-energy":"assets/precision-previews/relativistic-energy.jpg?v=e21f77d62a7e29","blackbody-spectrum":"assets/precision-previews/blackbody-spectrum.jpg?v=f32d13ae404935","photoelectric-effect":"assets/precision-previews/photoelectric-effect.jpg?v=0c7a05fc2c01e7","compton-scattering":"assets/precision-previews/compton-scattering.jpg?v=6f625c3678cf6f","hydrogen-spectrum":"assets/precision-previews/hydrogen-spectrum.jpg?v=4887d793d7c52b","matter-wave-uncertainty":"assets/precision-previews/matter-wave-uncertainty.jpg?v=fd88f6ce2e1e46","infinite-well":"assets/precision-previews/infinite-well.jpg?v=d36e4025f62f6d","quantum-tunneling":"assets/precision-previews/quantum-tunneling.jpg?v=84b9110bef41a0","radioactive-decay":"assets/precision-previews/radioactive-decay.jpg?v=327d5888d5d5de","nuclear-binding":"assets/precision-previews/nuclear-binding.jpg?v=d42589417da1ef","particle-conservation":"assets/precision-previews/particle-conservation.jpg?v=7685767b77fb02"};

;
window.PrecisionManifest={"projectile":{"title":"抛体运动实验台","labels":[{"text":"可调发射筒","node":"anchor-0"},{"text":"抛射轨迹","node":"anchor-1"},{"text":"落点标尺","node":"anchor-2"}],"meshCount":216,"sha256":"3155479ef46d20d596c32f4240ddb0136c54109835c4a9f75ad44d97433ea12b","url":"./assets/models/projectile.glb?v=3155479ef46d20d596c32f4240ddb0136c54109835c4a9f75ad44d97433ea12b"},"circular-motion":{"title":"圆周运动与向心加速度","labels":[{"text":"角度编码环","node":"anchor-0"},{"text":"旋转半径","node":"anchor-1"},{"text":"向心加速度","node":"anchor-2"}],"meshCount":163,"sha256":"37fda5c55398d06cc193d77fa554679a7cc05064701069eec6e2b3f21d9a9a3f","url":"./assets/models/circular-motion.glb?v=37fda5c55398d06cc193d77fa554679a7cc05064701069eec6e2b3f21d9a9a3f"},"river-crossing":{"title":"渡河与相对速度","labels":[{"text":"流场整流栅","node":"anchor-0"},{"text":"船体与航向","node":"anchor-1"},{"text":"对岸观测尺","node":"anchor-2"}],"meshCount":169,"sha256":"7abd67d6d775c99aeb4402c3ced035aa2f091f7d66cb5c2b7980c34904996ba2","url":"./assets/models/river-crossing.glb?v=7abd67d6d775c99aeb4402c3ced035aa2f091f7d66cb5c2b7980c34904996ba2"},"incline-friction":{"title":"斜面与摩擦阈值","labels":[{"text":"可调斜面","node":"anchor-0"},{"text":"摩擦接触面","node":"anchor-1"},{"text":"倾角调节","node":"anchor-2"}],"meshCount":238,"sha256":"0d1c38ea5be83fed345754c877cedabb78e2a174831139dcf2bf78a3454891d2","url":"./assets/models/incline-friction.glb?v=0d1c38ea5be83fed345754c877cedabb78e2a174831139dcf2bf78a3454891d2"},"atwood-machine":{"title":"阿特伍德机","labels":[{"text":"低摩擦滑轮","node":"anchor-0"},{"text":"左侧悬挂质量","node":"anchor-1"},{"text":"右侧悬挂质量","node":"anchor-2"}],"meshCount":80,"sha256":"d0deead7db2de113e2a11a03a3f776a1d0d361d141e774ac684f97594c02cddb","url":"./assets/models/atwood-machine.glb?v=d0deead7db2de113e2a11a03a3f776a1d0d361d141e774ac684f97594c02cddb"},"collision-lab":{"title":"一维碰撞实验室","labels":[{"text":"一号碰撞小车","node":"anchor-0"},{"text":"二号碰撞小车","node":"anchor-1"},{"text":"光电门测速","node":"anchor-2"}],"meshCount":229,"sha256":"31777b44fe0bfeacd110c940feff5c94ad121a6ae85b8da571bf1699ab95342b","url":"./assets/models/collision-lab.glb?v=31777b44fe0bfeacd110c940feff5c94ad121a6ae85b8da571bf1699ab95342b"},"work-braking":{"title":"制动距离与功","labels":[{"text":"制动摩擦衬片","node":"anchor-0"},{"text":"法向载荷","node":"anchor-1"},{"text":"位移测量尺","node":"anchor-2"}],"meshCount":147,"sha256":"e8a0c7655295df7559eb5aef11e27a5c7686564a00809987f82797a2e51989df","url":"./assets/models/work-braking.glb?v=e8a0c7655295df7559eb5aef11e27a5c7686564a00809987f82797a2e51989df"},"rolling-race":{"title":"刚体纯滚动赛道","labels":[{"text":"可调斜面","node":"anchor-0"},{"text":"可换刚体与质量分布","node":"anchor-1"},{"text":"倾角调节","node":"anchor-2"}],"meshCount":289,"sha256":"8119c87cb21dcf087db071fa251d6dfc680d899bcc954149585840ae52bf8e0f","url":"./assets/models/rolling-race.glb?v=8119c87cb21dcf087db071fa251d6dfc680d899bcc954149585840ae52bf8e0f"},"venturi-flow":{"title":"文丘里管与伯努利方程","labels":[{"text":"入口测压柱","node":"anchor-0"},{"text":"喉部测压柱","node":"anchor-1"},{"text":"渐缩流道与窄管出口","node":"anchor-2"}],"meshCount":236,"sha256":"287748a14085330256382d8109b4ccd7ec9e84d03b657869db12857c720e8630","url":"./assets/models/venturi-flow.glb?v=287748a14085330256382d8109b4ccd7ec9e84d03b657869db12857c720e8630"},"electric-dipole":{"title":"双点电荷电场","labels":[{"text":"正负点电荷","node":"anchor-0"},{"text":"三维电场线","node":"anchor-1"},{"text":"电场探针","node":"anchor-2"}],"meshCount":234,"sha256":"412447bc75bba4140a7a528bed8d20de980cbe857acc1c5aa2c6d82198b6b4b1","url":"./assets/models/electric-dipole.glb?v=412447bc75bba4140a7a528bed8d20de980cbe857acc1c5aa2c6d82198b6b4b1"},"gauss-sphere":{"title":"高斯球面实验","labels":[{"text":"球对称电荷分布","node":"anchor-0"},{"text":"高斯积分面","node":"anchor-1"},{"text":"径向场强探测","node":"anchor-2"}],"meshCount":99,"sha256":"73169c55631aa029b34ff0511fc8ca2f317859a2ec745a42ed3d16c62f3cb58a","url":"./assets/models/gauss-sphere.glb?v=73169c55631aa029b34ff0511fc8ca2f317859a2ec745a42ed3d16c62f3cb58a"},"dielectric-capacitor":{"title":"电容器与介质插入","labels":[{"text":"平行极板","node":"anchor-0"},{"text":"插入介质","node":"anchor-1"},{"text":"板间电场","node":"anchor-2"}],"meshCount":208,"sha256":"9457cbff21111f153e7d2680edb6201b27132a078c9bbdccd3d44c301ba6c8a2","url":"./assets/models/dielectric-capacitor.glb?v=9457cbff21111f153e7d2680edb6201b27132a078c9bbdccd3d44c301ba6c8a2"},"rc-circuit":{"title":"RC 充放电","labels":[{"text":"储能电容","node":"anchor-0"},{"text":"绕线电阻","node":"anchor-1"},{"text":"充放电切换","node":"anchor-2"}],"meshCount":336,"sha256":"294d95574fb594743194250fb8cb59eb7b9b2397fc239c9577c436349af7f148","url":"./assets/models/rc-circuit.glb?v=294d95574fb594743194250fb8cb59eb7b9b2397fc239c9577c436349af7f148"},"parallel-wires":{"title":"平行电流的磁场与力","labels":[{"text":"平行载流导线","node":"anchor-0"},{"text":"环绕磁场","node":"anchor-1"},{"text":"安培力方向","node":"anchor-2"}],"meshCount":200,"sha256":"be1aa1e9c4374d00c0fed5099ae732bbf1e630181b4a7a8f56128d3041f193df","url":"./assets/models/parallel-wires.glb?v=be1aa1e9c4374d00c0fed5099ae732bbf1e630181b4a7a8f56128d3041f193df"},"magnetic-orbit":{"title":"带电粒子的磁偏转","labels":[{"text":"亥姆霍兹线圈","node":"anchor-0"},{"text":"带电粒子轨道","node":"anchor-1"},{"text":"电子枪","node":"anchor-2"}],"meshCount":312,"sha256":"6889652622e8c07429002e4f3c171af1fcf9510ccd78ff411176479b29639c39","url":"./assets/models/magnetic-orbit.glb?v=6889652622e8c07429002e4f3c171af1fcf9510ccd78ff411176479b29639c39"},"motional-emf":{"title":"滑动导体棒发电","labels":[{"text":"滑动导体棒","node":"anchor-0"},{"text":"闭合导电轨道","node":"anchor-1"},{"text":"外接电阻","node":"anchor-2"}],"meshCount":223,"sha256":"5d76003519b3ac4e9dbf63638610489b462267482f15d233d9fce040722e51ff","url":"./assets/models/motional-emf.glb?v=5d76003519b3ac4e9dbf63638610489b462267482f15d233d9fce040722e51ff"},"rl-circuit":{"title":"RL 自感暂态","labels":[{"text":"多匝自感线圈","node":"anchor-0"},{"text":"铁芯与绕组","node":"anchor-1"},{"text":"暂态开关","node":"anchor-2"}],"meshCount":406,"sha256":"c3892ea596613289f907c5c3aafdb16319844472ba030abc596cbe7aa2e0be29","url":"./assets/models/rl-circuit.glb?v=c3892ea596613289f907c5c3aafdb16319844472ba030abc596cbe7aa2e0be29"},"rotating-coil":{"title":"旋转线圈交流发电","labels":[{"text":"旋转线圈","node":"anchor-0"},{"text":"剖视磁极与磁场间隙","node":"anchor-1"},{"text":"滑环与电刷","node":"anchor-2"}],"meshCount":189,"sha256":"230a1b645cddb0389146b190cf23c4793abac9bc199210e5be2e7fc5731fae9c","url":"./assets/models/rotating-coil.glb?v=230a1b645cddb0389146b190cf23c4793abac9bc199210e5be2e7fc5731fae9c"},"harmonic-motion":{"title":"弹簧振子的相位","labels":[{"text":"精密滚轮小车","node":"anchor-0"},{"text":"弹簧固定端","node":"anchor-1"},{"text":"直线位移标尺","node":"anchor-2"}],"meshCount":166,"sha256":"c89c63ff4e372bab91ace3e7490d3a1ee78b919d7bd907afe3343000557ceac0","url":"./assets/models/harmonic-motion.glb?v=c89c63ff4e372bab91ace3e7490d3a1ee78b919d7bd907afe3343000557ceac0"},"oscillator-energy":{"title":"振动的能量交换","labels":[{"text":"弹簧势能","node":"anchor-0"},{"text":"悬挂惯性质量","node":"anchor-1"},{"text":"动能与势能交换","node":"anchor-2"}],"meshCount":93,"sha256":"0e602afab77b9ae03cd4f398a26c5bfb3b888cd0eeaa58261695c8cfdd0e4212","url":"./assets/models/oscillator-energy.glb?v=0e602afab77b9ae03cd4f398a26c5bfb3b888cd0eeaa58261695c8cfdd0e4212"},"beat-lissajous":{"title":"拍与李萨如图","labels":[{"text":"独立振动驱动器","node":"anchor-0"},{"text":"正交振动合成","node":"anchor-1"},{"text":"第二振动驱动器","node":"anchor-2"}],"meshCount":219,"sha256":"70770acf58c3df5203e757dbb78b80f9d12fa3afe785f607068afc0ac4d64940","url":"./assets/models/beat-lissajous.glb?v=70770acf58c3df5203e757dbb78b80f9d12fa3afe785f607068afc0ac4d64940"},"damped-oscillator":{"title":"阻尼的三种状态","labels":[{"text":"精密滚轮小车","node":"anchor-0"},{"text":"弹簧固定端","node":"anchor-1"},{"text":"气动阻尼器","node":"anchor-2"}],"meshCount":285,"sha256":"73a8d0e5ad09afba52cda6aa9222e19cfe0b7cd5f09ba3fbb59627b6d361c57a","url":"./assets/models/damped-oscillator.glb?v=73a8d0e5ad09afba52cda6aa9222e19cfe0b7cd5f09ba3fbb59627b6d361c57a"},"forced-resonance":{"title":"受迫振动与共振","labels":[{"text":"精密滚轮小车","node":"anchor-0"},{"text":"受迫驱动机构","node":"anchor-1"},{"text":"直线位移标尺","node":"anchor-2"}],"meshCount":290,"sha256":"b5e42826e63338de90c7492bcc3a959cf90def0cbad9586329f87e0634bd86c9","url":"./assets/models/forced-resonance.glb?v=b5e42826e63338de90c7492bcc3a959cf90def0cbad9586329f87e0634bd86c9"},"travelling-wave":{"title":"行波与质点运动","labels":[{"text":"电磁振动源","node":"anchor-0"},{"text":"介质质点与波形","node":"anchor-1"},{"text":"吸收端","node":"anchor-2"}],"meshCount":143,"sha256":"48fa60eea84917ce0479610369666e864940204858555f8dc72b41b522304957","url":"./assets/models/travelling-wave.glb?v=48fa60eea84917ce0479610369666e864940204858555f8dc72b41b522304957"},"standing-wave":{"title":"弦的驻波与谐波","labels":[{"text":"固定端约束","node":"anchor-0"},{"text":"驻波波腹","node":"anchor-1"},{"text":"张力调节滑轮","node":"anchor-2"}],"meshCount":151,"sha256":"0f0f8cc3618715089da8d3897822edc4280c6da6024e99d8a61493eb9d11fef8","url":"./assets/models/standing-wave.glb?v=0f0f8cc3618715089da8d3897822edc4280c6da6024e99d8a61493eb9d11fef8"},"wave-interference":{"title":"双源波的相干干涉","labels":[{"text":"相干双振源","node":"anchor-0"},{"text":"真实起伏水面","node":"anchor-1"},{"text":"干涉节点与腹线","node":"anchor-2"}],"meshCount":75,"sha256":"b62e47d9aaef0b32cecfb27662adbe6df894a84b8e54a46aee21330f5b4862ca","url":"./assets/models/wave-interference.glb?v=b62e47d9aaef0b32cecfb27662adbe6df894a84b8e54a46aee21330f5b4862ca"},"acoustic-doppler":{"title":"声波多普勒效应","labels":[{"text":"移动声源","node":"anchor-0"},{"text":"接收传声器","node":"anchor-1"},{"text":"发射时刻的波面","node":"anchor-2"}],"meshCount":173,"sha256":"8c78d70983dd083163f3a1a1a2062bbc4caed86ffb32baad691aeea6de919e34","url":"./assets/models/acoustic-doppler.glb?v=8c78d70983dd083163f3a1a1a2062bbc4caed86ffb32baad691aeea6de919e34"},"slit-diffraction":{"title":"单缝、双缝与光栅","labels":[{"text":"激光与准直光束","node":"anchor-0"},{"text":"可切换缝片","node":"anchor-1"},{"text":"衍射接收屏","node":"anchor-2"}],"meshCount":189,"sha256":"9aa607442f25dcaeb515fab0082e4451aff93d8a98ee3d8195aacbb5ed7edbe8","url":"./assets/models/slit-diffraction.glb?v=9aa607442f25dcaeb515fab0082e4451aff93d8a98ee3d8195aacbb5ed7edbe8"},"thin-film":{"title":"薄膜与牛顿环","labels":[{"text":"平行薄膜层","node":"anchor-0"},{"text":"平凸透镜与接触面","node":"anchor-1"},{"text":"反射干涉观测","node":"anchor-2"}],"meshCount":182,"sha256":"9573891256f90d9fb001a425c3f6cd585ac74dea08734d52905c80be91a21cdc","url":"./assets/models/thin-film.glb?v=9573891256f90d9fb001a425c3f6cd585ac74dea08734d52905c80be91a21cdc"},"polarization":{"title":"偏振与马吕斯定律","labels":[{"text":"起偏器","node":"anchor-0"},{"text":"检偏器与透振方向","node":"anchor-1"},{"text":"中间偏振片","node":"anchor-2"}],"meshCount":542,"sha256":"1ed94442b4848b4a8de206249bfad471fc9d5c12898ad7b68a6168ca58de0c47","url":"./assets/models/polarization.glb?v=1ed94442b4848b4a8de206249bfad471fc9d5c12898ad7b68a6168ca58de0c47"},"thin-lens":{"title":"薄透镜与成像","labels":[{"text":"物面与物距","node":"anchor-0"},{"text":"可换会聚与发散透镜","node":"anchor-1"},{"text":"像面与放大率","node":"anchor-2"}],"meshCount":208,"sha256":"3c79ab916a656ea9febf0b01439b467ffedd429477ccf65ddea5d5cdf9ad8da8","url":"./assets/models/thin-lens.glb?v=3c79ab916a656ea9febf0b01439b467ffedd429477ccf65ddea5d5cdf9ad8da8"},"ideal-gas":{"title":"理想气体状态与压强","labels":[{"text":"活动活塞","node":"anchor-0"},{"text":"分子动量交换","node":"anchor-1"},{"text":"气体压强计","node":"anchor-2"}],"meshCount":201,"sha256":"e327788accba7840cfdf4780d6204b89a420c4f6de99b07693f6e16d50cf66b4","url":"./assets/models/ideal-gas.glb?v=e327788accba7840cfdf4780d6204b89a420c4f6de99b07693f6e16d50cf66b4"},"maxwell-speeds":{"title":"麦克斯韦速率分布","labels":[{"text":"第一分子系综","node":"anchor-0"},{"text":"温度比较系综","node":"anchor-1"},{"text":"高速分子筛选","node":"anchor-2"}],"meshCount":68,"sha256":"4cdf90a9309c75ddee4850c4b793e027d2c2b470c3d11602e1d0afb9b902ad2e","url":"./assets/models/maxwell-speeds.glb?v=4cdf90a9309c75ddee4850c4b793e027d2c2b470c3d11602e1d0afb9b902ad2e"},"thermodynamic-paths":{"title":"热力学过程与第一定律","labels":[{"text":"准静态活塞","node":"anchor-0"},{"text":"受控热交换","node":"anchor-1"},{"text":"气体状态观测","node":"anchor-2"}],"meshCount":211,"sha256":"b39cd0a4c11f6057a12ba548297c09424599149f3743ba3ccba85820dfed8b55","url":"./assets/models/thermodynamic-paths.glb?v=b39cd0a4c11f6057a12ba548297c09424599149f3743ba3ccba85820dfed8b55"},"carnot-cycle":{"title":"卡诺循环与效率极限","labels":[{"text":"高温热库","node":"anchor-0"},{"text":"四阶段工作物质","node":"anchor-1"},{"text":"低温热库","node":"anchor-2"}],"meshCount":174,"sha256":"eb8be02c01f7ad6ebcf3473b7d393fcb8285b380a807ae788aa604bf8967711e","url":"./assets/models/carnot-cycle.glb?v=eb8be02c01f7ad6ebcf3473b7d393fcb8285b380a807ae788aa604bf8967711e"},"entropy-processes":{"title":"不可逆过程与熵增","labels":[{"text":"高温与低温物体","node":"anchor-0"},{"text":"接触或移除隔板","node":"anchor-1"},{"text":"不可逆趋近平衡","node":"anchor-2"}],"meshCount":136,"sha256":"04cf43a1f16932d892faaff439024ba09bda277a8d40822c7082e4e8f54f581c","url":"./assets/models/entropy-processes.glb?v=04cf43a1f16932d892faaff439024ba09bda277a8d40822c7082e4e8f54f581c"},"lorentz-spacetime":{"title":"洛伦兹变换与时空间隔","labels":[{"text":"光锥与因果区域","node":"anchor-0"},{"text":"洛伦兹坐标变换","node":"anchor-1"},{"text":"时空事件","node":"anchor-2"}],"meshCount":25,"sha256":"b96cdeb5c74a280e598b134a3892f3eec2c07662175b111b48813bd2b72bf228","url":"./assets/models/lorentz-spacetime.glb?v=b96cdeb5c74a280e598b134a3892f3eec2c07662175b111b48813bd2b72bf228"},"relativistic-energy":{"title":"相对论能量与动量","labels":[{"text":"能量动量质量壳","node":"anchor-0"},{"text":"静能阈值","node":"anchor-1"},{"text":"动量空间投影","node":"anchor-2"}],"meshCount":24,"sha256":"b9b8723163a7941398d047b0042b0a6c94fceaa5aacaa698c34336da05793c0f","url":"./assets/models/relativistic-energy.glb?v=b9b8723163a7941398d047b0042b0a6c94fceaa5aacaa698c34336da05793c0f"},"blackbody-spectrum":{"title":"普朗克黑体辐射","labels":[{"text":"空腔辐射开口","node":"anchor-0"},{"text":"光谱辐射分布","node":"anchor-1"},{"text":"辐射接收器","node":"anchor-2"}],"meshCount":109,"sha256":"cc0eb5025dd9a33e81879624797e5d1b4e6cd093f43a3b52413672a3cf75f69f","url":"./assets/models/blackbody-spectrum.glb?v=cc0eb5025dd9a33e81879624797e5d1b4e6cd093f43a3b52413672a3cf75f69f"},"photoelectric-effect":{"title":"光电效应与截止频率","labels":[{"text":"光敏阴极","node":"anchor-0"},{"text":"真空光电管","node":"anchor-1"},{"text":"集电阳极","node":"anchor-2"}],"meshCount":397,"sha256":"855be0723905ca9cba04bc7074ce724d8987b3b9533b8a36a1451b5f43fb7ff0","url":"./assets/models/photoelectric-effect.glb?v=855be0723905ca9cba04bc7074ce724d8987b3b9533b8a36a1451b5f43fb7ff0"},"compton-scattering":{"title":"康普顿散射","labels":[{"text":"准直入射光子","node":"anchor-0"},{"text":"散射靶","node":"anchor-1"},{"text":"角分辨环形探测器","node":"anchor-2"}],"meshCount":287,"sha256":"93f0000b034297cd96fa1412e5c9abe1cb60cd4584ff87e453c98fb316c15408","url":"./assets/models/compton-scattering.glb?v=93f0000b034297cd96fa1412e5c9abe1cb60cd4584ff87e453c98fb316c15408"},"hydrogen-spectrum":{"title":"氢原子能级与光谱","labels":[{"text":"氢放电光源","node":"anchor-0"},{"text":"离散能级与跃迁","node":"anchor-1"},{"text":"光谱分辨与波长","node":"anchor-2"}],"meshCount":180,"sha256":"1007a729cad79cab89e1ee48beaea12888771026f5f7bfa0dd896f4292be7892","url":"./assets/models/hydrogen-spectrum.glb?v=1007a729cad79cab89e1ee48beaea12888771026f5f7bfa0dd896f4292be7892"},"matter-wave-uncertainty":{"title":"物质波与高斯波包","labels":[{"text":"位置概率包络","node":"anchor-0"},{"text":"复振幅与物质波相位","node":"anchor-1"},{"text":"自由波包展宽","node":"anchor-2"}],"meshCount":25,"sha256":"5c17842741d0f9e25cfbb7251615d1974f8acac8d1e6c94d1464695d88d80956","url":"./assets/models/matter-wave-uncertainty.glb?v=5c17842741d0f9e25cfbb7251615d1974f8acac8d1e6c94d1464695d88d80956"},"infinite-well":{"title":"无限深势阱与叠加态","labels":[{"text":"无限势壁","node":"anchor-0"},{"text":"归一化概率密度","node":"anchor-1"},{"text":"量子态节点","node":"anchor-2"}],"meshCount":63,"sha256":"d370e3f9ccb0b8acc9e76f820dc3d3807c249c93bb243d7ad34d83979053a9ea","url":"./assets/models/infinite-well.glb?v=d370e3f9ccb0b8acc9e76f820dc3d3807c249c93bb243d7ad34d83979053a9ea"},"quantum-tunneling":{"title":"矩形势垒量子隧穿","labels":[{"text":"入射与反射复振幅","node":"anchor-0"},{"text":"有限高矩形势垒","node":"anchor-1"},{"text":"透射概率与相位","node":"anchor-2"}],"meshCount":47,"sha256":"fe05a84e1d9de1a7544a249d2f6e97375b0f7400b6466627ab8a0cef9ae7f441","url":"./assets/models/quantum-tunneling.glb?v=fe05a84e1d9de1a7544a249d2f6e97375b0f7400b6466627ab8a0cef9ae7f441"},"radioactive-decay":{"title":"两级放射性衰变链","labels":[{"text":"母核群体","node":"anchor-0"},{"text":"子核积累与衰变","node":"anchor-1"},{"text":"稳定产物","node":"anchor-2"}],"meshCount":85,"sha256":"a56b0b80c39247b922cc55cdd436bbe83898cc7f16c62cb90954e9080d103ecd","url":"./assets/models/radioactive-decay.glb?v=a56b0b80c39247b922cc55cdd436bbe83898cc7f16c62cb90954e9080d103ecd"},"nuclear-binding":{"title":"核结合能与质量亏损","labels":[{"text":"质子与中子紧密堆积","node":"anchor-0"},{"text":"分离核子质量参照","node":"anchor-1"},{"text":"质量亏损对应结合能","node":"anchor-2"}],"meshCount":62,"sha256":"14ffb45c622e220a773e67362de1a0b02797da970bba533c15a0e12038edad7c","url":"./assets/models/nuclear-binding.glb?v=14ffb45c622e220a773e67362de1a0b02797da970bba533c15a0e12038edad7c"},"particle-conservation":{"title":"粒子对撞与守恒筛查","labels":[{"text":"切剖粒子探测器","node":"anchor-0"},{"text":"硅径迹与量能器","node":"anchor-1"},{"text":"电子正电子对撞点","node":"anchor-2"}],"meshCount":739,"sha256":"4c658c516960e31a460692857a997c2eab2a2ef8bfcda43ce340ddbd0e6e386d","url":"./assets/models/particle-conservation.glb?v=4c658c516960e31a460692857a997c2eab2a2ef8bfcda43ce340ddbd0e6e386d"}};
window.PrecisionAssets={};

;
/* One active graphics engine; the numerical experiment remains independent. */
(()=>{'use strict';
const profile=window.PhysicsCompatibility,engines=window.PhysicsRendererEngines||(window.PhysicsRendererEngines={});
let engine=null,loading=null,chosen='',failed=false,latest=null,noticeState='',lastHost=null;
const errors=[],t=s=>window.PhysicsLocale?.t(s)??s;
const pendingScripts=new Set();
function current(){return window.PhysicsStudio?.state;}
function isCurrent(){const s=current();return s?.page==='model'&&s.model?.id===latest?.[0]?.id;}
let warm;
// Exact, content-addressed compressed files only. Storage denial is harmless.
const storeName='physics-models-p1';
profile.fetchPacked=async(url,signal)=>{
 let cached;
 try{cached=await (await caches.open(storeName)).match(url)}catch{}
 if(signal.aborted)throw new DOMException('Canceled','AbortError');
 return cached||fetch(url,{signal});
};
profile.keepPacked=async(url,bytes)=>{
 try{
  const cache=await caches.open(storeName);
  if(bytes){
   if(!await cache.match(url))await cache.put(url,new Response(bytes));
   const keys=await cache.keys();
   for(const key of keys.slice(0,Math.max(0,keys.length-48)))await cache.delete(key);
  }else await cache.delete(url);
 }catch{}
};
function cancelWarm(){
 if(!warm)return;
 clearTimeout(warm.timer);warm.control.abort();warm=null;
}
function warmModel(){
 const id=current()?.model?.id,info=window.PrecisionManifest?.[id];
 if(!info||window.PrecisionAssets?.[id]||document.hidden||current().sceneView!=='3d')return;
 if(warm?.id===id)return;
 cancelWarm();
 const control=new AbortController(),timer=setTimeout(()=>control.abort(),60000);
 const promise=profile.fetchPacked(info.url.replace('.glb','.glb.p1'),control.signal).catch(()=>null);
 warm={id,control,timer,promise};
}
profile.takeWarm=id=>{
 if(warm?.id!==id){cancelWarm();return null}
 const task=warm;warm=null;clearTimeout(task.timer);return task;
};
function applyView(mode){if(mode==='2d')cancelWarm();const h=document.querySelector('#sculpture-host'),c=document.querySelector('#scene');if(h)h.hidden=mode==='2d';if(c)c.style.visibility=mode==='2d'?'visible':'hidden';if(mode==='2d')engine?.cancelPendingAssets?.(null);engine?.setView(mode);}
function twoD(){queueMicrotask(()=>{if(current()?.page==='model')document.querySelector('[data-scene-view="2d"]')?.click();});}
function notice(state,force=false){
 const panel=document.querySelector('.scene-panel');if(!panel)return;
 let box=panel.querySelector('.graphics-notice');
 if(state&&state===noticeState&&box&&!force)return;
 noticeState=state;
 if(!state){box?.remove();return;}
 if(!box){box=document.createElement('aside');box.className='graphics-notice';box.dataset.languageIgnore='';box.setAttribute('role','status');panel.querySelector('.spatial-toolbar')?.after(box);}
 const message=state==='lost'?'三维显示暂时中断，正在恢复。你可以继续二维分析。':state==='asset'?'器件资源未能完整载入，可以重试或继续二维分析。':'此设备暂不能打开交互三维，已为你显示可操作的二维分析。';
 box.replaceChildren();const p=document.createElement('p');p.textContent=t(message);const actions=document.createElement('div');
 const retry=document.createElement('button');retry.type='button';retry.textContent=t('重新尝试三维');retry.onclick=()=>{failed=false;if(engine)engine.retry?.();else loading=null;chosen='';profile.mode='pending';document.querySelector('[data-scene-view="3d"]')?.click();};
 const picture=document.createElement('a');picture.href='48-model-review.html';picture.textContent=t('查看器件图库');
 const analysis=document.createElement('button');analysis.type='button';analysis.textContent=t('继续二维分析');analysis.onclick=twoD;actions.append(analysis,retry,picture);box.append(p,actions);
}
function preview(show){
 const h=document.querySelector('#sculpture-host');if(!h)return;
 let box=h.querySelector('.graphics-preview');
 if(!show){box?.remove();return;}
 const key=current().model.id+'-p'+current().preset;
 if(box?.dataset.key===key)return;
 box?.remove();
 box=document.createElement('div');box.dataset.key=key;box.className='graphics-preview';box.dataset.languageIgnore='';const image=document.createElement('img'),s=current();image.src='assets/exhibit-gallery/'+s.model.id+'-p'+s.preset+'.webp';image.alt=t('器件结构预览');
 const text=document.createElement('p');text.textContent=t('正在载入交互三维，实验参数已准备好');const button=document.createElement('button');button.type='button';button.textContent=t('先看二维分析');button.onclick=twoD;box.append(image,text,button);h.append(box);
}
function fail(reason){cancelWarm();failed=true;profile.mode='2d';preview(false);notice(reason||'unavailable');twoD();}
function script(runtime,attempt){return new Promise((resolve,reject)=>{
 const el=document.createElement('script'),url=new URL(runtime==='187'?'sculpture.js':'sculpture-legacy.js',document.baseURI);url.searchParams.set('v',window.PhysicsGraphicsRevision||'39');if(attempt)url.searchParams.set('graphics-retry',String(attempt));el.src=url.href;el.async=true;
 pendingScripts.add(runtime);
 const timer=setTimeout(()=>{const error=new Error('Graphics resource timed out');error.pending=true;reject(error);},45000);
 el.onload=()=>{clearTimeout(timer);pendingScripts.delete(runtime);engines[runtime]?resolve(engines[runtime]):reject(new Error('Graphics program did not initialize'));};
 el.onerror=()=>{clearTimeout(timer);pendingScripts.delete(runtime);reject(new Error('Graphics resource unavailable'));};
 document.head.append(el);
});}
function ensure(){
 if(engine||loading||failed)return;
 chosen=profile.classify();if(chosen==='2d'){fail();return;}
 if(engines[chosen]){engine=engines[chosen];return;}
 // A delayed or partially executed script must never run for a second time.
 if(pendingScripts.has(chosen)||window.PhysicsRendererExecution?.[chosen]){fail();return;}
 preview(true);warmModel();
 loading=(async()=>{for(let attempt=0;attempt<2;attempt++){
  try{engine=await script(chosen,attempt);failed=false;profile.mode=chosen;if(isCurrent()&&current().sceneView==='3d'&&!document.hidden)engine.render(...latest);return;}
  catch(error){if(error.pending||window.PhysicsRendererExecution?.[chosen]||attempt===1){errors.push({stage:'graphics-loading',runtime:chosen,message:error.message});fail();return;}}
 }})().finally(()=>{loading=null;});
}
const bridge={
 render(...args){latest=args;if(document.hidden)return;const h=document.querySelector('#sculpture-host');if(lastHost!==h){lastHost=h;if(noticeState)notice(noticeState);}
  if(!engine){ensure();return;}engine.render(...args);
  if(!engine.available){fail();return;}
  if(h?.dataset.error){preview(false);notice('asset');return;}
  if(!engine.ready&&engine.contextState!=='lost'&&h?.querySelector('.precision-load-state[data-state="loading"]:not([hidden])'))preview(true);
  if(engine.ready){notice('');preview(false);}
 },
 setView(mode){applyView(mode);if(failed)notice('unavailable');if(mode==='3d'){if(failed)twoD();else ensure();}},
 get runtimeId(){return engine?.runtimeId||'pending'},get available(){return failed?false:engine?engine.available:true},get ready(){return !!engine?.ready},get active(){return engine?.active||''},get mechanismCount(){return Object.keys(window.PrecisionManifest||{}).length},get errors(){return errors.concat(engine?.errors||[])},
 get contextState(){return engine?.contextState||'loading'},get lightingState(){return engine?.lightingState||{ready:false}},get frameStats(){return engine?.frameStats||{}},get cameraState(){return engine?.cameraState||{}},get surfaceStats(){return engine?.surfaceStats||{}},get partInspection(){return engine?.partInspection||null},get inspectionTarget(){return engine?.inspectionTarget||null},get sceneTypes(){return Object.fromEntries(Object.entries(window.PrecisionManifest||{}).map(([id,v])=>[id,v.title]))},
 capture(){if(!engine?.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.capture()},preview(){if(!engine?.ready)throw new Error(t('三维图形尚未就绪，请稍候或使用二维分析'));return engine.preview()},
};
for(const name of ['reset','detail','photograph','toggleLabels','refreshLanguage','inspectPart','retry','cancelPendingAssets'])bridge[name]=(...args)=>engine?.[name]?.(...args);
window.PhysicsSculpture=bridge;
document.addEventListener('physics-studio:graphics',event=>{if(event.detail.runtimeId!==bridge.runtimeId)return;if(event.detail.state==='lost'){preview(false);notice('lost');}});
document.addEventListener('physics-studio:language',()=>{if(noticeState)notice(noticeState,true);});
function suspend(){if(document.hidden||current()?.page!=='model'||current()?.model?.id!==warm?.id)cancelWarm();if(!current()||current().page!=='model'||document.hidden)engine?.cancelPendingAssets?.(null);}
window.addEventListener('hashchange',()=>setTimeout(suspend,0));document.addEventListener('visibilitychange',suspend);window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',event=>{if(event.persisted&&engine){engine.refreshLanguage();}});
})();

;
window.PhysicsSceneKeys={"projectile":{"id":"projectile","items":[{"label":"理想抛射轨迹","color":"#316d55","kind":"trace"},{"label":"速度","color":"#367d9a","kind":"trace"},{"label":"重力方向","color":"#ba8738","kind":"trace"}],"note":"机械球止于首次接触；曲线及读数为理想解"},"circular-motion":{"id":"circular-motion","items":[{"label":"轨道参考线","color":"#316d55","kind":"trace"},{"label":"切向速度","color":"#367d9a","kind":"trace"},{"label":"向心加速度","color":"#ba8738","kind":"trace"}],"note":"轨道半径示意缩放；向量仍采用实际半径"},"river-crossing":{"id":"river-crossing","items":[{"label":"水流示踪","color":"#367d9a","kind":"particle"},{"label":"对地航迹","color":"#ba8738","kind":"trace"},{"label":"船体","color":null,"kind":"hardware"}],"note":"统一比例；岸参考截面不等于水槽壁"},"incline-friction":{"id":"incline-friction","items":[{"label":"重力","color":"#ba8738","kind":"trace"},{"label":"支持力","color":"#367d9a","kind":"trace"},{"label":"摩擦力","color":"#ad6258","kind":"trace"}],"note":"力箭头按固定比例绘制；接触面为实体"},"atwood-machine":{"id":"atwood-machine","items":[{"label":"连接绳","color":"#316d55","kind":"hardware"},{"label":"悬挂砝码","color":null,"kind":"hardware"},{"label":"槽轮","color":null,"kind":"hardware"}],"note":"两端同尺度位移；显示行程具有端点限制"},"collision-lab":{"id":"collision-lab","items":[{"label":"左车速度","color":"#ad6258","kind":"trace"},{"label":"右车速度","color":"#367d9a","kind":"trace"},{"label":"橡胶缓冲面","color":null,"kind":"hardware"}],"note":"碰撞前后共用位置比例；缓冲面在碰撞时相接"},"work-braking":{"id":"work-braking","items":[{"label":"速度","color":"#367d9a","kind":"trace"},{"label":"制动力","color":"#ad6258","kind":"trace"},{"label":"位移参考","color":"#ba8738","kind":"trace"}],"note":"制动终点映射到轨道末端；数值采用理想模型"},"rolling-race":{"id":"rolling-race","items":[{"label":"滚动试件","color":null,"kind":"hardware"},{"label":"可调重块","color":null,"kind":"hardware"},{"label":"接触斜面","color":null,"kind":"hardware"}],"note":"β是理想惯量参数；重块行程仅作结构示意"},"venturi-flow":{"id":"venturi-flow","items":[{"label":"流体示踪","color":"#316d55","kind":"particle"},{"label":"测压液柱","color":null,"kind":"surface"},{"label":"空心流道","color":null,"kind":"hardware"}],"note":"两色粒子同为流体示踪；管径作共同归一化"},"electric-dipole":{"id":"electric-dipole","items":[{"label":"正端播种场线","color":"#ad6258","kind":"trace"},{"label":"负端播种场线","color":"#367d9a","kind":"trace"},{"label":"探针电场","color":"#ba8738","kind":"trace"}],"note":"两色区分播种电荷；所有箭头均沿电场方向"},"gauss-sphere":{"id":"gauss-sphere","items":[{"label":"电荷示意","color":"#316d55","kind":"particle"},{"label":"高斯积分面","color":"#ba8738","kind":"surface"},{"label":"径向电场","color":"#367d9a","kind":"trace"}],"note":"高斯面是数学积分面，非实体外壳"},"dielectric-capacitor":{"id":"dielectric-capacitor","items":[{"label":"介质板","color":"#e5dfc6","kind":"surface"},{"label":"板间电场","color":"#367d9a","kind":"trace"},{"label":"金属极板","color":null,"kind":"hardware"}],"note":"极板与介质面积示意缩放；读数使用实际参数"},"rc-circuit":{"id":"rc-circuit","items":[{"label":"电流示踪","color":"#ba8738","kind":"particle"},{"label":"电压分段指示","color":"#367d9a","kind":"surface"},{"label":"剖切储能电容","color":null,"kind":"hardware"}],"note":"充放电时电流反向；分段指示对应 Vc / 初始电压"},"parallel-wires":{"id":"parallel-wires","items":[{"label":"磁场参考圈","color":"#367d9a","kind":"trace"},{"label":"电流方向","color":"#ba8738","kind":"trace"},{"label":"安培力","color":"#ad6258","kind":"trace"}],"note":"磁场圈是辅助示意，非真实导线"},"magnetic-orbit":{"id":"magnetic-orbit","items":[{"label":"可见细束","color":"#316d55","kind":"trace"},{"label":"电子光斑","color":"#367d9a","kind":"particle"},{"label":"质子光斑","color":"#ad6258","kind":"particle"}],"note":"发光短迹为连续束流示踪；电子观察剖开玻璃，半径仍按对数映射"},"motional-emf":{"id":"motional-emf","items":[{"label":"电流示踪","color":"#ba8738","kind":"particle"},{"label":"运动速度","color":"#367d9a","kind":"trace"},{"label":"磁阻力","color":"#ad6258","kind":"trace"}],"note":"示踪沿闭合导体，不表示真实电子漂移速度"},"rl-circuit":{"id":"rl-circuit","items":[{"label":"电流示踪","color":"#ba8738","kind":"particle"},{"label":"线圈磁场","color":"#367d9a","kind":"trace"},{"label":"实体绕组","color":null,"kind":"hardware"}],"note":"显示36匝为结构示意；L采用独立理想参数"},"rotating-coil":{"id":"rotating-coil","items":[{"label":"外加磁场","color":"#367d9a","kind":"trace"},{"label":"线圈法向","color":"#316d55","kind":"trace"},{"label":"感应电动势","color":"#ba8738","kind":"trace"}],"note":"绕组8匝为结构示意，计算N按匝数控件"},"harmonic-motion":{"id":"harmonic-motion","items":[{"label":"金属弹簧","color":null,"kind":"hardware"},{"label":"相位向量","color":"#ae823f","kind":"trace"}],"note":"振幅采用展示尺度，周期按理想弹簧振子计算。"},"oscillator-energy":{"id":"oscillator-energy","items":[{"label":"动能带","color":"#ae823f","kind":"surface"},{"label":"弹性势能带","color":"#3f6b82","kind":"surface"},{"label":"端钩与吊耳","color":null,"kind":"hardware"}],"note":"色带长度表示能量份额，实体运动采用展示尺度。"},"beat-lissajous":{"id":"beat-lissajous","items":[{"label":"合成轨迹","color":"#246f70","kind":"trace"},{"label":"合成位移点","color":"#ae823f","kind":"particle"},{"label":"双轴振镜","color":null,"kind":"hardware"}],"note":"轨迹是正交或同向振动的数学合成，并非绳索。"},"damped-oscillator":{"id":"damped-oscillator","items":[{"label":"金属弹簧","color":null,"kind":"hardware"},{"label":"气阻尼器","color":null,"kind":"hardware"},{"label":"位移方向","color":"#ae823f","kind":"trace"}],"note":"机构行程按展示尺度映射，阻尼响应由理想模型计算。"},"forced-resonance":{"id":"forced-resonance","items":[{"label":"偏心驱动机构","color":null,"kind":"hardware"},{"label":"金属弹簧","color":null,"kind":"hardware"},{"label":"驱动相位","color":"#ae823f","kind":"trace"}],"note":"共振幅度采用有界展示映射，数值读数保持原模型。"},"travelling-wave":{"id":"travelling-wave","items":[{"label":"横波介质","color":"#246f70","kind":"trace"},{"label":"标记质点","color":"#ae823f","kind":"particle"},{"label":"夹线与吸收端","color":null,"kind":"hardware"}],"note":"横向位移放大，标记点随介质振动而非随波前平移。"},"standing-wave":{"id":"standing-wave","items":[{"label":"驻波波形","color":"#246f70","kind":"trace"},{"label":"波节与质点","color":"#ae823f","kind":"particle"},{"label":"张力绳与滑轮","color":null,"kind":"hardware"}],"note":"波形按理想固定端边界计算，横向位移采用展示尺度。"},"wave-interference":{"id":"wave-interference","items":[{"label":"水面位移","color":"#ebf2ee","kind":"surface"},{"label":"同频振源","color":null,"kind":"hardware"}],"note":"水面高度放大，波程差与相位按物理坐标计算。"},"acoustic-doppler":{"id":"acoustic-doppler","items":[{"label":"历史发射波前","color":"#246f70","kind":"trace"},{"label":"声源速度","color":"#246f70","kind":"trace"},{"label":"接收者速度","color":"#ae823f","kind":"trace"}],"note":"波前按周期抽样，空间与时间均采用展示尺度。"},"slit-diffraction":{"id":"slit-diffraction","items":[{"label":"传播路径","color":null,"kind":"trace"},{"label":"传播光点","color":null,"kind":"particle"},{"label":"屏幕相对光强","color":null,"kind":"surface"}],"note":"光线示意传播方向，屏幕显示理想远场衍射强度。"},"thin-film":{"id":"thin-film","items":[{"label":"入射与反射路径","color":null,"kind":"trace"},{"label":"反射强度分布","color":null,"kind":"surface"},{"label":"三点光学平台","color":null,"kind":"hardware"}],"note":"膜厚及横向尺寸采用不同展示尺度，颜色表示反射强度。"},"polarization":{"id":"polarization","items":[{"label":"透振电场示意","color":"#3f6b82","kind":"trace"},{"label":"入射正交分量","color":"#ae823f","kind":"trace"},{"label":"偏振片透振轴","color":null,"kind":"hardware"}],"note":"曲线表示电场方向与振幅，不是实体绳或光线轨迹。"},"thin-lens":{"id":"thin-lens","items":[{"label":"平行入射光线","color":"#ae823f","kind":"trace"},{"label":"过光心光线","color":"#a85e47","kind":"trace"},{"label":"物与像","color":null,"kind":"trace"}],"note":"采用理想薄透镜；虚像由反向延长线表示，距离压缩展示。"},"ideal-gas":{"id":"ideal-gas","items":[{"label":"代表性气体粒子","color":"#246f70","kind":"particle"},{"label":"活塞与密封缸","color":null,"kind":"hardware"},{"label":"定量程压强表","color":null,"kind":"hardware"}],"note":"粒子数量与大小为示意，压强由理想气体状态方程计算。"},"maxwell-speeds":{"id":"maxwell-speeds","items":[{"label":"第一组代表粒子","color":"#246f70","kind":"particle"},{"label":"对照组代表粒子","color":"#ae823f","kind":"particle"},{"label":"抽样速度方向","color":null,"kind":"trace"}],"note":"短线表示部分粒子速度，球数与尺寸不代表真实分子尺度。"},"thermodynamic-paths":{"id":"thermodynamic-paths","items":[{"label":"代表性气体粒子","color":"#246f70","kind":"particle"},{"label":"传热方向","color":"#a85e47","kind":"trace"},{"label":"做功方向","color":"#ae823f","kind":"trace"}],"note":"粒子仅示意；热量、功与状态量按所选理想过程计算。"},"carnot-cycle":{"id":"carnot-cycle","items":[{"label":"代表性气体粒子","color":"#246f70","kind":"particle"},{"label":"传热与做功","color":null,"kind":"trace"},{"label":"热接触鞋","color":null,"kind":"hardware"}],"note":"接触鞋退让对应绝热段，气体按理想可逆循环计算。"},"entropy-processes":{"id":"entropy-processes","items":[{"label":"温度与气体粒子","color":null,"kind":"particle"},{"label":"热流示意点","color":"#ae823f","kind":"particle"},{"label":"热桥或中央刀闸","color":null,"kind":"hardware"}],"note":"自由膨胀采用代表性粒子路径，理想体积比忽略阀孔死体积。"},"lorentz-spacetime":{"id":"lorentz-spacetime","items":[{"label":"光锥","color":"#a96b25","kind":"surface"},{"label":"同时面","color":"#3e7397","kind":"surface"},{"label":"时空事件","color":null,"kind":"particle"}],"note":"光锥与同时面是坐标图形，不是实体装置"},"relativistic-energy":{"id":"relativistic-energy","items":[{"label":"正能量质量壳","color":"#247564","kind":"surface"},{"label":"等能截线","color":"#205d50","kind":"trace"},{"label":"能量与动量投影","color":"#ae823f","kind":"trace"}],"note":"共用静能标度；曲面表示正能量质量壳"},"blackbody-spectrum":{"id":"blackbody-spectrum","items":[{"label":"低温参考","color":"#3f6b82","kind":"trace"},{"label":"当前温度","color":"#ae823f","kind":"trace"},{"label":"高温参考","color":"#246f70","kind":"trace"}],"note":"三线温度为0.75T、T、1.25T；同标度"},"photoelectric-effect":{"id":"photoelectric-effect","items":[{"label":"入射光子","color":"#c39746","kind":"particle"},{"label":"发射与收集电子","color":"#50bfa5","kind":"particle"},{"label":"表面吸收闪光","color":"#50bfa5","kind":"surface"}],"note":"光强为零时光子与电子均关闭；短迹表示示意输运，可切换电子观察"},"compton-scattering":{"id":"compton-scattering","items":[{"label":"入射光子","color":"#ae823f","kind":"trace"},{"label":"散射光子","color":"#aa6b54","kind":"trace"},{"label":"反冲电子","color":"#246f70","kind":"particle"}],"note":"接收器为结构剖视；不模拟有限孔径计量"},"hydrogen-spectrum":{"id":"hydrogen-spectrum","items":[{"label":"跃迁谱线","color":null,"kind":"trace"},{"label":"代表占据点","color":"#246f70","kind":"particle"},{"label":"分光与接收组件","color":null,"kind":"hardware"}],"note":"谱线由里德伯公式计算；点云不是电子轨道"},"matter-wave-uncertainty":{"id":"matter-wave-uncertainty","items":[{"label":"概率包络","color":"#26715e","kind":"surface"},{"label":"复振幅相位 0→2π","color":null,"kind":"surface"},{"label":"初始概率参考","color":"#ae823f","kind":"trace"}],"note":"透明曲面表示概率密度，彩带颜色表示复振幅相位","phaseScale":{"quantity":"arg ψ","unit":"rad","workingColorSpace":"LinearSRGBColorSpace","saturation":0.64,"lightness":0.39,"rule":"h=wrap(phase/(2π)); THREE.Color.setHSL(h,s,l).getHexString()","stops":[{"position":0,"color":"#d16969","label":"0"},{"position":0.041666666666666664,"color":"#d18d69"},{"position":0.08333333333333333,"color":"#d1a869"},{"position":0.125,"color":"#d1be69"},{"position":0.16666666666666666,"color":"#d1d169"},{"position":0.20833333333333334,"color":"#bed169"},{"position":0.25,"color":"#a8d169","label":"π/2"},{"position":0.2916666666666667,"color":"#8dd169"},{"position":0.3333333333333333,"color":"#69d169"},{"position":0.375,"color":"#69d18d"},{"position":0.4166666666666667,"color":"#69d1a8"},{"position":0.4583333333333333,"color":"#69d1be"},{"position":0.5,"color":"#69d1d1","label":"π"},{"position":0.5416666666666666,"color":"#69bed1"},{"position":0.5833333333333334,"color":"#69a8d1"},{"position":0.625,"color":"#698dd1"},{"position":0.6666666666666666,"color":"#6969d1"},{"position":0.7083333333333334,"color":"#8d69d1"},{"position":0.75,"color":"#a869d1","label":"3π/2"},{"position":0.7916666666666666,"color":"#be69d1"},{"position":0.8333333333333334,"color":"#d169d1"},{"position":0.875,"color":"#d169be"},{"position":0.9166666666666666,"color":"#d169a8"},{"position":0.9583333333333334,"color":"#d1698d"},{"position":1,"color":"#d16969","label":"2π"}]}},"infinite-well":{"id":"infinite-well","items":[{"label":"归一化概率密度","color":"#276e60","kind":"surface"},{"label":"复振幅相位 0→2π","color":null,"kind":"surface"},{"label":"无限势边界","color":"#3e7397","kind":"surface"}],"note":"两端振幅为零；相位色不表示概率大小","phaseScale":{"quantity":"arg ψ","unit":"rad","workingColorSpace":"LinearSRGBColorSpace","saturation":0.64,"lightness":0.39,"rule":"h=wrap(phase/(2π)); THREE.Color.setHSL(h,s,l).getHexString()","stops":[{"position":0,"color":"#d16969","label":"0"},{"position":0.041666666666666664,"color":"#d18d69"},{"position":0.08333333333333333,"color":"#d1a869"},{"position":0.125,"color":"#d1be69"},{"position":0.16666666666666666,"color":"#d1d169"},{"position":0.20833333333333334,"color":"#bed169"},{"position":0.25,"color":"#a8d169","label":"π/2"},{"position":0.2916666666666667,"color":"#8dd169"},{"position":0.3333333333333333,"color":"#69d169"},{"position":0.375,"color":"#69d18d"},{"position":0.4166666666666667,"color":"#69d1a8"},{"position":0.4583333333333333,"color":"#69d1be"},{"position":0.5,"color":"#69d1d1","label":"π"},{"position":0.5416666666666666,"color":"#69bed1"},{"position":0.5833333333333334,"color":"#69a8d1"},{"position":0.625,"color":"#698dd1"},{"position":0.6666666666666666,"color":"#6969d1"},{"position":0.7083333333333334,"color":"#8d69d1"},{"position":0.75,"color":"#a869d1","label":"3π/2"},{"position":0.7916666666666666,"color":"#be69d1"},{"position":0.8333333333333334,"color":"#d169d1"},{"position":0.875,"color":"#d169be"},{"position":0.9166666666666666,"color":"#d169a8"},{"position":0.9583333333333334,"color":"#d1698d"},{"position":1,"color":"#d16969","label":"2π"}]}},"quantum-tunneling":{"id":"quantum-tunneling","items":[{"label":"复振幅相位 0→2π","color":null,"kind":"surface"},{"label":"矩形势区域","color":"#b89955","kind":"surface"},{"label":"入射能量线","color":"#ae823f","kind":"trace"}],"note":"面高为概率密度；透射振幅未做视觉增益","phaseScale":{"quantity":"arg ψ","unit":"rad","workingColorSpace":"LinearSRGBColorSpace","saturation":0.64,"lightness":0.39,"rule":"h=wrap(phase/(2π)); THREE.Color.setHSL(h,s,l).getHexString()","stops":[{"position":0,"color":"#d16969","label":"0"},{"position":0.041666666666666664,"color":"#d18d69"},{"position":0.08333333333333333,"color":"#d1a869"},{"position":0.125,"color":"#d1be69"},{"position":0.16666666666666666,"color":"#d1d169"},{"position":0.20833333333333334,"color":"#bed169"},{"position":0.25,"color":"#a8d169","label":"π/2"},{"position":0.2916666666666667,"color":"#8dd169"},{"position":0.3333333333333333,"color":"#69d169"},{"position":0.375,"color":"#69d18d"},{"position":0.4166666666666667,"color":"#69d1a8"},{"position":0.4583333333333333,"color":"#69d1be"},{"position":0.5,"color":"#69d1d1","label":"π"},{"position":0.5416666666666666,"color":"#69bed1"},{"position":0.5833333333333334,"color":"#69a8d1"},{"position":0.625,"color":"#698dd1"},{"position":0.6666666666666666,"color":"#6969d1"},{"position":0.7083333333333334,"color":"#8d69d1"},{"position":0.75,"color":"#a869d1","label":"3π/2"},{"position":0.7916666666666666,"color":"#be69d1"},{"position":0.8333333333333334,"color":"#d169d1"},{"position":0.875,"color":"#d169be"},{"position":0.9166666666666666,"color":"#d169a8"},{"position":0.9583333333333334,"color":"#d1698d"},{"position":1,"color":"#d16969","label":"2π"}]}},"radioactive-decay":{"id":"radioactive-decay","items":[{"label":"母核代表点","color":"#315e9f","kind":"particle"},{"label":"子核代表点","color":"#b8524c","kind":"particle"},{"label":"稳定产物代表点","color":"#29785e","kind":"particle"}],"note":"90个代表点按期望分配，不是随机衰变记录"},"nuclear-binding":{"id":"nuclear-binding","items":[{"label":"组成密度剖面","color":"#218f78","kind":"surface"},{"label":"质子位置","color":"#aa6b54","kind":"particle"},{"label":"中子位置","color":"#3f6b82","kind":"particle"}],"note":"高斯包络是组成示意，不是多体量子态"},"particle-conservation":{"id":"particle-conservation","items":[{"label":"入射代表粒子","color":null,"kind":"particle"},{"label":"候选末态轨迹","color":null,"kind":"trace"},{"label":"分层探测器","color":null,"kind":"hardware"}],"note":"末态仅作守恒筛查；轨迹曲率为示意"}};

;
(function(){
const inactive=(id,p)=>{
 if(id==='slit-diffraction')return p.mode==='single'?['d','N']:p.mode==='double'?['N']:[];
 if(id==='thin-film')return p.mode==='film'?['radius']:[];
 if(id==='polarization')return p.mode==='single'?['beta']:[];
 if(id==='thermodynamic-paths')return p.mode==='isochoric'?['V2']:p.mode==='isothermal'?['T2','dof']:['T2'];
 if(id==='entropy-processes')return p.mode==='contact'?['V1','ratio']:['n2','T2','dof'];
 return [];
};
const horizon=(model,p)=>{
 const v=model.compute(p,0).metrics.map(x=>x.value);
 switch(model.id){
  case 'projectile':return v[1];
  case 'river-crossing':return v[1];
  case 'atwood-machine':return 1.5;
  case 'collision-lab':return 4;
  case 'work-braking':return v[1];
  case 'incline-friction':case 'rolling-race':{const a=model.id==='rolling-race'?v[1]:v[0];return a>0?Math.sqrt(2*p.length/a):Infinity;}
  case 'motional-emf':return 7.2/p.speed;
  case 'thermodynamic-paths':case 'entropy-processes':return 1;
  default:return Infinity;
 }
};
window.PhysicsMechanisms={horizon,records:Object.fromEntries([["projectile","重力提供恒定竖直加速度，水平运动与竖直运动分别满足初始速度分解。","忽略阻力时动能与重力势能之和守恒。最高点只有竖直速度为零，水平速度仍存在。"],["circular-motion","约束提供指向圆心的合力，速度方向沿切线，二者始终垂直。","向心力改变速度方向而不改变速率。固定周期加倍半径，线速度和向心加速度均加倍。"],["river-crossing","船相对水的速度与水相对岸的速度作矢量相加，渡河时间由横河分量决定。","抵消漂移需要上游速度分量等于水速。水速大于船速时无法完全抵消漂移。"],["incline-friction","重力沿坡分量与摩擦力共同决定加速度，静摩擦先随需要增大，达到上限后滑动。","静止时摩擦力并非恒等于 μN。滑动损失的机械能转化为热，临界条件为 tanθ=μ。"],["atwood-machine","同一根不可伸长的绳使两质量具有大小相等、方向相反的加速度，张力连接两侧动力学。","理想绳与滑轮不储能，重力势能下降转化为两质量的总动能。展示行程结束不等于真实加速度消失。"],["collision-lab","短时内力冲量交换动量，恢复系数确定碰后相对分离速度。","总动量守恒。e=1 时动能守恒，e<1 时动能损失进入变形、内能等，不能把动量守恒等同于动能守恒。"],["work-braking","恒定滑动摩擦力产生恒定减速度，速度降到零后停止累计位移。","摩擦功等于动能的减少。固定摩擦系数，初速度加倍使制动距离变为四倍，质量不改变制动距离。"],["rolling-race","重力与静摩擦同时满足质心平动、绕质心转动和无滑动约束。","重力势能分成平动与转动动能。理想静摩擦接触点瞬时速度为零，不消耗机械能；β 越大加速度越小。"],["venturi-flow","连续性要求同一流量通过较小截面时流速增大，伯努利关系给出静压下降。","比较等高截面的静压与动压之和。不能把无黏性压降解释为摩擦损失，负绝对压或气穴超出模型。"],["electric-dipole","各电荷产生的库仑场按矢量叠加，电势按标量相加，探针在中垂线上取值。","等量异号电荷中点电势为零但电场不为零。同号电荷中点的电场相消，电势不相消。"],["gauss-sphere","球对称性使积分面上场强一致，高斯定律将通量与面内电荷关联。","实心球内包围电荷随 r³ 增长，场强随 r 增长。薄球壳内部场为零，球外等效为中心点电荷。"],["dielectric-capacitor","介质极化改变电容。接电源时电压固定，断电时保留原来的自由电荷。","固定电压时 Q、储能随电容增大；电源也参与能量交换。固定电荷时 V 与储能下降。模型描述完全填充，不描述插入比例。"],["rc-circuit","电阻上的电流改变电容自由电荷，电容电压反过来影响回路电流，形成指数暂态。","充电时电源供能，一部分储存在电场中、一部分转为焦耳热。放电时电源隔离，电场能经电阻耗散；电流方向反转。"],["parallel-wires","一根载流导线的磁场对另一根电流施加安培力，左右两力构成相互作用。","同向电流相吸、反向相斥。力每单位长度正比于两电流乘积、反比于距离；中点场为零不意味着相互作用力为零。"],["magnetic-orbit","垂直入射的速度受到洛伦兹力持续偏转，力指向回旋中心，电荷符号决定转向。","磁力不做功，速率与动能保持不变。固定速度将 B 加倍，物理半径与周期减半。显示比例与物理读数分开说明。"],["motional-emf","导体运动时载流子受磁力分离，闭合回路中形成感应电流，磁阻力反向作用于导体。","匀速所需外力输入功率 Fv 等于电功率 εI 与焦耳热 I²R。减小 R 增大电流和阻力，不改变 Blv。导轨行程是有限演示窗口，末帧暂停时读数仍对应匀速条件。"],["rl-circuit","电感通过自感电动势阻碍电流变化，电阻与电源共同决定电流建立或衰减。","通电时电源供能给磁场并发热。断电时同向续流释放磁场能，经电阻耗散；开路电弧不在模型内。"],["rotating-coil","匀速旋转改变穿过绕组的磁通链，感应电动势等于磁通链对时间的负导数。","磁通链极大时电动势为零，四分之一周期后电动势达峰值。当前计算为开路输出，没有负载电流与反作用转矩。"],["harmonic-motion","弹簧恢复力与位移成正比且反向，得到与位移成正比的回复加速度。","位移、速度与加速度按相位关系联动。固定 k 将质量变为四倍，周期变为两倍；改变振幅不改变理想周期。"],["oscillator-energy","弹簧压缩和伸长储存势能，经过平衡点时转化为动能，端点处速度为零。","无阻尼时 K+U 恒定，振幅加倍使总机械能变为四倍。势能零点设在平衡位置。"],["beat-lissajous","两个相干谐振动按方向同线相加形成拍，按正交方向组合形成李萨如轨迹。","拍频是两频率差的绝对值。包络振幅可带符号，强度或幅值重复的拍频不能误用为差频的一半。"],["damped-oscillator","黏性阻力与速度反向，动力学方程跨欠阻尼、临界与过阻尼三类精确解。","瞬时耗散功率为 bv²，机械能满足 dE/dt=−bv²。振幅下降并不意味着每一时刻的位移都单调。"],["forced-resonance","周期驱动力输入能量，阻尼耗能，暂态消失后以驱动频率作稳态运动。","周期平均输入等于耗散。位移幅度峰一般低于固有频率，功率峰位于固有频率，不能混用两种共振。"],["travelling-wave","相位在空间传播，介质质点围绕固定位置振动，质点不随波峰沿传播方向前进。","本参数组用 v=fλ 指定波速。同一无色散介质中 v 固定，λ 与 f 不能独立改变；固定 f 改 λ 对应改变波速条件。"],["standing-wave","同频反向波叠加并满足两端固定条件，只有离散的正规模态频率符合边界。","波节不振动，波腹振幅最大。单一理想驻波的周期平均净能流为零，不能把固定波腹解释为能量向前移动。"],["wave-interference","相干波的位移按相位相加，路径差和初相差共同决定时间平均强度。","相干叠加包含交叉项，不能直接相加强度。亮暗区是空间能量重分布，模型采用等振幅且忽略传播衰减。"],["acoustic-doppler","声源运动改变波前间距，观察者运动改变单位时间遇到的波前数，两项共同决定接收频率。","速度均相对介质定义。声速仍由介质决定，不能把接收频率升高解释成声速升高。只处理亚声速条件。"],["slit-diffraction","每条有限宽度狭缝先形成单缝包络，多缝之间再产生相干干涉因子。","不同模式以各自轴上强度归一化，不能由归一化峰值比较绝对功率。有效缝距不小于缝宽，光栅阶数受正弦条件限制。"],["thin-film","两界面反射与膜内多次往返共同干涉，折射率决定反射符号，光程决定相位。","厚度周期为 λ/(2n)。牛顿环用球面薄隙近似 h=h₀+r²/(2R)，中心明暗还依赖界面相位，不能一律断言中心为暗。"],["polarization","电场在每片偏振片透振轴上的投影决定下一段振幅，强度与振幅平方成正比。","已线偏振光单片检偏用 cos²；非偏振光经过首片先损失一半平均强度。插入中间偏振片改变后续投影，没有产生额外能量。"],["thin-lens","近轴光经薄透镜折射，传播方向的交点形成实像，反向延长线交点形成虚像。","放大率 m=−v/u 含正倒信息。物体位于焦点时出射光平行，像在无穷远，不能用有限坐标伪造焦点像。"],["ideal-gas","热平衡下的分子平均平动能决定温度，宏观状态满足 pV=nRT。","固定体积升温使压强增加；摩尔质量改变热速率但不改变同 n、T、V 的压强。粒子图为统计示意，没有求解分子动力学。"],["maxwell-speeds","平衡分子的三维速度分量服从高斯分布，合成速率得到麦克斯韦分布。","曲线面积表示概率，升温后分布向高速展宽而峰值降低。平均速率、最概然速率与方均根速率是不同统计量。"],["thermodynamic-paths","过程约束决定 p、V、T 的路径，沿路径积分得到对外做功，再由第一定律给出吸热。","采用 ΔU=Q−W，W>0 表示气体对外做功。等容使用 T₂；其他模式由 V₂ 与过程方程确定末温。"],["carnot-cycle","两段可逆等温过程交换热，两段可逆绝热过程连接冷热温度，组成闭合循环。","一周 ΔU=0，净功等于吸热减放热。可逆循环与热库的总熵变为零，效率取决于绝对温度比。"],["entropy-processes","热接触通过能量守恒确定平衡温度，自由膨胀由始末状态计算熵差。","不可逆过程的总熵不减。理想气体绝热自由膨胀 Q=W=0、温度不变但熵增加；进度插值不是实际瞬态流场。"],["lorentz-spacetime","洛伦兹变换把同一事件从一个惯性系映射到另一个，空间和时间坐标共同变化。","保持 c²t²−x² 不变。不同参考系坐标不同不意味着事件改变，时间单位 μs 与位置 m 需要统一换算。"],["relativistic-energy","静止质量与速度通过洛伦兹因子决定总能量和动量，动能是总能量减静止能。","满足 E²−p²c²=m²c⁴。低速回到经典近似，接近光速时动能增长，不能把速度取到或超过 c。"],["blackbody-spectrum","温度决定各波长光子模式的平衡占据，普朗克谱给出谱辐亮度。","Wien 定律描述峰位，Stefan–Boltzmann 定律描述全谱积分。灰体发射率乘在谱和总量上，谱辐亮度与出射度还差角度积分因子。"],["photoelectric-effect","光子能量先克服逸出功，余量给出单个光电子的最大动能，收集极形成理想饱和电流。","频率控制能量上限，光强控制光子通量。低于阈值时强光仍无单光子发射；关光时电流为零，能量上限仍可作条件计算。"],["compton-scattering","单光子与初始静止的自由电子散射，同时满足能量和二维动量守恒。","散射角决定波长增量，反冲电子带走能量与动量。Δλ 不能当作出射波长，反冲电子需要相对论运动学。"],["hydrogen-spectrum","两个氢原子能级的能量差对应光子频率与波长，发射与吸收的能量关系互为逆过程。","所示发射波长取上、下能级差。原子电子不是沿可见光环作经典轨道运动；能级与概率示意承担不同含义。"],["matter-wave-uncertainty","自由高斯波包的各动量分量具有不同相位演化，造成位置概率分布展宽。","初态为最小不确定态，随后 σxσp 一般大于 ℏ/2。质心能量改变德布罗意波长，展宽时间主要由质量和初始宽度决定。"],["infinite-well","硬壁边界使波函数在阱壁为零，离散本征态相干叠加后出现相位演化与概率干涉。","权重参数是高能态概率而非振幅，平均能量按概率加权且保持不变。概率密度随时间变化不代表能量在两能级间跳动。"],["quantum-tunneling","在每个区域求定态波函数，并在势垒两端连续匹配波函数及其导数，得到透反射通量。","R+T=1。深厚势垒才可用指数近似，E=U₀ 使用连续极限；势垒上方也存在反射与共振透射。"],["radioactive-decay","母核按自身衰变常数减少，子核同时接受母核供给并按另一衰变常数减少，稳定产物累积。","三种核的总数守恒，活度为 λN 而非数量本身。同半衰期用 Bateman 连续极限，图标不是独立随机核事件。"],["nuclear-binding","半经验液滴模型累加体积、表面、库仑、不对称与配对项，估算结合能和核质量。","Δm c² 对应总结合能。它描述核种趋势，壳层、具体寿命与实际反应几率不由这套近似确定，负结合能表示此近似不支持束缚。"],["particle-conservation","先检验两体末态所需静止能，再检查电荷、重子数与总轻子数；通过后给出对称两体运动学。","每束输入包含静止能。阈值和量子数守恒是必要筛查，不能据此给出发生概率；不通过时不创建末态粒子。"]].map(([id,flow,energy])=>[id,{flow,energy}])),inactive};


})();

;
window.PhysicsEnglish={
'探索首页':'Home','交互实验':'Experiments','我的项目':'My projects','查找模型或物理概念':'Search experiments or physics concepts','快速上手':'Quick start','导入项目':'Import project','物理仿真实验平台':'Interactive Physics Laboratory','大学物理':'University Physics','交互实验室':'Interactive Laboratory','东南大学 · 物理实验数字展厅':'Southeast University · Digital Physics Exhibition','东南大学 · 大学物理仿真实验平台':'Southeast University · Interactive Physics Laboratory','止于至善':'Strive for perfection','《物理学》第七版 · 上下册核心模型':'Physics, 7th edition · Core models, volumes I and II',
'观察器件结构，调节实验条件，':'Examine the apparatus and adjust the conditions.','把物理过程与定量读数联系起来。':'Connect physical processes with quantitative measurements.','浏览全部实验':'Browse all experiments','进入电子束实验':'Open the electron-beam experiment','电子束磁偏转':'Electron-beam deflection','软件实际画面':'Actual software rendering','实验特写':'Experiment spotlight','按章节探索':'Explore by chapter','上册':'Volume I','下册':'Volume II','力学与电磁学':'Mechanics and electromagnetism','波动、热学与近代物理':'Waves, thermodynamics and modern physics','交互实验':'Interactive experiments','上手范例':'Guided presets','教材章节':'Textbook chapters','器件近景图库':'Apparatus gallery','范例对照':'Preset gallery','查看三维模型':'View the 3D model',
'质点运动学':'Particle kinematics','牛顿运动定律':'Newtonian mechanics','动量与能量守恒':'Momentum and energy','刚体转动与流体':'Rigid bodies and fluids','静电场':'Electrostatics','导体与电介质':'Conductors and dielectrics','恒定磁场':'Magnetostatics','电磁感应与电磁场':'Electromagnetic induction','振动':'Oscillations','波动':'Waves','光学':'Optics','气体动理论':'Kinetic theory','热力学基础':'Thermodynamics','相对论':'Relativity','量子物理':'Quantum physics','原子核与粒子物理':'Nuclear and particle physics',
'探索':'Explore','模型库':'Model library','项目':'Projects','实验':'Experiment','全部模型':'All models','全部实验':'All experiments','全部':'All','章节':'Chapter','收藏':'Favourites','返回模型库':'Back to the library','返回实验列表':'Back to experiments','实验参数':'Parameters','参数':'Parameters','工具':'Tools','机理':'Mechanism','模型与验证':'Model and validation','退出演示':'Exit presentation','演示模式':'Present','空间展示':'3D apparatus','二维分析':'2D analysis','细节近看':'Detail view','现象视角':'Phenomenon view','标注':'Labels','曝光':'Exposure','重置视角':'Reset view','返回概览':'Overview','调节实验条件':'Adjust the conditions','恢复范例':'Reset preset','选择上手范例':'Choose a guided preset','范例向导':'Preset guide','跟随范例引导':'Follow the guide','下一步':'Next','重新跟随引导':'Restart guide','观察与理解':'Observation and explanation','关键观测量':'Key measurements','观测数据与分析':'Measurements and analysis','实时曲线':'Live curves','扫描与拟合':'Scan and fit','方案对比':'Compare configurations','数据表':'Data table','探究笔记':'Lab notes','记录对比':'Capture comparison','播放速度':'Playback speed','暂停':'Pause','播放':'Play','单步推进':'Step forward','重置时间':'Reset time','演示区间结束':'End of demonstration interval',
'作用过程':'Physical process','能量与守恒关系':'Energy and conservation','适用条件':'Assumptions','操作验证':'Try and verify','补充推导与说明':'Further explanation','保存项目':'Save project','导出':'Export','关闭':'Close','项目名称':'Project name','实验笔记':'Lab notes','保存到本地':'Save locally','导出项目':'Export project','下载项目':'Download project','删除本地项目':'Delete local project','继续实验':'Resume experiment','选择一个模型':'Choose a model','从一次实验开始':'Start an experiment','在实验工作台保存项目，它就会出现在这里。':'Projects saved in the laboratory appear here.','项目保存在当前浏览器中。需要长期保留时，请下载 JSON 项目文件。':'Projects are stored in this browser. Download a JSON project file for long-term storage.','保存一个条件，留住一次发现。项目可以继续运行，也可以导出分享。':'Save a configuration, resume the experiment, or export it for sharing.','修改参数后从初始条件重新计算。':'Changing a parameter recalculates from the initial conditions.','当前模式不使用此参数':'Not used in this mode','查看实验装置':'View the apparatus',
'电子束':'Electron beam','磁偏转':'Magnetic deflection','洛伦兹力':'Lorentz force','光电效应':'Photoelectric effect','电子枪':'Electron gun','电子枪结构':'Electron-gun anatomy','光电阴极':'Photocathode','发射表面':'Emission surface','轨迹分析':'Trajectory analysis','完整装置':'Complete apparatus','当前回旋半径':'Cyclotron radius','最大光电子动能':'Maximum photoelectron energy','入射动能':'Incident kinetic energy','磁场条件':'Magnetic field','光源条件':'Illumination','磁感应强度':'Magnetic flux density','入射速率':'Incident speed','入射波长':'Incident wavelength','光强':'Light intensity','全部参数与范例说明 ↗':'All parameters and preset notes ↗','关闭参数':'Close parameters','推进 ¼ 周期':'Advance ¼ period','质子理论对比':'Ideal proton comparison','质子':'Proton','理论对比':'Theoretical comparison','质子入射边界':'Ideal proton injection','入射边界':'Injection boundary','理想质子注入点':'Ideal proton injection point','理想注入点':'Ideal injection point','质子轨迹':'Proton trajectory','电子轨迹':'Electron trajectory','电子束轨迹':'Electron-beam trajectory','电子束源':'Electron source','亥姆霍兹线圈':'Helmholtz coils','磁场区域':'Magnetic-field region','热阴极':'Thermionic cathode','聚焦筒':'Wehnelt cylinder','加速阳极':'Accelerating anode','回返吸收面':'Return-beam absorber','孔径':'Aperture','调节入射速率':'Adjust incident speed','非相对论近似 · E ∝ v²':'Nonrelativistic limit · E ∝ v²','热阴极发射，聚焦电极整形，阳极加速。':'Thermionic emission, electrostatic focusing and anode acceleration.','理想均匀磁场中的回旋运动。根据输入条件计算半径、周期与动能。':'Cyclotron motion in an ideal uniform field. Radius, period and kinetic energy follow the selected conditions.','给定质子入射速度与方向，比较质量和电荷符号对轨迹的影响。此边界不描述质子的产生过程。':'Compare the effects of mass and charge for a prescribed incident proton beam. The injection boundary does not model proton production.','光子能量与逸出功之差给出最大光电子动能。':'Photon energy minus the work function gives the maximum photoelectron kinetic energy.','波长与材料逸出功决定最大光电子动能，光强决定理想饱和电流。':'Wavelength and work function determine maximum electron energy; intensity determines the ideal saturation current.','同种粒子、同速率的磁场对比使用共同尺度；跨粒子种类单独缩放，物理半径见读数。':'Field comparisons use one scale for a fixed species and speed. Different species are rescaled separately; compare physical radii using the readout.','轨道已自动缩放以适应观察窗，读数为理论计算值。':'The orbit is fitted to the viewing window. Readouts are theoretical values.','轨道已自动缩放，请以当前半径读数为准。':'Orbit display rescaled; use the physical-radius readout.','均匀磁场 · 入射方向与磁场垂直':'Uniform field · Incident velocity perpendicular to B','光源已关闭。':'Light source off.','光子能量低于逸出阈值':'Photon energy below the emission threshold','单光子过程 · 理想饱和收集条件':'Single-photon process · Ideal saturated collection',
'保存':'Save','取消':'Cancel','删除':'Delete','确定':'OK','完成':'Done','名称':'Name','单位':'Unit','数值':'Value','当前值':'Current value','参数名':'Parameter','物理量':'Quantity','时间':'Time','初始条件':'Initial conditions','参考':'Reference','图例':'Legend','电流示踪':'Current markers','电压分段指示':'Voltage indicator','剖切储能电容':'Sectioned capacitor','模型暂未载入':'Model not loaded','重新载入':'Retry loading','正在准备器件':'Preparing apparatus','载入三维模型与表面细节':'Loading geometry and surface details','独立实验装配 · 尺度按展示缩放':'Independent apparatus · Display-scaled geometry','物理空间表达 · 尺度按展示缩放':'Physical-space visualisation · Display scale','代表性核群体 · 数量读数为期望值':'Representative nuclei · Population readouts are expectations','核子组成与结合能示意':'Nucleon composition and binding-energy illustration','位置概率密度':'Position probability density','位置概率包络':'Position probability envelope','复波函数相位':'Complex-wavefunction phase','载波相位（未解析）':'Carrier phase (unresolved)','位置标准差 ±σ':'Position spread ±σ','阱内概率密度':'Probability density in the well','硬壁边界':'Infinite-potential boundary','叠加态复相位':'Superposition phase','入射与反射复振幅':'Incident and reflected complex amplitudes','有限高势垒':'Finite potential barrier','透射复振幅':'Transmitted complex amplitude','核子组成与密度示意':'Nucleon composition and density illustration','同数目的分离核子':'The same separated nucleons','结合能释放':'Binding energy released','液滴近似不支持束缚':'Not bound in this liquid-drop approximation','母核群体':'Parent population','子核群体':'Daughter population','稳定产物':'Stable products','当前电荷为零，电场线为空':'Zero charge: no electric-field lines','当前检偏角下透射强度为零':'Zero transmission at this analyser angle','虚像由反向延长线定位，不能用屏直接接收':'Backward ray extensions locate the virtual image; a screen cannot receive it directly','出射光平行，像在无穷远':'Outgoing rays are parallel; the image is at infinity','像位于当前绘图区之外，像距见读数':'Image outside the drawing window; use the image-distance readout','像高小于图示分辨率，放大率见读数':'Image height below display resolution; use the magnification readout',
'超出范围':'Out of range','未找到这个模型':'Model not found','场景绘制异常，请调整参数或重置':'Drawing error: adjust the parameters or reset','已浏览全部步骤':'All steps completed','范例引导结束，可以继续自由调整或记录对比':'Guide completed. Continue adjusting parameters or capture a comparison.','无数据':'No data','请选择参数':'Choose a parameter','开始扫描':'Run scan','执行扫描':'Run scan','拟合':'Fit','运行拟合':'Run fit','导入 CSV':'Import CSV','导出 CSV':'Export CSV','下载 CSV':'Download CSV','导出 PNG':'Export PNG','导出实验摘要':'Export experiment report','三维曝光':'3D exposure','全景':'Overview','正交振动合成':'Orthogonal superposition','同向振动合成与拍':'Collinear superposition and beats','三维库仑电场线':'3D Coulomb-field lines','理想抛射轨迹':'Ideal projectile trajectory','驻波波腹':'Standing-wave antinode','介质质点与波形':'Medium displacement and waveform','期望核数':'Expected nuclei','核子组成示意':'Nucleon composition','液滴估算 B / MeV':'Liquid-drop B / MeV','本近似不支持束缚':'Not bound in this approximation','与同数目分离核子比较':'Compared with the same separated nucleons'
};
window.PhysicsEnglishTerms=Object.entries(window.PhysicsEnglish).filter(([k])=>k.length<=45).sort((a,b)=>b[0].length-a[0].length);

;
(()=>{const rows=String.raw`
初速度 :: Initial speed
仰角 :: Launch angle
发射高度 :: Launch height
轨道半径 :: Orbit radius
周期 :: Period
船相对水速 :: Boat speed relative to water
水流速度 :: Current speed
船首偏角 :: Heading angle
河宽 :: River width
物块质量 :: Block mass
坡角 :: Incline angle
摩擦系数 :: Friction coefficient
斜面长度 :: Incline length
位移 :: Displacement
左侧质量 :: Left mass
右侧质量 :: Right mass
左物块质量 :: Left-block mass
右物块质量 :: Right-block mass
左物块初速 :: Initial left velocity
右物块初速 :: Initial right velocity
恢复系数 :: Coefficient of restitution
坡长 :: Slope length
刚体半径 :: Body radius
惯量系数 β :: Inertia coefficient β
入口半径 :: Inlet radius
喉部半径 :: Throat radius
体积流量 :: Volume flow rate
流体密度 :: Fluid density
入口表压 :: Inlet gauge pressure
左电荷 :: Left charge
右电荷 :: Right charge
电荷间距 :: Charge separation
探针中垂线高度 :: Probe height on the bisector
总电荷 :: Total charge
带电球半径 :: Charged-sphere radius
高斯面半径 :: Gaussian-surface radius
电荷分布 :: Charge distribution
均匀实心球 :: Uniform solid sphere
均匀薄球壳 :: Uniform thin shell
极板面积 :: Plate area
极板间距 :: Plate separation
初始/电源电压 :: Initial / supply voltage
相对介电常数 :: Relative permittivity
边界条件 :: Boundary condition
连接理想电源 :: Connected: fixed voltage
断开电源，固定电荷 :: Disconnected: fixed charge
电容 :: Capacitance
电阻 :: Resistance
电源/初始电压 :: Supply / initial voltage
过程 :: Process
从零充电 :: Charge from zero
从初始电压放电 :: Discharge from initial voltage
左导线电流 :: Left-wire current
右导线电流 :: Right-wire current
导线间距 :: Wire separation
右导线方向 :: Right-wire direction
同向电流 :: Parallel currents
反向电流 :: Opposite currents
粒子 :: Particle
电子 e⁻ :: Electron e⁻
质子 p⁺ :: Proton p⁺
导体棒长度 :: Rod length
匀速拉动速度 :: Constant pulling speed
回路电阻 :: Circuit resistance
电感 :: Inductance
总电阻 :: Total resistance
电源电压 :: Supply voltage
开关过程 :: Switching process
接通电源 :: Switch on
断开电源并续流 :: Switch off with a freewheel path
线圈匝数 :: Number of turns
线圈面积 :: Coil area
旋转频率 :: Rotation frequency
质量 :: Mass
劲度系数 :: Spring constant
振幅 :: Amplitude
初相位 :: Initial phase
曲线 :: Curve
速度 :: Velocity
加速度 :: Acceleration
单个振幅 :: Individual amplitude
频率 f₁ :: Frequency f₁
频率 f₂ :: Frequency f₂
相位差 :: Phase difference
合成方向 :: Superposition directions
同向：拍 :: Collinear: beats
垂直：李萨如 :: Orthogonal: Lissajous
阻尼系数 :: Damping coefficient
初始伸长 :: Initial extension
外力振幅 :: Driving-force amplitude
驱动/固有频率 :: Drive / natural frequency
波长 :: Wavelength
频率 :: Frequency
传播方向 :: Propagation direction
向右 :: Rightward
向左 :: Leftward
弦长 :: String length
张力 :: Tension
线密度 :: Linear density
模态阶数 :: Mode number
波腹振幅 :: Antinode amplitude
源间距 :: Source separation
屏距 :: Screen distance
源相位差 :: Source phase difference
发射频率 :: Emitted frequency
声速 :: Sound speed
声源朝向观察者速度 :: Source velocity towards observer
观察者朝向声源速度 :: Observer velocity towards source
孔径模式 :: Aperture configuration
单缝 :: Single slit
双缝 :: Double slit
多缝光栅 :: Multi-slit grating
缝宽 :: Slit width
缝中心间距 :: Slit-centre separation
光栅缝数 :: Number of grating slits
几何 :: Geometry
平行薄膜 :: Parallel film
球面薄隙：牛顿环 :: Spherical gap: Newton's rings
真空波长 :: Vacuum wavelength
入射介质折射率 :: Incident-medium index
膜折射率 :: Film index
基底折射率 :: Substrate index
膜厚/中心隙 :: Film thickness / central gap
球面曲率半径 :: Radius of curvature
光路 :: Optical configuration
线偏振光与检偏器 :: Linear polarisation and analyser
非偏振光与三片 :: Unpolarised input, three polarisers
入射强度 :: Incident intensity
中片/检偏器角 :: Middle / analyser angle
第三片角 :: Third-polariser angle
透镜类型 :: Lens type
会聚透镜 f>0 :: Converging lens, f>0
发散透镜 f<0 :: Diverging lens, f<0
焦距绝对值 :: Focal-length magnitude
物距 :: Object distance
物高 :: Object height
物质的量 :: Amount of substance
温度 :: Temperature
体积 :: Volume
摩尔质量 :: Molar mass
状态曲线 :: State plot
等温 p–V :: Isothermal p–V
等容 p–T :: Isochoric p–T
比较温度 :: Comparison temperature
速率阈值 :: Speed threshold
过程类型 :: Process type
等温 :: Isothermal
等压 :: Isobaric
等容 :: Isochoric
可逆绝热 :: Reversible adiabatic
初温 :: Initial temperature
初体积 :: Initial volume
末体积（等容忽略） :: Final volume (unused at fixed V)
末温（仅等容） :: Final temperature (fixed V only)
有效自由度 :: Effective degrees of freedom
单原子：3 :: Monatomic: 3
双原子：5 :: Diatomic: 5
热库温度 :: Hot-reservoir temperature
冷库温度 :: Cold-reservoir temperature
工质物质的量 :: Working-gas amount
起点体积 :: Starting volume
等温膨胀比 :: Isothermal expansion ratio
不可逆过程 :: Irreversible process
有限热体热接触 :: Two finite bodies in thermal contact
理想气体自由膨胀 :: Ideal-gas free expansion
气体/热体 1 物质的量 :: Amount in gas / body 1
热体 2 物质的量 :: Amount in body 2
初温 T₁ :: Initial temperature T₁
初温 T₂ :: Initial temperature T₂
初体积（自由膨胀） :: Initial volume (free expansion)
自由膨胀体积比 :: Free-expansion volume ratio
相对速度 β :: Relative speed β
事件位置 x :: Event position x
事件时刻 t :: Event time t
速度 β :: Speed β
静止能 m₀c² :: Rest energy m₀c²
温度 T :: Temperature T
灰体发射率 ε :: Grey-body emissivity ε
探测波长 λ :: Probe wavelength λ
逸出功 W :: Work function W
入射波长 λ :: Incident wavelength λ
光子散射角 θ :: Photon scattering angle θ
终止能级 nₗ :: Lower level nₗ
能级阶差 nᵤ−nₗ :: Level difference nᵤ−nₗ
质心动能 K :: Centroid kinetic energy K
初始位置标准差 σ₀ :: Initial position spread σ₀
势阱宽度 L :: Well width L
低能态量子数 n :: Lower-state quantum number n
高能态权重 a :: Higher-state probability a
入射动能 E :: Incident kinetic energy E
势垒高度 U₀ :: Barrier height U₀
势垒宽度 a :: Barrier width a
初始母核数 N₀ :: Initial parent population N₀
个 :: nuclei
母核半衰期 :: Parent half-life
子核半衰期 :: Daughter half-life
质子数 Z :: Proton number Z
中子数 N :: Neutron number N
候选末态 :: Candidate final state
μ⁻ + μ⁺（轻子对） :: μ⁻ + μ⁺ (lepton pair)
π⁻ + π⁺（介子对） :: π⁻ + π⁺ (meson pair)
γ + γ（光子对） :: γ + γ (photon pair)
p + π⁻（守恒反例） :: p + π⁻ (conservation counterexample)
每束总能量 :: Total energy per beam
水平射程 :: Horizontal range
飞行时间 :: Flight time
最高点 :: Maximum height
当前速度 :: Current speed
水平位移 :: Horizontal displacement
高度 :: Height
弹道 :: Trajectory
向心加速度 :: Centripetal acceleration
线速度 :: Tangential speed
角速度 :: Angular speed
位置分量 :: Position component
登陆漂移 :: Landing drift
渡河时间 :: Crossing time
对岸分速度 :: Cross-river velocity
沿岸分速度 :: Along-bank velocity
沿岸位置 :: Along-bank position
横渡位置 :: Cross-river position
岸上航迹 :: Shore-frame trajectory
沿坡加速度 :: Acceleration down the slope
支持力 :: Normal force
实际摩擦力 :: Actual friction force
临界坡角 :: Critical slope angle
沿坡位移 :: Displacement down the slope
右侧向下加速度 :: Right-downward acceleration
绳张力 :: Rope tension
左侧重力 :: Left weight
右侧重力 :: Right weight
相对初始位移 :: Displacement from the initial position
右侧向下 :: Right downward
左侧向下 :: Left downward
碰后左物块速度 :: Final left velocity
碰后右物块速度 :: Final right velocity
动量守恒误差 :: Momentum residual
动能损失 :: Kinetic-energy loss
左物块 :: Left block
右物块 :: Right block
制动距离 :: Stopping distance
停止时间 :: Stopping time
滑动时摩擦力 :: Sliding friction
当前动能 :: Current kinetic energy
制动位移 :: Braking displacement
剩余动能 :: Remaining kinetic energy
摩擦耗散 :: Frictional dissipation
能量 :: Energy
坡底线速度 :: Speed at the bottom
质心加速度 :: Centre-of-mass acceleration
坡底角速度 :: Angular speed at the bottom
转动能占比 :: Rotational-energy fraction
下坡距离 :: Distance down the slope
单位质量能量 :: Energy per unit mass
平动能/m :: Translational energy / m
转动能/m :: Rotational energy / m
入口—喉部压差 :: Inlet–throat pressure difference
入口流速 :: Inlet speed
喉部流速 :: Throat speed
喉部表压 :: Throat gauge pressure
管半径 :: Tube radius
静表压 :: Static gauge pressure
固定流量的静压 :: Static pressure at fixed flow
探针场强 :: Field at probe
探针电势 :: Potential at probe
水平场分量 :: Horizontal field component
竖直场分量 :: Vertical field component
中垂线高度 :: Height on perpendicular bisector
电场分量 :: Electric-field component
高斯面上的场强 :: Field at the Gaussian surface
包围电荷 :: Enclosed charge
电通量 :: Electric flux
Q内 :: Q enclosed
径向距离 :: Radial distance
径向电场 :: Radial electric field
实际电压 :: Actual voltage
自由电荷 :: Free charge
储存能量 :: Stored energy
固定电压 :: Fixed voltage
固定电荷 :: Fixed charge
时间常数 :: Time constant
当前电容电压 :: Current capacitor voltage
当前电流 :: Current
当前储能 :: Stored energy
电容电压 :: Capacitor voltage
单位长度作用力 :: Force per unit length
中点磁场 :: Midpoint magnetic field
左电流产生于右线的场 :: Left-wire field at the right wire
距左导线距离 :: Distance from left wire
单根左导线磁场 :: Single left-wire field
回旋半径 :: Cyclotron radius
回旋周期 :: Cyclotron period
动能 :: Kinetic energy
磁场做功 :: Magnetic work
感应电动势 :: Induced emf
感应电流 :: Induced current
所需外力 :: Required external force
机械输入 = 热功率 :: Mechanical input = heating power
拉动速度 :: Pulling speed
功率 :: Power
机械输入功率 :: Mechanical input power
电阻热功率 :: Joule-heating power
自感电动势 :: Self-induced emf
当前磁场能 :: Magnetic-field energy
电流 :: Current
电动势峰值 :: Peak emf
正弦有效值 :: Sinusoidal RMS value
当前磁通链 :: Flux linkage
当前电动势 :: Instantaneous emf
角频率 :: Angular frequency
当前位移 :: Current displacement
总机械能 :: Total mechanical energy
势能 :: Potential energy
最大速率 :: Maximum speed
总能量 :: Total energy
拍频 :: Beat frequency
频率比 :: Frequency ratio
最大合成振幅上界 :: Upper bound on resultant amplitude
合位移 :: Resultant displacement
合振动 :: Resultant oscillation
正包络 :: Upper envelope
负包络 :: Lower envelope
参数轨迹 :: Parametric trajectory
阻尼比 :: Damping ratio
临界阻尼系数 :: Critical damping coefficient
当前机械能 :: Mechanical energy
当前耗散功率 :: Dissipated power
精确阻尼解 :: Exact damped solution
稳态振幅 :: Steady-state amplitude
相位滞后 :: Phase lag
平均吸收功率 :: Mean absorbed power
位移峰频率比 :: Displacement-peak frequency ratio
驱动频率 :: Drive frequency
幅频响应 :: Amplitude response
波速 :: Wave speed
波数 :: Wave number
最大质点速率 :: Maximum medium-particle speed
位置 :: Position
横向位移 :: Transverse displacement
当前波形 :: Instantaneous waveform
模态频率 :: Mode frequency
波节数量 :: Number of nodes
弦上位置 :: Position on string
瞬时驻波 :: Instantaneous standing wave
振幅包络 :: Amplitude envelope
中央相对强度 :: Central relative intensity
远场条纹间距近似 :: Far-field fringe spacing
间距/波长 :: Separation / wavelength
屏上坐标 :: Screen coordinate
平均强度 :: Mean intensity
精确路径差强度 :: Exact path-difference intensity
接收频率 :: Received frequency
前方波长 :: Forward wavelength
后方波长 :: Backward wavelength
声源马赫数 :: Source Mach number
多普勒频移 :: Doppler shift
单缝首暗纹角 :: First single-slit minimum
有效缝距 :: Effective slit separation
有效缝数 :: Effective slit count
衍射角 :: Diffraction angle
归一化强度 :: Normalised intensity
衍射强度 :: Diffraction intensity
单缝包络 :: Single-slit envelope
当前/中心反射率 :: Current / central reflectance
厚度周期 :: Thickness period
四分之一波厚度 :: Quarter-wave thickness
膜厚 :: Film thickness
反射率 :: Reflectance
完整薄膜反射 :: Full thin-film reflectance
离轴半径 :: Off-axis radius
透射强度 :: Transmitted intensity
透射比例 :: Transmission
首片后强度 :: Intensity after the first polariser
检偏器/中片角 :: Analyser / middle angle
马吕斯透射 :: Malus-law transmission
像距（焦点处用状态说明） :: Image distance (status at focus)
横向放大率 :: Lateral magnification
带符号焦距 :: Signed focal length
像在无穷远 :: Image at infinity
像距 :: Image distance
虚像分支 :: Virtual-image branch
实像分支 :: Real-image branch
气体压强 :: Gas pressure
方均根速率 :: RMS speed
单分子平均平动能 :: Mean translational energy per molecule
质量密度 :: Mass density
压强 :: Pressure
等温线 :: Isotherm
等容线 :: Isochore
最概然速率 :: Most probable speed
平均速率 :: Mean speed
阈值以上概率（数值积分） :: Probability above threshold (numerical)
速率概率密度 :: Speed probability density
速率 :: Speed
末态累计对外做功 :: Final cumulative work by gas
末态累计吸热 :: Final cumulative heat absorbed
末态内能变化 :: Final internal-energy change
末温 :: Final temperature
当前温度 :: Current temperature
当前压强 :: Current pressure
准静态路径 :: Quasistatic path
可逆热机效率 :: Reversible-engine efficiency
每循环净功 :: Net work per cycle
从热库吸热 :: Heat from hot reservoir
向冷库放热量 :: Heat to cold reservoir
热库总熵变化 :: Total reservoir entropy change
高温等温膨胀 :: Hot isothermal expansion
绝热膨胀 :: Adiabatic expansion
低温等温压缩 :: Cold isothermal compression
绝热压缩 :: Adiabatic compression
末态整体熵变 :: Final total entropy change
末态部分 1 熵变 :: Final entropy change of part 1
末态部分 2 熵变 :: Final entropy change of part 2
平衡/末态温度 :: Equilibrium / final temperature
末态热体 1 吸热 :: Final heat absorbed by body 1
当前整体熵变 :: Current total entropy change
状态演示进度 u（非时间） :: State progress u (not physical time)
熵变 :: Entropy change
整体 :: Total
部分 1 :: Part 1
部分 2 :: Part 2
洛伦兹因子 :: Lorentz factor
运动系位置 :: Moving-frame position
运动系时刻 :: Moving-frame time
不变间隔 :: Invariant interval
时间坐标 :: Time coordinate
向右光线 :: Rightward light ray
向左光线 :: Leftward light ray
运动系空间轴 t′=0 :: Moving-frame spatial axis t′=0
动量乘光速 :: Momentum times c
经典动能 :: Classical kinetic energy
相对论动能 :: Relativistic kinetic energy
峰值波长 :: Peak wavelength
总辐射出射度 :: Total radiant exitance
探测谱辐亮度 :: Spectral radiance at probe
谱辐亮度 :: Spectral radiance
灰体波长谱 :: Grey-body wavelength spectrum
光子能量 :: Photon energy
遏止电压 :: Stopping potential
截止波长 :: Cutoff wavelength
理想饱和电流密度 :: Ideal saturation-current density
最大动能 :: Maximum kinetic energy
逸出功 :: Work function
波长增加 :: Wavelength shift
出射波长 :: Scattered wavelength
反冲电子动能 :: Recoil-electron kinetic energy
入射光子能量 :: Incident photon energy
出射光子能量 :: Scattered photon energy
跃迁波长 :: Transition wavelength
上能级能量 :: Upper-level energy
下能级能量 :: Lower-level energy
电离能 :: Ionisation energy
谱线位置示意 :: Spectral-line positions
归一化 :: Normalised
六条跃迁的等高位置标记 :: Equal-height markers for six transitions
德布罗意波长 :: de Broglie wavelength
当前位置标准差 :: Current position spread
动量标准差 :: Momentum spread
展宽时间尺度 :: Spreading time scale
相对质心位置 :: Position relative to centroid
概率密度 :: Probability density
当前高斯概率密度 :: Current Gaussian density
平均能量 :: Mean energy
低态能量 :: Lower-state energy
高态能量 :: Higher-state energy
相对相位周期 :: Relative-phase period
总概率（解析） :: Total probability (analytic)
阱内位置 :: Position in well
相干叠加态 :: Coherent superposition
低态本征概率密度 :: Lower eigenstate density
精确透射率 :: Exact transmission
反射率 R :: Reflection R
衰减指数 :: Decay exponent
入射能量 / 势垒高度 :: Incident energy / barrier height
透射概率 :: Transmission probability
精确边界匹配 :: Exact boundary matching
指数近似（仅 E<U₀） :: Exponential approximation (E<U₀ only)
内区相位 :: Internal phase
母核期望数 :: Expected parent population
子核期望数 :: Expected daughter population
稳定终核期望数 :: Expected stable population
总活度 :: Total activity
期望核数量 :: Expected nuclei
母核 A :: Parent A
子核 B :: Daughter B
稳定核 C :: Stable C
每核子结合能（估算） :: Estimated binding energy per nucleon
总结合能（估算） :: Estimated total binding energy
核质量（估算） :: Estimated nuclear mass
质量亏损 :: Mass defect
不对称能代价 :: Asymmetry-energy cost
质量数 :: Mass number
每核子结合能 :: Binding energy per nucleon
近似稳定线上的液滴模型 :: Liquid-drop estimate near the stability line
质心能量 :: Centre-of-mass energy
末态静止能阈值 :: Final-state rest-energy threshold
运动学候选末态 pc :: Kinematic candidate momentum pc
电荷差 :: Charge difference
重子数差 :: Baryon-number difference
轻子数差 :: Lepton-number difference
两体末态动量乘光速 :: Two-body final-state momentum times c
μ 子对 :: Muon pair
π 介子对 :: Pion pair
`.trim().split('\n');for(const row of rows){const [a,b]=row.split(' :: ');window.PhysicsEnglish[a]=b;}window.PhysicsEnglishTerms=Object.entries(window.PhysicsEnglish).filter(([k])=>k.length<=55).sort((a,b)=>b[0].length-a[0].length);})();

;
(()=>{const rows=[
['projectile','Projectile motion','Explore range, apex and flight time by changing the launch conditions.','Gravity produces constant vertical acceleration while horizontal velocity remains constant. Resolve the initial velocity into independent horizontal and vertical components.','Without drag, kinetic plus gravitational potential energy is conserved. At the apex only the vertical velocity is zero; the projectile still moves horizontally.'],
['circular-motion','Circular motion and centripetal acceleration','Compare tangential velocity with radial acceleration.','The constraint supplies an inward resultant force. Velocity is tangent to the circle and perpendicular to the centripetal acceleration.','The inward force changes direction without changing speed. At fixed period, doubling radius doubles both tangential speed and centripetal acceleration.'],
['river-crossing','River crossing and relative velocity','Combine the boat velocity and water current in the shore frame.','Add the boat velocity relative to water to the water velocity relative to shore. The cross-river component determines crossing time.','An upstream component can cancel drift only when the boat is sufficiently fast. Opposing the current does not necessarily minimise crossing time.'],
['incline-friction','Inclined plane and friction','Find the threshold between rest and sliding.','The downslope component of gravity competes with friction. Static friction adjusts to the required value up to its limiting magnitude; kinetic friction opposes sliding.','Static friction is not always equal to μN. During sliding, the loss of mechanical energy becomes thermal energy. The ideal threshold satisfies tanθ=μ.'],
['atwood-machine','Atwood machine','Relate two hanging masses through one rope and pulley.','An inextensible rope gives the two masses equal acceleration magnitudes in opposite directions. A common tension couples their equations of motion.','The ideal rope and pulley store no energy. Decreasing gravitational potential energy becomes the kinetic energy of both masses. Ending the display interval does not make the physical acceleration vanish.'],
['collision-lab','One-dimensional collisions','Compare momentum conservation with kinetic-energy loss.','Internal impulses exchange momentum during the short collision. The coefficient of restitution sets the relative separation speed after impact.','Total momentum is conserved. Kinetic energy is conserved only for e=1; with e<1, some energy becomes deformation and internal energy.'],
['work-braking','Braking and work–energy','Investigate stopping distance and frictional dissipation.','Constant kinetic friction produces a constant deceleration. Position stops accumulating once the velocity reaches zero.','Frictional work equals the decrease in kinetic energy. Doubling initial speed quadruples stopping distance; changing mass does not change this distance at fixed friction coefficient.'],
['rolling-race','Rolling bodies and rotational inertia','Study how mass distribution affects rolling acceleration.','Gravity and static friction satisfy translational motion, rotational motion and the no-slip constraint simultaneously.','Potential energy becomes translational and rotational kinetic energy. Ideal static friction does no work at the instantaneous contact point. A larger inertia coefficient β gives a smaller acceleration.'],
['venturi-flow','Venturi flow and Bernoulli pressure','Link area, speed and static pressure in a variable-section tube.','Continuity makes the speed increase where the cross-sectional area decreases. Bernoulli’s equation then gives a decrease in static pressure.','For equal-height sections, static plus dynamic pressure is constant. This ideal pressure difference is not a viscous loss; cavitation and negative absolute pressure lie outside the model.'],
['electric-dipole','Point-charge fields and potential','Superpose the fields and potentials of two charges.','Coulomb electric fields add as vectors and potentials add as scalars. The probe samples the perpendicular bisector of the charge pair.','For equal opposite charges, midpoint potential is zero but the field is not. For equal like charges, midpoint fields cancel while potentials add.'],
['gauss-sphere','Gauss’s law and spherical charge','Compare a uniformly charged solid sphere with a thin shell.','Spherical symmetry makes the field constant over a concentric Gaussian surface. Gauss’s law relates the flux to the enclosed charge.','Inside a uniform solid sphere, enclosed charge grows as r³ and field strength grows as r. A uniform thin shell has zero internal field; outside, either distribution acts as a point charge.'],
['dielectric-capacitor','Dielectric capacitor','Compare fixed-voltage and fixed-charge boundary conditions.','Polarisation changes capacitance. A connected ideal source holds voltage fixed; after disconnection the free charge is retained.','At fixed voltage, charge and stored energy increase with capacitance and the source exchanges energy. At fixed charge, voltage and stored energy decrease. The model describes complete filling, not partial insertion.'],
['rc-circuit','RC charging and discharging','Observe exponential voltage and current transients.','Current through the resistor changes the capacitor charge. The resulting capacitor voltage changes the driving voltage across the resistor, producing an exponential transient.','During charging the source supplies energy that is divided between electric-field storage and Joule heating. During discharge the source is isolated, stored energy dissipates and current reverses.'],
['parallel-wires','Forces between parallel currents','Compare attraction, repulsion and the midpoint magnetic field.','The magnetic field of one wire exerts an Ampère force on the current in the other. The two forces form an interaction pair.','Parallel currents attract and opposite currents repel. Force per unit length is proportional to the current product and inversely proportional to separation. A zero midpoint field does not imply zero interaction force.'],
['magnetic-orbit','Charged particles in a magnetic field','Compare electron and ideal-proton trajectories in a uniform field.','The Lorentz force continually turns a perpendicular incident velocity. Charge sign determines the rotation sense; mass and field determine radius and period.','Magnetic force does no work, so speed and kinetic energy stay constant. Doubling B halves physical radius and period. The electron tube and ideal proton injection boundary are distinct; different species use separate display scales.'],
['motional-emf','Motional emf and Lenz’s law','Compare mechanical input with electrical heating.','Moving charge carriers experience a magnetic force that separates charge along the rod. A closed circuit carries an induced current whose magnetic force opposes the motion.','Maintaining constant speed requires external power Fv=εI=I²R. Reducing R increases current and magnetic drag but does not change Blv. The finite display interval does not imply that emf disappears at the last frame.'],
['rl-circuit','RL switching and magnetic energy','Observe current build-up and same-direction freewheel decay.','Self-induction opposes changes in current. The inductor, resistor and source determine exponential current build-up or decay.','When switched on, the source supplies magnetic-field energy and Joule heat. After isolation, current continues in the same direction through a closed freewheel path while stored magnetic energy dissipates. Open-circuit arcs are not modelled.'],
['rotating-coil','Rotating-coil generator','Relate changing flux linkage to sinusoidal emf.','Uniform rotation changes the flux linkage of the winding. Induced emf is the negative time derivative of that linkage.','At maximum flux linkage the emf is zero; a quarter-cycle later its magnitude is maximal. The calculated output is open circuit, with no load current or reaction torque.'],
['harmonic-motion','Simple harmonic motion','Explore displacement, velocity, acceleration and period.','The spring restoring force is proportional and opposite to displacement. This produces acceleration proportional and opposite to displacement.','The displacement, velocity and acceleration have fixed phase relations. At fixed spring constant, quadrupling mass doubles period. Changing amplitude does not change the ideal period.'],
['oscillator-energy','Energy in a harmonic oscillator','Track the exchange between elastic and kinetic energy.','A stretched or compressed spring stores potential energy. Energy becomes kinetic as the mass passes through equilibrium; speed is zero at either turning point.','Without damping, K+U is constant. Doubling amplitude quadruples total mechanical energy. The elastic potential-energy zero is at equilibrium.'],
['beat-lissajous','Beats and Lissajous figures','Superpose two oscillations along the same or perpendicular directions.','Collinear coherent oscillations produce beats. Combining perpendicular components produces a Lissajous trajectory.','Beat frequency is the absolute difference of the component frequencies. A signed amplitude envelope must not be confused with the repetition frequency of its magnitude or intensity.'],
['damped-oscillator','Damped harmonic motion','Compare underdamped, critical and overdamped responses.','Viscous drag opposes velocity. The exact equation of motion has underdamped, critically damped and overdamped solutions.','Mechanical energy satisfies dE/dt=−bv². A decaying oscillation amplitude does not mean that displacement itself decreases monotonically at every instant.'],
['forced-resonance','Driven oscillations and resonance','Compare amplitude, phase lag and mean absorbed power.','A periodic force supplies energy while damping removes it. Once transients have decayed, the oscillator responds at the driving frequency.','Cycle-averaged input equals dissipation. The displacement-amplitude peak is generally below the natural frequency; the power peak occurs at the natural frequency. These are different resonance criteria.'],
['travelling-wave','Travelling transverse wave','Distinguish travelling phase from local medium motion.','Phase propagates through the medium while each material point oscillates about a fixed location. The medium does not travel forward with a crest.','Each parameter set specifies v=fλ. Wave speed is fixed in one nondispersive medium; changing λ at fixed f compares different speed conditions. The small-amplitude model does not calculate wave-energy transport.'],
['standing-wave','Standing waves on a string','Connect tension, linear density and normal-mode nodes.','Incident and reflected waves combine to satisfy fixed-end boundary conditions. Only discrete wavelengths fit the string.','The normal modes satisfy fn=n√(T/μ)/(2L). Nodes remain fixed while antinodes oscillate. An ideal standing wave has no net time-averaged energy transport along the string.'],
['wave-interference','Two-source interference','Compare exact path differences with the far-field approximation.','Two coherent sources superpose with a phase determined by path difference and their initial phase offset.','Constructive and destructive regions redistribute intensity through interference. The familiar fringe-spacing formula requires the far-field and small-angle limits; the displayed path calculation uses exact distances.'],
['acoustic-doppler','Acoustic Doppler effect','Separate source motion from observer motion relative to the medium.','A moving source changes wavefront spacing; a moving observer changes the rate at which wavefronts are encountered.','All velocities are relative to the stationary medium. The two effects are not interchangeable through a single relative velocity. The model is subsonic and does not simulate shock waves.'],
['slit-diffraction','Single slit, double slit and grating','Separate finite-slit diffraction from multi-slit interference.','Each finite slit produces a diffraction envelope. Coherent interference between slits multiplies that envelope and determines the fine peaks.','The first single-slit minimum obeys a sinθ=λ. More slits narrow the principal peaks without changing their positions. Each configuration is normalised to its own axial maximum, so absolute optical powers are not compared.'],
['thin-film','Thin-film interference and Newton’s rings','Study interface phase, thickness and reflected intensity.','Reflections at both interfaces and repeated internal reflections combine according to optical thickness and the refractive indices.','Reflection phase changes depend on the index ordering. A Newton’s-ring centre is not universally dark. Quarter-wave cancellation also requires index matching; the model includes multiple reflections.'],
['polarization','Polarisation and Malus’s law','Compare a linear analyser with three sequential polarisers.','A polariser transmits the projection of the incident electric field onto its axis. Intensity is proportional to the square of the transmitted amplitude.','Unpolarised light loses half its mean intensity at the first ideal polariser. Inserting a tilted middle polariser between crossed outer polarisers can permit transmission without increasing total energy.'],
['thin-lens','Thin lenses and image formation','Explore real images, virtual images and the focal limit.','The thin-lens equation relates object distance, focal length and image distance. Principal rays determine the image position and magnification.','A real image can be received on a screen. Backward ray extensions locate a virtual image, which cannot be received directly. At the focal plane the outgoing rays are parallel and the image is at infinity.'],
['ideal-gas','Ideal gas and molecular motion','Connect macroscopic pressure with representative molecular motion.','Elastic molecular impacts exchange momentum with the walls. Kinetic theory connects the statistical velocity distribution to pressure and temperature.','The analytical state obeys pV=nRT and mean translational energy per molecule is 3kT/2. Representative moving particles illustrate this state; their sampled impacts do not generate the pressure readout.'],
['maxwell-speeds','Maxwell speed distribution','Compare characteristic speeds and the high-speed tail.','Three Gaussian velocity components produce the Maxwell distribution of speed. Temperature broadens the distribution and moves its characteristic speeds.','The distribution area is probability, not a molecule count. The most probable, mean and RMS speeds are distinct and increase as √(T/M). The probability above a threshold is integrated numerically.'],
['thermodynamic-paths','Thermodynamic paths and the first law','Compare isothermal, isobaric, isochoric and reversible adiabatic paths.','A prescribed quasistatic path determines pressure, temperature, heat and work between initial and final states.','With work by the gas positive, ΔU=Q−W. Isothermal ideal-gas paths have ΔU=0; isochoric paths have W=0; reversible adiabatic paths have Q=0. Heat and work depend on the path.'],
['carnot-cycle','Carnot cycle and efficiency limit','Follow the four reversible stages between two reservoirs.','Two isothermal stages exchange heat with the reservoirs and two reversible adiabatic stages connect their temperatures.','The working gas returns to its initial state, so net heat equals net work. Reversible reservoir entropy changes cancel. Efficiency 1−Tc/Th depends only on absolute reservoir temperatures, while work also depends on amount and expansion ratio.'],
['entropy-processes','Irreversibility and entropy generation','Compare thermal equilibration with free expansion.','For an isolated pair of finite bodies, heat exchange approaches a common temperature. Ideal-gas expansion into vacuum increases accessible volume without heat or work.','Energy conservation fixes the equilibrium temperature. Total entropy does not decrease. Intermediate states are illustrative progress, not a solved transient temperature field or molecular-flow history.'],
['lorentz-spacetime','Lorentz spacetime and simultaneity','Transform events while preserving the spacetime interval.','A Lorentz transformation mixes space and time coordinates between inertial frames. Light cones define causal regions and simultaneity depends on the observer.','The interval c²t²−x² is invariant. Different coordinate values describe the same event; tilted coordinate axes do not indicate a physical force or a curved spacetime.'],
['relativistic-energy','Relativistic momentum and energy','Compare relativistic energy with the classical low-speed limit.','Energy and momentum follow the Lorentz factor and lie on the positive-energy mass shell. Rest energy is included in total energy.','E²−(pc)²=(m₀c²)². Classical kinetic energy is accurate only at low speed. The plotted mass-shell height and momentum share a common rest-energy scale.'],
['blackbody-spectrum','Black-body radiation','Explore temperature, emissivity and wavelength-dependent radiance.','Planck’s wavelength spectrum gives the spectral radiance. Temperature shifts the peak and strongly changes integrated radiant exitance.','Wien’s law fixes the peak wavelength and Stefan–Boltzmann’s law gives total exitance. Grey-body emissivity scales intensity without changing the ideal spectral shape. Display colour is approximate and tone mapped.'],
['photoelectric-effect','Photoelectric effect','Separate the roles of wavelength, work function and intensity.','A photon supplies hν. Emission requires enough energy to overcome the work function, and the maximum electron kinetic energy is hν−W.','Below threshold there are no emitted electrons in the ideal model. Above threshold, intensity changes ideal saturation-current density without changing maximum electron energy. Stopping potential measures Kmax/e.'],
['compton-scattering','Compton scattering','Relate scattering angle to photon wavelength and electron recoil.','A photon scatters from an initially stationary free electron. Energy and two-dimensional momentum are conserved together.','The wavelength increase depends on scattering angle, not incident wavelength. The recoil electron carries energy and momentum and requires relativistic kinematics. A wavelength shift is not the final wavelength itself.'],
['hydrogen-spectrum','Hydrogen levels and spectral lines','Connect energy-level differences to emitted photon wavelengths.','Differences between discrete hydrogen energy levels determine photon frequency and wavelength. Emission and absorption reverse the energy exchange.','The spectrum is based on level differences. Electron probability illustrations are not classical orbits, and equal-height line markers show positions rather than predicted line intensities.'],
['matter-wave-uncertainty','Matter waves and Gaussian-packet spreading','Track wavelength, position spread and momentum uncertainty.','A free Gaussian packet combines momentum components with different phase evolution. This produces spreading about the moving centroid.','The initial packet is minimum uncertainty. Later σxσp is generally larger than ℏ/2. Centroid energy determines de Broglie wavelength; mass and initial width set the principal spreading time scale.'],
['infinite-well','Infinite well and coherent superposition','Observe how fixed boundaries produce discrete states and interference.','The wavefunction vanishes at the hard walls. A coherent superposition of two stationary states develops a changing relative phase.','The higher-state weight is a probability, not an amplitude. Mean energy is the probability-weighted sum and stays constant, even while the probability density changes.'],
['quantum-tunneling','Quantum tunnelling through a finite barrier','Compare exact matching with the thick-barrier approximation.','Stationary wavefunctions and their derivatives are matched continuously at both barrier boundaries to obtain reflected and transmitted flux.','R+T=1. The exponential approximation is valid only for a sufficiently thick, high barrier. At E=U₀ use the continuous limit; above the barrier, reflection and resonant transmission still occur.'],
['radioactive-decay','Two-stage radioactive decay','Distinguish expected populations, representative markers and activity.','Parent nuclei decay at their own rate. Daughter nuclei are supplied by parent decay while also decaying, and stable products accumulate.','The three populations sum to the initial population. Activity is λN, not the population itself. Equal decay constants require the Bateman limiting solution. The markers represent expectations, not sampled individual decay histories.'],
['nuclear-binding','Nuclear binding and mass defect','Compare composition with the same separated nucleons.','The semi-empirical liquid-drop model combines volume, surface, Coulomb, asymmetry and pairing contributions to estimate binding energy and nuclear mass.','Mass defect times c² corresponds to total binding energy. This approximation does not determine shell structure, lifetime or reaction probability. Negative estimated binding indicates no bound state in this approximation.'],
['particle-conservation','Particle collisions and conservation screening','Check two-body thresholds and additive quantum numbers.','The selected final state must fit within the centre-of-mass energy and conserve charge, baryon number and total lepton number. Allowed candidates receive symmetric two-body kinematics.','Each incoming beam energy includes rest energy. Threshold and conservation checks are necessary screening conditions, not a prediction of reaction probability. Failed candidates produce no final-state particles.'],
];
window.PhysicsEnglishModels={};const byId=Object.fromEntries(window.PHYSICS_MODELS.map(m=>[m.id,m]));
for(const [id,title,description,flow,energy]of rows){const m=byId[id],e={title,description,flow,energy};window.PhysicsEnglishModels[id]=e;window.PhysicsEnglish[m.title]=title;window.PhysicsEnglish[m.description]=description;window.PhysicsEnglish[m.explanation]=flow+' '+energy;const mechanism=window.PhysicsMechanisms?.records[id];if(mechanism){window.PhysicsEnglish[mechanism.flow]=flow;window.PhysicsEnglish[mechanism.energy]=energy;}}
window.PhysicsEnglishTerms=Object.entries(window.PhysicsEnglish).filter(([k])=>k.length>=2&&k.length<=55).sort((a,b)=>b[0].length-a[0].length);
})();

;
/* Parallel English catalogue; never mutates the simulation or saved project. */
window.registerPhysicsEnglishDetails=entries=>{
 const models=Object.fromEntries(window.PHYSICS_MODELS.map(m=>[m.id,m]));
 for(const [id,entry]of Object.entries(entries)){
  const m=models[id];if(!m)throw Error('Unknown language model: '+id);
  if(entry.a.length!==m.assumptions.length||entry.p.length!==m.presets.length)throw Error('Incomplete English model: '+id);
  if(entry.f)window.PhysicsEnglish[m.formula]=entry.f;
  if(entry.e)window.PhysicsEnglish[m.explanation]=entry.e;
  m.assumptions.forEach((s,i)=>window.PhysicsEnglish[s]=entry.a[i]);
  m.presets.forEach((p,i)=>{const en=entry.p[i];if(en.length!==p.steps.length+3)throw Error('Incomplete English preset: '+id+'/'+i);
   [p.name,p.description,...p.steps,p.insight].forEach((s,j)=>window.PhysicsEnglish[s]=en[j]);
  });
 }
};

;
registerPhysicsEnglishDetails({
'projectile':{a:['Uniform gravity, g = 9.81 m/s²','No air resistance; ideal landing height y = 0. The mechanical ball stops at its first apparatus contact; curves and readouts retain the ideal trajectory.'],p:[
['45° reference','Equal launch and landing heights give symmetric ascent and descent.','Play and follow the mint-coloured ball.','At the apex, compare horizontal and vertical velocity arrows.','Change the angle to 35° and compare range.','At equal heights, 45° maximises range and ascent and descent take equal times.'],
['Elevated launch','A raised launch platform gives more flight time at the same initial speed.','Record the range and flight time.','Gradually reduce the launch height to 0 m.','At a height of 10 m, compare 35° with 45°.','For an elevated launch, the range-maximising angle is below 45°.'],
['Nearly vertical','A steep launch gives a higher apex but a shorter range.','Observe motion near the apex.','Compare the two velocity arrows.','Keep initial speed fixed and reduce the angle to 30°.','Horizontal motion continues at the apex. Maximum height and maximum range require different angles.']]},
'circular-motion':{a:['A point mass moves at constant speed in a horizontal circle.','A continuous centripetal constraint is provided; its driving mechanism is outside the model.'],p:[
['Velocity and acceleration','Observe the perpendicular velocity and acceleration vectors.','Play and follow the point on the orbit.','Identify the tangential velocity at the rightmost point.','Follow a full revolution and check that acceleration always points inward.','Velocity changes direction while speed remains constant.'],
['Double the radius','At fixed period, radius controls linear speed.','Record speed and centripetal acceleration.','Reduce the radius from 4 m to 2 m.','Compare the factors by which the two values decrease.','At fixed period, both v and aᶜ are proportional to radius.'],
['Rapid rotation','A shorter period increases centripetal acceleration quadratically.','Record acceleration at a period of 1 s.','Change the period to 2 s.','Observe that speed halves and acceleration falls to one quarter.','Since aᶜ ∝ 1/T², faster rotation requires a stronger constraint.']]},
'river-crossing':{f:'v(boat/shore) = v(boat/water) + v(water/shore); t = W/(v cosα); Δx = (u + v sinα)t',a:['Uniform flow between parallel banks; constant boat speed relative to water.','Heading is measured from the bank normal, positive downstream.'],p:[
['Fastest crossing','Point the bow normal to the banks and compare time with drift.','Play and distinguish the heading from the shore-frame track.','Record crossing time and downstream drift.','Turn upstream and observe the change in crossing time.','A normal heading minimises crossing time but allows downstream drift.'],
['Cancel the current','A heading 30° upstream compensates a 2 m/s current.','Observe an upstream heading with a track normal to the banks.','Check that landing drift is close to 0 m.','Increase current speed to 3 m/s and observe the lost compensation.','4 sin30° = 2: the along-bank components cancel exactly.'],
['Strong current','Can a slower boat reach the point directly opposite?','Record the remaining downstream drift.','Turn the bow further upstream.','Increase boat speed to 5 m/s and find a compensating heading.','When current speed exceeds boat speed, no heading that crosses the river can cancel all drift.']]},
'incline-friction':{f:'N = mg cosθ; at rest: f ≤ μN; sliding: a = g(sinθ − μcosθ)',a:['A block is released from rest on a fixed incline.','Static and kinetic friction coefficients share the value μ to isolate the threshold.'],p:[
['Start sliding','Release the block on a 30° incline.','Play and inspect the direction of the resultant force along the slope.','Increase mass to 8 kg and compare acceleration.','Lower the angle to find the threshold below which the block stays at rest.','Mass changes the individual forces but not the sliding acceleration.'],
['Static equilibrium','At a shallow angle, static friction balances the downslope weight component.','Observe that the block stays in place.','Compare actual friction with its μN limit.','Gradually increase the angle to 30°.','Below the limiting value, static friction is f = mg sinθ, rather than μN.'],
['Frictionless limit','Check the ideal relation a = g sinθ.','Record the initial acceleration.','Reduce the angle to 30°.','Set the friction coefficient to 0.2 and compare displacement curves.','Without friction, a 30° incline gives acceleration g/2.']]},
'atwood-machine':{a:['An inextensible, massless rope passes over a massless, frictionless pulley.','Both masses start at rest. The display shows the first 1.5 s after release, then holds the last frame.'],p:[
['Unequal masses','The heavier mass descends while the lighter one rises.','Play and identify the acceleration directions of both masses.','Compare tension with the weight of each mass.','Swap the left and right masses and observe the reversal.','Tension lies between the two weights; swapping masses reverses the sign of a.'],
['Balanced masses','Equal masses give zero net driving force.','Observe the two stationary masses.','Check that tension equals either weight.','Add only 0.2 kg on the right.','Even a small mass difference produces sustained acceleration in a definite direction.'],
['Approach free fall','Explore the acceleration limit for a large mass difference.','Record the ratio of acceleration to g.','Gradually increase the lighter mass to 3 kg.','Compare the decreasing acceleration with the increasing tension.','As the lighter mass approaches zero, the heavier mass approaches free-fall acceleration g.']]},
'collision-lab':{a:['An instantaneous head-on collision on a smooth horizontal track; external impulse is neglected.','u₁ > u₂ ensures that the left object catches the right object; e ∈ [0,1].'],p:[
['Exchange velocities','A perfectly elastic collision between equal masses.','Play and observe that the left block stops after impact.','Compare total momentum and kinetic energy before and after impact.','Set the initial velocity of the right block to −2 m/s.','Equal masses exchange velocities in an elastic head-on collision.'],
['Stick together','After a perfectly inelastic collision, both blocks move at one velocity.','Observe the blocks moving together after impact.','Read the kinetic-energy loss.','Gradually increase the restitution coefficient to 1.','Momentum is conserved; kinetic-energy loss is largest at e = 0.'],
['Light object, heavy target','Elastic rebound with unequal masses.','Note the direction of the light object after impact.','Compare the velocity acquired by the heavy target.','Set equal masses and observe again.','The light object rebounds; a sufficiently heavy target approximates a fixed reflecting wall.']]},
'rolling-race':{a:['Rigid-body rolling without slipping; sufficient static friction maintains the constraint.','Rolling resistance is neglected. β is an ideal inertia parameter; the displayed ballast travel is scaled and cannot be used to infer I.'],p:[
['Solid cylinder','Pure rolling of an ideal cylinder with β = 1/2.','Play and follow the rotation marker on the cylinder.','Compare translational and rotational energy fractions.','Change the radius and check the final speed.','Radius changes angular speed, but at fixed β it does not change the final centre-of-mass speed.'],
['Rolling ring','For a ring, β = 1 and a larger energy fraction goes into rotation.','Record the time to reach the bottom.','Set β to 0.5 for a solid cylinder.','Then set β to 0.4 for a solid sphere.','On the same slope, a solid sphere arrives first, followed by a cylinder and then a ring.'],
['Solid sphere','Use β = 2/5 to check energy partition.','Observe the centre-of-mass motion and rotation together.','Check that the rotational-energy fraction is 2/7.','Increase the slope angle and compare acceleration.','For pure rolling, K(rotational)/K(total) = β/(1+β).']]},
'venturi-flow':{a:['Steady, incompressible, inviscid flow; both measurement points have equal height.','Sufficient inlet gauge pressure; cavitation, turbulence and local losses are outside the model.'],p:[
['Accelerating water','Speed and pressure difference in a standard Venturi tube.','Observe particles accelerating into the throat.','Compare the two pressure columns.','Halve the flow rate and read the pressure difference.','Speed is proportional to flow rate; pressure difference is proportional to its square.'],
['Equal sections','Equal inlet and throat radii give equal static pressures.','Check that both speeds and static pressures are equal.','Gradually reduce the throat radius to 1 cm.','Observe the nonlinear increase in pressure difference.','At fixed flow rate, speed is inversely proportional to area and hence to radius squared.'],
['Dense fluid','Geometry and flow rate determine speed; density also affects pressure difference.','Record the pressure difference for the dense fluid.','Set density to 600 kg/m³.','Check that speeds stay fixed while the pressure difference halves.','Density changes dynamic pressure, while continuity leaves the speeds unchanged.']]},
'electric-dipole':{a:['Fixed point charges in vacuum; the test charge does not perturb the sources.','Field lines and arrows indicate direction only; the field plot excludes a 2.5 cm region around each charge.'],p:[
['Standard dipole','Equal opposite charges give zero midpoint potential but a nonzero field.','Follow field lines from positive to negative charge.','Compare field strength at different heights on the perpendicular bisector.','Set the right charge to +5 nC.','Potential cancellation and field cancellation are different conditions.'],
['Like charges','The field direction changes along the symmetry axis of equal positive charges.','Inspect field arrows near the midpoint.','Increase probe height along the perpendicular bisector.','Reduce the left charge to 2 nC to break the symmetry.','Like charges give zero midpoint field and positive midpoint potential.'],
['Unequal charges','Unequal source strengths make the field and potential distributions asymmetric.','Observe the field-line directions on both sides.','Record field components and potential at the probe.','Reverse the signs of both charges.','Reversing both charges reverses field and potential signs without changing field magnitude.']]},
'gauss-sphere':{f:'∮ E·dA = Q(enclosed)/ε₀; inside a solid sphere: E = kQr/R³; outside: E = kQ/r²',a:['Exactly spherical charge symmetry, with vacuum outside.','The shell is infinitely thin; the surface readout uses the exterior limiting value.'],p:[
['Inside a solid sphere','The internal field grows linearly with radius.','Inspect the volume enclosed by the dashed Gaussian surface.','Increase Gaussian radius from 0.1 m to 0.8 m.','Move beyond the sphere and check that the curve begins to fall.','Inside, E ∝ r; field strength peaks at the surface; outside, E ∝ 1/r².'],
['Inside a shell','An ideal thin spherical shell has exactly zero internal field.','Check that there are no internal field arrows.','Move the Gaussian surface across the shell.','Switch back to the solid sphere and compare the internal curve.','The zero field inside the shell follows from vector superposition and spherical symmetry.'],
['Far-field equivalence','Outside, equal total charges give identical sphere and shell fields.','Record the field at radius 3 m.','Switch to a shell and check that the value is unchanged.','Double the probe radius up to the available limit and compare the decay.','Outside either distribution, the field depends only on total charge and distance from the centre.']]},
'dielectric-capacitor':{a:['Ideal parallel plates with no fringing; the dielectric completely fills the gap.','After disconnection, retain the free charge of the vacuum capacitor at the specified initial voltage.'],p:[
['Source connected','Insert a dielectric at fixed voltage and increase the free charge.','Record capacitance and charge with the dielectric present.','Set relative permittivity to 1.','Increase it to 3 and check whether voltage changes.','At fixed voltage, C, Q and U all increase in proportion to εᵣ.'],
['Source disconnected','Retain the initial free charge, then insert a dielectric.','Observe polarisation charge inside the dielectric.','Compare actual voltage with the initial 100 V.','Double the relative permittivity.','At fixed charge, voltage, field and stored energy are all inversely proportional to εᵣ.'],
['Capacitor geometry','Design a larger capacitance through area and separation.','Record the current capacitance.','Increase plate separation to 2 mm.','Keep separation fixed and halve the area.','C ∝ A/d: plate area and separation directly control capacitance.']]},
'parallel-wires':{a:['Infinitely long, thin parallel wires in vacuum.','A dot denotes current out of the cross-section; a cross denotes current into it. The field plot excludes wire singularities.'],p:[
['Parallel attraction','Equal currents out of the plane cancel their midpoint fields.','Inspect the resultant field arrows near the midpoint.','Check the force direction on each wire.','Reverse the current in the right wire.','Parallel currents attract; equal currents give zero midpoint field.'],
['Opposite repulsion','Opposite currents reinforce the field between the wires.','Observe the fields adding in the same direction between the wires.','Read the midpoint field.','Increase separation to 0.4 m.','Doubling separation halves both midpoint field and force per unit length.'],
['Unequal currents','Break symmetry to leave a nonzero midpoint field.','Observe that the midpoint field is no longer zero.','Gradually increase the right current.','At equal currents, check midpoint cancellation.','The zero-field position depends on the ratio of the two currents.']]},
'magnetic-orbit':{a:['Velocity is perpendicular to a uniform magnetic field; radiation and collisions are neglected.','Nonrelativistic model, v ≤ 5 × 10⁶ m/s; time is measured in ns.','The electron option shows a thermionic fine-beam tube. The proton option is a theoretical comparison with ideal injection, not proton emission by a hot cathode. Species are rescaled separately; compare physical-radius readouts.'],p:[
['Electron orbit','An electron circulates counterclockwise in a field out of the plane.','Observe that velocity and magnetic force remain perpendicular.','Record cyclotron radius and period.','Double the speed and check the period.','Doubling speed doubles radius but leaves the cyclotron period unchanged.'],
['Ideal proton comparison','Compare curvature and physical radius for an ideally injected proton.','Compare physical radius with the electron preset.','Observe the reversal in rotation sense.','Increase magnetic field to 20 mT.','For identical speed and field, proton radius and period are about 1836 times those of an electron.'],
['Stronger field','Increase the magnetic field to reduce orbit radius.','Record the current cyclotron radius.','Reduce the field to 5 mT.','Observe that radius and period both increase.','Both r and T are inversely proportional to B; the field never changes kinetic energy.']]},
'motional-emf':{f:'ε = BLv; I = BLv/R; F(magnetic) = BIL; F(external)v = I²R',a:['A uniform field is normal to the rail plane; the rod moves at constant speed.','The total circuit resistance is R; rail resistance and self-inductance are neglected.'],p:[
['Constant-speed generation','An external force keeps the rod moving right.','Observe induced-current and drag directions.','Compare mechanical input power with heating power.','Double the speed and read the power.','Emf is proportional to speed; power is proportional to speed squared.'],
['Low-resistance load','Lower resistance increases current and magnetic drag.','Record current and required external force.','Increase circuit resistance to 4 Ω.','Check that required force and heating power both decrease.','At the same speed, lower resistance produces stronger electromagnetic braking.'],
['Longer rod','A longer rod sweeps out more area.','Record the flux change per unit time.','Halve the rod length.','Compare the factors affecting emf, current and power.','Emf scales with L, while power scales with L².']]},
'rl-circuit':{f:'τ = L/R; switch-on: I = (V/R)(1 − e⁻ᵗ/τ); Uᴸ = LI²/2',a:['A linear ideal inductor with constant circuit resistance.','After disconnection, the same resistor provides a closed freewheel path; open-circuit arcs are not simulated.'],p:[
['Switch on','Current rises continuously towards V/R.','Play and observe the magnetic field building in the coil.','Read the current fraction after one time constant.','Increase inductance to 2 H.','Doubling inductance doubles the build-up time without changing final current.'],
['Freewheel decay','After source isolation, same-direction current decays and releases field energy.','Observe that current direction stays unchanged.','Compare current decay with stored-energy decay.','Increase resistance and observe faster decay.','Current decays as e⁻ᵗ/τ; magnetic energy decays as e⁻²ᵗ/τ.'],
['Large-inductance buffer','A larger L/R makes the transient slower.','Read the two-second time constant.','Double the source voltage.','Compare final current and final magnetic energy.','Doubling voltage doubles steady current and quadruples magnetic energy.']]},
'rotating-coil':{f:'Flux linkage Ψ = NBA cosωt; ε = −dΨ/dt = NBAω sinωt',a:['The coil rotates uniformly in a uniform field, about an axis perpendicular to the field.','Open-circuit emf only; load current and electromagnetic reaction are not calculated.'],p:[
['Observe phase','One revolution produces one sinusoidal emf cycle.','Play and observe output when the coil normal is parallel to B.','Advance a quarter-turn and compare zero flux with peak emf.','Follow the positive and negative portions of the emf waveform below.','At flux extrema, ε = 0; at zero flux, |ε| is maximal.'],
['Double the frequency','Faster rotation raises both emf amplitude and frequency.','Record peak emf.','Reduce rotation frequency to 1 Hz.','Compare peak emf and period.','Doubling frequency doubles peak emf and halves the period.'],
['Increase the turns','The emf of each turn adds across a multi-turn winding.','Record peak and RMS values.','Reduce the winding to 100 turns.','Keep turn count fixed and change area for another comparison.','Peak emf is proportional to NBA; sinusoidal RMS emf is peak/√2.']]}
});

;
registerPhysicsEnglishDetails({
'work-braking':{f:'W(friction) = −μmgs; ΔK = W; s(stop) = v₀²/(2μg)',a:['A horizontal surface with a constant kinetic-friction coefficient.','Motion is calculated from the start of braking; human reaction distance is excluded.'],p:[
['Energy transfer','Friction dissipates the initial kinetic energy.','Play and watch the kinetic-energy bar shrink.','Compare the stopping position with braking distance.','Check that final dissipated energy equals initial kinetic energy.','The magnitude of negative frictional work equals the loss of kinetic energy.'],
['Speed squared','Double initial speed and compare the stopping distances.','Record stopping distance at 20 m/s.','Set speed to 10 m/s.','Compare the factors affecting stopping distance and stopping time.','Doubling speed quadruples stopping distance and doubles stopping time.'],
['Slippery surface','Low friction requires a longer braking distance.','Record stopping distance at low friction.','Halve mass and check whether distance changes.','Increase the friction coefficient to 0.4.','Mass does not affect distance in this model; quadrupling friction reduces distance to one quarter.']]},
'harmonic-motion':{a:['An ideal horizontal spring, without friction, obeys Hooke’s law.','Mass is concentrated in the slider; spring mass is neglected. Each curve mode states its own vertical-axis unit.'],p:[
['Release from an endpoint','Release at maximum extension and find when speed is greatest.','Play and observe the first crossing of equilibrium.','Switch the curve to velocity.','Compare speed at an endpoint and at equilibrium.','Equilibrium is reached after a quarter-period, at speed Aω.'],
['Four times the mass','Compare the period of a heavier slider.','Record the displayed period.','Change mass from 4 kg to 1 kg.','Compare periods and maximum speeds.','Quadrupling mass doubles period and, at fixed amplitude, halves maximum speed.'],
['Start at equilibrium','Use initial phase to choose the starting state.','Reset time to zero.','Observe motion while acceleration is close to zero.','Set initial phase to 0 and compare.','An initial phase near π/2 starts near equilibrium with velocity in the negative direction.']]},
'oscillator-energy':{a:['One-dimensional undamped harmonic motion; potential energy is zero at equilibrium.','The phase portrait plots x horizontally and v vertically; all energy curves use joules.'],p:[
['Energy exchange','Follow kinetic and potential energy through a cycle.','Play one full cycle.','Pause at the leftmost or rightmost phase-portrait point.','Pause again at its uppermost or lowermost point.','Potential energy peaks at the left and right; kinetic energy peaks at the top and bottom. Total energy stays constant.'],
['Double the amplitude','Verify the quadratic dependence of energy on amplitude.','Record total mechanical energy.','Set amplitude to 0.2 m.','Compare the two total energies.','Increasing amplitude from 0.2 m to 0.4 m increases energy from 0.4 J to 1.6 J.'],
['Heavier, slower oscillator','Compare how mass affects energy and the phase portrait.','Record total energy and maximum speed.','Set mass to 1 kg.','Compare period and the velocity scale of the phase portrait.','Total energy is unchanged; reducing mass to one quarter doubles maximum speed.']]},
'beat-lissajous':{f:'x₁ = A cos(2πf₁t); x₂ = A cos(2πf₂t + φ); f(beat) = |f₁−f₂|',a:['Two independent, coherent, equal-amplitude harmonic oscillations.','Beat mode shows x₁+x₂; Lissajous mode shows the parametric trajectory (x₁,x₂).'],p:[
['Small frequency difference','2 Hz and 2.2 Hz produce slow beats.','Observe two successive envelope maxima.','Record their time separation.','Set f₂ to 2.4 Hz.','Increasing the frequency difference from 0.2 Hz to 0.4 Hz reduces the beat period from 5 s to 2.5 s.'],
['Equal-frequency circle','Perpendicular equal-frequency oscillations with a π/2 phase difference.','Inspect the approximately circular trajectory.','Set phase difference to 0.','Then set it to 3.14 rad.','At phase differences 0 and π, the circle becomes a straight line with different orientations.'],
['A closed 1:2 figure','Explore a simple rational frequency ratio.','Follow the bright point around the closed trajectory.','Set f₂ to 2.1 Hz.','Change phase difference and compare crossing positions.','After changing the frequency ratio, the short-time trajectory no longer repeats the same simple closed figure.']]},
'damped-oscillator':{f:'mẍ + bẋ + kx = 0; β = b/(2m); b(critical) = 2√(mk); dE/dt = −bv²',a:['Viscous drag is proportional to velocity; no external drive.','Initial conditions x(0)=A, v(0)=0; exact piecewise solutions cover all three damping regimes.'],p:[
['Underdamped motion','Weak damping allows zero crossings with a decreasing amplitude.','Play and observe repeated equilibrium crossings.','Record the damping ratio.','Increase damping to 8 N·s/m.','As damping ratio increases from 0.125 to 1, the oscillator ceases to cross equilibrium.'],
['Critical return','Release from rest and observe the critically damped return.','Start from time zero.','Observe the return without overshoot.','Set damping to 20 N·s/m.','Critical damping is the boundary; further damping slows the late-time return.'],
['Overdamped motion','Strong drag gives fast and slow exponential components.','Observe the initial velocity.','Inspect the long tail of the displacement curve.','Gradually reduce damping to 8.','Overdamped motion does not oscillate; the slower decay root dominates at long times.']]},
'forced-resonance':{a:['A linear spring and viscous damping with b>0; only the steady state after transients is displayed.','Driving force F₀cos(Ωt). Animation scale adapts to the response; physical amplitude is given in the readout.'],p:[
['At resonance','Study phase and energy input when driving and natural frequencies are equal.','Play and compare the force arrow with displacement.','Record response amplitude and phase.','Set frequency ratio first to 0.5, then to 2.','At the natural frequency, displacement lags force by π/2 and mean absorbed power is maximal.'],
['Sharp resonance','Weak damping amplifies a narrow frequency band.','Record resonant amplitude.','Increase damping from 0.2 to 2.','Compare the response peak height and width.','At the natural frequency, amplitude is inversely proportional to damping; increasing damping lowers and broadens the peak.'],
['Strong damping','Compare the displacement peak with the natural frequency.','Locate the peak of the response curve.','Set frequency ratio to 1.','Compare amplitude and mean power.','Here the displacement peak is near frequency ratio 0.707; the power peak remains at 1.']]},
'travelling-wave':{a:['Each run represents a nondispersive transverse wave in the linear, small-amplitude limit. λf specifies that run’s wave speed.','The marked particle has fixed horizontal position; s = ±1 selects propagation direction.'],p:[
['The particle stays','Track a fixed particle and a right-moving crest.','Play and watch the amber particle.','Follow one crest moving right.','Compare wave speed with maximum transverse particle speed.','The crest moves right while the particle moves only up and down. These velocities describe different motions.'],
['Same frequency, different speed','Change wavelength while holding frequency fixed.','Record wave speed.','Set wavelength to 2 m.','Observe the number of crests in the same length.','With this parameterisation, halving wavelength at fixed frequency halves wave speed.'],
['Reverse propagation','Compare particle phase after reversing propagation direction.','Observe the direction of crest motion.','Switch to rightward propagation.','Compare marked-particle motion at the same time.','Changing the sign relation in kx∓ωt reverses propagation.']]},
'standing-wave':{a:['A flexible, uniform string with fixed ends, constant tension and small transverse amplitude.','One normal mode; stiffness, air damping and the driving process are neglected.'],p:[
['Second harmonic','Find the stationary node at the string centre.','Play and follow the central point.','Compare motion at the two antinodes.','Change mode number to 1.','The second harmonic has three nodes; antinodes on opposite sides of the centre are in antiphase.'],
['Four times the tension','Check the square-root relation between tension and frequency.','Record the fundamental frequency.','Set tension to 25 N.','Compare the two fundamental frequencies.','Reducing tension to one quarter halves wave speed and fundamental frequency.'],
['Higher mode','Identify the mode from six half-wavelengths.','Count the antinodes.','Count the nodes, including both endpoints.','Increase string length to 3 m.','The sixth mode has six antinodes and seven nodes; frequency is inversely proportional to length.']]},
'wave-interference':{f:'Δr=r₂−r₁; I/I₀=2+2cos(2πΔr/λ+φ); in-phase constructive condition: Δr=mλ',a:['Two coherent scalar sources of equal amplitude; geometrical attenuation and boundary reflections are neglected.','The curve is time-averaged intensity; wavefronts show phase, not water-particle trajectories.'],p:[
['Constructive and destructive','In-phase sources give a central bright fringe.','Inspect central intensity.','Find the first dark point along the screen.','Reduce wavelength from 0.5 m to 0.25 m.','Shorter wavelength permits more constructive and destructive directions, making fringes denser.'],
['Central dark fringe','Set phase difference to π and exchange bright and dark positions.','Inspect the centre of the screen.','Set phase difference to 0.','Compare the centre with neighbouring fringes.','The central path difference is zero; antiphase sources nearly cancel there.'],
['Near-field paths','Reduce screen distance and inspect uneven fringe spacing.','Compare spacing near the centre with spacing at the edges.','Increase screen distance to 6 m.','Observe how the pattern approaches the far-field limit.','Exact path differences include near-field geometry; equal small-angle fringe spacing applies only in its proper limit.']]}
});

;
registerPhysicsEnglishDetails({
'acoustic-doppler':{f:'f′=f(c+vₒ)/(c−vₛ); λ(ahead)=(c−vₛ)/f; λ(behind)=(c+vₛ)/f',a:['A stationary medium; source and observer are collinear and subsonic.','vₛ>0 means source motion towards the observer; vₒ>0 means observer motion towards the source. Wavefronts use a fixed physical-time window.'],p:[
['Approaching source','With only the source moving, inspect compressed forward wavefronts.','Compare forward and rear wavelengths.','Set source velocity to −60 m/s.','Compare received frequencies.','Approach raises frequency and recession lowers it; source motion changes wavelength in the medium.'],
['Moving observer','A stationary source with an approaching observer.','Check that forward and rear wavelengths are equal.','Set observer velocity to −60 m/s.','Compare received frequency with the moving-source case.','Wavelength is unchanged; the observer’s wavefront encounter rate changes.'],
['Both approaching','Source and observer move towards each other.','Record received frequency.','Set observer velocity to 0.','Then set source velocity to 0.','The two approach factors multiply; with both stationary, received and emitted frequencies are equal.']]},
'slit-diffraction':{a:['Monochromatic, coherent, uniform illumination; scalar Fraunhofer far-field diffraction.','a is slit width and d is centre spacing. In multi-slit modes, effective spacing is at least the slit width to prevent overlap.','Each mode is normalised to its own axial peak; absolute optical power is not compared between slit counts.'],p:[
['Double-slit envelope','Observe how single-slit diffraction modulates double-slit interference.','Compare central and outer bright fringes.','Increase slit width to 40 μm.','Observe missing interference orders.','Wider slits narrow the envelope; some interference maxima can coincide with diffraction zeros.'],
['First single-slit minimum','Read the angular width of the central single-slit maximum.','Find the first dark fringe on either side of the centre.','Halve slit width.','Compare the widths of the central maximum.','Halving slit width approximately doubles the first-minimum angle in the small-angle limit.'],
['Sharper grating peaks','More coherent slits produce narrower principal peaks.','Record the principal-peak angles.','Reduce slit count from 12 to 3.','Compare peak positions and widths.','Slit count changes peak width, while d sinθ=mλ still sets principal-peak positions.']]},
'thin-film':{f:'r=(r₀₁+r₁₂eⁱδ)/(1+r₀₁r₁₂eⁱδ); R=|r|²; δ=4πnt/λ; Newton gap: t(r)=t₀+r²/(2R(sphere))',a:['Normal incidence on nonabsorbing, nonmagnetic media; incident, film and substrate indices are independently specified.','Newton’s rings use a local spherical-gap approximation. Glass → air gap → glass is the classical configuration; r≪R(sphere).','Multiple reflections are included. Monochromatic images encode reflectance by brightness, without simulated white-light dispersion.'],p:[
['Quarter-wave film','Check antireflection conditions on glass.','Record the current reflectance.','Set thickness to 0.','Compare reflectance near thickness λ/(4n).','Quarter-wave thickness can reduce reflection; complete cancellation also requires n²=n(incident)n(substrate).'],
['Dark air-gap centre','Observe classical Newton’s rings at zero contact thickness.','Inspect the dark central fringe.','Increase the central gap to 140 nm.','Compare central brightness and ring positions.','Symmetric glass–air–glass cancels at zero gap; a roughly quarter-wave air gap makes the centre bright.'],
['Change ring radius','Compare ring radii as curvature changes with both interfaces reflecting.','Observe the first bright ring.','Increase curvature radius to 2 m.','Compare the radii of the same ring order.','A given order requires a fixed thickness; its ring radius increases as the square root of curvature radius.']]},
'polarization':{f:'Linear input: I=I₀cos²θ; first polariser, unpolarised input: I₁=I₀/2; three polarisers: I=½I₀cos²αcos²(β−α)',a:['Ideal linear polarisers with no additional losses; wavelength dependence is neglected.','Single-analyser mode uses linearly polarised input. Three-polariser mode uses unpolarised input, with the first axis fixed at 0°.'],p:[
['Cosine squared','Rotate the analyser from full transmission to extinction.','Record intensity at 45°.','Rotate the analyser to 0°.','Then rotate it to 90°.','Transmission is one half at 45°, full at 0°, and zero at 90°.'],
['Insert a middle polariser','Three axes at 0°, 45° and 90°.','Record final intensity.','Set the middle axis to 0°.','Then return it to 45°.','A 45° middle polariser gives I₀/8; aligning it with the first restores final extinction.'],
['Parallel axes','Observe the role of the first polariser when all axes are parallel.','Read intensity after all three polarisers.','Set the third axis to 60°.','Compare the change from the subsequent projection.','Even with parallel axes, output is only I₀/2 because the first polariser halves unpolarised intensity.']]},
'thin-lens':{f:'1/f=1/u+1/v; M=−v/u; f>0: converging, f<0: diverging; at u=f outgoing rays are parallel',a:['Paraxial rays and an ideal thin lens; a real object is to the left. Aberrations are neglected.','u>0; v>0 denotes a real image on the right and v<0 a virtual image on the left. The focal limit is treated as parallel output.','Near focus the image may lie outside the plot. Its true distance is stated without clipping the physical value.'],p:[
['Beyond twice the focal length','A converging lens forms an inverted, reduced real image.','Trace the intersection of the two principal rays.','Set object distance to 20 cm.','Compare object and image sizes.','At u=2f, v=2f: the image is equally sized and inverted.'],
['Magnifying glass','Move the object inside focus to form an upright virtual image.','Observe that the virtual image is on the object side.','Set object distance to 15 cm.','Then set it to 20 cm.','Across focus, the image passes through infinity from an upright virtual image to an inverted real image.'],
['Diverging lens','A negative focal length gives a reduced virtual image.','Compare object and image orientations.','Gradually increase object distance.','Observe the limiting image position.','For a real object, the image stays upright and reduced, approaching the object-side focus at large distance.']]},
'ideal-gas':{f:'pV=nRT; p=⅓ρvᵣₘₛ²; ⟨ε(translational)⟩=3kBT/2; vᵣₘₛ=√(3RT/M)',a:['A dilute classical ideal gas at thermal equilibrium; intermolecular interactions are neglected.','M is molar mass. Particles are conceptual illustrations, not a molecular-dynamics calculation or a source of computed collision pressure.'],p:[
['One mole at room temperature','Observe nitrogen near atmospheric pressure.','Record pressure.','Reduce volume from 24 L to 12 L.','Compare the two pressures.','At fixed temperature and amount, halving volume doubles pressure.'],
['Heating at fixed volume','Observe pressure increasing linearly with temperature.','Record pressure at 600 K.','Set temperature to 300 K.','Compare mean molecular energy and speed.','Halving temperature halves pressure and mean energy; RMS speed becomes 1/√2 of its previous value.'],
['Light and heavy gases','Compare hydrogen with a heavier gas at the same temperature.','Record RMS speed and pressure.','Set molar mass to 32 g/mol.','Compare pressure, mean energy and speed.','Pressure and mean translational energy stay fixed; heavier molecules have lower RMS speed.']]},
'maxwell-speeds':{a:['The equilibrium speed density of a three-dimensional ideal gas, v≥0, in the classical nonrelativistic regime.','The vertical axis uses s/m; area represents probability. Both curves use the same molar mass.'],p:[
['Three characteristic speeds','Compare three different speed averages for room-temperature nitrogen.','Read the three characteristic speeds.','Locate the distribution peak.','Compare the probability above the threshold.','Most probable speed < mean speed < RMS speed. The peak is not the mean.'],
['Heating broadens the distribution','A hotter distribution is broader, lower and shifted right.','Compare the two distribution peaks.','Record probability above the threshold.','Reduce the main temperature to 300 K.','Heating raises the fraction of fast molecules while the normalised area remains one.'],
['Fast light molecules','Compare the speed scales of hydrogen and nitrogen.','Record hydrogen RMS speed.','Set molar mass to 28 g/mol.','Compare the change in speed scale.','All characteristic speeds are inversely proportional to the square root of molar mass.']]},
'thermodynamic-paths':{f:'ΔU=Q−W; W=∫p dV (work by the gas is positive); U=nCᵥT; γ=1+2/f',a:['A fixed amount of ideal gas with constant heat capacity; f is the effective number of degrees of freedom and Cᵥ=fR/2.','Quasistatic processes; adiabatic means reversible adiabatic. Isochoric mode uses T₂, other modes use V₂; inactive parameters are identified.'],p:[
['Isothermal expansion','Double the volume and check that heat equals work.','Record the internal-energy change.','Compare heat absorbed with work done.','Switch to an adiabatic process.','Isothermal: ΔU=0 and Q=W. Adiabatic expansion: Q=0 and temperature falls.'],
['Isochoric heating','Double temperature without volume work.','Inspect the vertical path in the p–V diagram.','Compare Q with ΔU.','Set degrees of freedom to 5.','At fixed volume, W=0 and all heat increases internal energy; more degrees of freedom require more heat.'],
['Adiabatic compression','External work heats the gas during compression.','Observe the higher final temperature.','Check the negative sign of work by the gas.','Compare with isobaric compression.','Adiabatic compression gives Q=0, W<0 and ΔU>0: external work becomes internal energy.']]},
'carnot-cycle':{a:['A fully reversible ideal-gas engine with constant heat capacity and Th>Tc; cold temperature is limited to at most Th−10 K.','All four stages are nondissipative, with no finite-temperature-difference heat transfer. Efficiency is the theoretical engine limit between the two reservoirs.'],p:[
['Half the heat becomes work','A reversible cycle between 600 K and 300 K reservoirs.','Follow the four coloured paths in order.','Compare heat absorbed, heat rejected and net work.','Check that efficiency is 50%.','Net work equals the enclosed p–V area; efficiency is 1−300/600=50%.'],
['Smaller temperature difference','Check the reduced efficiency at a smaller temperature difference.','Record efficiency.','Increase hot-reservoir temperature to 800 K.','Compare temperature difference and efficiency.','At fixed cold-reservoir temperature, raising the hot-reservoir temperature increases theoretical efficiency.'],
['A larger cycle','Vary expansion ratio and degrees of freedom to distinguish work from efficiency.','Record net work and efficiency.','Set expansion ratio to 1.5.','Then set degrees of freedom to 3.','Expansion ratio changes cycle work and degrees of freedom change adiabatic paths, but fixed reservoir temperatures determine efficiency.']]},
'entropy-processes':{f:'Free expansion: ΔS=nR ln(Vf/Vi); equilibrium: Tf=(n₁T₁+n₂T₂)/(n₁+n₂); ΔS=ΣnᵢCᵥln(Tf/Tᵢ)',a:['An isolated overall system of ideal gas with constant molar heat capacity; expansion into vacuum involves no heat or work.','Thermal-contact mode uses the same gas in two rigid containers, exchanging heat without mixing; mixing entropy is excluded.','Progress u illustrates states, not real time. No transient temperature field or molecular-flow simulation is implied.','Both chambers must have positive volume; the 3D volume ratio starts at 1.1. The formula includes the no-expansion limit at ratio 1; valve dead volume is neglected.'],p:[
['Hot and cold contact','Equal amounts at 600 K and 300 K reach a common temperature.','Read the final common temperature.','Compare the signs of the two entropy changes.','Check the total entropy increase.','The common temperature is 450 K; total energy is conserved while total entropy increases.'],
['Free expansion','One mole expands into vacuum to double its initial volume.','Check temperature and heat input.','Record entropy change on doubling volume.','Set volume ratio to 4.','Temperature stays fixed and Q=W=0; entropy change at ratio 4 is twice that at ratio 2.'],
['No temperature difference','Equal-temperature bodies exchange no net heat and generate no entropy.','Confirm equal initial temperatures.','Check total entropy change.','Increase T₁ to 800 K.','No temperature difference gives zero entropy production; introducing a difference gives positive total entropy change.']]}
});

;
registerPhysicsEnglishDetails({
'lorentz-spacetime':{a:['One-dimensional standard configuration; the two inertial-frame origins coincide at t=t′=0.','Event coordinates are measurement inputs. The diagram uses equal x and ct scales.','Only |v|<c. The moving light point is a position marker on a worldline.'],p:[
['Quick exploration','Compare two coordinate descriptions of one event at 0.6c.','Record γ, x′ and t′.','Set β to 0 and compare coordinates.','Restore 0.6 and check the intervals in both frames.','γ=1.25; changing coordinates leaves the spacetime interval unchanged.'],
['Compare simultaneity','Inspect moving-frame times for events simultaneous in the original frame.','Record event time t′.','Set x to −300 m.','Set β to −0.8 and observe the sign.','Spatially separated events with t=0 generally do not have t′=0.'],
['Light-cone boundary','Place the event near a light worldline.','Compare ct with x.','Set x to 290 or 310 m.','Observe the interval changing from timelike to spacelike.','The exact light travel time across 300 m is about 1.00069 μs.']]},
'relativistic-energy':{a:['A free massive particle; the input m₀c² is in MeV.','pc has energy units; actual momentum is pc divided by c.','Classical kinetic energy is shown only as a low-speed comparison. Invariant mass is not assumed to change with speed.'],p:[
['Quick exploration','Inspect electron energy partition at 0.8c.','Record total and kinetic energies.','Halve β and compare the classical approximation.','Check E²−(pc)².','At β=0.8, γ=5/3 and kinetic energy is 2/3 of rest energy.'],
['Approach light speed','Observe the rapid growth of energy at high speed.','Record γ and kinetic energy.','Set β to 0.95.','Compare the energy change from a small speed change.','Near light speed, a further increase in speed requires a large energy input.'],
['Proton energy scale','Compare different rest masses at fixed speed.','Record proton kinetic energy.','Set rest energy to 0.511 MeV.','Compare the changes in γ and energy.','Equal speeds give equal γ; energies are proportional to rest mass.']]},
'blackbody-spectrum':{a:['An equilibrium black body or a grey body with wavelength-independent emissivity; no atmospheric absorption.','Bλ is spectral radiance per unit wavelength and solid angle, not a frequency spectrum.','Total radiant exitance is integrated over all wavelengths; the displayed curve covers only 100–4000 nm.'],p:[
['Quick exploration','Inspect an ideal spectrum near the Sun’s surface temperature.','Record peak wavelength.','Move the detector wavelength into the infrared.','Compare the peak with the visible-light band.','At 5800 K, the wavelength-spectrum peak is about 500 nm.'],
['Fourth power of temperature','Compare total radiation at 3000 K and 6000 K.','Record total radiant exitance.','Double temperature to 6000 K.','Calculate the ratio of the two exitances.','Doubling temperature increases total radiant exitance by a factor of 16.'],
['Grey-body comparison','Does emissivity move the spectral peak?','Record peak wavelength and the detector value.','Set emissivity to 0.8.','Compare peak position and curve height.','Doubling emissivity doubles intensity without moving the peak wavelength.']]},
'photoelectric-effect':{a:['Single-photon photoemission from an ideal clean surface with fixed work function.','Maximum kinetic energy is calculated, not the full electron-energy distribution.','Saturation-current density assumes unit quantum efficiency and collection of every emitted electron; space charge is excluded.'],p:[
['Quick exploration','Illuminate a 2 eV work-function surface with 400 nm light.','Record photon energy and maximum kinetic energy.','Check that their difference equals the work function.','Read the corresponding stopping potential.','Maximum kinetic energy is about 1.10 eV and stopping potential about 1.10 V.'],
['Bright light still has a threshold','Use intense red light with insufficient photon energy.','Compare photon energy with work function.','Change intensity from 5 to 0.1.','Then reduce wavelength to 300 nm.','Below threshold there are no single-photon photoelectrons; reducing wavelength can cross the threshold.'],
['Change intensity only','Above threshold, compare electron energy with current.','Record kinetic energy and current density.','Set intensity to 1.','Compare the scaling of each quantity.','Doubling intensity doubles ideal current while leaving maximum kinetic energy unchanged.']]},
'compton-scattering':{a:['One initially stationary free electron; binding energy and multiple scattering are neglected.','Relativistic energy–momentum conservation; recoil energy does not use a classical approximation.','Illustrated trajectories do not represent cross-sections or angular probabilities.','The receiver is shown in section. Angle refers to an ideal point detector; finite-aperture acceptance and counting efficiency are not simulated.'],p:[
['Quick exploration','Observe a 20 pm photon scattering through a right angle.','Read the wavelength increase.','Check the energy difference between incident and outgoing photons.','Compare electron recoil direction with photon direction.','At 90°, the wavelength increases by one electron Compton wavelength, about 2.426 pm.'],
['Backscattering','Find the largest wavelength shift for the chosen incident wavelength.','Record the maximum wavelength increase.','Set scattering angle to 90°.','Then set it to 0° and compare.','The wavelength shift at 180° is twice the shift at 90°.'],
['Compare incident energy','Vary incident wavelength at a fixed scattering angle.','Record wavelength shift and recoil energy.','Set incident wavelength to 10 pm.','Compare wavelength shift and electron kinetic energy.','The shift is unchanged; a shorter-wavelength photon transfers more energy.']]},
'hydrogen-spectrum':{a:['Nonrelativistic hydrogen, with the reduced-mass correction to the Rydberg constant.','Fine structure, hyperfine structure, external fields and natural linewidth are neglected; wavelengths are in vacuum.','Equal-height line markers indicate positions, not transition probabilities or measured spectral intensities.'],p:[
['Quick exploration','Show the visible red Hα transition 3→2.','Read photon wavelength and energy.','Set level difference to 2 and compare 4→2.','Observe the shift towards shorter wavelength.','The 3→2 vacuum wavelength is about 656.47 nm.'],
['Lyman series','Return to the ground state and inspect the ultraviolet series.','Record the wavelength of 2→1.','Gradually increase the level difference.','Observe lines approaching the short-wavelength limit.','Transitions to the ground state are ultraviolet; 2→1 is about 121.57 nm.'],
['Paschen series','Inspect near-infrared transitions ending at n=3.','Compare 6→3 with 4→3.','Record energy differences and wavelengths.','Switch to nₗ=2 and compare the series.','Equal changes in quantum number do not give equal energy changes; higher energy levels are more closely spaced.']]}
});

;
registerPhysicsEnglishDetails({
'matter-wave-uncertainty':{a:['A free one-dimensional electron with nonrelativistic dispersion; input K is centroid kinetic energy.','The initial Gaussian packet has minimum uncertainty and no position–momentum correlation.','Density is plotted in coordinates moving with the centroid; centroid translation is omitted. Width σ is a standard deviation.'],p:[
['Quick exploration','Inspect the matter-wave scale of a 150 eV electron.','Record the de Broglie wavelength.','Play and observe probability-density spreading.','Compare σx(t)σp with ℏ/2.','A 150 eV electron has wavelength about 0.100 nm; its free packet spreads.'],
['Tight localisation','Compress the packet and inspect momentum uncertainty and spreading time.','Record σp and the spreading time scale.','Double the initial width.','Compare the spreading-time factor.','Doubling width halves σp and quadruples the spreading time scale.'],
['Broad packet','Observe a wide, slowly spreading packet.','Record wavelength and σp.','Set centroid kinetic energy to 500 eV.','Check whether spreading time changes.','Mean momentum changes wavelength; free Gaussian spreading time depends on mass and initial width.']]},
'infinite-well':{a:['A one-dimensional infinitely deep hard-wall well; the electron is free inside and has zero probability outside.','A coherent superposition of adjacent eigenstates; a is the probability weight of the higher-energy state.','Interactions, dissipation and measurement disturbance are neglected. Density is calculated from the analytical wavefunction.'],p:[
['Quick exploration','Superpose n=1 and n=2 equally and observe density shifting within the well.','Play and observe probability density.','Record the relative-phase period.','Set the weight to 0 and compare the stationary density.','Relative phase changes density only in a superposition; a pure eigenstate has stationary density.'],
['Nodes and energy','Inspect the internal nodes and energy of the pure n=3 state.','Count the two internal nodes.','Set n to 1.','Check the energy ratio of 9.','State n has n−1 internal nodes and n² times the ground-state energy.'],
['Scale the width','Compare energies and beat frequency in a narrower well.','Record ground-state energy and period.','Set width to 1 nm.','Compare the energy and period factors.','Doubling width reduces energies to one quarter and quadruples the relative-phase period.']]},
'quantum-tunneling':{a:['A one-dimensional rectangular barrier with zero potential on both sides; electron effective mass equals free-electron mass.','Transmission uses analytical boundary matching. E≥U₀ uses the sine form and the continuous limit at E=U₀.','exp(−2κa) is only a deep, thick-barrier approximation; the 3D interior complex wavefunction uses the exact boundary-matched solution.'],p:[
['Quick exploration','Observe a 2 eV electron below a 5 eV barrier.','Record exact transmission.','Increase width to 0.4 nm.','Compare transmission with the decay exponent.','Increasing width strongly suppresses transmission, but the simple exponential and exact solution are not identical.'],
['Near the barrier top','Check the continuous limit at E=U₀.','Record transmission at the barrier top.','Set energy first to 4.9, then to 5.1 eV.','Check continuity and the absence of division by zero.','Transmission at E=U₀ is finite and generally below 1.'],
['Above-barrier reflection','Observe interference transmission above the barrier.','Scan incident energy.','Find a peak with transmission near 1.','Change width and observe resonance shifts.','Reflection occurs even above the barrier; resonances satisfy qa equal to an integer multiple of π.']]},
'radioactive-decay':{a:['A closed A→B→C chain with 100% branching at both stages; C is stable.','Deterministic expected populations from the Bateman equations; counts may be fractional and are not Monte Carlo events.','Count markers show current fractions, not the actual decay history of individual nuclei.'],p:[
['Quick exploration','Follow a two-stage chain with half-lives of 5 s and 10 s.','Play and observe initial daughter accumulation.','Record when the parent population halves.','Check the sum of all three populations.','At 5 s the expected parent count halves; the daughter population peaks later.'],
['Equal half-lives','Check the limit of identical half-lives.','Observe the continuous curves.','Inspect the daughter population near t≈11.54 s.','Set daughter half-life to 9 s.','For equal half-lives, daughter population peaks at t=1/λ with N₀/e nuclei.'],
['Short-lived daughter','Observe approximate transient equilibrium for a slow parent and fast daughter.','Observe the small daughter population.','Compare parent and daughter activities.','Set daughter half-life to 20 s.','A short-lived daughter decays rapidly; a small population need not imply negligible activity.']]},
'nuclear-binding':{f:'B = avA−asA²ᐟ³−acZ(Z−1)/A¹ᐟ³−aa(N−Z)²/A+δ; Δm = B/c²; M(nucleus) = Zmp+Nmn−B/c²',a:['Semi-empirical liquid-drop model: av=15.75, as=17.8, ac=0.711, aa=23.7 MeV; pairing ±34/A³ᐟ⁴.','For medium/heavy-nucleus trends; shell corrections are excluded. Exact nuclear masses and decay lifetimes are not predicted.','Nuclear mass excludes atomic electrons. At extreme N/Z, negative binding indicates no bound state in this approximation.'],p:[
['Quick exploration','Estimate binding energy per nucleon for iron-56.','Record binding energy per nucleon and mass defect.','Compare the five energy contributions.','Compare the scale with the measured value of about 8.79 MeV.','The semi-empirical formula gives high binding near iron, but its numerical values are approximate.'],
['Coulomb cost in heavy nuclei','Estimate uranium-238 and compare it with iron-56.','Record binding energy per nucleon.','Inspect the Coulomb contribution.','Switch to iron-56 and compare binding per nucleon.','Coulomb repulsion weakens binding per nucleon in heavy nuclei; fission can release the binding-energy difference.'],
['Neutron–proton balance','Start from neon-20 and explore the asymmetry term.','Check that the asymmetry term is zero at N=Z.','Increase neutron count to 20.','Compare the asymmetry term with total binding.','Adding nucleons changes the volume benefit as well as asymmetry and surface costs.']]},
'particle-conservation':{a:['Equal-energy, head-on electron–positron beams; each input beam energy includes rest energy.','Two-body final-state kinematics; additive checks cover electric charge Q, baryon number B and total lepton number L.','Passing thresholds and these conservation checks is necessary only; cross-sections, branching ratios and amplitudes are not calculated.'],p:[
['Quick exploration','Electron–positron beams at 120 MeV each produce a muon pair.','Compare centre-of-mass energy with threshold.','Record each muon’s final momentum.','Reduce each beam energy to 100 MeV.','A 240 MeV centre-of-mass energy exceeds the muon-pair threshold; 200 MeV does not.'],
['Classify mesons','Use higher beam energy to check a pion pair.','Read the production threshold.','Compare muon-pair and pion-pair momenta.','Check charge, baryon-number and lepton-number differences.','Mesons are hadrons but have baryon number zero; baryon number is not a count of all hadrons.'],
['Enough energy, failed screening','Test an energetically accessible p+π⁻ candidate.','Compare 1200 MeV with the mass threshold.','Check electric-charge conservation.','Identify the baryon-number mismatch.','Threshold and charge checks can pass, but a final-state baryon-number increase of 1 fails screening.']]}
});

;
(()=>{const rows=`
重力沿坡分量超过摩擦阈值。 :: The downslope weight component exceeds the friction threshold.
静摩擦平衡：物块保持静止。 :: Static friction balances the force; the block remains at rest.
理想瞬时碰撞发生在图中 t = 1.6 s；速度的跳变对应碰撞冲量。 :: The ideal instantaneous collision occurs at t = 1.6 s; the velocity jump corresponds to the collision impulse.
同向电流：相互吸引。 :: Parallel currents attract.
反向电流：相互排斥。 :: Opposite currents repel.
画面显示真实周期；不同粒子轨道自动缩放，时间以 ns 计。 :: The display uses the physical period and time in ns. Different particle species have separately scaled orbits.
磁通链与电动势相差四分之一个周期。 :: Flux linkage and emf differ in phase by a quarter-cycle.
欠阻尼：振荡衰减 :: Underdamped: decaying oscillations
临界阻尼：两特征根重合 :: Critical damping: coincident characteristic roots
过阻尼：非振荡回归 :: Overdamped: nonoscillatory return
仅显示稳态；位移峰与功率峰一般不重合。 :: Steady state only; displacement and power peaks generally occur at different frequencies.
波速由本参数组 fλ 指定。同一无色散介质的波速固定；固定 f 改 λ 表示比较不同波速条件。 :: This parameter set specifies wave speed fλ. Speed is fixed within one nondispersive medium; changing λ at fixed f compares different wave speeds.
强度相对于单源强度；忽略距离导致的振幅衰减。 :: Intensity is relative to one source; distance-dependent amplitude attenuation is neglected.
示意波前按每若干声学周期抽样绘制；未绘出全部声波周期。 :: Illustrative wavefronts are sampled every several acoustic cycles; not every cycle is drawn.
以轴上峰值归一化；角度使用精确正弦。多缝角窗随缝数与间距聚焦，以解析中央主峰。 :: Normalised to the axial peak, using exact sines of angles. The multi-slit angular window adapts to slit count and spacing to resolve the central principal peak.
含两界面及膜内多次反射；牛顿环使用局部薄隙近似。 :: Both interfaces and internal multiple reflections are included; Newton’s rings use a local thin-gap approximation.
右侧倒立实像；曲线分支在 |v|=250 cm 截止，近焦点的像可能在画面外。 :: An inverted real image forms on the right. Curve branches stop at |v|=250 cm; images near focus may lie outside the display.
左侧正立虚像，虚线为光线的反向延长线；曲线分支在 |v|=250 cm 截止。 :: An upright virtual image forms on the left; dashed lines are backward ray extensions. Curve branches stop at |v|=250 cm.
粒子动画为示意，未模拟实际分子碰撞。 :: Particle motion is illustrative; actual molecular collisions are not simulated.
分布函数为三维速率分布；概率用中点积分，绘图区截在较高温度最概然速率的 4.5 倍。 :: This is a three-dimensional speed distribution. Probability uses midpoint integration; the plot ends at 4.5 times the most probable speed of the hotter gas.
当前过程使用 V₂；T₂ 参数不参与，末温由过程方程确定。 :: This process uses V₂; T₂ is inactive. Final temperature follows the process equation.
等容过程使用 T₂；V₂ 参数不参与。W>0 表示气体对外做功。 :: The isochoric process uses T₂; V₂ is inactive. W>0 denotes work by the gas.
仅交换热、不混合；V₁ 与体积比不参与。进度只是满足能量守恒的状态插值。 :: Heat exchange only, without mixing; V₁ and volume ratio are inactive. Progress interpolates states while conserving energy.
自由膨胀使用 n₁、T₁、V₁ 和体积比；其他热体参数不参与。中间进度不是瞬态流场。 :: Free expansion uses n₁, T₁, V₁ and volume ratio; other-body parameters are inactive. Intermediate progress is not a transient flow field.
事件点由输入坐标指定；s² 的正、零、负分别对应类时、类光、类空间隔。 :: Event coordinates are inputs. Positive, zero and negative s² indicate timelike, lightlike and spacelike intervals respectively.
图中 pc 的单位为 MeV；动量本身的单位为 MeV/c。 :: The diagram gives pc in MeV; momentum itself is in MeV/c.
总出射度 M=επ∫Bλdλ；π 来自半球方向积分，不能直接用曲线的有限区间面积替代。 :: Total exitance M=επ∫Bλdλ. The factor π comes from hemispherical angular integration; the finite plotted area cannot replace the full integral.
理想量子效率设为 100%；实际材料电流通常更小。 :: Ideal quantum efficiency is 100%; real materials usually give smaller currents.
低于或等于逸出阈值：无正动能逸出电子，理想收集电流取零。 :: At or below threshold, no positive-energy photoelectrons are emitted; ideal collected current is set to zero.
自由静止电子模型；波长变化最大为 4.8526 pm。 :: Initially stationary free-electron model; maximum wavelength shift is 4.8526 pm.
窄峰宽度与等高强度是显示约定；量子数 nᵤ = nₗ + 阶差，始终满足 nᵤ>nₗ。 :: Narrow peak widths and equal heights are display conventions. nᵤ = nₗ + level difference, with nᵤ>nₗ throughout.
t 为真实自由传播时间（fs）；视野随当前宽度缩放。初态乘积为 ℏ/2，展宽后乘积增大。 :: t is physical free-propagation time in fs; the view scales with current width. The initial uncertainty product is ℏ/2 and increases as the packet spreads.
两条曲线均为概率密度；叠加态包含随时间变化的交叉干涉项。 :: Both curves are probability densities. The superposition includes a time-dependent interference cross term.
精确解析模型；指数近似在势垒顶附近失效。等高极限 T=[1+mU₀a²/(2ℏ²)]⁻¹。 :: Exact analytical model; the exponential approximation fails near the barrier top. At equal energy, T=[1+mU₀a²/(2ℏ²)]⁻¹.
这是统计期望的解析解；图中小数计数不是半个原子核。每个母核最终对应一个稳定终核。 :: This analytical solution gives expected populations; fractional values do not represent fractions of a nucleus. Each parent ultimately produces one stable nucleus.
所有核能量均来自所列半经验公式；采用核质量而非中性原子质量。 :: All nuclear energies use the stated semi-empirical formula and nuclear masses, not neutral-atom masses.
μ 子：轻子，Lμ 成对抵消。所列必要条件通过；未计算实际反应概率。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Muons are leptons; the pair’s muon lepton numbers cancel. The listed necessary checks pass; reaction probability is not calculated. Below threshold the curve is zero for no production, not a final state at rest.
π 介子：强子中的介子，B=0。所列必要条件通过；未计算实际反应概率。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Pions are mesons within the hadron family, with B=0. The listed necessary checks pass; reaction probability is not calculated. Below threshold zero means no production, not a final state at rest.
质子：重子；该末态违反重子数守恒。量子数不守恒：运动学候选动量不能解释为可实现反应。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Protons are baryons; this final state violates baryon-number conservation. Candidate kinematic momentum does not imply a realisable reaction. Below threshold zero means no production, not a final state at rest.
水平位移 x :: Horizontal displacement x
高度 y :: Height y
时间 t :: Time t
速度 · 加速度 :: Velocity · Acceleration
位置分量 :: Position components
沿岸位置 x :: Along-bank position x
横渡位置 y :: Cross-river position y
沿坡位移 s :: Downslope displacement s
相对初始位移 :: Displacement from initial position
制动位移 s :: Braking displacement s
下坡距离 s :: Distance down slope s
单位质量能量 :: Energy per unit mass
管半径 r :: Tube radius r
静表压 p :: Static gauge pressure p
中垂线高度 y :: Perpendicular-bisector height y
电场分量 :: Electric-field components
Q内 :: Q(enclosed)
径向距离 r :: Radial distance r
径向电场 E :: Radial field E
相对介电常数 εᵣ :: Relative permittivity εᵣ
储存能量 U :: Stored energy U
时间常数 τ :: Time constant τ
距左导线距离 r :: Distance from left wire r
单根左导线磁场 :: Left-wire field
拉动速度 v :: Pulling speed v
势能 U :: Potential energy U
动能 K :: Kinetic energy K
总能量 E :: Total energy E
频率比 f₂/f₁ :: Frequency ratio f₂/f₁
合位移 :: Resultant displacement
水平位移 x₁ :: Horizontal displacement x₁
竖直位移 x₂ :: Vertical displacement x₂
阻尼比 ζ :: Damping ratio ζ
位移 x :: Displacement x
驱动频率 Ω :: Driving angular frequency Ω
稳态振幅 :: Steady-state amplitude
位置 x :: Position x
横向位移 y :: Transverse displacement y
弦上位置 x :: Position along string x
波源相位周期 :: Source phase period
屏上坐标 y :: Screen coordinate y
平均强度 I/I₀ :: Mean intensity I/I₀
声源朝向观察者速度 :: Source velocity towards observer
衍射角 θ :: Diffraction angle θ
归一化强度 I/I(0) :: Normalised intensity I/I(0)
膜厚 t :: Film thickness t
离轴半径 r :: Off-axis radius r
检偏器/中片角 α :: Analyser/middle-axis angle α
透射强度 :: Transmitted intensity
物距 u :: Object distance u
像距 v :: Image distance v
体积 V :: Volume V
压强 p :: Pressure p
温度 T :: Temperature T
速率 v :: Speed v
速率概率密度 :: Speed probability density
演示进度 :: Demonstration progress
末态累计对外做功 W :: Final cumulative work by gas W
末态累计吸热 Q :: Final cumulative heat absorbed Q
末态内能变化 ΔU :: Final internal-energy change ΔU
循环进度 :: Cycle progress
熵变 :: Entropy change
示意相位 :: Illustrative phase
洛伦兹因子 γ :: Lorentz factor γ
运动系位置 x′ :: Moving-frame position x′
运动系时刻 t′ :: Moving-frame time t′
不变间隔 s² :: Invariant interval s²
时间坐标 ct :: Time coordinate ct
动量乘光速 pc :: Momentum times c, pc
速度 β = v/c :: Speed β = v/c
波长 λ :: Wavelength λ
谱辐亮度 :: Spectral radiance
入射波长 λ :: Incident wavelength λ
波长增加 Δλ :: Wavelength shift Δλ
出射波长 λ′ :: Outgoing wavelength λ′
光子散射角 θ :: Photon scattering angle θ
电离能 |E₁| :: Ionisation energy |E₁|
真空波长 λ :: Vacuum wavelength λ
谱线位置示意 / 归一化 :: Line-position illustration / Normalised
动量标准差 σp :: Momentum standard deviation σp
相对质心位置 x :: Position relative to centroid x
低态能量 En :: Lower-state energy En
高态能量 En+1 :: Higher-state energy En+1
阱内位置 x :: Position in well x
相干叠加态 |ψ|² :: Coherent-superposition density |ψ|²
精确透射率 T :: Exact transmission T
衰减指数 κa :: Decay exponent κa
入射动能 E :: Incident kinetic energy E
透射概率 T :: Transmission probability T
内区相位 qa :: Interior phase qa
期望核数量 / 个 :: Expected number of nuclei
质量数 A :: Mass number A
每核子结合能 :: Binding energy per nucleon
质心能量 √s :: Centre-of-mass energy √s
电荷差 ΔQ :: Charge difference ΔQ
重子数差 ΔB :: Baryon-number difference ΔB
轻子数差 ΔL :: Lepton-number difference ΔL
每束总能量 :: Total energy per beam
两体末态动量乘光速 pc :: Two-body final-state momentum times c, pc
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();

;
(()=>{const rows=`
返回实验展廊 :: Back to the exhibition
实验装置 :: Apparatus
调节参数 :: Adjust parameters
数据分析 :: Data analysis
选择范例 :: Choose preset
实验展台 :: Experiment display
正在准备三维展台 :: Preparing the 3D display
重力方向 :: Gravity direction
机械球止于首次接触；曲线及读数为理想解 :: Ball stops at first contact; curves and readouts retain the ideal solution
三维器件 · 尺寸按展示缩放 :: 3D apparatus · Display-scaled dimensions
保存图表 :: Save chart
实验页内导航 :: Experiment navigation
分析方式 :: Analysis mode
数值结果曲线 :: Numerical result curves
调节实验参数 :: Adjust experimental parameters
三维模型。方向键旋转，加减键缩放，Home 恢复视角。 :: 3D model. Arrow keys rotate, plus/minus zoom, and Home resets the view.
正在载入精细模型… :: Loading detailed model…
局部近看 :: Close-up
模型部件标注 :: Apparatus labels
弹簧发射器与观察窗 :: Spring launcher and viewing window
落点与水平射程 :: Landing point and horizontal range
拖动旋转 · 滚轮缩放 · 精细装配 :: Drag to rotate · Scroll to zoom · Detailed assembly
运行 :: Run
正在更新器件… :: Updating apparatus…
抛体运动 · 轨迹与瞬时速度 :: Projectile motion · Trajectory and instantaneous velocity
空间坐标采用相同长度比例 :: Spatial axes use one length scale
模型假设与适用范围 :: Assumptions and scope
内置物理基准检查 :: Built-in physics reference checks
以下为模型的固定基准与不变量检查，不代表任意参数下的实测误差。 :: These fixed reference and invariant checks do not represent measured errors for arbitrary parameter settings.
等高 45° 射程 v²/g :: Equal-height 45° range v²/g
落地高度为零 :: Landing height is zero
当前实验时刻 :: Current experiment time
初始时刻 t = 0 :: Initial time t = 0
运行扫描 :: Run scan
扫描参数 :: Scan parameter
扫描输出量 :: Scan output
扫描时刻 :: Scan time
运行时锁定所选时刻与其他参数，在可调刻度上取最多 61 个样点。 :: A scan holds time and all other parameters fixed, sampling up to 61 adjustable settings.
线性拟合 y = ax + b :: Linear fit y = ax + b
幂律拟合 y = axᵇ :: Power fit y = axᵇ
指数拟合 y = a·exp(bx) :: Exponential fit y = a·exp(bx)
拟合扫描数据 :: Fit scan data
两列 CSV :: Two-column CSV
含条件的记录 :: Record with conditions
拟合模型 :: Fit model
将当前方案设为基准 :: Set current configuration as reference
先留下一个基准，再改变条件。 :: Capture a reference, then change the conditions.
点击“记录对比”，然后修改参数或选择另一个范例，就能比较两组曲线与结果。 :: Select “Capture comparison”, then change parameters or choose another preset to compare both curves and results.
当前模型曲线数据 :: Current model curve data
表格在进入此页时取样；导出保存此刻模型输出。不同曲线按各自采样点独立记录。 :: The table is sampled when this tab opens; export saves the current model output. Each curve retains its own sample points.
探究记录 :: Lab record
保存项目与笔记 :: Save project and notes
笔记随项目保存。摘要包含当前模型、参数、数值结果、适用条件和你的记录。 :: Notes are saved with the project. The report includes the model, parameters, numerical results, assumptions and your notes.
研究问题、改变的条件、观察到的结果、尚待验证的解释… :: Research question, changed conditions, observations, and explanations to test…
轨道参考线 :: Orbit reference
切向速度 :: Tangential velocity
轨道半径示意缩放；向量仍采用实际半径 :: Display-scaled orbit radius; vectors use the physical radius
角度编码环 :: Angular encoder ring
旋转半径（示意缩放） :: Rotation radius (display scale)
速度沿切线 · 加速度指向圆心 :: Tangential velocity · Inward acceleration
蓝色：速度  /  珊瑚色：向心加速度 :: Blue: velocity / Coral: centripetal acceleration
矢量长度示意 :: Illustrative vector lengths
r=1,T=2π 时 a=1 :: At r=1, T=2π: a=1
周期加倍使加速度变为 1/4 :: Doubling period reduces acceleration to 1/4
水流示踪 :: Flow markers
对地航迹 :: Shore-frame track
船体 :: Boat
统一比例；岸参考截面不等于水槽壁 :: Common scale; bank reference planes are not tank walls
流场整流栅 :: Flow-straightening grid
对岸观测尺 :: Far-bank scale
起始岸参考截面（非槽壁） :: Starting-bank reference plane (not tank wall)
船参考点与对水航向（统一比例） :: Boat reference point and water-frame heading (common scale)
目标岸参考截面（非槽壁） :: Target-bank reference plane (not tank wall)
统一比例映射；到岸按船参考点跨越岸参考截面定义，箱壁不代表河岸 :: Common-scale mapping. Arrival is defined by the boat reference point crossing the bank plane; tank walls are not banks.
渡河实验 · 相对速度的矢量合成 :: River crossing · Vector addition of relative velocities
船首指向与对岸航迹分开显示 :: Heading and shore-frame track are shown separately
30° 上游补偿零漂移 :: Zero drift with 30° upstream compensation
无偏角渡河 t=W/v :: Normal-heading crossing t=W/v
重力 :: Weight
摩擦力 :: Friction
力箭头按固定比例绘制；接触面为实体 :: Force arrows use a fixed scale; contact surfaces are solid
可调斜面 :: Adjustable incline
摩擦接触面 :: Frictional contact surface
倾角调节 :: Angle adjustment
斜面实验 · 重力、支持力与摩擦 :: Inclined plane · Weight, normal force and friction
克服静摩擦 · 向下滑动 :: Static-friction threshold exceeded · Sliding downhill
重力 mg :: Weight mg
摩擦 f :: Friction f
坡角与位移采用几何比例 :: Geometric slope-angle and displacement scales
光滑 30° 斜面 a=g/2 :: Smooth 30° incline: a=g/2
质量不改变加速度 :: Acceleration is independent of mass
静摩擦按需平衡 :: Static friction adjusts to balance force
无量纲 :: Dimensionless
连接绳 :: Connecting rope
悬挂砝码 :: Hanging masses
槽轮 :: Grooved pulley
两端同尺度位移；显示行程具有端点限制 :: Equal displacement scales at both ends; displayed travel has endpoints
低摩擦滑轮 :: Low-friction pulley
左侧悬挂质量 :: Left hanging mass
右侧悬挂质量 :: Right hanging mass
阿特伍德机 · 理想滑轮 :: Atwood machine · Ideal pulley
绳长固定 · 两侧位移相反 :: Fixed rope length · Opposite displacements
右物块牛顿第二定律 :: Newton’s second law, right mass
左物块牛顿第二定律 :: Newton’s second law, left mass
等质量时平衡 :: Equilibrium at equal masses
左车速度 :: Left-cart velocity
右车速度 :: Right-cart velocity
橡胶缓冲面 :: Rubber buffer surface
碰撞前后共用位置比例；缓冲面在碰撞时相接 :: Common position scale before and after impact; buffer faces meet at impact
一号碰撞小车 :: Collision cart 1
二号碰撞小车 :: Collision cart 2
光电门测速 :: Photogate speed sensor
一维碰撞 · 动量与能量 :: One-dimensional collision · Momentum and energy
碰撞前 / APPROACH :: Before impact / APPROACH
无外部水平冲量 :: No external horizontal impulse
碰撞发生于 :: Collision at
任意恢复系数下动量守恒 :: Momentum conserved for any restitution coefficient
恢复系数定义 :: Restitution-coefficient definition
等质量弹性碰撞交换速度 :: Equal-mass elastic collision exchanges velocities
制动力 :: Braking force
制动终点映射到轨道末端；数值采用理想模型 :: Stopping point mapped to track end; readouts use the ideal model
制动摩擦衬片 :: Brake friction pad
法向载荷 :: Normal load
位移测量尺 :: Displacement scale
摩擦制动 · 机械能耗散 :: Friction braking · Mechanical-energy dissipation
耗散 :: Dissipated
停止距离 :: Stopping distance
摩擦功耗尽初始动能 :: Frictional work dissipates initial kinetic energy
速度翻倍停止距离为四倍 :: Doubling speed quadruples stopping distance
质量不影响停止距离 :: Stopping distance is independent of mass
滚动试件 :: Rolling specimen
可调重块 :: Adjustable ballast
接触斜面 :: Contact incline
β是理想惯量参数；重块行程仅作结构示意 :: β is an ideal inertia parameter; ballast travel is a structural illustration
可换刚体与质量分布 :: Interchangeable body and mass distribution
刚体纯滚动 · 平动与转动 :: Pure rolling · Translation and rotation
平动能占比 :: Translational-energy fraction
轮缘接触点无滑移 · s = Rθ :: No slip at rim contact · s = Rθ
平动加转动能等于势能 :: Translational plus rotational energy equals initial potential energy
圆环加速度 gsinθ/2 :: Ring acceleration gsinθ/2
半径不影响质心速度 :: Centre-of-mass speed is independent of radius
惯量系数 β :: Inertia coefficient β
流体示踪 :: Fluid markers
测压液柱 :: Manometer columns
空心流道 :: Hollow flow channel
两色粒子同为流体示踪；管径作共同归一化 :: Both marker colours trace fluid; tube diameters use a common normalisation
入口测压柱 :: Inlet manometer
喉部测压柱 :: Throat manometer
渐缩流道与窄管出口 :: Converging channel and narrow outlet
文丘里管 · 连续性与伯努利方程 :: Venturi tube · Continuity and Bernoulli’s equation
示踪粒子按体积流量推进 · 管径比例保留 :: Markers follow volume flow rate · Diameter ratios preserved
体积流量连续 :: Volume-flow continuity
伯努利总压守恒 :: Bernoulli total-pressure conservation
半径减半流速变四倍 :: Halving radius quadruples flow speed
正端播种场线 :: Field lines seeded at positive charge
负端播种场线 :: Field lines seeded at negative charge
探针电场 :: Probe field
两色区分播种电荷；所有箭头均沿电场方向 :: Colours distinguish seed charges; all arrows follow field direction
正负点电荷 :: Positive and negative point charges
三维电场线 :: 3D field lines
电场探针 :: Electric-field probe
电学实时观测 :: Live electrical readouts
异号电荷 · 场线由正指向负 :: Opposite charges · Field lines from positive to negative
同号电荷 · 比较叠加后的场 :: Like charges · Compare the superposed field
电场扫描 · 双电荷与测量探针 :: Field scan · Two charges and a measurement probe
箭头表示场方向，长度不代表场强 :: Arrows show direction; their lengths do not encode field strength
偶极子中点电势为零 :: Zero potential at dipole midpoint
偶极子中点电场叠加 :: Fields add at dipole midpoint
等量同号电荷中点电场相消 :: Equal like charges cancel midpoint fields
电荷示意 :: Charge illustration
高斯积分面 :: Gaussian integration surface
高斯面是数学积分面，非实体外壳 :: A Gaussian surface is a mathematical integration surface, not a solid shell
球对称电荷分布 :: Spherically symmetric charge
径向场强探测 :: Radial-field probe
球内积分面 · 包围部分电荷 :: Interior Gaussian surface · Partial enclosed charge
壳内场强为零 · 包围电荷为零 :: Zero field inside shell · Zero enclosed charge
球外积分面 · 包围全部电荷 :: Exterior Gaussian surface · All charge enclosed
高斯定律 · 球面电通量 :: Gauss’s law · Electric flux through a sphere
均匀带电实心球 :: Uniformly charged solid sphere
高斯面 :: Gaussian surface
带电区域 :: Charged region
两球面共用半径比例 :: Both spheres share a radius scale
实心球内部高斯通量 :: Gaussian flux inside solid sphere
表面电场连续 :: Field continuity at solid-sphere surface
球壳内部零场 :: Zero field inside spherical shell
介质板 :: Dielectric slab
板间电场 :: Field between plates
金属极板 :: Metal plates
极板与介质面积示意缩放；读数使用实际参数 :: Plate and dielectric areas are display-scaled; readouts use physical parameters
平行极板 :: Parallel plates
插入介质 :: Inserted dielectric
电源接入 · 固定电压，电荷随介质变化 :: Source connected · Fixed voltage, charge varies with dielectric
固定电荷 · 电压随介电常数变化 :: Fixed charge · Voltage varies with permittivity
平行板电容器 · 电介质与储能 :: Parallel-plate capacitor · Dielectric and stored energy
恒定电压边界 :: Fixed-voltage boundary
场强 :: Field strength
极板和介质尺寸示意 · 忽略边缘场 :: Illustrative plate/dielectric dimensions · Fringing neglected
介质使电容变为 εr 倍 :: Dielectric multiplies capacitance by εr
固定电荷时电压为 V0/εr :: At fixed charge, voltage is V0/εr
电容储能两公式之比 = 1 :: Ratio of the two capacitor-energy formulas = 1
充放电时电流反向；分段指示对应 Vc / 初始电压 :: Current reverses between charge and discharge; the indicator shows Vc / initial voltage
电源隔离 · 电容经电阻放电 :: Source isolated · Capacitor discharges through resistor
RC 电路 · 电荷的积累与释放 :: RC circuit · Charge accumulation and release
电源接入 · 电流建立 :: Source connected · Current builds
亮点表示约定电流方向 :: Markers show conventional current direction
一个时间常数充电 63.2% :: Charging reaches 63.2% after one time constant
充放电电压之和恒为 V0 :: Charging and discharging voltages sum to V0
磁场参考圈 :: Magnetic-field reference circles
电流方向 :: Current direction
安培力 :: Ampère force
磁场圈是辅助示意，非真实导线 :: Field circles are visual aids, not physical wires
平行载流导线 :: Parallel current-carrying wires
环绕磁场 :: Circulating magnetic field
安培力方向 :: Ampère-force direction
同向电流 · 相互吸引 :: Parallel currents · Attraction
反向电流 · 相互排斥 :: Opposite currents · Repulsion
平行电流 · 磁场与相互作用 :: Parallel currents · Fields and interaction
截面视图 · 圆点向外，叉号向内 :: Cross-section · Dot outward, cross inward
同向等电流中点零场 :: Equal parallel currents give zero midpoint field
反向中点磁场叠加 :: Opposite-current midpoint fields add
单导线安培环路定律 :: Ampère’s circuital law for one wire
可见细束 :: Visible fine beam
电子光斑 :: Electron spot
质子光斑 :: Proton marker
发光短迹为连续束流示踪；电子观察剖开玻璃，半径仍按对数映射 :: Short luminous trails trace a continuous beam. Electron close-up sections the glass; radius remains logarithmically mapped.
带电粒子轨道 :: Charged-particle orbit
电子 · 半径按对数映射展示 :: Electron · Logarithmic radius mapping
质子 · 半径按对数映射展示 :: Proton · Logarithmic radius mapping
速度方向 :: Velocity direction
磁力方向 :: Magnetic-force direction
磁场方向 :: Magnetic-field direction
展品显示方式 :: Exhibit view
现象讲解与操作 :: Explanation and controls
暂停并按理论时钟推进四分之一回旋周期 :: Pause and advance by one quarter of the theoretical cyclotron period
放大电子路径并剖开玻璃包壳 :: Enlarge electron path and section the glass envelope
观察电子 :: Inspect electron path
细束返回枪体后吸收；完整圆与T为理想参考 :: Beam absorbed on return to the gun; full circle and T are ideal references
带电粒子 · 匀强磁场中的回旋 :: Charged particle · Cyclotron motion in a uniform field
磁场垂直屏幕向外 · 磁力不做功 :: Field out of the screen · Magnetic force does no work
向心力/洛伦兹力 = 1 :: Centripetal/Lorentz force = 1
磁力与速度正交，功率为零 :: Magnetic force perpendicular to velocity: zero power
回旋周期与速度无关 :: Cyclotron period is independent of speed
运动速度 :: Motion velocity
磁阻力 :: Magnetic drag
示踪沿闭合导体，不表示真实电子漂移速度 :: Markers follow the closed conductor, not actual electron drift speed
导体切割磁场 · 磁阻力反向 :: Conductor crosses field · Magnetic drag opposes motion
滑动导体棒 :: Sliding conductor rod
闭合导电轨道 :: Closed conducting rails
外接电阻 :: External resistor
滑动导体棒 · 动生电动势 :: Sliding rod · Motional emf
导轨长度随速度缩放；演示前 8 s 后保持 :: Rails scale with speed; display holds after the first 8 s
机械功率等于焦耳热 :: Mechanical power equals Joule-heating power
磁通变化率等于动生电动势 :: Flux-change rate equals motional emf
速度翻倍功率四倍 :: Doubling speed quadruples power
线圈磁场 :: Coil magnetic field
实体绕组 :: Physical winding
显示36匝为结构示意；L采用独立理想参数 :: 36 displayed turns illustrate structure; L is an independent ideal parameter
多匝自感线圈 :: Multi-turn inductor
铁芯与绕组 :: Core and winding
暂态开关 :: Transient switch
电源隔离 · 电感续流 :: Source isolated · Inductor freewheeling
RL 电路 · 自感与电流响应 :: RL circuit · Self-inductance and current response
接通过程满足 Kirchhoff 方程 :: Switch-on satisfies Kirchhoff’s equation
续流总耗散能等于初始磁能 :: Freewheel dissipation equals initial magnetic energy
稳态电流 V/R :: Steady current V/R
外加磁场 :: Applied magnetic field
线圈法向 :: Coil normal
绕组8匝为结构示意，计算N按匝数控件 :: Eight displayed turns illustrate structure; calculation uses the turn-count control N
旋转线圈 :: Rotating coil
剖视磁极与磁场间隙 :: Sectioned poles and field gap
滑环与电刷 :: Slip rings and brushes
开路电动势 · 显示绕组8匝，计算采用设定N :: Open-circuit emf · Eight displayed turns; calculation uses specified N
磁极剖开展示 · 几何按展示缩放 :: Sectioned poles · Display-scaled geometry
绕组显示8匝为结构示意；计算采用N= :: Eight turns illustrate structure; calculation uses N=
交流发电 · 旋转线圈与磁通 :: AC generation · Rotating coil and flux
瞬时电动势 :: Instantaneous emf
磁通链 :: Flux linkage
线圈法向与磁场夹角 θ = ωt :: Coil-normal angle to field θ = ωt
电动势等于负磁通链导数 :: Emf equals the negative flux-linkage derivative
磁通极大时电动势为零 :: Zero emf at maximum flux
频率加倍峰值加倍 :: Doubling frequency doubles peak emf
线圈匝数 :: Winding turn count
金属弹簧 :: Metal spring
相位向量 :: Phase vector
振幅采用展示尺度，周期按理想弹簧振子计算。 :: Amplitude uses a display scale; period uses the ideal spring-oscillator model.
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();

;
(()=>{const rows=`
精密滚轮小车 :: Precision roller carriage
弹簧固定端 :: Fixed spring end
直线位移标尺 :: Linear displacement scale
弹簧振子 · 动态实验 :: Spring oscillator · Dynamic experiment
位移采用固定标尺；最大行程 ±0.5 m :: Fixed displacement scale; maximum travel ±0.5 m
m=1 kg, k=4π² N/m 的周期为 1 s :: At m=1 kg, k=4π² N/m, the period is 1 s
端点速度为零 :: Zero velocity at a turning point
动能带 :: Kinetic-energy band
弹性势能带 :: Elastic-energy band
端钩与吊耳 :: End hook and eyelet
色带长度表示能量份额，实体运动采用展示尺度。 :: Band length encodes energy fraction; physical motion uses a display scale.
弹簧势能 :: Spring potential energy
悬挂惯性质量 :: Suspended inertial mass
动能与势能交换 :: Kinetic–potential energy exchange
振动能量 · 相空间轨迹 :: Oscillator energy · Phase-space trajectory
相图坐标标尺：x=±A，v=±Aω :: Phase-portrait scale: x=±A, v=±Aω
左右端势能最大 · 上下端动能最大 :: Potential energy peaks left/right · Kinetic energy peaks top/bottom
任意相位下 K+U=E :: K+U=E at every phase
振幅加倍使能量四倍 :: Doubling amplitude quadruples energy
合成轨迹 :: Superposed trajectory
合成位移点 :: Resultant displacement point
双轴振镜 :: Two-axis oscillating mirror
轨迹是正交或同向振动的数学合成，并非绳索。 :: The trajectory is a mathematical superposition of perpendicular or collinear oscillations, not a rope.
独立振动驱动器 :: Independent oscillator drive
第二振动驱动器 :: Second oscillator drive
李萨如轨迹 · 正交振动的合成 :: Lissajous trajectory · Perpendicular superposition
相图坐标标尺：两轴均为 ±A :: Phase-portrait scale: ±A on both axes
2 Hz 与 2.2 Hz 的拍频 :: Beat frequency for 2 Hz and 2.2 Hz
等频 π/2 垂直振动半径平方恒定 :: Constant squared radius for equal-frequency perpendicular oscillations at phase π/2
气阻尼器 :: Pneumatic damper
位移方向 :: Displacement direction
机构行程按展示尺度映射，阻尼响应由理想模型计算。 :: Mechanism travel uses a display scale; damping response uses the ideal model.
气动阻尼器 :: Pneumatic damper
阻尼振动 · 能量耗散 :: Damped oscillator · Energy dissipation
临界阻尼 t=1 的解析位移 :: Analytical displacement at t=1 for critical damping
欠阻尼初速为零 :: Zero initial velocity in underdamped motion
过阻尼初始位移 :: Initial overdamped displacement
偏心驱动机构 :: Eccentric drive
驱动相位 :: Driving phase
共振幅度采用有界展示映射，数值读数保持原模型。 :: Resonance amplitude uses a bounded display mapping; numerical readouts retain the original model.
受迫驱动机构 :: Forced-oscillation drive
受迫振动 · 稳态响应 :: Driven oscillator · Steady-state response
位移按当前稳态振幅归一化 :: Displacement normalised to current steady amplitude
固有频率处 A=F₀/(bω₀) :: At the natural frequency: A=F₀/(bω₀)
固有频率处 δ=π/2 :: At the natural frequency: δ=π/2
稳态输入功率等于阻尼耗散 :: Steady input power equals damping dissipation
驱动/固有频率 :: Driving/natural frequency
横波介质 :: Transverse-wave medium
标记质点 :: Marked material point
夹线与吸收端 :: String clamp and absorbing end
横向位移放大，标记点随介质振动而非随波前平移。 :: Transverse displacement is enlarged; the marker oscillates with the medium rather than travelling with the wavefront.
电磁振动源 :: Electromagnetic vibrator
吸收端 :: Absorbing end
行波实验 · 波形传播与介质振动 :: Travelling wave · Phase propagation and medium oscillation
固定质点 x = 4 m :: Fixed material point x = 4 m
波形传播方向 :: Wave propagation direction
观察区间 0—8 m :: Viewing interval 0–8 m
质点沿竖直方向运动，不随波迁移 :: Material points move vertically, without travelling with the wave
λ=2 m, f=3 Hz 的波速 :: Wave speed at λ=2 m, f=3 Hz
平移一个波长后相位恢复 :: Phase repeats after one wavelength
驻波波形 :: Standing-wave profile
波节与质点 :: Nodes and material points
张力绳与滑轮 :: Tension cord and pulley
波形按理想固定端边界计算，横向位移采用展示尺度。 :: Wave profile uses ideal fixed-end boundaries; transverse displacement uses a display scale.
固定端约束 :: Fixed-end constraint
张力调节滑轮 :: Tension-adjusting pulley
弦的驻波 · 固定端与振动模态 :: String standing wave · Fixed ends and normal modes
两端固定 · 虚线为振幅包络 :: Fixed ends · Dashed amplitude envelope
时间已按模型设置慢放 :: Time slowed according to model settings
给定弦基频 25 Hz :: Reference-string fundamental: 25 Hz
第三谐波为基频三倍 :: Third harmonic equals three times the fundamental
固定端位移为零 :: Zero displacement at fixed ends
模态阶数 :: Mode number
水面位移 :: Surface displacement
同频振源 :: Equal-frequency sources
水面高度放大，波程差与相位按物理坐标计算。 :: Surface height is enlarged; path differences and phase use physical coordinates.
相干双振源 :: Coherent source pair
真实起伏水面 :: Displaced water surface
干涉节点与腹线 :: Interference nodal and antinodal lines
双源相干波 · 场分布与干涉 :: Coherent two-source waves · Field and interference
绿色/金色表示瞬时正负相位；右侧为平均强度 :: Green/gold indicate instantaneous phase sign; mean intensity is shown at right
坐标等比例 :: Equal coordinate scales
同相源中央强度为单源四倍 :: In-phase central intensity is four times single-source intensity
反相源中央强度为零 :: Zero central intensity for antiphase sources
对称屏幕两点强度相等 :: Equal intensities at symmetric screen points
历史发射波前 :: Previously emitted wavefronts
声源速度 :: Source velocity
接收者速度 :: Receiver velocity
波前按周期抽样，空间与时间均采用展示尺度。 :: Wavefronts are sampled by cycle; space and time use display scales.
移动声源 :: Moving source
接收传声器 :: Receiver microphone
发射时刻的波面 :: Wavefront at emission
运动声源与历史发射位置 :: Moving source and previous emission positions
接收者与波前相遇 :: Receiver encounters wavefronts
球面波前 · 波面运动已减速 :: Spherical wavefronts · Motion slowed
声波多普勒 · 运动声源与观察者 :: Acoustic Doppler effect · Moving source and observer
声源 S :: Source S
观察者 O :: Observer O
声源随动视图；每40个周期抽取波前，慢放示意 :: Source-following view; one wavefront per 40 cycles, shown in slow motion
静止声源与观察者无频移 :: No shift for stationary source and observer
声源以半声速接近时频率加倍 :: A source approaching at half sound speed doubles frequency
同速同向运动在本符号下抵消 :: Equal velocities in the same direction cancel under this convention
传播路径 :: Propagation paths
传播光点 :: Propagation markers
屏幕相对光强 :: Relative screen intensity
光线示意传播方向，屏幕显示理想远场衍射强度。 :: Rays illustrate propagation direction; the screen shows ideal far-field diffraction intensity.
激光与准直光束 :: Laser and collimated beam
可切换缝片 :: Interchangeable slit plate
衍射接收屏 :: Diffraction screen
衍射光学平台 · 远场强度分布 :: Diffraction bench · Far-field intensity
光源 :: Light source
远场屏 :: Far-field screen
光路器件为示意；屏上强度由远场模型计算 :: Apparatus is illustrative; screen intensity uses the far-field model
固定观察角窗 ±6° :: Fixed angular window ±6°
所有模式轴上强度为一 :: Unit axial intensity in every mode
单缝首暗纹强度为零 :: Zero intensity at first single-slit minimum
双缝半级路径差为暗纹 :: Half-order double-slit path difference gives a minimum
光栅缝数 :: Grating slit count
入射与反射路径 :: Incident and reflected paths
反射强度分布 :: Reflected-intensity distribution
三点光学平台 :: Three-point optical mount
膜厚及横向尺寸采用不同展示尺度，颜色表示反射强度。 :: Film thickness and lateral dimensions use different display scales; colour encodes reflected intensity.
平行薄膜层 :: Parallel film layers
平凸透镜与接触面 :: Plano-convex lens and contact surface
反射干涉观测 :: Reflected-interference observation
界面与光程差 :: Interfaces and optical path difference
平面玻璃基片 :: Flat glass substrate
牛顿环 · 等厚干涉 :: Newton’s rings · Equal-thickness interference
中心 → 边缘 0—2 mm :: Centre → edge 0–2 mm
按像素直接计算薄隙反射率，四点径向采样 :: Per-pixel thin-gap reflectance with four-point radial sampling
局部薄隙模型 :: Local thin-gap model
零厚度恢复空气玻璃界面 4% :: Zero thickness restores 4% air–glass reflectance
匹配折射率四分之一波膜消反 :: Index-matched quarter-wave film cancels reflection
半波厚度恢复裸基底反射 :: Half-wave thickness restores bare-substrate reflection
入射介质折射率 :: Incident-medium index
膜折射率 :: Film index
基底折射率 :: Substrate index
透振电场示意 :: Transmitted electric-field illustration
入射正交分量 :: Orthogonal incident components
偏振片透振轴 :: Polariser transmission axis
曲线表示电场方向与振幅，不是实体绳或光线轨迹。 :: Curves show electric-field direction and amplitude, not physical strings or ray trajectories.
线偏振光基准 :: Linear-polarisation reference
检偏器与透振方向 :: Analyser and transmission axis
透射偏振光 :: Transmitted polarised light
起偏器 :: Polariser
中间偏振片 :: Middle polariser
偏振光学 · 透振轴与光强 :: Polarisation bench · Transmission axes and intensity
透振轴为平面上的投影示意 :: Transmission axes shown as planar projections
45° 检偏透射一半 :: Analyser at 45° transmits one half
三片 0°/45°/90° 透射 I₀/8 :: Three axes at 0°/45°/90° transmit I₀/8
交叉偏振片消光 :: Crossed polarisers give extinction
平行入射光线 :: Parallel incident ray
过光心光线 :: Optical-centre ray
物与像 :: Object and image
采用理想薄透镜；虚像由反向延长线表示，距离压缩展示。 :: Ideal thin lens; virtual images use backward ray extensions. Distances are compressed for display.
物面与物距 :: Object plane and distance
可换会聚与发散透镜 :: Interchangeable converging/diverging lens
实像面与放大率 :: Real-image plane and magnification
虚像与放大率 :: Virtual image and magnification
透镜成像 · 主光线追迹 :: Lens imaging · Principal-ray tracing
物 :: Object
虚像 :: Virtual image
近轴光线模型 · 光线计算与玻璃造型分开 :: Paraxial ray model · Ray calculation separate from glass geometry
物在 2f 时像在 2f :: Object at 2f gives image at 2f
焦内 u=5,f=10 的虚像放大率 :: Virtual-image magnification at u=5, f=10
焦点处识别无穷远 :: Image recognised as infinite at focus
发散透镜虚像距 :: Diverging-lens virtual-image distance
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();

;
(()=>{const rows=`
代表性气体粒子 :: Representative gas particles
活塞与密封缸 :: Piston and sealed cylinder
定量程压强表 :: Fixed-range pressure gauge
粒子数量与大小为示意，压强由理想气体状态方程计算。 :: Particle count and size are illustrative; pressure uses the ideal-gas equation.
活动活塞 :: Moving piston
分子动量交换 :: Molecular momentum exchange
气体压强计 :: Gas pressure gauge
理想气体 · 微观运动与宏观状态 :: Ideal gas · Microscopic motion and macroscopic state
粒子运动示意；定量结果来自理想气体方程 :: Illustrative particle motion; quantitative results use the ideal-gas equation
动力学压强与状态方程一致 :: Kinetic-theory pressure agrees with the equation of state
等温压缩体积减半压强加倍 :: Isothermal halving of volume doubles pressure
阿伏伽德罗联系 R=NₐkB :: Avogadro relation R=NₐkB
第一组代表粒子 :: First representative ensemble
对照组代表粒子 :: Comparison ensemble
抽样速度方向 :: Sampled velocity directions
短线表示部分粒子速度，球数与尺寸不代表真实分子尺度。 :: Short lines show selected velocities; sphere count and size do not represent actual molecular scales.
第一分子系综 :: First molecular ensemble
温度比较系综 :: Temperature-comparison ensemble
高速分子筛选 :: High-speed molecule selection
分子速率 · 统计分布 :: Molecular speeds · Statistical distribution
面积 = 1 · 曲线为概率密度 :: Area = 1 · Curves are probability densities
阈值以上 :: Above threshold
坐标随参数自动缩放；特征速率见上方数值 :: Axes adapt to parameters; characteristic speeds are given above
面积归一化 :: Area normalisation
分布积分归一化 :: Distribution-integral normalisation
二阶矩给出 3RT/M :: Second moment gives 3RT/M
传热方向 :: Heat-transfer direction
做功方向 :: Work direction
粒子仅示意；热量、功与状态量按所选理想过程计算。 :: Particles are illustrative; heat, work and state variables use the selected ideal process.
准静态活塞 :: Quasistatic piston
受控热交换 :: Controlled heat exchange
气体状态观测 :: Gas-state measurement
压力表与状态观测 :: Pressure gauge and state measurement
热力学过程 · 活塞状态路径 :: Thermodynamic process · Piston-state path
进度 :: Progress
末态 W :: Final W
末态 Q :: Final Q
末态 ΔU :: Final ΔU
准静态状态演示 · 非发动机运动学 :: Quasistatic state illustration · Not engine kinematics
等温膨胀功为 nRT ln2 :: Isothermal expansion work nRT ln2
绝热 pV^γ 守恒 :: Adiabatic pV^γ invariant
传热与做功 :: Heat and work
热接触鞋 :: Thermal-contact shoe
接触鞋退让对应绝热段，气体按理想可逆循环计算。 :: Retracted contact shoes indicate adiabatic stages; gas follows the ideal reversible cycle.
高温热库 :: Hot reservoir
四阶段工作物质 :: Working gas through four stages
低温热库 :: Cold reservoir
卡诺循环 · 可逆热机 :: Carnot cycle · Reversible engine
状态点沿循环演示；不表示真实发动机速度 :: State point follows the cycle; it does not represent real engine speed
600 K/300 K 效率为 50% :: Efficiency at 600 K/300 K is 50%
闭合 p–V 曲线积分等于净热 :: Closed p–V integral equals net heat
可逆热库总熵为零 :: Zero total reservoir entropy change for a reversible cycle
绝热回程温度恢复热库温度 :: Adiabatic return restores hot-reservoir temperature
等温膨胀比 :: Isothermal expansion ratio
界面显示前800条记录，CSV包含全部数据。 :: The interface shows the first 800 records; CSV includes all data.
温度与气体粒子 :: Temperature and gas particles
热流示意点 :: Heat-flow markers
热桥或中央刀闸 :: Thermal bridge or central gate
自由膨胀采用代表性粒子路径，理想体积比忽略阀孔死体积。 :: Free expansion uses representative paths; ideal volume ratio neglects valve dead volume.
高温与低温物体 :: Hot and cold bodies
接触或移除隔板 :: Contact or remove the partition
不可逆趋近平衡 :: Irreversible approach to equilibrium
有限热体 1 :: Finite body 1
热接触通道 :: Thermal-contact channel
有限热体 2 :: Finite body 2
可重配置左腔 · 初态气体 :: Reconfigurable left chamber · Initial gas
中央真实刀闸 · 开孔后通流 :: Physical central gate · Flow through open aperture
理想态示意 · 代表性粒子路径 :: Ideal-state illustration · Representative particle paths
有限热体 · 不可逆热交换 :: Finite bodies · Irreversible heat exchange
热体 1 :: Body 1
热体 2 :: Body 2
动画为状态插值，不表示瞬态流体动力学 :: Animation interpolates states; it does not solve transient fluid dynamics
等量热体共同末温 450 K :: Equal-amount bodies reach 450 K
孤立双热体总能量守恒 :: Total energy conserved for the isolated pair
等温热体熵产为零 :: Equal-temperature bodies generate no entropy
无膨胀极限熵变为零 :: Zero entropy change in the no-expansion limit
自由膨胀体积比 :: Free-expansion volume ratio
状态演示进度 u（非时间） :: State progress u (not time)
光锥 :: Light cone
同时面 :: Simultaneity plane
时空事件 :: Spacetime event
光锥与同时面是坐标图形，不是实体装置 :: Light cones and simultaneity planes are coordinate graphics, not apparatus
光锥与因果区域 :: Light cone and causal regions
洛伦兹坐标变换 :: Lorentz coordinate transformation
时空图 · 洛伦兹变换 :: Spacetime diagram · Lorentz transformation
事件 E :: Event E
间隔 s² :: Interval s²
x 与 ct 使用相同标尺；光世界线为 45° :: x and ct use the same scale; light worldlines are at 45°
相对论坐标变换 :: Relativistic coordinate transformation
β=0.6 的 γ=1.25 :: At β=0.6, γ=1.25
洛伦兹间隔不变 :: Lorentz-interval invariance
差值 :: Difference
正能量质量壳 :: Positive-energy mass shell
等能截线 :: Constant-energy sections
能量与动量投影 :: Energy and momentum projections
共用静能标度；曲面表示正能量质量壳 :: Common rest-energy scale; surface represents the positive-energy mass shell
能量动量质量壳 :: Energy–momentum mass shell
静能阈值 :: Rest-energy threshold
动量空间投影 :: Momentum-space projection
相对论能量 · 静止能与动能 :: Relativistic energy · Rest and kinetic energy
静止能 :: Rest energy
环形面积表示两种能量所占比例 :: Ring areas encode the two energy fractions
能量动量质壳关系 :: Energy–momentum mass-shell relation
低速动能趋近 mv²/2 :: Low-speed kinetic energy approaches mv²/2
β=0.001 的相对误差小于 10⁻⁶ :: Relative error below 10⁻⁶ at β=0.001
低温参考 :: Lower-temperature reference
高温参考 :: Higher-temperature reference
三线温度为0.75T、T、1.25T；同标度 :: Three temperatures: 0.75T, T, 1.25T; common scale
空腔辐射开口 :: Cavity radiation aperture
光谱辐射分布 :: Spectral radiation distribution
辐射接收器 :: Radiation detector
热辐射 · 普朗克分布 :: Thermal radiation · Planck distribution
探测 λ :: Detector λ
腔体与光线示意 · 谱线由普朗克公式计算 :: Illustrative cavity and rays · Spectrum calculated from Planck’s law
波长越短，光子能量越高 :: Shorter wavelength means higher photon energy
5800 K 的维恩峰约 499.6 nm :: Wien peak at 5800 K: about 499.6 nm
谱峰驻点 :: Stationary point at spectral peak
峰值高于相邻 ±1% 波长 :: Peak exceeds neighbouring wavelengths at ±1%
温度加倍总功率×16 :: Doubling temperature multiplies total power by 16
比例 :: Ratio
灰体发射率 ε :: Grey-body emissivity ε
入射光子 :: Incident photons
发射与收集电子 :: Emitted and collected electrons
表面吸收闪光 :: Surface-absorption flashes
光强为零时光子与电子均关闭；短迹表示示意输运，可切换电子观察 :: At zero intensity, photon and electron markers are off. Short trails illustrate transport; an electron close-up is available.
光敏阴极 :: Photocathode
真空光电管 :: Vacuum photocell
集电阳极 :: Collector anode
超过截止频率 · 光电子发射 :: Above threshold frequency · Photoemission
入射光 :: Incident light
光电子 :: Photoelectrons
剖视与轨道采用示意缩放，数值由理想模型计算。 :: Sections and trajectories use illustrative scales; values use the ideal model.
未超过截止频率 · 无光电子发射 :: Below threshold frequency · No photoemission
光电效应 · 入射光与逸出电子 :: Photoelectric effect · Incident light and emitted electrons
金属表面 :: Metal surface
粒子流为示意 :: Particle streams are illustrative
400 nm 光子能量约 3.0996 eV :: A 400 nm photon has energy about 3.0996 eV
光强影响电流而非最大动能 :: Intensity changes current, not maximum kinetic energy
强度×2，电流×2，Kmax 不变 :: Intensity ×2, current ×2, Kmax unchanged
阈值以下电流为零 :: Zero current below threshold
散射光子 :: Scattered photon
反冲电子 :: Recoil electron
接收器为结构剖视；不模拟有限孔径计量 :: Receiver shown in structural section; finite-aperture measurement is not simulated
准直入射光子 :: Collimated incident photon
散射靶 :: Scattering target
角分辨环形探测器 :: Angle-resolving ring detector
探测器结构剖视 · 理想点角度散射 :: Sectioned detector · Ideal point-angle scattering
康普顿散射 · 光子与电子 :: Compton scattering · Photon and electron
电子反冲 :: Electron recoil
方向由动量守恒确定；波形符号仅作示意 :: Direction follows momentum conservation; wave symbols are illustrative
反向散射移动 2λC :: Backscattering shift 2λC
电子反冲满足相对论质壳 :: Electron recoil satisfies the relativistic mass shell
180° 下 pe c = Eγ+Eγ′ :: At 180°, pe c = Eγ+Eγ′
跃迁谱线 :: Transition lines
代表占据点 :: Representative occupation markers
分光与接收组件 :: Dispersion and detection assembly
谱线由里德伯公式计算；点云不是电子轨道 :: Lines use the Rydberg formula; point clouds are not electron orbits
氢放电光源 :: Hydrogen discharge source
离散能级与跃迁 :: Discrete levels and transitions
光谱分辨与波长 :: Spectral resolution and wavelength
能级与概率分布示意 · 非经典电子轨道 :: Levels and probability illustration · Not classical electron orbits
氢原子光谱 · 离散能级跃迁 :: Hydrogen spectrum · Discrete transitions
0 eV · 电离极限 :: 0 eV · Ionisation limit
跃迁光子 :: Transition photon
光谱线位置定量；线宽与跃迁时间为示意 :: Quantitative line positions; illustrative linewidths and transition times
可见区 380—750 nm :: Visible range 380–750 nm
Hα 真空波长约 656.47 nm :: Hα vacuum wavelength: about 656.47 nm
Lyman α 真空波长约 121.57 nm :: Lyman α vacuum wavelength: about 121.57 nm
能量差满足光子关系 :: Energy difference satisfies the photon relation
终止能级 nₗ :: Final level nₗ
能级阶差 nᵤ−nₗ :: Level difference nᵤ−nₗ
概率包络 :: Probability envelope
复振幅相位 0→2π :: Complex-amplitude phase 0→2π
初始概率参考 :: Initial-probability reference
透明曲面表示概率密度，彩带颜色表示复振幅相位 :: Transparent surface shows probability density; ribbon colour shows complex-amplitude phase
复振幅与物质波相位 :: Complex amplitude and matter-wave phase
自由波包展宽 :: Free-packet spreading
复振幅与概率包络 · 空间按展示缩放 :: Complex amplitude and probability envelope · Display-scaled space
自由波包 · 初始与当前分布 :: Free packet · Initial and current distributions
虚线：初态，实线：当前；两线共用密度标尺 :: Dashed: initial, solid: current; common density scale
150 eV 电子波长约 0.10014 nm :: 150 eV electron wavelength: about 0.10014 nm
初态不确定度积 ℏ/2 :: Initial uncertainty product ℏ/2
展宽尺度正比于 σ₀² :: Spreading time scale proportional to σ₀²
宽度×2，时间×4 :: Width ×2, time ×4
无限势边界 :: Infinite-potential boundary
两端振幅为零；相位色不表示概率大小 :: Zero endpoint amplitude; phase colour does not encode probability
势阱内概率密度 · 空间按展示缩放 :: Probability density in well · Display-scaled space
无限深势阱 · 概率密度随时间演化 :: Infinite well · Time-dependent probability density
面积归一 · 透视厚度为展示效果 :: Unit area · Perspective thickness is a display effect
1 nm 势阱基态约 0.37603 eV :: Ground state of a 1 nm well: about 0.37603 eV
相干叠加归一化独立积分 :: Independent normalisation integral for coherent superposition
Simpson 积分= :: Simpson integral=
阱壁边界概率为零 :: Zero probability at the walls
x=0,L 处 ψ=0 :: ψ=0 at x=0,L
低能态量子数 n :: Lower-state quantum number n
高能态权重 a :: Higher-state weight a
矩形势区域 :: Rectangular-potential region
入射能量线 :: Incident-energy line
面高为概率密度；透射振幅未做视觉增益 :: Surface height is probability density; no visual gain is applied to transmitted amplitude
复波函数与势垒 · 波幅采用同一比例 :: Complex wavefunction and barrier · Common amplitude scale
量子隧穿 · 概率流透射 :: Quantum tunnelling · Probability-current transmission
振幅包络示意；透射率使用精确公式 :: Illustrative amplitude envelope; transmission uses the exact formula
势垒上方 qa=π 完全透射 :: Full above-barrier transmission at qa=π
势垒顶连续极限 :: Continuous limit at barrier top
宽势垒抑制隧穿 :: Wider barrier suppresses tunnelling
相同能量与高度，a 加倍使 T 下降 :: At fixed energy and height, doubling a decreases T
母核代表点 :: Parent markers
子核代表点 :: Daughter markers
稳定产物代表点 :: Stable-product markers
90个代表点按期望分配，不是随机衰变记录 :: 90 markers allocated by expected fractions, not a sampled decay history
放射性衰变链 · A → B → C :: Radioactive chain · A → B → C
稳定 C :: Stable C
圆点表示期望数比例；时间不循环重置 :: Dots show expected population fractions; time does not loop
活度 :: Activity
一个半衰期后母核减半 :: Parent population halves after one half-life
等衰变常量子核峰值 N₀/e :: Equal decay constants give daughter peak N₀/e
链中总核数守恒 :: Total nuclei conserved throughout chain
初始母核数 N₀ / 个 :: Initial parent population N₀
组成密度剖面 :: Composition-density section
中子位置 :: Neutron positions
高斯包络是组成示意，不是多体量子态 :: Gaussian envelope illustrates composition, not a many-body quantum state
核结合能 · 液滴模型与质量亏损 :: Nuclear binding · Liquid-drop model and mass defect
中子 :: Neutron
体积项 :: Volume term
表面项 :: Surface term
库仑项 :: Coulomb term
不对称项 :: Asymmetry term
配对项 :: Pairing term
液滴模型预测为束缚态 :: Liquid-drop model predicts a bound state
核子排布示意；带符号条形为结合能贡献 :: Illustrative nucleon arrangement; signed bars show binding-energy contributions
铁 56 结合能量级接近实测 :: Iron-56 binding-energy scale close to measurement
模型 8.8491 MeV，实测约 8.79 MeV :: Model: 8.8491 MeV; measured: about 8.79 MeV
质量亏损能量守恒 :: Mass-defect energy consistency
铁每核子结合能大于铀 :: Iron has greater binding energy per nucleon than uranium
质子数 Z :: Proton number Z
中子数 N :: Neutron number N
入射代表粒子 :: Representative incident particles
候选末态轨迹 :: Candidate final-state tracks
分层探测器 :: Layered detector
末态仅作守恒筛查；轨迹曲率为示意 :: Final states are conservation screening only; track curvature is illustrative
切剖粒子探测器 :: Sectioned particle detector
硅径迹与量能器 :: Silicon tracker and calorimeter
电子正电子对撞点 :: Electron–positron interaction point
守恒与阈值筛查 · 候选末态轨迹示意 :: Conservation and threshold screening · Illustrative candidate tracks
粒子对撞 · 阈值与守恒筛查 :: Particle collision · Threshold and conservation screening
守恒量不匹配：候选末态被排除 :: Conservation mismatch: candidate final state excluded
通过仅表示必要条件；不计算反应截面或概率 :: Passing indicates necessary conditions only; no cross-section or probability is calculated
阈值 :: Threshold
μ 对阈值末态动量为零 :: Zero muon-pair momentum at threshold
每束能量 = mμc² :: Each beam energy = mμc²
等质量末态 E²−pc²=m²c⁴ :: Equal-mass final state: E²−pc²=m²c⁴
每个 μ 子总能量 200 MeV :: Each muon has total energy 200 MeV
能量足够也不能违反重子数 :: Sufficient energy cannot override baryon-number conservation
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();

;
(()=>{const pairs={
'个':'nuclei','末态':'Final state','动态仿真':' · Dynamic simulation','实验摘要':'Experiment report','问题与模型':'Question and model','参数与初始条件':'Parameters and initial conditions','记录时间':'Recorded time','模型输出':'Model output','实验画面':'Experiment view','模拟场景':'Simulation scene','模型假设':'Model assumptions','教材对应':'Textbook reference','数值模型探究':'Numerical-model exploration','尚未填写。请结合实际运行结果记录观察与解释。':'No notes yet. Record observations and explanations based on the actual model run.','数据来自模型计算，图中示意对象的比例与物理坐标以模型说明为准。本摘要不是实物实验记录。':'Data are model calculations. Displayed object scales and physical coordinates follow the model notes. This report is not a record of a physical experiment.','软件由 AI 辅助开发；当前摘要由参数与计算结果生成，笔记由使用者填写。':'Software developed with AI assistance. This report is generated from parameters and calculated results; notes are provided by the user.',
'模型':'Model','数据类型':'Data type','数据说明':'Data notes','外部导入数据':'Imported data','数值模型输出':'Numerical model output','曲线':'Curve','无量纲':'Dimensionless','已导出数据':'Data exported','已导出可重新导入的两列数据':'Two-column data exported for reimport','已导出可打印实验摘要':'Printable report exported','导出当前实验':'Export current experiment','保存数据、图表或完整项目，便于进一步分析和课堂展示。':'Save data, charts or the complete project for further analysis and presentation.','项目 JSON':'Project JSON','曲线数据 CSV':'Curve data CSV','展品宣传图 PNG':'Exhibit image PNG','场景图片 PNG':'Scene image PNG','实验摘要 HTML':'Experiment report HTML','保存实验项目':'Save experiment project','保存模型、范例、当前参数、时间和探究笔记。浏览器本地保存用于快速打开；下载项目文件便于备份与分享。':'Save the model, preset, current parameters, time and notes. Browser storage supports quick reopening; download a project file for backup and sharing.','下载项目文件':'Download project file','保存到我的项目':'Save to my projects','项目已保存，可从“我的项目”打开':'Project saved. Open it from My projects.','浏览器未允许本地保存，请下载项目文件':'Browser storage is unavailable; download a project file.','项目文件已下载':'Project file downloaded','模型载入后即可导出':'Export is available after the model loads','图像生成失败，请重试':'Image generation failed; please retry','请先打开曲线或参数扫描页':'Open the curves or parameter-scan tab first',
'三维器件图库':'3D apparatus gallery','实验范例对照':'Guided-preset gallery','东南大学 · 大学物理':'Southeast University · University Physics','器件图库':'Apparatus gallery','实验目录':'Experiment catalogue','从整体、细节和现象三个视角查看装置，点击图片可放大。':'Explore overview, detail and phenomenon views. Select an image to enlarge it.','比较同一实验的三种初始条件，再打开对应范例观察结果。':'Compare three initial configurations for each experiment, then open a preset to explore the results.','搜索实验或范例':'Search experiments or presets','筛选章节':'Filter by chapter','全部章节':'All chapters','跳至实验':'Jump to experiment','跳至实验…':'Jump to experiment…','操作与观察':'Steps and observations','打开此范例 ↗':'Open this preset ↗','打开实验 ↗':'Open experiment ↗','器件视角':'Apparatus view','整体':'Overview','细节':'Detail','现象':'Phenomenon','没有找到符合条件的实验。':'No experiments match the filters.','清除筛选':'Clear filters','整体视角':'Overview','的预设画面':' preset view','放大':'Enlarge ','打开':'Open ',
};Object.assign(window.PhysicsEnglish,pairs);})();

;
(()=>{const rows=`
转动线圈，观察磁通量与感应电动势的相位关系。 :: Rotate the coil to compare the phases of magnetic flux and induced EMF.
沿探测器中的粒子轨迹，检验碰撞前后的守恒关系。 :: Trace particles through the detector and test conservation laws.
调节空气隙，观察明暗环的位置与间距。 :: Vary the air gap to observe the positions and spacing of the fringes.
追踪一个振动周期内动能与势能的转化。 :: Track the exchange of kinetic and potential energy over one cycle.
从力学到近代物理，探索器件、现象与定律。 :: Explore instruments and physical laws, from mechanics to modern physics.
光学　／　三棱镜色散示意 :: Optics / Prism dispersion · illustration
轨道对照 :: Compare orbits
精确数值 ::  — exact value
质子位置 :: Proton positions
质子与中子紧密堆积 :: Proton and neutron composition
分离核子质量参照 :: Separated-nucleon mass reference
质量亏损对应结合能 :: Mass defect and binding energy
该配比不形成模型束缚态 :: No bound state for this composition in the model
清除基准 :: Clear reference
已记录基准方案；现在可以修改参数进行对比 :: Reference captured; change parameters to compare
基准记录于 :: Reference captured at
；当前曲线按相同时间计算。虚线为基准，实线为当前方案。 :: ; current curves use the same time. Dashed: reference; solid: current configuration.
从此浏览器移除“ :: Remove “
”？已下载的项目文件不受影响。 :: ” from this browser? Downloaded project files are unaffected.
绕组示意 :: Schematic winding: 
；计算N= :: ; calculation N=
第一次使用 Physics Studio :: First steps in Physics Studio
01 / 从范例开始 :: 01 / Start with a preset
选择一个模型，右侧有“快速体验、对比实验、自由探究”三组预设。场景和曲线已为你配置好。 :: Choose a model and one of its three guided presets. The apparatus and curves are configured for you.
02 / 改变一个条件 :: 02 / Change one condition
使用滑块或输入具体数值。参数修改后从初始条件重新计算。 :: Use a slider or enter an exact value. Parameter changes recalculate from the initial conditions.
03 / 留下基准，再比较 :: 03 / Capture a reference, then compare
点击“记录对比”，改变参数，查看曲线和数值的差别。 :: Select “Capture comparison”, change a parameter, and compare the curves and readouts.
04 / 扫描与保存 :: 04 / Scan and save
批量扫描参数，尝试拟合；保存项目、数据、图片或实验摘要。 :: Scan a parameter, try a fit, and save the project, data, image or report.
快捷键： :: Shortcuts: 
搜索， ::  search, 
空格 :: Space
运行/暂停， ::  play/pause, 
退出演示。输入文字时快捷键不会触发。 ::  exit presentation. Shortcuts are disabled while typing.
开始探索 :: Start exploring
查找实验与范例 :: Find experiments and presets
输入实验、范例或物理概念 :: Enter an experiment, preset or physics concept
查找模型 :: Find model
没有匹配的实验，请缩短关键词。 :: No matches. Try a shorter search term.
输出量 :: Output
基准 :: Reference
当前 :: Current
变化 :: Change
已改变： :: Changed: 
两组参数相同，曲线应重合。 :: Both configurations are identical; their curves should coincide.
已记录当前方案，修改条件后可在“方案对比”中查看 :: Reference captured. Change conditions and open Compare configurations.
所选输出量在此范围内无法计算 :: The selected output cannot be calculated throughout this range
扫描失败， :: Scan failed: 
分析组件未加载 :: Analysis component not loaded
导入测量数据 :: Import measured data
导入两列数据：第一列为 x，第二列为 y。第一行可以填写带单位的列名；其余行必须为有限数值。支持逗号、制表符或分号分隔，文件上限 1 MB。 :: Import two columns: x first, y second. An optional header may include units; remaining entries must be finite numbers. Comma, tab and semicolon delimiters are supported; file limit 1 MB.
例如： :: Example:
质量 m (kg),周期 T (s) :: Mass m (kg),Period T (s)
导入数据会替换当前扫描结果，可直接选择拟合方式。修改模型参数会清除此分析，原始文件不受影响。 :: Import replaces the current scan and can be fitted directly. Changing model parameters clears this analysis; the original file is unaffected.
选择数据文件 :: Choose data file
幂律与指数拟合在对数域优化；R²、RMSE按原始输出量计算。拟合关系仅对当前数据范围有意义。 :: Power and exponential fits optimise in the log domain. R² and RMSE use the original output scale. The fitted relation applies only to the current data range.
查看残差（原始 y 单位） :: Residuals (original y units)
观测 − 拟合 :: Observed − fitted
导入数据 :: Imported data
删除项目 :: Delete project
已删除本地记录 :: Local record deleted
无法修改本地存储 :: Unable to modify browser storage
项目文件应小于2 MB :: Project files must be smaller than 2 MB
项目格式不匹配 :: Unsupported project format
项目引用了未知模型 :: Project references an unknown model
项目已载入，可继续运行 :: Project loaded; resume the experiment
无法导入： :: Import unavailable: 
CSV文件应小于1 MB :: CSV files must be smaller than 1 MB
导入失败： :: Import failed: 
未知拟合类型，请选择线性、幂律或指数拟合。 :: Unknown fit type. Choose linear, power or exponential.
拟合至少需要两个有效数据点。 :: Fitting requires at least two valid points.
数据点必须包含有限数值 x、y。 :: Every point must contain finite numeric x and y values.
幂律拟合要求所有 x、y 严格大于零。 :: Power fitting requires all x and y values to be strictly positive.
指数拟合要求所有 y 严格大于零。 :: Exponential fitting requires all y values to be strictly positive.
横坐标没有可辨识的变化，无法确定拟合参数。 :: The x values have no identifiable variation; fit parameters cannot be determined.
参数超出数值表示范围，请调整数据尺度。 :: Parameters exceed the numerical range. Rescale the data.
预测横坐标必须是有限数值。 :: Prediction x must be a finite number.
幂律预测横坐标必须严格大于零。 :: Power-model prediction x must be strictly positive.
预测值超出数值表示范围，请缩小横坐标范围。 :: Prediction exceeds the numerical range. Reduce the x range.
残差超出数值表示范围，请调整数据尺度。 :: Residuals exceed the numerical range. Rescale the data.
CSV 内容必须是文本。 :: CSV content must be text.
第 1 行为空：请提供两列及至少两行数值数据。 :: Line 1 is empty: provide two columns and at least two numeric rows.
第 1 行为空：请提供两列数值数据。 :: Line 1 is empty: provide two numeric columns.
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
window.PhysicsEnglish["间接加热阴极，独立聚焦与加速电极。H1/H2 为加热端，K 为阴极，G 为聚焦电极，A 为阳极。入射速度直接给定，未求解枪内电场；可见束迹采用稀薄气体辉光的示踪表达。"]="An indirectly heated cathode with separate focusing and accelerating electrodes. H1/H2 heat the cathode; K is the cathode, G the focusing electrode, and A the anode. Incident speed is prescribed; the gun’s internal electric field is not solved. The visible trace represents the glow of a low-pressure gas.";
window.PhysicsEnglish['请在模型更新完成后导出图像。']='Export is available after the model finishes updating.';
Object.assign(window.PhysicsEnglish,{"范例引导":"Preset guide","上一步":"Previous","完成引导":"Finish guide","退出引导":"Exit guide","已退出引导":"Guide exited","已退出范例引导":"Preset guide exited","全部观测量":"All observations","观测量":"Observation","曲线采样":"Curve samples","取样时刻":"Sample time","刷新取样":"Refresh sample","本页固定取样，刷新可读取新时刻；导出的观测量与曲线均对应本次取样。":"This page holds a fixed sample. Refresh to read a new time; exported observations and curves match this sample.","母核活度":"Parent activity","子核活度":"Daughter activity"});
// Keep a word separator where a responsive line break is hidden.
window.PhysicsEnglish['观察器件结构，调节实验条件，']='Examine the apparatus and adjust the conditions. ';
Object.assign(window.PhysicsEnglish,{
'二维图说明':'2D figure notes','拍现象 · 两个频率的叠加':'Beats · Superposition of two frequencies','窗口随真实时间平移；纵向按单振幅 A 归一化':'The window follows elapsed time; displacement is normalised by the single-wave amplitude A','热流方向':'Heat flow','薄膜反射 · 光程与相位':'Thin-film reflection · Optical path and phase','亮度相对显示；器件厚度示意':'Relative brightness; apparatus thickness is illustrative','会聚透镜':'Converging lens','发散透镜':'Diverging lens','实像':'Real image','虚像':'Virtual image','波节':'Node','波腹':'Antinode','阈值与所列守恒量通过':'Threshold and listed conservation checks passed','拍周期':'Beat period','中心反射率':'Central reflectance'
});
Object.assign(window.PhysicsEnglish,{'均匀带电球壳':'Uniformly charged spherical shell','低于截止频率 · 无光电子':'Below threshold frequency · No photoelectrons'});
Object.assign(window.PhysicsEnglish,{'自由膨胀 · 状态与熵变':'Free expansion · State and entropy','初始隔板位置':'Initial partition','恒定电荷边界':'Fixed-charge boundary','断源闭合':'Source isolated','电源已断开':'Source disconnected','电源断开 · 储能释放':'Source disconnected · Stored energy released','像超出当前视野':'Image outside the current view','不变':'unchanged','ΔS整体':'ΔS_total'});
window.PhysicsEnglish['闭合放电回路']='Closed discharge loop';
window.PhysicsEnglish['碰撞动能损失：']='Kinetic energy lost in collision: ';
Object.assign(window.PhysicsEnglish,{'已到达坡底':'End of the ramp reached','碰撞后 / SEPARATION':'After impact / SEPARATION','已停止':'Stopped','演示位移为 0—7.2 m；末帧读数仍对应匀速条件':'Display travel: 0–7.2 m. Final-frame readings retain the prescribed constant-speed conditions.'});
Object.assign(window.PhysicsEnglish,{'拖动旋转 · 点编号看标注':'Drag to rotate · Select a number for its label','速度 v':'Velocity v','感应电流 I':'Induced current I','磁阻力 F':'Magnetic drag F'});
window.PhysicsEnglish['项目已载入，时间已定位到演示区间末帧']='Project loaded; the saved time was moved to the end of the display interval.';
Object.assign(window.PhysicsEnglish,{
'三维显示暂时中断，正在恢复。你可以继续二维分析。':'3D display was interrupted and is recovering. You can continue with 2D analysis.',
'器件资源未能完整载入，可以重试或继续二维分析。':'The apparatus could not finish loading. Retry or continue with 2D analysis.',
'此设备暂不能打开交互三维，已为你显示可操作的二维分析。':'Interactive 3D is currently unavailable on this device. You can use the working 2D analysis.',
'重新尝试三维':'Retry 3D','查看器件图库':'Apparatus gallery','继续二维分析':'Continue in 2D','器件结构预览':'Apparatus preview',
'正在载入交互三维，实验参数已准备好':'Loading interactive 3D. Experiment parameters are ready.','先看二维分析':'Open 2D analysis',
'三维图形尚未就绪，请稍候或使用二维分析':'3D is not ready yet. Please wait or use 2D analysis.','正在恢复三维显示':'Recovering the 3D display','实验条件与当前时刻已保留':'Experiment conditions and current time are retained','重试三维':'Retry 3D'
});
})();

;
(()=>{const pairs={
'跳到主要内容':'Skip to main content','探索工作台':'Explore the laboratory','实验模块 / COLLECTION':'Experiment collection','力学 · 电磁学':'Mechanics · Electromagnetism','波 · 热 · 近代物理':'Waves · Thermodynamics · Modern physics','大学物理 · 交互仿真':'University physics · Interactive simulation','关闭导航':'Close navigation','物理仿真实验平台首页':'Physics laboratory home','主导航':'Main navigation','展开或收起导航':'Toggle navigation','东南大学物理仿真实验平台':'Southeast University Physics Laboratory','东南大学校标':'Southeast University emblem','展厅导航':'Exhibition navigation','交流发电机':'AC generator','分层粒子探测器':'Layered particle detector','弹簧振子':'Spring oscillator','转速加倍时，输出电压的峰值和周期各怎样变化？':'How do peak voltage and period change when rotation frequency doubles?','相位观察':'Observe phase','转速加倍':'Double the frequency','匝数放大':'Increase the turns','电子束磁偏转装置，软件三维模型实际画面':'Electron-beam deflection apparatus, rendered by the software','选择特写实验':'Choose a featured experiment','打开交流发电机':'Open the AC generator','交流发电机的三维器件近景':'3D close-up of the AC generator',
'拖动旋转 · 滚轮缩放':'Drag to rotate · Scroll to zoom','充放电电流反向；分段指示对应 Vc / 初始电压':'Current reverses on discharge; the indicator shows Vc / initial voltage','电源接入 · 电容充电':'Source connected · Capacitor charging','电源隔离 · 电容放电':'Source isolated · Capacitor discharging','储能电容':'Storage capacitor','绕线电阻':'Wire-wound resistor','充放电切换':'Charge/discharge switch','一个时间常数':'One time constant','指数放电':'Exponential discharge','缓慢积累':'Slow charging','理想电源、线性电阻和理想电容':'Ideal source, linear resistor and ideal capacitor','充电初始电压为零；放电初始电压为给定 V₀':'Charging starts from zero voltage; discharging starts from the specified V₀','播放并在 t = 1 s 读取电容电压。':'Play and read the capacitor voltage at t = 1 s.','与 12 V 的 63.2% 比较。':'Compare it with 63.2% of 12 V.','观察 5 s 后接近满电。':'Observe that the capacitor is almost fully charged after 5 s.','一个 τ 后，充电完成约 63.2%。':'After one time constant, the voltage reaches about 63.2% of its final value.',
'τ = RC；充电 Vᶜ = V₀(1 − e⁻ᵗ/τ)；放电 Vᶜ = V₀e⁻ᵗ/τ':'τ = RC; charging: Vᶜ = V₀(1 − e⁻ᵗ/τ); discharging: Vᶜ = V₀e⁻ᵗ/τ',
'R = 10 kΩ、C = 100 μF 给出 τ = 1 s。':'R = 10 kΩ and C = 100 μF give τ = 1 s.','关闭电源，电容通过电阻释放能量。':'Isolate the source and release capacitor energy through the resistor.','观察电流箭头反向。':'Observe the reversal of the current arrow.','在一个 τ 时比较剩余电压。':'Compare the remaining voltage after one time constant.','增大电阻到 20 kΩ。':'Increase the resistance to 20 kΩ.','放电电压在每个 τ 后乘以 e⁻¹。':'The discharge voltage is multiplied by e⁻¹ after each time constant.','较大电阻与电容产生更长时间尺度。':'Larger resistance and capacitance produce a longer time scale.','读取时间常数与五倍时间常数。':'Read the time constant and five times that value.','把电容减半，比较充电快慢。':'Halve the capacitance and compare the charging rate.','保持 RC 不变，调换电阻与电容的比例。':'Keep RC fixed while changing the resistance-to-capacitance ratio.','过程的归一化形状只取决于 t/RC。':'The normalised transient depends only on t/RC.',
};Object.assign(window.PhysicsEnglish,pairs);window.PhysicsEnglishTerms=Object.entries(window.PhysicsEnglish).filter(([k])=>k.length>=2&&k.length<=70).sort((a,b)=>b[0].length-a[0].length);})();

;
/* Local bilingual presentation. Canonical model data and user text stay intact. */
(()=>{'use strict';
 const key='physics-studio.locale',dict=window.PhysicsEnglish||{},han=/[\u3400-\u9fff]/,originalText=new WeakMap(),originalAttrs=new WeakMap(),misses=new Set(),memo=new Map();
 const originalTitle=document.title;
 let locale='zh';try{locale=localStorage.getItem(key)==='en'?'en':'zh'}catch{}
 function t(value){const text=String(value??'');if(locale!=='en'||!han.test(text))return text;
  const trimmed=text.trim();if(dict[trimmed])return text.replace(trimmed,dict[trimmed]);
  const imported=trimmed.match(/^外部导入：(.*)，(\d+) 个点；单位和测量来源由文件提供者确定。$/);
  if(imported)return text.replace(trimmed,`Imported: ${imported[1]}; ${imported[2]} points. Units and measurement provenance are supplied by the file author.`);
  if(memo.has(trimmed))return text.replace(trimmed,memo.get(trimmed));
  let out=trimmed
   .replace(/扫描时刻 t = ([^，]+)，共 (\d+) 个取样点。/g,'Scan time t = $1; $2 sample points.')
   .replace(/已完成\s*(\d+)\s*组参数计算/g,'Completed $1 parameter calculations').replace(/已导入\s*(\d+)\s*个数据点/g,'Imported $1 data points')
   .replace(/《物理学》第七版([上下])册，第(\d+)章 (.*?)。东南大学等七所工科院校编，高等教育出版社。/g,(_,v,n,ch)=>`Physics, 7th edition, volume ${v==='上'?'I':'II'}, chapter ${n}: ${t(ch)}. Compiled by Southeast University and six other engineering institutions; Higher Education Press.`)
   .replace(/第 (\d+) 行的引号结束后出现多余字符。/g,'Line $1: unexpected characters after a closing quote.')
   .replace(/第 (\d+) 行的引号必须包围完整字段。/g,'Line $1: quotes must enclose the entire field.')
   .replace(/第 (\d+) 行开始的引号字段没有结束。/g,'Unclosed quoted field beginning on line $1.')
   .replace(/第 (\d+) 行必须恰好有两列，实际有 (\d+) 列。/g,'Line $1 requires exactly two columns; found $2.')
   .replace(/第 (\d+) 行第 (\d+) 列不是有限十进制数值（空值）。/g,'Line $1, column $2: expected a finite decimal number; value is empty.')
   .replace(/第 (\d+) 行第 (\d+) 列不是有限十进制数值。/g,'Line $1, column $2: expected a finite decimal number.')
   .replace(/第 (\d+) 行起至少需要两行有效数值数据，当前只有 (\d+) 行。/g,'At least two valid numeric rows are required from line $1; found $2.')
   .replace(/^(.*)动态仿真$/,(_,name)=>t(name)+' · Dynamic simulation')
   .replace(/绕组显示8匝为结构示意；计算采用N=\s*(\d+)/g,'Eight turns illustrate structure; calculation uses N=$1')
   .replace(/教材对应：《物理学》第七版([上下])册，第\s*(\d+)\s*章。场景与数据均为模型计算或示意，具体范围见上方说明。/g,(_,v,n)=>`Textbook: Physics, 7th edition, volume ${v==='上'?'I':'II'}, chapter ${n}. Scenes and data are model calculations or illustrations; see the scope above.`)
   .replace(/(?:计算|实际)\s*([\deE+\-.]+)；基准\s*([\deE+\-.]+)/g,'Calculated $1; reference $2')
   .replace(/^([\deE+\-.]+)\s*个$/,'$1 nuclei')
   .replace(/球面波前 · 每\s*(\d+)\s*个声学周期抽样/g,'Spherical wavefronts · Sampled every $1 acoustic cycles')
   .replace(/第\s*(\d+)\s*阶/g,'Mode $1').replace(/(\d+)\s*缝光栅/g,'$1-slit grating').replace(/(\d+)\s*匝/g,'$1 turns')
   .replace(/当前期望核数\s*([\deE+\-.]+)；图示代表点为\s*(\d+)/g,'Expected nuclei: $1; representative markers: $2').replace(/代表点\s*(\d+)\s*\/\s*(\d+)/g,'Markers $1 / $2').replace(/第\s*(\d+)\s*章/g,'Chapter $1').replace(/(\d+)\s*个上手范例/g,'$1 guided presets').replace(/(\d+)\s*个交互模型/g,'$1 interactive models').replace(/(\d+)\s*个范例/g,'$1 presets').replace(/(\d+)\s*项实验/g,'$1 experiments').replace(/^近看\s*·\s*/,'Close-up · ').replace(/^模型机理\s*·\s*/,'Mechanism · ');
  const pieces=window.PhysicsEnglishTerms||[];for(const [a,b]of pieces)if(out.includes(a))out=out.split(a).join(b);
  out=out.replace(/当前期望核数\s*([\deE+\-.]+)；图示代表点为\s*(\d+)/g,'Expected nuclei: $1; representative markers: $2').replace(/代表点\s*(\d+)\s*\/\s*(\d+)/g,'Markers $1 / $2').replace(/绕组示意\s*(\d+)\s*匝；计算N=\s*(\d+)/g,'$1 schematic turns; calculation N=$2').replace(/已扫描\s*(\d+)\s*组/g,'Scanned $1 settings');
  if(han.test(out)){if(misses.size<5000)misses.add(trimmed);return text;}if(memo.size>4096)memo.delete(memo.keys().next().value);memo.set(trimmed,out);return text.replace(trimmed,out);
 }
 function excluded(node){const e=node.nodeType===1?node:node.parentElement;return !e||!!e.closest('script,style,textarea,input,[contenteditable=true],[data-user-content],[data-language-ignore],.project-card h3,.university-wordmark strong');}
 function translateText(node){if(excluded(node))return;const now=node.nodeValue,old=originalText.get(node);let source=node.parentElement?.dataset.i18nKey||(old?.translated===now?old.source:now);if(!han.test(source)&&!old)return;const translated=t(source);if(now!==translated)node.nodeValue=translated;originalText.set(node,{source,translated});}
 function translateAttrs(e){if(e.closest('script,style,[data-user-content],[data-language-ignore]'))return;let values=originalAttrs.get(e);if(!values){values={};originalAttrs.set(e,values)}for(const attr of ['title','aria-label','placeholder','alt']){const now=e.getAttribute(attr);if(now===null)continue;const old=values[attr],explicit=attr==='title'?e.dataset.i18nTitle:attr==='aria-label'?e.dataset.i18nAria:null,source=explicit||(old?.translated===now?old.source:now),translated=t(source);if(now!==translated)e.setAttribute(attr,translated);values[attr]={source,translated};}}
 function translateTree(root=document.body){if(!root)return;if(root.nodeType===3){translateText(root);return;}if(root.nodeType!==1&&root.nodeType!==9)return;
  if(root.nodeType===1)translateAttrs(root);const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while(node=walk.nextNode())translateText(node);
  for(const e of root.querySelectorAll?.('[title],[aria-label],[placeholder],[alt]')||[])translateAttrs(e);
 }
 function makeButton(id){const b=document.createElement('button');b.type='button';b.id=id;b.className='language-toggle';b.dataset.languageIgnore='';b.innerHTML='<span data-language="zh" lang="zh-CN">中文</span><span data-language="en" lang="en">English</span>';b.onclick=()=>setLocale(locale==='zh'?'en':'zh');return b;}
 function mountButtons(){const top=document.querySelector('.top-actions,.mast');if(top&&!document.querySelector('#language-toggle'))top.append(makeButton('language-toggle'));const head=document.querySelector('.studio-head-actions');if(head&&!head.querySelector('.language-toggle'))head.prepend(makeButton('language-model-toggle'));for(const b of document.querySelectorAll('.language-toggle')){b.dataset.locale=locale;const label=locale==='zh'?'切换为英文':'Switch to Chinese',pressed=String(locale==='en');if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);}}
 function apply(){document.documentElement.lang=locale==='en'?'en':'zh-CN';document.documentElement.dataset.locale=locale;mountButtons();translateTree();document.title=t(originalTitle);}
 function setLocale(next){if(!['zh','en'].includes(next)||next===locale)return;locale=next;try{localStorage.setItem(key,locale)}catch{}misses.clear();apply();if(window.PhysicsStudio?.state?.page==='model'){window.PhysicsStudio.refreshResult(true);window.PhysicsStudio.refreshLanguage?.();window.PhysicsSculpture?.refreshLanguage?.();}document.dispatchEvent(new CustomEvent('physics-studio:language',{detail:{locale}}));}
 function exportHTML(html){if(locale!=='en')return html;const doc=new DOMParser().parseFromString(html,'text/html');translateTree(doc.documentElement);doc.documentElement.lang='en';return '<!doctype html>'+doc.documentElement.outerHTML;}
 window.PhysicsLocale={t,setLocale,get locale(){return locale},translateTree,exportHTML,get untranslated(){return [...misses]},searchText:id=>{const e=window.PhysicsEnglishModels?.[id],m=window.PHYSICS_MODELS?.find(m=>m.id===id);return[e?Object.values(e).join(' '):'',...(m?.params||[]).map(p=>dict[p.label]||'')].join(' ')}};
 const fill=CanvasRenderingContext2D.prototype.fillText,stroke=CanvasRenderingContext2D.prototype.strokeText,measure=CanvasRenderingContext2D.prototype.measureText;
 const canvasText=(ctx,s)=>ctx.physicsLiteralLabels?.has(String(s))?s:t(s);
 CanvasRenderingContext2D.prototype.fillText=function(s,...a){return fill.call(this,canvasText(this,s),...a)};CanvasRenderingContext2D.prototype.strokeText=function(s,...a){return stroke.call(this,canvasText(this,s),...a)};CanvasRenderingContext2D.prototype.measureText=function(s){return measure.call(this,canvasText(this,s))};
 let queued=false;const pending=new Set();const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')pending.add(r.target);else if(r.type==='attributes')pending.add(r.target);else for(const n of r.addedNodes)pending.add(n)}if(!queued){queued=true;queueMicrotask(()=>{queued=false;mountButtons();const nodes=[...pending];pending.clear();for(const n of nodes)if(n.isConnected)translateTree(n);});}});
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder','alt']});apply();
})();

;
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

;
/* Curated teaching targets: s scene, v 2D scene, p parameters, m primary
 * measurements, d complete observations, c live curves, a parameter scan.
 * These choices reveal a view only; they never alter experimental conditions. */
window.PhysicsGuideRoutes={
 'projectile':['ssp','mpp','ssp'],
 'circular-motion':['sss','mpm','mpm'],
 'river-crossing':['smp','smp','mpp'],
 'incline-friction':['spp','smp','mpp'],
 'atwood-machine':['smp','smp','mpm'],
 'collision-lab':['smp','smp','smp'],
 'work-braking':['vmm','mpm','mpp'],
 'rolling-race':['smp','mpp','smp'],
 'venturi-flow':['ssp','mps','mpm'],
 'electric-dipole':['smp','spp','smp'],
 'gauss-sphere':['spc','spp','mpp'],
 'dielectric-capacitor':['mpp','smp','mpp'],
 'rc-circuit':['sms','smp','mpp'],
 'parallel-wires':['ssp','smp','sps'],
 'magnetic-orbit':['smp','msp','mpm'],
 'motional-emf':['smp','mpm','mpm'],
 'rl-circuit':['smp','scp','mpm'],
 'rotating-coil':['ssc','mpm','mpp'],
 'harmonic-motion':['spm','mpm','ssp'],
 'oscillator-energy':['svv','mpm','mpv'],
 'beat-lissajous':['cmp','spp','spp'],
 'damped-oscillator':['smp','ssp','scp'],
 'forced-resonance':['smp','mpc','cpm'],
 'travelling-wave':['ssm','mps','sps'],
 'standing-wave':['ssp','mpm','ssp'],
 'wave-interference':['ssp','sps','sps'],
 'acoustic-doppler':['mpm','mpm','mpp'],
 'slit-diffraction':['sps','sps','cpc'],
 'thin-film':['mpm','sps','sps'],
 'polarization':['mpp','mpp','mpm'],
 'thin-lens':['sps','spp','sps'],
 'ideal-gas':['mpm','mpm','mpm'],
 'maxwell-speeds':['mcm','cmp','mpm'],
 'thermodynamic-paths':['mmp','cmp','mmp'],
 'carnot-cycle':['cmm','mpm','mpp'],
 'entropy-processes':['mmm','dmp','pmp'],
 'lorentz-spacetime':['mpm','mpp','spm'],
 'relativistic-energy':['mpd','mpm','mpm'],
 'blackbody-spectrum':['mpc','mpm','mpc'],
 'photoelectric-effect':['mmm','mpp','dpd'],
 'compton-scattering':['mds','mpp','mpm'],
 'hydrogen-spectrum':['mpc','mpc','pmp'],
 'matter-wave-uncertainty':['msm','dpd','mpd'],
 'infinite-well':['smp','spm','mpm'],
 'quantum-tunneling':['mpm','mpm','acp'],
 'radioactive-decay':['smm','cmp','sdp'],
 'nuclear-binding':['mvm','mvp','dpd'],
 'particle-conservation':['mmp','mmd','mdd']
};

;
/* Physics Studio — interface and project orchestration. Physics is in models/. */
(() => {
 'use strict';
 const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icons={home:'M3 10 12 3l9 7M5 9v11h5v-6h4v6h5V9',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',folder:'M3 6h7l2 3h9v11H3z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',upload:'M12 16V3m-4 4 4-4 4 4M4 14v6h16v-6',download:'M12 3v13m-4-4 4 4 4-4M4 16v5h16v-5',arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',play:'m8 4 12 8-12 8z',pause:'M8 5v14M16 5v14',reset:'M4 10a8 8 0 1 1 1 8M4 4v6h6',step:'m5 5 10 7-10 7zM19 5v14',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',save:'M4 3h14l3 3v15H3V3zM7 3v6h10V3M7 21v-8h10v8',compare:'M8 3v18M16 3v18M3 7h10M11 17h10',info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',menu:'M4 6h16M4 12h16M4 18h16',close:'m5 5 14 14M5 19 19 5',check:'m4 12 5 5L20 6',plus:'M12 4v16M4 12h16',chart:'M4 3v17h17M7 15l4-5 4 2 5-7',book:'M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-1-7-2-10 1zm0 0v16',spark:'m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',image:'M3 3h18v18H3zM3 16l6-7 5 6 3-4 4 5M16 7h.01',clock:'M12 7v5l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'};
 const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[n]||icons.spark}"/></svg>`;
 const chapters=['','质点运动学','牛顿运动定律','动量与能量守恒','刚体转动与流体','静电场','导体与电介质','恒定磁场','电磁感应与电磁场','振动','波动','光学','气体动理论','热力学基础','相对论','量子物理','原子核与粒子物理'];
 const models=window.PHYSICS_MODELS.sort((a,b)=>a.chapter-b.chapter);
 const palette=['#91e4ce','#89b7e2','#e7c18e','#d99bb8','#a2a0e0'];
 const state={page:'home',filter:'all',query:'',model:null,params:{},preset:0,time:0,running:true,speed:1,tab:'curves',comparison:null,scan:null,fit:null,result:null,note:'',name:'',lastFrame:0,lastCompute:0,presentation:false,presentationScroll:0};
 let chartData=null,toastTimer=0,renderId=0;
 let catalogReturn=null;
 let catalogLayout='cards';
 const fmt=(v,d=4)=>{if(typeof v!=='number')return String(v??'—');if(!Number.isFinite(v))return '超出范围';if(v===0)return '0';const a=Math.abs(v);return (a>=1e5||a<1e-3)?v.toExponential(Math.max(0,d-1)):Number(v.toPrecision(d)).toString()};
 const defaults=m=>Object.fromEntries(m.params.map(p=>[p.key,p.value]));
 function sanitize(m,values){const p=defaults(m);for(const def of m.params){const v=values?.[def.key];if(def.options){if(def.options.some(o=>String(o.value)===String(v)))p[def.key]=def.options.find(o=>String(o.value)===String(v)).value;}else if(v!==null&&v!==''&&Number.isFinite(Number(v))){let n=Number(v);if(Number.isInteger(def.step)&&def.step>=1)n=def.min+Math.round((n-def.min)/def.step)*def.step;p[def.key]=Math.min(def.max,Math.max(def.min,n));}}return p;}
 function notify(message){$('#toast').textContent=message;$('#toast').classList.add('toast');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('toast'),3200);}
 function download(name,content,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function canvasSize(canvas){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(r.width<1||r.height<1)return null;const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);return{ctx,w:r.width,h:r.height};}
 function drawModel(canvas,m,p,t){if(!canvas||!m)return;const c=canvasSize(canvas);if(!c)return;const {ctx,w,h}=c;ctx.clearRect(0,0,w,h);ctx.fillStyle='#10171b';ctx.fillRect(0,0,w,h);ctx.save();try{const notes=m.draw(ctx,w,h,p,t);window.PhysicsSceneAnnotations?.update(canvas,notes);}catch(e){ctx.restore();ctx.fillStyle='#ddb6a0';ctx.font='12px Segoe UI';ctx.fillText('场景绘制异常，请调整参数或重置',18,35);console.error(m.id,e);return;}ctx.restore();}
 function hydrateIcons(root=document){$$('[data-icon]',root).forEach(e=>e.innerHTML=ico(e.dataset.icon));}
 function updateNavigation(){ $$('.nav-button').forEach(e=>e.classList.toggle('active',e.dataset.page===state.page));$$('[data-chapter]').forEach(e=>e.classList.toggle('active',state.page==='library'&&Number(state.filter)===Number(e.dataset.chapter)));$('#crumb').textContent=state.page==='home'?'探索':state.page==='library'?'模型库':state.page==='projects'?'项目':state.model?.title||'实验';$('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');$('#sidebar').inert=getComputedStyle($('#sidebar')).transform!=='none'&&!$('#sidebar').classList.contains('open'); }
 function go(page,filter='all'){if(page==='home'||page==='projects')catalogReturn=null;state.page=page;state.filter=filter;state.presentation=false;document.body.classList.remove('presentation');location.hash=page==='library'&&filter!=='all'?`library/${filter}`:page;render();}
 function openModel(id,preset=0,project=null,writeHash=true){const m=models.find(x=>x.id===id);if(!m){notify('未找到这个模型');return;}if(state.page==='library')catalogReturn={filter:state.filter,query:state.query,scroll:window.scrollY,id};
 state.model=m;state.preset=Math.min(Math.max(preset,0),m.presets.length-1);state.params=sanitize(m,project?.params||m.presets[state.preset].values);const savedTime=Number.isFinite(project?.time)&&project.time>=0?project.time:0;mechanismEndTime=window.PhysicsMechanisms?.horizon(m,state.params)??Infinity;state.time=Math.min(savedTime,mechanismEndTime);state.running=!window.PhysicsCompatibility?.reducedMotion&&state.time<mechanismEndTime;const timeClamped=Number.isFinite(project?.time)&&project.time>state.time;state.speed=1;state.tab='curves';state.comparison=null;state.scan=null;state.fit=null;state.name=project?.name||m.title;state.note=project?.note||'';state.page='model';state.lastCompute=0;const target=state.preset ? `model/${id}/preset/${state.preset}` : `model/${id}`;
 if(writeHash&&location.hash.slice(1)!==target)location.hash=target;
 render();if(timeClamped)notify('项目已载入，时间已定位到演示区间末帧');}
 function render(){renderId++;
  if(state.page!=='model'){state.presentation=false;document.body.classList.remove('presentation','precision-params-open');}
  document.body.dataset.page=state.page;updateNavigation();if(state.page==='home')renderHome();else if(state.page==='library')renderLibrary();else if(state.page==='projects')renderProjects();else renderStudio();hydrateIcons($('#app'));requestAnimationFrame(drawPreviews);window.scrollTo({top:0,behavior:'instant'});}
 function card(m,index=0){return `<button class="model-card" data-open="${esc(m.id)}"><div class="card-preview">${window.PhysicsPreviews?.[m.id]?`<img class="spatial-preview" src="${window.PhysicsPreviews[m.id]}" alt="" loading="${index<3?'eager':'lazy'}">`:`<canvas data-preview="${esc(m.id)}" aria-hidden="true"></canvas>`}<span class="card-badge">${m.chapter<9?'VOL. I':'VOL. II'} / ${String(m.chapter).padStart(2,'0')}</span><span class="card-play">${ico('play')}</span></div><div class="card-info"><h3>${esc(m.title)}${ico('arrow')}</h3><p>${esc(m.description)}</p><div class="card-meta"><span>${esc(chapters[m.chapter])}</span><b>${m.presets.length} 个上手范例</b></div></div></button>`;}
 function chapterTile(ch){const count=models.filter(m=>m.chapter===ch).length;return `<button class="chapter-tile" data-chapter="${ch}"><strong>${String(ch).padStart(2,'0')}</strong><span><b>${esc(chapters[ch])}</b><small>${count} 个交互模型 · ${count*3} 个范例</small></span>${ico('arrow')}</button>`;}
 function featured(){const ids=['venturi-flow','standing-wave','nuclear-binding'];return ids.map(id=>models.find(m=>m.id===id)).filter(Boolean).concat(models.slice(0,3)).filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i).slice(0,3);}
 function pressLinks(){
  if(document.documentElement.hasAttribute('data-standalone'))return '';
  return `<div class="press-links"><a href="48-model-review.html">器件近景图库 ${ico('arrow')}</a><a href="experiment-examples.html">范例对照 ${ico('arrow')}</a></div>`;
 }
 const featuredStudies=[
  {id:'rotating-coil',name:'交流发电机',material:'assets/precision-previews/rotating-coil.jpg?v=9e824adc9fffff',prompt:'转动线圈，观察磁通量与感应电动势的相位关系。'},
  {id:'particle-conservation',name:'分层粒子探测器',material:'assets/press-detector.webp?v=39ad076eee9749',prompt:'沿探测器中的粒子轨迹，检验碰撞前后的守恒关系。'},
  {id:'thin-film',name:'薄膜与牛顿环',material:'assets/press-rings.webp?v=d7ee10054767a3',prompt:'调节空气隙，观察明暗环的位置与间距。'},
  {id:'oscillator-energy',name:'弹簧振子',material:'assets/press-spring.webp?v=039db1d40f7bc5',prompt:'追踪一个振动周期内动能与势能的转化。'}
 ];
 function showFeatured(index){
  const study=featuredStudies[index],model=models.find(m=>m.id===study.id);
  $('#featured-study').innerHTML=`<button class="specimen-photo" data-open="${study.id}" aria-label="打开${esc(study.name)}"><img src="${study.material}" alt="${esc(study.name)}的三维器件近景"><span>${ico('expand')} 查看三维模型</span></button>
   <div class="specimen-copy"><p class="edition">第 ${model.chapter} 章 · ${esc(chapters[model.chapter])}</p><h3>${esc(study.name)}</h3><p>${esc(study.prompt)}</p><div class="specimen-examples">${model.presets.map((example,k)=>`<a href="#model/${model.id}/preset/${k}"><small>${String(k+1).padStart(2,'0')}</small>${esc(example.name)}${ico('arrow')}</a>`).join('')}</div></div>`;
  $$('[data-feature]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.feature)===index)));
  hydrateIcons($('#featured-study'));
 }
 function mountOrbit(){
  const root=$('#orbit-demo'),m=models.find(x=>x.id==='magnetic-orbit');
  const reference=m.presets[0].values;
  let selection=1,paused=!!window.PhysicsCompatibility?.reducedMotion;
  const lang=(zh,en)=>window.PhysicsLocale?.locale==='en'?en:zh;
  function paint(){
   root.innerHTML=`<div class="orbit-copy"><div class="orbit-kicker">${lang('电子　 /　匀强磁场','ELECTRON　 /　 UNIFORM FIELD')}</div>
    <h2 id="orbit-question">${lang('回旋半径与周期','Orbit radius and period')}</h2>
    <div class="orbit-options" role="group" aria-label="${lang('选择实验条件','Experiment conditions')}">${[lang('初始条件','Reference'),lang('速率加倍','Double speed'),lang('磁场加倍','Double field')].map((label,i)=>`<button data-case="${i}">${label}</button>`).join('')}</div>
    <div aria-live="polite" aria-atomic="true" id="orbit-result"></div>
    <div class="orbit-law"><span>r = mv / (|q|B)</span><span>T = 2πm / (|q|B)</span></div></div>
    <div class="orbit-plate"><div class="orbit-top"><span>${lang('电子轨道　·　磁场垂直向外','Electron orbit · B out of page')}</span><button id="orbit-pause"></button></div>
     <svg viewBox="0 0 460 275" role="img" aria-label="${lang('电子从同一点向右射入，虚线为初始轨道','Electrons enter to the right from the same point. Dashed circle shows the reference orbit.')}">
     <defs><pattern id="mag-dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="3" stroke="#60857c" fill="none"/><circle cx="16" cy="16" r="1" fill="#89afa1"/></pattern></defs>
     <rect width="460" height="275" fill="url(#mag-dots)" opacity=".45"/>
     <path d="M40 250H420" stroke="#9eb6a8" opacity=".4"/><path d="M230 250h50l-6 -4m6 4-6 4" fill="none" stroke="#ebd4a2"/><text x="287" y="254" fill="#ebd4a2" font-style="italic">v</text>
     <g id="orbit-lines"></g></svg>
     <div class="orbit-key"><span>┄　${lang('初始轨道','Reference')}</span><span>${lang('同一比例 · 慢放示意','Same scale · slow motion')}</span></div></div>`;
   root.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{selection=+b.dataset.case;update()});
   $('#orbit-pause').onclick=()=>{paused=!paused;playState()};

   update();hydrateIcons(root);
  }
  function conditions(){return {...reference,speed:reference.speed*(selection===1?2:1),field:reference.field*(selection===2?2:1)}}
  function playState(){
   root.classList.toggle('orbit-paused',paused);
   $('#orbit-pause').textContent=paused?lang('播放','Play'):lang('暂停','Pause');
  }
  function update(){
   const p=conditions(),[r,t]=m.compute(p,0).metrics,[r0,t0]=m.compute(reference,0).metrics;
   root.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.case===selection)));
   const note=[lang('电子垂直射入匀强磁场。每次只改变一个条件，比较轨道半径和周期。','The electron enters perpendicular to a uniform field. Change one variable and compare the time per turn.'),lang('速率加倍，轨道周长也加倍。电子绕行一周所需的时间保持不变。','Twice the speed, twice the distance. One turn takes exactly the same time.'),lang('速率不变，磁场加倍。半径和周期都减半，电子在原来的一圈时间里绕了两圈。','At fixed speed, doubling the field halves both radius and period. Two turns now take the time of one.')][selection];
   $('#orbit-result').innerHTML=`<p class="orbit-settings">v = ${p.speed} × 10⁶ m/s　　 B = ${p.field} mT</p><div class="orbit-readings"><div>${lang('回旋半径','Radius')} <b>${r.value.toFixed(3)} <small>mm</small></b></div><div>${lang('回旋周期','Period')} <b>${t.value.toFixed(3)} <small>ns</small></b></div></div><p class="orbit-note">${note}</p>`;
   const radius=56*r.value/r0.value;
   const ring=(a,color,period,dashed)=>`<g transform="translate(230 ${250-a})"><circle r="${a}" fill="none" stroke="${color}" stroke-width="${dashed?1.5:2}" stroke-dasharray="${dashed?'5 5':'none'}"/><g class="orbit-run" style="animation-duration:${period}s"><circle cy="${a}" r="10" fill="${color}" opacity=".15"/><circle cy="${a}" r="4.5" fill="${color}"/></g></g>`;
   $('#orbit-lines').innerHTML=(selection?ring(56,'#e2c68a',6,true):'')+ring(radius,'#82efd2',6*t.value/t0.value,false);
   root.querySelector('.orbit-key span').style.visibility=selection?'visible':'hidden';
   playState();
  }
  root.refreshLocale=paint;paint();
 }
 document.addEventListener('physics-studio:language',()=>$('#orbit-demo')?.refreshLocale?.());
 function renderHome(){
  const volumes=[['上册','力学与电磁学',0,8],['下册','波动、热学与近代物理',8,16]];
  $('#app').innerHTML=`<div class="press-home publication-home">
   <section class="optical-cover" aria-labelledby="cover-title">
    <div class="optical-art" aria-hidden="true"></div>
    <div class="optical-title"><p class="edition">东南大学 · 物理实验数字展厅</p>
     <h1 id="cover-title">大学物理<br><em>交互实验室</em></h1>
     <p class="optical-intro">从力学到近代物理，探索器件、现象与定律。</p>
     <div class="cover-actions"><button data-page="library">浏览全部实验 ${ico('arrow')}</button><button data-open="magnetic-orbit">进入电子束实验 ${ico('arrow')}</button></div>
    </div>
    <div class="optical-caption">光学　／　三棱镜色散示意</div>
   </section>
   <div class="press-index"><dl><div><dd>48</dd><dt>交互实验</dt></div><div><dd>144</dd><dt>上手范例</dt></div><div><dd>16</dd><dt>教材章节</dt></div></dl>${pressLinks()}</div>

   <section class="press-section feature-section"><div class="press-heading"><h2>实验特写</h2><div class="feature-switch" role="group" aria-label="选择特写实验">${featuredStudies.map((v,i)=>`<button data-feature="${i}" aria-pressed="${i===0}">${esc(v.name)}</button>`).join('')}</div></div><div id="featured-study" class="specimen-panel"></div></section>
   <section class="press-section"><div class="press-heading"><h2>按章节探索</h2></div><div class="volume-grid">${volumes.map(([book,title,start,end])=>`<div class="volume-panel"><div class="volume-heading"><span>${book}</span><h3>${title}</h3></div><div class="volume-chapters">${chapters.slice(1+start,1+end).map((ch,i)=>`<button data-chapter="${start+i+1}"><small>${String(start+i+1).padStart(2,'0')}</small>${esc(ch)}</button>`).join('')}</div></div>`).join('')}</div></section>
  </div>`;
  $$('[data-feature]').forEach(b=>b.onclick=()=>showFeatured(Number(b.dataset.feature)));
  showFeatured(0);

 }
 function renderLibrary(){
  const titles={all:'物理实验展廊', upper:'上册 · 力学与电磁学', lower:'下册 · 波、热与近代物理'};
  const heading=titles[state.filter]||chapters[Number(state.filter)];
  const volumes=[['all','全部'],['upper','上册'],['lower','下册']];
  const featuredModel=state.filter==='all'?models.find(m=>m.id==='rotating-coil'):matchedModels('',state.filter)[0]?.model;
  const feature=featuredModel&&window.PhysicsPreviews?.[featuredModel.id]
   ?`<button class="catalog-feature" data-open="${esc(featuredModel.id)}" aria-label="打开${esc(featuredModel.title)}">
      <img src="${esc(window.PhysicsPreviews[featuredModel.id])}" alt="" fetchpriority="high">
      <span>${esc(featuredModel.title)} ${ico('arrow')}</span></button>`:'';

  $('#app').innerHTML=`<section class="page collection-page">
    <header class="collection-head"><div><p class="edition">《物理学》第七版 · 实验目录</p><h1>${esc(heading)}</h1>${pressLinks()}</div>${feature}</header>
    <div class="catalog-controls">
     <div class="library-search">${ico('search')}<input type="search" id="library-query" aria-label="搜索模型或范例" placeholder="搜索实验、范例或物理概念" value="${esc(state.query)}"></div>
     <div class="filter-row" role="group" aria-label="册别">${volumes.map(([key,title])=>`<button class="filter ${state.filter===key?'active':''}" aria-pressed="${state.filter===key}" data-filter="${key}">${title}</button>`).join('')}</div>
     <label class="chapter-select">章节<select id="choose-chapter"><option value="">选择章节</option>${chapters.slice(1).map((ch,i)=>`<option value="${i+1}" ${state.filter===i+1?'selected':''}>${i+1} · ${esc(ch)}</option>`).join('')}</select></label>
    </div>
    <div class="catalog-display"><div class="result-count" id="result-count" role="status" aria-live="polite"></div>
     <div class="catalog-layout" role="group" aria-label="目录显示方式"><button data-catalog-layout="cards">器件图览</button><button data-catalog-layout="examples">范例清单</button></div>
    </div><div class="cards library-cards" id="library-cards"></div>
   </section>`;
  $('#choose-chapter').onchange=e=>go('library',e.target.value?Number(e.target.value):'all');
  $('#library-query').oninput=e=>{state.query=e.target.value;updateLibraryCards();};
  $$('[data-catalog-layout]').forEach(button=>button.onclick=()=>{catalogLayout=button.dataset.catalogLayout;updateLibraryCards();});
  updateLibraryCards();
 }
 const searchText=text=>String(text??'').normalize('NFKC').toLowerCase().trim();
 function matchedModels(query,filter='all'){
  const terms=searchText(query).split(/\s+/).filter(Boolean);
  return models.flatMap(model=>{
   const inVolume=filter==='upper'&&model.chapter<=8||filter==='lower'&&model.chapter>=9;
   if(filter!=='all'&&!inVolume&&model.chapter!==Number(filter))return [];
   const summary=searchText([model.id,model.title,model.subtitle,model.description,model.explanation,model.formula,chapters[model.chapter],window.PhysicsLocale?.searchText(model.id)].join(' '));
   const matches=model.presets.map((p,index)=>{
    const text=summary+' '+searchText([p.name,p.description,window.PhysicsEnglish?.[p.name],window.PhysicsEnglish?.[p.description]].join(' '));
    return terms.every(term=>text.includes(term))?index:-1;
   }).filter(index=>index>=0);
   return matches.length?[{model,matches}]:[];
  });
 }
 function presetEntry(model,i){
  const preset=model.presets[i];
  return `<a href="#model/${model.id}/preset/${i}" aria-label="${esc(model.title+'，'+preset.name)}">${esc(preset.name)}${ico('arrow')}</a>`;
 }
 function updateLibraryCards(){
  const results=matchedModels(state.query,state.filter);
  const count=results.reduce((n,r)=>n+r.matches.length,0);
  $('#result-count').textContent=`${results.length} 个实验 · ${count} 个范例`;
  $$('[data-catalog-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.catalogLayout===catalogLayout)));
  const target=$('#library-cards');
  target.classList.toggle('example-list',catalogLayout==='examples');
  if(!results.length){
   target.innerHTML='<div class="empty"><h2>没有匹配的实验</h2><button class="btn" id="clear-catalog">查看全部实验</button></div>';
   $('#clear-catalog').onclick=()=>{state.query='';go('library','all');};
  }else if(catalogLayout==='examples'){
   target.innerHTML=results.map(({model,matches})=>`<article class="catalog-row">
     <div><small>第 ${model.chapter} 章 · ${esc(chapters[model.chapter])}</small><h2><button data-open="${model.id}">${esc(model.title)}</button></h2></div>
     <div class="catalog-examples">${matches.map(i=>presetEntry(model,i)).join('')}</div></article>`).join('');
  }else{
   target.innerHTML=results.map(({model,matches},index)=>matches.length===model.presets.length?card(model,index):`<article class="catalog-match">${card(model,index)}<div class="catalog-examples">${matches.map(i=>presetEntry(model,i)).join('')}</div></article>`).join('');
   requestAnimationFrame(drawPreviews);
  }
 }
 function drawPreviews(){ $$('canvas[data-preview]').forEach(c=>{const m=models.find(x=>x.id===c.dataset.preview),target=canvasSize(c);if(!m||!target)return;const off=document.createElement('canvas');off.width=660;off.height=380;const ctx=off.getContext('2d');ctx.fillStyle='#10171b';ctx.fillRect(0,0,660,380);ctx.save();try{m.draw(ctx,660,380,defaults(m),.7);}catch(e){console.error(m.id,e);}ctx.restore();target.ctx.fillStyle='#10171b';target.ctx.fillRect(0,0,target.w,target.h);target.ctx.drawImage(off,0,59,660,270,0,0,target.w,target.h);}); }
 function paramControls(m){return m.params.map(def=>`<div class="param-control"><label class="param-label" for="p-${esc(def.key)}"><span>${esc(def.label)}</span><span class="unit">${esc(def.unit||'')}</span></label>${def.options?`<select class="param-option" id="p-${esc(def.key)}" data-param="${esc(def.key)}">${def.options.map(o=>`<option value="${esc(o.value)}" ${String(state.params[def.key])===String(o.value)?'selected':''}>${esc(o.label)}</option>`).join('')}</select>`:`<div class="param-line"><input type="range" id="p-${esc(def.key)}" data-param="${esc(def.key)}" min="${def.min}" max="${def.max}" step="${def.step}" value="${state.params[def.key]}" aria-label="${esc(def.label)}"><input class="param-number" type="number" data-number="${esc(def.key)}" min="${def.min}" max="${def.max}" step="${def.step}" value="${state.params[def.key]}" aria-label="${esc(def.label)}精确数值"></div><div class="param-limits"><span>${fmt(def.min)}</span><span>${fmt(def.max)}</span></div>`}</div>`).join('');}
 function sceneKey(model){
  const spec=window.PhysicsSceneKeys?.[model.id];
  if(!spec)return '';
  const isColour=value=>/^#[0-9a-f]{6}$/i.test(value||'');
  const stops=(spec.phaseScale?.stops||[]).filter(stop=>isColour(stop.color)&&
   Number.isFinite(stop.position)&&stop.position>=0&&stop.position<=1);
  const swatches=spec.items.slice(0,3).map(item=>{
   const phase=stops.length>1&&item.label.includes('相位');
   const pigment=phase
    ? 'linear-gradient(90deg,'+stops.map(stop=>stop.color+' '+100*stop.position+'%').join(',')+')'
    : isColour(item.color)?item.color:'#75847a';
   return `<span class="scene-key-item" data-kind="${esc(item.kind)}" data-phase="${phase}" data-variable="${!item.color&&!phase}"><i style="--key-color:${pigment}"></i><span>${esc(item.label)}</span></span>`;
  });
  return `<div class="scene-key" id="scene-key" role="group" aria-label="图例"><b>图例</b><div class="scene-key-items">${swatches.join('')}</div><span class="scene-key-note">${esc(spec.note||'')}</span></div>`;
 }
 function renderStudio(){state.dataSnapshot=null;const m=state.model;if(!m){go('home');return;}state.result=safeCompute();$('#app').innerHTML=`<section class="studio-page"><div class="lab-breadcrumb"><button class="text-button" id="back-to-collection">${ico('back')} 返回实验展廊</button><span>第 ${m.chapter} 章 · ${esc(chapters[m.chapter])}</span></div><div class="studio-head"><div class="studio-title"><div class="eyebrow">${esc(m.subtitle||'')}</div><h1>${esc(m.title)}</h1><p>${esc(m.description)}</p></div><div class="studio-head-actions"><button class="btn small ghost" id="save-project">${ico('save')}保存项目</button><button class="btn small ghost" id="export-menu">${ico('download')}导出</button>${m.id==='magnetic-orbit'?'<button class="btn small ghost" id="compare-orbits">轨道对照</button>':''}<button class="btn small ghost" id="mechanism-open">机理</button><button class="btn small" id="presentation">${ico('expand')}${state.presentation?'退出演示':'演示模式'}</button></div></div><nav class="lab-jumps" aria-label="实验页内导航"><button data-jump="lab-stage">实验装置</button><button data-jump="lab-parameters">调节参数</button><button data-jump="lab-analysis">数据分析</button></nav><div class="experiment-presets"><div class="preset-caption"><span>选择范例</span></div><div class="preset-choices">${m.presets.map((p,i)=>`<button class="preset-choice ${i===state.preset?'active':''}" data-preset-choice="${i}" aria-pressed="${i===state.preset}"><small>0${i+1}</small><span>${esc(p.name)}</span>${ico('arrow')}</button>`).join('')}</div></div><div class="studio-layout"><div class="studio-main"><section class="scene-panel" id="lab-stage" tabindex="-1" aria-label="实验装置"><div class="panel-head"><span><span class="status-dot"></span> 实验展台 <small>LIVE SIMULATION</small></span><span class="tiny">MODEL ${String(models.indexOf(m)+1).padStart(2,'0')} / ${esc(chapters[m.chapter])}</span></div><div class="spatial-toolbar"><div class="view-toggle"><button class="active" aria-pressed="true" data-scene-view="3d">空间展示</button><button aria-pressed="false" data-scene-view="2d">二维分析</button></div><span id="sculpture-status">正在准备三维展台</span><div class="precision-tools"><button id="precision-params" class="precision-params-control" aria-expanded="false">实验参数</button><button id="precision-detail" aria-pressed="false">细节近看</button><button id="precision-phenomenon" aria-pressed="false">现象视角</button><button id="precision-labels" aria-pressed="true">标注</button><label class="precision-exposure">曝光<input type="range" id="precision-exposure" aria-label="三维曝光" min=".7" max="1.3" value="1" step=".05"></label></div><button id="reset-camera" class="text-button">重置视角</button></div>${sceneKey(m)}<div class="scene-wrap"><div id="sculpture-host"></div><div class="scene-corner scene-corner-tl"></div><div class="scene-corner scene-corner-br"></div><canvas class="scene-canvas" id="scene" aria-label="${esc(m.title)}动态仿真"></canvas><div id="sculpture-kind" class="sculpture-kind">三维器件 · 尺寸按展示缩放</div></div><div class="scene-controls"><div><button class="play-button" id="play-toggle" aria-label="暂停">${ico(state.running?'pause':'play')}</button><button class="icon-button" id="step-button" aria-label="单步推进" title="单步推进">${ico('step')}</button><button class="icon-button" id="reset-time" aria-label="重置时间" title="重置时间">${ico('reset')}</button><span class="time-value" id="time-readout">${esc(timeReadout())}</span></div><div><span class="stage-caption">PLAYBACK</span><select id="speed" class="speed-select" aria-label="播放速度">${[.25,.5,1,2].map(v=>`<option value="${v}" ${v===state.speed?'selected':''}>${v}×</option>`).join('')}</select><button class="btn small ghost" id="capture-comparison">${ico('compare')}记录对比</button></div></div><div class="readout-heading"><span>关键观测量</span><small>MEASUREMENTS</small></div><div class="metrics" id="metrics"></div></section><section class="analysis-panel" id="lab-analysis" tabindex="-1" aria-label="观测数据与分析"><div class="analysis-title"><div><h2>观测数据与分析</h2></div></div><div class="tabs" role="tablist" aria-label="分析方式">${[['curves','实时曲线'],['scan','扫描与拟合'],['compare','方案对比'],['data','数据表'],['theory','模型与验证'],['notes','探究笔记']].map(([k,v])=>`<button role="tab" id="lab-tab-${k}" aria-controls="analysis-body" tabindex="${state.tab===k?0:-1}" aria-selected="${state.tab===k}" class="tab ${state.tab===k?'active':''}" data-tab="${k}">${v}</button>`).join('')}</div><div class="analysis-body" role="tabpanel" tabindex="0" aria-labelledby="lab-tab-${state.tab}" id="analysis-body"></div></section></div><aside class="studio-side"><section class="param-panel" id="lab-parameters" tabindex="-1" aria-label="调节实验参数"><div class="panel-head"><span>调节实验条件 <small>PARAMETERS</small></span><button class="text-button" id="reset-params">恢复范例</button></div><div class="param-body"><label for="preset-select" class="field-label" style="margin-top:0">选择上手范例</label><select class="preset-select" id="preset-select">${m.presets.map((p,i)=>`<option value="${i}" ${i===state.preset?'selected':''}>0${i+1} / ${esc(p.name)}</option>`).join('')}</select><div id="parameter-controls">${paramControls(m)}</div></div><div class="param-bottom">修改参数后从初始条件重新计算。<button class="return-to-stage" data-jump="lab-stage">查看实验装置 ${ico('arrow')}</button></div></section><section class="guide-panel"><div class="panel-head"><span>${ico('spark')} 范例向导</span><span class="tiny">QUICK START</span></div><div class="guide-body" id="guide-body"></div></section></aside></div></section>`;renderMetrics();renderGuide();renderAnalysis();attachStudio();}
 function safeCompute(p=state.params,t=state.time){try{return state.model.compute(p,t);}catch(e){console.error(e);return{metrics:[],series:[],xLabel:'',yLabel:'',note:'当前参数无法计算，请恢复范例。'};}}
 function renderMetrics(){const el=$('#metrics');if(!el)return;const n=Math.min(4,(state.result.metrics||[]).length)||1;el.style.gridTemplateColumns=`repeat(${innerWidth<640?Math.min(2,n):n},minmax(0,1fr))`;el.innerHTML=(state.result.metrics||[]).slice(0,4).map(v=>`<div class="metric"><div class="metric-label">${esc(v.label)}</div><div class="metric-value" title="${esc(v.value)} ${esc(v.unit)}">${esc(fmt(v.value))}<span class="metric-unit">${esc(v.unit)}</span></div></div>`).join('');}
 let guideReadyObserver;
 function clearGuideWait(){guideReadyObserver?.disconnect();guideReadyObserver=null;}
 function renderGuide(){clearGuideWait();$('#active-exhibit-guide')?.remove();$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));const p=state.model.presets[state.preset];state.guideIndex=-1;$('#guide-body').innerHTML=`<p class="guide-intro">${esc(p.description)}</p>${(p.steps||[]).map((s,i)=>`<button class="guide-step" data-guide-step="${i}"><span class="step-dot">${i+1}</span><span>${esc(s)}</span></button>`).join('')}<div class="guide-actions"><button class="btn small" id="guide-next">跟随范例引导 ${ico('arrow')}</button><span id="guide-progress"></span></div><div class="guide-insight"><b>观察与理解</b>${esc(p.insight||'改变一个参数，比较结果变化。')}</div>`;$('#guide-next').onclick=()=>guideStep(state.guideIndex+1);$$('[data-guide-step]').forEach(b=>b.onclick=()=>guideStep(Number(b.dataset.guideStep)));}
 function endGuide(completed=false){clearGuideWait();
  state.guideIndex=-1;$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));$$('[data-guide-step]').forEach(e=>e.classList.remove('current'));$('#active-exhibit-guide')?.remove();
  $('#guide-next').innerHTML='重新跟随引导 '+ico('reset');$('#guide-progress').textContent=completed?'已浏览全部步骤':'已退出引导';
  notify(completed?'范例引导结束，可以继续自由调整或记录对比':'已退出范例引导');const back=$('#guide-next');if(back&&back.getClientRects().length&&getComputedStyle(back).visibility!=='hidden')back.focus({preventScroll:true});else $('#lab-stage').focus({preventScroll:true});
 }
 function guideStep(i){clearGuideWait();
  const steps=state.model.presets[state.preset].steps||[];if(i>=steps.length){endGuide(true);return;}if(i<0)return;
  const fromController=document.activeElement?.closest('#active-exhibit-guide');
  if(state.presentation)$('#presentation').click();
  state.guideIndex=i;$$('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));$$('[data-guide-step]').forEach(e=>e.classList.toggle('current',Number(e.dataset.guideStep)===i));
  $('#guide-next').innerHTML='下一步 '+ico('arrow');$('#guide-progress').textContent=(i+1)+' / '+steps.length;
  let bar=$('#active-exhibit-guide');if(!bar){bar=document.createElement('section');bar.id='active-exhibit-guide';bar.className='active-exhibit-guide';bar.setAttribute('aria-label','范例引导');$('.experiment-presets').before(bar);}
  bar.innerHTML='<div class="guide-current" aria-live="polite"><small>范例引导 · '+(i+1)+' / '+steps.length+'</small><span>'+esc(steps[i])+'</span></div><div class="guide-buttons"><button data-guide-prev '+(i===0?'disabled':'')+'>上一步</button><button data-guide-next>'+(i===steps.length-1?'完成引导':'下一步')+'</button><button data-guide-stop>退出引导</button></div>';
  bar.querySelector('[data-guide-prev]').onclick=()=>guideStep(state.guideIndex-1);bar.querySelector('[data-guide-next]').onclick=()=>guideStep(state.guideIndex+1);bar.querySelector('[data-guide-stop]').onclick=()=>{endGuide(false);$('#guide-next').focus({preventScroll:true});};
  const area=window.PhysicsGuideRoutes?.[state.model.id]?.[state.preset]?.[i]||'s';let target;
  const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  if(area==='p'){
   target=$('#parameter-controls');if(!visible(target))$('#precision-params')?.click();
  }else if(['c','a','d'].includes(area)){
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');
   state.tab=area==='c'?'curves':area==='a'?'scan':'data';syncTabs();renderAnalysis();target=area==='d'?$('#observation-record'):$('.analysis-panel');
  }else if(area==='m'){
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');target=$('#metrics');
  }else{
   document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');
   if(area==='v'&&state.sceneView!=='2d')$('[data-scene-view="2d"]').click();
   if(state.sceneView==='3d'){
    const host=$('#sculpture-host'),modelId=state.model.id,preset=state.preset;
    const reveal=()=>{const section=$('[data-section="true"]');if(section&&section.getAttribute('aria-pressed')!=='true')section.click();else if(!section&&$('#precision-phenomenon')?.getAttribute('aria-pressed')!=='true')$('#precision-phenomenon')?.click();};
    const loaded=()=>window.PhysicsSculpture?.ready&&host?.dataset.ready==='true'&&host.dataset.asset===modelId;
    if(loaded())reveal();else if(host){guideReadyObserver=new MutationObserver(()=>{if(state.model?.id!==modelId||state.preset!==preset||state.guideIndex!==i||state.sceneView!=='3d'){clearGuideWait();return;}if(loaded()){clearGuideWait();reveal();}});guideReadyObserver.observe(host,{attributes:true,attributeFilter:['data-ready','data-asset']});}
   }
   target=$('.scene-wrap');
  }
  if(!visible(target))target=$('#lab-stage');target.classList.add('guide-focus');bar.dataset.target=target.id||target.className;bar.dataset.area=area;
  window.PhysicsLocale?.translateTree(bar);requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth',block:'center'}));
  if(fromController)bar.querySelector('[data-guide-next]').focus({preventScroll:true});
 }

 let mechanismEndTime=Infinity;
 function timeReadout(){return `t = ${fmt(state.time)} ${state.model?.timeUnit||'s'}${Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime?' · 演示区间结束':''}`;}
 function advanceModelTime(delta){
  if(state.time<mechanismEndTime)state.time=Math.min(mechanismEndTime,state.time+delta);
  else if(!Number.isFinite(mechanismEndTime))state.time+=delta;
  if(Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime){state.running=false;syncPlay();refreshResult(true);}
 }
 function mechanismHTML(m){
  const entry=window.PhysicsMechanisms?.records[m.id];
  if(!entry)return '';
  return '<section class="mechanism-content"><h3>作用过程</h3><p>'+esc(entry.flow)+'</p><h3>能量与守恒关系</h3><p>'+esc(entry.energy)+'</p></section>';
 }
 function syncParamAvailability(){
  if(!state.model)return;
  mechanismEndTime=window.PhysicsMechanisms?.horizon(state.model,state.params)??Infinity;
  const inactive=new Set(window.PhysicsMechanisms?.inactive(state.model.id,state.params)||[]);
  for(const control of $$('.param-control')){
   const input=control.querySelector('[data-param],[data-number]');if(!input)continue;
   const key=input.dataset.param||input.dataset.number,disabled=inactive.has(key);
   for(const node of control.querySelectorAll('input,select'))node.disabled=disabled;
   control.classList.toggle('param-inactive',disabled);
   let hint=control.querySelector('.param-inactive-hint');
   if(disabled&&!hint){hint=document.createElement('small');hint.className='param-inactive-hint';hint.textContent='当前模式不使用此参数';control.append(hint);}
   if(hint)hint.hidden=!disabled;
  }
 }
 function attachStudio(){
 syncParamAvailability();
  $('#back-to-collection').onclick=()=>{
   const previous=catalogReturn;
   state.query=previous?.query||'';
   go('library',previous?.filter||'all');
   if(previous)requestAnimationFrame(()=>{
    document.querySelector(`#library-cards [data-open="${previous.id}"]`)?.focus({preventScroll:true});
    window.scrollTo({top:previous.scroll,behavior:'instant'});
   });
  };
  state.sceneView='3d';document.body.dataset.sceneView='3d';document.body.dataset.coordinateModel=String(['matter-wave-uncertainty','infinite-well','quantum-tunneling','lorentz-spacetime','relativistic-energy'].includes(state.model.id));$$('[data-scene-view]').forEach(e=>e.onclick=()=>{state.sceneView=e.dataset.sceneView;document.body.dataset.sceneView=state.sceneView;window.PhysicsSculpture?.setView(state.sceneView);$$('[data-scene-view]').forEach(b=>{b.classList.toggle('active',b===e);b.setAttribute('aria-pressed',String(b===e));});$('.spatial-toolbar').dataset.mode=state.sceneView;window.PhysicsSceneAnnotations?.setVisible(state.sceneView==='2d');$('#sculpture-kind').hidden=state.sceneView==='2d';if(state.sceneView==='2d')drawModel($('#scene'),state.model,state.params,state.time);});$('#reset-camera').onclick=()=>window.PhysicsSculpture?.reset(); $('#play-toggle').onclick=()=>{const restart=!state.running&&Number.isFinite(mechanismEndTime)&&state.time>=mechanismEndTime;if(restart)state.time=0;state.running=!state.running;syncPlay();if(restart||!state.running)refreshResult(true);};$('#step-button').onclick=()=>{state.running=false;if(state.time<mechanismEndTime)state.time=Math.min(mechanismEndTime,state.time+.02*(state.model.timeScale||1));syncPlay();refreshResult(true);};$('#reset-time').onclick=()=>{state.time=0;refreshResult(true);};$('#speed').onchange=e=>state.speed=Number(e.target.value);$('#preset-select').onchange=e=>{state.preset=Number(e.target.value);resetParams();};$('#reset-params').onclick=resetParams;$('#capture-comparison').onclick=captureComparison;if($('#compare-orbits'))$('#compare-orbits').onclick=()=>{
    showModal('轨道对照','<section id="orbit-demo" data-language-ignore aria-labelledby="orbit-question"></section>');
    $('#modal').classList.add('orbit-dialog');
    $('#modal').addEventListener('close',()=>{$('#modal').classList.remove('orbit-dialog');$('#orbit-demo')?.remove()},{once:true});
    mountOrbit();
  };$('#mechanism-open').onclick=()=>{showModal('模型机理 · '+state.model.title,'<div class="theory"><div class="formula-block">'+esc(state.model.formula)+'</div>'+mechanismHTML(state.model)+'<h3>适用条件</h3><ul>'+state.model.assumptions.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul><h3>操作验证</h3><ol>'+state.model.presets[state.preset].steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p>'+esc(state.model.presets[state.preset].insight)+'</p></div>');};$('#save-project').onclick=saveDialog;$('#export-menu').onclick=exportDialog;$('#presentation').onclick=()=>{const entering=!state.presentation;if(entering)state.presentationScroll=window.scrollY;state.presentation=entering;document.body.classList.toggle('presentation',entering);document.body.classList.remove('precision-params-open');$('#precision-params')?.setAttribute('aria-expanded','false');$('#presentation').innerHTML=ico('expand')+(entering?'退出演示':'演示模式');requestAnimationFrame(()=>{window.scrollTo({top:entering?0:state.presentationScroll,behavior:'instant'});drawChart();drawModel($('#scene'),state.model,state.params,state.time);});};$('#parameter-controls').addEventListener('input',paramInput);$('#parameter-controls').addEventListener('change',paramChange);if(window.PhysicsCompatibility?.mode==='2d')$('[data-scene-view="2d"]').click(); }
 function syncPlay(){const el=$('#play-toggle');if(el){el.innerHTML=ico(state.running?'pause':'play');el.setAttribute('aria-label',state.running?'暂停':'运行');}}
 function resetParams(){const m=state.model;history.replaceState(history.state,'',state.preset?`#model/${m.id}/preset/${state.preset}`:`#model/${m.id}`);$$('[data-preset-choice]').forEach(e=>{const active=Number(e.dataset.presetChoice)===state.preset;e.classList.toggle('active',active);e.setAttribute('aria-pressed',String(active));});state.params=sanitize(state.model,state.model.presets[state.preset].values);state.time=0;state.scan=null;state.fit=null;$('#parameter-controls').innerHTML=paramControls(state.model);syncParamAvailability();renderGuide();state.result=safeCompute();renderMetrics();renderAnalysis();}
 function paramInput(e){if(!e.target.dataset.param&&!e.target.dataset.number)return;const key=e.target.dataset.param||e.target.dataset.number,def=state.model.params.find(p=>p.key===key);if(!def)return;let value=e.target.value;if(def.options){value=def.options.find(x=>String(x.value)===value)?.value??def.value;}else{if(value===''||!Number.isFinite(Number(value)))return;if(e.target.dataset.number&&Number.isInteger(def.step)&&def.step>=1&&e.target.validity.stepMismatch)return;value=Number(value);if(value<def.min||value>def.max){if(e.target.dataset.number)return;value=Math.min(def.max,Math.max(def.min,value));}}state.params[key]=value;syncParamAvailability();$$('[data-param],[data-number]',$('#parameter-controls')).filter(x=>(x.dataset.param||x.dataset.number)===key&&x!==e.target).forEach(x=>x.value=value);state.time=0;state.scan=null;state.fit=null;refreshResult(true);if(state.tab==='scan'||state.tab==='compare'||state.tab==='theory')renderAnalysis();}
 function paramChange(e){if(!e.target.dataset.number){if(e.target.dataset.param)paramInput(e);return;}const def=state.model.params.find(p=>p.key===e.target.dataset.number);const n=Number(e.target.value);if(e.target.value===''||!Number.isFinite(n)||n<def.min||n>def.max||(Number.isInteger(def.step)&&def.step>=1&&e.target.validity.stepMismatch)){e.target.value=state.params[def.key];notify(`请输入 ${def.min} 至 ${def.max} 之间、符合步长 ${def.step} 的数值`);}else paramInput(e);}
 function refreshResult(force=false){state.result=safeCompute();renderMetrics();document.dispatchEvent(new CustomEvent('physics-studio:result',{detail:{modelId:state.model.id,params:{...state.params},result:state.result}}));if(state.tab==='curves'){chartData=state.result;drawChart();}if(force&&state.tab==='data')renderAnalysis();$('#time-readout')&&($('#time-readout').textContent=timeReadout());}
 function chartMarkup(){return '<div class="chart-legend" id="chart-legend"></div><div class="chart-wrap"><canvas id="chart" class="chart-canvas" aria-label="数值结果曲线"></canvas><div class="chart-tooltip" id="chart-tooltip"></div></div><div id="chart-note" class="chart-note"></div>';}
 function renderAnalysis(){const body=$('#analysis-body');if(!body)return;chartData=null;
 if(state.tab==='curves'){body.innerHTML=`<div class="analysis-toolbar"><span class="subtle">${esc(state.result.yLabel||'模型输出')}</span><button class="text-button chart-export" id="export-chart">${ico('image')}保存图表</button></div>${chartMarkup()}`;chartData=state.result;$('#export-chart').onclick=exportChart;}
 else if(state.tab==='scan'){const numeric=state.model.params.filter(p=>!p.options),metrics=(safeCompute(state.params,0).metrics||[]).filter(m=>typeof m.value==='number');body.innerHTML=`<div class="analysis-toolbar"><select id="scan-param" aria-label="扫描参数">${numeric.map(p=>`<option value="${esc(p.key)}" ${state.scan?.key===p.key?'selected':''}>${esc(p.label)} / ${esc(p.unit||'无量纲')}</option>`).join('')}</select><select id="scan-metric" aria-label="扫描输出量">${metrics.map((m,i)=>`<option value="${i}" ${state.scan?.metricIndex===i?'selected':''}>${esc(m.label)}</option>`).join('')}</select><select id="scan-clock" aria-label="扫描时刻"><option value="current">当前实验时刻</option><option value="initial" ${state.scan?.clock==='initial'?'selected':''}>初始时刻 t = 0</option></select><button class="btn small primary" id="run-scan" ${!numeric.length||!metrics.length?'disabled':''}>${ico('chart')}运行扫描</button><button class="btn small" id="import-csv">${ico('upload')}导入 CSV</button></div><p class="chart-note">运行时锁定所选时刻与其他参数，在可调刻度上取最多 61 个样点。</p>${chartMarkup()}<div class="analysis-toolbar"><select id="fit-kind" aria-label="拟合模型"><option value="linear">线性拟合 y = ax + b</option><option value="power">幂律拟合 y = axᵇ</option><option value="exponential">指数拟合 y = a·exp(bx)</option></select><button class="btn small" id="run-fit" ${state.scan?'':'disabled'}>拟合扫描数据</button><button class="text-button" id="scan-csv" ${state.scan?'':'disabled'}>${ico('download')}两列 CSV</button><button class="text-button" id="scan-record" ${state.scan?'':'disabled'}>含条件的记录</button></div><div id="fit-output"></div>`;$('#run-scan').onclick=runScan;$('#import-csv').onclick=csvImportDialog;$('#run-fit').onclick=runFit;$('#scan-csv').onclick=()=>exportCSV(state.scan);$('#scan-record').onclick=()=>exportCSV(state.scan,true);chartData=state.scan;if(state.fit)showFit();}
 else if(state.tab==='compare'){body.innerHTML=`<div class="analysis-toolbar"><button class="btn small" id="compare-capture">${ico('compare')}将当前方案设为基准</button>${state.comparison?'<button class="text-button" id="compare-clear">清除基准</button>':''}</div>${state.comparison?`<div class="chart-note">基准记录于 t = ${fmt(state.comparison.time)} ${esc(state.model.timeUnit||'s')}；当前曲线按相同时间计算。虚线为基准，实线为当前方案。</div>${chartMarkup()}<div id="comparison-details"></div>`:'<div class="comparison-empty"><b>先留下一个基准，再改变条件。</b>点击“记录对比”，然后修改参数或选择另一个范例，就能比较两组曲线与结果。</div>'}`;$('#compare-capture').onclick=captureComparison;if(state.comparison){$('#compare-clear').onclick=()=>{state.comparison=null;renderAnalysis();};renderComparison();}}
 else if(state.tab==='data'){
  const key=state.model.id+':'+state.preset+JSON.stringify(state.params);if(!state.dataSnapshot||state.dataSnapshot.key!==key){const stamp=state.time;state.dataSnapshot={...safeCompute(state.params,stamp),kind:'measurement-snapshot',time:stamp,params:{...state.params},key};}const snapshot=state.dataSnapshot,stamp=snapshot.time;
  body.innerHTML='<div class="analysis-toolbar"><span class="subtle">取样时刻 t = '+fmt(stamp,7)+' '+esc(state.model.timeUnit||'s')+'</span><button class="btn small" id="refresh-observations">刷新取样</button><button class="text-button chart-export" id="data-csv">'+ico('download')+'导出 CSV</button></div><h3 class="observations-heading">全部观测量</h3><div class="data-scroll observation-record" id="observation-record" tabindex="-1"><table><thead><tr><th>观测量</th><th>数值</th><th>单位</th></tr></thead><tbody>'+snapshot.metrics.map(v=>'<tr data-observation><td>'+esc(v.label)+'</td><td class="sample-value">'+esc(fmt(v.value,7))+'</td><td>'+esc(v.unit||'')+'</td></tr>').join('')+'</tbody></table></div><h3 class="observations-heading">曲线采样</h3>'+dataTable(snapshot)+'<p class="chart-note">本页固定取样，刷新可读取新时刻；导出的观测量与曲线均对应本次取样。</p>';
  $('#refresh-observations').onclick=()=>{state.dataSnapshot=null;renderAnalysis();$('#refresh-observations')?.focus({preventScroll:true});};$('#data-csv').onclick=()=>exportCSV(snapshot);
 }
 else if(state.tab==='theory'){let checks;try{checks=state.model.validate?.()||[];}catch(e){checks=[{name:'模型验证',pass:false,detail:e.message}];}body.innerHTML=`<div class="theory"><div class="formula-block">${esc(state.model.formula)}</div>${mechanismHTML(state.model)}<details><summary>补充推导与说明</summary><p>${esc(state.model.explanation)}</p></details><h3>模型假设与适用范围</h3><ul>${(state.model.assumptions||[]).map(a=>`<li>${esc(a)}</li>`).join('')}</ul><h3>内置物理基准检查</h3><p>以下为模型的固定基准与不变量检查，不代表任意参数下的实测误差。</p>${checks.map(c=>`<div class="validation"><span class="${c.pass?'pass':'fail'}">${ico(c.pass?'check':'info')}</span><div><strong>${esc(c.name)}</strong><p>${esc(c.detail)}</p></div></div>`).join('')}<p>教材对应：《物理学》第七版${state.model.chapter<=8?'上':'下'}册，第${state.model.chapter}章。场景与数据均为模型计算或示意，具体范围见上方说明。</p></div>`;}
 else if(state.tab==='notes'){body.innerHTML=`<label class="field-label" for="experiment-name">项目名称</label><input class="text-field" id="experiment-name" value="${esc(state.name)}"><label class="field-label" for="experiment-notes">探究记录</label><textarea class="text-field notes-box" id="experiment-notes" placeholder="研究问题、改变的条件、观察到的结果、尚待验证的解释…">${esc(state.note)}</textarea><div class="analysis-toolbar" style="margin-top:14px"><button class="btn small primary" id="notes-save">保存项目与笔记</button><button class="btn small" id="report-export">${ico('download')}导出实验摘要</button></div><p class="chart-note">笔记随项目保存。摘要包含当前模型、参数、数值结果、适用条件和你的记录。</p>`;$('#experiment-name').oninput=e=>state.name=e.target.value;$('#experiment-notes').oninput=e=>state.note=e.target.value;$('#notes-save').onclick=saveDialog;$('#report-export').onclick=exportReport;}
 if($('#active-exhibit-guide')?.dataset.area==='d')$('#observation-record')?.classList.add('guide-focus');
 if($('#chart')){requestAnimationFrame(drawChart);$('#chart').onpointermove=chartHover;$('#chart').onpointerleave=()=>{$('#chart-tooltip').style.display='none';};}}
 function dataTable(data){const rows=[];for(const s of data.series||[])for(const [x,y] of s.points||[])rows.push([s.name,x,y]);return `<div class="data-scroll"><table><thead><tr><th>曲线</th><th>${esc(data.xLabel||'x')}</th><th>${esc(data.yLabel||'y')}</th></tr></thead><tbody>${rows.slice(0,800).map(r=>`<tr><td>${esc(r[0])}</td><td>${fmt(r[1],7)}</td><td>${fmt(r[2],7)}</td></tr>`).join('')}</tbody></table></div>${rows.length>800?'<p class="chart-note">界面显示前800条记录，CSV包含全部数据。</p>':''}`;}
 function captureComparison(){state.comparison={params:{...state.params},time:state.time,result:JSON.parse(JSON.stringify(safeCompute()))};state.tab='compare';syncTabs();renderAnalysis();notify('已记录基准方案；现在可以修改参数进行对比');}
 function renderComparison(){const old=state.comparison,now=safeCompute(state.params,old.time);chartData={xLabel:now.xLabel,yLabel:now.yLabel,series:[...(old.result.series||[]).map((s,i)=>({...s,name:`基准 · ${s.name}`,color:s.color||palette[i%5],dashed:true})),...(now.series||[]).map((s,i)=>({...s,name:`当前 · ${s.name}`,color:s.color||palette[i%5]}))]};const diffs=state.model.params.filter(p=>String(old.params[p.key])!==String(state.params[p.key]));$('#comparison-details').innerHTML=`<div class="chart-note">${diffs.length?`已改变：${diffs.map(p=>`${esc(p.label)} ${esc(old.params[p.key])} → ${esc(state.params[p.key])} ${esc(p.unit||'')}`).join('；')}`:'两组参数相同，曲线应重合。'}</div><div class="data-scroll"><table><thead><tr><th>输出量</th><th>基准</th><th>当前</th><th>变化</th></tr></thead><tbody>${now.metrics.map((v,i)=>{const prev=old.result.metrics[i];return `<tr><td>${esc(v.label)} / ${esc(v.unit)}</td><td>${fmt(prev?.value)}</td><td>${fmt(v.value)}</td><td>${typeof v.value==='number'&&typeof prev?.value==='number'?fmt(v.value-prev.value):'—'}</td></tr>`;}).join('')}</tbody></table></div>`;}
 function runScan(){
  const model=state.model;
  const key=$('#scan-param').value;
  const def=model.params.find(param=>param.key===key);
  if(!def)return;
  const metricIndex=Number($('#scan-metric').value);
  const clock=$('#scan-clock').value;
  const time=clock==='initial'?0:state.time;
  const params={...state.params};
  try {
   const ticks=Math.round((def.max-def.min)/def.step);
   const intervals=Math.min(60,ticks);
   const points=[];
   let metric;
   for(let i=0;i<=intervals;i++){
    const index=intervals?Math.round(i*ticks/intervals):0;
    const value=Math.min(def.max,Number((def.min+index*def.step).toPrecision(12)));
    const result=model.compute({...params,[key]:value},time);
    metric=result.metrics.filter(item=>typeof item.value==='number')[metricIndex];
    if(!metric||!Number.isFinite(metric.value))throw Error('所选输出量在此范围内无法计算');
    points.push([value,metric.value]);
   }
   state.scan={kind:'model',key,metricIndex,clock,time,params,
    xLabel:def.label+' / '+(def.unit||'无量纲'),yLabel:metric.label+' / '+(metric.unit||'无量纲'),
    series:[{name:metric.label,color:palette[0],points}],
    note:'扫描时刻 t = '+fmt(time,7)+' '+(model.timeUnit||'s')+'，共 '+points.length+' 个取样点。'};
   state.fit=null;
   renderAnalysis();
   notify('已完成 '+points.length+' 组参数计算');
  }catch(error){notify('扫描失败，'+error.message);}
 }
 function runFit(){if(!state.scan)return;try{if(!window.PhysicsAnalysis)throw Error('分析组件未加载');state.fit=window.PhysicsAnalysis.fit(state.scan.series[0].points,$('#fit-kind').value);showFit();}catch(e){notify(e.message);}}
 function csvImportDialog(){showModal('导入测量数据',`<div class="modal-copy"><p>导入两列数据：第一列为 x，第二列为 y。第一行可以填写带单位的列名；其余行必须为有限数值。支持逗号、制表符或分号分隔，文件上限 1 MB。</p><p>例如：<br><code>质量 m (kg),周期 T (s)<br>0.25,0.785398<br>1,1.570796<br>4,3.141593</code></p><p>导入数据会替换当前扫描结果，可直接选择拟合方式。修改模型参数会清除此分析，原始文件不受影响。</p></div><div class="modal-actions"><button class="btn primary" id="choose-csv">${ico('upload')}选择数据文件</button></div>`);$('#choose-csv').onclick=()=>$('#csv-file').click();}
 function showFit(){if(!state.fit||!state.scan)return;const f=state.fit;$('#fit-output').innerHTML=`<div class="fit-results">${esc(f.equation)}<br>R² = ${fmt(f.r2,6)} &nbsp; RMSE = ${fmt(f.rmse,6)}<br><span class="chart-note">幂律与指数拟合在对数域优化；R²、RMSE按原始输出量计算。拟合关系仅对当前数据范围有意义。</span></div><details class="fit-residuals"><summary>查看残差（原始 y 单位）</summary><div class="fit-table"><table><thead><tr><th>x</th><th>观测 − 拟合</th></tr></thead><tbody>${f.residuals.map(([x,r])=>`<tr><td>${fmt(x,6)}</td><td>${fmt(r,6)}</td></tr>`).join('')}</tbody></table></div></details>`;chartData={...state.scan,series:[...state.scan.series,{name:'拟合',color:palette[2],dashed:true,points:state.scan.series[0].points.map(([x])=>[x,f.predict(x)])}]};drawChart();}
 function syncTabs(){ $$('[data-tab]').forEach(e=>{e.classList.toggle('active',e.dataset.tab===state.tab);e.setAttribute('aria-selected',String(e.dataset.tab===state.tab));e.tabIndex=e.dataset.tab===state.tab?0:-1;$('#analysis-body')?.setAttribute('aria-labelledby','lab-tab-'+state.tab);}); }
 function drawChart(){const canvas=$('#chart');if(!canvas||!chartData)return;const c=canvasSize(canvas);if(!c)return;const {ctx,w,h}=c;ctx.physicsLiteralLabels=chartData.kind==='imported'?new Set([chartData.xLabel,chartData.yLabel]):null;ctx.clearRect(0,0,w,h);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);const all=(chartData.series||[]).flatMap(s=>s.points||[]).filter(p=>p.length>=2&&p.every(Number.isFinite));if(!all.length){ctx.fillStyle='#819ba6';ctx.font='12px Segoe UI';ctx.fillText('运行计算后，曲线将在这里显示。',20,50);return;}let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(const [x,y]of all){xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}if(xmin===xmax){xmin-=1;xmax+=1;}if(ymin===ymax){const pad=Math.abs(ymin)*.1||1;ymin-=pad;ymax+=pad;}const yr=ymax-ymin;ymin-=yr*.08;ymax+=yr*.08;const pad={l:66,r:22,t:19,b:47},pw=Math.max(10,w-pad.l-pad.r),ph=Math.max(10,h-pad.t-pad.b);const px=x=>pad.l+(x-xmin)/(xmax-xmin)*pw,py=y=>pad.t+(ymax-y)/(ymax-ymin)*ph;canvas._plot={xmin,xmax,ymin,ymax,pad,pw,ph,w,h};ctx.font='10px Consolas';ctx.lineWidth=1;for(let i=0;i<=4;i++){const y=pad.t+ph*i/4;ctx.strokeStyle='#e0e8d5';ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillStyle='#8c9e79';ctx.textAlign='right';ctx.fillText(fmt(ymax-(ymax-ymin)*i/4,3),pad.l-10,y+3);const x=pad.l+pw*i/4;ctx.strokeStyle='#eef2e8';ctx.beginPath();ctx.moveTo(x,pad.t);ctx.lineTo(x,pad.t+ph);ctx.stroke();ctx.textAlign='center';ctx.fillText(fmt(xmin+(xmax-xmin)*i/4,3),x,h-29);}ctx.fillStyle='#7c9563';ctx.font='10px Segoe UI';ctx.textAlign='center';ctx.fillText(chartData.xLabel||'x',pad.l+pw/2,h-7);ctx.save();ctx.translate(12,pad.t+ph/2);ctx.rotate(-Math.PI/2);ctx.fillText(chartData.yLabel||'y',0,0);ctx.restore();ctx.save();ctx.beginPath();ctx.rect(pad.l,pad.t,pw,ph);ctx.clip();(chartData.series||[]).forEach((s,i)=>{ctx.beginPath();ctx.strokeStyle=chartColor(s.color||palette[i%5]);ctx.lineWidth=s.dashed?1.4:1.8;ctx.setLineDash(s.dashed?[5,5]:[]);let start=true;for(const p of s.points||[]){if(!p.every(Number.isFinite)){start=true;continue;}if(start){ctx.moveTo(px(p[0]),py(p[1]));start=false;}else ctx.lineTo(px(p[0]),py(p[1]));}ctx.stroke();});ctx.restore();ctx.setLineDash([]);const legend=$('#chart-legend');if(legend)legend.innerHTML=(chartData.series||[]).map((s,i)=>`<span><i class="legend-dot" style="background:${chartColor(s.color||palette[i%5])}"></i>${esc(s.name)}</span>`).join('');if($('#chart-note'))$('#chart-note').textContent=chartData.note||'';}
 function chartColor(c){return ({'#75e0ca':'#4c7d2c','#91e4ce':'#4c7d2c','#80b7ef':'#4c8195','#89b7e2':'#4c8195','#edc38c':'#b08a0d','#e7c18e':'#b08a0d','#d99bb8':'#a06580','#d99c91':'#a06580','#a2a0e0':'#7772a4'})[c]||safeColor(c);}
 function safeColor(v){return /^#[0-9a-f]{3,8}$/i.test(v)?v:palette[0];}
 function chartHover(e){const canvas=e.currentTarget,a=canvas._plot,tooltip=$('#chart-tooltip');if(!a||!chartData||!tooltip)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,x=a.xmin+(mx-a.pad.l)/a.pw*(a.xmax-a.xmin);if(mx<a.pad.l||mx>a.pad.l+a.pw){tooltip.style.display='none';return;}const rows=(chartData.series||[]).map(s=>{let best=null;for(const p of s.points||[])if(p.every(Number.isFinite)&&(!best||Math.abs(p[0]-x)<Math.abs(best[0]-x)))best=p;return best?`${esc(s.name)}: ${fmt(best[1],5)}`:'';}).filter(Boolean);tooltip.innerHTML=`x ≈ ${fmt(x,5)}<br>${rows.join('<br>')}`;tooltip.style.display='block';tooltip.style.left=Math.max(5,Math.min(mx+12,r.width-210))+'px';tooltip.style.top='25px';}
 function exportCSV(data=safeCompute(),withConditions=false){if(!data)return;const localeText=v=>window.PhysicsLocale?.t(v)??v;if(data.kind!=='imported')data={...data,xLabel:localeText(data.xLabel),yLabel:localeText(data.yLabel),note:localeText(data.note),series:data.series.map(s=>({...s,name:localeText(s.name)}))};const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';if(!withConditions&&(data.kind==='model'||data.kind==='imported')){
   const rows=[[data.xLabel,data.yLabel],...data.series[0].points];
   const content=rows.map(row=>row.map(cell).join(',')).join('\r\n');
   download(state.model.id+'-scan.csv','\ufeff'+content,'text/csv;charset=utf-8');
   notify('已导出可重新导入的两列数据');
   return;
  }
  const rows=[['模型',state.model.title],['数据类型',data.kind==='imported'?'外部导入数据':'数值模型输出'],['数据说明',data.note||''],...(data.kind==='imported'?[]:[['时间',data.time??state.time,state.model.timeUnit||'s'],...state.model.params.map(p=>['参数',p.label,(data.params??state.params)[p.key],p.unit||''])]),...(data.kind==='imported'?[]:(data.metrics||[]).map(v=>['观测量',v.label,v.value,v.unit||''])),['曲线',data.xLabel||'x',data.yLabel||'y']];for(const s of data.series||[])for(const p of s.points||[])rows.push([s.name,...p]);download(`${state.model.id}-data.csv`,'\ufeff'+rows.map(row=>row.map((v,i)=>cell((data.kind==='imported'&&i>0)?v:localeText(v))).join(',')).join('\r\n'),'text/csv;charset=utf-8');notify('已导出数据');}
 function exportChart(){const c=$('#chart');if(!c){notify('请先打开曲线或参数扫描页');return;}const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=state.model.id+'-chart.png';a.click();}
 function projectData(){return{format:'physics-studio',version:1,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:state.name||state.model.title,modelId:state.model.id,preset:state.preset,params:{...state.params},time:state.time,note:state.note,savedAt:new Date().toISOString()};}
 function loadProjects(){try{const v=JSON.parse(localStorage.getItem('physics-studio-projects-v1')||'[]');return Array.isArray(v)?v:[];}catch{return[];}}
 function storeProject(data){try{const list=loadProjects().filter(p=>!(p.modelId===data.modelId&&p.name===data.name));list.unshift(data);localStorage.setItem('physics-studio-projects-v1',JSON.stringify(list.slice(0,80)));return true;}catch{return false;}}
 function saveDialog(){showModal('保存实验项目',`<label class="field-label" for="save-name">项目名称</label><input class="text-field" id="save-name" maxlength="100" value="${esc(state.name)}"><p class="chart-note">保存模型、范例、当前参数、时间和探究笔记。浏览器本地保存用于快速打开；下载项目文件便于备份与分享。</p><div class="modal-actions"><button class="btn" id="save-file">${ico('download')}下载项目文件</button><button class="btn primary" id="save-local">保存到我的项目</button></div>`);const collect=()=>{state.name=$('#save-name').value.trim()||state.model.title;return projectData();};$('#save-local').onclick=()=>{if(storeProject(collect())){closeModal();notify('项目已保存，可从“我的项目”打开');}else notify('浏览器未允许本地保存，请下载项目文件');};$('#save-file').onclick=()=>{const data=collect();download(`${state.model.id}-project.json`,JSON.stringify(data,null,2),'application/json');closeModal();notify('项目文件已下载');};}
 function renderProjects(){const list=loadProjects();$('#app').innerHTML=`<section class="page"><div class="eyebrow">YOUR RESEARCH SPACE</div><div class="page-heading"><div><h1>我的项目</h1><p>保存一个条件，留住一次发现。项目可以继续运行，也可以导出分享。</p></div><button class="btn" id="projects-import">${ico('upload')}导入项目</button></div>${list.length?list.map((p,i)=>`<div class="project-card"><div><div class="eyebrow">SAVED EXPERIMENT</div><h3>${esc(p.name)}</h3><p>${esc(models.find(m=>m.id===p.modelId)?.title||p.modelId)} · ${esc(new Date(p.savedAt).toLocaleString('zh-CN'))}</p></div><div class="project-actions"><button class="btn small primary" data-project-open="${i}">继续实验 ${ico('arrow')}</button><button class="icon-button" data-project-download="${i}" aria-label="下载项目">${ico('download')}</button><button class="icon-button" data-project-delete="${i}" aria-label="删除本地项目">${ico('trash')}</button></div></div>`).join(''):`<div class="empty">${ico('folder')}<h2>从一次实验开始</h2><p>在实验工作台保存项目，它就会出现在这里。</p><button class="btn primary" data-page="library">选择一个模型 ${ico('arrow')}</button></div>`}<p class="section-foot">项目保存在当前浏览器中。需要长期保留时，请下载 JSON 项目文件。</p></section>`;$('#projects-import').onclick=()=>$('#project-file').click();$$('[data-project-open]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectOpen)];openModel(p.modelId,p.preset,p);});$$('[data-project-download]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectDownload)];download(p.modelId+'-project.json',JSON.stringify(p,null,2),'application/json');});$$('[data-project-delete]').forEach(b=>b.onclick=()=>{const p=list[Number(b.dataset.projectDelete)];showModal('删除本地项目',`<p class="modal-copy">从此浏览器移除“<span data-user-content>${esc(p.name)}</span>”？已下载的项目文件不受影响。</p><div class="modal-actions"><button class="btn" data-close>取消</button><button class="btn danger" id="confirm-delete">删除项目</button></div>`);$('#confirm-delete').onclick=()=>{try{localStorage.setItem('physics-studio-projects-v1',JSON.stringify(loadProjects().filter(x=>x.id!==p.id)));closeModal();renderProjects();notify('已删除本地记录');}catch{notify('无法修改本地存储');}};});}
 function exportExhibitPhoto(){
  const model=state.model, preset=model.presets[state.preset];
  const host=document.querySelector('#sculpture-host');
  if(host?.dataset.asset!==model.id || host.dataset.ready!=='true')throw Error('模型载入后即可导出');
  const photo=window.PhysicsSculpture.photograph();
  const frameTime=Number(host.dataset.frameTime);
  const metrics=model.compute(state.params,frameTime).metrics.slice(0,4);
  const poster=document.createElement('canvas');
  const unit=photo.width/1600, margin=48;
  poster.width=photo.width;poster.height=Math.ceil(photo.height+unit*260);
  const ctx=poster.getContext('2d');
  ctx.scale(unit,unit);
  const photoHeight=photo.height/unit;
  ctx.fillStyle='#f4f4eb';ctx.fillRect(0,0,1600,poster.height/unit);
  ctx.fillStyle='#284d3e';ctx.fillRect(0,0,1600,6);
  ctx.font='34px "Songti SC", SimSun, serif';ctx.fillText(model.title,margin,76);
  ctx.textAlign='right';ctx.font='19px "Microsoft YaHei", sans-serif';ctx.fillText('大学物理  /  '+preset.name,1600-margin,74);ctx.textAlign='left';
  ctx.drawImage(photo,0,110,1600,photoHeight);
  const footer=110+photoHeight, column=(1600-2*margin)/Math.max(1,metrics.length);
  ctx.fillStyle='#bdc9bd';ctx.fillRect(0,footer,1600,1);
  metrics.forEach((m,i)=>{
   const x=margin+column*i;
   ctx.fillStyle='#526b5b';ctx.font='18px "Microsoft YaHei", sans-serif';ctx.fillText(m.label,x,footer+44,column-12);
   ctx.fillStyle='#263d33';ctx.font='29px Georgia, "Microsoft YaHei", serif';ctx.fillText(fmt(m.value)+' '+(m.unit||''),x,footer+85,column-12);
  });
  ctx.font='16px "Microsoft YaHei", sans-serif';ctx.fillStyle='#5c705f';
  ctx.fillText(window.PhysicsSceneKeys?.[model.id]?.note||'',margin,footer+126,1440);
  poster.toBlob(blob=>{
   if(!blob){notify('图像生成失败，请重试');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=model.id+'-exhibit.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),10000);closeModal();
  },'image/png');
 }
 function captureScene2D(){const canvas=$('#scene');drawModel(canvas,state.model,state.params,state.time);return window.PhysicsSceneAnnotations?.capture(canvas)||canvas.toDataURL();}
 function exportDialog(){showModal('导出当前实验',`<div class="modal-copy"><p>保存数据、图表或完整项目，便于进一步分析和课堂展示。</p></div><div class="detail-grid"><button class="btn" id="export-project-json">${ico('folder')}项目 JSON</button><button class="btn" id="export-current-csv">${ico('chart')}曲线数据 CSV</button>${state.sceneView==='3d'?'<button class="btn" id="export-exhibit-png">展品宣传图 PNG</button>':''}<button class="btn" id="export-scene-png">${ico('image')}场景图片 PNG</button><button class="btn" id="export-summary">${ico('book')}实验摘要 HTML</button></div>`);$('#export-project-json').onclick=()=>{download(state.model.id+'-project.json',JSON.stringify(projectData(),null,2),'application/json');closeModal();};$('#export-current-csv').onclick=()=>{exportCSV();closeModal();};const posterButton=$('#export-exhibit-png');if(posterButton)posterButton.onclick=()=>{try{exportExhibitPhoto();}catch(error){notify(error.message);}};$('#export-scene-png').onclick=()=>{try{const a=document.createElement('a');a.href=state.sceneView==='3d'?window.PhysicsSculpture.capture():captureScene2D();a.download=state.model.id+'-scene.png';a.click();closeModal();}catch(error){notify(error.message);}};$('#export-summary').onclick=()=>{exportReport();closeModal();};}
 function exportReport(){let snapshot;try{if(state.sceneView==='3d'){if(!window.PhysicsSculpture?.ready){notify('请在模型更新完成后导出图像。');return;}snapshot=window.PhysicsSculpture.capture();}else snapshot=captureScene2D();}catch(error){notify(error.message);return;}const m=state.model,r=safeCompute();const html=`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><title data-user-content>${esc(state.name)} · ${esc(window.PhysicsLocale?.t('实验摘要')||'实验摘要')}</title><style>body{max-width:850px;margin:45px auto;padding:0 25px;color:#23342f;font:15px/1.9 'Microsoft YaHei',sans-serif}h1{font-size:28px}h2{font-size:18px;margin-top:28px}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid #ddd;padding:9px}pre{white-space:pre-wrap;background:#f0f6f3;padding:20px}small{color:#64766d}img{max-width:100%}@media print{body{margin:15px auto}}</style><h1 data-user-content>${esc(state.name)}</h1><small>Physics Studio · ${esc(new Date().toLocaleString('zh-CN'))} · 数值模型探究</small><h2>问题与模型</h2><p>${esc(m.description)}</p><p>${esc(m.presets[state.preset].description)}</p><pre>${esc(m.formula)}</pre>${mechanismHTML(m)}<h2>参数与初始条件</h2><table><tr><th>参数</th><th>数值</th><th>单位</th></tr>${m.params.map(p=>`<tr><td>${esc(p.label)}</td><td>${esc(state.params[p.key])}</td><td>${esc(p.unit||'')}</td></tr>`).join('')}</table><p>记录时间：${fmt(state.time)} ${esc(m.timeUnit||'s')}</p><h2>模型输出</h2><table>${r.metrics.map(v=>`<tr><td>${esc(v.label)}</td><td>${esc(fmt(v.value,7))}</td><td>${esc(v.unit||'')}</td></tr>`).join('')}</table><h2>实验画面</h2><img alt="模拟场景" src="${snapshot}"><h2>探究笔记</h2><pre ${state.note?'data-user-content':''}>${esc(state.note||'尚未填写。请结合实际运行结果记录观察与解释。')}</pre><h2>模型假设</h2><ul>${m.assumptions.map(a=>`<li>${esc(a)}</li>`).join('')}</ul><p>数据来自模型计算，图中示意对象的比例与物理坐标以模型说明为准。本摘要不是实物实验记录。</p><h2>教材对应</h2><p>《物理学》第七版${m.chapter<=8?'上':'下'}册，第${m.chapter}章 ${esc(chapters[m.chapter])}。东南大学等七所工科院校编，高等教育出版社。</p><small>软件由 AI 辅助开发；当前摘要由参数与计算结果生成，笔记由使用者填写。</small></html>`;download(m.id+'-summary.html',window.PhysicsLocale?.exportHTML(html)||html,'text/html;charset=utf-8');notify('已导出可打印实验摘要');}
 function showModal(title,body){$('#modal-content').innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button class="icon-button" data-close aria-label="关闭">${ico('close')}</button></div>${body}`;if(!$('#modal').open)$('#modal').showModal();}
 function closeModal(){$('#modal').close();}
 function showSearch(){
  showModal('查找实验与范例',`<div class="library-search">${ico('search')}<input type="search" id="global-query" placeholder="输入实验、范例或物理概念" aria-label="查找模型"></div><div class="search-results" id="search-results"></div>`);
  const update=()=>{
   const results=matchedModels($('#global-query').value);
   $('#search-results').innerHTML=results.map(({model,matches})=>{
    const specific=matches.length<model.presets.length;
    return (specific?matches:[0]).map(i=>`<button class="search-result" data-open="${model.id}" data-open-preset="${i}"><span>${esc(model.title)}${specific?` · ${esc(model.presets[i].name)}`:''}</span><small>第 ${model.chapter} 章 ${ico('arrow')}</small></button>`).join('');
   }).join('')||'<p class="subtle">没有匹配的实验，请缩短关键词。</p>';
  };
  $('#global-query').oninput=update;
  update();
  $('#global-query').focus();
 }
 function showHelp(){showModal('第一次使用 Physics Studio',`<div class="modal-copy"><p><b>01 / 从范例开始</b><br>选择一个模型，右侧有“快速体验、对比实验、自由探究”三组预设。场景和曲线已为你配置好。</p><p><b>02 / 改变一个条件</b><br>使用滑块或输入具体数值。参数修改后从初始条件重新计算。</p><p><b>03 / 留下基准，再比较</b><br>点击“记录对比”，改变参数，查看曲线和数值的差别。</p><p><b>04 / 扫描与保存</b><br>批量扫描参数，尝试拟合；保存项目、数据、图片或实验摘要。</p><p>快捷键：<b>/</b> 搜索，<b>空格</b> 运行/暂停，<b>Esc</b> 退出演示。输入文字时快捷键不会触发。</p></div><div class="modal-actions"><button class="btn primary" data-close>开始探索 ${ico('arrow')}</button></div>`);}
 function drawHero(t){const canvas=$('#hero-canvas');if(!canvas)return;const q=canvasSize(canvas);if(!q)return;const{ctx:c,w,h}=q;c.fillStyle='#e9efde';c.fillRect(0,0,w,h);const x=w*.76,y=h*.53,ww=w*.45,dd=h*.46;const glow=c.createRadialGradient(x,y,0,x,y,w*.48);glow.addColorStop(0,'#d1dfba');glow.addColorStop(1,'#e9efde');c.fillStyle=glow;c.fillRect(w*.38,0,w*.62,h);c.save();c.translate(x,y+dd*.5);c.scale(1,.18);const sh=c.createRadialGradient(0,0,0,0,0,ww*.6);sh.addColorStop(0,'#36532822');sh.addColorStop(1,'#36532800');c.fillStyle=sh;c.fillRect(-ww*.7,-ww*.7,ww*1.4,ww*1.4);c.restore();const z=(u,v)=>{const r=Math.hypot(u-.15,v*.8),r2=Math.hypot(u+.22,v*.8);return (Math.sin(r*19-t*.8)+Math.sin(r2*19-t*.8))*h*.025;};for(let j=0;j<39;j++){const v=j/38-0.5,v2=v+1/38;c.beginPath();for(let i=0;i<=90;i++){const u=i/90-.5,xx=x+u*ww+v*ww*.25,yy=y+v*dd-z(u,v);i?c.lineTo(xx,yy):c.moveTo(xx,yy);}for(let i=90;i>=0;i--){const u=i/90-.5;c.lineTo(x+u*ww+v2*ww*.25,y+v2*dd-z(u,v2));}c.closePath();c.fillStyle=j%3===0?'#92af6450':'#6f924e19';c.fill();c.beginPath();for(let i=0;i<=90;i++){const u=i/90-.5,xx=x+u*ww+v*ww*.25,yy=y+v*dd-z(u,v);i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.strokeStyle=j%6===0?'#bda22c80':'#4c7d2c50';c.lineWidth=j%6===0?1.3:.8;c.stroke();}for(const u of[-.22,.15]){const xx=x+u*ww,yy=y-z(u,0);c.beginPath();c.arc(xx,yy,5,0,Math.PI*2);c.fillStyle='#fdd000';c.shadowColor='#d0bd4877';c.shadowBlur=17;c.fill();c.shadowBlur=0;c.beginPath();c.arc(xx,yy,13,0,Math.PI*2);c.strokeStyle='#4c7d2c55';c.stroke();}c.fillStyle='#7f925c';c.font='italic 19px Georgia';c.fillText('ψ = ψ₁ + ψ₂',x-ww*.08,h*.18);}
 function animate(ms){if(document.hidden){state.lastFrame=0;requestAnimationFrame(animate);return;}const dt=state.lastFrame?Math.min((ms-state.lastFrame)/1000,.08):0;state.lastFrame=ms;if(state.page==='home')drawHero(ms/1000);if(state.page==='model'&&state.model){if(state.running&&!$('#modal').open&&(state.sceneView==='2d'||window.PhysicsSculpture?.available===false||(window.PhysicsSculpture?.ready&&window.PhysicsSculpture.active===state.model.id)))advanceModelTime(dt*state.speed*(state.model.timeScale||1));if(state.sceneView==='2d'||!window.PhysicsSculpture?.available)drawModel($('#scene'),state.model,state.params,state.time);if(state.sceneView!=='2d')window.PhysicsSculpture?.render(state.model,state.params,state.time);if((state.running||state.lastCompute===0)&&ms-state.lastCompute>130){state.lastCompute=ms;refreshResult();}}requestAnimationFrame(animate);}
 document.addEventListener('click',e=>{const close=e.target.closest('[data-close]');if(close){closeModal();return;}const open=e.target.closest('[data-open]');if(open){closeModal();openModel(open.dataset.open,Number(open.dataset.openPreset||0));return;}const chapter=e.target.closest('[data-chapter]');if(chapter){state.query='';go('library',Number(chapter.dataset.chapter));return;}const page=e.target.closest('button[data-page]');if(page){state.query='';go(page.dataset.page);return;}const filter=e.target.closest('[data-filter]');if(filter){go('library',filter.dataset.filter);return;}const preset=e.target.closest('[data-preset-choice]');if(preset){state.preset=Number(preset.dataset.presetChoice);$('#preset-select').value=String(state.preset);resetParams();return;}const tab=e.target.closest('[data-tab]');if(tab){state.tab=tab.dataset.tab;syncTabs();renderAnalysis();}});
 $('#project-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>2e6){notify('项目文件应小于2 MB');return;}try{const p=JSON.parse(await file.text());if(p.format!=='physics-studio'||p.version!==1||typeof p.modelId!=='string'||!p.params||typeof p.params!=='object')throw Error('项目格式不匹配');if(!models.some(m=>m.id===p.modelId))throw Error('项目引用了未知模型');p.name=String(p.name||'导入项目').slice(0,100);p.note=String(p.note||'').slice(0,30000);p.preset=Number.isInteger(p.preset)&&p.preset>=0&&p.preset<3?p.preset:0;openModel(p.modelId,p.preset,p);if(!Number.isFinite(p.time)||p.time<=state.time)notify('项目已载入，可继续运行');}catch(err){notify(`无法导入：${err.message}`);}});
 $('#csv-file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1e6){notify('CSV文件应小于1 MB');return;}try{const data=window.PhysicsAnalysis.parseCSV(await f.text());state.scan={kind:'imported',source:f.name,xLabel:data.xLabel,yLabel:data.yLabel,series:[{name:'导入数据',color:palette[0],points:data.points}],note:`外部导入：${f.name}，${data.points.length} 个点；单位和测量来源由文件提供者确定。`};state.fit=null;closeModal();state.tab='scan';syncTabs();renderAnalysis();notify(`已导入 ${data.points.length} 个数据点`);}catch(err){notify(`导入失败：${err.message}`);}});
 $('#search-button').onclick=showSearch;$('#import-button').onclick=()=>$('#project-file').click();$('#help-button').onclick=showHelp;$('#menu-button').onclick=()=>{const open=$('#sidebar').classList.toggle('open');$('#sidebar').inert=!open;$('#menu-button').setAttribute('aria-expanded',String(open));if(open)$('#close-navigation').focus();};$('#close-navigation').onclick=()=>{$('#menu-button').click();$('#menu-button').focus();};$('.brand').onclick=e=>{e.preventDefault();go('home');};$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
 document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||$('#modal').open)return;if(e.key==='/'){e.preventDefault();showSearch();}if(e.code==='Space'&&state.page==='model'&&!e.repeat&&!e.target.closest('button,a,[role=tab],[contenteditable=true]')){e.preventDefault();$('#play-toggle')?.click();}if(e.key==='Escape'&&state.presentation){$('#presentation')?.click();}});
 document.addEventListener('click',event=>{
  const jump=event.target.closest('[data-jump]');if(!jump)return;
  const target=document.getElementById(jump.dataset.jump);if(!target)return;
  target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#sidebar').classList.contains('open')){$('#menu-button').click();$('#menu-button').focus();return;}
  if(!event.target.matches('[role=tab]'))return;
  const tabs=$$('[role=tab]',event.target.closest('[role=tablist]')),i=tabs.indexOf(event.target);
  const move={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i-1+tabs.length)%tabs.length,Home:0,End:tabs.length-1};
  if(!Object.hasOwn(move,event.key))return;
  event.preventDefault();const target=tabs[move[event.key]];target.focus();target.click();
 });
 document.addEventListener('visibilitychange',()=>{state.lastFrame=0;});window.addEventListener('resize',()=>{drawPreviews();drawChart();if(state.page==='model')renderMetrics();});window.addEventListener('popstate',route);
 function route(){const hash=location.hash.slice(1).split('/');if(hash[0]==='model'&&hash[1]){const hasPreset=hash[2]==='preset'&&/^[0-2]$/.test(hash[3]||'');const preset=hasPreset?Number(hash[3]):0;
   if(state.page!=='model'||state.model?.id!==hash[1]||state.preset!==preset)openModel(hash[1],preset,null,false);}else if(['library','projects','home'].includes(hash[0])){state.page=hash[0];state.filter=['upper','lower'].includes(hash[1])?hash[1]:Number(hash[1])>=1&&Number(hash[1])<=16?Number(hash[1]):'all';render();}else{state.page='home';render();}}
 for(let i=1;i<=16;i++){const b=document.createElement('button');b.dataset.chapter=i;b.innerHTML=`<span class="chapter-num">${String(i).padStart(2,'0')}</span>${esc(chapters[i])}`;$(i<=8?'#upper-nav':'#lower-nav').append(b);}$('#nav-count').textContent=models.length;hydrateIcons();
 window.PhysicsStudio={models,state,openModel,go,sanitize,refreshResult,renderAnalysis,runScan,runFit,render,fmt,refreshLanguage(){drawChart();if(state.sceneView==='2d')drawModel($('#scene'),state.model,state.params,state.time);}};
 if(!models.length){$('#app').innerHTML='<div class="loading-note">模型组件尚未加载。请完整解压软件文件夹后打开 index.html。</div>';}else route();if(new URLSearchParams(location.search).get('exhibit')==='1'&&['magnetic-orbit','photoelectric-effect'].includes(state.model?.id)&&!state.presentation)$('#presentation')?.click();requestAnimationFrame(animate);
})();

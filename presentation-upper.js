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

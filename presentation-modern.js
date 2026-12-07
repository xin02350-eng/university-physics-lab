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

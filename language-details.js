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

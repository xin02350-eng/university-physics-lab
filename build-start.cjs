// Generate a small, navigable first view from the same model registry as the app.
const vm=require('node:vm');
module.exports=function(read){
 const window={PHYSICS_MODELS:[],PhysicsEnglish:{}};
 const context=vm.createContext({window});
 for(const f of ['models/upper.js','models/waves-thermal.js','models/modern.js','language-models.js'])vm.runInContext(read(f),context);
 const rows=window.PHYSICS_MODELS.map(m=>[m.id,m.title,window.PhysicsEnglishModels[m.id]?.title||m.title]);
 if(rows.length!==48)throw Error('Incomplete first view');
 const source=read('first-view.js').replace('/*MODELS*/[]',()=>JSON.stringify(rows).replace(/</g,'\\u003c'));
 return '<script>'+source+'</script>';
};

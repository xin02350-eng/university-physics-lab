const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..');
const out=process.env.PHYSICS_REPORT_DIR||path.join(root,'test-results');fs.mkdirSync(out,{recursive:true});
const pw=require(process.env.PHYSICS_PLAYWRIGHT_MODULE||'playwright');
const chrome=process.env.PHYSICS_CHROME_EXECUTABLE;
const edge=process.env.PHYSICS_EDGE_EXECUTABLE;
const base=process.env.PHYSICS_TEST_URL||'http://127.0.0.1:50870/';
module.exports={root,out,base,pw,chrome,edge};

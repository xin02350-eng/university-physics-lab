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

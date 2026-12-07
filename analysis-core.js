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

import {Color} from 'three';

// Mathematical captions belong to exported figures as well as the live viewer.
// Compose a separate margin; never cover the plotted data or change its scale.
export function scientificCapture(source,host){
 if(!source||!host)return source;
 let report;try{report=JSON.parse(host.dataset.probabilityCoordinates||host.dataset.relativityCoordinates||'null')}catch{return source}
 if(!report||report.kind!==host.dataset.asset||!report.legendRows?.length)return source;
 const w=source.width,scale=w/1600,font=Math.max(11,Math.round(18*scale)),pad=Math.max(12,Math.round(30*scale)),lineHeight=Math.ceil(font*1.55);
 const out=document.createElement('canvas'),ctx=out.getContext('2d');ctx.font=`${font}px Segoe UI,Microsoft YaHei,sans-serif`;
 const lines=[];const available=w-2*pad;
 const rows=[...report.legendRows];if(report.depthIsIllustrative)rows.push(report.locale==='en'?'Surface depth is illustrative extrusion, not a second position coordinate.':'曲面纵深仅作延展显示，不表示第二个位置坐标。');
 for(const row of rows){let line='';for(const part of String(row).split(/(\s+)/)){if(ctx.measureText(line+part).width<=available){line+=part;continue;}if(line.trim()){lines.push(line.trim());line='';}if(ctx.measureText(part).width<=available){line=part;continue;}for(const char of part){if(ctx.measureText(line+char).width>available&&line){lines.push(line);line='';}line+=char;}}if(line.trim())lines.push(line.trim());}
 const phaseHeight=report.phaseLegend?Math.ceil(font*2.4):0,height=pad*2+lines.length*lineHeight+phaseHeight;
 out.width=w;out.height=source.height+height;ctx.drawImage(source,0,0);
 ctx.fillStyle='#f1f3ed';ctx.fillRect(0,source.height,w,height);ctx.fillStyle='#b8c6bc';ctx.fillRect(0,source.height,w,Math.max(1,scale));
 ctx.font=`${font}px Segoe UI,Microsoft YaHei,sans-serif`;ctx.textBaseline='top';ctx.fillStyle='#29473f';
 lines.forEach((line,i)=>ctx.fillText(line,pad,source.height+pad+i*lineHeight));
 if(report.phaseLegend){
  const y=source.height+pad+lines.length*lineHeight+Math.round(10*scale),en=report.locale==='en',label=en?'Hue = arg ψ':'色相 = arg ψ';
  ctx.fillText(label,pad,y);const x=pad+Math.ceil(ctx.measureText(label).width)+pad,bw=Math.max(100,w-x-pad),bh=Math.max(5,Math.round(9*scale)),color=new Color();
  for(let i=0;i<180;i++){ctx.fillStyle=color.setHSL(i/179,.64,.39).getStyle();ctx.fillRect(x+bw*i/180,y,bw/180+1,bh);}
  ctx.fillStyle='#29473f';ctx.textAlign='center';['0','π/2','π','3π/2','2π'].forEach((s,i)=>ctx.fillText(s,x+bw*i/4,y+bh+Math.max(3,5*scale)));ctx.textAlign='left';
 }
 out.dataset.scientificCaption=report.kind;out.dataset.scientificSourceHeight=String(source.height);return out;
}

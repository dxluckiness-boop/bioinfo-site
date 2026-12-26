'use strict';
const ExtraCharts=(()=>{
 // Accurate regularized incomplete beta & Welch's t-test two-tailed p-value.
 function lgamma(z){
  const g=7,p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(z<0.5)return Math.log(Math.PI/Math.sin(Math.PI*z))-lgamma(1-z);
  z-=1;let x=p[0];for(let i=1;i<g+2;i++)x+=p[i]/(z+i);
  const t=z+g+0.5;return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x)
 }
 function betacf(a,b,x){
  let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;
  if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;
  for(let m=1;m<=120;m++){
   let m2=2*m,aa=m*(b-m)*x/((qam+m2)*(a+m2));
   d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;
   aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
   d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;
   const del=d*c;h*=del;if(Math.abs(del-1)<3e-10)break
  }
  return h
 }
 function betai(a,b,x){
  if(x<=0)return 0;if(x>=1)return 1;
  const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b
 }
 function welchP(a,b){
  if(a.length<2||b.length<2)return null;
  const mean=v=>v.reduce((s,x)=>s+x,0)/v.length;
  const vari=(v,m)=>v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1);
  const m1=mean(a),m2=mean(b),v1=vari(a,m1),v2=vari(b,m2);
  const se=Math.sqrt(v1/a.length+v2/b.length);
  if(se===0)return m1===m2?1:0;
  const t=Math.abs(m1-m2)/se;
  const num=(v1/a.length+v2/b.length)**2;
  const den=(v1/a.length)**2/(a.length-1)+(v2/b.length)**2/(b.length-1);
  const df=den>0?num/den:Math.min(a.length,b.length)-1;
  return Math.min(1,Math.max(0,betai(df/2,0.5,df/(df+t*t))))
 }
 function quantile(sorted,q){
  const n=sorted.length;if(!n)return 0;if(n===1)return sorted[0];
  const pos=(n-1)*q,lo=Math.floor(pos),hi=Math.ceil(pos);
  return sorted[lo]+(sorted[hi]-sorted[lo])*(pos-lo)
 }
 function fmtP(p){
  if(p==null||!Number.isFinite(p))return '';
  if(p<0.001)return '<0.001';
  return p<0.01?p.toFixed(4):p.toFixed(3)
 }
 function stars(p){
  if(p==null)return '';
  return p<0.001?'***':p<0.01?'**':p<0.05?'*':'ns'
 }
 function createCanvas(font){
  const ctx=document.createElement('canvas').getContext('2d');
  return (str,size)=>{ctx.font=size+'px "'+font+'", Microsoft YaHei, sans-serif';return ctx.measureText(str).width}
 }
 function niceRange(lo,hi,steps=5){
  if(lo===hi){lo-=1;hi+=1}
  const span=hi-lo,raw=span/steps,mag=10**Math.floor(Math.log10(raw));
  const step=[1,2,2.5,5,10].find(v=>v*mag>=raw)*mag;
  const min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step;
  const arr=[];for(let v=min;v<=max+step*1e-6;v+=step)arr.push(+v.toPrecision(8));
  return {min,max,ticks:arr}
 }

 // ---- 16: Multi-curve ROC ----
 function rocSample(){
  const lines=['Label,AKT1,EGFR,STAT3,Combined_Model'];
  for(let i=0;i<80;i++){
   const y=i<40?0:1;
   const n1=Math.sin(i*17.3)*.55+Math.cos(i*7.1)*.45;
   const n2=Math.cos(i*13.7)*.65+Math.sin(i*5.9)*.5;
   const n3=Math.sin(i*23.1)*.75+Math.cos(i*3.7)*.55;
   const s1=(y?0.72:0.34)+n1*0.44;
   const s2=(y?0.66:0.38)+n2*0.48;
   const s3=(y?0.60:0.42)+n3*0.52;
   const s4=(y?0.80:0.28)+(n1*0.30+n2*0.24);
   lines.push([y,s1.toFixed(3),s2.toFixed(3),s3.toFixed(3),s4.toFixed(3)].join(','))
  }
  return lines.join('\n')
 }
 function readRoc(head,norm,table,num){
  const col=(...keys)=>norm.findIndex(s=>keys.includes(s));
  const fprIdx=col('fpr','1specificity','falsepositiverate','specificity','spec');
  const tprIdx=col('tpr','sensitivity','sens','truepositiverate');
  if(fprIdx>=0&&tprIdx>=0){
   const mIdx=col('model','name','marker','group','gene','feature','变量','模型');
   const isSpec=norm[fprIdx].startsWith('spec');
   const map=new Map();
   table.forEach((r,i)=>{
    if(r.length!==head.length)invalid('第 '+(i+2)+' 行列数不符');
    const name=mIdx>=0&&r[mIdx]?r[mIdx]:'Model';
    let x=num(r[fprIdx],i),y=num(r[tprIdx],i);
    if(x>1||y>1){x/=100;y/=100}
    if(isSpec)x=1-x;
    if(x<0||x>1||y<0||y>1)invalid('第 '+(i+2)+' 行坐标需在 0–1 或 0–100 之间');
    if(!map.has(name))map.set(name,[]);
    map.get(name).push([x,y])
   });
   if(map.size>6)invalid('ROC 曲线最多支持 6 条模型曲线');
   const series=[...map.entries()].map(([name,pts])=>({name,precomputed:true,pts}));
   return Object.assign(series,{head,table,kind:'precomputed',pLabel:'',valueName:'AUC'})
  }
  const yIdx=col('label','group','outcome','status','class','y','target','分组','结局');
  const labelCol=yIdx>=0?yIdx:0;
  if(head.length<2||head.length>7)invalid('ROC 支持 1 列二分类标签 + 1–6 列预测指标（或 Model,FPR,TPR 表）');
  const labels=table.map((r,i)=>{
   if(r.length!==head.length)invalid('第 '+(i+2)+' 行列数不符');
   const v=r[labelCol];if(!v)invalid('第 '+(i+2)+' 行标签不能为空');return v
  });
  const uniq=[...new Set(labels)];
  if(uniq.length!==2)invalid('标签列需要且仅能包含 2 个类别（例如 0 和 1）');
  const posKey=uniq.find(v=>/^(1|case|disease|pos|positive|yes|true|tumor|患病|阳性)$/i.test(v))??uniq[1];
  const yBin=labels.map(v=>v===posKey?1:0);
  const pos=yBin.filter(Boolean).length,neg=yBin.length-pos;
  if(pos<2||neg<2)invalid('阳性和阴性样本各至少需要 2 例');
  const series=[];
  for(let j=0;j<head.length;j++){
   if(j===labelCol)continue;
   const vals=table.map((r,i)=>num(r[j],i));
   series.push({name:head[j],precomputed:false,y:yBin,vals,pos,neg})
  }
  return Object.assign(series,{head,table,kind:'raw',posKey,pLabel:'',valueName:'AUC'})
 }
 function computeRocCurve(item,autoDir){
  if(item.precomputed){
   const pts=[[0,0],...item.pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),[1,1]];
   let auc=0,bestJ=-1,best=[0,0];
   for(let i=1;i<pts.length;i++)auc+=0.5*(pts[i][0]-pts[i-1][0])*(pts[i][1]+pts[i-1][1]);
   for(const p of pts){const j=p[1]-p[0];if(j>bestJ){bestJ=j;best=p}}
   return {name:item.name,pts,auc,ci:null,best,inverted:false}
  }
  function build(sign){
   const pairs=item.vals.map((v,i)=>[v*sign,item.y[i]]).sort((a,b)=>b[0]-a[0]);
   const pts=[[0,0]];let tp=0,fp=0;
   for(let i=0;i<pairs.length;){
    const s=pairs[i][0];
    while(i<pairs.length&&pairs[i][0]===s){if(pairs[i][1])tp++;else fp++;i++}
    pts.push([fp/item.neg,tp/item.pos,s*sign])
   }
   let auc=0,bestJ=-1,best=[0,0,0];
   for(let i=1;i<pts.length;i++)auc+=0.5*(pts[i][0]-pts[i-1][0])*(pts[i][1]+pts[i-1][1]);
   for(const p of pts){const j=p[1]-p[0];if(j>bestJ){bestJ=j;best=p}}
   return {pts,auc,best}
  }
  let res=build(1),inverted=false;
  if(autoDir&&res.auc<0.5){res=build(-1);inverted=true}
  const a=res.auc,q1=a/(2-a),q2=2*a*a/(1+a);
  const v=(a*(1-a)+(item.pos-1)*(q1-a*a)+(item.neg-1)*(q2-a*a))/(item.pos*item.neg);
  const se=Math.sqrt(Math.max(0,v));
  const ci=[Math.max(0,a-1.96*se),Math.min(1,a+1.96*se)];
  return {name:item.name+(inverted?' (inv)':''),pts:res.pts,auc:a,ci,best:res.best,inverted}
 }
 function drawRoc(rows,c){
  const W=c.w*72,H=c.h*72,ink='#1c2027',axisColor='#393f49';
  const top=c.title?c.titleSize+22:16,L=54,R=W-22,B=H-44;
  const size=Math.min(R-L,B-top);
  if(size<120)invalid('请增加画布尺寸');
  const x0=L+(R-L-size)/2,y0=top+(B-top-size)/2;
  const px=v=>x0+v*size,py=v=>y0+(1-v)*size;
  const measure=createCanvas(c.font);
  let s='',notes=[];
  const txt=(x,y,v,f=c.term,anchor='middle',color=ink,bold=false,angle=0)=>{
   s+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+f+'" fill="'+color+'" font-weight="'+(bold?'bold':'normal')+'"'+(angle?' transform="rotate('+angle+' '+x+' '+y+')"':'')+'>'+esc(v)+'</text>'
  };
  if(c.title)txt(W/2,c.titleSize+6,c.title,c.titleSize,'middle',ink,true);
  for(let i=0;i<=5;i++){
   const v=i*0.2,x=px(v),y=py(v);
   if(c.grid){
    s+='<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+(y0+size)+'" stroke="#e4e8ef" stroke-width=".6"/>';
    s+='<line x1="'+x0+'" y1="'+y+'" x2="'+(x0+size)+'" y2="'+y+'" stroke="#e4e8ef" stroke-width=".6"/>';
   }
   txt(x,y0+size+14,v.toFixed(1),c.xt);
   txt(x0-7,y+c.y*.34,v.toFixed(1),c.y,'end')
  }
  s+='<line x1="'+px(0)+'" y1="'+py(0)+'" x2="'+px(1)+'" y2="'+py(1)+'" stroke="#96a0ae" stroke-width="1" stroke-dasharray="4 3"/>';
  if(c.frame)s+='<rect x="'+x0+'" y="'+y0+'" width="'+size+'" height="'+size+'" fill="none" stroke="'+axisColor+'" stroke-width=".9"/>';
  else s+='<path d="M'+x0+' '+y0+'V'+(y0+size)+'H'+(x0+size)+'" fill="none" stroke="'+axisColor+'" stroke-width=".9"/>';
  txt(x0+size/2,y0+size+31,c.axis||'1 − Specificity (False Positive Rate)',c.x,'middle',ink,true);
  txt(x0-36,y0+size/2,'Sensitivity (True Positive Rate)',c.x,'middle',ink,true,-90);
  const curves=rows.map((item,i)=>({...computeRocCurve(item,c.rocAutoDir!==false),color:c.colors[i%c.colors.length]}));
  curves.forEach(k=>{
   const d='M'+k.pts.map(p=>px(p[0]).toFixed(2)+' '+py(p[1]).toFixed(2)).join('L');
   s+='<path d="'+d+'" fill="none" stroke="'+k.color+'" stroke-width="'+c.edge+'" stroke-linejoin="round" stroke-linecap="round"><title>'+esc(k.name+' AUC='+k.auc.toFixed(3))+'</title></path>';
   if(c.values){
    s+='<circle cx="'+px(k.best[0])+'" cy="'+py(k.best[1])+'" r="'+(c.radius*.55)+'" fill="'+k.color+'" stroke="#ffffff" stroke-width="1"><title>'+esc(k.name+' Youden cut-off: Sens='+k.best[1].toFixed(2)+' Spec='+(1-k.best[0]).toFixed(2))+'</title></circle>';
   }
  });
  const legLines=curves.map(k=>k.name+' (AUC = '+k.auc.toFixed(3)+(k.ci&&c.rocCI!==false?', 95% CI: '+k.ci[0].toFixed(2)+'–'+k.ci[1].toFixed(2):'')+')');
  const maxW=Math.max(...legLines.map(v=>measure(v,c.legend)))+26;
  const lineH=Math.max(c.legend*1.5,13),boxH=curves.length*lineH+12,boxW=Math.min(size-12,maxW+12);
  const lx=x0+size-boxW-8,ly=y0+size-boxH-8;
  s+='<rect x="'+lx+'" y="'+ly+'" width="'+boxW+'" height="'+boxH+'" rx="4" fill="#ffffff" fill-opacity=".92" stroke="#d5dde8" stroke-width=".7"/>';
  curves.forEach((k,i)=>{
   const yy=ly+10+i*lineH+lineH/2-4;
   s+='<line x1="'+(lx+8)+'" y1="'+yy+'" x2="'+(lx+22)+'" y2="'+yy+'" stroke="'+k.color+'" stroke-width="'+Math.max(1.6,c.edge)+'"/>';
   txt(lx+27,yy+c.legend*.34,legLines[i],c.legend,'start',ink,false)
  });
  if(rows.kind==='raw')notes.push('正向类别：'+rows.posKey+'（阳性 '+rows[0].pos+' / 阴性 '+rows[0].neg+'）');
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="img" aria-label="'+esc(c.title||'ROC curve')+'"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes}
 }

 // ---- 17: Clinical / Bioinfo Forest Plot ----
 function forestSample(){
  return [
   'Factor,HR,Lower,Upper,Pvalue',
   'Age (>60 vs ≤60),1.42,1.05,1.93,0.023',
   'Stage (III–IV vs I–II),2.38,1.62,3.49,0.0001',
   'AKT1 expression,1.76,1.24,2.50,0.0016',
   'EGFR expression,1.58,1.11,2.25,0.011',
   'IL6 expression,1.31,0.94,1.82,0.108',
   'STAT3 expression,1.65,1.18,2.31,0.0034',
   'CASP3 expression,0.64,0.46,0.89,0.008',
   'ESR1 expression,0.72,0.52,0.99,0.044',
   'Combined Risk Score,2.85,1.94,4.18,0.00002'
  ].join('\n')
 }
 function readForest(head,norm,table,num){
  const col=(...keys)=>norm.findIndex(s=>keys.includes(s));
  const fIdx=col('factor','variable','name','feature','term','gene','因素','变量','指标');
  const eIdx=col('or','hr','effect','estimate','beta','smd','rr','值','效应值');
  const lIdx=col('lower','cilow','lci','lower95','low','ci95low','下限');
  const uIdx=col('upper','cihigh','uci','upper95','high','ci95high','上限');
  const pIdx=col('pvalue','p','padj','padjust','fdr','qvalue','p值');
  const nameCol=fIdx>=0?fIdx:0,estCol=eIdx>=0?eIdx:1,loCol=lIdx>=0?lIdx:2,hiCol=uIdx>=0?uIdx:3;
  if(head.length<4||table.length>40)invalid('森林图需要至少 4 列（Factor, HR/OR, Lower, Upper，可选 Pvalue），最多 40 行');
  const data=table.map((r,i)=>{
   if(r.length!==head.length)invalid('第 '+(i+2)+' 行列数不符');
   const name=r[nameCol];if(!name)invalid('第 '+(i+2)+' 行变量名不能为空');
   const est=num(r[estCol],i),lo=num(r[loCol],i),hi=num(r[hiCol],i);
   if(lo>est||hi<est||lo>hi)invalid('第 '+(i+2)+' 行需满足 Lower ≤ 效应值 ≤ Upper');
   const p=pIdx>=0&&r[pIdx]!==''?num(r[pIdx],i):null;
   if(p!==null&&(p<0||p>1))invalid('第 '+(i+2)+' 行 P 值应在 0–1 之间');
   return {name,est,lo,hi,p}
  });
  const ratio=data.every(d=>d.lo>0&&d.est>0&&d.hi>0);
  return Object.assign(data,{head,table,estName:head[estCol]||'OR',hasP:pIdx>=0,ratio,pLabel:pIdx>=0?head[pIdx]:'',valueName:head[estCol]||'OR'})
 }
 function drawForest(rows,c){
  const W=c.w*72,H=c.h*72,ink='#1c2027',axisColor='#393f49';
  const useLog=rows.ratio&&c.forestLog!==false;
  const refVal=rows.ratio?1:0;
  const top=c.title?c.titleSize+22:16,headH=22,bottom=H-38;
  const rowH=(bottom-(top+headH))/rows.length;
  if(rowH<13)invalid('行数较多，请增加画布高度');
  const measure=createCanvas(c.font);
  const dec=Math.max(1,Math.min(4,Number.isInteger(c.dec)?c.dec:2));
  const ciStr=d=>d.est.toFixed(dec)+' ('+d.lo.toFixed(dec)+'–'+d.hi.toFixed(dec)+')';
  const leftW=Math.min(W*.34,Math.max(92,...rows.map(d=>measure(d.name,c.term)+18)));
  const ciW=Math.max(96,...rows.map(d=>measure(ciStr(d),c.num)+18));
  const pW=rows.hasP?54:0;
  const plotL=14+leftW+8,plotR=W-14-pW-ciW-10;
  if(plotR-plotL<95)invalid('请增加画布宽度以容纳森林图与数值列');
  let s='',notes=[];
  const txt=(x,y,v,f=c.term,anchor='start',color=ink,bold=false)=>{
   s+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+f+'" fill="'+color+'" font-weight="'+(bold?'bold':'normal')+'">'+esc(v)+'</text>'
  };
  if(c.title)txt(W/2,c.titleSize+6,c.title,c.titleSize,'middle',ink,true);
  const toScale=v=>useLog?Math.log10(v):v;
  const loRaw=Math.min(refVal,...rows.map(d=>d.lo)),hiRaw=Math.max(refVal,...rows.map(d=>d.hi));
  let sMin=toScale(loRaw),sMax=toScale(hiRaw);
  const pad=(sMax-sMin||1)*0.12;sMin-=pad;sMax+=pad;
  const px=v=>plotL+(toScale(v)-sMin)/(sMax-sMin)*(plotR-plotL);
  // Header & three-line table borders
  const yHead=top+headH-7;
  s+='<line x1="12" y1="'+top+'" x2="'+(W-12)+'" y2="'+top+'" stroke="'+ink+'" stroke-width="1.2"/>';
  s+='<line x1="12" y1="'+(top+headH)+'" x2="'+(W-12)+'" y2="'+(top+headH)+'" stroke="'+ink+'" stroke-width=".75"/>';
  s+='<line x1="12" y1="'+bottom+'" x2="'+(W-12)+'" y2="'+bottom+'" stroke="'+ink+'" stroke-width="1.2"/>';
  txt(16,yHead,'Variable',c.legend,'start',ink,true);
  txt((plotL+plotR)/2,yHead,c.axis||(rows.estName+' (95% CI)'),c.legend,'middle',ink,true);
  txt(plotR+12,yHead,rows.estName+' (95% CI)',c.legend,'start',ink,true);
  if(rows.hasP)txt(W-16,yHead,'P value',c.legend,'end',ink,true);
  // Reference line
  const rx=px(refVal);
  s+='<line x1="'+rx+'" y1="'+(top+headH)+'" x2="'+rx+'" y2="'+bottom+'" stroke="#636d7c" stroke-width=".9" stroke-dasharray="3 3"/>';
  const sq=Math.min(c.radius,rowH*.34);
  rows.forEach((d,i)=>{
   const y0=top+headH+i*rowH,ym=y0+rowH/2;
   if(c.grid&&i%2===1)s+='<rect x="12" y="'+y0+'" width="'+(W-24)+'" height="'+rowH+'" fill="#f6f8fb"/>';
   const sig=d.p==null?(d.lo>refVal||d.hi<refVal):d.p<c.cut;
   const col=!sig?'#7b8696':d.est>=refVal?c.low:c.high;
   txt(16,ym+c.term*.34,d.name,c.term,'start',ink,false);
   const x1=px(d.lo),x2=px(d.hi),xm=px(d.est);
   s+='<line x1="'+x1+'" y1="'+ym+'" x2="'+x2+'" y2="'+ym+'" stroke="'+col+'" stroke-width="1.35"/>';
   s+='<line x1="'+x1+'" y1="'+(ym-3)+'" x2="'+x1+'" y2="'+(ym+3)+'" stroke="'+col+'" stroke-width="1.1"/>';
   s+='<line x1="'+x2+'" y1="'+(ym-3)+'" x2="'+x2+'" y2="'+(ym+3)+'" stroke="'+col+'" stroke-width="1.1"/>';
   s+='<rect x="'+(xm-sq)+'" y="'+(ym-sq)+'" width="'+(sq*2)+'" height="'+(sq*2)+'" fill="'+col+'" stroke="#ffffff" stroke-width=".5"><title>'+esc(d.name+': '+ciStr(d)+(d.p!=null?' · P='+fmtP(d.p):''))+'</title></rect>';
   txt(plotR+12,ym+c.num*.34,ciStr(d),c.num,'start',ink,false);
   if(rows.hasP)txt(W-16,ym+c.num*.34,fmtP(d.p),c.num,'end',sig?col:ink,sig)
  });
  // Axis ticks
  let ticks=[];
  if(useLog){
   const cand=[0.1,0.2,0.25,0.5,0.75,1,1.5,2,3,4,5,8,10,20,50];
   ticks=cand.filter(v=>toScale(v)>=sMin&&toScale(v)<=sMax);
   if(ticks.length<3)ticks=[loRaw,refVal,hiRaw]
  }else ticks=niceRange(sMin,sMax,4).ticks.filter(v=>v>=sMin&&v<=sMax);
  ticks.forEach(v=>{
   const x=px(v);
   s+='<line x1="'+x+'" y1="'+bottom+'" x2="'+x+'" y2="'+(bottom+4)+'" stroke="'+axisColor+'" stroke-width=".8"/>';
   txt(x,bottom+14,String(+v.toPrecision(3)),c.xt,'middle',ink,false)
  });
  txt((plotL+plotR)/2,H-7,useLog?(rows.estName+' (log scale)'):rows.estName,c.x,'middle',ink,true);
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="img" aria-label="'+esc(c.title||'Forest plot')+'"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes}
 }

 // ---- 18: Group Expression Boxplot ----
 function boxSample(){
  const groups=[
   ['Control',4.12,4.45,3.88,4.62,4.25,3.95,4.51,4.33,4.08,4.41,4.19,4.36],
   ['Model',7.85,8.22,7.41,8.65,7.92,8.11,7.58,8.48,7.74,8.05,8.31,7.66],
   ['Low_Dose',6.52,6.88,6.14,7.05,6.41,6.72,6.28,6.91,6.59,6.35,6.78,6.46],
   ['High_Dose',5.02,5.38,4.76,5.55,4.91,5.24,4.85,5.42,5.11,4.96,5.29,5.08]
  ];
  const header=groups.map(g=>g[0]).join(',');
  const rows=Array.from({length:12},(_,i)=>groups.map(g=>g[i+1].toFixed(2)).join(','));
  return header+'\n'+rows.join('\n')
 }
 function readBox(head,norm,table,num){
  const isLong=head.length===2&&['group','category','class','type','分组','组别'].includes(norm[0])&&['value','expr','expression','score','level','数值','表达量'].includes(norm[1]);
  const map=new Map();
  if(isLong){
   table.forEach((r,i)=>{
    if(r.length!==2)invalid('第 '+(i+2)+' 行列数不符');
    const g=r[0];if(!g)invalid('第 '+(i+2)+' 行组名不能为空');
    if(/^(?:NA|NaN|N\/A)?$/i.test(r[1]))return;
    const v=num(r[1],i);
    if(!map.has(g))map.set(g,[]);
    map.get(g).push(v)
   })
  }else{
   if(head.length<2||head.length>8)invalid('宽表格式支持 2–8 组（每列一组），或使用 Group,Value 两列长表');
   head.forEach(g=>map.set(g,[]));
   table.forEach((r,i)=>{
    if(r.length>head.length)invalid('第 '+(i+2)+' 行列数超出表头');
    head.forEach((g,j)=>{
     const cell=r[j]??'';
     if(/^(?:NA|NaN|N\/A)?$/i.test(cell))return;
     map.get(g).push(num(cell,i))
    })
   })
  }
  const groups=[...map.entries()].map(([name,vals])=>({name,vals})).filter(g=>g.vals.length);
  if(groups.length<2||groups.length>8)invalid('请提供 2–8 个非空分组');
  if(groups.some(g=>g.vals.length<2))invalid('每组至少需要 2 个有效数值');
  return Object.assign(groups,{head,table,pLabel:'',valueName:isLong?head[1]:'Expression'})
 }
 function drawBox(groups,c){
  const W=c.w*72,H=c.h*72,ink='#1c2027',axisColor='#393f49';
  const top=c.title?c.titleSize+22:16,L=56,R=W-22,B=H-46;
  const allVals=groups.flatMap(g=>g.vals);
  const vMin=Math.min(...allVals),vMax=Math.max(...allVals);
  const comps=[];
  if(c.boxStats!==false){
   for(let i=1;i<groups.length;i++){
    const p=welchP(groups[0].vals,groups[i].vals);
    if(p!=null)comps.push({a:0,b:i,p})
   }
  }
  const extraHead=comps.length?(vMax-vMin||1)*(0.12+0.11*comps.length):(vMax-vMin||1)*0.08;
  const range=niceRange(vMin-(vMax-vMin||1)*0.06,vMax+extraHead,5);
  const py=v=>B-(v-range.min)/(range.max-range.min)*(B-top);
  const step=(R-L)/groups.length,bw=Math.min(step*c.bar,58);
  let s='',notes=[];
  const txt=(x,y,v,f=c.term,anchor='middle',color=ink,bold=false,angle=0)=>{
   s+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+f+'" fill="'+color+'" font-weight="'+(bold?'bold':'normal')+'"'+(angle?' transform="rotate('+angle+' '+x+' '+y+')"':'')+'>'+esc(v)+'</text>'
  };
  if(c.title)txt(W/2,c.titleSize+6,c.title,c.titleSize,'middle',ink,true);
  range.ticks.forEach(v=>{
   const y=py(v);
   if(c.grid)s+='<line x1="'+L+'" y1="'+y+'" x2="'+R+'" y2="'+y+'" stroke="#e4e8ef" stroke-width=".6"/>';
   txt(L-7,y+c.y*.34,String(+v.toPrecision(4)),c.y,'end')
  });
  if(c.frame)s+='<rect x="'+L+'" y="'+top+'" width="'+(R-L)+'" height="'+(B-top)+'" fill="none" stroke="'+axisColor+'" stroke-width=".9"/>';
  else s+='<path d="M'+L+' '+top+'V'+B+'H'+R+'" fill="none" stroke="'+axisColor+'" stroke-width=".9"/>';
  txt(14,(top+B)/2,c.axis||groups.valueName||'Expression level',c.x,'middle',ink,true,-90);
  const tops=[];
  groups.forEach((g,i)=>{
   const cx=L+(i+.5)*step,col=c.colors[i%c.colors.length];
   const sorted=g.vals.slice().sort((a,b)=>a-b);
   const q1=quantile(sorted,0.25),med=quantile(sorted,0.5),q3=quantile(sorted,0.75),iqr=q3-q1;
   const wLo=sorted.find(v=>v>=q1-1.5*iqr)??sorted[0];
   const wHi=[...sorted].reverse().find(v=>v<=q3+1.5*iqr)??sorted.at(-1);
   const mean=sorted.reduce((a,b)=>a+b,0)/sorted.length;
   tops.push(Math.max(wHi,sorted.at(-1)));
   // Whiskers
   s+='<line x1="'+cx+'" y1="'+py(q3)+'" x2="'+cx+'" y2="'+py(wHi)+'" stroke="'+col+'" stroke-width="1.1"/>';
   s+='<line x1="'+cx+'" y1="'+py(q1)+'" x2="'+cx+'" y2="'+py(wLo)+'" stroke="'+col+'" stroke-width="1.1"/>';
   s+='<line x1="'+(cx-bw*.26)+'" y1="'+py(wHi)+'" x2="'+(cx+bw*.26)+'" y2="'+py(wHi)+'" stroke="'+col+'" stroke-width="1.1"/>';
   s+='<line x1="'+(cx-bw*.26)+'" y1="'+py(wLo)+'" x2="'+(cx+bw*.26)+'" y2="'+py(wLo)+'" stroke="'+col+'" stroke-width="1.1"/>';
   // Box
   s+='<rect x="'+(cx-bw/2)+'" y="'+py(q3)+'" width="'+bw+'" height="'+Math.max(1,py(q1)-py(q3))+'" fill="'+col+'" fill-opacity="'+c.opacity+'" stroke="'+col+'" stroke-width="1.2"><title>'+esc(g.name+' n='+sorted.length+' median='+med.toFixed(2))+'</title></rect>';
   s+='<line x1="'+(cx-bw/2)+'" y1="'+py(med)+'" x2="'+(cx+bw/2)+'" y2="'+py(med)+'" stroke="'+ink+'" stroke-width="1.5"/>';
   // Deterministic jittered points
   if(c.boxPoints!==false){
    g.vals.forEach((v,j)=>{
     const jitter=((Math.sin(i*31+j*12.9898)*43758.5453)%1-0.5)*bw*0.58;
     s+='<circle cx="'+(cx+jitter)+'" cy="'+py(v)+'" r="'+(c.radius*.42)+'" fill="'+col+'" stroke="#ffffff" stroke-width=".45" opacity=".88"><title>'+esc(g.name+': '+v)+'</title></circle>';
    })
   }
   // Mean diamond
   const my=py(mean);
   s+='<path d="M'+cx+' '+(my-3)+'L'+(cx+3)+' '+my+'L'+cx+' '+(my+3)+'L'+(cx-3)+' '+my+'Z" fill="#ffffff" stroke="'+ink+'" stroke-width=".9"/>';
   txt(cx,B+15,g.name,c.term,'middle',ink,false);
   if(c.values)txt(cx,B+27,'n='+sorted.length,Math.max(6,c.num-1),'middle','#60718c',false)
  });
  // Welch t-test comparison brackets vs first group
  if(comps.length){
   const baseY=py(Math.max(...tops))-10;
   const gap=Math.max(15,c.num+9);
   comps.forEach((cp,k)=>{
    const x1=L+(cp.a+.5)*step,x2=L+(cp.b+.5)*step,y=Math.max(top+12,baseY-k*gap);
    s+='<path d="M'+x1+' '+(y+4)+'V'+y+'H'+x2+'V'+(y+4)+'" fill="none" stroke="'+axisColor+'" stroke-width=".8"/>';
    const label=c.boxExactP?'p='+fmtP(cp.p):stars(cp.p);
    txt((x1+x2)/2,y-3,label,c.num,'middle',cp.p<0.05?ink:'#6c7788',cp.p<0.05)
   });
   notes.push('显著性按 Welch 双尾 t 检验与首组对照（* p<0.05, ** p<0.01, *** p<0.001）')
  }
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="img" aria-label="'+esc(c.title||'Boxplot')+'"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes}
 }

 return {
  sample:mode=>mode===16?rocSample():mode===17?forestSample():boxSample(),
  read:(mode,head,norm,table,num)=>mode===16?readRoc(head,norm,table,num):mode===17?readForest(head,norm,table,num):readBox(head,norm,table,num),
  chart:(mode,rows,c)=>mode===16?drawRoc(rows,c):mode===17?drawForest(rows,c):drawBox(rows,c)
 }
})();

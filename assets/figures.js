// Native SVG geometry in typographic points. Export uses the same drawing.
function figure(rows,c,mode){
 if(mode>=16&&mode<=18)return ExtraCharts.chart(mode,rows,c);
 if(mode===15)return DockHeat.chart(rows,c);
 if(mode===4)return Venn.chart(rows,c);
 const W=c.w*72,H=c.h*72, ink='#1c2027',a=c.colors,groups=['BP','CC','MF'],title=c.title;
 const top=title?c.titleSize+23:16, bottom=H-39;
 let s='',notes=[];
 const fmt=v=>v===0?'0':Math.abs(v)<.001?Number(v.toPrecision(2)).toExponential():String(+v.toPrecision(3));
 const txt=(x,y,v,f=c.term,anchor='middle',color=ink,bold=false,angle=0)=>{
  s+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+f+'" fill="'+color+'"'+(bold?' font-weight="bold"':'')+(angle?' transform="rotate('+angle+' '+x+' '+y+')"':'')+'>'+esc(v)+'</text>'
 };
 const line=(x,y,u,v,color='#d8dde5',width=.5,dash='')=>{s+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'};
 const rect=(x,y,w,h,fill,stroke='none',width=.55)=>{s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'};
 const dot=(x,y,r,fill,tip='',op=1,stroke='none')=>{s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" opacity="'+op+'" stroke="'+stroke+'" stroke-width=".45"><title>'+esc(tip)+'</title></circle>'};
 const path=(d,fill,stroke='none',w=.5,op=1)=>{s+='<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+op+'"/>'};
 const ctx=document.createElement('canvas').getContext('2d');
 function width(str,size=c.term){ctx.font=size+'px '+c.font;return ctx.measureText(str).width}
 function fit(str,max,size=c.term){
  if(width(str,size)<=max)return str;
  notes.push('长标签已省略，可增大图宽或减小字号');
  let v=str.slice(0,160);while(v.length&&width(v+'…',size)>max)v=v.slice(0,-1);return v+'…'
 }
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 const ramp=(x,y,h,lo,hi,start,end,label)=>{
  s+='<defs><linearGradient id="scale" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="'+start+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient></defs>';
  txt(x,y-9,label,c.legend,'start',ink,true);rect(x,y,9,h,'url(#scale)');
  for(let i=0;i<5;i++)txt(x+14,y+h*i/4+2.5,fmt(lo+(hi-lo)*i/4),c.legend,'start')
 };
 const ticks=max=>{
  if(c.ticks.trim()){
   const entries=c.ticks.split(/[,，]/),arr=entries.map(Number);
   if(entries.some(v=>!v.trim())||arr.length<2||arr.length>25||arr.some((v,i)=>!Number.isFinite(v)||v<0||(i&&v<=arr[i-1])))invalid('刻度需按升序输入 2–25 个非负数');
   if(arr.at(-1)<max)notes.push('最大刻度小于数据上限，已保留完整数据范围');
   return arr
  }
  const k=10**Math.floor(Math.log10(max/5)),step=[1,2,2.5,5,10].find(v=>v*k>=max/5)*k;
  return Array.from({length:Math.ceil(max/step)+1},(_,i)=>step*i)
 };
 txt(W/2,c.titleSize+7,fit(title,W-25,c.titleSize),c.titleSize,'middle',ink,true);
 const sort=(list)=>[...list].sort((a,b)=>c.sort==='原始顺序'?0:c.sort==='Count 降序'?b.n-a.n:a.p-b.p).slice(0,c.limit);
 const byGroup=mode===9?[...new Set(rows.map(v=>v.group))]:groups;
 const grouped=[0,6,7,9].includes(mode)&&rows[0].group;
 if(mode===9&&byGroup.length>6)invalid('最多支持 6 个分类');
 const parts=(grouped?byGroup:['']).map(k=>({k,values:sort(grouped?rows.filter(v=>v.group===k):rows)})).filter(g=>g.values.length);
 const d=parts.flatMap(g=>g.values);
 if(parts.length>6)invalid('最多支持 6 个分类');
 const maxN=Math.max(...d.map(v=>v.n))||1;
 const minP=Math.min(...d.map(v=>v.p)),maxP=Math.max(...d.map(v=>v.p));
 const shade=p=>p==null?a[0]:mix(c.low,c.high,(p-minP)/(maxP-minP||1));
 const value=v=>c.metric==='GeneRatio'?v.x:c.metric==='−log10(P)'?-Math.log10(Math.max(v.p,1e-300)):v.n;
 const label=c.axis||(c.metric==='−log10(P)'?'−log10('+rows.pLabel+')':c.metric==='Count'?rows.valueName:c.metric);
 if(c.metric==='GeneRatio'&&d.some(v=>v.x===null))invalid('当前表格没有完整 GeneRatio，请切换为 Count');
 if(c.metric==='−log10(P)'&&!rows.pLabel)invalid('请选择 Count 或提供显著性列');
 if(c.metric==='−log10(P)'&&d.some(v=>v.p===0))notes.push('零值以 1e−300 显示');
 const axisColor='#393f49';
 if(mode===6){
  const angle=c.angle*Math.PI/180,L=44+c.offset,R=W-18,T=top+25,B=H-Math.min(H*.49,Math.max(42,...d.map(v=>width(v.name)*Math.sin(angle)+25)));
  const max=Math.max(...d.map(value))||1,ts=ticks(max),y=v=>B-v/Math.max(max,ts.at(-1))*(B-T-12);
  const step=(R-L)/(d.length+parts.length-1),bw=step*c.bar;
  if(B-T<35)invalid('请增加画布高度');
  if(step*Math.sin(angle)<c.term&&c.angle>0)notes.push('标签较密，请增大旋转角度或图宽');
  ts.forEach(v=>{if(c.grid)line(L,y(v),R,y(v));txt(L-6,y(v)+3,fmt(v),c.y,'end')});
  line(L,T,L,B,axisColor);line(L,B,R,B,axisColor);txt(13,(T+B)/2,label,c.x,'middle',ink,true,-90);
  let pos=L;
  for(const {k,values} of parts){
   const color=a[groups.indexOf(k)],end=pos+values.length*step;
   rect(pos,T-23,end-pos,17,color);txt((pos+end)/2,T-11,k+'',c.legend,'middle',width(k)>end-pos?'#222':contrast(color),true);
   values.forEach(r=>{
    const xx=pos+step/2,v=value(r),yy=y(v);
    rect(xx-bw/2,yy,bw,B-yy,color);
    if(c.values)txt(xx,yy-4,v.toFixed(c.dec),c.num);
    const len=Math.min((H-B-16)/Math.max(.01,Math.sin(angle)),(xx-8)/Math.max(.01,Math.cos(angle)),c.angle<15?step-3:W);
    const name=fit(r.name,len);
    s+='<g transform="translate('+xx+' '+(B+7)+') rotate('+-c.angle+')">';
    if(c.frame)rect(-width(name)-4,-c.term*.65,width(name)+7,c.term*1.35,'white',color,.7);
    txt(0,c.term*.38,name,c.term,'end',mix(color,'#111111',.42));s+='</g>';
    pos+=step
   });pos+=step
  }
 }else if([0,1,2,7,8,9].includes(mode)){
  const bubble=mode===0||mode===1, stick=mode===8;
  const continuous=mode!==9&&!!rows.pLabel&&c.paint==='显著性';
  const L=Math.min(W*.42,Math.max(W*.21,...d.map(v=>width(v.name)+23)))+c.offset;
  const legendW=mode===9?Math.min(W*.36,Math.max(...byGroup.map(k=>width(k,c.legend)))+40):0;
  const R=W-(mode===9?legendW:continuous||bubble?Math.max(85,c.legend*10):26)-(grouped&&mode!==9?18:0),T=top+3,B=bottom;
  const step=(B-T-(parts.length-1)*6)/d.length;
  if(R-L<65)invalid('请增加画布宽度或减小图例字号');
  if(step<c.term*1.14)notes.push('条目间距过小，请增加高度或减少每组数量');
  const max=Math.max(...d.map(value))||1,ts=ticks(max),mx=Math.max(max,ts.at(-1)),radius=Math.min(c.radius,step*.43);
  const xx=v=>L+v/mx*(R-L-(c.values?34:0)-(bubble?radius*2:8))+(bubble?radius:0);
  let y=T;
  for(const {k,values} of parts){
   const end=y+step*values.length;
   for(const v of ts)if(c.grid)line(xx(v),y,xx(v),end);
   if(mode===9){
    const idx=byGroup.indexOf(k);
    rect(R+10,(y+end)/2-4,8,8,a[idx]);
    txt(R+23,(y+end)/2+3,fit(k,legendW-29,c.legend),c.legend,'start')
   }else if(k){
    rect(R,y,16,end-y,'#e9edf1','#59616e');
    txt(R+5,(y+end)/2,fit(k,end-y-2,c.legend),c.legend,'middle',ink,true,90)
   }
   if(c.frame)rect(L,y,R-L,end-y,'none','#59616e');
   else line(L,y,L,end,axisColor);
   for(const v of values){
    const mid=y+step/2,vv=value(v),x=xx(vv);
    const color=continuous?shade(v.p):a[Math.max(0,byGroup.indexOf(k))];
    if(c.grid&&bubble)line(L,mid,R,mid,'#e4e7ec');
    txt(L-6,mid+c.term*.34,fit(v.name,L-16),c.term,'end');
    if(stick)line(L,mid,x,mid,color,1.4);
    if(bubble||stick)dot(x,mid,bubble?radius*Math.sqrt(v.n/maxN):radius*.78,color,v.name+' · '+v.n+' · '+v.p,1,'#ffffff');
    else rect(L,mid-step*c.bar/2,x-L,step*c.bar,color);
    if(c.values)txt(x+(bubble||stick?radius+3:4),mid+c.num*.33,vv.toFixed(c.dec),c.num,'start');
    y+=step
   }
   y+=6
  }
  ts.forEach(v=>txt(xx(v),B+14,fmt(v),c.xt));txt((L+R)/2,H-7,label,c.x,'middle',ink,true);
  const keyX=R+(grouped?33:16);
  if(continuous){
   if(minP===maxP){rect(keyX,T+24,9,9,c.low);txt(keyX,T+15,rows.pLabel,c.legend,'start');txt(keyX+12,T+32,fmt(minP),c.legend,'start')}
   else ramp(keyX,T+26,Math.min(82,(B-T)*.29),minP,maxP,c.low,c.high,rows.pLabel)
  }
  if(bubble){
   const y0=continuous?T+(B-T)*.52:T+18;
   txt(keyX,y0,'Count',c.legend,'start',ink,true);
   [...new Set([.25,.5,.75,1].map(v=>Math.ceil(v*maxN)))].forEach((v,i)=>{
    const y=y0+17+i*Math.min(25,(B-y0-26)/3);
    dot(keyX+radius,y,radius*Math.sqrt(v/maxN),'#2e3640');txt(keyX+radius*2+6,y+3,v,c.legend,'start')
   })
  }
 }else if(mode===3){
  const X=Math.max(c.fc,...rows.map(v=>Math.abs(v.x)))*1.08,f=p=>-Math.log10(Math.max(1e-16,p)),M=Math.max(f(c.cut),...rows.map(v=>f(v.p)),1)*1.08;
  const L=47,R=W-18,T=top+20,B=bottom,px=x=>L+(R-L)*(x/X+1)/2,py=y=>B-(B-T)*y/M;
  for(let j=0;j<=6;j++){if(c.grid)line(L,py(j*M/6),R,py(j*M/6));txt(L-6,py(j*M/6)+3,(j*M/6).toFixed(1),c.y,'end');txt(px((j-3)*X/3),B+14,((j-3)*X/3).toFixed(2),c.xt)}
  txt(12,(T+B)/2,'−log10('+rows.pLabel+')',c.x,'middle',ink,true,-90);
  txt((L+R)/2,H-7,c.axis||'log2 fold change',c.x,'middle',ink,true);
  for(const v of [-c.fc,c.fc])line(px(v),T,px(v),B,'#5f6671',.65,'3 3');
  line(L,py(f(c.cut)),R,py(f(c.cut)),'#5f6671',.65,'3 3');
  rect(L,T,R-L,B-T,'none',axisColor);
  const color=r=>r.p<=c.cut&&Math.abs(r.x)>=c.fc?r.x<0?c.high:c.low:'#bcc2cb';
  rows.forEach(r=>dot(px(r.x),py(f(r.p)),c.radius,color(r),r.name+' · '+r.x+' · '+r.p,.72));
  ['Down','NS','Up'].forEach((v,i)=>{dot(W/2-72+i*61,T-13,3,[c.high,'#bcc2cb',c.low][i]);txt(W/2-65+i*61,T-10,v,c.legend,'start')});
  if(c.values)sort(rows.filter(v=>color(v)!=='#bcc2cb')).forEach(v=>txt(px(v.x),py(f(v.p))-5,fit(v.name,50),c.term));
 }else if(mode===5||mode===12){
  const names=mode===5?rows.head.slice(1):[...new Set(d.flatMap(r=>r.ids))];
  const matrix=mode===5?rows:d.map(r=>[r.name,...names.map(v=>+r.ids.includes(v))]);
  if(names.length>100)invalid('矩阵超过 100 个基因，请减少通路数或整理输入');
  const L=Math.min(W*.37,Math.max(65,...matrix.map(r=>width(r[0])+15))),dx=(W-L-76)/names.length;
  const B=H-Math.min(H*.29,Math.max(...names.map(v=>width(v,c.y)*.8))+22),dy=(B-top)/matrix.length;
  const max=Math.max(...matrix.flatMap(r=>r.slice(1).map(Math.abs)))||1;
  if(dx<c.y*1.1||dy<c.term)notes.push('矩阵标签密集，请增加画布尺寸或减小字号');
  names.forEach((v,i)=>txt(L+(i+.5)*dx,B+8,fit(v,(H-B-15)*1.2,c.y),c.y,'end',ink,false,-50));
  matrix.forEach(([name,...r],i)=>{
   txt(L-6,top+(i+.5)*dy+3,fit(name,L-11),c.term,'end');
   r.forEach((v,j)=>{
    const x=L+j*dx,y=top+i*dy,fill=mode===12?(v?a[0]:'#f0f2f5'):mix('#ffffff',v<0?c.high:c.low,Math.abs(v/max));
    rect(x,y,dx,dy,fill,c.frame?'#fff':'none');
    if(c.values)txt(x+dx/2,y+dy/2+2,v.toFixed(c.dec),c.num,'middle',contrast(fill))
   })
  });
  if(mode===12){[a[0],'#f0f2f5'].forEach((color,i)=>{rect(W-62,top+10+21*i,10,10,color);txt(W-48,top+18+21*i,i?'Absent':'Present',c.legend,'start')})}
  else [1,0,-1].forEach((v,i)=>{rect(W-62,top+10+19*i,11,11,[c.low,'#fff',c.high][i],ink);txt(W-47,top+19+19*i,fmt(v*max),c.legend,'start')})
 }else{
  const ids=[...new Set(d.flatMap(r=>r.ids))],N=d.reduce((n,v)=>n+v.n,0);
  if(ids.length>60||N>260)invalid('关联图超过 60 个基因或 260 条边，请减少通路数或整理输入');
  const colors=d.map((_,i)=>i<6?a[i]:'hsl('+i*137.5+',56%,48%)');
  const degree=g=>d.filter(r=>r.ids.includes(g)).length;
  const cy=(H+top)/2,cx=W/2;
  if(mode===13){
   const x=W*.34,r=Math.min(W*.245,(H-top)*.385),point=(v,R=r)=>[x+R*Math.cos(v),cy+R*Math.sin(v)];
   const gap=.031,unit=(2*Math.PI-gap*(ids.length+d.length))/(N*2);
   let start=-Math.PI/2;
   const pos=[...d.map(v=>v.n),...ids.map(degree)].map(n=>{const v=start;start+=n*unit+gap;return v});
   const ptr=pos.slice();
   const arc=(u,v,R)=>'A'+R+' '+R+' 0 '+(v-u>Math.PI?1:0)+' 1 '+point(v,R);
   d.forEach((v,i)=>v.ids.forEach(g=>{
    const j=d.length+ids.indexOf(g),u=ptr[i],b=ptr[j];ptr[i]+=unit;ptr[j]+=unit;
    path('M'+point(u)+arc(u,u+unit,r)+' Q'+x+' '+cy+' '+point(b)+arc(b,b+unit,r)+' Q'+x+' '+cy+' '+point(u),colors[i],'none',0,c.opacity)
   }));
   pos.forEach((u,i)=>{
    const v=ptr[i],mid=(u+v)/2;
    path('M'+point(u,r+4)+arc(u,v,r+4),'none',colors[i]||'#8793a4',6);
    if(i>=d.length){const [X,Y]=point(mid,r+11),left=Math.cos(mid)<0;txt(X,Y,fit(ids[i-d.length],Math.min(W*.07,(H-top)/2-r-12)),c.term,left?'end':'start',ink,false,mid*180/Math.PI+(left?180:0))}
   });
   d.forEach((v,i)=>{const y=cy+(i-(d.length-1)/2)*Math.min(20,(H-top-30)/d.length);rect(W*.68,y-6,8,8,colors[i]);txt(W*.68+13,y,fit(v.name,W*.32-22,c.legend),c.legend,'start')});
  }else if(mode===11){
   const coords=d.map((v,i)=>[cx+W*.29*Math.cos(i*2*Math.PI/d.length),cy+(H-top)*.35*Math.sin(i*2*Math.PI/d.length)]);
   let edges=0;
   d.forEach((v,i)=>d.slice(0,i).forEach((w,j)=>{
    const intersection=v.ids.filter(g=>w.ids.includes(g)).length,J=intersection/(v.n+w.n-intersection);
    if(J>0&&J>=c.sim){line(...coords[i],...coords[j],'#b6bfcb',.4+J*3);edges++}
   }));
   d.forEach((v,i)=>{const [x,y]=coords[i],r=c.radius*Math.sqrt(v.n/maxN);dot(x,y,r,shade(v.p),v.name+' · '+v.n);txt(x,y+r+c.term+1,fit(v.name,W*.35),c.term)});
   txt(cx,H-6,'Jaccard ≥ '+c.sim+'   ·   '+edges+' edges   ·   Area = size',c.legend);
   if(rows.pLabel&&minP!==maxP)ramp(10,top+12,60,minP,maxP,c.low,c.high,rows.pLabel)
  }else{
   const t=top+6,b=H-24,x=W*.21,y=W*.6;
   const scale=(b-t)*.65/N;
   const stack=items=>{let cur=t;return items.map(n=>{const v=cur;cur+=n*scale+(b-t)*.35/Math.max(1,items.length-1);return v})};
   const left=stack(ids.map(degree)),right=stack(d.map(v=>v.n)),slots=left.slice(),sankey=mode===14;
   const ly=j=>t+(j+.5)*(b-t)/ids.length,ry=i=>t+(i+.5)*(b-t)/d.length;
   if((b-t)/ids.length<c.term*1.15)notes.push('基因标签密集，请增加画布高度或减少条目数');
   d.forEach((v,i)=>v.ids.forEach((g,k)=>{
    const j=ids.indexOf(g),l=slots[j]+scale/2,h=right[i]+scale*(k+.5);
    if(sankey)path('M'+x+' '+l+' C'+cx+' '+l+' '+(x+40)+' '+h+' '+y+' '+h,'none',colors[i],scale,c.opacity);
    else line(x,ly(j),y,ry(i),'#b6c2d1',c.edge);
    slots[j]+=scale
   }));
   ids.forEach((g,j)=>{
    const n=degree(g),Y=sankey?left[j]+scale*n/2:ly(j);
    if(sankey)rect(x-3,left[j],6,scale*n,'#587592');else dot(x,Y,3.5,'#466483');
    txt(x-10,Y+2,fit(g,x-15),c.term,'end')
   });
   d.forEach((v,i)=>{
    const Y=sankey?right[i]+v.n*scale/2:ry(i);
    if(sankey)rect(y-3,right[i],6,v.n*scale,colors[i]);else dot(y,Y,c.radius*Math.sqrt(v.n/maxN),colors[i],v.name);
    txt(y+c.radius+5,Y+2,fit(v.name,W-y-c.radius-12),c.term,'start')
   });
   txt(cx,H-5,sankey?'Link width = number of gene–term associations':'Gene — term   ·   Term area = linked genes',c.legend);
  }
 }
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="img" aria-label="'+esc(title||'Scientific figure')+'"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes:[...new Set(notes)]}
}
function contrast(color){
 const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
 return r*.299+g*.587+b*.114>.56?'#141c26':'#ffffff'
}


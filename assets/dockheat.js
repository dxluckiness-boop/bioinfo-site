'use strict';
const DockHeat=(()=>{
 const layouts=['原始顺序 · 不聚类','Nature 矩形聚类','Nature 环形聚类'];
 // Five equally spaced anchors from low to high. Keep the original defaults.
 const schemes={
  classic:['经典蓝红','#327eba','#99bedd','#FFFFFF','#efb3b1','#e06663'],
  nature:['Nature 蓝红','#3C5488','#7589B3','#FFFFFF','#F09B8C','#E64B35'],
  blueOrange:['海蓝橙','#164B80','#75B1D5','#FCF9F2','#F7B264','#B44D09'],
  purpleGreen:['紫绿','#542788','#998EC3','#F7F7F7','#7FBF7B','#1B7837'],
  tealBrown:['青棕','#01665E','#80CDC1','#F5F5F5','#DFC27D','#8C510A'],
  iceFire:['靛蓝玫红','#233B78','#789FD2','#FFFAF4','#E68BA0','#94164A'],
  viridis:['Viridis','#440154','#3B528B','#21918C','#5EC962','#FDE725'],
  cividis:['Cividis','#00224E','#434E6C','#7D7C78','#BCAE6C','#FEE838'],
  plasma:['Plasma','#0D0887','#7E03A8','#CC4778','#F89540','#F0F921'],
  magma:['Magma','#000004','#51127C','#B73779','#FC8961','#FCFDBF'],
  blues:['深海蓝','#08306B','#2171B5','#6BAED6','#C6DBEF','#F7FBFF'],
  jade:['墨绿','#00441B','#238B45','#74C476','#C7E9C0','#F7FCF5']
 };
 function scheme(c){
  const key=Object.hasOwn(schemes,c.heatScheme)?c.heatScheme:layouts.indexOf(c.heatLayout)>0?'nature':'classic';
  const [name,...colors]=schemes[key];
  if(c.heatReverse)colors.reverse();
  return {key,name,colors}
 }
 function swatches(c){
  const selected=scheme(c).key;
  return '<div class="wide heat-swatches">'+Object.keys(schemes).map((key,i)=>{
   const {name,colors}=scheme({...c,heatScheme:key});
   const header=i===0?'<small>发散色系 · 突出中点两侧差异</small>':i===6?'<small>连续色系 · 展示分数高低</small>':'';
   return header+'<button type="button" data-heat="'+key+'" aria-pressed="'+(selected===key)+'"><span style="background:linear-gradient(90deg,'+colors.join(',')+')"></span>'+name+'</button>'
  }).join('')+'</div>'
 }
 function textColor(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#000000':'#ffffff'
 }
 const settings=i=>({heatLayout:layouts[i],w:i===2?9:8,h:i===2?8:6.5,font:'Times New Roman',term:10,y:10,legend:9,num:8,values:i!==2,dec:2,frame:true});
 function sample(){
  const targets=Array.from({length:14},(_,i)=>'Target '+(i+1));
  return ['Compound,'+targets.join(','),...Array.from({length:7},(_,i)=>['C'+String(i+1).padStart(2,'0'),...targets.map((_,j)=>i===4&&j===3?'NA':(-7+1.4*Math.sin(j*1.36+i*.7)+.9*Math.cos(i*2+j*.35)).toFixed(2))].join(','))].join('\n')
 }
 function read(head,table,num){
  if(head.length<2||head.length>61||table.length>40)invalid('支持 1–40 个化合物和 1–60 个靶点');
  const seen=new Set();
  const out=table.map((r,i)=>{
   if(r.length!==head.length)invalid('第 '+(i+2)+' 行列数不符，缺失值可填 NA');
   if(!r[0]||seen.has(r[0]))invalid('化合物名不能为空或重复，请检查第 '+(i+2)+' 行');
   seen.add(r[0]);
   return r.slice(1).map(v=>/^(?:NA|NaN|N\/A)?$/i.test(v)?null:num(v,i))
  });
  if(!out.flat().some(Number.isFinite))invalid('请至少提供一个有效数值');
  return Object.assign(out,{head,table})
 }
 const transpose=a=>a[0].map((_,j)=>a.map(r=>r[j]));
 // Ward distance is sqrt(2 * increase in within-cluster sum of squares).
 function ward(matrix,active=true){
  const order=matrix.map((_,i)=>i);
  if(!active||matrix.length===1)return {order};
  const med=transpose(matrix).map(col=>{
   const a=col.filter(Number.isFinite).sort((a,b)=>a-b),n=a.length;
   return n?(a[n>>1]+a[(n-1)>>1])/2:null
  });
  const nodes=matrix.map((r,i)=>({i,n:1,h:0,v:r.map((v,j)=>v??med[j]).filter(Number.isFinite)}));
  while(nodes.length>1){
   let best=Infinity,l,r;
   for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const a=nodes[i],b=nodes[j],d=2*a.n*b.n/(a.n+b.n)*a.v.reduce((s,x,k)=>s+(x-b.v[k])**2,0);
    if(d<best){best=d;l=i;r=j}
   }
   const b=nodes.splice(r,1)[0],a=nodes.splice(l,1)[0],n=a.n+b.n;
   nodes.push({a,b,n,h:Math.sqrt(best),v:a.v.map((v,k)=>(v*a.n+b.v[k]*b.n)/n)})
  }
  const root=nodes[0];order.length=0;
  function place(t){
   t.pos=t.n===1?order.push(t.i)-.5:(place(t.a)+place(t.b))/2;
   t.level=root.h?t.h/root.h:(t.n-1)/(root.n-1);
   return t.pos
  }
  place(root);return {order,root}
 }
 function chart(rows,c){
  const layout=layouts.indexOf(c.heatLayout),circle=layout===2,cluster=layout>0;
  const A=ward(transpose(rows),cluster),B=ward(rows,layout===1);
  const compounds=B.order.map(i=>rows.table[i][0]),targets=A.order.map(i=>rows.head[i+1]);
  const vals=rows.flat().filter(Number.isFinite),lo=Math.min(...vals),hi=Math.max(...vals),mid=(lo+hi)/2;
  const W=c.w*72,H=c.h*72,top=c.title?c.titleSize+20:14,M=targets.length,N=compounds.length;
  const notes=[],ink='#20232A',{colors,name}=scheme(c);
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.font='bold 100px "' + c.font + '", Microsoft YaHei';
  const measure=v=>ctx.measureText(v).width/100, maxText=list=>Math.max(...list.map(measure));
  let s='';
  function label(x,y,v,size,anchor='middle',angle=0,fill=ink){
   s+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="bold" fill="'+fill+'" transform="rotate('+angle+' '+x+' '+y+')">'+esc(v)+'</text>'
  }
  function path(d,fill='none',title=''){
   s+='<path d="'+d+'" fill="'+fill+'" stroke="'+(title?'#fff':ink)+'" stroke-width="'+(title?(c.frame?.48:0):.8)+'">'+(title?'<title>'+esc(title)+'</title>':'')+'</path>'
  }
  function paint(u){
   const k=Math.min(3,Math.floor(4*u)),t=4*u-k;
   return '#'+[1,3,5].map(i=>Math.round((1-t)*parseInt(colors[k].slice(i,i+2),16)+t*parseInt(colors[k+1].slice(i,i+2),16)).toString(16).padStart(2,'0')).join('')
  }
  function cell(i,j,d,x,y,f){
   const v=rows[B.order[j]][A.order[i]],fill=v===null?'#EBEBEB':paint(hi===lo?.5:(v-lo)/(hi-lo));
   path(d,fill,compounds[j]+' × '+targets[i]+' · '+(v??'NA'));
   if(c.values&&v!==null&&!circle)label(x,y+f*.33,v.toFixed(c.dec),f,'middle',0,textColor(fill))
  }
  if(c.title)label(W/2,c.titleSize+4,c.title,Math.min(c.titleSize,(W-16)/measure(c.title)));
  const ticks=lo===hi?[lo]:Array.from({length:5},(_,i)=>hi-i*(hi-lo)/4);
  const fmt=v=>String(+v.toPrecision(6));
  const lg=Math.min(c.legend,(H-top-25)/measure('Binding affinity (kcal/mol)'),W*.19/(maxText(ticks.map(fmt))+2));
  const R=W-24-(maxText(ticks.map(fmt))+2)*lg,barH=Math.min((H-top)*.65,210),by=(H+top-barH)/2;
  s+='<defs><linearGradient id="scale" x1="0" y1="0" x2="0" y2="1">'+colors.slice().reverse().map((v,i)=>'<stop offset="'+i/4+'" stop-color="'+v+'"/>').join('')+'</linearGradient></defs><rect x="'+(R+6)+'" y="'+by+'" width="10" height="'+barH+'" fill="'+(lo===hi?colors[2]:'url(#scale)')+'" stroke="#888" stroke-width=".4"/>';
  ticks.forEach((v,i)=>label(R+20,by+barH*(ticks.length===1?.5:i/4)+lg*.33,fmt(v),lg,'start'));
  label(W-5,(H+top)/2,'Binding affinity (kcal/mol)',lg,'middle',-90);
  const walk=(t,fn)=>{if(t?.a){fn(t,t.a,t.b);walk(t.a,fn);walk(t.b,fn)}};
  if(!circle){
   const L=A.root?R*.15:12,T=top+(B.root?(H-top)*.14:0);
   const fs=Math.min(c.term,R*.24/maxText(targets)),cs=Math.min(c.y,(H-top)*.26/maxText(compounds));
   const right=R-fs*maxText(targets)-16,base=H-16-cs*maxText(compounds)*.72;
   const dx=(right-L)/N,dy=(base-T)/M,fy=Math.min(fs,dy*.83),fx=Math.min(cs,dx*.62);
   const num=Math.min(c.num,dy*.78,(dx*.9)/maxText(vals.map(v=>v.toFixed(c.dec))));
   if(Math.min(fx,fy,c.values?num:Infinity)<5)notes.push('文字较密，建议放大画布或隐藏格内数值');
   walk(A.root,(n,a,b)=>path('M'+(L-a.level*(L-8))+' '+(T+a.pos*dy)+'H'+(L-n.level*(L-8))+'V'+(T+b.pos*dy)+'H'+(L-b.level*(L-8))));
   walk(B.root,(n,a,b)=>path('M'+(L+a.pos*dx)+' '+(T-a.level*(T-top))+'V'+(T-n.level*(T-top))+'H'+(L+b.pos*dx)+'V'+(T-b.level*(T-top))));
   targets.forEach((name,i)=>{
    label(right+5,T+(i+.5)*dy+fy*.33,name,fy,'start');
    compounds.forEach((_,j)=>cell(i,j,'M'+(L+j*dx)+' '+(T+i*dy)+'h'+dx+'v'+dy+'h-'+dx+'Z',L+(j+.5)*dx,T+(i+.5)*dy,num))
   });
   compounds.forEach((v,j)=>label(L+(j+.5)*dx,base+8,v,fx,'end',-45))
  }else{
   if(M<8)notes.push('靶点少于 8 个，矩形聚类更紧凑');
   const cx=R/2,cy=(H+top)/2,r=Math.min(cx,(H-top)/2)-9;
   const gap=Math.min(58,Math.max(38,30+maxText(compounds)*4)),step=(360-gap)/M,dr=.34*r/N;
   const rad=a=>a*Math.PI/180,angle=k=>gap/2+k*step;
   const pt=(k,radius)=>[cx+radius*Math.sin(rad(angle(k))),cy-radius*Math.cos(rad(angle(k)))];
   const arc=(a,b,radius)=>'A'+radius+' '+radius+' 0 '+(step*(b-a)>180?1:0)+' 1 '+pt(b,radius);
   const radius=t=>r*(.432-.292*t.level);
   walk(A.root,(n,a,b)=>path('M'+pt(a.pos,radius(a))+'L'+pt(a.pos,radius(n))+arc(a.pos,b.pos,radius(n))+'L'+pt(b.pos,radius(b))));
   const fs=Math.min(c.term,.18*r/maxText(targets),r*.8*rad(step)*.8);
   const cs=Math.min(c.y,dr*.8,(.86*r*Math.sin(rad(gap/2))-5)/maxText(compounds));
   if(Math.min(fs,cs)<5)notes.push('标签较密，建议放大画布或缩短名称');
   targets.forEach((name,i)=>{
    const deg=angle(i+.5),[x,y]=pt(i+.5,.815*r);
    label(x,y+fs*.28,name,fs,deg>180?'end':'start',deg>180?deg-270:deg-90);
    compounds.forEach((_,j)=>{
     const ri=.44*r+dr*j,ro=ri+dr;
     cell(i,j,'M'+pt(i,ro)+arc(i,i+1,ro)+'L'+pt(i+1,ri)+'A'+ri+' '+ri+' 0 '+(step>180?1:0)+' 0 '+pt(i,ri)+'Z')
    })
   });
   compounds.forEach((v,j)=>{
    const [x,y]=pt(M,.44*r+(j+.5)*dr);
    label(x+3,y+cs*.3,v,cs,'start')
   })
  }
  const meta={style:['continuous-blue-white-red','nature-clustered','nature-circular'][layout],min:lo,center:mid,max:hi,targets,compounds,missing:rows.flat().length-vals.length,palette:colors,paletteName:name,reversed:!!c.heatReverse};
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="img" aria-label="Binding affinity"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes,meta}
 }
 return {layouts,settings,sample,read,chart,ward,scheme,swatches}
})();
DockHeat.pack=async(meta,raw,custom,dpi,outputs)=>{
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 const files={},sha256={};
 const blobs=await Promise.all(outputs);
 for(const [i,ext] of ['png','svg','pdf'].entries()){
  const name=meta.style+'.'+ext;
  files[name]=new Uint8Array(await blobs[i].arrayBuffer());
  sha256[name]=await hash(files[name])
 }
 const source={...meta,source:custom?'local table':'simulated example',inputTextSHA256:await hash(fflate.strToU8(raw)),dpi,sha256};
 files[meta.style+'.source.json']=fflate.strToU8(JSON.stringify(source,null,2));
 return new Blob([fflate.zipSync(files,{level:1})],{type:'application/zip'})
};

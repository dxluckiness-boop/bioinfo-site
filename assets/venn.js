'use strict';
// Independent set operations. Each member has exactly one non-zero membership mask.
const Venn = (()=>{
 const letters='ABCDEFGHIJ', maxSets=letters.length;
 const hues=['#4087df','#ee725b','#18a889','#9469d5','#efac29','#cd5d92','#028796','#728346','#6c77bf','#b37249'];
 const bits=m=>m.toString(2).replaceAll('0','').length;
 const keys=m=>[...letters].filter((_,i)=>m&(1<<i));
 const code=m=>keys(m).join(' ∩ ');
 const byId=id=>document.getElementById(id);
 const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'0.0%';
 const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
 function pack(names,lists){
  const max=Math.max(...lists.map(g=>g.length));
  if(max>10000)invalid('每组最多 10,000 行，请拆分数据后再试');
  const lines=[names.map(quote).join(',')];
  for(let r=0;r<max;r++)lines.push(lists.map(g=>g[r]===undefined?'':quote(g[r])).join(','));
  return lines.join('\n')
 }
 function sample(n=3){
  const lists=Array.from({length:n},()=>[]);
  const names=['Drug targets','Disease genes','DEGs','WGCNA','PPI hubs','Markers','Set G','Set H','Set I','Set J'];
  const demo=['AKT1','TP53','IL6','EGFR','TNF','MAPK1','STAT3','JUN','VEGFA','ESR1','CASP3','PTGS2','HIF1A','RELA','SRC','MMP9','BCL2','MYC','IL1B','MTOR','INS','NFKB1','CCND1','CDK2','BAX','MAPK3','GSK3B','FOS','CXCL8'];
  const all=(1<<n)-1;
  let id=0;
  for(let mask=all;mask;mask--){
   const count=n===2?[0,76,109,22][mask]:n===3?[0,54,81,17,48,14,28,12][mask]: n===4?[0,52,35,19,48,13,21,9,45,12,15,7,17,8,5,11][mask]:n<=6?1+((mask*37)%13):mask===all?9:bits(mask)<3?1+(mask%23):mask%17===0?1+mask%7:0;
   for(let t=0;t<count;t++){
    const gene=demo[id]||'Gene_'+String(id+1).padStart(3,'0');id++;
    lists.forEach((list,i)=>{if(mask&(1<<i))list.push(gene)})
   }
  }
  return pack(names.slice(0,n),lists)
 }
 function prepare(head,table,allowPartial=false){
  if(head.length<2||head.length>maxSets)invalid('请提供 2–10 列，每列一组。第一行为集合名。');
  if(new Set(head.map(h=>h.trim().toLowerCase())).size!==head.length)invalid('请为每组填写不同的名称');
  if(head.some(v=>v.length>100||/[\n\r]/.test(v)))invalid('每个集合名限一行，最多 100 字');
  const counts=head.map(()=>0);
  for(const [i,row] of table.entries()){
   if(row.length>head.length&&row.slice(head.length).some(Boolean))invalid('第 '+(i+2)+' 行有超出表头的数据');
   row.length=Math.min(row.length,head.length);
   while(row.length<head.length)row.push('');
   row.forEach((id,j)=>{if(id){if(/[\n\r]/.test(id)||id.length>512)invalid('成员名称限单行 512 字以内，请检查第 '+(i+2)+' 行');counts[j]++}})
  }
  if(!allowPartial&&counts.includes(0))invalid('集合「'+head[counts.indexOf(0)]+'」为空，请补充成员或移除该列');
  table.head=head;table.table=table.slice();table.rawCounts=counts;table.pLabel='';return table
 }
 const cache=new WeakMap();
 function index(rows,ignore=false){
  if(cache.get(rows)?.ignore===ignore)return cache.get(rows);
  const n=rows.head.length,all=(1<<n)-1,sets=rows.head.map(()=>new Set()),members=new Map();
  for(const row of rows)row.forEach((s,i)=>{
   if(!s)return;
   const name=ignore?s.toUpperCase():s;
   sets[i].add(name);members.set(name,(members.get(name)||0)|(1<<i))
  });
  const counts=Array(all+1).fill(0);
  for(const mask of members.values())counts[mask]++;
  const masks=Array.from({length:all},(_,i)=>i+1);
  const ordered=masks.filter(m=>counts[m]).sort((a,b)=>counts[b]-counts[a]||bits(b)-bits(a)||a-b);
  const result={n,all,sets,members,counts,masks,ordered,ignore,head:rows.head,duplicates:sets.map((s,i)=>rows.rawCounts[i]-s.size)};
  cache.set(rows,result);return result
 }
 // Grammar: parentheses; intersection and difference (left-associative); union.
 function expression(input,n){
  const str=input.replace(/\s+/g,'').toUpperCase().replaceAll('∩','&').replaceAll('∪','|').replaceAll('−','-');
  if(!str||str.length>120)invalid('请填写集合表达式，最长 120 字');
  let i=0;
  function atom(){
   if(str[i]==='('){i++;const f=union();if(str[i++]!==')')invalid('请检查左右括号');return f}
   const j=letters.indexOf(str[i++]);
   if(j<0||j>=n)invalid('只能使用 A 至 '+letters[n-1]+' 和 &、|、-、括号');
   return m=>!!(m&(1<<j))
  }
  function term(){
   let f=atom();
   while(str[i]==='&'||str[i]==='-'){const op=str[i++],a=f,b=atom();f=m=>a(m)&&(op==='&'?b(m):!b(m))}
   return f
  }
  function union(){
   let f=term();while(str[i]==='|'){i++;const a=f,b=term();f=m=>a(m)||b(m)}return f
  }
  const f=union();if(i!==str.length)invalid('请检查集合字母之间的运算符及括号');return f
 }
 function predicate(op,mask,n,k=2,formula=''){
  if(op==='advanced')return expression(formula,n);
  if(op==='atleast')return m=>bits(m)>=k;
  if(!mask)invalid('请至少选择一组');
  if(op==='exact')return m=>m===mask;
  if(op==='any')return m=>!!(m&mask);
  if(op==='minus')return m=>(m&mask)===(mask&-mask);
  return m=>(m&mask)===mask
 }

 const normalView='韦恩图',upset='UpSet 矩阵',bars='韦恩图 + 柱图';
 const positions=['自动','正上方','正下方','右侧'];
 function initial(){
  const n=Number(new URLSearchParams(location.search).get('sets'));
  return Number.isInteger(n)&&n>=2&&n<=maxSets?n:3
 }
 function view(n,c){return n>6?upset:c.setView||normalView}
 function color(c,i){return c.colors[i]||hues[i]}
 function sixPath(i){
  if(i===0)return 'M0 -1 A1 1 0 0 0 0 1Z';
  if(i===1)return 'M-1 0 A1 1 0 0 1 1 0Z';
  const lv=vennLayouts[6].levels;
  let d='';
  for(let j=0;j<720;j++){
   const a=j*Math.PI/360,t=Math.abs((a/Math.PI*2+1)%2-1);
   const f=Math.min(lv.length-1.000001,Math.max(0,t*lv.length-.5)),k=Math.floor(f);
   const r=lv[k][i-2]+(lv[k+1][i-2]-lv[k][i-2])*(1-Math.cos(Math.PI*(f-k)))/2;
   d+=(j?'L':'M')+(r*Math.cos(a)).toFixed(5)+' '+(r*Math.sin(a)).toFixed(5)
  }
  return d+'Z'
 }
 const sixShapes=Array.from({length:6},(_,i)=>sixPath(i));
 function chart(rows,c){
  const {n,all,sets,head,counts,members,ordered}=index(rows,c.ignoreCase);
  const W=c.w*72,H=c.h*72,ink='#1c2c41',kind=view(n,c),notes=new Set(),ctx=document.createElement('canvas').getContext('2d');
  let s='';
  function fit(v,f,w){
   ctx.font=f+'px '+c.font;let str=String(v);
   if(ctx.measureText(str).width<=w)return str;
   notes.add('标签过长，已用省略号显示。可加宽画布或缩小图例文字。');
   while(str&&ctx.measureText(str+'…').width>w)str=str.slice(0,-1);
   return str+'…'
  }
  function text(x,y,v,size,fill=ink,anchor='middle',weight='normal',rename=null){
   const props=rename===null?'':' data-rename="'+rename+'" tabindex="0" role="button" aria-label="'+(rename==='title'?'修改图表标题':'修改 '+letters[rename]+' 组名称')+'"';
   s+='<text'+props+' x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+fill+'">'+esc(v)+'</text>'
  }
  function rect(x,y,w,h,fill,r=0){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'}
  function circle(x,y,r,fill){s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'}
  const max=Math.max(...sets.map(g=>g.size)),top=c.title?c.titleSize+24:12;
  if(c.title)text(W/2,c.titleSize+9,fit(c.title,c.titleSize,W-20),c.titleSize,ink,'middle','bold','title');
  const label=m=>!counts[m]&&!c.showEmpty?'':c.asPct?pct(counts[m],members.size):String(counts[m]);
  function region(m){
   const tip=code(m)+' · 仅此组合 '+counts[m]+' · '+pct(counts[m],members.size);
   s+='<g data-zone="'+m+'" role="button" tabindex="0" aria-label="'+tip+'"><title>'+tip+'</title>'
  }
  if(!members.size){
   text(W/2,H/2,'在上方粘贴名单后，此处会自动生成预览',12,'#576d8d')
  }else if(kind===upset){
   const L=W*.33,R=W-15,T=top+19,base=H*.48,B=H-32,dy=(B-base-7)/n;
   const show=ordered.slice(0,c.columns),dw=(R-L)/show.length,high=counts[show[0]];
   const size=Math.min(c.legend,dy*.65,10),valueSize=Math.min(c.num,11,dw*.85);
   if(show.length<ordered.length)notes.add('矩阵按数量降序显示前 '+show.length+' / '+ordered.length+' 个非空组合。全部组合可从结果面板查看或下载。');
   text(L-10,T+6,'Set size',size,ink,'end','bold');text(L,T+6,c.asPct?'Intersection (%)':'Intersection size',size,ink,'start','bold');
   const ys=sets.map((g,i)=>{
    const y=base+7+(i+.5)*dy,col=color(c,i);
    if(i%2===0)rect(L,y-dy/2,R-L,dy,'#f1f5fa');
    text(L-9,y-size*.15,fit(letters[i]+'   '+head[i],size,L-48),size,ink,'end','normal',i);
    const w=(L-49)*g.size/max;
    rect(L-9-w,y+3,w,Math.max(2,dy*.17),col,1);
    text(L-w-13,y+4+dy*.16,g.size,Math.min(size,8),ink,'end');
    return y
   });
   rect(L,base,R-L,.7,'#8d99a9');
   show.forEach((m,k)=>{
    const x=L+(k+.5)*dw,h=(base-T-32)*counts[m]/high,r=Math.min(5,dw*.243,dy*.21);
    const pt=ys.filter((_,i)=>m&(1<<i));
    region(m);
    rect(x-dw/2,T+7,dw,B-T,'transparent');
    rect(x-dw*.34,base-h,dw*.68,h,c.barColor,1);
    const v=label(m);
    text(x,base-h-5,v,Math.min(valueSize,dw*1.55/v.length),ink);
    rect(x-1,pt[0],2,pt.at(-1)-pt[0],ink);
    ys.forEach((y,i)=>circle(x,y,r,m&(1<<i)?ink:'#d5deea'));
    s+='</g>'
   });
   text((L+R)/2,H-9,'Exclusive intersections  ·  '+show.length+' / '+ordered.length,size)
  }else{
   const mini=kind===bars,legend=c.legend,position=c.vennPosition||'自动',above=position==='正上方';
   const side=position==='右侧'||(position==='自动'&&n>=4&&W/H>1.1&&!mini);
   const slots=n===4&&W>=430?4:Math.min(3,n),lines=Math.ceil(n/slots);
   const gap=Math.max(23,legend*2.3),band=lines*gap+10;
   const barBand=mini?Math.max(H*.23,legend*3+25):0;
   const reserve=side?12:(above||!mini?band:0);
   const availW=side?W*.72:W,availH=H-top-reserve-barBand;
   const scale=Math.min((availW-20)/2,(availH-10)/(n===2?1.34:n===3?1.9:2));
   if(scale<40)invalid('请增大画布高度或缩小字体');
   const X=availW/2,Y=top+(above?band:0)+availH/2;
   const layout=vennLayouts[n];
   s+='<g transform="translate('+X+' '+Y+') scale('+scale+')">';
   for(let i=0;i<n;i++){
    const col=color(c,i);
    const attrs=' data-shape="'+i+'" fill="'+col+'" fill-opacity="'+c.opacity+'" stroke="'+col+'" stroke-width="'+(c.frame?c.edge/scale:0)+'" stroke-linejoin="round"';
    if(n===6)s+='<path d="'+sixShapes[i]+'"'+attrs+'/>';
    else{
     const [x,y,rx,ry,deg]=layout.ellipses[i];
     s+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+deg+' '+x+' '+y+')"'+attrs+'/>'
    }
   }
   s+='</g>';
   const cap=[0,0,26,21,14,11,9][n],capSize=c.autoSize?Math.min(c.num,cap):c.num;
   for(let m=1;m<=all;m++){
    const [u,v,r]=layout.centers[m],x=X+u*scale,y=Y+v*scale,room=r*scale;
    const val=label(m),tag=bits(m)===1?letters[Math.log2(m)]:'';
    const maxSize=Math.min(1.27*room,room*2.4/Math.max(1,val.length));
    const size=c.autoSize?Math.max(4,Math.min(capSize,maxSize)):capSize;
    if(!c.autoSize&&size>maxSize&&val)notes.add('部分数值可能越过区域边界，请减小标注字号或开启自动适配。');
    if(size<6&&val)notes.add('部分区域较窄，建议放大查看或切换至 UpSet 矩阵。');
    region(m);
    circle(x,y,Math.min(room*.86,Math.max(7,size*.92)),'transparent');
    if(tag&&c.letters&&room>size*.94){
     const h=Math.min(legend,size*.78,room*.6);
     text(x,y-size*.47,tag,h,ink,'middle','bold');
     text(x,y+size*.66,val,size,ink,'middle','bold')
    }else text(x,y+size*.34,val,size,ink,'middle','bold');
    s+='</g>'
   }
   for(let i=0;i<n;i++){
    const col=color(c,i),g=sets[i],name=(c.letters?letters[i]+'   ':'')+head[i];
    if(mini){
     const slot=(W-30)/n,x=15+(i+.5)*slot,b=H-legend-13,h=(barBand-2*legend-19)*g.size/max;
     rect(x-slot*.28,b-h,slot*.56,h,col,1.2);
     text(x,b-h-4,g.size,legend);
     if(!above&&!side){text(x,H-9,fit(name,legend,slot-6),legend,ink,'middle','normal',i);continue}
     if(c.letters)text(x,H-9,letters[i],legend)
    }
    s+='<g class="vn-legend-item">';
    if(side){
     const x=availW+10,dy=Math.min(52,availH/n),f=Math.min(legend,dy/(c.totals?2.7:1.5));
     const y=Y+(i-(n-1)/2)*dy+(c.totals?-.2:.35)*f;
     circle(x,y-f*.33,Math.min(f*.36,4),col);text(x+10,y,fit(name,f,W-x-16),f,ink,'start','bold',i);
     if(c.totals)text(x+10,y+f*1.28,'n = '+g.size,f,'#495b70','start')
    }else{
     // Align the two text anchors with their circles. Larger diagrams share a centered legend.
     const aligned=above&&n===2,row=Math.floor(i/slots),cols=Math.min(slots,n-row*slots);
     const w=aligned?2*scale/3:(W-20)/cols;
     const x=aligned?X+layout.ellipses[i][0]*scale:10+w*((i%slots)+.5);
     const y=above?Y-scale*(n===2?2/3:n===3?.952:1)-10-(lines-1-row)*gap:H-band+gap*(row+.5)+3;
     const suffix=c.totals?'  ('+g.size+')':'',room=Math.max(10,w-23);
     ctx.font=legend+'px '+c.font;
     const natural=ctx.measureText(name+suffix).width;
     const f=c.autoSize?Math.min(legend,Math.max(Math.min(legend,7),legend*room/natural)):legend;
     ctx.font=f+'px '+c.font;
     const v=fit(name,f,room-ctx.measureText(suffix).width)+suffix;
     circle(x-ctx.measureText(v).width/2-8,y-f*.33,Math.min(4,f*.34),col);
     text(x,y,v,f,ink,'middle','normal',i)
    }
    s+='</g>'
   }
  }
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+c.w+'in" height="'+c.h+'in" viewBox="0 0 '+W+' '+H+'" font-family="'+esc(c.font)+', Microsoft YaHei, sans-serif" role="group" aria-label="'+esc(c.title||kind)+'"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>',notes:[...notes]}
 }

 let current=null,queryMask=0,hits=[],shown=[],page=0,queryTitle='',queryError='',draft=[],draftCount=0;
 const $=byId;
 
 const tint=(i)=>'style="--vcolor:'+color(cfg,i)+'"';
 function refresh(){
  if(mode!==4)return;
  const next=index(rows,cfg.ignoreCase),{n,all,head,sets,counts,members,duplicates}=next;
  const url='?tool=venn&sets='+n+(cfg.vennPosition==='正上方'?'&labels=top':'');
  if(location.search!==url)history.replaceState(null,'',url);
  const kind=view(n,cfg),matrix=kind===upset;
  if(current!==next){
   current=next;queryMask=all;$('vnMethod').value='all';
   $('vnK').replaceChildren(...head.map((_,i)=>new Option(i+1+' 组',i+1)));
   $('vnK').value='2';$('vnFormula').value=n>=3?'(A | B) & C':'A & B';
   $('vnSearch').value='';$('vnScope').value='hit';
   $('vnRegions').replaceChildren();$('vnDetail').open=false;
  }
  $('vnNumbers').innerHTML=Array.from({length:9},(_,i)=>'<button aria-label="'+(i+2)+' 组" data-count="'+(i+2)+'" aria-pressed="'+(n===i+2)+'">'+(i+2)+'</button>').join('');
  for(const b of $('vnViews').children){b.disabled=n>6&&b.textContent!==upset;b.setAttribute('aria-pressed',b.textContent===kind)}

  $('vnStatus').textContent='全部共有 '+counts[all]+'  ·  并集 '+members.size+'  ·  去重 '+duplicates.reduce((a,b)=>a+b,0)+' 项';
  $('vnAdvice').textContent=(matrix?'点选列查看精确交集。':'点击区域查看精确交集，面积不代表数量。')+(cfg.asPct?'百分比以并集为分母。':'')+(cfg.ignoreCase?'已统一大写。':'区分大小写。');

  $('vnToolsStyle').textContent=n>6?'7–10 组使用 UpSet 矩阵。':'数字代表仅出现在对应组合中的成员数。';
  return VennInline.sync(next);
 }
 function enter(){
  const active=mode===4;
  VennInline.reset();
  for(const id of ['vennTools','vnOpenBar','vnInput'])$(id).hidden=!active;
  document.body.classList.toggle('venn',active);
  $('editor').classList.toggle('venn-edit',active);
  $('paste').textContent=active?'整表 / 文件导入':'＋ 导入数据';
  $('raw').hidden=false;
  if(!active){current=null;hits=[];shown=[];draft=[]}
 }
 const vals=value=>value.split(/\r\n|\r|\n/).map(v=>v.trim()).filter(Boolean);
 function collect(){
  if($('vnFields').hidden)return;
  [...$('vnFields').children].forEach((card,i)=>draft[i]={name:card.querySelector('input').value,raw:card.querySelector('textarea').value})
 }
 function listsToText(){
  collect();
  const input=draft.slice(0,draftCount);
  return pack(input.map(c=>c.name.trim()),input.map(c=>vals(c.raw)))
 }
 function countField(card){
  const items=vals(card.querySelector('textarea').value);
  const count=new Set(items.map(v=>cfg.ignoreCase?v.toUpperCase():v)).size;
  card.querySelector('small').textContent=count+' 个成员 · 重复 '+(items.length-count)+' 项'
 }
 function fields(n){
  draftCount=n;
  $('vnFields').replaceChildren();
  for(let i=0;i<n;i++){
   draft[i]??={name:'Set '+letters[i],raw:''};
   const card=document.createElement('div');
   card.style.setProperty('--vcolor',color(cfg,i));
   card.innerHTML='<label><b>'+letters[i]+'</b><input maxlength="100" aria-label="集合 '+letters[i]+' 名称"></label><textarea spellcheck="false" aria-label="集合 '+letters[i]+' 成员" placeholder="每行一个元素"></textarea><small></small>';
   card.querySelector('input').value=draft[i].name;
   card.querySelector('textarea').value=draft[i].raw;
   countField(card);card.oninput=()=>countField(card);$('vnFields').append(card)
  }
  $('vnNum').value=n;
  $('vnFields').scrollTop=0;
 }
 function tab(split){
  $('vnFields').hidden=!split;$('raw').hidden=split;
  $('vnNum').parentElement.hidden=!split;$('vnBlank').hidden=!split;
  $('vnLists').setAttribute('aria-pressed',split);$('vnTable').setAttribute('aria-pressed',!split);
  $('error').textContent=''
 }
 function fillFields(head,table,n=head.length){
  draft=head.map((name,i)=>({name,raw:table.map(r=>r[i]).filter(Boolean).join('\n')}));
  fields(n);tab(true)
 }
 function startEditor(n){
  if(!me.name)return login();
  fillFields(rows.head,rows.table,n);
  $('help').textContent='分组粘贴名单，或上传有表头的 Excel、CSV、TSV 文件。名称可使用中文。';
  $('raw').value=rawText;
  $('editor').showModal()
 }
 function closeEditor(){
  draft=[];$('vnFields').replaceChildren();$('raw').hidden=false
 }
 function getInput(){return mode===4&&!$('vnFields').hidden?listsToText():$('raw').value}
 function setCount(n){VennInline.setCount(n)}
 function open(op='all',mask=current.all,display=true){
  if(!VennInline.canQuery())return false;
  queryMask=mask;$('vnMethod').value=op;$('vnSearch').value='';$('vnScope').value='hit';
  $('vnDetail').open=false;
  calculate();
  if(display&&!$('vnExplorer').open)$('vnExplorer').showModal();
  $('vnExplorer').scrollTop=0;return true
 }
 function calculate(){
  const {head,n,members,sets}=current,op=$('vnMethod').value,k=+$('vnK').value,formula=$('vnFormula').value;
  const special=['advanced','atleast'].includes(op);
  $('vnFormula').hidden=op!=='advanced';$('vnK').hidden=op!=='atleast';
  $('vnClear').hidden=$('vnAll').hidden=special;
  $('vnChips').innerHTML=head.map((v,i)=>'<button '+tint(i)+' data-bit="'+(1<<i)+'" aria-pressed="'+(!special&&!!(queryMask&(1<<i)))+'" '+(special?'disabled':'')+'><b>'+letters[i]+'</b>'+esc(v)+' ('+sets[i].size+')</button>').join('');
  const symbols=keys(queryMask),first=symbols[0];
  const descriptions={
   all:code(queryMask)+'，同时属于所选组，允许也属于其他组。',
   exact:code(queryMask)+'，排除所有未选集合。',
   any:symbols.join(' ∪ ')+'，合并后去重。',
   minus:symbols.length>1?first+' − ('+symbols.slice(1).join(' ∪ ')+')，按字母顺序取首组。需要反向差集请用自定义组合。':'仅选一组时显示该组全部成员。',
   atleast:'对全部 '+n+' 组计数，至少在 '+k+' 个集合内出现。',
   advanced:'& 取交集，| 取并集，- 取差集。括号优先，交集与差集先于并集。'
  };
  $('vnDescription').textContent=descriptions[op];
  queryTitle=op==='advanced'?formula:descriptions[op];
  hits=[];queryError='';
  try{
   const match=predicate(op,queryMask,n,k,formula);
   for(const [name,mask] of members)if(match(mask))hits.push(name)
  }catch(e){queryError=e.message}
  $('vnCount').textContent=queryError||('共 '+hits.length+' 个成员 · 占并集 '+pct(hits.length,members.size));
  $('vnCount').classList.toggle('vn-error',!!queryError);
  $('vnCopy').disabled=$('vnTxt').disabled=!hits.length;
  $('vnExcel').disabled=!!queryError;
  filter()
 }
 function filter(){
  const term=$('vnSearch').value.trim().toLowerCase(),pool=$('vnScope').value==='all'?[...current.members.keys()]:hits;
  shown=term?pool.filter(v=>v.toLowerCase().includes(term)):pool;
  page=0;showPage()
 }
 function showPage(){
  const pageSize=50,from=page*pageSize,to=Math.min(from+pageSize,shown.length);
  const selected=new Set(hits);
  $('vnRows').innerHTML=shown.slice(from,to).map(v=>{
   const m=current.members.get(v);
   return '<tr><td title="'+esc(v)+'">'+esc(v)+'</td><td>'+keys(m).map(k=>'<span '+tint(letters.indexOf(k))+'>'+k+'</span>').join('')+'</td><td>'+bits(m)+'</td><td>'+(selected.has(v)?'✓':'—')+'</td></tr>'
  }).join('')||'<tr><td colspan="4">没有匹配的成员</td></tr>';
  $('vnRows').closest('.vn-scroll').scrollTop=0;
  $('vnPageInfo').textContent=shown.length?(from+1)+'–'+to+' / '+shown.length:'0 个成员';
  $('vnBack').disabled=page===0;$('vnNext').disabled=to===shown.length;
 }
 function showRegions(){
  if(!$('vnDetail').open||!current)return;
  $('vnRegions').innerHTML=current.masks.map(m=>'<button data-region="'+m+'">'+keys(m).join(' ∩ ')+' <b>'+current.counts[m]+'</b></button>').join('')
 }

 // Write values only, with explicit inline strings so even "=..." is a literal member ID.
 function xlsx(){
  const {n,members,counts,masks,sets,head,duplicates}=current;
  const files={},bytes=fflate.strToU8,doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const pkg='http://schemas.openxmlformats.org/package/2006/',ns='http://schemas.openxmlformats.org/officeDocument/2006/relationships',main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const type='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const titles=['查询结果','全部精确交集','成员归属','集合汇总','分区名单'];
  files['[Content_Types].xml']=bytes(doc+'<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+type+'sheet.main+xml"/>'+titles.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+type+'worksheet+xml"/>').join('')+'</Types>');
  files['_rels/.rels']=bytes(doc+'<Relationships xmlns="'+pkg+'relationships"><Relationship Id="rId1" Type="'+ns+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  files['xl/workbook.xml']=bytes(doc+'<workbook xmlns="'+main+'" xmlns:r="'+ns+'"><sheets>'+titles.map((v,i)=>'<sheet name="'+v+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
  files['xl/_rels/workbook.xml.rels']=bytes(doc+'<Relationships xmlns="'+pkg+'relationships">'+titles.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+ns+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>');
  function column(i){
   let name='';
   for(let n=i+1;n>0;n=Math.floor((n-1)/26))name=String.fromCharCode(65+(n-1)%26)+name;
   return name
  }
  function sheet(idx,columns,produce){
   const rows=[];let row=0;
   function append(arr){
    row++;
    rows.push('<row r="'+row+'">'+arr.map((v,i)=>{
     const cell='<c r="'+column(i)+row+'"';
     return typeof v==='number'?cell+'><v>'+v+'</v></c>':cell+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'
    }).join('')+'</row>')
   }
   append(columns);produce(append);
   const sizes=columns.map((s,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+(j===0?26:j===1?28:17)+'" customWidth="1"/>').join('');
   files['xl/worksheets/sheet'+idx+'.xml']=bytes(doc+'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>'+sizes+'</cols><sheetData>'+rows.join('')+'</sheetData></worksheet>')
  }
  sheet(1,['成员','完整归属','集合数'],add=>{for(const v of hits){const m=members.get(v);add([v,code(m),bits(m)])}});
  sheet(2,['精确组合','成员数','占并集比例'],add=>{for(const m of masks)add([code(m),counts[m],pct(counts[m],members.size)])});
  sheet(3,['成员','精确组合',...head.map((v,i)=>letters[i]+' · '+v)],add=>{for(const [v,m] of members)add([v,code(m),...sets.map((_,i)=>Number(Boolean(m&(1<<i))))])});
  sheet(4,['集合','名称','去重后成员数','重复项数'],add=>{
   head.forEach((v,i)=>add([letters[i],v,sets[i].size,duplicates[i]]));add(['并集',members.size]);add(['全部共有',counts[current.all]]);add(['匹配规则',current.ignore?'统一大写':'区分大小写']);add(['查询条件',queryTitle]);add(['结果数量',hits.length]);add(['数据来源',custom?'本地数据':'模拟示例'])
  });
  const buckets=Array.from({length:current.all+1},()=>[]);
  for(const [id,m] of members)buckets[m].push(id);
  sheet(5,masks.map(m=>'仅 '+code(m)),add=>{
   const sparse=[];
   for(const m of masks)buckets[m].forEach((id,i)=>{(sparse[i]??=[])[m-1]=id});
   sparse.forEach(add)
  });
  return new Blob([fflate.zipSync(files,{level:3})],{type:type+'sheet'})
 }
 function save(blob,ext){
  const a=link(blob,'集合分析'+(custom?'':'-模拟')+'.'+ext);
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function book(){
  try{save(xlsx(),'xlsx')}catch(e){alert('工作簿生成失败，请减少数据量后再试。')}
 }
 function hit(e){
  const el=e.target.closest('[data-zone]');
  if(el)return +el.dataset.zone;
  if(e.target.localName==='text'||view(current.n,cfg)===upset)return 0;
  let m=0;
  const svg=e.target.closest('svg');
  if(!svg)return 0;
  for(const shape of svg.querySelectorAll('[data-shape]')){
   const local=new DOMPoint(e.clientX,e.clientY).matrixTransform(shape.getScreenCTM().inverse());
   if(shape.isPointInFill(local))m|=1<<Number(shape.dataset.shape)
  }
  return m
 }
 function wire(){
  $('vnNum').replaceChildren(...Array.from({length:maxSets-1},(_,i)=>new Option(i+2,i+2)));
  $('vnNum').onchange=e=>{collect();fields(+e.target.value)};
  $('vnBlank').onclick=()=>{collect();draft.forEach(v=>v.raw='');fields(draftCount)};
  $('vnTable').onclick=()=>{if(!$('vnFields').hidden)try{$('raw').value=listsToText();tab(false)}catch(e){$('error').textContent=e.message}};
  $('vnLists').onclick=()=>{
   if(!$('vnFields').hidden)return;
   try{const {head,table}=parse($('raw').value);prepare(head,table);fillFields(head,table)}catch(e){$('error').textContent=e.message}
  };
  $('vnNumbers').onclick=e=>{const b=e.target.closest('button');if(b)setCount(+b.dataset.count)};
  $('vnViews').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled||view(current.n,cfg)===b.textContent)return;
   remember();cfg.setView=b.textContent;cfg.labels={};update()
  };
  $('vnTotals').onclick=e=>{const b=e.target.closest('button');if(b)open('all',1<<Number(b.dataset.set))};
  $('vnOp').onclick=()=>open();
  $('vnChips').onclick=e=>{const b=e.target.closest('button');if(b){queryMask^=Number(b.dataset.bit);calculate();$('vnChips').querySelector('[data-bit="'+b.dataset.bit+'"]').focus()}};
  $('vnAll').onclick=()=>{queryMask=current.all;calculate()};
  $('vnClear').onclick=()=>{queryMask=0;calculate()};
  $('vnMethod').onchange=$('vnK').onchange=$('vnFormula').oninput=calculate;
  $('vnSearch').oninput=()=>{$('vnScope').value=$('vnSearch').value?'all':'hit';filter()};
  $('vnScope').onchange=filter;
  $('vnBack').onclick=()=>{page--;showPage()};$('vnNext').onclick=()=>{page++;showPage()};
  $('vnDetail').ontoggle=showRegions;
  $('vnRegions').onclick=e=>{const b=e.target.closest('button');if(b)open('exact',+b.dataset.region)};
  $('vnTxt').onclick=()=>save(new Blob([hits.join('\r\n')+'\r\n'],{type:'text/plain;charset=utf-8'}),'txt');
  $('vnExcel').onclick=book;
  $('vnExport').onclick=()=>{if(open('all',current.all,false))book()};
  $('vnCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(hits.join('\n'));$('vnCopy').textContent='已复制';setTimeout(()=>$('vnCopy').textContent='复制名单',1600)}
   catch{const el=document.createElement('textarea');el.value=hits.join('\n');$('vnExplorer').append(el);el.select();el.scrollIntoView();el.onblur=()=>el.remove()}
  };
  for(const id of ['paper','large']){
   const container=$(id);
   let start;
   container.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
   container.addEventListener('click',e=>{
    if(mode!==4||!current||!valid||e.target.closest('.close'))return;
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const m=hit(e);
    if(m){unpick();open('exact',m)}
   });
   container.addEventListener('keydown',e=>{
    if(mode===4&&['Enter',' '].includes(e.key)&&e.target.dataset.zone){
     e.preventDefault();open('exact',+e.target.dataset.zone)
    }
   })
  }
 }
 wire();
 return {pack,initial,prepare,index,sample,chart,view,predicate,refresh,enter,startEditor,closeEditor,getInput,tab,hues,positions};
})();


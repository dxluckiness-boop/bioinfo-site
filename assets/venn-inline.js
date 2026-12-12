'use strict';
// All working lists stay in this browser tab. Names never contain the computed totals.
const VennInline=(()=>{
 const el=id=>document.getElementById(id);
 const pane=el('vnTotals'),letters='ABCDEFGHIJ';
 const names=()=>entries.slice(0,n).map((v,i)=>v.name.trim()||'Set '+letters[i]);
 const split=s=>s.split(/\r\n|\r|\n/).map(v=>v.trim()).filter(Boolean);
 const blank=i=>({name:'Set '+letters[i],raw:''});
 const pencil='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m14 5 5 5M4 20l4.7-1 12-12a2.3 2.3 0 0 0-3.4-3.4l-12 12Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
 let entries=[],n=0,boundRows=null,initial=true,issue='',target=null,down=null,ownFile=false;
 const identity=i=>letters[i]+' 组';
 const field=(i,sel)=>pane.children[i]?.querySelector(sel);
 const prompt='每行一个成员，也可从 Excel 一次粘贴多列。';
 function resize(next){
  n=next;
  while(entries.length<n)entries.push(blank(entries.length));
 }
 function mount(){
  pane.replaceChildren();
  pane.dataset.cols=n===2||n===4?2:3;
  pane.style.setProperty('--setCount',n);
  for(let i=0;i<n;i++){
   const box=document.createElement('section');
   box.className='vn-entry';
   box.dataset.index=i;
   box.innerHTML='<div class="vn-entry-top"><b>'+letters[i]+'</b><label title="点击修改集合名"><input class="vn-name" type="text" placeholder="集合名称" aria-label="'+identity(i)+'名称" maxlength="100" autocomplete="off" spellcheck="false">'+pencil+'</label><button class="vn-total" type="button" data-set="'+i+'" aria-label="查看 '+identity(i)+' 成员"></button></div>'+
    '<textarea class="vn-raw" aria-label="'+identity(i)+'名单" spellcheck="false" autocomplete="off" placeholder="粘贴 '+letters[i]+' 组名单，每行一项"></textarea>';
   const name=box.querySelector('input'),raw=box.querySelector('textarea');
   name.value=entries[i].name;raw.value=entries[i].raw;
   name.addEventListener('focus',()=>name.select());
   name.addEventListener('change',()=>{name.value=name.value.trim()});
   name.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();raw.focus()}
   });
   name.addEventListener('input',e=>{if(!e.isComposing)editName(i,name.value)});
   name.addEventListener('compositionend',()=>editName(i,name.value));
   raw.addEventListener('paste',e=>paste(e,i));
   raw.addEventListener('input',e=>{if(!e.isComposing)editRaw(i,raw.value)});
   raw.addEventListener('compositionend',()=>editRaw(i,raw.value));
   pane.append(box);
  }
 }
 function editName(i,value){
  entries[i].name=value;
  commit()
 }
 function editRaw(i,value){
  if(entries[i].raw===value)return;
  entries[i].raw=value;initial=false;
  commit()
 }
 function paste(e,i){
  const input=e.clipboardData?.getData('text/plain');
  if(!input)return;
  e.preventDefault();
  if(input.length>2097152)return error('内容超过 2 MB，请减少条目数量。');
  const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
  let data=text.split('\n').map(row=>row.split('\t'));
  let cols=1;
  for(const row of data)cols=Math.max(cols,row.length);
  if(i+cols>10)return error('一次最多输入 10 组，请从 A 组开始粘贴或减少列数。');
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(input))return error('名单含不可用字符，请检查后再粘贴。');
  if(data.length>10001)return error('每列最多 10,000 个成员。');
  const header=el('vnHeaders').checked?data.shift():null;
  if(header&&(!data.length||header.length!==cols||header.some(s=>!s.trim()||s.length>100)))return error('请提供完整表头和成员数据，或取消勾选“首行是组名”。');
  if(cols===1&&!header&&data.length===1&&/[,，;；]/.test(text))data=text.split(/[,，;；]/).map(v=>[v]);
  if(cols>1&&entries.slice(i,i+cols).some(item=>item.raw.trim())&&!confirm('用粘贴的 '+cols+' 列替换从 '+identity(i)+' 开始的名单？'))return;
  const replaceEmpty=i===0&&cols>1&&entries.slice(0,n).every(item=>!item.raw.trim());
  const num=replaceEmpty?cols:Math.max(n,i+cols);
  const grow=num!==n;
  if(grow)resize(num);
  for(let j=0;j<cols;j++){
   const item=entries[i+j];
   if(header)item.name=header[j].trim();
   const body=data.map(r=>(r[j]||'').trim()).filter(Boolean).join('\n');
   if(cols===1&&!header&&item.raw){
    const previous=el('vnTotals').children[i].querySelector('textarea');
    const before=item.raw.slice(0,previous.selectionStart),after=item.raw.slice(previous.selectionEnd);
    item.raw=before+(before&&!before.endsWith('\n')?'\n':'')+body+(after&&!after.startsWith('\n')?'\n':'')+after
   }else item.raw=body
  }
  initial=false;
  if(grow)mount();
  for(let j=i;j<i+cols;j++){
   field(j,'input').value=entries[j].name;
   field(j,'textarea').value=entries[j].raw
  }
  commit(true);
  if(grow)field(i,'textarea').focus({preventScroll:true})
 }
 function error(msg){
  issue=msg;
  el('vnInlineError').textContent=msg;
  el('vnInlineError').hidden=false;
  el('save').disabled=el('vnOp').disabled=el('vnExport').disabled=true;
  el('vnStatus').textContent='请先检查名单';
  el('vnAdvice').textContent='数据未完整应用，当前不能导出。';
  document.body.classList.add('vn-incomplete');
 }
 function commit(newList=false){
  try{
   const changedSize=n!==rows.head.length,head=names();
   if(entries.slice(0,n).some(item=>!item.name.trim()))invalid('请填写每一组的名称。');
   const table=initial?parse(Venn.sample(n)).table:[];
   if(!initial){
    const columns=entries.slice(0,n).map(v=>split(v.raw)),len=Math.max(...columns.map(v=>v.length));
    if(len>10000)invalid('每组最多 10,000 行，请缩减名单。');
    if(columns.reduce((s,g)=>s+g.join('\n').length,0)>2097152)invalid('名单总大小超过 2 MB，请拆分后再试。');
    for(let r=0;r<len;r++)table.push(columns.map(col=>col[r]||''))
   }
   const next=Venn.prepare(head,table,true);
   if(newList||changedSize||custom===initial){
    cfg.labels={};past=[];el('undo').disabled=true;
    el('retry').hidden=true
   }
   issue='';
   rows=next;boundRows=rows;custom=!initial;
   rawText=Venn.pack(head,head.map((_,i)=>table.map(r=>r[i])));
   // Avoid replacing input elements or their selection while the user types.
   present(!changedSize);
  }catch(e){error(e.message)}
 }
 function setCount(count){
  if(count===n)return;
  if(n>6&&count<=6)cfg.setView='韦恩图';
  if(initial){
   const before=Venn.sample(n);
   const oldNames=parse(before).head,newNames=parse(Venn.sample(count)).head;
   resize(count);
   entries.slice(0,n).forEach((v,i)=>{if(!oldNames[i]||oldNames[i]===v.name)v.name=newNames[i]})
  }else resize(count);
  mount();commit(true)
 }
 function collapse(on){
  pane.classList.toggle('folded',on);
  el('vnCollapse').setAttribute('aria-expanded',String(!on));
  el('vnCollapse').textContent=on?'展开名单':'收起名单';
 }
 function reset(){
  boundRows=null;n=0;entries=[];issue='';initial=true;
  pane.replaceChildren();collapse(false);
  el('vnHeaders').checked=false;
  el('vnFileLabel').hidden=true;el('vnFilename').value='';ownFile=false;
  document.body.classList.remove('vn-incomplete');
  el('vnRename').hidden=true;target=null;
  el('vnFocus').hidden=mode!==4;
 }
 function ready(){return !issue}
 function sync(model){
  if(rows!==boundRows){
   boundRows=rows;initial=!custom;issue='';n=model.n;
   entries=rows.head.map((name,i)=>({name,raw:initial?'':rows.table.map(row=>row[i]).filter(Boolean).join('\n')}));
   mount()
  }
  const missing=[];
  for(let i=0;i<n;i++){
   const box=pane.children[i],count=model.sets[i].size;
   box.style.setProperty('--vcolor',cfg.colors[i]||Venn.hues[i]);
   box.querySelector('input').title=model.head[i];
   const button=box.querySelector('button');
   button.textContent=count;
   button.title='查看 '+identity(i)+' · '+count+' 个成员 · 已去重 '+model.duplicates[i]+' 项';
   if(count===0)missing.push(letters[i])
  }
  el('vnQuickInfo').textContent=initial?'粘贴第一组后会清除各组示例成员。可一次粘贴 Excel 多列。':prompt;
  if(!issue){
   el('vnInlineError').hidden=true;
   if(missing.length){
    el('vnQuickInfo').textContent='请继续填写 '+missing.join('、')+' 组。预览中按空集显示，填齐后可导出。';
    el('vnStatus').textContent='已填写 '+(n-missing.length)+' / '+n+' 组';
    el('vnAdvice').textContent='待填写 '+missing.join('、')+' 组';
   }
  }
  const blocked=!!issue||!!missing.length;
  document.body.classList.toggle('vn-incomplete',blocked);
  el('vnOp').disabled=el('vnExport').disabled=blocked;
  el('vnFileLabel').hidden=false;
  filename();
  el('pickNote').textContent=el('vennPosition')?'单击标签改名或选择位置，拖动可微调，点数字查看名单':'单击标签改组名，点数字查看名单，拖动文字调整位置';
  return !blocked
 }
 function canQuery(){
  if(!ready()||document.body.classList.contains('vn-incomplete'))return false;
  if(custom&&!me.name){login();return false}
  return true
 }
 function filename(){
  const name=el('vnFilename');
  el('vnExtension').textContent='.'+el('format').value;
  if(!ownFile&&document.activeElement!==name)name.value=(cfg.title.trim()||'多集合韦恩图')+'-'+n+'组'+(initial?'-模拟':'')
 }
 function outputName(){
  const base=el('vnFilename').value.trim().replace(/\.(png|svg)$/i,'')
   .replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,100);
  return base&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(base)?base:'多集合韦恩图-'+n+'组'
 }
 function endRename(save){
  if(target===null)return;
  const changed=el('vnRenameInput').value.trim(),k=target;
  if(save&&k!=='title'){
   if(!changed||entries.slice(0,n).some((o,i)=>i!==k&&o.name.trim().toLowerCase()===changed.toLowerCase())){
    el('vnRenameInfo').textContent='请使用非空、不同的集合名。';
    el('vnRenameInput').focus();return
   }
   if(entries[k].name!==changed){field(k,'input').value=changed;editName(k,changed)}
   const position=el('vennPosition');
   if(position&&!el('vnPositionRow').hidden&&position.value!==el('vnPosition').value){
    position.value=el('vnPosition').value;
    position.dispatchEvent(new Event('input',{bubbles:true}))
   }
  }else if(save&&k==='title'){
   remember();cfg.title=changed;el('title').value=changed;draw()
  }
  target=null;el('vnRename').hidden=true;unpick()
 }
 function rename(k,node){
  const box=node.getBoundingClientRect(),form=el('vnRename'),input=el('vnRenameInput');
  const isTitle=k==='title';
  target=k;
  el('vnPositionRow').hidden=isTitle||!el('vennPosition');
  el('vnPosition').value=cfg.vennPosition;
  el('vnRenameLabel').textContent=isTitle?'图表标题':'修改 '+identity(k)+' 名称';
  el('vnRenameInfo').textContent=isTitle?'留空可移除标题。回车保存，Esc 取消。':'成员数随名单自动计算。回车保存，Esc 取消。';
  input.maxLength=isTitle?140:100;
  input.value=isTitle?cfg.title:entries[k].name;
  form.hidden=false;
  form.style.left=Math.max(8,Math.min(innerWidth-form.offsetWidth-8,(box.left+box.right-form.offsetWidth)/2))+'px';
  form.style.top=Math.max(8,Math.min(innerHeight-form.offsetHeight-8,box.bottom+form.offsetHeight+18<innerHeight?box.bottom+8:box.top-form.offsetHeight-8))+'px';
  input.focus({preventScroll:true});input.select()
 }
 function wire(){
  el('vnPosition').replaceChildren(...Venn.positions.map(v=>new Option(v,v)));
  el('vnFocus').onclick=()=>{
   collapse(false);
   const first=entries.slice(0,n).findIndex(item=>!item.raw.trim());
   const area=field(Math.max(0,first),'textarea');
   area.focus();area.select()
  };
  el('vnClearInputs').onclick=()=>{
   if(!initial&&entries.some(v=>v.raw)&&!confirm('清空所有名单并保留集合名称？'))return;
   entries.forEach(v=>v.raw='');initial=false;collapse(false);mount();commit(true);
   field(0,'textarea').focus()
  };
  el('vnCollapse').onclick=()=>collapse(!pane.classList.contains('folded'));
  el('vnRestore').onclick=()=>{el('sample').click()};
  el('vnFilename').oninput=e=>ownFile=!!e.target.value.trim();
  el('vnFilename').onfocus=e=>e.target.select();
  el('vnFilename').onblur=filename;
  el('format').addEventListener('change',()=>{if(mode===4)filename()});
  el('vnRename').onsubmit=e=>{e.preventDefault();endRename(true)};
  el('vnRename').onkeydown=e=>{
   if(e.key==='Escape'&&!e.isComposing){e.preventDefault();endRename(false)}
  };
  document.addEventListener('pointerdown',e=>{
   if(target!==null&&!el('vnRename').contains(e.target))endRename(false)
  },true);
  for(const id of ['paper','large']){
   const node=el(id);
   node.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
   function trigger(e){
    const v=e.target.closest('[data-rename]');
    if(mode!==4||!v)return;
    if(e.type==='keydown'&&![' ','Enter'].includes(e.key))return;
    if(e.type==='click'&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
    e.preventDefault();
    const key=v.dataset.rename;
    if(id==='large')el('large').close();
    rename(key==='title'?key:+key,id==='large'?el('paper').querySelector('[data-rename="'+key+'"]'):v)
   }
   node.addEventListener('click',trigger);node.addEventListener('keydown',trigger)
  }
 }
 wire();
 return {sync,canQuery,setCount,outputName,reset,ready}
})();

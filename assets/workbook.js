// Read only plain cell values from OOXML. No links, macros or formula evaluation.
function workbook(buffer){
 let bytes=0;
 const files=fflate.unzipSync(new Uint8Array(buffer),{filter(entry){
  if(!/^xl\/(workbook\.xml|_rels\/workbook.xml.rels|sharedStrings.xml|worksheets\/sheet\d+\.xml)$/.test(entry.name))return false;
  if((bytes+=entry.originalSize)>18000000)throw Error('工作簿解压后过大，请改用 CSV');
  return true
 }});
 function xml(key){
  if(!files[key])throw Error('工作簿缺少必要文件');
  const text=new TextDecoder().decode(files[key]);
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('不支持的工作簿格式');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.querySelector('parsererror'))throw Error('无法读取工作表');
  return doc
 }
 const items=(p,n)=>Array.from(p.getElementsByTagNameNS('*',n));
 const content=n=>items(n,'t').map(t=>t.textContent).join('');
 const shared=files['xl/sharedStrings.xml']?items(xml('xl/sharedStrings.xml'),'si').map(content):[];
 const paths=new Map(items(xml('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target').replace(/^\/?xl\//,'')]));
 const sheets=items(xml('xl/workbook.xml'),'sheet').filter(r=>[null,'visible'].includes(r.getAttribute('state'))).map(r=>({name:r.getAttribute('name'),key:'xl/'+paths.get(r.getAttribute('r:id'))})).filter(s=>files[s.key]);
 const go=['GO_BP','GO_CC','GO_MF'].map(n=>sheets.find(s=>s.name.toUpperCase()===n));
 if(go.every(Boolean))sheets.unshift({name:'合并 GO_BP、GO_CC、GO_MF',group:go});
 if(!sheets.length)throw Error('未找到可读工作表');
 function sheet(s){
  const rows=[];let max=0;
  for(const tr of items(xml(s.key),'row')){
   const row=[];
   for(const cell of items(tr,'c')){
    const type=cell.getAttribute('t');
    let v=items(cell,'v')[0]?.textContent;
    if(type==='inlineStr')v=content(cell);
    if(type==='s')v=shared[+v];
    if(type==='e'||(v==null&&items(cell,'f').length))throw Error('存在错误值或未缓存的公式，请先粘贴为值');
    if(!v)continue;
    const letters=(cell.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];
    const j=letters?[...letters].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1:row.length;
    if(j>149)throw Error('表格超过 150 列');
    row[j]=v;
   }
   if(row.length){rows.push(row);max=Math.max(max,row.length)}
   if(rows.length>10001)throw Error('单表最多 10000 行数据')
  }
  if(!rows.length)throw Error('当前工作表为空');
  return rows.map(r=>Array.from({length:max},(_,j)=>'"'+(r[j]||'').replaceAll('"','""')+'"').join(','))
 }
 return {names:sheets.map(s=>s.name),read(i){
  const s=sheets[i];
  if(!s.group)return sheet(s).join('\n');
  const all=s.group.map(sheet);
  if(!all.every(a=>a[0]===all[0][0]))throw Error('GO 分表表头不同，请分别选择');
  if(!all[0][0].toLowerCase().includes('"ontology"'))throw Error('合并需要 ONTOLOGY 列');
  return [all[0][0],...all.flatMap(a=>a.slice(1))].join('\n')
 }}
}
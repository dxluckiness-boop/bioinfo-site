'use strict';
const $=id=>document.getElementById(id);
let me={},mode=0,rows=[],custom=false,noticeTimer,downloadURL,order;
const go=['Inflammatory response','Response to oxidative stress','Protein phosphorylation','Cellular response to hypoxia','Regulation of apoptosis','Signal transduction','Cytokine production','Cell proliferation','Immune response','Cell migration','Protein binding','Cell adhesion'];
const kegg=['PI3K-Akt signaling pathway','MAPK signaling pathway','TNF signaling pathway','IL-17 signaling pathway','HIF-1 signaling pathway','Apoptosis','Toll-like receptor signaling','NF-kappa B signaling','Cell cycle','Focal adhesion','Ras signaling pathway','Autophagy'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function invalid(s){throw Error(s)}
function parse(raw){
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw))invalid('检测到不可用的控制字符');
 if(!raw||raw.length>2097152||raw.includes('�'))invalid('请使用 2 MB 内的 UTF-8 表格');
 raw=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const sep=raw.split('\n')[0].includes('\t')?'\t':',';
 let table=[],row=[],field='',quoted=false;
 for(let i=0;i<=raw.length;i++){
  const c=raw[i]??'\n';
  if(c==='"'){if(quoted&&raw[i+1]==='"'){field+='"';i++}else quoted=!quoted}
  else if(!quoted&&(c===sep||c==='\n')){
   row.push(field.trim());field='';
   if(c==='\n'){if(row.some(Boolean))table.push(row);row=[]}
  }else field+=c
 }
 if(quoted||table.length<2||table.length>10001)invalid('请检查引号、表头与数据行数（1–10000 行）');
 const head=table.shift(),norm=head.map(s=>s.toLowerCase().replace(/[_. -]/g,''));
 if(head.some(v=>!v)||(mode!==4&&new Set(norm).size!==head.length))invalid('表头不能为空或重复');
 return {head,norm,table}
}
const tools=[
 ['go','GO 分面气泡图','GO enrichment'],['kegg','KEGG 气泡图','KEGG pathway enrichment'],['bar','富集柱状图','Enriched pathways'],['volcano','差异火山图','Differential expression'],['venn','多集合韦恩图','Target overlap'],['heat','表达热图','Expression matrix'],['combo','GO 三合一柱图','Gene Ontology classification'],['gobar','GO 分面柱图','GO enrichment'],['stick','富集棒棒糖图','Pathway enrichment'],['category','KEGG 分类柱图','KEGG classification'],['cnet','基因概念网络','Gene–concept network'],['emap','富集网络图','Enrichment map'],['matrix','通路基因热图','Pathway–gene matrix'],['chord','基因通路弦图','Gene–pathway links'],['sankey','基因通路桑基图','Gene–pathway associations'],['dockheat','对接热图',''],['roc','多指标 ROC 曲线','ROC curve comparison'],['forest','临床森林图','Forest plot'],['boxplot','分组表达箱线图','Group expression comparison']
];
const palettes={
 '集合':['#4087df','#ee725b','#18a889','#9469d5','#efac29','#cd5d92'],
 '网药 R':['#A9CCE3','#EE9068','#9C5F6B','#469994','#8B81BC','#DAAE36'],
 'NPG':['#E64B35','#4DBBD5','#00A087','#3C5488','#F39B7F','#8491B4'],
 'Lancet':['#00468B','#ED0000','#42B540','#0099B4','#925E9F','#FDAF91'],
 'AAAS':['#3B4992','#EE0000','#008B45','#631879','#008280','#BB0021'],
 'JAMA':['#374E55','#DF8F44','#00A1D5','#B24745','#79AF97','#6A6599'],
 'NEJM':['#BC3C29','#0072B5','#E18727','#20854E','#7876B1','#6F99AD'],
 'JCO':['#0073C2','#EFC000','#868686','#CD534C','#7AA6DC','#003C67'],
 '自然色':['#239477','#DE6F26','#7669AB','#E7AB25','#65A3D6','#9B4D74'],
 '色盲友好':['#0072B2','#E69F00','#009E73','#CC79A7','#56B4E9','#D55E00']
};
const ontology=['BP','CC','MF'];
const goNames=[...go.slice(0,5),'Membrane raft','Cytoplasmic vesicle','Focal adhesion','Receptor complex','Cell surface','Protein kinase binding','Enzyme binding','Cytokine activity','Receptor ligand activity','Transcription factor binding'];
const genes=['AKT1','MAPK1','IL6','TNF','EGFR','JUN','TP53','VEGFA','STAT3','CASP3','SRC','MMP9','ESR1','MAPK3'];
const isGO=()=>[0,6,7].includes(mode),rel=()=>mode>=10&&mode<=14;
function example(){
 if(mode>=16&&mode<=18)return ExtraCharts.sample(mode);
 if(mode===15)return DockHeat.sample();
 if(mode===3)return 'Gene,log2FoldChange,padj\n'+Array.from({length:360},(_,i)=>{const x=3*Math.sin(i*53)*Math.cos(i*3.1);return ['G'+i,x.toFixed(3),Math.pow(10,-(Math.abs(x)+.25)*(1+Math.sin(i*21)*.76)).toFixed(6)].join(',')}).join('\n');
 if(mode===4)return Venn.sample(3);
 if(mode===5) return 'Gene,A1,A2,A3,B1,B2,B3\n'+Array.from({length:12},(_,i)=>['Gene '+(i+1),...Array.from({length:6},(_,j)=>(Math.sin(i*.56)*(j<3?1:-1)+.4*Math.cos(i*2+j)).toFixed(2))].join(',')).join('\n')
 if(rel())return 'Description,geneID,p.adjust\n'+kegg.slice(0,8).map((n,i)=>[n,genes.filter((g,j)=>(i*5+j*3+i*j)%13<5).join('/'),((i+1)**2*.00013).toFixed(5)].join(',')).join('\n');
 const list=isGO()?goNames:mode===9?['PI3K-Akt signaling pathway','MAPK signaling pathway','IL-17 signaling pathway','Toll-like receptor signaling','Apoptosis','Cell cycle','Pathways in cancer','Viral carcinogenesis','Purine metabolism','Glycolysis','Ribosome','RNA degradation']:kegg;
 const groups=['Environmental Information Processing','Organismal Systems','Cellular Processes','Human Diseases','Metabolism','Genetic Information Processing'];
 return 'Description,Category,Count,GeneRatio,p.adjust\n'+list.map((name,i)=>{
 const n=[38,28,33,20,23,18,30,13,21,26,35,24,18,29,14][i];
 return [name,isGO()?ontology[Math.floor(i/5)]:groups[Math.floor(i/2)],n,n+'/162',([.0002,.0013,.0051,.0124,.023,.0022,.0067,.008,.0234,.037,.0008,.004,.016,.021,.029][i])].join(',')
 }).join('\n')
}
function normalize(raw){
 const {table,head,norm}=parse(raw);
 const col=(...keys)=>norm.findIndex(s=>keys.includes(s));
 const num=(v,i)=>{if(!v||!Number.isFinite(Number(v))||Math.abs(Number(v))>1e12)invalid('第 '+(i+2)+' 行数值缺失或格式错误');return Number(v)};
 if(rel()&&col('gene')>=0&&col('pathway')>=0&&col('geneid')<0){
  const links=new Map();
  for(const r of table){
   const g=r[col('gene')],p=r[col('pathway')];
   if(!g||!p)invalid('边表中存在空的 gene 或 pathway');
   if(!links.has(p))links.set(p,new Set());
   links.get(p).add(g)
  }
  const data=Array.from(links,([name,set])=>({name,ids:[...set],n:set.size,p:null}));
  return Object.assign(data,{head,table,pLabel:'',valueName:'Count'})
 }
 const pIdx=['padjust','padj','fdr','adjustedpvalue','adjpval','qvalue','pvalue'].map(k=>col(k)).find(i=>i>=0);
 const groupIdx=col('category','class','ontology','ont','group','分类','type');
 const simple=mode===6&&head.length===3&&pIdx===undefined;
 if(head.length>150)invalid('最多 150 列');
 if(mode>=16&&mode<=18)return ExtraCharts.read(mode,head,norm,table,num);
 if(mode===15)return DockHeat.read(head,table,num);
 if(mode===4)return Venn.prepare(head,table);
 if(mode===5&&(head.length<3||head.length>17||table.length>40))invalid('热图支持 2–16 个样本、最多 40 行');
 const data=table.map((r,i)=>{
 if(r.length!==head.length)invalid('第 '+(i+2)+' 行列数不符');

 if(mode===5){if(!r[0])invalid('基因名不能为空');return [r[0],...r.slice(1).map(v=>num(v,i))]}
 const name=r[simple?0:col('description')>=0?col('description'):col('term','goterm','pathway','name','gene','symbol','基因','通路')];
 if(!name)invalid('请按模板提供名称列，检查第 '+(i+2)+' 行');
 const p=pIdx==null?null:num(r[pIdx],i);
 if(p!==null&&(p<0||p>1))invalid('显著性应在 0 到 1 之间');
 if(p===null&&[0,1,3,7,8].includes(mode))invalid('需要 p.adjust、padj、FDR 或 pvalue 列');
 if(mode===3)return {name,p,x:num(r[col('log2foldchange','log2fc','logfc')],i)};
 if(rel()){
 const ids=[...new Set((r[col('geneid','genes','geneids','symbols')]||'').split(/[/;,|\s]+/).filter(Boolean))];
 if(!ids.length)invalid('请提供 geneID 列，以 / 分隔基因');
 return {name,p,ids,n:ids.length}
 }
 let group=r[simple?1:groupIdx]||'';
 if(isGO()){
 const key=group.toLowerCase().replace(/[ _-]/g,'');
 group=({bp:'BP',cc:'CC',mf:'MF',biologicalprocess:'BP',cellularcomponent:'CC',molecularfunction:'MF'})[key]||group;
 if(group&&!ontology.includes(group)||!group&&mode===6)invalid('请检查分类列，GO 支持 BP、CC、MF 或英文全名');
 }
 if(mode===9&&!group)invalid('请提供 Category 分类');
 const n=num(r[simple?2:col('count','value','number','数量')],i);
 if(n<0||(!simple&&!Number.isSafeInteger(n)))invalid('Count 应为非负整数');
 const ratio=r[col('generatio','ratio')];
 const a=ratio?.split('/'),x=ratio?num(a[0],i)/(a.length===2?num(a[1],i):1):null;
 if(ratio&&(!(x>=0&&x<=1)||a.length>2||Number(a[1])<=0))invalid('检查 GeneRatio 第 '+(i+2)+' 行');
 return {name,n,p,x,group}
 });

 if(isGO()&&data.some(r=>r.group)&&data.some(r=>!r.group))invalid('请补全分类列');
 if(rel()&&new Set(data.map(r=>r.name)).size!==data.length)invalid('请先合并同名条目');
 data.head=head;data.table=table;data.pLabel=head[pIdx]||'';data.valueName=simple?head[2]:'Count';
 return data
}

let cfg,rawText='',zoom=1,past=[],busy=false,valid=true;
const selected=(i)=>[0,1,2,6,7,8,9].includes(i);
const chooseDefaults=()=>({
 setView:'韦恩图',vennPosition:'自动',autoSize:true,asPct:false,showEmpty:true,ignoreCase:false,letters:true,totals:true,columns:18,barColor:'#3461b6',
 labels:{},xt:8,w:mode===16?7.4:mode===17?8.6:mode===18?7.2:8,h:mode===16?5.8:mode===17||mode===18?5.6:6,title:tools[mode][2],font:'Arial',term:mode===6?8:8.5,legend:mode===4?10:8.5,x:10,y:8,titleSize:13,num:mode===4?16:mode===17||mode===18?8.5:7,grid:true,frame:true,values:mode===16,dec:mode===6||mode===17?2:0,
 angle:74,offset:4,bar:mode===18?.54:.76,radius:mode===17?4:mode===3?2:mode>=10&&mode<=14?9:7,edge:mode===16?1.9:mode===4?1.1:.6,opacity:mode===18?.32:mode===4?.37:.46,sim:.2,sort:'显著性升序',limit:mode===3?5:isGO()?6:rel()?8:12,metric:[1,8].includes(mode)?'GeneRatio':'Count',axis:'',ticks:'',paint:'显著性',fc:1,cut:.05,
 rocAutoDir:true,rocCI:true,forestLog:true,boxPoints:true,boxStats:true,boxExactP:false,
 colors:mode===4?[...Venn.hues]:[...palettes[mode===6?'自然色':rel()||mode>=16?'NPG':'网药 R']],low:mode===17?'#E64B35':'#e06663',high:mode===17?'#3C5488':'#327eba',palette:mode===4?'集合':mode===6?'自然色':rel()||mode>=16?'NPG':'网药 R',
 ...(mode===15?{...DockHeat.settings(0),heatScheme:'auto',heatReverse:false}:{})
});
const family=i=>[0,6,7].includes(i)?'go':[1,2,8,9].includes(i)?'kegg':i>=10&&i<=14?'rel':String(i);
function controls(){
 const c=cfg;
 const input=(k,name,attr,wide=false)=>'<label class="'+(wide?'wide':'')+'">'+name+'<input id="'+k+'" data-id="'+k+'" '+attr+' value="'+esc(c[k])+'"></label>';
 const num=(k,name,min,max,step=1)=>input(k,name,'type="number" min="'+min+'" max="'+max+'" step="'+step+'"');
 const text=(k,name)=>input(k,name,'maxlength="140"',true);
 const pick=(k,name,options,wide=false)=>'<label class="'+(wide?'wide':'')+'">'+name+'<select id="'+k+'" data-id="'+k+'">'+options.map(v=>'<option '+(c[k]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
 const check=(k,name)=>'<label class="switch"><input id="'+k+'" data-id="'+k+'" type="checkbox" '+(c[k]?'checked':'')+'>'+name+'</label>';
 const section=(name,content,open=true)=>content?'<details '+(open?'open':'')+'><summary>'+name+'</summary><div class="fields">'+content+'</div></details>':'';
 const enrich=selected(mode),combo=mode===6,bar=[2,6,7,9].includes(mode);
 const colors=mode===5||mode===3||mode===17?0:mode===4?rows.head.length:mode===16||mode===18?Math.min(6,rows.length):mode===9||rel()?6:3;
 const gradient=[0,1,2,3,5,7,8,11,17].includes(mode);
 const labels=mode===4?rows.head.map((_,i)=>String.fromCharCode(65+i)):isGO()?ontology:[];
 const presets='<div class="wide" id="swatches">'+Object.entries(palettes).map(([k,v])=>'<button data-pal="'+k+'" aria-pressed="'+(k===c.palette)+'"><span style="background:linear-gradient(to right,'+v.map((col,i)=>col+' '+i*100/6+'% '+(i+1)*100/6+'%').join(',')+')"></span>'+k+'</button>').join('')+'</div>';
 const boxes='<div class="colors">'+c.colors.slice(0,colors).map((v,i)=>'<label>'+(labels[i]||'色 '+(i+1))+'<input type="color" id="color'+i+'" data-id="color'+i+'" value="'+v+'"></label>').join('')+'</div>';
 const vnStyle=mode===4?(check('asPct','显示百分比')+check('ignoreCase','统一大写')+
  (Venn.view(rows.head.length,c)==='UpSet 矩阵'?num('columns','显示前 N 个组合',1,32)+input('barColor','柱形颜色','type="color"'):
   pick('vennPosition','标签位置',Venn.positions,true)+
   check('showEmpty','显示零值')+check('autoSize','字号自动适配')+check('letters','显示组号')+check('totals','显示各组总数')+
   check('frame','轮廓线')+num('edge','线宽（pt）',.1,4,.1))+'<p id="vnToolsStyle"></p>'):'';
 const heat=mode===15,ring=heat&&c.heatLayout===DockHeat.layouts[2];
 const templates=(heat?DockHeat.layouts.map((v,i)=>'<option value="heat-'+i+'">'+v+'</option>').join(''):'')+figureStyles.map((s,i)=>s.tool==='*'||[s.tool].flat().includes(tools[mode][0])?'<option value="'+i+'">'+esc(s.name)+'</option>':'').join('');
 const settings='<div class="stylebar"><select aria-label="应用作图样式" id="styleChoice"><option value="">一键应用样式…</option>'+templates+'</select><button type="button" id="styleExport" title="导出不含数据和标题的样式 JSON">导出样式</button></div>'+section('内容与映射',(heat?pick('heatLayout','热图样式',DockHeat.layouts,true)+'<div class="wide" style="font-size:12px;line-height:1.65"><div style="height:7px;border-radius:5px;margin:3px 0 5px;background:linear-gradient(90deg,'+DockHeat.scheme(c).colors.join(',')+')"></div>低值 → 高值　灰格为缺失值<br>'+(ring?'靶点按 Ward 聚类，化合物按原顺序从内向外排列。建议至少 8 个靶点。':c.heatLayout===DockHeat.layouts[1]?'靶点和化合物分别按 Ward 聚类。':'行是靶点，列是化合物，保留原顺序。')+'</div>':'')+text('title','图表标题')+vnStyle+
 (enrich||rel()||mode===3?num('limit',mode===3?'标注数量':isGO()||mode===9?'每类 Top N':'Top N',1,mode>=10?18:50)+pick('sort','排序依据',mode===3?['显著性升序','原始顺序']:['显著性升序','Count 降序','原始顺序']):'')+
 (enrich?pick('metric','数值映射',['Count','GeneRatio','−log10(P)'])+(gradient?pick('paint','颜色映射',['显著性','分类配色']):''):'')+
 (mode===3?num('fc','|log₂FC| 下限',.01,100,.1)+num('cut','P 值上限',.000001,1,.001)+check('values','标注基因'):'')+
 (mode===11?num('sim','Jaccard 下限',0,1,.05):'')+
 (mode===16?check('rocAutoDir','自动识别反向指标')+check('rocCI','图例显示 95% CI')+check('values','标注最佳约登点'):'')+
 (mode===17?check('forestLog','对数刻度（推荐 OR/HR）')+num('cut','显著性 P 阈值',.0001,1,.01)+num('dec','小数位数',1,4,1):'')+
 (mode===18?check('boxPoints','显示原始散点')+check('boxStats','Welch t 检验显著性')+check('boxExactP','显示精确 P 值')+check('values','显示样本量 n'):''))+
 (heat?section('科研配色',DockHeat.swatches(c)+check('heatReverse','反转色阶')+'<button id="heatDefault" type="button" class="accent">恢复默认配色</button>'):section('色彩方案',presets+(gradient?input('low',mode===5?'正值':mode===3?'上调':mode===17?'风险项 (>1)':'低 P 值','type="color"')+input('high',mode===5?'负值':mode===3?'下调':mode===17?'保护项 (<1)':'高 P 值','type="color"'):'')+(colors?boxes:'')+
 '<label class="wide">自定义颜色 · 空格分隔<input id="customPalette" placeholder="#25A17C #D96622 #6C73B2"></label><div class="row wide"><button id="applyColors" class="accent">应用色值</button><button id="shuffle">随机配色</button></div>'))+
 section('画布与字体',num('w','宽度（英寸）',4,16,.1)+num('h','高度（英寸）',4,18,.1)+pick('font','字体',['Arial','Times New Roman','Georgia','Microsoft YaHei'],true)+
 [['titleSize','标题'],['term','条目 / 基因'],['legend','图例'],['x','坐标标题'],['xt','X 轴刻度'],['y','Y 轴刻度'],['num','标注']].filter(([k])=>['titleSize','legend'].includes(k)||k==='term'&&![4,16].includes(mode)||k==='num'&&(enrich||[4,5,12,17,18].includes(mode)||heat&&!ring)||k==='x'&&(enrich||[3,16,17,18].includes(mode))||k==='xt'&&(enrich&&mode!==6||[3,16,17].includes(mode))||k==='y'&&[3,5,6,12,15,16,18].includes(mode)).map(([k,l])=>num(k,(heat&&k==='term'?'靶点':heat&&k==='y'?'化合物':mode===17&&k==='term'?'变量名':mode===18&&k==='term'?'组名':l)+'（pt）',4,30,.5)).join(''))+
 section('图形与坐标',(enrich||[3,16,17,18].includes(mode)?text('axis',mode===18?'Y 轴标题 · 留空自动':mode===17?'森林列标题 · 留空自动':'数值轴标题 · 留空自动')+check('grid',mode===17?'隔行底纹':'网格线'):'')+
 (enrich?text('ticks',(combo?'Y':'X')+' 轴刻度 · 例如 0,10,20,30')+num('offset','左侧偏移（pt）',0,60):'')+
 (heat?check('frame','白色格线')+(ring?'':check('values','标注数值')+num('dec','小数位数',0,5)):'')+
 (enrich||[5,12].includes(mode)?check('frame',combo?'条目框线':'保留框线')+check('values','标注数值')+num('dec','小数位数',0,5):'')+
 ([16,18].includes(mode)?check('frame','保留框线'):'')+
 (bar||mode===18?num('bar',mode===18?'箱体宽比例':'柱宽比例',.1,1,.05):'')+(combo?num('angle','条目旋转（°）',0,90):'')+
 ([0,1,3,8,10,11,16,17,18].includes(mode)?num('radius',mode===17?'方块大小（pt）':mode===18?'散点大小（pt）':'点半径（pt）',.5,16,.5):'')+
 ([10,16].includes(mode)?num('edge',mode===16?'曲线宽（pt）':'线宽（pt）',.1,4,.1):'')+([4,13,14,18].includes(mode)?num('opacity','不透明度',.05,1,.05):''));
 const folded=[...$('settings').querySelectorAll('details:not([open]) summary')].map(v=>v.textContent);
 $('settings').innerHTML=settings;
 $('settings').querySelectorAll('details').forEach(d=>{if(folded.includes(d.firstChild.textContent))d.open=false});
 $('settings').querySelectorAll('[type=color][data-id]').forEach(el=>el.value=el.getAttribute('value'));
}
function remember(){past.push(structuredClone(cfg));if(past.length>50)past.shift();$('undo').disabled=false}
function update(){controls();draw()}
function failPlot(msg){$('warning').textContent=msg;$('warning').hidden=false;valid=false;$('save').disabled=true}
function dimensions(){
 const dpi=parseInt($('dpi').value),w=Math.round(cfg.w*dpi),h=Math.round(cfg.h*dpi);
 $('dpi').hidden=['svg','pdf'].includes($('format').value);
 $('dimensions').textContent=$('dpi').hidden?cfg.w+' × '+cfg.h+' in · '+$('format').value.toUpperCase():w+' × '+h+' px';return {w,h,dpi}
}
function draw(){
 try{
 const {svg,notes}=figure(rows,cfg,mode);if(mode===15)setZoom(zoom);
 if(/(?:width|height|cx|cy|x|y)="(?:NaN|Infinity|-Infinity)/.test(svg))invalid('数值范围异常，请检查输入');
 $('paper').innerHTML=svg;labelLayer();const complete=mode!==4||Venn.refresh();$('warning').hidden=!notes.length;$('warning').textContent=notes.join(' · ');
 $('save').disabled=busy||!complete;valid=complete;dimensions()
 }catch(e){failPlot(e.message)}
}
function setPalette(cols,k=''){
 remember();cfg.palette=k;
 cfg.colors=cfg.colors.map((v,i)=>cols[i]||v);cfg.low=cols[0];cfg.high=cols[1]||cfg.high;
 if([0,1,2,7,8].includes(mode)&&k==='网药 R'){cfg.low='#e06663';cfg.high='#327eba'}
 update()
}
$('settings').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(mode===15&&(b.dataset.heat||b.id==='heatDefault')){
  remember();cfg.heatScheme=b.dataset.heat||'auto';
  if(b.id==='heatDefault')cfg.heatReverse=false;
  update();return
 }
 if(b.id==='styleExport'){
  if(!valid)return toast('请先检查设置');
  const {title,axis,labels,ignoreCase,ticks,...style}=cfg;
  const content=JSON.stringify({tool:tools[mode][0],name:tools[mode][1]+'样式',settings:style},null,2);
  const a=document.createElement('a');a.download=tools[mode][0]+'.style.json';
  a.href=URL.createObjectURL(new Blob([content],{type:'application/json'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);return
 }
 if(b.dataset.pal)setPalette(palettes[b.dataset.pal],b.dataset.pal);
 if(b.id==='shuffle')setPalette(Array.from({length:mode===4?10:6},()=> '#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0')));
 if(b.id==='applyColors'){
 const v=$('customPalette').value.trim().split(/[,，\s]+/);
 if(v.length<2||v.length>(mode===4?10:6)||v.some(x=>!/^#[0-9a-f]{6}$/i.test(x)))return toast('请输入 2–'+(mode===4?10:6)+' 个 #RRGGBB 色值');
 setPalette(v)
 }
};
$('settings').onchange=e=>{
 if(e.target.id!=='styleChoice'||!e.target.value)return;
 if(mode===15&&e.target.value.startsWith('heat-')){
  remember();Object.assign(cfg,DockHeat.settings(+e.target.value.slice(5)),{labels:{}});update();return
 }
 const style=structuredClone(figureStyles[+e.target.value].settings);
 remember();
 if(style.colors){style.colors=cfg.colors.map((v,i)=>style.colors[i]||v);style.palette=''}
 if(style.vennPosition)for(const [k,o] of Object.entries(cfg.labels))if(/^label:\d+$/.test(k))o.dx=o.dy=0;
 Object.assign(cfg,style);update()
};
$('settings').oninput=e=>{
 const el=e.target,k=el.dataset.id;if(!k)return;
 const val=el.type==='checkbox'?el.checked:el.type==='number'?el.valueAsNumber:el.value;
 if(el.type==='number'&&(!Number.isFinite(val)||val<+el.min||val>+el.max||+el.step===1&&!Number.isInteger(val)))return failPlot('请检查参数，范围 '+el.min+' – '+el.max);
 remember();
 if(k==='heatReverse'){cfg.heatReverse=val;update();return}
 if(k==='heatLayout'){
  const i=DockHeat.layouts.indexOf(val);
  Object.assign(cfg,DockHeat.settings(i),{labels:{}});update();return
 }
 if(k.startsWith('color')){
  cfg.colors[+k.slice(5)]=val;
  if($('paint'))cfg.paint=$('paint').value='分类配色'
 }else cfg[k]=val;
 if(k==='vennPosition')for(const [key,style] of Object.entries(cfg.labels)){
  if(/^label:\d+$/.test(key))style.dx=style.dy=0
 }
 if((k==='low'||k==='high')&&$('paint'))cfg.paint=$('paint').value='显著性';
 if(el.type==='color'){cfg.palette='';document.querySelectorAll('[data-pal]').forEach(el=>el.setAttribute('aria-pressed','false'))}
 draw()
};
$('undo').onclick=()=>{if(past.length){cfg=past.pop();update()}$('undo').disabled=!past.length};
$('reset').onclick=()=>{remember();const ignore=cfg.ignoreCase;cfg=chooseDefaults();cfg.ignoreCase=ignore;if(!rows.every(v=>v.x!=null))cfg.metric='Count';if(!rows.pLabel)cfg.sort='原始顺序';update()};
const styleKey=()=>'plot.settings.'+(mode===4?'3.':'2.')+mode;
$('store').onclick=()=>{if(!valid)return toast('请先检查设置');const {title,axis,labels,ignoreCase,...style}=cfg;localStorage.setItem(styleKey(),JSON.stringify(style));toast('已在此浏览器保存本图样式，不含标题和数据')};
$('restore').onclick=()=>{const data=localStorage.getItem(styleKey());if(!data)return toast('当前图型还没有已存样式');remember();Object.assign(cfg,JSON.parse(data));update()};

function present(inlineOnly=false){
 const cell=(tag,v)=>'<'+tag+' title="'+esc(v)+'">'+esc(v)+'</'+tag+'>';
 $('table').innerHTML='<table><thead><tr>'+rows.head.map(v=>cell('th',v)).join('')+'</tr></thead><tbody>'+rows.table.slice(0,100).map(r=>'<tr>'+r.map(v=>cell('td',v)).join('')+'</tr>').join('')+'</tbody></table>';
 $('source').textContent=custom?'本地数据':'模拟示例';
 $('nrows').textContent=rows.length+' 行'+(rows.length>100?' · 预览前 100 行':'');
 if(!rows.every(v=>v.x!=null)&&cfg.metric==='GeneRatio')cfg.metric='Count';
 if(!rows.pLabel){cfg.sort='原始顺序';if(cfg.metric==='−log10(P)')cfg.metric='Count'}
 if(inlineOnly)draw();else update()
}
function accept(raw,local=true){
 const next=normalize(raw);cfg.labels={};past=[];$('undo').disabled=true;rows=next;rawText=raw;custom=local;
 present()
}
function choose(i){
 const before=mode,keep=custom&&family(i)===family(mode);
 if(custom&&!keep&&!confirm('不同图型需要更换数据，切换会清空当前表格。继续吗？'))return;
 mode=i;let next=keep?rawText:i===4?Venn.sample(Venn.initial()):example(),data;
 try{data=normalize(next)}catch(e){
  if(!confirm(e.message+'。是否改用模拟数据？')){mode=before;return}
  next=example();data=normalize(next)
 }
 rows=data;custom=keep&&next===rawText;rawText=next;cfg=chooseDefaults();past=[];$('undo').disabled=true;
 if(i===4&&new URLSearchParams(location.search).get('labels')==='top')cfg.vennPosition='正上方';
 Venn.enter();
 $('toolname').textContent=tools[i][1];
 $('tools').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===i));
 for(const opt of [...$('format').options])if(opt.value==='zip')opt.remove();
 if(mode===15)$('format').append(new Option('全套 ZIP','zip'));
 $('help').textContent=$('schema').textContent=mode===18?'支持宽表（每列一个分组，允许每组样本数不同，空值/NA 自动跳过）或两列长表（Group, Value）。支持 2–8 组，自动按 Welch t 检验与首组比较。':mode===17?'提供 Factor、HR/OR、Lower、Upper 四列，可选 Pvalue 列。支持最多 40 项，全为正数时自动采用对数刻度并标出 1 参考线。':mode===16?'支持原始二分类表（首列 Label 如 0/1，后接 1–6 列预测分数或基因表达量，自动算 AUC 与 95% CI），也支持预计算表（Model, FPR, TPR）。':mode===15?'首列为化合物名，后面每列一个靶点，填入对接分数（kcal/mol）。空格、NA 或 NaN 表示缺失。支持 40 行 × 60 个靶点。全套 ZIP 含 PNG、SVG、PDF 和来源记录。':rel()?'Description、geneID（用 / 分隔基因），可附 p.adjust。同一条目内基因去重。也可导入 gene、pathway 两列边表。':[
 '建议提供 ONTOLOGY（BP / CC / MF）、Description、Count、p.adjust。GeneRatio 可用分数或小数。','Description、Count、GeneRatio、p.adjust，颜色按显著性连续映射。','Description、Count，可附 p.adjust。','Gene、log2FoldChange、padj。小于 1e−16 的值按 1e−16 绘制。','每列代表一组，首行为集合名。自动去空、去重，可选统一大写。支持 2–6 组韦恩图、2–10 组 UpSet。','首列基因名，后续 2–16 列为样本值。原值展示，最多 40 行。','兼容三列表（条目、类别、数值）和标准富集表。分类支持 BP、CC、MF 或英文全称。','Description、ONTOLOGY、Count、p.adjust，按类别分面。','Description、Count、GeneRatio、p.adjust。','Description、Category、Count，最多六类。'
 ][i];
 updateBridge(i);
 setZoom(1);present();
 if(i!==4)history.replaceState(null,'','?tool='+tools[i][0])
}
function updateBridge(i){
 const box=$('serviceBridge');if(!box)return;
 const item=i===15?['需要批量分子对接或 100 ns 动力学模拟？','支持 AutoDock Vina、PyMOL 三联图与 GROMACS 动力学验证。','docking.html','小分子对接流程 ↗','index.html?service=dock#inquiry','预约对接方案']:
  [3,5,16,17,18].includes(i)?['还没跑出差异表达、WGCNA 或机器学习结果？','支持 GEO/TCGA 队列整理、多算法特征筛选与联合分析。','omics.html','转录组联合流程 ↗','index.html?service=omics#inquiry','咨询联合分析']:
  ['只有中药 / 复方或疾病名称，还没整理富集结果？','提供靶点预测、PPI 网络、富集分析与可复现脚本。','pharm-formula.html','复方网药流程 ↗','index.html?service=pharm#inquiry','预约全套分析'];
 box.innerHTML='<div><strong>'+item[0]+'</strong><span>'+item[1]+'</span></div><div class="bridge-links"><a href="'+item[2]+'" target="_blank" rel="noopener">'+item[3]+'</a><a href="'+item[4]+'" target="_blank" rel="noopener">'+item[5]+'</a></div>'
}
const mini=[
 '<rect x="21" width="3" height="22" fill="#b3bfd3"/><circle cx="6" cy="5" r="3"/><circle cx="15" cy="12" r="4" fill="#ed775c"/><circle cx="8" cy="20" r="2.5"/>',
 '<circle cx="5" cy="18" r="3"/><circle cx="11" cy="10" r="3" fill="#9375ca"/><circle cx="20" cy="5" r="4.5" fill="#e66867"/><circle cx="18" cy="17" r="2"/>',
 '<path d="M2 2h22v5H2zm0 7h17v5H2zm0 7h12v5H2z"/>',
 '<path d="M2 3l9 18h4L24 3" fill="none" stroke="#3978dc" stroke-width="5" stroke-dasharray="2 2"/>',
 '<circle cx="8" cy="12" r="8" opacity=".8"/><circle cx="18" cy="12" r="8" fill="#e8705d" opacity=".7"/>',
 Array.from({length:16},(_,n)=>'<rect x="'+(n%4*6)+'" y="'+Math.floor(n/4)*6+'" width="5" height="5" fill="'+(n%3?'#3075d3':'#ef6767')+'" opacity="'+(.35+n%5*.15)+'"/>').join(''),
 '<path d="M2 21V6h6v15z"/><path fill="#e56f51" d="M10 21V2h6v19z"/><path fill="#9065c0" d="M18 21V9h6v12z"/>',
 '<path d="M2 2h17v4H2zm0 5h12v4H2z"/><path fill="#df725d" d="M2 13h13v4H2zm0 5h18v4H2z"/>',
 '<path stroke="#5278c0" d="M2 5h18M2 12h10M2 19h15"/><circle cx="20" cy="5" r="3"/><circle cx="12" cy="12" r="3" fill="#e56f51"/><circle cx="17" cy="19" r="3"/>',
 '<path d="M1 1h5v22H1zm7 0h13v6H8z"/><path fill="#e27349" d="M8 9h17v6H8zm0 8h10v6H8z"/>',
 '<path stroke="#597fa4" fill="none" d="M4 3l17 3-17 7 17 6L4 3M4 22L21 6"/><circle cx="4" cy="3" r="2"/><circle cx="4" cy="13" r="2"/><circle cx="4" cy="22" r="2"/><circle cx="21" cy="6" r="4" fill="#d67854"/><circle cx="21" cy="19" r="4" fill="#e3ad57"/>',
 '<path stroke="#7a849b" fill="none" d="M4 11L14 4 22 15 10 21zM4 11l18 4M14 4l-4 17"/><circle cx="4" cy="11" r="3"/><circle cx="14" cy="4" r="4" fill="#d65e41"/><circle cx="22" cy="15" r="3"/><circle cx="10" cy="21" r="3"/>',
 '<path d="M1 1h6v6H1zm8 8h6v6H9zm8-8h6v6h-6zM1 17h6v6H1zm16 0h6v6h-6z"/>',
 '<circle cx="13" cy="12" r="10" fill="none" stroke="#4483d8" stroke-width="3" stroke-dasharray="8 2"/><path d="M4 8Q15 12 21 6Q10 10 5 19Q15 10 21 17" fill="none" stroke="#e57255" stroke-width="2"/>',
 '<path d="M2 4C15 4 10 17 24 17M2 18C13 18 12 4 24 4" stroke="#4782ce" stroke-width="5" fill="none"/><path d="M2 10Q15 9 24 12" stroke="#e87852" stroke-width="4"/>'
];
mini.push('<path d="M3 4h4v16H3m4-8h4" fill="none" stroke="#426294"/><path d="M12 2h6v6h-6zm7 7h6v6h-6zm-7 7h6v6h-6z" fill="#3c5488"/><path d="M19 2h6v6h-6zm-7 7h6v6h-6zm7 7h6v6h-6z" fill="#e64b35"/>');
mini.push('<path d="M3 21L23 3" stroke="#9aa6b8" stroke-dasharray="2 2" fill="none"/><path d="M3 21Q5 6 23 3" stroke="#E64B35" stroke-width="2" fill="none"/><path d="M3 21Q9 11 23 3" stroke="#3C5488" stroke-width="1.8" fill="none"/>');
mini.push('<path d="M12 2v20" stroke="#9aa6b8" stroke-dasharray="2 2"/><path d="M8 6h14M5 12h12M11 18h13" stroke="#3C5488" stroke-width="1.4"/><rect x="13" y="4" width="4" height="4" fill="#E64B35"/><rect x="9" y="10" width="4" height="4" fill="#3C5488"/><rect x="16" y="16" width="4" height="4" fill="#E64B35"/>');
mini.push('<path d="M7 4v16M19 6v14" stroke="#3C5488" stroke-width="1.2"/><rect x="4" y="8" width="6" height="8" fill="#4DBBD5" stroke="#3C5488"/><rect x="16" y="10" width="6" height="7" fill="#E64B35" opacity=".75" stroke="#B83B28"/>');
for(const [label,idx] of [['富集分析',[0,6,7,1,9,2,8]],['基因与通路',[13,14,10,11,12]],['组学与集合',[3,5,15,4]],['临床与模型',[16,17,18]]]){
 const h=document.createElement('h3');h.textContent=label;$('tools').append(h);
 for(const i of idx){
  const b=document.createElement('button');b.dataset.mode=i;
  b.innerHTML='<svg viewBox="0 0 26 24" fill="#3375cf" aria-hidden="true">'+mini[i]+'</svg>'+tools[i][1];
  b.onclick=()=>{if(i!==mode)choose(i)};$('tools').append(b)
 }
}
$('total').textContent=tools.length+' 种';
function toast(v){clearTimeout(noticeTimer);$('notice').textContent=v;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3300)}
function refresh(data){
 me=data;
 $('account').textContent=me.name?'我的账户 · '+me.balance+' 次':'登录 / 注册';
 $('cost').textContent=me.name?'每次导出消耗 1 次 · 剩余 '+me.balance+' 次':'注册赠送 3 次导出 · 预览免费';
 $('user').textContent=(me.name||'');
 $('profile').hidden=!me.email;
 if(!$('wallet').open)$('contactWechat').value=me.wechat||'';
 $('credits').textContent='剩余 '+me.balance+' 次';
 const wb=$('walletBridge');
 if(wb){
  const zero=!!me.name&&me.balance<=0;
  wb.classList.toggle('urgent',zero);
  $('walletBridgeTitle').textContent=zero?'免费导出额度已用完？两步继续出图':'需要更多导出额度或完整数据分析？';
  $('walletBridgeDesc').textContent=zero?'可在上方输入小红书 / 交流群活动口令立即领额度，或加微信备注注册邮箱沟通增额与定制分析。':'加微信备注注册邮箱即可沟通增额、审稿返修精修，或委托网络药理学、转录组与分子对接全套分析。';
 }
 $('history').replaceChildren(...(me.events||[]).map(e=>{const el=document.createElement('div');el.textContent=new Date(e.ts).toLocaleString()+' · '+e.kind+' '+(e.delta>0?'+':'')+e.delta;return el}));
}
async function requestAccount(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
 const result=await r.json();if(!r.ok){if(result.error==='请先登录')refresh({});invalid(result.error)}return result
}
async function api(path,data){
 const result=await requestAccount(path,data);refresh(result)
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('logout').onclick=async()=>{await api('logout',{});reset()};
$('remove').onclick=async()=>{if(confirm('永久删除此账户、联系方式和所有额度记录？')){await api('delete',{});reset()}};
function reset(){location.reload()}
$('refs').onclick=()=>$('sources').showModal();
$('sample').onclick=()=>{if(!custom||confirm('替换为模拟数据？'))accept(mode===4?Venn.sample(rows.head.length):example(),false)};
$('paste').onclick=$('edit').onclick=()=>{
 if(mode===4)return Venn.startEditor(rows.head.length);
 if(!me.name)return login();
 $('raw').value=rawText;$('error').textContent='';$('editor').showModal();$('raw').select()
};
$('fill').onclick=()=>{$('sheetBox').hidden=true;if(mode===4){Venn.tab(false);$('raw').value=Venn.sample(+$('vnNum').value)}else $('raw').value=example()};
$('editor').onclose=()=>{Venn.closeEditor();$('sheetBox').hidden=true;$('sheet').onchange=null;$('raw').value=''};
$('apply').onclick=()=>{try{accept(Venn.getInput());$('editor').close()}catch(e){$('error').textContent=e.message}};
async function loadFile(f){
 if(!f)return;
 if(mode===4)Venn.tab(false);
 $('sheetBox').hidden=true;$('sheet').onchange=null;$('raw').value='';
 if(f.size>2097152||!/[.](xlsx|csv|txt|tsv)$/i.test(f.name))return $('error').textContent='请使用 2 MB 内的 XLSX、CSV、TSV 或 TXT';
 try{
  if(/\.xlsx$/i.test(f.name)){
   const book=workbook(await f.arrayBuffer()),sel=$('sheet');
   sel.replaceChildren(...book.names.map((name,i)=>new Option(name,i)));
   $('sheetBox').hidden=false;
   const k=book.names.findIndex(n=>n.toUpperCase()==='KEGG');
   if(k>=0&&!isGO()&&mode!==4&&mode!==15)sel.selectedIndex=k;
   sel.onchange=()=>{
    try{$('raw').value=book.read(sel.selectedIndex);$('error').textContent=''}
    catch(e){$('raw').value='';$('error').textContent=e.message}
   };
   sel.onchange()
  }else{$('raw').value=await f.text();$('error').textContent=''}
 }catch(e){$('error').textContent='工作簿读取失败，请检查文件或另存为 CSV。'+e.message}
}
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
$('drop').ondragover=e=>e.preventDefault();
$('drop').ondrop=e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])};
function setZoom(z){zoom=Math.min(3,Math.max(.5,z));$('zoom').textContent=Math.round(zoom*100)+'%';$('paper').style.width=zoom*100+'%';$('paper').style.maxWidth=(mode===15?'min('+zoom*1100+'px, calc('+zoom*74*cfg.w/cfg.h+'vh - '+Math.max(0,32*cfg.w/cfg.h-30)+'px))':zoom*1100+'px')}
$('zoom').onclick=()=>setZoom(1);$('minus').onclick=()=>setZoom(zoom-.25);$('plus').onclick=()=>setZoom(zoom+.25);
$('expand').onclick=()=>{$('large').querySelector('div').replaceChildren($('paper').firstChild.cloneNode(true));$('large').showModal()};
$('format').onchange=$('dpi').onchange=dimensions;
function link(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;return a
}
$('template').onclick=()=>{const a=link(new Blob(['\ufeff',mode===4?Venn.sample(rows.head.length):example()],{type:'text/csv'}),tools[mode][1]+'-模拟模板.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

// Set PNG pixels per metre in the pHYs chunk, preserving all other chunks.
async function density(blob,dpi){
 const b=new Uint8Array(await blob.arrayBuffer()),v=new DataView(b.buffer),p=new Uint8Array(21),dv=new DataView(p.buffer);
 dv.setUint32(0,9);p.set([112,72,89,115],4);dv.setUint32(8,Math.round(dpi/.0254));dv.setUint32(12,Math.round(dpi/.0254));p[16]=1;
 let crc=-1;for(const n of p.slice(4,17)){crc^=n;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 dv.setUint32(17,~crc);
 const parts=[b.slice(0,33),p];
 for(let i=33;i<b.length;){const end=i+v.getUint32(i)+12;if(v.getUint32(i+4)!==0x70485973)parts.push(b.slice(i,end));i=end}
 return new Blob(parts,{type:'image/png'})
}
async function render(format){
 const {w,h,dpi}=dimensions();
 const el=$('paper').firstChild.cloneNode(true);el.querySelectorAll('.picked').forEach(v=>v.removeAttribute('class'));
 if(mode===4){el.querySelectorAll('[data-zone],[data-rename]').forEach(g=>{g.removeAttribute('tabindex');g.removeAttribute('role');if(g.hasAttribute('data-rename')){g.removeAttribute('data-rename');g.removeAttribute('aria-label')}})}
 if(format==='pdf'||format==='zip'){
  const pw=cfg.w*72,ph=cfg.h*72;
  if(!el.getAttribute('font-family'))el.setAttribute('font-family',cfg.font+', Microsoft YaHei, sans-serif');
  el.querySelectorAll('text').forEach(t=>{
   if(!t.getAttribute('font-weight'))t.setAttribute('font-weight','normal');
   if(!t.getAttribute('text-anchor'))t.setAttribute('text-anchor','start');
   if(!t.getAttribute('fill'))t.setAttribute('fill','#1c2027');
   if(!t.getAttribute('font-size'))t.setAttribute('font-size','10');
   if(t.getAttribute('x')===null)t.setAttribute('x','0');
   if(t.getAttribute('y')===null)t.setAttribute('y','0');
  });
  const pdf=import('./vendor/heatpdf.js').then(lib=>lib.makePDF(el,pw,ph));
  if(format==='pdf')return pdf;
  const meta=DockHeat.chart(rows,cfg).meta;
  return DockHeat.pack(meta,rawText,custom,dpi,[render('png'),render('svg'),pdf])
 }
 if(format==='png'){
  if(w*h>36000000)invalid('超过 3600 万像素，请缩小画布、降低 DPI 或导出 SVG');
  el.setAttribute('width',w);el.setAttribute('height',h)
 }
 const svg=new Blob([new XMLSerializer().serializeToString(el)],{type:'image/svg+xml;charset=utf-8'});
 if(format==='svg')return svg;
 const img=new Image();img.src=URL.createObjectURL(svg);
 try{await img.decode();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0);const b=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!b)invalid('生成失败');return density(b,dpi)}
 finally{URL.revokeObjectURL(img.src)}
}
$('save').onclick=async()=>{
 if(busy||!valid)return;
 if(!me.name)return login();
 if(!me.balance)return $('wallet').showModal();
 const format=$('format').value,name=(mode===4?VennInline.outputName():tools[mode][1]+(custom?'':'-模拟'))+'.'+format;
 if(!confirm('生成 '+name+' 将使用 1 次额度，保存取消后可通过下方链接重新下载。继续吗？'))return;
 busy=true;$('save').disabled=true;
 try{
  const blob=await render(format);if(!blob)invalid('生成失败');
  order??={ref:crypto.randomUUID(),chart:tools[mode][1]};await api('export',order);order=null;
  if(downloadURL)URL.revokeObjectURL(downloadURL);
  const a=link(blob,name);downloadURL=a.href;a.textContent='再次保存 '+name+'（不扣次数）';a.className='link';
  $('retry').replaceChildren(a);$('retry').hidden=false;a.click();
 }catch(e){toast(e.message)}finally{busy=false;$('save').disabled=!valid}
};

let activeText=null,drag=null;
function unpick(){
 if(activeText)activeText.classList.remove('picked');
 activeText=null;drag=null;
 $('typeControls').hidden=true;$('pickNote').textContent=mode===4?'单击标签改名或选择位置，拖动可微调，点数字查看名单':'点选文字可改字号、颜色，拖动可调整位置'
}
function textKey(el){if(el.dataset.rename)return 'label:'+el.dataset.rename;return [...$('paper').querySelectorAll('text')].indexOf(el)+'|'+el.textContent}
function modify(el,o){
 if(o.size)el.setAttribute('font-size',o.size);
 if(o.color)el.setAttribute('fill',o.color);
 if(o.bold!==undefined)el.setAttribute('font-weight',o.bold?'bold':'normal');
 const target=el.dataset.rename!==undefined&&el.parentNode.classList.contains('vn-legend-item')?el.parentNode:el;
 if(o.dx||o.dy)target.setAttribute('transform','translate('+(o.dx||0)+' '+(o.dy||0)+') '+o.base);
 else if(!o.base)target.removeAttribute('transform')
}
function labelLayer(){
 unpick();
 $('paper').querySelectorAll('text').forEach((el,i)=>{let o=cfg.labels[el.dataset.rename?'label:'+el.dataset.rename:i+'|'+el.textContent];if(o)modify(el,o)})
}
function pick(el){
 unpick();activeText=el;el.classList.add('picked');
 $('pickNote').textContent=el.textContent.slice(0,27);
 $('typeControls').hidden=false;
 $('tsize').value=el.getAttribute('font-size');
 $('tcolor').value=el.getAttribute('fill').length===7?el.getAttribute('fill'):'#222222';
 $('bold').setAttribute('aria-pressed',el.getAttribute('font-weight')==='bold')
}
function changes(){
 const id=textKey(activeText);
 return cfg.labels[id]??={dx:0,dy:0,base:activeText.getAttribute('transform')||''}
}
$('paper').onpointerdown=e=>{
 if(e.target.localName!=='text'){unpick();return}
 e.preventDefault();pick(e.target);
 const o=changes();
 drag={x:e.clientX,y:e.clientY,startX:o.dx,startY:o.dy,map:activeText.parentNode.getScreenCTM().inverse(),moved:false};
 e.target.setPointerCapture(e.pointerId)
};
$('paper').onpointermove=e=>{
 if(!drag||!activeText)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y,m=drag.map;
 if(!drag.moved){if(Math.hypot(x,y)<3)return;remember();drag.moved=true}
 const o=changes();o.dx=drag.startX+m.a*x+m.c*y;o.dy=drag.startY+m.b*x+m.d*y;modify(activeText,o)
};
$('paper').onpointerup=$('paper').onpointercancel=()=>drag=null;
$('deselect').onclick=unpick;
$('clearType').onclick=()=>{remember();delete cfg.labels[textKey(activeText)];draw()};
function changeText(k,v){if(!activeText)return;remember();const o=changes();o[k]=v;modify(activeText,o)}
$('tsize').oninput=e=>{if(e.target.valueAsNumber>=4&&e.target.valueAsNumber<=40)changeText('size',e.target.value)};
$('tcolor').oninput=e=>changeText('color',e.target.value);
$('bold').onclick=()=>{const v=activeText.getAttribute('font-weight')!=='bold';changeText('bold',v);$('bold').setAttribute('aria-pressed',v)};

choose(Math.max(0,tools.findIndex(t=>t[0]===new URLSearchParams(location.search).get('tool'))));
document.addEventListener('DOMContentLoaded',()=>api('me').then(()=>{
 if(location.hash==='#login'){
  history.replaceState(null,'',location.pathname+location.search);
  $('account').click()
 }
}).catch(()=>toast('账户服务暂不可用，请刷新重试')));

$('catalogBtn').onclick=()=>{
 const original=mode;
 if(!$('examples').children.length){
  try{
   for(const button of $('tools').querySelectorAll('button')){
    mode=+button.dataset.mode;
    const item=document.createElement('button');
    const result=figure(normalize(example()),chooseDefaults(),mode);
    item.innerHTML=result.svg.replaceAll('id="scale"','id="scale'+mode+'"').replaceAll('url(#scale)','url(#scale'+mode+')')+tools[mode][1];
    item.onclick=()=>{$('catalog').close();button.click();button.scrollIntoView({block:'nearest',inline:'center'})};
    $('examples').append(item)
   }
  }finally{mode=original}
 }
 $('catalog').showModal()
};


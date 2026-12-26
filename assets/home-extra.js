'use strict';
(() => {
 const $=id=>document.getElementById(id);

 // ---- 1. Draft handoff from herbs-tool.html ----
 try{
  const raw=sessionStorage.getItem('shengxin-inquiry-draft');
  if(raw){
   sessionStorage.removeItem('shengxin-inquiry-draft');
   const draft=JSON.parse(raw);
   const s=$('s'),m=$('m');
   if(s&&draft.service){s.value=draft.service;s.dispatchEvent(new Event('change'))}
   if(m&&draft.text&&!m.value.trim())m.value=draft.text
  }
 }catch{}

 // ---- 2. 30-second Route Planner ----
 const planner=$('planner');
 if(planner){
  const BASE={
   formula:{
    title:'复方网络药理学机制方案',service:'网络药理学',days:'3–5 个工作日',price:'¥100 起（按复方味数与加项评估）',
    steps:['药材活性成分与靶点筛选（TCMSP / HERB）','疾病靶点取交集与韦恩图','药物–成分–靶点与 PPI 核心靶点拓扑筛选','GO / 通路富集分析与高清图集'],
    prep:['复方组成药味清单（含剂量/君臣可附注）','研究疾病中英文名称','是否限定特定机制专题（如铁死亡、自噬等）'],
    tool:['plot.html?tool=venn','免费先试画靶点韦恩图 ↗']
   },
   mono:{
    title:'单体 / 天然产物作用机制方案',service:'网络药理学',days:'2–4 个工作日',price:'¥100 起',
    steps:['单体结构（SMILES / PubChem）靶点预测','疾病靶点交集与核心靶点筛选','PPI 网络与 GO / 功能富集分析','可衔接小分子–蛋白分子对接验证'],
    prep:['单体标准名称、CAS 号或 SMILES 结构','目标疾病或表型方向','期望交付图表风格与截止时间'],
    tool:['plot.html?tool=go','免费先试画 GO 分面气泡图 ↗']
   },
   omics:{
    title:'转录组 + 联合分析 / 机器学习方案',service:'转录组联合分析',days:'5–10 个工作日',price:'¥800–1500 起（按队列与模块评估）',
    steps:['GEO 队列质控、PCA 与差异表达分析（DEG）','可选 WGCNA 共表达模块识别与性状关联','LASSO / 随机森林 / SVM-RFE 多算法核心基因筛选','ROC / 校准评估，可衔接网络药理学与分子对接'],
    prep:['GEO 数据集编号（GSE）或表达矩阵与分组表','物种与样本量信息','是否已有候选靶点表需要取交集'],
    tool:['plot.html?tool=roc','免费先试画多指标 ROC 曲线 ↗']
   },
   herbs:{
    title:'中药处方数据挖掘与配伍规律方案',service:'中药数据挖掘',days:'3–5 个工作日',price:'¥600 起',
    steps:['按《中国药典》核对规范药名与炮制映射表','高频中药、四气五味、归经与证型分层统计','药对共现网络、Apriori 关联规则与高频药聚类','R 语言高清图集 / 中医传承平台 V3.5 整理报告'],
    prep:['脱敏处方表（匿名编号 + 药名，不含个人病历）','处方总数与是否含证型/疗效分组列','期望重点展示的分析维度'],
    tool:['herbs-tool.html','先免费在线预检你的处方表 ↗']
   },
   dock:{
    title:'分子对接与结合模式可视化方案',service:'分子对接 / 分子动力学',days:'2–7 个工作日',price:'¥15 起（按化合物×靶点数量评估）',
    steps:['配体与蛋白晶体结构准备及口袋定位','AutoDock Vina / HDOCK 分子对接打分','PyMOL 3D 结合模式 + 2D 相互作用三联图','多成分多靶点结合能聚类热图（可选 100 ns MD）'],
    prep:['待对接化合物列表与靶点基因/PDB 偏好','预计对接组数（如 5 成分 × 4 靶点）','是否需要衔接 100 ns 分子动力学模拟'],
    tool:['plot.html?tool=dockheat','免费在线画 Nature 分子对接热图 ↗']
   },
   reaxff:{
    title:'LAMMPS / ReaxFF 反应力场模拟方案',service:'ReaxFF 反应力场模拟',days:'1–3 周（按体系规模评估）',price:'按体系原子数与模拟时长询价',
    steps:['体系元素检查与候选 ReaxFF 力场适用性评估','初始界面/多组分建模与结构弛豫','NVT / NPT / 升温反应动力学运行','反应路径、物种演化、RDF/MSD 与能量曲线分析'],
    prep:['体系元素组成、初始晶体/分子结构或参考论文','目标温度、压力与反应条件','重点观察的产物、界面现象或物理量'],
    tool:['reaxff.html','查看 ReaxFF 完整模拟流程 ↗']
   }
  };
  let curBase='formula';
  const addons=new Set(['dock','report']);

  function syncButtons(){
   planner.querySelectorAll('[data-base]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.base===curBase)));
   planner.querySelectorAll('[data-addon]').forEach(b=>b.setAttribute('aria-pressed',String(addons.has(b.dataset.addon))))
  }
  function compute(){
   const b=BASE[curBase];
   const steps=[...b.steps];
   let svc=b.service,days=b.days,price=b.price,title=b.title;
   if(curBase!=='reaxff'){
    if(addons.has('geo')&&curBase!=='omics'){
     steps.push('联合 GEO 公开转录组差异基因 / WGCNA 模块取交集验证');
     svc='转录组联合分析';days='5–10 个工作日';price='联合方案按队列与模块评估（¥1500 起参考）';title=b.title.replace('方案','')+' + 转录组联合方案'
    }
    if(addons.has('ml')&&curBase!=='omics'){
     steps.push('LASSO / RF / SVM-RFE 机器学习筛选与 ROC 模型评估');
     svc='转录组联合分析';days='7–12 个工作日'
    }
    if(addons.has('dock')&&curBase!=='dock'){
     steps.push('核心成分 × 核心靶点分子对接（结合模式三联图 + 结合能热图）');
     if(svc==='网络药理学')svc='网络药理学 / 分子对接'
    }
    if(addons.has('md')){
     steps.push('优选复合物 100 ns GROMACS 分子动力学（RMSD/RMSF/Rg/氢键/自由能）');
     days='1–3 周';price='含动力学模拟，按体系与时长单独确认'
    }
    if(addons.has('report'))steps.push('附带高清图表、可复现脚本、方法学说明与整理报告')
   }
   const notes=[];
   if(addons.has('invoice'))notes.push('支持科技公司开具技术服务费发票与对公合同');
   if(addons.has('rush'))notes.push('可评估加急档期');
   $('plTitle').textContent=title;
   $('plRoute').textContent=steps.map((v,i)=>(i+1)+'. '+v).join('  →  ');
   $('plDays').textContent=days+(addons.has('rush')?'（可沟通加急）':'');
   $('plPrice').textContent=price;
   $('plPrep').innerHTML=b.prep.map(v=>'<li>'+v+'</li>').join('')+(notes.length?'<li><b>附加说明：</b>'+notes.join('；')+'</li>':'');
   $('plToolLink').href=b.tool[0];
   $('plToolLink').textContent=b.tool[1];
   return {svc,title,steps,notes}
  }
  planner.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{curBase=b.dataset.base;syncButtons();compute()});
  planner.querySelectorAll('[data-addon]').forEach(b=>b.onclick=()=>{
   const k=b.dataset.addon;if(addons.has(k))addons.delete(k);else addons.add(k);
   syncButtons();compute()
  });
  $('applyPlan').onclick=()=>{
   const res=compute(),s=$('s'),m=$('m');
   if(s){s.value=res.svc;s.dispatchEvent(new Event('change'))}
   const summary='【路线自测草稿】意向方案：'+res.title+'\n期望包含：'+res.steps.join('；')+(res.notes.length?'\n其他要求：'+res.notes.join('；'):'')+'\n我的具体研究对象 / 数据情况：';
   if(m){
    const cur=m.value.trim();
    m.value=cur&&!cur.startsWith('【路线自测草稿】')?cur+'\n\n'+summary:summary
   }
   $('inquiry')?.scrollIntoView({behavior:'smooth',block:'start'});
   m?.focus({preventScroll:true})
  };
  syncButtons();compute()
 }

 // ---- 3. Deliverable Package Preview ----
 const deliv=$('deliverables');
 if(deliv){
  const PACKS={
   np:{
    files:[
     ['01_清洗与靶点数据/','Excel / CSV','包含成分筛选表（OB/DL 依据）、药物靶点、疾病靶点去重汇总与交集基因清单，每一步保留原始来源列名，方便溯源核查。'],
     ['02_高清图表_300DPI/','PNG + PDF + SVG','全套 300/600 DPI 位图与可编辑矢量图：韦恩图、药物–成分–靶点网络、PPI 拓扑图、GO 三本体与通路气泡/柱状图、对接三联图与聚类热图。'],
     ['03_可复现脚本与网络文件/','R + Cytoscape','附带整理好的 R 绘图脚本、Cytoscape `.cys` 工程文件、对接构象 `.pdbqt` 与 PyMOL `.pse` 工程，支持交付后自行微调。'],
     ['04_分析整理报告与方法模板.docx','Word','包含数据口径说明、软件版本号、关键参数记录、标准三线表与中英文方法学描述模板，方便写作核对与返修回复。']
    ],
    tableHead:['Core Target','Degree','Betweenness','Best Ligand','Binding Energy (kcal/mol)'],
    tableRows:[
     ['AKT1','68','0.142','Quercetin','−8.6'],
     ['STAT3','61','0.118','Luteolin','−8.2'],
     ['EGFR','57','0.095','Kaempferol','−7.9'],
     ['IL6','52','0.074','Baicalein','−7.4']
    ],
    method:'方法学模板节选：活性成分与候选靶点按预设口服生物利用度与类药性条件筛选，并与疾病数据库去重后取交集；PPI 网络基于 STRING（Homo sapiens，置信度阈值 ≥ 0.7）构建并导入 Cytoscape 计算拓扑中心性；核心成分与靶点采用 AutoDock Vina 进行半柔性分子对接，取结合能最优构象在 PyMOL 中解析氢键与疏水相互作用（示例参数，实际按项目书面清单据实记录）。'
   },
   omics:{
    files:[
     ['01_队列质控与差异表达/','CSV / XLSX','包含原始矩阵标准化记录、样本分组表、PCA 坐标、limma/DESeq2 全量统计表与按约定阈值筛选的上下调差异基因清单。'],
     ['02_WGCNA与机器学习结果/','CSV + RData','包含软阈值筛选评估、模块归属表、模块–性状相关性矩阵、LASSO/RF/SVM-RFE 各算法特征入选频次、交集清单与交叉验证 AUC 记录。'],
     ['03_出版级组合图集/','PNG + PDF + SVG','PCA、火山图、差异热图、模块聚类树、GS–MM 散点图、多算法特征重要性、多指标 ROC（含 95% CI）与校准曲线。'],
     ['04_分析脚本与整合报告.docx','R + Word','提供可复现 R 脚本、R 包版本号（sessionInfo）、随机种子记录与规范整理报告，确保审稿人要求复现时有据可查。']
    ],
    tableHead:['Gene','log2FC','adj.P.Val','WGCNA Module','ML Overlap','ROC AUC (95% CI)'],
    tableRows:[
     ['DEMO_G1','+2.14','<0.001','MEturquoise (r=0.71)','3 / 3','0.884 (0.81–0.96)'],
     ['DEMO_G2','−1.86','0.0012','MEturquoise (r=0.65)','3 / 3','0.842 (0.76–0.92)'],
     ['DEMO_G3','+1.52','0.0048','MEblue (r=−0.58)','3 / 3','0.819 (0.73–0.90)']
    ],
    method:'方法学模板节选：公共队列数据经背景校正与归一化处理后，采用 limma 进行双侧差异表达分析并以 Benjamini–Hochberg 法校正 P 值；独立样本经无尺度拓扑拟合确定软阈值后构建 WGCNA 共表达网络；特征筛选采用分层交叉验证联合 LASSO、随机森林与 SVM-RFE 取交集，并在留出/外部队列以 ROC 曲线及校准曲线评估判别表现（示例描述，实际据实撰写）。'
   },
   herbs:{
    files:[
     ['01_药名规范与清洗对照/','XLSX','保留原处方药名、炮制写法与规范药名的一一映射表及待核对项清单，做到每一次合并均可追溯。'],
     ['02_频次性味与证型统计/','XLSX + CSV','涵盖单药频次/占比、四气五味归经功效分布、不同证型分层用药对比（明确标注各组分母与多标签去重口径）。'],
     ['03_关联规则与聚类图集/','PNG + PDF + SVG','高频中药柱状图、性味归经分布图、药对共现网络、Apriori 规则气泡图、层次聚类树状图及相似度热图。'],
     ['04_代分析整理报告.docx','Word','按 TCMICS / 论文结果格式整理全套方法口径、三线表与高清嵌图及客观读图要点（不含论文代写）。']
    ],
    tableHead:['Association Rule','Co-occurrence','Support (%)','Confidence (%)','Lift'],
    tableRows:[
     ['黄芪 → 白术','118','29.5%','73.8%','1.64'],
     ['当归 → 川芎','96','24.0%','76.2%','1.89'],
     ['茯苓 + 白术 → 甘草','84','21.0%','80.8%','1.42']
    ],
    method:'方法学模板节选：原始处方经脱敏编号与方内去重后，依据《中华人民共和国药典》规范药名并单独记录炮制与别名映射；分别统计单药出现频次与四气五味归经占比；采用 Apriori 算法挖掘高频药对关联规则（明确设定支持度、置信度与提升度阈值），并基于 Jaccard 距离开展层次聚类分析（示例描述，实际参数以项目为准）。'
   }
  };
  let curPack='np',curFile=0,curSub='table';
  function renderDeliv(){
   const p=PACKS[curPack];
   deliv.querySelectorAll('[data-pack]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.pack===curPack)));
   $('delivFiles').innerHTML=p.files.map((f,i)=>'<li><button type="button" data-fi="'+i+'" aria-current="'+(i===curFile)+'"><span class="fname">'+f[0]+'</span><small>'+f[1]+'</small></button></li>').join('');
   $('delivFiles').querySelectorAll('button').forEach(b=>b.onclick=()=>{curFile=+b.dataset.fi;renderDeliv()});
   $('delivDesc').textContent=p.files[curFile][2];
   deliv.querySelectorAll('[data-sub]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.sub===curSub)));
   $('delivTableWrap').hidden=curSub!=='table';
   $('delivMethod').hidden=curSub!=='method';
   $('delivTable').innerHTML='<thead><tr>'+p.tableHead.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+p.tableRows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody>';
   $('delivMethod').textContent=p.method
  }
  deliv.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>{curPack=b.dataset.pack;curFile=0;renderDeliv()});
  deliv.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{curSub=b.dataset.sub;renderDeliv()});
  renderDeliv()
 }
})();

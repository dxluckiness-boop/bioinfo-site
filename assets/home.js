(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const groups = all('.service-set');
  const tabs = all('#serviceTabs a');
  function showGroup(id) {
    groups.forEach(section => { section.hidden = id !== section.id; });
    tabs.forEach(a => {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function serviceHash(entering = false) {
    const target = document.getElementById(location.hash.slice(1));
    const group = target?.closest('.service-set');
    if (group) {
      showGroup(group.id);
      requestAnimationFrame(() => $('.services').scrollIntoView({behavior:entering ? 'instant' : 'auto'}));
    } else if (entering) showGroup('services');
  }
  serviceHash(true);
  window.addEventListener('hashchange', () => serviceHash());
  // Switching groups in place keeps the heading and tabs stable.
  tabs.forEach(tab => tab.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    showGroup(tab.hash.slice(1));
    history.replaceState(history.state, '', tab.hash);
  }));
  all('#directions a[href^="#"]').forEach(a => a.addEventListener('click', () => showGroup(a.hash.slice(1))));
  all('.inspect').forEach(button => {
    const dialog = document.getElementById(button.getAttribute('aria-controls'));
    button.onclick = () => {
      dialog.showModal();
      dialog.querySelector('.sheet-body').scrollTop = 0;
    };
    dialog.onclick = e => {
      if (e.target.closest('.close, a')) dialog.close();
      if (e.target === dialog) {
        const b = dialog.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
      }
    };
  });

  const samples = all('.sample'), filters = all('[data-filter]'), search = $('#figureSearch');
  const prev = $('#prev'), next = $('#next'), perPage = 6;
  const params = new URLSearchParams(location.search);
  const figureGroups = {reaxff:'4', rna:'5', wgcna:'6', ml:'7', herbs:'8'};
  let current = 0, selected = Object.hasOwn(figureGroups,params.get('gallery')) ? figureGroups[params.get('gallery')] : '-1';
  function renderGallery(remember = true) {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    const matches = samples.filter(item =>
      (selected === '-1' || selected === item.dataset.group) && words.every(w => item.dataset.keywords.includes(w)));
    const count = matches.length, pages = Math.ceil(count / perPage);
    current = Math.max(0, Math.min(current, pages - 1));
    samples.forEach(item => {
      const i = matches.indexOf(item);
      item.toggleAttribute('data-excluded', i < 0);
      item.hidden = i < 0 || Math.floor(i / perPage) !== current;
    });
    prev.disabled = current <= 0;
    next.disabled = current >= pages - 1;
    $('#photoCount').textContent = '共 ' + count + ' 张  ·  第 ' + (current + 1) + ' / ' + pages + ' 页';
    $('.browse').hidden = !count;
    $('#nothing').hidden = !!count;
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === selected)));
    if (remember) history.replaceState({...history.state, gallery:{selected,current,query:search.value}}, '');
  }
  filters.forEach(btn => btn.onclick = () => {
    selected = btn.dataset.filter;
    current = 0;
    renderGallery();
  });
  search.oninput = () => { current = 0; renderGallery(); };
  $('#nothing button').onclick = () => { search.value = ''; filters[0].click(); search.focus(); };
  function movePage(by) {
    current += by;
    renderGallery();
    $('.filters').scrollIntoView({block:'start'});
  }
  next.onclick = () => movePage(1);
  prev.onclick = () => movePage(-1);
  // Store only public figure IDs in this tab. No form values are persisted.
  const picked = new Set();
  const figures = new Map();
  const chosen = $('#chosen ul');
  for (const item of samples) {
    const image = item.querySelector('img');
    const title = item.querySelector('small').textContent + ' · ' + image.alt;
    const key = item.querySelector('figcaption a').hash.slice(5);
    const button = document.createElement('button');
    button.className = 'pick';
    button.type = 'button';
    item.dataset.keywords = (title + ' ' + key + ' ' + (item.dataset.search || '') +
      (key.endsWith('-md') ? ' RMSD RMSF 氢键 自由能' : '')).toLowerCase();
    item.querySelector('figcaption').prepend(button);
    figures.set(key, {title,button});
    button.onclick = () => {
      if (picked.has(key)) picked.delete(key);
      else picked.add(key);
      syncChoices();
      edit();
    };
  }
  try {
    const last = JSON.parse(sessionStorage.getItem('sample-ids') || '[]');
    for (const key of last) if (figures.has(key)) picked.add(key);
  } catch {}
  function syncChoices() {
    for (const [key, {button,title}] of figures) {
      const active = picked.has(key);
      button.setAttribute('aria-pressed',String(active));
      button.setAttribute('aria-label',(active ? '移除样图 ' : '加入需求 ') + title);
      button.textContent = active ? '✓ 已选' : '＋ 选图';
    }
    $('.selection').hidden = $('#chosen').hidden = !picked.size;
    $('#selectionCount').textContent = '已选 ' + picked.size + ' 张参考图';
    chosen.replaceChildren();
    for (const key of picked) {
      const li = document.createElement('li');
      li.textContent = figures.get(key).title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '移除';
      remove.onclick = () => {
        picked.delete(key);
        syncChoices();
        (chosen.querySelector('button') || $('#m')).focus({preventScroll:true});
      };
      li.append(remove);
      chosen.append(li);
    }
    try { sessionStorage.setItem('sample-ids', JSON.stringify([...picked])); } catch {}
  }
  $('#clearSamples').onclick = () => { picked.clear(); syncChoices(); edit(); };
  $('.selection a').onclick = () => {
    // Preselect a matching subject only if the visitor has not chosen another one.
    if (service.selectedIndex === 0 && !description.value.trim()) {
      const areas = new Set([...picked].map(key => key.split('-')[0]));
      const area = areas.size === 1 ? [...areas][0] :
        [...areas].every(name => ['rna','wgcna','ml'].includes(name)) ? 'omics' : '';
      if (Object.hasOwn(topics, area)) {
        service.value = topics[area];
        changeTopic(false);
      }
    }
    edit();
  };
  syncChoices();
  function restoreGallery() {
    const saved = history.state?.gallery;
    if (saved) {
      selected = saved.selected;
      current = saved.current;
      search.value = saved.query;
    }
    renderGallery(false);
  }
  restoreGallery();
  addEventListener('pageshow', () => setTimeout(() => {
    restoreGallery();
    setHint(history.state?.dynamics && service.selectedIndex === 2);
  }, 0));
  addEventListener('popstate', restoreGallery);

  function selectChannel(id) {
    all('[data-qr]').forEach(btn => {
      const active = id === btn.dataset.qr;
      btn.setAttribute('aria-pressed', String(active));
      $('#qr-' + btn.dataset.qr).hidden = !active;
    });
  }
  all('[data-qr]').forEach(btn => btn.onclick = () => selectChannel(btn.dataset.qr));
  $('.find-qr').onclick = () => selectChannel('wechat');

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      const focused = document.activeElement;
      document.body.append(area);
      area.select();
      try { return document.execCommand('copy'); }
      catch { return false; }
      finally { area.remove(); focused?.focus({preventScroll:true}); }
    }
  }
  let messageTimer;
  all('[data-copy]').forEach(btn => btn.onclick = async () => {
    const success = await copy(btn.dataset.copy);
    clearTimeout(messageTimer);
    $('#feedback').textContent = success ? btn.dataset.copy + ' 已复制' : '浏览器未允许复制，请手动选择上方文字。';
    messageTimer = setTimeout(() => $('#feedback').textContent = '', 4000);
  });

  const form = $('#reqForm'), done = $('#reqDone'), out = $('#reqText'), service = $('#s'), description = $('#m');
  const serviceHints={
  '转录组联合分析':'请提供 GEO 编号或表达矩阵类型、分组与样本数量，说明已有的药理学候选靶点、性状资料和想解决的问题。',
  'WGCNA 共表达网络分析':'请说明表达矩阵来源、独立样本数、可用性状和分组，是否已有候选靶点需要与模块取交集。',
  '机器学习与标志物筛选':'请说明候选特征、样本数和分组、拟预测的结果、可用的验证数据，以及需要的模型或图表。',
  'ReaxFF 反应力场模拟':'请说明体系的元素组成、初始结构或晶体信息、目标温度与压力，以及需要分析的反应路径、物种或其他指标。',
  '网络药理学 / 分子对接':'例如：某中药 / 单体与某疾病，想做靶点筛选、网络药理学及分子对接。请说明已有资料与期望时间。',
  '网络药理学':'例如：研究某复方与某疾病，已有成分表，希望完成靶点筛选、PPI 与富集分析；是否需要对接或加急？',
  '分子对接 / 分子动力学':'请说明化合物 / 多肽数量、靶点数量、是否已有结构、是否需要动力学及期望模拟时长。',
  'GEO / 公共数据分析':'请提供研究疾病 / 关键词或 GSE 编号，以及分组、研究问题和需要的分析模块。',
  '转录组 / 单细胞分析':'请说明 Bulk 或单细胞、物种、样本量、分组、数据格式（如 FASTQ / 表达矩阵）与分析目标。',
  'LC-MS / 代谢组学':'请说明原始文件或成分表格式、样本分组、已有注释，是否需要核心成分筛选或联合网络药理学。',
  '中药数据挖掘':'请说明处方数量、数据格式和研究目标。可选药名规范、性味归经、分证型统计、药对共现、关联规则或聚类。请勿填写个人病历。',
  'R + BAT 自动化分析套件':'请说明需要的模块、Windows / R 版本、输入数据格式，以及个人或团队使用范围。',
  '数据整理小工具':'请说明需要名称清洗、同源基因转换、Excel 拆合、中药拼音还是 LC-MS 过滤，并描述输入与期望输出格式。',
  '代码教学 / 答疑指导':'请说明 R / Python 等基础、报错或卡住的步骤、希望学会的内容，以及可安排的辅导时间。',
  '方法学评估 / 研究咨询':'请说明研究问题、现有数据与分析方案，以及希望重点讨论的方法、对照或验证环节。',
  '文献精读 / 教程学习需求':'请提供论文题目 / DOI 或希望学习的方法，说明基础与学习目标；系列课程和训练营尚在筹备。',
  '定制化项目 / 还不确定':'不用先选技术路线：说说你手里有什么资料、希望解决什么问题，以及期望时间。'
};
  const mdHint = '请说明要做分子动力学模拟的体系、数量、已有结构、预期模拟时长与交付图表。';
  function setHint(md = false) {
    description.placeholder = md ? mdHint : serviceHints[service.value] || '请说明已有资料与研究目标。';
  }
  function edit() {
    form.hidden = false;
    done.hidden = true;
  }
  function changeTopic(md) {
    history.replaceState({...history.state,dynamics:md}, '');
    setHint(md);
  }
  service.onchange = () => changeTopic(false);
  const topics = {
    pharm:'网络药理学', dock:'分子对接 / 分子动力学', reaxff:'ReaxFF 反应力场模拟', herbs:'中药数据挖掘',
    omics:'转录组联合分析', rna:'转录组 / 单细胞分析', wgcna:'WGCNA 共表达网络分析', ml:'机器学习与标志物筛选'
  };
  const code = params.get('service');
  if (Object.hasOwn(topics,code)) service.value = topics[code];
  setHint();
  all('[data-service]').forEach(a => a.addEventListener('click', () => {
    service.value = a.dataset.service;
    changeTopic(!!a.dataset.md);
    edit();
  }));
  const required = [$('#n'), $('#c'), description];
  required.forEach(field => field.oninput = () => {
    field.removeAttribute('aria-invalid');
    if (!form.querySelector('[aria-invalid=true]')) $('#errors').textContent = '';
  });
  form.onsubmit = async e => {
    e.preventDefault();
    const missing = required.filter(field => !field.value.trim());
    if (missing.length) {
      missing.forEach(field => field.setAttribute('aria-invalid', 'true'));
      $('#errors').textContent = '请填写称呼、联系方式和需求描述。';
      missing[0].focus();
      return;
    }
    const name = $('#n').value.trim();
    const topic = description.placeholder === mdHint ? '分子动力学' : service.value;
    const text = ['【生信服务需求】', '称呼：' + name, '联系方式：' + $('#c').value.trim(),
      '需要的服务：' + topic, '需求描述：' + description.value.trim(),
      ...[...picked].map(key => '参考样图：' + figures.get(key).title),
      '', '（来自 shengxinlab.com）'].join('\n');
    out.value = text;
    $('#mailLink').href = 'mailto:dingxiao622@foxmail.com?subject=' + encodeURIComponent('生信服务需求 - ' + name) + '&body=' + encodeURIComponent(text);
    const copied = await copy(text);
    $('#copyStatus').textContent = copied ? '需求已复制，等待你发送' : '复制未成功，请手动复制下方文字';
    form.hidden = true;
    done.hidden = false;
    selectChannel('wechat');
    done.scrollIntoView({block:'center'});
    if (copied) $('#copyStatus').focus({preventScroll:true});
    else { out.focus({preventScroll:true}); out.select(); }
  };
  $('#reqBack').onclick = () => { edit(); description.focus(); };
})();

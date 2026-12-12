(() => {
  'use strict';
  // Aggregates of the public simulated records only. Regenerate with checks/verify-herbs.py --update.
  const dataset = {"total":400,"counts":[200,152,115,96,71,183,147,106,83,60,157,97,97,70,43],"pairs":[[0,1,115],[0,2,89],[0,3,70],[0,4,54],[0,5,60],[0,6,49],[0,7,31],[0,8,31],[0,9,15],[0,10,61],[0,11,31],[0,12,28],[0,13,27],[0,14,14],[1,2,82],[1,3,62],[1,4,50],[1,5,33],[1,6,31],[1,7,16],[1,8,21],[1,9,8],[1,10,48],[1,11,27],[1,12,21],[1,13,15],[1,14,6],[2,3,51],[2,4,41],[2,5,22],[2,6,22],[2,7,14],[2,8,17],[2,9,5],[2,10,32],[2,11,12],[2,12,13],[2,13,10],[2,14,7],[3,4,31],[3,5,26],[3,6,16],[3,7,13],[3,8,15],[3,9,12],[3,10,35],[3,11,15],[3,12,8],[3,13,9],[3,14,5],[4,5,10],[4,6,15],[4,7,7],[4,8,11],[4,9,2],[4,10,19],[4,11,14],[4,12,10],[4,13,7],[4,14,4],[5,6,107],[5,7,86],[5,8,62],[5,9,51],[5,10,61],[5,11,26],[5,12,34],[5,13,18],[5,14,13],[6,7,71],[6,8,49],[6,9,44],[6,10,43],[6,11,19],[6,12,23],[6,13,14],[6,14,5],[7,8,40],[7,9,34],[7,10,29],[7,11,10],[7,12,15],[7,13,6],[7,14,5],[8,9,27],[8,10,30],[8,11,9],[8,12,14],[8,13,8],[8,14,4],[9,10,20],[9,11,7],[9,12,10],[9,13,6],[9,14,4],[10,11,71],[10,12,69],[10,13,50],[10,14,33],[11,12,54],[11,13,43],[11,14,27],[12,13,40],[12,14,28],[13,14,18]]};
  const byId = id => document.getElementById(id);
  const {total, counts, pairs} = dataset;
  const rules = [];
  const code = i => 'H' + String(i+1).padStart(2, '0');
  for (const [a,b,n] of pairs) {
    for (const [i,j] of [[a,b], [b,a]]) {
      const confidence = n/counts[i];
      rules.push({pair:code(i)+' → '+code(j), support:n/total, confidence, lift:confidence/(counts[j]/total)});
    }
  }

  const sliders = ['support','confidence','lift'].map(byId);
  const rank = byId('rank'), perPage = 6;
  let page = 0;
  const percent = value => (value * 100).toFixed(1) + '%';
  function render() {
    const [support, confidence, lift] = sliders.map(input => input.valueAsNumber);
    for (const slider of sliders) {
      const value = slider.id === 'lift' ? slider.valueAsNumber.toFixed(1) : slider.value+'%';
      byId(slider.id+'Val').textContent = value;
      slider.setAttribute('aria-valuetext',value);
    }
    const visible = rules.filter(r => r.support >= support/100 && r.confidence >= confidence/100 && r.lift > lift);
    visible.sort((a,b) => b[rank.value]-a[rank.value] || b.confidence-a.confidence || b.support-a.support);
    const pages = Math.ceil(visible.length / perPage);
    const start = page * perPage;
    byId('ruleCount').textContent = '符合条件 ' + visible.length + ' 条';
    byId('ruleTable').hidden = visible.length === 0;
    byId('noRules').hidden = visible.length !== 0;
    byId('rulePager').hidden = pages <= 1;
    byId('rulePage').textContent = pages ? (page+1) + ' / ' + pages : '';
    byId('rulePrev').disabled = page === 0;
    byId('ruleNext').disabled = page+1 >= pages;
    const rows = visible.slice(start,start+perPage).map(r => {
      const row = document.createElement('tr');
      for (const field of [r.pair,percent(r.support),percent(r.confidence),r.lift.toFixed(2)]) {
        row.insertCell().textContent = field;
      }
      return row;
    });
    byId('ruleRows').replaceChildren(...rows);
  }
  function filter() { page = 0; render(); }
  sliders.forEach(input => input.oninput = filter);
  rank.onchange = filter;
  byId('rulePrev').onclick = () => { if (page > 0) { page--; render(); } };
  byId('ruleNext').onclick = () => { page++; render(); };
  byId('ruleReset').onclick = () => {
    sliders.forEach(el => el.value = el.defaultValue);
    rank.value = 'lift';
    filter();
  };
  render();
  byId('explore').hidden = false;

  byId('copyR').onclick = async () => {
    const source = byId('rSource');
    try {
      await navigator.clipboard.writeText(source.textContent);
      byId('copiedR').textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      byId('copiedR').textContent = '代码已选中，请手动复制';
    }
  };
})();

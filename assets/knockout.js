(() => {
  const controls = document.querySelector('#ko-controls');
  const buttons = controls.querySelectorAll('button');
  const chart = document.querySelector('#ko-chart');
  const zoom = document.querySelector('#ko-figure a');
  const image = zoom.querySelector('img');
  const caption = document.querySelector('#ko-figure figcaption');
  // Intrinsic dimensions are used by the site's PhotoSwipe viewer.
  const charts = {
    rank: [2280, 1620, '按网络扰动距离排序，越靠前的基因在模型中受影响越大。'],
    top: [2820, 2280, '对照同一组基因的扰动距离和 Z 分数，比较各基因的扰动幅度。'],
    z: [2220, 2280, 'Z 分数表示标准化后的扰动程度，不能用来判断表达上调或下调。'],
    volcano: [2160, 1680, '结合扰动程度和统计显著性查看候选基因。显著性针对网络扰动。'],
    network: [2160, 1860, '连线表示模型推断的调控关系，仍需独立实验验证。'],
    go: [2520, 2190, '少量受扰动基因对应的 GO 功能条目，仅供提出假设。'],
    kegg: [2520, 1380, 'KEGG 通路的富集情况不能证明通路被激活或抑制。']
  };

  function update() {
    const gene = controls.querySelector('[aria-pressed="true"]').textContent;
    for (const option of chart.options) {
      option.disabled = gene !== 'CD14' && ['go', 'kegg'].includes(option.value);
    }
    if (chart.selectedOptions[0].disabled) chart.value = 'rank';
    const [width, height, note] = charts[chart.value];
    const label = gene + ' ' + chart.selectedOptions[0].textContent;
    image.width = width;
    image.height = height;
    image.alt = label;
    zoom.setAttribute('aria-label', '放大查看 ' + label);
    image.src = zoom.href = 'images/ko-' + gene.toLowerCase() + '-' + chart.value + '.png';
    const title = document.createElement('b');
    title.textContent = label;
    caption.replaceChildren(title, '　' + note);
  }
  for (const button of buttons) {
    button.onclick = () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      update();
    };
  }
  chart.onchange = update;
  controls.hidden = false;
  update();
})();

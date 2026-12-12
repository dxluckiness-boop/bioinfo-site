(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const theme = $('#themeBtn');
  function updateTheme() {
    theme.title = root.dataset.theme === 'light' ? '切换深色模式' : '切换浅色模式';
    theme.setAttribute('aria-label', theme.title);
  }
  updateTheme();
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    updateTheme();
  };

  const menu = $('#menuBtn'), nav = $('#navlinks');
  const services = $('#servicesMenu'), list = $('#directions');
  function showList(open) {
    list.hidden = !open;
    services.setAttribute('aria-expanded', String(open));
  }
  function showMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (!open) showList(false);
  }
  menu.onclick = e => {
    const opening = !nav.classList.contains('open');
    showMenu(opening);
    if (opening && e.detail === 0) nav.querySelector('a').focus();
  };
  services.onclick = () => showList(list.hidden);
  document.addEventListener('click', e => {
    if (e.target.closest('a') || !e.target.closest('.nav')) showMenu(false);
    else if (!e.target.closest('.nav-group')) showList(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.nav')) showMenu(false);
    else if (!e.target.closest('.nav-group')) showList(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!list.hidden) { showList(false); services.focus(); }
    else if (nav.classList.contains('open')) { showMenu(false); menu.focus(); }
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => showMenu(false));

  // Highlight the current section in the header or article contents.
  const guide = document.body.classList.contains('guide');
  const links = guide ? [...document.querySelectorAll('aside a[href^="#"]')] :
    [$('#navlinks a'), services, ...document.querySelectorAll('#navlinks > a:not(:first-child)'), $('.nav-actions a')];
  const sections = links.map(a => a === services ? $('.services') : $(a.hash));
  function highlight() {
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < 155) current = i;
    });
    links.forEach((link, i) => link.classList.toggle('active', i === current));
  }
  highlight();
  addEventListener('scroll', highlight, {passive:true});
  addEventListener('resize', highlight);

  // Links still open the original file when the viewer is unavailable.
  document.addEventListener('click', e => {
    const target = e.target.closest('a.zoom');
    if (!target || !window.PhotoSwipe || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const group = target.closest('.photos') ? [...document.querySelectorAll('.sample:not([data-excluded]) a.zoom')] :
      target.closest('.contact-info') ? [target] : [...document.querySelectorAll('.reader a.zoom')];
    const dataSource = group.map(link => {
      const img = link.querySelector('img');
      return {src:link.href, alt:img.alt, width:+img.getAttribute('width'), height:+img.getAttribute('height')};
    });
    const viewer = new PhotoSwipe({
      dataSource, index:group.indexOf(target), bgOpacity:.94, showHideAnimationType:'fade',
      closeTitle:'关闭', zoomTitle:'缩放', arrowPrevTitle:'上一张', arrowNextTitle:'下一张',
      errorMsg:'图片加载失败', maxZoomLevel:4,
      padding:{top:55, bottom:60, left:12, right:12}
    });
    viewer.on('uiRegister', () => {
      viewer.ui.registerElement({
        name:'caption', order:9, isButton:false, appendTo:'root',
        onInit(el) {
          const label = document.createElement('span');
          el.append(label);
          viewer.on('change', () => { label.textContent = dataSource[viewer.currIndex].alt; });
        }
      });
    });
    if (viewer.init()) e.preventDefault();
  });
})();

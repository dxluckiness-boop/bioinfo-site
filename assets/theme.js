// Apply the saved choice before painting. Private/file browsing may disable storage.
(() => {
  let theme;
  try { theme = localStorage.getItem('theme'); } catch {}
  if (!['light', 'dark'].includes(theme)) {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();

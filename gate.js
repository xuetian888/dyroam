// 首页选联机时带 ?online=1 进 campus.html，这里把标记透传给场景 iframe；单机不带，场景不加载联机层。
(function () {
  if (!new URLSearchParams(location.search).has('online')) return;
  const fix = () => document.querySelectorAll('iframe').forEach(f => {
    if (f.src && f.src.includes('scene') && !f.src.includes('online=1')) {
      f.src += (f.src.includes('?') ? '&' : '?') + 'online=1';
    }
  });
  new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true });
  fix();
})();
// 手机进地图默认全屏：浏览器要求用户手势，首次触摸/点击时自动进
(function () {
  if (!matchMedia('(pointer:coarse)').matches) return;
  const go = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    removeEventListener('touchend', go); removeEventListener('click', go);
  };
  addEventListener('touchend', go); addEventListener('click', go);
})();

// 首页选联机时带 ?online=1 进 campus.html，这里把标记透传给场景 iframe；单机不带，场景不加载联机层。
(function () {
  if (!new URLSearchParams(location.search).has('online')) return;
  const fix = () => document.querySelectorAll('iframe').forEach(f => {
    f.name = 'dyonline'; if (f.src && f.src.includes('scene') && !f.src.includes('online=1')) {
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
// 全屏按钮：单机联机都在，右下角
(function () {
  const b = document.createElement('button');
  b.textContent = '⛶ 全屏';
  b.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(max(10px,env(safe-area-inset-bottom)) + 86px);min-width:168px;z-index:100002;' +
    'border:1px solid rgba(0,0,0,.06);border-radius:99px;background:rgba(255,255,255,.9);backdrop-filter:blur(18px);' +
    'padding:11px 18px;font-size:14px;font-weight:600;color:#1d1d1f;box-shadow:0 12px 32px rgba(0,0,0,.18);cursor:pointer;min-height:44px';
  b.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  document.documentElement.appendChild(b);
  const syncFs = () => { b.style.display = document.fullscreenElement ? 'none' : ''; };
  document.addEventListener('fullscreenchange', syncFs);
  setInterval(syncFs, 1000); syncFs();
})();
// 删除「隐藏 NPC」按钮（外层 + 场景内都删）
(function () {
  const kill = () => {
    document.getElementById('mlNpc')?.remove();
    document.querySelectorAll('button').forEach(b => {
      if (b.textContent.includes('隐藏 NPC')) b.remove();
    });
  };
  new MutationObserver(kill).observe(document.documentElement, { childList: true, subtree: true });
  kill();
})();
(function(){const s=document.createElement('style');s.textContent='#mlNpc{display:none!important}';document.head.appendChild(s);})();
// 场景 iframe 是 srcdoc 组装的：拦截 srcdoc 赋值，把联机层注入组装结果
(function () {
  if (!new URLSearchParams(location.search).has('online')) return;
  const desc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'srcdoc');
  if (!desc || !desc.set) return;
  let payload = null;
  Promise.all([
    fetch('hook.js').then(r => r.text()),
    fetch('online.js').then(r => r.text())
  ]).then(([h, o]) => { payload = '<script>try{' + h + '}catch(e){}<\/script><script>window.name="dyonline";addEventListener("load",()=>setTimeout(()=>{try{' + o + '}catch(e){}},3000));<\/script>'; })
    .catch(() => {});
  Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', {
    configurable: true,
    get() { return desc.get.call(this); },
    set(v) {
      if (payload && typeof v === 'string' && v.includes('</body>') && !v.includes('dyroam-online')) {
        v = v.replace('</body>', '<!--dyroam-online-->' + payload + '</body>');
      }
      desc.set.call(this, v);
    }
  });
})();

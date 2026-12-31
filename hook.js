// 在场景 bundle 之前注入：截获 dayuEngine（共享模块，含 Three.js 与角色模型），
// 并 patch renderer.render 拿到 scene/camera，供联机层放其他玩家的人物模型。
(function () {
  let captured;
  Object.defineProperty(window, 'dayuEngine', {
    configurable: true,
    get() { return captured; },
    set(v) {
      captured = v;
      try { hook(v); } catch (e) { console.warn('dyroam hook', e); }
    }
  });
  function hook(shared) {
    const vals = [];
    const seen = new Set();
    (function walk(o, d) {
      if (!o || typeof o !== 'object' || seen.has(o) || d > 2) return;
      seen.add(o); vals.push(o);
      for (const k of Object.keys(o)) { try { walk(o[k], d + 1); } catch {} }
    })(shared, 0);
    let THREE = null, figure = null;
    for (const o of vals) {
      if (o.WebGLRenderer && o.Scene && o.PerspectiveCamera && o.Group) THREE = o;
    }
    if (THREE) {
      const orig = THREE.WebGLRenderer.prototype.render;
      THREE.WebGLRenderer.prototype.render = function (scene, camera) {
        window.__dyScene = scene; window.__dyCam = camera; window.__dyTHREE = THREE;
        return orig.call(this, scene, camera);
      };
    }
    // figure(input) 返回 Group；逐个试探导出函数（只试名字像的/无参可调用的）
    window.__dyFindFigure = function () {
      if (figure) return figure;
      for (const o of vals) {
        for (const k of Object.keys(o)) {
          const f = o[k];
          if (typeof f !== 'function' || f.length > 2) continue;
          try {
            const r = f({});
            const root = r && (r.root || r); if (root && root.isGroup && root.children && root.children.length > 0) { figure = f; return f; }
          } catch {}
        }
      }
      return null;
    };
    window.__dyShared = shared;
  }
})();
// 删除原场景「隐藏 NPC」按钮（单机联机都删）
(function () {
  const kill = () => { document.getElementById('mlNpc')?.remove(); document.querySelectorAll('button,[role=button],a,div').forEach(b => {
    if (b.children.length===0 && (b.textContent.includes('隐藏 NPC') || b.textContent.includes('隐藏NPC'))) (b.closest('button')||b).remove();
  }); };
  addEventListener('DOMContentLoaded', () => {
    new MutationObserver(kill).observe(document.documentElement, { childList: true, subtree: true });
    kill();
  });
})();
setInterval(() => {
  document.getElementById('mlNpc')?.remove();
  document.querySelectorAll('button').forEach(b => { if (b.textContent.includes('隐藏 NPC')) b.remove(); });
}, 300);
(function(){const s=document.createElement('style');s.textContent='#mlNpc{display:none!important}';(document.head||document.documentElement).appendChild(s);})();
setInterval(() => {
  const walk = root => {
    root.querySelectorAll?.('*').forEach(el => {
      if (el.id === 'mlNpc') el.remove();
      if (el.shadowRoot) walk(el.shadowRoot);
    });
  };
  walk(document);
}, 300);

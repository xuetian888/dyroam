// dyroam 联机层：注入校园场景。一个地图一个房间（map=dayu）。
// 聊天总框 + 气泡（头顶投影，拿到相机时）+ 在线列表。人物同步见 syncPos。
(function () {
  if (!new URLSearchParams(location.search).has('online') && !String(window.name).includes('dyonline') && !document.referrer.includes('online=1')) return; // 单机不加载联机层
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };
  let nick = store.get('dyroam-nick') || ('漫游者' + Math.floor(Math.random() * 900 + 100));
  const ws = new WebSocket('wss://ws.ixueyn.dpdns.org/?map=dayu');
  const players = new Map();
  let myId = null;

  const css = document.createElement('style');
  css.textContent = `
  #dyChat{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));z-index:9999;width:min(320px,calc(100vw - 20px));
    font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f}
  #dyMsgs{background:rgba(255,255,255,.78);backdrop-filter:blur(18px) saturate(160%);
    border:1px solid rgba(0,0,0,.06);border-radius:18px;padding:10px 14px;height:min(132px,26vh);overflow-y:auto;
    font-size:13.5px;line-height:1.55;box-shadow:0 12px 32px rgba(0,0,0,.14)}
  #dyMsgs .sys{color:#86868b;font-size:12.5px}
  #dyMsgs b{color:#0071e3;font-weight:600}
  #dyBar{display:flex;gap:8px;margin-top:8px}
  #dyInput{flex:1;border:1px solid rgba(0,0,0,.08);border-radius:99px;padding:11px 16px;font-size:14px;
    background:rgba(255,255,255,.88);backdrop-filter:blur(18px);outline:none;min-width:0}
  #dySend{border:none;border-radius:99px;background:#0071e3;color:#fff;font-weight:600;padding:0 20px;font-size:14px;cursor:pointer}
  #dyOnline{position:fixed;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));cursor:pointer;z-index:9999;background:rgba(255,255,255,.78);
    backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(0,0,0,.06);border-radius:99px;
    padding:8px 16px;font-size:13px;font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f;
    box-shadow:0 12px 32px rgba(0,0,0,.12)}
  .dyBubble{position:fixed;z-index:9998;transform:translate(-50%,-100%);pointer-events:none;
    background:rgba(255,255,255,.92);border-radius:14px;padding:7px 12px;font-size:13px;color:#1d1d1f;
    box-shadow:0 8px 22px rgba(0,0,0,.16);max-width:200px;font-family:-apple-system,"PingFang SC",sans-serif}
  .dyName{position:fixed;z-index:9998;transform:translate(-50%,-100%);pointer-events:none;
    font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.65);
    font-family:-apple-system,"PingFang SC",sans-serif}`;
  css.textContent += `
  #dySet{position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 48px);right:max(10px,env(safe-area-inset-right));z-index:10000;
    width:min(280px,calc(100vw - 20px));background:rgba(255,255,255,.92);backdrop-filter:blur(20px) saturate(160%);
    border:1px solid rgba(0,0,0,.06);border-radius:20px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.18);
    font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f;display:none}
  #dySet h3{margin:0 0 12px;font-size:16px}
  #dySet .row{display:flex;align-items:center;justify-content:space-between;padding:9px 0;font-size:14px;border-top:1px solid rgba(0,0,0,.06)}
  #dySet input[type=text]{width:130px;border:1px solid rgba(0,0,0,.1);border-radius:10px;padding:7px 10px;font-size:14px;text-align:right}
  #dySet button{border:none;border-radius:99px;background:#0071e3;color:#fff;font-weight:600;padding:9px 18px;font-size:14px;cursor:pointer}
  #dySet .sw{width:46px;height:28px;border-radius:99px;background:#34c759;position:relative;cursor:pointer;flex:none}
  #dySet .sw::after{content:'';position:absolute;top:2px;right:2px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}
  #dySet .sw.off{background:#d1d1d6}#dySet .sw.off::after{right:20px}
  @media (max-width:640px){#dyMsgs{font-size:13px}#dyInput{font-size:16px}}`;
  document.head.appendChild(css);

  const online = document.createElement('div'); online.id = 'dyOnline'; online.textContent = '联机连接中…';
  const chat = document.createElement('div'); chat.id = 'dyChat';
  chat.innerHTML = '<div id="dyMsgs"></div><div id="dyBar"><input id="dyInput" placeholder="说点什么…" maxlength="120"><button id="dySend">发送</button></div>';
  const setPanel = document.createElement('div'); setPanel.id = 'dySet';
  setPanel.innerHTML = '<h3>联机设置</h3>' +
    '<div class="row"><span>联机</span><div class="sw" id="dySwOnline"></div></div>' +
    '<div class="row"><span>聊天大厅</span><div class="sw" id="dySwChat"></div></div>' +
    '<div class="row"><span>昵称</span><input type="text" id="dyNick" maxlength="12"></div>' +
    '<div class="row"><span>全屏</span><button id="dyFull">开启全屏</button></div>';
  if (window.top === window) document.body.append(online, chat, setPanel); // iframe 内 UI 由外层 gate-ui 负责
  online.title = '联机设置';
  online.onclick = () => { setPanel.style.display = setPanel.style.display === 'block' ? 'none' : 'block'; };
  const nickInput = setPanel.querySelector('#dyNick'); nickInput.value = nick;
  nickInput.onchange = () => {
    nick = nickInput.value.trim() || nick; nickInput.value = nick; store.set('dyroam-nick', nick);
    if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'nick', nick }));
  };
  setPanel.querySelector('#dyFull').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const swChat = setPanel.querySelector('#dySwChat');
  swChat.onclick = () => {
    const off = swChat.classList.toggle('off');
    chat.style.display = off ? 'none' : '';
  };
  const swOnline = setPanel.querySelector('#dySwOnline');
  swOnline.onclick = () => {
    const off = swOnline.classList.toggle('off');
    if (off) { ws.close(); online.textContent = '⚪ 联机已关 · 点开设置'; }
    else location.reload();
  };
  const msgs = chat.querySelector('#dyMsgs'), input = chat.querySelector('#dyInput');
  function line(html, sys) {
    const d = document.createElement('div'); if (sys) d.className = 'sys';
    d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
    while (msgs.children.length > 60) msgs.firstChild.remove();
  }
  const esc = s => String(s).replace(/[<>&"]/g, '');
  function bubble(id, text) {
    const p = players.get(id); if (!p) return;
    if (p.bubbleEl) p.bubbleEl.remove();
    const el = document.createElement('div'); el.className = 'dyBubble'; el.textContent = text;
    document.body.appendChild(el); p.bubbleEl = el;
    clearTimeout(p.bubbleT); p.bubbleT = setTimeout(() => { el.remove(); p.bubbleEl = null; }, 4500);
  }
  function renderOnline() { online.textContent = '🟢 联机一服 · ' + players.size + ' 人在线'; }

  ws.onopen = () => ws.send(JSON.stringify({ t: 'nick', nick }));
  ws.onclose = () => { online.textContent = '🔴 联机已断开'; };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome') {
      myId = m.id;
      m.players.forEach(p => players.set(p.id, p));
      renderOnline(); line('已进入联机一服，你是「' + esc(nick) + '」', true);
    } else if (m.t === 'join') {
      players.set(m.player.id, m.player); renderOnline();
    } else if (m.t === 'leave') {
      const p = players.get(m.id);
      if (p) { line(esc(p.nick) + ' 离开了', true); p.bubbleEl?.remove(); p.nameEl?.remove(); }
      if (p && p.model) { p.model.parent?.remove(p.model); } players.delete(m.id); renderOnline();
    } else if (m.t === 'nick') {
      const p = players.get(m.id);
      if (p && p.nick !== m.nick) { p.nick = m.nick; line(esc(m.nick) + ' 来了', true); }
      else if (p) p.nick = m.nick;
    } else if (m.t === 'pos') {
      const p = players.get(m.id); if (p) Object.assign(p, m);
    } else if (m.t === 'chat') {
      line('<b>' + esc(m.nick) + '</b> ' + esc(m.text));
      bubble(m.id, m.text);
    } else if (m.t === 'pm') {
      line('<b>私聊 ' + esc(m.nick) + '</b> ' + esc(m.text));
    }
  };
  function sendChat() {
    const text = input.value.trim(); if (!text) return;
    ws.send(JSON.stringify({ t: 'chat', text })); input.value = '';
  }
  chat.querySelector('#dySend').onclick = sendChat;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); e.stopPropagation(); });

  // 位置同步：原场景每 650ms 把落脚点写进 localStorage dayu.return.v1
  let myPose = null, lastSent = '';
  setInterval(() => {
    try {
      const p = JSON.parse(store.get('dayu.return.v1') || 'null');
      if (!p) return;
      myPose = p;
      const key = [p.site, p.x, p.z, p.level, p.yaw].join(',');
      if (key !== lastSent && ws.readyState === 1) {
        lastSent = key;
        ws.send(JSON.stringify({ t: 'pos', x: p.x, y: p.level || 0, z: p.z, ry: p.yaw, site: p.site }));
      }
    } catch {}
  }, 700);

  // 他人标记：用自己的机位姿态把对方坐标投影到屏幕（2D 覆盖层）
  function project(p) {
    if (!myPose || p.site !== myPose.site || p.x == null) return null;
    const dx = p.x - myPose.x, dz = p.z - myPose.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2 || dist > 220) return null;
    // yaw: 0 朝 -z（three 惯例），前方向量 (-sin yaw, -cos yaw)
    const fx = -Math.sin(myPose.yaw), fz = -Math.cos(myPose.yaw);
    const rx = -fz, rz = fx;
    const ahead = dx * fx + dz * fz, side = dx * rx + dz * rz;
    if (ahead <= 0.5) return null;
    const fov = (myPose.fov || 46) * Math.PI / 180;
    const focal = (innerHeight / 2) / Math.tan(fov / 2);
    const sx = innerWidth / 2 + side / ahead * focal;
    const eyeY = (myPose.level || 0) + 1.7;
    const pitch = myPose.pitch || 0;
    const sy = innerHeight / 2 - (((p.y || 0) + 1.9 - eyeY) / ahead + Math.tan(pitch)) * focal;
    if (sx < -80 || sx > innerWidth + 80 || sy < -80 || sy > innerHeight + 80) return null;
    return { x: sx, y: sy, dist };
  }
  // 3D 人物：用原场景自带角色模型（hook.js 截获），放进场景
  let figureFn = null;
  function ensureModel(p) {
    if (p.model || !window.__dyScene || !window.__dyTHREE) return;
    if (!figureFn) figureFn = window.__dyFindFigure && window.__dyFindFigure();
    if (!figureFn) return;
    try {
      p.model = figureFn({});
      window.__dyScene.add(p.model);
    } catch {}
  }
  (function frame() {
    requestAnimationFrame(frame);
    for (const p of players.values()) {
      if (p.id === myId || p.x == null) continue;
      ensureModel(p);
      if (p.model) {
        const sameSite = myPose && p.site === myPose.site;
        p.model.visible = !!sameSite;
        if (sameSite) {
          p.model.position.set(p.x, p.y || 0, p.z);
          p.model.rotation.y = (p.ry || 0) + Math.PI;
        }
      }
    }
    for (const p of players.values()) {
      if (p.id === myId) continue;
      const pt = project(p);
      if (!pt) { p.nameEl?.remove(); p.nameEl = null; if (p.bubbleEl) p.bubbleEl.style.display = 'none'; continue; }
      if (!p.nameEl) {
        p.nameEl = document.createElement('div'); p.nameEl.className = 'dyName';
        document.body.appendChild(p.nameEl);
      }
      p.nameEl.textContent = '🧑 ' + p.nick + ' · ' + Math.round(pt.dist) + 'm';
      p.nameEl.style.left = pt.x + 'px'; p.nameEl.style.top = pt.y + 'px';
      if (p.bubbleEl) { p.bubbleEl.style.display = ''; p.bubbleEl.style.left = pt.x + 'px'; p.bubbleEl.style.top = (pt.y - 22) + 'px'; }
    }
  })();
  window.__dyroam = { ws, players, get myId() { return myId; } };
})();

// 删除原场景的「隐藏 NPC」按钮
(function () {
  const kill = () => document.querySelectorAll('button').forEach(b => {
    if (b.textContent.includes('隐藏 NPC') || b.textContent.includes('隐藏NPC')) b.remove();
  });
  new MutationObserver(kill).observe(document.documentElement, { childList: true, subtree: true });
  kill();
})();

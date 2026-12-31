// 联机 UI 放在最外层页面，保证可见：在线人数/设置/聊天大厅/全屏。
(function () {
  if (!new URLSearchParams(location.search).has('online')) return;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let nick = store.get('dyroam-nick') || ('漫游者' + Math.floor(Math.random() * 900 + 100));
  let ws; function connect(){ ws = new WebSocket('wss://ws.ixueyn.dpdns.org/?map=dayu'); ws.onopen=onOpen; ws.onclose=onClose; ws.onmessage=onMsg; }
  const players = new Map();
  const css = document.createElement('style');
  css.textContent = `
  #dyOnline{position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);right:auto;white-space:nowrap;z-index:99999;cursor:pointer;
    background:rgba(255,255,255,.85);backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(0,0,0,.06);border-radius:99px;
    padding:7px 14px;font-size:12.5px;font-weight:600;font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f;
    box-shadow:0 12px 32px rgba(0,0,0,.16)}
  #dyChat{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));z-index:99999;
    width:min(320px,calc(100vw - 20px));font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f}
  #dyMsgs{background:rgba(255,255,255,.8);backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(0,0,0,.06);
    border-radius:18px;padding:10px 14px;height:min(132px,26vh);overflow-y:auto;font-size:13.5px;line-height:1.55;
    box-shadow:0 12px 32px rgba(0,0,0,.14)}
  #dyMsgs .sys{color:#86868b;font-size:12.5px}#dyMsgs b{color:#0071e3}
  #dyBar{display:flex;gap:8px;margin-top:8px}
  #dyInput{flex:1;border:1px solid rgba(0,0,0,.08);border-radius:99px;padding:11px 16px;font-size:16px;
    background:rgba(255,255,255,.9);outline:none;min-width:0}
  #dySend{border:none;border-radius:99px;background:#0071e3;color:#fff;font-weight:600;padding:0 20px;font-size:14px;cursor:pointer}
  #dySet{position:fixed;top:calc(max(8px,env(safe-area-inset-top)) + 46px);left:50%;transform:translateX(-50%);right:auto;z-index:100000;
    width:min(280px,calc(100vw - 20px));background:rgba(255,255,255,.94);backdrop-filter:blur(20px) saturate(160%);
    border:1px solid rgba(0,0,0,.06);border-radius:20px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.2);
    font-family:-apple-system,"PingFang SC",sans-serif;color:#1d1d1f;display:none}
  #dySet h3{margin:0 0 8px;font-size:16px}
  #dySet .row{display:flex;align-items:center;justify-content:space-between;padding:10px 0;font-size:14px;border-top:1px solid rgba(0,0,0,.06)}
  #dySet input[type=text]{width:130px;border:1px solid rgba(0,0,0,.1);border-radius:10px;padding:7px 10px;font-size:14px;text-align:right}
  #dySet button{border:none;border-radius:99px;background:#0071e3;color:#fff;font-weight:600;padding:9px 18px;font-size:14px;cursor:pointer}
  #dySet .sw{width:46px;height:28px;border-radius:99px;background:#34c759;position:relative;cursor:pointer;flex:none}
  #dySet .sw::after{content:'';position:absolute;top:2px;right:2px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}
  #dySet .sw.off{background:#d1d1d6}#dySet .sw.off::after{right:20px}
  #dyChatBtn{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(max(10px,env(safe-area-inset-bottom)) + 8px);z-index:100001;
    width:52px;height:52px;border-radius:50%;border:1px solid rgba(0,0,0,.06);background:rgba(255,255,255,.9);
    backdrop-filter:blur(18px);font-size:24px;box-shadow:0 12px 32px rgba(0,0,0,.18);cursor:pointer;display:none}
  #dyChat.collapsed{display:none}
  @media (pointer:coarse){
    #dyChatBtn{display:block}
    #dyChat{left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));width:auto;
      bottom:calc(max(10px,env(safe-area-inset-bottom)) + 68px)}
    #dyMsgs{height:min(120px,24vh)}
    #dyOnline{padding:10px 14px;font-size:13px;min-height:44px;display:flex;align-items:center}
    #dySet{left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));width:auto;transform:none}
    #dySet .row{padding:13px 0}
    #dySend{min-height:44px}#dyInput{min-height:44px}
  }
  @media (pointer:coarse) and (orientation:landscape){
    #dyChat{width:min(300px,44vw);right:auto;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 60px)}
    #dyMsgs{height:min(84px,30vh)}
    #dyOnline{top:max(8px,env(safe-area-inset-top))}
  }`;
  document.head.appendChild(css);
  const online = document.createElement('div'); online.id = 'dyOnline'; online.textContent = '联机连接中…';
  const chat = document.createElement('div'); chat.id = 'dyChat';
  chat.innerHTML = '<div id="dyMsgs"></div><div id="dyBar"><input id="dyInput" placeholder="聊天大厅，说点什么…" maxlength="120"><button id="dySend">发送</button></div>';
  const panel = document.createElement('div'); panel.id = 'dySet';
  panel.innerHTML = '<h3>联机设置</h3>' +
    '<div class="row"><span>聊天大厅</span><div class="sw" id="dySwChat"></div></div>' +
    '<div class="row"><span>昵称</span><input type="text" id="dyNick" maxlength="12"></div>' +
    '<div class="row"><span>全屏</span><button id="dyFull">开启全屏</button></div>' +
    '<div class="row"><span>联机按钮</span><button id="dyHide">隐藏</button></div>' +
    '<div class="row"><span>退出联机</span><button id="dyQuit" style="background:#ff3b30">回首页</button></div>';
  const restore = document.createElement('button');
  restore.textContent = '联机';
  restore.style.cssText = 'position:fixed;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99998;display:none;background:rgba(255,255,255,.5);border:0;border-radius:999px;padding:3px 9px;font-size:11px;color:#333;backdrop-filter:blur(8px)';
  restore.onclick = () => { online.style.display=''; restore.style.display='none'; store.set('dyroam-pill','1'); };
  const chatBtn = document.createElement('button'); chatBtn.id = 'dyChatBtn'; chatBtn.textContent = '💬';
  document.documentElement.append(online, chat, panel, chatBtn, restore);
  if (store.get('dyroam-pill') === '0') { online.style.display = 'none'; restore.style.display = 'block'; }
  if (matchMedia('(pointer:coarse)').matches) chat.classList.add('collapsed');
  let dragged = false;
  chatBtn.addEventListener('pointerdown', e => {
    dragged = false;
    const sx = e.clientX, sy = e.clientY, r = chatBtn.getBoundingClientRect();
    const move = ev => {
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 6) dragged = true;
      if (!dragged) return;
      chatBtn.style.left = Math.min(innerWidth - 56, Math.max(4, r.left + ev.clientX - sx)) + 'px';
      chatBtn.style.top = Math.min(innerHeight - 56, Math.max(4, r.top + ev.clientY - sy)) + 'px';
      chatBtn.style.bottom = 'auto';
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      store.set('dyroam-chatbtn', chatBtn.style.left + ',' + chatBtn.style.top); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });
  chatBtn.onclick = () => { if (!dragged) chat.classList.toggle('collapsed'); };
  const savedBtn = store.get('dyroam-chatbtn');
  if (savedBtn) { const [l, t] = savedBtn.split(','); chatBtn.style.left = l; chatBtn.style.top = t; chatBtn.style.bottom = 'auto'; }
  const msgs = chat.querySelector('#dyMsgs'), input = chat.querySelector('#dyInput');
  const esc = s => String(s).replace(/[<>&"]/g, '');
  function line(html, sys) {
    const d = document.createElement('div'); if (sys) d.className = 'sys';
    d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
    while (msgs.children.length > 60) msgs.firstChild.remove();
  }
  function render() { online.textContent = '🟢 联机一服 · ' + Math.max(1, players.size) + ' 人在线 · 设置'; }
  online.onclick = () => { panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; };
  const nickInput = panel.querySelector('#dyNick'); nickInput.value = nick;
  nickInput.onchange = () => {
    nick = nickInput.value.trim() || nick; nickInput.value = nick; store.set('dyroam-nick', nick);
    if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'nick', nick }));
  };
  panel.querySelector('#dyFull').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  panel.querySelector('#dyHide').onclick = () => { online.style.display = 'none'; restore.style.display = 'block'; panel.style.display = 'none'; store.set('dyroam-pill','0'); };
  panel.querySelector('#dyQuit').onclick = () => { location.href = 'index.html'; };
  const sw = panel.querySelector('#dySwChat');
  sw.onclick = () => { chat.style.display = sw.classList.toggle('off') ? 'none' : ''; };
  function onOpen(){ ws.send(JSON.stringify({ t: 'nick', nick })); render(); }
  function onClose(){ online.textContent = '🔴 联机已断开，重连中…'; setTimeout(connect, 3000); }
  function onMsg(e){
    const m = JSON.parse(e.data);
    if (m.t === 'welcome') { m.players.forEach(p => players.set(p.id, p)); render(); line('已进入联机一服，你是「' + esc(nick) + '」', true); }
    else if (m.t === 'join') { players.set(m.player.id, m.player); render(); }
    else if (m.t === 'leave') { players.delete(m.id); render(); }
    else if (m.t === 'nick') { const p = players.get(m.id); if (p) {  p.nick = m.nick; } }
    else if (m.t === 'chat') line('<b>' + esc(m.nick) + '</b> ' + esc(m.text));
    else if (m.t === 'pm') line('<b>私聊 ' + esc(m.nick) + '</b> ' + esc(m.text));
    else if (m.t === 'pos') { const p = players.get(m.id); if (p) Object.assign(p, m); }
  };
  function send() {
    const text = input.value.trim(); if (!text) return;
    ws.send(JSON.stringify({ t: 'chat', text })); input.value = '';
  }
  connect();
  let myPose = null, lastKey = '';
  setInterval(() => {
    try {
      const p = JSON.parse(store.get('dayu.return.v1') || 'null');
      if (!p) return;
      myPose = p;
      const key = [p.site, p.x, p.z, p.level, p.yaw].join(',');
      if (key !== lastKey && ws.readyState === 1) {
        lastKey = key;
        ws.send(JSON.stringify({ t: 'pos', x: p.x, y: p.level || 0, z: p.z, ry: p.yaw, site: p.site }));
      }
    } catch {}
  }, 700);
  const markers = new Map();
  setInterval(() => {
    for (const p of players.values()) {
      let el = markers.get(p.id);
      let show = false;
      if (myPose && p.x != null && p.site === myPose.site && p.nick !== nick) {
        const dx = p.x - myPose.x, dz = p.z - myPose.z;
        const dist = Math.hypot(dx, dz);
        const fx = -Math.sin(myPose.yaw), fz = -Math.cos(myPose.yaw);
        const ahead = dx * fx + dz * fz, side = dx * -fz + dz * fx;
        if (dist > 1.2 && dist < 220 && ahead > 0.5) {
          const focal = (innerHeight / 2) / Math.tan(((myPose.fov || 46) * Math.PI / 180) / 2);
          const sx = innerWidth / 2 + side / ahead * focal;
          const sy = innerHeight / 2 - (((p.y || 0) + 1.9 - ((myPose.level || 0) + 1.7)) / ahead + Math.tan(myPose.pitch || 0)) * focal;
          if (sx > -80 && sx < innerWidth + 80 && sy > -80 && sy < innerHeight + 80) {
            if (!el) { el = document.createElement('div');
              el.style.cssText = 'position:fixed;z-index:99997;transform:translate(-50%,-100%);pointer-events:none;font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.65);font-family:-apple-system,"PingFang SC",sans-serif';
              document.documentElement.appendChild(el); markers.set(p.id, el); }
            el.textContent = '🧑 ' + p.nick + ' · ' + Math.round(dist) + 'm';
            el.style.left = sx + 'px'; el.style.top = sy + 'px'; show = true;
          }
        }
      }
      if (el) el.style.display = show ? '' : 'none';
    }
  }, 200);
  chat.querySelector('#dySend').onclick = send;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); e.stopPropagation(); });
})();

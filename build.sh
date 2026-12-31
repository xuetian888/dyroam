#!/bin/sh
set -e
curl -sL https://codeload.github.com/DayuCampus/dayu-campus/tar.gz/refs/heads/main -o /tmp/src.tgz
mkdir -p /tmp/src && tar xzf /tmp/src.tgz -C /tmp/src --strip-components=1
rm -rf dist && cp -r /tmp/src/docs dist
rm -rf dist/together dist/field dist/film dist/guide.html dist/cooperate.html dist/join.html dist/channel.json dist/SHA256SUMS.sig.json dist/SHA256SUMS.txt
grep -rl "dayu-campus-mail.jelsonwang\|formspree.io" dist | xargs sed -i 's|https://dayu-campus-mail.jelsonwang.chatgpt.site|https://dyroam.invalid|g; s|https://formspree.io/f/[a-z]*|https://dyroam.invalid/f|g' || true
cp /tmp/src/LICENSE dist/LICENSE.txt || true
find dist -type f | wc -l
cp dist/index.html dist/campus.html
cp home.html dist/index.html
cp demo.html dist/demo.html
cp online.js dist/online.js
cp hook.js dist/hook.js
printf 'self.addEventListener("install",e=>self.skipWaiting());self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.map(c=>caches.delete(c)))).then(()=>self.registration.unregister()))});' > dist/sw.js
cp gate.js dist/gate.js
cp gate-ui.js dist/gate-ui.js
python3 -c "import pathlib; p=pathlib.Path('dist/campus.html'); s=p.read_text(); s=s.rsplit('</body>',1)[0]+'<script src=\"gate-ui.js?v=1798731117\"></script></body>'+s.rsplit('</body>',1)[1]; p.write_text(s)"
python3 -c "import pathlib; p=pathlib.Path('dist/campus.html'); s=p.read_text(); s=s.rsplit('</body>',1)[0]+'<script src=\"gate.js?v=1798731117\"></script></body>'+s.rsplit('</body>',1)[1]; p.write_text(s)"
python3 -c "import pathlib; p=pathlib.Path('dist/scene.html'); s=p.read_text(); s=s.replace('<head>','<head><script>'+pathlib.Path('hook.js').read_text()+'</script>',1); p.write_text(s)"
python3 -c "import pathlib; p=pathlib.Path('dist/scene.html'); s=p.read_text(); s=s.rsplit('</body>',1)[0]+'<script>'+pathlib.Path('online.js').read_text()+'</script></body>'+s.rsplit('</body>',1)[1]; p.write_text(s)"
python3 - <<'PY'
import pathlib
for name in ['dist/campus.html','dist/scene.html']:
    p=pathlib.Path(name); s=p.read_text()
    s=s.replace("script-src 'unsafe-inline'","script-src 'unsafe-inline' 'self'")
    s=s.replace("connect-src 'self'","connect-src 'self' wss://ws.ixueyn.dpdns.org https://ws.ixueyn.dpdns.org")
    p.write_text(s)
print('csp fixed')
PY
python3 - <<'PY'
import pathlib
for name in ['dist/scene.html','dist/campus.html']:
    p=pathlib.Path(name); s=p.read_text()
    s=s.replace('id="mlNpc"','id="mlNpc" style="display:none!important"')
    p.write_text(s)
print('mlNpc hidden at build')
PY
python3 - <<'PY'
import pathlib
for name in ['dist/play.html','dist/dayu-campus.html']:
    p=pathlib.Path(name); s=p.read_text()
    s=s.replace('<head>','<head><script>'+pathlib.Path('hook.js').read_text()+'</script>',1)
    s=s.rsplit('</body>',1)[0]+'<script>'+pathlib.Path('online.js').read_text()+'</script></body>'+s.rsplit('</body>',1)[1]
    s=s.replace("script-src 'unsafe-inline'","script-src 'unsafe-inline' 'self'")
    s=s.replace("connect-src 'self'","connect-src 'self' wss://ws.ixueyn.dpdns.org https://ws.ixueyn.dpdns.org")
    p.write_text(s)
print('play injected')
PY
cp game.html dist/game.html
cp game-main.js dist/game-main.js

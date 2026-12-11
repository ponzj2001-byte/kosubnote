// 오프라인 저장. 앱 파일은 네트워크 우선(새 버전 바로 반영, 연결이 느리면 3초 뒤 보관본), 암호화된 내용(c/)은 보관본 우선(한 번 받으면 다시 안 받음).
// 사용자 입력(메모·일정 등)은 브라우저 저장소에 있으므로 여기서 건드리지 않는다. 내용을 바꾸면 DATA 이름을 올린다.
const SHELL = 'kosn-shell-f8810ad7';
const DATA = 'kosn-data-202612111352';
const FILES = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'css/app.css', 'css/kb.css', 'css/fonts.css', 'fonts/Gaegu-400.woff2', 'fonts/Gaegu-700.woff2', 'fonts/HiMelody-400.woff2', 'fonts/MaruBuri-400.woff2', 'fonts/MaruBuri-700.woff2', 'fonts/NanumPenScript-400.woff2', 'fonts/OldHangul-400.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/boot.js', 'js/core.js', 'js/reader.js', 'js/stats.js', 'js/quiz.js', 'js/study.js', 'js/guide.js', 'js/main.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    try {   // 암호화된 내용 묶음도 미리 받아 둔다 (오프라인 공부용)
      const idx = await (await fetch('c/index.json', { cache: 'reload' })).json();
      const data = await caches.open(DATA);
      for (const f of Object.keys(idx.files)) if (!(await data.match('c/' + f))) await data.add(new Request('c/' + f, { cache: 'reload' }));
    } catch (err) { }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kosn-') && k !== SHELL && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
let slowUntil = 0;       // 연결이 느리면 잠시 보관본을 먼저 쓴다 (약한 와이파이에서 흰 화면으로 기다리지 않게)
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  if (/\/c\/[^/]+\.bin$/.test(path)) {
    e.respondWith((async () => {
      const data = await caches.open(DATA), key = path.slice(path.lastIndexOf('/c/') + 1);
      const hit = await data.match(key); if (hit) return hit;
      const r = await fetch(req); if (r.ok) e.waitUntil(data.put(key, r.clone()).catch(() => { })); return r;
    })());
    return;
  }
  const net = fetch(req, { cache: 'no-cache' });
  e.waitUntil(net.then(r => { if (!r.ok) return; const c = r.clone(); return caches.open(SHELL).then(x => x.put(req, c)); }).catch(() => { }));    // 보관본을 먼저 내줘도 새 파일은 끝까지 받아 둔다
  e.respondWith((async () => {
    const saved = await caches.match(req, { ignoreSearch: true });
    if (!saved) return net;
    if (Date.now() < slowUntil) return saved;
    let t;
    const late = new Promise(res => { t = setTimeout(() => { slowUntil = Date.now() + 60000; res(saved); }, 3000); });
    return Promise.race([net.then(r => r.ok ? r : saved, () => saved).finally(() => clearTimeout(t)), late]);
  })());
});

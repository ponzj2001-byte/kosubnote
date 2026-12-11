// 시작: 접속코드 확인 → 열쇠 받기 → 암호화된 내용 풀기 → 앱 화면 불러오기
// 규칙: 첫 사용일부터 2년 6개월, 폰 1 + 태블릿 1, 교체 합쳐 1회, 마지막 확인 뒤 2일(48시간)이 지나면 인터넷 확인 필수
// 서버로 보내는 것: 접속코드, 기기 식별값, 기기 종류(폰/태블릿), 기기 이름(예: Galaxy S24) 뿐. 메모, 일정, 기록은 보내지 않는다.
'use strict';
(function () {
  const CFG = window.EL_CFG || {};
  const LK = 'kosn.v1.license', DK = 'kosn.v1.device';
  const GRACE = 48 * 3600e3, ROLLBACK = 10 * 60e3;
  const $b = s => document.querySelector(s);
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  // ---------- 열쇠 보관 (IndexedDB, 꺼낼 수 없는 형태) ----------
  function idb() {
    return new Promise((res, rej) => { const r = indexedDB.open('kosn', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  async function kget(name) { const db = await idb(); return new Promise(res => { const q = db.transaction('k').objectStore('k').get(name); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }
  async function kput(name, v) { const db = await idb(); return new Promise(res => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(v, name); t.oncomplete = () => res(); t.onerror = () => res(); }); }
  async function kdel(name) { const db = await idb(); return new Promise(res => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').delete(name); t.oncomplete = () => res(); t.onerror = () => res(); }); }

  // ---------- 기기 식별값, 종류 ----------
  async function deviceId() {
    let id = ls.get(DK) || await kget('device');
    if (!id) id = (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));
    ls.set(DK, id); await kput('device', id);
    return id;
  }
  function deviceKind() {
    const ua = navigator.userAgent, s = Math.min(screen.width, screen.height);
    const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return iPad || s >= 600 ? 'tablet' : 'phone';
  }
  function deviceModel() {
    const ua = navigator.userAgent;
    const m = ua.match(/Android [\d.]+; ([^;)]+)/);
    if (m) return m[1].replace(/Build.*$/, '').trim().slice(0, 40);
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
    return (navigator.platform || 'PC').slice(0, 40);
  }

  // ---------- 서버 확인 ----------
  async function ask(action, code) {
    if (!CFG.licenseUrl) throw new Error('nourl');
    // 기기 종류는 처음 등록한 값을 계속 쓴다 (폴더블 폰을 펼쳤다 접었다 해도 같은 자리로 확인)
    const kind = (ls.get(LK) || {}).kind || deviceKind();
    const body = JSON.stringify({ action, code, device: await deviceId(), kind, model: deviceModel(), ver: CFG.ver || '' });
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(CFG.licenseUrl, { method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow' });
      return await r.json();
    } finally { clearTimeout(to); }
  }
  async function saveKey(b64) {
    const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    await kput('content', key);
    return key;
  }
  async function wipe(reason, extra) {
    await kdel('content');
    try { for (const k of (await caches.keys()).filter(k => k.startsWith('kosn-'))) { const c = await caches.open(k); for (const r of await c.keys()) if (r.url.includes('/c/')) await c.delete(r); } } catch (e) { }
    const L = ls.get(LK) || {}; L.locked = reason; Object.assign(L, extra || {}); ls.set(LK, L);
  }

  // ---------- 암호화된 내용 풀기 ----------
  let KEY = null; const bundles = new Map(), urls = new Map();
  async function fetchBin(name) {
    const r = await fetch('c/' + name + '?v=' + encodeURIComponent(CFG.dataVer || ''));
    if (!r.ok) throw new Error('fetch ' + name);
    const buf = await r.arrayBuffer();
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, KEY, new Uint8Array(buf, 12));
  }
  async function gunzip(buf) {
    const ds = new DecompressionStream('gzip');
    return new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
  }
  // 그림: <img data-asset="img/st/p061.webp"> → 필요할 때 풀어서 보여 줌
  window.assetUrl = async function (path) {
    if (urls.has(path)) return urls.get(path);
    const a = (window.ASSETS || {})[path]; if (!a) return '';
    if (!bundles.has(a[0])) bundles.set(a[0], fetchBin(a[0]));
    let buf;
    try { buf = await bundles.get(a[0]); } catch (e) { bundles.delete(a[0]); throw e; }    // 실패한 묶음은 다음에 다시 받는다
    const u = URL.createObjectURL(new Blob([new Uint8Array(buf, a[1], a[2])], { type: a[3] }));
    urls.set(path, u); return u;
  };
  function hydrate(root) {
    root.querySelectorAll('img[data-asset]:not([src])').forEach(img => {
      img.setAttribute('src', 'data:image/gif;base64,R0lGODlhAQABAAAAACw='); img.classList.add('loading');
      window.assetUrl(img.dataset.asset).then(u => { img.src = u; img.classList.remove('loading'); },
        () => { img.classList.remove('loading'); window.toast && toast('그림을 받지 못했습니다. 인터넷에 연결한 뒤 다시 열어 주세요.'); });
    });
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && hydrate(n)))).observe(document.documentElement, { childList: true, subtree: true });

  const loaded = new Set();          // 다시 시도할 때 이미 읽은 파일을 또 읽지 않게
  async function loadApp() {
    splash('내용을 여는 중…');
    const data = JSON.parse(await gunzip(await fetchBin('data.bin')));
    Object.assign(window, { SN: data.SN, SN_TOC: data.SN_TOC, QZ: data.QZ, ST: data.ST, ASSETS: data.ASSETS, DATA_VER: data.v });
    for (const f of ['core', 'reader', 'stats', 'quiz', 'study', 'guide', 'main']) if (!loaded.has(f)) {
      await new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = `js/${f}.js?v=${CFG.ver}`; s.onload = res; s.onerror = rej; document.body.appendChild(s);
      });
      loaded.add(f);
    }
    $b('#bootScr')?.remove();
    // 앱을 켜 둔 동안 다시 확인 (백그라운드에서는 타이머가 멈추므로 앱으로 돌아올 때도 본다)
    setInterval(recheck, 3600e3);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recheck(); });
    setTimeout(fillCache, 20000);
  }
  // 마지막 확인 뒤 6시간이 지났으면 다시 확인. 2일이 넘도록 확인이 안 되면 앱을 켜 둔 채여도 잠금 화면으로 간다
  async function recheck() {
    const L = ls.get(LK); if (!L || Date.now() - (L.lastCheck || 0) < 6 * 3600e3) return;
    if ((await verify(false)) === null && Date.now() - (L.lastCheck || 0) > GRACE) location.reload();
  }
  // 첫 설치 때 연결이 끊겨 내용 묶음을 덜 받았으면 마저 받아 둔다 (오프라인 공부용)
  async function fillCache() {
    try {
      if (!navigator.onLine || !navigator.serviceWorker?.controller) return;
      const idx = await (await fetch('c/index.json')).json();
      for (const f of Object.keys(idx.files)) if (!(await caches.match('c/' + f))) await (await fetch('c/' + f + '?v=' + encodeURIComponent(CFG.dataVer || ''))).blob();
    } catch (e) { }
  }

  // ---------- 화면 ----------
  const WHY = {
    nocode: '등록되지 않은 접속코드입니다. 받은 코드를 다시 확인해 주세요.',
    revoked: '사용이 중지된 접속코드입니다. 코드를 준 분께 확인해 주세요.',
    expired: '사용 기간이 끝났습니다. 블로그 신청서에서 갱신을 신청하면 같은 코드로 2년 6개월 더 쓸 수 있습니다.',
    device: '이 접속코드는 이미 폰, 태블릿 교체 1회를 사용했습니다. 새 기기에서는 쓸 수 없습니다. 코드를 준 분께 확인해 주세요.',
    moved: '이 접속코드가 다른 기기로 옮겨져, 이 기기에서는 더 이상 쓸 수 없습니다.',
    clock: '휴대폰의 날짜, 시각이 실제와 다릅니다. 자동 날짜, 시간을 켠 뒤 다시 여세요.',
    offline: '마지막 인터넷 확인 뒤 2일이 지났습니다. 인터넷에 연결한 뒤 다시 확인을 눌러 주세요.',
    network: '인터넷에 연결되어 있지 않거나 확인 서버에 닿지 않습니다. 연결을 확인한 뒤 다시 시도해 주세요.',
    bad: '접속코드 형식이 맞지 않습니다. 예) KO-AB12-CD34',
    nourl: '확인 서버 주소가 아직 설정되지 않았습니다.'
  };
  function shell(inner) {
    let el = $b('#bootScr');
    if (!el) { el = document.createElement('div'); el.id = 'bootScr'; document.body.appendChild(el); }
    el.innerHTML = `<div class="lock"><div class="logo">국</div><div class="h1" style="font-size:1.15rem">최고점 국어임용 서브노트 및<br>인출과 기출통계분석 학습앱</div>${inner}</div>`;
    return el;
  }
  function splash(msg) { shell(`<div class="small">${msg}</div><div class="spin"></div>`); }
  // 접속코드 정리: 'ko-ab12 cd34', 'AB12CD34'처럼 넣어도 KO-AB12-CD34로 맞춘다
  function codeOf(raw) {
    const v = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const body = v.length === 10 && v.startsWith('KO') ? v.slice(2) : v.length === 8 ? v : '';
    return body ? `KO-${body.slice(0, 4)}-${body.slice(4)}` : '';
  }
  // 입력하는 동안: 대문자로 바꾸고 'KO-' 뒤에 4자리마다 '-'를 넣는다 (한 글자씩 쳐도, 붙여 넣어도 같은 결과)
  function codeTyping(raw) {
    const v = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!v.startsWith('KO')) return v.slice(0, 8);
    const b = v.slice(2, 10), dash = /-\s*$/.test(raw);
    return 'KO' + (b || dash ? '-' : '') + b.slice(0, 4) + (b.length > 4 || (b.length === 4 && dash) ? '-' : '') + b.slice(4);
  }
  function codeScreen(msg, typed) {
    const L = ls.get(LK) || {};
    const val = String(typed ?? L.code ?? '').replace(/[^A-Za-z0-9-]/g, '');
    const el = shell(`<div class="small">받으신 <b>접속코드</b>를 입력하세요.<br>처음 입력한 날부터 <b>2년 6개월</b> 동안 쓸 수 있고, 끝나면 갱신할 수 있습니다.</div>
      ${msg ? `<div class="bootMsg">${msg}</div>` : ''}
      <div class="codeIn"><input id="bcode" placeholder="KO-0000-0000" maxlength="20" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go" value="${val}"></div>
      <button class="btn" id="bgo">확인</button>
      <div class="tiny" style="max-width:330px;line-height:1.6">• 확인에는 인터넷이 필요합니다. 접속코드와 기기 식별값, 기기 종류만 확인용으로 전송되며, 메모, 일정, 기록은 전송되지 않습니다.<br>
      • <b>앱을 먼저 홈 화면에 설치한 뒤, 설치된 앱에서</b> 코드를 넣으세요. 브라우저에서 넣고 나중에 설치하면 새 기기로 계산될 수 있습니다.<br>
      • 폰 1대, 태블릿 1대까지 쓸 수 있고, 기기 교체는 합쳐서 1회만 됩니다. 이 앱은 받은 분 본인만 쓸 수 있습니다.</div>`);
    const inp = el.querySelector('#bcode');
    inp.oninput = () => { const v = codeTyping(inp.value); if (v !== inp.value) inp.value = v; };
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); el.querySelector('#bgo').click(); } };
    el.querySelector('#bgo').onclick = async () => {
      const code = codeOf(inp.value);
      if (!code) return codeScreen(WHY.bad, inp.value);
      splash('접속코드를 확인하는 중…');
      try {
        const r = await ask('activate', code);
        if (!r.ok) { if (r.why === 'expired') ls.set(LK, Object.assign(ls.get(LK) || {}, { code, expires: r.expires, first: r.first })); return codeScreen(WHY[r.why] || WHY.network, code); }
        KEY = await saveKey(r.key);
        ls.set(LK, { code, kind: r.kind, first: r.first, expires: r.expires, lastCheck: r.now, lastSeen: Date.now(), activatedAt: Date.now() });
        await loadApp();
      } catch (e) { codeScreen(WHY[e.message] || WHY.network, code); }
    };
  }
  function lockedScreen(reason) {
    const L = ls.get(LK) || {};
    const el = shell(`<div class="bootMsg">${WHY[reason] || WHY.network}${reason === 'expired' && L.expires ? `<br><b>사용 기간: ${L.first || ''} ~ ${L.expires}</b>` : ''}</div>
      ${reason === 'offline' || reason === 'network' || reason === 'clock' ? '<button class="btn" id="bre">다시 확인</button>' : '<button class="btn ghost" id="bnew">다른 접속코드 입력</button>'}
      <button class="btn ghost" id="bbk">⬇ 내 메모, 일정 백업 내보내기</button>
      <div class="tiny" style="max-width:320px">${reason === 'offline' || reason === 'network' || reason === 'clock'
        ? '서브노트, 통계 내용과 내 메모, 일정, 기록은 이 기기에 그대로 있습니다. 확인이 끝나면 바로 다시 열립니다.'
        : '서브노트, 통계 내용은 이 기기에서 지워졌거나 잠겼습니다. 내 메모, 일정, 기록은 이 기기에 남아 있어 백업으로 내보낼 수 있습니다.'}</div>`);
    el.querySelector('#bre') && (el.querySelector('#bre').onclick = () => boot());
    el.querySelector('#bnew') && (el.querySelector('#bnew').onclick = () => codeScreen());
    el.querySelector('#bbk').onclick = () => {
      const data = {}; Object.keys(localStorage).filter(k => k.startsWith('kosn.v1.') && k !== LK && k !== DK).forEach(k => { try { data[k.slice(8)] = JSON.parse(localStorage.getItem(k)); } catch (e) { } });
      window.saveFile('최고점국어_백업.json', new Blob([JSON.stringify({ app: '최고점국어', v: 1, at: new Date().toISOString(), data })], { type: 'application/json' }));
    };
  }
  // 파일 저장: 아이폰, 아이패드는 공유 창(‘파일에 저장’), 그 밖의 기기는 다운로드 폴더로
  window.saveFile = async function (name, blob) {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare) {
      try {
        const f = new File([blob], name, { type: blob.type });
        if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; }
      } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  };

  // ---------- 확인 ----------
  const FINAL = ['nocode', 'revoked', 'expired', 'moved', 'device'];    // 서버가 분명히 거절한 경우에만 내용을 지운다
  async function verify(blocking) {
    const L = ls.get(LK); if (!L || !L.code) return false;
    try {
      const r = await ask('check', L.code);
      if (!r.ok && !FINAL.includes(r.why)) return null;
      if (!r.ok) { await wipe(r.why, r.expires ? { expires: r.expires, first: r.first } : null); if (blocking) lockedScreen(r.why); else location.reload(); return false; }
      if (r.key && !(await kget('content'))) await saveKey(r.key);
      Object.assign(L, { lastCheck: r.now, lastSeen: Date.now(), first: r.first, expires: r.expires, kind: r.kind }); delete L.locked; ls.set(LK, L);
      return true;
    } catch (e) { return null; }      // 연결 안 됨
  }
  window.licenseInfo = () => {
    const L = ls.get(LK) || {}, now = Date.now();
    const left = L.expires ? Math.floor((new Date(L.expires + 'T23:59:59+09:00') - now) / 864e5) + 1 : null;
    return { code: L.code, kind: L.kind, first: L.first, expires: L.expires, left, lastCheck: L.lastCheck, graceLeft: L.lastCheck ? GRACE - (now - L.lastCheck) : 0 };
  };
  window.checkNow = () => verify(false);

  async function start() {
    splash('준비하는 중…');
    if (!window.crypto?.subtle || !window.DecompressionStream || !window.indexedDB) {
      return shell(`<div class="bootMsg">이 브라우저에서는 열 수 없습니다. 갤럭시는 크롬, 삼성 인터넷 최신판, 아이폰, 아이패드는 iOS 16.4 이상의 사파리에서 열어 주세요.</div>`);
    }
    let L = ls.get(LK);
    KEY = await kget('content');
    if (!L || !L.code || (!KEY && !L.locked)) return codeScreen();
    if (L.locked && L.locked !== 'offline' && L.locked !== 'network') return lockedScreen(L.locked);
    const now = Date.now();
    let checked = false;
    if (L.lastSeen && now < L.lastSeen - ROLLBACK) {
      // 시계가 뒤로 갔다: 인터넷이 되면 서버에서 다시 확인하고 열어 준다 (시계가 잠깐 앞서 있다가 바로잡힌 경우). 안 되면 잠금
      const ok = await verify(true);
      if (ok === false) return;
      if (ok === null) return lockedScreen('clock');
      checked = true; L = ls.get(LK); KEY = await kget('content');
    }
    if (L.expires && new Date(L.expires + 'T23:59:59+09:00').getTime() < now) {
      // 기기 시계만 앞서 있을 수도 있으니 서버에 먼저 묻는다. 서버가 아직 쓸 수 있다고 하면 지우지 않는다
      const ok = checked || await verify(true);
      if (ok === false) return;
      if (ok === null) { await wipe('expired'); return lockedScreen('expired'); }
      checked = true; L = ls.get(LK); KEY = await kget('content');
    }
    const stale = !checked && (!L.lastCheck || now - L.lastCheck > GRACE || !KEY);
    if (stale) {
      const ok = await verify(true);
      if (ok === false) return;
      if (ok === null) return lockedScreen('offline');
      KEY = await kget('content');
    } else {
      L.lastSeen = Math.max(L.lastSeen || 0, now); ls.set(LK, L);
      if (navigator.onLine && !checked) verify(false);         // 연결되어 있으면 뒤에서 조용히 확인
    }
    try { await loadApp(); } catch (e) { console.error(e); lockedScreen('network'); }
  }
  function boot() { start().catch(e => { console.error(e); lockedScreen('network'); }); }      // 저장소 오류 등으로 멈춰 있지 않게
  if (location.protocol !== 'file:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  boot();
})();

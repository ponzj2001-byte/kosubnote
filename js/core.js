// 최고점국어 공통 기능: 저장소, 설정, 화면 이동, 소리, 진동, 화면 켜짐 유지, 배터리, 알림
// 사용자가 입력한 모든 것은 이 기기의 저장소에만 둔다. 밖으로 보내는 코드 없음.
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const FULL_NAME = '최고점 국어임용 서브노트 및 인출과 기출통계분석 학습앱';
const APP_NOTICE = '이 앱에는 0단계 「기출 통계와 진단서」와 6단계 「좌표 서브노트」가 들어 있습니다. 인출 퀴즈는 이 앱에 담긴 6단계 서브노트에 대한 인출 퀴즈이며, 문제마다 서브노트의 그 자리로 돌아가 다시 읽을 수 있습니다. 다른 단계 책과 인출지는 PDF로 따로 공부하세요.';
const NOTICE = [
  '이 앱은 받은 분 본인만 쓸 수 있으며 다른 사람에게 공유할 수 없습니다.',
  '사용 기간은 접속코드를 처음 입력한 날부터 2년 6개월이며, 갱신하면 2년 6개월씩 늘어납니다. 폰을 바꾸거나 태블릿을 추가해도 기간은 그대로 이어집니다.',
  '폰 1대와 태블릿 1대까지 쓸 수 있고, 기기 교체는 폰과 태블릿을 합쳐 1회만 가능합니다.',
  '마지막 인터넷 확인 뒤 2일이 지나면 인터넷에 한 번 연결해야 앱이 열립니다.',
  '메모, 일정, 기록은 이 기기에만 저장되며 다른 사람에게 전송되지 않습니다. 기기를 바꾸기 전에 꼭 백업을 내보내세요.',
  '기간이 끝나거나 사용이 중지되면 서브노트와 통계 내용이 기기에서 지워집니다. 갱신하면 같은 코드로 2년 6개월 더 쓸 수 있습니다.',
  '앱을 지웠다 다시 설치하거나 브라우저 데이터(사이트 데이터)를 지우면 새 기기로 계산되어 교체 1회가 쓰일 수 있습니다.',
  '아이폰과 아이패드는 배터리 알림과 진동이 되지 않고, 무음 모드에서는 소리가 나지 않을 수 있습니다. iOS 16.4 이상이 필요합니다.'
];
const PRIVATE_KEYS = ['license', 'device'];   // 백업에 넣지 않는 값(접속 정보)
const asImg = (path, alt = '', cls = '') => `<img data-asset="${esc(path)}" alt="${esc(alt)}" class="${cls}" loading="lazy">`;

// ---------- 저장소 (키 이름은 업데이트해도 바뀌지 않게 고정) ----------
const KEY = 'kosn.v1.';  // 윤리 앱(elsn)과 같은 주소에 있어도 섞이지 않게
const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { toast('저장 공간이 부족합니다. 백업 후 정리해 주세요.'); return false; } },
  del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { } },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(KEY)).map(k => k.slice(KEY.length)); } catch (e) { return []; } }
};

// ---------- 설정 ----------
const DEF = {
  fs: 1, lh: 1.72, theme: 'light', kwColor: true, motion: true,
  wake: true, battery: 20, sound: true, vol: 0.6, vibrate: true,
  qShuffle: false, qHints: true, qEssay: 'some', qSize: '20', qTypes: null,
  pomoF: 25, pomoB: 5, essayMin: 15, start: 'home', exam: '', examName: '1차 시험',
  memoColors: ['#dcfce7', '#ede9fe', '#e0f2fe', '#fef9c3', '#fce7f3', '#ffedd5', '#ccfbf1', '#e5e7eb'],
  pin: '', pinLen: 0, lockMin: 0, backupDays: 30
};
let S = Object.assign({}, DEF, store.get('settings', {}));
function saveSet() { store.set('settings', S); applySet(); }
function applySet() {
  const b = document.body;
  b.dataset.theme = S.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.theme;
  document.documentElement.style.setProperty('--fs', S.fs);
  document.documentElement.style.setProperty('--lh', S.lh);
  b.classList.toggle('noKwColor', !S.kwColor);
  b.classList.toggle('noMotion', !S.motion);
  wake.sync();
}

// ---------- 알림, 시트 ----------
let toastT;
function toast(msg, ms = 1900) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}
function sheet(html, onOpen) {
  const s = $('#sheet'), b = $('#sheetBody');
  b.onclick = b.oninput = null;          // 앞 시트의 동작이 남지 않게
  b.innerHTML = html; s.hidden = false;
  s.onclick = e => { if (e.target === s) closeSheet(); };
  onOpen && onOpen($('#sheetBody'));
}
function closeSheet() { $('#sheet').hidden = true; }

// ---------- 소리: 앱 안에서 합성 (파일 없음) ----------
const snd = (() => {
  let ac, master;
  function ctx() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    master.gain.value = S.vol;
    return ac;
  }
  function tone(f, t0, dur, g = .25, type = 'sine', f2) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v); v.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(t0, dur, g = .15, from = 2400, to = 600) {
    const a = ctx(); if (!a) return;
    const n = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(), t = a.currentTime + t0;
    s.buffer = n; f.type = 'bandpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    v.gain.value = g; s.connect(f); f.connect(v); v.connect(master); s.start(t);
  }
  const lib = {
    tap: () => tone(660, 0, .06, .08, 'triangle'),
    flip: () => { noise(0, .28, .22, 3200, 500); tone(380, .05, .18, .06, 'sine', 760); },
    ok: () => { tone(880, 0, .16, .22, 'triangle'); tone(1318, .09, .32, .2, 'triangle'); },
    bad: () => { tone(196, 0, .28, .25, 'square', 120); tone(150, .1, .3, .12, 'sine'); },
    combo: n => { [0, 1, 2, 3].forEach(i => tone(660 * Math.pow(1.26, i + Math.min(n, 6) * .2), i * .06, .14, .14, 'triangle')); },
    pop: () => { tone(520, 0, .07, .16, 'sine', 1040); tone(1040, .05, .08, .08, 'sine'); },
    save: () => tone(1500, 0, .04, .05, 'sine'),
    chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .18, 1.1, .16, 'sine')); },
    start: () => { tone(523, 0, .1, .14, 'triangle'); tone(784, .08, .16, .14, 'triangle'); },
    stop: () => { tone(784, 0, .1, .14, 'triangle'); tone(523, .08, .18, .14, 'triangle'); },
    page: () => noise(0, .12, .08, 4000, 1500),
    done: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .35, .16, 'triangle')); }
  };
  return (name, arg) => { if (!S.sound) return; try { lib[name] && lib[name](arg); } catch (e) { } };
})();
const buzz = p => { if (S.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };

// ---------- 화면 켜짐 유지 ----------
const wake = (() => {
  let lock = null;
  async function on() {
    if (!S.wake || lock || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { }
  }
  function off() { try { lock && lock.release(); } catch (e) { } lock = null; }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') on(); });
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, on, { passive: true }));
  return { sync() { S.wake ? on() : off(); }, get active() { return !!lock; }, supported: 'wakeLock' in navigator };
})();

// ---------- 배터리 알림 (갤럭시 등 지원 기기만) ----------
async function watchBattery() {
  if (!navigator.getBattery) return;
  try {
    const b = await navigator.getBattery(); let warned = false;
    const chk = () => {
      if (!S.battery) return;
      if (!b.charging && b.level * 100 <= S.battery && !warned) { warned = true; toast(`🔋 배터리 ${Math.round(b.level * 100)}%, 화면 켜짐 유지 중이에요. 충전기를 연결하세요.`, 4200); buzz([60, 60, 60]); }
      if (b.charging || b.level * 100 > S.battery + 5) warned = false;
    };
    b.addEventListener('levelchange', chk); b.addEventListener('chargingchange', chk); chk();
  } catch (e) { }
}

// ---------- 반짝임 효과 ----------
function burst(x, y, n = 26, colors = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4']) {
  if (!S.motion) return;
  const fx = $('#fx');
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.background = colors[i % colors.length];
    fx.appendChild(s);
    const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 160, dx = Math.cos(a) * v, dy = Math.sin(a) * v - 120;
    s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px,${dy + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

// ---------- 글자 처리 ----------
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function choseong(s) { return [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join(''); }
const isCho = q => /^[ㄱ-ㅎ\s]+$/.test(q);
// 괄호 속 한자 풀이는 빼고 견주되, 발음 표기 [ ] 안의 글자는 살린다 (예: [꼰닙])
const norm = s => { const k = t => t.replace(/[\s·・,.'"‘’“”「」『』()\[\]\/\-–—~:;!?]/g, '').toLowerCase(); const a = k(String(s).replace(/\([^()]*\)/g, '')); return a || k(String(s)); };
function hitIndex(text, q) {
  if (!q) return -1;
  if (isCho(q)) return choseong(text).replace(/\s/g, '').indexOf(q.replace(/\s/g, '')) >= 0 ? choseong(text).indexOf(q.replace(/\s/g, '')[0]) : -1;
  return text.toLowerCase().indexOf(q.toLowerCase());
}
function markHit(text, q) {
  if (!q || isCho(q)) return esc(text);
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<em class="hit">' + esc(text.slice(i, i + q.length)) + '</em>' + esc(text.slice(i + q.length));
}
function snippet(text, q, n = 60) {
  const i = Math.max(0, text.toLowerCase().indexOf((q || '').toLowerCase()));
  const s = Math.max(0, i - 20);
  return (s ? '…' : '') + text.slice(s, s + n) + (s + n < text.length ? '…' : '');
}

// ---------- 화면 이동 ----------
const R = { routes: {}, cur: '', offs: [] };
function route(name, fn) { R.routes[name] = fn; }
const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const hashParts = () => location.hash.slice(1).split('/').map(dec);
function go(hash) { if (hashParts().join('/') === hash) render(); else location.hash = hash; }
// 화면을 떠날 때 할 일(스크롤 감시 끄기, 읽어주기 멈추기 등)
function onLeave(fn) { R.offs.push(fn); }
function render() {
  R.offs.splice(0).forEach(f => { try { f(); } catch (e) { } });
  const parts = hashParts(), [name, ...args] = parts[0] ? parts : ['home'], h = parts.join('/') || 'home';
  const fn = R.routes[name] || R.routes.home;
  closeSheet(); hideSel(); document.body.classList.remove('hideKw');
  // 화면마다 새 상자로 바꿔 이전 화면의 이벤트가 남지 않게 한다
  const old = $('#view'), v = old.cloneNode(false); v.className = ''; old.replaceWith(v);
  document.body.classList.toggle('sub', args.length > 0 || ['search', 'settings', 'hub', 'lock', 'guide'].includes(name));
  const tab = { home: 'home', sn: 'sn', read: 'sn', st: 'st', quiz: 'quiz', my: 'my', hub: 'sn' }[name] || '';
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  moveInk();
  R.cur = h;
  fn(v, ...args);
  window.scrollTo(0, 0);
}
function setTitle(t) { $('#topTitle').textContent = t; }
function moveInk() {
  const on = $('#tabs button.on'), ink = $('#tabInk');
  if (!on) { ink.style.width = '0'; return; }
  ink.style.left = (on.offsetLeft + 6) + 'px'; ink.style.width = (on.offsetWidth - 12) + 'px';
}
function hideSel() { const b = $('#selBar'); if (b) b.hidden = true; }

// 한글 입력 중 Enter: 글자를 조합하는 동안 누른 Enter는 조합이 끝난 뒤 한 번만 처리한다 (마지막 글자 겹침, 두 번 실행 방지)
function onEnter(root, test, fn) {
  let pend = null, t;
  root.addEventListener('keydown', e => {
    if ((e.key !== 'Enter' && e.keyCode !== 13) || !test(e.target)) return;
    if (e.isComposing || e.keyCode === 229) { pend = e.target; return; }
    pend = null; clearTimeout(t); e.preventDefault(); fn(e.target);
  });
  root.addEventListener('compositionend', e => { if (pend !== e.target) return; pend = null; clearTimeout(t); t = setTimeout(() => fn(e.target), 80); });
}

// ---------- 백업 (이 기기 안의 파일로만) ----------
async function exportBackup() {
  const data = {}; store.keys().filter(k => !PRIVATE_KEYS.includes(k)).forEach(k => data[k] = store.get(k));
  const blob = new Blob([JSON.stringify({ app: '최고점국어', v: 1, at: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
  if (!(await window.saveFile(`최고점국어_백업_${todayKey()}.json`, blob))) return;
  store.set('lastBackup', Date.now()); toast('백업 파일을 이 기기에 저장했습니다. 다른 사람에게 보내지 마세요.', 3200);
}
// 불러오기는 덮어쓰지 않고 합친다: 폰과 태블릿에서 따로 쓴 메모, 일정, 기록이 모두 남는다
const newer = (a, b) => ((b && (b.upd || b.at)) || 0) > ((a && (a.upd || a.at)) || 0) ? b : a;
const joinText = (a, b) => !a ? b || '' : !b || a.includes(b) ? a : b.includes(a) ? b : a + '\n' + b;
function mergeKey(k, cur, inc) {
  if (cur == null) return inc;
  if (inc == null) return cur;
  if (Array.isArray(cur) && Array.isArray(inc)) {
    if (!cur.concat(inc).every(x => x && x.id != null)) return cur;
    const by = new Map(cur.map(x => [x.id, x]));
    inc.forEach(x => {
      const a = by.get(x.id); if (!a) return by.set(x.id, x);
      const keep = newer(a, x); by.set(x.id, keep);
      // 같은 메모를 두 기기에서 다르게 고쳤으면 새 글을 두고, 옛 글은 새 메모지로 남긴다 (여러 번 불러와도 한 장만)
      if (k === 'memos' && ((a.title || '') !== (x.title || '') || (a.body || '') !== (x.body || ''))) {
        const old = keep === a ? x : a, id = old.id + '~' + (old.upd || old.at || 0);
        if (!by.has(id)) by.set(id, Object.assign({}, old, { id, title: ((old.title || '') + ' (다른 기기에서 쓴 글)').trim() }));
      }
    });
    const out = [...by.values()];
    return ['bms', 'memoTrash'].includes(k) ? out.sort((a, b) => (b.at || 0) - (a.at || 0)) : out;
  }
  if (typeof cur !== 'object' || typeof inc !== 'object') return k === 'qbest' ? Math.max(+cur || 0, +inc || 0) : cur;
  switch (k) {
    case 'settings': return cur.exam ? cur : Object.assign({}, cur, { exam: inc.exam || '', examName: inc.examName || cur.examName });
    case 'pos': case 'qcur': case 'timer': return k === 'timer' ? cur : newer(cur, inc);
    case 'plan': {
      const o = Object.assign({}, inc, cur);
      Object.keys(inc).forEach(d => {
        if (!cur[d]) return;
        const a = cur[d], b = inc[d];
        o[d] = Object.assign({}, b, a, {
          todos: mergeKey('todos', a.todos || [], b.todos || []).map(t => (b.todos || []).some(x => x.id === t.id && x.done) ? Object.assign({}, t, { done: true }) : t),
          memo: joinText(a.memo, b.memo), goalMin: a.goalMin || b.goalMin || '',
          repDone: Object.assign({}, b.repDone, Object.fromEntries(Object.entries(a.repDone || {}).filter(([, v]) => v)))
        });
      });
      return o;
    }
    case 'monthGoal': {
      const o = Object.assign({}, inc, cur);
      Object.keys(inc).forEach(m => { if (cur[m]) o[m] = { goal: joinText(cur[m].goal, inc[m].goal), review: joinText(cur[m].review, inc[m].review) }; });
      return o;
    }
    case 'srs': { const o = Object.assign({}, inc, cur); Object.keys(inc).forEach(id => { if (cur[id] && (inc[id].n || 0) > (cur[id].n || 0)) o[id] = inc[id]; }); return o; }
    case 'read': { const o = Object.assign({}, inc, cur); Object.keys(inc).forEach(n => { if (cur[n]) o[n] = Object.assign({}, inc[n], cur[n]); }); return o; }
    case 'prioDone': { const o = Object.assign({}, inc, cur); Object.keys(inc).forEach(n => { o[n] = !!(cur[n] || inc[n]); }); return o; }
    case 'qsets': { const o = Object.assign({}, inc, cur); Object.keys(inc).forEach(s => { if (cur[s]) o[s] = newer(cur[s], inc[s]); }); return o; }
    default: return Object.assign({}, inc, cur);
  }
}
function importBackup(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result); if (j.app !== '최고점국어' || !j.data) throw 0;
      const before = memosAll().length;
      Object.entries(j.data).filter(([k]) => !PRIVATE_KEYS.includes(k) && k !== 'lastBackup').forEach(([k, v]) => store.set(k, mergeKey(k, store.get(k), v)));
      S = Object.assign({}, DEF, store.get('settings', {})); applySet();
      toast(`백업을 합쳐 불러왔습니다. (메모 ${before}장 → ${memosAll().length}장, 이 기기의 기록은 그대로)`, 3600); render();
    } catch (e) { toast('최고점국어 백업 파일이 아닙니다.'); }
  };
  r.readAsText(file);
}

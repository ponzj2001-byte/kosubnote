// 인출 퀴즈(6단계 서브노트에 대한 인출): 범위(전체, 편, 소단원, 별점, 틀린 문제, 오늘의 복습, 내 카드), 유형 고르기, 동전 양면 카드, 진행 n/총, 마지막 문제 저장, 복습 주기
'use strict';
const QT = {
  bk: { n: '개념 빈칸', c: '#4338ca', ask: '빈칸에 들어갈 말을 쓰세요.' },
  bs: { n: '빈칸 쓰기', c: '#0f766e', ask: '빈칸에 들어갈 말을 쓰세요.' },
  tb: { n: '표 다시 채우기', c: '#7e22ce', ask: '표의 빈칸을 채우세요.' },
  ap: { n: '적용 인출', c: '#c2410c', ask: '서브노트 개념을 예에 적용해 답하세요.' },
  d1: { n: '서술형 인출', c: '#be123c', ask: '서술형으로 답하세요.' },
  d2: { n: '서술형 더하기', c: '#a16207', ask: '서술형으로 답하세요.' },
  gx: { n: '기출 좌표 인출', c: '#0369a1', ask: '기출 문항과 이어지는 서브노트 개념을 쓰세요.' },
  my: { n: '내 카드', c: '#4d7c0f', ask: '내가 메모로 만든 카드입니다. 떠올려 보고 확인하세요.' }
};
const ESSAY = ['d1', 'd2', 'gx'];
const stripH = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const QBY = {}; QZ.forEach(q => QBY[q.id] = q);
const BOX_DAYS = [0, 1, 3, 7, 14, 30];
const srsAll = () => store.get('srs', {});
const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return todayKey(x); };
const qCur = () => store.get('qcur', null);
const qOpen = () => { const c = qCur(); return c && c.ids.length && Object.keys(c.res).length < c.ids.length ? c : null; };    // 아직 안 끝낸 세트
const qSaveCur = s => { store.set('qcur', s); if (!s.key.startsWith('node:')) return; const all = store.get('qsets', {}); all[s.key] = s; const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 30); store.set('qsets', Object.fromEntries(keys.map(k => [k, all[k]]))); };
const srcText = q => q.src ? `6단계 서브노트 ${q.src.page}/${SN.total}쪽, ${q.src.part} › ${q.src.nodeTitle} › ${q.src.sec}` : '내 메모 카드';
const stars = q => q.star ? '★'.repeat(q.star) : '';
const getQ = id => QBY[id] || (id.startsWith('my:') ? myCardQ(id.slice(3)) : null);
function myCardQ(cid) {
  const c = store.get('myCards', []).find(x => x.id === cid); if (!c) return null;
  return { id: 'my:' + cid, type: 'my', ask: c.q, modelH: `<p>${esc(c.a || '(빈 카드)')}</p>`, keys: [] };
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function typeOk(q) { return (S.qTypes || Object.keys(QT)).includes(q.type) && (!q.star || (S.qStars || [1, 2, 3]).includes(q.star)); }
function sample(pool, n) {
  const essayRate = { few: .1, some: .25, many: .5 }[S.qEssay] || .25;
  const ess = shuffle(pool.filter(q => ESSAY.includes(q.type))), blk = shuffle(pool.filter(q => !ESSAY.includes(q.type)));
  if (n >= pool.length) return S.qShuffle ? shuffle(pool.slice()) : pool.slice();
  const ne = Math.min(ess.length, Math.round(n * essayRate)), out = [...ess.slice(0, ne), ...blk.slice(0, n - ne)];
  return shuffle(out.length < n ? [...out, ...ess.slice(ne, ne + n - out.length)] : out);
}

// 문제 세트 만들기, 시작
function quizStart(o) {
  const N = S.qSize === 'all' ? 99999 : +(S.qSize || 20);
  let ids = [], title = '', key = '';
  const srs = srsAll(), tk = todayKey();
  if (o.scope === 'node') {
    const nd = NODES[o.id]; title = nd.node.title; key = 'node:' + o.id;
    const pool = QZ.filter(q => q.src.node === o.id && typeOk(q));
    ids = (S.qShuffle ? shuffle(pool.slice()) : pool).map(q => q.id);
  } else if (o.scope === 'part') {
    const p = SN.parts.find(x => x.num === o.id); title = `${p.num} ${p.name}`; key = 'part:' + o.id + ':' + Date.now();
    const set = new Set(p.nodes.map(n => n.id));
    ids = sample(QZ.filter(q => set.has(q.src.node) && typeOk(q)), N).map(q => q.id);
  } else if (o.scope === 'all') {
    title = '전체 섞어서'; key = 'all:' + Date.now();
    ids = sample(QZ.filter(typeOk), N).map(q => q.id);
  } else if (o.scope === 'wrong') {
    title = '틀린 문제'; key = 'wrong:' + Date.now();
    ids = shuffle(Object.keys(srs).filter(id => srs[id].w && QBY[id])).slice(0, N);
  } else if (o.scope === 'review') {
    title = '오늘의 복습'; key = 'review:' + tk;
    ids = shuffle(Object.keys(srs).filter(id => srs[id].d <= tk && QBY[id])).slice(0, N);
  } else if (o.scope === 'my') {
    title = '내 카드'; key = 'my:' + Date.now();
    ids = store.get('myCards', []).map(c => 'my:' + c.id);
  } else if (o.scope === 'hub') {
    const nid = o.id; title = (NODES[nid]?.node.title || '') ; key = 'node:' + nid;
    ids = QZ.filter(q => q.src.node === nid && typeOk(q)).map(q => q.id);
  }
  if (!ids.length) return toast(o.scope === 'review' ? '오늘 복습할 문제가 없습니다. 👍' : o.scope === 'wrong' ? '틀린 문제가 없습니다. 👍' : o.scope === 'my' ? '아직 만든 카드가 없습니다. 메모지의 🃏 카드로 단추로 만듭니다.' : '고른 유형에 맞는 문제가 없습니다.');
  const saved = store.get('qsets', {})[key];
  const s = saved && saved.ids.length === ids.length && o.scope === 'node' ? saved : { key, title, ids, i: 0, ans: {}, res: {}, combo: 0, best: 0, at: Date.now() };
  s.at = Date.now(); qSaveCur(s); snd('start'); go(Object.keys(s.res).length >= s.ids.length ? 'quiz/end' : 'quiz/play');    // 다 푼 세트는 결과부터
}

function srsMark(id, ok) {
  if (id.startsWith('my:')) return;
  const s = srsAll(), r = s[id] || { b: 0, n: 0, ok: 0 };
  r.n++; if (ok) { r.ok++; r.b = Math.min(5, r.b + 1); r.w = 0; } else { r.b = 1; r.w = 1; }
  r.d = addDays(BOX_DAYS[r.b]); s[id] = r; store.set('srs', s);
}

route('quiz', (v, sub) => {
  if (sub === 'play') return quizPlay(v);
  if (sub === 'end') return quizEnd(v);
  setTitle('인출 퀴즈');
  const cur = qOpen(), srs = srsAll(), tk = todayKey();
  const due = Object.keys(srs).filter(id => srs[id].d <= tk && QBY[id]).length, wrong = Object.keys(srs).filter(id => srs[id].w).length;
  const tried = Object.values(srs), okN = tried.reduce((a, r) => a + r.ok, 0), allN = tried.reduce((a, r) => a + r.n, 0);
  const types = S.qTypes || Object.keys(QT);
  const boxes = [1, 2, 3, 4, 5].map(b => tried.filter(r => r.b === b).length);
  const cnt = t => QZ.filter(q => q.type === t).length, sts = S.qStars || [1, 2, 3];
  v.innerHTML = `<div class="notice rise">✦ 이 인출 퀴즈는 앱에 담긴 <b>6단계 좌표 서브노트</b>에 대한 인출 퀴즈입니다. 소단원마다 문항이 있고, 문제마다 「서브노트 본문 보기」로 그 자리에 돌아갈 수 있습니다.</div>
  ${cur ? `<div class="qSetCard rise" id="resume" style="cursor:pointer"><div class="small" style="color:#ccfbf1">▶ 이어 풀기, 마지막으로 푼 퀴즈</div><div class="h1">${esc(cur.title)}, ${cur.i + 1} / ${cur.ids.length}</div><div class="small" style="color:#e0e7ff">맞힌 문항 ${Object.values(cur.res).filter(x => x === 'ok').length}개, 누르면 바로 이어집니다</div></div>` : ''}
  <div class="stat3"><div><b>${QZ.length.toLocaleString()}</b><span>전체 문항</span></div><div><b>${allN ? Math.round(okN / allN * 100) : 0}%</b><span>내 정답률 (${allN}번)</span></div><div><b>${Object.keys(srs).length}</b><span>풀어 본 문항</span></div></div>
  <div class="feat" style="margin-top:10px">
    <div class="card" data-s="review" style="--c:#7e22ce"><b>↻ 오늘의 복습 ${due}</b><span class="small">맞힌 문제는 늦게, 틀린 문제는 빨리 다시</span></div>
    <div class="card" data-s="wrong" style="--c:#dc2626"><b>✗ 틀린 문제 ${wrong}</b><span class="small">다시 맞히면 목록에서 빠집니다</span></div>
    <div class="card" data-s="all" style="--c:#4338ca"><b>🎲 전체 섞어서</b><span class="small">${S.qSize === 'all' ? '전체' : (S.qSize || 20) + '문항'}씩, 서술형 ${({ few: '적게', some: '보통', many: '많이' })[S.qEssay] || '보통'}</span></div>
    <div class="card" data-s="my" style="--c:#4d7c0f"><b>🃏 내 카드 ${store.get('myCards', []).length}</b><span class="small">메모로 만든 카드</span></div>
  </div>
  <div class="h2">편별로 풀기</div>
  <div class="partBtns">${SN.parts.map(p => `<button data-p="${p.num}" style="--c:#${p.nodes[0].color}"><b>${p.num}</b>${esc(p.name)}</button>`).join('')}</div>
  <div class="h2">소단원별로 풀기</div>
  <div class="row"><select class="field" id="nodeSel">${SN.parts.map(p => `<optgroup label="${p.num} ${esc(p.name)}">${p.nodes.map(n => `<option value="${n.id}">${esc(n.label || '')} ${esc(n.title)} (${QZ.filter(q => q.src.node === n.id).length})</option>`).join('')}</optgroup>`).join('')}</select><button class="btn" id="nodeGo">시작</button></div>
  <div class="h2">문제 유형</div>
  <div class="typeChips">${Object.entries(QT).filter(([k]) => k !== 'my').map(([k, t]) => `<button data-t="${k}" class="${types.includes(k) ? 'on' : ''}" style="--c:${t.c}">${t.n} <small>${cnt(k)}</small></button>`).join('')}</div>
  <div class="row" style="margin:8px 0;flex-wrap:wrap"><span class="small">별점</span>${[1, 2, 3].map(n => `<button class="chip${sts.includes(n) ? ' on' : ''}" data-star="${n}">${'★'.repeat(n)} <small>${QZ.filter(q => q.star === n).length}</small></button>`).join('')}<span class="small">★ 기본, ★★ 응용, ★★★ 서술 심화</span></div>
  <div class="row" style="margin:8px 0;flex-wrap:wrap"><span class="small">한 번에</span>${['10', '20', '30', '50', 'all'].map(n => `<button class="chip" data-n="${n}" style="color:${String(S.qSize || 20) === n ? 'var(--brand)' : 'var(--muted)'}">${n === 'all' ? '전체' : n + '문항'}</button>`).join('')}</div>
  <div class="card"><b>복습 상자</b><div class="small">맞힐 때마다 다음 상자로 옮겨 가고(1→3→7→14→30일 뒤 다시), 틀리면 1번 상자로 돌아옵니다.</div>
    <div class="boxes">${boxes.map((n, i) => `<div><i style="height:${Math.min(100, n * 4 + 6)}%"></i><b>${n}</b><span>${i + 1}번</span></div>`).join('')}</div></div>
  <div class="tiny">개념 빈칸은 띄어쓰기와 괄호 한자를 무시하고 자동 채점합니다. 나머지 유형은 모범 답안, 해설, 근거를 보고 맞음과 아쉬움을 직접 고릅니다. 모든 문제와 정답에 6단계 서브노트의 쪽과 소단원이 적혀 있습니다.</div>`;
  v.onclick = e => {
    if (e.target.closest('#resume')) return go('quiz/play');
    const s = e.target.closest('[data-s]'); if (s) return quizStart({ scope: s.dataset.s });
    const p = e.target.closest('[data-p]'); if (p) return quizStart({ scope: 'part', id: p.dataset.p });
    if (e.target.id === 'nodeGo') return quizStart({ scope: 'node', id: $('#nodeSel').value });
    const t = e.target.closest('[data-t]'); if (t) {
      let ts = S.qTypes || Object.keys(QT); ts = ts.includes(t.dataset.t) ? ts.filter(x => x !== t.dataset.t) : [...ts, t.dataset.t];
      if (!ts.filter(x => x !== 'my').length) return toast('유형을 하나 이상 고르세요.');
      S.qTypes = ts; saveSet(); snd('tap'); return render();
    }
    const n = e.target.closest('[data-n]'); if (n) { S.qSize = n.dataset.n; saveSet(); snd('tap'); return render(); }
    const sr = e.target.closest('[data-star]'); if (sr) {
      const k = +sr.dataset.star; let l = S.qStars || [1, 2, 3]; l = l.includes(k) ? l.filter(x => x !== k) : [...l, k].sort();
      if (!l.length) return toast('별점을 하나 이상 고르세요.');
      S.qStars = l; saveSet(); snd('tap'); return render();
    }
  };
  const last = store.get('pos'); if (last && NODES[last.node]) $('#nodeSel').value = last.node;
});

function blankHtml(q, s) {
  const saved = s.ans[q.id] || [];
  return q.q.map(x => {
    if (x.br) return '<br>';
    if ('b' in x) {
      const len = Math.max(...q.ans[x.b].map(a => a.length));
      return `<span class="bsym">${esc(x.sym || '')}</span><input class="blank" data-b="${x.b}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="${x.b < q.ans.length - 1 ? 'next' : 'done'}" style="width:${Math.min(16, Math.max(4, len + 1.5))}em" value="${esc(saved[x.b] || '')}" aria-label="빈칸 ${esc(x.sym || x.b + 1)}">`;
    }
    return esc(x.t);
  }).join('');
}

function quizPlay(v) {
  const s = qCur(); if (!s || !s.ids.length) { store.del('qcur'); return go('quiz'); }
  const n = s.ids.length; if (s.i >= n) s.i = n - 1;
  const q = getQ(s.ids[s.i]); if (!q) { s.ids.splice(s.i, 1); qSaveCur(s); return go('quiz/play'); }
  const t = QT[q.type] || QT.bs, long = q.type !== 'bk';
  setTitle('인출, ' + s.title);
  const done = s.res[q.id];
  v.innerHTML = `<div class="qzTop"><div class="qzCount">${s.i + 1}<small> / ${n}</small></div><div class="qzBar"><i style="width:${(s.i + (done ? 1 : 0)) / n * 100}%"></i></div><div class="combo" id="combo">${s.combo > 1 ? '🔥×' + s.combo : ''}</div></div>
  <div class="coin${done ? ' flip' : ''}" id="coin" style="--qc:${t.c}"><div class="coinIn">
    <div class="face front"><span class="qType">${t.n}${q.star ? ' ' + stars(q) : ''}</span><span class="small" style="float:right;max-width:55%;text-align:right">${q.src ? esc(q.src.nodeTitle) + ', ' + esc(q.src.sec) : ''}</span>
      <div class="qAsk">${esc(q.ask || t.ask)}</div>
      ${q.q ? `<div class="qText">${blankHtml(q, s)}</div>`
        : `${q.qh ? `<div class="qText qh">${q.qh}</div>` : ''}<textarea class="bigAns" id="big" placeholder="${q.type === 'my' ? '떠올린 내용을 적어 보세요 (안 적어도 됩니다)' : q.type === 'tb' ? '빈칸에 들어갈 말을 차례로 적어 보세요' : '답을 적어 보세요 (안 적고 떠올리기만 해도 됩니다)'}">${esc((s.ans[q.id] || [])[0] || '')}</textarea>`}
      ${S.qHints && q.type !== 'my' ? `<div class="hints"><button class="btn ghost sm" data-h="cho">ㄱ 초성 힌트</button><button class="btn ghost sm" data-h="len">글자 수</button>${long && q.keys?.length ? '<button class="btn ghost sm" data-h="key">핵심어 1개</button>' : ''}</div><div class="hintTxt" id="hint"></div>` : ''}
      <div style="margin-top:14px"><button class="btn grow" style="width:100%;background:${t.c}" id="check">🪙 정답 확인 (뒤집기)</button></div>
      <div class="srcLine">출처, <b>${esc(srcText(q))}</b></div>
    </div>
    <div class="face back" id="back"></div>
  </div></div>
  <div class="qzNav"><button class="btn ghost" id="first">⏮ 처음</button><button class="btn ghost" id="prev" ${s.i ? '' : 'disabled'}>◀ 이전</button><button class="btn" id="next">${s.i === n - 1 ? '결과 보기 ✓' : '다음 ▶'}</button></div>
  <div class="tiny" style="text-align:center;margin-top:8px">카드를 좌우로 밀어도 넘어갑니다, 마지막으로 본 문제는 자동 저장됩니다</div>`;
  if (done) showBack(q, s, false);
  const coin = $('#coin');
  v.addEventListener('input', () => {
    const st = qCur();
    st.ans[q.id] = q.q ? $$('.blank', v).map(x => x.value) : [$('#big').value];
    qSaveCur(st);
  });
  onEnter(v, t => t.classList.contains('blank'), t => { const nx = v.querySelector(`.blank[data-b="${+t.dataset.b + 1}"]`); nx ? nx.focus() : $('#check')?.click(); });
  v.onclick = e => {
    const id = e.target.closest('[id]')?.id, h = e.target.closest('[data-h]')?.dataset.h;
    if (h) return hint(q, h);
    if (id === 'check') return grade(q, e);
    if (id === 'first') move(0);
    if (id === 'prev') move(qCur().i - 1);
    if (id === 'next') { const st = qCur(); st.i === n - 1 ? go('quiz/end') : move(st.i + 1); }
    if (id === 'turn') { coin.classList.toggle('flip'); snd('flip'); }
    if (id === 'cardDel' && confirm('이 카드를 지울까요?')) { store.set('myCards', store.get('myCards', []).filter(c => 'my:' + c.id !== q.id)); toast('카드를 지웠습니다.'); return go('quiz/play'); }
    const j = e.target.closest('[data-j]'); if (j) judge(q, j.dataset.j, e);
    const ex = e.target.closest('.exam-ref'); if (ex) { const k = examKey(ex.textContent); return k ? examSheet([k]) : toast('기출문항표에서 이 표기를 찾지 못했습니다.'); }
    const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
  };
  // 카드를 좌우로 밀어 넘기기 (위아래로 훑을 때, 글자를 고를 때는 넘기지 않음)
  let sx = 0, sy = 0;
  coin.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  coin.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.5 && !pinched() && !e.target.closest('input,textarea') && getSelection().isCollapsed) { const st = qCur(); dx < 0 ? (st.i < n - 1 && move(st.i + 1)) : (st.i > 0 && move(st.i - 1)); } });
  function move(i) {
    const st = qCur(); const from = st.i; st.i = Math.max(0, Math.min(n - 1, i)); qSaveCur(st); snd('page');
    const vw = $('#view');
    vw.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${i > from ? -30 : 30}px)` }], 140).onfinish = () => { if (vw.isConnected) go('quiz/play'); };
  }
}

function hint(q, h) {
  const el = $('#hint'); snd('tap');
  const answers = q.ans ? q.ans.map(a => a[a.length - 1]) : [q.keys?.length ? q.keys.join(', ') : stripH(q.modelH).slice(0, 40)];
  if (h === 'cho') el.textContent = answers.map(a => choseong(a.replace(/\([^)]*\)/g, ''))).join('  /  ');
  if (h === 'len') el.textContent = answers.map(a => a.replace(/\s|\([^)]*\)/g, '').length + '글자').join('  /  ');
  if (h === 'key') el.textContent = '핵심어: ' + q.keys[0];
}

function grade(q, ev) {
  const st = qCur(), coin = $('#coin');
  try { document.activeElement && document.activeElement.blur(); } catch (e) { }    // 폰 자판을 내려 결과가 가리지 않게
  // 이미 채점한 문제는 다시 채점하지 않고 뒷면만 보여 준다 (복습 기록이 두 번 올라가지 않게)
  if (st.res[q.id]) return showBack(q, st, true);
  let res;
  if (q.type === 'bk' && q.q) {
    const vals = $$('.blank').map(x => x.value);
    const each = q.ans.map((acc, i) => acc.some(a => norm(a) === norm(vals[i] || '')));
    $$('.blank').forEach((x, i) => x.classList.add(each[i] ? 'ok' : 'no'));
    res = each.every(Boolean) ? 'ok' : 'no';
    st.ans[q.id] = vals; st.res[q.id] = res;
  } else {
    const val = $('#big').value; st.ans[q.id] = [val];
    res = st.res[q.id] = 'self';
  }
  qSaveCur(st);
  if (res === 'no') { coin.classList.add('shake'); snd('bad'); buzz([40, 40, 80]); st.combo = 0; qSaveCur(st); srsMark(q.id, false); }
  if (res === 'ok') { cheer(st, ev); srsMark(q.id, true); }
  setTimeout(() => { coin.classList.remove('shake'); if (coin.isConnected) showBack(q, qCur(), true); }, res === 'no' ? 420 : 120);
}
function cheer(st, ev) {
  st.combo = (st.combo || 0) + 1; st.best = Math.max(st.best || 0, st.combo); qSaveCur(st);
  const best = store.get('qbest', 0); if (st.combo > best) store.set('qbest', st.combo);
  snd('ok'); buzz(25); if (st.combo > 1) setTimeout(() => snd('combo', st.combo), 220);
  const r = $('#coin').getBoundingClientRect(); burst(ev?.clientX || r.left + r.width / 2, ev?.clientY || r.top + 60, 30);
  const c = $('#combo'); if (c) { c.textContent = st.combo > 1 ? '🔥×' + st.combo : ''; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
}
function judge(q, j, ev) {
  const st = qCur(); st.res[q.id] = j === 'ok' ? 'ok' : 'no';
  if (j === 'ok') cheer(st, ev); else { st.combo = 0; snd('bad'); }
  srsMark(q.id, j === 'ok');
  qSaveCur(st); showBack(q, qCur(), false);
}

function showBack(q, st, animate) {
  const back = $('#back'), coin = $('#coin'), res = st.res[q.id];
  if (!back || !coin) return;          // 그사이 다른 화면으로 옮긴 경우
  const mine = (st.ans[q.id] || []).filter(Boolean);
  let body;
  const extra = `${q.exp ? `<div class="ansBox qh"><span class="lab">해설</span>${q.exp}</div>` : ''}${q.rub ? `<div class="ansBox qh"><span class="lab">채점 기준</span>${q.rub}</div>` : ''}${q.basis ? `<div class="ansBox qh"><span class="lab">근거</span>${q.basis}</div>` : ''}`;
  if (q.type === 'bk' && q.q) {
    const filled = q.q.map(x => x.br ? '<br>' : 'b' in x ? `<span class="bsym">${esc(x.sym || '')}</span><b class="right" style="border-bottom:2px solid var(--ok)">${esc(q.ans[x.b][q.ans[x.b].length - 1])}</b>` : esc(x.t)).join('');
    body = `<div class="ansBox" style="line-height:1.9"><span class="lab">완성 문장</span>${filled}</div><div class="ansBox"><span class="lab">정답</span>${q.ans.map((a, i) => `<div>${q.ans.length > 1 ? `<b>${esc(q.q.find(x => x.b === i)?.sym || '(' + (i + 1) + ')')}</b> ` : ''}<span class="right">${esc(a[a.length - 1])}</span>${a.length > 1 ? ` <span class="small">,  ${esc(a[0])}도 정답</span>` : ''}</div>`).join('')}</div>
      <div class="ansBox"><span class="lab">내 답</span>${mine.length ? mine.map(esc).join(' / ') : '<span class="small">(비워 둠)</span>'}</div>${extra}`;
  } else {
    const txt = mine.join(' '), keys = q.keys || [];
    const hit = keys.filter(k => norm(txt).includes(norm(k)));
    body = `<div class="ansBox"><span class="lab">${q.type === 'my' ? '내가 적어 둔 답' : '모범 답안'}</span><div class="qh">${q.modelH || ''}</div></div>
      <div class="ansBox"><span class="lab">내 답</span>${txt ? esc(txt) : '<span class="small">(비워 둠)</span>'}
        ${keys.length ? `<div class="lab" style="margin-top:8px">핵심어 포함 <b style="color:var(--ok);font-size:1rem">${hit.length}</b> / ${keys.length}</div>
        <div class="keys">${keys.map((k, i) => `<span class="${hit.includes(k) ? 'hit' : ''}" style="animation-delay:${i * 90}ms">${hit.includes(k) ? '✓ ' : ''}${esc(k)}</span>`).join('')}</div>` : ''}</div>${extra}
      ${res === 'self' ? `<div class="small" style="font-weight:800">모범 답안과 비교해 직접 판정하세요.</div><div class="judge"><button class="btn" data-j="ok" style="background:var(--ok)">⭕ 맞음</button><button class="btn" data-j="no" style="background:#f59e0b">🔺 아쉬움</button></div>` : ''}`;
  }
  const v = res === 'ok' ? ['🎉', '정답!', '#16a34a'] : res === 'no' ? ['💪', '아쉬워요', '#dc2626'] : ['✍️', '판정해 주세요', '#a16207'];
  back.style.setProperty('--rc', v[2]);
  back.innerHTML = `<div class="verdict" style="color:${v[2]}"><span class="em">${v[0]}</span>${v[1]}<button class="btn ghost sm" id="turn" style="margin-left:auto">🪙 문제 면</button></div>${body}
    <div class="srcLine">출처, <b>${esc(srcText(q))}</b></div>
    ${q.src ? `<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-go="read/${q.src.node}/b/${q.src.block}">❖ 서브노트 본문 보기</button></div>` : ''}
    ${q.type === 'my' ? '<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="cardDel">🗑 이 카드 지우기</button></div>' : ''}`;
  if (animate) { snd('flip'); coin.classList.add('flip'); }
  const bar = $('.qzBar i'); if (bar) bar.style.width = ((st.i + 1) / st.ids.length * 100) + '%';
}

function quizEnd(v) {
  setTitle('퀴즈 결과');
  const s = qCur(); if (!s || !s.ids.length) return go('quiz');
  const ok = s.ids.filter(id => s.res[id] === 'ok').length, p = Math.round(ok / s.ids.length * 100);
  v.innerHTML = `<div class="card rise" style="text-align:center"><div class="small">${esc(s.title)}</div><div class="h1">${p >= 80 ? '훌륭해요! 🏆' : p >= 50 ? '좋아요, 한 번 더! 💪' : '복습하면 금방 늘어요 📚'}</div>
    <div class="ring" id="ring" style="--p:0"><div><div><b>${ok}</b><span class="small"> / ${s.ids.length}</span><div class="small">정답률 ${p}%</div></div></div></div>
    <div class="small">이번 최고 콤보 🔥×${s.best || 0}, 역대 최고 🔥×${store.get('qbest', 0)}</div></div>
  <div class="h2">다시 볼 문항</div>
  ${s.ids.map((id, i) => { const q = getQ(id); return !q || s.res[id] === 'ok' ? '' : `<div class="mItem" data-i="${i}" style="--c:${(QT[q.type] || QT.bs).c}"><span class="ico">${i + 1}</span><div class="tx"><b>${(QT[q.type] || QT.bs).n}</b><span>${esc(srcText(q))}</span></div></div>`; }).join('') || '<div class="empty">모두 맞혔습니다!</div>'}
  <div class="row" style="margin:14px 0"><button class="btn grow" id="again">⟲ 이 세트 처음부터</button><button class="btn ghost" data-go="quiz">인출 홈</button></div>`;
  const ring = $('#ring'); let k = 0;     // 다른 화면으로 넘어가면 바로 멈춘다
  const tm = setInterval(() => { if (!ring.isConnected) return clearInterval(tm); k += 2; ring.style.setProperty('--p', Math.min(k, p)); if (k >= p) clearInterval(tm); }, 16);
  if (p >= 80) setTimeout(() => { snd('done'); burst(innerWidth / 2, innerHeight / 3, 60); }, 300);
  v.onclick = e => {
    const it = e.target.closest('[data-i]'); if (it) { const st = qCur(); st.i = +it.dataset.i; qSaveCur(st); go('quiz/play'); }
    if (e.target.id === 'again') { const st = qCur(); Object.assign(st, { i: 0, ans: {}, res: {}, combo: 0, best: 0 }); qSaveCur(st); go('quiz/play'); }
    const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
  };
}

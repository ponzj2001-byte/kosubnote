// 내 공부: 월 계획, 공부시간 타이머, 모아 보기, 기록/백업 (모두 이 기기에만 저장)
'use strict';
const TAGC = ['#4338ca', '#0f766e', '#c2410c', '#be123c', '#7e22ce', '#0369a1', '#4d7c0f', '#a16207'];
const plan = () => store.get('plan', {});
const tlog = () => store.get('tlog', []);
// 화면을 그릴 때 같은 기록을 수백 번 풀지 않게, 저장 내용이 바뀔 때만 다시 푼다 (읽기 전용. 고칠 때는 plan(), tlog()를 쓴다)
const _rc = {};
function cacheRead(k, d, f = x => x) {
  let raw = null; try { raw = localStorage.getItem(KEY + k); } catch (e) { }
  if (_rc[k] && _rc[k].raw === raw) return _rc[k].v;
  let v = d; try { if (raw != null) v = JSON.parse(raw); } catch (e) { }
  _rc[k] = { raw, v: f(v) }; return _rc[k].v;
}
const minsOn = d => cacheRead('tlog', [], L => L.reduce((o, x) => { o[x.d] = (o[x.d] || 0) + x.min; return o; }, {}))[d] || 0;
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`;
function streak() {
  let n = 0, d = new Date();
  if (!minsOn(todayKey(d))) d.setDate(d.getDate() - 1);
  while (minsOn(todayKey(d)) > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const dayOf = dk => { const [y, m, d] = dk.split('-').map(Number); return new Date(y, m - 1, d); };   // 'YYYY-MM-DD' → 이 기기 시간대의 그날
function dayTodos(dk) {
  const p = cacheRead('plan', {})[dk] || {}, wd = dayOf(dk).getDay();
  const reps = cacheRead('reps', []).filter(r => dk >= r.from && (r.kind === 'daily' || (r.kind === 'weekly' && r.wd === wd)))
    .map(r => ({ id: r.id, t: r.t, c: r.c, rep: r.kind, done: !!(p.repDone || {})[r.id], link: r.link }));
  return [...(p.todos || []), ...reps];
}

route('my', (v, sub, a) => {
  const tabs = [['plan', '📅 월 계획'], ['timer', '⏱ 타이머'], ['marks', '🔖 모아 보기'], ['rec', '📈 기록, 백업']];
  sub = sub || store.get('myTab', 'plan'); store.set('myTab', sub);
  setTitle('내 공부');
  v.innerHTML = `<div class="seg">${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === sub ? 'on' : ''}">${n}</button>`).join('')}</div><div id="myBody"></div>`;
  v.querySelector('.seg').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { snd('tap'); go('my/' + b.dataset.t); } };
  const body = $('#myBody');
  ({ plan: myPlan, timer: myTimer, marks: myMarks, rec: myRec })[sub](body, a);
});

// ---------- 월 계획 ----------
let planYm = null;       // 앱을 켜 둔 동안 보던 달. 새로 열면 이번 달부터
function myPlan(el, ym) {
  const now = new Date(); ym = ym || planYm || `${now.getFullYear()}-${pad(now.getMonth() + 1)}`; planYm = ym;
  const [Y, M] = ym.split('-').map(Number), first = new Date(Y, M - 1, 1), start = new Date(first); start.setDate(1 - first.getDay());
  const mg = store.get('monthGoal', {})[ym] || {}, P = plan(), tk = todayKey();
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const inMonth = days.filter(d => d.getMonth() === M - 1).map(d => todayKey(d));
  const allT = inMonth.flatMap(dayTodos), doneT = allT.filter(x => x.done).length, monthMin = inMonth.reduce((a, d) => a + minsOn(d), 0);
  el.innerHTML = `<div class="row" style="margin:6px 0"><button class="btn ghost sm" data-m="-1">‹</button><div class="grow" style="text-align:center;font-weight:900;font-size:1.25rem">${Y}년 ${M}월</div><button class="btn ghost sm" data-m="1">›</button><button class="btn ghost sm" data-m="0">오늘</button></div>
  <div class="stat3"><div><b>${allT.length ? Math.round(doneT / allT.length * 100) : 0}%</b><span>할 일 달성률</span></div><div><b>${fmtMin(monthMin)}</b><span>이달 공부 시간</span></div><div><b>${streak()}일</b><span>연속 공부</span></div></div>
  <div class="card" style="border-top:5px solid var(--brand2)"><b style="color:var(--brand2)">🎯 ${M}월 목표</b><textarea class="field" id="mGoal" placeholder="예) 1편 국어학 소단원 1회독, 음운 변동 서술형 인출 3번 쓰기" style="min-height:60px;margin-top:6px">${esc(mg.goal || '')}</textarea></div>
  <div class="cal">${WD.map(w => `<div class="wd">${w}</div>`).join('')}${days.map(d => {
    const k = todayKey(d), td = dayTodos(k), m = minsOn(k), dn = td.filter(x => x.done).length;
    return `<div class="day${d.getMonth() !== M - 1 ? ' out' : ''}${k === tk ? ' today' : ''}${d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : ''}" data-d="${k}">
      <span class="dn">${d.getDate()}</span><span class="dots">${td.slice(0, 6).map(x => `<i style="--c:${x.c}"></i>`).join('')}</span>${(P[k] || {}).memo ? '<span style="font-size:.6rem">📝</span>' : ''}
      ${m ? `<span class="tm">${fmtMin(m)}</span>` : ''}${td.length ? `<span class="rate"><i style="width:${dn / td.length * 100}%"></i></span>` : ''}</div>`;
  }).join('')}</div>
  <div class="card" style="border-top:5px solid var(--teal)"><b style="color:var(--teal)">🪞 ${M}월 회고</b><textarea class="field" id="mRev" placeholder="이달 잘한 점, 부족한 점, 다음 달에 바꿀 점" style="min-height:60px;margin-top:6px">${esc(mg.review || '')}</textarea></div>
  <div class="tiny">날짜를 누르면 할 일, 목표 시간, 메모를 적을 수 있습니다. 날짜 자동 배분은 하지 않습니다.</div>`;
  el.onclick = e => {
    const m = e.target.closest('[data-m]'); if (m) { const n = +m.dataset.m; const d = n ? new Date(Y, M - 1 + n, 1) : new Date(); snd('page'); return myPlan(el, `${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }
    const d = e.target.closest('.day'); if (d) { snd('tap'); daySheet(d.dataset.d, () => myPlan(el, ym)); }
  };
  el.oninput = e => {
    if (e.target.id !== 'mGoal' && e.target.id !== 'mRev') return;
    const all = store.get('monthGoal', {}); all[ym] = { goal: $('#mGoal').value, review: $('#mRev').value }; store.set('monthGoal', all);
  };
}

function daySheet(dk, refresh) {
  const d = dayOf(dk);
  const draw = (refocus) => {
    const td = dayTodos(dk), pp = plan()[dk] || {};
    sheet(`<div class="h1" style="font-size:1.2rem">${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})</div>
      <div class="small">공부 기록 ${fmtMin(minsOn(dk))}${pp.goalMin ? `, 목표 ${fmtMin(+pp.goalMin)}` : ''}</div>
      <div class="h2">할 일</div>
      <div id="tdList">${td.map(x => `<div class="todo${x.done ? ' done' : ''}" data-id="${x.id}" data-rep="${x.rep || ''}"><input type="checkbox" ${x.done ? 'checked' : ''}><span class="tag" style="--c:${x.c}"></span>
        <span class="tt">${esc(x.t)}${x.rep ? ` <span class="pill">${x.rep === 'daily' ? '매일' : '매주'}</span>` : ''}${x.link ? ` <button class="pill" data-link="${x.link}">❖ 본문</button>` : ''}</span><button data-del="1">✕</button></div>`).join('') || '<div class="empty" style="padding:10px">아직 할 일이 없습니다.</div>'}</div>
      <div class="row" style="margin-top:8px"><input class="field" id="tdIn" placeholder="할 일 입력 후 ＋" ><button class="btn sm" id="tdAdd">＋</button></div>
      <div class="row" style="margin-top:6px;flex-wrap:wrap"><span class="colors" id="tdC">${TAGC.map((c, i) => `<i style="--c:${c}" data-c="${c}" class="${i ? '' : 'on'}"></i>`).join('')}</span>
        <select class="field" id="tdRep" style="width:auto;padding:6px"><option value="">반복 없음</option><option value="daily">매일</option><option value="weekly">매주 ${WD[d.getDay()]}요일</option></select>
        <select class="field" id="tdLink" style="width:auto;padding:6px"><option value="">본문 연결 없음</option>${Object.values(NODES).map(x => `<option value="${x.node.id}">❖ ${esc(x.node.title)}</option>`).join('')}</select></div>
      <div class="h2">목표 시간, 메모</div>
      <div class="row"><input class="field" type="number" id="gMin" min="0" step="30" value="${pp.goalMin || ''}" placeholder="목표 (분)" style="width:120px"><span class="small">분</span></div>
      <textarea class="field" id="dMemo" placeholder="이날의 공부 메모" style="margin-top:8px">${esc(pp.memo || '')}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="carry">↪ 안 끝낸 일 내일로</button><button class="btn sm" id="close">닫기</button></div>`, b => {
      let col = TAGC[0];
      const save = fn => { const all = plan(); all[dk] = all[dk] || {}; fn(all[dk]); store.set('plan', all); };
      b.onclick = e => {
        const c = e.target.closest('[data-c]'); if (c) { col = c.dataset.c; $$('#tdC i', b).forEach(i => i.classList.toggle('on', i === c)); return; }
        const row = e.target.closest('.todo');
        const lk = e.target.closest('[data-link]'); if (lk) { closeSheet(); return go('read/' + lk.dataset.link); }
        if (row && e.target.type === 'checkbox') {
          const id = row.dataset.id, on = e.target.checked;
          save(x => { if (row.dataset.rep) { x.repDone = x.repDone || {}; x.repDone[id] = on; } else (x.todos || []).forEach(t => t.id === id && (t.done = on)); });
          row.classList.toggle('done', on); if (on) { snd('ok'); burst(e.clientX, e.clientY, 12); } return;
        }
        if (row && e.target.closest('[data-del]')) {
          if (row.dataset.rep) store.set('reps', store.get('reps', []).filter(r => r.id !== row.dataset.id));
          else save(x => x.todos = (x.todos || []).filter(t => t.id !== row.dataset.id));
          snd('tap'); return draw();
        }
        if (e.target.id === 'tdAdd') return addTodo(false);
        if (e.target.id === 'carry') {
          const nx = new Date(d); nx.setDate(nx.getDate() + 1); const nk = todayKey(nx); const all = plan();
          const left = (all[dk]?.todos || []).filter(t => !t.done); if (!left.length) return toast('넘길 할 일이 없습니다.');
          all[dk].todos = all[dk].todos.filter(t => t.done); all[nk] = all[nk] || {}; all[nk].todos = [...(all[nk].todos || []), ...left.map(t => Object.assign({}, t, { id: t.id + 'c' }))];
          store.set('plan', all); toast(`${left.length}개를 내일로 넘겼습니다.`); snd('page'); return draw();
        }
        if (e.target.id === 'close') { closeSheet(); refresh(); }
      };
      // 할 일 넣기 (＋ 또는 Enter). Enter로 넣으면 입력 칸에 그대로 머물러 이어서 쓸 수 있다
      function addTodo(keep) {
        const t = $('#tdIn', b).value.trim(); if (!t) return;
        const rep = $('#tdRep', b).value, link = $('#tdLink', b).value, id = 't' + Date.now().toString(36);
        if (rep) { const r = store.get('reps', []); r.push({ id, t, c: col, kind: rep, wd: d.getDay(), from: dk, link }); store.set('reps', r); }
        else save(x => (x.todos = x.todos || []).push({ id, t, c: col, done: false, link }));
        snd('pop'); draw(keep);
      }
      onEnter($('#tdIn', b), () => true, () => addTodo(true));     // 입력 칸은 그릴 때마다 새로 만들어지므로 그때마다 연결
      b.oninput = e => { if (e.target.id === 'dMemo') save(x => x.memo = e.target.value); if (e.target.id === 'gMin') save(x => x.goalMin = e.target.value); };
      if (refocus) $('#tdIn', b)?.focus();
    });
    $('#sheet').onclick = e => { if (e.target.id === 'sheet') { closeSheet(); refresh(); } };
  };
  draw();
}

// ---------- 공부시간 타이머 ----------
const TM = () => store.get('timer', { mode: 'sw', run: false, at: 0, acc: 0, target: 25 * 60000, tag: '', phase: 'f', cyc: 0 });
const tmSave = t => store.set('timer', t);
const MODES = { sw: ['스톱워치', '#6366f1'], cd: ['카운트다운', '#0ea5e9'], pomo: ['뽀모도로', '#ef4444'], essay: ['서술형 연습', '#f59e0b'] };
// 한국 음력 (한국천문연구원 기준 음력표 1990~2050, 이전 수업 타이머 앱과 같은 표). 표 밖은 브라우저 계산
const KLUN={start:'1990-01-27',data:"1R34UE6WX9Z[\\1R34U67X9Z[\\1RS45V78Y:[\\1RSCT5V78Y:[<QRS4U6W89Z;\\1RS4UV7XHY:;\\1R3TU6W8YZ;\\12S4U6WX9Z[<Q23T5EVW8YZ[<Q23T56W8YZ[<QR34U67X9Z[<QRS4DU67X9Z;\\QR3T5V78Y:[<QR3TU6W89Z;\\1RBST5V7X9Z;\\1R3T5VW8YZ;<Q2S4U6WGXY:[\\12S45V7XYZ;\\Q23T56W8YZ;\\QR34UE6W8Y:[\\Q2S4U67X9Z;\\Q2ST5V78Y:[<Q2ScT5V78Y:[<Q2ST5V7X9Z;\\1R3T5V7XYIZ;\\1R34U6WXY:[<Q2S45V7XY:[\\1R3T5EV7X9Z[\\1R3T56W8Y:[\\Q2S4U67X9Z;\\Q2STDU67X9Z;\\1RS4U6W8Y:[<Q2S4UV7X9Z;\\1RBS4U6WX9Z;\\1R34U6WX9Z[<Q2S45VFW8YZ[<Q2S45V7X9Z[\\1R3T56W89Z[\\1RS4UE6W89Z[<QR3TU67X9:[\\1R3TU6W8Y:[<Q2SCT5VW8Y:[<Q23T5VW8YZ;\\1R34U6W8YZ[K\\1R34U6W8YZ[<Q2S45V78YZ;\\QR3T56f78YZ;\\QR3T56W89Z;\\QR3T5V7X9:[<QR3TUEV7X9Z;<Q2ST5VW8Y:[<Q23T5VW8YZ;\\1RB3T5V7XY:[\\1R34U67XY:[\\Q2S45V7GX9Z[\\Q2S45V78Y:[\\Q2ST56W89Z;\\Q2ST5e6W89Z;\\1RS4UV7X9Z;<Q2S4UV7XY:[<Q23c4U6WX9Z"};
const KL = (function () {
  const [y0, m0, d0] = KLUN.start.split('-').map(Number), base = Date.UTC(y0, m0 - 1, d0) / 864e5, starts = [], info = []; let t = base;
  for (const ch of KLUN.data) { const c = ch.charCodeAt(0) - 48, len = c & 32 ? 30 : 29; starts.push(t); info.push({ m: c & 15, leap: !!(c & 16), len }); t += len; }
  return function (y, m, d) {
    const x = Date.UTC(y, m - 1, d) / 864e5; if (x < base || x >= t) return null;
    let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= x) lo = mid; else hi = mid - 1; }
    const i = info[lo]; return { m: i.m, leap: i.leap, d: x - starts[lo] + 1 };
  };
})();
function lunarText(d) {
  const k = KL(d.getFullYear(), d.getMonth() + 1, d.getDate());
  if (k) return `음력 ${k.leap ? '윤' : ''}${k.m}월 ${k.d}일`;
  try { const p = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(d); return `음력 ${parseInt(p.find(x => x.type === 'month').value)}월 ${parseInt(p.find(x => x.type === 'day').value)}일`; } catch (e) { return ''; }
}
let tmTick = null;
function elapsed(t) { return t.acc + (t.run ? Date.now() - t.at : 0); }
function tmTarget(t) { return t.mode === 'pomo' ? (t.phase === 'f' ? S.pomoF : S.pomoB) * 60000 : t.mode === 'essay' ? S.essayMin * 60000 : t.target; }
// 타이머 끝내기: 기록은 정한 시간까지만 (화면을 벗어난 사이 시간이 지나도 넘친 시간은 넣지 않음)
function tmFinish(t2, auto) {
  const used = t2.mode === 'sw' ? elapsed(t2) : Math.min(elapsed(t2), tmTarget(t2)), min = Math.round(used / 60000);
  if (min >= 1 && !(t2.mode === 'pomo' && t2.phase === 'b')) {
    const L = tlog(), st = new Date((t2.run ? t2.at : Date.now()) - t2.acc);
    L.push({ id: 'l' + Date.now(), d: todayKey(new Date(st.getTime() + used)), s: `${pad(st.getHours())}:${pad(st.getMinutes())}`, min, tag: t2.tag, mode: t2.mode }); store.set('tlog', L);
  }
  if (auto) { snd('chime'); buzz([300, 120, 300]); toast(t2.mode === 'pomo' ? (t2.phase === 'f' ? '🍅 집중 끝! 휴식하세요.' : '☕ 휴식 끝! 다시 집중.') : '⏰ 시간이 되었습니다!', 3500); }
  else snd('stop');
  const nt = Object.assign(t2, { run: false, at: 0, acc: 0, warned: false });
  if (t2.mode === 'pomo' && auto) { if (t2.phase === 'f') nt.cyc = (t2.cyc || 0) + 1; nt.phase = t2.phase === 'f' ? 'b' : 'f'; nt.run = true; nt.at = Date.now(); }
  tmSave(nt);
}
// 다른 화면을 보고 있어도 카운트다운, 뽀모도로, 서술형 시간이 끝나면 알리고 기록한다
setInterval(() => {
  if (document.getElementById('tmBig')) return;          // 타이머 화면은 화면 쪽에서 처리
  const t = TM(); if (!t.run || t.mode === 'sw') return;
  const left = tmTarget(t) - elapsed(t);
  if (t.mode === 'essay' && left <= 300000 && left > 0 && !t.warned) { t.warned = true; tmSave(t); snd('chime'); buzz([200, 100, 200]); toast('⏰ 서술형 남은 시간 5분!'); }
  if (left <= 0) tmFinish(t, true);
}, 1000);

function myTimer(el) {
  const t = TM();
  const tags = ['', ...SN_TOC.map(p => p.name), '기출 풀이', '서술 연습'];
  el.innerHTML = `<div class="clockCard rise"><div class="cDate"><span class="d" id="cD"></span><span class="w" id="cW"></span></div><div class="cDate"><span class="lun" id="cL"></span><span class="lun" id="cAp"></span></div>
    <div class="digits"><div class="dg h"><span class="v" id="hh">--</span><span class="u">시</span></div><span class="colon">:</span><div class="dg m"><span class="v" id="mm">--</span><span class="u">분</span></div><span class="colon">:</span><div class="dg s"><span class="v" id="ss">--</span><span class="u">초</span></div></div></div>
  <div class="seg" id="modes">${Object.entries(MODES).map(([k, [n]]) => `<button data-md="${k}" class="${t.mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="tmRing" id="ring" style="--tc:${MODES[t.mode][1]}"><div><div class="md" id="tmMd"></div><div class="big" id="tmBig">00:00</div><div class="md" id="tmSub"></div></div></div>
  <div id="setRow" class="row" style="justify-content:center;flex-wrap:wrap;gap:6px"></div>
  <div class="tmBtns"><button class="btn" id="tmGo"></button><button class="btn ghost" id="tmEnd">■ 끝내고 기록</button><button class="btn ghost" id="tmReset">⟲</button></div>
  <div class="row" style="justify-content:center;flex-wrap:wrap;gap:5px;margin:4px 0 10px">${tags.map(g => `<button class="chip" data-tag="${esc(g)}" style="color:${g === t.tag ? 'var(--brand)' : 'var(--muted)'};${g === t.tag ? 'background:var(--pcBg)' : ''}">${g ? esc(g) : '과목 없음'}</button>`).join('')}</div>
  <div class="stat3"><div><b id="todayM">${fmtMin(minsOn(todayKey()))}</b><span>오늘 공부</span></div><div><b>${streak()}일</b><span>연속 공부</span></div><div><b>${fmtMin(weekMins().reduce((a, b) => a + b, 0))}</b><span>이번 주</span></div></div>
  <div class="card"><b>이번 주 공부 시간</b><div class="bars">${weekMins().map((m, i, arr) => `<div><span>${m ? Math.round(m / 6) / 10 + 'h' : ''}</span><i style="height:${m / Math.max(60, ...arr) * 100}%;animation-delay:${i * 60}ms"></i><span>${WD[(new Date().getDay() - 6 + i + 7) % 7]}</span></div>`).join('')}</div></div>
  <div class="h2">오늘 기록</div><div id="logs"></div>
  <div class="tiny">시각을 기준으로 계산해서 화면을 잠깐 벗어나도 시간이 정확합니다. 화면 켜짐 유지는 설정에서 바꿀 수 있습니다.</div>`;
  const setRow = $('#setRow');
  function drawSet() {
    const t2 = TM();
    if (t2.mode === 'cd') setRow.innerHTML = [10, 25, 50, 90].map(m => `<button class="chip" data-min="${m}" style="color:${t2.target === m * 60000 ? 'var(--brand)' : 'var(--muted)'}">${m}분</button>`).join('') + `<button class="chip" data-add="-5">−5</button><button class="chip" data-add="5">＋5</button>`;
    else if (t2.mode === 'pomo') setRow.innerHTML = `<span class="small">집중 ${S.pomoF}분, 휴식 ${S.pomoB}분, ${t2.cyc}회 완료 (설정에서 변경)</span>`;
    else if (t2.mode === 'essay') setRow.innerHTML = `<span class="small">서술형 ${S.essayMin}분, 남은 5분에 알림 (설정에서 변경)</span>`;
    else setRow.innerHTML = '';
  }
  function drawLogs() {
    const L = tlog().filter(x => x.d === todayKey()).reverse();
    $('#logs').innerHTML = L.map(x => `<div class="logRow"><span class="small">${x.s}</span><span class="grow"><b>${fmtMin(x.min)}</b> ${MODES[x.mode]?.[0] || ''}</span>${x.tag ? `<span class="tag" style="--c:var(--brand)">${esc(x.tag)}</span>` : ''}<button data-rm="${x.id}">✕</button></div>`).join('') || '<div class="empty" style="padding:10px">아직 기록이 없습니다.</div>';
  }
  let last = {};
  function frame() {
    if (!document.body.contains(el)) { clearInterval(tmTick); tmTick = null; return; }
    const now = new Date(), t2 = TM();
    const vals = { hh: pad(now.getHours()), mm: pad(now.getMinutes()), ss: pad(now.getSeconds()) };
    Object.entries(vals).forEach(([k, val]) => { if (last[k] !== val) { const x = $('#' + k); x.textContent = val; x.classList.remove('tick'); void x.offsetWidth; x.classList.add('tick'); last[k] = val; } });
    $('#cD').textContent = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
    const w = $('#cW'); w.textContent = WD[now.getDay()] + '요일'; w.className = 'w' + (now.getDay() === 0 ? ' sun' : now.getDay() === 6 ? ' sat' : '');
    $('#cL').textContent = lunarText(now); $('#cAp').textContent = now.getHours() < 12 ? '오전' : '오후';
    // 타이머
    const e = elapsed(t2), ring = $('#ring');
    let shown = e, p = 0, md = MODES[t2.mode][0], sub = t2.tag || '';
    if (t2.mode === 'sw') { p = (e / 1000 % 60) / 60; }
    else {
      const target = tmTarget(t2);
      shown = Math.max(0, target - e); p = Math.min(1, e / target);
      if (t2.mode === 'pomo') md = t2.phase === 'f' ? '🍅 집중' : '☕ 휴식';
      if (t2.mode === 'essay' && t2.run && shown <= 300000 && !t2.warned) { t2.warned = true; tmSave(t2); snd('chime'); buzz([200, 100, 200]); toast('⏰ 서술형 남은 시간 5분!'); }
      if (t2.run && shown === 0) return finish(t2, true);
    }
    const sec = Math.floor(shown / 1000);
    $('#tmBig').textContent = (sec >= 3600 ? Math.floor(sec / 3600) + ':' : '') + pad(Math.floor(sec % 3600 / 60)) + ':' + pad(sec % 60);
    $('#tmMd').textContent = md; $('#tmSub').textContent = sub || (t2.run ? '진행 중' : '대기');
    ring.style.setProperty('--p', p); ring.style.setProperty('--tc', t2.mode === 'pomo' && t2.phase === 'b' ? '#10b981' : MODES[t2.mode][1]);
    ring.classList.toggle('run', t2.run);
    $('#tmGo').textContent = t2.run ? '⏸ 일시정지' : e ? '▶ 계속' : '▶ 시작';
  }
  function finish(t2, auto) { tmFinish(t2, auto); drawLogs(); drawSet(); $('#todayM').textContent = fmtMin(minsOn(todayKey())); }
  el.onclick = e => {
    const t2 = TM();
    const md = e.target.closest('[data-md]'); if (md) { if (t2.run) return toast('진행 중에는 바꿀 수 없습니다. 먼저 끝내세요.'); tmSave(Object.assign(t2, { mode: md.dataset.md, acc: 0, phase: 'f', warned: false })); snd('tap'); return myTimer(el); }
    const tg = e.target.closest('[data-tag]'); if (tg) { t2.tag = tg.dataset.tag; tmSave(t2); snd('tap'); return myTimer(el); }
    const mn = e.target.closest('[data-min]'); if (mn) { t2.target = +mn.dataset.min * 60000; tmSave(t2); drawSet(); return; }
    const ad = e.target.closest('[data-add]'); if (ad) { t2.target = Math.max(60000, t2.target + +ad.dataset.add * 60000); tmSave(t2); drawSet(); toast(`${t2.target / 60000}분`); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { store.set('tlog', tlog().filter(x => x.id !== rm.dataset.rm)); drawLogs(); return; }
    if (e.target.id === 'tmGo') { if (t2.run) { t2.acc = elapsed(t2); t2.run = false; snd('stop'); } else { t2.at = Date.now(); t2.run = true; snd('start'); buzz(20); } tmSave(t2); frame(); }
    if (e.target.id === 'tmEnd') { if (!elapsed(t2)) return; finish(t2, false); toast('기록했습니다.'); }
    if (e.target.id === 'tmReset') { tmSave(Object.assign(t2, { run: false, acc: 0, at: 0, phase: 'f', warned: false })); snd('tap'); frame(); }
  };
  drawSet(); drawLogs(); frame();
  clearInterval(tmTick); tmTick = setInterval(frame, 250);
}
function weekMins() { return Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return minsOn(todayKey(d)); }); }

// ---------- 모아 보기 ----------
function myMarks(el, pick) {
  if (['bm', 'hl', 'memo', 'trash'].includes(pick)) store.set('marksTab', pick);     // 홈의 ‘책갈피’, ‘내 메모’에서 바로 그 목록으로
  const kind = store.get('marksTab', 'bm');
  const bms = bmsAll(), mk = marksAll(), ms = memosAll(), tr = store.get('memoTrash', []);
  const tabs = [['bm', `🔖 책갈피 ${bms.length}`], ['hl', `🖍 형광펜 ${mk.length}`], ['memo', `📝 메모 ${ms.length}`], ['trash', `🗑 ${tr.length}`]];
  const where = x => x.st ? `통계 ${x.st}쪽` : x.key ? (x.where === 'st' ? `통계 ${x.key.split('@')[1]}쪽` : `서브노트 ${x.key.split('@')[1]}쪽, ${NODES[x.key.split('@')[0]]?.node.title || ''}`) : `서브노트 ${x.page}쪽, ${NODES[x.node]?.node.title || ''}`;
  let items = [];
  if (kind === 'bm') items = bms.map(x => ({ c: '#e11d48', i: '🔖', t: x.text, s: where(x), rm: x.id, go: x.st ? `st/page/${x.st}` : `read/${x.node}/b/${x.block}` }));
  if (kind === 'hl') items = mk.map(x => ({ c: x.kind === 'ul' ? '#e11d48' : 'var(--' + x.kind.replace('h', 'hl') + ')', i: x.kind === 'ul' ? 'U' : '🖍', t: x.text, s: where(x), rm: x.id, go: `read/${x.node}/b/${x.block}` }));
  if (kind === 'memo') items = ms.sort((a, b) => b.upd - a.upd).map(x => ({ c: '#4d7c0f', i: '📝', t: (x.title ? x.title + ', ' : '') + (x.body || '(빈 메모)'), s: where(x), go: x.where === 'st' ? `st/page/${x.key.split('@')[1]}` : `read/${x.key.split('@')[0]}/m/${x.id}` }));
  if (kind === 'trash') items = tr.map(x => ({ c: '#64748b', i: '↺', t: (x.title || '') + ' ' + (x.body || ''), s: where(x) + ', 눌러서 복구', restore: x.id }));
  el.innerHTML = `<div class="seg">${tabs.map(([k, n]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}">${n}</button>`).join('')}</div>
    <input class="field" id="mf" placeholder="이 목록에서 찾기">
    <div class="card" id="ml">${items.map((x, i) => `<div class="mItem" data-i="${i}" style="--c:${x.c}"><span class="ico">${x.i}</span><div class="tx"><b>${esc(x.s)}</b><span>${esc(x.t)}</span></div>${x.rm ? `<button class="mDel" data-rm="${x.rm}" aria-label="지우기">✕</button>` : ''}</div>`).join('') || '<div class="empty">아직 없습니다.<br><span class="small">서브노트에서 글을 길게 눌러 고르면 형광펜, 책갈피, 메모를 할 수 있습니다.</span></div>'}</div>`;
  el.onclick = e => {
    const k = e.target.closest('[data-k]'); if (k) { store.set('marksTab', k.dataset.k); snd('tap'); return myMarks(el); }
    const rm = e.target.closest('[data-rm]');
    if (rm) { if (confirm(kind === 'bm' ? '이 책갈피를 지울까요?' : '이 표시를 지울까요?')) { const sk = kind === 'bm' ? 'bms' : 'marks'; store.set(sk, store.get(sk, []).filter(y => y.id !== rm.dataset.rm)); snd('tap'); myMarks(el); } return; }
    const it = e.target.closest('.mItem'); if (!it) return; const x = items[+it.dataset.i];
    if (x.restore) {
      const t = store.get('memoTrash', []), m = t.find(y => y.id === x.restore); if (!m) return myMarks(el);
      store.set('memoTrash', t.filter(y => y.id !== x.restore)); delete m.delAt;
      store.set('memos', [...memosAll().filter(y => y.id !== m.id), m]); snd('pop'); toast('메모를 복구했습니다.'); return myMarks(el);
    }
    go(x.go);
  };
  el.oninput = e => { if (e.target.id !== 'mf') return; const q = e.target.value.trim(); $$('#ml .mItem').forEach(r => r.style.display = !q || r.textContent.includes(q) || choseong(r.textContent).includes(q) ? '' : 'none'); };
}

// ---------- 기록, 백업 ----------
function myRec(el) {
  const read = store.get('read', {}), srs = Object.values(srsAll()), tries = srs.reduce((a, r) => a + r.n, 0), oks = srs.reduce((a, r) => a + r.ok, 0);
  const nodes = Object.values(NODES);
  const lb = store.get('lastBackup');
  el.innerHTML = `<div class="h2">부별 읽기 진도</div>${SN.parts.map(p => { const tot = p.nodes.reduce((a, n) => a + n.secs.length, 0), rd = p.nodes.reduce((a, n) => a + Object.keys(read[n.id] || {}).length, 0), r = tot ? rd / tot : 0;
    return `<div class="card" style="--pc:#${p.nodes[0].color};padding:10px 14px;margin:8px 0"><div class="row"><b style="color:var(--pc)">${p.num} ${esc(p.name)}</b><span class="small grow">${rd}/${tot} 소단원</span><b>${Math.round(r * 100)}%</b></div><div class="qzBar" style="margin-top:6px"><i style="width:${r * 100}%;background:var(--pc)"></i></div></div>`; }).join('')}
  <div class="h2">인출 정답률</div><div class="stat3"><div><b>${srs.length}</b><span>풀어 본 문항</span></div><div><b>${tries ? Math.round(oks / tries * 100) : 0}%</b><span>정답률 (${tries}번)</span></div><div><b>🔥${store.get('qbest', 0)}</b><span>최고 콤보</span></div></div>
  <div class="h2">공부 시간</div><div class="stat3"><div><b>${fmtMin(minsOn(todayKey()))}</b><span>오늘</span></div><div><b>${fmtMin(weekMins().reduce((a, b) => a + b, 0))}</b><span>최근 7일</span></div><div><b>${fmtMin(tlog().reduce((a, x) => a + x.min, 0))}</b><span>전체</span></div></div>
  <div class="h2">백업, 기기 옮기기</div>
  <div class="card"><div class="small">메모, 형광펜, 책갈피, 일정, 타이머, 퀴즈 기록은 <b>이 기기에만</b> 저장됩니다. 폰↔태블릿, 새 폰으로 옮길 때는 백업 파일을 내보내고 다른 기기에서 불러오세요. 불러오면 그 기기의 기록과 <b>합쳐지며</b> 지워지지 않습니다. 아이폰, 아이패드는 내보낼 때 뜨는 공유 창에서 ‘파일에 저장’을 고르세요. 백업 파일은 다른 사람에게 보내지 마세요.</div>
    <div class="small" style="margin:6px 0">마지막 백업: ${lb ? new Date(lb).toLocaleString('ko-KR') : '없음'}</div>
    <div class="row"><button class="btn" id="bk">⬇ 백업 내보내기</button><label class="btn ghost">⬆ 불러오기<input type="file" accept=".json,application/json" id="bkIn" hidden></label></div></div>`;
  el.onclick = e => { if (e.target.id === 'bk') exportBackup(); };
  el.onchange = e => { if (e.target.id === 'bkIn' && e.target.files[0]) importBackup(e.target.files[0]); };
}

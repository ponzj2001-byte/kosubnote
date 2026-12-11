// 홈, 통합 검색, 소단원 모아 보기, 설정, PIN 잠금, 시작
'use strict';
function license() {
  const L = window.licenseInfo ? licenseInfo() : {};
  return { end: L.expires || '-', left: L.left ?? '-', first: L.first || '-', kind: L.kind, code: L.code, lastCheck: L.lastCheck, graceLeft: L.graceLeft };
}
const kindName = k => k === 'tablet' ? '태블릿' : '폰';

// ---------- 홈 ----------
route('home', v => {
  setTitle('최고점국어');
  const L = license(), pos = store.get('pos'), cur = qOpen(), tk = todayKey();
  const exam = S.exam ? Math.ceil((new Date(S.exam) - new Date(tk)) / 864e5) : null;
  const td = dayTodos(tk), srs = srsAll(), due = Object.keys(srs).filter(id => srs[id].d <= tk && QBY[id]).length;
  const graceH = L.graceLeft != null ? Math.floor(L.graceLeft / 3600e3) : null;
  const tiles = [
    ['❖', '이어 읽기', '#4338ca', pos && NODES[pos.node] ? `read/${pos.node}/b/${pos.block}` : 'sn'], ['✦', '이어 풀기', '#0f766e', cur ? 'quiz/play' : 'quiz'], ['↻', `오늘의 복습${due ? ' ' + due : ''}`, '#7e22ce', 'quiz'],
    ['⌕', '검색', '#0369a1', 'search'], ['🏁', '연도별 기출', '#c2410c', 'st/years'], ['▤', '기출통계', '#be123c', 'st'],
    ['🧭', '서브노트 연결 기출', '#15803d', 'st/area/' + encodeURIComponent('서브노트')], ['🔖', '책갈피', '#e11d48', 'my/marks/bm'], ['📝', '내 메모', '#4d7c0f', 'my/marks/memo'],
    ['⏱', '타이머', '#4f46e5', 'my/timer'], ['📅', '월 계획', '#a16207', 'my/plan'], ['⚙', '설정', '#475569', 'settings']
  ];
  v.innerHTML = `<div class="hero"><div class="app">최고점 국어임용, 0단계와 6단계</div><div class="full">최고점 국어임용 서브노트 및<br>인출과 기출통계분석 <b>학습앱</b></div>
    <div class="dd"><div><div class="n">${exam == null ? '-' : exam > 0 ? 'D-' + exam : exam === 0 ? 'D-DAY' : 'D+' + -exam}</div><div class="l">${S.exam ? esc(S.examName) + ', ' + S.exam : '시험일을 설정하세요 ⚙'}</div></div>
    <div><div class="n">${L.left}일</div><div class="l">사용 기간, ${L.end}까지</div></div></div></div>
  ${graceH != null && graceH < 24 ? `<div class="warnBar">📶 ${graceH > 0 ? graceH + '시간' : '곧'} 안에 인터넷에 한 번 연결해야 앱이 계속 열립니다. <button class="btn sm" id="chk">지금 확인</button></div>` : ''}
  <div class="notice appNotice">✦ ${esc(APP_NOTICE)}</div>
  <button class="guideBtn" data-go="guide"><span class="gi">📖</span><span><b>사용 방법 보기</b><small>메뉴별, 내용 항목별로 누를 것과 순서를 단계별로 안내합니다</small></span><span class="ga">›</span></button>
  <div class="tiles">${tiles.map((x, i) => `<button class="tile" data-go="${x[3]}" style="--c:${x[2]};animation-delay:${i * 35}ms"><span class="ic">${x[0]}</span>${x[1]}</button>`).join('')}</div>
  <div class="cont">
    ${pos && NODES[pos.node] ? `<div class="card" data-go="read/${pos.node}/b/${pos.block}" style="--c:#4338ca"><span class="small">❖ 이어 읽기</span><b>${esc(NODES[pos.node].node.title)}</b><span class="small">(6단계 서브노트 ${pos.page}/${SN.total}쪽)</span></div>` : `<div class="card" data-go="sn" style="--c:#4338ca"><span class="small">❖ 읽기 시작</span><b>서브노트 차례</b><span class="small">${SN.parts.length}개 편, ${Object.keys(NODES).length}개 소단원</span></div>`}
    <div class="card" data-go="${cur ? 'quiz/play' : 'quiz'}" style="--c:#0f766e"><span class="small">✦ 이어 풀기</span><b>${cur ? esc(cur.title) + ', ' + (cur.i + 1) + ' / ' + cur.ids.length : '인출 퀴즈 시작'}</b><span class="small">${cur ? '맞힌 문항 ' + Object.values(cur.res).filter(x => x === 'ok').length + '개' : QZ.length.toLocaleString() + '문항'}</span></div>
    <div class="card" data-go="my/timer" style="--c:#4f46e5"><span class="small">⏱ 오늘 공부</span><b>${fmtMin(minsOn(tk))}</b><span class="small">연속 ${streak()}일</span></div>
  </div>
  <div class="card"><div class="row"><b class="grow">📅 오늘 할 일</b><button class="btn ghost sm" data-go="my/plan">월 계획 ›</button></div>
    ${td.length ? td.slice(0, 5).map(x => `<div class="todo${x.done ? ' done' : ''}"><span class="tag" style="--c:${x.c}"></span><span class="tt">${esc(x.t)}</span></div>`).join('') : '<div class="small" style="padding:8px 0">월 계획에서 날짜를 눌러 할 일을 적어 보세요.</div>'}</div>
  <div class="setHint">⚙ <span><b>설정</b>에서 글자 크기, 화면 색, 화면 켜짐 유지, 소리, 퀴즈 방식 등을 내게 맞게 바꿀 수 있어요. 화면마다 위쪽 <b>?</b>를 누르면 그 화면의 사용 방법이 열립니다.</span></div>
  <div class="notice"><b class="tiny" style="color:var(--fg)">사용 전 꼭 읽어 주세요</b><ul>${NOTICE.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <div class="tiny" style="margin-top:4px">${esc(FULL_NAME)}, ${kindName(L.kind)}, 첫 사용 ${L.first}, 내용 ${esc(String(window.DATA_VER || '').slice(0, 10))}</div></div>`;
  v.onclick = async e => {
    if (e.target.id === 'chk') { toast('확인하는 중…'); const r = await checkNow(); toast(r ? '확인했습니다. 2일 동안 인터넷 없이 쓸 수 있습니다.' : '인터넷 연결을 확인해 주세요.'); return render(); }
    const g = e.target.closest('[data-go]'); if (g) { snd('tap'); go(g.dataset.go); }
  };
});

// ---------- 통합 검색 ----------
let _blkText = null;
const htmlText = h => { const d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('style,script').forEach(x => x.remove()); return d.textContent.replace(/\s+/g, ' ').trim(); };
function allBlocksText() {
  if (_blkText) return _blkText;
  // 소단원 제목, 여는 글, 절 제목도 찾는다
  const heads = [];
  Object.values(NODES).forEach(({ node }) => {
    const first = (node.pre || [])[0] || node.secs[0]?.blocks[0];
    if (node.lead && first) heads.push({ id: first.id, t: '이 소단원에서: ' + node.lead, node, sec: { num: '', title: '여는 글' }, page: node.page });
    node.secs.forEach(s => s.blocks[0] && heads.push({ id: s.blocks[0].id, t: `${s.num} ${s.title}`, node, sec: s, page: s.page || s.blocks[0].page }));
  });
  _blkText = heads.concat(Object.values(BLOCKS).map(({ b, node, sec }) => ({ id: b.id, t: b.h ? htmlText(b.h) : '', node, sec: sec || { num: '', title: '' }, page: b.page })));
  return _blkText;
}
route('search', (v, ...qs) => {
  const q0 = qs.join('/');
  setTitle('통합 검색');
  v.innerHTML = `<div class="sInput"><input id="q" placeholder="용어, 작품, 학자, 어구 (초성도 됨: ㅇㅇㅂㄷ)" value="${esc(q0 || '')}" autocomplete="off"></div><div id="res"></div>`;
  const run = q => {
    q = q.trim(); const r = $('#res'); if (!q) { r.innerHTML = `<div class="tiny" style="margin:10px 2px">6단계 서브노트, 기출통계 ${ST.total}쪽, 기출문항표 ${ST.items.length}문항, 인출 문항, 내 메모, 책갈피, 형광펜, 일정을 한 번에 찾습니다.</div>`; return; }
    const cho = isCho(q), qq = q.replace(/\s/g, '');
    const m = t => cho ? choseong(t).replace(/\s/g, '').includes(qq) : t.toLowerCase().includes(q.toLowerCase());
    const sn = allBlocksText().filter(x => m(x.t));
    const st = Object.keys(ST.pageText).filter(p => m(ST.pageText[p] || ''));
    const ex = ST.items.filter(x => m(`${x.y} ${x.no} ${x.a} ${x.t} ${x.s}`));
    const qz = QZ.filter(x => m(x.ask + ' ' + stripH(x.qh) + ' ' + stripH(x.modelH)));
    const nd = Object.values(NODES).filter(x => m(x.node.title));
    const me = memosAll().filter(x => m((x.title || '') + ' ' + (x.body || '') + ' ' + (x.quote || '')));
    const bk = [...bmsAll(), ...marksAll()].filter(x => m(x.text || ''));
    const P = plan(), pl = Object.entries(P).flatMap(([d, x]) => [...(x.todos || []).map(t => ({ d, t: t.t })), ...(x.memo ? [{ d, t: x.memo }] : [])]).filter(x => m(x.t));
    const grp = (c, n, cnt) => `<div class="sGroup" style="--c:${c}">${n} <span>${cnt}건</span></div>`;
    const hubName = (nd[0] && nd[0].node.title) || q;
    r.innerHTML = `${sn.length > 1 || nd.length ? `<button class="btn" style="width:100%;margin:6px 0" data-go="hub/${esc(encodeURIComponent(hubName))}">🧭 ‘${esc(hubName)}’만 모아 보기 (추출 보기)</button>` : ''}
      ${nd.length ? grp('#15803d', '🗂 소단원', nd.length) + nd.slice(0, 10).map(x => `<div class="mItem" data-go="read/${x.node.id}" style="--c:#${x.node.color}"><span class="ico">❖</span><div class="tx"><b>${markHit(x.node.title, q)}</b><span>${x.part.num} ${esc(x.part.name)}, 책 ${x.node.page}~${x.node.pageEnd}쪽</span></div></div>`).join('') : ''}
      ${grp('#4338ca', '❖ 서브노트', sn.length)}${sn.slice(0, 60).map(x => `<div class="mItem" data-go="read/${x.node.id}/b/${x.id}" style="--c:#${x.node.color}"><span class="ico">❖</span><div class="tx"><b>${esc(x.node.title)}${x.sec.num ? ' › ' + esc(x.sec.num + ' ' + x.sec.title) : ''} <span class="small">(${x.page}/${SN.total}쪽)</span></b><span>${markHit(snippet(x.t, q, 80), q)}</span></div></div>`).join('')}${sn.length > 60 ? `<div class="small" style="padding:6px">…외 ${sn.length - 60}건, 위의 ‘모아 보기’로 모두 볼 수 있습니다.</div>` : ''}
      ${grp('#be123c', '▤ 기출통계', st.length)}${st.slice(0, 30).map(p => `<div class="mItem" data-go="st/page/${p}" style="--c:#be123c"><span class="ico">▤</span><div class="tx"><b>기출 통계와 진단서 ${p}/${ST.total}쪽</b><span>${markHit(snippet((ST.pageText[p] || '').replace(/\s+/g, ' '), q, 80), q)}</span></div></div>`).join('')}
      ${grp('#0369a1', '📌 기출문항표', ex.length)}${ex.slice(0, 30).map(x => { const n = refNodes(x.k)[0]; return `<div class="mItem" data-go="${n ? `read/${n}/tag/${encodeURIComponent(x.k)}` : 'st/year/' + x.y}" style="--c:${AREA_COLOR[x.a] || '#64748b'}"><span class="ico">📌</span><div class="tx"><b>${x.y} ${esc(x.no)}, ${esc(x.a)}</b><span>${markHit(x.s || '', q)}</span></div></div>`; }).join('')}
      ${grp('#0f766e', '✦ 인출 문항', qz.length)}${qz.slice(0, 20).map(x => `<div class="mItem" data-qn="${x.src.node}" style="--c:#0f766e"><span class="ico">✦</span><div class="tx"><b>${esc(x.src.nodeTitle)}, ${esc((QT[x.type] || QT.bs).n)}</b><span>${markHit(snippet(x.ask + ' ' + stripH(x.qh), q, 80), q)}</span></div></div>`).join('')}
      ${grp('#4d7c0f', '📝 내 메모', me.length)}${me.map(x => `<div class="mItem" data-go="${x.where === 'st' ? 'st/page/' + x.key.split('@')[1] : 'read/' + x.key.split('@')[0] + '/m/' + x.id}" style="--c:#4d7c0f"><span class="ico">📝</span><div class="tx"><b>${esc(x.title || '메모')} <span class="small">${x.key.split('@')[1]}쪽</span></b><span>${markHit(snippet(x.body || '', q, 80), q)}</span></div></div>`).join('')}
      ${grp('#e11d48', '🔖 책갈피, 형광펜', bk.length)}${bk.map(x => `<div class="mItem" data-go="${x.st ? 'st/page/' + x.st : `read/${x.node}/b/${x.block}`}" style="--c:#e11d48"><span class="ico">🔖</span><div class="tx"><b>${x.st ? '통계 ' + x.st + '쪽' : x.page + '쪽'}</b><span>${markHit(x.text, q)}</span></div></div>`).join('')}
      ${grp('#a16207', '📅 일정', pl.length)}${pl.map(x => `<div class="mItem" data-go="my/plan" style="--c:#a16207"><span class="ico">📅</span><div class="tx"><b>${x.d}</b><span>${markHit(x.t, q)}</span></div></div>`).join('')}`;
  };
  // 쓰는 동안 0.25초 쉬면 찾는다. 그사이 다른 화면으로 옮겼으면 아무것도 하지 않는다 (주소가 검색으로 되돌아가지 않게)
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(() => { if (!e.target.isConnected) return; run(e.target.value); history.replaceState(null, '', '#search/' + encodeURIComponent(e.target.value)); }, 250); };
  onLeave(() => clearTimeout(t));
  v.onclick = e => { const qn = e.target.closest('[data-qn]'); if (qn) return quizStart({ scope: 'node', id: qn.dataset.qn }); const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); };
  run(q0 || ''); setTimeout(() => $('#q')?.focus(), 100);
});

// ---------- 소단원 모아 보기 (추출 보기) ----------
route('hub', (v, name) => {
  name = decodeURIComponent(name || '');
  setTitle('🧭 ' + name);
  const nids = Object.values(NODES).filter(x => x.node.title === name).map(x => x.node.id);
  const own = new Set(nids), key = name;
  const hits = allBlocksText().filter(x => !own.has(x.node.id) && x.t.includes(key));
  const myM = memosAll().filter(m => nids.some(id => m.key.startsWith(id + '@'))), myB = [...bmsAll(), ...marksAll()].filter(m => own.has(m.node));
  const qn = QZ.filter(q => own.has(q.src.node)).length;
  const exams = [...new Set(nids.flatMap(id => examsOfNode(id)))].filter(k => ITEMS[k]).sort().reverse();
  const byNode = {}; hits.forEach(x => (byNode[x.node.id] = byNode[x.node.id] || []).push(x));
  v.innerHTML = `<div class="hero" style="background:linear-gradient(135deg,#14532d,#15803d 55%,#0f766e)"><div class="app">모아 보기, 서브노트 전체에서</div><div class="full" style="font-size:1.6rem">${esc(name)}</div>
    <div class="dd"><div><div class="n">${nids.length ? nids.length + '개 소단원' : hits.length + '곳'}</div><div class="l">${nids.length ? '서브노트 본 소단원' : '서브노트에서 나온 곳'}</div></div><div><div class="n">${exams.length ? exams.length + '문항' : '-'}</div><div class="l">이어진 기출</div></div></div></div>
  <div class="row" style="flex-wrap:wrap;margin:12px 0">${nids.map(id => `<button class="btn" data-go="read/${id}">❖ ${esc(NODES[id].node.title)}</button>`).join('')}${qn ? `<button class="btn ghost" data-q="${nids[0]}">✦ 인출 ${qn}</button>` : ''}</div>
  ${nids.map(id => { const nd = NODES[id].node; return `<div class="h2">${esc(nd.title)} 소단원 (책 ${nd.page}~${nd.pageEnd}쪽)</div><div class="card">${nd.secs.map(s => `<div class="mItem" data-go="read/${id}/b/${s.blocks[0]?.id}" style="--c:#${nd.color}"><span class="ico">${esc(s.num)}</span><div class="tx"><b>${esc(s.title)}</b><span>책 PDF ${s.page}/${SN.total}쪽, ${s.blocks.length}개 내용</span></div></div>`).join('')}</div>`; }).join('')}
  <div class="h2">${nids.length ? '다른 소단원 속' : ''} ‘${esc(key)}’ 언급 ${hits.length}곳</div>
  <div class="card">${Object.entries(byNode).map(([id, xs]) => `<div class="sGroup" style="--c:#${NODES[id].node.color}">${esc(NODES[id].node.title)} <span>${xs.length}곳</span></div>${xs.slice(0, 8).map(x => `<div class="mItem" data-go="read/${x.node.id}/b/${x.id}"><span class="ico" style="--c:#${x.node.color}">↗</span><div class="tx"><b>${x.sec.num ? esc(x.sec.num + ' ' + x.sec.title) : ''} <span class="small">(${x.page}/${SN.total}쪽)</span></b><span>${markHit(snippet(x.t, key, 90), key)}</span></div></div>`).join('')}`).join('') || '<div class="small">다른 소단원에서는 언급되지 않았습니다.</div>'}</div>
  ${exams.length ? `<div class="h2">이어진 기출 문항</div>${exams.map(k => itemRow(ITEMS[k])).join('')}` : ''}
  ${nids.length ? `<div class="h2">내 메모 ${myM.length}, 책갈피와 형광펜 ${myB.length}</div><div class="card">${myM.map(m => `<div class="mItem" data-go="read/${m.key.split('@')[0]}/m/${m.id}" style="--c:#4d7c0f"><span class="ico">📝</span><div class="tx"><b>${esc(m.title || '메모')}, ${m.key.split('@')[1]}쪽</b><span>${esc(m.body)}</span></div></div>`).join('')}${myB.map(m => `<div class="mItem" data-go="read/${m.node}/b/${m.block}" style="--c:#e11d48"><span class="ico">🔖</span><div class="tx"><b>${m.page}쪽</b><span>${esc(m.text)}</span></div></div>`).join('') || '<div class="small">아직 없습니다.</div>'}</div>` : ''}`;
  v.onclick = e => { const q = e.target.closest('[data-q]'); if (q) return quizStart({ scope: 'node', id: q.dataset.q }); const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); };
});

// ---------- 설정 ----------
route('settings', v => {
  setTitle('설정');
  const sw = (k, lb, sm) => `<div class="setRow"><div class="lb">${lb}${sm ? `<small>${sm}</small>` : ''}</div><button class="sw2${S[k] ? ' on' : ''}" data-sw="${k}" aria-label="${lb}"></button></div>`;
  const sel = (k, lb, opts, sm) => `<div class="setRow"><div class="lb">${lb}${sm ? `<small>${sm}</small>` : ''}</div><select data-sel="${k}">${opts.map(([v2, n]) => `<option value="${v2}" ${String(S[k]) === String(v2) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
  const rng = (k, lb, mi, ma, st, f) => `<div class="setRow"><div class="lb">${lb}<small id="rv_${k}">${f(S[k])}</small></div><input type="range" min="${mi}" max="${ma}" step="${st}" value="${S[k]}" data-rng="${k}"></div>`;
  const L = license();
  v.innerHTML = `<div class="setGroup"><h3>화면</h3>${rng('fs', '글자 크기', .85, 1.4, .05, x => Math.round(x * 100) + '%')}${rng('lh', '줄 간격', 1.4, 2.2, .1, x => (+x).toFixed(1))}
    ${sel('theme', '화면 색', [['light', '밝게'], ['dark', '어둡게'], ['sepia', '눈 편한 색'], ['auto', '기기 설정 따라']])}
    ${sw('kwColor', '핵심어 색 강조', '끄면 핵심어가 굵게만 보입니다')}${sw('motion', '움직임 효과', '끄면 화면 전환, 반짝임이 줄어듭니다')}</div>
  <div class="setGroup"><h3>화면 켜짐, 배터리</h3>${sw('wake', '화면 켜짐 유지', wake.supported ? `켜 두면 앱을 보는 동안 화면이 꺼지지 않고, 전원 버튼을 눌러야 꺼집니다 (지금 ${wake.active ? '유지 중' : '대기'})` : '이 기기, 브라우저는 지원하지 않습니다')}
    ${sel('battery', '배터리 알림', [[0, '알리지 않음'], [10, '10% 이하'], [20, '20% 이하'], [30, '30% 이하']], navigator.getBattery ? '충전 중이 아닐 때 알려 드립니다' : '아이폰, 아이패드는 지원하지 않습니다')}</div>
  <div class="setGroup"><h3>소리, 진동</h3>${sw('sound', '효과음', '카드 뒤집기, 정답, 오답, 책갈피, 메모 저장, 타이머')}${rng('vol', '음량', 0, 1, .1, x => Math.round(x * 100) + '%')}${sw('vibrate', '진동', '아이폰은 지원하지 않습니다')}</div>
  <div class="setGroup"><h3>인출 퀴즈</h3>${sel('qSize', '한 번에 푸는 문항 수', [['10', '10문항'], ['20', '20문항'], ['30', '30문항'], ['50', '50문항'], ['all', '전체']])}${sw('qShuffle', '소단원별 퀴즈 순서 섞기', '끄면 서브노트 순서대로')}${sw('qHints', '힌트 버튼 보이기', '초성, 글자 수, 핵심어 1개')}${sel('qEssay', '서술형 비율 (섞어 풀 때)', [['few', '적게'], ['some', '보통'], ['many', '많이']])}</div>
  <div class="setGroup"><h3>타이머</h3>${sel('pomoF', '뽀모도로 집중', [[15, '15분'], [25, '25분'], [45, '45분'], [50, '50분']])}${sel('pomoB', '뽀모도로 휴식', [[5, '5분'], [10, '10분'], [15, '15분']])}${sel('essayMin', '서술형 연습 시간', [[10, '10분'], [15, '15분'], [20, '20분'], [30, '30분']])}</div>
  <div class="setGroup"><h3>시작, 시험일</h3>${sel('start', '앱을 열면', [['home', '홈 화면'], ['resume', '마지막으로 읽던 쪽']])}
    <div class="setRow"><div class="lb">시험 이름</div><input class="field" style="width:150px" data-txt="examName" value="${esc(S.examName)}"></div>
    <div class="setRow"><div class="lb">시험일 (D-day)</div><input type="date" data-date="exam" value="${S.exam}"></div></div>
  <div class="setGroup"><h3>메모지</h3><div class="setRow"><div class="lb">메모지 색 순서<small>쪽에 메모지를 붙일 때마다 이 순서로 색이 바뀝니다</small></div></div>
    <div class="setRow" style="flex-wrap:wrap;gap:6px">${S.memoColors.map((c, i) => `<span style="width:30px;height:30px;border-radius:8px;background:${c};border:1px solid var(--line);display:grid;place-items:center;font-size:.7rem;color:#374151">${i + 1}</span>`).join('')}<button class="btn ghost sm" id="mcShift">순서 바꾸기 ↻</button></div></div>
  <div class="setGroup"><h3>잠금, 백업</h3><div class="setRow"><div class="lb">PIN 잠금<small>${S.pin ? '설정됨, 앱을 열 때 PIN을 묻습니다' : '앱을 열 때 4~6자리 PIN을 묻게 합니다'}</small></div><button class="btn ghost sm" id="pinSet">${S.pin ? '해제' : '설정'}</button></div>
    ${sel('backupDays', '백업 알림', [[7, '7일마다'], [30, '30일마다'], [0, '알리지 않음']])}
    <div class="setRow"><div class="lb">백업 내보내기, 불러오기<small>폰↔태블릿, 새 기기로 옮길 때</small></div><button class="btn ghost sm" data-go="my/rec">열기</button></div>
    <div class="setRow"><div class="lb" style="color:var(--bad)">이 기기의 내 기록 모두 지우기<small>메모, 책갈피, 일정, 기록이 지워집니다 (서브노트 내용과 접속 정보는 그대로)</small></div><button class="btn ghost sm" id="wipe">지우기</button></div></div>
  <div class="setGroup"><h3>사용 기간, 접속 정보</h3>
    <div class="setRow"><div class="lb">사용 기간<small>첫 사용일 ${L.first}, ${L.end}까지, ${L.left}일 남음 (폰을 바꿔도 늘어나지 않음)</small></div></div>
    <div class="setRow"><div class="lb">이 기기<small>${kindName(L.kind)}로 등록, 접속코드 ${L.code ? esc(L.code.slice(0, 5)) + '••••' + esc(L.code.slice(-2)) : '-'}</small></div></div>
    <div class="setRow"><div class="lb">마지막 인터넷 확인<small>${L.lastCheck ? new Date(L.lastCheck).toLocaleString('ko-KR') : '-'}, 2일 안에 다시 확인해야 합니다</small></div><button class="btn ghost sm" id="chk">지금 확인</button></div></div>
  <div class="setGroup"><h3>앱 정보, 주의사항</h3><div class="setRow"><div class="lb"><small>${esc(FULL_NAME)}, 앱 ${esc(EL_CFG.ver)}, 내용 ${esc(String(window.DATA_VER || '').slice(0, 10))}<br>${NOTICE.map(esc).join('<br>')}</small></div></div></div>`;
  v.onclick = async e => {
    const s = e.target.closest('[data-sw]'); if (s) { S[s.dataset.sw] = !S[s.dataset.sw]; s.classList.toggle('on', S[s.dataset.sw]); saveSet(); snd('tap'); buzz(10); return; }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.id === 'chk') { toast('확인하는 중…'); const r = await checkNow(); toast(r ? '확인했습니다.' : '인터넷 연결을 확인해 주세요.'); return render(); }
    if (e.target.id === 'mcShift') { S.memoColors.push(S.memoColors.shift()); saveSet(); snd('tap'); return render(); }
    if (e.target.id === 'pinSet') {
      if (S.pin) { S.pin = ''; S.pinLen = 0; saveSet(); toast('PIN 잠금을 해제했습니다.'); return render(); }
      const p = prompt('새 PIN (숫자 4~6자리)\nPIN을 잊으면 접속코드로 풀 수 있습니다.'); if (p == null) return; if (!/^\d{4,6}$/.test(p)) return toast('숫자 4~6자리로 입력하세요.');
      if (prompt('한 번 더 입력') !== p) return toast('PIN이 서로 다릅니다.');
      S.pin = await pinHash(p); S.pinLen = p.length; saveSet(); toast('PIN 잠금을 설정했습니다.'); return render();
    }
    if (e.target.id === 'wipe') { if (confirm('이 기기의 메모, 책갈피, 일정, 기록을 모두 지울까요? 백업이 없으면 되돌릴 수 없습니다.')) { store.keys().filter(k => !['settings', ...PRIVATE_KEYS].includes(k)).forEach(store.del); toast('지웠습니다.'); render(); } }
  };
  v.onchange = e => {
    const k = e.target.dataset.sel || e.target.dataset.date || e.target.dataset.txt;
    if (k) { const val = e.target.value; S[k] = e.target.dataset.sel && /^-?\d+(\.\d+)?$/.test(val) && k !== 'qSize' ? +val : val; saveSet(); snd('tap'); }
  };
  v.oninput = e => {
    if (e.target.dataset.txt) { S[e.target.dataset.txt] = e.target.value; store.set('settings', S); return; }   // 시험 이름: 쓰는 대로 저장
    const k = e.target.dataset.rng; if (!k) return; S[k] = +e.target.value; saveSet(); const f = { fs: x => Math.round(x * 100) + '%', lh: x => (+x).toFixed(1), vol: x => Math.round(x * 100) + '%' }[k]; $('#rv_' + k).textContent = f(S[k]); };
});
async function pinHash(p) {
  const d = new TextEncoder().encode('kosn-salt-2026:' + p);
  const h = await crypto.subtle.digest('SHA-256', d); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- PIN 잠금 화면 ----------
function pinGate(done) {
  if (!S.pin) return done();
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:90;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px';
  o.innerHTML = `<div class="lock"><div class="logo">🔒</div><div class="h1">PIN 입력</div><div class="codeIn"><input type="password" inputmode="numeric" maxlength="6" autocomplete="off" id="pinIn"></div><div class="small" id="pinMsg">설정에서 정한 PIN을 입력하세요.</div>
    <button class="btn ghost sm" id="pinLost">PIN을 잊었어요</button></div>`;
  document.body.appendChild(o);
  const inp = o.querySelector('#pinIn'), msg = o.querySelector('#pinMsg'), n = S.pinLen || 0;
  const open = () => { snd('ok'); o.remove(); done(); };
  inp.focus();
  inp.oninput = async () => {
    const val = inp.value.replace(/\D/g, ''); if (val !== inp.value) inp.value = val;
    if (val.length < 4 || (n && val.length < n)) return;
    if (await pinHash(val) === S.pin) return open();
    if (n || val.length === 6) { snd('bad'); buzz([40, 40, 80]); inp.value = ''; msg.textContent = 'PIN이 맞지 않습니다. 다시 입력하세요.'; }
  };
  // PIN을 잊었을 때: 이 기기에 등록된 접속코드를 넣으면 PIN이 풀린다 (기록은 그대로)
  o.querySelector('#pinLost').onclick = () => {
    const c = prompt('PIN을 풀려면 이 앱의 접속코드를 입력하세요. (예: KO-AB12-CD34)');
    if (c == null) return;
    const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^EL(?=.{8}$)/, '');
    const mine = window.licenseInfo ? licenseInfo().code : '';
    if (mine && clean(c) === clean(mine)) { S.pin = ''; S.pinLen = 0; saveSet(); toast('PIN 잠금을 풀었습니다. 설정에서 다시 정할 수 있습니다.', 3200); open(); }
    else { snd('bad'); msg.textContent = '접속코드가 맞지 않습니다.'; }
  };
}

// ---------- 시작 ----------
(function init() {
  applySet();
  try { history.scrollRestoration = 'manual'; } catch (e) { }   // 읽던 위치는 앱이 직접 맞춘다
  $('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; snd('tap'); buzz(8); go(b.dataset.tab); };
  $('#btnSearch').onclick = () => go('search');
  $('#btnSet').onclick = () => go('settings');
  $('#btnHelp').onclick = () => go('guide/' + helpFor(R.cur));
  $('#btnBack').onclick = () => history.length > 1 ? history.back() : go('home');
  addEventListener('hashchange', render);
  addEventListener('resize', moveInk);
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  watchBattery();
  pinGate(() => {
    if (!location.hash && S.start === 'resume') { const p = store.get('pos'); if (p && NODES[p.node]) location.hash = `read/${p.node}/b/${p.block}`; }
    render();
    const lb = store.get('lastBackup'), has = store.keys().some(k => ['memos', 'plan', 'tlog', 'marks'].includes(k));
    if (S.backupDays && has && (!lb || Date.now() - lb > S.backupDays * 864e5)) setTimeout(() => toast('💾 백업한 지 오래되었습니다. 내 공부 › 기록, 백업에서 내보내세요.', 3600), 1500);
  });
})();

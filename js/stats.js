// 기출통계: 0단계 「기출 통계와 진단서」 차례(장, 절, 항), 쪽 보기(그림+확대+메모), 기출문항표 648문항(연도별, 영역별) ↔ 서브노트
'use strict';
const CH_COLORS = ['#334155', '#4338ca', '#0f766e', '#c2410c', '#be123c', '#7e22ce', '#0369a1', '#a16207', '#4d7c0f', '#92400e', '#475569', '#9d174d'];
const AREA_COLOR = { '국어학': '#2F55C0', '고전문학': '#8E2457', '현대문학': '#D35400', '국어교육': '#2E8B57', '미분류': '#64748b' };
const AREAS = ['국어학', '고전문학', '현대문학', '국어교육'];
const stImg = p => `img/st/p${String(p).padStart(3, '0')}.webp`;
const stHas = p => !!ASSETS[stImg(p)];
function secOfPage(p) {
  let best = null;
  ST.toc.forEach(c => { if (c.page <= p) best = { c, s: null }; c.secs.forEach(s => { if (s.page <= p) best = { c, s }; }); });
  return best;
}
const pageLoc = p => { const w = secOfPage(p); return `(0단계 기출 통계와 진단서 ${p}/${ST.total}쪽${w ? ', ' + w.c.num + ' ' + w.c.title + (w.s ? ' › ' + w.s.code + '. ' + w.s.title : '') : ''})`; };
const yearsAll = () => [...new Set(ST.items.map(x => x.y))].sort((a, b) => b - a);
const refNodes = k => (ST.refs[k] || []).map(x => x[0]).filter((x, i, a) => a.indexOf(x) === i && NODES[x]);

function itemRow(it) {
  const ns = refNodes(it.k);
  return `<div class="exRow" style="--c:${AREA_COLOR[it.a] || '#64748b'}"><div class="exH"><b>${it.y} ${esc(it.no)}</b><span class="exA">${esc(it.a)}</span><span class="small">${esc(it.t)}${it.pt ? ', ' + it.pt + '점' : ''}</span></div>
    <div class="exS">${esc(it.s)}</div>
    ${ns.length ? `<div class="exL">${ns.map(n => `<button class="chip" data-go="read/${n}/tag/${encodeURIComponent(it.k)}">❖ ${esc(NODES[n].node.title)}</button>`).join('')}</div>` : ''}</div>`;
}
function areaBar(list) {
  return `<div class="aBar">${AREAS.map(a => { const c = list.filter(x => x.a === a).length; return c ? `<i style="flex:${c};background:${AREA_COLOR[a]}" title="${a} ${c}"></i>` : ''; }).join('')}</div>`;
}

route('st', (v, sub, a) => {
  if (sub === 'page') return stPage(v, +a);
  if (sub === 'year') return stYear(v, +a);
  if (sub === 'area') return stArea(v, decodeURIComponent(a || '국어학'));
  if (sub === 'years') return stYears(v);
  setTitle('기출통계');
  const linked = Object.keys(ST.refs).length;
  v.innerHTML = `<div class="small" style="margin:6px 2px">『${esc(ST.bookName)}』 전 ${ST.total}쪽, 2002~2027학년도 ${ST.items.length}문항, 장마다 고유색</div>
  <div class="feat">
    <div class="card rise" data-go="st/years" style="--c:#4338ca"><b>📅 연도별 문항표</b><span class="small">26개 학년도, 영역 비율 막대</span></div>
    <div class="card rise" data-go="st/area/${encodeURIComponent('국어학')}" style="--c:#2F55C0"><b>🧭 영역별 모아 보기</b><span class="small">국어학, 고전, 현대, 국어교육</span></div>
    <div class="card rise" data-go="st/area/${encodeURIComponent('서브노트')}" style="--c:#15803d"><b>❖ 서브노트와 이어진 문항</b><span class="small">${linked}문항 → 그 문단으로</span></div>
    <div class="card rise" data-go="st/page/${store.get('stPos', 1)}" style="--c:#a16207"><b>📖 이어 보기</b><span class="small">${store.get('stPos', 1)}쪽부터 넘겨 보기</span></div>
  </div>
  <div class="row" style="margin:12px 0 4px"><button class="btn ghost sm" data-go="st/page/1">📖 처음 쪽부터</button></div>
  ${ST.toc.map((c, i) => `<div class="chap rise" style="--c:${CH_COLORS[i % CH_COLORS.length]}"><div class="chH"><span class="rn">${c.num}</span><b>${esc(c.title)}</b><span class="pg">${c.page}쪽 ▾</span></div>
    <div class="secs"><div class="sItem" data-p="${c.page}"><span>장 시작</span><span></span><span class="pg">${c.page}쪽</span></div>${c.secs.map(s => `<div class="sItem" data-p="${s.page}"><span>${esc(s.code)}.</span><span>${esc(s.title)}</span><span class="pg">${s.page}쪽</span></div>${(s.subs || []).map(u => `<div class="sItem sub" data-p="${u.page}"><span>${esc(u.code)}</span><span>${esc(u.title)}</span><span class="pg">${u.page}쪽</span></div>`).join('')}`).join('')}</div></div>`).join('')}`;
  v.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const h = e.target.closest('.chH'); if (h) { h.parentElement.classList.toggle('open'); snd('tap'); return; }
    const s = e.target.closest('.sItem'); if (s) go('st/page/' + s.dataset.p);
  };
});

function stYears(v) {
  setTitle('연도별 문항표');
  v.innerHTML = `<div class="small" style="margin:4px 2px">학년도를 누르면 그해 모든 문항(영역, 유형, 배점, 주제)과 이어진 서브노트가 나옵니다.</div>
  <div class="legend">${AREAS.map(a => `<span><i style="background:${AREA_COLOR[a]}"></i>${a}</span>`).join('')}</div>
  ${yearsAll().map(y => { const l = ST.items.filter(x => x.y === y), pt = l.reduce((s, x) => s + (+x.pt || 0), 0);
    return `<div class="yRow" data-go="st/year/${y}"><b>${y}</b><span class="small">${l.length}문항${pt ? ', ' + pt + '점' : ''}</span>${areaBar(l)}</div>`; }).join('')}`;
  v.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { snd('tap'); go(g.dataset.go); } };
}

function stYear(v, y) {
  const ys = yearsAll(); if (!ys.includes(y)) y = ys[0];
  setTitle(`${y}학년도 기출`);
  const l = ST.items.filter(x => x.y === y), i = ys.indexOf(y);
  v.innerHTML = `<div class="pgNav"><button class="btn ghost sm" ${ys[i + 1] ? `data-go="st/year/${ys[i + 1]}"` : 'disabled'}>‹ ${ys[i + 1] || ''}</button><span class="cur">${y}학년도, ${l.length}문항</span><button class="btn ghost sm" ${ys[i - 1] ? `data-go="st/year/${ys[i - 1]}"` : 'disabled'}>${ys[i - 1] || ''} ›</button></div>
  ${areaBar(l)}<div class="legend">${AREAS.map(a => `<span><i style="background:${AREA_COLOR[a]}"></i>${a} ${l.filter(x => x.a === a).length}</span>`).join('')}</div>
  ${l.map(itemRow).join('')}`;
  v.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { snd('page'); go(g.dataset.go); } };
}

function stArea(v, a) {
  const linkedOnly = a === '서브노트';
  setTitle(linkedOnly ? '서브노트와 이어진 기출' : a + ' 기출');
  const f = store.get('stAreaType', '');
  let l = ST.items.filter(x => linkedOnly ? refNodes(x.k).length : x.a === a);
  const types = [...new Set(l.map(x => x.t))].filter(Boolean);
  if (f && types.includes(f)) l = l.filter(x => x.t === f);
  l.sort((p, q) => q.y - p.y);
  v.innerHTML = `<div class="tabs2">${[...AREAS, '서브노트'].map(x => `<button class="chip${x === a ? ' on' : ''}" data-go="st/area/${encodeURIComponent(x)}" style="--c:${AREA_COLOR[x] || '#15803d'}">${x === '서브노트' ? '❖ 서브노트 연결' : x}</button>`).join('')}</div>
  <div class="row" style="flex-wrap:wrap;margin:6px 0"><span class="small">유형</span><button class="chip${!f || !types.includes(f) ? ' on' : ''}" data-t="">전체</button>${types.map(t => `<button class="chip${t === f ? ' on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <div class="small" style="margin:4px 2px">${l.length}문항, 새 학년도부터</div>
  ${l.map(itemRow).join('') || '<div class="empty">해당 문항이 없습니다.</div>'}`;
  v.onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { store.set('stAreaType', t.dataset.t); snd('tap'); return render(); }
    const g = e.target.closest('[data-go]'); if (g) { snd('tap'); go(g.dataset.go); }
  };
}

function stPage(v, p) {
  p = Math.max(1, Math.min(ST.total, p || 1));
  setTitle(`기출통계 ${p}/${ST.total}쪽`);
  const prev = p > 1 ? p - 1 : 0, next = p < ST.total ? p + 1 : 0;
  store.set('stPos', p);
  v.innerHTML = `<div class="small">${pageLoc(p)}</div>
  <div class="pgNav"><button class="btn ghost sm" ${prev ? `data-go="st/page/${prev}"` : 'disabled'}>‹ 이전</button><span class="cur">${p}/${ST.total}</span>
    <button class="btn ghost sm" id="zo">－</button><button class="btn ghost sm" id="zi">＋</button><button class="btn ghost sm" ${next ? `data-go="st/page/${next}"` : 'disabled'}>다음 ›</button></div>
  ${stHas(p) ? `<div class="pageView" id="pv">${asImg(stImg(p), '기출 통계와 진단서 ' + p + '쪽')}</div>` : `<div class="card" id="pv" style="text-align:center"><div class="small">이 샘플에는 ${ST.pages ? ST.pages[0] + '~' + ST.pages[1] : ''}쪽만 들어 있습니다.</div></div>`}
  <div class="row" style="margin:8px 0"><button class="btn ghost sm" id="bmPg">${bmsAll().some(x => x.st === p) ? '🔖 책갈피 빼기' : '🔖 이 쪽 책갈피'}</button><input class="field" id="jump" type="number" min="1" max="${ST.total}" placeholder="쪽 번호로 이동" style="width:150px"></div>
  ${memoZoneHtml('st', `st@${p}`, `통계 ${p}쪽에`)}`;
  let z = 1; const pv = $('#pv');
  const zoom = d => { z = Math.min(3, Math.max(1, z + d)); pv.style.setProperty('--z', z); snd('tap'); };
  bindMemos(v);
  v.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) { snd('page'); return go(g.dataset.go); }
    if (e.target.id === 'zi') zoom(.5); if (e.target.id === 'zo') zoom(-.5);
    if (e.target.id === 'bmPg') {
      const l = bmsAll(), w = secOfPage(p), had = l.some(x => x.st === p);
      store.set('bms', had ? l.filter(x => x.st !== p) : [{ id: 'b' + Date.now(), st: p, text: `통계 ${p}쪽, ${w?.s?.title || w?.c.title || ''}`, at: Date.now() }, ...l]);
      e.target.textContent = had ? '🔖 이 쪽 책갈피' : '🔖 책갈피 빼기'; snd('pop'); toast(had ? '이 쪽 책갈피를 뺐습니다.' : '🔖 통계 쪽을 책갈피했습니다.');
    }
  };
  const jump = el => { if (+el.value) go('st/page/' + Math.max(1, Math.min(ST.total, Math.round(+el.value)))); };
  v.onchange = e => { if (e.target.id === 'jump') jump(e.target); };
  onEnter(v, t => t.id === 'jump', jump);
  pv.addEventListener('dblclick', () => zoom(z > 1 ? -2 : 1));
  let sx = 0, sy = 0, multi = false; pv.addEventListener('touchstart', e => { multi = e.touches.length > 1; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  pv.addEventListener('touchend', e => { if (z > 1 || multi || e.touches.length || pinched()) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { const t = dx < 0 ? next : prev; t && (snd('page'), go('st/page/' + t)); } });
}

// 두 손가락으로 화면을 키워 둔 상태 (이때 옆으로 미는 것은 쪽 넘기기가 아니라 화면 옮기기)
const pinched = () => (window.visualViewport?.scale || 1) > 1.05;

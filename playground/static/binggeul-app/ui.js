/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 글자 화면: 시작 · 진행(위: 꿀·단계, 아래: 새 친구·합동 게이지) · 멈춤 · 끝 · 따라 보기.
// 그림은 CSS 와 SVG 만 씀(이모지 없음). 판을 버리는 단추(다시·나가기)는 두 번 눌러야 한다.
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1.6"/><rect x="14" y="4" width="5" height="16" rx="1.6"/></svg>',
  son: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  soff: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  pot: '<svg viewBox="0 0 32 32"><path d="M8 11h16c3 3 4.5 6.5 4.5 10 0 5-4.5 8-12.500 8S3.500 26 3.500 21c0-3.500 1.500-7 4.500-10z" fill="#c9793a"/><path d="M8.5 11h15c1.200 1.300 2.200 2.700 2.900 4.200-3 2.300-6.600 1-9.400 2.600-3 1.700-7.200.6-10.900-2.200.6-1.700 1.400-3.200 2.400-4.600z" fill="#f6b21b"/><rect x="7" y="6.500" width="18" height="5" rx="2.500" fill="#e2a15e"/><path d="M12 13.500c0 2 .2 3.600-1 4.600" fill="none" stroke="#fff3c4" stroke-width="1.600" stroke-linecap="round" opacity=".8"/></svg>',
  hand: '<svg viewBox="0 0 48 48"><path d="M19 6.500a3.500 3.500 0 0 1 7 0V22l9.500 2.200a5 5 0 0 1 3.800 5.700l-1.500 8.600A6 6 0 0 1 31.900 43H22a6 6 0 0 1-4.700-2.300L9 30.200a3.300 3.300 0 0 1 4.800-4.500L19 30z" fill="#fff7e6" stroke="#3a2416" stroke-width="2.500" stroke-linejoin="round"/></svg>',
};
const KST = () => { const d = new Date(Date.now() + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const stg = (n, endless) => (!endless && n > 30 ? '완주' : `${n}단계`), stOf = x => (x.stage != null ? x.stage : Math.floor((x.score || 0) / 100000));
const mmss = s => `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`;

export function makeUI() {
  const root = document.getElementById('ui'), cbs = {}, $ = id => document.getElementById(id);
  const emit = (n, a) => (cbs[n] || []).forEach(f => f(a));
  const UI = { on: (n, f) => { (cbs[n] = cbs[n] || []).push(f); } };
  let icons = {}, KINDS = {}, ghost = null, kind = 'day';
  UI.setIcons = (i, k) => { icons = i; KINDS = k; };
  UI.setGhost = g => { ghost = g || null; for (const b of root.querySelectorAll('[data-act=watch]')) { b.hidden = !ghost; if (ghost) b.firstElementChild.textContent = ghost.me ? '내 최고 판 다시 보기' : '1위 따라 보기'; } };

  root.innerHTML = `
<section id="s-title" class="scr" hidden>
  <header class="logo"><h1>빙글 탑</h1><p>꿀단지 수비전</p></header>
  <div class="card tcard">
    <p class="pitch">층을 <b>쓸어 돌려</b> 같은 색 동물을 <b>한 줄</b>로 세우면 합동 공격!</p>
    <button class="btn big" data-act="start" data-kind="day"><span>오늘의 탑 시작</span><small id="t-day"></small></button>
    <div class="row2">
      <button class="btn sub" data-act="start" data-kind="week"><span>주간 리그</span><small id="t-week"></small></button>
      <button class="btn sub" data-act="start" data-kind="endless"><span>끝없는 탑</span><small>30단계 너머까지</small></button>
    </div>
    <div class="trank" id="t-rank"></div>
    <button class="btn line" data-act="watch" hidden><span>1위 따라 보기</span></button>
  </div>
</section>
<section id="s-hud" class="scr" hidden>
  <div class="top">
    <div class="chip honey" id="h-honey">${IC.pot}<b>10</b></div>
    <div class="chip stage"><b id="h-wave">1</b><span id="h-last">/30단계</span><i id="h-mode"></i></div>
    <div class="btns">
      <button class="ib" data-act="mute" id="h-mute" aria-label="소리 끄기">${IC.son}</button>
      <button class="ib play-only" data-act="pause" aria-label="잠깐 멈춤">${IC.pause}</button>
      <button class="ib txt watch-only" data-act="speed" id="w-speed">2배</button>
      <button class="ib txt watch-only" data-act="home">나가기</button>
    </div>
  </div>
  <div class="mid">
    <div class="boss" id="h-boss" hidden><span></span><div class="bar"><i></i></div><em></em></div>
    <div class="pace" id="h-pace" hidden></div>
    <div class="who watch-only" id="w-who"></div>
  </div>
  <div class="bottom">
    <div class="tray play-only" id="h-tray"></div>
    <div class="gauge" id="h-gauge"><i></i><span>합동 게이지</span></div>
  </div>
</section>
<section id="s-over" class="scr dim" hidden>
  <div class="card ocard">
    <h2 id="o-title"></h2><p class="osub" id="o-sub"></p>
    <div class="stats" id="o-stats"></div>
    <div class="orank" id="o-rank"></div>
    <button class="btn big" data-act="retry"><span>다시 도전</span></button>
    <div class="row2"><button class="btn sub" data-act="watch" hidden><span>1위 따라 보기</span></button><button class="btn sub" data-act="home"><span>처음으로</span></button></div>
    <p class="onote" id="o-note"></p>
  </div>
</section>
<section id="s-pause" class="scr dim" hidden>
  <div class="card pcard"><h2>잠깐 멈춤</h2>
    <button class="btn big" data-act="resume"><span>계속하기</span></button>
    <div class="row2"><button class="btn sub" data-act="retry" data-twice="1"><span>처음부터 다시</span></button><button class="btn sub" data-act="home" data-twice="1"><span>나가기</span></button></div>
    <p class="onote">PC는 1·2·3으로 층을 고르고 ← → 로 돌려요. 마우스 휠도 돼요.</p>
  </div>
</section>
<div id="banner" hidden><b></b><span></span></div>
<div id="combo" hidden><b></b><span></span></div>
<div id="toasts"></div>
<div id="hint" hidden><div class="hbub"></div><div class="hhand">${IC.hand}</div></div>
<div id="hurt"></div>`;

  // 단추: 판을 버리는 단추는 2초 안에 한 번 더 눌러야 함
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.twice) {
      const sp = b.firstElementChild;
      if (!b._armed) { b._armed = true; b._txt = sp.textContent; sp.textContent = '한 번 더!'; b.classList.add('armed'); b._tm = setTimeout(() => { b._armed = false; sp.textContent = b._txt; b.classList.remove('armed'); }, 2000); return; }
      clearTimeout(b._tm); b._armed = false; sp.textContent = b._txt; b.classList.remove('armed');
    }
    if (act === 'start') emit('start', b.dataset.kind);
    else if (act === 'watch') { if (ghost) emit('watch', ghost); }
    else emit(act);
  });
  const scr = ['s-title', 's-hud', 's-over', 's-pause'];
  const only = id => { for (const s of scr) $(s).hidden = s !== id; };
  let last = {};
  UI.show = (name, d = {}) => {
    last = {};
    if (name === 'title') { only('s-title'); }
    else if (name === 'hud' || name === 'watch') {
      only('s-hud'); const el = $('s-hud'); el.classList.toggle('watch', name === 'watch'); kind = d.kind || kind;
      if (name === 'watch') { $('w-who').textContent = `${d.nick || '1위'} 님의 판을 따라 보는 중`; UI.speed(d.speed || 2); $('h-mode').textContent = ''; $('h-last').textContent = '단계'; }
      else {
        $('h-last').textContent = d.last ? `/${d.last}단계` : '단계';
        $('h-mode').textContent = d.kind === 'week' && d.mod ? d.mod.name : d.kind === 'endless' ? '끝없는 탑' : d.kind === 'free' ? '연습' : '오늘의 탑';
      }
      $('h-boss').hidden = true; $('h-pace').hidden = true; $('h-tray').innerHTML = '';
    }
    for (const id of ['banner', 'combo', 'hint']) $(id).hidden = true;
  };
  UI.pause = on => { $('s-pause').hidden = !on; };
  UI.muted = m => { const b = $('h-mute'); b.innerHTML = m ? IC.soff : IC.son; b.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); b.classList.toggle('off', !!m); };
  UI.speed = n => { $('w-speed').textContent = `${n}배`; };

  // 진행 화면: 값이 바뀔 때만 손댐
  const setT = (k, id, v) => { if (last[k] !== v) { last[k] = v; $(id).textContent = v; } };
  UI.hud = G => {
    if (last.honey !== G.honey) { last.honey = G.honey; $('h-honey').lastElementChild.textContent = G.honey; $('h-honey').classList.toggle('low', G.honey <= 3); }
    setT('wave', 'h-wave', Math.max(1, G.wave));
    const g = Math.min(1, G.gauge), pct = Math.round(g * 50) * 2, full = g >= 1;
    if (last.pct !== pct) { last.pct = pct; $('h-gauge').firstElementChild.style.width = pct + '%'; }
    if (last.full !== full) { last.full = full; const el = $('h-gauge'); el.classList.toggle('full', full); el.lastElementChild.textContent = full ? '합동 준비! 줄을 맞추는 순간 터져요' : '합동 게이지'; }
    const more = G.arriveI < G.arrive.length, wait = more && G.hand.length < G.handMax ? Math.max(0, Math.ceil(G.nextGiftAt - G.t)) : -1;
    const key = G.hand.join(',') + '|' + (G.hand.length ? '' : wait);
    if (last.tray !== key) {
      last.tray = key; const el = $('h-tray');
      if (!G.hand.length) el.innerHTML = wait >= 0 ? `<span class="tnext">새 친구 ${wait}초 뒤</span>` : '';
      else el.innerHTML = G.hand.map((c, i) => `<div class="ani${i ? '' : ' first'}" style="--c:#${(KINDS[c] ? KINDS[c].color : 0x999999).toString(16).padStart(6, '0')}">${icons[c] ? `<img src="${icons[c]}" alt="">` : ''}</div>`).join('') + '<span class="ttip">빈 자리를 톡!</span>';
    }
  };
  UI.boss = b => {
    const el = $('h-boss'); if (!b) { if (!el.hidden) el.hidden = true; last.boss = null; return; }
    el.hidden = false; const key = b.name + '|' + (b.weak || '');
    if (last.boss !== key) { last.boss = key; el.firstElementChild.textContent = b.name; el.lastElementChild.textContent = b.weak && KINDS[b.weak] ? `약점: ${KINDS[b.weak].name}` : ''; el.lastElementChild.style.color = b.weak && KINDS[b.weak] ? '#' + KINDS[b.weak].light.toString(16).padStart(6, '0') : ''; }
    const p = Math.round(b.f * 100); if (last.bossP !== p) { last.bossP = p; el.children[1].firstElementChild.style.width = p + '%'; }
  };
  UI.pace = p => {
    const el = $('h-pace'); if (!p) { el.hidden = true; return; }
    const key = p.his + '|' + p.me + '|' + p.over; if (last.pace === key) return; last.pace = key; el.hidden = false;
    const d = p.me - p.his;
    el.innerHTML = `<span>${esc(p.nick)} ${p.win ? '완주' : p.his + '단계' + (p.over ? '에서 끝' : '')}</span><b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? `${d}단계 앞서요` : d < 0 ? `${-d}단계 뒤져요` : '나란히 가요'}</b>`;
  };

  // 잠깐 뜨는 것들
  const flash = (el, ms) => { el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms); };
  UI.banner = (t, s) => { const el = $('banner'); el.firstElementChild.textContent = t; el.lastElementChild.textContent = s || ''; flash(el, 1900); };
  UI.combo = (n, c, hits) => { const el = $('combo'); el.firstElementChild.textContent = n >= 3 ? '큰 합동!' : '합동!'; el.lastElementChild.textContent = hits ? `${hits}마리 맞음` : '빗나갔어요'; el.style.setProperty('--c', '#' + ((KINDS[c] && KINDS[c].light) || 0xffd34a).toString(16).padStart(6, '0')); el.classList.toggle('big', n >= 3); flash(el, 1100); };
  const tcount = {};
  UI.toast = (text, cls = '', max = 0) => {
    if (max) { tcount[text] = (tcount[text] || 0) + 1; if (tcount[text] > max) return; }
    const box = $('toasts'); if (box.lastElementChild && box.lastElementChild.textContent === text) return;
    while (box.children.length >= 2) box.firstElementChild.remove();
    const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = text; box.appendChild(t); setTimeout(() => t.remove(), 2300);
  };
  UI.hurt = () => { const el = $('hurt'); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); const h = $('h-honey'); h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); };
  // 길잡이: 말풍선 + (쓸기: from→to 를 오가는 손 / 톡: at 에서 콕콕 누르는 손)
  UI.hint = d => {
    const el = $('hint'); if (!d) { el.hidden = true; last.hint = null; return; }
    const p = d.from || d.at, key = d.text + '|' + (p ? Math.round(p.x / 4) + ',' + Math.round(p.y / 4) : '') + '|' + (d.to ? Math.round(d.to.x / 4) + ',' + Math.round(d.to.y / 4) : '');
    if (last.hint === key) return; last.hint = key; el.hidden = false;
    const bub = el.firstElementChild, hand = el.lastElementChild; bub.textContent = d.text;
    if (p) {
      hand.hidden = false; hand.className = 'hhand ' + (d.to ? 'swipe' : 'tap');
      hand.style.left = p.x + 'px'; hand.style.top = p.y + 'px';
      hand.style.setProperty('--dx', (d.to ? d.to.x - p.x : 0) + 'px'); hand.style.setProperty('--dy', (d.to ? d.to.y - p.y : 0) + 'px');
      const by = Math.min(p.y, d.to ? d.to.y : p.y) - 74; bub.style.top = Math.max(96, by) + 'px';
    } else { hand.hidden = true; bub.style.top = ''; }
  };

  // 시작 화면
  UI.title = d => {
    $('t-day').textContent = `${KST()} · 모두 같은 판 · 몇 번이든`;
    $('t-week').textContent = d.weekMod ? d.weekMod.name : '';
    last.tbest = d.best || null; UI.titleRank(undefined);
  };
  const rankList = (r, n) => r.list.slice(0, n).map((x, i) => `<li class="${x.me ? 'me' : ''}"><i>${i + 1}</i><span>${esc(x.nick)}</span><b>${stg(stOf(x), kind === 'endless')}</b></li>`).join('');
  UI.titleRank = r => {
    const el = $('t-rank'), b = last.tbest, mine = b ? `<p class="mine">내 오늘 최고 <b>${stg(stOf(b))}</b></p>` : '';
    if (r && r.list && r.list.length) el.innerHTML = `<h3>오늘의 순위 <small>${r.total || r.list.length}명 도전</small></h3><ol>${rankList(r, 3)}</ol>${mine}`;
    else el.innerHTML = mine || (r === undefined ? '' : '<p class="mine">오늘은 아직 기록이 없어요. 첫 기록의 주인공이 되어 보세요.</p>');
  };
  // 끝 화면
  UI.result = (res, mine) => {
    only('s-over'); for (const id of ['banner', 'combo', 'hint']) $(id).hidden = true; $('s-pause').hidden = true;
    const all = res.win;
    kind = res.kind; const en = res.kind === 'endless';
    $('o-title').textContent = all ? '30단계 완주!' : `${res.stage}단계까지 갔어요`;
    $('o-sub').innerHTML = all ? `꿀단지를 끝까지 지켰어요. 남은 꿀 ${res.honey}` : mine && mine.isNew && mine.prev ? `<em>새 기록!</em> 지난 최고 ${stg(stOf(mine.prev), en)}` : mine && mine.best && !mine.isNew ? `내 최고는 ${stg(stOf(mine.best), en)}${stOf(mine.best) > 30 && !en ? '' : '예요'}` : mine && mine.isNew ? '<em>첫 기록!</em> 다음엔 한 단계 더' : '한 줄을 맞추는 순간이 가장 세요';
    $('o-stats').innerHTML = `<div><b>${res.combos}</b><span>합동</span></div><div><b>${res.best}</b><span>한 번에 맞힌 수</span></div><div><b>${res.kills}</b><span>막은 말랑이</span></div><div><b>${mmss(res.secs)}</b><span>버틴 시간</span></div>`;
    $('o-rank').innerHTML = res.kind === 'free' ? '' : '<p class="wait">순위 확인 중…</p>';
    $('o-note').textContent = res.kind === 'day' ? '오늘의 탑은 밤 12시에 새 판으로 바뀌어요.' : res.kind === 'week' ? '주간 리그는 월요일마다 새 조건으로 바뀌어요.' : '';
  };
  UI.rank = (r, res) => {
    const el = $('o-rank'); if (res.kind === 'free') { el.innerHTML = ''; return; }
    if (!r || !r.list || !r.list.length) { el.innerHTML = '<p class="wait">이 기기에 기록을 남겼어요. 순위는 5락실에서 프로필을 만들면 올라가요.</p>'; return; }
    const head = r.rank ? `<h3>${r.total}명 중 <b>${r.rank}위</b></h3>` : `<h3>${r.total || r.list.length}명 도전</h3>`;
    el.innerHTML = `${head}<ol>${rankList(r, 5)}</ol>`;
  };
  return UI;
}

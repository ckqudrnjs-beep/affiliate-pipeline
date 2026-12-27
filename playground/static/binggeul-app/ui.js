/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 글자 화면: 시작 · 진행(위: 꿀·단계, 아래: 새 친구·합동 게이지) · 멈춤 · 끝 · 따라 보기.
// 그림은 CSS 와 SVG 만 씀(이모지 없음). 판을 버리는 단추(다시·나가기)는 두 번 눌러야 한다.
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1.6"/><rect x="14" y="4" width="5" height="16" rx="1.6"/></svg>',
  son: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  soff: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.6"/><path d="M12 2.6v2.6M12 18.800v2.600M2.600 12h2.600M18.800 12h2.600M5.300 5.300l1.900 1.900M16.800 16.800l1.900 1.900M18.700 5.300l-1.900 1.900M7.200 16.800l-1.900 1.900" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M19.500 14.700A8.300 8.300 0 0 1 9.300 4.500a8.300 8.300 0 1 0 10.200 10.200z"/></svg>',
  pot: '<svg viewBox="0 0 32 32"><path d="M8 11h16c3 3 4.5 6.5 4.5 10 0 5-4.5 8-12.500 8S3.500 26 3.500 21c0-3.500 1.500-7 4.500-10z" fill="#c9793a"/><path d="M8.5 11h15c1.200 1.300 2.200 2.700 2.900 4.200-3 2.300-6.600 1-9.400 2.600-3 1.700-7.200.6-10.900-2.200.6-1.700 1.400-3.200 2.400-4.600z" fill="#f6b21b"/><rect x="7" y="6.500" width="18" height="5" rx="2.500" fill="#e2a15e"/><path d="M12 13.500c0 2 .2 3.600-1 4.600" fill="none" stroke="#fff3c4" stroke-width="1.600" stroke-linecap="round" opacity=".8"/></svg>',
  hand: '<svg viewBox="0 0 48 48"><path d="M19 6.500a3.500 3.500 0 0 1 7 0V22l9.500 2.200a5 5 0 0 1 3.800 5.700l-1.500 8.600A6 6 0 0 1 31.900 43H22a6 6 0 0 1-4.700-2.300L9 30.200a3.300 3.300 0 0 1 4.800-4.500L19 30z" fill="#fff7e6" stroke="#3a2416" stroke-width="2.500" stroke-linejoin="round"/></svg>',
};
const KST = () => { const d = new Date(Date.now() + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const stg = (n, endless) => (!endless && n > 30 ? '완주' : `${n}단계`), stOf = x => (x.stage != null ? x.stage : Math.floor((x.score || 0) / 100000));
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const CW = { red: '빨강', blue: '파랑', yellow: '노랑', green: '초록' };   // 색 이름(말랑이의 약한 색 = 그 색 줄)
// 합동 게이지 글자: 0 차는 중 · 1 줄을 맞춰 둠(차면 저절로 터짐) · 2 터짐 · 3·4 층을 잡고 있음 · 5 아직 시작 전 · 6 다 찼는데 새 줄이 없음
const BADGE = [[0.05, '꿀 탑', '#f6b21b'], [0.15, '금 탑', '#e8c35a'], [0.35, '은 탑', '#c9ced6'], [0.65, '나무 탑', '#c08a54'], [1.01, '돌 탑', '#a79c8e']];   // 주간 리그: 몇 % 안인가(열 명이 넘을 때만)
const PROFILE = t => `<a class="plink" href="/profile" target="_top">${t}</a>`;
const GAUGE_TXT = ['합동 게이지', '한 칸 차면 터져요', ['발사!', '크게 발사!', '가장 크게 발사!'], '잡고 있는 동안은 안 터져요', ['손을 떼면 발사!', '손을 떼면 큰 합동!', '손을 떼면 어느 색이든!'], '층을 쓸면 시작해요', ['합동 준비! 더 모으면 커져요', '큰 합동 준비! 한 칸 더?', '꽉 찼어요! 어느 색이든 통해요'], '아직! 빛에 말랑이가 없어요'];

export function makeUI() {
  const root = document.getElementById('ui'), cbs = {}, $ = id => document.getElementById(id);
  const emit = (n, a) => (cbs[n] || []).forEach(f => f(a));
  const UI = { on: (n, f) => { (cbs[n] = cbs[n] || []).push(f); } };
  let icons = {}, KINDS = {}, ghost = null, kind = 'day';
  UI.setIcons = (i, k) => { icons = i; KINDS = k; };
  UI.setGhost = g => { ghost = g || null; for (const b of root.querySelectorAll('[data-act=watch]')) { b.hidden = !ghost; if (ghost) b.firstElementChild.textContent = ghost.me ? '내 최고 판 다시 보기' : '1위 따라 보기'; } };

  root.innerHTML = `
<section id="s-title" class="scr" hidden>
  <div class="tbtns"><button class="ib" data-act="mute" aria-label="소리 끄기">${IC.son}</button><button class="ib" data-act="night" id="t-night" hidden>${IC.moon}</button></div>
  <header class="logo"><h1>빙글 탑</h1><p>꿀단지 수비전</p></header>
  <div class="card tcard">
    <p class="pitch">층을 <b>쓸어 돌려</b> 같은 색을 <b>한 줄</b>로!<br><small>색 말랑이는 <b>같은 색 줄</b>에 약해요</small></p>
    <button class="btn big" data-act="start" data-kind="day"><span>오늘의 탑 시작</span><small id="t-day"></small></button>
    <div class="row2">
      <button class="btn sub" data-act="start" data-kind="week"><span>주간 리그</span><small id="t-week"></small></button>
      <button class="btn sub" data-act="start" data-kind="endless"><span>끝없는 탑</span><small>30단계 너머까지</small></button>
    </div>
    <div class="trank" id="t-rank"></div>
    <button class="btn line" data-act="watch" hidden><span>1위 따라 보기</span></button>
  </div>
</section>
<div id="ring" hidden></div>
<section id="s-hud" class="scr" hidden>
  <div class="top">
    <div class="chip honey" id="h-honey">${IC.pot}<b>10</b><i class="thf" id="h-thief" hidden></i></div>
    <div class="chip stage"><b id="h-wave">1</b><span id="h-last">/30단계</span><i id="h-mode"></i></div>
    <div class="btns">
      <button class="ib" data-act="mute" aria-label="소리 끄기">${IC.son}</button>
      <button class="ib play-only" data-act="pause" aria-label="잠깐 멈춤">${IC.pause}</button>
      <button class="ib txt watch-only" data-act="speed" id="w-speed">2배</button>
      <button class="ib txt watch-only" data-act="home">그만</button>
    </div>
  </div>
  <div class="mid">
    <div class="boss" id="h-boss" hidden><span></span><div class="bar"><i></i></div><em></em></div>
    <div class="who watch-only" id="w-who"></div>
  </div>
  <div class="ghost play-only" id="h-ghost" hidden><b></b><canvas id="g-cv"></canvas><span></span><em></em></div>
  <div class="bottom">
    <div class="tray play-only" id="h-tray"></div>
    <div class="gauge" id="h-gauge"><i></i><s></s><s></s><span>합동 게이지</span></div>
    <div class="streak" id="h-streak" hidden><b></b><span>연속</span></div>
  </div>
</section>
<section id="s-over" class="scr dim" hidden>
  <div class="card ocard">
    <div class="ohead"><h2 id="o-title"></h2><p class="osub" id="o-sub"></p><p class="owhy" id="o-why" hidden></p><div class="stats" id="o-stats"></div></div>
    <div class="oside"><div class="orank" id="o-rank"></div><div class="oweek" id="o-week" hidden></div></div>
    <div class="ofoot"><p class="goal" id="o-goal"></p>
    <button class="btn big" data-act="retry"><span>다시 도전</span></button>
    <div class="row2"><button class="btn sub" data-act="watch" hidden><span>1위 따라 보기</span></button><button class="btn sub" data-act="home"><span>처음으로</span></button></div>
    <a class="olink" id="o-other" target="_top" hidden></a>
    <p class="onote" id="o-note"></p></div>
  </div>
</section>
<section id="s-pause" class="scr dim" hidden>
  <div class="card pcard"><h2>잠깐 멈춤</h2>
    <button class="btn big" data-act="resume"><span>계속하기</span></button>
    <div class="row2"><button class="btn sub" data-act="retry" data-twice="1"><span>처음부터 다시</span></button><button class="btn sub" data-act="home" data-twice="1"><span>나가기</span></button></div>
    <div class="row2 tg"><button class="btn sub" data-act="mus" id="p-mus"><span>음악 켜짐</span></button><button class="btn sub" data-act="mute" id="p-mute"><span>소리 켜짐</span></button></div>
    <p class="onote">게이지는 세 칸까지 모여요. 많이 모을수록 합동이 넓고 세져요. 꿀 도둑은 달아나기 전에 잡으면 꿀이 돌아와요.<span class="pconly"><br>1·2·3으로 층 고르기, ← → 로 돌리기, Q·E로 겨눌 줄 옮기기, 스페이스를 누르고 있으면 잡고 있기. 마우스 휠도 돼요.</span></p>
  </div>
</section>
<div id="next" class="play-only" hidden><span>다음</span><div></div></div>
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
    last = {}; UI.pause(false);   // 멈춤 화면에서 바로 새 판·첫 화면으로 가도 글자를 숨긴 채 남지 않게
    if (name === 'title') { only('s-title'); }
    else if (name === 'hud' || name === 'watch') {
      only('s-hud'); const el = $('s-hud'); el.classList.toggle('watch', name === 'watch'); kind = d.kind || kind;
      if (name === 'watch') { $('w-who').textContent = `${d.nick || '1위'} 님의 판을 따라 보는 중`; UI.speed(d.speed || 2); $('h-mode').textContent = ''; $('h-last').textContent = '단계'; }
      else {
        $('h-last').textContent = d.last ? `/${d.last}단계` : '단계';
        $('h-mode').textContent = d.kind === 'week' && d.mod ? d.mod.name : d.kind === 'endless' ? '끝없는 탑' : d.kind === 'free' ? '연습' : '오늘의 탑';
      }
      $('h-boss').hidden = true; UI.ghost(null); $('h-streak').hidden = true; $('h-tray').innerHTML = '';
    }
    for (const id of ['banner', 'combo', 'hint']) $(id).hidden = true;
  };
  UI.pause = on => { $('s-pause').hidden = !on; document.body.classList.toggle('paused', !!on); };
  UI.muted = m => {
    for (const b of root.querySelectorAll('.ib[data-act=mute]')) { b.innerHTML = m ? IC.soff : IC.son; b.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); b.classList.toggle('off', !!m); }
    tgl('p-mute', !m, '소리'); $('p-mus').disabled = !!m;
  };
  const tgl = (id, on, name) => { const b = $(id); b.firstElementChild.textContent = `${name} ${on ? '켜짐' : '꺼짐'}`; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', !!on); };
  UI.musicOn = on => tgl('p-mus', on, '음악');
  // 첫 화면의 낮·밤 바꾸기(완주한 사람만 보임). on = 지금 밤
  UI.night = on => { const b = $('t-night'); b.innerHTML = on ? IC.sun : IC.moon; b.setAttribute('aria-label', on ? '낮 탑으로 바꾸기' : '밤 탑으로 바꾸기'); };
  UI.speed = n => { $('w-speed').textContent = `${n}배`; };

  // 진행 화면: 값이 바뀔 때만 손댐
  const setT = (k, id, v) => { if (last[k] !== v) { last[k] = v; $(id).textContent = v; } };
  UI.hud = (G, s = {}) => {
    if (last.honey !== G.honey) { last.honey = G.honey; $('h-honey').querySelector('b').textContent = G.honey; $('h-honey').classList.toggle('low', G.honey <= 3); }
    setT('wave', 'h-wave', Math.max(1, G.wave));
    let thief = 0; for (const m of G.mobs) if (!m.dead && m.carry) thief += m.carry;
    if (last.thief !== thief) { last.thief = thief; const el = $('h-thief'); el.hidden = !thief; el.textContent = `뺏긴 꿀 ${thief}`; }
    const g = Math.max(0, Math.min(3, G.gauge)), pct = Math.round(g * 50) / 1.5, full = g >= 1, lv = full ? s.lv || 1 : 0;
    if (last.pct !== pct) { last.pct = pct; $('h-gauge').firstElementChild.style.width = pct.toFixed(1) + '%'; }
    const gs = s.wait ? 5 : s.fire && s.cold && full ? 7 : s.fire ? (s.hold ? (full ? 4 : 3) : full ? 2 : 1) : full ? 6 : 0, gk = gs * 10 + lv;
    if (last.gs !== gk) { last.gs = gk; const el = $('h-gauge'), T = GAUGE_TXT[gs]; el.classList.toggle('full', full && gs !== 5); el.classList.toggle('arm', gs === 1 || gs === 3); el.classList.toggle('hold', gs === 4); el.classList.toggle('cold', gs === 7); for (const q of [1, 2, 3]) el.classList.toggle('l' + q, lv === q); el.lastElementChild.textContent = Array.isArray(T) ? T[lv - 1] : T; }
    const more = G.arriveI < G.arrive.length, wait = more && G.hand.length < G.handMax ? Math.max(0, Math.ceil(G.nextGiftAt - G.t)) : -1;
    const key = G.hand.join(',') + '|' + (G.hand.length ? '' : wait);
    if (last.tray !== key) {
      last.tray = key; const el = $('h-tray');
      if (!G.hand.length) el.innerHTML = wait >= 0 ? `<span class="tnext">새 친구 ${wait}초 뒤</span>` : '';
      else el.innerHTML = G.hand.map((c, i) => `<div class="ani${i ? '' : ' first'}" style="--c:#${(KINDS[c] ? KINDS[c].color : 0x999999).toString(16).padStart(6, '0')}">${icons[c] ? `<img src="${icons[c]}" alt="">` : ''}</div>`).join('') + '<span class="ttip">빈 자리를 톡!</span>';
    }
  };
  // '다음 떼' 두 개(오른쪽 아래): 어떤 말랑이가 무슨 색으로 오는지 미리 보고 줄을 준비
  const jt = t => ({ fickle: 'color', boss2b: 'boss' })[t] || t, tint = c => (KINDS[c] ? '#' + KINDS[c].color.toString(16).padStart(6, '0') : '');
  // 말랑이 얼굴: 배경 없이 몸 모양대로 오려 둔 크림색 사진에 떼 색을 곱해 입힘(색마다 한 번만 만들어 둠)
  // 하늘색 나무 방패는 몸 색을 곱하면 검은 구멍처럼 보여, 크림색보다 푸른 곳은 원래 색으로 되돌림
  const keep = (src, v, x) => { const a = src.getContext('2d').getImageData(0, 0, v.width, v.height).data, o = x.getImageData(0, 0, v.width, v.height), d = o.data; for (let i = 0; i < d.length; i += 4) if (a[i + 3] > 20 && a[i + 2] > a[i] + 6) { d[i] = a[i]; d[i + 1] = a[i + 1]; d[i + 2] = a[i + 2]; } x.putImageData(o, 0, 0); };
  // 나무 방패는 테와 별까지 통째로 원래 색: 하늘색 널이 있는 네모를 찾아 그 둘레 동그라미 안을 되돌림
  const shieldKeep = (src, v, x) => { const w = v.width, a = src.getContext('2d').getImageData(0, 0, w, v.height).data, o = x.getImageData(0, 0, w, v.height), d = o.data; let l = 1e9, r = -1, t = 1e9, b = -1; for (let i = 0; i < d.length; i += 4) if (a[i + 3] > 20 && a[i + 2] > a[i] + 25) { const X = i / 4 % w, Y = i / 4 / w | 0; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); } if (r < l) return; const cx = (l + r) / 2, cy = (t + b) / 2, rx = (r - l) / 2 * 1.16, ry = (b - t) / 2 * 1.16; for (let i = 0; i < d.length; i += 4) { const X = (i / 4 % w - cx) / rx, Y = ((i / 4 / w | 0) - cy) / ry; if (X * X + Y * Y < 1) { d[i] = a[i]; d[i + 1] = a[i + 1]; d[i + 2] = a[i + 2]; } } x.putImageData(o, 0, 0); };
  const jcache = {}, jelly = (t, c) => {
    const src = icons['j_' + t], h = tint(c); if (!src) return ''; const key = t + h; if (jcache[key]) return jcache[key];
    if (h) { const v = document.createElement('canvas'); v.width = src.width; v.height = src.height; const x = v.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = h; x.fillRect(0, 0, v.width, v.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); (t === 'shield' ? shieldKeep : keep)(src, v, x); return jcache[key] = v.toDataURL(); }
    return jcache[key] = src.toDataURL();
  };
  UI.next = L => {
    const el = $('next'); if (!L || !L.length || $('s-hud').hidden) { if (!el.hidden) el.hidden = true; last.next = null; return; }
    const key = L.map(x => x.type + x.color + x.n).join('|'); if (el.hidden) el.hidden = false;
    if (last.next !== key) { last.next = key; el.lastElementChild.innerHTML = L.map(x => `<i class="${x.boss ? 'king' : ''}"><img src="${jelly(jt(x.type), x.type !== 'fickle' ? x.color : '')}" alt=""></i>`).join(''); }
  };
  UI.trayMute = on => { if (last.mute !== on) { last.mute = on; $('h-tray').classList.toggle('mute', on); } };   // 길잡이 첫 걸음: 한 번에 하나만 시키려고 손 칸을 잠깐 숨김
  UI.boss = b => {
    const el = $('h-boss'); if (!b) { if (!el.hidden) el.hidden = true; last.boss = null; return; }
    el.hidden = false; const key = b.name + '|' + (b.weak || '') + '|' + (b.twin || '');
    if (last.boss !== key) {
      last.boss = key; el.firstElementChild.textContent = b.name; const em = el.lastElementChild;
      em.textContent = b.weak && CW[b.weak] ? `${CW[b.weak]} 줄에 약해요` : b.twin ? `갈라지면 ${CW[b.twin[0]]}·${CW[b.twin[1]]}` : '모든 줄이 통해요';
      em.style.color = b.weak && KINDS[b.weak] ? '#' + KINDS[b.weak].light.toString(16).padStart(6, '0') : '';
    }
    const p = Math.round(b.f * 100); if (last.bossP !== p) { last.bossP = p; el.children[1].firstElementChild.style.width = p + '%'; }
  };
  // 옆 작은 탑(1위 또는 내 최고의 같은 시각). 그림은 mini.js, 여기서는 이름과 차이만
  UI.ghost = p => {
    const el = $('h-ghost'); $('s-hud').classList.toggle('gh', !!p); if (!p) { el.hidden = true; last.ghost = null; return; }
    const d = p.dStage, mine = p.me ? '내 최고' : `${p.rank}위 ${p.nick}`;
    const txt = p.win ? '30단계 완주' : `${p.stage}단계${p.over ? '에서 끝' : ''} · 꿀 ${p.honey}`;
    const cmp = p.beat ? (p.me ? '새 기록 가는 중!' : `${p.rank}위를 넘었어요!`) : p.over && d <= 0 ? '' : d ? `${Math.abs(d)}단계 ${d > 0 ? '앞서요' : '뒤져요'}` : p.dScore ? `${Math.abs(p.dScore)}점 ${p.dScore > 0 ? '앞서요' : '뒤져요'}` : '나란히 가요';
    const key = mine + txt + cmp; if (last.ghost === key) return; last.ghost = key; el.hidden = false;
    el.children[0].textContent = mine; el.children[2].textContent = txt; const em = el.children[3]; em.textContent = cmp;
    em.className = p.beat ? 'best' : (d || p.dScore) > 0 ? 'up' : (d || p.dScore) < 0 ? 'dn' : '';
  };
  // 연속 합동: 셋 이상 제대로 맞힌 합동이 이어진 수. 2부터 보이고, 끊기면 흔들리고 사라짐
  UI.streak = (n, was) => {
    const el = $('h-streak'); clearTimeout(el._t);
    if (n >= 2) { el.hidden = false; el.firstElementChild.textContent = n; el.lastElementChild.textContent = '연속'; el.classList.remove('off'); el.classList.toggle('hot', n >= 6); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); if (n === 6 || (n >= 10 && n % 5 === 0)) UI.toast(n === 6 ? '6연속! 게이지가 가장 빨리 차요' : `${n}연속!`, 'gold'); }
    else if (was >= 2) { el.classList.remove('go', 'hot'); void el.offsetWidth; el.classList.add('off'); el.lastElementChild.textContent = '끊김'; el._t = setTimeout(() => { el.hidden = true; }, 700); }
    else el.hidden = true;
  };
  UI.honey = () => { const h = $('h-honey'); h.classList.remove('gain'); void h.offsetWidth; h.classList.add('gain'); };

  // 잠깐 뜨는 것들
  const flash = (el, ms) => { el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms); };
  let kingT = 0;
  // 큰 글자가 뜨는 동안 옆 작은 탑을 잠깐 비켜 준다(글자와 겹치지 않게)
  let comboT = 0, hushT = 0; const hush = ms => { $('s-hud').classList.add('hush'); clearTimeout(hushT); hushT = setTimeout(() => $('s-hud').classList.remove('hush'), ms); };
  UI.ring = p => { const el = $('ring'); el.hidden = !p; if (p) { $('banner').hidden = true; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; } };
  UI.king = (t, s) => { const el = $('banner'); el.firstElementChild.textContent = t; el.lastElementChild.textContent = s || ''; el.classList.remove('low'); el.classList.add('king'); $('combo').hidden = true; $('toasts').innerHTML = ''; flash(el, 1900); hush(1900); kingT = performance.now(); };
  let banT = 0;
  UI.banner = (t, s, late, cls = '') => { clearTimeout(banT); if (performance.now() - kingT < 1500) return; if (!late && !$('combo').hidden && performance.now() - comboT < 800) { banT = setTimeout(() => { if (cls !== 'low' || !last.honey) UI.banner(t, s, 1, cls); }, 700); return; } /* 늦춰 둔 '꿀단지가 비었어요'는 그사이 되찾았으면 안 띄움 */ const el = $('banner'); el.classList.remove('king'); el.classList.toggle('low', cls === 'low'); el.firstElementChild.textContent = t; el.lastElementChild.textContent = s || ''; flash(el, 1900); hush(1700); };
  // 합동 한 방의 결과: 몇 마리 맞았나, 색이 맞았나(딱 맞는 색 / 튕김)
  UI.combo = e => {
    if (performance.now() - kingT < 1200) return; comboT = performance.now(); $('banner').hidden = true;
    const el = $('combo'), hits = e.hits || 0, good = e.good || 0, bad = e.bad || 0, kills = e.kills || 0;
    const miss = hits <= bad;   // 규칙(sim.js 의 G.whiff)과 같은 기준: 제대로 맞은 말랑이가 하나도 없을 때만 헛방
    el.firstElementChild.textContent = !hits ? '빗나갔다!' : miss ? '튕겼다!' : ['', '합동!', '큰 합동!', '가장 큰 합동!'][e.lv || 1];
    el.lastElementChild.textContent = miss ? (e.lv >= 3 ? '모은 게이지가 반 칸만 남았어요' : e.lv >= 2 ? '모은 게이지를 다 썼어요' : !hits ? '말랑이가 빛에 들어왔을 때 터뜨려요' : '색 말랑이는 같은 색 줄로') : kills >= 3 ? `${kills}마리 한 방!` : good >= 2 && !bad ? `딱 맞는 색! ${hits}마리` : bad ? `${hits - bad}마리 맞고 ${bad}마리 튕김` : `${hits}마리 맞음`;
    el.style.setProperty('--c', '#' + ((KINDS[e.color] && KINDS[e.color].light) || 0xffd34a).toString(16).padStart(6, '0')); el.classList.toggle('big', e.lv >= 2 && !miss); el.classList.toggle('miss', miss); flash(el, 1100); if (e.lv >= 2) hush(1100);
  };
  const tcount = {};
  UI.toast = (text, cls = '', max = 0) => {
    if (performance.now() - kingT < 1300) return;
    if (max) { tcount[text] = (tcount[text] || 0) + 1; if (tcount[text] > max) return; }
    const box = $('toasts'); if (box.lastElementChild && box.lastElementChild.textContent === text) return;
    while (box.children.length >= (innerWidth > innerHeight ? 1 : 2)) box.firstElementChild.remove();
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
    } else hand.hidden = true;
  };

  // 시작 화면
  UI.title = d => {
    $('t-day').textContent = `${KST()} · 모두 같은 판 · 몇 번이든`;
    $('t-week').textContent = d.weekMod ? '이번 주: ' + d.weekMod.name : '';
    $('t-night').hidden = !(d.ever > 30); last.tbest = d.best || null; last.tever = d.ever || 0; UI.titleRank(undefined);
  };
  const rankList = (r, n, en = kind === 'endless') => r.list.slice(0, n).map((x, i) => `<li class="${x.me ? 'me' : ''}"><i>${i + 1}</i><span>${esc(x.nick)}</span><b>${stg(stOf(x), en)}</b></li>`).join('');
  UI.titleRank = r => {
    const el = $('t-rank'), b = last.tbest, ev = last.tever > (b ? stOf(b) : 0) ? `지금까지 최고 <b>${stg(last.tever)}</b>` : '';
    const mine = b || ev ? `<p class="mine">${b ? `내 오늘 최고 <b>${stg(stOf(b))}</b>` : ''}${b && ev ? ' · ' : ''}${ev}</p>` : '';
    if (r && r.list && r.list.length) el.innerHTML = `<h3>오늘의 순위 <small>${r.total || r.list.length}명 도전</small></h3><ol>${rankList(r, innerHeight > innerWidth ? 1 : 3, false)}</ol>${mine}`;   // 세로 화면은 1위 한 줄만(뒤의 살아 있는 탑이 보이게)
    else if (r === undefined || !r) el.innerHTML = mine;          // 아직 받는 중이거나 못 받음: 없는 척하지 않고 내 기록만
    else el.innerHTML = (r.off ? '' : '<p class="mine">오늘 순위는 비어 있어요. 첫 기록의 주인이 되어 보세요!</p>') + mine;
  };
  // 끝 화면
  const goalOf = (res, rival, rank = 1) => {   // rank = 견주는 상대(옆 작은 탑의 주인)의 등수
    const st = res.stage, up = rival ? Math.floor(rival / 100000) - st : 0;
    if (res.win) return '다음엔 꿀을 더 남겨 볼까요? 남은 꿀이 점수예요';
    if (up >= 1 && up <= 3) return `${rank}위까지 <b>${up}단계</b> 남았어요`;
    if (rival && up === 0 && rival > res.score) return `${rank}위와 같은 단계! <b>${rival - res.score}점</b>만 더`;
    if (st <= 10) return st === 10 ? '왕을 막으면 <b>보라 부엉이</b>가 와요' : `<b>${10 - st}단계</b> 더 가면 큰 왕, 막으면 보라 부엉이가 와요`;
    if (st <= 20) return st === 20 ? '쌍둥이 왕을 막으면 <b>분홍 토끼</b>가 와요' : `<b>${20 - st}단계</b> 더 가면 쌍둥이 왕, 막으면 분홍 토끼가 와요`;
    if (st <= 30) return st === 30 ? '무지개 왕만 막으면 <b>완주</b>예요' : `<b>${30 - st}단계</b> 더 가면 마지막 무지개 왕이에요`;
    return '';
  };
  UI.result = (res, mine, x = {}) => {
    only('s-over'); clearTimeout(banT); for (const id of ['banner', 'combo', 'hint']) $(id).hidden = true; UI.pause(false); $('toasts').innerHTML = '';
    const all = res.win; kind = res.kind; const en = res.kind === 'endless', p = mine && mine.prev;
    $('s-over').classList.toggle('win', !!all); $('s-over').classList.toggle('solo', res.kind === 'free'); $('o-title').textContent = all ? '무지개 왕까지 막았어요!' : `${res.stage}단계까지 갔어요`;
    $('o-sub').innerHTML = !mine || !mine.best ? (all ? '30단계 완주' : '한 줄을 맞추는 순간이 가장 세요') : mine.isNew && p ? `<em>새 기록!</em> 지난 최고 ${stg(stOf(p), en)}` : mine.isNew ? (all ? '<em>첫 완주!</em> 30단계를 다 막았어요' : '<em>첫 기록!</em> 다음엔 한 단계 더') : `${en ? '내 최고' : '이 탑 내 최고'} ${stg(stOf(mine.best), en)}`;
    $('o-stats').innerHTML = `<div><b>${res.best}</b><span>최고 한 방</span></div><div><b>${res.saved || 0}</b><span>되찾은 꿀</span></div><div><b>${res.streak || 0}</b><span>최고 연속</span></div><div><b>${mmss(res.secs)}</b><span>버틴 시간</span></div>`;
    const y = res.why, ye = $('o-why'); ye.hidden = !y && !all; if (all) ye.innerHTML = `<i><img src="${jelly('boss3', 0)}" alt=""></i><span>끝까지 지킨 꿀 <b>${res.honey}개</b></span>`; else if (y) ye.innerHTML = `<i><img src="${jelly(y.type, y.color)}" alt=""></i><span>${y.color && CW[y.color] ? `<b>${CW[y.color]}</b> ` : ''}${esc(y.name)}에게 꿀 <b>${y.n}개</b>를 뺏겼어요</span>`;
    $('o-rank').innerHTML = res.kind === 'free' ? '' : '<p class="wait">순위 확인 중…</p>'; $('o-goal').innerHTML = goalOf(res, x.rival, x.rrank);
    const L = x.log, le = $('o-week'); le.hidden = !L;
    if (L) {
      const cmp = L.yesterday ? (res.stage > L.yesterday ? `어제 ${L.yesterday}단계보다 <b>${res.stage - L.yesterday}단계 더</b>` : res.stage === L.yesterday ? '어제와 같은 단계' : `어제는 ${L.yesterday}단계`) : '';
      const goal = L.got ? '<b>꿀단지에 새 리본을 달았어요!</b>' : L.left ? `<b>${L.left}일</b> 더 오면 꿀단지에 새 리본` : '이번 주 리본은 받았어요';
      le.innerHTML = `<ol>${L.week.map((v, i) => `<li class="${v ? 'on' : ''}${i === L.at ? ' td' : ''}">${'월화수목금토일'[i]}</li>`).join('')}</ol><p>${goal}${cmp ? ` <br>${cmp}` : ''}</p>`;
      le.style.setProperty('--r', x.rib ? '#' + x.rib.toString(16).padStart(6, '0') : '#c23a3a');
    }
    const o = $('o-other'); o.hidden = !x.other; if (x.other) { o.href = x.other.href; o.innerHTML = `오늘의 다른 도전 <b>${esc(x.other.name)}</b>`; }
    $('o-note').textContent = res.kind === 'day' ? '오늘의 탑은 밤 12시에 새 판으로 바뀌어요.' : res.kind === 'week' ? '주간 리그는 월요일마다 새 조건으로 바뀌어요.' : '';
  };
  UI.rank = (r, res, mine) => {
    const kept = mine && mine.kept === false ? '이 기기의 저장 공간이 차서 기록을 남기지 못했어요.' : '', el = $('o-rank'), w = t => `<p class="wait">${t}</p>`; if (res.kind === 'free') { el.innerHTML = ''; return; }
    if (!r) { el.innerHTML = w('지금은 순위에 못 올렸어요. ' + (kept || '기록은 이 기기에 남겨 뒀다가 다음에 열 때 다시 보내요.')); return; }
    if (!r.list) { el.innerHTML = w(r.reject ? '이 판은 순위에 올릴 수 없었어요. ' + (kept || '기록은 이 기기에 남아 있어요.') : r.limit ? '오늘 순위 확인 횟수를 다 썼어요. ' + (kept || '기록은 이 기기에 남아 있어요.') : kept || '이 기기에 기록을 남겼어요.'); return; }
    // 받은 순위로 목표 글을 다시 씀: 내 바로 위 사람(순위표에 있으면 그 줄, 멀면 서버가 준 상대)
    const at = r.rank || (r.need === 'profile' && r.would) || 0, up = at > 1 && r.list[at - 2] ? { score: r.list[at - 2].score, rank: at - 1 } : at > 1 && res.kind !== 'endless' && r.rival ? r.rival : null; $('o-goal').innerHTML = goalOf(res, up ? up.score : 0, up ? up.rank : 1);
    const en = res.kind === 'endless', n = r.total || r.list.length; let head = r.rank ? `<h3>${n}명 중 <b>${r.rank}위</b></h3>` : r.need === 'profile' && r.would ? `<h3>${n ? `이 기록이면 ${n + 1}명 중 <b>${r.would}위</b>` : `아직 아무도 없어요. <b>첫 기록</b> 자리예요`}</h3>` : n ? `<h3>${n}명 도전</h3>` : '', low = '';
    if (r.rank && res.kind === 'week' && n >= 10) { const b = BADGE.find(x => r.rank / n <= x[0]); head = `<h3>${n}명 중 <b>${r.rank}위</b><i class="bdg" style="--b:${b[2]}">${b[1]}</i></h3>`; }
    if (r.rank > 5 && mine && mine.best) low = `<li class="me"><i>${r.rank}</i><span>나</span><b>${stg(stOf(mine.best), en)}</b></li>`;
    el.innerHTML = head + (r.list.length ? `<ol>${rankList(r, 5)}${low}</ol>` : '') + (r.need === 'profile' ? w(`${en ? '끝없는 탑' : '주간 리그'} 순위에 이 기록을 올리려면 ${PROFILE('프로필 만들기')}`) : r.anon ? w(`${PROFILE('프로필')}을 만들면 이 기록이 내 것으로 남아요.`) : '');
  };
  return UI;
}

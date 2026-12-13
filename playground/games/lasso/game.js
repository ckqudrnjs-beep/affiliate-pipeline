// 네온 올가미 (BK가 안티그래비티로 만든 오리지널 게임을 5락실 틀에 맞춰 옮김, 2026-11-16)
// 오늘의 판 = 시작 배치를 KST 날짜로 고정 + 순위(submitScore). 연습 = 순위 없음. 코인은 Bonus.played 만.
// 2026-12-13 장르 1위 기준 재검 1라운드: 그림(유리구슬 코어·성운·먼지·빛 밧줄, 기기 배율)·손맛(조여 묶이는 매듭 → 빛 실 → 점수 칸)·
//   마지막 10초 긴장·떠오르는 글 정리. **판정·점수·시간·난수 흐름은 그대로**: 게임 난수(rng)는 spawnOrb/spawnMine 만 쓰고,
//   연출은 모두 Math.random 과 performance.now 로만 돈다(같은 시드·같은 입력이면 옛 판과 점수가 같음).
Object.defineProperty(window, '__toastTop', { configurable: true, get: () => (document.fullscreenElement || document.documentElement.classList.contains('lsm')) ? true : 4 }); /* 사이트 알림: 머리띠 위 한 줄(가로 꽉 채우기는 오른쪽 위 작게) → 결과창 버튼을 안 가림(build.py Bonus.toast) */
(function(){
  const G = 'lasso';
  const canvas = document.getElementById('nlCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const $ = id => document.getElementById(id);
  const stageEl = $('nlStage'), hudEl = document.querySelector('.nl-hud');

  // ───────── 소리(Web Audio, 파일 없음) · 진동 ─────────
  let muted = false;
  let actx = null, master = null, noiseBuf = null;
  function audio() {
    if (muted) return null;
    try {
      if (!actx) {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        master = actx.createDynamicsCompressor();
        master.threshold.value = -14; master.ratio.value = 6;
        master.connect(actx.destination);
        const n = Math.floor(actx.sampleRate * 0.3);
        noiseBuf = actx.createBuffer(1, n, actx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch(e) { return null; }
  }
  function tone(type, f0, f1, at, dur, gain) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    o.connect(g); g.connect(master);
    o.start(at); o.stop(at + dur + 0.02);
  }
  function noise(freq, q, at, dur, gain) {
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(at); s.stop(at + dur + 0.02);
  }
  // 묶은 코어 수만큼 올라가는 음 계단(5음 음계). 개수가 많을수록 높이 올라가고 끝에 화음이 붙음
  const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
  function sfx(type, n) {
    const a = audio(); if (!a) return;
    try {
      const now = a.currentTime;
      if (type === 'stair') {
        const k = Math.min(12, Math.max(1, n));
        for (let i = 0; i < k; i++) {
          const f = 392 * Math.pow(2, STEPS[i] / 12), at = now + i * 0.048;
          tone('triangle', f, f * 1.012, at, 0.15, 0.085);
          tone('sine', f * 2, f * 2, at, 0.09, 0.03);
        }
        const end = now + k * 0.048, top = 392 * Math.pow(2, STEPS[k - 1] / 12);
        tone('sine', 196, 120, now + 0.17, 0.09, 0.09);                       // 매듭이 묶이는 '톡'
        if (n >= 5) { [1, 1.5, 2].forEach(m => tone('sine', top * m / 2, top * m / 2, end, 0.42, 0.06)); }
        if (n >= 8) { tone('sine', 98, 49, now + 0.17, 0.34, 0.16); noise(2400, 0.8, end, 0.3, 0.03); }
        if (n >= 12) { [1, 1.25, 1.5, 2].forEach((m, i) => tone('triangle', top * m, top * m, end + 0.1 + i * 0.07, 0.5, 0.05)); noise(5200, 0.6, end + 0.05, 0.6, 0.04); }
      } else if (type === 'swish') {          // 긋는 속도에 따른 '휙'(n = 0..1)
        noise(700 + 2600 * n, 1.1, now, 0.1 + 0.05 * n, 0.012 + 0.05 * n);
      } else if (type === 'thud') {           // 빈 고리: 낮은 '툭'
        tone('sine', 120, 62, now, 0.14, 0.14); noise(240, 0.9, now, 0.07, 0.03);
      } else if (type === 'tick') {           // 마지막 10초 1초 틱(n = 남은 초)
        const hi = n <= 5;
        tone('square', hi ? 1320 : 880, hi ? 1320 : 880, now, 0.035, hi ? 0.05 : 0.03);
        if (hi) tone('square', 1320, 1320, now + 0.09, 0.03, 0.035);
      } else if (type === 'land') {           // 빛 실이 점수 칸에 닿음
        tone('sine', 1568, 2093, now, 0.07, 0.04);
      } else if (type === 'mine') {
        tone('sawtooth', 190, 65, now, 0.26, 0.12); noise(300, 0.7, now, 0.18, 0.06);
      } else if (type === 'boss') {
        tone('square', 240, 960, now, 0.3, 0.07); tone('sine', 120, 60, now, 0.2, 0.1);
      } else if (type === 'end') {
        [784, 659, 523, 392].forEach((f, i) => tone('triangle', f, f, now + i * 0.11, 0.2, 0.07));
      }
    } catch(e) {}
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch(e) {} }

  // Seeded PRNG for Daily Mode
  function createRng(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
    }
    return function() {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getKstDay() {
    return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  }

  const BEST_KEY = 'nr_best_lasso';
  let bestScore = 0;
  try { bestScore = +localStorage.getItem(BEST_KEY) || 0; } catch(e) {}
  $('hudBest').textContent = bestScore.toLocaleString();

  // 휴대폰 세로 화면은 640×750, 그 밖은 800×600 (넓이는 둘 다 48만 픽셀로 같게). 게임 좌표는 늘 이 크기, 그림만 기기 배율로 또렷하게.
  const PORTRAIT = matchMedia('(max-width:560px)').matches;
  const W = PORTRAIT ? 640 : 800, H = PORTRAIT ? 750 : 600;
  let isDaily = true;
  let rng = createRng('daily-' + getKstDay());

  // Game State
  let running = false;
  let score = 0;
  let timeLeft = 90.0;
  let elapsed = 0;
  let combo = 0;
  let comboTimer = 0;
  let maxCombo = 0;
  let maxCatchOneLoop = 0;
  let pureLoopCount = 0;
  let bossKillCount = 0;
  let magnetTimer = 0;
  let screenShake = 0;
  let bossSpawnedAt60 = false;
  let bossSpawnedAt120 = false;
  let magnetX = 0, magnetY = 0;      // 자석이 모으는 곳 = 자석을 잡은 고리의 중심
  let hitStop = 0;                   // 큰 포획 때 잠깐 멈춤(초)
  let brokenTrail = null;            // 기뢰에 끊겨 떨어지는 선
  let redFlash = 0;                  // 가장자리 빨간 비네트
  let timeUpT = 0;                   // '시간 끝!' 보여 주는 남은 시간
  let overShownAt = 0;               // 결과창 뜬 시각(다시 하기 600ms 잠금)
  let prevBest = 0;

  // Entities
  let orbs = [];
  let mines = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];

  // ── 연출만(판정·점수와 무관) ──
  let cinches = [];                  // 닫힌 고리가 조여들어 매듭이 되는 연출
  let rays = [];                     // 큰 포획 빛살
  let ripples = [];                  // 8개 이상: 판 전체로 퍼지는 물결(코어 그림만 살짝 밀림)
  let boardFlash = null;             // 5개 이상: 판 전체 빛
  let zoomK = 0, zoomX = 0, zoomY = 0; // 큰 포획 때 판이 살짝 당겨짐(그림만)
  let bestLoopPts = 0, bestLoopN = 0;  // 결과창 '최고 고리' 한 줄
  let shownScore = 0, scoreHoldUntil = 0; // 점수 칸 숫자는 빛 실이 닿을 때 튀어 오름(실제 score 는 즉시 반영)
  let lastTickSec = 99, overCount = null, lastSwish = 0;

  // Lasso Trail State
  const MAX_TRAIL = 72;
  let trail = []; // [{x, y}]
  let isDrawing = false;

  // 게임 전용 꾸미기(🛒 이 게임 상점, 2026-11-16): 겉모습만 — 판정·점수 영향 없음
  let lnSkin = '', fxSkin = '';
  function loadSkins() {
    try { lnSkin = window.Bonus && Bonus.gitem ? Bonus.gitem('lasso', 'ln') : ''; fxSkin = window.Bonus && Bonus.gitem ? Bonus.gitem('lasso', 'fx') : ''; } catch(e) { lnSkin = fxSkin = ''; }
  }
  loadSkins();
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.gshop')) setTimeout(loadSkins, 50); });

  // Keyboard Cursor State
  let kbCursor = { x: W / 2, y: H / 2, active: false };
  let keys = {};

  const ORB_TYPES = [
    { id: 'cyan', col: '#22d3ee', glow: '#22d3ee88', basePts: 100, r: 15 },
    { id: 'pink', col: '#ff3d7f', glow: '#ff3d7f88', basePts: 100, r: 15 },
    { id: 'gold', col: '#ffd23f', glow: '#ffd23f99', basePts: 250, r: 17 }
  ];

  function spawnOrb(forcedKind) {
    const roll = rng();
    let kind = forcedKind;
    if (!kind) {
      if (roll < 0.42) kind = 'cyan';
      else if (roll < 0.84) kind = 'pink';
      else if (roll < 0.94) kind = 'gold';
      else if (roll < 0.97) kind = 'clock';
      else kind = 'magnet';
    }

    const margin = 52;
    const x = margin + rng() * (W - margin * 2);
    const y = margin + rng() * (H - margin * 2);
    const spdBase = 55 + Math.min(85, elapsed * 0.55);
    const ang = rng() * Math.PI * 2;
    const born = performance.now();  // 그림만: 나타날 때 0.2초 부풀어 오름

    if (kind === 'boss') {
      orbs.push({
        kind: 'boss', col: '#b06bff', r: 34, hp: 3, maxHp: 3, basePts: 1000,
        x: W / 2, y: 90, vx: Math.cos(ang) * 75, vy: Math.sin(ang) * 75, pulse: 0, born
      });
      addFloat(W / 2, 168, '보스 등장', '고리로 3번 감싸세요', '#c9a2ff', 26);
      return;
    }

    if (kind === 'clock') {
      orbs.push({
        kind: 'clock', col: '#3ddc84', r: 17, hp: 1, basePts: 200,
        x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6, born
      });
      return;
    }

    if (kind === 'magnet') {
      orbs.push({
        kind: 'magnet', col: '#ffffff', r: 17, hp: 1, basePts: 200,
        x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6, born
      });
      return;
    }

    const meta = ORB_TYPES.find(t => t.id === kind) || ORB_TYPES[0];
    orbs.push({
      kind: meta.id, col: meta.col, r: meta.r, hp: 1, basePts: meta.basePts,
      x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6, born
    });
  }

  function spawnMine() {
    const margin = 70;
    const x = margin + rng() * (W - margin * 2);
    const y = margin + rng() * (H - margin * 2);
    const ang = rng() * Math.PI * 2;
    const spd = 42 + Math.min(50, elapsed * 0.35);
    mines.push({
      x, y, r: 16, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, rot: 0
    });
  }

  function addParticles(x, y, col, count, shape, speed) {
    count = Math.min(count, Math.max(0, 420 - particles.length));  // 프레임 지키기 상한
    const sm = speed || 1;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (50 + Math.random() * 210) * sm;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2.5 + Math.random() * 4, col, life: 0.45 + Math.random() * 0.35, maxLife: 0.8, shape, rot: Math.random() * 6.3
      });
    }
  }

  // 떠오르는 글: 큰 숫자 한 줄(big) + 작은 꼬리표(tag). 코어를 덮지 않는 자리를 고름.
  let viewSc = 1;  // 화면 px / 게임 좌표 1 (fitCanvas 가 갱신)
  function addFloat(x, y, big, tag, col, size, box) {
    const tsize = Math.max(15, Math.ceil(13 / viewSc));
    size = big ? Math.max(size || 26, Math.ceil(20 / viewSc)) : 0;
    const hgt = size + (tag ? tsize * 1.9 : 0) + 8;
    const wEst = Math.max(big ? big.length * size * 0.62 : 0, tag ? tag.length * tsize * 0.95 : 0) / 2 + 12;
    x = Math.max(wEst, Math.min(W - wEst, x));
    if (box) {  // 고리 결과: 고리 위 → 아래 → 가운데 순으로, 살아 있는 코어를 가장 덜 덮는 자리
      const cands = [box.top - 14 - (tag ? tsize * 1.9 : 0), box.bottom + size + 12, y];
      let bestY = cands[0], bestHit = 1e9;
      cands.forEach((cy, i) => {
        if (cy - size < 30 || cy + (tag ? tsize * 1.9 : 0) > H - 12) return;
        let hit = i === 2 ? 5 : i * 0.5;  // 가운데(매듭 자리)는 마지막 수단
        orbs.forEach(o => { if (Math.abs(o.x - x) < wEst + o.r && o.y > cy - size - o.r && o.y < cy + tsize * 1.9 + o.r) hit += 2; });
        mines.forEach(m => { if (Math.abs(m.x - x) < wEst + m.r && m.y > cy - size - m.r && m.y < cy + tsize * 1.9 + m.r) hit += 2; });
        if (hit < bestHit) { bestHit = hit; bestY = cy; }
      });
      y = bestY;
    }
    y = Math.max(34 + size, Math.min(H - 16 - (tag ? tsize * 1.9 : 0), y));
    for (let k = 0; k < 6; k++) {  // 살아 있는 글과 겹치면 위로 밀기
      if (!floatTexts.some(f => Math.abs(f.y - y) < hgt - 2 && Math.abs(f.x - x) < 240)) break;
      y += (y < H * 0.45 ? hgt : -hgt);  // 위쪽 절반에서는 아래로, 아래쪽에서는 위로 비켜 줌
    }
    y = Math.max(34 + size, Math.min(H - 16 - (tag ? tsize * 1.9 : 0), y));
    const key = (big || '') + '|' + (tag || '');
    if (floatTexts.some(f => f.key === key && f.life > f.max - 0.45)) return; // 같은 글 두 줄 막기
    floatTexts.push({ x, y, big: big || '', tag: tag || '', key, col: col || '#ffd23f', size, tsize, life: 1.3, max: 1.3 });
    if (floatTexts.length > 8) floatTexts.shift();
  }

  function startGame() {
    loadSkins();
    const seed = isDaily ? ('nl-daily-' + getKstDay()) : ('nl-free-' + Date.now() + '-' + Math.random());
    rng = createRng(seed);

    running = true;
    score = 0;
    timeLeft = 90.0;
    elapsed = 0;
    combo = 0;
    comboTimer = 0;
    maxCombo = 0;
    maxCatchOneLoop = 0;
    pureLoopCount = 0;
    bossKillCount = 0;
    magnetTimer = 0;
    screenShake = 0;
    bossSpawnedAt60 = false;
    bossSpawnedAt120 = false;

    orbs = [];
    mines = [];
    particles = [];
    floatTexts = [];
    shockwaves = [];
    trail = [];
    isDrawing = false;
    brokenTrail = null; redFlash = 0; hitStop = 0; timeUpT = 0; failHints = 0;
    cinches = []; rays = []; ripples = []; boardFlash = null; zoomK = 0;
    bestLoopPts = 0; bestLoopN = 0; shownScore = 0; scoreHoldUntil = 0; lastTickSec = 99; overCount = null;

    for (let i = 0; i < 11; i++) spawnOrb();
    for (let i = 0; i < 2; i++) spawnMine();

    $('startOverlay').hidden = true;
    $('overOverlay').hidden = true;
    updateHud();
    // 점수·시간 칸과 판이 한 화면에 보이게(사이트 머리띠는 scroll-margin-top 으로 피함)
    const play = $('nlPlay') || hudEl;
    if (play && stageEl && hudEl) {
      const hdr = document.querySelector('header');
      const hh = hdr && getComputedStyle(hdr).position === 'sticky' ? hdr.offsetHeight : 0;  // 머리띠 높이(좁은 화면은 두 줄)
      const sr = stageEl.getBoundingClientRect(), hr = hudEl.getBoundingClientRect();
      const tgt = hr.left < sr.left - 10 ? play : hudEl;  // 옆 배치면 놀이 자리 전체, 위 배치면 점수 칸부터
      const tr = tgt.getBoundingClientRect();
      if (tr.top < hh || sr.bottom > innerHeight) window.scrollTo(0, Math.max(0, window.scrollY + tr.top - hh - 6));
    }
    fitCanvas();
  }

  function endGame() {
    running = false;
    isDrawing = false;
    trail = [];
    prevBest = bestScore;

    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch(e) {}
      $('hudBest').textContent = bestScore.toLocaleString();
    }

    // 오늘의 판만 순위에 올림(submitScore 가 첫 플레이 코인·미션도 처리). 연습은 미션·첫 플레이만.
    if (isDaily && !window.__nlDebug && typeof window.submitScore === 'function') { try { window.submitScore(score); } catch(e) {} }
    else if (window.Bonus && typeof window.Bonus.played === 'function') { try { window.Bonus.played(G); } catch(e) {} }

    $('overBadge').textContent = isDaily ? `오늘의 판 (${getKstDay()})` : '연습 판';
    $('overTitle').textContent = score >= 50000 ? '슈퍼노바 달인!' : score >= 25000 ? '올가미 고수!' : '시간 끝!';
    $('overScore').textContent = '0점';
    $('overMaxCombo').textContent = maxCombo + '콤보';
    $('overMaxCatch').textContent = maxCatchOneLoop + '개';
    $('overPureCount').textContent = pureLoopCount + '회';
    $('overBossCount').textContent = bossKillCount + '회';
    const bl = $('overBestLoop');
    if (bl) { bl.hidden = !(bestLoopPts > 0); bl.innerHTML = `최고 고리 <b>${bestLoopN}개</b> 한 번에 <b>+${bestLoopPts.toLocaleString()}점</b>`; }

    let msg = '한 번에 5개 이상 묶는 슈퍼노바(시간 +3초)를 노리면 기록이 크게 올라요!';
    if (score >= 60000) msg = '놀라운 올가미 솜씨예요! 오늘의 순위표 맨 위쪽 실력이에요!';
    else if (pureLoopCount >= 5) msg = '같은 색만 골라 묶는 순수 공명(2배)을 아주 잘 썼어요!';
    $('overComment').textContent = msg;
    $('overNewBest').hidden = true;
    timeUpT = 0.9;  // '시간 끝!' 을 0.9초 보여 준 뒤 결과창(gameLoop 에서 띄움)
    // 연출 정리
    shownScore = score; scoreHoldUntil = 0; lastHud = {};
    $('hudScore').textContent = score.toLocaleString();
    setTension(0);
    sfx('end');
  }

  function showOver() {
    const btn = $('btnRetry');
    btn.disabled = true;  // 끌던 손가락 오탭 방지
    overShownAt = performance.now();
    setTimeout(() => { btn.disabled = false; }, 600);
    $('overOverlay').hidden = false;
    overCount = { t0: performance.now(), to: score, newBest: score > prevBest && score > 0, done: false };  // 점수가 0.7초 동안 차오름
  }

  // Geometry Helpers: Segment Intersection & Point-in-Polygon (Ray-Casting)
  function ccw(A, B, C) {
    return (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x);
  }
  function segmentsIntersect(A, B, C, D) {
    return (ccw(A, C, D) !== ccw(B, C, D)) && (ccw(A, B, C) !== ccw(A, B, D));
  }
  function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-7) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }
  function distToSegment(px, py, A, B) {
    const dx = B.x - A.x, dy = B.y - A.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - A.x, py - A.y);
    let t = ((px - A.x) * dx + (py - A.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (A.x + t * dx), py - (A.y + t * dy));
  }

  function addTrailPoint(x, y) {
    if (!running) return;
    x = Math.max(8, Math.min(W - 8, x));
    y = Math.max(8, Math.min(H - 8, y));

    // 그림·소리만: 긋는 속도(선 굵기와 '휙' 소리). 판정에는 쓰지 않음.
    const tNow = performance.now();
    let spd = 0;
    if (trail.length > 0) {
      const last = trail[trail.length - 1];
      if (Math.hypot(x - last.x, y - last.y) < 7) return;
      spd = Math.hypot(x - last.x, y - last.y) / Math.max(4, tNow - (last.t || tNow - 16)) * 1000;
    }

    trail.push({ x, y, t: tNow, s: spd });
    if (trail.length > MAX_TRAIL) trail.shift();
    if (spd > 600 && tNow - lastSwish > 140) { lastSwish = tNow; sfx('swish', Math.min(1, (spd - 600) / 2600)); }
    if (lnSkin === 'fire' && Math.random() < 0.5) {  // 불꽃 선: 끝에서 불씨가 튐(겉모습만)
      particles.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, r: 1.5 + Math.random() * 2.5, col: Math.random() < 0.5 ? '#ffd23f' : '#ff8a3d', life: 0.35 + Math.random() * 0.25, maxLife: 0.6 });
    }

    // Check if the new segment intersects any earlier segment to form a closed loop!
    const n = trail.length;
    if (n >= 8) {
      const p1 = trail[n - 2];
      const p2 = trail[n - 1];
      for (let i = 0; i <= n - 5; i++) {
        const q1 = trail[i];
        const q2 = trail[i + 1];
        const closeStart = (i === 0 && Math.hypot(p2.x - q1.x, p2.y - q1.y) < 26);
        if (closeStart || segmentsIntersect(p1, p2, q1, q2)) {
          const loopPoly = trail.slice(i, n);
          resolveLoop(loopPoly);
          trail = [];
          break;
        }
      }
    }
  }

  function polyBox(poly) {
    let top = 1e9, bottom = -1e9;
    poly.forEach(p => { if (p.y < top) top = p.y; if (p.y > bottom) bottom = p.y; });
    return { top, bottom };
  }

  function resolveLoop(poly) {
    // Compute loop centroid
    let cx = 0, cy = 0;
    poly.forEach(p => { cx += p.x; cy += p.y; });
    cx /= poly.length;
    cy /= poly.length;

    // 1. Check if any mine is trapped inside the loop
    let trappedMines = [];
    for (let i = mines.length - 1; i >= 0; i--) {
      if (pointInPolygon(mines[i].x, mines[i].y, poly)) {
        trappedMines.push(mines[i]);
        mines.splice(i, 1);
      }
    }

    if (trappedMines.length > 0) {
      sfx('mine');
      screenShake = 0.35;
      combo = 0;
      comboTimer = 0;
      timeLeft = Math.max(0, timeLeft - 4.0);
      trappedMines.forEach(m => addParticles(m.x, m.y, '#ff8a1a', 24));
      cinches.push({ poly: poly.slice(), cx, cy, t: 0, kind: 'mine', col: '#ff5a3c', ghosts: [] });
      redFlash = 0.35;
      buzz([50, 40, 70]);
      addFloat(cx, cy, '-4초', '기뢰를 가뒀어요 · 콤보 끊김', '#ff8a1a', 30, polyBox(poly));
      spawnMine();
      updateHud();
      return;
    }

    // 2. Check trapped orbs
    let caught = [];
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      if (pointInPolygon(o.x, o.y, poly)) {
        caught.push({ orb: o, idx: i });
      }
    }

    if (caught.length === 0) {
      // 빈 고리: 회색으로 풀리며 낮은 '툭'(판정·점수 변화 없음)
      cinches.push({ poly: poly.slice(), cx, cy, t: 0, kind: 'empty', col: '#8f97ab', ghosts: [] });
      sfx('thud');
      addFloat(cx, cy, '', '빈 고리', '#b9c0d4', 0);
      return;
    }

    const count = caught.length;
    const scoreBefore = score;
    maxCatchOneLoop = Math.max(maxCatchOneLoop, count);

    // Check Pure Color Resonance (2+ orbs of the exact same basic color)
    const colorSet = new Set(caught.map(c => c.orb.kind).filter(k => k === 'cyan' || k === 'pink' || k === 'gold'));
    const hasOnlyOneColor = colorSet.size === 1 && caught.every(c => c.orb.kind === [...colorSet][0]);
    const isPure = count >= 2 && hasOnlyOneColor;
    if (isPure) pureLoopCount++;

    combo += count;
    comboTimer = 3.6;
    maxCombo = Math.max(maxCombo, combo);
    const comboMult = Math.min(4.0, 1 + Math.floor(combo / 3) * 0.25);

    let baseSum = 0;
    const ghosts = [], tags = [];
    caught.forEach(({ orb, idx }) => {
      baseSum += orb.basePts;
      addParticles(orb.x, orb.y, orb.col, 5, fxSkin, 0.5);
      if (orb.kind !== 'boss' || orb.hp <= 1) ghosts.push({ x: orb.x, y: orb.y, r: orb.r, kind: orb.kind, col: orb.col });

      if (orb.kind === 'clock') {
        timeLeft += 4.0;
        tags.push('시계 +4초');
      } else if (orb.kind === 'magnet') {
        magnetTimer = 3.8;
        magnetX = Math.max(60, Math.min(W - 60, cx)); magnetY = Math.max(60, Math.min(H - 60, cy));
        tags.push('자석: 고리 자리로 모여요');
      }

      if (orb.kind === 'boss') {
        orb.hp--;
        sfx('boss');
        orb.hitT = performance.now();
        if (orb.hp <= 0) {
          bossKillCount++;
          score += 3000;
          timeLeft += 5.0;
          addParticles(orb.x, orb.y, '#ffd23f', 45, fxSkin);
          tags.push('보스 격파 +5초');
          orbs.splice(idx, 1);
        } else {
          tags.push(`보스 보호막 ${orb.hp} 남음`);
        }
      } else {
        orbs.splice(idx, 1);
      }
    });

    // Score Formula: BaseSum * Count * ComboMult * PureMult
    const pureMult = isPure ? 2.0 : 1.0;
    const loopPts = Math.round(baseSum * count * comboMult * pureMult);
    score += loopPts;

    // 고리 닫힘 손맛: 흔들림 + 큰 포획은 잠깐 멈춤(그림만 멈춤, 시간은 흐름)
    screenShake = Math.max(screenShake, 0.06 + 0.03 * count);
    if (count >= 3) hitStop = 0.04;

    // Supernova bonus for 5+ orbs in a single loop
    if (count >= 5) {
      timeLeft += 3.0;
      screenShake = 0.28;
    }

    // ── 여기부터 연출만 ──
    const gain = score - scoreBefore;
    const tier = count >= 12 ? 3 : count >= 8 ? 2 : count >= 5 ? 1 : 0;
    const fxCol = tier ? '#ffd23f' : isPure ? '#3ddc84' : '#22d3ee';
    if (gain > bestLoopPts) { bestLoopPts = gain; bestLoopN = count; }
    cinches.push({ poly: poly.slice(), cx, cy, t: 0, kind: 'catch', col: fxCol, ghosts, n: count, tier, gain, tied: false });
    sfx('stair', count);
    buzz(tier === 3 ? [30, 30, 30, 30, 120] : tier === 2 ? [25, 30, 90] : tier === 1 ? [20, 30, 60] : Math.min(48, 10 + count * 9));
    const head = `${count}개` + (isPure ? ' · 같은 색 2배' : '') + (tier === 3 ? ' · 초대형 슈퍼노바 +3초' : tier === 2 ? ' · 대형 슈퍼노바 +3초' : tier === 1 ? ' · 슈퍼노바 +3초' : '');
    addFloat(cx, cy, '+' + gain.toLocaleString(), [head].concat(tags).join(' · '), tier ? '#ffd23f' : isPure ? '#5ff0a0' : '#ffffff', Math.min(46, 24 + count * 2), polyBox(poly));
    scoreHoldUntil = performance.now() + 430;  // 빛 실이 점수 칸에 닿을 때 숫자가 튐

    // Respawn orbs to keep arena lively
    while (orbs.length < 11 + Math.min(5, Math.floor(elapsed / 25))) {
      spawnOrb();
    }
    updateHud();
  }

  // ───────── HUD (글자는 바뀔 때만 씀) ─────────
  let lastHud = {}, tension = 0;
  function setTxt(id, s, html) {
    if (lastHud[id] === s) return;
    lastHud[id] = s;
    const e = $(id); if (!e) return;
    if (html) e.innerHTML = s; else e.textContent = s;
  }
  function setTension(lv) {
    if (lv === tension) return;
    tension = lv;
    stageEl.classList.toggle('t10', lv === 1); stageEl.classList.toggle('t5', lv === 2);
    const tc = $('hudTimeCard'); if (tc) { tc.classList.toggle('t10', lv === 1); tc.classList.toggle('t5', lv === 2); }
  }
  function updateHud() {
    const nowT = performance.now();
    if (nowT >= scoreHoldUntil && shownScore !== score) {
      shownScore = score - shownScore < 3 ? score : shownScore + Math.ceil((score - shownScore) * 0.34);
    }
    setTxt('hudScore', shownScore.toLocaleString());
    setTxt('hudTime', Math.max(0, timeLeft).toFixed(1) + '초');
    const mult = Math.min(4.0, 1 + Math.floor(combo / 3) * 0.25).toFixed(2);
    setTxt('hudCombo', `x${mult}<span class="cc"> (${combo})</span>`, true);
    const bar = $('hudComboBar');
    if (bar) {
      const k = combo > 0 ? Math.max(0, Math.min(1, comboTimer / 3.6)) : 0;
      const ks = k.toFixed(2);
      if (lastHud.bar !== ks) { lastHud.bar = ks; bar.style.transform = `scaleX(${ks})`; bar.className = k > 0 && k < 0.3 ? 'low' : ''; }
    }
    // 마지막 10초·5초 긴장(색·박동·틱). 연출만.
    if (running) {
      const lv = timeLeft <= 5 ? 2 : timeLeft <= 10 ? 1 : 0;
      setTension(lv);
      const sec = Math.ceil(timeLeft);
      if (lv && sec < lastTickSec && sec > 0) sfx('tick', sec);
      lastTickSec = sec;
    }
  }

  // 빛 실: 매듭에서 점수 칸으로 날아가고, 닿으면 숫자가 튐
  function flyThread(x, y, col, n) {
    const tgt = $('hudScore'); if (!tgt) return;
    const cr = canvas.getBoundingClientRect(), tr = tgt.getBoundingClientRect();
    const x0 = cr.left + x / W * cr.width, y0 = cr.top + y / H * cr.height;
    const x1 = tr.left + tr.width / 2, y1 = tr.top + tr.height / 2;
    const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    const can = typeof document.body.animate === 'function';
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'nl-fly';
      el.style.background = `linear-gradient(90deg,transparent,${col} 55%,#fff)`;
      el.style.boxShadow = `0 0 10px ${col}`;
      const L = Math.max(40, Math.min(150, len * 0.3));
      el.style.width = L + 'px';
      document.body.appendChild(el);
      const side = (i - (n - 1) / 2) * 26;  // 여러 가닥은 살짝 벌어져 날아감
      const mx = (x0 + x1) / 2 - Math.sin(ang) * side, my = (y0 + y1) / 2 + Math.cos(ang) * side;
      const kf = (px, py, sx, o) => ({ transform: `translate(${px - L}px,${py - 3}px) rotate(${ang}rad) scaleX(${sx})`, opacity: o });
      if (!can) { el.remove(); continue; }
      const an = el.animate([kf(x0, y0, 0.2, 0.9), kf(mx, my, 1, 1), kf(x1, y1, 0.35, 1)], { duration: 250, delay: i * 45, easing: 'cubic-bezier(.45,0,.75,.5)', fill: 'both' });
      an.onfinish = () => el.remove();
      setTimeout(() => { if (el.parentNode) el.remove(); }, 900);
    }
    setTimeout(() => {
      sfx('land');
      const card = tgt.closest('.nl-hcard') || tgt;
      if (card.animate) card.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.13)', filter: 'brightness(1.7)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 300, easing: 'ease-out' });
    }, 250);
  }
  function stageFx(cls, ms) {
    stageEl.classList.remove('fx5', 'fx8', 'fx12'); void stageEl.offsetWidth;
    stageEl.classList.add(cls);
    if (hudEl && cls !== 'fx5') { hudEl.classList.remove('fxhud'); void hudEl.offsetWidth; hudEl.classList.add('fxhud'); }
    setTimeout(() => { stageEl.classList.remove(cls); }, ms);
  }
  // 매듭이 묶이는 순간(닫힘 0.18초 뒤). 그림·소리만.
  function knotTied(c) {
    c.tied = true;
    const n = c.n, tier = c.tier;
    c.ghosts.forEach(g => addParticles(c.cx, c.cy, g.col, Math.min(16, 6 + Math.ceil(60 / n)), fxSkin, 1 + tier * 0.25));
    shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: tier ? 340 : 110 + n * 22, col: c.col, life: tier ? 0.55 : 0.4, w: 3 + Math.min(4, n) });
    flyThread(c.cx, c.cy, c.col, tier === 3 ? 5 : tier === 2 ? 4 : tier === 1 ? 3 : 1);
    if (tier >= 1) {  // 5개 이상: 판에 금빛이 번지고 빛살 + 테두리 번쩍
      boardFlash = { x: c.cx, y: c.cy, t: 0, dur: 0.5 + tier * 0.15, tier };
      const nr = tier === 3 ? 18 : tier === 2 ? 12 : 8, a0 = Math.random() * 6.28;
      for (let i = 0; i < nr; i++) rays.push({ x: c.cx, y: c.cy, a: a0 + i * 6.283 / nr, len: tier === 3 ? 760 : tier === 2 ? 300 : 150, t: 0, dur: 0.38 + tier * 0.12, spin: tier === 3 ? 0.7 : 0, col: i % 2 && tier === 3 ? '#ffffff' : '#ffd23f' });
      stageFx(tier === 3 ? 'fx12' : tier === 2 ? 'fx8' : 'fx5', tier === 3 ? 1200 : 700);
    }
    if (tier >= 2) {  // 8개 이상: 물결이 판 끝까지 퍼지며 코어·먼지가 밀림 + 판이 살짝 당겨짐
      ripples.push({ x: c.cx, y: c.cy, t: 0, amp: tier === 3 ? 10 : 6 });
      shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: 620, col: '#fff3c4', life: 0.7, w: 5 });
      zoomK = tier === 3 ? 0.06 : 0.032; zoomX = c.cx; zoomY = c.cy;
      dust.forEach(d => { const dx = d.x - c.cx, dy = d.y - c.cy, l = Math.hypot(dx, dy) || 1; d.kx = dx / l * (tier === 3 ? 260 : 150); d.ky = dy / l * (tier === 3 ? 260 : 150); });
    }
    if (tier >= 3) {  // 12개 이상: 판 전체가 하얗게 번쩍 + 세 겹 물결 + 색종이처럼 퍼지는 빛 조각
      shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: 900, col: '#ffffff', life: 0.9, w: 7 });
      ['#22d3ee', '#ff3d7f', '#ffd23f', '#3ddc84'].forEach(col => addParticles(c.cx, c.cy, col, 26, fxSkin, 2.1));
    }
  }

  let lastTs = performance.now();
  let fAcc = 0, fN = 0, slowRuns = 0;
  function gameLoop(ts) {
    const rawDt = (ts - lastTs) / 1000;
    const dt = Math.min(0.05, rawDt);
    lastTs = ts;

    if (timeUpT > 0) { timeUpT -= dt; if (timeUpT <= 0) showOver(); }
    if (hitStop > 0) { hitStop -= dt; if (running) { elapsed += dt; timeLeft -= dt; } } // 멈춤은 움직임만, 남은 시간은 그대로 흐름(제한 시간 공정)
    else if (running) {
      elapsed += dt;
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHud();
        endGame();
      } else {
        // Combo decay
        if (combo > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) {
            combo = 0;
          }
        }
        if (magnetTimer > 0) magnetTimer -= dt;
        if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);

        // Timed Boss & Mine Scaling
        if (elapsed >= 45 && !bossSpawnedAt60) {
          bossSpawnedAt60 = true;
          spawnOrb('boss');
          if (mines.length < 4) spawnMine();
        }
        if (elapsed >= 95 && !bossSpawnedAt120) {
          bossSpawnedAt120 = true;
          spawnOrb('boss');
          if (mines.length < 5) spawnMine();
        }

        // Keyboard movement support
        const kbSpd = (keys[' '] || keys['Shift']) ? 540 : 370;
        let kx = 0, ky = 0;
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) kx -= 1;
        if (keys['ArrowRight'] || keys['d'] || keys['D']) kx += 1;
        if (keys['ArrowUp'] || keys['w'] || keys['W']) ky -= 1;
        if (keys['ArrowDown'] || keys['s'] || keys['S']) ky += 1;
        if (kx !== 0 || ky !== 0) {
          kbCursor.active = true;
          const len = Math.hypot(kx, ky);
          kbCursor.x = Math.max(14, Math.min(W - 14, kbCursor.x + (kx / len) * kbSpd * dt));
          kbCursor.y = Math.max(14, Math.min(H - 14, kbCursor.y + (ky / len) * kbSpd * dt));
          addTrailPoint(kbCursor.x, kbCursor.y);
        }

        // Update Orbs
        orbs.forEach(o => {
          o.pulse += dt * 4;
          if (magnetTimer > 0 && o.kind !== 'boss') {
            const dx = magnetX - o.x, dy = magnetY - o.y;
            o.x += dx * 2.4 * dt;
            o.y += dy * 2.4 * dt;
          } else {
            o.x += o.vx * dt;
            o.y += o.vy * dt;
          }
          if (o.x < o.r + 12) { o.x = o.r + 12; o.vx = Math.abs(o.vx); }
          if (o.x > W - o.r - 12) { o.x = W - o.r - 12; o.vx = -Math.abs(o.vx); }
          if (o.y < o.r + 12) { o.y = o.r + 12; o.vy = Math.abs(o.vy); }
          if (o.y > H - o.r - 12) { o.y = H - o.r - 12; o.vy = -Math.abs(o.vy); }
        });

        // Update Mines & Check collision with active Lasso Line
        for (let i = 0; i < mines.length; i++) {
          const m = mines[i];
          m.rot += dt * 2.5;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x < m.r + 12) { m.x = m.r + 12; m.vx = Math.abs(m.vx); }
          if (m.x > W - m.r - 12) { m.x = W - m.r - 12; m.vx = -Math.abs(m.vx); }
          if (m.y < m.r + 12) { m.y = m.r + 12; m.vy = Math.abs(m.vy); }
          if (m.y > H - m.r - 12) { m.y = H - m.r - 12; m.vy = -Math.abs(m.vy); }

          // If player's active trail touches a mine, snap the line!
          if (trail.length >= 2) {
            for (let j = 0; j < trail.length - 1; j++) {
              if (distToSegment(m.x, m.y, trail[j], trail[j + 1]) < m.r + 3) {
                sfx('mine');
                brokenTrail = { pts: trail, life: 0.5, dy: 0 };
                trail = [];
                isDrawing = false;
                screenShake = 0.22;
                redFlash = 0.35;
                combo = 0;
                timeLeft = Math.max(0, timeLeft - 2.0);
                addParticles(m.x, m.y, '#ff8a1a', 18);
                buzz([40, 30, 40]);
                addFloat(m.x, m.y - 46, '-2초', '기뢰에 닿아 선이 끊겼어요', '#ff8a1a', 28);
                break;
              }
            }
          }
        }

        updateHud();
      }
    }

    // ── 연출 갱신(판정과 무관) ──
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 8 * dt;
      sw.life -= dt;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = cinches.length - 1; i >= 0; i--) {
      const c = cinches[i];
      c.t += dt;
      if (c.kind === 'catch' && !c.tied && c.t >= 0.18) knotTied(c);
      if (c.t > (c.kind === 'catch' ? 0.62 : 0.42)) cinches.splice(i, 1);
    }
    for (let i = rays.length - 1; i >= 0; i--) { rays[i].t += dt; if (rays[i].t >= rays[i].dur) rays.splice(i, 1); }
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t > 1.1) ripples.splice(i, 1); }
    if (boardFlash && (boardFlash.t += dt) >= boardFlash.dur) boardFlash = null;
    if (zoomK > 0) zoomK = Math.max(0, zoomK - dt * 0.22);
    if (brokenTrail) { brokenTrail.life -= dt; brokenTrail.dy += 140 * dt; if (brokenTrail.life <= 0) brokenTrail = null; }
    if (redFlash > 0) redFlash = Math.max(0, redFlash - dt);
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
    stepDust(dt);
    if (running && shownScore !== score) updateHud();
    if (overCount && !overCount.done) {  // 결과창 점수 차오름
      const k = Math.min(1, (performance.now() - overCount.t0) / 700), e = 1 - Math.pow(1 - k, 3);
      $('overScore').textContent = Math.round(overCount.to * e).toLocaleString() + '점';
      if (k >= 1) { overCount.done = true; if (overCount.newBest) { $('overNewBest').hidden = false; sfx('land'); } }
    }

    drawArena(ts);

    // 느린 기기: 프레임이 계속 30장 아래면 그림 배율을 한 단계 낮춤(게임 속도·판정은 그대로)
    if (rawDt > 0 && rawDt < 0.5) { fAcc += rawDt; fN++; }
    if (fN >= 90) {
      if (fAcc / fN > 0.031) { if (++slowRuns >= 2 && quality > 0) { quality--; slowRuns = 0; fitCanvas(true); } } else slowRuns = 0;
      fAcc = 0; fN = 0;
    }
    requestAnimationFrame(gameLoop);
  }

  // ───────── 그림: 미리 구운 그림(sprite) ─────────
  let S = 1, quality = 2;            // S = 캔버스 배율(기기 배율 × 보이는 크기, 최대 2). quality 2 → 0 으로 낮아지면 배율·먼지를 줄임
  let SPR = {}, bgCanvas = null;
  function mk(w, h, sc) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); const g = c.getContext('2d'); g.scale(sc, sc); return [c, g]; }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; }
  function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

  // 유리구슬: 바닥 번짐 → 바깥 빛 → 어두운 속 + 밝은 가장자리 → 속 불씨 → 위 반사광 → 아래 굴절 빛
  function bakeOrb(r, col, deco) {
    const half = r * 2.1, [c, g] = mk(half * 2, half * 2, S);
    g.translate(half, half);
    // 바닥 번짐(납작한 빛 웅덩이)
    g.save(); g.translate(0, r * 1.18); g.scale(1, 0.3);
    let gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7);
    gr.addColorStop(0, rgba(col, 0.42)); gr.addColorStop(0.5, rgba(col, 0.16)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.7, 0, 6.3); g.fill(); g.restore();
    // 바깥 빛
    gr = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.9);
    gr.addColorStop(0, rgba(col, 0.5)); gr.addColorStop(0.45, rgba(col, 0.14)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.9, 0, 6.3); g.fill();
    // 유리 몸: 속은 어둡고 가장자리가 밝음
    gr = g.createRadialGradient(0, r * 0.18, r * 0.1, 0, 0, r);
    gr.addColorStop(0, mix(col, '#0a0420', 0.62)); gr.addColorStop(0.62, mix(col, '#0a0420', 0.38));
    gr.addColorStop(0.86, col); gr.addColorStop(1, mix(col, '#ffffff', 0.55));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.clip();
    // 속 불씨
    gr = g.createRadialGradient(r * 0.06, r * 0.16, 0, r * 0.06, r * 0.16, r * 0.62);
    gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(0.22, mix(col, '#ffffff', 0.6)); gr.addColorStop(0.55, rgba(col, 0.55)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(r * 0.06, r * 0.16, r * 0.62, 0, 6.3); g.fill();
    // 아래쪽 굴절 빛(초승달)
    g.strokeStyle = rgba(mixHex(col, '#ffffff', 0.7), 0.6); g.lineWidth = r * 0.13; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, r * 0.76, 0.18 * Math.PI, 0.72 * Math.PI); g.stroke();
    // 위쪽 반사광
    g.save(); g.translate(-r * 0.34, -r * 0.46); g.rotate(-0.62); g.scale(1, 0.52);
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.42);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.42, 0, 6.3); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(r * 0.42, -r * 0.52, r * 0.07, 0, 6.3); g.fill();
    if (deco) deco(g, r);
    g.restore();
    g.strokeStyle = rgba(mixHex(col, '#ffffff', 0.6), 0.9); g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, r - 0.5, 0, 6.3); g.stroke();
    return { c, half };
  }
  function mixHex(a, b, t) { const A = hex(a), B = hex(b); const h = v => ('0' + Math.round(v).toString(16)).slice(-2); return '#' + h(A[0] + (B[0] - A[0]) * t) + h(A[1] + (B[1] - A[1]) * t) + h(A[2] + (B[2] - A[2]) * t); }
  function decoClock(g, r) {  // 시계: 흰 눈금판(바늘은 움직이게 따로 그림)
    g.fillStyle = 'rgba(6,30,18,0.55)'; g.beginPath(); g.arc(0, 0, r * 0.62, 0, 6.3); g.fill();
    g.strokeStyle = '#eafff3'; g.lineWidth = r * 0.1; g.beginPath(); g.arc(0, 0, r * 0.62, 0, 6.3); g.stroke();
    g.lineWidth = r * 0.08;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44); g.lineTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56); g.stroke(); }
  }
  function decoMagnet(g, r) {  // 자석: 말굽 모양(두 끝은 하늘·분홍)
    g.fillStyle = 'rgba(14,10,40,0.5)'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, 6.3); g.fill();
    g.lineCap = 'butt'; g.lineWidth = r * 0.3;
    g.strokeStyle = '#eef2ff'; g.beginPath(); g.arc(0, -r * 0.06, r * 0.36, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(-r * 0.36, -r * 0.07); g.lineTo(-r * 0.36, r * 0.22); g.moveTo(r * 0.36, -r * 0.07); g.lineTo(r * 0.36, r * 0.22); g.stroke();
    g.strokeStyle = '#22d3ee'; g.beginPath(); g.moveTo(-r * 0.36, r * 0.2); g.lineTo(-r * 0.36, r * 0.46); g.stroke();
    g.strokeStyle = '#ff3d7f'; g.beginPath(); g.moveTo(r * 0.36, r * 0.2); g.lineTo(r * 0.36, r * 0.46); g.stroke();
  }
  const KNOT = (() => { const a = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2; a.push([(Math.sin(t) + 2 * Math.sin(2 * t)) / 3, (Math.cos(t) - 2 * Math.cos(2 * t)) / 3]); } return a; })();
  function knotPath(g, z) { g.beginPath(); KNOT.forEach((p, i) => i ? g.lineTo(p[0] * z, p[1] * z) : g.moveTo(p[0] * z, p[1] * z)); g.closePath(); }
  function decoBoss(g, r) {  // 보스: 매듭 무늬 심장 + 가운데 눈(우리 그림)
    g.fillStyle = 'rgba(12,4,34,0.62)'; g.beginPath(); g.arc(0, 0, r * 0.8, 0, 6.3); g.fill();
    g.lineJoin = 'round';
    knotPath(g, r * 0.66); g.strokeStyle = 'rgba(176,107,255,0.55)'; g.lineWidth = r * 0.2; g.stroke();
    knotPath(g, r * 0.66); g.strokeStyle = '#e9d5ff'; g.lineWidth = r * 0.07; g.stroke();
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.3);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#ffd6f2'); gr.addColorStop(1, 'rgba(255,61,127,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 6.3); g.fill();
    g.fillStyle = '#1a0630'; g.beginPath(); g.ellipse(0, 0, r * 0.05, r * 0.15, 0, 0, 6.3); g.fill();
  }
  function bakeMine(r) {  // 기뢰: 쇠 가시 몸 + 주황 가장자리 빛
    const half = r + 16, [c, g] = mk(half * 2, half * 2, S);
    g.translate(half, half);
    let gr = g.createRadialGradient(0, 0, r * 0.5, 0, 0, half);
    gr.addColorStop(0, 'rgba(255,138,26,0.38)'); gr.addColorStop(1, 'rgba(255,138,26,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, half, 0, 6.3); g.fill();
    const spikes = 8;
    g.beginPath();
    for (let i = 0; i < spikes * 2; i++) { const rad = (i % 2 === 0) ? r + 6 : r - 5, a = (i * Math.PI) / spikes; if (i) g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    g.closePath();
    gr = g.createRadialGradient(-r * 0.3, -r * 0.35, 1, 0, 0, r + 6);
    gr.addColorStop(0, '#5a3418'); gr.addColorStop(0.45, '#22100a'); gr.addColorStop(1, '#0b0402');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = '#ff8a1a'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = 'rgba(255,214,160,0.75)'; g.lineWidth = 1;  // 가시 등줄기
    for (let i = 0; i < spikes; i++) { const a = (i * 2 * Math.PI) / spikes; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45); g.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3)); g.stroke(); }
    g.fillStyle = '#120603'; g.beginPath(); g.arc(0, 0, r * 0.46, 0, 6.3); g.fill();
    g.strokeStyle = '#a8551a'; g.lineWidth = 1.5; g.stroke();
    return { c, half };
  }
  function bakeGlow(r, col, a) {
    const [c, g] = mk(r * 2, r * 2, S);
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.35, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return { c, half: r };
  }
  // 배경: 깊은 밤 + 먼 성운(색 구름 여러 겹) + 아주 먼 별 + 가장자리 어둠. 한 장으로 구워 둠.
  function bakeBg() {
    const [c, b] = mk(W + 16, H + 16, S);
    const w = W + 16, h = H + 16;
    let g = b.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, '#0b0626'); g.addColorStop(0.55, '#120a36'); g.addColorStop(1, '#060316');
    b.fillStyle = g; b.fillRect(0, 0, w, h);
    let sd = 20261213; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };  // 배경 전용 난수(게임 난수와 무관)
    const cols = ['#3b1d8f', '#0e6f8c', '#7a1f6b', '#1c3fa0', '#0f8a7a', '#5b2bb5'];
    b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 17; i++) {  // 성운 띠: 왼쪽 아래 → 오른쪽 위로 흐르는 구름
      const t = (i % 13) / 12, x = w * (0.05 + 0.9 * t) + (rnd() - 0.5) * 140, y = h * (0.82 - 0.62 * t) + (rnd() - 0.5) * 170, r = 110 + rnd() * 170;
      const cg = b.createRadialGradient(x, y, 0, x, y, r);
      const col = cols[i % cols.length];
      cg.addColorStop(0, rgba(col, 0.34)); cg.addColorStop(0.5, rgba(col, 0.13)); cg.addColorStop(1, rgba(col, 0));
      b.fillStyle = cg; b.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 5; i++) {  // 성운 속 밝은 심
      const x = w * (0.2 + 0.6 * rnd()), y = h * (0.25 + 0.5 * rnd()), r = 40 + rnd() * 60;
      const cg = b.createRadialGradient(x, y, 0, x, y, r);
      cg.addColorStop(0, 'rgba(190,150,255,0.16)'); cg.addColorStop(1, 'rgba(190,150,255,0)');
      b.fillStyle = cg; b.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 150; i++) {  // 아주 먼 별
      const x = rnd() * w, y = rnd() * h, s = rnd();
      b.fillStyle = `rgba(${200 + Math.round(rnd() * 55)},${210 + Math.round(rnd() * 45)},255,${(0.25 + s * 0.55).toFixed(2)})`;
      const r = s > 0.93 ? 1.3 : s > 0.6 ? 0.8 : 0.5;
      b.beginPath(); b.arc(x, y, r, 0, 6.3); b.fill();
      if (s > 0.96) { b.fillRect(x - 4, y - 0.3, 8, 0.6); b.fillRect(x - 0.3, y - 4, 0.6, 8); }
    }
    b.globalCompositeOperation = 'source-over';
    // 올가미 판 바닥: 아주 흐린 고리 무늬(밧줄을 던지는 마당)
    b.strokeStyle = 'rgba(140,120,255,0.07)'; b.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) { b.beginPath(); b.ellipse(w / 2, h / 2, w * 0.14 * i, h * 0.14 * i, 0, 0, 6.3); b.stroke(); }
    const v = b.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) / 2);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,0,10,0.72)');
    b.fillStyle = v; b.fillRect(0, 0, w, h);
    return c;
  }
  function bakeAll() {
    SPR = {
      cyan: bakeOrb(15, '#22d3ee'), pink: bakeOrb(15, '#ff3d7f'), gold: bakeOrb(17, '#ffd23f'),
      clock: bakeOrb(17, '#3ddc84', decoClock), magnet: bakeOrb(17, '#c9d4ff', decoMagnet), boss: bakeOrb(34, '#b06bff', decoBoss),
      mine: bakeMine(16),
      gCyan: bakeGlow(20, '#22d3ee', 0.9), gPink: bakeGlow(20, '#ff3d7f', 0.9), gGold: bakeGlow(20, '#ffd23f', 0.9), gGreen: bakeGlow(20, '#3ddc84', 0.9),
      gWhite: bakeGlow(20, '#ffffff', 0.9), gRed: bakeGlow(14, '#ff2a2a', 1), gViolet: bakeGlow(20, '#b06bff', 0.9), gOrange: bakeGlow(20, '#ff8a1a', 0.9),
      big: bakeGlow(64, '#ffd98a', 0.8), dust: bakeGlow(3, '#dfe6ff', 0.9)
    };
    bgCanvas = bakeBg();
  }
  // 가장자리 빛 띠(네 변). 그라데이션은 한 번 만들어 다시 씀.
  const edgeCache = {};
  function edgeGlow(col, a, t) {
    const key = col + t;
    let e = edgeCache[key];
    if (!e) {
      const mkg = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${col},0.9)`); g.addColorStop(0.45, `rgba(${col},0.28)`); g.addColorStop(1, `rgba(${col},0)`); return g; };
      e = edgeCache[key] = [mkg(0, 0, 0, t), mkg(0, H, 0, H - t), mkg(0, 0, t, 0), mkg(W, 0, W - t, 0)];
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = e[0]; ctx.fillRect(-8, -8, W + 16, t + 8);
    ctx.fillStyle = e[1]; ctx.fillRect(-8, H - t, W + 16, t + 8);
    ctx.fillStyle = e[2]; ctx.fillRect(-8, -8, t + 8, H + 16);
    ctx.fillStyle = e[3]; ctx.fillRect(W - t, -8, t + 8, H + 16);
    ctx.globalAlpha = 1;
  }
  const GLOW = { cyan: 'gCyan', pink: 'gPink', gold: 'gGold', clock: 'gGreen', magnet: 'gWhite', boss: 'gViolet' };
  function spr(s, x, y, k) { const d = s.half * 2 * (k || 1); ctx.drawImage(s.c, x - d / 2, y - d / 2, d, d); }
  // 늘리지 않고 기기 픽셀에 맞춰 그대로 찍기(가장 빠른 길). 판이 당겨지는 중(zoom)에는 늘려 그림.
  let flat = true, shx = 0, shy = 0, baseX = 0, baseY = 0;
  function blit(s, x, y) {
    if (!flat) { spr(s, x, y, 1); return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(s.c, Math.round(x * S + baseX - s.c.width / 2), Math.round(y * S + baseY - s.c.height / 2));
    ctx.setTransform(S, 0, 0, S, baseX, baseY);
  }

  // 화면 크기·기기 배율에 맞춰 캔버스 픽셀 수를 정함(게임 좌표 W×H 는 그대로)
  function fitCanvas(force) {
    const cw = canvas.getBoundingClientRect().width || W;
    viewSc = cw / W;
    const cap = quality === 2 ? Math.min(2, Math.floor(Math.sqrt(1.3e6 / (W * H)) * 8) / 8) : quality === 1 ? 1.25 : 1;  // 최대 2배, 다만 칠할 픽셀은 130만 개까지(프레임 시간 지키기)
    const want = Math.max(1, Math.min(cap, Math.round(viewSc * (window.devicePixelRatio || 1) * 8) / 8));
    if (!force && Math.abs(want - S) < 0.01 && bgCanvas) return;
    S = want;
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S);
    bakeAll();
    drawLegend();
  }
  let fitT = 0;
  window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitCanvas, 120); });

  // 안내창 그림(이모지 대신 게임 속 그림 그대로)
  function drawLegend() {
    document.querySelectorAll('canvas[data-ic]').forEach(cv => {
      const ids = cv.dataset.ic.split(','), d = Math.min(2, window.devicePixelRatio || 1), cell = 26;
      cv.width = ids.length * cell * d; cv.height = cell * d;
      cv.style.width = ids.length * cell + 'px'; cv.style.height = cell + 'px';
      const g = cv.getContext('2d'); g.scale(d, d);
      ids.forEach((id, i) => {
        const s = SPR[id]; if (!s) return;
        const base = id === 'mine' ? 16 + 8 : id === 'boss' ? 34 : 17, k = 11 / base, dd = s.half * 2 * k;
        g.drawImage(s.c, i * cell + cell / 2 - dd / 2, cell / 2 - dd / 2 - (id === 'mine' ? 0 : 1), dd, dd);
        if (id === 'mine') { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(i * cell + cell / 2, cell / 2, 2, 0, 6.3); g.fill(); }
        if (id === 'clock') { g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(i * cell + cell / 2, cell / 2 - 1); g.lineTo(i * cell + cell / 2, cell / 2 - 5.5); g.moveTo(i * cell + cell / 2, cell / 2 - 1); g.lineTo(i * cell + cell / 2 + 3, cell / 2 - 1); g.stroke(); }
      });
    });
  }

  // 먼지 2겹: 먼 것(작고 느림)·가까운 것(크고 조금 빠름). 연출 전용 난수.
  let dust = [];
  for (let i = 0; i < 64; i++) {
    const near = i >= 44;
    dust.push({ x: Math.random() * W, y: Math.random() * H, near, r: near ? 1.6 + Math.random() * 1.6 : 0.7 + Math.random() * 0.7, a: near ? 0.16 + Math.random() * 0.2 : 0.22 + Math.random() * 0.3, vx: (near ? 13 : 5) * (0.6 + Math.random() * 0.8), vy: -(near ? 7 : 3) * (0.5 + Math.random()), ph: Math.random() * 6.3, kx: 0, ky: 0 });
  }
  function stepDust(dt) {
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      d.x += (d.vx + d.kx) * dt; d.y += (d.vy + d.ky) * dt; d.ph += dt * 1.3;
      d.kx *= 1 - Math.min(1, dt * 3); d.ky *= 1 - Math.min(1, dt * 3);
      if (d.x > W + 6) d.x = -6; else if (d.x < -6) d.x = W + 6;
      if (d.y < -6) d.y = H + 6; else if (d.y > H + 6) d.y = -6;
    }
  }

  // 빛 밧줄: 넓은 빛(덧그리기 2겹) + 굵기가 변하는 몸 + 꼬임 무늬 심. shadowBlur 는 쓰지 않음.
  const PAL = {
    '': { glow: '#22d3ee', body: () => '#35dcf2', core: '#ffffff', dash: [7, 4] },
    fire: { glow: '#ff6a1a', body: i => (i % 3 ? '#ff5a1a' : '#ff8a2a'), core: '#fff1b8', dash: [5, 5] },
    candy: { glow: '#ff5fa8', body: i => ((i >> 1) % 2 ? '#ff3d9a' : '#ffb3d6'), core: '#ffffff', dash: [9, 9] },
    rainbow: { glow: '#ffffff', body: (i, t) => `hsl(${(i * 9 + t * 160) % 360},100%,62%)`, core: '#ffffff', dash: [7, 4] }
  };
  function tracePath(pts, closed) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    if (closed) ctx.closePath();
  }
  function drawRope(pts, pal, wBase, closed, alpha, widthAt, tnow) {
    if (pts.length < 2) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = pal.glow;
    tracePath(pts, closed);
    ctx.globalAlpha = alpha * 0.3; ctx.lineWidth = wBase * 2.7; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    const n = pts.length, last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % n], wf = widthAt ? widthAt(i, n) : 1;
      ctx.globalAlpha = alpha * Math.min(1, 0.25 + wf);
      ctx.strokeStyle = pal.body(i, tnow); ctx.lineWidth = wBase * wf;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(1.3, wBase * 0.3);
    ctx.setLineDash(pal.dash); ctx.lineDashOffset = -tnow * 70;
    tracePath(pts, closed); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  function drawKnot(x, y, z, col, alpha, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * 0.35; ctx.globalCompositeOperation = 'lighter';
    knotPath(ctx, z); ctx.strokeStyle = col; ctx.lineWidth = z * 0.42; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
    ctx.strokeStyle = col; ctx.lineWidth = z * 0.2; ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, z * 0.08); ctx.stroke();
    // 매듭 끝 두 가닥
    ctx.strokeStyle = col; ctx.lineWidth = z * 0.14;
    ctx.beginPath(); ctx.moveTo(-z * 0.5, z * 0.75); ctx.lineTo(-z * 0.95, z * 1.3); ctx.moveTo(z * 0.5, z * 0.75); ctx.lineTo(z * 0.95, z * 1.3); ctx.stroke();
    ctx.restore();
  }
  const FONT_BIG = '"Black Han Sans","Noto Sans KR",sans-serif', FONT_TAG = '"Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  function bakeFloat(ft) {
    ctx.font = `400 ${ft.size}px ${FONT_BIG}`; const bw = ft.big ? ctx.measureText(ft.big).width : 0;
    ctx.font = `700 ${ft.tsize}px ${FONT_TAG}`; const tw = ft.tag ? ctx.measureText(ft.tag).width : 0;
    const pw = tw + ft.tsize * 1.1, ph = ft.tsize * 1.55, pad = Math.max(6, ft.size * 0.2);
    const w = Math.max(bw + pad * 2, ft.tag ? pw + 4 : 0), bigH = ft.big ? ft.size * 1.12 : 0, h = bigH + (ft.tag ? ph + 4 : 0) + pad;
    const [c, g] = mk(w, h, S);
    g.textAlign = 'center'; g.lineJoin = 'round';
    if (ft.big) {
      g.font = `400 ${ft.size}px ${FONT_BIG}`; g.textBaseline = 'alphabetic';
      g.strokeStyle = '#070314'; g.lineWidth = Math.max(4, ft.size * 0.16); g.strokeText(ft.big, w / 2, pad / 2 + ft.size * 0.95);
      g.fillStyle = ft.col; g.fillText(ft.big, w / 2, pad / 2 + ft.size * 0.95);
    }
    if (ft.tag) {
      const x0 = w / 2 - pw / 2, y0 = pad / 2 + bigH + 2, rr = ph / 2;
      g.fillStyle = 'rgba(7,3,20,0.8)'; g.beginPath();
      g.moveTo(x0 + rr, y0); g.arcTo(x0 + pw, y0, x0 + pw, y0 + ph, rr); g.arcTo(x0 + pw, y0 + ph, x0, y0 + ph, rr); g.arcTo(x0, y0 + ph, x0, y0, rr); g.arcTo(x0, y0, x0 + pw, y0, rr); g.closePath(); g.fill();
      g.font = `700 ${ft.tsize}px ${FONT_TAG}`; g.textBaseline = 'middle';
      g.fillStyle = ft.big ? '#f1ecff' : ft.col; g.fillText(ft.tag, w / 2, y0 + ph / 2 + 1);
    }
    // ft.y = 큰 숫자의 글자 밑줄 자리. 그림 가운데가 어디에 오는지(oy)
    ft.spr = { c, w, h, oy: h / 2 - (pad / 2 + (ft.big ? ft.size * 0.95 : ph / 2)) }; ft.sprS = S;
  }
  const easeIn = k => k * k * k, easeOut = k => 1 - Math.pow(1 - k, 3);

  function drawArena(ts) {
    const tnow = (ts || performance.now()) / 1000;
    shx = 0; shy = 0;
    if (screenShake > 0) {
      shx = (Math.random() - 0.5) * 14;
      shy = (Math.random() - 0.5) * 14;
    }
    baseX = Math.round(shx * S); baseY = Math.round(shy * S);
    flat = !(zoomK > 0);
    ctx.setTransform(S, 0, 0, S, baseX, baseY);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    if (!flat) { const z = 1 + zoomK; ctx.translate(zoomX, zoomY); ctx.scale(z, z); ctx.translate(-zoomX, -zoomY); }

    // 배경(성운·먼 별을 미리 구운 한 장, 늘리지 않고 찍음) + 먼지 2겹
    if (flat) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgCanvas, baseX - Math.round(8 * S), baseY - Math.round(8 * S)); ctx.setTransform(S, 0, 0, S, baseX, baseY); }
    else ctx.drawImage(bgCanvas, -8, -8, W + 16, H + 16);
    ctx.fillStyle = '#dfe6ff';
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      if (quality === 0 && (i & 1)) continue;
      ctx.globalAlpha = d.a * (0.7 + 0.3 * Math.sin(d.ph));
      if (d.near) blit(SPR.dust, d.x, d.y); else ctx.fillRect(d.x, d.y, d.r, d.r);
    }
    ctx.globalAlpha = 1;

    // 마지막 10초: 가장자리 색(10초 호박색 느린 박동 → 5초 빨강 빠른 박동). 가장자리 띠만 칠함.
    if (running && timeLeft <= 10) {
      const hot = timeLeft <= 5, beat = 0.5 + 0.5 * Math.sin(tnow * Math.PI * (hot ? 4 : 2));
      edgeGlow(hot ? '255,40,40' : '255,170,40', (hot ? 0.34 : 0.2) + beat * (hot ? 0.34 : 0.2), hot ? 84 : 64);
    }

    // 자석이 끌어당기는 자리 표시
    if (magnetTimer > 0) {
      ctx.strokeStyle = '#8be9ff'; ctx.lineWidth = 2;
      for (let k = 0; k < 2; k++) {
        const ph = ((tnow * 1.6) + k * 0.5) % 1;
        ctx.globalAlpha = 0.5 * ph;
        ctx.beginPath(); ctx.arc(magnetX, magnetY, 58 - 44 * ph, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 0.5; spr(SPR.gCyan, magnetX, magnetY, 0.9);
      ctx.globalAlpha = 1;
    }

    // 5개 이상: 판에 번지는 빛(단계마다 넓이·세기가 다름)
    if (boardFlash) {
      const k = boardFlash.t / boardFlash.dur, a = (1 - k) * (1 - k);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * (boardFlash.tier === 1 ? 0.6 : 0.8);
      spr(SPR.big, boardFlash.x, boardFlash.y, (boardFlash.tier === 1 ? 3.2 : boardFlash.tier === 2 ? 6 : 9) * (0.5 + 0.5 * easeOut(k)));
      if (boardFlash.tier >= 2) { ctx.globalAlpha = a * (boardFlash.tier === 3 ? 0.3 : 0.13); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-8, -8, W + 16, H + 16); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // 빛살
    if (rays.length) {
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      rays.forEach(r => {
        const k = r.t / r.dur, a = r.a + r.spin * r.t, l0 = r.len * easeOut(k) * 0.35, l1 = r.len * easeOut(k);
        ctx.globalAlpha = (1 - k) * 0.6; ctx.strokeStyle = r.col; ctx.lineWidth = 5 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * l0, r.y + Math.sin(a) * l0); ctx.lineTo(r.x + Math.cos(a) * l1, r.y + Math.sin(a) * l1); ctx.stroke();
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    // 닫힌 고리: 0.18초 동안 조여들며 코어를 끌고 가 매듭으로 묶임 / 빈 고리는 회색으로 풀림 / 기뢰는 빨갛게 끊김
    cinches.forEach(c => {
      if (c.kind === 'catch') {
        if (c.t < 0.18) {
          const k = c.t / 0.18, s = 1 - 0.93 * easeIn(k);
          ctx.save(); ctx.translate(c.cx, c.cy); ctx.scale(s, s); ctx.translate(-c.cx, -c.cy);
          tracePath(c.poly, true);
          ctx.fillStyle = rgba(c.col, 0.3 * (1 - k * 0.5)); ctx.fill();
          ctx.restore();
          const pts = c.poly.map(p => ({ x: c.cx + (p.x - c.cx) * s, y: c.cy + (p.y - c.cy) * s }));
          drawRope(pts, { glow: c.col, body: () => c.col, core: '#ffffff', dash: [7, 4] }, 5 + 5 * k, true, 1, null, tnow);
        }
      } else if (c.kind === 'empty') {
        const k = c.t / 0.42, s = 1 + 0.1 * easeOut(k);
        ctx.save(); ctx.translate(c.cx, c.cy + 26 * k * k); ctx.scale(s, s); ctx.translate(-c.cx, -c.cy);
        ctx.globalAlpha = (1 - k) * 0.85; ctx.strokeStyle = c.col; ctx.lineWidth = 4 - 2 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.setLineDash([10 - 6 * k, 5 + 14 * k]);
        tracePath(c.poly, false); ctx.stroke();
        ctx.setLineDash([]); ctx.restore(); ctx.globalAlpha = 1;
      } else {
        const k = c.t / 0.42;
        tracePath(c.poly, true);
        ctx.fillStyle = `rgba(255,60,40,${(0.3 * (1 - k)).toFixed(3)})`; ctx.fill();
        ctx.save(); ctx.translate(0, 60 * k * k);
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = c.col; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.setLineDash([12, 9]);
        tracePath(c.poly, true); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); ctx.globalAlpha = 1;
      }
    });

    // 퍼지는 고리 빛
    shockwaves.forEach(sw => {
      ctx.strokeStyle = sw.col;
      ctx.globalAlpha = Math.max(0, Math.min(1, sw.life * 2));
      ctx.lineWidth = sw.w || 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // 코어(유리구슬). 그림은 미리 구운 것, 맥박·불씨 깜박임만 프레임마다.
    const nowMs = performance.now();
    const rip = ripples.length ? ripples[ripples.length - 1] : null;
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      let k = (o.r + Math.sin(o.pulse) * 1.8) / o.r;
      const age = (nowMs - (o.born || 0)) / 220;
      if (age < 1 && age >= 0) { const e = age - 1; k *= 1 + 2.2 * e * e * e + 1.2 * e * e; }  // 나타날 때 살짝 부풀었다 자리 잡음
      let ox = o.x, oy = o.y;
      if (rip) {  // 큰 포획 물결: 그림만 바깥으로 살짝 밀렸다 돌아옴
        const dx = o.x - rip.x, dy = o.y - rip.y, dd = Math.hypot(dx, dy) || 1, f = dd - rip.t * 1100;
        if (f > -150 && f < 60) { const wv = Math.cos((f + 45) / 105 * Math.PI / 2) * rip.amp * Math.max(0, 1 - rip.t); ox += dx / dd * wv; oy += dy / dd * wv; k *= 1 + wv * 0.012; }
      }
      o._dx = ox; o._dy = oy;
      const pk = k; k = (age < 1 && age >= 0) ? k * o.r / (o.r + Math.sin(o.pulse) * 1.8) : 1;  // 몸은 늘리지 않고 찍음(맥박은 불씨 빛으로)
      o._p = pk;
      if (k === 1) blit(SPR[o.kind] || SPR.cyan, ox, oy); else spr(SPR[o.kind] || SPR.cyan, ox, oy, k);
      if (o.kind === 'clock') {  // 시곗바늘
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        const a1 = o.pulse * 0.9, a2 = o.pulse * 0.075;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a1) * o.r * 0.44 * k, oy + Math.sin(a1) * o.r * 0.44 * k);
        ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a2) * o.r * 0.3 * k, oy + Math.sin(a2) * o.r * 0.3 * k); ctx.stroke();
      } else if (o.kind === 'boss') {  // 보호막 조각 = 남은 횟수(이모지·숫자 대신)
        const hitK = o.hitT ? Math.max(0, 1 - (nowMs - o.hitT) / 300) : 0;
        ctx.lineCap = 'round';
        for (let s = 0; s < o.maxHp; s++) {
          const a0 = o.pulse * 0.35 + s * (Math.PI * 2 / o.maxHp) + 0.22, a1 = a0 + Math.PI * 2 / o.maxHp - 0.44, on = s < o.hp;
          ctx.strokeStyle = on ? (hitK > 0 ? '#ffffff' : '#e9d5ff') : 'rgba(176,107,255,0.25)';
          ctx.lineWidth = on ? 4.5 : 2;
          ctx.beginPath(); ctx.arc(ox, oy, o.r * k + 9 + hitK * 6, a0, a1); ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < orbs.length; i++) {  // 속 불씨 깜박임
      const o = orbs[i];
      ctx.globalAlpha = 0.34 + 0.3 * Math.sin(o.pulse);
      spr(SPR[GLOW[o.kind]] || SPR.gCyan, o._dx + o.r * 0.06, o._dy + o.r * 0.16, o.r / 20 * (0.8 + 0.22 * Math.sin(o.pulse)));
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;

    // 끌려가는 코어(잡힌 것): 고리와 함께 가운데로 모이며 작아짐
    cinches.forEach(c => {
      if (c.kind !== 'catch' || c.t >= 0.18) return;
      const k = c.t / 0.18, s = 1 - easeIn(k);
      c.ghosts.forEach(g => {
        const x = c.cx + (g.x - c.cx) * s, y = c.cy + (g.y - c.cy) * s;
        ctx.globalAlpha = 1; spr(SPR[g.kind] || SPR.cyan, x, y, 1.12 - 0.55 * k);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.5 * k;
        spr(SPR[GLOW[g.kind]] || SPR.gCyan, x, y, g.r / 20 * (1 + k));
        ctx.globalCompositeOperation = 'source-over';
      });
      ctx.globalAlpha = 1;
    });

    // 기뢰: 구운 가시 몸(돌아감) + 흐린 경고 고리 + 깜박이는 빨간 불
    const blinkOn = (nowMs % 600) < 300;
    mines.forEach(m => {
      ctx.globalAlpha = 0.3; ctx.strokeStyle = '#ff8a1a'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
      spr(SPR.mine, 0, 0, 1);
      ctx.restore();
      if (blinkOn) { ctx.globalCompositeOperation = 'lighter'; blit(SPR.gRed, m.x, m.y); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = blinkOn ? '#ff3a3a' : '#4a0d0d';
      ctx.beginPath(); ctx.arc(m.x, m.y, 4.2, 0, Math.PI * 2); ctx.fill();
    });

    // 끊긴 선: 기뢰는 빨갛게, 열린 선은 회색으로 아래로 떨어지며 사라짐
    if (brokenTrail && brokenTrail.pts.length >= 2) {
      ctx.save();
      ctx.translate(0, brokenTrail.dy);
      ctx.globalAlpha = Math.min(1, brokenTrail.life / 0.3);
      ctx.strokeStyle = brokenTrail.grey ? '#8890a0' : '#ff3b3b'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash([10, 7]);
      tracePath(brokenTrail.pts, false);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 올가미 선 = 빛 밧줄 (lnSkin: '' 기본 청록 · fire 불꽃 · candy 사탕 줄무늬 · rainbow 무지개)
    if (trail.length >= 2) {
      const n = trail.length, full = n >= MAX_TRAIL;
      const pal = PAL[lnSkin] || PAL[''];
      // 굵기: 꼬리는 가늘고 머리는 굵게 + 천천히 그은 곳은 도톰하게, 빨리 그은 곳은 가늘게 + 살아 있는 물결
      const widthAt = (i, len) => {
        const u = len > 1 ? i / (len - 1) : 1, sp = trail[i + 1] ? (trail[i + 1].s || 0) : 0;
        const taper = (len > 30 ? 0.3 : 0.55) + (len > 30 ? 0.7 : 0.45) * Math.min(1, u * (len > 30 ? 2.2 : 1.4));
        const speedF = 1.3 - 0.55 * Math.min(1, sp / 2600);
        return taper * speedF * (1 + 0.13 * Math.sin(i * 0.8 - tnow * 9));
      };
      drawRope(trail, pal, 6.2, false, 1, widthAt, tnow);
      // 밧줄 머리: 빛나는 끝
      const hd = trail[n - 1];
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9;
      spr(lnSkin === 'fire' ? SPR.gOrange : lnSkin === 'candy' ? SPR.gPink : lnSkin === 'rainbow' ? SPR.gWhite : SPR.gCyan, hd.x, hd.y, 0.8 + 0.12 * Math.sin(tnow * 18));
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;

      // 시작 고리(여기로 돌아오면 닫힘). 줄이 다 차면 빨갛게 깜박(끝이 잘려 나가는 중)
      const first = trail[0];
      const warn = full && (nowMs % 300) < 150;
      ctx.strokeStyle = full ? (warn ? '#ff3b3b' : '#ff9a9a') : '#ffd23f';
      ctx.lineWidth = full ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(first.x, first.y, (full ? 15 : 12) + Math.sin(tnow * 6) * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = full ? '#ff9a9a' : '#fff3b0';
      ctx.beginPath(); ctx.arc(first.x, first.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }

    // 매듭: 0.18초에 툭 묶여 부풀었다가 작아지며 빛 실이 되어 떠남
    cinches.forEach(c => {
      if (c.kind !== 'catch' || c.t < 0.16) return;
      const u = (c.t - 0.16) / 0.46, pop = u < 0.2 ? 1 + 0.7 * (1 - u / 0.2) : 1;
      const z = (13 + Math.min(12, c.n) * 1.9) * pop * (u > 0.45 ? 1 - (u - 0.45) / 0.55 * 0.75 : 1);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 1 - u) * 0.9;
      spr(c.tier ? SPR.gGold : SPR.gWhite, c.cx, c.cy, z / 9);
      ctx.globalCompositeOperation = 'source-over';
      drawKnot(c.cx, c.cy, z, c.col, Math.max(0, 1 - u * u), u * 1.4 + c.n);
    });

    // 빛 조각(밝게 덧그리기)
    ctx.globalCompositeOperation = 'lighter';
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      if (p.shape === 'star') {  // 별 터짐: 5각 별 + 흰 테두리
        const R = p.r * 1.9, r2 = R * 0.45;
        for (let k = 0; k < 10; k++) { const rr = k % 2 ? r2 : R, a = p.rot + k * Math.PI / 5; ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1; ctx.stroke();
      } else if (p.shape === 'heart') {  // 하트 뿅: 분홍 하트 + 하이라이트
        const s = p.r * 0.75;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * 0.4);
        ctx.fillStyle = '#ff5fa8';
        ctx.moveTo(0, s * 1.4);
        ctx.bezierCurveTo(-s * 2.2, 0, -s * 1.3, -s * 1.9, 0, -s * 0.7);
        ctx.bezierCurveTo(s * 1.3, -s * 1.9, s * 2.2, 0, 0, s * 1.4);
        ctx.fill();
        ctx.fillStyle = '#ffffffcc'; ctx.beginPath(); ctx.arc(-s * 0.6, -s * 0.6, s * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        ctx.arc(p.x, p.y, p.r * Math.max(0.3, p.life / p.maxLife), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 떠오르는 글: 큰 숫자 한 줄 + 작은 꼬리표. 글자는 처음 한 번만 그려 두고(구운 그림) 프레임마다 찍기만 함.
    floatTexts.forEach(ft => {
      if (!ft.spr || ft.sprS !== S) bakeFloat(ft);
      const age = ft.max - ft.life;
      ctx.globalAlpha = Math.min(1, ft.life * 2.2);
      const cx = Math.max(ft.spr.w / 2 + 4, Math.min(W - ft.spr.w / 2 - 4, ft.x)), cy = ft.y + ft.spr.oy;
      if (age < 0.14 && ft.big) { const pop = 1.45 - 0.45 * (age / 0.14); ctx.drawImage(ft.spr.c, cx - ft.spr.w * pop / 2, cy - ft.spr.h * pop / 2, ft.spr.w * pop, ft.spr.h * pop); }
      else if (flat) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ft.spr.c, Math.round(cx * S + baseX - ft.spr.c.width / 2), Math.round(cy * S + baseY - ft.spr.c.height / 2)); ctx.setTransform(S, 0, 0, S, baseX, baseY); }
      else ctx.drawImage(ft.spr.c, cx - ft.spr.w / 2, cy - ft.spr.h / 2, ft.spr.w, ft.spr.h);
    });
    ctx.globalAlpha = 1;

    // 기뢰: 가장자리 빨간 비네트
    if (redFlash > 0) edgeGlow('255,30,30', 0.8 * redFlash / 0.35, 110);

    // 12개 이상: 판 전체가 하얗게 번쩍
    if (boardFlash && boardFlash.tier === 3 && boardFlash.t < 0.22) {
      ctx.globalAlpha = 0.6 * (1 - boardFlash.t / 0.22); ctx.fillStyle = '#fff8e0'; ctx.fillRect(-8, -8, W + 16, H + 16); ctx.globalAlpha = 1;
    }

    // 게임 끝: 시간 끝!
    if (timeUpT > 0) {
      const k = Math.min(1, (0.9 - timeUpT) / 0.15);
      ctx.fillStyle = `rgba(5,2,15,${(0.55 * k).toFixed(3)})`; ctx.fillRect(-8, -8, W + 16, H + 16);
      ctx.save();
      ctx.translate(W / 2, H / 2); const sc = 1.4 - 0.4 * k; ctx.scale(sc, sc);
      ctx.font = '400 84px "Black Han Sans","Noto Sans KR",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = k * 0.35; ctx.lineWidth = 22; ctx.strokeStyle = '#ff3d7f'; ctx.strokeText('시간 끝!', 0, 0);
      ctx.globalAlpha = k;
      ctx.lineWidth = 9; ctx.strokeStyle = '#070314'; ctx.strokeText('시간 끝!', 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillText('시간 끝!', 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  // Pointer & Touch Events
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener('mousedown', e => {
    if (!running) return;
    isDrawing = true;
    trail = [];
    const pt = getCanvasCoords(e);
    addTrailPoint(pt.x, pt.y);
  });
  window.addEventListener('mousemove', e => {
    if (!running || !isDrawing) return;
    const pt = getCanvasCoords(e);
    addTrailPoint(pt.x, pt.y);
  });
  let failHints = 0;
  function releaseLine() { // 열린 선에서 손을 떼면 처음 3번은 이유를 알려 줌
    if (running && isDrawing && trail.length >= 12 && failHints < 3) { failHints++; const p = trail[trail.length - 1]; brokenTrail = { pts: trail.slice(), life: 0.4, dy: 0, grey: 1 }; addFloat(p.x, p.y - 30, '', '선을 시작점까지 이어야 잡혀요', '#c8cde0', 0); }
    isDrawing = false; trail = [];
  }
  window.addEventListener('mouseup', releaseLine);

  canvas.addEventListener('touchstart', e => {
    if (!running) return;
    e.preventDefault();
    isDrawing = true;
    trail = [];
    const pt = getCanvasCoords(e);
    addTrailPoint(pt.x, pt.y);
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    if (!running || !isDrawing) return;
    e.preventDefault();
    const pt = getCanvasCoords(e);
    addTrailPoint(pt.x, pt.y);
  }, { passive: false });

  window.addEventListener('touchend', releaseLine);

  window.addEventListener('keydown', e => {
    // 시작 화면·결과창이 떠 있으면 스페이스/엔터 = 시작(입력칸·버튼에 포커스면 그대로 둠)
    if ((e.key === ' ' || e.key === 'Enter') && !running && timeUpT <= 0) {
      const a = document.activeElement, tag = a && a.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || (a && a.isContentEditable);
      const startUp = !$('startOverlay').hidden;
      const overUp = !$('overOverlay').hidden;
      if (!typing && (startUp || (overUp && performance.now() - overShownAt > 600))) {
        e.preventDefault(); startGame(); return;
      }
      if (!typing && overUp) { e.preventDefault(); return; }
    }
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key) && running) {
      e.preventDefault();
    }
    keys[e.key] = true;
  });
  window.addEventListener('keyup', e => { keys[e.key] = false; });

  // UI Buttons
  $('btnStartGame').onclick = startGame;
  $('btnRetry').onclick = startGame;

  $('btnDailySeed').onclick = function() {
    isDaily = true;
    this.classList.add('on');
    $('btnFreeSeed').classList.remove('on');
    if (running) startGame();
  };
  $('btnFreeSeed').onclick = function() {
    isDaily = false;
    this.classList.add('on');
    $('btnDailySeed').classList.remove('on');
    if (running) startGame();
  };
  $('btnMute').onclick = function() {
    muted = !muted;
    this.setAttribute('aria-pressed', muted);
    this.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  };

  $('btnShareResult').onclick = function() {
    const modeLabel = isDaily ? `오늘의 판(${getKstDay()})` : '연습 판';
    const url = (isDaily && typeof window.challengeUrl === 'function') ? challengeUrl(score) : location.origin + location.pathname;
    const text = `5락실 네온 올가미 ${modeLabel}: ${score.toLocaleString()}점 (최대 ${maxCombo}콤보 · 한 번에 ${maxCatchOneLoop}개)\n이겨 볼래? ${url}`;
    if (typeof window.shareLink === 'function') {
      window.shareLink('5락실 네온 올가미', url, text);
    } else if (navigator.share) {
      navigator.share({ title: '5락실 네온 올가미', text, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.textContent = '기록 복사됨!';
        setTimeout(() => { this.textContent = '기록 공유'; }, 2000);
      });
    }
  };

  // 테스트용: 주소 끝 #nldebug → window.__nl (디버그 판은 순위에 안 올림)
  if (location.hash === '#nldebug') {
    window.__nlDebug = true;
    window.__nl = { start: startGame, loop: pts => resolveLoop(pts), orbs: () => orbs, mines: () => mines, state: () => ({ score, timeLeft, combo, running }), end: () => { timeLeft = 0; }, fx: () => ({ S, quality, cinches: cinches.length, W, H }) };
  }

  // Seed some background preview orbs before game starts
  fitCanvas(true);
  for (let i = 0; i < 9; i++) spawnOrb();
  requestAnimationFrame(gameLoop);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitCanvas());
})();

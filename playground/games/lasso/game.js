// 네온 올가미 (BK가 안티그래비티로 만든 오리지널 게임을 5락실 틀에 맞춰 옮김, 2026-11-16)
// 오늘의 판 = 시작 배치를 KST 날짜로 고정 + 순위(submitScore). 연습 = 순위 없음. 코인은 Bonus.played 만.
(function(){
  const G = 'lasso';
  const canvas = document.getElementById('nlCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Synthesized Retro Arcade Sound Engine (Web Audio API - 100% procedural, zero external files)
  let muted = false;
  let actx = null;
  function sfx(type) {
    if (muted) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const now = actx.currentTime;

      if (type === 'catch') {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(380, now);
        o.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.connect(g); g.connect(actx.destination);
        o.start(now); o.stop(now + 0.15);
      } else if (type === 'super') {
        [523.25, 659.25, 783.99, 1046.5].forEach((fr, idx) => {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = 'square';
          o.frequency.setValueAtTime(fr, now + idx * 0.045);
          g.gain.setValueAtTime(0.07, now + idx * 0.045);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.16);
          o.connect(g); g.connect(actx.destination);
          o.start(now + idx * 0.045); o.stop(now + idx * 0.045 + 0.16);
        });
      } else if (type === 'mine') {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(190, now);
        o.frequency.linearRampToValueAtTime(65, now + 0.25);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        o.connect(g); g.connect(actx.destination);
        o.start(now); o.stop(now + 0.26);
      } else if (type === 'boss') {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(240, now);
        o.frequency.exponentialRampToValueAtTime(960, now + 0.3);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        o.connect(g); g.connect(actx.destination);
        o.start(now); o.stop(now + 0.32);
      }
    } catch(e) {}
  }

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
  document.getElementById('hudBest').textContent = bestScore.toLocaleString();

  // 휴대폰 세로 화면은 640×750, 그 밖은 800×600 (넓이는 둘 다 48만 픽셀로 같게)
  const PORTRAIT = matchMedia('(max-width:560px)').matches;
  const W = PORTRAIT ? 640 : 800, H = PORTRAIT ? 750 : 600;
  canvas.width = W; canvas.height = H;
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
  let loopFlash = null;              // 방금 닫힌 고리 채움 빛
  let dyingOrbs = [];                // 잡혀서 커지며 사라지는 코어
  let brokenTrail = null;            // 기뢰에 끊겨 떨어지는 선
  let redFlash = 0;                  // 가장자리 빨간 비네트
  let timeUpT = 0;                   // 'TIME UP!' 보여 주는 남은 시간
  let overShownAt = 0;               // 결과창 뜬 시각(다시 하기 600ms 잠금)
  let prevBest = 0;

  // Entities
  let orbs = [];
  let mines = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];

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

    if (kind === 'boss') {
      orbs.push({
        kind: 'boss', col: '#b06bff', r: 34, hp: 3, maxHp: 3, basePts: 1000,
        x: W / 2, y: 90, vx: Math.cos(ang) * 75, vy: Math.sin(ang) * 75, pulse: 0
      });
      addFloatText(W / 2, 130, '⚠️ 보스 출현! 고리로 3번 감싸세요!', '#b06bff', 22);
      return;
    }

    if (kind === 'clock') {
      orbs.push({
        kind: 'clock', col: '#3ddc84', r: 17, hp: 1, basePts: 200,
        x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6
      });
      return;
    }

    if (kind === 'magnet') {
      orbs.push({
        kind: 'magnet', col: '#ffffff', r: 17, hp: 1, basePts: 200,
        x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6
      });
      return;
    }

    const meta = ORB_TYPES.find(t => t.id === kind) || ORB_TYPES[0];
    orbs.push({
      kind: meta.id, col: meta.col, r: meta.r, hp: 1, basePts: meta.basePts,
      x, y, vx: Math.cos(ang) * spdBase, vy: Math.sin(ang) * spdBase, pulse: rng() * 6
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

  function addParticles(x, y, col, count, shape) {
    count = Math.min(count, Math.max(0, 420 - particles.length));  // 프레임 지키기 상한
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 210;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2.5 + Math.random() * 4, col, life: 0.45 + Math.random() * 0.35, maxLife: 0.8, shape, rot: Math.random() * 6.3
      });
    }
  }

  function addFloatText(x, y, text, col, size) {
    y = Math.max(50, Math.min(H - 40, y));
    // 살아 있는 글자와 겹치면 위로 30씩 밀기
    const gap = Math.max(30, Math.ceil(13 / ((canvas.getBoundingClientRect().width || W) / W)) + 8); // 줄 간격 = 화면 글자 크기 + 여유
    for (let k = 0; k < 6; k++) {
      if (!floatTexts.some(f => Math.abs(f.y - y) < gap - 2 && Math.abs(f.x - x) < 260)) break;
      y -= gap;
    }
    if (y < 36) y = 36;
    if (floatTexts.some(f => f.text === text && f.life > 0.7)) return; // 같은 글자 두 줄 막기
    const sc = (canvas.getBoundingClientRect().width || W) / W; // 휴대폰에서 줄어든 캔버스: 글자가 화면에서 13px 이상
    floatTexts.push({ x, y, text, col: col || '#ffd23f', size: Math.max(size || 20, Math.ceil(13 / sc)), life: 1.15 });
    if (floatTexts.length > 12) floatTexts.shift();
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
    loopFlash = null; dyingOrbs = []; brokenTrail = null; redFlash = 0; hitStop = 0; timeUpT = 0; failHints = 0;

    for (let i = 0; i < 11; i++) spawnOrb();
    for (let i = 0; i < 2; i++) spawnMine();

    document.getElementById('startOverlay').hidden = true;
    document.getElementById('overOverlay').hidden = true;
    updateHud();
    // 점수·시간 칸과 판이 한 화면에 보이게(사이트 머리띠는 scroll-margin-top 으로 피함)
    const hud = document.querySelector('.nl-hud'), st = document.getElementById('nlStage');
    if (hud && st) {
      const hr = hud.getBoundingClientRect(), sr = st.getBoundingClientRect();
      if (hr.top < 60 || sr.bottom > innerHeight) hud.scrollIntoView({ block: 'start' });
    }
  }

  function endGame() {
    running = false;
    isDrawing = false;
    trail = [];
    prevBest = bestScore;

    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch(e) {}
      document.getElementById('hudBest').textContent = bestScore.toLocaleString();
    }

    // 오늘의 판만 순위에 올림(submitScore 가 첫 플레이 코인·미션도 처리). 연습은 미션·첫 플레이만.
    if (isDaily && !window.__nlDebug && typeof window.submitScore === 'function') { try { window.submitScore(score); } catch(e) {} }
    else if (window.Bonus && typeof window.Bonus.played === 'function') { try { window.Bonus.played(G); } catch(e) {} }

    document.getElementById('overBadge').textContent = isDaily ? `오늘의 공식 판 (${getKstDay()})` : '무한 랜덤 연습 판';
    document.getElementById('overTitle').textContent = score >= 50000 ? '👑 SUPERNOVA MASTER!' : score >= 25000 ? '⚡ NEON LASSO ACE!' : 'TIME OVER!';
    document.getElementById('overScore').textContent = score.toLocaleString() + ' PTS';
    document.getElementById('overMaxCombo').textContent = maxCombo + '콤보';
    document.getElementById('overMaxCatch').textContent = maxCatchOneLoop + '개';
    document.getElementById('overPureCount').textContent = pureLoopCount + '회';
    document.getElementById('overBossCount').textContent = bossKillCount + '회';

    let msg = '한 번에 5마리 이상 묶는 슈퍼노바(시간 +3초)를 노리면 기록이 수직 상승합니다!';
    if (score >= 60000) msg = '경이로운 올가미 컨트롤입니다! 오늘의 순위표 최상위권 실력이에요!';
    else if (pureLoopCount >= 5) msg = '같은 색만 골라 묶는 순수 공명(x2.0) 활용이 아주 날카로웠습니다!';
    document.getElementById('overComment').textContent = msg;
    document.getElementById('overNewBest').hidden = !(score > prevBest && score > 0);
    timeUpT = 0.9;  // 'TIME UP!' 을 0.9초 보여 준 뒤 결과창(gameLoop 에서 띄움)
  }

  function showOver() {
    const btn = document.getElementById('btnRetry');
    btn.disabled = true;  // 끌던 손가락 오탭 방지
    overShownAt = performance.now();
    setTimeout(() => { btn.disabled = false; }, 600);
    document.getElementById('overOverlay').hidden = false;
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

    if (trail.length > 0) {
      const last = trail[trail.length - 1];
      if (Math.hypot(x - last.x, y - last.y) < 7) return;
    }

    trail.push({ x, y });
    if (trail.length > MAX_TRAIL) trail.shift();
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
      loopFlash = { poly, col: '255,60,40', life: 0.35 };
      redFlash = 0.35;
      addFloatText(cx, cy, '💣 기뢰 포획! 시간 -4초 · 콤보 초기화!', '#ff8a1a', 21);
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

    if (caught.length === 0) return;

    const count = caught.length;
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
    caught.forEach(({ orb, idx }) => {
      baseSum += orb.basePts;
      addParticles(orb.x, orb.y, orb.col, 20, fxSkin);
      if (orb.kind !== 'boss' || orb.hp <= 1) dyingOrbs.push({ x: orb.x, y: orb.y, r: orb.r, col: orb.col, life: 0.15 });

      if (orb.kind === 'clock') {
        timeLeft += 4.0;
        addFloatText(orb.x, orb.y - 18, '⏳ 시간 +4.0초!', '#3ddc84', 20);
      } else if (orb.kind === 'magnet') {
        magnetTimer = 3.8;
        magnetX = Math.max(60, Math.min(W - 60, cx)); magnetY = Math.max(60, Math.min(H - 60, cy));
        addFloatText(orb.x, orb.y - 18, '🧲 자석 발동! 고리 자리로 끌어당김!', '#22d3ee', 21);
      }

      if (orb.kind === 'boss') {
        orb.hp--;
        sfx('boss');
        if (orb.hp <= 0) {
          bossKillCount++;
          score += 3000;
          timeLeft += 5.0;
          addParticles(orb.x, orb.y, '#ffd23f', 45, fxSkin);
          addFloatText(orb.x, orb.y, '👑 보스 격파! +3,000점 & +5초!', '#ffd23f', 24);
          orbs.splice(idx, 1);
        } else {
          addFloatText(orb.x, orb.y, `👾 보스 타격! (남은 보호막 ${orb.hp})`, '#b06bff', 19);
        }
      } else {
        orbs.splice(idx, 1);
      }
    });

    // Score Formula: BaseSum * Count * ComboMult * PureMult
    const pureMult = isPure ? 2.0 : 1.0;
    const loopPts = Math.round(baseSum * count * comboMult * pureMult);
    score += loopPts;

    // 고리 닫힘 손맛: 채움 빛 + 흔들림 + 큰 포획은 잠깐 멈춤
    loopFlash = { poly, col: count >= 5 ? '255,210,63' : isPure ? '61,220,132' : '34,211,238', life: 0.35 };
    screenShake = Math.max(screenShake, 0.06 + 0.03 * count);
    if (count >= 3) hitStop = 0.04;

    // Supernova bonus for 5+ orbs in a single loop
    if (count >= 5) {
      sfx('super');
      timeLeft += 3.0;
      screenShake = 0.28;
      shockwaves.push({ x: cx, y: cy, r: 10, maxR: 340, col: '#ffd23f', life: 0.55 });
      addFloatText(cx, cy - 26, `🌟 SUPERNOVA (${count}마리)! +${loopPts.toLocaleString()}점 & +3초!`, '#ffd23f', 23);
    } else {
      sfx('catch');
      shockwaves.push({ x: cx, y: cy, r: 10, maxR: 160, col: isPure ? '#3ddc84' : '#22d3ee', life: 0.4 });
      const tag = isPure ? `✨순수 공명(x2)! +${loopPts.toLocaleString()}점` : `${count}마리 포획! +${loopPts.toLocaleString()}점`;
      addFloatText(cx, cy, tag, isPure ? '#3ddc84' : '#ffffff', Math.min(30, 18 + count * 2));
    }

    // Respawn orbs to keep arena lively
    while (orbs.length < 11 + Math.min(5, Math.floor(elapsed / 25))) {
      spawnOrb();
    }
    updateHud();
  }

  function updateHud() {
    document.getElementById('hudScore').textContent = score.toLocaleString();
    document.getElementById('hudTime').textContent = Math.max(0, timeLeft).toFixed(1) + 's';
    const mult = Math.min(4.0, 1 + Math.floor(combo / 3) * 0.25).toFixed(2);
    document.getElementById('hudCombo').innerHTML = `x${mult}<span class="cc"> (${combo})</span>`;
  }

  let lastTs = performance.now();
  function gameLoop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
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
                addFloatText(m.x, m.y, '⚡ 기뢰 접촉! 올가미 끊김 (-2초)', '#ff8a1a', 20);
                break;
              }
            }
          }
        }

        updateHud();
      }
    }

    // Update Particles, Shockwaves, FloatTexts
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
    if (loopFlash && (loopFlash.life -= dt) <= 0) loopFlash = null;
    if (brokenTrail) { brokenTrail.life -= dt; brokenTrail.dy += 140 * dt; if (brokenTrail.life <= 0) brokenTrail = null; }
    if (redFlash > 0) redFlash = Math.max(0, redFlash - dt);
    for (let i = dyingOrbs.length - 1; i >= 0; i--) { if ((dyingOrbs[i].life -= dt) <= 0) dyingOrbs.splice(i, 1); }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 32 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    drawArena();
    requestAnimationFrame(gameLoop);
  }

  // 바닥: 미리 그린 그림(캔버스 크기는 고정이라 한 번만). 프레임마다 그라데이션을 새로 만들지 않음.
  let bgCanvas = null, vigCanvas = null;
  function buildBg() {
    bgCanvas = document.createElement('canvas'); bgCanvas.width = W; bgCanvas.height = H;
    const b = bgCanvas.getContext('2d');
    const g = b.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, '#160a33'); g.addColorStop(1, '#05020f');
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    b.strokeStyle = '#3a2b6e2a'; b.lineWidth = 1; b.beginPath();
    for (let x = 40; x < W; x += 40) { b.moveTo(x + 0.5, 0); b.lineTo(x + 0.5, H); }
    for (let y = 40; y < H; y += 40) { b.moveTo(0, y + 0.5); b.lineTo(W, y + 0.5); }
    b.stroke();
    const v = b.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
    b.fillStyle = v; b.fillRect(0, 0, W, H);
    // 기뢰 때 빨간 비네트도 미리 그림(알파만 바꿔 덧그림)
    vigCanvas = document.createElement('canvas'); vigCanvas.width = W; vigCanvas.height = H;
    const r = vigCanvas.getContext('2d');
    const rv = r.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2);
    rv.addColorStop(0, 'rgba(255,30,30,0)'); rv.addColorStop(1, 'rgba(255,30,30,0.85)');
    r.fillStyle = rv; r.fillRect(0, 0, W, H);
  }
  buildBg();

  function drawArena() {
    ctx.save();
    if (screenShake > 0) {
      const sx = (Math.random() - 0.5) * 14;
      const sy = (Math.random() - 0.5) * 14;
      ctx.translate(sx, sy);
    }

    // Background (미리 그린 그림 한 장)
    ctx.drawImage(bgCanvas, -8, -8, W + 16, H + 16);

    // 자석이 끌어당기는 자리 표시
    if (magnetTimer > 0) {
      const t = performance.now() / 1000;
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 10);
      ctx.beginPath(); ctx.arc(magnetX, magnetY, 26 + 10 * ((t * 2) % 1), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 방금 닫힌 고리: 채움 빛 + 흰 테두리가 줄어들며 사라짐
    if (loopFlash) {
      const k = loopFlash.life / 0.35, poly = loopFlash.poly;
      let fx = 0, fy = 0; poly.forEach(p => { fx += p.x; fy += p.y; }); fx /= poly.length; fy /= poly.length;
      ctx.save();
      ctx.translate(fx, fy); const sc = 0.75 + 0.25 * k; ctx.scale(sc, sc); ctx.translate(-fx, -fy);
      ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
      ctx.fillStyle = `rgba(${loopFlash.col},${(0.22 * k + 0.08 * k).toFixed(3)})`; ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${k.toFixed(3)})`; ctx.lineWidth = 2 + 4 * k; ctx.stroke();
      ctx.restore();
    }

    // Shockwaves
    shockwaves.forEach(sw => {
      ctx.strokeStyle = sw.col;
      ctx.globalAlpha = Math.max(0, sw.life * 2);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // 잡힌 코어: 0.15초 동안 1.0→1.8배 커지며 사라짐
    dyingOrbs.forEach(d => {
      const k = d.life / 0.15, r = d.r * (1.8 - 0.8 * k);
      ctx.globalAlpha = k; ctx.fillStyle = d.col;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Draw Orbs
    orbs.forEach(o => {
      const r = o.r + Math.sin(o.pulse) * 1.8;
      ctx.save();
      ctx.translate(o.x, o.y);

      // Outer Neon Glow
      const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
      grad.addColorStop(0, o.col);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      // Core Body
      ctx.fillStyle = o.col;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.28, -r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fill();

      if (o.kind === 'clock' || o.kind === 'magnet' || o.kind === 'boss') {
        ctx.font = o.kind === 'boss' ? '24px sans-serif' : '15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const icon = o.kind === 'clock' ? '⏳' : o.kind === 'magnet' ? '🧲' : `👾${o.hp}`;
        ctx.fillText(icon, 0, 1);
      }
      ctx.restore();
    });

    // Draw Spiky Mines (주황 가시 + 어두운 심 + 깜박이는 빨간 점 + 흐린 경고 고리)
    const blinkOn = (performance.now() % 600) < 300;
    mines.forEach(m => {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalAlpha = 0.25; ctx.strokeStyle = '#ff8a1a'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(0, 0, m.r + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.rotate(m.rot);
      ctx.strokeStyle = '#ff8a1a';
      ctx.fillStyle = '#1a0d05';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = (i % 2 === 0) ? m.r + 5 : m.r - 4;
        const a = (i * Math.PI) / spikes;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = blinkOn ? '#ff2a2a' : '#4a0d0d';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 기뢰에 끊긴 선: 빨갛게 아래로 떨어지며 사라짐
    if (brokenTrail && brokenTrail.pts.length >= 2) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, brokenTrail.life / 0.3);
      ctx.strokeStyle = brokenTrail.grey ? '#8890a0' : '#ff3b3b'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      brokenTrail.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y + brokenTrail.dy) : ctx.moveTo(p.x, p.y + brokenTrail.dy));
      ctx.stroke();
      ctx.restore();
    }

    // Draw Lasso Trail (lnSkin: '' 기본 청록 · fire 불꽃 · candy 사탕 줄무늬 · rainbow 무지개)
    if (trail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // 줄이 길면 맨 끝 12선분은 흐리게(곧 사라질 부분) — 줄 길이 규칙(MAX_TRAIL)은 그대로
      const TAIL = trail.length > 30 ? 12 : 0;
      const full = trail.length >= MAX_TRAIL;
      const skinCol = lnSkin === 'fire' ? '#ff4d1a' : lnSkin === 'candy' ? '#ff3d9a' : lnSkin === 'rainbow' ? '#ffffff' : '#22d3ee';
      for (let i = 0; i < TAIL; i++) {
        const a = trail[i], b = trail[i + 1];
        ctx.globalAlpha = 0.2 + 0.8 * (i / TAIL);
        ctx.strokeStyle = skinCol; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const tr = TAIL ? trail.slice(TAIL) : trail;
      ctx.beginPath();
      tr.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      const tnow = performance.now() / 1000;
      if (lnSkin === 'rainbow') {
        ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12;
        for (let i = 1; i < tr.length; i++) {
          const a = tr[i - 1], b = tr[i];
          ctx.strokeStyle = `hsl(${(i * 9 + tnow * 160) % 360},100%,62%)`;
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.beginPath(); tr.forEach((pt, idx) => idx ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 1.6; ctx.stroke();
      } else if (lnSkin === 'candy') {
        ctx.shadowColor = '#ff5fa8'; ctx.shadowBlur = 14;
        ctx.strokeStyle = '#ff3d9a'; ctx.lineWidth = 7; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.setLineDash([9, 9]); ctx.lineDashOffset = -tnow * 40;
        ctx.strokeStyle = '#fff4fa'; ctx.lineWidth = 5; ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1.5; ctx.stroke();
      } else if (lnSkin === 'fire') {
        ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 18;
        ctx.strokeStyle = '#ff4d1a'; ctx.lineWidth = 8; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 1.6; ctx.stroke();
      } else {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Start Anchor Ring so player sees where to close the loop
      // 줄이 다 차면 시작 고리가 빨갛게 깜박(끝이 잘려 나가는 중)
      const first = trail[0];
      const warn = full && (performance.now() % 300) < 150;
      ctx.strokeStyle = full ? (warn ? '#ff3b3b' : '#ff9a9a') : '#ffd23f';
      ctx.lineWidth = full ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(first.x, first.y, full ? 15 : 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Particles (밝게 덧그리기)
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
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Draw Floating Score Texts
    floatTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `800 ${ft.size}px "Noto Sans KR", sans-serif`;
      ctx.textAlign = 'center';
      if (ft.w == null) ft.w = ctx.measureText(ft.text).width;
      const tx = Math.max(ft.w / 2 + 10, Math.min(W - ft.w / 2 - 10, ft.x));  // 가장자리에서 안 잘리게
      ctx.strokeStyle = '#070314';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, tx, ft.y);
      ctx.fillStyle = ft.col;
      ctx.fillText(ft.text, tx, ft.y);
      ctx.restore();
    });

    // 기뢰: 가장자리 빨간 비네트
    if (redFlash > 0) { ctx.globalAlpha = redFlash / 0.35; ctx.drawImage(vigCanvas, -8, -8, W + 16, H + 16); ctx.globalAlpha = 1; }

    // 게임 끝: TIME UP!
    if (timeUpT > 0) {
      const k = Math.min(1, (0.9 - timeUpT) / 0.15);
      ctx.fillStyle = `rgba(5,2,15,${(0.55 * k).toFixed(3)})`; ctx.fillRect(-8, -8, W + 16, H + 16);
      ctx.save();
      ctx.translate(W / 2, H / 2); const sc = 1.4 - 0.4 * k; ctx.scale(sc, sc);
      ctx.font = '900 72px "Black Han Sans","Noto Sans KR",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = k;
      ctx.lineWidth = 8; ctx.strokeStyle = '#070314'; ctx.strokeText('TIME OVER!', 0, 0);
      ctx.shadowColor = '#ff3d7f'; ctx.shadowBlur = 24; ctx.fillStyle = '#ffffff'; ctx.fillText('TIME OVER!', 0, 0);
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
    if (running && isDrawing && trail.length >= 12 && failHints < 3) { failHints++; const p = trail[trail.length - 1]; brokenTrail = { pts: trail.slice(), life: 0.4, dy: 0, grey: 1 }; addFloatText(p.x, p.y, '선을 시작점까지 이어야 잡혀요!', '#c8cde0', 18); }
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
      const startUp = !document.getElementById('startOverlay').hidden;
      const overUp = !document.getElementById('overOverlay').hidden;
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
  document.getElementById('btnStartGame').onclick = startGame;
  document.getElementById('btnRetry').onclick = startGame;

  document.getElementById('btnDailySeed').onclick = function() {
    isDaily = true;
    this.classList.add('on');
    document.getElementById('btnFreeSeed').classList.remove('on');
    if (running) startGame();
  };
  document.getElementById('btnFreeSeed').onclick = function() {
    isDaily = false;
    this.classList.add('on');
    document.getElementById('btnDailySeed').classList.remove('on');
    if (running) startGame();
  };
  document.getElementById('btnMute').onclick = function() {
    muted = !muted;
    this.setAttribute('aria-pressed', muted);
    this.textContent = muted ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
  };

  document.getElementById('btnShareResult').onclick = function() {
    const modeLabel = isDaily ? `오늘의 판(${getKstDay()})` : '무한 랜덤 판';
    const url = (isDaily && typeof window.challengeUrl === 'function') ? challengeUrl(score) : location.origin + location.pathname;
    const text = `🧲 5락실 네온 올가미 ${modeLabel}: ${score.toLocaleString()}점 (최대 ${maxCombo}콤보 · 한 번에 ${maxCatchOneLoop}개)\n이겨 볼래? ${url}`;
    if (typeof window.shareLink === 'function') {
      window.shareLink('5락실 네온 올가미', url, text);
    } else if (navigator.share) {
      navigator.share({ title: '5락실 네온 올가미', text, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.textContent = '✅ 기록 복사됨!';
        setTimeout(() => { this.textContent = '📤 내 기록 공유하기'; }, 2000);
      });
    }
  };

  // 테스트용: 주소 끝 #nldebug → window.__nl (디버그 판은 순위에 안 올림)
  if (location.hash === '#nldebug') {
    window.__nlDebug = true;
    window.__nl = { start: startGame, loop: pts => resolveLoop(pts), orbs: () => orbs, mines: () => mines, state: () => ({ score, timeLeft, combo, running }), end: () => { timeLeft = 0; } };
  }

  // Seed some background preview orbs before game starts
  for (let i = 0; i < 9; i++) spawnOrb();
  requestAnimationFrame(gameLoop);
})();

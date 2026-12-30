// 네온 올가미 (BK가 안티그래비티로 만든 오리지널 게임을 5락실 틀에 맞춰 옮김, 2026-11-16)
// 오늘의 판 = 시작 배치를 KST 날짜로 고정 + 순위(submitScore). 연습 = 순위 없음. 코인은 Bonus.played 만.
// 2026-12-13 장르 1위 기준 재검 1라운드: 그림(유리구슬 코어·성운·먼지·빛 밧줄, 기기 배율)·손맛(조여 묶이는 매듭 → 빛 실 → 점수 칸)·
//   마지막 10초 긴장·떠오르는 글 정리. **판정·점수·시간·난수 흐름은 그대로**: 게임 난수(rng)는 spawnOrb/spawnMine 만 쓰고,
//   연출은 모두 Math.random 과 performance.now 로만 돈다(같은 시드·같은 입력이면 옛 판과 점수가 같음).
// 2026-12-13 재검 2라운드: 판 그림(잔결 성운·반짝이는 먼 별·앞쪽 빛망울·판 테두리 빛·코어 바닥 반사와 숨쉬기)·
//   큰 고리 때 판 전체 반응(물결·흔들림·그림만 멈춤·단계 글씨)·프레임 시간(배치 그리기, 레이아웃 강제 없앰).
//   새 연출도 게임 상태(점수·시간·코어 위치·hitStop·screenShake)를 건드리지 않음. 움직임 줄이기 설정이면 흔들림·당김·물결 밀림을 끔.
// 2026-12-13 재검 3라운드: 그림 전용 먼 층(흐린 코어 무리·빛 먼지 줄기, 전용 난수, 잡히지 않음)·코어 그림만 키움(판정 그대로)·판 시작 쏟아짐(그림만)·
//   휴대폰 판 중 스크롤 막기·단계 글씨 위 기뢰·레티나 상한 2.4·판 도중 다시 굽기 미루기. 게임 난수·판정·점수·시간은 그대로.
// 2026-12-13 재검 4라운드: 캔버스 배율 = 필요 배율까지(저장 픽셀 상한 PX_MAX)·먼 무리 밝기·점 수·넓은 PC 빛 띠·잡힌 자리 빈자리 고리(모두 그림만)·
//   판 중 document 전체 끌기 막기(단추·링크는 탭만)·판 테두리 빛을 미리 칠한 둘레 조각의 불투명도로(판 box-shadow 를 바꾸면 매 프레임 판 전체 다시 칠함)·
//   5개 이상 판 빛을 늘려 찍던 큰 그림 대신 방사형 채우기 한 번. 게임 난수·판정·점수·시간은 그대로.
// 2026-12-13 재검 5라운드: 큰 캔버스(앞 배율이 뒤의 1.35배 넘고 220만 px 넘을 때)는 배경 층을 뒤 캔버스(nlBg, 배율 1)에 따로 그리고 앞은 투명하게 비워
//   코어·선·기뢰·글씨만 고해상도로·글씨와 겹친 기뢰는 다시 그리지 않고 기뢰 자리만 글씨 반투명+기뢰 테두리·빈자리 고리 3개·0.25초·
//   휴대폰 판 중 touchmove 는 단추 위에서도 막고 단추는 10px 안 탭만·판 중 문서 스크롤 잠금(스크롤 막대 끌기). 게임 난수·판정·점수·시간은 그대로.
Object.defineProperty(window, '__toastTop', { configurable: true, get: () => (document.fullscreenElement || document.documentElement.classList.contains('lsm')) ? true : 4 }); /* 사이트 알림: 머리띠 위 한 줄(가로 꽉 채우기는 오른쪽 위 작게) → 결과창 버튼을 안 가림(build.py Bonus.toast) */
(function(){
  const G = 'lasso';
  const canvas = document.getElementById('nlCanvas');
  if (!canvas) return;
  // 재검 5라운드: 배경 층(성운·먼 별·먼 무리·빛 띠·줄기·먼지·판 물결·판 빛·빛살·빈자리 고리·퍼지는 고리·빛 조각)은 뒤 캔버스(nlBg)에 배율 1(800×600)로,
  //   코어·선·기뢰·글씨만 앞 캔버스(nlCanvas, 투명)에 고해상도로. 앞 캔버스 배율이 뒤보다 충분히 클 때만 나눔(split).
  const bgEl = document.getElementById('nlBg');
  const mctx = canvas.getContext('2d'), bctx = bgEl ? bgEl.getContext('2d', { alpha: false }) : null;
  let ctx = mctx;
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
      if (actx.state!=='running') actx.resume();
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
  const NARROW = matchMedia('(max-width:560px)');
  let W = NARROW.matches ? 640 : 800, H = NARROW.matches ? 750 : 600;
  const setAr = () => $('nlPlay').style.setProperty('--ar', W + '/' + H); setAr();
  // 휴대폰을 돌리거나 창 폭이 바뀌면 판 모양도 따라 바꿈. 판 도중에는 그대로 두고(코어·점수가 흔들리지 않게, 양옆이 비어도 늘어나지 않음) 끝난 뒤에.
  //   (2026-12-28 시험관: 세로로 열고 가로로 돌리면 그림이 1.56배 옆으로 늘어났음) 바뀌면 true → 부른 쪽이 fitCanvas(true)
  function pickBoard() {
    const w = NARROW.matches ? 640 : 800; if (w === W) return false;
    const h = w === 640 ? 750 : 600, kx = w / W, ky = h / H; W = w; H = h; setAr();
    [orbs, mines, dust, stars, bokeh, SWARM].forEach(L => L.forEach(o => { o.x *= kx; o.y *= ky; }));
    STREAMS.forEach(streamLut); for (const k in edgeCache) delete edgeCache[k];
    kbCursor.x = W / 2; kbCursor.y = H / 2; rectC = null;
    return true;
  }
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
  // 재검 2라운드 연출(그림만): 흔들림·그림 멈춤·판 물결·단계 글씨. 게임 시간·판정과 무관.
  const RMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const calm = () => !!(RMQ && RMQ.matches);     // 움직임 줄이기
  let fxShake = { a: 0, t: 0, dur: 0, ang: 0 };  // 판 흔들림(게임 좌표 px)
  let freezeUntil = 0, freezeEnd = 0;           // 그림 멈춤(performance.now 기준). 코어·기뢰 그림만 멈추고 게임은 그대로 흐름
  let waves = [];                                // 판 전체로 퍼지는 물결(빛 띠 + 별·먼지·코어 그림이 밀림)
  let banner = null;                             // 5·8·12개 단계 글씨
  let introT0 = 0, introOrbs = []; const INTRO_GAP = 0.022, INTRO_FLY = 0.38;  // 판 시작 쏟아짐(그림만): 코어마다 0.022초 차이, 0.38초 비행 → 0.6초
  function kick(a, dur) {
    if (calm()) return;
    const left = fxShake.dur > 0 ? fxShake.a * Math.max(0, 1 - fxShake.t / fxShake.dur) : 0;
    if (a < left) return;
    fxShake = { a, t: 0, dur, ang: Math.random() * 6.283 };
  }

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
  addEventListener('load', loadSkins); addEventListener('bonus-look', loadSkins);
  // 계절 꾸미기 = 하나에 파일 하나(/js/skin/lasso-<ln|fx>-<id>.js), 고른 사람만 받아 옴. 쓰는 법은 docs/SHOP_CALENDAR.md
  const PARTS = {};
  function part(k, id) {
    if (!id) return null;
    const n = 'lasso-' + k + '-' + id; if (PARTS[n]) return PARTS[n];
    const f = window.NRS && window.NRS[n]; return f ? PARTS[n] = f(LSA) : null;
  }
  // 계절 옷(파는 것 아님: 기본 모습이 철마다 저절로 갈아입음, static/js/skin/lasso-s-<계절>.js): 성운 색·별자리·먼 무리 색·네 귀에 걸친 가지만.
  //   옷을 껐거나 파일이 아직이면 SEA = null = 원래 모습 그대로. 판 도중에는 바꾸지 않음(판 시작할 때와 파일이 온 때만 확인)
  let SN = '', SEA = null, COR = [];
  function season() { let n = ''; try { n = Bonus.season('lasso'); } catch(e) {} const o = part('s', n); if (!o) n = ''; if (n === SN) return false; SN = n; SEA = o;
    // 시작·끝 덮개: 글자 뒤는 그대로 어둡고 네 귀만 비침(옷을 끄면 원래 CSS). 끝 화면은 기록 줄이 양 끝까지 닿아 옆이 더 넓게 어두움
    for (const [q, g] of [['startOverlay', '68% 62% at 50% 46%,rgba(10,5,24,.9) 45%'], ['overOverlay', '92% 62% at 50% 40%,rgba(10,5,24,.9) 62%']]) $(q).style.background = o ? `radial-gradient(${g},rgba(10,5,24,.36))` : '';
    return true; }
  addEventListener('bonus-look', () => { if (!running && timeUpT <= 0 && season()) bakeBack(); });
  // 조각 하나 넣기(계절 꾸미기용). mv(p, dt) 가 움직임(없으면 vx·vy), dr(g, p, u) 가 그림(가운데가 조각 자리, u = 남은 목숨 1→0)
  function addBit(o) { if (particles.length < 420) { const p = { x: 0, y: 0, vx: 0, vy: 0, r: 4, col: '#ffffff', life: 0.8, rot: 0, ...o }; p.maxLife = p.maxLife || p.life; particles.push(p); } }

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
      x, y, r: 16, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, rot: 0, born: elapsed
    });
  }

  function addParticles(x, y, col, count, shape, speed) {
    count = Math.min(count, Math.max(0, 420 - particles.length));  // 프레임 지키기 상한
    const sm = speed || 1, Q = part('fx', shape);
    if (Q) { Q.pop(x, y, col, count, sm); return; }
    if (shape === 'fwk') { fwkShell(x, y, col, count > 40 ? 190 : count > 8 ? 104 + 26 * sm : 40, count > 40 ? 40 : count > 8 ? 24 : 7, 0); return; }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (50 + Math.random() * 210) * sm * (shape === 'heart' ? 1.9 : shape === 'star' ? 1.6 : 1);  // 하트·별은 공기에 걸려 느려지므로 처음에 더 세게
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2.5 + Math.random() * 4, col, life: shape ? 0.62 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35, maxLife: shape ? 1.02 : 0.8, shape, rot: Math.random() * 6.3
      });
    }
  }

  // 밤하늘 폭죽(잡을 때 효과, 그림만): 한 발 = 조각 하나. 불꽃 줄기마다 [방향 x, 방향 y, 뻗는 정도, 안쪽 금빛 술인가, 깜박임 때]
  // 자리는 식으로 셈(공기에 걸려 느려지며 처짐) → 지나온 길을 그대로 되짚어 휘어진 꼬리를 그린다
  const FWK = { '#22d3ee': ['#f0feff', '#62e8ff', '#1b8cff'], '#ff3d7f': ['#fff0f6', '#ff72ac', '#e8208f'], '#ffd23f': ['#fffdea', '#ffdc58', '#ff8a24'], '#3ddc84': ['#f0fff5', '#74f5a8', '#12b87c'], '#b06bff': ['#f8f0ff', '#c998ff', '#7c3ff5'] };
  function fwkShell(x, y, col, R, n, wait) {
    if (particles.length > 400) return;
    const a0 = Math.random() * 6.283, L = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i + Math.random() * 0.36) / n * 6.283; L.push([Math.cos(a), Math.sin(a), 0.9 + Math.random() * 0.16, 0, Math.random() * 6.3]); }
    if (n > 8) for (let i = 0, m = Math.round(n * 0.55); i < m; i++) { const a = a0 + (i + Math.random() * 0.5) / m * 6.283; L.push([Math.cos(a), Math.sin(a), 0.38 + Math.random() * 0.16, 1, Math.random() * 6.3]); }
    const life = n > 8 ? 1.02 : 0.5;
    particles.push({ x, y, vx: 0, vy: 0, col, R, L, C: FWK[col] || ['#ffffff', '#e6ecff', '#8fb0ff'], life, maxLife: life, shape: 'fwk', wait });
  }
  // 매듭이 묶일 때: 가운데에 큰 한 발, 많이 잡을수록 둘레 하늘에 이어서(0.09초씩) 더 터짐
  function fwkShow(c) {
    const cs = [...new Set(c.ghosts.map(g => g.col))], n = c.ghosts.length, m = n < 2 ? 1 : n < 3 ? 2 : n < 5 ? 3 : n < 8 ? 4 : n < 12 ? 5 : 7, a0 = Math.random() * 6.283;
    for (let i = 0; i < m; i++) {
      const a = a0 + i * 2.4, d = i ? 92 + 16 * i : 0, k = i ? 0.62 + Math.random() * 0.2 : 1;
      fwkShell(Math.max(70, Math.min(W - 70, c.cx + Math.cos(a) * d * 1.15)), Math.max(70, Math.min(H - 80, c.cy + Math.sin(a) * d * 0.85)), cs[i % cs.length] || c.col, (n < 2 ? 112 : 136 + Math.min(24, n * 3)) * k, i ? 18 : 28, i * 0.09);
    }
  }
  // 떠오르는 글: 큰 숫자 한 줄(big) + 작은 꼬리표(tag). 코어를 덮지 않는 자리를 고름.
  let viewSc = 1;  // 화면 px / 게임 좌표 1 (fitCanvas 가 갱신)
  const FLOAT_KILL = 0.15;  // 새 띄움에 덮이는 앞 띄움이 사라지는 시간(초)
  function addFloat(x, y, big, tag, col, size, box) {
    const tsize = Math.max(15, Math.ceil(13 / viewSc));
    size = big ? Math.max(size || 26, Math.ceil(20 / viewSc)) : 0;
    const hgt = size + (tag ? tsize * 1.9 : 0) + 8;
    const wEst = Math.max(big ? big.length * size * 0.62 : 0, tag ? tag.length * tsize * 0.95 : 0) / 2 + 12;
    x = Math.max(wEst, Math.min(W - wEst, x));
    if (box) {  // 고리 결과: 고리 위 → 아래 → 가운데 순으로, 살아 있는 코어를 가장 덜 덮는 자리
      // 재검 7라운드: iPhone 가로(판이 낮고 글이 커서 위·아래 자리가 판 밖으로 잘 나감)에서 '-4초 · 기뢰를 가뒀어요' 알약이 코어를 덮었음
      //   → 판 밖으로 나가는 자리는 버리지 않고 판 안으로 당겨 넣고, 옆으로 비킨 자리(알약 너비 0.7배)와 판 높이를 반 줄씩 훑은 자리도 후보(멀수록 손해).
      //   코어는 지금·0.4초·0.8초 뒤 자리를 셈(글이 떠 있는 동안 코어가 들어오는 것까지). 연출만 바뀌고 판정·난수는 그대로.
      const th = tag ? tsize * 1.9 : 0, lo = 34 + size, hi = H - 16 - th, xs = [x, x - wEst * 1.4, x + wEst * 1.4].map(v => Math.max(wEst, Math.min(W - wEst, v)));
      const cands = [[box.top - 14 - th, 0], [box.bottom + size + 12, 0.5], [y, 5]];  // [자리, 기본 손해]: 가운데(매듭 자리)는 마지막 수단
      const near = Math.min(Math.abs(cands[0][0] - y), Math.abs(cands[1][0] - y));
      for (let gy = lo; gy <= hi; gy += hgt * 0.5) cands.push([gy, 1.2 + Math.max(0, Math.min(Math.abs(gy - cands[0][0]), Math.abs(gy - cands[1][0]))) / 90 + (Math.abs(gy - y) < near * 0.5 ? 3 : 0)]);
      let bestY = Math.max(lo, Math.min(hi, cands[0][0])), bestX = x, bestHit = 1e9;
      cands.forEach(([c0, pen]) => {
        const cy = Math.max(lo, Math.min(hi, c0));
        xs.forEach((cx, j) => {
          if (j && Math.abs(cx - x) < 4) return;
          let hit = pen + (j ? 0.8 : 0) + Math.abs(cy - c0) / 40;  // 옆으로 비킴·당겨 넣음은 조금 손해
          for (let i = 0; i < orbs.length; i++) { const o = orbs[i], rr = o.r * VB;
            for (let k = 0; k < 3; k++) { const ox = o.x + o.vx * k * 0.4, oy = o.y + o.vy * k * 0.4; if (Math.abs(ox - cx) < wEst + rr && oy > cy - size - rr && oy < cy + th + rr) { hit += 2; break; } } }
          mines.forEach(m => { if (Math.abs(m.x - cx) < wEst + m.r && m.y > cy - size - m.r && m.y < cy + th + m.r) hit += 2; });
          if (hit < bestHit) { bestHit = hit; bestY = cy; bestX = cx; }
        });
      });
      y = bestY; x = bestX;
    }
    y = Math.max(34 + size, Math.min(H - 16 - (tag ? tsize * 1.9 : 0), y));
    // 살아 있는 글과 겹치면 비켜 줌: 위쪽 절반에서는 아래로, 아래쪽에서는 위로. 재검 6라운드: 방향을 처음에 한 번만 정함
    //   (예전엔 매번 다시 정해서 판 가운데 높이(0.45H) 근처에선 위·아래로 오가다 제자리로 돌아와 앞 글 위에 겹쳤음), 판 끝에 닿으면 반대쪽으로 한 번 뒤집음.
    const y0 = y, lo = 34 + size, hi = H - 16 - (tag ? tsize * 1.9 : 0);
    let dir = y < H * 0.45 ? 1 : -1;
    for (let k = 0; k < 8; k++) {
      if (!floatTexts.some(f => !f.fast && Math.abs(f.y - y) < hgt - 2 && Math.abs(f.x - x) < 240)) break;
      const ny = y + dir * hgt;
      if (ny < lo || ny > hi) { if (dir === (y0 < H * 0.45 ? 1 : -1)) { dir = -dir; y = y0 + dir * hgt; continue; } break; }
      y = ny;
    }
    y = Math.max(34 + size, Math.min(H - 16 - (tag ? tsize * 1.9 : 0), y));
    const key = (big || '') + '|' + (tag || '');
    if (floatTexts.some(f => f.key === key && f.life > f.max - 0.45)) return; // 같은 글 두 줄 막기
    // 재검 6라운드: 새 띄움이 사라지는 앞 띄움 위에 겹쳐 그려졌음(+7,150 밑의 +2,70x) → 상자가 겹치는 앞 띄움은 0.15초 안에 지움
    floatTexts.forEach(f => { if (!f.fast && Math.abs(f.y - y) < Math.min(hgt, f.hgt || hgt) - 8 && Math.abs(f.x - x) < wEst + (f.wEst || 120) - 8) { f.fast = Math.min(1, f.life * 2.2); f.life = Math.min(f.life, FLOAT_KILL); } });
    floatTexts.push({ x, y, big: big || '', tag: tag || '', key, col: col || '#ffd23f', size, tsize, hgt, wEst, life: 1.3, max: 1.3 });
    if (floatTexts.length > 8) floatTexts.shift();
  }

  // 판이 화면 안에 들어오게 스크롤(판 시작·가로 꽉 채우기를 끈 직후)
  function playIntoView() {
    const play = $('nlPlay') || hudEl;
    if (!(play && stageEl && hudEl)) return;
    const hdr = document.querySelector('header');
    const hh = hdr && getComputedStyle(hdr).position === 'sticky' ? hdr.offsetHeight : 0;  // 머리띠 높이(좁은 화면은 두 줄)
    const sr = stageEl.getBoundingClientRect(), hr = hudEl.getBoundingClientRect();
    // 옆 배치면 놀이 자리 전체. 위 배치(휴대폰 세로)도 단추 줄부터 판 아래까지 머리띠 밑에 들어가면 놀이 자리 전체(재검 6라운드:
    //   점수 칸부터 맞추면 단추 줄(오늘의 판·연습·소리·공략)이 머리띠 밑에 깔려, 판 중 스크롤 잠금 때문에 손으로 못 누르던 것), 안 들어가면 점수 칸부터.
    const pr = play.getBoundingClientRect();
    const tgt = hr.left < sr.left - 10 || hh + 6 + (sr.bottom - pr.top) <= innerHeight ? play : hudEl;
    const tr = tgt.getBoundingClientRect();
    if (tr.top < hh || sr.bottom > innerHeight) window.scrollTo(0, Math.max(0, window.scrollY + tr.top - hh - 6));
  }

  function startGame() {
    twoTapClear();  // 첫 탭 뒤 새 판이면 단추 글자 원래대로
    loadSkins(); if (pickBoard()) pendingFit = true; if (season() && !pendingFit) bakeBack(); for (const k in keys) keys[k] = false;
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
    waves = []; banner = null; freezeUntil = 0; freezeEnd = 0; fxShake.dur = 0;
    bestLoopPts = 0; bestLoopN = 0; shownScore = 0; scoreHoldUntil = 0; lastTickSec = 99; overCount = null;

    for (let i = 0; i < 11; i++) spawnOrb();
    for (let i = 0; i < 2; i++) spawnMine();

    $('startOverlay').hidden = true;
    $('overOverlay').hidden = true;
    updateHud();
    // 점수·시간 칸과 판이 한 화면에 보이게(사이트 머리띠는 scroll-margin-top 으로 피함)
    playIntoView();
    fitCanvas(pendingFit, true);  // 판 시작 직전: 미뤄 둔 다시 굽기가 있으면 여기서(판 도중엔 안 함)
    measureRects();
    document.documentElement.classList.add('nl-on');  // 판 중: 페이지 글 선택 막기(CSS)
    // 그림만(굽기 뒤에 시계를 잡음): 판 시작 0.6초 동안 코어가 판 밖에서 소용돌이치며 쏟아져 들어와 자리에 앉음(실제 위치·게임 시간은 그대로)
    introT0 = calm() ? 0 : performance.now();
    introOrbs = introT0 ? orbs.slice() : [];  // 코어 객체에 새 속성을 달지 않음(모양이 갈리면 매 프레임 코어 반복이 느려짐)
    introOrbs.forEach((o, i) => { o.born = introT0 + (i * INTRO_GAP + INTRO_FLY) * 1000; });
  }

  let lastDaily = false, lastDay = '';
  function endGame() {
    twoTapClear();  // 첫 탭 뒤 판이 끝나면 단추 글자 원래대로(끝난 뒤엔 한 번에)
    running = false;
    isDrawing = false;
    trail = [];
    try { bestScore = Math.max(bestScore, +localStorage.getItem(BEST_KEY) || 0); } catch(e) {} // 다른 탭의 더 높은 기록을 덮지 않게
    prevBest = bestScore; lastDaily = isDaily; lastDay = getKstDay();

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
    if (pickBoard()) { placeGlow(); fitCanvas(true); }  // 판 도중 돌렸으면 결과창을 띄우기 전에 새 모양으로
    if (pendingFit) setTimeout(() => { if (!running) fitCanvas(true); }, 650);  // 판 도중 미뤄 둔 다시 굽기(점수 차오름 뒤)
    $('overOverlay').hidden = false;
    document.documentElement.classList.remove('nl-on');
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

    trail.push({ x, y, t: tNow, s: spd, l: trail.length ? trail[trail.length - 1].l + Math.hypot(x - trail[trail.length - 1].x, y - trail[trail.length - 1].y) : 0 });  // l = 그은 길이(그림만: 매화 덩굴의 잎·꽃 자리)
    if (trail.length > MAX_TRAIL) trail.shift();
    if (spd > 600 && tNow - lastSwish > 140) { lastSwish = tNow; sfx('swish', Math.min(1, (spd - 600) / 2600)); }
    if (lnSkin === 'fire' && Math.random() < 0.5) {  // 불꽃 선: 끝에서 불씨가 튐(겉모습만)
      particles.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, r: 1.5 + Math.random() * 2.5, col: Math.random() < 0.5 ? '#ffd23f' : '#ff8a3d', life: 0.35 + Math.random() * 0.25, maxLife: 0.6 });
    }

    if (lnSkin === 'candy' && Math.random() < 0.34) {  // 사탕 줄무늬: 알록달록한 설탕 알갱이가 떨어짐(겉모습만)
      particles.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: 10 + Math.random() * 60, r: 1.5 + Math.random() * 0.8, col: ['#ff5f8f', '#ffd23f', '#5fe0b0', '#7db8ff', '#ffffff'][(Math.random() * 5) | 0], life: 0.6 + Math.random() * 0.4, maxLife: 0.8, shape: 'sug', rot: Math.random() * 6.3 });
    }
    { const Q = part('ln', lnSkin); if (Q && Q.drip && Math.random() < (Q.rate || 0.3)) Q.drip(x, y); }  // 계절 선: 끝에서 흩날리는 조각(겉모습만)
    if (lnSkin === 'vine' && Math.random() < 0.3) {  // 매화 덩굴: 지나간 자리에서 꽃잎이 흩날림(겉모습만)
      particles.push({ x, y, vx: (Math.random() - 0.5) * 70, vy: 12 + Math.random() * 46, r: 2.4 + Math.random() * 1.8, col: Math.random() < 0.6 ? '#ff8fbd' : '#ffe3ef', life: 0.7 + Math.random() * 0.5, maxLife: 0.9, shape: 'petal', rot: Math.random() * 6.3 });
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
      kick(9, 0.32);
      buzz([50, 40, 70]);
      addFloat(cx, cy, '-4초', '기뢰를 가뒀어요 · 콤보 끊김', '#ff8a1a', 30, polyBox(poly));
      trappedMines.forEach(() => spawnMine()); // 가둔 만큼 다시 채움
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
      addFloat(cx, cy, '빈 고리', '', '#c3c9da', 22);  // 큰 글씨 한 줄(작은 알약 글씨는 안 읽힘)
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
        if (!tags.includes('자석: 고리 자리로 모여요')) tags.push('자석: 고리 자리로 모여요');  // 자석 둘을 한 번에 묶어도 한 번만(폰에서 꼬리표가 판 밖으로 넘쳤음)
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
    let rad = 0; for (let i = 0; i < poly.length; i += 2) { const d = Math.hypot(poly[i].x - cx, poly[i].y - cy); if (d > rad) rad = d; }  // 고리 크기(연출 세기)
    cinches.push({ poly: poly.slice(), cx, cy, t: 0, kind: 'catch', col: fxCol, ghosts, n: count, tier, gain, tied: false, rad });
    sfx('stair', count);
    buzz(tier === 3 ? [30, 30, 30, 30, 120] : tier === 2 ? [25, 30, 90] : tier === 1 ? [20, 30, 60] : Math.min(48, 10 + count * 9));
    const head = `${count}개` + (isPure ? ' · 같은 색 2배' : '') + (tier ? ' · +3초' : '');  // 단계 이름은 큰 글씨가 말하므로 알약은 개수·보너스만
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
    // 테두리 박동: 미리 칠한 둘레 빛 조각의 불투명도만(판 box-shadow 를 바꾸면 매 프레임 판 전체를 다시 칠함)
    rimTimers.forEach(clearTimeout); rimTimers = [];
    if (lv) rimSet(lv === 2 ? '#ff4d4d' : '#ffb020', lv === 2 ? 44 : 34);
    glowEl.classList.toggle('t10', lv === 1); glowEl.classList.toggle('t5', lv === 2);
    const tc = $('hudTimeCard'); if (tc) { tc.classList.toggle('t10', lv === 1); tc.classList.toggle('t5', lv === 2); }
  }
  function updateHud() {
    const nowT = performance.now();
    if (nowT >= scoreHoldUntil && shownScore !== score) {
      shownScore = score - shownScore < 3 ? score : shownScore + Math.ceil((score - shownScore) * 0.34);
    }
    // 글자 만들기(toLocaleString·toFixed)도 값이 바뀔 때만(매 프레임 Intl 서식은 비쌈)
    if (lastHud.sv !== shownScore) { lastHud.sv = shownScore; setTxt('hudScore', shownScore.toLocaleString()); }
    const tv = Math.round(Math.max(0, timeLeft) * 10);
    if (lastHud.tv !== tv) { lastHud.tv = tv; setTxt('hudTime', Math.max(0, timeLeft).toFixed(1) + '초'); }
    if (lastHud.cv !== combo) { lastHud.cv = combo; setTxt('hudCombo', `x${Math.min(4.0, 1 + Math.floor(combo / 3) * 0.25).toFixed(2)}<span class="cc"> (${combo})</span>`, true); }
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
  // 캔버스·점수 칸 위치는 스크롤·크기 바뀔 때만 다시 잼(프레임 안에서 getBoundingClientRect 를 부르면 레이아웃을 강제해 프레임이 튐)
  let rectC = null, rectS = null;
  function measureRects() { const t = $('hudScore'); rectC = canvas.getBoundingClientRect(); rectS = t ? t.getBoundingClientRect() : null; placeGlow(); }
  let rectT = 0;
  window.addEventListener('scroll', () => { clearTimeout(rectT); rectT = setTimeout(measureRects, 80); }, { passive: true });
  const flyBox = document.createElement('div'); flyBox.className = 'nl-flybox'; flyBox.setAttribute('aria-hidden', 'true');
  const flyPool = []; let flyIx = 0;
  for (let i = 0; i < 6; i++) { const el = document.createElement('i'); el.className = 'nl-fly'; flyBox.appendChild(el); flyPool.push(el); }
  document.body.appendChild(flyBox);
  // 점수 칸 빛(테·안쪽 빛)을 미리 칠해 두고 불투명도만 바꿈(칸 box-shadow·filter 애니메이션은 매 프레임 다시 칠함)
  document.querySelectorAll('.nl-hcard').forEach(c => { const g = document.createElement('i'); g.className = 'nl-hglow'; g.setAttribute('aria-hidden', 'true'); c.appendChild(g); });
  function hudGlow(card, peak, dur) { const g = card && card.querySelector('.nl-hglow'); if (g && g.animate) g.animate([{ opacity: peak }, { opacity: 0 }], { duration: dur, easing: 'ease-out' }); }
  function flyThread(x, y, col, n) {
    const tgt = $('hudScore'); if (!tgt) return;
    if (!rectC || !rectS) measureRects();
    const cr = rectC, tr = rectS;
    const x0 = cr.left + x / W * cr.width, y0 = cr.top + y / H * cr.height;
    const x1 = tr.left + tr.width / 2, y1 = tr.top + tr.height / 2;
    const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    const can = typeof document.body.animate === 'function';
    if (!can) return;
    for (let i = 0; i < n; i++) {
      // 재검 4라운드(프레임): 날 때마다 body 에 새 요소를 붙였다 떼면 문서 전체 스타일·배치를 다시 계산 → 미리 만든 6개를 돌려 씀
      const el = flyPool[flyIx++ % flyPool.length]; if (el.__an) el.__an.cancel();
      const L = Math.max(40, Math.min(150, len * 0.3));
      el.style.cssText = `background:linear-gradient(90deg,transparent,${col} 55%,#fff);box-shadow:0 0 10px ${col};width:${L}px`;
      const side = (i - (n - 1) / 2) * 26;  // 여러 가닥은 살짝 벌어져 날아감
      const mx = (x0 + x1) / 2 - Math.sin(ang) * side, my = (y0 + y1) / 2 + Math.cos(ang) * side;
      const kf = (px, py, sx, o) => ({ transform: `translate(${px - L}px,${py - 3}px) rotate(${ang}rad) scaleX(${sx})`, opacity: o });
      const an = el.animate([kf(x0, y0, 0.2, 0.9), kf(mx, my, 1, 1), kf(x1, y1, 0.35, 1)], { duration: 250, delay: i * 45, easing: 'cubic-bezier(.45,0,.75,.5)', fill: 'both' });
      el.__an = an; an.onfinish = () => { el.__an = null; an.cancel(); };  // 끝나면 원래(보이지 않음)로
    }
    setTimeout(() => {
      sfx('land');
      const card = tgt.closest('.nl-hcard') || tgt;
      // 재검 4라운드(프레임): filter(밝기) 애니메이션은 칸을 매 프레임 다시 칠함 → 크기 튐(transform) + 미리 칠한 빛 칸의 불투명도
      if (card.animate) card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      hudGlow(card, 0.9, 300);
    }, 250);
  }
  // 판 테두리 번쩍(5·8·12개)·마지막 10초 테두리 박동
  // 재검 4라운드(프레임): 판(1322×990)의 box-shadow(번짐 60~160px)를 Web Animations·CSS 로 바꾸면 그동안 매 프레임 판 전체를 다시 칠해
  //   봇 판 50ms 넘는 간격의 주원인이었음(디버그 연출 12번: 간격 20ms 넘음 261 → 59). → 판 둘레에 같은 크기의 빛 테 여러 장을
  //   미리 칠해 두고(판 위, 누르기 통과, transform 없음) 불투명도만 바꿈 = 다시 칠하지 않음.
  // 빛 테 = 판 둘레 여덟 조각(네 변 띠 + 네 귀퉁이). 조각마다 미리 칠해 두고 불투명도만 바꿈.
  //   (판 크기 한 장짜리 빛 테는 속이 비어도 판 전체 넓이를 매 프레임 겹쳐 그려야 해서 소프트웨어 합성에서 여전히 비쌌음 → 둘레 띠만)
  const glowEl = document.createElement('div'), rimP = [];
  glowEl.className = 'nl-glow'; glowEl.setAttribute('aria-hidden', 'true');
  ['t', 'b', 'l', 'r', 'tl', 'tr', 'bl', 'br'].forEach(k => { const i = document.createElement('i'); i.className = 'nl-r' + k; glowEl.appendChild(i); rimP.push(i); });
  stageEl.parentNode.appendChild(glowEl);
  function placeGlow() {  // 판과 같은 자리·크기(판이 움직이거나 커질 때만)
    const cs = getComputedStyle(stageEl);
    glowEl.style.left = stageEl.offsetLeft + 'px'; glowEl.style.top = stageEl.offsetTop + 'px';
    glowEl.style.width = stageEl.offsetWidth + 'px'; glowEl.style.height = stageEl.offsetHeight + 'px';
    glowEl.style.setProperty('--bw', cs.borderTopWidth); glowEl.style.setProperty('--gr', cs.borderTopLeftRadius);
  }
  let rimLook = '';
  function rimSet(col, h) {  // 색·빛 길이 바꾸기(조각 다시 칠하기는 바뀔 때 한 번)
    const k = col + h; if (k === rimLook) return; rimLook = k;
    glowEl.style.setProperty('--gc', col); glowEl.style.setProperty('--gh', h + 'px');
  }
  // [테 색, 빛 길이(px), 켜짐 시점(0~1)] — 예전 판 box-shadow 번짐(60·110·160·120·90px)과 같은 색·비슷한 길이
  const STAGE_FX = {
    1: [['#ffd23f', 54, 0]],
    2: [['#ffe680', 96, 0], ['#ffd23f', 70, 0.6]],
    3: [['#fff6cc', 130, 0], ['#ff3d7f', 104, 0.25], ['#ffd23f', 104, 0.5], ['#3ddc84', 80, 0.75]]
  };
  let rimTimers = [];
  function rimPulse(steps, dur) {
    rimTimers.forEach(clearTimeout); rimTimers = [];
    steps.forEach(([col, h, at]) => { if (at) rimTimers.push(setTimeout(() => { if (!tension) rimSet(col, h); }, at * dur)); else rimSet(col, h); });
    const kf = [{ opacity: 1 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }];
    rimP.forEach(i => i.animate(kf, { duration: dur, easing: 'ease-out' }));
  }
  function stageFx(tier, n) {
    if (!glowEl.animate) return;
    if (!tension) rimPulse(STAGE_FX[tier], tier === 3 ? 1200 : 700);  // 마지막 10초 테두리 박동은 그대로 둠
    if (tier >= 2 && hudEl) hudEl.querySelectorAll('.nl-hcard').forEach(c => hudGlow(c, 1, 600));
  }
  // 매듭이 묶이는 순간(닫힘 0.18초 뒤). 그림·소리만. 잡은 개수(n)·고리 크기(rad)에 맞춰 판 전체가 반응.
  function knotTied(c) {
    c.tied = true;
    const n = c.n, tier = c.tier, rad = c.rad || 60, still = calm();
    const Q = part('fx', fxSkin);
    if (fxSkin === 'fwk') fwkShow(c); else if (Q && Q.show) Q.show(c); else c.ghosts.forEach(g => addParticles(c.cx, c.cy, g.col, Math.min(16, 6 + Math.ceil(60 / n)), fxSkin, 1 + tier * 0.25));
    shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: tier ? 340 : 110 + n * 22, col: c.col, life: tier ? 0.55 : 0.4, w: 3 + Math.min(4, n) });
    flyThread(c.cx, c.cy, c.col, tier === 3 ? 5 : tier === 2 ? 4 : tier === 1 ? 3 : 1);
    // 판 물결: 2개부터. 개수·고리 크기가 클수록 세고 멀리 감
    if (n >= 2) {
      const amp = still ? 0 : Math.min(16, 1.5 + n * 0.85 + rad / 55) + tier * 2;
      waves.push({ x: c.cx, y: c.cy, t: 0, amp, spd: 760 + rad * 1.6 + tier * 160, life: 0.75 + tier * 0.18, col: tier ? '#ffe6a0' : c.col, glow: Math.min(1, 0.28 + n * 0.06 + tier * 0.15) });
      if (waves.length > 3) waves.shift();
    }
    // 흔들림·그림 멈춤: 3개부터
    if (n >= 3) {
      kick(Math.min(18, 2 + n * 0.9 + rad / 70 + tier * 2.5), Math.min(0.55, 0.16 + n * 0.025 + tier * 0.06));
      const ms = tier === 3 ? 150 : tier === 2 ? 110 : tier === 1 ? 75 : 45;
      const now = performance.now();
      freezeUntil = now + ms; freezeEnd = freezeUntil + 110;
      for (let i = 0; i < orbs.length; i++) { orbs[i]._fx = orbs[i]._dx != null ? orbs[i]._dx : orbs[i].x; orbs[i]._fy = orbs[i]._dy != null ? orbs[i]._dy : orbs[i].y; }
      for (let i = 0; i < mines.length; i++) { mines[i]._fx = mines[i].x; mines[i]._fy = mines[i].y; }
    }
    if (tier >= 1) {  // 5개 이상: 판에 금빛이 번지고 빛살 + 테두리 번쩍 + 단계 글씨
      boardFlash = { x: c.cx, y: c.cy, t: 0, dur: 0.5 + tier * 0.15, tier };
      const nr = tier === 3 ? 18 : tier === 2 ? 12 : 8, a0 = Math.random() * 6.28;
      for (let i = 0; i < nr; i++) rays.push({ x: c.cx, y: c.cy, a: a0 + i * 6.283 / nr, len: tier === 3 ? 760 : tier === 2 ? 300 : 150, t: 0, dur: 0.38 + tier * 0.12, spin: tier === 3 ? 0.7 : 0, col: i % 2 && tier === 3 ? '#ffffff' : '#ffd23f' });
      stageFx(tier, n);
      // 단계 글씨 자리: 점수 글(고리 위·아래)과 반대쪽, 그 쪽 안에서 기뢰를 가장 덜 덮는 높이. 시간은 0.74~0.98초(기뢰는 글씨 위에 한 번 더 그림)
      const ft = floatTexts.length ? floatTexts[floatTexts.length - 1] : null, fy = ft ? ft.y : c.cy, rr = (c.rad || 60) + (tier === 1 ? 84 : 56);
      const down = fy < H * 0.5, bh = SPR.ban ? SPR.ban[tier].h * 0.42 : 40, cands = [];
      for (let q = 0; q < 5; q++) { const y = down ? Math.max(fy + 150, c.cy + rr) + q * 34 : Math.min(fy - 130, c.cy - rr) - q * 34; if (y > 56 && y < H - 56) cands.push(y); }
      if (!cands.length) cands.push(down ? H - 60 : 60);
      let by = cands[0], bad = 1e9;
      // 재검 7라운드: 기뢰만 피하니 큰 글씨(초대형)가 코어 2~3개를 1초 가까이 덮었음 → 코어도 가볍게(1개 0.5, 기뢰 3) 셈. 글씨 너비 안·지금과 0.5초 뒤 자리
      const bw = SPR.ban ? SPR.ban[tier].w / 2 : W * 0.4;
      cands.forEach((y, q) => { let hit = q * 0.3; mines.forEach(m => { if (Math.abs(m.y - y) < bh + m.r + 10) hit += 3; });
        orbs.forEach(o => { const rr = o.r * VB; for (let s = 0; s < 2; s++) { const ox = o.x + o.vx * s * 0.5, oy = o.y + o.vy * s * 0.5; if (Math.abs(oy - y) < bh + rr && Math.abs(ox - W / 2) < bw + rr) { hit += 0.5; break; } } });
        if (hit < bad) { bad = hit; by = y; } });
      banner = { tier, t: 0, dur: 0.62 + tier * 0.12, y: by };
    }
    if (tier >= 2) {  // 8개 이상: 물결이 판 끝까지 퍼지며 코어·먼지가 밀림 + 판이 살짝 당겨짐
      ripples.push({ x: c.cx, y: c.cy, t: 0, amp: still ? 0 : tier === 3 ? 10 : 6 });
      shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: 620, col: '#fff3c4', life: 0.7, w: 5 });
      if (!still) { zoomK = tier === 3 ? 0.06 : 0.032; zoomX = c.cx; zoomY = c.cy; }
      if (!still) dust.forEach(d => { const dx = d.x - c.cx, dy = d.y - c.cy, l = Math.hypot(dx, dy) || 1; d.kx = dx / l * (tier === 3 ? 260 : 150); d.ky = dy / l * (tier === 3 ? 260 : 150); });
    }
    if (tier >= 3) {  // 12개 이상: 판 전체가 하얗게 번쩍 + 세 겹 물결 + 색종이처럼 퍼지는 빛 조각
      shockwaves.push({ x: c.cx, y: c.cy, r: 10, maxR: 900, col: '#ffffff', life: 0.9, w: 7 });
      if (fxSkin !== 'fwk' && !(Q && Q.show)) ['#22d3ee', '#ff3d7f', '#ffd23f', '#3ddc84'].forEach(col => addParticles(c.cx, c.cy, col, 26, fxSkin, 2.1));
    }
  }

  let lastTs = performance.now();
  let fAcc = 0, fN = 0, slowRuns = 0;
  function gameLoop(ts) {
    const rawDt = (ts - lastTs) / 1000;
    const dt = Math.min(0.05, rawDt);
    lastTs = ts;
    if (fxSkin && elapsed < 4) { const Q = part('fx', fxSkin); if (Q && Q.warm) Q.warm(); }  // 계절 효과 그림은 첫 잡기 전에 조금씩(한 장면에 6ms 안) 미리 굽기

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
          if (trail.length >= 2 && !(elapsed - m.born < 0.6)) {  // 갓 생긴 기뢰는 0.6초 동안 선을 끊지 않음(그리던 선 위에 생기는 억울함)
            for (let j = 0; j < trail.length - 1; j++) {
              if (distToSegment(m.x, m.y, trail[j], trail[j + 1]) < m.r + 3) {
                sfx('mine');
                brokenTrail = { pts: trail, life: 0.5, dy: 0 };
                trail = [];
                isDrawing = false;
                screenShake = 0.22;
                redFlash = 0.35;
                kick(7, 0.26);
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
      if (p.wait > 0) { p.wait -= dt; continue; }
      if (p.mv) p.mv(p, dt);
      else if (p.shape === 'petal') p.vx += Math.sin(p.rot + p.life * 7) * 90 * dt;
      else if (p.shape === 'heart') { const d = Math.max(0, 1 - 3 * dt); p.vx = p.vx * d + Math.sin(p.rot + p.life * 9) * 60 * dt; p.vy = p.vy * d - 190 * dt; }  // 하트: 퍼졌다가 둥실 떠오름
      else if (p.shape === 'star') { const d = Math.max(0, 1 - 2.2 * dt); p.vx *= d; p.vy = p.vy * d + 230 * dt; p.rot += (p.vx > 0 ? 5 : -5) * dt; }  // 별: 돌면서 흩어져 떨어짐
      else if (p.shape === 'sug') { p.vy += 260 * dt; p.rot += 6 * dt; }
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
    for (let i = waves.length - 1; i >= 0; i--) { waves[i].t += dt; if (waves[i].t > waves[i].life) waves.splice(i, 1); }
    if (banner && !banner.hold && (banner.t += dt) >= banner.dur) banner = null;  // hold = 디버그 미리보기(__nl.banner)만
    if (fxShake.dur > 0 && (fxShake.t += dt) >= fxShake.dur) fxShake.dur = 0;
    stepStars(dt); stepFar(dt);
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
      if (fAcc / fN > 0.036) { if (++slowRuns >= 2 && quality > 0) { quality--; slowRuns = 0; fitCanvas(true); } } else slowRuns = 0;  // 판 도중이면 먼지·별 수만 바로 줄고 다시 굽기는 판 끝에
      fAcc = 0; fN = 0;
    }
    requestAnimationFrame(gameLoop);
  }

  // ───────── 그림: 미리 구운 그림(sprite) ─────────
  let S = 1, quality = 2;            // S = 캔버스 배율(기기 배율 × 보이는 크기, 저장 픽셀 PX_MAX 이하). quality 2 → 0 으로 낮아지면 배율·먼지를 줄임
  // 재검 3라운드: 코어 그림만 키움(판정은 o.r·중심점 그대로). 몸통 1.15배, 넓은 화면(판이 화면에서 1.2배 넘게 보일 때)은 바깥 빛을 1.13배 더(합쳐 약 1.3배)
  const VB = 1.15; let HK = 1;
  let SPR = {}, bgCanvas = null, SB = 1, split = false;  // SB = 뒤 층 캔버스 배율, split = 뒤 층을 따로 그림
  function mk(w, h, sc) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); const g = c.getContext('2d'); g.scale(sc, sc); return [c, g]; }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; }
  function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

  // 유리구슬: 바닥 번짐 → 바깥 빛 → 어두운 속 + 밝은 가장자리 → 속 불씨 → 위 반사광 → 아래 굴절 빛
  function bakeOrb(r, col, deco, plain, hk) {
    hk = hk || 1;  // 바깥 빛만 더 키우는 배율(몸통은 r 그대로)
    const half = r * (plain ? 2.1 : 2.4 * hk), [c, g] = mk(half * 2, half * 2, S);
    g.translate(half, half);
    if (!plain) {  // 넓은 바깥 빛(존재감). 숨쉬기는 속 불씨가 맡음
      const hg = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.35 * hk);
      hg.addColorStop(0, rgba(col, 0.24)); hg.addColorStop(0.35, rgba(col, 0.1)); hg.addColorStop(1, rgba(col, 0));
      g.fillStyle = hg; g.beginPath(); g.arc(0, 0, r * 2.35 * hk, 0, 6.3); g.fill();
    }
    // 부드러운 그림자(바닥에 떨어지는 어둠) → 그 위에 바닥 번짐 → 바닥 반사(거꾸로 비친 흐린 구슬). 안내창 그림(plain)은 빼고 구움
    let gr;
    if (!plain) {
    g.save(); g.translate(0, r * 1.12); g.scale(1, 0.27);
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
    gr.addColorStop(0, 'rgba(0,0,6,0.62)'); gr.addColorStop(0.6, 'rgba(0,0,6,0.3)'); gr.addColorStop(1, 'rgba(0,0,6,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.25, 0, 6.3); g.fill(); g.restore();
    g.save(); g.translate(0, r * 1.5); g.scale(1, 0.34);
    gr = g.createRadialGradient(0, -r * 0.35, r * 0.1, 0, 0, r * 0.95);
    gr.addColorStop(0, rgba(mixHex(col, '#ffffff', 0.35), 0.5)); gr.addColorStop(0.5, rgba(col, 0.26)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.95, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = r * 0.22; g.lineCap = 'round';  // 반사 속 가장자리 빛
    g.beginPath(); g.arc(0, 0, r * 0.62, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); g.restore();
    // 바닥 번짐(납작한 빛 웅덩이)
    g.save(); g.translate(0, r * 1.18); g.scale(1, 0.3);
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7);
    gr.addColorStop(0, rgba(col, 0.42)); gr.addColorStop(0.5, rgba(col, 0.16)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.7, 0, 6.3); g.fill(); g.restore();
    }
    // 바깥 빛
    const og = r * 1.9 * (plain ? 1 : Math.sqrt(hk));
    gr = g.createRadialGradient(0, 0, r * 0.7, 0, 0, og);
    gr.addColorStop(0, rgba(col, 0.5)); gr.addColorStop(0.45, rgba(col, 0.14)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, og, 0, 6.3); g.fill();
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
  function bakeMine(r, rot) {  // 기뢰: 쇠 가시 몸 + 주황 가장자리 빛 + 흐린 경고 고리
    const half = r + 16, [c, g] = mk(half * 2, half * 2, S);
    g.translate(half, half); if (rot) g.rotate(rot);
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
    g.globalAlpha = 0.3; g.strokeStyle = '#ff8a1a'; g.lineWidth = 2; g.setLineDash([6, 6]);  // 흐린 경고 고리(몸과 함께 천천히 돎)
    g.beginPath(); g.arc(0, 0, r + 10, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    return { c, half };
  }
  function bakeGlow(r, col, a) {
    const [c, g] = mk(r * 2, r * 2, S);
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.35, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return { c, half: r };
  }
  // 성운 잔결용 값 잡음 두 장(한 번만 만듦, 배경 전용 난수): 가는 빛 실(능선 무늬) · 어두운 먼지 띠
  let NOISE = null;
  function makeNoise() {
    if (NOISE) return NOISE;
    let sd = 4111; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
    const lat = new Float32Array(4096); for (let i = 0; i < 4096; i++) lat[i] = rnd();
    const vn = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * 64, y1 = ((yi + 1) & 63) * 64;
      const a = lat[y0 + x0], b = lat[y0 + x1], c = lat[y1 + x0], d = lat[y1 + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); };
    const gw = 260, gh = 196;
    const mkc = (fn) => { const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d'), im = g.createImageData(gw, gh), d = im.data;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const p = (y * gw + x) * 4, v = fn(x / gw, y / gh); d[p] = v[0]; d[p + 1] = v[1]; d[p + 2] = v[2]; d[p + 3] = v[3]; }
      g.putImageData(im, 0, 0); return c; };
    const ridge = mkc((u, v) => {  // 휘어진(도메인 뒤틀림) 능선 → 가는 실
      const wx = fbm(u * 3 + 7, v * 3, 3) * 2.2, wy = fbm(u * 3, v * 3 + 3, 3) * 2.2;
      const r = 1 - Math.abs(2 * fbm(u * 4.2 + wx, v * 4.2 + wy, 5) - 1);
      return [255, 255, 255, Math.round(255 * Math.min(1, Math.pow(r, 2.6) * 1.15))];
    });
    const dark = mkc((u, v) => {
      const n = fbm(u * 6 + 11, v * 6 + 5, 5), a = Math.max(0, Math.min(1, (n - 0.5) / 0.22));
      return [3, 1, 12, Math.round(255 * a * a * 0.85)];
    });
    return (NOISE = { ridge, dark });
  }
  // 배경: 깊은 밤 + 먼 성운(색 구름 → 빛 실 잔결 → 어두운 먼지 띠) + 아주 먼 별 + 가장자리 어둠 + 판 테두리 빛(밧줄 테와 네 귀퉁이 매듭). 한 장으로 구워 둠.
  function bakeBg() {
    const [c, b] = mk(W + 16, H + 16, S);
    const w = W + 16, h = H + 16, Z = SEA || {}, sk = Z.bg || ['#0b0626', '#120a36', '#060316'];  // Z = 계절 옷(없으면 원래 색)
    let g = b.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, sk[0]); g.addColorStop(0.55, sk[1]); g.addColorStop(1, sk[2]);
    b.fillStyle = g; b.fillRect(0, 0, w, h);
    let sd = 20261213; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };  // 배경 전용 난수(게임 난수와 무관)
    const cols = Z.neb || ['#3b1d8f', '#0e6f8c', '#7a1f6b', '#1c3fa0', '#0f8a7a', '#5b2bb5'];
    const [nb, n] = mk(w, h, S);
    n.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 17; i++) {  // 성운 띠: 왼쪽 아래 → 오른쪽 위로 흐르는 구름
      const t = (i % 13) / 12, x = w * (0.05 + 0.9 * t) + (rnd() - 0.5) * 140, y = h * (Z.flow ? 0.2 + 0.62 * t : 0.82 - 0.62 * t) + (rnd() - 0.5) * 170, r = 110 + rnd() * 170;
      const cg = n.createRadialGradient(x, y, 0, x, y, r);
      const col = cols[i % cols.length];
      cg.addColorStop(0, rgba(col, 0.36)); cg.addColorStop(0.5, rgba(col, 0.14)); cg.addColorStop(1, rgba(col, 0));
      n.fillStyle = cg; n.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 5; i++) {  // 성운 속 밝은 심
      const x = w * (0.2 + 0.6 * rnd()), y = h * (0.25 + 0.5 * rnd()), r = 40 + rnd() * 60;
      const cg = n.createRadialGradient(x, y, 0, x, y, r);
      const hc = Z.core || '190,150,255'; cg.addColorStop(0, `rgba(${hc},0.18)`); cg.addColorStop(1, `rgba(${hc},0)`);
      n.fillStyle = cg; n.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const NZ = makeNoise();
    b.globalAlpha = 0.62; b.drawImage(nb, 0, 0, w, h); b.globalAlpha = 1;             // 흐린 바탕 구름
    n.globalCompositeOperation = 'destination-in'; n.drawImage(NZ.ridge, 0, 0, w, h);  // 구름을 빛 실 무늬로 오려 냄
    b.globalCompositeOperation = 'lighter'; b.drawImage(nb, 0, 0, w, h); b.globalAlpha = 0.55; b.drawImage(nb, 0, 0, w, h); b.globalAlpha = 1;
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = 0.8; b.drawImage(NZ.dark, 0, 0, w, h); b.globalAlpha = 1;  // 어두운 먼지 띠
    if (Z.sky) { b.save(); b.translate(8, 8); Z.sky(b, W, H); b.restore(); }  // 그 계절 별자리·은하수
    b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 300; i++) {  // 아주 작은 별 가루
      b.fillStyle = `rgba(210,220,255,${(0.12 + rnd() * 0.3).toFixed(2)})`; b.fillRect(rnd() * w, rnd() * h, 0.7, 0.7);
    }
    for (let i = 0; i < 150; i++) {  // 아주 먼 별
      const x = rnd() * w, y = rnd() * h, s = rnd();
      b.fillStyle = `rgba(${200 + Math.round(rnd() * 55)},${210 + Math.round(rnd() * 45)},255,${(0.25 + s * 0.55).toFixed(2)})`;
      const r = s > 0.93 ? 1.3 : s > 0.6 ? 0.8 : 0.5;
      b.beginPath(); b.arc(x, y, r, 0, 6.3); b.fill();
      if (s > 0.96) { b.fillRect(x - 4, y - 0.3, 8, 0.6); b.fillRect(x - 0.3, y - 4, 0.6, 8); }
    }
    b.globalCompositeOperation = 'source-over';
    // 빛 먼지 줄기의 흐린 길(알갱이는 프레임마다 이 길을 따라 흐름)
    b.save(); b.translate(8, 8); b.globalCompositeOperation = 'lighter'; b.lineCap = 'round'; b.lineJoin = 'round';
    STREAMS.forEach((st, k) => {
      const sc = Z.st ? Z.st[k] : st.col; b.beginPath(); for (let i = 0; i <= 64; i++) { const q = streamPt(st, i / 64); if (i) b.lineTo(q[0], q[1]); else b.moveTo(q[0], q[1]); }
      b.strokeStyle = rgba(sc, 0.022); b.lineWidth = st.w * 2.6; b.stroke();
      b.strokeStyle = rgba(sc, 0.035); b.lineWidth = st.w * 0.9; b.stroke();
    });
    b.restore(); b.globalCompositeOperation = 'source-over';
    // 올가미 판 바닥: 아주 흐린 고리 무늬(밧줄을 던지는 마당)
    b.strokeStyle = 'rgba(140,120,255,0.07)'; b.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) { b.beginPath(); b.ellipse(w / 2, h / 2, w * 0.14 * i, h * 0.14 * i, 0, 0, 6.3); b.stroke(); }
    const v = b.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) / 2);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,0,10,0.72)');
    b.fillStyle = v; b.fillRect(0, 0, w, h);
    // 판 테두리 빛: 안쪽으로 번지는 빛(위 하늘색 → 아래 보라) + 빛 밧줄 테 + 네 귀퉁이 매듭
    const x0 = 8, y0 = 8, x1 = W + 8, y1 = H + 8, t = 30, sd4 = Z.side || ['#22d3ee', '#b06bff', '#3aa8ff', '#ff3d9a'], rm = Z.rim || ['#22d3ee', '#8b6bff', '#ff3d9a'];
    b.globalCompositeOperation = 'lighter';
    const side = (ax, ay, bx, by, col, rx, ry, rw, rh) => { const lg = b.createLinearGradient(ax, ay, bx, by); lg.addColorStop(0, rgba(col, 0.3)); lg.addColorStop(0.35, rgba(col, 0.1)); lg.addColorStop(1, rgba(col, 0)); b.fillStyle = lg; b.fillRect(rx, ry, rw, rh); };
    side(0, y0, 0, y0 + t, sd4[0], x0, y0, W, t);
    side(0, y1, 0, y1 - t, sd4[1], x0, y1 - t, W, t);
    side(x0, 0, x0 + t, 0, sd4[2], x0, y0, t, H);
    side(x1, 0, x1 - t, 0, sd4[3], x1 - t, y0, t, H);
    const rimG = b.createLinearGradient(x0, y0, x1, y1);
    rimG.addColorStop(0, rm[0]); rimG.addColorStop(0.5, rm[1]); rimG.addColorStop(1, rm[2]);
    const rr = (ins, rad) => { const a = x0 + ins, bb = y0 + ins, cc = x1 - ins, d = y1 - ins; b.beginPath(); b.moveTo(a + rad, bb); b.arcTo(cc, bb, cc, d, rad); b.arcTo(cc, d, a, d, rad); b.arcTo(a, d, a, bb, rad); b.arcTo(a, bb, cc, bb, rad); b.closePath(); };
    b.strokeStyle = rimG;
    rr(4, 12); b.globalAlpha = 0.22; b.lineWidth = 7; b.stroke();
    b.globalAlpha = 0.85; b.lineWidth = 1.6; b.stroke();
    rr(9, 9); b.globalAlpha = 0.3; b.lineWidth = 1.2; b.setLineDash([7, 5]); b.stroke(); b.setLineDash([]);  // 밧줄 꼬임 무늬
    if (!Z.cor) [[x0 + 20, y0 + 20, '#22d3ee'], [x1 - 20, y0 + 20, '#8b6bff'], [x0 + 20, y1 - 20, '#8b6bff'], [x1 - 20, y1 - 20, '#ff3d9a']].forEach(([kx, ky, col], i) => {
      b.save(); b.translate(kx, ky); b.rotate(i * 1.57 + 0.4); b.lineJoin = 'round';
      knotPath(b, 7.5); b.globalAlpha = 0.35; b.strokeStyle = col; b.lineWidth = 4.5; b.stroke();
      knotPath(b, 7.5); b.globalAlpha = 0.9; b.strokeStyle = mixHex(col, '#ffffff', 0.5); b.lineWidth = 1.3; b.stroke();
      b.restore();
    });
    b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    return c;
  }
  // 반짝 별, 앞쪽 빛망울, 기뢰 경고 고리, 단계 글씨
  // 크기 단계 표: min × step^i (i < n). qPick 은 가장 가까운 단계
  function qTable(fn, min, step, n) { const a = []; for (let i = 0; i < n; i++) a.push(fn(min * Math.pow(step, i))); a.min = min; a.ls = Math.log(step); return a; }
  function qPick(a, k) { const i = Math.round(Math.log(Math.max(1e-3, k) / a.min) / a.ls); return a[i < 0 ? 0 : i >= a.length ? a.length - 1 : i]; }
  function bakeTwinkle(sc) {
    sc = sc || 1;
    const R = 9 * sc, [c, g] = mk(R * 2, R * 2, S);
    g.translate(R, R); g.globalCompositeOperation = 'lighter';
    g.scale(sc, sc); const R0 = R; { const R = R0 / sc;
    let gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.55);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(200,225,255,0.55)'); gr.addColorStop(1, 'rgba(160,190,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.55, 0, 6.3); g.fill();
    for (let k = 0; k < 2; k++) {  // 십자 빛줄기
      g.save(); g.rotate(k * Math.PI / 2); gr = g.createLinearGradient(-R, 0, R, 0);
      gr.addColorStop(0, 'rgba(220,235,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(220,235,255,0)');
      g.fillStyle = gr; g.fillRect(-R, -0.55, R * 2, 1.1); g.restore();
    } }
    return { c, half: R };
  }
  function bakeBokeh(col, k) {
    const R = 26 * (k || 1), [c, g] = mk(R * 2, R * 2, S);
    const gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, rgba(col, 0.55)); gr.addColorStop(0.72, rgba(col, 0.42)); gr.addColorStop(0.86, rgba(mixHex(col, '#ffffff', 0.4), 0.5)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
    return { c, half: R };
  }
  // 먼 층 흐린 코어(그림 전용, 잡히지 않음): 초점이 나간 작은 빛 덩이. 진짜 코어와 달리 테두리·반사광·그림자 없음, 채도 낮춤, 크기 1/3
  function bakeGhost(col, R) {
    const [c, g] = mk(R * 2, R * 2, S), dc = mixHex(col, '#7a82a6', 0.5);
    const gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, rgba(mixHex(dc, '#ffffff', 0.35), 0.9)); gr.addColorStop(0.22, rgba(dc, 0.7)); gr.addColorStop(0.5, rgba(dc, 0.22)); gr.addColorStop(1, rgba(dc, 0));
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
    return { c, half: R };
  }
  // 재검 4라운드 (나): 넓은 PC 판에서만 성운 앞을 느리게 흐르는 반투명 빛 띠 한 겹(미리 구운 한 장, 프레임마다 1:1 로 한 번 찍음)
  function bakeBand() {
    const bw = W + 220, bh = 300, [c, g] = mk(bw, bh, S);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    let sd = 4242; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };  // 띠 전용 난수
    const path = (off, amp) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const u = i / 48, x = 30 + u * (bw - 60), y = bh * (0.7 - 0.4 * u) + off + amp * Math.sin(u * 7.1 + off * 0.05); if (i) g.lineTo(x, y); else g.moveTo(x, y); } };
    const lg = g.createLinearGradient(0, 0, bw, 0);
    const bc = SEA && SEA.band || ['60,200,255', '150,110,255', '255,90,190'];
    [[0, 0, 0], [0.12, 0, 1], [0.5, 1, 1], [0.88, 2, 1], [1, 2, 0]].forEach(([u, k, a]) => lg.addColorStop(u, `rgba(${bc[k]},${a})`));
    g.strokeStyle = lg;
    [[120, 0.045], [76, 0.06], [42, 0.08], [18, 0.1]].forEach(([w, a]) => { g.globalAlpha = a; g.lineWidth = w; path(0, 18); g.stroke(); });
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.05 + rnd() * 0.07; g.lineWidth = 0.8 + rnd() * 1.6; path((rnd() - 0.5) * 70, 14 + rnd() * 18); g.stroke(); }  // 가는 빛 실
    g.globalAlpha = 1;
    return { c, bw, bh };
  }
  function drawBand(tnow) {
    const b = SPR.band; if (!b) return;
    const x = W / 2 - 100 + Math.sin(tnow * 0.045) * 90 - shx * 0.5, y = H * 0.44 + Math.sin(tnow * 0.031 + 1) * 46 - shy * 0.5;
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(tnow * 0.21);
    if (flat) ctx.drawImage(b.c, Math.round(x * S + baseX - b.c.width / 2), Math.round(y * S + baseY - b.c.height / 2));
    else ctx.drawImage(b.c, x - b.bw / 2, y - b.bh / 2, b.bw, b.bh);
  }
  const BANNER_TXT = { 1: '슈퍼노바!', 2: '대형 슈퍼노바!', 3: '초대형 슈퍼노바!' };
  function bakeBanners() {
    SPR.ban = {};
    [1, 2, 3].forEach(tier => {
      const size = tier === 3 ? 66 : tier === 2 ? 58 : 48, txt = BANNER_TXT[tier];
      ctx.font = `400 ${size}px ${FONT_BIG}`;
      const tw = ctx.measureText(txt).width, w = tw + size * 1.2, h = size * 1.8;
      const [c, g] = mk(w, h, S);
      g.save(); g.translate(w / 2, h / 2); g.scale(w / h, 1);  // 글씨 뒤 흐린 어둠(지나가는 고리 빛·빛살이 글자를 가르지 않게)
      const bg = g.createRadialGradient(0, 0, 0, 0, 0, h / 2);
      bg.addColorStop(0, 'rgba(8,3,24,0.62)'); bg.addColorStop(0.6, 'rgba(8,3,24,0.4)'); bg.addColorStop(1, 'rgba(8,3,24,0)');
      g.fillStyle = bg; g.beginPath(); g.arc(0, 0, h / 2, 0, 6.3); g.fill(); g.restore();
      g.font = `400 ${size}px ${FONT_BIG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const gr = g.createLinearGradient(0, h / 2 - size / 2, 0, h / 2 + size / 2);
      if (tier === 3) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff3b0'); gr.addColorStop(1, '#ff9adb'); }
      else { gr.addColorStop(0, '#fffbe6'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#ff9a2a'); }
      g.shadowColor = tier === 3 ? '#ff3d9a' : '#ffb020'; g.shadowBlur = size * 0.45;
      g.strokeStyle = '#2a0c2e'; g.lineWidth = size * 0.2; g.strokeText(txt, w / 2, h / 2);
      g.shadowBlur = 0; g.fillStyle = gr; g.fillText(txt, w / 2, h / 2);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.strokeText(txt, w / 2, h / 2);
      SPR.ban[tier] = { c, w, h };
    });
  }
  function bakeAll() {
    SPR = {
      cyan: bakeOrb(15 * VB, '#22d3ee', null, 0, HK), pink: bakeOrb(15 * VB, '#ff3d7f', null, 0, HK), gold: bakeOrb(17 * VB, '#ffd23f', null, 0, HK),
      clock: bakeOrb(17 * VB, '#3ddc84', decoClock, 0, HK), magnet: bakeOrb(17 * VB, '#c9d4ff', decoMagnet, 0, HK), boss: bakeOrb(34 * VB, '#b06bff', decoBoss, 0, HK),
      mine: bakeMine(16),
      mineR: [0, 1, 2, 3, 4, 5].map(i => bakeMine(16, i * Math.PI / 24)),  // 8겹 대칭이라 45° 안 6단계(7.5°)면 돎 → 돌려 늘려 찍지 않고 1:1
      gCyan: bakeGlow(20, '#22d3ee', 0.9), gPink: bakeGlow(20, '#ff3d7f', 0.9), gGold: bakeGlow(20, '#ffd23f', 0.9), gGreen: bakeGlow(20, '#3ddc84', 0.9),
      gWhite: bakeGlow(20, '#ffffff', 0.9), gRed: bakeGlow(14, '#ff2a2a', 1), gViolet: bakeGlow(20, '#b06bff', 0.9), gOrange: bakeGlow(20, '#ff8a1a', 0.9),
      dust: bakeGlow(3, '#dfe6ff', 0.9)
    };
    // 크기가 프레임마다 바뀌는 작은 빛(별 반짝·코어 불씨·가장자리 반짝)은 크기 단계별로 미리 구워 늘리지 않고 1:1 로 찍음(늘려 찍기가 가장 비쌈)
    SPR.twQ = qTable(k => bakeTwinkle(k), 0.3, 1.15, 16);
    // 재검 5라운드: 뒤 층 그림(성운 한 장·먼 무리·빛 띠·반짝 별)은 뒤 캔버스 배율 SB 로 구움(나눌 때). 굽는 시간도 줄어듦
    const S0 = S; if (split) S = SB;
    SPR.twB = split ? qTable(k => bakeTwinkle(k), 0.3, 1.15, 16) : SPR.twQ;
    S = S0;
    bakeBack();
    SPR.glQ = {}; ['gCyan', 'gPink', 'gGold', 'gGreen', 'gWhite', 'gViolet'].forEach(n => { const col = { gCyan: '#22d3ee', gPink: '#ff3d7f', gGold: '#ffd23f', gGreen: '#3ddc84', gWhite: '#ffffff', gViolet: '#b06bff' }[n]; SPR.glQ[n] = qTable(k => bakeGlow(20 * k, col, 0.9), 0.55, 1.12, 13); });
    SPR.lg = { cyan: bakeOrb(15, '#22d3ee', null, 1), pink: bakeOrb(15, '#ff3d7f', null, 1), gold: bakeOrb(17, '#ffd23f', null, 1), clock: bakeOrb(17, '#3ddc84', decoClock, 1), magnet: bakeOrb(17, '#c9d4ff', decoMagnet, 1) };
    bakeBanners();
    warmUp();
  }
  // 색이 계절 옷을 따라가는 그림만(먼 무리·빛 띠·성운 한 장·빛망울·네 귀 가지). 옷을 갈아입을 때도 여기만 다시 구움(전체 굽기는 0.2초 넘음)
  function bakeBack() {
    const far = SEA && SEA.far || ['#22d3ee', '#ff3d7f', '#ffd23f', '#9a7bff'], bk = SEA && SEA.bk || ['#22d3ee', '#ff3d9a', '#9a6bff'];
    SPR.gh = far.map(c => bakeGhost(c, 15)); SPR.ghs = far.map(c => bakeGhost(c, 10));
    SPR.bkI = bokeh.map(b => bakeBokeh(bk[b.c], b.k));  // 빛망울마다 제 크기로 구워 1:1 로 찍음
    // 귀마다 그림 한 장(s): 그 귀의 꼭짓점이 (0,0), 판 안쪽으로 CORW 까지. 흔들리는 귀(k)는 돌려 둘 그림(c)을 하나 더 가짐
    COR = SEA ? SEA.cor.map((f, i) => {
      const z = CORW + 10, u = i & 1 ? CORW : 10, v = i > 1 ? CORW : 10, k = SEA.sw[i], [s, g] = mk(z, z, S), o = { s, c: s, u, v, k, x: i & 1 ? W - u : -u, y: i > 1 ? H - v : -v };
      g.translate(u, v); g.lineJoin = g.lineCap = 'round'; f(g); if (k) { [o.c, o.g] = mk(z, z, S); o.g.drawImage(s, 0, 0, z, z); } return o;
    }) : [];
    if (SEA && SEA.strip) { const [c, g] = mk(W, 40, S); g.translate(0, 40); g.lineJoin = g.lineCap = 'round'; SEA.strip(g, W); COR.push({ c, x: 0, y: H - 40 }); }  // 바닥 테두리에 쌓인 것(코어가 못 닿는 12px 안)
    if (SEA) { const [c, g] = mk(84, 84, S); g.fillStyle = LSA.rad(g, 42, 42, 42, [[0, 'rgba(3,2,20,0.8)'], [0.56, 'rgba(3,2,20,0.76)'], [1, 'rgba(3,2,20,0)']]); g.fillRect(0, 0, 84, 84); SPR.sh = { c, half: 42 }; }  // 기뢰 밑 어둠
    const S0 = S; if (split) S = SB;
    bakeSwarms();
    SPR.band = HK > 1 ? bakeBand() : null;
    bgCanvas = bakeBg();
    S = S0;
  }
  const CORW = 150; let corN = 0;
  // 계절 옷의 네 귀 가지: 코어·기뢰·줄보다 늘 밑. 아주 느리게 흔들리고 큰 고리의 물결이 지나가면 살짝 밀림.
  //   돌려 찍기는 비싸서(칠하는 시간이 두 배) 열여섯 장에 한 번씩 차례로 돌려 두고(물결 때만 매번) 판에는 1:1 로 찍음
  function drawCor(t) {
    const n = ++corN & 15, mv = waves.length > 0; if (flat) ctx.setTransform(1, 0, 0, 1, baseX, baseY);
    for (let i = COR.length; i-- > 0;) {
      const { s, c, g, u, v, k, x, y } = COR[i];
      if (g && (mv || n === i * 4) && !calm()) {
        const d = mv ? waveAt(i & 1 ? W - 50 : 50, i > 1 ? H - 50 : 50) : [0, 0];
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(u * S, v * S); g.rotate(k * (0.011 * Math.sin(t * 0.55 + i * 1.9) + (d[0] - d[1]) * 0.0016)); g.drawImage(s, -u * S, -v * S);
      }
      if (flat) ctx.drawImage(c, Math.round(x * S), Math.round(y * S)); else ctx.drawImage(c, x, y, c.width / S, c.height / S);
    }
    if (flat) ctx.setTransform(S, 0, 0, S, baseX, baseY);
    if (SEA) for (let i = 0; i < mines.length; i++) blit(SPR.sh, mines[i].x, mines[i].y);  // 성운·잎 위에서도 기뢰가 먼저 보이게
  }
  // 처음 쓰는 그림·글꼴은 첫 사용 프레임에서 준비 비용이 들어 프레임이 튐 → 구울 때 한 번씩 미리 찍어 둠(다음 프레임 배경이 덮음)
  function warmUp() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const each = v => { if (!v) return; if (v.c) ctx.drawImage(v.c, 0, 0, 4, 4); else if (Array.isArray(v)) v.forEach(each); else if (typeof v === 'object') Object.values(v).forEach(each); };
    each(SPR); (split ? bctx : ctx).drawImage(bgCanvas, 0, 0, 4, 4);
    if (split) { bctx.setTransform(1, 0, 0, 1, 0, 0); SWARM.forEach(sw => sw.spr && bctx.drawImage(sw.spr.c, 0, 0, 4, 4)); if (SPR.band) bctx.drawImage(SPR.band.c, 0, 0, 4, 4); SPR.twB.forEach(v => bctx.drawImage(v.c, 0, 0, 4, 4)); }
    const ts = Math.max(15, Math.ceil(13 / viewSc)), b0 = Math.ceil(20 / viewSc), seen = {};  // 떠오르는 글이 실제로 쓰는 글자 크기들(addFloat 와 같은 식)
    [22, 26, 28, 30, 34, 38, 42, 46].forEach(sz => {
      const size = Math.max(sz, b0); if (seen[size]) return; seen[size] = 1;
      const ft = { big: '+-0123456789,초빈고리', tag: '개 · 같은 색 2배 슈퍼노바 대형 초대형 +3초 시계 +4초 자석: 고리 자리로 모여요 보스 보호막 남음 격파 기뢰를 가뒀어요 콤보 끊김 선을 시작점까지 이어야 잡혀요', col: '#fff', size, tsize: ts };
      bakeFloat(ft); ctx.drawImage(ft.spr.c, 0, 0, 4, 4);
    });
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
  // 재검 3라운드(봇 판 118ms 한 번): 다시 굽기(bakeAll)는 한 번에 0.2초 넘게 걸림 → 판 도중(그리고 '시간 끝!')엔 하지 않고 미뤘다가 결과창·다음 판 시작 때.
  //   휴대폰 가로는 주소창이 접히면 100dvh 가 바뀌어 판 폭이 달라지므로, 판 도중 크기 변화로 굽기가 끼어들 수 있었음.
  let pendingFit = false;
  // 캔버스 저장 픽셀 상한(재검 4라운드 측정): 1920×1080@2 봇 판에서 400만(2309×1732)까지는 rAF 콜백 p95 0.8ms 그대로,
  //   460만·520만은 콜백 p95 12ms·간격 100ms 넘음 6~8번(큰 캔버스는 그리기가 주 스레드로 넘어가는 듯) → 400만
  const PX_MAX = 4e6;
  function fitCanvas(force, now) {
    const cw = canvas.getBoundingClientRect().width || W;
    viewSc = cw / W;
    if (!now && (running || timeUpT > 0) && bgCanvas) { pendingFit = true; return; }
    pendingFit = false;
    // 화면에 보이는 크기 × 기기 배율에 맞춰(1/8 단위, 모자라도 4% 안) 저장 픽셀 상한까지. 느린 기기는 quality 가 낮아지며 1.25 → 1 로 줄임.
    // 재검 3라운드: 레티나 노트북(배율 2 이하, 판 폭 1000px 안팎)은 2 에서 막혀 또렷함 0.84 → 배율 2 이하 기기는 2.4(저장 폭 1920)까지
    const dpr = window.devicePixelRatio || 1;
    // 재검 4라운드: 상한 2.4 → '필요 배율까지, 단 저장 픽셀 PX_MAX 이하'(1440×900@2 → 필요 배율 그대로, 1920×1080@2 → 2.88·저장 2309×1732)
    //   느린 기기(quality 1)는 필요 배율의 0.75배(1920@1 → 1.22, 1920@2 → 2.4 = 예전 수준), quality 0 은 1.
    const capPx = Math.sqrt(PX_MAX / (W * H));
    const cap = quality === 2 ? capPx : quality === 1 ? Math.max(1, Math.min(capPx, viewSc * dpr) * 0.75) : 1;
    const want = Math.max(1, Math.min(cap, Math.ceil(viewSc * dpr * 8 - 0.5) / 8));
    const hk = viewSc >= 1.2 ? 1.13 : 1;
    // 재검 5라운드: 뒤 층 배율 SB = 1(게임 좌표 800×600 = 48만 px, 성운·별·먼 무리는 흐려도 티 안 남). 앞 캔버스가 크고(220만 px 넘음) 배율이 뒤의 1.35배 넘을 때만 나눔
    //   (1920×1080@2 → 앞 2.88·뒤 1, 1440×900@2 → 앞 2.75·뒤 1. 1920@1·휴대폰은 지금처럼 한 장)
    //   잰 값(1920@2 봇 판 45초, 50ms 넘음): 안 나눔 17~53 · 뒤 1.625 로 나눔 13~27 · 뒤 1 로 나눔 4~5(공개판 3~16). 뒤 층 픽셀 수가 컸음
    const sb = 1, sp = !!bctx && want >= sb * 1.35 && W * H * want * want > 2.2e6;
    if (!force && Math.abs(want - S) < 0.01 && hk === HK && sp === split && Math.abs(sb - SB) < 0.01 && bgCanvas) return;
    S = want; HK = hk; SB = sb; split = sp;
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S);
    if (bgEl) { if (split) { bgEl.width = Math.round(W * SB); bgEl.height = Math.round(H * SB); } else { bgEl.width = 1; bgEl.height = 1; } bgEl.hidden = !split; }
    bakeAll();
    drawLegend();
  }
  let fitT = 0;
  window.addEventListener('resize', () => { rectC = null; clearTimeout(fitT); fitT = setTimeout(() => { const nb = !running && timeUpT <= 0 && pickBoard(); placeGlow(); fitCanvas(nb); }, 120); });

  // 안내창 그림(이모지 대신 게임 속 그림 그대로)
  function drawLegend() {
    document.querySelectorAll('canvas[data-ic]').forEach(cv => {
      const ids = cv.dataset.ic.split(','), d = Math.min(2, window.devicePixelRatio || 1), cell = 26;
      cv.width = ids.length * cell * d; cv.height = cell * d;
      cv.style.width = ids.length * cell + 'px'; cv.style.height = cell + 'px';
      const g = cv.getContext('2d'); g.scale(d, d);
      ids.forEach((id, i) => {
        const s = (SPR.lg && SPR.lg[id]) || SPR[id]; if (!s) return;
        const base = id === 'mine' ? 16 + 8 : id === 'boss' ? 34 : 17, k = 11 / base, dd = s.half * 2 * k;
        g.drawImage(s.c, i * cell + cell / 2 - dd / 2, cell / 2 - dd / 2 - (id === 'mine' ? 0 : 1), dd, dd);
        if (id === 'mine') { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(i * cell + cell / 2, cell / 2, 2, 0, 6.3); g.fill(); }
        if (id === 'clock') { g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(i * cell + cell / 2, cell / 2 - 1); g.lineTo(i * cell + cell / 2, cell / 2 - 5.5); g.moveTo(i * cell + cell / 2, cell / 2 - 1); g.lineTo(i * cell + cell / 2 + 3, cell / 2 - 1); g.stroke(); }
      });
    });
  }

  // 먼지 2겹: 먼 것(작고 느림)·가까운 것(크고 조금 빠름). 연출 전용 난수.
  let dust = [];
  for (let i = 0; i < 38; i++) {  // 재검 3라운드: 먼 층(흐린 코어 무리·빛 먼지 줄기)이 더해져 먼지 60 → 38, 반짝 별 30 → 20 (프레임 시간 유지)
    const near = i >= 28;
    dust.push({ x: Math.random() * W, y: Math.random() * H, near, r: near ? 1.6 + Math.random() * 1.6 : 0.7 + Math.random() * 0.7, a: near ? 0.16 + Math.random() * 0.2 : 0.22 + Math.random() * 0.3, vx: (near ? 13 : 5) * (0.6 + Math.random() * 0.8), vy: -(near ? 7 : 3) * (0.5 + Math.random()), ph: Math.random() * 6.3, kx: 0, ky: 0 });
  }
  // 반짝이는 먼 별(배경 위, 깜박임) · 앞쪽 빛망울(코어 앞을 천천히 지나가는 흐린 큰 빛, 판에 깊이). 연출 전용 난수.
  const stars = [], bokeh = [];
  for (let i = 0; i < 20; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6.3, sp: 0.7 + Math.random() * 2.2, k: 0.45 + Math.random() * 0.7, ox: 0, oy: 0 });
  for (let i = 0; i < 5; i++) bokeh.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 10), vy: -3 - Math.random() * 6, k: 0.8 + Math.random() * 1.1, a: 0.07 + Math.random() * 0.07, c: i % 3, ph: Math.random() * 6.3 });
  // 재검 3라운드 그림 전용 먼 층(잡히지 않음·점수와 무관, 전용 난수): 멀리 떠도는 흐린 코어 무리 + 빛 먼지 줄기. 시차로 천천히 움직임.
  let fsd = 90813; const frnd = () => { fsd = (Math.imul(fsd, 1664525) + 1013904223) >>> 0; return fsd / 4294967296; };
  const STREAMS = [
    { y0: 0.95, y1: 0.1, amp: 44, ph: 0.4, f: 1.1, w: 22, col: '#bfe6ff', n: 20, v: 0.02 },
    { y0: 1.08, y1: 0.42, amp: 32, ph: 2.2, f: 1.6, w: 15, col: '#e2c8ff', n: 13, v: 0.015 },
    { y0: 0.58, y1: -0.1, amp: 38, ph: 4.1, f: 0.85, w: 17, col: '#ffd3ee', n: 13, v: 0.012 }
  ];
  const sp2 = [0, 0];
  function streamPt(st, u) { sp2[0] = -40 + u * (W + 80); sp2[1] = H * (st.y0 + (st.y1 - st.y0) * u) + st.amp * Math.sin(u * 6.283 * st.f + st.ph); return sp2; }
  function streamLut(st) { st.lut = st.lut || new Float32Array(130); for (let i = 0; i <= 64; i++) { const q = streamPt(st, i / 64); st.lut[i * 2] = q[0]; st.lut[i * 2 + 1] = q[1]; } }
  STREAMS.forEach(st => { streamLut(st); st.p = []; for (let i = 0; i < st.n; i++) st.p.push({ u: frnd(), off: (frnd() + frnd() - 1) * st.w, sz: 1 + frnd() * 1.3, sp: 0.6 + frnd() * 0.8, hi: i % 5 === 0 }); });
  const SWARM = [];
  for (let j = 0; j < 10; j++) {  // 재검 4라운드: 6 → 10무리(뒤 4무리는 넓은 PC 판에서만 그림)
    const d = j < 4 || j >= 8 ? 0 : 1, sw = { wide: j >= 6, x: frnd() * (W + 120) - 60, y: frnd() * (H + 120) - 60, d, vx: (d ? 8 : 3.5) * (0.7 + frnd() * 0.6), vy: -(d ? 4.5 : 2) * (0.5 + frnd()), m: [] };
    const nm = 2 * (d ? 6 + (j & 1) : 7 + (j & 1));  // 재검 4라운드: 무리당 점 수 2배·밝기 1.6배(PC 판이 비어 보임). 테두리·반사·그림자 없는 흐린 덩이 그대로
    for (let i = 0; i < nm; i++) sw.m.push({ rr: 6 + frnd() * (d ? 46 : 36), an: frnd() * 6.3, w: (frnd() < 0.5 ? -1 : 1) * (0.12 + frnd() * 0.3), c: (j + i) % 4, a: Math.min(0.9, 1.6 * (d ? 0.5 + frnd() * 0.3 : 0.36 + frnd() * 0.24)), ph: frnd() * 6.3 });
    SWARM.push(sw);
  }
  // 무리 하나 = 미리 구운 그림 한 장(코어마다 찍으면 drawImage 가 45번 → 9번으로 줄여 프레임 시간 지킴)
  function bakeSwarms() {
    for (let j = 0; j < SWARM.length; j++) {
      const sw = SWARM[j], set = sw.d ? SPR.gh : SPR.ghs, R = set[0].half;
      let ext = 0; sw.m.forEach(m => { ext = Math.max(ext, m.rr); });
      const half = Math.ceil(ext + R + 2), [c, g] = mk(half * 2, half * 2, S);
      g.globalCompositeOperation = 'lighter';
      sw.m.forEach(m => { g.globalAlpha = m.a; const sp = set[m.c]; g.drawImage(sp.c, half + Math.cos(m.an) * m.rr - R, half + Math.sin(m.an) * m.rr * 0.7 - R, R * 2, R * 2); });
      sw.spr = { c, half };
    }
  }
  function stepFar(dt) {
    for (let j = 0; j < SWARM.length; j++) {
      const sw = SWARM[j]; sw.x += sw.vx * dt; sw.y += sw.vy * dt;
      if (sw.x > W + 90) sw.x = -90; if (sw.y < -90) sw.y = H + 90;
      sw.ph = (sw.ph || j) + dt * 0.7;
    }
    for (let j = 0; j < STREAMS.length; j++) { const st = STREAMS[j]; for (let i = 0; i < st.p.length; i++) { const q = st.p[i]; q.u += st.v * q.sp * dt; if (q.u >= 1) q.u -= 1; } }
  }
  // depth 0 = 먼 무리(작고 느림), 1 = 가까운 무리. 화면이 천천히 흔들리는 듯한 시차(cx,cy) + 판 흔들림의 일부만 따라감(멀수록 덜)
  function drawSwarm(depth, tnow) {
    const cx = Math.sin(tnow * 0.11) * 16 * (depth ? 0.75 : 0.35) - shx * (depth ? 0.3 : 0.6), cy = Math.cos(tnow * 0.083) * 10 * (depth ? 0.75 : 0.35) - shy * (depth ? 0.3 : 0.6);
    for (let j = 0; j < SWARM.length; j++) {
      const sw = SWARM[j]; if (sw.d !== depth || !sw.spr || (quality === 0 && (j & 1)) || (sw.wide && HK <= 1)) continue;
      ctx.globalAlpha = 0.82 + 0.18 * Math.sin(sw.ph || 0);
      put(sw.spr, sw.x + cx, sw.y + cy, 1);
    }
  }
  function drawStreams() {  // 흐린 알갱이 한 번 + 밝은 알갱이 한 번 = 채우기 2번(줄기 색은 미리 구운 길이 맡음)
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? '#ffffff' : SEA ? SEA.dc : '#dfe4ff'; ctx.globalAlpha = pass ? 0.75 : 0.42; ctx.beginPath();
      for (let j = 0; j < STREAMS.length; j++) {
        const st = STREAMS[j];
        for (let i = 0; i < st.p.length; i++) {
          const q = st.p[i]; if (q.hi !== !!pass) continue;
          const e = Math.min(1, q.u * 8, (1 - q.u) * 8), z = q.sz * (pass ? 1.4 : 1) * (0.4 + 0.6 * e), L = st.lut;
          const f = q.u * 64, i0 = f | 0, t = f - i0, a = i0 * 2;  // 미리 잰 길(65점)에서 선형 보간
          ctx.rect(L[a] + (L[a + 2] - L[a]) * t - z / 2, L[a + 1] + (L[a + 3] - L[a + 1]) * t + q.off - z / 2, z, z);
        }
      }
      ctx.fill();
    }
  }
  function stepStars(dt) {
    for (let i = 0; i < stars.length; i++) stars[i].ph += stars[i].sp * dt;
    for (let i = 0; i < bokeh.length; i++) {
      const b = bokeh[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * 0.6;
      if (b.x > W + 60) b.x = -60; else if (b.x < -60) b.x = W + 60;
      if (b.y < -60) b.y = H + 60;
    }
  }
  // 판 물결이 점(x,y)을 바깥으로 미는 양(그림만). 밀린 거리 [dx,dy] 를 out 에 씀
  const wv2 = [0, 0];
  function waveAt(x, y) {
    wv2[0] = 0; wv2[1] = 0;
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i]; if (!w.amp) continue;
      const dx = x - w.x, dy = y - w.y, dd = Math.hypot(dx, dy) || 1, f = dd - w.t * w.spd;
      if (f > -120 && f < 50) { const k = Math.cos((f + 35) / 85 * Math.PI / 2) * w.amp * Math.max(0, 1 - w.t / w.life); wv2[0] += dx / dd * k; wv2[1] += dy / dd * k; }
    }
    return wv2;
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

  // 빛 밧줄(기본·매화 덩굴 줄기·닫히는 고리): 넓은 빛(덧그리기 2겹) + 굵기가 변하는 몸 + 꼬임 무늬 심. shadowBlur 는 쓰지 않음. 불꽃·사탕·무지개는 아래 drawFlame·drawCandy·drawBow
  const PAL = {
    '': { glow: '#22d3ee', body: () => '#35dcf2', core: '#ffffff', dash: [7, 4] },
    vine: { glow: '#2f9a63', gw: 1.9, body: () => '#478a40', core: '#b9ec96', dash: [2, 9] }
  };
  // 매화 덩굴: 꽃 두 가지·봉오리·잎을 한 번만 구워 둠
  function bakeVine() {
    const flower = (r, a, b, c0) => {
      const half = r * 1.35, [c, g] = mk(half * 2, half * 2, S * 1.5); g.translate(half, half);
      const petal = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.16, -r * 0.6, r * 0.92, -r * 0.62, r, -r * 0.09); g.quadraticCurveTo(r * 0.9, 0, r, r * 0.09); g.bezierCurveTo(r * 0.92, r * 0.62, r * 0.16, r * 0.6, 0, 0); };
      g.fillStyle = 'rgba(16,3,24,0.5)'; for (let k = 0; k < 5; k++) { g.save(); g.translate(0, r * 0.13); g.rotate(k * 1.2566 - 1.5708); g.scale(1.07, 1.07); petal(); g.fill(); g.restore(); }
      for (let k = 0; k < 5; k++) {
        g.save(); g.rotate(k * 1.2566 - 1.5708);
        const gr = g.createRadialGradient(r * 0.1, 0, 0, r * 0.5, 0, r * 0.66); gr.addColorStop(0, c0); gr.addColorStop(0.42, b); gr.addColorStop(1, a);
        petal(); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(196,38,104,0.4)'; g.lineWidth = r * 0.055; g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = r * 0.07; g.lineCap = 'round'; g.beginPath(); g.arc(r * 0.56, -r * 0.03, r * 0.28, -2.3, -1.1); g.stroke(); g.restore();
      }
      for (let k = 0; k < 11; k++) { const an = k * 0.571 + 0.2, q = r * (k % 2 ? 0.46 : 0.36); g.strokeStyle = 'rgba(255,244,214,0.95)'; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * q, Math.sin(an) * q); g.stroke(); g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(Math.cos(an) * q, Math.sin(an) * q, r * 0.075, 0, 6.3); g.fill(); }
      g.fillStyle = '#b8e07a'; g.beginPath(); g.arc(0, 0, r * 0.12, 0, 6.3); g.fill();
      return { c, half };
    };
    const lw = 15, lh = 8, [lc, lg] = mk(lw, lh, S * 1.5);
    const lgr = lg.createLinearGradient(0, 0, 0, lh); lgr.addColorStop(0, '#a8e27c'); lgr.addColorStop(0.5, '#5cae52'); lgr.addColorStop(1, '#2f7340');
    lg.beginPath(); lg.moveTo(0.4, lh / 2); lg.bezierCurveTo(lw * 0.3, -0.6, lw * 0.75, 0.4, lw - 0.5, lh / 2); lg.bezierCurveTo(lw * 0.75, lh - 0.4, lw * 0.3, lh + 0.6, 0.4, lh / 2); lg.fillStyle = lgr; lg.fill();
    lg.strokeStyle = 'rgba(14,48,30,0.7)'; lg.lineWidth = 0.7; lg.stroke(); lg.strokeStyle = 'rgba(232,255,206,0.8)'; lg.lineWidth = 0.6; lg.beginPath(); lg.moveTo(1, lh / 2); lg.lineTo(lw - 2.4, lh / 2); lg.stroke();
    return { f: [flower(10, '#ff7fb2', '#ffc2da', '#ff4f8f'), flower(9, '#ffd3e4', '#ffffff', '#ff86b4')], leaf: { c: lc, w: lw, h: lh } };
  }
  function drawVine(pts, tnow, nowMs) {
    const V = SPR.vn || (SPR.vn = bakeVine()), n = pts.length, full = n >= MAX_TRAIL;
    // 줄기를 감는 가는 덩굴손 두 가닥(그은 길이 4마다 한 점 → 빨리 그어도 매끈하게 감김)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.95;
    [['#1f5232', 0], ['#a4e07c', 3.14]].forEach(([col, ph]) => {
      ctx.strokeStyle = col; ctx.lineWidth = ph ? 1.5 : 2.1; ctx.beginPath(); let first = true;
      for (let i = 1; i < n; i++) {
        const a = pts[i - 1], b = pts[i], L = b.l - a.l || 1, dx = (b.x - a.x) / L, dy = (b.y - a.y) / L;
        for (let l = Math.ceil(a.l / 4) * 4; l < b.l; l += 4) { const o = Math.sin(l * 0.19 + ph) * 4.2, q = l - a.l, X = a.x + dx * q - dy * o, Y = a.y + dy * q + dx * o; if (first) { ctx.moveTo(X, Y); first = false; } else ctx.lineTo(X, Y); }
      }
      ctx.stroke();
    });
    // 잎과 꽃: 길이 15마다 하나씩 번갈아. 그은 자리에서 잎이 돋고 꽃이 톡톡 피어남
    const put2 = flower => {
      for (let i = 1; i < n; i++) {
        const a = pts[i - 1], b = pts[i], L = b.l - a.l || 1, dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, tail = full ? Math.min(1, i / 5) : 1;
        for (let m = Math.ceil((a.l + 0.01) / 15); m * 15 <= b.l; m++) {
          if ((m % 3 === 1) !== flower) continue;
          const q = m * 15 - a.l, x = a.x + dx * q, y = a.y + dy * q, h = (m * 37 + 11) % 17, age = nowMs - b.t;
          if (!flower) {
            const z = Math.min(1, age / 190) * tail * (0.86 + h * 0.02), sd = m % 2 ? 1 : -1; if (z < 0.03) continue;
            ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx) + sd * (0.84 + 0.1 * Math.sin(tnow * 3 + m))); ctx.drawImage(V.leaf.c, 1.5, -V.leaf.h * z / 2, V.leaf.w * z, V.leaf.h * z); ctx.restore();
          } else {
            const u = Math.min(1, (age - 50) / 260); if (u <= 0) continue;
            const z = (1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)) * tail * (0.88 + h * 0.018), o = (h % 3 - 1) * 3.2, s = V.f[((m / 3) | 0) % 2], w = s.half * 2 * z;
            ctx.save(); ctx.translate(x - dy * o, y + dx * o); ctx.rotate(m * 1.7 + Math.sin(tnow * 1.6 + m) * 0.12); ctx.drawImage(s.c, -w / 2, -w / 2, w, w); ctx.restore();
          }
        }
      }
    };
    put2(false); put2(true);
    const h = pts[n - 1], s = V.f[0], w = s.half * 2 * (1.25 + 0.06 * Math.sin(tnow * 7));
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(tnow * 2.4); ctx.drawImage(s.c, -w / 2, -w / 2, w, w); ctx.restore();
    ctx.globalAlpha = 1;
  }
  // ── 밧줄 스킨 셋(불꽃·사탕·무지개): 그은 점을 5px 간격으로 매끈하게 다시 찍은 길 위에 그림. 판정은 원래 점 그대로(겉모습만) ──
  // 길의 점 = [x, y, 방향x, 방향y, 그은 길이, 그은 시각]
  function ropePath(pts) {
    const out = [], n = pts.length, add = (ax, ay, bx, by, cx, cy, l0, l1, t0, t1, end) => {  // a → c, 휘는 점 b
      const k = Math.max(1, Math.round((l1 - l0) / 5));
      for (let j = 0; j < k + (end ? 1 : 0); j++) {
        const u = j / k, v = 1 - u; let dx = v * (bx - ax) + u * (cx - bx), dy = v * (by - ay) + u * (cy - by); const d = Math.hypot(dx, dy) || 1;
        out.push([v * v * ax + 2 * u * v * bx + u * u * cx, v * v * ay + 2 * u * v * by + u * u * cy, dx / d, dy / d, l0 + (l1 - l0) * u, t0 + (t1 - t0) * u]);
      }
    };
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      const A = a ? [(a.x + p.x) / 2, (a.y + p.y) / 2, (a.l + p.l) / 2, (a.t + p.t) / 2] : [p.x, p.y, p.l, p.t], C = b ? [(b.x + p.x) / 2, (b.y + p.y) / 2, (b.l + p.l) / 2, (b.t + p.t) / 2] : [p.x, p.y, p.l, p.t];
      if (!a) add(p.x, p.y, (p.x + C[0]) / 2, (p.y + C[1]) / 2, C[0], C[1], p.l, C[2], p.t, C[3], n < 2);
      else if (!b) add(A[0], A[1], (p.x + A[0]) / 2, (p.y + A[1]) / 2, p.x, p.y, A[2], p.l, A[3], p.t, true);
      else add(A[0], A[1], p.x, p.y, C[0], C[1], A[2], C[2], A[3], C[3], false);
    }
    return out;
  }
  // 옆으로 o, 화면에서 (ox, oy) 만큼 비킨 길
  function traceRope(R, o, ox, oy) { ctx.beginPath(); for (let i = 0; i < R.length; i++) { const p = R[i], x = p[0] - p[3] * o + (ox || 0), y = p[1] + p[2] * o + (oy || 0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
  // 그은 길이 step 마다 한 번: f(x, y, 방향x, 방향y, 순번, 그은 시각)
  function alongRope(R, step, f, ph) {  // ph = 앞으로 밀린 양(흘러가는 빛)
    for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], L = b[4] - a[4]; if (L <= 0) continue; const s = ph || 0; for (let m = Math.ceil((a[4] - s + 0.001) / step); m * step + s <= b[4]; m++) { const u = (m * step + s - a[4]) / L; f(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[2], b[3], m, a[5] + (b[5] - a[5]) * u); } }
  }
  // 번지는 빛: 가늘어지는 선을 옅게 여러 번 겹쳐 띠 자국이 없게
  function ropeGlow(R, col, w, a) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; const long = R.length > 360; ctx.globalAlpha = long ? a * 1.6 : a; traceRope(R, 0); for (const k of long ? [0.9, 0.65, 0.42] : [1, 0.84, 0.69, 0.55, 0.42]) { ctx.lineWidth = w * k; ctx.stroke(); } }
  const popIn = (age, d) => { const u = Math.min(1, age / d); return u <= 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); };
  function starPath(g, r, k, rot) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, q = i % 2 ? r * k : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
  function heartPath(g, s) { g.beginPath(); g.moveTo(0, s * 0.95); g.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.95, -s * 1.15, 0, -s * 0.42); g.bezierCurveTo(s * 0.95, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.95); g.closePath(); }
  // 계절 꾸미기 파일에 넘기는 도구(x = 지금 그리는 붓, S = 화면 배율). own(이름, 만드는 법) = 화면 크기가 바뀔 때까지 한 번만 만드는 그림 창고
  const LSA = {
    get x() { return ctx; }, get S() { return S; }, get W() { return W; }, get H() { return H; }, mk, mix, rgba, spr, trace: traceRope, along: alongRope, glow: ropeGlow, popIn, starPath, heartPath, add: addBit,
    pic(h, f) { const [c, g] = mk(h * 2, h * 2, S * 1.5); g.translate(h, h); g.lineJoin = g.lineCap = 'round'; f(g); return { c, half: h }; },
    rad(g, x, y, r, cs) { const q = g.createRadialGradient(x, y, 0, x, y, r); cs.forEach(([k, c]) => q.addColorStop(k, c)); return q; },
    lin(g, x0, y0, x1, y1, cs) { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach(([k, c]) => q.addColorStop(k, c)); return q; },
    own(k, f) { const o = SPR.own || (SPR.own = {}); return o[k] || (o[k] = f()); }
  };
  function bakeRopes() {
    const o = {}, box = LSA.pic, rad = LSA.rad;
    // 막대사탕 머리: 소용돌이 + 유리 광
    o.lolly = box(17, g => {
      g.fillStyle = 'rgba(60,4,30,0.6)'; g.beginPath(); g.arc(0.6, 1.4, 14, 0, 6.3); g.fill(); g.fillStyle = '#fff6fa'; g.beginPath(); g.arc(0, 0, 13, 0, 6.3); g.fill();
      g.save(); g.beginPath(); g.arc(0, 0, 13, 0, 6.3); g.clip();
      for (let k = 0; k < 6; k++) { const a = k * 1.0472; g.fillStyle = k % 2 ? '#ff7fae' : '#ff2f74'; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 14; i++) { const u = i / 14, b = a + u * 1.9; g.lineTo(Math.cos(b) * 14 * u, Math.sin(b) * 14 * u); } for (let i = 14; i >= 0; i--) { const u = i / 14, b = a + 0.56 + u * 1.9; g.lineTo(Math.cos(b) * 14 * u, Math.sin(b) * 14 * u); } g.closePath(); g.fill(); }
      g.fillStyle = rad(g, -4, -5, 19, [[0, 'rgba(255,255,255,0.35)'], [0.55, 'rgba(255,255,255,0)'], [1, 'rgba(110,0,50,0.55)']]); g.fillRect(-14, -14, 28, 28); g.restore();
      g.strokeStyle = '#a30f45'; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, 13, 0, 6.3); g.stroke();
    });
    o.gloss = box(17, g => { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 9.4, -2.7, -1.75); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-1.4, -9.6, 1.3, 0, 6.3); g.fill(); });
    // 껍질에 싼 사탕 세 가지
    o.wrap = [['#7cf0c8', '#14a07a', '#0a5c48'], ['#ffe27a', '#f0a010', '#8a5200'], ['#a9c8ff', '#4a7cf0', '#1f3f9a']].map(([a, b, d]) => box(15, g => {
      for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(5.5, 0); g.quadraticCurveTo(9, -2, 13.4, -6.2); g.lineTo(12.2, -2.2); g.lineTo(14.2, -0.6); g.lineTo(12.4, 1.8); g.lineTo(13, 6); g.quadraticCurveTo(8.6, 2.4, 5.5, 0); g.closePath(); g.fillStyle = a; g.fill(); g.strokeStyle = d; g.lineWidth = 0.9; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(7.4, -0.4); g.lineTo(12, -3.4); g.stroke(); g.restore(); }
      g.beginPath(); g.ellipse(0, 0, 7.4, 6.2, 0, 0, 6.3); g.fillStyle = rad(g, -2, -2.4, 10, [[0, '#ffffff'], [0.3, a], [0.75, b], [1, d]]); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.7; for (const q of [-5, 0, 5]) { g.beginPath(); g.moveTo(q - 2.4, -7); g.quadraticCurveTo(q + 1.4, 0, q - 2.4, 7); g.stroke(); } g.restore(); g.beginPath(); g.ellipse(0, 0, 7.4, 6.2, 0, 0, 6.3); g.strokeStyle = d; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-2.6, -3, 2, 1.1, -0.5, 0, 6.3); g.fill();
    }));
    // 불꽃 혀 네 가지(아래 가운데가 뿌리). 겉은 붉고 속은 노랗게
    o.fl = [0, 1, 2, 3].map(k => {
      const w = 22, h = 34, [c, g] = mk(w, h, S * 1.5), lean = [-2.4, 2.2, 0.6, -0.8][k], tip = [1, 0.86, 0.96, 0.8][k];
      const tongue = (r, H, col, bl) => { g.save(); g.filter = `blur(${bl * S}px)`; g.fillStyle = col; g.beginPath(); g.moveTo(w / 2, h - 1); g.bezierCurveTo(w / 2 - r * 1.5, h - 2, w / 2 - r * 1.25, h - H * 0.46, w / 2 + lean * 0.4 - r * 0.24, h - H * 0.66); g.quadraticCurveTo(w / 2 + lean - r * 0.05, h - H * 0.82, w / 2 + lean * 1.5, h - H); g.quadraticCurveTo(w / 2 + lean + r * 0.5, h - H * 0.72, w / 2 + r * 0.95, h - H * 0.5); g.bezierCurveTo(w / 2 + r * 1.4, h - H * 0.3, w / 2 + r * 1.3, h - 2, w / 2, h - 1); g.fill(); g.restore(); };
      tongue(6.4, 32 * tip, 'rgba(255,58,8,0.62)', 1.1); tongue(4.8, 25 * tip, 'rgba(255,122,16,0.9)', 0.6); tongue(3.2, 17 * tip, 'rgba(255,206,64,0.95)', 0.5); tongue(1.8, 10 * tip, 'rgba(255,250,214,0.95)', 0.5);
      return { c, w, h };
    });
    o.ball = box(20, g => { g.fillStyle = rad(g, 0, 0, 19, [[0, 'rgba(255,170,60,0.75)'], [0.55, 'rgba(255,96,20,0.36)'], [1, 'rgba(255,60,10,0)']]); g.fillRect(-20, -20, 40, 40); g.beginPath(); g.arc(0, 0, 8.6, 0, 6.3); g.fillStyle = rad(g, -1.6, -2, 10, [[0, '#ffffff'], [0.35, '#fff1a8'], [0.7, '#ffae2e'], [1, '#ff5410']]); g.fill(); });
    // 무지개 머리의 별과 꼬리의 구름, 반짝이
    o.star = box(18, g => { g.save(); g.translate(0.5, 1.4); starPath(g, 14.6, 0.52, -1.5708); g.fillStyle = 'rgba(60,24,0,0.6)'; g.lineWidth = 4.4; g.strokeStyle = 'rgba(60,24,0,0.6)'; g.stroke(); g.fill(); g.restore(); starPath(g, 13.4, 0.52, -1.5708); g.lineWidth = 4; g.strokeStyle = '#f09a08'; g.stroke(); g.fillStyle = rad(g, -3, -4, 17, [[0, '#fffbd8'], [0.45, '#ffe04a'], [1, '#ffae12']]); g.fill(); starPath(g, 13.4, 0.52, -1.5708); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-3.4, -3.6, 2.6, 1.4, -0.8, 0, 6.3); g.fill(); });
    o.cloud = box(23, g => { const B = [[-11, 3, 7], [-4, -3.4, 8.6], [5.4, -1.6, 8], [12, 4, 6.2], [0, 5, 9.4]]; g.fillStyle = 'rgba(40,20,90,0.5)'; g.beginPath(); B.forEach(([x, y, r]) => { g.moveTo(x + r + 1.4, y + 1.6); g.arc(x, y + 1.6, r + 1.2, 0, 6.3); }); g.fill(); g.save(); g.beginPath(); B.forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); }); const q = g.createLinearGradient(0, -12, 0, 14); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, '#f2edff'); q.addColorStop(1, '#b7a8ee'); g.fillStyle = q; g.fill(); g.clip(); B.slice(0, 4).forEach(([x, y, r]) => { g.fillStyle = rad(g, x - r * 0.3, y - r * 0.4, r, [[0, 'rgba(255,255,255,0.95)'], [0.6, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(x - r, y - r, r * 2, r * 2); }); g.restore(); });
    { const [c, g] = mk(54, 14, S * 1.2), q = g.createLinearGradient(0, 0, 54, 0); [[0, 0], [0.25, 0.22], [0.5, 0.95], [0.75, 0.22], [1, 0]].forEach(([k, v]) => q.addColorStop(k, `rgba(255,255,255,${v})`)); g.fillStyle = q; g.fillRect(0, 0, 54, 14); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 14); [[0, 0], [0.12, 1], [0.88, 1], [1, 0]].forEach(([k, a]) => v.addColorStop(k, `rgba(0,0,0,${a})`)); g.fillStyle = v; g.fillRect(0, 0, 54, 14); o.shine = c; }
    o.tw = box(9, g => { g.fillStyle = rad(g, 0, 0, 8, [[0, 'rgba(255,255,255,0.75)'], [0.4, 'rgba(255,240,255,0.22)'], [1, 'rgba(255,240,255,0)']]); g.fillRect(-9, -9, 18, 18); g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 1.25 : 8.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
    return o;
  }
  function drawCandy(R, tnow, nowMs) {
    const K = SPR.rp, W0 = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ropeGlow(R, '#ff4f92', 32, 0.07);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.strokeStyle = '#7d0c39'; ctx.lineWidth = W0 + 3; ctx.stroke(); ctx.strokeStyle = '#fff5f9'; ctx.lineWidth = W0; ctx.stroke();
    // 비스듬한 줄무늬: 굵은 빨강 + 가는 분홍
    ctx.lineCap = 'butt'; const bar = (off, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); alongRope(R, 13, (x, y, dx, dy) => { x += dx * off; y += dy * off; const h = W0 / 2 - 1.2, s = 3.1; ctx.moveTo(x + dy * h - dx * s, y - dx * h - dy * s); ctx.lineTo(x - dy * h + dx * s, y + dx * h + dy * s); }); ctx.stroke(); };
    bar(0, 5, '#ff2b6d'); bar(6.6, 1.5, '#ff9dbf');
    // 둥근 막대로 보이게: 아래는 어둡게, 위는 유리 광
    ctx.lineCap = 'round'; traceRope(R, 0, 0.8, 2.5); ctx.strokeStyle = 'rgba(120,0,54,0.32)'; ctx.lineWidth = 3.6; ctx.stroke(); traceRope(R, 0, -0.7, -2.2); ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 1.7; ctx.setLineDash([15, 6, 2, 8]); ctx.stroke(); ctx.setLineDash([]);
    // 밧줄에 매달린 사탕
    alongRope(R, 62, (x, y, dx, dy, m, t) => { const z = popIn(nowMs - t - 60, 280) * 1.12; if (z <= 0.02) return; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx) + 1.5708 + 0.2 * Math.sin(tnow * 3 + m)); spr(K.wrap[m % 3], 0, 0, z); ctx.restore(); });
    const h = R[R.length - 1]; ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(-tnow * 3.2); spr(K.lolly, 0, 0, 1); ctx.restore(); spr(K.gloss, h[0], h[1], 1);
  }
  function drawFlame(R, tnow, nowMs) {
    const K = SPR.rp; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ropeGlow(R, '#ff5a14', 40, 0.065);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.85; ctx.strokeStyle = '#3d0a04'; traceRope(R, 0); ctx.lineWidth = 9; ctx.stroke(); ctx.globalAlpha = 1;
    // 타오르는 불꽃 혀: 늘 화면 위쪽으로. 갓 그은 곳은 작게 붙기 시작함
    ctx.globalCompositeOperation = 'lighter';
    alongRope(R, R[R.length - 1][4] - R[0][4] > 1700 ? 10.5 : 7.5, (x, y, dx, dy, m, t) => { const f = K.fl[m & 3], up = Math.min(1, (nowMs - t) / 170), hz = ((m * 53) % 17) / 17, z = (0.35 + 0.65 * up) * (0.72 + 0.26 * hz + 0.2 * Math.sin(tnow * 15 + m * 2.3)), sk = Math.sin(tnow * 8 + m * 0.9) * 0.24; ctx.globalAlpha = 0.82; ctx.save(); ctx.translate(x, y + 3); ctx.transform(m % 5 < 2 ? -1 : 1, 0, sk, 1, 0, 0); ctx.drawImage(f.c, -f.w * z / 2, -f.h * z, f.w * z, f.h * z); ctx.restore(); });
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; traceRope(R, 0); ctx.strokeStyle = '#ff6a14'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#ffc63c'; ctx.lineWidth = 3.8; ctx.stroke(); ctx.strokeStyle = '#fffbe2'; ctx.lineWidth = 1.7; ctx.setLineDash([11, 5]); ctx.lineDashOffset = -tnow * 80; ctx.stroke(); ctx.setLineDash([]);
    const h = R[R.length - 1]; ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const f = K.fl[k & 3], a = -1.5708 + [0.34, -0.34, 0.15, -0.15, 0][k] + Math.sin(tnow * 9 + k) * 0.1, z = [0.8, 0.8, 1.05, 1.05, 1.3][k] + 0.14 * Math.sin(tnow * 17 + k * 2); ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(a + 1.5708); ctx.drawImage(f.c, -f.w * z / 2, -f.h * z, f.w * z, f.h * z); ctx.restore(); } ctx.globalCompositeOperation = 'source-over'; spr(K.ball, h[0], h[1], 1 + 0.06 * Math.sin(tnow * 21));
  }
  function drawBow(R, tnow, nowMs) {
    const K = SPR.rp, C = ['#ff4467', '#ff9434', '#ffe14a', '#3fdc86', '#3fb4ff', '#a56bff']; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ropeGlow(R, '#8f6bff', 34, 0.06);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.7; ctx.strokeStyle = '#1b0a46'; ctx.lineWidth = 17; ctx.stroke(); ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { traceRope(R, (i - 2.5) * 2.35); ctx.strokeStyle = C[i]; ctx.lineWidth = 2.9; ctx.stroke(); }
    // 비단 같은 광: 가장자리 흰 선 + 흘러가는 빛
    traceRope(R, -5.4); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.1; ctx.stroke(); traceRope(R, 5.6); ctx.strokeStyle = 'rgba(38,8,96,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9; alongRope(R, 170, (x, y, dx, dy) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx)); ctx.drawImage(K.shine, -27, -7, 54, 14); ctx.restore(); }, (tnow * 210) % 170);
    alongRope(R, 34, (x, y, dx, dy, m) => { const a = Math.sin(tnow * 3.4 + m * 2.1); if (a < 0.1) return; const o = ((m * 37) % 5 - 2) * 4.6; ctx.globalAlpha = a; spr(K.tw, x - dy * o, y + dx * o, 0.5 + 0.6 * a); });
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; const f = R[0], h = R[R.length - 1]; spr(K.cloud, f[0], f[1] + Math.sin(tnow * 2.6) * 1.2, 1);
    ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(Math.sin(tnow * 4) * 0.35); spr(K.star, 0, 0, 1.06 + 0.06 * Math.sin(tnow * 7)); ctx.restore();
  }
  // 산 선 하나 그리기(그리는 중·닫히는 중 같이 씀). 매화 덩굴은 기본 밧줄 줄기 + 꽃
  const OWN = { fire: drawFlame, candy: drawCandy, rainbow: drawBow };
  function skinRope(pts, tnow, nowMs) {
    const Q = part('ln', lnSkin);
    if (Q) { Q.draw(ropePath(pts), tnow, nowMs); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); }
    else if (OWN[lnSkin]) { SPR.rp || (SPR.rp = bakeRopes()); OWN[lnSkin](ropePath(pts), tnow, nowMs); }
    else { drawRope(pts, PAL[lnSkin] || PAL[''], 6.2, false, 1, null, tnow); if (lnSkin === 'vine') drawVine(pts, tnow, nowMs); }
  }
  // 잡았을 때 터지는 하트·별: 한 번 구워 둔 광나는 그림
  function bakePops() {
    const box = (h, f) => { const [c, g] = mk(h * 2, h * 2, S * 1.4); g.translate(h, h); g.lineJoin = 'round'; f(g); return { c, half: h }; }, two = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    return {
      heart: [['#ff9cc8', '#ff2f7d', '#9c0c48'], ['#ff8f8f', '#f0264a', '#8a0a26'], ['#e6b8ff', '#a24df5', '#54188f']].map(([a, b, d]) => box(13, g => { g.save(); g.translate(0.4, 1); heartPath(g, 9.6); g.lineWidth = 2.6; g.strokeStyle = 'rgba(30,0,20,0.55)'; g.stroke(); g.restore(); heartPath(g, 9.6); g.lineWidth = 2; g.strokeStyle = d; g.stroke(); g.fillStyle = two(g, -9, 9, a, b); g.fill(); g.save(); heartPath(g, 9.6); g.clip(); g.fillStyle = 'rgba(70,0,40,0.22)'; g.beginPath(); g.ellipse(5, 6, 9, 6, -0.7, 0, 6.3); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-4.5, -4.4, 2.7, 1.6, -0.7, 0, 6.3); g.fill(); g.beginPath(); g.arc(-1.2, -5, 0.8, 0, 6.3); g.fill(); })),
      star: [['#fff3a0', '#ffb414', '#8f5200'], ['#bff4ff', '#2fb2ff', '#0a4a94'], ['#ffd0ec', '#ff5fb4', '#8f1560']].map(([a, b, d]) => box(13, g => { g.save(); g.translate(0.4, 1); starPath(g, 10, 0.52, -1.5708); g.lineWidth = 4; g.strokeStyle = 'rgba(20,6,30,0.5)'; g.stroke(); g.restore(); starPath(g, 10, 0.52, -1.5708); g.lineWidth = 3.2; g.strokeStyle = d; g.stroke(); g.fillStyle = two(g, -9, 9, a, b); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-2.4, -3.2, 2, 1.1, -0.9, 0, 6.3); g.fill(); }))
    };
  }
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
    ctx.globalAlpha = alpha * 0.3; ctx.lineWidth = wBase * (pal.gw || 2.7); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // 몸: 굵기(0.06 단위)·색이 같은 이웃 마디를 한 줄로 이어 한 번에 그림(마디마다 stroke 하던 것을 줄임)
    const n = pts.length, last = closed ? n : n - 1;
    let runKey = '', runW = 0;
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % n], wf = widthAt ? Math.round(widthAt(i, n) * 16) / 16 : 1, col = pal.body(i, tnow);
      if (wf !== runW || col !== runKey) {
        if (i) ctx.stroke();
        runW = wf; runKey = col;
        ctx.globalAlpha = alpha * Math.min(1, 0.25 + wf); ctx.strokeStyle = col; ctx.lineWidth = wBase * wf;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
      }
      ctx.lineTo(b.x, b.y);
    }
    if (last > 0) ctx.stroke();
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

  // 기기 픽셀 공간(변환 없음)에서 찍기: flat 일 때 한 번 setTransform(1,…) 해 두고 여러 장을 연달아 찍음(호출 수 줄이기)
  function devOn() { if (flat) ctx.setTransform(1, 0, 0, 1, 0, 0); }
  function devOff() { if (flat) ctx.setTransform(S, 0, 0, S, baseX, baseY); }
  function put(s, x, y, k) {
    if (!flat) { spr(s, x, y, k); return; }
    if (k === 1) { ctx.drawImage(s.c, Math.round(x * S + baseX - s.c.width / 2), Math.round(y * S + baseY - s.c.height / 2)); return; }
    const d = s.half * 2 * k * S; ctx.drawImage(s.c, x * S + baseX - d / 2, y * S + baseY - d / 2, d, d);
  }
  // 판 시작 쏟아짐 경로: 판 가운데를 축으로 바깥(판 밖)에서 1.25바퀴 덜 돈 자리부터 감기며 들어와 실제 자리에 앉음
  const ip2 = [0, 0];
  function introPos(o, u, n) {
    const e = 1 - Math.pow(1 - u, 3), cx = W / 2, cy = H / 2, dx = o.x - cx, dy = o.y - cy;
    const r1 = Math.hypot(dx, dy), a1 = Math.atan2(dy, dx), r0 = Math.hypot(W, H) * 0.62 + (n % 3) * 30;
    const a = a1 - (1 - e) * (1.25 + (n % 2) * 0.35), r = r0 + (r1 - r0) * e;
    ip2[0] = cx + Math.cos(a) * r; ip2[1] = cy + Math.sin(a) * r * 0.86;
    return ip2;
  }
  function drawIntro(nowMs) {
    const t = (nowMs - introT0) / 1000;
    if (t > INTRO_GAP * 12 + INTRO_FLY + 0.4) { introT0 = 0; introOrbs = []; return; }
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < introOrbs.length; i++) {
      const o = introOrbs[i]; if (orbs.indexOf(o) < 0) continue;  // 그새 잡힌 코어는 건너뜀
      const u = (t - i * INTRO_GAP) / INTRO_FLY;
      if (u > 0 && u < 1) {  // 빛 꼬리: 조금 전 자리 → 지금 자리
        // 소용돌이 길을 따라 휘는 빛 꼬리(6점), 머리 쪽이 굵고 밝음
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          for (let q = 0; q <= 6; q++) { const p = introPos(o, Math.max(0, u - 0.16 * (1 - q / 6)), i); if (q) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
          ctx.globalAlpha = (pass ? 0.75 : 0.4) * (1 - u * 0.6); ctx.strokeStyle = pass ? '#ffffff' : o.col; ctx.lineWidth = pass ? 1.8 : 8 * (1 - u * 0.5);
          ctx.stroke();
        }
      } else if (u >= 1 && u < 1.32 && !(i & 1)) {  // 앉는 순간 작은 빛 고리. 재검 6라운드: 0.8 → 0.32(0.12초)·두 코어에 하나만 → 한꺼번에 최대 9개 → 3개
        const k = (u - 1) / 0.32;
        ctx.globalAlpha = 0.7 * (1 - k); ctx.strokeStyle = o.col; ctx.lineWidth = 3 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r * VB * (1.1 + 1.4 * easeOut(k)), 0, 6.2832); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  function drawMines(frz, nowMs) {
    const blinkOn = (nowMs % 600) < 300;
    for (let i = 0; i < mines.length; i++) {
      const m = mines[i];
      let mx = m.x, my = m.y;
      if (frz && m._fx != null) { mx += (m._fx - m.x) * frz; my += (m._fy - m.y) * frz; }
      const ph = (m.rot % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4);
      blit(SPR.mineR[Math.min(5, Math.floor(ph / (Math.PI / 24)))], mx, my);
      if (blinkOn) { ctx.globalCompositeOperation = 'lighter'; blit(SPR.gRed, mx, my); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = blinkOn ? '#ff3a3a' : '#4a0d0d';
      ctx.beginPath(); ctx.arc(mx, my, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 재검 5라운드: 글씨(가운데 cx,cy · 반폭 hw · 반높이 hh)와 겹치는 기뢰 자리만 둥글게 반투명으로 찍음. draw(m) 은 불투명도 배수 m 으로 글씨를 찍음
  const MINE_HOLE = 25;
  function withMineHoles(cx, cy, hw, hh, frz, acc, draw) {
    let hit = null;
    for (let i = 0; i < mines.length; i++) {
      const m = mines[i]; let mx = m.x, my = m.y;
      if (frz && m._fx != null) { mx += (m._fx - m.x) * frz; my += (m._fy - m.y) * frz; }
      if (Math.abs(mx - cx) < hw + MINE_HOLE && Math.abs(my - cy) < hh + MINE_HOLE) { (hit || (hit = [])).push([mx, my]); if (acc.every(q => q[0] !== mx || q[1] !== my)) acc.push([mx, my]); }
    }
    if (!hit) { draw(1); return; }
    const holes = () => { for (let i = 0; i < hit.length; i++) { ctx.moveTo(hit[i][0] + MINE_HOLE, hit[i][1]); ctx.arc(hit[i][0], hit[i][1], MINE_HOLE, 0, 6.2832); } };
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, W + 80, H + 80); holes(); ctx.clip('evenodd'); draw(1); ctx.restore();
    ctx.save(); ctx.beginPath(); holes(); ctx.clip(); draw(0.68); ctx.restore();  // 기뢰 자리: 글씨 0.68(기뢰 몸이 비쳐 보이고 글자 획은 이어짐)
  }
  // 글씨 뒤 기뢰: 외곽선(주황 가시 테)과 깜박이는 빨간 불만 글씨 위에
  // 재검 7라운드: 1920@2 에서 기뢰가 글자 한가운데('슈')에 오면 가시 테가 글자를 거의 덮었음 → 글씨 상자 안 테두리(주황 테·점선)는 0.5 투명. 빨간 불은 그대로
  function drawMineRims(list, nowMs) {
    const blinkOn = (nowMs % 600) < 300;
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2.2; ctx.strokeStyle = '#ff7a3a'; ctx.beginPath();
    for (let i = 0; i < list.length; i++) { const [x, y] = list[i]; ctx.moveTo(x + 18, y); ctx.arc(x, y, 18, 0, 6.2832); }
    ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,60,40,0.55)'; ctx.setLineDash([4, 4]); ctx.beginPath();
    for (let i = 0; i < list.length; i++) { const [x, y] = list[i]; ctx.moveTo(x + 23, y); ctx.arc(x, y, 23, 0, 6.2832); }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.fillStyle = blinkOn ? '#ff3a3a' : '#4a0d0d'; ctx.beginPath();
    for (let i = 0; i < list.length; i++) { const [x, y] = list[i]; ctx.moveTo(x + 4.2, y); ctx.arc(x, y, 4.2, 0, 6.2832); }
    ctx.fill();
  }
  // 폭죽 한 발: 하얗게 번쩍 → 제 빛깔로 뻗는 가는 꼬리들(머리가 굵고 끝으로 갈수록 가늚) → 처지면서 짙어지고 끝이 반짝이며 꺼짐
  const fwkMix = {};
  function fwkCol(C, t) { const q = Math.round(Math.max(0, Math.min(2, t)) * 8), key = C[1] + q; if (fwkMix[key]) return fwkMix[key]; const i = Math.min(1, q >> 3), k = q / 8 - i, h = v => [1, 3, 5].map(j => parseInt(v.slice(j, j + 2), 16)), a = h(C[i]), b = h(C[i + 1]); return fwkMix[key] = `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join()})`; }
  function drawShell(p) {
    const t = p.maxLife - p.life, u = p.life / p.maxLife, big = p.R > 60, kd = 4.6, gl = SPR[{ '#22d3ee': 'gCyan', '#ff3d7f': 'gPink', '#ffd23f': 'gGold', '#3ddc84': 'gGreen', '#b06bff': 'gViolet' }[p.col]] || SPR.gWhite;
    const at = (q, s) => { const e = 1 - Math.exp(-kd * s), k = p.R * q[2] * e; return [p.x + q[0] * k, p.y + q[1] * k + (big ? 74 : 30) * (s - e / kd)]; };
    if (t < 0.2) { ctx.globalAlpha = (1 - t / 0.2) * 0.9; spr(gl, p.x, p.y, p.R / 26 * (0.6 + t * 4)); spr(SPR.gWhite, p.x, p.y, p.R / 84 * (1 - t * 3)); }
    const w = (big ? 2.25 : 1.7) * Math.min(1, 0.45 + u), t0 = Math.max(0, t - (big ? 0.24 : 0.14)), tips = [];
    for (let inn = 0; inn < 2; inn++) {
      ctx.beginPath();
      for (let i = 0; i < p.L.length; i++) {
        const q = p.L[i]; if (q[3] !== inn) continue;
        const P = [at(q, t0), at(q, t0 + (t - t0) * 0.34), at(q, t0 + (t - t0) * 0.68), at(q, t)], ww = w * (inn ? 0.72 : 1), N = [];
        for (let k = 1; k < 4; k++) { const dx = P[k][0] - P[k - 1][0], dy = P[k][1] - P[k - 1][1], l = Math.hypot(dx, dy) || 1, h = ww * [0, 0.3, 0.62, 1][k]; N[k] = [-dy / l * h, dx / l * h]; }
        ctx.moveTo(P[0][0], P[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(P[k][0] + N[k][0], P[k][1] + N[k][1]);
        for (let k = 3; k; k--) ctx.lineTo(P[k][0] - N[k][0], P[k][1] - N[k][1]); ctx.closePath();
        ctx.moveTo(P[3][0] + ww, P[3][1]); ctx.arc(P[3][0], P[3][1], ww, 0, -6.2832, true); tips.push(P[3], q);
      }
      ctx.globalAlpha = Math.min(1, u * 2.3) * (inn ? 0.85 : 1); ctx.fillStyle = inn ? fwkCol(['#fffdf0', '#ffe39a', '#ffb13d'], 0.4 + (1 - u) * 1.6) : fwkCol(p.C, t < 0.1 ? t * 7 : 0.7 + (1 - u) * 1.3); ctx.fill();
    }
    // 머리마다 옅은 빛무리, 끝 무렵에는 네 갈래 반짝임
    if (big && u > 0.3) { ctx.globalAlpha = Math.min(0.5, (u - 0.3) * 1.4); for (let i = 0; i < tips.length; i += 2) if (!tips[i + 1][3]) spr(gl, tips[i][0], tips[i][1], 0.42); }
    if (u < 0.62) {
      ctx.beginPath();
      for (let i = 0; i < tips.length; i += 2) { const b = Math.sin(tips[i + 1][4] * 5 + t * 34); if (b < 0.25) continue; const [X, Y] = tips[i], h = (big ? 6.4 : 4) * (b - 0.1) * Math.min(1, u * 3.2), z = h * 0.17; ctx.moveTo(X, Y - h); ctx.lineTo(X + z, Y - z); ctx.lineTo(X + h, Y); ctx.lineTo(X + z, Y + z); ctx.lineTo(X, Y + h); ctx.lineTo(X - z, Y + z); ctx.lineTo(X - h, Y); ctx.lineTo(X - z, Y - z); ctx.closePath(); }
      ctx.globalAlpha = Math.min(1, u * 3); ctx.fillStyle = '#ffffff'; ctx.fill();
    }
  }
  function drawParticles() {
    // 빛 조각(밝게 덧그리기)
    ctx.globalCompositeOperation = 'lighter';
    particles.forEach(p => {
      if (p.wait > 0) return;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.dr) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.save(); ctx.translate(p.x, p.y); p.dr(ctx, p, Math.max(0, p.life / p.maxLife)); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; return; }  // 계절 효과 조각
      ctx.fillStyle = p.col;
      ctx.beginPath();
      if (p.shape === 'star' || p.shape === 'heart') {  // 별 터짐·하트 뿅: 구워 둔 광나는 그림이 툭 커졌다가 작아지며 사라짐
        const P = SPR.pop || (SPR.pop = bakePops()), L = P[p.shape], u = Math.max(0, p.life / p.maxLife), z = p.r * 0.205 * Math.min(1, (1 - u) * 9 + 0.25) * Math.min(1, u * 2.6), im = L[((p.r * 97) | 0) % L.length];
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, u * 3);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.shape === 'star' ? p.rot : Math.sin(p.rot + p.life * 6) * 0.32); spr(im, 0, 0, z); ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      } else if (p.shape === 'sug') {  // 설탕 알갱이
        ctx.globalAlpha = Math.min(1, p.life / p.maxLife * 2); const q = p.r * 1.7, cs = Math.cos(p.rot) * q, sn = Math.sin(p.rot) * q; ctx.strokeStyle = p.col; ctx.lineWidth = p.r * 1.5; ctx.lineCap = 'round'; ctx.moveTo(p.x - cs, p.y - sn); ctx.lineTo(p.x + cs, p.y + sn); ctx.stroke();
      } else if (p.shape === 'fwk') { drawShell(p);
      } else if (p.shape === 'petal') {  // 흩날리는 꽃잎
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.life * 4); ctx.scale(1, 0.62); ctx.arc(0, 0, p.r, 0, 6.3); ctx.fill(); ctx.restore();
      } else {
        ctx.arc(p.x, p.y, p.r * Math.max(0.3, p.life / p.maxLife), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawArena(ts) {
    const tnow = (ts || performance.now()) / 1000;
    const nowMs = performance.now();
    shx = 0; shy = 0;
    if (fxShake.dur > 0) {  // 흔들림: 한 방향으로 크게 + 옆으로 작게, 빠르게 잦아듦(배경 여유 8 안에서)
      const k = fxShake.t / fxShake.dur, a = fxShake.a * (1 - k) * (1 - k), s1 = Math.sin(fxShake.t * 58), s2 = Math.sin(fxShake.t * 91 + 1.3);
      const ca = Math.cos(fxShake.ang), sa = Math.sin(fxShake.ang);
      shx = Math.max(-7.5, Math.min(7.5, ca * a * s1 - sa * a * 0.35 * s2));
      shy = Math.max(-7.5, Math.min(7.5, sa * a * s1 + ca * a * 0.35 * s2));
    }
    flat = !(zoomK > 0);
    const S0 = S;
    const layer = () => {  // 지금 ctx·S 로 변환·당김을 맞춤
      baseX = Math.round(shx * S); baseY = Math.round(shy * S);
      ctx.setTransform(S, 0, 0, S, baseX, baseY);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      if (!flat) { const z = 1 + zoomK; ctx.translate(zoomX, zoomY); ctx.scale(z, z); ctx.translate(-zoomX, -zoomY); }
    };
    if (split) { ctx = bctx; S = SB; }  // 재검 5라운드: 뒤 층은 낮은 배율 뒤 캔버스에
    layer();

    // 배경(잔결 성운·먼 별·테두리 빛을 미리 구운 한 장, 늘리지 않고 찍음) → 반짝 별 → 먼지 2겹
    devOn();
    if (flat) ctx.drawImage(bgCanvas, baseX - Math.round(8 * S), baseY - Math.round(8 * S));
    else ctx.drawImage(bgCanvas, -8, -8, W + 16, H + 16);
    ctx.globalCompositeOperation = 'lighter';
    const nst = quality === 0 ? 10 : stars.length;
    for (let i = 0; i < nst; i++) {
      const st = stars[i], tw = Math.sin(st.ph), a = tw > 0 ? tw * tw * tw : 0;
      if (a < 0.04) continue;
      let x = st.x, y = st.y; if (waves.length) { const d = waveAt(x, y); x += d[0] * 0.6; y += d[1] * 0.6; }
      ctx.globalAlpha = a * 0.9; put(qPick(SPR.twB, st.k * (0.7 + 0.3 * a)), x, y, 1);
    }
    drawSwarm(0, tnow);                       // 먼 흐린 코어 무리
    if (quality > 0) drawBand(tnow);          // 넓은 PC 판: 느리게 흐르는 빛 띠
    ctx.globalCompositeOperation = 'source-over';
    devOff();
    ctx.globalCompositeOperation = 'lighter'; drawStreams();   // 빛 먼지 줄기
    devOn(); drawSwarm(1, tnow); devOff();    // 가까운 흐린 코어 무리
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = SEA ? SEA.dc : '#dfe6ff'; ctx.globalAlpha = 0.36;  // 먼 먼지: 한 번에 채움(점마다 fillRect 하던 것을 하나로)
    ctx.beginPath();
    for (let i = 0; i < dust.length; i++) { const d = dust[i]; if (!(quality === 0 && (i & 1))) ctx.rect(d.x, d.y, d.r, d.r); }
    ctx.fill(); ctx.globalAlpha = 1;
    if (!split) drawCor(tnow);

    // 판 물결: 빛 띠가 고리 자리에서 판 끝까지 퍼짐. 원 둘레만 칠하는 선 두 겹(큰 그림을 판 전체에 겹쳐 찍으면 칠할 픽셀이 너무 많음)
    if (waves.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i], k = w.t / w.life, R = 12 + w.t * w.spd, a = w.glow * (1 - k) * (1 - k * 0.5);
        if (R > Math.hypot(Math.max(w.x, W - w.x), Math.max(w.y, H - w.y)) + 30 || a < 0.02) continue;  // 판 밖으로 다 나감
        ctx.strokeStyle = w.col;
        ctx.globalAlpha = a * 0.35; ctx.lineWidth = 16 + 10 * k; ctx.beginPath(); ctx.arc(w.x, w.y, R, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(w.x, w.y, R - 3, 0, 6.2832); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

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
      // 재검 4라운드(프레임): 판보다 큰 빛 그림을 9배까지 늘려 찍고(가장 비쌈) 그 위에 판 전체 채우기를 또 하던 것을
      //   같은 모양의 방사형 채우기 한 번으로 합침(덧그리기라 두 겹의 합 = 한 겹). 8개 이상은 판 전체, 5개는 빛 둘레 상자만.
      const bf = boardFlash, gA = a * (bf.tier === 1 ? 0.6 : 0.8) * 0.8, fA = bf.tier >= 2 ? a * (bf.tier === 3 ? 0.3 : 0.13) : 0;
      const R = 64 * (bf.tier === 1 ? 3.2 : bf.tier === 2 ? 6 : 9) * (0.5 + 0.5 * easeOut(k));
      const gr = ctx.createRadialGradient(bf.x, bf.y, 0, bf.x, bf.y, R);
      gr.addColorStop(0, `rgba(255,222,146,${Math.min(1, gA + fA).toFixed(3)})`); gr.addColorStop(0.35, `rgba(255,222,146,${(gA * 0.45 + fA).toFixed(3)})`); gr.addColorStop(1, `rgba(255,233,168,${fA.toFixed(3)})`);
      ctx.globalAlpha = 1; ctx.fillStyle = gr;
      if (fA > 0) ctx.fillRect(-8, -8, W + 16, H + 16);
      else { const x0 = Math.max(-8, bf.x - R), y0 = Math.max(-8, bf.y - R); ctx.fillRect(x0, y0, Math.min(W + 8, bf.x + R) - x0, Math.min(H + 8, bf.y + R) - y0); }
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

    // 재검 4라운드: 잡힌 코어 자리에 '빈자리 빛 고리'(판이 갑자기 비어 보이는 순간을 가림, 그림만)
    // 재검 5라운드: 6~8개가 겹치면 속 빈 방울처럼 어수선 → 0.25초, 판 전체에서 동시에 3개까지(새 고리 먼저, 한 고리 안에선 고르게 3자리)
    let ringLeft = 3;
    for (let ci = cinches.length - 1; ci >= 0 && ringLeft > 0; ci--) {
      const c = cinches[ci]; if (c.kind !== 'catch' || c.t >= 0.25 || !c.ghosts.length) continue;
      const k = c.t / 0.25, e = 1 - (1 - k) * (1 - k), n = c.ghosts.length, take = Math.min(ringLeft, n);
      ringLeft -= take;
      ctx.globalCompositeOperation = 'lighter';
      for (let q = 0; q < take; q++) {
        const g = c.ghosts[Math.floor(q * n / take)], rr = g.r * VB * (0.75 + 0.55 * e);
        ctx.strokeStyle = g.col; ctx.globalAlpha = 0.5 * (1 - k); ctx.lineWidth = 5 * (1 - k) + 1.5;
        ctx.beginPath(); ctx.arc(g.x, g.y, rr, 0, 6.2832); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.55 * (1 - k) * (1 - k); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(g.x, g.y, rr * 0.7, 0, 6.2832); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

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

    drawParticles();  // 빛 조각·잡은 효과는 늘 코어·기뢰 밑에(기뢰를 가리면 안 됨, 상점 비평 12/28). 나눌 때는 뒤 층(낮은 배율)에
    if (split) {  // 앞 층: 투명하게 비우고 코어·선·기뢰·글씨만 고해상도로
      ctx.restore(); ctx = mctx; S = S0;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      layer(); drawCor(tnow);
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
          // 산 선은 조여드는 동안에도 그 모습 그대로, 묶일수록 정보 색(금·초록·청록)이 올라옴
          if (lnSkin && k < 0.75) { const q = pts.map((p, i) => ({ x: p.x, y: p.y, t: c.poly[i].t || 0, l: c.poly[i].l || i * 8 })); q.push({ ...q[0], l: q[q.length - 1].l + 8 }); skinRope(q, tnow, nowMs); }
          drawRope(pts, { glow: c.col, body: () => c.col, core: '#ffffff', dash: [7, 4] }, 5 + 5 * k, true, lnSkin ? k : 1, null, tnow);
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

    // 코어(유리구슬). 그림은 미리 구운 것(그림자·바닥 반사 포함), 숨쉬는 빛·불씨·가장자리 반짝만 프레임마다.
    // 그림 멈춤(큰 고리 순간): 멈춘 자리에 그렸다가 0.11초 동안 진짜 자리로 따라붙음. 게임 속 위치는 그대로 움직임.
    const frz = nowMs < freezeUntil ? 1 : nowMs < freezeEnd ? (freezeEnd - nowMs) / (freezeEnd - freezeUntil) : 0;
    const rip = ripples.length ? ripples[ripples.length - 1] : null;
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      let k = 1;
      const age = (nowMs - (o.born || 0)) / 220;
      if (age < 1 && age >= 0) { const e = age - 1; k = 1 + 2.2 * e * e * e + 1.2 * e * e; }  // 나타날 때 살짝 부풀었다 자리 잡음
      let ox = o.x, oy = o.y;
      if (frz && o._fx != null) { ox += (o._fx - o.x) * frz; oy += (o._fy - o.y) * frz; }
      if (rip) {  // 큰 포획 물결: 그림만 바깥으로 살짝 밀렸다 돌아옴
        const dx = o.x - rip.x, dy = o.y - rip.y, dd = Math.hypot(dx, dy) || 1, f = dd - rip.t * 1100;
        if (f > -150 && f < 60) { const wv = Math.cos((f + 45) / 105 * Math.PI / 2) * rip.amp * Math.max(0, 1 - rip.t); ox += dx / dd * wv; oy += dy / dd * wv; }
      }
      if (waves.length) { const d = waveAt(o.x, o.y); ox += d[0]; oy += d[1]; }
      o._dx = ox; o._dy = oy; o._k = k;
    }
    if (introT0) {  // 판 시작 쏟아짐: 판 밖 소용돌이 → 제자리(그림만)
      for (let i = 0; i < introOrbs.length; i++) {
        const o = introOrbs[i], u = ((nowMs - introT0) / 1000 - i * INTRO_GAP) / INTRO_FLY;
        if (u >= 1) continue;
        if (u <= 0) { o._dx = -9999; o._dy = -9999; }
        else { introPos(o, u, i); o._dx = ip2[0]; o._dy = ip2[1]; o._k = 0.6 + 0.4 * u; }
      }
      drawIntro(nowMs);
    }
    devOn();
    for (let i = 0; i < orbs.length; i++) { const o = orbs[i]; put(SPR[o.kind] || SPR.cyan, o._dx, o._dy, o._k); }
    devOff();
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i], ox = o._dx, oy = o._dy, k = o._k;
      if (o.kind === 'clock') {  // 시곗바늘
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        const a1 = o.pulse * 0.9, a2 = o.pulse * 0.075;
        const hr = o.r * VB * k;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a1) * hr * 0.44, oy + Math.sin(a1) * hr * 0.44);
        ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a2) * hr * 0.3, oy + Math.sin(a2) * hr * 0.3); ctx.stroke();
      } else if (o.kind === 'boss') {  // 보호막 조각 = 남은 횟수(이모지·숫자 대신)
        const hitK = o.hitT ? Math.max(0, 1 - (nowMs - o.hitT) / 300) : 0;
        ctx.lineCap = 'round';
        for (let s = 0; s < o.maxHp; s++) {
          const a0 = o.pulse * 0.35 + s * (Math.PI * 2 / o.maxHp) + 0.22, a1 = a0 + Math.PI * 2 / o.maxHp - 0.44, on = s < o.hp;
          ctx.strokeStyle = on ? (hitK > 0 ? '#ffffff' : '#e9d5ff') : 'rgba(176,107,255,0.25)';
          ctx.lineWidth = on ? 4.5 : 2;
          ctx.beginPath(); ctx.arc(ox, oy, o.r * VB * k + 9 + hitK * 6, a0, a1); ctx.stroke();
        }
      }
    }
    devOn();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < orbs.length; i++) {  // 속 불씨 깜박임 + 가장자리를 도는 반짝(가끔 번쩍)
      const o = orbs[i];
      ctx.globalAlpha = 0.36 + 0.32 * Math.sin(o.pulse);  // 숨쉬기: 불씨 빛이 커졌다 작아짐
      put(qPick(SPR.glQ[GLOW[o.kind]] || SPR.glQ.gCyan, o.r * VB / 20 * (0.8 + 0.3 * Math.sin(o.pulse)) * o._k), o._dx + o.r * 0.07, o._dy + o.r * 0.18, 1);
      const sp = Math.sin(o.pulse * 0.62 + i * 1.7);
      if (sp > 0.55) {
        const a = (sp - 0.55) / 0.45, ga = -2.2 + Math.sin(o.pulse * 0.31 + i) * 0.5;
        const rv = o.r * VB * 0.82 * o._k; ctx.globalAlpha = a; put(qPick(SPR.twQ, (0.55 + 0.6 * a) * (o.r * VB / 15)), o._dx + Math.cos(ga) * rv, o._dy + Math.sin(ga) * rv, 1);
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    devOff();

    // 끌려가는 코어(잡힌 것): 고리와 함께 가운데로 모이며 작아짐
    cinches.forEach(c => {
      if (c.kind !== 'catch' || c.t >= 0.18) return;
      const k = c.t / 0.18, s = 1 - easeIn(k);
      c.ghosts.forEach(g => {
        const x = c.cx + (g.x - c.cx) * s, y = c.cy + (g.y - c.cy) * s;
        ctx.globalAlpha = 1; spr(SPR[g.kind] || SPR.cyan, x, y, 1.12 - 0.55 * k);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.5 * k;
        spr(SPR[GLOW[g.kind]] || SPR.gCyan, x, y, g.r * VB / 20 * (1 + k));
        ctx.globalCompositeOperation = 'source-over';
      });
      ctx.globalAlpha = 1;
    });

    // 기뢰: 구운 가시 몸(돌아감) + 흐린 경고 고리 + 깜박이는 빨간 불
    drawMines(frz, nowMs);

    // 앞쪽 층: 흐린 큰 빛망울이 코어 앞을 천천히 지나감(깊이)
    if (quality > 0) {
      devOn(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < bokeh.length; i++) { const b = bokeh[i]; ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(b.ph)); put(SPR.bkI[i], b.x, b.y, 1); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; devOff();
    }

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

    // 올가미 선 = 빛 밧줄 (lnSkin: '' 기본 청록 · fire 불꽃 · candy 사탕 줄무늬 · rainbow 무지개 · vine 매화 덩굴)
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
      const Q = part('ln', lnSkin), own = Q || OWN[lnSkin];
      if (own) skinRope(trail, tnow, nowMs); else drawRope(trail, pal, 6.2, false, 1, widthAt, tnow);
      // 밧줄 머리: 빛나는 끝
      const hd = trail[n - 1];
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = own ? 0.35 : 0.9;
      spr(Q ? SPR['g_' + lnSkin] || (SPR['g_' + lnSkin] = bakeGlow(20, Q.glow || '#ffffff', 0.9)) : lnSkin === 'fire' ? SPR.gOrange : lnSkin === 'candy' || lnSkin === 'vine' ? SPR.gPink : lnSkin === 'rainbow' ? SPR.gWhite : SPR.gCyan, hd.x, hd.y, 0.8 + 0.12 * Math.sin(tnow * 18));
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      if (lnSkin === 'vine') drawVine(trail, tnow, nowMs);
      if (Q && Q.over) drawMines(frz, nowMs);  // 손끝에 기뢰보다 큰 그림을 단 줄(쥐불놀이): 기뢰를 그 위에 한 번 더 찍어 가려지지 않게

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

    // 떠오르는 글: 큰 숫자 한 줄 + 작은 꼬리표. 글자는 처음 한 번만 그려 두고(구운 그림) 프레임마다 찍기만 함.
    // 재검 5라운드: 글씨와 기뢰가 겹치면 기뢰를 글씨 위에 다시 그리지 않음(글자가 '슈[기뢰]노바'로 깨졌음).
    //   글씨는 기뢰 위에 그리되 기뢰 자리(둥근 구멍)만 반투명(0.68), 그 위에 기뢰 외곽선만 → 기뢰도 보이고 글자도 읽힘.
    const holeMines = [];
    floatTexts.forEach(ft => {
      if (!ft.spr || ft.sprS !== S) bakeFloat(ft);
      const age = ft.max - ft.life, a0 = ft.fast ? ft.fast * Math.max(0, ft.life) / FLOAT_KILL : Math.min(1, ft.life * 2.2);
      const cx = Math.max(ft.spr.w / 2 + 4, Math.min(W - ft.spr.w / 2 - 4, ft.x)), cy = ft.y + ft.spr.oy;
      const pop = age < 0.14 && ft.big ? 1.45 - 0.45 * (age / 0.14) : 1;
      withMineHoles(cx, cy, ft.spr.w * pop / 2, ft.spr.h * pop / 2, frz, holeMines, m => {
        ctx.globalAlpha = a0 * m;
        if (pop !== 1) ctx.drawImage(ft.spr.c, cx - ft.spr.w * pop / 2, cy - ft.spr.h * pop / 2, ft.spr.w * pop, ft.spr.h * pop);
        else if (flat) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ft.spr.c, Math.round(cx * S + baseX - ft.spr.c.width / 2), Math.round(cy * S + baseY - ft.spr.c.height / 2)); ctx.setTransform(S, 0, 0, S, baseX, baseY); }
        else ctx.drawImage(ft.spr.c, cx - ft.spr.w / 2, cy - ft.spr.h / 2, ft.spr.w, ft.spr.h);
      });
    });
    ctx.globalAlpha = 1;

    // 5·8·12개 단계 글씨: 툭 커졌다 자리 잡고, 끝에 위로 빠지며 사라짐
    if (banner && SPR.ban) {
      const b = SPR.ban[banner.tier], k = banner.t / banner.dur;
      const sc = k < 0.12 ? 1.6 - 0.6 * easeOut(k / 0.12) : 1 + 0.04 * (k - 0.12);
      const a0 = k > 0.72 ? Math.max(0, 1 - (k - 0.72) / 0.28) : Math.min(1, k / 0.06);
      const y = banner.y - (k > 0.72 ? (k - 0.72) * 60 : 0);
      const one = flat && Math.abs(sc - 1) < 0.04;  // 재검 5라운드: 자리 잡은 뒤(1.00~1.03배)는 늘리지 않고 1:1 로(큰 그림 늘려 찍기가 비쌈)
      withMineHoles(W / 2, y, b.w * sc / 2, b.h * sc / 2, frz, holeMines, m => { ctx.globalAlpha = a0 * m;
        if (one) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b.c, Math.round(W / 2 * S + baseX - b.c.width / 2), Math.round(y * S + baseY - b.c.height / 2)); ctx.setTransform(S, 0, 0, S, baseX, baseY); }
        else ctx.drawImage(b.c, W / 2 - b.w * sc / 2, y - b.h * sc / 2, b.w * sc, b.h * sc); });
      ctx.globalAlpha = 1;
    }
    if (holeMines.length) drawMineRims(holeMines, nowMs);

    // 기뢰: 가장자리 빨간 비네트
    if (redFlash > 0) edgeGlow('255,30,30', 0.8 * redFlash / 0.35, 110);

    // 12개 이상: 판 전체가 하얗게 번쩍
    if (boardFlash && boardFlash.tier === 3 && boardFlash.t < 0.22) {
      ctx.globalAlpha = (calm() ? 0.22 : 0.6) * (1 - boardFlash.t / 0.22); ctx.fillStyle = '#fff8e0';  /* 움직임 줄이기: 번쩍임도 약하게 */
      ctx.fillRect(-8, -8, W + 16, H + 16); ctx.globalAlpha = 1;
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
    e.preventDefault();  // 글 선택·끌기·자동 스크롤 시작을 막음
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
  // 판 도중(그리고 '시간 끝!' 0.9초)에는 페이지 어디를 눌러 끌어도 글이 선택되거나 페이지가 끌려 내려가지 않게.
  // 단추·링크·입력칸은 그대로 둠. (pointerdown 은 막지 않음: 막으면 마우스 호환 이벤트 mousedown/mousemove 가 사라져 선을 못 그음)
  const live = () => running || timeUpT > 0;
  const keepTarget = t => t && t.closest && t.closest('button,a,input,select,textarea,label,[contenteditable],.gshop');
  window.addEventListener('mousedown', e => { if (live() && e.button === 0 && !keepTarget(e.target)) e.preventDefault(); }, true);
  document.addEventListener('selectstart', e => { if (live() && !keepTarget(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (live()) e.preventDefault(); });
  canvas.addEventListener('contextmenu', e => { if (live()) e.preventDefault(); });
  // 재검 3라운드: 휴대폰 판 중 판 밖(점수 칸·여백)에서 시작한 손가락 끌기가 페이지를 스크롤해 판 아래가 잘림 → 판 도중엔 페이지 어디서 끌어도 스크롤 안 함.
  // 단추·링크·입력칸은 그대로. 판이 끝나면(결과창) 원래대로. CSS 쪽은 html.nl-on .nl-wrap{touch-action:none}.
  // 재검 4라운드: 화면 맨 위 사이트 머리띠(링크)에서 시작한 끌기는 위 규칙의 '링크 제외'에 걸려 페이지가 올라감(판 아래 63px 잘림)
  //   → 판 도중엔 document 전체 끌기를 막고, 단추·링크는 '탭'(손가락이 10px 안에서 뗌)만 그대로 둠.
  // 재검 5라운드: iPhone 13 가로에서 오른쪽 끝(스크롤 막대 자리)·단추 옆에서 시작한 끌기가 페이지를 136px 밀었음.
  //   ① touchmove 는 판 도중 어디서든(단추 위에서도) 막음 ② 단추·링크 예외는 '단추 상자 안에서 10px 이하로 움직이고 뗀 탭'만:
  //   그보다 많이 움직였거나 상자 밖에서 떼면 touchend 를 막아 눌림(click)도 없앰 ③ 판 도중엔 스크롤 막대를 숨겨(휴대폰) 막대 끌기 스크롤도 없앰(CSS).
  //   판이 끝나면(nl-on 해제) 모두 풀림.
  // 감독관: 실행 중 오류·페이지 떠남 때도 잠금을 꼭 풂(휴대폰 페이지가 영영 안 움직이는 일 막기).
  const nlUnlock = () => document.documentElement.classList.remove('nl-on');
  window.addEventListener('error', nlUnlock);
  window.addEventListener('unhandledrejection', nlUnlock);
  window.addEventListener('pagehide', nlUnlock);
  let tsX = 0, tsY = 0, tsKeep = null, tsFar = false;
  document.addEventListener('touchstart', e => { const t = e.touches && e.touches[0]; if (t && e.touches.length === 1) { tsX = t.clientX; tsY = t.clientY; tsKeep = keepTarget(e.target); tsFar = false; } else tsFar = true; }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => {
    if (!live()) return;
    const t = e.touches && e.touches[0];
    if (t && Math.hypot(t.clientX - tsX, t.clientY - tsY) > 10) tsFar = true;
    if (e.cancelable) e.preventDefault();
  }, { passive: false, capture: true });
  document.addEventListener('touchend', e => {
    if (!live() || !tsKeep) return;
    const t = e.changedTouches && e.changedTouches[0], r = tsKeep.getBoundingClientRect();
    const inBox = t && t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom;
    const far = tsFar || !t || Math.hypot(t.clientX - tsX, t.clientY - tsY) > 10;  // 브라우저는 15px 안쪽 움직임을 touchmove 로 안 보낼 수 있어 뗀 자리로도 잼
    if ((far || !inBox) && e.cancelable) e.preventDefault();  // 끌기였으면 단추를 누르지 않음
    tsKeep = null;
  }, { passive: false, capture: true });

  // 그리는 손가락 하나만 따라감: 다른 손가락이 닿거나 떨어져도 선이 끊기거나 새로 시작하지 않게
  let drawTouch = null;
  const touchOf = (list, id) => { for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i]; return null; };
  canvas.addEventListener('touchstart', e => {
    if (!running) return;
    e.preventDefault();
    if (isDrawing && drawTouch !== null && touchOf(e.touches, drawTouch)) return;
    const t = e.changedTouches[0]; drawTouch = t.identifier;
    isDrawing = true;
    trail = [];
    const pt = getCanvasCoords({ clientX: t.clientX, clientY: t.clientY });
    addTrailPoint(pt.x, pt.y);
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    if (!running || !isDrawing) return;
    e.preventDefault();
    const t = drawTouch === null ? e.touches[0] : touchOf(e.touches, drawTouch); if (!t) return;
    const pt = getCanvasCoords({ clientX: t.clientX, clientY: t.clientY });
    addTrailPoint(pt.x, pt.y);
  }, { passive: false });

  const touchUp = e => { if (drawTouch !== null && e.changedTouches && !touchOf(e.changedTouches, drawTouch)) return; drawTouch = null; releaseLine(e); };
  window.addEventListener('touchend', touchUp); window.addEventListener('touchcancel', touchUp);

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
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','PageDown','PageUp'].includes(e.key) && live()) {
      const a = document.activeElement, tag = a && a.tagName;
      if (!(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable))) e.preventDefault();  // 판 중 키는 페이지를 스크롤하지 않음
    }
    keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
  });
  window.addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); // 글자는 소문자로: Shift 를 먼저 떼도 키가 남지 않게
  const relKeys = () => { for (const k in keys) keys[k] = false; }; // 창을 떠나면 keyup 이 안 오니 모두 뗌
  window.addEventListener('blur', relKeys); document.addEventListener('visibilitychange', () => { if (document.hidden) relKeys(); });

  // UI Buttons
  $('btnStartGame').onclick = startGame;
  $('btnRetry').onclick = startGame;

  // 판 도중 '오늘의 판'·'연습'·'공략'은 두 번 탭(BK 12/14 '네온올가미 고쳐야지'): 한 번 누르면 판이 바로 바뀌거나 공략으로 넘어가 진행 중인 판·기록이 날아갔음.
  //   판 시작 전·끝난 뒤('시간 끝!'·결과창)에는 지금처럼 한 번에. 소리·'⛶ 전체 화면·✕ 원래 화면'은 판을 안 망치니 그대로.
  /* 판 도중 판을 버리는 단추는 두 번 탭(BK 12/14, AGENTS 0장 21): 첫 탭은 누른 단추 글자만 2초간 '한 번 더!'로 바꾸고(판은 계속), 2초 안에 다시 누르면 true.
     안내를 단추 안에 넣어 점수·시간 칸을 가리지 않음. 단추 크기는 그대로 고정(줄 밀림 없음), 글자 12px 이상. 판이 끝나거나 새 판이 시작되면 twoTapClear() 로 원래대로. */
  const TT_ON = new Set();
  function twoTapOff(el) { if (!el._tt) return; clearTimeout(el._tt.tm); el.innerHTML = el._tt.html; el.style.cssText = el._tt.css; if (el._tt.ti == null) el.removeAttribute('title'); else el.setAttribute('title', el._tt.ti); el._tt = null; TT_ON.delete(el); }
  function twoTapClear() { TT_ON.forEach(twoTapOff); }
  function twoTap(el, msg) {
    if (el._tt) { twoTapOff(el); return true; }
    twoTapClear();
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    el._tt = { html: el.innerHTML, css: el.style.cssText, ti: el.getAttribute('title') };
    el.style.boxSizing = 'border-box'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.minWidth = el.style.maxWidth = r.width + 'px';  // flex 는 건드리지 않음(세로 줄 flex 에선 flex-basis 가 높이가 됨)
    el.style.overflow = 'hidden'; el.style.whiteSpace = 'normal'; el.style.wordBreak = 'keep-all'; el.style.color = '#ffb36b'; el.style.borderColor = '#ff4fa3';  /* 경고색(분홍 테·주황 글자): 고른 단추(on)의 노랑과 다르게 */
    el.setAttribute('title', msg);  // aria-label(예: '나가기')은 그대로 둠
    const small = r.width < 64;  // 작은 ✕ 단추: 두 줄로 '한 번 / 더!'
    el.innerHTML = small ? '한 번<br>더!' : '한 번 더!';
    el.style.fontSize = Math.max(12, Math.min(parseFloat(cs.fontSize) || 13, small ? 12 : 14)) + 'px'; el.style.lineHeight = small ? '1.05' : cs.lineHeight; if (small) el.style.padding = '0';
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) { el.style.fontSize = '12px'; el.style.paddingLeft = el.style.paddingRight = '2px'; }
    TT_ON.add(el); el._tt.tm = setTimeout(() => twoTapOff(el), 2000);
    return false;
  }
  $('btnDailySeed').onclick = function() {
    if (running && !twoTap(this, '한 번 더 누르면 새 판 (지금 판은 끝나요)')) return;
    isDaily = true;
    this.classList.add('on');
    $('btnFreeSeed').classList.remove('on');
    if (running) startGame();
  };
  $('btnFreeSeed').onclick = function() {
    if (running && !twoTap(this, '한 번 더 누르면 새 판 (지금 판은 끝나요)')) return;
    isDaily = false;
    this.classList.add('on');
    $('btnDailySeed').classList.remove('on');
    if (running) startGame();
  };
  // 공략 링크: 새 탭 대신 두 번 탭(새 탭은 휴대폰에서 판이 뒤에서 멈추거나(탭 전환) 메모리 때문에 페이지가 버려질 수 있고, 앱 안 브라우저는 새 탭을 못 열기도 함).
  //   Ctrl·⌘·Shift 누른 클릭(직접 새 탭·새 창)은 판을 안 떠나니 그대로.
  window.__pgBusy = () => running;  // 판 중 머리띠 링크도 두 번 탭(build.py, BK 12/15)
  { const gl = document.querySelector('.nl-topbtns a[href^="/guide/"]');
    if (gl) gl.addEventListener('click', e => { if (!running || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; if (!twoTap(gl, '한 번 더 누르면 공략으로 이동 (지금 판은 끝나요)')) e.preventDefault(); }); }
  $('btnMute').onclick = function() {
    muted = !muted;
    this.setAttribute('aria-pressed', muted);
    this.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  };

  $('btnShareResult').onclick = function() {
    const modeLabel = lastDaily ? `오늘의 판(${lastDay})` : '연습 판'; // 끝난 판의 모드로(결과창에서 모드 단추를 눌러도 안 바뀜)
    const url = (lastDaily && typeof window.challengeUrl === 'function') ? challengeUrl(score) : location.origin + location.pathname;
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
    window.__nl = { start: startGame, loop: pts => resolveLoop(pts), orbs: () => orbs, mines: () => mines, state: () => ({ score, timeLeft, combo, running }), end: () => { timeLeft = 0; },
      fx: () => ({ S, quality, cinches: cinches.length, W, H, waves: waves.length, shake: fxShake.dur > 0 ? +fxShake.a.toFixed(1) : 0, freeze: performance.now() < freezeUntil, banner: banner ? banner.tier : 0, bannerY: banner ? Math.round(banner.y) : null, split, SB, calm: calm(), canvas: canvas.width + 'x' + canvas.height, zoom: +zoomK.toFixed(3), intro: !!introT0, rip: ripples.length, rays: rays.length, parts: particles.length, sw: shockwaves.length, flash: boardFlash ? boardFlash.tier : 0, ft: floatTexts.map(f => [f.big, Math.round(f.x), Math.round(f.y), +f.life.toFixed(2), f.fast ? 1 : 0, Math.round(f.wEst), Math.round(f.hgt)]) }),
      // 재검 6라운드: 단계 글씨와 기뢰 겹침 확인용(디버그 판만). __nl.banner('슈퍼노바!' | 1~3, { y, k, hold }) 로 글씨를 띄워 멈춰 두고,
      //   __nl.bannerMines() 로 기뢰를 글씨 자리(글자 위 왼쪽·가운데·오른쪽)에 세움(움직이지 않게. 기존 __nl.mines() 는 기뢰 목록 그대로). __nl.banner(0) = 끔.
      banner: (t, opt) => {
        opt = opt || {};
        if (!t) { banner = null; return null; }
        const tier = typeof t === 'number' ? Math.max(1, Math.min(3, t | 0)) : (+Object.keys(BANNER_TXT).find(k => BANNER_TXT[k] === t) || (/초대형/.test(t) ? 3 : /대형/.test(t) ? 2 : 1));
        if (!running) startGame();
        if (!SPR.ban) bakeBanners();
        const dur = 0.62 + tier * 0.12;
        banner = { tier, t: dur * (opt.k != null ? opt.k : 0.4), dur, y: opt.y != null ? opt.y : Math.round(H * 0.42), hold: opt.hold !== false };
        return { tier, text: BANNER_TXT[tier], y: banner.y, w: Math.round(SPR.ban[tier].w), h: Math.round(SPR.ban[tier].h) };
      },
      float: (x, y, big, tag) => { addFloat(x, y, big, tag || '', null, 30); return floatTexts.length; },  // 점수 띄움 겹침 확인용
      bannerMines: (opt) => {
        opt = opt || {};
        if (!banner) return null;
        const b = SPR.ban[banner.tier], y = opt.y != null ? opt.y : banner.y, xs = opt.xs || [W / 2 - b.w * 0.3, W / 2, W / 2 + b.w * 0.3];
        while (mines.length < xs.length) mines.push({ x: W / 2, y, r: 16, vx: 0, vy: 0, rot: 0 });
        xs.forEach((x, i) => { const m = mines[i]; m.x = x; m.y = y + (i === 1 ? 0 : (i ? 10 : -10)); m.vx = 0; m.vy = 0; m._fx = m._fy = null; });
        return mines.slice(0, xs.length).map(m => [Math.round(m.x), Math.round(m.y)]);
      },
      // 연출 미리보기(비평·확인용, 디버그 판만): 판 가운데에 코어 n개를 모아 놓고 실제 고리로 한 번에 잡음 → 5·8·12개 단계 연출이 그대로 나옴.
      // 예: __nl.preview(8), __nl.preview(12), __nl.preview(5, { x: 200, y: 150, pure: true }). 판이 안 돌고 있으면 연습 판처럼 시작함(디버그 판은 순위에 안 올림).
      preview: (n, opt) => {
        opt = opt || {}; n = Math.max(1, Math.min(16, (n | 0) || 8));
        if (!running) startGame();
        const R = 34 + n * 7.5, cx = Math.max(R + 30, Math.min(W - R - 30, opt.x || W / 2)), cy = Math.max(R + 30, Math.min(H - R - 30, opt.y || H / 2));
        const push = (o, pad) => { const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy) || 1; if (d < R + pad) { const a = Math.atan2(dy, dx); o.x = Math.max(40, Math.min(W - 40, cx + Math.cos(a) * (R + pad + 30))); o.y = Math.max(40, Math.min(H - 40, cy + Math.sin(a) * (R + pad + 30))); } };
        orbs.forEach(o => push(o, 30)); mines.forEach(m => push(m, 60));
        const kinds = opt.pure ? ['cyan'] : ['cyan', 'pink', 'gold', 'cyan', 'pink'], born = performance.now() - 400;
        for (let i = 0; i < n; i++) {
          const ring = i < 6 ? 0 : 1, m = ring ? n - 6 : Math.min(6, n), j = ring ? i - 6 : i, rr = n === 1 ? 0 : ring ? R - 20 : (n > 6 ? (R - 20) * 0.45 : R * 0.5), a = j / m * 6.283 + ring * 0.4;
          const t = ORB_TYPES.find(q => q.id === kinds[i % kinds.length]);
          orbs.push({ kind: t.id, col: t.col, r: t.r, hp: 1, basePts: t.basePts, x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, vx: 0, vy: 0, pulse: i, born });
        }
        const poly = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; poly.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R }); }
        resolveLoop(poly);
        return { n, cx, cy, R };
      } };
  }

  // 재검 6라운드: 휴대폰 가로 꽉 채우기(html.lsm)의 '⛶ 전체 화면·✕ 원래 화면' 줄(build.py LAND_JS 가 판 아래에 붙임)이
  //   판 중 스크롤 잠금 때문에 화면 밖(844×390 에서 y=472)에 남아 손이 닿지 않았음 → 오른쪽 단추 줄(공략 아래)로 옮김. 세로·PC 에선 원래대로 숨김.
  //   '원래 화면'을 판 도중 누르면 머리띠가 다시 생기므로 판이 화면 안에 오게 스크롤(잠금은 그대로).
  function placeLandBar() {
    const bar = document.querySelector('main .lsbar'), box = document.querySelector('.nl-topbtns');
    if (!bar || !box || bar.parentNode === box) return;
    box.appendChild(bar);
    bar.addEventListener('click', e => { if (e.target.dataset && e.target.dataset.k === 'x') setTimeout(() => { if (running) playIntoView(); }, 90); });
  }
  setTimeout(placeLandBar, 0);  // LAND_JS 는 이 스크립트 뒤에 붙어 돎
  // 재검 7라운드: '✕ 원래 화면'을 누른 뒤엔 같은 판 안에서 꽉 채우기로 돌아갈 단추가 없었음(LAND_JS 는 화면을 다시 돌려야 켬).
  //   build.py 공용 코드는 그대로 두고, 터치·가로인데 꽉 채우기(html.lsm)가 꺼져 있을 때만 오른쪽 단추 줄에 '⛶ 꽉 채우기'를 보임.
  //   누르면 LAND_JS apply() 가 켤 때와 같은 일(html.lsm 붙이고 맨 위로·resize)을 함. 판을 안 망치니 한 번 탭(두 번 탭 대상 아님).
  //   다시 '원래 화면'을 누르면 LAND_JS 가 그대로 끔(off=true → lsm 떼기), 화면을 돌리면 LAND_JS 가 원래대로 정함.
  { const back = $('btnLsmBack'), HE = document.documentElement, mT = matchMedia('(pointer: coarse)'), mL = matchMedia('(orientation: landscape)');
    const sync = () => { const bar = document.querySelector('main .lsbar'); back.hidden = !(bar && mT.matches && mL.matches && !HE.classList.contains('lsm')); };
    back.onclick = () => {
      if (HE.classList.contains('lsm')) return;
      HE.classList.add('lsm'); window.scrollTo(0, 0); back.hidden = true;
      setTimeout(() => { dispatchEvent(new Event('resize')); if (running) setTimeout(playIntoView, 30); }, 60);
    };
    window.addEventListener('resize', sync);
    const onL = () => setTimeout(sync, 0); mL.addEventListener ? mL.addEventListener('change', onL) : mL.addListener(onL);
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.lsbar')) setTimeout(sync, 0); });
    setTimeout(sync, 0); }

  // Seed some background preview orbs before game starts
  season(); fitCanvas(true);
  for (let i = 0; i < 9; i++) spawnOrb();
  requestAnimationFrame(gameLoop);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (running || timeUpT > 0) { pendingFit = true; return; } fitCanvas(); if (SPR.ban) { bakeBanners(); warmUp(); } });
  placeGlow();
  if (glowEl.animate) rimP[0].animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1 });  // Web Animations 첫 사용 준비
})();

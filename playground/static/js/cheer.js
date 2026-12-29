/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 끝났을 때 축하(상점 '축하' 꾸미기): 화면 위에 3~4초 뜨는 코드 그림. Bonus.cheer(g) 가 산 사람에게만 불러온다.
// 누르기를 막지 않고(pointer-events none), 움직임 줄이기를 켠 기기에서는 나오지 않는다. 그림은 한 번 그려 두고 복사만 한다.
(function () {
  'use strict';
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const SAEK = ['#ff5a5f', '#ffd23f', '#3ddc84', '#4fb4ff', '#ffffff', '#ff8fd0'];
  let cv = null, raf = 0, off = () => {};

  /* ---------- 그림 조각(미리 그림) ---------- */
  // s = 조각 한 변(CSS px). f 는 -50~50 좌표로 그린다
  function pic(s, dpr, f, h) {
    const c = document.createElement('canvas'), k = h || 1; c.width = Math.ceil(s * dpr); c.height = Math.ceil(s * k * dpr);
    const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.scale(c.width / 100, c.width / 100); g.lineJoin = 'round'; g.lineCap = 'round'; f(g); return { c, s, h: s * k };
  }
  function grad(g, x0, y0, x1, y1, stops) { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; }
  function starPath(g, r, inner, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }

  const DRAW = {
    heart: col => g => {
      g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-62, 0, -44, -44, -20, -40); g.bezierCurveTo(-8, -38, 0, -28, 0, -20); g.bezierCurveTo(0, -28, 8, -38, 20, -40); g.bezierCurveTo(44, -44, 62, 0, 0, 40); g.closePath();
      const q = g.createRadialGradient(-14, -18, 4, 0, 0, 56); q.addColorStop(0, col[0]); q.addColorStop(.45, col[1]); q.addColorStop(1, col[2]); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(-20, -23, 9, 5.5, -.7, 0, TAU); g.fill();
    },
    star: col => g => {
      const q0 = g.createRadialGradient(0, 0, 8, 0, 0, 50); q0.addColorStop(0, col[3]); q0.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q0; g.fillRect(-50, -50, 100, 100);
      starPath(g, 34, .5, 5); g.strokeStyle = col[2]; g.lineWidth = 9; g.stroke(); g.fillStyle = grad(g, -10, -34, 12, 34, [col[0], col[1], col[2]]); g.fill(); g.strokeStyle = grad(g, 0, -34, 0, 34, [col[0], col[1]]); g.lineWidth = 5; g.stroke(); g.fillStyle = grad(g, -10, -34, 12, 34, [col[0], col[1], col[2]]); g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-9, -13, 8, 4, -.7, 0, TAU); g.fill();
    },
    snow: v => g => {
      g.strokeStyle = 'rgba(160,220,255,.5)'; const arm = w => { g.lineWidth = w; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -42); const L = v === 1 ? [[-14, 9], [-26, 13], [-36, 6]] : v === 2 ? [[-20, 15], [-33, 9]] : [[-24, 14]]; for (const [y, d] of L) { g.moveTo(-d, y - d * .8); g.lineTo(0, y); g.lineTo(d, y - d * .8); } g.stroke(); g.restore(); } };
      arm(11); g.strokeStyle = '#ffffff'; arm(5); g.fillStyle = '#e8f8ff'; starPath(g, 13, .62, 6); g.fill();
    },
    loupe: () => g => {
      g.save(); g.rotate(-.72); g.fillStyle = grad(g, -7, 0, 8, 0, ['#7a4320', '#d98a4a', '#6a3515']); g.beginPath(); g.roundRect ? g.roundRect(-6.5, 16, 13, 32, 6) : g.rect(-6.5, 16, 13, 32); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(-7, 13, 14, 6);
      const q = g.createRadialGradient(-8, -22, 3, 0, -12, 28); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.5, 'rgba(150,225,255,.6)'); q.addColorStop(1, 'rgba(60,140,240,.55)'); g.fillStyle = q; g.beginPath(); g.arc(0, -12, 25, 0, TAU); g.fill();
      g.strokeStyle = '#7a5200'; g.lineWidth = 9; g.stroke(); g.strokeStyle = grad(g, -25, -36, 25, 12, ['#fff3b0', '#ffc531', '#d18a00']); g.lineWidth = 6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -12, 17, 3.5, 4.5); g.stroke(); g.restore();
    },
    vote: o => g => {
      // O·X 손팻말: 나무 손잡이 + 둥근 판
      g.fillStyle = grad(g, -5, 0, 5, 0, ['#9a5a2a', '#f0b878', '#8a4a1c']); g.fillRect(-5, 14, 10, 34); const q = g.createRadialGradient(-12, -26, 4, 0, -12, 40), C = o ? ['#c9ffe0', '#2fd67c', '#0c8a47'] : ['#ffc9cf', '#ff4b5f', '#b0122c'];
      q.addColorStop(0, C[0]); q.addColorStop(.4, C[1]); q.addColorStop(1, C[2]); g.fillStyle = q; g.beginPath(); g.arc(0, -12, 33, 0, TAU); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.stroke(); g.lineWidth = 8.5; g.beginPath(); if (o) g.arc(0, -12, 15, 0, TAU); else { g.moveTo(-13, -25); g.lineTo(13, 1); g.moveTo(13, -25); g.lineTo(-13, 1); } g.stroke();
    },
    letter: (ch, col) => g => {
      // 자음 타일: 도톰한 칩 위에 글자
      const box = (y, h) => { g.beginPath(); g.roundRect ? g.roundRect(-33, y, 66, h, 15) : g.rect(-33, y, 66, h); g.closePath(); };
      g.fillStyle = 'rgba(0,0,0,.28)'; box(-27, 68); g.fill(); g.fillStyle = col[2]; box(-32, 68); g.fill(); g.fillStyle = grad(g, 0, -36, 0, 26, [col[0], col[1]]); box(-36, 62); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; box(-34, 58); g.stroke(); g.font = '50px "Black Han Sans",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col[2]; g.fillText(ch, 0, -1.5); g.fillStyle = '#ffffff'; g.fillText(ch, 0, -4.5);
    },
    // 방패연 4가지(높이 = 폭 × 1.3): 한지 바탕, 가운데 방구멍, 비치는 대나무 살
    shield: v => g => {
      const W = 36, H = 47, P = () => { g.beginPath(); g.moveTo(-W, -H); g.quadraticCurveTo(0, -H - 6, W, -H); g.lineTo(W - 1, H); g.lineTo(-W + 1, H); g.closePath(); };
      g.save(); P(); g.fillStyle = grad(g, -W, -H, W, H, ['#fffdf5', '#fbeecb', '#ead3a0']); g.fill(); g.clip();
      if (v === 0) { g.fillStyle = grad(g, 0, -H - 6, 0, -8, ['#ff6a5c', '#d81f35']); g.beginPath(); g.arc(0, -H - 4, 37, 0, TAU); g.fill(); g.fillStyle = '#1f49b8'; g.fillRect(-W, H - 18, W * 2, 9); g.fillStyle = '#ffd23f'; g.fillRect(-W, H - 9, W * 2, 10); } // 꼭지연
      else if (v === 1) { g.fillStyle = grad(g, 0, 0, 0, H, ['#2f74e8', '#163c9a']); g.fillRect(-W, 6, W * 2, H); g.fillStyle = '#d81f35'; g.fillRect(-W, -H - 8, W * 2, 20); } // 치마연
      else if (v === 2) { const cs = ['#d81f35', '#ffb81c', '#1f9d57', '#1f49b8', '#d81f35']; for (let i = 0; i < 5; i++) { g.fillStyle = cs[i]; g.fillRect(-W + i * W * .4, H * .42, W * .4 + 1, H); g.fillRect(-W + i * W * .4, -H - 8, W * .4 + 1, 22); } } // 색동연
      else { g.fillStyle = '#161a3a'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 8, -H + 9); g.quadraticCurveTo(q * 32, -H + 2, q * 31, -H + 22); g.quadraticCurveTo(q * 20, -H + 15, q * 8, -H + 9); g.fill(); g.beginPath(); g.ellipse(q * 18, H * .52, 9.5, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(q * 18, H * .52, 5, 0, TAU); g.fill(); g.fillStyle = '#161a3a'; } g.fillStyle = '#d81f35'; g.fillRect(-W, H - 11, W * 2, 12); } // 귀머리·눈 무늬
      g.strokeStyle = 'rgba(120,80,30,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, -H); g.lineTo(W, H); g.moveTo(W, -H); g.lineTo(-W, H); g.moveTo(0, -H - 6); g.lineTo(0, H); g.moveTo(-W, 0); g.lineTo(W, 0); g.stroke(); g.restore();
      g.fillStyle = 'rgba(14,20,48,.92)'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.strokeStyle = '#c99a55'; g.lineWidth = 2.4; g.stroke(); P(); g.strokeStyle = '#8a5a22'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-W + 4, -H + 3); g.lineTo(-W + 5, H - 5); g.stroke();
    },
    // 가오리연(마름모). 꼬리는 움직일 때 따로 그림
    ray: col => g => {
      const P = () => { g.beginPath(); g.moveTo(0, -46); g.lineTo(42, -2); g.lineTo(0, 44); g.lineTo(-42, -2); g.closePath(); };
      g.save(); P(); g.clip(); g.fillStyle = col[0]; g.fillRect(-50, -50, 50, 48); g.fillStyle = col[1]; g.fillRect(0, -50, 50, 48); g.fillStyle = col[2]; g.fillRect(-50, -2, 50, 50); g.fillStyle = col[3]; g.fillRect(0, -2, 50, 50); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-50, -50, 50, 100);
      g.strokeStyle = 'rgba(90,50,10,.45)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 44); g.moveTo(-42, -2); g.quadraticCurveTo(0, -16, 42, -2); g.stroke(); g.restore();
      for (const q of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(q * 13, -13, 7.5, 0, TAU); g.fill(); g.fillStyle = '#161a3a'; g.beginPath(); g.arc(q * 12, -12, 4, 0, TAU); g.fill(); } g.strokeStyle = '#161a3a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 8, .3, 2.84); g.stroke();
      P(); g.strokeStyle = '#7a4a14'; g.lineWidth = 3; g.stroke();
    },
    petal: () => g => { g.fillStyle = grad(g, 0, -40, 0, 40, ['#fff3f8', '#ffb3cf', '#ff7fae']); g.beginPath(); g.moveTo(0, 42); g.bezierCurveTo(-46, 10, -34, -38, -8, -42); g.quadraticCurveTo(0, -30, 8, -42); g.bezierCurveTo(34, -38, 46, 10, 0, 42); g.fill(); },
  };

  /* ---------- 종류별 장면: {p: 조각들, life: 초} ---------- */
  // 조각: {q 그림, x, y, vx, vy, a 기울기, w 도는 속도, sw 좌우 흔들림, t0 늦게 나옴, s 배율}
  // 끝 화면의 점수·단추 자리: 조각이 되도록 비켜 내려오고 연은 겹치지 않는 곳에 뜬다(게임마다 자리가 달라 지금 화면에서 읽음)
  let KEEP = []; // [왼쪽, 오른쪽, 위, 아래, 그 줄에 내려올 비율]
  function keepBoxes(W, H) {
    const L = [], add = (l, r, t, b, k) => { if (r - l > 12 && b > 0 && t < H && r > 0 && l < W) L.push([l - 8, r + 8, t - 6, b + 6, k]); }, q = (s, f) => document.querySelectorAll(s).forEach(e => f(e.getBoundingClientRect(), e));
    try {
      q('#sc,#big,#sp-rscore', (r, e) => { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); add(r.left, r.right, r.top, r.bottom, .04); }); // 점수는 글자 폭만큼
      q('#rx-cab', r => { const x = r.left + r.width / 2, w = Math.max(56, r.width * .1); if (r.width) add(x - w, x + w, r.top + r.height * .16, r.top + r.height * .66, .04); }); // 반응속도는 점수를 캔버스 가운데에 그림
      if (H < 500) q('#wl .w', r => add(r.left, r.right, r.top, r.bottom, .12)); // 가로 휴대폰 초성: 답 칸
      q('#end button,#end a[href],#rx-again,#sh,#sp-rbtn button', r => add(r.left, r.right, r.top, r.bottom, .35));
    } catch (e) {} return L;
  }
  function rain(W, H, pics, n, o) {
    const L = [], TS = [.7, 1.2, 1.8, 2.4], lo = H < 500, col = f => (lo && !KEEP.length ? (f < .5 ? f * .44 : .78 + (f - .5) * .44) : W < 600 ? (o.nl ? (f < .34 ? f * .5 : .7 + (f - .34) * .46) : f < .5 ? f * .62 : .69 + (f - .5) * .62) : f) * W; // 휴대폰은 가운데(점수·버튼 자리)를 비우고 양옆으로만. 가로(낮은 화면)는 더 바깥으로, 글자 비는 답 첫 글자를 안 가리게 왼쪽을 더 좁게
    if (lo) n = Math.round(n * .4);
    const at = (p, t) => [p.x + Math.sin((t - p.t0) * 2 + p.ph) * p.sw, p.y + p.vy * (t - p.t0)];
    for (let i = 0; i < n; i++) {
      // 후보 자리(가로는 자리가 좁아 더 많이) 가운데 내려오는 동안 다른 조각과 가장 멀리 떨어지는 자리(뭉쳐 보이지 않게)
      const q = pics[i % pics.length]; let best = null, far = -1;
      for (let k = 0; k < (lo ? 28 : 10); k++) {
        const c = { x: col(rnd(.01, .99)), y: -rnd(40, 90), vy: H * rnd(o.v[0], o.v[1]), sw: rnd(.6, 1.4) * o.sway, ph: rnd(0, TAU), t0: rnd(0, o.late) }, C = TS.map(t => at(c, t)); let d = 1e9;
        for (const p of L) { const r = (q.s + p.q.s) / 2; for (let v = 0; v < 4; v++) d = Math.min(d, Math.hypot(C[v][0] - p.P[v][0], C[v][1] - p.P[v][1]) / r); }
        for (const r of KEEP) if (c.x > r[0] - q.s * .5 && c.x < r[1] + q.s * .5) d *= r[4];
        if (d > far) { far = d; best = c; best.P = C; }
      }
      if (lo && far < .62) continue; // 겹칠 자리밖에 없으면 하나 덜 내린다
      L.push(Object.assign(best, { q, vx: 0, a: rnd(-o.tilt, o.tilt), w: rnd(-o.spin, o.spin), s: rnd(o.s[0], o.s[1]), pop: 1 }));
    }
    return L;
  }
  function scene(id, W, H, dpr) {
    const lo = H < 500, u = lo ? .72 : Math.max(.82, Math.min(1.25, W / 900)), P = (s, f, h) => pic(s * u, dpr, f, h), m = W < 600;
    if (id === 'hearts') return { life: 3.4, p: rain(W, H, [P(54, DRAW.heart(['#ffe0ea', '#ff5f8f', '#c2185b'])), P(42, DRAW.heart(['#fff0f6', '#ff9ec4', '#e0528a'])), P(34, DRAW.heart(['#ffe3d6', '#ff7a5c', '#c7361f']))], m ? 34 : 56, { v: [.36, .56], tilt: .35, spin: .5, sway: 26, late: 1.5, s: [.75, 1.15] }) };
    if (id === 'stars') { const a = ['#fffbe0', '#ffd23f', '#f59a12', 'rgba(255,200,60,.55)'], b = ['#f4ffff', '#8fe9ff', '#2f9dff', 'rgba(80,190,255,.5)']; return { life: 3.3, tw: 1, p: rain(W, H, [P(62, DRAW.star(a)), P(46, DRAW.star(a)), P(40, DRAW.star(b))], m ? 34 : 56, { v: [.4, .66], tilt: 3, spin: 2.4, sway: 10, late: 1.5, s: [.7, 1.1] }) }; }
    if (id === 'snow') return { life: 3.8, p: rain(W, H, [P(52, DRAW.snow(1)), P(40, DRAW.snow(2)), P(26, DRAW.snow(3)), P(20, DRAW.snow(3))], m ? 54 : 96, { v: [.27, .5], tilt: 3, spin: 1.2, sway: 30, late: 1.6, s: [.7, 1.1] }) };
    if (id === 'loupe') return { life: 3.3, tw: 1, p: rain(W, H, [P(66, DRAW.loupe()), P(52, DRAW.loupe()), P(24, DRAW.star(['#fffbe0', '#ffd23f', '#f59a12', 'rgba(255,200,60,.5)']))], m ? 30 : 48, { v: [.38, .6], tilt: .5, spin: 1.5, sway: 16, late: 1.5, s: [.8, 1.1] }) };
    if (id === 'votes') return { life: 3.3, p: rain(W, H, [P(62, DRAW.vote(1)), P(62, DRAW.vote(0)), P(46, DRAW.vote(1)), P(46, DRAW.vote(0))], m ? 28 : 44, { v: [.38, .6], tilt: .5, spin: 1.3, sway: 16, late: 1.5, s: [.8, 1.1] }) };
    if (id === 'letters') { const cs = [['#ffc9ae', '#ff7a48', '#a5330f'], ['#8ff4ff', '#1fb6e8', '#0b5f8f'], ['#ffb3e2', '#ff5fb8', '#a01c6e'], ['#b8ffb0', '#3dcf5c', '#13752e'], ['#cdbcff', '#8a6bff', '#4326a8']]; return { life: 3.4, p: rain(W, H, [...'ㄱㄴㄷㅁㅅㅇㅎㅊㅋㅍ'].map((c, i) => P(i % 2 ? 58 : 48, DRAW.letter(c, cs[i % 5]))), m ? 24 : 46, { nl: 1, v: [.36, .58], tilt: .45, spin: 1.1, sway: 14, late: 1.5, s: [.85, 1.1] }) }; }
    if (id === 'kite') return kites(W, H, P, m, lo);
    // 꽃가루: 양쪽 아래에서 쏘아 올려 팔랑이며 내려옴 + 꼬불꼬불 종이 띠
    const L = [], n = m || lo ? 56 : 96; for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, a = -Math.PI / 2 - sd * rnd(.12, .78), v = m ? Math.min(1500, H * rnd(1.25, 2.35)) : H * rnd(1.9, 3.1); /* PC 는 높이 솟아야 양쪽 구석에만 머물지 않음 */ L.push({ pp: SAEK[(i >> 1) % 6], bk: ['#c23a44', '#c79a16', '#1f9b57', '#2b78c4', '#c9cfe0', '#c85f9c'][(i >> 1) % 6], x: sd < 0 ? -8 : W + 8, y: H * .86, vx: Math.cos(a) * v * (m ? .55 : 1.75), vy: Math.sin(a) * v, a: rnd(0, TAU), w: rnd(-5, 5), fw: rnd(7, 15), ph: rnd(0, TAU), t0: rnd(0, .28), s: rnd(4.5, 8.5) * u, str: i % 9 === 0, drag: rnd(2.1, 3), sw: 0 }); }
    return { life: 3.6, p: L };
  }
  // 연날리기: 방패연·가오리연이 아래에서 줄을 달고 떠올라 바람을 탄다 + 매화 꽃잎
  function kites(W, H, P, m, lo) {
    const S = m || lo ? 1 : 1.3, K = [], sh = [0, 1, 2, 3].map(v => P(74 * S, DRAW.shield(v), 1.36)), ry = [P(66 * S, DRAW.ray(['#ff5a5f', '#ffd23f', '#4fb4ff', '#3ddc84'])), P(66 * S, DRAW.ray(['#ff8fd0', '#ffffff', '#ffd23f', '#ff5a5f']))];
    const at = lo ? [[.09, .3], [.66, .16], [.92, .24], [.05, .66], [.95, .62]] : m ? [[.2, .24], [.78, .17], [.5, .1], [.16, .55], [.84, .5]] : [[.12, .3], [.3, .16], [.5, .1], [.7, .15], [.88, .33], [.22, .56], [.8, .58]];
    const free = (x, y, ray) => { const w = 34 * S, h = 44 * S, b = y + h + (ray ? 104 : 0); return !KEEP.some(r => x + w > r[0] && x - w < r[1] && b > r[2] && y - h < r[3]) && !K.some(k => Math.hypot(k.x - x, (k.ty - y) * .8) < 96 * S); }, spots = [];
    for (let x = .06; x < .97; x += .08) for (let y = .14; y < .8; y += .11) spots.push([x, y]);
    at.forEach(([x, y], i) => { const ray = i % 3 === 1; if (!free(x * W, y * H, ray)) { const far = p => Math.hypot((p[0] - x) * W, (p[1] - y) * H), o = spots.filter(p => free(p[0] * W, p[1] * H, ray)).sort((a, b) => far(a) - far(b))[0]; if (o) [x, y] = o; else if (K.length > 1) return; } K.push({ k: 1, ray, q: ray ? ry[(i / 3 | 0) % 2] : sh[i % 4], x: x * W, ty: y * H, x0: x * W + (x < .5 ? -1 : 1) * W * .06, hx: W * (.32 + .36 * x), ph: i * 1.7, t0: i * .11, s: rnd(.9, 1.08) }); });
    const pt = [P(18, DRAW.petal()), P(13, DRAW.petal())], L = []; for (let i = 0; i < (lo ? 12 : m ? 18 : 30); i++) L.push({ q: pt[i % 2], x: rnd(-W * .35, W * .8), y: rnd(-H * .1, H * .8), vx: W * rnd(.12, .24), vy: H * rnd(.05, .13), a: rnd(0, TAU), w: rnd(-2.4, 2.4), sw: 14, ph: rnd(0, TAU), t0: rnd(0, .8), s: rnd(.8, 1.3), fl: 1 });
    return { life: 4.4, p: L.concat(K) };
  }

  /* ---------- 움직이기·그리기 ---------- */
  function drawKite(c, p, t, W, H, fade) {
    const e = Math.min(1, t / 1.25), k = 1 - Math.pow(1 - e, 3), out = Math.max(0, (t - 3.1) / 1.1), sy = Math.sin(t * 1.9 + p.ph), sx = Math.sin(t * 1.25 + p.ph * 1.7);
    const X = p.x0 + (p.x - p.x0) * k + sx * 16, Y = H + p.q.h + (p.ty - H - p.q.h) * k + sy * 11 - out * out * H * .9, a = sx * .13 + (p.hx < p.x ? .1 : -.1), h = p.q.h / 2 * p.s;
    // 연줄: 화면 아래 손 자리까지 늘어진 곡선
    c.globalAlpha = .55 * fade; c.strokeStyle = '#ffffff'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo((X + p.hx) / 2 + 26 * Math.sin(p.ph + t), (Y + H) / 2 + H * .09, p.hx, H + 30); c.stroke(); c.globalAlpha = fade;
    if (p.ray) { // 긴 꼬리 셋: 색동 마디가 물결친다
      for (const d of [0, -1, 1]) { const bx = X + d * h * .84, by = Y + (d ? 0 : h * .9), n = d ? 5 : 11, st = d ? 8 : 11; for (let i = 0; i < n; i++) { const w = q => Math.sin(t * 5.2 - q * .62 + p.ph + d) * (2.4 + q * 1.25) * (d ? .6 : 1) - q * 1.7 * Math.sign(p.x - p.hx || 1), x0 = bx + w(i), x1 = bx + w(i + 1.06); c.strokeStyle = SAEK[(i + (d ? 2 : 0)) % 6]; c.lineWidth = (d ? 3.4 : 5.6) * (1 - i / n * .45); c.beginPath(); c.moveTo(x0, by + i * st); c.lineTo(x1, by + (i + 1.06) * st); c.stroke(); } }
    }
    c.save(); c.translate(X, Y); c.rotate(a); c.scale(p.s, p.s); c.drawImage(p.q.c, -p.q.s / 2, -p.q.h / 2, p.q.s, p.q.h); c.restore();
  }
  function run(id, hold) {
    stop(); const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv = document.createElement('canvas'); cv.className = 'cheer'; cv.setAttribute('aria-hidden', 'true'); cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:2147483646`; // 크기를 px 로 못박음: 도중에 화면을 돌려도 조각이 늘어나지 않게
    (document.fullscreenElement || document.body).appendChild(cv); const c = cv.getContext('2d'); let S = null, last = performance.now(), T = 0, out = .5;
    // 아무 데나 누르면(다시 도전 등) 0.25초 만에 비켜 줌. 화면을 돌리면 자리가 안 맞으므로 남은 조각을 바로 걷음(주소줄이 접히는 높이 변화는 그대로 둠)
    if (!hold) {
      const end = () => { off(); if (S && S.life - T > .25) { S.life = T + .25; out = .25; } }, bye = () => { if (T >= .3) end(); }, turn = () => { if (Math.abs(innerWidth - W) > 2) S ? end() : stop(); };
      off = () => { removeEventListener('pointerdown', bye, true); removeEventListener('keydown', bye, true); removeEventListener('resize', turn); }; addEventListener('pointerdown', bye, true); addEventListener('keydown', bye, true); addEventListener('resize', turn);
    }
    const me = cv, frame = now => {
      if (cv !== me) return;
      if (!S) { KEEP = hold ? [] : keepBoxes(W, H); S = scene(id, W, H, dpr); last = now; } // 점수·단추 자리는 다음 프레임에 읽음: 게임이 축하를 부른 다음 줄에서 결과 단추를 보이기도 한다
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; T += dt; const fade = Math.max(0, Math.min(1, (S.life - T) / out));
      if (T >= S.life) return stop(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round';
      for (const p of S.p) {
        const t = T - p.t0; if (t <= 0) continue; if (p.k) { drawKite(c, p, t, W, H, fade); continue; }
        if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * .8 * dt) + H * 1.05 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
        if (p.y > H + 70 || p.x > W + 90) continue; const X = p.x + (p.sw ? Math.sin(t * 2 + p.ph) * p.sw : 0); c.save(); c.translate(X, p.y); c.globalAlpha = fade;
        if (p.pp) { const f = Math.cos(t * p.fw + p.ph); if (p.str) { c.rotate(p.a); c.strokeStyle = p.pp; c.lineWidth = p.s * .42; c.beginPath(); for (let q = 0; q <= 16; q++) c.lineTo((q - 8) * p.s * .42, Math.sin(q * .95 + t * 7) * p.s * .72); c.stroke(); } else { c.rotate(p.a); c.scale(1, f); c.fillStyle = f > 0 ? p.pp : p.bk; c.fillRect(-p.s, -p.s * .56, p.s * 2, p.s * 1.12); } }
        else { c.rotate(p.a); let k = p.s; if (p.pop) k *= Math.min(1, t / .18); if (S.tw) k *= 1 + .08 * Math.sin(t * 7 + p.ph); c.scale(p.fl ? k * (.35 + .65 * Math.abs(Math.cos(t * 2.6 + p.ph))) : k, k); c.drawImage(p.q.c, -p.q.s / 2, -p.q.h / 2, p.q.s, p.q.h); }
        c.restore();
      }
      if (hold && T >= hold) return; raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function stop() { off(); off = () => {}; cancelAnimationFrame(raf); if (cv) cv.remove(); cv = null; }
  // hold = 그 초에서 멈춰 둠(상점 그림 찍기용)
  window.NRCheer = (id, hold) => { try { if (!hold && matchMedia('(prefers-reduced-motion:reduce)').matches) return; run(id, hold); } catch (e) { stop(); } };
})();

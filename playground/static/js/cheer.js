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
    // ── 2027 계절 축하 ──
    // 벚꽃잎: 끝이 갈라지고, 살짝 말린 가장자리와 잎맥
    cherryPetal: v => g => {
      const P = () => { g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-30, 26, -40, -14, -22, -36); g.quadraticCurveTo(-12, -45, -3, -31); g.quadraticCurveTo(6, -47, 17, -39); g.bezierCurveTo(40, -18, 31, 24, 0, 44); g.closePath(); };
      P(); g.fillStyle = grad(g, -8, -44, 8, 44, v ? ['#ffffff', '#ffe3ee', '#ffb5d0'] : ['#ffeaf2', '#ffc4da', '#f98db4']); g.fill(); g.save(); P(); g.clip(); g.strokeStyle = 'rgba(236,104,152,.34)'; g.lineWidth = 1.6; g.beginPath(); for (const x of [-20, -8, 6, 19]) { g.moveTo(0, 42); g.quadraticCurveTo(x * .7, 6, x, -26); } g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-14, -8, 7, 22, .32, 0, TAU); g.fill(); g.restore(); P(); g.strokeStyle = 'rgba(214,82,130,.5)'; g.lineWidth = 1.8; g.stroke();
    },
    // 벚꽃 한 송이: 갈라진 꽃잎 다섯, 수술
    cherry: v => g => {
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5 + (i % 2 ? .05 : -.04)); g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(-24, -14, -23, -39, -8, -46); g.quadraticCurveTo(-2, -47, 0, -38); g.quadraticCurveTo(3, -48, 9, -45); g.bezierCurveTo(24, -37, 23, -14, 0, -4); g.closePath(); g.fillStyle = grad(g, 0, -2, 0, -46, v ? ['#f77fae', '#ffd3e3', '#ffffff'] : ['#ee5f98', '#ffb7d1', '#ffe9f1']); g.fill(); g.strokeStyle = 'rgba(206,74,122,.55)'; g.lineWidth = 1.7; g.stroke(); g.strokeStyle = 'rgba(232,96,146,.35)'; g.lineWidth = 1.2; g.beginPath(); for (const x of [-9, 0, 9]) { g.moveTo(0, -8); g.quadraticCurveTo(x * .6, -22, x, -35); } g.stroke(); g.restore(); }
      for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + .2, r = 13 + (i * 7 % 5) * 1.5; g.strokeStyle = '#d23f79'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); g.fillStyle = i % 3 ? '#ffd45a' : '#fff0a8'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 2.2, 0, TAU); g.fill(); } g.fillStyle = '#c93a72'; g.beginPath(); g.arc(0, 0, 4.4, 0, TAU); g.fill();
    },
    // 비눗방울: 얇은 막에 도는 무지개(film) + 도는 동안에도 제자리인 창문 비침(shine)
    film: v => g => {
      // 색은 각도로 돌고(conic), 가운데로 갈수록 옅어진다
      const cone = (o, n, al, l) => { const q = g.createConicGradient ? g.createConicGradient(o, 0, 0) : g.createLinearGradient(-46, -46, 46, 46); for (let i = 0; i <= 36; i++) { const u = i / 36, a = u * TAU, h = (190 + v * 70 + 110 * Math.sin(a * n + v) + 70 * Math.sin(a * (n + 1) + 1.3 + v * 2)) % 360; q.addColorStop(u, `hsla(${(h + 360) % 360},100%,${l}%,${al * (.6 + .4 * Math.sin(a * 2 + .7 + v))})`); } return q; }, ring = (r0, r1, f) => { g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0, 0, TAU, true); g.fillStyle = f; g.fill(); };
      ring(0, 46, cone(.4, 1, 1, 74)); const m = g.createRadialGradient(-5, -6, 10, 0, 0, 46); for (const [u, a] of [[0, 0], [.35, .035], [.62, .13], [.82, .34], [.93, .62], [1, .92]]) m.addColorStop(u, `rgba(0,0,0,${a})`); g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
      ring(38.5, 42.4, cone(2.1, 2, .34, 82)); ring(43.2, 46, cone(3.6, 1, .8, 86));
      // 막 위로 흐르는 무지개 물결 두 줄
      g.save(); g.beginPath(); g.arc(0, 0, 43, 0, TAU); g.clip(); g.lineCap = 'round'; if ('filter' in g) g.filter = 'blur(3px)'; for (const [r, a0, a1, w, h, al] of [[34, 2.5, 4.5, 9, 305, .34], [30, 2.8, 4.1, 5, 48, .3], [35, -.35, 1.3, 8, 175, .32], [29, 0, .95, 5, 265, .26]]) { g.strokeStyle = `hsla(${(h + v * 50) % 360},100%,78%,${al})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a0, a1); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.stroke();
    },
    shine: () => g => {
      // 왼쪽 위 창문 네 칸(방울을 따라 휜다), 오른쪽 아래 되비침
      const pane = (r0, r1, a0, a1, al) => { g.fillStyle = g.strokeStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fill(); }, A = -2.4;
      pane(31.6, 38.4, A - .24, A - .022, .92); pane(31.6, 38.4, A + .022, A + .2, .84); pane(23.4, 30, A - .245, A - .028, .72); pane(23.4, 30, A + .028, A + .205, .62);
      g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 4.2; g.beginPath(); g.arc(0, 0, 35, .42, 1.12); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(0, 0, 29.5, .55, .96); g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(-31, 4, 2.4, 0, TAU); g.fill();
    },
    // 단풍잎: 손바닥처럼 일곱 갈래, 톱니와 잎맥
    maple: col => g => {
      const LB = [[-118, 21], [-78, 34], [-38, 42], [0, 47], [38, 42], [78, 34], [118, 21]], at = (d, r) => { const a = (d - 90) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r + 6]; }, P = () => { g.beginPath(); g.moveTo(...at(168, 9)); LB.forEach(([d, r], i) => { g.lineTo(...at(d - 17, r * .56)); g.lineTo(...at(d - 11, r * .6)); g.lineTo(...at(d - 7, r * .8)); g.lineTo(...at(d - 3.4, r * .8)); g.lineTo(...at(d, r)); g.lineTo(...at(d + 3.4, r * .8)); g.lineTo(...at(d + 7, r * .8)); g.lineTo(...at(d + 11, r * .6)); g.lineTo(...at(d + 17, r * .56)); if (i < 6) g.lineTo(...at((d + LB[i + 1][0]) / 2, Math.min(r, LB[i + 1][1]) * .4)); }); g.lineTo(...at(192, 9)); g.closePath(); };
      g.strokeStyle = col[2]; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(3, 28, -4, 47); g.stroke(); P(); g.lineJoin = 'round'; g.strokeStyle = col[2]; g.lineWidth = 3.4; g.stroke(); g.fillStyle = grad(g, -26, -34, 22, 34, [col[0], col[1], col[1], col[2]]); g.fill();
      g.save(); P(); g.clip(); g.fillStyle = 'rgba(255,240,190,.26)'; g.beginPath(); g.ellipse(-17, -10, 17, 32, .3, 0, TAU); g.fill(); g.restore(); g.strokeStyle = 'rgba(255,236,190,.72)'; g.lineWidth = 1.5; g.beginPath(); for (const [d, r] of LB) { g.moveTo(0, 6); g.lineTo(...at(d, r * .84)); g.moveTo(...at(d, r * .42)); g.lineTo(...at(d - 9, r * .62)); g.moveTo(...at(d, r * .42)); g.lineTo(...at(d + 9, r * .62)); } g.stroke();
    },
    // 은행잎: 가운데가 갈라진 부채
    ginkgo: () => g => {
      g.strokeStyle = '#b87708'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(-2, 32, 6, 47); g.stroke(); const P = () => { g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(-24, 12, -44, -8); g.quadraticCurveTo(-38, -20, -29, -23); g.quadraticCurveTo(-24, -33, -12, -33); g.quadraticCurveTo(-5, -34, -3, -8); g.quadraticCurveTo(0, -35, 10, -34); g.quadraticCurveTo(23, -34, 29, -24); g.quadraticCurveTo(40, -20, 44, -7); g.quadraticCurveTo(24, 12, 0, 18); g.closePath(); };
      P(); g.strokeStyle = '#a96a06'; g.lineWidth = 3.4; g.stroke(); g.fillStyle = grad(g, -20, -34, 14, 20, ['#fff2a0', '#ffd338', '#eea20c']); g.fill(); g.save(); P(); g.clip(); g.strokeStyle = 'rgba(176,110,4,.42)'; g.lineWidth = 1.2; g.beginPath(); for (let i = -9; i <= 9; i++) { g.moveTo(0, 18); g.quadraticCurveTo(i * 2, 2, i * 5.2, -40 + Math.abs(i) * 2.6); } g.stroke(); g.restore();
    },
    // 낙하산에 매달린 선물 상자(높이 = 폭 × 1.62): c = [천 두 색, 상자 앞·옆·위, 리본]
    para: c => g => {
      const top = -78, R = 43, yB = -36, P = () => { g.beginPath(); g.moveTo(-R, yB); g.bezierCurveTo(-R, top + 4, -20, top - 2, 0, top - 2); g.bezierCurveTo(20, top - 2, R, top + 4, R, yB); for (let i = 3; i >= -3; i--) { const x0 = (i + .5) * R * 2 / 7, x1 = (i - .5) * R * 2 / 7; if (i === 3) g.lineTo(R, yB); g.quadraticCurveTo((x0 + x1) / 2, yB - 9 + Math.abs(i) * 1.4, x1, yB); } g.closePath(); };
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.beginPath(); for (const x of [-R, -R * .43, 0, R * .43, R]) { g.moveTo(x, yB); g.lineTo(x * .1, 8); } g.stroke();
      P(); g.strokeStyle = '#3a1420'; g.lineWidth = 4; g.stroke(); g.fillStyle = c[1]; g.fill(); g.save(); P(); g.clip(); g.fillStyle = c[0]; for (let i = -3; i <= 3; i += 2) { g.beginPath(); g.moveTo(0, top - 4); g.bezierCurveTo((i - .5) * 9, top + 8, (i - .5) * R * 2 / 7, yB - 20, (i - .5) * R * 2 / 7, yB + 4); g.lineTo((i + .5) * R * 2 / 7, yB + 4); g.bezierCurveTo((i + .5) * R * 2 / 7, yB - 20, (i + .5) * 9, top + 8, 0, top - 4); g.fill(); }
      const q = g.createRadialGradient(-16, top + 10, 4, 0, yB - 6, 58); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,0,30,.42)'); g.fillStyle = q; g.fillRect(-R - 4, top - 6, R * 2 + 8, 60); g.restore();
      // 상자: 앞면·옆면·뚜껑
      const Q = (p, f) => { g.beginPath(); p.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.closePath(); g.fillStyle = f; g.fill(); }; g.lineJoin = 'round'; g.strokeStyle = '#3a1420'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, 22); g.lineTo(-18, 11); g.lineTo(32, 11); g.lineTo(32, 62); g.lineTo(21, 75); g.lineTo(-28, 75); g.closePath(); g.stroke();
      Q([[-28, 28], [21, 28], [21, 75], [-28, 75]], grad(g, -28, 28, 21, 75, [c[2], c[2], c[3]])); Q([[21, 28], [32, 17], [32, 62], [21, 75]], c[3]); Q([[-30, 22], [-18, 11], [32, 11], [22, 22]], c[4]); Q([[-30, 22], [22, 22], [22, 32], [-30, 32]], c[2]); Q([[22, 22], [32, 11], [32, 21], [22, 32]], c[3]); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-28, 32, 49, 3);
      Q([[-9, 22], [2, 22], [2, 75], [-9, 75]], c[5]); Q([[-9, 22], [2, 11], [12, 11], [2, 22]], c[5]); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-7.4, 22, 3, 53);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(s * 9, -6, s * 28, -7, s * 24, 6); g.bezierCurveTo(s * 21, 15, s * 9, 15, 0, 13); g.strokeStyle = '#3a1420'; g.lineWidth = 3; g.stroke(); g.fillStyle = c[5]; g.fill(); g.fillStyle = 'rgba(90,10,20,.32)'; g.beginPath(); g.ellipse(s * 14, 5, 6, 3.2, s * -.25, 0, TAU); g.fill(); } g.fillStyle = c[5]; g.beginPath(); g.arc(0, 11, 4.6, 0, TAU); g.fill(); g.strokeStyle = '#3a1420'; g.lineWidth = 1.6; g.stroke();
    },
    cane: () => g => { const P = () => { g.beginPath(); g.moveTo(-8, 42); g.lineTo(-8, -18); g.bezierCurveTo(-8, -44, 26, -44, 26, -18); }; P(); g.strokeStyle = '#5a1020'; g.lineWidth = 17; g.stroke(); P(); g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.stroke(); g.save(); g.beginPath(); g.rect(-16, -46, 50, 94); g.clip(); P(); g.setLineDash([9, 10]); g.lineCap = 'butt'; g.strokeStyle = '#e8283c'; g.lineWidth = 12; g.stroke(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-11, 38); g.lineTo(-11, -14); g.stroke(); },
  };

  /* ---------- 종류별 장면: {p: 조각들, life: 초} ---------- */
  // 조각: {q 그림, x, y, vx, vy, a 기울기, w 도는 속도, sw 좌우 흔들림, t0 늦게 나옴, s 배율}
  // 끝 화면의 점수·단추 자리: 조각이 되도록 비켜 내려오고 연은 겹치지 않는 곳에 뜬다(게임마다 자리가 달라 지금 화면에서 읽음)
  let KEEP = [], SOFT = []; // [왼쪽, 오른쪽, 위, 아래, 그 줄에 내려올 비율]. SOFT = 답 글자·칭호 줄(벚꽃·단풍·선물만 본다)
  function keepBoxes(W, H, soft) {
    const L = [], add = (l, r, t, b, k) => { if (r - l > 12 && b > 0 && t < H && r > 0 && l < W) L.push([l - 8, r + 8, t - 6, b + 6, k]); }, q = (s, f) => document.querySelectorAll(s).forEach(e => f(e.getBoundingClientRect(), e));
    try {
      q('#sc,#big,#sp-rscore,#sp-rsec', (r, e) => { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); add(r.left, r.right, r.top, r.bottom, .04); }); // 점수는 글자 폭만큼
      q('#rx-cab', r => { const x = r.left + r.width / 2, w = Math.max(56, r.width * .1); if (r.width) add(x - w, x + w, r.top + r.height * .16, r.top + r.height * .66, .04); }); // 반응속도는 점수를 캔버스 가운데에 그림
      if (H < 500 && !soft) q('#wl .w', r => add(r.left, r.right, r.top, r.bottom, .12)); // 가로 휴대폰 초성: 답 칸
      q('#end button,#end a[href],#rx-again,#sh,#sp-rbtn button', (r, e) => { if (soft && e.id === 'rv') { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); } add(r.left, r.right, r.top, r.bottom, .35); }); // 계절 효과는 '문제별 결과 보기' 넓은 단추에서 글자 자리만 비운다
    } catch (e) {} return L;
  }
  function softBoxes(H) {
    const L = [], add = (l, r, t, b) => { if (r - l > 12 && b > 0 && t < H) L.push([l - 4, r + 4, t - 4, b + 4]); };
    try {
      document.querySelectorAll('#wl .w').forEach(e => { const a = e.firstElementChild, z = e.lastElementChild; if (a) { const p = a.getBoundingClientRect(), q = z.getBoundingClientRect(); add(p.left, q.right, p.top, p.bottom); } });
      document.querySelectorAll('#tier,#end h2').forEach(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); add(r.left, r.right, r.top, r.bottom); });
    } catch (e) {} return L;
  }
  // 점수·단추 위를 지나는 조각은 비쳐 보이게(다 지나가면 도로 진해진다). r = 조각 반지름
  const veil = (x, y, r) => { let a = 1; for (const b of KEEP) { const d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3])); a = Math.min(a, .14 + .86 * Math.max(0, Math.min(1, (d - r * .7) / 30))); } return a; };
  // 계절 효과: 답 글자·칭호 위에서도 비쳐 보이게
  const dim = (x, y, r) => { let a = veil(x, y, r); for (const b of SOFT) { const d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3])); a = Math.min(a, .15 + .85 * Math.max(0, Math.min(1, (d - r * .6) / 18))); } return a; };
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
    // 벚꽃 비: 양옆으로 송이가 돌며 지고, 꽃잎은 바람에 실려 한쪽으로 쏠렸다가 잦아든다
    if (id === 'cherry') {
      const S = lo ? .85 : m ? 1 : 1.25, pt = [P(40 * S, DRAW.cherryPetal(0)), P(32 * S, DRAW.cherryPetal(1)), P(25 * S, DRAW.cherryPetal(0))], L = [];
      for (let i = 0, n = lo ? 40 : m ? 62 : 118; i < n; i++) { const q = i % 3, near = q === 0; L.push({ q: pt[q], x: rnd(-W * .55, W * .98), y: -rnd(16, H * (i % 2 ? .28 : .8)), vx: W * rnd(.05, .13), vy: H * (near ? rnd(.32, .46) : rnd(.24, .38)), a: rnd(0, TAU), w: rnd(-2.2, 2.2), sw: rnd(10, 24), ph: rnd(0, TAU), t0: i % 2 ? rnd(0, .35) : rnd(.2, 1.1), s: rnd(.8, 1.2), fl: 1 }); }
      const F = rain(W, H, [P(56 * S, DRAW.cherry(0)), P(44 * S, DRAW.cherry(1)), P(34 * S, DRAW.cherry(0))], m ? 13 : 24, { v: [.26, .4], tilt: 3, spin: 1.3, sway: 22, late: 1.3, s: [.8, 1.12] });
      const hit = (p, x) => { let n = 0; const z = p.q.s * p.s * .5 + 16; for (let T = p.t0 + .2; T < 3.6; T += .2) { const g = Math.max(0, Math.min(1, (T - 1.2) / 1.1)), X = x + W * .09 * g, Y = p.y + p.vy * (T - p.t0) - H * .034 * g; for (const b of SOFT) if (X + z > b[0] && X - z < b[1] && Y + z > b[2] && Y - z < b[3]) n++; } return n; };
      for (const p of F) { let few = hit(p, p.x); for (let k = 0; k < 14 && few; k++) { const x = W * (m ? rnd(0, .31) + (k % 2) * .69 : rnd(.01, .92)), n = hit(p, x); if (n < few && !F.some(o => o !== p && Math.abs(o.x - x) < 40 && Math.abs(o.y - o.vy * o.t0 - p.y + p.vy * p.t0) < 60)) { few = n; p.x = x; } } } // 답 글자를 덜 지나는 줄로 옮긴다
      return { life: 3.8, soft: 1, p: L.concat(F), wind: (T, p) => { const k = Math.exp(-Math.pow((T - 1.75) / .55, 2)) * (p.fl ? 1 : .22); return [W * .42 * k, -H * .16 * k]; } };
    }
    if (id === 'bubble') return bubbles(W, H, P, m, lo);
    if (id === 'maple') return whirl(W, H, P, m, lo);
    // 선물 비: 낙하산 단 상자가 하나씩, 사이로 지팡이 사탕과 별
    if (id === 'gift') return { life: 4.2, soft: 1, p: rain(W, H, [P(30, DRAW.cane()), P(28, DRAW.star(['#fffbe0', '#ffd23f', '#f59a12', 'rgba(255,200,60,.4)'])), P(20, DRAW.snow(2)), P(24, DRAW.cane())], m ? 22 : 40, { v: [.36, .56], tilt: 2, spin: 2, sway: 14, late: 1.6, s: [.8, 1.1] }), more: gifts(W, H, P, m, lo) };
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

  // 선물 상자의 길: 뚝 떨어지다 낙하산이 펴지며 느려지고, 앞이 막히면 옆으로 미끄러진다
  const giftAt = (p, t) => { const y = p.y0 + p.vy * t + p.dv * (1 - Math.exp(-t * 3)), u = Math.max(0, Math.min(1, (y - p.ya) / p.yl)); return [p.x0 + p.dx * u * u * (3 - 2 * u) + Math.sin(t * 1.3 + p.ph) * p.sw, y, p.dx * 6 * u * (1 - u) / p.yl]; };
  // 길을 여럿 그어 보고 ① 점수·단추·칭호에 안 닿고 ② 앞서 고른 상자들과 가장 멀리(폭과 키를 따로 잰다) 떨어지는 길을 고른다. 없으면 작게, 그래도 없으면 덜 내린다. 첫 장면이 멈칫하지 않게 한 장면에 하나씩 정한다
  function gifts(W, H, P, m, lo) {
    const box = [['#ff4d5a', '#fff6ec', '#2f9e62', '#1c6b41', '#4cc584', '#ffd23f'], ['#ffc93c', '#fff6ec', '#e23a48', '#9c1c2c', '#ff6672', '#ffffff'], ['#2fa36b', '#fff1d8', '#fbf3e6', '#c9b79c', '#ffffff', '#e23a48'], ['#4f9be8', '#f7fbff', '#3a56b0', '#24377c', '#6f8be0', '#ffd98a']], z = m || lo ? 92 : 108, pic = {}, n = lo || m ? 9 : W > 1500 ? 14 : 11, G = []; let i = -1;
    return T0 => { if (++i >= n) return 0; const B = KEEP.concat(SOFT); for (let f = 1; f > .6; f *= .8) {
      const near = i < n * .2 ? 2 : i < n * .6 ? 1 : 0, id = i % 4 + (near ? 0 : 4), q = pic[id] = pic[id] || P(near ? z : z * .56, DRAW.para(box[i % 4]), 1.62); let best = null, top = 0;
      for (let k = 0; k < (i < 4 ? 30 : 80); k++) {
        const s = f * [rnd(.88, 1.06), rnd(.62, .78), rnd(.86, 1.02)][near], w = q.s * s, h = q.h * s, x = rnd(w * .5, W - w * .5), dx = k % 3 ? rnd(-1, 1) * Math.min(W * .24, 250) : 0;
        const p = { k: 4, q, s, w, h, x0: x - dx, dx, y0: -h * .6, vy: H * rnd(.02, near ? .27 : .22), dv: H * rnd(.09, .28), ya: H * rnd(-.05, .3), yl: H * rnd(.22, .45), t0: Math.max(T0, i % 3 ? rnd(.25, 1.5) : rnd(0, .35)), ph: rnd(0, TAU), sw: rnd(3, 8), pd: rnd(.08, .15), at: [] }; if (p.x0 < w * .5 || p.x0 > W - w * .5) continue;
        let d = 9, on = 0;
        for (let j = 0; j < 28 && d >= 1; j++) {
          const T = .15 + j * .15; if (T <= p.t0) continue; const [X, Y] = p.at[j] = giftAt(p, T - p.t0); if (Y + h / 2 < 0 || Y - h / 2 > H) continue; on++;
          for (const b of B) if (X + w * .5 > b[0] && X - w * .5 < b[1] && Y + h * .5 > b[2] && Y - h * .5 < b[3]) d = 0;
          for (const o of G) if (o.at[j]) { const ax = Math.abs(o.at[j][0] - X) / ((w + o.w) * .56), ay = Math.abs(o.at[j][1] - Y) / ((h + o.h) * .55); d = Math.min(d, ax < 1 && ay < 1 ? Math.max(ax, ay) : Math.hypot(ax, ay)); }
        }
        const v = d < 1 || on < 12 ? 0 : Math.min(d, 1.7) + on * .02 + p.vy / H * 3.2; if (v > top) { top = v; best = p; }
      }
      if (best) { G.push(best); return best; }
    } return 1; };
  }
  function drawGift(c, p, t, W, H, fade) {
    const [x, y, sl] = giftAt(p, t), o = Math.max(0, Math.min(1, (t - .1) / .4)), hop = t > .2 ? Math.sin((t - .2) * 9) * Math.exp((.2 - t) * 4) * p.h * .06 : 0; let a = 1; for (const b of KEEP) a = Math.min(a, .2 + .8 * Math.max(0, Math.min(1, (Math.max(b[0] - x - p.w * .4, x - p.w * .4 - b[1], b[2] - y - p.h * .46, y - p.h * .46 - b[3]) + 10) / 12))); // 결과 카드가 늦게 와서 길이 막혔을 때만 비친다
    c.save(); c.translate(x, y - p.h * .42 - hop); c.rotate(p.pd * (1 + 1.4 * Math.exp(-t * 1.5)) * Math.sin(t * 2.4 + p.ph) + Math.max(-.3, Math.min(.3, sl * .4))); c.globalAlpha = fade * a; c.scale(p.s * (.42 + .58 * o + .16 * Math.sin(o * Math.PI)), p.s); c.drawImage(p.q.c, -p.q.s / 2, -p.q.h * .08, p.q.s, p.q.h); c.restore();
  }
  // 비눗방울: 양옆 아래에서 불어 올라와 일렁이다가 하나씩 톡 터진다
  function bubbles(W, H, P, m, lo) {
    const S = lo ? .8 : m ? 1 : 1.35, F = [0, 1, 2].map(v => P(112 * S, DRAW.film(v))), sh = P(112 * S, DRAW.shine()), K = [], n = lo ? 13 : m ? 17 : 26;
    for (let i = 0; i < n; i++) { let best = null, far = -1; const s = i < 3 ? rnd(.86, 1.02) : i < 9 ? rnd(.5, .72) : rnd(.2, .42);
      for (let k = 0; k < 24; k++) { const x = W * rnd(.05, .95), ty = H * rnd(.1, .82), r = 56 * S * s; let d = 9; for (const b of K) d = Math.min(d, Math.hypot(b.x - x, b.ty - ty) / (r + b.r)); for (const b of KEEP) if (x + r > b[0] && x - r < b[1] && ty + r > b[2] && ty - r < b[3]) d *= .12 + b[4]; const N = d > far ? K.filter(o => Math.hypot(x - o.x, ty - o.ty) < W * .3) : []; for (let a = 1; a < N.length && d > far; a++) for (let q = 0; q < a; q++) { const A = N[a], vx = N[q].x - A.x, vy = N[q].ty - A.ty, l = Math.hypot(vx, vy); if (l < W * .3 && Math.abs((x - A.x) * vy - (ty - A.ty) * vx) / l < r + 8) d *= .7; } // 셋이 한 줄로 서지 않게
        if (d > far) { far = d; best = { k: 2, x, ty, r, x0: W * (x < W / 2 ? .04 : .96) }; } }
      K.push(Object.assign(best, { q: F[i % 3], sh, s, t0: i * .055 + rnd(0, .12), ph: rnd(0, TAU), sw: rnd(7, 15), up: H * rnd(.03, .06), tp: 1.75 + (i * 7 % n) / n * 1.55 })); }
    return { life: 4, p: K };
  }
  function drawBubble(c, p, t, W, H, fade) {
    const e = Math.min(1, t / 1.15), k = 1 - Math.pow(1 - e, 3), r = p.r * (.25 + .75 * Math.min(1, t / .55)), X = p.x0 + (p.x - p.x0) * k + Math.sin(t * 1.5 + p.ph) * p.sw * k, Y = H + p.r - (H + p.r - p.ty) * k - p.up * t, pop = (t - p.tp) / .3;
    if (pop < 0) { const w = Math.sin(t * 6.2 + p.ph) * (.035 + .06 * (1 - e)); c.save(); c.translate(X, Y); c.scale(1 + w, 1 - w); c.globalAlpha = fade; c.save(); c.rotate(t * .55 + p.ph); c.drawImage(p.q.c, -r, -r, r * 2, r * 2); c.restore(); c.drawImage(p.sh.c, -r, -r, r * 2, r * 2); c.restore(); }
    else if (pop < 1) {
      // 한 점에 구멍이 나 막이 사발처럼 벌어지며 반대쪽으로 말려 들고, 구멍이 지나간 자리마다 크고 작은 물방울로 흩어진다
      const a0 = p.ph * 3, C = Math.cos(a0), Z = Math.sin(a0), th = Math.min(1, pop / .45) * Math.PI, f = r * .964 * Math.cos(th), n = p.s > .8 ? 56 : p.s > .45 ? 32 : 14, h = (i, k) => { const v = Math.sin((i + 1) * k + p.ph) * 43758.5; return v - Math.floor(v); };
      if (pop < .45) {
        const w = r * Math.sin(th), E = (a, b) => { for (let i = 0; i <= 14; i++) { const g = a + (b - a) * i / 14; c[i || a > 0 ? 'lineTo' : 'moveTo'](f + .267 * w * Math.cos(g) * (1 + .1 * Math.sin(g * 7 + p.ph * 5) + .07 * Math.sin(g * 13)), w * Math.sin(g)); } }, Q = Math.PI / 2;
        c.save(); c.translate(X, Y); c.rotate(a0); c.globalAlpha = fade; c.save(); c.beginPath(); E(-Q, Q); c.lineTo(f, r * 1.1); c.lineTo(-r * 1.1, r * 1.1); c.lineTo(-r * 1.1, -r * 1.1); c.lineTo(f, -r * 1.1); c.closePath(); c.clip(); c.rotate(-a0); c.save(); c.rotate(t * .55 + p.ph); c.drawImage(p.q.c, -r, -r, r * 2, r * 2); c.restore(); c.drawImage(p.sh.c, -r, -r, r * 2, r * 2); c.restore();
        c.strokeStyle = '#ffffff'; c.lineJoin = c.lineCap = 'round'; c.lineWidth = Math.max(.7, r * .02); c.globalAlpha = fade * .3; c.beginPath(); c.moveTo(f, w); E(Q, 3 * Q); c.stroke(); c.lineWidth *= 1.5; c.globalAlpha = fade * .8; c.beginPath(); E(-Q, Q); c.stroke(); c.restore();
      }
      for (let i = 0; i < n; i++) {
        const R = Math.sqrt(h(i, 12.99)), a = h(i, 78.23) * TAU, x = R * Math.cos(a), y = R * Math.sin(a), b = Math.acos(x) / Math.PI * .45, q = (pop - b) / (1 - b); if (q <= 0) continue;
        const g = (1 - Math.pow(1 - q, 2.4)) * (.2 + .4 * h(i, 5.3)), u = r * (x + g * (x - .35)), v = r * (y + g * y), z = Math.max(.6, r * (.013 + .036 * Math.pow(h(i, 37.7), 2.4)) * (1 - q * .5)); c.globalAlpha = fade * Math.min(1, (1 - q) * 1.6) * (.6 + .4 * h(i, 9.1)); c.fillStyle = ['#ffffff', '#e2f4ff', '#ffffff', '#ffdcf4', '#d6fff0'][i % 5];
        c.beginPath(); c.ellipse(X + u * C - v * Z, Y + u * Z + v * C + q * q * r * .4, z * (1 + (1 - q) * .6), z, a0 + a, 0, TAU); c.fill();
      }
    }
  }
  // 단풍 비: 글자가 없는 자리에 선 회오리가 바닥에서부터 잎을 두 갈래로 감아 올리고, 꼭대기에서 흩어져 살랑살랑 내려온다
  const cone = (h, H) => .13 + .87 * Math.pow(Math.max(0, Math.min(1, h / H / .78)), .85); // 높이마다 회오리 굵기(아래가 좁은 깔때기)
  const spin = (o, h, T, ph, k, H) => { const a = o.sd * (h / H * 9.5 + T * 2.6) + ph, r = o.R * cone(h, H) * k; return [o.x + Math.cos(a) * r + Math.sin(h / H * 4 - T * 2) * o.R * .09, H + 22 - h + Math.sin(a) * r * .27, Math.sin(a)]; };
  function whirl(W, H, P, m, lo) {
    const S = lo ? .98 : m ? .95 : 1.2, pics = [P(48 * S, DRAW.maple(['#ff9a5a', '#ee4326', '#8c1712'])), P(40 * S, DRAW.maple(['#ffd98a', '#ff9420', '#b04a06'])), P(42 * S, DRAW.ginkgo()), P(36 * S, DRAW.maple(['#ff7d6a', '#d42a30', '#7a0f1c'])), P(70 * S, DRAW.maple(['#ffb066', '#f25a26', '#97230f'])), P(60 * S, DRAW.ginkgo())], B = KEEP.concat(SOFT), L = [], n = lo ? 58 : m ? 56 : 90;
    // 축마다 왼쪽 끝~오른쪽 끝 사이에서 글자에 안 닿고 가장 굵게 설 수 있는 자리. 가로 휴대폰은 가운데 빈 곳에도 하나
    const fit = x => B.reduce((R, b) => Math.min(R, (Math.max(b[0] - x, x - b[1]) - 13 * S) / cone(H - b[2], H)), Math.min(H * .17, W * .17));
    const O = (lo ? [[.02, .22, .06, .8], [.3, .72, .54, 1.2], [.8, .99, .93, 1]] : m ? [[.02, .2, .07, 1], [.8, .98, .93, 1]] : [[.06, .3, .13, 1], [.7, .94, .87, 1]]).map(([a, b, d, q]) => { let o = null; for (let x = W * a; x <= W * b; x += 4) { const R = fit(x), v = R - Math.abs(x - W * d) * .15; if (!o || v > o.v) o = { x, R, v, q, sd: x < W / 2 ? -1 : 1 }; } o.R = Math.max(o.R, 24 * S); return o; }), Q = O.reduce((v, o) => v + o.q, 0);
    for (const o of O) {
      for (let i = 0; i < 6; i++) L.push({ k: 5, o, ph: i % 2 * Math.PI + (i >> 1) * .9, t0: .02 + (i >> 1) * .42 + i % 2 * .1, len: rnd(.36, .5), S });
      for (let i = 0, N = Math.round(n * o.q / Q); i < N; i++) {
        const p = { k: 3, o, q: pics[i % 11 === 4 ? 4 : i % 13 === 6 ? 5 : (i * 7 + (i >> 1)) % 4], ph: i % 2 * Math.PI + rnd(-.42, .42), rk: rnd(.82, 1.1), top: H * rnd(.66, .97), vr: H * rnd(.78, .86), t0: i / N * 1.1 + rnd(0, .08), tw: rnd(0, TAU), w: rnd(-2.4, 2.4), sw: rnd(14, 30) * S, fall: H * rnd(.17, .28), s: rnd(.75, 1.12), out: 0 }, t1 = p.top / p.vr, [X, Y] = spin(o, p.top, t1 + p.t0, p.ph, p.rk, H), z = p.q.s * p.s * .4; let few = 99;
        // 흩어질 곳: 글자를 덜 지나는 쪽으로
        for (let k = 0; k < 7 && few; k++) { const out = -o.sd * W * (lo ? rnd(-.1, .16) : m ? rnd(-.12, .3) : rnd(-.08, .3)); let c = 0; for (let d = .5; d < 3.9 - t1 - p.t0; d += .35) { const x = X + out * (1 - Math.exp(-d * 1.7)), y = Y + p.fall * d - H * .035; for (const b of B) if (x + z > b[0] && x - z < b[1] && y + z > b[2] && y - z < b[3]) c++; } if (c < few) { few = c; p.out = out; } }
        L.push(p);
      }
    }
    return { life: 4, soft: 1, p: L };
  }
  // 바람결: 잎보다 먼저 감겨 올라가는 흰 줄기(가운데와 앞쪽일수록 굵고, 양 끝은 뾰족하게)
  function drawWind(c, p, t, W, H, fade) {
    const T = t + p.t0, hd = Math.min(1.02, t * .92) * H, tl = Math.max(0, t * .92 - p.len) * H, N = 24, L = [], B = KEEP.concat(SOFT), hid = (x, y) => { for (const b of B) if (x > b[0] - 13 && x < b[1] + 13 && y > b[2] - 13 && y < b[3] + 13) return 1; }; if (hd - tl < 8) return;
    for (let i = 0; i <= N; i++) { const u = i / N, h = tl + (hd - tl) * u, w = spin(p.o, h, T, p.ph, 1.06, H); L.push([w[0], w[1], h > H * .95 || hid(w[0], w[1]) ? 0 : Math.sin(u * Math.PI) * (.45 + .55 * w[2])]); }
    c.fillStyle = '#fff6e6'; c.globalAlpha = fade * .34; c.beginPath();
    for (let i = 0; i <= N; i++) { const o = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(N, i + 1)], x = b[0] - a[0], y = b[1] - a[1], r = o[2] * 1.3 * p.S / (Math.hypot(x, y) || 1); o.push(-y * r, x * r); c.lineTo(o[0] + o[3], o[1] + o[4]); }
    for (let i = N; i >= 0; i--) c.lineTo(L[i][0] - L[i][3], L[i][1] - L[i][4]); c.fill();
  }
  function drawWhirl(c, p, t, W, H, fade) {
    const t1 = p.top / p.vr, d = t - t1; let [X, Y, z] = spin(p.o, Math.min(t, t1) * p.vr, Math.min(t, t1) + p.t0, p.ph, p.rk, H);
    if (d > 0) { const e = 1 - Math.exp(-d * 1.7); X += p.out * e + Math.sin(d * 2.3 + p.tw) * p.sw * Math.min(1, d * 2); Y += p.fall * d - H * .035 * e; z *= Math.max(0, 1 - d * 2); }
    const k = p.s * (1 + .26 * z), al = fade * Math.min(1, t / .15) * (.78 + .22 * z) * dim(X, Y, p.q.s * k / 2); if (al < .02 || Y > H + p.q.s * k * .6) return; c.save(); c.translate(X, Y); c.globalAlpha = al; c.rotate(p.tw + p.w * t + (d > 0 ? 0 : p.o.sd * t * 2.4)); c.scale(k * (.3 + .7 * Math.abs(Math.cos(t * 3.1 + p.tw))), k); c.drawImage(p.q.c, -p.q.s / 2, -p.q.h / 2, p.q.s, p.q.h); c.restore();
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
    (document.fullscreenElement || document.body).appendChild(cv); const c = cv.getContext('2d'); let S = null, last = performance.now(), T = 0, out = .5, seen = 0;
    // 아무 데나 누르면(다시 도전 등) 0.25초 만에 비켜 줌. 화면을 돌리면 자리가 안 맞으므로 남은 조각을 바로 걷음(주소줄이 접히는 높이 변화는 그대로 둠)
    if (!hold) {
      const end = () => { off(); if (S && S.life - T > .25) { S.life = T + .25; out = .25; } }, bye = () => { if (T >= .3) end(); }, turn = () => { if (Math.abs(innerWidth - W) > 2) S ? end() : stop(); };
      off = () => { removeEventListener('pointerdown', bye, true); removeEventListener('keydown', bye, true); removeEventListener('resize', turn); }; addEventListener('pointerdown', bye, true); addEventListener('keydown', bye, true); addEventListener('resize', turn);
    }
    const soft = /^(cherry|maple|gift)$/.test(id), me = cv, frame = now => {
      if (cv !== me) return;
      if (!S) { KEEP = hold ? [] : keepBoxes(W, H, soft); SOFT = soft && !hold ? softBoxes(H) : []; S = scene(id, W, H, dpr); last = now; } // 점수·단추 자리는 다음 프레임에 읽음: 게임이 축하를 부른 다음 줄에서 결과 단추를 보이기도 한다
      else if (!hold && T < 2.6 && T - seen > .2) { seen = T; KEEP = keepBoxes(W, H, soft); if (soft) SOFT = softBoxes(H); } // 결과 카드가 늦게 뜨는 게임(틀린그림은 0.65초 뒤)도 있어 한동안 다시 읽는다
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; T += dt; const fade = Math.max(0, Math.min(1, (S.life - T) / out));
      if (S.more && (T || hold)) { S.at = S.at || S.p.length; do { const g = S.more(T); if (!g) S.more = 0; else if (g.k) S.p.splice(S.at, 0, g); } while (hold && S.more); } // 조각 그림을 굽는 첫 장면은 쉬고 다음 장면부터. 나중에 정한 작은 상자일수록 뒤에(먼저) 그린다
      if (T >= S.life) return stop(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round';
      for (const p of S.p) {
        const t = T - p.t0; if (t <= 0) continue; if (p.k) { [0, drawKite, drawBubble, drawWhirl, drawGift, drawWind][p.k](c, p, t, W, H, fade); continue; } if (S.wind) { const v = S.wind(T, p); p.x += v[0] * dt; p.y += v[1] * dt; }
        if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * .8 * dt) + H * 1.05 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
        if (p.y > H + 70 || p.x > W + 90) continue; const X = p.x + (p.sw ? Math.sin(t * 2 + p.ph) * p.sw : 0); c.save(); c.translate(X, p.y); c.globalAlpha = fade * (p.al || 1) * (soft ? dim : veil)(X, p.y, p.q ? Math.max(p.q.s, p.q.h) * p.s / 2 : p.s);
        if (p.pp) { const f = Math.cos(t * p.fw + p.ph); if (p.str) { c.rotate(p.a); c.strokeStyle = p.pp; c.lineWidth = p.s * .42; c.beginPath(); for (let q = 0; q <= 16; q++) c.lineTo((q - 8) * p.s * .42, Math.sin(q * .95 + t * 7) * p.s * .72); c.stroke(); } else { c.rotate(p.a); c.scale(1, f); c.fillStyle = f > 0 ? p.pp : p.bk; c.fillRect(-p.s, -p.s * .56, p.s * 2, p.s * 1.12); } }
        else { if (p.pd) { const y = p.q.h * .42 * p.s; c.translate(0, -y); c.rotate(p.pd * Math.sin(t * 2.4 + p.ph)); c.translate(0, y); } c.rotate(p.a); let k = p.s; if (p.pop) k *= Math.min(1, t / .18); if (S.tw) k *= 1 + .08 * Math.sin(t * 7 + p.ph); c.scale(p.fl ? k * (.35 + .65 * Math.abs(Math.cos(t * 2.6 + p.ph))) : k, k); c.drawImage(p.q.c, -p.q.s / 2, -p.q.h / 2, p.q.s, p.q.h); }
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

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 몽글숲 화분 자리 소품(고른 사람만 받음, mongle-art.js A.pot). (0, 0) = 바닥 가운데, t = 시간(초), nt = 밤
(window.NRS = window.NRS || {})['mongle-pot-berry'] = K => {
  const { rr, mix, rgba, heart, TAU, bake, put, rnd, lg, rg, floorSh } = K;
  // 딸기 화분: 옆구멍 난 토분에서 넘쳐 늘어진 딸기 + 분홍 물뿌리개 + 가끔 오는 나비
  function berryLeaf(c, x, y, a, s, d) { // 톱니 난 작은 잎 셋이 한 장. d = 뒤쪽 잎일수록 1
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
    for (const [q, k] of [[-1.15, 0.84], [1.15, 0.84], [0, 1]]) {
      c.save(); c.rotate(q); c.scale(k, k); const n = 16, up = [], dn = []; for (let i = 0; i <= n; i++) { const t = i / n, w = 5.8 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.78) * (i % 2 ? 1.12 : 0.93); up.push([t * 14.4 + (i % 2 ? 0.7 : 0), -w]); dn.unshift([t * 14.4 + (i % 2 ? 0.7 : 0), w]); }
      const path = l => { c.beginPath(); c.moveTo(0, 0); l.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); };
      path(up.concat(dn)); c.fillStyle = lg(c, 0, 0, 14, 0, [mix('#3f9a48', '#1f5230', d), mix('#6fc45c', '#2f7a42', d)]); c.fill(); c.strokeStyle = '#1b4f2c'; c.lineWidth = 1.1 / s; c.stroke();
      path(up); c.fillStyle = rgba('#d8ffa8', 0.34 * (1 - d * 0.7)); c.fill(); // 빛 받는 반쪽
      c.strokeStyle = rgba('#e6ffc4', 0.75 - d * 0.4); c.lineWidth = 0.7; c.beginPath(); c.moveTo(0.6, 0); c.lineTo(13, 0); for (let i = 1; i < 5; i++) { const X = i * 2.6; c.moveTo(X, 0); c.lineTo(X + 2.4, -4.2 + i * 0.4); c.moveTo(X, 0); c.lineTo(X + 2.4, 4.2 - i * 0.4); } c.stroke(); c.restore();
    }
    c.restore();
  }
  function berryFruit(c, r, k) { // 꼭지가 원점, 아래로 매달림. k: 0 풋열매 · 1 반쯤 · 2 다 익음
    const P = [['#fbffe6', '#d9eaa0', '#8fae58', '#5d7c34'], ['#fff0de', '#ffa495', '#d4596a', '#8f2f44'], ['#ff9f8a', '#ee2c3c', '#a50e2a', '#6b0a1e']][k];
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.8, -r * 0.42, r * 1.42, r * 0.36, r * 0.98, r * 1.1); c.quadraticCurveTo(r * 0.5, r * 2.05, 0, r * 2.16); c.quadraticCurveTo(-r * 0.5, r * 2.05, -r * 0.98, r * 1.1); c.bezierCurveTo(-r * 1.42, r * 0.36, -r * 0.8, -r * 0.42, 0, 0); c.closePath();
    c.fillStyle = rg(c, -r * 0.35, r * 0.5, r * 1.9, [P[0], P[1], P[1], P[2]]); c.fill(); c.strokeStyle = P[3]; c.lineWidth = 1; c.stroke();
    c.save(); c.clip(); [[0.42, 3], [0.88, 4], [1.32, 3], [1.72, 2]].forEach(([v, n], j) => { for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * r * (0.62 - j * 0.03), Y = v * r; c.fillStyle = rgba(P[3], 0.55); c.beginPath(); c.ellipse(X, Y, r * 0.105, r * 0.16, 0, 0, TAU); c.fill(); c.fillStyle = k ? '#ffe58a' : '#f4f0b0'; c.beginPath(); c.ellipse(X, Y - 0.1, r * 0.07, r * 0.12, 0, 0, TAU); c.fill(); } }); c.restore();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-r * 0.5, r * 0.46, r * 0.16, r * 0.3, 0.35, 0, TAU); c.fill();
    c.fillStyle = '#5fbf55'; c.strokeStyle = '#1b4f2c'; c.lineWidth = 0.7; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-r * 0.12, -r * 0.1); c.quadraticCurveTo(i * r * 0.32 - r * 0.2, r * 0.16, i * r * 0.44, r * (0.5 - Math.abs(i) * 0.12)); c.quadraticCurveTo(i * r * 0.32 + r * 0.2, r * 0.1, r * 0.12, -r * 0.1); c.closePath(); c.fill(); c.stroke(); }
  }
  function berryFlower(c, x, y, r) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.4; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, TAU); c.fillStyle = i % 2 ? '#fff6f2' : '#ffffff'; c.fill(); c.strokeStyle = '#c9a3a0'; c.lineWidth = 0.6; c.stroke(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y, r * 0.38, 0, TAU); c.fill(); c.strokeStyle = '#b77d12'; c.stroke(); }
  const HANG = [[-29, -37, 5.2, 2, 13], [-13, -44, 4.6, 2, 6], [31, -42, 5.4, 2, 9], [4, -38, 4.2, 1, 12], [17, -46, 3.6, 0, 5], [23, -33, 3.8, 2, 16], [-20, -20, 4.4, 2, 4], [12.5, -7.6, 4.7, 2, 5], [-9, -17, 3.3, 0, 4]]; // 매달린 자리 x, y, 크기, 익은 정도, 줄기 길이(높이가 저마다 다르게)
  function potBerry(c, t) {
    const back = bake('berryB', 96, 120, 46, 106, c => {
      const L = [[-20, -62, -2.5, 1.02, 1], [22, -62, -0.7, 1.05, 1], [0, -72, -1.6, 1.12, 1], [-31, -54, 2.9, 0.95, 0.8], [32, -54, 0.2, 0.95, 0.8], [12, -76, -1.1, 1, 0.9], [-13, -75, -2.1, 1, 0.9]];
      c.strokeStyle = '#4e8a3c'; c.lineWidth = 1.7; for (const l of L) { c.beginPath(); c.moveTo(l[0] * 0.2, -46); c.quadraticCurveTo(l[0] * 0.7, -62, l[0], l[1]); c.stroke(); } L.forEach(l => berryLeaf(c, ...l));
      // 토분: 배가 부르고 옆구멍이 둘
      const body = () => { c.beginPath(); c.moveTo(-17, -45); c.bezierCurveTo(-19, -38, -25, -34, -25, -23); c.bezierCurveTo(-25, -10, -18, -5, -15.5, 0); c.lineTo(15.5, 0); c.bezierCurveTo(18, -5, 25, -10, 25, -23); c.bezierCurveTo(25, -34, 19, -38, 17, -45); c.closePath(); };
      c.fillStyle = '#8a4a2c'; c.beginPath(); c.ellipse(0, 0.6, 21, 5, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, -20, 0, 20, 0, ['#f0a57c', '#cf7449', '#96482c']); c.beginPath(); c.ellipse(0, -1.2, 20, 4.4, 0, 0, TAU); c.fill(); c.strokeStyle = '#6a3018'; c.lineWidth = 1.4; c.stroke();
      body(); c.fillStyle = lg(c, -25, 0, 25, 0, ['#f6b48c', '#e58a5c', '#c9683f', '#93452b']); c.fill(); c.save(); c.clip();
      c.fillStyle = 'rgba(255,238,214,0.45)'; c.beginPath(); c.ellipse(-14, -27, 4, 11, 0.12, 0, TAU); c.fill(); c.strokeStyle = 'rgba(122,54,28,0.4)'; c.lineWidth = 1; for (const Y of [-38.5, -8]) { c.beginPath(); c.ellipse(0, Y - 3, 26, 4.6, 0, 0.1, Math.PI - 0.1); c.stroke(); }
      const R = rnd(11); for (let i = 0; i < 46; i++) { c.fillStyle = i % 2 ? 'rgba(255,232,206,0.3)' : 'rgba(110,46,22,0.22)'; c.beginPath(); c.arc(-24 + R() * 48, -44 + R() * 44, 0.3 + R() * 0.6, 0, TAU); c.fill(); } c.restore(); body(); c.strokeStyle = '#6a3018'; c.lineWidth = 1.8; c.stroke();
      rr(c, -20.5, -50, 41, 7.4, 3); c.fillStyle = lg(c, -20, 0, 20, 0, ['#ffc49c', '#ea9365', '#a9542f']); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,245,225,0.55)'; c.fillRect(-17, -48.6, 24, 1.5);
      for (const [X, Y, s, sx] of [[-15.5, -27, 0.95, 1], [6.5, -15.5, 1.12, 1], [22.5, -28.5, 0.86, 0.6]]) { // 구멍 셋을 엇갈리게(둘이 나란하면 눈처럼 보인다). 오른쪽 것은 옆으로 돌아가 좁음
        c.save(); c.translate(X * (1 - sx), 0); c.scale(sx, 1);  c.fillStyle = '#4a2414'; c.beginPath(); c.ellipse(X, Y, 7 * s, 4 * s, 0, 0, TAU); c.fill(); c.strokeStyle = '#6a3018'; c.lineWidth = 1.3; c.stroke(); c.strokeStyle = '#ffbf96'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(X, Y + 0.7, 6.8 * s, 3.9 * s, 0, 0.2, Math.PI - 0.2); c.stroke(); c.strokeStyle = '#6a3018'; c.lineWidth = 1; c.beginPath(); c.ellipse(X, Y + 1.9, 7 * s, 4 * s, 0, 0.15, Math.PI - 0.15); c.stroke(); berryLeaf(c, X - 3, Y - 1, -2.55, 0.52, 0.35); berryLeaf(c, X + 3, Y - 1.4, -0.7, 0.56, 0.2); c.restore(); }
    });
    const front = bake('berryF', 96, 120, 46, 106, c => {
      const L = [[-25, -56, 2.8, 1.02, 0.3], [26, -57, 0.35, 1.05, 0.3], [-9, -66, -2, 1.12, 0.25], [11, -67, -1.05, 1.1, 0.15], [-18, -52, 2.35, 0.98, 0.05], [17, -53, 0.8, 1, 0], [1, -57, -1.6, 1.12, 0], [-31, -47, 2.7, 0.72, 0.1], [34, -48, 0.45, 0.74, 0.1], [0, -50, 1.5, 0.7, 0.05]];
      c.strokeStyle = '#6aa84e'; c.lineWidth = 1.5; for (const l of L) { c.beginPath(); c.moveTo(l[0] * 0.25, -47); c.quadraticCurveTo(l[0] * 0.7, l[1] - 6, l[0], l[1]); c.stroke(); } L.forEach(l => berryLeaf(c, ...l));
      berryFlower(c, -20, -68, 5); berryFlower(c, 21, -72, 5.4); berryFlower(c, 6, -80, 4.4); berryFlower(c, -4, -55, 4.6);
      // 물뿌리개
      c.save(); c.translate(-31, 1); c.strokeStyle = '#8c3550'; c.lineWidth = 4.2; c.beginPath(); c.moveTo(8, -6); c.quadraticCurveTo(14, -8, 17, -15); c.stroke(); c.strokeStyle = '#ff9db6'; c.lineWidth = 2; c.stroke(); c.save(); c.translate(17.6, -16.4); c.rotate(0.55); c.fillStyle = '#ffc2d1'; c.beginPath(); c.ellipse(0, 0, 4, 1.9, 0, 0, TAU); c.fill(); c.strokeStyle = '#8c3550'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#8c3550'; for (const q of [-2, 0, 2]) { c.beginPath(); c.arc(q, 0, 0.45, 0, TAU); c.fill(); } c.restore();
      c.strokeStyle = '#8c3550'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-7, -13); c.bezierCurveTo(-9, -25, 7, -25, 6, -13); c.stroke(); c.strokeStyle = '#ffb3c6'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(-9, -13); c.lineTo(8, -13); c.quadraticCurveTo(10, -5, 9, -1); c.quadraticCurveTo(0, 1.8, -10, -1); c.quadraticCurveTo(-11, -6, -9, -13); c.closePath(); c.fillStyle = lg(c, -10, 0, 10, 0, ['#ffc9d7', '#ff8fae', '#d95f86']); c.fill(); c.strokeStyle = '#8c3550'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#7a2a44'; c.beginPath(); c.ellipse(-0.5, -13, 8.4, 2.1, 0, 0, TAU); c.fill(); c.strokeStyle = '#ffd3de'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-6, -7, 1.2, 3.4, 0.08, 0, TAU); c.fill(); heart(c, 1.4, -6.4, 2.4, '#fff4f7'); c.restore();
    });
    floorSh(c, 0, 0, 38, 7, 0.34); put(c, back, 0, 0); put(c, front, 0, 0);
    HANG.forEach(([X, Y, r, k, len], i) => { const sw = Math.sin(t * 1.25 + i * 1.7) * 0.075; c.save(); c.translate(X, Y - len); c.rotate(sw); c.strokeStyle = '#7fb55c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, len + 1); c.stroke(); put(c, bake('bf' + r + k, r * 3.4, r * 3.2, r * 1.7, r * 0.6, c => berryFruit(c, r, k)), 0, len); c.restore(); });
    const q = (t % 17) / 17; if (q < 0.62) { // 나비: 날아와서 꽃에 앉았다 감
      const e = q / 0.62, land = e > 0.34 && e < 0.68, f = land ? 1 : e <= 0.34 ? e / 0.34 : 1 - (e - 0.68) / 0.32, w = f * f * (3 - 2 * f), bx = 21 + (1 - w) * (e < 0.5 ? -70 : 46) + (land ? 0 : Math.sin(t * 3.1) * 5), by = -75 - (1 - w) * (e < 0.5 ? 34 : 62) + (land ? 0 : Math.sin(t * 4.3) * 4), fl = land ? 0.55 + 0.4 * Math.sin(t * 2.4) : Math.abs(Math.sin(t * 13));
      c.save(); c.globalAlpha = Math.min(1, e * 8, (1 - e) * 8); c.translate(bx, by); c.rotate(-0.25 + (land ? 0 : Math.sin(t * 3) * 0.2)); for (const sx of [-1, 1]) { c.save(); c.scale(sx * (0.25 + 0.75 * fl), 1); c.fillStyle = '#fff3b0'; c.strokeStyle = '#b7791c'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(3, -8, 10, -7, 8.6, -1.6); c.quadraticCurveTo(7, 1, 0, 0.6); c.fill(); c.stroke(); c.fillStyle = '#ffd86a'; c.beginPath(); c.moveTo(0, 0.6); c.bezierCurveTo(6, 0.6, 7.4, 5, 4, 6.2); c.quadraticCurveTo(1.4, 6, 0, 0.8); c.fill(); c.stroke(); c.restore(); } c.strokeStyle = '#5a3a18'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, -2.4); c.lineTo(0, 3.6); c.stroke(); c.restore();
    }
  }
  return potBerry;
};

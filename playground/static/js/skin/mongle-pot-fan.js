/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 몽글숲 화분 자리 소품(고른 사람만 받음, mongle-art.js A.pot). (0, 0) = 바닥 가운데, t = 시간(초), nt = 밤
(window.NRS = window.NRS || {})['mongle-pot-fan'] = K => {
  const { rr, mix, star, TAU, bake, put, lg, rg, floorSh } = K;
  // 선풍기와 수박: 옛날식 둥근 선풍기(날개·고개·끈이 움직임) + 나무 쟁반의 수박
  function potFan(c, t) {
    const X = 9, HY = -95, turn = Math.sin(t * 0.55) * 0.62, cs = Math.cos(turn), hx = X + Math.sin(turn) * 7;
    const base = bake('fanB', 90, 112, 40, 104, c => {
      c.translate(9, 0); c.fillStyle = '#3f6f8c'; c.beginPath(); c.ellipse(0, -3, 23, 7.4, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, -23, 0, 23, 0, ['#cdeefb', '#8fd0ea', '#4f97bd']); c.beginPath(); c.ellipse(0, -6, 23, 7.2, 0, 0, TAU); c.fill(); c.strokeStyle = '#2f5870'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.ellipse(0, -8.4, 14, 4.4, 0, 0, TAU); c.fillStyle = lg(c, -14, 0, 14, 0, ['#eafaff', '#a9dcf0', '#6db0d0']); c.fill(); c.lineWidth = 1.1; c.stroke();
      [['#ff8a7a', -11.4], ['#fff6df', -6.2], ['#fff6df', -1], ['#fff6df', 4.2]].forEach(([q, x]) => { rr(c, x, -5.2, 4, 3.4, 1.2); c.fillStyle = q; c.fill(); c.strokeStyle = '#2f5870'; c.lineWidth = 0.8; c.stroke(); });
      c.strokeStyle = '#2f5870'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -72); c.stroke(); c.lineCap = 'butt'; c.strokeStyle = lg(c, -4, 0, 4, 0, ['#e8f9ff', '#9fd6ee', '#5b9fc2']); c.lineWidth = 5.2; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -74); c.stroke(); rr(c, -5, -46, 10, 6, 2); c.fillStyle = '#fff3dc'; c.fill(); c.strokeStyle = '#2f5870'; c.lineWidth = 1.1; c.stroke();
    });
    const tray = bake('fanT', 70, 50, 35, 40, c => { // 쟁반 + 수박 두 조각
      c.fillStyle = 'rgba(50,22,12,0.32)'; c.beginPath(); c.ellipse(1, 2.6, 27, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#7a4424'; c.beginPath(); c.ellipse(0, 0.6, 26, 6.4, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, -26, 0, 26, 0, ['#f3c58c', '#d99a5c', '#a86a38']); c.beginPath(); c.ellipse(0, -1.4, 26, 6.2, 0, 0, TAU); c.fill(); c.strokeStyle = '#5f3218'; c.lineWidth = 1.4; c.stroke(); c.strokeStyle = 'rgba(110,60,26,0.45)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -1.6, 20.5, 4.4, 0, 0, TAU); c.stroke();
      const slice = (x, y, a, s) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
        const wedge = (r, k) => { c.beginPath(); c.moveTo(-r * 0.86, 0); c.quadraticCurveTo(0, r * 0.42 * k, r * 0.86, 0); c.lineTo(1.4, -r * 1.36); c.quadraticCurveTo(0, -r * 1.48, -1.4, -r * 1.36); c.closePath(); };
        c.save(); c.translate(3, 0.6); wedge(15, 1); c.fillStyle = '#1d5a34'; c.fill(); c.strokeStyle = '#123c22'; c.lineWidth = 1.4; c.stroke(); c.restore(); // 두께(옆면 껍질)
        c.save(); wedge(15, 1); c.clip(); c.fillStyle = '#2f8f4c'; c.fillRect(-20, -30, 40, 50); c.save(); c.translate(0, -2.6); wedge(16, 1); c.fillStyle = '#f4ffdc'; c.fill(); c.restore(); c.save(); c.translate(0, -5.2); wedge(16.6, 1); c.fillStyle = lg(c, 0, -22, 0, 4, ['#ff5c62', '#f23a4c', '#ff8a80']); c.fill(); c.restore();
        c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.moveTo(-1, -19); c.lineTo(-9, -5); c.lineTo(-6, -5); c.closePath(); c.fill(); c.fillStyle = '#34141c'; for (const [sx, sy, q] of [[-3.4, -9.6, 0.2], [3, -10.6, -0.2], [0, -14.6, 0], [-7, -4.8, 0.3], [0.2, -5.4, 0], [6.6, -5, -0.3]]) { c.save(); c.translate(sx, sy); c.rotate(q); c.beginPath(); c.ellipse(0, 0, 0.8, 1.45, 0, 0, TAU); c.fill(); c.restore(); } c.restore();
        wedge(15, 1); c.strokeStyle = '#7a1428'; c.lineWidth = 1.3; c.stroke(); c.restore(); };
      slice(10, -5, 0.2, 0.96); slice(-9, -3.4, -0.12, 1.12);
      c.fillStyle = '#34141c'; for (const [x, y] of [[1, 0.4], [4.4, 1.6], [19, 0.2]]) { c.beginPath(); c.ellipse(x, y, 1.3, 0.8, 0.4, 0, TAU); c.fill(); }
    });
    const cageB = bake('fanCB', 66, 66, 33, 33, c => { c.strokeStyle = 'rgba(47,88,112,0.55)'; c.lineWidth = 0.9; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); c.stroke(); } c.fillStyle = 'rgba(214,241,250,0.3)'; c.beginPath(); c.arc(0, 0, 28.4, 0, TAU); c.fill(); });
    const blade = bake('fanBl', 60, 60, 30, 30, c => { for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); c.beginPath(); c.moveTo(2, -3); c.bezierCurveTo(4, -16, 12, -27, 20, -20); c.bezierCurveTo(25, -14, 16, -4, 4, 1); c.closePath(); c.fillStyle = lg(c, 4, -22, 20, -8, ['#e9fbff', '#86cfe9', '#4fa3c9']); c.fill(); c.strokeStyle = '#2f6d8c'; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, -8); c.quadraticCurveTo(10, -18, 16, -20); c.stroke(); c.restore(); } });
    const cageF = bake('fanCF', 66, 66, 33, 33, c => { c.strokeStyle = 'rgba(240,252,255,0.85)'; c.lineWidth = 0.85; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); c.quadraticCurveTo(Math.cos(a + 0.16) * 18, Math.sin(a + 0.16) * 18, Math.cos(a) * 28.6, Math.sin(a) * 28.6); c.stroke(); } c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke(); c.strokeStyle = '#2f5870'; c.lineWidth = 4.2; c.beginPath(); c.arc(0, 0, 29.2, 0, TAU); c.stroke(); c.strokeStyle = lg(c, -29, -29, 29, 29, ['#f2fcff', '#a6dcf0', '#5fa8c8']); c.lineWidth = 2.4; c.stroke();
      c.fillStyle = rg(c, -2.4, -3, 10, ['#ffffff', '#ffe9c2', '#e2b06a']); c.beginPath(); c.arc(0, 0, 7.4, 0, TAU); c.fill(); c.strokeStyle = '#2f5870'; c.lineWidth = 1.3; c.stroke(); star(c, 0, 0.2, 4, '#ff8a7a'); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 24.6, 3.5, 4.4); c.stroke(); });
    floorSh(c, X, -1, 36, 7, 0.32); put(c, base, 0, 0);
    c.save(); c.translate(hx, HY + 3); c.scale(0.55 + 0.45 * cs, 1); c.fillStyle = '#5b9fc2'; c.strokeStyle = '#2f5870'; c.lineWidth = 1.5; rr(c, -7 - Math.sin(turn) * 12, -9, 14, 18, 6); c.fill(); c.stroke(); c.restore(); // 뒤 통(모터)
    c.save(); c.translate(hx, HY); c.transform(0.74 + 0.26 * cs, Math.sin(turn) * 0.05, 0, 1, 0, 0); put(c, cageB, 0, 0); c.save(); c.globalAlpha = 0.4; c.fillStyle = '#a9e0f2'; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill(); c.restore(); for (let i = 0; i < 3; i++) { c.save(); c.globalAlpha = [0.95, 0.3, 0.16][i]; put(c, blade, 0, 0, 1, t * 9 - i * 0.24); c.restore(); } put(c, cageF, 0, 0);
    // 바람에 날리는 리본 둘: 고개가 향한 쪽으로 길게, 정면을 볼 때는 앞으로 짧게
    const dir = Math.sin(turn) / 0.58; for (const [q, dk, x, ph, L] of [['#ff7f8f', '#a8324c', -5, 0, 1], ['#ffd257', '#a86a14', 5, 1.9, 0.84]]) {
      const A = [], B = [], n = 16, ex = dir * 31 * L, ey = (19 - 7 * Math.abs(dir)) * L, l = Math.hypot(ex, ey), nx = -ey / l, ny = ex / l, at = k => { const w = Math.sin(t * 8.4 - k * 5.4 + ph) * 3.6 * Math.pow(k, 0.8); return [x + ex * k + nx * w, 9 + ey * k + ny * w + 3 * k * k]; };
      for (let i = 0; i <= n; i++) { const k = i / n, p = at(k), g = at(Math.min(1, k + 0.04)), b = at(Math.max(0, k - 0.04)), dx = g[0] - b[0], dy = g[1] - b[1], m = Math.hypot(dx, dy) || 1, w = (1.5 + 1.3 * k) * (0.72 + 0.28 * Math.cos(k * 5 - t * 6 + ph)); A.push([p[0] - dy / m * w, p[1] + dx / m * w]); B.unshift([p[0] + dy / m * w, p[1] - dx / m * w]); }
      const e = at(0.88); c.beginPath(); for (const p of [...A, e, ...B]) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = lg(c, x, 9, x + ex, 9 + ey, [mix(q, dk, 0.3), q, mix(q, '#ffffff', 0.25)]); c.fill(); c.lineJoin = 'round'; c.strokeStyle = dk; c.lineWidth = 1; c.stroke(); c.fillStyle = q; c.beginPath(); c.arc(x, 9, 2.4, 0, TAU); c.fill(); c.stroke(); // 끝은 제비꼬리, 매듭
    }
    c.restore();
    put(c, tray, -12, -1);
  }
  return potFan;
};

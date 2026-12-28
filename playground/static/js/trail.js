/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 꼬리 효과(상점 '꼬리 효과' 꾸미기: 반짝이·하트·별가루·무지개). 통통 네온런·별빛 요격대·네온 생존자·하늘 탑이 같이 쓴다.
// Bonus.trail() 이 산 사람에게만 불러온다. 겉모습만이고 점수·판정과 무관하다. 조각은 한 번 그려 두고 복사만 한다.
(function () {
  'use strict';
  const TAU = Math.PI * 2, S = {}, rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const pic = (id, f) => { if (S[id]) return S[id]; const c = document.createElement('canvas'); c.width = c.height = 104; const g = c.getContext('2d'); g.translate(52, 52); g.lineJoin = g.lineCap = 'round'; f(g); return (S[id] = c); };
  const rad = (g, x, y, r, s, fx, fy) => { const q = g.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, 0, x, y, r); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
  const lin = (g, a, b, c, d, s) => { const q = g.createLinearGradient(a, b, c, d); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
  const HEARTS = [['#ffd3e4', '#ff5fa0', '#c01862', 'rgba(255,95,160,'], ['#ffe6f4', '#ff93cf', '#d94aa0', 'rgba(255,140,205,'], ['#f3dcff', '#c98aff', '#7c3fd6', 'rgba(190,130,255,']];
  const STARS = [['#fffbe0', '#ffd94a', '#f08a12', 'rgba(255,205,80,'], ['#ffffff', '#ffe9a6', '#e0a53a', 'rgba(255,235,170,'], ['#fff0dc', '#ffb46a', '#e0602a', 'rgba(255,160,90,']];
  const SPARKS = [['#ffffff', 'rgba(255,240,190,'], ['#fff2b8', 'rgba(255,205,90,'], ['#d8fbff', 'rgba(110,225,255,']];
  const halo = (g, k, r, a) => { g.fillStyle = rad(g, 0, 0, r, [k + a + ')', k + a * .34 + ')', k + '0)']); g.fillRect(-52, -52, 104, 104); };
  const heart = i => pic('h' + i, g => { const [a, b, c, k] = HEARTS[i]; halo(g, k, 50, .55);
    const p = () => { g.beginPath(); g.moveTo(0, 32); g.bezierCurveTo(-48, 2, -36, -34, -16, -31); g.bezierCurveTo(-7, -30, -1, -24, 0, -16); g.bezierCurveTo(1, -24, 7, -30, 16, -31); g.bezierCurveTo(36, -34, 48, 2, 0, 32); g.closePath(); };
    p(); g.strokeStyle = '#4a0a34'; g.lineWidth = 6.5; g.stroke(); g.fillStyle = rad(g, 0, 0, 46, [a, b, c], -12, -16); g.fill(); g.save(); p(); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-6, -26, 34, 18, -.3, 0, TAU); g.fill(); g.restore();
    p(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-15, -17, 6.6, 4, -.7, 0, TAU); g.fill(); g.beginPath(); g.arc(-22.5, -7.6, 1.9, 0, TAU); g.fill(); });
  const star = i => pic('s' + i, g => { const [a, b, c, k] = STARS[i]; halo(g, k, 50, .6);
    const p = r => { g.beginPath(); for (let n = 0; n <= 10; n++) { const q = -Math.PI / 2 + n * Math.PI / 5, v = n % 2 ? r * .56 : r; g.lineTo(Math.cos(q) * v, Math.sin(q) * v); } g.closePath(); };
    p(29); g.strokeStyle = '#5a2a04'; g.lineWidth = 12; g.stroke(); g.strokeStyle = lin(g, -16, -30, 16, 30, [a, b, c]); g.lineWidth = 7; g.stroke(); g.fillStyle = lin(g, -16, -30, 16, 30, [a, b, c]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 0); g.lineTo(-27, -9); g.lineTo(-9, -13); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-8.6, -12, 6, 3, -.7, 0, TAU); g.fill(); });
  const spark = i => pic('p' + i, g => { const [a, k] = SPARKS[i]; halo(g, k, 34, .7); g.fillStyle = a; for (const [r, w, q] of [[46, 5, 0], [21, 4, Math.PI / 4]]) { g.save(); g.rotate(q); g.beginPath(); for (let n = 0; n < 4; n++) { const t = n * Math.PI / 2; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); g.quadraticCurveTo(0, 0, Math.cos(t + Math.PI / 2) * r, Math.sin(t + Math.PI / 2) * r); } g.closePath(); g.fill(); g.restore(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill(); });
  const dust = i => pic('d' + i, g => halo(g, ['rgba(255,250,225,', 'rgba(255,190,225,', 'rgba(255,214,110,', 'rgba(170,235,255,'][i], 30, 1));
  const put = (c, s, X, Y, z, a, r) => { if (a <= .02 || z < 1) return; c.globalAlpha = Math.min(1, a); if (r) { c.save(); c.translate(X, Y); c.rotate(r); c.drawImage(s, -z, -z, z * 2, z * 2); c.restore(); } else c.drawImage(s, X - z, Y - z, z * 2, z * 2); };
  // 지나온 길을 부드러운 띠로(off = 가운데에서 옆으로 밀기, 물결 포함)
  const RB = ['255,84,104', '255,160,52', '255,226,74', '66,222,132', '64,176,255', '176,112,255'];
  function path(c, P, N, off, r, T) { const n = P.length, at = i => { const a = (i + 1) / n, w = Math.sin(T * 9 + i * .85) * r * .15 * (1.15 - a), o = off * (.62 + .38 * a) + w; return [P[i][0] + N[i][0] * o, P[i][1] + N[i][1] * o]; }; let q = at(0); c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 1; i < n; i++) { const p = at(i); c.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); q = p; } c.lineTo(q[0], q[1]); }
  function taper(c, P, N, hw, T, r) { const n = P.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = (i + 1) / n, w = Math.sin(T * 9 + i * .85) * r * .12 * (1.1 - a), h = hw * Math.pow(a, .85), [x, y] = P[i], [u, v] = N[i]; L.push([x + u * (w + h), y + v * (w + h)]); R.push([x + u * (w - h), y + v * (w - h)]); }
    const side = (Q, go) => { let q = Q[0]; go ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); for (let i = 1; i < n; i++) { const p = Q[i]; c.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); q = p; } c.lineTo(q[0], q[1]); };
    c.beginPath(); side(L, 0); const e = P[n - 1], d = [e[0] - P[n - 2][0], e[1] - P[n - 2][1]], l = Math.hypot(d[0], d[1]) || 1; c.quadraticCurveTo(e[0] + d[0] / l * hw * 1.4, e[1] + d[1] / l * hw * 1.4, R[n - 1][0], R[n - 1][1]); side(R.reverse(), 1); c.closePath(); }
  function normals(P) { return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }); }
  const span = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
  // c 캔버스, kind 효과, P 지나온 점(오래된 것부터 [X,Y]), r 주인공 반지름, T 초, id0 첫 점의 번호(점이 밀려도 조각 모양이 안 바뀌게)
  function NRTrail(c, kind, P, r, T, id0) {
    const n = P.length; if (!n) return; c.save(); const L = n > 2 ? span(P) : 0;
    if (kind === 'rainbow') {
      if (L > r * .8) { const N = normals(P), A = P[0], B = P[n - 1], far = Math.hypot(B[0] - A[0], B[1] - A[1]) > L * .35, w = r * .29; c.lineCap = 'butt'; c.lineJoin = 'round';
        const grd = (k, a) => { if (!far) return `rgba(${k},${a * .7})`; const g = c.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(.35, `rgba(${k},${a * .62})`); g.addColorStop(1, `rgba(${k},${a})`); return g; };
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const [m, a] of [[7.2, .07], [8.6, .055], [10.2, .04], [12, .027], [14, .016]]) { path(c, P, N, 0, r, T); c.strokeStyle = grd('140,110,255', a); c.lineWidth = w * m; c.stroke(); } c.lineCap = 'butt'; c.globalCompositeOperation = 'source-over';
        RB.forEach((k, i) => { path(c, P, N, (i - 2.5) * w, r, T); c.strokeStyle = grd(k, .95); c.lineWidth = w * 1.16; c.stroke(); }); path(c, P, N, -1.9 * w, r, T); c.strokeStyle = grd('255,255,255', .5); c.lineWidth = w * .3; c.stroke(); }
      for (let i = 0; i < n; i++) { const id = id0 + i, a = (i + 1) / n; if (id % 3) continue; const q = Math.max(0, Math.sin(T * 7 + id * 1.9)); put(c, spark(id % 2 ? 0 : 2), P[i][0] + (rnd(id, 1) - .5) * r * 2.4, P[i][1] + (rnd(id, 2) - .5) * r * 2.4, r * (.3 + .5 * rnd(id, 3)) * (.4 + q), a * q * 1.2); }
    } else if (kind === 'heart') {
      for (let i = 0; i < n; i++) { const id = id0 + i, a = (i + 1) / n, u = 1 - a, h = rnd(id, 1), big = id % 2 === 0, X = P[i][0] + (h - .5) * r * (.7 + u * 1.5) + Math.sin(T * 4 + id) * r * .16, Y = P[i][1] + (rnd(id, 2) - .5) * r * .8 - u * u * r * 1.3;
        if (!big) { put(c, dust(1), X, Y, r * .5, a * .9); put(c, heart((id >> 1) % 3), X - r * .3, Y + r * .24, r * (.34 + .2 * h), Math.min(1, a * 1.7), Math.sin(T * 5 + id) * .5); continue; }
        put(c, heart((id >> 1) % 3), X, Y, r * (.7 + .36 * h) * (.5 + .5 * Math.min(1, a * 1.7)) * (1 + .1 * Math.sin(T * 10 + id * 1.3)), Math.min(1, a * 1.9), Math.sin(T * 3 + id * 1.7) * .34); }
    } else if (kind === 'star') {
      if (L > r * .8) { const N = normals(P), A = P[0], B = P[n - 1]; c.globalCompositeOperation = 'lighter';
        for (const [w, k, a] of [[1.15, '255,120,30', .07], [.95, '255,130,34', .08], [.77, '255,150,44', .1], [.6, '255,176,60', .13], [.44, '255,204,96', .2], [.3, '255,226,140', .3], [.17, '255,250,226', .75]]) { const g = c.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(.5, `rgba(${k},${a * .7})`); g.addColorStop(1, `rgba(${k},${a})`); taper(c, P, N, r * w, T, r); c.fillStyle = g; c.fill(); } c.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < n; i++) { const id = id0 + i, a = (i + 1) / n, u = 1 - a, h = rnd(id, 1), X = P[i][0] + (h - .5) * r * (1 + u * 2.2), Y = P[i][1] + (rnd(id, 2) - .5) * r * (1.3 + u) + u * u * r * .9;
        for (let k = 0; k < 3; k++) put(c, dust(k === 1 ? 0 : 2), P[i][0] + (rnd(id, 4 + k) - .5) * r * (1.4 + u * 2.4), P[i][1] + (rnd(id, 7 + k) - .5) * r * (1.4 + u * 1.6) + u * u * r * 1.4, r * (.13 + .17 * rnd(id, 10 + k)), a * 1.4);
        if (id % 2 === 0) put(c, star((id >> 1) % 3), X, Y, r * (.62 + .42 * h) * (.45 + .55 * Math.min(1, a * 1.5)), Math.min(1, a * 1.9), T * (h > .5 ? 2.4 : -2.1) + id); }
    } else {
      for (let i = 0; i < n; i++) { const id = id0 + i, a = (i + 1) / n, u = 1 - a, h = rnd(id, 1), q = .5 + .5 * Math.sin(T * 9 + id * 2.1);
        for (let k = 0; k < 3; k++) put(c, dust(k % 2 ? 0 : 3), P[i][0] + (rnd(id, 5 + k) - .5) * r * (1.6 + u * 1.8), P[i][1] + (rnd(id, 8 + k) - .5) * r * (1.8 + u * 1.2), r * (.13 + .17 * rnd(id, 11 + k)), a * 1.4);
        for (let k = 0; k < 2; k++) { const q2 = k ? 1 - q : q, big = k ? .5 : 1; put(c, spark((id + k) % 3), P[i][0] + (rnd(id, 14 + k) - .5) * r * (1.4 + u * 1.7), P[i][1] + (rnd(id, 16 + k) - .5) * r * (1.9 + u * 1.2), r * (.75 + .6 * rnd(id, 3 + k)) * big * (.3 + .8 * q2) * (.6 + .4 * a), Math.min(1, a * 1.8), (h - .5) * .5); } }
    }
    c.restore();
  }
  const rain = i => pic('r' + i, g => { const k = RB[i]; halo(g, `rgba(${k},`, 48, .75); g.beginPath(); for (let n = 0; n < 4; n++) { const t = n * Math.PI / 2, q = t + Math.PI / 2; if (!n) g.moveTo(34, 0); g.quadraticCurveTo(Math.cos(t + Math.PI / 4) * 13, Math.sin(t + Math.PI / 4) * 13, Math.cos(q) * 34, Math.sin(q) * 34); } g.closePath(); g.fillStyle = `rgb(${k})`; g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-3, -4, 4.6, 0, TAU); g.fill(); });
  // 조각 하나(하늘 탑이 층을 놓을 때 튀는 조각). z = 반지름
  NRTrail.bit = (c, kind, X, Y, z, i, r) => { const a = c.globalAlpha; put(c, kind === 'heart' ? heart(i % 3) : kind === 'star' ? star(i % 3) : kind === 'rainbow' ? rain(i % 6) : spark(i % 3), X, Y, z, a, r); c.globalAlpha = a; };
  window.NRTrail = NRTrail;
})();

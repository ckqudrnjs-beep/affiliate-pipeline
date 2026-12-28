/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 오늘의 숫자 퍼즐 타일 테마 그림(상점 꾸미기: 사탕·나무·분필·황금·바다·눈꽃). 테마를 고른 사람에게만 불러온다.
// 배경은 캔버스 한 장, 타일·연산 버튼·목표 간판은 한 번 그려 그림 주소로 넣는다. 숫자는 진짜 글자 그대로라 규칙·점수·읽어 주기와 무관하다.
(function () {
  'use strict';
  const TAU = Math.PI * 2, DPR = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
  const sr = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const mk = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
  const st = (q, s) => { s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
  const lin = (g, a, b, c, d, s) => st(g.createLinearGradient(a, b, c, d), s), rad = (g, x, y, r, s, fx, fy) => st(g.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, 0, x, y, r), s);
  const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, oval = (g, x, y, a, b, q) => { g.beginPath(); g.ellipse(x, y, a, b, q || 0, 0, TAU); };
  const inside = (g, path, f) => { g.save(); path(); g.clip(); f(); g.restore(); };
  // 안쪽 가장자리 빛(왼쪽 위)과 그늘(오른쪽 아래): 오려 둔 자리 안에서 굵은 선을 살짝 밀어 긋는다
  const bevel = (g, path, w, li, dk) => inside(g, path, () => { g.lineWidth = w * 2; g.save(); g.translate(w * .5, w * .6); path(); g.strokeStyle = li; g.stroke(); g.restore(); g.save(); g.translate(-w * .5, -w * .6); path(); g.strokeStyle = dk; g.stroke(); g.restore(); });
  const specks = (g, w, h, n, f, s) => { for (let i = 0; i < n; i++) f(sr(i + s) * w, sr(i * 1.7 + s + 31) * h, sr(i * 2.3 + s + 77), i); };
  // 나뭇결: 옹이를 비켜 흐르는 가는 줄
  function grain(g, x, y, w, h, s, dk, li, knot) {
    const kx = x + w * (.25 + .5 * sr(s + 3)), ky = y + h * (.3 + .4 * sr(s + 5)), kr = knot ? h * .12 : 0;
    for (let i = 0, n = Math.max(7, Math.round(h / 3.1)); i < n; i++) {
      const y0 = y + (i + sr(s + i)) * h / n, a = .1 + .22 * sr(s + i * 3), ph = sr(s) * 9; g.beginPath();
      for (let k = 0; k <= 18; k++) { const X = x + w * k / 18; let Y = y0 + Math.sin(X * .021 + ph + i * .13) * h * .035 + Math.sin(X * .06 + i) * .6; if (kr) { const dx = (X - kx) / (kr * 2.6), d = Y - ky, e = Math.exp(-dx * dx); Y += (d >= 0 ? 1 : -1) * e * kr * Math.exp(-Math.abs(d) / (kr * 1.7)); } k ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.strokeStyle = i % 4 === 1 ? li : dk; g.globalAlpha = a; g.lineWidth = .5 + 1.1 * sr(s + i * 7); g.stroke();
    }
    g.globalAlpha = 1; if (kr) { oval(g, kx, ky, kr * 1.15, kr * .72); g.fillStyle = rad(g, kx, ky, kr * 1.15, [dk, dk, 'rgba(80,40,10,0)']); g.globalAlpha = .55; g.fill(); g.globalAlpha = .5; g.strokeStyle = dk; g.lineWidth = .8; for (const q of [.4, .75]) { oval(g, kx, ky, kr * q * 1.1, kr * q * .66); g.stroke(); } g.globalAlpha = 1; }
  }
  function flake(g, r, k, col, lw) { g.save(); g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke(); g.lineWidth = lw * .8; g.beginPath(); const B = [[[.38, .24], [.62, .2], [.82, .12]], [[.5, .3], [.78, .17]], [[.3, .16], [.52, .3], [.74, .22]], [[.44, .2], [.66, .32]]][k % 4]; for (const [p, q] of B) for (const s of [-1, 1]) { g.moveTo(0, -r * p); g.lineTo(s * r * q, -r * (p + q * .72)); } g.stroke(); if (k % 2) { g.beginPath(); g.arc(0, -r * .98, lw * .95, 0, TAU); g.fillStyle = col; g.fill(); } g.restore(); } g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52; g.lineTo(Math.cos(a) * r * .17, Math.sin(a) * r * .17); } g.closePath(); g.lineWidth = lw * .7; g.stroke(); g.restore(); }
  const FLOOR = 40; // 아래쪽 장식 띠 높이(css 픽셀)

  const TH = {
    /* ───────── 나무 블록: 창가 작업대 위에 놓인 색칠한 장난감 나무 블록 ───────── */
    wood: {
      css: `--nd:#5a2f12;--ng:#ffd98f;--nox:#ffe8c4;--sg:#5a2a0c`, digit: ['#c23323', '#2566ad', '#2c7d3b', '#a86a00'], ds: '0 1px 0 #fff3d8,0 -1px 0 #0002',
      bg(g, w, h) {
        const n = Math.max(5, Math.round(h / 86)), ph = h / n; for (let i = 0; i < n; i++) { const c = ['#8a5a30', '#7d4f28', '#96653a', '#84542b', '#8f5e34'][i % 5]; g.fillStyle = c; g.fillRect(0, i * ph, w, ph); inside(g, () => { g.beginPath(); g.rect(0, i * ph, w, ph); }, () => grain(g, 0, i * ph, w, ph, i * 17 + 3, '#3d2009', '#c9955c', i % 2 === 0)); const y = i * ph; g.fillStyle = 'rgba(30,12,2,.62)'; g.fillRect(0, y - 1, w, 2.2); g.fillStyle = 'rgba(255,220,170,.2)'; g.fillRect(0, y + 1.2, w, 1); for (const X of [9 + sr(i) * 16, w - 12 - sr(i + 4) * 18]) { disc(g, X, y + ph * .5, 2.3); g.fillStyle = '#3a2410'; g.fill(); disc(g, X - .6, y + ph * .5 - .7, .9); g.fillStyle = '#d9b487'; g.fill(); } }
        // 창으로 든 햇빛(창살 그림자가 진 네모 넷)
        const [c, q] = mk(w / 4, h / 4, 1); q.save(); q.translate(w * .148, h * .004); q.transform(1, .05, -.34, 1, 0, 0); const bw = w * .047, bh = h * .047; for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { q.fillStyle = `rgba(255,232,186,${.8 - .17 * k})`; q.fillRect(i * (bw + 2.6), k * (bh + 2.8), bw, bh); } q.restore(); g.save(); g.globalCompositeOperation = 'soft-light'; g.filter = 'blur(5px)'; g.drawImage(c, 0, 0, w, h); g.restore();
        g.fillStyle = rad(g, w * .5, h * .36, Math.max(w, h) * .78, ['rgba(20,8,0,0)', 'rgba(20,8,0,.12)', 'rgba(20,8,0,.62)']); g.fillRect(0, 0, w, h);
        // 아래: 대팻밥, 연필, 자
        const y = h - 15; g.save(); g.translate(h < 420 ? w * .185 : w - 118, y - 1); g.rotate(-.05); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-2, 6, 108, 7); g.fillStyle = lin(g, 0, -6, 0, 8, ['#ffd56a', '#f3b02a', '#c77f12']); g.fillRect(0, -6, 84, 13); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, -3.4, 84, 2.4); g.fillStyle = '#c9ced8'; g.fillRect(-7, -6, 8, 13); g.fillStyle = '#ef7a8a'; rr(g, -17, -6, 11, 13, 4); g.fill(); g.beginPath(); g.moveTo(84, -6); g.lineTo(103, .5); g.lineTo(84, 7); g.closePath(); g.fillStyle = '#f2d2a2'; g.fill(); g.beginPath(); g.moveTo(97, -1.6); g.lineTo(103, .5); g.lineTo(97, 2.7); g.closePath(); g.fillStyle = '#33302e'; g.fill(); g.restore();
        for (let i = 0; i < 6; i++) { const X = 16 + i * 17 + sr(i) * 8, Y = y + 3 - sr(i + 5) * 9, r = 5 + sr(i + 9) * 4; g.save(); g.translate(X, Y); g.rotate(sr(i + 2) * 6); g.lineWidth = 3.4; g.strokeStyle = 'rgba(40,18,4,.45)'; g.beginPath(); for (let t = 0; t < 26; t++) { const a = t * .36, q2 = r * (1 - t / 34); g.lineTo(Math.cos(a) * q2 + 1, Math.sin(a) * q2 + 2); } g.stroke(); for (const [lw, k] of [[3.2, '#d99f5c'], [1.6, '#ffdca6']]) { g.lineWidth = lw; g.strokeStyle = k; g.beginPath(); for (let t = 0; t < 26; t++) { const a = t * .36, q2 = r * (1 - t / 34); g.lineTo(Math.cos(a) * q2, Math.sin(a) * q2); } g.stroke(); } g.restore(); }
      },
      tile(g, i) {
        const C = [['#e2513f', '#a8281c'], ['#3f8fdc', '#1f5a9c'], ['#4bb05c', '#277238'], ['#f5b83a', '#bd7a08']][i], P = () => rr(g, 3, 2, 94, 91, 13), F = () => rr(g, 11.5, 10, 77, 75, 9);
        rr(g, 3, 9, 94, 90, 13); g.fillStyle = '#7c4a1e'; g.fill(); inside(g, () => rr(g, 3, 9, 94, 90, 13), () => { grain(g, 0, 88, 100, 12, i + 70, '#4a2608', '#c08a52'); g.fillStyle = 'rgba(40,16,0,.35)'; g.fillRect(0, 95, 100, 5); });
        P(); g.fillStyle = lin(g, 0, 0, 40, 100, [C[0], C[0], C[1]]); g.fill(); inside(g, P, () => { grain(g, 0, 0, 100, 100, i * 9 + 40, 'rgba(0,0,0,.55)', 'rgba(255,255,255,.7)'); });
        // 모서리에 칠이 닳아 나무가 드러난 자리
        inside(g, P, () => { g.strokeStyle = '#ecc793'; g.lineWidth = 1.7; for (let k = 0; k < 9; k++) { const a = sr(i * 11 + k) * 4 | 0, t = 14 + sr(i * 5 + k * 3) * 62, l = 4 + sr(k + i) * 9; g.globalAlpha = .75; g.beginPath(); if (a === 0) { g.moveTo(t, 2.8); g.lineTo(t + l, 2.8); } else if (a === 1) { g.moveTo(t, 92); g.lineTo(t + l, 92); } else if (a === 2) { g.moveTo(3.8, t); g.lineTo(3.8, t + l); } else { g.moveTo(96.2, t); g.lineTo(96.2, t + l); } g.stroke(); } g.globalAlpha = 1; });
        bevel(g, P, 2.6, 'rgba(255,255,255,.5)', 'rgba(50,12,0,.42)');
        F(); g.fillStyle = lin(g, 0, 8, 0, 86, ['#f7dcae', '#eec68d', '#dfae70']); g.fill(); inside(g, F, () => { grain(g, 10, 8, 80, 80, i * 13 + 5, '#a4662c', '#fff0d2'); g.lineWidth = 5; g.strokeStyle = 'rgba(90,44,10,.4)'; g.save(); g.translate(1.6, 2.4); F(); g.stroke(); g.restore(); }); F(); g.lineWidth = 1.3; g.strokeStyle = C[1]; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.moveTo(20, 86.4); g.lineTo(82, 86.4); g.stroke();
      },
      op(g, w, h) { const P = () => rr(g, 1.5, 1.5, w - 3, h - 6, 11); rr(g, 1.5, 5, w - 3, h - 6, 11); g.fillStyle = '#2c1405'; g.fill(); P(); g.fillStyle = lin(g, 0, 0, 0, h, ['#9a6334', '#7c4a22', '#66390f']); g.fill(); inside(g, P, () => grain(g, 0, 0, w, h, 21, '#35190a', '#c99358')); bevel(g, P, 1.8, 'rgba(255,226,180,.5)', 'rgba(30,10,0,.5)'); },
      sign(g, w, h) {
        for (const X of [w * .2, w * .8]) { g.lineWidth = 3.4; g.strokeStyle = '#4b3213'; g.beginPath(); g.moveTo(X, -6); g.lineTo(X, 13); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#d7b272'; g.setLineDash([3, 2.4]); g.beginPath(); g.moveTo(X, -6); g.lineTo(X, 13); g.stroke(); g.setLineDash([]); }
        const P = () => { g.beginPath(); g.moveTo(8, 7); for (let k = 1; k <= 12; k++) g.lineTo(8 + (w - 16) * k / 12, 7 + (sr(k + 3) - .5) * 2.4); g.lineTo(w - 4 - sr(4) * 3, h * .5); g.lineTo(w - 8, h - 9); for (let k = 11; k >= 0; k--) g.lineTo(8 + (w - 16) * k / 12, h - 9 + (sr(k + 40) - .5) * 2.4); g.lineTo(4 + sr(9) * 3, h * .5); g.closePath(); };
        g.save(); g.translate(0, 4); P(); g.fillStyle = '#4c2a0d'; g.fill(); g.restore(); P(); g.fillStyle = lin(g, 0, 0, 0, h, ['#f3cf98', '#e2b173', '#cf9550']); g.fill(); inside(g, P, () => grain(g, 0, 4, w, h - 10, 33, '#8f5420', '#fff0d0', 1)); bevel(g, P, 2.2, 'rgba(255,248,226,.8)', 'rgba(110,56,14,.45)'); for (const X of [w * .2, w * .8]) { disc(g, X, 14, 3.4); g.fillStyle = '#3c220b'; g.fill(); disc(g, X, 14, 1.6); g.fillStyle = '#d7b272'; g.fill(); }
      },
      fx: { n: 16, draw(g, p, t, w, h) { const y = (h - (t * p.v * 7 + p.b * h) % h), x = p.a * w + Math.sin(t * .4 + p.c * 9) * 14; g.globalAlpha = .1 + .22 * (.5 + .5 * Math.sin(t * .9 + p.c * 20)); disc(g, x, y, .7 + p.c * 1.1); g.fillStyle = '#ffe9bd'; g.fill(); } },
    },

    /* ───────── 분필 칠판: 지운 자국이 남은 칠판, 색분필로 그린 네모 ───────── */
    chalk: {
      css: `--ng:#ffe680;--nox:#eef5e8;--sg:#ffe680`, digit: ['#ffffff', '#ffe98a', '#ffb9cf', '#a9dcff'], ds: 'none', chalk: 1,
      bg(g, w, h) {
        g.fillStyle = lin(g, 0, 0, w * .4, h, ['#2f5a44', '#244a38', '#1b3a2c']); g.fillRect(0, 0, w, h);
        // 지우개 자국
        for (let i = 0; i < 9; i++) { g.save(); g.translate(w * sr(i + 2), h * sr(i + 12)); g.rotate((sr(i + 7) - .5) * 1.1); g.scale(1, .26); const R = 60 + sr(i) * 90; g.fillStyle = rad(g, 0, 0, R, ['rgba(226,240,226,.13)', 'rgba(226,240,226,.07)', 'rgba(226,240,226,0)']); g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
        specks(g, w, h, Math.round(w * h / 340), (x, y, k) => { g.fillStyle = `rgba(240,250,238,${.03 + k * .07})`; g.fillRect(x, y, .8 + k, .8 + k * .8); }, 5);
        // 희미한 낙서
        const [c, q] = mk(w, h, 1.5); q.strokeStyle = q.fillStyle = '#eef6ea'; q.lineWidth = 1.7; const T = (s, x, y, z, a, k, r) => { q.save(); q.textAlign = r ? 'right' : 'left'; q.translate(x, y); q.rotate(a); q.font = `${z}px Jua,sans-serif`; q.fillStyle = k || '#eef6ea'; q.fillText(s, 0, 0); q.restore(); };
        // 낙서 자리: 숫자와 단추가 없는 곳(휴대폰은 간판 양옆과 맨 아래, 넓은 화면은 양옆)
        const tri = (x, y) => { q.beginPath(); q.moveTo(x, y); q.lineTo(x + 44, y + 3); q.lineTo(x + 2, y - 33); q.closePath(); q.moveTo(x + 2, y - 7); q.lineTo(x + 9, y - 6); q.lineTo(x + 9, y + 1); q.stroke(); }, graph = (x, y) => { q.beginPath(); q.moveTo(x - 5, y); q.lineTo(x + 46, y); q.moveTo(x, y + 5); q.lineTo(x, y - 38); for (let k = 0; k < 22; k++) { const X = x + 1 + k * 1.9, Y = y - 4 - k * k * .072; k ? q.lineTo(X, Y) : q.moveTo(X, Y); } q.stroke(); }, side0 = (w - 580) / 2;
        if (side0 < 60) { T('πr²', w * .06, h * .17, 22, -.16, '#ffd9e4'); T('1+1=2', w * .77, h * .13, 19, .1); T('√16', w * .85, h * .27, 21, -.12, '#ffeea0'); T('a²+b²=c²', w * .04, h * .3, 15, .07); if (h > 420) { tri(w * .12, h - 34); graph(w * .63, h - 31); T('∑', w * .42, h - 34, 27, .06, '#bfe4ff'); } }
        else if (h < 420) { T('πr²', w * .35, h * .33, 21, -.16, '#ffd9e4'); T('a²+b²=c²', w * .335, h * .5, 15, .07); T('√16=4', w - 22, h * .34, 18, -.12, '#ffeea0', 1); }
        else { const z = Math.min(1.2, Math.max(.6, (side0 - 22) / 92)), R = w - 18; T('πr²', 20, h * .2, 34 * z, -.16, '#ffd9e4'); T('a²+b²=c²', 17, h * .42, 22 * z, .05); tri(22, h * .66); T('7×8=56', 18, h * .82, 23 * z, -.07, '#bfe4ff'); T('1+1=2', R, h * .21, 28 * z, .08, '', 1); T('√16=4', R, h * .4, 27 * z, -.1, '#ffeea0', 1); T('∑', R - 14, h * .58, 40 * z, .06, '#bfe4ff', 1); graph(w - 74, h * .8); } rub(q, w * 1.5, h * 1.5, .5, 9); g.globalAlpha = .34; g.drawImage(c, 0, 0, w, h); g.globalAlpha = 1;
        g.fillStyle = rad(g, w * .5, h * .4, Math.max(w, h) * .75, ['rgba(0,14,8,0)', 'rgba(0,14,8,.05)', 'rgba(0,14,8,.5)']); g.fillRect(0, 0, w, h);
        // 나무 틀 + 분필 받침
        const f = 9, side = (x, y, a, b, s) => { g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.fillStyle = a > b ? lin(g, 0, y, 0, y + b, ['#d9a366', '#b27a3c', '#7e4e20']) : lin(g, x, 0, x + a, 0, ['#d9a366', '#b27a3c', '#7e4e20']); g.fillRect(x, y, a, b); if (a > b) grain(g, x, y, a, b, s, '#5a3110', '#f0c890'); else { g.translate(x + a, y); g.rotate(Math.PI / 2); grain(g, 0, 0, b, a, s, '#5a3110', '#f0c890'); } g.restore(); };
        side(0, 0, f, h, 3); side(w - f, 0, f, h, 8); side(0, 0, w, f, 5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(f, f, w - f * 2, 3); g.fillRect(f, f, 3, h);
        const y = h - 17; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y - 4, w, 6); side(0, y, w, 17, 15); g.fillStyle = 'rgba(255,240,210,.5)'; g.fillRect(0, y, w, 1.4);
        const stick = (x, l, c1, c2, a) => { g.save(); g.translate(x, y + 1); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, 1, 0, l, 5, 2.4); g.fill(); g.fillStyle = lin(g, 0, -6, 0, 1, [c1, c1, c2]); rr(g, 0, -6, l, 7, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(3, -5, l - 6, 1.4); oval(g, l - 1.6, -2.5, 1.8, 3.1); g.fillStyle = c2; g.fill(); g.restore(); };
        stick(w * .06, 34, '#ffffff', '#d2dad4', -.03); stick(w * .06 + 41, 26, '#ffe98a', '#dcae34', .02); stick(w * .06 + 73, 20, '#ffb3cb', '#d9738f', -.05); stick(w * .06 + 99, 24, '#a9dcff', '#5a9fd0', .03);
        g.save(); g.translate(w * (h < 420 ? .25 : .8), y); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(2, -1, 48, 4); g.fillStyle = lin(g, 0, -17, 0, -6, ['#4a78b8', '#27508c']); rr(g, 0, -17, 48, 11, 3); g.fill(); g.fillStyle = '#e8e4da'; g.fillRect(1, -7, 46, 8); g.fillStyle = 'rgba(120,120,110,.4)'; for (let k = 0; k < 11; k++) g.fillRect(3 + k * 4.2, -7, 1, 8); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(4, -15.4, 40, 1.8); g.restore();
      },
      tile(g, i) {
        const c = ['#ffffff', '#ffe37a', '#ffaac5', '#94d2ff'][i]; rr(g, 6, 6, 88, 88, 15); g.fillStyle = 'rgba(8,30,20,.34)'; g.fill();
        inside(g, () => rr(g, 7, 7, 86, 86, 14), () => { g.strokeStyle = c; g.lineWidth = 3.4; for (let k = -12; k < 24; k++) { g.globalAlpha = .1 + .1 * sr(k + i * 7); g.beginPath(); g.moveTo(k * 8 + sr(k + i) * 3, 100); g.lineTo(k * 8 + 46 + sr(k + 9) * 5, 0); g.stroke(); } g.globalAlpha = 1; });
        g.strokeStyle = c; for (const [lw, a, j] of [[4.6, .95, 0], [2.3, .75, 2.6]]) { const J = k => (sr(k + i * 9 + j * 3) - .5) * 2.4, x0 = 7 + j, x1 = 93 - j * .8, y0 = 7 + j * .8, y1 = 93 - j, r = 13; g.lineWidth = lw; g.globalAlpha = a; g.beginPath(); g.moveTo(x0 + r - 3, y0 + J(1)); g.quadraticCurveTo(50, y0 + J(2), x1 - r, y0 + J(3)); g.quadraticCurveTo(x1 + J(4) * .4, y0, x1 + J(5) * .5, y0 + r); g.quadraticCurveTo(x1 + J(6), 50, x1 + J(7) * .5, y1 - r); g.quadraticCurveTo(x1, y1 + J(8) * .4, x1 - r, y1 + J(9) * .5); g.quadraticCurveTo(50, y1 + J(10), x0 + r, y1 + J(11) * .5); g.quadraticCurveTo(x0 + J(12) * .4, y1, x0 + J(13) * .5, y1 - r); g.quadraticCurveTo(x0 + J(14), 50, x0 + J(15) * .5, y0 + r); g.quadraticCurveTo(x0, y0 + J(16) * .4, x0 + r + 5, y0 - 1.2 + J(17) * .4); g.stroke(); } g.globalAlpha = 1; rub(g, 100, 100, .62, 3 + i * 5, 1);
      },
      op(g, w, h) { g.strokeStyle = '#eef6ea'; rr(g, 4, 4, w - 8, h - 9, 11); g.fillStyle = 'rgba(8,30,20,.3)'; g.fill(); for (const [lw, a, d] of [[3, .9, 0], [1.6, .7, 1.6]]) { g.lineWidth = lw; g.globalAlpha = a; rr(g, 4 + d, 4 - d * .6, w - 8 - d, h - 9 + d, 12); g.stroke(); } g.globalAlpha = 1; rub(g, w, h, .55, 6, 1); },
      sign(g, w, h) { g.strokeStyle = '#ffe680'; rr(g, 6, 6, w - 12, h - 12, 15); g.fillStyle = 'rgba(8,30,20,.42)'; g.fill(); for (const [lw, a, d] of [[4, .95, 0], [2, .7, 3], [1.6, .5, -3]]) { g.lineWidth = lw; g.globalAlpha = a; rr(g, 6 + d * .8, 6 - d * .4, w - 12 - d, h - 12 + d * .6, 15); g.stroke(); } g.globalAlpha = 1; rub(g, w, h, .6, 14, 1); },
      fx: { n: 14, draw(g, p, t, w, h) { const y = (t * (3 + p.v * 5) + p.b * h) % (h - 20); g.globalAlpha = .12 + .2 * p.c; disc(g, p.a * w + Math.sin(t * .5 + p.c * 12) * 8, y, .6 + p.c * .9); g.fillStyle = '#f4fbf2'; g.fill(); } },
    },

    /* ───────── 황금 타일: 벨벳 위의 금괴 ───────── */
    gold: {
      css: `--ng:#ffd96a;--nox:#ffe9b0;--sg:#ffe08a`, digit: ['#5a3200', '#5a3200', '#5a3200', '#5a3200'], ds: '0 1.5px 0 #fff6cf,0 -1px 0 #3a1e00aa', shine: 1,
      bg(g, w, h) {
        g.fillStyle = rad(g, w * .5, h * .2, Math.max(w, h) * .95, ['#7a1230', '#4a0a20', '#1d040d']); g.fillRect(0, 0, w, h);
        // 벨벳 무늬(다마스크)
        const [c, q] = mk(64, 84, 2); q.strokeStyle = q.fillStyle = '#ffce6a'; q.lineWidth = 1.2; const leaf = (x, y, a, s) => { q.save(); q.translate(x, y); q.rotate(a); q.scale(s, s); q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(7, -5, 7, -14, 0, -20); q.bezierCurveTo(-7, -14, -7, -5, 0, 0); q.fill(); q.restore(); };
        for (const [X, Y] of [[32, 44], [0, 2], [64, 2], [0, 86], [64, 86]]) { leaf(X, Y, 0, 1.05); for (const s of [-1, 1]) { leaf(X, Y + 2, s * .8, .8); leaf(X, Y + 4, s * 1.6, .62); q.beginPath(); q.moveTo(X, Y + 6); q.bezierCurveTo(X + s * 14, Y + 8, X + s * 16, Y + 22, X + s * 5, Y + 20); q.stroke(); } disc(q, X, Y + 9, 2.4); q.fill(); }
        g.save(); g.globalAlpha = .13; g.fillStyle = g.createPattern(c, 'repeat'); g.scale(.5, .5); g.fillRect(0, 0, w * 2, h * 2); g.restore();
        // 벨벳 주름과 조명
        g.save(); g.globalCompositeOperation = 'soft-light'; for (let i = 0; i < 7; i++) { const X = w * (i + .5) / 7; g.fillStyle = lin(g, X - w * .09, 0, X + w * .09, 0, ['rgba(0,0,0,0)', 'rgba(0,0,0,.55)', 'rgba(255,190,200,.4)', 'rgba(0,0,0,0)']); g.fillRect(X - w * .09, 0, w * .18, h); } g.restore();
        g.save(); g.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * .5 + s * w * .34, -10); g.lineTo(w * .5 - s * w * .12, h); g.lineTo(w * .5 - s * w * .5, h); g.closePath(); g.fillStyle = lin(g, 0, 0, 0, h, ['rgba(255,214,140,.16)', 'rgba(255,200,120,.03)', 'rgba(255,200,120,0)']); g.fill(); } g.restore();
        // 아래: 커튼 밑단의 금빛 땋은 끈과 술(일곱 주름을 따라 물결침)
        const hem = X => h - 17 + Math.cos((X / w * 7 - .5) * 6.2832) * 2.2, run = d => { g.beginPath(); for (let X = -4; X <= w + 6; X += 4) g.lineTo(X, hem(X) + d); }, gold = ['#fff0b0', '#f2c450', '#d39a26', '#a86c10'];
        g.fillStyle = lin(g, 0, h - 38, 0, h, ['rgba(18,0,8,0)', 'rgba(18,0,8,.62)']); g.fillRect(0, h - 38, w, 38); g.lineCap = 'round';
        for (let X = -1, k = 0; X < w + 3; X += 2.2, k++) { const y = hem(X) + 3, z = y + 11 + sr(k * 3) * 2.6; g.lineWidth = 2; g.strokeStyle = lin(g, 0, y, 0, z, ['#7a4705', gold[Math.floor(sr(k) * 4)], '#8a5206']); g.beginPath(); g.moveTo(X, y); g.lineTo(X + (sr(k * 7) - .5) * 1.4, z); g.stroke(); }
        run(1.8); g.lineWidth = 8; g.strokeStyle = 'rgba(18,0,6,.55)'; g.stroke(); run(0); g.lineWidth = 7.4; g.strokeStyle = '#5c3202'; g.stroke(); g.lineWidth = 5.6; g.strokeStyle = '#e0a326'; g.stroke(); run(-1.5); g.lineWidth = 1.7; g.strokeStyle = '#fff3b8'; g.stroke();
        g.lineWidth = 1.1; g.strokeStyle = 'rgba(108,58,4,.85)'; g.beginPath(); for (let X = -4; X < w + 6; X += 4.4) { const y = hem(X); g.moveTo(X - 1.5, y + 2.5); g.quadraticCurveTo(X - .2, y + .2, X + 1.7, y - 2.6); } g.stroke(); g.lineCap = 'butt';
      },
      tile(g, i) {
        rr(g, 2.5, 8, 95, 91, 10); g.fillStyle = lin(g, 0, 60, 0, 100, ['#a86a10', '#6b3d04']); g.fill(); const O = () => rr(g, 2.5, 1.5, 95, 92, 10); O(); g.fillStyle = '#e8b534'; g.fill();
        // 네 방향 비탈면(위는 밝고 아래는 어둡게)
        const a = 15, b = 85, t = 13.5, u = 80; inside(g, O, () => { [[[0, 0], [100, 0], [b, t], [a, t], ['#fffbe2', '#ffe58c'], [0, 0, 0, t]], [[0, 0], [a, t], [a, u], [0, 96], ['#ffeaa0', '#dda428'], [0, 0, a, 0]], [[100, 0], [b, t], [b, u], [100, 96], ['#a5690c', '#d99c22'], [100, 0, b, 0]], [[0, 96], [a, u], [b, u], [100, 96], ['#7a4705', '#b97a14'], [0, 96, 0, u]]].forEach(([p0, p1, p2, p3, cs, l]) => { g.beginPath(); [p0, p1, p2, p3].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = lin(g, l[0], l[1], l[2], l[3], cs); g.fill(); }); });
        const F = () => { g.beginPath(); g.rect(a, t, b - a, u - t); }; F(); g.fillStyle = lin(g, a, t, b, u, ['#ffe998', '#f8cd52', '#fff2b4', '#f3c03e', '#e0a326', '#ffe07c']); g.fill();
        inside(g, F, () => { for (let k = 0; k < 60; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.14)' : 'rgba(130,76,0,.08)'; g.fillRect(a, t + k * 1.15, 70, .6); } g.fillStyle = 'rgba(255,255,255,.36)'; g.beginPath(); g.moveTo(a + 6 + i * 9, t); g.lineTo(a + 22 + i * 9, t); g.lineTo(a - 12 + i * 9, u); g.lineTo(a - 28 + i * 9, u); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(a + 28 + i * 9, t); g.lineTo(a + 33 + i * 9, t); g.lineTo(a - 1 + i * 9, u); g.lineTo(a - 6 + i * 9, u); g.closePath(); g.fill(); });
        g.lineWidth = 1; g.strokeStyle = 'rgba(122,70,0,.75)'; g.strokeRect(a, t, b - a, u - t); g.strokeStyle = 'rgba(255,253,232,.9)'; g.beginPath(); g.moveTo(a + 1, u - 1); g.lineTo(b - 1, u - 1); g.lineTo(b - 1, t + 1); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(122,70,0,.42)'; rr(g, a + 4, t + 4, b - a - 8, u - t - 8, 5); g.stroke();
        for (const [x, y] of [[a + 8.6, t + 8.6], [b - 8.6, t + 8.6], [a + 8.6, u - 8.6], [b - 8.6, u - 8.6]]) { disc(g, x, y, 1.7); g.fillStyle = '#9a5f0a'; g.fill(); disc(g, x - .5, y - .5, .8); g.fillStyle = '#fff6cc'; g.fill(); }
        O(); g.lineWidth = 1.2; g.strokeStyle = '#7a4705'; g.stroke();
      },
      op(g, w, h) { rr(g, 1.5, 4, w - 3, h - 5, 10); g.fillStyle = '#6b3d04'; g.fill(); const P = () => rr(g, 1.5, 1.5, w - 3, h - 6, 10); P(); g.fillStyle = lin(g, 0, 0, w, h, ['#fff0a8', '#d9981e', '#fff3b8', '#b9770e']); g.fill(); rr(g, 5, 5, w - 10, h - 13, 7); g.fillStyle = lin(g, 0, 0, 0, h, ['#5c1024', '#34060f', '#1e0308']); g.fill(); g.lineWidth = 1; g.strokeStyle = '#6b3d04'; g.stroke(); g.fillStyle = 'rgba(255,220,220,.13)'; rr(g, 6.5, 6.5, w - 13, (h - 14) * .42, 6); g.fill(); },
      sign(g, w, h) {
        const P = () => rr(g, 4, 4, w - 8, h - 8, 14); g.save(); g.translate(0, 4); P(); g.fillStyle = '#2a0a06'; g.fill(); g.restore(); P(); g.fillStyle = lin(g, 0, 0, w, h, ['#fffbe0', '#e0a326', '#fff0a8', '#a9690c', '#ffe27a', '#8a5206', '#fff3b8']); g.fill(); g.lineWidth = 1; g.strokeStyle = '#5c3202'; g.stroke(); const I = () => rr(g, 11, 11, w - 22, h - 22, 9); I(); g.fillStyle = lin(g, 0, 8, 0, h, ['#2b1016', '#12060a', '#1f0a10']); g.fill();
        inside(g, I, () => { g.strokeStyle = 'rgba(255,214,150,.1)'; for (let k = 0; k < 7; k++) { g.lineWidth = .6 + sr(k) * 1.3; g.beginPath(); g.moveTo(-10 + k * w / 6, 0); g.bezierCurveTo(k * w / 6 + 20, h * .3, k * w / 6 - 26, h * .6, k * w / 6 + 16, h); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .5, 0); g.lineTo(w * .26, h); g.lineTo(0, h); g.closePath(); g.fill(); }); I(); g.strokeStyle = '#5c3202'; g.stroke();
        // 양옆 월계수
        for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + s * (w / 2 - 25), h / 2 + 4); g.scale(s, 1); for (let k = 0; k < 6; k++) { const a = -.9 + k * .34; g.save(); g.translate(Math.cos(a) * 9 - 2, Math.sin(a) * 19); g.rotate(a + 2.3 - (k % 2) * .4); oval(g, 0, 0, 5.4, 2.1); g.fillStyle = lin(g, -5, -2, 5, 2, ['#fff3b0', '#c98412']); g.fill(); g.restore(); } g.restore(); }
      },
      fx: { n: 15, draw(g, p, t, w, h) { const k = Math.max(0, Math.sin(t * (.7 + p.v) + p.c * 40)); if (k < .05) return; const x = p.a * w, y = p.b * h, r = (2 + p.c * 5) * k; g.globalAlpha = k * .9; g.fillStyle = '#fff3c0'; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.quadraticCurveTo(x, y, x + Math.cos(a + Math.PI / 2) * r, y + Math.sin(a + Math.PI / 2) * r); } g.fill(); g.globalAlpha = k * .25; disc(g, x, y, r * 1.1); g.fill(); } },
    },

    /* ───────── 사탕 타일: 딸기 크림이 흘러내리는 사탕 가게 ───────── */
    candy: {
      css: `--ng:#d6156a;--nox:#a02a63;--sg:#d6156a`, digit: ['#a3114f', '#9a5400', '#0d5f96', '#6a2aa8'], ds: '0 1.5px 0 #ffffffd0', light: 1,
      bg(g, w, h) {
        g.fillStyle = '#ffe1ee'; g.fillRect(0, 0, w, h); for (let i = -1, n = Math.ceil(w / 23); i <= n; i++) { g.fillStyle = i % 2 ? '#ffd4e6' : '#fff1f6'; g.fillRect(i * 23, 0, 23, h); if (i % 2) { g.fillStyle = 'rgba(255,140,188,.3)'; g.fillRect(i * 23 + 3, 0, 1.1, h); g.fillRect(i * 23 + 19, 0, 1.1, h); } } g.fillStyle = lin(g, 0, 0, 0, h, ['rgba(255,170,206,.35)', 'rgba(255,255,255,.1)', 'rgba(255,255,255,0)', 'rgba(255,150,196,.3)']); g.fillRect(0, 0, w, h);
        for (let i = 0; i < 16; i++) { const R = 14 + sr(i) * 34, x = sr(i + 4) * w, y = sr(i + 14) * h; g.fillStyle = rad(g, x, y, R, ['rgba(255,255,255,.62)', 'rgba(255,255,255,.3)', 'rgba(255,255,255,0)']); g.fillRect(x - R, y - R, R * 2, R * 2); }
        // 아래: 사탕 더미
        const J = ['#ff5f8f', '#ffc93c', '#5fd0a0', '#6db8ff', '#b98bff', '#ff8f5a'];
        for (let row = 0; row < 3; row++) for (let i = 0, n = Math.ceil(w / 19) + 1; i < n; i++) { const X = i * 19 + (row % 2) * 9 + sr(i + row * 7) * 7 - 6, Y = h - 1 - (2 - row) * 9 + sr(i * 2 + row) * 4, k = J[(i * 5 + row * 3) % 6], a = sr(i + row * 3) * 3; g.save(); g.translate(X, Y); g.rotate(a); if ((i + row) % 4 === 0) { disc(g, 0, 0, 8.4); g.fillStyle = '#fff'; g.fill(); for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(q * 1.047 + .5) * 5, Math.sin(q * 1.047 + .5) * 5, Math.cos(q * 1.047) * 8.4, Math.sin(q * 1.047) * 8.4); g.arc(0, 0, 8.4, q * 1.047, q * 1.047 + .52); g.closePath(); g.fillStyle = k; g.fill(); } disc(g, 0, 0, 8.4); g.lineWidth = 1; g.strokeStyle = 'rgba(120,20,70,.35)'; g.stroke(); } else { rr(g, -10, -6.4, 20, 12.8, 6.4); g.fillStyle = lin(g, 0, -7, 0, 7, ['#fff', k, k, 'rgba(110,10,60,.55)']); g.fillStyle = k; g.fill(); g.fillStyle = lin(g, 0, -7, 0, 7, ['rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 'rgba(110,10,60,.35)']); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(120,20,70,.3)'; g.stroke(); } g.rotate(-a); oval(g, -3, -3.4, 3.4, 1.6, -.4); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); g.restore(); }
        // 위: 흘러내리는 딸기 크림 + 뿌린 설탕
        const Q = [[8, 11, 46], [30, 8, 20], [w - 7, 12, 60], [w - 33, 8, 34], [w - 54, 7, 14]]; for (let X = 58, k = 0; X < w - 70; X += 34 + sr(k) * 16, k++) Q.push([X, 9, 5 + sr(k + 4) * 5]); const D = X => { let d = 0; for (const [m, s, a] of Q) { const u = Math.abs(X - m) / s; if (u < 2) d = Math.max(d, a * (u < 1 ? 1 - .22 * u * u : .78 * (2 - u) * (2 - u))); } return 12 + d; }, P = d => { g.beginPath(); g.moveTo(-6, -6); g.lineTo(-6, 13 + d); for (let X = 0; X <= w + 6; X += 3) g.lineTo(X, D(X) + d); g.lineTo(w + 6, -6); g.closePath(); };
        g.save(); g.shadowColor = 'rgba(150,20,80,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 4; P(0); g.fillStyle = '#ff7eb0'; g.fill(); g.restore(); P(0); g.fillStyle = lin(g, 0, 0, 0, 76, ['#ffb3d1', '#ff8cba', '#f2588f']); g.fill(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); for (const [m, s, a] of Q) if (a > 12) { g.moveTo(m - s * .45, 14 + a * .3); g.lineTo(m - s * .45, 9 + a * .78); } g.stroke();
        for (let i = 0; i < w / 13; i++) { const X = sr(i + 60) * w; g.save(); g.translate(X, 2 + sr(i + 70) * 8); g.rotate(sr(i + 80) * 3); g.fillStyle = ['#fff', '#ffe36a', '#8ee3ff', '#b6f0a0', '#d7b0ff'][i % 5]; rr(g, -3.4, -1.1, 6.8, 2.2, 1.1); g.fill(); g.restore(); }
      },
      tile(g, i) {
        const C = [['#ff6fa5', '#ffc2da', '#c42566'], ['#ffc63a', '#fff0b0', '#c47c08'], ['#5cc0ff', '#cdeeff', '#1f76b8'], ['#b98cff', '#e8d8ff', '#6a3cc0']][i], O = () => rr(g, 3, 2, 94, 91, 25);
        rr(g, 3, 9, 94, 90, 25); g.fillStyle = C[2]; g.fill(); O(); g.fillStyle = C[0]; g.fill();
        // 소용돌이 줄무늬
        inside(g, O, () => { for (let k = 0; k < 9; k++) { const a = k * TAU / 9; g.beginPath(); g.moveTo(50, 47); g.bezierCurveTo(50 + Math.cos(a - .5) * 26, 47 + Math.sin(a - .5) * 26, 50 + Math.cos(a - .2) * 50, 47 + Math.sin(a - .2) * 50, 50 + Math.cos(a) * 84, 47 + Math.sin(a) * 84); g.lineTo(50 + Math.cos(a + .36) * 84, 47 + Math.sin(a + .36) * 84); g.bezierCurveTo(50 + Math.cos(a + .16) * 50, 47 + Math.sin(a + .16) * 50, 50 + Math.cos(a - .14) * 26, 47 + Math.sin(a - .14) * 26, 50, 47); g.closePath(); g.fillStyle = C[1]; g.fill(); } g.fillStyle = rad(g, 50, 44, 62, ['rgba(255,255,255,.2)', 'rgba(255,255,255,0)', 'rgba(110,10,60,.36)']); g.fillRect(0, 0, 100, 100); });
        bevel(g, O, 4, 'rgba(255,255,255,.75)', 'rgba(110,10,60,.3)');
        // 가운데 우유 크림(숫자 자리)
        g.save(); g.shadowColor = 'rgba(110,10,60,.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2; disc(g, 50, 47.5, 30.5); g.fillStyle = '#fffaf2'; g.fill(); g.restore(); disc(g, 50, 47.5, 30.5); g.fillStyle = rad(g, 50, 47, 31, ['#ffffff', '#fffaf4', '#ffe9ef'], 42, 36); g.fill(); g.lineWidth = 1.4; g.strokeStyle = C[0]; g.stroke();
        // 유리 같은 윤기
        inside(g, O, () => { oval(g, 50, 9, 40, 9.5); g.fillStyle = lin(g, 0, 0, 0, 19, ['rgba(255,255,255,.92)', 'rgba(255,255,255,.12)']); g.fill(); oval(g, 15, 24, 4, 7.4, .5); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(50, 45, 44, .55, 1.25); g.stroke(); }); O(); g.lineWidth = 1.2; g.strokeStyle = C[2]; g.stroke();
      },
      op(g, w, h) { rr(g, 1.5, 5, w - 3, h - 6, 14); g.fillStyle = '#b8743c'; g.fill(); const P = () => rr(g, 1.5, 1.5, w - 3, h - 6, 14); P(); g.fillStyle = lin(g, 0, 0, 0, h, ['#ffe3b4', '#f4c27e', '#e3a55c']); g.fill(); specks(g, w, h, 22, (x, y, k) => { disc(g, x, y, .6 + k); g.fillStyle = 'rgba(150,84,28,.28)'; g.fill(); }, 8); bevel(g, P, 2, 'rgba(255,255,255,.75)', 'rgba(140,70,10,.35)'); rr(g, 6, 5, w - 12, h - 14, 10); g.fillStyle = lin(g, 0, 0, 0, h, ['#fff6fa', '#ffe0ec']); g.fill(); g.lineWidth = 1.2; g.setLineDash([2.4, 2.6]); g.strokeStyle = '#ff9dc4'; g.stroke(); g.setLineDash([]); },
      sign(g, w, h) {
        const P = (d, r) => { g.beginPath(); const X0 = 6 + d, X1 = w - 6 - d, Y0 = 6 + d, Y1 = h - 7 - d, s = 13; const nx = Math.round((X1 - X0) / s), ny = Math.round((Y1 - Y0) / s); for (let k = 0; k < nx; k++) g.arc(X0 + (k + .5) * (X1 - X0) / nx, Y0 + 2, (X1 - X0) / nx / 2 * r, Math.PI, 0); for (let k = 0; k < ny; k++) g.arc(X1 - 2, Y0 + (k + .5) * (Y1 - Y0) / ny, (Y1 - Y0) / ny / 2 * r, -Math.PI / 2, Math.PI / 2); for (let k = nx - 1; k >= 0; k--) g.arc(X0 + (k + .5) * (X1 - X0) / nx, Y1 - 2, (X1 - X0) / nx / 2 * r, 0, Math.PI); for (let k = ny - 1; k >= 0; k--) g.arc(X0 + 2, Y0 + (k + .5) * (Y1 - Y0) / ny, (Y1 - Y0) / ny / 2 * r, Math.PI / 2, -Math.PI / 2); g.closePath(); };
        g.save(); g.translate(0, 4); P(0, 1); g.fillStyle = '#a4622a'; g.fill(); g.restore(); P(0, 1); g.fillStyle = lin(g, 0, 0, 0, h, ['#ffdfa8', '#eeb569', '#d8964a']); g.fill(); g.lineWidth = 1; g.strokeStyle = '#a4622a'; g.stroke(); P(5, .8); g.save(); g.shadowColor = 'rgba(130,40,40,.5)'; g.shadowBlur = 4; g.shadowOffsetY = 1.6; g.fillStyle = '#fff'; g.fill(); g.restore(); P(5, .8); g.fillStyle = lin(g, 0, 0, 0, h, ['#ffffff', '#fff3f8', '#ffd9e8']); g.fill();
        for (let k = 0; k < 24; k++) { const top = k % 2, X = 18 + (k >> 1) * (w - 36) / 11 + sr(k) * 5, Y = top ? 13 + sr(k + 2) * 5 : h - 15 - sr(k + 2) * 5; if (top && Math.abs(X - w / 2) < 32) continue; g.save(); g.translate(X, Y); g.rotate(sr(k + 5) * 3); rr(g, -3.6, -1.2, 7.2, 2.4, 1.2); g.fillStyle = ['#ff5f8f', '#ffc93c', '#5fd0a0', '#6db8ff', '#b98bff'][k % 5]; g.fill(); g.restore(); }
      },
      fx: { n: 12, draw(g, p, t, w, h) { const k = Math.max(0, Math.sin(t * (.8 + p.v) + p.c * 40)); if (k < .05) return; const x = p.a * w, y = p.b * h, r = (2 + p.c * 4) * k; g.globalAlpha = k * .95; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.quadraticCurveTo(x, y, x + Math.cos(a + Math.PI / 2) * r, y + Math.sin(a + Math.PI / 2) * r); } g.fill(); } },
    },

    /* ───────── 바다 조약돌: 햇살이 드는 산호 바다, 젖은 조약돌 ───────── */
    sea: {
      css: `--ng:#ffe9a8;--nox:#d9f6ff;--sg:#ffe9a8`, digit: ['#4a2c10', '#12304c', '#0d4038', '#6a1c34'], ds: '0 1.5px 0 #ffffffa8,0 0 6px #ffffff90', shape: 1,
      bg(g, w, h) {
        g.fillStyle = lin(g, 0, 0, 0, h, ['#4fd0e4', '#1f9cc4', '#0e6a9c', '#0a4676']); g.fillRect(0, 0, w, h);
        // 햇살
        g.save(); g.globalCompositeOperation = 'lighter'; const [c, q] = mk(w / 3, h / 3, 1); for (let i = 0; i < 7; i++) { const x = w / 3 * (.08 + i * .14 + sr(i) * .05), a = 4 + sr(i + 3) * 11; q.beginPath(); q.moveTo(x, -6); q.lineTo(x + a, -6); q.lineTo(x + a * 2.6 - h * .1, h / 3); q.lineTo(x - a * .6 - h * .1, h / 3); q.closePath(); q.fillStyle = lin(q, 0, 0, 0, h / 3, [`rgba(210,255,250,${.24 + .2 * sr(i + 9)})`, 'rgba(180,245,255,.06)', 'rgba(180,245,255,0)']); q.fill(); } g.filter = 'blur(3px)'; g.drawImage(c, 0, 0, w, h); g.restore();
        // 수면 물비늘
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(230,255,255,.2)'; for (let i = 0; i < 16; i++) { g.lineWidth = .8 + sr(i) * 1.6; const x = sr(i + 2) * w, y = 3 + sr(i + 20) * 17, a = 14 + sr(i + 4) * 30; g.beginPath(); g.moveTo(x - a, y); g.quadraticCurveTo(x - a * .4, y - 4, x, y); g.quadraticCurveTo(x + a * .4, y + 4, x + a, y); g.stroke(); } g.restore();
        const y0 = h - 26; // 먼 바위와 산호 그림자
        g.fillStyle = 'rgba(10,72,112,.62)'; g.beginPath(); g.moveTo(0, h); for (let X = 0; X <= w; X += 9) g.lineTo(X, y0 - 14 - 26 * Math.pow(Math.abs(X / w - .5) * 2, 2) - 7 * Math.sin(X * .05) - sr(X | 0) * 5); g.lineTo(w, h); g.closePath(); g.fill();
        // 물풀
        for (let i = 0; i < 12; i++) { const s = i < 6 ? 0 : 1, X = (s ? w - 7 : 7) + (s ? -1 : 1) * (i % 6) * 6.4, H = (74 + sr(i) * 88) * Math.min(1.25, h / 480) * (1 - (i % 6) * .07), k = ['#1fa07a', '#157a68', '#2cc08a'][i % 3]; const L = [], R = []; for (let t = 0; t <= 14; t++) { const u = t / 14, x = X + Math.sin(u * 5.2 + i) * 6.5 * u, a = 3.8 * (1 - u * .84); L.push([x - a, h - 4 - H * u]); R.unshift([x + a, h - 4 - H * u]); } g.beginPath(); L.concat(R).forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = lin(g, 0, h, 0, h - H, ['#0b4a4e', k, k]); g.fill(); g.lineWidth = .8; g.strokeStyle = 'rgba(210,255,220,.35)'; g.beginPath(); L.forEach((p, n) => n ? g.lineTo(p[0] + 1.6, p[1]) : g.moveTo(p[0] + 1.6, p[1])); g.stroke(); }
        // 모래 바닥
        g.fillStyle = lin(g, 0, y0 - 4, 0, h, ['#ffeab8', '#f0cf90', '#cfa264']); g.beginPath(); g.moveTo(0, h); g.lineTo(0, y0 + 2); for (let X = 0; X <= w; X += 8) g.lineTo(X, y0 + 2 + Math.sin(X * .035) * 4 + Math.sin(X * .09) * 1.4); g.lineTo(w, h); g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,108,48,.28)'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); for (let X = 0; X <= w; X += 8) { const y = y0 + 4 + k * 6 + Math.sin(X * .04 + k) * 2.2; X ? g.lineTo(X, y) : g.moveTo(X, y); } g.stroke(); } specks(g, w, 22, Math.round(w / 5), (x, y, k) => { g.fillStyle = k > .5 ? 'rgba(255,255,255,.6)' : 'rgba(140,92,40,.45)'; g.fillRect(x, y0 + 5 + y, 1.2, 1.2); }, 3);
        // 가지 산호
        const coral = (x, y, s, k1, k2) => { const br = (x0, y0, a, l, d) => { if (d < 0) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; for (const [lw, c2] of [[2.6 + d * 2, k2], [1.5 + d * 1.6, k1]]) { g.lineWidth = lw * s; g.strokeStyle = c2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } br(x1, y1, a - .46, l * .76, d - 1); br(x1, y1, a + .42, l * .72, d - 1); if (d < 2) { disc(g, x1, y1, 1.7 * s); g.fillStyle = '#ffe3dc'; g.fill(); } }; br(x, y, -Math.PI / 2, 12 * s, 3); };
        const lo = h < 420; coral(w * (lo ? .085 : .13), h - 14, 1.05, '#ff7d86', '#b83252'); coral(w * (lo ? .295 : .885), h - 13, lo ? 1 : 1.2, '#ffa65c', '#c4571c'); coral(w * (lo ? .235 : .79), h - 11, .72, '#d48bff', '#7a35b0');
        // 불가사리, 소라
        const star = (x, y, r, a, k1, k2) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let i = 0; i < 5; i++) { const b = i * TAU / 5 - Math.PI / 2; g.lineTo(Math.cos(b - .22) * r * .84, Math.sin(b - .22) * r * .84); g.quadraticCurveTo(Math.cos(b) * r * 1.13, Math.sin(b) * r * 1.13, Math.cos(b + .22) * r * .84, Math.sin(b + .22) * r * .84); g.quadraticCurveTo(Math.cos(b + .63) * r * .34, Math.sin(b + .63) * r * .34, Math.cos(b + 1.037) * r * .84, Math.sin(b + 1.037) * r * .84); } g.closePath(); g.fillStyle = rad(g, 0, 0, r, [k1, k1, k2]); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(110,30,10,.55)'; g.stroke(); g.fillStyle = 'rgba(255,244,214,.9)'; for (let i = 0; i < 5; i++) for (let k = 1; k < 4; k++) { const b = i * TAU / 5 - Math.PI / 2; disc(g, Math.cos(b) * r * k * .23, Math.sin(b) * r * k * .23, 1.15 - k * .17); g.fill(); } g.restore(); };
        star(w * (lo ? .16 : .3), h - 11, 11, .3, '#ff9a4a', '#d9561e'); star(w * .64, h - 8, 7.6, .9, '#ff7f9c', '#c93a62'); g.save(); g.translate(w * .47, h - 9); for (let k = 5; k >= 0; k--) { oval(g, -k * 3.4 + 5, 0, 6.6 - k * .8, 7 - k * 1.05, .15); g.fillStyle = k % 2 ? '#ffd7bd' : '#fff2e2'; g.fill(); g.lineWidth = .8; g.strokeStyle = 'rgba(150,80,50,.6)'; g.stroke(); } oval(g, 8.6, 1, 3.2, 5, .2); g.fillStyle = '#e88a78'; g.fill(); g.restore();
      },
      tile(g, i) {
        // 둥글둥글한 조약돌 네 가지: 모래돌, 흰 줄 든 푸른 돌, 옥돌, 분홍 산호돌
        const P = d => { g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU, q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.7) + Math.pow(Math.abs(Math.sin(a)), 2.7), -1 / 2.7), r = 1 + .032 * Math.sin(a * 2 + i * 1.7) + .024 * Math.sin(a * 3 + i * 2.9); g.lineTo(50 + Math.cos(a) * q * (47 - d) * r, 47.5 + Math.sin(a) * q * (44.5 - d) * r); } g.closePath(); }, C = [['#fff0d4', '#ecc99a', '#a9794a'], ['#e4f0f8', '#a9c4da', '#567892'], ['#dcfbe6', '#92d8b4', '#2f8468'], ['#ffe6e4', '#f8b0b4', '#b45468']][i];
        g.save(); g.translate(0, 4.5); P(0); g.fillStyle = C[2]; g.fill(); g.restore(); P(0); g.fillStyle = rad(g, 50, 46, 62, [C[0], C[0], C[1], C[2]], 38, 26); g.fill();
        inside(g, () => P(0), () => {
          if (i === 0) specks(g, 100, 100, 190, (x, y, k) => { disc(g, x, y, .4 + k * 1.1); g.fillStyle = k > .6 ? 'rgba(255,255,255,.6)' : 'rgba(120,72,30,.4)'; g.fill(); }, 11);
          if (i === 1) { for (const [y, a, l] of [[24, .22, 5], [31, .24, 1.8], [79, .18, 3.2]]) { g.save(); g.translate(0, y); g.rotate(a - .3); g.beginPath(); g.moveTo(-8, 0); g.bezierCurveTo(30, -8, 64, 9, 112, -4); g.lineWidth = l; g.strokeStyle = 'rgba(255,255,255,.88)'; g.stroke(); g.restore(); } specks(g, 100, 100, 100, (x, y, k) => { disc(g, x, y, .3 + k * .8); g.fillStyle = 'rgba(50,84,112,.36)'; g.fill(); }, 4); }
          if (i === 2) for (let k = 0; k < 11; k++) { g.beginPath(); for (let x = -5; x <= 105; x += 7) { const y = 2 + k * 10 + Math.sin(x * .05 + k * .5) * 6; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.lineWidth = 1.6 + 3 * sr(k); g.strokeStyle = k % 2 ? 'rgba(240,255,246,.5)' : 'rgba(30,130,96,.26)'; g.stroke(); }
          if (i === 3) { for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(sr(k) * 100, -4); g.bezierCurveTo(sr(k + 2) * 100, 30, sr(k + 4) * 100, 60, sr(k + 6) * 100, 104); g.lineWidth = .8 + sr(k) * 2.4; g.strokeStyle = 'rgba(255,255,255,.62)'; g.stroke(); } specks(g, 100, 100, 70, (x, y, k) => { disc(g, x, y, .4 + k); g.fillStyle = 'rgba(190,50,80,.24)'; g.fill(); }, 21); }
          g.fillStyle = rad(g, 50, 46, 58, ['rgba(255,255,255,.34)', 'rgba(255,255,255,.14)', 'rgba(0,30,50,0)', 'rgba(0,30,50,.34)'], 44, 38); g.fillRect(0, 0, 100, 100);
          // 물에 젖은 윤기
          oval(g, 34, 15.5, 21, 6.6, -.16); g.fillStyle = lin(g, 0, 9, 0, 22, ['rgba(255,255,255,.95)', 'rgba(255,255,255,.18)']); g.fill(); oval(g, 13.5, 32, 3, 6.6, .28); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(190,246,255,.62)'; g.save(); g.translate(0, -4.4); P(3); g.setLineDash([0, 62, 70, 400]); g.stroke(); g.restore();
        }); P(0); g.lineWidth = 1; g.strokeStyle = 'rgba(8,44,66,.5)'; g.stroke();
      },
      op(g, w, h) { const P = () => rr(g, 2, 2, w - 4, h - 6, 17); P(); g.fillStyle = lin(g, 0, 0, 0, h, ['rgba(214,250,255,.5)', 'rgba(60,170,214,.44)', 'rgba(8,70,118,.7)']); g.fill(); bevel(g, P, 2.2, 'rgba(255,255,255,.75)', 'rgba(120,230,255,.4)'); P(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(214,250,255,.8)'; g.stroke(); oval(g, w * .27, 8.4, w * .15, 2.7, -.06); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); disc(g, w * .84, h * .62, 2.1); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); },
      sign(g, w, h) {
        // 잠수정 둥근 창 같은 놋쇠 틀
        const P = () => rr(g, 4, 4, w - 8, h - 9, 24); g.save(); g.translate(0, 4); P(); g.fillStyle = '#4e2f0c'; g.fill(); g.restore(); P(); g.fillStyle = lin(g, 0, 0, w, h, ['#ffeeb8', '#d59c42', '#fff0c0', '#96601c', '#ecc06a', '#7c4a10']); g.fill(); bevel(g, P, 2, 'rgba(255,255,240,.8)', 'rgba(70,36,0,.5)'); const I = () => rr(g, 14, 14, w - 28, h - 29, 15); I(); g.fillStyle = lin(g, 0, 10, 0, h, ['#0c5a86', '#083a62', '#052642']); g.fill(); inside(g, I, () => { g.lineWidth = 7; g.strokeStyle = 'rgba(0,14,30,.55)'; g.save(); g.translate(1, 3); I(); g.stroke(); g.restore(); g.fillStyle = 'rgba(200,250,255,.13)'; g.beginPath(); g.moveTo(w * .1, 0); g.lineTo(w * .34, 0); g.lineTo(w * .18, h); g.lineTo(-w * .08, h); g.closePath(); g.fill(); for (let k = 0; k < 7; k++) { disc(g, w * (.1 + .8 * sr(k + 3)), h * (.2 + .65 * sr(k + 8)), 1 + 2 * sr(k)); g.lineWidth = .8; g.strokeStyle = 'rgba(200,250,255,.42)'; g.stroke(); } }); I(); g.lineWidth = 1.3; g.strokeStyle = '#5c360a'; g.stroke();
        const R = [[w * .5, 9], [w * .5, h - 10], [w * .24, 9], [w * .76, 9], [w * .24, h - 10], [w * .76, h - 10], [9, h * .5], [w - 9, h * .5]]; for (const [x, y] of R) { disc(g, x + .4, y + .8, 2.9); g.fillStyle = 'rgba(60,30,0,.7)'; g.fill(); disc(g, x, y, 2.6); g.fillStyle = rad(g, x, y, 2.8, ['#fffbe0', '#e0a848', '#8a5414'], x - .9, y - 1); g.fill(); }
      },
      fx: { n: 17, draw(g, p, t, w, h) { const u = (t * (.055 + p.v * .05) + p.b) % 1, y = h - 24 - u * (h - 20), r = 1.4 + p.c * 3.4, x = (p.a < .5 ? p.a * .36 : 1 - (1 - p.a) * .36) * w + Math.sin(t * 1.6 + p.c * 20) * 4; g.globalAlpha = Math.min(1, u * 9, (1 - u) * 7) * .85; disc(g, x, y, r); g.fillStyle = 'rgba(200,250,255,.2)'; g.fill(); g.lineWidth = .9; g.strokeStyle = 'rgba(236,255,255,.9)'; g.stroke(); disc(g, x - r * .36, y - r * .4, r * .24); g.fillStyle = '#fff'; g.fill(); } },
    },

    /* ───────── 눈꽃 타일: 눈 내리는 전나무 숲, 눈 모자를 쓴 얼음 조각 ───────── */
    snow: {
      css: `--ng:#c0306e;--nox:#1d3a78;--sg:#c02a68`, digit: ['#123a86', '#123a86', '#123a86', '#123a86'], ds: '0 0 5px #fff,0 0 5px #fff,0 1.5px 0 #ffffff', light: 1,
      bg(g, w, h) {
        g.fillStyle = lin(g, 0, 0, 0, h, ['#8fb7ee', '#b9d2f7', '#e2dbf6', '#fbe6ec']); g.fillRect(0, 0, w, h); g.fillStyle = rad(g, w * .8, h * .3, h * .5, ['rgba(255,250,232,.95)', 'rgba(255,240,226,.4)', 'rgba(255,240,226,0)']); g.fillRect(0, 0, w, h);
        const hill = (y, a, f, p, cs) => { g.beginPath(); g.moveTo(0, h); for (let X = 0; X <= w; X += 6) g.lineTo(X, y + Math.sin(X * f + p) * a + Math.sin(X * f * 2.3 + p * 2) * a * .3); g.lineTo(w, h); g.closePath(); g.fillStyle = lin(g, 0, y - a, 0, h, cs); g.fill(); };
        // 전나무: 가지마다 눈이 쌓인 다섯 단
        const pine = (x, y, s, far) => { g.fillStyle = far ? '#7f9cc6' : '#5b4032'; g.fillRect(x - s * .035, y - s * .1, s * .07, s * .12); for (let k = 0; k < 5; k++) { const b = y - s * (.07 + k * .165), r = s * (.3 - k * .05), t = b - s * .27; g.beginPath(); g.moveTo(x, t); g.quadraticCurveTo(x + r * .45, b - s * .08, x + r, b); g.quadraticCurveTo(x + r * .5, b + s * .035, x, b + s * .012); g.quadraticCurveTo(x - r * .5, b + s * .035, x - r, b); g.quadraticCurveTo(x - r * .45, b - s * .08, x, t); g.closePath(); g.fillStyle = far ? lin(g, x - r, 0, x + r, 0, ['#a9c2e4', '#8fabd4']) : lin(g, x - r, 0, x + r, 0, ['#4d8a86', '#2b6068', '#1f4a58']); g.fill(); g.beginPath(); g.moveTo(x, t); g.quadraticCurveTo(x + r * .42, b - s * .09, x + r * .9, b - s * .012); g.quadraticCurveTo(x + r * .52, b - s * .03, x + r * .3, b - s * .055); g.quadraticCurveTo(x, b - s * .01, x - r * .36, b - s * .05); g.quadraticCurveTo(x - r * .6, b - s * .02, x - r * .93, b - s * .008); g.quadraticCurveTo(x - r * .42, b - s * .09, x, t); g.closePath(); g.fillStyle = far ? 'rgba(238,246,255,.8)' : lin(g, x - r, 0, x + r, 0, ['#ffffff', '#f2f8ff', '#c6dbf6']); g.fill(); } };
        hill(h * .66, 14, .012, 1, ['#dbe8fb', '#c4d8f4']); for (let i = 0; i < 15; i++) pine(w * (i + .5) / 15 + (sr(i) - .5) * 14, h * .72 + sr(i + 4) * 14, h * (.12 + .06 * sr(i + 8)), 1); hill(h * .79, 9, .016, 3, ['#f6faff', '#cfe0f8', '#b4cdf0']);
        const S = Math.min(h * .52, 260); const lo = h < 420; pine(w * .06, h - 20, S * 1.05); if (!lo) pine(w * .955, h - 22, S * .98); pine(w * .17, h - 13, S * .6); pine(w * (lo ? .3 : .85), h - 14, S * .54);
        hill(h - 24, 5, .022, 5, ['#ffffff', '#e2edfc', '#bcd2f1']); specks(g, w, 22, Math.round(w / 9), (x, y) => { g.fillStyle = '#fff'; g.fillRect(x, h - 20 + y, 1.4, 1.4); }, 7);
        // 눈사람
        const X = w * (lo ? .235 : .33), Y = h - 9; g.fillStyle = 'rgba(80,120,180,.3)'; oval(g, X + 6, Y + 1, 17, 4); g.fill(); for (const [y, r] of [[-8, 11.5], [-25, 8.2]]) { disc(g, X, Y + y, r); g.fillStyle = rad(g, X, Y + y, r, ['#ffffff', '#f2f8ff', '#b2cbee'], X - r * .4, Y + y - r * .4); g.fill(); } g.fillStyle = '#d8364e'; rr(g, X - 8, Y - 20.6, 16, 4.6, 2.2); g.fill(); g.save(); g.translate(X + 5, Y - 17.5); g.rotate(-.24); rr(g, 0, 0, 4.4, 10, 1.6); g.fill(); g.restore(); g.fillStyle = '#2b3550'; for (const q of [-3, 3]) { disc(g, X + q, Y - 27, 1.15); g.fill(); } g.beginPath(); g.moveTo(X, Y - 25.4); g.lineTo(X + 8, Y - 23.6); g.lineTo(X, Y - 23); g.closePath(); g.fillStyle = '#ff8a2a'; g.fill(); g.fillStyle = '#33405f'; rr(g, X - 8, Y - 34, 16, 2.6, 1.2); g.fill(); rr(g, X - 5.4, Y - 43, 10.8, 10, 1.6); g.fill(); g.fillStyle = '#d8364e'; g.fillRect(X - 5.4, Y - 36.4, 10.8, 2.2);
        // 위쪽 고드름
        for (let i = 0, x = 0; x < w; i++) { const a = 7 + sr(i + 2) * 9, l = 8 + sr(i + 6) * 25 * (Math.abs(x / w - .5) > .27 ? 1 : .45); g.beginPath(); g.moveTo(x, -2); g.quadraticCurveTo(x + a * .3, l * .6, x + a * .5, l); g.quadraticCurveTo(x + a * .7, l * .6, x + a, -2); g.closePath(); g.fillStyle = lin(g, x, 0, x + a, 0, ['rgba(255,255,255,.95)', 'rgba(190,220,255,.72)', 'rgba(130,176,236,.7)']); g.fill(); x += a * .86; } g.fillStyle = lin(g, 0, 0, 0, 10, ['#ffffff', '#dbe9fd']); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 7); for (let X2 = 0; X2 <= w; X2 += 8) g.lineTo(X2, 7 + Math.sin(X2 * .06) * 2 + Math.sin(X2 * .15) * 1.2); g.lineTo(w, 0); g.closePath(); g.fill();
      },
      tile(g, i) {
        const O = () => rr(g, 4, 5, 92, 88, 13); rr(g, 4, 11, 92, 87, 13); g.fillStyle = lin(g, 0, 60, 0, 100, ['#7fb0ec', '#3f74bd']); g.fill(); O(); g.fillStyle = lin(g, 0, 0, 100, 100, ['#ffffff', '#d3e9ff', '#a8cffa', '#d9ecff']); g.fill();
        inside(g, O, () => {
          // 얼음 속 금과 공기 방울
          g.lineWidth = 1; for (let k = 0; k < 5; k++) { let x = sr(i * 7 + k) * 100, y = sr(i * 3 + k + 9) * 100; g.beginPath(); g.moveTo(x, y); for (let t = 0; t < 4; t++) { x += (sr(k * 5 + t + i) - .5) * 38; y += (sr(k * 7 + t + i + 3) - .5) * 38; g.lineTo(x, y); } g.strokeStyle = k % 2 ? 'rgba(255,255,255,.75)' : 'rgba(80,136,208,.3)'; g.stroke(); } specks(g, 100, 100, 16, (x, y, k) => { disc(g, x, y, .6 + k * 1.7); g.fillStyle = 'rgba(255,255,255,.62)'; g.fill(); }, i * 13);
          g.save(); g.translate(50, 52); g.rotate(i * .26); flake(g, 43, i, 'rgba(66,128,214,.26)', 5); g.translate(-.6, -.8); flake(g, 43, i, 'rgba(255,255,255,.95)', 3); g.restore();
          g.fillStyle = rad(g, 50, 51, 30, ['rgba(236,246,255,.94)', 'rgba(230,243,255,.72)', 'rgba(230,243,255,0)']); g.fillRect(15, 15, 72, 74);
          g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.moveTo(4, 74); g.lineTo(4, 50); g.lineTo(44, 5); g.lineTo(62, 5); g.closePath(); g.globalAlpha = .5; g.fill(); g.globalAlpha = 1;
        }); bevel(g, O, 3, 'rgba(255,255,255,.95)', 'rgba(56,112,196,.5)'); O(); g.lineWidth = 1.3; g.strokeStyle = '#5f97dd'; g.stroke();
        // 소복이 쌓인 눈 모자
        const Y = x => 12 + 4.5 * Math.sin(x * .13 + i * 1.9) + 3 * Math.sin(x * .29 + i), H = d => { g.beginPath(); g.moveTo(1.5, 9); g.bezierCurveTo(4, -1, 22, 1.4, 34, .8); g.bezierCurveTo(56, -1.2, 80, .4, 92, 2); g.quadraticCurveTo(99, 4, 98.5, 11); for (let x = 98; x >= 2; x -= 3) g.lineTo(x, Y(x) + d); g.closePath(); }; g.save(); g.translate(0, 2.4); H(0); g.fillStyle = 'rgba(70,120,196,.42)'; g.fill(); g.restore(); H(0); g.fillStyle = lin(g, 0, 0, 0, 20, ['#ffffff', '#ffffff', '#cfe2fa']); g.fill();
        // 아래 작은 고드름
        for (let k = 0; k < 4; k++) { const x = 16 + k * 21 + sr(i * 3 + k) * 8, l = 3 + sr(i + k * 3) * 4; g.beginPath(); g.moveTo(x - 2.6, 94); g.lineTo(x, 94 + l + 1); g.lineTo(x + 2.6, 94); g.closePath(); g.fillStyle = 'rgba(214,234,255,.95)'; g.fill(); }
      },
      op(g, w, h) { rr(g, 1.5, 5, w - 3, h - 6, 15); g.fillStyle = '#7ea6dc'; g.fill(); const P = () => rr(g, 1.5, 1.5, w - 3, h - 6, 15); P(); g.fillStyle = lin(g, 0, 0, 0, h, ['#ffffff', '#f1f7ff', '#cfe1f8']); g.fill(); bevel(g, P, 2.4, 'rgba(255,255,255,1)', 'rgba(110,156,220,.45)'); inside(g, P, () => specks(g, w, h, 26, (x, y, k) => { g.fillStyle = `rgba(130,172,232,${.2 + k * .3})`; g.fillRect(x, y, 1.1, 1.1); }, 3)); P(); g.lineWidth = 1.1; g.strokeStyle = '#8fb3e6'; g.stroke(); },
      sign(g, w, h) {
        const P = () => rr(g, 5, 7, w - 10, h - 13, 15); g.save(); g.translate(0, 4.5); P(); g.fillStyle = '#5c8fd0'; g.fill(); g.restore(); P(); g.fillStyle = lin(g, 0, 0, w, h, ['#ffffff', '#e8f3ff', '#cfe4fd', '#f2f8ff']); g.fill(); inside(g, P, () => { for (const [x, y, r, k] of [[w * .1, h * .72, 22, 0], [w * .92, h * .34, 26, 1]]) { g.save(); g.translate(x, y); g.rotate(.3); flake(g, r, k, 'rgba(120,172,236,.5)', 2); g.restore(); } }); bevel(g, P, 3, 'rgba(255,255,255,1)', 'rgba(96,150,220,.45)'); P(); g.lineWidth = 1.4; g.strokeStyle = '#6fa2e2'; g.stroke();
        const Y = x => 13 + 3.6 * Math.sin(x * .075) + 2.4 * Math.sin(x * .19 + 2), H = () => { g.beginPath(); g.moveTo(1, 12); g.bezierCurveTo(3, 0, 24, 3, 40, 2); g.bezierCurveTo(w * .5, -1.5, w * .8, 2, w - 14, 3); g.quadraticCurveTo(w, 5, w - 1, 13); for (let x = w - 2; x >= 2; x -= 4) g.lineTo(x, Y(x)); g.closePath(); }; g.save(); g.translate(0, 2.6); H(); g.fillStyle = 'rgba(80,130,204,.4)'; g.fill(); g.restore(); H(); g.fillStyle = lin(g, 0, 0, 0, 19, ['#ffffff', '#ffffff', '#d3e4fa']); g.fill();
      },
      fx: { n: 30, draw(g, p, t, w, h) { const u = (t * (.05 + p.v * .06) + p.b) % 1, y = u * (h + 16) - 8, x = p.a * w + Math.sin(t * (.5 + p.v) + p.c * 20) * 13; g.globalAlpha = .95; if (p.c > .72) { g.save(); g.translate(x, y); g.rotate(t * (p.v - .5) + p.c * 9); flake(g, 3.4 + p.c * 3.4, (p.a * 4) | 0, '#ffffff', 1.05); g.restore(); } else { const r = 1 + p.c * 2.1; disc(g, x, y, r); g.fillStyle = '#fff'; g.fill(); } } },
    },
  };
  // 분필 가루: 그린 선에서 알갱이를 뜯어낸다(k = 남는 정도)
  function rub(g, w, h, k, s, css) { g.save(); if (!css) g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; const n = Math.round(w * h * (css ? .22 : .06)); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${(1 - k) * (.5 + sr(i + s) * 1.6)})`; const z = .5 + sr(i * 3 + s) * 1.3; g.fillRect(sr(i * 1.31 + s) * w, sr(i * 1.77 + s + 9) * h, z, z * .8); } g.restore(); }
  // ───────── 화면에 입히기 ─────────
  const CSS = `
.np.np-x{border-color:transparent;background:none;box-shadow:0 10px 28px #0005;padding-bottom:${FLOOR + 10}px;isolation:isolate}
.np>.np-scene,.np>.np-fxc{position:absolute;left:-2px;top:-2px;width:calc(100% + 4px);height:calc(100% + 4px);border-radius:18px;z-index:-1;pointer-events:none;animation:npsc .4s ease-out}@keyframes npsc{0%{opacity:0}}
.np.np-x .np-board,.np.np-x .np-start{background:none}
@supports selector(:has(*)){.np.np-x .np-board:has(>.np-start:not([hidden]))>:not(.np-start){visibility:hidden}}
@supports not selector(:has(*)){.np.np-x .np-start{background:var(--nbg)}}
.np.np-x .np-top{background:#0000006b;color:#fff;border-radius:12px;padding:6px 12px}.np.np-x .np-dots i:not(.g):not(.y):not(.r){border-color:#fff}.np.np-lt .np-dots i:not(.g):not(.y):not(.r){border-color:var(--nox)}
/* 테마 글꼴은 숫자와 연산에만. 안내 글은 사이트 글꼴이라야 잘 읽힌다 */
.np.np-x{--nf:inherit}.np.np-x .np-target b,.np.np-x .np-tile,.np.np-x .np-op{font-family:var(--tf)}
.np.np-x .np-start p,.np.np-x .np-start .np-sol{text-shadow:0 1px 3px #000c,0 0 8px #000a;opacity:1}
.np.np-x .np-target{border:0;background:var(--sgn) 50% 50%/100% 100% no-repeat;box-shadow:none;filter:drop-shadow(0 6px 7px #0006);padding:15px 34px 14px;min-width:176px;border-radius:18px}
.np.np-x .np-target small{opacity:1}
.np.np-x .np-target.ok{box-shadow:0 0 0 4px #3ddc84,0 0 30px #3ddc84}.np.np-x .np-target.no,.np.np-x .np-target.gv{box-shadow:0 0 0 4px #ff3d9a,0 0 24px #ff3d9a}
.np.np-x .np-tile{border:0;background:var(--ti,var(--t0)) 50% 0/100% 100% no-repeat;box-shadow:none;filter:drop-shadow(0 6px 5px #0006);color:var(--dc,var(--d0));text-shadow:var(--ds);padding:0 0 5px;border-radius:15%;font-size:clamp(23px,7.4vw,36px)}
.np.np-x .np-tile:nth-child(4n+2),.np-x .np-tile[data-t="1"]{--ti:var(--t1);--dc:var(--d1);--k:1}.np.np-x .np-tile:nth-child(4n+3),.np-x .np-tile[data-t="2"]{--ti:var(--t2);--dc:var(--d2);--k:2}.np.np-x .np-tile:nth-child(4n+4),.np-x .np-tile[data-t="3"]{--ti:var(--t3);--dc:var(--d3);--k:3}.np.np-x .np-tile.np-fly:not([data-t]),.np.np-x .np-tile.np-fly[data-t="0"]{--ti:var(--t0);--dc:var(--d0)}
/* 날아가는 타일은 판 끝에 붙어서 '몇째 자식' 색이 섞인다: 떠난 칸의 색을 그대로 */
.np.np-x .np-tile.np-fly[data-t="1"]{--ti:var(--t1);--dc:var(--d1)}.np.np-x .np-tile.np-fly[data-t="2"]{--ti:var(--t2);--dc:var(--d2)}.np.np-x .np-tile.np-fly[data-t="3"]{--ti:var(--t3);--dc:var(--d3)}
.np.np-x .np-tile:active{transform:translateY(4px);filter:drop-shadow(0 2px 2px #0007)}
.np.np-x .np-tile.sel{outline:4px solid var(--ng);outline-offset:1px;box-shadow:none;filter:drop-shadow(0 11px 7px #0007) drop-shadow(0 0 8px var(--ng))}
.np.np-x .np-tile.gone{background:#0000001f;border:2px dashed #ffffff5e;filter:none;box-shadow:inset 0 3px 8px #0004}
.np.np-x .np-tile.no{box-shadow:0 0 0 4px #ff3d9a,0 0 22px #ff3d9a}
.np.np-x .np-tile.hint,.np.np-x .np-op.hint{animation:nphintx 1s 3}@keyframes nphintx{0%,100%{box-shadow:0 0 0 0 #fff0}35%,65%{box-shadow:0 0 0 4px #fff,0 0 0 8px var(--ng),0 0 24px 6px var(--ng)}}
.np.np-x .np-op{border:0;background:var(--opb) 50% 0/100% 100% no-repeat;box-shadow:none;filter:drop-shadow(0 4px 3px #0005);padding:0 0 6px;min-height:52px}
.np.np-x .np-op.sel{background:var(--opb) 50% 0/100% 100% no-repeat;color:var(--nox);outline:4px solid var(--ng);outline-offset:0;filter:drop-shadow(0 0 9px var(--ng))}
.np.np-x .np-ctl button{background:#0000006b;border-color:#ffffff4d;color:#fff;opacity:1}.np.np-x .np-log li{background:#0000007a;border-color:#ffffff4d;color:#fff}
.np.np-x .np-msg:not(:empty){width:max-content;max-width:100%;margin-inline:auto;padding:1px 12px;border-radius:11px;background:#000000a8;color:#fff}.np.np-x .np-msg.err{color:#ff9fcb}
.np.np-x .np-res{background:#00000082;border-radius:14px;padding:6px 10px 12px;margin-top:8px}
.np.np-lt .np-top,.np.np-lt .np-ctl button,.np.np-lt .np-log li{background:#ffffffd6;color:var(--nox);border-color:color-mix(in srgb,var(--nox) 34%,transparent)}
.np.np-lt .np-msg:not(:empty){background:#ffffffe6;color:var(--nox)}.np.np-lt .np-msg.err{color:#c4125f}.np.np-lt .np-res{background:#ffffffd9}.np.np-lt .np-tile.gone{background:#ffffff4d;border-color:color-mix(in srgb,var(--nox) 40%,transparent)}
.np.np-lt .np-start p,.np.np-lt .np-start .np-sol{text-shadow:0 0 6px #fff,0 0 6px #fff,0 0 12px #fff}
.np.np-x{--tf:Jua,Pretendard,system-ui,sans-serif}.np.np-x.np-t-gold{--tf:"Black Han Sans",Pretendard,system-ui,sans-serif}
/* 연산 넷은 테마가 달라도 서로 다르게 읽혀야 한다: 검은 한 산스의 ÷ 는 점이 가로줄에 붙어 굵은 + 로 보인다 */
.np.np-x.np-t-gold .np-op{--tf:Jua,Pretendard,system-ui,sans-serif}
.np.np-x.np-t-sea .np-tile{border-radius:43%}.np.np-x.np-t-candy .np-tile{border-radius:26%}.np.np-x.np-t-sea .np-op,.np.np-x.np-t-snow .np-op{border-radius:17px}
.np.np-x.np-t-wood .np-target b,.np.np-x.np-t-snow .np-target b,.np.np-x.np-t-candy .np-target b{color:var(--sg);text-shadow:0 1.5px 0 #fffc}.np.np-x.np-t-wood .np-target small{color:#6a3a12}
.np.np-x.np-t-chalk .np-target b,.np.np-x.np-t-chalk .np-tile span,.np.np-x.np-t-chalk .np-op{text-shadow:none}.np.np-x.np-t-chalk .np-target b,.np.np-x.np-t-chalk .np-tile span{-webkit-mask:var(--rub) 0 0/90px 90px;mask:var(--rub) 0 0/90px 90px}
.np.np-x.np-t-chalk .np-tile,.np.np-x.np-t-chalk .np-target,.np.np-x.np-t-chalk .np-op{filter:none}.np.np-x.np-t-chalk .np-tile{padding-bottom:0}.np.np-x.np-t-chalk .np-op{padding-bottom:2px}
.np.np-x.np-t-gold .np-target b{background:linear-gradient(180deg,#fffbe0 12%,#ffe07a 42%,#d9921a 58%,#ffe9a0 84%);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 0 #4a2600) drop-shadow(0 0 9px #ffc84a88)}
.np.np-x.np-t-gold .np-tile::after{content:"";position:absolute;inset:2% 3% 9%;border-radius:9%;background:linear-gradient(105deg,#fff0 42%,#ffffffb8 50%,#fff0 58%) 210% 0/260% 100% no-repeat;animation:npshine 5.5s calc(var(--k,0)*.22s) infinite;pointer-events:none}.np.np-x.np-t-gold .np-tile.gone::after{display:none}
@keyframes npshine{0%,64%{background-position:210% 0}88%,100%{background-position:-110% 0}}
@media(hover:hover) and (pointer:fine){.np.np-x .np-tile[data-k]::before{left:9%;top:8%}}
@media(min-width:700px){.np.np-x .np-tile{font-size:46px;padding-bottom:9px}.np.np-x .np-target{padding:17px 40px 17px;min-width:210px}}
@media(orientation:landscape) and (max-height:480px){.np.np-x{padding-bottom:16px}.np.np-x .np-tile{font-size:28px;padding-bottom:3px}.np.np-x .np-target{padding:12px 22px 12px;min-width:140px}.np.np-x .np-op{min-height:46px}}
/* 자릿수가 늘면 글씨를 줄여 타일 안에 담는다(옆 타일로 넘치지 않게) */
.np.np-x .np-tile[data-n="3"]{font-size:clamp(20px,6.6vw,33px)}.np.np-x .np-tile[data-n="4"]{font-size:clamp(16px,5.3vw,27px)}.np.np-x .np-tile[data-n="5"]{font-size:clamp(13px,4.4vw,22px)}.np.np-x .np-tile[data-n="6"]{font-size:clamp(11px,3.7vw,19px)}
@media(min-width:700px){.np.np-x .np-tile[data-n="3"]{font-size:44px}.np.np-x .np-tile[data-n="4"]{font-size:38px}.np.np-x .np-tile[data-n="5"]{font-size:31px}.np.np-x .np-tile[data-n="6"]{font-size:26px}}
@media(orientation:landscape) and (max-height:480px){.np.np-x .np-tile[data-n="3"]{font-size:24px}.np.np-x .np-tile[data-n="4"]{font-size:18px}.np.np-x .np-tile[data-n="5"]{font-size:15px}.np.np-x .np-tile[data-n="6"]{font-size:12.5px}}`;
  const N = { id: '', root: null };
  const url = c => new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)), 'image/png'));
  function scene() {
    const r = N.root, T = TH[N.id]; if (!T) return; const w = r.offsetWidth, h = r.offsetHeight; if (!w || !h) return; N.w = w; N.h = h;
    const k = Math.min(DPR, 2), c = N.bg; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; T.bg(g, w, h);
    N.fx.width = Math.round(w * k); N.fx.height = Math.round(h * k); N.k = k; paint(0);
  }
  async function pieces() {
    const r = N.root, id = N.id, T = TH[id], tile = r.querySelector('.np-tiles .np-tile'), op = r.querySelector('.np-op'), tg = r.querySelector('.np-target'), s = Math.max(60, (tile && tile.offsetWidth) || 84); N.s = s;
    const jobs = []; for (let i = 0; i < 4; i++) { const [c, g] = mk(100, 100, s * DPR / 100); T.tile(g, i); jobs.push(url(c)); }
    const ow = (op && op.offsetWidth) || 80, oh = Math.max(46, (op && op.offsetHeight) || 52), [oc, og] = mk(ow, oh, DPR); T.op(og, ow, oh); jobs.push(url(oc)); const sw = Math.max(140, (tg && tg.offsetWidth) || 176), sh = Math.max(80, (tg && tg.offsetHeight) || 110), [sc, sg] = mk(sw, sh, DPR); T.sign(sg, sw, sh); jobs.push(url(sc));
    if (T.chalk) { const [c, g] = mk(90, 90, 2); g.fillStyle = '#000'; g.fillRect(0, 0, 90, 90); rub(g, 90, 90, .5, 2, 1); jobs.push(url(c)); }
    const U = await Promise.all(jobs); if (N.id !== id) { U.forEach(u => URL.revokeObjectURL(u)); return false; }
    const old = N.U; N.U = U; ['--t0', '--t1', '--t2', '--t3', '--opb', '--sgn', '--rub'].forEach((k, i) => { if (U[i]) r.style.setProperty(k, `url("${U[i]}")`); }); if (old) setTimeout(() => old.forEach(u => URL.revokeObjectURL(u)), 800);
    T.css.split(';').forEach(q => { const [k, v] = q.split(':'); if (k) r.style.setProperty(k.trim(), v.trim()); }); T.digit.forEach((d, i) => r.style.setProperty('--d' + i, d)); r.style.setProperty('--ds', T.ds); return true;
  }
  function paint(t) { const T = TH[N.id]; if (!T || !N.fx) return; const g = N.fx.getContext('2d'); g.setTransform(N.k, 0, 0, N.k, 0, 0); g.clearRect(0, 0, N.w, N.h); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < T.fx.n; i++) T.fx.draw(g, N.P[i], t, N.w, N.h); g.globalAlpha = 1; }
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function loop(now) { N.raf = 0; if (!N.id || !N.see || document.hidden) return; if (!N.t0 || now - N.t0 > 31) { N.t0 = now; paint(now / 1000); } N.raf = requestAnimationFrame(loop); }
  const wake = () => { if (N.id && N.see && !calm && !N.raf && !document.hidden) N.raf = requestAnimationFrame(loop); };
  const PROPS = ['--t0', '--t1', '--t2', '--t3', '--opb', '--sgn', '--rub', '--d0', '--d1', '--d2', '--d3', '--ds', '--ng', '--nox', '--sg', '--nd'];
  // id = 테마('base' 면 원래 모습으로). 그림이 다 준비된 뒤에 한 번에 갈아입는다
  async function set(root, id) {
    const T = TH[id]; if (N.id === (T ? id : '') && N.root === root) return;
    // 칸 높이가 달라져도 보고 있던 상점 카드는 제자리에(커진 만큼 화면도 같이 움직인다)
    const wear = c => { const s = document.getElementById('gshop'), y = s && s.getBoundingClientRect().top; root.className = 'np' + c; if (s && y < innerHeight && (scrollY > 0 || s.contains(document.activeElement))) { const q = s.getBoundingClientRect().top - y; if (Math.abs(q) > .5) scrollBy({ top: q, behavior: 'instant' }); } };
    if (!N.css) { N.css = document.createElement('style'); N.css.textContent = CSS; document.head.appendChild(N.css); }
    N.root = root; N.id = T ? id : ''; if (!T) { wear(''); [N.bg, N.fx].forEach(c => c && c.remove()); N.bg = N.fx = null; PROPS.forEach(p => root.style.removeProperty(p)); if (N.U) { N.U.forEach(u => URL.revokeObjectURL(u)); N.U = null; } return; }
    N.P = Array.from({ length: T.fx.n }, (_, i) => ({ a: sr(i * 3 + 1), b: sr(i * 5 + 2), c: sr(i * 7 + 4), v: sr(i * 11 + 6) }));
    if (!N.bg) { N.bg = document.createElement('canvas'); N.bg.className = 'np-scene'; N.fx = document.createElement('canvas'); N.fx.className = 'np-fxc'; [N.bg, N.fx].forEach(c => c.setAttribute('aria-hidden', 'true')); root.prepend(N.bg, N.fx); }
    if (!(await pieces())) return; wear(` np-t-${id} np-x${T.light ? ' np-lt' : ''}`); scene();
    if (!N.ro) { let q = 0; N.ro = new ResizeObserver(() => { clearTimeout(q); q = setTimeout(() => { if (!N.id) return; const t = N.root.querySelector('.np-tiles .np-tile'); if (t && t.offsetWidth && Math.abs(t.offsetWidth - N.s) > 5) pieces(); if (Math.abs(N.root.offsetWidth - N.w) > 1 || Math.abs(N.root.offsetHeight - N.h) > 1) scene(); }, 90); }); N.ro.observe(root); N.see = true; if (window.IntersectionObserver) new IntersectionObserver(e => { N.see = e[e.length - 1].isIntersecting; wake(); }).observe(root); document.addEventListener('visibilitychange', wake); }
    wake();
  }
  window.NPTiles = { set };
})();

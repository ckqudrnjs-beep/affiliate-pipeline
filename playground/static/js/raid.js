/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 네온 레이드 — 5락실 오리지널 횡스크롤 액션 RPG (2026-11-14, 정식 11/14)
   직업 5종(기사·요정·마법사·아처·부두술사), 4장 20스테이지(장마다 4방 + 보스)·이야기 대화, 꼬마 동료·모험단 레벨·도감.
   그림·소리·음악 모두 코드로 생성. 특정 기존 게임의 이름·캐릭터·그림·스킬·UI·음악을 쓰지 않는다. */
(function () {
'use strict';
const DEBUG = /nrdebug/.test(location.hash);
const TAU = Math.PI * 2, STEP = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const FONT_K = '"Black Han Sans","Noto Sans KR",system-ui,sans-serif', FONT_N = '"Press Start 2P",monospace';

/* =================== 그림: 곡선 실루엣 + 셀 음영 + 림 라이트 + 외곽선 =================== */
function lg(g, x0, y0, x1, y1, st) { const q = g.createLinearGradient(x0, y0, x1, y1); for (const s of st) q.addColorStop(s[0], s[1]); return q; }
function rg(g, x, y, r0, r1, st) { const q = g.createRadialGradient(x, y, r0, x, y, r1); for (const s of st) q.addColorStop(s[0], s[1]); return q; }
function smooth(g, p, closed, t) {
  t = t == null ? .5 : t; const n = p.length; g.moveTo(p[0][0], p[0][1]);
  const get = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)], m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3, p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
function shape(g, p, fill, t) { g.beginPath(); smooth(g, p, true, t); g.fillStyle = fill; g.fill(); }
function curve(g, p, col, w) { g.beginPath(); smooth(g, p, false); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function limb(g, a, b, r1, r2, fill, bulge) {
  bulge = bulge || 1.12; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  const rm = (r1 + r2) / 2 * bulge, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  shape(g, [[a[0] + nx * r1, a[1] + ny * r1], [mx + nx * rm, my + ny * rm], [b[0] + nx * r2, b[1] + ny * r2], [b[0] + ux * r2 * .9, b[1] + uy * r2 * .9], [b[0] - nx * r2, b[1] - ny * r2], [mx - nx * rm * .92, my - ny * rm * .92], [a[0] - nx * r1, a[1] - ny * r1], [a[0] - ux * r1 * .8, a[1] - uy * r1 * .8]], fill);
}
function dot(g, x, y, r, col) { g.save(); g.shadowColor = col; g.shadowBlur = r * 3; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
function face(g, skin, eye, noEye) { // 머리 좌표계: 원점 = 머리 중심
  shape(g, [[1, -15], [-9, -11], [-11, -1], [-7, 9], [2, 13], [9, 10], [12, 3], [12, -6], [9, -13]], skin);
  g.fillStyle = 'rgba(120,60,60,.18)'; g.beginPath(); g.ellipse(6, 5, 4, 2.4, 0, 0, TAU); g.fill();
  if (noEye) return;
  g.fillStyle = '#1a1426'; g.beginPath(); g.ellipse(7, -1, 2.6, 3.4, 0, 0, TAU); g.fill();
  g.fillStyle = eye; g.beginPath(); g.ellipse(7.3, 0, 1.8, 2.2, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(6.4, -1.8, .9, 0, TAU); g.fill();
  curve(g, [[3, -6], [7, -7], [10.5, -5.5]], 'rgba(30,20,40,.85)', 1.3);
}
function boot(g, f, col) { shape(g, [[f[0] - 8, f[1] - 9], [f[0] + 12, f[1] - 9], [f[0] + 15, f[1]], [f[0] - 9, f[1]]], col); }

/* ---------- 자세(뼈대). 발 = (0,0), 오른쪽 보기, 키 약 180 ---------- */
// aF/aB: [팔꿈치 - 어깨, 손 - 팔꿈치], 다리는 절대 좌표
const POSE = {
  idle: { hip: [0, -88], lean: 0, aB: [[-6, 24], [4, 22]], aF: [[8, 24], [8, 16]], kB: [-8, -48], fB: [-12, 0], kF: [10, -46], fF: [14, 0], w: -.25, cape: 0 },
  idle2: { hip: [0, -86], lean: .02, aB: [[-6, 24], [5, 21]], aF: [[8, 23], [9, 15]], kB: [-8, -47], fB: [-12, 0], kF: [11, -45], fF: [14, 0], w: -.22, cape: .1 },
  run0: { hip: [2, -90], lean: .16, aB: [[10, 20], [12, 6]], aF: [[-12, 20], [-4, 18]], kB: [-14, -52], fB: [-34, -14], kF: [22, -54], fF: [26, -4], w: .5, cape: 1 },
  run1: { hip: [2, -94], lean: .14, aB: [[2, 24], [10, 12]], aF: [[-4, 24], [4, 18]], kB: [-4, -56], fB: [-8, -22], kF: [10, -50], fF: [4, 0], w: .2, cape: .8 },
  run2: { hip: [2, -90], lean: .16, aB: [[-12, 20], [-4, 18]], aF: [[10, 20], [12, 6]], kB: [22, -54], fB: [26, -4], kF: [-14, -52], fF: [-34, -14], w: -.6, cape: 1 },
  run3: { hip: [2, -94], lean: .14, aB: [[-4, 24], [4, 18]], aF: [[2, 24], [10, 12]], kB: [10, -50], fB: [4, 0], kF: [-4, -56], fF: [-8, -22], w: -.2, cape: .8 },
  jump: { hip: [0, -96], lean: -.05, aB: [[-14, 14], [-8, -12]], aF: [[14, 10], [14, -8]], kB: [-12, -64], fB: [-22, -36], kF: [14, -70], fF: [8, -40], w: -.9, cape: .7 },
  fall: { hip: [0, -92], lean: .08, aB: [[-14, 18], [-10, 14]], aF: [[16, 14], [14, 14]], kB: [-8, -52], fB: [-16, -14], kF: [16, -58], fF: [16, -18], w: .3, cape: 1 },
  hurt: { hip: [-6, -84], lean: -.3, aB: [[-14, 18], [-12, 16]], aF: [[-4, 22], [-12, 12]], kB: [-12, -44], fB: [-22, 0], kF: [6, -44], fF: [14, 0], w: .6, cape: .6, hurt: 1 },
  dash: { hip: [6, -76], lean: .45, aB: [[-14, 12], [-16, 6]], aF: [[-10, 16], [-16, 10]], kB: [-26, -40], fB: [-50, -6], kF: [26, -38], fF: [30, 0], w: 1.2, cape: 1 },
  c1a: { hip: [-2, -86], lean: -.1, aB: [[-10, 20], [8, 6]], aF: [[-14, -6], [-10, -18]], kB: [-12, -46], fB: [-22, 0], kF: [12, -46], fF: [20, 0], w: -2.4, cape: .3 },
  c1b: { hip: [6, -80], lean: .3, aB: [[-14, 14], [-14, 10]], aF: [[16, 10], [22, 6]], kB: [-22, -42], fB: [-40, 0], kF: [24, -42], fF: [32, 0], w: .25, cape: 1 },
  c2a: { hip: [2, -84], lean: .2, aB: [[-14, 14], [-10, 12]], aF: [[14, 14], [10, 18]], kB: [-18, -44], fB: [-32, 0], kF: [20, -44], fF: [28, 0], w: 1.3, cape: .8 },
  c2b: { hip: [4, -82], lean: .05, aB: [[-6, 22], [6, 10]], aF: [[16, -10], [16, -14]], kB: [-20, -44], fB: [-34, 0], kF: [22, -44], fF: [30, 0], w: -1.1, cape: 1 },
  c3a: { hip: [-4, -88], lean: -.2, aB: [[-16, 6], [-12, -12]], aF: [[6, -18], [-4, -18]], kB: [-12, -48], fB: [-20, 0], kF: [10, -48], fF: [16, 0], w: -2.0, cape: .4 },
  c3b: { hip: [10, -70], lean: .55, aB: [[-14, 16], [-18, 8]], aF: [[18, 12], [22, 16]], kB: [-28, -36], fB: [-50, 0], kF: [28, -36], fF: [36, 0], w: .9, cape: 1 },
  cast: { hip: [-2, -88], lean: -.06, aB: [[-10, 22], [-2, 18]], aF: [[18, 2], [20, -2]], kB: [-14, -46], fB: [-22, 0], kF: [12, -46], fF: [18, 0], w: -.1, cape: .5, cast: 1 },
  up: { hip: [2, -92], lean: -.12, aB: [[-12, 18], [-8, 16]], aF: [[12, -16], [6, -20]], kB: [-12, -50], fB: [-18, 0], kF: [14, -52], fF: [20, -6], w: -1.7, cape: .8 },
  spin: { hip: [0, -84], lean: 0, aB: [[-20, 0], [-20, 2]], aF: [[20, 0], [22, 2]], kB: [-16, -44], fB: [-26, 0], kF: [16, -44], fF: [26, 0], w: 0, cape: 1 },
  ult: { hip: [0, -92], lean: -.08, aB: [[-14, -14], [-6, -20]], aF: [[12, -16], [4, -20]], kB: [-14, -48], fB: [-22, 0], kF: [14, -48], fF: [22, 0], w: -1.57, cape: 1, cast: 1 },
};
const FRAMES = Object.keys(POSE);
function rot(J, p) { const c = Math.cos(J.lean), s = Math.sin(J.lean); return [J.hip[0] + p[0] * c - p[1] * s, J.hip[1] + p[0] * s + p[1] * c]; }
function joints(name) {
  const P = POSE[name], J = { hip: P.hip, lean: P.lean, w: P.w, cape: P.cape, cast: P.cast, hurt: P.hurt, name };
  J.sF = rot(J, [14, -48]); J.sB = rot(J, [-12, -46]); J.hd = rot(J, [3, -72]);
  J.eF = [J.sF[0] + P.aF[0][0], J.sF[1] + P.aF[0][1]]; J.hF = [J.eF[0] + P.aF[1][0], J.eF[1] + P.aF[1][1]];
  J.eB = [J.sB[0] + P.aB[0][0], J.sB[1] + P.aB[0][1]]; J.hB = [J.eB[0] + P.aB[1][0], J.eB[1] + P.aB[1][1]];
  J.rF = rot(J, [6, 2]); J.rB = rot(J, [-6, 2]); J.kF = P.kF; J.fF = P.fF; J.kB = P.kB; J.fB = P.fB; return J;
}
function body(g, J) { g.translate(J.hip[0], J.hip[1]); g.rotate(J.lean); g.translate(0, 88); } // 원래 좌표 그대로 그리기
function headT(g, J) { g.translate(J.hd[0], J.hd[1]); g.rotate(J.lean * .5 + (J.hurt ? -.25 : 0)); }
function legs(g, J, cB, cF, shoe, rB, rF) {
  limb(g, J.rB, J.kB, rB || 9, 7, cB); limb(g, J.kB, J.fB, 7, 6, cB); boot(g, J.fB, shoe);
  J._front = () => { limb(g, J.rF, J.kF, rF || 10, 8, cF); limb(g, J.kF, J.fF, 8, 6, cF); boot(g, J.fF, shoe); };
}
function arm(g, s, e, h, cU, cL, hand, r) { r = r || 7; limb(g, s, e, r, r - 1.5, cU); limb(g, e, h, r - 1.5, r - 2, cL); if (hand) { g.fillStyle = hand; g.beginPath(); g.arc(h[0], h[1], r - 2.6, 0, TAU); g.fill(); } }
function cape(g, J, a, b, fill) { const t = J.cape || 0; shape(g, a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]), fill); }

const ART = {};
ART.knight = (g, J) => {
  g.save(); body(g, J); cape(g, J, [[-14, -138], [-28, -110], [-36, -60], [-40, -8], [-18, -14], [-4, -40], [4, -92], [8, -136]], [[-14, -138], [-40, -120], [-72, -80], [-92, -30], [-70, -24], [-48, -48], [-30, -70], [-8, -96], [8, -136]], lg(g, 0, -140, 0, 0, [[0, '#b3203f'], [1, '#5a0c22']])); g.restore();
  legs(g, J, '#3b4766', '#8e9cc0', '#232b42');
  arm(g, J.sB, J.eB, J.hB, '#566586', '#4a5878', '#3a4462');
  g.save(); body(g, J);
  shape(g, [[-14, -140], [0, -144], [16, -140], [19, -124], [13, -104], [16, -88], [0, -82], [-14, -88], [-12, -104], [-17, -124]], lg(g, -16, 0, 18, 0, [[0, '#7d8db3'], [.55, '#c9d6ef'], [1, '#8f9fc4']]));
  curve(g, [[-2, -140], [1, -118], [0, -94]], 'rgba(40,50,80,.5)', 1.4); curve(g, [[-12, -104], [0, -101], [13, -104]], '#5cf2ff', 2); dot(g, 1, -122, 3, '#5cf2ff');
  shape(g, [[-15, -92], [16, -92], [22, -66], [4, -62], [-16, -66]], lg(g, 0, -92, 0, -62, [[0, '#6c7ba0'], [1, '#3d4a6c']]));
  g.restore(); J._front();
  g.save(); body(g, J); shape(g, [[6, -146], [22, -147], [28, -136], [22, -126], [8, -130]], lg(g, 0, -148, 0, -126, [[0, '#e2ebff'], [1, '#7f90b8']])); shape(g, [[-6, -148], [10, -147], [12, -141], [-6, -140]], '#5a6788'); g.restore();
  g.save(); headT(g, J); face(g, '#f0c8a6', '#5cf2ff');
  shape(g, [[-15, -3], [-9, -16], [3, -18], [12, -11], [11, -3], [6, -7], [1, -2], [-5, -7], [-11, 3], [-15, 10]], '#c99a52'); curve(g, [[-7, -14], [0, -7]], 'rgba(255,240,200,.6)', 1.2); g.restore();
  arm(g, J.sF, J.eF, J.hF, '#9aa9cc', '#8494bb', '#5a6788', 8);
  g.save(); g.translate(J.hF[0], J.hF[1]); g.rotate(J.w + Math.PI / 2 + .3);
  g.fillStyle = '#3b2a1e'; g.fillRect(-3.5, -2, 7, 22); g.fillStyle = '#d9b45a'; g.beginPath(); g.roundRect(-14, -8, 28, 6, 3); g.fill();
  g.shadowColor = '#7df9ff'; g.shadowBlur = 16; shape(g, [[-6, -8], [6, -8], [5, -92], [0, -108], [-5, -92]], lg(g, -6, 0, 6, 0, [[0, '#bfefff'], [.5, '#ffffff'], [1, '#7fd8ff']])); g.restore();
};
ART.fairy = (g, J) => {
  g.save(); g.translate(0, -16); // 늘 살짝 떠 있음
  g.save(); body(g, J); const fl = J.name === 'idle2' || J.name.startsWith('run1') || J.name === 'run3' ? 1 : 0;
  [[-4, -120, -70, -170 + fl * 14, -56, -118, 'rgba(140,255,220,.5)'], [-4, -112, -62, -82 - fl * 8, -26, -92, 'rgba(190,150,255,.5)']].forEach(w => {
    g.save(); g.shadowColor = '#8ffff0'; g.shadowBlur = 12; shape(g, [[w[0], w[1]], [w[2] * .6, w[3] * .8 + 20], [w[2], w[3]], [w[4], w[5]], [w[0] - 6, w[1] + 6]], w[6]); g.restore();
    curve(g, [[w[0], w[1]], [w[2] * .7, w[3] * .85 + 12], [w[2] * .95, w[3] * .98]], 'rgba(230,255,250,.7)', 1);
  }); g.restore();
  legs(g, J, '#e9c4a6', '#f3d1b4', '#2f8f74', 7, 7);
  arm(g, J.sB, J.eB, J.hB, '#e2bc9e', '#e2bc9e', '#e2bc9e', 5.5);
  g.save(); body(g, J);
  shape(g, [[-11, -138], [12, -138], [10, -112], [18, -90], [26, -70], [10, -76], [2, -66], [-8, -76], [-24, -70], [-14, -92], [-10, -112]], lg(g, 0, -138, 0, -66, [[0, '#5df0c0'], [.6, '#22a88a'], [1, '#147060']]));
  curve(g, [[0, -110], [-6, -90], [-14, -74]], 'rgba(220,255,240,.5)', 1.2); curve(g, [[2, -108], [10, -88], [18, -74]], 'rgba(220,255,240,.5)', 1.2); dot(g, 1, -128, 2.4, '#ffe8a0');
  g.restore(); J._front();
  g.save(); headT(g, J);
  shape(g, [[-14, -12], [0, -20], [12, -12], [10, 8], [2, 8], [-10, 16], [-24, 40], [-32, 46], [-22, 18]], lg(g, 0, -20, 0, 46, [[0, '#ffd6f5'], [1, '#b78bff']]));
  face(g, '#f6d5bb', '#8f6bff');
  shape(g, [[-12, -8], [-4, -18], [8, -16], [14, -6], [8, -8], [2, -2], [-2, -8], [-10, 0]], '#ffc6ee'); curve(g, [[-2, -17], [5, -9]], 'rgba(255,255,255,.7)', 1.2);
  dot(g, -10, -12, 2.2, '#ffb3e6'); dot(g, -6, -14, 2, '#ffe8a0'); g.restore();
  arm(g, J.sF, J.eF, J.hF, '#f6d5bb', '#f6d5bb', '#f6d5bb', 5.5);
  g.save(); g.translate(J.hF[0], J.hF[1]); g.rotate(J.w * .7); g.shadowColor = '#a8fff0'; g.shadowBlur = 14;
  g.fillStyle = '#e9fff9'; g.fillRect(-46, -1.5, 100, 3); shape(g, [[52, -5], [72, 0], [52, 5], [56, 0]], '#ffffff'); g.restore();
  g.restore();
};
ART.mage = (g, J) => {
  g.save(); g.translate(J.hB[0], J.hB[1]); g.rotate(-.12 + J.lean * .5 + (J.cast ? -.2 : 0));
  g.fillStyle = '#4e3520'; g.beginPath(); g.roundRect(-2.5, -70, 5, 160, 2); g.fill();
  shape(g, [[0, -76], [-9, -84], [-8, -98], [0, -90], [8, -98], [9, -84]], '#d9b45a');
  g.shadowColor = '#c17dff'; g.shadowBlur = 22; shape(g, [[0, -118], [8, -100], [0, -86], [-8, -100]], lg(g, 0, -118, 0, -86, [[0, '#ffffff'], [.4, '#e3b8ff'], [1, '#8a3dff']])); g.restore();
  arm(g, J.sB, J.eB, J.hB, '#3a2466', '#3a2466', '#f0c8a6', 6.5);
  // 로브는 다리까지 덮음 → 다리는 신발만
  boot(g, J.fB, '#1e1236'); boot(g, J.fF, '#1e1236');
  g.save(); body(g, J); const sw = (J.fF[0] - J.fB[0]) * .3;
  shape(g, [[-12, -142], [12, -142], [18, -118], [16, -94], [24 + sw, -50], [32 + sw, -6], [8, -2], [-6, -6], [-22 - sw, -2], [-30 - sw, -8], [-20, -52], [-16, -96], [-18, -120]], lg(g, -30, 0, 32, 0, [[0, '#2a1650'], [.5, '#4b2a8c'], [1, '#2e185a']]));
  curve(g, [[2, -120], [6, -70], [10, -4]], '#e3c36a', 2.2); curve(g, [[-6, -96], [-12, -52], [-18, -6]], 'rgba(20,8,40,.6)', 2);
  shape(g, [[-14, -100], [16, -100], [16, -94], [-14, -94]], '#d9b45a'); dot(g, 2, -97, 2.6, '#c17dff');
  shape(g, [[-14, -146], [-20, -162], [-8, -150], [8, -150], [14, -160], [12, -144]], '#5d36a6'); g.restore();
  g.save(); headT(g, J); face(g, '#f0c8a6', '#c17dff');
  shape(g, [[-15, 2], [-13, -14], [-1, -20], [11, -14], [13, -4], [5, -8], [-3, -2], [-7, -6], [-11, 10], [-17, 20]], '#2b2f4f'); curve(g, [[-5, -18], [5, -10]], 'rgba(200,210,255,.5)', 1.2); g.restore();
  arm(g, J.sF, J.eF, J.hF, '#5232a0', '#5232a0', '#f0c8a6', 7);
  if (J.cast) { dot(g, J.hF[0] + 10, J.hF[1], 5, '#f3dcff'); g.strokeStyle = 'rgba(210,160,255,.7)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(J.hF[0] + 12, J.hF[1], 7, 14, 0, 0, TAU); g.stroke(); }
};
ART.archer = (g, J) => {
  g.save(); body(g, J); cape(g, J, [[-12, -140], [-30, -118], [-38, -92], [-22, -96], [-8, -110], [6, -138]], [[-12, -140], [-40, -124], [-58, -100], [-36, -100], [-12, -112], [6, -138]], lg(g, 0, -140, 0, -92, [[0, '#2f5a3a'], [1, '#173322']]));
  shape(g, [[-16, -142], [-6, -146], [-20, -100], [-28, -104]], '#6b4a2e'); [[-12, -150], [-8, -152], [-15, -148]].forEach(a => curve(g, [[a[0], a[1]], [a[0] - 1, a[1] + 8]], '#d8f0c8', 2)); g.restore();
  legs(g, J, '#4a3a2a', '#5c4834', '#2a1e14');
  const draw = J.cast || /^c\db$/.test(J.name) || J.name === 'up';
  // 시위 당기는 손은 뒤 팔
  const hB = draw ? [J.sF[0] - 6, J.sF[1] + 4] : J.hB, eB = draw ? [J.sB[0] - 2, J.sB[1] + 10] : J.eB;
  arm(g, J.sB, eB, hB, '#8a6646', '#eec4a0', '#eec4a0', 6.5);
  g.save(); body(g, J);
  shape(g, [[-12, -140], [12, -141], [16, -122], [11, -100], [13, -86], [-11, -84], [-11, -102], [-15, -124]], lg(g, -14, 0, 16, 0, [[0, '#5b4330'], [.55, '#8a6646'], [1, '#5f4632']]));
  curve(g, [[-10, -136], [12, -96]], '#3a2a1c', 3); dot(g, 1, -118, 2.2, '#9dff8a'); shape(g, [[-13, -94], [14, -94], [18, -74], [-14, -74]], '#3f5a34'); g.restore();
  J._front();
  g.save(); headT(g, J); face(g, '#eec4a0', '#9dff8a');
  shape(g, [[-18, 0], [-14, -16], [0, -22], [12, -14], [14, -2], [8, -8], [0, -10], [-6, -4], [-10, 10], [-14, 18], [-22, 14]], lg(g, 0, -22, 0, 18, [[0, '#3f7a4e'], [1, '#21422b']])); shape(g, [[-2, -10], [6, -10], [10, 0], [4, -3]], '#c46a3a'); g.restore();
  const bh = draw ? [J.sF[0] + 22, J.sF[1] + 6] : J.hF;
  arm(g, J.sF, draw ? [J.sF[0] + 12, J.sF[1] + 4] : J.eF, bh, '#8a6646', '#eec4a0', '#eec4a0', 6.5);
  g.save(); g.translate(bh[0], bh[1]); g.rotate(draw ? J.lean * .3 : .35 + J.w * .2);
  curve(g, [[-4, -50], [9, -26], [12, 0], [9, 26], [-4, 50]], '#4a2e18', 4.5); curve(g, [[-4, -50], [9, -26], [12, 0], [9, 26], [-4, 50]], '#c49a5a', 1.8);
  const sx = draw ? hB[0] - bh[0] : -5; g.strokeStyle = 'rgba(230,240,255,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-4, -50); g.lineTo(sx, 0); g.lineTo(-4, 50); g.stroke();
  if (draw) { g.shadowColor = '#9dff8a'; g.shadowBlur = 14; g.fillStyle = '#eaffdf'; g.fillRect(sx, -1.2, 60 - sx * .2, 2.4); shape(g, [[56, -5], [68, 0], [56, 5]], '#ffffff'); }
  g.restore();
};
ART.voodoo = (g, J) => {
  for (let i = 0; i < 3; i++) { const fx = J.hd[0] - 30 + i * 8, fy = J.hd[1] + 12 - i * 18; g.save(); g.shadowColor = '#7dff9a'; g.shadowBlur = 16; shape(g, [[fx, fy - 13], [fx + 6, fy - 2], [fx + 4, fy + 6], [fx - 4, fy + 6], [fx - 6, fy - 2]], lg(g, 0, fy - 13, 0, fy + 6, [[0, '#eaffef'], [1, '#3cd47a']])); g.restore(); }
  g.save(); g.translate(J.hB[0], J.hB[1]); g.rotate(-.2 + J.lean * .5); g.fillStyle = '#e8dcc0'; g.beginPath(); g.roundRect(-2.5, -60, 5, 150, 2); g.fill();
  shape(g, [[0, -78], [-10, -70], [-8, -56], [0, -62], [8, -56], [10, -70]], '#ece2cc'); g.fillStyle = '#1a1426'; g.beginPath(); g.arc(-4, -68, 2, 0, TAU); g.arc(4, -68, 2, 0, TAU); g.fill();
  shape(g, [[6, -54], [22, -44], [14, -42], [24, -34], [6, -44]], '#8a3dff'); shape(g, [[-6, -54], [-18, -38], [-8, -44]], '#3cd47a'); g.restore();
  arm(g, J.sB, J.eB, J.hB, '#3c2a4a', '#8a5a4a', '#8a5a4a', 6);
  legs(g, J, '#2a2234', '#342a42', '#1a1420');
  g.save(); body(g, J);
  shape(g, [[-13, -142], [13, -142], [18, -118], [14, -96], [22, -66], [26, -36], [10, -44], [-4, -36], [-20, -40], [-22, -66], [-15, -96], [-18, -120]], lg(g, -20, 0, 26, 0, [[0, '#3a2448'], [.5, '#5c3a6e'], [1, '#3a2448']]));
  g.strokeStyle = '#d8c8a0'; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const yy = -130 + i * 13; g.beginPath(); g.moveTo(-2, yy); g.lineTo(4, yy + 4); g.stroke(); }
  shape(g, [[-14, -100], [14, -100], [15, -94], [-14, -94]], '#2a1834'); dot(g, 0, -97, 2.4, '#7dff9a');
  [[-6, -138], [-2, -134], [3, -133], [8, -136]].forEach(b => dot(g, b[0], b[1], 1.6, '#b48bff')); g.restore();
  J._front();
  g.save(); headT(g, J); face(g, '#c99878', '#7dff9a', 1);
  shape(g, [[-5, -12], [9, -10], [12, 2], [9, 12], [-1, 10], [-4, 0]], '#efe6d2'); g.fillStyle = '#1a1426'; g.beginPath(); g.ellipse(5, 0, 2.6, 3.2, 0, 0, TAU); g.fill(); dot(g, 5, 0, 1.4, '#7dff9a');
  curve(g, [[1, 7], [9, 7]], '#8a3dff', 1.4);
  shape(g, [[-17, -2], [-13, -18], [1, -24], [13, -18], [15, -10], [5, -14], [-5, -12], [-9, 4], [-17, 16], [-25, 10]], lg(g, 0, -24, 0, 16, [[0, '#6b2a5a'], [1, '#3a1434']])); g.restore();
  arm(g, J.sF, J.eF, J.hF, '#4a3058', '#8a5a4a', '#8a5a4a', 6.5);
  const dx = J.hF[0] + 16, dy = J.hF[1] - 14; g.save(); g.translate(dx, dy); g.rotate(.15 + (J.cast ? -.3 : 0)); g.shadowColor = '#7dff9a'; g.shadowBlur = 10;
  shape(g, [[0, -14], [8, -10], [8, -2], [14, 2], [10, 6], [6, 4], [7, 16], [2, 16], [0, 8], [-2, 16], [-7, 16], [-6, 4], [-10, 6], [-14, 2], [-8, -2], [-8, -10]], '#c8a878'); g.shadowBlur = 0;
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -9); g.lineTo(-1, -7); g.moveTo(-1, -9); g.lineTo(-3, -7); g.stroke(); dot(g, 3, -8, 1.3, '#7dff9a'); curve(g, [[-6, 0], [0, 2], [6, 0]], '#8a3dff', 1.2); g.restore();
};
/* ---------- 적 그림 ---------- */
function gruntArt(pal) {
  return (g, f) => { // f: {ph: 걷기 위상, arm: 렌치 각도, hurt}
    const lp = Math.sin(f.ph || 0) * 10, lean = f.hurt ? -.25 : f.lean || 0; g.save(); g.rotate(lean * .4);
    limb(g, [-8, -50], [-12 - lp * .5, -24], 10, 8, pal[3]); limb(g, [-12 - lp * .5, -24], [-14 - lp, 0], 8, 7, pal[3]);
    limb(g, [-24, -104], [-36, -76], 9, 8, pal[3]);
    if (f.shield) { shape(g, [[-48, -136], [-26, -140], [-24, -40], [-46, -34]], lg(g, -48, 0, -24, 0, [[0, '#2a3346'], [1, '#56627e']])); curve(g, [[-36, -130], [-36, -46]], '#ffb070', 2); }
    shape(g, [[-30, -112], [-6, -128], [24, -124], [36, -100], [32, -62], [14, -46], [-18, -46], [-34, -66], [-38, -92]], lg(g, -30, 0, 36, 0, [[0, pal[0]], [.55, pal[1]], [1, pal[0]]]));
    shape(g, [[-14, -148], [8, -152], [22, -140], [20, -120], [-4, -116], [-18, -124]], pal[2]);
    g.save(); g.shadowColor = pal[4]; g.shadowBlur = 14; shape(g, [[-4, -138], [18, -138], [19, -132], [-4, -131]], pal[5]); g.restore();
    [[-14, -94], [8, -82], [20, -104], [-6, -66]].forEach(r => { g.fillStyle = 'rgba(120,60,30,.4)'; g.beginPath(); g.ellipse(r[0], r[1], 5, 3, .4, 0, TAU); g.fill(); });
    curve(g, [[-28, -80], [0, -76], [30, -80]], pal[4] + '88', 2);
    limb(g, [8, -50], [14 + lp * .5, -24], 10, 8, pal[3]); limb(g, [14 + lp * .5, -24], [18 + lp, 0], 8, 7, pal[3]);
    const a = f.arm == null ? .5 : f.arm; limb(g, [26, -104], [26 + Math.cos(a - .6) * 26, -104 + Math.sin(a - .6) * 26], 10, 8, pal[1]);
    g.save(); g.translate(26 + Math.cos(a - .6) * 26, -104 + Math.sin(a - .6) * 26); g.rotate(a); g.fillStyle = '#9aa0ae'; g.beginPath(); g.roundRect(-3, -4, 40, 8, 3); g.fill(); g.beginPath(); g.arc(40, 0, 10, .8, 5.5); g.lineTo(40, 0); g.fill(); g.restore();
    g.restore();
  };
}
const EART = {
  grunt: gruntArt(['#5a4a40', '#8a705c', '#3a3230', '#4a3f3a', '#ff6a00', '#ffb070']),
  shield: gruntArt(['#3f4658', '#6c7690', '#2a2f3c', '#363c4c', '#ff9a3d', '#ffd0a0']),
  elite: gruntArt(['#4a2030', '#8a3a50', '#2a1018', '#3a1a24', '#ff2a6a', '#ff9ac0']),
};
/* ---------- 굽기: 평면 → 외곽선 → 음영 → 림 라이트 ---------- */
function mkc(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
function bake(fn, arg, k, rim, rim2, box) {
  box = box || [250, 240, 30]; const W = Math.ceil(box[0] * k), H = Math.ceil(box[1] * k), ox = W / 2, oy = H - box[2] * k;
  const flat = mkc(W, H), f = flat.getContext('2d'); f.translate(ox, oy); f.scale(k, k); fn(f, arg);
  const sil = mkc(W, H), si = sil.getContext('2d'); si.drawImage(flat, 0, 0); si.globalCompositeOperation = 'source-in'; si.fillStyle = 'rgba(10,6,22,.92)'; si.fillRect(0, 0, W, H);
  const out = mkc(W, H), o = out.getContext('2d'), lw = Math.max(1, 2.1 * k);
  for (let a = 0; a < 8; a++) o.drawImage(sil, Math.cos(a * Math.PI / 4) * lw, Math.sin(a * Math.PI / 4) * lw);
  o.drawImage(flat, 0, 0); o.globalCompositeOperation = 'source-atop';
  o.fillStyle = lg(o, ox - 80 * k, oy - 200 * k, ox + 80 * k, oy, [[0, 'rgba(255,255,255,.14)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(10,0,30,.36)']]); o.fillRect(0, 0, W, H);
  o.fillStyle = lg(o, 0, oy - 50 * k, 0, oy, [[0, 'rgba(0,0,20,0)'], [1, 'rgba(0,0,20,.32)']]); o.fillRect(0, 0, W, H);
  const rm = (col, dx, dy, al) => { const c = mkc(W, H), r = c.getContext('2d'); r.drawImage(sil, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = col; r.fillRect(0, 0, W, H); r.globalCompositeOperation = 'destination-out'; r.drawImage(sil, dx * k, dy * k); o.globalAlpha = al; o.drawImage(c, 0, 0); };
  rm(rim, -3, 2, .6); rm(rim2 || '#ff8fd8', 3, 1, .28); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
  // 맞았을 때 하얗게 번쩍이는 판
  const wh = mkc(W, H), w2 = wh.getContext('2d'); w2.drawImage(flat, 0, 0); w2.globalCompositeOperation = 'source-in'; w2.fillStyle = '#fff'; w2.fillRect(0, 0, W, H);
  return { c: out, wh, ox: ox / k, oy: oy / k, w: W / k, h: H / k };
}
function put(g, sp, x, y, dir, sc, flash, rotA, sx, sy) {
  g.save(); g.translate(x, y); if (rotA) g.rotate(rotA); g.scale(dir * sc * (sx || 1), sc * (sy || 1));
  if (sp.cb) { const k = sp.w / sp.c.width, bx = sp.cb[0], by = sp.cb[1], bw = sp.cb[2], bh = sp.cb[3], dx = bx * k - sp.ox, dy = by * k - sp.oy; g.drawImage(sp.c, bx, by, bw, bh, dx, dy, bw * k, bh * k); if (flash > 0) { g.globalAlpha *= Math.min(1, flash); g.drawImage(sp.wh, bx, by, bw, bh, dx, dy, bw * k, bh * k); } g.restore(); return; } // r4: 그림이 있는 칸만 붙임(빈 둘레 55%는 안 붙임 — 폰 보스 방 프레임)
  g.drawImage(sp.c, -sp.ox, -sp.oy, sp.w, sp.h);
  if (flash > 0) { g.globalAlpha = Math.min(1, flash); g.drawImage(sp.wh, -sp.ox, -sp.oy, sp.w, sp.h); } g.restore();
}

/* ---------- 3D 렌더 캐릭터 아틀라스 (원본 src3d/chars, 모델 KayKit CC0) ---------- */
// 5x4 칸, 칸 360x320px, 발 (155,295), 1 게임 단위 = 1.2px. 칸 순서 = ATL.F. 못 불러오면 예전 코드 그림을 쓴다.
const ATL = { CW: 360, CH: 320, FX: 155, FY: 295, PXU: 1.2, V: 4, F: ['idle', 'idle2', 'run0', 'run1', 'run2', 'run3', 'jump', 'fall', 'hurt', 'dash', 'c1a', 'c1b', 'c2a', 'c2b', 'c3a', 'c3b', 'cast', 'up', 'spin', 'ult',
  'idle1', 'idle3', 'run4', 'run5', 'run6', 'run7', 'hurt2', 'dash2'].concat(['c1a', 'c1b', 'c2a', 'c2b', 'c3a', 'c3b', 'cast', 'up', 'spin', 'ult'].flatMap(k => [k + '_p', k + '_f'])), p: {}, sp: {} }; // 8x6 칸 — src3d/chars/classes.js FRAMES 와 같게
const ATL_E = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'wind0', 'wind', 'hit', 'hit2', 'hurt', 'hurt2'], ATL_EN = ['grunt', 'shield', 'elite']; // 적: 4x4 칸(걷기 8 + 준비·휘두르기·맞음 2장씩)
function atlasLoad(key) {
  const en = ATL_EN.includes(key);
  if (!ATL.p[key]) ATL.p[key] = new Promise(ok => { const im = new Image(); im.decoding = 'async'; im.onload = () => { try { ATL.sp[key] = atlasCut(im, en ? ATL_E : ATL.F, en ? 4 : 8, en); } catch (e) {} ok(!!ATL.sp[key]); }; im.onerror = () => ok(false); im.src = '/img/raid/' + key + '.webp?v=' + ATL.V; });
  return ATL.p[key];
}
function atlasCut(im, list, cols, flip) { // flip: 적 그림은 왼쪽을 보는 게 기본
  const { CW, CH, FX, FY, PXU } = ATL, o = {};
  list.forEach((f, i) => {
    const c = mkc(CW, CH), g = c.getContext('2d'); if (flip) { g.translate(CW, 0); g.scale(-1, 1); } g.drawImage(im, (i % cols) * CW, Math.floor(i / cols) * CH, CW, CH, 0, 0, CW, CH);
    const wh = mkc(CW, CH), w2 = wh.getContext('2d'); w2.drawImage(c, 0, 0); w2.globalCompositeOperation = 'source-in'; w2.fillStyle = '#fff'; w2.fillRect(0, 0, CW, CH);
    o[f] = { c, wh, ox: (flip ? CW - FX : FX) / PXU, oy: FY / PXU, w: CW / PXU, h: CH / PXU };
  });
  if (list === ATL.F) for (const f of FRAMES) if (!o[f]) o[f] = o.idle; // 새 자세가 생기면 대기 자세로
  return o;
}
// 소품 아틀라스: 칸 128, 8열. [행, 프레임 수, 게임 단위 크기]
const PROP = { coin: [0, 8, 13], gem: [1, 8, 17], chest: [2, 1, 30], orb: [3, 1, 15], jelly: [4, 1, 17], crate: [5, 1, 92] };
function propsLoad() {
  if (!ATL.p.props) ATL.p.props = new Promise(ok => { const im = new Image(); im.onload = () => { try { const o = {}; for (const k in PROP) { const [r, n, u] = PROP[k]; o[k] = []; for (let i = 0; i < n; i++) { const c = mkc(128, 128); c.getContext('2d').drawImage(im, i * 128, r * 128, 128, 128, 0, 0, 128, 128); const wh = mkc(128, 128), w2 = wh.getContext('2d'); w2.drawImage(c, 0, 0); w2.globalCompositeOperation = 'source-in'; w2.fillStyle = '#fff'; w2.fillRect(0, 0, 128, 128); o[k].push({ c, wh, ox: u / 2, oy: k === 'crate' ? u * .86 : u / 2, w: u, h: u }); } } ATL.props = o; } catch (e) {} ok(!!ATL.props); }; im.onerror = () => ok(false); im.src = '/img/raid/props.webp?v=' + ATL.V; });
  return ATL.p.props;
}
// 보스·드론 아틀라스(boss.webp): 칸 400x300 [키, 1단위당 px, 기준점 x, y] — src3d/chars/render.html BCELL 과 같게
const BOSSA = [['car', 1.45, 200, 286], ['head', .95, 250, 262], ['drone0', 4, 200, 150], ['drone1', 4, 200, 150]];
function bossLoad() {
  if (!ATL.p.boss) ATL.p.boss = new Promise(ok => { const im = new Image(); im.onload = () => { try { const o = {}; BOSSA.forEach(([k, pp, ax, ay], i) => { const c = mkc(400, 300); c.getContext('2d').drawImage(im, i * 400, 0, 400, 300, 0, 0, 400, 300); const wh = mkc(400, 300), w2 = wh.getContext('2d'); w2.drawImage(c, 0, 0); w2.globalCompositeOperation = 'source-in'; w2.fillStyle = '#fff'; w2.fillRect(0, 0, 400, 300); o[k] = { c, wh, ox: ax / pp, oy: ay / pp, w: 400 / pp, h: 300 / pp }; }); ATL.boss = o; } catch (e) {} ok(!!ATL.boss); }; im.onerror = () => ok(false); im.src = '/img/raid/boss.webp?v=' + ATL.V; });
  return ATL.p.boss;
}
// 4장 적·보스 부품(boss2.webp): 칸 400x300, 4열 [키, 1단위당 px, 기준점 x, y] — src3d/chars/render.html B2 와 같게
const BOSS2 = [['ad_w0', 2, 200, 280], ['ad_w1', 2, 200, 280], ['ad_w2', 2, 200, 280], ['ad_wind', 2, 200, 280], ['ad_hit', 2, 200, 280], ['ad_hurt', 2, 200, 280],
  ['spbody', 1.6, 120, 260], ['spleg', 2.6, 40, 150], ['hybody', 1.2, 130, 292], ['hyh0', 3, 240, 150], ['hyh1', 3, 240, 150],
  ['ecbody', 1.8, 200, 280], ['eccape', 1.8, 200, 280], ['ecsw', 2.4, 200, 20]];
function boss2Load() {
  if (!ATL.p.b2) ATL.p.b2 = new Promise(ok => { const im = new Image(); im.onload = () => { try { const o = {}; BOSS2.forEach(([k, pp, ax, ay], i) => { const c = mkc(400, 300); c.getContext('2d').drawImage(im, (i % 4) * 400, Math.floor(i / 4) * 300, 400, 300, 0, 0, 400, 300); const wh = mkc(400, 300), w2 = wh.getContext('2d'); w2.drawImage(c, 0, 0); w2.globalCompositeOperation = 'source-in'; w2.fillStyle = '#fff'; w2.fillRect(0, 0, 400, 300); o[k] = { c, wh, ox: ax / pp, oy: ay / pp, w: 400 / pp, h: 300 / pp }; });
    const d = mkc(400, 300), dg = d.getContext('2d'); dg.drawImage(o.spleg.c, 0, 0); dg.globalCompositeOperation = 'source-atop'; dg.fillStyle = 'rgba(14,6,26,.5)'; dg.fillRect(0, 0, 400, 300); o.splegd = Object.assign({}, o.spleg, { c: d }); // 뒤쪽 다리는 어둡게
    ATL.b2 = o; } catch (e) {} ok(!!ATL.b2); }; im.onerror = () => ok(false); im.src = '/img/raid/boss2.webp?v=' + ATL.V; });
  return ATL.p.b2;
}
// 보스 마그나 레일 입체 다시 그리기(3라운드째 지적 → 방법 바꿈): 3D 그림을 2배 캔버스에 올리고 면 그라데이션·윗변 림라이트·패널선·리벳·눈 슬롯을 코드로 한 번 구워 캐시
function bossHD(sp, kind) { // r3: 흐린 3D 그림은 실루엣만 쓰고, 면·창·리벳·배관·경고 줄무늬·바퀴를 2~3배 캔버스에 벡터로 다시 그려 한 번 구움(확대해도 또렷)
  const head = kind === 'head', K = head && !touch.on ? 3 : 2, // 폰은 2배(붙이기 비용), PC 머리는 3배
    W = 400 * K, H = 300 * K, c = mkc(W, H), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(sp.c, 0, 0, W, H);
  { const t = mkc(W, H), q = t.getContext('2d'); q.drawImage(c, 0, 0); g.drawImage(t, 0, 0); g.drawImage(t, 0, 0); } // 확대로 번진 가장자리 알파를 겹쳐 또렷하게
  const sil = mkc(W, H), si = sil.getContext('2d'); si.drawImage(c, 0, 0); si.globalCompositeOperation = 'source-in'; si.fillStyle = '#fff'; si.fillRect(0, 0, W, H);
  g.scale(K, K); const B = head ? [95, 95, 365, 282] : [62, 92, 335, 292];
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; g.lineCap = 'round';
  const P = (pts, fill, st, lw) => { g.beginPath(); pts.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw || 1; g.stroke(); } };
  const RR = (x, y, w, h, r, fill, st, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw || 1; g.stroke(); } };
  const seam = (pts) => { for (const [lw, o] of [[9, 3.5], [4, 2]]) { g.strokeStyle = 'rgba(8,4,20,.26)'; g.lineWidth = lw; g.beginPath(); pts.forEach((q, j) => j ? g.lineTo(q[0] + o, q[1] + o) : g.moveTo(q[0] + o, q[1] + o)); g.stroke(); }
    g.strokeStyle = 'rgba(8,4,20,.7)'; g.lineWidth = 1.6; g.beginPath(); pts.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); g.strokeStyle = 'rgba(225,230,255,.3)'; g.lineWidth = .8; g.beginPath(); pts.forEach((q, j) => j ? g.lineTo(q[0] + 1.3, q[1] + 1.3) : g.moveTo(q[0] + 1.3, q[1] + 1.3)); g.stroke(); };
  const rivet = (x, y, r) => { r = r || 1.7; g.fillStyle = 'rgba(8,4,20,.75)'; g.beginPath(); g.arc(x + .5, y + .7, r + .5, 0, TAU); g.fill(); g.fillStyle = '#9aa2cc'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * .35, y - r * .4, r * .38, 0, TAU); g.fill(); };
  const pipe = (pts, w) => { for (const [lw, cc] of [[w + 2.4, '#0a0918'], [w, '#565d8c'], [w * .5, '#9aa2d2'], [w * .16, 'rgba(255,255,255,.75)']]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); pts.forEach((q, j) => { const o = lw < w ? -(w - lw) * .28 : 0; j ? g.lineTo(q[0], q[1] + o) : g.moveTo(q[0], q[1] + o); }); g.stroke(); } };
  const hazard = (x0, x1, y0, y1) => { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = '#14121c'; g.fillRect(x0, y0, x1 - x0, y1 - y0); const hh = y1 - y0; for (let x = x0 - hh; x < x1 + hh; x += hh * 1.5) P([[x, y1], [x + hh * .75, y1], [x + hh * 1.5, y0], [x + hh * .75, y0]], '#e2b13c'); g.fillStyle = lg(g, 0, y0, 0, y1, [[0, 'rgba(255,255,255,.22)'], [.3, 'rgba(0,0,0,0)'], [1, 'rgba(10,0,20,.45)']]); g.fillRect(x0, y0, x1 - x0, hh); g.restore(); g.strokeStyle = 'rgba(8,4,20,.85)'; g.lineWidth = 1.2; g.strokeRect(x0, y0, x1 - x0, hh); };
  const steel = (y0, y1) => lg(g, 0, y0, 0, y1, [[0, '#66709f'], [.3, '#444c7a'], [.72, '#2c3158'], [1, '#191b38']]);
  if (head) {
    P([[112, 240], [126, 172], [161, 132], [212, 104], [316, 100], [336, 122], [342, 150], [342, 268], [138, 256]], steel(100, 266)); // 앞면
    g.fillStyle = rg(g, 205, 150, 6, 130, [[0, 'rgba(200,210,255,.3)'], [1, 'rgba(200,210,255,0)']]); g.fillRect(100, 95, 250, 180); // 이마 둥근 빛
    P([[212, 104], [316, 100], [336, 122], [252, 127], [180, 148], [161, 132]], 'rgba(150,158,208,.55)'); // 윗면
    P([[342, 150], [336, 122], [352, 126], [362, 150], [362, 248], [342, 268]], lg(g, 342, 0, 362, 0, [[0, '#4d3866'], [1, '#22152f']])); // 옆면(뒤로 꺾인 면)
    for (const y of [168, 194, 220]) { g.fillStyle = '#0a0714'; g.beginPath(); g.ellipse(352, y, 5, 8, 0, 0, TAU); g.fill(); g.fillStyle = rg(g, 352, y, 0, 5, [[0, 'rgba(255,170,90,.9)'], [1, 'rgba(255,90,40,0)']]); g.beginPath(); g.ellipse(352, y, 3.4, 6, 0, 0, TAU); g.fill(); } // 배기구
    g.strokeStyle = 'rgba(255,255,255,.028)'; g.lineWidth = .7; g.beginPath(); for (let y = 112; y < 262; y += 5) { g.moveTo(118, y); g.lineTo(340, y + 4); } g.stroke(); // 금속 결
    seam([[334, 104], [340, 264]]); seam([[214, 104], [176, 150], [172, 232]]); seam([[250, 140], [322, 138]]);
    pipe([[296, 106], [318, 128], [320, 206]], 5); pipe([[282, 108], [306, 134], [308, 206]], 4); for (const y of [150, 180]) { RR(303, y, 22, 4.5, 1.5, '#1a1c38', 'rgba(200,210,255,.4)', .7); } RR(302, 204, 23, 8, 2, '#23264a', '#0a0918', 1); // 배관 + 고정 띠
    P([[226, 168], [312, 163], [320, 178], [320, 184], [228, 188]], lg(g, 0, 163, 0, 188, [[0, '#8a92c4'], [.5, '#59618f'], [1, '#2c315a']]), 'rgba(8,4,20,.8)', 1.2); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(228, 169.5); g.lineTo(311, 164.5); g.stroke(); // 눈썹 장갑판
    RR(236, 180, 70, 24, 7, '#07040e', 'rgba(255,90,122,.8)', 1.4); RR(239, 183, 64, 18, 5, null, 'rgba(120,130,190,.35)', .8); // 눈 슬롯 — 빛나는 눈은 매 프레임 위에
    P([[156, 170], [206, 157], [219, 180], [171, 197]], '#0b0816', 'rgba(170,180,230,.5)', 1); P([[162, 172], [203, 162], [212, 178], [174, 191]], lg(g, 160, 160, 215, 195, [[0, '#ffc2b0'], [.5, '#ff5f7a'], [1, '#a81e48']])); // 센서 창
    g.strokeStyle = 'rgba(60,0,20,.4)'; g.lineWidth = .8; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(162 + i * 2, 172 + i * 3.2); g.lineTo(203 + i * 1.6, 162 + i * 2.8); } g.stroke(); P([[166, 172], [178, 169], [182, 176], [170, 179]], 'rgba(255,255,255,.5)');
    for (let i = 0; i < 2; i++) { g.strokeStyle = 'rgba(226,177,60,.85)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(196 + i * 12, 138); g.lineTo(204 + i * 12, 128); g.lineTo(214 + i * 12, 134); g.stroke(); } // 이마 표식
    for (let i = 0; i < 5; i++) { RR(262, 208 + i * 5.6, 62, 3.2, 1.2, '#0a0816'); g.fillStyle = 'rgba(200,210,255,.3)'; g.fillRect(263, 211.4 + i * 5.6, 60, .7); } // 옆 통풍구
    g.save(); g.translate(126, 0); g.transform(1, .058, 0, 1, 0, 0); g.translate(-126, 0); hazard(120, 344, 238, 250); for (let x = 132; x < 340; x += 19) rivet(x, 233.5); g.restore(); // 아래 경고 줄무늬 + 리벳 줄
    for (let y = 118; y < 232; y += 19) rivet(346.5, y, 1.4); for (let y = 160; y < 226; y += 19) rivet(164, y);
    { g.fillStyle = '#080612'; g.beginPath(); g.arc(146, 214, 13.5, 0, TAU); g.fill(); g.strokeStyle = '#8f96c8'; g.lineWidth = 2; g.beginPath(); g.arc(146, 214, 11.5, 0, TAU); g.stroke(); g.fillStyle = rg(g, 143, 211, 1, 10, [[0, '#fffdf0'], [.45, '#ffe19a'], [1, '#b0641c']]); g.beginPath(); g.arc(146, 214, 9.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,60,10,.5)'; g.lineWidth = .7; for (const d of [-4, 0, 4]) { g.beginPath(); g.moveTo(146 + d, 205.5); g.lineTo(146 + d, 222.5); g.stroke(); } } // 전조등
    P([[92, 247], [124, 236], [140, 252], [232, 267], [230, 276], [214, 284], [104, 279]], lg(g, 0, 238, 0, 284, [[0, '#2a2c4e'], [.4, '#12122a'], [1, '#07060f']]), 'rgba(170,180,230,.55)', 1); // 턱(배장기)
    g.fillStyle = rg(g, 160, 266, 2, 60, [[0, 'rgba(255,140,60,.55)'], [1, 'rgba(255,90,40,0)']]); g.fillRect(96, 240, 140, 46);
    for (let i = 0; i < 8; i++) { const x = 110 + i * 12.5, y = 257 + i * 1.1; P([[x, y], [x + 9.5, y + .8], [x + 4.6, y + 15 - i * .5]], lg(g, 0, y, 0, y + 15, [[0, '#ffffff'], [1, '#aab0d6']]), 'rgba(8,4,20,.8)', .7); } // 이빨
  } else {
    P([[66, 148], [82, 116], [283, 123], [303, 150], [303, 266], [88, 259], [66, 242]], steel(116, 264)); // 앞면
    P([[82, 116], [105, 103], [305, 109], [283, 123]], lg(g, 0, 103, 0, 124, [[0, '#a9b0de'], [1, '#6d74a0']])); // 지붕면
    P([[303, 150], [332, 137], [332, 248], [303, 266]], lg(g, 303, 0, 332, 0, [[0, '#4c3764'], [1, '#24162f']])); P([[283, 123], [305, 109], [332, 137], [303, 150]], '#70578c'); // 옆면·모서리 면
    for (let y = 160; y < 240; y += 16) { g.fillStyle = '#0c0916'; g.fillRect(309, y - (309 - 303) * .45, 18, 2.6); g.fillStyle = 'rgba(210,190,240,.35)'; g.fillRect(309, y + 2.6 - 2.7, 18, .7); } g.fillStyle = '#0c0916'; g.fillRect(309, 152, 1.8, 92); g.fillRect(325.4, 150, 1.8, 92); // 옆면 사다리
    g.save(); g.translate(82, 0); g.transform(1, .034, 0, 1, 0, 0); g.translate(-82, 0); // 앞면 원근(오른쪽으로 갈수록 살짝 내려감)에 맞춤
    g.strokeStyle = 'rgba(255,255,255,.028)'; g.lineWidth = .7; g.beginPath(); for (let y = 126; y < 256; y += 5) { g.moveTo(70, y); g.lineTo(300, y); } g.stroke(); // 금속 결
    RR(74, 124, 222, 6, 1.5, lg(g, 0, 124, 0, 130, [[0, '#8b93c6'], [1, '#3b426e']])); pipe([[76, 138], [292, 138]], 5.5); for (let x = 96; x < 290; x += 44) RR(x, 134, 5, 8.5, 1, '#191a36', 'rgba(210,216,255,.45)', .7); // 지붕 밑 띠 + 배관
    for (const wx of [105, 149, 193, 237]) { RR(wx - 3, 150.5, 36, 44, 3.5, '#090716', 'rgba(150,160,215,.55)', 1); RR(wx, 154, 30, 36, 2, lg(g, 0, 154, 0, 190, [[0, '#ffe9cf'], [.45, '#ff9c8e'], [1, '#c2385c']]));
      g.fillStyle = 'rgba(120,20,50,.55)'; g.beginPath(); g.arc(wx + 9, 191, 6.5, Math.PI, 0); g.arc(wx + 22, 191, 5.5, Math.PI, 0); g.fill(); // 창 안 좌석 그림자
      P([[wx + 2, 154], [wx + 11, 154], [wx + 4, 190], [wx, 190], [wx, 160]], 'rgba(255,255,255,.34)'); g.fillStyle = '#090716'; g.fillRect(wx + 14.2, 154, 1.8, 36); g.fillRect(wx, 166, 30, 1.4); RR(wx - 4.5, 194, 39, 3, 1, '#8f97c8'); g.fillStyle = 'rgba(8,4,20,.5)'; g.fillRect(wx - 4.5, 197, 39, 1.6); } // 창: 깊은 틀 + 빛나는 유리 + 창살 + 창턱
    for (const x of [143.5, 187.5, 231.5]) { rivet(x, 158, 1.3); rivet(x, 186, 1.3); g.strokeStyle = 'rgba(8,4,20,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 212); g.lineTo(x, 226); g.stroke(); }
    RR(274, 148, 24, 78, 2.5, 'rgba(20,22,48,.55)', 'rgba(8,4,20,.9)', 1.3); g.strokeStyle = 'rgba(200,210,255,.35)'; g.lineWidth = .8; g.strokeRect(276, 150, 20, 74); RR(278, 155, 16, 11, 1.5, lg(g, 0, 155, 0, 166, [[0, '#c9fbff'], [1, '#3aa8c4']]), '#090716', 1); RR(291, 188, 3, 9, 1, '#c9cff0'); // 문 + 청록 쪽창 + 손잡이
    RR(72, 156, 24, 36, 2.5, '#090716', 'rgba(150,160,215,.5)', .9); for (let y = 161; y < 190; y += 5.5) { g.fillStyle = '#3d446e'; g.fillRect(75, y, 18, 2.4); g.fillStyle = 'rgba(220,226,255,.55)'; g.fillRect(75, y, 18, .7); } // 통풍구
    RR(72, 201.5, 228, 9, 2, '#0e0d22'); g.fillStyle = '#ff7d96'; g.fillRect(76, 204.4, 220, 3.2); g.fillStyle = '#ffe3e8'; g.fillRect(76, 205.3, 220, 1.1); // 네온 줄(홈 안)
    for (let x = 80; x < 300; x += 20) rivet(x, 218, 1.4); for (let x = 80; x < 272; x += 20) rivet(x, 146.5, 1.3);
    hazard(66, 304, 226, 240); RR(66, 240, 238, 20, 0, lg(g, 0, 240, 0, 260, [[0, '#191a34'], [1, '#090814']])); for (let x = 96; x < 300; x += 34) rivet(x, 246, 1.5); // 치마 경고 줄무늬 + 차대
    P([[82, 213], [88, 202.5], [94, 213]], '#e2b13c', '#14121c', 1); g.fillStyle = '#14121c'; g.fillRect(87.3, 205.8, 1.4, 4); g.fillRect(87.3, 210.6, 1.4, 1.3); // 경고 표지
    g.restore();
    RR(170, 98, 60, 18, 2, lg(g, 0, 98, 0, 116, [[0, '#4a5080'], [1, '#1a1c38']]), 'rgba(8,4,20,.9)', 1.2); g.fillStyle = 'rgba(220,226,255,.6)'; g.fillRect(172, 99.4, 56, 1); for (let x = 178; x < 226; x += 8) { g.fillStyle = '#0a0918'; g.fillRect(x, 104, 4.5, 8); } // 지붕 장치
    g.fillStyle = rg(g, 196, 98, 0, 13, [[0, '#ffffff'], [.3, '#ffe09a'], [1, 'rgba(255,170,60,0)']]); g.beginPath(); g.arc(196, 98, 13, 0, TAU); g.fill();
    for (const [wx, wy] of [[125, 266], [246, 270]]) { g.fillStyle = 'rgba(4,2,10,.8)'; g.beginPath(); g.ellipse(wx, wy - 6, 30, 22, 0, Math.PI, 0); g.fill(); // 바퀴집 그늘
      g.fillStyle = '#06060e'; g.beginPath(); g.arc(wx, wy, 23, 0, TAU); g.fill(); g.strokeStyle = '#2a2b48'; g.lineWidth = 2.6; g.beginPath(); g.arc(wx, wy, 19.5, 0, TAU); g.stroke();
      g.fillStyle = rg(g, wx - 4, wy - 5, 1, 16, [[0, '#c5cbee'], [.6, '#666d9c'], [1, '#2b2f55']]); g.beginPath(); g.arc(wx, wy, 14, 0, TAU); g.fill(); g.strokeStyle = '#0a0918'; g.lineWidth = 2.2; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(wx + Math.cos(a * TAU / 6) * 5, wy + Math.sin(a * TAU / 6) * 5); g.lineTo(wx + Math.cos(a * TAU / 6) * 13.5, wy + Math.sin(a * TAU / 6) * 13.5); g.stroke(); }
      g.fillStyle = '#0a0918'; g.beginPath(); g.arc(wx, wy, 6.5, 0, TAU); g.fill(); g.fillStyle = rg(g, wx, wy, 0, 5, [[0, '#ffffff'], [.4, '#ff9ab0'], [1, '#d83a62']]); g.beginPath(); g.arc(wx, wy, 4.6, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.3; g.beginPath(); g.arc(wx, wy, 21.6, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); }
  }
  g.fillStyle = lg(g, 0, B[1], 0, B[3], [[0, 'rgba(255,236,250,.16)'], [.4, 'rgba(255,255,255,0)'], [.72, 'rgba(10,0,24,.1)'], [1, 'rgba(8,0,20,.42)']]); g.fillRect(0, 0, 400, 300); // 위 밝음 → 아래 어둠
  g.fillStyle = lg(g, B[0], 0, B[2], 0, [[0, 'rgba(255,90,122,.10)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,20,.22)']]); g.fillRect(0, 0, 400, 300);
  g.restore();
  const rim = (col, dx, dy, al) => { const r = mkc(W, H), q = r.getContext('2d'); q.drawImage(sil, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out'; q.drawImage(sil, dx * K, dy * K); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = al; g.globalCompositeOperation = 'source-atop'; g.drawImage(r, 0, 0); g.restore(); };
  rim('#ff8aa8', 0, 2, 1); rim('#7df9ff', -1.6, 0, .6); rim('#ffd0dc', 0, .9, .75); rim('#05030c', 0, -1.6, .7); // 윗변 테두리 빛 2px + 플레이어 쪽(앞) 청록 테 + 아랫변 어두운 테
  const wh = mkc(W, H), w2 = wh.getContext('2d'); w2.drawImage(sil, 0, 0);
  let cb = null; try { const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y += 2) for (let x = 0, o = y * W * 4 + 3; x < W; x += 2, o += 8) if (d[o] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 > x0 && y1 > y0) { x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); cb = [x0, y0, Math.min(W, x1 + 5) - x0, Math.min(H, y1 + 5) - y0]; } } catch (e) {} // 그림이 차지하는 칸(한 번 계산)
  return { c, wh, ox: sp.ox, oy: sp.oy, w: sp.w, h: sp.h, hd: 1, cb };
}
let BEAMT = null;
function beamTex() { if (BEAMT) return BEAMT; BEAMT = mkc(256, 96); const g = BEAMT.getContext('2d'); g.fillStyle = lg(g, 0, 0, 256, 0, [[0, 'rgba(255,244,200,.95)'], [.25, 'rgba(255,225,150,.5)'], [1, 'rgba(255,210,120,0)']]); g.beginPath(); g.moveTo(0, 42); g.lineTo(256, 0); g.lineTo(256, 96); g.lineTo(0, 54); g.fill(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = lg(g, 0, 0, 0, 96, [[0, 'rgba(0,0,0,0)'], [.5, '#000'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, 256, 96); return BEAMT; } // 전조등 빛 원뿔(한 번 구움)
let SHD = null;
function shadowTex() { if (SHD) return SHD; SHD = mkc(128, 40); const g = SHD.getContext('2d'); g.setTransform(1, 0, 0, .3125, 0, 0); g.fillStyle = rg(g, 64, 64, 8, 64, [[0, 'rgba(0,0,0,.75)'], [.6, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, 128, 128); return SHD; }
function seg3(g, sp, x0, y0, x1, y1, th, fl) { // 3D 부품(가로 100단위)을 두 점 사이에 늘여 그림
  g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.scale(Math.hypot(x1 - x0, y1 - y0) / 100, th || 1); g.drawImage(sp.c, -sp.ox, -sp.oy, sp.w, sp.h);
  if (fl) { g.globalAlpha = fl; g.drawImage(sp.wh, -sp.ox, -sp.oy, sp.w, sp.h); } g.restore();
}
// 빛 번짐 스프라이트(shadowBlur 대신: 폰에서 훨씬 가볍고 더 부드러움). 색마다 한 번만 굽는다.
const GLOW = {};
function glowTex(col) {
  let c = GLOW[col]; if (c) return c; c = mkc(64, 64); const g = c.getContext('2d');
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.18, col); q.addColorStop(.45, col + '66'); q.addColorStop(1, col + '00');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (GLOW[col] = c);
}
function glw(g, x, y, r, col, a) { if (r <= 0) return; const o = g.globalCompositeOperation, al = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * (a == null ? 1 : a); g.drawImage(glowTex(col), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = o; g.globalAlpha = al; }
function hexA(col) { return col.length === 4 ? '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3] : col.slice(0, 7); }
function atlasAll() { // 다 받을 때까지(실패 포함) 기다린다. 느린 폰에서도 예전 코드 그림을 보여 주지 않게(BK 11/14) — 시간 제한 없음, 실패한 그림만 예전 그림으로
  if (!ATL.all) { const L = CLS.concat(ATL_EN).map(atlasLoad).concat([propsLoad(), bossLoad(), boss2Load()]); ATL.n = 0; ATL.N = L.length;
    ATL.all = Promise.all(L.map(p => p.then(v => { ATL.n++; const b = panel && panel.querySelector('.nr-go[disabled]'); if (b) b.textContent = '캐릭터 그림 불러오는 중… ' + ATL.n + '/' + ATL.N; return v; }))).then(() => { ATL.done = 1; }); }
  return ATL.all;
}

/* =================== 직업·기술 데이터 =================== */
// 공격 판정 h: x0..x1 앞쪽 거리, dy 깊이 허용, z0..z1 높이, d 피해 배율, kb 밀기, lift 띄우기, st 경직, stop 히트스톱, sh 흔들림, n 다단 수, iv 간격
const H = (o) => Object.assign({ x0: 0, x1: 70, dy: 24, z0: 0, z1: 100, d: 1, kb: 70, lift: 0, st: .32, stop: .04, sh: 2, s: 'slash' }, o);
const CL = {
  knight: {
    name: '기사', col: '#7df9ff', col2: '#ff6b8a', hp: 420, mp: 100, atk: 30, spd: 118, desc: '묵직한 대검 · 넓게 베고 끝까지 버텨요', tag: '입문 추천', stars: [3, 4, 3],
    combo: [
      { a: 'c1a', b: 'c1b', t: .34, at: .11, h: H({ x1: 82, d: 1, kb: 60 }), fx: ['arc', -.9, .9, 74] },
      { a: 'c2a', b: 'c2b', t: .36, at: .12, h: H({ x1: 82, d: 1.1, kb: 50, lift: 150 }), fx: ['arc', 1, -1.3, 74] },
      { a: 'c3a', b: 'c3b', t: .55, at: .2, h: H({ x1: 92, d: 2, kb: 230, st: .55, stop: .11, sh: 6, s: 'heavy' }), fx: ['arc', -1.8, .7, 90], step: 40 },
    ],
    sk: [
      { name: '돌진 베기', icon: '➶', mp: 12, cd: 4, a: 'dash', b: 'c1b', t: .42, at: .05, move: 300, mt: .22, h: H({ x0: -20, x1: 60, d: 1.6, kb: 120, n: 3, iv: .07, s: 'slash' }), fx: ['dash'] },
      { name: '하늘 가르기', icon: '⤴', mp: 14, cd: 5, a: 'c2a', b: 'up', t: .5, at: .14, h: H({ x1: 76, d: 2.2, kb: 20, lift: 330, st: .6, stop: .09, sh: 4 }), fx: ['arc', 1.2, -1.6, 84] },
      { name: '대지 파동', icon: '≋', mp: 18, cd: 7, a: 'c3a', b: 'c3b', t: .6, at: .2, proj: { k: 'wave', spd: 360, life: .9, r: 30, d: 2.4, kb: 160, lift: 160, pierce: 99 }, fx: ['slam'] },
      { name: '회오리 베기', icon: '✺', mp: 24, cd: 9, a: 'spin', b: 'spin', t: .9, at: .05, h: H({ x0: -80, x1: 80, d: .9, kb: 30, lift: 60, n: 7, iv: .11, st: .3, stop: .03 }), fx: ['spin'] },
    ],
    ult: { name: '성검 낙하', a: 'ult', b: 'c3b', t: 1.1, at: .55, area: { dx: 120, r: 170, d: 14, lift: 380, kb: 200, k: 'sword', delay: 0 } },
  },
  fairy: {
    name: '요정', col: '#8ffff0', col2: '#ffc6ee', hp: 330, mp: 120, atk: 26, spd: 140, desc: '날개로 날며 빛 창을 빠르게 찔러요', tag: '빠름', stars: [5, 5, 2],
    combo: [
      { a: 'c2a', b: 'c1b', t: .22, at: .07, h: H({ x1: 100, d: .7, kb: 30, dy: 18 }), fx: ['thrust', 100] },
      { a: 'c2a', b: 'c1b', t: .22, at: .07, h: H({ x1: 100, d: .7, kb: 30, dy: 18 }), fx: ['thrust', 100] },
      { a: 'c1a', b: 'c2b', t: .26, at: .09, h: H({ x1: 90, d: .9, kb: 20, lift: 170 }), fx: ['arc', 1, -1.4, 70] },
      { a: 'c3a', b: 'c3b', t: .4, at: .14, h: H({ x1: 110, d: 1.6, kb: 210, st: .5, stop: .09, sh: 5, s: 'heavy' }), fx: ['thrust', 120], step: 50 },
    ],
    sk: [
      { name: '빛살 돌진', icon: '➵', mp: 10, cd: 3.5, a: 'dash', b: 'c1b', t: .34, at: .04, move: 420, mt: .2, inv: 1, h: H({ x0: -40, x1: 50, d: 1.8, kb: 60, n: 2, iv: .08 }), fx: ['dash'] },
      { name: '꽃잎 회오리', icon: '❀', mp: 16, cd: 6, a: 'cast', b: 'cast', t: .55, at: .12, area: { dx: 80, r: 60, d: .8, lift: 220, kb: 0, k: 'petal', n: 6, iv: .08 } },
      { name: '빛 창 투척', icon: '➹', mp: 12, cd: 4, a: 'c1a', b: 'c1b', t: .4, at: .14, proj: { k: 'spear', spd: 620, life: .8, r: 16, d: 2.4, kb: 120, pierce: 99 } },
      { name: '별가루 연무', icon: '✦', mp: 22, cd: 8, a: 'c2a', b: 'c1b', t: .9, at: .05, h: H({ x1: 105, d: .55, kb: 10, n: 9, iv: .08, st: .25, stop: .025, dy: 22 }), fx: ['rapid'] },
    ],
    ult: { name: '별비', a: 'ult', b: 'ult', t: 1.2, at: .3, area: { dx: 0, r: 400, d: 1.1, lift: 140, kb: 20, k: 'stars', n: 12, iv: .07 } },
  },
  mage: {
    name: '마법사', col: '#c17dff', col2: '#7df9ff', hp: 300, mp: 160, atk: 34, spd: 108, desc: '멀리서 불·얼음·번개로 한꺼번에', tag: '범위', stars: [2, 3, 5],
    combo: [
      { a: 'c1a', b: 'c1b', t: .32, at: .11, h: H({ x1: 60, d: .8, kb: 50, s: 'blunt' }), fx: ['arc', -.8, .8, 56] },
      { a: 'cast', b: 'cast', t: .34, at: .12, proj: { k: 'bolt', spd: 520, life: .7, r: 14, d: 1, kb: 60 } },
      { a: 'cast', b: 'cast', t: .44, at: .14, proj: { k: 'bolt', spd: 520, life: .7, r: 18, d: 1.6, kb: 140, ex: { r: 50, d: .8, lift: 120 } } },
    ],
    sk: [
      { name: '화염구', icon: '☄', mp: 14, cd: 3.5, a: 'cast', b: 'cast', t: .45, at: .16, proj: { k: 'fire', spd: 420, life: .9, r: 18, d: 1.4, kb: 80, ex: { r: 80, d: 2.2, lift: 200 } } },
      { name: '얼음 기둥', icon: '❄', mp: 18, cd: 6, a: 'up', b: 'up', t: .55, at: .2, area: { dx: 120, r: 60, d: 2.6, lift: 360, kb: 0, k: 'ice', delay: .15, frz: 1.2 } },
      { name: '번개 사슬', icon: 'ϟ', mp: 18, cd: 6, a: 'cast', b: 'cast', t: .5, at: .14, chain: { n: 5, d: 1.8, range: 260 } },
      { name: '순간 이동', icon: '⟲', mp: 10, cd: 4, a: 'cast', b: 'idle', t: .3, at: .02, blink: 150, area: { dx: 0, r: 70, d: 1, lift: 140, kb: 160, k: 'nova', back: 1 } },
    ],
    ult: { name: '유성 낙하', a: 'ult', b: 'ult', t: 1.3, at: .4, area: { dx: 150, r: 190, d: 18, lift: 400, kb: 240, k: 'meteor', delay: .55 } },
  },
  archer: {
    name: '아처', col: '#9dff8a', col2: '#ffd166', hp: 290, mp: 110, atk: 28, spd: 132, desc: '거리를 두고 꿰뚫는 화살로 압박', tag: '원거리', stars: [4, 4, 3],
    combo: [
      { a: 'idle', b: 'c1b', t: .24, at: .07, proj: { k: 'arrow', spd: 760, life: .6, r: 10, d: .8, kb: 40 } },
      { a: 'idle', b: 'c2b', t: .24, at: .07, proj: { k: 'arrow', spd: 760, life: .6, r: 10, d: .8, kb: 40 } },
      { a: 'cast', b: 'cast', t: .4, at: .15, proj: { k: 'arrow', spd: 820, life: .7, r: 12, d: 1.4, kb: 160, n: 3, spread: 16 } },
    ],
    sk: [
      { name: '물러서며 쏘기', icon: '⇤', mp: 10, cd: 3.5, a: 'jump', b: 'cast', t: .45, at: .2, move: -320, mt: .25, hop: 260, inv: 1, proj: { k: 'arrow', spd: 800, life: .6, r: 12, d: 1.1, kb: 80, n: 3, spread: 20 } },
      { name: '관통 화살', icon: '➳', mp: 14, cd: 5, a: 'cast', b: 'cast', t: .6, at: .32, proj: { k: 'pierce', spd: 1000, life: .8, r: 18, d: 3.2, kb: 200, pierce: 99, stop: .1 } },
      { name: '화살비', icon: '⇊', mp: 18, cd: 7, a: 'up', b: 'up', t: .5, at: .16, area: { dx: 170, r: 90, d: .55, lift: 0, kb: 10, k: 'rain', n: 10, iv: .036, delay: .2 } },
      { name: '덫 화살', icon: '✸', mp: 14, cd: 6, a: 'cast', b: 'cast', t: .4, at: .12, area: { dx: 60, r: 70, d: 2.6, lift: 300, kb: 60, k: 'trap', delay: .5 } },
    ],
    ult: { name: '폭풍 화살', a: 'cast', b: 'cast', t: 1.4, at: .1, proj: { k: 'arrow', spd: 900, life: .7, r: 12, d: 1.1, kb: 50, n: 2, spread: 30, rep: 16, iv: .07 } },
  },
  voodoo: {
    name: '부두술사', col: '#7dff9a', col2: '#b48bff', hp: 300, mp: 140, atk: 29, spd: 116, desc: '저주 인형으로 약하게 만들고 영혼을 부려요', tag: '저주·소환', stars: [3, 3, 4],
    combo: [
      { a: 'c1a', b: 'cast', t: .3, at: .1, proj: { k: 'needle', spd: 600, life: .35, r: 12, d: .8, kb: 30 } },
      { a: 'c1a', b: 'cast', t: .3, at: .1, proj: { k: 'needle', spd: 600, life: .35, r: 12, d: .8, kb: 30 } },
      { a: 'up', b: 'cast', t: .42, at: .15, area: { dx: 90, r: 50, d: 1.6, lift: 180, kb: 40, k: 'hex' } },
    ],
    sk: [
      { name: '저주 표식', icon: '⛧', mp: 12, cd: 5, a: 'cast', b: 'cast', t: .4, at: .14, area: { dx: 100, r: 90, d: .6, lift: 0, kb: 0, k: 'curse', curse: 6 } },
      { name: '영혼 불꽃', icon: '♨', mp: 16, cd: 5, a: 'cast', b: 'cast', t: .45, at: .14, proj: { k: 'wisp', spd: 300, life: 2.2, r: 14, d: 1.5, kb: 60, n: 3, spread: 40, home: 1, ex: { r: 40, d: .6, lift: 80 } } },
      { name: '토템 소환', icon: '♆', mp: 22, cd: 12, a: 'up', b: 'up', t: .5, at: .2, totem: { t: 7, iv: .55, d: .8 } },
      { name: '바늘 폭발', icon: '✳', mp: 20, cd: 7, a: 'spin', b: 'cast', t: .6, at: .25, pull: 160, area: { dx: 70, r: 100, d: 2.6, lift: 240, kb: 30, k: 'needles', delay: .15 } },
    ],
    ult: { name: '거대 인형 강림', a: 'ult', b: 'ult', t: 1.4, at: .5, area: { dx: 140, r: 180, d: 15, lift: 380, kb: 220, k: 'giant', delay: .45 } },
  },
};
const CLS = Object.keys(CL);

/* ---------- 적 ---------- */
const ET = {
  grunt: { name: '녹슨 정비병', hp: 160, atk: 16, spd: 70, w: 22, h: 86, sc: .56, rim: '#ff9a5a', exp: 12, desc: '균열 빛을 먹고 깨어난 정비 로봇. 렌치를 크게 휘둘러요.' },
  shield: { name: '방패 수리공', hp: 260, atk: 18, spd: 58, w: 26, h: 90, sc: .6, rim: '#ffb070', exp: 20, guard: 1, desc: '앞쪽 공격은 거의 막아요. 뒤로 돌아가거나 띄우세요.' },
  drone: { name: '전선 드론', hp: 90, atk: 14, spd: 90, w: 18, h: 30, fly: 70, rim: '#4fd8ff', exp: 10, desc: '공중에 떠서 전기 줄기를 내려요. 점프 공격이 잘 맞아요.' },
  elite: { name: '고압 정비반장', hp: 1500, atk: 26, spd: 62, w: 34, h: 120, sc: .82, rim: '#ff2a6a', exp: 120, armor: 1, desc: '맞아도 잘 밀리지 않는 덩치. 바닥 내려찍기를 조심하세요.' },
  boss: { name: '궤도 포식자 마그나 레일', hp: 9000, atk: 30, spd: 0, w: 70, h: 120, rim: '#ff2244', exp: 600, desc: '버려진 열차들이 엉켜 만든 거대 기계 지네. 돌진 뒤에 코어가 드러나요.' },
};
/* ---------- 방 ---------- */
let ROOMS = [
  { name: '승강장', L: 1000, waves: [['grunt', 'grunt', 'grunt'], ['grunt', 'drone', 'grunt', 'drone']], tip: '공격을 이어 누르면 콤보! 콤보 중에 기술을 누르면 끊고 이어져요' },
  { name: '선로 터널', L: 1100, haz: 'train', waves: [['shield', 'grunt', 'grunt'], ['drone', 'drone', 'shield', 'grunt']], tip: '빨간 줄이 깜빡이면 유령 열차가 지나가요. 위아래로 피하세요' },
  { name: '변전실', L: 1000, haz: 'volt', waves: [['grunt', 'drone', 'grunt'], ['elite', 'grunt']], tip: '바닥이 노랗게 깜빡이면 곧 전기가 흘러요' },
  { name: '화물 창고', L: 1100, crates: 1, waves: [['grunt', 'grunt', 'shield'], ['drone', 'drone', 'grunt', 'grunt'], ['shield', 'elite', 'drone']], tip: '상자를 부수면 회복 구슬과 재료가 나와요' },
  { name: '보스', L: 900, boss: 'boss', waves: [], tip: '돌진이 끝나면 코어가 드러나요. 그때 띄워서 몰아치세요!' },
];
/* ---------- 장비·동료·도감 ---------- */
const GRADE = [['일반', '#c9cfe0'], ['고급', '#6bff9a'], ['희귀', '#5aa8ff'], ['전설', '#ffa53d']];
const SLOT = { w: '무기', a: '옷', r: '장신구' };
const GEAR = {
  w: ['녹슨 날', '네온 날', '루멘 날', '별빛 날', '균열 파쇄기'],
  a: ['정비공 작업복', '방전 망토', '루멘 코트', '은하 갑주', '균열 수호복'],
  r: ['구리 반지', '전류 목걸이', '루멘 귀걸이', '별 조각 팔찌', '균열 심장'],
};
/* ---------- 꼬마 동료 3종(BK 11/14): 레벨은 함께 키우고, 종류는 로비에서 자유롭게 바꾼다 ---------- */
const PETS = {
  mung: { name: '뭉치', forms: ['알', '아기 뭉치', '꼬마 뭉치', '큰 뭉치'], tag: '균형·수집', col: ['#fff2fb', '#d6b8ff'], glow: '255,214,245', ear: 'round', iv: 1, d: 1, mag: 30, atk: [0, 0, 0, 0], hp: [0, 0, 0, 0], heal: 0,
    desc: '균열 빛을 좋아하는 솜뭉치 정령. 떨어진 재료를 아주 멀리서도 끌어와요.' },
  kong: { name: '콩불', forms: ['알', '아기 콩불', '꼬마 콩불', '큰 콩불'], tag: '공격', col: ['#ffe6b8', '#ff8a3d'], glow: '255,160,80', ear: 'fox', iv: 1.15, d: 1.8, mag: 8, atk: [0, 2, 3, 5], hp: [0, 0, 0, 0], heal: 0,
    desc: '꼬리에 작은 불씨를 단 여우 정령. 찌르기가 아주 아프고, 주인 공격력도 올려 줘요.' },
  dan: { name: '단단이', forms: ['알', '아기 단단이', '꼬마 단단이', '큰 단단이'], tag: '방어·회복', col: ['#e2ffd6', '#5fbf7a'], glow: '150,255,170', ear: 'nub', iv: 1.1, d: .6, mag: 8, atk: [0, 0, 0, 0], hp: [0, 4, 7, 10], heal: [0, 1.5, 2, 3],
    desc: '등껍질이 단단한 거북 정령. 주인 체력을 늘리고, 7초마다 체력을 조금씩 채워 줘요.' },
};
const PET_NEED = [0, 1, 5, 10], PET_K = ['mung', 'kong', 'dan'];
const petK = () => (PETS[SV.pet && SV.pet.k] ? SV.pet.k : 'mung'), PET = new Proxy({}, { get: (o, p) => PETS[petK()][p] });
function petBonus() { const P = PETS[petK()], f = petForm(); return { atk: P.atk[f], hp: P.hp[f] }; }
function petLine(k, f) { const P = PETS[k], iv = [3, 2.6, 2.2, 1.7][Math.max(0, f)] * P.iv, a = []; a.push(iv.toFixed(1) + '초마다 콕 (피해 ' + Math.round(P.d * 100) + '%)'); if (P.atk[3]) a.push('공격 +' + P.atk[Math.max(1, f)] + '%'); if (P.hp[3]) a.push('체력 +' + P.hp[Math.max(1, f)] + '%'); if (P.heal) a.push('7초마다 체력 ' + P.heal[Math.max(1, f)] + '% 회복'); a.push('재료 끌어오기 ' + (P.mag > 20 ? '넓게' : '보통')); return a.join(' · '); }

/* ---------- 캐릭터 꾸미기 30종(BK 11/14): 골드로 사는 겉모습 전용. 능력치 없음, 직업마다 따로 착용 ---------- */
// c: 옷 색(그림 다시 칠하기) · a: 발밑 오라 · t: 움직일 때 자국
const SKINS = [
  ['c_red', 'c', '진홍', 1500, '#e0304a'], ['c_orange', 'c', '노을', 1500, '#ff8a3d'], ['c_yellow', 'c', '레몬', 1500, '#ffd23d'], ['c_lime', 'c', '새싹', 1500, '#7ddc4a'],
  ['c_teal', 'c', '청록', 1500, '#2fc8b4'], ['c_sky', 'c', '하늘', 1500, '#4fb4ff'], ['c_navy', 'c', '심해', 2000, '#3150d8'], ['c_violet', 'c', '보라', 2000, '#9a5cff'],
  ['c_pink', 'c', '벚꽃', 2000, '#ff8fc8'], ['c_mint', 'c', '민트', 2000, '#8fffd6'], ['c_choco', 'c', '초코', 2000, '#8a5a3a'], ['c_obs', 'c', '흑요석', 3000, '#2a2238', 'obs'],
  ['c_silver', 'c', '백은', 3000, '#e8eef8', 'sil'], ['c_inv', 'c', '네온 반전', 4000, '#ff2bd6', 'inv'], ['c_gold', 'c', '황금', 5000, '#ffc93d', 'gold'], ['c_rainbow', 'c', '무지개', 8000, '#ff5e7e', 'rb'],
  ['a_ember', 'a', '불씨 오라', 3000, '#ff8a3d'], ['a_frost', 'a', '서리 오라', 3000, '#9fe8ff'], ['a_leaf', 'a', '숲 오라', 3000, '#7dff9a'], ['a_heart', 'a', '하트 오라', 4000, '#ff8fc8'],
  ['a_void', 'a', '공허 오라', 4000, '#a35cff'], ['a_holy', 'a', '성광 오라', 5000, '#ffe28a'], ['a_volt', 'a', '번개 오라', 5000, '#7df9ff'], ['a_star', 'a', '별무리 오라', 8000, '#ffffff'],
  ['t_dust', 't', '반짝 먼지', 2000, '#fff3b0'], ['t_petal', 't', '꽃잎 자국', 3000, '#ffa8d0'], ['t_flame', 't', '불꽃 발자국', 3000, '#ff7a2e'], ['t_bubble', 't', '비눗방울', 3000, '#a8f0ff'],
  ['t_ghost', 't', '네온 잔상', 4000, '#ff2bd6'], ['t_comet', 't', '혜성 꼬리', 6000, '#7df9ff'],
].map(([id, s, name, cost, col, fx]) => ({ id, s, name, cost, col, fx }));
function skA(h, a) { const n = parseInt(h.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
const SKIN = Object.fromEntries(SKINS.map(o => [o.id, o])), SKSLOT = { c: '옷 색', a: '오라', t: '자국' };
function skOwn(S) { if (SV.sk.own[S.id]) return true; try { const B = opts && opts.bonus; return !!(B && (B.state().own || {})['g:raid:' + S.s + ':' + S.id.replace(/_/g, '')]); } catch (e) { return false; } } // 관리자 지급(/admin)도 가진 것
function skEq(cls) { SV.sk = SV.sk || { own: {}, eq: {} }; return SV.sk.eq[cls] || (SV.sk.eq[cls] = {}); }
function hexHsl(h) { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let hh = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; } return [(hh * 60 + 360) % 360, s, l]; }
function hsl2(h, s, l, o, i) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; let r, g, b; if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]; o[i] = (r + m) * 255; o[i + 1] = (g + m) * 255; o[i + 2] = (b + m) * 255; }
// 그림 다시 칠하기: 피부색(주황빛·밝음)과 무채색 금속은 그대로 두고 색 있는 천·장식만 바꾼다. ctx.filter 는 사파리에서 안 돼서 픽셀로 직접.
function recolor(src, S) {
  const W = src.width, H = src.height, c = mkc(W, H), g = c.getContext('2d'); g.drawImage(src, 0, 0); let im; try { im = g.getImageData(0, 0, W, H); } catch (e) { return src; }
  const d = im.data, [th, ts] = hexHsl(S.col), fx = S.fx;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue; const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, dd = mx - mn, s = dd ? dd / (1 - Math.abs(2 * l - 1) + 1e-6) : 0;
    let h = 0; if (dd) h = ((mx === r ? ((gg - b) / dd) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4) * 60 + 360) % 360;
    if (h > 8 && h < 42 && s > .18 && s < .7 && l > .42) continue; // 피부
    if (fx === 'obs') { hsl2(265, s * .35, l * .55, d, i); continue; }
    if (fx === 'sil') { hsl2(215, s * .12, Math.min(.95, .25 + l * .85), d, i); continue; }
    if (s < .14) { if (fx === 'gold') hsl2(44, .55, Math.min(.9, l * 1.05), d, i); continue; } // 금속·검정
    if (fx === 'inv') hsl2((h + 180) % 360, Math.min(1, s * 1.15), l, d, i);
    else if (fx === 'rb') hsl2(((i / 4 / W) * 1.6) % 360, Math.max(.65, s), Math.min(.72, Math.max(.3, l)), d, i);
    else if (fx === 'gold') hsl2(44, Math.max(.7, s), Math.min(.82, l * 1.12 + .05), d, i);
    else hsl2(th, Math.min(1, s * .35 + ts * .65), l, d, i);
  }
  g.putImageData(im, 0, 0); return c;
}
function skinSp(sp, id) { if (!sp || !id || !SKIN[id]) return sp; const m = sp._sk || (sp._sk = {}); return m[id] || (m[id] = Object.assign({}, sp, { c: recolor(sp.c, SKIN[id]) })); }
// 오라·자국 (그리기 전용)
function skinAura(g, x, y, id, s) {
  const S = SKIN[id]; if (!S) return; const t = G ? G.t : performance.now() / 1000, col = S.col; s = s || 1;
  g.save(); g.globalCompositeOperation = 'lighter'; const pu = .75 + .25 * Math.sin(t * 3);
  g.globalAlpha = .55 * pu; g.fillStyle = rg(g, x, y, 0, 46 * s, [[0, skA(col, .55)], [1, skA(col, 0)]]); g.beginPath(); g.ellipse(x, y, 46 * s, 14 * s, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = skA(col, .55 * pu); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 34 * s, 10 * s, 0, 0, TAU); g.stroke();
  const n = id === 'a_star' ? 9 : 6;
  for (let i = 0; i < n; i++) { const k = ((t * .6 + i / n) % 1), a = i * 2.4 + t * (id === 'a_void' ? -1.5 : 1.2), px = x + Math.cos(a) * 30 * s, py = y - k * 90 * s;
    if (id === 'a_heart') { g.globalAlpha = 1 - k; g.fillStyle = col; g.font = (10 * s) + 'px sans-serif'; g.fillText('♥', px, py); g.globalAlpha = 1; }
    else if (id === 'a_volt' && i % 2) { g.strokeStyle = skA(col, (1 - k) * .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 5, py - 8); g.lineTo(px - 2, py - 10); g.lineTo(px + 3, py - 18); g.stroke(); }
    else if (id === 'a_frost') { g.strokeStyle = skA(col, (1 - k) * .9); g.lineWidth = 1.2; g.beginPath(); for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; g.moveTo(px - Math.cos(b) * 4, py - Math.sin(b) * 4); g.lineTo(px + Math.cos(b) * 4, py + Math.sin(b) * 4); } g.stroke(); }
    else glw(g, px, py, (id === 'a_holy' ? 7 : 5) * s * (1 - k * .5), col, (1 - k) * .9);
  }
  if (id === 'a_holy') { g.fillStyle = lg(g, 0, y - 150 * s, 0, y, [[0, skA(col, 0)], [1, skA(col, .22 * pu)]]); g.fillRect(x - 22 * s, y - 150 * s, 44 * s, 150 * s); }
  if (id === 'a_void') { g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(20,0,40,.35)'; g.beginPath(); g.ellipse(x, y, 24 * s, 7 * s, 0, 0, TAU); g.fill(); }
  g.restore();
}
function skinTrail(P, id, dt) {
  const S = SKIN[id]; if (!S) return; const T = G.skT || (G.skT = []), mv = Math.abs(P.x - (P._sx ?? P.x)) + Math.abs(P.y - (P._sy ?? P.y)); P._sx = P.x; P._sy = P.y;
  G.skA = (G.skA || 0) + mv; const step = id === 't_ghost' ? 26 : id === 't_comet' ? 6 : 14;
  while (G.skA > step) { G.skA -= step; if (T.length < 60) T.push({ x: P.x + rnd(-6, 6), y: P.y + rnd(-3, 3), z: P.z + (id === 't_comet' ? 50 : id === 't_bubble' ? 30 : 4), t: 0, life: id === 't_ghost' ? .35 : id === 't_comet' ? .45 : .9, r: rnd(0, TAU), f: P.f, fr: id === 't_ghost' ? pFrame() : null }); }
  for (const q of T) { q.t += dt; if (id === 't_bubble') q.z += dt * 30; if (id === 't_petal') { q.z = Math.max(0, q.z - dt * 8); q.r += dt * 3; } }
  G.skT = T.filter(q => q.t < q.life);
}
function drawTrail(g, id) {
  const S = SKIN[id], T = G.skT; if (!S || !T) return; g.save();
  for (const q of T) { const k = 1 - q.t / q.life, x = q.x, y = q.y - q.z;
    if (id === 't_ghost' && q.fr) { g.globalAlpha = k * .35; g.globalCompositeOperation = 'lighter'; const sp = skinSp(SPR.p[q.fr], skEq(G.cls).c); if (sp) put(g, sp, x, y, q.f, .5 * CS, 0); continue; }
    g.globalCompositeOperation = id === 't_petal' ? 'source-over' : 'lighter';
    if (id === 't_petal') { g.globalAlpha = k; g.fillStyle = S.col; g.save(); g.translate(x, y); g.rotate(q.r); g.beginPath(); g.ellipse(0, 0, 4, 2, 0, 0, TAU); g.fill(); g.restore(); }
    else if (id === 't_bubble') { g.globalAlpha = k * .8; g.strokeStyle = S.col; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 3 + (1 - k) * 4, 0, TAU); g.stroke(); }
    else if (id === 't_flame') { glw(g, x, y, 9 * k + 2, S.col, k * .9); glw(g, x, y - 4 * (1 - k), 4 * k, '#ffe28a', k); }
    else if (id === 't_comet') glw(g, x, y, 14 * k + 2, S.col, k * .7);
    else glw(g, x, y - (1 - k) * 10, 4 * k + 1, S.col, k);
  }
  g.restore();
}
/* =================== 4장 20스테이지 + 이야기 (BK 11/14) =================== */
// 새 적: 걷는 적은 SPR.e 구조({w0,w1,w2,wind,hit,hurt}) + put()으로 그린다(2.5D 정리와 같은 틀)
Object.assign(ET, {
  ad: { name: '광고 드론 떼', hp: 60, atk: 12, spd: 150, w: 16, h: 30, fly: 76, sc: .55, rim: '#ff5ad8', exp: 8, desc: '꺼지지 않는 광고판이 날개를 단 것. 떼로 몰려와 몸통 박치기를 해요.' },
  clone: { name: '복제체', hp: 330, atk: 24, spd: 104, w: 22, h: 90, sc: .5, rim: '#7df9ff', exp: 34, desc: '균열이 비춘 내 그림자. 사라졌다가 등 뒤에서 나타나요.' },
  spider: { name: '간판 거미', hp: 15000, atk: 34, spd: 0, w: 92, h: 110, rim: '#ff5ad8', exp: 900, boss: 1, desc: '옥상 간판들을 다리 삼아 일어선 거대 거미. 내려찍은 뒤엔 다리가 박혀요.' },
  hydra: { name: '서버 히드라', hp: 24000, atk: 40, spd: 0, w: 130, h: 150, rim: '#4fd8ff', exp: 1300, boss: 1, desc: '세 머리를 가진 서버 덩어리. 레이저를 다 쏘면 고개를 숙여 쉬어요.' },
  echo: { name: '균열 군주 에코', hp: 36000, atk: 46, spd: 0, w: 34, h: 120, rim: '#b46bff', exp: 2000, boss: 1, desc: '균열의 메아리. 흩어진 빛을 모아 하나로 되돌리려 해요.' },
});
ET.boss.boss = 1;
function isB(e) { const d = e && ET[e.t]; return !!(d && d.boss); }
ROOMS[4].s = '보스';
const CH = [
  { name: '버려진 7호선 기지', col: '#7df9ff', rooms: ROOMS },
  { name: '네온 시장 옥상', col: '#ff5ad8', bg: 'roof',
    th: { wall: ['#2a1238', '#120818'], stripe: '#ff5ad8', lamp: '#ffd166', floor: ['#241a30', '#0a0710'], glow: 'rgba(255,90,216,.16)' },
    rooms: [
      { name: '간판 골목', s: '골목', L: 1050, waves: [['ad', 'ad', 'ad', 'grunt'], ['grunt', 'shield', 'ad', 'ad']], tip: '광고 드론은 떼로 와요. 넓게 휘두르는 기술로 한 번에!' },
      { name: '바람 부는 난간', s: '난간', L: 1100, haz: 'wind', waves: [['ad', 'ad', 'shield', 'grunt'], ['drone', 'ad', 'ad', 'grunt', 'grunt']], tip: '화살표가 보이면 곧 바람이 불어요. 반대쪽으로 버티세요' },
      { name: '떨어지는 간판', s: '간판', L: 1100, haz: 'sign', waves: [['grunt', 'grunt', 'ad', 'ad'], ['elite', 'ad', 'ad']], tip: '바닥에 빨간 원이 생기면 간판이 떨어져요' },
      { name: '옥상 물탱크', s: '탱크', L: 1150, haz: ['sign', 'wind'], crates: 1, waves: [['shield', 'shield', 'ad', 'ad'], ['drone', 'drone', 'ad', 'ad', 'grunt'], ['elite', 'shield', 'ad']], tip: '상자를 부수면 회복 구슬이 나와요' },
      { name: '보스', s: '보스', L: 950, boss: 'spider', waves: [], tip: '뛰어올라 내려찍은 뒤엔 다리가 박혀 못 움직여요. 그때 몰아치세요!' },
    ] },
  { name: '심해 데이터 센터', col: '#4fd8ff', bg: 'server',
    th: { wall: ['#0a1e33', '#040b16'], stripe: '#4fd8ff', lamp: '#9ff7ff', floor: ['#0e2236', '#03080e'], glow: 'rgba(60,200,255,.16)' },
    rooms: [
      { name: '냉각 통로', s: '냉각', L: 1050, haz: 'gas', waves: [['grunt', 'drone', 'clone'], ['clone', 'shield', 'drone']], tip: '파란 냉각 가스 안에 있으면 체력이 조금씩 깎여요' },
      { name: '레이저 격자', s: '격자', L: 1100, haz: 'laser', waves: [['clone', 'clone', 'grunt'], ['drone', 'drone', 'shield', 'clone']], tip: '바닥에 깔리는 레이저는 점프로 넘어요' },
      { name: '복제 실험실', s: '복제', L: 1100, waves: [['clone', 'clone', 'clone'], ['elite', 'clone', 'clone']], tip: '복제체는 사라졌다가 등 뒤에서 나타나요. 뒤를 조심!' },
      { name: '서버 숲', s: '서버', L: 1150, haz: ['gas', 'laser'], crates: 1, waves: [['clone', 'drone', 'shield', 'grunt'], ['elite', 'clone', 'drone'], ['clone', 'clone', 'elite']], tip: '가스와 레이저가 번갈아 와요' },
      { name: '보스', s: '보스', L: 1000, boss: 'hydra', waves: [], tip: '세 머리가 레이저를 다 쏘면 지쳐서 고개를 숙여요. 그때!' },
    ] },
  { name: '하늘 정원 탑', col: '#ffd166', bg: 'sky',
    th: { wall: ['#3a2a5a', '#1a1230'], stripe: '#ffd166', lamp: '#fff0c0', floor: ['#3a3450', '#151022'], glow: 'rgba(255,200,120,.14)' },
    rooms: [
      { name: '구름 다리', s: '다리', L: 1100, haz: 'fall', waves: [['ad', 'ad', 'clone', 'grunt'], ['shield', 'clone', 'ad', 'ad']], tip: '금 간 바닥이 깜빡이면 곧 무너져요. 비켜서거나 점프!' },
      { name: '돌풍 테라스', s: '돌풍', L: 1100, haz: 'gust', waves: [['clone', 'clone', 'drone', 'drone'], ['elite', 'ad', 'ad', 'ad']], tip: '돌풍은 바람보다 세요. 반대쪽으로 버티세요' },
      { name: '거울 정원', s: '정원', L: 1150, haz: ['fall', 'sign'], waves: [['clone', 'clone', 'shield', 'ad', 'ad'], ['elite', 'elite'], ['clone', 'clone', 'clone', 'drone']], tip: '정원 장식이 떨어지기도 해요. 빨간 원을 피하세요' },
      { name: '정상 계단', s: '계단', L: 1200, haz: ['gust', 'fall'], crates: 1, waves: [['elite', 'clone', 'ad', 'ad'], ['shield', 'shield', 'clone', 'drone', 'drone'], ['elite', 'elite', 'clone']], tip: '마지막 계단! 회복 구슬을 아껴 두세요' },
      { name: '보스', s: '보스', L: 1000, boss: 'echo', waves: [], tip: '에코가 사라지면 등 뒤를 보세요. 큰 기술 뒤에 빈틈이 있어요' },
    ] },
];
/* ---------- 이야기: 장 시작(a) · 보스 앞(b) · 보스 뒤(c). 한 번 본 대화는 도감 '이야기'에서 다시 봐요 ---------- */
const WHO = { lumi: ['루미', '#7df9ff'], echo: ['에코', '#c084ff'], mung: ['뭉치', '#ffb3e6'], unk: ['???', '#c9cfe0'] };
const STORY = [
  { a: [['lumi', '통신 연결 완료! 저는 균열 대응 AI 루미예요. 버려진 7호선 기지에서 균열 반응이 터졌어요.'], ['lumi', '녹슨 정비 로봇들이 균열 빛을 먹고 깨어났대요. 정리하면서 안쪽으로 들어가 주세요!'], ['lumi', '어? 승강장에 작은 알 하나가… 반응이 따뜻해요. 조심히 지켜봐 줘요.']],
    b: [['lumi', '거대한 열차 반응! 버려진 열차들이 한 몸으로 엉켜 있어요.'], ['lumi', '돌진이 끝나면 코어가 드러나요. 그때가 기회예요!']],
    c: [['lumi', '마그나 레일 정지 확인! 수고했어요.'], ['mung', '뭉! 뭉뭉!'], ['lumi', '뭉치가 계속 하늘을 쳐다보네요… 신호가 위쪽, 네온 시장 옥상으로 이어져요.']] },
  { a: [['lumi', '여기는 네온 시장 옥상. 바람이 세니까 난간 쪽은 조심!'], ['lumi', '광고 드론들이 떼로 몰려다녀요. 하나하나는 약해도 숫자가 많아요.'], ['mung', '뭉…? (귀가 반짝반짝 빛나요)']],
    b: [['lumi', '옥상 전체가 흔들려요! 간판들을 다리 삼아 거대한 거미가…'], ['unk', '…돌려… 줘…'], ['lumi', '방금 그 목소리 들었어요? 누가 통신에 끼어들었어요.']],
    c: [['lumi', '간판 거미 정지. 그런데 몸속에서 데이터 조각이 나왔어요.'], ['lumi', '「표본 07 — 균열에서 건너온 빛 정령」… 뭉치에 대한 기록이에요.'], ['mung', '뭉…'], ['lumi', '괜찮아, 뭉치. 어디서 왔든 넌 우리 동료야.']] },
  { a: [['lumi', '심해 데이터 센터 도착. 냉각 가스 안에 오래 서 있지 마세요.'], ['lumi', '바닥 레이저는 낮게 깔려요. 점프로 넘어가요!'], ['lumi', '그리고… 여러분과 똑같이 생긴 반응이 있어요. 복제체예요.']],
    b: [['echo', '작은 빛을 데려온 자들이여.'], ['echo', '그 아이는 본래 균열의 것. 돌려보내라.'], ['lumi', '균열 너머의 존재… 이름은 「에코」. 서버 히드라를 움직이고 있어요!']],
    c: [['lumi', '히드라 정지! 에코의 위치를 찾았어요. 하늘 정원 탑 꼭대기예요.'], ['mung', '뭉! (작은 발로 꼭 붙어요)'], ['lumi', '걱정 마. 아무도 너를 억지로 데려가지 못해.']] },
  { a: [['lumi', '하늘 정원 탑. 발판이 부서지고 돌풍이 불어요. 금 간 바닥은 피하세요!'], ['echo', '올라오는구나. 그 아이를 품에 안고서.'], ['lumi', '끝까지 같이 가요. 뭉치도, 저도요.']],
    b: [['echo', '나는 균열의 메아리. 흩어진 빛을 모아 하나로 되돌리는 자.'], ['echo', '그 아이도 돌아오면 다시 완전해진다.'], ['mung', '뭉! 뭉뭉!'], ['lumi', '뭉치가 싫대요. 그럼 답은 정해졌네요!']],
    c: [['echo', '…따뜻하구나. 그 아이가 너희 곁을 고른 이유를 알겠다.'], ['echo', '균열을 닫겠다. 그 빛을… 잘 지켜 다오.'], ['lumi', '균열 반응 0! 모두 정말 고생했어요.'], ['mung', '뭉~!']] },
];

/* =================== 소리 (웹오디오 합성) =================== */
const A = { ctx: null, master: null, muted: false, last: {}, nb: null, next: 0, step: 0 };
try { A.muted = localStorage.getItem('raid_mute') === '1'; } catch (e) {}
function audioInit() {
  if (A.ctx) { if (A.ctx.state!=='running') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : .5;
    const comp = A.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; A.master.connect(comp); comp.connect(A.ctx.destination);
    A.mus = A.ctx.createGain(); A.mus.gain.value = .22; A.mus.connect(A.master);
    const n = A.ctx.sampleRate * .5, b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; A.nb = b;
  } catch (e) { A.ctx = null; }
}
function tone(type, f, t, a, dur, f2, dest) {
  const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .85);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(dest || A.master); o.start(t); o.stop(t + dur + .02);
}
function noise(t, a, dur, ft, f0, f1, q) {
  const s = A.ctx.createBufferSource(); s.buffer = A.nb; const fl = A.ctx.createBiquadFilter(); fl.type = ft; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q || 1;
  const g = A.ctx.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(fl); fl.connect(g); g.connect(A.master); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
}
function sfx(k, p) {
  if (!A.ctx || A.muted) return; const t = A.ctx.currentTime; if (A.last[k] && t - A.last[k] < .03) return; A.last[k] = t; p = p || 1;
  if (k === 'swing') noise(t, .12, .13, 'bandpass', 900, 3800, 1.4);
  else if (k === 'slash') { noise(t, .5 * p, .07, 'highpass', 2400, 0, 1); tone('sine', 150 * p, t, .55, .13, 48); tone('square', 900, t, .05, .03, 300); }
  else if (k === 'blunt') { tone('sine', 120, t, .6, .16, 40); noise(t, .45, .09, 'lowpass', 1400, 300, 1); }
  else if (k === 'heavy') { tone('sine', 90, t, .9, .32, 30); noise(t, .7, .2, 'lowpass', 2200, 200, 1); noise(t, .35, .06, 'highpass', 3000, 0, 1); tone('sawtooth', 60, t, .2, .2, 35); }
  else if (k === 'magic') { tone('sawtooth', 600, t, .14, .2, 1500); tone('sine', 900, t, .12, .25, 300); }
  else if (k === 'boom') { tone('sine', 70, t, 1, .5, 25); noise(t, .8, .45, 'lowpass', 1600, 120, 1); }
  else if (k === 'arrow') { noise(t, .18, .08, 'highpass', 3000, 6000, 1); tone('triangle', 1200, t, .05, .05, 700); }
  else if (k === 'zap') { tone('sawtooth', 1400, t, .12, .16, 200); noise(t, .2, .12, 'bandpass', 4000, 1500, 3); }
  else if (k === 'ice') { tone('triangle', 1800, t, .12, .3, 900); noise(t, .3, .25, 'highpass', 5000, 2500, 1); tone('sine', 110, t, .5, .2, 50); }
  else if (k === 'jump') tone('triangle', 260, t, .1, .1, 520);
  else if (k === 'dash') noise(t, .25, .16, 'bandpass', 600, 2400, 1);
  else if (k === 'hurt') { tone('square', 200, t, .22, .2, 80); noise(t, .3, .1, 'lowpass', 1800, 400, 1); }
  else if (k === 'block') { tone('square', 1300, t, .12, .06, 900); tone('triangle', 2600, t, .07, .08, 2400); }
  else if (k === 'die') { tone('sine', 300, t, .3, .5, 60); noise(t, .4, .4, 'lowpass', 3000, 200, 1); }
  else if (k === 'pick') [880, 1320].forEach((f, i) => tone('sine', f, t + i * .05, .14, .12));
  else if (k === 'lv') [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, t + i * .07, .14, .22));
  else if (k === 'ult') { tone('sawtooth', 110, t, .3, .8, 440); [784, 988, 1175].forEach((f, i) => tone('sine', f, t + .1 + i * .08, .1, .4)); }
  else if (k === 'warn') [0, .18].forEach(d => tone('square', 660, t + d, .08, .12));
  else if (k === 'train') { noise(t, .6, .9, 'lowpass', 300, 1200, 1); tone('sawtooth', 70, t, .3, .9, 140); }
  else if (k === 'clear') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, t + i * .08, .14, .3));
  else if (k === 'roar') { tone('sawtooth', 90, t, .4, 1.2, 50); tone('sawtooth', 96, t, .3, 1.2, 46); noise(t, .4, 1, 'lowpass', 800, 200, 1); }
  else if (k === 'pet') [1047, 1568].forEach((f, i) => tone('sine', f, t + i * .04, .08, .1));
}
function bossMusic(M, rage) {
  const sp = 60 / M.bpm / 2, now = A.ctx.currentTime; if (A.next < now) A.next = now + .05;
  while (A.next < now + .2) {
    const s = A.step++, ch = M.prg[(s >> 4) % 4], t = A.next, mf = n => 440 * Math.pow(2, (n - 69) / 12);
    if (s % 2 === 0) tone('sawtooth', mf(ch[0] - 12 + (s % 8 === 6 ? 12 : 0)), t, .38, sp * 1.7, 0, A.mus);
    if (s % 4 === 0 || (M.kick === 2 && s % 8 === 3)) tone('sine', 62, t, .75, .18, 38, A.mus);
    if (s % 8 === 4) noise(t, .32, .14, 'bandpass', 1800, 500, 1);
    if (s % 2 === 1 || rage) noise(t, rage ? .09 : .06, .03, 'highpass', 8000, 0, 1);
    if (s % 2 === 0) { const n = M.lead[(s >> 1) % 8]; tone(M.wv, mf(ch[1] + 12 + n + (rage && (s >> 4) % 2 ? 12 : 0)), t, .07, sp * 1.6, 0, A.mus); }
    if (s % 16 === 0) tone('triangle', mf(ch[2] + 12), t, .1, sp * 14, 0, A.mus); // 긴 화음 패드
    A.next += sp;
  }
}
// 배경음: 어두운 신스 베이스 + 하이햇. 보스 때 빨라짐
const PRG = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [33, 45, 48, 52]];
// 보스마다 다른 곡(BK 11/15): 템포·코드·멜로디·음색. 체력 절반(분노) 뒤엔 하이햇·옥타브가 더해져 몰아친다
const BMUS = {
  boss: { bpm: 150, prg: [[38, 50, 53, 57], [38, 50, 53, 56], [36, 48, 51, 55], [37, 49, 52, 56]], lead: [0, 3, 7, 10, 7, 3, 12, 10], wv: 'square', kick: 1 },   // 기계 행진: 무겁고 일정한 박
  spider: { bpm: 164, prg: [[40, 52, 55, 59], [41, 53, 56, 60], [43, 55, 58, 62], [41, 53, 56, 60]], lead: [0, 1, 5, 7, 8, 7, 5, 1], wv: 'sawtooth', kick: 2 }, // 네온 거리: 빠르고 날카로운 반음
  hydra: { bpm: 132, prg: [[33, 45, 48, 52], [29, 41, 45, 48], [31, 43, 46, 50], [28, 40, 44, 47]], lead: [0, 7, 3, 10, 12, 10, 7, 3], wv: 'triangle', kick: 1 }, // 심해 서버: 느리고 깊게 울림
  echo: { bpm: 172, prg: [[35, 47, 50, 54], [31, 43, 47, 50], [33, 45, 48, 52], [30, 42, 46, 49]], lead: [12, 10, 7, 5, 7, 10, 14, 12], wv: 'sawtooth', kick: 2 }, // 균열 군주: 가장 빠른 결전 곡
};
function music(boss) {
  if (!A.ctx || A.muted) return;
  if (G && G.ending) { endMusic(); return; }
  const BM = boss && G && G.boss && BMUS[G.boss.t]; if (BM) { bossMusic(BM, !!G.boss.ph2); return; }
  const bpm = boss ? 150 : 118, sp = 60 / bpm / 2, now = A.ctx.currentTime; if (A.next < now) A.next = now + .05;
  while (A.next < now + .2) {
    const s = A.step++, ch = PRG[(s >> 4) % 4], t = A.next, tr = G ? [0, 3, -2, 5][G.ch | 0] : 0, mf = n => 440 * Math.pow(2, (n + tr - 69) / 12);
    if (s % 2 === 0) tone('sawtooth', mf(ch[0] - 12 + (s % 8 === 6 ? 12 : 0)), t, .35, sp * 1.6, 0, A.mus);
    if (s % 4 === 2) noise(t, .1, .04, 'highpass', 7000, 0, 1);
    if (s % 8 === 4 && boss) noise(t, .25, .12, 'bandpass', 1500, 400, 1);
    if (s % 8 === 0) tone('sine', 60, t, .6, .16, 40, A.mus);
    if (s % 3 === 0) tone('triangle', mf(ch[1 + (s >> 1) % 3] + 12), t, .08, sp * 1.2, 0, A.mus);
    A.next += sp;
  }
}

/* =================== 저장 (이 기기) =================== */
let raw0 = null; // 이 창이 마지막으로 읽거나 쓴 저장 그대로
const SV = (() => { let s = null; try { raw0 = localStorage.getItem('raid_save'); s = JSON.parse(raw0 || 'null'); } catch (e) {} return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; })();
function svFix() {
  SV.v = 1; SV.lv = SV.lv || {}; SV.xp = SV.xp || {}; for (const k of CLS) { SV.lv[k] = SV.lv[k] || 1; SV.xp[k] = SV.xp[k] || 0; }
  SV.gear = SV.gear || []; SV.eq = SV.eq || {}; SV.mats = Object.assign({ jelly: 0, stone: 0, gold: 0 }, SV.mats || {}); SV.ex = SV.ex || { d: '', n: 0 };
  SV.pet = Object.assign({ lv: 0, xp: 0, k: 'mung' }, SV.pet || {}); SV.sk = Object.assign({ own: {}, eq: {} }, SV.sk || {}); SV.dex = Object.assign({ m: {}, g: {}, p: {} }, SV.dex || {}); SV.gid = SV.gid || 1; SV.clears = SV.clears || 0; SV.last = SV.last || 'knight'; SV.ch = Object.assign({ u: 1, r: {}, st: {} }, SV.ch || {}); SV.pch = SV.pch || 0;
}
svFix();
// 창(탭)을 두 개 열어 두면 다른 창이 그사이 저장한 것을 먼저 받아들이고 바꾼다. 안 그러면 이 창이 들고 있던 옛 값이 그 창에서 산 것·모은 것을 덮어쓴다.
// SV 를 바꾸고 save() 하는 곳은 모두 바꾸기 바로 앞에서 sync() 를 부른다(tests/test_raid_save.py 가 지킴)
function sync() {
  let s = null, o = null; try { s = localStorage.getItem('raid_save'); if (!s || s === raw0) return; o = JSON.parse(s); } catch (e) {} if (!o || typeof o !== 'object' || Array.isArray(o)) return;
  const m = SV.dex.m; for (const k in SV) delete SV[k]; Object.assign(SV, o); svFix(); raw0 = s; for (const k in m) SV.dex.m[k] = Math.max(SV.dex.m[k] || 0, m[k]); // 이 판에서 잡고 아직 저장 안 한 도감 수는 지킨다
}
function save() { try { const s = JSON.stringify(SV); localStorage.setItem('raid_save', s); raw0 = s; } catch (e) {} }
const need = lv => Math.round(120 * Math.pow(lv, 1.5));
const MAXLV = 20;
function guildLv() { let s = 0; for (const k of CLS) s += SV.lv[k] - 1; return 1 + Math.floor(s / 2); }
function gearOf(id) { return SV.gear.find(q => q.id === id); }
function gearVal(q) { const b = 4 + q.g * 5 + q.t * 2; return Math.round(b * (1 + q.p * .08)); }
function gearStat() { const r = { atk: 0, hp: 0 }; for (const s in SV.eq) { const q = gearOf(SV.eq[s]); if (!q) continue; const v = gearVal(q); if (s === 'w') r.atk += v; else if (s === 'a') r.hp += v; else { r.atk += v / 2; r.hp += v / 2; } } return r; }
function stats(k) {
  const c = CL[k], lv = SV.lv[k], gs = gearStat(), gl = guildLv(), dex = Object.keys(SV.dex.m).length;
  const pb = petBonus(); return { hp: Math.round(c.hp * (1 + .08 * (lv - 1)) * (1 + gs.hp / 100) * (1 + gl * .01) * (1 + pb.hp / 100)), atk: Math.round(c.atk * (1 + .07 * (lv - 1)) * (1 + gs.atk / 100) * (1 + gl * .01 + dex * .005) * (1 + pb.atk / 100)), mp: c.mp, spd: c.spd };
}
function power(k) { const s = stats(k); return Math.round(s.atk * 12 + s.hp * 1.5 + SV.pet.lv * 20); }
const KDAY = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), EX_MAX = 5, EX_GOLD = 300;
function petForm() { const l = SV.pet.lv; return l <= 0 ? 0 : l < 5 ? 1 : l < 10 ? 2 : 3; }
function addGear(slot, g, t) { const q = { id: SV.gid++, s: slot, g, t, p: 0 }; SV.gear.push(q); SV.dex.g[slot + t + '_' + g] = 1; const cur = gearOf(SV.eq[slot]); if (!cur || gearVal(q) > gearVal(cur)) SV.eq[slot] = q.id; if (SV.gear.length > 40) { SV.gear.sort((a, b) => gearVal(b) - gearVal(a)); const keep = new Set(Object.values(SV.eq)); SV.gear = SV.gear.filter((q2, i) => i < 36 || keep.has(q2.id)); } return q; }
function gearName(q) { return GEAR[q.s][q.t] + (q.p ? ' +' + q.p : ''); }

/* =================== 상태 =================== */
let opts, ov, cv, x, panel, btnBar, lay, G = null, raf = 0, last = 0, acc = 0, paused = false, SPR = {}, SPK = 0, BG = {};
let VW = 640; const VH = 360, FY0 = 204, FY1 = 344, BGH = 236, CS = .82; // CS: 캐릭터·일반 적 그림 크기(BK 11/15 조금 작게). BK 11/15: 바닥(싸우는 곳)을 위로 넓힘. 배경 그림은 원래 높이 BGH 그대로 위쪽만 잘림
const keys = {}, touch = { on: false, stick: null, btn: {} };
let inp = { mx: 0, my: 0, atk: 0, atkH: 0, jump: 0, dash: 0, sk: [0, 0, 0, 0], ult: 0, rev: 0 };
/* 협동 살리기(BK 11/15): 쓰러지면 그 자리에 누워 못 움직인다. 살아 있는 동료가 옆에서 '살리기'(E키·💚 버튼)를 누르면 1.5초 뒤 체력 40%로 일어난다 */
const REV_T = 1.5, REV_R = 64;
function revTarget() { const P = G.P; if (!NET.on || P.ghost || G.mode !== 'play') return null; let best = null, bd = REV_R; for (const p of NET.peers.values()) { if (!p.s || !p.gh) continue; const d = Math.hypot(p.s.x - P.x, (p.s.y - P.y) * 1.6); if (d < bd) { bd = d; best = p; } } return best; }
function reviveStep(P, dt) {
  if (inp.rev) { inp.rev = 0; const t = revTarget(); if (t && !P.rev && !P.act && P.z <= 0) { P.rev = { id: t.id, t: 0 }; sfx('pick'); } }
  if (!P.rev) return false; const t = NET.peers.get(P.rev.id);
  if (!t || !t.gh || !t.s || Math.hypot(t.s.x - P.x, (t.s.y - P.y) * 1.6) > REV_R + 10 || inp.mx || inp.my || P.hurt > 0 || P.down > 0) { P.rev = null; return false; }
  P.vx = 0; P.f = Math.sign(t.s.x - P.x) || P.f; P.rev.t += dt; if (Math.random() < .3) burst(t.s.x + rnd(-14, 14), t.s.y, 10, '#6bff9a', 1, 60);
  if (P.rev.t >= REV_T) { NET.send({ k: 'rev', to: t.id }); tx(t.s.x, t.s.y - 120, '살렸어요!', '#6bff9a', 15); sfx('lv'); burst(t.s.x, t.s.y, 40, '#6bff9a', 26, 200); ring(t.s.x, t.s.y, 90, '#6bff9a'); P.rev = null; }
  return true;
}
function gotRevived() { const P = G.P; if (!P.ghost) return; P.ghost = 0; P.hp = Math.round(G.st.hp * .4); P.inv = 2.5; P.down = 0; P.hurt = 0; P.vz = 0; tx(P.x, P.y - 120, '동료가 살려 줬어요!', '#6bff9a', 15); sfx('lv'); burst(P.x, P.y, 40, '#6bff9a', 26, 200); ring(P.x, P.y, 90, '#6bff9a'); NET.cast({ k: 'p', ...NET.me() }); }
function drawRevive(g) { // 쓰러진 동료 위 안내 + 살리는 중 원형 게이지
  if (!NET.on) return; const P = G.P, me = revTarget();
  for (const p of NET.peers.values()) { if (!p.s || !p.gh) continue; const x = p.s.x, y = p.s.y, pu = .5 + .5 * Math.sin(G.t * 6);
    g.save(); g.strokeStyle = 'rgba(107,255,154,' + (.35 + .3 * pu) + ')'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(x, y, REV_R, REV_R / 1.6, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    const prog = P.rev && P.rev.id === p.id ? P.rev.t / REV_T : (p.rvBy || 0); g.font = '400 11px ' + FONT_K; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)';
    const msg = prog > 0 ? '살리는 중…' : me === p ? (touch.on ? '💚 버튼을 눌러 살리기' : 'E 키로 살리기') : '도와줘요!'; g.strokeText(msg, x, y - 70); g.fillStyle = '#9dffb8'; g.fillText(msg, x, y - 70);
    if (prog > 0) { g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 6; g.beginPath(); g.arc(x, y - 96, 14, 0, TAU); g.stroke(); g.strokeStyle = '#6bff9a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 96, 14, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, prog)); g.stroke(); }
    g.restore(); }
  if (P.ghost) { let by = 0; for (const p of NET.peers.values()) if (p.rv && p.rv.to === NET.id) by = Math.max(by, p.rv.p / 100); g.save(); g.font = '400 12px ' + FONT_K; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; /* r7: 안내 글자는 hud() 가 안내 띠 아래 고정 자리에 그림(동료 이름표와 안 겹치게) */
    if (by > 0) { g.strokeStyle = '#6bff9a'; g.lineWidth = 4; g.beginPath(); g.arc(P.x, P.y - 136, 14, -Math.PI / 2, -Math.PI / 2 + TAU * by); g.stroke(); } g.restore(); }
}

/* =================== 스프라이트 준비 =================== */
function sprK() { return clamp(.5 * lay.s * lay.dpr, .5, 1.5); }
function buildSprites(cls) {
  const k = sprK(); if (SPR.cls === cls && SPK === k) return; SPK = k; const c = CL[cls];
  SPR = { cls, p: {}, e: {} };
  if (ATL.sp[cls]) SPR.p = ATL.sp[cls]; else for (const f of FRAMES) SPR.p[f] = bake(ART[cls], joints(f), k, c.col, c.col2, [360, 300, 30]);
  for (const t of ['grunt', 'shield', 'elite']) {
    if (ATL.sp[t]) { SPR.e[t] = ATL.sp[t]; continue; }
    const fn = EART[t], sh = t === 'shield', ek = lay.s * lay.dpr * ET[t].sc;
    SPR.e[t] = {
      w0: bake(fn, { ph: 0, shield: sh }, ek, ET[t].rim, '#7df9ff'), w1: bake(fn, { ph: 1.6, shield: sh }, ek, ET[t].rim, '#7df9ff'), w2: bake(fn, { ph: -1.6, shield: sh }, ek, ET[t].rim, '#7df9ff'),
      wind: bake(fn, { ph: 0, arm: -1.9, lean: -.2, shield: sh }, ek, ET[t].rim, '#7df9ff'), hit: bake(fn, { ph: .8, arm: 1.3, lean: .3, shield: sh }, ek, ET[t].rim, '#7df9ff'),
      hurt: bake(fn, { ph: .4, hurt: 1, arm: .9, shield: sh }, ek, ET[t].rim, '#7df9ff'),
    };
  }
  if (ATL.boss) { if (!ATL.boss.carHD) { ATL.boss.carHD = bossHD(ATL.boss.car, 'car'); ATL.boss.headHD = bossHD(ATL.boss.head, 'head'); } SPR.car = ATL.boss.carHD; SPR.head = ATL.boss.headHD; } else { SPR.car = bake(carArt, 0, lay.s * lay.dpr * .66, '#ff5a7a', '#7df9ff', [190, 150, 20]); SPR.head = bake(headArt, 0, lay.s * lay.dpr * .8, '#ff5a7a', '#7df9ff', [320, 200, 20]); }
  SPR.crate = bake(crateArt, 0, k, '#ffb070', '#7df9ff', [90, 90, 10]);
  for (const k2 of CLS) if (!SPR['por_' + k2]) SPR['por_' + k2] = ATL.sp[k2] ? ATL.sp[k2].idle : bake(ART[k2], joints('idle'), k * .8, CL[k2].col, CL[k2].col2);
}
function carArt(g) {
  shape(g, [[-70, -110], [64, -114], [78, -96], [76, -34], [62, -22], [-66, -22], [-78, -36], [-80, -96]], lg(g, 0, -114, 0, -22, [[0, '#4d5578'], [.5, '#2a304a'], [1, '#141828']]));
  for (let i = 0; i < 4; i++) { g.save(); g.shadowColor = '#ff2244'; g.shadowBlur = 10; shape(g, [[-58 + i * 32, -92], [-36 + i * 32, -92], [-36 + i * 32, -70], [-58 + i * 32, -70]], '#ff3d5a', 0); g.restore(); }
  curve(g, [[-74, -56], [74, -56]], 'rgba(255,90,110,.6)', 2); g.fillStyle = '#0a0b12';
  [[-44, -16], [44, -16]].forEach(w => { g.beginPath(); g.arc(w[0], w[1], 15, 0, TAU); g.fill(); dot(g, w[0], w[1], 4, '#ff6a6a'); });
  shape(g, [[-14, -128], [14, -128], [16, -112], [-16, -112]], '#2b2f44'); dot(g, 0, -122, 3, '#ffb347');
}
function headArt(g) {
  shape(g, [[80, -150], [-30, -160], [-96, -110], [-120, -50], [-110, -10], [-40, 6], [80, -6], [96, -60]], lg(g, 0, -160, 0, 6, [[0, '#5a6288'], [.6, '#262b42'], [1, '#121522']]));
  shape(g, [[-104, -30], [-150, -8], [-138, 14], [-40, 14], [-50, -14]], '#202436');
  for (let i = 0; i < 7; i++) shape(g, [[-138 + i * 14, 2], [-131 + i * 14, 18], [-124 + i * 14, 2]], '#d9deef', 0);
  g.save(); g.shadowColor = '#ff2244'; g.shadowBlur = 24; shape(g, [[-80, -96], [-40, -108], [-28, -90], [-70, -78]], '#ff2244'); g.restore(); dot(g, -56, -94, 5, '#fff');
  curve(g, [[40, -144], [-20, -136]], 'rgba(255,90,110,.6)', 2.5); curve(g, [[60, -20], [-30, -12]], 'rgba(255,90,110,.6)', 2.5);
  for (let i = 0; i < 3; i++) dot(g, 20 + i * 18, -80, 3, '#ffb347');
}
function crateArt(g) {
  shape(g, [[-34, -64], [34, -66], [36, 0], [-36, 0]], lg(g, 0, -66, 0, 0, [[0, '#8a6a46'], [1, '#4e3a26']]), .2);
  curve(g, [[-30, -60], [30, -4]], '#3a2a1a', 4); curve(g, [[30, -60], [-30, -4]], '#3a2a1a', 4); curve(g, [[-34, -33], [34, -33]], '#3a2a1a', 3);
  dot(g, 0, -33, 3, '#7df9ff');
}

/* =================== 판 시작·방 =================== */
function newRun(cls, ch) {
  sync(); SV.last = cls; save(); buildSprites(cls); const st = stats(cls); ch = clamp(ch | 0, 0, CH.length - 1); ROOMS = CH[ch].rooms;
  G = { cls, ch, am: 1.3 + ch * .4, c: CL[cls], st, t: 0, room: -1, kills: 0, combo: 0, comboT: 0, maxCombo: 0, score: 0, rooms: 0, hitN: 0, shake: 0, stop: 0, slow: 0, flash: 0, fade: 0, mode: 'play', cont: 0, drops: { gear: [], jelly: 0, stone: 0, xp: 0, gold: 0 }, pauseLeft: NET.on ? 0 : 1, petT: 1, bossDead: 0, eid: 0,
    P: { x: 120, y: 290, z: 0, vx: 0, vz: 0, f: 1, hp: st.hp, mp: st.mp, ult: 0, act: null, ci: 0, cq: 0, cd: [0, 0, 0, 0], inv: 0, hurt: 0, down: 0, run: 0, dashT: 0, lastTap: {}, air: 0 },
    pet: petForm() ? { x: 80, y: 280, z: 30, t: 0 } : null,
  };
  G.amX = G.am; if (ch === 0 && SV.ch.u < 2 && !SV.clears) G.am *= .8; // 1장을 한 번도 못 깬 사람에게만 적 공격 피해 조용히 ×0.8 (난이도는 그대로)
  nextRoom(); spx('ad'); spx('clone'); talk(G.ch, 'a', null, 1);
}
function nextRoom() {
  G.room++; G.si = G.ch * 5 + G.room; const R = ROOMS[G.room]; G.R = R; G.L = R.L; G.wave = -1; G.en = []; G.pr = []; G.ar = []; G.fx = []; G.tx = []; G.it = []; G.ep = []; G.haz = []; G.totems = [];
  G.camX = 0; G.ocX = 0; G.gate = 0; G.roomT = 0; G.roomHits = 0; G.tipT = 8.6; G.rtT = 0; G.hazT = 3; G.boss = null;
  const P = G.P; P.x = 90 + (touch.on ? 60 : 0) - (NET.on ? NET.slot() * 22 : 0); P.y = 292 - (NET.on ? NET.slot() * 16 : 0); P.z = 0; P.vx = 0; P.vz = 0; P.f = 1; P.act = null; G.fade = 1;
  P.rev = null; // 쓰러진 채로 다음 방에 같이 옮겨 가고, 동료가 살려 줘야 일어난다(BK 11/15)
  if (R.boss) talk(G.ch, 'b');
  if (NET.guest) return; // 협동 손님: 적은 방장이 보내 준다
  if (R.crates) for (let i = 0; i < 5; i++) G.en.push(mkEnemy('crate', 300 + i * 160, FY0 + 20 + (i * 37) % 80));
  if (R.boss) { const b = mkEnemy(R.boss === 1 ? 'boss' : R.boss, 760, 296); G.boss = b; G.en.push(b); b.st = 'enter'; b.tm = 2.2; sfx('roar'); G.shake = 8; G.bossCut = { t: 0 }; }
  else spawnWave();
}
function mkEnemy(t, ex, ey) {
  if (t === 'crate') return { id: ++G.eid, t, x: ex, y: ey, z: 0, vx: 0, vz: 0, f: -1, hp: 60, mhp: 60, w: 26, h: 50, st: 'idle', tm: 0, fl: 0, crate: 1 };
  const d = ET[t], m = (1 + G.ch * .55 + G.room * .12) * (d.boss || t === 'boss' ? 1.15 : 1.25); // BK 11/15 난이도 올림
  const e = { id: ++G.eid, t, x: ex, y: ey, z: d.fly || 0, vx: 0, vz: 0, f: -1, hp: Math.round(d.hp * m), mhp: Math.round(d.hp * m), w: d.boss || t === 'boss' ? d.w : Math.round(d.w * CS), h: d.boss || t === 'boss' ? d.h : Math.round(d.h * CS), st: 'walk', tm: rnd(.3, 1), fl: 0, stun: 0, jug: 0, curse: 0, frz: 0, ph: 0, cdA: rnd(.8, 1.6) };
  if (!d.boss && t !== 'boss') { const vr = (G.vrN = ((G.vrN || 0) + 1) % 3); e.vr = t === 'elite' ? 0 : vr; e.vs = [1, 1.06, .94][e.vr]; e.ws = rnd(.85, 1.15); e.ph = rnd(0, 8); } // 같은 적도 마리마다 크기 ±6%·색조 ±10°·걸음 박자 다르게
  if (t === 'boss') { e.segs = []; for (let i = 0; i < 6; i++) e.segs.push({ x: ex + 70 + i * 64, y: ey - 20 + Math.sin(i) * 14 }); e.ph2 = 0; e.core = 0; e.cool = 2; e.hp = e.mhp = Math.round(d.hp * (1 + (SV.lv[G.cls] - 1) * .05)); }
  else if (d.boss) boss2Init(e);
  // 협동 인원수 난이도(BK 11/14): 체력만 — 일반 1명100/2명160/3명220/4명280%, 보스 100/150/200/250%. 공격력은 그대로
  const np = NET.on ? Math.min(4, NET.peers.size + 1) : 1;
  if (np > 1) { const k = (t === 'boss' || d.boss) ? 1 + .5 * (np - 1) : 1 + .6 * (np - 1); e.hp = e.mhp = Math.round(e.mhp * k); }
  return e;
}
function spawnWave() {
  G.wave++; const W = G.R.waves[G.wave]; if (!W) return false;
  W.forEach((t, i) => { const ex = G.ocX + VW + (G.room === 0 && G.wave === 0 ? -70 : 30) + i * 34; /* 감독관 3차: 등장 위치는 예전 카메라 식(G.ocX) 기준 그대로 — 폰에서 버튼 왼쪽으로 당겼더니 난이도가 올라서 되돌림. 버튼 구역의 적은 drawTouch 에서 버튼을 옅게 하고 화살표로 알린다 */ const ey = FY0 + 12 + ((i * 47 + G.wave * 23) % (FY1 - FY0 - 24)); const e = mkEnemy(t, ex, ey); /* BK 11/15: 적은 모두 오른쪽에서 왼쪽으로 */ e.spawnT = .4; G.en.push(e); });
  return true;
}

/* =================== 플레이어 =================== */
function startAct(def, kind, idx) {
  const P = G.P; P.act = { def, t: 0, kind, idx, did: 0, hitN: 0, rep: 0, hitSet: new Set() }; P.run = 0;
  if (def.move) { P.vx = def.move * P.f; P.mt = def.mt; }
  if (def.hop) { P.vz = def.hop; P.air = 1; }
  if (def.inv) P.inv = Math.max(P.inv, .3);
  if (def.blink) { P.x = clamp(P.x - P.f * def.blink, 20, G.L - 20); burst(P.x, P.y, 60, G.c.col, 18, 160); }
  if (def.step) P.vx = def.step * P.f * 4;
  if (kind !== 'combo' || def.proj) sfx(def.proj ? (def.proj.k === 'arrow' || def.proj.k === 'pierce' ? 'arrow' : 'magic') : 'swing'); else sfx('swing');
}
function playerUpdate(dt) {
  const P = G.P, c = G.c; P.inv -= dt; P.hurt -= dt; for (let i = 0; i < 4; i++) P.cd[i] -= dt; P.ultCd = (P.ultCd || 0) - dt;
  P.mp = Math.min(G.st.mp, P.mp + dt * 6);
  if (P.ghost) { P.act = null; P.vx = 0; P.rev = null; if (P.z > 0 || P.vz) { P.vz -= 1100 * dt; P.z += P.vz * dt; if (P.z <= 0) { P.z = 0; P.vz = 0; } } inp.rev = 0; return; }
  if (reviveStep(P, dt)) return;
  if (P.down > 0) { P.down -= dt; physics(P, dt, 1); return; }
  const mx = inp.mx, my = inp.my, A_ = P.act;
  // 입력: 기술(취소 가능), 필살기, 공격
  const canCancel = !A_ || (A_.t >= A_.def.at && !A_.isUlt);
  for (let i = 0; i < 4; i++) if (inp.sk[i]) {
    const s = c.sk[i]; inp.sk[i] = 0;
    if (P.hurt > 0) continue;
    if (P.cd[i] > 0) { tip(P, '⏳'); continue; } if (P.mp < s.mp) { tip(P, '기력 부족'); continue; }
    if (canCancel && !(A_ && A_.kind === 'sk' && A_.idx === i)) { if (mx) P.f = Math.sign(mx); P.mp -= s.mp; P.cd[i] = s.cd; startAct(s, 'sk', i); G.flash = Math.max(G.flash, .08); }
  }
  if (inp.ult) { inp.ult = 0; if (P.ult >= 100 && canCancel && P.hurt <= 0) { P.ult = 0; startAct(c.ult, 'ult', 0); P.act.isUlt = 1; P.inv = c.ult.t + .3; G.slow = .5; G.ultFx = 1; G.ultCut = { t: 0 }; burst(P.x, P.y, 60, c.col, 26, 260); ring(P.x, P.y, 140, c.col); sfx('ult'); G.shake = 5; } else if (P.ult < 100) tip(P, '필살기 ' + Math.floor(P.ult) + '%'); }
  if (inp.atk || inp.atkH) {
    if (!P.act && P.hurt <= 0) { P.ci = 0; if (mx) P.f = Math.sign(mx); startAct(c.combo[0], 'combo', 0); inp.atk = 0; }
    else if (P.act && P.act.kind === 'combo' && P.act.t > P.act.def.at * .6) P.cq = 1;
    inp.atk = 0;
  }
  if (inp.jump && !P.air && !P.act && P.hurt <= 0) { P.vz = 360; P.air = 1; sfx('jump'); }
  inp.jump = 0;
  if (inp.dash && P.hurt <= 0 && (!P.act || canCancel) && (P.dashT || 0) <= 0) { if (mx) P.f = Math.sign(mx); P.act = null; P.dashT = .45; P.dashing = .2; P.vx = 380 * P.f; P.inv = Math.max(P.inv, .22); sfx('dash'); burst(P.x, P.y, 10, '#ffffff', 6, 80); }
  inp.dash = 0; P.dashT -= dt;
  if (P.dashing > 0) { P.dashing -= dt; physics(P, dt, 0); return; }
  if (P.act) actUpdate(dt);
  else if (P.hurt <= 0) {
    const sp = pSpd(); P.vx = mx * sp; P.vy = my * sp * .6; if (mx) P.f = Math.sign(mx);
    P.y = clamp(P.y + P.vy * dt, FY0, FY1); P.run = (mx || my) ? P.run + dt : 0;
  }
  physics(P, dt, 0);
  P.x = clamp(P.x, 16, G.L - 16);
}
function pSpd() { return G.st.spd * (G.gate && G.room < ROOMS.length - 1 ? 1.6 : 1); } // 문 열린 뒤엔 1.6배로 빨리 걷기
function physics(o, dt, fric) {
  if (o.mt > 0) { o.mt -= dt; if (o.mt <= 0) o.vx *= .2; }
  o.x += o.vx * dt;
  if (o.z > 0 || o.vz) { o.vz -= 1100 * dt; o.z += o.vz * dt; if (o.z <= 0) { o.z = 0; o.vz = 0; if (o.air) { o.air = 0; } } }
  if (o === G.P && !o.act && o.hurt <= 0 && !(o.dashing > 0)) { if (o.z <= 0) o.vx = inp.mx * pSpd(); }
  else if (!(o.mt > 0) && !(o.dashing > 0)) o.vx *= Math.pow(fric ? .02 : .0009, dt);
}
function actUpdate(dt) {
  const P = G.P, A_ = P.act, d = A_.def; A_.t += dt;
  if (!A_.did && A_.t >= d.at) { A_.did = 1; fire(d); }
  if (A_.did && d.h && d.h.n > 1 && A_.hitN < d.h.n && A_.t >= d.at + A_.hitN * d.h.iv) { A_.hitSet.clear(); melee(d, A_); }
  if (d.proj && d.proj.rep && A_.rep < d.proj.rep && A_.t >= d.at + A_.rep * d.proj.iv) { A_.rep++; shoot(d.proj); }
  if (d.area && d.area.n > 1 && A_.areaN < d.area.n && A_.t >= d.at + A_.areaN * d.area.iv) { A_.areaN++; area(d.area, A_.areaN); }
  if (A_.t >= d.t) {
    P.act = null;
    if (A_.kind === 'combo' && (P.cq || inp.atkH) && A_.idx < G.c.combo.length - 1) { P.cq = 0; startAct(G.c.combo[A_.idx + 1], 'combo', A_.idx + 1); }
    else P.cq = 0;
  }
}
function fire(d) {
  const P = G.P, A_ = P.act;
  if (d.h) melee(d, A_);
  if (d.proj && !d.proj.rep) shoot(d.proj); else if (d.proj && d.proj.rep) { A_.rep = 1; shoot(d.proj); }
  if (d.area) { A_.areaN = 1; area(d.area, 1); }
  if (d.chain) chain(d.chain);
  if (d.totem) { G.totems.push({ x: P.x + P.f * 40, y: P.y, t: d.totem.t, iv: d.totem.iv, cd: .2, d: d.totem.d }); burst(P.x + P.f * 40, P.y, 40, G.c.col, 14, 120); }
  if (d.pull) for (const e of G.en) if (!e.crate && !isB(e) && Math.abs(e.x - P.x) < d.pull && Math.abs(e.y - P.y) < 60) { e.x = lerp(e.x, P.x + P.f * 60, .7); e.y = lerp(e.y, P.y, .6); }
  if (d.fx) slashFx(d.fx);
}
function melee(d, A_) {
  const P = G.P, h = d.h; A_.hitN++; G.nsT = h.n > 1 && A_.hitN > 1 && A_.hitN < h.n; // 다단 기술: 첫·마지막 타만 멈칫
  for (const e of G.en) {
    if (e.dead || e.spawnT > 0 || A_.hitSet.has(e)) continue;
    if (isB(e)) { if (!bossHit(e, P.x, P.f, h)) continue; }
    else { const rx = (e.x - P.x) * P.f; if (rx < h.x0 - e.w || rx > h.x1 + e.w) continue; if (Math.abs(e.y - P.y) > h.dy) continue; if (e.z > h.z1 + P.z || e.z + e.h < h.z0 + P.z) continue; }
    A_.hitSet.add(e); hit(e, h, P.f, (e.x + P.x) / 2 + P.f * 14);
  }
  G.nsT = false;
}
function shoot(p) {
  const P = G.P, n = p.n || 1;
  for (let i = 0; i < n; i++) {
    const off = n > 1 ? (i - (n - 1) / 2) * (p.spread || 10) : 0;
    G.pr.push({ k: p.k, x: P.x + P.f * 30, y: P.y + off * .6, z: P.z + 52 + (p.k === 'wave' ? -46 : 0) + off * .3, vx: P.f * p.spd, vy: off * (p.home ? 3 : .4), f: P.f, life: p.life, p, hit: new Set(), t: 0 });
  }
  if (NET.on) NET.cast({ k: 'pr', a: G.pr.slice(-n).map(q => ({ k: q.k, x: q.x | 0, y: q.y | 0, z: q.z | 0, vx: q.vx | 0, vy: q.vy | 0, f: q.f, life: q.life, p: { k: p.k, r: p.r, spd: p.spd } })) });
  if (p.k === 'wave') { G.shake = Math.max(G.shake, 5); sfx('heavy'); }
}
function area(a, nIdx) {
  const P = G.P; let ax = P.x + P.f * (a.dx || 0), ay = P.y;
  if (a.k === 'stars' || a.k === 'rain' || a.k === 'petal') { ax += rnd(-1, 1) * (a.k === 'stars' ? 260 : a.k === 'rain' ? a.r * .8 : 20); ay = clamp(ay + rnd(-30, 30), FY0, FY1); if (a.k === 'stars') ax = clamp(ax, G.camX + 20, G.camX + VW - 20); }
  if (a.back) ax = P.x + P.f * 150;
  G.ar.push({ a, x: ax, y: ay, t: -(a.delay || 0), done: 0, f: P.f, n: nIdx || 1 });
}
function areaUpdate(dt) {
  for (const r of G.ar) {
    r.t += dt; if (r.done || r.t < 0) continue; r.done = 1; const a = r.a; G.nsT = a.n > 1 && r.n > 1 && r.n < a.n;
    const big = a.k === 'sword' || a.k === 'meteor' || a.k === 'giant';
    for (const e of G.en) {
      if (e.dead || e.spawnT > 0) continue; const dx = e.x - r.x, dy = (e.y - r.y) * 1.8;
      if (isB(e) ? Math.abs(dx) > a.r + ET[e.t].w && !coreNear(e, r.x, a.r) : dx * dx + dy * dy > (a.r + e.w) * (a.r + e.w)) continue;
      const h = H({ d: a.d, kb: a.kb, lift: a.lift, st: .5, stop: big ? .16 : a.n ? .03 : .08, sh: big ? 12 : a.n ? 1 : 4, s: big ? 'heavy' : a.k === 'ice' ? 'ice' : a.n ? 'slash' : 'blunt' });
      hit(e, h, Math.sign(dx) || r.f, e.x);
      if (a.frz) e.frz = a.frz; if (a.curse) { e.curse = a.curse; tx(e.x, e.y - e.h - 20, '저주!', '#7dff9a', 12); }
    }
    if (big) { G.flash = .3; G.flashC = G.c.col; G.shake = 18; G.slow = .55; G.stop = Math.max(G.stop, .1); sfx('boom'); burst(r.x, r.y, 12, G.c.col, 60, 460); burst(r.x, r.y, 4, '#ffffff', 20, 300); shards(r.x, r.y - 10, 14, G.c.col, 1); shards(r.x, r.y - 10, 14, G.c.col, -1);
      ring(r.x, r.y, a.r, G.c.col); G.fx.push({ k: 'shock', x: r.x, y: r.y, r: a.r * 1.6, t: 0, life: .75, col: G.c.col }, { k: 'pillar', x: r.x, y: r.y, t: 0, life: .6, col: G.c.col }); }
    else if (a.k === 'stars') { sfx('magic'); burst(r.x, r.y, 10, G.c.col, 10, 200); G.fx.push({ k: 'impact', x: r.x, y: r.y - 10, t: 0, life: .2, col: G.c.col }); ring(r.x, r.y, 70, G.c.col); }
    else if (a.k === 'ice') { sfx('ice'); burst(r.x, r.y, 60, '#bdf6ff', 18, 200); }
    else if (a.k === 'trap' || a.k === 'needles' || a.k === 'hex' || a.k === 'nova') { sfx(a.k === 'nova' ? 'magic' : 'blunt'); burst(r.x, r.y, 30, G.c.col, 16, 200); ring(r.x, r.y, a.r, G.c.col); }
    else if (a.k === 'curse') { sfx('magic'); ring(r.x, r.y, a.r, '#7dff9a'); }
    G.fx.push({ k: 'area', a, x: r.x, y: r.y, t: 0, life: big ? 1 : a.k === 'ice' ? .8 : .45, f: r.f });
  }
  G.ar = G.ar.filter(r => !r.done || r.t < 0);
}
function chain(c) {
  const P = G.P; let from = { x: P.x + P.f * 30, y: P.y, z: P.z + 60 }; const used = new Set(); sfx('zap');
  for (let i = 0; i < c.n; i++) {
    let best = null, bd = c.range; for (const e of G.en) { if (e.dead || e.crate || used.has(e) || e.spawnT > 0) continue; const d = Math.hypot(e.x - from.x, (e.y - from.y) * 1.5); if (d < bd && (i > 0 || (e.x - P.x) * P.f > -20)) { bd = d; best = e; } }
    if (!best) break; used.add(best); const to = { x: best.x, y: best.y, z: best.z + best.h * .6 };
    G.fx.push({ k: 'bolt', x: from.x, y: from.y - from.z, x2: to.x, y2: to.y - to.z, t: 0, life: .25 });
    hit(best, H({ d: c.d, kb: 40, lift: 60, st: .5, stop: .05, sh: 2, s: 'zap' }), Math.sign(best.x - P.x) || 1, best.x); from = to;
  }
}
function tip(P, s) { if (G.tipCd > 0) return; G.tipCd = .6; tx(P.x, P.y - P.z - 110, s, '#ffd166', 12); }

/* =================== 타격 =================== */
function hit(e, h, dir, hx) {
  const P = G.P; if (e.dead) return;
  let dmg = G.st.atk * h.d * rnd(.92, 1.08); const crit = Math.random() < .1; if (crit) dmg *= 1.6;
  if (e.curse > 0) dmg *= 1.3; if (isB(e) && e.core > 0) dmg *= 3.2; // 코어 드러났을 때 큰 피해(보스전 길이 줄임)
  let blocked = false;
  if (ET[e.t] && ET[e.t].guard && e.z <= 0 && e.st !== 'hurt' && e.st !== 'down' && Math.sign(e.f) === -dir && !h.lift && h.d < 2.5) { dmg *= .15; blocked = true; }
  dmg = Math.max(1, Math.round(dmg)); e.hp -= dmg; e.fl = .09; e.flk = crit ? .8 : 1; /* r7: 치명타는 멈춤이 길어 흰 번쩍임이 오래 보이니 α 0.8배 */ G.roomHits++;
  if (NET.guest) NET.hit(e, dmg, h, dir, blocked);
  const big = h.s === 'heavy' || h.d >= 2;
  if (blocked) { sfx('block'); spark(hx, e.y - e.z - e.h * .55, '#ffd0a0', 10); { const m = e._bq; if (m && m.t < .6 && G.tx.includes(m)) m.t = Math.min(m.t, .04); else e._bq = tx(e.x, e.y - e.z - e.h - 8, '막힘', '#ffd0a0', 13); } /* r7: 같은 적의 '막힘'은 글자가 떠 있는 동안 하나만(다시 톡 튀게) — 0.15초로는 아처 연사(0.2초대 간격)에 4개까지 쌓여서 0.6초로 */ e.vx = dir * 40; G.stop = Math.max(G.stop, .03); return; }
  sfx(h.s === 'heavy' ? 'heavy' : h.s, big ? 1.2 : 1);
  // 히트스톱·흔들림
  if (!G.nsT) G.stop = Math.max(G.stop, crit ? clamp(h.stop * 1.6, .07, .12) : h.stop); /* r4: 치명타 멈춤 0.07초 이상 */ G.shake = Math.max(G.shake, h.sh * (crit ? 1.5 : 1));
  const hy = e.y - e.z - e.h * .55; spark(hx, hy, G.c.col, big ? 26 : 16); G.fx.push({ k: 'star', x: hx, y: hy, t: 0, life: .08, col: G.c.col, a: rnd(0, TAU), n: big ? 8 : 6, L: (big ? 50 : 34) * (crit ? .8 : 1), al: crit ? .85 : 1 }); /* r6: 치명타는 고리·멈춤이 겹치니 별 섬광을 0.8배·α .85 */ { const kk = dir * (crit ? 5.5 : big ? 4 : 1.6); if (Math.abs(kk) >= Math.abs(G.kick || 0)) G.kick = kk; } if (crit) { G.fx.push({ k: 'impact', x: hx, y: hy, t: 0, life: .16, col: '#ffd166', s: .8 }); shards(hx, hy, 5, '#ffffff', dir); } /* 별 섬광 + 맞는 방향 화면 밀림(보통 1.6·강타 4·치명타 5.5px) + 치명타 고리 */ if (big) G.fx.push({ k: 'impact', x: hx, y: hy, t: 0, life: .18, col: G.c.col });
  shards(hx, hy, big ? 14 : 7, e.crate ? '#c49a5a' : ET[e.t] ? ET[e.t].rim : '#fff', dir);
  { const m = e._tq; if (m && m.t < .15 && G.tx.includes(m)) { m.v += dmg; m.s = m.v.toLocaleString(); m.sz = Math.min(26, Math.max(m.sz, crit ? 22 : big ? 18 : 15) + 1); m.t = Math.min(m.t, .04); m.crit = m.crit || crit; if (crit) m.col = '#ffd166'; txFit(m, 1); } // 같은 적 0.15초 안 피해는 한 숫자로 합침(자리 다시 확인)
    else { e._tq = tx(e.x, e.y - e.z - e.h - 14, dmg.toLocaleString(), crit ? '#ffd166' : '#ffffff', crit ? 22 : big ? 18 : 15, crit); e._tq.v = dmg; } }
  G.combo++; G.comboT = 2; G.maxCombo = Math.max(G.maxCombo, G.combo); P.ult = Math.min(100, P.ult + (G.P.act && G.P.act.isUlt ? 0 : 1.6)); P.mp = Math.min(G.st.mp, P.mp + 1);
  react(e, h, dir, big);
}
// 맞은 뒤 밀림·띄우기·쓰러짐 (내 타격과 협동 동료의 타격이 같이 쓴다)
function react(e, h, dir, big) {
  e.hrT = G.t; e.hrD = dir; e.hrB = big ? 1 : 0; // 맞은 순간 모습(뒤로 젖힘·찌그러짐)용 — 그림만 바꾼다
  if (!e.crate && e.z <= 0 && !isB(e)) burst(e.x - dir * 6, e.y, 2, '#a8acc8', big ? 8 : 4, big ? 140 : 90); // 발밑 먼지
  if (e.crate) { dieCheck(e, dir); return; }
  if (!ET[e.t]) return;
  const armor = ET[e.t].armor || isB(e);
  if (isB(e)) { dieCheck(e, dir); return; } // 보스: hrT 로 몸만 움찔
  const kbm = armor && e.st !== 'stun' ? .25 : 1;
  e.vx = dir * h.kb * kbm * 2.2; e.f = -dir;
  if ((h.lift || e.z > 0) && !(armor && e.z <= 0 && h.lift < 300)) {
    const decay = Math.pow(.86, e.jug); e.vz = Math.max(e.vz, (h.lift || 120) * decay * (e.t === 'drone' ? .6 : 1)); e.jug++; e.st = 'air'; e.air = 1;
  } else if (!armor || big) { e.st = 'hurt'; e.tm = h.st * (armor ? .4 : 1); }
  e.stun = 0;
  dieCheck(e, dir);
}
// 협동 손님은 처치를 정하지 않는다(방장이 처치 신호를 보냄)
function dieCheck(e, dir) { if (e.hp > 0) return; if (NET.guest) { e.hp = 1; return; } kill(e, dir); }
function kill(e, dir) {
  if (e.dead) return; if (NET.host && e.id) NET.cast({ k: 'kill', id: e.id, dir });
  e.dead = 1; G.kills++; const ex = e.x, ey = e.y - e.z - e.h * .5;
  if (e.crate) { burst(ex, ey, 20, '#c49a5a', 18, 220); sfx('blunt'); const r = Math.random(); G.it.push({ k: r < .5 ? 'orb' : r < .8 ? 'jelly' : 'stone', x: ex, y: e.y, z: 20, vz: 200, t: 0 }); return; }
  SV.dex.m[e.t] = (SV.dex.m[e.t] || 0) + 1;
  G.drops.xp += Math.round(ET[e.t].exp * (G.amX || G.am)); burst(ex, ey, 30, ET[e.t].rim, isB(e) ? 80 : 26, isB(e) ? 420 : 260); sfx('die');
  // 빛 조각으로 흩어짐(잔인한 표현 없음)
  G.fx.push({ k: 'ghost', e, x: e.x, y: e.y, z: e.z, t: 0, life: .6, f: e.f, dir });
  const lastOne = !G.en.some(o => !o.dead && !o.crate);
  if (lastOne || e.t === 'elite' || isB(e)) { G.slow = isB(e) ? 1.6 : .7; G.stop = Math.max(G.stop, .12); G.shake = Math.max(G.shake, 10); }
  const dr = (k, n) => { for (let i = 0; i < n; i++) G.it.push({ k, x: e.x + rnd(-20, 20), y: clamp(e.y + rnd(-10, 10), FY0, FY1), z: 20, vz: rnd(180, 280), t: 0 }); };
  { const gv = Math.round((isB(e) ? 800 : e.t === 'elite' ? 200 : rnd(18, 36)) * (1 + G.ch * .5)); G.it.push({ k: 'gold', v: gv, x: e.x, y: e.y, z: 20, vz: 240, t: 0 }); }
  if (Math.random() < .35) dr('jelly', 1); if (Math.random() < .15) dr('stone', 1);
  const gp = isB(e) ? 1 : e.t === 'elite' ? .6 : .05; if (Math.random() < gp) dr('gear', 1); if (isB(e)) { dr('gear', 1); dr('jelly', 4); dr('stone', 3); }
}
function bossHit(b, px, f, h, py = G.P.y) { // py = 맞히는 것의 세로 자리(근접은 나, 투사체는 그 탄)
  if (b.t !== 'boss') return boss2Hit(b, px, f, h, py);
  // 머리 + 드러난 코어만 맞음
  const hx = b.x - b.f * 20; const rx = (hx - px) * f; if (rx > h.x0 - 90 && rx < h.x1 + 90 && Math.abs(b.y - py) < h.dy + 30) return true;
  if (b.core > 0) { const c = b.segs[2]; if (c) { const r2 = (c.x - px) * f; if (r2 > h.x0 - 50 && r2 < h.x1 + 50 && Math.abs(c.y - py) < h.dy + 30) return true; } }
  return false;
}
/* =================== 적 =================== */
const DEAD_T = 2; // 쓰러짐 연출: 정지 .22초 + K.O. 확대·회색 2초 → 결과
function hurtP(dmg, dir, knock, src) {
  const P = G.P; if (P.inv > 0 || G.mode !== 'play' || G.god || P.ghost || G.bossDead) return false;
  P.hp -= dmg; P.inv = knock ? 1.1 : .55; P.hurt = knock ? .5 : .3; P.act = null; P.vx = dir * (knock ? 260 : 120); G.combo = 0; G.roomHits += 0; G.hurtN = (G.hurtN || 0) + 1;
  if (knock) { P.vz = 260; P.air = 1; P.down = .75; }
  sfx('hurt'); G.shake = Math.max(G.shake, 6); G.stop = Math.max(G.stop, .06); G.redT = .35; burst(P.x, P.y, 60, '#ffffff', 6, 220); burst(P.x, P.y, 60, '#ff5e7e', 12, 260); if (knock) ring(P.x, P.y, 70, '#ff5e7e'); tx(P.x, P.y - P.z - 110, '-' + dmg, '#ff5e7e', 16);
  if (P.hp <= 0) { P.hp = 0; sfx('die'); if (NET.on) { P.ghost = 1; P.act = null; tx(P.x, P.y - 130, '쓰러짐… 동료가 옆에서 살려 줘야 일어나요', '#ffb3c6', 12); NET.dead(); } else { G.mode = 'dying'; G.deadT = DEAD_T; G.slow = 1.2; G.stop = .22; G.shake = 12; G.flash = .35; } }
  return true;
}
function enemyUpdate(e, dt) {
  const P = NET.on ? tgt(e) : G.P, d = ET[e.t]; e.fl -= dt; e.curse -= dt;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  if (e.frz > 0) { e.frz -= dt; physE(e, dt); return; }
  if (e.st === 'air') { physE(e, dt); if (e.z <= 0 && e.vz <= 0) { e.bnT = G.t; e.st = 'down'; e.tm = .55; e.jug = 0; G.shake = Math.max(G.shake, 2); burst(e.x, e.y, 6, '#ffffff', 5, 60); G.fx.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: .45 }); } return; }
  if (e.st === 'down') { e.tm -= dt; physE(e, dt); if (e.tm <= 0) { e.st = 'walk'; e.tm = .3; e.guT = G.t; } return; }
  if (e.st === 'hurt') { e.tm -= dt; physE(e, dt); if (e.tm <= 0) { e.st = 'walk'; e.tm = rnd(.1, .4); } return; }
  physE(e, dt); e.tm -= dt; const dx = P.x - e.x, dy = P.y - e.y;
  if (G.talk && G.room === 0 && e.st === 'walk') e.tm = Math.max(e.tm, .5); // 첫 방 루미 대화 중엔 다가오기만 하고 때리지 않는다
  if (e.t === 'ad') { adUpdate(e, dt, P, d, dx, dy); return; }
  if (e.t === 'drone') {
    e.z = lerp(e.z, d.fly + Math.sin(G.t * 3 + e.x) * 8, .1);
    if (e.st === 'walk') { const tx2 = P.x - Math.sign(dx || 1) * 90; e.x += clamp(tx2 - e.x, -1, 1) * d.spd * dt; e.y += clamp(dy, -1, 1) * d.spd * .5 * dt; e.f = Math.sign(dx) || 1; if (e.tm <= 0 && Math.abs(dx) < 220) { e.st = 'wind'; e.tm = .8; } }
    else if (e.st === 'wind' && e.tm <= 0) { e.st = 'walk'; e.tm = rnd(1.6, 2.6); epush({ k: 'zap', x: e.x, y: e.y, z: e.z, vx: e.f * 260, vy: clamp(dy, -60, 60), life: 1.4, d: Math.round(d.atk * G.am), t: 0 }); sfx('zap'); }
    return;
  }
  if (e.t === 'clone' && cloneStep(e, dt, P, dx)) return;
  if (eAtk(e, dt, P, d, dx, dy)) { e.y = clamp(e.y, FY0, FY1); return; }
  const rng = e.t === 'elite' ? 70 : 50;
  if (e.st === 'walk') {
    e.f = Math.sign(dx) || e.f; const far = Math.abs(dx) > rng || Math.abs(dy) > 12;
    if (far) { const sp = d.spd * (e.curse > 0 ? .7 : 1); e.x += clamp(dx - Math.sign(dx) * (rng - 10), -1, 1) * sp * dt; e.y += clamp(dy, -1, 1) * sp * .6 * dt; e.ph += dt * 7; }
    if (!far && e.tm <= 0) { e.st = 'wind'; e.tm = e.t === 'elite' ? .7 : .5; }
  } else if (e.st === 'wind') {
    if (e.tm <= 0) { burst(e.x + e.f * (e.t === 'elite' ? 60 : 42), e.y, e.t === 'elite' ? 60 : 44, ET[e.t].rim, 8, 180); e.st = 'swing'; e.tm = .35; e.slam = e.t === 'elite' && Math.random() < .5 ? 1 : 0; G.fx.push({ k: 'arc', a0: -1.1, a1: 1.1, r: e.t === 'elite' ? 78 : 56, x: e.x - e.f * 6, y: e.y, z: e.z - (e.t === 'elite' ? 14 : 4), f: e.f, t: 0, life: .2, col: ET[e.t].rim }); swingHit(e); }
  } else if (e.st === 'swing') { if (e.tm <= 0) { e.st = 'walk'; e.tm = rnd(.6, 1.2); e.nx = null; } }
  e.y = clamp(e.y, FY0, FY1);
}
/* 일반 적 공격 여러 가지(BK 11/15): 근접 휘두르기 말고도 던지기·전기탄·돌진·바닥 충격파·연속 지진·부채꼴 탄. 공격마다 경고 표시가 먼저 나온다 */
const SPN = { grunt: '회전 렌치', shield: '방패 돌진', elite: '폭주 내려찍기' };
const AKS = { grunt: ['melee', 'melee', 'throw', 'dash'], shield: ['melee', 'shock', 'zap'], elite: ['melee', 'quake', 'burst', 'dash'] };
const AKW = { throw: .55, zap: .5, burst: .75, shock: .45, quake: .6, dash: .6 };
function eAtk(e, dt, P, d, dx, dy) {
  const L = AKS[e.t]; if (!L) return false;
  if (e.st === 'walk' && !e.nx) e.nx = L[(Math.random() * L.length) | 0];
  const col = (CH[G.ch] && CH[G.ch].col) || ET[e.t].rim, dmg = Math.round(d.atk * G.am);
  // 필살기(BK 11/15): 체력이 60% 아래로 떨어지면 한 번. 이름이 뜨고 붉은 기운으로 먼저 알려 준다
  if (e.st === 'walk' && !e.spU && !(G.talk && G.room === 0) && e.hp < e.mhp * .6 && Math.abs(dx) < 320 && e.x > G.ocX + 8 && e.x < G.ocX + VW - 8) {
    e.spU = 1; e.nx = 'sp'; e.st = 'wind'; e.tm = .9; e.f = Math.sign(dx) || e.f; { const sn = '필살기! ' + SPN[e.t]; if (!(G.spN === sn && G.t - G.spNT < .5)) { tx(e.x, e.y - e.h - 40, sn, '#ff3355', 15); G.spN = sn; G.spNT = G.t; } } /* r5: 같은 이름 예고 글자는 0.5초 안에 한 번만(겹쳐 뜨지 않게) */ sfx('roar'); G.shake = Math.max(G.shake, 5); burst(e.x, e.y, 60, '#ff3355', 18, 160);
    if (e.t === 'shield') { if (Math.abs(dy) > 10) e.y += clamp(dy, -18, 18); const len = 430; e.rv = len / .45; hpush({ k: 'rush', x0: e.x, y: e.y, dir: e.f, len, t: 0, warn: .9, dur: .45, end: 1.5, d: dmg + 10, col: '#ff3355', w: 32 }); }
    return true;
  }
  const k = e.nx; if (!k || k === 'melee' && (e.st === 'walk' || e.st === 'wind' || e.st === 'swing')) return false;
  if (e.st === 'walk') {
    e.f = Math.sign(dx) || e.f; const want = k === 'dash' ? 190 : k === 'shock' || k === 'quake' ? 160 : 210, sp = d.spd * (e.curse > 0 ? .7 : 1), tx2 = P.x - Math.sign(dx || 1) * want;
    if (Math.abs(tx2 - e.x) > 14) { e.x += clamp(tx2 - e.x, -1, 1) * sp * dt; e.ph += dt * 7; }
    if (Math.abs(dy) > 4) e.y += clamp(dy, -1, 1) * sp * (k === 'dash' ? .8 : .45) * dt;
    if (e.tm <= 0 && Math.abs(dx) < 330 && e.x > G.ocX + 8 && e.x < G.ocX + VW - 8 && (k !== 'dash' || Math.abs(dy) < 14)) {
      if (!(k in AKW)) { e.nx = null; return true; } e.st = 'wind'; e.tm = AKW[k];
      if (k === 'dash') { const len = 300; e.rv = len / .35; hpush({ k: 'rush', x0: e.x, y: e.y, dir: e.f, len, t: 0, warn: AKW.dash, dur: .35, end: AKW.dash + .5, d: dmg + 4, col }); sfx('warn'); }
    }
    return true;
  }
  if (e.st === 'wind') {
    if (k !== 'dash') e.f = Math.sign(dx) || e.f;
    if (e.tm > 0) return true;
    e.st = 'cast'; e.tm = .35;
    if (k === 'sp') { if (e.t === 'grunt') { e.st = 'spin'; e.tm = 1.5; e.spT = 0; } else if (e.t === 'shield') { e.st = 'rush'; e.tm = .45; sfx('swing'); }
      else { e.tm = 1.3; G.shake = Math.max(G.shake, 8); sfx('heavy'); for (let i = 0; i < 3; i++) hpush({ k: 'zone', x: clamp(P.x + rnd(-50, 50), 30, G.L - 30), y: clamp(P.y + rnd(-16, 16), FY0 + 6, FY1 - 6), r: 58, warn: .45 + i * .3, t: 0, d: dmg + 6, kb: 1, end: .95 + i * .3, col: '#ff3355' }); hpush({ k: 'zone', x: e.x, y: e.y, r: 120, warn: 1.25, t: 0, d: dmg, kb: 1, end: 1.8, col: '#ff7a3d' }); }
      return true; }
    if (k === 'throw') { epush({ k: 'bomb', x: e.x, y: e.y, z: 60, sx: e.x, sy: e.y, tx: clamp(P.x + rnd(-24, 24), 20, G.L - 20), ty: clamp(P.y + rnd(-10, 10), FY0, FY1), life: .8, T: .8, d: dmg, t: 0, col }); sfx('arrow'); }
    else if (k === 'zap') { epush({ k: 'zap', x: e.x + e.f * 20, y: e.y, z: 54, vx: e.f * 300, vy: clamp(dy * 1.3, -90, 90), life: 1.6, d: dmg, t: 0, col }); sfx('zap'); }
    else if (k === 'burst') { for (let i = -2; i <= 2; i++) { const a = i * .22; epush({ k: 'zap', x: e.x + e.f * 24, y: e.y, z: 70, vx: e.f * 270 * Math.cos(a), vy: 270 * Math.sin(a) * .55, life: 1.5, d: Math.round(dmg * .7), t: 0, col }); } sfx('zap'); G.shake = Math.max(G.shake, 2); }
    else if (k === 'shock') { hpush({ k: 'zone', x: clamp(P.x, 30, G.L - 30), y: clamp(P.y, FY0 + 6, FY1 - 6), r: 46, warn: .8, t: 0, d: dmg, kb: 0, end: 1.3, col }); sfx('magic'); }
    else if (k === 'quake') { for (let i = 1; i <= 3; i++) { const u = i / 3; hpush({ k: 'zone', x: clamp(lerp(e.x, P.x + e.f * 40, u), 30, G.L - 30), y: clamp(lerp(e.y, P.y, u), FY0 + 6, FY1 - 6), r: 44, warn: .35 + i * .22, t: 0, d: dmg, kb: 1, end: .85 + i * .22, col }); } G.shake = Math.max(G.shake, 4); sfx('heavy'); }
    else if (k === 'dash') { e.st = 'rush'; e.tm = .35; sfx('swing'); }
    return true;
  }
  if (e.st === 'rush') { e.x = clamp(e.x + e.f * e.rv * dt, 10, G.L - 10); e.ph += dt * 16; if (Math.random() < .5) burst(e.x - e.f * 10, e.y, 4, col, 2, 60); if (e.tm <= 0) { e.st = 'cast'; e.tm = .3; } return true; }
  if (e.st === 'cast') { if (e.tm <= 0) { e.st = 'walk'; e.tm = rnd(.8, 1.5); e.nx = null; } return true; }
  if (e.st === 'spin') { const sp2 = d.spd * 1.5; e.x += clamp(dx, -1, 1) * sp2 * dt; e.y += clamp(dy, -1, 1) * sp2 * .6 * dt; e.ph += dt * 20; e.spT = (e.spT || 0) - dt; if (Math.random() < .6) burst(e.x + rnd(-30, 30), e.y, 30, col, 1, 120);
    if (e.spT <= 0) { e.spT = .3; hpush({ k: 'zone', x: e.x, y: e.y, r: 58, warn: .02, t: 0, d: Math.round(dmg * .55), kb: 0, end: .3, col }); sfx('swing'); }
    if (e.tm <= 0) { e.st = 'cast'; e.tm = .5; } return true; }
  return false;
}
// 적이 휘두르는 순간: 이 기기의 내 캐릭터만 판정(협동에서는 각자 자기 몸을 판정)
function swingHit(e) {
  const P = G.P, d = ET[e.t], rng = e.t === 'elite' ? 70 : 50; sfx('swing');
  if (e.t === 'ad') { const rx = (P.x - e.x) * e.f; if (rx > -10 && rx < 165 && Math.abs(P.y - e.y) < 26 && P.z < 100) hurtP(Math.round(d.atk * G.am), e.f, 0); return; }
  if (e.slam) { G.fx.push({ k: 'slam', x: e.x + e.f * 40, y: e.y, t: 0, life: .5 }); G.shake = Math.max(G.shake, 6); sfx('heavy'); if (Math.abs(P.x - e.x - e.f * 40) < 110 && Math.abs(P.y - e.y) < 40 && P.z < 20) hurtP(Math.round(d.atk * G.am) + 8, Math.sign(P.x - e.x) || 1, 1); }
  else if (Math.abs(P.x - e.x) < rng + 26 && (P.x - e.x) * e.f > -10 && Math.abs(P.y - e.y) < 22 && P.z < 60) hurtP(Math.round(d.atk * G.am), e.f, e.t === 'elite');
}
function epush(q) { G.ep.push(q); if (NET.host) NET.cast({ k: 'ep', q }); }
function physE(e, dt) {
  e.x += e.vx * dt; e.vx *= Math.pow(e.z > 0 ? .3 : .004, dt);
  if (e.st === 'air' || e.z > 0 && !(ET[e.t] && ET[e.t].fly)) { e.vz -= 1100 * dt * (e.jug > 6 ? 1.4 : 1); e.z += e.vz * dt; if (e.z < 0) { e.z = 0; } }
  e.x = clamp(e.x, 10, G.L - 10);
}
/* =================== 보스: 궤도 포식자 =================== */
function bossUpdate(b, dt) {
  if (b.t !== 'boss') { boss2Update(b, dt); return; }
  const P = NET.on ? tgt(b) : G.P, d = ET.boss; b.fl -= dt; b.core -= dt; b.curse -= dt;
  // 몸통 칸: 앞 칸을 일정 간격으로 따라감(밧줄처럼)
  let prev = { x: b.x - b.f * 70, y: b.y }; for (const s2 of b.segs) { const dx = s2.x - prev.x, dy = (s2.y - prev.y), l = Math.hypot(dx, dy) || 1, D = 64; if (l > D) { s2.x = prev.x + dx / l * D; s2.y = prev.y + dy / l * D; } s2.y = clamp(s2.y, FY0 - 40, FY1); prev = s2; }
  if (!b.ph2 && b.hp < b.mhp * .5) { b.ph2 = 1; b.st = 'roar'; b.tm = 1.2; sfx('roar'); G.shake = 10; tx(b.x, b.y - 170, '분노!', '#ff2244', 20); }
  b.tm -= dt;
  if (b.st === 'enter') { b.x -= 140 * dt; b.f = -1; if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.5; } return; }
  if (b.st === 'roar') { if (b.tm <= 0) { b.st = 'idle'; b.tm = .8; } return; }
  if (b.st === 'idle') {
    const tx2 = clamp(P.x + 230 * (b.x > P.x ? 1 : -1), 160, G.L - 160); b.x += clamp(tx2 - b.x, -1, 1) * 70 * dt; b.y += clamp(P.y - b.y, -1, 1) * 40 * dt; b.f = P.x < b.x ? -1 : 1;
    if (b.tm <= 0) { const r = Math.random(), opts2 = b.ph2 ? ['charge', 'volley', 'laser', 'summon'] : ['charge', 'volley', 'charge', 'summon']; b.st = opts2[(Math.random() * opts2.length) | 0]; if (b.st === 'summon' && G.en.filter(e => !e.dead && !isB(e)).length > 2) b.st = 'volley';
      if (b.st === 'charge') { b.tm = .95; b.lane = P.y; sfx('warn'); b.dir = P.x < b.x ? -1 : 1; }
      if (b.st === 'volley') { b.tm = 1.4; b.n = b.ph2 ? 7 : 5; b.iv = 0; }
      if (b.st === 'laser') { b.tm = 2.2; b.cols = [P.x + rnd(-30, 30), P.x - 170, P.x + 170].map(v => clamp(v, 40, G.L - 40)); sfx('warn'); }
      if (b.st === 'summon') { b.tm = 1; for (let i = 0; i < 2; i++) { const e = mkEnemy(i ? 'drone' : 'grunt', b.x + rnd(-60, 60), clamp(b.y + rnd(-40, 40), FY0, FY1)); e.spawnT = .5; G.en.push(e); } sfx('roar'); }
    }
    return;
  }
  if (b.st === 'charge') {
    if (b.tm > 0) { b.y += clamp(b.lane - b.y, -1, 1) * 120 * dt; return; }
    b.x += b.dir * (b.ph2 ? 640 : 540) * dt; b.f = b.dir; G.shake = Math.max(G.shake, 2); bossHurt(b);
    if ((b.dir > 0 && b.x > G.L - 110) || (b.dir < 0 && b.x < 110)) { b.st = 'stun'; b.tm = 3.4; b.core = 3.4; /* 코어 노출 2.6→3.4초(달려와 때릴 시간) */ G.shake = 12; sfx('boom'); burst(b.x + b.dir * 60, b.y - 50, 20, '#ffb347', 30, 300); tx(b.x, b.y - 170, '코어 노출!', '#ffd166', 18); }
    return;
  }
  if (b.st === 'stun') { if (b.tm <= 0) { b.st = 'idle'; b.tm = b.ph2 ? .9 : 1.4; } return; }
  if (b.st === 'volley') {
    b.iv -= dt; if (b.iv <= 0 && b.n > 0) { b.n--; b.iv = .2; const tx2 = clamp(P.x + rnd(-90, 90), 30, G.L - 30), ty = clamp(P.y + rnd(-30, 30), FY0, FY1); epush({ k: 'bomb', x: b.x, y: b.y, z: 140, tx: tx2, ty, life: .9, T: .9, d: d.atk * .8, t: 0, sx: b.x, sy: b.y }); sfx('arrow'); }
    if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.2; } return;
  }
  if (b.st === 'laser') {
    if (b.tm < 1.1 && !b.fired) { b.fired = 1; sfx('zap'); G.shake = 6; }
    bossHurt(b);
    if (b.tm <= 0) { b.st = 'idle'; b.tm = 1; b.fired = 0; } return;
  }
  if (b.st === 'summon') { if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.2; } }
}
// 보스 돌진·레이저: 이 기기의 내 캐릭터만 판정(방장·손님 모두)
function bossHurt(b) {
  if (b.t !== 'boss') { boss2Body(b); return; }
  const P = G.P, d = ET.boss;
  if (b.st === 'charge' && b.tm <= 0 && Math.abs(P.x - b.x) < 70 && Math.abs(P.y - b.y) < 34 && P.z < 80) hurtP(d.atk, b.dir, 1);
  if (b.st === 'laser' && b.cols && b.tm < 1.1 && b.tm > .4) for (const cx of b.cols) if (Math.abs(P.x - cx) < 26) hurtP(d.atk, Math.sign(P.x - cx) || 1, 0);
}
/* =================== 투사체·위험·토템·동료·아이템 =================== */
function projUpdate(dt) {
  for (const p of G.pr) {
    p.t += dt; p.life -= dt;
    if (p.p.home) { let best = null, bd = 300; for (const e of G.en) { if (e.dead || e.crate) continue; const dd = Math.hypot(e.x - p.x, e.y - p.y); if (dd < bd) { bd = dd; best = e; } } if (best && p.t > .15) { const a = Math.atan2(best.y - p.y, best.x - p.x); p.vx = lerp(p.vx, Math.cos(a) * p.p.spd, .08); p.vy = lerp(p.vy, Math.sin(a) * p.p.spd * .6, .08); p.z = lerp(p.z, best.z + best.h * .5, .05); } }
    p.x += p.vx * dt; p.y += (p.vy || 0) * dt;
    if (p.vis) continue; // 협동 동료의 투사체(보이기만)
    for (const e of G.en) {
      if (e.dead || e.spawnT > 0 || p.hit.has(e)) continue;
      const h = H({ d: p.p.d, kb: p.p.kb, lift: p.p.lift || 0, st: .35, stop: p.p.stop || (p.k === 'wave' ? .07 : .04), sh: p.p.d >= 2 ? 4 : 1.5, s: p.k === 'arrow' || p.k === 'pierce' || p.k === 'needle' ? 'slash' : p.k === 'wave' ? 'heavy' : 'blunt' });
      let ok = false; if (isB(e)) ok = bossHit(e, p.x - p.f * 20, p.f, H({ x0: -10, x1: 20, dy: 14 }), p.y);
      else ok = Math.abs(e.x - p.x) < e.w + p.p.r && Math.abs(e.y - p.y) < 22 + p.p.r * .4 && p.z > e.z - 10 && p.z < e.z + e.h + 10 || (p.k === 'wave' && Math.abs(e.x - p.x) < e.w + 26 && Math.abs(e.y - p.y) < 30 && e.z < 40);
      if (!ok) continue; p.hit.add(e); hit(e, h, p.f, p.x);
      if (p.p.ex) { p.boomed = 1; boom(p.x, p.y, p.p.ex, p.f); p.life = 0; break; }
      if (!p.p.pierce) { p.life = 0; break; }
    }
    if (p.life <= 0 && p.p.ex && !p.boomed && !p.vis) { p.boomed = 1; boom(p.x, p.y, p.p.ex, p.f); }
  }
  G.pr = G.pr.filter(p => p.life > 0);
  // 적 투사체
  const P = G.P;
  for (const q of G.ep) {
    q.t += dt; q.life -= dt;
    if (q.k === 'zap') { q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(20, q.z - 40 * dt); if (Math.abs(P.x - q.x) < 16 && Math.abs(P.y - q.y) < 16 && P.z < q.z + 30 && P.z + 90 > q.z) { if (hurtP(q.d, Math.sign(q.vx), 0)) q.life = 0; } }
    if ((q.k === 'bomb' || q.k === 'zap') && Math.random() < .7) G.fx.push({ k: 'p', x: q.x + rnd(-3, 3), y: q.y - q.z + rnd(-3, 3), vx: rnd(-20, 20), vy: rnd(-30, 10), t: 0, life: rnd(.2, .45), col: q.k === 'bomb' ? (Math.random() < .5 ? '#ffb070' : '#7a6a6a') : (q.col || '#4fd8ff'), r: rnd(1.5, 3) });
    if (q.k === 'bomb') { const u = 1 - q.life / q.T; q.x = lerp(q.sx, q.tx, u); q.y = lerp(q.sy, q.ty, u); q.z = 140 * (1 - u) + Math.sin(u * Math.PI) * 120; if (q.life <= 0) { burst(q.tx, q.ty, 10, '#ff8a3d', 18, 200); sfx('blunt'); G.shake = Math.max(G.shake, 3); if (Math.hypot(P.x - q.tx, (P.y - q.ty) * 1.8) < 44 && P.z < 40) hurtP(q.d, Math.sign(P.x - q.tx) || 1, 0); } }
  }
  G.ep = G.ep.filter(q => q.life > 0);
}
// 보스(마그나 레일) 코어가 드러났으면 범위 기술·폭발이 코어 자리에서도 맞는다(머리만 재던 판정 → 마법사 보스전이 너무 길었음)
function coreNear(b, x, r) { if (b.t !== 'boss' || !(b.core > 0) || !b.segs) return false; const c = b.segs[2]; return !!c && Math.abs(c.x - x) < r + 46; }
function boom(bx, by, ex, f) { sfx('boom'); G.shake = Math.max(G.shake, 5); burst(bx, by, 40, G.c.col, 20, 240); ring(bx, by, ex.r, G.c.col); for (const e of G.en) { if (e.dead || e.spawnT > 0) continue; if (Math.hypot(e.x - bx, (e.y - by) * 1.8) < ex.r + e.w || isB(e) && coreNear(e, bx, ex.r)) hit(e, H({ d: ex.d, kb: 80, lift: ex.lift, st: .4, stop: .05, sh: 3, s: 'blunt' }), Math.sign(e.x - bx) || f, e.x); } }
function hazUpdate(dt) {
  const R = G.R, P = G.P; if (G.gate) { G.haz = []; return; }
  G.hazT -= dt; const hz = R.haz ? [].concat(R.haz) : null, hk = hz && hz[(Math.random() * hz.length) | 0];
  if (hz && G.hazT <= 0 && !NET.guest && hk !== 'train' && hk !== 'volt') haz2Spawn(hk);
  else if (hz && G.hazT <= 0 && !NET.guest) {
    if (hk === 'train') { const ly = clamp(P.y + rnd(-14, 14), FY0 + 14, FY1 - 14); hpush({ k: 'train', y: ly, t: 0, warn: 1.1, dir: Math.random() < .5 ? 1 : -1 }); G.hazT = rnd(6, 8); sfx('warn'); }
    if (hk === 'volt') { const xs = []; for (let i = 0; i < 3; i++) xs.push(G.ocX + 80 + i * (VW - 160) / 2 + rnd(-40, 40)); hpush({ k: 'volt', xs, t: 0, warn: 1.2 }); G.hazT = rnd(5, 7); sfx('warn'); }
  }
  for (const h of G.haz) {
    h.t += dt; if (h.k !== 'train' && h.k !== 'volt') { haz2Tick(h, dt); continue; }
    if (h.k === 'train' && h.t > h.warn && !h.go) { h.go = 1; sfx('train'); G.shake = 6; }
    if (h.k === 'train' && h.go && h.t < h.warn + .5 && Math.abs(P.y - h.y) < 18 && P.z < 60) hurtP(24 + G.si * 3, h.dir, 1);
    if (h.k === 'train' && h.go && h.t < h.warn + .5 && !NET.guest) for (const e of G.en) if (!e.dead && !e.crate && !isB(e) && Math.abs(e.y - h.y) < 18 && e.z < 40 && !e.trainHit) { e.trainHit = 1; hit(e, H({ d: 2, kb: 300, lift: 260, st: .6, stop: .02, sh: 0, s: 'blunt' }), h.dir, e.x); }
    if (h.k === 'volt' && h.t > h.warn && h.t < h.warn + 1.2) { if (!h.z) { h.z = 1; sfx('zap'); } for (const vx of h.xs) if (Math.abs(P.x - vx) < 44 && P.z < 10) hurtP(14 + G.si * 2, Math.sign(P.x - vx) || 1, 0); }
  }
  G.haz = G.haz.filter(h => h.t < (h.end || h.warn + 1.4));
}
function hpush(h) { G.haz.push(h); if (NET.host) NET.cast({ k: 'haz', h }); }
function totemUpdate(dt) {
  for (const t of G.totems) {
    t.t -= dt; t.cd -= dt;
    if (t.cd <= 0) { t.cd = t.iv; let best = null, bd = 320; for (const e of G.en) { if (e.dead || e.crate || e.spawnT > 0) continue; const d = Math.hypot(e.x - t.x, e.y - t.y); if (d < bd) { bd = d; best = e; } }
      if (best) { G.pr.push({ k: 'wisp', x: t.x, y: t.y, z: 60, vx: Math.sign(best.x - t.x) * 300, vy: 0, f: Math.sign(best.x - t.x) || 1, life: 1.4, p: { k: 'wisp', spd: 300, r: 12, d: t.d, kb: 30, home: 1 }, hit: new Set(), t: 0 }); } }
  }
  G.totems = G.totems.filter(t => t.t > 0);
}
function petUpdate(dt) {
  const p = G.pet; if (!p) return; const P = G.P, form = petForm();
  const HL = PETS[petK()].heal; if (HL && !P.ghost && P.hp > 0) { G.petH = (G.petH || 7) - dt; if (G.petH <= 0) { G.petH = 7; if (P.hp < G.st.hp) { const v = Math.max(1, Math.round(G.st.hp * HL[form] / 100)); P.hp = Math.min(G.st.hp, P.hp + v); tx(P.x, P.y - 110, '+' + v, '#7dff9a', 12); burst(p.x, p.y - p.z, 8, '#9dffb0', 10, 80); } } }
  const tx2 = P.x - P.f * 46, ty = P.y - 10; p.x = lerp(p.x, tx2, Math.min(1, dt * 4)); p.y = lerp(p.y, ty, Math.min(1, dt * 4)); p.z = 46 + Math.sin(G.t * 4) * 6; p.f = P.f;
  G.petT -= dt;
  if (G.petT <= 0) {
    const PK = PETS[petK()]; G.petT = [3, 2.6, 2.2, 1.7][form] * PK.iv; let best = null, bd = 260; for (const e of G.en) { if (e.dead || e.crate || e.spawnT > 0) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    if (best) { G.fx.push({ k: 'petz', x: p.x, y: p.y - p.z, x2: best.x, y2: best.y - best.z - best.h * .5, t: 0, life: .3 }); sfx('pet'); const h = H({ d: (.25 + form * .12 + SV.pet.lv * .02) * PK.d, kb: 20 * PK.d, st: .15, stop: .015, sh: 0, s: 'blunt' }); hit(best, h, Math.sign(best.x - p.x) || 1, best.x); }
  }
}
function itemUpdate(dt) {
  const P = G.P, mag = G.pet ? 40 + petForm() * PETS[petK()].mag + (PETS[petK()].mag > 20 ? 30 : 0) : 40;
  for (const q of G.it) {
    q.t += dt; if (q.z > 0 || q.vz > 0) { q.vz -= 900 * dt; q.z = Math.max(0, q.z + q.vz * dt); if (q.z === 0) q.vz = q.vz < -120 ? -q.vz * .3 : 0; }
    const dx = P.x - q.x, dy = P.y - q.y, d = Math.hypot(dx, dy);
    if (q.t > .5 && (d < mag || G.bossDead)) { q.x += dx * dt * 8; q.y += dy * dt * 8; } /* 보스 처치 뒤엔 남은 보상을 모두 끌어옴 */
    if (q.t > .4 && d < 20 && !P.ghost) {
      q.got = 1; sfx('pick');
      if (q.k === 'orb') { const v = Math.round(G.st.hp * .25); P.hp = Math.min(G.st.hp, P.hp + v); tx(P.x, P.y - 110, '+' + v, '#6bff9a', 14, 0, 1); }
      if (q.k === 'gold') { G.drops.gold += q.v; tx(P.x, P.y - 100, '+' + q.v + 'G', '#ffd166', 12, 0, 1); }
      if (q.k === 'jelly') { G.drops.jelly++; tx(P.x, P.y - 110, '반짝 젤리', '#ffb3e6', 12, 0, 1); }
      if (q.k === 'stone') { G.drops.stone++; tx(P.x, P.y - 110, '강화석', '#7df9ff', 12, 0, 1); }
      if (q.k === 'gear') { const slot = ['w', 'a', 'r'][(Math.random() * 3) | 0], r = Math.random(), g = G.room >= 4 ? (r < .3 ? 3 : r < .8 ? 2 : 1) : G.ch ? (r < .35 ? 0 : r < .75 ? 1 : r < .95 ? 2 : 3) : (r < .55 ? 0 : r < .85 ? 1 : r < .97 ? 2 : 3), t = clamp(Math.floor(G.si / 3.5 + rnd(0, 1.5)), 0, 4); sync(); const q2 = addGear(slot, g, t); if (SV.gear.includes(q2)) { G.drops.gear.push(q2); tx(P.x, P.y - 120, GRADE[g][0] + ' · ' + gearName(q2), GRADE[g][1], 13, 0, 1); } else { G.drops.stone++; tx(P.x, P.y - 120, '가방이 가득 차 강화석으로 바꿨어요', '#c8ccff', 12, 0, 1); } save(); }
    }
  }
  G.it = G.it.filter(q => !q.got);
}
/* =================== 효과 =================== */
function burst(bx, by, h, col, n, sp) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; G.fx.push({ k: 'p', x: bx, y: by - h * rnd(.3, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 60, t: 0, life: rnd(.3, .7), col, r: rnd(1.5, 3.5) }); } }
function spark(sx, sy, col, sz) { G.fx.push({ k: 'spark', x: sx, y: sy, t: 0, life: .14, col, sz, a: rnd(0, TAU) }); }
function shards(sx, sy, n, col, dir) { for (let i = 0; i < n; i++) { const a = rnd(-.9, .9) + (dir > 0 ? 0 : Math.PI), v = rnd(120, 380); G.fx.push({ k: 'shard', x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: rnd(.25, .5), col, r: rnd(2, 5), rot: rnd(0, TAU) }); } }
function ring(rx, ry, r, col) { G.fx.push({ k: 'ring', x: rx, y: ry, r, t: 0, life: .4, col }); }
/* 떠오르는 글자 자리 배정기: 모든 글자(피해·보상·알림)를 하나의 표로 — 22px 세로 칸, 쓰인 칸(글자 상자 겹침)은 건너뜀, 보상(+G 등)은 플레이어 머리 위 따로 줄.
   글자는 제자리에서 톡 튀어나와 멈춰 있다가 사라짐(위로 흘러가며 남의 칸을 침범하지 않게) */
let MTX = null; function txW(q) { if (!MTX) MTX = mkc(4, 4).getContext('2d'); MTX.font = '400 ' + q.sz + 'px ' + FONT_K; return MTX.measureText(q.s).width + (q.crit ? 34 : 0) + 8; }
function txTop(sz) { const tipOn = G.tipT > 0 && G.R && G.R.tip && !G.talk && G.R.boss; return (tipOn ? 134 : !(G.R && G.R.boss) && (G.tipT > 0 || (G.rtT || 0) < 3.1) ? 104 : G.boss && G.mode === 'play' ? 112 : 70) + (G.P.ghost ? 30 : 0) + sz; }
function txFit(q, keep) {
  q.w = txW(q); const cam = G.camX, top = txTop(q.sz), hw = q.w / 2, RL = touch.on && q.y0 > 170 ? 225 : 4; q.x = clamp(q.x0, cam + hw + 4, Math.max(cam + hw + 4, cam + VW - hw - RL)); // 폰: 숫자가 버튼 밑에 깔리지 않게
  const busy = (x, y) => { if (x + hw > cam + VW - 150 && y < 132) return true; for (const o of G.tx) if (o !== q && o.t < .8 && Math.abs(o.x - x) < (o.w + q.w) / 2 + 2 && Math.abs(o.y - y) < (o.sz + q.sz) / 2 + 3) return true; return false; };
  if (keep && q.y >= top && !busy(q.x, q.y)) return q;
  const base = Math.max(q.y0, top); let best = null;
  for (const k of [0, -1, -2, -3, -4, -5, -6, -7, 1, 2, 3, 4]) { const y = base + k * 22; if (y < top || y > FY1 - 4) continue; if (!busy(q.x, y)) { best = y; break; } }
  if (best == null) for (const dx of [-1, 1, -2, 2]) { const x2 = clamp(q.x + dx * (hw + 26), cam + hw + 4, Math.max(cam + hw + 4, cam + VW - hw - RL)); for (let k = 0; k > -6; k--) { const y = base + k * 22; if (y >= top && !busy(x2, y)) { best = y; q.x = x2; break; } } if (best != null) break; }
  q.y = best == null ? base : best; return q;
}
function tx(tx0, ty, s, col, sz, crit, rw) {
  if (rw) { const L = G.pk || (G.pk = []), gm = /^\+(\d+)G$/.exec(s), la = L[L.length - 1]; if (gm && la && la.gold && la.t < .7) { la.gold += +gm[1]; la.s = '+' + la.gold + 'G'; la.t = Math.min(la.t, .12); return la; } const q = { s: /^\+\d+$/.test(s) ? '체력 ' + s : s, col, t: 0, gold: gm ? +gm[1] : 0 }; L.push(q); if (L.length > 4) L.shift(); return q; } // r4: 줍기 글자는 피해 숫자 자리에 띄우지 않고 체력 틀 아래 작은 줄 목록으로(hud 에서 그림)
  const P = G.P, q = rw ? { x0: P.x, y0: P.y - P.z - 150, s, col, sz: Math.max(sz, 14), t: 0, rw: 1 } : { x0: tx0, y0: ty, s, col, sz, t: 0, crit };
  q.x = q.x0; q.y = q.y0; txFit(q); G.tx.push(q); return q; }
function slashFx(fx) { const P = G.P; G.fx.push({ k: fx[0], a0: fx[1], a1: fx[2], r: fx[3] || fx[1], x: P.x, y: P.y, z: P.z, f: P.f, t: 0, life: fx[0] === 'spin' ? .9 : fx[0] === 'rapid' ? .9 : .16, col: G.c.col, col2: G.c.col2 }); }
function fxUpdate(dt) {
  if (G.pk && G.pk.length) { for (const q of G.pk) q.t += dt; if (G.pk[0].t > 1.2) G.pk = G.pk.filter(q => q.t <= 1.2); }
  for (const f of G.fx) { f.t += dt; if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.k === 'shard' ? 900 : 300) * dt; f.vx *= .96; } if (f.k === 'spin' || f.k === 'rapid' || f.k === 'dash') { f.x = G.P.x; f.y = G.P.y; f.z = G.P.z; f.f = G.P.f; } }
  G.fx = G.fx.filter(f => f.t < f.life); for (const t of G.tx) t.t += dt; G.tx = G.tx.filter(t => t.t < .9);
}
/* =================== 방 진행·끝 =================== */
function roomUpdate(dt) {
  G.roomT += dt; const alive = G.en.filter(e => !e.dead && !e.crate).length;
  if (!NET.guest && !G.gate && alive === 0 && !G.R.boss) { if (!spawnWave()) { G.gate = 1; roomClear(); if (NET.host) NET.cast({ k: 'gate' }); } }
  if (G.R.boss && G.boss && G.boss.dead && !G.bossDead) { G.bossDead = 1; G.endT = 2.4; G.haz = []; G.ep = []; roomClear(); } /* 보스를 이기면 판은 끝: 남은 함정·탄 지우고(hurtP 도 막음) */
  if (G.bossDead) { G.endT -= dt; if (G.endT <= 0 && G.mode === 'play' && !G.postT) { G.postT = 1; talk(G.ch, 'c', () => G.ch === CH.length - 1 ? startEnding() : finish(true)); } }
  if (!NET.guest && G.gate && G.room < ROOMS.length - 1 && (G.P.x > G.L - 40 || NET.atGate())) { nextRoom(); if (NET.host) NET.cast({ k: 'room', n: G.room }); }
}
function roomClear() {
  G.rooms++; const t = G.roomT, hits = G.hurtN || 0; G.hurtN = 0; const sc = (t < 40 ? 3 : t < 70 ? 2 : 1) + (hits === 0 ? 2 : hits < 3 ? 1 : 0) + (G.maxCombo > 30 ? 1 : 0);
  const rk = sc >= 5 ? 'S' : sc >= 4 ? 'A' : sc >= 3 ? 'B' : 'C'; chRank(G.room, rk); G.rank = { r: rk, t: 2.4, c: [t < 40, hits === 0, G.maxCombo > 30] }; G.shake = Math.max(G.shake, 4); sfx('heavy', .8); G.score += { S: 8000, A: 6000, B: 4500, C: 3000 }[rk]; G.ranks = (G.ranks || '') + rk;
  sfx('clear');
  sync(); if (G.room === 0 && SV.pet.lv === 0) { SV.pet.lv = 1; SV.dex.p['1'] = 1; save(); G.pet = { x: G.P.x - 40, y: G.P.y, z: 40, t: 0 }; G.hatch = 2.5; burst(G.P.x - 40, G.P.y, 50, '#ffd6f5', 40, 200); sfx('lv'); }
}
/* =================== 엔딩 (4장 클리어) =================== */
function endLines() { const nm = PETS[petK()].name; return [['루미', '균열 반응… 완전히 사라졌어요.'], ['루미', '도시에 다시 아침이 왔어요.'], ['루미', nm + '도 이제 우리 식구예요. 고마워요, 영웅님!'], [nm, nm[0] + '~!']]; }
const END_C = [['네온 레이드', ''], ['만든 곳', '5락실'], ['이야기 · 그림 · 음악', '5락실'], ['캐릭터 모델', 'KayKit (CC0)'], ['함께 싸운 동료', '플레이해 준 여러분']];
function startEnding() { G.ending = { t: 0, L: endLines() }; G.talk = null; A.step = 0; }
function endSkip() { if (!G || !G.ending || G.ending.t < 1.5) return; G.ending = null; finish(true); }
function mixC(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A1 = p(a), B1 = p(b); return 'rgb(' + A1.map((v, i) => Math.round(v + (B1[i] - v) * k)).join(',') + ')'; }
function drawEnding(g) {
  const t = G.ending.t; g.save();
  // 0~2.5초: 균열이 닫히며 하얗게
  if (t < 2.5) { const k = t / 2.5; g.fillStyle = 'rgba(4,2,14,' + Math.min(1, k * 1.4) + ')'; g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'lighter'; const r = 30 + k * k * VW; g.fillStyle = rg(g, VW / 2, VH * .45, 0, r, [[0, 'rgba(255,255,255,' + Math.min(1, k * 1.6) + ')'], [.5, 'rgba(190,140,255,' + .6 * k + ')'], [1, 'rgba(120,80,255,0)']]); g.fillRect(0, 0, VW, VH);
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.globalAlpha = 1 - k; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + t * 2; g.moveTo(VW / 2, VH * .45); g.lineTo(VW / 2 + Math.cos(a) * (90 - k * 90), VH * .45 + Math.sin(a) * (90 - k * 90)); } g.stroke(); g.restore(); return; }
  // 해 뜨는 도시
  const u = t - 2.5, rise = Math.min(1, u / 6), sunY = VH * .74 - rise * VH * .4, wf = Math.max(0, 1 - u * 1.5);
  g.fillStyle = lg(g, 0, 0, 0, VH, [[0, mixC('#1a1040', '#7fb8ff', rise)], [.55, mixC('#5a2a6a', '#ffc58a', rise)], [1, mixC('#2a1030', '#ffe7b0', rise)]]); g.fillRect(0, 0, VW, VH);
  g.fillStyle = rg(g, VW * .5, sunY, 0, 170, [[0, 'rgba(255,250,220,1)'], [.18, 'rgba(255,220,140,.95)'], [.4, 'rgba(255,170,90,.35)'], [1, 'rgba(255,140,80,0)']]); g.fillRect(0, 0, VW, VH);
  g.fillStyle = 'rgba(255,255,255,' + Math.max(0, .5 - rise * .5) + ')'; for (let i = 0; i < 40; i++) g.fillRect((i * 137) % VW, (i * 53) % (VH * .5), 1.5, 1.5);
  // 빌딩 실루엣 2겹
  for (let L = 0; L < 2; L++) { const col = L ? 'rgba(30,18,46,.97)' : 'rgba(70,46,100,.6)', base = VH * (L ? .8 : .74); for (let i = 0, xx = -20; xx < VW + 40; i++) { const w = 34 + (i * 29 + L * 11) % 40, h = 40 + (i * 71 + L * 37) % (L ? 90 : 120); g.fillStyle = col; g.fillRect(xx, base - h, w - 4, h + 200);
      if (L) { g.fillStyle = 'rgba(255,214,140,' + (.5 * (1 - rise * .6)) + ')'; for (let wy = base - h + 8; wy < base - 6; wy += 12) for (let wx = xx + 5; wx < xx + w - 10; wx += 9) if ((wx * 7 + wy * 3 + i) % 5 < 2) g.fillRect(wx, wy, 4, 5); }
      xx += w; } }
  // 옥상 바닥 + 영웅 + 펫
  const fy = VH * .88; g.fillStyle = lg(g, 0, fy, 0, VH, [[0, '#3a2a4e'], [1, '#140c20']]); g.fillRect(0, fy, VW, VH - fy); g.fillStyle = 'rgba(255,220,160,.4)'; g.fillRect(0, fy, VW, 2);
  const hx = VW * .34 + Math.min(1, u / 2) * 24, se = skEq(G.cls), sp = skinSp(SPR.p.idle, se.c);
  if (sp) { if (se.a) skinAura(g, hx, fy, se.a, 1); put(g, sp, hx, fy, 1, .6, 0); }
  g.save(); const bob = Math.abs(Math.sin(u * 4)) * 7; g.translate(hx + 70, fy - 20 - bob); g.scale(-1, 1); drawPetBody(g, PETS[petK()], Math.max(1, petForm()), u); g.restore();
  if (wf > 0) { g.fillStyle = 'rgba(255,255,255,' + wf + ')'; g.fillRect(0, 0, VW, VH); }
  // 대사
  const EL = G.ending.L; if (u < 9.4) { const i = Math.min(EL.length - 1, Math.floor(u / 2.35)), lt = u - i * 2.35, a = Math.min(1, lt * 3, (9.4 - u) * 3, i < EL.length - 1 ? (2.35 - lt) * 4 : 9); const [who, line] = EL[i];
    g.globalAlpha = clamp(a, 0, 1); const bw = Math.min(VW - 40, 460), bx = (VW - bw) / 2, by = 18; g.fillStyle = 'rgba(10,8,26,.8)'; g.beginPath(); g.roundRect(bx, by, bw, 56, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke();
    g.textAlign = 'left'; g.font = '400 12px ' + FONT_K; g.fillStyle = who === '루미' ? '#8fe3ff' : '#ffd6f5'; g.fillText(who, bx + 14, by + 21); g.font = '400 16px ' + FONT_K; g.fillStyle = '#ffffff'; g.fillText(line, bx + 14, by + 44); g.globalAlpha = 1; }
  // 크레딧
  if (u > 9.4) { const c = u - 9.4; g.fillStyle = 'rgba(6,4,16,' + Math.min(.6, c * .3) + ')'; g.fillRect(0, 0, VW, VH); g.textAlign = 'center';
    END_C.forEach(([h, v], i) => { const y = VH + 30 - c * 36 + i * 64; if (y < -30 || y > VH + 40) return; g.globalAlpha = clamp(Math.min((y + 10) / 60, (VH - y) / 60), 0, 1);
      if (!v) { g.font = '400 30px ' + FONT_K; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(h, VW / 2, y); g.fillStyle = '#ffd166'; g.fillText(h, VW / 2, y); }
      else { g.font = '400 12px ' + FONT_K; g.fillStyle = '#b9c4ff'; g.fillText(h, VW / 2, y - 10); g.font = '400 18px ' + FONT_K; g.fillStyle = '#ffffff'; g.fillText(v, VW / 2, y + 14); } }); g.globalAlpha = 1;
    const e = c - 18.5; if (e > 0) { g.globalAlpha = Math.min(1, e); g.font = '400 40px ' + FONT_K; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText('THE END', VW / 2, VH * .42); g.fillStyle = '#ffffff'; g.fillText('THE END', VW / 2, VH * .42);
      g.font = '400 15px ' + FONT_K; g.fillStyle = '#ffd6f5'; g.fillText('플레이해 줘서 고마워요!', VW / 2, VH * .42 + 34); g.globalAlpha = Math.min(1, e) * (.55 + .45 * Math.sin(u * 4)); g.font = '400 12px ' + FONT_K; g.fillStyle = '#ffffff'; g.fillText('누르면 기록 보기', VW / 2, VH * .42 + 64); g.globalAlpha = 1; } }
  if (t > 1.5 && u < 27.9) { g.textAlign = 'right'; g.font = '400 11px ' + FONT_K; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('누르면 건너뛰기 ▶', VW - 12, VH - 12); }
  g.restore();
}
function endMusic() {
  const sp = .26, now = A.ctx.currentTime; if (A.next < now) A.next = now + .05; const P = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], mf = n => 440 * Math.pow(2, (n - 69) / 12);
  while (A.next < now + .2) { const s = A.step++, ch = P[(s >> 3) % 4], t = A.next;
    tone('triangle', mf(ch[s % 4] + (s % 8 >= 4 ? 12 : 0)), t, .09, sp * 2.4, 0, A.mus); if (s % 8 === 0) tone('sine', mf(ch[0] - 24), t, .14, sp * 7, 0, A.mus); if (s % 16 === 6) tone('sine', mf(ch[2] + 24), t, .04, sp * 4, 0, A.mus); A.next += sp; }
}
function finish(clear) {
  if (G.mode === 'over') return; twoTapClear(); G.mode = 'over'; const P = G.P;
  const tSec = G.t; let score = G.score + G.kills * 60 + G.maxCombo * 30; if (clear) score += Math.round((40000 + Math.max(0, 40000 - Math.round(tSec * 60))) * (1 + G.ch * .5));
  G.result = { clear, score: Math.round(score), time: tSec, ranks: G.ranks || '', kills: G.kills, combo: G.maxCombo, cls: G.cls };
  // 경험치·젤리·강화석 반영
  sync(); const k = G.cls, xpGain = Math.round(G.drops.xp * (clear ? 1.5 : 1)); const lv0 = SV.lv[k]; SV.xp[k] += xpGain;
  while (SV.lv[k] < MAXLV && SV.xp[k] >= need(SV.lv[k])) { SV.xp[k] -= need(SV.lv[k]); SV.lv[k]++; }
  SV.mats.jelly += G.drops.jelly; SV.mats.stone += G.drops.stone; SV.mats.gold += G.drops.gold; if (clear) { SV.clears++; const u0 = SV.ch.u; SV.ch.u = Math.max(SV.ch.u, Math.min(CH.length, G.ch + 2)); if (SV.ch.u > u0) G.result.unlock = SV.ch.u; } G.result.ch = G.ch; save();
  G.result.xp = xpGain; G.result.lvUp = SV.lv[k] - lv0;
  if (!G.debug && G.result.score > 0 && opts.submit) opts.submit(G.result.score);
  if (G.bot) return; showResult();
}
/* =================== 2~4장: 새 적·함정·보스·이야기 =================== */
/* ---------- 새 적 그림(굽기 → SPR.e와 같은 {w0,w1,w2,wind,hit,hurt}) ---------- */
function adArt(g, f) {
  g.save(); g.translate(0, -62); if (f.hurt) g.rotate(-.4); if (f.lunge) g.rotate(.22);
  const bl = [8, 20, 3][f.ph | 0];
  g.fillStyle = '#262a40'; g.beginPath(); g.roundRect(-50, -30, 100, 6, 3); g.fill();
  g.fillStyle = 'rgba(255,190,240,.45)'; g.beginPath(); g.ellipse(-46, -33, bl + 6, 2.5, 0, 0, TAU); g.ellipse(46, -33, bl + 6, 2.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#3a3f5c'; g.fillRect(-49, -36, 6, 8); g.fillRect(43, -36, 6, 8);
  shape(g, [[-34, -24], [34, -24], [38, -20], [38, 16], [34, 20], [-34, 20], [-38, 16], [-38, -20]], lg(g, 0, -24, 0, 20, [[0, '#4a4f70'], [1, '#22263a']]), .15);
  g.fillStyle = f.wind ? '#ffe0f6' : lg(g, -30, -18, 30, 14, [[0, '#ff5ad8'], [.6, '#a03cff'], [1, '#5a2ad8']]); g.beginPath(); g.roundRect(-30, -18, 60, 32, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 15px ' + FONT_K; g.textAlign = 'center'; g.fillText('AD', -8, 4);
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(10, -10, 14, 3); g.fillRect(10, -3, 10, 3); g.fillRect(10, 4, 12, 3);
  g.fillStyle = '#1a1c2c'; g.beginPath(); g.roundRect(-8, 20, 16, 10, 3); g.fill(); dot(g, 0, 26, 3.2, f.wind ? '#fff' : '#ff5ad8');
  g.restore();
}
function glitch(sp) {
  const c = sp.c, g = c.getContext('2d'), s = Math.max(2, c.height / 110); g.save(); g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(12,18,58,.6)'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(125,249,255,.22)';
  for (let y = 0; y < c.height; y += s * 3) g.fillRect(0, y, c.width, s * .8);
  g.restore(); return sp;
}
let SPX = {};
function spCopy(sp) { const c = mkc(sp.c.width, sp.c.height); c.getContext('2d').drawImage(sp.c, 0, 0); return Object.assign({}, sp, { c }); } // 3D 아틀라스 그림을 복제체용으로 복사
function spx(t) {
  if (t !== 'ad' && t !== 'clone') return null;
  if (t === 'ad' && ATL.b2) { const B = ATL.b2; return { w0: B.ad_w0, w1: B.ad_w1, w2: B.ad_w2, wind: B.ad_wind, hit: B.ad_hit, hurt: B.ad_hurt }; } // 3D 광고 드론
  const k = lay.s * lay.dpr, key = t === 'clone' ? (G ? G.cls : 'knight') + (ATL.sp[G ? G.cls : 'knight'] ? '3d' : '') : ''; const o = SPX[t]; if (o && o.k === k && o.key === key) return o.s;
  let s = {};
  if (t === 'ad') { const ek = k * ET.ad.sc, A2 = [{ ph: 0 }, { ph: 1 }, { ph: 2 }, { ph: 0, wind: 1 }, { ph: 1, lunge: 1 }, { ph: 2, hurt: 1 }]; ['w0', 'w1', 'w2', 'wind', 'hit', 'hurt'].forEach((n, i) => { s[n] = bake(adArt, A2[i], ek, '#ff5ad8', '#7df9ff', [140, 140, 20]); }); }
  else { const cls = G ? G.cls : 'knight', A3 = ATL.sp[cls], kk = sprK(), fr = { w0: 'run0', w1: 'run1', w2: 'run2', wind: 'c1a', hit: 'c1b', hurt: 'hurt' }; for (const n in fr) s[n] = glitch(A3 && A3[fr[n]] ? spCopy(A3[fr[n]]) : bake(ART[cls], joints(fr[n]), kk, '#7df9ff', '#ff2bd6', [360, 300, 30])); }
  SPX[t] = { k, key, s }; return s;
}
/* ---------- 새 적 움직임 ---------- */
function adUpdate(e, dt, P, d, dx, dy) {
  e.z = lerp(e.z, (e.st === 'swing' ? 44 : d.fly) + Math.sin(G.t * 5 + e.id) * 9, .1); e.ph += dt * 9;
  if (e.st === 'walk') {
    const side = e.id % 2 ? 1 : -1, tx2 = P.x + side * 115 + Math.sin(G.t * 1.3 + e.id) * 30, ty = P.y + Math.cos(G.t * 1.7 + e.id) * 22;
    e.x += clamp(tx2 - e.x, -1, 1) * d.spd * dt; e.y += clamp(ty - e.y, -1, 1) * d.spd * .5 * dt; e.f = Math.sign(dx) || 1;
    if (e.tm <= 0 && Math.abs(dx) < 175 && Math.abs(dy) < 40) { e.st = 'wind'; e.tm = .55; }
  } else if (e.st === 'wind') { e.f = Math.sign(dx) || e.f; e.y += clamp(dy, -1, 1) * 40 * dt; if (e.tm <= 0) { e.st = 'swing'; e.tm = .42; e.vx = e.f * 470; swingHit(e); } }
  else if (e.st === 'swing') { if (e.tm <= 0) { e.st = 'walk'; e.tm = rnd(1.4, 2.6); } }
  e.y = clamp(e.y, FY0, FY1);
}
// 복제체: 멀어지면 사라졌다가 등 뒤에서 나타남. true면 이번 프레임 처리 끝
function cloneStep(e, dt, P, dx) {
  e.bk = (e.bk == null ? rnd(1.5, 3) : e.bk) - dt;
  if (e.st === 'blink') {
    if (e.tm <= 0) { const pf = P.f || (P.x < e.x ? 1 : -1); e.x = clamp(P.x - pf * 70, 20, G.L - 20); e.y = clamp(P.y + rnd(-6, 6), FY0, FY1); e.f = pf; e.st = 'wind'; e.tm = .55; burst(e.x, e.y, 50, '#7df9ff', 12, 160); sfx('magic'); }
    return true;
  }
  if (e.st === 'walk' && e.bk <= 0 && Math.abs(dx) > 120) { e.st = 'blink'; e.tm = .35; e.bk = rnd(4, 6.5); burst(e.x, e.y, 50, '#7df9ff', 12, 160); return true; }
  return false;
}
/* ---------- 함정(장마다 다름). 모두 hpush로 협동 동료에게도 보냄 ---------- */
function hzD(m) { return Math.round((14 + G.si * 2.4) * (m || 1)); }
function haz2Spawn(k) {
  const P = G.P, cx = G.ocX, mid = (FY0 + FY1) / 2;
  if (k === 'sign') { const n = G.si > 8 ? 3 : 2; for (let i = 0; i < n; i++) hpush({ k: 'zone', art: 'sign', x: clamp(P.x + rnd(-170, 170), cx + 40, cx + VW - 40), y: clamp(P.y + rnd(-30, 30), FY0 + 10, FY1 - 10), r: 52, warn: 1.1 + i * .35, t: 0, d: hzD(1.2), kb: 1, end: 1.6 + i * .35, c: (Math.random() * 4) | 0 }); G.hazT = rnd(4.5, 6); }
  else if (k === 'wind' || k === 'gust') { const g2 = k === 'gust'; hpush({ k: 'wind', dir: Math.random() < .5 ? 1 : -1, warn: 1, dur: g2 ? 2.6 : 3.4, pow: g2 ? 175 : 115, t: 0, end: g2 ? 3.6 : 4.4 }); G.hazT = rnd(6, 8); }
  else if (k === 'gas') { for (let i = 0; i < 2; i++) hpush({ k: 'gas', x: clamp(P.x + (i ? (Math.random() < .5 ? 1 : -1) * rnd(130, 220) : rnd(-30, 30)), cx + 60, cx + VW - 60), y: mid + rnd(-30, 30), r: 95, warn: 1.1, dur: 3.6, t: 0, d: hzD(.35), end: 4.7 }); G.hazT = rnd(6, 8); }
  else if (k === 'laser') { const n = G.si > 12 ? 3 : 2, base = clamp(P.y + rnd(-8, 8), FY0 + 8, FY1 - 8), ys = [base]; for (let i = 1; i < n; i++) ys.push(clamp(base + (i % 2 ? 1 : -1) * (30 + i * 14), FY0 + 8, FY1 - 8)); hpush({ k: 'laser', ys, warn: 1.15, dur: 1, t: 0, d: hzD(1), end: 2.15 }); G.hazT = rnd(4.5, 6.5); }
  else if (k === 'fall') { for (let i = 0; i < 2; i++) hpush({ k: 'hole', x: clamp(P.x + (i ? (Math.random() < .5 ? 1 : -1) * rnd(170, 260) : rnd(-20, 20)), cx + 70, cx + VW - 70), w: 120, warn: 1.25, dur: 2.4, t: 0, d: hzD(1.1), end: 3.65 }); G.hazT = rnd(5, 7); }
  sfx('warn');
}
function softHurt(d) {
  const P = G.P; if (P.inv > 0 || P.ghost || G.god || G.mode !== 'play' || G.bossDead) return;
  if (P.hp <= d) { hurtP(d, 1, 0); return; }
  P.hp -= d; G.redT = .18; G.hurtN = (G.hurtN || 0) + .34; tx(P.x + rnd(-10, 10), P.y - P.z - 100, '-' + d, '#9ff7ff', 12);
}
// 내 캐릭터만 판정(협동에서는 각자)
function haz2Tick(h, dt) {
  const P = G.P, on = h.t >= h.warn, act = on && h.t < h.warn + (h.dur || 0);
  if (h.k === 'rush' && act && !h.hit && !P.ghost) { const u = (h.t - h.warn) / h.dur, xe = h.x0 + h.dir * h.len * u; if (Math.abs(P.y - h.y) < (h.w || 20) && P.z < 50 && (P.x - h.x0) * h.dir > -10 && (xe - P.x) * h.dir > -24) { h.hit = 1; hurtP(h.d, h.dir, 1); } }
  if (h.k === 'zone' && on && !h.hit) {
    h.hit = 1; G.shake = Math.max(G.shake, h.kb ? 7 : 4); sfx(h.art === 'slash' || h.art === 'bite' ? 'slash' : 'boom'); burst(h.x, h.y, 12, zoneCol(h), 22, 240);
    if (!P.ghost && Math.hypot(P.x - h.x, (P.y - h.y) * 1.8) < h.r + 10 && P.z < 40) hurtP(h.d, Math.sign(P.x - h.x) || 1, h.kb);
  }
  if (h.k === 'wind' && act && !P.ghost) { const m = P.act || P.dashing > 0 ? .55 : 1; P.x = clamp(P.x + h.dir * h.pow * m * dt, 16, G.L - 16); if (!NET.guest) for (const e of G.en) if (!e.dead && !e.crate && !isB(e)) e.x = clamp(e.x + h.dir * h.pow * .35 * dt, 10, G.L - 10); }
  if (h.k === 'gas' && act) { h.tk = (h.tk || 0) - dt; if (h.tk <= 0 && Math.hypot(P.x - h.x, (P.y - h.y) * 1.8) < h.r && P.z < 50) { h.tk = .5; softHurt(h.d); } }
  if (h.k === 'laser' && act) { if (!h.z) { h.z = 1; sfx('zap'); } for (const y of h.ys) if (Math.abs(P.y - y) < 12 && P.z < 24) hurtP(h.d, -(P.f || 1), 0); }
  if (h.k === 'beam' && act) { if (!h.z) { h.z = 1; sfx('zap'); G.shake = Math.max(G.shake, 5); } if (Math.abs(P.y - h.y) < 16 && (P.x - h.x0) * h.dir > -20) hurtP(h.d, h.dir, 1); }
  if (h.k === 'col' && act) { if (!h.z) { h.z = 1; sfx('zap'); G.shake = Math.max(G.shake, 4); } for (const x0 of h.xs) if (Math.abs(P.x - x0) < 26) hurtP(h.d, Math.sign(P.x - x0) || 1, 0); }
  if (h.k === 'hole' && act) {
    if (!h.z) { h.z = 1; sfx('boom'); G.shake = Math.max(G.shake, 5); }
    if (Math.abs(P.x - h.x) < h.w / 2 && P.z <= 0 && !P.ghost) { const dir = Math.sign(P.x - h.x) || 1; if (hurtP(h.d, dir, 1)) { P.vz = 380; P.vx = dir * 320; } }
  }
}
function zoneCol(h) { return h.col && !h.art ? h.col : h.art === 'sign' ? ['#ff5ad8', '#7df9ff', '#ffd166', '#6bff9a'][h.c || 0] : h.art === 'slash' ? '#c084ff' : h.art === 'bite' ? '#4fd8ff' : '#ff5ad8'; }
/* ---------- 보스 3종 ---------- */
function boss2Init(e) {
  const d = ET[e.t]; e.hp = e.mhp = Math.round(d.hp * (1 + (SV.lv[G.cls] - 1) * .05)); e.ph2 = 0; e.core = 0; e.n = 0; e.st = 'enter'; e.tm = 2.2; e.walk = 0;
  if (e.t === 'spider') { e.x = G.L + 120; e.y = (FY0 + FY1) / 2; }
  if (e.t === 'hydra') { e.x = G.L - 210; e.y = (FY0 + FY1) / 2 + 10; e.rise = 0; }
  if (e.t === 'echo') { e.x = G.L - 260; e.y = (FY0 + FY1) / 2; e.z = 34; }
}
function boss2Update(b, dt) {
  const P = NET.on ? tgt(b) : G.P, A = ET[b.t].atk * G.am; b.fl -= dt; b.core -= dt; b.curse -= dt; b.tm -= dt;
  if (!b.ph2 && b.hp < b.mhp * .5 && b.st !== 'enter') { b.ph2 = 1; b.st = 'roar'; b.tm = 1.2; b.up = 0; if (b.t === 'spider') b.z = 0; sfx('roar'); G.shake = 10; tx(b.x, b.y - 170, '분노!', '#ff2244', 20); }
  if (b.st === 'roar') { if (b.tm <= 0) { b.st = 'idle'; b.tm = .8; } }
  else if (b.t === 'spider') spiderAI(b, dt, P, A); else if (b.t === 'hydra') hydraAI(b, dt, P, A); else echoAI(b, dt, P, A);
  boss2Body(b);
}
// 몸 자체가 벽인 보스(히드라): 뒤로 숨지 못하게
function boss2Body(b) { if (b.t === 'hydra' && G.P.x > b.x - 30) G.P.x = b.x - 30; }
function others() { return G.en.filter(e => !e.dead && !isB(e) && !e.crate).length; }
function spiderAI(b, dt, P, A) {
  if (b.st === 'enter') { b.x -= 170 * dt; b.f = -1; b.walk += dt * 6; if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.2; } return; }
  if (b.st === 'idle') {
    const tx2 = clamp(P.x + 210 * (b.x > P.x ? 1 : -1), 120, G.L - 120), mv = clamp(tx2 - b.x, -1, 1) * 95 * dt; b.x += mv; b.y = clamp(b.y + clamp(P.y - b.y, -1, 1) * 45 * dt, FY0 + 10, FY1 - 10); b.walk += Math.abs(mv) * .09 + dt * .5; b.f = P.x < b.x ? -1 : 1;
    if (b.tm <= 0) {
      const o = b.ph2 ? ['leap', 'signs', 'web', 'leap', 'summon'] : ['leap', 'web', 'signs', 'summon']; let s = o[(Math.random() * o.length) | 0]; if (s === 'summon' && others() > 3) s = 'web'; b.st = s;
      if (s === 'leap') { b.tm = .6; b.up = 0; sfx('warn'); }
      if (s === 'signs') { b.tm = 1.6; const n = b.ph2 ? 6 : 4; for (let i = 0; i < n; i++) hpush({ k: 'zone', art: 'sign', x: clamp(P.x + rnd(-210, 210), 40, G.L - 40), y: clamp(P.y + rnd(-40, 40), FY0 + 10, FY1 - 10), r: 54, warn: 1 + i * .22, t: 0, d: Math.round(A * .9), kb: 1, end: 1.5 + i * .22, c: (Math.random() * 4) | 0 }); sfx('roar'); }
      if (s === 'web') { b.tm = 1.3; b.n = b.ph2 ? 5 : 3; b.iv = .15; }
      if (s === 'summon') { b.tm = 1; for (let i = 0; i < 3; i++) { const e = mkEnemy('ad', b.x + rnd(-80, 80), clamp(b.y + rnd(-40, 40), FY0, FY1)); e.spawnT = .5; G.en.push(e); } sfx('roar'); }
    }
    return;
  }
  if (b.st === 'leap') {
    if (!b.up) { if (b.tm > 0) return; b.up = 1; b.tm = 1.05; b.lx = clamp(P.x, 100, G.L - 100); b.ly = clamp(P.y, FY0 + 10, FY1 - 10); hpush({ k: 'zone', art: 'slam', x: b.lx, y: b.ly, r: 110, warn: 1.05, t: 0, d: Math.round(A * 1.25), kb: 1, end: 1.4 }); sfx('jump'); }
    const u = clamp(1 - b.tm / 1.05, 0, 1); b.z = Math.sin(u * Math.PI) * 340; b.x = lerp(b.x, b.lx, Math.min(1, dt * 3)); b.y = lerp(b.y, b.ly, Math.min(1, dt * 3));
    if (b.tm <= 0) { b.up = 0; b.z = 0; b.x = b.lx; b.y = b.ly; b.st = 'land'; b.lnT = G.t; b.tm = b.ph2 ? 1.8 : 2.4; b.core = b.tm; G.shake = 14; sfx('boom'); burst(b.x, b.y, 10, '#ff5ad8', 30, 320); tx(b.x, b.y - 150, '다리가 박혔어요!', '#ffd166', 16); }
    return;
  }
  if (b.st === 'land') { if (b.tm <= 0) { b.st = 'idle'; b.tm = b.ph2 ? .7 : 1.1; } return; }
  if (b.st === 'web') {
    b.iv -= dt; if (b.iv <= 0 && b.n > 0) { b.n--; b.iv = .22; const sx = b.x + b.f * 50, tx2 = clamp(P.x + rnd(-80, 80), 30, G.L - 30), ty = clamp(P.y + rnd(-26, 26), FY0, FY1); epush({ k: 'bomb', col: '#ffb3f0', x: sx, y: b.y, z: 90, tx: tx2, ty, life: .8, T: .8, d: Math.round(A * .7), t: 0, sx, sy: b.y }); sfx('arrow'); }
    if (b.tm <= 0) { b.st = 'idle'; b.tm = 1; } return;
  }
  if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.1; }
}
function hydraAI(b, dt, P, A) {
  b.f = -1;
  if (b.st === 'enter') { b.rise = Math.min(1, (b.rise || 0) + dt * .5); if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.4; } return; }
  b.rise = 1;
  if (b.st === 'idle') {
    b.y = clamp(b.y + clamp(P.y - b.y, -1, 1) * 22 * dt, FY0 + 30, FY1 - 20);
    if (b.tm <= 0) {
      b.n++; let s; if (b.n % 3 === 0) s = 'beam'; else { const o = ['bite', 'gas', 'bite', 'summon']; s = o[(Math.random() * o.length) | 0]; } if (s === 'summon' && others() > 2) s = 'bite'; b.st = s;
      if (s === 'bite') { b.tm = 1.1; b.hd = (Math.random() * 3) | 0; hpush({ k: 'zone', art: 'bite', x: clamp(P.x, 40, b.x - 60), y: clamp(P.y, FY0 + 8, FY1 - 8), r: 70, warn: .75, t: 0, d: Math.round(A * 1.1), kb: 1, end: 1.05 }); sfx('warn'); }
      if (s === 'gas') { b.tm = 1.2; for (let i = 0; i < 2 + b.ph2; i++) hpush({ k: 'gas', x: clamp(P.x + (i ? rnd(-230, 230) : 0), 50, b.x - 80), y: clamp(P.y + rnd(-20, 20), FY0 + 10, FY1 - 10), r: 90, warn: .9, dur: 3.2, t: 0, d: Math.round(A * .25), end: 4.1 }); sfx('roar'); }
      if (s === 'beam') { const n = b.ph2 ? 4 : 3, base = clamp(P.y, FY0 + 10, FY1 - 10); b.tm = .6 + n * .55 + .9; for (let i = 0; i < n; i++) { const y = i === 0 ? base : clamp(base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 40 + rnd(-6, 6), FY0 + 6, FY1 - 6); hpush({ k: 'beam', y, x0: b.x - 90, dir: -1, warn: .8 + i * .55, dur: .55, t: 0, d: Math.round(A * 1.1), end: 1.35 + i * .55, hd: i % 3 }); } sfx('warn'); }
      if (s === 'summon') { b.tm = 1; for (let i = 0; i < 2; i++) { const e = mkEnemy('clone', b.x - 170 - i * 60, clamp(b.y + rnd(-40, 40), FY0, FY1)); e.spawnT = .5; G.en.push(e); } sfx('roar'); }
    }
    return;
  }
  if (b.st === 'beam') { if (b.tm <= 0) { b.st = 'tired'; b.tm = b.ph2 ? 2 : 2.6; b.core = b.tm; tx(b.x - 80, b.y - 190, '머리들이 지쳤어요!', '#ffd166', 16); } return; }
  if (b.st === 'tired') { if (b.tm <= 0) { b.st = 'idle'; b.tm = 1; } return; }
  if (b.tm <= 0) { b.st = 'idle'; b.tm = b.ph2 ? .8 : 1.2; }
}
function echoAI(b, dt, P, A) {
  if (b.st !== 'tired') b.z = lerp(b.z, 34 + Math.sin(G.t * 2) * 8, .1);
  if (b.st === 'enter') { b.f = -1; if (b.tm <= 0) { b.st = 'idle'; b.tm = 1.2; } return; }
  if (b.st === 'idle') {
    const tx2 = clamp(P.x + 220 * (b.x > P.x ? 1 : -1), 80, G.L - 80); b.x += clamp(tx2 - b.x, -1, 1) * 80 * dt; b.y = clamp(b.y + clamp(P.y - b.y, -1, 1) * 40 * dt, FY0 + 8, FY1 - 8); b.f = P.x < b.x ? -1 : 1;
    if (b.tm <= 0) {
      b.n++; if (b.n % 4 === 0) { b.st = 'tired'; b.tm = b.ph2 ? 2 : 2.6; b.core = b.tm; tx(b.x, b.y - 180, '빈틈!', '#ffd166', 18); return; }
      const o = b.ph2 ? ['blink', 'orbs', 'rift', 'quake', 'blink', 'mirror'] : ['blink', 'orbs', 'rift', 'mirror']; let s = o[(Math.random() * o.length) | 0]; if (s === 'mirror' && others() > 2) s = 'orbs'; b.st = s;
      if (s === 'blink') { b.tm = .45; burst(b.x, b.y, 80, '#c084ff', 20, 200); sfx('magic'); }
      if (s === 'orbs') { b.tm = 1.2; const n = b.ph2 ? 7 : 5; for (let i = 0; i < n; i++) epush({ k: 'zap', col: '#e0b8ff', x: b.x + b.f * 30, y: b.y, z: b.z + 80, vx: b.f * 240, vy: (i - (n - 1) / 2) * 34, life: 2.6, d: Math.round(A * .7), t: 0 }); sfx('magic'); }
      if (s === 'rift') { b.tm = 1.8; const xs = [P.x, P.x - 150, P.x + 150]; if (b.ph2) xs.push(P.x - 300, P.x + 300); hpush({ k: 'col', xs: xs.map(v => Math.round(clamp(v, 30, G.L - 30))), warn: 1.1, dur: .7, t: 0, d: Math.round(A * 1.1), end: 1.8 }); sfx('warn'); }
      if (s === 'mirror') { b.tm = 1.1; for (let i = 0; i < 2; i++) { const e = mkEnemy('clone', clamp(P.x + (i ? 1 : -1) * 140, 30, G.L - 30), clamp(P.y + rnd(-20, 20), FY0, FY1)); e.spawnT = .5; G.en.push(e); } sfx('magic'); }
      if (s === 'quake') { b.tm = 1.6; for (let i = 0; i < 3; i++) hpush({ k: 'hole', x: Math.round(clamp(P.x + (i - 1) * 170 + rnd(-20, 20), 60, G.L - 60)), w: 120, warn: 1.1, dur: 2, t: 0, d: Math.round(A * .9), end: 3.1 }); sfx('roar'); G.shake = 6; }
    }
    return;
  }
  if (b.st === 'blink') {
    if (b.tm <= 0) { const pf = P.f || (P.x < b.x ? 1 : -1); b.x = clamp(P.x - pf * 75, 40, G.L - 40); b.y = clamp(P.y, FY0 + 8, FY1 - 8); b.f = pf; b.st = 'slash'; b.tm = .6; burst(b.x, b.y, 80, '#c084ff', 20, 200); hpush({ k: 'zone', art: 'slash', x: Math.round(b.x + b.f * 55), y: Math.round(b.y), r: 78, warn: .5, t: 0, d: Math.round(A * 1.15), kb: 1, end: .8, f: b.f }); }
    return;
  }
  if (b.st === 'tired') { b.z = lerp(b.z, 4, .1); if (b.tm <= 0) { b.st = 'idle'; b.tm = .8; } return; }
  if (b.tm <= 0) { b.st = 'idle'; b.tm = b.ph2 ? .8 : 1.1; }
}
function boss2Hit(b, px, f, h, py = G.P.y) {
  if (b.st === 'enter' || (b.t === 'spider' && b.z > 90) || (b.t === 'echo' && b.st === 'blink')) return false;
  const hy = b.t === 'hydra', cx = hy ? b.x - 70 : b.x, hw = hy ? 150 : ET[b.t].w, rx = (cx - px) * f;
  return rx > h.x0 - hw && rx < h.x1 + hw && Math.abs(b.y - py) < h.dy + (hy ? 70 : 34);
}
/* ---------- 이야기 대화 ---------- */
function talk(ch, part, then, free) {
  const lines = STORY[ch] && STORY[ch][part];
  if (!lines || SV.ch.st[ch + part]) { if (then) then(); return false; }
  sync(); SV.ch.st[ch + part] = 1; save(); G.talk = { L: lines, i: 0, t: 0, then, free: !!free }; return true;
}
function talkNext() {
  const T = G && G.talk; if (!T || T.t < .2) return; const L = T.L[T.i];
  if (L && T.t * 40 < L[1].length) { T.t = 99; return; } // 글자가 다 나오기 전이면 먼저 다 보여 줌
  T.i++; T.t = 0; sfx('pick'); if (T.i >= T.L.length) { G.talk = null; if (G.room === 0 && G.en) { let k = 0; for (const e of G.en) if (!e.dead && e.st === 'walk') e.tm = Math.max(e.tm, .6 + .4 * k++); } if (T.then) T.then(); } /* 첫 방: 대화 끝나도 한꺼번에 치지 않게 0.4초씩 엇갈림 */
}
function talkUpdate(dt) { const T = G.talk; T.t += dt; if (G.bot || ((NET.on || T.free) && T.t > 3.6) || T.t > 12) { T.t = 99; talkNext(); } }
/* ---------- 장 진행 기록 ---------- */
const DEVU = (() => { try { return !!localStorage.getItem('nr_dev'); } catch (e) { return false; } })();
function chU() { return DEVU ? CH.length : clamp(SV.ch.u, 1, CH.length); }
function chRank(ri, rk) { sync(); const k = G.ch + '_' + ri, o = 'SABC'; if (!SV.ch.r[k] || o.indexOf(rk) < o.indexOf(SV.ch.r[k])) SV.ch.r[k] = rk; save(); }

/* =================== 그리기 =================== */
const THEME = [
  { wall: ['#16183a', '#0d0e24'], stripe: '#2bd4c4', lamp: '#ffcf7a', floor: ['#1a1b38', '#08080f'], sign: '7 루멘 광장', glow: 'rgba(170,90,255,.2)' },
  { wall: ['#1a1622', '#0b0910'], stripe: '#ff5a7a', lamp: '#ff9a6b', floor: ['#17141c', '#070609'], sign: '선로 B-2', glow: 'rgba(255,60,90,.14)' },
  { wall: ['#14202e', '#0a1018'], stripe: '#ffd23f', lamp: '#bdf6ff', floor: ['#132030', '#070b10'], sign: '변전실 ⚡', glow: 'rgba(80,200,255,.18)' },
  { wall: ['#221a14', '#100c08'], stripe: '#ff9a3d', lamp: '#ffd8a0', floor: ['#1f1912', '#090705'], sign: '화물 창고 3', glow: 'rgba(255,150,60,.14)' },
  { wall: ['#220c18', '#0e050a'], stripe: '#ff2244', lamp: '#ff6a8a', floor: ['#1e0d16', '#08040a'], sign: '균열 심부', glow: 'rgba(255,40,80,.25)' },
];
function buildBg(i) {
  const T = THEME[i], k = lay.s * lay.dpr, W = 640, Hh = BGH, c = mkc(W * k, Hh * k), g = c.getContext('2d'); g.scale(k, k);
  g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, '#05060f'], [.4, T.wall[0]], [1, T.wall[1]]]); g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#07081a'; g.fillRect(0, 0, W, 54); for (let b = 0; b < 4; b++) { g.fillStyle = '#0c0d22'; g.fillRect(20 + b * 160, 0, 18, 60); }
  for (let l = 0; l < 3; l++) { const lx = 40 + l * 220; g.save(); g.shadowColor = T.lamp; g.shadowBlur = 16; g.fillStyle = l === 1 && i === 1 ? '#3a2a30' : T.lamp; g.fillRect(lx, 56, 80, 4); g.restore();
    g.fillStyle = lg(g, 0, 60, 0, Hh, [[0, T.lamp + '30'], [1, T.lamp + '00']]); g.beginPath(); g.moveTo(lx, 60); g.lineTo(lx + 80, 60); g.lineTo(lx + 130, Hh); g.lineTo(lx - 50, Hh); g.fill(); }
  g.strokeStyle = 'rgba(160,170,255,.07)'; g.lineWidth = 1;
  for (let y = 70; y < Hh; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let y = 70, r = 0; y < Hh; y += 16, r++) for (let xx = (r % 2) * 16; xx < W; xx += 32) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + 16); g.stroke(); }
  for (let n = 0; n < 40; n++) { g.fillStyle = 'rgba(0,0,0,' + rnd(.08, .2) + ')'; g.beginPath(); g.ellipse(rnd(0, W), rnd(70, Hh), rnd(10, 50), rnd(4, 20), 0, 0, TAU); g.fill(); }
  if (i < 4) bgOpen(g, T); // 벽에 큰 창을 뚫음. 먼 도시는 맨 끝에서 뒤에 깔고(기본), 창 조각만 따로 잘라 둬 매 프레임 창 안에서만 시차 0.3으로 다시 그림
  g.fillStyle = T.stripe; g.globalAlpha = .55; g.fillRect(0, 150, W, 6); g.globalAlpha = .2; g.fillRect(0, 149, W, 1); g.globalAlpha = 1;
  // 기둥
  for (let p = 0; p < 2; p++) { const px = 120 + p * 320; g.fillStyle = lg(g, px, 0, px + 34, 0, [[0, '#0b0c1e'], [.5, '#1d1f44'], [1, '#090a18']]); g.fillRect(px, 54, 34, Hh - 54); g.fillStyle = T.stripe + '55'; g.fillRect(px + 3, 160, 28, 2); }
  // 표지판
  if (i === 4) { bossArena(g, W, Hh, 'boss'); return c; }
  bgProps(g, i, T); // 가운데 소품(파이프·표지판·벤치·케이블)
  // 균열(배경)
  g.save(); g.translate(540, 110); g.fillStyle = rg(g, 0, 0, 0, 90, [[0, T.glow.replace(/[\d.]+\)$/, '.6)')], [1, 'rgba(0,0,0,0)']]); g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.fill();
  g.shadowColor = '#b46bff'; g.shadowBlur = 20; shape(g, [[0, -60], [8, -30], [2, 0], [10, 30], [0, 58], [-6, 28], [-2, 0], [-10, -30]], lg(g, 0, -60, 0, 60, [[0, '#7df9ff'], [.5, '#f1e3ff'], [1, '#c084ff']]), .3); g.restore();
  { const far = bgFar(i), kf = far.width / W, [wx, wy, ww, wh] = WIN[0], st = mkc(W * k, (wh - 8) * k), q = st.getContext('2d'); q.drawImage(far, 0, (wy + 4) * kf, far.width, (wh - 8) * kf, 0, 0, st.width, st.height); q.fillStyle = 'rgba(8,6,22,.3)'; q.fillRect(0, 0, st.width, st.height); c._far = st; // 큰 창 높이만큼의 먼 도시 띠(1:1 붙이기용, 유리 어둠 포함)
    g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(far, 0, 0, W, Hh); g.restore(); }
  return c;
}
/* ---------- 배경 깊이: 먼 실루엣(0.3배)·가운데 소품·앞 레이어(1.3배)·빛 웅덩이·먼지·비네트 (모두 미리 구워 캐시) ---------- */
const WIN = [[166, 66, 268, 72], [488, 70, 138, 68]]; // 벽 창 [x,y,w,h] (배경 640 타일 좌표)
function bgOpen(g, T) {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const [wx, wy, ww, wh] of WIN) { g.beginPath(); g.roundRect(wx, wy, ww, wh, 6); g.fill(); } g.restore(); // 완전히 뚫음(전에는 남은 채움색 α.1~.2로만 지워져 먼 층이 거의 안 보였음)
  for (const [wx, wy, ww, wh] of WIN) { g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, 6); g.clip(); g.fillStyle = 'rgba(8,6,22,.3)'; g.fillRect(wx, wy, ww, wh); g.fillStyle = 'rgba(255,255,255,.05)'; for (let m = wx - 20; m < wx + ww; m += 58) { g.beginPath(); g.moveTo(m + 30, wy); g.lineTo(m + 44, wy); g.lineTo(m + 14, wy + wh); g.lineTo(m, wy + wh); g.fill(); } g.restore(); } // 유리: 살짝 어둡게 + 비스듬한 반사 줄
  for (const [wx, wy, ww, wh] of WIN) { g.strokeStyle = '#05060f'; g.lineWidth = 7; g.beginPath(); g.roundRect(wx, wy, ww, wh, 6); g.stroke(); g.strokeStyle = T.stripe + '66'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(wx + 3, wy + 3, ww - 6, wh - 6, 4); g.stroke();
    g.fillStyle = '#05060f'; for (let m = wx + 56; m < wx + ww - 20; m += 58) g.fillRect(m, wy, 4, wh); g.fillRect(wx, wy + wh * .42, ww, 3); }
}
function bgFar(i) { // 먼 도시: 안개 그라데이션 + 빌딩·기둥 실루엣 + 불 켜진 창
  const T = THEME[i], k = lay.s * lay.dpr * .6, W = 640, Hh = BGH, c = mkc(W * k, Hh * k), g = c.getContext('2d'); g.scale(k, k); let sd = 31 + i * 17; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, '#0a0618'], [.55, T.wall[0]], [1, '#05040c']]); g.fillRect(0, 0, W, Hh);
  g.fillStyle = rg(g, 320, 150, 10, 330, [[0, T.glow.replace(/[\d.]+\)$/, '.55)')], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, Hh);
  for (const [dk, a] of [[0, .5], [1, .85]]) { let x = -10; while (x < W) { const w = 26 + R() * 50, h = (dk ? 40 : 70) + R() * (dk ? 70 : 60), y = 170 - h + dk * 10; g.fillStyle = dk ? '#07061a' : '#120f2e'; g.globalAlpha = a; g.fillRect(x, y, w, Hh - y); if (R() < .4) { g.fillRect(x + w / 2 - 1, y - 14, 2, 14); } g.globalAlpha = 1;
    if (dk) for (let wy = y + 6; wy < 160; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (R() < .18) { g.fillStyle = R() < .5 ? T.lamp + 'aa' : T.stripe + '88'; g.fillRect(wx, wy, 3, 4); }
    x += w + 2 + R() * 10; } }
  g.fillStyle = lg(g, 0, 100, 0, 180, [[0, 'rgba(10,6,24,0)'], [1, 'rgba(10,6,24,.85)']]); g.fillRect(0, 100, W, Hh - 100); // 아래쪽 안개
  g.fillStyle = lg(g, 0, 0, 0, 90, [[0, 'rgba(10,6,24,.9)'], [1, 'rgba(10,6,24,0)']]); g.fillRect(0, 0, W, 90);
  return c;
}
function bgProps(g, i, T) { // 방마다 다른 소품 5개: 파이프·케이블·표지판·벤치/상자/변압기
  const S = T.stripe, L = T.lamp, base = 224, dark = '#0b0b1c', mid = '#20223e';
  // 천장 파이프 + 받침
  g.fillStyle = lg(g, 0, 58, 0, 70, [[0, '#3a3d62'], [.5, '#1c1e36'], [1, '#0a0b18']]); g.fillRect(0, 62, 640, 8); for (let bx = 30; bx < 640; bx += 110) { g.fillStyle = '#0a0b18'; g.fillRect(bx, 58, 6, 14); }
  // 늘어진 케이블 2줄
  g.strokeStyle = '#06060e'; g.lineWidth = 2.2; for (const [a, b, d] of [[150, 470, 40], [470, 650, 26]]) { g.beginPath(); g.moveTo(a, 70); g.quadraticCurveTo((a + b) / 2, 70 + d * 2, b, 70); g.stroke(); }
  // 세로 배관(벽 왼쪽)
  g.fillStyle = lg(g, 72, 0, 84, 0, [[0, '#0b0c1e'], [.4, '#3a3d62'], [1, '#0b0c1e']]); g.fillRect(72, 70, 12, base - 70); g.fillStyle = '#0a0b18'; for (let y = 90; y < base; y += 40) g.fillRect(70, y, 16, 4);
  // 네온 표지판(방마다 색·글자 모양)
  const sx = [300, 560, 250, 360][i], sy = 168; g.save(); g.fillStyle = '#07071a'; g.beginPath(); g.roundRect(sx - 34, sy - 16, 68, 26, 4); g.fill(); g.shadowColor = S; g.shadowBlur = 10; g.strokeStyle = S; g.lineWidth = 1.6; g.beginPath(); g.roundRect(sx - 31, sy - 13, 62, 20, 3); g.stroke();
  g.fillStyle = S; g.font = '400 11px ' + FONT_K; g.textAlign = 'center'; g.fillText(['EXIT ▶', 'B-2 ◀', '⚡ 380V', 'BAY 03'][i], sx, sy + 2); g.restore(); g.fillStyle = '#07071a'; g.fillRect(sx - 1, sy - 34, 2, 18);
  // 바닥 쪽 소품
  const shade = (x0, w, h, c1) => { g.fillStyle = lg(g, 0, base - h, 0, base, [[0, c1], [1, dark]]); g.fillRect(x0, base - h, w, h); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0, base - h, w, 1.5); };
  if (i === 0) { // 광장: 부서진 벤치 + 자판기 + 화분
    g.fillStyle = mid; g.save(); g.translate(230, base - 14); g.rotate(-.08); g.fillRect(0, 0, 70, 5); g.fillRect(4, -14, 60, 4); g.fillStyle = dark; g.fillRect(6, 5, 4, 10); g.fillRect(56, 5, 4, 12); g.restore();
    shade(540, 34, 62, '#26284a'); g.fillStyle = L + '55'; g.fillRect(545, base - 56, 24, 30); g.fillStyle = S + '88'; for (let r = 0; r < 3; r++) g.fillRect(546 + r * 8, base - 22, 5, 3);
    shade(40, 22, 20, '#1d2a34'); g.fillStyle = '#1e5a48'; g.beginPath(); g.ellipse(51, base - 22, 14, 10, 0, 0, TAU); g.fill();
  } else if (i === 1) { // 선로: 신호등 + 레일 더미 + 상자
    g.fillStyle = dark; g.fillRect(250, base - 96, 6, 96); g.fillStyle = '#14142a'; g.beginPath(); g.roundRect(242, base - 120, 22, 40, 4); g.fill(); dot(g, 253, base - 110, 3.5, '#ff3355'); g.fillStyle = '#331820'; g.beginPath(); g.arc(253, base - 94, 3.5, 0, TAU); g.fill();
    for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#2a2030' : '#1a1422'; g.fillRect(420 + r * 3, base - 6 - r * 5, 120 - r * 6, 5); }
    shade(30, 40, 30, '#3a2a30'); shade(560, 30, 22, '#2e2230');
    g.fillStyle = rg(g, 253, base - 110, 0, 46, [[0, 'rgba(255,51,85,.35)'], [1, 'rgba(255,51,85,0)']]); g.fillRect(205, base - 156, 96, 92); // 신호등 붉은 번짐
    // 벤치(2인) + 쓰레기통 + 드럼통 + '열차 접근' 세움 표지 + 기둥 위 시계
    g.fillStyle = '#2a2234'; g.fillRect(300, base - 22, 64, 5); g.fillRect(302, base - 38, 60, 4); g.fillStyle = dark; g.fillRect(304, base - 17, 4, 17); g.fillRect(356, base - 17, 4, 17); g.fillRect(304, base - 38, 3, 21); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(300, base - 22, 64, 1);
    shade(378, 16, 26, '#3a3046'); g.fillStyle = '#0b0b1c'; g.fillRect(377, base - 27, 18, 3);
    g.fillStyle = lg(g, 600, 0, 624, 0, [[0, '#1a0c10'], [.45, '#6a2a34'], [1, '#14080c']]); g.fillRect(600, base - 34, 24, 34); g.fillStyle = '#14080c'; g.fillRect(600, base - 25, 24, 2); g.fillRect(600, base - 12, 24, 2); g.fillStyle = '#ffd23f'; g.fillRect(604, base - 21, 16, 5);
    g.fillStyle = dark; g.fillRect(193, base - 58, 3, 58); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(194.5, base - 82); g.lineTo(212, base - 54); g.lineTo(177, base - 54); g.closePath(); g.fill(); g.fillStyle = '#1a1206'; g.font = '700 15px ' + FONT_K; g.textAlign = 'center'; g.fillText('!', 194.5, base - 58);
    g.fillStyle = '#0b0b1c'; g.beginPath(); g.arc(457, 128, 13, 0, TAU); g.fill(); g.strokeStyle = '#ffb3c0'; g.lineWidth = 1.5; g.beginPath(); g.arc(457, 128, 11, 0, TAU); g.moveTo(457, 128); g.lineTo(457, 120); g.moveTo(457, 128); g.lineTo(463, 131); g.stroke();
    // 플랫폼 가장자리: 벽 앞 콘크리트 턱 + 노란 안전선 + 점자 블록
    g.fillStyle = '#2b2533'; g.fillRect(0, base - 12, 640, 4); g.fillStyle = '#ffd23f'; g.globalAlpha = .9; g.fillRect(0, base - 8, 640, 3); g.globalAlpha = 1; g.fillStyle = '#100c16'; g.fillRect(0, base - 5, 640, 5);
    g.fillStyle = 'rgba(255,210,63,.45)'; for (let x = 4; x < 640; x += 9) g.fillRect(x, base - 11, 3, 2);
  } else if (i === 2) { // 변전: 변압기 2대 + 노란 경고 줄
    for (const tx0 of [210, 470]) { shade(tx0, 54, 70, '#24344a'); g.fillStyle = '#0a1018'; for (let f = 0; f < 6; f++) g.fillRect(tx0 + 5 + f * 8, base - 62, 4, 40); g.fillStyle = '#ffd23f'; g.fillRect(tx0, base - 70, 54, 3); dot(g, tx0 + 46, base - 14, 2.5, '#6bff9a'); }
    for (let x = 0; x < 640; x += 16) { g.fillStyle = (x / 16) % 2 ? '#ffd23f88' : '#0a0a12'; g.fillRect(x, base - 4, 16, 4); }
    // 제어반(LED) + 케이블 드럼 + 철망 울타리 + '고압' 표지 + 천장 애자
    shade(296, 44, 78, '#1c2a3c'); g.fillStyle = '#081018'; g.fillRect(302, base - 70, 32, 22); for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { g.fillStyle = ['#6bff9a', '#ffd23f', '#ff5a7a', '#7df9ff'][(r + q) % 4]; g.fillRect(304 + q * 8, base - 44 + r * 7, 3, 3); }
    g.fillStyle = rg(g, 318, base - 59, 0, 40, [[0, 'rgba(125,249,255,.22)'], [1, 'rgba(125,249,255,0)']]); g.fillRect(278, base - 100, 80, 80);
    g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(392, base - 17, 8, 17, 0, 0, TAU); g.fill(); g.fillStyle = '#1a120a'; g.fillRect(392, base - 34, 34, 34); g.fillStyle = '#5a4026'; g.beginPath(); g.ellipse(426, base - 17, 8, 17, 0, 0, TAU); g.fill(); g.fillStyle = '#0a0a12'; g.beginPath(); g.ellipse(426, base - 17, 3, 6, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,180,210,.22)'; g.lineWidth = 1; g.beginPath(); for (let x = 548; x < 640; x += 8) { g.moveTo(x, base - 64); g.lineTo(x + 20, base); g.moveTo(x + 20, base - 64); g.lineTo(x, base); } g.stroke(); g.fillStyle = '#1c2a3c'; g.fillRect(546, base - 66, 94, 3); g.fillRect(546, base - 66, 3, 66);
    g.fillStyle = '#ffd23f'; g.fillRect(140, base - 64, 28, 20); g.fillStyle = '#1a1206'; g.font = '700 10px ' + FONT_K; g.textAlign = 'center'; g.fillText('고압', 154, base - 50);
    for (const ix of [200, 420, 600]) { g.fillStyle = '#c8d8e8'; for (let k = 0; k < 3; k++) g.fillRect(ix - 4 + k, 70 + k * 5, 8 - k * 2, 3); }
  } else { // 화물: 쌓인 상자 + 드럼통 + 팔레트
    for (const [cx0, cw, ch] of [[200, 46, 40], [246, 40, 32], [214, 34, 28]]) shade(cx0, cw, ch, '#4a3a26'); g.fillStyle = '#4a3a26'; g.fillRect(214, base - 68, 34, 28); g.strokeStyle = '#1a120a'; g.lineWidth = 1.5; g.strokeRect(214, base - 68, 34, 28);
    for (const bx of [480, 506]) { g.fillStyle = lg(g, bx, 0, bx + 22, 0, [[0, '#2a1a0c'], [.4, '#8a4a1c'], [1, '#1a1008']]); g.fillRect(bx, base - 34, 22, 34); g.fillStyle = '#1a1008'; g.fillRect(bx, base - 24, 22, 2); g.fillRect(bx, base - 12, 22, 2); }
    g.fillStyle = '#2a2014'; g.fillRect(560, base - 8, 60, 8);
  }
}
let FRONT = null, VIG = null, POOL = {}; const HUEF = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
// 같은 적 마리별 변형(색조·밝기·덧칠): (그림 프레임, 변형) 조합마다 처음 한 번만 오프스크린에 구워 캐시 — 매 프레임 g.filter 금지(폰 성능)
const EVAR = [null, { f: 'hue-rotate(-24deg) saturate(1.2) brightness(1.06)', tint: 'rgba(120,200,255,.13)' }, { f: 'hue-rotate(22deg) saturate(.85) brightness(.9)', tint: 'rgba(255,170,90,.14)' }];
function varSp(sp, v) { if (!sp || !EVAR[v]) return sp; const m = sp._vr || (sp._vr = {}); if (m[v]) return m[v]; const V = EVAR[v], c = mkc(sp.c.width, sp.c.height), q = c.getContext('2d');
  if (HUEF) { q.filter = V.f; q.drawImage(sp.c, 0, 0); q.filter = 'none'; } else q.drawImage(sp.c, 0, 0);
  q.globalCompositeOperation = 'source-atop'; q.fillStyle = V.tint; q.fillRect(0, 0, c.width, c.height); return (m[v] = Object.assign({}, sp, { c })); }
function frontLayer(kind) { // 앞 레이어: 화면 아래 20%만, 검정 .85 — 기둥 밑동·전선·잔해 (1.3배 시차)
  const k = lay.s * lay.dpr, W = 1100, Hh = 76; if (FRONT && FRONT.k === k && FRONT.kd === kind) return FRONT.c; const c = mkc(W * k, Hh * k), g = c.getContext('2d'); g.scale(k, k); g.globalAlpha = .62; g.fillStyle = '#020108';
  for (const px of [120, 690]) { g.beginPath(); g.moveTo(px - 30, Hh); g.lineTo(px - 22, 18); g.lineTo(px + 22, 18); g.lineTo(px + 30, Hh); g.fill(); g.fillRect(px - 28, 12, 56, 8); }
  for (const [rx, rw] of [[330, 90], [900, 120]]) { g.beginPath(); g.moveTo(rx, Hh); for (let j = 0; j <= 6; j++) g.lineTo(rx + j * rw / 6, Hh - 10 - ((j * 7) % 5) * 4 - (j % 2) * 6); g.lineTo(rx + rw, Hh); g.fill(); }
  g.strokeStyle = '#020108'; g.lineWidth = 5; g.beginPath(); g.moveTo(150, 40); g.bezierCurveTo(260, Hh + 10, 520, Hh - 8, 690, 40); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(690, 50); g.quadraticCurveTo(820, Hh + 6, 1100, 52); g.stroke();
  g.globalAlpha = .32; g.strokeStyle = '#7df9ff'; g.lineWidth = 1; for (const px of [120, 690]) { g.beginPath(); g.moveTo(px + 21, 20); g.lineTo(px + 28, Hh); g.stroke(); } // 기둥 모서리 림라이트
  if (kind === 'server') { g.globalAlpha = .66; g.strokeStyle = '#020108'; g.lineCap = 'round'; // r7: 3장 앞쪽 — 바닥에 늘어진 굵은 케이블 실루엣(고리·이음 상자)
    g.lineWidth = 7; g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(90, 30, 170, Hh + 14, 300, 52); g.bezierCurveTo(380, 28, 470, Hh + 8, 560, 60); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(560, 62); g.bezierCurveTo(660, 34, 760, Hh + 12, 860, 50); g.bezierCurveTo(940, 30, 1020, Hh + 6, 1100, 58); g.stroke();
    g.lineWidth = 4; for (const [ex, ey, er] of [[470, 56, 20], [476, 60, 15], [1000, 58, 18]]) { g.beginPath(); g.ellipse(ex, ey, er, er * .42, 0, 0, TAU); g.stroke(); }
    g.fillStyle = '#020108'; for (const bx of [286, 846]) { g.beginPath(); g.roundRect(bx, 44, 30, 16, 3); g.fill(); }
    g.globalAlpha = .3; g.fillStyle = '#4fd8ff'; for (const bx of [286, 846]) g.fillRect(bx + 5, 49, 5, 2); }
  FRONT = { k, c, kd: kind }; return c;
}
function opq(src) { const c = mkc(src.width, src.height), q = c.getContext('2d', { alpha: false }); q.fillStyle = '#05040c'; q.fillRect(0, 0, c.width, c.height); q.drawImage(src, 0, 0); return c; } // 배경 타일은 불투명 캔버스로 옮겨 둠(매 프레임 블렌딩 비용 ↓)
function poolTex(col) { // 빛 웅덩이(바닥 타원) + 바닥 반사 줄
  if (POOL[col]) return POOL[col]; const p = mkc(128, 48), g = p.getContext('2d'); g.fillStyle = rg(g, 64, 24, 0, 64, [[0, col], [.45, col + '66'], [1, col + '00']]); g.setTransform(1, 0, 0, .375, 0, 15); g.beginPath(); g.arc(64, 24, 64, 0, TAU); g.fill();
  const r = mkc(16, 128), q = r.getContext('2d'); q.fillStyle = lg(q, 0, 0, 0, 128, [[0, col], [1, col + '00']]); q.fillRect(0, 0, 16, 128); q.globalCompositeOperation = 'destination-in'; q.fillStyle = lg(q, 0, 0, 16, 0, [[0, 'rgba(0,0,0,0)'], [.5, '#000'], [1, 'rgba(0,0,0,0)']]); q.fillRect(0, 0, 16, 128);
  return (POOL[col] = { p, r }); }
const FTH = 176; // 바닥 타일 높이(FY0-12 ~ 화면 아래 + 흔들림 여유)
function floorTile(T, deep, room, bg, kind) { // 바닥 한 장(640 폭, 배경과 같은 시차 0.55): 세로 그라데이션 + 네온 띠 + 조명 빛 웅덩이·반사(lighter는 여기서 한 번만)
  const k = lay.s * lay.dpr, W = 640, c = mkc(W * k, FTH * k), g = c.getContext('2d', { alpha: false }); g.scale(k, k); // 불투명 캔버스: 폰에서 붙이기(블렌딩 없음)가 훨씬 빠름
  g.fillStyle = lg(g, 0, 0, 0, VH - FY0 + 12, [[0, T.floor[0]], [1, T.floor[1]]]); g.fillRect(0, 0, W, FTH);
  g.fillStyle = rg(g, 320, 62, 0, 456, [[0, T.glow], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, FTH); // 바닥 가운데 빛(타일에 구움)
  g.fillStyle = T.stripe; g.globalAlpha = .7; g.fillRect(0, 0, W, 3); g.globalAlpha = 1;
  if (deep) { const lamp = hexA(T.lamp), P = poolTex(lamp), S = poolTex(hexA(T.stripe)); g.globalCompositeOperation = 'lighter';
    for (const o of [-640, 0, 640]) { for (let l = 0; l < 3; l++) { const lx = o + 80 + l * 220; g.globalAlpha = .18; g.drawImage(P.p, lx - 150, 34, 300, 112); g.globalAlpha = .1; g.drawImage(P.r, lx - 16, 2, 32, 120); }
      for (const sx of [100, 330, 560]) { g.globalAlpha = .12; g.drawImage(S.r, o + sx - 10, 2, 20, 90); } }
    if (room === 1) { g.globalAlpha = 1; for (const ry of [38, 50, 96, 112]) { g.fillStyle = lg(g, 0, ry - 2, 0, ry + 2, [[0, 'rgba(255,170,190,0)'], [.5, 'rgba(255,190,205,.12)'], [1, 'rgba(255,170,190,0)']]); g.fillRect(0, ry - 2, W, 4); } } // 선로: 바닥 레일 반사 줄
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  if (bg) { const rh = 78, sh = Math.round(rh * 1.25 * k), t = mkc(W * k, rh * k), q = t.getContext('2d'); q.translate(0, rh * k); q.scale(1, -1); q.drawImage(bg, 0, bg.height - Math.round(12 * k) - sh, bg.width, sh, 0, 0, W * k, rh * k); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.fillStyle = lg(q, 0, 0, 0, rh * k, [[0, 'rgba(0,0,0,1)'], [.5, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); q.fillRect(0, 0, W * k, rh * k);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(t, 0, 3, W, rh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } // 바닥 반사: 벽·네온을 세로로 뒤집어 아래로 흐려지게(타일에 한 번 구움)
  if (kind === 'server') { g.globalCompositeOperation = 'lighter'; // r7: 3장 바닥 — 선반 불빛이 세로로 비친 줄 + 젖은 바닥 윤기(타일에 한 번 구움)
    for (const [rx, col, a] of [[24, '#4fd8ff', .14], [46, '#6bff9a', .1], [104, '#4fd8ff', .12], [128, '#ffd166', .08], [304, '#9fd8ee', .1], [424, '#4fd8ff', .14], [448, '#6bff9a', .09], [584, '#4fd8ff', .12], [606, '#ffd166', .08]]) { g.globalAlpha = a; g.drawImage(poolTex(col).r, rx - 9, 2, 18, 120); }
    g.globalAlpha = 1; g.fillStyle = lg(g, 0, 3, 0, 34, [[0, 'rgba(79,216,255,.13)'], [1, 'rgba(79,216,255,0)']]); g.fillRect(0, 3, W, 31);
    for (const ry of [58, 104]) { g.fillStyle = lg(g, 0, ry - 3, 0, ry + 3, [[0, 'rgba(120,220,255,0)'], [.5, 'rgba(120,220,255,.07)'], [1, 'rgba(120,220,255,0)']]); g.fillRect(0, ry - 3, W, 6); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 0; x < W; x += 160) g.fillRect(x, 3, 2, FTH); } // 바닥판 이음매
  if (room === 1) { g.fillStyle = 'rgba(0,0,0,.28)'; for (const ry of [40, 98]) { g.fillRect(0, ry, W, 10); for (let x = 6; x < W; x += 28) g.fillRect(x, ry - 3, 12, 16); } g.fillStyle = 'rgba(190,180,210,.16)'; for (const ry of [40, 49, 98, 107]) g.fillRect(0, ry, W, 1.2); } // 선로 바닥: 침목 그림자 + 레일 윗면
  return c;
}
function drawDust(g, T, px, cy) { // 빛 원뿔 속 떠다니는 먼지만 매 프레임(작은 점)
  const lamp = hexA(T.lamp); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lamp;
  for (let i = -1; i < VW / 640 + 1; i++) for (let l = 0; l < 3; l++) { const lx = px + i * 640 + 80 + l * 220; if (lx < -160 || lx > VW + 160) continue;
    for (let d = 0; d < 7; d++) { const u = ((G.t * (.05 + d * .011) + d * .37 + l * .21) % 1), dx = Math.sin(G.t * .7 + d * 2.1 + l) * (14 + u * 46), dy = 30 + u * 150 + cy; g.globalAlpha = .55 * Math.sin(u * Math.PI); g.fillRect(lx + dx, dy, 1.6, 1.6); } }
  g.restore();
}
function draw() {
  const g = x; g.setTransform(lay.dpr * lay.s, 0, 0, lay.dpr * lay.s, lay.ox * lay.dpr, lay.oy * lay.dpr); g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip(); g.imageSmoothingEnabled = true;
  if (!G) { g.fillStyle = '#07061a'; g.fillRect(0, 0, VW, VH); g.restore(); return; }
  const sh = G.shake > .3 ? G.shake : 0, cx = G.camX + rnd(-sh, sh) - (G.kick || 0), cy = rnd(-sh, sh) * .6;
  const T = G.ch ? CH[G.ch].th : (THEME[G.room] || THEME[0]), bk = G.ch * 5 + G.room;
  const ko = G.mode === 'dying' ? clamp(1 - G.deadT / DEAD_T, 0, 1) : 0; g.save(); // 쓰러짐: 캐릭터 쪽으로 살짝 확대
  if (ko > 0) { const z = 1 + .28 * Math.min(1, ko * 4), fx = clamp(G.P.x - G.camX, 60, VW - 60), fy = G.P.y - G.P.z - 50; g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy); }
  // 배경(시차)
  if (!BG[bk] || BG.k !== lay.s * lay.dpr) { if (BG.k !== lay.s * lay.dpr) BG = { k: lay.s * lay.dpr }; const raw = G.ch ? buildBg2(G.ch, G.room) : buildBg(G.room); BG[bk] = opq(raw); BG[bk]._far = raw._far; }
  const bg = BG[bk], px = -(cx * .55) % 640, deep = !G.ch && G.room < 4;
  for (let i = -1; i < VW / 640 + 1; i++) g.drawImage(bg, px + i * 640, cy - (BGH - FY0), 640, BGH);
  if (bg._far) { const far = bg._far, kf = far.width / 640, [wx, wy, ww, wh] = WIN[0], y0 = cy - (BGH - FY0) + wy, fo = cx * .3, fw = ww - 8, fh = wh - 8; // 먼 층(시차 0.3): 큰 창 안쪽만 다시 그리고 창살·늘어진 전선을 덧그림 — 타일당 작은 붙이기 1~2번
    for (let i = -1; i < VW / 640 + 1; i++) { const tx0 = px + i * 640, sx = tx0 + wx + 4; if (sx > VW || sx + fw < 0) continue; const u0 = (((sx + fo) % 640) + 640) % 640, a = Math.min(fw, 640 - u0);
      g.drawImage(far, u0 * kf, 0, a * kf, far.height, sx, y0 + 4, a, fh); if (a < fw) g.drawImage(far, 0, 0, (fw - a) * kf, far.height, sx + a, y0 + 4, fw - a, fh);
      g.fillStyle = '#05060f'; for (let m = wx + 56; m < wx + ww - 20; m += 58) g.fillRect(tx0 + m, y0 + 4, 4, fh); g.fillRect(sx, y0 + wh * .42, fw, 3);
      g.strokeStyle = '#06060e'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tx0 + 150, y0 - wy + 70); g.quadraticCurveTo(tx0 + 310, y0 - wy + 150, tx0 + 470, y0 - wy + 70); g.stroke(); } }
  if (G.R && G.R.boss) bossAmb(g, G.R.boss === 1 ? 'boss' : G.R.boss, cy);
  { const fk = 'fl' + bk; if (!BG[fk]) BG[fk] = floorTile(T, deep, G.ch ? -1 : G.room, bg, G.ch ? CH[G.ch].bg : ''); for (let i = -1; i < VW / 640 + 1; i++) g.drawImage(BG[fk], px + i * 640, FY0 - 12 + cy, 640, FTH); } // 바닥: 그라데이션·네온 띠·빛 웅덩이·반사를 방 들어갈 때 한 번 구운 타일(시차 0.55)
  g.strokeStyle = 'rgba(160,170,255,.07)'; g.lineWidth = 1; const off = -cx % 60;
  for (let i = -2; i < VW / 60 + 3; i++) { const lx = off + i * 60; g.beginPath(); g.moveTo(lx, FY0 - 9 + cy); g.lineTo(lx + (lx - VW / 2) * .5, VH); g.stroke(); }
  for (const yy of [FY0 + 14, FY0 + 38, FY0 + 66, FY0 + 98, FY0 + 134]) { g.beginPath(); g.moveTo(0, yy + cy); g.lineTo(VW, yy + cy); g.stroke(); }
  if (deep) drawDust(g, T, px, cy);
  g.save(); g.translate(-cx, cy);
  for (const [ex0, d] of [[G.L + 4, 1], [-4, -1]]) { const sx = ex0 - cx; if (d > 0 ? sx > VW : sx < 0) continue; g.fillStyle = 'rgba(3,2,10,.55)'; g.fillRect(d > 0 ? ex0 : ex0 - 600, FY0 - 12, 600, VH); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(3,2,10,' + (.3 - i * .07) + ')'; g.fillRect(d > 0 ? ex0 - (i + 1) * 5 : ex0 + i * 5, FY0 - 12, 5, VH); } g.fillStyle = 'rgba(255,210,63,.24)'; for (let yy = FY0 - 10; yy < VH; yy += 18) g.fillRect(ex0 - (d > 0 ? 0 : 3), yy, 3, 10); } // 방 끝 너머: 어둡게 + 벽 그림자(방 안쪽 20px) + 옅은 점선(r5: .55→.24, 시험용 표시처럼 안 보이게)(폰 카메라가 방 끝 너머를 비출 때)
  // 위험 표시
  for (const h of G.haz) {
    if (h.k === 'train') { if (h.t < h.warn) { g.fillStyle = 'rgba(255,40,70,' + (.12 + .12 * Math.sin(h.t * 30)) + ')'; g.fillRect(cx - 20, h.y - 16, VW + 40, 32); g.strokeStyle = 'rgba(255,60,90,.8)'; g.setLineDash([8, 6]); g.strokeRect(cx - 20, h.y - 16, VW + 40, 32); g.setLineDash([]); }
      else { const u = (h.t - h.warn) / .5, tx0 = h.dir > 0 ? cx - 600 + u * (VW + 1200) : cx + VW + 600 - u * (VW + 1200); g.save(); g.globalAlpha = .85; g.fillStyle = lg(g, tx0 - 300, 0, tx0 + 300, 0, [[0, 'rgba(255,60,90,0)'], [.5, 'rgba(255,220,230,.95)'], [1, 'rgba(255,60,90,0)']]); g.fillRect(tx0 - 300, h.y - 60, 600, 62); g.restore(); } }
    if (h.k === 'volt') for (const vx of h.xs) { const on = h.t > h.warn, u = Math.min(1, h.t / h.warn), top = FY0 - 4, bot = FY1 + 6, sk = (vx - cx - VW / 2) * .12; // 바닥에 깔린 띠(맞는 범위 = 앞뒤 전체 x±44 그대로), 경고 동안 채움 .1→.45, 터지기 0.2초 전 테두리 번쩍
      const quad = (w) => { g.beginPath(); g.moveTo(vx - w + sk * .2, top); g.lineTo(vx + w + sk * .2, top); g.lineTo(vx + w + sk, bot); g.lineTo(vx - w + sk, bot); g.closePath(); };
      g.save(); quad(44); g.fillStyle = on ? 'rgba(24,40,58,.88)' : 'rgba(18,20,34,.86)'; g.fill(); // 어두운 금속판(전기가 흐르면 푸르게)
      { const fl = !on && h.warn - h.t < .2 && Math.floor(h.t * 30) % 2 === 0; quad(42); g.lineWidth = fl ? 4 : 3; g.setLineDash(fl ? [] : [9, 9]); g.strokeStyle = fl ? '#ffffff' : on ? '#ffe680' : '#ffd23f'; g.stroke(); g.setLineDash([]); } // 노란 테두리 줄무늬(어두운 판 위라 노랑·검정으로 읽힘)
      if (!on) { quad(44 * u); g.fillStyle = 'rgba(255,220,110,' + (.06 + .16 * u) + ')'; g.fill();
        g.font = '400 22px ' + FONT_K; g.textAlign = 'center'; g.fillStyle = '#fff3a0'; g.shadowColor = '#ffb000'; g.shadowBlur = 10; g.fillText('⚡', vx + sk * .2, FY0 - 8 - Math.abs(Math.sin(h.t * 9)) * 4); }
      else { let sd = (Math.floor(G.t / .08) * 7919 + Math.round(vx) * 31) % 2147483647 || 1; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; g.lineJoin = 'round'; g.lineCap = 'round'; // 번개 2겹(굵은 청백 α.4 + 가는 흰색): 0.08초마다 다시 뽑음
        for (let z = 0; z < 2; z++) { g.beginPath(); let yy = top + 2; g.moveTo(vx + sk * .2 + (R() - .5) * 50, yy); while (yy < bot - 6) { yy += 12 + R() * 8; g.lineTo(vx + sk * (.2 + .8 * (yy - top) / (bot - top)) + (R() - .5) * 64, Math.min(bot - 2, yy)); }
          g.strokeStyle = 'rgba(150,220,255,.4)'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.stroke(); } }
      g.restore(); }
  }
  for (const h of G.haz) drawHaz2(g, h, cx);
  if (G.boss && G.boss.st === 'charge' && G.boss.tm > 0) { const b = G.boss, al = .15 + .15 * Math.sin(G.t * 30); g.fillStyle = lg(g, 0, b.lane - 30, 0, b.lane + 30, [[0, 'rgba(255,40,70,0)'], [.5, 'rgba(255,40,70,' + (al + .1) + ')'], [1, 'rgba(255,40,70,0)']]); g.fillRect(cx - 20, b.lane - 30, VW + 40, 60); g.fillStyle = 'rgba(255,200,210,' + (al + .3) + ')'; for (let ax = cx + ((G.t * 300) % 80) - 40; ax < cx + VW + 40; ax += 80) { g.beginPath(); g.moveTo(ax, b.lane - 8); g.lineTo(ax + 12, b.lane); g.lineTo(ax, b.lane + 8); g.fill(); } }
  if (G.boss && G.boss.st === 'laser') for (const lx of G.boss.cols) { const on = G.boss.tm < 1.1 && G.boss.tm > .4; if (!on) { g.fillStyle = lg(g, lx - 26, 0, lx + 26, 0, [[0, 'rgba(255,40,70,0)'], [.5, 'rgba(255,40,70,' + (.18 + .12 * Math.sin(G.t * 26)) + ')'], [1, 'rgba(255,40,70,0)']]); g.fillRect(lx - 26, 0, 52, VH); g.strokeStyle = 'rgba(255,90,120,.6)'; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, VH); g.stroke(); g.setLineDash([]); } else { g.save(); g.globalCompositeOperation = 'lighter'; const w = 30 + Math.sin(G.t * 60) * 4; g.fillStyle = lg(g, lx - w, 0, lx + w, 0, [[0, 'rgba(255,40,90,0)'], [.3, 'rgba(255,60,110,.55)'], [.5, 'rgba(255,245,250,1)'], [.7, 'rgba(255,60,110,.55)'], [1, 'rgba(255,40,90,0)']]); g.fillRect(lx - w, 0, w * 2, VH); g.restore(); glw(g, lx, (FY0 + FY1) / 2, 60, '#ff3d6a', .8); for (let i = 0; i < 3; i++) glw(g, lx + rnd(-20, 20), rnd(FY0, FY1), 6, '#ffd0dc', 1); } }
  for (const q of G.ep) if (q.k === 'bomb') { const v = 1 - q.life / q.T; g.fillStyle = rg(g, q.tx, q.ty, 0, 46, [[0, 'rgba(255,90,60,' + (.1 + v * .35) + ')'], [1, 'rgba(255,90,60,0)']]); g.beginPath(); g.ellipse(q.tx, q.ty, 46, 14, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,170,140,.9)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(q.tx, q.ty, 40 * v + 6, 12 * (v * .8 + .2), 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,90,60,.5)'; g.beginPath(); g.ellipse(q.tx, q.ty, 46, 14, 0, 0, TAU); g.stroke(); }
  if (G.P.act && G.P.act.isUlt) ultCircle(g, G.P);
  // 깊이 순서대로
  const L = []; for (const e of G.en) if (!e.dead) L.push(e); L.push(G.P); for (const q of peerShadows()) L.push(q); if (G.pet) L.push(G.pet); for (const t of G.totems) L.push({ totem: t, y: t.y }); for (const q of G.it) L.push({ item: q, y: q.y });
  L.sort((a, b) => (isB(a) ? -1e4 : a.y) - (isB(b) ? -1e4 : b.y)); // 보스는 늘 뒤(캐릭터가 몸에 묻히지 않게)
  for (const o of L) { g.fillStyle = 'rgba(0,0,0,.5)'; const sw = o === G.P || o.peer ? 26 : o.t === 'boss' ? 90 : isB(o) ? ET[o.t].w : o.w || 12; if (!o.item && !o.totem) { g.beginPath(); g.ellipse(o.x, o.y, sw * (1 - Math.min(.5, (o.z || 0) / 300)), 6, 0, 0, TAU); g.fill(); if (o._rs) { const sp = o._rs, ch = sp.c.height; g.save(); g.globalAlpha = .14; g.translate(o.x, o.y + 3 + (o.z || 0) * .5); g.scale(o.f * o._rc, -o._rc * .6); g.drawImage(sp.c, 0, ch * .5, sp.c.width, ch * .5, -sp.ox, -sp.oy + sp.h * .5, sp.w, sp.h * .5); g.restore(); } } } // 접지 그림자 + 바닥에 비친 모습(뒤집어 α.13)
  for (const o of L) { if (o === G.P) drawP(g); else if (o.peer) drawPeer(g, o.peer); else if (o === G.pet) drawPet(g, o); else if (o.item) drawItem(g, o.item); else if (o.totem) drawTotem(g, o.totem); else if (isB(o)) drawBoss(g, o); else drawE(g, o); }
  drawRevive(g);
  for (const p of G.pr) drawProj(g, p);
  for (const q of G.ep) { const yy = q.y - q.z; if (q.k === 'zap') { glw(g, q.x, yy, 18, q.col || '#4fd8ff', .9); glw(g, q.x, yy, 6, '#ffffff', 1); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#bff8ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x, yy); for (let i = 1; i < 4; i++) g.lineTo(q.x + rnd(-6, 6), yy - i * 7); g.stroke(); g.restore(); } if (q.k === 'bomb') { glw(g, q.x, yy, 22, q.col || '#ff8a3d', .9); g.fillStyle = '#3a2a2a'; g.beginPath(); g.arc(q.x, yy, 6, 0, TAU); g.fill(); glw(g, q.x + 3, yy - 6, 6 + Math.random() * 3, '#ffd08a', 1); } }
  drawFx(g);
  for (const t of G.tx) { const sc = t.t < .08 ? 1 + (1 - t.t / .08) * .3 : 1, hw = (t.w || 40) / 2; g.save(); g.globalAlpha = t.t > .6 ? 1 - (t.t - .6) / .3 : 1; g.font = '400 ' + t.sz + 'px ' + FONT_K; // 자리는 txFit 이 정함: 톡 튀어 오른 뒤 제자리(겹침 0)
    const lx = t.crit ? -17 : 0; g.translate(clamp(t.x, G.camX + hw, Math.max(G.camX + hw, G.camX + VW - hw - (touch.on && t.y > 170 ? 225 : 0))), t.y + 8 * Math.max(0, 1 - t.t / .1) - Math.min(.6, t.t) * 4 - (t.t > .7 ? Math.min(1, (t.t - .7) / .2) * 14 : 0)); /* 사라지는 마지막 0.2초엔 14px 더 올라가 새 숫자와 안 섞임 */ g.scale(sc, sc); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(6,3,14,.92)'; g.strokeText(t.s, lx, 0); g.fillStyle = t.col; g.fillText(t.s, lx, 0); // 어두운 외곽선 3px
    if (t.crit) { const nw = (t.w - 42) / 2; g.font = '400 11px ' + FONT_K; g.textAlign = 'left'; g.lineWidth = 4; g.strokeText('치명타', lx + nw + 2, 1); g.fillStyle = '#ff5e7e'; g.fillText('치명타', lx + nw + 2, 1); } g.restore(); } // 치명타: 숫자 오른쪽 아래 고정
  { const fl = frontLayer(G.ch ? CH[G.ch].bg : ''), fp = -(cx * 1.3) % 1100; g.save(); g.translate(cx, 0); for (let i = -1; i < VW / 1100 + 1; i++) g.drawImage(fl, fp + i * 1100, VH - 62 + cy * .3, 1100, 76); g.restore(); } // 앞 레이어(1.3배) — r4: 14px 내리고 옅게(발·기술 단추를 가리지 않게)
  if (G.gate && G.room < ROOMS.length - 1) { const ax = Math.min(G.L - 60, G.camX + VW - (touch.on ? 250 : 64)), pulse = Math.sin(G.t * 6) * 6; g.save(); g.shadowColor = '#7df9ff'; g.shadowBlur = 16; g.fillStyle = '#7df9ff'; g.font = '400 26px ' + FONT_K; g.textAlign = 'center'; g.fillText('GO ▶', ax + pulse, FY0 - 58); g.restore(); }
  g.restore();
  g.restore(); // 확대 끝
  // 화면 효과
  if (G.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(.6, G.flash) + ')'; g.fillRect(0, 0, VW, VH); if (G.flashC) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.5, G.flash); g.fillStyle = rg(g, VW / 2, VH / 2, 0, VW * .7, [[0, hexA(G.flashC) + '00'], [1, hexA(G.flashC)]]); g.fillRect(0, 0, VW, VH); g.restore(); } }
  if (G.redT > 0) { g.fillStyle = rg(g, VW / 2, VH / 2, VH * .3, VW * .7, [[0, 'rgba(255,0,40,0)'], [1, 'rgba(255,0,40,' + G.redT + ')']]); g.fillRect(0, 0, VW, VH); }
  if (G.bossCut && G.boss && !G.talk) bossCut(g, G.bossCut.t, G.boss);
  if (G.ultCut) ultCut(g, G.ultCut.t); else if (G.ultFx > 0) { g.fillStyle = 'rgba(0,0,0,' + G.ultFx * .3 + ')'; g.fillRect(0, 0, VW, VH); }
  if (!VIG || VIG.w !== VW) VIG = { w: VW, gr: rg(g, VW / 2, VH / 2, VH * .42, VW * .72, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.62)']]) }; g.fillStyle = VIG.gr; g.fillRect(0, 0, VW, VH); // 비네트: 그라데이션 객체만 캐시(큰 그림 확대 붙이기는 폰에서 더 느림)
  if (ko > 0) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = Math.min(1, ko * 3); g.fillStyle = '#808080'; g.fillRect(0, 0, VW, VH); g.restore(); }
  hud(g); drawTalk(g); if (G.ending) drawEnding(g);
  if (G.mode === 'dying') { const u = ko, sc = u < .08 ? 2.2 - u / .08 * 1.2 : 1; g.save(); g.translate(VW / 2, VH * .42); g.scale(sc, sc); g.rotate(-.06); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 400 64px ' + FONT_K; g.lineWidth = 8; g.strokeStyle = '#1a0610'; g.strokeText('K.O.', 0, 0); g.shadowColor = '#ff2a55'; g.shadowBlur = 24; g.fillStyle = '#ff5e7e'; g.fillText('K.O.', 0, 0); g.restore(); if (u > .82) { g.fillStyle = 'rgba(4,3,12,' + Math.min(.85, (u - .82) / .18) + ')'; g.fillRect(0, 0, VW, VH); } } // 쓰러짐 연출
  if (G.fade > 0) { g.fillStyle = 'rgba(4,3,12,' + G.fade + ')'; g.fillRect(0, 0, VW, VH); }
  if (paused || G.cnt > 0) { g.fillStyle = 'rgba(4,3,12,' + (paused ? .9 : .5) + ')'; g.fillRect(0, 0, VW, VH); g.fillStyle = '#fff'; g.font = '400 28px ' + FONT_K; g.textAlign = 'center'; g.fillText(paused ? '일시정지' : String(Math.ceil(G.cnt)), VW / 2, VH / 2); if (paused) { g.font = '400 13px ' + FONT_K; g.fillStyle = '#cfc8ff'; g.fillText(G.autoP ? '화면을 누르면 다시 시작해요' : 'Ⅱ 버튼을 누르면 다시 시작해요', VW / 2, VH / 2 + 30); } }
  g.restore();
}
function pFrame() {
  const P = G.P, A_ = P.act;
  if (G.mode === 'dying' || P.down > 0 || P.ghost) return P.z > 0 ? 'hurt' : 'hurt';
  const S = SPR.p, has = n => S[n] ? n : null; // 사이 프레임이 없으면(코드 그림) 기본 자세로
  if (P.hurt > 0) return P.hurt < .12 && has('hurt2') || 'hurt'; if (P.dashing > 0) return Math.floor(G.t * 16) % 2 && has('dash2') || 'dash';
  if (A_) { const d = A_.def;
    if (A_.isUlt && A_.t < d.at) return (A_.t < d.at * .45 && has(d.a + '_p')) || d.a;
    if (d.a === 'spin' && d.b === 'spin') return ['spin_p', 'spin', 'spin_f'].map(has)[Math.floor(A_.t * 16) % 3] || 'spin';
    if (A_.t < d.at) return (A_.t < d.at * .5 && has(d.a + '_p')) || d.a; // 준비: 앞 → 자세
    const v = (A_.t - d.at) / Math.max(.05, d.t - d.at); return (v > .4 && has(d.b + '_f')) || d.b; } // 휘두름: 자세 → 뒤따름
  if (P.z > 0) return P.vz > 0 ? 'jump' : 'fall';
  if (P.run > 0) { if (S.run7) return 'run' + [0, 4, 1, 5, 2, 6, 3, 7][Math.floor(P.run * 20) % 8]; return 'run' + (Math.floor(P.run * 10) % 4); }
  if (S.idle3) return ['idle', 'idle1', 'idle2', 'idle3'][Math.floor(G.t * 3.2) % 4];
  return Math.floor(G.t * 1.6) % 2 ? 'idle2' : 'idle';
}
function drawP(g) {
  const P = G.P, se = skEq(G.cls), sp = skinSp(SPR.p[pFrame()], se.c); let rot = 0;
  if (se.t) drawTrail(g, se.t); if (se.a && !P.ghost) skinAura(g, P.x, P.y, se.a, CS); if (P.down > 0 && P.z <= 0) rot = -P.f * 1.2;
  if (P.ghost) { g.globalAlpha = .35; rot = -P.f * 1.2; } else if (P.inv > 0 && P.hurt <= 0 && !(P.act && P.act.isUlt) && Math.floor(G.t * 20) % 2) g.globalAlpha = .55;
  if (P.dashing > 0) { g.save(); g.globalAlpha = .25; put(g, sp, P.x - P.f * 24, P.y - P.z, P.f, .5 * CS, 0); put(g, sp, P.x - P.f * 48, P.y - P.z, P.f, .5 * CS, 0); g.restore(); }
  P._rs = rot ? null : sp; P._rc = .5 * CS; put(g, sp, P.x, P.y - P.z, P.f, .5 * CS, 0, rot); g.globalAlpha = 1;
}
function drawE(g, e) {
  if (e.spawnT > 0) { g.save(); g.globalAlpha = 1 - e.spawnT / .4; g.fillStyle = rg(g, e.x, e.y - 40, 0, 50, [[0, 'rgba(190,120,255,.8)'], [1, 'rgba(190,120,255,0)']]); g.beginPath(); g.arc(e.x, e.y - 40, 50, 0, TAU); g.fill(); g.restore(); if (e.spawnT > .2) return; }
  if (e.crate) { const cs = ATL.props ? ATL.props.crate[0] : SPR.crate; put(g, cs, e.x + (e.fl > 0 ? rnd(-2, 2) : 0), e.y, 1, ATL.props ? .62 : .5, e.fl > 0 ? e.fl * 8 : 0); return; }
  if (e.t === 'drone') { drawDrone(g, e); return; }
  const S = SPR.e[e.t] || spx(e.t); if (!S) return; let sp = S.w0; if (e.st === 'blink') { g.save(); g.globalAlpha = clamp(e.tm / .35, 0, 1); }
  const eph = (e.ph || 0) * (e.ws || 1);
  if (e.st === 'walk') sp = S.w7 ? [S.w0, S.w1, S.w2, S.w3, S.w4, S.w5, S.w6, S.w7][Math.floor(eph * 2) % 8] : S.w5 ? [S.w0, S.w1, S.w2, S.w3, S.w4, S.w5][Math.floor(eph * 1.5) % 6] : [S.w0, S.w1, S.w0, S.w2][Math.floor(eph) % 4];
  else if (e.st === 'wind') sp = S.wind0 && e.tm > .3 ? S.wind0 : S.wind; else if (e.st === 'swing' || e.st === 'cast' || e.st === 'rush') sp = S.hit2 && e.tm < .2 ? S.hit2 : S.hit; else if (e.st === 'hurt' || e.st === 'air' || e.st === 'down') sp = S.hurt2 && (e.st === 'down' || e.tm < .12) ? S.hurt2 : S.hurt;
  let rot = 0, sqx = 1, sqy = 1, yo = 0, hko = 0; if (e.st === 'spin') { sqx = Math.cos(G.t * 24) * .9 + (Math.cos(G.t * 24) >= 0 ? .1 : -.1); glw(g, e.x, e.y - 30, 60, '#ff3355', .35); }
  if (e.st === 'wind' && e.nx === 'sp') { const pu = .5 + .5 * Math.sin(G.t * 30); glw(g, e.x, e.y - e.h * .5, 70 + pu * 20, '#ff3355', .45); for (let i = 0; i < 3; i++) glw(g, e.x + Math.sin(G.t * 9 + i * 2) * 26, e.y - ((G.t * 120 + i * 30) % 100), 6, '#ffb070', .9); }
  if (e.st === 'air') rot = -e.f * clamp(e.vz / -400 + .4, -.2, 1.3); if (e.st === 'down') { rot = -e.f * 1.45; const bt = G.t - (e.bnT || -9); if (bt < .35) yo = -Math.abs(Math.sin(bt / .35 * Math.PI)) * 14 * (1 - bt / .35); } // 바닥에 튕김
  const gt = G.t - (e.guT || -9); if (e.st === 'walk' && gt < .28) { const k = 1 - gt / .28; rot = -e.f * 1.45 * k * k; sp = S.hurt2 || S.hurt; sqy = 1 - .08 * k; } // 일어나기
  const ht = G.t - (e.hrT || -9), hd = .16 + (e.hrB ? .12 : 0); if (ht < hd && e.st !== 'air' && e.st !== 'down') { const k = 1 - ht / hd, kk = k * k, sq = ht < .08; rot += (e.hrD || 1) * (e.hrB ? .34 : .2) * kk; sqx = 1 + (e.hrB ? .2 : .16) * kk * (sq ? 1 : -.45); sqy = 1 - (e.hrB ? .17 : .14) * kk * (sq ? 1 : -.5); hko = (e.hrD || 1) * (e.hrB ? 6 : 3.5) * kk; } // r4: 0.08초 가로 1.16·세로 .86 찌그러졌다 되튐 + 맞은 쪽으로 몸이 3.5~6px 밀림 // 맞은 쪽으로 젖힘 + 찌그러짐
  const shk = e.fl > 0 ? rnd(-2, 2) : 0, sc = ET[e.t].sc * CS;
  if (e.st === 'rush' || e.st === 'spin') for (let i = 1; i < 4; i++) glw(g, e.x - e.f * i * 14, e.y - e.h * .5, 16 - i * 3, ET[e.t].rim, .3);
  if (e.st === 'wind') { const pu = .5 + .5 * Math.sin(G.t * 40); glw(g, e.x, e.y - e.z - e.h - 18, 14 + pu * 6, '#ff3d6a', .9); glw(g, e.x, e.y - e.z - e.h - 18, 5, '#ffffff', pu); glw(g, e.x + e.f * 30, e.y - e.z - e.h * .55, 26, hexA(ET[e.t].rim), .35 + pu * .3); }
  e._rs = e.st === 'down' || e.st === 'air' ? null : e.vr ? varSp(sp, e.vr) : sp; e._rc = sc * (e.vs || 1); put(g, e.vr ? varSp(sp, e.vr) : sp, e.x + shk + hko, e.y - e.z - (e.st === 'down' ? 8 : 0) + yo, e.f, sc * (e.vs || 1), e.fl > .03 ? .6 * (e.flk || 1) : e.fl > 0 ? e.fl * 9 : e.frz > 0 ? .35 : 0, rot, sqx, sqy); // 마리마다 색 변형은 미리 구운 그림(매 프레임 filter 없음) · 맞으면 60ms 흰 번쩍
  if (e.st === 'blink') g.restore();
  if (e.frz > 0) { g.fillStyle = 'rgba(180,240,255,.35)'; g.beginPath(); g.roundRect(e.x - e.w - 4, e.y - e.h - 6, e.w * 2 + 8, e.h + 8, 6); g.fill(); }
  if (e.curse > 0) dot(g, e.x, e.y - e.z - e.h - 12, 3, '#7dff9a');
  if (e.hp < e.mhp) { const w = e.t === 'elite' ? 60 : 36; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(e.x - w / 2, e.y - e.z - e.h - 8, w, 4); g.fillStyle = e.t === 'elite' ? '#ff2a6a' : '#ff8a5a'; g.fillRect(e.x - w / 2, e.y - e.z - e.h - 8, w * Math.max(0, e.hp / e.mhp), 4); }
}
function drawDrone(g, e) {
  const y = e.y - e.z, f = e.fl > 0; g.save(); g.translate(e.x + (f ? rnd(-2, 2) : 0), y); if (e.st === 'air' || e.st === 'down') g.rotate(e.f * .8);
  if (e.st === 'wind') { g.strokeStyle = 'rgba(127,243,255,' + (.4 + .4 * Math.random()) + ')'; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(0, 6); g.lineTo(rnd(-10, 10), 16); g.lineTo(rnd(-6, 6), 26); g.stroke(); } }
  if (ATL.boss) { glw(g, 0, 8, 22, '#4fd8ff', .35); put(g, ATL.boss[Math.floor(G.t * 30) % 2 ? 'drone0' : 'drone1'], 0, Math.sin(G.t * 5 + e.x) * 2, e.f, 1, f ? .6 : 0); glw(g, e.f * 9, 2, 7, '#4fd8ff', .8); g.restore(); }
  else {
  g.fillStyle = 'rgba(10,6,22,.9)'; g.beginPath(); g.ellipse(0, 0, 23, 10, 0, 0, TAU); g.fill();
  g.fillStyle = f ? '#fff' : lg(g, 0, -9, 0, 9, [[0, '#56688f'], [1, '#1c2238']]); g.beginPath(); g.ellipse(0, 0, 21, 8, 0, 0, TAU); g.fill();
  g.fillStyle = '#232b44'; g.fillRect(-34, -8, 14, 3); g.fillRect(20, -8, 14, 3);
  g.fillStyle = 'rgba(180,230,255,.4)'; const sp = Math.sin(G.t * 50) * 10 + 12; g.beginPath(); g.ellipse(-27, -9, sp, 2, 0, 0, TAU); g.ellipse(27, -9, sp, 2, 0, 0, TAU); g.fill();
  dot(g, e.f * 6, 1, 3.5, '#4fd8ff'); g.restore(); }
  if (e.hp < e.mhp) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(e.x - 16, y - 20, 32, 3); g.fillStyle = '#4fd8ff'; g.fillRect(e.x - 16, y - 20, 32 * Math.max(0, e.hp / e.mhp), 3); }
}
function drawBoss(g, b) {
  if (b.t !== 'boss') { drawBoss2(g, b); return; }
  const st = shadowTex(), chg = b.st === 'charge' || b.st === 'rush', mv = Math.abs(b.x - (b._px ?? b.x)) > .2; b._px = b.x;
  for (let i = b.segs.length - 1; i >= 0; i--) { const s = b.segs[i]; g.drawImage(st, s.x - 95, s.y - 14, 190, 30); } g.drawImage(st, b.x - 160, b.y - 22, 320, 46); // 바닥 그림자(흐린 타원)
  const bht = G.t - (b.hrT || -9), brc = bht < .12 && !b._cut ? (b.hrD || 0) * (b.hrB ? 5 : 3) * (1 - bht / .12) : 0; // r4: 맞으면 몸이 맞은 쪽으로 움찔(그림만)
  let ovB = 0; for (let i = b.segs.length - 1; i >= 0; i--) { const s = b.segs[i], bob = Math.sin(G.t * 6 + i) * 3, isCore = i === 2 && b.core > 0, sd = s.x < (i ? b.segs[i - 1].x : b.x) ? 1 : -1, sc = .66 * (1 - i * .04);
    if (!b._cut && Math.abs(G.P.x - s.x) < 58 && G.P.y > s.y - 26 && G.P.y - s.y < 70) ovB = 1;
    put(g, SPR.car, s.x + (isCore || b.core <= 0 ? brc : 0), s.y + bob, sd, sc, b.fl > 0 ? Math.min(.42, b.fl * 6) : 0); g.globalAlpha = 1;
    if (!chg && mv && SPR.car.hd && Math.random() < .35) { const wx = Math.random() < .5 ? 125 : 245, ux = s.x + sd * sc * (wx - 200) / 1.45, uy = s.y + bob + sc * (268 - 286) / 1.45 + 8; glw(g, ux, uy, 7 + Math.random() * 5, '#ffb347', .7); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#ffe7a0'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ux, uy); g.lineTo(ux + rnd(-14, 14), uy - rnd(2, 9)); g.stroke(); g.restore(); } // 움직일 때 바퀴 잔불꽃
    if (chg && SPR.car.hd) for (const wx of [125, 245]) { const ux = s.x + sd * sc * (wx - 200) / 1.45, uy = s.y + bob + sc * (268 - 286) / 1.45 + 8; glw(g, ux, uy, 12 + Math.random() * 8, '#ffb347', .9); for (let k = 0; k < 2; k++) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#ffe7a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ux, uy); g.lineTo(ux - sd * rnd(10, 26) * Math.sign(b.vx || -b.f || 1), uy - rnd(2, 14)); g.stroke(); g.restore(); } } // 돌진: 바퀴 불꽃
    if (isCore) { g.save(); const r = 42 + Math.sin(G.t * 10) * 4, cy0 = s.y - 50 + bob; g.fillStyle = rg(g, s.x, cy0, 0, r, [[0, 'rgba(255,250,225,.75)'], [.3, 'rgba(255,214,102,.6)'], [1, 'rgba(255,120,0,0)']]); g.beginPath(); g.arc(s.x, cy0, r, 0, TAU); g.fill();
      if (!b._cut) { const u = (G.t % .5) / .5; for (const [o, cc, lw] of [[0, '#ffffff', 2.4], [.5, '#ffd166', 1.6]]) { const v = (u + o) % 1; g.globalAlpha = 1 - v; g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.arc(s.x, cy0, 18 + 12 * v, 0, TAU); g.stroke(); } // 코어: 맥동 원(18→30, 0.5초) + 내려찍는 화살표
        g.globalAlpha = 1; const ay = cy0 - 58 + Math.abs(Math.sin(G.t * 7)) * 8; g.beginPath(); g.moveTo(s.x, ay + 16); g.lineTo(s.x - 12, ay); g.lineTo(s.x - 5, ay); g.lineTo(s.x - 5, ay - 12); g.lineTo(s.x + 5, ay - 12); g.lineTo(s.x + 5, ay); g.lineTo(s.x + 12, ay); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,8,0,.9)'; g.stroke(); g.fillStyle = '#ffd166'; g.fill(); } g.restore(); } }
  const hy = b.y + (b.st === 'stun' ? 6 : 0), hr = b.st === 'stun' ? b.f * .08 : 0; if (!b._cut && Math.abs(G.P.x - b.x) < 96 && G.P.y > b.y - 26 && G.P.y - b.y < 70) ovB = 1; put(g, SPR.head, b.x + (b.core > 0 ? 0 : brc), hy, -b.f, .8, b.fl > 0 ? Math.min(.45, b.fl * 6) : 0, hr);
  if (SPR.head.hd) { const W2 = (px2, py2) => { const lx = -b.f * .8 * (px2 - 250) / .95, ly = .8 * (py2 - 262) / .95, c = Math.cos(hr), s2 = Math.sin(hr); return [b.x + lx * c - ly * s2, hy + lx * s2 + ly * c]; };
    const bl = (G.t % .8) < .07 ? .15 : 1, ec = b.st === 'stun' ? '#ffd166' : b.ph2 ? '#ff2244' : '#ff5a7a'; // 빛나는 눈 2개(0.8초마다 깜빡)
    for (const ex of [255, 288]) { const [x2, y2] = W2(ex, 192); glw(g, x2, y2, 26, ec, .7 * bl); glw(g, x2, y2, 9, '#ffffff', bl); }
    { const [x2, y2] = W2(150, 262); glw(g, x2, y2, 30 + Math.sin(G.t * 9) * 4, '#ff8a3d', .4); } if (b.st !== 'stun') { const [x2, y2] = W2(146, 214); g.save(); g.translate(x2, y2); g.rotate(hr + .16 * b.f); g.scale(b.f, 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .26 + .05 * Math.sin(G.t * 13); g.drawImage(beamTex(), 0, -34, 190, 68); g.restore(); glw(g, x2, y2, 20, '#ffe09a', .75); } /* 전조등 빛 */ { const [x2, y2] = W2(185, 177); glw(g, x2, y2, 16, '#ff9ab0', .6 + .3 * Math.sin(G.t * 5)); } }
  if (b.st === 'stun') for (let i = 0; i < 3; i++) dot(g, b.x + Math.cos(G.t * 5 + i * 2) * 40, b.y - 150 + Math.sin(G.t * 5 + i * 2) * 8, 3, '#ffd166');
  if (!b._cut) { b.al = lerp(b.al || 0, ovB, .2); if (b.al > .03) { const P = G.P; g.save(); g.globalAlpha = b.al; g.drawImage(sepTex(), P.x - 62, P.y - P.z - 36 - 62, 124, 124); g.restore(); } } // r4: 몸 전체를 비치게(네모로 보임) 하지 않고, 겹친 플레이어 뒤에만 가장자리가 흐린 어두운 원(반지름 62, 한 번 구운 그림 1장)
}
let SEPT = null; function sepTex() { if (SEPT) return SEPT; SEPT = mkc(128, 128); const g = SEPT.getContext('2d'); g.fillStyle = rg(g, 64, 64, 6, 64, [[0, 'rgba(10,4,24,.5)'], [.55, 'rgba(10,4,24,.32)'], [1, 'rgba(10,4,24,0)']]); g.fillRect(0, 0, 128, 128); return SEPT; }
function drawPet(g, p) {
  const form = petForm(), s = [0, .7, .95, 1.25][form], y = p.y - p.z; g.save(); g.translate(p.x, y); g.scale(p.f * s, s);
  if (G.hatch > 0) { g.globalAlpha = 1; }
  drawPetBody(g, PETS[petK()], form, G.t); g.restore(); }
function drawPetBody(g, PK, form, t) {
  const gl = PK.glow;
  g.fillStyle = rg(g, 0, 0, 0, 30, [[0, 'rgba(' + gl + ',.35)'], [1, 'rgba(' + gl + ',0)']]); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill();
  if (PK.ear === 'fox') { const w = Math.sin(t * 9) * .25; g.save(); g.translate(13, 4); g.rotate(-.6 + w); g.fillStyle = lg(g, 0, 0, 16, 0, [[0, PK.col[1]], [1, '#fff1d0']]); g.beginPath(); g.ellipse(9, 0, 11, 5.5, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter'; glw(g, 19, 0, 7 + form * 2 + Math.sin(t * 14) * 2, '#ff8a3d', .9); glw(g, 19, 0, 3, '#ffe28a', 1); g.restore(); }
  if (PK.ear === 'nub') { g.fillStyle = 'rgba(10,6,22,.9)'; g.beginPath(); g.ellipse(0, -3, 19, 14, 0, Math.PI, TAU); g.fill(); }
  g.fillStyle = 'rgba(10,6,22,.9)'; g.beginPath(); g.ellipse(0, 0, 17, 15, 0, 0, TAU); g.fill();
  g.fillStyle = lg(g, -10, -14, 10, 14, [[0, PK.col[0]], [1, PK.col[1]]]); g.beginPath(); g.ellipse(0, 0, 15.5, 13.5, 0, 0, TAU); g.fill();
  if (PK.ear === 'fox') { g.beginPath(); g.moveTo(-14, -6); g.lineTo(-10, -22); g.lineTo(-3, -11); g.moveTo(14, -6); g.lineTo(10, -22); g.lineTo(3, -11); g.fill(); g.fillStyle = '#fff1d0'; g.beginPath(); g.ellipse(0, 6, 8, 5, 0, 0, TAU); g.fill(); }
  else if (PK.ear === 'nub') { g.fillStyle = lg(g, 0, -16, 0, -2, [[0, '#8fdc7a'], [1, '#3f8f58']]); g.beginPath(); g.ellipse(0, -6, 16, 9, 0, Math.PI, TAU); g.fill(); g.strokeStyle = 'rgba(30,70,40,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-8, -13); g.lineTo(-5, -6); g.moveTo(8, -13); g.lineTo(5, -6); g.moveTo(0, -15); g.lineTo(0, -7); g.stroke(); g.fillStyle = PK.col[0]; g.beginPath(); g.ellipse(-14, 9, 4, 3, 0, 0, TAU); g.ellipse(14, 9, 4, 3, 0, 0, TAU); g.fill(); }
  else { g.beginPath(); g.ellipse(-9, -12, 4, 7, -.5, 0, TAU); g.ellipse(9, -12, 4, 7, .5, 0, TAU); g.fill(); }
  if (form >= 3) { dot(g, 0, -18 - (PK.ear === 'fox' ? 4 : 0), 2.5, '#ffe28a'); }
  g.fillStyle = '#2a1a3a'; const bl = Math.floor(t * 3) % 9 === 0; if (bl) { g.fillRect(-7, -1, 5, 1.5); g.fillRect(3, -1, 5, 1.5); } else { g.beginPath(); g.arc(-4.5, -1, 2.2, 0, TAU); g.arc(5.5, -1, 2.2, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-5.2, -1.8, .8, 0, TAU); g.arc(4.8, -1.8, .8, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,120,170,.5)'; g.beginPath(); g.ellipse(-9, 4, 3, 1.6, 0, 0, TAU); g.ellipse(10, 4, 3, 1.6, 0, 0, TAU); g.fill();
  if (form >= 2) { g.fillStyle = 'rgba(190,240,255,.6)'; g.beginPath(); g.ellipse(-16, 2, 6, 3, .6, 0, TAU); g.ellipse(16, 2, 6, 3, -.6, 0, TAU); g.fill(); }
}
function drawItem(g, q) {
  const y = q.y - q.z - 6 - Math.sin(G.t * 4 + q.x) * 2, PR = ATL.props;
  // 바닥 그림자
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(q.x, q.y + 2, 7, 2.5, 0, 0, TAU); g.fill();
  if (q.k === 'gear') {
    const pul = .6 + .4 * Math.sin(G.t * 5 + q.x);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lg(g, 0, y - 150, 0, y, [[0, 'rgba(255,165,61,0)'], [1, 'rgba(255,190,90,' + (.45 * pul) + ')']]); g.fillRect(q.x - 7, y - 150, 14, 150); g.fillStyle = lg(g, 0, y - 150, 0, y, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.6)']]); g.fillRect(q.x - 1.5, y - 150, 3, 150); g.restore();
    glw(g, q.x, y - 6, 26 * pul + 10, '#ffa53d', .8);
    for (let i = 0; i < 3; i++) { const a = G.t * 2 + i * 2.1; glw(g, q.x + Math.cos(a) * 14, y - 8 - ((G.t * 30 + i * 20) % 50), 4, '#ffd08a', .9); }
    if (PR) put(g, PR.chest[0], q.x, y - 6 - Math.abs(Math.sin(G.t * 3)) * 3, 1, 1, 0);
    else { g.save(); g.translate(q.x, y); g.rotate(G.t * 2); g.fillStyle = '#ffd08a'; g.fillRect(-6, -6, 12, 12); g.restore(); }
  } else if (q.k === 'gold') {
    glw(g, q.x, y, 10, '#ffd166', .5);
    if (PR) put(g, PR.coin[Math.floor(G.t * 14 + q.x) % 8], q.x, y, 1, 1, 0);
    else { g.fillStyle = '#ffd166'; g.beginPath(); g.ellipse(q.x, y, 5 * Math.abs(Math.cos(G.t * 5 + q.x)) + 1, 5, 0, 0, TAU); g.fill(); }
    if (Math.floor(G.t * 3 + q.x) % 4 === 0) glw(g, q.x + 3, y - 4, 4 + 3 * Math.sin(G.t * 20), '#ffffff', .9);
  } else if (q.k === 'orb') {
    glw(g, q.x, y, 18 + Math.sin(G.t * 6) * 3, '#6bff9a', .7);
    if (PR) put(g, PR.orb[0], q.x, y, 1, 1, 0); else dot(g, q.x, y, 6, '#6bff9a');
  } else if (q.k === 'jelly') {
    glw(g, q.x, y, 14, '#ff8fd0', .5); const sq = 1 + Math.sin(G.t * 8 + q.x) * .08;
    if (PR) { g.save(); g.translate(q.x, y + 6); g.scale(1 / sq, sq); put(g, PR.jelly[0], 0, -6, 1, 1, 0); g.restore(); }
    else shape(g, [[q.x - 6, y + 4], [q.x - 5, y - 4], [q.x, y - 7], [q.x + 5, y - 4], [q.x + 6, y + 4]], '#ffb3e6');
  } else if (q.k === 'stone') {
    glw(g, q.x, y, 16, '#7df9ff', .6);
    if (PR) put(g, PR.gem[Math.floor(G.t * 10 + q.x) % 8], q.x, y, 1, 1, 0); else shape(g, [[q.x, y - 8], [q.x + 6, y], [q.x, y + 6], [q.x - 6, y]], '#bdf6ff', 0);
  }
}
function drawTotem(g, t) { g.save(); g.translate(t.x, t.y); g.fillStyle = '#3a2448'; g.beginPath(); g.roundRect(-7, -60, 14, 60, 4); g.fill(); shape(g, [[-12, -76], [12, -76], [10, -58], [-10, -58]], '#efe6d2'); dot(g, -4, -68, 2, '#7dff9a'); dot(g, 4, -68, 2, '#7dff9a'); g.globalAlpha = Math.min(1, t.t); dot(g, 0, -86, 5 + Math.sin(G.t * 8) * 1.5, '#7dff9a'); g.restore(); }
function drawProj(g, p) {
  const y = p.y - p.z, c = G.c.col; g.save(); g.translate(p.x, y); g.scale(p.f, 1);
  if (p.k === 'arrow' || p.k === 'pierce') { const L = p.k === 'pierce' ? 46 : 26; g.fillStyle = lg(g, -L * 2, 0, 0, 0, [[0, 'rgba(157,255,138,0)'], [1, 'rgba(157,255,138,.6)']]); g.fillRect(-L * 2, -1.5, L * 2, 3); g.shadowColor = c; g.shadowBlur = 10; g.fillStyle = '#efffe8'; g.fillRect(-L, -1.2, L, 2.4); shape(g, [[0, -4], [9, 0], [0, 4]], '#fff', 0); }
  else if (p.k === 'spear') { g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = '#e9fff9'; g.fillRect(-50, -1.5, 50, 3); shape(g, [[0, -5], [18, 0], [0, 5]], '#fff', 0); }
  else if (p.k === 'wave') { g.globalAlpha = Math.min(1, p.life * 3); g.fillStyle = lg(g, -40, 0, 20, 0, [[0, 'rgba(125,249,255,0)'], [1, 'rgba(225,255,255,.9)']]); g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(0, -60, 18, -46); g.lineTo(22, 0); g.closePath(); g.fill(); }
  else if (p.k === 'needle') { g.fillStyle = '#e8dcc0'; g.fillRect(-14, -1, 16, 2); dot(g, 2, 0, 2, '#7dff9a'); }
  else if (p.k === 'wisp') { g.shadowColor = '#7dff9a'; g.shadowBlur = 16; shape(g, [[-14, 0], [-2, -8], [8, -4], [10, 0], [8, 4], [-2, 8]], '#bfffd0'); dot(g, 4, 0, 4, '#ffffff'); }
  else { const r = p.k === 'fire' ? 10 : 7, col = p.k === 'fire' ? '#ff8a3d' : '#d9b0ff', fl = Math.sin(G.t * 40 + p.x) * .15; for (let i = 5; i >= 1; i--) glw(g, -i * 9 + Math.sin(G.t * 30 + i) * 2, Math.sin(G.t * 25 + i * 2) * 2, r * (1.6 - i * .2), col, .5 - i * .07); glw(g, 0, 0, r * (3 + fl), col, .9); glw(g, 0, 0, r * 1.1, '#ffffff', 1); }
  g.restore();
}
function drawFx(g) {
  for (const f of G.fx) {
    const u = f.t / f.life;
    if (f.k === 'p') { const r = f.r * (1 - u * .5); glw(g, f.x, f.y, r * 4, hexA(f.col), (1 - u) * .7); g.globalAlpha = 1 - u; g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, r * .55, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else if (f.k === 'shard') { g.save(); g.globalAlpha = 1 - u; g.translate(f.x, f.y); g.rotate(Math.atan2(f.vy, f.vx)); const L = f.r * 2 + Math.hypot(f.vx, f.vy) * .03; g.globalCompositeOperation = 'lighter'; g.fillStyle = lg(g, -L * 2, 0, L, 0, [[0, hexA(f.col) + '00'], [.7, f.col], [1, '#ffffff']]); g.beginPath(); g.moveTo(-L * 2, 0); g.lineTo(0, -1.6); g.lineTo(L, 0); g.lineTo(0, 1.6); g.fill(); g.restore(); }
    else if (f.k === 'spark') { const s2 = f.sz * (1 + u * 1.4), c2 = hexA(f.col); glw(g, f.x, f.y, s2 * 2.6, c2, (1 - u) * .9); g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.globalAlpha = 1 - u; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const L = i % 2 ? s2 * .55 : s2 * 1.5; g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -1.8 * (1 - u)); g.lineTo(L, 0); g.lineTo(0, 1.8 * (1 - u)); g.fill(); } g.restore(); }
    else if (f.k === 'impact') { const c2 = hexA(f.col), fs = f.s || 1; /* r6: 치명타 섬광은 0.8배(몸을 덮지 않게) */ glw(g, f.x, f.y, 56 * fs * (1 - u * .4), c2, (1 - u) * .42); glw(g, f.x, f.y, 14 * fs * (1 - u), '#ffffff', (1 - u) * .5); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - u); g.beginPath(); g.arc(f.x, f.y, (10 + u * 56) * fs, 0, TAU); g.stroke(); g.strokeStyle = f.col; g.lineWidth = 2.5 * (1 - u); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + f.x, r0 = (16 + u * 34) * fs, r1 = r0 + (i % 2 ? 22 : 40) * fs * (1 - u * .5); g.beginPath(); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * .8); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * .8); g.stroke(); } g.restore(); }
    else if (f.k === 'star') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u * .6) * (f.al || 1); g.translate(f.x, f.y); g.rotate(f.a); for (let i = 0; i < f.n; i++) { const L = f.L * (i % 2 ? .6 : 1) * (.7 + u * .5); g.rotate(TAU / f.n); g.fillStyle = i % 2 ? hexA(f.col) : '#ffffff'; g.beginPath(); g.moveTo(6, -2.2 * (1 - u)); g.lineTo(L, 0); g.lineTo(6, 2.2 * (1 - u)); g.fill(); } glw(g, 0, 0, 22, '#ffffff', 1 - u); g.restore(); }
    else if (f.k === 'dust') { g.save(); g.globalAlpha = (1 - u) * .55; g.fillStyle = '#b8b0d0'; for (let i = 0; i < 5; i++) { const d2 = (i - 2) * (10 + u * 26); g.beginPath(); g.ellipse(f.x + d2, f.y - 4 - u * 8 - Math.abs(i - 2) * 2, 9 + u * 12, 4 + u * 5, 0, 0, TAU); g.fill(); } g.restore(); }
    else if (f.k === 'ring') { g.save(); g.globalAlpha = 1 - u; g.globalCompositeOperation = 'lighter'; const rx = f.r * (.4 + u * .7), ry = rx * .3; g.strokeStyle = f.col; g.lineWidth = 7 * (1 - u) + 1; g.globalAlpha = (1 - u) * .35; g.beginPath(); g.ellipse(f.x, f.y, rx, ry, 0, 0, TAU); g.stroke(); g.globalAlpha = 1 - u; g.lineWidth = 2; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(f.x, f.y, rx, ry, 0, 0, TAU); g.stroke(); g.restore(); }
    else if (f.k === 'arc') { const cxx = f.x + f.f * 18, cyy = f.y - f.z - 50, c2 = hexA(f.col); g.save(); g.translate(cxx, cyy); g.scale(f.f, 1); g.globalCompositeOperation = 'lighter';
      const a0 = f.a0, a1 = lerp(f.a0, f.a1, Math.min(1, u * 2.5 + .3)), R = f.r, lo = Math.min(a0, a1), hi = Math.max(a0, a1), fade = 1 - u * u;
      for (const [rr, w, al] of [[1.12, .5, .25], [1, .55, .7]]) { g.globalAlpha = fade * al; g.beginPath(); g.arc(0, 0, R * rr, lo, hi); g.arc(0, 0, R * rr * w, hi, lo, true); g.closePath(); g.fillStyle = rg(g, 0, 0, R * rr * w, R * rr, [[0, c2 + '00'], [.55, c2 + '88'], [.92, '#ffffff'], [1, c2 + '00']]); g.fill(); }
      g.globalAlpha = fade; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R, lo, hi); g.stroke(); const ae = a1; glw(g, Math.cos(ae) * R, Math.sin(ae) * R, 22 * fade, c2, 1); for (let i = 0; i < 4; i++) { const aa = lerp(lo, hi, (i + .5) / 4) + Math.sin(f.t * 40 + i) * .05; glw(g, Math.cos(aa) * R * (1 + u * .25), Math.sin(aa) * R * (1 + u * .25), 5, '#ffffff', fade); } g.restore(); }
    else if (f.k === 'thrust') { const c2 = hexA(f.col); g.save(); g.translate(f.x + f.f * 20, f.y - f.z - 60); g.scale(f.f, 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; const L = f.a0 * (1 + u * .2); g.fillStyle = lg(g, 0, 0, L, 0, [[0, c2 + '00'], [.7, c2 + 'cc'], [1, '#ffffff']]); g.beginPath(); g.moveTo(0, -10 * (1 - u)); g.lineTo(L, 0); g.lineTo(0, 10 * (1 - u)); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(L * .3, -2); g.lineTo(L, 0); g.lineTo(L * .3, 2); g.fill(); glw(g, L, 0, 18 * (1 - u), c2, 1); g.restore(); }
    else if (f.k === 'spin') { const c2 = hexA(f.col); g.save(); g.translate(f.x, f.y - f.z - 45); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .9 * (1 - u * .5); for (let i = 0; i < 2; i++) { const a = f.t * 22 + i * Math.PI; for (let k = 0; k < 3; k++) { g.strokeStyle = k ? c2 : '#fff'; g.lineWidth = k ? 10 - k * 3 : 2.5; g.globalAlpha = (k ? .25 : .9) * (1 - u * .5); g.beginPath(); g.ellipse(0, 0, 80, 26, 0, a - k * .25, a + 2.2); g.stroke(); } glw(g, Math.cos(a + 2.2) * 80, Math.sin(a + 2.2) * 26, 16, c2, 1); } g.restore(); }
    else if (f.k === 'rapid') { if (Math.floor(f.t * 30) % 2) { const c2 = hexA(f.col), yy = f.y - f.z - 55 + rnd(-14, 14), x1 = f.x + f.f * rnd(80, 110); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = c2; g.globalAlpha = .4; g.lineWidth = 7; g.beginPath(); g.moveTo(f.x + f.f * 20, yy); g.lineTo(x1, yy); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x + f.f * 20, yy); g.lineTo(x1, yy + rnd(-4, 4)); g.stroke(); glw(g, x1, yy, 12, c2, 1); g.restore(); } }
    else if (f.k === 'dash') { g.save(); g.globalAlpha = .6 * (1 - u); g.fillStyle = f.col; for (let i = 0; i < 5; i++) g.fillRect(f.x - f.f * (20 + i * 22), f.y - f.z - 30 - i * 9, -f.f * 40, 2); g.restore(); }
    else if (f.k === 'slam') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; const rx = 30 + u * 90, ry = 10 + u * 26; g.strokeStyle = '#ff2a6a'; g.lineWidth = 12 * (1 - u) + 2; g.globalAlpha = (1 - u) * .35; g.beginPath(); g.ellipse(f.x, f.y, rx, ry, 0, 0, TAU); g.stroke(); g.globalAlpha = 1 - u; g.lineWidth = 3; g.strokeStyle = '#ffd0dc'; g.beginPath(); g.ellipse(f.x, f.y, rx, ry, 0, 0, TAU); g.stroke(); glw(g, f.x, f.y, 60 * (1 - u), '#ff2a6a', .7); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; glw(g, f.x + Math.cos(a) * rx, f.y + Math.sin(a) * ry - u * 20, 6, '#ff9ac0', 1 - u); } g.restore(); }
    else if (f.k === 'bolt' || f.k === 'petz') { g.save(); g.globalAlpha = 1 - u; g.shadowColor = f.k === 'bolt' ? '#e3b8ff' : '#ffd6f5'; g.shadowBlur = 14; g.strokeStyle = '#fff'; g.lineWidth = f.k === 'bolt' ? 2.5 : 1.5; g.beginPath(); g.moveTo(f.x, f.y); for (let i = 1; i < 6; i++) g.lineTo(lerp(f.x, f.x2, i / 6) + rnd(-8, 8), lerp(f.y, f.y2, i / 6) + rnd(-8, 8)); g.lineTo(f.x2, f.y2); g.stroke(); g.restore(); }
    else if (f.k === 'ghost') { const e = f.e; g.save(); g.globalAlpha = (1 - u) * .8; g.globalCompositeOperation = 'lighter'; if (e.t === 'drone') dot(g, f.x, f.y - f.z, 20 * (1 + u), '#4fd8ff'); else if (SPR.e[e.t] || spx(e.t)) { const S2 = SPR.e[e.t] || spx(e.t), d = f.dir || 1, arc = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 40; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - u * u; put(g, S2.hurt2 || S2.hurt, f.x + d * u * 70, f.y - f.z - arc, f.f, ET[e.t].sc * CS * (1 - u * .25), .25 + u * .6, -f.f * Math.min(1.45, u * 3), 1 + u * .2, 1 - u * .3);
        g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glw(g, f.x + d * u * 70 + Math.sin(i * 2.4) * 22 * u, f.y - f.z - arc - 20 - i * 12 - u * 40, 9 * (1 - u), hexA(ET[e.t].rim), 1 - u); } g.restore(); }
    else if (f.k === 'area') drawArea(g, f, u);
    else if (f.k === 'shock') { const c2 = hexA(f.col), e2 = 1 - Math.pow(1 - u, 3); g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { const v = clamp(e2 - j * .12, 0, 1), rx = f.r * v, ry = rx * .32; if (v <= 0) continue; g.globalAlpha = (1 - u) * (j ? .5 : .9); g.strokeStyle = j ? c2 : '#ffffff'; g.lineWidth = (j ? 10 : 4) * (1 - u) + 1; g.beginPath(); g.ellipse(f.x, f.y, rx, ry, 0, 0, TAU); g.stroke(); }
      g.globalAlpha = (1 - u) * .8; g.strokeStyle = c2; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3, L1 = 30 + e2 * f.r * .7; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 7); g.lineTo(f.x + Math.cos(a) * L1 * .6 + Math.sin(i * 7) * 12, f.y + Math.sin(a) * L1 * .2); g.lineTo(f.x + Math.cos(a) * L1, f.y + Math.sin(a) * L1 * .32); g.stroke(); }
      g.restore(); }
    else if (f.k === 'pillar') { const c2 = hexA(f.col), w = 70 * (1 - u * u) + 6; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; g.globalAlpha = (1 - u) * .5; g.fillStyle = lg(g, f.x - w, 0, f.x + w, 0, [[0, c2 + '00'], [.3, c2 + '66'], [.46, c2 + 'cc'], [.5, 'rgba(255,255,255,.8)'], [.54, c2 + 'cc'], [.7, c2 + '66'], [1, c2 + '00']]); g.fillRect(f.x - w, f.y - 700, w * 2, 700); // 빛 기둥: 가운데 흰 덩어리 대신 색 기둥(α≤.5) + 밝은 테 고리 + 솟는 입자
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const e2 = 1 - Math.pow(1 - u, 3); for (const [rr, lw, al, cc] of [[150, 5, .5, c2], [150, 1.8, .95, '#ffffff'], [96, 1.5, .6, '#ffffff']]) { const rx = rr * (.25 + e2 * .75); g.globalAlpha = (1 - u) * al; g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.ellipse(f.x, f.y, rx, rx * .3, 0, 0, TAU); g.stroke(); }
      g.globalAlpha = 1; for (let i = 0; i < 14; i++) { const a = i * 2.399, d = (30 + (i * 37) % 90) * (.4 + e2 * .6), up = (40 + (i * 53) % 150) * u; glw(g, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .3 - up, 5 + (i % 3) * 2, i % 3 ? c2 : '#ffffff', (1 - u) * .9); } g.restore(); }
  }
}
// 필살기 연출(BK 11/14 '더 극적으로'): 발밑 마법진 + 화면 컷인(띠·캐릭터·기술 이름·집중선)
function ultCircle(g, P) {
  const A_ = P.act, c2 = hexA(G.c.col), k = clamp(A_.t / .25, 0, 1), R = 70 + k * 40; g.save(); g.translate(P.x, P.y); g.scale(1, .32); g.globalCompositeOperation = 'lighter';
  g.globalAlpha = .9 * k; g.strokeStyle = c2; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * .78, 0, TAU); g.stroke();
  g.rotate(G.t * 2.4); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU * 2 / 6; i ? g.lineTo(Math.cos(a) * R * .78, Math.sin(a) * R * .78) : g.moveTo(Math.cos(a) * R * .78, Math.sin(a) * R * .78); } g.stroke();
  g.rotate(-G.t * 4.8); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillStyle = i % 2 ? c2 : '#ffffff'; g.fillRect(Math.cos(a) * R * .9 - 3, Math.sin(a) * R * .9 - 3, 6, 6); }
  g.restore(); glw(g, P.x, P.y - 4, R * 1.1, c2, .22 * k); for (let i = 0; i < 4; i++) { const yy = (G.t * 260 + i * 60) % 220; glw(g, P.x + Math.sin(i * 2.3 + G.t) * R * .8, P.y - yy, 8, c2, 1 - yy / 220); }
}
// 보스 등장 클로즈업(BK 11/15): 보스전은 옆 진행 그대로, 나올 때만 2.4초 크게 보여 준다
function bossCut(g, t, b) {
  const a = t < .2 ? t / .2 : t > 2 ? Math.max(0, (2.4 - t) / .4) : 1, col = hexA((CH[G.ch] && CH[G.ch].col) || ET[b.t].rim || '#ff2244'), yc = VH * .5, bh = 210 * Math.min(1, t / .25);
  const Z = 1.5 + Math.min(1, t / 2.2) * .35, by = b.t === 'boss' ? b.y - 70 : b.t === 'spider' ? b.y - 120 : b.y - 95, bx = b.t === 'boss' ? b.x + 60 : b.x;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(2,0,8,.62)'; g.fillRect(0, 0, VW, VH);
  g.fillStyle = '#000'; g.fillRect(0, 0, VW, yc - bh / 2); g.fillRect(0, yc + bh / 2, VW, VH);
  g.save(); g.beginPath(); g.rect(0, yc - bh / 2, VW, bh); g.clip();
  g.fillStyle = rg(g, VW * .42, yc, 10, VW * .6, [[0, col + '55'], [1, 'rgba(0,0,0,.9)']]); g.fillRect(0, yc - bh / 2, VW, bh);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; for (let i = 0; i < 26; i++) { const y0 = yc - bh / 2 + ((i * 53) % bh), x0 = ((i * 131 - t * 1400) % (VW + 300)) + VW; g.globalAlpha = .18 * a; g.lineWidth = 1 + (i % 3); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 160, y0); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
  g.save(); g.translate(VW * .3, yc + 40); g.scale(Z, Z); g.translate(-bx, -by); const fl = b.fl; b.fl = 0; b._cut = 1; try { drawBoss(g, b); } catch (e) {} b.fl = fl; b._cut = 0; g.restore();
  g.globalCompositeOperation = 'source-over'; g.fillStyle = lg(g, VW * .5, 0, VW * .66, 0, [[0, 'rgba(4,2,12,0)'], [1, 'rgba(4,2,12,.82)']]); g.fillRect(VW * .5, yc - bh / 2, VW * .5, bh);
  g.restore();
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(0, yc - bh / 2); g.lineTo(VW, yc - bh / 2); g.moveTo(0, yc + bh / 2); g.lineTo(VW, yc + bh / 2); g.stroke();
  const nm = ET[b.t].name, nfs = nm.length > 8 ? 22 : 30; g.font = '400 ' + nfs + 'px ' + FONT_K; const nw = g.measureText(nm).width, ds = ET[b.t].desc || '', mid = ds.indexOf(' ', ds.length / 2); g.font = '400 10px sans-serif'; const hwT = Math.max(nw, g.measureText(mid > 0 ? ds.slice(0, mid) : ds).width, mid > 0 ? g.measureText(ds.slice(mid + 1)).width : 0) / 2 + 10; // 글 반폭: 이름·설명 중 긴 쪽
  const k = Math.min(1, Math.max(0, (t - .35) / .3)), txE = Math.max(hwT + 8, Math.min(VW * (touch.on ? .62 : .8), VW - hwT - 16)), tx0 = txE + (1 - k) * 60; g.globalAlpha = a * k; g.textAlign = 'center'; // PC: 이름이 화면 밖으로 안 잘리게 · 폰: 컷 동안 버튼을 안 그리니 오른쪽까지 씀
  g.font = '400 12px ' + FONT_K; g.fillStyle = col; g.fillText('BOSS · ' + (G.ch + 1) + '장', tx0, yc - 34);
  const sc = 1 + Math.max(0, .55 - t) * 1.2; g.save(); g.translate(tx0, yc + 4); g.scale(sc, sc); g.font = '400 ' + nfs + 'px ' + FONT_K; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(ET[b.t].name, 0, 0); g.fillStyle = '#fff'; g.fillText(ET[b.t].name, 0, 0); g.restore();
  g.font = '400 10px sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(mid > 0 ? ds.slice(0, mid) : ds, tx0, yc + 30); if (mid > 0) g.fillText(ds.slice(mid + 1), tx0, yc + 44);
  g.restore();
}
function ultCut(g, t) {
  const c = G.c, c2 = hexA(c.col), a = t < .1 ? t / .1 : t > .85 ? Math.max(0, (1.15 - t) / .3) : 1, yc = VH * .4, bh = 116;
  const inS = t < .16 ? Math.pow(1 - t / .16, 3) : 0, outS = t > .8 ? Math.pow((t - .8) / .35, 2) : 0, sx = (outS - inS) * VW * 1.2;
  g.save(); g.fillStyle = 'rgba(4,2,14,' + .5 * a + ')'; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = c2; for (let i = 0; i < 36; i++) { const an = rnd(0, TAU), r0 = rnd(VW * .22, VW * .32), r1 = r0 + rnd(120, 360); g.globalAlpha = .28 * a; g.lineWidth = rnd(1, 4); g.beginPath(); g.moveTo(VW / 2 + Math.cos(an) * r0, yc + Math.sin(an) * r0 * .6); g.lineTo(VW / 2 + Math.cos(an) * r1, yc + Math.sin(an) * r1 * .6); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.translate(sx, 0);
  const band = () => { g.beginPath(); g.moveTo(-40, yc - bh / 2 + 26); g.lineTo(VW + 40, yc - bh / 2 - 26); g.lineTo(VW + 40, yc + bh / 2 - 26); g.lineTo(-40, yc + bh / 2 + 26); g.closePath(); };
  band(); g.fillStyle = lg(g, 0, 0, VW, 0, [[0, 'rgba(8,4,24,.92)'], [.45, c2 + 'dd'], [1, 'rgba(8,4,24,.92)']]); g.fill();
  g.save(); band(); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .25; g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) g.fillRect(((i * 97 + t * 900) % (VW + 200)) - 100, yc - 70 + (i * 37) % 140, 80 + (i * 13) % 60, 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const sp = SPR.p.ult || SPR.p.idle; if (sp) put(g, sp, VW * .26 + t * 30, yc + 150, 1, 1.15, 0); g.restore();
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, yc - bh / 2 + 26); g.lineTo(VW + 40, yc - bh / 2 - 26); g.moveTo(-40, yc + bh / 2 + 26); g.lineTo(VW + 40, yc + bh / 2 - 26); g.stroke();
  const tx0 = VW * .62 - t * 20; glw(g, tx0, yc, 150, c2, .5); g.font = '400 13px ' + FONT_K; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.globalAlpha = .85; g.fillText('ULTIMATE', tx0, yc - 30);
  g.globalAlpha = 1; const sc = 1 + Math.max(0, .25 - t) * 2; g.save(); g.translate(tx0, yc + 14); g.scale(sc, sc); g.font = '400 40px ' + FONT_K; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(c.ult.name, 0, 0); g.fillStyle = '#ffffff'; g.fillText(c.ult.name, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.fillStyle = c2; g.fillText(c.ult.name, 0, 0); g.restore();
  g.restore();
}
function drawArea(g, f, u) {
  const a = f.a, c = G.c.col; g.save(); g.translate(f.x, f.y);
  if (a.k === 'sword') { const drop = Math.min(1, f.t * 6); if (drop < 1) for (let i = 1; i < 7; i++) glw(g, 0, -360 * (1 - drop) - 120 - i * 50, 40 - i * 4, hexA(c), .5); glw(g, 0, -150, 90 * (1 - u), hexA(c), .3); g.save(); g.translate(0, -360 * (1 - drop)); g.shadowColor = c; g.shadowBlur = 30; g.globalAlpha = 1 - Math.max(0, u - .6) / .4; shape(g, [[-18, -40], [18, -40], [14, -300], [0, -340], [-14, -300]], lg(g, -18, 0, 18, 0, [[0, '#bfefff'], [.5, '#ffffff'], [1, '#7fd8ff']]), .1); g.fillStyle = '#d9b45a'; g.fillRect(-40, -46, 80, 12); g.restore(); }
  if (a.k === 'meteor') { const drop = Math.min(1, f.t * 3); g.save(); g.translate(-200 * (1 - drop), -380 * (1 - drop)); g.globalAlpha = 1 - Math.max(0, u - .5) * 2; if (drop < 1) for (let i = 1; i <= 8; i++) glw(g, -i * 22, -20 - i * 42, 50 - i * 4, i < 3 ? '#ffb347' : '#ff5a1e', .5 - i * .04); glw(g, 0, -20, 110, '#ff6a1e', .8); glw(g, 0, -20, 55, '#ffd08a', 1); glw(g, 0, -20, 24, '#ffffff', 1); g.restore(); if (drop >= 1) { const v = Math.min(1, (f.t - 1 / 3) * 3); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - v) * .9; g.strokeStyle = '#ffd08a'; g.lineWidth = 10 * (1 - v) + 2; g.beginPath(); g.ellipse(0, 0, 60 + v * 160, 18 + v * 46, 0, 0, TAU); g.stroke(); g.restore(); } }
  if (a.k === 'giant') { const al = 1 - Math.max(0, u - .6) / .4, s = Math.min(1, f.t * 4) * 2.2, sp = SPR.p.c3b; g.globalAlpha = al;
    if (sp && ATL.sp[G.cls]) { glw(g, 0, -90 * s, 120 * s, '#7dff9a', .5 * al); g.save(); g.translate(0, -Math.max(0, .25 - f.t) * 600); put(g, sp, 0, 0, f.f || 1, .5 * s, .45); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * .35; put(g, sp, 0, 0, f.f || 1, .52 * s, 1); g.restore(); for (let i = 0; i < 6; i++) glw(g, Math.sin(i * 2.1 + f.t * 6) * 60 * s, -i * 30 * s, 14, '#7dff9a', al); }
    else { g.scale(s, s); g.shadowColor = '#7dff9a'; g.shadowBlur = 20; shape(g, [[0, -60], [16, -50], [16, -30], [30, -24], [22, -14], [16, -18], [18, 0], [6, 0], [0, -14], [-6, 0], [-18, 0], [-16, -18], [-22, -14], [-30, -24], [-16, -30], [-16, -50]], '#c8a878'); dot(g, 6, -46, 3, '#7dff9a'); } }
  if (a.k === 'ice') { const h = Math.min(1, f.t * 8) * 110; g.globalAlpha = 1 - Math.max(0, u - .7) / .3; g.shadowColor = '#bdf6ff'; g.shadowBlur = 16; for (let i = -1; i <= 1; i++) shape(g, [[i * 22 - 14, 0], [i * 22, -h * (i ? .7 : 1)], [i * 22 + 14, 0]], 'rgba(200,245,255,.85)', 0); }
  if (a.k === 'petal' || a.k === 'stars' || a.k === 'rain' || a.k === 'needles' || a.k === 'hex' || a.k === 'trap' || a.k === 'nova' || a.k === 'curse') {
    g.globalAlpha = 1 - u; const col = a.k === 'curse' || a.k === 'hex' || a.k === 'needles' ? '#7dff9a' : c;
    if (a.k === 'stars' || a.k === 'rain') { g.strokeStyle = '#fff'; g.shadowColor = col; g.shadowBlur = 12; g.lineWidth = 2; g.beginPath(); g.moveTo(-20 * (1 - u), -200 * (1 - u) - 30); g.lineTo(0, -10); g.stroke(); dot(g, 0, -10, 6 * (1 - u) + 2, col); }
    else { g.strokeStyle = col; g.lineWidth = 2.5; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.ellipse(0, 0, a.r * (.5 + u * .6), a.r * .3 * (.5 + u * .6), 0, 0, TAU); g.stroke(); if (a.k === 'petal') for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + f.t * 8; dot(g, Math.cos(an) * 30, -40 + Math.sin(an) * 30 - u * 30, 3, '#ffc6ee'); } }
  }
  g.restore();
}
/* ---------- HUD ---------- */
function hud(g) {
  const P = G.P, c = G.c, T0 = G.ch ? CH[G.ch].th : (THEME[G.room] || THEME[0]);
  g.save(); g.fillStyle = 'rgba(8,10,26,.72)'; g.beginPath(); g.roundRect(10, 10, 204, 52, 10); g.fill(); g.strokeStyle = c.col + '66'; g.lineWidth = 1; g.stroke();
  g.save(); g.beginPath(); g.arc(34, 36, 18, 0, TAU); g.fillStyle = '#121a38'; g.fill(); g.clip(); put(g, SPR['por_' + G.cls], 33, 80, 1, .3, 0); g.restore();
  g.strokeStyle = c.col; g.lineWidth = 1.5; g.beginPath(); g.arc(34, 36, 18, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.font = '400 11px ' + FONT_K; g.textAlign = 'left'; g.fillText(c.name + '  Lv.' + SV.lv[G.cls], 58, 24);
  bar(g, 58, 29, 148, 8, P.hp / G.st.hp, '#ff5e7e', '#ff9a6b'); bar(g, 58, 41, 148, 5, P.mp / G.st.mp, '#4f8bff', '#7df9ff');
  g.fillStyle = '#ffd166'; g.fillRect(58, 50, 148 * P.ult / 100, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(58 + 148 * P.ult / 100, 50, 148 * (1 - P.ult / 100), 3);
  g.font = '400 8px ' + FONT_K; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(Math.ceil(P.hp) + ' / ' + G.st.hp, 62, 36);
  if (G.pk && G.pk.length) { g.save(); g.font = '400 11px ' + FONT_K; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(6,3,14,.85)'; let n = 0; for (const q of G.pk) { const a = Math.min(1, q.t / .1, (1.2 - q.t) / .3); if (a <= 0) continue; g.globalAlpha = a * .92; const yy = 77 + n * 14, xx = 16 - (1 - Math.min(1, q.t / .1)) * 8; g.strokeText(q.s, xx, yy); g.fillStyle = q.col; g.fillText(q.s, xx, yy); n++; } g.restore(); } // 줍기 목록(11px, 1.2초, 최대 4줄)
  // 방 지도
  const mx = VW - 176; g.fillStyle = 'rgba(8,10,26,.72)'; g.beginPath(); g.roundRect(mx, 10, 166, 34, 8); g.fill();
  ROOMS.forEach((r, i) => { const bx = mx + 6 + i * 31.5, cur = i === G.room; g.fillStyle = cur ? c.col + '55' : i < G.room ? c.col + '22' : 'rgba(255,255,255,.05)'; g.beginPath(); g.roundRect(bx, 16, 28, 22, 4); g.fill(); g.strokeStyle = i === 4 ? '#ff4f8b' : cur ? c.col : 'rgba(255,255,255,.18)'; g.stroke(); g.fillStyle = cur ? '#fff' : 'rgba(255,255,255,.55)'; g.font = '400 11px ' + FONT_K; g.textAlign = 'center'; g.fillText(r.s || r.name.slice(0, 2), bx + 14, 31); });
  { const cl = (G.ch + 1) + '장 · ' + CH[G.ch].name; g.textAlign = 'right'; g.font = '400 ' + Math.max(10.5, 12 / lay.s) + 'px ' + FONT_K; const cw2 = g.measureText(cl).width; g.fillStyle = 'rgba(8,10,26,.8)'; g.beginPath(); g.roundRect(VW - 70 - cw2, 47, cw2 + 64, 16, 6); g.fill(); g.fillStyle = CH[G.ch].col; g.fillText(cl, VW - 64, 59); } /* 장 이름: 뒤 효과에 묻히지 않게 바탕 */
  g.textAlign = 'right'; g.font = '400 10.5px ' + FONT_N; g.fillStyle = 'rgba(255,255,255,.75)'; const tt = Math.floor(G.t); g.fillText(Math.floor(tt / 60) + ':' + String(tt % 60).padStart(2, '0'), VW - 12, 59);
  // 콤보
  const cutOn = !!(G.bossCut && G.boss && !G.talk); if (G.combo > 2 && !cutOn) { g.save(); g.translate(VW - 20, 96); const pop = 1 + Math.max(0, .25 - (2 - G.comboT)) * 2; g.scale(pop, pop); g.textAlign = 'right'; g.font = 'italic 400 34px ' + FONT_K; g.shadowColor = c.col; g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(G.combo, -28, 0); g.shadowBlur = 0; g.font = '400 11px ' + FONT_K; g.fillStyle = c.col; g.fillText('HIT', 0, -2); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(-100, 6, 100, 2); g.fillStyle = c.col; g.fillRect(-100 * G.comboT / 2, 6, 100 * G.comboT / 2, 2); g.restore(); }
  // 방 평가
  if (G.rank && G.rank.t > 0 && !cutOn) { g.save(); const u = 2.4 - G.rank.t, st = u < .14 ? 2.4 - u / .14 * 1.4 : 1 + Math.max(0, .1 - (u - .14)) * 1.5; g.globalAlpha = Math.min(1, G.rank.t * 2, u * 10); g.textAlign = 'center'; // 방 평가 도장: 커졌다 쾅 줄고 + 3칸 기준
    g.font = '400 14px ' + FONT_K; g.fillStyle = '#fff'; g.fillText('방 정리!', VW / 2, 116); g.save(); g.translate(VW / 2, 154); g.scale(st, st); g.rotate(-.08); g.font = '400 54px ' + FONT_K; g.textBaseline = 'middle'; g.shadowColor = '#ffb703'; g.shadowBlur = 20; g.fillStyle = '#ffd166'; g.fillText(G.rank.r, 0, 4); g.shadowBlur = 0; g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); g.restore();
    if (G.rank.c && u > .25) { const lab = ['빠르게', '안 맞기', '30콤보']; g.font = '400 11px ' + FONT_K; for (let i = 0; i < 3; i++) { const ok = G.rank.c[i], cx2 = VW / 2 + (i - 1) * 72; g.globalAlpha = Math.min(1, (u - .25 - i * .12) * 6, G.rank.t * 2); if (g.globalAlpha <= 0) continue; g.fillStyle = ok ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect(cx2 - 33, 196, 66, 20, 6); g.fill(); g.fillStyle = ok ? '#ffd166' : '#9a94b8'; g.fillText((ok ? '✓ ' : '✗ ') + lab[i], cx2, 210); } }
    g.restore(); }
  if (G.hatch > 0 && !(G.rank && G.rank.t > 0)) { g.save(); g.globalAlpha = Math.min(1, G.hatch); g.textAlign = 'center'; g.font = '400 13px ' + FONT_K; const ht2 = '🥚 알에서 꼬마 동료 \'뭉치\'가 태어났어요!', hw2 = g.measureText(ht2).width + 24; g.fillStyle = 'rgba(8,10,24,.82)'; g.beginPath(); g.roundRect(VW / 2 - hw2 / 2, 104, hw2, 22, 8); g.fill(); g.fillStyle = '#ffd6f5'; g.fillText(ht2, VW / 2, 119.5); g.restore(); } // r4: 바닥 한가운데(적 위) 대신 방 이름 간판 바로 아래 띠로
  const rtT = (G.rtT || 0); if (!G.talk && !(G.rank && G.rank.t > 0) && rtT < 3.1 && !G.R.boss && !G.ending) { const lb = G.ch ? G.R.name : (THEME[G.room] || THEME[0]).sign; if (lb) { g.save(); g.globalAlpha = Math.min(1, rtT * 4, (3.1 - rtT) / .6); g.font = '400 15px ' + FONT_K; const w = Math.max(150, g.measureText(lb).width + 34); g.fillStyle = 'rgba(8,10,24,.88)'; g.beginPath(); g.roundRect(VW / 2 - w / 2, 70, w, 30, 7); g.fill(); g.shadowColor = T0.stripe; g.shadowBlur = 10; g.strokeStyle = T0.stripe; g.lineWidth = 1.5; g.stroke(); g.shadowBlur = 0; g.fillStyle = '#f4f0ff'; g.textAlign = 'center'; g.fillText(lb, VW / 2, 91); g.restore(); } } // 방 이름: 2.5초 뒤 사라짐
  if (G.tipT > 0 && G.R.tip && !G.talk && !cutOn && !(G.boss && G.boss.core > 0) && !(G.rank && G.rank.t > 0) && (G.R.boss || rtT >= 3.1)) { g.save(); g.globalAlpha = Math.min(1, G.tipT, G.R.boss ? 1 : (rtT - 3.1) * 4); g.fillStyle = 'rgba(4,6,16,.9)'; g.font = '400 ' + Math.max(12, 12.5 / lay.s) + 'px ' + FONT_K; const w = Math.min(VW - 16, g.measureText(G.R.tip).width + 28), ty = G.R.boss ? 110 : 74; g.beginPath(); /* 방 이름이 사라진 뒤 그 자리에(배경 간판과 안 겹침) */ g.roundRect(VW / 2 - w / 2, ty, w, 22, 8); g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText(G.R.tip, VW / 2, ty + 15); g.restore(); } // 안내 띠: 방 이름·HP 패널 아래
  if (G.P.ghost && G.mode === 'play' && !G.talk && !cutOn) { let by = 0; for (const p of NET.peers.values()) if (p.rv && p.rv.to === NET.id) by = Math.max(by, p.rv.p / 100); const m2 = by > 0 ? '동료가 살리는 중…' : '쓰러졌어요 · 동료가 살려 줄 때까지 기다려요', gy = (G.R.boss ? 110 : 74) + 26; g.save(); g.font = '400 ' + Math.max(12, 12.5 / lay.s) + 'px ' + FONT_K; const w = Math.min(VW - 16, g.measureText(m2).width + 28); g.fillStyle = 'rgba(40,6,22,.88)'; g.beginPath(); g.roundRect(VW / 2 - w / 2, gy, w, 22, 8); g.fill(); g.strokeStyle = 'rgba(255,179,198,.5)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#ffb3c6'; g.textAlign = 'center'; g.fillText(m2, VW / 2, gy + 15); g.restore(); } // r7: 쓰러짐 안내 — 안내 띠 바로 아래 고정 자리
  // 보스 체력
  if (G.boss && !G.boss.dead && G.boss.st !== 'enter' && G.mode !== 'dying') { const b = G.boss, w = Math.min(340, VW - 260), bx = (VW - w) / 2; g.fillStyle = 'rgba(12,6,14,.78)'; g.beginPath(); g.roundRect(bx - 8, 68, w + 16, 36, 8); g.fill(); g.fillStyle = '#ffd0d8'; g.font = '400 13px ' + FONT_K; g.textAlign = 'left'; g.fillText(ET[b.t].name + (b.ph2 ? ' · 분노' : ''), bx, 84); if (b.core > 0) { g.textAlign = 'right'; g.fillStyle = '#ffd166'; g.fillText('코어 노출! 지금 때려요', bx + w, 84); } bar(g, bx, 90, w, 8, b.hp / b.mhp, '#ff2244', '#ff8a3d'); } // 보스 바: HP 패널 아래
  g.restore();
  if (cutOn) return; // 보스 등장 컷 동안 조작 버튼·배지 숨김
  if (touch.on) drawTouch(g); else skillBar(g);
}
function bar(g, bx, by, bw, bh, v, c1, c2) { v = clamp(v, 0, 1); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.roundRect(bx, by, bw, bh, bh / 2); g.fill(); if (v > 0) { g.fillStyle = lg(g, bx, 0, bx + bw, 0, [[0, c1], [1, c2]]); g.beginPath(); g.roundRect(bx, by, Math.max(bh, bw * v), bh, bh / 2); g.fill(); } }
let tBA = 1; // 폰 버튼 투명도(전투 중 반투명, 누르는 버튼은 진하게)
function skBtn(g, bx, by, r, i, key) {
  const P = G.P, c = G.c, s = i < 4 ? c.sk[i] : null, cd = s ? Math.max(0, P.cd[i]) / s.cd : 0, ok = s ? P.mp >= s.mp : P.ult >= 100;
  g.save(); if (tBA < .6) g.globalAlpha = .5; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fillStyle = 'rgba(10,12,30,.82)'; g.fill(); g.strokeStyle = s ? c.col : '#ffd166'; g.globalAlpha = (ok ? 1 : .45) * tBA; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = s ? c.col : '#ffd166'; g.font = '400 ' + (r * .9) + 'px ' + FONT_K; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!(cd > 0)) g.fillText(s ? s.icon : '★', bx, by + 1); // 쿨타임 중엔 숫자만
  if (!s) { g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, r + 2, -Math.PI / 2, -Math.PI / 2 + TAU * P.ult / 100); g.stroke(); }
  g.globalAlpha = tBA; if (cd > 0) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + TAU * cd); g.fill(); g.fillStyle = '#fff'; g.font = '400 ' + Math.max(11, r * .6) + 'px ' + FONT_K; g.fillText(P.cd[i] >= 1 ? Math.ceil(P.cd[i]) : P.cd[i].toFixed(1), bx, by + 1); }
  if (key) { const kz = Math.max(9, 12.5 / lay.s); g.fillStyle = '#fff'; g.font = '400 ' + kz + 'px ' + FONT_N; g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(key, bx, by + r + 3 + kz / 2); g.fillText(key, bx, by + r + 3 + kz / 2); }
  g.restore();
}
function skillBar(g) { const y = VH - 36, x0 = VW / 2 - 100, ovr = (sx, fy) => sx > x0 - 34 && sx < x0 + 218 && fy > y - 22; let bov = ovr(G.P.x - G.camX, G.P.y - G.P.z); if (!bov) for (const e of G.en) if (!e.dead && ovr(e.x - G.camX, e.y - (e.z || 0))) { bov = true; break; } /* r6: 맨 아랫줄에 선 캐릭터 다리가 단추 줄에 닿으면 단추를 옅게(폰 이동 패드 sov 와 같은 방식) */ tBA = bov ? .55 : 1; ['A', 'S', 'D', 'F'].forEach((k, i) => skBtn(g, x0 + i * 42, y, 15, i, k)); skBtn(g, x0 + 4 * 42 + 14, y, 17, 4, 'V'); tBA = 1; g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '400 ' + Math.max(9, 12.5 / lay.s) + 'px ' + FONT_K; g.textAlign = 'left'; g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText('←→↑↓ 이동 · Z 공격 · X 점프 · C 대시', 12, VH - 8); g.fillText('←→↑↓ 이동 · Z 공격 · X 점프 · C 대시', 12, VH - 8); }
function touchLayout() { const r = VW - 64, b = VH - 62, A = (deg, R) => [r + Math.cos(deg * Math.PI / 180) * R, b + Math.sin(deg * Math.PI / 180) * R]; return { atk: [r, b, 34], s0: [...A(175, 80), 20], s1: [...A(205, 80), 20], s2: [...A(235, 80), 20], s3: [...A(265, 80), 20], dash: [...A(296, 80), 18], jump: [r - 110, b + 42, 20], ult: [r - 166, b + 20, 21], ...(G && revTarget() ? { rev: [r - 150, b - 92, 26] } : {}) }; }
function drawTouch(g) {
  const T = touchLayout();
  if (T.rev) { const [bx, by, r] = T.rev, pu = .5 + .5 * Math.sin(G.t * 6); g.save(); g.fillStyle = 'rgba(20,60,36,.85)'; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(107,255,154,' + (.6 + .4 * pu) + ')'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#fff'; g.font = '400 10px ' + FONT_K; g.textAlign = 'center'; g.fillText('💚 살리기', bx, by + 4); g.restore(); }
  const scx = touch.stick ? touch.stick.x0 : 80, scy = touch.stick ? touch.stick.y0 : VH - 80; let sov = Math.hypot(G.P.x - G.camX - scx, G.P.y - G.P.z - 34 - scy) < 78; if (!sov) for (const e of G.en) if (!e.dead && Math.hypot(e.x - G.camX - scx, e.y - 34 - scy) < 78) { sov = true; break; } // 이동 패드 밑에 캐릭터가 있으면 더 옅게
  g.lineWidth = 1.5; if (touch.stick) { const s = touch.stick; g.fillStyle = 'rgba(255,255,255,' + (sov ? .03 : .05) + ')'; g.beginPath(); g.arc(s.x0, s.y0, 46, 0, TAU); g.fill(); g.strokeStyle = 'rgba(125,249,255,' + (sov ? .14 : .24) + ')'; g.stroke(); g.fillStyle = 'rgba(125,249,255,' + (sov ? .16 : .28) + ')'; g.beginPath(); g.arc(s.x0 + s.dx * 34, s.y0 + s.dy * 34, 20, 0, TAU); g.fill(); }
  else { g.fillStyle = 'rgba(255,255,255,.03)'; g.beginPath(); g.arc(80, VH - 80, 46, 0, TAU); g.fill(); g.strokeStyle = 'rgba(125,249,255,' + (sov ? .08 : .12) + ')'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.font = '400 11px ' + FONT_K; g.textAlign = 'center'; g.fillText('◀ 끌어서 이동 ▶', 80, VH - 22); }
  const prs = Object.values(touch.btn), fight = G.en.some(e => !e.dead && !e.crate), bu = G.boss && !G.boss.dead && G.boss.t === 'boss' && G.boss.x - G.camX + (G.boss.f > 0 ? 130 : 97) > VW - 215 && G.boss.x - G.camX < VW + 130, bcx = G.boss && !G.boss.dead && G.boss.core > 0 ? (G.boss.segs && G.boss.segs[2] ? G.boss.segs[2].x : G.boss.x) - G.camX : -1, eu = G.en.some(e => !e.dead && !e.crate && !isB(e) && e.x - G.camX > VW - 225 && e.x - G.camX < VW + 30), bu2 = bu || eu || (bcx > VW - 225 && bcx < VW + 50), BA = k => prs.includes(k) ? 1 : bu2 ? .5 : fight ? .72 : .9; /* 감독관 3차: 일반 적이 버튼 구역에 있을 때도 버튼을 옅게(등장 위치를 예전대로 되돌려서 적이 버튼 뒤에서 걸어 나옴) */ // r4: 보스 머리가 버튼 구역에 들어오면 버튼을 더 옅게 · r5: 드러난 코어가 버튼 구역에 있을 때도 // 적은 오른쪽에서 오니 버튼 너머가 보이게
  for (const e of G.en) { if (e.dead || e.crate || isB(e) || e.x - G.camX <= VW - 30) continue; const pu = .5 + .5 * Math.sin(G.t * 7 + (e.id || 0)), yy = clamp(e.y - (e.z || 0) - 44, 78, VH - 24); g.save(); g.globalAlpha = .6 + .35 * pu; g.translate(VW - 236 + pu * 4, yy); g.fillStyle = (ET[e.t] && ET[e.t].rim) || '#ff5e7e'; g.strokeStyle = 'rgba(6,3,14,.9)'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-7, -8); g.lineTo(6, 0); g.lineTo(-7, 8); g.lineTo(-3, 0); g.closePath(); g.stroke(); g.fill(); g.restore(); } // 감독관 3차: 화면 오른쪽 밖에서 걸어 들어오는 적을 버튼 무리 왼쪽 끝 화살표로 알림(그림만, 판정과 무관). 화면 안 버튼 구역에 들어온 적은 버튼을 옅게 해서 보이게 함
  const [ax, ay, ar] = T.atk; g.save(); g.globalAlpha = BA('atk'); g.beginPath(); g.arc(ax, ay, ar, 0, TAU); g.fillStyle = rg(g, ax, ay - 10, 4, ar, [[0, G.c.col + '99'], [1, 'rgba(20,10,40,.8)']]); g.fill(); g.strokeStyle = G.c.col; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '400 13px ' + FONT_K; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText('공격', ax, ay + 4); g.fillText('공격', ax, ay + 4); g.restore();
  for (const [k, lab] of [['jump', '점프'], ['dash', '대시']]) { const [bx, by, r] = T[k]; g.globalAlpha = BA(k); g.fillStyle = 'rgba(10,12,30,.75)'; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke(); g.fillStyle = '#fff'; g.font = '400 12px ' + FONT_K; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(lab, bx, by + 4); g.fillText(lab, bx, by + 4); }
  g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const [bx, by, r] = T['s' + i]; tBA = BA('s' + i); skBtn(g, bx, by, r, i); } const [ux, uy, ur] = T.ult; tBA = BA('ult'); skBtn(g, ux, uy, ur, 4); tBA = 1;
}
/* =================== 2~4장 그리기: 배경·함정·보스·대화 =================== */
/* 보스방 무대(BK 11/15): 보스마다 어울리는 배경 그림. 가운데 위(방 이름판 자리)는 비워 둔다 */
function bossArena(g, W, Hh, kind) {
  let sd = 991; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  g.save(); g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, 'rgba(0,0,0,.55)'], [.6, 'rgba(0,0,0,.15)'], [1, 'rgba(0,0,0,.35)']]); g.fillRect(0, 0, W, Hh);
  if (kind === 'boss') { // 폐선 기지 끝: 거대한 터널 입구와 회전 경고등
    g.fillStyle = 'rgba(40,6,14,.55)'; g.fillRect(0, 0, W, Hh);
    { // 먼 실루엣 한 겹(터널 돔 뒤): 버려진 객차 더미·크레인·철탑, 붉은 표시등 몇 개
      g.fillStyle = 'rgba(14,3,8,.92)'; for (const [x0, y0, w, h, a] of [[150, 150, 150, 40, -.05], [300, 120, 130, 36, .08], [-20, 140, 140, 44, .03], [560, 136, 110, 40, -.06]]) { g.save(); g.translate(x0 + w / 2, y0 + h / 2); g.rotate(a); g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(60,14,26,.8)'; for (let wx = -w / 2 + 8; wx < w / 2 - 14; wx += 18) g.fillRect(wx, -h / 2 + 7, 10, 9); g.fillStyle = 'rgba(14,3,8,.92)'; g.restore(); }
      g.fillRect(372, 38, 6, 120); g.fillRect(330, 38, 120, 5); g.strokeStyle = 'rgba(14,3,8,.92)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(372, 48 + k * 18); g.lineTo(378, 58 + k * 18); } g.moveTo(440, 43); g.lineTo(440, 92); g.stroke();
      for (const tx0 of [40, 610]) { g.beginPath(); g.moveTo(tx0 - 16, 170); g.lineTo(tx0, 30); g.lineTo(tx0 + 16, 170); g.closePath(); g.fill(); }
      for (const [lx, ly] of [[40, 34], [610, 34], [377, 36], [228, 132]]) { g.fillStyle = 'rgba(255,40,70,.9)'; g.fillRect(lx - 1.5, ly - 1.5, 3, 3); g.fillStyle = 'rgba(255,40,70,.18)'; g.beginPath(); g.arc(lx, ly, 7, 0, TAU); g.fill(); }
      g.fillStyle = lg(g, 0, 120, 0, 190, [[0, 'rgba(40,6,14,0)'], [1, 'rgba(40,6,14,.7)']]); g.fillRect(0, 120, W, 70); } // 아래 안개로 돔과 분리
    for (const [tx, r] of [[520, 120], [96, 84]]) { g.fillStyle = rg(g, tx, Hh - 20, r * .3, r, [[0, '#000'], [.75, '#05020a'], [1, 'rgba(60,20,30,0)']]); g.beginPath(); g.ellipse(tx, Hh - 10, r, r * 1.05, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = '#3a2430'; g.lineWidth = 9; g.beginPath(); g.ellipse(tx, Hh - 10, r, r * 1.05, 0, Math.PI, TAU); g.stroke(); g.strokeStyle = '#ff2244'; g.lineWidth = 2; g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1;
      for (let a = 0; a < 9; a++) { const an = Math.PI + a / 8 * Math.PI; g.fillStyle = '#5a3a44'; g.fillRect(tx + Math.cos(an) * r - 4, Hh - 10 + Math.sin(an) * r * 1.05 - 4, 8, 8); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, tx, Hh - 40, 0, r * .7, [[0, 'rgba(255,40,70,.45)'], [1, 'rgba(255,40,70,0)']]); g.beginPath(); g.arc(tx, Hh - 40, r * .7, 0, TAU); g.fill(); g.restore(); }
    for (let x = 0; x < W; x += 40) { g.fillStyle = (x / 40) % 2 ? '#ffcc33' : '#1a1012'; g.beginPath(); g.moveTo(x, Hh - 12); g.lineTo(x + 20, Hh - 12); g.lineTo(x + 40, Hh); g.lineTo(x + 20, Hh); g.fill(); }
    for (const lx of [40, 250, 410, 610]) { g.fillStyle = '#2a1018'; g.fillRect(lx - 7, 40, 14, 10); dot(g, lx, 54, 6, '#ff2244'); }
  } else if (kind === 'spider') { // 폭풍 치는 옥상: 쓰러진 거대 간판과 거미줄 케이블
    g.fillStyle = 'rgba(30,0,40,.45)'; g.fillRect(0, 0, W, Hh);
    g.save(); g.translate(500, 150); g.rotate(-.22); g.fillStyle = '#100616'; g.fillRect(-120, -60, 240, 110); g.strokeStyle = '#ff5ad8'; g.lineWidth = 3; g.shadowColor = '#ff5ad8'; g.shadowBlur = 14; g.strokeRect(-112, -52, 224, 94);
    g.font = '700 38px ' + FONT_K; g.textAlign = 'center'; g.fillStyle = '#ff8ae6'; g.fillText('균 열 세 일', 0, 6); g.shadowBlur = 0; g.fillStyle = '#05020a'; g.beginPath(); g.moveTo(40, -60); g.lineTo(78, -10); g.lineTo(52, 50); g.lineTo(120, 50); g.lineTo(120, -60); g.fill(); g.restore();
    g.strokeStyle = 'rgba(230,200,255,.28)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, 20 + i * 9); g.quadraticCurveTo(110, 70 + i * 14, 220, 10 + i * 6); g.stroke(); g.beginPath(); g.moveTo(W, 30 + i * 10); g.quadraticCurveTo(W - 90, 80 + i * 12, W - 200, 12 + i * 5); g.stroke(); }
    for (const [cx0, cy0] of [[60, 60], [W - 70, 70]]) for (let k = 1; k < 5; k++) { g.beginPath(); for (let a = 0; a <= 8; a++) { const an = a / 8 * TAU, rr = k * 14; g.lineTo(cx0 + Math.cos(an) * rr, cy0 + Math.sin(an) * rr * .7); } g.stroke(); }
  } else if (kind === 'hydra') { // 심해 데이터 센터 심장부: 거대 서버 코어와 늘어진 케이블
    g.fillStyle = 'rgba(0,20,40,.45)'; g.fillRect(0, 0, W, Hh);
    const cx0 = 520; g.fillStyle = lg(g, cx0 - 70, 0, cx0 + 70, 0, [[0, '#04101c'], [.5, '#14344c'], [1, '#04101c']]); g.fillRect(cx0 - 70, 20, 140, Hh - 20);
    for (let y = 40; y < Hh - 10; y += 22) { g.fillStyle = 'rgba(80,220,255,.55)'; g.fillRect(cx0 - 66, y, 132, 2); for (let x = cx0 - 60; x < cx0 + 60; x += 10) if (R() < .5) { g.fillStyle = R() < .3 ? '#ff5ad8' : '#4fd8ff'; g.fillRect(x, y + 6, 4, 3); } }
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, cx0, 120, 0, 120, [[0, 'rgba(80,220,255,.45)'], [1, 'rgba(80,220,255,0)']]); g.fillRect(cx0 - 140, 0, 280, Hh); g.restore();
    g.strokeStyle = '#0a1a26'; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const x0 = 20 + i * 52 + R() * 20; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + 20, 70 + R() * 50, x0 + R() * 40 - 20, 120 + R() * 60); g.stroke(); }
    g.strokeStyle = 'rgba(79,216,255,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(26 + i * 52, 0); g.lineTo(26 + i * 52, 30 + (i % 3) * 20); g.stroke(); }
  } else { // 균열 군주: 깨진 하늘의 큰 틈과 떠 있는 섬
    g.fillStyle = 'rgba(10,0,30,.5)'; g.fillRect(0, 0, W, Hh);
    g.save(); g.translate(500, 110); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, 0, 0, 0, 150, [[0, 'rgba(200,140,255,.55)'], [1, 'rgba(120,60,255,0)']]); g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill();
    g.fillStyle = '#f4ecff'; g.beginPath(); g.moveTo(-6, -100); for (let i = 0; i < 10; i++) g.lineTo((i % 2 ? 22 : -14) + R() * 8, -100 + i * 22); g.lineTo(4, 120); for (let i = 9; i >= 0; i--) g.lineTo((i % 2 ? 6 : -30) + R() * 8, -100 + i * 22); g.fill(); g.restore();
    g.strokeStyle = 'rgba(230,210,255,.45)'; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const a = R() * TAU, l = 40 + R() * 90; g.beginPath(); g.moveTo(500, 110); g.lineTo(500 + Math.cos(a) * l, 110 + Math.sin(a) * l * .7); g.stroke(); }
    for (const [ix, iy, w] of [[80, 70, 70], [190, 130, 46], [600, 40, 40]]) { g.fillStyle = '#1a1030'; g.beginPath(); g.moveTo(ix - w / 2, iy); g.lineTo(ix + w / 2, iy); g.lineTo(ix + w * .1, iy + w * .7); g.lineTo(ix - w * .2, iy + w * .5); g.fill(); g.fillStyle = '#4a6a5a'; g.fillRect(ix - w / 2, iy - 4, w, 5); }
  }
  g.restore();
}
// 보스방 움직이는 분위기(매 프레임, 배경 위·바닥 아래)
function bossAmb(g, kind, cy) {
  const t = G.t, Hh = FY0; g.save(); g.globalCompositeOperation = 'lighter';
  const col = { boss: '#ff3355', spider: '#ff5ad8', hydra: '#4fd8ff', echo: '#c48aff' }[kind] || '#ff3355';
  for (let i = 0; i < 18; i++) { const k = ((t * .25 + i * .137) % 1), x = (i * 97 + Math.sin(t + i) * 20) % VW, y = Hh - k * Hh; glw(g, x, y + cy, 2.5 + (i % 3), col, (1 - k) * .7); }
  if (kind === 'boss') for (const lx of [40, 250, 410, 610]) { const a = t * 3 + lx; g.fillStyle = 'rgba(255,40,70,' + (.12 + .1 * Math.sin(a)) + ')'; g.beginPath(); g.moveTo(lx, 54 - (BGH - FY0) + cy); g.lineTo(lx + Math.cos(a) * 160 - 40, Hh + cy); g.lineTo(lx + Math.cos(a) * 160 + 40, Hh + cy); g.fill(); }
  if (kind === 'spider') { const p = (t % 4.2); if (p < .18) { g.fillStyle = 'rgba(230,200,255,' + (.35 * (1 - p / .18)) + ')'; g.fillRect(0, 0, VW, Hh + cy); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); let bx = 80 + ((t / 4.2 | 0) * 173) % (VW - 160), by = 0; g.moveTo(bx, by); while (by < 120) { bx += rnd(-18, 18); by += rnd(10, 22); g.lineTo(bx, by + cy); } g.stroke(); } }
  if (kind === 'hydra') for (let i = 0; i < 10; i++) { const x = (i * 71 + 30) % VW, y = ((t * 90 + i * 53) % (Hh + 40)) - 40; g.fillStyle = 'rgba(79,216,255,.18)'; g.fillRect(x, y + cy, 2, 30); }
  if (kind === 'echo') { const pu = .5 + .5 * Math.sin(t * 2.4); glw(g, 500, 110 - (BGH - FY0) + cy, 90 + pu * 30, '#b07aff', .25); for (let i = 0; i < 8; i++) { const a = t * .4 + i * .8, x = (i * 89 + t * 14) % VW, y = 40 + Math.sin(a) * 30 + i * 12; g.fillStyle = 'rgba(220,200,255,.35)'; g.save(); g.translate(x, y + cy); g.rotate(a); g.fillRect(-5, -2, 10, 4); g.restore(); } }
  g.restore();
}
function buildBg2(ch, ri) {
  const C = CH[ch], T = C.th, k = lay.s * lay.dpr, W = 640, Hh = BGH, c = mkc(W * k, Hh * k), g = c.getContext('2d'); g.scale(k, k);
  let sd = ch * 97 + ri * 13 + 7; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, boss = !!C.rooms[ri].boss;
  if (C.bg === 'roof') bgRoof(g, W, Hh, R, boss); else if (C.bg === 'server') bgServer(g, W, Hh, R, boss); else bgSky(g, W, Hh, R, boss);
  if (boss) bossArena(g, W, Hh, C.rooms[ri].boss);
  // 방 이름 표지판
  // 방 이름은 배경에 박지 않고 HUD 에서 2.5초 보여 준 뒤 사라진다(roomTitle)
  if (boss) { g.fillStyle = rg(g, 540, 110, 0, 140, [[0, 'rgba(255,40,90,.28)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, Hh); g.save(); g.translate(560, 70); g.shadowColor = '#ff4f8b'; g.shadowBlur = 18; shape(g, [[0, -40], [6, -18], [2, 0], [8, 22], [0, 40], [-5, 20], [-2, 0], [-8, -20]], lg(g, 0, -40, 0, 40, [[0, '#ffd0e0'], [1, '#ff4f8b']]), .3); g.restore(); }
  return c;
}
function bgRoof(g, W, Hh, R, boss) {
  g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, '#0a0420'], [.55, '#3a1450'], [.9, '#7a2a6a'], [1, '#2a1030']]); g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (.2 + R() * .6) + ')'; g.fillRect(R() * W, R() * 90, 1.2, 1.2); }
  g.save(); g.shadowColor = '#ffe8f6'; g.shadowBlur = 24; g.fillStyle = '#fff2fa'; g.beginPath(); g.arc(520, 42, 16, 0, TAU); g.fill(); g.restore();
  g.fillStyle = 'rgba(58,20,80,.9)'; g.beginPath(); g.arc(526, 38, 14, 0, TAU); g.fill();
  // 먼 빌딩
  for (let x = -10; x < W; x += 34 + R() * 30) { const w = 30 + R() * 34, h = 60 + R() * 90, y = 182 - h; g.fillStyle = '#1c0d30'; g.fillRect(x, y, w, h + 60);
    for (let wy = y + 8; wy < 180; wy += 11) for (let wx = x + 5; wx < x + w - 5; wx += 9) if (R() < .35) { g.fillStyle = R() < .5 ? 'rgba(255,214,120,.55)' : 'rgba(255,120,220,.4)'; g.fillRect(wx, wy, 4, 5); } }
  // 가까운 건물 + 네온 간판
  const words = ['야식', '분식', '24시', '만두', '노래', '네온', '떡볶이', '오락실'];
  for (let x = 0; x < W; x += 110 + R() * 40) { const w = 80 + R() * 30, h = 40 + R() * 40, y = 196 - h; g.fillStyle = '#120818'; g.fillRect(x, y, w, h + 50);
    if (R() < .8 && (x + w < 245 || x > 410)) { const sc = ['#ff5ad8', '#7df9ff', '#ffd166', '#6bff9a'][(R() * 4) | 0], sw = 50, sx = x + (w - sw) / 2, sy = y - 26; g.save(); g.fillStyle = 'rgba(10,6,20,.9)'; g.beginPath(); g.roundRect(sx, sy, sw, 20, 4); g.fill(); g.shadowColor = sc; g.shadowBlur = 12; g.strokeStyle = sc; g.lineWidth = 1.5; g.stroke(); g.fillStyle = sc; g.font = '700 11px ' + FONT_K; g.textAlign = 'center'; g.fillText(words[(R() * words.length) | 0], sx + sw / 2, sy + 14); g.restore(); g.fillStyle = '#2a2236'; g.fillRect(sx + 8, sy + 20, 2, 6); g.fillRect(sx + sw - 10, sy + 20, 2, 6); } }
  // 물탱크
  if (!boss) { g.fillStyle = lg(g, 40, 0, 110, 0, [[0, '#2a2a40'], [.5, '#4a4a66'], [1, '#22223a']]); g.beginPath(); g.roundRect(40, 120, 70, 56, 10); g.fill(); g.fillStyle = '#1a1a2a'; g.fillRect(48, 176, 4, 26); g.fillRect(98, 176, 4, 26); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(40, 134, 70, 2); g.fillRect(40, 160, 70, 2); }
  // 난간
  g.fillStyle = '#3a2a48'; for (let x = 0; x < W; x += 40) g.fillRect(x, 200, 4, 36); g.fillStyle = lg(g, 0, 198, 0, 204, [[0, '#8a6aa8'], [1, '#3a2a48']]); g.fillRect(0, 198, W, 5); g.fillStyle = '#4a3658'; g.fillRect(0, 218, W, 3);
}
function bgServer(g, W, Hh, R, boss) {
  g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, '#020812'], [.5, '#08182a'], [1, '#04101c']]); g.fillRect(0, 0, W, Hh);
  // 위쪽 배관
  for (const py of [14, 30]) { g.fillStyle = lg(g, 0, py - 5, 0, py + 5, [[0, '#2a4058'], [.5, '#4a6a88'], [1, '#18283a']]); g.fillRect(0, py - 5, W, 10); for (let x = 20; x < W; x += 90) { g.fillStyle = '#1a2a3c'; g.fillRect(x, py - 7, 8, 14); } }
  const port = x0 => { g.save(); g.translate(x0, 104); g.fillStyle = '#1a2a3c'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.clip();
    g.fillStyle = lg(g, 0, -33, 0, 33, [[0, '#0a3a6a'], [1, '#021428']]); g.fillRect(-40, -40, 80, 80);
    g.fillStyle = 'rgba(160,230,255,.12)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-30 + i * 22, -40); g.lineTo(-20 + i * 22, -40); g.lineTo(-4 + i * 22, 40); g.lineTo(-18 + i * 22, 40); g.fill(); }
    g.fillStyle = 'rgba(6,20,40,.9)'; for (let i = 0; i < 3; i++) { const fx = -20 + R() * 40, fy = -15 + R() * 30, s = .6 + R() * .6; g.beginPath(); g.ellipse(fx, fy, 9 * s, 4 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(fx + 8 * s, fy); g.lineTo(fx + 14 * s, fy - 4 * s); g.lineTo(fx + 14 * s, fy + 4 * s); g.fill(); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(200,240,255,.4)'; g.lineWidth = 1; g.beginPath(); g.arc(-25 + R() * 50, -25 + R() * 50, 1 + R() * 2.5, 0, TAU); g.stroke(); }
    g.restore(); g.strokeStyle = '#4a6a88'; g.lineWidth = 3; g.beginPath(); g.arc(x0, 104, 37, 0, TAU); g.stroke(); for (let a = 0; a < 8; a++) dot(g, x0 + Math.cos(a * TAU / 8) * 37, 104 + Math.sin(a * TAU / 8) * 37, 1.6, '#9ab8d8'); };
  // 서버 랙
  for (let x = 0; x < W; x += 80) {
    if (x === 160 || x === 480) { port(x + 40); continue; } if (x === 240 || x === 320) continue;
    g.fillStyle = lg(g, x + 6, 0, x + 70, 0, [[0, '#08121e'], [.5, '#10223a'], [1, '#08121e']]); g.fillRect(x + 6, 50, 64, Hh - 50); g.strokeStyle = '#1d3550'; g.lineWidth = 1; g.strokeRect(x + 6.5, 50.5, 63, Hh - 51);
    for (let y = 58; y < Hh - 6; y += 12) { g.fillStyle = '#0a1828'; g.fillRect(x + 10, y, 56, 9); for (let l = 0; l < 3; l++) if (R() < .7) { g.fillStyle = R() < .6 ? '#4fd8ff' : R() < .5 ? '#6bff9a' : '#ffd166'; g.globalAlpha = .5 + R() * .5; g.fillRect(x + 14 + l * 6, y + 3, 3, 3); g.globalAlpha = 1; } g.fillStyle = 'rgba(120,180,220,.12)'; g.fillRect(x + 40, y + 4, 22, 1); }
  }
  // 늘어진 케이블
  for (let i = 0; i < 6; i++) { const x0 = R() * W, x1 = x0 + 40 + R() * 90, sag = 30 + R() * 50; g.strokeStyle = ['#1e3a5a', '#3a2a5a', '#1a4a3a'][i % 3]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, 36); g.quadraticCurveTo((x0 + x1) / 2, 36 + sag * 2, x1, 36); g.stroke(); }
  if (!boss) { // r7: 랙 사이 빈 벽에 굵은 냉각 배관 3개(이음 테·성에·밸브) — 배경 타일에 한 번 구움
    for (const [px, pw] of [[262, 18], [304, 26], [352, 16]]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(px + pw / 2, 36, 5, Hh - 36);
      g.fillStyle = lg(g, px - pw / 2, 0, px + pw / 2, 0, [[0, '#0b2236'], [.28, '#4f93b8'], [.42, '#9fd8ee'], [.6, '#1d4a68'], [1, '#061420']]); g.fillRect(px - pw / 2, 36, pw, Hh - 36);
      for (let y = 58; y < Hh; y += 62) { g.fillStyle = lg(g, px - pw / 2 - 3, 0, px + pw / 2 + 3, 0, [[0, '#122c42'], [.35, '#6aa6c6'], [1, '#081826']]); g.fillRect(px - pw / 2 - 3, y, pw + 6, 9); g.fillStyle = 'rgba(200,240,255,.5)'; g.fillRect(px - pw / 2, y + 1, pw * .5, 1); }
      g.fillStyle = lg(g, 0, 36, 0, 96, [[0, 'rgba(220,245,255,.38)'], [1, 'rgba(220,245,255,0)']]); g.fillRect(px - pw / 2, 36, pw, 60); } // 위쪽 성에
    g.fillStyle = lg(g, 0, 118, 0, 134, [[0, '#2a5a7a'], [.4, '#5c9cbc'], [1, '#0a1c2c']]); g.fillRect(262, 118, 90, 14); // 가로 이음 배관
    g.save(); g.translate(304, 125); g.strokeStyle = '#ff9a5a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); g.lineWidth = 2; for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(Math.cos(a * TAU / 6) * 11, Math.sin(a * TAU / 6) * 11); g.lineTo(-Math.cos(a * TAU / 6) * 11, -Math.sin(a * TAU / 6) * 11); g.stroke(); } dot(g, 0, 0, 3, '#ffd0a0'); g.restore(); // 밸브 손잡이
    g.fillStyle = 'rgba(4,10,18,.9)'; g.fillRect(244, Hh - 20, 124, 20); g.fillStyle = '#1d3550'; g.fillRect(244, Hh - 20, 124, 2); for (let x = 250; x < 364; x += 12) { g.fillStyle = 'rgba(79,216,255,.35)'; g.fillRect(x, Hh - 13, 6, 2); } // 배관 밑 받침대
  }
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [sx, sw, sk] of [[60, 46, 70], [215, 30, 90], [330, 60, 60], [470, 36, 100], [585, 44, 50]]) { g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, 'rgba(120,220,255,.11)'], [.7, 'rgba(120,220,255,.05)'], [1, 'rgba(120,220,255,0)']]); g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + sw, 0); g.lineTo(sx + sw * 1.6 - sk, Hh); g.lineTo(sx - sk - sw * .4, Hh); g.fill(); } g.restore(); // r7: 위에서 비치는 옅은 물빛 줄기(구운 것 — 매 프레임 비용 없음)
  if (boss) { g.fillStyle = 'rgba(79,216,255,.08)'; g.fillRect(0, 0, W, Hh); }
}
function bgSky(g, W, Hh, R, boss) {
  g.fillStyle = lg(g, 0, 0, 0, Hh, [[0, boss ? '#1a0c30' : '#2a1a4e'], [.45, boss ? '#4a1a50' : '#6a3a80'], [.8, '#e88a8a'], [1, '#ffc38a']]); g.fillRect(0, 0, W, Hh);
  g.save(); g.shadowColor = '#ffd6a0'; g.shadowBlur = 40; g.fillStyle = '#ffe2b0'; g.beginPath(); g.arc(470, 176, 34, 0, TAU); g.fill(); g.restore();
  const cloud = (cx, cy, s, a) => { g.fillStyle = 'rgba(255,226,236,' + a + ')'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(cx + (i - 2) * 18 * s, cy - Math.sin(i / 4 * Math.PI) * 10 * s, 22 * s, 12 * s, 0, 0, TAU); g.fill(); } };
  for (let i = 0; i < 6; i++) cloud(R() * W, 40 + R() * 120, .6 + R() * .8, .18 + R() * .25);
  // 멀리 있는 균열 탑
  g.fillStyle = 'rgba(40,20,60,.55)'; g.beginPath(); g.moveTo(312, 0); g.lineTo(338, 0); g.lineTo(346, 70); g.lineTo(304, 70); g.fill();
  g.save(); g.shadowColor = '#c084ff'; g.shadowBlur = 14; curve(g, [[325, 4], [320, 24], [328, 40], [322, 62]], '#e3c8ff', 2); g.restore();
  // 떠 있는 섬
  const isle = (cx, cy, s) => { g.save(); g.translate(cx, cy); g.scale(s, s); shape(g, [[-50, 0], [-36, 22], [-12, 46], [4, 30], [18, 50], [38, 18], [52, 0]], lg(g, 0, 0, 0, 50, [[0, '#5a4a6a'], [1, '#2a1e3a']]), .3);
    g.fillStyle = '#6fb27a'; g.beginPath(); g.ellipse(0, 0, 54, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#8fd49a'; g.beginPath(); g.ellipse(-6, -2, 44, 5, 0, 0, TAU); g.fill();
    for (const tx0 of [-26, 14]) { g.fillStyle = '#4a3a2a'; g.fillRect(tx0 - 2, -20, 4, 20); g.fillStyle = '#5aa86a'; g.beginPath(); g.arc(tx0, -26, 12, 0, TAU); g.arc(tx0 + 8, -20, 9, 0, TAU); g.arc(tx0 - 8, -20, 9, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(200,240,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 6); g.lineTo(42, 60); g.stroke(); g.restore(); };
  isle(80, 76, .9); isle(570, 54, .7); if (!boss) isle(200, 34, .45);
  // 정원 기둥 + 덩굴 + 아치
  const pil = px => { g.fillStyle = lg(g, px, 0, px + 26, 0, [[0, '#8a7aa8'], [.45, '#d8cce8'], [1, '#7a6a98']]); g.fillRect(px, 66, 26, Hh - 66); g.fillStyle = '#e8def4'; g.fillRect(px - 5, 60, 36, 8); g.fillRect(px - 4, Hh - 10, 34, 10);
    g.strokeStyle = '#4a8a5a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(px + 4, 68); for (let y = 68; y < Hh; y += 16) g.lineTo(px + (y / 16 % 2 ? 22 : 4), y + 16); g.stroke();
    for (let y = 80; y < Hh; y += 22) dot(g, px + (y % 44 ? 20 : 6), y, 2.4, ['#ffb3e6', '#fff0a0', '#ffffff'][(y / 22 | 0) % 3]); };
  for (const px of [40, 196, 444, 600]) pil(px);
  g.strokeStyle = '#d8cce8'; g.lineWidth = 6; for (const [a, b2] of [[66, 196], [470, 600]]) { g.beginPath(); g.moveTo(a, 66); g.quadraticCurveTo((a + b2) / 2, 18, b2, 66); g.stroke(); }
  g.fillStyle = 'rgba(60,40,80,.5)'; g.fillRect(0, Hh - 22, W, 22); g.fillStyle = '#b8a8d0'; g.fillRect(0, Hh - 24, W, 3);
}
/* ---------- 함정 그리기(세계 좌표) ---------- */
function drawHaz2(g, h, cx) {
  const on = h.t >= h.warn, act = on && h.t < h.warn + (h.dur || 0), bl = .5 + .5 * Math.sin(h.t * 26);
  if (h.k === 'rush') { // 돌진 경고: 달려올 줄 + 화살표
    const x1 = h.x0 + h.dir * h.len, a = on ? Math.max(0, 1 - (h.t - h.warn) / .5) * .5 : .15 + .2 * bl * (h.t / h.warn); g.save(); g.fillStyle = 'rgba(255,50,80,' + a + ')'; const hw = (h.w || 20) * .7; g.fillRect(Math.min(h.x0, x1), h.y - hw, h.len, hw * 2); g.strokeStyle = 'rgba(255,120,140,' + (a + .3) + ')'; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.strokeRect(Math.min(h.x0, x1), h.y - hw, h.len, hw * 2); g.setLineDash([]);
    if (!on) { g.fillStyle = 'rgba(255,230,235,' + (.4 + .5 * bl) + ')'; for (let i = 0; i < 4; i++) { const ax = h.x0 + h.dir * (40 + i * 70 + (h.t * 120) % 70); g.beginPath(); g.moveTo(ax + h.dir * 10, h.y); g.lineTo(ax - h.dir * 4, h.y - 8); g.lineTo(ax - h.dir * 4, h.y + 8); g.fill(); } }
    g.restore(); return; }
  if (h.k === 'zone') {
    const col = zoneCol(h);
    if (!on) { const u = h.t / h.warn; g.save(); g.fillStyle = 'rgba(255,40,80,' + (.18 + .2 * u) + ')'; g.beginPath(); g.ellipse(h.x, h.y, h.r, h.r / 1.8, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,90,120,' + (.5 + .4 * bl) + ')'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(h.x, h.y, h.r * (1 - u), h.r / 1.8 * (1 - u), 0, 0, TAU); g.stroke(); g.restore();
      if (h.art === 'sign' && h.t > h.warn - .45) { const fall = 1 - (h.warn - h.t) / .45; drawSign(g, h.x, h.y - 320 * (1 - fall) - 30, col, h.c); } }
    else { const u = (h.t - h.warn) / Math.max(.1, h.end - h.warn); g.save(); g.globalAlpha = Math.max(0, 1 - u);
      if (h.art === 'sign') { drawSign(g, h.x, h.y - 18, col, h.c, .5); }
      else if (h.art === 'slash') { const c2 = hexA(col), k = Math.min(1, u * 5); g.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const x0 = h.x - 70, y0 = h.y - 110 + s * 44, x1 = h.x + 70, y1 = h.y - 110 - s * 44, xe = lerp(x0, x1, k), ye = lerp(y0, y1, k);
          g.strokeStyle = c2; g.globalAlpha = (1 - u) * .45; g.lineWidth = 16 * (1 - u) + 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(xe, ye); g.stroke(); g.globalAlpha = 1 - u; g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - u) + 1; g.stroke(); glw(g, xe, ye, 30 * (1 - u), c2, 1); }
        glw(g, h.x, h.y - 110, 70 * (1 - u), c2, .6); g.globalCompositeOperation = 'source-over'; }
      else if (h.art === 'bite') { const c2 = hexA(col), k = Math.min(1, u * 6), o = (1 - k) * 46; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - u; g.strokeStyle = '#ffffff'; g.lineWidth = 4;
        for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 6; i++) { const xx = h.x - 54 + i * 18, yy = h.y - 40 + s * (o + (i % 2 ? 0 : 12)); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
        glw(g, h.x, h.y - 40, 80 * (1 - u), c2, .8); glw(g, h.x, h.y - 40, 26 * (1 - u), '#ffffff', 1); g.globalCompositeOperation = 'source-over'; }
      else { const c2 = hexA(col), e2 = 1 - Math.pow(1 - u, 3); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { const v = clamp(e2 - j * .15, 0, 1); if (v <= 0) continue; g.globalAlpha = (1 - u) * (j ? .45 : .9); g.strokeStyle = j ? c2 : '#ffffff'; g.lineWidth = (j ? 12 : 4) * (1 - u) + 1; g.beginPath(); g.ellipse(h.x, h.y, h.r * (.5 + v * .9), h.r / 1.8 * (.5 + v * .9), 0, 0, TAU); g.stroke(); }
        g.globalAlpha = 1; glw(g, h.x, h.y, h.r * 1.2 * (1 - u), c2, .55); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + h.x; glw(g, h.x + Math.cos(a) * h.r * (.4 + e2 * .7), h.y + Math.sin(a) * h.r * .3 - e2 * 40 * (1 - e2), 7, c2, 1 - u); } g.globalCompositeOperation = 'source-over'; }
      g.restore(); }
  }
  else if (h.k === 'wind') {
    g.save(); const x0 = cx, x1 = cx + VW;
    if (!on) { g.globalAlpha = .5 + .5 * bl; g.fillStyle = '#e8f6ff'; g.font = '400 28px ' + FONT_K; g.textAlign = 'center'; const ax = h.dir > 0 ? x0 + 40 : x1 - 40; for (const yy of [FY0 + 20, FY1 - 10]) g.fillText(h.dir > 0 ? '≫' : '≪', ax, yy); }
    else if (act) { g.strokeStyle = 'rgba(230,245,255,.45)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = 60 + ((i * 53) % (FY1 - 60)), sp = (G.t * h.pow * 3 + i * 97) % (VW + 200), xx = h.dir > 0 ? x0 - 100 + sp : x1 + 100 - sp; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - h.dir * (40 + (i % 3) * 20), yy); g.stroke(); } }
    g.restore();
  }
  else if (h.k === 'gas') {
    g.save();
    if (!on) { g.fillStyle = 'rgba(120,230,255,' + (.14 + .14 * bl) + ')'; g.beginPath(); g.ellipse(h.x, h.y, h.r, h.r / 1.8, 0, 0, TAU); g.fill(); g.setLineDash([8, 6]); g.strokeStyle = 'rgba(170,245,255,' + (.6 + .4 * bl) + ')'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); }
    else { const fade = Math.min(1, (h.t - h.warn) * 3, Math.max(0, h.end - h.t)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + h.t * .6, rr = h.r * .55, px = h.x + Math.cos(a) * rr * .8, py = h.y - 20 + Math.sin(a) * rr * .3 - Math.sin(h.t * 2 + i) * 6; g.fillStyle = rg(g, px, py, 0, h.r * .6, [[0, 'rgba(170,240,255,' + .3 * fade + ')'], [1, 'rgba(170,240,255,0)']]); g.beginPath(); g.arc(px, py, h.r * .6, 0, TAU); g.fill(); } }
    g.restore();
  }
  else if (h.k === 'laser') {
    g.save(); for (const y of h.ys) {
      if (!on) { g.fillStyle = 'rgba(255,40,70,' + (.12 + .12 * bl) + ')'; g.fillRect(cx - 20, y - 16, VW + 40, 16); g.strokeStyle = 'rgba(255,60,90,' + (.6 + .4 * bl) + ')'; g.lineWidth = 2.5; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(cx - 20, y - 8); g.lineTo(cx + VW + 20, y - 8); g.stroke(); g.setLineDash([]); }
      else if (act) { g.shadowColor = '#ff2a6a'; g.shadowBlur = 16; g.fillStyle = 'rgba(255,60,110,.55)'; g.fillRect(cx - 20, y - 12, VW + 40, 8); g.fillStyle = '#fff0f4'; g.fillRect(cx - 20, y - 9.5, VW + 40, 2.5); }
      g.fillStyle = '#2a3a52'; g.fillRect(cx + 2, y - 16, 8, 14); g.fillRect(cx + VW - 10, y - 16, 8, 14); dot(g, cx + 6, y - 9, 2.5, on ? '#ff2a6a' : '#ff8aa8');
    } g.restore();
  }
  else if (h.k === 'beam') {
    g.save(); const xa = cx - 30, xb = h.x0;
    if (!on) { g.fillStyle = 'rgba(79,216,255,' + (.16 + .14 * bl) + ')'; g.fillRect(xa, h.y - 16, xb - xa, 32); g.strokeStyle = 'rgba(160,240,255,.7)'; g.setLineDash([8, 6]); g.strokeRect(xa, h.y - 16, xb - xa, 32); g.setLineDash([]); }
    else if (act) { const yy = h.y - 46, w = 14 + Math.sin(G.t * 50) * 3, st = Math.min(1, (h.t - h.warn) * 8); g.globalCompositeOperation = 'lighter';
      g.fillStyle = lg(g, 0, yy - w * 2.2, 0, yy + w * 2.2, [[0, 'rgba(79,216,255,0)'], [.5, 'rgba(79,216,255,.5)'], [1, 'rgba(79,216,255,0)']]); g.fillRect(xa, yy - w * 2.2, (xb - xa), w * 4.4);
      g.fillStyle = lg(g, 0, yy - w, 0, yy + w, [[0, 'rgba(79,216,255,0)'], [.5, 'rgba(240,253,255,1)'], [1, 'rgba(79,216,255,0)']]); g.fillRect(xb - (xb - xa) * st, yy - w, (xb - xa) * st, w * 2);
      g.fillStyle = 'rgba(79,216,255,.22)'; g.fillRect(xa, h.y - 14, xb - xa, 28); glw(g, xb, yy, 60, '#4fd8ff', 1); glw(g, xb, yy, 24, '#ffffff', 1);
      for (let i = 0; i < 6; i++) { const px = xb - ((G.t * 900 + i * 137) % (xb - xa)); glw(g, px, yy + Math.sin(i * 3 + G.t * 20) * w * .7, 10, '#bff4ff', .8); } g.globalCompositeOperation = 'source-over'; }
    g.restore();
  }
  else if (h.k === 'col') {
    for (const x0 of h.xs) { g.save(); if (!on) { g.fillStyle = 'rgba(192,132,255,' + (.2 + .16 * bl) + ')'; g.fillRect(x0 - 26, 0, 52, VH); g.strokeStyle = 'rgba(220,180,255,' + (.55 + .4 * bl) + ')'; g.lineWidth = 2; g.setLineDash([8, 6]); g.strokeRect(x0 - 26, FY0 - 40, 52, FY1 - FY0 + 50); g.setLineDash([]); } else if (act) { const w = 26 + Math.sin(G.t * 40 + x0) * 4; g.globalCompositeOperation = 'lighter'; g.fillStyle = lg(g, x0 - w * 1.8, 0, x0 + w * 1.8, 0, [[0, 'rgba(192,132,255,0)'], [.3, 'rgba(192,132,255,.45)'], [.5, 'rgba(250,240,255,1)'], [.7, 'rgba(192,132,255,.45)'], [1, 'rgba(192,132,255,0)']]); g.fillRect(x0 - w * 1.8, 0, w * 3.6, VH);
        glw(g, x0, FY1, 70, '#c084ff', .8); for (let i = 0; i < 4; i++) glw(g, x0 + Math.sin(G.t * 9 + i * 2) * w, (G.t * 600 + i * 150 + x0) % VH, 10, '#f6eaff', .9); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, 0); for (let yy = 40; yy < VH; yy += 40) g.lineTo(x0 + rnd(-w * .6, w * .6), yy); g.stroke(); } g.restore(); }
  }
  else if (h.k === 'hole') {
    g.save(); const x0 = h.x - h.w / 2;
    if (!on) { g.strokeStyle = 'rgba(255,170,80,' + (.4 + .5 * bl) + ')'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const xx = x0 + 10 + i * (h.w - 20) / 4; g.beginPath(); g.moveTo(xx, FY0 - 4); g.lineTo(xx + 8, FY0 + 30); g.lineTo(xx - 4, FY0 + 60); g.lineTo(xx + 6, FY1 + 4); g.stroke(); } g.strokeRect(x0, FY0 - 6, h.w, FY1 - FY0 + 12); }
    else if (act) { g.fillStyle = lg(g, 0, FY0 - 10, 0, VH, [[0, '#000'], [.3, '#0a0414'], [1, 'rgba(40,20,70,.95)']]); g.fillRect(x0, FY0 - 10, h.w, VH - FY0 + 10); g.fillStyle = 'rgba(255,200,160,.5)'; g.fillRect(x0, FY0 - 10, h.w, 2); g.fillRect(x0, FY0 - 10, 2, VH); g.fillRect(x0 + h.w - 2, FY0 - 10, 2, VH);
      for (let i = 0; i < 4; i++) { const yy = FY0 + ((h.t * 220 + i * 40) % 120); g.fillStyle = '#6a5a7a'; g.fillRect(x0 + 18 + i * 24, yy, 6, 6); } }
    g.restore();
  }
}
function drawSign(g, x0, y0, col, ci, a) {
  g.save(); g.translate(x0, y0); if (a) g.rotate(.18); g.fillStyle = 'rgba(14,8,24,.95)'; g.beginPath(); g.roundRect(-34, -22, 68, 30, 5); g.fill(); g.shadowColor = col; g.shadowBlur = 14; g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = col; g.font = '700 13px ' + FONT_K; g.textAlign = 'center'; g.fillText(['영업중', '오픈', '야식', '맛집'][ci || 0], 0, -2); g.restore();
}
/* ---------- 보스 그리기 ---------- */
function drawBoss2(g, b) { if (b.t === 'spider') drawSpider(g, b); else if (b.t === 'hydra') drawHydra(g, b); else drawEcho(g, b); }
function drawSpider(g, b) {
  const y = b.y - b.z, f = b.f || -1, fl = b.fl > 0, land = b.st === 'land', air = b.z > 4, lt = G.t - (b.lnT || -9), ez = t => 1 - (1 - t) * (1 - t), crouch = (b.st === 'leap' && !b.up) ? 18 * ez(clamp(1 - b.tm / .6, 0, 1)) : air ? -6 : land && lt < .3 ? 20 * (1 - lt / .3) : 0, ph = (b.walk || 0) + (NET.guest ? G.t * 3 : 0);
  const body = fl ? '#b8a8e0' : null;
  const leg = (i, back) => { const s = i < 2 ? 1 : -1, j = i % 2, hipX = (j ? 18 : -10) * s, hipY = -74 + crouch, swing = air ? -10 : land ? 18 : Math.sin(ph + i * 1.7 + (back ? .8 : 0)) * 14,
      footX = (j ? 104 : 74) * s + swing * s * .5 + (back ? -8 * s : 0), footY = air ? -20 : (back ? -6 : 4), kneeX = (j ? 70 : 46) * s + (back ? -4 * s : 0), kneeY = -130 + crouch + (air ? 30 : 0) - (land ? -20 : 0) + Math.max(0, Math.sin(ph + i * 1.7)) * (air ? 0 : 10);
    if (ATL.b2) { const sp = back ? ATL.b2.splegd : ATL.b2.spleg, w = fl ? .45 : 0; seg3(g, sp, hipX, hipY, kneeX, kneeY, back ? .85 : 1, w); seg3(g, sp, kneeX, kneeY, footX, footY, back ? .7 : .85, w); glw(g, kneeX, kneeY, back ? 6 : 9, '#ff5ad8', back ? .4 : .8); return; }
    g.strokeStyle = 'rgba(8,4,14,.95)'; g.lineWidth = back ? 12 : 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(kneeX, kneeY); g.lineTo(footX, footY); g.stroke();
    g.strokeStyle = body || (back ? '#3a2e52' : '#5a4a78'); g.lineWidth = back ? 8 : 9; g.stroke(); g.strokeStyle = body || '#ff5ad8'; g.globalAlpha = back ? .3 : .6; g.lineWidth = 1.6; g.beginPath(); g.moveTo(kneeX, kneeY); g.lineTo(footX, footY); g.stroke(); g.globalAlpha = 1; dot(g, kneeX, kneeY, 3, back ? '#a04a90' : '#ff9ae8'); };
  const ht = G.t - (b.hrT || -9), rec = ht < .15 ? (b.hrD || 0) * 7 * (1 - ht / .15) : 0, bob = air ? 0 : (Math.abs(Math.sin(ph)) * 5 - 2.5), tilt = air ? (b.vz0 = b.z - (b.pz || 0), b.pz = b.z, clamp(-b.vz0 * .02, -.18, .18)) : (b.pz = 0, Math.sin(ph * .5) * .02);
  g.save(); g.translate(b.x + rec, y + bob); g.scale(-f, 1); g.rotate(tilt); // 걸음에 맞춰 몸 흔들림·점프 때 기울기·맞으면 움찔
  for (let i = 0; i < 4; i++) leg(i, 1);
  if (ATL.b2) { put(g, ATL.b2.spbody, 0, crouch, 1, 1, fl ? .45 : 0); glw(g, -46, -84 + crouch, land ? 22 : 14, land ? '#ffd166' : '#ff5ad8', .8); glw(g, 46, -100 + crouch, 50, '#ff5ad8', .18); }
  else {
  // 배(간판)
  g.save(); g.translate(46, -96 + crouch); shape(g, [[-62, 0], [-48, -42], [0, -56], [52, -40], [66, 0], [48, 40], [0, 50], [-50, 36]], body || lg(g, 0, -56, 0, 50, [[0, '#4a3a66'], [1, '#1a1228']]), .4);
  g.fillStyle = 'rgba(8,4,14,.9)'; g.beginPath(); g.roundRect(-38, -24, 76, 36, 6); g.fill(); g.restore();
  // 머리가슴
  shape(g, [[-60, -70 + crouch], [-40, -100 + crouch], [-6, -104 + crouch], [10, -84 + crouch], [4, -56 + crouch], [-30, -48 + crouch], [-58, -56 + crouch]], body || lg(g, 0, -104, 0, -48, [[0, '#5a4a7e'], [1, '#221a34']]), .4);
  for (let i = 0; i < 6; i++) dot(g, -50 + (i % 3) * 9, -84 + crouch + (i < 3 ? 0 : 9) - (i % 3 === 1 ? 3 : 0), i < 2 ? 3.4 : 2.4, land ? '#ffd166' : '#ff5ad8');
  shape(g, [[-60, -60 + crouch], [-70, -44 + crouch], [-58, -50 + crouch]], '#efe6ff'); shape(g, [[-46, -54 + crouch], [-54, -38 + crouch], [-42, -46 + crouch]], '#efe6ff'); }
  for (let i = 0; i < 4; i++) leg(i, 0);
  g.restore();
  // 등 간판 글자(뒤집히지 않게)
  g.save(); const sx = b.x - f * 46; g.shadowColor = '#ff5ad8'; g.shadowBlur = 14; g.fillStyle = b.ph2 && Math.floor(G.t * 8) % 2 ? '#ffd166' : '#ff9ae8'; g.font = '700 17px ' + FONT_K; g.textAlign = 'center'; g.fillText(b.ph2 ? '폐업 정리' : '영업중', sx, y - 98 + crouch); g.restore();
  if (b.core > 0) { g.save(); const r = 34 + Math.sin(G.t * 10) * 4; g.fillStyle = rg(g, b.x, y - 76, 0, r, [[0, 'rgba(255,255,255,.9)'], [.4, 'rgba(255,214,102,.6)'], [1, 'rgba(255,120,0,0)']]); g.beginPath(); g.arc(b.x, y - 76, r, 0, TAU); g.fill(); g.restore(); for (let i = 0; i < 3; i++) dot(g, b.x + Math.cos(G.t * 5 + i * 2) * 50, y - 150 + Math.sin(G.t * 5 + i * 2) * 8, 3, '#ffd166'); }
}
function drawHydra(g, b) {
  const r = b.st === 'enter' ? Math.min(1, b.rise || 1 - Math.max(0, b.tm) / 2.2) : 1, y = b.y + (1 - r) * 150, fl = b.fl > 0, tired = b.st === 'tired', beam = b.st === 'beam', ht = G.t - (b.hrT || -9), rec = ht < .15 ? 6 * (1 - ht / .15) : 0;
  b.td = lerp(b.td || 0, tired ? 1 : 0, .07); const td = b.td, br = Math.sin(G.t * 2.2) * .012; // 지쳐 고개 숙이기·숨쉬기를 부드럽게
  g.save(); g.globalAlpha = .3 + .7 * r; g.translate(b.x + rec, y);
  // 몸통: 서버 더미
  const blk = (x0, y0, w, h) => { g.fillStyle = fl ? '#4a7aa0' : lg(g, x0, 0, x0 + w, 0, [[0, '#0a1626'], [.5, '#1a3450'], [1, '#08121e']]); g.beginPath(); g.roundRect(x0, y0, w, h, 6); g.fill(); g.strokeStyle = '#2a5070'; g.lineWidth = 1.5; g.stroke();
    for (let yy = y0 + 8; yy < y0 + h - 6; yy += 11) { g.fillStyle = '#06101c'; g.fillRect(x0 + 6, yy, w - 12, 7); for (let l = 0; l < 4; l++) { const on2 = Math.sin(G.t * (3 + l) + yy + x0) > 0; g.fillStyle = on2 ? ['#4fd8ff', '#6bff9a', '#ffd166', '#ff5a7a'][l] : '#1a2a3a'; g.fillRect(x0 + 10 + l * 7, yy + 2, 3, 3); } } };
  if (ATL.b2) { put(g, ATL.b2.hybody, 0, 0, 1, 1, fl ? .7 : 0, 0, 1 - br * .5, 1 + br); for (let l = 0; l < 4; l++) glw(g, -50 + l * 30, -60 - l * 40, 12, ['#4fd8ff', '#6bff9a', '#ffd166', '#ff5a7a'][l], .4 + .4 * Math.sin(G.t * (3 + l))); }
  else { blk(-70, -120, 130, 120); blk(-50, -190, 96, 74); blk(-20, -232, 60, 46); }
  if (b.core > 0) { const rr = 30 + Math.sin(G.t * 10) * 4; g.fillStyle = rg(g, -6, -150, 0, rr, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,214,102,.9)'], [1, 'rgba(255,120,0,0)']]); g.beginPath(); g.arc(-6, -150, rr, 0, TAU); g.fill(); }
  // 목(케이블) + 머리 3개
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(G.t * 2 + i * 2.1 + Math.sin(G.t * .7) * .6) * 9, bt = b.st === 'bite' && b.hd === i ? b.tm : 9, lunge = bt < 1.1 ? (bt > .45 ? 22 * Math.sin((1.1 - bt) / .65 * Math.PI * .5) : -92 * Math.pow(clamp((.45 - bt) / .12, 0, 1), .5) * clamp(bt / .2, 0, 1)) : 0, bm = beam ? Math.sin(G.t * 40 + i) * 2 + 10 : 0,
      hx = -150 - i * 18 + sway + lunge + bm, hy = lerp(-200, -60, td) + i * 52 + Math.cos(G.t * 1.6 + i) * 6 * (1 - td * .7), bx0 = -50, by0 = -150 + i * 30;
    g.strokeStyle = 'rgba(4,8,16,.95)'; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx0, by0); g.bezierCurveTo(bx0 - 40, by0 - 60 + i * 20, hx + 60, hy - 30, hx + 20, hy); g.stroke();
    g.strokeStyle = fl ? '#6a9ac0' : ['#1e4a6a', '#2a3a6a', '#1a5a5a'][i]; g.lineWidth = 14; g.stroke();
    g.strokeStyle = 'rgba(79,216,255,.5)'; g.lineWidth = 2; g.setLineDash([3, 7]); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(hx, hy); g.rotate(-.5 * td + (bt < .45 ? -.12 : bt < 1.1 ? .1 : 0)); const open = beam || (b.st === 'bite' && b.hd === i) ? 1 : 0;
    if (ATL.b2) { put(g, open ? ATL.b2.hyh1 : ATL.b2.hyh0, 0, 0, 1, 1, fl ? .7 : 0); if (!tired) glw(g, -10, -8, 10, beam ? '#ffffff' : '#4fd8ff', .7); if (beam) dot(g, -52, 4, 6 + Math.sin(G.t * 30) * 2, '#bff4ff'); g.restore(); continue; }
    shape(g, [[16, -18], [-30, -14], [-56, -4 - open * 6], [-34, 0], [16, 4]], fl ? '#8ab8e0' : lg(g, 0, -18, 0, 4, [[0, '#3a6a90'], [1, '#14283a']]), .2);
    shape(g, [[16, 6], [-30, 4 + open * 10], [-50, 10 + open * 16], [-28, 16], [14, 16]], fl ? '#4a7aa0' : '#12243a', .2);
    g.fillStyle = 'rgba(8,16,28,.9)'; g.beginPath(); g.roundRect(-20, -12, 26, 10, 2); g.fill(); dot(g, -12, -8, 3, tired ? '#3a5a6a' : beam ? '#ffffff' : '#4fd8ff'); dot(g, -2, -8, 2, tired ? '#3a5a6a' : '#4fd8ff');
    if (beam) dot(g, -52, 4, 6 + Math.sin(G.t * 30) * 2, '#bff4ff');
    g.restore();
  }
  g.restore();
  if (tired) for (let i = 0; i < 3; i++) dot(g, b.x - 150 + Math.cos(G.t * 5 + i * 2) * 40, y - 120 + Math.sin(G.t * 5 + i * 2) * 8, 3, '#ffd166');
}
function drawEcho(g, b) {
  const f = b.f || -1, fl = b.fl > 0, y = b.y - b.z, tired = b.st === 'tired', ht = G.t - (b.hrT || -9), rec = ht < .15 ? (b.hrD || 0) * 6 * (1 - ht / .15) : 0;
  b.td = lerp(b.td || 0, tired ? 1 : 0, .08); const dx = b.x - (b.dpx == null ? b.x : b.dpx); b.dpx = b.x; b.lean = lerp(b.lean || 0, Math.abs(dx) > 40 ? 0 : clamp(dx * .06, -.22, .22), .12); // 움직이는 쪽으로 기울기
  let al = 1; if (b.st === 'enter') al = clamp(1 - b.tm / 2.2, 0, 1); if (b.st === 'blink') al = clamp(b.tm / .45, 0, 1);
  g.save(); g.globalAlpha = al; g.translate(b.x + rec + (b.st === 'blink' ? rnd(-3, 3) : 0), y + b.td * 14); g.rotate(b.lean + (ht < .15 ? (b.hrD || 0) * .08 * (1 - ht / .15) : 0)); g.scale(f, 1); g.rotate(b.td * .12);
  const wv = Math.sin(G.t * 3) * 8 + b.lean * f * 30, sl0 = b.st === 'slash' ? clamp(1 - b.tm / .6, 0, 1) : 0, sl = sl0 < .3 ? -.25 * Math.sin(sl0 / .3 * Math.PI * .5) : 1 - Math.pow(1 - (sl0 - .3) / .7, 3); // 베기: 뒤로 젖혔다가 빠르게
  const E3 = ATL.b2, fw = fl ? .7 : 0;
  if (E3) { g.save(); g.translate(0, -118); g.transform(1, 0, -wv * .012, 1, 0, 0); g.translate(0, 118); put(g, E3.eccape, 0, 0, 1, 1, fw); g.restore(); put(g, E3.ecbody, 0, 0, 1, 1, fw); }
  else {
  // 망토
  shape(g, [[-10, -118], [-34, -96], [-52 - wv, -40], [-62 - wv * 1.4, 4], [-30, -8], [-14, 6], [8, -6], [14, -60], [10, -112]], fl ? '#6a4a90' : lg(g, 0, -118, 0, 6, [[0, '#3a1a5a'], [.6, '#24103a'], [1, '#12061e']]), .4);
  curve(g, [[-34, -96], [-52 - wv, -40], [-62 - wv * 1.4, 4]], 'rgba(192,132,255,.6)', 2);
  // 몸·로브
  shape(g, [[-14, -112], [14, -112], [18, -70], [22, -14], [6, -2], [-10, -4], [-20, -16], [-16, -70]], fl ? '#8a6ab0' : lg(g, -16, 0, 20, 0, [[0, '#2a1440'], [.5, '#4a2a6a'], [1, '#2a1440']]), .35);
  curve(g, [[0, -108], [2, -60], [-2, -8]], 'rgba(224,184,255,.5)', 1.5);
  for (const s of [-1, 1]) shape(g, [[s * 8, -114], [s * 26, -120], [s * 30, -104], [s * 14, -100]], fl ? '#a08ac0' : '#6a4a8a', .2); }
  if (tired || b.core > 0) { const rr = 16 + Math.sin(G.t * 10) * 3; g.fillStyle = rg(g, 0, -84, 0, rr * 1.8, [[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,214,102,.8)'], [1, 'rgba(255,120,0,0)']]); g.beginPath(); g.arc(0, -84, rr * 1.8, 0, TAU); g.fill(); }
  else if (E3) glw(g, 0, -84, 14, '#c084ff', .9); else dot(g, 0, -84, 5, '#c084ff');
  // 칼을 든 팔
  g.save(); g.translate(14, -104); g.rotate(lerp(-1.1 + sl * 2.6 + Math.sin(G.t * 2) * .05, 1.2, b.td));
  if (E3) { put(g, E3.ecsw, 0, 0, 1, 1, fw); for (let j = 0; j < 3; j++) glw(g, 0, 50 + j * 24, 16, '#c084ff', .35 + (sl ? .4 : 0)); } else {
  g.strokeStyle = fl ? '#6a4a90' : '#3a2050'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.stroke();
  g.shadowColor = '#c084ff'; g.shadowBlur = 16; shape(g, [[-3, 30], [3, 30], [6, 96], [0, 112], [-6, 96]], lg(g, 0, 30, 0, 112, [[0, '#f6eaff'], [1, '#a06aff']]), .1); } g.restore();
  // 가면 얼굴
  if (E3) { if (tired) glw(g, 8, -131, 6, '#6a5a7a', .6); else glw(g, 8, -131, 7, '#e0b8ff', .8); } else {
  g.save(); g.translate(2, -128); shape(g, [[-10, -14], [8, -16], [14, -2], [10, 14], [0, 20], [-10, 14], [-14, 0]], fl ? '#fff6d0' : lg(g, 0, -16, 0, 20, [[0, '#ffffff'], [1, '#cfc2e8']]), .4);
  g.fillStyle = '#1a0a2a'; g.fillRect(-1, -4, 10, 3); g.fillRect(-10, -4, 6, 3); dot(g, 5, -3, 1.6, tired ? '#6a5a7a' : '#e0b8ff');
  g.save(); g.shadowColor = '#c084ff'; g.shadowBlur = 8; curve(g, [[2, -16], [-1, -6], [3, 4], [0, 18]], '#c084ff', 1.4); g.restore(); g.restore(); }
  // 떠 있는 왕관 조각
  for (let i = 0; i < 5; i++) { const a = G.t * 1.4 + i * TAU / 5, cx0 = 2 + Math.cos(a) * 22, cy0 = -152 + Math.sin(a) * 6; g.save(); g.globalAlpha = al * (tired ? .35 : .9); g.translate(cx0, cy0); g.rotate(a); shape(g, [[0, -8], [3, 0], [0, 8], [-3, 0]], '#e3c8ff', 0); g.restore(); }
  g.restore();
}
/* ---------- 대화 상자 ---------- */
function drawFace(g, who, x0, y0, r) {
  const bgc = { lumi: '#0b2a3a', echo: '#1a0b2a', mung: '#2a1430', unk: '#22222c' }[who] || '#222';
  g.save(); g.beginPath(); g.arc(x0, y0, r, 0, TAU); g.fillStyle = bgc; g.fill(); g.clip(); g.translate(x0, y0);
  if (who === 'lumi') { g.strokeStyle = '#7df9ff'; g.lineWidth = 2; g.shadowColor = '#7df9ff'; g.shadowBlur = 10; g.beginPath(); g.arc(0, 4, r * .62, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, 4 - r * .62); g.lineTo(0, -r * .9); g.stroke(); dot(g, 0, -r * .9, 3, '#7df9ff');
    g.lineWidth = 2.4; g.beginPath(); g.arc(-r * .25, 4, r * .14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(r * .25, 4, r * .14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(0, 10, r * .16, .2, Math.PI - .2); g.stroke();
    g.shadowBlur = 0; g.fillStyle = 'rgba(125,249,255,.12)'; for (let yy = -r; yy < r; yy += 4) g.fillRect(-r, yy, r * 2, 1.4); }
  else if (who === 'echo') { shape(g, [[-r * .4, -r * .55], [r * .35, -r * .6], [r * .55, -r * .05], [r * .4, r * .55], [0, r * .75], [-r * .4, r * .55], [-r * .55, 0]], lg(g, 0, -r, 0, r, [[0, '#ffffff'], [1, '#cfc2e8']]), .4); g.fillStyle = '#1a0a2a'; g.fillRect(-r * .38, -r * .12, r * .26, 3); g.fillRect(r * .1, -r * .12, r * .26, 3); g.shadowColor = '#c084ff'; g.shadowBlur = 8; curve(g, [[r * .05, -r * .6], [-r * .05, -r * .2], [r * .08, r * .2], [0, r * .7]], '#c084ff', 1.6); }
  else if (who === 'mung') { g.fillStyle = lg(g, -10, -14, 10, 14, [[0, '#fff2fb'], [1, '#d6b8ff']]); g.beginPath(); g.ellipse(0, 4, r * .62, r * .54, 0, 0, TAU); g.ellipse(-r * .36, -r * .38, r * .16, r * .3, -.5, 0, TAU); g.ellipse(r * .36, -r * .38, r * .16, r * .3, .5, 0, TAU); g.fill();
    g.fillStyle = '#2a1a3a'; g.beginPath(); g.arc(-r * .2, 2, 2.6, 0, TAU); g.arc(r * .22, 2, 2.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,120,170,.5)'; g.beginPath(); g.ellipse(-r * .38, 9, 3.4, 1.8, 0, 0, TAU); g.ellipse(r * .4, 9, 3.4, 1.8, 0, 0, TAU); g.fill(); }
  else { g.fillStyle = '#9a9aac'; g.font = '400 ' + r + 'px ' + FONT_K; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 2); }
  g.restore(); g.strokeStyle = (WHO[who] || WHO.unk)[1]; g.lineWidth = 2; g.beginPath(); g.arc(x0, y0, r, 0, TAU); g.stroke();
}
function wrapText(g, s, w) { const out = []; let cur = ''; for (const ch of s) { if (g.measureText(cur + ch).width > w && cur) { const sp = cur.lastIndexOf(' '); if (sp > cur.length * .5) { out.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; } else { out.push(cur); cur = ch; } } else cur += ch; } if (cur) out.push(cur); return out; }
function drawTalk(g) {
  const T = G.talk; if (!T) return; const L = T.L[T.i]; if (!L) return; if (T.free && !NET.on) { drawTalkMini(g, T, L); return; } const w = WHO[L[0]] || WHO.unk, bw = Math.min(VW - 40, 560), bx = (VW - bw) / 2, bh = 84, by = NET.on || T.free ? 74 : VH - bh - 18;
  g.save(); if (!NET.on && !T.free) { g.fillStyle = 'rgba(4,3,12,.4)'; g.fillRect(0, 0, VW, VH); }
  g.fillStyle = 'rgba(10,10,30,.93)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.fill(); g.strokeStyle = w[1] + 'aa'; g.lineWidth = 1.5; g.stroke();
  drawFace(g, L[0], bx + 44, by + bh / 2, 30);
  g.fillStyle = w[1]; g.font = '400 14px ' + FONT_K; g.textAlign = 'left'; g.fillText(w[0], bx + 86, by + 24);
  g.font = '500 13px "Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#f0ecff'; const shown = L[1].slice(0, Math.floor(T.t * 40)), lines = wrapText(g, shown, bw - 110);
  lines.slice(0, 3).forEach((ln, i) => g.fillText(ln, bx + 86, by + 46 + i * 18));
  g.fillStyle = 'rgba(255,255,255,' + (.4 + .4 * Math.sin(G.t * 6 + T.t * 6)) + ')'; g.font = '400 10px ' + FONT_K; g.textAlign = 'right';
  g.fillText((T.i + 1) + ' / ' + T.L.length + (NET.on || T.free ? '' : '  ▼ 누르면 다음'), bx + bw - 12, by + bh - 8);
  g.restore();
}

// 첫 대화(작은 말풍선): 위쪽에 작게, 입력을 막지 않고 3.6초마다 저절로 넘어간다
function drawTalkMini(g, T, L) {
  const w = WHO[L[0]] || WHO.unk, bw = Math.min(VW - 80, 430), bx = (VW - bw) / 2, by = 70;
  g.save(); g.font = '500 12px "Noto Sans KR",system-ui,sans-serif'; const lines = wrapText(g, L[1].slice(0, Math.floor(T.t * 40)), bw - 74).slice(0, 3), bh = 30 + Math.max(1, lines.length) * 16;
  g.fillStyle = 'rgba(10,10,30,.86)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 10); g.fill(); g.strokeStyle = w[1] + '99'; g.lineWidth = 1.2; g.stroke();
  drawFace(g, L[0], bx + 28, by + bh / 2, 18);
  g.fillStyle = w[1]; g.font = '400 12px ' + FONT_K; g.textAlign = 'left'; g.fillText(w[0], bx + 56, by + 18);
  g.font = '500 12px "Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#f0ecff'; lines.forEach((ln, i) => g.fillText(ln, bx + 56, by + 35 + i * 16));
  g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '400 10px ' + FONT_K; g.textAlign = 'right'; g.fillText((T.i + 1) + ' / ' + T.L.length, bx + bw - 10, by + 18);
  g.restore();
}
/* =================== 협동 2~4인 (BK 11/14) ===================
   방 서버(Durable Object)는 메시지만 전달. 방장 브라우저가 적·보스·방 진행을 계산하고 0.1초마다 적 상태를 보낸다.
   각자 자기 캐릭터를 움직이고, 자기 몸이 맞았는지도 각자 판정한다. 손님의 타격은 방장에게 보내 체력을 깎는다.
   아이템·경험치·골드는 각자 따로(서로 뺏지 않음). 쓰러지면 다음 방에서 다시 일어나고, 모두 쓰러지면 끝. */
const ST = ['walk', 'wind', 'swing', 'hurt', 'air', 'down', 'idle', 'enter', 'roar', 'charge', 'stun', 'volley', 'laser', 'summon', 'blink', 'leap', 'land', 'signs', 'web', 'bite', 'beam', 'gas', 'tired', 'slash', 'orbs', 'rift', 'mirror', 'quake', 'cast', 'rush', 'spin'], ETN = ['grunt', 'shield', 'drone', 'elite', 'boss', 'crate', 'ad', 'clone', 'spider', 'hydra', 'echo'];
const NET = {
  on: false, host: false, guest: false, ws: null, id: '', room: '', peers: new Map(), order: [], state: 'idle', msg: '', sT: 0, pT: 0, ready: false,
  slot() { const l = [NET.id, ...NET.peers.keys()].sort(); return Math.max(0, l.indexOf(NET.id)); },
  connect(code) {
    NET.leave(true); NET.room = code; NET.state = 'conn'; NET.msg = '연결 중…';
    let nick = '모험가'; try { nick = localStorage.getItem('nr_nick') || nick; } catch (e) {}
    const u = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/coop?r=' + code + '&n=' + encodeURIComponent(nick.slice(0, 16)) + '&c=' + (pick || 'knight');
    let ws; try { ws = new WebSocket(u); } catch (e) { NET.state = 'idle'; NET.msg = '연결하지 못했어요.'; lobby(); return; }
    NET.ws = ws; NET.nick = nick;
    ws.onmessage = ev => { let o; try { o = JSON.parse(ev.data); } catch (e) { return; } NET.recv(o); };
    ws.onclose = () => { if (NET.ws !== ws) return; const was = NET.on; NET.ws = null; NET.on = NET.guest = NET.host = false; NET.peers.clear(); NET.state = 'idle';
      if (G && G.mode === 'play' && was) tx(G.P.x, G.P.y - 130, '연결이 끊겨 혼자 이어 가요', '#ffd166', 13); else { NET.msg = NET.msg === '연결 중…' ? '방에 들어가지 못했어요. 코드가 맞는지, 이미 출발했거나 4명이 꽉 찼는지 확인해 주세요.' : NET.msg || '방에서 나왔어요.'; if (!G) lobby(); } };
    ws.onerror = () => {};
  },
  leave(silent) { const ws = NET.ws; NET.ws = null; NET.on = NET.guest = NET.host = false; NET.peers.clear(); NET.state = 'idle'; if (ws) try { ws.close(); } catch (e) {} if (!silent) NET.msg = ''; },
  send(o) { if (NET.ws && NET.ws.readyState === 1) try { NET.ws.send(JSON.stringify(o)); } catch (e) {} },
  cast(o) { if (NET.on) NET.send(o); },
  setHost(h) { NET.hostId = h; NET.host = h === NET.id; NET.guest = !NET.host; },
  recv(o) {
    const k = o.k, pr = o.f && NET.peers.get(o.f);
    if (k === 'hello') { NET.id = o.id; NET.state = 'room'; NET.msg = ''; for (const p of o.peers) NET.peers.set(p.id, { id: p.id, name: p.name, cls: p.cls }); NET.setHost(o.host || o.id); if (!G) lobby(); return; }
    if (k === 'join') { NET.peers.set(o.id, { id: o.id, name: o.name, cls: o.cls }); NET.setHost(o.host); sfx('pick'); if (!G) lobby(); return; }
    if (k === 'leave') { const p = NET.peers.get(o.id); NET.peers.delete(o.id); const wasGuest = NET.guest; NET.setHost(o.host || NET.id);
      if (G && G.mode === 'play') { if (p) tx(G.P.x, G.P.y - 130, p.name + ' 님이 나갔어요', '#cfc8ff', 12); if (wasGuest && NET.host) NET.becomeHost(); if (!NET.peers.size) { NET.on = false; NET.guest = NET.host = false; } }
      else if (!G) lobby(); return; }
    if (k === 'cls') { if (pr) { pr.cls = o.c; if (!G) lobby(); } return; }
    if (k === 'start') { if (G && G.mode === 'play') return; G = null; NET.on = true; NET.sAt = NET.wAt = 0; NET.setHost(o.f); start(pick, Math.max(0, Math.min(CH.length - 1, o.ch | 0))); return; }
    if (!G || !NET.on) return;
    if (/^(s|kill|ep|haz|gate|room|over)$/.test(k) && o.f !== NET.hostId) return; // 판을 끌고 가는 신호는 방장이 보낸 것만 받는다
    if (k === 'p') { if (pr) NET.peerState(pr, o); return; }
    if (k === 's' && NET.guest) { NET.snap(o); return; }
    if (k === 'hit' && NET.host) { const e = G.en.find(q => q.id === o.id && !q.dead); if (e) NET.rhit(e, o, pr); return; }
    if (k === 'kill' && NET.guest) { const e = G.en.find(q => q.id === o.id); if (e && !e.dead) { e.hp = 0; kill(e, o.dir || 1); } return; }
    if (k === 'ep' && NET.guest) { G.ep.push(o.q); return; }
    if (k === 'haz' && NET.guest) { G.haz.push(o.h); if (o.h.k) sfx('warn'); return; }
    if (k === 'gate' && NET.guest) { if (!G.gate) { G.gate = 1; roomClear(); } return; }
    if (k === 'room' && NET.guest) { const n = Math.min(ROOMS.length - 1, o.n | 0); while (G.room < n) nextRoom(); return; }
    if (k === 'pr') { if (pr) for (const q of o.a) G.pr.push(Object.assign(q, { vis: 1, hit: new Set(), t: 0, col: CL[pr.cls] && CL[pr.cls].col })); return; }
    if (k === 'rev') { if (o.to === NET.id) gotRevived(); return; }
    if (k === 'over') { if (G.mode === 'play') finish(false); return; }
  },
  // 동료 위치: 받은 값으로 부드럽게 따라감
  peerState(pr, o) {
    if (!pr.s) { pr.s = { x: o.x, y: o.y, z: o.z }; buildPeer(pr.cls); }
    Object.assign(pr, { tx: o.x, ty: o.y, tz: o.z, dd: o.d, fr: o.fr, hp: o.hp, mh: o.mh, gh: o.gh, inv: o.inv, cls: o.c || pr.cls, seen: G.t, rv: o.rv || 0 }); if (!PSPR[pr.cls]) buildPeer(pr.cls); // 다음 판에서 직업을 바꾼 동료도 보이게
    for (const q of NET.peers.values()) q.rvBy = 0; for (const q of NET.peers.values()) if (q.rv && NET.peers.get(q.rv.to)) NET.peers.get(q.rv.to).rvBy = Math.max(NET.peers.get(q.rv.to).rvBy || 0, q.rv.p / 100);
  },
  tgtList() { const l = [G.P]; for (const p of NET.peers.values()) if (p.s && !p.gh && p.hp > 0 && G.t - (p.seen || 0) < 3) l.push(p.s); return l.filter(o => !(o === G.P && G.P.ghost)); },
  atGate() { for (const p of NET.peers.values()) if (p.s && p.s.x > G.L - 40) return true; return false; },
  dead() { NET.cast({ k: 'p', ...NET.me() }); NET.checkOver(); },
  checkOver() { if (!NET.host) return; const alive = !G.P.ghost || [...NET.peers.values()].some(p => p.s && !p.gh && p.hp > 0 && G.t - (p.seen || 0) < 3); if (!alive) { NET.cast({ k: 'over' }); finish(false); } },
  me() { const P = G.P; return { x: Math.round(P.x), y: Math.round(P.y), z: Math.round(P.z), d: P.f, fr: P.ghost ? 'hurt' : pFrame(), hp: Math.round(P.hp), mh: G.st.hp, gh: P.ghost ? 1 : 0, inv: P.inv > 0 ? 1 : 0, c: G.cls, rv: P.rev ? { to: P.rev.id, p: Math.round(P.rev.t / REV_T * 100) } : 0 }; },
  tick(dt) {
    if (NET.guest && G.mode === 'play' && !G.ending && G.t - (NET.sAt || 0) > 3 && G.t - (NET.wAt || 0) > 4 && G.t > 4) { NET.wAt = G.t; tx(G.P.x, G.P.y - 150, '방장을 기다리는 중…', '#cfc8ff', 13); } // 방장이 앱을 잠깐 내리면 적이 멈춘다: 고장이 아니라는 안내
    for (const p of NET.peers.values()) if (p.s) { const a = Math.min(1, dt * 14); p.s.x = lerp(p.s.x, p.tx, a); p.s.y = lerp(p.s.y, p.ty, a); p.s.z = lerp(p.s.z, p.tz, a); }
    NET.pT -= dt; if (NET.pT <= 0) { NET.pT = 1 / 12; NET.send({ k: 'p', ...NET.me() }); }
    if (NET.host) { NET.sT -= dt; if (NET.sT <= 0) { NET.sT = .1; NET.send(NET.mkSnap()); NET.checkOver(); } }
  },
  mkSnap() {
    const en = [];
    for (const e of G.en) { if (e.dead) continue; en.push([e.id, ETN.indexOf(e.crate ? 'crate' : e.t), Math.round(e.x), Math.round(e.y), Math.round(e.z), e.f, Math.round(e.hp), e.mhp, ST.indexOf(e.st), e.spawnT > 0 ? 1 : 0, e.slam ? 1 : 0, Math.round((e.tm || 0) * 100), e.frz > 0 ? 1 : 0, e.curse > 0 ? 1 : 0]); }
    const o = { k: 's', r: G.room, w: G.wave, g: G.gate, en };
    const b = G.boss; if (b && !b.dead) o.b = { id: b.id, lane: Math.round(b.lane || 0), dir: b.dir || 0, core: b.core > 0 ? Math.round(b.core * 100) : 0, ph2: b.ph2, cols: b.cols, segs: b.segs ? b.segs.map(s => [Math.round(s.x), Math.round(s.y)]) : null, ri: b.rise };
    return o;
  },
  snap(o) {
    NET.sAt = G.t; if (o.r !== G.room) return; G.wave = o.w; const seen = new Set();
    for (const a of o.en) {
      const [id, ti, ex, ey, ez, f, hp, mhp, si, sp, slam, tm, frz, cur] = a, t = ETN[ti]; seen.add(id);
      let e = G.en.find(q => q.id === id);
      if (!e) { e = mkEnemy(t, ex, ey); e.id = id; e.z = ez; e.hp = hp; e.mhp = mhp; G.en.push(e); if (isB(e)) { G.boss = e; sfx('roar'); G.shake = 8; } }
      if (e.dead) continue;
      const st = ST[si] || 'walk', st0 = e.st;
      e.tx = ex; e.ty = ey; e.tz = ez; e.f = f; if (hp < e.hp - 1 && !(e.fl > 0)) e.fl = .09; e.hp = hp; e.mhp = mhp; e.spawnT = sp ? Math.max(e.spawnT || 0, .1) : 0; e.slam = slam; e.tm = tm / 100; e.frz = frz ? .2 : 0; e.curse = cur ? .2 : 0;
      if (st !== st0) { e.st = st; if (st === 'swing') swingHit(e); if (st === 'roar') { sfx('roar'); G.shake = 10; tx(e.x, e.y - 170, '분노!', '#ff2244', 20); } if (st === 'stun' && t === 'boss') { G.shake = 12; sfx('boom'); burst(e.x + e.f * 60, e.y - 50, 20, '#ffb347', 30, 300); tx(e.x, e.y - 170, '코어 노출!', '#ffd166', 18); } if (st === 'charge' || st === 'laser') sfx('warn'); if (st === 'down') burst(e.x, e.y, 6, '#ffffff', 5, 60); if (st === 'land') { G.shake = 14; sfx('boom'); } if (st === 'tired') tx(e.x, e.y - 180, '빈틈!', '#ffd166', 16); }
    }
    if (o.b) { const b = G.en.find(q => q.id === o.b.id); if (b) { b.lane = o.b.lane; b.dir = o.b.dir; b.core = o.b.core / 100; b.ph2 = o.b.ph2; b.cols = o.b.cols; b.tsegs = o.b.segs; if (o.b.ri != null) b.rise = o.b.ri; } }
    for (const e of G.en) if (!e.dead && !seen.has(e.id)) e.dead = 1; // 방장 쪽에서 이미 사라진 적
    if (o.g && !G.gate) { G.gate = 1; roomClear(); }
  },
  // 손님: 적을 받은 위치로 부드럽게 옮기고 깜빡임·애니메이션만 진행
  enemyFrame(dt) {
    const a = Math.min(1, dt * 12);
    for (const e of G.en) {
      if (e.dead) continue; e.fl -= dt; e.tm -= dt; if (e.spawnT > 0) e.spawnT -= dt;
      if (e.tx != null) { const ox = e.x; e.x = lerp(e.x, e.tx, a); e.y = lerp(e.y, e.ty, a); e.z = lerp(e.z, e.tz, a); if (e.st === 'walk') e.ph += Math.abs(e.x - ox) * .06 + dt * 2; }
      if (isB(e)) { if (e.tsegs) e.segs.forEach((s, i) => { const q = e.tsegs[i]; if (q) { s.x = lerp(s.x, q[0], a); s.y = lerp(s.y, q[1], a); } }); e.core -= dt; bossHurt(e); }
    }
  },
  hit(e, dmg, h, dir, bl) { if (!e.id) return; NET.send({ k: 'hit', to: NET.hostId, id: e.id, dmg, dir, bl: bl ? 1 : 0, h: { d: h.d, kb: h.kb, lift: h.lift || 0, st: h.st, s: h.s } }); },
  rhit(e, o, pr) {
    const col = pr && CL[pr.cls] ? CL[pr.cls].col : '#ffffff', h = o.h || {}, dmg = Math.max(0, Math.min(99999, +o.dmg || 0));
    e.hp -= dmg; e.fl = .09; const hy = e.y - e.z - e.h * .55; spark(e.x, hy, col, 14); tx(e.x + rnd(-10, 10), e.y - e.z - e.h - 14, dmg.toLocaleString(), col, 13);
    if (o.bl) { e.vx = o.dir * 40; dieCheck(e, o.dir); return; }
    react(e, H({ d: h.d || 1, kb: h.kb || 40, lift: h.lift || 0, st: h.st || .3, s: h.s || 'slash' }), o.dir || 1, h.s === 'heavy' || h.d >= 2);
  },
  becomeHost() { tx(G.P.x, G.P.y - 140, '이제 내가 방장이에요', '#7df9ff', 13); for (const e of G.en) { e.tx = null; if (isB(e)) { e.tsegs = null; if (!e.st) e.st = 'idle'; } } },
};
// 적이 쫓을 대상: 가장 가까운 살아 있는 동료(방장 계산용)
function tgt(e) { let best = G.P, bd = 1e9; for (const o of NET.tgtList()) { const d = Math.abs(o.x - e.x) + Math.abs(o.y - e.y) * 2; if (d < bd) { bd = d; best = o; } } return best; }
// 동료 직업 그림(필요한 직업만 한 번 굽기)
const PSPR = {};
function buildPeer(cls) { const k = sprK(); if (!CL[cls]) return; if (PSPR[cls] && PSPR[cls].k === k) return; const c = CL[cls], o = { k, p: {} }; if (ATL.sp[cls]) { o.p = ATL.sp[cls]; PSPR[cls] = o; return; } for (const f of FRAMES) o.p[f] = bake(ART[cls], joints(f), k, c.col, c.col2, [360, 300, 30]); PSPR[cls] = o; }
function drawPeer(g, pr) {
  const s = pr.s, S = PSPR[pr.cls]; if (!S) return; const sp = S.p[pr.fr] || S.p.idle; if (!sp) return;
  g.save(); if (pr.gh) g.globalAlpha = .35; else if (pr.inv && Math.floor(G.t * 20) % 2) g.globalAlpha = .6;
  put(g, sp, s.x, s.y - s.z, pr.dd || 1, .5 * CS, 0, pr.gh ? -(pr.dd || 1) * 1.2 : 0); g.globalAlpha = 1;
  const ny = s.y - s.z - 118; g.font = '400 11px ' + FONT_K; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(pr.name, s.x, ny); g.fillStyle = CL[pr.cls].col; g.fillText(pr.name, s.x, ny);
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(s.x - 18, ny + 4, 36, 4); g.fillStyle = '#6bff9a'; g.fillRect(s.x - 18, ny + 4, 36 * Math.max(0, (pr.hp || 0) / (pr.mh || 1)), 4); g.restore();
}
function peerShadows() { const L = []; if (NET.on) for (const p of NET.peers.values()) if (p.s) L.push({ peer: p, x: p.s.x, y: p.s.y, z: p.s.z, w: 26 }); return L; }
// 로비 '협동' 탭
function coopTab() {
  let h = '<div class="nr-box"><h3>🤝 협동 던전 (2~4명)</h3>';
  if (NET.avail === undefined) { NET.avail = null; fetch('/api/coop?r=TEST').then(r => r.json()).then(j => { NET.avail = !!j.on; }).catch(() => { NET.avail = false; }).then(() => { if (!G && tab === 'coop') lobby(); }); }
  if (NET.avail === false && NET.state === 'idle' && !/^(localhost|127\.)/.test(location.hostname)) return h + '<p class="nr-note">🛠️ 협동 방 서버를 준비하고 있어요. 곧 열려요!</p></div>';
  if (NET.state === 'idle' || NET.state === 'conn') {
    h += '<p class="nr-note">친구와 같은 던전에 들어가요. 방을 만들고 코드를 알려 주거나, 받은 코드로 들어가세요. 각자 고른 직업으로 싸우고, 얻은 아이템·골드는 각자 가져가요.</p>'
      + '<div class="nr-row"><span>새 방</span><button type="button" class="nr-sb" data-co="new"' + (NET.state === 'conn' ? ' disabled' : '') + '>방 만들기</button></div>'
      + '<div class="nr-row"><span><input id="nr-code" maxlength="6" placeholder="방 코드" autocomplete="off" style="width:110px;font:inherit;padding:6px 8px;border-radius:8px;border:2px solid #4b3a8a;background:#0d0a22;color:#fff;text-transform:uppercase"></span><button type="button" class="nr-sb g" data-co="join"' + (NET.state === 'conn' ? ' disabled' : '') + '>참가</button></div>';
    if (NET.msg) h += '<p class="nr-note" style="color:#ffb3c6">' + NET.msg + '</p>';
  } else {
    const me = { id: NET.id, name: NET.nick + ' (나)', cls: pick }, all = [me, ...NET.peers.values()];
    h += '<div class="nr-row"><span>방 코드 <b style="font-size:22px;letter-spacing:4px;color:#ffd166">' + NET.room + '</b></span><button type="button" class="nr-sb" data-co="share">초대 링크 복사</button></div>';
    h += all.map(p => '<div class="nr-row"><span>' + (p.id === NET.hostId ? '👑 ' : '') + esc(p.name) + '</span><span style="color:' + (CL[p.cls] ? CL[p.cls].col : '#fff') + '">' + (CL[p.cls] ? CL[p.cls].name : '?') + '</span></div>').join('');
    h += '<p class="nr-note">직업과 장은 「출발」 탭에서 바꿀 수 있어요. ' + all.length + ' / 4명' + (NET.host ? ' · 출발할 장: <b style="color:' + CH[Math.min(SV.pch, chU() - 1)].col + '">' + (Math.min(SV.pch, chU() - 1) + 1) + '장 ' + CH[Math.min(SV.pch, chU() - 1)].name + '</b>' : '') + '</p>';
    h += NET.host ? '<button type="button" class="nr-go" data-co="start">함께 출발 ▶</button>' : '<p class="nr-note">👑 방장이 출발하면 같이 시작해요.</p>';
    h += '<div class="nr-row"><span></span><button type="button" class="nr-sb" data-co="leave">방 나가기</button></div>';
    if (NET.msg) h += '<p class="nr-note" style="color:#ffb3c6">' + NET.msg + '</p>';
  }
  return h + '</div>';
}
function coopClick(k) {
  if (k === 'new') { const A2 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A2[(Math.random() * A2.length) | 0]; NET.connect(c); lobby(); return; }
  if (k === 'join') { const v = (document.getElementById('nr-code') || {}).value || ''; const c = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { NET.msg = '방 코드 4자리를 넣어 주세요.'; lobby(); return; } NET.connect(c); lobby(); return; }
  if (k === 'leave') { NET.leave(); lobby(); return; }
  if (k === 'start') { if (!NET.host) return; NET.on = true; NET.setHost(NET.id); NET.send({ k: 'start', ch: Math.min(SV.pch, chU() - 1) }); start(pick, Math.min(SV.pch, chU() - 1)); return; }
  if (k === 'share') { const u = location.origin + location.pathname + '#coop=' + NET.room; NET.msg = u; try { navigator.clipboard.writeText(u).then(() => { NET.msg = '초대 링크를 복사했어요: ' + u; if (!panel.hidden && NET.state === 'room' && !(G && G.mode === 'play')) lobby(); }, () => {}); } catch (e) {} lobby(); }
}
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* =================== 화면·입력 =================== */
function css() {
  const st = document.createElement('style'); const K = FONT_K;
  st.textContent = '.nr-ov{position:fixed;inset:0;z-index:9999;background:#05040c;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font-family:system-ui,sans-serif}.nr-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.nr-btns{position:absolute;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:10px;z-index:2}.nr-btns button::after{content:"";position:absolute;inset:-7px -6px -8px}.nr-btns button{position:relative;width:34px;height:34px;border-radius:10px;border:1px solid #ffffff33;background:#0c0620cc;color:#fff;font-size:14px;cursor:pointer}'
    + '.nr-pn{position:absolute;inset:0;z-index:3;background:radial-gradient(120% 90% at 50% 100%,#2a1458 0%,#0b0820 55%,#05040c 100%);overflow:auto;color:#eee;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 16px max(12px,env(safe-area-inset-left))}'
    + '.nr-pn .nr-t{display:block;font-family:' + K + ';font-weight:400;text-align:center;margin:4px 0 2px;font-size:30px;background:linear-gradient(#fff,#c9a6ff);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px #b46bff88)}.nr-sub{text-align:center;color:#7df9ff;font-size:11px;letter-spacing:.3em;margin:0 0 8px}'
    + '.nr-tabs{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 10px}.nr-tabs button{border:1px solid #ffffff2a;background:#ffffff0d;color:#cfc8ff;border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;cursor:pointer}.nr-tabs button.on{background:#7df9ff;color:#06101a;border-color:#7df9ff;font-weight:700}'
    + '.nr-cls{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;max-width:900px;margin:0 auto}@media (max-width:640px) and (orientation:portrait){.nr-cls{grid-template-columns:repeat(3,1fr)}}'
    + '.nr-c{position:relative;border-radius:14px;border:1.5px solid #ffffff22;background:linear-gradient(#18163a,#0a0918);padding:6px 6px 8px;cursor:pointer;text-align:center;color:#fff;font:inherit}.nr-c.on{border-color:var(--c);box-shadow:0 0 18px color-mix(in srgb,var(--c) 50%,transparent)}.nr-c canvas{position:static;width:100%;height:auto;aspect-ratio:1/1.1}.nr-c b{display:block;font-family:' + K + ';font-weight:400;font-size:17px;color:var(--c)}.nr-c small{display:block;font-size:12px;color:#bbb;line-height:1.3;min-height:2.6em}.nr-c i{position:absolute;top:6px;right:6px;font-style:normal;font-size:12px;background:#ffffff1a;border-radius:8px;padding:1px 6px}'
    + '.nr-go{display:block;margin:12px auto 4px;padding:13px 34px;border:0;border-radius:999px;font-family:' + K + ';font-size:19px;color:#0a0618;background:linear-gradient(90deg,#7df9ff,#b46bff);box-shadow:0 0 22px #b46bff88;cursor:pointer}.nr-note{text-align:center;color:#9f97c9;font-size:12px;margin:6px 0}'
    + '.nr-box{max-width:620px;margin:0 auto;background:#0f0c26cc;border:1px solid #ffffff1a;border-radius:14px;padding:12px 14px}.nr-box h3{font-family:' + K + ';font-weight:400;margin:2px 0 8px;color:#ffd166;font-size:18px}.nr-row{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px 0;border-bottom:1px solid #ffffff10;font-size:13px}.nr-row:last-child{border:0}.nr-row .nr-sb{min-height:44px;min-width:64px}.nr-res .nr-rs button{min-height:44px}.nr-chs{padding-bottom:0}.nr-gob .nr-note{margin:4px 0}.nr-gow{display:contents}@media (max-height:500px){.nr-gob{display:flex;align-items:center;gap:10px;margin-top:2px;position:sticky;bottom:-12px;z-index:2;padding:4px 0 max(2px,env(safe-area-inset-bottom));background:linear-gradient(#150b3200,#150b32f5 30%)}.nr-gob .nr-note{flex:1;margin:0;font-size:12px;line-height:1.35;text-align:left}.nr-gob .nr-note+.nr-note{display:none}.nr-gob .nr-go{flex:none;margin:0!important}}@media (max-width:640px) and (orientation:portrait){.nr-gob{display:contents}.nr-gow{display:block;position:sticky;bottom:-16px;z-index:2;margin:18px calc(0px - max(12px,env(safe-area-inset-right))) -16px calc(0px - max(12px,env(safe-area-inset-left)));padding:10px 0 calc(16px + max(10px,env(safe-area-inset-bottom)));background:#0b0820;text-align:center}.nr-gow .nr-go{margin:0 auto!important}.nr-c{display:flex;flex-direction:column;justify-content:flex-start}}'
    + '.nr-pt canvas,.nr-ski canvas,.nr-skv canvas{position:static;display:block;box-shadow:none!important;background:none!important;border:0!important;box-shadow:none!important}.nr-pt canvas{width:64px;height:64px}.nr-ski canvas{width:30px;height:30px}.nr-skv canvas{width:150px;height:165px;flex:none}.nr-pets{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.nr-pt{border:1px solid #ffffff22;background:#ffffff0d;border-radius:12px;padding:8px 6px;color:#fff;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}.nr-pt.on{border-color:#ffd166;background:#ffd16622}.nr-pt i{font-style:normal;font-size:12px;color:#ffd166}.nr-pt small{font-size:12px;color:#cfd3ff;line-height:1.35}'
    + '.nr-skc{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.nr-skc button{border:1px solid var(--c);background:transparent;color:#fff;border-radius:99px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer}.nr-skc button.on{background:var(--c);color:#08061a;font-weight:700}.nr-skv{display:flex;align-items:center;gap:12px;font-size:13px;position:sticky;top:-12px;z-index:2;background:#0f0c26;border-bottom:1px solid #ffffff1a;margin:0 -14px;padding:4px 14px}.nr-skv p{margin:3px 0}.nr-skv em{color:#ffd166;font-style:normal;font-size:12px}'
    + '.nr-skl{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}.nr-ski{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border:1px solid #ffffff14;border-radius:10px;padding:5px 6px;font-size:12px}.nr-ski.on{border-color:#ffd166}.nr-ski b{flex:1;min-width:50px}.nr-ski small{color:#ffd166;width:100%;order:3}.nr-ski small,.nr-dex small,.nr-row small{font-size:12px}.nr-ski .nr-sb{padding:4px 7px;font-size:12px}'
    + '.nr-sb{border:0;border-radius:10px;padding:6px 10px;font:inherit;font-size:12px;cursor:pointer;background:#7df9ff;color:#06101a;font-weight:700;white-space:nowrap}.nr-sb.g{background:#ffffff1a;color:#fff}.nr-sb:disabled{opacity:.4}'
    + '.nr-bar{height:8px;background:#ffffff14;border-radius:4px;overflow:hidden}.nr-bar>i{display:block;height:100%;background:linear-gradient(90deg,#ff8fd8,#ffd6f5)}.nr-dex{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px}.nr-dex div{background:#ffffff0a;border-radius:10px;padding:8px;font-size:12px;text-align:center}.nr-dex .no{color:#666}'
    + '.nr-res h2{all:unset;display:block;font-family:'+K+';font-size:26px;color:#fff;margin:6px 0}.nr-res{max-width:440px;margin:max(112px,12vh) auto 0;text-align:center}.nr-res .sc{font-family:' + FONT_N + ';font-size:52px;line-height:1.05;color:#7df9ff;margin:4px 0 8px;text-shadow:0 0 16px #7df9ff;white-space:nowrap}.nr-res .sc small{display:block;font-family:system-ui,sans-serif;font-size:12px;letter-spacing:.3em;color:#9fe9ff;text-shadow:none}.nr-rs{display:flex;gap:8px;justify-content:center;margin-top:8px}.nr-res .nr-rs button{width:auto;flex:0 1 auto;padding:8px 16px;font-size:13px;font-weight:700;margin:0}.nr-res .nr-rs .p2{background:#ff3d9a33;color:#ffc2df;border:1px solid #ff3d9a88}'
    + '@media (max-height:500px){.nr-res{max-width:none;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 22px;margin:6px auto 0;text-align:left;align-items:start}.nr-res h2{font-size:22px;margin:2px 0}.nr-res .sc{font-size:32px;margin:2px 0 4px}.nr-res p{font-size:12.5px;margin:3px 0}.nr-res button{padding:10px;margin-top:6px}.nr-res .nr-rs{justify-content:flex-start}.nr-res .nr-note{text-align:left}}'
    + '@media (max-height:500px){.nr-chs{padding-bottom:0}.nr-ch .rks{display:none}.nr-ch{padding:4px}.nr-c{padding-bottom:2px!important;min-height:0!important}.nr-cls{margin-bottom:4px}.nr-tabs button{min-height:44px}.nr-ch small{font-size:12px}.nr-pn .nr-t{font-size:20px;margin:0}.nr-sub{display:none}.nr-tabs{margin-bottom:6px}.nr-c canvas{display:block;width:90%;margin:0 auto;aspect-ratio:1/.578;object-fit:cover;object-position:50% 62%}.nr-c i{font-size:12px;line-height:16px;top:-6px;right:4px;padding:0 6px;background:#1c1840;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);z-index:1}.nr-c small{display:none}.nr-go{margin:6px auto 2px;padding:12px 30px;font-size:17px;min-height:44px}.nr-pn>.nr-note{margin:2px 0}.nr-cls{margin-top:8px}.nr-chs .nr-ch small:first-child,.nr-chs .nr-ch b{display:inline}.nr-ch small:first-child{margin-right:5px}.nr-skv canvas{width:72px;height:79px}.nr-skv>div{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px}}@media (max-height:360px){.nr-c canvas{aspect-ratio:1/.5}}'
    + '.nr-res p{margin:5px 0;font-size:14px;color:#cfc8ff}.nr-res button{display:block;width:100%;margin:7px 0 0;padding:12px;border-radius:12px;border:0;font:inherit;font-size:15px;font-weight:800;cursor:pointer}.p1{background:#ffd23f;color:#1a0f00}.p2{background:#ff3d9a;color:#fff}.p3{background:#ffffff1a;color:#fff}.p4{background:#3ddc84;color:#04220f}'
    + '.nr-chs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-width:900px;margin:10px auto 0}@media (max-width:640px) and (orientation:portrait){.nr-chs{grid-template-columns:repeat(2,1fr)}}.nr-ch{border-radius:12px;border:1.5px solid #ffffff22;background:linear-gradient(#141232,#0a0918);color:#fff;padding:6px 4px;font:inherit;cursor:pointer;text-align:center}.nr-ch.on{border-color:var(--c);box-shadow:0 0 14px color-mix(in srgb,var(--c) 45%,transparent)}.nr-ch.lock{opacity:.45;cursor:default}.nr-ch b{display:block;font-family:' + K + ';font-weight:400;font-size:14px;color:var(--c)}.nr-ch small{display:block;font-size:12px;color:#9f97c9}.rks{display:flex;gap:3px;justify-content:center;margin:4px 0}.rks i{font-style:normal;font-size:12px;width:20px;height:20px;line-height:20px;border-radius:5px;background:#ffffff10;color:#8a84aa}.rks i.rS{background:#ffd166;color:#1a1000;font-weight:800}.rks i.rA{background:#7df9ff;color:#04121a;font-weight:800}.rks i.rB{background:#6bff9a33;color:#6bff9a}.rks i.rC{background:#ffffff22;color:#ddd}.nr-st p{margin:4px 0;font-size:13px;line-height:1.5}.nr-st h4{margin:10px 0 4px;color:#ffd166;font-size:13px}'
 + '.nr-rh{display:flex;align-items:center;gap:12px;justify-content:center}.nr-rh>div:last-child{min-width:0}.nr-rp{width:116px;flex:none;border-radius:16px;border:1.5px solid var(--c);background:radial-gradient(90% 70% at 50% 75%,color-mix(in srgb,var(--c) 30%,transparent),#0a0918 75%);box-shadow:0 0 18px color-mix(in srgb,var(--c) 35%,transparent);overflow:hidden}.nr-rp canvas{position:static;display:block;width:100%;height:auto}'
    + '.nr-rk{display:flex;gap:7px;justify-content:center;margin:8px 0 4px}.nr-rk span{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;color:#9f97c9}.nr-rk i{font-style:normal;width:36px;height:36px;line-height:36px;text-align:center;border-radius:10px;font-family:' + FONT_N + ';font-size:21px;background:#ffffff14;color:#8a84aa;transform:rotate(-7deg);box-shadow:inset 0 0 0 2px #ffffff22}.nr-rk i.rS{background:#ffd166;color:#1a1000;box-shadow:0 0 14px #ffd16699,inset 0 0 0 2px #fff8}.nr-rk i.rA{background:#7df9ff;color:#04121a;box-shadow:0 0 10px #7df9ff77}.nr-rk i.rB{background:#6bff9a33;color:#6bff9a;box-shadow:inset 0 0 0 2px #6bff9a88}.nr-rk i.rC{background:#ffffff22;color:#ddd}.nr-rk i.rN{opacity:.35;transform:none}'
    + '.nr-loot{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0 4px}.nr-loot span{display:flex;align-items:center;gap:5px;background:#ffffff0f;border:1px solid #ffffff22;border-radius:10px;padding:5px 10px;font-size:13px;color:#fff;font-weight:700}.nr-loot span.g{border-color:currentColor;background:color-mix(in srgb,currentColor 14%,transparent)}.nr-loot em{font-style:normal;font-size:18px;line-height:1}.nr-res .nr-best{color:#9f97c9;font-size:12.5px}'
    + '@media (min-width:900px) and (min-height:501px){.nr-res{max-width:920px;display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:26px;align-items:center;text-align:left;margin:auto;width:calc(100% - 58px);background:linear-gradient(160deg,#171238ee,#0b0920ee);border:1px solid #ffffff1f;border-radius:22px;padding:24px 28px;box-shadow:0 20px 60px #0008}.nr-rh{justify-content:flex-start;gap:20px}.nr-rp{width:190px}.nr-rk,.nr-loot{justify-content:flex-start}.nr-rk i{width:44px;height:44px;line-height:44px;font-size:26px}.nr-res .sc{font-size:58px}.nr-res h2{font-size:30px}.nr-rb{border-left:1px solid #ffffff14;padding-left:24px}html.nr-res-on .nr-pn{display:flex;flex-direction:column}}'
    + 'html.nr-res-on .btoast{top:14px!important;bottom:auto!important}@media (max-height:500px){html.nr-res-on .nr-pn{display:flex;flex-direction:column}html.nr-res-on .nr-res{margin:auto;width:100%}html.nr-res-on .nr-res .nr-ri{padding-bottom:6px!important}.nr-rp{width:70px;border-radius:12px}.nr-rh{justify-content:flex-start;gap:10px}.nr-rk,.nr-loot{justify-content:flex-start;margin:4px 0}.nr-rk i{width:26px;height:26px;line-height:26px;font-size:15px;border-radius:7px}.nr-rk span{font-size:12px;gap:1px}.nr-loot{flex-wrap:wrap;gap:4px}.nr-loot span{padding:2px 6px;font-size:12px;gap:3px;white-space:nowrap}.nr-loot em{font-size:13px}.nr-loot~p{display:inline-block;margin-right:12px}.nr-res .nr-ri{padding-bottom:50px}html.nr-res-on .btoast{top:auto!important;bottom:8px!important;left:auto!important;right:max(12px,env(safe-area-inset-right))!important;transform:none!important;max-width:44vw!important;font-size:12px!important;padding:6px 10px!important}}'
    + '.nr-pn>*{zoom:var(--nz,1)}.nr-rot{position:absolute;inset:0;z-index:5;display:none;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:' + K + ';font-size:20px;background:#05040cf2;padding:20px}@media (orientation:portrait) and (pointer:coarse){.nr-ov.play .nr-rot{display:flex}}'
    + '@media (max-width:500px){.nr-sub{font-size:12px}.nr-tabs button{min-height:44px;padding:6px 10px;flex:1 1 21%}}@media (max-width:500px),(max-height:500px){.nr-skc button{min-height:44px;min-width:44px;padding:4px 12px}.nr-ski{gap:10px 6px}.nr-ski .nr-sb,.nr-skv .nr-sb{min-height:44px;min-width:44px}.nr-ski .nr-sb+.nr-sb{margin-left:4px}}'; // r6: 폰 세로 — 탭 두 줄(4+3) · r7: 단추 44px·'미리보기'와 '사기' 사이 10px 를 폰 가로(max-height:500px)에도, 작은 글씨 12px 는 모든 화면
  document.head.appendChild(st);
}
function mkDom() {
  css(); ov = document.createElement('div'); ov.className = 'nr-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  btnBar = document.createElement('div'); btnBar.className = 'nr-btns'; btnBar.innerHTML = '<button type="button" data-k="m" aria-label="소리"></button><button type="button" data-k="p" aria-label="일시정지">Ⅱ</button><button type="button" data-k="x" aria-label="나가기">✕</button>'; ov.appendChild(btnBar);
  panel = document.createElement('div'); panel.className = 'nr-pn'; panel.hidden = true; ov.appendChild(panel);
  const rot = document.createElement('div'); rot.className = 'nr-rot'; rot.innerHTML = '📱↻<br>휴대폰을 가로로 돌려 주세요'; ov.appendChild(rot);
  document.body.appendChild(ov);
  const mb = btnBar.querySelector('[data-k=m]'); mb.textContent = A.muted ? '🔇' : '🔊';
  btnBar.addEventListener('pointerdown', e => e.stopPropagation());
  btnBar.onclick = e => { const k = e.target.dataset.k; if (k === 'm') { A.muted = !A.muted; mb.textContent = A.muted ? '🔇' : '🔊'; try { localStorage.setItem('raid_mute', A.muted ? '1' : '0'); } catch (er) {} if (A.master) A.master.gain.value = A.muted ? 0 : .5; } if (k === 'p') pause(!paused); if (k === 'x') { if (G && G.mode === 'play' && (G.bossDead || G.ending)) { finish(true); close(); return; } /* 보스 처치 뒤 클리어 장면(대화·엔딩 크레딧 포함, mode 는 아직 'play'): 판은 이미 이김 → 기록(클리어·점수 제출)을 마감하고 닫음 */ if (G && G.mode === 'play') { if (!twoTap(e.target, '한 번 더 누르면 나가기 (지금 판은 끝나요)')) return; twoTapClear(); if (NET.on) NET.leave(); G = null; lobby(); } else { if (G && G.mode === 'dying') finish(false); close(); } } };  /* 쓰러짐 연출 중 ✕: 결과(점수 제출)를 먼저 끝내고 닫음 */
  addEventListener('resize', () => { if (!ov.hidden) { layout(); rotPause(); } });
  const relKeys = () => { for (const k in keys) keys[k] = 0; touch.stick = null; for (const id in touch.btn) delete touch.btn[id]; inp.atkH = 0; }; /* 창을 떠나면 keyup 이 안 오니 눌린 키를 모두 뗌(협동·카운트다운 중에도) */
  addEventListener('pagehide', () => { if (G && G.mode === 'play' && (G.bossDead || G.ending)) finish(true); }); /* 보스를 이긴 뒤 엔딩 중에 나가도 보상·클리어는 저장 */
  document.addEventListener('visibilitychange', () => { if (document.hidden) relKeys(); if (document.hidden && G && G.mode === 'play' && !paused) pause(true, true); });
  addEventListener('blur', () => { relKeys(); if (!ov.hidden && G && G.mode === 'play' && !paused && !DEBUG) pause(true, true); });
  input();
}
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2); if (cw * ch * dpr * dpr > 3.6e6) dpr = Math.sqrt(3.6e6 / (cw * ch));
  let s = ch / VH; VW = clamp(cw / s, 480, 760); s = Math.min(s, cw / VW);
  lay = { s, dpr, cw, ch, ox: (cw - VW * s) / 2, oy: (ch - VH * s) / 2 };
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  touch.on = matchMedia('(pointer:coarse)').matches || DEBUG && /touch/.test(location.hash);
  panel.style.setProperty('--nz', !touch.on && ch >= 700 && cw >= 1200 ? clamp(ch / 700, 1.15, 1.8).toFixed(2) : '1'); // PC 큰 화면: 로비·결과 패널을 화면 높이에 맞춰 키움(1080p 1.54배: 10px 글씨→15px)
  if (G) buildSprites(G.cls); scFit();
}
const KEYMAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyZ: 'atk', KeyJ: 'atk', KeyX: 'jump', KeyK: 'jump', KeyC: 'dash', KeyL: 'dash', KeyA: 's0', KeyS: 's1', KeyD: 's2', KeyF: 's3', KeyV: 'ult', Space: 'ult', KeyE: 'rev' };
function input() {
  addEventListener('keydown', e => {
    if (ov.hidden) return; if (e.code === 'KeyP' || e.code === 'Escape') { pause(!paused); return; }
    if (paused && G && G.autoP) { pause(false); return; }
    if (G && G.ending && !paused) { if (!e.repeat) endSkip(); e.preventDefault(); return; }
    if (G && G.talk && !NET.on && !G.talk.free && !paused) { if (!e.repeat) talkNext(); e.preventDefault(); return; }
    const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return; if (!G || (G.mode !== 'play' && G.mode !== 'dying')) return;
    const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return; keys[k] = 1;
    if (k === 'l' || k === 'r') { const now = performance.now(); if (keys['last' + k] && now - keys['last' + k] < 260) inp.dash = 1; keys['last' + k] = now; }
    if (k === 'atk') inp.atk = 1; if (k === 'jump') inp.jump = 1; if (k === 'dash') inp.dash = 1; if (k[0] === 's' && k.length === 2) inp.sk[+k[1]] = 1; if (k === 'ult') inp.ult = 1; if (k === 'rev') inp.rev = 1;
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = 0; });
  const toL = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) - lay.ox) / lay.s, ((e.clientY - r.top) - lay.oy) / lay.s]; };
  cv.addEventListener('pointerdown', e => {
    audioInit(); if (!G) return; if (paused && G.autoP) { pause(false); return; } if (G.ending) { endSkip(); return; } if (G.talk && !NET.on && !G.talk.free && !paused) { talkNext(); return; }
    const [lx, ly] = toL(e); touch.on = touch.on || e.pointerType === 'touch'; if (!touch.on) return;
    const T = touchLayout(); for (const k in T) { const [bx, by, r] = T[k]; if (Math.hypot(lx - bx, ly - by) < r + 8) { touch.btn[e.pointerId] = k; if (k === 'atk') { inp.atk = 1; inp.atkH = 1; } else if (k === 'jump') inp.jump = 1; else if (k === 'dash') inp.dash = 1; else if (k === 'ult') inp.ult = 1; else if (k === 'rev') inp.rev = 1; else inp.sk[+k[1]] = 1; return; } }
    if (lx < VW * .55 && !touch.stick) touch.stick = { id: e.pointerId, x0: lx, y0: ly, dx: 0, dy: 0 };
  });
  cv.addEventListener('pointermove', e => { const s = touch.stick; if (!s || s.id !== e.pointerId) return; const [lx, ly] = toL(e); let dx = (lx - s.x0) / 34, dy = (ly - s.y0) / 34; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } if (l > 2.2) { s.x0 = lx - dx * 34; s.y0 = ly - dy * 34; } s.dx = dx; s.dy = dy; });
  const up = e => { if (touch.stick && touch.stick.id === e.pointerId) touch.stick = null; if (touch.btn[e.pointerId] === 'atk') inp.atkH = 0; delete touch.btn[e.pointerId]; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function readMove() {
  let mx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), my = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); inp.atkH = inp.atkH && (keys.atk || Object.values(touch.btn).includes('atk')) ? 1 : 0; if (keys.atk) inp.atkH = 1;
  if (touch.stick) { const s = touch.stick; mx = Math.abs(s.dx) > .25 ? s.dx : 0; my = Math.abs(s.dy) > .3 ? s.dy : 0; }
  if (G && G.bot) { const b = botInput(); mx = b[0]; my = b[1]; }
  inp.mx = clamp(mx, -1, 1); inp.my = clamp(my, -1, 1);
}
function botInput() {
  const P = G.P; let best = null, bd = 1e9; for (const e of G.en) { if (e.dead || e.spawnT > 0) continue; const d = Math.abs(e.x - P.x) + Math.abs(e.y - P.y) * 2; if (d < bd) { bd = d; best = e; } }
  if (!best) return [G.gate ? 1 : 0, 0];
  if (best.t === 'boss' && best.core > 0 && best.segs && best.segs[2]) best = { x: best.segs[2].x, y: best.y }; // 코어 노출이면 코어를 친다(사람처럼)
  const rng = /arrow|bolt|needle/.test(JSON.stringify(G.c.combo[0])) || G.cls === 'mage' ? 150 : 55; let side = Math.sign(P.x - best.x) || 1; const wall = G.boss && G.boss.t === 'hydra' ? G.boss.x - 40 : G.L - 20; if (best.x + side * rng * .8 < 20 || best.x + side * rng * .8 > wall) side = -side; const dx = best.x + side * rng * .8 - P.x, dy = best.y - P.y;
  if (Math.abs(dx) < 30 && Math.abs(dy) < 14) { P.f = Math.sign(best.x - P.x) || 1; inp.atkH = 1; for (let i = 0; i < 4; i++) if (P.cd[i] <= 0 && P.mp > 40 && Math.random() < .03) inp.sk[i] = 1; if (P.ult >= 100) inp.ult = 1; return [0, 0]; }
  return [Math.abs(dx) > 8 ? Math.sign(dx) : 0, Math.abs(dy) > 6 ? Math.sign(dy) : 0];
}
/* =================== 진행 =================== */
function update(dt) {
  G.tipCd = (G.tipCd || 0) - dt; G.shake = Math.max(0, G.shake - dt * 30); if (G.kick) { G.kick *= Math.pow(.0005, dt); if (Math.abs(G.kick) < .2) G.kick = 0; } G.flash = Math.max(0, G.flash - dt * 3); G.fade = Math.max(0, G.fade - dt * 2.5); G.redT = Math.max(0, (G.redT || 0) - dt);
  if (G.ending) { G.ending.t += dt; if (NET.on) NET.tick(dt); if (G.ending.t > 60) { G.ending.t = 9; endSkip(); } return; }
  if (G.talk) { const tk = G.talk; talkUpdate(dt); if (!NET.on && !tk.free) return; }
  if (G.stop > 0) { G.stop -= dt; return; }
  const real = dt; if (G.slow > 0) { G.slow -= real; dt *= .3; }
  G.t += dt; G.ultFx = Math.max(0, (G.ultFx || 0) - real * 1.2); if (G.ultCut && (G.ultCut.t += real) > 1.15) G.ultCut = null; if (G.bossCut && !G.talk && (G.bossCut.t += real) > 2.4) G.bossCut = null; G.flashC = G.flash > 0 ? G.flashC : null; if (!G.talk && !(G.rank && G.rank.t > 0)) { G.tipT -= dt; G.rtT = (G.rtT || 0) + real; } if (G.rank) G.rank.t -= real; if (G.hatch > 0 && !(G.rank && G.rank.t > 0)) G.hatch -= real; // 동료 알림은 방 평가 도장이 사라진 뒤
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
  if (G.mode === 'dying') { G.deadT -= real; fxUpdate(dt); for (const e of G.en) if (!e.dead && !isB(e)) physE(e, dt); if (G.deadT <= 0) finish(false); return; }
  playerUpdate(dt);
  if (NET.guest) NET.enemyFrame(dt);
  else for (const e of G.en) { if (e.dead) continue; if (isB(e)) bossUpdate(e, dt); else if (!e.crate) enemyUpdate(e, dt); else e.fl -= dt; }
  if (NET.on) NET.tick(dt);
  projUpdate(dt); areaUpdate(dt); hazUpdate(dt); totemUpdate(dt); petUpdate(dt); { const se = skEq(G.cls); if (se.t) skinTrail(G.P, se.t, dt); } itemUpdate(dt); fxUpdate(dt); roomUpdate(dt);
  G.en = G.en.filter(e => !e.dead);
  { // 카메라: 플레이어와 가장 가까운 교전 적의 중간을 따라가고, 둘 다 화면 15%~오른쪽 한계 안에. 폰은 오른쪽 버튼 무리(약 210 논리px)를 '가려진 영역'으로 보고 그 앞까지만 싸움판으로 씀
    const P = G.P, BTN = touch.on ? 215 : 0, lo = VW * .15, hi = touch.on ? VW - BTN : VW * .75; let tg = null, bd = 430;
    for (const e of G.en) { if (e.dead || e.crate || e.spawnT > 0) continue; const d = Math.abs(e.x - P.x) + Math.abs(e.y - P.y); if (d < bd) { bd = d; tg = e; } }
    let tc = P.x - (touch.on ? VW * .36 : VW * .42);
    if (tg) { const ex = isB(tg) ? clamp(tg.x, P.x - 260, P.x + 260) : tg.x, a = Math.min(P.x, ex), b2 = Math.max(P.x, ex); tc = (a + b2) / 2 - (lo + hi) / 2; if (b2 - a < hi - lo) tc = clamp(tc, b2 - hi, a - lo); else tc = P.x - (ex > P.x ? lo : hi); }
    const B = G.boss && !G.boss.dead ? G.boss : null; let cMin = Math.min(0, P.x - (touch.on ? 160 : 56)); // r5: 폰 146→160(등이 이동 패드 바깥 원과 안 겹치게) · r4: 왼쪽 벽에 붙으면 카메라를 방 밖으로 조금 열어 몸이 화면 끝(폰은 이동 패드 밑)에서 잘리지 않게. 벽에서 떨어져 있으면 전과 같음(cMin 0)
    if (B) { const bl = B.x - VW * .15 - 70, bh = B.x - hi + (touch.on ? (B.f > 0 ? 138 : 104) : 90); // 보스 머리(몸 중심)가 화면 가장자리 15% 안쪽 — 플레이어가 화면 안에 남을 때만. 폰: 머리 그림 끝(보는 쪽 +130)이 버튼 무리 왼쪽에 오게
      if (bh <= bl) { const t2 = clamp(tc, bh, bl); if (P.x - t2 > 24 && P.x - t2 < hi - 10) tc = t2; else if (touch.on && t2 > tc) tc = Math.max(tc, Math.min(t2, P.x - 40)); /* 둘 다 못 담으면 플레이어가 남는 데까지만 당김 */ } cMin = -VW * .3; }
    const cMax = touch.on ? Math.max(0, G.L - VW + BTN + 15) : Math.max(0, G.L - VW) + VW * .12; // 폰: 방 끝(G.L)이 버튼 무리 왼쪽에 오도록 카메라를 방 끝 너머로 더 엶(바닥·벽은 타일이라 이어서 그려짐)
    tc = clamp(tc, cMin, cMax); G.camX = lerp(G.camX, tc, Math.min(1, dt * 5)); }
  G.ocX = lerp(G.ocX, touch.on ? clamp(G.P.x - VW * .36, 0, Math.max(0, G.L - VW) + VW * .2) : clamp(G.P.x - VW * .42, 0, Math.max(0, G.L - VW)), Math.min(1, dt * 8)); // 난이도 기준선(감독관 3차): 적이 공격·필살기를 쓸 수 있는 '화면 안' 판정은 예전 카메라 식 그대로 따로 계산한다. 그림용 카메라(G.camX)를 바꿔도 적이 때릴 수 있는 시간이 달라지지 않게(BK 가 정한 난이도 숫자)
}
function loop(now) {
  raf = requestAnimationFrame(loop); let dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (!G) { drawIdle(); return; }
  readMove(); if (G.fast) dt *= G.fast;
  if (G.cnt > 0 && !paused) { G.cnt -= dt; }
  else if (!paused && (G.mode === 'play' || G.mode === 'dying')) { acc += dt; let n = 0; while (acc >= STEP && n < 8) { update(STEP); acc -= STEP; n++; if (G.mode === 'over') { acc = 0; break; } } if (n >= 8) acc = 0; if (A.ctx) music(G.R && G.R.boss); }
  else acc = 0;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#05040c'; x.fillRect(0, 0, cv.width, cv.height);
  draw();
}
function drawIdle() { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#05040c'; x.fillRect(0, 0, cv.width, cv.height); }
// 휴대폰을 세로로 돌리면 '가로로 돌려 주세요' 판이 화면을 덮는다: 그동안은 판을 멈춘다(혼자 하기)
const rotOn = () => { try { return matchMedia('(orientation:portrait) and (pointer:coarse)').matches; } catch (e) { return false; } };
function rotPause() { if (G && G.mode === 'play' && !paused && rotOn()) pause(true, true); }
function pause(p, auto) {
  if (!G || G.mode !== 'play' || NET.on) return;
  if (!p && paused && rotOn()) return; // 아직 세로면 이어 하지 않음
  if (p) { if (paused || (G.cnt > 0 && !auto)) return; if (!auto) { if (G.pauseLeft <= 0) { tx(G.P.x, G.P.y - 120, '멈춤은 한 판에 1번!', '#ff5e7e', 13); return; } G.pauseLeft--; } paused = true; G.autoP = !!auto; if (A.ctx) A.ctx.suspend(); }
  else { if (!paused) return; paused = false; G.cnt = 3; if (A.ctx) A.ctx.resume(); }
  touch.stick = null; for (const k in keys) keys[k] = 0; inp.atk = inp.atkH = inp.jump = inp.dash = inp.ult = inp.rev = 0; inp.sk = [0, 0, 0, 0]; /* 멈춘 동안 누른 단추가 이어 할 때 터지지 않게 */ last = performance.now();
}
/* =================== 로비: 출발·동료·장비·도감 =================== */
let tab = 'go', pick = null, dexT = 'm', shopT = 'm', skPrev = null;
function portrait(k, w) { const c = document.createElement('canvas'), h = w * 1.1, d = Math.min(2, window.devicePixelRatio || 1); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); const pf = k === 'archer' ? 'cast' : 'c1b'; if (!ATL.sp[k] && !ATL.done) { g.fillStyle = rg(g, w / 2, h * .6, 4, w * .5, [[0, CL[k].col + '44'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText('불러오는 중…', w / 2, h * .62); return c; } const sp = ATL.sp[k] ? ATL.sp[k][pf] : bake(ART[k], joints(pf), .7 * d / d * 1.4, CL[k].col, CL[k].col2); g.fillStyle = rg(g, w / 2, h * .8, 4, w * .7, [[0, CL[k].col + '33'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h); put(g, sp, w / 2 - 4, h * .96 - (k === 'fairy' ? 0 : 0), 1, w / 260, 0); return c; }
function lobby() {
  sync();
  document.documentElement.classList.remove('nr-res-on'); ov.classList.remove('play'); panel.hidden = false; btnBar.hidden = true; pick = pick || SV.last || 'knight'; const gl = guildLv();
  let h = '<div class="nr-t">네온 레이드</div><p class="nr-sub">NEON RAID</p><p class="nr-note">💰 ' + SV.mats.gold.toLocaleString() + 'G · 💎 강화석 ' + SV.mats.stone + ' · 🍬 젤리 ' + SV.mats.jelly + '</p><div class="nr-tabs">' + [['go', '출발'], ['coop', '협동' + (NET.state === 'room' ? ' ' + (NET.peers.size + 1) + '명' : '')], ['pet', '동료'], ['gear', '장비'], ['shop', '상점'], ['dex', '도감']].map(t => '<button type="button" data-t="' + t[0] + '"' + (tab === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>').join('') + '<button type="button" data-t="exit">나가기</button></div>';
  if (tab === 'go') {
    h += '<div class="nr-cls">' + CLS.map(k => '<button type="button" class="nr-c' + (pick === k ? ' on' : '') + '" data-c="' + k + '" style="--c:' + CL[k].col + '"><i>' + CL[k].tag + '</i><span class="pc" data-p="' + k + '"></span><b>' + CL[k].name + '</b><small>Lv.' + SV.lv[k] + ' · ' + CL[k].desc + '</small></button>').join('') + '</div>';
    const st = stats(pick), c = CL[pick];
    h += chMap() + '<div class="nr-gob"><p class="nr-note">⚡ 전투력 <b style="color:#ffd166">' + power(pick).toLocaleString() + '</b> · ' + c.name + ' 체력 ' + st.hp + ' · 공격 ' + st.atk + ' · 기술: ' + c.sk.map(s => s.name).join(' · ') + ' · 필살기 ' + c.ult.name + '</p><p class="nr-note">🛡️ 모험단 Lv.' + gl + ' (모든 직업 +' + gl + '%) · 직업을 골고루 키우면 모험단이 자라요</p>' + '<div class="nr-gow"><button type="button" class="nr-go" data-go="1">' + (Math.min(SV.pch, chU() - 1) + 1) + '장 · 균열 속으로 ▶</button></div></div>'; // 전투력·기술 줄을 출발 버튼 위로(1366·폰에서 맨 아래 줄 잘림 방지)
  } else if (tab === 'coop') { h += coopTab();
  } else if (tab === 'pet') {
    const f = petForm(), lv = SV.pet.lv, nd = lv * 2 + 1;
    h += '<div class="nr-box"><h3>🐾 꼬마 동료 · ' + PET.name + '</h3>';
    if (!lv) h += '<p>아직 알 상태예요. 던전 <b>첫 방</b>을 정리하면 알에서 깨어나요!</p>';
    else h += '<div class="nr-row"><span>' + PET.forms[f] + ' · Lv.' + lv + '</span><span>다음 모습: ' + (f < 3 ? PET.forms[f + 1] + ' (Lv.' + PET_NEED[f + 1] + ')' : '최종 모습') + '</span></div><div class="nr-bar"><i style="width:' + Math.round(SV.pet.xp / nd * 100) + '%"></i></div>'
      + '<div class="nr-row"><span>반짝 젤리 ' + SV.mats.jelly + '개</span><button type="button" class="nr-sb" data-feed="1"' + (SV.mats.jelly ? '' : ' disabled') + '>젤리 주기</button></div>';
    h += '<h3 style="margin-top:12px">동료 고르기</h3><p class="nr-note">레벨은 셋이 함께 올라요. 언제든 바꿀 수 있어요.</p><div class="nr-pets">' + PET_K.map(k => { const Q = PETS[k]; return '<button type="button" class="nr-pt' + (petK() === k ? ' on' : '') + '" data-pk="' + k + '"><span class="pp" data-pp="' + k + '"></span><b>' + Q.name + '</b><i>' + Q.tag + '</i><small>' + petLine(k, Math.max(1, f)) + '</small></button>'; }).join('') + '</div>';
    h += '<p class="nr-note">' + PET.desc + '</p></div>';
  } else if (tab === 'gear') {
    const gs = gearStat(); h += '<div class="nr-box"><h3>⚔️ 장비 (모든 직업 공용)</h3><p class="nr-note">공격 +' + Math.round(gs.atk) + '% · 체력 +' + Math.round(gs.hp) + '% · 강화석 ' + SV.mats.stone + '개 · 강화는 실패하지 않아요</p>';
    for (const s of ['w', 'a', 'r']) { const q = gearOf(SV.eq[s]); h += '<div class="nr-row"><span>' + SLOT[s] + ' · ' + (q ? '<b style="color:' + GRADE[q.g][1] + '">' + gearName(q) + '</b> (' + (s === 'w' ? '공격' : s === 'a' ? '체력' : '공격·체력 절반') + ' +' + gearVal(q) + '%)' : '<span style="color:#777">비어 있음</span>') + '</span>' + (q && q.p < 10 ? '<button type="button" class="nr-sb" data-up="' + q.id + '"' + (SV.mats.stone > q.p && SV.mats.gold >= (q.p + 1) * 100 ? '' : ' disabled') + '>강화 💎' + (q.p + 1) + ' · ' + (q.p + 1) * 100 + 'G</button>' : '') + '</div>'; }
    const inv = SV.gear.filter(q => !Object.values(SV.eq).includes(q.id)).sort((a, b) => gearVal(b) - gearVal(a)).slice(0, 12);
    h += inv.length ? '<h3 style="margin-top:10px">가방</h3>' + inv.map(q => '<div class="nr-row"><span>' + SLOT[q.s] + ' · <b style="color:' + GRADE[q.g][1] + '">' + gearName(q) + '</b> +' + gearVal(q) + '%</span><button type="button" class="nr-sb g" data-eq="' + q.id + '">장착</button></div>').join('') : '<p class="nr-note">던전에서 장비를 주우면 여기에 쌓여요. 더 좋은 장비는 자동으로 장착돼요.</p>';
    h += '</div>';
  } else if (tab === 'shop') {
    h += '<div class="nr-tabs"><button type="button" data-sh="m"' + (shopT === 'm' ? ' class="on"' : '') + '>재료</button><button type="button" data-sh="s"' + (shopT === 's' ? ' class="on"' : '') + '>캐릭터 꾸미기</button></div>';
    if (shopT === 's') h += skinTab(); else {
    if (SV.ex.d !== KDAY()) SV.ex = { d: KDAY(), n: 0 }; const B = opts.bonus, coins = B ? B.coins() : 0, left = EX_MAX - SV.ex.n;
    h += '<div class="nr-box"><h3>💰 골드 상점</h3><p class="nr-note">골드는 던전에서 떨어지고, 5락실 코인으로도 바꿀 수 있어요.</p>'
      + '<div class="nr-row"><span>🪙 코인 1개 → ' + EX_GOLD + 'G <small>(오늘 ' + left + '번 남음 · 보유 코인 ' + coins + ')</small></span><button type="button" class="nr-sb" data-ex="1"' + (left > 0 && coins > 0 ? '' : ' disabled') + '>바꾸기</button></div>'
      + '<div class="nr-row"><span>💎 강화석 1개 · 150G</span><button type="button" class="nr-sb" data-buy="stone"' + (SV.mats.gold >= 150 ? '' : ' disabled') + '>사기</button></div>'
      + '<div class="nr-row"><span>🍬 반짝 젤리 1개 · 80G</span><button type="button" class="nr-sb" data-buy="jelly"' + (SV.mats.gold >= 80 ? '' : ' disabled') + '>사기</button></div>'
      + '<p class="nr-note">코인은 출석·미션·다른 5락실 게임으로 무료로 모아요. 하루 ' + EX_MAX + '개까지만 바꿀 수 있어요.</p></div>';
    }
  } else if (tab === 'dex') {
    const m = SV.dex.m, gN = Object.keys(SV.dex.g).length; h += '<div class="nr-tabs"><button type="button" data-dx="m"' + (dexT === 'm' ? ' class="on"' : '') + '>몬스터·장비</button><button type="button" data-dx="s"' + (dexT === 's' ? ' class="on"' : '') + '>이야기</button></div>';
    if (dexT === 's') h += storyTab(); else { h += '<div class="nr-box"><h3>📖 도감</h3><p class="nr-note">처음 쓰러뜨린 몬스터 1종마다 공격 +0.5% · 장비 ' + gN + ' / 60 · 동료 ' + (petForm() ? petForm() : 0) + ' / 3</p><div class="nr-dex">';
    for (const t of ['grunt', 'shield', 'drone', 'elite', 'boss', 'ad', 'clone', 'spider', 'hydra', 'echo']) h += m[t] ? '<div><b>' + ET[t].name + '</b><br><small>' + ET[t].desc + '</small><br>처치 ' + m[t] + '</div>' : '<div class="no">???<br><small>아직 만나지 못했어요</small></div>';
    for (let i = 1; i <= 3; i++) h += petForm() >= i ? '<div><b>' + PET.forms[i] + '</b><br><small>꼬마 동료의 ' + i + '번째 모습</small></div>' : '<div class="no">???<br><small>동료를 키워 보세요</small></div>';
    h += '</div></div>'; }
  }
  panel.innerHTML = h;
  panel.querySelectorAll('.pc').forEach(sp => sp.appendChild(portrait(sp.dataset.p, 150)));
  panel.querySelectorAll('.pp').forEach(sp => sp.appendChild(petPic(sp.dataset.pp, 64)));
  panel.querySelectorAll('.skv').forEach(sp => sp.appendChild(skinPic(pick, skPrev || skEq(pick), 170)));
  panel.querySelectorAll('.sks').forEach(sp => sp.appendChild(skinSw(sp.dataset.s, 40)));
  panel.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; audioInit(); sync();
    if (b.dataset.t) { if (b.dataset.t === 'exit') { close(); return; } tab = b.dataset.t; lobby(); return; }
    if (b.dataset.co) { coopClick(b.dataset.co); return; }
    if (b.dataset.c) { pick = b.dataset.c; if (NET.state === 'room') NET.send({ k: 'cls', c: pick }); lobby(); return; }
    if (b.dataset.go) { if (NET.state === 'room') { tab = 'coop'; lobby(); return; } start(pick); return; }
    if (b.dataset.ch) { const i = +b.dataset.ch; if (i < chU()) { SV.pch = i; save(); sfx('pick'); } lobby(); return; }
    if (b.dataset.dx) { dexT = b.dataset.dx; lobby(); return; }
    if (b.dataset.sh) { shopT = b.dataset.sh; skPrev = null; lobby(); return; }
    if (b.dataset.pk) { SV.pet.k = b.dataset.pk; sfx('pet'); save(); lobby(); return; }
    if (b.dataset.skc) { pick = b.dataset.skc; skPrev = null; lobby(); return; }
    if (b.dataset.skp) { const S = SKIN[b.dataset.skp]; skPrev = Object.assign({}, skPrev || skEq(pick), { [S.s]: S.id }); sfx('pick'); lobby(); return; }
    if (b.dataset.skb) { const S = SKIN[b.dataset.skb]; if (S && !skOwn(S) && SV.mats.gold >= S.cost) { SV.mats.gold -= S.cost; SV.sk.own[S.id] = 1; skEq(pick)[S.s] = S.id; skPrev = null; sfx('lv'); save(); } lobby(); return; }
    if (b.dataset.ske) { const S = SKIN[b.dataset.ske]; if (S && skOwn(S)) { const e = skEq(pick); e[S.s] = e[S.s] === S.id ? null : S.id; skPrev = null; sfx('pick'); save(); } lobby(); return; }
    if (b.dataset.skx) { skPrev = null; lobby(); return; }
    if (b.dataset.feed) { if (SV.mats.jelly > 0) { SV.mats.jelly--; SV.pet.xp++; sfx('pet'); const nd = SV.pet.lv * 2 + 1; if (SV.pet.xp >= nd) { SV.pet.xp -= nd; const f0 = petForm(); SV.pet.lv++; sfx('lv'); if (petForm() > f0) SV.dex.p[petForm()] = 1; } save(); lobby(); } return; }
    if (b.dataset.up) { const q = gearOf(+b.dataset.up); if (q && SV.mats.stone > q.p && SV.mats.gold >= (q.p + 1) * 100 && q.p < 10) { SV.mats.stone -= q.p + 1; SV.mats.gold -= (q.p + 1) * 100; q.p++; sfx('lv'); save(); lobby(); } return; }
    if (b.dataset.ex) { if (SV.ex.d !== KDAY()) SV.ex = { d: KDAY(), n: 0 }; if (SV.ex.n < EX_MAX && opts.bonus && opts.bonus.spend(1)) { SV.ex.n++; SV.mats.gold += EX_GOLD; sfx('lv'); save(); } lobby(); return; }
    if (b.dataset.buy) { const cost = b.dataset.buy === 'stone' ? 150 : 80; if (SV.mats.gold >= cost) { SV.mats.gold -= cost; SV.mats[b.dataset.buy]++; sfx('pick'); save(); } lobby(); return; }
    if (b.dataset.eq) { const q = gearOf(+b.dataset.eq); if (q) { SV.eq[q.s] = q.id; sfx('pick'); save(); lobby(); } return; }
  };
}
function skinTab() {
  const e = skEq(pick), pv = skPrev || e, nOwn = SKINS.filter(skOwn).length;
  let h = '<div class="nr-box"><h3>✨ 캐릭터 꾸미기</h3><p class="nr-note">겉모습만 바뀌어요(능력치 없음). 한 번 사면 모든 직업이 쓸 수 있고, 착용은 직업마다 따로예요. 보유 ' + nOwn + ' / ' + SKINS.length + ' · 💰 ' + SV.mats.gold.toLocaleString() + 'G</p>';
  h += '<div class="nr-skc">' + CLS.map(k => '<button type="button" data-skc="' + k + '"' + (pick === k ? ' class="on"' : '') + ' style="--c:' + CL[k].col + '">' + CL[k].name + '</button>').join('') + '</div>';
  h += '<div class="nr-skv"><span class="skv"></span><div>' + ['c', 'a', 't'].map(sl => '<p><b>' + SKSLOT[sl] + '</b> ' + (pv[sl] ? SKIN[pv[sl]].name : '기본') + (skPrev && skPrev[sl] !== e[sl] ? ' <em>(미리보기)</em>' : '') + '</p>').join('') + (skPrev ? '<button type="button" class="nr-sb g" data-skx="1">미리보기 끄기</button>' : '') + '</div></div>';
  for (const sl of ['c', 'a', 't']) {
    h += '<h3 style="margin-top:10px">' + SKSLOT[sl] + '</h3><div class="nr-skl">';
    for (const S of SKINS.filter(o => o.s === sl)) { const own = skOwn(S), on = e[sl] === S.id;
      h += '<div class="nr-ski' + (on ? ' on' : '') + '"><span class="sks" data-s="' + S.id + '"></span><b>' + S.name + '</b>' + (own ? '<button type="button" class="nr-sb' + (on ? ' g' : '') + '" data-ske="' + S.id + '">' + (on ? '벗기' : '착용') + '</button>' : '<small>' + S.cost.toLocaleString() + 'G</small><button type="button" class="nr-sb g" data-skp="' + S.id + '">미리보기</button><button type="button" class="nr-sb" data-skb="' + S.id + '"' + (SV.mats.gold >= S.cost ? '' : ' disabled') + '>사기</button>') + '</div>'; }
    h += '</div>';
  }
  return h + '<p class="nr-note">골드는 던전에서 모으거나 5락실 코인(무료)으로 바꿀 수 있어요. 현금으로는 팔지 않아요.</p></div>';
}
function skinPic(k, eq, w) { const c = document.createElement('canvas'), h = w * 1.1, d = Math.min(2, window.devicePixelRatio || 1); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); const pf = k === 'archer' ? 'cast' : 'c1b', A3 = ATL.sp[k];
  g.fillStyle = rg(g, w / 2, h * .8, 4, w * .7, [[0, CL[k].col + '33'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h);
  if (!A3) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText('불러오는 중…', w / 2, h * .62); return c; }
  const sc = w / 260; if (eq.a) skinAura(g, w / 2 - 4, h * .95, eq.a, sc * 2);
  if (eq.t) { const S = SKIN[eq.t]; for (let i = 0; i < 7; i++) { const x = w / 2 - 20 - i * 12, y = h * .93 - (eq.t === 't_comet' || eq.t === 't_bubble' ? 40 + i * 3 : i % 2 * 3); if (eq.t === 't_ghost') { g.globalAlpha = .25 - i * .03; put(g, skinSp(A3.run2, eq.c), w / 2 - 4 - (i + 1) * 14, h * .96, 1, sc, 0); g.globalAlpha = 1; } else glw(g, x, y, 6 - i * .6, S.col, 1 - i * .12); } }
  put(g, skinSp(A3[pf], eq.c), w / 2 - 4, h * .96, 1, sc, 0); return c; }
function skinSw(id, w) { const S = SKIN[id], c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = w * d; const g = c.getContext('2d'); g.scale(d, d);
  if (S.s === 'c') { if (S.fx === 'rb') { const gr = g.createLinearGradient(0, 0, w, w); ['#ff5e7e', '#ffd23d', '#7ddc4a', '#4fb4ff', '#9a5cff'].forEach((q, i) => gr.addColorStop(i / 4, q)); g.fillStyle = gr; } else g.fillStyle = S.col; g.beginPath(); g.arc(w / 2, w / 2, w * .36, 0, TAU); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.stroke(); }
  else if (S.s === 'a') { g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, w / 2, w * .7, 0, w * .45, [[0, skA(S.col, .8)], [1, skA(S.col, 0)]]); g.beginPath(); g.ellipse(w / 2, w * .7, w * .45, w * .16, 0, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) glw(g, w * (.25 + i * .17), w * (.6 - (i % 2) * .3), 3.5, S.col, .9); }
  else { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glw(g, w * (.85 - i * .17), w * (.62 - i * .04), 5 - i * .6, S.col, 1 - i * .15); }
  return c; }
function petPic(k, w) { const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = w * d; const g = c.getContext('2d'); g.scale(d, d); g.translate(w / 2, w * .58); g.scale(w / 52, w / 52); drawPetBody(g, PETS[k], Math.max(1, petForm()), 0.5); return c; }
function chMap() {
  const u = chU(); let h = '<div class="nr-chs">';
  CH.forEach((c, i) => {
    const lock = i >= u, on = Math.min(SV.pch, u - 1) === i; let st = 0;
    const pills = c.rooms.map((r, j) => { const rk = SV.ch.r[i + '_' + j]; st += rk ? { S: 3, A: 2, B: 1, C: 0 }[rk] : 0; return '<i class="' + (rk ? 'r' + rk : '') + '">' + (rk || (j === 4 ? '★' : j + 1)) + '</i>'; }).join('');
    h += '<button type="button" class="nr-ch' + (on ? ' on' : '') + (lock ? ' lock' : '') + '" data-ch="' + i + '" style="--c:' + c.col + '"><small>' + (i + 1) + '장</small><b>' + c.name + '</b><span class="rks">' + pills + '</span><small>' + (lock ? '🔒 ' + i + '장을 깨면 열려요' : '별 ' + st + ' / 15') + '</small></button>';
  });
  return h + '</div>' + (DEVU ? '<p class="nr-note">🛠️ 개발자 기기: 모든 장이 열려 있어요</p>' : '');
}
function storyTab() {
  let h = '<div class="nr-box nr-st"><h3>📜 이야기</h3><p class="nr-note">던전에서 본 대화를 다시 볼 수 있어요.</p>';
  STORY.forEach((s, i) => ['a', 'b', 'c'].forEach(p => {
    h += '<h4>' + (i + 1) + '장 · ' + CH[i].name + ' — ' + { a: '시작', b: '보스 앞', c: '보스 뒤' }[p] + '</h4>';
    h += SV.ch.st[i + p] ? s[p].map(l => '<p><b style="color:' + (WHO[l[0]] || WHO.unk)[1] + '">' + (WHO[l[0]] || WHO.unk)[0] + '</b> ' + esc(l[1]) + '</p>').join('') : '<p style="color:#777">??? 아직 보지 못한 이야기예요</p>';
  }));
  return h + '</div>';
}
let startTk = 0;
function start(cls, ch) { twoTapClear(); if (!ATL.done) { const b = panel.querySelector('.nr-go'); if (b) { b.disabled = true; b.textContent = '캐릭터 그림 불러오는 중…'; } const tk = ++startTk; atlasAll().then(() => { if (tk === startTk && !ov.hidden) start(cls, ch); }); return; }
  document.documentElement.classList.remove('nr-res-on'); panel.hidden = true; btnBar.hidden = false; ov.classList.add('play'); paused = false; if (!DEBUG) fs(); layout(); audioInit(); newRun(cls, ch == null ? Math.min(SV.pch, chU() - 1) : ch); rotPause(); last = performance.now(); acc = 0; }
function showResult() {
  const r = G.result, mm = Math.floor(r.time / 60), ss = Math.floor(r.time % 60); let best = 0; try { best = +localStorage.getItem('raid_best_' + opts.day) || 0; if (r.score > best) { best = r.score; localStorage.setItem('raid_best_' + opts.day, best); } } catch (e) {}
  const RL = ['1방', '2방', '3방', '4방', '보스'], rs = (r.ranks || '').split(''), rk = RL.map((l, i) => '<span><i class="r' + (rs[i] || 'N') + '">' + (rs[i] || '·') + '</i>' + l + '</span>').join(''); // 방별 평가 도장(못 간 방은 빈 칸)
  const gear = G.drops.gear.map(q => '<span class="g" style="color:' + GRADE[q.g][1] + '"><em>🎁</em>' + gearName(q) + '</span>').join('');
  const cc = CL[r.cls].col;
  panel.innerHTML = '<div class="nr-res" style="--c:' + cc + '"><div class="nr-ri"><div class="nr-rh"><div class="nr-rp"></div><div><h2>' + (r.clear ? '🎉 균열 정리 완료!' : '쓰러졌어요') + '</h2><div class="sc"><small>SCORE</small>' + r.score.toLocaleString() + '</div>'
    + '<p style="color:' + CH[r.ch | 0].col + '">' + ((r.ch | 0) + 1) + '장 · ' + CH[r.ch | 0].name + '</p></div></div>' + (r.unlock ? '<p style="color:#ffd166;font-weight:800">🔓 ' + r.unlock + '장 「' + CH[r.unlock - 1].name + '」이 열렸어요!</p>' : '')
    + '<div class="nr-rk">' + rk + '</div><p><b style="color:' + cc + '">' + CL[r.cls].name + '</b> · ' + mm + ':' + String(ss).padStart(2, '0') + ' · 최대 ' + r.combo + '콤보 · ⚡ 전투력 ' + power(r.cls).toLocaleString() + '</p>'
    + '<div class="nr-loot"><span><em>✨</em>경험치 +' + r.xp + '</span><span><em>💰</em>+' + G.drops.gold + 'G</span><span><em>🍬</em>젤리 +' + G.drops.jelly + '</span><span><em>💎</em>강화석 +' + G.drops.stone + '</span>' + gear + '</div>'
    + (r.lvUp ? '<p><b style="color:#ffd166">레벨 업! Lv.' + SV.lv[r.cls] + '</b></p>' : '') + '<p class="nr-best">오늘 내 최고 ' + best.toLocaleString() + '점</p></div><div class="nr-rb">'
    + contBtn() + '<button type="button" class="p1" data-k="r">▶ 다시 도전</button><button type="button" class="p3" data-k="l">로비 (동료·장비·도감)</button><div class="nr-rs"><button type="button" class="p2" data-k="s">결과 공유</button><button type="button" class="p3" data-k="x">나가기</button></div></div></div>';
  { const pp = panel.querySelector('.nr-rp'); if (pp) pp.appendChild(portrait(r.cls, 160)); }
  document.documentElement.classList.add('nr-res-on'); // 결과 화면일 때만 보너스 알림(.btoast) 자리를 옮긴다
  panel.hidden = false; panel.scrollTop = 0; btnBar.hidden = true; scFit();
  panel.onclick = e => { const k = e.target.dataset.k; if (!k) return; if (k === 'c') { cont(); return; } if (k === 'r') { if (NET.state === 'room') { NET.on = false; G = null; tab = 'coop'; lobby(); } else start(G.cls, G.ch); } if (k === 'l') { NET.on = false; G = null; tab = NET.state === 'room' ? 'coop' : 'go'; lobby(); } if (k === 's') opts.share(r.score, r); if (k === 'x') close(); };
}
function scFit() { const sc = panel && panel.querySelector('.nr-res .sc'); if (!sc) return; sc.style.fontSize = ''; let f = parseFloat(getComputedStyle(sc).fontSize); while (sc.scrollWidth > sc.clientWidth + 1 && f > 22) { f -= 2; sc.style.fontSize = f + 'px'; } } // r7: 여섯 자리 점수가 단추 칸·화면 밖으로 넘치지 않게 글씨를 칸 폭에 맞춤
function contBtn() { const B = opts.bonus; if (!B || G.cont || G.result.clear || NET.state === 'room') return ''; const n = B.coins(); return n > 0 ? '<button type="button" class="p4" data-k="c">🪙 코인 1개로 이어하기 (보유 ' + n + ')</button>' : '<p class="nr-note">🪙 코인이 있으면 쓰러진 자리에서 이어할 수 있어요. 코인은 매일 출석체크로 무료!</p>'; }
function cont() { if (!G || G.cont || !opts.bonus || !opts.bonus.spend(1)) return; G.cont = 1; G.mode = 'play'; document.documentElement.classList.remove('nr-res-on'); G.P.hp = Math.round(G.st.hp * .6); G.P.down = 0; G.P.hurt = 0; G.P.inv = 3; G.result = null; G.ep = []; panel.hidden = true; btnBar.hidden = false; for (const e of G.en) if (!isB(e) && !e.crate && Math.abs(e.x - G.P.x) < 200) { e.vx = Math.sign(e.x - G.P.x) * 500; e.vz = 300; e.st = 'air'; } tx(G.P.x, G.P.y - 120, 'CONTINUE!', '#ffd166', 18); last = performance.now(); }
function fs() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return; const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return; try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { if (lay.cw !== (ov.clientWidth || innerWidth) || lay.ch !== (ov.clientHeight || innerHeight)) layout(); }).catch(() => {}); /* 크기가 그대로면 다시 짜지 않는다: 판을 지워 한 장 까맣게 나오고 배경을 한 번 더 구웠다 */ } catch (e) {} }
function open() { ov.hidden = false; document.documentElement.style.overflow = 'hidden'; layout(); audioInit(); G = null; tab = 'go'; const m = location.hash.match(/coop=([A-Za-z0-9]{4,6})/); if (m) { tab = 'coop'; NET.connect(m[1].toUpperCase()); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} } else if (/^#coop$/.test(location.hash)) tab = 'coop'; lobby(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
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
function close(why) { startTk++; twoTapClear(); document.documentElement.classList.remove('nr-res-on'); NET.leave(); cancelAnimationFrame(raf); ov.hidden = true; document.documentElement.style.overflow = ''; panel.hidden = true; if (A.ctx) A.ctx.suspend(); const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} } const r = G && G.result; G = null; paused = false; opts.onExit(r || null, why); }
window.RaidGame = {
  boot(o) {
    opts = o; if (!ov) mkDom();
    atlasAll().then(() => { SPK = 0; for (const k2 of CLS) delete SPR['por_' + k2]; for (const k2 in PSPR) delete PSPR[k2]; if (G) buildSprites(G.cls); if (panel) panel.querySelectorAll('.pc').forEach(el => { const old = el.querySelector('canvas'); if (old) old.replaceWith(portrait(el.dataset.p, 150)); }); });
    if (DEBUG) window.__nr = { open, close, start, G: () => G, SV, bot(b) { G.bot = b; }, fast(n) { G.fast = n; }, god(b) { G.god = b; }, room(i) { G.room = i - 1; nextRoom(); }, ch(c, cls) { start(cls || 'knight', c); }, talkNext, CH, ult() { G.P.ult = 100; }, step(n) { for (let i = 0; i < n && G && G.mode !== 'over'; i++) { readMove(); update(STEP); } }, draw: () => draw(), lobby, layout, finish, PSPR, SPR: () => SPR, NET };
    return { open };
  },
};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy = () => { try { return !!(G && G.mode === 'play' && !G.bossDead && !G.ending); } catch (e) { return false; } };
})();

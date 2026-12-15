/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 5락실 '별빛 요격대' — 오리지널 세로 슈팅 게임. 그림·소리 모두 코드로 생성(외부 파일 없음). */
window.__toastTop = 1; // 기체가 화면 아래라 게임 중 사이트 알림은 위쪽에(build.py Bonus.toast)
(function () {
'use strict';
let W = 360, H = 640; const TAU = Math.PI * 2; // W·H 는 판 크기(고정). 큰 화면(가로)일 때 HUD 를 그리는 동안만 잠깐 640·360 으로 바꿔 씀(hudLand)
const HB = 40; // 큰 화면(가로): 게임판 위 HUD 띠 높이(판 밖이라 적·총알을 가리지 않음)
const C = { cy: '#22d3ee', pk: '#ff3d9a', ye: '#ffd23f', gr: '#3ddc84', or: '#ff8a3d', pu: '#b06bff', wh: '#ffffff', rd: '#ff4d5e' };
const FONT_N = "'Press Start 2P',monospace", FONT_K = "'Black Han Sans',system-ui,sans-serif";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const DEBUG = /sldebug/.test(location.hash);
const TOUCH = matchMedia('(pointer:coarse)').matches;

/* ---------- 스프라이트(미리 그려 두고 drawImage만 → 첫 판부터 가볍게) ---------- */
let RES = 3, SP = null, UP = 1;
const ES = 2.0, PS = 2.1; // 그리는 크기 배율(r3: 적 1.6→2.0·플레이어 1.8→2.1, 편대 간격 36→42px로 넓혀 자리 확보). 맞는 범위는 그대로(판정 동일)
function sprite(w, h, fn) {
  const R = RES * UP, c = document.createElement('canvas'); c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const x = c.getContext('2d'); x.scale(R, R); x.translate(w / 2, h / 2); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x);
  return { c, w, h };
}
function poly(x, pts) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); }
function glowStroke(x, col, lw, blur) { x.shadowColor = col; x.shadowBlur = blur || 8; x.strokeStyle = col; x.lineWidth = lw; x.stroke(); x.shadowBlur = 0; }
function edge(x, col, lw, blur) { x.globalAlpha = .5; glowStroke(x, col, lw, blur); x.globalAlpha = 1; } // 몸통 테두리 α.5: 면 셰이딩이 먼저 보이게(r3 비평)
function hexPts(rx, ry, rot) { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (rot || 0); p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; }
/* 빛 받는 몸통: 왼쪽 위 밝은 면 → 본색 → 아래 어두운 면 */
function mixc(a, b, t) { if (!/^#[0-9a-f]{6}/i.test(a)) a = C.cy; const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function body(x, col, r, dark) { // 면 3단: 위왼쪽 밝은 면 → 본색 면 → 아래 어두운 면(경계가 살짝 딱딱해 판처럼 보임)
  const g = x.createLinearGradient(-r * .7, -r, r * .5, r), L = mixc(col, '#ffffff', .5), M = mixc(col, '#000000', dark ? .38 : .15), D = mixc(col, '#000000', .78);
  g.addColorStop(0, L); g.addColorStop(.3, mixc(col, '#ffffff', .3)); g.addColorStop(.36, M); g.addColorStop(.62, mixc(M, '#000000', .2)); g.addColorStop(.7, mixc(col, '#000000', .62)); g.addColorStop(1, D);
  x.fillStyle = g; x.fill();
}
function glass(x, px, py, rx, ry, col) { // 조종석 유리: 짙은 유리 + 반사점
  x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, TAU); const g = x.createRadialGradient(px - rx * .4, py - ry * .5, 0, px, py, Math.max(rx, ry) * 1.2); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, mixc(col, '#ffffff', .3)); g.addColorStop(.7, mixc(col, '#000000', .55)); g.addColorStop(1, '#02030a'); x.fillStyle = g; x.fill();
  x.fillStyle = '#ffffffdd'; x.beginPath(); x.ellipse(px - rx * .35, py - ry * .4, rx * .28, ry * .22, -.5, 0, TAU); x.fill();
}
/* 미리 그린 스프라이트에 빛·림라이트·능선·그림자를 덧입힘(만들 때 1번만) */
function shade(o, rim, ridge, flat) {
  const cw = o.c.width, chh = o.c.height, R = cw / o.w, mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = chh; return [c, c.getContext('2d')]; };
  const [t, tx] = mk(); tx.drawImage(o.c, 0, 0); tx.globalCompositeOperation = 'source-atop';
  const g = tx.createLinearGradient(0, 0, cw * .8, chh); g.addColorStop(0, '#ffffff55'); g.addColorStop(.42, '#ffffff00'); g.addColorStop(.62, '#00000000'); g.addColorStop(1, '#000000a0'); tx.fillStyle = g; tx.fillRect(0, 0, cw, chh);
  if (!flat) { // 면 나눔: 빛 받는 왼쪽 판은 밝게, 오른쪽 판은 어둡게(가운데 능선에서 딱 나뉨) → 날개 판마다 밝기가 다름
    tx.fillStyle = '#ffffff1c'; tx.fillRect(0, 0, cw / 2, chh); tx.fillStyle = '#0000003a'; tx.fillRect(cw / 2, 0, cw / 2, chh);
    tx.fillStyle = '#00000030'; tx.fillRect(0, chh * .62, cw, chh * .38); // 아래 판 한 단 더 어둡게
    tx.strokeStyle = '#ffffff26'; tx.lineWidth = Math.max(1, R * .35); tx.beginPath(); // 금속 결: 가는 사선 3줄 α.15
    for (const k of [.3, .5, .7]) { tx.moveTo(cw * (k - .25), chh * .2); tx.lineTo(cw * (k + .05), chh * .85); } tx.stroke();
  }
  if (ridge) { const rg = tx.createLinearGradient(0, 0, 0, chh * .7); rg.addColorStop(0, '#ffffffcc'); rg.addColorStop(1, '#ffffff00'); tx.fillStyle = rg; tx.fillRect(cw / 2 - R * .5, chh * .08, R, chh * .6); }
  if (rim) { // 아랫면 림라이트(반대색): 실루엣 - 위로 민 실루엣 = 아래 가장자리
    const [r, rx] = mk(); rx.drawImage(o.c, 0, 0); rx.globalCompositeOperation = 'source-in'; rx.fillStyle = rim; rx.fillRect(0, 0, cw, chh);
    rx.globalCompositeOperation = 'destination-out'; rx.drawImage(o.c, 0, -R * 1.4);
    tx.globalAlpha = .5; tx.drawImage(r, 0, 0); tx.globalAlpha = 1; // 림라이트 α.8→.5(분홍 선보다 면이 먼저)
  }
  // 그림자: 흐린 검은 실루엣(따로 두고 그릴 때 아래로 어긋나게, α≈.35)
  const pad = 10, sc = document.createElement('canvas'); sc.width = cw + pad * 2 * R; sc.height = chh + pad * 2 * R; const sx = sc.getContext('2d');
  sx.shadowColor = 'rgba(0,0,6,.5)'; sx.shadowBlur = 8 * R; sx.shadowOffsetX = sc.width + 10; sx.drawImage(o.c, pad * R - sc.width - 10, pad * R);
  return { c: t, w: o.w, h: o.h, sh: { c: sc, w: o.w + pad * 2, h: o.h + pad * 2 } };
}
function dot(col, r) {
  return sprite(r * 2, r * 2, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
}
/* 출석 보너스 '내 네온 색'(스킨): 요격기 테두리 색만 바뀌는 꾸미기. 점수·능력과 무관 */
function skinCol() { try { const k = opts && opts.skin && opts.skin(); return (k && k.c && k.c[1]) || C.cy; } catch (e) { return C.cy; } }
function skinDes() { try { return (opts && opts.design && opts.design()) || 'base'; } catch (e) { return 'base'; } }
// 코인 상점 2단계: 배경 테마·꼬리 효과·8비트 사운드 팩(겉모습·소리만, 판정 동일)
const pick = (k, d) => { try { return (opts && opts[k] && opts[k]()) || d; } catch (e) { return d; } };
const skinTheme = () => pick('theme', 'base'), skinTrail = () => pick('trail', ''), chip = () => pick('sound', '') === 'chip';
const THEME_NEB = {
  ice: ['#061a2e', [['#3fd8ffa0', '#c8f4ff66', '#1a6aa878', '#7fe3ff70'], ['#5ab8ff98', '#e8fbff60', '#2a7bd678', '#9fd8ff70'], ['#7fe3ff90', '#ffffff58', '#1b3f9a80', '#5ab8ff70']], ['#cfefff55', '#cfefff99', '#e8faffee']],
  nova: ['#1a0406', [['#ff3d3da0', '#ff8a3d80', '#a81a1a78', '#ffd23f60'], ['#ff5a1a98', '#c8141480', '#ff9a3c70', '#5a0a0a80'], ['#ff3d6e98', '#ff8a3d78', '#8a0e1e80', '#ffcf8a60']], ['#ffd0b055', '#ffc09099', '#fff0d8ee']],
  candy: ['#1e0d2a', [['#ff9ec4a0', '#9ff5d280', '#ffd9a078', '#c8a8ff80'], ['#ffb3e698', '#a8f0ff80', '#fff0a078', '#ff9ec470'], ['#b8ffd8a0', '#ffc6e880', '#c8b8ff78', '#ffe0a070']], ['#ffe0f455', '#ffd0ec99', '#fff4fbee']],
};
function mkNeb(bg, cols) {
  const neb = document.createElement('canvas'); neb.width = W; neb.height = H; const n = neb.getContext('2d');
  n.fillStyle = bg; n.fillRect(0, 0, W, H);
  [[60, 120, 160], [300, 330, 190], [140, 520, 170], [330, 40, 120]].forEach(([bx, by, r], bi) => { for (const oy of [-H, 0, H]) { const g = n.createRadialGradient(bx, by + oy, 0, bx, by + oy, r); g.addColorStop(0, cols[bi]); g.addColorStop(1, '#00000000'); n.fillStyle = g; n.fillRect(0, 0, W, H); } });
  n.strokeStyle = '#ffffff08'; n.lineWidth = 1; for (let gx = 0; gx <= W; gx += 40) { n.beginPath(); n.moveTo(gx, 0); n.lineTo(gx, H); n.stroke(); } for (let gy = 0; gy < H; gy += 40) { n.beginPath(); n.moveTo(0, gy); n.lineTo(W, gy); n.stroke(); }
  return neb;
}
function setTheme(S, th) { S.theme = th; const t = THEME_NEB[th]; S.tnebs = t ? t[1].map(c => mkNeb(t[0], c)) : null; S.starC = t ? t[2] : null; }
function trailFx(c, X, Y, a, k, r, kind) {
  const t = performance.now() / 1000; c.save(); c.globalAlpha = a * .85; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (kind === 'spark') { const z = r * (.25 + a * .35) * (.7 + .3 * Math.sin(t * 12 + k * 2)); c.fillStyle = k % 2 ? '#fff' : '#ffe98a'; c.beginPath(); c.moveTo(X, Y - z * 1.6); c.lineTo(X + z * .4, Y); c.lineTo(X, Y + z * 1.6); c.lineTo(X - z * .4, Y); c.closePath(); c.moveTo(X - z * 1.6, Y); c.lineTo(X, Y - z * .4); c.lineTo(X + z * 1.6, Y); c.lineTo(X, Y + z * .4); c.closePath(); c.fill(); }
  else if (kind === 'heart') { c.fillStyle = k % 2 ? '#ff5fa8' : '#ff9ec4'; c.font = `900 ${Math.round(r * (.6 + a * .7))}px sans-serif`; c.fillText('♥', X, Y); }
  else if (kind === 'star') { c.fillStyle = k % 3 ? '#ffd23f' : '#fff6c8'; c.font = `900 ${Math.round(r * (.5 + a * .7))}px sans-serif`; c.fillText('★', X + Math.sin(k * 1.7) * r * .3, Y); }
  else { c.fillStyle = `hsl(${(k * 36 + t * 120) % 360},95%,62%)`; c.beginPath(); c.arc(X, Y, r * (.3 + a * .5), 0, TAU); c.fill(); }
  c.restore();
}
/* 전설 디자인 '오로라 세라프'(🪙50): 날개 3겹 색이 흐르고(색상별로 미리 그린 12장 돌려 보기) 지나간 자리에 무지개 가루. 판정 동일 */
function auroraFrame(h) {
  return sprite(50, 46, x => {
    const wing = (s, hh, a, l) => { x.beginPath(); x.moveTo(0, -4); x.quadraticCurveTo(s * l * .6, -14 + a, s * l, -2 + a); x.quadraticCurveTo(s * l * .7, 6 + a, s * 4, 8); x.closePath(); x.fillStyle = `hsla(${hh % 360},100%,62%,.45)`; x.fill(); glowStroke(x, `hsl(${hh % 360},100%,70%)`, .6, 4); };
    for (const s of [-1, 1]) { wing(s, h, 6, 22); wing(s, h + 90, 2, 18); wing(s, h + 140, -2, 14); }
    poly(x, [0, -20, 5, -4, 3, 12, 0, 9, -3, 12, -5, -4]); x.fillStyle = '#10163a'; x.fill(); glowStroke(x, '#ffffff', 0.55, 4);
    const g = x.createLinearGradient(0, -12, 0, 0); g.addColorStop(0, '#aef7ff'); g.addColorStop(1, '#d58bff'); x.fillStyle = g; poly(x, [0, -14, 2.4, -5, 0, -1, -2.4, -5]); x.fill();
    x.fillStyle = C.ye; x.beginPath(); x.arc(0, -20.5, 1.3, 0, TAU); x.fill();
  });
}
function setShip(S, c, d) { S.shipCol = c; S.shipDes = d; UP = PS; S.auro = d === 'aurora' ? Array.from({ length: 12 }, (_, i) => shade(auroraFrame(190 + i * 30))) : null; S.ship = S.auro ? S.auro[0] : shade(shipSprite(c, d), c === C.pk ? C.cy : C.pk, d !== 'ufo' && d !== 'cat'); UP = 1; }
function shipSprite(col, des) {
  // 디자인 스킨(겉모습만, 맞는 범위 동일): 드래곤 파이터 / 냥냥 요격기 / 원반 UFO
  if (des === 'dragon') return sprite(36, 38, x => {
    poly(x, [0, -17, 3, -11, 7, -16, 6, -7, 5, -1, 16, -6, 13, 3, 17, 8, 9, 9, 5, 13, 0, 18, -5, 13, -9, 9, -17, 8, -13, 3, -16, -6, -5, -1, -6, -7, -7, -16, -3, -11]);
    body(x, mixc(col, '#6a2bd0', .5), 17, 1); edge(x, col, 1, 6); x.strokeStyle = '#ffffffaa'; x.lineWidth = .4; x.stroke();
    x.strokeStyle = col + 'aa'; x.lineWidth = 1; x.beginPath(); x.moveTo(5, -1); x.lineTo(12, 6); x.moveTo(5, 3); x.lineTo(10, 9); x.moveTo(-5, -1); x.lineTo(-12, 6); x.moveTo(-5, 3); x.lineTo(-10, 9); x.stroke();
    x.fillStyle = C.ye; poly(x, [-3.6, -9, -1, -7.6, -1.4, -6.4, -3.6, -7.4]); x.fill(); poly(x, [3.6, -9, 1, -7.6, 1.4, -6.4, 3.6, -7.4]); x.fill();
    x.fillStyle = C.or; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(0, -2 + i * 4, 1.2, 0, TAU); x.fill(); }
  });
  if (des === 'cat') return sprite(36, 36, x => {
    poly(x, [-9, -17, -3, -10, 3, -10, 9, -17, 10, -5, 15, 6, 14, 12, 5, 10, 0, 13, -5, 10, -14, 12, -15, 6, -10, -5]);
    body(x, mixc(col, '#2a4a9a', .5), 16, 1); edge(x, col, 1, 6); x.strokeStyle = '#ffffffaa'; x.lineWidth = .4; x.stroke();
    x.fillStyle = '#ff9ec4'; poly(x, [-7.5, -14, -4, -10.5, -8.5, -9.5]); x.fill(); poly(x, [7.5, -14, 4, -10.5, 8.5, -9.5]); x.fill();
    for (const s of [-1, 1]) { x.fillStyle = C.ye; x.beginPath(); x.ellipse(s * 3.6, -5, 2.4, 2.8, 0, 0, TAU); x.fill(); x.fillStyle = '#111'; x.fillRect(s * 3.6 - .5, -7.2, 1, 4.4); }
    x.fillStyle = '#ff9ec4'; poly(x, [-1.4, -1.2, 1.4, -1.2, 0, .6]); x.fill();
    x.strokeStyle = '#ffffffcc'; x.lineWidth = .7; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(s * 5, -.5); x.lineTo(s * 14, -2.5); x.moveTo(s * 5, 1); x.lineTo(s * 14, 2); } x.stroke();
  });
  if (des === 'ufo') return sprite(38, 30, x => {
    glass(x, 0, -2.5, 7.5, 6.5, col); glowStroke(x, col, 0.75, 4);
    x.beginPath(); x.ellipse(0, 2, 17, 6, 0, 0, TAU); body(x, mixc(col, '#3a2a7a', .5), 14, 1); edge(x, col, 1, 6); x.strokeStyle = '#ffffffaa'; x.lineWidth = .4; x.stroke();
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? C.pk : C.ye; x.beginPath(); x.arc(-11 + i * 5.5, 3 + (i === 0 || i === 4 ? -1 : 0), 1.5, 0, TAU); x.fill(); }
    x.fillStyle = col + '88'; x.beginPath(); x.ellipse(0, 9.5, 6, 2, 0, 0, TAU); x.fill();
  });
  return sprite(34, 36, x => {
    poly(x, [0, -16, 5, -6, 5, 4, 14, 10, 14, 14, 4, 11, 0, 14, -4, 11, -14, 14, -14, 10, -5, 4, -5, -6]); body(x, mixc(col, '#3a5ab0', .45), 16, 1); edge(x, col, 1, 6);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = .5; x.stroke(); x.strokeStyle = '#00000066'; x.lineWidth = .8; x.beginPath(); x.moveTo(-5, 4); x.lineTo(-12, 11); x.moveTo(5, 4); x.lineTo(12, 11); x.stroke(); glass(x, 0, -5, 2.6, 4.8, col === C.ye ? C.cy : C.ye);
    x.fillStyle = col === C.pk ? C.cy : C.pk; x.fillRect(-13, 9, 3, 3); x.fillRect(10, 9, 3, 3);
  });
}
function buildSprites() {
  const S = {}; UP = ES;
  S.drone = [0, 1].map(f => sprite(34, 30, x => {
    const k = f ? 3 : 0; poly(x, [0, 11, 11.5, -6 + k, 6, -2, 0, -9, -6, -2, -11.5, -6 + k]); /* 날개 13→11.5: 2.0배에서 이웃과 덜 겹치게 */ body(x, C.cy, 12); edge(x, C.cy, 0.8, 3);
    glass(x, 0, 0, 3.2, 3.2, C.pk);
  }));
  S.jelly = [0, 1].map(f => sprite(34, 34, x => {
    x.beginPath(); x.arc(0, -3, 11, Math.PI, 0); x.quadraticCurveTo(11, 3, 0, 3); x.quadraticCurveTo(-11, 3, -11, -3); x.closePath(); body(x, C.pk, 11); edge(x, C.pk, 0.8, 3);
    x.beginPath(); for (let i = -1.5; i <= 1.5; i++) { const bx = i * 6; x.moveTo(bx, 3); x.quadraticCurveTo(bx + (f ? 4 : -4), 8, bx, 13); } glowStroke(x, C.pk, 1.3, 4);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-4, -4, 2.2, 0, TAU); x.arc(4, -4, 2.2, 0, TAU); x.fill();
  }));
  const prism = (crack) => [0, 1].map(f => sprite(30, 34, x => {
    poly(x, [0, -13, 10, 0, 0, 13, -10, 0]); body(x, C.ye, 12); edge(x, C.ye, 0.8, 3);
    x.beginPath(); x.moveTo(0, -13); x.lineTo(0, 13); x.moveTo(-10, 0); x.lineTo(10, 0); x.strokeStyle = C.ye + (f ? 'cc' : '66'); x.lineWidth = 1; x.stroke();
    if (crack) { x.beginPath(); x.moveTo(-4, -8); x.lineTo(1, -2); x.lineTo(-2, 3); x.lineTo(3, 9); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.stroke(); }
  }));
  S.prism = prism(false); S.prism1 = prism(true);
  const guard = (col, core) => [0, 1].map(f => sprite(42, 40, x => {
    poly(x, [-13, -4, -19, -9 + (f ? 3 : 0), -17, 6, -12, 5]); body(x, col, 10, 1); edge(x, col, 0.7, 3); poly(x, [13, -4, 19, -9 + (f ? 3 : 0), 17, 6, 12, 5]); body(x, col, 10, 1); edge(x, col, 0.7, 3);
    poly(x, hexPts(13, 13, Math.PI / 6)); body(x, col, 13); edge(x, col, 0.8, 3);
    x.shadowColor = core; x.shadowBlur = 10; x.fillStyle = core; x.beginPath(); x.arc(0, 1, 5, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 1, 2, 0, TAU); x.fill(); x.fillStyle = '#ffffffee'; x.beginPath(); x.ellipse(-2, -1.4, 1.6, 1, -.5, 0, TAU); x.fill();
  }));
  S.guard = guard(C.gr, C.or); S.guard1 = guard(C.or, C.rd);
  // 스플리터(주황 삼각, 터지면 둘로 갈라짐)
  const split = (hurt) => [0, 1].map(f => sprite(34, 32, x => {
    poly(x, [0, 12, 11.5, -9, 0, -4, -11.5, -9]); body(x, hurt ? C.rd : C.or, 12); edge(x, hurt ? C.rd : C.or, 0.8, 3);
    x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 12); x.strokeStyle = (hurt ? C.rd : C.or) + 'aa'; x.lineWidth = 1.2; x.stroke();
    x.fillStyle = f ? '#fff' : C.ye; x.beginPath(); x.arc(-4, -3, 1.8, 0, TAU); x.arc(4, -3, 1.8, 0, TAU); x.fill();
  }));
  S.split = split(false); S.split1 = split(true);
  S.mini = [0, 1].map(f => sprite(20, 20, x => { poly(x, [0, 7, 7, -5, 0, -2, -7, -5]); body(x, C.or, 7); edge(x, C.or, 0.65, 3); x.fillStyle = f ? '#fff' : C.ye; x.fillRect(-1, -2, 2, 2); }));
  // 저격 포드(보라, 조준 연사)
  const sniper = (hurt) => [0, 1].map(f => sprite(34, 34, x => {
    x.fillStyle = '#3a1a5a'; x.fillRect(-2.5, 6, 5, 9); x.beginPath(); x.arc(0, -2, 10, 0, TAU); body(x, hurt ? C.rd : C.pu, 10); edge(x, hurt ? C.rd : C.pu, 0.8, 3); x.strokeStyle = hurt ? C.rd : C.pu; x.lineWidth = .8; x.strokeRect(-2.5, 6, 5, 9);
    glass(x, 0, -2, 4.2, 4.2, f ? '#ffffff' : C.pk);
  }));
  S.sniper = sniper(false); S.sniper1 = sniper(true);
  // 바위(유성우): 왼쪽 위에서 빛을 받는 입체 바위 + 분화구 + 성운빛 테두리. 모양 3가지
  const rock = (R0, seed) => sprite(R0 * 2 + 8, R0 * 2 + 8, x => {
    const r = rnd(seed * 97 + 13), pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, rr = R0 * (.78 + r() * .3); pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
    poly(x, pts); const g = x.createRadialGradient(-R0 * .4, -R0 * .45, R0 * .1, 0, 0, R0 * 1.15); g.addColorStop(0, '#c9a37a'); g.addColorStop(.45, '#6b4a33'); g.addColorStop(1, '#1c120c'); x.fillStyle = g; x.fill();
    x.save(); poly(x, pts); x.clip();
    for (let i = 0; i < 4; i++) { const cx = (r() - .5) * R0 * 1.1, cy = (r() - .5) * R0 * 1.1, cr = R0 * (.12 + r() * .16); x.fillStyle = '#00000055'; x.beginPath(); x.arc(cx, cy, cr, 0, TAU); x.fill(); x.strokeStyle = '#ffe2b844'; x.lineWidth = 1; x.beginPath(); x.arc(cx + .6, cy + .6, cr, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    for (let i = 0; i < 26; i++) { x.fillStyle = r() < .5 ? '#ffffff14' : '#00000022'; x.fillRect((r() - .5) * R0 * 2, (r() - .5) * R0 * 2, 1.2, 1.2); }
    x.restore(); poly(x, pts); x.strokeStyle = '#ff8a3d88'; x.lineWidth = 1.4; x.shadowColor = '#ff8a3d'; x.shadowBlur = 6; x.stroke(); x.shadowBlur = 0;
  });
  S.rock = [0, 1, 2].map(i => rock(15, i + 1)); S.pebble = [0, 1, 2].map(i => rock(8, i + 7));
  const RIM = { drone: C.pk, jelly: C.cy, prism: C.pu, prism1: C.pu, guard: C.cy, guard1: C.ye, split: C.cy, split1: C.cy, mini: C.cy, sniper: C.gr, sniper1: C.gr };
  for (const k in RIM) S[k] = S[k].map(o => shade(o, RIM[k], k === 'drone' || k.startsWith('split')));
  S.rock = S.rock.map(o => shade(o, 0, 0, 1)); S.pebble = S.pebble.map(o => shade(o, 0, 0, 1)); UP = 1;
  // 정예 호위함: 금빛 장갑 전투함(날개 포대 2, 중앙 코어)
  const elite = (hurt) => [0, 1].map(f => sprite(70, 52, x => {
    const acc = hurt ? C.rd : C.ye;
    for (const s2 of [-1, 1]) { poly(x, [s2 * 10, -8, s2 * 32, -2, s2 * 33, 10, s2 * 22, 16, s2 * 10, 10]); x.fillStyle = (() => { const g = x.createLinearGradient(0, -8, 0, 16); g.addColorStop(0, '#5a4512'); g.addColorStop(1, '#140e02'); return g; })(); x.fill(); glowStroke(x, acc, 0.8, 4);
      x.fillStyle = '#0a0700'; x.fillRect(s2 * 26 - 3, 10, 6, 9); x.strokeStyle = acc; x.lineWidth = 1; x.strokeRect(s2 * 26 - 3, 10, 6, 9); }
    poly(x, [0, 22, 12, 6, 10, -14, 0, -22, -10, -14, -12, 6]); const g = x.createLinearGradient(-12, -22, 12, 22); g.addColorStop(0, '#8a6a1c'); g.addColorStop(.5, '#3a2a08'); g.addColorStop(1, '#0e0900'); x.fillStyle = g; x.fill(); glowStroke(x, acc, 1.1, 7);
    x.strokeStyle = '#ffffff22'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 18); x.moveTo(-9, -6); x.lineTo(9, -6); x.stroke();
    x.shadowColor = C.pk; x.shadowBlur = 12; x.fillStyle = f ? '#fff' : C.pk; x.beginPath(); x.arc(0, 2, 5, 0, TAU); x.fill(); x.shadowBlur = 0;
    if (hurt) { x.strokeStyle = '#ffd0d0'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(-6, -12); x.lineTo(-2, -4); x.lineTo(-7, 4); x.moveTo(20, 0); x.lineTo(26, 8); x.stroke(); }
  }));
  S.elite = elite(false).map(o => shade(o, C.cy, 1)); S.elite1 = elite(true).map(o => shade(o, C.cy, 1));
  // ---- 모선: 세밀 묘사(금속 그라데이션·패널선·리벳·조명). 포탑·눈·엔진 불꽃·궤도 링은 draw에서 실시간 ----
  const lin = (x, x0, y0, x1, y1, stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const rad = (x, cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const rivet = (x, px, py, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, 1.1, 0, TAU); x.fill(); };
  const lamp = (x, px, py, col, r) => { x.shadowColor = col; x.shadowBlur = 6; x.fillStyle = col; x.beginPath(); x.arc(px, py, r || 1.8, 0, TAU); x.fill(); x.shadowBlur = 0; };
  const cracks = (x, list) => { x.strokeStyle = '#ffd0d0'; x.lineWidth = 1.2; x.shadowColor = C.rd; x.shadowBlur = 6; x.beginPath(); for (const c of list) { x.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) x.lineTo(c[i], c[i + 1]); } x.stroke(); x.shadowBlur = 0; };
  const scorch = (x, px, py, r) => { x.fillStyle = rad(x, px, py, r, ['#000000aa', '#00000000']); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
  // 모선 1: 마더 헥스
  const hexBoss = (rage) => sprite(170, 150, x => {
    const acc = rage ? C.rd : C.pu;
    for (const s of [-1, 1]) { // 날개 포드
      poly(x, [s * 44, -16, s * 70, -34, s * 78, -8, s * 70, 24, s * 46, 18]); x.fillStyle = lin(x, s * 44, -30, s * 78, 20, ['#2d1450', '#0c0420']); x.fill(); glowStroke(x, acc, 2, 8);
      x.beginPath(); x.moveTo(s * 50, -14); x.lineTo(s * 70, -28); x.moveTo(s * 50, -2); x.lineTo(s * 76, -8); x.moveTo(s * 50, 10); x.lineTo(s * 70, 16); x.strokeStyle = acc + '77'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#050210'; x.fillRect(s * 62 - 5, 14, 10, 12); x.strokeStyle = C.cy; x.lineWidth = 1; x.strokeRect(s * 62 - 5, 14, 10, 12); lamp(x, s * 62, 22, C.cy, 2.4);
      lamp(x, s * 72, -32, rage ? C.rd : C.pk, 2); for (const [rx, ry] of [[56, -18], [64, -6], [58, 8]]) rivet(x, s * rx, ry, '#ffffff55');
    }
    poly(x, hexPts(52, 44)); x.fillStyle = rad(x, -12, -14, 70, ['#4a2378', '#1a0a33', '#07020f']); x.fill(); glowStroke(x, acc, 3, 14);
    poly(x, hexPts(40, 34)); x.strokeStyle = acc + 'aa'; x.lineWidth = 1.3; x.stroke();
    const o = hexPts(40, 34), i2 = hexPts(26, 22), o2 = hexPts(52, 44);
    x.beginPath(); for (let i = 0; i < 12; i += 2) { x.moveTo(i2[i], i2[i + 1]); x.lineTo(o[i], o[i + 1]); x.moveTo(o[i], o[i + 1]); x.lineTo(o2[i], o2[i + 1]); } x.strokeStyle = acc + '66'; x.lineWidth = 1; x.stroke();
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; rivet(x, Math.cos(a) * 46, Math.sin(a) * 39, '#ffffff44'); }
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; x.save(); x.translate(Math.cos(a) * 33, Math.sin(a) * 28); x.rotate(a + Math.PI / 2); x.fillStyle = '#ffffff10'; x.fillRect(-7, -2.5, 14, 5); x.strokeStyle = acc + '55'; x.strokeRect(-7, -2.5, 14, 5); x.restore(); }
    poly(x, i2); x.fillStyle = '#0b0316'; x.fill(); glowStroke(x, C.pk, 1.6, 10);
    for (let k = -3; k <= 3; k++) lamp(x, k * 6, -36, k % 2 ? C.ye : '#fff6', 1.1);
    x.beginPath(); x.moveTo(-10, -42); x.lineTo(-16, -60); x.moveTo(10, -42); x.lineTo(16, -60); x.moveTo(0, -44); x.lineTo(0, -66); x.strokeStyle = acc; x.lineWidth = 1.4; x.stroke(); lamp(x, -16, -60, C.pk); lamp(x, 16, -60, C.pk); lamp(x, 0, -66, C.ye);
    for (const s of [-1, 1]) { x.fillStyle = lin(x, 0, 34, 0, 52, ['#2d1450', '#0c0420']); x.fillRect(s * 14 - 5, 34, 10, 16); x.strokeStyle = C.cy; x.lineWidth = 1; x.strokeRect(s * 14 - 5, 34, 10, 16); lamp(x, s * 14, 50, C.cy, 2); }
    if (rage) { scorch(x, -22, -12, 16); scorch(x, 26, 18, 14); cracks(x, [[-30, -26, -18, -14, -24, -2, -14, 6], [34, 6, 22, 14, 28, 26], [6, -40, 10, -30, 2, -24]]); }
  });
  S.boss0 = [hexBoss(false), hexBoss(true)].map(o => shade(o, C.cy, 0, 1));
  // 모선 2: 트윈 캐논(가로로 긴 전함). 포신은 실시간으로 플레이어를 조준.
  const twin = (rage) => sprite(210, 110, x => {
    const acc = rage ? C.rd : C.cy, hull = [-92, -8, -72, -30, -30, -36, 30, -36, 72, -30, 92, -8, 78, 16, 40, 26, -40, 26, -78, 16];
    for (const s of [-1, 1]) { x.fillStyle = '#071a2b'; x.fillRect(s * 34 - 7, -46, 14, 12); x.strokeStyle = acc; x.lineWidth = 1; x.strokeRect(s * 34 - 7, -46, 14, 12); x.fillStyle = '#ffffff22'; x.fillRect(s * 34 - 5, -44, 10, 2); }
    poly(x, hull); x.fillStyle = lin(x, 0, -36, 0, 26, ['#1a4a6e', '#0b2840', '#030c16']); x.fill(); glowStroke(x, acc, 3, 14);
    x.save(); poly(x, hull); x.clip(); x.strokeStyle = '#ffffff10'; x.lineWidth = 1; x.beginPath(); for (let i = -90; i <= 90; i += 12) { x.moveTo(i, -40); x.lineTo(i, 30); } x.stroke();
    x.fillStyle = '#ffffff0c'; x.fillRect(-92, -6, 184, 6); x.restore();
    x.beginPath(); x.moveTo(-72, -30); x.lineTo(-84, -8); x.lineTo(-70, 14); x.moveTo(72, -30); x.lineTo(84, -8); x.lineTo(70, 14); x.strokeStyle = acc + '88'; x.lineWidth = 1.2; x.stroke();
    for (let i = -80; i <= 80; i += 16) rivet(x, i, 20, '#ffffff40');
    poly(x, [-20, -36, -14, -54, 14, -54, 20, -36]); x.fillStyle = lin(x, 0, -54, 0, -36, ['#24597f', '#0b2840']); x.fill(); glowStroke(x, acc, 1.6, 8);
    for (let k = -2; k <= 2; k++) { x.fillStyle = C.ye; x.fillRect(k * 5 - 1.5, -48, 3, 3); }
    x.beginPath(); x.moveTo(0, -54); x.lineTo(0, -64); x.strokeStyle = acc; x.lineWidth = 1.2; x.stroke(); lamp(x, 0, -64, C.rd);
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 54, 6, 16, 0, TAU); x.fillStyle = rad(x, s * 54 - 4, 2, 18, ['#2b6a94', '#0b2840']); x.fill(); glowStroke(x, rage ? C.or : C.ye, 2, 8); x.beginPath(); x.arc(s * 54, 6, 10, 0, TAU); x.strokeStyle = '#ffffff30'; x.lineWidth = 1; x.stroke(); }
    poly(x, [-24, 26, 0, 42, 24, 26]); x.fillStyle = '#0b2840'; x.fill(); glowStroke(x, C.pk, 2, 8); lamp(x, 0, 34, C.pk, 2.5);
    lamp(x, -90, -8, C.rd, 2.2); lamp(x, 90, -8, C.gr, 2.2); lamp(x, -60, -26, C.ye, 1.3); lamp(x, 60, -26, C.ye, 1.3);
    if (rage) { scorch(x, -40, -14, 16); scorch(x, 30, 8, 14); cracks(x, [[-50, -26, -38, -12, -44, 2, -34, 12], [20, -30, 30, -16, 22, -6], [64, -4, 74, 8]]); }
  });
  S.boss1 = [twin(false), twin(true)].map(o => shade(o, C.pk, 0, 1));
  // 모선 3: 오비트 코어(입체 구체 + 적도 띠 + 눈). 고리·눈동자·방패는 실시간.
  const orbit = (rage) => sprite(110, 110, x => {
    const acc = rage ? C.rd : C.gr;
    x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.fillStyle = rad(x, -13, -14, 56, rage ? ['#ff9a8a', '#7a1a20', '#20050a', '#050102'] : ['#8affc4', '#1a7a4a', '#06301c', '#010a05']); x.fill(); glowStroke(x, acc, 2.5, 14);
    x.save(); x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.clip(); x.strokeStyle = '#ffffff1c'; x.lineWidth = 1;
    for (const k of [-26, -14, 14, 26]) { x.beginPath(); x.ellipse(0, k, Math.sqrt(38 * 38 - k * k), 4, 0, 0, TAU); x.stroke(); }
    for (const r of [12, 26]) { x.beginPath(); x.ellipse(0, 0, r, 38, 0, 0, TAU); x.stroke(); }
    x.strokeStyle = (rage ? C.or : C.ye) + 'cc'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 38, 7, 0, 0, TAU); x.stroke();
    x.strokeStyle = '#00000066'; x.lineWidth = 1.5; for (let i = -32; i <= 32; i += 8) { x.beginPath(); x.moveTo(i, -5); x.lineTo(i, 5); x.stroke(); }
    x.fillStyle = rad(x, 22, 24, 40, ['#00000000', '#000000aa']); x.fillRect(-40, -40, 80, 80); x.restore();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; x.save(); x.translate(Math.cos(a) * 30, Math.sin(a) * 30); x.rotate(a); x.fillStyle = '#00000080'; x.fillRect(-2, -4, 4, 8); x.fillStyle = acc + 'aa'; x.fillRect(-1, -3, 2, 6); x.restore(); }
    x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.fillStyle = '#020a05'; x.fill(); glowStroke(x, rage ? C.or : C.ye, 2, 10);
    x.beginPath(); x.arc(0, 0, 11, 0, TAU); x.strokeStyle = '#ffffff22'; x.lineWidth = 1; x.stroke();
    if (rage) cracks(x, [[-28, -18, -16, -8, -20, 4], [20, -26, 12, -16, 22, -10], [10, 22, 18, 30]]);
  });
  S.boss2 = [orbit(false), orbit(true)].map(o => shade(o, C.cy, 0, 1));
  // 바퀴마다 색이 바뀐 변종(같은 모양 재사용 티 줄이기): 'hue' 합성으로 색만 돌림
  const tint = (o, col) => { const c = document.createElement('canvas'); c.width = o.c.width; c.height = o.c.height; const t = c.getContext('2d'); t.drawImage(o.c, 0, 0); t.globalCompositeOperation = 'hue'; t.fillStyle = col; t.fillRect(0, 0, c.width, c.height); t.globalCompositeOperation = 'destination-in'; t.drawImage(o.c, 0, 0); return { c, w: o.w, h: o.h, sh: o.sh }; };
  S.bossT = [0, 1, 2].map(k => [['#ff7a1a', '#ff7a1a'], ['#1ad8ff', '#1ad8ff'], ['#ff2ad0', '#ff2ad0']].map(([a]) => S['boss' + k].map(o => tint(o, a))));
  S.orb = sprite(28, 28, x => { poly(x, hexPts(10, 10)); x.fillStyle = rad(x, -3, -3, 14, ['#5cf2a6', '#0b5a35', '#021008']); x.fill(); glowStroke(x, C.gr, 1.8, 8); poly(x, hexPts(5, 5)); x.strokeStyle = '#ffffff55'; x.lineWidth = 1; x.stroke(); lamp(x, 0, 0, '#fff', 1.6); });
  S.tierC = ['#ff7a1a', '#1ad8ff', '#ff2ad0']; S.orbT = S.tierC.map(c => tint(S.orb, c));
  S.iris = sprite(30, 30, x => { x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.fillStyle = rad(x, 0, 0, 9, ['#fff', C.pk, '#5a0730']); x.fill(); x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); x.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); } x.strokeStyle = '#ffffff55'; x.lineWidth = .8; x.stroke(); x.fillStyle = '#05000a'; x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-2.5, -2.5, 1.4, 0, TAU); x.fill(); });
  S.bossRing = sprite(170, 170, x => { x.setLineDash([10, 8]); x.beginPath(); x.arc(0, 0, 74, 0, TAU); glowStroke(x, C.pu + 'aa', 2, 6); x.setLineDash([]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); x.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); x.strokeStyle = C.pu; x.lineWidth = 2; x.stroke(); } });
  setShip(S, skinCol(), skinDes());
  UP = 1.4; S.pod = shade(sprite(18, 18, x => { poly(x, [0, -7, 6, 4, 0, 2, -6, 4]); body(x, C.cy, 7); glowStroke(x, C.cy, 1.4, 6); glass(x, 0, -1, 1.6, 2, C.pk); }), C.pk); UP = 1;
  // 기본탄: 굵은 방울 머리(지름 5) + 뒤로 가늘어지는 꼬리(길이 18). 바깥 부채꼴 줄은 작고 옅은 방울
  const drop = (L, R, col, a) => sprite(22, L + 12, x => {
    const top = -L / 2 + R; x.globalAlpha = a;
    const g = x.createLinearGradient(0, top, 0, L / 2); g.addColorStop(0, col); g.addColorStop(1, col + '00');
    x.shadowColor = col; x.shadowBlur = 8; x.fillStyle = g; x.beginPath(); x.moveTo(-R, top); x.arc(0, top, R, Math.PI, 0); x.lineTo(R * .35, L / 2); x.lineTo(-R * .35, L / 2); x.closePath(); x.fill(); x.shadowBlur = 0;
    const w = x.createLinearGradient(0, top - R, 0, L * .3); w.addColorStop(0, '#ffffff'); w.addColorStop(1, '#ffffff00'); x.fillStyle = w; x.beginPath(); x.moveTo(-R * .5, top); x.arc(0, top, R * .5, Math.PI, 0); x.lineTo(R * .15, L * .3); x.lineTo(-R * .15, L * .3); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, top, R * .55, 0, TAU); x.fill();
  });
  S.pb = drop(22, 3.6, '#5ff0ff', 1); S.pbs = drop(17, 2.6, '#8ff5ff', .95); S.pbb = drop(26, 4.6, '#7ff8ff', 1); // 피해 2 이상(4단계 가운데)은 더 굵게
  S.lz = sprite(14, 44, x => { const g = x.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#7ff3ff'); g.addColorStop(1, '#22d3ee00'); x.shadowColor = C.cy; x.shadowBlur = 12; x.fillStyle = g; x.fillRect(-2.6, -20, 5.2, 40); x.shadowBlur = 0; x.fillStyle = '#ffffffee'; x.fillRect(-1, -19, 2, 30); });
  S.ms = sprite(14, 20, x => { poly(x, [0, -7, 3, -2, 3, 6, -3, 6, -3, -2]); x.fillStyle = '#062616'; x.fill(); glowStroke(x, C.gr, 1.5, 6); x.fillStyle = C.or; x.fillRect(-1.5, 6, 3, 3); });
  // r4: 적탄은 해파리·분홍 몸 위에서도 보이게 검은 외곽 2px + 흰 핵 r2(빛 번짐은 외곽 밖으로)
  S.eb = sprite(20, 20, x => { x.shadowColor = C.rd; x.shadowBlur = 9; x.fillStyle = '#ff3b4f'; x.beginPath(); x.arc(0, 0, 4.8, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 5.8, 0, TAU); x.stroke(); x.strokeStyle = '#ffb3bd'; x.lineWidth = .8; x.beginPath(); x.arc(0, 0, 4.3, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 2, 0, TAU); x.fill(); });
  S.eb2 = sprite(18, 18, x => { x.shadowColor = C.or; x.shadowBlur = 8; x.fillStyle = C.or; x.beginPath(); x.arc(0, 0, 4.2, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 5.2, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 2, 0, TAU); x.fill(); });
  S.cap = {}; for (const k in CAPS) { const [col, t] = CAPS[k]; S.cap[k] = sprite(26, 20, x => { x.beginPath(); x.roundRect ? x.roundRect(-10, -7, 20, 14, 5) : x.rect(-10, -7, 20, 14); x.fillStyle = '#000'; x.fill(); glowStroke(x, col, 2); x.fillStyle = '#fff'; x.font = "bold 10px " + FONT_N; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0.5, 1); }); }
  S.dot = {}; for (const k in C) S.dot[k] = dot(C[k], 8);
  S.flame = dot(C.or, 7);
  // 폭발 재료(미리 그림): 불덩이·연기·파편
  S.fire = sprite(32, 32, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 16); g.addColorStop(0, '#fffbe0'); g.addColorStop(.2, '#ffd23f'); g.addColorStop(.45, '#ff7a1a'); g.addColorStop(.75, '#c81e1ea0'); g.addColorStop(1, '#5a050000'); x.fillStyle = g; x.fillRect(-16, -16, 32, 32); });
  S.smoke = sprite(32, 32, x => { const g = x.createRadialGradient(-3, -3, 0, 0, 0, 16); g.addColorStop(0, '#8a8798'); g.addColorStop(.5, '#4a4658aa'); g.addColorStop(1, '#2a263800'); x.fillStyle = g; x.fillRect(-16, -16, 32, 32); });
  // r4: 먼 잔해(바위·철판 조각) 4종 — 웨이브 사이 빈 우주에 밀도를 채우는 느린 시차 층(어둡게, 적·탄보다 눈에 덜 띄게)
  S.junk = [0, 1, 2, 3].map(k => Array.from({ length: JR }, (_, f) => sprite(22, 22, x => { x.rotate(f / JR * TAU); const r = rnd(91 + k * 13), n = 6 + k, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = (k % 2 ? 6 : 8) * (.65 + r() * .45); pts.push(Math.cos(a) * d * (k === 3 ? 1.5 : 1), Math.sin(a) * d * (k === 3 ? .55 : 1)); }
    poly(x, pts); const g = x.createLinearGradient(-8, -8, 8, 8); g.addColorStop(0, k % 2 ? '#8a93b8' : '#9a8a7a'); g.addColorStop(.5, k % 2 ? '#3c4566' : '#4a3d36'); g.addColorStop(1, '#0c0a14'); x.fillStyle = g; x.fill(); x.strokeStyle = '#ffffff30'; x.lineWidth = .7; x.stroke();
    x.fillStyle = '#00000055'; x.beginPath(); x.arc(2, 1.5, 2.2, 0, TAU); x.fill(); if (k === 3) { x.fillStyle = '#ffffff22'; x.fillRect(-9, -.6, 18, 1.2); } })));
  S.deb = {}; for (const k in C) S.deb[k] = sprite(7, 5, x => { const g = x.createLinearGradient(-3, -2, 3, 2); g.addColorStop(0, '#fff'); g.addColorStop(.4, C[k]); g.addColorStop(1, mixc(C[k], '#000000', .6)); x.fillStyle = g; x.fillRect(-3, -1.8, 6, 3.6); });
  // 배경 성운 색 6종(단계마다 바뀜): 보라·청록 / 주황·자홍 / 청·녹 / 청록·분홍 / 금·보라 / 진홍·남색
  S.nebs = [[['#5b1aa866', '#0e6a8a55', '#a81a6a50', '#2a1a8a55']], [['#a8401a60', '#8a0e5a55', '#c8781a4a', '#5a1a2a55']], [['#1a4aa866', '#0e8a5a55', '#1a6aa850', '#1a8a7a4a']], [['#0e8a8a60', '#a81a7a50', '#1a5aa850', '#6a1a9a4a']], [['#a8801a55', '#5a1aa860', '#c8501a40', '#3a1a7a55']], [['#a81a3a60', '#1a2aa860', '#7a1a5a50', '#1a4a9a4a']]].map(([cols]) => {
    const neb = document.createElement('canvas'); neb.width = W; neb.height = H; const n = neb.getContext('2d');
    n.fillStyle = '#04020d'; n.fillRect(0, 0, W, H);
    const blobs = [[60, 120, 160], [300, 330, 190], [140, 520, 170], [330, 40, 120]];
    blobs.forEach(([bx, by, r], bi) => { for (const oy of [-H, 0, H]) { const g = n.createRadialGradient(bx, by + oy, 0, bx, by + oy, r); g.addColorStop(0, cols[bi]); g.addColorStop(1, '#00000000'); n.fillStyle = g; n.fillRect(0, 0, W, H); } });
    n.strokeStyle = '#ffffff08'; n.lineWidth = 1; for (let gx = 0; gx <= W; gx += 40) { n.beginPath(); n.moveTo(gx, 0); n.lineTo(gx, H); n.stroke(); } for (let gy = 0; gy < H; gy += 40) { n.beginPath(); n.moveTo(0, gy); n.lineTo(W, gy); n.stroke(); }
    return neb;
  });
  S.neb = S.nebs[0];
  return S;
}
// 캡슐: P 화력, L 레이저(관통), M 유도 미사일, S 보호막, B 필살기 +1, O 보조기
const CAPS = { P: [C.ye, 'P'], L: [C.pk, 'L'], M: [C.gr, 'M'], S: [C.cy, 'S'], B: [C.or, 'B'], O: [C.pu, 'O'] };
function spr(x, s, px, py, rot, sc, alpha) {
  const w = s.w * (sc || 1), h = s.h * (sc || 1);
  if (s.sh && alpha === undefined && x.globalCompositeOperation === 'source-over') { const k = (sc || 1), d = s.sh; x.globalAlpha = .7; spr(x, d, px + 3 * k, py + 8 * k, rot, sc); x.globalAlpha = 1; } // 배경에서 띄우는 그림자
  if (alpha !== undefined) x.globalAlpha = alpha;
  if (rot) { x.save(); x.translate(px, py); x.rotate(rot); x.drawImage(s.c, -w / 2, -h / 2, w, h); x.restore(); }
  else x.drawImage(s.c, px - w / 2, py - h / 2, w, h);
  if (alpha !== undefined) x.globalAlpha = 1;
}

/* ---------- 경로(베지어 곡선을 미리 점으로) ---------- */
function mkPath(segs) {
  const pts = [segs[0][0]];
  for (const [a, b, c, d] of segs) for (let i = 1; i <= 18; i++) {
    const t = i / 18, u = 1 - t;
    pts.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
  }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, L, len: L[L.length - 1] };
}
function pathAt(p, e) {
  const d = e.d; if (d >= p.len) { const q = p.pts[p.pts.length - 1]; e.x = q[0]; e.y = q[1]; return true; }
  while (e.pi < p.L.length - 2 && p.L[e.pi + 1] < d) e.pi++;
  const a = p.pts[e.pi], b = p.pts[e.pi + 1], f = (d - p.L[e.pi]) / ((p.L[e.pi + 1] - p.L[e.pi]) || 1);
  e.x = a[0] + (b[0] - a[0]) * f; e.y = a[1] + (b[1] - a[1]) * f; return false;
}
const M = (m, x, y) => [W / 2 + m * (x - W / 2), y];
// 입장 경로: 전부 화면 위에서 내려온다(BK 11/13). 앞의 2개는 초반용 완만한 길.
const ENTRY = [
  /* S자 폭포 */ m => mkPath([[M(m, 90, -30), M(m, 90, 120), M(m, 300, 140), M(m, 270, 260)], [M(m, 270, 260), M(m, 240, 330), M(m, 120, 300), M(m, 150, 220)]]),
  /* 중앙 분수 */ m => mkPath([[M(m, 180, -30), M(m, 180, 200), M(m, 330, 220), M(m, 300, 120)], [M(m, 300, 120), M(m, 280, 60), M(m, 200, 90), M(m, 200, 160)]]),
  /* 회오리 */ m => mkPath([[M(m, 60, -30), M(m, 60, 200), M(m, 300, 260), M(m, 260, 150)], [M(m, 260, 150), M(m, 230, 80), M(m, 140, 130), M(m, 170, 200)]]),
  /* 교차 */ m => mkPath([[M(m, 300, -30), M(m, 250, 150), M(m, 80, 250), M(m, 70, 300)], [M(m, 70, 300), M(m, 60, 360), M(m, 200, 380), M(m, 200, 260)]]),
  /* 지그재그 */ m => mkPath([[M(m, 40, -30), M(m, 40, 60), M(m, 320, 60), M(m, 320, 140)], [M(m, 320, 140), M(m, 320, 220), M(m, 60, 200), M(m, 60, 280)], [M(m, 60, 280), M(m, 60, 340), M(m, 200, 330), M(m, 180, 250)]]),
  /* 나선 */ m => mkPath([[M(m, 180, -30), M(m, 180, 80), M(m, 320, 120), M(m, 260, 220)], [M(m, 260, 220), M(m, 180, 300), M(m, 80, 220), M(m, 130, 150)], [M(m, 130, 150), M(m, 170, 100), M(m, 230, 160), M(m, 190, 200)]]),
];
const LAYOUTS = ['grid', 'v', 'arc', 'wave'];

/* ---------- 배경 천체(은하·성운·행성): 미리 그려 두고 가끔 천천히 지나가게. 화면 연출만, 판정·순위와 무관 ---------- */
let BG = null; const BGS = 1.6;
function bgCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.ceil(w * BGS); c.height = Math.ceil(h * BGS); const x = c.getContext('2d'); x.scale(BGS, BGS); x.translate(w / 2, h / 2); fn(x, w, h); return { c, w, h }; }
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function glowDot(x, px, py, r, col, a) { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; }
function buildBg() {
  const B = [];
  // 1) 나선 은하
  for (const [c1, c2, seed] of [['#9fd8ff', '#ff7ad9', 7], ['#ffd9a0', '#b48cff', 19]]) B.push(bgCanvas(230, 230, (x) => {
    const r = rnd(seed); x.globalCompositeOperation = 'lighter';
    glowDot(x, 0, 0, 70, '#ffffff', .35); glowDot(x, 0, 0, 30, '#fff6e0', .9);
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 520; i++) {
      const t = i / 520, a = arm / 3 * TAU + t * 4.2, rr = 8 + t * 100, sc = (1 - t) * 10 + 4;
      const px = Math.cos(a) * rr + (r() - .5) * sc * 2, py = (Math.sin(a) * rr + (r() - .5) * sc * 2) * .55;
      const col = r() < .5 ? c1 : r() < .5 ? c2 : '#ffffff'; x.globalAlpha = .25 + r() * .6 * (1 - t * .6); x.fillStyle = col; const z = r() < .08 ? 1.8 : .9; x.fillRect(px, py, z, z);
      if (i % 9 === 0) glowDot(x, px, py, 9 + r() * 10, col, .08);
    }
    x.globalAlpha = 1;
  }));
  // 2) 고리 행성
  B.push(bgCanvas(220, 150, (x) => {
    const ring = (back) => { x.save(); x.rotate(-.28); x.beginPath(); x.ellipse(0, 0, 100, 24, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.strokeStyle = '#ffd9a0aa'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, 88, 20, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.stroke(); x.restore(); };
    ring(true);
    x.save(); x.beginPath(); x.arc(0, 0, 46, 0, TAU); x.clip();
    const g = x.createLinearGradient(0, -46, 0, 46); ['#ffcf8a', '#d9874a', '#f2b070', '#a8562e', '#e8a060', '#7a3a1e'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillRect(-50, -50, 100, 100);
    for (let i = -40; i < 46; i += 9) { x.fillStyle = i % 2 ? '#ffffff14' : '#00000018'; x.fillRect(-50, i, 100, 4); }
    const s = x.createRadialGradient(-18, -18, 6, 0, 0, 62); s.addColorStop(0, '#ffffff33'); s.addColorStop(.5, '#00000000'); s.addColorStop(1, '#000000d0'); x.fillStyle = s; x.fillRect(-50, -50, 100, 100); x.restore();
    ring(false);
  }));
  // 3) 청색 가스 행성 + 위성
  B.push(bgCanvas(150, 150, (x) => {
    x.save(); x.beginPath(); x.arc(0, 0, 52, 0, TAU); x.clip();
    const g = x.createLinearGradient(-52, -52, 52, 52); ['#7fe3ff', '#2a7bd6', '#1b3f9a', '#3aa0e0', '#0c1f5a'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillRect(-55, -55, 110, 110);
    x.globalAlpha = .25; for (let i = -50; i < 52; i += 7) { x.fillStyle = (i / 7) % 2 ? '#ffffff' : '#001040'; x.beginPath(); x.ellipse(0, i, 60, 2.5, .15, 0, TAU); x.fill(); } x.globalAlpha = 1;
    const s = x.createRadialGradient(-20, -20, 8, 0, 0, 70); s.addColorStop(0, '#ffffff40'); s.addColorStop(.55, '#00000000'); s.addColorStop(1, '#000010e0'); x.fillStyle = s; x.fillRect(-55, -55, 110, 110); x.restore();
    glowDot(x, 0, 0, 70, '#5ab8ff', .25);
    x.beginPath(); x.arc(58, -48, 7, 0, TAU); x.fillStyle = '#c9d4e8'; x.fill(); x.beginPath(); x.arc(60, -46, 7, 0, TAU); x.fillStyle = '#00000088'; x.fill();
  }));
  // 4) 성운 구름(분홍·보라·청록)
  for (const [pal, seed] of [[['#ff4fa8', '#9b5cff', '#3fd8ff'], 3], [['#ff8a3d', '#ff3d6e', '#ffd23f'], 11]]) B.push(bgCanvas(300, 240, (x) => {
    const r = rnd(seed); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.pow(r(), .7) * 100; glowDot(x, Math.cos(a) * d * 1.2, Math.sin(a) * d * .8, 20 + r() * 50, pal[i % 3], .05 + r() * .07); }
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = r() * 110; x.globalAlpha = .4 + r() * .6; x.fillStyle = '#fff'; x.fillRect(Math.cos(a) * d * 1.2, Math.sin(a) * d * .8, 1, 1); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) glowDot(x, (r() - .5) * 180, (r() - .5) * 120, 18 + r() * 24, '#000000', .35);
  }));
  // 5) 측면 은하(먼지띠)
  B.push(bgCanvas(220, 80, (x) => {
    x.save(); x.rotate(.18); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const t = i / 13 - .5; glowDot(x, t * 170, 0, 30 - Math.abs(t) * 30, '#cfe0ff', .18); }
    glowDot(x, 0, 0, 34, '#fff3d8', .6); x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#05030c99'; x.beginPath(); x.ellipse(0, 1.5, 90, 2.2, 0, 0, TAU); x.fill(); x.restore();
  }));
  // 6) 성단
  B.push(bgCanvas(140, 140, (x) => {
    const r = rnd(29); x.globalCompositeOperation = 'lighter'; glowDot(x, 0, 0, 60, '#9fc8ff', .2);
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), 2) * 60, px = Math.cos(a) * d, py = Math.sin(a) * d; x.globalAlpha = .5 + r() * .5; x.fillStyle = r() < .2 ? '#ffd9a0' : '#e8f2ff'; x.fillRect(px, py, 1, 1); if (r() < .06) glowDot(x, px, py, 5, '#ffffff', .5); }
    x.globalAlpha = 1;
  }));
  return B;
}
function bgSpawn(first) {
  if (!BG) return; const k = Math.floor(Math.random() * BG.length), b = BG[k], sc = .42 + Math.random() * .25;
  G.bgo.push({ b, x: 40 + Math.random() * (W - 80), y: first ? 120 + Math.random() * 200 : -b.h * sc / 2 - 10, v: 7 + Math.random() * 9, sc, a: .3 + Math.random() * .15, rot: (Math.random() - .5) * .6, k });
}
function bgStep(dt) {
  G.bgT -= dt; if (G.bgT <= 0) { G.bgT = 13 + Math.random() * 10; if (G.bgo.length < 2) bgSpawn(false); }
  for (const o of G.bgo) o.y += o.v * dt; G.bgo = G.bgo.filter(o => o.y - o.b.h * o.sc / 2 < H + 10);
}
function bgDraw() {
  for (const o of G.bgo) { const w = o.b.w * o.sc, h = o.b.h * o.sc; x.globalAlpha = o.a; x.save(); x.translate(o.x, o.y); x.rotate(o.rot); x.drawImage(o.b.c, -w / 2, -h / 2, w, h); x.restore(); }
  x.globalAlpha = 1;
}

/* ---------- 소리(Web Audio로 합성) ---------- */
const A = { ctx: null, muted: false, next: 0, step: 0, lastShot: 0 };
try { A.muted = localStorage.getItem('sl_mute') === '1'; } catch (e) {}
function audioInit() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = A.ctx = new AC(); A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : .5; A.master.connect(c.destination);
    A.sfx = c.createGain(); A.sfx.gain.value = .7; A.sfx.connect(A.master); A.mus = c.createGain(); A.mus.gain.value = .32; A.mus.connect(A.master);
    const b = A.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.next = c.currentTime + .1;
  } catch (e) { A.ctx = null; }
}
function tone(type, f0, f1, dur, vol, at, out) {
  const c = A.ctx; if (!c) return; const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain();
  if (chip()) { type = type === 'sine' && f0 < 200 ? 'triangle' : 'square'; vol *= .5; }
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out || A.sfx); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol, freq, type, at, out) {
  const c = A.ctx; if (!c) return; const t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = A.noise; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out || A.sfx); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const now = () => A.ctx && A.ctx.currentTime;
const SFX = {
  shot(k) { const c = A.ctx; if (!c || c.currentTime - A.lastShot < .09) return; A.lastShot = c.currentTime; if (k === 'L') tone('sawtooth', 2000, 1200, .05, .03); else if (k === 'M') noise(.08, .06, 2500, 'bandpass'); else tone('triangle', 1300, 600, .05, .05); },
  hit() { tone('square', 340, 220, .04, .04); },
  block() { tone('square', 900, 700, .03, .03); },
  kill(c) { noise(.28, .3, 1600); tone('sawtooth', 240, 60, .18, .05); if (c >= 3) { const f = 520 * Math.pow(2, Math.min(24, c) / 24); tone('square', f, f * 1.5, .06, .03); } },
  gem() { const c = A.ctx; if (!c || c.currentTime - (A.lastGem || 0) < .03) return; A.lastGem = c.currentTime; tone('triangle', 1600 + Math.random() * 600, 2400, .05, .025); },
  big() { noise(1.1, .5, 900); tone('sawtooth', 160, 30, 1, .12); },
  die() { noise(.9, .45, 1200); tone('sawtooth', 500, 40, .9, .1); },
  power() { const t = now(); [660, 880, 1320].forEach((f, i) => tone('square', f, f, .08, .06, t + i * .06)); },
  shield() { tone('sine', 300, 900, .3, .12); },
  life() { const t = now(); [523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, f, .1, .06, t + i * .07)); },
  stage() { const t = now(); [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, .16, .12, t + i * .1)); },
  warn() { const t = now(); for (let i = 0; i < 4; i++) tone('square', i % 2 ? 330 : 440, i % 2 ? 330 : 440, .18, .07, t + i * .2); },
  nova() { noise(1.4, .6, 600); tone('sine', 80, 30, 1.2, .3); const t = now(); [1046, 1318, 1568].forEach((f, i) => tone('triangle', f, f / 2, .5, .07, t + i * .05)); },
  beam() { tone('sawtooth', 120, 90, .7, .08); noise(.7, .12, 3000, 'highpass'); },
  charge() { tone('sine', 200, 800, .8, .05); },
};
const BASS = [45, 41, 48, 43], PAT = [0, 0, 12, 0, 0, 7, 12, 0];
function music(fast) {
  const c = A.ctx; if (!c || A.muted) return; const st = 60 / (fast ? 132 : 116) / 4;
  if (A.next < c.currentTime) A.next = c.currentTime + .05;
  while (A.next < c.currentTime + .25) {
    const s = A.step % 32, root = BASS[s >> 3] + (fast ? 2 : 0), n = root + PAT[s & 7], f = 440 * Math.pow(2, (n - 69) / 12), t = A.next;
    const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 700;
    g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + st * .9); o.connect(fl); fl.connect(g); g.connect(A.mus); o.start(t); o.stop(t + st);
    if (s % 4 === 0) tone('sine', 130, 45, .14, .35, t, A.mus);
    if (s % 2 === 1) noise(.04, .05, 7000, 'highpass', t, A.mus);
    A.next += st; A.step++;
  }
}

/* ---------- 화면 ---------- */
let ov, cv, x, hudBtns, bombBtn, panel, opts, G = null, raf = 0, paused = false, last = 0, lay = { s: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0 };
let stars = [], dust = [], junk = []; const JR = 12; // f5: 먼 잔해는 회전 12프레임을 미리 그려 두고 drawImage만
function css() {
  const st = document.createElement('style');
  st.textContent = '.sl-ov{position:fixed;inset:0;z-index:9999;background:#02010a;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}.sl-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.sl-btns{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));display:flex;gap:6px;z-index:2}.sl-btns button{width:34px;height:34px;opacity:.72;border-radius:10px;border:1px solid #ffffff44;background:#0c0620cc;color:#fff;font-size:16px;cursor:pointer}.sl-btns .sl-z{width:auto;padding:0 9px;font:700 12px/1 system-ui,sans-serif;white-space:nowrap}.sl-btns [hidden]{display:none}'
    + '.sl-bomb{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:2;width:50px;height:50px;opacity:.62;transition:opacity .15s;border-radius:50%;border:2px solid #ff8a3d;background:#2a1203aa;color:#fff;font:800 13px/1.15 system-ui,sans-serif;box-shadow:0 0 16px #ff8a3d88;cursor:pointer;touch-action:none}.sl-bomb b{display:block;font-size:17px}.sl-bomb[disabled]{opacity:.35;box-shadow:none}'
    + '.sl-pn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:3;background:#02010acc}.sl-pn>div{max-height:calc(100% - 12px);overflow-y:auto;box-sizing:border-box;width:min(320px,86vw);text-align:center;color:#fff;background:#0c0620;border:2px solid #ff3d9a;border-radius:16px;padding:20px 16px;box-shadow:0 0 30px #ff3d9a66}'
    + '.sl-pn h3{font-family:' + FONT_N + ';font-size:18px;color:#ffd23f;margin:4px 0 14px;text-shadow:0 0 12px #ffd23f}.sl-pn .sc{font-family:' + FONT_N + ';font-size:22px;color:#22d3ee;margin:6px 0;text-shadow:0 0 10px #22d3ee}.sl-pn p{margin:6px 0;font-size:14px;color:#cfc8ff}'
    + '.sl-pn button{display:block;width:100%;margin:8px 0 0;padding:12px;border-radius:12px;border:0;font-size:16px;font-weight:800;cursor:pointer}.sl-pn .p1{background:#ffd23f;color:#1a0f00;box-shadow:0 4px 0 #b8860b}.sl-pn .p2{background:#ff3d9a;color:#fff}.sl-pn .p3{background:#ffffff1a;color:#fff}.sl-pn .p4{background:#3ddc84;color:#04220f;box-shadow:0 4px 0 #15803d}.sl-pn .p5{font-size:12px;color:#ffd23f;margin:10px 0 0}';
  st.textContent += '@media (max-height:440px){.sl-pn>div{padding:10px 14px}.sl-pn h3{margin:2px 0 6px;font-size:16px}.sl-pn .sc{margin:2px 0;font-size:19px}.sl-pn p{margin:3px 0;font-size:13px}.sl-pn button{margin:5px 0 0;padding:8px;font-size:15px}.sl-pn .p5{margin:6px 0 0}}'; // 휴대폰 가로(높이 320~)에서도 결과 창 제목·단추가 다 보이게
  document.head.appendChild(st);
}
function mkDom() {
  css();
  ov = document.createElement('div'); ov.className = 'sl-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  hudBtns = document.createElement('div'); hudBtns.className = 'sl-btns';
  hudBtns.innerHTML = '<button type="button" data-k="z" class="sl-z"></button><button type="button" data-k="m" aria-label="소리"></button><button type="button" data-k="p" aria-label="일시정지">Ⅱ</button><button type="button" data-k="x" aria-label="나가기">✕</button>';
  ov.appendChild(hudBtns);
  bombBtn = document.createElement('button'); bombBtn.type = 'button'; bombBtn.className = 'sl-bomb'; bombBtn.setAttribute('aria-label', '필살기');
  ov.appendChild(bombBtn);
  bombBtn.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); audioInit(); if (paused) pause(false); else bomb(); });
  panel = document.createElement('div'); panel.className = 'sl-pn'; panel.hidden = true; ov.appendChild(panel);
  document.body.appendChild(ov);
  const mb = hudBtns.querySelector('[data-k=m]'); mb.textContent = A.muted ? '🔇' : '🔊';
  hudBtns.addEventListener('pointerdown', e => e.stopPropagation());
  hudBtns.onclick = e => {
    const k = e.target.dataset.k;
    if (k === 'm') { A.muted = !A.muted; mb.textContent = A.muted ? '🔇' : '🔊'; try { localStorage.setItem('sl_mute', A.muted ? '1' : '0'); } catch (er) {} if (A.master) A.master.gain.value = A.muted ? 0 : .5; }
    if (k === 'z') { // 화면 크기 바꾸기: 판 도중이면 저절로 멈춤(횟수에 안 들어감) → 누르면 3초 뒤 계속. 방향이 바뀌는 순간 억울하게 맞지 않게
      BIGV = !lay.rot; try { localStorage.setItem('sl_big', BIGV ? '1' : '0'); } catch (er) {}
      holdForTurn(); layout(); orient(); ptr = null; e.target.blur(); }
    if (k === 'p') pause(!paused);
    if (k === 'x') { if (G && G.mode === 'play' && G.lives <= 0) { gameOver(); close(); return; } if (G && G.mode === 'play' && !twoTap(e.target, '한 번 더 누르면 나가기 (지금 판은 끝나요)')) return; close(); }  // 마지막 격추 연출 중 ✕: 판은 이미 끝 → 결과(점수 제출)를 먼저 끝내고 닫음
  };
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (ov.hidden) return; const was = lay.rot; layout(); if (lay.rot !== was) holdForTurn(); }); // 창 크기·기기 돌리기로 판 방향이 바뀌면 멈춤(횟수 제외)
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.mode === 'play' && !paused) pause(true, true); });
  addEventListener('blur', () => { if (!ov.hidden && G && G.mode === 'play' && !paused && !DEBUG) pause(true, true); });
  input();
  for (let i = 0; i < 70; i++) stars.push({ x: Math.random(), y: Math.random(), l: i % 3 });
  for (let i = 0; i < 24; i++) junk.push({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, k: i % 4, r: Math.random() * TAU, vr: (Math.random() - .5) * 1.2 }); // r4: 먼 잔해 24개
  for (let i = 0; i < 14; i++) dust.push({ x: Math.random(), y: Math.random(), v: .45 + Math.random() * .4, l: 10 + Math.random() * 16, a: .12 + Math.random() * .16 });
}
function dprFor(cw, ch) { let dpr = Math.min(window.devicePixelRatio || 1, 2); if (cw * ch * dpr * dpr > 3.6e6) dpr = Math.sqrt(3.6e6 / (cw * ch)); return dpr; } // 픽셀 수 상한(고해상도 노트북 렉 방지)
/* 화면 크기 → 판 모양·배율. 큰 화면(rot): 가로로 넓은 화면(PC·휴대폰 가로)에서 판을 눕혀(적은 오른쪽, 기체는 왼쪽) 꽉 채움. 판·규칙·순위는 그대로.
   눕힌 판 위 HUD 띠(hb)는 화면에서 50px 이상(휴대폰 가로에서 글씨가 겹치지 않게) */
function fitBox(cw, ch) {
  const rot = bigOn() && cw > ch * 1.15; let s, hb = HB;
  if (rot) { s = Math.min(cw / H, ch / (W + hb)); hb = Math.max(HB, 50 / s); s = Math.min(cw / H, ch / (W + hb)); }
  else s = Math.min(cw / W, ch / H);
  return { rot, s, hb };
}
function applySkins() { if (!SP) return; const c = skinCol(), d = skinDes(); if (c !== SP.shipCol || d !== SP.shipDes) setShip(SP, c, d); const th = skinTheme(); if (th !== SP.theme) setTheme(SP, th); SP.trail = skinTrail(); }
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight, dpr = dprFor(cw, ch);
  const { rot, s, hb } = fitBox(cw, ch), ox = (cw - (rot ? H : W) * s) / 2, oy = (ch - (rot ? W + hb : H) * s) / 2;
  lay = { s, dpr, cw, ch, ox, oy, rot, hb, fe: ox + H * s, ff: oy + hb * s,
    tiny: !rot && s < .8 && ox > 150 }; // tiny: 가로로 넓은 화면에서 작은 화면(세로 판)을 골라 판이 아주 작을 때 → 점수판 글씨를 왼쪽 빈 곳으로(hudSide)
  zoomBtn(); lay.btnW = hudBtns.offsetWidth;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const r = clamp(Math.ceil(s * dpr), 2, 4); if (r !== RES || !SP) { RES = r; SP = buildSprites(); applySkins(); } // 다시 만든 그림에도 고른 배경 테마·꼬리 효과를 입힘
  bombBtn.style.display = matchMedia('(pointer:coarse)').matches ? '' : 'none';
}

/* ---------- 입력 ---------- */
const keys = {}; let ptr = null;
function toField(e) { const b = cv.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top; return lay.rot ? [(Y - lay.ff) / lay.s, (lay.fe - X) / lay.s] : [(X - lay.ox) / lay.s, (Y - lay.oy) / lay.s]; }
/* 화면 크기(BK 12/15 '화면이 너무 작다'): 작은 화면(기본, BK 12/15 17:33) = 세로 판, 큰 화면 = 가로 화면에서 판을 눕혀 꽉 채움. 고른 값은 이 기기에 저장(sl_big) */
let BIGV = null; // 이번 방문에서 단추로 고른 값(저장이 막힌 브라우저에서도 단추가 듣게)
/* 판 방향이 바뀔 때(단추·창 크기·돌리기): 판 중이면 자동 멈춤(횟수 제외), 카운트다운 중이면 다시 멈춤 → 화면을 누르면 3초 뒤 계속 */
function holdForTurn() { if (!G || G.mode !== 'play' || G.lives <= 0 || G.dead > 0) return; if (G.cd > 0) { G.cd = 0; paused = false; } pause(true, true); }
/* 전체 화면일 때 방향 고정: 큰 화면 = 가로 고정, 작은 화면 = 고정 풀기(세워서도 볼 수 있게) */
function orient() { const d = document; if (!(d.fullscreenElement || d.webkitFullscreenElement)) return; try { if (bigOn() && innerWidth > innerHeight) screen.orientation.lock('landscape').catch(() => {}); else screen.orientation.unlock(); } catch (e) {} }
function bigOn() { if (BIGV !== null) return BIGV; try { return localStorage.getItem('sl_big') === '1'; } catch (e) { return false; } }
function zoomBtn() {
  const zb = hudBtns && hudBtns.querySelector('[data-k=z]'); if (!zb) return;
  const wide = lay.cw > lay.ch * 1.15; zb.hidden = !wide; // 세로 화면(휴대폰 세로)은 이미 꽉 차서 단추가 필요 없음
  const big = lay.rot; zb.textContent = big ? '작은 화면' : '큰 화면'; zb.setAttribute('aria-label', big ? '작은 화면(세로 판)으로' : '큰 화면(가로로 꽉 채움)으로'); zb.title = zb.getAttribute('aria-label');
}
function input() {
  addEventListener('keydown', e => {
    if (ov.hidden) return; const k = e.key;
    if (/^Arrow|^[wasdWASD ]$/.test(k)) e.preventDefault();
    if (G && G.mode === 'over' && (k === ' ' || k === 'Enter') && !e.repeat && performance.now() - (G.overAt || 0) > 600) { e.preventDefault(); panel.hidden = true; audioInit(); newGame(); return; } // 키보드로 바로 다시 출격
    if (k === 'Escape' || k === 'p' || k === 'P') { if (G && G.mode === 'play') pause(!paused); return; }
    if (paused && G && G.mode === 'play') { pause(false); return; }
    if ((k === ' ' || k === 'x' || k === 'X' || k === 'b' || k === 'B') && !e.repeat) { bomb(); return; }
    keys[k.length === 1 ? k.toLowerCase() : k] = 1;
  });
  addEventListener('keyup', e => { const k = e.key; keys[k.length === 1 ? k.toLowerCase() : k] = 0; });
  ov.addEventListener('pointerdown', e => {
    if (paused) { pause(false); return; }
    audioInit(); const [fx, fy] = toField(e);
    if (e.pointerType === 'mouse' && e.button === 2) { bomb(); return; }
    if (e.pointerType !== 'mouse' && ptr && !ptr.mouse) return; // 두 번째 손가락은 무시
    ptr = { id: e.pointerId, mouse: e.pointerType === 'mouse', sx: fx, sy: fy, px: G ? G.px : 0, py: G ? G.py : 0, tx: fx, ty: fy, active: true };
    try { ov.setPointerCapture(e.pointerId); } catch (er) {}
  });
  ov.addEventListener('pointermove', e => {
    const [fx, fy] = toField(e);
    if (e.pointerType === 'mouse') { if (!ptr || !ptr.mouse) ptr = { mouse: true, tx: fx, ty: fy }; ptr.tx = fx; ptr.ty = fy; ptr.active = true; return; }
    if (ptr && ptr.id === e.pointerId) { ptr.tx = fx; ptr.ty = fy; }
  });
  const up = e => { if (ptr && !ptr.mouse && ptr.id === e.pointerId) ptr = null; };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- 게임 ---------- */
const TYPES = {
  drone: { hp: 1, pts: 100, r: 11, col: 'cy' }, jelly: { hp: 1, pts: 160, r: 11, col: 'pk' },
  prism: { hp: 2, pts: 300, r: 11, col: 'ye' }, guard: { hp: 3, pts: 500, r: 14, col: 'gr' },
  split: { hp: 2, pts: 250, r: 12, col: 'or' }, mini: { hp: 1, pts: 80, r: 8, col: 'or' },
  sniper: { hp: 2, pts: 400, r: 11, col: 'pu' },
  rock: { hp: 4, pts: 220, r: 16, col: 'or' }, pebble: { hp: 1, pts: 60, r: 9, col: 'or' },
  elite: { hp: 30, pts: 3000, r: 22, col: 'ye' },
};
// 단계 사건(12/12): 같은 리듬이 반복돼 지루하다는 BK 피드백 → 5단계 묶음마다 서로 다른 사건. 날짜 씨앗으로 정해져 모두 같은 판.
const EVN = {
  bonus: ['보너스 사냥', '쏘지 않는 편대 — 전부 잡으면 PERFECT', C.ye],
  rush: ['돌격 편대', '자리 잡지 않고 바로 돌진해 온다', C.or],
  meteor: ['유성우', '큰 바위는 부수면 쪼개진다', C.or],
  escort: ['⚠ 정예 호위함', '편대 뒤에서 호위함이 나타난다', C.rd],
  sweep: ['레이저 장막', '붉은 선이 보이면 비켜라', C.pk],
  swarm: ['미니 떼', '흔들리며 쏟아지는 작은 기체 줄기', C.cy],
};
function stageEvent(n) {
  if (n % 5 === 0 || n < 3) return '';
  if (n === 3) return 'bonus';
  if (n === 4) return 'rush';
  const r = n % 5, flip = opts.rng(9000 + Math.floor((n - 1) / 5))() < .5; // 묶음마다 순서만 바뀜(날짜 씨앗)
  if (r === 1) return n >= 11 ? 'sweep' : '';
  const trio = ['swarm', 'rush', 'meteor'], o = Math.floor((n - 1) / 5) % 3; // 묶음마다 차례로 돌림(같은 사건이 묶음마다 반복 안 됨)
  if (r === 2) return n < 10 ? (flip ? 'rush' : 'meteor') : trio[o];
  if (r === 3) return n % 10 === 8 ? 'bonus' : 'escort';
  return n < 10 ? (flip ? 'meteor' : 'rush') : trio[(o + (flip ? 1 : 2)) % 3];
}
// 보너스 사냥 경로: 위에서 들어와 화면 가운데를 돌고 옆·아래로 빠져나감(공격 안 함)
const BONUS_P = [
  m => mkPath([[M(m, 40, -30), M(m, 40, 220), M(m, 300, 240), M(m, 300, 150)], [M(m, 300, 150), M(m, 300, 60), M(m, 120, 70), M(m, 140, 200)], [M(m, 140, 200), M(m, 160, 330), M(m, 330, 360), M(m, 420, 300)]]),
  m => mkPath([[M(m, 180, -30), M(m, 180, 140), M(m, 60, 180), M(m, 70, 280)], [M(m, 70, 280), M(m, 80, 380), M(m, 300, 380), M(m, 290, 270)], [M(m, 290, 270), M(m, 280, 170), M(m, 150, 150), M(m, -60, 120)]]),
  m => mkPath([[M(m, 320, -30), M(m, 320, 100), M(m, 40, 100), M(m, 60, 200)], [M(m, 60, 200), M(m, 80, 300), M(m, 320, 300), M(m, 300, 400)], [M(m, 300, 400), M(m, 280, 480), M(m, 100, 460), M(m, -60, 520)]]),
  m => mkPath([[M(m, 100, -30), M(m, 100, 160), M(m, 260, 160), M(m, 260, 260)], [M(m, 260, 260), M(m, 260, 340), M(m, 120, 340), M(m, 120, 250)], [M(m, 120, 250), M(m, 120, 120), M(m, 330, 80), M(m, 420, 140)]]),
];
const BOSSES = [
  { name: '마더 헥스', col: C.pu, w: 54, h: 44 },
  { name: '트윈 캐논', col: C.cy, w: 88, h: 30 },
  { name: '오비트 코어', col: C.gr, w: 38, h: 38 },
];
const SPX = 47, SPY = 50, TOP = 90, COLS = 7, ESW = 1.75; // r4: 8열→7열(빠진 1기의 체력·점수는 같은 줄에 보정), 줄 간격 37→50·열 간격 42→47로 칸마다 빈틈. 넓은 해파리만 1.75배. 3×47×1.025+흔들림 12+날개 23 ≤ 180
// // r3: 적을 2.0배로 키우며 간격 36→42·30→37(8열 그대로: 42가 360 폭에 드는 최대 — 3.5×42×1.025+흔들림 6+날개 23 ≤ 180)
// 졸개 난이도: 1~10단계는 기존 그대로, 11단계부터 단계마다 조금씩 계속 오른다(BK 11/13: 보스만 강해지고 졸개는 그대로라는 피드백).
// 12/12 BK '난이도를 높여야, 지루함': 봇 진단 결과 30단계까지 한 번도 안 죽고, 보통 단계는 적탄이 거의 0(입장 중에 다 잡혀서 오르는 수치가 작동 안 함)
// → 오르기 시작을 11단계에서 6단계로 당기고, 입장 중 사격·편대장·단계 사건으로 '잡히기 전에' 압박이 오게 바꿈.
function diff(n) {
  const k = Math.max(0, n - 6); // 6단계 이후 초과분
  return {
    enter: Math.min(400, 235 + Math.min(n, 15) * 9 + Math.max(0, n - 15) * 3),
    diveGap: n <= 6 ? Math.max(1, 2.9 - n * .3) : Math.max(.3, 1 - k * .03),
    divers: n <= 6 ? 1 + Math.ceil(n / 1.5) : Math.min(14, 6 + Math.floor(k / 2)),
    dive: n <= 6 ? 160 + n * 16 : Math.min(385, 262 + k * 5),
    bullet: n <= 6 ? 155 + n * 14 : Math.min(360, 236 + k * 5),
    formFire: n < 3 ? 0 : n <= 6 ? (n - 2) * .25 : Math.min(3.6, 1.05 + k * .14),
    enterFire: n < 2 ? 0 : Math.min(1, .3 + .07 * n),
    extraShots: Math.min(3, Math.floor(k / 5)),          // 11·16·21단계마다 돌진 사격 +1발
    spread: n >= 10,                                     // 10단계부터 드론·해파리도 2~3갈래 사격
    burst: Math.min(6, 3 + Math.floor(k / 5)),           // 저격 포드 연사 수
    ringN: n <= 6 ? Math.min(12, (6 + n) >> 1 << 1) : Math.min(20, 12 + (k >> 2) * 2),               // 가디언 원형탄 수
    mult: 1 + (n - 1) * .1, hpUp: n >= 18 ? 2 : n >= 9 ? 1 : 0, hpAll: n >= 26 ? 2 : n >= 14 ? 1 : 0,
  };
}
function newGame() {
  twoTapClear();
  window.__toastHold = true; // 판 진행 중 사이트 알림은 쌓아 뒀다가 결과·멈춤 때 띄움(build.py Bonus.toast)
  G = { mode: 'play', stage: 0, score: 0, disp: 0, lives: 3, power: 1, wpn: 'P', pods: 0, bombs: 2, charge: 0, shield: false, px: W / 2, py: H - 70, inv: 0, fireT: 0, dead: 0,
    en: [], pb: [], eb: [], beams: [], parts: [], caps: [], texts: [], q: [], t: 0, shake: 0, flash: 0, nova: null, nextLife: 80000, combo: 0, comboT: 0, cmul: 1, gems: [], hs: 0, ev: '', shots: 0, hits: 0, kills: 0, boss: null, debug: DEBUG, god: false,
    podPos: [[W / 2, H - 70], [W / 2, H - 70]], pauseLeft: 1, cd: 0, autoP: false, bgo: [], bgT: 9 };
  try { G.best = +localStorage.getItem('nr_best_starlight_' + window.KST_SL) || 0; } catch (e) { G.best = 0; }
  bgSpawn(true);
  startStage(1);
}
function startStage(n) {
  if (n >= 5 && !G.debug && opts.bonus && opts.bonus.ach) opts.bonus.ach('sl5'); // 업적 보너스 코인(1번만)
  G.stage = n; G.st = 0; G.clearT = 0; G.miss = 0; G.D = diff(n); G.R = opts.rng(n); G.diveT = 2.5; G.formT = 0; G.eb = []; G.beams = []; G.q = []; G.boss = null;
  G.layout = LAYOUTS[(n - 1) % LAYOUTS.length];
  const R = G.R, D = G.D;
  SFX.stage();
  G.ev = stageEvent(n); G.bon = null; G.metLeft = 0; G.metT = 2; G.swT = 4; G.eliteT = G.ev === 'escort' ? 5 : -1;
  if (G.ev === 'bonus') { // 보너스 사냥: 5무리 × 8기, 공격 안 함, 다 잡으면 PERFECT
    G.bon = { hit: 0, tot: 40 }; let t = 1.8;
    for (let gi = 0; gi < 5; gi++) {
      const tpl = (gi + Math.floor(R() * 4)) % BONUS_P.length, m = gi % 2 ? -1 : 1, type = ['drone', 'jelly', 'prism', 'split', 'sniper'][gi], dual = gi >= 2;
      for (let i = 0; i < 8; i++) { const mm = dual ? (i % 2 ? -m : m) : m, k = dual ? i >> 1 : i; G.q.push({ t: t + k * .17, e: { type, hp: 1, col: 0, row: 0, st: 'enter', path: BONUS_P[tpl](mm), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: -1, hitT: 0, ph: 0, snT: 99, oneShot: true, harm: 0, bonus: 1, spdK: 1.15 + Math.min(.35, n * .012) } }); }
      t += dual ? 2.2 : 2.6;
    }
    G.q.sort((a, b) => a.t - b.t); return;
  }
  if (G.ev === 'meteor') G.metLeft = 18 + Math.min(14, n);
  if (G.ev === 'swarm') { // 미니 떼: 6줄기 × (6+) 기, 사인 곡선으로 흔들리며 위→아래 통과
    let t = 1.6; const per = 6 + Math.min(6, n >> 2);
    for (let wv = 0; wv < 6; wv++) { const x0 = 50 + R() * (W - 100), amp = 50 + R() * 50, m = wv % 2 ? -1 : 1;
      const path = mkPath([[[x0, -20], [x0 + m * amp, 120], [x0 - m * amp, 260], [x0, 380]], [[x0, 380], [x0 + m * amp, 500], [x0 - m * amp * .6, 600], [x0, H + 40]]]);
      for (let i = 0; i < per; i++) G.q.push({ t: t + i * .2, e: { type: 'mini', hp: 1 + D.hpAll, col: 0, row: 0, st: 'enter', path, d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: i === 0 || R() < .4 ? .2 + R() * .4 : -1, hitT: 0, ph: 0, snT: 99, oneShot: true, spdK: .75 } });
      t += 1.5; }
  }
  if (n % 5 === 0) { // 모선 스테이지: 3종 순환, 바퀴마다 강해짐
    const k = (n / 5 - 1) % 3, tier = Math.floor((n / 5 - 1) / 3), hp = 70 + n * 10;
    G.boss = { kind: k, tier, x: W / 2, y: -90, hp, max: hp, t: 0, ph: 0, pt: 1, enter: true, hitT: 0, rage: false, spin: 0, spiral: 0, orbs: k === 2 ? 6 + tier * 2 : 0, vx: 0 };
    setTimeout(() => SFX.warn(), 600);
    return;
  }
  // 편대 구성
  const slots = [];
  const gN = n >= 4 ? 4 : n >= 2 ? 2 : 0; for (let i = 0; i < gN; i++) slots.push({ type: 'guard', col: (COLS - 1) / 2 + (i - (gN - 1) / 2) * 1.7, row: 0 }); // 가디언은 폭 76px라 1.7칸 간격
  const prisms = n >= 3 ? Math.min(8, 2 + (n - 3) * 2) : 0; let pc = 0;
  const snipers = n >= 9 ? (n >= 13 ? 4 : 2) : 0;
  for (const row of n >= 2 ? [1, 2] : [2]) for (let c = 0; c < COLS; c++) {
    let type = 'jelly';
    if (row === 1 && snipers && (c === 0 || c === COLS - 1 || (snipers > 2 && (c === 1 || c === COLS - 2)))) type = 'sniper';
    else if (row === 1 && pc < prisms && (c % 2 === (n & 1) || prisms > 4)) { pc++; type = 'prism'; }
    slots.push({ type, col: c, row });
  }
  const splits = n >= 7 ? Math.min(COLS, 2 + (n - 7)) : 0;
  for (const row of [3, 4]) for (let c = 0; c < COLS; c++) slots.push({ type: row === 4 && c < splits ? (c % 2 ? 'split' : 'split') : 'drone', col: row === 4 && c < splits ? [3, 2, 4, 1, 5, 0, 6][c] : c, row });
  // 스플리터 열 배치가 겹치지 않게 정리
  const used = new Set(); for (const s of slots) { const key = s.row + ':' + s.col; if (used.has(key)) { for (let c = 0; c < COLS; c++) if (!used.has(s.row + ':' + c)) { s.col = c; break; } } used.add(s.row + ':' + s.col); }
  if (G.ev === 'meteor' || G.ev === 'swarm') { const keep = slots.filter(s => s.row === (G.ev === 'swarm' ? 1 : 3) || (G.ev === 'meteor' && n >= 12 && s.row === 4)); slots.length = 0; slots.push(...keep); }
  // 7열 보정(감독관 12/12, 난이도·점수 옛 그대로): 옛 8열 편대를 종류만 '유령 표'로 만들어, 줄마다 옛 8기의 체력 합·점수 합·편대장을 그대로 옮긴다.
  //  · 묶음 = 줄 단위(가디언 줄 + 7기 줄) → 편대장 수가 옛(8기 묶음)과 같고, 편대장 종류도 옛 그 줄의 편대장과 같다
  //  · 빠진 1기의 체력은 가운데부터 1씩 나눠 얹는다(hpB, 줄 합계 = 옛 8기 합계). 필살기는 얹은 만큼 더 깎아(novaHit) 옛처럼 한 방에 정리된다
  //  · 가운데 기 격추는 2기로 센다(k2) → 콤보 배율·필살기 충전(60기)이 옛과 같은 속도
  //  · 빠진 1기의 점수(단계 배수까지 곱해 10점 단위)는 7기에 10점 단위로 고르게, 나머지는 가운데 기에(xs, 줄 합계 = 옛 8기 합계)
  const hpOf = ty => TYPES[ty].hp + (ty !== 'drone' && ty !== 'jelly' ? D.hpUp : D.hpAll), ptOf = (ty, ld) => Math.round(TYPES[ty].pts * (ld ? 3 : 1) * D.mult / 10) * 10;
  let ghost = []; for (let i = 0; i < gN; i++) ghost.push({ type: 'guard', row: 0 });
  { let gp = 0; for (const row of n >= 2 ? [1, 2] : [2]) for (let c = 0; c < 8; c++) { let type = 'jelly';
      if (row === 1 && snipers && (c === 0 || c === 7 || (snipers > 2 && (c === 1 || c === 6)))) type = 'sniper'; else if (row === 1 && gp < prisms && (c % 2 === (n & 1) || prisms > 4)) { gp++; type = 'prism'; }
      ghost.push({ type, row }); }
    const gs = n >= 7 ? Math.min(8, 2 + (n - 7)) : 0; for (const row of [3, 4]) for (let c = 0; c < 8; c++) ghost.push({ type: row === 4 && c < gs ? 'split' : 'drone', row });
    if (G.ev === 'meteor' || G.ev === 'swarm') ghost = ghost.filter(s => s.row === (G.ev === 'swarm' ? 1 : 3) || (G.ev === 'meteor' && n >= 12 && s.row === 4));
    ghost.forEach((s, i) => { s.ld = n >= 3 && i % 8 === 0 && s.type !== 'sniper'; }); } // 옛 묶음(8기)의 첫 기 = 편대장
  const groups = [];
  for (const row of [0, 1, 2, 3, 4]) { const rs = slots.filter(s => s.row === row); if (!rs.length) continue; groups.push(rs);
    const os = ghost.filter(s => s.row === row), ol = os.find(s => s.ld), ld = ol && rs.find(s => s.type === ol.type); if (ld) ld.ld = 1;
    let eh = os.reduce((a, s) => a + hpOf(s.type), 0) - rs.reduce((a, s) => a + hpOf(s.type), 0), ep = os.reduce((a, s) => a + ptOf(s.type, s.ld), 0) - rs.reduce((a, s) => a + ptOf(s.type, s.ld), 0);
    const mid = rs.slice().sort((a, b) => Math.abs(a.col - (COLS - 1) / 2) - Math.abs(b.col - (COLS - 1) / 2)); // 가운데부터
    for (let i = 0; eh > 0; i++, eh--) { const s = mid[i % mid.length]; s.hpB = (s.hpB || 0) + 1; }
    if (ep > 0) { const each = Math.floor(ep / rs.length / 10) * 10; for (const s of rs) s.xs = each; mid[0].xs += ep - each * rs.length; }
    if (os.length > rs.length) { mid[0].k2 = 1; const cs = a => a.filter(s => s.type === 'split').length; if (cs(os) > cs(rs)) (rs.find(s => s.type === 'split' && s === mid[0]) || mid.find(s => s.type === 'split')).sp2 = 1; } // sp2: 빠진 기가 스플리터면 미니 4기로 갈라짐(옛 2기×2). k2: 가운데 기는 격추 2기로 센다(콤보·필살기 충전·격추 수가 옛 8기 줄과 같은 속도)
  }
  // 아이템 운반: P 1개 + 무기(L/M) 1개(2단계~), S(3단계~), B(2단계~), O(4단계~ 짝수 단계)
  const carry = ['P']; if (n >= 2) carry.push(R() < .5 ? 'L' : 'M'); else carry.push('P'); if (n >= 2 && n % 2 === 0) carry.push('B'); if (n >= 3 && n % 2) carry.push('S'); if (n >= 4 && n % 2 === 0) carry.push('O');
  for (const k of carry) { for (let tries = 0; tries < 10; tries++) { const s = slots[Math.floor(R() * slots.length)]; if (!s.cap) { s.cap = k; break; } } }
  // 줄 단위 묶음으로 입장
  let t = 1.6; const nT = n <= 2 ? 2 : n <= 5 ? 5 : ENTRY.length;
  groups.forEach((g, gi) => {
    const tpl = Math.floor(R() * nT), m = gi % 2 ? -1 : 1, dual = n >= 2 && R() < .5;
    g.forEach((s, i) => {
      const mm = dual ? (i % 2 ? -m : m) : m, k = dual ? i >> 1 : i;
      const lead = s.ld ? 1 : 0;
      const fire = lead ? .25 : n >= 2 && R() < D.enterFire * (s.row ? 8 / 7 : 1) * (G.ev === 'rush' ? n >= 9 ? 1.4 : n < 6 ? .6 : 1 : 1) ? .12 + R() * .28 : -1; // ×8/7: 줄마다 1기 빠진 만큼 들어오며 쏘는 탄 수를 옛과 같게
      G.q.push({ t: t + k * .15, e: { ...s, hp: TYPES[s.type].hp + (s.type !== 'drone' && s.type !== 'jelly' ? D.hpUp : D.hpAll) + (s.hpB || 0) + (lead ? 2 + Math.floor(n / 8) : 0), lead, rush: G.ev === 'rush' ? 1 : 0, st: 'enter', path: ENTRY[tpl](mm), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire, hitT: 0, ph: R() * TAU, snT: 2 + R() * 3 } });
    });
    t += dual ? 1.3 + (g.length >> 1) * .15 : 1.4 + g.length * .15;
  });
  if (n >= 6 && G.ev !== 'meteor') { // 지원 편대: 자리 잡지 않고 돌진(12/12)
    for (let w = 0; w < (n >= 16 ? 2 : 1); w++) {
      t += 2.4; const tpl = Math.floor(R() * ENTRY.length), m = R() < .5 ? -1 : 1, type = n >= 12 && w ? 'split' : R() < .5 ? 'drone' : 'jelly';
      for (let i = 0; i < 8; i++) G.q.push({ t: t + (i >> 1) * .15, e: { type, col: i, row: 3, hp: TYPES[type].hp + D.hpAll + (i === 0 ? 2 : 0), lead: i === 0 ? 1 : 0, rush: 1, st: 'enter', path: ENTRY[tpl](i % 2 ? -m : m), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: i === 0 ? .2 : R() < D.enterFire ? .12 + R() * .25 : -1, hitT: 0, ph: R() * TAU, snT: 9 } });
    }
  }
  G.q.sort((a, b) => a.t - b.t);
}
function slotPos(e) {
  const br = 1 + .025 * Math.sin(G.t * 1.3), sway = Math.sin(G.t * .55) * 12, dc = e.col - (COLS - 1) / 2;
  let dy = 0; const L = G.layout;
  if (L === 'v') dy = Math.abs(dc) * 7; else if (L === 'arc') dy = -dc * dc * 2 + 24; else if (L === 'wave') dy = Math.sin(e.col * .9 + G.t * 1.6) * 9;
  return [W / 2 + dc * SPX * br + sway, TOP - (e.row ? 0 : 4) + e.row * SPY * (1 + .03 * Math.sin(G.t * 1.3)) + dy + Math.sin(G.t * TAU / 1.6 + e.row * .4) * 3]; // r4: 흔들림 ±12 + 줄마다 위상 0.4 어긋난 세로 bob ±3(1.6초)
}
function aimShot(sx, sy, spd, spread, alt) {
  const a = Math.atan2(G.py - sy, G.px - sx) + (spread || 0);
  G.eb.push({ x: sx, y: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, alt });
}
function ring(sx, sy, k, spd, off) { for (let i = 0; i < k; i++) { const a = i / k * TAU + (off || 0); G.eb.push({ x: sx, y: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd }); } }
function startDive(e, tx0, delay) {
  const R = G.R, D = G.D, n = G.stage, m = e.x < W / 2 ? -1 : 1, tx = tx0 !== undefined ? tx0 : clamp(G.px + (R() - .5) * 70, 30, W - 30);
  const p0 = [e.x, e.y], b = [e.x + m * 55, e.y + 60];
  const hop = [p0, [e.x + m * 40, e.y - 50], [e.x + m * 85, e.y + 5], b];
  let segs, kind = 'std';
  if (e.type === 'split' || e.type === 'mini') { // 자폭 돌진: 짧게 떠올랐다가 내 위치로 직진
    const ax = clamp(G.px, 20, W - 20), dx = ax - e.x, dy = G.py - e.y, k = (H + 60 - e.y) / Math.max(40, dy);
    segs = [[p0, [e.x, e.y - 30], [e.x + dx * .2, e.y], [e.x + dx * .4, e.y + dy * .4]], [[e.x + dx * .4, e.y + dy * .4], [e.x + dx * .7, e.y + dy * .7], [e.x + dx * k * .9, e.y + dy * k * .9], [e.x + dx * k, H + 50]]];
    kind = 'kami';
  } else if (e.type === 'guard' && n >= 6) { // 호버 사격: 화면 중간에 멈춰 원형탄
    segs = [hop, [b, [b[0] - m * 20, b[1] + 120], [tx, H * .45 - 60], [tx, H * .45]]]; kind = 'hover';
  } else if (e.type === 'prism' && n >= 4) { // 바닥 튕기기
    segs = [hop, [b, [b[0] - m * 20, b[1] + 160], [tx, H * .78], [tx - m * 30, H * .72]], [[tx - m * 30, H * .72], [tx - m * 80, H * .55], [tx - m * 60, 120], [tx - m * 40, -40]]];
  } else if (e.type === 'jelly' && n >= 8) { // 루프 비행
    const cy = H * .42;
    segs = [hop, [b, [b[0], b[1] + 100], [tx, cy - 80], [tx, cy]], [[tx, cy], [tx, cy + 55], [tx + m * 70, cy + 55], [tx + m * 70, cy]], [[tx + m * 70, cy], [tx + m * 70, cy - 55], [tx, cy - 55], [tx, cy]], [[tx, cy], [tx, cy + 120], [tx - m * 40, H * .8], [tx - m * 60, H + 40]]];
  } else segs = [hop, [b, [b[0] - m * 25, b[1] + 180], [tx, H * .6], [clamp(tx + (R() - .5) * 140, 10, W - 10), H + 40]]];
  e.path = mkPath(segs); e.d = -(delay || 0); e.pi = 0; e.st = 'dive'; e.kind = kind; e.spd = D.dive * (e.type === 'drone' ? 1.05 : kind === 'kami' ? 1.35 : 1);
  const shots = kind === 'kami' ? 0 : n === 1 ? (R() < .35 ? 1 : 0) : n < 4 ? 1 : n < 7 ? 1 + (R() < .5 ? 1 : 0) : 2 + (R() < (n > 10 ? .7 : .4) ? 1 : 0) + D.extraShots + (n >= 8 ? 1 : 0);
  e.shots = []; for (let i = 0; i < shots; i++) e.shots.push((.25 + R() * .3 + i * .08) * e.path.len);
}
function addScore(p) {
  G.score += p;
  if (G.score >= G.nextLife) { G.nextLife = G.nextLife < 250000 ? 250000 : G.nextLife < 500000 ? 500000 : G.nextLife + 500000; if (G.lives < 5) { G.lives++; SFX.life(); G.texts.push({ x: W / 2, y: H * .45, t: 0, s: '1UP!', col: C.gr, big: 1 }); } }
}
// 같은 숫자가 0.2초 안 가까운 자리에 또 뜨면 새로 띄우지 않고 기존 것을 다시 튀게(겹쳐 두 번 보임 방지)
// r4: 연쇄 격추 점수는 0.3초 안 가까운 것끼리 위로 18px씩 쌓고, 3개가 넘으면 가장 최근 것에 합계로 합침
function popText(o) {
  const rot = lay.rot, nx = rot ? 34 : 56, ny = rot ? 56 : 34; // 눕힌 판: 글씨가 화면 가로(판 세로)로 놓이므로 가까움 기준과 쌓는 방향을 바꿈
  if (o.v === undefined) { for (const t of G.texts) if (t.s === o.s && t.t < .2 && Math.abs(t.x - o.x) < (rot ? 40 : 60) && Math.abs(t.y - o.y) < (rot ? 60 : 40)) { t.t = 0; return; } }
  o.y0 = o.y; o.x0 = o.x; let near = 0, last = null;
  for (const t of G.texts) if (t.y0 !== undefined && t.t < .3 && Math.abs((rot ? t.x0 : t.x) - o.x) < nx && Math.abs(t.y0 - o.y) < ny) { near++; if (t.v !== undefined && !t.k && (!last || t.t < last.t)) last = t; }
  if (near >= 3 && last && o.v !== undefined && !o.k) { last.v += o.v; last.s = String(last.v); last.t = 0; return; }
  if (rot) o.x -= 18 * near; else o.y -= 18 * near; G.texts.push(o);
}
function kill(e, quiet) {
  const T = TYPES[e.type], diving = e.st === 'dive' || e.st === 'hover', base = T.pts * (diving && !quiet ? 2 : 1) * (e.lead ? 3 : 1);
  // 콤보: 1.6초 안에 다음 격추 → 8기마다 배율 +0.5 (최대 ×4). 맞으면 끊김
  G.combo = (G.comboT > 0 ? G.combo : 0) + (e.k2 ? 2 : 1); G.comboT = 1.6; G.cmul = Math.min(4, 1 + Math.floor(G.combo / 8) * .5);
  const pts = Math.round(base * G.D.mult * G.cmul / 10) * 10 + (e.xs ? Math.round(e.xs * (diving && !quiet ? 2 : 1) * G.cmul / 10) * 10 : 0); addScore(pts); // xs = 7열 보정 몫(빠진 1기 점수)
  if (e.bonus && G.bon) G.bon.hit++;
  if (!quiet && (diving || e.lead || e.bonus || e.type === 'guard' || e.type === 'sniper' || e.type === 'rock')) popText({ x: e.x, y: e.y, t: 0, s: (e.lead ? '편대장 ' : '') + pts, v: pts, col: e.lead ? '#ffd23a' : C.ye, k: e.lead ? 1 : 0, lb: e.lead ? 1 : 0 });
  const big = e.type === 'guard' || e.type === 'elite' || e.lead || e.type === 'rock';
  boom(e.x, e.y, T.col, e.type === 'elite' ? 60 : big ? 26 : 16, big ? 1 : 0); if (!quiet) SFX.kill(G.combo); G.kills += e.k2 ? 2 : 1;
  if (!quiet) { G.shake = Math.max(G.shake, e.type === 'elite' ? .6 : big ? .25 : .1); if (G.t - (G.lastHs || 0) > .18) { G.lastHs = G.t; G.hs = Math.max(G.hs, big ? .06 : .025); } }
  if (e.type === 'rock') for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .9 + (G.R() - .5) * .3, v = 70 + G.R() * 50; G.en.push({ type: 'pebble', hp: 1, st: 'rock', x: e.x, y: e.y, vx: Math.cos(a) * v + e.vx * .5, vy: Math.abs(Math.sin(a)) * v * .4 + e.vy * .8, spin: (G.R() - .5) * 6, v: i % 3, rot: 0, hitT: 0, col: 0, row: 0 }); }
  if (e.type === 'elite') { G.hs = .09; G.flash = .18; SFX.big(); G.texts.push({ x: W / 2, y: H * .35, t: 0, s: '정예 호위함 격추!', col: C.ye, k: 1, big: 1 }); gemize(); G.caps.push({ x: e.x, y: e.y, k: G.pods < 2 ? 'O' : 'P', t: 0 }, { x: e.x + 18, y: e.y, k: 'S', t: .5 }); }
  if (e.cap) { const k = e.cap, full = (k === 'P' && G.power >= 4) || (k === 'O' && G.pods >= 2) || (k === 'B' && G.bombs >= 3) || (k === 'S' && G.shield); // 이미 꽉 찼으면 캡슐 대신 별 보석(화면 덜 어수선)
    if (full) for (let i = 0; i < 6; i++) G.gems.push({ x: e.x + (i - 2.5) * 6, y: e.y, t: 0 }); else G.caps.push({ x: e.x, y: e.y, k, t: 0 }); }
  if (e.type === 'split' && e.y > 0) for (const s of e.sp2 ? [-1, 1, -2.4, 2.4] : [-1, 1]) { const m = { type: 'mini', hp: 1, col: 0, row: 0, st: 'dive', x: e.x + s * 8, y: e.y, rot: 0, hitT: 0, ph: 0, oneShot: true }; G.en.push(m); startDive(m, clamp(G.px + s * 40, 20, W - 20)); }
  e.dead = true;
  if ((G.charge += e.k2 ? 2 : 1) >= 60) { G.charge -= 60; if (G.bombs < 3) { G.bombs++; SFX.charge(); G.texts.push({ x: G.px, y: G.py - 30, t: 0, s: '필살기 +1', col: C.or, k: 1 }); } }
}
/* 입자 상한: 많아져도 프레임이 떨어지지 않게 한곳에서 막음 */
let PMAX = 420, FT = 1 / 60; // 프레임이 느려지면(평균 22ms↑) 입자 상한을 절반으로 자동 낮춤
function pp(p) { if (G.parts.length < PMAX) G.parts.push(p); }
function sparks(px, py, vx, vy) { // 맞음 불꽃 4~6개
  if (G.parts.length > PMAX - 80) return; const n = 4 + (Math.random() * 3 | 0), a0 = Math.atan2(-vy, -vx);
  for (let i = 0; i < n; i++) { const a = a0 + (Math.random() - .5) * 2.2, v = 90 + Math.random() * 160; pp({ sh: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .12 + Math.random() * .1, k: i % 2 ? 'ye' : 'wh' }); }
}
function boom(px, py, col, n, big) {
  const z = n >= 50 ? 2 : big ? 1.45 : n <= 8 ? .6 : 1; // 크기: 졸개 1(지름 약 90px) · 큰 적 1.45 · 정예 2 · 작은 잔폭발 .6
  // 1) 흰 번쩍 80ms 2) 큰 불덩이 + 둘레 작은 불덩이 3개 3) 주변이 밝아짐(lighter r80 α.25) 4) 충격파 고리
  G.parts.push({ fl: 1, x: px, y: py, l: 0, m: .08, r: 34 * z });
  pp({ fb: 1, x: px, y: py, vx: 0, vy: 0, l: 0, m: .42 + z * .1, r: 32 * z });
  if (z >= 1) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = 10 + Math.random() * 10; pp({ fb: 1, x: px + Math.cos(a) * d * z, y: py + Math.sin(a) * d * z, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, l: -.03 * i, m: .34 + Math.random() * .12, r: (13 + Math.random() * 6) * z }); }
  pp({ gl: 1, x: px, y: py, vx: 0, vy: 0, l: 0, m: .3 + z * .08, r: 80 * Math.min(1.4, z), k: col });
  pp({ ring: 1, x: px, y: py, l: 0, m: .3 + z * .1, k: col, rr: 38 + z * 22 });
  if (z >= 1.4) pp({ ring: 1, x: px, y: py, l: -.06, m: .5, k: 'wh', rr: 50 * z });
  // 5) 빛 입자(색) 6) 파편 선 7) 회전하는 금속 파편 12개 이상(중력 약간) 8) 연기 0.6~0.8초
  for (let i = 0; i < n * .5; i++) { const a = Math.random() * TAU, v = 40 + Math.random() * 170 * Math.min(1.5, z); pp({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .35 + Math.random() * .4, k: Math.random() < .3 ? 'wh' : col, sz: .6 + Math.random() * .9 }); }
  for (let i = 0; i < (z >= 1.4 ? 8 : 5); i++) { const a = Math.random() * TAU, v = 240 + Math.random() * 330; pp({ sh: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .25 + Math.random() * .2, k: Math.random() < .5 ? 'ye' : col }); }
  if (z >= 1) for (let i = 0, k = Math.round(12 + (z - 1) * 10); i < k; i++) { const a = Math.random() * TAU, v = 70 + Math.random() * 210 * Math.min(1.4, z); pp({ db: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: 0, m: .55 + Math.random() * .45, k: i % 3 ? col : 'wh', rot: Math.random() * TAU, vr: (Math.random() - .5) * 18, sz: .9 + Math.random() * .9 * z }); }
  for (let i = 0; i < (z >= 1 ? 5 : 2); i++) { const a = Math.random() * TAU, v = 14 + Math.random() * 30; pp({ sm: 1, x: px + Math.cos(a) * 8 * z, y: py + Math.sin(a) * 8 * z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: -.05, m: .6 + Math.random() * .2, r: (13 + Math.random() * 8) * z }); }
}
// 정예·모선 격추 때 남은 적탄이 별 보석으로 바뀌어 나에게 빨려 옴(보는 맛 + 점수)
function gemize() { for (const b of G.eb) if (G.gems.length < 160) G.gems.push({ x: b.x, y: b.y, t: 0 }); G.eb = []; G.beams = []; }
function hitPlayer() {
  if (G.inv > 0 || G.dead > 0 || G.god) return;
  if (G.shield) { G.shield = false; G.inv = 1; SFX.shield(); G.parts.push({ ring: 1, x: G.px, y: G.py, l: 0, m: .4, k: 'cy' }); return; }
  boom(G.px, G.py, 'cy', 40, 1); boom(G.px, G.py, 'or', 20); SFX.die(); G.shake = .5; G.combo = 0; G.comboT = 0; G.cmul = 1; G.hs = .12; G.lives--; G.miss++; G.dead = 1.8; G.power = Math.max(1, G.power - 1); G.pods = 0; G.eb = []; G.beams = [];
  G.texts = G.texts.filter(t => t.t > .05 || Math.abs(t.x - G.px) > 60 || Math.abs(t.y - G.py) > 50); // 사망 순간: 부딪힌 적의 점수 팝은 숨김(폭발 위에 숫자가 겹치지 않게)
  if (G.lives <= 0) { G.slowT = .8; G.ldT = 0; } // 마지막 사망: 0.8초 느린 화면 + 붉은 비네트 + 큰 '격추!'(1.2초 유지, draw의 lastDeath)
}
/* 필살기 연출(디자인 스킨별 겉모습만 다름. 위력·범위·시간은 모두 같음 — novaHit 한 곳) */
function drawNova(x, nv, f, des) {
  const cx = nv.x, cy = nv.y, a = 1 - f; x.save(); x.globalAlpha = a;
  if (des === 'cat') { // 냥냥: 퍼져 나가는 분홍 발자국 + 하트
    for (let ring = 0; ring < 2; ring++) {
      const r = 30 + f * (620 - ring * 160), n = 12 + ring * 4;
      for (let i = 0; i < n; i++) {
        const an = i / n * TAU + f * 1.5 * (ring ? -1 : 1), px = cx + Math.cos(an) * r, py = cy + Math.sin(an) * r;
        x.save(); x.translate(px, py); x.rotate(an + Math.PI / 2); x.fillStyle = ring ? '#ffd1e6' : '#ff7eb6'; x.shadowColor = '#ff7eb6'; x.shadowBlur = 8;
        x.beginPath(); x.ellipse(0, 3, 6, 5, 0, 0, TAU); x.fill(); for (const [tx, ty] of [[-6, -4], [-2, -8], [2, -8], [6, -4]]) { x.beginPath(); x.arc(tx, ty, 2.2, 0, TAU); x.fill(); }
        x.restore();
      }
    }
    const hs = 14 + f * 60; x.fillStyle = '#ff5fa2'; x.beginPath(); x.moveTo(cx, cy + hs * .9); x.bezierCurveTo(cx - hs * 1.4, cy - hs * .1, cx - hs * .6, cy - hs, cx, cy - hs * .35); x.bezierCurveTo(cx + hs * .6, cy - hs, cx + hs * 1.4, cy - hs * .1, cx, cy + hs * .9); x.fill();
  } else if (des === 'ufo') { // UFO: 소용돌이 블랙홀이 커졌다가 빨려 들어감
    const R = 40 + Math.sin(Math.min(1, f * 1.4) * Math.PI) * 260, rot = f * 9;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#000'); g.addColorStop(.35, '#05021a'); g.addColorStop(.7, '#3b1d8f88'); g.addColorStop(1, '#22d3ee00');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    x.lineWidth = 3; for (let k = 0; k < 4; k++) { x.strokeStyle = k % 2 ? C.cy : '#b06bff'; x.shadowColor = x.strokeStyle; x.shadowBlur = 10; x.beginPath();
      for (let t = 0; t < 1; t += .04) { const an = rot + k * TAU / 4 + t * 4.2, rr = R * (1 - t) + 6; t ? x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr) : x.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.stroke(); }
    x.shadowBlur = 0; x.strokeStyle = C.cy; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 20 + f * 700, 0, TAU); x.stroke();
  } else if (des === 'dragon') { // 드래곤: 화면을 왼쪽→오른쪽으로 쓸고 지나가는 불길
    const sweep = -Math.PI * .92 + Math.min(1, f * 1.25) * Math.PI * .84, len = 900;
    for (let k = 0; k < 3; k++) {
      const w = .32 - k * .09, g = x.createRadialGradient(cx, cy, 0, cx, cy, len * (1 - k * .2));
      g.addColorStop(0, '#fff6c0'); g.addColorStop(.25, k ? '#ffd23f' : '#ff8a3d'); g.addColorStop(1, '#ff3d1f00');
      x.fillStyle = g; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, len * (1 - k * .2), sweep - w, sweep + w); x.closePath(); x.fill();
    }
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const d = 40 + ((i * 53 + f * 900) % 700), an = sweep + Math.sin(i * 7.3) * .28; x.fillStyle = i % 3 ? C.or : C.ye; x.beginPath(); x.arc(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 4 + (i % 4) * 2, 0, TAU); x.fill(); }
  } else if (des === 'aurora') { // 오로라 세라프: 무지개 날개가 화면 양옆으로 활짝 + 무지개 고리
    const h0 = (f * 360) | 0;
    for (let k = 0; k < 6; k++) { x.strokeStyle = `hsl(${(h0 + k * 55) % 360},100%,65%)`; x.lineWidth = 6 * a + 2; x.shadowColor = x.strokeStyle; x.shadowBlur = 12; x.beginPath(); x.arc(cx, cy, 20 + f * (700 - k * 70), 0, TAU); x.stroke(); }
    x.shadowBlur = 0; const sp = 60 + f * 520;
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      x.fillStyle = `hsla(${(h0 + 120 * k) % 360},100%,62%,.35)`; x.beginPath(); x.moveTo(cx, cy - 10);
      x.quadraticCurveTo(cx + sd * sp * .6, cy - sp * (.7 - k * .15), cx + sd * sp, cy - 20 + k * 30); x.quadraticCurveTo(cx + sd * sp * .5, cy + 40 + k * 20, cx, cy + 10); x.closePath(); x.fill();
    }
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const an = i * 2.4, d = f * (200 + (i * 37) % 500); x.fillStyle = `hsl(${(h0 + i * 25) % 360},100%,70%)`; x.fillRect(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 3, 3); }
  } else { // 기본 노바 버스트: 색 충격파 고리 2겹(빛 번짐) + 중심 불빛
    x.globalCompositeOperation = 'lighter'; const e = 1 - Math.pow(1 - f, 2.2);
    for (const [r, col, lw] of [[20 + e * 720, C.or, 16], [10 + e * 520, C.cy, 9]]) { x.strokeStyle = col; x.lineWidth = lw * a + 2; x.shadowColor = col; x.shadowBlur = 18; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 2.5 * a; x.shadowBlur = 0; x.stroke(); }
    spr(x, SP.dot.ye, cx, cy, 0, 4 + f * 10, a * .8);
  }
  x.restore();
}
// 필살기 '노바 버스트': 화면의 적탄 삭제 + 모든 적 큰 피해 + 보스 체력 8%
function bomb() {
  if (!G || G.mode !== 'play' || paused || G.cd > 0 || G.dead > 0 || G.bombs <= 0 || G.nova) return;
  G.bombs--; G.nova = { x: G.px, y: G.py, t: 0 }; G.inv = Math.max(G.inv, 1.4); G.flash = .12; G.shake = .4;
  for (const b of G.eb) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 90; pp({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .4 + Math.random() * .4, k: i ? 'ye' : 'wh', sz: .3 + Math.random() * .3 }); } // 적탄 → 별가루
  G.eb = []; G.beams = []; SFX.nova();
}
function novaHit() {
  for (const e of G.en) if (!e.dead && e.y > -5) { e.hp -= 4 + (e.hpB || 0); if (e.hp <= 0) kill(e, true); else e.hitT = .2; }
  const B = G.boss; if (B && !B.enter && B.hp > 0) { B.hp -= Math.ceil(B.max * .08); B.hitT = .3; if (B.hp <= 0) bossDown(); }
}
function nearest(px, py) {
  let best = null, bd = 1e9; for (const e of G.en) { if (e.dead || e.y < 0) continue; const d = (e.x - px) ** 2 + (e.y - py) ** 2; if (d < bd) { bd = d; best = e; } }
  const B = G.boss; if (B && !B.enter && B.hp > 0) { const d = (B.x - px) ** 2 + (B.y - py) ** 2; if (d < bd || !best) best = B; }
  return best;
}
// 기본포 줄 배치: c = 가운데(평행) [x, 피해×10], o = 바깥 부채꼴 [x, 각도°, 피해×10]
// 감독관 12/12: 화력은 옛(main ed7e977)과 똑같이 — 줄 수·각도·피해 모두 옛 값. 한 번 총 피해 10·20·30·60.
// 3단계 = 정면 1줄 + ±8°(0.14rad) 2줄, 4단계 = 정면 2줄 + ±9.2°(0.16rad) 2줄 + ±18.3°(0.32rad) 2줄, 모든 줄 피해 1.
const BASIC = [null,
  { c: [[0, 10]], o: [] },
  { c: [[-6, 10], [6, 10]], o: [] },
  { c: [[0, 10]], o: [[-6, -8.02, 10], [6, 8.02, 10]] },
  { c: [[-5, 10], [5, 10]], o: [[-8, -9.17, 10], [8, 9.17, 10], [-10, -18.33, 10], [10, 18.33, 10]] },
];
const hurt = (o, d) => { o.hp = Math.round((o.hp - d) * 10) / 10; }; // 10배 정수로 반올림해서 뺌
function fire() {
  const p = G.power, y = G.py - 14, w = G.wpn;
  const add = (dx, a, k, S, dmg, side) => { G.pb.push({ x: G.px + dx, y: y - 6, vx: Math.sin(a) * S, vy: -Math.cos(a) * S, k, dmg: dmg || 1, side, hitList: k === 'L' ? [] : null }); G.shots++; };
  if (w === 'L') { // 레이저: 관통, 빠름
    const S = 900; if (p === 1) add(0, 0, 'L', S); else if (p === 2) { add(-5, 0, 'L', S); add(5, 0, 'L', S); } else if (p === 3) { add(0, 0, 'L', S); add(-9, -.05, 'L', S); add(9, .05, 'L', S); } else { add(-4, 0, 'L', S); add(4, 0, 'L', S); add(-11, -.09, 'L', S); add(11, .09, 'L', S); }
  } else if (w === 'M') { // 유도 미사일 + 기본탄
    add(0, 0, 'P', 640);
    G.mT = (G.mT || 0) + 1; if (G.mT % 2 === 0) { const k = p >= 3 ? 4 : 2; for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1, a = s * (.5 + (i >> 1) * .35); G.pb.push({ x: G.px + s * 8, y: G.py, vx: Math.sin(a) * 260, vy: -Math.cos(a) * 260, k: 'M', dmg: 2, tt: 0 }); G.shots++; } }
    if (p >= 2) { add(-8, -.1, 'P', 640); add(8, .1, 'P', 640); }
  } else { // 기본포: 줄 수·각도·피해는 옛(main ed7e977)과 같다(BASIC 표). 피해는 10배 정수(d10)로 적어 두고 맞힐 때 반올림.
    const S = 640, P = BASIC[p] || BASIC[1];
    for (const [dx, d10] of P.c) add(dx, 0, 'P', S, d10 / 10); // 가운데: 평행
    for (const [dx, deg, d10] of P.o) add(dx, deg * Math.PI / 180, 'P', S, d10 / 10, 1); // 바깥 부채꼴
  }
  G.mf = .045;
  for (let i = 0; i < G.pods; i++) { const [qx, qy] = G.podPos[i]; G.pb.push({ x: qx, y: qy - 8, vx: 0, vy: -620, k: 'P', dmg: 1 }); G.shots++; }
  SFX.shot(w);
}
function takeCap(c) {
  const k = c.k; let txt = '';
  if (k === 'P') { if (G.power < 4) { G.power++; txt = 'POWER UP'; } else { addScore(1000); txt = '1000'; } SFX.power(); }
  else if (k === 'L' || k === 'M') { if (G.wpn === k) { if (G.power < 4) G.power++; else addScore(1000); } G.wpn = k; txt = k === 'L' ? 'LASER' : 'MISSILE'; SFX.power(); }
  else if (k === 'S') { G.shield = true; SFX.shield(); txt = 'SHIELD'; }
  else if (k === 'B') { if (G.bombs < 3) G.bombs++; else addScore(1000); SFX.charge(); txt = 'BOMB +1'; }
  else if (k === 'O') { if (G.pods < 2) { G.pods++; G.podPos[G.pods - 1] = [G.px, G.py]; } else addScore(1000); SFX.power(); txt = 'OPTION'; }
  popText({ x: c.x, y: c.y, t: 0, s: txt, col: CAPS[k][0] });
}
function update(dt) {
  if (G.ldT !== undefined) G.ldT += dt; // 마지막 사망 뒤 실제 시간
  if (G.slowT > 0) { G.slowT -= dt; dt *= .5; } // 마지막 사망 느린 화면(0.5배)
  if (G.hs > 0) { G.hs -= dt; stepFx(dt * .15); return; } // 큰 격추 때 아주 짧게 멈칫
  G.t += dt; G.st += dt; const D = G.D;
  if (G.mode !== 'play') { stepFx(dt); return; }
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { if (G.combo >= 8) G.comboEnd = { n: G.combo, t: 1.1 }; G.combo = 0; G.cmul = 1; } }
  if (G.comboEnd) { G.comboEnd.t -= dt; if (G.comboEnd.t <= 0 || G.combo >= 3) G.comboEnd = null; }
  for (const g of G.gems) { g.t += dt; if (g.t > .35) { const dx = G.px - g.x, dy = G.py - g.y, d = Math.hypot(dx, dy) || 1, v = 380 + g.t * 600; g.x += dx / d * Math.min(d, v * dt); g.y += dy / d * Math.min(d, v * dt); if (d < 14) { g.dead = 1; addScore(10 * G.stage); SFX.gem(); } } else g.y -= 30 * dt; }
  G.gems = G.gems.filter(g => !g.dead);
  if (G.clearT <= 0 && G.dead <= 0) {
    if (G.metLeft > 0 && (G.metT -= dt) <= 0) { // 유성우
      G.metLeft--; G.metT = Math.max(.32, .7 - G.stage * .012) * (.7 + G.R() * .6); const bigR = G.R() < .5, R = G.R;
      G.en.push({ type: bigR ? 'rock' : 'pebble', hp: bigR ? 3 + Math.floor(G.stage / 6) : 1, st: 'rock', x: 24 + R() * (W - 48), y: -24, vx: (R() - .5) * 70, vy: 95 + R() * 80 + G.stage * 2.5, spin: (R() - .5) * 3, v: Math.floor(R() * 3), rot: R() * TAU, hitT: 0, col: 0, row: 0 });
    }
    if (G.eliteT > 0 && (G.eliteT -= dt) <= 0) { // 정예 호위함
      const hp = 26 + G.stage * 2; G.en.push({ type: 'elite', hp, max: hp, st: 'elite', x: W / 2, y: -40, rot: 0, hitT: 0, col: 0, row: 0, ft: 1.6, ph: 0 }); SFX.warn();
      G.texts.push({ x: W / 2, y: H * .3, t: 0, s: '⚠ 정예 호위함', col: C.rd, k: 1, big: 1 });
    }
    if (G.ev === 'sweep' && (G.swT -= dt) <= 0) { G.swT = Math.max(1.8, 3.4 - G.stage * .04); G.beams.push({ x: clamp(G.px, 20, W - 20), y0: 0, w: 18, t: 0, warn: 1.05, dur: .5 }); }
  }
  // 플레이어
  if (G.dead > 0) {
    G.dead -= dt;
    if (G.dead <= 0 && G.lives <= 0 && G.ldT < 1.6) G.dead = 1e-3; // r4: '격추!'(1.2초 유지+0.4초 흐려짐)를 다 보이고 나서 GAME OVER
    if (G.dead <= 0) { if (G.lives <= 0) return gameOver(); G.px = W / 2; G.py = H - 70; G.inv = 2.2; G.bombs = Math.max(G.bombs, 2); if (ptr && !ptr.mouse) { ptr.sx = ptr.tx; ptr.sy = ptr.ty; ptr.px = G.px; ptr.py = G.py; } }
  } else {
    const sp = 260; let mx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), my = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (lay.rot) { const t = mx; mx = my; my = -t; } // 큰 화면(눕힌 판): 화면 오른쪽 = 판 위쪽, 화면 아래 = 판 오른쪽
    if (mx || my) { G.px += mx * sp * dt; G.py += my * sp * dt; if (ptr && ptr.mouse) ptr.active = false; }
    else if (ptr && ptr.mouse && ptr.active) { const dx = ptr.tx - G.px, dy = ptr.ty - G.py, d = Math.hypot(dx, dy), mv = Math.min(d, 620 * dt); if (d > .5) { G.px += dx / d * mv; G.py += dy / d * mv; } }
    else if (ptr && !ptr.mouse) { G.px = ptr.px + (ptr.tx - ptr.sx) * 1.15; G.py = ptr.py + (ptr.ty - ptr.sy) * 1.15; }
    const nx = clamp(G.px, 14, W - 14), ny = clamp(G.py, H * .45, H - (TOUCH ? 64 : 26));
    if (ptr && !ptr.mouse && (nx !== G.px || ny !== G.py)) { ptr.px += nx - G.px; ptr.py += ny - G.py; }
    G.px = nx; G.py = ny;
    G.inv = Math.max(0, G.inv - dt);
    for (let i = 0; i < G.pods; i++) { const tx = G.px + (i ? 26 : -26), ty = G.py + 10, q = G.podPos[i], f = Math.min(1, dt * 9); q[0] += (tx - q[0]) * f; q[1] += (ty - q[1]) * f; }
    G.fireT -= dt; if (G.fireT <= 0 && G.clearT <= 0) { fire(); G.fireT = G.wpn === 'L' ? [0, .15, .14, .13, .13][G.power] : [0, .2, .18, .17, .16][G.power]; }
  }
  // 필살기 파동
  if (G.nova) { const nv = G.nova; nv.t += dt; if (!nv.hit && nv.t > .12) { nv.hit = 1; novaHit(); } if (nv.t > .8) G.nova = null; }
  G.flash = Math.max(0, G.flash - dt);
  if (G.q.length && G.en.length <= 3 && G.q[0].t - G.st > .4) G.st = G.q[0].t - .4; // 빈 화면 없이 다음 무리
  while (G.q.length && G.q[0].t <= G.st) G.en.push(G.q.shift().e);
  // 적
  let diving = 0; const formed = [];
  for (const e of G.en) {
    if (e.dead) continue; const ox = e.x, oy = e.y; e.hitT = Math.max(0, e.hitT - dt);
    if (e.st === 'rock') {
      e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.spin * dt; if (e.y > H + 40 || e.x < -40 || e.x > W + 40) { e.dead = true; continue; }
      if (G.dead <= 0 && e.y > 0 && Math.hypot(e.x - G.px, e.y - G.py) < TYPES[e.type].r * .75 + 6 && G.inv <= 0 && !G.god) { kill(e); hitPlayer(); }
      continue;
    }
    if (e.st === 'elite') { updElite(e, dt); diving++; if (G.dead <= 0 && Math.hypot(e.x - G.px, e.y - G.py) < 24 && G.inv <= 0 && !G.god) hitPlayer(); continue; }
    if (e.st === 'dive' && e.d < 0) { e.d += e.spd * dt; if (e.d < 0) { const p = slotPos(e); e.x = p[0]; e.y = p[1]; diving++; continue; } }
    if (e.st === 'enter' || e.st === 'dive') {
      e.d += (e.st === 'enter' ? D.enter * (e.spdK || 1) : e.spd) * dt; const done = pathAt(e.path, e);
      if (e.type === 'jelly' && e.st === 'dive') e.x += Math.sin(e.d / 26 + e.ph) * 1.4;
      if (e.st === 'enter' && e.fire > 0 && e.d > e.fire * e.path.len && e.y > 0 && e.y < H * .6) { e.fire = -1; if (e.lead) { const k = G.stage >= 12 ? 5 : 3; for (let i = 0; i < k; i++) aimShot(e.x, e.y, D.bullet * .9, (i - (k - 1) / 2) * .2); } else aimShot(e.x, e.y, D.bullet * .85); }
      if (e.st === 'dive') {
        diving++;
        while (e.shots.length && e.d >= e.shots[0]) { e.shots.shift(); if (e.y > 0 && e.y < G.py - 60) { if (e.type === 'guard') for (const s of [-.22, 0, .22]) aimShot(e.x, e.y, D.bullet, s); else if (D.spread) { const k = G.stage >= 20 ? 3 : 2; for (let i = 0; i < k; i++) aimShot(e.x, e.y, D.bullet, (i - (k - 1) / 2) * .2); } else aimShot(e.x, e.y, D.bullet, (G.R() - .5) * .1); } }
      }
      if (done) {
        if (e.oneShot) { e.dead = true; continue; }
        if (e.rush && e.st === 'enter') { startDive(e); e.oneShot = true; continue; } // 돌격 편대: 자리 안 잡고 바로 돌진 후 퇴장
        if (e.st === 'dive' && e.kind === 'hover') { e.st = 'hover'; e.ht = 1.4; e.hf = 0; }
        else { if (e.st === 'dive') { e.x = slotPos(e)[0]; e.y = -30; } e.st = 'join'; }
      }
    } else if (e.st === 'hover') {
      diving++; e.ht -= dt; e.x += Math.sin(G.t * 3) * .4;
      if (!e.hf && e.ht < .8) { e.hf = 1; ring(e.x, e.y, D.ringN, Math.min(230, 110 + G.stage * 4), G.t); }
      if (e.ht <= 0) { const m = e.x < W / 2 ? 1 : -1; e.path = mkPath([[[e.x, e.y], [e.x, e.y + 60], [e.x + m * 90, H * .7], [e.x + m * 120, H + 40]]]); e.d = 0; e.pi = 0; e.st = 'dive'; e.kind = 'std'; e.shots = []; }
    } else if (e.st === 'join') {
      const [sx, sy] = slotPos(e), dx = sx - e.x, dy = sy - e.y, d = Math.hypot(dx, dy), mv = D.enter * dt;
      if (d <= mv + 1) { e.st = 'form'; e.x = sx; e.y = sy; } else { e.x += dx / d * mv; e.y += dy / d * mv; }
    } else {
      const p = slotPos(e); e.x = p[0]; e.y = p[1]; formed.push(e);
      if (e.type === 'sniper' && G.clearT <= 0 && G.dead <= 0) { e.snT -= dt; if (e.snT <= 0) { e.snT = Math.max(1.8, 4 - G.stage * .1) + G.R() * 1.5; e.burst = D.burst; e.bt = .45; } }
    }
    if (e.burst) { e.bt -= dt; if (e.bt <= 0) { e.burst--; e.bt = .12; if (e.y > 0) aimShot(e.x, e.y + 8, D.bullet * 1.25, 0, 1); } }
    const vx = e.x - ox, vy = e.y - oy;
    const tr = e.st === 'form' || e.st === 'hover' ? 0 : (vx || vy) ? Math.atan2(vy, vx) - Math.PI / 2 : e.rot;
    let dr = tr - e.rot; dr = ((dr + Math.PI) % TAU + TAU) % TAU - Math.PI; e.rot += dr * Math.min(1, dt * 10);
    if (!e.bonus && G.dead <= 0 && e.y > 0 && Math.hypot(e.x - G.px, e.y - G.py) < TYPES[e.type].r * .7 + 7) { if (G.inv <= 0 && !G.god) { kill(e); hitPlayer(); } }
  }
  // 급강하 명령
  const qEmpty = !G.q.length;
  if (formed.length && G.dead <= 0 && G.clearT <= 0) {
    G.diveT -= dt * (qEmpty ? 1 : .5);
    const maxD = formed.length + diving <= 4 ? Math.max(D.divers, 3) : D.divers;
    if (G.diveT <= 0 && diving < maxD) {
      const cand = formed.filter(e => e.type !== 'sniper'); const e = cand.length ? cand[Math.floor(G.R() * cand.length)] : null;
      if (e) {
        const tx = clamp(G.px + (G.R() - .5) * 70, 30, W - 30); startDive(e, tx);
        // 6단계부터: 이웃 2기와 편대 돌진
        if (G.stage >= 6 && e.type !== 'guard' && G.R() < (G.stage > 10 ? .65 : .45)) {
          let k = 0; for (const f of formed) if (f !== e && f.st === 'form' && f.row === e.row && Math.abs(f.col - e.col) === 1 && f.type !== 'sniper' && k < 2) { startDive(f, tx + (f.col - e.col) * 30, 40 * ++k); }
        }
      }
      G.diveT = D.diveGap * (.6 + G.R() * .8);
    }
    if (D.formFire) { G.formT += dt * D.formFire * (qEmpty ? 1 : .5); if (G.formT >= 1) { G.formT -= 1; const e = formed[Math.floor(G.R() * formed.length)]; aimShot(e.x, e.y, D.bullet * .8, (G.R() - .5) * .2); } }
  }
  if (G.boss) updBoss(dt);
  // 레이저 경고·발사
  for (const b of G.beams) { b.t += dt; if (b.t > b.warn && b.t < b.warn + b.dur && G.dead <= 0 && Math.abs(G.px - b.x) < b.w / 2 + 4 && G.py > b.y0) hitPlayer(); if (!b.snd && b.t > b.warn) { b.snd = 1; SFX.beam(); } }
  G.beams = G.beams.filter(b => b.t < b.warn + b.dur);
  // 내 총알
  for (const b of G.pb) {
    if (b.k === 'M') { // 유도
      b.tt -= dt; if (b.tt <= 0 || !b.tg || b.tg.dead || b.tg.hp <= 0) { b.tg = nearest(b.x, b.y); b.tt = .15; }
      const sp = Math.min(520, Math.hypot(b.vx, b.vy) + 500 * dt); let a = Math.atan2(b.vy, b.vx);
      if (b.tg) { const ta = Math.atan2(b.tg.y - b.y, b.tg.x - b.x); let da = ((ta - a + Math.PI) % TAU + TAU) % TAU - Math.PI; a += clamp(da, -7 * dt, 7 * dt); }
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -30 || b.y > H + 20 || b.x < -20 || b.x > W + 20) { b.dead = true; continue; }
    for (const e of G.en) {
      if (e.dead || e.y < 4) continue; const r = TYPES[e.type].r;
      if (Math.abs(b.x - e.x) < r + 2 && Math.abs(b.y - e.y) < r + (b.k === 'L' ? 14 : 6)) {
        if (b.hitList) { if (b.hitList.includes(e)) continue; b.hitList.push(e); } else b.dead = true;
        G.hits++; hurt(e, b.dmg); e.hitT = .06; sparks(b.x, e.y + 6, b.vx, b.vy); if (e.hp <= 0) kill(e); else SFX.hit(); if (b.dead) break;
      }
    }
    const B = G.boss;
    if (!b.dead && B && !B.enter && B.hp > 0) {
      const bd = BOSSES[B.kind];
      if (B.kind === 2 && B.orbs) { for (let i = 0; i < B.orbs; i++) { const a = B.spin + i / B.orbs * TAU, ox = B.x + Math.cos(a) * 58, oy = B.y + Math.sin(a) * 58 * .9; if (Math.hypot(b.x - ox, b.y - oy) < 11) { b.dead = true; SFX.block(); break; } } }
      if (!b.dead && Math.abs(b.x - B.x) < bd.w && Math.abs(b.y - B.y) < bd.h) {
        if (b.hitList) { if (b.hitList.includes(B)) continue; b.hitList.push(B); } else b.dead = true;
        G.hits++; hurt(B, b.dmg); B.hitT = .06; sparks(b.x, b.y, b.vx, b.vy); if (B.hp <= 0) bossDown(); else if (Math.random() < .3) SFX.hit();
      }
    }
  }
  G.pb = G.pb.filter(b => !b.dead); G.en = G.en.filter(e => !e.dead);
  // 적 총알
  for (const b of G.eb) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H + 10 || b.y < -30 || b.x < -10 || b.x > W + 10) b.dead = true; else if (G.dead <= 0 && Math.hypot(b.x - G.px, b.y - G.py) < 7) { b.dead = true; hitPlayer(); } }
  G.eb = G.eb.filter(b => !b.dead);
  // 아이템
  for (const c of G.caps) {
    c.t += dt; { const dx = G.px - c.x, dy = G.py - c.y, d = Math.hypot(dx, dy); if (G.dead <= 0 && d < 40) { c.x += dx / d * 260 * dt; c.y += dy / d * 260 * dt; } else { c.y += 85 * dt; c.x += Math.sin(c.t * 3) * 20 * dt; } }
    if (G.dead <= 0 && Math.hypot(c.x - G.px, c.y - G.py) < 22) { c.dead = true; takeCap(c); }
    else if (c.y > H + 20) c.dead = true;
  }
  G.caps = G.caps.filter(c => !c.dead);
  // 클리어
  if (G.clearT > 0) { G.clearT -= dt; if (G.clearT <= 0) startStage(G.stage + 1); }
  else if (!G.q.length && !G.en.length && !G.boss && !G.metLeft && G.eliteT <= 0 && G.st > 1) {
    let bonus = 300 * G.stage + (G.miss ? 0 : 1000 * Math.ceil(G.stage / 2));
    if (G.bon) { const b = G.bon; bonus += b.hit * 100 + (b.hit === b.tot ? 10000 + 1000 * G.stage : 0); if (b.hit >= b.tot * .8) G.caps.push({ x: W / 2, y: H * .3, k: b.hit === b.tot ? 'B' : 'P', t: 0 }); }
    addScore(bonus); G.clearT = 1.8; G.clearBonus = bonus; G.eb = []; G.beams = []; SFX.life();
  }
  stepFx(dt);
}
function updElite(e, dt) {
  e.ph += dt; const n = G.stage, D = G.D;
  const ty = 86 + Math.sin(e.ph * 1.3) * 10; e.y += (ty - e.y) * Math.min(1, dt * 1.6); e.x = W / 2 + Math.sin(e.ph * .75) * 115;
  if (e.y < 40 || G.dead > 0 || G.clearT > 0) return;
  e.ft -= dt; if (e.ft > 0) return;
  e.sh = (e.sh || 0) + 1; e.ft = Math.max(.9, 1.7 - n * .025);
  if (e.sh % 3 === 0) ring(e.x, e.y, 10 + Math.min(8, n >> 2), Math.min(190, 110 + n * 3), e.ph);
  else { const k = n >= 12 ? 5 : 3; for (let i = 0; i < k; i++) aimShot(e.x, e.y + 14, D.bullet * .95, (i - (k - 1) / 2) * .16, 1); }
}
function updBoss(dt) {
  const B = G.boss, n = G.stage, D = G.D, T = B.tier; B.t += dt; B.hitT = Math.max(0, B.hitT - dt);
  if (B.hp <= 0) return;
  B.spin += dt * (B.rage ? 1.6 : .9);
  if (B.enter) { B.y += 130 * dt; if (B.y >= 130) B.enter = false; return; }
  if (!B.rage && B.hp < B.max / 2) { // 2페이즈 변신
    B.rage = true; B.pt = 1.2; G.shake = .4; SFX.warn(); boom(B.x, B.y, 'rd', 30);
    G.texts.push({ x: W / 2, y: H * .4, t: 0, s: '모선 변신! 2페이즈', col: C.rd, k: 1, big: 1 });
    if (B.kind === 2) B.orbs += 2;
  }
  const sp = B.rage ? 1.5 : 1;
  if (B.kind === 0) { B.x = W / 2 + Math.sin(B.t * .6 * sp) * 95; B.y = 130 + Math.sin(B.t * 1.1) * 12; }
  else if (B.kind === 1) { const tx = W / 2 + Math.sin(B.t * .45 * sp) * 70; B.x += (tx - B.x) * Math.min(1, dt * 3); B.y = 110 + Math.sin(B.t * .8) * 8; }
  else { B.x = W / 2 + Math.cos(B.t * .5 * sp) * 80; B.y = 150 + Math.sin(B.t * 1 * sp) * 40; }
  // 나선탄(지속 패턴)
  if (B.spiral > 0) { B.spiral -= dt; B.sT = (B.sT || 0) - dt; if (B.sT <= 0) { B.sT = B.rage ? .07 : .1; const a = B.t * 4.2, s2 = Math.min(190, 120 + n * 2); const arms = B.rage ? 2 + (T > 0 ? 1 : 0) : 1 + (T > 0 ? 1 : 0); for (let i = 0; i < arms; i++) { const aa = a + i / arms * TAU; G.eb.push({ x: B.x, y: B.y, vx: Math.cos(aa) * s2, vy: Math.sin(aa) * s2 }); } } }
  B.pt -= dt; if (B.pt > 0 || G.dead > 0) return;
  B.pt = Math.max(1, 2.2 - n * .04) * (B.rage ? .75 : 1);
  B.ph++;
  if (T >= 1 && B.ph % 4 === 3) { for (const dx of [-60, 0, 60]) G.beams.push({ x: clamp(G.px + dx, 20, W - 20), y0: B.y + 20, w: 16, t: 0, warn: .85 + Math.abs(dx) / 300, dur: .45 }); B.pt += .6; return; } // 2바퀴째부터: 레이저 3줄
  const fan = (k, y0) => { for (let i = 0; i < k; i++) aimShot(B.x, B.y + (y0 || 30), D.bullet, (i - (k - 1) / 2) * .17); };
  const launch = (type, k) => { for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1; const e = { type, hp: TYPES[type].hp, col: 0, row: 0, st: 'dive', x: B.x + s * 40, y: B.y + 10, rot: 0, hitT: 0, ph: 0, oneShot: true }; G.en.push(e); startDive(e, clamp(G.px + s * (20 + i * 15), 20, W - 20), i * 30); } };
  if (B.kind === 0) { // 마더 헥스: 부채꼴 → 원형 → 드론 출격 (+2페이즈 나선)
    const p = B.ph % (B.rage ? 4 : 3);
    if (p === 0) fan((n >= 10 ? 7 : 5) + T * 2);
    else if (p === 1) ring(B.x, B.y, 14 + Math.floor(n / 5) * 2, Math.min(200, 115 + n * 3), B.t);
    else if (p === 2) launch('drone', 2 + (B.rage ? 2 : 0));
    else { B.spiral = 1.6; B.pt += .6; }
  } else if (B.kind === 1) { // 트윈 캐논: 양쪽 포대 연사 → 레이저 낙하 → 쌍 레이저
    const p = B.ph % 3;
    if (p === 0) { for (const s of [-1, 1]) for (let i = 0; i < 3 + T; i++) setTimeout(() => { if (G && G.boss === B && B.hp > 0) aimShot(B.x + s * 52, B.y + 24, D.bullet * 1.1, 0, 1); }, i * 110); }
    else if (p === 1) { G.beams.push({ x: clamp(G.px, 20, W - 20), y0: B.y + 30, w: 22, t: 0, warn: .9, dur: .7 }); if (B.rage) G.beams.push({ x: clamp(G.px + (G.px < W / 2 ? 90 : -90), 20, W - 20), y0: B.y + 30, w: 22, t: 0, warn: .9, dur: .7 }); }
    else { fan(5 + T * 2, 20); if (B.rage) launch('split', 2); }
  } else { // 오비트 코어: 나선 → 해파리 소환 → 3방향 조준
    const p = B.ph % 3;
    if (p === 0) { B.spiral = 2; B.pt += .8; }
    else if (p === 1) launch('jelly', 3 + (B.rage ? 1 : 0));
    else { for (let i = 0; i < (B.rage ? 3 : 2); i++) setTimeout(() => { if (G && G.boss === B && B.hp > 0) fan(3 + T); }, i * 260); }
  }
}
function bossDown() {
  const B = G.boss; const pts = 4000 + 1000 * G.stage; addScore(pts); popText({ x: B.x, y: B.y, t: 0, s: '' + pts, col: C.ye, big: 1 });
  for (let i = 0; i < 5; i++) boom(B.x + (Math.random() - .5) * 80, B.y + (Math.random() - .5) * 60, ['pu', 'pk', 'cy', 'ye', 'wh'][i], 24, 1);
  SFX.big(); G.shake = .7; G.flash = .25; G.hs = .12; gemize(); G.boss = null;
  G.caps.push({ x: B.x - 20, y: B.y, k: 'P', t: 0 }, { x: B.x + 20, y: B.y, k: 'B', t: 1 });
  G.en.forEach(e => { if (e.oneShot) { boom(e.x, e.y, 'cy', 8); e.dead = true; } });
}
function stepFx(dt) {
  bgStep(dt);
  for (const p of G.parts) { p.l += dt; if (!p.ring && !p.fl) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.db) { p.vy += 240 * dt; p.rot += p.vr * dt; p.vx *= .985; } else if (p.sm) { p.vx *= .96; p.vy = p.vy * .96 - 8 * dt; } else { p.vx *= .97; p.vy *= .97; } } }
  G.parts = G.parts.filter(p => p.l < p.m);
  for (const t of G.texts) t.t += dt; G.texts = G.texts.filter(t => t.t < 1.1);
  G.shake = Math.max(0, G.shake - dt); G.mf = Math.max(0, (G.mf || 0) - dt); G.disp += (G.score - G.disp) * Math.min(1, dt * 10);
  for (const s of stars) { s.y += dt * [.02, .05, .11][s.l]; if (s.y > 1) { s.y -= 1; s.x = Math.random(); } }
  for (const j of junk) { j.y += dt * (.025 + j.z * .05) * (G.clearT > 0 ? 3 : 1); j.r += j.vr * dt; if (j.y > 1.05) { j.y = -.05; j.x = Math.random(); } }
  for (const d of dust) { d.y += dt * d.v * (G.clearT > 0 ? 3 : 1); if (d.y > 1.05) { d.y = -.05; d.x = Math.random(); } }
}

/* ---------- 그리기 ---------- */
function draw() {
  const { s, dpr, ox, oy, cw, ch } = lay;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#02010a'; x.fillRect(0, 0, cw, ch);
  if (ox > 40) { // PC 양옆: 같은 성운을 넓혀 빈 검정을 채움(단계가 바뀔 때만 다시 그려 둠, 매 프레임은 양옆 띠 복사만)
    const nl = SP.tnebs || SP.nebs, nb = nl[(Math.max(1, G.stage) - 1) % nl.length], c = cw * dpr | 0, h = ch * dpr | 0;
    if (!lay.side || lay.side.nb !== nb) {
      const sc = lay.side && lay.side.c.width === c && lay.side.c.height === h ? lay.side.c : document.createElement('canvas'); sc.width = c; sc.height = h; const q = sc.getContext('2d');
      const sh2 = Math.min(H, W * ch / cw); q.drawImage(nb, 0, (H - sh2) / 2, W, sh2, 0, 0, c, h); q.globalCompositeOperation = 'lighter'; q.globalAlpha = .45; q.drawImage(nb, 0, (H - sh2) / 2, W, sh2, 0, 0, c, h); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
      const o = ox * dpr, a = q.createLinearGradient(o - 80 * dpr, 0, o, 0), b = q.createLinearGradient(c - o, 0, c - o + 80 * dpr, 0); a.addColorStop(0, '#02010a00'); a.addColorStop(1, '#02010add'); b.addColorStop(0, '#02010add'); b.addColorStop(1, '#02010a00');
      q.fillStyle = a; q.fillRect(o - 80 * dpr, 0, 80 * dpr, h); q.fillStyle = b; q.fillRect(c - o, 0, 80 * dpr, h); lay.side = { c: sc, nb };
    }
    const o = Math.ceil(ox * dpr); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(lay.side.c, 0, 0, o, h, 0, 0, o, h); x.drawImage(lay.side.c, c - o, 0, o, h, c - o, 0, o, h); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const st of stars) { const px = st.x * cw; if (px > ox - 4 && px < cw - ox + 4) continue; x.fillStyle = ['#ffffff44', '#ffffff88', '#ffffffcc'][st.l]; x.fillRect(px, st.y * ch, st.l + 1, st.l + 1); }
  }
  if (lay.tiny) hudSide(); else if (lay.rot) { if (ox >= 120 && ch >= 430) sideBig(); } else if (ox > 160) sidePanels();
  const sh = G.shake > 0 ? G.shake * 8 : 0, kx = sh ? (Math.random() - .5) * sh : 0, ky = sh ? (Math.random() - .5) * sh : 0;
  if (lay.rot) x.setTransform(0, s * dpr, -s * dpr, 0, (lay.fe + kx * s) * dpr, (lay.ff + ky * s) * dpr); // 눕힌 판: 판 (x,y) → 화면 (fe - y·s, ff + x·s)
  else x.setTransform(s * dpr, 0, 0, s * dpr, (ox + kx * s) * dpr, (oy + ky * s) * dpr);
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
  const nl = SP.tnebs || SP.nebs, neb = nl[(Math.max(1, G.stage) - 1) % nl.length], ny = (G.t * 12) % H, nx = -30 - (G.px - W / 2) * .15; x.drawImage(neb, nx, ny - H, W + 60, H); x.drawImage(neb, nx, ny, W + 60, H); bgDraw(); // r4: 성운은 기체 좌우 이동의 0.15배로 시차
  { const busy = G.en.length + (G.boss ? 12 : 0), ja = busy > 10 ? .45 : busy > 0 ? .7 : 1, jx = (G.px - W / 2); // 먼 잔해: 적이 적을 때(웨이브 사이) 더 진하게
    const jn = (window.devicePixelRatio || 1) >= 2 ? 12 : junk.length; // f5: 휴대폰(DPR≥2)은 12개
    for (let i = 0; i < jn; i++) { const j = junk[i], fs = SP.junk[j.k][((j.r / TAU * JR) % JR + JR | 0) % JR], sc = .45 + j.z * .6, w = fs.w * sc, h = fs.h * sc;
      x.globalAlpha = (.18 + j.z * .32) * ja; x.drawImage(fs.c, ((j.x * (W + 40) - 20 - jx * j.z * .25) % (W + 40) + W + 40) % (W + 40) - 20 - w / 2, j.y * H - h / 2, w, h); } x.globalAlpha = 1; }
  for (const st of stars) { x.fillStyle = (SP.starC || ['#ffffff55', '#ffffff99', '#ffffffee'])[st.l]; const z = st.l + 1; x.fillRect(st.x * W, st.y * H, z * .8, z * (G.clearT > 0 ? 6 : 1.4)); }
  x.fillStyle = '#cfe6ff'; for (const d of dust) { x.globalAlpha = d.a; x.fillRect(d.x * W, d.y * H, 1, d.l); } x.globalAlpha = 1; // 가까운 빠른 먼지 줄(속도감)
  for (const b of G.beams) { // 경고선 → 레이저 기둥
    if (b.t < b.warn) { x.globalAlpha = .35 + .35 * Math.sin(b.t * 30); x.fillStyle = C.rd; x.fillRect(b.x - 1, b.y0, 2, H); x.globalAlpha = 1; }
    else { const f = 1 - (b.t - b.warn) / b.dur; x.globalAlpha = .5 + .5 * f; x.fillStyle = C.cy; x.fillRect(b.x - b.w / 2, b.y0, b.w, H); x.fillStyle = '#fff'; x.fillRect(b.x - b.w / 5, b.y0, b.w / 2.5, H); x.globalAlpha = 1; }
  }
  for (const c of G.caps) { spr(x, SP.dot[{ P: 'ye', L: 'pk', M: 'gr', S: 'cy', B: 'or', O: 'pu' }[c.k]], c.x, c.y, 0, 2.2, .45); spr(x, SP.cap[c.k], c.x, c.y, lay.rot ? -Math.PI / 2 : 0, 1.1 + .1 * Math.sin(c.t * 12)); }
  const fr = (G.t * 2.5 | 0) % 2;
  for (const e of G.en) {
    if (e.st === 'rock') { spr(x, SP[e.type][e.v || 0], e.x, e.y, e.rot); if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, SP[e.type][e.v || 0], e.x, e.y, e.rot, 1, .7); x.globalCompositeOperation = 'source-over'; } continue; }
    if (e.type === 'elite') {
      const sp = SP[e.hp < e.max / 2 ? 'elite1' : 'elite'][fr]; spr(x, SP.flame, e.x - 26, e.y - 22, 0, .9); spr(x, SP.flame, e.x + 26, e.y - 22, 0, .9);
      spr(x, sp, e.x, e.y, 0, 1.15); if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, sp, e.x, e.y, 0, 1.15, .75); x.globalCompositeOperation = 'source-over'; }
      x.fillStyle = '#00000088'; x.fillRect(e.x - 26, e.y - 34, 52, 4); x.fillStyle = C.ye; x.fillRect(e.x - 26, e.y - 34, 52 * Math.max(0, e.hp) / e.max, 4); continue;
    }
    let sp = SP[e.type][fr]; const hurt = e.hp < TYPES[e.type].hp;
    if (hurt) { if (e.type === 'prism') sp = SP.prism1[fr]; else if (e.type === 'guard') sp = SP.guard1[fr]; else if (e.type === 'split') sp = SP.split1[fr]; else if (e.type === 'sniper') sp = SP.sniper1[fr]; }
    if (e.lead) { const pr = .5 + .5 * Math.sin(G.t * 8); x.strokeStyle = C.ye; x.globalAlpha = .55 + .35 * pr; x.lineWidth = 1.6; x.beginPath(); x.arc(e.x, e.y, 27 + pr * 2, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    const es = e.type === 'jelly' ? ESW : ES; spr(x, sp, e.x, e.y, e.rot, es);
    if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, sp, e.x, e.y, e.rot, es * 1.05, .9); spr(x, sp, e.x, e.y, e.rot, es, .6); x.globalCompositeOperation = 'source-over'; } // 맞으면 하얗게 번쩍 // 맞으면 하얗게 번쩍
    if (e.burst) spr(x, SP.dot.pk, e.x, e.y + 10, 0, .9);
    if (e.st === 'hover' && e.ht > .8) { x.strokeStyle = C.or; x.globalAlpha = .6; x.lineWidth = 1.5; x.beginPath(); x.arc(e.x, e.y, 10 + (1.4 - e.ht) * 30, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    if (e.cap && (G.t * 4 | 0) % 2) spr(x, SP.dot[{ P: 'ye', L: 'pk', M: 'gr', S: 'cy', B: 'or', O: 'pu' }[e.cap]], e.x, e.y - 18, 0, .7);
  }
  const B = G.boss;
  if (B && !B.enter && !lay.rot && !lay.tiny) hudBack(true); // 눕힌 판은 HUD 가 판 밖 띠라 필요 없음. r4: 보스전 HUD 판은 보스 뒤에(보스가 왼쪽 끝에 와도 안테나·윗테두리가 가려지지 않음), 글씨만 hud()에서 위에
  if (B) {
    const bs = (B.tier ? SP.bossT[B.kind][(B.tier - 1) % 3] : SP['boss' + B.kind])[B.rage ? 1 : 0], al = B.hitT > 0 ? .55 : undefined;
    const fl = (fx, fy, k) => { const f = .8 + Math.random() * .4; spr(x, SP.flame, fx, fy, 0, k * f); spr(x, SP.dot.wh, fx, fy + 2, 0, k * .45 * f); };
    const lookX = clamp((G.px - B.x) / 60, -1, 1), lookY = clamp((G.py - B.y) / 200, -1, 1);
    if (B.kind === 0) {
      spr(x, SP.bossRing, B.x, B.y, B.spin * .5); fl(B.x - 62, B.y - 40, 1.1); fl(B.x + 62, B.y - 40, 1.1);
      spr(x, bs, B.x, B.y, 0, 1, al);
      for (let i = 0; i < 6; i++) { const a = -B.spin * 1.4 + i / 6 * TAU; spr(x, SP.dot[i % 2 ? 'pk' : 'cy'], B.x + Math.cos(a) * 78, B.y + Math.sin(a) * 78, 0, .45); }
      const pr = 1 + .12 * Math.sin(B.t * 6); spr(x, SP.dot[B.rage ? 'rd' : 'pk'], B.x, B.y, 0, 2.2 * pr, .8); spr(x, SP.iris, B.x + lookX * 5, B.y + lookY * 4, 0, 1);
    } else if (B.kind === 1) {
      fl(B.x - 34, B.y - 50, 1.2); fl(B.x + 34, B.y - 50, 1.2);
      spr(x, bs, B.x, B.y, 0, 1, al);
      for (const sd of [-1, 1]) { const tx = B.x + sd * 54, ty = B.y + 6, a = Math.atan2(G.py - ty, G.px - tx); x.save(); x.translate(tx, ty); x.rotate(a); x.fillStyle = '#0b2840'; x.fillRect(4, -4.5, 24, 9); x.strokeStyle = B.rage ? C.or : C.ye; x.lineWidth = 1.2; x.strokeRect(4, -4.5, 24, 9); x.fillStyle = '#ffffff30'; x.fillRect(6, -3, 20, 2); x.fillStyle = B.rage ? C.rd : C.ye; x.fillRect(26, -3, 3, 6); x.restore(); spr(x, SP.dot[B.rage ? 'or' : 'ye'], tx, ty, 0, .7); }
      spr(x, SP.dot[B.rage ? 'rd' : 'cy'], B.x, B.y - 42, 0, .8 + .3 * Math.sin(B.t * 8));
    } else {
      const ringC = (B.rage ? C.rd : B.tier ? SP.tierC[(B.tier - 1) % 3] : C.gr), half = (back) => { x.save(); x.translate(B.x, B.y); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 62, 15, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.strokeStyle = ringC + (back ? '55' : 'bb'); x.lineWidth = 3; x.stroke(); x.restore(); };
      half(true); spr(x, bs, B.x, B.y, 0, 1, al); half(false);
      spr(x, SP.dot[B.rage ? 'rd' : 'gr'], B.x, B.y, 0, 1.6 + .2 * Math.sin(B.t * 5), .7); spr(x, SP.iris, B.x + lookX * 5, B.y + lookY * 5, 0, 1.15);
      for (let i = 0; i < B.orbs; i++) { const a = B.spin + i / B.orbs * TAU; spr(x, B.tier ? SP.orbT[(B.tier - 1) % 3] : SP.orb, B.x + Math.cos(a) * 58, B.y + Math.sin(a) * 58 * .9, B.spin * 2); }
    }
  }
  if (G.dead <= 0 && G.mode === 'play' && !(G.inv > 0 && !G.nova && (G.t * 12 | 0) % 2)) {
    const fl = .9 + Math.random() * .5; spr(x, SP.flame, G.px - 7, G.py + 25, 0, fl * 1.2); spr(x, SP.flame, G.px + 7, G.py + 25, 0, fl * 1.2);
    if (SP.trail) { const tr = G.trl || (G.trl = []); if (!tr.length || G.t - tr[0][2] > .045) tr.unshift([G.px, G.py + 18, G.t]); if (tr.length > 12) tr.length = 12; for (let k = tr.length - 1; k >= 0; k--) trailFx(x, tr[k][0], tr[k][1] + (G.t - tr[k][2]) * 140, 1 - k / 12, k, 10, SP.trail); }
    if (SP.auro) {
      const tr = G.atr || (G.atr = []); tr.unshift([G.px, G.py + 12]); if (tr.length > 22) tr.length = 22;
      x.globalCompositeOperation = 'lighter';
      for (let i = 1; i < tr.length; i++) { const f = 1 - i / tr.length; x.globalAlpha = f * .7; x.fillStyle = `hsl(${(G.t * 120 + i * 16) % 360 | 0},100%,62%)`; x.beginPath(); x.arc(tr[i][0] + Math.sin(G.t * 9 + i * .7) * 2.5 * f, tr[i][1] + i * 2.2, 1 + 3.2 * f, 0, TAU); x.fill(); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      spr(x, SP.auro[(G.t * 8 | 0) % 12], G.px, G.py, 0, PS);
    } else spr(x, SP.ship, G.px, G.py, 0, PS);
    for (let i = 0; i < G.pods; i++) spr(x, SP.pod, G.podPos[i][0], G.podPos[i][1], 0, 1.3);
    if (G.mf > 0) { x.globalCompositeOperation = 'lighter'; spr(x, SP.dot.wh, G.px, G.py - 31, 0, .75 + G.mf * 8, .9); x.globalCompositeOperation = 'source-over'; } // 총구 번쩍
    if (G.shield) { x.strokeStyle = C.cy + 'aa'; x.lineWidth = 2; x.beginPath(); x.arc(G.px, G.py, 34 + Math.sin(G.t * 8), 0, TAU); x.stroke(); }
  }
  for (const b of G.pb) { const s2 = b.k === 'L' ? SP.lz : b.k === 'M' ? SP.ms : b.side ? (b.dmg < .9 ? SP.pbs : SP.pb) : b.dmg >= .9 && G.power >= 4 ? SP.pbb : SP.pb; spr(x, s2, b.x, b.y, b.k === 'M' ? Math.atan2(b.vx, -b.vy) : b.vx ? Math.atan2(b.vx, -b.vy) : 0); }
  for (const p of G.parts) if (p.sm && p.l >= 0) { const f = 1 - p.l / p.m; spr(x, SP.smoke, p.x, p.y, 0, p.r / 16 * (1.6 - f * .8), .72 * Math.min(1, f * 1.4)); } // 연기(덧칠 없이 탁하게)
  x.globalCompositeOperation = 'lighter';
  for (const p of G.parts) {
    if (p.sm || p.l < 0) continue; const f = 1 - p.l / p.m;
    if (p.fb) { spr(x, SP.fire, p.x, p.y, 0, p.r / 16 * (.6 + Math.sqrt(1 - f) * .8), Math.min(1, f * 1.8)); continue; }
    if (p.gl) { spr(x, SP.dot[p.k] || SP.dot.or, p.x, p.y, 0, p.r / 8, .25 * f); continue; }
    if (p.db) { spr(x, SP.deb[p.k] || SP.deb.wh, p.x, p.y, p.rot, p.sz, f); continue; }
    if (p.ring) { x.globalAlpha = f; x.strokeStyle = C[p.k]; x.lineWidth = 3 * f + .5; x.beginPath(); x.arc(p.x, p.y, 6 + (1 - f) * (p.rr || 34), 0, TAU); x.stroke(); }
    else if (p.sh) { x.globalAlpha = f; x.strokeStyle = C[p.k]; x.lineWidth = 1.6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); x.stroke(); }
    else if (p.fl) { spr(x, SP.dot.wh, p.x, p.y, 0, p.r / 8 * (.5 + (1 - f) * .5), Math.sqrt(f)); }
    else spr(x, SP.dot[p.k], p.x, p.y, 0, p.sz * (0.5 + f * .7), f);
  }
  for (const g of G.gems) { const tw = .8 + .4 * Math.sin(G.t * 20 + g.x); spr(x, SP.dot.ye, g.x, g.y, 0, .55 * tw); }
  if (G.nova) drawNova(x, G.nova, G.nova.t / .8, SP.shipDes);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  for (const b of G.eb) spr(x, b.alt ? SP.eb2 : SP.eb, b.x, b.y); // r4: 적탄은 적·폭발보다 나중에(맨 위) 그려 늘 보이게
  if (G.flash > 0) { x.globalAlpha = Math.min(.6, G.flash * 5); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } // 하얀 번쩍(배경은 비쳐 보이게)
  for (const t of G.texts) { x.globalAlpha = t.lb ? (t.t < .6 ? 1 : Math.max(0, 1 - (t.t - .6) / .5)) : 1 - t.t / 1.1; x.fillStyle = t.col; x.font = t.lb ? fz(20) + 'px ' + FONT_K : t.k ? fz(t.big ? 20 : 15) + 'px ' + FONT_K : fz(t.big ? 14 : 10) + 'px ' + FONT_N; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000'; x.lineJoin = 'round'; const pop = t.t < .12 ? 1.4 - t.t / .12 * .4 : 1;
    const u = Math.min(1, t.t / .15), ty = t.y - 14 * (1 - (1 - u) * (1 - u)) - t.t * 30; // f5: 검은 외곽 3px + 처음 0.15초 위로 14 튀어 섬광 중심을 벗어남
    if (lay.rot) { const hw = x.measureText(t.s).width * pop / 2 + 8; x.save(); x.translate(clamp(t.x - (t.y - ty), 14, W - 14), hw * 2 >= H ? H / 2 : clamp(t.y, hw, H - hw)); x.rotate(-Math.PI / 2); x.scale(pop, pop); x.strokeText(t.s, 0, 0); x.fillText(t.s, 0, 0); x.restore(); continue; } // 눕힌 판: 글씨는 똑바로, 떠오르는 방향도 화면 위쪽(판에서는 왼쪽)
    { const hw = x.measureText(t.s).width * pop / 2 + 8; t.x = hw * 2 >= W ? W / 2 : clamp(t.x, hw, W - hw); } /* 글씨가 필드 밖으로 잘리지 않게 가둠 */
    if (pop !== 1) { x.save(); x.translate(t.x, ty); x.scale(pop, pop); x.strokeText(t.s, 0, 0); x.fillText(t.s, 0, 0); x.restore(); } else { x.strokeText(t.s, t.x, ty); x.fillText(t.s, t.x, ty); } }
  x.globalAlpha = 1;
  if (lay.rot) { x.restore(); hudLand(); } else {
  if (G.ldT !== undefined && G.ldT < 1.6) lastDeath(G.ldT);
  hud();
  x.restore();
  x.strokeStyle = '#ff3d9a55'; x.lineWidth = 1.5 / s; if (ox > 2) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, H); x.moveTo(W, 0); x.lineTo(W, H); x.stroke(); } }
  { const pb = hudBtns.querySelector('[data-k=p]'), o = G.pauseLeft > 0 || paused ? '1' : '.35'; if (pb.style.opacity !== o) pb.style.opacity = o; }
  if (bombBtn.style.display !== 'none') { const near = !lay.rot && G.px > W - 70 && G.py > H - 80, o = near ? '.22' : ''; if (bombBtn.style.opacity !== o) bombBtn.style.opacity = o; const t = '<b>💥</b>필살기 ' + G.bombs; if (bombBtn._t !== t) { bombBtn._t = t; bombBtn.innerHTML = t; } bombBtn.disabled = G.bombs <= 0; }
}
// 마지막 사망(r3 비평 4): 느린 화면 동안 가장자리 붉은 비네트 α.3, '격추!' 40px+검은 외곽 4px, 1.2초까지 그대로 → 0.4초 흐려짐
function lastDeath(t) {
  const a = t < 1.2 ? 1 : Math.max(0, 1 - (t - 1.2) / .4);
  if (!lay.vg) { const g = x.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, H * .62); g.addColorStop(0, '#ff1a2e00'); g.addColorStop(1, '#ff1a2e'); lay.vg = g; }
  x.globalAlpha = .3 * a; x.fillStyle = lay.vg; x.fillRect(0, 0, W, H);
  const pop = t < .15 ? 1.5 - t / .15 * .5 : 1; x.globalAlpha = a; x.save(); x.translate(W / 2, H * .4); x.scale(pop, pop);
  x.font = Math.max(40, 40 / lay.s) + 'px ' + FONT_K; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = Math.max(8 / lay.s, 6); x.strokeStyle = '#000'; x.strokeText('격추!', 0, 0); x.fillStyle = C.rd; x.shadowColor = C.rd; x.shadowBlur = 14; x.fillText('격추!', 0, 0); x.shadowBlur = 0;
  x.restore(); x.globalAlpha = 1; x.textBaseline = 'alphabetic';
}
function neon(t, px, py, size, col, font, align) {
  x.font = size + 'px ' + (font || FONT_N); x.textAlign = align || 'center'; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 12; x.fillText(t, px, py); x.shadowBlur = 0;
}
const WNAME = { P: '기본포', L: '레이저', M: '미사일' };
const fz = n => Math.max(n, 12 / lay.s); // HUD 글씨: 화면에서 12px 이상(휴대폰에서도 읽히게)
function hudBack(bon) { // HUD 뒤 어둠 띠 + 보스전 판(r3: α.85, 글씨가 섞이지 않게)
  if (!lay.hg) { const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#02010ae0'); g.addColorStop(1, '#02010a00'); lay.hg = g; } x.fillStyle = lay.hg; x.fillRect(0, 0, W, 96);
  if (bon) { x.fillStyle = '#02010ad9'; x.beginPath(); x.roundRect ? x.roundRect(2, 0, 240, 112, 6) : x.rect(2, 0, 240, 112); x.fill(); x.strokeStyle = '#b06bff55'; x.lineWidth = 1; x.stroke(); }
}
function hud() {
  const B = G.boss, bon = B && !B.enter, tiny = lay.tiny;
  if (!bon && !tiny) hudBack(false);
  if (bon) { // 보스 체력 막대: 폭 220·높이 10, 단계 글씨는 숨김
    const bx = 10, bw = 220, by = 8, f = Math.max(0, B.hp) / B.max; x.fillStyle = '#000000aa'; x.fillRect(bx - 2, by - 2, bw + 4, 14); x.fillStyle = '#ffffff22'; x.fillRect(bx, by, bw, 10);
    x.fillStyle = B.rage ? C.rd : BOSSES[B.kind].col; x.fillRect(bx, by, bw * f, 10); x.fillStyle = '#ffffff66'; x.fillRect(bx, by, bw * f, 3);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.strokeRect(bx - .5, by - .5, bw + 1, 11);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_K; x.lineWidth = 3; x.strokeStyle = '#000'; const nm = BOSSES[B.kind].name + (B.tier ? ' Mk.' + (B.tier + 1) : ''), ny = tiny ? by + 16 + fz(13) * .8 : by + 27; x.strokeText(nm, bx, ny); x.fillText(nm, bx, ny);
  }
  if (!tiny) { // 판이 아주 작을 때(tiny)는 점수·무기·단계·콤보를 판 밖 왼쪽(hudSide)에 그림
  if (bon) { const a = clamp((230 - B.x) / 40, 0, 1) * clamp((215 - B.y) / 40, 0, 1); // 보스 몸이 점수 글씨 밑으로 들어오면(왼쪽 위) 글씨 뒤에만 작은 어둠 판 → 숫자가 몸 무늬와 안 섞임
    if (a > 0) { x.fillStyle = 'rgba(2,1,10,' + (.78 * a).toFixed(2) + ')'; x.beginPath(); x.roundRect ? x.roundRect(5, 43, 132, 64, 5) : x.rect(5, 43, 132, 64); x.fill(); } }
  x.save(); if (bon) x.translate(0, 34);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_N;
  if (bon) { x.lineWidth = 3; x.strokeStyle = '#000'; x.lineJoin = 'round'; x.strokeText(Math.round(G.disp).toLocaleString(), 10, 26); } x.fillText(Math.round(G.disp).toLocaleString(), 10, 26);
  x.fillStyle = '#ffd23f'; x.font = fz(8) + 'px ' + FONT_N; x.fillText('HI ' + Math.max(G.best, G.score).toLocaleString(), 10, 26 + fz(8) + 6);
  const wy = 26 + fz(8) + 6 + fz(12) + 4, wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn];
  x.fillStyle = wc; x.font = fz(12) + 'px ' + FONT_K; x.fillText(WNAME[G.wpn], 10, wy); const ww = x.measureText(WNAME[G.wpn]).width;
  for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(16 + ww + i * 9, wy - 9, 7, 9); }
  x.restore();
  if (!bon) { x.textAlign = 'center'; x.fillStyle = C.pk; x.font = fz(9) + 'px ' + FONT_N; x.fillText('STAGE ' + G.stage, W / 2, 22); }
  if (G.ev && !G.boss) { const E = EVN[G.ev]; x.textAlign = 'center'; x.fillStyle = E[2]; x.font = fz(12) + 'px ' + FONT_K; x.fillText(G.bon ? E[0] + ' ' + G.bon.hit + '/' + G.bon.tot : E[0], W / 2, 26 + fz(12) + 2); }
  if (G.combo >= 3) { // 콤보: 오른쪽, 숫자 크게 한 줄 + 줄어드는 막대
    const rx = W - 10, cy = 74, a = Math.min(1, G.comboT * 2); x.globalAlpha = a; x.textAlign = 'right';
    x.lineWidth = 5; x.strokeStyle = '#000'; x.lineJoin = 'round'; // f5: 윗줄 적 위에서도 읽히게 검은 외곽
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; const lab = ' COMBO' + (G.cmul > 1 ? ' ×' + G.cmul.toFixed(1) : ''); x.strokeText(lab, rx, cy); x.fillText(lab, rx, cy); const lw = x.measureText(lab).width;
    x.fillStyle = G.cmul > 1 ? C.ye : '#fff'; x.font = fz(G.combo >= 16 ? 16 : 14) + 'px ' + FONT_N; x.strokeText(G.combo + '', rx - lw, cy); x.fillText(G.combo + '', rx - lw, cy);
    x.fillStyle = '#ffffff22'; x.fillRect(rx - 70, cy + 5, 70, 3); x.fillStyle = G.cmul > 1 ? C.ye : C.cy; x.fillRect(rx - 70, cy + 5, 70 * G.comboT / 1.6, 3); x.globalAlpha = 1;
  } else if (G.comboEnd) { // f5: 끝난 콤보 'N COMBO'는 떠다니지 않고 같은 오른쪽 고정 칸에서 사라짐(윗줄 적 뒤로 겹치지 않게)
    const rx = W - 10, cy = 74; x.globalAlpha = Math.min(1, G.comboEnd.t / .5); x.textAlign = 'right'; x.lineWidth = 5; x.strokeStyle = '#000'; x.lineJoin = 'round';
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; x.strokeText(' COMBO', rx, cy); x.fillText(' COMBO', rx, cy); const lw = x.measureText(' COMBO').width;
    x.fillStyle = '#fff'; x.font = fz(14) + 'px ' + FONT_N; x.strokeText(G.comboEnd.n + '', rx - lw, cy); x.fillText(G.comboEnd.n + '', rx - lw, cy); x.globalAlpha = 1;
  }
  }
  hudMid();
}
function hudMid() { // 목숨·필살기·가운데 큰 글씨·멈춤 가림막(세로 판·눕힌 판 공통)
  for (let i = 0; i < Math.min(G.lives - (G.dead > 0 ? 0 : 1), 5); i++) spr(x, SP.ship, 16 + i * 20, H - 16, lay.rot ? Math.PI / 2 : 0, .55);
  x.fillStyle = C.or; x.font = fz(9) + 'px ' + FONT_N; x.textAlign = 'left'; x.fillText('B×' + G.bombs, 18 + Math.min(Math.max(G.lives - 1, 0), 5) * 20 + 4, H - 11);
  x.fillStyle = '#ffffff22'; x.fillRect(10, H - 5, 70, 3); x.fillStyle = C.or; x.fillRect(10, H - 5, 70 * G.charge / 60, 3);
  const bT = G.stage === 1 ? 3 : 1.8;
  if (G.mode === 'play' && G.st < bT && G.clearT <= 0) {
    const a = G.st < bT - .9 ? 1 : Math.max(0, .35 * (bT - G.st) / .9); x.globalAlpha = a;
    neon('STAGE ' + G.stage, W / 2, H * .42, 18, C.ye);
    const E = G.ev && EVN[G.ev];
    neon(G.boss ? '⚠ 모선 ' + BOSSES[G.boss.kind].name + ' 출현' : E ? E[0] : G.stage === 1 ? '편대를 모두 격추하라!' : '준비!', W / 2, H * .42 + 32, 17, G.boss ? C.rd : E ? E[2] : C.cy, FONT_K);
    if (E) { x.fillStyle = '#ffffffdd'; x.font = '13px ' + FONT_K; x.textAlign = 'center'; x.fillText(E[1], W / 2, H * .42 + 56); }
    if (G.stage === 1 && G.t < 4) { x.fillStyle = '#ffffffcc'; x.font = '14px ' + FONT_K; const touch = matchMedia('(pointer:coarse)').matches; x.fillText(touch ? '화면을 끌어서 이동 · 자동 발사' : '마우스나 방향키로 이동 · 자동 발사', W / 2, H * .42 + 62); x.fillText(touch ? '💥 버튼: 필살기' : '스페이스·우클릭: 필살기', W / 2, H * .42 + 84); }
    x.globalAlpha = 1;
  }
  if (G.clearT > 0) { neon('STAGE CLEAR', W / 2, H * .4, 16, C.gr); neon('+' + G.clearBonus.toLocaleString(), W / 2, H * .4 + 28, 12, C.ye);
    if (G.bon) neon(G.bon.hit === G.bon.tot ? 'PERFECT! ' + G.bon.hit + '/' + G.bon.tot : '명중 ' + G.bon.hit + '/' + G.bon.tot, W / 2, H * .4 + 56, 16, G.bon.hit === G.bon.tot ? C.ye : C.cy, FONT_K);
    else if (!G.miss) neon('NO MISS 보너스', W / 2, H * .4 + 56, 15, C.cy, FONT_K); }
  if (paused) { // 멈춘 동안은 화면을 가려 총알 위치를 미리 볼 수 없게
    x.fillStyle = '#02010a'; x.fillRect(0, 0, W, H); neon('PAUSE', W / 2, H * .42, 20, C.cy); x.fillStyle = '#fff'; x.font = '15px ' + FONT_K; x.textAlign = 'center';
    x.fillText('화면을 누르면 3초 뒤 계속', W / 2, H * .42 + 34); x.fillStyle = '#ffffff88'; x.font = '13px ' + FONT_K;
    x.fillText(G.autoP ? '자동 멈춤은 횟수에 들어가지 않아요' : '남은 멈춤 ' + G.pauseLeft + '회 (한 판에 1번)', W / 2, H * .42 + 60);
  } else if (G.cd > 0) { x.fillStyle = '#02010a66'; x.fillRect(0, 0, W, H); neon('' + Math.ceil(G.cd), W / 2, H * .45, 40, C.ye); x.fillStyle = '#fff'; x.font = '14px ' + FONT_K; x.fillText('준비!', W / 2, H * .45 + 34); }
}
/* 큰 화면(눕힌 판) HUD: 판 위 HB 높이 띠에 점수·무기·단계·콤보(판을 가리지 않음), 판 안 공통 글씨는 W·H 를 잠깐 640·360 으로 바꿔 hudMid() 로 그림 */
function hudLand() {
  const { s, dpr, ox, oy } = lay, HB = lay.hb, L1 = HB * .46, L2 = HB * .86, BW = H, B = G.boss, bon = B && !B.enter;
  x.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
  x.fillStyle = '#02010a'; x.fillRect(0, 0, BW, HB); x.fillStyle = '#ff3d9a55'; x.fillRect(0, HB - 1, BW, 1);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.lineJoin = 'round';
  x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_N; const sc = Math.round(G.disp).toLocaleString(); x.fillText(sc, 10, L1); let lw = x.measureText(sc).width;
  x.fillStyle = '#ffd23f'; x.font = fz(8) + 'px ' + FONT_N; const hi = 'HI ' + Math.max(G.best, G.score).toLocaleString(); x.fillText(hi, 10, L2); lw = Math.max(lw, x.measureText(hi).width);
  const wx = 10 + lw + 16, wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn];
  x.fillStyle = wc; x.font = fz(12) + 'px ' + FONT_K; x.fillText(WNAME[G.wpn], wx, L1);
  for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(wx + i * 9, L2 - 7, 7, 7); }
  // 가운데 칸(단계·사건 또는 보스 체력 막대): 띠 가운데가 기본. 왼쪽 점수·무기 칸(lend)이 길어지면(휴대폰 가로 + 높은 점수) 그만큼 오른쪽으로 비키고, 막대는 남은 폭에 맞춰 줄임
  const lend = wx + Math.max(x.measureText(WNAME[G.wpn]).width, 34) + 12, over = Math.max(0, (lay.btnW + 16) - ox) / s, rlim = BW - 10 - over; // rlim: 화면 오른쪽 위 단추 왼쪽 끝
  let mh, bw = 0, nm = '', evt = '';
  if (bon) { nm = BOSSES[B.kind].name + (B.tier ? ' Mk.' + (B.tier + 1) : ''); x.font = fz(12) + 'px ' + FONT_K; bw = clamp(rlim - lend, 90, 220); mh = Math.max(bw, x.measureText(nm).width) / 2; }
  else { x.font = fz(9) + 'px ' + FONT_N; mh = x.measureText('STAGE ' + G.stage).width / 2; if (G.ev && !G.boss) { const E = EVN[G.ev]; evt = G.bon ? E[0] + ' ' + G.bon.hit + '/' + G.bon.tot : E[0]; x.font = fz(12) + 'px ' + FONT_K; mh = Math.max(mh, x.measureText(evt).width / 2); } }
  const mcx = Math.max(lend + mh, Math.min(BW / 2, rlim - mh));
  if (bon) { // 보스 체력 막대
    const bx = mcx - bw / 2, by = 6, f = Math.max(0, B.hp) / B.max; x.fillStyle = '#ffffff22'; x.fillRect(bx, by, bw, 10);
    x.fillStyle = B.rage ? C.rd : BOSSES[B.kind].col; x.fillRect(bx, by, bw * f, 10); x.fillStyle = '#ffffff66'; x.fillRect(bx, by, bw * f, 3);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.strokeRect(bx - .5, by - .5, bw + 1, 11);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = fz(12) + 'px ' + FONT_K; x.fillText(nm, mcx, L2);
  } else {
    x.textAlign = 'center'; x.fillStyle = C.pk; x.font = fz(9) + 'px ' + FONT_N; x.fillText('STAGE ' + G.stage, mcx, evt ? L1 : HB * .62);
    if (evt) { x.fillStyle = EVN[G.ev][2]; x.font = fz(12) + 'px ' + FONT_K; x.fillText(evt, mcx, L2); }
  }
  // 콤보: 오른쪽(화면 오른쪽 위 단추와 겹치면 그만큼 왼쪽으로)
  x.font = fz(9) + 'px ' + FONT_N; const cw2 = x.measureText(' COMBO ×1.5').width; x.font = fz(16) + 'px ' + FONT_N; const cw3 = cw2 + x.measureText('88').width; // 콤보 칸 최대 폭
  let rx = rlim, cy = L1 + 3, inField = false;
  if (rx - cw3 < mcx + mh + 10) { rx = BW - 10; cy = HB + 24; inField = true; } // 띠에 자리가 없으면(휴대폰 가로) 판 오른쪽 위, 검은 외곽선으로
  const cb = G.combo >= 3 ? { n: G.combo, a: Math.min(1, G.comboT * 2), m: G.cmul } : G.comboEnd ? { n: G.comboEnd.n, a: Math.min(1, G.comboEnd.t / .5), m: 1, end: 1 } : null;
  if (cb) {
    x.globalAlpha = cb.a; x.textAlign = 'right'; x.lineWidth = 5; x.strokeStyle = '#000';
    const tx = (t, px) => { if (inField) x.strokeText(t, px, cy); x.fillText(t, px, cy); };
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; const lab = ' COMBO' + (cb.m > 1 ? ' ×' + cb.m.toFixed(1) : ''); tx(lab, rx); const w2 = x.measureText(lab).width;
    x.fillStyle = cb.m > 1 ? C.ye : '#fff'; x.font = fz(cb.n >= 16 ? 16 : 14) + 'px ' + FONT_N; tx(cb.n + '', rx - w2);
    if (!cb.end) { x.fillStyle = '#ffffff22'; x.fillRect(rx - 70, cy + 6, 70, 3); x.fillStyle = cb.m > 1 ? C.ye : C.cy; x.fillRect(rx - 70, cy + 6, 70 * G.comboT / 1.6, 3); }
    x.globalAlpha = 1;
  }
  if (ox > 2) { x.fillStyle = '#ff3d9a55'; x.fillRect(-1 / s, HB, 1.5 / s, W); x.fillRect(BW, HB, 1.5 / s, W); }
  // 판 안 공통 글씨(가운데 STAGE·CLEAR·멈춤·카운트다운·마지막 격추·목숨): 눕힌 판 모양(640×360) 그대로
  x.save(); x.translate(0, HB); x.beginPath(); x.rect(0, 0, BW, W); x.clip();
  const w0 = W, h0 = H; W = h0; H = w0;
  try { if (G.ldT !== undefined && G.ldT < 1.6) lastDeath(G.ldT); hudMid(); } finally { W = w0; H = h0; }
  x.restore();
}
/* 큰 화면(눕힌 판)에서 양옆이 120px 넘게 남을 때(노트북 등): 왼쪽 조작법·캡슐, 오른쪽 오늘 최고점·모선까지. 세로 판 옆 정보판(sidePanels)의 좁은 판. 글씨는 빈 곳 폭(mw)을 넘지 않게 */
function sideBig() {
  const { ox, ch, cw } = lay, lx = ox / 2, mw = ox - 20, y0 = Math.max(lay.ff + 30, ch * .2);
  const put = (t, px, py, size, col, font, glow) => { x.font = size + 'px ' + (font || FONT_K); x.textAlign = 'center'; x.fillStyle = col; if (glow) { x.shadowColor = col; x.shadowBlur = 10; } x.fillText(t, px, py, mw); x.shadowBlur = 0; };
  put('별빛 요격대', lx, y0, Math.min(30, mw / 4.6), C.pk, FONT_K); put('STARLIGHT', lx, y0 + 24, 10, C.cy, FONT_N);
  ['마우스·방향키: 이동', '자동 발사', '스페이스·우클릭:', '필살기', 'P·Esc: 일시정지'].forEach((t, i) => put(t, lx, y0 + 62 + i * 21, 14, '#ffffffcc'));
  [['P', '화력 강화'], ['L', '관통 레이저'], ['M', '유도 미사일'], ['S', '보호막 1회'], ['B', '필살기 +1'], ['O', '보조기']].forEach(([k, t], i) => { const yy = y0 + 196 + i * 25; spr(x, SP.cap[k], lx - 44, yy - 5, 0, 1); x.textAlign = 'left'; x.font = '14px ' + FONT_K; x.fillStyle = '#ffffffdd'; x.fillText(t, lx - 26, yy, mw / 2 + 24); });
  const rx = cw - ox / 2, r0 = Math.max(lay.ff + 30, ch * .3);
  put('TODAY', rx, r0, 12, C.ye, FONT_N); put(Math.max(G.best, G.score).toLocaleString(), rx, r0 + 30, 13, '#fff', FONT_N);
  put('오늘 내 최고 점수', rx, r0 + 56, 14, '#ffffffcc'); put('매일 0시 새 판', rx, r0 + 78, 14, '#ffffffcc');
  const nb = 5 - (G.stage % 5 || 5); put(G.boss ? '모선전!' : nb ? '모선까지 ' + nb + '단계' : '다음 단계 모선', rx, r0 + 130, 18, G.boss ? C.rd : C.pu, FONT_K);
}
/* 가로로 넓은 화면에서 작은 화면(세로 판)을 골라 판이 아주 작을 때(lay.tiny, 휴대폰 가로 등): 판 안 글씨는 12px 을 지키려다 서로 겹치므로, 점수·무기·단계·콤보를 왼쪽 빈 곳에 화면 글씨 크기로 */
function hudSide() {
  const { ox, ch } = lay, lx = ox / 2, mw = ox - 24; let y = Math.max(20, ch * .1);
  const put = (t, size, col, font, glow) => { x.font = size + 'px ' + (font || FONT_N); x.textAlign = 'center'; x.fillStyle = col; if (glow) { x.shadowColor = col; x.shadowBlur = 10; } x.fillText(t, lx, y, mw); x.shadowBlur = 0; };
  y += 18; put(Math.round(G.disp).toLocaleString(), 17, '#fff');
  y += 24; put('HI ' + Math.max(G.best, G.score).toLocaleString(), 12, '#ffd23f');
  const wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn]; y += 32; x.font = '15px ' + FONT_K; const ww = x.measureText(WNAME[G.wpn]).width, tw = ww + 8 + 4 * 10 - 2;
  x.textAlign = 'left'; x.fillStyle = wc; x.fillText(WNAME[G.wpn], lx - tw / 2, y); for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(lx - tw / 2 + ww + 8 + i * 10, y - 11, 8, 11); }
  y += 36; put('STAGE ' + G.stage, 12, C.pk, FONT_N, 1);
  if (G.ev && !G.boss) { const E = EVN[G.ev]; y += 24; put(G.bon ? E[0] + ' ' + G.bon.hit + '/' + G.bon.tot : E[0], 15, E[2], FONT_K); }
  else if (G.boss) { y += 24; put('모선전!', 16, C.rd, FONT_K, 1); }
  const cb = G.combo >= 3 ? { n: G.combo, a: Math.min(1, G.comboT * 2), m: G.cmul } : G.comboEnd ? { n: G.comboEnd.n, a: Math.min(1, G.comboEnd.t / .5), m: 1 } : null;
  if (cb) { x.globalAlpha = cb.a; y += 36; put(cb.n + ' COMBO', 13, C.cy); if (cb.m > 1) { y += 24; put('점수 ×' + cb.m.toFixed(1), 16, C.ye, FONT_K); } x.globalAlpha = 1; }
}
function sidePanels() {
  const { ox, ch, cw } = lay, lx = ox / 2;
  x.textAlign = 'center'; neon('별빛 요격대', lx, ch * .25, Math.min(40, ox / 6), C.pk, FONT_K); neon('STARLIGHT', lx, ch * .25 + 34, 12, C.cy);
  x.fillStyle = '#ffffffcc'; x.font = '16px ' + FONT_K;
  ['마우스 또는 방향키·WASD: 이동', '자동 발사', '스페이스·우클릭: 필살기', 'P·Esc: 일시정지'].forEach((t, i) => x.fillText(t, lx, ch * .25 + 76 + i * 24));
  const items = [['P', '화력 강화'], ['L', '관통 레이저'], ['M', '유도 미사일'], ['S', '보호막 1회'], ['B', '필살기 +1'], ['O', '보조기']];
  items.forEach(([k, t], i) => { spr(x, SP.cap[k], lx - 56, ch * .25 + 186 + i * 26 - 5, 0, 1); x.textAlign = 'left'; x.fillStyle = '#ffffffdd'; x.fillText(t, lx - 36, ch * .25 + 186 + i * 26); });
  x.textAlign = 'center';
  const rx = cw - ox / 2; neon('TODAY', rx, ch * .3, 12, C.ye);
  x.fillStyle = '#fff'; x.font = '14px ' + FONT_N; x.fillText(Math.max(G.best, G.score).toLocaleString(), rx, ch * .3 + 34);
  x.fillStyle = '#ffffffcc'; x.font = '16px ' + FONT_K; x.fillText('오늘 내 최고 점수', rx, ch * .3 + 62); x.fillText('매일 0시 새 판', rx, ch * .3 + 88);
  const nb = 5 - (G.stage % 5 || 5); neon(G.boss ? '모선전!' : nb ? '모선까지 ' + nb + '단계' : '다음 단계 모선', rx, ch * .3 + 150, 20, G.boss ? C.rd : C.pu, FONT_K);
  if (G.ev && !G.boss) neon(EVN[G.ev][0], rx, ch * .3 + 186, 18, EVN[G.ev][2], FONT_K);
  if (G.combo >= 3) { neon(G.combo + ' COMBO', rx, ch * .3 + 232, 16, C.cy); if (G.cmul > 1) neon('점수 ×' + G.cmul.toFixed(1), rx, ch * .3 + 262, 20, C.ye, FONT_K); }
}

/* ---------- 흐름 ---------- */
function loop(t) {
  raf = requestAnimationFrame(loop);
  let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (dt > 0) { FT += (dt - FT) * .03; PMAX = FT > .022 ? 220 : 420; } if (window.__slDtMax) dt = Math.min(dt, window.__slDtMax);
  if (!paused && G.cd > 0) { G.cd -= dt; if (G.cd <= 0) { G.cd = 0; if (A.ctx) { A.ctx.resume(); A.next = 0; } } }
  else if (!paused) { const n = Math.ceil(dt / (1 / 90)); for (let i = 0; i < n; i++) update(dt / n); if (A.ctx) music(!!G.boss); }
  draw();
}
// 멈춤: 손으로 멈추는 건 한 판에 1번(BK 11/13, 순위 공정성). 전화·탭 전환 같은 자동 멈춤은 횟수에 안 셈. 다시 시작은 항상 3초 카운트다운.
function pause(p, auto) {
  if (!G || G.mode !== 'play') return;
  if (p) {
    if (paused || G.cd > 0) return;
    if (!auto) { if (G.pauseLeft <= 0) { G.texts.push({ x: W / 2, y: H * .3, t: 0, s: '멈춤은 한 판에 1번!', col: C.rd, k: 1 }); return; } G.pauseLeft--; }
    paused = true; G.autoP = !!auto; if (A.ctx) A.ctx.suspend(); window.__toastHold = false;
  } else { if (!paused) return; paused = false; G.cd = 3; window.__toastHold = true; }
  last = performance.now();
}
function gameOver() {
  twoTapClear(); G.mode = 'over'; G.overAt = performance.now(); window.__toastHold = false; const acc = G.shots ? Math.min(100, Math.round(G.hits / G.shots * 100)) : 0, s = G.score;
  const res = { score: s, stage: G.stage, acc }; G.result = res;
  if (!G.debug && s > 0) { opts.submit(s); }
  if (s > G.best) G.best = s;
  panel.innerHTML = '<div><h3>GAME OVER</h3><div class="sc">' + s.toLocaleString() + '</div><p>STAGE ' + G.stage + ' · 명중률 ' + acc + '% · 격추 ' + G.kills + '</p><p>오늘 내 최고 ' + G.best.toLocaleString() + '점</p>'
    + contBtn()
    + '<button type="button" class="p1" data-k="r">▶ 다시 출격' + (matchMedia('(pointer:coarse)').matches ? '' : ' <small>(스페이스)</small>') + '</button><button type="button" class="p2" data-k="s">결과 공유</button><button type="button" class="p3" data-k="x">나가기</button></div>';
  panel.hidden = false;
  panel.onclick = e => { const k = e.target.dataset.k; if (k === 'c') { if (cont()) return; } if (k === 'r') { panel.hidden = true; audioInit(); newGame(); } else if (k === 's') opts.share(s, res); else if (k === 'x') close(); };
}
/* 출석 코인 이어하기: 한 판에 한 번, 코인 1개 → 그 자리에서 목숨 3개로 계속(점수·단계 유지). 코인 없어도 게임은 끝까지 무료 */
function contBtn() {
  const B = opts.bonus; if (!B || G.cont) return '';
  const n = B.coins();
  return n > 0 ? '<button type="button" class="p4" data-k="c">🪙 코인 1개로 이어하기 (보유 ' + n + ')</button>'
    : '<p class="p5">🪙 코인이 있으면 여기서 이어할 수 있어요. 코인은 매일 <b>출석체크</b>로 1개씩 무료!</p>';
}
function cont() {
  if (!G || G.mode !== 'over' || G.cont || !opts.bonus || !opts.bonus.spend()) return false;
  G.cont = 1; G.mode = 'play'; window.__toastHold = true; G.ldT = undefined; G.lives = 3; G.dead = 0; G.inv = 3; G.px = W / 2; G.py = H - 70; G.eb = []; G.beams = []; G.bombs = Math.max(G.bombs, 2);
  if (ptr && !ptr.mouse) { ptr.sx = ptr.tx; ptr.sy = ptr.ty; ptr.px = G.px; ptr.py = G.py; }
  G.texts.push({ x: W / 2, y: H * .45, t: 0, s: 'CONTINUE!', col: C.ye, big: 1 }); SFX.life();
  panel.hidden = true; panel.onclick = null; last = performance.now(); return true;
}
function fs() {
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return;
  const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return;
  try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { const wide = innerWidth > innerHeight * 1.15; if (!wide || bigOn()) { try { screen.orientation.lock(wide ? 'landscape' : 'portrait').catch(() => {}); } catch (e) {} } layout(); }).catch(() => {}); } catch (e) {} // 지금 방향으로 고정(작은 화면을 고른 가로면 고정 안 함 → 단추로 다시 큰 화면을 고를 수 있게)
}
function open() {
  ov.hidden = false; document.documentElement.style.overflow = 'hidden';
  applySkins();
  fs(); layout(); audioInit(); paused = false; panel.hidden = true; newGame();
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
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
function close() {
  twoTapClear();
  cancelAnimationFrame(raf); ov.hidden = true; window.__toastHold = false; document.documentElement.style.overflow = ''; panel.hidden = true;
  if (A.ctx) A.ctx.suspend();
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
  const r = G && G.result; opts.onExit(r || null); G = null; paused = false;
}
function warm() { // 시작 전에 글꼴·스프라이트·경로를 미리 준비 → 첫 프레임 끊김 방지
  RES = clamp(Math.ceil(fitBox(innerWidth, innerHeight).s * dprFor(innerWidth, innerHeight)), 2, 4); SP = buildSprites(); // layout() 과 같은 식(큰 화면이면 눕힌 판 배율) → 첫 판에서 그림을 다시 만들지 않음
  try { document.fonts && document.fonts.load('10px "Press Start 2P"'); document.fonts && document.fonts.load('16px "Black Han Sans"', '별빛'); } catch (e) {}
  ENTRY.forEach(f => f(1)); try { BG = buildBg(); } catch (e) { BG = null; }
}
window.StarlightGame = {
  boot(o) {
    opts = o; window.KST_SL = o.day; if (!ov) { mkDom(); warm(); }
    const api = { open };
    if (DEBUG) window.__sl = { open, G: () => G, step(dt) { update(dt); }, D: () => G.D, stage(n) { startStage(n); }, god(b) { G.god = b; }, pause, close, bomb, give(k) { takeCap({ k, x: G.px, y: G.py }); }, bgAll() { G.bgo = BG.map((b, i) => ({ b, x: 95 + (i % 2) * 170, y: 110 + Math.floor(i / 2) * 140, v: 0, sc: .62, a: .95, rot: 0 })); }, draw: () => draw() };
    return api;
  },
};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy = () => { try { return !!(G && G.mode === 'play' && G.lives > 0); } catch (e) { return false; } };
})();

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 별똥별 피하기 v2 — 5락실 오리지널 (2026-11-14 디자인 개편)
   규칙·점수는 1판과 같다: 별똥별에 닿으면 끝, 0.1초마다 1점, 노란 별 +50점, 매일 같은 판(seeded('dodge'+KST)).
   바뀐 것은 겉모습: 전체 화면, 고정 폭 경기장(기기마다 같은 넓이), 미리 그린 스프라이트, 불꽃 꼬리·입자·흔들림, 효과음·배경음, 결과 화면.
   그림·소리·음악 모두 코드로 생성. 특정 기존 게임의 이름·캐릭터·그림·음악을 쓰지 않는다. */
window.__toastTop = 1; // 비행기가 화면 아래라 게임 중 사이트 알림은 위쪽에(build.py Bonus.toast)
(function () {
'use strict';
const DEBUG = /dgdebug/.test(location.hash);
const STEP = 1 / 60, FW = 400, PR = 11; // 경기장 폭(논리 단위), 주인공 판정 반지름
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FONT_N = '"Press Start 2P",monospace', FONT_K = '"Black Han Sans",system-ui,sans-serif';
const C = { cy: '#22d3ee', pk: '#ff3d9a', ye: '#ffd23f', gr: '#3ddc84', pu: '#b06bff', or: '#ff8a3d', rd: '#ff4d4d' };

/* ---------- 소리(웹오디오 합성) ---------- */
const A = { ctx: null, master: null, mus: null, muted: false, next: 0, step: 0, last: {}, bq: [] };
try { A.muted = localStorage.getItem('dg_mute') === '1'; } catch (e) {}
function audioInit() {
  if (A.ctx) { if (A.ctx.state!=='running') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : .45; A.master.connect(A.ctx.destination); A.mus = A.ctx.createGain(); A.mus.gain.value = .3; A.mus.connect(A.master); } catch (e) { A.ctx = null; }
}
function tone(type, f, t, a, dur, f2, dest) {
  if (!A.ctx) return; const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(dest || A.master); o.start(t); o.stop(t + dur + .02);
}
function noise(t, a, dur, hp) {
  if (!A.ctx) return; const n = Math.floor(A.ctx.sampleRate * dur), b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); s.buffer = b; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || 900; g.gain.value = a;
  s.connect(f); f.connect(g); g.connect(A.master); s.start(t);
}
function sfx(k) {
  if (!A.ctx || A.muted) return; const t = A.ctx.currentTime; if (A.last[k] && t - A.last[k] < .05) return; A.last[k] = t;
  if (k === 'star') [988, 1319, 1760].forEach((f, i) => tone('sine', f, t + i * .05, .14, .18));
  else if (k === 'near') noise(t, .12, .16, 2400);
  else if (k === 'near1' || k === 'near2' || k === 'near3') tone('triangle', 880 * (1 + (+k[4] - 1) * .26), t, .1, .12, 1400 * (1 + (+k[4] - 1) * .26));
  else if (k === 'hit') { tone('square', 160, t, .2, .25, 60); noise(t, .25, .18); }
  else if (k === 'lvl') [523, 784, 1047].forEach((f, i) => tone('triangle', f, t + i * .06, .12, .16));
  else if (k === 'boom') { noise(t, .5, .9); tone('sawtooth', 220, t, .22, .8, 35); }
  else if (k === 'go') [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, t + i * .06, .12, .18));
  else if (k === 'best') [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, t + i * .08, .15, .28));
}
// 배경음: 마이너 신스 베이스 + 아르페지오. 속도 단계가 오를수록 빨라진다(연출만).
const PROG = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]];
function music(lv) {
  if (!A.ctx || A.muted) return; const bpm = 112 + Math.min(36, (lv - 1) * 4), st = 60 / bpm / 4, now = A.ctx.currentTime;
  if (A.next < now) A.next = now + .05;
  while (A.next < now + .2) {
    const s = A.step % 16, ch = PROG[Math.floor(A.step / 16) % 4], t = A.next, mf = n => 440 * Math.pow(2, (n - 69) / 12);
    if (s % 4 === 0) { tone('sine', mf(ch[0] - 12), t, .5, .28, null, A.mus); if (A.bq.length < 16) A.bq.push(t); } // 박자 시각(화면 맥동용)
    if (s % 2 === 0) tone('triangle', mf(ch[1 + (s >> 1) % 3] + 12), t, .08, .12, null, A.mus);
    if (lv >= 3 && s % 2 === 1) tone('square', mf(ch[1 + ((s >> 1) + 1) % 3] + 24), t, .025, .07, null, A.mus);
    if (s === 0 || s === 8 || (lv >= 5 && s === 12)) tone('sine', 130, t, .45, .12, 45, A.mus);
    if (s === 4 || s === 12) noise(t, .05, .06, 5000);
    A.next += st; A.step++;
  }
}

/* ---------- 스프라이트(미리 그림) ---------- */
let SP = null, RES = 2;
function mkc(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function glow(col, r, core) {
  const sz = r * 2 * RES, cv = mkc(sz, sz), c = cv.getContext('2d'), g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(core || .2, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, sz, sz);
  return { cv, h: r };
}
// 별똥별 모양(꾸미기, 판정 크기는 같음): ''=불꽃 운석, ice=얼음 운석, candy=사탕 별똥별
const RKS = {
  '': { tail: ['#fff4c0', '#ffb347', '#ff5a1f', 'rgba(255,40,80,0)'], glow: '#ff7a2f', ember: ['#ffd27a', '#ff8a3d', '#ff5a3d'] },
  ice: { tail: ['#ffffff', '#bff0ff', '#4fb8ff', 'rgba(60,120,255,0)'], glow: '#7fd8ff', ember: ['#ffffff', '#bff0ff', '#7fd8ff'] },
  candy: { tail: ['#ffffff', '#ffb3e6', '#ff5fc8', 'rgba(176,107,255,0)'], glow: '#ff7ad9', ember: ['#ffd23f', '#7fffd4', '#ff9ee8', '#b06bff'] },
  ring: { tail: ['#ffffff', '#d9c8ff', '#8a6bff', 'rgba(60,40,200,0)'], glow: '#9b7bff', ember: ['#ffffff', '#ffd23f', '#b9a4ff'], up: 1 },
  dokk: { tail: ['#f4ffff', '#8ff4ff', '#1f8dff', 'rgba(50,60,230,0)'], glow: '#2f9dff', ember: ['#ffffff', '#8ff4ff', '#4fa0ff', '#7dffd6'], up: 1 }, // up: 얼굴·고리가 있어 빙글빙글 돌리지 않고 좌우로만 흔듦
};
const R0 = 24; // 스프라이트 기준 반지름
function lumpy(c, r, seed, n, amp) {
  c.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = 1 - amp + amp * (.5 + .5 * Math.sin(seed * 7.1 + i * 2.3) * Math.cos(seed * 3.7 + i * 1.3)); c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }
  c.closePath();
}
// 도깨비불: 소용돌이치는 푸른 불덩이 + 심술궂은 얼굴 6가지. 몸통은 판정 반지름(r)을 꽉 채우고 불꽃 혀도 그 안에서만 날린다
function dokkFire(c, r, v) {
  const n = Math.round(v / 1.37), sp = n % 2 ? -1 : 1, TAU = 6.2832;
  // 바깥 불꽃 혀: 한쪽으로 휘어 도는 갈고리 모양 9개
  const tongue = (a, r0, r1, w, col) => { c.save(); c.rotate(a); c.scale(sp, 1); c.beginPath(); c.moveTo(-w, -r0); c.quadraticCurveTo(-w * .9, -r0 - (r1 - r0) * .7, w * 1.5, -r1); c.quadraticCurveTo(w * .5, -r0 - (r1 - r0) * .4, w, -r0 + r * .06); c.closePath(); c.fillStyle = col; c.fill(); c.restore(); };
  const len = i => .9 + .17 * Math.abs(Math.sin(i * 2.4 + v * 1.7)), off = i => .16 * Math.sin(i * 1.9 + v); // 혀마다 길이·자리가 달라 톱니로 안 보이게
  for (let i = 0; i < 9; i++) tongue(i / 9 * TAU + v + off(i), r * .6, r * len(i), r * (.2 + .1 * Math.abs(Math.sin(i * 1.3 + v))), i % 3 ? '#2a55e8' : '#3a2fc4');
  for (let i = 0; i < 9; i++) tongue(i / 9 * TAU + v + .34 + off(i + 4), r * .58, r * (len(i + 5) - .13), r * (.15 + .07 * Math.abs(Math.cos(i * 1.7 + v))), i % 3 === 1 ? '#5effd8' : '#25b4ff');
  // 불 심지: 아래쪽이 하얗게 달아오른 공
  let g = c.createRadialGradient(0, r * .26, r * .05, 0, 0, r * .84);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.28, '#c9fdff'); g.addColorStop(.55, '#5fdcff'); g.addColorStop(.82, '#1f8dff'); g.addColorStop(1, '#2340d8');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.fill();
  // 안쪽 소용돌이 결
  c.save(); c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.clip(); c.lineCap = 'round';
  for (let k = 0; k < 5; k++) { c.strokeStyle = k % 2 ? 'rgba(255,255,255,.5)' : 'rgba(26,86,230,.55)'; c.lineWidth = r * (k % 2 ? .05 : .09); c.beginPath(); for (let q = 0; q <= 1; q += .1) { const a = sp * (q * 1.5) + k * 1.257 + v, rr = r * (.8 - q * .34); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); }
  c.restore();
  // 얼굴: 치켜뜬 눈 + 삐죽한 입. 어두운 남색이라 작은 크기에서도 읽힌다
  const ink = '#0c1452', eh = n % 3 === 1 ? .6 : 1; c.fillStyle = ink;
  for (const sd of [-1, 1]) { c.save(); c.translate(sd * r * .3, -r * .1); c.scale(sd, 1); c.rotate(.12); c.beginPath(); c.moveTo(-r * .2, -r * .04); c.quadraticCurveTo(r * .02, -r * .2 * eh, r * .25, -r * .27 * eh); c.quadraticCurveTo(r * .24, r * .15, r * .01, r * .14); c.quadraticCurveTo(-r * .16, r * .12, -r * .2, -r * .04); c.closePath(); c.fill();
    c.fillStyle = '#ffe45c'; c.beginPath(); c.ellipse(r * .03, -r * .01, r * .075, r * .095 * eh, 0, 0, 7); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(r * .02, 0, r * .035, 0, 7); c.fill(); c.restore(); c.fillStyle = ink; }
  if (n % 3 === 2) { c.beginPath(); c.ellipse(0, r * .36, r * .14, r * .17, 0, 0, 7); c.fill(); c.fillStyle = '#ff6f8e'; c.beginPath(); c.ellipse(0, r * .45, r * .08, r * .07, 0, 0, 7); c.fill(); } // 놀란 입
  else { c.beginPath(); c.moveTo(-r * .38, r * .22); c.quadraticCurveTo(0, r * .42, r * .38, r * .2); c.quadraticCurveTo(r * .24, r * .62, 0, r * .6); c.quadraticCurveTo(-r * .26, r * .6, -r * .38, r * .22); c.fill(); // 씩 웃는 입 + 송곳니
    c.fillStyle = '#ffffff'; for (const q of [-.2, .2]) { c.beginPath(); c.moveTo(q * r - r * .075, r * .3); c.lineTo(q * r + r * .075, r * .3); c.lineTo(q * r, r * .47); c.fill(); } }
  c.fillStyle = '#ffffffb0'; c.beginPath(); c.ellipse(-r * .34, -r * .47, r * .17, r * .07, -.6, 0, 7); c.fill();
}
/* ── 별똥별 꾸미기 그림(2026-12-28 새로 그림): 얼음=속이 비치는 결정, 사탕=과자 6가지, 고리 행성=픽셀마다 빛을 계산한 행성 6개. 크기·판정 동일 ── */
const ROCKS = (() => {
  const TAU = 6.2832, INK = '#1c1230', hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const css = (q, a = 1) => `rgba(${q[0] | 0},${q[1] | 0},${q[2] | 0},${a})`, rnd = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const stops = (g, s) => { s.forEach((q, i) => typeof q === 'string' ? g.addColorStop(i / (s.length - 1), q) : g.addColorStop(q[0], q[1])); return g; };
  const lg = (c, a, b, d, e, s) => stops(c.createLinearGradient(a, b, d, e), s), rg = (c, a, b, r, s, fa = a, fb = b) => stops(c.createRadialGradient(fa, fb, 0, a, b, r), s);
  const ov = (c, a, b, rx, ry, f, r) => { c.beginPath(); c.ellipse(a, b, rx, ry, r || 0, 0, TAU); c.fillStyle = f; c.fill(); };
  // 3차원 값 잡음(행성 무늬)
  const nz = (() => { const P = new Uint8Array(512), V = new Float32Array(256); let s = 4242; const R1 = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) { P[i] = i; V[i] = R1(); } for (let i = 255; i > 0; i--) { const j = Math.floor(R1() * (i + 1)), q = P[i]; P[i] = P[j]; P[j] = q; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const f = t => t * t * (3 - 2 * t), l = (p, q, t) => p + (q - p) * t; return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z), a = P[X & 255], b = P[X + 1 & 255], aa = P[a + (Y & 255)], ab = P[a + (Y + 1 & 255)], ba = P[b + (Y & 255)], bb = P[b + (Y + 1 & 255)], z0 = Z & 255, z1 = Z + 1 & 255; return l(l(l(V[P[aa + z0]], V[P[ba + z0]], u), l(V[P[ab + z0]], V[P[bb + z0]], u), v), l(l(V[P[aa + z1]], V[P[ba + z1]], u), l(V[P[ab + z1]], V[P[bb + z1]], u), v), w); }; })();
  const fbm = (x, y, z, o) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * nz(x, y, z); n += a; a *= .5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.9; } return s / n; };
  // 공 한 알: f(x,y,z,d)가 [r,g,b]를 돌려준다
  const orb = (c, r, f) => { const n = Math.max(20, Math.ceil(r * 2 * RES)), o = mkc(n, n), g = o.getContext('2d'), im = g.createImageData(n, n), D = im.data; for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const X = (i + .5) / n * 2 - 1, Y = (j + .5) / n * 2 - 1, d = Math.sqrt(X * X + Y * Y), e = Math.min(1, (1 - d) * n / 2 + .5); if (e <= 0) continue; const q = f(X, Y, d < 1 ? Math.sqrt(1 - d * d) : 0, d); D[k] = q[0]; D[k + 1] = q[1]; D[k + 2] = q[2]; D[k + 3] = 255 * e; } g.putImageData(im, 0, 0); c.drawImage(o, -r, -r, r * 2, r * 2); };
  const cvs = (h, fn) => { const sz = h * 2 * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES); c.lineJoin = c.lineCap = 'round'; fn(c); return { cv, h }; };
  const R = R0, OWN = {};

  /* 얼음: 결정 조각이 삐죽한 덩어리. 깎인 면마다 밝기가 다르고, 속에 얼어붙은 것이 하나씩 비친다 */
  const pol = (c, p) => { c.beginPath(); for (const q of p) c.lineTo(q[0], q[1]); c.closePath(); };
  const FROZEN = [
    c => { c.strokeStyle = '#ffffff'; c.lineWidth = 1.3; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -9); c.moveTo(-2.4, -8); c.lineTo(0, -5.6); c.lineTo(2.4, -8); c.moveTo(-2, -4.6); c.lineTo(0, -2.8); c.lineTo(2, -4.6); c.stroke(); c.restore(); } }, // 눈꽃
    c => { c.rotate(-.3); c.fillStyle = '#ff7a3a'; c.beginPath(); c.moveTo(-8.4, 0); c.quadraticCurveTo(-2, -7, 5, -1); c.lineTo(9.6, -5); c.lineTo(8.4, 0); c.lineTo(9.6, 5); c.lineTo(5, 1); c.quadraticCurveTo(-2, 7, -8.4, 0); c.fill(); c.fillStyle = '#ffd9b0'; c.beginPath(); c.moveTo(-6, 1.6); c.quadraticCurveTo(-1, 5, 3.4, 1.4); c.quadraticCurveTo(-1, 2.4, -6, 1.6); c.fill(); ov(c, -4.8, -1, 1.5, 1.6, '#fff'); ov(c, -5, -1, .8, .9, '#241030'); c.fillStyle = '#ffb070'; c.beginPath(); c.moveTo(-1.6, -4.4); c.quadraticCurveTo(1.4, -8.4, 3.6, -3); c.fill(); }, // 금붕어
    c => { for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); ov(c, 0, -4.8, 3.3, 4.3, i % 2 ? '#ff9ac8' : '#ffb3d6'); c.restore(); } ov(c, 0, 0, 2.6, 2.6, '#ffe27a'); }, // 벚꽃
    c => { for (const [a, b, r] of [[-4, 3, 3.6], [3, 4.4, 2.5], [1, -3, 4.4], [-5, -4.6, 1.9], [6.4, -1, 1.7]]) { ov(c, a, b, r, r, 'rgba(255,255,255,.35)'); c.strokeStyle = '#ffffff'; c.lineWidth = .9; c.stroke(); ov(c, a - r * .3, b - r * .36, r * .24, r * .2, '#fff'); } }, // 공기 방울
    c => { c.lineWidth = 3.2; for (const [col, w] of [['#8a5a3c', 4.6], ['#e8bd8c', 2.9]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let a = 0; a < 13; a += .3) { const r = .9 + a * .62; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } c.strokeStyle = '#8a5a3c'; c.lineWidth = .8; for (let a = 6.6; a < 13; a += .52) { const r = .9 + a * .62; c.beginPath(); c.moveTo(Math.cos(a) * (r - 1.2), Math.sin(a) * (r - 1.2)); c.lineTo(Math.cos(a) * (r + 1.2), Math.sin(a) * (r + 1.2)); c.stroke(); } }, // 조개 화석
    c => { c.strokeStyle = '#b9780f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(1, 6, -1.6, 9.4); c.stroke(); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4 + .5); c.fillStyle = i % 2 ? '#ffc83a' : '#ffe58a'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-6, -3, -4.4, -9, 0, -6.6); c.bezierCurveTo(4.4, -9, 6, -3, 0, 0); c.fill(); c.restore(); } }, // 금빛 네 잎 클로버(초록 = 안전이라 금색으로)
  ];
  function ice(c, v) {
    const n = 8 + (v % 3), out = [], inn = [], q = v * 1.7;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + q + rnd(v * 9 + i) * .6, L = R * (.94 + rnd(v * 5 + i) * .1), w = .17 + rnd(v * 3 + i) * .06; c.save(); c.rotate(a); const p = [[-R * w, 0], [-R * w * .9, -L * .78], [0, -L], [R * w * .9, -L * .74], [R * w, 0]]; pol(c, p); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.fillStyle = lg(c, -R * w, 0, R * w, 0, ['#f4feff', '#9fe2ff', '#3f8fe0']); c.fill(); c.strokeStyle = '#ffffffd0'; c.lineWidth = .8; c.beginPath(); c.moveTo(-R * w * .2, 0); c.lineTo(-R * w * .2, -L * .84); c.lineTo(0, -L); c.stroke(); c.restore(); } // 삐져나온 조각
    for (let i = 0; i < n; i++) { const a = i / n * TAU + q + (rnd(v * 7 + i) - .5) * .3, r = R * (.8 + rnd(v * 11 + i) * .14); out.push([Math.cos(a) * r, Math.sin(a) * r, a]); const b = a + TAU / n / 2, s = R * (.46 + rnd(v * 13 + i) * .1); inn.push([Math.cos(b) * s, Math.sin(b) * s, b]); }
    pol(c, out); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = '#5fb4ee'; c.fill(); const A = hx('#ffffff'), B = hx('#a8e6ff'), D = hx('#2f78d2'), E = hx('#1c3f9c');
    const fac = (p, a, k) => { const t = clamp(.5 + .42 * Math.cos(a + 2.3) + (k - .5) * .42, 0, 1); pol(c, p); c.fillStyle = css(t > .55 ? mx(B, A, (t - .55) / .45) : t > .25 ? mx(D, B, (t - .25) / .3) : mx(E, D, t / .25)); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .6; c.stroke(); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, h = (i + n - 1) % n; fac([out[i], out[j], inn[i]], inn[i][2], rnd(v * 17 + i)); fac([out[i], inn[i], inn[h]], out[i][2], rnd(v * 19 + i)); }
    pol(c, inn); c.fillStyle = rg(c, 0, 0, R * .6, ['#eafcff', '#9fdcff', '#4f9fe8']); c.fill(); c.save(); c.clip(); c.globalAlpha = .92; c.scale(1.08, 1.08); FROZEN[v](c); c.restore(); c.save(); pol(c, inn); c.clip(); c.fillStyle = lg(c, -R * .5, -R * .5, R * .5, R * .5, ['rgba(255,255,255,.62)', [.4, 'rgba(210,245,255,.16)'], [.6, 'rgba(190,235,255,.3)'], 'rgba(120,190,255,.34)']); c.fillRect(-R, -R, R * 2, R * 2); c.restore(); pol(c, inn); c.strokeStyle = '#ffffffd8'; c.lineWidth = 1; c.stroke();
    pol(c, out); c.strokeStyle = '#e8fbff'; c.lineWidth = 1.1; c.stroke(); for (let i = 0; i < 3; i++) { const p = out[(i * 3 + v) % n]; ov(c, p[0] * .97, p[1] * .97, 1.3, 1.3, '#fff'); }
  }

  /* 사탕: 막대사탕 소용돌이 · 박하 · 무지개 왕사탕 · 도넛 · 설탕 젤리 · 마카롱 (빛은 안 도는 광택 그림이 맡음) */
  const rim = (c, col) => { c.beginPath(); c.arc(0, 0, R - 1.3, 0, TAU); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(0, 0, R - 3, 0, TAU); c.strokeStyle = col; c.lineWidth = 1.1; c.stroke(); };
  const limb = (q, d) => mx(q, [70, 8, 60], .5 * sm(.55, 1, d)), SPK = ['#ffe25a', '#5fe9d0', '#ffffff', '#ff5f8f', '#7fa8ff', '#ffa14a'];
  const sprinkle = (c, a, b, r, col, w = 5, h = 1.9) => { c.save(); c.translate(a, b); c.rotate(r); c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, h / 2); else c.rect(-w / 2, -h / 2, w, h); c.fillStyle = col; c.fill(); c.restore(); };
  const CANDY = [
    c => { const P = [[255, 246, 251], [255, 96, 178], [255, 170, 214]]; orb(c, R - 2, (x, y, z, d) => { const a = Math.atan2(y, x) / TAU * 3 + Math.pow(d, .8) * 3.1, t = ((a % 1) + 1) % 1, e = .06, k = t < .42 ? mx(P[0], P[1], sm(.42 - e, .42, t)) : t < .84 ? mx(P[1], P[2], sm(.84 - e, .84, t)) : mx(P[2], P[0], sm(1 - e, 1, t)); return limb(k, d); }); rim(c, '#ffd6ee'); },
    c => { orb(c, R - 2, (x, y, z, d) => { const a = Math.atan2(y, x) / TAU * 6 + d * .9, t = Math.abs(((a % 1) + 1) % 1 - .5) * 2, k = mx([255, 255, 255], [238, 34, 78], sm(.44, .56, t)); return limb(d < .13 ? mx([255, 255, 255], k, sm(.09, .13, d)) : k, d); }); rim(c, '#ffc9d6'); },
    c => { const L = ['#ff6b8a', '#ffb347', '#ffe866', '#5fe39a', '#48c8f5', '#b07bff'].map(hx); orb(c, R - 2, (x, y, z, d) => { const p = Math.acos(clamp(x * -.34 + y * -.3 + z * .89, -1, 1)), th = Math.atan2(y * .95 + z * .3, x * .94 + z * .34) + p * 1.5, t = ((th / TAU * 6) % 6 + 6) % 6, i = Math.floor(t), f = t - i, k = mx(L[i], L[(i + 1) % 6], sm(.88, 1, f)); return limb(mx(k, [255, 255, 255], .95 * (1 - sm(.1, .18, f)) * (1 - sm(1.5, 2, p)) + (p < .22 ? .7 : 0)), d); }); rim(c, '#ffffff'); },
    c => { ov(c, 0, 0, R - 1.2, R - 1.2, INK); ov(c, 0, 0, R - 2.6, R - 2.6, rg(c, 0, 0, R, ['#8a4a1c', [.32, '#c07a34'], [.62, '#f0b86a'], '#c98238'])); c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = R * (.8 + .045 * Math.sin(a * 7) + .03 * Math.sin(a * 11 + 1)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = rg(c, 0, 0, R * .86, [[0, '#ff4fa2'], [.36, '#ff7cc0'], [.62, '#ffb0dc'], [.9, '#ff6ab4'], '#e23c8e']); c.fill(); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = R * (.45 + rnd(i) * .27); sprinkle(c, Math.cos(a) * r, Math.sin(a) * r, rnd(i + 40) * 3.1, SPK[i % 6]); } ov(c, 0, 0, R * .28, R * .28, '#7a3f16'); ov(c, 0, 0, R * .235, R * .235, rg(c, 0, 0, R * .24, ['#241030', '#4a2410'])); c.beginPath(); c.arc(0, 0, R * .3, 0, TAU); c.strokeStyle = '#ffd0ea'; c.lineWidth = 1.2; c.stroke(); },
    c => { const p = k => { c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, r = (R - k) * (.905 + .095 * Math.cos(a * 6)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }; p(0); c.fillStyle = INK; c.fill(); p(1.6); c.fillStyle = rg(c, 0, 0, R, ['#e8d4ff', '#b77dff', '#8a45ee', '#5a1fb8']); c.fill(); c.save(); p(1.6); c.clip(); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6 + TAU / 12); c.strokeStyle = 'rgba(74,16,150,.42)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -R * .34); c.lineTo(0, -R); c.stroke(); c.restore(); } for (let i = 0; i < 130; i++) { const a = rnd(i + 3) * TAU, r = Math.sqrt(rnd(i + 77)) * R * .95, z = .5 + rnd(i + 200) * .75; c.fillStyle = i % 4 ? 'rgba(255,255,255,.85)' : 'rgba(255,220,255,.95)'; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a * 3); c.fillRect(-z, -z, z * 2, z * 2); c.restore(); } c.restore(); ov(c, 0, 0, R * .24, R * .24, rg(c, 0, 0, R * .24, ['#f4e6ff', '#a45cf4'])); },
    c => { const sh = (y0, s) => { c.beginPath(); c.moveTo(-R * .93, y0); c.bezierCurveTo(-R * .95, y0 + s * R * .62, -R * .42, y0 + s * R * .8, 0, y0 + s * R * .8); c.bezierCurveTo(R * .42, y0 + s * R * .8, R * .95, y0 + s * R * .62, R * .93, y0); c.closePath(); }; c.save(); for (const s of [-1, 1]) { sh(s * R * .15, s); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); } c.fillStyle = INK; c.fillRect(-R * .93, -R * .24, R * 1.86, R * .48); c.restore(); c.fillStyle = lg(c, 0, -R * .16, 0, R * .16, ['#ffd3ea', '#ff7fbf', '#e2559a']); c.beginPath(); if (c.roundRect) c.roundRect(-R * .84, -R * .17, R * 1.68, R * .34, 5); else c.rect(-R * .84, -R * .17, R * 1.68, R * .34); c.fill(); for (const s of [-1, 1]) { sh(s * R * .15, s); c.fillStyle = lg(c, 0, s * R * .95, 0, s * R * .12, ['#e2f7ff', '#86d6ff', '#3a9fe6']); c.fill(); c.fillStyle = '#c4efff'; for (let i = 0; i < 15; i++) ov(c, -R * .86 + i * R * .123, s * R * (.155 + rnd(i) * .03), 1.5, 1.3, i % 2 ? '#b4ebff' : '#7cc9f2'); } sprinkle(c, -5, -R * .62, .5, '#ff7fbf'); sprinkle(c, 6, -R * .56, -.6, '#ffe25a'); sprinkle(c, 1, -R * .76, .1, '#ffffff'); },
  ];

  /* 고리 행성: 왼쪽 위에서 빛을 받는 행성 + 뒤로 돌아가는 고리(고리 그림자까지) */
  const PL = [
    { ring: ['#fff0c0', '#e8b45c', '#a86a2a'], til: -.42, f: (x, y, z) => { const b = y + (fbm(x * 2.2, y * 5, z * 2.2, 3) - .5) * .2, t = .5 + .5 * Math.sin(b * 15); return mx(mx(hx('#c9853c'), hx('#ffe6ae'), t), hx('#8a4a24'), .55 * sm(.6, .75, nz(1, b * 9, 3))); } },
    { ring: ['#ffffff', '#8fe4ff', '#3f7fe0'], til: .36, f: (x, y, z) => { const w = fbm(x * 2.4 + 4, y * 4.6, z * 2.4, 4), t = sm(.3, .7, w); return mx(mx(hx('#1f62d8'), hx('#6fd4ff'), t), [255, 255, 255], sm(.62, .74, fbm(x * 3 + 9, y * 9, z * 3, 3))); } },
    { ring: ['#ffd0a0', '#ff8a4a', '#7a2a1c'], til: -.3, dots: 1, f: (x, y, z) => { const n = fbm(x * 3.2, y * 3.2, z * 3.2 + 5, 4), k = Math.abs(fbm(x * 2.6 + 8, y * 2.6, z * 2.6, 4) - .5), base = mx(hx('#3a1420'), hx('#8a3a30'), n); return k < .045 ? mx(hx('#fff0a0'), hx('#ff5a1a'), k / .045) : mx(mx(hx('#ff5a1a'), base, sm(.045, .1, k)), base, .4); } },
    { ring: ['#ffe0ff', '#d08aff', '#6a3ad8'], til: .5, dbl: 1, f: (x, y, z) => { const dx = x - .3, dy = (y - .22) * 1.7, sp = Math.exp(-(dx * dx + dy * dy) * 9), b = y + (fbm(x * 2 + 2, y * 4, z * 2, 3) - .5) * .28 + sp * .3 * Math.sin(Math.atan2(dy, dx) * 2 + sp * 7), t = .5 + .5 * Math.sin(b * 12); return mx(mx(hx('#5a2fc0'), hx('#d9a8ff'), t), hx('#ff8ad0'), sm(.35, .8, sp)); } },
    { ring: ['#e4f4ff', '#8fc8ff', '#2f6ac0'], til: -.5, f: (x, y, z) => { const n = fbm(x * 2.1 + 3, y * 2.1 + 1, z * 2.1, 5), land = sm(.52, .56, n), cl = sm(.56, .68, fbm(x * 2.6 + 20, y * 4.4, z * 2.6, 4)); return mx(mx(mx(hx('#0f4fae'), hx('#2fa8e8'), sm(.3, .52, n)), mx(hx('#4fc45a'), hx('#c9b45a'), sm(.6, .74, n)), land), [255, 255, 255], cl * .92); } },
    { ring: ['#fff4d8', '#ffc0dc', '#a868d8'], til: .28, f: (x, y, z) => { const w = fbm(x * 1.8, y * 1.8 + 7, z * 1.8, 4), q = fbm(x * 2.4 + w * 2.4, y * 3 + w, z * 2.4, 4); return mx(mx(hx('#e8508e'), hx('#ffc2b0'), sm(.3, .62, q)), hx('#fff4d8'), sm(.58, .74, q)); } },
  ];
  function planet(c, v) {
    const P = PL[v], r = R * .8, L = [-.52, -.6, .61], S = Math.sin(P.til), K = Math.cos(P.til), bands = P.dbl ? [[1.18, .13, 0, .95], [1.36, .05, 1, .7], [1.49, .12, 1, 1]] : [[1.15, .1, 2, .9], [1.27, .13, 0, 1], [1.38, .07, 1, .95], [1.5, .1, 1, .8]];
    const ring = back => { c.save(); c.rotate(P.til); const a0 = back ? Math.PI : 0, a1 = back ? TAU : Math.PI; if (P.dots) { for (let i = 0; i < 46; i++) { const a = a0 + (i + rnd(i)) / 46 * Math.PI, q = r * (1.16 + rnd(i + 9) * .36), z = .8 + rnd(i + 31) * 1.7; ov(c, Math.cos(a) * q, Math.sin(a) * q * .3, z + .8, z * .8 + .8, INK); ov(c, Math.cos(a) * q, Math.sin(a) * q * .3, z, z * .8, back ? '#8a4a3a' : i % 3 ? '#ffb27a' : '#ffe0b0'); } c.restore(); return; }
      c.lineCap = 'butt'; c.scale(1, .32); const arc = (q, w, f, al) => { c.globalAlpha = al; c.strokeStyle = f; c.lineWidth = r * w; c.beginPath(); c.arc(0, 0, r * q, a0 - (back ? 0 : .03), a1 + (back ? 0 : .03)); c.stroke(); }; arc(1.33, .52, INK, .92);
      for (const [q, w, i, al] of bands) arc(q, w, back ? css(mx(hx(P.ring[i]), [34, 18, 80], .4)) : lg(c, -r * 1.5, 0, r * 1.5, 0, [P.ring[i], [.3, css(mx(hx(P.ring[i]), [255, 255, 255], .5))], [.62, P.ring[i]], css(mx(hx(P.ring[i]), [40, 20, 80], .3))]), al); c.restore(); };
    ring(1); ov(c, 0, 0, r + 3.2, r + 3.2, 'rgba(226,206,255,.92)'); ov(c, 0, 0, r + 1.2, r + 1.2, INK);
    orb(c, r, (x, y, z, d) => { const q = P.f(x * K + y * S, -x * S + y * K, z), li = x * L[0] + y * L[1] + z * L[2], ry = -x * S + y * K, rs = Math.exp(-Math.pow((ry - .2) / .075, 2)) * .5, k = sm(-.28, .82, li) * (1 - rs); let o = mx(mx(q, [60, 40, 130], .42), mx(q, [255, 255, 255], .16 * sm(.6, 1, li)), k); const a = sm(.72, 1, d); return mx(o, mx(hx(P.ring[1]), [255, 255, 255], .35), a * .62 * sm(-.2, .7, li)); });
    ov(c, -r * .42, -r * .46, r * .2, r * .1, 'rgba(255,255,255,.75)', -.7); ring(0);
  }

  /* 안 도는 광택(왼쪽 위 빛, 오른쪽 아래 그늘): 도는 별똥별 위에 그대로 얹음 */
  const gloss = kind => cvs(R + 3, c => { if (kind === 'ice') { c.beginPath(); c.arc(0, 0, R * .8, 0, TAU); c.clip(); c.fillStyle = lg(c, -R, -R, R, R, ['rgba(255,255,255,.5)', [.34, 'rgba(255,255,255,0)'], [.64, 'rgba(10,30,120,0)'], 'rgba(10,30,120,.42)']); c.fillRect(-R, -R, R * 2, R * 2); ov(c, -R * .4, -R * .46, R * .24, R * .08, '#ffffffe8', -.75); return; }
    c.beginPath(); c.arc(0, 0, R - 2.2, 0, TAU); c.clip(); c.fillStyle = rg(c, R * .1, R * .14, R * 1.14, ['rgba(80,0,70,0)', [.7, 'rgba(80,0,70,0)'], 'rgba(60,0,70,.55)'], -R * .24, -R * .3); c.fillRect(-R, -R, R * 2, R * 2); c.fillStyle = rg(c, -R * .34, -R * .4, R * .62, ['rgba(255,255,255,.6)', 'rgba(255,255,255,0)']); c.fillRect(-R, -R, R * 2, R * 2); ov(c, -R * .4, -R * .5, R * .24, R * .115, '#fffffff2', -.68); ov(c, -R * .64, -R * .2, R * .07, R * .055, '#ffffffd8'); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R * .78, .4, 1.1); c.stroke(); });

  /* 꼬리: 얼음=서리 안개와 눈꽃, 사탕=꼬인 리본과 스프링클, 고리 행성=별가루 */
  function tail(kind, v) {
    const w = R * 2, h = R * 8, cv = mkc(w * RES, h * RES), c = cv.getContext('2d'); c.scale(RES, RES); c.lineCap = 'round'; const col = RKS[kind].tail, X0 = w / 2, yb = h - R;
    const W = kind === 'ring' ? .74 : .86, cone = (k, s) => { c.fillStyle = s; for (const q of [1.08, .98, .87, .74]) { const e = k * q * W; c.globalAlpha = .36; c.beginPath(); c.moveTo(X0 - R * e, yb); c.bezierCurveTo(X0 - R * .84 * e, h * .5, X0 - R * .26 * e, h * .24, X0 + (v - 1) * 3, h * (1 - q) * .3); c.bezierCurveTo(X0 + R * .26 * e, h * .24, X0 + R * .84 * e, h * .5, X0 + R * e, yb); c.arc(X0, yb, R * e, 0, Math.PI); c.fill(); } c.globalAlpha = 1; };
    const strand = (o, amp, fr, ph, lw, cl, top) => { const L = [], M = [], q0 = hx(cl); for (let i = 0; i <= 40; i++) { const q = i / 40, e = 1 - q * .86, x = X0 + (o * e + Math.sin(q * fr + ph) * amp * (1 - q * .5)) * R * W / .86, y = yb - q * (yb - h * top), t = lw * (1 - q * .8) / 2 * (.72 + .28 * Math.abs(Math.cos(q * fr + ph))); L.push([x - t, y]); M.push([x + t, y]); } c.beginPath(); for (const p of L) c.lineTo(p[0], p[1]); for (let i = 40; i >= 0; i--) c.lineTo(M[i][0], M[i][1]); c.closePath(); c.fillStyle = lg(c, 0, yb, 0, h * top, [css(q0, 1), [.45, css(q0, .62)], css(q0, 0)]); c.fill(); };
    if (OWN[kind]) { if (OWN[kind].trail) OWN[kind].trail(c, v, { w, h, X0, yb, R, cone, strand }); else cone(1, lg(c, 0, h, 0, 0, [col[0], [.14, col[1]], [.42, col[2]], col[3]])); }
    else if (kind === 'ice') { cone(1, lg(c, 0, h, 0, 0, ['rgba(255,255,255,.85)', [.16, 'rgba(170,235,255,.66)'], [.45, 'rgba(80,170,255,.36)'], 'rgba(70,110,255,0)'])); cone(.5, lg(c, 0, h, 0, h * .3, ['rgba(255,255,255,.9)', 'rgba(255,255,255,0)'])); for (const [o, p] of [[-.62, 0], [-.3, 2], [.3, 4], [.64, 1]]) strand(o, .1, 8, p + v, 1.5, '#e8fbff', .1 + Math.abs(o) * .3);
      for (let i = 0; i < 11; i++) { const q = .1 + i / 11 * .82, y = yb - q * yb, x = X0 + (rnd(i + v * 20) - .5) * 1.5 * R * (1 - q * .7), z = (3.6 - q * 1.7) * (.7 + rnd(i * 3 + v) * .5); c.globalAlpha = 1 - q * .75; c.strokeStyle = '#ffffff'; c.lineWidth = .9; c.beginPath(); for (let k = 0; k < 3; k++) { const a = k * TAU / 6 + i; c.moveTo(x - Math.cos(a) * z, y - Math.sin(a) * z); c.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } c.stroke(); } }
    else if (kind === 'candy') { cone(1, lg(c, 0, h, 0, 0, ['rgba(255,255,255,.8)', [.14, 'rgba(255,170,226,.62)'], [.42, 'rgba(255,90,200,.3)'], 'rgba(176,107,255,0)'])); [['#ff6cc0', 0], ['#ffe25a', TAU / 3], ['#5ff0d0', TAU * 2 / 3]].forEach(([k, p], i) => { strand(0, .52, 9.5, p + v * 1.1, 6.2, k, .06 + i * .04); strand(-.04, .52, 9.5, p + v * 1.1, 1.5, '#ffffff', .2); }); for (let i = 0; i < 13; i++) { const q = .06 + i / 13 * .84; c.globalAlpha = 1 - q * .8; sprinkle(c, X0 + (rnd(i + v * 30) - .5) * 1.6 * R * (1 - q * .6), yb - q * yb, rnd(i * 7 + v) * 3, SPK[(i + v) % 6], 5.6 - q * 2, 2.2); } }
    else { cone(1, lg(c, 0, h, 0, 0, ['rgba(255,255,255,.75)', [.14, 'rgba(214,196,255,.6)'], [.45, 'rgba(130,100,255,.34)'], 'rgba(60,40,200,0)'])); cone(.4, lg(c, 0, h, 0, h * .25, ['rgba(255,246,214,.9)', 'rgba(255,220,150,0)'])); for (const [o, p, k] of [[-.55, 1, '#d9c8ff'], [.55, 3, '#ffe6b0'], [0, 5, '#ffffff']]) strand(o, .16, 7, p + v, 1.3, k, .12);
      for (let i = 0; i < 60; i++) { const q = Math.pow(rnd(i + v * 60), .9) * .95, z = .5 + rnd(i * 3) * .8; c.globalAlpha = (1 - q) * .95; ov(c, X0 + (rnd(i * 5 + v) - .5) * 1.7 * R * (1 - q * .75), yb - q * yb, z, z, i % 3 ? '#ffffff' : '#ffe9a8'); } for (let i = 0; i < 8; i++) { const q = .1 + i / 8 * .78, x = X0 + (rnd(i + v * 11) - .5) * 1.4 * R * (1 - q * .6), y = yb - q * yb, z = 5 - q * 2.6; c.globalAlpha = 1 - q * .7; c.fillStyle = i % 2 ? '#fff' : '#ffe9a8'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k % 2 ? z * .26 : z; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.3); } c.fill(); } }
    return { cv, w, h };
  }
  // 흩날리는 조각(불티 대신): 눈꽃·스프링클·네 갈래 별
  const bits = kind => RKS[kind].ember.map((col, i) => cvs(5, c => { if (OWN[kind] && OWN[kind].bit) OWN[kind].bit(c, i, col); else if (kind === 'ice') { c.strokeStyle = col; c.lineWidth = 1.1; for (let k = 0; k < 3; k++) { const a = k * TAU / 6 + i * .3; c.beginPath(); c.moveTo(-Math.cos(a) * 4, -Math.sin(a) * 4); c.lineTo(Math.cos(a) * 4, Math.sin(a) * 4); c.stroke(); } } else if (kind === 'candy') sprinkle(c, 0, 0, i * 1.1 + .4, col, 8, 3); else { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k % 2 ? 1.1 : 4.6; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); } }));
  return { has: k => !!OWN[k] || k === 'ice' || k === 'candy' || k === 'ring', own: OWN, tools: { hx, mx, sm, css, rnd, nz, fbm, orb, cvs, pol, sprinkle, R },
    rock: (k, v) => OWN[k] ? cvs(OWN[k].sz || R + 3, c => OWN[k].rock(c, v)) : k === 'ice' ? cvs(R + 3, c => ice(c, v)) : k === 'candy' ? cvs(R + 3, c => CANDY[v](c)) : cvs(R * 1.36, c => planet(c, v)), tail, gloss: k => OWN[k] ? OWN[k].gloss ? cvs(R + 3, OWN[k].gloss) : null : k === 'ring' ? null : gloss(k), bits };
})();
function rockSprite(kind, v, tn) {
  const sz = (R0 * 2 + 6) * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES);
  const r = R0;
  if (kind === 'dokk') dokkFire(c, r, v);
  else {
    // 불타는 운석: 울퉁불퉁한 바위 + 앞쪽(아래)이 달아오름
    lumpy(c, r, v + 1, 14, .22);
    const g = c.createRadialGradient(0, r * .35, r * .1, 0, 0, r * 1.15);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(.22, '#ffb347'); g.addColorStop(.5, '#e2531a'); g.addColorStop(.78, '#6b2412'); g.addColorStop(1, '#2a0d06'); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    for (let i = 0; i < 5; i++) { const a = v * 3 + i * 1.9, d = r * (.25 + .45 * ((i * 37 + v * 11) % 10) / 10), cr = r * (.12 + .06 * (i % 3)); const cx = Math.cos(a) * d, cy = Math.sin(a) * d - r * .15;
      c.fillStyle = '#00000055'; c.beginPath(); c.arc(cx, cy, cr, 0, 7); c.fill(); c.fillStyle = '#ffcf9a33'; c.beginPath(); c.arc(cx + cr * .25, cy + cr * .3, cr * .7, 0, 3.14); c.fill(); }
    c.restore();
    c.strokeStyle = '#ffd9a066'; c.lineWidth = 1.4; lumpy(c, r, v + 1, 14, .22); c.stroke();
  }
  // 색조 변형(그림만): 따뜻한 쪽 / 차가운 쪽으로 살짝
  if (tn && kind !== 'dokk') { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = tn === 1 ? 'rgba(255,215,110,.17)' : 'rgba(110,50,190,.17)'; c.fillRect(0, 0, sz, sz); c.globalCompositeOperation = 'source-over'; }
  return { cv, h: sz / 2 / RES };
}
function tailSprite(kind, hue) {
  const w = R0 * 2, h = R0 * 8, cv = mkc(w * RES, h * RES), c = cv.getContext('2d'); c.scale(RES, RES); if (hue) c.filter = 'hue-rotate(' + hue + 'deg)'; // 불꽃 색조 ±10(그림만, 지원 안 하면 원래 색)
  const col = RKS[kind].tail, g = c.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, col[0]); g.addColorStop(.12, col[1]); g.addColorStop(.4, col[2]); g.addColorStop(1, col[3]);
  c.fillStyle = g; c.beginPath(); c.moveTo(w * .08, h - R0); c.quadraticCurveTo(w * .2, h * .4, w * .5, 0); c.quadraticCurveTo(w * .8, h * .4, w * .92, h - R0); c.arc(w / 2, h - R0, w * .42, 0, Math.PI); c.fill();
  // 가운데 밝은 심지
  const g2 = c.createLinearGradient(0, h, 0, h * .35); g2.addColorStop(0, '#ffffffcc'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2;
  c.beginPath(); c.moveTo(w * .35, h - R0); c.quadraticCurveTo(w * .45, h * .55, w * .5, h * .35); c.quadraticCurveTo(w * .55, h * .55, w * .65, h - R0); c.fill();
  return { cv, w, h };
}
function starSprite() {
  const r = 14, sz = (r * 2 + 16) * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES);
  c.shadowColor = C.ye; c.shadowBlur = 12;
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * .6283, rr = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath();
  const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fff7c2'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#ff9f1a'); c.fillStyle = g; c.fill();
  c.shadowBlur = 0; c.strokeStyle = '#fff8'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#5a3a00'; c.beginPath(); c.arc(-r * .2, -r * .05, 1.6, 0, 7); c.arc(r * .2, -r * .05, 1.6, 0, 7); c.fill();
  c.strokeStyle = '#5a3a00'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, r * .08, r * .14, .3, 2.84); c.stroke();
  return { cv, h: sz / 2 / RES };
}
// 고른 별똥별 모양만 처음 쓸 때 한 번 굽는다
function rockSet(k) {
  const s = SP; if (s.rock[k]) return k; const M = ROCKS.has(k), V = [0, 1, 2, 3, 4, 5];
  s.rock[k] = V.map(v => M ? ROCKS.rock(k, v) : rockSprite(k, v * 1.37 + .4, v % 3)); s.tail[k] = [0, 1, 2].map(v => M ? ROCKS.tail(k, v) : tailSprite(k, v * 10 - 10));
  s.glow[k] = glow(RKS[k].glow, 40, .08); s.gl[k] = M ? ROCKS.gloss(k) : null; s.bit[k] = M ? ROCKS.bits(k) : null; return k;
}
function buildSprites() {
  const s = { rock: {}, tail: {}, glow: {}, gl: {}, bit: {} };
  s.star = starSprite(); s.starGlow = glow(C.ye, 34, .1); s.spark = glow('#ffffff', 8, .25); s.eng = glow('#5ad8ff', 18, .2); s.engF = glow('#ff9a3d', 18, .2);
  return s;
}

/* ---------- 화면·DOM ---------- */
let ov, cv, x, hudBtns, panel, opts, G = null, raf = 0, paused = false, last = 0, acc = 0, BG = null;
let lay = { s: 1, dpr: 1, cw: 0, ch: 0, S: 1, ox: 0, oy: 0 }, FH = 640;
let CH = '', RK = '';
function css() {
  const st = document.createElement('style');
  st.textContent = '.dg-ov{position:fixed;inset:0;z-index:9999;background:#060318;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}.dg-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.dg-btns{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));display:flex;gap:6px;z-index:2}.dg-btns button{width:46px;height:46px;border-radius:10px;border:1px solid #ffffff44;background:#0c0620cc;color:#fff;font-size:16px;cursor:pointer}'
    + '.dg-pn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:3;background:#03010acc;overflow:auto;padding:12px}.dg-pn>div{width:min(340px,92vw);margin:auto;text-align:center;color:#fff;background:#0c0620;border:2px solid #ff8a3d;border-radius:16px;padding:16px 14px;box-shadow:0 0 30px #ff8a3d55}'
    + '.dg-pn h3{font-family:' + FONT_K + ';font-weight:400;font-size:22px;color:#ffd23f;margin:2px 0 10px;text-shadow:0 0 12px #ffd23f}.dg-pn .sc{font-family:' + FONT_N + ';font-size:22px;color:#22d3ee;margin:6px 0;text-shadow:0 0 10px #22d3ee}.dg-pn .nb{display:inline-block;font-family:' + FONT_N + ';font-size:13px;color:#1a0f00;background:#ffd23f;border-radius:6px;padding:4px 7px;margin:2px 0 4px;box-shadow:0 0 14px #ffd23f}.dg-pn p{margin:6px 0;font-size:14px;color:#cfc8ff;line-height:1.5}.dg-pn .cs{color:#ff9a9a;font-weight:700}'
    + '.dg-pn .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}.dg-pn .st span{background:#ffffff0f;border-radius:10px;padding:7px 4px;font-size:13px;color:#a99fd6}.dg-pn .st b{display:block;font-family:' + FONT_N + ';font-size:15px;color:#fff;margin-top:4px}'
    + '.dg-pn button{display:block;width:100%;margin:8px 0 0;padding:12px;border-radius:12px;border:0;font:inherit;font-size:16px;font-weight:800;cursor:pointer}.dg-pn .p1{background:#ffd23f;color:#1a0f00;box-shadow:0 4px 0 #b8860b}.dg-pn .p2{background:#ff3d9a;color:#fff}.dg-pn .p3{background:#ffffff1a;color:#fff}'
    + '@media (max-width:600px){.dg-pn{padding-top:clamp(12px,calc(100vh - 552px),72px);padding-top:clamp(12px,calc(100dvh - 552px),72px)}}' /* 휴대폰: 결과창을 위쪽 알림(HUD 자리) 높이만큼 내림 → 제목·NEW BEST 안 가림 */
    + '@media (max-width:600px) and (max-height:620px){.dg-pn{padding-top:clamp(12px,calc(100vh - 500px),72px);padding-top:clamp(12px,calc(100dvh - 500px),72px)}.dg-pn button{padding:8px;margin-top:6px}.dg-pn .st{margin:6px 0}.dg-pn h3{margin-bottom:6px}}'
    + '.dg-pn.lk button{pointer-events:none}.dg-pn .k{display:none}@media (pointer:fine){.dg-pn .k{display:inline;color:#7d74b0;font-size:13px;margin-left:4px}}';
  document.head.appendChild(st);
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
function mkDom() {
  css();
  ov = document.createElement('div'); ov.className = 'dg-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  hudBtns = document.createElement('div'); hudBtns.className = 'dg-btns';
  hudBtns.innerHTML = '<button type="button" data-k="m" aria-label="소리"></button><button type="button" data-k="p" aria-label="일시정지">Ⅱ</button><button type="button" data-k="x" aria-label="나가기">✕</button>';
  ov.appendChild(hudBtns);
  panel = document.createElement('div'); panel.className = 'dg-pn'; panel.hidden = true; ov.appendChild(panel);
  document.body.appendChild(ov);
  const mb = hudBtns.querySelector('[data-k=m]'); mb.textContent = A.muted ? '🔇' : '🔊';
  hudBtns.addEventListener('pointerdown', e => e.stopPropagation());
  hudBtns.onclick = e => {
    const k = e.target.dataset.k;
    if (k === 'm') { A.muted = !A.muted; mb.textContent = A.muted ? '🔇' : '🔊'; try { localStorage.setItem('dg_mute', A.muted ? '1' : '0'); } catch (er) {} if (A.master) A.master.gain.value = A.muted ? 0 : .45; }
    if (k === 'p') pause(!paused);
    if (k === 'x') { if (G && G.mode === 'play' && !twoTap(e.target, '한 번 더 누르면 나가기 (지금 판은 끝나요)')) return; if (G && G.mode === 'dying') finish(); close(); }  // 죽는 연출 중 ✕: 결과(점수 제출)를 먼저 끝내고 닫음
  };
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (!ov.hidden) layout(); });
  const relKeys = () => { for (const k in keys) keys[k] = 0; }; /* 창을 떠나면 keyup 이 안 오니 눌린 키를 뗌 */
  const flushDying = () => { if (G && G.mode === 'dying') finish(); }; /* 쓰러지는 연출 중에 나가도 점수는 남김 */
  addEventListener('pagehide', flushDying);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { relKeys(); flushDying(); } if (document.hidden && G && G.mode === 'play' && !paused) pause(true, true); });
  addEventListener('blur', () => { relKeys(); if (!ov.hidden && G && G.mode === 'play' && !paused && !DEBUG) pause(true, true); });
  input();
}
// 경기장 폭은 어느 기기든 400(논리 단위)으로 같다. 높이는 화면 비율에 맞춰 560~820(별똥별 속도는 높이에 비례해서 떨어지는 시간은 같음).
const dprFor = (cw, ch) => { const d = Math.min(window.devicePixelRatio || 1, 2); return cw * ch * d * d > 3.6e6 ? Math.sqrt(3.6e6 / (cw * ch)) : d; };
const fhFor = (cw, ch) => Math.round(clamp(FW * ch / cw, 560, 820));
// 그림을 굽는 배율: 화면 배율보다 한 단 위의 정수(1~3). 폭 412~440 폰은 화면 배율이 2.06~2.2 라 2배 그림을 그대로 쓴다(눈에 안 띄고, 3배로 올리면 시작을 누른 뒤에 별똥별을 통째로 다시 구워 느린 폰에서 몇 초 동안 밑그림이 떨어졌다)
const resFor = S => S > 2 && S < 2.22 ? 2 : clamp(Math.ceil(S), 1, 3);
function layout(newH) {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight, dpr = dprFor(cw, ch);
  if (newH) FH = fhFor(cw, ch);
  const s = Math.min(cw / FW, ch / FH), S = s * dpr;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  lay = { s, dpr, cw, ch, S, ox: (cv.width - FW * S) / 2, oy: (cv.height - FH * S) / 2 };
  const r = resFor(S); if (r !== RES || !SP) { RES = r; SP = buildSprites(); rockSet(''); rockSet(RK); }
  buildBg(); stars();
}
function buildBg() {
  const W = cv.width, H = cv.height, S = lay.S; BG = mkc(W, H); const c = BG.getContext('2d');
  RVG = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.hypot(W, H) * .55); RVG.addColorStop(0, 'rgba(255,30,60,0)'); RVG.addColorStop(1, 'rgba(255,30,60,1)'); // 죽음 붉은 가장자리(레이아웃마다 한 번)
  if (SLD = seaBake(W, S, H)) { const R = SLD.E.R * S, by = lay.oy + (FH - 6) * S + (SLD.E.wide ? 0 : clamp(lay.oy * .3, 1.5 * S, 7 * S)); SLD.sky(c, Object.assign(SLD.E, { H, by, low: lay.ch < 500 })); HZ = { cx: W / 2, cy: by + R, R }; } else {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05021a'); g.addColorStop(.55, '#12063a'); g.addColorStop(1, '#2a0b45'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // 성운(부드러운 빛 덩어리)
  const blob = (bx, by, r, col, a) => { const gg = c.createRadialGradient(bx, by, 0, bx, by, r); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = gg; c.fillRect(bx - r, by - r, r * 2, r * 2); };
  c.globalCompositeOperation = 'lighter';
  blob(W * .2, H * .25, 260 * S, '#ff3d9a', .22); blob(W * .85, H * .15, 220 * S, '#22d3ee', .18); blob(W * .6, H * .5, 300 * S, '#6b2bff', .2); blob(W * .1, H * .7, 200 * S, '#22d3ee', .1);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  // 먼 은하 띠
  c.save(); c.translate(W * .5, H * .35); c.rotate(-.5); const gb = c.createLinearGradient(0, -60 * S, 0, 60 * S); gb.addColorStop(0, 'rgba(255,255,255,0)'); gb.addColorStop(.5, 'rgba(200,180,255,.08)'); gb.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gb; c.fillRect(-W, -60 * S, W * 2, 120 * S); c.restore();
  // 아래쪽 행성 지평선(경기장 바닥 아래)
  const by = lay.oy + (FH - 6) * S, R = Math.max(W, FW * S) * 1.4, cx = W / 2, cy = by + R;
  const pg = c.createRadialGradient(cx, cy - R * .2, R * .6, cx, cy, R); pg.addColorStop(0, '#12052a'); pg.addColorStop(.92, '#2b0c52'); pg.addColorStop(1, '#5b1f8a'); c.fillStyle = pg; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); c.strokeStyle = '#ff3d9a'; c.globalAlpha = .18; c.lineWidth = Math.max(1, S);
  for (let i = 1; i < 6; i++) { c.beginPath(); c.arc(cx, cy, R - i * i * 6 * S, 3.6, 5.8); c.stroke(); }
  for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(cx + i * 22 * S, by); c.lineTo(cx + i * 140 * S, by + 160 * S); c.stroke(); }
  c.restore(); c.globalAlpha = 1;
  c.shadowColor = '#ff7ad9'; c.shadowBlur = 24 * S; c.strokeStyle = '#ff9ee8'; c.lineWidth = 2.5 * S; c.beginPath(); c.arc(cx, cy, R, 3.4, 6.0); c.stroke(); c.shadowBlur = 0; HZ = { cx, cy, R }; }
  // 가로 화면 양옆: 고리 행성과 달(연출만)
  PLN = []; NEB = []; BGN = OUT = null;
  if (lay.ox > 120 * S) {
    // 바깥 그림은 화면 밖 캔버스 2장에 미리 그린다(매 프레임은 OUT 한 장 붙이기 + 박자 빛만 — drawOut 참고)
    const sw = lay.ox, r1 = Math.min(sw * .32, H * .16);
    // 성운 2개: 절반 해상도로 한 번만 그려 두고 2배로 늘려 붙인다
    [[SLD ? SLD.neb[0] : '#ff3d9a', sw * .5, H * .72, 0], [SLD ? SLD.neb[1] : '#22d3ee', W - sw * .5, H * .28, 3.1]].forEach(q => { const nr = Math.ceil(sw * .95), hn = Math.ceil(nr / 2), nc = mkc(hn * 2, hn * 2), c = nc.getContext('2d'), gg = c.createRadialGradient(hn, hn, 0, hn, hn, hn); gg.addColorStop(0, q[0]); gg.addColorStop(.45, q[0] + '66'); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(0, 0, hn * 2, hn * 2); NEB.push({ cv: nc, x: q[1], y: q[2], h: nr, ph: q[3], sw }); });
    // 고리 행성 몸통(고리·표면 줄무늬는 drawOut 에서 선으로 그려 기울기·흐름이 바뀐다)
    { const r = r1, sz = Math.ceil(r * 3.3), pc = mkc(sz, sz), c = pc.getContext('2d'), m = sz / 2;
      const pg2 = c.createRadialGradient(m - r * .4, m - r * .4, r * .1, m, m, r); pg2.addColorStop(0, '#ffb3e6'); pg2.addColorStop(1, '#5b1f8a'); c.fillStyle = pg2; c.shadowColor = '#ffb3e6'; c.shadowBlur = r * .5; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill(); c.shadowBlur = 0;
      PLN.push({ cv: pc, x: sw * .48, y: H * .3, h: m, ph: 0, r, rc: '#ffd23f', cx: sw * .48, cy: H * .3, tl: -.35, ry: r * .45 }); }
    const mx0 = lay.ox + FW * S + sw * .5, my0 = H * .62, r2 = Math.min(sw * .2, H * .1);
    const msz = Math.ceil(r2 * 3.4), mcv = mkc(msz, msz); PLN.push({ cv: mcv, x: mx0, y: my0, h: msz / 2, ph: 2.3, r: r2, cx: mx0, cy: my0 });
    { const c = mcv.getContext('2d'), mx = msz / 2, my = msz / 2;
    const mg = c.createRadialGradient(mx - r2 * .4, my - r2 * .4, r2 * .1, mx, my, r2); mg.addColorStop(0, '#e9fdff'); mg.addColorStop(1, '#1d5a8a'); c.fillStyle = mg; c.shadowColor = '#22d3ee'; c.shadowBlur = r2 * .6; c.beginPath(); c.arc(mx, my, r2, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#0b2a4a55'; [[.3, -.2, .22], [-.35, .25, .16], [.1, .45, .12]].forEach(q => { c.beginPath(); c.arc(mx + q[0] * r2, my + q[1] * r2, q[2] * r2, 0, 7); c.fill(); }); }
  }
  // 경기장 바깥(가로 화면): 살짝 어둡게 + 네온 테두리
  if (lay.ox > 4) {
    c.fillStyle = '#00000066'; c.fillRect(0, 0, lay.ox, H); c.fillRect(lay.ox + FW * S, 0, lay.ox + 2, H);
    c.shadowColor = C.cy; c.shadowBlur = 14 * S; c.strokeStyle = '#22d3ee88'; c.lineWidth = 2 * S;
    c.beginPath(); c.moveTo(lay.ox, 0); c.lineTo(lay.ox, H); c.moveTo(lay.ox + FW * S, 0); c.lineTo(lay.ox + FW * S, H); c.stroke(); c.shadowBlur = 0;
  }
  if (PLN.length) { BGN = mkc(W, H); OUT = mkc(W, H); BGN.x = BGN.getContext('2d', { alpha: false }); OUT.x = OUT.getContext('2d', { alpha: false }); BGN.x.drawImage(BG, 0, 0); drawNeb(0); drawNeb(1); OTT = -9; drawOut(); }
}
// 바깥 캐시 ①: 배경 + 성운. 왼쪽·오른쪽을 0.15초씩 번갈아 다시 그린다(한 번에 한쪽만 → 한 프레임 부담이 작다). 성운은 30초 주기로 화면 폭의 10% 넘게 떠다닌다(알파 .12)
function drawNeb(k) {
  const c = BGN.x, W = cv.width, H = cv.height, n = NEB[k], x0 = k ? Math.floor(lay.ox + FW * lay.S) : 0, w = k ? W - x0 : Math.ceil(lay.ox), a = VT * 6.2832 / 30 + n.ph; NBT = VT; NBK = k;
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(BG, x0, 0, w, H, x0, 0, w, H);
  c.save(); c.beginPath(); c.rect(x0, 0, w, H); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .12; c.imageSmoothingEnabled = false;
  c.drawImage(n.cv, Math.round(n.x + Math.sin(a) * Math.max(n.sw * .3, W * .1) - n.h), Math.round(n.y + Math.cos(a * .8) * H * .12 - n.h), n.h * 2, n.h * 2); c.restore();
}
// 바깥 캐시 ②: ① 위에 행성·달(0.1초마다 + 박자 때). 고리 기울기 ±2°(20초 주기), 표면 줄무늬 흐름, 달 명암 경계는 박자마다 3px
function drawOut() {
  const c = OUT.x, S = lay.S; OTT = VT; OBN = BN; c.globalAlpha = 1; c.drawImage(BGN, 0, 0);
  PLN.forEach((p, i) => {
    const T = VT + p.ph * 9, dx = (i ? Math.cos(T * .07) * 8 : Math.sin(T * .05) * 12) + Math.sin(T * .21) * 6, dy = Math.sin(T * .33) * (i ? 5 : 8), X = p.cx = Math.round(p.x + dx * S), Y = p.cy = Math.round(p.y + dy * S), r = p.r;
    if (!i) {
      const w = VT * .31416, tl = p.tl = -.35 + Math.sin(w) * .035, ry = p.ry = r * (.45 + .06 * Math.sin(w + 1.3));
      c.save(); c.translate(X, Y); c.rotate(tl); c.strokeStyle = p.rc; c.lineWidth = r * .12; c.globalAlpha = .4; c.beginPath(); c.ellipse(0, 0, r * 1.9, ry, 0, Math.PI, 0); c.stroke(); c.restore();
      c.globalAlpha = .7; c.drawImage(p.cv, X - p.h, Y - p.h);
      c.save(); c.translate(X, Y); c.rotate(tl);
      c.save(); c.beginPath(); c.arc(0, 0, r * .98, 0, 7); c.clip(); c.fillStyle = '#fff'; c.globalAlpha = .15; const sp = r * .26, off = (VT * 9 * S) % (sp * 3); for (let k = -8; k <= 4; k++) c.fillRect(-r, k * sp + off, r * 2, r * [.07, .12, .05][(k + 9) % 3]); c.restore();
      c.strokeStyle = p.rc; c.lineWidth = r * .12; c.globalAlpha = .6; c.beginPath(); c.ellipse(0, 0, r * 1.9, ry, 0, 0, Math.PI); c.stroke(); c.restore();
    } else {
      c.globalAlpha = .7; c.drawImage(p.cv, X - p.h, Y - p.h);
      const rg = r * .55, u = (BN * 3 * S) % (rg * 2), off = u < rg ? u : rg * 2 - u, sx = X + r * .85 + off, sy = Y + r * .3, sr = r * 1.12; // 그늘 원이 박자마다 3px 옮겨 간다
      c.save(); c.beginPath(); c.arc(X, Y, r, 0, 7); c.clip(); c.globalAlpha = .45; c.fillStyle = '#04122b'; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3; c.strokeStyle = '#bff6ff'; c.lineWidth = 3 * S; c.beginPath(); c.arc(sx, sy, sr + 1.5 * S, 0, 7); c.stroke(); c.restore();
    }
  });
  c.globalAlpha = 1;
}
// 별 3겹(가까울수록 빠르고 크게). 화면 기준, 연출만.
let BGN = null, OUT = null, NBT = -9, NBK = 0, OTT = -9, OBN = 0, WVT = 0, FC = 0, FLT = -9, BLK = 1, FTL = {}; // 바깥 캐시 2장과 갱신 시각 · WVT: 강박 원형 파동 남은 시간 · FC/FLT: 번쩍임 간격 시계
let SKY = [], PLN = [], NEB = [], HZ = null, DUST = [], FAR = [], FID = 0, VT = 0, BT = 0, BS = 0, BN = 0, BPH = 0, RVG = null; const BTL = .18, DEAD0 = 1.5; // BS: 강박(4박마다) 남은 시간 · DEAD0: 죽음→결과창 느린 화면 길이
// 넓은 번쩍임(박자 빛·별 먹기·아슬아슬·Lv·구간 테두리)은 0.33초 안에 겹치면 뒤의 것을 생략 → 초당 3번을 넘지 않는다(죽음 번쩍임만 예외)
let EGC = null;
function edgeGrad(c, W, H, d) {
  const key = c + W + 'x' + H; if (EGC && EGC.key === key) return EGC.g;
  const n = parseInt(c.slice(1), 16), rgb = `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`, mk = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${rgb},.42)`); g.addColorStop(.35, `rgba(${rgb},.16)`); g.addColorStop(1, `rgba(${rgb},0)`); return g; };
  EGC = { key, g: [mk(0, 0, 0, d), mk(0, H, 0, H - d), mk(0, 0, d, 0), mk(W, 0, W - d, 0)] }; return EGC.g;
}
function flashOK() { if (FC - FLT < .34) return false; FLT = FC; return true; }
function beat() { BT = BTL; BLK = flashOK() ? 1 : 0; if (BN++ % 4 === 0) { BS = .2; if (BLK) WVT = .4; } } // VT: 그림 시계(프레임 dt 누적, tick 에서도 흐름) · BT: 박자 맥동 남은 시간
// 먼 운석(장식, 충돌 없음): 그림 전용 해시(FID)로 위치·크기·속도. 판 난수(G.R·Rs·Rb)와 무관
function farRock(y) { const i = FID++, h = n => VH(i * 7 + n + 9000001); return { x: 10 + h(1) * (FW - 20), y, r: 4 + h(2) * 2.5, v: .24 + h(3) * .12, k: (h(4) * 6) | 0, rot: h(5) * 6.28, hu: (h(6) * 3) | 0 }; }
// 먼 운석은 진짜 운석과 헷갈리지 않게: 배경 보라(#9a7bd6) 꼬리만(머리 빛점·돌 없음), 0.6배, 알파 .26
function farTail() { const key = RK + '/' + RES; if (!FTL[key]) { const t = SP.tail[rockSet(RK)][1], c2 = mkc(t.cv.width, t.cv.height), c = c2.getContext('2d'); c.drawImage(t.cv, 0, 0, t.cv.width, t.cv.height * .8, 0, 0, t.cv.width, t.cv.height); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#9a7bd6'; c.fillRect(0, 0, c2.width, c2.height); FTL[key] = { cv: c2, w: t.w, h: t.h }; } return FTL[key]; }
function drawFar(dt) {
  const S = lay.S, t = farTail(), m = G.mode === 'dying' ? .15 : G.mode === 'over' ? .3 : 1, sp = speed();
  x.globalAlpha = .26; const bz = (1 + .15 * (BT / BTL)) * .6; // 박자에 1→1.15
  for (const f of FAR) {
    if (!paused) f.y += f.v * sp * m * dt; if (f.y > FH + 40) Object.assign(f, farRock(-30 - Math.random() * 60));
    const k = f.r / R0 * bz, tw = t.w * k * S, th = t.h * k * S * .9;
    x.drawImage(t.cv, WX(f.x) - tw / 2, WY(f.y) + R0 * k * S - th, tw, th);
  }
  x.globalAlpha = 1;
}
function stars() { DUST = []; for (let i = 0; i < 96; i++) DUST.push({ x: Math.random(), y: Math.random(), sd: i & 1, z: i % 3, v: .85 + Math.random() * .3 });
  FAR = []; for (let i = 0; i < 12; i++) FAR.push(farRock(Math.random() * (FH + 120) - 60)); SKY = []; for (let i = 0; i < 140; i++) { const z = i < 80 ? 0 : i < 120 ? 1 : 2; SKY.push({ x: Math.random(), y: Math.random(), z, tw: Math.random() * 6.28 }); } }

/* ---------- 입력: PC ← → (A/D), 모바일·마우스는 누른 채 좌우로 끌면 손가락 위치로 이동(1판과 같음) ---------- */
const keys = {};
function input() {
  addEventListener('keydown', e => {
    if (ov.hidden) return; const k = e.key;
    if (/^Arrow|^[adAD ]$/.test(k)) e.preventDefault();
    if (G && G.mode === 'dying') { if (!e.repeat) skipDeath(); return; }
    if (G && G.mode === 'over' && (k === 'Enter' || k === ' ')) { if (e.repeat || overLock()) return; const b = panel.querySelector('[data-k=r]'); if (b) b.click(); return; }
    if (k === 'Escape' || k === 'p' || k === 'P') { if (G && G.mode === 'play') pause(!paused); return; }
    if (paused && G && G.mode === 'play') { pause(false); return; }
    if (G && G.mode === 'ready' && /^(Arrow(Left|Right)|[adAD ])$/.test(k)) { audioInit(); begin(); }
    keys[k.length === 1 ? k.toLowerCase() : k] = 1;
  });
  addEventListener('keyup', e => { const k = e.key; keys[k.length === 1 ? k.toLowerCase() : k] = 0; });
  const fx = e => (e.clientX * lay.dpr - lay.ox) / lay.S, pts = new Map();
  ov.addEventListener('pointerdown', e => {
    if (paused) { pause(false); if (G && !paused) { pts.set(e.pointerId, fx(e)); G.drag = fx(e); G.pid = e.pointerId; } return; }
    audioInit(); if (!G) return; if (G.mode === 'dying') { skipDeath(); return; } if (G.mode === 'ready') begin(); pts.set(e.pointerId, fx(e)); G.drag = fx(e); G.pid = e.pointerId; try { ov.setPointerCapture(e.pointerId); } catch (er) {}
  });
  ov.addEventListener('pointermove', e => { if (pts.has(e.pointerId)) pts.set(e.pointerId, fx(e)); if (G && G.drag !== null && G.pid === e.pointerId) G.drag = fx(e); });
  const up = e => { pts.delete(e.pointerId); if (G && G.pid === e.pointerId) { const n = [...pts.keys()].pop(); if (n != null) { G.pid = n; G.drag = pts.get(n); } else G.drag = null; } }; // 조종하던 손가락을 떼면 남은 손가락이 이어받음
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- 게임 ---------- */
// 난이도: 속도는 SPMAX 에서 멈춘다. 생성은 '화면 위 목표 개수'(Lv 마다 늘어남)를 채우는 방식이라 후반에도 화면이 비지 않는다.
// 구간 패턴은 10초에 처음, 그 뒤 15초마다. 패턴 중에도 보통 별똥별은 계속 나오되 안전 칸(틈·구멍·끝) 위로는 안 나온다.
const SPMAX = 1.6, WAVE = 15, W0 = 10;
const WV = {
  shower: { n: '유성우', col: '#22d3ee' },
  giant: { n: '거대 운석', col: '#ff4d4d' },
  wall: { n: '운석 벽', col: '#ff8a3d' },
  sweep: { n: '휩쓸기', col: '#c49bff' },
};
const WK = ['shower', 'giant', 'wall', 'sweep'];
const CAUSE = { small: '작은 운석', big: '큰 운석', shower: '유성우', giant: '거대 운석', wall: '운석 벽', sweep: '휩쓸기 줄' };
const XMIN = 22; // 주인공 이동 범위(모든 스킨 같음, 그림이 경기장 밖으로 안 잘리게)
function newGame() {
  twoTapClear(); for (const k in keys) keys[k] = 0;
  layout(true);
  let best = 0; try { best = +localStorage.getItem('dg_best_' + opts.day) || 0; } catch (e) {}
  G = {
    mode: 'ready', t: 0, px: FW / 2, py: FH - 48, vx: 0, tilt: 0, drag: null, pid: null, R: opts.rng(), rocks: [], bon: [], fx: [], texts: [], rings: [],
    score: 0, stars: 0, near: 0, nearPts: 0, combo: 0, lastNear: -9, spawn: 1.2, bspawn: 3, lv: 1, pauseLeft: 1, cnt: 0, autoP: false, shake: 0, flash: 0, dead: 0, stop: 0, best, debug: DEBUG, scroll: 0,
    wv: 0, wt: '', bag: [], ev: [], warn: [], banner: null, tint: '', tintA: 0, edge: 0, outT: 0, lvP: 0,
  };
  window.__toastHold = false; // 시작 화면: 사이트 알림 바로 띄움
}
// 대기 상태 → 시작(첫 누르기·방향키·스페이스, 디버그 step/bot)
function begin() { if (!G || G.mode !== 'ready') return; G.mode = 'play'; G.t = 0; G.spawn = .5; G.Rs = mulb((G.R() * 4294967296) | 0); G.Rb = mulb((G.R() * 4294967296) | 0); /* 보통 별똥별·노란 별은 따로 난수 → 구간 계획이 밀리지 않음 */ sfx('go'); last = performance.now(); acc = 0;
  window.__toastHold = true; // 판 진행 중: 사이트 알림은 쌓아 두었다가 죽은 뒤에
  // 시작 연출(그림만, Math.random): 배 아래 불꽃 터짐 + 고리
  for (let i = 0; i < 26; i++) { const a = Math.PI * (.1 + Math.random() * .8), v = 120 + Math.random() * 220; G.fx.push({ x: G.px + (Math.random() - .5) * 10, y: G.py + 14, vx: Math.cos(a) * v * 1.3, vy: Math.sin(a) * v * .6, t: 0, life: .4 + Math.random() * .4, col: i % 3 ? '#ffd27a' : '#ffffff', s: 2 + Math.random() * 3, add: 1 }); }
  G.rings.push({ x: G.px, y: G.py + 8, t: 0, col: C.cy, go: 1 });
}
function speedK(t) { return Math.min(SPMAX, .40 + t / 70); }
function speed() { return FH * speedK(G ? G.t : 0); }
// 화면 위(배보다 위) 보통 별똥별 목표 개수
function target(t) { const lv = Math.floor(t / 10) + 1; return lv === 1 ? 1.5 : Math.min(6, 1.6 + lv * .3); }
// 패턴 돌이 배 줄을 완전히 지나는 시각(예고 표시는 그 뒤 0.2초까지)
// 기기 높이(FH 560~820)와 무관하게 계산: 가장 늦게 지나가는 기기 기준(같은 날 모든 기기 같은 판)
function passT(a, r, mul) { const e = 2 * r + PR - 28; return a + (1 + e / (e > 0 ? 560 : 820)) / (speedK(a) * mul) + .2; }
function mulb(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 구간 시작: 종류는 시드로 섞은 4종 묶음에서 차례로(4구간마다 4종 한 번씩), 위치도 G.R 로만 → 같은 날 모두 같은 판
// 3초 앞서 미리 짠다(보통 별똥별이 앞으로 올 안전 칸에 떨어지지 않게). 이름 배너는 구간 시작 시각에.
function startWave(w, t0) {
  const R = G.R;
  if (!G.bag.length) { const b = WK.slice(); for (let i = 3; i > 0; i--) { const j = (R() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } if (b[0] === G.pt) [b[0], b[1]] = [b[1], b[0]]; if (w === 1) { const k = b.findIndex(q => q === 'giant' || q === 'shower'); [b[0], b[k]] = [b[k], b[0]]; } G.bag = b; }
  const wt = G.pt = G.bag.shift(); G.ev.push({ at: t0, k: 'banner', wt, w });
  const hard = Math.min(1, (w - 1) / 6), end = t0 + WAVE - .5;
  if (wt === 'wall') for (let a = t0 + 2.2; a < end; a += 3.4 - hard * .9) { const gx = 60 + R() * (FW - 120), gh = 48 - hard * 4; G.ev.push({ at: a, k: 'wall', gx, gh }); let xL = -99, xR = FW + 99; for (let xx = 14; xx <= FW - 14; xx += 28) { if (xx < gx - gh) xL = xx; else if (xx > gx + gh && xR > FW) xR = xx; } const l = Math.max(XMIN, xL + 13 + PR), r = Math.min(FW - XMIN, xR - 13 - PR); G.warn.push({ k: 'wall', gx, gh, l, r, from: a - 1, to: passT(a, 13, .9), no: [[l - 30, r + 30]] }); }
  else if (wt === 'giant') for (let a = t0 + 2; a < end; a += (w === 1 ? 3.4 : 2.6 - hard * .6)) { const gr = 28 + R() * 8, gx = gr + 6 + R() * (FW - 2 * gr - 12); G.ev.push({ at: a, k: 'giant', gx, gr }); G.warn.push({ k: 'giant', gx, gr, from: a - .75, to: passT(a, gr, .85), no: [[gx - gr - 60, gx + gr + 60]] }); }
  else if (wt === 'sweep') for (let a = t0 + 2.2; a < end - 1; a += 3.8 - hard * .6) { const dir = R() < .5 ? 1 : -1, hole = 1 + ((R() * 4) | 0), hc = swX(dir, hole + .5); G.ev.push({ at: a, k: 'sweep', dir, hole }); G.warn.push({ k: 'sweep', dir, hole, from: a - .85, to: passT(a + 1.02, 11, .85), no: [[hc - 63, hc + 63], dir > 0 ? [swX(dir, 6) + 22 - 30, FW + 40] : [-40, swX(dir, 6) - 22 + 30]] }); }
}
function fireEv(e, sp) {
  if (e.k === 'banner') { G.wt = e.wt; G.wv = e.w; G.banner = { s: WV[e.wt].n, t: 0 }; G.tint = WV[e.wt].col; G.edge = flashOK() ? .2 : 0; G.outT = .6; sfx('lvl'); return; }
  if (e.k === 'wall') { for (let xx = 14; xx <= FW - 14; xx += 28) if (Math.abs(xx - e.gx) > e.gh) G.rocks.push(mkRock(xx, 13, sp * .9, 'wall')); }
  else if (e.k === 'giant') G.rocks.push(mkRock(e.gx, e.gr, sp * .85, 'giant'));
  else if (e.k === 'sweep') for (let i = 0; i < 7; i++) { if (i === e.hole || i === e.hole + 1) continue; G.ev.push({ at: G.t + i * .17, k: 'sw1', x: swX(e.dir, i) }); }
  else if (e.k === 'sw1') G.rocks.push(mkRock(e.x, 11, sp * .85, 'sweep'));
}
// 휩쓸기 줄: 한쪽 끝에서 0.17초 간격으로 7칸(44 간격). 두 칸 빈 '구멍'과 반대쪽 끝은 안전.
function swX(dir, i) { return dir > 0 ? 20 + i * 44 : FW - 20 - i * 44; }
// 그림 전용 해시(만든 순서 번호 기준): 모양·크기 ±10%·꼬리 길이 ±20%. 판 난수(G.R·Rs·Rb)는 쓰지 않고, 위치·충돌 크기는 그대로.
let NID = 0;
function VH(i) { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function mkRock(x, r, v, src) { const id = NID++, wl = src === 'wall'; return { x, y: -20 - r, r, v, rot: VH(id + 31) * 6.28, vr: (VH(id + 67) - .5) * (src === 'giant' ? 1 : 3), k: (VH(id) * 6) | 0, vs: 1 + VH(id + 7919) * .12, /* 그림은 충돌 원보다 작게 그리지 않는다(1.0~1.12) */ tl: .8 + VH(id + 104729) * .4, src,
  hu: (VH(id + 15485863) * 3) | 0, ta: (VH(id + 2971) - .5) * .1396 /* 꼬리 기울기 ±4도 */, dy: wl ? (VH(id + 39916801) - .5) * 12 : 0 /* 벽 그림 y ±6(충돌은 r.y 그대로) */ }; }
function update(dt) {
  G.t += dt; VT += dt; const sp = speed(), R = G.R, ox = G.px;
  if (keys.ArrowLeft || keys.a) G.px -= FW * 1.1 * dt; if (keys.ArrowRight || keys.d) G.px += FW * 1.1 * dt;
  if (G.bot) G.drag = botX();
  if (G.drag !== null) G.px += (G.drag - G.px) * Math.min(1, dt * 14);
  G.px = clamp(G.px, XMIN, FW - XMIN); G.vx += ((G.px - ox) / dt - G.vx) * .25; G.tilt = clamp(G.vx / 900, -.35, .35);
  { const nt = W0 + (G.planned || 0) * WAVE; if (G.t >= nt - 3) { G.planned = (G.planned || 0) + 1; startWave(G.planned, nt); } }
  for (let i = 0; i < G.ev.length; i++) { const e = G.ev[i]; if (G.t >= e.at) { G.ev.splice(i--, 1); fireEv(e, sp); } }
  G.warn = G.warn.filter(w => G.t < w.to);
  // 보통 별똥별: 화면 위 개수가 목표보다 적으면 0.08초 간격으로 채운다. 위치·크기·속도는 G.R(오늘 시드).
  G.spawn -= dt; if (G.spawn <= 0) {
    const sh = G.wt === 'shower', act = G.warn.filter(w => G.t > w.from - 4), n = G.rocks.filter(r => (r.src === 'big' || r.src === 'small' || r.src === 'shower') && G.t < r.t0 + r.tf).length; /* 기기 높이와 무관한 '정해진 낙하 시간'으로 센다 */
    const tg = target(G.t) * (sh ? (G.wv > 1 ? 1.15 : .9) : act.some(w => G.t > w.from - .6) ? .75 : 1);
    if (n < tg) {
      G.spawn = Math.max(.08, .55 / (speedK(G.t) * tg)); // 한꺼번에 몰려 나오지 않게 간격을 둔다
      const Rs = G.Rs, rx = Rs() * FW, rr = sh ? 4 + Rs() * 5 : (6 + Rs() * 10) * Math.min(1, .6 + G.t / 25) /* 처음 10초는 작게 */, mv = .8 + Rs() * .6 * Math.min(1, .3 + G.t / 15), rv = sp * mv, km = speedK(G.t) * mv; // 처음엔 속도 차이도 작게
      const aMin = G.t + (1 - (28 - rr) / 560) / km, aMax = G.t + (1 - (28 - rr) / 820) / km; // 배 줄에 닿는 시각(모든 기기 범위)
      if (!act.some(w => aMax > w.from - .3 && aMin < w.to + .8 && w.no.some(z => rx > z[0] && rx < z[1]))) { const rk = mkRock(rx, rr, rv, sh ? 'shower' : rr > 11 ? 'big' : 'small'); rk.t0 = G.t; rk.tf = 1 / km; G.rocks.push(rk); }
    } else G.spawn = 0;
  }
  G.bspawn -= dt; if (G.bspawn <= 0) { G.bspawn = 3 + G.Rb(); G.bon.push({ x: 20 + G.Rb() * (FW - 40), y: -20, v: sp * .7, a: Math.random() * 6 }); }
  const py = G.py;
  for (const r of G.rocks) {
    const y0 = r.y; r.y += r.v * dt; r.rot += r.vr * dt;
    if (Math.random() < dt * (r.src === 'giant' ? 90 : 30)) ember(r);
    { const cy = clamp(py, y0, r.y); if (Math.hypot(r.x - G.px, cy - py) < r.r + PR && !G.god) { die(r); return; } } // 빠른 돌이 한 칸에 우주선을 건너뛰지 않게 지나온 길로 판정
    // 아슬아슬하게 비켜 간 별똥별: +5점, 2초 안에 이어지면 콤보(x2, x3까지)
    if (y0 - r.r <= py + PR && r.y - r.r > py + PR && Math.abs(r.x - G.px) < r.r + PR + 30) {
      G.near++; G.combo = G.t - G.lastNear < 2 ? Math.min(3, G.combo + 1) : 1; G.lastNear = G.t;
      const pts = 5 * G.combo; G.score += pts; G.nearPts += pts;
      G.texts.push({ x: G.px, y: py - 30, s: G.combo > 1 ? '아슬! x' + G.combo : '아슬! +5', t: 0, col: G.combo > 2 ? '#ff5fb0' : G.combo > 1 ? '#ffd23f' : '#7ff0ff', k: 1 });
      if (flashOK()) { const sd = Math.sign(r.x - G.px) || 1; for (let i = 0; i < 6; i++) { const a = (Math.random() - .5) * 1.3, v = 170 + Math.random() * 170; G.fx.push({ x: G.px + sd * 13, y: py - 3 + (Math.random() - .5) * 12, vx: sd * Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: 0, life: .3, col: i % 2 ? '#ffffff' : G.combo > 2 ? '#ff7ac0' : '#7ff0ff', s: 2, add: 1, ln: 1 }); } } sfx('near'); sfx('near' + G.combo);
    }
  }
  G.rocks = G.rocks.filter(r => r.y < FH + 30 + r.r);
  G.bon = G.bon.filter(b => {
    b.y += b.v * dt; b.a += dt * 3;
    if (Math.hypot(b.x - G.px, b.y - py) < 22) { G.score += 50; G.stars++; sfx('star'); const fo = flashOK(); if (fo) G.rings.push({ x: b.x, y: b.y, t: 0, col: C.ye }); G.texts.push({ x: b.x, y: b.y - 10, s: '+50', t: 0, col: C.ye }); for (let i = 0; i < 14; i += fo ? 1 : 2) { const a = i / 14 * 6.28; G.fx.push({ x: b.x, y: b.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, t: 0, life: .5, col: i % 2 ? '#fff6c8' : C.ye, s: 3 }); } return false; }
    return b.y < FH + 20;
  });
  G.score += dt * 10;
  const lv = Math.floor(G.t / 10) + 1; if (lv > G.lv) { G.lv = lv; G.lvP = flashOK() ? .4 : 0; if (!(G.banner && G.banner.t < 1.6)) { sfx('lvl'); G.texts.push({ ui: 1, s: (speedK(G.t) >= SPMAX ? 'MORE!  Lv.' : 'SPEED UP!  Lv.') + lv, t: G.warn.some(w => G.t > w.from - .6) ? -.6 : 0, col: C.cy }); } } // 안내가 떠 있으면 0.6초 늦게
  stepFx(dt);
}
function ember(r) {
  const col = RKS[RK].ember, a = Math.random() * 6.28, d = Math.random() * r.r * .8, ci = (Math.random() * col.length) | 0;
  G.fx.push({ x: r.x + Math.cos(a) * d, y: r.y - r.r * .4 + Math.sin(a) * d * .5, vx: (Math.random() - .5) * 30, vy: -r.v * (.05 + Math.random() * .12), t: 0, life: .25 + Math.random() * .35, col: col[ci], ci, s: 1.5 + Math.random() * 2, add: 1 });
}
function stepFx(dt) {
  for (const f of G.fx) { f.t += dt; if (f.g) { f.vy += f.g * dt; f.rot += f.vr * dt; } f.x += f.vx * dt; f.y += f.vy * dt; const dm = f.g ? .99 : .97; f.vx *= dm; f.vy *= dm; }
  G.fx = G.fx.filter(f => f.t < f.life); if (G.fx.length > 500) G.fx.splice(0, G.fx.length - 500);
  for (const t of G.texts) t.t += dt; G.texts = G.texts.filter(t => t.t < (t.ui ? 1.6 : .8));
  for (const r of G.rings) r.t += dt; G.rings = G.rings.filter(r => r.t < .5);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt / .35); if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 5.8);
  if (G.edge > 0) G.edge = Math.max(0, G.edge - dt); if (G.outT > 0) G.outT = Math.max(0, G.outT - dt); if (G.boom > 0) G.boom = Math.max(0, G.boom - dt); if (G.redV > 0) G.redV = Math.max(0, G.redV - dt); if (G.lvP > 0) G.lvP = Math.max(0, G.lvP - dt);
  if (G.banner) { G.banner.t += dt; if (G.banner.t > 1.8) G.banner = null; }
  G.tintA = Math.min(1, G.tintA + dt);
}
// 맞는 순간: 0.4초 멈칫(배와 원인 운석을 빨간 테두리로 보여 줌) → 그다음 폭발
// 죽은 뒤 0.8초가 지나면 키·누르기로 결과창 바로(0.3초 안 실수 입력은 무시하고도 남는 여유)
// 0.3~0.8초 사이에 누른 것은 기억했다가 0.8초에 결과창으로 넘긴다
function skipDeath() { if (!G || G.mode !== 'dying' || G.dieT < .3) return; if (G.dieT >= .8 && G.stop <= 0) G.dead = 0; else G.skipQ = 1; }
function die(r) {
  G.mode = 'dying'; G.stop = .12; G.dead = DEAD0; G.dieT = 0; G.skipQ = 0; FLT = FC; /* 0.8초 뒤엔 누르면 결과창 바로 */ G.hit = r; G.flash = .5; sfx('hit'); G.texts = []; G.warn = []; G.banner = null; /* 글자·경고는 죽는 순간 비움 */
  window.__toastHold = false;
}
// 배 색(꾸미기별) 파편 색: 둘째 색은 퍼지는 고리에도 쓴다. 계절 캐릭터는 파일이 boom 으로 건넨다
const SHIPC = { '': ['#e9fdff', '#22d3ee', '#0e4f8a', '#ff3d9a', '#22d3ee'], ufo: ['#e8e4ff', '#9a8cd8', '#7fffd4', '#3b2a7a', '#b06bff'], bee: ['#fff3a8', '#ffb000', '#1a1030', '#ffd23f', '#bef0ff'], cat: ['#ffd59a', '#ff9a3d', '#c9c4e8', '#bff6ff', '#7d74b0'], astro: ['#ffffff', '#bdb6e0', '#ff9a3d', '#ffe08a', '#7d74b0'], magpie: ['#ffffff', '#4fb4ff', '#14233f', '#ff5a5f', '#ffd23f'] };
function explode() {
  // 흔들림 12px→0(0.35초), 배 색 파편 28~40(중력·회전), 불티, 고리 3겹, 맞은 운석 부서짐 12
  G.shake = 1; G.boom = 1.2; G.redV = 1; sfx('boom');
  const sc = SHIPC[CH] || SHIPC[''], n = 32 + ((Math.random() * 9) | 0);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 200 + Math.random() * 320; G.fx.push({ x: G.px, y: G.py, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 260, t: 0, life: .9 + Math.random() * .5, col: sc[i % sc.length], s: 5 + Math.random() * 6, g: 600, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 24, sh: 1 }); }
  const cols = ['#ffffff', '#ffd23f', '#ff8a3d'];
  for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 260; G.fx.push({ x: G.px, y: G.py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: .35 + Math.random() * .4, col: cols[i % 3], s: 2 + Math.random() * 3, add: 1 }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random() * .6, v = 25 + Math.random() * 35; G.fx.push({ x: G.px + Math.cos(a) * 6, y: G.py + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: -i * .03, life: 1, col: i % 2 ? '#6d5a8f' : '#4a3a66', s: 0, sm: 1 }); } // 연기 원 6(알파 .35→0, 반지름 10→60, 1초)
  for (let k = 0; k < 3; k++) G.rings.push({ x: G.px, y: G.py, t: -k * .07, col: k === 1 ? '#ffffff' : k ? C.pk : sc[1], boom: 1 + k * .25 });
  const h = G.hit; if (h) { const rc = RKS[RK].ember.concat(['#3a1a10', '#7a2e14']); for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, v = 110 + Math.random() * 230; G.fx.push({ x: h.x + Math.cos(a) * h.r * .5, y: h.y + Math.sin(a) * h.r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: .7 + Math.random() * .4, col: rc[i % rc.length], s: Math.max(3, h.r * .45) * (.6 + Math.random() * .6), g: 600, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 16, sh: 2 }); } G.rocks = G.rocks.filter(r => r !== h); }
}
let OVT = 0; const overLock = () => performance.now() - OVT < 500;
function finish() {
  twoTapClear(); G.mode = 'over'; window.__toastHold = false; const s = Math.floor(G.score), mm = Math.floor(G.t / 60), ss = Math.floor(G.t % 60);
  try { G.best = Math.max(G.best, +localStorage.getItem('dg_best_' + opts.day) || 0); } catch (e) {} /* 다른 탭이 저장한 오늘 최고보다 낮으면 덮지 않음 */
  const nb = s > G.best; G.result = { score: s, time: G.t, stars: G.stars, near: G.nearPts };
  const cause = G.hit ? 'Lv.' + G.lv + ' 에서 ' + (CAUSE[G.hit.src] || '별똥별') + '에 맞음' : '';
  if (!G.debug) opts.submit(s);
  if (nb) { G.best = s; try { localStorage.setItem('dg_best_' + opts.day, s); } catch (e) {} sfx('best'); }
  if (G.bot) return;
  panel.innerHTML = '<div><h3>' + (nb ? '🎉 오늘 최고 기록!' : '💥 쾅! 부딪혔어요') + '</h3>' + (nb ? '<span class="nb">NEW BEST</span>' : '') + '<div class="sc">' + s.toLocaleString() + '</div>'
    + '<div class="st"><span>버틴 시간<b>' + mm + ':' + String(ss).padStart(2, '0') + '</b></span><span>모은 별<b>⭐' + G.stars + '</b></span><span>아슬아슬<b>+' + G.nearPts + '</b></span></div>'
    + (cause ? '<p class="cs">💥 ' + cause + '</p>' : '')
    + '<p>오늘 내 최고 ' + G.best.toLocaleString() + '점</p>'
    + '<button type="button" class="p1" data-k="r">▶ 다시 도전<span class="k">Enter</span></button><button type="button" class="p2" data-k="s">결과 공유</button><button type="button" class="p3" data-k="shop">🛍️ 이 게임 상점 (캐릭터·별똥별)</button><button type="button" class="p3" data-k="x">나가기</button></div>';
  panel.hidden = false; OVT = performance.now(); panel.classList.add('lk'); setTimeout(() => panel.classList.remove('lk'), 500);
  panel.onclick = e => { if (overLock()) return; /* 결과창이 뜬 뒤 0.5초는 누름 무시(건너뛰기 연타가 버튼에 맞지 않게) */ const k = e.target.closest('button') && e.target.closest('button').dataset.k; if (k === 'r') { panel.hidden = true; audioInit(); applySkin(); newGame(); last = performance.now(); } else if (k === 's') opts.share(s, G.result); else if (k === 'shop') close('shop'); else if (k === 'x') close(); };
}
// 멈춤: 손으로 멈추는 건 한 판에 1번(다른 게임과 같은 규칙). 자동 멈춤은 횟수에 안 셈. 다시 시작은 3초 카운트다운, 멈춘 동안 화면 가림.
function pause(p, auto) {
  if (!G || G.mode !== 'play') return;
  if (p) {
    if (paused || (G.cnt > 0 && !auto)) return; /* 자동 멈춤은 카운트다운 중에도 걸림(다시 시작하면 3초 새로) */
    if (!auto) { if (G.pauseLeft <= 0) { G.texts.push({ ui: 1, s: '멈춤은 한 판에 1번!', t: 0, col: C.rd }); return; } G.pauseLeft--; }
    paused = true; G.autoP = !!auto; if (A.ctx) A.ctx.suspend();
  } else { if (!paused) return; paused = false; G.cnt = 3; if (A.ctx) A.ctx.resume(); }
  G.drag = null; last = performance.now();
}
// 봇(밸런스·화면 시험용, #dgdebug 에서만): 앞으로 0.7초 안에 내려올 별똥별과 가장 먼 자리로
function botX() {
  // 후보 지점마다 그쪽으로 최고 속도로 움직인다고 보고 0.9초 동안 부딪히는지 시험
  const cand = []; for (let cx = XMIN; cx <= FW - XMIN; cx += 8) cand.push(cx);
  let bx = G.px, bc = 1e9;
  for (const cx of cand) {
    let hit = 0, px = G.px, minD = 1e9;
    for (let t = 0; t <= 1.5; t += 1 / 60) {
      px += (cx - px) * .2333; // 실제 끌기 이동(1/60초마다 14/60씩 다가감)과 같은 모델
      for (const r of G.rocks) { const ry = r.y + r.v * (t + 1 / 60), d = Math.hypot(r.x - px, ry - G.py) - r.r - PR; if (d < minD) minD = d; if (d < 4) { hit = 1 + (1.5 - t); break; } }
      if (hit) break;
    }
    let c = hit * 100 + Math.abs(cx - G.px) * .01 - Math.min(minD, 40) * .05 + Math.abs(cx - FW / 2) * .004;
    for (const b of G.bon) { const ty = (G.py - b.y) / b.v; if (ty > 0 && ty < .9 && Math.abs(b.x - cx) < 20) c -= 1; }
    if (c < bc) { bc = c; bx = cx; }
  }
  return bx;
}

/* ---------- 그리기 ---------- */
// 꾸미기 하나에 파일 하나(static/js/skin/dodge-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(DGA)를 건네고, 돌려받은 캐릭터는 HERO, 별똥별은 RKS·ROCKS 에 끼운다. 겉모습만이고 판정 크기·속도·점수는 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md
function skinPart(k, id) {
  if (!id || (k === 'ch' ? HERO.has(id) : RKS[id])) return; const n = 'dodge-' + k + '-' + id, F = window.NRS && window.NRS[n]; if (!F) { if (DEBUG && window.Bonus && Bonus.part) Bonus.part(n); return; }
  const q = F(k === 'ch' ? HERO.tools : { ...HERO.tools, ...ROCKS.tools, get RES() { return RES; } }); if (k === 'ch') { HERO.own[id] = q.draw; if (q.boom) SHIPC[id] = q.boom; } else { RKS[id] = { tail: q.tail, glow: q.glow, ember: q.ember, up: q.up }; ROCKS.own[id] = q; }
}
function applySkin() { try { const B = opts.bonus; if (B) { CH = B.gitem('dodge', 'ch'); RK = B.gitem('dodge', 'rk'); } } catch (e) {} skinPart('ch', CH); skinPart('rk', RK); if (!RKS[RK]) RK = ''; season(); if (SP) rockSet(RK); }
// 고른 꾸미기는 시작 화면에서 미리 굽는다(시작을 누른 뒤 첫 몇 초에 일이 몰려 멈칫하지 않게). 파일이 늦게 오거나 상점에서 바꾸면 bonus-look 신호 때 다시
// 계절 옷(하늘·지평선 동네): 그림은 static/js/skin/dodge-s-<계절>.js, 규칙은 docs/SHOP_CALENDAR.md 6장. 없거나 껐으면 SLD 가 비고 옛 모습 그대로
const SEAS = {}, SBK = []; let SEA = null, SLD = null; // SEA: 오늘 옷 · SBK: 구워 둔 땅(많아야 둘) · SLD: 지금 판이 입은 것
const amb = () => SLD && SLD.amber && G.tint === WV.wall.col ? SLD.amber : 1; // 하늘을 덮는 주황 구간 빛의 세기: 푸른 하늘에 그대로 얹히면 회갈색이 되는 계절 옷은 파일이 amber 로 줄인다
function season() { SEA = null; try { const n = Bonus.season('dodge'), F = n && NRS['dodge-s-' + n]; if (F) SEA = SEAS[n] = SEAS[n] || { n, ...F({ ...HERO.tools, ...ROCKS.tools, mkc }) }; } catch (e) {} }
// 땅은 폭·배율마다 한 번만 굽는다(주소줄이 접혀 높이만 바뀌면 자리만 옮긴다). 단위는 경기장 칸, (0,0) = 지평선 꼭대기, 옆·아래 30화소는 흔들릴 때의 여백. tall: 긴 폰은 지평선 아래가 길어 언덕을 둥글게, 짧은 화면은 땅이 얇아 납작하고 작게(동네가 기체 줄에 닿지 않는 크기)
function seaBake(W, S, H) {
  const tall = H / W > 2.1, key = SEA && [SEA.n, W, S, tall].join(), o = SBK.find(q => q.key === key); if (o || !SEA) return o;
  try {
    const w = W / S, sd = w / 2 - FW / 2, wide = sd > 110, k = wide ? Math.min(2.1, sd / 140) : tall ? .85 : .74, u = Math.ceil((wide ? 30 + 54 * k : 36) * S), vb = wide ? 12 : tall ? 52 : 14, E = { W, H: 9, S, by: 9, R: Math.max(w, FW) * (wide ? 1.4 : tall ? 3.2 : 12), cx: W / 2, sd, wide, tall, vb, k };
    const land = mkc(W + 60, u + vb * S + 30), c = land.getContext('2d'); c.translate(30 + W / 2, u); c.scale(S, S); c.lineCap = c.lineJoin = 'round'; const live = SEA.land(c, E); SEA.sky(mkc(9, 9).getContext('2d'), E); // 하늘은 성운만 미리 칠해 두고 buildBg 가 깐다
    const b = { ...SEA, key, u, E, land, live }; SBK.push(b); if (SBK.length > 2) SBK.shift(); return b;
  } catch (e) { SEA = null; }
}
let PREP = '';
function prep() {
  if (G || !SP) return; applySkin(); if (SEA) [[innerWidth, innerHeight], [screen.width, screen.height]].forEach(([w, h], i) => setTimeout(() => { const d = dprFor(w, h); if (!G) seaBake(Math.round(w * d), Math.min(w / FW, h / fhFor(w, h)) * d, h * d); }, 60 + i * 200)); // layout() 과 같은 식(전체 화면 크기도): 시작을 눌러도 다시 굽지 않는다
  const id = CH, f = HERO.own[id]; if (!f || PREP === id) return; PREP = id;
  // 계절 캐릭터는 부를 때마다 한 조각씩 굽는다: 한가할 때 작은 캔버스에 여러 번 불러 다 구워 둔다(판을 시작하면 그만둔다. 남은 것은 판 안에서 이어 굽는다)
  const c = mkc(8, 8).getContext('2d'), idle = window.requestIdleCallback ? q => requestIdleCallback(q, { timeout: 200 }) : q => setTimeout(q, 30); let n = 0;
  const go = () => { if (G || CH !== id || ++n > 180) return; try { f(c, performance.now() / 1000, 0); } catch (e) { return; } idle(go); }; idle(go);
}
const WX = wx => lay.ox + wx * lay.S, WY = wy => lay.oy + wy * lay.S;
function drawSky(dt) {
  const W = cv.width, H = cv.height, S = lay.S, T = performance.now() / 1000, v = G ? speed() / FH : .5;
  // 별 3겹 시차(0.2/0.5/1 × Lv 배율). 시작 0.6초는 가속(연출), Lv4 이상은 세로 속도선(알파 .25 이하)
  const boost = G && G.mode === 'play' && G.t < .6 ? 1 + 5 * (1 - G.t / .6) : 1, lvm = 1 + ((G ? G.lv : 1) - 1) * .06;
  const k = .2 * v * lvm * boost * (G && G.mode === 'dying' ? .15 : 1), streak = G && G.mode !== 'dying' && (G.lv >= 4 || boost > 1.5);
  for (const s of SKY) {
    const sp = [.2, .5, 1][s.z] * k;
    if (!paused) s.y += sp * dt; if (s.y > 1) { s.y -= 1; s.x = Math.random(); }
    const a = s.z === 0 ? .35 + .25 * Math.sin(T * 2 + s.tw) : s.z === 1 ? .6 : .85, sz = [1, 1.6, 2.2][s.z] * S * (1 + .15 * BT / BTL);
    x.fillStyle = s.z === 2 ? '#d8f6ff' : '#ffffff';
    if (streak && s.z > 0) { const L = sz + sp * H * .07; x.globalAlpha = Math.min(.25, a * .3); x.fillRect(s.x * W, s.y * H - L, sz * .6, L); x.globalAlpha = a * .7; x.fillRect(s.x * W, s.y * H, sz * .8, sz * .8); }
    else { x.globalAlpha = a; x.fillRect(s.x * W, s.y * H, sz, sz); }
  }
  // 가로 화면 바깥: 경기장 속도로 흐르는 먼지 줄(연출만)
  if (lay.ox > 60 * S && G) {
    // 점·짧은 줄 3겹 시차(먼 겹=느린 점, 가까운 겹=빠른 짧은 줄), 알파 .12 안팎
    const side = lay.ox, rx = lay.ox + FW * S, ZS = [.18, .45, .9], ZL = [0, 2, 4.5], ZW = [1.3, 1.5, 1.8];
    x.fillStyle = '#cfeaff';
    for (const d of DUST) {
      if (!paused) d.y += ZS[d.z] * d.v * v * boost * (G.mode === 'dying' ? .15 : 1) * dt; if (d.y > 1.03) { d.y -= 1.06; d.x = Math.random(); }
      const X = d.sd ? rx + d.x * (W - rx) : d.x * side, L = (ZL[d.z] * (.6 + v * .5)) * S, w = ZW[d.z] * S * (1 + .15 * BT / BTL); x.globalAlpha = .1 + d.z * .03; x.fillRect(X, d.y * H - L, w, L + w);
    }
  }
  x.globalAlpha = 1;
}
function drawRocks() {
  const S = lay.S, sk = rockSet(RK), tl = SP.tail[sk], gl = SP.glow[sk], gz = SP.gl[sk], bit = SP.bit[sk];
  x.globalCompositeOperation = 'lighter';
  for (const r of G.rocks) { const k = r.r / R0 * (r.vs || 1), X = WX(r.x), Y = WY(r.y + (r.dy || 0)), t = tl[r.hu == null ? 1 : r.hu], tw = t.w * k * S, th = t.h * k * S * (.75 + Math.min(.8, r.v / FH * .35)) * (r.tl || 1); x.globalAlpha = .9;
    if (r.ta) { x.save(); x.translate(X, Y); x.rotate(r.ta); x.drawImage(t.cv, -tw / 2, R0 * k * S - th, tw, th); x.restore(); } else x.drawImage(t.cv, X - tw / 2, Y + R0 * k * S - th, tw, th); }
  for (const f of G.fx) if (f.add) { const a = 1 - f.t / f.life; x.globalAlpha = a; if (bit && f.ci >= 0) { const z = f.s * S * (.9 + a * .9); x.drawImage(bit[f.ci].cv, WX(f.x) - z, WY(f.y) - z, z * 2, z * 2); continue; } if (f.ln) { x.strokeStyle = f.col; x.lineWidth = 2.2 * S * (.4 + a * .6); x.beginPath(); x.moveTo(WX(f.x), WY(f.y)); x.lineTo(WX(f.x - f.vx * .06), WY(f.y - f.vy * .06)); x.stroke(); continue; } x.fillStyle = f.col; const z = f.s * S * (.5 + a * .5); x.fillRect(WX(f.x) - z / 2, WY(f.y) - z / 2, z, z); }
  for (const r of G.rocks) { const h = gl.h * r.r / 16 * S * (r.vs || 1); x.globalAlpha = .55; x.drawImage(gl.cv, WX(r.x) - h, WY(r.y + (r.dy || 0)) - h * .8, h * 2, h * 2); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  for (const r of G.rocks) { const s = SP.rock[sk][r.k] || SP.rock[sk][0], h = s.h * r.r / R0 * S * (r.vs || 1); x.save(); x.translate(WX(r.x), WY(r.y + (r.dy || 0))); x.rotate(RKS[sk].up ? Math.sin(r.rot * 2.2 + r.k) * .2 : r.rot); x.drawImage(s.cv, -h, -h, h * 2, h * 2); x.restore(); if (gz) { const q = gz.h * r.r / R0 * S * (r.vs || 1); x.drawImage(gz.cv, WX(r.x) - q, WY(r.y + (r.dy || 0)) - q, q * 2, q * 2); } }
}
// 구간 색조(살짝) + 패턴 예고(거대 운석 빨간 줄, 운석 벽 틈 초록 표시, 휩쓸기 방향)
function drawWarn() {
  const S = lay.S, T = performance.now() / 1000, X0 = lay.ox, top = WY(0), H = FH * S, ry = WY(G.py + 14), rh = 12 * S, LY = Math.max(WY(120), HB + 19 * S); // 좁은 휴대폰은 시간 판(HB = 판 아래 끝)이 단추 밑으로 내려오므로 그 아래에
  if (G.tint) { const g = x.createLinearGradient(0, top, 0, top + H); g.addColorStop(0, G.tint); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .13 * G.tintA * amb(); x.fillStyle = g; x.fillRect(X0, top, FW * S, H); x.globalAlpha = 1; }
  const band = (x0, x1, col) => { x.fillStyle = col; x.fillRect(WX(x0), ry, (x1 - x0) * S, rh); };
  // 초록 괄호: 배 높이에서 안전한 칸 양쪽 끝을 세로로 표시
  const brk = (x0, x1) => { x.strokeStyle = C.gr; x.lineWidth = 3 * S; x.shadowColor = C.gr; x.shadowBlur = 8 * S; x.beginPath(); for (const [xx, d] of [[x0, 1], [x1, -1]]) { x.moveTo(WX(xx + d * 8), WY(G.py - 30)); x.lineTo(WX(xx), WY(G.py - 30)); x.lineTo(WX(xx), ry + rh); x.lineTo(WX(xx + d * 8), ry + rh); } x.stroke(); x.shadowBlur = 0; };
  const col = (x0, x1, c, e = 'rgba(0,0,0,0)') => { const g = x.createLinearGradient(0, top, 0, top + H); g.addColorStop(0, c); g.addColorStop(1, e); x.fillStyle = g; x.fillRect(WX(x0), top, (x1 - x0) * S, H); };
  const label = (s, xx, c, yy = LY) => { if (G.banner && G.banner.t < 1.3) return; /* 안내 글자는 구간 큰 글자가 사라진 뒤 */ LBL.push({ s, xx, c, yy }); }; LBL.length = 0;
  for (const w of G.warn) {
    if (G.t < w.from) continue; const fadeG = clamp((w.to - .1 - G.t) / .3, 0, 1); const bl = .7 + .3 * Math.sin(T * 18);
    if (w.k === 'giant') {
      col(w.gx - w.gr, w.gx + w.gr, 'rgba(255,60,60,.30)', SLD && SLD.red || undefined); // red: 붉은 하늘(가을)에서 기둥 아래쪽이 묻히지 않게 사라지는 끝 색
      x.globalAlpha = bl; band(w.gx - w.gr - PR, w.gx + w.gr + PR, C.rd); x.globalAlpha = 1;
      label('⚠ 거대 운석', w.gx > FW / 2 ? Math.max(62, w.gx - w.gr - 72) : Math.min(FW - 62, w.gx + w.gr + 72), '#ff6b6b'); // 기둥 옆(반대쪽)에: 떨어지는 운석에 안 가림
    } else if (w.k === 'wall') {
      const l = w.l, r = w.r;
      x.globalAlpha = fadeG; col(l, r, 'rgba(61,220,132,.22)'); x.globalAlpha = 1;
      x.globalAlpha = bl; band(0, l, C.rd); band(r, FW, C.rd); x.globalAlpha = 1; band(l, r, 'rgba(61,220,132,.8)'); brk(l, r);
      label('틈 ▼', w.gx, C.gr);
    } else if (w.k === 'sweep') {
      const hc = swX(w.dir, w.hole + .5), hl = hc - 33, hr = hc + 33, last = swX(w.dir, 6), sl = w.dir > 0 ? last + 22 : 0, sr = w.dir > 0 ? FW : last - 22;
      x.globalAlpha = fadeG; col(hl, hr, 'rgba(61,220,132,.18)'); col(sl, sr, 'rgba(61,220,132,.18)'); x.globalAlpha = 1;
      const c0 = Math.min(swX(w.dir, 0), last) - 11, c1 = Math.max(swX(w.dir, 0), last) + 11;
      x.globalAlpha = bl; band(c0, Math.max(c0, hl), C.rd); band(Math.min(c1, hr), c1, C.rd); x.globalAlpha = 1;
      band(hl, hr, 'rgba(61,220,132,.8)'); band(sl, sr, 'rgba(61,220,132,.8)'); brk(hl, hr); brk(sl, sr);
      const a = clamp((G.t - w.from) / .85, 0, 1); x.globalAlpha = G.banner && G.banner.t < 1.3 ? 0 : .85; x.fillStyle = WV.sweep.col; x.font = `${22 * S}px ${FONT_K}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < 4; i++) { const xx = w.dir > 0 ? 50 + i * 80 * a : FW - 50 - i * 80 * a; x.fillText(w.dir > 0 ? '▶' : '◀', WX(xx), LY); } x.globalAlpha = 1;
      label(w.dir > 0 ? '휩쓸기 ▶ 초록 칸으로' : '◀ 휩쓸기 · 초록 칸으로', FW / 2, C.gr, LY + 30 * S);
    }
  }
}
// 패턴 안내 글자: 운석보다 위에, 어두운 판을 깔아 항상 읽히게(살 길 안내)
const LBL = [];
function drawLabels() {
  if (!LBL.length) return; const S = lay.S, pd = 6 * S; x.font = `${20 * S}px ${FONT_K}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const l of LBL) { const tw = x.measureText(l.s).width, bw = tw + pd * 2, bh = 20 * S + pd * 2, cx = clamp(WX(l.xx), lay.ox + bw / 2 + 4 * S, lay.ox + FW * S - bw / 2 - 4 * S);
    x.globalAlpha = 1; x.fillStyle = 'rgba(10,4,24,.55)'; rrect(cx - bw / 2, l.yy - bh / 2, bw, bh, 6 * S); x.fill();
    x.lineWidth = 4 * S; x.strokeStyle = '#12052a'; x.strokeText(l.s, cx, l.yy); x.fillStyle = l.c; x.fillText(l.s, cx, l.yy); }
  LBL.length = 0;
}
function drawStars() {
  const S = lay.S;
  for (const b of G.bon) {
    const X = WX(b.x), Y = WY(b.y), p = 1 + Math.sin(b.a * 2) * .12, gh = SP.starGlow.h * S * p, h = SP.star.h * S * p;
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = .55; x.drawImage(SP.starGlow.cv, X - gh, Y - gh, gh * 2, gh * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.globalAlpha = b.y < 60 ? .4 : 1;
    x.save(); x.translate(X, Y); x.rotate(Math.sin(b.a) * .35); x.drawImage(SP.star.cv, -h, -h, h * 2, h * 2); x.restore(); x.globalAlpha = 1;
    { const yy = WY(G.py + 14), a = .7 + .3 * Math.sin(b.a * 3), z = 8 * S; x.globalAlpha = .1; x.fillStyle = C.ye; x.fillRect(X - 8 * S, Y, 16 * S, Math.max(0, yy - Y)); x.globalAlpha = a; x.shadowColor = C.ye; x.shadowBlur = 12 * S; x.beginPath(); x.moveTo(X - z, yy + z * 1.4); x.lineTo(X + z, yy + z * 1.4); x.lineTo(X, yy); x.fill(); x.shadowBlur = 0; x.globalAlpha = 1; }
    if (Math.sin(b.a * 3) > .7) { const sh = SP.spark.h * S; x.globalCompositeOperation = 'lighter'; x.drawImage(SP.spark.cv, X + 10 * S - sh, Y - 10 * S - sh, sh * 2, sh * 2); x.globalCompositeOperation = 'source-over'; }
  }
}
function drawRail() {
  const S = lay.S, y = WY(G.py + 20), x0 = lay.ox, x1 = lay.ox + FW * S, T = performance.now() / 1000;
  const g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(34,211,238,0)'); g.addColorStop(.5, 'rgba(34,211,238,.55)'); g.addColorStop(1, 'rgba(34,211,238,0)');
  x.fillStyle = g; x.fillRect(x0, y, FW * S, 1.5 * S);
  x.fillStyle = '#22d3ee55'; for (let i = 0; i < 20; i++) { const xx = ((i * 20 + T * 60) % FW); x.fillRect(WX(xx), y + 4 * S, 6 * S, 1 * S); }
}
const SAEK = ['#ff5a5f', '#ffd23f', '#3ddc84', '#4fb4ff', '#ffffff', '#ff8fd0']; // 색동
/* ── 캐릭터 꾸미기 그림(2026-12-28 새로 그림): 100칸 자로 채색해 굽고, 움직이는 부분만 매 프레임 그림. 겉모습만, 판정 반지름 11 동일 ── */
const HERO = (() => {
  const TAU = 6.2832, INK = '#1c1230', HS = {};
  const stops = (g, s) => { s.forEach((q, i) => typeof q === 'string' ? g.addColorStop(i / (s.length - 1), q) : g.addColorStop(q[0], q[1])); return g; };
  const lg = (c, a, b, d, e, s) => stops(c.createLinearGradient(a, b, d, e), s), rg = (c, a, b, r, s, fa = a, fb = b) => stops(c.createRadialGradient(fa, fb, 0, a, b, r), s);
  const ov = (c, a, b, rx, ry, f, r) => { c.beginPath(); c.ellipse(a, b, rx, ry, r || 0, 0, TAU); c.fillStyle = f; c.fill(); };
  const pg = (c, p, f) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
  const rr = (c, a, b, w, h, r, f) => { c.beginPath(); if (c.roundRect) c.roundRect(a, b, w, h, r); else c.rect(a, b, w, h); if (f) { c.fillStyle = f; c.fill(); } };
  const ln = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 4) c.lineTo(p[2], p[3]); else if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); c.stroke(); };
  // 팔·다리·꼬리: 잉크 선 위에 색 선(매 프레임)
  const limb = (c, col, w, ...p) => { ln(c, INK, w + 3.4, ...p); ln(c, col, w, ...p); };
  // 굽기: w×h 칸 그림(중심 0,0) + 잉크 선(i) + 바깥 빛 선(o, col)
  const bake = (w, h, fn, col, i = 1.9, o = 1.3) => {
    w += 24; h += 24; const R = .36 * RES * 1.3, cw = Math.ceil(w * R), ch = Math.ceil(h * R), mk = () => { const q = mkc(cw, ch); return [q, q.getContext('2d')]; };
    const [a, c] = mk(); c.scale(R, R); c.translate(w / 2, h / 2); c.lineJoin = c.lineCap = 'round'; fn(c);
    const ring = (src, r, f) => { const [q, d] = mk(); for (let n = 0; n < 16; n++) d.drawImage(src, Math.cos(n / 16 * TAU) * r * R, Math.sin(n / 16 * TAU) * r * R); d.globalCompositeOperation = 'source-in'; d.fillStyle = f; d.fillRect(0, 0, cw, ch); return q; };
    const [z, e] = mk(), k = i ? ring(a, i, INK) : a; if (o) { e.shadowColor = col; e.shadowBlur = 6 * R; e.drawImage(ring(k, o, col), 0, 0); e.shadowBlur = 0; } if (i) e.drawImage(k, 0, 0); e.drawImage(a, 0, 0);
    return { cv: z, w, h };
  };
  const put = (c, s, X = 0, Y = 0, r = 0, sx = 1, sy = 1) => { if (r || sx !== 1 || sy !== 1) { c.save(); c.translate(X, Y); c.rotate(r); c.scale(sx, sy); c.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); c.restore(); } else c.drawImage(s.cv, X - s.w / 2, Y - s.h / 2, s.w, s.h); };
  const spr = (id, mk) => HS[id + RES] || (HS[id + RES] = mk());
  const blink = T => (T % 3.4) < .13 ? 1 : 0, look = v => Math.round(clamp(v, -1, 1) * 2) / 2;
  // 분사 불꽃: 겹친 물방울 세 장, 속도 반대쪽으로 눕는다
  const flame = (c, X, Y, w, h, cols, lean, T, ph = 0) => { c.save(); c.globalCompositeOperation = 'lighter'; const f = .86 + .14 * Math.sin(T * 41 + ph) + .08 * Math.sin(T * 67 + ph * 2); c.globalAlpha = .5; { const r = h * .56, gx = X + lean * h * .22, gy = Y + h * .3; ov(c, gx, gy, r, r, rg(c, gx, gy, r, [cols[0], cols[3]])); } for (const [k, q, a] of [[1, cols[0], .55], [.68, cols[1], .8], [.36, cols[2], 1]]) { const L = h * f * (.45 + k * .55), W = w * k, tx = X + lean * L * .5; c.globalAlpha = a; c.fillStyle = q; c.beginPath(); c.moveTo(X - W, Y); c.quadraticCurveTo(X - W * 1.15 + lean * L * .2, Y + L * .45, tx, Y + L); c.quadraticCurveTo(X + W * 1.15 + lean * L * .2, Y + L * .45, X + W, Y); c.quadraticCurveTo(X, Y - W * .5, X - W, Y); c.fill(); } c.restore(); };
  // 큰 눈 한 쌍
  const eyes = (c, gx, y, L, bk, o = {}) => { const { rx = 4, ry = 5.4, ink = '#24122e', iris = '#5a3a86' } = o; for (const s of [-1, 1]) { const X = s * gx + L * 3.4; if (bk) { ln(c, ink, 1.9, X - rx, y + .6, X, y + ry * .62, X + rx, y + .6); continue; }
    ov(c, X, y, rx, ry, ink); c.save(); c.beginPath(); c.ellipse(X, y, rx * .88, ry * .9, 0, 0, TAU); c.clip(); ov(c, X, y + ry * .62, rx * .86, ry * .62, iris); c.restore(); ov(c, X - rx * .34, y - ry * .38, rx * .42, ry * .36, '#ffffff'); ov(c, X + rx * .36, y + ry * .4, rx * .2, ry * .17, '#ffffffd0'); } };

  /* 꼬마 우주인: 앞머리 보이는 투명 헬멧, 쌍발 분사 배낭, 펄럭이는 별 깃발 */
  const astroHead = (L, bk) => spr('ah' + L + bk, () => bake(92, 96, c => {
    c.translate(0, 6); ln(c, '#8d8bb8', 2.6, 17, -26, 22, -34, 22, -39);
    for (const s of [-1, 1]) rr(c, s * 29.6 - 5, -8, 10, 19, 4.4, lg(c, 0, -8, 0, 11, ['#ffc58a', '#ff8a3d', '#b8460f']));
    ov(c, 0, 0, 30.5, 30, rg(c, 0, 0, 34, ['#ffffff', [.45, '#f6f7ff'], [.78, '#c3c5ea'], '#8480bd'], -11, -14));
    c.save(); c.beginPath(); c.ellipse(0, 0, 30.5, 30, 0, 0, TAU); c.clip(); c.beginPath(); c.moveTo(-6.4, -32); c.quadraticCurveTo(-4.4, -24, -4.8, -14); c.lineTo(4.8, -14); c.quadraticCurveTo(4.4, -24, 6.4, -32); c.fillStyle = lg(c, 0, -30, 0, -14, ['#ffb56e', '#ff7f33']); c.fill(); c.restore();
    const vis = (g = 0) => { c.beginPath(); c.ellipse(0, 4, 24.6 - g, 20.6 - g, 0, 0, TAU); };
    vis(); c.fillStyle = lg(c, 0, -18, 0, 26, ['#ffd08a', '#ff8a3d', '#a83f10']); c.fill(); vis(2.8); c.fillStyle = lg(c, 0, -14, 0, 22, ['#1d2358', '#3a4a9a']); c.fill();
    c.save(); vis(2.8); c.clip(); const X = L * 3;
    ov(c, X, -2, 20.4, 17, lg(c, 0, -18, 0, 12, ['#8a4e26', '#5a2c14'])); ov(c, X, 8.4, 17, 15.2, rg(c, X, 6, 20, ['#ffe9d0', '#ffd3a8', '#eaa06f'], X - 4, 1));
    c.fillStyle = lg(c, 0, -18, 0, 4, ['#a8642f', '#6b3718']); c.beginPath(); c.moveTo(X - 19, 6); c.quadraticCurveTo(X - 20, -16, X, -17.4); c.quadraticCurveTo(X + 20, -16, X + 19, 6); c.quadraticCurveTo(X + 16.4, -1, X + 13, -3.4); c.quadraticCurveTo(X + 8.6, 1, X + 6, -3); c.quadraticCurveTo(X + 1, 3, X - 3.4, -3.4); c.quadraticCurveTo(X - 7, 1.4, X - 11.6, -3); c.quadraticCurveTo(X - 16, 0, X - 19, 6); c.fill(); // 앞머리
    ln(c, '#c98a4e', 1.3, X - 11, -10.6, X - 3, -14.6, X + 6, -12.8);
    for (const s of [-1, 1]) ov(c, X + s * 11.8, 13.4, 3.6, 2.2, '#ff8f7acc'); eyes(c, 7.3, 7.4, L * 1.9, bk, { rx: 3.5, ry: 4.7, iris: '#8a5a2a' });
    c.beginPath(); c.moveTo(X - 4.6 + L, 14.4); c.quadraticCurveTo(X + L, 15.8, X + 4.6 + L, 14.4); c.quadraticCurveTo(X + 3.6 + L, 20.4, X + L, 20.4); c.quadraticCurveTo(X - 3.6 + L, 20.4, X - 4.6 + L, 14.4); c.fillStyle = '#8f2436'; c.fill(); ov(c, X + L, 19, 2.4, 1.3, '#ff8f94');
    c.fillStyle = lg(c, -20, -14, 18, 24, ['rgba(190,235,255,.42)', [.4, 'rgba(160,220,255,.06)'], 'rgba(120,140,255,.26)']); c.fillRect(-28, -20, 56, 50); c.restore();
    c.strokeStyle = '#ffffffe6'; c.lineWidth = 2.9; c.beginPath(); c.ellipse(0, 4, 18.6, 14.8, 0, Math.PI * 1.06, Math.PI * 1.34); c.stroke(); c.lineWidth = 1.9; c.beginPath(); c.ellipse(0, 4, 18.6, 14.8, 0, Math.PI * 1.41, Math.PI * 1.46); c.stroke(); // 유리 반사
    c.strokeStyle = '#ffffffd0'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, 0, 27.4, 26.8, 0, Math.PI * 1.13, Math.PI * 1.36); c.stroke();
  }, '#9fe6ff'));
  const astroPack = () => spr('ap', () => bake(74, 62, c => { rr(c, -25, -20, 50, 34, 9, lg(c, 0, -20, 0, 14, ['#e9eaff', '#a7a5d6', '#6a66a4'])); for (const s of [-1, 1]) { const X = s * 24.5; rr(c, X - 6.4, -23, 12.8, 37, 6, lg(c, X - 6, 0, X + 6, 0, ['#ffcf9a', '#ff8a3d', '#a83f10'])); c.fillStyle = '#ffffffc0'; c.fillRect(X - 6.4, -8, 12.8, 3.6); pg(c, [X - 4.4, 14, X + 4.4, 14, X + 6.6, 22, X - 6.6, 22], lg(c, X - 6, 0, X + 6, 0, ['#8c93b8', '#e2e6fa', '#474c70'])); ov(c, X, 22, 6.2, 1.9, '#2a2748'); } }, '#9fe6ff'));
  const astroBody = () => spr('ab', () => bake(56, 50, c => { c.beginPath(); c.moveTo(-14, -17); c.quadraticCurveTo(-20, 2, -16.6, 12); c.quadraticCurveTo(0, 20, 16.6, 12); c.quadraticCurveTo(20, 2, 14, -17); c.closePath(); c.fillStyle = lg(c, -16, -14, 18, 14, ['#ffffff', '#eceefd', '#a5a2d2']); c.fill(); c.save(); c.clip(); c.fillStyle = lg(c, 0, 5, 0, 11, ['#ffb56e', '#f06f24']); c.beginPath(); c.moveTo(-22, 4); c.quadraticCurveTo(0, 11, 22, 4); c.lineTo(22, 9.4); c.quadraticCurveTo(0, 16.6, -22, 9.4); c.fill(); c.restore();
    ov(c, 0, -15.6, 15.4, 4.6, lg(c, -14, 0, 14, 0, ['#ffffff', '#ff9a4d', '#c04a12'])); rr(c, -9.4, -9.6, 18.8, 12, 3, lg(c, 0, -10, 0, 3, ['#4a5196', '#262b60'])); c.strokeStyle = '#7df0ff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-7.4, -4.8); c.lineTo(-4.4, -4.8); c.lineTo(-3, -7.6); c.lineTo(-1.2, -2.4); c.lineTo(0, -4.8); c.lineTo(1.6, -4.8); c.stroke(); ov(c, 5.4, -6.6, 1.5, 1.5, '#ff5a6a'); ov(c, 5.4, -2.6, 1.5, 1.5, '#ffd23f'); ov(c, 0, 9.7, 3, 2.6, lg(c, 0, 7, 0, 12, ['#fff6c8', '#ffb52a'])); }, '#9fe6ff'));
  function astro(c, T, v) {
    const lean = -v, sw = Math.sin(T * 5), L = look(v), bob = Math.sin(T * 3.2) * .8;
    // 깃대와 깃발(뒤): 고리 행성 무늬 천이 바람에 물결친다
    c.save(); c.translate(36, 17 + bob); c.rotate(.1 + v * .16); ln(c, INK, 5.4, 0, 9, 0, -52); ln(c, '#e6e9ff', 2.4, 0, 9, 0, -52); ov(c, 0, -53, 2.8, 2.8, '#ffd23f');
    const wv = q => Math.sin(T * 11 - q * 5.2) * (1.4 + Math.abs(v) * 1.8) * q, W = 22 * (1 - Math.max(0, v) * .3), top = [], bot = []; for (let i = 0; i <= 8; i++) { const q = i / 8; top.push([1 + q * W, -51 + wv(q) + q * 1.4]); bot.push([1 + q * W, -34 + wv(q + .1) + q * 1.8]); }
    const cloth = () => { c.beginPath(); top.forEach(p => c.lineTo(p[0], p[1])); for (let i = 8; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); }; cloth(); c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke(); c.fillStyle = lg(c, 0, 0, W, 0, ['#2f7dff', '#6a5bff', '#ff5fb0']); c.fill();
    c.save(); cloth(); c.clip(); for (let i = 0; i < 8; i++) { const d = Math.cos(T * 11 - i / 8 * 5.2); c.fillStyle = d > 0 ? `rgba(255,255,255,${d * .22})` : `rgba(20,10,60,${-d * .26})`; c.fillRect(1 + i / 8 * W, -56, W / 8 + .4, 30); } const mx = 1 + W * .42, my = -42.4 + wv(.42); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(mx + 1.6, my, 8.2, 2.7, -.34, 0, TAU); c.stroke(); ov(c, mx + 1.6, my, 4.7, 4.7, '#ffe98a'); c.beginPath(); c.ellipse(mx + 1.6, my, 8.2, 2.7, -.34, .12, 3.02); c.stroke(); c.restore(); c.restore();
    // 분사: 움직이는 반대쪽 노즐이 더 세다
    for (const s of [-1, 1]) flame(c, s * 24.5, 41, 6.4, 23 + Math.max(0, -s * v) * 17, ['#2f7dff', '#5fe3ff', '#ffffff', 'rgba(47,125,255,0)'], lean, T, s);
    put(c, astroPack(), 0, 19);
    for (const s of [-1, 1]) { const fx = s * 8.4 + lean * 7 + sw * s * 1.2, fy = 46 + sw * s * 1.4; limb(c, '#eceefd', 9, s * 7, 31, s * 8 + lean * 3, 38, fx, fy); ov(c, fx, fy + 1.6, 8, 6, INK); ov(c, fx, fy + 1.6, 6.3, 4.3, '#ff8a3d'); ov(c, fx - 1.6, fy + .2, 2.4, 1.3, '#ffd0a0'); } // 다리와 장화
    put(c, astroBody(), 0, 21);
    limb(c, '#f4f5ff', 8.4, 15.5, 13, 27, 21, 35.6, 17 + bob); ov(c, 36, 17 + bob, 6.8, 6.8, INK); ov(c, 36, 17 + bob, 5, 5, '#ff9a4d'); ov(c, 34.6, 15.4 + bob, 1.7, 1.4, '#ffe0c0');
    const wa = Math.sin(T * 7), hy = 1 - Math.abs(v) * 4 - wa * 2, hx = -41 + wa * 4; limb(c, '#ffffff', 8.4, -15, 13, -34, 24, hx, hy); ov(c, hx, hy, 6.8, 6.8, INK); ov(c, hx, hy, 5, 5, '#ff9a4d'); ov(c, hx - 1.4, hy - 1.6, 1.7, 1.4, '#ffe0c0'); // 손 흔들기
    put(c, astroHead(L, blink(T)), 0, -21 + bob * .6); const on = Math.sin(T * 6) > 0; ov(c, 22, -55 + bob * .6, 4.6, 4.6, INK); ov(c, 22, -55 + bob * .6, 3.2, 3.2, on ? '#ff5f8f' : '#a8305a'); if (on) { c.save(); c.globalCompositeOperation = 'lighter'; ov(c, 22, -55 + bob * .6, 9, 9, rg(c, 22, -55 + bob * .6, 9, ['rgba(255,95,143,.8)', 'rgba(255,95,143,0)'])); c.restore(); }
  }

  /* 우주 고양이: 어항 헬멧을 쓰고 종이 상자 로켓에 탄 치즈 고양이 */
  const catHead = (L, bk) => spr('ch' + L + bk, () => bake(84, 84, c => {
    c.translate(0, 1); const X = L * 2.4; ov(c, 0, 0, 33, 32, rg(c, 0, 0, 34, ['rgba(120,210,255,.34)', [.8, 'rgba(110,190,255,.4)'], 'rgba(180,240,255,.8)']));
    c.save(); c.beginPath(); c.ellipse(0, 0, 32, 31, 0, 0, TAU); c.clip(); for (const s of [-1, 1]) { c.save(); c.translate(X, 1); c.scale(s, 1); c.beginPath(); c.moveTo(5, -15); c.quadraticCurveTo(13, -24, 20.4, -26); c.quadraticCurveTo(24.4, -16, 23, -4); c.closePath(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.fillStyle = lg(c, 6, -24, 22, -4, ['#ffc67e', '#ef9038']); c.fill(); c.beginPath(); c.moveTo(11, -15.6); c.quadraticCurveTo(15, -20.4, 18.6, -21.4); c.quadraticCurveTo(20.8, -15, 20, -9); c.closePath(); c.fillStyle = '#ff9ab4'; c.fill(); c.restore(); }
    const hd = () => { c.beginPath(); c.moveTo(X, -17.6); c.bezierCurveTo(X + 15, -18, X + 25, -9, X + 25, 4); c.bezierCurveTo(X + 25, 17, X + 13, 23, X, 23); c.bezierCurveTo(X - 13, 23, X - 25, 17, X - 25, 4); c.bezierCurveTo(X - 25, -9, X - 15, -18, X, -17.6); c.closePath(); };
    hd(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(); c.fillStyle = rg(c, X, 2, 32, ['#ffe2b4', '#ffbe73', '#f0913c', '#b85e1c'], X - 8, -9); c.fill(); c.save(); hd(); c.clip(); c.fillStyle = '#d06f20'; // 이마·볼 줄무늬
    for (const [a, w, h] of [[0, 2.9, 10], [-7.4, 2.3, 7.4], [7.4, 2.3, 7.4]]) { c.beginPath(); c.moveTo(X + a - w, -19); c.quadraticCurveTo(X + a - w * .6, -19 + h, X + a * .8, -18 + h); c.quadraticCurveTo(X + a + w * .6, -19 + h, X + a + w, -19); c.fill(); } for (const s of [-1, 1]) for (const [y, l] of [[2, 6.4], [7.4, 5.4]]) { c.beginPath(); c.moveTo(X + s * 27, y - 2); c.lineTo(X + s * (25 - l), y + .4); c.lineTo(X + s * 27, y + 2.4); c.fill(); }
    ov(c, X, 15, 13, 9.4, '#fff4e2'); ov(c, X, 26, 24, 7, 'rgba(120,50,30,.18)'); c.restore();
    for (const s of [-1, 1]) ov(c, X + s * 17, 10.4, 3.9, 2.4, '#ff8f94bb'); eyes(c, 10.4, 3, L * 1.7, bk, { rx: 5.2, ry: 6.6, iris: '#4fb86a' });
    const Y = X + L * 1.6; c.beginPath(); c.moveTo(Y - 2.6, 9.4); c.quadraticCurveTo(Y, 8.2, Y + 2.6, 9.4); c.quadraticCurveTo(Y + 1.4, 12.2, Y, 12.4); c.quadraticCurveTo(Y - 1.4, 12.2, Y - 2.6, 9.4); c.fillStyle = '#ff6f98'; c.fill(); c.beginPath(); c.moveTo(Y - 3, 14.6); c.quadraticCurveTo(Y, 14, Y + 3, 14.6); c.quadraticCurveTo(Y + 2.2, 19.6, Y, 19.6); c.quadraticCurveTo(Y - 2.2, 19.6, Y - 3, 14.6); c.fillStyle = '#8f2436'; c.fill(); ov(c, Y, 18.2, 1.6, 1.1, '#ff8f94'); ln(c, '#5a2a1c', 1.3, Y - 5.6, 13.2, Y - 2.8, 16.4, Y, 13.2); ln(c, '#5a2a1c', 1.3, Y, 13.2, Y + 2.8, 16.4, Y + 5.6, 13.2);
    for (const s of [-1, 1]) for (const [y, e] of [[11, 9], [14.6, 15.6]]) ln(c, '#fff8ea', 1.1, X + s * 14, y, X + s * 20, y - .6, X + s * 27, e); c.restore();
    c.strokeStyle = '#d9f6ff'; c.lineWidth = 2.3; c.beginPath(); c.ellipse(0, 0, 32.4, 31.4, 0, 0, TAU); c.stroke(); // 어항 유리 테와 반사
    c.save(); c.beginPath(); c.ellipse(0, 0, 31.4, 30.4, 0, 0, TAU); c.clip(); c.fillStyle = lg(c, -26, -26, 22, 26, ['rgba(255,255,255,.34)', [.36, 'rgba(200,240,255,.05)'], [.74, 'rgba(150,200,255,0)'], 'rgba(150,170,255,.34)']); c.fillRect(-34, -34, 68, 68); c.restore();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.6; c.beginPath(); c.ellipse(0, 0, 26.6, 25.6, 0, Math.PI * 1.1, Math.PI * 1.32); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, 26.6, 25.6, 0, Math.PI * 1.39, Math.PI * 1.43); c.stroke(); c.strokeStyle = '#ffffff90'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(0, 0, 27.6, 26.8, 0, Math.PI * .1, Math.PI * .27); c.stroke();
  }, '#9fe6ff', 1.7));
  const KB = ['#f0c48a', '#dba566', '#b57c42', '#8a5628'];
  const catBox = f => spr('cb' + f, () => bake(118, 78, c => { c.translate(0, 4); // f: 뚜껑이 날개처럼 팔락이는 네 자세
    for (const s of [-1, 1]) { c.save(); c.translate(s * 27, -19); c.scale(s, 1); c.rotate(-.2 - [0, .13, .26, .13][f]); pg(c, [-3, -1, 9, -7, 25, -8, 28, 5, 12, 9, -3, 8], lg(c, 0, -8, 4, 9, ['#ffe2b4', '#e6b274', '#b07438'])); c.save(); c.clip(); c.fillStyle = 'rgba(110,60,20,.2)'; for (let i = -4; i < 28; i += 4) c.fillRect(i, -14, 1.2, 28); c.fillStyle = '#e63a4a'; c.fillRect(17, -14, 4.4, 28); c.restore(); ln(c, '#fff2d8', 1.4, 9, -6.4, 25, -7.4); c.restore(); }
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); pg(c, [23, 2, 35, 20, 34.4, 25, 21, 20], lg(c, 22, 2, 34, 24, ['#ff8a7a', '#e63a4a', '#96182e'])); ln(c, '#ffffff70', 1.2, 24.6, 6, 32.6, 18.6); c.restore(); } // 빨간 날개
    pg(c, [-6.6, 19, 6.6, 19, 8, 27.4, -8, 27.4], lg(c, -8, 0, 8, 0, ['#7a82a8', '#eef1ff', '#4a5078'])); ln(c, '#4a507870', 1, -7, 22, 7, 22); ln(c, '#4a507870', 1, -7.4, 24.6, 7.4, 24.6); // 깡통 분사구
    pg(c, [-28, -20, 28, -20, 25, 20, -25, 20], lg(c, -20, -20, 18, 22, [KB[0], KB[1], KB[2]])); c.save(); c.clip(); c.fillStyle = 'rgba(110,60,20,.16)'; for (let i = -26; i < 28; i += 4.4) c.fillRect(i, -20, 1.4, 42); c.fillStyle = lg(c, 0, -20, 0, -12, ['rgba(80,36,10,.42)', 'rgba(80,36,10,0)']); c.fillRect(-30, -20, 60, 9); c.fillStyle = '#fff0b8b8'; c.fillRect(-4.6, -20, 9.2, 42); c.fillStyle = '#ffffff50'; c.fillRect(-4.6, -20, 1.6, 42); c.restore(); // 골판지 결, 접착테이프
    ov(c, -15.6, 1.6, 7, 7, '#5a3a86'); ov(c, -15.6, 1.6, 5.2, 5.2, lg(c, -20, -3, -11, 6, ['#bff2ff', '#3f8cff'])); ov(c, -17.4, -.4, 1.5, 1.1, '#fff'); // 크레용 창문
    c.save(); c.translate(15, 1.4); c.rotate(.12); c.fillStyle = '#e63a4a'; ov(c, 0, 2.4, 4.6, 3.8, '#e63a4a'); for (const [a, b] of [[-5, -2.4], [-1.8, -5.2], [2, -5.2], [5.2, -2.2]]) ov(c, a, b, 1.7, 2.1, '#e63a4a'); c.restore(); // 발바닥 도장
    ln(c, '#fff2d8', 1.5, -28, -19.6, 28, -19.6);
  }, '#ffd9a0'));
  function cat(c, T, v) {
    const L = look(v), bob = Math.sin(T * 3.4) * 1, sw = Math.sin(T * 4.2);
    // 꼬리(뒤): 상자 뒤에서 말려 올라와 살랑인다
    const tx = 47 - v * 9 + sw * 5, ty = -25 + sw * 2, tp = [18, 26, 50 - v * 3, 34, 58 - v * 6, 2, tx, ty]; ln(c, INK, 12.4, ...tp); ln(c, '#f7a24a', 9, ...tp);
    for (const q of [.34, .56, .78]) { const b = i => { const p = 1 - q; return p * p * p * tp[i] + 3 * p * p * q * tp[i + 2] + 3 * p * q * q * tp[i + 4] + q * q * q * tp[i + 6]; }, X = b(0), Y = b(1), a = Math.atan2(3 * ((tp[7] - tp[1]) * .4), 3 * ((tp[6] - tp[0]) * .4)) - (q - .3) * 1.4; c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = '#d06f20'; c.fillRect(-1.5, -4.5, 3, 9); c.restore(); } ov(c, tx, ty, 4.6, 4.6, '#fff4e2');
    flame(c, 0, 48, 9, 28 + Math.abs(v) * 10, ['#ff4a1f', '#ffae3a', '#fff6cc', 'rgba(255,74,31,0)'], -v, T);
    pg(c, [-28, 1, 28, 1, 25, -4, -25, -4], INK); pg(c, [-26, .4, 26, .4, 23.4, -2.6, -23.4, -2.6], '#7a4a20'); // 상자 안쪽
    ov(c, 0, 3, 17, 7.4, INK); ov(c, 0, 3, 15, 5.6, '#e98f3c'); put(c, catHead(L, blink(T)), 0, -24 + bob); // 몸·머리
    ov(c, 0, 4.4 + bob * .4, 18.4, 5.6, INK); ov(c, 0, 4.4 + bob * .4, 16.6, 3.9, lg(c, -16, 0, 16, 0, ['#ffffff', '#8fd8ff', '#3f6fd0'])); ov(c, 0, 8 + bob * .4, 4.8, 4.8, INK); ov(c, 0, 8 + bob * .4, 3.5, 3.5, rg(c, 0, 8, 4, ['#fff8c8', '#ffd23f', '#a86a10'], -1.2, 6.6)); // 목 테와 방울
    put(c, catBox(Math.floor(T * 9) & 3), 0, 22); for (const s of [-1, 1]) { const X = s * 16, Y = 3.4 + (s < 0 ? Math.sin(T * 8) * .9 : 0); ov(c, X, Y, 7.4, 6.2, INK); ov(c, X, Y, 5.8, 4.7, lg(c, 0, Y - 5, 0, Y + 5, ['#fff8ec', '#ffd9a4'])); ln(c, '#a8602a', 1.1, X - 1.8, Y + 1, X - 1.8, Y + 4); ln(c, '#a8602a', 1.1, X + 1.8, Y + 1, X + 1.8, Y + 4); } // 상자를 짚은 앞발
  }

  /* 네온 꿀벌: 털 목도리, 유리빛 날개, 꿀단지 */
  const beeHead = (L, bk) => spr('bh' + L + bk, () => bake(66, 62, c => {
    const f = () => { c.beginPath(); c.moveTo(-5.4, -21.4); c.quadraticCurveTo(-6, -26, -3.4, -28.4); c.quadraticCurveTo(-2.4, -26, -1, -25); c.quadraticCurveTo(-.4, -28.6, 2.6, -30.4); c.quadraticCurveTo(2.4, -27, 3, -25); c.quadraticCurveTo(5, -27, 7.4, -27); c.quadraticCurveTo(5.4, -24, 6, -21.3); c.bezierCurveTo(19, -19.4, 26, -10, 25.6, 2); c.bezierCurveTo(25, 16, 13, 23.4, 0, 23.4); c.bezierCurveTo(-13, 23.4, -25, 16, -25.6, 2); c.bezierCurveTo(-26, -10, -19, -19.4, -5.4, -21.4); c.closePath(); }; f(); c.fillStyle = rg(c, 0, 0, 30, ['#fff8c0', '#ffe15a', '#ffb71f', '#c97a08'], -8, -10); c.fill(); c.save(); f(); c.clip();
    for (const s of [-1, 1]) for (const y of [-2, 3.6]) { c.fillStyle = '#5a2f8a'; c.beginPath(); c.moveTo(s * 28, y - 2.2); c.lineTo(s * 21.6, y); c.lineTo(s * 28, y + 1.8); c.fill(); } ov(c, L * 2, 27, 24, 11, 'rgba(160,80,0,.24)'); c.restore();
    for (const s of [-1, 1]) ov(c, s * 17.6 + L * 1.6, 9, 4.3, 2.8, '#ff7f8ecc'); eyes(c, 10.4, 1.6, L * 1.5, bk, { rx: 6.2, ry: 7.8, ink: '#2a1042', iris: '#a83fd0' });
    const X = L * 2.6; c.beginPath(); c.moveTo(X - 4.4, 10.6); c.quadraticCurveTo(X, 12.2, X + 4.4, 10.6); c.quadraticCurveTo(X + 3.2, 16.6, X, 16.6); c.quadraticCurveTo(X - 3.2, 16.6, X - 4.4, 10.6); c.fillStyle = '#8a1f3e'; c.fill(); ov(c, X, 15, 2.2, 1.3, '#ff8fa0'); ov(c, -12, -13, 6, 3, '#ffffffb0', -.6);
  }, '#ffe98a'));
  const beeBody = () => spr('bb', () => bake(56, 72, c => {
    c.fillStyle = '#3a1c5e'; pg(c, [-4.4, 24, 4.4, 24, 0, 33.6], lg(c, 0, 24, 0, 34, ['#5a2f8a', '#22d3ee'])); const b = () => { c.beginPath(); c.moveTo(0, -27); c.bezierCurveTo(17, -27, 22, -11, 20, 3); c.bezierCurveTo(18, 17, 8, 26.6, 0, 27); c.bezierCurveTo(-8, 26.6, -18, 17, -20, 3); c.bezierCurveTo(-22, -11, -17, -27, 0, -27); c.closePath(); };
    b(); c.fillStyle = rg(c, 0, 0, 32, ['#fff3a0', '#ffd23f', '#ffa61a', '#c26a06'], -8, -12); c.fill(); c.save(); b(); c.clip(); for (const [y, h] of [[-12, 7.6], [1.6, 7.6], [14.6, 6.6]]) { const g = (o, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(-26, y - o); c.quadraticCurveTo(0, y + 7 - o, 26, y - o); c.lineTo(26, y + h + o); c.quadraticCurveTo(0, y + 7 + h + o, -26, y + h + o); c.fill(); }; g(1.1, '#5fe9ff'); g(0, lg(c, -20, 0, 20, 0, ['#5a2f8a', '#38185e', '#200a3c'])); }
    c.fillStyle = lg(c, -20, 0, 20, 0, ['rgba(255,255,255,.34)', [.35, 'rgba(255,255,255,0)'], [.72, 'rgba(60,10,70,0)'], 'rgba(60,10,70,.4)']); c.fillRect(-26, -30, 52, 62); c.restore();
  }, '#ffe98a'));
  const beeWing = lo => spr('bw' + lo, () => { const W = lo ? 40 : 58, H = lo ? 28 : 40; return bake(W, H, c => { c.scale(lo ? .68 : 1, lo ? .68 : 1); const p = () => { c.beginPath(); c.moveTo(-24, 6); c.bezierCurveTo(-14, -12, 8, -19, 20, -11); c.bezierCurveTo(28, -4, 20, 9, 6, 12); c.bezierCurveTo(-6, 14, -18, 12, -24, 6); c.closePath(); };
    p(); c.fillStyle = lg(c, -22, 6, 22, -8, ['rgba(255,255,255,.85)', 'rgba(120,235,255,.62)', 'rgba(150,140,255,.6)', 'rgba(255,110,210,.72)']); c.fill(); c.save(); p(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.1; for (const [a, b] of [[14, -12], [23, -3], [16, 8], [2, 12]]) { c.beginPath(); c.moveTo(-23, 6); c.quadraticCurveTo(-4, b * .3, a, b); c.stroke(); } c.beginPath(); c.moveTo(2, -10); c.quadraticCurveTo(6, 0, 1, 11); c.moveTo(12, -11); c.quadraticCurveTo(16, -1, 11, 9); c.stroke(); c.restore(); p(); c.strokeStyle = '#eaffff'; c.lineWidth = 1.7; c.stroke(); }, '#7fefff', 0, 1.2); });
  const beePot = () => spr('bp', () => bake(36, 38, c => { c.beginPath(); c.moveTo(-9.4, -9); c.bezierCurveTo(-17, -2, -14, 12, -7, 13.6); c.lineTo(7, 13.6); c.bezierCurveTo(14, 12, 17, -2, 9.4, -9); c.closePath(); c.fillStyle = lg(c, -13, 0, 13, 0, ['#ffb8a0', '#e0603a', '#8a2a18']); c.fill(); rr(c, -11.4, -13, 22.8, 6, 3, lg(c, -11, 0, 11, 0, ['#ffd2bc', '#f07a50', '#a03a20']));
    c.fillStyle = lg(c, 0, -14, 0, 4, ['#fff3a0', '#ffc52a', '#ff9a0a']); c.beginPath(); c.moveTo(-10, -13); c.quadraticCurveTo(0, -17.4, 10, -13); c.lineTo(9.6, -8); c.quadraticCurveTo(8.4, -2.4, 6, -8); c.quadraticCurveTo(3, -10, 1.4, -6); c.quadraticCurveTo(-1, 5.4, -4, -6.4); c.quadraticCurveTo(-7, -10, -9.4, -7.6); c.closePath(); c.fill(); ov(c, -5, -12.4, 3, 1.1, '#ffffffd0'); pg(c, [4.4, .4, 8.4, 2.8, 8.4, 7.2, 4.4, 9.6, .4, 7.2, .4, 2.8], '#fff3c0'); ov(c, -8.4, 2, 1.7, 4.4, '#ffffff70'); }, '#ffe98a'));
  function bee(c, T, v) {
    const L = look(v), fl = Math.sin(T * 46), bob = Math.sin(T * 5) * 1.6; c.translate(0, bob);
    for (const s of [-1, 1]) for (const [lo, X, Y, r, a] of [[1, 28, 10, .42, .8], [0, 34, -9, -.28, .95]]) for (const [o, al] of [[.55, .4], [0, a]]) { c.save(); c.globalAlpha = al; c.translate(s * 9, 1); c.scale(s, 1); c.rotate(r * .35 + (fl * .3 + (o ? -fl * o : 0)) * (lo ? .8 : 1) - v * s * .12); put(c, beeWing(lo), X - 9, Y, r); c.restore(); } // 날개(잔상 한 겹)
    c.save(); c.translate(0, 4); c.rotate(v * .3 + Math.sin(T * 5) * .04); for (const s of [-1, 1]) for (const [y, e] of [[17, 25], [25, 33]]) limb(c, '#4a2478', 3.2, s * 14, y, s * 21, y + 1, s * 20 - v * 2, e); put(c, beeBody(), 0, 25, 0, 1.14, 1.04);
    for (const s of [-1, 1]) limb(c, '#5a2f8a', 3.6, s * 17, 6, s * 17, 13, s * 9, 15); put(c, beePot(), 0, 18, -v * .22, .72, .72); for (const s of [-1, 1]) { ov(c, s * 9.4, 15.4, 4, 3.8, INK); ov(c, s * 9.4, 15.4, 2.5, 2.3, '#8a5fd0'); } c.restore(); // 꿀단지를 안은 손
    c.fillStyle = INK; const fur = (r, h, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 15; i++) { const a = i / 15 * TAU, b = a - .15, d = a - .29; if (!i) { c.moveTo(Math.cos(a) * r * .84, 5 + Math.sin(a) * h * .8); continue; } c.quadraticCurveTo(Math.cos(d) * r * 1.04, 5 + Math.sin(d) * h * 1.06, Math.cos(b) * r * 1.02, 5 + Math.sin(b) * h * 1.12); c.lineTo(Math.cos(a) * r * .84, 5 + Math.sin(a) * h * .8); } c.closePath(); c.fill(); }; fur(24, 12.6, INK); fur(22, 10.8, '#fff6dc'); fur(17, 7, '#ffe9b0'); // 털 목도리
    for (const s of [-1, 1]) { const ex = s * 17 - v * 6 + Math.sin(T * 6 + s) * 1.4, ey = -51 + Math.abs(v) * 2; limb(c, '#9a74e0', 2.4, s * 8, -32, s * 8, -45, ex, ey); ov(c, ex, ey, 5.6, 5.6, INK); ov(c, ex, ey, 4.1, 4.1, '#ff5fb8'); ov(c, ex - 1.2, ey - 1.4, 1.4, 1.2, '#ffd6ee'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5 + .2 * Math.sin(T * 8 + s); ov(c, ex, ey, 10, 10, rg(c, ex, ey, 10, ['rgba(255,95,184,.8)', 'rgba(255,95,184,0)'])); c.restore(); } // 더듬이
    put(c, beeHead(L, blink(T)), 0, -16);
    for (let i = 0; i < 3; i++) { const q = (T * .9 + i / 3) % 1, X = -3 + Math.sin(i * 2.4) * 5 - v * (10 + q * 30), Y = 63 + q * 30; c.globalAlpha = (1 - q) * .95; c.beginPath(); c.moveTo(X, Y - 5.4); c.quadraticCurveTo(X + 3.8, Y + .6, X, Y + 3); c.quadraticCurveTo(X - 3.8, Y + .6, X, Y - 5.4); c.fillStyle = '#ffc52a'; c.fill(); ov(c, X - .9, Y, .9, 1.2, '#fff6c8'); } c.globalAlpha = 1; // 떨어지는 꿀방울
  }

  /* 미니 UFO: 외눈 외계인이 몰고, 견인 광선에 얼룩소가 둥둥 */
  const ufoDome = (L, bk) => spr('ud' + L + bk, () => bake(74, 66, c => {
    const d = () => { c.beginPath(); c.moveTo(-27, 22); c.bezierCurveTo(-30, -10, -18, -27, 0, -27); c.bezierCurveTo(18, -27, 30, -10, 27, 22); c.closePath(); }; d(); c.fillStyle = lg(c, 0, -28, 0, 22, ['#3a4fae', '#1b2060']); c.fill(); c.save(); d(); c.clip(); const X = L * 3.6;
    for (const s of [-1, 1]) { ln(c, INK, 4.2, X + s * 5, -8, X + s * 6, -17, X + s * 10, -19.4); ln(c, '#58c98a', 2.2, X + s * 5, -8, X + s * 6, -17, X + s * 10, -19.4); ov(c, X + s * 10, -19.4, 3.1, 3.1, INK); ov(c, X + s * 10, -19.4, 2.1, 2.1, '#fff27a'); }
    ov(c, X * .6, 24, 16, 12, INK); ov(c, X * .6, 24, 14.4, 10.4, lg(c, 0, 14, 0, 26, ['#ff9ad0', '#c03a8a'])); c.beginPath(); c.moveTo(X, -11.4); c.bezierCurveTo(X + 15, -11.8, X + 19.4, -1, X + 17, 7); c.bezierCurveTo(X + 14, 15.6, X + 7, 17.6, X, 17.6); c.bezierCurveTo(X - 7, 17.6, X - 14, 15.6, X - 17, 7); c.bezierCurveTo(X - 19.4, -1, X - 15, -11.8, X, -11.4); c.closePath(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(); c.fillStyle = rg(c, X, 2, 21, ['#e4ffc8', '#8ff0a0', '#3fbf86', '#1f7a68'], X - 5, -5); c.fill();
    if (bk) ln(c, '#1c4a3e', 2.2, X - 8 + L * 2, 2.4, X + L * 2, 7, X + 8 + L * 2, 2.4); else { ov(c, X + L * 2, 1.6, 9.4, 9, '#1c4a3e'); ov(c, X + L * 2, 1.6, 8.4, 8, '#ffffff'); ov(c, X + L * 4.6, 2, 5.4, 5.8, '#7a3fd8'); ov(c, X + L * 4.6, 2, 3.2, 3.6, '#1a0c2e'); ov(c, X + L * 4.6 - 2, -.8, 1.9, 1.8, '#fff'); } // 외눈
    ln(c, '#1c5a46', 1.7, X - 4 + L * 2, 12.4, X + L * 2, 15, X + 4 + L * 2, 12.4); for (const s of [-1, 1]) ov(c, X + s * 12.4, 9.6, 2.7, 1.7, '#ff9ab8cc');
    c.fillStyle = lg(c, -26, -24, 26, 20, ['rgba(255,255,255,.46)', [.34, 'rgba(190,240,255,.08)'], [.7, 'rgba(120,190,255,.03)'], 'rgba(230,180,255,.4)']); c.fillRect(-32, -30, 64, 56); c.restore();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-22.6, 6); c.quadraticCurveTo(-23.4, -10, -13.4, -18.6); c.stroke(); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-8.8, -21.4); c.lineTo(-5, -22.8); c.stroke(); c.strokeStyle = '#ffffff80'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(23.4, 10); c.quadraticCurveTo(23.8, -6, 16, -15.4); c.stroke();
  }, '#d9c2ff'));
  const ufoHull = () => spr('uh', () => bake(116, 58, c => {
    ov(c, 0, 13, 28, 10.4, lg(c, -26, 4, 26, 22, ['#6d5fb0', '#33246e', '#160c3c'])); ov(c, 0, 17.4, 16, 5, lg(c, 0, 12, 0, 22, ['#1fae9a', '#c8fff0'])); ov(c, 0, 18.6, 9.4, 2.6, '#ffffffd8');
    c.beginPath(); c.ellipse(0, 0, 50, 15.6, 0, 0, TAU); c.fillStyle = lg(c, -36, -14, 32, 18, ['#ffffff', [.2, '#ece2ff'], [.46, '#b89ff0'], [.74, '#6a48b8'], '#2a1660']); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(28,10,72,.46)'; c.beginPath(); c.ellipse(0, -8.6, 56, 15.4, 0, 0, TAU); c.rect(-60, 26, 120, -60); c.fill('evenodd'); c.strokeStyle = 'rgba(40,16,90,.32)'; c.lineWidth = 1.1; c.beginPath(); for (const a of [.18, .34, .5, .66, .82]) { const C1 = Math.cos(a * Math.PI), D1 = Math.sin(a * Math.PI); c.moveTo(C1 * 31, -7 + D1 * 8.6); c.lineTo(C1 * 49, -5 + D1 * 13); } c.stroke(); c.restore();
    c.beginPath(); c.ellipse(0, -8, 32, 8.6, 0, 0, TAU); c.moveTo(26.4, -9.6); c.ellipse(0, -9.6, 26.4, 5.8, 0, 0, TAU); c.fillStyle = lg(c, -32, -12, 32, 0, ['#fff6d0', '#ffcf4a', '#a8680c']); c.fill('evenodd'); // 금빛 받침 고리
    c.strokeStyle = '#ffffffc8'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, -1, 48, 13.6, 0, Math.PI * 1.03, Math.PI * 1.2); c.stroke(); for (let i = 0; i < 7; i++) { const [a, b] = lamp(i); ov(c, a, b, 4.2, 3.5, '#1c0c3e'); }
  }, '#d9c2ff'));
  const lamp = i => { const a = Math.PI * (.93 - i / 6 * .86); return [Math.cos(a) * 42, 2 + Math.sin(a) * 8.8]; };
  const cow = () => spr('uc', () => bake(52, 42, c => { // 옆모습 아기 얼룩소
    for (const [a, h] of [[-10, 13], [-4.4, 14.6], [5, 14.6], [10.4, 13]]) { rr(c, a - 2.1, 3, 4.2, h - 3, 1.6, '#f4efff'); c.fillStyle = '#4a3a5e'; c.fillRect(a - 2.1, h - 3, 4.2, 3); } ln(c, '#f4efff', 2.2, -14, -4, -20, -3, -20.4, 5); ov(c, -20.4, 6, 2.2, 2.8, '#4a3a5e');
    rr(c, -15.4, -9, 30, 15.4, 7, lg(c, 0, -9, 0, 7, ['#ffffff', '#e4daf4'])); c.save(); c.clip(); ov(c, -7, -6, 6, 4.8, '#3a2c4e'); ov(c, 4.4, 3.4, 5.4, 3.8, '#3a2c4e'); c.restore(); ov(c, 1, 7, 4, 2.6, '#ff9ab8');
    for (const s of [-1, 1]) { ov(c, 15.4 + s * 7.6, -12.4, 3.8, 2.1, s < 0 ? '#3a2c4e' : '#f4efff', s * .4); ln(c, '#ffdf9a', 2, 15.4 + s * 3.6, -16, 15.4 + s * 5, -19.4); } ov(c, 15.4, -9.6, 7.8, 8, lg(c, 0, -18, 0, 0, ['#ffffff', '#efe6fb'])); ov(c, 11.6, -13, 3.6, 4, '#3a2c4e'); ov(c, 15.6, -4.6, 6.4, 4.2, '#ffb3c8'); for (const s of [-1, 1]) { ov(c, 15.6 + s * 2.4, -4.8, 1, 1.2, '#a8506e'); ov(c, 15.4 + s * 3.6, -11, 1.9, 2.4, '#fff'); ov(c, 15.4 + s * 3.4, -10.8, 1.2, 1.6, '#1a0c2e'); }
  }, '#a8fff0', 1.7, 1.1));
  function ufo(c, T, v) {
    const L = look(v), bob = Math.sin(T * 3) * 1.6; c.translate(0, bob);
    // 견인 광선: 아래로 넓어지는 빛 + 위로 올라가는 고리 + 별가루, 속도 반대쪽으로 끌린다
    const dx = -v * 20, X = q => dx * q * q, W = q => 12 + q * 23, Y = q => 21 + q * 72; c.save(); c.globalCompositeOperation = 'lighter'; const beam = (w, a) => { c.beginPath(); c.moveTo(-W(0) * w, Y(0)); c.quadraticCurveTo(X(.5) - W(.5) * w, Y(.5), X(1) - W(1) * w, Y(1)); c.lineTo(X(1) + W(1) * w, Y(1)); c.quadraticCurveTo(X(.5) + W(.5) * w, Y(.5), W(0) * w, Y(0)); c.closePath(); c.fillStyle = lg(c, 0, Y(0), 0, Y(1), [`rgba(150,255,225,${a})`, [.6, `rgba(90,220,235,${a * .5})`], 'rgba(90,160,255,0)']); c.fill(); }; beam(1, .5 + .06 * Math.sin(T * 6)); beam(.55, .34);
    for (let i = 0; i < 4; i++) { const q = 1 - (T * .5 + i / 4) % 1; c.globalAlpha = Math.sin(q * Math.PI) * .8; c.strokeStyle = '#c8fff0'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(X(q), Y(q), W(q) * .94, W(q) * .2, 0, 0, TAU); c.stroke(); } for (let i = 0; i < 7; i++) { const q = 1 - (T * .7 + i * .37) % 1, a = Math.sin(i * 5.3) * .7; c.globalAlpha = Math.sin(q * Math.PI); ov(c, X(q) + W(q) * a, Y(q), 1.5, 1.5, '#ffffff'); } c.restore();
    const cq = .52 + Math.sin(T * 1.7) * .05; put(c, cow(), X(cq) + Math.sin(T * 1.1) * 2, Y(cq), Math.sin(T * 1.4) * .26 + v * .35, .86, .86);
    put(c, ufoDome(L, blink(T)), 0, -20); put(c, ufoHull(), 0, 7);
    c.save(); for (let i = 0; i < 7; i++) { const [a, b] = lamp(i), h = (i * 51 + Math.floor(T * 7) * 51) % 357, on = (i + Math.floor(T * 7)) % 3; ov(c, a, b + 7, 3.1, 2.5, `hsl(${h},100%,${on ? 62 : 82}%)`); if (!on) { c.globalCompositeOperation = 'lighter'; ov(c, a, b + 7, 9, 8, rg(c, a, b + 7, 9, [`hsla(${h},100%,70%,.75)`, `hsla(${h},100%,60%,0)`])); c.globalCompositeOperation = 'source-over'; } ov(c, a - .9, b + 6.2, .9, .7, '#ffffffd0'); } c.restore(); // 도는 불빛
  }
  /* 설날 까치: 청록 윤이 도는 긴 꼬리깃, 흰 어깨 깃 날개, 색동 목도리, 발에 매단 복주머니. 판정 칸(u) 자로 그려 MU 배로 굽는다 */
  const MU = 1 / .36, mag = (w, h, fn, i, o) => bake(w * MU, h * MU, c => { c.scale(MU, MU); fn(c); }, '#a8e4ff', i, o), pt = (c, f, col) => { c.beginPath(); f(); c.closePath(); c.fillStyle = col; c.fill(); };
  const magTail = () => spr('mt', () => mag(26, 29, c => { c.translate(0, -12.6); for (const [a, L, w] of [[-.66, 14.5, 2.3], [.66, 14.5, 2.3], [-.36, 19.5, 2.6], [.36, 19.5, 2.6], [0, 25, 2.9]]) { c.save(); c.rotate(a); pt(c, () => { c.moveTo(-w * .6, 0); c.quadraticCurveTo(-w, L * .6, -w * .8, L - 2); c.quadraticCurveTo(0, L + 1.6, w * .8, L - 2); c.quadraticCurveTo(w, L * .6, w * .6, 0); }, lg(c, -w, 0, w, L, ['#14304f', '#26a6b0', '#3a3fa8'])); ln(c, '#0f2346', .5, w * .72, L * .3, w * .8, L * .7, w * .62, L - 2.4); ln(c, '#7fe9ff99', .7, 0, 2, 0, L - 2.5); c.restore(); } }));
  const magWing = () => spr('mw', () => mag(22, 20, c => { c.translate(-8.8, -1.8);
    for (let i = 0; i < 5; i++) { c.save(); c.rotate(.74 - i * .22); const L = 11 + i * 1.7; pt(c, () => { c.moveTo(2, -1.6); c.quadraticCurveTo(L * .7, -2.7, L, -.4); c.quadraticCurveTo(L * .7, 2.4, 2, 1.8); }, i > 1 ? '#f3fbff' : '#24395e'); pt(c, () => { c.moveTo(L * .74, -2.2); c.quadraticCurveTo(L + .6, -1.6, L + .5, -.2); c.quadraticCurveTo(L - .6, 1.8, L * .74, 1.9); }, '#122039'); c.strokeStyle = 'rgba(143,214,255,.75)'; c.lineWidth = .5; c.beginPath(); c.moveTo(L * .6, 2.1); c.quadraticCurveTo(L - .5, 1.9, L + .5, -.2); c.stroke(); c.restore(); }
    pt(c, () => { c.moveTo(-1, -4); c.quadraticCurveTo(7, -7, 12, -3); c.quadraticCurveTo(9.5, 3.4, 1, 4.6); }, lg(c, 0, -5, 10, 4, ['#0f2346', [.45, '#2f7dff'], '#1b3f9e'])); ln(c, '#9fe4ffb0', .8, 1.5, -4, 7, -5.4, 10.8, -3); for (const q of [0, 1, 2]) ln(c, 'rgba(10,24,64,.55)', .6, 5 + q * 2, -4.6 + q * .5, 6.4 + q * 1.6, -1, 4.4 + q * 1.5, 2.6 - q * .7);
    pt(c, () => { c.moveTo(-1, -2.6); c.quadraticCurveTo(3.6, -3.4, 5, -.4); c.quadraticCurveTo(3, 2.6, -.6, 3.4); }, '#ffffff'); }));
  const magPouch = () => spr('mp', () => mag(11, 10.5, c => { c.scale(.74, .74); c.translate(0, -6.4); c.strokeStyle = '#ffd23f'; c.lineWidth = .9; c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(0, 3.4); c.lineTo(2.4, 0); c.stroke();
    pt(c, () => { c.moveTo(-1.7, 4); c.bezierCurveTo(-3, 5.4, -6.6, 7.4, -5.4, 10.6); c.quadraticCurveTo(-4.8, 12.2, 0, 12.2); c.quadraticCurveTo(4.8, 12.2, 5.4, 10.6); c.bezierCurveTo(6.6, 7.4, 3, 5.4, 1.7, 4); }, rg(c, 0, 7.4, 5.4, ['#ff8f7a', '#ec2f45', '#8f1230'], -1.6, 6.4)); pt(c, () => { c.moveTo(-3.8, 1.4); c.lineTo(-1.4, 2.4); c.lineTo(0, 1.1); c.lineTo(1.4, 2.4); c.lineTo(3.8, 1.4); c.lineTo(1.7, 4.4); c.lineTo(-1.7, 4.4); }, '#ff6a6a'); c.fillStyle = '#ffd23f'; c.fillRect(-2.3, 3.6, 4.6, 1.2); ov(c, 0, 8.6, 1.8, 1.6, '#ffd23f'); c.fillStyle = '#ec2f45'; c.fillRect(-.45, 7.8, .9, 1.6); }, 1.5, 1));
  const magBody = () => spr('mb', () => mag(18, 20.5, c => { c.translate(0, -3.4); for (const s of [-1, 1]) { ln(c, '#ffb03a', 1.4, s * 2.4, 10.4, s * 2.4, 12.8); ln(c, '#ffb03a', 1, s * 2.4 - 1.2, 13, s * 2.4 + 1.2, 13); } ov(c, 0, 3.2, 7.6, 8.6, rg(c, 0, 3, 11, ['#ffffff', [.55, '#eef6ff'], '#9fb6dc'], -2.4, 1)); c.save(); c.beginPath(); c.ellipse(0, 3.2, 7.6, 8.6, 0, 0, TAU); c.clip(); pt(c, () => { c.moveTo(-9, -8); c.lineTo(9, -8); c.lineTo(8.4, 2.2); c.quadraticCurveTo(4, 5.6, 0, 6.2); c.quadraticCurveTo(-4, 5.6, -8.4, 2.2); }, lg(c, 0, -5, 0, 6, ['#0a1226', '#23407c'])); c.restore(); }));
  const magHead = (L, bk) => spr('mh' + L + bk, () => mag(18.5, 20.5, c => { c.translate(0, 9.2); for (const [a, b] of [[-1.6, -17.6], [1.2, -18.4], [3.6, -16.6]]) ln(c, '#2b4c8e', 1.7, a * .3, -14.6, a * .5, -16.6, a, b);
    ov(c, 0, -7.6, 8.4, 7.9, rg(c, 0, -7.4, 10, ['#6f9cf0', [.34, '#23407c'], '#0a1226'], -3, -12)); ln(c, '#bfe4ffb0', 1, -6.4, -9.6, -5.6, -13.2, -2, -14.4);
    for (const s of [-1, 1]) { const X = s * 3.5; ov(c, s * 6, -4.4, 1.7, 1.1, '#ff7f9acc'); if (bk) { ln(c, '#eaf4ff', .9, X - 2.2, -8, X, -6.8, X + 2.2, -8); continue; } ov(c, X, -8, 2.8, 3.1, '#ffffff'); ov(c, s * 3.2 + L * .8, -7.8, 1.85, 2.2, '#0a1226'); ov(c, s * 3.2 + L * .8 - .6, -8.7, .8, .8, '#ffffff'); ov(c, s * 3.2 + L * .8 + .7, -6.8, .4, .4, '#ffffffcc'); }
    pt(c, () => { c.moveTo(-2.2, -5.6); c.quadraticCurveTo(0, -7.1, 2.2, -5.6); c.quadraticCurveTo(1, -3.4, 0, -2.4); c.quadraticCurveTo(-1, -3.4, -2.2, -5.6); }, lg(c, 0, -6.6, 0, -2.4, ['#ffe690', '#ff9a1f'])); ln(c, '#b35a00', .6, -1.9, -5.1, 0, -4.3, 1.9, -5.1); }));
  const magBand = () => spr('ms', () => mag(17.5, 8, c => { c.translate(0, -1.6); const f = q => [-7.4 + q * 14.8, -1.7 + Math.sin(q * 3.14) * 2.5]; for (let i = 0; i < 9; i++) { const [a, b] = f(i / 9), [d, e] = f((i + 1.1) / 9); pg(c, [a, b, d, e, d * .96, e + 3.4, a * .96, b + 3.4], SAEK[i % 6]); } pt(c, () => { c.moveTo(-7.2, .9); c.quadraticCurveTo(0, 5.8, 7.2, .9); c.lineTo(6.9, 1.8); c.quadraticCurveTo(0, 6.6, -6.9, 1.8); }, 'rgba(10,18,38,.24)'); }, 1.4, 0));
  function magpie(c, T, v) {
    const fl = Math.sin(T * 13), L = look(v), sw = Math.sin(T * 3.1) * .12 - v * .3;
    c.save(); c.translate(0, 6 * MU); c.rotate(-v * .22); put(c, magTail(), 0, 12.6 * MU); c.restore();
    for (const s of [-1, 1]) { c.save(); c.translate(s * 5.6 * MU, -MU); c.scale(s, 1); c.rotate(-.12 - fl * .42 + v * s * .1); put(c, magWing(), 8.8 * MU, 1.8 * MU); c.restore(); }
    // 목도리 두 끝: 목 뒤에서 나와 나는 반대쪽으로 날린다(몸보다 먼저 그려 배를 안 가림)
    for (const k of [0, 1]) { const f = q => { const w = Math.sin(T * 9 - q * 4 + k * 1.3) * 1.6 * q; return [(4 + q * (11 - k * 2.4) - v * (v > 0 ? 38 : 16) * q) * MU, (-.4 + k * 1.6 + q * (3.4 + k * 4) - Math.abs(v) * 3 * q + w) * MU]; }, n = 8, P = []; for (let i = 0; i <= n; i++) P.push(f(i / n));
      c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = 12.4; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke();
      for (let i = 0; i < n; i++) { c.strokeStyle = SAEK[(i + k * 2) % 6]; c.lineWidth = 8.6; c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.stroke(); } c.lineCap = 'round'; }
    c.save(); c.translate(0, 11.4 * MU); c.rotate(sw); put(c, magPouch(), 0, 4.4 * MU); c.restore();
    put(c, magBody(), 0, 3.4 * MU); put(c, magHead(L, blink(T)), 0, -9.2 * MU + Math.sin(T * 13 + 1) * .7); put(c, magBand(), 0, 1.6 * MU);
  }
  const F = { ufo, cat, bee, astro, magpie };
  return { has: id => !!F[id], own: F, tools: { TAU, INK, SAEK, lg, rg, ov, pg, rr, ln, limb, bake, put, spr, blink, look, flame, eyes, pt, mag, MU }, draw(c, id, u, T, v) { c.save(); c.lineJoin = c.lineCap = 'round'; c.scale(.36 * u, .36 * u); F[id](c, T, v); c.restore(); } };
})();
// 주인공: 기본 우주선 / 미니 UFO / 우주 고양이 / 꼬마 우주인 / 꿀벌 / 까치 (모두 코드로 그림, 판정 반지름 11 동일)
function drawHero() {
  const S = lay.S, X = WX(G.px), Y = WY(G.py), T = performance.now() / 1000, u = S;
  // 바닥 빛
  x.globalCompositeOperation = 'lighter'; const eh = SP.eng.h * S * 1.4; x.globalAlpha = .35; x.drawImage(SP.eng.cv, X - eh, Y + 20 * S - eh * .5, eh * 2, eh); x.globalAlpha = 1;
  // 엔진 불꽃(기본 우주선)
  if (!HERO.has(CH)) { const fl = 1 + Math.sin(T * 40) * .15 + Math.abs(G.vx) / 1200, fh = SP.engF.h * S; x.globalAlpha = .9; x.drawImage(SP.engF.cv, X - fh * .45, Y + 6 * S, fh * .9, fh * 1.6 * fl); x.drawImage(SP.eng.cv, X - fh * .3, Y + 6 * S, fh * .6, fh * 1.1 * fl); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'source-over';
  x.save(); x.translate(X, Y); x.rotate(G.tilt); x.scale(1.25, 1.25);
  if (HERO.has(CH)) HERO.draw(x, CH, u, T, clamp(G.vx / 300, -1, 1));
  else {
    // 기본: 네온 요격기 '노바'
    x.shadowColor = C.cy; x.shadowBlur = 14 * u;
    const g = x.createLinearGradient(0, -16 * u, 0, 12 * u); g.addColorStop(0, '#e9fdff'); g.addColorStop(.45, '#22d3ee'); g.addColorStop(1, '#0e4f8a'); x.fillStyle = g;
    x.beginPath(); x.moveTo(0, -17 * u); x.lineTo(5 * u, -6 * u); x.lineTo(15 * u, 7 * u); x.lineTo(14 * u, 11 * u); x.lineTo(5 * u, 8 * u); x.lineTo(0, 12 * u); x.lineTo(-5 * u, 8 * u); x.lineTo(-14 * u, 11 * u); x.lineTo(-15 * u, 7 * u); x.lineTo(-5 * u, -6 * u); x.closePath(); x.fill(); x.shadowBlur = 0;
    x.strokeStyle = '#ffffffaa'; x.lineWidth = 1 * u; x.stroke();
    x.fillStyle = '#0b2a4a'; x.beginPath(); x.moveTo(-6 * u, 5 * u); x.lineTo(-13 * u, 9 * u); x.lineTo(-6 * u, 7 * u); x.fill(); x.beginPath(); x.moveTo(6 * u, 5 * u); x.lineTo(13 * u, 9 * u); x.lineTo(6 * u, 7 * u); x.fill();
    const cg = x.createLinearGradient(0, -10 * u, 0, 2 * u); cg.addColorStop(0, '#ffd6f0'); cg.addColorStop(1, '#ff3d9a'); x.fillStyle = cg; x.beginPath(); x.ellipse(0, -4 * u, 2.8 * u, 6 * u, 0, 0, 7); x.fill();
    x.fillStyle = '#ffffffcc'; x.beginPath(); x.ellipse(-.9 * u, -6.5 * u, .9 * u, 2 * u, 0, 0, 7); x.fill();
    const bl = Math.floor(T * 4) % 2; x.fillStyle = bl ? '#ff3d4d' : '#ffd23f'; x.beginPath(); x.arc(-14 * u, 9 * u, 1.5 * u, 0, 7); x.fill(); x.fillStyle = bl ? '#3ddc84' : '#22d3ee'; x.beginPath(); x.arc(14 * u, 9 * u, 1.5 * u, 0, 7); x.fill();
  }
  x.restore();
}
function rrect(X, Y, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); }
let HB = 0; // 시간 판이 단추 아래로 내려왔을 때 그 아래 끝(아니면 0)
function hud() {
  if (G.nohud) return;
  const W = cv.width, d = lay.dpr * Math.max(1, lay.s * .8), sp = speed() / FH, lvp = (G.t % 10) / 10;
  const top = 10 * lay.dpr, fw = W - lay.ox * 2, up = lay.ox <= 4 || (W < cv.height && W < 560 * lay.dpr), L = up ? 10 * lay.dpr : fw < 380 * d && lay.ox > 170 * d ? lay.ox - 152 * d : lay.ox + 10 * lay.dpr; // up = 세로 휴대폰(판 도중 주소줄이 나와 화면이 짧아져 양옆이 조금 비어도): 점수·별을 위에, 긴 BEST 는 시간 판 아래 줄에
  x.textBaseline = 'top'; x.textAlign = 'left';
  // 받침(운석·빛 위에서도 읽히게)
  { const cmb = G.combo > 1 && G.t - G.lastNear < 2 && G.mode === 'play'; x.font = `${18 * d}px ${FONT_N}`; let w = x.measureText(Math.floor(G.score).toLocaleString()).width; x.font = `${13 * d}px ${FONT_N}`; if (G.best > 0) w = Math.max(w, x.measureText('BEST ' + Math.max(G.best, Math.floor(G.score)).toLocaleString()).width); if (cmb) w = Math.max(w, x.measureText('COMBO x3').width * 15 / 13); w = Math.max(w, 20 * d + x.measureText(String(G.stars)).width * 14 / 13);
    x.fillStyle = 'rgba(10,4,30,.55)'; rrect(L - 7 * d, top - 6 * d, w + 14 * d, (up ? (G.best > 0 ? 71 : 50) + (cmb ? 21 : 0) : cmb ? 88 : 71) * d, 9 * d); x.fill(); }
  { const gp = G.mode === 'dying' && G.stop <= 0 && G.dead < .5 ? 1 - Math.pow(G.dead / .5, 2) : 0, st = Math.floor(G.score).toLocaleString(); // 죽은 뒤 마지막 0.5초: 점수가 화면 가운데로 모이며 1→1.6배(결과창 숫자로 이어짐)
    if (gp > 0) { x.globalAlpha = .5 * gp; x.fillStyle = '#060318'; x.fillRect(0, 0, W, cv.height); x.globalAlpha = 1; }
    const ps = (1 + .08 * (BT / BTL)) * (1 + .6 * gp * (lay.ox > 4 ? 1.6 : 1)); x.font = `${18 * d}px ${FONT_N}`; let tw = x.measureText(st).width;
    if (up && gp <= 0) { const bx = hudBtns.offsetLeft ? hudBtns.offsetLeft * lay.dpr : W, room = bx < 190 * d ? bx - 12 * d - L : Math.min(W / 2, bx - 50 * d - 8 * lay.dpr) - 56 * d - L; if (tw * 1.08 > room) { x.font = `${Math.max(10, 18 * room / (tw * 1.08)) * d}px ${FONT_N}`; tw = x.measureText(st).width; } } // 자릿수가 늘어도 시간 판에 안 가리게
    x.save(); x.translate(L + (W / 2 - L) * gp, top + 9 * d + (cv.height * .42 - top - 9 * d) * gp); x.scale(ps, ps); x.fillStyle = C.ye; x.shadowColor = C.ye; x.shadowBlur = (10 + 8 * BT / BTL + 14 * gp) * d; x.fillText(st, -tw / 2 * gp, -9 * d); x.restore(); x.shadowBlur = 0; } // 점수: 박자에 1.08배 튐
  if (G.best > 0) { x.font = `${13 * d}px ${FONT_N}`; x.fillStyle = '#b9b0e6'; x.fillText('BEST ' + Math.max(G.best, Math.floor(G.score)).toLocaleString(), L, top + (up ? 50 : 26) * d); }
  { const h = 9 * d; x.drawImage(SP.star.cv, L - 3 * d, top + (up ? 24.5 : 44.5) * d, h * 2.2, h * 2.2); } x.font = `${14 * d}px ${FONT_N}`; x.fillStyle = '#ffd23f'; x.fillText(String(G.stars), L + 20 * d, top + (up ? 26 : 46) * d);
  if (G.combo > 1 && G.t - G.lastNear < 2 && G.mode === 'play') { x.font = `${15 * d}px ${FONT_N}`; x.fillStyle = G.combo > 2 ? '#ff5fb0' : C.ye; x.shadowColor = x.fillStyle; x.shadowBlur = 8 * d; x.fillText('COMBO x' + G.combo, L, top + (up ? (G.best > 0 ? 68 : 50) : 64) * d); x.shadowBlur = 0; }
  const mm = Math.floor(G.t / 60), ss = Math.floor(G.t % 60), bL = hudBtns.offsetLeft ? hudBtns.offsetLeft * lay.dpr : W, nar = up && bL < 190 * d, cx = nar ? W - 62 * d : Math.min(W / 2, bL - 50 * d - 8 * lay.dpr); x.save(); HB = nar ? top + 110 * d : 0; if (nar) x.translate(0, 58 * d); // 폭 320 휴대폰: 시간 판은 오른쪽 단추 아래로
  x.fillStyle = 'rgba(10,4,30,.55)'; rrect(cx - 52 * d, top - 6 * d, 104 * d, 58 * d, 9 * d); x.fill();
  x.textAlign = 'center'; x.font = `${16 * d}px ${FONT_N}`; x.fillStyle = '#fff'; x.fillText(mm + ':' + String(ss).padStart(2, '0'), cx, top);
  const bw = 80 * d; x.fillStyle = '#ffffff1f'; x.fillRect(cx - bw / 2, top + 24 * d, bw, 5 * d);
  const col = sp > 1.4 ? C.rd : sp > 1 ? C.or : C.cy; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 8 * d; x.fillRect(cx - bw / 2, top + 24 * d, bw * lvp, 5 * d); x.shadowBlur = 0;
  x.font = `${13 * d}px ${FONT_N}`; x.fillStyle = col; x.fillText('Lv.' + G.lv, cx, top + 35 * d); x.restore();
}
function draw(dt) {
  const S = lay.S;
  x.save();
  if (G.shake > 0) { x.drawImage(OUT || BG, 0, 0); /* 흔들려 비는 가장자리 띠: 하늘을 먼저 깔아 둔다(안 깔면 죽는 순간의 하얀 번쩍임이 띠에만 겹겹이 쌓였다) */ const m = 12 * G.shake * lay.dpr; x.translate(Math.round((Math.random() * 2 - 1) * m), Math.round((Math.random() * 2 - 1) * m)); } // 화소 단위로(소수점만큼 밀리면 미리 그린 하늘이 느린 길로 빠짐)
  // 바깥(성운·행성·달)은 미리 그린 OUT 한 장을 붙인다. OUT 은 0.1초마다·박자 때, 성운 장은 0.15초마다 한쪽씩 다시 그린다(한 프레임에 하나만)
  const bp0 = BT / BTL;
  if (OUT) { if (VT - OTT >= .1 || VT < OTT || OBN !== BN) drawOut(); else if (VT - NBT >= .15 || VT < NBT) drawNeb(1 - NBK); x.drawImage(OUT, 0, 0); } else x.drawImage(BG, 0, 0);
  if (PLN.length) { const p = PLN[0], r = p.r;
    // 박자 빛: 행성·달 몸통만 밝게 덧칠 / 4박 강박: 바깥에 원형 파동(tint, 알파 .06, 0.4초 동안 반지름 0→화면 폭)
    if (bp0 > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .3 * bp0; for (const q of PLN) x.drawImage(q.cv, q.cx - q.h, q.cy - q.h); x.globalCompositeOperation = 'source-over'; }
    // 고리를 도는 작은 달(9초에 한 바퀴): 행성 뒤로 갈 때는 가려진다
    { const th = VT * .698, ex = Math.cos(th) * r * 1.9, ey = Math.sin(th) * p.ry, cs = Math.cos(p.tl), sn = Math.sin(p.tl), mx = ex * cs - ey * sn, my = ex * sn + ey * cs; if (!(ey < 0 && mx * mx + my * my < r * r)) { x.globalAlpha = ey < 0 ? .55 : .95; x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(p.cx + mx, p.cy + my, r * (ey < 0 ? .05 : .065), 0, 7); x.fill(); } }
    if (WVT > 0) { const q = 1 - WVT / .4, W = cv.width; x.save(); x.beginPath(); x.rect(0, 0, lay.ox, cv.height); x.rect(lay.ox + FW * S, 0, W, cv.height); x.clip(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = (G && G.tint) || '#b9a4ff'; x.globalAlpha = .06; x.lineWidth = 110 * S; x.beginPath(); x.arc(W / 2, cv.height / 2, q * W, 0, 7); x.stroke(); x.globalAlpha = .1 * (1 - q); x.lineWidth = 5 * S; x.beginPath(); x.arc(W / 2, cv.height / 2, q * W + 55 * S, 0, 7); x.stroke(); x.restore(); }
    x.globalAlpha = 1; }
  // 구간이 바뀌면 바깥을 그 구간 색으로 0.6초 물들인다(알파 .10 → 0, 단색 사각형 2개뿐이라 캐시를 건드리지 않음)
  if (G.outT > 0 && lay.ox > 4 && G.tint) { const q = G.outT / .6; x.globalCompositeOperation = 'lighter'; x.globalAlpha = .1 * q * (2 - q) * amb(); x.fillStyle = G.tint; x.fillRect(0, 0, lay.ox, cv.height); x.fillRect(lay.ox + FW * S, 0, cv.width - lay.ox - FW * S, cv.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  if (G.lvP > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .2 * G.lvP / .4; x.fillStyle = '#8f7bff'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  drawSky(dt);
  // 테두리 가까운 운석 빛이 경기장 바깥까지 번진다(가로 화면)
  if (lay.ox > 4 && G.rocks.length) {
    const gl = SP.glow[RK]; x.save(); x.beginPath(); x.rect(0, 0, lay.ox, cv.height); x.rect(lay.ox + FW * S, 0, cv.width, cv.height); x.clip(); x.globalCompositeOperation = 'lighter';
    for (const r of G.rocks) { const d = Math.min(r.x, FW - r.x); if (d > 110) continue; const h = gl.h * r.r / 16 * S * 1.5 * (1 + (1 - d / 110)); x.globalAlpha = .25 + .2 * (1 - d / 110); x.drawImage(gl.cv, WX(r.x) - h, WY(r.y) - h, h * 2, h * 2); }
    x.restore();
  }
  // 박자 맥동(그림만): 경기장 배경 밝기 +8%(0.12초)
  const bp = BT > 0 ? BT / BTL : 0, bs = BS / .2;
  if (bp > 0 && BLK) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = (lay.ox <= 4 ? .11 : .16) * bp * amb(); // 휴대폰은 화면 전체가 경기장이라 약하게(위아래 띠가 박자를 대신 보여 준다)
    x.fillStyle = G.tint || '#b9a4ff'; x.fillRect(lay.ox, 0, FW * S, cv.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  if (SLD) { x.save(); x.beginPath(); x.rect(lay.ox, 0, FW * S, cv.height); x.clip(); drawFar(dt); x.restore(); } // 계절 옷: 먼 운석은 지평선과 동네 뒤로 떨어진다(땅보다 먼저)
  if (HZ && (bp > 0 || bs > 0)) { // 바닥 레일(분홍 지평선): 박자마다 밝게, 4박마다 강박은 1.6배 굵게 + 빛 띠 0.2초
    const hr = HZ.R + (SLD ? 1.7 * S : 0); x.globalCompositeOperation = 'lighter'; x.strokeStyle = SLD ? SLD.rim : '#ff9ee8'; // 계절 옷은 땅이 선을 덮는 만큼 위로
    if (bs > 0) { x.globalAlpha = .5 * bs; x.lineWidth = 14 * S; x.beginPath(); x.arc(HZ.cx, HZ.cy, hr + 4 * S, 3.4, 6.0); x.stroke(); }
    x.globalAlpha = Math.min(1, .7 * bp + bs); x.lineWidth = 2.5 * S * (1 + .6 * bs); x.beginPath(); x.arc(HZ.cx, HZ.cy, hr, 3.4, 6.0); x.stroke(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  if (SLD) { const y = Math.round(HZ.cy - HZ.R), b = y - SLD.u + SLD.land.height; x.drawImage(SLD.land, -30, y - SLD.u); if (b < cv.height + 40) x.drawImage(SLD.land, 0, SLD.land.height - 1, SLD.land.width, 1, -30, b, SLD.land.width, cv.height + 40 - b); x.save(); x.translate(HZ.cx, y); x.scale(S, S); SLD.live(x, VT); x.restore(); } // 계절 옷의 지평선 동네: 흐르는 별 앞, 테두리·돌·기체 뒤
  if (lay.ox > 4) { x.globalAlpha = .35 + .55 * bp; x.strokeStyle = G.tint || C.cy; x.lineWidth = (1 + 1.5 * bp) * S; x.beginPath(); x.moveTo(lay.ox, 0); x.lineTo(lay.ox, cv.height); x.moveTo(lay.ox + FW * S, 0); x.lineTo(lay.ox + FW * S, cv.height); x.stroke(); x.globalAlpha = 1; }
  // 구간 큰 글자: 운석보다 먼저(뒤에). 첫 순간 알파 .6 → 0.5초부터 0.8초에 걸쳐 사라짐
  if (G.banner) { const b = G.banner, a = Math.min(1, b.t * 6, (1.3 - b.t) / .8), z = Math.max(1, lay.s * .8) * lay.dpr, sc = 1 + Math.max(0, .25 - b.t) * 1.2; x.save(); x.globalAlpha = Math.max(0, a) * .6; x.translate(cv.width / 2, cv.height * .4); x.scale(sc, sc); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${46 * z}px ${FONT_K}`; x.lineWidth = 8 * z; x.strokeStyle = '#12052a'; x.strokeText(b.s, 0, 0); x.fillStyle = G.tint || '#fff'; x.shadowColor = G.tint; x.shadowBlur = 24 * z; x.fillText(b.s, 0, 0); x.shadowBlur = 0; x.font = `${13 * z}px ${FONT_N}`; x.fillStyle = '#fff'; x.fillText('WAVE ' + G.wv, 0, -40 * z); x.restore(); }
  x.save(); x.beginPath(); x.rect(lay.ox, 0, FW * S, cv.height); x.clip();
  if (!SLD) drawFar(dt); drawWarn(); drawRail(); drawStars(); drawRocks(); drawLabels();
  for (const f of G.fx) if (f.sm && f.t >= 0) { const p = f.t / f.life; x.globalAlpha = .35 * Math.sqrt(1 - p); x.fillStyle = f.col; x.beginPath(); x.arc(WX(f.x), WY(f.y), (10 + 50 * (1 - (1 - p) * (1 - p))) * S, 0, 7); x.fill(); }
  for (const f of G.fx) if (!f.add && !f.sm) { const a = f.sh ? Math.min(1, (f.life - f.t) / .3) : 1 - f.t / f.life; x.globalAlpha = a; x.fillStyle = f.col; const z = f.s * S;
    if (f.sh) { x.save(); x.translate(WX(f.x), WY(f.y)); x.rotate(f.rot); x.beginPath(); if (f.sh === 1) { x.moveTo(-z * .7, -z * .35); x.lineTo(z * .8, -z * .1); x.lineTo(-z * .2, z * .55); } else { x.moveTo(-z * .5, -z * .45); x.lineTo(z * .45, -z * .5); x.lineTo(z * .55, z * .3); x.lineTo(-z * .35, z * .5); } x.closePath(); x.fill(); x.restore(); }
    else x.fillRect(WX(f.x) - z / 2, WY(f.y) - z / 2, z, z); }
  x.globalAlpha = 1;
  if (G.mode === 'play' || G.mode === 'ready' || (G.mode === 'dying' && (G.stop > 0 || G.dead > DEAD0 - .15)) || G.mode === 'poster') drawHero();
  if (G.mode === 'dying' && G.hit) { const h = G.hit, a = G.stop > 0 ? 1 : Math.max(0, Math.min(1, (G.dead - (DEAD0 - .6)) / .4)); x.globalAlpha = a; x.strokeStyle = C.rd; x.lineWidth = 3 * S; x.shadowColor = C.rd; x.shadowBlur = 12 * S; x.beginPath(); x.arc(WX(h.x), WY(h.y), (h.r + 4) * S, 0, 7); x.stroke(); x.lineWidth = 2 * S; x.beginPath(); x.arc(WX(G.px), WY(G.py), (PR + 6) * S, 0, 7); x.stroke(); x.shadowBlur = 0; x.globalAlpha = 1; }
  if (G.boom > 0) { const gl = SP.glow[RK], a = Math.min(1, G.boom), h = (50 + 50 * (1 - a)) * S; x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * a; x.drawImage(gl.cv, WX(G.px) - h, WY(G.py) - h, h * 2, h * 2); x.globalAlpha = a * .7; const e = SP.eng, h2 = h * .7; x.drawImage(e.cv, WX(G.px) - h2, WY(G.py) - h2, h2 * 2, h2 * 2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  for (const r of G.rings) { if (r.t < 0) continue; const p = r.t / .5, a = 1 - p, e = 1 - a * a * a, rr = (r.boom ? 90 * r.boom * e : r.go ? 60 * e : 30 * p) * S; x.globalAlpha = Math.max(0, r.boom ? 1 : a); x.strokeStyle = r.col; x.lineWidth = Math.max(.01, (r.boom ? 4 * a : 3) * S); x.shadowColor = r.col; x.shadowBlur = 14 * S; x.beginPath(); x.arc(WX(r.x), WY(r.y), rr, 0, 7); x.stroke(); x.shadowBlur = 0; }
  x.globalAlpha = 1;
  for (const t of G.texts) if (!t.ui && t.k) {
    // 아슬 글자: 1.6→1 튀어나옴(0.15초) + 흰 외곽선, 18px 이상
    const pop = t.t < .15 ? 1.6 - .6 * t.t / .15 : 1, fz = Math.max(18 * lay.dpr, 19 * S);
    x.globalAlpha = Math.max(0, Math.min(1, (.8 - t.t) / .3)); x.save(); x.translate(WX(clamp(t.x, 60, FW - 60)), WY(t.y - t.t * 34)); x.scale(pop, pop);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${fz}px ${FONT_K}`; x.lineJoin = 'round';
    x.lineWidth = 7 * lay.dpr; x.strokeStyle = '#12052a'; x.strokeText(t.s, 0, 0); x.lineWidth = 4 * lay.dpr; x.strokeStyle = '#ffffff'; x.strokeText(t.s, 0, 0);
    x.fillStyle = t.col; x.fillText(t.s, 0, 0); x.restore();
  }
  x.globalAlpha = 1;
  for (const t of G.texts) if (!t.ui && !t.k) { x.globalAlpha = Math.max(0, 1 - t.t / .8); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = t.k ? `${17 * S}px ${FONT_K}` : `${12 * S}px ${FONT_N}`; x.fillStyle = t.col; x.shadowColor = t.col; x.shadowBlur = 8 * S; x.fillText(t.s, WX(t.x), WY(t.y - t.t * 40)); x.shadowBlur = 0; }
  x.globalAlpha = 1;
  x.restore(); x.restore();
  if (G.redV > 0 && RVG) { x.globalAlpha = .4 * (1 - (1 - G.redV) * (1 - G.redV)); x.fillStyle = RVG; x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; } // 죽음: 가장자리 붉은 그라데이션 .4→0(1초, 캐시)
  if (G.edge > 0) { const a = G.edge / .2, c = G.tint || '#ffffff', W = cv.width, H = cv.height, d = 40 * lay.dpr, eg = edgeGrad(c, W, H, d); // 구간 시작: 네 변에서 안쪽 40px 로 사라지는 빛(그라데이션은 색·크기마다 한 번만 만듦)
    x.globalAlpha = a; x.fillStyle = eg[0]; x.fillRect(0, 0, W, d); x.fillStyle = eg[1]; x.fillRect(0, H - d, W, d); x.fillStyle = eg[2]; x.fillRect(0, 0, d, H); x.fillStyle = eg[3]; x.fillRect(W - d, 0, d, H); x.strokeStyle = c; if (lay.ox > 4) { x.globalAlpha = a; x.lineWidth = 4 * lay.dpr; x.strokeRect(lay.ox, -20, FW * S, H + 40); } x.globalAlpha = 1; }
  if (lay.ox <= 4 && G.mode === 'play' && BT > 0) { const bq = BT / BTL, eh = 6 * lay.dpr * (1 + .6 * BS / .2); x.globalAlpha = .5 * bq; x.fillStyle = G.tint || '#b9a4ff'; x.fillRect(0, 0, cv.width, eh); if (!SLD) x.fillRect(0, cv.height - eh, cv.width, eh); x.globalAlpha = 1; } // 휴대폰: 위아래 가장자리 박자 띠(계절 옷은 땅을 일자로 자르므로 위만. 아래는 지평선이 번쩍인다)
  if (G.flash > 0) { x.fillStyle = `rgba(255,255,255,${G.flash})`; x.fillRect(0, 0, cv.width, cv.height); }
  for (const t of G.texts) if (t.ui && t.t >= 0) { const z = lay.dpr * Math.max(1, Math.min(1.4, lay.s * .7)), pop = t.t < .12 ? 1.3 - 2.5 * t.t : 1; x.save(); x.globalAlpha = Math.max(0, Math.min(1, (1.6 - t.t) * 2)); x.translate(cv.width / 2, cv.height * .55 - t.t * 12 * lay.dpr); x.scale(pop, pop); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${20 * z}px ${FONT_K}`; x.lineJoin = 'round'; x.lineWidth = 6 * z; x.strokeStyle = '#12052a'; x.strokeText(t.s, 0, 0); x.fillStyle = t.col; x.shadowColor = t.col; x.shadowBlur = 14 * lay.dpr; x.fillText(t.s, 0, 0); x.restore(); } // Lv 글자: 화면 .55 자리, 20px 이상
  x.globalAlpha = 1;
  hud();
  const d = lay.dpr;
  if (paused) {
    x.fillStyle = '#060318'; x.globalAlpha = .97; x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = C.ye; x.font = `${20 * d}px ${FONT_N}`; x.fillText('PAUSE', cv.width / 2, cv.height * .42);
    x.fillStyle = '#cfc8ff'; x.font = `${14 * d}px ${FONT_K}`; x.fillText(G.autoP ? '자동 멈춤은 횟수에 들어가지 않아요' : '남은 멈춤 ' + G.pauseLeft + '회 (한 판에 1번)', cv.width / 2, cv.height * .42 + 40 * d);
    x.fillText('화면을 누르거나 아무 키나 누르면 계속', cv.width / 2, cv.height * .42 + 66 * d);
  } else if (G.cnt > 0) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.ye; x.font = `${42 * d}px ${FONT_N}`; x.shadowColor = C.ye; x.shadowBlur = 20 * d; x.fillText(String(Math.ceil(G.cnt)), cv.width / 2, cv.height * .4); x.shadowBlur = 0; }
  else if (G.mode === 'ready' || (G.t < 1 && G.mode === 'play')) {
    const zz = d * Math.max(1, Math.min(1.4, lay.s * .75));
    if (G.mode === 'play' && G.t < .55) { const p = G.t / .55, sc = 1 + .7 * Math.pow(1 - p, 3); x.save(); x.globalAlpha = Math.max(0, 1 - p * p); x.translate(cv.width / 2, cv.height * .42); x.scale(sc, sc); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${54 * zz}px ${FONT_N}`; x.lineJoin = 'round'; x.lineWidth = 10 * zz; x.strokeStyle = '#12052a'; x.strokeText('GO!', 0, 0); x.fillStyle = C.ye; x.shadowColor = C.or; x.shadowBlur = 26 * zz; x.fillText('GO!', 0, 0); x.shadowBlur = 0; x.restore(); }
    if (G.mode === 'ready') { const T = performance.now() / 1000; x.globalAlpha = .75 + .25 * Math.sin(T * 5); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.ye; x.font = `${26 * zz}px ${FONT_K}`; x.shadowColor = C.ye; x.shadowBlur = 16 * d; x.fillText(matchMedia('(pointer:coarse)').matches ? '화면을 누르면 시작!' : '← → 키나 클릭으로 시작!', cv.width / 2, cv.height * .45); x.shadowBlur = 0; }
    x.globalAlpha = G.mode === 'ready' ? 1 : Math.max(0, 1 - G.t * 4); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `${18 * zz}px ${FONT_K}`; x.shadowColor = '#000'; x.shadowBlur = 6 * d;
    x.fillText(matchMedia('(pointer:coarse)').matches ? '화면을 누른 채 좌우로 끌어서 피하기' : '← → 키(또는 마우스 끌기)로 피하기', cv.width / 2, cv.height * .62);
    x.fillStyle = C.ye; x.fillText('★ 노란 별 +50 · 아슬아슬 비키기 +5', cv.width / 2, cv.height * .62 + 32 * zz); x.shadowBlur = 0; x.globalAlpha = 1;
  }
}
let FRZ = false; // 디버그: 실시간 진행 멈춤(사진용 __dg.tick)
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; // 시작 준비가 길면 첫 장면은 음수가 된다
  if (!G || G.mode === 'poster' || FRZ) return;
  frame(dt);
}
function frame(dt) {
  const sp = G.fast || 1; if (!paused && G.mode !== 'play') VT += dt; /* 판 중에는 update 가 VT 를 올린다(step 사진에서도 흐름) */ BT = Math.max(0, BT - dt); BS = Math.max(0, BS - dt); WVT = Math.max(0, WVT - dt); FC += dt;
  if (!paused && G.cnt > 0) { G.cnt -= dt; if (G.cnt <= 0) G.cnt = 0; }
  else if (!paused && G.mode === 'play') {
    acc += dt * sp; let n = 0; const maxN = 6 * sp;
    while (acc >= STEP && n < maxN) { update(STEP); acc -= STEP; n++; if (G.mode !== 'play') { acc = 0; break; } }
    if (n >= maxN) acc = 0;
    if (A.ctx) music(G.lv);
    // 박자: 소리가 나면 music() 이 예약한 박 시각에, 소리가 없으면(음소거·오디오 없음) 같은 BPM 그림 시계로
    if (A.ctx && !A.muted && A.ctx.state === 'running') { const ct = A.ctx.currentTime; while (A.bq.length && A.bq[0] <= ct) { A.bq.shift(); beat(); } }
    else { A.bq.length = 0; const b0 = BPH; BPH += dt * (112 + Math.min(36, (G.lv - 1) * 4)) / 60; if ((BPH | 0) > (b0 | 0)) beat(); }
  } else if (G.mode === 'dying') {
    // 슬로모션으로 별똥별이 계속 흘러가는 동안 폭발
    G.dieT += dt;
    if (G.stop > 0) { G.stop -= dt; G.flash = Math.max(0, G.flash - dt * 5.8); if (G.stop <= 0) explode(); draw(dt); return; }
    if (G.skipQ && G.dieT >= .8) G.dead = 0;
    G.dead -= dt; for (const r of G.rocks) { r.y += r.v * dt * .15; r.rot += r.vr * dt * .15; } for (const b of G.bon) b.y += b.v * dt * .15; stepFx(dt);
    if (G.dead <= 0) finish();
  } else { acc = 0; if (G.mode === 'over') stepFx(dt); }
  draw(dt);
}
function fs() {
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return;
  const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return;
  try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { if (lay.cw !== (ov.clientWidth || innerWidth) || lay.ch !== (ov.clientHeight || innerHeight)) layout(); }).catch(() => {}); /* 크기가 그대로면 다시 짜지 않는다: 판을 지워 한 장 까맣게 나오고 배경을 한 번 더 구웠다 */ } catch (e) {}
}
function open() {
  ov.hidden = false; document.documentElement.style.overflow = 'hidden';
  applySkin(); if (!DEBUG) fs(); audioInit(); paused = false; panel.hidden = true; newGame();
  last = performance.now(); acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function close(why) {
  twoTapClear();
  window.__toastHold = false; cancelAnimationFrame(raf); ov.hidden = true; document.documentElement.style.overflow = ''; panel.hidden = true;
  if (A.ctx) A.ctx.suspend();
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
  const r = G && G.result; opts.onExit(r || null, why); G = null; paused = false;
}
function warm() { const w = innerWidth, h = innerHeight; RES = resFor(Math.min(w / FW, h / fhFor(w, h)) * dprFor(w, h)); SP = buildSprites(); /* layout() 과 같은 식: 시작을 눌러도 다시 굽지 않는다 */ rockSet(''); prep(); addEventListener('bonus-look', prep); try { document.fonts && document.fonts.load('10px "Press Start 2P"'); document.fonts && document.fonts.load('16px "Black Han Sans"', '별똥별 유성우 거대 운석 벽 휩쓸기 틈 아슬 화면을 누르면 시작 키나 클릭으로 끌어서 피하기 노란 비키기 초록 칸으로 최고 속도 자동 멈춤은 횟수에 들어가지 않아요 남은 회 한 판에 번'); } catch (e) {} }
window.DodgeGame = {
  boot(o) {
    opts = o; if (!ov) { mkDom(); warm(); }
    const api = { open };
    if (DEBUG) window.__dg = { open, close, G: () => G, pause, layout, rockPics: () => SP.rock[RK].map(o => o.cv), bot(b) { if (b) begin(); G.bot = b; }, fast(n) { G.fast = n; }, god(b) { G.god = b; }, skin(ch, rk) { CH = ch || ''; skinPart('ch', CH); skinPart('rk', rk); RK = RKS[rk] ? rk : ''; if (SP) rockSet(RK); },
      poster() { hudBtns.hidden = true; G.nohud = 1; G.texts = []; G.rings = []; G.fx = []; G.px = FW * .5; G.tilt = -.12; G.vx = -300; G.rocks = [[50, 250, 14], [140, 400, 9], [330, 300, 16], [370, 470, 8], [250, 520, 11], [80, 520, 7]].map((q, i) => ({ x: q[0], y: q[1] * FH / 560, r: q[2], v: FH * 1.3, rot: i * 1.3, vr: 0, k: i % 3 })); G.bon = [{ x: 300, y: FH * .62, v: 1, a: 0 }]; for (const r of G.rocks) for (let i = 0; i < 10; i++) { ember(r); const f = G.fx[G.fx.length - 1]; f.t = Math.random() * f.life * .8; f.y -= Math.random() * r.r * 3; } G.mode = 'poster'; draw(0); const W = cv.width, H = cv.height, d = lay.dpr; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${64 * d}px ${FONT_K}`; x.lineWidth = 10 * d; x.strokeStyle = '#1a0630'; x.strokeText('별똥별 피하기', W / 2, H * .2); x.shadowColor = '#ff8a3d'; x.shadowBlur = 30 * d; const tg = x.createLinearGradient(0, H * .12, 0, H * .28); tg.addColorStop(0, '#fff3c4'); tg.addColorStop(.5, '#ffd23f'); tg.addColorStop(1, '#ff8a3d'); x.fillStyle = tg; x.fillText('별똥별 피하기', W / 2, H * .2); x.shadowBlur = 0; x.font = `${14 * d}px ${FONT_N}`; x.fillStyle = '#22d3ee'; x.shadowColor = '#22d3ee'; x.shadowBlur = 12 * d; x.fillText('METEOR DODGE', W / 2, H * .31); x.shadowBlur = 0; },
      freeze(b) { FRZ = !!b; }, tick(dt, n) { for (let i = 0; i < (n || 1); i++) frame(dt); }, step(n) { begin(); for (let i = 0; i < n && G && G.mode === 'play'; i++) update(STEP); }, draw: () => draw(0), vis: () => ({ VT, BT, BN, FC, FLT, WVT, far: FAR.length, pln: PLN.map(p => [p.cx, p.cy]) }) };
    return api;
  },
};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy = () => { try { return !!(G && G.mode === 'play'); } catch (e) { return false; } };
})();

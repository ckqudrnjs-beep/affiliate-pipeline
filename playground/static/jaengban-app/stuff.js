/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 길 위의 것들 그림. 바닥(진창·얼음·물·벨트·발판), 뜀틀, 갈림 섬, 부서지는 더미, 오가는 것, 덤. 자리와 시각은 sim.js 가 정하고 여기는 그리기만 한다.
import * as THREE from '/duel-app/vendor/three.module.js';
import { LAY } from './look.js';
import { compose, kit, WB, S2, cellUV, M, G } from './kit.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 6; return t; };
const TEX = {}; const tex = k => TEX[k] || (TEX[k] = MAKE[k]());
let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const blobs = (g, w, h, n, cols, r0, r1, sq = .6) => { for (let i = 0; i < n; i++) { const x = rn() * w, y = rn() * h, r = r0 + rn() * (r1 - r0); g.fillStyle = cols[i % cols.length]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * sq, 0, 0, 7); g.fill(); } } };
// 화살: 앞(v 위쪽)으로 뾰족하다
const arrow = (g, w, y, h, t, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(w * .08, y + h); g.lineTo(w * .5, y + h * .35); g.lineTo(w * .92, y + h); g.lineTo(w * .92, y + h - t); g.lineTo(w * .5, y + h * .35 - t); g.lineTo(w * .08, y + h - t); g.closePath(); g.fill(); };
const MAKE = {
  mud: () => cv(256, 256, (g, w, h) => { g.fillStyle = '#4b2f1c'; g.fillRect(0, 0, w, h); blobs(g, w, h, 46, ['rgba(36,20,10,.55)', 'rgba(104,70,42,.5)', 'rgba(72,45,26,.6)'], 10, 40); blobs(g, w, h, 16, ['rgba(214,196,168,.35)'], 3, 11, .35); }),
  sand: () => cv(128, 128, (g, w, h) => { g.fillStyle = '#d9bd83'; g.fillRect(0, 0, w, h); blobs(g, w, h, 40, ['rgba(170,130,70,.25)', 'rgba(255,240,200,.3)'], 4, 16); }),
  ice: () => cv(512, 512, (g, w, h) => { g.fillStyle = '#c4e6f6'; g.fillRect(0, 0, w, h); blobs(g, w, h, 40, ['rgba(255,255,255,.35)', 'rgba(120,186,222,.28)', 'rgba(240,252,255,.4)'], 20, 90); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round'; for (let i = 0; i < 22; i++) { let x = rn() * w, y = rn() * h, a = rn() * 6.3; g.lineWidth = 1 + rn() * 2.4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { a += (rn() - .5) * 1.3; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); } }),
  wet: () => cv(256, 256, (g, w, h) => { g.fillStyle = '#3d5560'; g.fillRect(0, 0, w, h); blobs(g, w, h, 34, ['rgba(190,222,232,.35)', 'rgba(28,46,56,.5)', 'rgba(230,244,250,.3)'], 8, 46, .28); }),
  belt: () => cv(128, 128, (g, w, h) => { g.fillStyle = '#2b2d31'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3d43'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, w, 7); arrow(g, w, 24, 80, 26, '#ffc21a'); }),
  pad: () => cv(128, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#ff5a1e'); q.addColorStop(.5, '#ff8a1c'); q.addColorStop(1, '#ff5a1e'); g.fillStyle = q; g.fillRect(0, 0, w, h); arrow(g, w, -14, 74, 24, '#fff3b0'); arrow(g, w, 50, 74, 24, '#fff3b0'); g.fillStyle = '#fff3b0'; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); }),
  lane: () => cv(128, 32, (g, w, h) => { for (let i = -1; i < 9; i++) { g.fillStyle = '#ffc61c'; g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }),
  ramp: () => cv(256, 256, (g, w, h) => { g.fillStyle = '#c98a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(90,50,20,.16)' : 'rgba(255,230,180,.12)'; g.fillRect(i * 32, 0, 32, h); g.fillStyle = 'rgba(60,30,12,.5)'; g.fillRect(i * 32, 0, 2, h); } arrow(g, w, 20, 130, 44, '#fff6d8'); arrow(g, w, 104, 130, 44, '#fff6d8'); }),
};
const LEN = { mud: 9, sand: 6, ice: 14, wet: 9, belt: 2.4, pad: 4, lane: 0 };
// 길을 따라 휘는 띠: s0~s1, d0~d1. 가장자리는 투명도로 스며든다
function strip(T, s0, s1, d0, d1, lift, L, soft, wide) {
  const n = Math.max(2, Math.ceil((s1 - s0) / 1)), cols = soft ? [0, .12, .5, .88, 1] : [0, .5, 1], p = [], u = [], c = [], nn = [], ix = [], m = cols.length;
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, e = soft ? Math.min(1, i / 2, (n - i) / 2) : 1; cols.forEach((f, j) => { const wob = soft && (j === 0 || j === m - 1) ? Math.sin(s * .9 + j) * .5 + Math.sin(s * 2.3 + j * 2) * .25 : 0, d = d0 + (d1 - d0) * f + wob, W = T.wAt(s), q = T.pt(s, Math.max(-W, Math.min(W, d))), g = T.g[T.at(s)]; p.push(q.x, q.y + lift + T.rampAt(((s % T.L) + T.L) % T.L, d) * .0, q.z); nn.push(-Math.sin(q.h) * g, 1, -Math.cos(q.h) * g); u.push(wide ? (d - d0) / wide : f, (s - s0) / L); c.push(1, 1, 1, soft ? e * (j === 0 || j === m - 1 ? 0 : 1) : 1); }); if (i < n) for (let j = 0; j < m - 1; j++) { const a = i * m + j; ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g;
}
// 오가는 것 생김새(바닥 = y 0, 앞 = +z). kind 마다 한 번 만든다
const JAR = (K, x, z, s = 1, lid = 1) => { K.m(LAY.paint, 70); K.put(S2.ball, '#5b3222', x, .56 * s, z, .52 * s, .56 * s, .52 * s).put(S2.pot, '#4a2718', x, 1.02 * s, z, .34 * s, .14 * s, .34 * s); if (lid) K.put(S2.pot, '#6b3b28', x, 1.13 * s, z, .4 * s, .07 * s, .4 * s).put(S2.dome, '#6b3b28', x, 1.15 * s, z, .3 * s, .13 * s, .3 * s); };
const WHEEL = (K, x, y, z, r, w = .1) => { K.m(LAY.paint, 200).put(S2.cyl, '#23201f', x, y, z, r, w, r, 0, 0, Math.PI / 2); K.m(LAY.paint, 90, 160).put(S2.cyl, '#c9ced2', x, y, z, r * .55, w + .02, r * .55, 0, 0, Math.PI / 2); };
const BOX = (K, x, y, z, w, h, d, ry = 0, i = 0) => K.m(LAY.boxes, 210).rb(['#ffd7a8', '#f2c48e', '#ffe2b8'][i % 3], x, y + h / 2, z, w, h, d, .03, ry, 0, 0, cellUV(i % 2));
const MOV = {
  cart: K => { K.m(LAY.wood, 190).rb('#a86e3a', 0, .62, 0, 1.7, .12, 2.3, .03); for (const e of [-1, 1]) { WHEEL(K, e * .95, .45, .1, .45); K.m(LAY.paint, 110, 120).cyl('#d8362a', e * .7, .72, 1.6, .05, 1.5, Math.PI / 2); K.m(LAY.wood, 190).rb('#8a5730', e * .82, .85, 0, .08, .4, 2.2, .02); } for (let i = 0; i < 6; i++) BOX(K, (i % 2 - .5) * .78, .68 + (i > 3 ? .62 : 0), (Math.floor(i / 2) % 2 - .5) * 1.0, .74, .6, .92, i * .06, i); K.m(LAY.skin, 80); for (let i = 0; i < 9; i++) K.put(S2.ball, '#ff8a12', (i % 3 - 1) * .3, 1.42, .5 + (Math.floor(i / 3) - 1) * .28, .16, .15, .16); },
  drum: K => { K.m(LAY.paint, 90, 120).put(S2.pot, '#2f7fd0', 0, .72, 0, .72, 1.9, .72, 0, 0, Math.PI / 2); for (const e of [-.6, 0, .6]) K.put(S2.pot, '#e8eef2', e, .72, 0, .76, .1, .76, 0, 0, Math.PI / 2); for (const e of [-.96, .96]) K.m(LAY.paint, 100).put(S2.pot, '#ffc61c', e, .72, 0, .6, .04, .6, 0, 0, Math.PI / 2); },
  block: K => { K.m(LAY.paint, 24, 0, 46).rb('#bfe6fa', 0, 1.0, 0, 1.9, 2.0, 3.0, .14); K.m(LAY.paint, 30, 0, 90).rb('#f4fcff', 0, 1.0, 0, 1.2, 1.3, 3.06, .1); K.m(LAY.paint, 120).rb('#eaf8ff', 0, 2.02, 0, 1.7, .1, 2.8, .04); },
  pole: K => { for (const e of [-1, 1]) { K.m(LAY.paint, 90, 160).cyl('#dfe5e8', e * .1, 1.6, 0, .06, 3.2); } K.m(LAY.paint, 110).rb('#d8362a', 0, .16, 0, 1.6, .32, 1.6, .1); for (let i = 0; i < 4; i++) K.m(LAY.paint, 110, 0, 40).put(S2.pot, i % 2 ? '#fff6e8' : '#ff5a1e', 0, .55 + i * .5, 0, .34 - i * .02, .5, .34 - i * .02); K.m(LAY.paint, 60, 0, 220).put(S2.ball, '#ffb020', 0, 2.75, 0, .3, .3, .3); K.m(LAY.paint, 110).rb('#ffc61c', 0, 2.0, .0, 2.2, .3, .12, .05); },
  rack: K => { for (const e of [-1, 1]) { K.m(LAY.paint, 90, 160).cyl('#cfd6da', e * 1.2, 1.35, 0, .05, 2.7).cyl('#cfd6da', e * 1.2, .1, 0, .05, 1.4, Math.PI / 2); WHEEL(K, e * 1.2, .14, .62, .14); WHEEL(K, e * 1.2, .14, -.62, .14); } K.m(LAY.paint, 90, 160).cyl('#cfd6da', 0, 2.68, 0, .05, 2.6, 0, Math.PI / 2); ['#ff7aa8', '#fff6e8', '#5aa8f0'].forEach((c, i) => K.m(LAY.cloth, 225, 0, 20).rb(c, (i - 1) * .78, 1.72, 0, .72, 1.8, .1, .04, 0, .04 * (i - 1))); },
  lamp: K => { K.m(LAY.wood, 170).rb('#7a3a1c', 0, .3, 0, 1.5, .26, 1.5, .05); for (const [x, z] of [[-.6, .6], [.6, .6], [-.6, -.6], [.6, -.6]]) WHEEL(K, x, .2, z, .2, .12); K.m(LAY.paint, 90, 100).cyl('#5a2a16', 0, .7, 0, .08, .7); K.m(LAY.cloth, 200, 0, 170).put(S2.ball, '#ff6a2a', 0, 1.75, 0, .92, .95, .92); K.m(LAY.cloth, 200, 0, 220).put(S2.pot, '#ffd23a', 0, 1.75, 0, .94, .34, .94); K.m(LAY.wood, 160).put(S2.pot, '#3a1c10', 0, 2.66, 0, .4, .14, .4).put(S2.pot, '#3a1c10', 0, .86, 0, .4, .14, .4); },
  barrel: K => { K.m(LAY.wood, 160).put(S2.pot, '#a8652e', 0, .78, 0, .74, 1.7, .74, 0, 0, Math.PI / 2).put(S2.pot, '#b87438', 0, .78, 0, .8, .9, .8, 0, 0, Math.PI / 2); for (const e of [-.6, .6]) K.m(LAY.paint, 90, 180).put(S2.pot, '#6a6f74', e, .78, 0, .8, .1, .8, 0, 0, Math.PI / 2); },
  gyul: K => { K.m(LAY.skin, 95).put(S2.ball, '#ff8a12', 0, .9, 0, .98, .9, .98).put(S2.pot, '#e06f08', 0, .06, 0, .16, .06, .16); K.m(LAY.paint, 160).put(S2.cyl6, '#5a7a2a', 0, 1.8, 0, .08, .2, .08); K.m(LAY.skin, 170).put(S2.dome, '#3f9a34', .24, 1.8, 0, .34, .06, .2); },
  buoy: K => { K.m(LAY.paint, 90).put(S2.pot, '#ff5a1e', 0, .5, 0, .95, .7, .95).put(S2.dome, '#ff5a1e', 0, .85, 0, .95, .4, .95).put(S2.pot, '#fff6e8', 0, .5, 0, .97, .22, .97); K.m(LAY.paint, 100).put(S2.taper || S2.pot, '#fff6e8', 0, 1.5, 0, .3, .9, .3).put(S2.pot, '#ff5a1e', 0, 1.55, 0, .32, .26, .32); K.m(LAY.paint, 60, 0, 230).put(S2.ball, '#ffe27a', 0, 2.1, 0, .24, .28, .24); },
  trolley: K => { K.m(LAY.paint, 100, 80).rb('#2f7fd0', 0, .34, 0, 1.6, .14, 2.2, .04); for (const [x, z] of [[-.6, .8], [.6, .8], [-.6, -.8], [.6, -.8]]) WHEEL(K, x, .17, z, .17); for (const e of [-1, 1]) K.m(LAY.paint, 90, 160).cyl('#d8dee2', e * .7, .95, -1.05, .045, 1.3); K.m(LAY.paint, 90, 160).cyl('#d8dee2', 0, 1.58, -1.05, .045, 1.45, 0, Math.PI / 2); BOX(K, -.36, .42, .3, .74, .62, .9, .05, 0); BOX(K, .4, .42, .35, .7, .74, .9, -.04, 1); BOX(K, 0, .42, -.6, 1.3, .66, .7, 0, 2); BOX(K, -.1, 1.06, .1, .9, .6, .8, .2, 1); BOX(K, .05, 1.66, 0, .6, .46, .6, -.2, 0); },
  pumpkin: K => { K.m(LAY.skin, 110); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; K.put(S2.ball, i % 2 ? '#f08a1c' : '#e87812', Math.cos(a) * .42, .82, Math.sin(a) * .42, .62, .8, .62); } K.m(LAY.wood, 190).put(S2.cyl6, '#5f7a2a', 0, 1.66, 0, .12, .34, .12, 0, .2); },
};
const ROLL = { drum: .72, barrel: .78, gyul: .9, pumpkin: .82 };
const OBS = {
  crate: K => { for (let i = 0; i < 6; i++) { const y = [0, 0, 0, .62, .62, 1.24][i], x = [-.62, .1, .74, -.3, .42, .08][i]; K.m(LAY.wood, 190).rb('#c98f52', x * .95, y + .31, (i % 2 - .5) * .3, .66, .6, .8, .03, (i - 2) * .06); K.m(LAY.skin, 90); if (i > 2) for (let j = 0; j < 4; j++) K.put(S2.dome, i % 2 ? '#e0291c' : '#ff8a12', x + (j % 2 - .5) * .28, y + .6, (i % 2 - .5) * .3 + (j > 1 ? .18 : -.18), .16, .15, .16); } },
  ice: K => { for (const [x, y, z, r] of [[-.55, .42, .2, .1], [.55, .42, -.1, -.2], [0, 1.2, 0, .3], [.1, .42, .9, .5]]) { K.m(LAY.paint, 26, 0, 40).rb('#c4e9fb', x, y, z, .98, .82, .98, .08, r); K.m(LAY.paint, 40, 0, 90).rb('#f6fdff', x, y, z, .6, .5, 1.0, .06, r); } },
  pot: K => { for (const [x, z, s] of [[-.6, .1, 1], [.55, -.2, 1.15], [0, .75, .85]]) { K.m(LAY.paint, 200).put(S2.bowl, '#c4643a', x, .36 * s, z, .42 * s, .72 * s, .42 * s); K.m(LAY.skin, 200).put(S2.blob, '#4f9a40', x, 1.05 * s, z, .56 * s, .56 * s, .56 * s, x * 9); K.m(LAY.skin, 170); for (let i = 0; i < 5; i++) K.put(S2.dome, ['#ff5f8a', '#ffd23f', '#fff'][i % 3], x + Math.cos(i * 1.3) * .4 * s, 1.25 * s, z + Math.sin(i * 1.3) * .4 * s, .13, .11, .13); } },
  chair: K => { for (let i = 0; i < 7; i++) K.m(LAY.paint, 110).put(S2.bowl, ['#d8362a', '#2f7fd0', '#2f9a5a'][i % 3], [-.55, .55, 0, -.55, .55, 0, -.3][i], .3 + Math.floor(i / 3) * .42, [.2, .2, -.5, .2, .2, -.5, .1][i], .4, -.56, .4, i); },
  basket: K => { for (const [x, z, y] of [[-.6, .1, 0], [.55, .1, 0], [0, .1, .7]]) { K.m(LAY.boxes, 150).rb('#ffc06a', x, y + .32, z, 1.0, .62, .8, .03, x * .1, 0, 0, cellUV(2)); K.m(LAY.skin, 90); for (let j = 0; j < 7; j++) K.put(S2.dome, '#ff8a12', x + (j % 4 - 1.5) * .22, y + .62, z + (j > 3 ? .18 : -.16), .17, .16, .17); } },
  squid: K => { K.m(LAY.wood, 200); for (const e of [-1, 1]) K.cyl('#8a6a44', e * .95, .95, .3, .06, 2.0, .3).cyl('#8a6a44', e * .95, .95, -.3, .06, 2.0, -.3); K.cyl('#8a6a44', 0, 1.8, 0, .05, 2.1, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { K.m(LAY.skin, 120, 0, 20).rb('#f6d9c4', (i - 2.5) * .32, 1.36, 0, .26, .72, .05, .02, .1 * (i % 3 - 1)).put(S2.cone, '#f0c4ac', (i - 2.5) * .32, 1.84, 0, .17, .24, .05); } },
  cone: K => { for (const [x, z] of [[-.7, 0], [0, .4], [.7, 0]]) K.m(LAY.paint, 120, 0, 24).put(S2.cone, '#ff5a1e', x, .62, z, .36, 1.2, .36).put(S2.shade, '#fff6e8', x, .6, z, .29, .28, .29).rb('#d8430f', x, .05, z, .8, .1, .8, .03); },
  mat: K => { for (let i = 0; i < 5; i++) K.m(LAY.cloth, 220).put(S2.cyl, ['#4d8fd6', '#ffd15c', '#e8536b', '#59b58a', '#fff3e0'][i], (i < 3 ? i - 1 : i - 3.5) * .62, i < 3 ? .3 : .82, 0, .3, 1.7, .3, 0, Math.PI / 2); },
  jar: K => { JAR(K, -.5, .1, 1.15); JAR(K, .62, -.1, 1.0); JAR(K, .1, .85, .8); },
  burr: K => { K.m(LAY.skin, 200).put(S2.ball, '#8a9a2a', 0, .5, 0, .5, .5, .5); for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4; K.put(S2.cone, i % 3 ? '#b8c83a' : '#7a5a1c', Math.cos(a) * r * .56, .5 + y * .56, Math.sin(a) * r * .56, .07, .4, .07, -a + Math.PI / 2, Math.acos(y)); } },
};
export { JAR, BOX, WHEEL };

// 지붕 사이 틈: 길바닥은 look.js 가 뚫고, 여기서는 안쪽 벽·난간 턱·빨랫줄을 단다
function gapHole(X, p) {
  const { T, scene, mat } = X, B = new WB(2048), K = kit(B, M()), sm = (p.s0 + p.s1) / 2, dm = (p.d0 + p.d1) / 2, len = p.s1 - p.s0, w = p.d1 - p.d0, a = T.pt(sm, dm), f = T.frame ? null : null; void f; const A = compose(a.x, a.y, a.z, a.h), Q = kit(B, A), H = 10.5;
  Q.m(LAY.plaster, 220).box('#c98f72', 0, -H / 2 - .1, len / 2 + .12, w + .4, H, .24).box('#b9a07c', 0, -H / 2 - .1, -len / 2 - .12, w + .4, H, .24); Q.box('#a87a62', w / 2 + .12, -H / 2 - .1, 0, .24, H, len).box('#a87a62', -w / 2 - .12, -H / 2 - .1, 0, .24, H, len);
  for (const e of [-1, 1]) for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * .24; Q.m(LAY.paint, 60, 0, (i + y) % 3 ? 20 : 190).box((i + y) % 3 ? '#38485a' : '#ffd88a', x, -2.2 - y * 3, e * len / 2, 1.3, 1.4, .06); Q.m(LAY.paint, 130).box('#efe6d4', x, -3 - y * 3, e * len / 2, 1.5, .1, .16); }
  Q.m(LAY.cement, 220).box('#4d4640', 0, -H, 0, w, .2, len); // 골목 바닥
  for (const e of [-1, 1]) for (let i = 0, n = Math.round(w / .8); i < n; i++) Q.m(LAY.paint, 130, 0, 16).box(i % 2 ? '#26231f' : '#ffc61c', (i + .5) / n * w - w / 2, .03, e * (len / 2 + .22), w / n, .08, .4); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) Q.box(i % 2 ? '#26231f' : '#ffc61c', e * (w / 2 + .2), .03, (i + .5) / 8 * len - len / 2, .4, .08, len / 8);
  for (let j = 0; j < 3; j++) { const z = (j - 1) * len * .3; Q.m(LAY.paint, 120).cyl('#f4f1e6', 0, -.35, z, .035, w, 0, Math.PI / 2); for (let i = 0; i < 6; i++) Q.m(LAY.cloth, 225, 0, 14).box(['#ff8fa3', '#8ecbff', '#fff6e8', '#ffe08a', '#c7a6ff', '#9fe0b0'][(i + j * 2) % 6], ((i + .5) / 6 - .5) * w * .94, -1.05, z, w * .11, 1.35, .05, 0, (i % 3 - 1) * .1); }
  const m = new THREE.Mesh(B.geo(), mat); m.castShadow = m.receiveShadow = true; scene.add(m);
}
export function makeStuff(X) {
  const { T, scene, mat, q, W } = X, PH = q.phone, all = [], mats = {}, now = { v: 0 };
  const pm = (k, o = {}) => mats[k] || (mats[k] = Object.assign(new (PH ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ map: tex(k), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o }), {}));
  const put = (g, m, order = 1) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = order; scene.add(o); return o; };
  const gloss = PH ? {} : { metalness: 0, envMapIntensity: 1.1 };
  // ---- 바닥 ----
  for (const p of T.patch) { if (p.k === 'gap') { gapHole(X, p); continue; }
    const k = p.k, hard = k === 'pad' || k === 'belt', w = p.d1 - p.d0; let g;
    if (k === 'pad') g = strip(T, p.s0, p.s1, p.d0, p.d1, .045, (p.s1 - p.s0) / 2, false); // 화살 두 줄이 꼭 맞게
    else g = strip(T, p.s0, p.s1, p.d0, p.d1, hard ? .04 : .03, LEN[k], !hard, k === 'belt' ? 2.6 : 6);
    if (p.l) { const u = g.attributes.uv, a = u.array; for (let i = 0; i < a.length; i += 2) { const x = a[i], y = a[i + 1]; a[i] = y; a[i + 1] = -x * Math.sign(-p.l) * 1; } } // 옆으로 흐르는 벨트
    const em = PH ? { emissive: '#ffffff', emissiveMap: tex(k) } : { emissive: '#ffffff', emissiveMap: tex(k), roughness: .5 };
    const m = k === 'pad' ? pm('pad', { ...em, emissiveIntensity: .75 }) : k === 'belt' ? pm('belt', PH ? {} : { roughness: .7 }) : k === 'ice' ? pm('ice', PH ? { opacity: .94 } : { roughness: .1, ...gloss, opacity: .94 }) : k === 'wet' ? pm('wet', PH ? { opacity: .72 } : { roughness: .06, ...gloss, opacity: .74 }) : k === 'mud' ? pm('mud', PH ? {} : { roughness: .8 }) : pm('sand');
    let flow = m; if (k === 'belt' && p.l) flow = m; const o = put(g, flow, hard ? 3 : 2); all.push({ o, e: p.e, k: 'patch', p, up: 0 });
    // 발판 테두리 빛
    if (k === 'belt' && p.u) for (const d of [p.d0, p.d1]) put(strip(T, p.s0, p.s1, d - .14, d + .14, .06, 2, false), mats.rim || (mats.rim = new THREE.MeshLambertMaterial({ color: '#ffc21a', emissive: '#ffb000', emissiveIntensity: .25 })), 3);
   
  }
  // ---- 뜀틀: 앞은 바닥과 이어지고 끝은 뚝 끊긴다 ----
  for (const r of T.ramp) {
    const n = 10, ds = [r.d0, r.d0 + 1, (r.d0 + r.d1) / 2, r.d1 - 1, r.d1], p = [], u = [], ix = [], W0 = d => { const w = T.wAt(r.s0 + r.len / 2) - .05; return Math.max(-w, Math.min(w, d)); }; let v = 0;
    for (let i = 0; i <= n; i++) { const s = r.s0 + (r.len - .01) * i / n; for (const d of ds) { const e = Math.max(r.d0 + .002, Math.min(r.d1 - .002, d)), a = T.pt(s, W0(d)); p.push(a.x, a.y + T.rampAt(s, e) + .03, a.z); u.push((d - r.d0) / (r.d1 - r.d0) * 2, i / n * 1.5); } if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } }
    v = p.length / 3; const s1 = r.s0 + r.len - .01; ds.forEach((d, j) => { const e = Math.max(r.d0 + .002, Math.min(r.d1 - .002, d)), a = T.pt(s1, W0(d)), h = T.rampAt(s1, e); p.push(a.x, a.y + h + .03, a.z, a.x, a.y - .3, a.z); u.push(j * .25, .1, j * .25, 0); if (j < 4) { const b = v + j * 2; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = mats.ramp || (mats.ramp = new (PH ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ map: tex('ramp'), side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex('ramp'), emissiveIntensity: .12 })); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; scene.add(o);
    // 끝 턱의 노랑·검정 띠와 양옆 깃대
    const B = new WB(1024), K = kit(B, M()); for (let i = 0, k = 10; i < k; i++) { const d = r.d0 + .5 + (r.d1 - r.d0 - 1) * (i + .5) / k, a = T.pt(s1, W0(d)); K.m(LAY.paint, 130, 0, 20).put(G.box, i % 2 ? '#26231f' : '#ffc61c', a.x, a.y + T.rampAt(s1, d) - .12, a.z, (r.d1 - r.d0 - 1) / k, .3, .16, a.h); } const o2 = new THREE.Mesh(B.geo(), mat); o2.castShadow = true; scene.add(o2);
  }
  // ---- 갈림 섬 ----
  for (const o of T.isl) X.theme.isl(X, o);
  // ---- 오가는 것이 지나는 줄(노란 빗금) ----
  for (const m of T.mov) { const a = m.al ? 1.1 : m.r * .9, s = m.s, w = T.wAt(s) - .4, d0 = Math.max(-w, m.d - (m.ax || 0) - m.r), d1 = Math.min(w, m.d + (m.ax || 0) + m.r); if (m.al) continue; const g = strip(T, s - a, s + a, d0, d1, .028, 1, false); { const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] = u[i] * (d1 - d0) / 6; u[i + 1] = u[i + 1] / (a * 2); } } const o = put(g, mats.lane || (mats.lane = new THREE.MeshLambertMaterial({ map: tex('lane'), transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), 2); all.push({ o, e: m.e, k: 'lane', up: 0 }); }
  // ---- 부서지는 더미·오가는 것 ----
  const geo = {}, model = (S, k) => geo[k] || (geo[k] = (() => { const B = new WB(1024); (S[k] || S.crate || S.cart)(kit(B, M())); return B.geo(); })());
  const obs = T.obs.map(o => { const m = new THREE.Mesh(model(OBS, o.k), mat), p = T.pt(o.s, o.d); m.castShadow = m.receiveShadow = true; m.scale.setScalar(o.r); m.position.set(p.x, p.y, p.z); m.rotation.y = p.h + (o.i % 5) * .3; m.matrixAutoUpdate = true; scene.add(m); return { m, o, p, s: 1 }; });
  const movs = T.mov.map(o => { const m = new THREE.Mesh(model(MOV, o.k), mat); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); m.scale.setScalar(o.r / (o.k === 'block' ? 1.4 : o.k === 'gyul' ? .95 : 1.1) * 1.05); scene.add(g); const r = ROLL[o.k]; if (r) { const y = r; m.position.y = y; m.geometry.userData.c || (m.geometry.translate(0, -y, 0), m.geometry.userData.c = 1); m.position.y = y * m.scale.y; } return { g, m, o, r, a: 0, s: 1, d: null }; });
  // ---- 덤: 은박 꾸러미 ----
  const CG = (() => { const B = new WB(256), K = kit(B, M()); K.m(LAY.paint, 40, 90, 60).put(S2.ball, '#e6edf4', 0, 0, 0, .46, .36, .46); K.m(LAY.paint, 40, 90, 70).put(S2.cone, '#f4f8fc', 0, .4, 0, .2, .3, .2).put(S2.cone, '#e6edf4', 0, .56, 0, .26, -.2, .26); K.m(LAY.cloth, 170, 0, 90).put(S2.pot, '#ff3a2a', 0, .27, 0, .2, .1, .2).rb('#ff3a2a', .2, .34, 0, .3, .16, .07, .03, 0, 0, .4).rb('#ff3a2a', -.2, .34, 0, .3, .16, .07, .03, 0, 0, -.4); return B.geo(); })();
  const nC = T.coin.length, coin = new THREE.InstancedMesh(CG, mat, Math.max(1, nC)); coin.frustumCulled = false; coin.castShadow = true; scene.add(coin);
  const halo = new THREE.InstancedMesh(new THREE.RingGeometry(.62, .86, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .85, depthWrite: false, toneMapped: false }), Math.max(1, nC)); halo.frustumCulled = false; halo.renderOrder = 4; scene.add(halo);
  const cs = T.coin.map(c => ({ c, p: T.pt(c.s, c.d), s: 0 }));
  const m4 = M(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), one = new THREE.Vector3();
  const on = (R, e) => e === undefined ? 1 : R.on[e] ? 1 : R.warn[e] && R.t < T.ev[e].t0 ? .35 : 0; // 알리는 3초 동안은 흐릿하게 먼저 보인다
  const ease = (a, b, dt, k = 9) => a + (b - a) * (1 - Math.exp(-k * dt));
  const S = { obs, movs, cs,
    // tm = 부드러운 화면 시각, al = 걸음 사이 비율
    draw(R, dt, al, tm) {
      const t = R.t - (R.go ? (1 - al) / 60 : 0); now.v += dt; const pd = TEX.pad; if (pd) pd.offset.y = -(tm * 1.6 % 1); if (TEX.belt) TEX.belt.offset.y = -(tm * 2.5 % 1); if (mats.pad) mats.pad.emissiveIntensity = .7 + .35 * Math.sin(tm * 9);
      for (const a of all) if (a.e !== undefined) { const f = on(R, a.e); a.up = ease(a.up, f, dt); a.o.visible = a.up > .02 && (f === 1 || Math.sin(tm * 14) > -.3); }
      for (const o of obs) { const li = o.o.e === undefined || on(R, o.o.e) === 1, dn = R.down[o.o.i] > R.t; const want = li && !dn ? 1 : 0; if (o.o.e !== undefined && want && o.s < .02) o.fall = 9; o.s = dn ? 0 : ease(o.s, want, dt, 10); if (o.fall > 0) { o.fall = Math.max(0, o.fall - dt * 16); } o.m.visible = o.s > .02; if (o.m.visible) { o.m.scale.setScalar(o.o.r * (o.fall ? 1 : o.s)); o.m.position.y = o.p.y + (o.fall || 0); } }
      for (const o of movs) { const f = on(R, o.o.e) === 1 ? 1 : 0; o.s = o.o.e === undefined ? 1 : ease(o.s, f, dt, 8); o.g.visible = o.s > .03; if (!o.g.visible) continue; const a = T.movAt(o.o, Math.max(0, t)), p = T.pt(a.s, a.d); o.g.position.set(p.x, p.y, p.z); const side = Math.abs(o.o.ax || 0) >= (o.o.al || 0), hd = p.h + (side ? (a.u > 0 ? Math.PI / 2 : -Math.PI / 2) : a.u > 0 ? 0 : Math.PI); o.g.scale.setScalar(o.s);
        if (o.r) { const vx = (o.o.ax || 0) * a.u, vs = (o.o.al || 0) * a.u, sp = Math.hypot(vx, vs) * 6.283 / o.o.T; o.g.rotation.y = p.h + Math.atan2(vx, vs); o.a += sp / (o.r * o.m.scale.x) * dt * (1); o.m.rotation.x = o.a; }
        else { const k = side ? 1 : 0; if (o.h === undefined) o.h = hd; if (o.o.k === 'pole' || o.o.k === 'buoy' || o.o.k === 'lamp' || o.o.k === 'rack') { o.g.rotation.y = p.h; o.m.rotation.z = -a.u * .06 * k; o.m.position.y = o.o.k === 'buoy' ? Math.abs(Math.sin(tm * 3)) * .08 : 0; } else { let d = hd - o.h; d = Math.atan2(Math.sin(d), Math.cos(d)); o.h += d * (1 - Math.exp(-7 * dt)); o.g.rotation.y = o.h; } } }
      const k = R.karts[0], lap = Math.max(1, k.lap); for (let i = 0; i < nC; i++) { const c = cs[i], has = k.got && k.got.has(lap * 1e3 + c.c.i), f = has ? 0 : on(R, c.c.e) === 1 ? 1 : 0; c.s = has ? 0 : ease(c.s, f, dt, 10); const s = Math.max(.0001, c.s), y = c.p.y + (c.c.y || 0); eu.set(0, tm * 2.4 + i, 0); m4.compose(v3.set(c.p.x, y + .72 + Math.sin(tm * 3 + i) * .1, c.p.z), q4.setFromEuler(eu), one.setScalar(s * 1.35)); coin.setMatrixAt(i, m4); eu.set(0, 0, 0); m4.compose(v3.set(c.p.x, y + (c.c.y ? .2 : .06), c.p.z), q4.setFromEuler(eu), one.setScalar(s * (1 + .12 * Math.sin(tm * 5 + i)))); halo.setMatrixAt(i, m4); } coin.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    },
    reset() { for (const o of obs) { o.s = o.o.e === undefined ? 1 : 0; o.fall = 0; } for (const o of movs) { o.s = o.o.e === undefined ? 1 : 0; o.a = 0; o.h = undefined; } for (const a of all) if (a.e !== undefined) { a.up = 0; a.o.visible = false; } for (const c of cs) c.s = c.c.e === undefined ? 1 : 0; },
    mats: () => Object.values(mats).filter(m => m.isMeshStandardMaterial),
  };
  S.reset(); return S;
}

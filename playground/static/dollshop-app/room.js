/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 방 꾸밈. 바닥(진짜 마루·타일 사진 무늬)·벽(벽지·허리 판자·벽돌)·창문과 달빛·벽을 따라 놓인 장난감 장·깔개·꼬마전구.
// 판마다 main.js build() 가 buildRoom() 을 한 번 부름. 꾸밈은 모두 걸어 다니는 칸 밖(벽 쪽 0.62 m 띠)이나 바닥에 붙은 것이라 놀이 규칙에 영향이 없음.
import * as THREE from '/duel-app/vendor/three.module.js';
import { mergeGeometries } from '/duel-app/vendor/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, mat, PHONE, placeModel } from './models.js';
import { ToyBatch, stockShelf, mergeStatic } from './toys.js';

const VER = new URL(import.meta.url).search, BASE = '/dollshop-app/assets/tex/', TL = new THREE.TextureLoader(), TAU = Math.PI * 2;
const HW = 3.3, WD = .62, TH = .16; // 벽 높이, 벽 앞 꾸밈 띠 깊이, 벽 두께
export const MOON = new THREE.Vector3(.28, -1, .95).normalize(); // 달빛이 떨어지는 방향(뒤 창문에서 앞으로)

// ---------- 사진 무늬(Poly Haven CC0, assets/LICENSE.md) ----------
const TEXC = {};
const TEXP = {};
function tex(file, srgb) { if (TEXC[file]) return TEXC[file]; let done; TEXP[file] = new Promise(q => { done = q; }); const t = TL.load(BASE + file + VER, done, undefined, done); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = PHONE ? 2 : 8; return (TEXC[file] = t); }
const FLOOR = { shop: { tile: 3.4, tint: '#f2e6da', rough: 1, n: .7, spec: .3 }, ware: { tile: 3, tint: '#ece6dc', gain: 2.3, rough: 1, n: .9, spec: .35 }, mall: { tile: 3, tint: '#e9e4dc', rough: .9, n: .6, spec: .45 }, attic: { tile: 2, tint: '#f0dcc6', gain: 2.2, rough: 1, n: .9, spec: .3 } }; // gain: 무늬가 어두운 바닥(창고 콘크리트·다락 마루)을 밝히는 배수
const FMAT = {};
export function floorMat(th) {
  if (FMAT[th]) return FMAT[th]; const F = FLOOR[th] || FLOOR.shop, k = FLOOR[th] ? th : 'shop';
  const m = FMAT[th] = new THREE.MeshPhysicalMaterial({ map: tex(`fl_${k}_c_${PHONE ? '512' : '1k'}.jpg`, true), normalMap: tex(`fl_${k}_n_512.jpg`), roughnessMap: tex(`fl_${k}_r_512.jpg`), roughness: F.rough, metalness: 0, color: F.tint, normalScale: new THREE.Vector2(F.n, F.n), envMapIntensity: .35, specularIntensity: F.spec * .5 });
  // 반짝임은 은은하게: 거칠기 그림이 매끈한 곳도 .72 아래로는 안 내려가게(젖은 바닥처럼 하얗게 번쩍이던 것을 막음)
  if (F.gain) m.color.multiplyScalar(F.gain);
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(map, vMapUv, 7.).rgb, .4);' /* 나뭇결이 인형보다 튀지 않게 눌러 둠 */).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, .72);'); }; m.customProgramCacheKey = () => 'dsfloor2';
  return m;
}
// 장소의 무늬를 미리 받아 둠(다 받으면 끝나는 약속을 돌려줌)
export function preloadRoom(th) { const k = FLOOR[th] ? th : 'shop'; floorMat(th); const fs = [`fl_${k}_c_${PHONE ? '512' : '1k'}.jpg`, `fl_${k}_n_512.jpg`, `fl_${k}_r_512.jpg`]; if (th === 'ware') { tex('brick_c_512.jpg', true); tex('brick_n_512.jpg'); fs.push('brick_c_512.jpg', 'brick_n_512.jpg'); } return Promise.all(fs.map(f => TEXP[f])); }

// ---------- 그려서 만드는 무늬 ----------
const CT = {};
const once = (k, f) => CT[k] || (CT[k] = f());
function rep(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function star(x, cx, cy, R) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * .45 : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); }
function grain(x, w, h, n, a) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }
const paper = th => once('paper' + th, () => rep(canvasTex(512, 512, (x, w, h) => {
  if (th === 'mall') { x.fillStyle = '#e4d8c0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(190,150,60,.55)'; x.lineWidth = 3; for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 512, 512); x.stroke(); x.beginPath(); x.moveTo(i * 64 + 512, 0); x.lineTo(i * 64, 512); x.stroke(); } x.fillStyle = 'rgba(190,150,60,.8)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 64 + 32, j * 64 + ((i % 2) ? 32 : 0), 4, 0, TAU); x.fill(); } }
  else { x.fillStyle = '#6f88bd'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,244,220,.2)'; x.fillRect(i * 64 + 24, 0, 16, h); x.fillStyle = 'rgba(255,244,220,.5)'; x.fillRect(i * 64 + 22, 0, 2, h); x.fillRect(i * 64 + 40, 0, 2, h); } x.fillStyle = 'rgba(255,240,200,.75)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) star(x, i * 64 + 64, j * 128 + (i % 2 ? 100 : 36), 9); }
  grain(x, w, h, 2600, .05);
})));
// 밤하늘이 보이는 창(달·별·눈·지붕). k: 0 달 있음, 1 달 없음
const sky = k => once('sky' + k, () => canvasTex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1a44'); g.addColorStop(.65, '#27468c'); g.addColorStop(1, '#4a6fb5'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(255,255,255,${.3 + Math.random() * .6})`; const s = Math.random() < .12 ? 2.2 : 1.2; x.fillRect(Math.random() * w, Math.random() * h * .7, s, s); }
  if (!k) { const m = x.createRadialGradient(176, 72, 4, 176, 72, 70); m.addColorStop(0, 'rgba(255,248,214,.9)'); m.addColorStop(.35, 'rgba(255,240,190,.28)'); m.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = m; x.fillRect(96, 0, 160, 160); x.fillStyle = '#fff6d4'; x.beginPath(); x.arc(176, 72, 26, 0, TAU); x.fill(); x.fillStyle = 'rgba(214,200,150,.5)'; for (const [a, b, c] of [[168, 64, 6], [186, 80, 4], [178, 86, 3]]) { x.beginPath(); x.arc(a, b, c, 0, TAU); x.fill(); } }
  x.fillStyle = '#0b1230'; let px = -10; while (px < w) { const bw = 26 + Math.random() * 34, bh = 28 + Math.random() * 52; x.fillRect(px, h - bh, bw, bh); if (Math.random() < .6) { x.beginPath(); x.moveTo(px - 3, h - bh); x.lineTo(px + bw / 2, h - bh - 16); x.lineTo(px + bw + 3, h - bh); x.fill(); } x.fillStyle = '#ffd98a'; for (let i = 0; i < 3; i++) if (Math.random() < .55) x.fillRect(px + 6 + Math.random() * (bw - 14), h - bh + 8 + Math.random() * (bh - 18), 4, 5); x.fillStyle = '#0b1230'; px += bw + 2; }
  x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(Math.random() * w, Math.random() * h, .8 + Math.random() * 1.4, 0, TAU); x.fill(); }
}));
const paneTex = () => once('pane', () => canvasTex(128, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.shadowColor = '#fff'; x.shadowBlur = 8; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.fillRect(14 + i * 54, 14 + j * 54, 46, 46); }));
const shaftTex = () => once('shaft', () => canvasTex(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(.15, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }));
const glowTex = () => once('glow', () => canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffffff'); g.addColorStop(.25, '#ffffffaa'); g.addColorStop(.6, '#ffffff22'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
const washTex = () => once('wash', () => canvasTex(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#888'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }));
const aoRound = () => once('aoR', () => canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 40, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
const aoTex = () => once('ao', () => canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.shadowColor = 'rgba(0,0,0,1)'; x.shadowBlur = 22; x.fillStyle = 'rgba(0,0,0,.9)'; x.fillRect(30, 30, 68, 68); }));
const fadeTex = () => once('fade', () => canvasTex(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(4,6,14,1)'); g.addColorStop(1, 'rgba(4,6,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }));
// 깔개 무늬: 0 둥근 땋은 깔개, 1 줄무늬 긴 깔개, 2 장난감 길 놀이판(장난감 가게). 백화점은 나침반 별 깔개·금테 붉은 긴 깔개·바둑판 무늬 깔개, 다락방은 땋은 깔개·조각보 이불·윷놀이판(장소마다 바닥이 달라 보이게. 비평 3라운드)
function mallRug(x, k, w, h, P) {
  const ring = (R, c) => { x.fillStyle = c; x.beginPath(); x.arc(256, 256, R, 0, TAU); x.fill(); };
  if (k === 0) {
    ring(256, P[0]); ring(238, P[2]); ring(230, P[1]); ring(196, P[2]); ring(190, P[0]);
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; x.fillStyle = i % 2 ? P[3] : P[0]; x.beginPath(); x.arc(256 + Math.cos(a) * 213, 256 + Math.sin(a) * 213, 8, 0, TAU); x.fill(); }
    const pt = (R, r0, c, off, half) => { for (let i = 0; i < 4; i++) { const a = off + i * Math.PI / 2; x.fillStyle = c; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(a - .5) * r0, 256 + Math.sin(a - .5) * r0); x.lineTo(256 + Math.cos(a) * R, 256 + Math.sin(a) * R); if (!half) x.lineTo(256 + Math.cos(a + .5) * r0, 256 + Math.sin(a + .5) * r0); x.closePath(); x.fill(); } };
    pt(142, 44, P[2], Math.PI / 4); pt(142, 44, '#8f6f22', Math.PI / 4, 1); pt(178, 50, P[1], 0); pt(178, 50, '#c9b88c', 0, 1);
    ring(30, P[3]); ring(17, P[1]);
    x.strokeStyle = 'rgba(0,0,0,.1)'; x.lineWidth = 2; for (let r = 252; r > 8; r -= 9) { x.beginPath(); x.arc(256, 256, r, 0, TAU); x.stroke(); }
  } else if (k === 1) {
    x.fillStyle = P[3]; x.fillRect(0, 0, w, h); x.fillStyle = P[2]; x.fillRect(0, 16, w, 11); x.fillRect(0, h - 27, w, 11); x.fillStyle = P[1]; x.fillRect(0, 35, w, 3); x.fillRect(0, h - 38, w, 3);
    const dia = (cx, cy, a, b) => { x.beginPath(); x.moveTo(cx, cy - b); x.lineTo(cx + a, cy); x.lineTo(cx, cy + b); x.lineTo(cx - a, cy); x.closePath(); x.fill(); };
    for (let i = 0; i < 8; i++) { const cx = 32 + i * 64; x.fillStyle = P[2]; dia(cx, h / 2, 22, 40); x.fillStyle = P[3]; dia(cx, h / 2, 13, 25); x.fillStyle = P[1]; dia(cx, h / 2, 5, 9); x.beginPath(); x.arc(cx + 32, h / 2 - 34, 4.5, 0, TAU); x.arc(cx + 32, h / 2 + 34, 4.5, 0, TAU); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 1; for (let y = 0; y < h; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
    x.fillStyle = 'rgba(232,205,130,.95)'; for (let y = 3; y < h; y += 7) { x.fillRect(0, y, 8, 2); x.fillRect(w - 8, y, 8, 2); }
  } else {
    x.fillStyle = P[3]; x.fillRect(0, 0, w, h); x.fillStyle = P[2]; x.fillRect(26, 26, w - 52, h - 52); x.fillStyle = P[0]; x.fillRect(36, 36, w - 72, h - 72);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? P[1] : P[0]; x.fillRect(46 + i * 70, 46 + j * 70, 70, 70); if ((i + j) % 2) { x.fillStyle = 'rgba(185,144,47,.55)'; x.beginPath(); x.arc(81 + i * 70, 81 + j * 70, 9, 0, TAU); x.fill(); } }
    x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 1; for (let y = 0; y < h; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
  }
}
function atticRug(x, k, w, h, P) {
  if (k === 1) {
    const Q = [P[0], P[1], P[2], P[3], '#8d7a96', '#a8b08c', '#c7a47c', '#6f8793'];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const X = i * 64, Y = j * 64, q = (i * 3 + j * 5 + (i * j) % 3) % 8; x.fillStyle = Q[q]; x.fillRect(X, Y, 64, 64);
      x.fillStyle = 'rgba(255,255,255,.22)'; if ((i + j) % 3 === 0) { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { x.beginPath(); x.arc(X + 14 + a * 18, Y + 14 + b * 18, 3.5, 0, TAU); x.fill(); } } else if ((i + 2 * j) % 4 === 1) { for (let a = 0; a < 4; a++) x.fillRect(X + 6 + a * 15, Y, 5, 64); } else if ((i * 2 + j) % 5 === 2) { x.fillRect(X, Y + 28, 64, 8); x.fillRect(X + 28, Y, 8, 64); } }
    x.strokeStyle = 'rgba(250,240,215,.8)'; x.lineWidth = 2.5; x.setLineDash([7, 6]);
    for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); } for (let j = 1; j < 4; j++) { x.beginPath(); x.moveTo(0, j * 64); x.lineTo(w, j * 64); x.stroke(); }
    x.setLineDash([]); x.strokeStyle = P[0]; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.strokeStyle = 'rgba(250,240,215,.7)'; x.lineWidth = 2; x.setLineDash([7, 6]); x.strokeRect(17, 17, w - 34, h - 34); x.setLineDash([]);
  } else {
    x.fillStyle = '#b9a57e'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,90,50,.1)'; x.lineWidth = 1; for (let y = 0; y < h; y += 5) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } for (let q = 0; q < w; q += 5) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, h); x.stroke(); }
    x.strokeStyle = P[0]; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16); x.strokeStyle = 'rgba(250,240,215,.75)'; x.lineWidth = 2; x.setLineDash([8, 7]); x.strokeRect(20, 20, w - 40, h - 40); x.setLineDash([]);
    const A = 86, B = 426, C = 256, st = []; for (let i = 0; i < 5; i++) { const t = i / 5, d = (B - A) * t; st.push([A + d, A, !i], [B, A + d, !i], [B - d, B, !i], [A, B - d, !i]); }
    for (const [cx, cy] of [[A, A], [B, A], [B, B], [A, B]]) for (const t of [1 / 3, 2 / 3]) st.push([cx + (C - cx) * t, cy + (C - cy) * t, 0]);
    st.push([C, C, 1]);
    x.strokeStyle = 'rgba(70,45,30,.55)'; x.lineWidth = 4; x.strokeRect(A, A, B - A, B - A); x.beginPath(); x.moveTo(A, A); x.lineTo(B, B); x.moveTo(B, A); x.lineTo(A, B); x.stroke();
    for (const [cx, cy, big] of st) { x.fillStyle = '#b9a57e'; x.beginPath(); x.arc(cx, cy, big ? 27 : 16, 0, TAU); x.fill(); x.fillStyle = big ? P[3] : '#4b3a2e'; x.beginPath(); x.arc(cx, cy, big ? 21 : 12, 0, TAU); x.fill(); if (big) { x.fillStyle = '#b9a57e'; x.beginPath(); x.arc(cx, cy, 12, 0, TAU); x.fill(); x.fillStyle = P[3]; x.beginPath(); x.arc(cx, cy, 6, 0, TAU); x.fill(); } }
  }
}
const RUGC = { shop: ['#8f3a34', '#c4ad86', '#3f5f6a', '#b98a4e'], ware: ['#7a6a58', '#b9a888', '#4f5d6b', '#c9793a'], mall: ['#2c3a6e', '#e6d7b0', '#b9902f', '#8f2d3a'], attic: ['#7b4a3a', '#d9b98a', '#5d6b4a', '#b8663a'] };
const rug = (k, th) => once('rug' + k + th, () => canvasTex(512, k === 1 ? 256 : 512, (x, w, h) => {
  const P = RUGC[th] || RUGC.shop;
  if (th === 'mall') { mallRug(x, k, w, h, P); grain(x, w, h, 3000, .06); return; }
  if (th === 'attic' && k > 0) { atticRug(x, k, w, h, P); grain(x, w, h, 3000, .06); return; }
  if (k === 0) { for (let i = 0; i < 9; i++) { x.fillStyle = P[i % 2]; x.beginPath(); x.arc(256, 256, 256 - i * 28, 0, TAU); x.fill(); } x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; for (let r = 252; r > 8; r -= 7) { x.setLineDash([9, 5]); x.lineDashOffset = r * 3; x.beginPath(); x.arc(256, 256, r, 0, TAU); x.stroke(); } x.setLineDash([]); }
  else if (k === 1) { x.fillStyle = P[1]; x.fillRect(0, 0, w, h); x.fillStyle = P[0]; x.fillRect(0, 0, w, 30); x.fillRect(0, h - 30, w, 30); x.fillStyle = P[2]; x.fillRect(0, 38, w, 8); x.fillRect(0, h - 46, w, 8);
    for (let i = 0; i < 7; i++) { const cx = 60 + i * 65; x.fillStyle = P[i % 2 ? 0 : 2]; x.beginPath(); x.moveTo(cx, 70); x.lineTo(cx + 26, h / 2); x.lineTo(cx, h - 70); x.lineTo(cx - 26, h / 2); x.closePath(); x.fill(); x.fillStyle = P[3]; x.beginPath(); x.moveTo(cx, 100); x.lineTo(cx + 12, h / 2); x.lineTo(cx, h - 100); x.lineTo(cx - 12, h / 2); x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 1; for (let y = 0; y < h; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } x.fillStyle = 'rgba(245,235,210,.9)'; for (let y = 3; y < h; y += 7) { x.fillRect(0, y, 7, 2); x.fillRect(w - 7, y, 7, 2); } }
  else { x.fillStyle = '#6fae62'; x.fillRect(0, 0, w, h); x.fillStyle = '#5a9a52'; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 5 + Math.random() * 12, 0, TAU); x.fill(); }
    const road = (f) => { x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = '#5b606b'; x.lineWidth = 58; f(); x.stroke(); x.strokeStyle = '#f4e9c8'; x.lineWidth = 4; x.setLineDash([18, 16]); f(); x.stroke(); x.setLineDash([]); };
    road(() => { x.beginPath(); x.roundRect(64, 64, 384, 384, 90); }); road(() => { x.beginPath(); x.moveTo(256, 64); x.lineTo(256, 448); }); road(() => { x.beginPath(); x.moveTo(64, 256); x.lineTo(448, 256); });
    const house = (cx, cy, c) => { x.fillStyle = c; x.fillRect(cx - 22, cy - 14, 44, 34); x.fillStyle = '#b3402e'; x.beginPath(); x.moveTo(cx - 28, cy - 14); x.lineTo(cx, cy - 38); x.lineTo(cx + 28, cy - 14); x.fill(); x.fillStyle = '#fff3c4'; x.fillRect(cx - 6, cy - 2, 12, 12); };
    house(160, 168, '#f2d0a4'); house(352, 168, '#a9c8ee'); house(160, 360, '#f2b8c6'); x.fillStyle = '#5fb4e6'; x.beginPath(); x.ellipse(352, 352, 44, 32, 0, 0, TAU); x.fill(); x.strokeStyle = '#e9dcc3'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); }
  grain(x, w, h, 3000, .06);
}));

// 바닥에 놓인 납작한 것들(걸리지 않음. 빈 바닥을 채움): 0 폭신한 퍼즐 매트, 1 아이 그림과 크레용, 2 분필 사방치기, 3 별 스티커, 4 납작하게 편 골판지 상자, 5 발자국 스티커 길(백화점), 6 색종이 조각과 리본(백화점), 7 옛 신문(다락방), 8 옛 사진(다락방), 9 바퀴 자국(창고), 10 포장 딱지와 테이프(창고)
const PAS = ['#d98a86', '#e6bf6c', '#86b99a', '#7f9fca', '#a892cf', '#e2a070'];
function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .7, cy - s * 1.1, cx, cy - s * .35); x.bezierCurveTo(cx + s * .7, cy - s * 1.1, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); x.fill(); }
const deco = (k, v) => once('deco' + k + v, () => { const S = PHONE ? 256 : 512; return canvasTex(S, S, (x) => {
  x.scale(S / 512, S / 512); const w = 512, h = 512; x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineJoin = 'round';
  let sd = 7 + v * 13 + k * 101; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (k === 0) { // 퍼즐 매트: 네 조각이 볼록이로 맞물림, 조각마다 끼워 넣은 모양
    const C = [0, 2, 3, 5].map(i => PAS[(i + v * 2) % 6]), T = (i, j) => C[i + j * 2];
    x.save(); x.beginPath(); x.roundRect(12, 12, 488, 488, 28); x.clip();
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = T(i, j); x.fillRect(12 + i * 244, 12 + j * 244, 244, 244); }
    x.strokeStyle = 'rgba(40,20,10,.32)'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 12); x.lineTo(256, 500); x.moveTo(12, 256); x.lineTo(500, 256); x.stroke();
    const knob = (cx, cy, col, a) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 24, 0, TAU); x.fill(); x.beginPath(); x.arc(cx, cy, 24, a - 2, a + 2); x.stroke(); };
    knob(267, 134, T(0, 0), 0); knob(245, 378, T(1, 1), Math.PI); knob(134, 267, T(0, 0), Math.PI / 2); knob(378, 245, T(1, 1), -Math.PI / 2);
    const inl = (i, j, f) => { const cx = 12 + i * 244 + 122, cy = 12 + j * 244 + 122; x.fillStyle = T(1 - i, 1 - j); f(cx, cy); x.strokeStyle = 'rgba(40,20,10,.2)'; x.lineWidth = 2.5; x.stroke(); };
    inl(0, 0, (cx, cy) => star(x, cx, cy, 62)); inl(1, 0, (cx, cy) => heart(x, cx, cy + 4, 46)); inl(0, 1, (cx, cy) => { x.beginPath(); x.arc(cx, cy, 52, 0, TAU); x.fill(); });
    inl(1, 1, (cx, cy) => { x.beginPath(); for (let q = 0; q < 5; q++) { const a = q * TAU / 5 - Math.PI / 2; x.moveTo(cx + Math.cos(a) * 34 + 26, cy + Math.sin(a) * 34); x.arc(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 26, 0, TAU); } x.fill(); });
    grain(x, w, h, 5200, .08); x.restore();
    x.strokeStyle = 'rgba(40,20,10,.4)'; x.lineWidth = 5; x.beginPath(); x.roundRect(14, 14, 484, 484, 27); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 3; x.beginPath(); x.roundRect(20, 20, 472, 472, 23); x.stroke();
  } else if (k === 1) { // 아이 그림 세 장과 크레용
    if (v) { x.translate(512, 0); x.scale(-1, 1); }
    const sheet = (cx, cy, a, col, f) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 9; x.shadowOffsetY = 3; x.fillStyle = col; x.fillRect(-108, -80, 216, 160); x.shadowColor = 'transparent'; x.lineWidth = 7; f(); x.restore(); };
    const ln = (c, pts) => { x.strokeStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
    sheet(172, 168, -.25, '#f6f0e2', () => { x.strokeStyle = '#5aa858'; x.lineWidth = 10; x.beginPath(); x.arc(-24, 126, 120, -2.55, -.6); x.stroke(); x.fillStyle = '#f0b22e'; x.beginPath(); x.arc(58, -34, 20, 0, TAU); x.fill(); x.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ln('#f0b22e', [[58 + Math.cos(a) * 27, -34 + Math.sin(a) * 27], [58 + Math.cos(a) * 38, -34 + Math.sin(a) * 38]]); } x.lineWidth = 6; ln('#d9534a', [[-52, 22], [-52, 48]]); x.fillStyle = '#d9534a'; x.beginPath(); x.arc(-52, 16, 9, 0, TAU); x.fill(); });
    sheet(338, 214, .32, '#e9f0f5', () => { ln('#d9534a', [[-46, 52], [-46, -6], [34, -6], [34, 52], [-46, 52]]); ln('#8a5a34', [[-58, -6], [-6, -50], [46, -6]]); x.fillStyle = '#4f7fc4'; x.fillRect(-16, 18, 20, 34); x.fillStyle = '#f0b22e'; x.fillRect(8, 6, 16, 14); x.lineWidth = 5; ln('#5aa858', [[-96, 58], [96, 58]]); });
    sheet(214, 368, -.06, '#fbf0cc', () => { x.strokeStyle = '#8a5a34'; x.beginPath(); x.arc(0, 8, 44, 0, TAU); x.stroke(); x.beginPath(); x.arc(-34, -30, 14, 0, TAU); x.stroke(); x.beginPath(); x.arc(34, -30, 14, 0, TAU); x.stroke(); x.fillStyle = '#3a2618'; x.beginPath(); x.arc(-15, 0, 5, 0, TAU); x.arc(15, 0, 5, 0, TAU); x.fill(); x.lineWidth = 5; x.beginPath(); x.arc(0, 14, 13, .3, Math.PI - .3); x.stroke(); x.fillStyle = 'rgba(232,120,130,.7)'; x.beginPath(); x.arc(-28, 20, 8, 0, TAU); x.arc(28, 20, 8, 0, TAU); x.fill(); });
    const cray = (cx, cy, a, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.lineCap = 'butt'; x.lineWidth = 14; ln(col, [[-34, 0], [30, 0]]); x.shadowColor = 'transparent'; x.lineWidth = 14.5; ln('#f3e9d4', [[-16, 0], [12, 0]]); x.lineWidth = 2; ln(col, [[-10, -7], [-10, 7]]); ln(col, [[6, -7], [6, 7]]); x.fillStyle = col; x.beginPath(); x.moveTo(30, -6); x.lineTo(44, 0); x.lineTo(30, 6); x.fill(); x.restore(); };
    cray(404, 402, .7, '#d9534a'); cray(436, 348, -.35, '#4f7fc4'); cray(96, 424, 1.9, '#5aa858'); cray(70, 300, .15, '#f0b22e');
  } else if (k === 2) { // 분필로 그린 사방치기(가로를 두 배로 그려 1:2 판에 붙임)
    x.save(); x.scale(2, 1); const CH = v ? ['rgba(255,236,170,.92)', 'rgba(255,196,206,.92)', 'rgba(190,226,255,.92)'] : ['rgba(255,252,240,.92)'];
    const cell = (cx, row, n) => { const y = 500 - 84 * (row + 1), c = CH[n % CH.length]; x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(cx - 42, y, 84, 84); x.fillStyle = c; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), cx, y + 45); };
    cell(128, 0, 1); cell(128, 1, 2); cell(86, 2, 3); cell(170, 2, 4); cell(128, 3, 5); cell(86, 4, 6); cell(170, 4, 7);
    x.strokeStyle = CH[0]; x.lineWidth = 6; x.beginPath(); x.arc(128, 80, 62, Math.PI, 0); x.stroke(); x.fillStyle = CH[0]; star(x, 128, 50, 17); x.restore();
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(0,0,0,${.25 + rnd() * .6})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 1 + rnd() * 2); } x.globalCompositeOperation = 'source-over';
  } else if (k === 3) { // 바닥에 붙인 별·동그라미 스티커
    const pts = []; for (let i = 0; i < 40 && pts.length < 9; i++) { const R = 24 + rnd() * 34, cx = 70 + rnd() * 372, cy = 70 + rnd() * 372; if (pts.some(q => Math.hypot(q[0] - cx, q[1] - cy) < q[2] + R + 16)) continue; pts.push([cx, cy, R]); }
    pts.forEach(([cx, cy, R], i) => { x.save(); x.translate(cx, cy); x.rotate(rnd() * TAU); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fillStyle = '#fff6e6';
      if (i % 4 === 3) { x.beginPath(); x.arc(0, 0, R * .62 + 6, 0, TAU); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = PAS[(i + v) % 6]; x.beginPath(); x.arc(0, 0, R * .62, 0, TAU); x.fill(); x.fillStyle = 'rgba(60,30,20,.75)'; x.beginPath(); x.arc(-R * .2, -R * .1, R * .07, 0, TAU); x.arc(R * .2, -R * .1, R * .07, 0, TAU); x.fill(); x.strokeStyle = 'rgba(60,30,20,.75)'; x.lineWidth = R * .07; x.beginPath(); x.arc(0, R * .04, R * .26, .35, Math.PI - .35); x.stroke(); }
      else { star(x, 0, 0, R + 7); x.shadowColor = 'transparent'; x.fillStyle = i % 3 ? PAS[(i + v * 2) % 6] : '#eec04a'; star(x, 0, 0, R); x.fillStyle = 'rgba(255,255,255,.28)'; star(x, -R * .08, -R * .1, R * .5); }
      x.restore(); });
  } else if (k === 5) { // 발자국 스티커 길(가로를 두 배로 그려 1:2 판에 붙임): v 0 신발 자국, v 1 곰 발바닥
    x.save(); x.scale(2, 1);
    for (let i = 0; i < 6; i++) { const y = 468 - i * 80, cx = 128 + Math.sin(i * .9 + v) * 30 + (i % 2 ? 26 : -26), a = Math.cos(i * .9 + v) * .32 + (i % 2 ? .12 : -.12), col = PAS[(i + v * 3) % 6];
      const shape = (g) => { x.beginPath(); if (v) { x.ellipse(0, 8, 21 + g, 18 + g, 0, 0, TAU); for (const [tx, ty] of [[-20, -16], [-7, -25], [7, -25], [20, -16]]) { x.moveTo(tx + 7 + g, ty); x.arc(tx, ty, 7 + g, 0, TAU); } } else { x.ellipse(0, -9, 15 + g, 22 + g, 0, 0, TAU); x.moveTo(12 + g, 25); x.arc(0, 25, 12 + g, 0, TAU); } x.fill(); };
      x.save(); x.translate(cx, y); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fillStyle = '#fff6e6'; shape(5); x.shadowColor = 'transparent'; x.fillStyle = col; shape(0); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(-4, v ? 4 : -14, 6, v ? 5 : 9, 0, 0, TAU); x.fill(); x.restore(); }
    x.restore();
  } else if (k === 6) { // 색종이 조각과 돌돌 말린 리본
    for (let q = 0; q < 2; q++) { const cx = 150 + q * 200 + rnd() * 30, cy = 170 + q * 170 + rnd() * 40, a0 = rnd() * TAU, col = PAS[(q * 2 + v) % 6]; x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 12; const path = (o) => { x.beginPath(); for (let t = 0; t <= 1.001; t += .04) { const r0 = 26 + t * 84, a = a0 + t * 7.5; x.lineTo(cx + Math.cos(a) * r0, cy + o + Math.sin(a) * r0 * .8); } x.stroke(); }; path(3); x.strokeStyle = col; x.lineWidth = 9; path(0); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2.5; path(-2); }
    for (let i = 0; i < 54; i++) { const cx = 30 + rnd() * 452, cy = 30 + rnd() * 452, t = Math.floor(rnd() * 3); x.save(); x.translate(cx, cy); x.rotate(rnd() * TAU); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.fillStyle = PAS[Math.floor(rnd() * 6)]; x.beginPath(); if (t === 0) x.arc(0, 0, 6 + rnd() * 5, 0, TAU); else if (t === 1) x.rect(-9, -5, 18, 10); else { x.moveTo(0, -9); x.lineTo(9, 7); x.lineTo(-9, 7); x.closePath(); } x.fill(); x.restore(); }
  } else if (k === 7) { // 옛 신문 두 장(글은 줄로만 그림)
    if (v) { x.translate(512, 0); x.scale(-1, 1); }
    const paper = (cx, cy, a, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.42)'; x.shadowBlur = 9; x.shadowOffsetY = 3; x.fillStyle = col; x.fillRect(-120, -160, 240, 320); x.shadowColor = 'transparent';
      x.fillStyle = 'rgba(52,46,38,.82)'; x.fillRect(-104, -144, 208, 24); x.fillStyle = 'rgba(52,46,38,.5)'; x.fillRect(-104, -110, 208, 4);
      x.fillStyle = 'rgba(70,62,50,.55)'; x.fillRect(-104, -96, 100, 78); x.fillStyle = 'rgba(210,200,176,.8)'; x.beginPath(); x.arc(-70, -66, 15, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-104, -18); x.lineTo(-62, -52); x.lineTo(-34, -30); x.lineTo(-18, -44); x.lineTo(-4, -18); x.fill();
      x.fillStyle = 'rgba(60,54,44,.42)'; for (let r0 = 0; r0 < 9; r0++) x.fillRect(8, -96 + r0 * 9, 96 - (r0 % 4 === 3 ? 30 : 0), 4); for (let r0 = 0; r0 < 16; r0++) { x.fillRect(-104, -4 + r0 * 9, 98 - (r0 % 5 === 4 ? 36 : 0), 4); x.fillRect(8, -4 + r0 * 9, 96 - (r0 % 6 === 5 ? 44 : 0), 4); }
      x.fillStyle = 'rgba(0,0,0,.09)'; x.fillRect(-120, -2, 240, 3); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(-120, 1, 240, 2); x.restore(); };
    paper(188, 222, -.28, '#cfc4a6'); paper(318, 286, .2, '#d9cfb4');
  } else if (k === 8) { // 옛 사진 네 장(빛바랜 갈색)
    const photo = (cx, cy, a, f) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.42)'; x.shadowBlur = 7; x.shadowOffsetY = 3; x.fillStyle = '#ece3cc'; x.fillRect(-70, -82, 140, 164); x.shadowColor = 'transparent'; x.save(); x.beginPath(); x.rect(-58, -70, 116, 112); x.clip(); x.fillStyle = '#c4ad86'; x.fillRect(-58, -70, 116, 112); x.fillStyle = '#8b7150'; x.fillRect(-58, 8, 116, 40); f(); x.fillStyle = 'rgba(255,240,200,.14)'; x.fillRect(-58, -70, 116, 112); x.restore(); x.restore(); };
    photo(150 + v * 20, 150, -.3, () => { x.fillStyle = '#6e563c'; x.fillRect(-26, -22, 52, 40); x.beginPath(); x.moveTo(-36, -22); x.lineTo(0, -52); x.lineTo(36, -22); x.fill(); x.fillStyle = '#d9c6a0'; x.fillRect(-8, -4, 16, 22); });
    photo(360, 170 + v * 16, .22, () => { x.fillStyle = '#e2d2ac'; x.beginPath(); x.arc(28, -40, 14, 0, TAU); x.fill(); x.fillStyle = '#7a6245'; x.beginPath(); x.moveTo(-58, 12); x.quadraticCurveTo(-14, -44, 26, 12); x.fill(); x.fillStyle = '#6a5339'; x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(34, -22, 58, 14); x.fill(); });
    photo(176, 360, .12, () => { x.fillStyle = '#5f4a33'; x.fillRect(-5, -18, 10, 40); x.fillStyle = '#75603f'; x.beginPath(); x.arc(0, -30, 30, 0, TAU); x.fill(); });
    photo(352 - v * 24, 366, -.14, () => { x.fillStyle = '#5f4a33'; for (const [px, s2] of [[-22, 1], [20, .8]]) { x.beginPath(); x.arc(px, -18 + (1 - s2) * 16, 15 * s2, 0, TAU); x.fill(); x.beginPath(); x.moveTo(px - 22 * s2, 30); x.quadraticCurveTo(px, -10 + (1 - s2) * 20, px + 22 * s2, 30); x.fill(); } });
  } else if (k === 9) { // 바퀴 자국(가로를 두 배로 그려 1:2 판에 붙임): 손수레가 지나간 검은 고무 자국 두 줄
    x.save(); x.scale(2, 1);
    for (const off of [-36, 36]) for (let y = 500; y > 8; y -= 9) { if (rnd() < .16) continue; const cx = 128 + off + Math.sin(y * .0105 + v * 1.7) * (v ? 22 : 34), sl = Math.cos(y * .0105 + v * 1.7) * .3; x.save(); x.translate(cx, y); x.rotate(sl); x.fillStyle = `rgba(24,21,19,${.3 + rnd() * .3})`; x.beginPath(); x.moveTo(-13, 3); x.lineTo(0, -3); x.lineTo(13, 3); x.lineTo(13, 7); x.lineTo(0, 1); x.lineTo(-13, 7); x.closePath(); x.fill(); x.restore(); }
    x.restore();
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${.2 + rnd() * .5})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2); } x.globalCompositeOperation = 'source-over';
  } else if (k === 10) { // 포장 딱지 두 장(깨지는 물건·비 조심 그림)과 구겨진 테이프, 포장 끈
    x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 30; const tape = (o) => { x.beginPath(); x.moveTo(60, 400 + o); x.bezierCurveTo(150, 330 + o, 210, 470 + o, 300, 410 + o); x.bezierCurveTo(360, 372 + o, 400, 440 + o, 452, 420 + o); x.stroke(); }; tape(4); x.strokeStyle = '#b28c58'; x.lineWidth = 26; tape(0); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 5; tape(-6);
    const label = (cx, cy, a, f) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 7; x.shadowOffsetY = 3; x.fillStyle = '#efe9da'; x.beginPath(); x.roundRect(-78, -70, 156, 140, 8); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = '#c0392b'; x.lineWidth = 6; x.beginPath(); x.roundRect(-66, -58, 132, 116, 5); x.stroke(); f(); x.restore(); };
    label(168 + v * 16, 176, -.22, () => { x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(-30, -40); x.lineTo(30, -40); x.lineTo(20, -6); x.quadraticCurveTo(0, 8, -20, -6); x.closePath(); x.fill(); x.fillRect(-4, 2, 8, 30); x.fillRect(-22, 30, 44, 8); x.strokeStyle = '#efe9da'; x.lineWidth = 4; x.beginPath(); x.moveTo(-6, -40); x.lineTo(4, -26); x.lineTo(-4, -18); x.lineTo(6, -4); x.stroke(); });
    label(352 - v * 12, 232, .26, () => { x.fillStyle = '#2f4f7a'; x.beginPath(); x.arc(0, -6, 40, Math.PI, 0); x.closePath(); x.fill(); x.fillStyle = '#efe9da'; for (const q of [-20, 0, 20]) { x.beginPath(); x.arc(q, -6, 10, 0, Math.PI); x.fill(); } x.strokeStyle = '#2f4f7a'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 30); x.arc(-8, 30, 8, 0, Math.PI); x.stroke(); x.fillStyle = '#2f4f7a'; for (const [q, y] of [[-34, -52], [34, -52], [0, -56]]) { x.beginPath(); x.ellipse(q, y, 4, 7, 0, 0, TAU); x.fill(); } });
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 12; x.beginPath(); x.moveTo(330, 52); x.quadraticCurveTo(440, 120, 470, 300); x.stroke(); x.strokeStyle = '#e4dfcf'; x.lineWidth = 9; x.beginPath(); x.moveTo(330, 48); x.quadraticCurveTo(440, 116, 470, 296); x.stroke(); x.strokeStyle = 'rgba(120,110,90,.5)'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(330, 48); x.quadraticCurveTo(440, 116, 470, 296); x.stroke(); x.setLineDash([]);
  } else { // 납작하게 편 골판지 상자: 가운데 판 + 네 날개, 테이프, '이쪽이 위' 화살표
    x.translate(256, 256); x.rotate(v ? .12 : -.08); x.translate(-256, -256); const col = v ? '#c29a6b' : '#b88d5c';
    x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fillStyle = col; x.beginPath(); x.roundRect(156, 86, 200, 340, 7); x.roundRect(56, 176, 400, 160, 7); x.fill(); x.shadowColor = 'transparent';
    x.strokeStyle = 'rgba(70,45,20,.07)'; x.lineWidth = 1.5; x.save(); x.beginPath(); x.roundRect(156, 86, 200, 340, 7); x.roundRect(56, 176, 400, 160, 7); x.clip(); for (let y = 86; y < 430; y += 6) { x.beginPath(); x.moveTo(50, y); x.lineTo(460, y); x.stroke(); } grain(x, w, h, 3200, .07); x.restore();
    x.strokeStyle = 'rgba(70,45,20,.42)'; x.lineWidth = 3; x.beginPath(); x.moveTo(156, 176); x.lineTo(356, 176); x.lineTo(356, 336); x.lineTo(156, 336); x.closePath(); x.stroke();
    x.fillStyle = 'rgba(226,210,160,.78)'; x.fillRect(238, 80, 36, 352); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(244, 80, 6, 352);
    x.strokeStyle = 'rgba(80,50,24,.8)'; x.lineWidth = 6; for (const cx of [306, 332]) { x.beginPath(); x.moveTo(cx, 318); x.lineTo(cx, 282); x.moveTo(cx - 10, 293); x.lineTo(cx, 280); x.lineTo(cx + 10, 293); x.stroke(); } x.lineWidth = 4; x.strokeRect(292, 270, 54, 56);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${.15 + rnd() * .3})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 2); } x.globalCompositeOperation = 'source-over';
  }
}); });

// 창고 바닥에 칠한 표시(깔개 대신): 0 적재 구역, 1 통로 화살표, 2 건널목. 페인트가 군데군데 닳음
const paint = (k, n) => once('paint' + k + n, () => canvasTex(512, k === 1 ? 192 : 512, (x, w, h) => {
  x.clearRect(0, 0, w, h); const Y = '#e8b52e', W = '#e9e4d6';
  if (k === 0) { x.fillStyle = 'rgba(232,181,46,.1)'; x.fillRect(20, 20, w - 40, h - 40); x.save(); x.beginPath(); x.rect(14, 14, w - 28, h - 28); x.rect(52, 52, w - 104, h - 104); x.clip('evenodd');
      for (let i = -h; i < w + h; i += 44) { x.fillStyle = Y; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 22 - h, h); x.lineTo(i - h, h); x.fill(); x.fillStyle = '#2a2a2c'; x.beginPath(); x.moveTo(i + 22, 0); x.lineTo(i + 44, 0); x.lineTo(i + 44 - h, h); x.lineTo(i + 22 - h, h); x.fill(); } x.restore();
      x.fillStyle = Y; x.font = '900 250px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), w / 2, h / 2 + 14); }
  else if (k === 1) { x.fillStyle = Y; x.fillRect(0, 10, w, 12); x.fillRect(0, h - 22, w, 12); for (let i = 0; i < 3; i++) { const cx = 96 + i * 160; x.beginPath(); x.moveTo(cx - 44, 46); x.lineTo(cx + 6, 46); x.lineTo(cx + 54, h / 2); x.lineTo(cx + 6, h - 46); x.lineTo(cx - 44, h - 46); x.lineTo(cx + 4, h / 2); x.closePath(); x.fill(); } }
  else { x.fillStyle = W; for (let i = 0; i < 6; i++) x.fillRect(34, 26 + i * 80, w - 68, 44); x.fillStyle = Y; x.fillRect(8, 8, 12, h - 16); x.fillRect(w - 20, 8, 12, h - 16); }
  x.globalCompositeOperation = 'destination-out'; // 닳은 자리
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(0,0,0,${.25 + Math.random() * .6})`; const s = 1 + Math.random() * 4; x.fillRect(Math.random() * w, Math.random() * h, s * (1 + Math.random() * 3), s); }
  for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(0,0,0,${.3 + Math.random() * .4})`; x.lineWidth = 2 + Math.random() * 7; x.beginPath(); const sx = Math.random() * w, sy = Math.random() * h, a = Math.random() * TAU, l = 60 + Math.random() * 200; x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(a) * l * .5 + 20, sy + Math.sin(a) * l * .5 - 20, sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke(); }
  x.globalCompositeOperation = 'source-over';
}));

// ---------- 같은 재질끼리 모아 한 번에 그리기 ----------
class Bag {
  constructor() { this.m = new Map(); }
  add(material, geo, m) { if (m) geo.applyMatrix4(m); let l = this.m.get(material); if (!l) this.m.set(material, l = []); l.push(geo); return geo; }
  build(parent, cast) { for (const [material, l] of this.m) { const g = l.length > 1 ? mergeGeometries(l, false) : l[0]; if (l.length > 1) l.forEach(q => q.dispose()); const me = new THREE.Mesh(g, material); me.receiveShadow = true; me.castShadow = !!cast && !material.transparent; parent.add(me); } this.m.clear(); }
}
const M4 = (x, y, z, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
// 세로 벽면(가로 w, 높이 h). 무늬가 tile m 마다 되풀이되게 UV 를 미터로. swap: 무늬를 90도 돌림(세로 판자)
function face(w, h, tile, swap) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i) * w / tile, v = uv.getY(i) * h / tile; uv.setXY(i, swap ? v : u, swap ? u : v); } return g; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const WALLM = {};
function wallMats(th, A) {
  const key = th + (A ? 1 : 0); /* 자료를 받기 전에 만든 맨 벽을 나중까지 쓰지 않게 따로 둠 */ if (WALLM[key]) return WALLM[key]; const pl = A && A.wall, wood = A && A.floor; let upper, lower = null, tile = 1.6, swapU = false;
  if (th === 'ware') { upper = new THREE.MeshStandardMaterial({ map: tex('brick_c_512.jpg', true), normalMap: tex('brick_n_512.jpg'), roughness: .95, color: '#c9b5a8' }); tile = 1.5; }
  else if (th === 'attic') { upper = new THREE.MeshStandardMaterial({ map: wood ? wood.c : null, normalMap: wood ? wood.n : null, roughness: .9, color: '#8a6a50' }); tile = 2; swapU = true; }
  else { upper = new THREE.MeshStandardMaterial({ map: paper(th), normalMap: pl ? pl.n : null, normalScale: new THREE.Vector2(.5, .5), roughness: .93 }); lower = new THREE.MeshStandardMaterial({ map: wood ? wood.c : null, normalMap: wood ? wood.n : null, roughness: .7, color: th === 'mall' ? '#3b4474' : '#a9764e' }); }
  const trim = new THREE.MeshStandardMaterial({ color: th === 'mall' ? '#c9a24a' : th === 'ware' ? '#6f6a66' : th === 'attic' ? '#4a3323' : '#f1e6cf', roughness: .6, metalness: th === 'mall' ? .5 : 0 });
  const shell = new THREE.MeshStandardMaterial({ color: '#10131f', roughness: 1 });
  const frame = new THREE.MeshStandardMaterial({ color: th === 'ware' ? '#3c4046' : th === 'attic' ? '#5a3d28' : '#f4ead6', roughness: .55 });
  const cloth = new THREE.MeshStandardMaterial({ color: th === 'mall' ? '#8f2d3a' : '#c8553d', roughness: .95, side: THREE.DoubleSide });
  const dim = m => { if (!m) return null; const c = m.clone(); c.emissiveMap = c.map; c.emissive = new THREE.Color(m.color).multiplyScalar(th === 'attic' ? .1 : .3); return c; }; /* 옆벽: 뒤 벽만큼 빛을 못 받아 시커멓게 보이지 않게 무늬가 비칠 만큼만 스스로 밝음 */
  return (WALLM[key] = { upper, lower, upperS: dim(upper), lowerS: dim(lower), trim, shell, frame, cloth, tile, swapU });
}

// ---------- 방 짓기 ----------
// G: 판 상태(x0,x1,z0,z1,blocks,door,box,lv), th: 장소, A: 가게 에셋(SHOPA), r: 판 번호로 고정된 난수
export function buildRoom(world, G, th, A, r) {
  const x0 = G.x0, x1 = G.x1, z0 = G.z0, z1 = G.z1, w = x1 - x0, d = z1 - z0, zb = z0 - WD, xl = x0 - WD, xr = x1 + WD, zf = z1 + 1.2, WB = xr - xl, LS = zf - zb;
  const room = new THREE.Group(); world.add(room); const bag = new Bag(), Wm = wallMats(th, A), F = FLOOR[th] || FLOOR.shop;
  // 바닥: 방 안 + 앞쪽으로 조금 더(앞은 어둠 속으로 사라짐)
  { const fw = WB, fd = LS + 3.2, g = new THREE.PlaneGeometry(fw, fd), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * fw / F.tile, uv.getY(i) * fd / F.tile);
    const fl = new THREE.Mesh(g, floorMat(th)); fl.rotation.x = -Math.PI / 2; fl.position.set((xl + xr) / 2, 0, zb + fd / 2); fl.receiveShadow = true; room.add(fl);
    const fade = new THREE.Mesh(new THREE.PlaneGeometry(fw + 8, 4.4), new THREE.MeshBasicMaterial({ map: fadeTex(), transparent: true, depthWrite: false })); fade.rotation.x = -Math.PI / 2; fade.rotation.z = Math.PI; fade.position.set((xl + xr) / 2, .03, zf + 2.2); fade.renderOrder = 2; room.add(fade); }
  // 벽: 뒤 + 양옆. 안쪽 면(벽지·허리 판자) + 어두운 두께
  const hw = Wm.lower ? 1.05 : 0;
  const side = (len, m, up = Wm.upper, lo = Wm.lower) => { // m: 벽 가운데 바닥 자리·방향
    bag.add(up, face(len, HW - hw, Wm.tile, Wm.swapU), new THREE.Matrix4().multiplyMatrices(m, M4(0, hw + (HW - hw) / 2, 0)));
    if (Wm.lower) { bag.add(lo, face(len, hw, 2, true), new THREE.Matrix4().multiplyMatrices(m, M4(0, hw / 2, 0))); bag.add(Wm.trim, box(len, .07, .05), new THREE.Matrix4().multiplyMatrices(m, M4(0, hw + .02, .025))); }
    bag.add(Wm.trim, box(len, .16, .04), new THREE.Matrix4().multiplyMatrices(m, M4(0, .08, .02))); bag.add(Wm.trim, box(len, .12, .07), new THREE.Matrix4().multiplyMatrices(m, M4(0, HW - .06, .035)));
    bag.add(Wm.shell, box(len + TH * 2, HW + .04, TH), new THREE.Matrix4().multiplyMatrices(m, M4(0, HW / 2, -TH / 2 - .002)));
  };
  side(WB, M4((xl + xr) / 2, 0, zb)); side(LS, M4(xl, 0, (zb + zf) / 2, Math.PI / 2), Wm.upperS, Wm.lowerS); side(LS, M4(xr, 0, (zb + zf) / 2, -Math.PI / 2), Wm.upperS, Wm.lowerS);
  if (th === 'ware' || th === 'attic') for (let i = 0; i <= Math.round(WB / 4.2); i++) bag.add(Wm.trim, box(.22, HW, .12), M4(xl + .2 + i * (WB - .4) / Math.round(WB / 4.2), HW / 2, zb + .06)); // 기둥
  // 벽 밑 그늘(벽과 바닥이 만나는 곳을 어둡게)
  { const aoM = new THREE.MeshBasicMaterial({ map: fadeTex(), transparent: true, depthWrite: false, opacity: .55 }), strip = (len, m) => { const g = new THREE.PlaneGeometry(len, 1.5); g.rotateX(-Math.PI / 2); g.translate(0, .014, .75); bag.add(aoM, g, m); };
    strip(WB, M4((xl + xr) / 2, 0, zb)); strip(LS, M4(xl, 0, (zb + zf) / 2, Math.PI / 2)); strip(LS, M4(xr, 0, (zb + zf) / 2, -Math.PI / 2)); }
  // 창문(뒤 벽): 밤하늘 + 창틀 + 커튼, 바닥에 달빛 자국과 빛줄기
  const doorX = G.door ? G.door.x : 1e9, wins = [], nW = Math.max(2, Math.min(4, Math.round(w / 6.5))), round = th === 'attic', wW = th === 'ware' ? 1.9 : round ? 1.3 : 1.5, wH = th === 'ware' ? 1.0 : round ? 1.3 : 1.5, wy = th === 'ware' ? 2.45 : 2.1;
  for (let i = 0; i < nW; i++) { let wx = x0 + (i + .5) * w / nW; if (Math.abs(wx - doorX) < 1.9) wx = doorX + (wx < doorX ? -2.1 : 2.1); if (wx < x0 + 1 || wx > x1 - 1 || wins.some(q => Math.abs(q - wx) < wW + .6)) continue; wins.push(wx); }
  const glassM = [0, 1].map(k => new THREE.MeshBasicMaterial({ map: sky(k) })), lightM = new THREE.MeshBasicMaterial({ map: paneTex(), color: '#9fb9ff', transparent: true, opacity: PHONE ? .3 : .26, blending: THREE.AdditiveBlending, depthWrite: false }), shaftM = new THREE.MeshBasicMaterial({ map: shaftTex(), color: '#8fa9ff', transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const quad = (a, b, c, e) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...e], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const kx = -MOON.x / MOON.y, kz = -MOON.z / MOON.y; // 높이 1 m 마다 달빛이 옆·앞으로 가는 거리
  wins.forEach((wx, i) => {
    const zg = zb + .02;
    if (round) { const g = new THREE.CircleGeometry(wW / 2, 28); bag.add(glassM[i % 2], g, M4(wx, wy, zg)); bag.add(Wm.frame, new THREE.TorusGeometry(wW / 2, .07, 8, 28), M4(wx, wy, zg + .03)); bag.add(Wm.frame, box(wW, .05, .05), M4(wx, wy, zg + .03)); bag.add(Wm.frame, box(.05, wW, .05), M4(wx, wy, zg + .03)); }
    else { bag.add(glassM[i % 2], new THREE.PlaneGeometry(wW, wH), M4(wx, wy, zg));
      for (const s of [-1, 1]) { bag.add(Wm.frame, box(.1, wH + .2, .1), M4(wx + s * (wW / 2 + .05), wy, zg + .04)); bag.add(Wm.frame, box(wW + .2, .1, .1), M4(wx, wy + s * (wH / 2 + .05), zg + .04)); }
      const nx = th === 'ware' ? 3 : 1; for (let k = 1; k <= nx; k++) bag.add(Wm.frame, box(.05, wH, .05), M4(wx - wW / 2 + k * wW / (nx + 1), wy, zg + .03)); bag.add(Wm.frame, box(wW, .05, .05), M4(wx, wy, zg + .03)); bag.add(Wm.frame, box(wW + .44, .07, .2), M4(wx, wy - wH / 2 - .1, zg + .1));
      if (th === 'shop' || th === 'mall') { for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(.5, wH + .42, 8, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, Math.sin(P.getX(k) * 26) * .035); g.computeVertexNormals(); bag.add(Wm.cloth, g, M4(wx + s * (wW / 2 + .12), wy - .04, zg + .12)); } const rod = new THREE.CylinderGeometry(.025, .025, wW + .9, 8); rod.rotateZ(Math.PI / 2); bag.add(Wm.trim, rod, M4(wx, wy + wH / 2 + .2, zg + .12)); } }
    const yb = wy - wH / 2, yt = wy + wH / 2, a = [wx - wW / 2 + kx * yb, .024, zb + kz * yb], b = [wx + wW / 2 + kx * yb, .024, zb + kz * yb], c = [wx + wW / 2 + kx * yt, .024, zb + kz * yt], e = [wx - wW / 2 + kx * yt, .024, zb + kz * yt];
    bag.add(lightM, quad(e, c, b, a)); // 바닥 달빛(위에서 볼 때 앞면이 되게 돌려 감음)
    if (!PHONE) { bag.add(shaftM, quad([wx - wW / 2, yt, zg], [wx + wW / 2, yt, zg], c, e)); bag.add(shaftM, quad([wx - wW / 2, yt, zg], [wx - wW / 2, yb, zg], a, e)); bag.add(shaftM, quad([wx + wW / 2, yt, zg], [wx + wW / 2, yb, zg], b, c)); }
  });
  // 꼬마전구 줄(뒤 벽 위쪽) + 벽에 번지는 따뜻한 빛
  { const N = Math.max(8, Math.round((WB - 1) / .34)), pos = [], col = [], C = new THREE.Color(), cols = ['#ffd27a', '#ffd27a', '#ff8a7a', '#8fd0ff', '#ffd27a', '#a8f0a0'], spans = Math.max(1, Math.round((WB - 1) / 2.6)), line = [];
    for (let i = 0; i <= N; i++) { const t = i / N, s = (t * spans) % 1, x = xl + .5 + t * (WB - 1), y = HW - .34 - Math.sin(s * Math.PI) * .2 - (th === 'ware' ? .1 : 0); line.push(x, y + .05, zb + .09); pos.push(x, y, zb + .1); C.set(cols[i % cols.length]); col.push(C.r, C.g, C.b); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex(), size: .62, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.renderOrder = 3; room.add(glow);
    const core = new THREE.Points(pg, new THREE.PointsMaterial({ size: .075, sizeAttenuation: true, vertexColors: true })); room.add(core);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); room.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#1a1410' })));
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(WB - .6, 1.5), new THREE.MeshBasicMaterial({ map: washTex(), color: '#ffb46a', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false })); wash.position.set((xl + xr) / 2, HW - .85, zb + .012); room.add(wash);
    room.userData.bulbs = glow; }
  // 벽을 따라 놓인 장: 뒤 벽(창 밑은 낮은 것만, 문 앞은 비움) + 양옆 벽
  const toys = new ToyBatch();
  if (A) {
    lining(room, toys, A, r, th, WB - .5, M4(xl + .25, 0, zb + .02), 1, u => { const x = xl + .25 + u; return Math.abs(x - doorX) < 1.05 ? 2 : wins.some(q => Math.abs(q - x) < wW / 2 + .35) ? 1 : 0; }, th === 'ware' ? 1.15 : 0);
    lining(room, toys, A, r, th, d - .2, M4(xl + .02, 0, z1 - .1, Math.PI / 2), .62, () => 0, 0);
    lining(room, toys, A, r, th, d - .2, M4(xr - .02, 0, z0 + .1, -Math.PI / 2), .62, () => 0, 0);
  }
  // 깔개: 넓게 빈 자리 두세 곳
  { const P = G.blocks, free = (x, z) => { let m = Math.min(x - x0, x1 - x, z - z0, z1 - z); for (const b of P) m = Math.min(m, Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2)); return m; }, cand = [];
    for (let x = x0 + 1.5; x <= x1 - 1.5; x += .75) for (let z = z0 + 2.6; z <= z1 - 1.5; z += .75) { if (G.door && Math.hypot(x - G.door.x, z - G.door.z) < 3) continue; cand.push([free(x, z) + r() * .2, x, z]); }
    cand.sort((p, q) => q[0] - p[0]); const got = [];
    for (const [f, x, z] of cand) { if (got.length >= (w > 21 ? 2 : 1) + (th === 'attic' ? 1 : 0) /* 큰 깔개 하나가 주인공. 바닥이 무늬로 덮이지 않게 */ || f < .8) break; if (got.some(q => Math.hypot(q[1] - x, q[2] - z) < 5.2)) continue; got.push([f, x, z]); }
    const k0 = Math.floor(r() * 3);
    got.forEach(([f, x, z], i) => { const k = (i + k0) % 3; let g, m;
      if (th === 'ware') { m = new THREE.MeshStandardMaterial({ map: paint(k, 1 + Math.floor(r() * 9)), roughness: .9, transparent: true, depthWrite: false, opacity: .82 }); g = new THREE.PlaneGeometry(k === 1 ? 4.2 : k === 0 ? 3 : 2.5, k === 1 ? 1.55 : k === 0 ? 3 : 3.3); g.rotateX(-Math.PI / 2); if (k === 1 && r() < .5) g.rotateY(Math.PI / 2); }
      else { m = new THREE.MeshStandardMaterial({ map: rug(k, th), roughness: 1 });
        if (k === 0) { const R = Math.min(1.75, Math.max(1.1, f + .3)); g = new THREE.CylinderGeometry(R, R, .024, 40); } else if (k === 1) { g = box(3.4, .024, 1.5); if (r() < .5) g.rotateY(Math.PI / 2); } else g = box(2.6, .024, 2.6); }
      const me = new THREE.Mesh(g, m); me.position.set(x, th === 'ware' ? .011 : .013, z); me.rotation.y = th === 'ware' ? (k !== 0 && r() < .5 ? Math.PI : 0) + (r() - .5) * .04 : k === 0 ? r() * TAU : (r() - .5) * .25; me.receiveShadow = true; if (th === 'ware') me.renderOrder = 1; room.add(me); });
    // 바닥 소품: 깔개 사이 빈 바닥에 납작한 것들(퍼즐 매트·아이 그림·사방치기·별 스티커·편 골판지). 걸리지 않고, 빛나는 사탕과 헷갈리지 않게 색을 눌러 둠
    { const KS = { shop: [0, 1, 2], mall: [5, 6, 3], ware: [4, 9, 10], attic: [7, 8, 4] }[th] || [0, 1], SZ = [[1.3, 1.3], [1.5, 1.5], [1.15, 2.3], [1.5, 1.5], [1.7, 1.7], [1.15, 2.3], [1.7, 1.7], [1.6, 1.6], [1.5, 1.5], [1.3, 2.6], [1.6, 1.6]], LONG = [2, 5, 9], SPIN = [1, 3, 6, 8, 10], spot = [], k1 = Math.floor(r() * KS.length); /* 장소마다 다른 소품: 가게 = 퍼즐 매트·아이 그림·사방치기·별 스티커, 백화점 = 발자국 길·색종이·별 스티커, 창고 = 편 상자·바퀴 자국·포장 딱지, 다락방 = 옛 신문·옛 사진·편 상자 */
      for (const [f, x, z] of cand) { if (spot.length >= (w > 21 ? 3 : 2) || f < .8) break; if (got.some(q => Math.hypot(q[1] - x, q[2] - z) < 3.4) || spot.some(q => Math.hypot(q[1] - x, q[2] - z) < 3)) continue; spot.push([f, x, z]); }
      /* 앞쪽 길(휴대폰 세로 화면 아래쪽에 늘 보이는 자리)에도 띄엄띄엄 하나씩 */
      { const front = [], fc = []; for (let x = x0 + 1.3; x <= x1 - 1.3; x += .7) for (const e of [.8, 1.1, 1.5, 2, 2.5]) fc.push([Math.min(1, free(x, z1 - e)) + r() * .35, x, z1 - e]); fc.sort((p, q) => q[0] - p[0]);
        for (const [f, x, z] of fc) { if (f < .75 || front.length >= Math.ceil(w / 7)) break; if (Math.hypot(x - G.p.x, z - G.p.z) < 1.9) continue; /* 시작 자리 발밑은 비움 */ if (got.some(q => Math.hypot(q[1] - x, q[2] - z) < 3.1) || spot.concat(front).some(q => Math.hypot(q[1] - x, q[2] - z) < 4.6)) continue; front.push([Math.min(f, 1.2), x, z]); } spot.push(...front); }
      spot.forEach(([f, x, z], i) => { let k = KS[(i + k1) % KS.length]; if (LONG.includes(k) && f < 1.25) k = KS.find(q => !LONG.includes(q)); const [sw, sd] = SZ[k], g = new THREE.PlaneGeometry(sw, sd); g.rotateX(-Math.PI / 2);
        const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: deco(k, i % 2), roughness: 1, transparent: true, depthWrite: false })); me.position.set(x, .012, z); me.rotation.y = SPIN.includes(k) ? r() * TAU : (r() < .5 ? Math.PI / 2 : 0) + (r() - .5) * .5; me.receiveShadow = true; me.renderOrder = 1; room.add(me); }); }
    // 지붕창 달빛 자국(창고·다락방): 방 한가운데 바닥에도 푸른 달빛이 떨어짐. 손전등(노란 빛)과 색이 달라 헷갈리지 않음
    if (th === 'ware' || th === 'attic') { const sk = [];
      for (const [f, x, z] of cand) { if (sk.length >= (w > 21 ? 3 : 2) || f < .55) break; if (z < z0 + 4.5 || got.some(q => Math.hypot(q[1] - x, q[2] - z) < 3.4) || sk.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue; sk.push([x, z]); }
      sk.forEach(([x, z]) => { const a = 1.25, b = 1.7, sx = .55; bag.add(lightM, quad([x - a, .022, z + b], [x + a, .022, z + b], [x + a + sx, .022, z - b], [x - a + sx, .022, z - b])); }); } }
  // 진열대 밑 그늘(그림자가 없는 기기에서도 물건이 바닥에 붙어 보이게)
  { const aoM = new THREE.MeshBasicMaterial({ map: aoTex(), transparent: true, depthWrite: false, opacity: .62 }), aoR = new THREE.MeshBasicMaterial({ map: aoRound(), transparent: true, depthWrite: false, opacity: .62 }); for (const b of G.blocks) { const g = new THREE.PlaneGeometry(b.w + .9, b.d + .9); g.rotateX(-Math.PI / 2); bag.add(b.k === 'stage' ? aoR : aoM, g, M4(b.x, .016, b.z)); } }
  // 앞쪽 가장자리(걸어 다니는 칸 밖): 치우다 만 장난감 무더기가 띄엄띄엄. 휴대폰 세로 화면 아래쪽이 빈 마루로만 차지 않게. 낮아서 길을 가리지 않음
  { let sd = Math.round((w * 31 + d * 17 + G.blocks.length * 7) * 97) % 2147483646 + 1; const q = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; for (let i = 0; i < 4; i++) q();
    const FK = { shop: ['blocks', 'ball', 'bear', 'drum', 'rings'], mall: ['gift', 'gift', 'bear', 'ball'], ware: ['gift', 'blocks', 'bear', 'drum'], attic: ['bear', 'blocks', 'drum', 'rings', 'gift'] }[th] || ['bear', 'ball'];
    if (!(G.n < 0)) /* 첫 화면에서는 진열칸 밑으로 삐져나와 보여서 안 둠 */ for (let x = xl + 1 + q() * 1.4; x < xr - .8; x += 2.2 + q() * 1.4) { const n = 2 + Math.floor(q() * 2.6); let u = x;
      for (let i = 0; i < n && u < xr - .5; i++) { const kind = FK[Math.floor(q() * FK.length)], h = (kind === 'gift' ? .46 : kind === 'bear' ? .5 : .38) * (.85 + q() * .3); toys.one(A, kind, Math.floor(q() * 30), u, .004, z1 + .58 + q() * .5, .62, h, .6, (q() - .5) * 1.3 + (kind === 'bear' ? .1 : 0), 1, kind === 'bear' ? (q() < .3 ? 'lay' : 'sit') : ''); u += .42 + q() * .26; } } }
  bag.build(room, false);
  const tm = toys.build(false); room.add(tm);
  return { room, toys: tm, wins, zb, xl, xr };
}

// 벽을 따라 한 줄로 가구를 놓음. len: 줄 길이, m: 줄의 시작 자리·방향(앞이 +z), dens: 채우는 정도, zone(u): 0 아무거나 1 낮은 것만 2 비움
function lining(room, toys, A, r, th, len, m, dens, zone, minGap) {
  const W = { shop: { cube: 3, book: 2, drawer: 1, painted: 1.2, table: 1.6, basket: 1.2, boxes: .5 }, mall: { cube: 3, book: 2, table: 2.2, gifts: 1.6, painted: 1 }, ware: { boxes: 4, crates: 2.2, drawer: 2, book: 1, table: .6 }, attic: { boxes: 2, crates: 2, painted: 2, drawer: 1, cube: 1, basket: 1.2, table: 1 } }[th] || { cube: 1 };
  const LOW = { painted: 1, table: 1, basket: 1, boxes: 1, crates: 1, gifts: 1 }, pick = low => { const ks = Object.keys(W).filter(k => !low || LOW[k]); let t = 0; for (const k of ks) t += W[k]; let q = r() * t; for (const k of ks) { q -= W[k]; if (q <= 0) return k; } return ks[0]; };
  let grp = null, gu = -1e9; const groups = [], shelves = [], tops = [];
  const G2 = u => { if (!grp || u - gu > 7) { grp = new THREE.Group(); grp.applyMatrix4(m); room.add(grp); groups.push(grp); gu = u; } return grp; };
  const put = (name, H, u, wMax, depth = WD - .08) => { const p = placeModel(A, name, H); if (!p) return 0; let wd = p.userData.w; if (wMax && wd > wMax) { p.scale.x = wMax / wd; wd = wMax; } if (p.userData.d > depth) p.scale.z = depth / p.userData.d; p.position.set(u + wd / 2, 0, Math.min(p.userData.d, depth) / 2 + .03); G2(u).add(p); return wd; };
  let u = .1 + r() * .3;
  while (u < len - .5) {
    const z = Math.max(zone(u), zone(u + .5), zone(u + 1)); if (z === 2) { u += .35; continue; }
    if (r() > dens) { u += .5 + r() * .9; continue; }
    const k = pick(z === 1), room2 = len - u; let wd = 0;
    if (k === 'cube') { const H = 1.556 * (1 + r() * .22); wd = put('wooden_display_shelves_01', H, u, room2); if (wd) { const p = grp.children[grp.children.length - 1]; shelves.push(p); if (r() < .7) tops.push([u + wd * (.3 + r() * .4), H, .2, .34, .36]); } }
    else if (k === 'book') { wd = put('Shelf_01', 2.08 * (1 + r() * .08), u, room2); if (wd) shelves.push(grp.children[grp.children.length - 1]); }
    else if (k === 'drawer') { wd = put('drawer_cabinet', 1.88, u, room2); if (wd) shelves.push(grp.children[grp.children.length - 1]); }
    else if (k === 'painted') { for (let i = 0; i < 2 && wd < room2 - .5; i++) { const q = put('painted_wooden_shelves', 1.125 * (1.02 + r() * .12), u + wd, 0); if (!q) break; shelves.push(grp.children[grp.children.length - 1]); wd += q + .04; } }
    else if (k === 'table') { const H = .56 + r() * .08, L = Math.min(room2, 1.3 + r() * .6), p = placeModel(A, 'WoodenTable_01', H); if (p) { p.scale.x = L / p.userData.w; p.scale.z = (WD - .1) / p.userData.d; p.position.set(u + L / 2, 0, WD / 2 - .02); G2(u).add(p); wd = L; const n = Math.max(2, Math.round(L / .5)); for (let i = 0; i < n; i++) tops.push([u + (i + .5) * L / n, H, .22, .4, .5]); } }
    else if (k === 'basket') { const q = put('wicker_basket_01', .19, u + .05, 0); wd = q + .1; if (q) { for (let i = 0; i < 3; i++) tops.push([u + .05 + q * (.25 + i * .25), .07 + (i % 2) * .05, .16, .2, .2, ['ball']]); if (r() < .7) { tops.push([u + wd + .32, 0, .2, .62, .7, ['bear']]); wd += .66; } } }
    else if (k === 'gifts') { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) tops.push([u + .3 + i * .5, 0, .2 + (i % 2) * .08, .44 + r() * .14, .5, ['gift', 'gift', 'bear']]); wd = n * .5 + .2; }
    else { // 상자 더미·나무 궤짝
      const n = 1 + Math.floor(r() * 2.4), nm = k === 'crates' ? 'wooden_crate_01' : 'cardboard_box_01'; let ww = 0;
      for (let c = 0; c < n && ww < room2 - .4; c++) { const hi = z === 1 ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3); let y = 0, cw = 0; for (let j = 0; j < hi; j++) { const p = placeModel(A, j === 0 && r() < .4 ? 'wooden_crate_01' : nm, .34 + r() * .1); if (!p) break; const sc = Math.min(1.25, (WD - .1) / p.userData.d); p.scale.x = p.scale.z = sc; cw = Math.max(cw, p.userData.w * sc); p.position.set(u + ww + p.userData.w * sc / 2, y, WD / 2 - .03 + (r() - .5) * .06); p.rotation.y = (r() - .5) * .22; y += p.userData.h; G2(u).add(p); } if (r() < .35) tops.push([u + ww + cw / 2, 0, WD / 2 + .26, .26, .3]); ww += cw + .05; }
      wd = ww;
    }
    u += Math.max(wd, .3) + (minGap || 0) * r() + (r() < .3 ? .25 + r() * .5 : .04);
  }
  for (const g of groups) g.updateMatrixWorld(true);
  for (const p of shelves) stockShelf(toys, p, A, r);
  const yaw = Math.atan2(m.elements[8], m.elements[10]), V = new THREE.Vector3();
  for (const [tu, ty, tz, tw, th2, only] of tops) { V.set(tu, ty, tz).applyMatrix4(m); toys.toy(A, r, V.x, V.y + .005, V.z, tw, th2, tw, yaw, only); }
  for (const g of groups) mergeStatic(g, A.atlas);
}

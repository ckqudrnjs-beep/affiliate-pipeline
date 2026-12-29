/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 탑 옷(꾸미기) 네 벌: 장독대·헌책·뜨개·자개. 층 옆벽 + 바닥 + 테두리 타일 + 난간 기둥 + 꿀단지만 바꾼다. 놀이에는 영향 없음.
// 무늬는 모두 여기서 직접 그림(사진·받아 온 그림 없음). 큰 면은 채도를 낮춘다: 빨강·파랑·노랑·초록은 동물과 말랑이의 색이라서.
import * as THREE from 'three';
import { LOW } from './env.js';
import { TIERS, baseY, START_A, BAND_W } from './geo.js';
import { Bag, mat4, ball, rod, block, slab, lin, rng, noise, mesh as sculptMesh, C } from './sculpt.js';
import { felt, lit } from './mats.js';

const PI2 = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const NT = [48, 36, 18];   // 테두리 타일 수(기본 탑과 같게: 도는 것이 눈에 보이는 박자)
const std = o => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, ...o });
const show = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
function inst(g, m, L, cast = true) { const o = new THREE.InstancedMesh(g, m, L.length), c = new THREE.Color(); L.forEach(([mt, col], i) => { o.setMatrixAt(i, mt); o.setColorAt(i, Array.isArray(col) ? c.setRGB(...col) : c.set(col)); }); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; return o; }
function canvasTex(cv, srgb) { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LOW ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
// 높낮이 표 → 법선 그림
function normalTex(H, w, h, k) { const [c, x] = mk(w, h), I = x.createImageData(w, h), D = I.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (H[j * w + (i + 1) % w] - H[j * w + (i + w - 1) % w]) * k, dy = (H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i]) * k, l = Math.hypot(dx, dy, 1), q = (j * w + i) * 4; D[q] = 127.5 - dx / l * 127.5; D[q + 1] = 127.5 + dy / l * 127.5; D[q + 2] = 127.5 + 127.5 / l; D[q + 3] = 255; } x.putImageData(I, 0, 0); return canvasTex(c); }
// 층 벽(가까이 보면 조금 울퉁불퉁). len = 무늬 한 번의 길이, 높이는 한 층이 한 번
function wall(k, len, wob = 0.03, dr = 0) {
  const r = TIERS[k].r + dr, y0 = baseY(k) - 0.03, h = TIERS[k].y - y0, g = new THREE.CylinderGeometry(r, r + 0.03, h, LOW ? 64 : 120, 6, true), p = g.attributes.position, u = g.attributes.uv, rep = Math.max(1, Math.round(PI2 * r / len)), c = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), yy = p.getY(i) + h / 2, a = Math.atan2(z, x), q = 1 + noise(Math.cos(a) * r * 1.1 + 9, yy * 1.6 + k * 5, Math.sin(a) * r * 1.1) * wob / r, s = ao(yy, h); p.setXYZ(i, x * q, yy + y0, z * q); u.setXY(i, u.getX(i) * rep, yy / h); c.push(s, s, s); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const ao = (yy, h) => lerp(0.42, 1, sm(0, 0.75, yy)) * lerp(1, 0.62, sm(h - 0.6, h - 0.1, yy));   // 발치와 처마 밑 그늘
// 단지: 옆모습(반지름, 높이)을 돌려 빚고, 흘러내린 꿀을 그 배를 따라 붙인다. 입은 기본 단지와 같아 꿀과 리본이 그대로 맞는다
const MOUTH = [[0.9, 1.3], [0.88, 1.4], [0.97, 1.47], [1.0, 1.55], [0.95, 1.62], [0.85, 1.61], [0.8, 1.5], [0.8, 1.3], [0.86, 0.6], [0.5, 0.14], [0, 0.12]];
function lathe(belly, paint, wob = 0.02) {
  const g = new THREE.LatheGeometry([...belly, ...MOUTH].map(p => new THREE.Vector2(...p)), LOW ? 30 : 52), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise(x * 2.4, y * 3.2, z * 2.4), q = 1 + n * wob, col = paint(Math.atan2(z, x), y, n), s = lerp(0.6, 1, sm(0, 0.35, y)); p.setXYZ(i, x * q, y, z * q); c.push(col[0] * s, col[1] * s, col[2] * s); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function drips(belly, mat) {
  const L = [...belly, ...MOUTH.slice(0, 2)], at = y => { for (let i = 1; i < L.length; i++) if (L[i][1] >= y) { const [a, b] = [L[i - 1], L[i]], t = (y - a[1]) / Math.max(1e-3, b[1] - a[1]); return lerp(a[0], b[0], t); } return 0.9; }, B = new Bag();
  for (const [a, l, w] of [[1.2, 0.74, 0.15], [1.72, 0.3, 0.085], [0.45, 0.38, 0.11], [2.6, 0.54, 0.125]]) { const q = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], pts = [q(0.74, 1.54), q(0.98, 1.64), q(1.03, 1.45)]; for (let y = 1.3; y > 1.5 - l; y -= 0.16) pts.push(q(Math.max(0.99, at(y) + 0.03), y)); pts.push(q(at(1.5 - l) + 0.04, 1.5 - l)); B.add(sculptMesh(pts.slice(1).map((b, i) => C(pts[i], b, w * (i ? 1 : 1.5), w * (i === pts.length - 2 ? 1.18 : 1), 0xffffff, 0.06)), { cell: LOW ? 0.085 : 0.055, ao: 0 })); }
  const g = B.build(false); g.deleteAttribute('color'); return show(g, mat, false);
}
// 층 바닥: 도는 고리 셋 + 안쪽 고정 바닥 하나. size = 무늬 한 장의 크기
function floors(W, mat, size, b = 1) {
  const disc = (r0, r1, y, f) => { const g = new THREE.RingGeometry(r0, r1, LOW ? 60 : 108, 4).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), s = f(Math.hypot(x, z)) * b; p.setY(i, y); u.setXY(i, x / size, z / size); c.push(s, s, s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const L = W.rims.map((rim, k) => { const r = TIERS[k].r, rin = r + 0.12 - BAND_W, m = show(disc(rin, r, 0.08, d => lerp(0.72, 1, sm(rin, rin + 0.3, d)) * lerp(1, 0.72, sm(r - 0.35, r - 0.1, d))), Array.isArray(mat) ? mat[k] : mat, false); rim.add(m); return m; }), B = new Bag();
  for (let k = 0; k < 3; k++) { const a = k < 2 ? TIERS[k + 1].r - 0.1 : 0.02, o = TIERS[k].r - BAND_W + 0.2; B.add(disc(a, o, TIERS[k].y + 0.015, d => k < 2 ? lerp(0.36, 0.85, sm(a, o, d)) : lerp(0.45, 1, sm(0.8, 1.5, d)))); const r = TIERS[k].r + 0.12 - BAND_W; B.add(new THREE.CylinderGeometry(r, r, 0.12, 60, 1, true).translate(0, TIERS[k].y + 0.03, 0), { col: [0.3, 0.3, 0.3] }); }
  L.push(show(B.build(), Array.isArray(mat) ? mat[3] : mat, false)); return L;
}
// 난간 기둥 하나하나: f(가방, {x, bot, y, z, a}, 번호). 천장 높이는 길 + 0.52
const postBag = (posts, f) => { const B = new Bag(); posts.forEach(([x, bot, y, z, a, b0], i) => f(B, { x, bot, y, z, a, top: y + 0.52, sh: (_, yy) => lerp(0.5, 1, sm(b0, b0 + 0.7, yy)) }, i)); return B; };
const rims = (W, f) => W.rims.map((rim, k) => { const o = f(k, TIERS[k].r, NT[k], PI2 * (TIERS[k].r + 0.02) / NT[k]); (Array.isArray(o) ? o : [o]).forEach(m => rim.add(m)); return o; }).flat();
const ring = (n, k, f) => Array.from({ length: n }, (_, i) => { const a = i / n * PI2, r = TIERS[k].r + 0.02; return f(i, a, Math.cos(a) * r, Math.sin(a) * r); });
const WOOD = o => std({ roughness: 0.9, ...o });

// 깨진 옹기 조각을 깐 마당
function shards() {
  const n = LOW ? 256 : 512, [c, x] = mk(n, n), I = x.createImageData(n, n), D = I.data, r = rng(33), G = 11, P = [], T = [[164, 128, 96], [150, 112, 80], [176, 146, 112], [138, 102, 74], [186, 158, 126]], H = new Float32Array(n * n);
  for (let i = 0; i < G * G; i++) P.push([(i % G + 0.15 + r() * 0.7) / G, ((i / G | 0) + 0.15 + r() * 0.7) / G, T[r() * 5 | 0], 0.88 + r() * 0.2]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = i / n, Y = j / n, gx = X * G | 0, gy = Y * G | 0; let a = 9, b = 9, q = P[0]; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) { const o = P[((gy + v + G) % G) * G + (gx + u + G) % G]; let dx = Math.abs(o[0] - X), dy = Math.abs(o[1] - Y); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; q = o; } else if (d < b) b = d; } const e = Math.min(1, (b - a) * 60), l = q[3] * (0.94 + 0.08 * r()), k = (j * n + i) * 4; H[j * n + i] = Math.min(1, e * 1.2); for (let w = 0; w < 3; w++) D[k + w] = lerp([112, 88, 66][w], q[2][w] * l, sm(0.15, 0.6, e)); D[k + 3] = 255; }
  x.putImageData(I, 0, 0); return std({ map: canvasTex(c, true), normalMap: normalTex(H, n, n, 1.6), roughness: 0.82 });
}
// ── 장독대 탑: 진흙 벽에 옹기를 세 줄로 박고, 테두리는 유약 바른 기와
function jang(W, posts) {
  const R = rng(71), rr = (a, b) => a + R() * (b - a), parts = [], glaze = std({ roughness: 0.46, envMapIntensity: 0.75 }), clay = std({ roughness: 0.95, color: 0x86684c });
  const T = [0x6e4128, 0x5a3321, 0x7d4d2f, 0x4b2c1f, 0x8a5a3a].map(lin), pr = [[0, 0], [0.62, 0], [0.86, 0.16], [1, 0.44], [0.96, 0.66], [0.74, 0.84], [0.72, 0.9], [0.94, 0.905], [0.96, 0.95], [0.6, 1.0], [0.2, 1.02], [0, 1.03]].map(q => new THREE.Vector2(...q));
  const jg = new THREE.LatheGeometry(pr, LOW ? 12 : 22); { const p = jg.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), l = Math.abs(y - 0.52 - 0.07 * Math.sin(a * 6)) < 0.06 ? 1.5 : y > 0.9 ? 1.18 : y > 0.8 ? 0.6 : 1; c.push(l, l * 0.97, l * 0.9); } jg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const L = [];
  for (let k = 0; k < 3; k++) {
    parts.push(show(wall(k, 4, 0.06, -0.03), clay)); const y0 = baseY(k), h = TIERS[k].y - y0 - 0.12, n = Math.round(PI2 * TIERS[k].r / 0.76);
    for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) { const a = (i + (c % 2) / 2 + rr(-0.05, 0.05)) / n * PI2, s = rr(0.86, 1.02), hh = h / 3, yy = hh * (c + 0.5), v = ao(yy, h) * rr(0.85, 1.12), t = T[R() * 5 | 0], rad = TIERS[k].r - 0.21; L.push([mat4(Math.cos(a) * rad, y0 + hh * c - 0.01, Math.sin(a) * rad, rr(-0.04, 0.04), R() * 6, rr(-0.04, 0.04), 0.375 * s, hh * 0.985 * lerp(s, 1, 0.5), 0.375 * s), t.map(q => q * v)]); }
  }
  parts.push(inst(jg, glaze, L));
  const tg = l => block(0.29, 0.2, l * 0.97, 0.09, LOW ? 2 : 4); parts.push(...rims(W, (k, r, n, l) => { const g = tg(l); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return inst(g, glaze, ring(n, k, (i, a, x, z) => [mat4(x, 0.045, z, 0, -a), lin(i % 2 ? 0xb98b5c : 0x4a2a1c).map(q => q * rr(0.9, 1.1))])); }));
  parts.push(show(postBag(posts, (B, p, i) => { B.add(rod([p.x, p.bot, p.z], [p.x, p.top - 0.02, p.z], 0.075, 0.062, LOW ? 6 : 9), { col: i % 2 ? 0x5b3c28 : 0x654430, shade: p.sh }); B.add(new THREE.LatheGeometry([[0, -0.03], [0.07, -0.02], [0.115, 0.05], [0.1, 0.12], [0.12, 0.135], [0.03, 0.17], [0, 0.17]].map(q => new THREE.Vector2(...q)), LOW ? 8 : 12), { m: mat4(p.x, p.top, p.z), col: 0x7d4d2f }); }).build(false), WOOD()));
  const belly = [[0, 0.02], [0.7, 0.02], [0.86, 0.1], [1.14, 0.42], [1.24, 0.74], [1.16, 1.04], [1.0, 1.24]], A = lin(0xe6e2d6), D = lin(0xcfc9ba), G = lin(0x35507a);
  const jar = new Bag(); jar.add(lathe(belly, (a, y, n) => { const w = Math.min(Math.abs(y - 0.8 - 0.07 * Math.sin(a * 7)), Math.abs(y - 0.68 - 0.07 * Math.sin(a * 7 + 1.2))) < 0.032, c = w ? G : y > 1.42 ? D : A, s = 0.95 + n * 0.16; return c.map(q => q * s); }));
  // 뚜껑은 뒤에 기대 둠
  jar.add(new THREE.LatheGeometry([[0, 0.02], [1.0, 0], [1.06, 0.07], [0.96, 0.15], [0.3, 0.26], [0.24, 0.38], [0, 0.4]].map(q => new THREE.Vector2(...q)), LOW ? 24 : 40), { m: mat4(-0.35, 0.98, -1.18, -1.25, 0.25, 0, 0.92), col: 0xd8d2c4 });
  parts.push(...potParts(W, belly, show(jar.build(false), lit(std({ roughness: 0.36, envMapIntensity: 0.8 }))))); parts.push(...floors(W, shards(), 4.6)); return { parts };
}
const potParts = (W, belly, jar) => { const d = drips(belly, W.honeyMat); W.pot.add(jar, d); return [jar, d]; };

// ── 헌책 탑: 눕혀 쌓은 책등, 군데군데 종이 쪽이 보이게 돌려 꽂은 책. 테두리는 종이 단면
function paper(line) {   // 종이 단면 줄(가로) 또는 표지 천
  const w = 256, h = 256, [c, x] = mk(w, h), r = rng(line ? 5 : 9); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  if (line) for (let y = 0; y < h; y += 2 + r() * 2) { const v = 150 + r() * 90 | 0; x.fillStyle = `rgba(${v},${v - 12},${v - 34},.75)`; x.fillRect(0, y, w, 1 + r()); }
  else for (let i = 0; i < 5200; i++) { const v = 120 + r() * 135 | 0; x.fillStyle = `rgba(${v},${v},${v},.35)`; const k = r() < 0.5; x.fillRect(r() * w, r() * h, k ? 7 : 1, k ? 1 : 7); }
  if (!line) for (let i = 0; i < 26; i++) { const X = r() * w, Y = r() * h, q = x.createRadialGradient(X, Y, 1, X, Y, 14 + r() * 26); q.addColorStop(0, 'rgba(90,70,50,.16)'); q.addColorStop(1, 'rgba(90,70,50,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }
  return canvasTex(c, true);
}
// 바닥: 천 표지 책을 앞면이 보이게 맞춰 깐 것(금박 테두리와 작은 무늬). 군데군데 펼친 쪽
function covers() {
  const n = LOW ? 512 : 1024, [c, x] = mk(n, n), r = rng(61), T = ['#34424f', '#5a322c', '#3a4a3d', '#4c3a45', '#33484c', '#5e4630'], N = 4, M = 3, w = n / N, h = n / M; x.fillStyle = '#1d1610'; x.fillRect(0, 0, n, n); let last = -1;
  for (let j = 0; j < M; j++) for (let i = -1; i < N; i++) {
    let t = r() * 6 | 0; if (t === last) t = (t + 1) % 6; last = t; if (i < 0) continue; const X = i * w, Y = j * h, g = n / 512, open = (i * 5 + j * 7) % 11 === 3; x.save(); x.translate(X + w / 2, Y + h / 2); x.rotate((r() - 0.5) * 0.03); const W2 = w / 2 - 1.6 * g, H2 = h / 2 - 1.6 * g;
    if (open) { x.fillStyle = '#b9a680'; x.fillRect(-W2, -H2, W2 * 2, H2 * 2); x.fillStyle = 'rgba(70,48,28,.3)'; x.fillRect(-1.2 * g, -H2, 2.4 * g, H2 * 2); x.fillStyle = 'rgba(70,50,34,.5)'; for (const s of [-1, 1]) for (let q = -0.8; q < 0.82; q += 0.12) x.fillRect(s < 0 ? -W2 * 0.88 : W2 * 0.12, H2 * q, W2 * (0.6 + r() * 0.16), 1.3 * g); }
    else {
      x.fillStyle = T[t]; x.fillRect(-W2, -H2, W2 * 2, H2 * 2); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(-W2, -H2, W2 * 0.2, H2 * 2); x.strokeStyle = x.fillStyle = '#c39c55'; x.lineWidth = 1.7 * g; x.strokeRect(-W2 * 0.7, -H2 * 0.86, W2 * 1.54, H2 * 1.72); x.lineWidth = 0.8 * g; x.strokeRect(-W2 * 0.62, -H2 * 0.8, W2 * 1.38, H2 * 1.6); const cx = W2 * 0.07, k = r() * 3 | 0;
      if (k === 0) { x.beginPath(); for (let a = 0; a < 16; a++) { const R = a % 2 ? W2 * 0.13 : W2 * 0.36; x.lineTo(cx + Math.cos(a / 16 * PI2) * R, Math.sin(a / 16 * PI2) * R); } x.fill(); } else if (k === 1) { for (const q of [-0.4, -0.27, 0.34]) x.fillRect(cx - W2 * 0.4, H2 * q, W2 * 0.8, 2.6 * g); } else { x.lineWidth = 1.6 * g; x.beginPath(); x.ellipse(cx, 0, W2 * 0.34, H2 * 0.36, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(cx, 0, W2 * 0.12, H2 * 0.14, 0, 0, 7); x.fill(); }
    }
    x.restore();
  }
  x.globalAlpha = 0.13; for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? '#000' : '#fff'; x.fillRect(r() * n, r() * n, r() < 0.5 ? 4 : 1, r() < 0.5 ? 1 : 4); }
  return std({ map: canvasTex(c, true), roughness: 0.9 });
}
function book(W, posts) {
  const R = rng(1938), rr = (a, b) => a + R() * (b - a), parts = [], cov = new Bag(), pag = new Bag(), COV = [0x7a3a32, 0x3b5268, 0x3f5f4a, 0x8a6236, 0x6a4560, 0xa79575, 0x35595f, 0x6e4f3b, 0x8c4a3c, 0x4b5a6e].map(lin), GOLD = lin(0xb99a62), cream = lin(0xdccba6);
  const cm = std({ roughness: 0.88, map: paper(false) }), pm = std({ roughness: 0.96, map: paper(true) });
  for (let k = 0; k < 3; k++) {
    const { r, y } = TIERS[k], y0 = baseY(k), H = y - y0 - 0.1, n = Math.round(PI2 * r / 1.3); parts.push(show(wall(k, 4, 0, -0.1), std({ color: 0x3a2b20 })));
    for (let i = 0; i < n; i++) for (let yy = 0; yy < H - 0.1;) {
      let t = rr(0.16, 0.36); if (H - yy - t < 0.15) t = H - yy; const a = (i + rr(-0.05, 0.05)) / n * PI2, w = PI2 * r / n * rr(0.82, 1.0), rad = r - 0.02 + rr(-0.04, 0.02), m = mat4(Math.cos(a) * rad, y0 + yy + t / 2, Math.sin(a) * rad, 0, -a + rr(-0.03, 0.03), 0), s = ao(yy + t / 2, H) * rr(0.86, 1.1), c = COV[R() * 10 | 0].map(q => q * s), uv = [0.6, R(), R()];
      if (R() < 0.2) { pag.add(slab(0.3, t - 0.05, w * 0.97, 0.01).translate(0, -(t - 0.05) / 2, 0), { m, col: cream.map(q => q * s), uv: [1.1, R(), R()] }); for (const q of [-1, 1]) cov.add(slab(0.36, 0.026, w, 0.006).translate(0, q * (t / 2 - 0.014) - 0.013, 0), { m, col: c, uv }); }
      else { cov.add(block(0.36, t * 0.97, w, Math.min(0.07, t * 0.36), 2), { m, col: c, uv }); if (!LOW || i % 2) { const b = R(); for (const q of b < 0.5 ? [-0.36, 0.36] : [-0.4, -0.33, 0.33, 0.4]) cov.add(slab(0.375, t * 0.72, 0.024, 0.004).translate(0, -t * 0.36, q * w), { m, col: GOLD.map(v => v * s) }); if (b > 0.7) cov.add(slab(0.372, t * 0.6, w * 0.3, 0.004).translate(0, -t * 0.3, 0), { m, col: cream.map(q => q * s * 0.9), uv }); } }
      yy += t;
    }
    // 책갈피 끈
    const m = [5, 3, 2][k]; for (let i = 0; i < m; i++) { const a = START_A + (i * 0.62 + 0.5) / m * PI2, l = rr(0.7, 1.1), rad = r + 0.165; cov.add(slab(0.012, l, 0.12, 0.003).translate(0, -l, 0), { m: mat4(Math.cos(a) * rad, y - 0.18, Math.sin(a) * rad, 0, -a, 0.02), col: [0x7c4b44, 0x4f5a66][i % 2] }); }
  }
  parts.push(show(cov.build(), cm), show(pag.build(), pm));
  parts.push(...rims(W, (k, r, n, l) => { const B = new Bag(), P = new Bag(); ring(n, k, (i, a, x, z) => { const m = mat4(x, 0.045, z, 0, -a), v = rr(0.92, 1.06); if (i % 2) { P.add(block(0.27, 0.14, l * 0.96, 0.02, 2), { m, col: cream.map(q => q * v * 1.12), uv: [1.1, R(), R()] }); for (const q of [-1, 1]) B.add(slab(0.29, 0.024, l * 0.98, 0.005).translate(0, q * 0.083 - 0.012, 0), { m, col: 0x7a6248 }); } else B.add(block(0.29, 0.19, l * 0.97, 0.05, 2), { m, col: lin([0x7a3a32, 0x3b5268, 0x3f5f4a][(i >> 1) % 3]).map(q => q * v), uv: [0.6, R(), R()] }); }); return [show(B.build(), cm), show(P.build(), pm)]; }));
  // 난간은 깎아 쓴 나무 연필(칠은 벗겨짐)
  parts.push(show(postBag(posts, (B, p, i) => { const q = (y, r1, r2, y2, col, s = 6) => B.add(rod([p.x, y, p.z], [p.x, y2, p.z], r1, r2, s), { col, shade: p.sh }); q(p.bot, 0.075, 0.075, p.top - 0.17, [0x8f7656, 0x6a5a4b][i % 2]); q(p.top - 0.17, 0.075, 0.026, p.top + 0.03, 0xd8b98c, 8); q(p.top + 0.03, 0.026, 0.004, p.top + 0.1, 0x35312e); }).build(false), WOOD()));
  const belly = [[0, 0.02], [0.8, 0.02], [0.98, 0.08], [1.06, 0.3], [1.08, 0.72], [1.05, 1.05], [0.95, 1.22]], P = lin(0xb79f78), Q = lin(0x8a7252), jar = new Bag(); jar.add(lathe(belly, (a, y, n) => { const lb = Math.abs(Math.atan2(Math.sin(a - 1.57), Math.cos(a - 1.57))) < 0.62 && y > 0.32 && y < 0.92; return (lb ? lin(0xe6d8b6) : y > 1.44 ? Q : P).map(q => q * (0.94 + n * 0.14)); }));
  for (const y of [1.08, 1.13]) jar.add(new THREE.TorusGeometry(1.035, 0.022, 6, LOW ? 28 : 48).rotateX(Math.PI / 2), { m: mat4(0, y, 0), col: 0x7a5a3a });
  parts.push(...potParts(W, belly, show(jar.build(false), lit(std({ roughness: 0.9 }))))); parts.push(...floors(W, covers(), 6.8)); return { parts };
}

// ── 뜨개 탑: 굵은 겉뜨기 벽(무늬 넣어 뜸), 코바늘 가장자리, 나무 단추, 대바늘 난간
function knitTex(plain) {   // 가로 16코 × 세로 12단
  const cw = LOW ? 32 : 64, w = cw * 16, ch = LOW ? 28 : 54, h = ch * 12, H = new Float32Array(w * h), [c, x] = mk(w, h), I = x.createImageData(w, h), D = I.data, OAT = [232, 214, 182], INK = [122, 40, 62], ASH = [190, 92, 104], ROSE = [156, 78, 92];
  const PAT = ['................', 'x.x.x.x.x.x.x.x.', '................', '...o.......o....', '..ooo.....ooo...', '.oo.oo...oo.oo..', 'oo...oo.oo...oo.', '.oo.oo...oo.oo..', '..ooo.....ooo...', '...o.......o....', '................', '.x.x.x.x.x.x.x.x'];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / cw, s = Math.floor(u), f = Math.abs(u - s - 0.5), V = (h - 1 - j) / ch; let best = -1, bc = null, bt = 0;
    for (const d of [0, -1]) { const row = Math.floor(V) + d, v = V - row, dx = f - (0.1 + 0.26 * v / 1.5), e = v < 0 || v > 1.55 ? -1 : 1 - (dx / 0.215) ** 2; if (e <= 0) continue; const z = Math.sqrt(e) * Math.min(1, (1.6 - v) * 2.4) + (1.5 - v) * 0.22; if (z > best) { best = z; bc = PAT[((row % 12) + 12) % 12][s]; bt = Math.sin((v * 5.5 + (u - s < 0.5 ? dx : -dx) * 9) * 6.28); } }
    const q = (j * w + i) * 4, L = best < 0 ? 0.6 : 0.62 + 0.32 * Math.min(1.25, best) + 0.05 * bt, k = plain ? (Math.floor(V) % 6 < 1 ? OAT : ROSE) : bc === 'x' ? INK : bc === 'o' ? ASH : OAT; H[j * w + i] = Math.max(0, best) + bt * 0.05; for (let n = 0; n < 3; n++) D[q + n] = k[n] * L; D[q + 3] = 255;
  }
  x.putImageData(I, 0, 0); return [canvasTex(c, true), normalTex(H, w, h, LOW ? 1.6 : 3)];
}
function knit(W, posts) {
  const parts = [], [map, nm] = knitTex(), m = std({ map, normalMap: nm, roughness: 1, envMapIntensity: 0.6 }); m.normalScale.set(0.8, 0.8); const yarn = felt({ scale: 1.1 }), A = lin(0xe2d6bd), Bc = lin(0xa03a52), bt = new Bag();
  for (let k = 0; k < 3; k++) {
    parts.push(show(wall(k, 3.7, 0.05, 0.06), m)); const { r, y } = TIERS[k], n = 12;
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI2 + START_A, M = mat4(Math.cos(a) * (r + 0.1), y - 0.52, Math.sin(a) * (r + 0.1), 0, -a, -Math.PI / 2), s = LOW ? 14 : 24; bt.add(new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.335, 0.03], [0.3, 0.07], [0.22, 0.05], [0, 0.045]].map(q => new THREE.Vector2(...q)), s), { m: M, col: i % 2 ? 0xe4cfa4 : 0xc99a5a }); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bt.add(ball(6), { m: M.clone().multiply(mat4(u * 0.068, 0.052, v * 0.068, 0, 0, 0, 0.03, 0.01, 0.03)), col: 0x3b2b20 }); }
  }
  parts.push(show(bt.build(false), WOOD({ roughness: 0.7 })));
  // 코바늘 조개 가장자리: 두 겹 털실 고리
  parts.push(...rims(W, (k, r, n, l) => { const B = new Bag(), sg = LOW ? 8 : 12; for (let i = 0; i < n; i++) { const a = i / n * PI2, c = i % 2 ? A : Bc, at = (d, q, y) => [Math.cos(a + d) * (r + q), y, Math.sin(a + d) * (r + q)], hw = l / r * 0.5; for (const [y, q] of [[0.09, 0.0], [-0.0, 0.055]]) { const p0 = at(-hw * 0.72, q, y), p1 = at(hw * 0.72, q, y); B.add(new THREE.CapsuleGeometry(0.088, Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), LOW ? 3 : 5, sg).rotateX(Math.PI / 2), { m: mat4(...at(0, q, y), 0.16, -a, 0), col: c }); } } return show(B.build(false), yarn); }));
  parts.push(show(postBag(posts, (B, p, i) => { B.add(rod([p.x, p.bot, p.z], [p.x, p.top, p.z], 0.055, 0.062, 8), { col: 0xb58e63, shade: p.sh }); B.add(ball(LOW ? 8 : 12), { m: mat4(p.x, p.top + 0.05, p.z, 0, 0, 0, 0.11), col: 0x7a5a40 }); }).build(false), WOOD({ roughness: 0.6 })));
  // 단지에 털실 옷
  const belly = [[0, 0.02], [0.8, 0.02], [0.96, 0.08], [1.13, 0.4], [1.18, 0.76], [1.1, 1.06], [0.95, 1.26]], jar = show(lathe(belly, (a, y, n) => lin(y > 1.4 ? 0xc9a77c : 0xb0623a).map(q => q * (0.94 + n * 0.12))), lit(std({ roughness: 0.8 })));
  const cz = new THREE.LatheGeometry([[0.86, 0.02], [1.0, 0.06], [1.17, 0.4], [1.225, 0.76], [1.15, 1.05], [1.07, 1.1]].map(q => new THREE.Vector2(...q)), LOW ? 30 : 52); { const u = cz.attributes.uv, p = cz.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, p.getY(i) / 2.5 + 0.02); cz.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); }
  const cm = lit(m.clone()); const cozy = show(cz, cm); const [j2, d] = potParts(W, belly.map(([a, b]) => [a + 0.03, b]), jar); W.pot.add(cozy); parts.push(j2, d, cozy); const [fm, fn] = knitTex(true), f2 = std({ map: fm, normalMap: fn, roughness: 1, envMapIntensity: 0.6 }); parts.push(...floors(W, f2, 4.4)); return { parts };
}

// ── 자개 탑: 검은 옻칠에 자개 조각(학·매화·구름·물결). 빛깔은 보는 쪽과 층이 돌아간 만큼 흐른다
function najeon() {   // R = 자개 자리, G = 조각마다 다른 빛깔 자리, B = 조각 결
  const S = LOW ? 0.5 : 1, [c, x] = mk(2048 * S, 512 * S), r = rng(88); x.scale(S, S); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 512);
  const pc = () => `rgb(255,${r() * 255 | 0},${120 + r() * 135 | 0})`, poly = P => { x.fillStyle = pc(); x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 2.2; x.stroke(); };
  const petal = (X, Y, a, l, w) => { const u = Math.cos(a), v = Math.sin(a), q = (t, s) => [X + u * l * t - v * w * s, Y + v * l * t + u * w * s]; poly([q(0.08, 0), q(0.35, -0.42), q(0.7, -0.5), q(0.95, -0.24), q(1, 0), q(0.95, 0.24), q(0.7, 0.5), q(0.35, 0.42)]); };
  const line = (P, w) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 26)), nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2; for (let k = 0; k < n; k++) { const p = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], s = p(k / n), e = p((k + 1) / n); poly([[s[0] + nx, s[1] + ny], [e[0] + nx, e[1] + ny], [e[0] - nx, e[1] - ny], [s[0] - nx, s[1] - ny]]); } } };
  const plum = (X, Y, R0, t = 0) => { for (let i = 0; i < 5; i++) petal(X, Y, t + i * PI2 / 5, R0, R0 * 1.0); x.fillStyle = '#000'; x.beginPath(); x.arc(X, Y, R0 * 0.24, 0, 7); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = pc(); x.beginPath(); x.arc(X + Math.cos(i * 1.05) * R0 * 0.15, Y + Math.sin(i * 1.05) * R0 * 0.15, R0 * 0.055, 0, 7); x.fill(); } };
  const cloud = (X, Y, s) => { for (const [a, b, q] of [[0, 0, 30], [34, -10, 24], [-34, -6, 22], [62, 6, 15], [-62, 6, 14]]) { for (let i = 0; i < 6; i++) { const t0 = Math.PI + i * Math.PI / 6, t1 = t0 + Math.PI / 6; poly([[X + a * s + Math.cos(t0) * q * s, Y + b * s + Math.sin(t0) * q * s], [X + a * s + Math.cos(t1) * q * s, Y + b * s + Math.sin(t1) * q * s], [X + a * s + Math.cos(t1) * q * 0.38 * s, Y + b * s + Math.sin(t1) * q * 0.38 * s], [X + a * s + Math.cos(t0) * q * 0.38 * s, Y + b * s + Math.sin(t0) * q * 0.38 * s]]); } } line([[X - 78 * s, Y + 10], [X + 80 * s, Y + 10]], 11 * s); };
  // 학: 펼친 날개 두 장(깃 하나하나), 몸, 길게 뻗은 목과 다리
  const crane = (X, Y, s, d) => { const q = (a, b) => [X + a * s * d, Y + b * s]; const fan = (ox, oy, a0, a1, n, l0, l1) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(a0, a1, t), l = lerp(l0, l1, Math.sin(t * 2.2 + 0.5)), w = 19, u = Math.cos(a), v = Math.sin(a), o = [ox + t * 34, oy]; poly([q(o[0], o[1]), q(o[0] + u * l * 0.8 - v * w * 0.5, o[1] + v * l * 0.8 + u * w * 0.5), q(o[0] + u * l, o[1] + v * l), q(o[0] + u * l * 0.8 + v * w * 0.5, o[1] + v * l * 0.8 - u * w * 0.5)]); } };
    fan(-20, -6, -2.5, -1.25, 9, 78, 132); fan(-16, 4, 2.55, 1.75, 6, 50, 78); for (let i = 0; i < 4; i++) poly([q(-46 + i * 24, -13 - i * 2), q(-22 + i * 24, -17 + i), q(-22 + i * 24, 15 - i), q(-46 + i * 24, 11 + i)]); line([q(48, -2), q(74, -14), q(98, -14), q(122, -24)], 13 * s); poly([q(116, -36), q(136, -34), q(138, -17), q(118, -13)]); poly([q(135, -28), q(160, -23), q(135, -21)]); line([q(-44, 2), q(-82, 10), q(-122, 12)], 7 * s); line([q(-44, 6), q(-80, 18), q(-116, 24)], 7 * s); };
  const branch = (P, F) => { line(P, 13); for (const [X, Y, R0] of F) plum(X, Y, R0, r() * 6); for (let i = 0; i < 9; i++) { const [a, b] = P[1 + (r() * (P.length - 1) | 0)]; petal(a + (r() - 0.5) * 50, b + (r() - 0.5) * 46, r() * 6, 18, 14); } };
  for (const y of [18, 494]) { for (let i = 0; i < 64; i++) { const X = i * 32 + 16; poly([[X - 13, y], [X, y - 11], [X + 13, y], [X, y + 11]]); } } line([[0, 40], [2048, 40]], 5); line([[0, 472], [2048, 472]], 5);
  crane(330, 190, 1.15, 1); crane(1370, 235, 1.05, -1); cloud(620, 110, 1.1); cloud(1080, 330, 1.0); cloud(1660, 110, 0.95); cloud(120, 360, 0.95);
  branch([[560, 455], [650, 370], [760, 330], [860, 240], [960, 205]], [[655, 352, 40], [780, 300, 50], [905, 205, 44], [735, 400, 32], [985, 180, 30]]); branch([[1560, 455], [1650, 390], [1740, 350], [1830, 260], [1950, 240]], [[1660, 372, 42], [1765, 318, 50], [1880, 238, 44], [1970, 330, 34], [1560, 330, 28]]);
  for (const [X0, X1] of [[180, 520], [1060, 1500]]) for (let X = X0; X < X1; X += 52) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const R0 = 26 - j * 9, a = Math.PI + i * Math.PI / 5, b = a + Math.PI / 5; poly([[X + Math.cos(a) * R0, 456 + Math.sin(a) * R0], [X + Math.cos(b) * R0, 456 + Math.sin(b) * R0], [X + Math.cos(b) * (R0 - 7), 456 + Math.sin(b) * (R0 - 7)], [X + Math.cos(a) * (R0 - 7), 456 + Math.sin(a) * (R0 - 7)]]); }
  return canvasTex(c);
}
// 바닥: 검은 옻칠에 드문드문 매화와 꽃잎
function najeonFloor() {
  const n = LOW ? 512 : 1024, [c, x] = mk(n, n), r = rng(23), q = n / 1024; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); const G = 5;
  for (let i = 0; i < G * G; i++) { const X = (i % G + 0.3 + r() * 0.4) / G * n, Y = ((i / G | 0) + 0.3 + r() * 0.4) / G * n, big = i % 3 === 0, R0 = (big ? 40 : 15) * q, t = r() * 6; for (let k = 0; k < (big ? 5 : 2); k++) { const a = t + k * PI2 / (big ? 5 : 2.6); x.fillStyle = `rgb(255,${r() * 255 | 0},${r() * 255 | 0})`; x.beginPath(); x.ellipse(X + Math.cos(a) * R0 * 0.6, Y + Math.sin(a) * R0 * 0.6, R0 * 0.44, R0 * 0.34, a, 0, 7); x.fill(); } if (big) { x.fillStyle = '#000'; x.beginPath(); x.arc(X, Y, R0 * 0.2, 0, 7); x.fill(); } }
  return canvasTex(c);
}
function pearl(U, map, base) {   // map 이 있으면 그 자리만 자개, 없으면 색(aX 대신 밝기)으로 자개·옻칠을 가름
  const m = std({ map: map || null, roughness: 0.3, envMapIntensity: 0.55 });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vJ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vJ = position;' + (map ? '' : '\n #ifdef USE_INSTANCING\n vJ = instanceMatrix[3].xyz + position * .6;\n #endif'));
    sh.fragmentShader = 'uniform float uRot; uniform float uPow; varying vec3 vJ; float jM = 0.; float jP = 0.; float jA = 1.;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', map ? 'vec4 jT = texture2D( map, vMapUv ); jM = smoothstep( .25, .7, jT.r ); jP = jT.g + jT.b * .35;' : '')
      .replace('#include <color_fragment>', map ? 'jA = vColor.r; diffuseColor.rgb = mix( vec3( ' + (base || '.012, .0085, .0075') + ' ), vec3( .5, .49, .47 ), jM ) * jA;' : 'jM = step( .5, vColor.r ); jP = fract( sin( dot( floor( vJ.xz * 1.6 ), vec2( 12.9, 78.2 ) ) ) * 437.5 ); diffuseColor.rgb = mix( vec3( .014, .01, .009 ), vec3( .5, .49, .47 ), jM ); jA = 1.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness, .5, jM );')
      .replace('#include <emissivemap_fragment>', `float jF = saturate( dot( normal, normalize( vViewPosition ) ) ); float jt = jP * .55 + uRot * .9 + jF * 1.5 + dot( vJ, vec3( .05, .16, .04 ) );
       vec3 jC = vec3( .74, .73, .75 ) + vec3( .2, .16, .2 ) * cos( 6.2832 * ( jt + vec3( .0, .36, .62 ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, jC * jC * .74 * jA, jM ); totalEmissiveRadiance += jC * jC * jM * jA * .2 * uPow;`); };
  m.customProgramCacheKey = () => 'pearl' + !!map + (base || ''); return m;
}
function jagae(W, posts) {
  const pow = { value: 1 }, U = [0, 1, 2].map(() => ({ uRot: { value: 0 }, uPow: pow })), U0 = { uRot: { value: 0 }, uPow: pow }, map = najeon(), parts = [];
  for (let k = 0; k < 3; k++) parts.push(show(wall(k, 10, 0, 0.05), pearl(U[k], map)));
  const w1 = g => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  parts.push(...rims(W, (k, r, n, l) => inst(w1(block(0.28, 0.19, l * 0.975, 0.045, LOW ? 2 : 3)), pearl(U[k]), ring(n, k, (i, a, x, z) => [mat4(x, 0.045, z, 0, -a), i % 2 ? [1, 1, 1] : [0, 0, 0]]))));
  const BL = [0, 0, 0], WH = [1, 1, 1]; parts.push(show(postBag(posts, (B, p) => { B.add(rod([p.x, p.bot, p.z], [p.x, p.top, p.z], 0.075, 0.066, LOW ? 7 : 10), { col: BL }); for (const y of [0.1, 0.36]) B.add(new THREE.CylinderGeometry(0.082, 0.082, 0.045, LOW ? 7 : 10), { m: mat4(p.x, p.y + y, p.z), col: WH }); B.add(ball(LOW ? 8 : 12), { m: mat4(p.x, p.top + 0.04, p.z, 0, 0, 0, 0.095), col: WH }); }).build(false), pearl(U0)));
  const belly = [[0, 0.02], [0.72, 0.02], [0.84, 0.08], [1.08, 0.42], [1.17, 0.78], [1.08, 1.1], [0.95, 1.26]], g = lathe(belly, () => [1, 1, 1], 0), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const y = p.getY(i); u.setXY(i, u.getX(i) * 1 + 0.02, y > 1.24 || y < 0.05 ? 0.005 : 0.1 + y * 0.66); }
  parts.push(...potParts(W, belly, show(g, lit(pearl(U0, map, '.34, .022, .012'))))); const fm = najeonFloor(); parts.push(...floors(W, [...U, U0].map(u => pearl(u, fm)), 6.5)); return { parts, pow: v => { pow.value = v; }, update: (t, rims) => { rims.forEach((r, k) => { U[k].uRot.value = r.rotation.y / PI2 * 2; }); U0.uRot.value = U[2].uRot.value; } };
}

const MAKE = { jang, book, knit, jagae };
export const SKINS = Object.keys(MAKE);
export function buildSkin(id, { W, posts }) { const o = MAKE[id](W, posts); for (const m of o.parts) if (!m.parent) W.root.add(m); return o; }

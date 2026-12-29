/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빚기 도구: 부드럽게 이어 붙인 덩이(거리장)를 그물로 떠서 '손으로 빚은' 겉면을 만든다.
// 원통·타원구를 그대로 쌓으면 도형처럼 보이므로, 인형과 젤리는 모두 이 도구로 빚는다.
import * as THREE from 'three';

const _c = new THREE.Color();
export const lin = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y, z) { // -1..1 부드러운 값 잡음
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return 2 * L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) - 1;
}

// ── 덩이 재료: E 타원 덩이, C 굵기가 바뀌는 막대, P 색만 칠하기(모양 그대로)
export const E = (x, y, z, rx, ry, rz, col, k = 0.05, rot = null) => ({ t: 0, x, y, z, rx, ry, rz, col: lin(col), k, m: rot && new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))).transpose().elements });
export const C = (a, b, r1, r2, col, k = 0.04, flat = 1) => ({ t: 1, a, b, r1, r2, col: lin(col), k, flat });
export const P = (x, y, z, rx, ry, rz, col, soft = 0.25) => ({ x, y, z, rx, ry, rz, col: lin(col), soft });
export const both = (f) => [f(1), f(-1)];   // 좌우 한 쌍

function dist(p, x, y, z) {
  if (p.t === 0) {
    x -= p.x; y -= p.y; z -= p.z;
    if (p.m) { const m = p.m, a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z; z = m[2] * x + m[5] * y + m[8] * z; x = a; y = b; }
    const ax = x / p.rx, ay = y / p.ry, az = z / p.rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    const bx = ax / p.rx, by = ay / p.ry, bz = az / p.rz, k1 = Math.sqrt(bx * bx + by * by + bz * bz);
    return k1 < 1e-6 ? -Math.min(p.rx, p.ry, p.rz) : k0 * (k0 - 1) / k1;
  }
  const { a, b, flat } = p, dx = b[0] - a[0], dy = b[1] - a[1], dz = (b[2] - a[2]) / flat;
  x -= a[0]; y -= a[1]; z = (z - a[2]) / flat;
  let t = (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  x -= dx * t; y -= dy * t; z -= dz * t;
  return (Math.sqrt(x * x + y * y + z * z) - (p.r1 + (p.r2 - p.r1) * t)) * Math.min(1, flat);
}
// 덩이 묶음 → 거리 함수. floor: 바닥(y=floor)에 눌린 듯 납작하게. lump: 손맛 울퉁불퉁
export function field(prims, { floor = null, lump = 0.006, freq = 7 } = {}) {
  return (x, y, z) => {
    let d = 1e9;
    for (const p of prims) { const e = dist(p, x, y, z), k = p.k; if (d > 1e8) { d = e; continue; } const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    if (lump) d += noise(x * freq, y * freq, z * freq) * lump;
    if (floor !== null) { const e = floor - y, k = 0.06, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; }
    return d;
  };
}
function colorAt(prims, paints, x, y, z) {
  let d = 1e9, c = null;
  for (const p of prims) { const e = dist(p, x, y, z); if (!c) { d = e; c = p.col; continue; } const k = Math.min(p.k, 0.035), h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - e) / k)); c = mixc(c, p.col, h); d = Math.min(d, e); }
  for (const p of paints) { const a = (x - p.x) / p.rx, b = (y - p.y) / p.ry, e = (z - p.z) / p.rz, l = Math.sqrt(a * a + b * b + e * e); const t = Math.max(0, Math.min(1, (1 - l) / p.soft)); if (t > 0) c = mixc(c, p.col, t * t * (3 - 2 * t)); }
  return c;
}
// 거리장 → 그물(표면 그물법). cell 은 한 칸 크기. occ(전체 모양)로 틈새 그늘을 구워 꼭짓점 색에 넣는다.
export function mesh(prims, { paints = [], cell = 0.035, f = null, occ = null, ao = 1, scale = 1, inset = 0 } = {}) {
  f = f || field(prims);
  if (inset) { const g = f; f = (x, y, z) => g(x, y, z) + inset; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) {
    const R = p.t === 0 ? Math.max(p.rx, p.ry, p.rz) : 0;
    for (let i = 0; i < 3; i++) {
      const v = p.t === 0 ? [[p.x, p.y, p.z][i] - (p.m ? R : [p.rx, p.ry, p.rz][i]), [p.x, p.y, p.z][i] + (p.m ? R : [p.rx, p.ry, p.rz][i])] : [Math.min(p.a[i] - p.r1, p.b[i] - p.r2), Math.max(p.a[i] + p.r1, p.b[i] + p.r2)];
      lo[i] = Math.min(lo[i], v[0]); hi[i] = Math.max(hi[i], v[1]);
    }
  }
  const pad = cell * 1.6 + 0.02, N = [0, 0, 0];
  for (let i = 0; i < 3; i++) { lo[i] -= pad; hi[i] += pad; N[i] = Math.ceil((hi[i] - lo[i]) / cell) + 1; }
  const [nx, ny, nz] = N, g = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[I(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], e = cell * 0.4;
  const co = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const ED = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const b = I(i, j, k); let m = 0; for (let q = 0; q < 8; q++) if (g[b + co[q]] < 0) m |= 1 << q;
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [p, q] of ED) { const A = g[b + co[p]], B = g[b + co[q]]; if ((A < 0) === (B < 0)) continue; const t = A / (A - B); sx += (p & 1) + ((q & 1) - (p & 1)) * t; sy += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; sz += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; }
    let x = lo[0] + (i + sx / n) * cell, y = lo[1] + (j + sy / n) * cell, z = lo[2] + (k + sz / n) * cell;
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    const d = f(x, y, z); x -= gx * d * 0.8; y -= gy * d * 0.8; z -= gz * d * 0.8;   // 겉면에 딱 붙이기
    id[b] = pos.length / 3; pos.push(x * scale, y * scale, z * scale); nor.push(gx, gy, gz);
    let c = colorAt(prims, paints, x, y, z);
    if (ao) { const F = occ || f; let o = 0; for (const h of [0.035, 0.08, 0.16]) { const v = Math.min(F(x + gx * h, y + gy * h, z + gz * h), y + gy * h + 0.01); o += Math.max(0, 1 - v / h) / 3; } const s = 1 - Math.min(0.72, o * 0.85 * ao); c = [c[0] * s, c[1] * s * (0.96 + s * 0.04), c[2] * s * (0.94 + s * 0.06)]; }
    col.push(c[0], c[1], c[2]);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const b = I(i, j, k), s = g[b] < 0;
    if (s !== g[b + 1] < 0) quad(id[b - nx - nx * ny], id[b - nx * ny], id[b], id[b - nx], !s);
    if (s !== g[b + nx] < 0) quad(id[b - 1 - nx * ny], id[b - 1], id[b], id[b - nx * ny], !s);
    if (s !== g[b + nx * ny] < 0) quad(id[b - 1 - nx], id[b - nx], id[b], id[b - 1], !s);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx);
  return G;
}

// ── 보따리: 여러 조각을 한 그물로 합치기(그리기 횟수 줄이기). aX = (움직이는 부위, 반들거림)
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.x = []; this.i = []; }
  // o: { m: Matrix4, col: hex|[r,g,b], shade: (x,y,z)=>배, part, gloss, uv: [배, du, dv] }
  add(g, o = {}) {
    const P0 = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color, U = g.attributes.uv, base = this.p.length / 3;
    const col = o.col !== undefined ? (Array.isArray(o.col) ? o.col : lin(o.col)) : [1, 1, 1], uv = o.uv || [1, 0, 0];
    if (o.m) _m3.getNormalMatrix(o.m);
    for (let i = 0; i < P0.count; i++) {
      _v.fromBufferAttribute(P0, i); _n.fromBufferAttribute(N, i);
      if (o.m) { _v.applyMatrix4(o.m); _n.applyMatrix3(_m3).normalize(); }
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      const s = o.shade ? o.shade(_v.x, _v.y, _v.z, i) : 1;
      this.c.push(col[0] * (Cc ? Cc.getX(i) : 1) * s, col[1] * (Cc ? Cc.getY(i) : 1) * s, col[2] * (Cc ? Cc.getZ(i) : 1) * s);
      this.u.push(U ? U.getX(i) * uv[0] + uv[1] : 0, U ? U.getY(i) * uv[0] + uv[2] : 0); this.x.push(o.part || 0, o.gloss || 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(g.index.getX(i) + base); else for (let i = 0; i < P0.count; i++) this.i.push(i + base);
    return this;
  }
  build(uv = true) {
    const G = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    G.setAttribute('position', new F(this.p, 3)); G.setAttribute('normal', new F(this.n, 3)); G.setAttribute('color', new F(this.c, 3)); G.setAttribute('aX', new F(this.x, 2));
    if (uv) G.setAttribute('uv', new F(this.u, 2));
    G.setIndex(this.i); return G;
  }
}

// ── 작은 조각들
const M4 = THREE.Matrix4, Q = THREE.Quaternion, V3 = THREE.Vector3;
export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new M4().compose(new V3(x, y, z), new Q().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));
export const ball = (() => { const m = {}; return (n = 10) => m[n] || (m[n] = new THREE.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.7)))); })();
// 막대(두 점 사이, 굵기 둘)
export function rod(a, b, r1, r2 = r1, seg = 7, rows = 1) {
  const A = new V3(...a), B = new V3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r2, r1, L, seg, rows); g.translate(0, L / 2, 0);
  g.applyMatrix4(new M4().compose(A, new Q().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize()), new V3(1, 1, 1))); return g;
}
export const tube = (pts, r, seg = 24, rad = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed), seg, r, rad, closed);
// 모서리를 굴린 덩이(돌·나무토막). seed 를 주면 손으로 깎은 듯 어긋남
export function block(w, h, d, rad, seg = 2, jit = 0, seed = 1) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, a = w / 2 - rad, b = h / 2 - rad, c = d / 2 - rad;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = n.getX(i), ny = n.getY(i);
    const uu = Math.abs(nx) > 0.5 ? z : x, vv = Math.abs(ny) > 0.5 ? z : y; u.setXY(i, uu, vv);
    if (seg === 2) { if (x === 0 && Math.abs(nx) < 0.5) x = 0; }
    const ix = Math.max(-a, Math.min(a, x)), iy = Math.max(-b, Math.min(b, y)), iz = Math.max(-c, Math.min(c, z)); let dx = x - ix, dy = y - iy, dz = z - iz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    n.setXYZ(i, dx, dy, dz); x = ix + dx * rad; y = iy + dy * rad; z = iz + dz * rad;
    if (jit) { const J = (o) => noise(x * 2.3 + seed * 3.1 + o, y * 2.3 + seed * 1.7, z * 2.3 - seed * 2.3) * jit; const jx = J(0), jy = J(17), jz = J(31); x += jx; y += jy; z += jz; }
    p.setXYZ(i, x, y, z);
  }
  return g;
}
// 위 모서리만 깎은 널빤지(18면)
export function slab(w, h, d, b = 0.03) {
  const X = w / 2, Z = d / 2, x = X - b, z = Z - b, y = h - b, p = [], u = [], q = (a, B, c, e) => { p.push(...a, ...B, ...c, ...a, ...c, ...e); for (const v of [a, B, c, a, c, e]) u.push(v[2], v[0] + v[1]); };
  q([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]);
  const R = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], S = [[-x, z], [x, z], [x, -z], [-x, -z]];
  for (let i = 0; i < 4; i++) { const a = R[i], c = R[(i + 1) % 4], e = S[i], f = S[(i + 1) % 4]; q([a[0], y, a[1]], [c[0], y, c[1]], [f[0], h, f[1]], [e[0], h, e[1]]); q([a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], y, c[1]], [a[0], y, a[1]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}
// 펠트 왕관: 두툼한 띠 + 둥근 뾰족이. y=0 이 아래쪽
export function crown(r, h, n = 5, th = 0.16, seg = 40) {
  const p = [], ix = [], rows = [[1 - th, 0], [1, 0], [1.06, 0.45], [1.1, 1], [1.1 - th, 1], [1 - th, 0.45]];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, z = 0.5 + 0.5 * Math.cos(a * n), top = 0.55 + 0.45 * Math.pow(z, 1.3); for (const [R, y] of rows) p.push(Math.cos(a) * r * R, (y === 1 ? top : y) * h, Math.sin(a) * r * R); }
  const m = rows.length; for (let i = 0; i < seg; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// 두께 있는 납작 조각(별·잎·깃발): 윤곽 점들 [x,y]
export function plate(pts, th = 0.03, puff = 0.02) {
  const n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n, p = [], ix = [];
  p.push(cx, cy, th / 2 + puff, cx, cy, -th / 2 - puff);
  for (const [x, y] of pts) p.push(cx + (x - cx) * 0.86, cy + (y - cy) * 0.86, th / 2 + puff * 0.4, x, y, 0, cx + (x - cx) * 0.86, cy + (y - cy) * 0.86, -th / 2 - puff * 0.4);
  for (let i = 0; i < n; i++) { const a = 2 + i * 3, b = 2 + (i + 1) % n * 3; ix.push(0, a, b, a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2, 1, b + 2, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const star = (r, inn = 0.5, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / n, R = i % 2 ? r * inn : r; return [Math.cos(a) * R, Math.sin(a) * R]; });
export const leaf = (w, h, n = 7) => { const L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, x = Math.sin(Math.pow(t, 0.75) * Math.PI) * w * (1 - t * 0.15); R.push([x, t * h]); if (i > 0 && i < n) L.unshift([-x, t * h]); } return R.concat(L); };

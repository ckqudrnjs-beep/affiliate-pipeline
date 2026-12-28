/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 모양을 만드는 연장(색 덩어리·무늬 덩어리·둥근 상자·도형 묶음). 시장(world.js)·맵 열 곳(themes.js)·길 위 물건(stuff.js)이 함께 쓴다.
import * as THREE from '/duel-app/vendor/three.module.js';
import { LAY, SIZE } from './look.js';
import { crown } from './art/folk.js';

export const C = h => new THREE.Color(h);
export const M = () => new THREE.Matrix4();
export const compose = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => M().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// 도형을 색과 함께 한 덩어리로 모은다(그리기 호출 줄이기)
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; }
  add(g, color, m, uv) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index, base = this.v, a = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    const own = g.attributes.color, col = color && !color.isColor ? C(color) : color;
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z);
      if (own && !col) this.c.push(own.getX(i), own.getY(i), own.getZ(i)); else if (own) this.c.push(own.getX(i) * col.r, own.getY(i) * col.g, own.getZ(i) * col.b); else this.c.push(col.r, col.g, col.b);
      if (uv && U) this.u.push(uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)); else this.u.push(0, 0);
    }
    const flip = m.determinant() < 0;
    if (idx) for (let i = 0; i < idx.count; i += 3) { const x = idx.getX(i) + base, y = idx.getX(i + 1) + base, z = idx.getX(i + 2) + base; flip ? this.i.push(x, z, y) : this.i.push(x, y, z); }
    else for (let i = 0; i < P.count; i += 3) flip ? this.i.push(base + i, base + i + 2, base + i + 1) : this.i.push(base + i, base + i + 1, base + i + 2);
    this.v += P.count; return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 8), tube: new THREE.CylinderGeometry(1, 1, 1, 14),
  taper: new THREE.CylinderGeometry(.74, 1, 1, 12), pot: new THREE.CylinderGeometry(1, .76, 1, 12), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1), sph: new THREE.SphereGeometry(1, 14, 10), ball: new THREE.SphereGeometry(1, 9, 6), cap: new THREE.SphereGeometry(1, 9, 4, 0, 6.2832, 0, 1.5708), half: new THREE.SphereGeometry(1, 14, 7, 0, 6.2832, 0, 1.5708),
};
// 여러 단추처럼 쓰는 도구: 한 기준점 위에 상대 자리로 올린다
export function on(B, base) {
  const t = M(); const put = (g, c, m, uv) => { t.multiplyMatrices(base, m); B.add(g, c, t, uv); };
  return {
    box: (c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => put(G.box, c, compose(x, y, z, ry, w, h, d, rx, rz)),
    cyl: (c, x, y, z, r, h, rx = 0, rz = 0, ry = 0) => put(G.cyl, c, compose(x, y, z, ry, r, h, r, rx, rz)),
    put: (g, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => put(g, c, compose(x, y, z, ry, sx, sy, sz, rx, rz)),
    sign: (uv, x, y, z, w, h, ry = 0, rx = 0) => put(G.plane, '#ffffff', compose(x, y, z, ry, w, h, 1, rx), uv),
  };
}

// ---------- 겉면 무늬까지 가진 덩어리 ----------
export class WB {
  constructor(cap = 4096) { this.v = 0; this.k = 0; this.grow(cap); this.ix = new Uint32Array(cap * 2); this.mt = [0, 200, 0, 0]; this.ao = null; this.sz = 1; this.pc = []; }
  grow(n) { const c = (o, T, w) => { const a = new T(n * w); if (o) a.set(o); return a; }; this.p = c(this.p, Float32Array, 3); this.n = c(this.n, Int8Array, 4); this.c = c(this.c, Uint16Array, 4); this.t = c(this.t, Float32Array, 2); this.m = c(this.m, Uint8Array, 4); this.cap = n; }
  add(g, col, L, base, uv) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array, idx = (g.index || (g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)), g.index)).array, cnt = P.length / 3, e = tmpM.multiplyMatrices(base, L).elements, b = base.elements, own = g.userData.shade;
    while (this.v + cnt > this.cap) this.grow(this.cap * 2); if (this.k + idx.length > this.ix.length) { const a = new Uint32Array(Math.max(this.ix.length * 2, this.k + idx.length)); a.set(this.ix); this.ix = a; }
    const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), ix = 1 / (sx * sx || 1), iy = 1 / (sy * sy || 1), iz = 1 / (sz * sz || 1), [ly, ro, me, gl] = this.mt, q = 1 / (SIZE[ly] * this.sz), ox = (L.elements[12] * .37 + b[12] * .13) % 1, oy = ly === LAY.brick || ly === LAY.tile || ly === LAY.shutter ? 0 : (L.elements[14] * .41 + L.elements[13] * .29) % 1; let v = this.v;
    for (let i = 0; i < cnt; i++, v++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], c = N[i * 3 + 1], d = N[i * 3 + 2]; const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      this.p[v * 3] = X; this.p[v * 3 + 1] = Y; this.p[v * 3 + 2] = Z;
      const n0 = a * ix, n1 = c * iy, n2 = d * iz; let nx = e[0] * n0 + e[4] * n1 + e[8] * n2, ny = e[1] * n0 + e[5] * n1 + e[9] * n2, nz = e[2] * n0 + e[6] * n1 + e[10] * n2; const l = 127 / (Math.hypot(nx, ny, nz) || 1); this.n[v * 4] = nx * l; this.n[v * 4 + 1] = ny * l; this.n[v * 4 + 2] = nz * l; ny *= l / 127;
      let f = 1; if (this.ao) { const dx = X - b[12], dz = Z - b[14]; f = this.ao(b[0] * dx + b[2] * dz, Y - b[13], b[8] * dx + b[10] * dz, ny); } if (own) f *= own[i];
      this.c[v * 4] = Math.min(1, col.r * f) * 65535; this.c[v * 4 + 1] = Math.min(1, col.g * f * (.97 + .03 * f)) * 65535; this.c[v * 4 + 2] = Math.min(1, col.b * f * (.93 + .07 * f)) * 65535; this.c[v * 4 + 3] = 65535;
      if (uv && U) { this.t[v * 2] = uv[0] + (uv[2] - uv[0]) * U[i * 2]; this.t[v * 2 + 1] = uv[1] + (uv[3] - uv[1]) * U[i * 2 + 1]; }
      else { const A = Math.abs(a), Bn = Math.abs(c), D = Math.abs(d); let s, t; if (g.userData.leaf) { s = x * sx + z * sz * .8; t = y * sy + z * sz * .45 - x * sx * .3; } else if (Bn > A && Bn > D) { s = x * sx + L.elements[12]; t = z * sz + L.elements[14]; } else if (A > D) { s = z * sz + L.elements[14]; t = y * sy + L.elements[13]; } else { s = x * sx + L.elements[12]; t = y * sy + L.elements[13]; } this.t[v * 2] = s * q + ox; this.t[v * 2 + 1] = t * q + oy; }
      this.m[v * 4] = ly; this.m[v * 4 + 1] = ro; this.m[v * 4 + 2] = g.userData.leaf ? 255 : me; this.m[v * 4 + 3] = gl;
    }
    if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, w = [(bb.max.x - bb.min.x) * sx, (bb.max.y - bb.min.y) * sy, (bb.max.z - bb.min.z) * sz].sort((i, j) => i - j); this.pc.push(g, this.v, w[1]); // 두 번째로 긴 변 = 멀리서 보이는 크기
    for (let i = 0; i < idx.length; i++) this.ix[this.k + i] = idx[i] + this.v; this.k += idx.length; this.v = v; return this;
  }
  // 색인 = [가까이 | 중간 | 멀리 | 그림자]. 꼭짓점은 함께 쓰고, 그릴 구간(drawRange)만 바꿔 거리별 간략 모양을 고른다
  index(lod) {
    const out = [this.ix.subarray(0, this.k)]; let at = this.k; lod.push([0, this.k]);
    for (const [lv, min] of [[1, .035], [2, .09], [1, .12]]) { const a = []; for (let i = 0; i < this.pc.length; i += 3) { const sz = this.pc[i + 2]; if (sz < min) continue; const l = coarse(this.pc[i], sz > 1.1 ? 0 : lv), v = this.pc[i + 1]; for (let j = 0; j < l.length; j++) a.push(l[j] + v); } lod.push([at, a.length]); at += a.length; out.push(a); }
    const r = new Uint32Array(at); let o = 0; for (const a of out) { r.set(a, o); o += a.length; } return r;
  }
  geo() { const g = new THREE.BufferGeometry(), v = this.v, at = (n, a, w, z) => g.setAttribute(n, new THREE.BufferAttribute(a.slice(0, v * w), w, z)); at('position', this.p, 3); at('normal', this.n, 4, true); at('color', this.c, 4, true); at('tuv', this.t, 2); at('mt', this.m, 4); g.setIndex(new THREE.BufferAttribute(this.index(g.userData.lod = []), 1)); g.setDrawRange(0, this.k); g.computeBoundingSphere(); this.pc = this.p = this.n = this.c = this.t = this.m = this.ix = null; return g; }
}
// 같은 꼭짓점에서 몇 줄만 골라 만든 성긴 면. lv 0 큰 것(조금만) · 1 중간 · 2 멀리
function coarse(g, lv) {
  const c = g.userData.co || (g.userData.co = {}); if (c[lv]) return c[lv]; const P = g.parameters, full = g.index.array, ty = g.type, cols = (n, m) => { const a = []; for (let i = 0; i <= m; i++) a.push(Math.round(i * n / m)); return a; }; let r = null;
  if (g.userData.lo) r = g.userData.lo;
  else if (ty === 'SphereGeometry') { const w = P.widthSegments, h = P.heightSegments, X = cols(w, Math.min(w, lv === 0 ? Math.ceil(w * .7) : lv === 1 ? Math.max(4, Math.ceil(w / 2)) : 4)), Y = cols(h, Math.min(h, lv === 0 ? Math.ceil(h * .7) : lv === 1 ? Math.max(2, Math.ceil(h / 2)) : P.thetaLength > 2 ? 2 : 1)); r = []; for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = Y[j] * (w + 1) + X[i + 1], b = Y[j] * (w + 1) + X[i], d = Y[j + 1] * (w + 1) + X[i + 1], e = Y[j + 1] * (w + 1) + X[i]; if (Y[j] !== 0) r.push(a, b, d); if (Y[j + 1] !== h || P.thetaLength < 3) r.push(b, e, d); } }
  else if (ty === 'CylinderGeometry' || ty === 'ConeGeometry') { const n = P.radialSegments, X = cols(n, Math.min(n, lv === 0 ? Math.ceil(n * .7) : lv === 1 ? Math.max(3, Math.ceil(n / 2)) : Math.min(4, Math.ceil(n / 2) + 1))), N = n + 1, top = ty === 'ConeGeometry' ? 0 : P.radiusTop; r = []; for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i] + N, d = X[i + 1] + N, e = X[i + 1]; if (top) r.push(a, b, e); r.push(b, d, e); }
    if (!P.openEnded) { let v = N * 2; for (const [rad, up] of [[top, 1], [ty === 'ConeGeometry' ? P.radius : P.radiusBottom, 0]]) { if (!(rad > 0)) continue; for (let i = 0; i < X.length - 1; i++) up ? r.push(v + n + X[i], v + n + X[i + 1], v) : r.push(v + n + X[i + 1], v + n + X[i], v); v += n + N; } } }
  return c[lv] = r || full;
}
export const tmpM = new THREE.Matrix4(), CC = new Map(), col = c => { if (c.isColor) return c; let v = CC.get(c); if (!v) CC.set(c, v = C(c)); return v; };
// 모서리가 둥근 상자(면 법선을 모서리까지 이어 빛이 둥글게 흐른다). 44 삼각형
const RB = new Map();
export function rbox(w, h, d, r) {
  w = Math.max(.02, Math.round(w * 50) / 50); h = Math.max(.02, Math.round(h * 50) / 50); d = Math.max(.02, Math.round(d * 50) / 50); r = Math.min(r, w * .45, h * .45, d * .45); const key = w + ',' + h + ',' + d + ',' + r.toFixed(3); let g = RB.get(key); if (g) return g;
  const p = [], n = [], u = [], ix = [], lo = [], S = [w / 2, h / 2, d / 2], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const i of [-1, 1]) for (const j of [-1, 1]) { const v = [0, 0, 0]; v[a] = s * S[a]; v[b] = i * (S[b] - r); v[c] = j * (S[c] - r); const q = [0, 0, 0]; q[a] = s; const sg = [0, 0, 0]; sg[a] = s; sg[b] = i; sg[c] = j; id[a + ':' + sg.join()] = p.length / 3; p.push(...v); n.push(...q); const uu = a === 1 ? [v[0] / w + .5, .5 - v[2] / d] : a === 0 ? [.5 - s * v[2] / d, v[1] / h + .5] : [.5 + s * v[0] / w, v[1] / h + .5]; u.push(...uu); } }
  const P = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], tri = (a, b, c) => { const A = P(a), B = P(b), D = P(c), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], x = (e[1] * f[2] - e[2] * f[1]) * (A[0] + B[0] + D[0]) + (e[2] * f[0] - e[0] * f[2]) * (A[1] + B[1] + D[1]) + (e[0] * f[1] - e[1] * f[0]) * (A[2] + B[2] + D[2]); x > 0 ? ix.push(a, b, c) : ix.push(a, c, b); }, G4 = (a, b, c, e) => { tri(a, b, c); tri(b, e, c); };
  const K = (a, s) => id[a + ':' + s.join()];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) { const f = (i, j) => { const q = [0, 0, 0]; q[a] = s; q[b] = i; q[c] = j; return K(a, q); }; G4(f(-1, -1), f(1, -1), f(-1, 1), f(1, 1)); lo.push(...ix.slice(-6)); for (const t of [-1, 1]) { const e = (ax, k) => { const q = [0, 0, 0]; q[a] = s; q[b] = t; q[c] = k; return K(ax, q); }; G4(e(a, -1), e(a, 1), e(b, -1), e(b, 1)); } } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const q = [x, y, z]; tri(K(0, q), K(1, q), K(2, q)); }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.userData.lo = lo; RB.set(key, g); return g;
}
const shadeY = (g, lo) => { const P = g.attributes.position, a = new Float32Array(P.count); g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < P.count; i++) a[i] = lo + (1 - lo) * Math.min(1, (P.getY(i) - b.min.y) / (b.max.y - b.min.y) * 1.25); g.userData.shade = a; return g; };
export const S2 = {
  dome: shadeY(new THREE.SphereGeometry(1, 7, 3, 0, 6.2832, 0, 1.75), .42), fine: shadeY(new THREE.SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.9), .45), ball: shadeY(new THREE.SphereGeometry(1, 8, 6), .55), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), pipe: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), wire: new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), cone: shadeY(new THREE.ConeGeometry(1, 1, 8), .7), bowl: new THREE.CylinderGeometry(1, .72, 1, 14), pot: new THREE.CylinderGeometry(1, 1, 1, 16), plane: new THREE.PlaneGeometry(1, 1), bulb: new THREE.SphereGeometry(1, 6, 4), shade: new THREE.CylinderGeometry(.22, 1, 1, 10, 1, true),
};
export const LOW = matchMedia('(pointer: coarse)').matches, blob = (a, b) => { const g = new THREE.SphereGeometry(1, a, b), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .09 * Math.sin(x * 6.1 + z * 4.7) + .08 * Math.sin(y * 7.3 + x * 5.1) + .05 * Math.sin(z * 11 + y * 9); P.setXYZ(i, x * k, y * k, z * k); } g.userData.leaf = true; return shadeY(g, .34); };
S2.blob = LOW ? blob(8, 6) : blob(12, 8); S2.blobB = LOW ? blob(6, 5) : blob(9, 6); export const CROWN = [1, 2, 3].map(i => crown(i, LOW)), CROWNB = LOW ? CROWN : [1, 2, 3].map(i => crown(i, true));
export const cellUV = i => { const e = .006, x = i % 2 * .5, y = i < 2 ? .5 : 0; return [x + e, y + e, x + .5 - e, y + .5 - e]; };
export function kit(B, base) {
  const K = { B, base, m(l, r = 200, me = 0, g = 0, z = 1) { B.mt = [l, r, me, g]; B.sz = z; return K; },
    put(g, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, uv) { B.add(g, col(c), compose(x, y, z, ry, sx, sy, sz, rx, rz), base, uv); return K; },
    box(c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, uv) { return K.put(G.box, c, x, y, z, w, h, d, ry, rx, rz, uv); },
    rb(c, x, y, z, w, h, d, r = .03, ry = 0, rx = 0, rz = 0, uv) { return K.put(rbox(w, h, d, r), c, x, y, z, 1, 1, 1, ry, rx, rz, uv); },
    cyl(c, x, y, z, r, h, rx = 0, rz = 0, ry = 0) { return K.put(r < .08 ? S2.pipe : S2.cyl, c, x, y, z, r, h, r, ry, rx, rz); },
    line(c, a, b, r) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); return K.put(S2.wire, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, l, r, Math.atan2(dx, dz), Math.acos(Math.max(-1, Math.min(1, dy / l)))); } };
  return K;
}
export const NEUT = 'rgb(255,255,255)';
// 한 덩어리를 바로 메시로(혼자 움직이거나 나타났다 사라지는 것). f(kit) 안에서 모양을 쌓는다
export function solo(mat, f, cast = true) { const B = new WB(1024), K = kit(B, M()); f(K); const m = new THREE.Mesh(B.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }

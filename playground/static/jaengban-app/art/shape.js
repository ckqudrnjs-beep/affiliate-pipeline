/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 그림 도구. 둥근 형상을 섞어 한 덩어리로 만드는 메셔, 뼈대에 붙는 묶음, 재질 하나로 고무·쇠·천·칠을 나누는 셰이더.
import * as THREE from '/duel-app/vendor/three.module.js';

const V3 = THREE.Vector3, hyp = Math.hypot;
export const C = h => (h && h.isColor ? h : new THREE.Color(h));

// ---------- 부드럽게 섞는 형상(거리 함수) ----------
const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const D = {
  ell: (cx, cy, cz, a, b, c) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const p = hyp(x / a, y / b, z / c), q = hyp(x / a / a, y / b / b, z / c / c); return q < 1e-6 ? -Math.min(a, b, c) : p * (p - 1) / q; },
  cap: (a, b, ra, rb = ra) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz || 1e-6; return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; let t = (x * dx + y * dy + z * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; return hyp(x - dx * t, y - dy * t, z - dz * t) - ra - (rb - ra) * t; }; },
  box: (cx, cy, cz, hx, hy, hz, r = .02) => (x, y, z) => { const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r; return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; },
  tor: (cx, cy, cz, R, r, sy = 1) => (x, y, z) => hyp(hyp(x - cx, z - cz) - R, (y - cy) / sy) - r,
  // 회전: 중심 c 를 두고 돌린 좌표에서 f 를 잰다(f 의 중심은 원점)
  rot: (f, c, rx, ry, rz) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).invert().elements; return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return f(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z); }; },
};
const field = p => (x, y, z) => { let d = 1e9; for (const f of p.f) d = smin(d, f.d(x, y, z), d > 1e8 ? 0 : f.k ?? p.k ?? .06); if (p.cut) for (const c of p.cut) d = smax(d, -c.d(x, y, z), c.k ?? .02); if (p.and) for (const c of p.and) d = smax(d, c.d(x, y, z), c.k ?? .02); return d; };
export { field };

function mesh(p) { // 겉면을 사각 그물로 뽑고, 점을 겉면 위로 끌어당긴다
  const F = field(p), h = p.cell, [x0, y0, z0] = p.box[0].map(x => x - h * 1.5), n = [0, 1, 2].map(i => Math.ceil((p.box[1][i] - p.box[0][i]) / h) + 4), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k), P = [], N = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1; val[at(i, j, k)] = e ? Math.max(1e-3, F(x0 + i * h, y0 + j * h, z0 + k * h)) : F(x0 + i * h, y0 + j * h, z0 + k * h); }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8), g = [0, 0, 0], e = h * .15;
  const grad = (x, y, z) => { g[0] = F(x + e, y, z) - F(x - e, y, z); g[1] = F(x, y + e, z) - F(x, y - e, z); g[2] = F(x, y, z + e) - F(x, y, z - e); const l = hyp(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return l / (2 * e); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = val[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, s = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
    let x = x0 + (i + sx / s) * h, y = y0 + (j + sy / s) * h, z = z0 + (k + sz / s) * h;
    for (let q = 0; q < 2; q++) { const l = grad(x, y, z), d = Math.max(-h * .5, Math.min(h * .5, F(x, y, z) / Math.max(.4, l))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } grad(x, y, z);
    id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(...g);
  }
  const quad = (a, b, c2, d, f) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; f ? I.push(a, b, c2, a, c2, d) : I.push(a, c2, b, a, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], v); }
  return { P, N, I };
}

// ---------- 재질 값: r 거칠기, m 쇠, c 칠(투명막), p 무늬(0 없음, 1 천, 2 두드린 쇠, 3 고무 알갱이, 4 소쿠리, 5 나무), s 무늬 세기, f 무늬 크기 ----------
export const MT = {
  skin: { r: .52, p: 3, s: .12, f: 3 }, cloth: { r: .86, p: 1, s: .5, f: 7.5 }, knit: { r: .9, p: 1, s: 1.1, f: 5 }, hair: { r: .46, p: 5, s: .9, f: 2.2 }, rubber: { r: .6, p: 3, s: .5, f: 2.4 }, tyre: { r: .88, p: 3, s: .8, f: 2 }, glove: { r: .3, c: .35, p: 3, s: .15, f: 3 },
  paint: { r: .42, c: 1, p: 3, s: .06, f: 3 }, plastic: { r: .4, p: 3, s: .25, f: 4 }, steel: { r: .24, m: 1, p: 3, s: .12, f: 1.5 }, iron: { r: .42, m: .8, p: 3, s: .4, f: 2 }, dark: { r: .6, m: .4, p: 3, s: .5, f: 2 }, hammered: { r: .2, m: 1, p: 2, s: 1.25, f: 1.55 }, wood: { r: .62, p: 5, s: .8, f: 1.2 }, wicker: { r: .6, p: 4, s: 2.6, f: 1 }, gloss: { r: .12 }, wet: { r: .16, c: .6 }, lamp: { r: .1, c: 1 },
};
const PMAX = 6;

export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));

export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.a = []; this.b = []; this.si = []; this.sw = []; this.v = 0; this.no = []; }
  _v(x, y, z, nx, ny, nz, col, u, v, m, px, py, uvp, ao) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); this.u.push(u, v); const pt = m.p || 0; this.a.push(m.r ?? .6, m.m ?? 0, m.c ?? 0, (uvp ? -pt : pt) / PMAX); this.b.push(px, py, 1, m.s ?? 0); this.no.push(ao ? 1 : 0); this.v++; }
  _w(w) { let l = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = 0; for (const e of l) s += e[1]; for (let i = 0; i < 4; i++) { this.si.push(l[i] ? l[i][0] : 0); this.sw.push(l[i] ? l[i][1] / s : 0); } }
  // 섞은 형상. off = 기준점, f 마다 bone. 무게는 가까운 형상일수록 크게.
  soft(p) {
    const base = this.v, g = mesh(p), o = p.off || [0, 0, 0], m = p.mat || MT.cloth, fc = typeof p.color === 'function' ? p.color : null, col = fc ? null : C(p.color), sg = p.sig ?? .035, f = m.f || 1, u = p.uv0 || [.992, .992];
    for (let i = 0; i < g.P.length; i += 3) { const x = g.P[i], y = g.P[i + 1], z = g.P[i + 2], nx = g.N[i], ny = g.N[i + 1], nz = g.N[i + 2], c = fc ? C(fc(x, y, z, nx, ny, nz)) : col, X = x + o[0], Y = y + o[1], Z = z + o[2]; this._v(X, Y, Z, nx, ny, nz, c, u[0], u[1], m, ...box2(X, Y, Z, nx, ny, nz, f), false, p.noAO);
      const w = new Map(), d = p.f.map(q => q.d(x, y, z)), mn = Math.min(...d); d.forEach((q, j) => { const b = p.f[j].b ?? p.bone ?? 0, e = Math.exp(-(q - mn) / sg); w.set(b, Math.max(w.get(b) || 0, e)); }); for (const [b, e] of w) if (e < .02) w.delete(b); this._w(w); }
    const hd = p.hide ? i => { const x = g.P[i * 3], y = g.P[i * 3 + 1], z = g.P[i * 3 + 2]; return p.hide(x, y, z) < -(p.deep ?? .02); } : null; // 다른 형상 속에 묻힌 면은 버린다
    for (let i = 0; i < g.I.length; i += 3) { if (hd && hd(g.I[i]) && hd(g.I[i + 1]) && hd(g.I[i + 2])) continue; this.i.push(g.I[i] + base, g.I[i + 1] + base, g.I[i + 2] + base); } return this;
  }
  // 보통 도형. bone = 번호 또는 (x,y,z)=>[[번호,무게],...]. o.uv=[u0,v0,u1,v1] 글씨 칸, o.pu=[가로,세로] 이면 도형 자체 uv 로 무늬를 입힌다.
  add(g, color, m, mat = MT.plastic, bone = 0, o = {}) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index, base = this.v, a = new V3(), b = new V3(), nm = new THREE.Matrix3().getNormalMatrix(m), fc = typeof color === 'function' ? color : null, col = fc ? null : C(color), f = mat.f || 1;
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const c = fc ? C(fc(a.x, a.y, a.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0)) : col; a.applyMatrix4(m); b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const uv = o.uv, pu = o.pu, q = pu ? [U.getX(i) * pu[0], U.getY(i) * pu[1]] : box2(a.x, a.y, a.z, b.x, b.y, b.z, f);
      this._v(a.x, a.y, a.z, b.x, b.y, b.z, c, uv ? uv[0] + (uv[2] - uv[0]) * U.getX(i) : .992, uv ? uv[1] + (uv[3] - uv[1]) * U.getY(i) : .992, mat, q[0], q[1], !!pu, o.noAO); this._w(typeof bone === 'function' ? new Map(bone(a.x, a.y, a.z)) : new Map([[bone, 1]])); }
    const fl = m.determinant() < 0 !== !!o.flip, n = idx ? idx.count : P.count, at = i => (idx ? idx.getX(i) : i) + base; for (let i = 0; i < n; i += 3) fl ? this.i.push(at(i), at(i + 2), at(i + 1)) : this.i.push(at(i), at(i + 1), at(i + 2)); return this;
  }
  // 구석 그늘: 겉면을 칸에 찍고 점마다 여러 방향으로 막힌 정도를 잰다
  shade(str = .85, cell = .055, reach = 1, ground = 0) {
    const p = this.p, n = this.n, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], p[i]); hi[k] = Math.max(hi[k], p[i]); } const s = lo.map((l, k) => Math.ceil((hi[k] - l) / cell) + 3), G = new Uint8Array(s[0] * s[1] * s[2]), q = (x, y, z) => { const a = Math.floor((x - lo[0]) / cell) + 1, b = Math.floor((y - lo[1]) / cell) + 1, c = Math.floor((z - lo[2]) / cell) + 1; return a < 0 || b < 0 || c < 0 || a >= s[0] || b >= s[1] || c >= s[2] ? -1 : a + s[0] * (b + s[1] * c); };
    for (let t = 0; t < this.i.length; t += 3) { const [a, b, c] = [this.i[t] * 3, this.i[t + 1] * 3, this.i[t + 2] * 3]; if (this.no[a / 3]) continue; const L = Math.max(hyp(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), hyp(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), hyp(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2])), m = Math.max(1, Math.ceil(L / cell * 1.4)); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, k = q(p[a] * w + p[b] * u + p[c] * v, p[a + 1] * w + p[b + 1] * u + p[c + 1] * v, p[a + 2] * w + p[b + 2] * u + p[c + 2] * v); if (k >= 0) G[k] = 1; } }
    const dirs = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const st = [.075, .13, .2, .29, .4].map(x => x * reach), W = [1, .85, .65, .45, .25];
    for (let i = 0; i < this.v; i++) { if (this.no[i]) continue; const x = p[i * 3] + n[i * 3] * cell * 1.35, y = p[i * 3 + 1] + n[i * 3 + 1] * cell * 1.35, z = p[i * 3 + 2] + n[i * 3 + 2] * cell * 1.35; let o = 0, tw = 0; for (const d of dirs) { const c = d[0] * n[i * 3] + d[1] * n[i * 3 + 1] + d[2] * n[i * 3 + 2]; if (c < .15) continue; tw += c; for (let k = 0; k < 5; k++) { const g = q(x + d[0] * st[k], y + d[1] * st[k], z + d[2] * st[k]); if (g >= 0 && G[g]) { o += c * W[k]; break; } } }
      let ao = 1 - str * (o / (tw || 1)); if (ground) ao *= 1 - ground * Math.max(0, 1 - y / .5) * (.4 - .6 * Math.min(0, n[i * 3 + 1])); this.b[i * 4 + 2] = Math.max(.12, ao); }
    return this;
  }
  geo(skin = true) {
    const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)), i8 = a => Int8Array.from(a, x => Math.round(Math.max(-1, Math.min(1, x)) * 127));
    F('position', this.p, 3); g.setAttribute('normal', new THREE.BufferAttribute(i8(this.n), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(this.c, x => Math.min(65535, x * 65535)), 3, true)); F('uv', this.u, 2); g.setAttribute('aX', new THREE.BufferAttribute(i8(this.a), 4, true)); F('aY', this.b, 4);
    if (skin) { g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint8Array.from(this.si), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Uint8Array.from(this.sw, x => Math.round(x * 255)), 4, true)); }
    g.setIndex(this.v > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
}
const box2 = (x, y, z, nx, ny, nz, f) => { nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz); return ny > nx && ny > nz ? [x * f, z * f] : nx > nz ? [z * f, y * f] : [x * f, y * f]; };

// ---------- 도형 ----------
export const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg);
// 모서리를 깎고 빛은 둥글게 받는 상자
export function bev(w, h, d, b = .02) {
  const P = [], N = [], U = [], I = [], H = [w / 2, h / 2, d / 2], id = {}; b = Math.min(b, ...H.map(x => x * .9));
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) for (let c = 0; c < 4; c++) { const u = (ax + 1) % 3, v = (ax + 2) % 3, su = c === 1 || c === 2 ? 1 : -1, sv = c > 1 ? 1 : -1, q = [0, 0, 0], n = [0, 0, 0], S = [0, 0, 0]; q[ax] = s * H[ax]; q[u] = su * (H[u] - b); q[v] = sv * (H[v] - b); n[ax] = s; S[ax] = s; S[u] = su; S[v] = sv; id[ax + '|' + S] = P.length / 3; P.push(...q); N.push(...n); U.push(...(ax === 0 ? [s > 0 ? .5 - q[2] / d : .5 + q[2] / d, .5 + q[1] / h] : ax === 1 ? [.5 + q[0] / w, .5 - s * q[2] / d] : [.5 + s * q[0] / w, .5 + q[1] / h])); }
  const T = (a, b2, c) => { const v = i => new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), A = v(a), n = v(b2).sub(A).cross(v(c).sub(A)); n.dot(A.add(v(b2)).add(v(c))) < 0 ? I.push(a, c, b2) : I.push(a, b2, c); };
  for (let i = 0; i < 24; i += 4) { T(i, i + 1, i + 2); T(i, i + 2, i + 3); }
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const su of [-1, 1]) for (const sv of [-1, 1]) { const S0 = [0, 0, 0], S1 = [0, 0, 0]; S0[a] = -1; S1[a] = 1; S0[u] = S1[u] = su; S0[v] = S1[v] = sv; const A = id[u + '|' + S0], B = id[u + '|' + S1], C2 = id[v + '|' + S1], E = id[v + '|' + S0]; T(A, B, C2); T(A, C2, E); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const S = [x, y, z]; T(id['0|' + S], id['1|' + S], id['2|' + S]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
export const curve = (pts, closed = false, t = .5) => new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed, 'catmullrom', t);
export function pipe(pts, r, seg = 16, rad = 7, closed = false, t = .5) { return new THREE.TubeGeometry(curve(pts, closed, t), seg, r, rad, closed); }
// 겉면 F 를 따라 붙는 띠(끈·리본). 점을 겉면으로 끌어다 붙인다.
export function strap(F, pts, w, th = .012, seg = 14, lift = .004, closed = false) {
  const cv = curve(pts, closed), P = [], N = [], U = [], I = [], e = .004, G = p => new V3(F(p.x + e, p.y, p.z) - F(p.x - e, p.y, p.z), F(p.x, p.y + e, p.z) - F(p.x, p.y - e, p.z), F(p.x, p.y, p.z + e) - F(p.x, p.y, p.z - e)).normalize(), snap = p => { for (let k = 0; k < 4; k++) p.addScaledVector(G(p), -F(p.x, p.y, p.z) * .9); return p; };
  const row = []; for (let i = 0; i <= seg; i++) { const t = i / seg, c = cv.getPoint(t), tn = cv.getTangent(t); snap(c); const n = G(c), s = new V3().crossVectors(tn, n).normalize(), r = []; for (const [a, o, sd] of [[-1, 0, -1], [-.8, 1, 0], [0, 1.15, 0], [.8, 1, 0], [1, 0, 1]]) { const q = snap(c.clone().addScaledVector(s, a * w / 2)), m = G(q); q.addScaledVector(m, lift + th * o); const nn = m.clone().addScaledVector(s, sd * 1.2).normalize(); r.push(P.length / 3); P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); U.push(.5 + a * .5, t); } row.push(r); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const a = row[i][j], b = row[i][j + 1], c = row[i + 1][j + 1], d = row[i + 1][j]; I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const A = new V3(...P.slice(0, 3)), B = new V3(...P.slice(3, 6)), Q = new V3(P[18], P[19], P[20]), nn = B.clone().sub(A).cross(Q.sub(A)); if (nn.dot(new V3(N[3], N[4], N[5])) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); return g;
}
// 늘어진 천 띠(머리띠 끝·앞치마 끈): 두께 있는 휘는 판
export function cloth(pts, w0, w1, th = .014, seg = 8, side = [1, 0, 0]) {
  const cv = curve(pts), P = [], N = [], U = [], I = [], S0 = new V3(...side); for (let i = 0; i <= seg; i++) { const t = i / seg, c = cv.getPoint(t), tn = cv.getTangent(t), n = new V3().crossVectors(S0, tn).normalize(), s = new V3().crossVectors(tn, n).normalize(), w = (w0 + (w1 - w0) * t) / 2; for (const [a, o, na, no] of [[1, 0, 1, 0], [.8, 1, .3, 1], [-.8, 1, -.3, 1], [-1, 0, -1, 0], [-.8, -1, -.3, -1], [.8, -1, .3, -1]]) { const q = c.clone().addScaledVector(s, a * w).addScaledVector(n, o * th / 2), m = s.clone().multiplyScalar(na).addScaledVector(n, no).normalize(); P.push(q.x, q.y, q.z); N.push(m.x, m.y, m.z); U.push(.5 + a * .5, t); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; I.push(a, b, b + 6, a, b + 6, a + 6); } const e = seg * 6; I.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 3, e + 4, e, e + 4, e + 5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const v = i => new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), q = v(1).sub(v(0)).cross(v(7).sub(v(0))); if (q.dot(new V3(N[3], N[4], N[5])) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); return g;
}

// ---------- 무늬 한 장: 빨강=천 올, 초록=두드린 자국, 파랑=고무 알갱이, 투명칸=소쿠리 짜임 ----------
const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
export function vnoise(x, y, w, s = 0) { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(((xi + i) % w + w) % w, ((yi + j) % w + w) % w, s); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }
let PT = null; export function patterns(N = 256) {
  if (PT) return PT;
  const d = new Uint8Array(N * N * 4), pts = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) pts.push([(i + .5 + (hash(i, j, 1) - .5) * .7) / 6, (j + .5 + (hash(i, j, 2) - .5) * .7) / 6, .75 + hash(i, j, 3) * .5]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, k = (y * N + x) * 4;
    const a = Math.abs(Math.sin(u * Math.PI * 32)), b = Math.abs(Math.sin(v * Math.PI * 32)), ov = (Math.floor(u * 32) + Math.floor(v * 32)) % 2; d[k] = 255 * (ov ? a * .75 + b * .25 : b * .75 + a * .25);
    let m = 9; for (const p of pts) { let dx = Math.abs(u - p[0]), dy = Math.abs(v - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); m = Math.min(m, hyp(dx, dy) * 6 / p[2]); } m = Math.min(1, m); d[k + 1] = 255 * m * m * (3 - 2 * m);
    d[k + 2] = 255 * (vnoise(u * 16, v * 16, 16, 4) * .14 + vnoise(u * 64, v * 64, 64, 5) * .56 + hash(x, y, 6) * .3);
    const R = 4, uu = u * R * 2, vv = v * R * 2, cx = Math.floor(uu), cy = Math.floor(vv), fu = uu - cx, fv = vv - cy, over = (cx + cy) % 2, st = q => Math.pow(Math.max(0, Math.sin(q * Math.PI)), .5); d[k + 3] = 255 * (over ? st(fu) * (.55 + .45 * Math.sin(fv * Math.PI)) : st(fv) * (.55 + .45 * Math.sin(fu * Math.PI))) * (.86 + .14 * Math.sin((over ? fu : fv) * 18.8)); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (PT = t);
}

// ---------- 재질 하나 ----------
export function uber(env, map, pat, o = {}) {
  const M = o.low ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial, m = new M({ vertexColors: true, map, envMap: env, envMapIntensity: o.env ?? .8, roughness: 1, metalness: 1 }); if (!o.low) { m.clearcoat = 1; m.clearcoatRoughness = .08; }
  m.userData.u = { pat: { value: pat }, slosh: { value: 0 }, glow: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aX;attribute vec4 aY;varying vec4 vX;varying vec4 vY;' + (o.soup ? 'attribute float aS;uniform float slosh;varying float vS;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvX=aX;vY=aY;' + (o.soup ? 'vS=aS;\n#ifdef USE_INSTANCING\nif(aS>0.){vec3 up=normalize(vec3(instanceMatrix[0].y,instanceMatrix[1].y,instanceMatrix[2].y));float uy=max(.45,abs(up.y));vec2 g=clamp(-up.xz/uy,-.5,.5);float a=length(g),ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;float hh=dot(position.xz,g)+a*.05*sin(slosh*17.+position.x*21.+ph)*sin(slosh*13.+position.z*19.);transformed.y+=hh*aS;}\n#endif\n' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vX;varying vec4 vY;uniform sampler2D pat;uniform float glow;' + (o.soup ? 'varying float vS;' : '') + '\nfloat pk(vec4 t,float k){return k<1.5?t.r:k<2.5?t.g:k<3.5?t.b:t.a;}\nvec2 puv(vec2 p,float k){return k>4.5?vec2(p.x*2.2,p.y*.22):p;}\nfloat ph;')
      .replace('#include <roughnessmap_fragment>', 'float pt=floor(abs(vX.w)*6.+.5);float kk=pt>4.5?3.:pt;vec2 q0=puv(vY.xy,pt);ph=pt>.5?pk(texture2D(pat,q0),kk):.5;float roughnessFactor=clamp(vX.x+(ph-.5)*.18*vY.w,.04,1.);diffuseColor.rgb*=mix(1.,.72+.5*ph,clamp(vY.w*(pt>4.5?1.:pt>3.5?.9:pt>2.5?.3:pt>1.5?.04:.45),0.,1.));diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.55,.56)+.45*vY.z,.75);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=max(0.,vX.y);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(pt>.5){vec2 dx=dFdx(q0),dy=dFdy(q0);float w=1.-smoothstep(.02,.12,max(length(dx),length(dy)));if(w>0.){float e=1./256.;float h0=ph,hx=pk(textureGrad(pat,q0+vec2(e,0.),dx,dy),kk)-h0,hy=pk(textureGrad(pat,q0+vec2(0.,e),dx,dy),kk)-h0;vec3 vp=-vViewPosition,sx=dFdx(vp),sy=dFdy(vp);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1)*faceDirection;vec2 dH=vec2(hx*dx.x+hy*dx.y,hx*dy.x+hy*dy.y)*256.;vec3 gr=sign(det)*(dH.x*R1+dH.y*R2);normal=normalize(abs(det)*normal-gr*vY.w*w*.013);}}')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=max(0.,vX.z);\n#endif')
      .replace('#include <aomap_fragment>', 'float ao=vY.z;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=clamp(ao*ao*1.1,0.,1.);reflectedLight.directSpecular*=mix(.35,1.,ao);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=ao*ao;\n#endif');
  };
  m.customProgramCacheKey = () => 'jbu' + (o.low ? 1 : 0) + (o.soup ? 1 : 0); return m;
}
// 겉면 F 에 덮는 천 조각(앞치마·주머니): fn(u,v) 가 겨눈 점을 겉면으로 끌어다 붙이고 가장자리에 두께를 준다
export function patch(F, fn, nu, nv, lift = .02, out = null) {
  const P = [], N = [], U = [], I = [], e = .004, G = p => new V3(F(p.x + e, p.y, p.z) - F(p.x - e, p.y, p.z), F(p.x, p.y + e, p.z) - F(p.x, p.y - e, p.z), F(p.x, p.y, p.z + e) - F(p.x, p.y, p.z - e)).normalize();
  const W = nu + 3; for (let j = -1; j <= nv + 1; j++) for (let i = -1; i <= nu + 1; i++) { const u = Math.min(1, Math.max(0, i / nu)), v = Math.min(1, Math.max(0, j / nv)), c = new V3(...fn(u, v)); for (let k = 0; k < 5; k++) c.addScaledVector(G(c), -F(c.x, c.y, c.z) * .9); const n = G(c), ed = i < 0 || j < 0 || i > nu || j > nv, o = out ? out(u, v) : 0; c.addScaledVector(n, ed ? -.004 : lift + o); P.push(c.x, c.y, c.z); N.push(n.x, n.y, n.z); U.push(u, v); }
  for (let j = 0; j < nv + 2; j++) for (let i = 0; i < nu + 2; i++) { const a = j * W + i; I.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const v = i => new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), k = W + 1 + (nu >> 1) + W * (nv >> 1), q = v(k + 1).sub(v(k)).cross(v(k + W + 1).sub(v(k))); if (q.dot(new V3(N[k * 3], N[k * 3 + 1], N[k * 3 + 2])) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); return g;
}
// 바퀴 위 흙받기: 안쪽 반지름 r, 너비 w, 각도 a0~a1(위 = 90도)
export function fender(r, w, a0, a1, seg = 9, th = .022) {
  const P = [], I = [], S = [[-.5, -.035], [-.46, .0], [0, .018], [.46, 0], [.5, -.035], [.44, -th - .008], [-.44, -th - .008]], n = S.length; for (let i = 0; i <= seg; i++) { const a = (a0 + (a1 - a0) * i / seg) * Math.PI / 180; for (const [x, o] of S) P.push(x * w, Math.sin(a) * (r + o), Math.cos(a) * (r + o)); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b + n, b, a, a + n, b + n); } for (const [o, f] of [[0, 1], [seg * n, 0]]) for (let j = 1; j < n - 1; j++) f ? I.push(o, o + j, o + j + 1) : I.push(o, o + j + 1, o + j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function coil(r, h, turns, wire, seg = 8, rad = 4) { const p = []; for (let i = 0; i <= turns * seg; i++) { const a = i / seg * Math.PI * 2; p.push(new V3(Math.cos(a) * r, i / (turns * seg) * h, Math.sin(a) * r)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), turns * seg, wire, rad, false); }
export function rope(R, r, tw = 9, seg = 34, rad = 7, amp = .16) { const g = new THREE.TorusGeometry(R, r, rad, seg), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(y, x), b = Math.atan2(z, hyp(x, y) - R), k = 1 + amp * Math.sin(tw * a + b * 2), c = R + (hyp(x, y) - R) * k; P.setXYZ(i, Math.cos(a) * c, z * k, -Math.sin(a) * c); } g.computeVertexNormals(); return g; }

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
(function(){
var W2={};
/* 할머니 텃밭 - 장터 그림. 전부 코드로 찍은 픽셀(외부 그림 없음).
   Px: 픽셀 도구 / person: 사람 / Goods: 채소·소품 / 장소: 건물·좌판·바닥 / UI: 화면 틀 / market: 장면 */
(function (G) {
'use strict';
/* ───────── 1. 색: 재질마다 4~5단, 어두운 쪽은 푸르게 밝은 쪽은 노랗게 ───────── */
const hx = h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const R = (l, ...c) => ({ l: hx(l), c: c.map(hx) });          // l=테두리(같은 색의 가장 어두운 톤), c=어두움→밝음
const P = {
  skin:  R('#7d3f42', '#c07862', '#e09a78', '#f5bd95', '#fdd6b0', '#ffe9cb'),
  tan:   R('#643234', '#99573f', '#bd7a55', '#dba072', '#eebd8d', '#f9d7ab'),
  black: R('#1c1729', '#2a2338', '#3a314b', '#514463', '#75648a'),
  silver:R('#6d667a', '#9a9db8', '#ccd2e0', '#dbe8f4', '#ffffff'),
  brown: R('#34191f', '#4f2a2b', '#723f33', '#985b42', '#c08258'),
  red:   R('#571a2e', '#8f2638', '#bd343b', '#df5043', '#f27e5a', '#ffab7d'),
  green: R('#153a38', '#1f5742', '#2f7a49', '#4c9d52', '#7fc161', '#b9de80'),
  leaf:  R('#12383a', '#1a5443', '#277347', '#3f964c', '#6cb953', '#a9d868'),
  lime:  R('#2a5230', '#447a38', '#69a340', '#96c750', '#c5e271', '#e9f5a8'),
  navy:  R('#191d3d', '#252f5a', '#34467f', '#4866a4', '#6c90c5'),
  purple:R('#371c49', '#582d6d', '#7d448f', '#a765ae', '#cf94cb'),
  cream: R('#7b6153', '#b89a82', '#dcc4a4', '#f3e4c6', '#fff7e2'),
  must:  R('#6d3b1e', '#a96722', '#d89833', '#f3c24f', '#ffe486'),
  coral: R('#6e2740', '#a93f50', '#d9625c', '#f28b74', '#ffb99a'),
  sky:   R('#25426b', '#38689a', '#4f93c0', '#7dbcd9', '#b5e0ea'),
  wood:  R('#3d2027', '#5c3330', '#7f4b38', '#a56a45', '#c78d5a', '#e3b57b'),
  straw: R('#5f3d26', '#8f6233', '#b98a45', '#dbb363', '#f3d88f'),
  snow:  R('#7488ba', '#93a9d3', '#b9cce8', '#dbe8f4', '#f3f8fb', '#ffffff'),
  tile:  R('#23263f', '#333955', '#474f6e', '#626c8b', '#8791ab'),
  stone: R('#4c465c', '#6d667a', '#8d8592', '#aaa2a8', '#c7bfbd', '#dfd8cf'),
  white: R('#6a6b8c', '#a5aac4', '#ccd2e0', '#ecf0f3', '#ffffff'),
  iron:  R('#1a1a2b', '#292a40', '#3b3e57', '#565b77', '#8088a2'),
  pink:  R('#8a3a63', '#c9618a', '#ee92ac', '#ffc3cf', '#ffe6e6'),
  clay:  R('#3a1c22', '#5b2d2c', '#83443a', '#a96450', '#d0927a'),
  soil:  R('#3a2433', '#5a3a3c', '#7b5247', '#9a6c52', '#bb8d66', '#d6ae84'),
  mud:   R('#2a1c33', '#3f2a38', '#583b41', '#70504b', '#8d6a5a', '#b39a92'),
  grass: R('#2a5230', '#4c8a4a', '#74ad50', '#9ac75c', '#c0de74', '#e0f09c'),
  dry:   R('#7a6a4a', '#a08c5c', '#bfab74', '#d3c28c', '#e4d7a6', '#f2eac4'),
  wilt:  R('#5a4a2a', '#8a7a3c', '#b0a04c', '#cdbd68', '#e2d68c', '#f2eab4'),
  pave:  R('#7d6a76', '#93808a', '#ab9a9b', '#c0b0aa', '#d3c5b8', '#e6dac8'),
  earth: R('#7d6a76', '#a3877c', '#bca18e', '#d0b8a0', '#dfcbb2', '#efe0c8'),
};
const C = {}; for (const [k, v] of Object.entries({ ink: '#2b1b2c', eye: '#2a1a30', gold: '#ffd75e', paper: '#f8ecd2', paper2: '#eddab6', paper3: '#d9bd91', redink: '#a83440', warm: '#ffcf7a', warm2: '#ffe9a8' })) C[k] = hx(v);
/* 한 장의 색판: 위 색들을 가까운 것끼리 합쳐 PAL_N 색으로 줄이고, 굽는 모든 그림을 여기에 맞춘다 */
const PAL_N = 64, un = c => [c & 255, c >> 8 & 255, c >> 16 & 255];
const lab = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, [r, g, b] = un(c).map(f), l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .6300 * b); return [.2105 * l + .7936 * m - .0041 * s, (1.978 * l - 2.4286 * m + .4506 * s) * 1.25, (.0259 * l + .7828 * m - .8087 * s) * 1.25]; };
const PAL = (() => { let a = []; for (const r of Object.values(P)) for (const c of [r.l, ...r.c]) a.push({ c, n: [P.earth, P.skin, P.soil, P.grass, P.dry].includes(r) ? 6 : 1, v: lab(c) }); for (const c of Object.values(C)) a.push({ c, n: 1, v: lab(c) });
  while (a.length > PAL_N) { let b = 1e9, I = 0, J = 1; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i].v, q = a[j].v, d = ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) * Math.sqrt(Math.min(a[i].n, a[j].n)); if (d < b) { b = d; I = i; J = j; } } const p = a[I], q = a[J]; a.splice(J, 1); a[I] = { c: p.n >= q.n ? p.c : q.c, v: p.n >= q.n ? p.v : q.v, n: p.n + q.n }; } return a; })();
/* 5일장용으로 더한 색(색판을 줄인 뒤에 얹어 다른 그림의 색은 그대로) */
const P2 = { yard: R('#4a2b42', '#6d4448', '#8f5b4b', '#a97353', '#bf8b5e', '#d8ac78'), ridge: R('#4f7480', '#5f8588', '#769b96', '#94b3a8'), air: R('#7dbcd9', '#b5e0ea'), sweet: R('#4a1a33', '#7a2a4a', '#a13f5c', '#c4637a') };
/* 바깥 재료색: 밭과 같은 값 */
const P3 = { turf: R('#1b4231', '#235c2c', '#377c26', '#5c9e28', '#8fbd36', '#c3d856'), hay: R('#553419', '#7a5226', '#a37431', '#c79a44', '#e0bd64', '#f0d991'), loam: R('#2c1420', '#472530', '#643632', '#854d38', '#a9693f', '#c79868'), path: R('#6a4434', '#946548', '#b78457', '#d0a26c', '#e3bd88', '#f2d9ab'),
  water: R('#173a63', '#205a94', '#2f7dba', '#4fa3d4', '#8dcfe9', '#d5f2f5'), air2: R('#4d90c8', '#6fb4e2', '#93cdee', '#bfe4f3', '#e6f5f3'), peak: R('#6d9bbd', '#7fabc9', '#94bdd5', '#c9e0ea'), pineh: R('#24564f', '#2f6a5c', '#3d7c67', '#55957a'), wood2: R('#1f4a35', '#2c6a3c', '#478a40', '#74a94a', '#a5c65b'), bare: R('#4d3b45', '#66505a', '#806a6c', '#9c877f', '#b9a792'), deep: R('#0f2430', '#14323a', '#1b463f', '#275c45', '#3b7849') };
Object.assign(P, P3); for (const r of Object.values(P3)) for (const c of [r.l, ...r.c]) PAL.push({ c, n: 1, v: lab(c) });
for (const r of Object.values(P2)) for (const c of [r.l, ...r.c]) PAL.push({ c, n: 1, v: lab(c) });
/* 두 화면(밭·장터)이 함께 쓰는 색 규칙. full/art.js 와 market/art.js 에 똑같이 들어 있다: 한쪽만 고치지 말 것.
   바탕 재료(흙·돌·나무·기와·눈·초록)는 밭의 차분한 값, 그 가장 어두운 칸만 장터의 짙은 값. 길·마당은 장터 값. 나머지 천·물건은 채도 1.25배.
   P3(turf·loam·path·water…)와 soil·mud·grass 는 밭 값 그대로. 빛 전용 색 F.LIT 는 여기에 섞지 않는다 */
const TONE = (() => { const pk = q => (0xff000000 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0, all = r => (r ? [r.l, ...r.c] : []), lum = v => .3 * v[0] + .59 * v[1] + .11 * v[2], cl = c => Math.max(0, Math.min(255, c)), press = (c, k) => Math.round(c * (1 - k + k * c / 255));
  const field = c => { const v = un(c), m = lum(v); return Math.max(...v) - Math.min(...v) > 62 ? v.map(k => Math.round(cl(m + (k - m) * 1.17))) : v; };                  // 밭 값
  const vivid = (c, k, dk, pr) => { const v = un(c), m = lum(v), q0 = m / 255, m2 = 255 * (q0 - dk * q0 * (1 - q0) * (1 - q0 * .55)); let q = v.map(x => m2 + (x - m) * k); const hi = Math.max(...q), lo = Math.min(...q); if (hi > 0 && lo < hi * .14) { const t = (hi * .14 - lo) / (hi - lo); q = q.map(x => x + (hi - x) * t * (x === hi ? 0 : 1)); } return q.map(x => press(cl(x), pr)); }, jang = c => vivid(c, 1.34, .34, .26);  // 장터 값
  const T = new Map(), put = (r, f) => all(r).forEach((c, i) => T.set(c, f(c, i))), hexs = a => a.map(h => un(hx(h)).map(x => press(x, .26)));
  for (const r of [P.earth, P.wood, P.straw, P.cream, P.clay, P.tan, P2.ridge]) put(r, un);
  for (const r of [P.brown, P.snow, P.tile, P.stone, P.green, P.black, P.iron, P.silver, P.white]) put(r, field);
  for (const r of [P.brown, P.wood, P.tile, P.stone, P.green, P.straw, P.clay]) T.set(r.l, jang(r.l));
  for (const r of [P.red, P.coral]) put(r, c => vivid(c, 1.12, .17, .13));
  put(P.skin, c => vivid(c, 1.08, 0, .06)); put(P.lime, c => { const a = field(c), b = jang(c); return a.map((x, i) => Math.round((x + b[i]) / 2)); });
  const pv = hexs(['#5e3f50', '#83605c', '#a37d68', '#bd9874', '#d2b286', '#e6cea0']), yd = hexs(['#4a2b42', '#6d4448', '#8f5b4b', '#a97353', '#bf8b5e', '#d8ac78']); put(P.pave, (c, i) => pv[i]); put(P2.yard, (c, i) => yd[i]);
  for (const r of [P.soil, P.mud, P.grass, P.dry, P.wilt, ...Object.values(P3)]) put(r, un);
  return c => pk(T.get(c) || vivid(c, 1.25, .17, .13)); })();
for (const p of PAL) p.o = TONE(p.c);
/* 바깥 그림에 입히는 낮빛: 밭 LightMap 의 낮 5~6단계와 같은 결(붉은 쪽으로 곱하고 채도를 조금 올린다. 풀·잎은 노래지지 않게 따로). wv()·cvG() 만 쓴다 */
const DAY = { m: [.97, .93, .87], g: [.82, .95, 1.06], s: 1.2, d: .2 }, lit = new Map(), sunny = o => { if (!o) return 0; let r = lit.get(o); if (r === undefined) { const v = un(o), l = .3 * v[0] + .59 * v[1] + .11 * v[2], q = l / 255, L = l * (1 - DAY.d * (1 - q) * 1.2), M = v[1] > v[0] + 6 && v[1] > v[2] ? DAY.g : DAY.m, w = v.map((c, i) => Math.max(0, Math.min(255, Math.round((L + (c - l) * DAY.s) * M[i])))); r = (0xff000000 | w[2] << 16 | w[1] << 8 | w[0]) >>> 0; lit.set(o, r); } return r; };
const sunRun = p => { const q = snapRun(p); for (let i = 0, a = 0, b = 0; i < q.length; i++) { const c = q[i]; if (c !== a) { a = c; b = sunny(c); } q[i] = b; } return q; };
const snapRun = p => { const q = new Uint32Array(p.length); for (let i = 0, a = 0, b = 0; i < p.length; i++) { const c = p[i]; if (c !== a) { a = c; b = snap(c); } q[i] = b; } return q; };
const near = new Map(), snap = c => { if (!c) return 0; let r = near.get(c); if (r === undefined) { const v = lab(c); let b = 1e9; for (const p of PAL) { const d = (p.v[0] - v[0]) ** 2 + (p.v[1] - v[1]) ** 2 + (p.v[2] - v[2]) ** 2; if (d < b) { b = d; r = p.o; } } near.set(c, r); } return r; };
/* ───────── 2. 픽셀 도구 ───────── */
const hash = (x, y = 0, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
const vn = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y); return (hash(X, Y, s) * (1 - a) + hash(X + 1, Y, s) * a) * (1 - b) + (hash(X, Y + 1, s) * (1 - a) + hash(X + 1, Y + 1, s) * a) * b; };
const fbm = (x, y, s) => vn(x, y, s) * .66 + vn(x * 2.1, y * 2.1, s + 7) * .34;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ell = (cx, cy, rx, ry) => { const f = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1; f.b = [cx - Math.abs(rx) - 1, cy - Math.abs(ry) - 1, cx + Math.abs(rx) + 1, cy + Math.abs(ry) + 1]; return f; };
const rect = (x0, y0, w, h) => { const f = (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h; f.b = [x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 1]; return f; };
const rr = (x0, y0, w, h, r) => { const f = (x, y) => { if (x < x0 || y < y0 || x > x0 + w - 1 || y > y0 + h - 1) return false; const dx = Math.max(x0 + r - x, x - (x0 + w - 1 - r), 0), dy = Math.max(y0 + r - y, y - (y0 + h - 1 - r), 0); return dx * dx + dy * dy <= r * r + .6; }; f.b = [x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 1]; return f; };
const cap = (x0, y0, x1, y1, r, r2 = r) => { const f = (x, y) => { const dx = x1 - x0, dy = y1 - y0, q = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))); const k = r + (r2 - r) * q; return (x - x0 - dx * q) ** 2 + (y - y0 - dy * q) ** 2 <= k * k; }; f.b = [Math.min(x0, x1) - Math.max(r, r2) - 1, Math.min(y0, y1) - Math.max(r, r2) - 1, Math.max(x0, x1) + Math.max(r, r2) + 1, Math.max(y0, y1) + Math.max(r, r2) + 1]; return f; };
const poly = p => { const f =  (x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9; for (const [x, y] of p) { X0 = Math.min(X0, x); X1 = Math.max(X1, x); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y); } f.b = [X0 - 1, Y0 - 1, X1 + 1, Y1 + 1]; return f; };
const rot = (cx, cy, rx, ry, a) => { const f = (() => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => { const X = (x - cx) * c + (y - cy) * s, Y = -(x - cx) * s + (y - cy) * c; return (X / rx) ** 2 + (Y / ry) ** 2 <= 1; }; })(); f.b = [cx - Math.max(rx, ry) - 1, cy - Math.max(rx, ry) - 1, cx + Math.max(rx, ry) + 1, cy + Math.max(rx, ry) + 1]; return f; };
const or = (...f) => { const u = (x, y) => { for (const g of f) if (g(x, y)) return true; return false; }; if (f.every(g => g.b)) u.b = [Math.min(...f.map(g => g.b[0])), Math.min(...f.map(g => g.b[1])), Math.max(...f.map(g => g.b[2])), Math.max(...f.map(g => g.b[3]))]; return u; };
class Px {
  constructor(w, h) { this.w = w = Math.ceil(w); this.h = h = Math.ceil(h); this.p = new Uint32Array(w * h); this.o = new Uint32Array(w * h); }
  set(x, y, c, l) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; const i = y * this.w + x; this.p[i] = c; if (l) this.o[i] = l; else if (!this.o[i]) this.o[i] = C.ink; return this; }
  get(x, y) { x |= 0; y |= 0; return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.p[y * this.w + x]; }
  dots(a, c, l) { for (const [x, y] of a) this.set(Math.round(x), Math.round(y), c, l); return this; }
  box(x, y, w, h, c, l) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, l); return this; }
  /* 덩어리 하나: 부풀린 높이에서 기울기를 뽑아 왼쪽 위 빛으로 몇 단계만 칠한다 */
  part(f, ramp, o = {}) {
    const { w, h } = this, r = o.r ?? 3, k = o.k ?? 1.5, base = o.base ?? .5, n = ramp.c.length, m = new Uint8Array(w * h); let any = 0;
    let X0 = w, Y0 = h, X1 = 0, Y1 = 0;
    const B = f.b || [0, 0, w, h], bx0 = Math.max(0, Math.floor(B[0])), by0 = Math.max(0, Math.floor(B[1])), bx1 = Math.min(w, Math.ceil(B[2]) + 1), by1 = Math.min(h, Math.ceil(B[3]) + 1);
    for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) if (f(x, y)) { m[y * w + x] = 1; any = 1; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
    if (!any) return this;
    const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x];
    if (o.line !== false) for (let y = Math.max(0, Y0 - 1); y <= Math.min(h - 1, Y1 + 1); y++) for (let x = Math.max(0, X0 - 1); x <= Math.min(w - 1, X1 + 1); x++) { const i = y * w + x; if (!m[i] && this.p[i] && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.p[i] = o.lc || ramp.l; }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { if (!m[y * w + x]) continue;
      let gx = 0, gy = 0, g = 0;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = at(x + i, y + j); gx += v * Math.sign(i); gy += v * Math.sign(j); g++; }
      const l = base + k * (gx * .55 + gy * .85) / g * .8 + (o.fn ? o.fn(x, y) : 0);
      const i = y * w + x; this.p[i] = ramp.c[Math.max(0, Math.min(n - 1, Math.floor(l * n)))]; this.o[i] = ramp.l; }
    return this;
  }
  outline(over) { const q = this.p.slice(), { w, h } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (q[i]) continue; let c = 0; if (y + 1 < h && q[i + w]) c = this.o[i + w]; else if (x + 1 < w && q[i + 1]) c = this.o[i + 1]; else if (x && q[i - 1]) c = this.o[i - 1]; else if (y && q[i - w]) c = this.o[i - w]; if (c) this.p[i] = over || c; } return this; }
  blit(s, dx, dy, flip) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const k = y * s.w + (flip ? s.w - 1 - x : x), c = s.p[k]; if (c) this.set(dx + x, dy + y, c, s.o[k]); } return this; }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x, c = f(x, y, this.p[i]); if (c !== undefined) { this.p[i] = c; if (!this.o[i]) this.o[i] = C.ink; } } return this; }
  wv() { const c = mk(this.w, this.h), g = c.getContext('2d'), d = g.createImageData(this.w, this.h); new Uint32Array(d.data.buffer).set(sunRun(this.p)); g.putImageData(d, 0, 0); return c; }
  cv() { const c = mk(this.w, this.h), g = c.getContext('2d'), d = g.createImageData(this.w, this.h); new Uint32Array(d.data.buffer).set(snapRun(this.p)); g.putImageData(d, 0, 0); return c; }
}
/* 세로로 몇 줄씩 끊어 훑기 · 끊어서 굽기 */
function* eachG(s, f) { const { w, h } = s; for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const i = y * w + x, c = f(x, y, s.p[i]); if (c !== undefined) { s.p[i] = c; if (!s.o[i]) s.o[i] = C.ink; } } yield; } return s; }
function* cvG(s) { const c = mk(s.w, s.h), g = c.getContext('2d'); for (let y = 0; y < s.h; y += 12) { const h = Math.min(12, s.h - y), d = g.createImageData(s.w, h); new Uint32Array(d.data.buffer).set(sunRun(s.p.subarray(y * s.w, (y + h) * s.w))); g.putImageData(d, 0, y); yield; } return c; }
/* 쌓인 눈의 양 0~1. market()이 굽기 전에 정하고 끝나면 1로 돌려 둔다 */
const SN = { v: 1 };
const SH = '#2f2c66';
/* 옆으로 누운 그림자: 발끝을 축으로 오른쪽 아래로 */
function castShadow(s, foot, kx = .8, ky = .24) {
  const c = mk(s.w + Math.ceil(s.h * kx) + 2, Math.ceil(s.h * ky) + 6), g = c.getContext('2d'), d = g.createImageData(c.width, c.height), q = new Uint32Array(d.data.buffer), K = hx(SH), W = c.width;
  for (let y = 0; y < Math.min(foot, s.h); y++) { const e = foot - y, Y = Math.round(e * ky) + 1; if (Y < 0 || Y >= c.height) continue; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) { const X = Math.round(x + e * kx); if (X >= 0 && X < W) q[Y * W + X] = K; } }
  g.putImageData(d, 0, 0); return c;
}
/* ───────── 3. 사람 ───────── */
const PW = 48, PH = 66, PF = 61;                               // 한 칸 크기와 발끝 높이
function person(o, f = {}) {
  const s = new Px(PW, PH), cx = 24, t = o.turn || 0, back = !!o.back, bob = f.bob || 0, leg = (o.leg ?? 9) + ((o.leg ?? 9) > 6 ? 2 : 0), tor = o.tor ?? 14, wd = o.wd ?? 7;
  const hipY = PF - leg, shY = hipY - tor + 2 + bob, lean = (o.lean || 0) * t, hc = cx + lean, hy = shY - 8, sk = P[o.skin || 'skin'];
  const walk = f.w !== undefined, ph = walk ? f.w / 6 * Math.PI * 2 : 0, up = P[o.top], lo = P[o.bottom || 'navy'], shoe = P[o.shoe || 'brown'], slv = P[o.sleeve || o.top];
  if (o.pack && t) s.part(rr(cx - t * 9 - 4, shY + 1, 9, 13, 3), P[o.pack], {});
  /* 다리 */
  const pant = o.pant || 2.6;
  for (const k of [0, 1]) { let fx, fy = PF; const sd = k ? 1 : -1;
    if (walk) { const a = ph + k * Math.PI; fx = cx + t * Math.cos(a) * 5 + (t ? 0 : sd * 3.5); fy = PF - Math.max(0, Math.sin(a)) * 3; } else fx = cx + sd * 3.6 + t * .6;
    s.part(cap(cx + (t && walk ? sd * .6 : sd * 3.2), hipY - 1, fx, fy - 3, pant, o.cuff || pant * .85), lo, { r: 2, base: k ? .52 : .36 });
    s.part(ell(fx + t * 1.2, fy - 1, 3.3, 2), shoe, { r: 1 }); }
  if (o.print) s.each((x, y, c) => { if (y > hipY - 2 && y < PF - 4 && c && lo.c.includes(c)) { const m = (x * 3 + y * 5) % 13; if (m === 0) return P[o.print].c[3]; if (m === 3) return P[o.print].c[1]; } });
  /* 팔 */
  const arm = side => { const A = side < 0 ? o.armL : o.armR, sx = cx + side * (wd - .5) + (t ? -side * 1.5 : 0) + lean * .6, sy = shY + 3; let ex, ey, ax, ay;
    if (A && !walk) [ex, ey, ax, ay] = [cx + A[0], shY + A[1], cx + A[2], shY + A[3]]; else { const sw = walk && t ? Math.cos(ph + (side < 0 ? 0 : Math.PI)) * 4 : 0; ex = sx + side * 1.5 + sw * .5; ey = sy + 5; ax = sx + side + sw + t; ay = sy + (tor < 12 ? 7 : 9.5); }
    s.part(or(cap(sx, sy, ex, ey, 2.7, 2.6), cap(ex, ey, ax + (ex - ax) * .45, ay + (ey - ay) * .45, 2.6, 2.3)), slv, { r: 2, base: side === -(t || 1) ? .55 : .5 }); s.part(ell(ax, ay, 2.1, 2.1), sk, { r: 1, base: .62 }); };
  const far = t > 0 ? 1 : -1; if (t || back) arm(far);
  /* 몸통 */
  const hem = hipY + (o.coat ?? 1), fl = o.flare ?? 1;
  const body = or(poly([[cx - wd + lean * .6, shY + 1], [cx + wd + 1 + lean * .6, shY + 1], [cx + wd + fl + 1, hem], [cx - wd - fl, hem]]), rr(cx - wd + lean * .6, shY - 1, wd * 2 + 1, 6, 3));
  s.part(body, up, { r: 4, k: 1.7, fn: o.quilt ? (x, y) => ((y - shY) % 4 === 0 ? -.2 : 0) : null });
  const mid = Math.round(cx + t * 3), inB = (x, y) => body(x, y) && y < hem;
  if (o.vest && !back) { const v = P[o.vest]; s.part((x, y) => inB(x, y) && Math.abs(x - mid) > 1.6 + Math.max(0, shY + 4 - y) * .6, v, { r: 3, k: 1.6 }); s.dots([[mid - 4, hem - 4], [mid - 5, hem - 4], [mid + 4, hem - 4], [mid + 5, hem - 4]], v.l, v.l); }
  if (o.apron && !back) { const a = P[o.apron]; s.part((x, y) => inB(x, y) && Math.abs(x - mid) < 5.5 && y > shY + 5, a, { r: 3 }); s.dots([[mid - 4, shY + 4], [mid - 4, shY + 3], [mid + 4, shY + 4], [mid + 4, shY + 3]], a.c[1]); s.box(mid - 3, shY + 10, 7, 1, a.c[1]); }
  if (o.zip && !back) for (let y = shY + 2; y < hem; y++) { s.set(mid, y, up.l); if (y % 4 === 1) s.set(mid + 1, y, C.gold); }
  if (o.flower) for (let y = shY + 1; y < hem; y++) for (let x = cx - 9; x <= cx + 9; x++) if (inB(x, y) && s.get(x, y) !== up.l) { const m = (x * 2 + y * 5 + 40) % 14; if (m === 0) s.set(x, y, P[o.flower].c[3]); else if (m === 2 || m === 12) s.set(x, y, P[o.flower].c[2]); }
  if (o.pack && back) { s.part(rr(cx - 6, shY + 1, 13, 13, 4), P[o.pack], {}); s.box(cx - 3, shY + 8, 7, 1, P[o.pack].l); }
  if (t || back) arm(-far); else { arm(-1); arm(1); }
  if (o.scarf) { const c = P[o.scarf]; s.part(rr(hc - 6, shY - 2, 13, 5, 2), c, { r: 1 }); if (!back) s.part(rr(mid - 5, shY + 1, 4, tor < 12 ? 5 : 9, 1), c, { r: 1 }); }
  /* 머리 */
  const hr = P[o.hair || 'black'], hs = o.hs || 'short', fx = hc + t * 2.4, HW = o.hw ?? 8.2, HH = o.hh ?? 7.6;
  if (hs === 'bob' || hs === 'long') s.part(or(ell(hc - t, hy, HW + 2, HH + 1.4), rr(Math.round(hc - t - HW - 1.6), hy, Math.round(HW * 2 + 4), hs === 'bob' ? 10 : 16, 4)), hr, { r: 4 }); if (hs === 'bob' && !back) for (let y = Math.round(hy + 6); y < hy + 12; y++) for (let x = Math.round(fx - 5); x <= fx + 5; x++) if (y < shY - 1) s.set(x, y, sk.c[1], sk.l); else if (hr.c.includes(s.get(x, y))) s.set(x, y, o.scarf ? P[o.scarf].c[1] : up.c[1], up.l);
  if (hs === 'tail') { const sw = Math.round(f.sway || 0); s.part(cap(hc - t * 8, hy - 3, hc - t * 12 + sw, hy + 8, 3.6, 2), hr, { r: 2 }); s.part(ell(hc - t * 8.5, hy - 3, 2, 2), P.red, { r: 1 }); }
  if (hs === 'bun') s.part(ell(hc - t * 7, hy - 6, 4, 3.8), hr, { r: 2 });
  s.part(or(ell(hc, hy, HW, HH), ell(hc + t * .8, hy + 2.5, HW - 1.2, HH - 1.9)), sk, { r: 4, k: 1.35, base: .62 });
  const cap2 = ell(hc, hy - .8, HW + 1.1, HH + 1.1);
  if (!back) {
    const ey = Math.round(hy + 1), L = Math.round(fx - (t > 0 ? 3 : 4)), Rr = Math.round(fx + (t < 0 ? 2 : 3)), eye = o.eyes || 'dot', dk = C.eye, bl = f.blink, wh = P.white.c[3];
    const E = (x, w) => { if (bl) { s.box(x, ey + 1, w, 1, dk); return; }
      if (eye === 'smile') { if (w === 1) s.dots([[x, ey], [x, ey + 1]], dk); else s.dots([[x - 1, ey + 1], [x, ey], [x + 1, ey], [x + 2, ey + 1]], dk); return; }
      s.box(x, ey - 1, w, 4, dk); s.set(x, ey - 1, wh); if (w > 1) s.set(x + 1, ey + 2, P.brown.c[2]); };
    E(L, t < 0 ? 1 : 2); E(Rr, t > 0 ? 1 : 2);
    const bc = o.brow ? P[o.brow].c[0] : hr.c[0], b = o.mood === 'worry' ? 1 : o.mood === 'firm' ? -1 : 0;
    s.dots([[L - 1, ey - 3 + b], [L, ey - 3], [L + 1, ey - 3 - b * .6]], bc); s.dots([[Rr, ey - 3 - b * .6], [Rr + 1, ey - 3], ...(t > 0 ? [] : [[Rr + 2, ey - 3 + b]])], bc);
    const nx = Math.round(fx + t); s.set(nx, ey + 2, sk.c[1]); s.set(nx + (t || 1), ey + 2, sk.c[1]);
    const my = ey + 5, mx = Math.round(fx + t * .6), md = P.red.c[0];
    ({ smile: () => s.dots([[mx - 2, my - 1], [mx - 1, my], [mx, my], [mx + 1, my], [mx + 2, my - 1]], md), open: () => { s.box(mx - 1, my - 1, 3, 1, md); s.box(mx - 1, my, 3, 1, P.coral.c[1]); }, o: () => s.box(mx, my - 1, 2, 2, md), flat: () => s.box(mx - 1, my, 3, 1, md), grin: () => { s.box(mx - 2, my - 1, 5, 1, md); s.box(mx - 1, my, 3, 1, wh); } }[o.mouth || 'smile'])();
    const bc2 = P.coral.c[2]; if (t <= 0) s.box(L - 2, ey + 3, 2, 1, bc2); if (t >= 0) s.box(Rr + 2 - (t > 0 ? 1 : 0), ey + 3, 2, 1, bc2); if (t) s.box(t > 0 ? L - 2 : Rr + 2, ey + 3, 2, 1, bc2);
    if (o.old) s.dots([[L - 1, ey + 4], [Rr + 2, ey + 4], [mx - 4, my - 1], [mx + 4, my - 1]], sk.c[1]);
    if (o.stache) { const m = P[o.stache]; s.box(mx - 2, my - 2, 5, 1, m.c[1]); s.dots([[mx - 3, my - 1], [mx + 3, my - 1]], m.c[1]); }
    if (o.glass) { const g = P.iron.c[0]; for (const X of [L - 1, Rr - (t < 0 ? 1 : 0)]) { const w = 4; s.box(X, ey - 2, w, 1, g); s.box(X, ey + 3, w, 1, g); s.box(X - 1, ey - 1, 1, 4, g); s.box(X + w, ey - 1, 1, 4, g); } }
  }
  /* 앞머리 */
  const hl = x => { const d = Math.abs(x - fx); return hy - 3.5 + (d > 5 ? (d - 5) * 3.2 : 0) + (x * 7 % 5 < 2 ? .8 : -.4); };
  if (back) s.part(or((x, y) => cap2(x, y) && y < hy + 7, hs === 'long' ? rr(Math.round(hc - HW - 1), hy, Math.round(HW * 2 + 3), 15, 4) : () => false), hr, { r: 4 });
  else if (hs === 'perm') { const cs = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i / 8 * .96); cs.push(ell(hc + Math.cos(a) * (HW - .4) - t * .6, hy - 1.6 + Math.sin(a) * (HH - .8), 3.6, 3.4)); } cs.push(ell(hc - HW - .4 - t, hy + 1.6, 2.8, 3), ell(hc + HW + .4 - t, hy + 1.6, 2.8, 3)); s.part((x, y) => cap2(x, y) && y < hy - 4, hr, { r: 2 }); for (const i of [9, 10, 0, 8, 1, 7, 2, 6, 3, 5, 4]) if (!(t > 0 && i === 10) && !(t < 0 && i === 9)) s.part(cs[i], hr, { r: 2, k: 1.9, lc: hr.l }); }
  else { s.part((x, y) => cap2(x, y) && y < hl(x), hr, { r: 4, k: 1.7 }); for (let x = Math.round(hc - 5); x < hc + 3; x++) if (x % 3) { const y = Math.round(hy - 6 + ((x - hc + 1) / 5) ** 2 * 1.3); if (y < hl(x) - 1) s.set(x, y, hr.c[3], hr.l); }
    if (hs === 'bob' || hs === 'long') for (const d of [-1, 1]) { if (d === t) continue; s.part(cap(hc + d * (HW - .2), hy - 2, hc + d * (HW + .4), hy + (hs === 'bob' ? 7 : 11), 2, 2), hr, { r: 2 }); } }
  /* 모자 */
  if (o.hat) { const k = o.hat.k, H = P[o.hat.c];
    if (k === 'cap') { s.part((x, y) => ell(hc, hy - 4, HW + 1.4, HH - .4)(x, y) && y < hy - 3, H, { r: 4, k: 1.7 }); s.part(ell(fx + t * 3, hy - 2.6, 8, 2.4), H, { r: 1, base: .42 }); s.dots([[hc, hy - 11], [hc + 1, hy - 11]], H.c[1], H.l); if (o.hat.c === 'red') { const X = Math.round(fx), Y = Math.round(hy - 7), g = P.lime; s.dots([[X, Y + 1], [X, Y + 2], [X - 1, Y], [X + 1, Y], [X - 2, Y - 1], [X + 2, Y - 1]], g.c[3], H.l); s.dots([[X - 3, Y - 1], [X + 3, Y - 1], [X - 2, Y], [X + 2, Y]], g.c[2], H.l); } }
    if (k === 'knit') { s.part((x, y) => ell(hc, hy - 3.5, HW + 1.6, HH + .6)(x, y) && y < hy - 4, H, { r: 4, k: 1.7, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part(rr(Math.round(hc - HW - 1.6), hy - 5, Math.round(HW * 2 + 4), 4, 1.5), H, { r: 1, fn: x => (x % 2 ? -.12 : .1) }); s.part(ell(hc, hy - 12.5, 3.2, 3), P[o.hat.p || 'cream'], { r: 2 }); }
    if (k === 'flat') { s.part((x, y) => ell(hc + t * 1.5, hy - 5.5, HW + 2.2, 5)(x, y) && y < hy - 3, H, { r: 3, k: 1.7, fn: (x, y) => ((x + y) % 4 === 0 ? -.14 : 0) }); s.part(ell(hc + t * 7, hy - 3, 5.5, 1.7), H, { r: 1, base: .35 }); }
    if (k === 'towel') { s.part((x, y) => cap2(x, y) && y < hy - 2.5 && y > hy - 7, H, { r: 2 }); s.part(ell(hc - (t || 1) * 9, hy - 3, 2.4, 1.8), H, { r: 1 }); }
    if (k === 'straw') { s.part(ell(hc, hy - 4, 14, 3.4), H, { r: 2, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.part((x, y) => ell(hc, hy - 6, 7.6, 6)(x, y) && y < hy - 4, H, { r: 3, fn: (x, y) => (y % 2 ? -.08 : .05) }); s.box(hc - 7, hy - 6, 15, 2, P.red.c[1]); }
    if (k === 'scarf') { s.part((x, y) => ell(hc, hy - .6, HW + 1.8, HH + 1.8)(x, y) && (y < hy - 4 || Math.abs(x - fx) > 6.4), H, { r: 3, fn: (x, y) => ((x * 3 + y * 5) % 11 === 0 ? .4 : 0) }); s.part(ell(fx, hy + 9, 3, 2), H, { r: 1 }); }
  }
  if (o.tray) { const T = P[o.tray]; s.part((x, y) => ell(hc, hy - 11, 14, 4.6)(x, y) && y > hy - 12, T, { r: 2 }); [P.leaf, P.lime, P.leaf, P.must, P.leaf].forEach((q, i) => s.part(ell(hc - 9 + i * 4.6, hy - 14 - (i % 2) * 2, 4, 3.6), q, { r: 2 })); s.part((x, y) => ell(hc, hy - 11.4, 14, 2.4)(x, y) && y > hy - 12, T, { r: 1, base: .7 }); }
  if (o.extra) o.extra(s, { cx, shY, hy, hc, hem, t });
  return s.outline();
}
const bag = (dx, dy, ramp, veg) => (s, q) => { const x = q.cx + dx, y = q.shY + dy; if (veg) { s.part(ell(x - 1, y - 1, 2.5, 4), P.leaf, { r: 1 }); s.part(ell(x + 3, y - 2, 2.2, 4), P.lime, { r: 1 }); } s.part(rr(x - 5, y, 11, 10, 2), P[ramp], { r: 2 }); s.dots([[x - 3, y - 1], [x - 2, y - 3], [x - 1, y - 4], [x, y - 4], [x + 1, y - 4], [x + 2, y - 3], [x + 3, y - 1]], P[ramp].l, P[ramp].l); };
const CAST = {
  clerk:  { hair: 'brown', hat: { k: 'cap', c: 'red' }, top: 'cream', vest: 'green', bottom: 'navy', mood: 'worry', mouth: 'o', tor: 15, armL: [-11, 8, -12, 13], armR: [12, 7, 11, 12] },
  granny: { hair: 'silver', hs: 'perm', top: 'purple', quilt: 1, sleeve: 'coral', bottom: 'navy', print: 'pink', pant: 3.4, cuff: 2.4, shoe: 'white', leg: 7, tor: 13, lean: 2, turn: 1, old: 1, mood: 'firm', mouth: 'flat', flare: 2, armR: [10, 5, 15, 2], armL: [-9, 7, -6, 11] },
  uncle:  { skin: 'tan', hair: 'black', hat: { k: 'flat', c: 'brown' }, top: 'must', coat: 3, scarf: 'navy', bottom: 'brown', shoe: 'black', wd: 8, tor: 15, turn: -1, stache: 'black', mood: 'firm', mouth: 'flat', armL: [-11, 5, -16, 1], armR: [10, 7, 7, 11] },
  lady:   { hair: 'brown', hs: 'bob', top: 'coral', coat: 5, flare: 2, scarf: 'cream', bottom: 'black', shoe: 'red', turn: -1, wd: 6, leg: 10, armL: [-8, 7, -9, 11], extra: bag(8, 11, 'cream', 1) },
  kid:    { hair: 'black', hat: { k: 'knit', c: 'must', p: 'cream' }, top: 'sky', quilt: 1, scarf: 'red', bottom: 'brown', shoe: 'red', turn: -1, leg: 5, tor: 11, wd: 6, hw: 7.8, hh: 7.2, mouth: 'open', armL: [-8, 2, -12, -2], armR: [9, 5, 7, 8] },
  fish:   { skin: 'tan', hair: 'black', hs: 'perm', top: 'navy', apron: 'coral', mouth: 'grin', eyes: 'smile', wd: 8 },
  bun:    { hair: 'black', hat: { k: 'towel', c: 'white' }, top: 'white', apron: 'sky', bottom: 'brown', wd: 8 },
  fruit:  { hair: 'silver', hat: { k: 'straw', c: 'straw' }, top: 'green', scarf: 'white', bottom: 'brown', old: 1, eyes: 'smile' },
  cook:   { hair: 'black', hs: 'bun', hat: { k: 'scarf', c: 'red' }, top: 'cream', apron: 'must', bottom: 'brown', turn: -1, eyes: 'smile', armL: [-11, 6, -14, 9] },
  student:{ hair: 'black', hs: 'tail', top: 'navy', scarf: 'coral', bottom: 'black', shoe: 'white', pack: 'must', turn: 1, wd: 6, leg: 10 },
  tray:   { skin: 'tan', hair: 'black', hs: 'perm', top: 'cream', flower: 'red', bottom: 'purple', pant: 3.4, cuff: 2.3, turn: -1, tray: 'coral', eyes: 'smile', leg: 8 },
  grandpa:{ hair: 'silver', top: 'stone', coat: 4, shoe: 'black', hat: { k: 'flat', c: 'navy' }, turn: 1, old: 1, stache: 'silver', brow: 'silver', eyes: 'smile', mouth: 'flat' },
  dad:    { skin: 'tan', hair: 'brown', glass: 1, top: 'green', coat: 2, zip: 1, bottom: 'stone', turn: -1, wd: 8, leg: 10 },
  girl:   { hair: 'brown', hs: 'tail', top: 'pink', coat: 1, bottom: 'cream', shoe: 'red', turn: 1, leg: 6, tor: 11, wd: 6, hw: 7.8, hh: 7.2, mouth: 'open', scarf: 'white' },
  shopper:{ hair: 'black', hs: 'long', top: 'sky', coat: 5, bottom: 'brown', back: 1, shoe: 'black', wd: 6 },
};
const cache = {};
function actor(name) {                                          // 숨쉬기 2, 눈 깜빡 2, 걷기 6 프레임을 미리 굽는다
  if (cache[name]) return cache[name]; const o = CAST[name], pack = s => ({ c: s.cv(), sh: castShadow(s, PF) });
  const idle = [pack(person(o)), pack(person(o, { bob: 1 }))], blink = [pack(person(o, { blink: 1 })), pack(person(o, { bob: 1, blink: 1 }))], walk = [];
  for (let i = 0; i < 6; i++) walk.push(pack(person(o, { w: i, bob: i % 3 === 1 ? -1 : 0, sway: [0, 1, 1, 0, -1, -1][i] })));
  return cache[name] = { idle, blink, walk };
}
/* ───────── 4. 채소·소품 ───────── */
const Goods = {
  spinach() { const s = new Px(30, 30); // 시금치: 넓은 둥근 잎, 분홍 뿌리, 짚끈
    [[6, 11, 4.8, 3.4, -2.5], [24, 11, 4.8, 3.4, -.64], [9.5, 7.4, 5, 3.5, -2.1], [20.5, 7.4, 5, 3.5, -1.04], [15, 6.6, 5.2, 3.7, -1.57], [10.6, 13, 5, 3.6, -2.2], [19.6, 13, 5, 3.6, -.94], [15, 13, 5.2, 3.9, -1.57]].forEach(([x, y, a, b, r], i) => { s.part(cap(x, y, 15, 22, 1, 1), P.lime, { r: 1 }); s.part(rot(x, y, a, b, r), P.leaf, { r: 2, k: 1.6, base: i > 4 ? .56 : .42 }); const dx = Math.cos(r), dy = Math.sin(r); for (let q = -4; q < 3; q++) s.set(Math.round(x + dx * q), Math.round(y + dy * q), P.leaf.c[4], P.leaf.l); });
    s.part(poly([[11, 17], [20, 17], [18, 25], [13, 25]]), P.lime, { r: 2, fn: x => (x % 2 ? -.12 : .08) }); s.part(poly([[13, 24], [18, 24], [16.6, 28.5], [14.6, 28.5]]), P.pink, { r: 1, base: .4 }); s.part(rr(11, 19, 9, 3, 1), P.straw, { r: 1, base: .7 }); s.part(ell(20, 22, 2, 1.5), P.straw, { r: 1 }); return s.outline(); },
  naengi() { const s = new Px(30, 30); // 냉이: 톱니 잎이 납작하게 퍼지고 긴 흰 뿌리
    s.part(cap(15, 15, 16, 27, 1.7, .6), P.cream, { r: 1, base: .7 }); s.part(cap(15, 19, 11, 24, .8, .5), P.cream, { r: 1 }); s.part(cap(16, 20, 20, 25, .8, .5), P.cream, { r: 1 });
    for (const a of [-3.3, .15, -2.75, -.4, -2.2, -.95, -1.57]) { const c = Math.cos(a), d = Math.sin(a), ln = 12; s.part((x, y) => { const X = (x - 15) * c + (y - 15) * d, Y = -(x - 15) * d + (y - 15) * c, w = X < 2 || X > ln ? -1 : (X < 7 ? 1.1 + ((X | 0) % 2) * 1.5 : 3.1 * (1 - ((X - 9) / 3.6) ** 2)); return Math.abs(Y) <= w; }, P.green, { r: 2, k: 1.5, base: .58 }); for (let q = 2; q < 9; q++) s.set(Math.round(15 + c * q), Math.round(15 + d * q), P.lime.c[2], P.green.l); }
    s.part(ell(15, 15, 2, 1.6), P.lime, { r: 1 }); return s.outline(); },
  radish() { const s = new Px(30, 30); // 열무: 길쭉한 줄기잎과 가는 흰 무
    for (const [x, y, x2] of [[5, 10, 12], [25, 10, 18], [9, 8, 13], [21, 8, 17], [15, 6.6, 15]]) { s.part(cap(x, y + 3, x2, 20, 1, 1.3), P.lime, { r: 1, base: .7 }); const a = Math.atan2(20 - y, x2 - x); s.part(rot(x + .4, y + 1, 6, 2.9, a), P.lime, { r: 2, k: 1.6, base: .4 }); for (let q = -3; q < 5; q++) s.set(Math.round(x + Math.cos(a) * q), Math.round(y + 1 + Math.sin(a) * q), P.lime.c[4], P.lime.l); }
    for (const x of [11, 19, 15]) s.part(cap(x, 21, x + (x - 15) * .4, 26, 2.2, .8), P.white, { r: 1, base: .7 }); s.part(rr(9, 17, 13, 3, 1), P.red, { r: 1, base: .55 }); return s.outline(); },
  basket(w = 46, h = 17) { const s = new Px(w + 4, h + 14), cx = w / 2 + 1.5, y0 = 7; // 대소쿠리
    s.part((x, y) => { const q = (y - y0) / h; return q >= 0 && q <= 1 && Math.abs(x - cx) <= w / 2 * (1 - q * q * .28) - (q > .85 ? 2 : 0); }, P.straw, { r: 4, k: 1.5, base: .42, fn: (x, y) => (((x >> 1) + (y >> 1)) % 2 ? -.13 : .12) });
    s.part(ell(cx, y0, w / 2 + .6, 5), P.straw, { r: 2, base: .72, fn: x => (x % 4 < 2 ? .1 : -.12) }); s.part(ell(cx, y0 + .4, w / 2 - 2.4, 3.4), P.wood, { r: 2, base: .15 }); return s; },
  coin(r = 5) { const s = new Px(r * 2 + 3, r * 2 + 3); s.part(ell(r + 1, r + 1, r, r), P.must, { r: 2, base: .65 }); s.part(ell(r + 1, r + 1, r - 2, r - 2), P.must, { r: 1, base: .45, line: false }); s.box(r, r, 2, 2, P.must.l); return s.outline(); },
  magpie(f = 0) { const s = new Px(34, 26), d = f === 1 ? 1 : 0, tl = f === 2 ? -3 : 0; // 까치
    s.part(cap(14, 14, 2, 9 + tl, 2.4, 1.2), P.navy, { r: 1, base: .5 }); s.part(ell(17, 14, 7, 5.4), P.black, { r: 3 }); s.part(ell(19.5, 16, 4.6, 3.6), P.white, { r: 2, base: .72 }); s.part(rot(14, 12.6, 6, 2.8, .25), P.navy, { r: 2, base: .5 }); s.part(rot(17, 11.6, 3, 1.5, .5), P.white, { r: 1, base: .8 });
    s.part(ell(24, 8.6 + d, 4.4, 4.2), P.black, { r: 2 }); s.part(poly([[27, 7 + d], [33, 9.6 + d], [27, 11 + d]]), P.iron, { r: 1 }); s.box(25, 7 + d, 2, 1, P.white.c[3]); s.set(26, 8 + d, C.ink); for (const x of [16, 20]) { s.box(x, 19, 1, 4, P.iron.c[1]); s.box(x, 23, 3, 1, P.iron.c[1]); } return s.outline(); },
  dog(f = 0) { const s = new Px(36, 28), a = f / 6 * Math.PI * 2; for (const [x, k] of [[11, 0], [22, Math.PI], [13, Math.PI], [24, 0]]) s.part(cap(x, 17, x + Math.cos(a + k) * 3, 24 - Math.max(0, Math.sin(a + k)) * 2, 1.9, 1.6), P.cream, { r: 1, base: x === 11 || x === 22 ? .4 : .6 });
    s.part(rr(8, 10, 19, 10, 5), P.cream, { r: 3 }); s.part(cap(9, 12, 6, 6 + (f % 3 === 0 ? 1 : 0), 2.4, 2.2), P.cream, { r: 2 }); s.part(poly([[22, 6], [23, 0], [27, 4]]), P.cream, { r: 1 }); s.part(ell(27, 8, 5.4, 5), P.cream, { r: 2, base: .6 }); s.part(poly([[27, 5], [30, 0], [31, 6]]), P.cream, { r: 1 }); s.part(ell(31, 10, 2.8, 2), P.cream, { r: 1, base: .8 }); s.box(33, 9, 2, 1, C.ink); s.box(28, 7, 1, 2, C.ink); s.box(22, 12, 2, 6, P.red.c[2]); return s.outline(); },
  cat() { const s = new Px(26, 24); s.part(cap(6, 18, 3, 10, 1.8, 1.5), P.must, { r: 1 }); s.part(ell(12, 17, 7, 5.6), P.must, { r: 3, fn: x => (x % 4 === 0 ? -.2 : 0) }); s.part(ell(14, 20, 4, 2.4), P.cream, { r: 1, base: .8, line: false }); s.part(poly([[12, 8], [13, 2], [17, 6]]), P.must, { r: 1 }); s.part(poly([[18, 6], [22, 2], [23, 8]]), P.must, { r: 1 }); s.part(ell(17.5, 10, 5.6, 4.8), P.must, { r: 2 }); s.part(ell(18, 12, 3, 2), P.cream, { r: 1, base: .8, line: false }); s.box(15, 9, 1, 2, C.ink); s.box(20, 9, 1, 2, C.ink); s.box(17, 11, 2, 1, P.coral.c[1]); return s.outline(); },
  jar(w = 26, h = 28) { const s = new Px(w + 4, h + 8), cx = w / 2 + 1; s.part((x, y) => { const q = (y - 8) / (h - 4); return q >= 0 && q <= 1 && Math.abs(x - cx) <= w / 2 * Math.sqrt(1 - (q * 1.5 - .62) ** 2 * .62); }, P.clay, { r: 5, k: 1.9 }); s.box(cx - w * .27, 14, 1, 5, P.clay.c[3]); s.part(ell(cx, 8, w * .36, 3), P.clay, { r: 2, base: .6 }); s.part((x, y) => ell(cx, 7, w * .38, 4)(x, y) && y < 8, SN.v ? P.snow : P.clay, { r: 2, base: .7 }); return s.outline(); },
  crate(w = 34, ramp, leafy) { const s = new Px(w + 2, 30); s.part(rect(3, 5, w - 4, 10), P.wood, { r: 1, base: .1 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor((w - 4) / 6); i++) { const x = 6 + i * 6 + (j % 2) * 2, y = 6 + j * 4; s.part(ell(x, y, 3.3, 3), P[ramp], { r: 2, k: 1.8, base: .56 }); if (leafy) s.box(x, y - 3, 2, 1, P.leaf.c[2]); }
    s.part(rect(1, 15, w, 13), P.wood, { r: 1, base: .55, fn: (x, y) => (y === 19 || y === 24 ? -.45 : 0) }); s.part(rect(1, 14, 3, 14), P.wood, { r: 1 }); s.part(rect(w - 2, 14, 3, 14), P.wood, { r: 1 }); return s.outline(); },
  sack(ramp = 'cream', fill = 'must') { const s = new Px(28, 30); s.part(or(rr(3, 10, 21, 18, 6), rr(4, 8, 19, 8, 2)), P[ramp], { r: 4, k: 1.7 }); s.part(ell(13.5, 9, 10.5, 4), P[ramp], { r: 1, base: .7 }); s.part(ell(13.5, 8.6, 8, 3.6), P[fill], { r: 2, base: .6 }); s.part(ell(13.5, 20, 4, 3.6), P.red, { r: 1, line: false, base: .5 }); return s.outline(); },
  wood(n = 4) { const s = new Px(n * 9 + 4, 34); for (let j = 0; j < 3; j++) for (let i = 0; i < n - (j % 2); i++) { const x = 6 + i * 9 + (j % 2) * 4.5, y = 28 - j * 7.5; s.part(ell(x, y, 4.5, 4.2), P.wood, { r: 1, base: .3 }); s.part(ell(x, y, 3.2, 3), P.straw, { r: 1, base: .7 }); s.part(ell(x, y, 1.4, 1.2), P.wood, { r: 1, base: .6, line: false }); } if (SN.v) s.part((x, y) => ell(n * 4.5 + 1, 9, n * 4, 4.5)(x, y) && y < 10, P.snow, { r: 2, base: .7 }); return s.outline(); },
  bucket(ramp = 'sky') { const s = new Px(22, 22); s.part(poly([[2, 6], [20, 6], [17.5, 20], [4.5, 20]]), P[ramp], { r: 3, k: 1.7 }); s.part(ell(10.5, 6, 9, 3), P[ramp], { r: 1, base: .7 }); s.part(ell(10.5, 6.3, 7, 2), P.sky, { r: 1, base: .3 }); s.box(6, 5, 4, 1, P.white.c[2]); return s.outline(); },
  bench(w = 54) { const s = new Px(w + 2, 24); for (const x of [4, w - 7]) s.part(rect(x, 9, 4, 13), P.wood, { r: 1, base: .3 }); s.part(rect(1, 4, w, 8), P.wood, { r: 1, base: .7, fn: (x, y) => (y === 7 ? -.4 : 0) }); if (SN.v) s.part((x, y) => rr(w * .5, 1, w * .45, 6, 3)(x, y), P.snow, { r: 2, base: .7 }); return s.outline(); },
  lantern() { const s = new Px(16, 26); s.box(7, 0, 1, 4, C.ink); s.part(rr(2, 4, 11, 16, 4), P.red, { r: 3, base: .66, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.part((x, y) => rr(2, 4, 11, 16, 4)(x, y) && y > 12, P.navy, { r: 3, base: .66, line: false, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.box(4, 3, 7, 1, P.must.c[2]); s.box(4, 20, 7, 1, P.must.c[2]); s.box(7, 21, 1, 4, P.must.c[2]); return s.outline(); },
};
const rim = (s, b, w, x0, y0) => { for (let y = 6; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.p[y * b.w + x]; if (c && y >= 6 + 5 * Math.sqrt(Math.max(0, 1 - ((x - w / 2 - 1.5) / (w / 2 + .6)) ** 2))) s.set(x + x0, y + y0, c, b.o[y * b.w + x]); } };
const heap = (veg, n, seed, w = 46) => { const b = Goods.basket(w), v = Goods[veg](), s = new Px(b.w + 12, b.h + 16), q = new Px(b.w + 12, b.h + 16); s.blit(b, 6, 16); const rows = n === 1 ? [[0, 0]] : [[-13, -5], [13, -5], [0, -8], [-7, -1], [7, -1], [-15, 2], [15, 2], [0, 3]]; for (const [x, y] of rows) q.blit(v, Math.round(b.w / 2 - 9 + x), 1 + y + (n === 1 ? 0 : 8), hash(x, y, seed) > .5); const cx = 6 + w / 2 + 1.5; q.each((x, y, c) => (c && y > 21 && Math.abs(x - cx) > w / 2 * Math.sqrt(Math.max(0, 1 - ((y - 22) / 6) ** 2)) ? 0 : undefined)); s.blit(q, 0, 0); if (n > 1) rim(s, b, w, 6, 16); return s.outline(); };
/* ───────── 5. 장소 ───────── */
function awning(w, sh, vh, A, B, fr, sw = 14) {                  // 빗면 + 물결 치마, 4 프레임
  const s = new Px(w + 6, sh + vh + 8), a = P[A], b = P[B], n = Math.round(w / sw), ph = fr / 4 * Math.PI * 2;
  for (let y = 0; y < sh; y++) { const q = y / sh, ins = 9 * (1 - q); for (let x = 0; x < w; x++) { const u = (x - ins) / (w - ins * 2); if (u < 0 || u >= 1) continue; const st = Math.floor(u * n), r = st % 2 ? b : a, fu = u * n - st, L = r.c.length - 1; let l = .74 - q * .24 + (fu < .12 ? .1 : fu > .86 ? -.16 : 0) + Math.sin(u * 9 + ph) * .07 + (q > .9 ? .16 : 0); if (x < ins + 2) l += .12; s.set(x + 3, y + 5, r.c[Math.max(0, Math.min(L, Math.round(l * L)))], r.l); } }
  for (let x = 0; x < w; x++) { const st = Math.floor(x / w * n), r = st % 2 ? b : a, fu = x / w * n - st, L = r.c.length - 1, len = vh * (.62 + .38 * Math.sqrt(Math.max(0, 1 - (fu * 2 - 1) ** 2))) + Math.sin(x / w * 11 + ph) * 1.1; for (let y = 0; y < len; y++) { let l = .56 - (y / vh) * .12 + (fu < .2 ? .08 : fu > .8 ? -.14 : 0) + Math.sin(x / w * 11 + ph) * .1; if (y === 0) l -= .28; s.set(x + 3, y + 5 + sh, r.c[Math.max(0, Math.min(L, Math.round(l * L)))], r.l); } }
  if (SN.v) for (let x = 0; x < w; x++) { const d = (2 + fbm(x / 13, 3, w) * 11) * SN.v * Math.min(1, Math.min(x - 7, w - 8 - x) / 14); for (let y = -2; y < d; y++) { if (x < 9 - y * .5 || x > w - 10 + y * .5) continue; s.set(x + 3, y + 5, P.snow.c[y > d - 2 ? 1 : y > d - 4 ? 2 : y < 0 ? 4 : 3], P.snow.l); } }
  /* 천의 결: 그늘 쪽에만 올이 보인다 */ s.each((x, y, c) => { if (!c || y < 8 || (x + y * 2) % 4 || y % 2) return; for (const k of [a, b]) { const i = k.c.indexOf(c); if (i > 0 && i < 3) return k.c[i - 1]; } }); return s.outline();
}
function counter(w, th, fh, cloth) { const s = new Px(w + 4, th + fh + 4), W = P.wood; // 나무 좌판
  for (let y = 0; y < th; y++) for (let x = 0; x < w; x++) { const pl = Math.floor(y / 7), g = y % 7 === 3 && hash(Math.floor(x / 13), pl) > .55; s.set(x + 2, y + 1, W.c[y % 7 === 6 ? 2 : g ? 3 : 4], W.l); }
  for (let x = 0; x < w; x++) { s.set(x + 2, th, W.c[4], W.l); s.set(x + 2, th + 1, W.c[2], W.l); s.set(x + 2, th + 2, W.c[0], W.l); }
  for (let y = 3; y < fh; y++) for (let x = 2; x < w - 2; x++) { const pl = Math.floor(x / 15), e = x % 15; let i = e === 0 ? 0 : e === 1 ? 3 : 2; if (e === 6 + pl % 4 && hash(pl, y >> 3) > .4) i = 1; if (y < 7) i = Math.max(0, i - 1); if (y > fh - 3) i = Math.max(0, i - 1); s.set(x + 2, y + th + 1, W.c[i], W.l); }
  if (cloth) { const c = P[cloth]; for (let x = 6; x < w - 6; x++) { const q = (x - 6) / (w - 12) * 5, len = 6 + 5 * Math.sin((q % 1) * Math.PI); for (let y = 0; y < len; y++) s.set(x + 2, th + 1 + y, c.c[y > len - 2 ? 0 : ((x >> 2) + (y >> 2)) % 2 ? 2 : 3], c.l); } }
  return s.outline(); }
function roof(w, h, seed) { const s = new Px(w + 4, h + 16), T = P.tile; // 기와지붕: 살짝 들린 처마
  const KK = x => (((Math.floor(x - w / 2)) % 8) + 8) % 8;
  for (let x = 0; x < w; x++) { const e = (x / w * 2 - 1), lift = Math.round(e ** 4 * 5); for (let y = 0; y < h; y++) { const q = y / h, xi = 16 * (1 - q) ** 1.3; if (x < xi || x > w - 1 - xi) continue; const k = KK(w / 2 + (x - w / 2) / (w / 2 - xi) * (w / 2)), yy = y + 9 - Math.round(lift * q); let i = [3, 2, 1, 0, 1, 1, 0, 2][k]; if (k < 3 && y % 6 === 5) i = Math.max(0, i - 1); if (k > 3 && k < 7 && y % 4 === 3) i = 0; s.set(x + 2, yy, T.c[i], T.l); }
    const yy = h + 9 - lift, k = KK(x); for (let y = 0; y < 4; y++) s.set(x + 2, yy + y, k < 4 ? T.c[y === 0 ? 3 : y === 3 ? 0 : k === 0 ? 3 : 2] : T.c[y < 2 ? 0 : 1], T.l); }
  s.part(rr(14, 5, w - 24, 6, 2), T, { r: 2, base: .6 });
  if (SN.v) for (let x = 0; x < w; x++) { const e = x / w * 2 - 1, lim = Math.min(x, w - 1 - x), k = KK(x), dd = Math.min(lim * .9, (4 + fbm(x / 20, 1, seed) * h * .95) * SN.v) + (k < 3 ? -2 : 1.5); for (let y = 0; y < dd; y++) { const xi = 16 * (1 - y / h) ** 1.3; if (x < xi || x > w - 1 - xi) continue; s.set(x + 2, y + 5, P.snow.c[y > dd - 2 ? 0 : y > dd - 4 ? 1 : k === 4 || k === 5 ? 2 : y < 2 ? 4 : 3], P.snow.l); } if (lim > 3 && k < 4 && hash(Math.floor((x - w / 2) / 8), 5, seed) > .3) s.box(x + 2, h + 8 - Math.round(e ** 4 * 5), 1, 1, P.snow.c[3], P.snow.l); }
  return s.outline(); }
function text(str, col, bold = 1) { const key = 't' + str + col + bold; if (cache[key]) return cache[key]; const c = mk(str.length * 13 + 8, 18), g = c.getContext('2d'); g.font = (bold ? 'bold ' : '') + '12px Galmuri'; g.fillStyle = '#fff'; g.fillText(str, 2, 14); const w = Math.ceil(g.measureText(str).width) + 4, d = g.getImageData(0, 0, w, 18), s = new Px(w, 18); for (let i = 0; i < w * 18; i++) if (d.data[i * 4 + 3] > 120) { s.p[i] = col; s.o[i] = C.ink; } return cache[key] = s; }
function scaleS(s, k) { const r = new Px(s.w * k, s.h * k); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = (y / k | 0) * s.w + (x / k | 0); r.p[y * r.w + x] = s.p[i]; r.o[y * r.w + x] = s.o[i]; } return r; }
function* gukbapG(w = 196) { const H = 128, s = new Px(w + 20, H), W = P.wood, x0 = 14, x1 = w + 5, top = 46, bot = 122; // 국밥집
  yield;
  for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) s.set(x, y, P.cream.c[y < top + 9 ? 0 : y < top + 15 ? 1 : 2], P.cream.l);
  yield;
  for (let y = bot - 12; y < bot; y++) for (let x = x0; x < x1; x++) { const r = Math.floor((y - bot + 12) / 6), e = (x + r * 6) % 13; s.set(x, y, P.stone.c[e === 0 || (y - bot) % 6 === 0 ? 0 : e === 1 ? 3 : 2], P.stone.l); }
  yield;
  const beam = (x, y, ww, hh) => s.part(rect(x, y, ww, hh), W, { r: 1, base: .42 });
  beam(x0, top + 6, x1 - x0, 5); for (const q of [0, .34, .67, 1]) beam(Math.round(x0 + (x1 - x0 - 6) * q), top, 6, bot - top - 1);
  yield;
  const door = (x, y, ww, hh) => { s.part(rect(x, y, ww, hh), W, { r: 1, base: .3 }); for (let j = 2; j < hh - 2; j++) for (let i = 2; i < ww - 2; i++) s.set(x + i, y + j, i % 7 === 1 || j % 8 === 1 ? W.c[2] : i + j > ww * .8 ? C.warm : C.warm2, W.l); };
  yield;
  const a = Math.round(x0 + (x1 - x0 - 6) * .34) + 7, b = Math.round(x0 + (x1 - x0 - 6) * .67);
  door(x0 + 9, top + 18, a - x0 - 20, 38); door(b + 9, top + 18, x1 - b - 17, 38);
  /* 열린 문 안: 따뜻한 안쪽, 상에 앉은 손님, 뚝배기 */
  yield;
  for (let y = top + 12; y < bot - 1; y++) for (let x = a; x < b; x++) { const d = Math.hypot(x - (a + b) / 2, (y - top - 34) * .9); s.set(x, y, d < 15 ? P.must.c[1] : d < 25 ? P.clay.c[2] : P.clay.c[1], W.l); }
  yield;
  const m = (a + b) >> 1; for (const [dx, dy, r] of [[-13, 36, 'navy'], [14, 38, 'green']]) { s.part(rr(m + dx - 7, top + dy + 5, 14, 20, 5), P[r], { r: 3, base: .3 }); s.part(ell(m + dx, top + dy, 5, 5), P.black, { r: 3, base: .4 }); } s.part(rect(m - 14, top + 54, 30, 4), W, { r: 1, base: .7 }); s.part(ell(m, top + 52, 5, 3), P.iron, { r: 1 }); s.box(m - 3, top + 50, 7, 1, C.warm2);
  /* 유리 미닫이문: 한 짝은 열려 있고, 손글씨 차림표가 붙어 있다 */
  yield;
  for (let y = top + 12; y < bot - 2; y++) for (let x = b - 13; x < b - 1; x++) { const e = x === b - 13 || x === b - 2 || y === top + 12 || y === top + 38; if (e) s.set(x, y, W.c[2], W.l); else if ((x + y) % 17 < 3) s.set(x, y, P.snow.c[3], W.l); else { const c = s.get(x, y), [r, g, b] = c ? un(c) : [90, 70, 80]; s.set(x, y, (0xff000000 | Math.round(b * .62 + 84) << 16 | Math.round(g * .62 + 78) << 8 | Math.round(r * .62 + 66)) >>> 0, W.l); } }
  [['', 'cream'], ['수육', 'must'], ['냉이국', 'cream']].forEach(([w, r], i) => { if (!w) return; const q = hand(w, P.red.c[0], 1), X = x0 + 11 + i * 0, Z = i < 2 ? a - 41 : b + 12; const yy = i < 2 ? top + 20 + i * 17 : top + 22; if (i === 1) return; s.part(rr(Z - 2, yy, q.w + 3, 16, 1), P[r], { r: 1, base: .8 }); s.blit(q, Z, yy - 1); });
  yield;
  s.box(x0, bot, x1 - x0, 2, P.stone.l, P.stone.l);
  yield;
  const z = new Px(w + 24, H + 8); s.outline(); yield; z.blit(s, 2, 8); yield; const rf = roof(w + 14, 40, 5); yield; z.blit(rf, 1, 0); yield;
  /* 간판 */ const sg = new Px(74, 38); sg.part(rr(2, 3, 68, 32, 3), W, { r: 2, base: .3 }); sg.part(rr(5, 6, 62, 26, 2), W, { r: 1, base: .62 }); sg.blit(scaleS(text('국밥', W.l), 2), 11, 3); sg.blit(scaleS(text('국밥', C.paper), 2), 10, 2); sg.outline(); if (SN.v) for (let x = 5; x < 66; x++) for (let y = 0; y < 2 + hash(x >> 2, 9) * 2; y++) sg.set(x, y + 1, P.snow.c[y ? 2 : 4], P.snow.l); z.blit(sg, (w + 24 >> 1) - 36, 33);
  return z; }
function gukbap(w = 196) { return runG(gukbapG(w)); }
function cauldron() { const s = new Px(50, 44); // 아궁이와 가마솥
  s.part(rr(2, 18, 44, 23, 4), P.stone, { r: 3, base: .5, fn: (x, y) => (((x + (y >> 3) * 5) % 12 === 0 || y % 8 === 0) ? -.3 : 0) }); s.part((x, y) => ell(24, 40, 9, 12)(x, y) && y < 41, P.iron, { r: 2, base: .15 }); for (const [x, h, c] of [[19, 6, P.red.c[2]], [24, 10, P.red.c[3]], [29, 7, P.red.c[2]], [24, 5, P.must.c[3]]]) s.part((X, Y) => ell(x, 41 - h / 2, 3, h / 2 + 1)(X, Y) && Y < 41, { l: c, c: [c] }, { line: false }); s.part((x, y) => ell(24, 18, 20, 9)(x, y) && y > 14, P.iron, { r: 3 }); s.part(ell(24, 14, 21, 5.4), P.iron, { r: 2, base: .7 }); s.part(ell(24, 14, 17.5, 3.6), P.cream, { r: 2, base: .6 }); for (const [x, y] of [[14, 14], [20, 13], [29, 15], [34, 13]]) s.box(x, y, 3, 1, P.lime.c[2]); s.part(cap(30, 13, 40, 2, 1, 1), P.wood, { r: 1 }); return s.outline(); }
function* wallG(w) { const s = new Px(w, 40); // 돌담
  yield;
  yield* eachG(s, (x, y) => { if (y < 12) return; const r = Math.floor((y - 12) / 7), xx = x + r * 7 + Math.floor(vn(x / 9, r, 3) * 5), e = xx % 15, f = (y - 12) % 7; if (e === 0 || f === 6) return P.stone.c[0]; return P.stone.c[f === 0 || e === 1 ? 3 : hash(Math.floor(xx / 15), r, 2) > .5 ? 2 : 1]; }); s.each((x, y) => { if (y < 4 || y > 13) return; const k = x % 9; if (y > 11 && k > 4) return P.tile.l; return P.tile.c[y > 11 ? 1 : k < 2 ? 3 : k < 4 ? 2 : 0]; });
  yield;
  if (SN.v) yield* eachG(s, (x, y) => { const d = (5 + fbm(x / 14, 2, 9) * 8) * SN.v - (x % 9 < 4 ? 1 : 0); if (y >= 1 + fbm(x / 20, 7, 2) * 2 && y < d) return P.snow.c[y > d - 1.6 ? 1 : y > d - 3 ? 2 : 4]; }); return s; }
function wall(w) { return runG(wallG(w)); }
/* 매화나무: 가지에 눈, 분홍 꽃 */
function* plumG(w, h, seed, tr, bloom = .86) { const s = new Px(w, h), tips = []; const br = (x, y, a, len, r, d) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; s.part(cap(x, y, x2, y2, r, r * .7), P.brown, { r: 2, base: .45 }); for (let i = 0; i < len; i += .5) { const px = Math.round(x + Math.cos(a) * i), py = Math.round(y + Math.sin(a) * i - r * .9); if (SN.v && Math.abs(Math.cos(a)) > .45 && hash(px >> 2, d, seed) > 1 - SN.v * .8) { s.set(px, py, P.snow.c[4], P.snow.l); if (r > 1.2) s.set(px, py + 1, P.snow.c[2], P.snow.l); } } if (d > 0) for (let i = 2; i < len; i += d > 1 ? 2.2 : 5) tips.push([x + Math.cos(a) * i, y + Math.sin(a) * i]); if (d >= 4) { tips.push([x2, y2]); return; } const n = 2 + (hash(x2 | 0, d, seed) > .55); for (let i = 0; i < n; i++) br(x2, y2, Math.max(-3.05, Math.min(-.1, a + (i - (n - 1) / 2) * (.8 + hash(i, d, seed) * .4) + (hash(d, x2 | 0, seed) - .5) * .4)), len * (.7 + hash(i, x2 | 0, seed) * .16), r * .64, d + 1); }; br(...tr, 0);
  tips.forEach(([x, y], i) => { if (hash(i, 3, seed) < 1 - bloom) return; x = Math.round(x + (hash(i, 1, seed) - .5) * 10); y = Math.round(y + (hash(i, 2, seed) - .5) * 9); const k = P.pink; if (hash(i, 8, seed) > .4) { s.dots([[x, y - 1], [x - 1, y], [x + 1, y]], k.c[2], k.l); s.dots([[x - 1, y - 1]], k.c[3], k.l); s.dots([[x + 1, y + 1], [x, y + 1]], k.c[1], k.l); s.set(x, y, C.gold, k.l); } else { s.box(x, y, 3, 2, k.c[2], k.l); s.box(x, y + 2, 3, 1, k.c[0], k.l); s.set(x, y, k.c[3], k.l); } }); return s.outline(); }
function plum(w, h, seed, tr, bloom = .86) { return runG(plumG(w, h, seed, tr, bloom)); }
/* 바닥: 길=돌바닥, 가게 자리=다진 흙 위 손으로 놓은 덩어리, 가장자리=눈 */
const STAMP = [ // 3~7px 덩어리. 1=어두움 2=밝음 3=가장 밝음
  ['.33.', '3221', '.11.'], ['33.', '221', '.1.'], ['.333..', '32222.', '122211', '.1111.'], ['1..1.', '.1.1.', '.111.'], ['3....', '.33..', '...33'], ['..3', '33.', '...'], ['.111.', '11111', '.111.'], ['1.....', '111..1', '..1111'] ];
function* groundG(W, H, y0, zone, bias, seed = 3, E = P.earth) { const s = new Px(W, H), V = P.pave, calm = E !== P.earth, cw = calm ? 29 : 23, ch = calm ? 15 : 13, sn = (x, y) => fbm(x / 34, y / 19, seed) + bias(x, y);
  yield;
  yield* eachG(s, (x, y) => { if (y < y0) return; const z = zone(x, y); if (z <= 0) { if (z > -1.4) return E.c[0]; if (z > -2.8) return E.c[1]; return E.c[fbm(x / 40, y / 16, 60) > .56 ? 3 : 2]; }
    let d1 = 1e9, d2 = 1e9, I = 0, J = 0, nx = 0, ny = 0, mx = 0, my = 0; const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = gx + i, b = gy + j, px = (a + .5 + (b & 1) * .5 - .25 + (hash(a, b, 1) - .5) * .5) * cw, py = (b + .5 + (hash(a, b, 2) - .5) * .45) * ch, q = Math.sqrt(((x - px) * .56) ** 2 + (y - py) ** 2); if (q < d1) { d2 = d1; mx = nx; my = ny; d1 = q; I = a; J = b; nx = px; ny = py; } else if (q < d2) { d2 = q; mx = px; my = py; } }
    const e = d2 - d1; if (calm) { const worn = fbm(x / 30, y / 15, 91), h5 = hash(I, J, 5); let k = h5 > .86 ? 3 : 2; if (e < 1.3 && worn < .56) return V.c[1]; if (e < 2.4 && worn < .44 && my < ny) return V.c[Math.min(4, k + 1)]; if (hash(x >> 1, y, 13) > .985) return V.c[1]; return V.c[k]; } if (e < 1.5) return V.c[0]; const t = hash(I, J, 5) > .74 ? 3 : hash(I, J, 5) > .22 ? 2 : 1; if (e < 2.8) return V.c[Math.max(0, Math.min(4, t + ((my - ny) + (mx - nx) * .3 < 0 ? 1 : -1)))]; return V.c[t]; });
  yield;
  for (let j = 0; j * 13 < H; j++) for (let i = 0; i * 21 < W; i++) { if (i % 8 === 7) yield; if (hash(i, j, 21) > .62) continue; const x = Math.round(i * 21 + hash(i, j, 22) * 15), y = Math.round(j * 13 + hash(i, j, 23) * 9); if (y < y0 + 2 || zone(x + 3, y + 1) > -5) continue; const m = STAMP[Math.floor(hash(i, j, 24) * STAMP.length)]; m.forEach((r, b) => [...r].forEach((q, a) => { if (q !== '.') s.set(x + a, y + b, E.c[q === '1' ? 1 : q === '2' ? 3 : 4]); })); }
  yield;
  yield* eachG(s, (x, y) => { if (y < y0) return; const v = sn(x, y), T = .62; if (v > T) { if (sn(x, y + 1) <= T) return P.snow.c[0]; if (sn(x, y + 3) <= T) return P.snow.c[1]; if (sn(x - 2, y - 3) <= T) return P.snow.c[4]; return fbm(x / 24, y / 8, 77) > .56 ? P.snow.c[2] : P.snow.c[3]; } if (sn(x, y - 2) > T) return E.c[0]; });
  return s; }
function ground(W, H, y0, zone, bias, seed = 3, E = P.earth) { return runG(groundG(W, H, y0, zone, bias, seed, E)); }
function mat(w, h) { const s = new Px(w + 2, h + 2), S = P.straw; s.each((x, y) => { if (x < 1 || y < 1 || x > w || y > h) return; const e = Math.min(x - 1, y - 1, w - x, h - y); if (e < 2) return S.c[e ? 1 : 0]; if (e === 2) return S.c[2]; const u = (x >> 2) + Math.floor(y / 3), k = u % 2; return S.c[k ? (y % 3 === 2 ? 1 : 2) : (y % 3 === 0 ? 3 : 2)]; }); return s; }
function hills(W, H, seed = 2) { const s = new Px(W, H), sky = [P.snow.c[1], P.snow.c[2], P.snow.c[3], P.cream.c[2], P.cream.c[3]], L = [['#b9cce8', '#b9cce8', '#f3f8fb'], ['#93a9d3', '#a7badb', '#dbe8f4'], ['#7488ba', '#93a9d3', '#b9cce8']].map(a => a.map(hx)), B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  s.each((x, y) => { const q = y / H * 6.6, i = Math.floor(q); return sky[Math.min(4, (q - i) * 16 > B[y & 3][x & 3] ? i + 1 : i)]; });
  L.forEach((c, k) => { for (let x = 0; x < W; x++) { const top = H * (.36 + k * .17) - fbm(x / (62 - k * 14), k, seed) * H * .52 + H * .12; for (let y = Math.max(0, Math.round(top)); y < H; y++) { const d = y - top, r = fbm(x / 7 + y / 10, y / 14, seed + k); s.set(x, y, c[d < 1.5 || (r > .6 && d < 20) ? 2 : r > .5 ? 1 : 0]); } } }); return s; }
/* 담 너머: 눈 덮인 소나무와 먼 기와집 */
function village(W, H) { const s = new Px(W, H), F = { l: hx('#25426b'), c: ['#1f5742', '#2f7a49', '#38689a'].map(hx) };
  for (let i = 0; i * 74 < W + 40; i++) { const x = Math.round(i * 74 + hash(i, 1, 6) * 26), w = 62, y = H - 30 - Math.round(hash(i, 2, 6) * 5); s.part(rect(x + 7, y + 13, w - 14, 20), P.cream, { r: 1, base: .2 }); s.part((X, Y) => Y >= y && Y < y + 15 && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .55, P.tile, { r: 2, base: .5, fn: X => (X % 5 === 0 ? -.2 : 0) }); s.part((X, Y) => Y >= y - 2 && Y < y + 7 + vn(X / 9, i, 4) * 6 && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .55, P.snow, { r: 2, base: .7 }); s.box(x + 18, y + 18, 9, 7, C.warm); s.box(x + 22, y + 18, 1, 7, P.wood.c[1]); }
  for (let i = 0; i * 21 < W; i++) { if (hash(i, 4, 6) < .45) continue; const x = i * 21 + hash(i, 5, 6) * 12, h = 26 + hash(i, 6, 6) * 16, b = H; for (let k = 0; k < 4; k++) { const y = b - h + k * h * .24, w = 4 + k * 2.6; s.part(poly([[x, y - 2], [x + w, y + h * .32], [x - w, y + h * .32]]), P.green, { r: 2, base: .3 }); s.part(poly([[x, y - 2], [x + w * .55, y + h * .16], [x - w * .8, y + h * .2]]), P.snow, { r: 1, base: .6, line: false }); } }
  return s.outline(); }
/* ───────── 5-2. 5일장: 산·마을·녹는 눈·소품 ───────── */
/* 손글씨: 글자마다 높이와 기울기가 조금씩 다르다 */
function hand(str, col, k = 1) { let X0 = 0; const s = new Px([...str].reduce((n, c) => n + (c === ' ' ? 6 : 12), 4), 20); [...str].forEach(ch => { const i = X0; X0 += ch === ' ' ? 6 : 12; if (ch === ' ') return; const t = text(ch, col, 0), j = 0; for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (c) s.set(x + i, y + 1 + j, c, col); } }); return k > 1 ? scaleS(s, k) : s; }
/* 손글씨 판: 골판지·나무판. stick=막대, hang=끈 */
function sign(str, o = {}) { const q = hand(str, o.ink || P.red.c[0]), w = q.w + 6, s = new Px(w + 4, o.stick ? 24 + o.stick : 26), y0 = o.hang ? 5 : 1; if (o.stick) s.part(rect(w / 2, 16, 3, 7 + o.stick), P.wood, { r: 1, base: .4 }); if (o.hang) s.dots([[6, 1], [6, 2], [6, 3], [6, 4], [w - 5, 1], [w - 5, 2], [w - 5, 3], [w - 5, 4]], P.straw.c[1]);
  s.part(poly([[1, y0 + 1], [w, y0], [w + 1, y0 + 17], [2, y0 + 18]]), P[o.ramp || 'straw'], { r: 2, base: o.base ?? .72, fn: (x, y) => (o.ramp === 'wood' ? (y % 6 === 0 ? -.2 : 0) : 0) }); s.blit(q, 4, y0 - 1); s.dots([[4, y0 + 3], [w - 3, y0 + 3]], P.iron.c[3]); return s.outline(); }
/* 둥근 산 세 겹: 먼 산은 흐리게, 앞산은 솔숲 결과 잔설 */
function* ridgesG(W, H, seed = 4, low = 0, sk = 'winter', bloom = 0) { const s = new Px(W, H), sky = { winter: [P.sky.c[3], P.snow.c[2], P.snow.c[3], P.snow.c[4], P.cream.c[3]], rain: [P2.yard.c[0], P2.yard.c[1], P.snow.c[1], P.snow.c[1], P.snow.c[2]], clear: [P.sky.c[2], P.sky.c[3], P2.air.c[0], P.snow.c[3], P.snow.c[4]] }[sk], B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  yield;
  yield* eachG(s, (x, y) => { const q = Math.min(4, Math.max(0, y / H - low * .3) / (.8 - low * .25) * 4.4), i = Math.floor(q); return sky[Math.min(4, (q - i) * 16 > B[y & 3][x & 3] + 3 ? i + 1 : i)]; });
  yield;
  for (let i = 0; i < W / 120; i++) { yield; const cx = i * 150 + hash(i, 1, seed) * 90, cy = H * (.1 + low * .36 + hash(i, 2, seed) * (.2 - low * .1)); for (const [dx, dy, rx, ry] of [[0, 0, 26, 3], [-13, -2, 11, 4], [9, -4, 14, 5], [24, 0, 16, 2]]) { yield; s.part(ell(cx + dx, cy + dy, sk === 'rain' ? rx * 2 : rx, sk === 'rain' ? ry * 1.8 : ry), sk === 'rain' ? P2.yard : P.white, { r: 2, base: .86, k: .5, line: false }); } }
  yield;
  const L = [{ y: .60 + low * .2, a: .30, w: 150, c: [P.snow.c[1], P.snow.c[2], P.snow.c[3]] }, { y: .76 + low * .13, a: .30, w: 112, c: [P2.ridge.c[1], P2.ridge.c[2], SN.v ? P.snow.c[3] : P2.ridge.c[2]] }, { y: .95 + low * .06, a: .28 - low * .04, w: 84, c: [P2.ridge.l, P2.ridge.c[0], P2.ridge.c[1]] }];
  yield;
  for (const [k, m] of L.entries()) { const top = x => { let v = 0; for (let i = -1; i < W / m.w + 2; i++) { const c = (i + hash(i, k, seed) * .55 + k * .37) * m.w, d = (x - c) / (m.w * (.48 + hash(i, k + 9, seed) * .22)); v = Math.max(v, (.55 + hash(i, k + 4, seed) * .45) * Math.exp(-d * d)); } return H * m.y - v * H * m.a + Math.sin(x / 9 + k) * .7; };
    for (let x = 0; x < W; x++) { if (x % 60 === 59) yield; const t = top(x), sl = top(x + 3) - top(x - 3); for (let y = Math.max(0, Math.round(t)); y < H; y++) { const d = y - t, r = fbm(x / (13 - k * 2) + y / 18, y / 7, seed + k * 3); let c = m.c[sl > .3 ? 0 : 1]; if (d > 14 && r < .55) c = m.c[0];
      if (k) { const tuft = (x + (y >> 2) * 3) % 6, ty = y % 4; if (hash(Math.floor((x + (y >> 2) * 3) / 6), y >> 2, seed + k) > .45 && ((ty === 0 && tuft > 0 && tuft < 4) || (ty === 1 && tuft < 5 && tuft > 0 && k > 1))) c = ty === 0 && k > 1 ? m.c[2] : m.c[0]; }
      if (bloom && k && r > .6 && d > 3 && hash(x >> 2, y >> 1, 9) > .35) c = P.pink.c[k > 1 ? 1 : 2]; if (SN.v && ((d < 1.6 && r > .4) || (r > .82 - SN.v * .16 && d > 2 && d < 30))) c = k === 0 ? P.snow.c[4] : k === 1 ? P.snow.c[3] : P.snow.c[2]; s.set(x, y, c); } } }
  return s; }
function ridges(W, H, seed = 4, low = 0, sk = 'winter', bloom = 0) { return runG(ridgesG(W, H, seed, low, sk, bloom)); }
/* 소나무: 휜 줄기에 구름 같은 솔잎 덩이 */
function pine(...a) { return runG(pineG(...a)); }
function* pineG(w = 60, h = 70, seed = 1) { const s = new Px(w, h), cx = w * .48, d = hash(seed, 2) > .5 ? 1 : -1; s.part(cap(cx - d * 3, h - 2, cx + d * 5, h * .6, 3, 2.4), P.clay, { r: 2, base: .55 }); s.part(cap(cx + d * 5, h * .6, cx - d * 2, h * .28, 2.4, 1.6), P.clay, { r: 2, base: .55 }); s.part(cap(cx + d * 4, h * .56, cx + d * 17, h * .47, 1.5, 1), P.clay, { r: 1 });
  for (const [x, y, rx, ry] of [[d * 17, .47, 11, 5], [-d * 11, .42, 13, 6], [d * 7, .31, 14, 6], [-d * 5, .18, 13, 6.4]]) { yield; const X = cx + x, Y = h * y; s.part(or(ell(X, Y, rx, ry), ell(X - rx * .5, Y + 1, rx * .55, ry), ell(X + rx * .5, Y + 1, rx * .55, ry)), P.leaf, { r: 3, k: 1.7, base: .4, fn: (a, b) => ((a * 3 + b * 5) % 7 === 0 ? -.2 : 0) }); if (SN.v) s.part((a, b) => ell(X - 1, Y - ry * .5, rx * .85, ry * .6)(a, b) && b < Y - ry * .35 + Math.sin(a) * .8, P.snow, { r: 1, base: .8, line: false }); } return s.outline(); }
/* 감나무: 잎 진 가지에 까치밥 몇 알 */
function persimmon(...a) { return runG(persimmonG(...a)); }
function* persimmonG(w = 64, h = 78, seed = 3, bud = 0) { const s = new Px(w, h), tips = []; const br = (x, y, a, l, r, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; s.part(cap(x, y, X, Y, r, r * .7), P.brown, { r: 1, base: .5 }); if (bud && d > 0 && d < 3) for (let i = 0; i < bud * 2; i++) tips.unshift([X + (hash(X | 0, i, d) - .5) * 14, Y + (hash(Y | 0, i, d) - .5) * 9]); if (d >= 3) return tips.push([X, Y]); for (const k of [-1, 0, 1]) if (k || d < 2) br(X, Y, a + k * (.55 + hash(d, X | 0, seed) * .3), l * .7, r * .62, d + 1); }; br(w / 2, h - 2, -1.5, h * .3, 3.4, 0); for (const [i, [x, y]] of tips.entries()) { if (i % 12 === 0) yield; if (bud) { s.part(ell(x, y, 4 + hash(i, 2, seed) * 2, 3.4), bud === 2 ? P.pink : P.lime, { r: 1, k: 1.7, base: .55 }); continue; } if (hash(i, 7, seed) > .62) { s.part(ell(x, y + 3, 2.6, 2.4), P.coral, { r: 1, base: .55 }); s.set(x, y, P.leaf.c[2], P.leaf.l); } else if (hash(i, 8, seed) > .5) s.box(x - 1, y - 1, 3, 1, P.snow.c[4], P.snow.l); } yield; return s.outline(); }
/* 전봇대 */
function pole(h = 150) { const s = new Px(56, h); s.part((x, y) => Math.abs(x - 28) <= 2 + y / h * 1.6 && y > 4 && y < h - 1, P.stone, { r: 2, base: .55 }); for (const y of [12, 26]) { s.part(rect(8, y, 41, 3), P.iron, { r: 1, base: .7 }); for (const x of [10, 19, 38, 46]) s.part(rr(x - 1, y - 5, 4, 5, 1), P.white, { r: 1, base: .75 }); } s.part(rr(33, 32, 12, 18, 3), P.stone, { r: 2, base: .7 }); s.box(35, 36, 8, 1, P.stone.c[0]); s.box(30, 36, 4, 2, P.iron.c[2]); for (let y = 58; y < h - 40; y += 9) { s.box(24, y, 2, 1, P.iron.c[1]); s.box(31, y + 4, 2, 1, P.iron.c[1]); } s.part(rect(25, h - 46, 7, 10), P.must, { r: 1, base: .7 }); s.box(26, h - 43, 5, 1, P.iron.c[0]); s.box(26, h - 40, 4, 1, P.iron.c[0]); return s.outline(); }
/* 담 너머 마을: 색 지붕 집, 소나무, 감나무 */
function* hamletG(W, H, seed = 6, bud = 0) { const s = new Px(W, H), roofs = ['sky', 'tile', 'coral', 'tile', 'green'];
  yield;
  for (let i = 0; i * 118 < W + 40; i++) { yield; const x = Math.round(i * 118 - 12 + hash(i, 1, seed) * 24), w = 58 + Math.round(hash(i, 3, seed) * 12), y = H - 34 - Math.round(hash(i, 2, seed) * 7), rf = P[roofs[i % 5]]; s.part(rect(x + 6, y + 13, w - 12, 24), P.white, { r: 1, base: .5 }); s.part(Object.assign((X, Y) => Y >= y && Y < y + 15 && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .6, { b: [x - 1, y - 1, x + w + 1, y + 16] }), rf, { r: 2, base: .6, fn: X => (X % 5 === 0 ? -.22 : 0) }); yield;
    if (SN.v) s.part(Object.assign((X, Y) => Y >= y - 2 && Y < y + 3 + vn(X / 8, i, 4) * 9 * SN.v && X < x + w * .8 && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .6, { b: [x - 12, y - 3, x + w + 12, y + 14] }), P.snow, { r: 2, base: .75 }); s.box(x + 16, y + 18, 10, 8, C.warm, P.wood.l); s.box(x + 20, y + 18, 1, 8, P.wood.c[1]); s.box(x + 16, y + 22, 10, 1, P.wood.c[1]); s.part(rect(x + w - 16, y - 7, 5, 11), P.clay, { r: 1, base: .5 }); }
  yield;
  for (let i = 0; i * 40 < W; i++) { yield; const q = hash(i, 4, seed), t = i % 5 === 2 || (bud === 2 && i % 5 === 4) ? yield* persimmonG(54, 58, i, bud) : q < .4 ? yield* pineG(50, 48 + Math.round(q * 24), i) : null; yield; if (t) s.blit(t, Math.round(i * 40 + hash(i, 5, seed) * 16 - 10), H - t.h + 3); }
  yield;
  return s.outline(); }
function hamlet(W, H, seed = 6, bud = 0) { return runG(hamletG(W, H, seed, bud)); }
/* 눈 녹는 바닥: 물웅덩이, 젖은 자국, 짚, 돋는 풀 */
function* thawG(s, y0, pud, clear = () => false, seed = 11, grow = .2, straw = 1) { const Y = P2.yard, { W, H } = { W: s.w, H: s.h }, K = P.sky, KK = [P.sky.c[1], P.sky.c[2], P.snow.c[2]], base = s.p.slice(), isSnow = (x, y) => y >= 0 && y < H && x >= 0 && x < W && P.snow.c.includes(base[y * W + x]);
  yield;
  yield* eachG(s, (x, y, c) => { if (y < y0 || isSnow(x, y)) return; for (let d = 1; d < 6; d++) if (isSnow(x, y - d)) { const n = fbm(x / 7, 2, seed) * 7; if (d < n) return d < n - 2 ? Y.c[0] : Y.c[1]; } });
  yield;
  for (const [px, py, rx, ry] of pud) { const f = (x, y, k) => ((x - px) / (rx + k)) ** 2 + ((y - py) / (ry + k * .6)) ** 2 + (fbm(x / 9, y / 5, seed) - .5) * 1.1 < 1; for (let y = py - ry * 2 | 0; y < py + ry * 2; y++, y & 1 || (yield)) for (let x = px - rx * 1.6 | 0; x < px + rx * 1.6; x++) { if (f(x, y, 0)) { const top = !f(x, y - 1, 0), bot = !f(x, y + 1, 0); s.set(x, y, top ? Y.l : bot ? P.snow.c[4] : fbm(x / 12 + 3, y / 2.5, 5) > .56 ? P.snow.c[2] : (y - py) / ry < -.1 ? K.c[1] : K.c[2]); } else if (f(x, y, 3)) s.set(x, y, Y.c[0]); else if (f(x, y, 5)) s.set(x, y, Y.c[1]); } }
  yield;
  if (grow > .4) yield* eachG(s, (x, y, c) => { if (y < y0 || clear(x, y) || KK.includes(c)) return; const v = fbm(x / 44, y / 20, 23) + (hash(x >> 1, y, 3) - .5) * .05, T = .78 - grow * .3; if (v < T) return; const e = v - T; if (e < .012) return P.turf.c[1]; const q = hash(x >> 1, (y >> 1) + (x >> 2), 8); return (y % 3 === 0 && q > .8) ? P.turf.c[4] : (y % 3 === 1 && q > .64) ? P.turf.c[1] : P.turf.c[2 + (fbm(x / 30, y / 12, 61) > .56 ? 1 : 0)]; });
  yield;
  if (grow > .4) for (let i = 0; i < W * H / 1500 * grow; i++) { const x = Math.floor(hash(i, 21, seed) * W), y = Math.floor(hash(i, 22, seed) * H); if (y < y0 + 4 || !P.turf.c.includes(s.get(x, y))) continue; const r = [P.must, P.white, P.pink][i % 3]; s.dots([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], r.c[3]); s.set(x, y, i % 3 ? C.gold : P.must.c[1]); }
  yield;
  for (let i = 0; i < W * H / 620; i++) { yield; const x = Math.floor(hash(i, 1, seed) * W), y = Math.floor(hash(i, 2, seed) * H), k = hash(i, 3, seed); if (y < y0 + 3 || clear(x, y) || isSnow(x, y) || K.c.includes(s.get(x, y))) continue; const den = fbm(x / 50, y / 26, 41);
    if (den > .5 && k < .62 * straw) { const d = k < .3 ? 1 : -1; for (let q = 0; q < 5; q++) s.set(x + q, y + Math.round(q * .5 * d), P.straw.c[q === 0 ? 1 : k < .15 ? 3 : 2]); } else if (den < .36 + grow * .3 && k > .3) { s.dots([[x, y], [x - 1, y - 1], [x - 2, y - 3], [x, y - 2], [x + 1, y - 1], [x + 2, y - 3], [x, y - 3]], P.turf.c[k > .8 ? 3 : 2]); s.dots([[x - 2, y - 4], [x + 2, y - 4]], P.turf.c[4]); s.box(x - 1, y + 1, 4, 1, Y.c[0]); } }
  return s; }
function thaw(s, y0, pud, clear = () => false, seed = 11, grow = .2, straw = 1) { return runG(thawG(s, y0, pud, clear, seed, grow, straw)); }
/* 줄무늬 비닐 돗자리 */
function stripeMat(w, h) { const s = new Px(w + 2, h + 4), Z = [[P.sky, 1], [P.cream, 2], [P.coral, 1], [P.cream, 2], [P.green, 2], [P.cream, 2]]; s.each((x, y) => { if (x < 1 || y < 1 || x > w || y > h) return; const r = Z[Math.floor(x / 9) % 6], e = Math.min(x - 1, y - 1, w - x, h - y); if (e < 2) return P.sky.c[e ? 1 : 0]; return r[0].c[r[1] + (x % 9 === 1 ? 1 : (y + (x >> 1)) % 4 === 0 ? -1 : 0)]; }); return s; }
/* 앉은 사람: person 을 다리 없이 뽑고 무릎을 얹는다 */
function sitter(o, f = {}) { const lo = P[o.bottom || 'navy']; return person({ ...o, leg: 1, extra: (s, q) => { const { cx, hem } = q, t = q.t; s.part(ell(cx - 6 + t * 3, hem + 1, 7.6, 4.4), lo, { r: 2, base: .5 }); s.part(ell(cx + 6 + t * 3, hem + 1.6, 7.6, 4.2), lo, { r: 2, base: .56 }); if (o.print) for (let y = hem - 4; y < hem + 6; y++) for (let x = cx - 13; x < cx + 17; x++) if (lo.c.includes(s.get(x, y))) { const m = (x * 3 + y * 5) % 13; if (m === 0) s.set(x, y, P[o.print].c[3]); else if (m === 3) s.set(x, y, P[o.print].c[1]); } s.part(ell(cx + t * 3 + 1, hem + 4.4, 4, 2), P[o.shoe || 'brown'], { r: 1 }); if (o.extra) o.extra(s, q); } }, f); }
/* 색 바랜 파란 천막: 줄무늬 없이 물결진 비닐 천, 올, 기운 자리, 가장자리 끈. awning 과 같은 크기 */
function tarpRoof(...a) { return runG(tarpRoofG(...a)); }
function* tarpRoofG(w, sh, vh, fr, r = 'sky') { const s = new Px(w + 6, sh + vh + 8), R = P[r], F = [R.c[1], R.c[2], R.c[2], R.c[3], R.c[4] || P.snow.c[1]], ph = fr / 4 * Math.PI * 2; const px = (x, y, l) => s.set(x + 3, y + 5, F[Math.max(0, Math.min(4, Math.floor(l * 5)))], R.l);
  for (let y = 0; y < sh; y++) { if (y % 8 === 7) yield; const q = y / sh, ins = 9 * (1 - q); for (let x = 0; x < w; x++) { const u = (x - ins) / (w - ins * 2); if (u < 0 || u >= 1) continue; const fold = fbm(u * 15, q * .8, 7) - .5, seam = Math.abs(u - .335) < .004 || Math.abs(u - .668) < .004; let l = .56 - q * .12 + fold * .9 + Math.sin(u * 9 + ph) * .05 + (y < 2 ? .25 : 0) + (q > .9 ? .12 : 0); if (seam) l -= .3; if ((x % 5 === 0 || y % 5 === 0) && (x + y) % 2) l -= .1; if (x < ins + 2) l += .12; px(x, y, l); } }
  for (const [x, y, a, b, c] of [[w * .2, sh * .3, 17, 11, 'must'], [w * .74, sh * .46, 13, 9, 'cream']]) { if (w < 120) break; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const e = i === 0 || j === 0 || i === a - 1 || j === b - 1; s.set(x + 3 + i, y + 5 + j, e ? ((i + j) % 3 ? P[c].c[2] : P.wood.c[0]) : P[c].c[(i + j * 2) % 7 ? 2 : 1], P.wood.l); } }
  yield;
  for (let x = 0; x < w; x++) { const len = vh * (.5 + .4 * fbm(x / 17, 2, 5)) + Math.sin(x / w * 11 + ph) * 1.2, ey = x % 26; for (let y = 0; y < len; y++) px(x, sh + y, y === 0 ? .1 : .34 + Math.sin(x / 6 + ph) * .14); if (ey === 12 || ey === 13) { s.set(x + 3, sh + 7, P.cream.c[3], P.wood.l); s.box(x + 3, sh + 8, 1, 4 + (x % 3), P.cream.c[2], P.wood.l); } }
  if (SN.v) for (let x = 0; x < w; x++) { const d = (2 + fbm(x / 13, 3, w) * 11) * SN.v * Math.min(1, Math.min(x - 7, w - 8 - x) / 14); for (let y = -2; y < d; y++) { if (x < 9 - y * .5 || x > w - 10 + y * .5) continue; s.set(x + 3, y + 5, P.snow.c[y > d - 2 ? 1 : y > d - 4 ? 2 : y < 0 ? 4 : 3], P.snow.l); } }
  return s.outline(); }
/* 종이 상자를 뜯어 매직으로 쓴 간판. 글자는 놀이하는 사람이 고른 것을 그대로 받는다 */
function cardSign(str) { const q = text(str, C.ink, 1), w = q.w + 18, h = 21, s = new Px(w + 4, h + 6); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = hash(y, 3) * 2.4, r = w - hash(y, 4) * 2.4; if (x < l || x > r || (y > h - 3 && hash(x >> 1, 9) > .7) || (x > w - 7 && y < 5 && x - (w - 7) > y + 1)) continue; s.set(x + 1, y + 2, y > h - 4 ? P.wood.c[x % 3 === 0 ? 1 : 2] : y === 7 || (hash(x >> 2, y, 6) > .95) ? P.wood.c[3] : P.straw.c[1], P.wood.l); } s.outline(); for (const x of [9, w - 18]) for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) s.set(x + i + (j >> 1), j, P.cream.c[j < 2 ? 3 : 2], P.wood.l); s.blit(q, 10, 4); return s; }
/* 무 한 단: 좌판의 흰 무와 같은 모양으로(굵은 흰 뿌리 둘 + 넓은 잎) */
Goods.radish = () => { const s = new Px(30, 30); for (const [x, y, r] of [[4, 8, 'leaf'], [26, 8, 'leaf'], [9, 4, 'lime'], [21, 4, 'leaf'], [15, 3, 'lime']]) s.part(cap(15, 12, x, y, 1.6, 3), P[r], { r: 1, k: 1.7, base: .5 }); s.part(or(ell(15, 17, 7, 5.6), poly([[8, 17], [22, 17], [19.6, 24], [16, 29], [14, 29], [10.4, 24]])), P.white, { r: 4, k: 1.4, base: .7 }); s.part(ell(15, 13, 5.4, 2.2), P.lime, { r: 1, base: .8, line: false }); s.box(9, 19, 3, 1, P.white.c[1]); s.box(18, 22, 3, 1, P.white.c[1]); s.box(12, 25, 2, 1, P.white.c[1]); return s.outline(); };
const Jang = {
  /* 앉은뱅이저울: 둥근 눈금판(숫자 없음), 쇠 접시, 빨간 몸통. 뒤집은 나무 상자 위에 */
  scale() { const s = new Px(40, 54), W = P.wood; s.part(rect(2, 31, 34, 20), W, { r: 1, base: .5, fn: (x, y) => ((y - 31) % 7 === 6 ? -.4 : 0) }); s.part(rect(1, 29, 36, 4), W, { r: 1, base: .8 }); s.part(or(rr(9, 11, 20, 18, 3), poly([[9, 25], [29, 25], [32, 29], [6, 29]])), P.red, { r: 2, base: .46 }); s.part(ell(18.5, 19.4, 7, 7), P.white, { r: 1, base: .9 }); for (let a = 0; a < 8; a++) s.set(Math.round(18.5 + Math.cos(a * .785) * 5.4), Math.round(19.4 + Math.sin(a * .785) * 5.4), P.black.c[1]); s.part(cap(18, 20, 22, 16, .6, .6), P.red, { r: 1, base: .3, line: false }); s.box(17, 7, 4, 4, P.iron.c[2], P.iron.l); s.part(ell(18.5, 6, 14, 3.4), P.silver, { r: 1, base: .7 }); for (const [x, y] of [[13, 4], [23, 4], [18, 2.6]]) s.part(ell(x, y, 5, 2.8), P.leaf, { r: 1, k: 1.8, base: .55 }); return s.outline(); },
  /* 좌판 위 그릇 셋: 빨간 고무 함지 속 시금치(분홍 뿌리가 앞으로), 납작한 채반 위 냉이(흰 뿌리), 종이 상자에 담긴 무(흰 머리) */
  heap(veg, n = 8) { const s = new Px(62, 49), v = Goods[veg](), put = (x, y, f) => { const q = new Px(62, 49); q.blit(v, x, y, f); q.outline(); s.blit(q, 0, 0); };
    if (veg === 'spinach') { const R = P.red, cx = 30; s.part((x, y) => { const q = (y - 27) / 18; return q >= 0 && q <= 1 && Math.abs(x - cx) <= 25 * (1 - q * .3); }, R, { r: 4, k: 1.6, base: .34 }); s.part(ell(cx, 27, 26, 6), R, { r: 1, base: .62 }); s.part(ell(cx, 27.4, 22.6, 4.4), R, { r: 1, base: .1 }); if (n > 1) for (const x of [2, 30, 16]) put(x, x === 16 ? 0 : 1, x > 20); else put(16, 3); for (let x = 5; x < 56; x++) { const y = Math.round(27 + 5.6 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 26) ** 2))); if (n < 2) { s.set(x, y, R.c[3], R.l); s.set(x, y + 1, R.c[2], R.l); } } s.box(12, 37, 12, 1, R.c[3]); }
    if (veg === 'naengi') { s.part(ell(30, 36, 29, 9), P.straw, { r: 2, base: .5, fn: (x, y) => (((x >> 1) + (y >> 1)) % 2 ? -.14 : .1) }); s.part(ell(30, 33.6, 26, 6.8), P.straw, { r: 1, base: .78, fn: (x, y) => ((x + y) % 4 ? 0 : -.18) }); for (const [x, y, f] of [[-2, 6, 0], [32, 6, 1], [15, 3, 0], [6, 14, 1], [25, 14, 0]].slice(0, Math.max(1, n))) put(x, y, f); }
    if (veg === 'radish') { const S = P.straw; s.part(rect(5, 18, 50, 12), P.wood, { r: 1, base: .1 }); for (const [x, y] of [[8, 0], [22, -2], [35, 0]]) for (const [dx, a] of [[-5, -.5], [0, 0], [5, .5]]) s.part(cap(x + 8, y + 18, x + 8 + dx * 1.6, y + 5 + Math.abs(dx) * .5, 2, 3.4), P[dx ? 'leaf' : 'lime'], { r: 1, k: 1.7, base: .5 }); for (const [x, y] of [[15, 21], [30, 19], [44, 21]]) { s.part(or(ell(x, y + 5, 7.4, 8), rect(x - 7, y + 6, 14, 10)), P.white, { r: 3, k: 1.5, base: .68 }); s.part(ell(x, y - 1.4, 4.6, 2), P.lime, { r: 1, base: .8, line: false }); } s.part(rect(3, 29, 55, 17), S, { r: 1, base: .4, fn: (x, y) => (y > 42 ? -.18 : 0) }); s.box(3, 29, 55, 2, S.c[4]); { const t = text('무', C.ink, 1); s.blit(t, 30 - (t.w >> 1), 30); } s.part(poly([[3, 29], [0, 34], [3, 38]]), S, { r: 1, base: .3 }); s.part(poly([[58, 29], [61, 34], [58, 38]]), S, { r: 1, base: .3 }); }
    return s.outline(); },
  parasol(w = 92, A = 'red', B = 'must', h = 92) { const s = new Px(w + 4, h), cx = w / 2 + 1, H = w * .3, Z = [P[A], P[B]]; s.part(rect(cx - 1, H * .7, 3, h - H * .7 - 2), P.white, { r: 1, base: .55 }); s.part(ell(cx, h - 4, 9, 3), P.stone, { r: 1, base: .6 });
    for (let y = 0; y < H + 6; y++) for (let x = 0; x < w; x++) { const q = Math.min(1, y / H), rw = w / 2 * Math.sqrt(1 - (1 - q) ** 2), u = (x - w / 2 + .5) / rw; if (Math.abs(u) >= 1) continue; const an = (Math.asin(u) / Math.PI + .5) * 7, i = Math.floor(an), f = an - i; if (y > H && y > H + 5 * Math.sin(f * Math.PI)) continue; const r = Z[i % 2], n = r.c.length; let l = .78 - Math.abs(u + .35) * .3 - q * .12 + (f < .14 ? .12 : f > .85 ? -.16 : 0) - (y > H - 1 && y < H + 1 ? .22 : 0); s.set(x + 2, y + 4, r.c[Math.max(0, Math.min(n - 1, Math.round(l * (n - 1))))], r.l); }
    if (SN.v) for (let x = Math.round(w * .2); x < w * .74; x++) { const q = (x - w / 2) / (w / 2), t = H * (1 - Math.sqrt(1 - q * q)); for (let y = t; y < t + 1.4 + fbm(x / 7, 3, w) * 4 * Math.sin((x / w - .2) / .54 * Math.PI); y++) s.set(x + 2, y + 4, P.snow.c[4], P.snow.l); } s.box(cx, 1, 1, 4, P.iron.c[2]); return s.outline(); },
  basin(fill = 'water', w = 34, ramp = 'clay') { const s = new Px(w + 4, 26), cx = w / 2 + 1, y0 = 10; s.part((x, y) => { const q = (y - y0) / 13; return q >= 0 && q <= 1 && Math.abs(x - cx) <= w / 2 * (1 - q * .3); }, P[ramp], { r: 3, k: 1.7, base: .55 }); s.part(ell(cx, y0, w / 2 + .5, 4.6), P[ramp], { r: 1, base: .85 }); s.part(ell(cx, y0 + .6, w / 2 - 2, 3.2), fill === 'water' ? P.sky : P.clay, { r: 1, base: .3 });
    if (fill === 'water') { s.box(cx - 8, y0 - 1, 6, 1, P.white.c[3]); s.part(ell(cx + 2, y0 + .6, 5, 1.7), P.navy, { r: 1, base: .5 }); s.part(poly([[cx + 6, y0], [cx + 10, y0 - 2], [cx + 10, y0 + 3]]), P.navy, { r: 1 }); } else for (const [dx, dy, r] of [[-9, 0, 4.4], [9, 0, 4.4], [-3, -3, 5], [4, -3, 5], [0, 1, 5]]) s.part(ell(cx + dx, y0 - 1 + dy, r, r * .8), P[fill], { r: 2, k: 1.8, base: .55, fn: (x, y) => ((x * 3 + y * 7) % 5 === 0 ? .22 : (x + y * 2) % 7 === 0 ? -.2 : 0) }); return s.outline(); },
  /* 군고구마 통 */
  drum(f = 0) { const s = new Px(56, 66), I = P.iron; for (const x of [12, 40]) s.part(cap(x, 50, x + (x < 26 ? -3 : 3), 62, 2, 1.6), I, { r: 1, base: .5 }); s.part(rect(42, 5, 6, 24), I, { r: 2, base: .6 }); s.part(ell(45, 5, 5, 2.4), I, { r: 1, base: .7 }); s.part(rr(5, 24, 44, 30, 9), I, { r: 4, k: 1.7, base: .52, fn: (x, y) => (fbm(x / 5, y / 5, 8) > .66 ? .12 : 0) }); s.box(8, 38, 38, 1, I.c[0]);
    for (const [x, y, on] of [[14, 32, 0], [27, 32, 1], [40, 32, 0], [14, 46, 1], [27, 46, 0], [40, 46, 0]]) { s.part(ell(x, y, 5, 4.6), on ? P.red : P.tile, { r: 1, base: on ? .55 : .7 }); if (on) { s.part(ell(x, y, 3.4, 3), P.must, { r: 1, base: f % 2 ? .95 : .75, line: false }); s.part(ell(x, y + 1, 2.4, 1.4), P2.sweet, { r: 1, base: .5, line: false }); } else { s.box(x - 2, y, 5, 1, I.c[4]); s.box(x - 2, y + 1, 5, 1, I.c[0]); } }
    s.part(rect(6, 21, 34, 4), P.wood, { r: 1, base: .7 }); for (const [x, y, a] of [[12, 18, .2], [22, 19, -.15], [32, 18, .1], [17, 14, -.2], [27, 14, .25]]) s.part(rot(x, y, 6, 3, a), P2.sweet, { r: 1, k: 1.8, base: .55 }); s.part(rot(22, 10.4, 6, 3.2, -.1), P2.sweet, { r: 1, base: .4 }); s.part(rot(22, 9.6, 4.6, 2, -.1), P.must, { r: 1, base: .85, line: false }); return s.outline(); },
  /* 뻥튀기 기계: 돌림통 + 철망 자루 */
  popper(f = 0) { const s = new Px(92, 58), I = P.iron; s.part(cap(30, 34, 24, 54, 1.8, 1.8), I, { r: 1 }); s.part(cap(62, 34, 68, 54, 1.8, 1.8), I, { r: 1 }); s.part(or(ell(48, 30, 15, 11), rr(56, 24, 14, 12, 3)), I, { r: 5, k: 2, base: .5 }); s.box(40, 23, 7, 1, I.c[4]); s.box(38, 24, 3, 2, I.c[4]); s.part(ell(48, 30, 3, 10.4), P.tile, { r: 1, base: .7 }); s.part(cap(33, 30, 26, 30, 2, 2), I, { r: 1 });
    s.part(ell(74, 28, 6, 6), P.red, { r: 1, base: .5 }); s.part(ell(74, 28, 4.2, 4.2), P.cream, { r: 1, base: .9, line: false }); { const a = -2 + f * .5; s.part(cap(74, 28, 74 + Math.cos(a) * 3, 28 + Math.sin(a) * 3, .5, .5), P.red, { r: 1, base: .2, line: false }); }
    { const a = f / 4 * Math.PI * 2; s.part(cap(26, 30, 26, 30 + Math.sin(a) * 7, 1.2, 1.2), I, { r: 1, base: .8 }); s.part(cap(26, 30 + Math.sin(a) * 7, 21, 30 + Math.sin(a) * 7, 1.6, 1.6), P.wood, { r: 1, base: .7 }); }
    s.part(rr(38, 47, 22, 8, 2), P.stone, { r: 1, base: .5 }); for (const [x, h] of [[43, 5], [49, 8 - f % 2 * 2], [55, 5 + f % 2]]) { s.part(ell(x, 47 - h / 2, 2.4, h / 2 + 1), flat(P.red.c[3]), { line: false }); s.part(ell(x, 48 - h / 3, 1.2, h / 3), flat(P.must.c[3]), { line: false }); } return s.outline(); },
  /* 튀밥 자루 */
  popbag(tie = 'red') { const s = new Px(26, 32); s.part(or(rr(2, 9, 21, 21, 7), poly([[9, 2], [16, 2], [15, 11], [10, 11]])), P.snow, { r: 4, k: 1.4, base: .46 }); for (let i = 0; i < 26; i++) { const x = 5 + Math.floor(hash(i, 1, 5) * 15), y = 13 + Math.floor(hash(i, 2, 5) * 14); s.box(x, y, 2, 2, P[i % 3 ? 'cream' : 'must'].c[3], P.snow.l); s.set(x + 1, y + 1, P.cream.c[1]); } s.box(9, 8, 8, 2, P[tie].c[2], P[tie].l); return s.outline(); },
  /* 짐 자전거 */
  bike() { const s = new Px(92, 66), I = P.iron, F = P.sky, ring = (cx, cy, r) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r && d > r - 2.2; }; for (const cx of [20, 70]) { for (let a = 0; a < 6; a++) for (let q = 2; q < 12; q++) s.set(Math.round(cx + Math.cos(a * 1.047) * q), Math.round(50 + Math.sin(a * 1.047) * q), P.white.c[1], I.l); s.part(ring(cx, 50, 14), I, { r: 1, base: .5 }); s.part(ell(cx, 50, 2, 2), P.white, { r: 1 }); }
    const T = (a, b, c, d, r = 1.3, k = F) => s.part(cap(a, b, c, d, r, r), k, { r: 1, base: .55 }); T(20, 50, 34, 32); T(34, 32, 44, 51); T(20, 50, 44, 51); T(34, 32, 62, 30); T(44, 51, 62, 30); T(62, 24, 70, 50, 1.4, P.white); T(62, 25, 66, 20, 1.2, P.white); T(66, 20, 60, 18, 1.4, I); s.part(rr(27, 27, 14, 4, 2), P.black, { r: 1, base: .6 }); s.part(ell(44, 51, 3.4, 3.4), P.white, { r: 1, base: .5 }); T(44, 51, 48, 57, 1, I); s.box(46, 57, 6, 2, I.c[1]); s.part(ell(69, 25, 3, 3), P.must, { r: 1, base: .8 });
    s.part(rect(2, 32, 28, 3), I, { r: 1, base: .6 }); s.part(rect(3, 17, 25, 15), P.straw, { r: 2, base: .6 }); s.box(3, 22, 25, 1, P.straw.c[0]); s.part(rect(5, 5, 21, 12), P.green, { r: 2, base: .6 }); s.box(5, 9, 21, 1, P.green.c[0]); s.box(5, 13, 21, 1, P.green.c[0]); for (const [x, r] of [[8, 'red'], [14, 'must'], [20, 'red']]) s.part(ell(x + 1, 4.4, 3.2, 3), P[r], { r: 1, k: 1.6 }); s.box(12, 5, 1, 27, P.red.c[1]); s.box(20, 5, 1, 27, P.red.c[1]); s.box(30, 58, 1, 5, I.c[2]); return s.outline(); },
  hen(f = 0, r = 'white') { const s = new Px(30, 28), B = P[r], d = f === 1; s.part(or(poly([[8, 12], [1, 3], [7, 4], [13, 10]]), ell(5, 6, 3, 4)), B, { r: 2, base: .4 }); s.part(ell(13, 15, 8, 6), B, { r: 3, base: .58 }); s.part(rot(11, 15, 5, 3, .3), B, { r: 2, base: .42 }); const hx = d ? 24 : 21, hy = d ? 17 : 7; s.part(cap(17, 13, hx, hy, 3.4, 2.8), B, { r: 2, base: .6 }); s.part(or(ell(hx - 1, hy - 3.4, 2, 1.8), ell(hx + 1, hy - 3, 1.6, 1.6)), P.red, { r: 1, base: .6 }); s.box(hx + 3, hy, 2, 1, P.must.c[2], P.must.l); s.set(hx + 3, hy + 1, P.must.c[1], P.must.l); s.box(hx + 1, hy + 2, 2, 2, P.red.c[2], P.red.l); s.set(hx + 1, hy - 1, C.ink); for (const x of [11, 15]) { s.box(x, 21, 1, 4, P.must.c[1], P.must.l); s.box(x, 25, 3, 1, P.must.c[1], P.must.l); } return s.outline(); },
  /* 장기판과 평상 */
  janggi() { const s = new Px(120, 32); s.part(poly([[8, 5], [110, 5], [118, 20], [1, 20]]), P.wood, { r: 1, base: .68, fn: (x, y) => ((x + (20 - y) * .4) % 17 < 1 ? -.3 : 0) }); s.part(rect(1, 20, 117, 5), P.wood, { r: 1, base: .4 }); for (const x of [8, 106]) s.part(rect(x, 25, 5, 6), P.wood, { r: 1, base: .3 }); return s.outline(); },
  board() { const s = new Px(34, 22); s.part(poly([[5, 1], [28, 1], [32, 12], [1, 12]]), P.straw, { r: 1, base: .85 }); s.part(rect(1, 12, 32, 4), P.wood, { r: 1, base: .5 }); for (let i = 1; i < 5; i++) for (let y = 2; y < 12; y++) s.set(Math.round(16.5 + (i - 2.5) * (4.6 + y * .16)), y, P.straw.c[1]); for (const y of [3, 6, 9]) s.box(5, y, 24, 1, P.straw.c[1]); for (const [x, y, r] of [[8, 3, 'red'], [15, 5, 'red'], [22, 3, 'red'], [11, 9, 'green'], [18, 8, 'green'], [25, 9, 'green']]) { s.box(x, y - 1, 3, 3, P.cream.c[3], P.wood.l); s.set(x + 1, y, P[r].c[2], P.wood.l); } for (const x of [4, 27]) s.part(rect(x, 16, 3, 4), P.wood, { r: 1, base: .3 }); return s.outline(); },
  stool(r = 'coral') { const s = new Px(20, 20); s.part(poly([[3, 5], [17, 5], [18, 18], [14, 18], [13, 11], [7, 11], [6, 18], [2, 18]]), P[r], { r: 2, base: .5 }); s.part(ell(10, 5, 8, 3), P[r], { r: 1, base: .8 }); s.box(8, 4, 4, 1, P[r].c[0]); return s.outline(); },
  greens(r = 'leaf') { const s = new Px(22, 16); for (const [x, y] of [[6, 9], [15, 9], [10.5, 6], [10.5, 11]]) s.part(ell(x, y, 4.8, 3.8), P[r], { r: 2, k: 1.9, base: .55, fn: (a, b) => ((a * 3 + b * 5) % 7 === 0 ? .25 : 0) }); return s.outline(); },
  /* 비 오는 날: 우산, 파란 천막, 덮어 둔 기계 */
  umbrella(A = 'red', B) { const w = 46, s = new Px(w + 4, 46), H = 15, Z = [P[A], P[B || A]]; s.part(rect(w / 2 + 1, 12, 2, 28), P.iron, { r: 1, base: .7 }); s.part(cap(w / 2 + 2, 40, w / 2 + 6, 40, 1.2, 1.2), P.wood, { r: 1 }); for (let y = 0; y < H + 4; y++) for (let x = 0; x < w; x++) { const q = Math.min(1, y / H), rw = w / 2 * Math.sqrt(1 - (1 - q) ** 2), u = (x - w / 2 + .5) / rw; if (Math.abs(u) >= 1) continue; const an = (Math.asin(u) / Math.PI + .5) * 5, i = Math.floor(an), f = an - i; if (y > H && y > H + 3 * Math.sin(f * Math.PI)) continue; const r = Z[i % 2], n = r.c.length; s.set(x + 2, y + 3, r.c[Math.max(0, Math.min(n - 1, Math.round((.76 - Math.abs(u + .35) * .34 + (f < .14 ? .12 : f > .84 ? -.18 : 0) - (y > H - 1 ? .16 : 0)) * (n - 1))))], r.l); } s.box(w / 2 + 1, 0, 2, 3, P.iron.c[2]); return s.outline(); },
  tarp(w = 116, h = 84, r = 'sky') { const s = new Px(w + 6, h), R = P[r]; for (const x of [6, w - 4]) s.part(rect(x, 12, 3, h - 14), P.stone, { r: 1, base: .6 }); for (let x = 0; x < w; x++) { const q = x / w, sag = Math.sin(q * Math.PI) * 5, t = 4 + sag; for (let y = t; y < 22 + sag * .6 + Math.sin(x / 7) * 1; y++) { const l = .7 - (y - t) / 40 + Math.sin(x / 11 + y / 9) * .12 + (y > 18 + sag * .6 ? -.24 : 0); s.set(x + 3, y | 0, R.c[Math.max(0, Math.min(4, Math.round(l * 4)))], R.l); } if (x % 12 === 2) s.set(x + 3, 20 + sag * .6 | 0, P.white.c[3], R.l); } s.part(ell(w / 2, 9, 15, 2.4), P2.air, { r: 1, line: false }); return s.outline(); },
  covered() { const s = new Px(80, 50); s.part(or(ell(40, 26, 30, 20), poly([[8, 46], [14, 22], [66, 22], [73, 46]])), P.sky, { r: 6, k: 1.6, base: .5, fn: (x, y) => Math.sin(x / 5 + y / 8) * .13 }); for (const y of [26, 37]) for (let x = 8; x < 73; x++) { const Y = Math.round(y + Math.sin((x - 8) / 65 * Math.PI) * 4); if (s.get(x, Y)) { s.set(x, Y, P.must.c[(x >> 1) % 2 + 1], P.must.l); } } s.part(ell(10, 45, 5, 3.4), P.stone, { r: 1 }); s.part(ell(70, 45, 5, 3.4), P.stone, { r: 1 }); return s.outline(); },
  /* 부탁 장: 이름 대신 쪽지를 매단 보자기 보따리 */
  bundle(r = 'purple', v = 'leaf') { const s = new Px(38, 44), B = P[r]; for (const [x, y] of [[13, 11], [24, 10], [18.5, 7]]) s.part(ell(x, y, 6, 5), P[v], { r: 2, k: 1.8, base: .55, fn: (a, b) => ((a * 3 + b * 5) % 7 === 0 ? .2 : 0) }); s.part(or(rr(4, 15, 29, 26, 9), ell(18.5, 32, 16, 10)), B, { r: 4, k: 1.7, base: .54, fn: (x, y) => ((x + y) % 10 === 0 && (x - y + 60) % 5 === 0 ? .4 : 0) }); s.part(rot(11, 15, 7, 3.4, .5), B, { r: 2, base: .7 }); s.part(rot(26, 15, 7, 3.4, -.5), B, { r: 2, base: .62 }); s.part(ell(18.5, 18, 3.6, 3), B, { r: 1, base: .75 }); s.part(poly([[20, 23], [32, 22], [33, 34], [21, 35]]), P.white, { r: 1, base: .92 }); /* 쪽지에는 글 대신 받을 사람을 떠올리게 하는 작은 그림 하나 */
    const B4 = (x, y, w, h, c) => s.box(23 + x, 25 + y, w, h, c); if (r === 'purple') { B4(1, 0, 6, 1, P.red.c[2]); B4(0, 1, 8, 3, P.red.c[1]); B4(0, 4, 8, 1, P.navy.c[2]); B4(2, 5, 4, 2, P.navy.c[2]); } else if (r === 'coral') { B4(0, 1, 9, 5, P.sky.c[1]); B4(1, 2, 2, 2, P.white.c[3]); B4(4, 2, 2, 2, P.white.c[3]); B4(7, 2, 2, 2, P.white.c[3]); B4(1, 6, 2, 2, P.black.c[1]); B4(6, 6, 2, 2, P.black.c[1]); } else if (r === 'sky') { B4(3, 0, 2, 2, P.black.c[1]); B4(2, 2, 4, 2, P.black.c[1]); B4(1, 4, 6, 3, P.black.c[1]); B4(3, 4, 2, 3, P.leaf.c[2]); } else if (r === 'must') { B4(3, 0, 3, 1, P.must.c[2]); B4(1, 1, 3, 2, P.must.c[2]); B4(0, 3, 3, 2, P.must.c[2]); B4(1, 5, 3, 2, P.must.c[2]); B4(3, 7, 4, 1, P.must.c[2]); } else { B4(3, 0, 2, 2, P.must.c[2]); B4(2, 2, 4, 1, P.pink.c[2]); B4(2, 3, 4, 5, P.sky.c[2]); } return s.outline(); },
  /* 한 상 장: 나물 접시·국 냄비·파전 채반 (바구니와 같은 62×45 칸) */
  dish(k) { const s = new Px(62, 45); if (k === 'namul') { s.part(ell(31, 34, 24, 8), P.white, { r: 2, base: .7 }); s.part(ell(31, 32.6, 20, 5.6), P.sky, { r: 1, base: .7, line: false }); for (const [x, y, q, r] of [[18, 28, 7, 'leaf'], [44, 28, 7, 'lime'], [31, 24, 9, 'leaf'], [25, 30, 7, 'green'], [38, 30, 7, 'leaf']]) s.part(ell(x, y, q, q * .74), P[r], { r: 2, k: 1.8, base: .52, fn: (a, b) => ((a * 5 + b * 3) % 7 < 2 ? .16 : (a + b * 2) % 6 === 0 ? -.18 : 0) }); for (let i = 0; i < 12; i++) s.set(16 + hash(i, 1, 4) * 30, 20 + hash(i, 2, 4) * 11, P.cream.c[3]); }
    if (k === 'soup') { s.part((x, y) => ell(31, 26, 25, 17)(x, y) && y > 22, P.must, { r: 5, k: 1.7, base: .5 }); s.part(ell(31, 22, 25, 6), P.must, { r: 1, base: .8 }); s.part(ell(31, 22.6, 21.5, 4.2), P.clay, { r: 1, base: .75 }); for (const [x, y] of [[20, 22], [28, 24], [36, 21], [43, 23], [31, 21]]) { s.box(x, y, 4, 1, P.leaf.c[3]); s.set(x + 1, y - 1, P.lime.c[3]); } for (const [x, y] of [[24, 21], [39, 24]]) s.box(x, y, 3, 2, P.cream.c[3]); for (const d of [-1, 1]) s.part(ell(31 + d * 27, 25, 3, 3.6), P.must, { r: 1, base: .4 }); }
    if (k === 'pajeon') { s.part(ell(31, 34, 28, 9), P.straw, { r: 2, base: .55, fn: (x, y) => ((x + y) % 4 === 0 ? -.14 : 0) }); for (const [x, y] of [[29, 32], [32, 27], [30, 22]]) { s.part(ell(x, y, 20, 6.4), P.must, { r: 3, k: 1.7, base: .6, fn: (a, b) => (fbm(a / 4, b / 3, x) > .64 ? -.24 : 0) }); for (let i = 0; i < 6; i++) { const X = x - 14 + i * 5, Y = y - 2 + (i % 3) * 1.6; for (let q = 0; q < 5; q++) s.set(X + q, Y + q * .4, P.leaf.c[2 + (q & 1)]); } s.dots([[x - 6, y + 1], [x + 8, y - 1], [x + 9, y - 1]], P.red.c[2]); } } return s.outline(); },
  plate(v = 'must') { const s = new Px(16, 10); s.part(ell(7.5, 6, 6.6, 2.8), P.white, { r: 1, base: .8 }); s.part(ell(7.5, 4.6, 4, 2.2), P[v], { r: 1, base: .7 }); return s.outline(); },
  /* 두레상: 둘러앉아 나눠 먹는다 */
  soban() { const s = new Px(64, 30); for (const x of [13, 47]) s.part(rr(x, 14, 4, 13, 1), P.wood, { r: 1, base: .3 }); s.part(ell(31, 13, 30, 9), P.brown, { r: 2, base: .4 }); s.part(ell(31, 10.6, 30, 8.6), P.wood, { r: 2, base: .7 }); for (const [x, y, v] of [[14, 9, 'leaf'], [31, 13, 'must'], [48, 9, 'coral'], [31, 6, 'lime']]) { s.part(ell(x, y, 7, 3), P.white, { r: 1, base: .8 }); s.part(ell(x, y - 1, 4.6, 2.2), P[v], { r: 1, base: .7 }); } return s.outline(); },
  cushion(r = 'red') { const s = new Px(30, 14); s.part(ell(14.5, 7, 13.5, 5.6), P[r], { r: 3, k: 1.6, base: .56 }); s.part(ell(14.5, 6.4, 7, 2.6), P[r], { r: 1, base: .8, line: false }); s.box(14, 6, 2, 1, C.gold); return s.outline(); },
  /* 개나리 덤불 */
  forsythia(w = 58, h = 34, seed = 1) { const s = new Px(w, h); for (let i = 0; i < 11; i++) { const a = -2.7 + i * .22, l = h * (.75 + hash(i, 1, seed) * .3); let x = w / 2 + (i - 5) * 1.4, y = h - 2, d = a; for (let q = 0; q < l; q++) { x += Math.cos(d); y += Math.sin(d); d += Math.cos(a) * .035; s.set(x, y, P.wood.c[2], P.wood.l); if (q > 4 && hash(q, i, seed) > .12) { const X = Math.round(x + (hash(q, i, 2) - .5) * 6), Y = Math.round(y + (hash(q, i, 3) - .5) * 5); s.dots([[X, Y - 1], [X - 1, Y], [X + 1, Y], [X, Y + 1]], P.must.c[hash(q, i, 4) > .35 ? 3 : 2], P.must.c[1]); s.set(X, Y, P.must.c[hash(q, i, 5) > .3 ? 4 : 1], P.must.c[1]); } } } return s.outline(); },
  /* 고무신·장화 진열 */
  shoes() { const s = new Px(82, 24); ['white', 'pink', 'sky', 'red', 'must', 'green'].forEach((r, i) => { const x = 3 + i * 13; for (const d of [0, 5]) { s.part(rr(x + d, 4 + d, 7, 9, 2), P[r], { r: 1, base: .62 }); s.box(x + d + 2, 5 + d, 3, 2, P.black.c[0], P[r].l); } }); return s.outline(); },
  fly(f = 0, veg) { const s = new Px(48, 44); if (veg) { const v = Goods[veg](); for (let y = 0; y < 30; y += 2) for (let x = 0; x < 30; x += 2) { const c = v.get(x, y) || v.get(x + 1, y); if (c) s.set(33 + x / 2 - 2, 24 + y / 2, c, v.o[y * 30 + x]); } } // 나는 까치
    const w = [-14, -3, 9][f]; s.part(poly([[24, 20], [15, 20 + w * .9], [10, 19 + w * 1.05], [13, 24]]), P.navy, { r: 1, base: .35 }); s.part(cap(15, 24, 3, 28, 2.4, 1.3), P.navy, { r: 1, base: .55 }); s.part(rot(24, 22, 10, 5, -.12), P.black, { r: 3 }); s.part(rot(27, 25, 6, 2.8, -.1), P.white, { r: 1, base: .8 }); s.part(ell(34, 18, 4.6, 4.2), P.black, { r: 2 }); s.part(poly([[37, 16], [44, 19], [37, 21]]), P.iron, { r: 1 }); s.box(35, 16, 2, 1, P.white.c[3]);
    s.part(poly([[28, 20], [22, 20 + w], [13, 18 + w * 1.25], [17, 23]]), P.navy, { r: 2, base: .62 }); s.part(poly([[26, 20], [21, 20 + w * .62], [18, 20 + w * .5], [21, 22]]), P.white, { r: 1, base: .8 }); return s.outline(); },
};
Object.assign(CAST, {                                           // 장터에만 나오는 사람. cook 은 게임의 국밥집 사장(흰 두건·콧수염·남색 옷·흰 앞치마)과 맞춤
  cook: { skin: 'tan', hair: 'black', hat: { k: 'towel', c: 'white' }, top: 'navy', apron: 'white', bottom: 'brown', turn: -1, wd: 8, tor: 15, stache: 'black', eyes: 'smile', mouth: 'flat', armL: [-11, 6, -14, 9] },
  party: { hair: 'black', hs: 'perm', top: 'red', flower: 'must', apron: 'must', bottom: 'purple', eyes: 'smile', mouth: 'grin', wd: 8 },
  bride: { hair: 'brown', hs: 'bun', top: 'straw', scarf: 'red', bottom: 'navy', shoe: 'red', turn: -1, wd: 6, leg: 10, extra: bag(8, 11, 'cream', 1) },
  halmoni: { hair: 'silver', hs: 'bun', top: 'leaf', bottom: 'purple', print: 'pink', glass: 1, old: 1, pant: 3.4, cuff: 2.4, shoe: 'white', leg: 7, tor: 13, turn: 1 },
  popper: { skin: 'tan', hair: 'black', hat: { k: 'towel', c: 'must' }, top: 'purple', vest: 'brown', bottom: 'navy', wd: 8, turn: 1, stache: 'black', mouth: 'grin', armL: [-9, 7, 4, 10], armR: [10, 6, 15, 9] },
  earkid: { hair: 'brown', hs: 'bob', top: 'must', bottom: 'purple', shoe: 'red', leg: 5, tor: 11, wd: 6, hw: 7.8, hh: 7.2, turn: 1, eyes: 'smile', mouth: 'o', armL: [-10, -1, -10, -6], armR: [11, -1, 11, -6] },
  namul: { hair: 'silver', hs: 'short', hat: { k: 'scarf', c: 'coral' }, top: 'green', quilt: 1, bottom: 'purple', print: 'pink', shoe: 'white', old: 1, eyes: 'smile', wd: 7, tor: 13, armL: [-10, 6, -10, 11], armR: [10, 5, 14, 8] },
  jg1: { hair: 'silver', hat: { k: 'flat', c: 'purple' }, top: 'navy', coat: 1, bottom: 'stone', turn: 1, old: 1, stache: 'silver', brow: 'silver', mood: 'firm', mouth: 'flat', wd: 7, tor: 13, armL: [-7, 7, 2, 11], armR: [10, 5, 13, 7] },
  jg2: { skin: 'tan', hair: 'silver', top: 'red', quilt: 1, scarf: 'cream', bottom: 'brown', turn: -1, old: 1, brow: 'silver', eyes: 'smile', mouth: 'grin', wd: 7, tor: 13, armL: [-9, 5, -12, 8], armR: [8, 8, 0, 12] },
  sweet: { skin: 'tan', hair: 'black', hat: { k: 'knit', c: 'red', p: 'white' }, top: 'green', coat: 3, scarf: 'must', bottom: 'brown', turn: -1, wd: 8, eyes: 'smile', mouth: 'open', armL: [-10, 4, -15, 1], armR: [10, 7, 8, 11] },
  junho: { hair: 'brown', glass: 1, top: 'white', vest: 'sky', sleeve: 'white', bottom: 'sky', shoe: 'must', turn: 1, wd: 6, leg: 11 },
  jeongho: { skin: 'tan', hair: 'silver', hat: { k: 'cap', c: 'navy' }, top: 'sky', vest: 'navy', bottom: 'navy', shoe: 'black', turn: 1, wd: 8, leg: 10, eyes: 'smile' },
  shopper2: { hair: 'black', hs: 'bob', top: 'purple', coat: 5, scarf: 'white', bottom: 'black', shoe: 'red', turn: 1, wd: 6, leg: 10, extra: bag(-7, 11, 'coral', 1) },
  shoeman: { hair: 'brown', hat: { k: 'cap', c: 'green' }, top: 'sky', zip: 1, bottom: 'navy', wd: 8, turn: 1, stache: 'brown' },
});
/* 주인공: 겨자 털실 모자에 새싹 방울. 도윤: 하늘색 줄무늬 모자 */
CAST.clerk = { ...CAST.clerk, hat: { k: 'knit', c: 'must', p: 'lime' }, extra: (s, q) => { const X = Math.round(q.hc), Y = Math.round(q.hy - 15); s.part(rot(X - 3, Y - 1, 3.4, 1.9, .5), P.lime, { r: 1, base: .7 }); s.part(rot(X + 4, Y - 2, 3.6, 2, -.5), P.lime, { r: 1, base: .85 }); } };
CAST.kid = { ...CAST.kid, hat: { k: 'knit', c: 'sky', p: 'white' }, top: 'coral', scarf: 'white', extra: (s, q) => { for (let y = Math.round(q.hy - 10); y < q.hy - 5; y++) for (let x = Math.round(q.hc - 11); x < q.hc + 12; x++) if (P.sky.c.includes(s.get(x, y)) && (y - Math.round(q.hy - 10)) % 4 < 2) s.set(x, y, P.white.c[x % 3 ? 3 : 2]); } };
CAST.shopper = { ...CAST.shopper, hs: 'bun', scarf: 'pink' };
CAST.fish = { ...CAST.fish, brow: 'black', extra: (s, q) => { for (let x = Math.round(q.hc - 7); x < q.hc + 8; x++) for (let k = 0; k < 2; k++) s.set(x, Math.round(q.hy - 6 + ((x - q.hc) / 7) ** 2 * 1.6) + k, P.pink.c[k ? 1 : 3]); s.part(ell(q.hc + 6, q.hy - 6, 2, 1.8), P.pink, { r: 1, base: .7 }); } };
/* 기획 2판 이름 → 장터 사람 */
for (const [k, v] of Object.entries({ sunja: 'granny', manseok: 'cook', mikyung: 'fish', bonggu: 'popper', doyun: 'kid', jiyoung: 'lady', halmae: 'halmoni', me: 'clerk' })) CAST[k] = CAST[v];
/* 몸짓: person 의 입력만 덮어써서 뽑는다 (공용 함수는 그대로) */
const POSE = {
  /* 좌판 쪽을 보지만 얼굴이 보이는 옆모습 */ side: { back: 0, turn: -1, armR: [9, 7, 9, 12], armL: [-9, 5, -13, 7] },

  /* 기다리는 모습이 저마다 다르다: 앉기, 좌판에 기대기, 쪼그려 고양이 만지기, 턱 괴기, 뒷짐 */
  sit: { sit: 1, turn: 1, armR: [8, 7, 6, 12], armL: [-8, 7, -4, 12] }, sitL: { sit: 1, turn: -1, armR: [8, 7, 4, 12], armL: [-8, 7, -6, 12] }, chin: { sit: 1, turn: 1, armR: [9, 9, 7, 1], armL: [-8, 7, 2, 11] }, chinL: { sit: 1, turn: -1, armR: [8, 7, -2, 11], armL: [-9, 9, -7, 1] },
  pet: { sit: 1, turn: 1, armR: [9, 6, 15, 10], armL: [-8, 7, 2, 11], eyes: 'smile', mouth: 'open' }, petL: { sit: 1, turn: -1, armL: [-9, 6, -15, 10], armR: [8, 7, -2, 11], eyes: 'smile', mouth: 'open' },
  eat: { sit: 1, turn: 1, eyes: 'smile', mouth: 'grin', mood: '', armR: [9, 7, 9, 3], armL: [-8, 7, 2, 10] }, eatL: { sit: 1, turn: -1, eyes: 'smile', mouth: 'grin', mood: '', armL: [-9, 7, -9, 3], armR: [8, 7, -2, 10] }, eatF: { sit: 1, turn: 0, eyes: 'smile', mouth: 'open', mood: '', armL: [-9, 7, -4, 10], armR: [9, 7, 5, 6] },
  lean: { back: 1, turn: 1, lean: 2, armR: [9, 1, 14, -1], armL: [-9, 7, -7, 11] }, leanL: { back: 1, turn: -1, lean: 2, armL: [-9, 1, -14, -1], armR: [9, 7, 7, 11] },
  look:  { back: 1, turn: -1 }, lookR: { back: 1, turn: 1 }, point: { back: 1, turn: 1, armR: [10, 3, 15, -2], armL: [-9, 7, -7, 11] },
  /* 받기 3장: 두 손 뻗기 → 품에 안기 → 번쩍 들고 웃기 */
  reach: { back: 1, turn: 1, armR: [10, 0, 12, -7], armL: [-10, 0, -9, -8] }, hug: { back: 0, turn: 0, eyes: 'smile', mouth: 'smile', mood: '', armL: [-10, 6, -5, 10], armR: [10, 6, 5, 10] }, lift: { back: 0, turn: 0, eyes: 'smile', mouth: 'grin', mood: '', armL: [-10, -2, -8, -13], armR: [10, -2, 8, -13] },
  joy:   { back: 0, turn: 0, eyes: 'smile', mouth: 'open', mood: '', armL: [-10, 1, -12, -5], armR: [10, 1, 12, -5] }, joy2: { back: 0, turn: 0, eyes: 'smile', mouth: 'open', mood: '', armL: [-11, 3, -14, -1], armR: [11, 3, 14, -1] },
  hold:  { back: 0, turn: 0, eyes: 'smile', mouth: 'smile', mood: '', armL: [-9, 7, -4, 9], armR: [9, 7, 4, 9] },
  sad:   { back: 0, turn: -1, lean: 3, mood: 'worry', mouth: 'flat', eyes: 'dot', armL: [-6, 8, -5, 14], armR: [6, 8, 5, 14] },
  clap0: { back: 0, turn: 0, eyes: 'smile', mouth: 'open', mood: '', armL: [-10, 6, -7, 3], armR: [10, 6, 7, 3] }, clap1: { back: 0, turn: 0, eyes: 'smile', mouth: 'open', mood: '', armL: [-9, 6, -1.6, 4], armR: [9, 6, 1.6, 4] },
  give:  { mood: '', eyes: 'smile', mouth: 'open', armL: [-10, 6, -11, 9], armR: [10, 4, 13, -1] }, oh: { mood: 'worry', mouth: 'open', armL: [-10, -1, -10, -7], armR: [10, -1, 10, -7] },
};
const person0_ = (o, f) => person(o, f);
function* actorG(name, pose) { pose = pose || ''; const k = name + '/' + pose; if (cache[k]) return cache[k]; const o = { ...CAST[name], ...(pose ? POSE[pose] : 0) }, person = o.sit ? sitter : person0_; if (o.back) { const ex = o.extra, sk = P[o.skin || 'skin'], d = o.turn || 1, hr = P[o.hair || 'black']; /* 3/4 뒷모습: 고개를 돌려 볼·눈·코가 보인다 */
  o.extra = (s, q) => { const { hc, hy } = q, X = v => Math.round(hc + d * v); s.part((x, y) => ell(hc + d * 5.4, hy + 2.4, 4.9, 6)(x, y) && y > hy - 3 && (x - hc) * d > 2.6 + Math.max(0, hy + 1 - y) * .5, sk, { r: 2, base: .66, line: false });
    s.box(X(7), Math.round(hy), 1, 3, C.eye); s.set(X(7), Math.round(hy), P.white.c[3]); s.box(d > 0 ? X(6) : X(8), Math.round(hy) - 2, 3, 1, hr.c[0]); s.set(X(10), Math.round(hy) + 2, sk.c[2], sk.l); s.set(X(10), Math.round(hy) + 3, sk.c[1], sk.l); s.box(d > 0 ? X(5) : X(6), Math.round(hy) + 4, 2, 1, P.coral.c[2]); s.dots([[X(8), Math.round(hy) + 6], [X(7), Math.round(hy) + 6], [X(6), Math.round(hy) + 5]], P.red.c[0]);
    if (o.stache) s.dots([[X(9), Math.round(hy) + 5], [X(8), Math.round(hy) + 5], [X(7), Math.round(hy) + 5]], P[o.stache].c[1]); if (o.glass) { s.box(d > 0 ? X(5) : X(8), Math.round(hy) - 1, 4, 1, P.iron.c[0]); s.box(d > 0 ? X(5) : X(8), Math.round(hy) + 3, 4, 1, P.iron.c[0]); s.box(d > 0 ? X(1) : X(5), Math.round(hy), 5, 1, P.iron.c[0]); }
    if (o.hs === 'perm') for (const [x, y] of [[-8, 3], [-9, -1], [-7.6, -5], [5.4, -6.4], [1, -8.4], [-3.6, -8], [-4.6, 5.4], [-4.8, 1], [-3.8, -3.6], [1.4, -4.4]]) s.part(ell(hc + d * x, hy + y, 3.7, 3.5), hr, { r: 2, k: 1.9, lc: hr.l }); s.part(ell(hc + d * .6, hy + 2.6, 2, 2.6), sk, { r: 1, base: .55 }); if (!o.scarf) s.box(Math.round(hc) - 3, Math.round(hy) + 7, 6, 1, sk.c[2]); if (ex) ex(s, q); }; } const pk = s => ({ c: s.wv(), sh: castShadow(s, PF) }); yield; const a = pk(person(o)); yield; const b = pk(person(o, { bob: 1 })); if (o.back) return cache[k] = { idle: [a, b], blink: [a, b] }; yield; const c = pk(person(o, { blink: 1 })); yield; return cache[k] = { idle: [a, b], blink: [c, pk(person(o, { bob: 1, blink: 1 }))] }; }
function actorP(name, pose) { return cache[name + '/' + (pose || '')] || runG(actorG(name, pose)); }
/* ───────── 옆모습 걷기: person 의 옷차림(o)을 그대로 받아 옆에서 본 모습으로 그린다. 오른쪽을 본다(왼쪽은 뒤집기) ───────── */
function personSide(o, f = {}) {
  const s = new Px(PW, PH), cx = 24, walk = f.w !== undefined, bob = f.bob || 0, leg = (o.leg ?? 9) + ((o.leg ?? 9) > 6 ? 2 : 0), tor = o.tor ?? 14, k = (o.wd ?? 7) / 7;
  const hipY = PF - leg, shY = hipY - tor + 2 + bob, bend = (o.old ? 2 : 0) + (o.lean || 0) * .5, hc = cx + 1.4 + bend, hy = shY - 8, sk = P[o.skin || 'skin'], ph = walk ? f.w / 6 * Math.PI * 2 : 0;
  const up = P[o.top], lo = P[o.bottom || 'navy'], shoe = P[o.shoe || 'brown'], slv = P[o.sleeve || o.top], hr = P[o.hair || 'black'], hs = o.hs || 'short', HW = o.hw ?? 8.2, HH = o.hh ?? 7.6, sway = f.sway || 0;
  if (o.pack) s.part(rr(cx - 5 * k - 7, shY + 1, 9, 13, 3), P[o.pack], {});
  /* 팔: 다리와 엇갈려 흔든다. 우산을 들면 앞으로 굽힌다 */
  const arm = (far) => { const sx = cx + bend * .8 + (far ? 1.4 : -.6), sy = shY + 3.6, sw = walk ? Math.cos(ph + (far ? 0 : Math.PI)) * 5.4 : 0, ln = tor < 12 ? 7.4 : 9.6; let ex = sx + sw * .32 - .8, ey = sy + ln * .5, ax = sx + sw + 1, ay = sy + ln - Math.abs(sw) * .16; if (f.hold && !far) { ex = sx + 1.5; ey = sy + 5; ax = sx + 9; ay = sy + 3; }
    s.part(or(cap(sx, sy, ex, ey, 2.8, 2.6), cap(ex, ey, ax + (ex - ax) * .35, ay + (ey - ay) * .35, 2.5, 2.2)), slv, { r: 2, base: far ? .3 : .56 }); s.part(ell(ax, ay, 2.1, 2.1), sk, { r: 1, base: far ? .4 : .64 }); };
  arm(true);
  /* 다리: 무릎이 앞으로 굽고 발끝이 나아가는 쪽을 본다 */
  const pant = o.pant || 2.7, hx = cx + .2;
  for (const n of [1, 0]) { const a = ph + n * Math.PI, fx = walk ? cx + Math.cos(a) * 6 : cx + (n ? 1.6 : -1.2), up1 = walk ? Math.max(0, Math.sin(a)) * 3 : 0, fy = PF - up1, kx = (hx + fx) / 2 + 1 + up1 * .55, ky = (hipY + fy - 3) / 2;
    s.part(or(cap(hx, hipY - 1, kx, ky, pant + .2, pant), cap(kx, ky, fx, fy - 3, pant, o.cuff || pant * .86)), lo, { r: 2, base: n ? .3 : .54 }); s.part(or(ell(fx + 1.6, fy - 1, 3.8, 1.9), rr(Math.round(fx - 2), Math.round(fy - 4), 4, 4, 1)), shoe, { r: 1, base: n ? .4 : .56 }); }
  if (o.print) s.each((x, y, c) => { if (y > hipY - 2 && y < PF - 4 && c && lo.c.includes(c)) { const m = (x * 3 + y * 5) % 13; if (m === 0) return P[o.print].c[3]; if (m === 3) return P[o.print].c[1]; } });
  /* 몸통 */
  const hem = hipY + (o.coat ?? 1), B = 5.2 * k, body = or(poly([[cx - B + bend * .8, shY + 1], [cx + B - .6 + bend, shY + 1], [cx + B + 1.4 + bend * .5, shY + tor * .5], [cx + B + 1, hem], [cx - B - .6, hem]]), rr(Math.round(cx - B + bend * .8), shY - 1, Math.round(B * 2), 6, 3)), inB = (x, y) => body(x, y) && y < hem;
  s.part(body, up, { r: 4, k: 1.7, fn: o.quilt ? (x, y) => ((y - shY) % 4 === 0 ? -.2 : 0) : null });
  const front = cx + B - 1.6 + bend * .8;
  if (o.vest) s.part((x, y) => inB(x, y) && x < front - 1, P[o.vest], { r: 3, k: 1.6 });
  if (o.apron) s.part((x, y) => inB(x, y) && x > cx && y > shY + 5, P[o.apron], { r: 3 });
  if (o.zip) for (let y = shY + 2; y < hem; y++) s.set(front + 1, y, up.l);
  if (o.flower) for (let y = shY + 1; y < hem; y++) for (let x = cx - 9; x <= cx + 9; x++) if (inB(x, y) && s.get(x, y) !== up.l) { const m = (x * 2 + y * 5 + 40) % 14; if (m === 0) s.set(x, y, P[o.flower].c[3]); else if (m === 2 || m === 12) s.set(x, y, P[o.flower].c[2]); }
  arm(false);
  if (o.scarf) { const c = P[o.scarf]; s.part(cap(cx - 3, shY + 1, cx - 9 - Math.abs(sway), shY + 4 + sway, 2, 1.7), c, { r: 1, base: .42 }); s.part(rr(Math.round(hc - 6), shY - 2, 12, 5, 2), c, { r: 1 }); }
  /* 머리: 뒤통수가 넓고 코가 튀어나온 옆얼굴 */
  if (hs === 'bob' || hs === 'long') s.part(or(ell(hc - 2, hy, HW + 1, HH + 1.4), rr(Math.round(hc - HW - 2.6), hy, Math.round(HW + 3), hs === 'bob' ? 10 : 16, 4)), hr, { r: 4, base: .4 });
  if (hs === 'tail') { s.part(cap(hc - 8, hy - 3, hc - 13 - Math.abs(sway), hy + 8 + sway, 3.6, 2), hr, { r: 2 }); s.part(ell(hc - 8.5, hy - 3, 2, 2), P.red, { r: 1 }); }
  if (hs === 'bun') s.part(ell(hc - 8, hy - 5.4, 4, 3.8), hr, { r: 2 });
  const face = or(ell(hc, hy, HW - .3, HH), ell(hc + 1.6, hy + 2.7, HW - 2, HH - 2.2), ell(hc + HW - 1, hy + 2.7, 1.7, 1.5)); s.part(face, sk, { r: 4, k: 1.35, base: .64 });
  { const ex = Math.round(hc + 4), ey = Math.round(hy + 1), dk = C.eye; if (f.blink || o.eyes === 'smile') { s.dots(f.blink ? [[ex - 1, ey + 1], [ex, ey + 1], [ex + 1, ey + 1]] : [[ex - 1, ey + 1], [ex, ey], [ex + 1, ey], [ex + 2, ey + 1]], dk); } else { s.box(ex, ey - 1, 2, 4, dk); s.set(ex, ey - 1, P.white.c[3]); s.set(ex + 1, ey + 2, P.brown.c[2]); }
    const bc = o.brow ? P[o.brow].c[0] : hr.c[0]; s.dots([[ex - 1, ey - 3], [ex, ey - 3], [ex + 1, ey - 3]], bc); s.box(ex - 3, ey + 3, 2, 1, P.coral.c[2]); const mx = Math.round(hc + 5), my = ey + 5; if (o.mouth === 'open' || o.mouth === 'grin') { s.box(mx, my - 1, 3, 1, P.red.c[0]); s.box(mx, my, 2, 1, P.coral.c[1]); } else s.dots([[mx, my - 1], [mx + 1, my], [mx + 2, my]], P.red.c[0]);
    if (o.stache) { const m = P[o.stache]; s.box(mx, my - 2, 4, 1, m.c[1]); s.set(mx - 1, my - 1, m.c[1]); } if (o.old) s.dots([[ex - 2, ey + 2], [mx - 2, my - 1]], sk.c[1]);
    if (o.glass) { const g = P.iron.c[0]; s.box(ex - 1, ey - 2, 4, 1, g); s.box(ex - 1, ey + 3, 4, 1, g); s.box(ex - 2, ey - 1, 1, 4, g); s.box(ex + 3, ey - 1, 1, 4, g); s.box(Math.round(hc - 1), ey, ex - 2 - Math.round(hc - 1), 1, g); } }
  /* 머리카락: 앞머리는 짧게, 옆과 뒤는 귀 뒤로 */
  const cap2 = ell(hc - .8, hy - .8, HW + 1, HH + 1.1), low = hs === 'short' ? 5 : 8;
  if (hs === 'perm') { for (const [x, y] of [[-8, 4], [-9.4, 0], [-8.4, -4.4], [6, -6], [1.4, -8.6], [-4.4, -8], [-5, 1], [-5, -3.6], [2, -5.6]]) s.part(ell(hc + x, hy + y, 3.7, 3.5), hr, { r: 2, k: 1.9, lc: hr.l }); }
  else { s.part((x, y) => cap2(x, y) && (y < hy - 3.6 + (x > hc + 4 ? (x - hc - 4) * .9 : 0) + (x * 7 % 5 < 2 ? .8 : -.4) || (x < hc - 1.6 - Math.max(0, y - hy - 1) * .5 && y < hy + low)), hr, { r: 4, k: 1.7 }); if (hs === 'bob' || hs === 'long') s.part(cap(hc - 1.6, hy - 2, hc - 2, hy + (hs === 'bob' ? 7 : 11), 2.4, 2.2), hr, { r: 2 }); }
  if (hs === 'short' || hs === 'bun' || hs === 'tail') s.part(ell(hc - 1.2, hy + 2.6, 1.9, 2.5), sk, { r: 1, base: .5 });
  if (o.hat) { const H = P[o.hat.c]; ({
    cap() { s.part((x, y) => ell(hc - .6, hy - 4, HW + 1.2, HH - .4)(x, y) && y < hy - 3, H, { r: 4, k: 1.7 }); s.part(ell(hc + 9, hy - 3, 6, 1.7), H, { r: 1, base: .36 }); s.part(ell(hc + 5, hy - 6.6, 1.8, 2), P.cream, { r: 1, line: false, base: .8 }); },
    knit() { s.part((x, y) => ell(hc - .4, hy - 3.5, HW + 1.5, HH + .6)(x, y) && y < hy - 4, H, { r: 4, k: 1.7, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part(rr(Math.round(hc - HW - 2), hy - 5, Math.round(HW * 2 + 4), 4, 1.5), H, { r: 1, fn: x => (x % 2 ? -.12 : .1) }); s.part(ell(hc - 1, hy - 12.5, 3.2, 3), P[o.hat.p || 'cream'], { r: 2 }); },
    flat() { s.part((x, y) => ell(hc + .6, hy - 5.5, HW + 2.2, 5)(x, y) && y < hy - 3, H, { r: 3, k: 1.7, fn: (x, y) => ((x + y) % 4 === 0 ? -.14 : 0) }); s.part(ell(hc + 9, hy - 3, 4.6, 1.6), H, { r: 1, base: .35 }); },
    towel() { s.part((x, y) => cap2(x, y) && y < hy - 2.5 && y > hy - 7, H, { r: 2 }); s.part(ell(hc - 9.4, hy - 3, 2.4, 1.8), H, { r: 1 }); },
    straw() { s.part(ell(hc, hy - 4, 14, 3.2), H, { r: 2, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.part((x, y) => ell(hc - .4, hy - 6, 7.6, 6)(x, y) && y < hy - 4, H, { r: 3 }); s.box(hc - 7, hy - 6, 15, 2, P.red.c[1]); },
    scarf() { s.part((x, y) => ell(hc - .6, hy - .6, HW + 1.6, HH + 1.8)(x, y) && (y < hy - 4 || x < hc + .5), H, { r: 3, fn: (x, y) => ((x * 3 + y * 5) % 11 === 0 ? .4 : 0) }); s.part(ell(hc + 3, hy + 9, 3, 2), H, { r: 1 }); } })[o.hat.k]?.(); }
  if (o.extra) o.extra(s, { cx, shY, hy, hc, hem, t: 1 });
  return s.outline();
}
/* 걷기 6장 + 그림자. 우산을 들면 hold */
function* walkSideG(name, hold) { const k = 'side/' + name + (hold ? '/h' : ''); if (cache[k]) return cache[k]; const r = []; for (let i = 0; i < 6; i++) { yield; const s = personSide(CAST[name], { w: i, hold, bob: i % 3 === 1 ? -1 : 0, sway: [0, 1, 1, 0, -1, -1][i] }); r.push({ c: s.wv(), sh: castShadow(s, PF) }); } return cache[k] = r; }
function walkSide(name, hold) { return runG(walkSideG(name, hold)); }
/* ───────── 6. 화면 틀 ───────── */
const flat = c => ({ l: c, c: [c] });
const UI = {
  panel(w, h) { const s = new Px(w, h), W = P.wood; s.part(rr(0, 0, w, h, 4), flat(W.l)); s.part(rr(1, 1, w - 2, h - 2, 3), W, { r: 1, k: 1.4, base: .52, line: false }); s.part(rr(3, 3, w - 6, h - 6, 2), flat(C.paper), { line: false }); s.each((x, y) => { if (x < 3 || y < 3 || x > w - 4 || y > h - 4) return; if (y === 3 || x === 3) return C.paper3; if (y > h - 6) return C.paper2; }); return s; },
  /* 날 표시: 해가 눈금 막대를 따라 간다. q=0 아침 ~ 1 저녁 */
  day(...a) { return runG(UI.dayG(...a)); },
  *dayG(q = .3, label = '여드렛날', night) { const s = UI.panel(118, 44), x0 = 17, w = 84, y0 = 28; q = Math.max(0, Math.min(1, q));
    yield;
    s.part(rr(x0 - 3, y0 - 1, w + 7, 8, 4), flat(P.wood.c[0])); for (let x = 0; x <= w; x++) for (let y = 0; y < 6; y++) { const on = x <= q * w; s.set(x0 + x, y0 + y, on ? P.must.c[y < 1 ? 4 : y < 4 ? 3 : 2] : P.sky.c[y < 1 ? 1 : y < 4 ? 2 : 3]); }
    yield;
    for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + i / 8 * w); s.box(x, y0 + (i % 4 ? 3 : 1), 1, i % 4 ? 3 : 5, i / 8 <= q ? P.must.c[0] : P.sky.l); s.box(x, y0 + 8, 1, i % 4 ? 1 : 3, P.wood.c[1]); }
    yield;
    s.part((x, y) => ell(9, 32, 4, 4)(x, y) && y < 33, P.coral, { r: 1, base: .7 }); s.box(4, 33, 10, 1, P.wood.c[1]); s.part((x, y) => ell(109, 31, 4, 4)(x, y) && !ell(111, 29.6, 3.4, 3.4)(x, y), P.navy, { r: 1, base: .5 });
    yield;
    const sx = Math.round(x0 + q * w), sy = y0 + 2; for (let a = 0; a < 8; a++) s.dots([[sx + Math.round(Math.cos(a * .785) * 7.4), sy + Math.round(Math.sin(a * .785) * 7.4)]], P.must.c[1]); if (night) { s.part(ell(sx, sy, 5.4, 5.4), P.cream, { r: 2, base: .75 }); s.part(ell(sx - 2, sy - 2, 1.4, 1.2), P.cream, { r: 1, base: .4, line: false }); } else s.part(ell(sx, sy, 5.4, 5.4), P.must, { r: 2, base: .8 }); s.box(sx - 2, sy - 1, 1, 2, P.must.l); s.box(sx + 2, sy - 1, 1, 2, P.must.l); s.box(sx - 1, sy + 2, 3, 1, P.must.l);
    yield;
    s.blit(text(label, C.ink, 0), 5, 2); const t = text('장날', C.paper, 0), rb = new Px(t.w + 8, 15); rb.part(rr(0, 0, t.w + 4, 14, 3), P.red, { r: 1, base: .45 }); rb.blit(t, 2, -2); s.blit(rb, 82, 3); return s; },
  btn(k, n = 26) { const s = new Px(n, n + 2), z = n / 26, e = v => Math.round(v * z), W = P.wood; s.part(rr(0, 2, n, n, 5), flat(W.l)); s.part(rr(1, 1, n - 2, n - 2, 5), P[k === 'x' ? 'red' : 'cream'], { r: 1, base: k === 'x' ? .5 : .7, line: false });
    if (k === 'book') { s.part(rr(e(6), e(5), e(14), e(16), 1), P.red, { r: 1 }); s.part(rect(e(9), e(6), e(10), e(13)), P.cream, { r: 1, base: .9 }); for (const y of [9, 12, 15]) s.box(e(11), e(y), e(6), 1, P.cream.c[0]); }
    if (k === 'snd') { s.part(or(rect(e(5), e(10), e(4), e(6)), poly([[e(8), e(10)], [e(14), e(5)], [e(14), e(21)], [e(8), e(16)]])), W, { r: 2, base: .4 }); for (const [r, a] of [[4.4, .8], [7.6, .9]]) for (let q = -a; q <= a; q += .06) { const X = e(12.4) + Math.cos(q) * r * z, Y = e(12.6) + Math.sin(q) * r * z; s.set(Math.round(X), Math.round(Y), W.c[1]); if (n > 30) s.set(Math.round(X) + 1, Math.round(Y), W.c[1]); } }
    if (k === 'x') for (let i = 0; i < e(10); i++) { const w = n > 30 ? 4 : 3; s.box(e(7) + i, e(8) + i, w, 1, P.cream.c[3]); s.box(e(7) + e(10) - 1 - i, e(8) + i, w, 1, P.cream.c[3]); } return s; },
  /* 바구니: 채소마다 한 칸, 남은 단은 점 묶음(최대 8) */
  goods(...a) { return runG(UI.goodsG(...a)); },
  *goodsG(stock = [['spinach', 1], ['naengi', 5], ['radish', 7]]) { const cw = 33, w = stock.length * cw + 58, o = new Px(w, 62); o.blit(UI.panel(w, 48), 0, 14);
    for (const [i, [v, n]] of stock.entries()) { yield; const x = 6 + i * cw, b = Goods.basket(27, 9), g = new Px(34, 46), ic = Goods[v] ? Goods[v]() : UI.mini(v); if (Goods[v]) { g.blit(b, 0, 16); if (n) g.blit(ic, 1, -4 + 2); rim(g, b, 27, 0, 16); g.outline(); } else g.blit(ic, -1, 8); if (!n) g.each((X, Y, c) => { if (!c) return; const [r, gg, bb] = un(c), m = (r + gg + bb) / 3; return (0xff000000 | (m * .5 + 118) << 16 | (m * .5 + 120) << 8 | (m * .5 + 124)) >>> 0; }); o.blit(g, x, 2);
      if (!Goods[v] && v.startsWith('b-')) { if (i) for (let y = 20; y < 57; y += 2) o.set(x - 2, y, C.paper3); continue; } if (i) for (let y = 20; y < 57; y += 2) o.set(x - 2, y, C.paper3); const low = n === 1; for (let k = 0; k < 8; k++) { const X = x + 3 + (k % 4) * 7, Y = 46 + (k >> 2) * 6; if (k < n) { o.box(X, Y, 5, 4, low ? P.red.l : P.leaf.l); o.box(X + 1, Y, 3, 3, low ? P.red.c[2] : P.leaf.c[3]); o.set(X + 1, Y, low ? P.red.c[4] : P.lime.c[3]); } else { o.box(X + 1, Y + 1, 3, 2, C.paper3); } } } yield;
  /* 복주머니와 동전 */ const p = new Px(50, 44), c = Goods.coin(5); for (const [x, y] of [[30, 27], [36, 24], [35, 30], [26, 31]]) p.blit(c, x, y); p.part(or(ell(16, 26, 13.5, 12), poly([[9, 8], [23, 8], [20, 17], [12, 17]])), P.red, { r: 4, k: 1.7 }); p.part(rr(10, 13, 13, 3, 1), P.must, { r: 1, base: .7 }); p.part(cap(21, 15, 25, 21, 1, 1), P.must, { r: 1 }); p.part(ell(16, 27, 4.6, 4.6), P.must, { r: 1, base: .7 }); p.part(ell(16, 27, 2.4, 2.4), P.red, { r: 1 }); p.outline(); o.blit(p, w - 54, 14); return o; },
  /* 한 상 장의 작은 음식 셋 */
  mini(k) { const s = new Px(34, 34); if (k.startsWith('b-')) { const b = Jang.bundle(k.slice(2), 'leaf', 1); for (let y = 0; y < 34; y++) for (let x = 0; x < 32; x++) { const c = b.get(x * 1.2, y * 1.29); if (c) s.set(x + 1, y, c); } return s.outline(C.ink); } if (k === 'rice') { s.part((x, y) => ell(15.5, 15, 11, 13)(x, y) && y > 15, P.white, { r: 3, k: 1.5, base: .62 }); for (let i = 0; i < 6; i++) s.box(7 + i * 3, 21, 2, 1, P.sky.c[1]); s.part(or(ell(15.5, 13, 10.4, 6), ell(15.5, 9.6, 6.6, 4.6)), P.cream, { r: 3, k: 1.5, base: .8, fn: (x, y) => ((x * 3 + y * 5) % 7 === 0 ? -.2 : 0) }); s.dots([[14, 5], [16, 4], [17, 6]], P.leaf.c[3]); }
    if (k === 'namul') { s.part(ell(15.5, 24, 14, 5.6), P.white, { r: 2, base: .75 }); s.part(ell(15.5, 22.6, 11, 3.6), P.sky, { r: 1, base: .6, line: false }); for (const [x, y, q, r] of [[8, 19, 5, 'leaf'], [23, 19, 5, 'lime'], [15.5, 15, 6.4, 'leaf'], [12, 21, 4.6, 'green'], [20, 21.4, 4.6, 'leaf']]) s.part(ell(x, y, q, q * .78), P[r], { r: 2, k: 1.8, base: .54, fn: (a, b) => ((a * 3 + b * 5) % 7 < 2 ? .18 : 0) }); for (let i = 0; i < 7; i++) s.set(7 + Math.floor(hash(i, 1, 4) * 17), 12 + Math.floor(hash(i, 2, 4) * 9), P.cream.c[3]); }
    if (k === 'soup') { for (const d of [-1, 1]) s.part(ell(15.5 + d * 13.6, 17, 2.6, 2.6), P.must, { r: 1, base: .4 }); s.part((x, y) => ell(15.5, 15, 13.4, 14)(x, y) && y > 14, P.must, { r: 4, k: 1.7, base: .58 }); s.part(ell(15.5, 14.6, 13.4, 4.4), P.must, { r: 1, base: .85 }); s.part(ell(15.5, 15, 11, 3), P.brown, { r: 1, base: .6 }); for (const [x, y, r] of [[8, 14, 'leaf'], [13, 16, 'lime'], [18, 13.6, 'leaf'], [22, 15.6, 'lime']]) s.box(x, y, 3, 1, P[r].c[3]); s.box(14, 14, 3, 2, P.cream.c[3]); for (const [x, y] of [[10, 7], [11, 6], [11, 5], [10, 4], [19, 6], [20, 5], [20, 4], [19, 3]]) s.set(x, y, P.white.c[2]); }
    if (k === 'pajeon') { s.part(ell(15.5, 24.6, 15, 5.4), P.straw, { r: 1, base: .45, fn: (x, y) => ((x + y) % 3 ? 0 : -.2) }); for (const y of [22, 19, 16]) { s.part(ell(15.5, y, 12.4, 4.6), P.must, { r: 2, k: 1.5, base: .5 }); } for (let i = 0; i < 9; i++) { const x = 6 + Math.floor(hash(i, 1, 9) * 17), y = 13 + Math.floor(hash(i, 2, 9) * 6); s.box(x, y, 4, 1, P[i % 3 ? 'leaf' : 'red'].c[2]); } }
    return s.outline(); },
  guests(...a) { return runG(UI.guestsG(...a)); },
  *guestsG(names, w, total) { const cw = 24, s = UI.panel(w, 47); yield; s.blit(text('오늘 온 손님', C.redink, 0), 5, 2); const gx = Math.floor((w - total * cw) / 2); for (let i = 0; i < total; i++) { yield; const f = new Px(24, 26), on = names[i], o = CAST[on]; f.part(rr(1, 1, 21, 22, 4), on ? P.sky : P.cream, { r: 1, base: on ? .8 : .3 }); if (on) { const pr = person({ ...o, back: 0, extra: null, tray: null }), hy = PF - (o.leg ?? 9) - ((o.leg ?? 9) > 6 ? 2 : 0) - (o.tor ?? 14) - 6; for (let yy = 0; yy < 21; yy++) for (let xx = 0; xx < 19; xx++) { const c = pr.get(24 - 9 + xx + (o.lean || 0) * (o.turn || 0), hy - 11 + yy); if (c) f.set(2 + xx, 2 + yy, c); } } else f.part(or(ell(11, 10, 5, 5), rr(4, 16, 14, 7, 4)), flat(P.cream.c[1]), { line: false }); s.blit(f.outline(), gx + i * cw, 19); } return s; },
  /* 사정 그림: 한 풍선에 물건 하나만 크게(30×28칸 안). 처음 보는 사람이 물건 이름을 바로 말할 수 있어야 한다 */
  icon(k) { const s = new Px(34, 30), W = P.white;
    /* 젖은 고무신: 빨간 코신 한 짝, 큰 물방울, 웅덩이 */
    if (k === 'shoe') { s.part(ell(16, 27, 15.6, 2.4), P.sky, { r: 1, base: .5, line: false }); s.part(or(poly([[2, 7], [15, 7], [18, 14], [25, 16.5], [30, 20], [31, 24], [2, 24]]), rr(1, 6, 15, 6, 2)), P.red, { r: 3, k: 1.7, base: .52 }); s.part(rr(1, 21, 31, 5, 2), W, { r: 1, base: .8 }); s.box(2, 24, 29, 1, P.sky.c[2]); s.part(ell(8, 7.4, 6.4, 1.8), P.black, { r: 1, base: .15, line: false }); for (const [x, y] of [[14, 11], [16, 14], [19, 16]]) { s.box(x, y, 5, 1, W.c[3]); s.set(x + 4, y - 1, W.c[3]); } s.box(3, 12, 1, 7, P.red.c[4]); for (const [x, y] of [[24, 8], [30, 13]]) { s.part(or(ell(x, y, 2.6, 2.6), poly([[x - 2.2, y - 1], [x, y - 7], [x + 2.2, y - 1]])), P.sky, { r: 1, base: .55 }); s.set(x - 1, y, W.c[3]); } for (const [x, y] of [[4, 27], [14, 28], [25, 27]]) s.box(x, y, 4, 1, W.c[3]); }
    /* 감기: 열난 얼굴 하나. 빨간 코, 콧물, 입에 문 체온계, 이마의 물수건 */
    if (k === 'cold') { s.part((x, y) => ell(16, 14, 14.4, 13.4)(x, y) && y < 20, P.brown, { r: 2, base: .45 }); s.part(ell(16, 16.6, 12.4, 12), P.skin, { r: 4, k: 1.3, base: .66 }); s.part(rr(3, 5, 27, 7, 2), W, { r: 1, base: .85 }); s.box(4, 10, 25, 1, P.sky.c[2]); s.part(ell(7.6, 20, 3.4, 2.6), P.coral, { r: 1, base: .7, line: false }); s.part(ell(24.4, 20, 3.4, 2.6), P.coral, { r: 1, base: .7, line: false }); for (const x of [7, 20]) { s.box(x + 1, 15, 4, 1, C.ink); s.set(x + (x < 15 ? 0 : 5), 16, C.ink); s.set(x + (x < 15 ? 5 : 0), 14, C.ink); } s.part(ell(16, 18.4, 3.4, 2.8), P.red, { r: 1, base: .6 }); s.set(15, 17, W.c[3]); s.box(13, 21, 2, 6, P.sky.c[3], P.sky.l); s.box(18, 21, 2, 4, P.sky.c[3], P.sky.l); s.box(13, 26, 2, 1, W.c[3]); s.box(16, 26, 4, 1, P.red.l); }
    /* 못 자는 밤: 큰 초승달과 말똥말똥한 눈 하나 */
    if (k === 'sleep') { s.part((x, y) => ell(12, 12, 11, 11)(x, y) && !ell(17.6, 8.6, 9.4, 9.4)(x, y), P.must, { r: 2, base: .72 }); s.part((x, y) => { const u = (x - 21) / 11.4; return Math.abs(u) < 1 && Math.abs(y - 20) < 7.4 * (1 - u * u); }, W, { r: 1, base: .9, }); s.part(ell(21, 20, 5.4, 5.4), P.brown, { r: 1, base: .5 }); s.part(ell(21, 20, 2.8, 2.8), P.black, { r: 1, base: .1, line: false }); s.box(18, 17, 2, 2, W.c[3]); for (const [x, y, d] of [[12, 14, -1], [16, 11, -1], [21, 10, 0], [26, 11, 1], [30, 14, 1]]) s.dots([[x, y], [x + d, y - 1]], C.ink); for (const x of [16, 23]) s.box(x, 28, 4, 1, P.purple.c[2]); }
    /* 뜨끈한 국 한 그릇: 뚝배기, 김, 숟가락 */
    if (k === 'pot') { s.part(cap(24, 13, 31, 3, 1.4, 1.4), P.silver, { r: 1, base: .7 }); s.part((x, y) => ell(15, 15, 13.4, 13)(x, y) && y > 14, P.black, { r: 4, k: 1.7, base: .45 }); s.part(ell(15, 14.6, 13.6, 4.2), P.black, { r: 1, base: .7 }); s.part(ell(15, 14.8, 11, 2.9), P.red, { r: 1, base: .55 }); for (const [x, y, r] of [[8, 14, 'leaf'], [13, 15, 'lime'], [18, 13.6, 'leaf']]) s.box(x, y, 4, 1, P[r].c[3]); s.part(rect(13, 15, 4, 3), P.cream, { r: 1, base: .85, line: false }); for (const x of [8, 15, 22]) s.dots([[x, 9], [x + 1, 8], [x + 1, 7], [x + 1, 6], [x, 5], [x - 1, 4], [x - 1, 3], [x, 2]], W.c[2], P.sky.l); }
    /* 걷기 힘든 어르신: 허리 굽은 옆모습 하나와 짚은 지팡이 */
    if (k === 'cane') { s.part(cap(20, 18, 18, 27, 2.6, 2.2), P.brown, { r: 1, base: .35 }); s.part(cap(22, 18, 25, 27, 2.6, 2.2), P.brown, { r: 1, base: .55 }); s.part(or(cap(16, 13, 23, 17, 5.4, 5), ell(18, 12, 6, 4.6)), P.sky, { r: 3, k: 1.5, base: .5 }); s.part(cap(3, 13, 6, 28, 1.2, 1.2), P.wood, { r: 1, base: .65 }); s.part(cap(2, 13, 7, 12.4, 1.3, 1.3), P.wood, { r: 1, base: .7 }); s.part(cap(15, 14, 6, 15, 1.9, 1.7), P.sky, { r: 1, base: .75 }); s.part(ell(5.6, 14.8, 1.9, 1.8), P.skin, { r: 1, base: .7 }); s.part(ell(12, 8, 6.4, 6), P.skin, { r: 3, k: 1.3, base: .66 }); s.part(or((x, y) => ell(13, 6.6, 7, 6)(x, y) && (y < 4.6 || x > 15)), P.silver, { r: 2, base: .75 }); s.box(8, 8, 2, 1, C.ink); s.box(7, 6, 3, 1, P.silver.c[3]); s.box(7, 11, 3, 1, P.silver.c[3]); s.part(ell(5.6, 9.4, 1.4, 1.2), P.skin, { r: 1, base: .5 }); s.box(16, 28, 5, 2, P.black.c[1]); s.box(23, 28, 5, 2, P.black.c[1]); }
    /* 한 손으로 먹는 주먹밥 */
    if (k === 'ball') { s.part(or(cap(16, 8, 8, 21, 6.6, 6.4), cap(16, 8, 24, 21, 6.6, 6.4), cap(8, 21, 24, 21, 6.4, 6.4), poly([[16, 8], [24, 21], [8, 21]])), W, { r: 4, k: 1.2, base: .74, fn: (x, y) => ((x * 3 + y * 7) % 11 === 0 ? -.2 : 0) }); s.part(rr(10, 17, 12, 11, 1), P.green, { r: 1, base: .2 }); s.box(12, 19, 1, 6, P.green.c[1]); s.part(ell(16, 10, 2.6, 2.2), P.red, { r: 1, base: .6 }); }
    /* 빨갛게 무친 한 접시 */
    if (k === 'kimchi') { s.part(ell(16, 23, 15, 5.4), W, { r: 2, base: .75 }); s.part(ell(16, 21.6, 12, 3.6), P.sky, { r: 1, base: .55, line: false }); for (const [x, y, a, r] of [[9, 18, -.4, 'red'], [23, 18, .5, 'red'], [16, 19, 0, 'coral'], [12, 13, .3, 'red'], [20, 12.6, -.3, 'coral'], [16, 8.6, .1, 'red']]) { s.part(rot(x, y, 7, 3.6, a), P[r], { r: 2, k: 1.8, base: .5 }); s.box(x - 3, y - 1, 5, 1, P.cream.c[3]); } for (const [x, y] of [[10, 16], [21, 16], [15, 12], [18, 6]]) s.box(x, y, 2, 1, P.lime.c[2]); }
    if (k === 'bus') { s.part(rr(1, 5, 31, 19, 4), P.sky, { r: 2, base: .6 }); s.box(1, 17, 31, 2, W.c[3]); for (const x of [4, 12, 20]) s.part(rr(x, 8, 7, 7, 1), W, { r: 1, base: .9 }); s.part(rr(27, 8, 4, 12, 1), P.navy, { r: 1, base: .5 }); s.part(ell(3, 21, 1.6, 1.6), P.must, { r: 1, base: .9 }); for (const x of [8, 24]) { s.part(ell(x, 25, 4, 4), P.black, { r: 1 }); s.part(ell(x, 25, 1.6, 1.6), P.silver, { r: 1, base: .8, line: false }); } }
    if (k === 'baby') { s.part(rr(8, 10, 17, 19, 4), W, { r: 2, base: .85 }); s.part(rr(9, 17, 15, 11, 3), P.cream, { r: 2, base: .85, line: false }); s.part(rr(8, 7, 17, 5, 2), P.pink, { r: 1, base: .6 }); s.part(or(ell(16.5, 4, 2.6, 3), rect(13, 5, 7, 3)), P.must, { r: 1, base: .7 }); for (const y of [16, 20, 24]) s.box(20, y, 4, 1, P.coral.c[1]); }
    if (k === 'cake') { s.part(cap(26, 18, 33, 24, 1.8, 1.8), P.wood, { r: 1 }); s.part(ell(15, 17, 14.6, 10), P.black, { r: 2, base: .5 }); s.part(ell(15, 15.6, 11.6, 7.4), P.must, { r: 2, k: 1.5, base: .6 }); for (const [x, y] of [[7, 13], [14, 10], [19, 15], [9, 18], [15, 20]]) s.box(x, y, 6, 1, P.green.c[1]); for (const [x, y] of [[13, 14], [20, 12], [16, 17]]) s.box(x, y, 2, 2, P.red.c[2]); }
    if (k === 'talk') for (const x of [7, 16, 25]) s.part(ell(x, 15, 3.4, 3.4), P.wood, { r: 1, base: .5 });
    return s.outline(C.ink); },
  /* 사정 말풍선 42×40 + 꼬리. 채소(크림색)와 달리 연한 하늘 바탕. 'n-버스' 처럼 쪽지에서 온 사정은 모서리가 접힌다 */
  say(kind, tail = 0) { const SKY1 = P.snow.c[2];
    const note = kind.startsWith('n-'), s = new Px(46, 52), body = q => or(rr(1 + q, 1 + q, 42 - q * 2, 40 - q * 2, 7 - q), poly([[16 + tail + q, 39], [27 + tail - q, 39], [21 + tail * 2, 49 - q * 1.6]])); s.part(body(0), flat(P.navy.c[1])); s.part(body(1.6), flat(P.snow.c[4]), { line: false }); s.part((x, y) => rr(4, 4, 36, 34, 5)(x, y) && y < 38, flat(SKY1), { line: false }); if (note) { s.part(poly([[33, 3], [41, 3], [41, 11]]), flat(P.sky.c[3]), { line: false }); s.part(poly([[33, 3], [33, 11], [41, 11]]), flat(P.cream.c[2]), { line: false }); } s.blit(UI.icon(note ? kind.slice(2) : kind), 5, 6); return s; },
  /* 짧은 말 한 줄(두 줄까지 접힘). 처음 한 번 띄우고 그림으로 접는다 */
  line(str, tail = 0) { let a = str, b = ''; if (str.length > 8) { const c = [...str].map((q, i) => (q === ' ' ? i : -1)).filter(i => i > 0).sort((p, q) => Math.abs(p - str.length / 2) - Math.abs(q - str.length / 2))[0]; if (c) { a = str.slice(0, c); b = str.slice(c + 1); } } const A = text(a, C.ink, 1), B = b ? text(b, C.ink, 1) : null, w = Math.max(A.w, B ? B.w : 0) + 14, h = B ? 36 : 22, s = new Px(w + 2, h + 11), cx = w / 2, t = (x0, x1, x2, y) => poly([[x0, h - 1], [x1, h - 1], [x2, y]]); s.part(or(rr(1, 1, w - 1, h, 7), t(cx - 5 + tail, cx + 5 + tail, cx + tail * 2, h + 9)), flat(P.navy.c[1])); s.part(or(rr(3, 3, w - 5, h - 4, 5), t(cx - 3 + tail, cx + 3 + tail, cx + tail * 2, h + 5)), flat(P.snow.c[4]), { line: false }); s.blit(A, Math.round(cx - A.w / 2) + 1, 3); if (B) s.blit(B, Math.round(cx - B.w / 2) + 1, 17); return s; },
  bubble(veg, hot, tail = 0) { const s = new Px(36, 40), A = flat(hot ? P.red.c[2] : P.wood.c[3]); s.part(or(rr(1, 1, 33, 31, 6), poly([[13 + tail, 30], [22 + tail, 30], [17 + tail * 2, 38]])), A); s.part(hot ? or(rr(3, 3, 29, 27, 4), poly([[15 + tail, 29], [20 + tail, 29], [17 + tail * 2, 34]])) : or(rr(2, 2, 31, 29, 5), poly([[14 + tail, 30], [21 + tail, 30], [17 + tail * 2, 36]])), flat(P.cream.c[3]), { line: false }); s.blit(Goods[veg] ? Goods[veg]() : UI.mini(veg), Goods[veg] ? 3 : 2, Goods[veg] ? 2 : -1); return s.outline(hot ? P.red.l : P.wood.l); },
};
/* ───────── 6-2. 연출 조각: 짧은 프레임을 미리 굽는다 ───────── */
const Fx = (() => { let F; const heart = (r, ramp = 'pink') => { const s = new Px(r * 2 + 5, r * 2 + 5), c = r + 2; s.part((x, y) => { const X = Math.abs(x - c) / r, Y = (y - c) / r; return Y < .1 ? (X - .5) ** 2 + (Y + .25) ** 2 < .34 || (Y > -.12 && X < .5) : X + (Y - .1) * 1.05 < 1.02; }, P[ramp], { r: 2, k: 1.6, base: .5 }); if (r > 3) s.box(Math.round(c - r * .6), Math.round(c - r * .5), r > 7 ? 3 : 2, r > 7 ? 2 : 1, P.white.c[3], P[ramp].l); return s.outline(); };
  const star = (n, ramp) => { const s = new Px(15, 15); for (let i = 0; i <= n; i++) s.dots([[7 - i, 7], [7 + i, 7], [7, 7 - i], [7, 7 + i]], P[ramp].c[i < n / 2 ? 4 : 3], P[ramp].l); if (n > 3) s.dots([[6, 6], [8, 8], [6, 8], [8, 6]], P[ramp].c[3], P[ramp].l); return s; };
  const burst = f => { const s = new Px(34, 26), a = [[17, 2, 0], [7, 5, -1], [27, 5, 1], [3, 13, -2], [31, 13, 2]]; for (const [x, y, d] of a) for (let i = 0; i < (f ? 3 : 5); i++) s.set(Math.round(17 + (x - 17) * (f ? 1 : .55 + i * .1)), Math.round(16 + (y - 16) * (f ? .8 + i * .08 : .55 + i * .1)), P.must.c[f ? 3 : 4], P.must.l); return s.outline(); };
  const feather = () => { const s = new Px(9, 6); s.part(rot(4, 3, 4, 1.6, .4), P.navy, { r: 1, base: .6 }); return s; };
  return { get f() { return F || (F = { heart: [4, 6, 10, 12, 11].map(r => heart(r).wv()), heartS: [4, 6].map(r => heart(r, 'red').wv()), star: [1, 3, 5, 3, 1].map(n => star(n, 'must').wv()), burst: [burst(0).wv(), burst(1).wv()], fly: v => F['fly_' + v] || (F['fly_' + v] = [0, 1, 2, 1].map(i => Jang.fly(i, v).wv())), feather: feather().wv(), cloud: (() => { const s = new Px(30, 17); s.part(or(ell(8, 10, 7, 5), ell(15, 7, 7, 6), ell(22, 10, 6, 5), rect(5, 9, 19, 6)), P.navy, { r: 3, k: 1.5, base: .55 }); return s.outline().wv(); })(), veg: v => F['v_' + v] || (F['v_' + v] = (Goods[v] ? Goods[v]() : v.startsWith('b-') ? Jang.bundle(v.slice(2)) : UI.mini(v)).wv()) }); } }; })();
/* ───────── 7. 장면 ─────────
   좌표는 가운데 화면(PC 640×360, 휴대폰 390×844) 기준, pad 만큼 바깥까지 더 그려 둔다 */
const LAY = {
  pc: { W: 800, H: 456, pad: [80, 48], core: [640, 360], wall: 50, g0: 84, house: [402, -8], pot: [434, 134], cook: [474, 133], my: [304, 74, 214], back: 154, lane: 352, stream: 0,
    stalls: [[-14, 44, 'fish', '생선'], [90, 40, 'bun', '찐만두'], [550, 160, 'fruit', '햇과일'], [-104, 150, 'shoe', '고무신'], [664, 30, 'bun', '찐빵']],
    pole: [[236, 88], [706, 100]], pud: [[128, 178, 30, 6], [470, 196, 26, 6], [214, 300, 24, 5], [610, 276, 30, 6], [-34, 330, 30, 6], [420, 372, 40, 7], [690, 210, 20, 5], [150, 390, 30, 5]],
    tree: [-46, 276], popper: [124, 206], namul: [148, 270], janggi: [500, 280], sweet: [556, 148], hens: [[180, 326, 'white'], [208, 331, 'must'], [446, 312, 'white']],
    props: [['bike', 664, 330], ['jar', 622, 128, 26, 28], ['wood', 246, 106, 4], ['basin', 18, 146, 'water', 34], ['basin', 48, 152, 'water', 28, 'sky'], ['scale', 426, 214], ['basin', 440, 232, 'leaf', 30, 'red'], ['cat', 384, 289], ['crateL', 640, 262], ['jar', -60, 300, 26, 28], ['crateR', -40, 312], ['wood', 706, 396, 3]],
    ui: { btn: 26, gap: 29 } },
  phone: { W: 432, H: 936, pad: [21, 46], core: [390, 844], wall: 146, g0: 180, house: [170, 78], pot: [150, 240], cook: [186, 238], my: [195, 356, 214], back: 292, lane: 694, stream: 742,
    stalls: [[0, 122, 'fish', '생선'], [296, 268, 'bun', '찐만두'], [-4, 278, 'fruit', '햇과일']],
    pole: [[112, 188]], pud: [[250, 262, 28, 6], [130, 336, 24, 5], [338, 420, 22, 5], [40, 560, 24, 5], [206, 640, 34, 6]],
    tree: [292, 806], popper: [48, 486], namul: [80, 652], janggi: [326, 674], sweet: [350, 478], hens: [[104, 604, 'white'], [136, 614, 'must'], [238, 670, 'white']],
    props: [['jar', 356, 226, 26, 28], ['jar', 378, 236, 22, 22], ['jar', 334, 232, 18, 18], ['wood', 118, 216, 3], ['basin', 20, 226, 'water', 34], ['scale', 334, 538], ['basin', 362, 556, 'leaf', 30, 'red'], ['cat', 275, 571], ['menu', 296, 222], ['stool', 218, 236, 'sky'], ['bike', 196, 656], ['crateL', -6, 420], ['jar', 16, 730, 24, 26], ['jar', 40, 738, 20, 20], ['stool', 24, 520, 'coral']],
    ui: { btn: 38, gap: 44 } },
};
for (const L of Object.values(LAY)) { const [X, Y] = L.pad, m = a => [a[0] + X, a[1] + Y, ...a.slice(2)]; for (const k of ['house', 'pot', 'cook', 'my', 'tree', 'popper', 'namul', 'janggi', 'sweet']) L[k] = m(L[k]); for (const k of ['stalls', 'pole', 'pud', 'hens']) L[k] = L[k].map(m); L.props = L.props.map(([n, x, y, ...r]) => [n, x + X, y + Y, ...r]); for (const k of ['wall', 'g0', 'back', 'lane']) L[k] += Y; if (L.stream) L.stream += Y; }
/* 걷기: personSide 의 보폭(±6px)에 맞춘 빠르기. 한 바퀴 6장에 24px → 발이 안 미끄러진다. */
const WALK = { fps: 7.5, cyc: 24 };
/* 장날 다섯 모습. market(kind, { day: 3|8|13|18|23, …덮어쓸 값 }) 한 함수의 입력
   snow 쌓인 눈 · ice 바닥 눈 · pud 물웅덩이(개수 비율,크기) · grow 풀 · bloom 꽃 · fall 내리는 것 · back/front 행인 · want 말풍선 · goods 내 좌판 위 · sign 간판 글자(놀이하는 사람이 고른 이름을 넣는다) */
/* 날 이름: '스무사흗날'의 '흗'이 작은 글꼴에서 '흔'으로 읽혀, 받침이 쉬운 옛 날짜말로 통일 */
const dayName = n => { const U = ['', '하루', '이틀', '사흘', '나흘', '닷새', '엿새', '이레', '여드레', '아흐레']; return n === 10 ? '열흘' : n === 20 ? '스무날' : n === 30 ? '그믐' : ['초', '열', '스무'][Math.floor(n / 10)] + U[n % 10]; };
const DAYS = {
  3: { amb: '#a3b2ea', air: '#9cbcf2', glow: 1, label: dayName(3), sky: 'winter', snow: .85, ice: .17, pud: [.2, .8], grow: 0, straw: .5, bloom: .1, petals: 0, fall: 'snow', amt: 2, shadow: .3, tint: 'rgba(60,120,255,.045)', back: ['student', 'dad'], front: ['grandpa', 'girl'], goods: 'basket', sign: '할머니 채소' },
  8: { amb: '#bdb8e6', air: '#9cc0f4', glow: 0.85, label: dayName(8), sky: 'winter', snow: .4, ice: -.02, pud: [1, 1.15], grow: .22, straw: 1, bloom: .42, petals: 4, fall: 0, amt: 0, drip: 1, shadow: .36, tint: 0, back: ['student', 'dad', 'shopper2', 'junho'], front: ['grandpa', 'girl', 'bride', 'jeongho', 'student'], look: 1, goods: 'basket', sign: '할머니 채소' },
  13: { amb: '#b6c6e2', air: '#7c98c0', glow: 1.15, label: dayName(13), sky: 'rain', snow: 0, ice: -9, pud: [1, 1.35], grow: .5, straw: .5, bloom: .6, petals: 4, fall: 'rain', amt: 1, drip: 2, shadow: .16, tint: 0, wet: 1, back: ['student'], front: ['jeongho'], umb: 1, goods: 'basket', sign: '할머니 채소' },
  18: { amb: '#ecdfd2', air: '#98d0f2', glow: 0.65, label: dayName(18), sky: 'clear', snow: 0, ice: -9, pud: [.35, .7], grow: .8, straw: .2, bloom: .85, petals: 12, fall: 0, amt: 0, shadow: .4, tint: 0, back: ['dad', 'student', 'junho'], front: ['grandpa', 'girl', 'jeongho'], goods: 'bundle', sign: '할머니 채소' },
  23: { amb: '#f0dcdc', air: '#a4c8f6', glow: 0.7, label: dayName(23), sky: 'clear', snow: 0, ice: -9, pud: [0, 1], grow: 1, straw: 0, bloom: 1, petals: 34, fall: 0, amt: 0, shadow: .38, tint: 'rgba(255,170,215,.08)', back: ['dad', 'shopper2', 'student', 'bride'], front: ['grandpa', 'girl', 'junho'], look: 1, goods: 'dish', sign: '맛보고 가세요' },
};
/* 손님 자리: 줄을 세우지 않는다. [사람, 좌판 가운데에서 가로, 좌판 위에서 발끝까지, 몸짓, 원하는 것, 급함, 말풍선 좌우 밀기, 꼬리]
   원하는 것이 채소 이름이면 채소 그림(처음 온 손님), 그 밖에는 사정 그림(들은 적 있는 손님). seat: mat 멍석 · stool 앉은뱅이 의자 */
/* 끝 칸은 처음 한 번 하는 짧은 말(대본의 말투). 말이 끝나면 그림으로 접힌다 */
const SPOTS = {
  3: [['granny', -44, 200, 'sit', 'spinach', 1, 0, 0, 'stool'], ['uncle', -102, 182, 'chin', 'spinach', 1, -8, 3], ['lady', 56, 190, 'side', 'naengi', 0, 2, -2], ['kid', 104, 212, 'petL', 'radish', 0, 0, 0]],
  8: [['granny', -44, 200, 'sit', 'spinach', 1, 0, 0, 'stool'], ['uncle', -102, 182, 'chin', 'spinach', 1, -8, 3], ['lady', 58, 200, 'side', 'sleep', 0, 0, -1, 0, '밤에 잠이 안 와서요'], ['kid', 108, 212, 'petL', 'radish', 0, 0, 0]],
  13: [['granny', -96, 186, 'chin', 'pot', 0, -10, 3, 'stool', '뜨끈한 국물이 먹고 싶어'], ['uncle', -42, 214, 'lookR', 'shoe', 0, -14, 4, 0, '신발이 다 젖었어'], ['lady', 44, 208, 'side', 'cold', 0, 10, -3, 0, '애가 감기예요'], ['kid', 102, 214, 'chinL', 'sleep', 0, 4, -1, 'stool', '요새 잠이 안 와요']],
  18: [['granny', -104, 180, 'chin', 'kimchi', 0, -8, 3, 0, '빨갛게 무쳐 보려고'], ['uncle', -56, 214, 'chin', 'cane', 0, -4, 1, 'stool', '아버지가 잘 못 걸으세요'], ['lady', 54, 190, 'side', 'ball', 0, 2, -1, 0, '밥을 서서 먹어요'], ['kid', 106, 212, 'petL', 'cold', 0, 0, 0, 0, '할머니가 기침하세요']],
  23: [['granny', -66, 216, 'eat', '=soup', 0, -4, 2], ['uncle', -26, 199, 'eatF', '=pajeon', 0, -10, 3], ['lady', 26, 199, 'eatF', '=namul', 0, 10, -3], ['kid', 66, 216, 'eatL', '=rice', 0, 6, -2]],
};
/* 앞뒤를 나누는 두 손질. dim: 행인·등 돌린 손님은 채도와 대비를 낮추고 검은 외곽선을 갈색으로. bold: 우리 손님 넷은 맨 바깥 한 칸을 가장 짙게 */
const DIM = new WeakMap(), BOLD = new WeakMap();
const redo = (memo, f) => c => { let r = memo.get(c); if (r) return r; r = mk(c.width, c.height); const g = r.getContext('2d'); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); f(d.data, c.width, c.height); g.putImageData(d, 0, 0); memo.set(c, r); return r; };
const dim = redo(DIM, d => { for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const m = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, k = m < 62 ? .34 : .2; for (const [j, v] of [[0, 140], [1, 116], [2, 112]]) d[i + j] = (m + (d[i + j] - m) * .7) * (1 - k) + v * k; } });
const bold = redo(BOLD, (d, w, h) => { const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3], e = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A(x, y) && !(A(x - 1, y) && A(x + 1, y) && A(x, y - 1) && A(x, y + 1))) e.push((y * w + x) * 4); for (const i of e) { d[i] = 24; d[i + 1] = 15; d[i + 2] = 38; } });
const hexN = h => { const v = parseInt(h.slice(1), 16); return (0xff000000 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; };
function* marketG(kind, opt = {}) {
  const se = window.SEASON ? SEASON.at(opt.day || 8) : null, D = { ...DAYS[opt.day || 8], ...(se ? { snow: se.frost, grow: se.grow, straw: se.dry, bloom: se.bloom, petals: se.petals, label: se.label } : 0), ...opt }; SN.v = D.snow;
  yield;
  const L = LAY[kind], { W, H } = L, ents = [], [mx, my, mw] = L.my, phone = kind === 'phone', feet = my + (D.umb ? 221 : 213), gy = L.g0, S = { day: opt.day || 8, sun: .34, stock: D.goods === 'dish' ? [['namul', 4], ['soup', 6], ['pajeon', 5]] : D.goods === 'bundle' ? [['b-purple', 1], ['b-coral', 1], ['b-sky', 1]] : [['spinach', 1], ['naengi', 5], ['radish', 7]] };
  yield;
  let foc = 0; const add = (y, draw, shadow) => ents.push({ y, draw, shadow, i: ents.length, f: foc });
  yield;
  let tm = 0;
  /* 7-1 배경 굽기 */
  yield;
  const lanes = [[L.back + 1, 16], [L.lane - 4, 23]], bays = [[mx, my + 120, mw * .72, 74]];
  yield;
  const zone = (x, y) => Math.max(...lanes.map(([c, h]) => h - Math.abs(y - c) + (vn(x / 17, c, 5) - .5) * 7), ...bays.map(([cx, cy, rx, ry]) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * 60 + 4 + (vn(x / 15, y / 11, 5) - .5) * 16));
  yield;
  const strm = (x, y) => L.stream ? 21 - Math.abs(y - L.stream - Math.sin(x / 60) * 7 - 14) + (vn(x / 15, 1, 8) - .5) * 5 : -99;
  yield;
  const gd = yield* groundG(W, H, gy, zone, (x, y) => { const g = (c, h) => Math.exp(-(((y - c) / h) ** 2)); return Math.max(0, Math.abs(x - mx) / (W / 2) - .5) * .22 + Math.max(0, 1 - (y - gy) / 22) * .24 - g(feet, 34) * .3 - g(lanes[0][0], 16) * .3 - g(lanes[1][0], 24) * .3 + Math.max(0, (y - L.lane - 22) / 30) * .12 - Math.exp(-(((x - mx) / 150) ** 4) - ((y - my - 110) / 74) ** 4) * .4 - .015 + D.ice; }, 3, P2.yard);
  yield* thawG(gd, gy + 6, L.pud.filter((_, i) => hash(i, 77) < D.pud[0]).map(([x, y, a, b]) => [x, y, a * D.pud[1], b * D.pud[1]]), (x, y) => zone(x, y) > -2, 11, D.grow, D.straw);
  yield;
  if (D.wet) { const wetC = c => { const [r, g, b] = un(c); return (0xff000000 | Math.round(b * .82 + 15) << 16 | Math.round(g * .77 + 9) << 8 | Math.round(r * .79 + 6)) >>> 0; }; yield* eachG(gd, (x, y, c) => { if (y < gy || !c) return; const k = fbm(x / 21, y / 2.6, 19); return P.turf.c.includes(c) ? wetC(c) : k > .76 && zone(x, y) > 0 ? P.snow.c[1] : k > .68 && zone(x, y) > 0 ? P.snow.c[0] : wetC(c); }); yield* thawG(gd, gy + 6, L.pud.map(([x, y, a, b]) => [x, y, a * D.pud[1], b * D.pud[1]]), () => true, 11, 0, 0); }
  yield;
  if (L.stream) yield* eachG(gd, (x, y) => { const v = strm(x, y); if (v <= 0) return; if (strm(x, y - 5) <= 0) return P2.yard.c[strm(x, y - 1) <= 0 ? 1 : 0]; if (strm(x, y - 7) <= 0) return P.sky.l; if (v < 3) return P.snow.c[3]; if (v < 5) return P.snow.c[1]; return P.sky.c[fbm(x / 26, y / 5, 31) > .58 ? 2 : fbm(x / 26, y / 5, 31) > .4 ? 1 : 0]; });
  yield;
  const SP = (opt.spots || SPOTS[S.day]).map(([n, dx, dy, pose, want, hot, bx, tl, seat, line]) => ({ n, x: mx + dx, y: my + dy, pose, want, hot, bx, tl, seat, line }));
  yield;
  if (D.goods === 'dish') gd.blit(stripeMat(178, 50), Math.round(mx - 90), my + 178); else for (const p of SP) if (p.seat) gd.blit(mat(44, 14), Math.round(p.x - 23), p.y - 9); /* 한 상 날은 둘러앉는 돗자리, 다른 날은 앉은 사람 밑에만 작은 멍석 */
  yield;
  { const c = yield* ridgesG(W, L.wall + 14, 4, phone ? 0 : 1, D.sky, D.bloom >= 1); yield; gd.blit(c, 0, 0); yield; const h = yield* hamletG(W, 74, 6, D.bloom >= 1 ? 2 : D.bloom > .5 ? 1 : 0); yield; gd.blit(h, 0, L.wall - 62); yield; const w = yield* wallG(W); yield; gd.blit(w, 0, L.wall); }
  yield;
  const hs = yield* gukbapG(), [hX, hY] = L.house;
  yield;
  const shade = f => eachG(gd, (x, y, c) => { if (!c || !f(x, y)) return; const [r, g, b] = un(c); return (0xff000000 | (b * .74 + 26) << 16 | (g * .67 + 14) << 8 | (r * .67 + 14)) >>> 0; });
  yield;
  for (const [x, y] of L.pole) { yield; const p = pole(y - (phone ? 60 : 8)); gd.blit(p, x - 28, y - p.h + 2); }
  yield;
  yield* shade(or(rect(0, L.wall + 38, W, 6), poly([[hX + 12, hY + 126], [hX + 212, hY + 126], [hX + 226, hY + 140], [hX + 34, hY + 140]]))); gd.blit(hs, hX, hY);
  yield;
  for (let i = 0; i < 90 * D.bloom; i++) { const a = hash(i, 11) * 6.28, d = Math.sqrt(hash(i, 12)), x = Math.round(L.tree[0] + 62 + Math.cos(a) * d * 78), y = Math.round(L.tree[1] - 4 + Math.sin(a) * d * 26); if (y > gy) gd.box(x, y, 2, 1, P.pink.c[i % 3 + 1]); }
  yield;
  const bg = yield* cvG(gd);
  /* 7-2 움직이지 않는 것 */
  yield;
  const sprite = (s, x, yFoot, foot = s.h - 2, dy = 0) => { x = Math.round(x); const c = s.wv(), sh = castShadow(s, foot); add(yFoot + dy, g => g.drawImage(c, x, yFoot - foot), g => g.drawImage(sh, x, yFoot)); };
  yield;
  const mid = (s, x, y, foot, dy) => sprite(s, x - s.w / 2, y, foot, dy);
  yield;
  mid(cauldron(), ...L.pot, 41);
  yield;
  const PROP = { jar: (w, h) => [Goods.jar(w, h), h + 4], wood: n => [Goods.wood(n), 33], basin: (...a) => [Jang.basin(...a), 23], bike: () => [Jang.bike(), 64], crateR: () => [Goods.crate(34, 'coral', 1), 28], crateY: () => [Goods.crate(30, 'must'), 28], crateL: () => [Goods.crate(32, 'lime'), 28], cat: () => [Goods.cat(), 22], stool: r => [Jang.stool(r), 18], bench: () => [Goods.bench(), 22], menu: () => [sign('냉이국', { stick: 5, ramp: 'cream' }), 28], scale: () => [Jang.scale(), 51], tub: v => [Jang.heap(v, 3), 46] };
  yield;
  for (const [k, x, y, ...a] of L.props) { yield; const [s, f] = PROP[k](...a); mid(s, x + (k === 'cat' && D.goods === 'dish' ? 26 : k === 'cat' && D.umb ? 30 : 0), y, f); }
  yield;
  if (D.bloom > .6) for (const [x, y, sd] of phone ? [[128, 190, 1], [16, 690, 2], [368, 700, 3], [214, 806, 4]] : [[196, 104, 1], [250, 106, 2], [384, 108, 3], [606, 116, 4], [20, 316, 5], [664, 300, 6], [-50, 120, 7]]) { yield; mid(Jang.forsythia(58, 34, sd), x + L.pad[0], y + L.pad[1], 32); }
  /* 사람 */
  yield;
  const umb = {}, umbC = r => umb[r] || (umb[r] = Jang.umbrella(...r.split('+')).wv()), UR = ['red+cream', 'sky', 'must', 'purple', 'green+lime'];
  yield;
  const drawUmb = (g, r, x, y, tall) => g.drawImage(umbC(r), Math.round(x - 14), Math.round(y - tall - 18));
  yield;
  const people = [];
  yield;
  const stand = (n, X0, y, o = {}) => { const x = X0, sd = hash(x, y, 3) * 9, me = { n, x, y, pose: o.pose, base: o.pose, dy: 0 }; people.push(me); add(y, g => { if (me.off) return; const x = X0 + (me.dx || 0), a = actorP(n, me.pose), q = tm + sd, br = (q % 2.4) > 1.25 ? 1 : 0; if (o.bold) { g.fillStyle = 'rgba(38,26,74,.5)'; g.fillRect(x - 9, y - 4, 19, 1); g.fillRect(x - 12, y - 3, 25, 3); g.fillRect(x - 9, y, 19, 1); } const c0 = ((q % 4.3) < .13 ? a.blink : a.idle)[br].c; g.drawImage(o.bold ? bold(c0) : o.dim ? dim(c0) : c0, x - 24, y - PF - me.dy + (o.low || 0) - (o.hop ? Math.max(0, Math.round(Math.sin(q * 5) * 2)) : 0)); if (o.umb) drawUmb(g, o.umb, x, y - br * 0, o.tall || 48); }, o.noShadow ? null : g => me.off || g.drawImage(actorP(n, me.pose).idle[0].sh, x - 24, y)); return me; };
  /* 행인: 한 길에서는 모두 같은 쪽·같은 빠르기라 서로 겹치지 않는다 */
  yield;
  const spd = WALK.fps / 6 * WALK.cyc;
  yield;
  const parade = (names, y, dir, solo) => { const span = solo ? Math.max(W + 90, names.length * (L.core[0] + 70)) : W + 90, gap = span / names.length; names.forEach((n, i) => { const a = { walk: walkSide(n, !!D.umb) }, pos = () => { const k = Math.floor(tm * WALK.fps) / WALK.fps; return Math.round((((i * gap + 60 + dir * spd * k) % span) + span) % span - 45); }, flip = dir < 0, fr = () => a.walk[Math.floor(tm * WALK.fps + i * 2) % 6];
    const put = (g, c, x) => { if (!flip) return g.drawImage(c, x - 24, y - PF); g.save(); g.translate(x + 24, y - PF); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); };
    add(y, g => { put(g, dim(fr().c), pos()); if (D.umb) drawUmb(g, UR[(i + y) % 5], pos(), y, 50); }, g => g.drawImage(fr().sh, pos() - 24, y));
    if (n === 'grandpa' || n === 'dogman') { const d = Array.from({ length: 6 }, (_, i) => { const s = Goods.dog(i); return { c: s.wv(), sh: castShadow(s, 26) }; }), k = () => d[Math.floor(tm * 9) % 6]; add(y + 2, g => { const X = pos() + 14; g.fillStyle = '#8f2638'; for (let i = 0; i < 12; i++) g.fillRect(X - 5 + i * 2, y - 22 + Math.round(Math.sin(i / 11 * Math.PI) * 3 + i * .5), 2, 1); g.drawImage(k().c, X, y - 24); }, g => g.drawImage(k().sh, pos() + 14, y + 2)); } }); };
  /* 좌판 하나 */
  yield;
  const stallG = function* (x, y, w, sh, A, B, th, fh, opt) { const fr = []; for (let i = 0; i < 4; i++) { const q = opt.tarp ? yield* tarpRoofG(w, sh, 9, i, opt.tarp) : awning(w, sh, 9, A, B, i, opt.sw || 14); yield; fr.push(q.wv()); yield; } const ct = counter(w - 14, th, fh, opt.cloth); yield; const cc = ct.wv(); yield; const ty = y + sh + 5 + opt.pole;
    const pole = new Px(5, opt.pole + th + 12); pole.part(rect(1, 0, 3, opt.pole + th + 10), P.wood, { r: 1, base: .5 }); const pc = pole.outline().wv();
    const dy = opt.back ? 12 : 0; if (opt.back) { const V = P[opt.back], b = new Px(w - 18, opt.pole + 4); b.each((X, Y) => { const f = X % 22, l = f === 0 ? 0 : f < 3 ? 2 : f > 18 ? 0 : 1; return V.c[Y < 8 ? 0 : Math.max(0, l - (Y < 13 && l ? 1 : 0))]; }); const bc = b.wv(); add(ty + 9.5, g => g.drawImage(bc, x + 11, y + sh + 4)); }
    add(ty - 2 + dy, g => { g.drawImage(pc, x + 8, y + sh); g.drawImage(pc, x + w - 8, y + sh); });
    add(ty + th - .5, g => g.drawImage(cc, x + 8, ty), g => { g.fillStyle = SH; const n = opt.back ? 20 : 13; for (let i = 0; i < n; i++) g.fillRect(x + 12 + Math.round(i * 2.4), ty + th + fh + i, w - 10, 1); });
    yield; if (opt.goods) add(ty + th, g => opt.goods(g, x, ty)); add(ty + th + .8, g => g.drawImage(fr[Math.floor(tm * 3.2 + x + 999) % 4], x, y));
    { const sx = x + 11, sw2 = w - 18, sy = y + sh + 8; add(ty + th + .7 + (opt.back ? .6 : 0), g => { for (const [dy, h, a] of (opt.back ? [[0, 6, .46], [6, 6, .3], [12, 6, .16]] : [[0, 9, .46], [9, 8, .3], [17, 7, .16]])) { g.fillStyle = `rgba(38,26,74,${a})`; g.fillRect(sx + Math.round(dy * .3), sy + dy, sw2 - Math.round(dy * .3), h); } }); }
    if (opt.sign) { const sg = sign(opt.sign, { ramp: 'cream', base: .8, ink: P[opt.ink || 'red'].c[0] }), c = sg.wv(); add(ty + th + .9, g => g.drawImage(c, Math.round(x + w / 2 - sg.w / 2 + 1), y + 6)); } /* 차양 앞에 걸어 행인이 글자를 못 가린다 */ return { ty }; };
  yield;
  const fishS = (() => { const s = new Px(20, 11); s.part(poly([[13, 5], [18, 1], [18, 9]]), P.sky, { r: 1 }); s.part(ell(8, 5, 7, 3.4), P.sky, { r: 2, base: .5 }); s.part(ell(8, 6.6, 6, 1.6), P.white, { r: 1, base: .8, line: false }); s.set(4, 4, C.ink); s.box(7, 4, 1, 3, P.sky.l); return s.outline().wv(); })();
  yield;
  const steamer = (() => { const s = new Px(34, 30); for (const y of [18, 10]) { s.part(rr(1, y, 31, 9, 3), P.straw, { r: 2, base: .5, fn: x => (x % 5 === 0 ? -.15 : 0) }); s.box(2, y + 3, 29, 1, P.straw.c[0]); } s.part(ell(16, 9, 15, 4.4), P.straw, { r: 1, base: .3 }); for (const [x, y] of [[8, 7], [16, 5.5], [24, 7], [12, 9], [20, 9]]) { s.part(ell(x, y, 4.6, 3.6), P.white, { r: 2, base: .7 }); s.set(x, y - 2, P.white.c[1]); } return s.outline().wv(); })();
  yield;
  const ice = (() => { const s = new Px(76, 15); s.part(rr(1, 1, 74, 13, 2), P.snow, { r: 2, base: .6 }); for (let i = 0; i < 9; i++) s.box(5 + i * 8, 3 + (i * 5) % 9, 4, 2, P.snow.c[4]); return s.outline().wv(); })();
  yield;
  const shoeS = Jang.shoes().wv();
  yield;
  const steams = [], listG = function* (a, f) { const o = []; for (const [i, q] of a.entries()) { yield; o.push(f(q, i)); } return o; };
  yield;
  const fruits = yield* listG(['red', 'must', 'coral'], r => { const s = new Px(28, 22); s.part(ell(13, 16, 12, 5), P.straw, { r: 1, base: .5 }); for (const [x, y] of [[6, 13], [13, 14], [20, 13], [9.5, 8], [16.5, 8], [13, 3.6]]) { s.part(ell(x, y, 4, 3.7), P[r], { r: 2, k: 1.8, base: .6 }); s.box(x, y - 3, 2, 1, P.leaf.c[1]); } return s.outline().wv(); });
  yield;
  yield;
  for (const [x, y, k, nm] of L.stalls) { yield; const g = yield* stallG(x, y, 98, 20, { fish: 'navy', bun: 'must', fruit: 'green', shoe: 'purple' }[k], { shoe: 'must' }[k] || 'cream', 14, 17, { pole: 30, sign: nm, cloth: { bun: 'coral', fruit: 'must', shoe: 'pink' }[k], goods: (g, X, ty) => { if (k === 'fish') { g.drawImage(ice, X + 11, ty + 1); for (let i = 0; i < 4; i++) { g.drawImage(fishS, X + 14 + i * 18, ty - 2); g.drawImage(fishS, X + 11 + i * 18, ty + 5); } } else if (k === 'bun') { g.drawImage(steamer, X + 12, ty - 16); g.drawImage(steamer, X + 52, ty - 16); } else if (k === 'shoe') g.drawImage(shoeS, X + 10, ty - 8); else fruits.forEach((c, i) => g.drawImage(c, X + 9 + i * 27, ty - 8)); } }); if (k === 'bun') steams.push([x + 28, g.ty - 12, .42], [x + 68, g.ty - 12, .42]) /* 김은 표지 아래에서 그친다 */; stand(k === 'shoe' ? 'shoeman' : k, x + 49, g.ty + 13, { noShadow: 1, low: 4 }); }
  /* 내 좌판: 뒤 천이 있어 뒷길 행인이 가려진다 */
  yield;
  foc = 1; const ty = (yield* stallG(mx - mw / 2, my, mw, 32, 'red', 'cream', 24, 22, { pole: 40, cloth: 'green', tarp: opt.tarp || 'sky', back: 'navy' })).ty, bx = [mx - 70, mx + 18, mx + 70];
  yield;
  const deck = D.goods === 'dish' ? yield* listG(['namul', 'soup', 'pajeon'], k => Jang.dish(k)) : D.goods === 'bundle' ? null : yield* listG([['spinach', 3], ['naengi', 5], ['radish', 3]], a => Jang.heap(...a));
  yield;
  if (!deck) yield* listG([['purple', 'leaf', -84], ['coral', 'lime', -52], ['sky', 'leaf', 10], ['must', 'green', 46], ['pink', 'lime', 82]], ([r, v, dx], i) => { const c = Jang.bundle(r, v).wv(); add(ty + 25, g => { if (S.gone && S.gone[i]) return; g.fillStyle = '#7f4b38'; g.fillRect(mx + dx - 14, ty + 19, 32, 3); if (S.bag) S.bag(g, i, c, mx + dx - 19, ty - 22 + (i % 2) * 2); else g.drawImage(c, mx + dx - 19, ty - 22 + (i % 2) * 2); }); });
  else if (opt.game && D.goods === 'basket') add(ty + 25, g => { for (let i = 0; i < 3; i++) if (S.deck) S.deck(g, i, bx[i], ty); });
  else (yield* listG(deck, s => s.wv())).forEach((c, i) => add(ty + 25, g => { g.fillStyle = '#7f4b38'; g.fillRect(bx[i] - 24, ty + 19, 50, 3); const p = S.pick; g.drawImage(p !== undefined && p !== i ? dim(c) : c, bx[i] - 31, ty - 24 - (p === i ? 3 : 0)); }));
  yield;
  { const h = mk(46, 46), g = h.getContext('2d'); for (const [r, c] of [[22, '#4a5f94'], [19, '#7f98c8'], [15, '#a9bfe2']]) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r)); g.fillRect(23 - w, 23 + y, w * 2, 1); } } add(ty + 10, g => { g.save(); g.beginPath(); g.rect(mx - 60, my + 40, 70, 60); g.clip(); g.drawImage(h, mx - 49, ty - 47); g.restore(); }); }
  const clerk = stand('clerk', mx - 26, ty + 15, { noShadow: 1, low: -8 });
  yield;
  { const sg = cardSign(D.sign), c = sg.wv(); add(ty + 25.2, g => g.drawImage(c, Math.round(mx - sg.w / 2), ty + 27)); }
  yield;
  /* 천막 밑 전구 셋: 비 오는 날과 노을·밤에 켜진다. 밤빛을 입힌 뒤에 다시 찍어 스스로 빛나게 */
  const bulb = (on => { const b = new Px(11, 15); b.box(5, 0, 1, 5, P.navy.c[0]); b.part(rr(3, 4, 5, 4, 1), P.iron, { r: 1 }); b.part(ell(5, 10, 3.6, 3.8), P.must, { r: 1, base: on ? .98 : .5 }); b.box(4, 8, 2, 3, P.white.c[4] || P.white.c[3]); return b.outline().wv(); })(1), BX = [-72, 4, 72];
  const bulbs = g => { g.fillStyle = '#1b1c30'; for (let k = 0; k < 176; k++) { const q = Math.abs(((k + 16) % 76) / 38 - 1); g.fillRect(mx - 88 + k, my + 44 + Math.round((1 - q) * 3), 1, 1); } for (const x of BX) g.drawImage(bulb, mx + x - 5, my + 45); };
  const lit = () => D.umb || S.time === 'dusk' || S.time === 'night'; add(ty + 25.4, g => { if (lit()) bulbs(g); });
  yield;
  const garlic = (() => { const s = new Px(14, 34); s.box(6, 0, 1, 30, P.straw.c[1]); for (let i = 0; i < 5; i++) { s.part(ell(4, 6 + i * 5, 3, 2.8), P.white, { r: 1, base: .7 }); s.part(ell(9, 8 + i * 5, 3, 2.8), P.cream, { r: 1, base: .75 }); } return s.outline().wv(); })(), chili = (() => { const s = new Px(14, 34); s.box(6, 0, 1, 28, P.straw.c[1]); for (let i = 0; i < 6; i++) { s.part(cap(6, 4 + i * 4, 2, 10 + i * 4, 1.6, .6), P.red, { r: 1, base: .5 }); s.part(cap(7, 5 + i * 4, 11, 11 + i * 4, 1.6, .6), P.red, { r: 1, base: .6 }); } return s.outline().wv(); })();
  add(ty + 24.6, g => { g.drawImage(garlic, mx - mw / 2 + 15, my + 42); g.drawImage(chili, mx + mw / 2 - 28, my + 42); });
  yield;
  foc = 0;
  /* 나물 할머니: 돗자리에 앉아 바구니와 고무 대야를 늘어놓았다 */
  yield;
  const sitG = function* (o, x, y, pose2) { const fr = yield* listG([[o, {}], [o, { bob: 1 }], [o, { blink: 1 }], pose2 && [{ ...o, ...pose2 }, {}]], a => { if (!a) return null; const s = person0(...a); return { c: s.wv(), sh: castShadow(s, PF) }; }), sd = hash(x, 5) * 7; add(y, g => { const q = tm + sd, i = pose2 && q % 6 > 4.6 ? 3 : q % 4.1 < .14 ? 2 : (q % 2.6) > 1.4 ? 1 : 0; g.drawImage(fr[i].c, x - 24, y - PF); }, g => g.drawImage(fr[0].sh, x - 24, y)); };
  yield;
  const person0 = (o, f) => sitter(o, f);
  yield;
  { const [x, y] = L.namul, m = new Px(84, 26), B = P.coral; m.each((X, Y) => { const e = Math.min(X, Y, 83 - X, 25 - Y); if ((X < 3 || X > 80) && Y % 3 === 0) return 0; return e < 2 ? B.c[0] : B.c[((X >> 2) + (Y >> 2)) % 2 ? 2 : 1]; }); const mc = m.wv(); add(gy, g => g.drawImage(mc, x - 42, y - 16)); yield; yield* sitG(CAST.namul, x - 14, y - 2, { armR: [10, 2, 14, -3], mouth: 'open' }); yield; mid(Jang.basin('leaf', 26), x + 16, y - 4, 23); mid(Jang.greens('lime'), x + 6, y + 6, 13); mid(Jang.greens('leaf'), x + 28, y + 7, 13); yield; if (D.umb) { const tp = Jang.tarp(130, 70, 'must').wv(); add(y + 9, g => g.drawImage(tp, x - 82, y - 63)); } mid(sign('봄나물', { stick: 2, ramp: 'cream' }), x - 44, y - 12, 25); }
  /* 뻥튀기: 9초마다 한 번 '뻥!' */
  yield;
  const pop = { x: L.popper[0], y: L.popper[1], q: 9 };
  yield;
  { const [x, y] = L.popper, fr = yield* listG([0, 1, 2, 3], i => Jang.popper(i).wv()), s0 = castShadow(Jang.popper(0), 55); yield; if (D.umb) { mid(Jang.covered(), x + 4, y, 48); stand('popper', x - (phone ? 26 : 46), y + 4, { umb: 'green+lime', pose: 'hold' }); } else add(y, g => { const k = tm % 9 > 7.4 ? 0 : Math.floor(tm * 5) % 4; g.drawImage(fr[k], x - 46 + (tm % 9 < .3 ? Math.floor(tm * 30) % 2 : 0), y - 55); }, g => g.drawImage(s0, x - 46, y)); yield; if (!D.umb) stand('popper', x - (phone ? 30 : 36), y - 6); yield; if (!D.umb) mid(Jang.popbag('red'), x + (phone ? 4 : 36), y + (phone ? 30 : 8), 30); if (!D.umb) mid(Jang.popbag('sky'), x + (phone ? 24 : 52), y + (phone ? 34 : 2), 30); if (!phone && !D.umb) stand('earkid', x + 46, y + 30); }
  /* 장기 두는 할아버지 둘 */
  yield;
  { const [x, y] = L.janggi, pt = Jang.janggi(), pc = pt.wv(), ps = castShadow(pt, 30), bd = Jang.board().wv(); yield; const ps0 = Jang.parasol(104, 'straw', 'cream', phone ? 88 : 96); yield; mid(ps0, x + 2, y - 14, phone ? 86 : 94); add(y - 6, g => g.drawImage(pc, x - 60, y - 30), g => g.drawImage(ps, x - 60, y)); yield; yield* sitG(CAST.jg1, x - 34, y - 5, { armR: [10, 3, 17, 5] }); yield; yield* sitG(CAST.jg2, x + 34, y - 5, { mouth: 'open', armL: [-10, 3, -17, 6] }); add(y - 4, g => g.drawImage(bd, x - 17, y - 27)); }
  /* 군고구마 */
  yield;
  { const [x, y] = L.sweet, fr = yield* listG([0, 1], i => Jang.drum(i).wv()), sh = castShadow(Jang.drum(), 62); yield; stand('sweet', x + 34, y - 4); add(y, g => g.drawImage(fr[Math.floor(tm * 4) % 2], x - 28, y - 62), g => g.drawImage(sh, x - 28, y)); if (phone) mid(sign('군고구마', { ramp: 'must', base: .8 }), x - 4, y + 5, 20, .1); else mid(sign('군고구마', { ramp: 'must', base: .8, stick: 4 }), x - 28, L.back + 7, 27); /* 길 앞에 세운 입간판 */ steams.push([x + 17, y - 60, 1.2]); }
  /* 닭 */
  yield;
  if (!D.umb) for (const [x, y, r] of L.hens) { yield; const f = yield* listG([0, 1], i => { const s = Jang.hen(i, r); return { c: s.wv(), sh: castShadow(s, 25) }; }), sd = hash(x, y) * 5, dir = hash(x, 3) > .5, k = () => { const q = (tm + sd) % 3.4; return q > 2 && q < 3 && Math.floor(q * 5) % 2 ? 1 : 0; }; add(y, g => { g.save(); g.translate(dir ? x + 15 : x - 15, y - 25); if (dir) g.scale(-1, 1); g.drawImage(f[k()].c, 0, 0); g.restore(); }, g => g.drawImage(f[0].sh, x - 15, y)); }
  yield;
  foc = 1;
  /* 손님: 저마다 다른 자리에서 다른 몸짓으로 기다린다 */
  yield;
  const cu = SP.map(p => [p.n, p.x, p.want]);
  yield;
  if (D.goods === 'dish') { yield* listG(SP, (p, i) => { const c = Jang.cushion(['red', 'sky', 'must', 'purple'][i]).wv(); add(gy + 1, g => g.drawImage(c, p.x - 15, p.y - 8)); }); yield; const tb = Jang.soban().wv(); add(my + 206, g => g.drawImage(tb, mx - 31, my + 194)); }
  yield;
  yield* listG(SP, (p, i) => { if (p.seat === 'stool') { const c = Jang.cushion(['red', 'sky', 'must', 'coral'][i]).wv(); add(gy + 1, g => g.drawImage(c, p.x - 15, p.y - 5)); } });
  yield;
  const sitH = p => (/^(sit|chin|pet|eat)/.test(p.pose) ? 9 : 0), cs = SP.map((p, i) => stand(p.n, p.x, p.y, { bold: 1, pose: p.pose, umb: D.umb && UR[i], tall: [45, 46, 46, 35][i] - (sitH(p) && p.n !== 'kid' ? 7 : 0) }));
  yield;
  const TOP = { granny: 47, uncle: 51, lady: 49, kid: 44 };
  yield;
  const bub = yield* listG(SP, (p, i) => { const veg = !!Goods[p.want] && p.want.length > 4, dish = p.want[0] === '=', up = TOP[p.n] - (p.n === 'kid' ? 2 : sitH(p)) + (D.umb ? 15 : 0); return veg || dish ? { c: UI.bubble(dish ? p.want.slice(1) : p.want, p.hot, p.tl).cv(), x: p.x - 17 + p.bx, y: p.y - up - (dish ? 31 : 38), i } : { c: UI.say(p.want, p.tl).cv(), x: p.x - 21 + p.bx, y: p.y - up - 49, i, say: p.line && (c => ({ c, x: Math.round(p.x + p.bx - c.width / 2), y: p.y - up - c.height + 1 }))(UI.line(p.line, p.tl).cv()) }; }), told = bub.filter(q => q.say);
  /* 짧은 말은 한 사람씩 2.4초. S.tell(i): 그 손님 말을 다시 · S.quiet = 1: 말 없이 그림만 */
  let tellAt = null, one = null; S.tell = i => { one = { i, t0: null }; };
  yield;
  foc = 0; stand('cook', ...L.cook);
  yield;
  const few = a => (phone ? a.slice(0, D.look ? 3 : 2) : a); for (const n of new Set([...few(D.back), ...few(D.front)])) for (const f of yield* walkSideG(n, !!D.umb)) { yield; dim(f.c); } parade(few(D.back), L.back, 1); parade(few(D.front), L.lane, 1, 1); /* 앞길은 한 번에 한 사람만 */
  /* 붐비는 날: 다른 좌판 앞에도 등 보인 손님 */
  yield;
  if (D.look) { const F = L.stalls.find(s => s[2] === 'fruit'), B = L.stalls.find(s => s[2] === 'bun'); stand('dad', B[0] + 89, B[1] + 97, { pose: 'look', dim: 1 }); stand('student', F[0] + 9, F[1] + 100, { pose: 'lookR', dim: 1 }); }
  yield;
  { const f = L.stalls[0]; stand('shopper', f[0] + 86, f[1] + 94, { pose: 'look', dim: 1, umb: D.umb && 'sky' }); }
  yield;
  const mg = yield* listG([0, 1, 2], i => Goods.magpie(i).wv()); let mgHide = 0;
  yield;
  foc = 1; add(ty + 26, g => { if (mgHide || S.noMag || D.umb) return; const q = tm % 5; g.drawImage(mg[q < .25 || (q > .5 && q < .75) ? 1 : q > 3 && q < 3.3 ? 2 : 0], mx + 46, my - 17); });
  yield;
  foc = 0; { const tr = yield* plumG(150, 150, 4, [40, 148, -1.35, 40, 6], D.bloom), tc = yield* cvG(tr), [x, y] = L.tree; yield; const ts = castShadow(tr, 146); add(y, g => g.drawImage(tc, x, y - 146), g => g.drawImage(ts, x, y)); }
  /* 전깃줄과 장날 깃발 줄 */
  yield;
  const wires = g => { g.fillStyle = '#3b3e57'; const line = (x0, y0, x1, y1, sag) => { let py; for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { const q = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag); g.fillRect(x, Math.min(y, py ?? y), 1, Math.abs(y - (py ?? y)) + 1); py = y; } }; const [p, r] = L.pole, t0 = phone ? 60 : 8; for (const [dx, dy] of [[-18, 8], [18, 8], [-9, 22]]) { line(p[0] + dx - 420, t0 + dy - 20, p[0] + dx, t0 + dy, 18); line(p[0] + dx, t0 + dy, r ? r[0] + dx : p[0] + dx + 460, r ? 8 + dy : t0 + dy - 30, 22); } };
  yield;
  { const c = mk(W, H), g = c.getContext('2d'); wires(g); yield; bg.getContext('2d').drawImage(c, 0, 0); if (hs) { const q = yield* cvG(hs); bg.getContext('2d').drawImage(q, hX, hY); }; }
  yield;
  const [fa, fb, fc, fd] = phone ? [L.pole[0][0], L.wall - 12, hX + 14, hY + 50] : [L.pole[0][0], L.wall - 2, hX + 14, hY + 46], fcol = ['#e84f3f', '#f8c33f', '#3fa551', '#3f97cc', '#f3e4c6'], fdk = ['#8f2638', '#a96722', '#1f5742', '#38689a', '#b89a82'];
  yield;
  const flags = g => { let px = fa, py = fb; for (let x = fa; x <= fc; x++) { const q = (x - fa) / (fc - fa), y = Math.round(fb + (fd - fb) * q + Math.sin(q * Math.PI) * (phone ? 7 : 13) + Math.sin(tm * 1.4 + q * 5) * .6); g.fillStyle = '#4f2a2b'; g.fillRect(x, Math.min(y, py), 1, Math.abs(y - py) + 1); py = y; const k = (x - fa) % 11, i = Math.floor((x - fa) / 11); if (k > 1 && k < 9) { const h = Math.round(8 - Math.abs(k - 5) * 1.9 + Math.sin(tm * 3 + i) * .6); g.fillStyle = (k > 6 ? fdk : fcol)[i % 5]; g.fillRect(x, y + 1, 1, Math.max(1, h)); } } };
  /* 7-3 빛 */
  /* 깊이: 우리 좌판과 앞줄 손님 둘레(k=0)만 제 빛, 멀어질수록 채도·대비를 낮추고 먼 곳엔 옅은 공기 */
  yield;
  const amb = un(hexN(D.amb)), air = un(hexN(D.air)), ss = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }, away = (x, y) => ss((Math.hypot((x - mx) / (mw * (phone ? .74 : .86)), (y - (my + 122)) / (phone ? 150 : 132)) - .72) / .75);
  yield;
  const map = function* (f) { const c = mk(W, H), g = c.getContext('2d'), d = g.createImageData(W, H); yield; for (let y = 0, i = 0; y < H; y++, y % 3 || (yield)) for (let x = 0; x < W; x++, i += 4) { const v = f(x, y); d.data[i] = v[0]; d.data[i + 1] = v[1]; d.data[i + 2] = v[2]; d.data[i + 3] = v[3] * 255; } g.putImageData(d, 0, 0); return c; };
  yield;
  const far = y => ss((my + 70 - y) / (phone ? 190 : 120));
  yield;
  const gMul = yield* map((x, y) => { const k = away(x, y); const F = far(y); return [...amb.map((v, i) => 255 + ((i === 2 ? v + (252 - v) * F : v - 6 * F) - 255) * k), 1]; }), gSat = yield* map((x, y) => [128, 128, 128, .05 * far(y) * away(x, y)]), gAir = yield* map((x, y) => [...air, (phone ? .18 : .24) * far(y)]), gNear = yield* map((x, y) => [...amb.map(v => v * .2), .2 * away(x, y)]);
  yield;
  const near = mk(W, H), ng = near.getContext('2d'), nearY = ty + 25;
  yield;
  const glow = (r, cols) => { const c = mk(r * 2, r * 2), g = c.getContext('2d'); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r + .5, y - r + .5) / r; if (d >= 1) continue; const i = Math.min(cols.length - 1, Math.floor((1 - d) * cols.length)); g.fillStyle = cols[i]; g.fillRect(x, y, 1, 1); } return c; };
  /* 번지는 따뜻한 빛: 둥근 빛 + 바닥에 눕는 빛. 더하기 섞기, 계단 다섯 단 */
  yield;
  const glG = function* (r, k, sy = 1, n = 5) { const w = r * 2, h = Math.ceil(r * 2 * sy), c = mk(w, h), g = c.getContext('2d'), d = g.createImageData(w, h); yield; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!x && y % 24 === 23) yield; const e = Math.hypot(x - r + .5, (y - r * sy + .5) / sy) / r; if (e >= 1) continue; const i = (y * w + x) * 4; d.data[i] = 255; d.data[i + 1] = 156; d.data[i + 2] = 62; d.data[i + 3] = Math.round(k * Math.ceil((1 - e) * n) / n * 255); } g.putImageData(d, 0, 0); return c; };
  yield;
  const GK = D.glow, L0 = [[L.pot[0], L.pot[1] - 12, yield* glG(50, .34 * GK)], [L.pot[0], L.pot[1] + 6, yield* glG(74, .24 * GK, .32)], [hX + 118, hY + 92, yield* glG(62, .28 * GK)], [hX + 62, hY + 84, yield* glG(44, .2 * GK)], [hX + 180, hY + 84, yield* glG(44, .2 * GK)], [hX + 118, hY + 138, yield* glG(96, .24 * GK, .26)]], L1 = [[L.sweet[0] - 2, L.sweet[1] - 28, yield* glG(44, .34 * GK)], [L.sweet[0] - 2, L.sweet[1] + 6, yield* glG(66, .24 * GK, .3)]]; if (!D.umb) L1.push([L.popper[0] + 4, L.popper[1] - 8, yield* glG(34, .36 * GK)], [L.popper[0] + 4, L.popper[1] + 3, yield* glG(52, .28 * GK, .3)]); else L1.push([mx + 6, my + 62, yield* glG(70, .3)], [mx, feet - 34, yield* glG(150, .16, .34)]);
  yield;
  const warm = (g, k, m = 1) => { g.globalCompositeOperation = 'lighter'; for (const [i, [x, y, c]] of (k ? L1 : L0).entries()) { g.globalAlpha = m * (.88 + Math.sin(tm * 6.3 + i * 2.1) * .06 + Math.sin(tm * 11 + i) * .04); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  yield;
  /* 노을·밤: 등불이 닿는 만큼 단계가 오르는 어둠. 노을은 오른쪽 뒤에서 드는 볕(왼쪽은 보랏빛 그늘), 밤은 달빛 바탕에 등불만 따뜻하게. 단계표는 light.js 의 F.MOOD 와 같은 눈금 */
  const PANE = [[hX + 25, hY + 66, 45, 34], [hX + 146, hY + 66, 45, 34], [hX + 83, hY + 58, 52, 62]], MOON = phone ? [W - 90, L.pad[1] + 54] : [L.pad[0] + 268, L.pad[1] + 4], moods = {};
  const MOODS = { dusk: { base: 5.1, side: 1.7, k: [[0, [.24, .18, .46]], [3, [.46, .38, .66]], [5, [.78, .6, .68]], [6, [.98, .76, .64]], [8, [1.14, .89, .64]], [11, [1.38, 1.16, .74]]] }, night: { base: 3.5, side: .5, k: [[0, [.1, .12, .32]], [2, [.21, .28, .58]], [4, [.38, .5, .86]], [6, [.68, .62, .72]], [8, [1, .8, .54]], [11, [1.4, 1.18, .74]]] } };
  const moodG = function* (time) { const M = MOODS[time], up = time === 'night' ? 1 : .55, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const LP = [[mx, my + 92, 128, 60, 6.2], [mx, my + 190, 168, 48, 4.6], ...BX.map(x => [mx + x, my + 56, 52, 40, 2.4]), [hX + 109, hY + 88, 112, 48, 4.6], [hX + 109, hY + 136, 124, 26, 3.4], [L.pot[0], L.pot[1] - 10, 60, 44, 4], [L.sweet[0], L.sweet[1] - 14, 62, 46, 4.6], ...(D.umb ? [] : [[L.popper[0], L.popper[1] - 8, 54, 40, 4]]), ...L.stalls.map(s => [s[0] + 49, s[1] + 52, 58, 34, 3])];
    const T = Array.from({ length: 45 }, (_, n) => { const lv = n / 4, i = Math.max(0, M.k.findIndex((q, i) => i === M.k.length - 1 || lv < M.k[i + 1][0])), a = M.k[i], b = M.k[Math.min(M.k.length - 1, i + 1)], q = b === a ? 0 : (lv - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => v + (b[1][j] - v) * q); });
    const A = mk(W, H), C2 = mk(W, H), ga = A.getContext('2d'), gc = C2.getContext('2d'), da = ga.createImageData(W, H), dc = gc.createImageData(W, H); yield;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { if (x % 320 === 0) yield; let v = 0; for (const [X, Y, rx, ry, k] of LP) { const a = (x - X) / rx, b = (y - Y) / ry, d = a * a + b * b; if (d < 1) { const e = k * (1 - d) * (1 - d * .4); v = Math.max(v, e) + Math.min(v, e) * .35; } } let lv = M.base + M.side * (x / W - .5) * 2 + v * up; lv = Math.max(0, Math.min(11, lv)); const n = Math.min(44, (Math.floor(lv * 2 + (B[(y & 3) * 4 + (x & 3)] + .5) / 16)) * 2), c = T[n]; for (let j = 0; j < 3; j++) { da.data[i + j] = Math.min(1, c[j]) * 255; dc.data[i + j] = Math.max(0, c[j] - 1) * 120; } da.data[i + 3] = dc.data[i + 3] = 255; }
    ga.putImageData(da, 0, 0); yield; gc.putImageData(dc, 0, 0); return { mul: A, up: C2 }; };
  yield;
  if (MOODS[opt.time]) { S.time = opt.time; moods[opt.time] = yield* moodG(opt.time); }
  yield;
  const puff = [3, 4, 6, 8, 12, 16].map(r => { const s = new Px(r * 2 + 1, r * 2 + 1); s.part(ell(r, r, r, r), P.white, { r: 2, base: .85, k: .8 }); return s.wv(); });
  yield;
  steams.push([L.pot[0] - 1, L.pot[1] - 30, 1.7]);
  yield;
  const steam = g => { for (const [x, y, k] of steams) for (let i = 0; i < 7; i++) { const q = (tm * .32 + i / 7) % 1, s = puff[Math.min(3, Math.floor(q * 3.2 * Math.min(1.25, k)))]; g.globalAlpha = q < .4 ? .55 : q < .7 ? .35 : .18; g.drawImage(s, Math.round(x + Math.sin(q * 6 + i * 2) * 4 * k + q * 9 - s.width / 2), Math.round(y - q * 30 * k - s.height / 2)); } g.globalAlpha = 1; };
  yield;
  const popW = (() => { const s = scaleS(text('뻥!', P.red.c[2]), 2), b = new Px(s.w + 8, s.h + 4); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) b.blit(s, 3 + x, 1 + y); return b.outline(C.paper).outline(P.red.l).cv(); })();
  yield;
  const popFx = g => { if (D.umb) return; const q = tm % 9; if (q > 1.5) return; for (let i = 0; i < 13; i++) { const a = i * 2.4, d = (4 + Math.min(1, q * 2.4) * 30) * Math.sqrt(1 - i / 13), s = puff[q < .12 ? 3 : q < .7 ? i % 3 ? 4 : 5 : q < 1.1 ? 3 : 1]; g.globalAlpha = q < .9 ? 1 : q < 1.2 ? .6 : .25; g.drawImage(s, Math.round(pop.x + 24 + Math.cos(a) * d - s.width / 2), Math.round(pop.y - 28 + Math.sin(a) * d * .7 - q * 5 - s.height / 2)); } g.globalAlpha = 1; for (let i = 0; i < 14; i++) { const a = hash(i, 1) * 3.14 + 3.14, v = 40 + hash(i, 2) * 40; g.fillStyle = i % 3 ? '#fff7e2' : '#f3c24f'; g.fillRect(Math.round(pop.x + 24 + Math.cos(a) * v * q), Math.round(pop.y - 28 + Math.sin(a) * v * q + 60 * q * q), 2, 2); } if (q > .05 && q < 1.2) g.drawImage(popW, pop.x - 4 + (q < .4 ? Math.floor(q * 30) % 2 : 0), pop.y - 78 - (q < .15 ? 0 : 3)); };
  yield;
  const fl = D.fall !== 'snow' ? [] : Array.from({ length: Math.round(W * H / 3000 * D.amt) }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, z: hash(i, 3), p: hash(i, 4) * 6 }));
  yield;
  const snow = g => { for (const f of fl) { const v = 13 + f.z * 26, Y = Math.round((f.y + tm * v) % (H + 8) - 4), X = Math.round(((f.x + tm * v * .35 + Math.sin(tm * 1.1 + f.p) * 6) % W + W) % W); g.fillStyle = '#ffffff'; if (f.z > .9) { g.fillRect(X, Y - 1, 1, 3); g.fillRect(X - 1, Y, 3, 1); } else if (f.z > .35) { g.fillRect(X, Y, 2, 2); g.fillStyle = '#b9cce8'; g.fillRect(X + 1, Y + 1, 1, 1); } else g.fillRect(X, Y, 1, 2); } for (let i = 0; i < D.petals * (phone ? .7 : 1); i++) { const y = (hash(i, 9) * H + tm * 15) % H | 0, x = (hash(i, 8) * W + tm * 13 + Math.sin(tm * 2 + i) * 5) % W | 0; g.fillStyle = i % 2 ? '#ee92ac' : '#ffc3cf'; g.fillRect(x, y, 2, 1); g.fillRect(x + (Math.floor(tm * 4 + i) % 2), y + 1, 1, 1); } };
  /* 비: 사선 빗줄기 + 바닥에 튀는 물방울 */
  yield;
  const drops = D.fall !== 'rain' ? [] : Array.from({ length: Math.round(W * H / 1300 * D.amt) }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, z: hash(i, 3) }));
  yield;
  const rain = g => { for (const f of drops) { const v = 210 + f.z * 150, Y = Math.round((f.y + tm * v) % (H + 20) - 10), X = Math.round(((f.x - tm * v * .22) % W + W) % W), n = f.z > .6 ? 4 : 2; g.fillStyle = f.z > .6 ? 'rgba(219,232,244,.8)' : 'rgba(181,224,234,.5)'; for (let k = 0; k < n; k++) g.fillRect(X - k, Y + k * 3, 1, 3); } g.fillStyle = '#dbe8f4'; for (let i = 0; i < drops.length / 3; i++) { const p = tm * 2.6 + hash(i, 5) * 7, q = p % 1, c = Math.floor(p), X = Math.floor(hash(i, c, 6) * W), Y = Math.floor(gy + 6 + hash(i, c, 7) * (H - gy - 8)); if (q < .25) g.fillRect(X, Y, 1, 1); else if (q < .5) { g.fillRect(X - 1, Y, 3, 1); g.fillRect(X - 2, Y - 2, 1, 1); g.fillRect(X + 2, Y - 2, 1, 1); } else if (q < .7) { g.fillRect(X - 3, Y, 2, 1); g.fillRect(X + 2, Y, 2, 1); } } };
  /* 차양 끝에서 떨어지는 눈 녹은 물, 웅덩이 물결 */
  yield;
  const drips = g => { if (!D.drip) return; for (let i = 0; i < 6 * D.drip ** 2; i++) { const q = (tm * .55 + hash(i, 6)) % 1, x = mx - mw / 2 + 12 + Math.floor(hash(i, 7) * (mw - 24)); if (q < .25) { g.fillStyle = '#b5e0ea'; g.fillRect(x, my + 45, 1, 2); } else if (q < .5) { g.fillStyle = '#dbe8f4'; g.fillRect(x, Math.round(my + 47 + ((q - .25) * 4) ** 2 * 22), 1, 3); } } L.pud.forEach(([x, y, rx], i) => { if (hash(i, 77) >= D.pud[0]) return; const q = (tm * .45 + i * .37) % 1.6; if (q < .8) { const r = Math.round(q * 9), X = x + Math.round((hash(i, 3) - .5) * rx * .6); g.fillStyle = '#f3f8fb'; g.fillRect(X - r - 2, y, 3, 1); g.fillRect(X + r, y, 3, 1); if (q < .4) { g.fillRect(X - r, y - 1, r * 2, 1); } } }); };
  yield;
  ents.sort((a, b) => a.y - b.y || a.i - b.i);
  /* 화면 틀: 모서리마다 붙인다 */
  yield;
  const U = L.ui, drop = c => { const n = mk(c.width, c.height + 3), g = n.getContext('2d'); g.drawImage(c, 0, 3); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(40,28,70,.42)'; g.fillRect(0, 0, n.width, n.height); g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); return n; };
  yield;
  const bn = yield* listG(['book', 'snd', 'x'], k => drop(UI.btn(k, U.btn).cv())); yield; const g0 = yield* UI.guestsG(['granny', 'uncle', 'lady', 'kid'], 132, 5); yield; const gst = drop(g0.cv()), memo = {}, once = (k, f) => (memo[k[0]] && memo[k[0]].k === k ? memo[k[0]].c : (memo[k[0]] = { k, c: drop(f().cv()) }).c);
  yield;
  const btnX = (i, vw) => vw - 8 - U.btn - (2 - i) * U.gap;
  /* S.hint = 1: 들은 적 있는 손님이 왔다 → 공책 단추가 반짝인다. 누르는 자리(그림 칸 기준). 휴대폰은 1칸=1 CSS px 이라 44×44 */
  S.hits = (vw, vh) => ['book', 'snd', 'x'].map((id, i) => { const n = Math.max(U.btn, U.gap); return { id, x: Math.min(vw - n, btnX(i, vw) - Math.floor((n - U.btn) / 2)), y: 4, w: n, h: Math.max(n, 32) }; });
  yield;
  const sunAt = () => (S.time === 'dusk' ? .78 : S.time === 'night' ? .97 : S.time === 'morning' ? .1 : S.sun);
  const ui = (g, vw, vh) => { const nt = S.time === 'night', su = sunAt(), d = once('d' + nt + Math.round(su * 84), () => UI.day(su, D.label, nt)), b = once('g' + S.stock.join(), () => UI.goods(S.stock)); g.drawImage(d, 8, 8); bn.forEach((c, i) => g.drawImage(c, btnX(i, vw), 8)); if (S.hint) { const X = btnX(0, vw), k = Math.floor(tm * 3) % 3; spark(g, X + 4, 11, k === 0 ? .3 : .6); spark(g, X + U.btn - 3, 16, k === 1 ? .3 : .6); spark(g, X + 7, 8 + U.btn - 2, k === 2 ? .3 : .6); } g.drawImage(b, 8, vh - b.height - 5); g.drawImage(gst, vw - gst.width - 8, vh - gst.height - 5); };
  yield;
  const shl = mk(W, H), sl = shl.getContext('2d');
  yield;
  const spark = (g, x, y, q) => { const r = q < .25 ? 1 : q < .5 ? 3 : q < .75 ? 2 : 0; if (!r) return; g.fillStyle = '#ffe486'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); };
  /* 7-4 연출: play('heart'|'give'|'steal'|'clap'|'sad', {i:손님, veg}) */
  yield;
  const plays = [], DUR = { heart: 1.5, give: 2.4, steal: 2.8, clap: 2.2, sad: 1.6 }, at = (g, c, x, y) => g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)), E = q => 1 - (1 - q) ** 3;
  yield;
  const FX = {
    heart: (g, q, o) => { const c = cs[o.i], F = Fx.f; c.hide = 1; const X = c.x, Y = c.y - 58; c.pose = q % .3 < .15 ? 'joy' : 'joy2'; c.dy = q < .3 ? Math.round(Math.sin(q / .3 * Math.PI) * 10) : 0; [[4, -10, 0], [22, 0, .12], [20, -22, .24]].forEach(([dx, dy, d], i) => { dx *= X < mx ? -1 : 1; const k = (q - d) / .55; if (k < 0 || k > 1) return; const s = i ? F.heartS[k < .3 || k > .85 ? 0 : 1] : F.heart[Math.min(4, Math.floor(k * 6))]; at(g, s, X + dx + Math.sin(k * 6 + i) * 2, Y + dy - k * 16); }); },
    give: (g, q, o) => { const c = cs[o.i], F = Fx.f, v = o.veg || (D.goods === 'dish' ? SP[o.i].want.slice(1) : D.goods === 'bundle' ? 'b-' + ['purple', 'coral', 'sky', 'must'][o.i] : (Goods[cu[o.i][2]] ? cu[o.i][2] : ['spinach', 'radish', 'naengi', 'naengi'][o.i])), k = Math.max(0, Math.min(1, (q - .15) / .45)), bi = { spinach: 0, naengi: 1, radish: 2 }[v], x0 = clerk.x + 13, y0 = ty - 12, x1 = c.x, y1 = c.y - 30; clerk.pose = q < .6 ? 'give' : 'hold'; c.hide = 1; const st = q < .6 ? 0 : q < .72 ? 1 : 2, hop = st === 2 ? Math.max(0, Math.sin((q - .72) / .16 * Math.PI)) * (q < .88 ? 9 : 0) : 0; c.pose = ['reach', 'hug', 'hug'][st]; c.dy = Math.round(hop); const kid = CAST[c.n].leg < 6 ? 6 : 0; const x = x0 + (x1 - x0) * E(k), y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 34; if (k > 0 && k < 1) for (let i = 1; i < 4; i++) { const p = Math.max(0, k - i * .07); at(g, F.star[Math.min(4, i)], x0 + (x1 - x0) * E(p), y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 34); } { const big = v.startsWith('b-'), o = c.x < mx ? -1 : 1; at(g, F.veg(v), st ? c.x + o * (big ? 17 : 7) : x, st ? c.y - (big ? 15 : 10) + (kid >> 1) - c.dy : y); } if (k === 1) for (const [dx, dy, d] of [[-18, -8, 0], [17, -12, .08], [12, 10, .16], [-14, 9, .2]]) { const p = (q - .6 - d) / .22; if (p > 0 && p < 1) at(g, F.star[Math.floor(p * 5)], x1 + dx, y1 + dy); } if (st === 2) [[6, -62, 0], [22, -50, .05], [20, -72, .09]].forEach(([dx, dy, d], i) => { const p = (q - .72 - d) / .2; dx *= c.x < mx ? -1 : 1; if (p > 0 && p < 1) at(g, i < 1 ? F.heart[Math.min(3, Math.floor(p * 9))] : F.heartS[1], c.x + dx, c.y + dy - p * 10); }); },
    steal: (g, q, o) => { mgHide = 1; const F = Fx.f, v = o.veg || 'naengi', b = bx[{ spinach: 0, naengi: 1, radish: 2 }[v]], A = [mx + 62, my - 4], T = [b - 8, ty - 22]; let x, y, f = F.fly(''); if (q < .3) { const k = q / .3; x = A[0] + (T[0] - A[0]) * k + Math.sin(k * Math.PI) * 34; y = A[1] + (T[1] - A[1]) * k * k; } else if (q < .42) { x = T[0]; y = T[1] + Math.sin(q * 60) * 1.5; } else { const k = (q - .42) / .58; f = F.fly(v); x = T[0] + k * 190; y = T[1] - Math.sin(k * 1.7) * 130 + 0; } if (q > .3) clerk.pose = 'oh'; for (let i = 0; i < 5; i++) { const p = q - .4 - i * .03; if (p > 0 && p < .5) at(g, F.feather, T[0] + (hash(i, 1) - .5) * 44 + Math.sin(p * 14 + i) * 5, T[1] - 14 + p * 70); } at(g, f[Math.floor(q * 34) % 4], x, y); if (q > .34 && q < .9) { g.fillStyle = '#ffffff'; for (const dx of [-3, 0, 3]) g.fillRect(clerk.x + dx * 3, ty - 47 - Math.abs(dx ? 0 : 3), 2, 4); } },
    clap: (g, q) => { const F = Fx.f, all = [...cs, ...people.filter(p => p.n === 'cook' || p.n === 'earkid')], k = Math.floor(q * 18) % 2; all.forEach((c, i) => { const j = (k + i) % 2; c.pose = j ? 'clap1' : 'clap0'; c.dy = j; const by = c.y - (CAST[c.n].leg < 6 ? 22 : 30); if (j) at(g, F.burst[Math.floor(q * 36) % 2], c.x, by - 4); }); const cl = ['#e84f3f', '#f8c33f', '#3fa551', '#3f97cc', '#ee92ac']; for (let i = 0; i < 24; i++) { const p = q * 1.25 - hash(i, 5) * .3; if (p < 0 || p > 1) continue; g.fillStyle = cl[i % 5]; const X = mx + (hash(i, 6) - .5) * 260 + Math.sin(p * 9 + i) * 5, Y = my + 60 + p * 130 + hash(i, 7) * 40; g.fillRect(Math.round(X), Math.round(Y), Math.floor(p * 16 + i) % 2 ? 5 : 3, 3); } },
    /* 실망: 머리 위에 넓은 먹구름, 고개 숙이고 어깨가 처진 채 두 걸음 물러난다 */
    sad: (g, q, o) => { const c = cs[o.i], sd = c.x < mx ? -1 : 1, st = q < .35 ? 0 : q < .65 ? 1 : 2; c.pose = 'sad'; c.hide = 1; c.dy = -3; c.dx = sd * st * 5; const X = c.x + c.dx, Y = c.y - 58; if (q > .06) at(g, Fx.f.cloud, X, Y - Math.round(Math.min(1, q * 6) * 6)); g.fillStyle = '#5c79b8'; for (let i = 0; i < 5; i++) { const k = (q * 5 + i * .37) % 1; g.fillRect(Math.round(X - 11 + i * 5), Math.round(Y + 2 + k * 11), 1, 3); } g.fillStyle = '#b5e0ea'; const k = (q * 3) % 1; g.fillRect(X - 5, Math.round(c.y - 26 + k * 14), 2, 3); },
  };
  /* 앞 층: 화면 아래 두 모서리를 감싸는 짙은 동백 잎. 칸 틀 뒤에 깔리고, 눈 철에는 눈이 얹힌다 */
  const frameG = function* (w, h, sd) { const s = new Px(w, h), T = [[P.navy.c[0], P.green.l, P.green.l], [P.navy.c[0], P.green.l, P.green.c[0]], [P.green.l, P.green.c[0], P.green.c[1]]], hg = x => (h - 12) * Math.pow(Math.max(0, 1 - x / (w - 12)), .8) * (.84 + .16 * Math.sin(x * .1 + sd)) + 4;
    const leaf = (cx, cy, a, n, k) => { const ca = Math.cos(a), sa = Math.sin(a), wd = n * .3, C3 = T[k]; for (let y = Math.floor(cy - n); y <= cy + n; y++) for (let x = Math.floor(cx - n); x <= cx + n; x++) { const u = ((x - cx) * ca + (y - cy) * sa) / n * 2, v = -(x - cx) * sa + (y - cy) * ca, e = wd * (1 - u * u) * (u < 0 ? 1.15 : .85), V = Math.abs(v); if (u * u >= 1 || V > e) continue; const up = v * (ca < 0 ? -1 : 1) < 0; s.set(x, y, V > e - 1.1 ? C3[0] : D.snow > .3 && k === 2 && up && u > -.7 && u < .6 ? P.snow.c[V > e * .45 ? 3 : 1] : V < .55 ? C3[1] : up ? C3[2] : C3[1]); } };
    const all = []; for (let x = 2, i = 0; x < w - 14; x += 6, i++) for (let y = h - hg(x) + 8, j = 0; y < h + 8; y += 9, j++) all.push([x + hash(i, j, sd) * 5, y + hash(i, j, sd + 1) * 5, j === 0 ? 1 : hash(i, j, sd + 2) > .62 ? 2 : hash(i, j, sd + 4) > .5 ? 1 : 0, -1.5 + (hash(i, j, sd + 3) - .5) * 2.3 + x / w * .8, 17 + hash(i, j, 3) * 7]);
    all.sort((a, b) => a[2] - b[2] || a[1] - b[1]); for (const [i, l] of all.entries()) { if (i % 4 === 0) yield; leaf(l[0], l[1], l[3], l[4], l[2]); }
    yield; if (!D.wet) for (const [i, q] of [.06, .3, .55].entries()) { const x = 8 + w * q, y = h - hg(x) * .74 + 6; s.part(ell(x, y, 5.4, 4.8), P.red, { r: 2, base: .3 }); s.part(ell(x + .5, y + .5, 1.8, 1.6), P.must, { r: 1, base: .7, line: false }); }
    return yield* cvG(s); };
  const frL = yield* frameG(phone ? 150 : 236, phone ? 112 : 112, 5), frR = yield* frameG(phone ? 118 : 206, phone ? 104 : 104, 8);
  const frame = (g, vw, vh) => { const q = Math.round(Math.sin(tm * .9) * .8); g.drawImage(frL, -2 + q, vh - frL.height + 2); g.save(); g.translate(vw + 2 + q, vh - frR.height + 2); g.scale(-1, 1); g.drawImage(frR, 0, 0); g.restore(); };
  S.play = (k, o = {}) => { plays.push({ k, t0: o.q === undefined ? tm : null, i: 0, ...o }); };
  S.stop = () => { plays.length = 0; };
  yield;
  const fxLayer = mk(W, H), fg = fxLayer.getContext('2d');
  /* vw,vh: 보이는 창(장면보다 작으면 잘라 보여 주고, 화면 틀은 모서리에 붙는다) */
  for (const p of people) yield* actorG(p.n, p.pose);
  if (D.umb) for (const r of UR) { yield; umbC(r); }
  /* 첫 화면이 멈추지 않게 조각마다 한 번씩 미리 찍어 본다 */
  for (const [i, e] of ents.entries()) { yield; e.draw(ng); if (e.shadow) e.shadow(sl); } for (const c of [bg, gMul, gSat, gAir, gNear]) { yield; ng.drawImage(c, 0, 0); } for (const [, , c] of [...L0, ...L1]) { yield; ng.drawImage(c, 0, 0); }
  /* 첫 그리기 때 만들던 것도 미리: 날 표시·바구니 칸, 말풍선, 잎, 전구 */
  { yield; const nt = S.time === 'night'; const dq = yield* UI.dayG(sunAt(), D.label, nt); yield; once('d' + nt + Math.round(sunAt() * 84), () => dq); yield; const gq = yield* UI.goodsG(S.stock); yield; once('g' + S.stock.join(), () => gq); yield; for (const q of bub) { ng.drawImage(q.c, 0, 0); if (q.say) ng.drawImage(q.say.c, 0, 0); } yield; frame(ng, W, H); yield; ui(ng, W, H); yield; flags(ng); drips(ng); bulbs(ng); yield; rain(ng); snow(ng); yield; steam(ng); popFx(ng); ng.setTransform(1, 0, 0, 1, 0, 0); ng.clearRect(0, 0, W, H); sl.clearRect(0, 0, W, H); }
  S.warm = function* () { const V = [...new Set([...(D.goods === 'basket' ? ['spinach', 'naengi', 'radish'] : []), ...SP.map((p, i) => (D.goods === 'dish' ? p.want.slice(1) : D.goods === 'bundle' ? 'b-' + ['purple', 'coral', 'sky', 'must'][i] : ''))])].filter(Boolean); Fx.f; for (const v of V) { yield; Fx.f.veg(v); if (D.goods === 'basket') { yield; Fx.f.fly(v); } } yield; Fx.f.fly(''); for (const q of ['give', 'hold', 'oh', 'clap0', 'clap1']) yield* actorG('clerk', q); for (const p of [...cs, ...people.filter(p => p.n === 'cook' || p.n === 'earkid')]) for (const q of ['reach', 'hug', 'lift', 'joy', 'joy2', 'clap0', 'clap1', 'sad']) yield* actorG(p.n, q); /* 낮에 열어도 저녁·밤으로 넘어갈 때 멈추지 않게 */ for (const t of ['dusk', 'night']) if (MOODS[t] && !moods[t]) { const m = yield* moodG(t); moods[t] = moods[t] || m; } };
  Object.assign(S, { clerk, people, geo: { mx, my, mw, ty, bx, gy, lane: L.lane, back: L.back, phone } });
  return Object.assign(S, { W, H, kind, ents, core: L.core, view(vw, vh) { const sx = W - vw, sy = H - vh; return [Math.round(sx / 2), Math.round(phone && vh < L.core[1] ? L.pad[1] + (L.core[1] - vh) * .29 : sy / 2)]; },
    draw(g, t, vw = W, vh = H) { tm = t; const [ox, oy] = S.cam || S.view(vw, vh), all = S.dyn && S.dyn.length ? [...ents, ...S.dyn].sort((a, b) => a.y - b.y || (a.i || 0) - (b.i || 0)) : ents; g.setTransform(1, 0, 0, 1, -ox, -oy); g.imageSmoothingEnabled = false;
    /* 연출이 사람 몸짓을 먼저 정한다 */
    for (const p of [...cs, clerk, ...people]) { p.pose = p.base; p.dx = p.mx || 0; p.dy = 0; p.hide = 0; } mgHide = 0; if (plays.length) { fg.clearRect(0, 0, W, H); for (let i = plays.length - 1; i >= 0; i--) { const p = plays[i], q = p.t0 === null ? p.q : (t - p.t0) / DUR[p.k]; if (q >= 1 && p.t0 !== null) { plays.splice(i, 1); continue; } FX[p.k](fg, Math.max(0, q), p); } }
    { const go = i => { const g = S.lay[1 - S.li].getContext('2d'); if (i === 0) { g.globalAlpha = 1; g.drawImage(bg, 0, 0);
    sl.clearRect(0, 0, W, H); for (const e of all) if (e.shadow && !(e.live && e.f)) e.shadow(sl); g.globalAlpha = D.shadow; g.drawImage(shl, 0, 0); g.globalAlpha = 1;
 } else if (i === 1) {
    drips(g); flags(g);
    for (const e of all) if (!e.f && e.y <= nearY) e.draw(g);
 } else {
    g.globalCompositeOperation = 'saturation'; g.drawImage(gSat, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(gMul, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(gAir, 0, 0);
 S.li = 1 - S.li; } };
      if (!S.lay) { S.lay = [mk(W, H), mk(W, H)]; S.li = 0; S.st = 0; S.sync = 1; } if (S.sync) { S.sync = 0; go(0); go(1); go(2); S.st = 0; S.nr = 1; } else { go(S.st); S.st = (S.st + 1) % 3; }
      g.drawImage(S.lay[S.li], 0, 0); g.globalAlpha = D.shadow; for (const e of all) if (e.live && e.f && e.shadow) e.shadow(g); g.globalAlpha = 1; }

    warm(g, 0);
    for (const e of all) if (e.f) e.draw(g);
    if (S.nr || S.st === 1) { S.nr = 0;
    ng.clearRect(0, 0, W, H); for (const e of all) if (!e.f && e.y > nearY) e.draw(ng); ng.globalCompositeOperation = 'source-atop'; ng.drawImage(gNear, 0, 0); ng.globalCompositeOperation = 'source-over'; }
    g.drawImage(near, 0, 0);
    if (D.tint) { g.fillStyle = D.tint; g.fillRect(0, 0, W, H); }
    warm(g, 1);
    if (S.time === 'morning') { if (G.FarmArt.light) G.FarmArt.light(g, W, H, { t, time: S.time, g0: L.g0 }); }
    else if (MOODS[S.time]) { const M = moods[S.time] || (moods[S.time] = runG(moodG(S.time))), nt = S.time === 'night'; g.globalCompositeOperation = 'multiply'; g.drawImage(M.mul, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(M.up, 0, 0); g.globalAlpha = nt ? .34 : .2; g.fillStyle = '#ffb14e'; for (const [x, y, w, h] of PANE) g.fillRect(x, y, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; warm(g, 0, nt ? .8 : .4); warm(g, 1, nt ? .9 : .45); bulbs(g); if (nt && G.FarmArt.moonC) g.drawImage(G.FarmArt.moonC(), ...MOON); }
    steam(g); popFx(g);
    if (S.top) S.top(g, t);
    if (D.goods === 'basket' && !opt.game) { const lx = bx[0], ly = ty - 10; spark(g, lx - 15, ly - 4, (t * .7) % 1.6); spark(g, lx + 16, ly + 2, (t * .7 + .8) % 1.6); spark(g, lx + 8, ly - 13, (t * .7 + .4) % 1.6); }
    if (tellAt === null) tellAt = t; if (one && one.t0 === null) one.t0 = t; if (one && t - one.t0 > 2.4) one = null;
    { const k = S.quiet ? 99 : Math.floor((t - tellAt) / 2.4); let sp = null; for (const q of bub) { if (cs[q.i].hide) continue; const n = told.indexOf(q), by = Math.sin(t * 2.2 + q.i * 1.3) > .3 ? -1 : 0; if (q.say && (one ? one.i === q.i : n === k)) { sp = q.say; continue; } if (q.say && n > k) continue; g.drawImage(q.c, q.x, q.y + by); } if (sp) g.drawImage(sp.c, Math.max(ox + 4, Math.min(ox + vw - sp.c.width - 4, sp.x)), sp.y); }
    if (plays.length) g.drawImage(fxLayer, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0); frame(g, vw, vh); g.setTransform(1, 0, 0, 1, -ox, -oy); rain(g); snow(g); g.setTransform(1, 0, 0, 1, 0, 0); if (!opt.game) ui(g, vw, vh); } });
}
/* ── 나눠 만들기 ──
   market(kind, opt)            한 번에 만들어 장면을 돌려준다(전과 같음)
   prepare(kind, opt) → job     job.step(ms=8) 를 화면마다 한 번씩 부르면 ms 만큼만 일한다. job.ready 가 참이면 job.scene 을 바로 쓸 수 있고, job.done 은 연출 몸짓까지 다 구웠을 때
   prepareAll([[kind, opt], …], onReady, ms=8) → 쉬는 틈(requestAnimationFrame)에 차례로 만든다 */
function runG(g) { let r; do r = g.next(); while (!r.done); return r.value; }
function market(kind, opt) { const s = runG(marketG(kind, opt)); SN.v = 1; return s; }
function prepare(kind, opt) { let g = marketG(kind, opt), sv = SN.v, n = 0; const job = { kind, opt, scene: null, ready: false, done: false, steps: 0, longest: 0,
  step(ms = 8) { if (job.done) return true; const keep = SN.v, t0 = performance.now(); SN.v = sv; let last = t0, r; do { r = g.next(); const now = performance.now(); if (now - last > job.longest) job.longest = now - last; last = now; if (r.done) { if (!job.ready) { job.scene = r.value; job.ready = true; g = r.value.warm(); } else { job.done = true; break; } } } while (last - t0 < ms); sv = SN.v; SN.v = keep; job.steps++; return job.done; } }; return job; }
function prepareAll(list, onReady, ms = 8) { const jobs = list.map(([k, o]) => prepare(k, o)); const told = new Set(); const tick = () => { const j = jobs.find(q => !q.ready) || jobs.find(q => !q.done); if (!j) return; j.step(ms); for (const q of jobs) if (q.ready && !told.has(q)) { told.add(q); if (onReady) onReady(q.scene, q); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); return jobs; }
G.FarmArt = { PF, walkSideG, castShadow, text, mat, dim, bold, P, C, PAL, Px, person, actor, CAST, Goods, heap, UI, awning, counter, roof, gukbap, cauldron, plum, ground, hills, dayName, market, prepare, prepareAll, runG, LAY, DAYS, dayName, _: { hash, vn, fbm, mk, cache, un, hx, ell }, SN, P2, Jang, Fx, POSE, actorP, actorG, sitter, personSide, walkSide, sign, hand, ridges, hamlet, thaw, mk, snap, un, ell, rect, rr, cap, poly, rot, or, hash, vn, fbm };
})(W2);

W2.FarmArt.fontReady=Promise.all([['400','url(data:font/woff2;base64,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)'],['700','url(data:font/woff2;base64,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)']].map(([w,u])=>{try{const f=new FontFace('Galmuri',u,{weight:w});document.fonts.add(f);return f.load().catch(()=>0)}catch(e){return 0}}));
window.FarmArt2=W2.FarmArt;
})();

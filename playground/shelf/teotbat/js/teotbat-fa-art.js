/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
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
let SNOW = 1;                                                   // 굽는 순간의 눈 양(1=늦눈, 0=봄). 지붕·항아리·가지·산이 이 값을 본다
const PAL_N = 64, un = c => [c & 255, c >> 8 & 255, c >> 16 & 255];
const lab = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, [r, g, b] = un(c).map(f), l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .6300 * b); return [.2105 * l + .7936 * m - .0041 * s, (1.978 * l - 2.4286 * m + .4506 * s) * 1.25, (.0259 * l + .7828 * m - .8087 * s) * 1.25]; };
const PAL = (() => { let a = []; for (const r of Object.values(P)) for (const c of [r.l, ...r.c]) a.push({ c, n: [P.earth, P.skin, P.soil, P.grass, P.dry].includes(r) ? 6 : 1, v: lab(c) }); for (const c of Object.values(C)) a.push({ c, n: 1, v: lab(c) });
  while (a.length > PAL_N) { let b = 1e9, I = 0, J = 1; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i].v, q = a[j].v, d = ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) * Math.sqrt(Math.min(a[i].n, a[j].n)); if (d < b) { b = d; I = i; J = j; } } const p = a[I], q = a[J]; a.splice(J, 1); a[I] = { c: p.n >= q.n ? p.c : q.c, v: p.n >= q.n ? p.v : q.v, n: p.n + q.n }; } return a; })();
/* 5일장용으로 더한 색(색판을 줄인 뒤에 얹어 다른 그림의 색은 그대로) */
const P2 = { yard: R('#4a2b42', '#6d4448', '#8f5b4b', '#a97353', '#bf8b5e', '#d8ac78'), ridge: R('#4f7480', '#5f8588', '#769b96', '#94b3a8'), air: R('#7dbcd9', '#b5e0ea'), sweet: R('#4a1a33', '#7a2a4a', '#a13f5c', '#c4637a') };
/* 바깥 장면의 진한 색: 풀·흙·길·물·산·하늘. 색판을 줄인 뒤에 얹어 다른 그림의 색은 그대로 둔다 */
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
const near = new Map(), snap = c => { if (!c) return 0; let r = near.get(c); if (r === undefined) { const v = lab(c); let b = 1e9; for (const p of PAL) { const d = (p.v[0] - v[0]) ** 2 + (p.v[1] - v[1]) ** 2 + (p.v[2] - v[2]) ** 2; if (d < b) { b = d; r = p.c; } } near.set(c, r); } return r; };
/* ───────── 2. 픽셀 도구 ───────── */
const hash = (x, y = 0, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
const vn = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y); return (hash(X, Y, s) * (1 - a) + hash(X + 1, Y, s) * a) * (1 - b) + (hash(X, Y + 1, s) * (1 - a) + hash(X + 1, Y + 1, s) * a) * b; };
const fbm = (x, y, s) => vn(x, y, s) * .66 + vn(x * 2.1, y * 2.1, s + 7) * .34;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ell0 = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rect0 = (x0, y0, w, h) => (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
const rr0 = (x0, y0, w, h, r) => (x, y) => { if (x < x0 || y < y0 || x > x0 + w - 1 || y > y0 + h - 1) return false; const dx = Math.max(x0 + r - x, x - (x0 + w - 1 - r), 0), dy = Math.max(y0 + r - y, y - (y0 + h - 1 - r), 0); return dx * dx + dy * dy <= r * r + .6; };
const cap0 = (x0, y0, x1, y1, r, r2 = r) => (x, y) => { const dx = x1 - x0, dy = y1 - y0, q = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))); const k = r + (r2 - r) * q; return (x - x0 - dx * q) ** 2 + (y - y0 - dy * q) ** 2 <= k * k; };
const poly0 = p => (x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const rot0 = (cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => { const X = (x - cx) * c + (y - cy) * s, Y = -(x - cx) * s + (y - cy) * c; return (X / rx) ** 2 + (Y / ry) ** 2 <= 1; }; };
const BX = (f, a, b, c, d) => { f.b = [a - 1, b - 1, c + 1, d + 1]; return f; }, ell = (x, y, u, v) => BX(ell0(x, y, u, v), x - Math.abs(u), y - Math.abs(v), x + Math.abs(u), y + Math.abs(v)), rect = (x, y, w, h) => BX(rect0(x, y, w, h), x, y, x + w, y + h), rr = (x, y, w, h, r) => BX(rr0(x, y, w, h, r), x, y, x + w, y + h);
const cap = (x, y, u, v, r, r2 = r) => { const m = Math.max(Math.abs(r), Math.abs(r2)); return BX(cap0(x, y, u, v, r, r2), Math.min(x, u) - m, Math.min(y, v) - m, Math.max(x, u) + m, Math.max(y, v) + m); }, rot = (x, y, u, v, a) => { const m = Math.max(Math.abs(u), Math.abs(v)); return BX(rot0(x, y, u, v, a), x - m, y - m, x + m, y + m); };
const poly = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return BX(poly0(p), a, b, c, d); };
const or = (...f) => { const u = (x, y) => { for (const g of f) if (g(x, y)) return true; return false; }; if (f.length && f.every(g => g.b)) u.b = [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...f.map(g => g.b[i]))); return u; };
class Px {
  constructor(w, h) { this.w = w = Math.ceil(w); this.h = h = Math.ceil(h); this.p = new Uint32Array(w * h); this.o = new Uint32Array(w * h); }
  set(x, y, c, l) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; const i = y * this.w + x; this.p[i] = c; if (l) this.o[i] = l; else if (!this.o[i]) this.o[i] = C.ink; return this; }
  get(x, y) { x |= 0; y |= 0; return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.p[y * this.w + x]; }
  dots(a, c, l) { for (const [x, y] of a) this.set(Math.round(x), Math.round(y), c, l); return this; }
  box(x, y, w, h, c, l) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, l); return this; }
  /* 덩어리 하나: 부풀린 높이에서 기울기를 뽑아 왼쪽 위 빛으로 몇 단계만 칠한다 */
  /* 빠른 굽기 */ part(f, ramp, o = {}) {
    const { w, h, p: pp, o: po } = this, r = o.r ?? 3, k = o.k ?? 1.5, base = o.base ?? .5, C_ = ramp.c, n = C_.length, B = f.b && f.b.every(Number.isFinite) ? f.b : [0, 0, w, h];
    const bx0 = Math.max(0, Math.floor(B[0])), by0 = Math.max(0, Math.floor(B[1])), bx1 = Math.min(w, Math.ceil(B[2]) + 1), by1 = Math.min(h, Math.ceil(B[3]) + 1); if (bx1 <= bx0 || by1 <= by0) return this;
    const R = Math.max(1, Math.ceil(r)), mw = bx1 - bx0 + R * 2 + 2, mh = by1 - by0 + R * 2 + 2, ax = bx0 - R - 1, ay = by0 - R - 1, m = new Uint8Array(mw * mh); let X0 = w, Y0 = h, X1 = -1, Y1 = -1;
    for (let y = by0; y < by1; y++) for (let x = bx0, i = (y - ay) * mw + bx0 - ax; x < bx1; x++, i++) if (f(x, y)) { m[i] = 1; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
    if (X1 < 0) return this;
    if (o.line !== false) for (let y = Math.max(0, Y0 - 1); y <= Math.min(h - 1, Y1 + 1); y++) for (let x = Math.max(0, X0 - 1); x <= Math.min(w - 1, X1 + 1); x++) { const i = y * w + x, j = (y - ay) * mw + x - ax; if (!m[j] && pp[i] && (m[j - 1] || m[j + 1] || m[j - mw] || m[j + mw])) pp[i] = o.lc || ramp.l; }
    const S = new Int32Array(mw * mh), fn = o.fn, whole = Number.isInteger(r) && r > 0, g = whole ? (2 * r + 1) ** 2 : 0; if (whole) for (let y = 1; y < mh; y++) { let s = 0; for (let x = 1, i = y * mw + 1; x < mw; x++, i++) S[i] = S[i - mw] + (s += m[i]); }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const j = (y - ay) * mw + x - ax; if (!m[j]) continue; let gx = 0, gy = 0, gg = g;
      if (whole) { const a = j - (r + 1) * mw, b = j + r * mw, L0 = -r - 1, l = S[b - 1] - S[a - 1] - S[b + L0] + S[a + L0], q = S[b + r] - S[a + r] - S[b] + S[a], t = S[j - mw + r] - S[a + r] - S[j - mw + L0] + S[a + L0], u = S[b + r] - S[j + r] - S[b + L0] + S[j + L0]; gx = q - l; gy = u - t; }
      else for (let c = -r; c <= r; c++) for (let i = -r; i <= r; i++) { const v = m[j + c * mw + i]; gx += v * Math.sign(i); gy += v * Math.sign(c); gg++; }
      const l = base + k * (gx * .55 + gy * .85) / gg * .8 + (fn ? fn(x, y) : 0), i = y * w + x; pp[i] = C_[Math.max(0, Math.min(n - 1, Math.floor(l * n)))]; po[i] = ramp.l; }
    return this;
  }
  outline(over) { const q = this.p.slice(), { w, h } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (q[i]) continue; let c = 0; if (y + 1 < h && q[i + w]) c = this.o[i + w]; else if (x + 1 < w && q[i + 1]) c = this.o[i + 1]; else if (x && q[i - 1]) c = this.o[i - 1]; else if (y && q[i - w]) c = this.o[i - w]; if (c) this.p[i] = over || c; } return this; }
  blit(s, dx, dy, flip) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const k = y * s.w + (flip ? s.w - 1 - x : x), c = s.p[k]; if (c) this.set(dx + x, dy + y, c, s.o[k]); } return this; }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x, c = f(x, y, this.p[i]); if (c !== undefined) { this.p[i] = c; if (!this.o[i]) this.o[i] = C.ink; } } return this; }
  cv() { const c = mk(this.w, this.h), g = c.getContext('2d'), d = g.createImageData(this.w, this.h); { const q = new Uint32Array(d.data.buffer), s = this.p; let a = 0, b = 0; for (let i = 0; i < s.length; i++) { const v = s[i]; if (v !== a) { a = v; b = snap(v); } q[i] = b; } if (s.length <= 12000) c._px = q; } g.putImageData(d, 0, 0); return c; }
}
const SH = '#2f2c66';
/* 옆으로 누운 그림자: 발끝을 축으로 오른쪽 아래로 */
function castShadow(s, foot, kx = .42, ky = .22) {
  const c = mk(s.w + Math.ceil(s.h * kx) + 2, Math.ceil(s.h * ky) + 6), g = c.getContext('2d'); const im = g.createImageData(c.width, c.height), q = new Uint32Array(im.data.buffer), W = c.width, H = c.height;
  for (let y = 0; y < Math.min(foot, s.h); y++) { const d = foot - y, Y = Math.round(d * ky) + 1; if (Y < 0 || Y >= H) continue; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) { const X = Math.round(x + d * kx); if (X >= 0 && X < W) q[Y * W + X] = 0xff662c2f; } }
  g.putImageData(im, 0, 0);
  return c;
}
/* ───────── 3. 사람 ───────── */
const PW = 48, PH = 66, PF = 61;                               // 한 칸 크기와 발끝 높이
function person(o, f = {}) {
  if (f.o) o = { ...o, ...f.o };
  const BW = f.W || PW, BH = f.H || PH, FT = f.H ? f.H - 5 : PF, s = new Px(BW, BH), cx = BW / 2, t = o.turn || 0, back = !!o.back, bob = f.bob || 0, leg = (o.leg ?? 9) + ((o.leg ?? 9) > 6 ? 2 : 0) - (f.crouch || 0), tor = o.tor ?? 14, wd = o.wd ?? 7;
  const hipY = FT - leg, shY = hipY - tor + 2 + bob, lean = (o.lean || 0) * t, hc = cx + lean, hy = shY - 8, sk = P[o.skin || 'skin'];
  const walk = f.w !== undefined, ph = walk ? f.w / 6 * Math.PI * 2 : 0, up = P[o.top], lo = P[o.bottom || 'navy'], shoe = P[o.shoe || 'brown'], slv = P[o.sleeve || o.top];
  if (o.pack && t) s.part(rr(cx - t * 9 - 4, shY + 1, 9, 13, 3), P[o.pack], {});
  /* 다리 */
  const pant = o.pant || 2.6;
  for (const k of [0, 1]) { let fx, fy = FT; const sd = k ? 1 : -1;
    if (walk) { const a = ph + k * Math.PI; fx = cx + t * Math.cos(a) * 4 + (t ? 0 : sd * 3.5); fy = FT - Math.max(0, Math.sin(a)) * 3; } else fx = cx + sd * 3.6 + t * .6;
    s.part(cap(cx + (t && walk ? sd * .6 : sd * 3.2), hipY - 1, fx, fy - 3, pant, o.cuff || pant * .85), lo, { r: 2, base: k ? .52 : .36 });
    s.part(ell(fx + t * 1.2, fy - 1, 3.3, 2), shoe, { r: 1 }); }
  if (o.print) s.each((x, y, c) => { if (y > hipY - 2 && y < FT - 4 && c && lo.c.includes(c)) { const m = (x * 3 + y * 5) % 13; if (m === 0) return P[o.print].c[3]; if (m === 3) return P[o.print].c[1]; } });
  /* 팔 */
  const arm = side => { const A = side < 0 ? f.armL || o.armL : f.armR || o.armR, force = side < 0 ? f.armL : f.armR, sx = cx + side * (wd - .5) + (t ? -side * 1.5 : 0) + lean * .6, sy = shY + 3; let ex, ey, ax, ay;
    if (A && (force || !walk)) [ex, ey, ax, ay] = [cx + A[0], shY + A[1], cx + A[2], shY + A[3]]; else { const sw = walk && t ? Math.cos(ph + (side < 0 ? 0 : Math.PI)) * 4 : 0; ex = sx + side * 1.5 + sw * .5; ey = sy + 5; ax = sx + side + sw + t; ay = sy + (tor < 12 ? 7 : 9.5) - (walk && !t ? Math.max(0, Math.sin(ph + (side < 0 ? 0 : Math.PI))) * 3 : 0); }
    s.part(or(cap(sx, sy, ex, ey, 2.7, 2.6), cap(ex, ey, ax + (ex - ax) * .45, ay + (ey - ay) * .45, 2.6, 2.3)), slv, { r: 2, base: side === -(t || 1) ? .55 : .5 }); s.part(ell(ax, ay, 2.1, 2.1), sk, { r: 1, base: .62 }); };
  const far = t > 0 ? 1 : -1; if (t || back) arm(far);
  /* 몸통 */
  const hem = hipY + (o.coat ?? 1), fl = o.flare ?? 1;
  const body = or(poly([[cx - wd + lean * .6, shY + 1], [cx + wd + 1 + lean * .6, shY + 1], [cx + wd + fl + 1, hem], [cx - wd - fl, hem]]), rr(cx - wd + lean * .6, shY - 1, wd * 2 + 1, 6, 3));
  s.part(body, up, { r: 4, k: 1.7, fn: o.quilt ? (x, y) => ((y - shY) % 4 === 0 ? -.2 : 0) : null });
  const mid = Math.round(cx + t * 3), inB = (x, y) => body(x, y) && y < hem;
  if (o.vest && !back) { const v = P[o.vest]; s.part((x, y) => inB(x, y) && Math.abs(x - mid) > 1.6 + Math.max(0, shY + 4 - y) * .6, v, { r: 3, k: 1.6 }); s.dots([[mid - 4, hem - 4], [mid - 5, hem - 4], [mid + 4, hem - 4], [mid + 5, hem - 4]], v.l, v.l); }
  if (o.vest && back) s.part((x, y) => inB(x, y) && Math.abs(x - cx) < wd - .4, P[o.vest], { r: 3, k: 1.6 });
  if (o.apron && back) { const a = P[o.apron]; s.box(cx - wd, shY + 9, wd * 2 + 1, 2, a.c[2]); s.box(cx - 2, shY + 9, 5, 5, a.c[1]); }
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
  if (hs === 'bun') { s.part(ell(hc - t * 7, hy - (t ? 6 : 9), 4, 3.8), hr, { r: 2 }); if (o.pin) s.part(cap(hc - t * 7 - 4.4, hy - (t ? 8 : 9), hc - t * 7 + 4.4, hy - (t ? 5 : 9), .8, .8), P[o.pin], { r: 1, base: .7 }); }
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
    ({ laugh: () => { s.box(mx - 2, my - 1, 5, 1, md); s.box(mx - 1, my, 3, 1, P.coral.c[1]); s.box(mx - 1, my - 1, 3, 1, wh); }, smile: () => s.dots([[mx - 2, my - 1], [mx - 1, my], [mx, my], [mx + 1, my], [mx + 2, my - 1]], md), open: () => { s.box(mx - 1, my - 1, 3, 1, md); s.box(mx - 1, my, 3, 1, P.coral.c[1]); }, o: () => s.box(mx, my - 1, 2, 2, md), flat: () => s.box(mx - 1, my, 3, 1, md), grin: () => { s.box(mx - 2, my - 1, 5, 1, md); s.box(mx - 1, my, 3, 1, wh); } }[o.mouth || 'smile'])();
    const bc2 = P.coral.c[2]; if (t <= 0) s.box(L - 2, ey + 3, 2, 1, bc2); if (t >= 0) s.box(Rr + 2 - (t > 0 ? 1 : 0), ey + 3, 2, 1, bc2); if (t) s.box(t > 0 ? L - 2 : Rr + 2, ey + 3, 2, 1, bc2);
    if (o.old) s.dots([[L - 1, ey + 4], [Rr + 2, ey + 4], [mx - 4, my - 1], [mx + 4, my - 1]], sk.c[1]);
    if (o.stache) { const m = P[o.stache]; s.box(mx - 2, my - 2, 5, 1, m.c[1]); s.dots([[mx - 3, my - 1], [mx + 3, my - 1]], m.c[1]); }
    if (o.glass) { const g = o.glass === 'gold' ? P.must.c[1] : P.iron.c[0]; for (const X of [L - 1, Rr - (t < 0 ? 1 : 0)]) { const w = 4; s.box(X, ey - 2, w, 1, g); s.box(X, ey + 3, w, 1, g); s.box(X - 1, ey - 1, 1, 4, g); s.box(X + w, ey - 1, 1, 4, g); } }
  }
  /* 앞머리 */
  const hl = x => { const d = Math.abs(x - fx); return hy - 3.5 + (d > 5 ? (d - 5) * 3.2 : 0) + (x * 7 % 5 < 2 ? .8 : -.4); };
  if (back) { s.part(or((x, y) => cap2(x, y) && y < hy + 7, hs === 'long' ? rr(Math.round(hc - HW - 1), hy, Math.round(HW * 2 + 3), 15, 4) : () => false), hr, { r: 4, k: 1.7 });
  { if (hs === 'perm') for (const [a, b] of [[-7, 4], [7, 4], [-3, 6], [3, 6], [-8, -1], [8, -1], [0, 2], [-4, -2], [4, -2], [-6, -6], [6, -6], [0, -4], [0, -9]]) s.part(ell(hc + a, hy + b, 3.8, 3.5), hr, { r: 2, k: 1.9, lc: hr.l });
    else { for (const a of [-5, -2, 2, 5]) for (let y = 0; y < 5 - Math.abs(a) * .4; y++) s.set(hc + a, hy + 5 - y, hr.c[0]); for (let x = -4; x < 3; x++) if (x !== -1) s.set(hc + x, Math.round(hy - 5 + (x + 1) * (x + 1) * .1), hr.c[Math.min(3, hr.c.length - 1)]); }
    if (hs === 'bun') { s.part(ell(hc, hy + 2, 4.4, 4), hr, { r: 2, k: 1.9 }); if (o.pin) s.part(cap(hc - 6, hy + 3, hc + 6, hy + 1, 1, 1), P[o.pin], { r: 1, base: .7 }); }
    if (hs === 'tail') { s.part(cap(hc, hy, hc + Math.round(f.sway || 0), hy + 11, 3.4, 2), hr, { r: 2 }); s.part(ell(hc, hy - 1, 2.2, 1.8), P.red, { r: 1 }); } } }
  else if (hs === 'perm') { const cs = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i / 8 * .96); cs.push(ell(hc + Math.cos(a) * (HW - .4) - t * .6, hy - 1.6 + Math.sin(a) * (HH - .8), 3.6, 3.4)); } cs.push(ell(hc - HW - .4 - t, hy + 1.6, 2.8, 3), ell(hc + HW + .4 - t, hy + 1.6, 2.8, 3)); s.part((x, y) => cap2(x, y) && y < hy - 4, hr, { r: 2 }); for (const i of [9, 10, 0, 8, 1, 7, 2, 6, 3, 5, 4]) if (!(t > 0 && i === 10) && !(t < 0 && i === 9)) s.part(cs[i], hr, { r: 2, k: 1.9, lc: hr.l }); }
  else { s.part((x, y) => cap2(x, y) && y < hl(x), hr, { r: 4, k: 1.7 }); for (let x = Math.round(hc - 5); x < hc + 3; x++) if (x % 3) { const y = Math.round(hy - 6 + ((x - hc + 1) / 5) ** 2 * 1.3); if (y < hl(x) - 1) s.set(x, y, hr.c[3], hr.l); }
    if (hs === 'bob' || hs === 'long') for (const d of [-1, 1]) { if (d === t) continue; s.part(cap(hc + d * (HW - .2), hy - 2, hc + d * (HW + .4), hy + (hs === 'bob' ? 7 : 11), 2, 2), hr, { r: 2 }); } }
  /* 모자 */
  if (o.hat) { const k = o.hat.k, H = P[o.hat.c];
    if (k === 'cap') { s.part((x, y) => ell(hc, hy - 4, HW + 1.4, HH - .4)(x, y) && y < hy - 3, H, { r: 4, k: 1.7 }); if (!back) s.part(ell(fx + t * 3, hy - 2.6, 8, 2.4), H, { r: 1, base: .42 }); s.dots([[hc, hy - 11], [hc + 1, hy - 11]], H.c[1], H.l); if (!back) { s.dots([[fx - 2, hy - 9], [fx - 1, hy - 9], [fx - 1, hy - 8], [fx + 1, hy - 8], [fx + 1, hy - 9], [fx + 2, hy - 9]], P.lime.c[3]); s.box(fx, hy - 8, 1, 3, P.lime.c[2]); } }
    /* 우리 주인공 모자: 겨자색 털실 + 초록 새싹 방울 */ if (k === 'sprout') { s.part((x, y) => ell(hc, hy - 3.6, HW + 1.5, HH + .2)(x, y) && y < hy - 4, H, { r: 4, k: 1.7, base: .52, fn: (x, y) => (((x + (y >> 1)) & 3) === 0 ? -.13 : 0) }); s.part(rr(Math.round(hc - HW - 1.6), hy - 6, Math.round(HW * 2 + 4), 4, 1.5), H, { r: 1, base: .62, fn: x => (x % 2 ? -.16 : .08) }); const L = P.lime, Y = hy - 13; s.part(ell(hc, Y + 1, 2.4, 1.8), P.leaf, { r: 1, base: .5 }); s.part(rot(hc - 3, Y - 2, 3.4, 1.9, .55), P.leaf, { r: 1, k: 1.8, base: .66 }); s.part(rot(hc + 3.4, Y - 2.4, 3.4, 1.9, -.55), L, { r: 1, k: 1.8, base: .6 }); }
    if (k === 'cap2') { s.part((x, y) => ell(hc, hy - 4, HW + 1.4, HH - .4)(x, y) && y < hy - 3, H, { r: 4, k: 1.7 }); if (!back) s.part(ell(fx + t * 4, hy - 2.8, 7, 2), H, { r: 1, base: .35 }); }
    if (k === 'knit') { s.part((x, y) => ell(hc, hy - 3.5, HW + 1.6, HH + .6)(x, y) && y < hy - 4, H, { r: 4, k: o.hat.st ? 1 : 1.7, base: o.hat.st ? .4 : .5, fn: (x, y) => (o.hat.st ? ((Math.round(y - hy) + 40) % 4 < 2 ? .42 : -.1) : x % 3 === 0 ? -.14 : 0) }); s.part(rr(Math.round(hc - HW - 1.6), hy - 5, Math.round(HW * 2 + 4), 4, 1.5), H, { r: 1, fn: x => (x % 2 ? -.12 : .1) }); s.part(ell(hc, hy - 12.5, 3.2, 3), P[o.hat.p || 'cream'], { r: 2 }); }
    if (k === 'flat') { s.part((x, y) => ell(hc + t * 1.5, hy - 5.5, HW + 2.2, 5)(x, y) && y < hy - 3, H, { r: 3, k: 1.7, fn: (x, y) => ((x + y) % 4 === 0 ? -.14 : 0) }); s.part(ell(hc + t * 7, hy - 3, 5.5, 1.7), H, { r: 1, base: .35 }); }
    if (k === 'towel') { s.part((x, y) => cap2(x, y) && y < hy - 2.5 && y > hy - 7, H, { r: 2 }); s.part(ell(hc - (t || 1) * 9, hy - 3, 2.4, 1.8), H, { r: 1 }); }
    if (k === 'straw') { s.part(ell(hc, hy - 4, 14, 3.4), H, { r: 2, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.part((x, y) => ell(hc, hy - 6, 7.6, 6)(x, y) && y < hy - 4, H, { r: 3, fn: (x, y) => (y % 2 ? -.08 : .05) }); s.box(hc - 7, hy - 6, 15, 2, P.red.c[1]); }
    if (k === 'scarf') { s.part((x, y) => ell(hc, hy - .6, HW + 1.8, HH + 1.8)(x, y) && (y < hy - 4 || Math.abs(x - fx) > 6.4), H, { r: 3, fn: (x, y) => ((x * 3 + y * 5) % 11 === 0 ? .4 : 0) }); s.part(ell(fx, hy + 9, 3, 2), H, { r: 1 }); }
  }
  if (o.tray) { const T = P[o.tray]; s.part((x, y) => ell(hc, hy - 11, 14, 4.6)(x, y) && y > hy - 12, T, { r: 2 }); [P.leaf, P.lime, P.leaf, P.must, P.leaf].forEach((q, i) => s.part(ell(hc - 9 + i * 4.6, hy - 14 - (i % 2) * 2, 4, 3.6), q, { r: 2 })); s.part((x, y) => ell(hc, hy - 11.4, 14, 2.4)(x, y) && y > hy - 12, T, { r: 1, base: .7 }); }
  if (o.extra) o.extra(s, { cx, shY, hy, hc, hem, t });
  if (f.extra) f.extra(s, { cx, shY, hy, hc, hem, t, sk, FT });
  return s.outline();
}
const bag = (dx, dy, ramp, veg) => (s, q) => { const x = q.cx + dx, y = q.shY + dy; if (veg) { s.part(ell(x - 1, y - 1, 2.5, 4), P.leaf, { r: 1 }); s.part(ell(x + 3, y - 2, 2.2, 4), P.lime, { r: 1 }); } s.part(rr(x - 5, y, 11, 10, 2), P[ramp], { r: 2 }); s.dots([[x - 3, y - 1], [x - 2, y - 3], [x - 1, y - 4], [x, y - 4], [x + 1, y - 4], [x + 2, y - 3], [x + 3, y - 1]], P[ramp].l, P[ramp].l); };
const CAST = {
  clerk:  { hair: 'brown', hat: { k: 'sprout', c: 'must' }, top: 'cream', vest: 'green', bottom: 'navy', mood: 'worry', mouth: 'o', tor: 15, armL: [-11, 8, -12, 13], armR: [12, 7, 11, 12] },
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
  dog(f = 0) { const s = new Px(36, 28), a = f / 6 * Math.PI * 2, R = { l: P.brown.l, c: [P.brown.c[1], P.wood.c[2], P.must.c[0], P.must.c[1], P.must.c[2]] }; for (const [x, k] of [[11, 0], [22, Math.PI], [13, Math.PI], [24, 0]]) s.part(cap(x, 17, x + Math.cos(a + k) * 3, 24 - Math.max(0, Math.sin(a + k)) * 2, 1.9, 1.6), R, { r: 1, base: x === 11 || x === 22 ? .3 : .55 });
    s.part(rr(8, 10, 19, 10, 5), R, { r: 3, base: .6 }); s.part(ell(17, 18.6, 7, 1.8), P.cream, { r: 1, base: .7, line: false }); s.part(cap(9, 12, 6, 6 + (f % 3 === 0 ? 1 : 0), 2.4, 2.2), R, { r: 2, base: .7 }); s.part(poly([[22, 6], [23, 0], [27, 4]]), R, { r: 1, base: .3 }); s.part(ell(27, 8, 5.4, 5), R, { r: 2, base: .68 }); s.part(poly([[27, 5], [30, 0], [31, 6]]), R, { r: 1, base: .4 }); s.part(ell(31, 10, 2.8, 2), P.cream, { r: 1, base: .8 }); s.box(33, 9, 2, 1, C.ink); s.box(28, 7, 1, 2, C.ink); s.box(22, 12, 2, 6, P.red.c[2]); return s.outline(P.brown.l); },
  /* 엎드려 조는 개. f 0·1 = 숨 */
  dogNap(f = 0) { const s = new Px(38, 20), R = { l: P.brown.l, c: [P.brown.c[1], P.wood.c[2], P.must.c[0], P.must.c[1], P.must.c[2]] }; s.part(cap(5, 14, 2, 9 + f, 2, 1.6), R, { r: 1, base: .6 }); s.part(ell(14, 12, 10, 5.4 + f * .5), R, { r: 3, base: .62 }); s.part(ell(8, 14, 5, 3.6), R, { r: 2, base: .5 }); s.part(rr(18, 14, 12, 3, 1.5), P.cream, { r: 1, base: .7 }); s.part(ell(26, 10, 5.6, 4.8), R, { r: 2, base: .66 }); s.part(poly([[20, 8], [21, 2], [26, 6]]), R, { r: 1, base: .3 }); s.part(poly([[27, 6], [30, 2], [31, 8]]), R, { r: 1, base: .4 }); s.part(ell(30.5, 12, 3, 2), P.cream, { r: 1, base: .8 }); s.box(33, 11, 2, 1, C.ink); s.box(26, 10, 3, 1, C.ink); s.box(20, 10, 2, 5, P.red.c[2]); return s.outline(P.brown.l); },
  cat() { const s = new Px(26, 24); s.part(cap(6, 18, 3, 10, 1.8, 1.5), P.must, { r: 1 }); s.part(ell(12, 17, 7, 5.6), P.must, { r: 3, fn: x => (x % 4 === 0 ? -.2 : 0) }); s.part(ell(14, 20, 4, 2.4), P.cream, { r: 1, base: .8, line: false }); s.part(poly([[12, 8], [13, 2], [17, 6]]), P.must, { r: 1 }); s.part(poly([[18, 6], [22, 2], [23, 8]]), P.must, { r: 1 }); s.part(ell(17.5, 10, 5.6, 4.8), P.must, { r: 2 }); s.part(ell(18, 12, 3, 2), P.cream, { r: 1, base: .8, line: false }); s.box(15, 9, 1, 2, C.ink); s.box(20, 9, 1, 2, C.ink); s.box(17, 11, 2, 1, P.coral.c[1]); return s.outline(); },
  jar(w = 26, h = 28) { const s = new Px(w + 4, h + 8), cx = w / 2 + 1; s.part((x, y) => { const q = (y - 8) / (h - 4); return q >= 0 && q <= 1 && Math.abs(x - cx) <= w / 2 * Math.sqrt(1 - (q * 1.5 - .62) ** 2 * .62); }, P.clay, { r: 5, k: 1.9 }); s.box(cx - w * .27, 14, 1, 5, P.clay.c[3]); s.part(ell(cx, 8, w * .36, 3), P.clay, { r: 2, base: .6 }); if (SNOW > .25) s.part((x, y) => ell(cx, 7, w * .38, 4 * SNOW)(x, y) && y < 8, P.snow, { r: 2, base: .7 }); return s.outline(); },
  crate(w = 34, ramp, leafy) { const s = new Px(w + 2, 30); s.part(rect(3, 5, w - 4, 10), P.wood, { r: 1, base: .1 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor((w - 4) / 6); i++) { const x = 6 + i * 6 + (j % 2) * 2, y = 6 + j * 4; s.part(ell(x, y, 3.3, 3), P[ramp], { r: 2, k: 1.8, base: .56 }); if (leafy) s.box(x, y - 3, 2, 1, P.leaf.c[2]); }
    s.part(rect(1, 15, w, 13), P.wood, { r: 1, base: .55, fn: (x, y) => (y === 19 || y === 24 ? -.45 : 0) }); s.part(rect(1, 14, 3, 14), P.wood, { r: 1 }); s.part(rect(w - 2, 14, 3, 14), P.wood, { r: 1 }); return s.outline(); },
  sack(ramp = 'cream', fill = 'must') { const s = new Px(28, 30); s.part(or(rr(3, 10, 21, 18, 6), rr(4, 8, 19, 8, 2)), P[ramp], { r: 4, k: 1.7 }); s.part(ell(13.5, 9, 10.5, 4), P[ramp], { r: 1, base: .7 }); s.part(ell(13.5, 8.6, 8, 3.6), P[fill], { r: 2, base: .6 }); s.part(ell(13.5, 20, 4, 3.6), P.red, { r: 1, line: false, base: .5 }); return s.outline(); },
  wood(n = 4) { const s = new Px(n * 9 + 4, 34); for (let j = 0; j < 3; j++) for (let i = 0; i < n - (j % 2); i++) { const x = 6 + i * 9 + (j % 2) * 4.5, y = 28 - j * 7.5; s.part(ell(x, y, 4.5, 4.2), P.wood, { r: 1, base: .3 }); s.part(ell(x, y, 3.2, 3), P.straw, { r: 1, base: .7 }); s.part(ell(x, y, 1.4, 1.2), P.wood, { r: 1, base: .6, line: false }); } if (SNOW > .25) s.part((x, y) => ell(n * 4.5 + 1, 9, n * 4, 4.5 * SNOW)(x, y) && y < 10, P.snow, { r: 2, base: .7 }); return s.outline(); },
  bucket(ramp = 'sky') { const s = new Px(22, 22); s.part(poly([[2, 6], [20, 6], [17.5, 20], [4.5, 20]]), P[ramp], { r: 3, k: 1.7 }); s.part(ell(10.5, 6, 9, 3), P[ramp], { r: 1, base: .7 }); s.part(ell(10.5, 6.3, 7, 2), P.sky, { r: 1, base: .3 }); s.box(6, 5, 4, 1, P.white.c[2]); return s.outline(); },
  bench(w = 54) { const s = new Px(w + 2, 24); for (const x of [4, w - 7]) s.part(rect(x, 9, 4, 13), P.wood, { r: 1, base: .3 }); s.part(rect(1, 4, w, 8), P.wood, { r: 1, base: .7, fn: (x, y) => (y === 7 ? -.4 : 0) }); if (SNOW > .5) s.part(rr(w * .5, 1, w * .45, 6, 3), P.snow, { r: 2, base: .7 }); return s.outline(); },
  lantern() { const s = new Px(16, 26); s.box(7, 0, 1, 4, C.ink); s.part(rr(2, 4, 11, 16, 4), P.red, { r: 3, base: .66, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.part((x, y) => rr(2, 4, 11, 16, 4)(x, y) && y > 12, P.navy, { r: 3, base: .66, line: false, fn: x => (x % 3 === 0 ? -.12 : 0) }); s.box(4, 3, 7, 1, P.must.c[2]); s.box(4, 20, 7, 1, P.must.c[2]); s.box(7, 21, 1, 4, P.must.c[2]); return s.outline(); },
};
const rim = (s, b, w, x0, y0) => { for (let y = 6; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.p[y * b.w + x]; if (c && y >= 6 + 5 * Math.sqrt(Math.max(0, 1 - ((x - w / 2 - 1.5) / (w / 2 + .6)) ** 2))) s.set(x + x0, y + y0, c, b.o[y * b.w + x]); } };
const heap = (veg, n, seed, w = 46) => { const b = Goods.basket(w), v = Goods[veg](), s = new Px(b.w + 12, b.h + 16), q = new Px(b.w + 12, b.h + 16); s.blit(b, 6, 16); const rows = n === 1 ? [[0, 0]] : [[-13, -5], [13, -5], [0, -8], [-7, -1], [7, -1], [-15, 2], [15, 2], [0, 3]]; for (const [x, y] of rows) q.blit(v, Math.round(b.w / 2 - 9 + x), 1 + y + (n === 1 ? 0 : 8), hash(x, y, seed) > .5); const cx = 6 + w / 2 + 1.5; q.each((x, y, c) => (c && y > 21 && Math.abs(x - cx) > w / 2 * Math.sqrt(Math.max(0, 1 - ((y - 22) / 6) ** 2)) ? 0 : undefined)); s.blit(q, 0, 0); if (n > 1) rim(s, b, w, 6, 16); return s.outline(); };
/* ───────── 5. 장소 ───────── */
function awning(w, sh, vh, A, B, fr, sw = 14) {                  // 빗면 + 물결 치마, 4 프레임
  const s = new Px(w + 6, sh + vh + 8), a = P[A], b = P[B], n = Math.round(w / sw), ph = fr / 4 * Math.PI * 2;
  for (let y = 0; y < sh; y++) { const q = y / sh, ins = 9 * (1 - q); for (let x = 0; x < w; x++) { const u = (x - ins) / (w - ins * 2); if (u < 0 || u >= 1) continue; const st = Math.floor(u * n), r = st % 2 ? b : a, fu = u * n - st, L = r.c.length - 1; let l = .74 - q * .24 + (fu < .12 ? .1 : fu > .86 ? -.16 : 0) + Math.sin(u * 9 + ph) * .07 + (q > .9 ? .16 : 0); if (x < ins + 2) l += .12; s.set(x + 3, y + 5, r.c[Math.max(0, Math.min(L, Math.round(l * L)))], r.l); } }
  for (let x = 0; x < w; x++) { const st = Math.floor(x / w * n), r = st % 2 ? b : a, fu = x / w * n - st, L = r.c.length - 1, len = vh * (.62 + .38 * Math.sqrt(Math.max(0, 1 - (fu * 2 - 1) ** 2))) + Math.sin(x / w * 11 + ph) * 1.1; for (let y = 0; y < len; y++) { let l = .56 - (y / vh) * .12 + (fu < .2 ? .08 : fu > .8 ? -.14 : 0) + Math.sin(x / w * 11 + ph) * .1; if (y === 0) l -= .28; s.set(x + 3, y + 5 + sh, r.c[Math.max(0, Math.min(L, Math.round(l * L)))], r.l); } }
  for (let x = 0; x < w; x++) { const d = 2 + fbm(x / 13, 3, w) * 11 * Math.min(1, Math.min(x - 7, w - 8 - x) / 14); for (let y = -2; y < d; y++) { if (x < 9 - y * .5 || x > w - 10 + y * .5) continue; s.set(x + 3, y + 5, P.snow.c[y > d - 2 ? 1 : y > d - 4 ? 2 : y < 0 ? 4 : 3], P.snow.l); } }
  return s.outline();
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
  for (let x = 0; x < w; x++) { const e = x / w * 2 - 1, lim = Math.min(x, w - 1 - x), k = KK(x), dd = SNOW < .08 ? 0 : Math.min(lim * .9, 4 * SNOW + fbm(x / 20, 1, seed) * h * .95 * SNOW - (1 - SNOW) * 6) + (k < 3 ? -2 : 1.5); for (let y = 0; y < dd; y++) { const xi = 16 * (1 - y / h) ** 1.3; if (x < xi || x > w - 1 - xi) continue; s.set(x + 2, y + 5, P.snow.c[y > dd - 2 ? 0 : y > dd - 4 ? 1 : k === 4 || k === 5 ? 2 : y < 2 ? 4 : 3], P.snow.l); } if (SNOW > .4 && lim > 3 && k < 4 && hash(Math.floor((x - w / 2) / 8), 5, seed) > .3) s.box(x + 2, h + 8 - Math.round(e ** 4 * 5), 1, 1, P.snow.c[3], P.snow.l); }
  return s.outline(); }
function text(str, col, bold = 1) { const key = 't' + str + col + bold; if (cache[key]) return cache[key]; const c = mk(str.length * 13 + 8, 18), g = c.getContext('2d'); g.font = (bold ? 'bold ' : '') + '12px Galmuri'; g.fillStyle = '#fff'; g.fillText(str, 2, 14); const w = Math.ceil(g.measureText(str).width) + 4, d = g.getImageData(0, 0, w, 18), s = new Px(w, 18); for (let i = 0; i < w * 18; i++) if (d.data[i * 4 + 3] > 120) { s.p[i] = col; s.o[i] = C.ink; } return cache[key] = s; }
function scaleS(s, k) { const r = new Px(s.w * k, s.h * k); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = (y / k | 0) * s.w + (x / k | 0); r.p[y * r.w + x] = s.p[i]; r.o[y * r.w + x] = s.o[i]; } return r; }
function gukbap(w = 196) { const H = 128, s = new Px(w + 20, H), W = P.wood, x0 = 14, x1 = w + 5, top = 46, bot = 122; // 국밥집
  for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) s.set(x, y, P.cream.c[y < top + 9 ? 0 : y < top + 15 ? 1 : 2], P.cream.l);
  for (let y = bot - 12; y < bot; y++) for (let x = x0; x < x1; x++) { const r = Math.floor((y - bot + 12) / 6), e = (x + r * 6) % 13; s.set(x, y, P.stone.c[e === 0 || (y - bot) % 6 === 0 ? 0 : e === 1 ? 3 : 2], P.stone.l); }
  const beam = (x, y, ww, hh) => s.part(rect(x, y, ww, hh), W, { r: 1, base: .42 });
  beam(x0, top + 6, x1 - x0, 5); for (const q of [0, .34, .67, 1]) beam(Math.round(x0 + (x1 - x0 - 6) * q), top, 6, bot - top - 1);
  const door = (x, y, ww, hh) => { s.part(rect(x, y, ww, hh), W, { r: 1, base: .3 }); for (let j = 2; j < hh - 2; j++) for (let i = 2; i < ww - 2; i++) s.set(x + i, y + j, i % 7 === 1 || j % 8 === 1 ? W.c[2] : i + j > ww * .8 ? C.warm : C.warm2, W.l); };
  const a = Math.round(x0 + (x1 - x0 - 6) * .34) + 7, b = Math.round(x0 + (x1 - x0 - 6) * .67);
  door(x0 + 9, top + 18, a - x0 - 20, 38); door(b + 9, top + 18, x1 - b - 17, 38);
  /* 열린 문 안: 따뜻한 안쪽, 상에 앉은 손님, 뚝배기 */
  for (let y = top + 12; y < bot - 1; y++) for (let x = a; x < b; x++) { const d = Math.hypot(x - (a + b) / 2, (y - top - 34) * .9); s.set(x, y, d < 15 ? P.must.c[1] : d < 25 ? P.clay.c[2] : P.clay.c[1], W.l); }
  const m = (a + b) >> 1; for (const [dx, dy, r] of [[-13, 36, 'navy'], [14, 38, 'green']]) { s.part(rr(m + dx - 7, top + dy + 5, 14, 20, 5), P[r], { r: 3, base: .3 }); s.part(ell(m + dx, top + dy, 5, 5), P.black, { r: 3, base: .4 }); } s.part(rect(m - 14, top + 54, 30, 4), W, { r: 1, base: .7 }); s.part(ell(m, top + 52, 5, 3), P.iron, { r: 1 }); s.box(m - 3, top + 50, 7, 1, C.warm2);
  /* 짧은 천 가리개 */ for (let i = 0; i < 4; i++) { const ww = (b - a) / 4; for (let x = 0; x < ww - 1; x++) for (let y = 0; y < 13 + Math.sin((x / ww) * Math.PI) * 2; y++) s.set(Math.round(a + i * ww) + x, top + 11 + y, P.navy.c[y > 12 ? 0 : x < 2 ? 3 : x > ww - 4 ? 1 : 2], P.navy.l); }
  s.box(x0, bot, x1 - x0, 2, P.stone.l, P.stone.l);
  const z = new Px(w + 24, H + 8); z.blit(s.outline(), 2, 8).blit(roof(w + 14, 40, 5), 1, 0);
  /* 간판 */ const sg = new Px(74, 38); sg.part(rr(2, 3, 68, 32, 3), W, { r: 2, base: .3 }); sg.part(rr(5, 6, 62, 26, 2), W, { r: 1, base: .62 }); sg.blit(scaleS(text('국밥', W.l), 2), 11, 3); sg.blit(scaleS(text('국밥', C.paper), 2), 10, 2); sg.outline(); for (let x = 5; x < 66; x++) for (let y = 0; y < 2 + hash(x >> 2, 9) * 2; y++) sg.set(x, y + 1, P.snow.c[y ? 2 : 4], P.snow.l); z.blit(sg, (w + 24 >> 1) - 36, 33);
  return z; }
function cauldron() { const s = new Px(50, 44); // 아궁이와 가마솥
  s.part(rr(2, 18, 44, 23, 4), P.stone, { r: 3, base: .5, fn: (x, y) => (((x + (y >> 3) * 5) % 12 === 0 || y % 8 === 0) ? -.3 : 0) }); s.part((x, y) => ell(24, 40, 9, 12)(x, y) && y < 41, P.iron, { r: 2, base: .15 }); for (const [x, h, c] of [[19, 6, P.red.c[2]], [24, 10, P.red.c[3]], [29, 7, P.red.c[2]], [24, 5, P.must.c[3]]]) s.part((X, Y) => ell(x, 41 - h / 2, 3, h / 2 + 1)(X, Y) && Y < 41, { l: c, c: [c] }, { line: false }); s.part((x, y) => ell(24, 18, 20, 9)(x, y) && y > 14, P.iron, { r: 3 }); s.part(ell(24, 14, 21, 5.4), P.iron, { r: 2, base: .7 }); s.part(ell(24, 14, 17.5, 3.6), P.cream, { r: 2, base: .6 }); for (const [x, y] of [[14, 14], [20, 13], [29, 15], [34, 13]]) s.box(x, y, 3, 1, P.lime.c[2]); s.part(cap(30, 13, 40, 2, 1, 1), P.wood, { r: 1 }); return s.outline(); }
function wall(w) { const s = new Px(w, 40); // 돌담
  s.each((x, y) => { if (y < 12) return; const r = Math.floor((y - 12) / 7), xx = x + r * 7 + Math.floor(vn(x / 9, r, 3) * 5), e = xx % 15, f = (y - 12) % 7; if (e === 0 || f === 6) return P.stone.c[0]; return P.stone.c[f === 0 || e === 1 ? 3 : hash(Math.floor(xx / 15), r, 2) > .5 ? 2 : 1]; }); s.each((x, y) => { if (y < 4 || y > 13) return; const k = x % 9; if (y > 11 && k > 4) return P.tile.l; return P.tile.c[y > 11 ? 1 : k < 2 ? 3 : k < 4 ? 2 : 0]; });
  s.each((x, y) => { const d = SNOW < .08 ? 0 : (5 + fbm(x / 14, 2, 9) * 8 - (x % 9 < 4 ? 1 : 0)) * (.35 + SNOW * .65) - (1 - SNOW) * 3 + (fbm(x / 30, 5, 3) - .5) * 14 * (1 - SNOW); if (y >= 1 + fbm(x / 20, 7, 2) * 2 && y < d) return P.snow.c[y > d - 1.6 ? 1 : y > d - 3 ? 2 : 4]; }); return s; }
/* 매화나무: 가지에 눈, 분홍 꽃 */
function plum(w, h, seed, tr, bloom = 1) { const s = new Px(w, h), tips = [], big = !!tr[5]; /* tr[5]=1: 첫 화면처럼 크게 보는 나무 → 잔가지 한 단계 더 */ const br = (x, y, a, len, r, d) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; { const kn = r > 2.2 ? (hash(d, x | 0, seed) * 9 | 0) : -1, c0 = Math.cos(a), s0 = Math.sin(a), al = (X, Y) => (X - x) * c0 + (Y - y) * s0; s.part(kn < 0 ? cap(x, y, x2, y2, r, r * .7) : BX((X, Y) => { const t = Math.max(0, Math.min(len, al(X, Y))), ac = (X - x) * -s0 + (Y - y) * c0, k = r * (1 - .3 * t / len) * (.8 + vn(t / 5.5, kn, seed) * .46) + (Math.abs((t + kn) % 19 - 9) < 1.6 ? 1.1 : 0); return Math.hypot(X - x - c0 * t, Y - y - s0 * t) <= k && Math.abs(ac) <= k + .1; }, Math.min(x, x2) - r * 1.3 - 2, Math.min(y, y2) - r * 1.3 - 2, Math.max(x, x2) + r * 1.3 + 2, Math.max(y, y2) + r * 1.3 + 2), P.brown, { r: 2, base: .42, fn: r > 2.2 ? (X, Y) => { const t = al(X, Y), ac = (X - x) * -s0 + (Y - y) * c0 + Math.sin(t / 6) * 1.2; return hash(Math.floor(ac / 1.4), Math.floor(t / 7), seed) > .68 ? -.22 : hash(Math.floor(ac / 1.4), Math.floor(t / 5), seed + 1) > .86 ? .2 : 0; } : undefined }); } for (let i = 0; i < len; i += .5) { const px = Math.round(x + Math.cos(a) * i), py = Math.round(y + Math.sin(a) * i - r * .9); if (Math.abs(Math.cos(a)) > .45 && hash(px >> 2, d, seed) > 1 - SNOW * .8) { s.set(px, py, P.snow.c[4], P.snow.l); if (r > 1.2) s.set(px, py + 1, P.snow.c[2], P.snow.l); } } if (d > 0 && r < 4.2) for (let i = r > 2.2 ? len * .5 : 2; i < len; i += r > 2.2 ? 5 : big ? 1.5 : d > 1 ? 1.7 : 3) tips.push([x + Math.cos(a) * i, y + Math.sin(a) * i]); if (d >= (big ? 5 : 4)) { tips.push([x2, y2]); return; } const n = 2 + (hash(x2 | 0, d, seed) > .55); for (let i = 0; i < n; i++) br(x2, y2, Math.max(-3.05, Math.min(-.1, a + (i - (n - 1) / 2) * (.8 + hash(i, d, seed) * .4) + (hash(d, x2 | 0, seed) - .5) * .4)), len * (.7 + hash(i, x2 | 0, seed) * .16), r * (big ? .55 : .64), d + 1); }; br(...tr.slice(0, 5), 0);
  tips.forEach(([x, y], i) => { if (hash(i, 3, seed) < .14 + (bloom < 1 ? (1 - bloom) * .6 : 0)) return; x = Math.round(x + (hash(i, 1, seed) - .5) * 10); y = Math.round(y + (hash(i, 2, seed) - .5) * 9); const k = P.pink; if (hash(i, 8, seed) > .4) { s.dots([[x, y - 1], [x - 1, y], [x + 1, y]], k.c[2], k.l); s.dots([[x - 1, y - 1]], k.c[3], k.l); s.dots([[x + 1, y + 1], [x, y + 1]], k.c[1], k.l); s.set(x, y, C.gold, k.l); } else { s.box(x, y, 3, 2, k.c[2], k.l); s.box(x, y + 2, 3, 1, k.c[0], k.l); s.set(x, y, k.c[3], k.l); } }); return s.outline(); }
/* 바닥: 길=돌바닥, 가게 자리=다진 흙 위 손으로 놓은 덩어리, 가장자리=눈 */
const STAMP = [ // 3~7px 덩어리. 1=어두움 2=밝음 3=가장 밝음
  ['.33.', '3221', '.11.'], ['33.', '221', '.1.'], ['.333..', '32222.', '122211', '.1111.'], ['1..1.', '.1.1.', '.111.'], ['3....', '.33..', '...33'], ['..3', '33.', '...'], ['.111.', '11111', '.111.'], ['1.....', '111..1', '..1111'] ];
function ground(W, H, y0, zone, bias, seed = 3) { const s = new Px(W, H), E = P.earth, V = P.pave, cw = 23, ch = 13, sn = (x, y) => fbm(x / 34, y / 19, seed) + bias(x, y);
  s.each((x, y) => { if (y < y0) return; const z = zone(x, y); if (z <= 0) { if (z > -1.4) return E.c[0]; if (z > -2.8) return E.c[1]; return E.c[fbm(x / 40, y / 16, 60) > .56 ? 3 : 2]; }
    let d1 = 1e9, d2 = 1e9, I = 0, J = 0, nx = 0, ny = 0, mx = 0, my = 0; const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = gx + i, b = gy + j, px = (a + .5 + (b & 1) * .5 - .25 + (hash(a, b, 1) - .5) * .5) * cw, py = (b + .5 + (hash(a, b, 2) - .5) * .45) * ch, q = Math.sqrt(((x - px) * .56) ** 2 + (y - py) ** 2); if (q < d1) { d2 = d1; mx = nx; my = ny; d1 = q; I = a; J = b; nx = px; ny = py; } else if (q < d2) { d2 = q; mx = px; my = py; } }
    const e = d2 - d1; if (e < 1.5) return V.c[0]; const t = hash(I, J, 5) > .74 ? 3 : hash(I, J, 5) > .22 ? 2 : 1; if (e < 2.8) return V.c[Math.max(0, Math.min(4, t + ((my - ny) + (mx - nx) * .3 < 0 ? 1 : -1)))]; return V.c[t]; });
  for (let j = 0; j * 13 < H; j++) for (let i = 0; i * 21 < W; i++) { if (hash(i, j, 21) > .62) continue; const x = Math.round(i * 21 + hash(i, j, 22) * 15), y = Math.round(j * 13 + hash(i, j, 23) * 9); if (y < y0 + 2 || zone(x + 3, y + 1) > -5) continue; const m = STAMP[Math.floor(hash(i, j, 24) * STAMP.length)]; m.forEach((r, b) => [...r].forEach((q, a) => { if (q !== '.') s.set(x + a, y + b, E.c[q === '1' ? 1 : q === '2' ? 3 : 4]); })); }
  s.each((x, y) => { if (y < y0) return; const v = sn(x, y), T = .62; if (v > T) { if (sn(x, y + 1) <= T) return P.snow.c[0]; if (sn(x, y + 3) <= T) return P.snow.c[1]; if (sn(x - 2, y - 3) <= T) return P.snow.c[4]; return fbm(x / 24, y / 8, 77) > .56 ? P.snow.c[2] : P.snow.c[3]; } if (sn(x, y - 2) > T) return E.c[0]; });
  return s; }
function mat(w, h) { const s = new Px(w + 2, h + 2), S = P.straw; s.each((x, y) => { if (x < 1 || y < 1 || x > w || y > h) return; const e = Math.min(x - 1, y - 1, w - x, h - y); if (e < 2) return S.c[e ? 1 : 0]; if (e === 2) return S.c[2]; const u = (x >> 2) + Math.floor(y / 3), k = u % 2; return S.c[k ? (y % 3 === 2 ? 1 : 2) : (y % 3 === 0 ? 3 : 2)]; }); return s; }
function hills(W, H, seed = 2) { const s = new Px(W, H), sky = [P.snow.c[1], P.snow.c[2], P.snow.c[3], P.cream.c[2], P.cream.c[3]], L = (SNOW > .3 ? [['#b9cce8', '#b9cce8', '#f3f8fb'], ['#93a9d3', '#a7badb', '#dbe8f4'], ['#7488ba', '#93a9d3', '#b9cce8']] : [['#b9cce8', '#b9cce8', '#dbe8f4'], ['#93a9d3', '#93a9d3', '#b9cce8'], ['#4c8a4a', '#74ad50', '#9ac75c']]).map(a => a.map(hx)), B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  s.each((x, y) => { const q = y / H * 6.6, i = Math.floor(q); return sky[Math.min(4, (q - i) * 16 > B[y & 3][x & 3] ? i + 1 : i)]; });
  L.forEach((c, k) => { for (let x = 0; x < W; x++) { const top = H * (.36 + k * .17) - fbm(x / (62 - k * 14), k, seed) * H * .52 + H * .12; for (let y = Math.max(0, Math.round(top)); y < H; y++) { const d = y - top, r = fbm(x / 7 + y / 10, y / 14, seed + k); s.set(x, y, c[d < 1.5 || (r > .6 && d < 20) ? 2 : r > .5 ? 1 : 0]); } } }); return s; }
/* 담 너머: 눈 덮인 소나무와 먼 기와집 */
function village(W, H) { const s = new Px(W, H), F = { l: hx('#25426b'), c: ['#1f5742', '#2f7a49', '#38689a'].map(hx) };
  for (let i = 0; i * 74 < W + 40; i++) { const x = Math.round(i * 74 + hash(i, 1, 6) * 26), w = 62, y = H - 30 - Math.round(hash(i, 2, 6) * 5); s.part(rect(x + 7, y + 13, w - 14, 20), P.cream, { r: 1, base: .2 }); s.part((X, Y) => Y >= y && Y < y + 15 && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .55, P.tile, { r: 2, base: .5, fn: X => (X % 5 === 0 ? -.2 : 0) }); if (SNOW > .3) s.part((X, Y) => Y >= y - 2 && Y < y + (7 + vn(X / 9, i, 4) * 6) * SNOW && Math.abs(X - x - w / 2) < w / 2 - (y + 15 - Y) * .55, P.snow, { r: 2, base: .7 }); s.box(x + 18, y + 18, 9, 7, C.warm); s.box(x + 22, y + 18, 1, 7, P.wood.c[1]); }
  for (let i = 0; i * 21 < W; i++) { if (hash(i, 4, 6) < .45) continue; const x = i * 21 + hash(i, 5, 6) * 12, h = 26 + hash(i, 6, 6) * 16, b = H; for (let k = 0; k < 4; k++) { const y = b - h + k * h * .24, w = 4 + k * 2.6; s.part(poly([[x, y - 2], [x + w, y + h * .32], [x - w, y + h * .32]]), P.green, { r: 2, base: .3 }); if (SNOW > .3) s.part(poly([[x, y - 2], [x + w * .55, y + h * .16], [x - w * .8, y + h * .2]]), P.snow, { r: 1, base: .6, line: false }); } }
  return s.outline(); }
/* ───────── 6. 화면 틀 ───────── */
const flat = c => ({ l: c, c: [c] });
const UI = {
  panel(w, h) { const s = new Px(w, h), W = P.wood; s.part(rr(0, 0, w, h, 4), flat(W.l)); s.part(rr(1, 1, w - 2, h - 2, 3), W, { r: 1, k: 1.4, base: .52, line: false }); s.part(rr(3, 3, w - 6, h - 6, 2), flat(C.paper), { line: false }); s.each((x, y) => { if (x < 3 || y < 3 || x > w - 4 || y > h - 4) return; if (y === 3 || x === 3) return C.paper3; if (y > h - 6) return C.paper2; }); return s; },
  day(q = .3, label = '초여드레', tag = '장날') { const s = UI.panel(118, 44), x0 = 17, w = 84, y0 = 28; q = Math.max(0, Math.min(1, q));
    s.part(rr(x0 - 3, y0 - 1, w + 7, 8, 4), flat(P.wood.c[0])); for (let x = 0; x <= w; x++) for (let y = 0; y < 6; y++) { const on = x <= q * w; s.set(x0 + x, y0 + y, on ? P.must.c[y < 1 ? 4 : y < 4 ? 3 : 2] : P.sky.c[y < 1 ? 1 : y < 4 ? 2 : 3]); }
    for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + i / 8 * w); s.box(x, y0 + (i % 4 ? 3 : 1), 1, i % 4 ? 3 : 5, i / 8 <= q ? P.must.c[0] : P.sky.l); s.box(x, y0 + 8, 1, i % 4 ? 1 : 3, P.wood.c[1]); }
    s.part((x, y) => ell(9, 32, 4, 4)(x, y) && y < 33, P.coral, { r: 1, base: .7 }); s.box(4, 33, 10, 1, P.wood.c[1]); s.part((x, y) => ell(109, 31, 4, 4)(x, y) && !ell(111, 29.6, 3.4, 3.4)(x, y), P.navy, { r: 1, base: .5 });
    const sx = Math.round(x0 + q * w), sy = y0 + 2; for (let a = 0; a < 8; a++) s.dots([[sx + Math.round(Math.cos(a * .785) * 7.4), sy + Math.round(Math.sin(a * .785) * 7.4)]], P.must.c[1]); s.part(ell(sx, sy, 5.4, 5.4), P.must, { r: 2, base: .8 }); s.box(sx - 2, sy - 1, 1, 2, P.must.l); s.box(sx + 2, sy - 1, 1, 2, P.must.l); s.box(sx - 1, sy + 2, 3, 1, P.must.l);
    s.blit(text(label, C.ink, 0), 5, 2); if (!tag) return s; const t = text(tag, C.paper, 0), rb = new Px(t.w + 8, 15); rb.part(rr(0, 0, t.w + 4, 14, 3), P.red, { r: 1, base: .45 }); rb.blit(t, 2, -2); s.blit(rb, 113 - t.w - 4, 3); return s; },
  btn(k) { const s = new Px(26, 28); s.part(rr(0, 2, 26, 26, 5), flat(P.wood.l)); s.part(rr(1, 1, 24, 24, 5), P[k === 'x' ? 'red' : 'cream'], { r: 1, base: k === 'x' ? .5 : .7, line: false });
    if (k === 'book') { s.part(rr(6, 5, 14, 16, 1), P.red, { r: 1 }); s.part(rect(9, 6, 10, 13), P.cream, { r: 1, base: .9 }); for (const y of [9, 12, 15]) s.box(11, y, 6, 1, P.cream.c[0]); }
    if (k === 'snd') { s.part(or(rect(5, 10, 4, 6), poly([[8, 10], [14, 5], [14, 21], [8, 16]])), P.wood, { r: 2, base: .4 }); s.dots([[16, 10], [17, 11], [17, 12], [17, 13], [17, 14], [16, 15], [18, 7], [19, 8], [20, 9], [20, 10], [20, 11], [20, 12], [20, 13], [20, 14], [20, 15], [19, 16], [19, 17], [18, 18]], P.wood.c[1]); }
    if (k === 'x') for (let i = 0; i < 10; i++) { s.box(7 + i, 8 + i, 3, 1, P.cream.c[3]); s.box(16 - i, 8 + i, 3, 1, P.cream.c[3]); } return s; },
  goods(w = 118) { const o = new Px(w, 62); o.blit(UI.panel(w, 44), 0, 18); const b = new Px(62, 60), S = Goods.spinach(), N = Goods.naengi(), K = Goods.radish(), bk = Goods.basket(50, 15); b.blit(bk, 2, 30); b.blit(K, 0, 11).blit(K, 26, 11, true).blit(N, 14, 8).blit(N, 5, 15).blit(S, 20, 14); rim(b, bk, 50, 2, 30); b.outline(); o.blit(b, 5, 3);
    /* 복주머니와 동전 */ const p = new Px(50, 44), c = Goods.coin(5); for (const [x, y] of [[30, 27], [36, 24], [35, 30], [26, 31]]) p.blit(c, x, y); p.part(or(ell(16, 26, 13.5, 12), poly([[9, 8], [23, 8], [20, 17], [12, 17]])), P.red, { r: 4, k: 1.7 }); p.part(rr(10, 13, 13, 3, 1), P.must, { r: 1, base: .7 }); p.part(cap(21, 15, 25, 21, 1, 1), P.must, { r: 1 }); p.part(ell(16, 27, 4.6, 4.6), P.must, { r: 1, base: .7 }); p.part(ell(16, 27, 2.4, 2.4), P.red, { r: 1 }); p.outline(); o.blit(p, w - 54, 14); return o; },
  guests(names, w, total) { const cw = 24, s = UI.panel(w, 47); s.blit(text('오늘 온 손님', C.redink, 0), 5, 2); const gx = Math.floor((w - total * cw) / 2); for (let i = 0; i < total; i++) { const f = new Px(24, 26), on = names[i], o = CAST[on]; f.part(rr(1, 1, 21, 22, 4), on ? P.sky : P.cream, { r: 1, base: on ? .8 : .3 }); if (on) { const pr = person({ ...o, back: 0, extra: null, tray: null }), hy = PF - (o.leg ?? 9) - ((o.leg ?? 9) > 6 ? 2 : 0) - (o.tor ?? 14) - 6; for (let yy = 0; yy < 21; yy++) for (let xx = 0; xx < 19; xx++) { const c = pr.get(24 - 9 + xx + (o.lean || 0) * (o.turn || 0), hy - 11 + yy); if (c) f.set(2 + xx, 2 + yy, c); } } else f.part(or(ell(11, 10, 5, 5), rr(4, 16, 14, 7, 4)), flat(P.cream.c[1]), { line: false }); s.blit(f.outline(), gx + i * cw, 19); } return s; },
  bubble(veg, hot, tail = 0) { const s = new Px(38, 44), A = flat(hot ? P.red.c[2] : P.wood.c[3]); s.part(or(rr(1, 1, 35, 34, 6), poly([[14 + tail, 33], [23 + tail, 33], [18 + tail * 2, 41]])), A); const n = or(rr(2, 2, 33, 32, 5), poly([[15 + tail, 33], [22 + tail, 33], [18 + tail * 2, 39]])); s.part(n, flat(P.cream.c[3]), { line: false }); s.blit(Goods[veg](), 4, 3); if (hot) { s.part(ell(31, 6, 5, 5), P.red, { r: 2 }); s.box(31, 3, 1, 4, C.paper); s.set(31, 8, C.paper); } return s.outline(hot ? P.red.l : P.wood.l); },
};
/* ───────── 7. 장면 ───────── */
const LAY = {
  pc: { W: 640, H: 360, wall: 58, g0: 92, house: [420, -4], pot: [452, 154], cook: [488, 152], my: [304, 74, 214], stalls: [[14, 46, 'fish'], [118, 40, 'bun'], [540, 164, 'fruit']], back: 176, lane: [338, 352], stream: 0,
    ui: { day: [8, 8], btn: [[550, 8], [579, 8], [606, 8]], goods: [8, 290], guests: [500, 305, 132, 5] } },
  phone: { W: 390, H: 844, wall: 150, g0: 184, house: [166, 84], pot: [150, 246], cook: [184, 243], my: [195, 372, 214], stalls: [[4, 128, 'fish'], [290, 262, 'bun'], [2, 278, 'fruit']], back: 290, lane: [644, 668], stream: 730,
    ui: { day: [8, 8], btn: [[298, 8], [327, 8], [356, 8]], goods: [8, 776], guests: [250, 791, 132, 5] } },
};
function market(kind) {
  const L = LAY[kind], { W, H } = L, ents = [], [mx, my, mw] = L.my, phone = kind === 'phone', feet = my + 213, gy = L.g0;
  const add = (y, draw, shadow) => ents.push({ y, draw, shadow, i: ents.length });
  let tm = 0;
  /* 7-1 배경 굽기 */
  const lanes = [[L.back - 6, 17], [(L.lane[0] + L.lane[1]) / 2 - 2, 24]];
  const zone = (x, y) => Math.max(...lanes.map(([c, h]) => h - Math.abs(y - c) + (vn(x / 17, c, 5) - .5) * 7));
  const strm = (x, y) => L.stream ? 21 - Math.abs(y - L.stream - Math.sin(x / 60) * 7 - 14) + (vn(x / 15, 1, 8) - .5) * 5 : -99;
  const gd = ground(W, H, gy, zone, (x, y) => { const g = (c, h) => Math.exp(-(((y - c) / h) ** 2)); return Math.max(0, Math.abs(x - mx) / (W / 2) - .55) * .34 + Math.max(0, 1 - (y - gy) / 26) * .3 - g(feet, 34) * .3 - g(lanes[0][0], 15) * .22 - g(lanes[1][0], 20) * .24 + Math.max(0, (y - L.lane[1] - 6) / 26) * .22 * (L.stream ? .7 : 1) - Math.exp(-(((x - mx) / 135) ** 4) - ((y - my - 100) / 60) ** 4) * .34; });
  if (L.stream) gd.each((x, y) => { const v = strm(x, y); if (v <= 0) return; if (strm(x, y - 5) <= 0) return P.earth.c[strm(x, y - 1) <= 0 ? 1 : 0]; if (strm(x, y - 7) <= 0) return P.sky.l; if (v < 3) return P.snow.c[3]; if (v < 5) return P.snow.c[1]; return P.sky.c[fbm(x / 26, y / 5, 31) > .58 ? 2 : fbm(x / 26, y / 5, 31) > .4 ? 1 : 0]; });
  const mt = mat(mw + 26, 46); gd.blit(mt, Math.round(mx - mw / 2 - 13), feet - 36);
  gd.blit(hills(W, L.wall + 20), 0, 0).blit(village(W, 60), 0, L.wall - 50).blit(wall(W), 0, L.wall);
  const bgS = gd, hs = gukbap(), [hX, hY] = L.house;
  const shade = f => bgS.each((x, y, c) => { if (!c || !f(x, y)) return; const [r, g, b] = un(c); return (0xff000000 | (b * .74 + 26) << 16 | (g * .67 + 14) << 8 | (r * .67 + 14)) >>> 0; });
  shade(or(rect(0, L.wall + 38, W, 7), poly([[hX + 12, hY + 126], [hX + 212, hY + 126], [hX + 228, hY + 143], [hX + 34, hY + 143]]))); bgS.blit(hs, hX, hY);
  const bg = bgS.cv();
  /* 7-2 움직이지 않는 것 */
  const sprite = (s, x, yFoot, foot = s.h - 2) => { x = Math.round(x); const c = s.cv(), sh = castShadow(s, foot); add(yFoot, g => g.drawImage(c, x, yFoot - foot), g => g.drawImage(sh, x, yFoot)); };
  sprite(cauldron(), L.pot[0] - 25, L.pot[1], 41);
  const J = (x, y, w, h) => sprite(Goods.jar(w, h), x, y, h + 4);
  if (phone) { J(346, 226, 26, 28); J(366, 236, 22, 22); J(330, 234, 18, 18); sprite(Goods.wood(3), 116, 226, 33); } else { J(596, 142, 26, 28); J(618, 152, 22, 22); J(578, 148, 18, 18); sprite(Goods.wood(4), 226, 118, 33); }
  const lan = Goods.lantern().cv(), lanPos = [[hX + 30, hY + 56], [hX + 176, hY + 56]];
  /* 사람 */
  const stand = (n, x, y, o = {}) => { const a = actor(n), sd = hash(x, y, 3) * 9; add(y, g => { const q = tm + sd, br = (q % 2.4) > 1.25 ? 1 : 0; g.drawImage(((q % 4.3) < .13 ? a.blink : a.idle)[br].c, x - 24, y - PF - (o.hop ? Math.max(0, Math.round(Math.sin(q * 5) * 2)) : 0)); }, o.noShadow ? null : g => g.drawImage(a.idle[0].sh, x - 24, y)); };
  const stroll = (n, x, y, v, dog) => { const a = actor(n), span = W + 80, pos = () => Math.round((((x + 40 + v * tm) % span) + span) % span - 40), fr = () => a.walk[Math.floor(tm * 7.5 + x) % 6]; add(y, g => g.drawImage(fr().c, pos() - 24, y - PF), g => g.drawImage(fr().sh, pos() - 24, y));
    if (dog) { const d = Array.from({ length: 6 }, (_, i) => { const s = Goods.dog(i); return { c: s.cv(), sh: castShadow(s, 26) }; }), k = () => d[Math.floor(tm * 9) % 6]; add(y + 2, g => { const X = pos() + 14; g.fillStyle = '#8f2638'; for (let i = 0; i < 12; i++) g.fillRect(X - 5 + i * 2, y - 22 + Math.round(Math.sin(i / 11 * Math.PI) * 3 + i * .5), 2, 1); g.drawImage(k().c, X, y - 24); }, g => g.drawImage(k().sh, pos() + 14, y + 2)); } };
  /* 좌판 하나 */
  const stall = (x, y, w, sh, A, B, th, fh, opt) => { const fr = [0, 1, 2, 3].map(i => awning(w, sh, 9, A, B, i, opt.sw || 14).cv()), cc = counter(w - 14, th, fh, opt.cloth).cv(), ty = y + sh + 5 + opt.pole;
    const pole = new Px(5, opt.pole + th + 12); pole.part(rect(1, 0, 3, opt.pole + th + 10), P.wood, { r: 1, base: .5 }); const pc = pole.outline().cv();
    add(ty - 2, g => { g.drawImage(pc, x + 8, y + sh); g.drawImage(pc, x + w - 8, y + sh); });
    add(ty + th - .5, g => g.drawImage(cc, x + 8, ty), g => { g.fillStyle = SH; g.fillRect(x + 12, ty + th + fh, w - 12, 5); g.fillRect(x + 16, ty + th + fh + 5, w - 12, 4); });
    if (opt.goods) add(ty + th, g => opt.goods(g, x, ty)); add(ty + th + .8, g => g.drawImage(fr[Math.floor(tm * 3.2 + x) % 4], x, y)); return { ty }; };
  const fishS = (() => { const s = new Px(20, 11); s.part(poly([[13, 5], [18, 1], [18, 9]]), P.sky, { r: 1 }); s.part(ell(8, 5, 7, 3.4), P.sky, { r: 2, base: .5 }); s.part(ell(8, 6.6, 6, 1.6), P.white, { r: 1, base: .8, line: false }); s.set(4, 4, C.ink); s.box(7, 4, 1, 3, P.sky.l); return s.outline().cv(); })();
  const steamer = (() => { const s = new Px(34, 30); for (const y of [18, 10]) { s.part(rr(1, y, 31, 9, 3), P.straw, { r: 2, base: .5, fn: x => (x % 5 === 0 ? -.15 : 0) }); s.box(2, y + 3, 29, 1, P.straw.c[0]); } s.part(ell(16, 9, 15, 4.4), P.straw, { r: 1, base: .3 }); for (const [x, y] of [[8, 7], [16, 5.5], [24, 7], [12, 9], [20, 9]]) { s.part(ell(x, y, 4.6, 3.6), P.white, { r: 2, base: .7 }); s.set(x, y - 2, P.white.c[1]); } return s.outline().cv(); })();
  const ice = (() => { const s = new Px(76, 15); s.part(rr(1, 1, 74, 13, 2), P.snow, { r: 2, base: .6 }); for (let i = 0; i < 9; i++) s.box(5 + i * 8, 3 + (i * 5) % 9, 4, 2, P.snow.c[4]); return s.outline().cv(); })();
  const fruits = ['red', 'must', 'coral'].map(r => { const s = new Px(28, 22); s.part(ell(13, 16, 12, 5), P.straw, { r: 1, base: .5 }); for (const [x, y] of [[6, 13], [13, 14], [20, 13], [9.5, 8], [16.5, 8], [13, 3.6]]) { s.part(ell(x, y, 4, 3.7), P[r], { r: 2, k: 1.8, base: .6 }); s.box(x, y - 3, 2, 1, P.leaf.c[1]); } return s.outline().cv(); });
  const steams = [];
  for (const [x, y, k] of L.stalls) { const g = stall(x, y, 98, 20, { fish: 'sky', bun: 'must', fruit: 'green' }[k], 'cream', 14, 17, { pole: 30, cloth: { bun: 'coral', fruit: 'must' }[k], goods: (g, X, ty) => { if (k === 'fish') { g.drawImage(ice, X + 11, ty + 1); for (let i = 0; i < 4; i++) { g.drawImage(fishS, X + 14 + i * 18, ty - 2); g.drawImage(fishS, X + 11 + i * 18, ty + 5); } } else if (k === 'bun') { g.drawImage(steamer, X + 12, ty - 16); g.drawImage(steamer, X + 52, ty - 16); } else fruits.forEach((c, i) => g.drawImage(c, X + 9 + i * 27, ty - 8)); } }); if (k === 'bun') steams.push([x + 28, g.ty - 14, 1], [x + 68, g.ty - 14, 1]); stand(k, x + 49, g.ty + 13, { noShadow: 1 }); }
  /* 내 좌판 */
  const ty = stall(mx - mw / 2, my, mw, 32, 'red', 'cream', 24, 20, { pole: 40, cloth: 'green', sw: 16.4 }).ty, bx = [mx - 70, mx + 18, mx + 70];
  [heap('spinach', 1, 1, 46), heap('naengi', 8, 2, 46), heap('radish', 8, 3, 46)].map(s => s.cv()).forEach((c, i) => add(ty + 25, g => { g.fillStyle = '#7f4b38'; g.fillRect(bx[i] - 18, ty + 19, 45, 3); g.drawImage(c, bx[i] - 31, ty - 24); }));
  stand('clerk', mx - 26, ty + 15, { noShadow: 1 });
  const garlic = (() => { const s = new Px(14, 34); s.box(6, 0, 1, 30, P.straw.c[1]); for (let i = 0; i < 5; i++) { s.part(ell(4, 6 + i * 5, 3, 2.8), P.white, { r: 1, base: .7 }); s.part(ell(9, 8 + i * 5, 3, 2.8), P.cream, { r: 1, base: .75 }); } return s.outline().cv(); })(), chili = (() => { const s = new Px(14, 34); s.box(6, 0, 1, 28, P.straw.c[1]); for (let i = 0; i < 6; i++) { s.part(cap(6, 4 + i * 4, 2, 10 + i * 4, 1.6, .6), P.red, { r: 1, base: .5 }); s.part(cap(7, 5 + i * 4, 11, 11 + i * 4, 1.6, .6), P.red, { r: 1, base: .6 }); } return s.outline().cv(); })();
  add(ty + 24.6, g => { g.drawImage(garlic, mx - mw / 2 + 15, my + 42); g.drawImage(chili, mx + mw / 2 - 28, my + 42); });
  /* 둘레 소품 */
  const e = mx + mw / 2, w0 = mx - mw / 2;
  sprite(Goods.crate(34, 'coral', 1), e + 4, feet - 44, 28); sprite(Goods.crate(30, 'must'), e + 14, feet - 24, 28); sprite(Goods.sack('cream', 'must'), w0 - 30, feet - 48, 28); sprite(Goods.sack('stone', 'cream'), w0 - 42, feet - 32, 28); sprite(Goods.bucket(), w0 - 20, feet - 28, 20); sprite(Goods.cat(), e + 46, feet - 12, 22);
  if (phone) { sprite(Goods.bench(), 316, 600, 22); sprite(Goods.bucket('coral'), 6, 470, 20); sprite(Goods.crate(32, 'lime'), 352, 440, 28); J(8, 690, 24, 26); J(32, 698, 20, 20); } else { sprite(Goods.bench(), 566, 298, 22); sprite(Goods.crate(32, 'lime'), 604, 262, 28); sprite(Goods.bucket('coral'), 502, 226, 20); }
  /* 손님: 앞의 둘은 같은 마지막 한 단을 놓고 마주 본다 */
  const cu = [['granny', mx - 84, 'spinach', 1, 1, 82], ['uncle', mx - 38, 'spinach', 1, -1, 87], ['lady', mx + 26, 'naengi', 0, 0, 87], ['kid', mx + 72, 'radish', 0, 0, 77]];
  cu.forEach(([n, x], i) => stand(n, x, feet + (i % 2) * 3, { hop: n === 'kid' }));
  const bub = cu.map(([n, x, v, hot, tl, h], i) => ({ c: UI.bubble(v, hot, tl).cv(), x: x - 18, y: feet - h + 1 + (i % 2) * 3, i }));
  stand('cook', ...L.cook);
  if (phone) { stroll('tray', 90, L.lane[0], -11); stroll('grandpa', 210, L.lane[1], 9, 1); stroll('girl', 330, L.lane[0] + 8, 15); stroll('student', 150, L.back + 4, 12); stroll('dad', 330, L.back - 2, -10); stand('shopper', 52, 236); }
  else { stroll('tray', 446, L.lane[0], -13); stroll('grandpa', 196, L.lane[1], 11, 1); stroll('student', 70, L.back + 8, 14); stroll('dad', 560, L.back, -11); stroll('girl', 236, L.lane[0] + 10, 17); stand('shopper', 46, 150); }
  const mg = [0, 1, 2].map(i => Goods.magpie(i).cv()), mgOver = g => { const q = tm % 5; g.drawImage(mg[q < .25 || (q > .5 && q < .75) ? 1 : q > 3 && q < 3.3 ? 2 : 0], mx + 46, my - 17); };
  add(ty + 26, mgOver);
  { const tr = plum(150, 150, 4, [40, 148, -1.35, 40, 6]), tc = tr.cv(), ts = castShadow(tr, 146), x = phone ? 282 : -8, y = phone ? 786 : 278; add(y, g => g.drawImage(tc, x, y - 146), g => g.drawImage(ts, x, y)); }
  /* 장날 깃발 줄 */
  const [fa, fb, fc, fd] = phone ? [98, 142, 176, 128] : [212, 56, 432, 42], fcol = ['#df5043', '#f3c24f', '#4c9d52', '#4f93c0', '#f3e4c6'], fdk = ['#8f2638', '#a96722', '#1f5742', '#38689a', '#b89a82'];
  const flags = g => { const n = Math.round((fc - fa) / 11); let px = fa, py = fb; for (let x = fa; x <= fc; x++) { const q = (x - fa) / (fc - fa), y = Math.round(fb + (fd - fb) * q + Math.sin(q * Math.PI) * (phone ? 8 : 16) + Math.sin(tm * 1.4 + q * 5) * .6); g.fillStyle = '#4f2a2b'; g.fillRect(x, Math.min(y, py), 1, Math.abs(y - py) + 1); py = y; const k = (x - fa) % 11, i = Math.floor((x - fa) / 11); if (k > 1 && k < 9) { const h = Math.round(8 - Math.abs(k - 5) * 1.9 + Math.sin(tm * 3 + i) * .6); g.fillStyle = (k > 6 ? fdk : fcol)[i % 5]; g.fillRect(x, y + 1, 1, Math.max(1, h)); } } };
  /* 7-3 빛 */
  const glow = (r, cols) => { const c = mk(r * 2, r * 2), g = c.getContext('2d'); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r + .5, y - r + .5) / r; if (d >= 1) continue; const i = Math.min(cols.length - 1, Math.floor((1 - d) * cols.length)); g.fillStyle = cols[i]; g.fillRect(x, y, 1, 1); } return c; };
  const g1 = glow(54, ['rgba(255,190,90,.09)', 'rgba(255,190,90,.17)', 'rgba(255,200,110,.26)']), g2 = glow(24, ['rgba(255,200,100,.12)', 'rgba(255,210,120,.18)']);
  const puff = [3, 4, 6, 8].map(r => { const s = new Px(r * 2 + 1, r * 2 + 1); s.part(ell(r, r, r, r), P.white, { r: 2, base: .85, k: .8 }); return s.cv(); });
  steams.push([L.pot[0] - 1, L.pot[1] - 30, 1.7]);
  const steam = g => { for (const [x, y, k] of steams) for (let i = 0; i < 7; i++) { const q = (tm * .32 + i / 7) % 1, s = puff[Math.min(3, Math.floor(q * 3.2 * Math.min(1.25, k)))]; g.globalAlpha = q < .4 ? .55 : q < .7 ? .35 : .18; g.drawImage(s, Math.round(x + Math.sin(q * 6 + i * 2) * 4 * k + q * 9 - s.width / 2), Math.round(y - q * 30 * k - s.height / 2)); } g.globalAlpha = 1; };
  const fl = Array.from({ length: Math.round(W * H / 2600) }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, z: hash(i, 3), p: hash(i, 4) * 6 }));
  const snow = g => { for (const f of fl) { const v = 13 + f.z * 26, Y = Math.round((f.y + tm * v) % (H + 8) - 4), X = Math.round(((f.x + tm * v * .35 + Math.sin(tm * 1.1 + f.p) * 6) % W + W) % W); g.fillStyle = '#ffffff'; if (f.z > .9) { g.fillRect(X, Y - 1, 1, 3); g.fillRect(X - 1, Y, 3, 1); } else if (f.z > .35) { g.fillRect(X, Y, 2, 2); g.fillStyle = '#b9cce8'; g.fillRect(X + 1, Y + 1, 1, 1); } else g.fillRect(X, Y, 1, 2); } for (let i = 0; i < 9; i++) { const y = (hash(i, 9) * H + tm * 15) % H | 0, x = (hash(i, 8) * W * .5 + tm * 13 + Math.sin(tm * 2 + i) * 5) % W | 0; g.fillStyle = i % 2 ? '#ee92ac' : '#ffc3cf'; g.fillRect(x, y, 2, 1); g.fillRect(x + (Math.floor(tm * 4 + i) % 2), y + 1, 1, 1); } };
  
  ents.sort((a, b) => a.y - b.y || a.i - b.i);
  /* 화면 틀 */
  const U = L.ui, drop = c => { const n = mk(c.width, c.height + 3), g = n.getContext('2d'); g.drawImage(c, 0, 3); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(40,28,70,.42)'; g.fillRect(0, 0, n.width, n.height); g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); return n; };
  const ui = [[UI.day(), ...U.day], [UI.btn('book'), ...U.btn[0]], [UI.btn('snd'), ...U.btn[1]], [UI.btn('x'), ...U.btn[2]], [UI.goods(), ...U.goods], [UI.guests(['granny', 'uncle', 'lady', 'kid'], U.guests[2], U.guests[3]), U.guests[0], U.guests[1]]].map(([s, x, y]) => [drop(s.cv()), x, y]);
  const shl = mk(W, H), sl = shl.getContext('2d');
  const spark = (g, x, y, q) => { const r = q < .25 ? 1 : q < .5 ? 3 : q < .75 ? 2 : 0; if (!r) return; g.fillStyle = '#ffe486'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); };
  /* vw,vh: 보이는 창(장면보다 작으면 가운데를 보여 주고, 화면 틀은 모서리에 붙는다) */
  return { W, H, kind, ents, draw(g, t, vw = W, vh = H) { tm = t; const ox = -Math.round((W - vw) / 2), oy = -Math.round((H - vh) / 2); g.setTransform(1, 0, 0, 1, ox, oy); g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0);
    sl.clearRect(0, 0, W, H); for (const e of ents) if (e.shadow) e.shadow(sl); g.globalAlpha = .34; g.drawImage(shl, 0, 0); g.globalAlpha = 1;
    flags(g); lanPos.forEach(([x, y], i) => g.drawImage(lan, x + Math.round(Math.sin(t * 1.3 + i) * .7), y));
    for (const e of ents) e.draw(g);
    g.globalAlpha = .85 + Math.sin(t * 7) * .1; g.drawImage(g1, L.pot[0] - 54, L.pot[1] - 62); g.globalAlpha = 1; for (const [x, y] of lanPos) g.drawImage(g2, x - 16, y - 12);
    steam(g);
    const lx = bx[0], ly = ty - 10; spark(g, lx - 15, ly - 4, (t * .7) % 1.6); spark(g, lx + 16, ly + 2, (t * .7 + .8) % 1.6); spark(g, lx + 8, ly - 13, (t * .7 + .4) % 1.6);
    for (const q of bub) g.drawImage(q.c, q.x, q.y + (Math.sin(t * 2.2 + q.i * 1.3) > .3 ? -1 : 0));
    { const q = (t * .6) % 1, x = mx - 14, y = ty - 28 + Math.round(q * 5); if (q < .75) { g.fillStyle = '#7dbcd9'; g.fillRect(x, y, 2, 3); g.fillRect(x, y - 1, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(x, y + 1, 1, 1); } }
    snow(g); g.setTransform(1, 0, 0, 1, 0, 0); for (const [c, x, y] of ui) g.drawImage(c, x > W / 2 ? x - W + vw : x, y > H / 2 ? y - H + vh : y); } };
}
G.FarmArt = { P2, _: { hx, hash, vn, fbm, mk, ell, rect, rr, cap, poly, rot, or, castShadow, snap, un, text, scaleS, wall, village, flat, lab, near, rim, R, PW, PH, PF, cache, withSnow: (v, f) => { const o = SNOW; SNOW = v; try { return f(); } finally { SNOW = o; } } }, P, C, PAL, Px, person, actor, CAST, Goods, heap, UI, awning, counter, roof, gukbap, cauldron, plum, ground, hills, market, LAY };
})(window);

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 규칙과 움직임만(그림 없음). Node 에서도 돌아가서 숫자를 잴 수 있다.
// 좌표: 앞 = (sin h, cos h), h 가 커지면 왼쪽으로 돈다. 조향 +1 = 왼쪽, -1 = 오른쪽. d > 0 = 길 가운데에서 왼쪽.
export const CFG = {
  LAPS: 3, KS: .8,    // KS: 카트와 사람 크기(길 폭은 코스마다 다르다: COURSES)
  vBase: 25, vBoost: 33, vSuper: 36.5, vBest: 40, vDraft: 4.2, drB: .7, vMax: 43, // vMax: 어떤 기술을 겹쳐도 넘지 못하는 빠르기
  turn: 1.2,          // 그냥 꺾기(rad/s)
  dBase: 1.12, dIn: 0.96, // 드리프트 회전 = 기본 + 안쪽으로 더 꺾은 만큼
  swA: .45, swB: .8, swM: .5,
  thud: .4, thudE: .3, // 뜀틀로 뛴 뒤 공중에서 드리프트를 미리 누르면(닿기 thudE 초보다 더 전) 착지가 쿵: 이만큼 느려지고 착지 부스터도 없다. 안 누르면 그냥 내려앉는다(손해 없음). 닿는 순간에 맞춰 누를 때만 착지 부스터라서 톡은 걸고 하는 기술이다. 방지턱·언덕 넘이는 해당 없음
  spillV: 0.62, stum: 0.7, jarStum: 1.8, // jarStum: 장독(sp 섬)에 스치면 이만큼 휘청인다(다른 섬은 1.1초). 서툰 사람이 틈으로 가면 갓길보다 느리도록 잰 값
  // 쏟으면 그 자리에서 이만큼 느려지고, 잠깐 휘청인다(벌점 초는 없다: 달리는 등수 = 끝 등수)
  tilt0: 0.54, tiltN: 0.049, // 탑이 기우는 빠르기 = tilt0 + tiltN * 층수
  K: 72, C: 4.4,      // 탑 출렁임(스프링·감쇠)
  tense: 0.62, slow: 0.3, slowN: 0.03, // 이만큼 기운 뒤에는 천천히 버틴다(조마조마한 구간)
  safeQ: 0.25, superQ: 0.75, bestQ: 0.92, // 놓는 때: 슝 → 아슬아슬 → 딱(쓰러지기 직전)
  tapQ: .5, tapA: .05, tapB: .38, // 톡 부스터: 놓은 뒤 이 사이에 방향을 풀고 드리프트를 톡
  // 무게감: 앞바퀴(kSt) → 가는 방향(kW) → 차체(kB·cB 스프링) 순서로 따라온다
  kSt: 17, kW: 13, kWd: 12, dLat: 0.09, wallOm: 0.9, kB: 85, cB: 12.5, bGrip: 0.085, bDrift: 0.36, bDin: 0.17,
};
const DS = 0.5, TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// 자판 조향: 톡 누르면 조금, 누르고 있으면 끝까지(약 0.13초). 떼면 더 빨리 풀리고, 반대로 꺾으면 가장 빠르다.
export function keySteer(o, l, r, dt) {
  const t = (l ? 1 : 0) - (r ? 1 : 0), v = o.v; if (t && v * t < 0) o.v = 0; else if (t && Math.abs(v) < .34) o.v = t * .34; else { const m = dt * (t ? 5.4 : 13); o.v = v + clamp(t - v, -m, m); }
  return o.v;
}
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };

// ---------- 트랙: 꺾인 점(지도 x 오른쪽, y 위)과 모서리 반지름 ----------
// 맵은 maps.js 에 있다. 길 위 자리는 모두 (s, d): s = 출발선에서 앞으로 간 거리(m), d = 길 가운데에서 왼쪽(+)/오른쪽(-)
import { MAPS, RULE } from './maps.js';
export const COURSES = MAPS;
// 바닥 종류: v 빠르기 배수(부스터 중엔 bv) · g 방향이 따라오는 정도 · l 옆으로 밀리는 정도
export const SURF = { mud: { v: .5, bv: 1, g: .85, l: 1.15 }, sand: { v: .7, bv: .95, g: .7, l: 1.5 }, soft: { v: .42, bv: 1, g: .95, l: 1.05 }, wet: { v: 1, bv: 1, g: .5, l: 1.7 }, ice: { v: 1, bv: 1, g: .3, l: 2.3 }, belt: { v: 1, bv: 1, g: 1, l: 1 }, pad: { v: 1, bv: 1, g: 1, l: 1 }, gap: { v: .99, bv: 1, g: 1, l: 1 } };
const cyc = (P, L, N, def) => { const a = new Float32Array(N).fill(def); if (!P || !P.length) return a; const Q = [...P].sort((x, y) => x[0] - y[0]), n = Q.length; for (let i = 0; i < N; i++) { const s = i / N * L; let j = 0; while (j < n && Q[j][0] <= s) j++; const b = Q[j % n], c = Q[(j + n - 1) % n], s0 = c[0] - (j === 0 ? L : 0), s1 = b[0] + (j === n ? L : 0), u = s1 > s0 ? (s - s0) / (s1 - s0) : 0; a[i] = c[1] + (b[1] - c[1]) * (.5 - .5 * Math.cos(Math.PI * u)); } return a; };
export function buildTrack(co = COURSES[0]) {
  const pts = co.pts, P = pts.map(p => ({ x: -p[0], z: p[1], r: p[2] })), n = P.length, seg = [];
  const arcs = P.map((c, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const h0 = Math.atan2(c.x - a.x, c.z - a.z), h1 = Math.atan2(b.x - c.x, b.z - c.z), t = wrap(h1 - h0), L = c.r * Math.tan(Math.abs(t) / 2);
    return { h0, h1, t, r: c.r, ax: c.x - Math.sin(h0) * L, az: c.z - Math.cos(h0) * L, bx: c.x + Math.sin(h1) * L, bz: c.z + Math.cos(h1) * L };
  });
  for (let i = 0; i < n; i++) {
    const p = arcs[(i + n - 1) % n], c = arcs[i];
    const len = Math.hypot(c.ax - p.bx, c.az - p.bz); if ((c.ax - p.bx) * Math.sin(c.h0) + (c.az - p.bz) * Math.cos(c.h0) < -1e-3) throw new Error('굽이가 겹침: ' + co.id + ' ' + i); // 이웃 모서리 둘이 직선보다 길면 길이 접힌다
    if (len > 1e-3) seg.push({ len, x: p.bx, z: p.bz, h: c.h0, k: 0 });
    seg.push({ len: Math.abs(c.t) * c.r, x: c.ax, z: c.az, h: c.h0, k: Math.sign(c.t) / c.r, corner: i });
  }
  const total = seg.reduce((a, s) => a + s.len, 0), N = Math.round(total / DS), ds = total / N;
  const T = { N, ds, L: total, x: new Float32Array(N), z: new Float32Array(N), h: new Float32Array(N), k: new Float32Array(N), corners: [] };
  let si = 0, base = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds; while (si < seg.length - 1 && s >= base + seg[si].len) { base += seg[si].len; si++; }
    const g = seg[si], u = s - base;
    if (!g.k) { T.x[i] = g.x + Math.sin(g.h) * u; T.z[i] = g.z + Math.cos(g.h) * u; T.h[i] = wrap(g.h); T.k[i] = 0; }
    else { const h = g.h + g.k * u; T.x[i] = g.x + (-Math.cos(h) + Math.cos(g.h)) / g.k; T.z[i] = g.z + (Math.sin(h) - Math.sin(g.h)) / g.k; T.h[i] = wrap(h); T.k[i] = g.k; }
  }
  let b = 0; for (const g of seg) { if (g.k) T.corners.push({ s0: b, s1: b + g.len, k: g.k, ang: g.k * g.len }); b += g.len; }
  // 출발선을 첫 직선 위로 옮긴다(배열을 돌림): 마지막 코너를 나와 방지턱 → 출발선
  const last = T.corners[T.corners.length - 1], shift = Math.round((34) / ds);
  const rot = a => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = a[(i + shift) % N]; return o; };
  T.x = rot(T.x); T.z = rot(T.z); T.h = rot(T.h); T.k = rot(T.k);
  const mv = s => ((s - shift * ds) % total + total) % total;
  T.corners = T.corners.map(c => ({ ...c, s0: mv(c.s0), s1: mv(c.s1) })).sort((a, b) => a.s0 - b.s0);
  void last;
  T.co = co; T.HW = co.hw; T.ev = co.ev || []; T.gust = co.gust || []; T.bumps = (co.bumps || []).map(b => b < 0 ? total + b : b);
  // 길 폭(반), 높이, 기울기: 자리마다 다르다
  T.w = cyc(co.W, total, N, co.hw); T.y = cyc(co.Y, total, N, 0); T.g = new Float32Array(N); for (let i = 0; i < N; i++) T.g[i] = (T.y[(i + 1) % N] - T.y[(i + N - 1) % N]) / (2 * ds);
  const lerp = a => s => { const f = ((s / ds) % N + N) % N, i = Math.floor(f), t = f - i; return a[i] + (a[(i + 1) % N] - a[i]) * t; }; T.yAt = lerp(T.y); T.wAt = lerp(T.w);
  for (const n of ['isl', 'patch', 'ramp', 'obs', 'mov', 'coin']) T[n] = (co[n] || []).map((o, i) => ({ ...o, i }));
  // 뜀틀: 길 위로 솟은 만큼. 옆 모서리는 1m 에 걸쳐 낮아진다
  T.rampAt = (s, d) => { for (const r of T.ramp) if (s >= r.s0 && s < r.s0 + r.len && d > r.d0 && d < r.d1) { const u = (s - r.s0) / r.len; return r.h * u * (.45 + .55 * u) * Math.min(1, d - r.d0, r.d1 - d); } return T.swell.length ? T.swAt(s, d) : 0; };
  // 너울: 길을 거슬러 굴러오는 물 언덕. 시각만으로 자리가 정해져 모두의 화면이 같다. 왼쪽(바다 쪽)일수록 높다
  T.swell = co.swell || []; T.now = 0;
  // alt = 왼쪽 절반과 오른쪽 절반이 번갈아 솟는 뜬다리
  T.swAt = (s, d, now = T.now) => { for (const w of T.swell) if (s > w.s0 && s < w.s1) { const p = s - w.s0 + w.v * now, e = Math.min(1, (s - w.s0) / 10, (w.s1 - s) / 10), hump = o => { const x = (((p + o) % w.gap) + w.gap) % w.gap; return x < w.len ? .5 - .5 * Math.cos(x / w.len * TAU) : 0; }; let q = clamp(w.alt ? d / 3.4 + .5 : (d / T.wAt(s) + 1) / 2, 0, 1); q = q * q * (3 - 2 * q); return e * (w.alt ? w.h1 * q * hump(0) + w.h0 * (1 - q) * hump(w.gap / 2) : (w.h0 + (w.h1 - w.h0) * q) * hump(0)); } return 0; };
  // 중앙 섬(길을 둘로 나누는 것): 앞뒤가 뾰족해 비껴 흐른다
  T.islAt = (o, s) => { const c = (o.d0 + o.d1) / 2, h = (o.d1 - o.d0) / 2, t = o.t ?? Math.min(7, (o.s1 - o.s0) * .3); return { c, h: h * Math.min(1, Math.max(0, (s - o.s0) / t), Math.max(0, (o.s1 - s) / t)) }; };
  // 움직이는 것: 시각만으로 자리가 정해져 모두의 화면과 기록이 같다
  T.movAt = (m, t) => { const a = Math.sin(t / m.T * TAU + (m.ph || 0)); return { s: m.s + (m.al || 0) * a, d: m.d + (m.ax || 0) * a, u: Math.cos(t / m.T * TAU + (m.ph || 0)) }; };
  T.at = s => ((Math.round(s / ds) % N) + N) % N;
  T.pt = (s, d = 0) => { const f = ((s / ds) % N + N) % N, i = Math.floor(f), j = (i + 1) % N, t = f - i, h = T.h[i] + wrap(T.h[j] - T.h[i]) * t; return { x: T.x[i] + (T.x[j] - T.x[i]) * t + Math.cos(h) * d, z: T.z[i] + (T.z[j] - T.z[i]) * t - Math.sin(h) * d, y: T.y[i] + (T.y[j] - T.y[i]) * t, h }; };
  // 아무 자리의 길 높이: o.gi(지난번에 가장 가깝던 자리)에서부터 찾아, 고가 위와 아래를 헷갈리지 않는다
  T.near = (x, z, i0, r = 16) => { let b = i0, m = 1e9; for (let q = -r; q <= r; q++) { const i = (i0 + q + N) % N, dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < m) { m = d; b = i; } } return b; };
  T.gy = o => { o.gi = T.near(o.x, o.z, o.gi || 0); return T.y[o.gi]; };
  T.bend = (s0, s1) => { let a = 0; for (let i = T.at(s0), n = Math.max(1, Math.round((s1 - s0) / ds)); n-- > 0; i = (i + 1) % N) a += Math.abs(T.k[i]) * ds; return a; }; // 이 구간에서 길이 굽은 양(라디안, 방향 없이)
  T.angle = (s, len) => { let a = 0; const i0 = T.at(s), m = Math.round(len / ds); for (let q = 0; q < m; q++) a += T.k[(i0 + q) % N] * ds; return a; };
  return T;
}

// ---------- 카트 ----------
export const RACERS = [
  { name: '나', lane: 0 }, { name: '생선가게 형', lane: -2.1, skill: 0.965, risk: 0.8 }, { name: '분식집 이모', lane: 2.0, skill: 0.975, risk: 0.88 }, { name: '채소가게 막내', lane: 0.3, skill: 0.945, risk: 0.7, soft: 1.9 },
];
export function newRace(T, rnd = Math.random) {
  const karts = RACERS.map((r, i) => {
    const slot = [1, 0, 2, 3][i]; // 나는 둘째 칸에서 출발
    const s = -4 - slot * 3.4, d = [-2, 2, -2, 2][slot], p = T.pt(s, d);
    return { id: i, me: i === 0, hum: i === 0, seat: i, name: r.name, r, x: p.x, z: p.z, h: p.h, mh: p.h, v: 0, a: 0, shed: 0, lat: 0, st: 0, w: 0, vs: 0, y: 0, vy: 0, slip: 0, drift: 0, dT: 0, peak: 0, boost: 0, vB: 0, n: RULE.tiers[0], tgt: RULE.tiers[0], th: 0, om: 0, c: 0, cool: 0, pitch: 0, pv: 0,
      spilled: 0, gw: 0, keep: RULE.tiers[0], rel: 9, press: 9, gap: 9, was: false, tapped: true, dash: 0, dr: 0, drOn: 0, bests: 0, taps: 0, drafts: 0, walls: 0, run: 0, runMax: 0, spin: 0, pot: 0, safe: 0, stum: 0, la: 0, us: 0, rh: 0, pl: -1, plt: -9, fell: 0, rj: 0, ae: 0, idx: T.at(s), s, d, lap: 0, prog: s, rank: slot + 1, fin: 0, laps: [], offs: r.lane, rr: 0.8, wall: 0, scr: 0, scA: 0, wrong: 0, inS: 0, inD: 0, top: 0, drifts: 0, supers: 0, hits: 0, yg: T.yAt(s), vg: 0, air: 0, lt: -9, pad: -1, got: new Set(), coin: 0, coins: 0, airs: 0, hz: 0 };
  });
  return { T, karts, deb: [], down: new Float32Array(T.obs.length), t: 0, on: T.ev.map(() => false), warn: T.ev.map(() => 0), mod: {}, go: false, ev: [], rnd, over: false, tower: true };
}
// 한순간에 깎지 않고 0.15초쯤에 걸쳐 덜어 낸다(화면이 덜컥 멈추지 않게)
// 이벤트 동안만 있는 것(e)은 그때만 살아 있다
export const live = (R, o) => o.e === undefined || !!R.on[o.e];
function events(R) { const n = R.on; for (let i = 0; i < R.T.ev.length; i++) { const e = R.T.ev[i], was = n[i], on = R.go && R.t >= e.t0 && R.t < e.t1; if (R.go && !R.warn[i] && R.t >= e.t0 - 3 && R.t < e.t1) { R.warn[i] = 1; ev(R, 'soon', null, { i, v: e }); } n[i] = on; if (on !== !!was) ev(R, on ? 'on' : 'off', null, { i, v: e }); } R.mod = {}; for (let i = 0; i < n.length; i++) if (n[i]) Object.assign(R.mod, R.T.ev[i]); }
const shed = (k, f) => { k.shed = Math.max(k.shed, k.v * f); };
const ev = (R, e, k, o) => { R.ev.push({ e, k, ...o }); };

function spill(R, k, dir, force) {
  if (k.n <= 0) return;
  k.n--; k.spilled++; k.lost = true; k.peak *= .7; k.cool = 0.9; k.drift = 0; k.lock = true; k.boost = 0; k.run = 0; k.tapped = true; shed(k, 1 - CFG.spillV); k.stum = CFG.stum;
  const lv = k.n, y = k.yg + k.y + (2.1 + lv * 0.34) * CFG.KS, L = { x: Math.cos(k.mh), z: -Math.sin(k.mh) }, F = { x: Math.sin(k.mh), z: Math.cos(k.mh) }, rnd = R.rnd;
  const off = dir * (0.35 + lv * 0.11) * CFG.KS, bx = k.x + L.x * off, bz = k.z + L.z * off;
  // 뒤에 붙은 카트가 있으면 그릇 하나는 그 머리로 날아간다(이 게임의 웃음 포인트)
  let aim = null, ad = k.me ? 32 : 15; for (const o of R.karts) { if (o === k || o.pot > 0 || o.fin) continue; const g = (k.x - o.x) * F.x + (k.z - o.z) * F.z, side = Math.abs((k.x - o.x) * L.x + (k.z - o.z) * L.z); if (g > 1.5 && g < ad && side < (k.me ? 9 : 5.5)) { ad = g; aim = o; } }
  // 뒤에 아무도 없으면 앞차에게 날아간다(내가 꼴찌일 때도 웃기고, 따라잡을 틈이 된다)
  if (!aim && k.me) { let fd = k.hits ? 30 : 60; for (const o of R.karts) { if (o === k || o.pot > 0 || o.fin) continue; const g = o.prog - k.prog; if (g > 1.5 && g < fd) { fd = g; aim = o; } } }
  for (let i = 0; i < 4; i++) {
    const type = i === 0 ? 0 : 1 + ((lv + i) % 4), tt = 0.55 + Math.max(0, (aim ? Math.hypot(aim.x - k.x, aim.z - k.z) : 0) - 8) * .014;
    const D = { type, x: bx + (rnd() - .5) * .5, y: y + rnd() * .2, z: bz + (rnd() - .5) * .5, vx: F.x * k.v * (.68 + rnd() * .2) + L.x * dir * (2.4 + rnd() * 3.4), vy: 4.2 + rnd() * 3.2, vz: F.z * k.v * (.68 + rnd() * .2) + L.z * dir * (2.4 + rnd() * 3.4), a: rnd() * 6.28, b: rnd() * 6.28, wa: (rnd() - .5) * 16, wb: (rnd() - .5) * 13, own: k.id, t: 0, life: 7 + rnd() * 1.5, rest: 0, aim: -1, dead: 0, gi: k.idx };
    if (aim && i === 3) { D.type = 4; D.aim = aim.id; D.tt = tt; D.x0 = D.x; D.y0 = D.y; D.z0 = D.z; aim = null; }
    R.deb.push(D);
  }
  if (R.deb.length > 72) R.deb.splice(0, R.deb.length - 72);
  k.th *= .6; k.c *= .4; k.om *= .4;
  ev(R, 'spill', k, { n: k.n, dir, by: force || '' });
}
function release(R, k) {
  const q = R.tower && k.n > 0 ? k.peak : Math.min(.62, k.peak);
  const dir0 = k.drift; k.drift = 0; if (k.dT > .25) k.us = 1;
  if (q < CFG.safeQ) return;
  // 마구 두드리기: 쉬지 않고 잇따라 놓으면 세 번째부터는 힘이 없다(한 코너에 두 번까지는 온전하다). 방향을 바꾸면 봐주되(S자 굽이) 굽은 길 근처(앞뒤 8m)에서 한 드리프트만 봐준다: 곧은 길에서 좌우로 짧게 이어 치면 조금씩 빨라지던 것을 막는다
  if (k.md !== dir0 && R.T.bend(k.s - (k.prog - k.sd) - 8, k.s + 8) > .06) k.mash = (k.mash || 0) * .4; k.md = dir0; k.mash = Math.max(0, (k.mash || 0) - (R.t - (k.mt || 0)) * .6) + 1; k.mt = R.t; if (k.mash > 2.4 && q < CFG.superQ) { ev(R, 'dud', k); return; }
  const sup = q >= CFG.superQ && k.n > 0 && !k.lost, best = sup && q >= CFG.bestQ; // 이번 드리프트에 쏟았으면 '아슬아슬'이 아니다
  // 오래 버틸수록 길고 세다. 쓰러지기 직전(딱)이 가장 세다
  const dur = .72 * q * q + (best ? 1.05 : sup ? .55 : 0); k.lq = Math.min(1, q + (best ? .1 : 0));
  if (best) k.v += 3; give(k, dur, best ? CFG.vBest : sup ? CFG.vSuper : CFG.vBoost); k.pv -= sup ? 3.4 : 2.2; k.rel = 0; k.tapped = q < CFG.tapQ;
  if (sup) { k.supers++; k.cool = .6; k.run++; k.runMax = Math.max(k.runMax, k.run); } else k.run = 0; if (best) k.bests++;
  ev(R, 'boost', k, { q, sup, best, dur });
  if (!k.hum && R.rnd() < (RULE.ai.tap)) k.auto = .1 + R.rnd() * .15; // 상대도 코스에 맞춰 톡 부스터를 쓴다
}
// 부스터 주기: 남은 것보다 길면 갈아 끼우고, 빠르기는 센 쪽을 쓴다
function give(k, dur, v) { k.vB = k.boost > .05 ? Math.max(k.vB, v) : v; k.boost = Math.max(k.boost, dur); }
// 발판: 그냥 밟으면 살짝만 민다. 밟는 순간 톡 누르거나 드리프트로 버티며 밟아야 제값을 준다. 이어 밟는 맵(chain)은 제대로 밟은 것만 이어진다(1단 → 2단 → 3단)
function pad(R, k, tp) {
  if (!tp) { if (k.pl === k.pad && R.t - k.plt < 3) return; k.pl = k.pad; k.plt = R.t; } // 같은 발판을 옆으로 넘나들며 또 받을 수 없다
  const q = k.drift ? clamp((k.peak - .3) / .4, 0, 1) : 0, ok = tp || q > 0 || (k.hum ? k.press < (k.drift ? .7 : .18) && !k.rh : 1), ch = R.T.co.chain, cd = R.T.co.chd || [0, .35, .75, 1.25], top = cd.length - 1, b = R.T.patch[k.pad].b || 0;
  if (!ok) { k.pw = R.t; k.v += .6; ev(R, 'boost', k, { q: .2, sup: false, by: 'pad', dur: 0, n: 0, weak: true, rh: k.rh && k.press < .42 }); return; }
  k.us = 1; k.pw = -9; k.pn = ch ? (R.t - (k.pt ?? -99) < ch ? Math.min(top, (k.pn || 0) + 1) : 1) : 0; k.pt = R.t;
  const dur = (ch ? cd[k.pn] : Math.max(b, k.hum ? .85 : .35, .35 + 1.15 * q)) * (R.mod.pad || 1), hi = ch ? k.pn === top : q > .7; give(k, dur, hi ? CFG.vBest : CFG.vSuper); k.v += (ch ? 2.5 : 1 + 1.5 * q) + (hi ? 2.5 : 0); k.pv -= 2.6; ev(R, 'boost', k, { q: 1, sup: false, by: 'pad', dur, n: k.pn, hi, tp: !q });
}
function tap(R, k) { k.tapped = true; k.auto = 0; k.taps++; k.grip = .5; const p = clamp((k.lq - CFG.tapQ) / (.9 - CFG.tapQ), 0, 1), dur = .16 + .34 * p; k.boost += dur; k.v += 1.2 + 1.8 * p; k.vB = Math.max(k.vB, CFG.vSuper); k.pv -= 2; ev(R, 'boost', k, { q: .5, sup: false, by: 'tap', dur }); }
export function stepKart(R, k, inp, dt) {
  const T = R.T; const steer = clamp(inp.steer || 0, -1, 1); const wantD = !!inp.drift, brake = !!inp.brake;
  if (k.pot > 0) { k.pot -= dt; }
  if (k.safe > 0) k.safe -= dt; if (k.stum > 0) k.stum -= dt; if (!wantD) k.lock = false;
  k.st += (steer - k.st) * Math.min(1, dt * CFG.kSt); const dir = Math.sign(inp.dir || (Math.abs(steer) > .25 ? steer : 0));
  // 누른 순간을 재는 기술 둘: 출발 대시('출발!'에 맞춰 누르기), 톡 부스터(놓은 뒤 방향을 풀고 톡)
  const edge = wantD && !k.was; k.was = wantD; if (edge) { k.gap = k.press; k.rh = k.us || k.press > 1.3 ? 0 : 1; k.us = 0; if (k.hum && k.rj && k.y > 0 && !k.ae) k.ae = R.t; } // rh: 1.3초 안에 헛손질(아무것도 못 얻은 짧은 톡)이 있었다. 박자로 두드리면 늘 이렇게 되고, 그때는 톡이 안 먹는다
  k.press = edge ? 0 : k.press + dt; k.rel += dt; let used = false;
  if (R.go && !k.dash && !k.fin) { if (k.hum ? k.press < .16 : R.rnd() < .5) { k.dash = 1; if (k.hum || R.rnd() < RULE.ai.dash) { give(k, 1.0, CFG.vSuper); k.v += 5; k.pv -= 3; k.dash = 2; used = true; ev(R, 'boost', k, { q: 1, sup: false, by: 'dash', dur: 1 }); } } else if (R.t > .3) k.dash = 1; }
  if (k.hum ? edge && !k.tapped && k.rel > CFG.tapA && k.rel < CFG.tapB && Math.abs(steer) < .3 && !inp.dir : k.auto > 0 && (k.auto -= dt) <= 0 && !k.drift) { tap(R, k); used = true; }
  if (k.hum && edge && !k.rh && k.gap > (k.la || 0) && R.t - k.lt < .22) { landTap(R, k); used = !inp.dir; }
  if (k.hum && edge && !k.rh && k.pad >= 0 && R.t - (k.pw ?? -9) < .24) { pad(R, k, 1); used = !inp.dir; }
  if (used) { k.lock = true; k.us = 1; }
  // 드리프트 시작·끝
  if (R.go && wantD && !k.lock && !k.drift && k.v > 11 && dir && k.spin <= 0 && k.y < .4) { k.drift = dir; k.lost = false; k.dT = 0; k.sd = k.prog; k.peak = 0; k.pv -= 1.6; k.om += k.drift * -1.1; k.vs += k.drift * 1.5; k.drifts++; ev(R, 'drift', k, { dir: k.drift }); }
  if (k.drift) { k.dT += dt; if (!wantD) release(R, k); else if (k.v < 8 || k.spin > 0) k.drift = 0; }
  // 발밑 바닥
  const up = k.y > .3; let sf = null, mud = R.mod.wet && !up ? SURF.wet : null; if (!up) for (const p of T.patch) if (live(R, p) && k.s > p.s0 && k.s < p.s1 && k.d > p.d0 && k.d < p.d1) { sf = p; mud = SURF[p.k]; if (p.k === 'pad') break; } // 겹치면 발판이 먼저
  if (sf && sf.k === 'pad' && k.pad !== sf.i && R.go && !k.fin) { k.pad = sf.i; pad(R, k); } else if (!sf || sf.k !== 'pad') k.pad = -1; if (sf && sf.k === 'gap' && R.go && !k.fin && !k.net && k.y < .05 && k.vy <= 0) drop(R, k); k.sf = sf ? sf.k : mud ? 'wet' : '';
  // 바람: 길 바깥(바다) 쪽일수록 세다. 몸은 옆으로 밀리고 탑은 바람 가는 쪽으로 휜다. dir 이 있으면 맵 한 방향으로 부는 돌풍
  let wind = 0; if (R.go) for (const g of T.gust) if (live(R, g) && k.s > g.s0 && k.s < g.s1) { if (g.dir !== undefined) { const h = T.h[k.idx] - g.dir; wind += Math.sin(h) * -g.w; k.tail = Math.cos(h) * g.w; } else wind += g.w * (.35 + .65 * clamp((k.d / T.w[k.idx] + 1) / 2, 0, 1)); } else if (g.dir !== undefined) k.tail = 0; k.wind = wind;
  // 회전
  const vf = clamp(k.v / 9, 0, 1);
  let w;
  if (k.drift) w = k.drift * (CFG.dBase + CFG.dIn * k.st * k.drift) * vf;
  else w = k.st * CFG.turn * vf * (1 - .16 * clamp((k.v - 25) / 12, 0, 1)) * (k.grip > 0 ? 1.18 : 1); if (k.grip > 0) k.grip -= dt;
  if (k.spin > 0) { k.spin -= dt; w *= .45; } if (up) w *= .5;
  // 길 끝 도움(나만): 벽 쪽으로 나가면 살짝 안으로 돌려 준다. 처음 하는 사람이 벽 때문에 쏟지 않게.
  if (k.me) k.idle = inp.steer || inp.dir || wantD ? 0 : (k.idle || 0) + dt;
  if (k.me && R.go && !k.fin && RULE.help) { const e = clamp((Math.abs(k.d) - (T.w[k.idx] - 5.6)) / 3.6, 0, 1) * RULE.help * (k.idle > 1.2 ? RULE.idle : 1), out = wrap(k.mh - T.h[k.idx]) + k.lat / Math.max(8, k.v) + (T.k[k.idx] * k.d < 0 ? -T.k[k.idx] * 3 : 0); if (e > 0 && out * k.d > 0) w -= clamp(out * 6, -2.8, 2.8) * e * vf; }
  // 드리프트 길잡이(나만): 이대로 돌면 0.6초 뒤 안쪽 벽에 닿을 때만 덜 돌게 한다. 처음 쓰는 드리프트가 벽으로 끝나지 않게. 벽을 향하지 않는 드리프트에는 아무 일도 없다.
  if (k.drift) k.gd = k.drift; if (k.me && (k.drift || k.rel < RULE.guideR) && k.gd && R.go && !k.fin && RULE.guide) { const v = k.v, u = RULE.guideT, kk = T.k[T.at(k.s + v * .3)], dp = k.d + (Math.sin(wrap(k.mh - T.h[k.idx])) * v + k.lat) * u + .5 * (k.w - kk * v) * v * u * u, ov = dp * k.gd - (T.w[k.idx] - 2.4); const cut = ov > 0 ? Math.min(1, ov / 3) * RULE.guide * vf : 0; w -= k.gd * cut; k.gw += (cut - k.gw) * Math.min(1, dt * 8); } else k.gw = 0; // gw = 덜어 낸 꺾기: 탑은 손이 꺾은 만큼 기운다
  // 가는 방향(mh)은 바퀴가 끌고, 차체(h)는 옆 미끄러짐 각(slip)만큼 앞서 돈다. 놓으면 스프링이 살짝 되튀며 곧게 이어진다.
  k.w += (w - k.w) * Math.min(1, dt * (k.drift ? CFG.kWd : CFG.kW) * (mud ? mud.g : 1)); k.mh = wrap(k.mh + k.w * dt);
  const sp = clamp((k.v - 12) / 20, 0, 1), bt = k.drift ? k.drift * (CFG.bDrift + CFG.bDin * k.st * k.drift) * vf : k.w * CFG.bGrip * sp;
  k.vs += ((bt - k.slip) * CFG.kB - k.vs * CFG.cB) * dt; k.slip += k.vs * dt; k.h = wrap(k.mh + k.slip);
  // 빠르기
  let tv = R.go ? CFG.vBase * (k.me ? 1 : k.pace || 1) : 0, rate = 1.15;
  // 바람 타기: 앞 카트 바로 뒤에 잠깐 붙어 있으면 조금 더 빨라진다
  if (R.go && !k.fin && k.v > 16) { let on = false; const sn = Math.sin(k.mh), cs = Math.cos(k.mh); for (const o of R.karts) { if (o === k || o.fin) continue; const dx = o.x - k.x, dz = o.z - k.z, f = dx * sn + dz * cs; if (f > 1.8 && f < 12 && Math.abs(dx * cs - dz * sn) < 1.25 && Math.abs(wrap(o.mh - k.mh)) < .5) { on = true; break; } } k.dr = clamp(k.dr + (on ? dt : -dt * 1.6), 0, 1.1); if (!k.drOn && k.dr > .55) { k.drOn = 1; k.drafts++; ev(R, 'draft', k); } else if (k.drOn && !on && k.dr < .55) { k.drOn = 0; k.dr = 0; /* 다시 받으려면 새로 붙어 있어야 한다 */ if (k.v > 20 && !k.drift) give(k, CFG.drB, CFG.vSuper); } } else { k.dr = 0; k.drOn = 0; }
  // 미끄러지는 동안은 길게 끌수록 느려진다: 필요한 만큼만 끌고 놓아야 빠르다
  const drag = k.drift ? 1 - .06 - .13 * clamp((k.dT - .7) / 1.1, 0, 1) : 1; tv *= drag;
  if (k.boost > 0) { k.boost -= dt; tv = k.vB * (k.drift ? .5 + drag * .5 : 1) * (k.me ? 1 : Math.min(1, k.pace || 1)); rate = 4.2; if (k.boost <= 0) k.boost = 0; }
  else if (k.v > tv) rate = 1.5;
  if (k.drOn) tv += CFG.vDraft; if (k.tail) tv += k.tail * .9;
  tv *= 1 - clamp(T.g[k.idx] * 1.15, -.17, .2); // 오르막은 느리고 내리막은 빠르다
  if (mud && mud.v < 1 && !k.fin) { tv *= k.boost > 0 ? mud.bv : mud.v; if (k.boost <= 0) rate = Math.max(rate, 3); }
  if (k.spin > 0) { tv *= .55; rate = 2.6; }
  if (k.stum > 0) { tv = Math.min(tv, CFG.vBase * .7); }
  if (k.me && k.idle > 1.2 && k.wall > 0 && !k.fin) { tv *= RULE.lean; rate = Math.max(rate, 1.6); } // 손을 놓고 벽에 기대어 가면 느려진다
  if (brake) { tv = 6; rate = 2.2; }
  if (k.pot > 0 && !k.me) { tv *= .82; }
  if (k.fin) { tv = 13; rate = 1.4; }
  const v0 = k.v; k.a += ((tv - k.v) * rate - k.a) * Math.min(1, dt * 16); k.v = clamp(k.v + k.a * dt, 0, CFG.vMax);
  if (k.shed > 0) { const q = Math.min(k.shed, (k.shed * 8 + 3) * dt); k.shed -= q; k.v = Math.max(0, k.v - q); } k.top = Math.max(k.top, k.v);
  k.lat += ((k.drift ? -k.drift * k.v * CFG.dLat * (mud ? mud.l : 1) : mud && mud.l > 1.4 ? -k.w * k.v * .1 * mud.l : 0) + wind * .55 - k.lat) * Math.min(1, dt * (k.drift ? 3.6 : 5.5)); // 드리프트 중엔 바깥으로 조금 밀린다
  const fx = Math.sin(k.mh), fz = Math.cos(k.mh);
  k.x += (fx * k.v + fz * k.lat) * dt; k.z += (fz * k.v - fx * k.lat) * dt;
  if (sf && sf.k === 'belt') { const h = T.h[k.idx]; k.x += (Math.sin(h) * (sf.u || 0) + Math.cos(h) * (sf.l || 0)) * dt; k.z += (Math.cos(h) * (sf.u || 0) - Math.sin(h) * (sf.l || 0)) * dt; }
  // 길 위 자리
  let bi = k.idx, bd = 1e9; for (let q = -6; q <= 10; q++) { const i = (k.idx + q + T.N) % T.N, dx = k.x - T.x[i], dz = k.z - T.z[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; bi = i; } }
  if (bd > 400) { for (let i = 0; i < T.N; i++) { const dx = k.x - T.x[i], dz = k.z - T.z[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; bi = i; } } }
  const pi = k.idx; k.idx = bi; const H = T.h[bi], lx = Math.cos(H), lz = -Math.sin(H);
  k.d = (k.x - T.x[bi]) * lx + (k.z - T.z[bi]) * lz;
  const along = (k.x - T.x[bi]) * Math.sin(H) + (k.z - T.z[bi]) * Math.cos(H);
  let s = bi * T.ds + along; const ps = k.s; k.s = s; let ds = s - ps; if (ds < -T.L / 2) ds += T.L; if (ds > T.L / 2) ds -= T.L; k.prog += ds; void pi;
  // 벽과 중앙 섬. sd = 막힌 쪽(왼 +1, 오른 -1), ex = 넘어간 만큼
  const hit = (sd, ex, isl) => { k.x -= lx * sd * ex; k.z -= lz * sd * ex; k.d -= sd * ex;
    // 벽 쪽 속도만 지우고 벽을 따라 미끄러진다. 세게 박을 때만 느려진다.
    const rel = wrap(k.mh - H), vn = Math.sin(rel) * sd * k.v + k.lat * sd;
    if (vn > 0) { if (k.wall <= 0 && vn > 2.6) { k.shed = Math.max(k.shed, k.v * clamp(.05 + (vn - 2.6) * .032, .05, .26) * RULE.wall); if (!k.fin) { k.walls++; k.run = 0; k.pt = -99; const lost = (vn > 4 || isl === 2) && k.coin ? k.coin : 0; if (lost) k.coin = 0; k.lostC = lost; if (isl && k.hum) k.stum = Math.max(k.stum, isl === 2 ? CFG.jarStum : 1.1); k.tapped = true; k.boost *= vn > 5 ? 0 : .4; } k.om += sd * Math.min(CFG.wallOm, vn * .1); k.lat = -sd * Math.min(1.6, vn * .16); ev(R, 'wall', k, { vn, sd, lost: k.lostC || 0, jar: isl === 2 ? 1 : 0 }); k.lostC = 0; } else k.lat = Math.abs(k.lat) * -sd * .3; k.v -= Math.min(k.v * .25, vn * .5) * dt; k.mh = wrap(k.mh - rel * Math.min(1, dt * 13)); if (k.wall < .4) k.wall = .4; }
    if (k.wall < .12) k.wall = .12; };
  const rad = .8 * CFG.KS, lim = T.w[bi] - rad; s = ((s % T.L) + T.L) % T.L;
  for (const o of T.isl) if (s > o.s0 && s < o.s1 && k.y < (o.h || 9)) { const g = T.islAt(o, s), e = k.d - g.c, m = g.h + rad; if (g.h > .02 && Math.abs(e) < m) { const sd = e > 0 ? -1 : 1, ex = m - Math.abs(e), push = Math.min(ex, .25 + 14 * dt), n0 = R.ev.length; let deep = 0; if (ex > .9 && k.wall <= 0) { k.shed = Math.max(k.shed, k.v * .3); k.om += (R.rnd() - .5) * 3; deep = 1; } hit(sd, push, o.sp ? 2 : 1); if (R.ev.length > n0) { k.scr = .8; k.scA = 0; } else if (k.v > 8) { if (deep) { if (k.scr < 1) { k.scr = 1.2; k.scA = 0; ev(R, 'scrape', k, { sd, hard: 1 }); } } else if (k.scr <= 0 && (k.scA += push) > .5) { k.scr = .6; k.scA = 0; ev(R, 'scrape', k, { sd, hard: 0 }); } } } } // sp: 스치기만 해도 모은 덤을 쏟는 섬(장독). 섬 앞머리의 비스듬한 면에 거의 나란히 닿으면 벌 없이 옆으로 밀려나는데(벽 쪽 속도가 2.6 을 못 넘어서), 그때는 '긁힘' 신호만 낸다(불똥과 소리. 속도·덤은 그대로라 기록은 안 바뀐다). 깊이 박혀 속도를 잃을 때는 hard
  if (Math.abs(k.d) > lim) { const sd = Math.sign(k.d); hit(sd, Math.abs(k.d) - lim); }
  fly(R, k, dt);
  if (k.wall > 0) k.wall -= dt; if (k.scr > 0) k.scr -= dt; if (k.scA > 0) k.scA = Math.max(0, k.scA - dt * 1.5);
  // 탑: 꺾는 반대쪽으로 기운다. 드리프트를 끌수록 쌓이고, 놓으면 바로 선다.
  const hold = k.me && k.drift ? clamp((k.dT - .5) / .4, 0, 1) : 0, drive = -(k.w + k.drift * k.gw * hold * (k.n < 4 ? RULE.guideC : RULE.guideD)) * k.v / 38, rN = (CFG.tilt0 + CFG.tiltN * (k.n + hold * Math.max(0, RULE.tiltLow - k.n))) * RULE.tilt; // 짧게 연타하면 빨리 기울지 않는다
  if (k.drift) { k.c += drive * rN * (Math.abs(k.c) > CFG.tense ? (CFG.slow + Math.max(0, k.n - 4) * (k.me ? CFG.slowN : 0)) * (k.me ? RULE.slow : 1) : 1) * dt; if (k.c * k.drift > 0) k.c *= 1 - Math.min(1, dt * 7); } else k.c += (drive * .26 - k.c) * Math.min(1, dt * 9);
  if (wind && R.tower) { k.wc = (k.wc || 0) + (clamp(wind * .15, -.5, .5) - (k.wc || 0)) * Math.min(1, dt * 3); if (k.drift) k.c += wind * .055 * dt; } else if (k.wc) k.wc *= 1 - Math.min(1, dt * 4);
  k.om += ((k.c + (k.wc || 0) - k.th) * CFG.K - k.om * CFG.C) * dt; k.th += k.om * dt;
  if (k.drift) k.peak = Math.max(k.peak, Math.min(1, Math.abs(k.c)));
  k.pv += (-k.pitch * 60 - k.pv * 6 - clamp((k.v - v0) / Math.max(dt, .001), -60, 60) * .16) * dt; k.pitch += k.pv * dt;
  if (k.cool > 0) k.cool -= dt;
  if (!R.tower) { k.th = k.c = k.om = 0; if (k.drift) k.peak = Math.min(.95, k.peak + Math.abs(drive) * .62 * dt); }
  else if (Math.abs(k.th) >= 1 && k.cool <= 0 && !k.fin) spill(R, k, Math.sign(k.th));
  // 방지턱
  if (R.go) for (const bp of T.bumps) { const a = ((ps - bp) % T.L + T.L) % T.L, b = a + ds; if (a > T.L / 2 && b >= T.L && k.v > 9 && k.y < .2) { k.vy = 4.6 + Math.max(0, k.vg); k.y += .01; k.air = 0; ev(R, 'bump', k, { th: k.th }); if (R.tower && !k.fin) { if (Math.abs(k.th) > .55 && k.cool <= 0) spill(R, k, Math.sign(k.th), 'bump'); else k.om += (R.rnd() - .5) * 5; } } }
  // 바퀴
  if (R.go && !k.fin) {
    const lp = Math.floor(k.prog / T.L) + 1;
    if (lp > k.lap) {
      if (k.lap > 0) k.laps.push(R.t);
      k.lap = lp;
      if (lp > CFG.LAPS) { k.fin = R.t; k.keep = k.n; k.drift = 0; ev(R, 'finish', k); }
      else { k.tgt = RULE.tiers[lp - 1]; if (R.tower && k.n < k.tgt) { const add = k.tgt - k.n; k.n = k.tgt; ev(R, 'load', k, { add, n: k.n, lap: lp }); } else if (lp > 1) ev(R, 'lap', k, { lap: lp }); }
    }
  }
}
// ---------- AI ----------
export function aiInput(R, k, dt, o = {}) {
  const T = R.T, me = R.lead || R.karts[0], A = RULE.ai, skill = o.skill || (k.r.skill || 1) * A.pace * (T.co.ai || 1), risk = o.risk || (k.r.risk || .85) + A.risk, HW = T.w[T.at(k.s + 7 + k.v * .4)];
  if (!k.me) { // 너무 벌어지지 않게 조금만 맞춘다
    const gap = k.prog - me.prog; const ez = (R.ease || 0) * (k.r.soft || 1), tgt = (skill - ez) * (1 - (gap > 0 ? Math.min(.2 + ez * .6, gap / (260 - Math.min(.1, ez) * 1300)) : Math.max(-.045, gap / 700))); k.pace = (k.pace || 1) + (tgt - (k.pace || 1)) * Math.min(1, dt * 1.2);
  }
  const look = 7 + k.v * .4, i = T.at(k.s + look), kk = T.k[i];
  let off = kk ? Math.sign(kk) * Math.min(1, Math.abs(kk) * 16) * HW * .5 : (k.r.lane || 0) * .8;
  // 가까운 부스터 발판은 셋 가운데 둘쯤 밟고 간다
  if (!k.me && !k.fin) { const S0 = ((k.s % T.L) + T.L) % T.L; for (const p of T.patch) if (p.k === 'pad' && live(R, p) && p.s0 > S0 + 3 && p.s0 < S0 + 32 && (p.i + k.id + k.lap) % 3 && !T.patch.some(q => q.k === 'mud' && q.s0 > p.s0 && q.s0 < p.s1 + 12)) { off = (p.d0 + p.d1) / 2; break; } }
  // 앞의 그릇·카트 피하기
  if (!o.blind) { for (const D of R.deb) { if (D.y - (D.gy || 0) > .6 || D.dead || D.used || D.type === 0) continue; const g = gapTo(k, D); if (g.f > 1 && g.f < 15 && Math.abs(g.s) < 1.7) { off += g.s > 0 ? -2.2 : 2.2; break; } } }
  for (const c of R.karts) { if (c === k) continue; const g = gapTo(k, c); if (g.f > 0 && g.f < 7 && Math.abs(g.s) < 1.7 && c.v < k.v + 1) off += g.s > 0 ? -1.7 : 1.7; }
  if (k.fin) off = clamp(off, -1.6, 1.6);
  // 앞을 막는 것(중앙 섬·장애물·움직이는 것)은 가까운 빈 쪽으로 비킨다
  let lim = HW - 2.2; { const S0 = ((k.s % T.L) + T.L) % T.L, dodge = (a, b, c, m) => { if (a > S0 + 34 || b < S0) return; const e = k.offs - c; if (Math.abs(off - c) < m) { const w = T.w[T.at(Math.max(a, S0))] - 1.4; let sd = Math.abs(k.d - c) > .4 && a < S0 + 14 ? Math.sign(k.d - c) : Math.sign(e || off - c || 1); if (Math.abs(c + sd * m) > w) sd = -sd; off = c + sd * m; } };
    { let g = null; for (const o of T.isl) { if (!o.go) dodge(o.s0, o.s1, (o.d0 + o.d1) / 2, (o.d1 - o.d0) / 2 + 1.6); else if (o.go > 0 && o.s0 < S0 + 64 && o.s1 > S0 && (!g || o.s0 < g.s0)) g = o; } if (g) off = g.d1 + g.gw / 2 + ((k.id % 3) - 1) * .4; } // 틈이 있는 두 무리(go)는 가장 가까운 틈 하나만, 64m 앞에서부터 한가운데로 거의 한 줄(±0.4m)로 꿰어 간다. 34m 앞에서 겨누면 굽이 안쪽을 돌던 카트가 제때 못 나와 두꺼운 무리를 스쳤고(세 대에 한 대꼴로 판마다 2번 넘게), 다음 틈까지 한꺼번에 겨누면 지나는 틈에서 벗어났다. 넓은 갓길로 돌게 하면 판마다 4번 넘게 부딪혔다
    for (const o of T.obs) if (live(R, o) && !(R.down[o.i] > R.t)) dodge(o.s, o.s + 1, o.d, o.r + 1.5); for (const p of T.patch) if (live(R, p) && SURF[p.k].v < 1) { if (p.k === 'gap' && (p.i + k.id) % 2) { if (p.s0 - 22 < S0 + 12 && p.s1 > S0) off = clamp((p.d0 + p.d1) / 2, -HW + 3, HW - 3); } else dodge(p.k === 'gap' ? p.s0 - 11 : p.s0, p.s1, (p.d0 + p.d1) / 2, (p.d1 - p.d0) / 2 + (p.k === 'gap' ? 1.6 : .7)); }
    for (const m of T.mov) { if (!live(R, m)) continue; const t = R.t + Math.max(0, m.s - S0) / Math.max(12, k.v), q = T.movAt(m, t); dodge(q.s, q.s + 1.5, q.d, m.r + 1.9); } }
  k.offs += (clamp(off, -lim, lim) - k.offs) * Math.min(1, dt * 3);
  const p = T.pt(k.s + look, k.offs), want = Math.atan2(p.x - k.x, p.z - k.z), e = wrap(want - k.mh);
  let steer = clamp(e * 2.6, -1, 1);
  if (k.pot > 0) steer = clamp(steer + Math.sin(R.t * 7 + k.id) * .8, -1, 1);
  const near = T.angle(k.s + 1, 17), rest = T.angle(k.s, 9.5);
  let drift = !!k.drift;
  if (!drift) { if (Math.abs(near) > .5 && Math.abs(T.angle(k.s, 7)) > .1 && !o.noDrift && k.spin <= 0) { drift = true; steer = Math.sign(near) * Math.max(.6, Math.abs(steer)); k.rr = !k.me && R.rnd() < A.best ? .94 : risk + (k.me ? 0 : (R.ease || 0) * 1.2) + (R.rnd() - .5) * (o.spread ?? .3); } }
  else { if (Math.abs(rest) < .2 || (R.tower && Math.abs(k.th) > k.rr) || Math.sign(rest) !== k.drift || (!R.tower && k.dT > 1.1)) drift = false; }
  return { steer, drift };
}
const gapTo = (k, o) => { const dx = o.x - k.x, dz = o.z - k.z, s = Math.sin(k.mh), c = Math.cos(k.mh); return { f: dx * s + dz * c, s: dx * c - dz * s }; };

// 지붕 틈: 빨랫줄에 받혀 도로 튀어 오른다. 빠르기를 크게 잃고 탑이 출렁인다
function drop(R, k) { k.vy = 6.4; k.y = .01; k.air = 0; k.vg = 0; k.drift = 0; k.boost = Math.min(k.boost, .1); k.hz++; k.fell = 1; k.run = 0; shed(k, .42); if (k.hum) k.stum = Math.max(k.stum, 1); if (R.tower && Math.abs(k.th) > .5 && k.cool <= 0) spill(R, k, Math.sign(k.th), 'land'); else k.om += (k.th >= 0 ? 1 : -1) * 2.6; ev(R, 'gap', k); }
// 위아래: 길 높이와 뜀틀을 따라가다, 땅이 더 빨리 꺼지면 떠오른다. 내려앉는 순간 드리프트를 톡 누르면 '착지 부스터'
export function fly(R, k, dt) {
  const T = R.T, s = ((k.s % T.L) + T.L) % T.L, g1 = T.yAt(s) + T.rampAt(s, k.d); if (Math.abs(g1 - k.yg) > 4) { k.yg = g1; k.vg = 0; }
  const abs = k.yg + k.y, vg = (g1 - k.yg) / dt; k.yg = g1;
  if (k.y <= 0 && k.vy <= 0) { if (k.vg - vg > 26 * dt && k.v > 14 && vg > -200) { k.vy = Math.min(10, k.vg) * (R.mod.jump ? 1.35 : 1); k.y = Math.max(.001, abs + k.vy * dt - g1); k.air = 0; k.vg = 0; k.rj = T.ramp.some(r => s > r.s0 + r.len - 3 && s < r.s0 + r.len + 4 && k.d > r.d0 && k.d < r.d1) || T.swell.length && T.swAt(s, k.d) > .5 ? 1 : 0; k.rw = T.swell.length && T.swAt(s, k.d) > .02 ? 1 : 0; /* 낮은 물결에서 떠도 고리가 보이므로 너울 뜀으로 친다 */ k.ae = 0; } else { k.y = 0; k.vg = clamp(vg, -14, 11); } return; }
  k.vy -= 19 * dt; k.y = abs + k.vy * dt - g1; k.air += dt;
  if (k.y <= 0) { k.y = 0; const a = k.air, f = vg - k.vy; k.vy = 0; k.vg = clamp(vg, -14, 11); k.air = 0; if (a < .12) return; ev(R, 'land', k, { air: a, rj: a > (k.rw ? .2 : .4) && k.rj && !k.fell ? 1 : 0 }); if (k.net || k.fin) return;
    if (a > (k.rw ? .2 : .4)) /* 너울·뜬다리는 낮게 떠도 고리가 보이므로 톡을 받아 준다(가장 짧은 부스터) */ { const fell = k.fell; k.fell = 0; k.lt = fell ? -9 : R.t; k.la = Math.min(1.1, a); if (!fell) k.airs++; let sp = 0; if (a <= .4) ; /* 낮은 뜀은 쟁반을 안 흔든다 */ else if (R.tower && k.n > 0 && Math.abs(k.th) > .62 && k.cool <= 0) { sp = 1; k.lt = -9; spill(R, k, Math.sign(k.th), 'land'); } else k.om += Math.sign(k.th || 1) * Math.min(2.4, f * .16); const early = !fell && k.rj && k.ae && R.t - k.ae > CFG.thudE; if (sp) ; /* 쏟은 착지에는 톡이 없다 */ else if (!fell && !early && (k.hum ? k.press < .16 && k.gap > Math.max(.56, k.la) : R.rnd() < RULE.ai.tap)) landTap(R, k); else { shed(k, early ? CFG.thud : k.rw ? k.la < .4 ? 0 : Math.min(CFG.swM, .04 + 1.5 * Math.max(0, k.la - .65)) : .07); /* 높은 너울을 타고 톡을 놓치면 그만큼 더 늦다 */ if (early) { k.lt = -9; ev(R, 'thud', k); } } k.rj = 0; k.ae = 0; } }
}
function landTap(R, k) { k.us = 1; k.lt = -9; k.taps++; k.shed = 0; const dur = (R.T.co.land || 1.1) * (k.rw ? clamp(CFG.swA + CFG.swB * k.la, k.la < .4 ? .4 : .8, 1.5) : 1); /* 너울·뜬다리는 높이 떴다 닿을수록 오래 민다 */ give(k, dur, dur > 1.3 ? CFG.vBest : CFG.vSuper); k.v += k.la < .4 ? 1 : 3; k.pv -= 2.4; ev(R, 'boost', k, { q: .7, sup: false, by: 'land', dur }); }
const byRank = (a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog;
// 길 위의 것들: 부서지는 더미, 오가는 것, 줍는 것. 남이 모는 카트는 더미만 무너뜨린다
function things(R) {
  const T = R.T; if (!R.go) return;
  for (const k of R.karts) { const s = ((k.s % T.L) + T.L) % T.L, d = k.d || 0, rk = .75 * CFG.KS;
    for (const o of T.obs) { if (R.down[o.i] > R.t || !live(R, o)) continue; const e = s - o.s, f = d - o.d; if (Math.abs(e) > 3 || k.y > .9 || e * e + f * f > (o.r + rk) ** 2) continue; R.down[o.i] = R.t + 9; ev(R, 'smash', k, { o }); if (k.net || k.fin) continue; k.hz++; const b = k.boost > 0; shed(k, b ? .1 : .26); k.om += (f > 0 ? -1 : 1) * (b ? 1.3 : 2.6); k.run = 0; }
    if (k.net || k.fin) continue;
    for (const m of T.mov) { if (!live(R, m) || Math.abs(s - m.s) > (m.al || 0) + 4 || k.safe > 0 || k.y > (m.h || 1.3)) continue; const q = T.movAt(m, R.t), e = s - q.s, f = d - q.d; if (e * e + f * f > (m.r + rk) ** 2) continue; k.hz++; k.spin = .62; k.safe = 1.8; shed(k, .34); k.drift = 0; k.boost *= .3; k.lat = (f > 0 ? 1 : -1) * 3.4; k.om += (f > 0 ? -1 : 1) * 2.8; ev(R, 'crash', k, { m }); }
    if (k.hum) for (const c of T.coin) { if (!live(R, c)) continue; const e = s - c.s, f = d - c.d; if (Math.abs(e) > 2 || e * e + f * f > 2.6 || k.y > (c.y || 0) + 1.6 || k.y < (c.y || 0) - 1.6) continue; const id = k.lap * 1e3 + c.i; if (k.got.has(id)) continue; k.got.add(id); k.coins++; k.v += .3; ev(R, 'coin', k, { c }); if (++k.coin >= RULE.coins) { k.coin = 0; give(k, 1.1, CFG.vSuper); k.v += 3; k.pv -= 3; ev(R, 'boost', k, { q: 1, sup: false, by: 'coin', dur: 1.1 }); } }
  }
}
// ---------- 한 걸음 ----------
export function step(R, inp, dt, bot) {
  if (R.go) R.t += dt; R.T.now = R.t; events(R);
  for (const k of R.karts) {
    if (k.net) continue; // 남이 모는 카트(net.js 가 자리를 넣는다)
    let i; if (k.me && !k.fin && !bot) i = inp; else i = aiInput(R, k, dt, k.me ? (bot || { skill: 1, risk: .8 }) : {});
    if (k.fin) i = { ...i, drift: false };
    stepKart(R, k, i, dt);
  }
  things(R);
  // 카트끼리: 겹친 만큼 부드럽게 벌리고, 다가오는 속도만 나눠 가진다(앞뒤는 빠르기로, 옆은 옆 밀림으로)
  const held = R.karts.filter(k => k.net).map(k => [k, k.x, k.z, k.v, k.lat, k.om, k.vs]); // 부딪히면 내가 계산하는 쪽만 밀린다
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const A = R.karts[a], B = R.karts[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d > 1.55 || d < 1e-4 || Math.abs(A.yg + A.y - B.yg - B.y) > 1.6) continue;
    const p = (1.55 - d) * .5 * (d < 1.05 ? .6 : .22), nx = dx / d, nz = dz / d; A.x -= nx * p; A.z -= nz * p; B.x += nx * p; B.z += nz * p; if (!R.go) continue;
    const as = Math.sin(A.mh), ac = Math.cos(A.mh), bs = Math.sin(B.mh), bc = Math.cos(B.mh), af = nx * as + nz * ac, al = nx * ac - nz * as, bf = nx * bs + nz * bc, bl = nx * bc - nz * bs;
    const vn = (bf * B.v + bl * B.lat) - (af * A.v + al * A.lat); if (vn >= 0) continue;
    const j = Math.min(1.8, -vn * .3); A.v = Math.max(0, A.v - af * j * .7); B.v += bf * j * .7; A.lat = clamp(A.lat - al * j, -5, 5); B.lat = clamp(B.lat + bl * j, -5, 5);
    if (!(A.bmp > R.t) && !(B.bmp > R.t)) { A.bmp = B.bmp = R.t + .5; const s2 = Math.min(1.5, .5 + j * .6); A.lat = clamp(A.lat - al * 1.1, -5, 5); B.lat = clamp(B.lat + bl * 1.1, -5, 5); A.om += al * s2; B.om -= bl * s2; A.vs -= al * af * j; B.vs += bl * bf * j; ev(R, 'touch', A, { o: B, j }); }
  }
  for (const [k, x, z, v, lat, om, vs] of held) { k.x = x; k.z = z; k.v = v; k.lat = lat; k.om = om; k.vs = vs; }
  // 쏟은 그릇
  const T0 = R.T; for (const D of R.deb) {
    D.t += dt; if (D.dead) { D.dead += dt; continue; }
    if (D.aim >= 0) { // 뒤차 머리로 날아가는 냄비
      const o = R.karts[D.aim], u = Math.min(1, D.t / D.tt), tx = o.x, tz = o.z, ty = o.yg + o.y + 2.2 * CFG.KS; D.x = D.x0 + (tx - D.x0) * u; D.z = D.z0 + (tz - D.z0) * u; D.y = D.y0 + (ty - D.y0) * u + Math.sin(u * Math.PI) * 1.9; D.a += D.wa * dt; D.b += D.wb * dt;
      if (u >= 1) { D.dead = .001; if (o.fin || o.safe > 0) continue; if (!o.me) o.pot = 2.4; o.safe = 5; o.om += (R.rnd() < .5 ? -1 : 1) * 4; R.karts[D.own].hits++; ev(R, 'pot', o, { by: R.karts[D.own] }); if (R.tower && o.n > 0 && !o.me && R.karts[D.own].hum) spill(R, o, R.rnd() < .5 ? -1 : 1, 'pot'); }
      continue;
    }
    D.gy = T0.gy(D);
    if (!D.rest && !D.q) { // q 가 있으면 물리엔진(phys.js)이 움직인다
      D.vy -= 20 * dt; D.x += D.vx * dt; D.y += D.vy * dt; D.z += D.vz * dt; D.a += D.wa * dt; D.b += D.wb * dt;
      const g = D.gy + (D.type === 0 ? .06 : .16);
      if (D.y < g) { D.y = g; if (Math.abs(D.vy) > 2) ev(R, 'clink', null, { x: D.x, z: D.z, type: D.type, v: Math.abs(D.vy) }); D.vy = Math.abs(D.vy) * .38; D.vx *= .62; D.vz *= .62; D.wa *= .55; D.wb *= .55; if (D.vy < 1.1 && Math.hypot(D.vx, D.vz) < 1.2) { D.rest = 1; } }
    }
    if (D.t > D.life) D.dead = .001;
    else if (D.y - D.gy < .7 && D.type !== 0 && !D.used) for (const k of R.karts) {
      if ((k.id === D.own && D.t < 1.6) || k.safe > 0 || k.fin || k.y > .5) continue; const dx = k.x - D.x, dz = k.z - D.z; if (dx * dx + dz * dz > 1.35) continue;
      if (D.q) { D.used = 1; D.life = Math.min(D.life, D.t + 1.1); } else D.dead = .001; k.spin = .62; k.safe = 2.4; shed(k, .28); if (k.drift) k.drift = 0; k.om += (R.rnd() < .5 ? -1 : 1) * (2.2 + R.rnd() * 1.6); if (D.own !== k.id) R.karts[D.own].hits++; ev(R, 'slip', k, { by: R.karts[D.own], type: D.type }); break;
    }
  }
  if (R.deb.length && R.deb[0].dead > .6) R.deb = R.deb.filter(D => D.dead < .6);
  // 순위
  const ord = R.ord || (R.ord = [...R.karts]); ord.sort(byRank); for (let i = 0; i < ord.length; i++) ord[i].rank = i + 1;
}
export const record = k => k.fin || 0;
// 내가 먼저 들어왔을 때 나머지 기록은 지금까지의 평균 빠르기로 마저 셈한다
export function results(R) {
  const goal = CFG.LAPS * R.T.L;
  return R.karts.map(k => { const fin = k.fin || R.t + (goal - k.prog) / Math.max(12, k.prog / Math.max(1, R.t)); return { id: k.id, me: k.me, name: k.name, time: fin, spilled: k.spilled, rec: fin, keep: k.fin ? k.keep : k.n }; }).sort((a, b) => a.rec - b.rec);
}

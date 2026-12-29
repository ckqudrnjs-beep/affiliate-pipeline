/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 규칙과 움직임만(그림 없음). Node 에서도 돌아가서 숫자를 잴 수 있다.
import { LEVELS, DAILY, GRAPH, TITLE_LV, THEMES, SEEDS } from './levels.js';
export const CFG = {
  walk: 3.2, run: 5.4, accel: 16, brake: 11,
  wK: 70, wC: 7.2, wG: .05, stillV: .1, stillW: .02,   // 흔들림 스프링·감쇠·쏠림, '얼음' 문턱
  carrySlow: .045, carryMin: .6, carryWob: .7, carryDamp: .08, // 짐: 느려짐·더 크게·더 오래 흔들림(많이 일수록 일찍 멈춰야 함)
  // 의심: 빛 속에서 움직이면 참. 빛이 처음 닿았을 때는 곧바로 멈추면 일부만 남고(봐줌), 움직이며 지나쳐 버리면 전부 쌓임
  susMove: 2.0, susRun: 3.6, susWob: .6, susDecay: .2, grace: .7, graceKeep: .3, graceUp: 1.2,
  markR: 1.35, markLife: 12, susMark: .36, searchT: 3, useMark: false, useSq: false, // '머리 많이 안 쓰고': 자국 기억·삑삑 오리 규칙은 끔(빛 = 얼음 하나만)
  // 바스락: 사탕을 집으면 가까운 주인이 멈칫한 뒤 그쪽을 비춘다. 그때 움직이는 인형이 보이면 불빛이 따라간다(멈추면 지나감)
  hear: 16, lookLag: .3, lookTurn: 8, lookT: .9, lookRange: 13, chase: 2,
  perfect: .6, lives: 3, dailyLose: 8, R: .32, sqR: .6, // 오늘의 가게는 들켜도 끝나지 않고 남은 시간이 dailyLose 초 줄어듦
  fair: .45, fairCap: .95, // 억울함 막기: 새 빛이 닿고 fair 초 안에 손을 뗐다면 남아 있던 의심 때문에 들키지는 않는다(의심은 fairCap 까지만 참)
  // 욕심 사탕(12/28 기획 2판): 문이 열린 뒤 더 집은 금빛 사탕. 하나마다 빛을 보고 멈췄을 때 남는 의심 +greedKeep, 억울함 막는 시간 −greedFair 초(바닥 fairMin). 들키면 주인이 먹어 그 판에서 없어짐. 빛이 오기 전에 멈춰 있으면 언제나 안전
  greedKeep: .35, greedFair: .1, fairMin: .1, star2: .7, // 별: 문 개수 1개, 사탕의 star2(올림, 적어도 문 개수+1) 2개, 전부 3개
  gRange: 7.6, gHalf: .36, rRange: 4, rHalf: .3, cRange: 7.5, cHalf: .28,
};
// ---- 셈: 브라우저마다 sin·cos·atan2·hypot 의 맨 끝자리가 달라 같은 조작이 다른 결과가 될 수 있다. 규칙 안에서는 사칙연산과 제곱근(어디서나 똑같음)만으로 만든 이 함수들을 쓴다: 서버가 조작 기록을 다시 돌려 확인할 수 있게. 규칙 파일에 Math.sin 같은 것을 다시 넣지 말 것(tests/test_dollshop.py 가 지킴)
const PI2 = 1.5707963267948966, TAU = 6.283185307179586;
const sinP = x => { const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210))))))); }, cosP = x => { const q = x * x; return 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132 * (1 - q / 182 * (1 - q / 240))))))); };
export const sin = a => { const k = Math.round(a / PI2), x = a - k * PI2, m = ((k % 4) + 4) % 4; return m === 0 ? sinP(x) : m === 1 ? cosP(x) : m === 2 ? -sinP(x) : -cosP(x); };
export const cos = a => sin(a + PI2);
export const hypot = (a, b, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
const atanP = z => { z = z / (1 + Math.sqrt(1 + z * z)); z = z / (1 + Math.sqrt(1 + z * z)); const q = z * z; let s = 0; for (let i = 21; i > 0; i -= 2) s = 1 / i - q * s; return 4 * z * s; }; // 0~1 만 받음: 각을 두 번 반으로 접은 뒤 급수
export const atan2 = (y, x) => { const a = Math.abs(y), b = Math.abs(x); if (!a && !b) return 0; let r = a <= b ? atanP(a / b) : PI2 - atanP(b / a); if (x < 0) r = 2 * PI2 - r; return y < 0 ? -r : r; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function kstDay(t = Date.now()) { const d = new Date(t + 9 * 3600e3); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
export const deliverPts = n => n <= 8 ? 10 * n * (n + 1) / 2 : 360 + (n - 8) * 60; // 1:10 2:30 3:60 5:150 8:360, 9개째부터는 하나에 60(한 방 몰아넣기가 순위를 정하지 않게)
// 빛이 닿은 뒤 t초 만에 손을 뗐을 때 남는 의심 비율(일찍 뗄수록 조금만 남음)
export const graceF = t => clamp(CFG.graceKeep + (t - CFG.grace) * CFG.graceUp, CFG.graceKeep, 1);
export const greed = g => g.door ? Math.max(0, g.p.carry - g.need) : 0; // 지금 이고 있는 욕심 사탕 수
export const starsFor = (g, n) => !g.door ? 0 : n >= g.total ? 3 : n >= g.star2 ? 2 : n >= g.need ? 1 : 0; // 사탕 n개를 들고 나가면 받는 별
const keepF = (g, t) => Math.min(1, graceF(t) + CFG.greedKeep * greed(g)), fairT = g => Math.max(CFG.fairMin, CFG.fair - CFG.greedFair * greed(g));
const ang = a => a - TAU * Math.round(a / TAU);
function segHits(ax, az, bx, bz, b) {
  const dx = bx - ax, dz = bz - az; let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[ax, dx, b.x - b.w / 2, b.x + b.w / 2], [az, dz, b.z - b.d / 2, b.z + b.d / 2]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
export function blocked(g, ax, az, bx, bz) { for (const b of g.blocks) if (b.h > .9 && segHits(ax, az, bx, bz, b)) return true; return false; }
export function lit(g, L, x, z) {
  if (!L || !L.on) return false; const dx = x - L.x, dz = z - L.z, d = hypot(dx, dz); if (d > L.range) return false; if (d < .2 && !L.cam) return true; /* 주인·로봇에 닿으면 들킴. 벽에 달린 카메라는 바로 밑(빛이 안 닿는데도 늘 들켜서 억울한 자리였음)이 아니라 비추는 쪽만 */
  if (Math.abs(ang(atan2(dx, dz) - L.dir)) > L.half) return false; return !blocked(g, L.x, L.z, x, z);
}
const inBlock = (g, x, z, m) => g.blocks.some(b => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
export const levelOf = n => n === 0 ? DAILY : n < 0 ? TITLE_LV : LEVELS[n - 1];
const ev = (g, k, o = {}) => g.ev.push({ k, ...o });

// 한 판 모드는 판마다 주인 움직임이 늘 같다(익히면 느는 판, 누구나 같은 조건). 오늘의 가게만 날마다 바뀐다
export const seedOf = n => n > 0 ? SEEDS[n - 1] || 1 : kstDay();
export function newGame(n = 1, seed = seedOf(n)) {
  const lv = levelOf(n), r = rng((seed + n * 7919) * 2654435761), [W, D] = lv.size;
  const g = {
    n, lv, daily: n === 0, seed, r, t: 0, k: 0, rec: null, at: [], over: false, win: false, why: '', score: 0, lives: CFG.lives, sus: 0, combo: 0,
    x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2,
    blocks: lv.b.map(([x, z, w, d, h, k]) => ({ x, z, w, d, h, k })),
    p: { x: lv.start[0], z: lv.start[1], vx: 0, vz: 0, wx: 0, wz: 0, wvx: 0, wvz: 0, v: 0, wob: 0, still: true, run: false, lastMove: -9, face: Math.PI, step: 0, litBy: 0, litT: 0, pend: 0, entry: false, relT: -1, push: false, held: 0, carry: 0, carried: [] },
    mark: null, guards: [], cams: [], robo: null, sq: (CFG.useSq ? lv.sq || [] : []).map(([x, z]) => ({ x, z, cd: 0, hit: 0 })),
    items: [], spots: [], si: 0, door: lv.door ? { x: lv.door[0], z: lv.door[1] } : null, box: lv.box ? { x: lv.start[0], z: lv.start[1] } : null,
    stats: { candy: 0, delivered: 0, perfect: 0, caught: 0, eaten: 0, freeze: 0, late: 0, maxCombo: 0, bigDrop: 0, missing: 0 }, ev: [], T: lv.T || 0, total: 0, need: 0, star2: 0, left: 0, eaten: 0, open: false, eff: 0,
    lag: lv.lag ?? THEMES[lv.th].lag ?? CFG.lookLag, lookT: lv.lookT ?? THEMES[lv.th].lookT ?? CFG.lookT, // 멈칫하는 초·비추는 초: 판 → 장소 → 기본값 순서
  };
  for (const gd of lv.g) g.guards.push(makeGuard(g, gd));
  for (const [x, z, base, amp, spd] of lv.cam || []) g.cams.push({ x, z, base: base * Math.PI / 180, amp: amp * Math.PI / 180, spd, L: { on: true, cam: 1, x, z, dir: 0, range: CFG.cRange, half: CFG.cHalf } });
  if (lv.robo) g.robo = { a: lv.robo[0], b: lv.robo[1], f: 0, x: lv.robo[0][0], z: lv.robo[0][1], dir: 0, on: !lv.roboAt, L: { on: !lv.roboAt, x: 0, z: 0, dir: 0, range: CFG.rRange, half: CFG.rHalf } };
  if (g.daily) { g.spots = spots(g, r); for (let i = 0; i < 9; i++) spawn(g); }
  else lv.c.forEach(([x, z], i) => g.items.push({ x, z, id: i, hx: x, hz: z }));
  g.total = g.items.length; g.need = g.door ? (lv.need ?? Math.ceil(g.total / 2)) : 0; g.open = g.need <= 0;
  g.star2 = Math.min(g.total, Math.max(g.need + 1, Math.ceil(g.total * CFG.star2))); g.left = g.total; // left: 아직 이 판에 남아 있는 사탕(이고 있는 것 포함). 주인이 먹으면 줄어듦
  return g;
}
function makeGuard(g, gd) {
  const G = { sp: gd.sp, back: gd.back || 0, graph: !!gd.graph, loop: !!gd.loop, pts: gd.p || null, i: 0, fw: 1, x: 0, z: 0, dir: 0, look: 0, mode: 'walk', t: 0, wait: gd.wait0 || 0, sweepT: 0, nextBack: 2 + g.r() * 3, chase: null, walking: false, L: { on: true, x: 0, z: 0, dir: 0, range: CFG.gRange, half: CFG.gHalf } };
  if (G.graph) { G.at = 3; G.to = 2; [G.x, G.z] = GRAPH.nodes[3]; } else { G.x = G.pts[0][0]; G.z = G.pts[0][1]; G.i = 1 % G.pts.length; }
  const t = target(G); G.dir = atan2(t[0] - G.x, t[1] - G.z); return G;
}
function target(G) { return G.graph ? GRAPH.nodes[G.to] : G.pts[G.i]; }
function nextNode(g, G) {
  if (G.graph) { const adj = GRAPH.links.filter(l => l.includes(G.to)).map(l => l[0] === G.to ? l[1] : l[0]), nb = adj.filter(i => i !== G.at); const pick = nb.length && g.r() < .85 ? nb[Math.floor(g.r() * nb.length)] : G.at; G.at = G.to; G.to = pick; return g.r() < .5 ? .8 + g.r() * 1.2 : 0; }
  const w = G.pts[G.i][2] || 0, n = G.pts.length;
  if (G.loop) G.i = (G.i + 1) % n; else { if (G.i + G.fw >= n || G.i + G.fw < 0) G.fw *= -1; G.i += G.fw; }
  return w;
}
function spots(g, r) { const out = []; let k = 0; while (out.length < 70 && k++ < 6000) { const x = g.x0 + 1 + r() * (g.x1 - g.x0 - 2), z = g.z0 + 1 + r() * (g.z1 - g.z0 - 2); if (inBlock(g, x, z, .7) || hypot(x - g.box.x, z - g.box.z) < 2.4 || out.some(p => hypot(p[0] - x, p[1] - z) < 1.3)) continue; out.push([x, z]); } return out; }
function spawn(g) { const s = g.spots[g.si++ % g.spots.length]; g.items.push({ x: s[0], z: s[1], id: g.si }); }

// ---- 조작 기록: 걸음(1/60초)마다의 조작을 1/32 칸으로 반올림하고 [이어진 걸음 수, 조작 번호, …] 로 적는다. 같은 판에 같은 기록을 넣으면 어디서나 똑같이 끝난다(서버 확인용)
export const RULES = 1; // 규칙이나 판을 고쳐 옛 기록과 견줄 수 없게 되면 1 올림
const q32 = v => Math.max(-32, Math.min(32, Math.round((+v || 0) * 32)));
export const inCode = inp => ((q32(inp.x) + 32) * 65 + q32(inp.z) + 32) * 2 + (inp.run ? 1 : 0);
export const inOf = c => { const a = c >> 1; return { x: (Math.floor(a / 65) - 32) / 32, z: (a % 65 - 32) / 32, run: !!(c & 1) }; };
export function recOk(L, max = 60 * 600) { if (!Array.isArray(L) || !L.length || L.length % 2 || L.length > 16000) return false; let k = 0; for (let i = 0; i < L.length; i += 2) { const n = L[i], c = L[i + 1]; if (!Number.isInteger(n) || !Number.isInteger(c) || n < 1 || c < 0 || c >= 8450) return false; k += n; if (k > max) return false; } return true; }
export function replay(n, L, seed = seedOf(n)) { const g = newGame(n, seed); for (let i = 0; i < L.length && !g.over; i += 2) { const inp = inOf(L[i + 1]); for (let j = L[i]; j > 0 && !g.over; j--) { step(g, inp, 1 / 60); g.ev.length = 0; } } return g; }

// inp: { x, z } 방향(길이 0~1), run
export function step(g, inp, dt) {
  if (g.over) return; { const c = inCode(inp), L = g.rec; inp = inOf(c); if (L) { if (L.length && L[L.length - 1] === c) L[L.length - 2]++; else L.push(1, c); } } g.k++; g.t += dt; const p = g.p, C = CFG, lv = g.lv;
  if (g.T && g.t >= g.T) { g.over = true; g.why = 'time'; g.win = true; ev(g, 'end'); return; }
  if (lv.roboAt && g.robo && !g.robo.on && g.t > lv.roboAt) { g.robo.on = g.robo.L.on = true; ev(g, 'robo'); }
  if (lv.fastAt && !g.fast && g.t > lv.fastAt) { g.fast = true; g.guards.forEach(G => { G.sp *= 1.3; G.back = Math.max(G.back, .35); }); ev(g, 'fast'); }
  // ---- 인형 ----
  if (p.held > 0) { p.push = false; p.held -= dt; if (p.held <= 0) { p.x = lv.start[0]; p.z = lv.start[1]; p.vx = p.vz = p.wx = p.wz = p.wvx = p.wvz = 0; g.sus = 0; g.eff = 0; g.mark = null; ev(g, 'back'); } }
  else {
    let ix = inp.x || 0, iz = inp.z || 0; const m = hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
    p.push = m > .05; p.run = !!inp.run && m > .1; const load = Math.max(C.carryMin, 1 - C.carrySlow * p.carry), sp = (p.run ? C.run : C.walk) * load, k = m > .05 ? C.accel : C.brake;
    const ax = clamp((ix * sp - p.vx) * k, -40, 40), az = clamp((iz * sp - p.vz) * k, -40, 40); p.vx += ax * dt; p.vz += az * dt;
    const wg = C.wG * (1 + C.carryWob * p.carry), wk = C.wK / (1 + .05 * p.carry), wc = C.wC / (1 + C.carryDamp * p.carry);
    p.wvx += (-wk * p.wx - wc * p.wvx - ax * wg) * dt; p.wvz += (-wk * p.wz - wc * p.wvz - az * wg) * dt; p.wx += p.wvx * dt; p.wz += p.wvz * dt;
    let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    if (inBlock(g, nx, p.z, C.R)) { nx = p.x; p.vx = 0; } if (inBlock(g, nx, nz, C.R)) { nz = p.z; p.vz = 0; }
    p.x = clamp(nx, g.x0 + C.R, g.x1 - C.R); p.z = clamp(nz, g.z0 + C.R, g.z1 - C.R);
    const v = hypot(p.vx, p.vz); if (v > .3) { p.face = atan2(p.vx, p.vz); p.step += v * dt * 2.3; }
    // 흔들림 크기: 가운데를 지나는 순간에도 0이 되지 않게 속도까지 셈
    const wob = hypot(p.wx, p.wz, p.wvx / Math.sqrt(wk), p.wvz / Math.sqrt(wk)), was = p.still; p.still = v < C.stillV && wob < C.stillW; if (!p.still) p.lastMove = g.t; if (p.still && !was) ev(g, 'freeze');
    p.v = v; p.wob = wob;
    for (let i = g.items.length - 1; i >= 0; i--) { const it = g.items[i]; if (hypot(it.x - p.x, it.z - p.z) < .62) { g.items.splice(i, 1); p.carry++; p.carried.push(it); g.at[p.carry] = g.k; g.stats.candy++; ev(g, 'candy', { x: it.x, z: it.z, n: p.carry }); noise(g, it.x, it.z); if (g.daily) spawn(g); } }
    for (const s of g.sq) { s.cd -= dt; if (s.cd <= 0 && v > .6 && hypot(s.x - p.x, s.z - p.z) < C.sqR) { s.cd = 1.6; s.hit = g.t; ev(g, 'squeak', { x: s.x, z: s.z }); alert(g, s.x, s.z, 1); } }
    if (g.box && p.carry > 0 && hypot(p.x - g.box.x, p.z - g.box.z) < 1.1) { const n = p.carry, add = deliverPts(n); g.score += add; g.stats.delivered += n; if (n >= 6) g.stats.bigDrop++; p.carry = 0; p.carried = []; ev(g, 'deliver', { n, add }); }
    if (g.door) {
      const op = p.carry >= g.need; if (op !== g.open) { g.open = op; ev(g, op ? 'open' : 'shut'); }
      if (op && hypot(p.x - g.door.x, p.z - g.door.z) < .9) { g.over = true; g.win = true; g.why = 'door'; g.got = p.carry; g.stars = starsFor(g, p.carry); g.score = 1000 * g.stars + Math.max(0, Math.round(600 - g.t * 6)) + p.carry * 50; ev(g, 'door', { stars: g.stars }); ev(g, 'end'); return; }
    }
  }
  for (const G of g.guards) moveGuard(g, G, dt);
  for (const c of g.cams) { c.L.dir = c.base + c.amp * sin(g.t * c.spd); }
  if (g.robo && g.robo.on) moveRobo(g, dt);
  // ---- 빛과 의심 ----
  const lights = g.guards.map(G => G.L).concat(g.cams.map(c => c.L), g.robo ? [g.robo.L] : []); const ng = g.guards.length;
  let by = 0; if (p.held <= 0) lights.forEach((L, i) => { if (lit(g, L, p.x, p.z)) by |= 1 << i; });
  const was = p.litBy; p.litBy = by;
  if (by && p.held <= 0) {
    if (by & ~was) { // 새 빛이 닿은 순간
      if (p.still) { g.stats.freeze++; if (g.t - p.lastMove < C.perfect) { g.combo++; g.stats.perfect++; g.stats.maxCombo = Math.max(g.stats.maxCombo, g.combo); const add = g.daily ? 40 + 20 * Math.min(g.combo, 5) : 0; g.score += add; ev(g, 'perfect', { add, combo: g.combo }); } else ev(g, 'safe'); }
      else { ev(g, 'spotted'); if (!was) { p.entry = true; p.pend = 0; p.relT = -1; } }
      if (!was) p.litT = 0;
    }
    p.litT += dt;
    const rate = p.still ? 0 : p.v > .3 ? (p.run ? C.susRun : C.susMove) : C.susWob;
    if (p.entry) { // 빛이 처음 닿은 직후: 곧바로 멈추면 일부만 남음
      p.pend += rate * dt; if (p.push) p.relT = -1; else if (p.relT < 0) p.relT = p.litT; // 손을 뗀 때를 기억(다시 밀면 없던 일)
      if (p.still) { let add = p.pend * keepF(g, p.relT < 0 ? p.litT : p.relT); if (p.relT >= 0 && p.relT <= fairT(g)) add = Math.min(add, Math.max(0, C.fairCap - g.sus)); g.sus += add; p.pend = 0; p.entry = false; g.stats.late++; g.combo = 0; ev(g, 'phew', { add }); }
    } else if (!p.still) { g.sus += rate * dt; g.combo = 0; }
    if (CFG.useMark && p.still && (by & ((1 << ng) - 1))) { if (!g.mark || hypot(g.mark.x - p.x, g.mark.z - p.z) > .3) { if (g.mark) ev(g, 'markMove'); g.mark = { x: p.x, z: p.z, t: g.t }; } else g.mark.t = g.t; }
  } else if (p.entry) { g.sus += p.pend; p.pend = 0; p.entry = false; g.combo = 0; if (p.held <= 0) ev(g, 'seen'); } // 움직이며 빛을 지나쳐 버림: 다 들킴
  if (g.mark) {
    if (g.t - g.mark.t > C.markLife) { g.mark = null; ev(g, 'markGone'); }
    else if (hypot(p.x - g.mark.x, p.z - g.mark.z) > C.markR) for (const G of g.guards) if (lit(g, G.L, g.mark.x, g.mark.z)) { g.sus += C.susMark; g.stats.missing++; ev(g, 'missing', { x: g.mark.x, z: g.mark.z }); G.mode = 'search'; G.t = C.searchT; G.chase = { x: g.mark.x, z: g.mark.z }; g.mark = null; g.combo = 0; break; }
  }
  g.sus = clamp(g.sus - C.susDecay * dt, 0, 1.2); g.eff = g.sus + (p.entry ? p.pend * keepF(g, p.relT < 0 ? p.litT : p.relT) : 0);
  if (p.entry && (p.litT < fairT(g) || (p.relT >= 0 && p.relT <= fairT(g)))) g.eff = Math.min(g.eff, Math.max(g.sus, C.fairCap)); // 빛이 막 닿았거나 곧바로 손을 뗀 동안에는 들키지 않음
  if (g.eff >= 1 && p.held <= 0) caught(g);
}
function caught(g) {
  const p = g.p; if (g.daily) g.T = Math.max(g.t + .1, g.T - CFG.dailyLose); else g.lives--; g.stats.caught++; g.combo = 0; p.held = 2.3; p.entry = false; p.pend = 0;
  const eat = g.daily ? 0 : p.carried.splice(g.need).length; g.eaten += eat; g.left -= eat; g.stats.eaten += eat; ev(g, 'caught', { x: p.x, z: p.z, n: p.carry, eat }); // 문 개수를 넘긴 욕심 사탕은 주인이 먹음(그 판에서 없어짐)
  if (!g.daily) for (const it of p.carried) { it.x = it.hx; it.z = it.hz; g.items.push(it); }
  p.carry = 0; p.carried = []; if (g.door && g.open && g.need > 0) { g.open = false; ev(g, 'shut'); } g.guards.forEach(G => { G.chase = null; G.aim = null; G.shine = false; G.L.range = CFG.gRange; G.L.half = CFG.gHalf; if (G.off) goHome(g, G); else if (G.mode !== 'walk') G.mode = 'walk'; });
  if (g.lives <= 0) { g.over = true; g.why = 'caught'; g.win = !!g.daily; ev(g, 'end'); }
}
function noise(g, x, z) {
  if (!CFG.hear) return; let best = null, bd = CFG.hear; for (const G of g.guards) { const d = hypot(G.x - x, G.z - z); if (d < bd) { bd = d; best = G; } }
  if (!best) return;
  if (best.mode !== 'look') { best.mode = 'look'; best.lag = g.lag; best.saw = false; best.age = 0; ev(g, 'hear', { i: g.guards.indexOf(best), x, z }); }
  best.t = g.lookT; best.aim = { x, z }; best.path = undefined; best.shine = false;
}
function alert(g, x, z, loud) { let best = null, bd = 1e9; for (const G of g.guards) { const d = hypot(G.x - x, G.z - z); if (d < bd) { bd = d; best = G; } } if (best && bd < 14) { best.mode = 'search'; best.t = CFG.searchT; best.chase = { x, z }; ev(g, 'alert', { x, z }); } }
const turnTo = (a, b, m) => a + clamp(ang(b - a), -m, m);
// ---- 길찾기: 주인이 순찰 길을 벗어나 소리 난 곳까지 걸어갔다 돌아올 때만 쓴다 ----
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function grid(g) {
  if (g.grid) return g.grid; const c = .5, nx = Math.ceil((g.x1 - g.x0) / c), nz = Math.ceil((g.z1 - g.z0) / c), ok = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[i + j * nx] = inBlock(g, g.x0 + (i + .5) * c, g.z0 + (j + .5) * c, .45) ? 0 : 1;
  return g.grid = { c, nx, nz, ok, from: new Int32Array(nx * nz) };
}
const clearWay = (g, ax, az, bx, bz) => !g.blocks.some(b => segHits(ax, az, bx, bz, { x: b.x, z: b.z, w: b.w + .8, d: b.d + .8 }));
export function route(g, ax, az, bx, bz) { // a 에서 b 까지 가구를 돌아가는 길(점 목록). 못 가면 null
  if (clearWay(g, ax, az, bx, bz)) return [[bx, bz]];
  const { c, nx, nz, ok, from } = grid(g);
  const cell = (x, z) => { const i = clamp(Math.floor((x - g.x0) / c), 0, nx - 1), j = clamp(Math.floor((z - g.z0) / c), 0, nz - 1); if (ok[i + j * nx]) return i + j * nx; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < nx && v < nz && ok[u + v * nx]) return u + v * nx; } return -1; };
  const s = cell(ax, az), t = cell(bx, bz); if (s < 0 || t < 0) return null;
  from.fill(-1); from[t] = t; const q = [t];
  for (let h = 0; h < q.length && from[s] < 0; h++) { const u = q[h], ui = u % nx, uj = (u / nx) | 0; for (const [di, dj] of N4) { const vi = ui + di, vj = uj + dj; if (vi < 0 || vj < 0 || vi >= nx || vj >= nz) continue; const v = vi + vj * nx; if (ok[v] && from[v] < 0) { from[v] = u; q.push(v); } } }
  if (from[s] < 0) return null;
  const pts = [[g.x0 + (s % nx + .5) * c, g.z0 + (((s / nx) | 0) + .5) * c]]; for (let u = s; u !== t;) { u = from[u]; pts.push([g.x0 + (u % nx + .5) * c, g.z0 + (((u / nx) | 0) + .5) * c]); }
  const out = []; let cx = ax, cz = az, i = 0; // 줄 당기기: 곧게 갈 수 있는 가장 먼 점으로
  while (i < pts.length) { let k = i; for (let m = pts.length - 1; m > i; m--) if (clearWay(g, cx, cz, pts[m][0], pts[m][1])) { k = m; break; } out.push(pts[k]); [cx, cz] = pts[k]; i = k + 1; }
  return out;
}
function follow(G, s, dt) { // 길을 따라 s 만큼. 다 갔으면 false
  while (G.path && G.path.length) { const [tx, tz] = G.path[0], d = hypot(tx - G.x, tz - G.z); if (d < .08) { G.path.shift(); continue; } const m = Math.min(d, s); G.x += (tx - G.x) / d * m; G.z += (tz - G.z) / d * m; G.walking = true; G.dir = turnTo(G.dir, atan2(tx - G.x, tz - G.z), dt * 5); G.look = turnTo(G.look, 0, dt * 3); return true; }
  return false;
}
function goHome(g, G) { const t = target(G); G.mode = 'home'; G.path = route(g, G.x, G.z, t[0], t[1]); }
function moveGuard(g, G, dt) {
  const p = g.p; G.walking = false;
  if (p.held > 0) { G.L.dir = turnTo(G.L.dir, atan2(p.x - G.x, p.z - G.z), dt * 4); G.L.x = G.x; G.L.z = G.z; G.look = 0; return; }
  let sp = G.sp; const C = CFG;
  if (G.mode === 'look') { // 바스락 소리 쪽을 돌아본다. 안 보이면 걸어가서 본다
    G.age += dt;
    if (G.lag > 0) G.lag -= dt; // 멈칫(물음표)
    else {
      const dp = hypot(p.x - G.x, p.z - G.z);
      if (p.v > .3 && dp < C.lookRange && !blocked(g, G.x, G.z, p.x, p.z)) { G.aim.x = p.x; G.aim.z = p.z; if (!G.saw) { G.saw = true; if (!G.shine) G.lag = g.lag; ev(g, 'track', { i: g.guards.indexOf(G) }); } } // 걷거나 뛰는 게 보이면 (걸어가던 중이면 한 번 멈칫한 뒤) 쫓아 비춤
      const d = hypot(G.aim.x - G.x, G.aim.z - G.z), see = d < C.lookRange - 2 && !blocked(g, G.x, G.z, G.aim.x, G.aim.z);
      if (see || G.path === null || G.age > 9) { // 서서 비춘다
        G.path = undefined; G.shine = true;
        const want = atan2(G.aim.x - G.x, G.aim.z - G.z); G.dir = turnTo(G.dir, want, dt * C.lookTurn); G.look = turnTo(G.look, 0, dt * 6);
        if (Math.abs(ang(want - G.dir)) < .06) G.t -= dt * (hypot(p.x - G.aim.x, p.z - G.aim.z) < 2.2 ? 1 : 3); // 다 돌아본 뒤부터 센다. 그 자리에 아무것도 없으면 금방 돌아섬
        if (G.t <= 0 || G.age > 12) { G.aim = null; G.shine = false; ev(g, 'hmm', { i: g.guards.indexOf(G) }); if (G.off) goHome(g, G); else G.mode = 'walk'; }
      } else { // 안 보이는 곳: 길을 찾아 걸어간다
        G.shine = false; if (G.path === undefined) { G.path = route(g, G.x, G.z, G.aim.x, G.aim.z); G.off = true; }
        if (G.path && !follow(G, sp * (G.saw ? C.chase : 1.25) * dt, dt)) G.path = null; // 움직이는 걸 봤으면 뛰어온다
      }
    }
  } else if (G.mode === 'home') { if (!G.path || !follow(G, sp * dt, dt)) { G.mode = 'walk'; G.off = false; G.path = undefined; } // 순찰 길로 돌아감
  } else if (G.mode === 'search') { // 소리·빈 자국 쪽으로 가서 둘러본다(빛이 넓어지고 느려짐)
    G.t -= dt; const c = G.chase, d = hypot(c.x - G.x, c.z - G.z), want = atan2(c.x - G.x, c.z - G.z);
    if (d > 2.4 && !blocked(g, G.x, G.z, c.x, c.z)) { const s = Math.min(d - 2.4, sp * .9 * dt); G.x += sin(want) * s; G.z += cos(want) * s; G.walking = s > 0; if (inBlock(g, G.x, G.z, .3)) { G.x -= sin(want) * s; G.z -= cos(want) * s; } }
    G.dir = turnTo(G.dir, want, dt * 4); G.look = sin(g.t * 2.4) * .55; G.L.half = CFG.gHalf * 1.25;
    if (G.t <= 0) { G.mode = 'walk'; G.chase = null; G.L.half = CFG.gHalf; }
  } else if (G.mode === 'warn') { G.t -= dt; G.look *= Math.max(0, 1 - 3.9 * dt); if (G.t <= 0) { G.mode = 'turn'; G.t = 1.5; ev(g, 'turn'); } }
  else if (G.mode === 'turn') { G.t -= dt; G.look = turnTo(G.look, Math.PI, dt * 9); if (G.t <= 0) { G.mode = 'walk'; G.nextBack = 2.5 + g.r() * 3.5; } }
  else if (G.wait > 0) { G.wait -= dt; G.sweepT += dt; G.look = sin(G.sweepT * 2.1) * 1.0; }
  else {
    const t = target(G), d = hypot(t[0] - G.x, t[1] - G.z);
    if (d < .12) { G.wait = nextNode(g, G); G.sweepT = 0; }
    else { const s = Math.min(d, sp * dt); G.x += (t[0] - G.x) / d * s; G.z += (t[1] - G.z) / d * s; G.walking = true; G.dir = turnTo(G.dir, atan2(t[0] - G.x, t[1] - G.z), dt * 5); G.look = turnTo(G.look, 0, dt * 3); }
    if (G.back) { G.nextBack -= dt; if (G.nextBack <= 0) { if (g.r() < G.back) { G.mode = 'warn'; G.t = .5 + g.r() * .5; ev(g, 'warn', { i: g.guards.indexOf(G) }); } else G.nextBack = 1.5 + g.r() * 2.5; } }
  }
  if (G.mode === 'look' && G.aim && G.shine) { G.L.range = clamp(hypot(G.aim.x - G.x, G.aim.z - G.z) + 1.5, CFG.gRange, CFG.lookRange); G.L.half = CFG.gHalf * clamp(CFG.gRange / G.L.range, .6, 1); } // 멀리까지 길고 좁게
  else if (G.mode !== 'search') { G.L.range = CFG.gRange; G.L.half = CFG.gHalf; }
  G.L.x = G.x + sin(G.dir) * .25; G.L.z = G.z + cos(G.dir) * .25; G.L.dir = G.dir + G.look;
}
function moveRobo(g, dt) {
  const R = g.robo, t = R.f ? R.a : R.b, d = hypot(t[0] - R.x, t[1] - R.z);
  if (d < .1) R.f ^= 1; else { const s = Math.min(d, 1.45 * dt); R.x += (t[0] - R.x) / d * s; R.z += (t[1] - R.z) / d * s; R.dir = turnTo(R.dir, atan2(t[0] - R.x, t[1] - R.z), dt * 6); }
  R.L.x = R.x; R.L.z = R.z; R.L.dir = R.dir;
}

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 규칙과 움직임만(그림 없음). Node 에서도 돌아가서 숫자를 잴 수 있다.
// 좌표: 앞 = (sin h, cos h), h 가 커지면 왼쪽으로 돈다. 조향 +1 = 왼쪽, -1 = 오른쪽. d > 0 = 길 가운데에서 왼쪽.
export const CFG = {
  LAPS: 3, KS: .8,    // KS: 카트와 사람 크기(길 폭은 코스마다 다르다: COURSES)
  vBase: 25, vBoost: 33, vSuper: 36.5, vBest: 40, vDraft: 4.2, drB: .7, vMax: 43, // vMax: 어떤 기술을 겹쳐도 넘지 못하는 빠르기
  turn: 1.2,          // 그냥 꺾기(rad/s)
  dBase: 1.12, dIn: 0.96, // 드리프트 회전 = 기본 + 안쪽으로 더 꺾은 만큼
  spillV: 0.62, stum: 0.7, // 쏟으면 그 자리에서 이만큼 느려지고, 잠깐 휘청인다(벌점 초는 없다: 달리는 등수 = 끝 등수)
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
// 코스 셋. 첫 직선(출발 문·아케이드)은 모두 같고, 그 뒤가 갈수록 좁고 꼬불꼬불하다.
// hw 길 반폭 · tiers 바퀴마다 쟁반 층 · help 길 끝 도움(1 = 많이) · slow 휘청하는 구간의 빠르기 배수 · wall 벽에 박은 벌 · bumps 방지턱(출발선에서 뒤로 잰 거리 또는 코스 자리) · ai 상대 · cut 등급 기록(초)
export const COURSES = [
  { id: 'a', lv: '초급', mood: 'day', name: '큰길 한 바퀴', hw: 9.5, tiers: [3, 4, 5], help: 1, tilt: 1.3, slow: .95, wall: .7, bumps: [], ai: { pace: .925, risk: -.1, tap: 0, best: 0, dash: 0 }, cut: [60, 54, 49],
    pts: [[0, 92, 28], [74, 92, 25], [74, 24, 23], [136, 24, 25], [136, -58, 25], [0, -58, 24]] },
  { id: 'b', lv: '중급', mood: 'dusk', name: '먹자골목', hw: 8.4, tiers: [3, 5, 6], help: .5, tilt: 1, slow: 1, wall: 1.15, bumps: [-18], ai: { pace: .97, risk: 0, tap: .25, best: .1, dash: .4 }, cut: [68, 62, 56.5],
    pts: [[0, 92, 30], [62, 92, 18], [62, 38, 15], [106, 38, 15], [106, 88, 15], [138, 88, 15], [138, -30, 18], [90, -30, 20], [70, -58, 20], [0, -58, 19]] },
  { id: 'c', lv: '고수', mood: 'night', name: '뒷골목 굽이길', hw: 7.6, tiers: [4, 6, 7], help: .3, tilt: 1, slow: 1.15, wall: 1.25, bumps: [-18, 300], ai: { pace: 1, risk: .05, tap: .7, best: .5, dash: .8 }, cut: [74, 66.5, 60.5],
    pts: [[0, 92, 22], [48, 92, 15], [48, 44, 14], [77, 44, 14], [77, 96, 14], [106, 96, 14], [106, 54, 15], [132, 32, 15], [106, 8, 15], [132, -16, 14], [132, -46, 14], [102, -46, 14], [102, -14, 14], [73, -14, 14], [54, -58, 18], [0, -58, 17]] },
];
export function buildTrack(co = COURSES[1]) {
  const pts = co.pts, P = pts.map(p => ({ x: -p[0], z: p[1], r: p[2] })), n = P.length, seg = [];
  const arcs = P.map((c, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const h0 = Math.atan2(c.x - a.x, c.z - a.z), h1 = Math.atan2(b.x - c.x, b.z - c.z), t = wrap(h1 - h0), L = c.r * Math.tan(Math.abs(t) / 2);
    return { h0, h1, t, r: c.r, ax: c.x - Math.sin(h0) * L, az: c.z - Math.cos(h0) * L, bx: c.x + Math.sin(h1) * L, bz: c.z + Math.cos(h1) * L };
  });
  for (let i = 0; i < n; i++) {
    const p = arcs[(i + n - 1) % n], c = arcs[i];
    const len = Math.hypot(c.ax - p.bx, c.az - p.bz);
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
  T.co = co; T.HW = co.hw; T.bumps = co.bumps.map(b => b < 0 ? total + b : b); // 방지턱: 코너를 나와 탑이 바로 선 뒤
  T.at = s => ((Math.round(s / ds) % N) + N) % N;
  T.pt = (s, d = 0) => { const f = ((s / ds) % N + N) % N, i = Math.floor(f), j = (i + 1) % N, t = f - i, h = T.h[i] + wrap(T.h[j] - T.h[i]) * t; return { x: T.x[i] + (T.x[j] - T.x[i]) * t + Math.cos(h) * d, z: T.z[i] + (T.z[j] - T.z[i]) * t - Math.sin(h) * d, h }; };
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
    return { id: i, me: i === 0, hum: i === 0, seat: i, name: r.name, r, x: p.x, z: p.z, h: p.h, mh: p.h, v: 0, a: 0, shed: 0, lat: 0, st: 0, w: 0, vs: 0, y: 0, vy: 0, slip: 0, drift: 0, dT: 0, peak: 0, boost: 0, vB: 0, n: T.co.tiers[0], tgt: T.co.tiers[0], th: 0, om: 0, c: 0, cool: 0, pitch: 0, pv: 0,
      spilled: 0, keep: T.co.tiers[0], rel: 9, press: 9, was: false, tapped: true, dash: 0, dr: 0, drOn: 0, bests: 0, taps: 0, drafts: 0, walls: 0, run: 0, runMax: 0, spin: 0, pot: 0, safe: 0, idx: T.at(s), s, d, lap: 0, prog: s, rank: slot + 1, fin: 0, laps: [], offs: r.lane, rr: 0.8, wall: 0, wrong: 0, inS: 0, inD: 0, top: 0, drifts: 0, supers: 0, hits: 0 };
  });
  return { T, karts, deb: [], t: 0, go: false, ev: [], rnd, over: false, tower: true };
}
// 한순간에 깎지 않고 0.15초쯤에 걸쳐 덜어 낸다(화면이 덜컥 멈추지 않게)
const shed = (k, f) => { k.shed = Math.max(k.shed, k.v * f); };
const ev = (R, e, k, o) => { R.ev.push({ e, k, ...o }); };

function spill(R, k, dir, force) {
  if (k.n <= 0) return;
  k.n--; k.spilled++; k.lost = true; k.peak *= .7; k.cool = 0.9; k.drift = 0; k.lock = true; k.boost = 0; k.run = 0; k.tapped = true; shed(k, 1 - CFG.spillV); k.stum = CFG.stum;
  const lv = k.n, y = (2.1 + lv * 0.34) * CFG.KS, L = { x: Math.cos(k.mh), z: -Math.sin(k.mh) }, F = { x: Math.sin(k.mh), z: Math.cos(k.mh) }, rnd = R.rnd;
  const off = dir * (0.35 + lv * 0.11) * CFG.KS, bx = k.x + L.x * off, bz = k.z + L.z * off;
  // 뒤에 붙은 카트가 있으면 그릇 하나는 그 머리로 날아간다(이 게임의 웃음 포인트)
  let aim = null, ad = k.me ? 32 : 15; for (const o of R.karts) { if (o === k || o.pot > 0 || o.fin) continue; const g = (k.x - o.x) * F.x + (k.z - o.z) * F.z, side = Math.abs((k.x - o.x) * L.x + (k.z - o.z) * L.z); if (g > 1.5 && g < ad && side < (k.me ? 9 : 5.5)) { ad = g; aim = o; } }
  // 뒤에 아무도 없으면 앞차에게 날아간다(내가 꼴찌일 때도 웃기고, 따라잡을 틈이 된다)
  if (!aim && k.me) { let fd = k.hits ? 30 : 60; for (const o of R.karts) { if (o === k || o.pot > 0 || o.fin) continue; const g = o.prog - k.prog; if (g > 1.5 && g < fd) { fd = g; aim = o; } } }
  for (let i = 0; i < 4; i++) {
    const type = i === 0 ? 0 : 1 + ((lv + i) % 4), tt = 0.55 + Math.max(0, (aim ? Math.hypot(aim.x - k.x, aim.z - k.z) : 0) - 8) * .014;
    const D = { type, x: bx + (rnd() - .5) * .5, y: y + rnd() * .2, z: bz + (rnd() - .5) * .5, vx: F.x * k.v * (.68 + rnd() * .2) + L.x * dir * (2.4 + rnd() * 3.4), vy: 4.2 + rnd() * 3.2, vz: F.z * k.v * (.68 + rnd() * .2) + L.z * dir * (2.4 + rnd() * 3.4), a: rnd() * 6.28, b: rnd() * 6.28, wa: (rnd() - .5) * 16, wb: (rnd() - .5) * 13, own: k.id, t: 0, life: 7 + rnd() * 1.5, rest: 0, aim: -1, dead: 0 };
    if (aim && i === 3) { D.type = 4; D.aim = aim.id; D.tt = tt; D.x0 = D.x; D.y0 = D.y; D.z0 = D.z; aim = null; }
    R.deb.push(D);
  }
  if (R.deb.length > 72) R.deb.splice(0, R.deb.length - 72);
  k.th *= .6; k.c *= .4; k.om *= .4;
  ev(R, 'spill', k, { n: k.n, dir, by: force || '' });
}
function release(R, k) {
  const q = R.tower && k.n > 0 ? k.peak : Math.min(.62, k.peak);
  k.drift = 0;
  if (q < CFG.safeQ) return;
  const sup = q >= CFG.superQ && k.n > 0 && !k.lost, best = sup && q >= CFG.bestQ; // 이번 드리프트에 쏟았으면 '아슬아슬'이 아니다
  // 오래 버틸수록 길고 세다. 쓰러지기 직전(딱)이 가장 세다
  const dur = .72 * q * q + (best ? 1.05 : sup ? .55 : 0); k.lq = Math.min(1, q + (best ? .1 : 0));
  if (best) k.v += 3; give(k, dur, best ? CFG.vBest : sup ? CFG.vSuper : CFG.vBoost); k.pv -= sup ? 3.4 : 2.2; k.rel = 0; k.tapped = q < CFG.tapQ;
  if (sup) { k.supers++; k.cool = .6; k.run++; k.runMax = Math.max(k.runMax, k.run); } else k.run = 0; if (best) k.bests++;
  ev(R, 'boost', k, { q, sup, best, dur });
  if (!k.hum && R.rnd() < (T0(R).ai.tap)) k.auto = .1 + R.rnd() * .15; // 상대도 코스에 맞춰 톡 부스터를 쓴다
}
const T0 = R => R.T.co;
// 부스터 주기: 남은 것보다 길면 갈아 끼우고, 빠르기는 센 쪽을 쓴다
function give(k, dur, v) { k.vB = k.boost > .05 ? Math.max(k.vB, v) : v; k.boost = Math.max(k.boost, dur); }
function tap(R, k) { k.tapped = true; k.auto = 0; k.taps++; k.grip = .5; const p = clamp((k.lq - CFG.tapQ) / (.9 - CFG.tapQ), 0, 1), dur = .16 + .34 * p; k.boost += dur; k.v += 1.2 + 1.8 * p; k.vB = Math.max(k.vB, CFG.vSuper); k.pv -= 2; ev(R, 'boost', k, { q: .5, sup: false, by: 'tap', dur }); }
export function stepKart(R, k, inp, dt) {
  const T = R.T; const steer = clamp(inp.steer || 0, -1, 1); const wantD = !!inp.drift, brake = !!inp.brake;
  if (k.pot > 0) { k.pot -= dt; }
  if (k.safe > 0) k.safe -= dt; if (k.stum > 0) k.stum -= dt; if (!wantD) k.lock = false;
  k.st += (steer - k.st) * Math.min(1, dt * CFG.kSt); const dir = Math.sign(inp.dir || (Math.abs(steer) > .25 ? steer : 0));
  // 누른 순간을 재는 기술 둘: 출발 대시('출발!'에 맞춰 누르기), 톡 부스터(놓은 뒤 방향을 풀고 톡)
  const edge = wantD && !k.was; k.was = wantD; k.press = edge ? 0 : k.press + dt; k.rel += dt; let used = false;
  if (R.go && !k.dash && !k.fin) { if (k.hum ? k.press < .16 : R.rnd() < .5) { k.dash = 1; if (k.hum || R.rnd() < T.co.ai.dash) { give(k, 1.0, CFG.vSuper); k.v += 5; k.pv -= 3; k.dash = 2; used = true; ev(R, 'boost', k, { q: 1, sup: false, by: 'dash', dur: 1 }); } } else if (R.t > .3) k.dash = 1; }
  if (k.hum ? edge && !k.tapped && k.rel > CFG.tapA && k.rel < CFG.tapB && Math.abs(steer) < .3 && !inp.dir : k.auto > 0 && (k.auto -= dt) <= 0 && !k.drift) { tap(R, k); used = true; }
  if (used) k.lock = true;
  // 드리프트 시작·끝
  if (R.go && wantD && !k.lock && !k.drift && k.v > 11 && dir && k.spin <= 0 && k.y < .4) { k.drift = dir; k.lost = false; k.dT = 0; k.peak = 0; k.pv -= 1.6; k.om += k.drift * -1.1; k.vs += k.drift * 1.5; k.drifts++; ev(R, 'drift', k, { dir: k.drift }); }
  if (k.drift) { k.dT += dt; if (!wantD) release(R, k); else if (k.v < 8 || k.spin > 0) k.drift = 0; }
  // 회전
  const vf = clamp(k.v / 9, 0, 1);
  let w;
  if (k.drift) w = k.drift * (CFG.dBase + CFG.dIn * k.st * k.drift) * vf;
  else w = k.st * CFG.turn * vf * (1 - .16 * clamp((k.v - 25) / 12, 0, 1)) * (k.grip > 0 ? 1.18 : 1); if (k.grip > 0) k.grip -= dt;
  if (k.spin > 0) { k.spin -= dt; w *= .45; }
  // 길 끝 도움(나만): 벽 쪽으로 나가면 살짝 안으로 돌려 준다. 처음 하는 사람이 벽 때문에 쏟지 않게.
  if (k.me && R.go && !k.fin && T.co.help) { const e = clamp((Math.abs(k.d) - (T.HW - 5.6)) / 3.6, 0, 1) * T.co.help, out = wrap(k.mh - T.h[k.idx]) + k.lat / Math.max(8, k.v) + (T.k[k.idx] * k.d < 0 ? -T.k[k.idx] * 3 : 0); if (e > 0 && out * k.d > 0) w -= clamp(out * 6, -2.8, 2.8) * e * vf; }
  // 가는 방향(mh)은 바퀴가 끌고, 차체(h)는 옆 미끄러짐 각(slip)만큼 앞서 돈다. 놓으면 스프링이 살짝 되튀며 곧게 이어진다.
  k.w += (w - k.w) * Math.min(1, dt * (k.drift ? CFG.kWd : CFG.kW)); k.mh = wrap(k.mh + k.w * dt);
  const sp = clamp((k.v - 12) / 20, 0, 1), bt = k.drift ? k.drift * (CFG.bDrift + CFG.bDin * k.st * k.drift) * vf : k.w * CFG.bGrip * sp;
  k.vs += ((bt - k.slip) * CFG.kB - k.vs * CFG.cB) * dt; k.slip += k.vs * dt; k.h = wrap(k.mh + k.slip);
  // 빠르기
  let tv = R.go ? CFG.vBase * (k.me ? 1 : k.pace || 1) : 0, rate = 1.15;
  // 바람 타기: 앞 카트 바로 뒤에 잠깐 붙어 있으면 조금 더 빨라진다
  if (R.go && !k.fin && k.v > 16) { let on = false; const sn = Math.sin(k.mh), cs = Math.cos(k.mh); for (const o of R.karts) { if (o === k || o.fin) continue; const dx = o.x - k.x, dz = o.z - k.z, f = dx * sn + dz * cs; if (f > 1.8 && f < 12 && Math.abs(dx * cs - dz * sn) < 1.25 && Math.abs(wrap(o.mh - k.mh)) < .5) { on = true; break; } } k.dr = clamp(k.dr + (on ? dt : -dt * 1.6), 0, 1.1); if (!k.drOn && k.dr > .55) { k.drOn = 1; k.drafts++; ev(R, 'draft', k); } else if (k.drOn && !on && k.dr < .55) { k.drOn = 0; if (k.v > 20 && !k.drift) give(k, CFG.drB, CFG.vSuper); } } else { k.dr = 0; k.drOn = 0; }
  // 미끄러지는 동안은 길게 끌수록 느려진다: 필요한 만큼만 끌고 놓아야 빠르다
  const drag = k.drift ? 1 - .06 - .13 * clamp((k.dT - .7) / 1.1, 0, 1) : 1; tv *= drag;
  if (k.boost > 0) { k.boost -= dt; tv = k.vB * (k.drift ? .5 + drag * .5 : 1) * (k.me ? 1 : Math.min(1, k.pace || 1)); rate = 4.2; if (k.boost <= 0) k.boost = 0; }
  else if (k.v > tv) rate = 1.5;
  if (k.drOn) tv += CFG.vDraft;
  if (k.spin > 0) { tv *= .55; rate = 2.6; }
  if (k.stum > 0) { tv = Math.min(tv, CFG.vBase * .7); }
  if (brake) { tv = 6; rate = 2.2; }
  if (k.pot > 0 && !k.me) { tv *= .82; }
  if (k.fin) { tv = 13; rate = 1.4; }
  const v0 = k.v; k.a += ((tv - k.v) * rate - k.a) * Math.min(1, dt * 16); k.v = clamp(k.v + k.a * dt, 0, CFG.vMax);
  if (k.shed > 0) { const q = Math.min(k.shed, (k.shed * 8 + 3) * dt); k.shed -= q; k.v = Math.max(0, k.v - q); } k.top = Math.max(k.top, k.v);
  k.lat += ((k.drift ? -k.drift * k.v * CFG.dLat : 0) - k.lat) * Math.min(1, dt * (k.drift ? 3.6 : 5.5)); // 드리프트 중엔 바깥으로 조금 밀린다
  const fx = Math.sin(k.mh), fz = Math.cos(k.mh);
  k.x += (fx * k.v + fz * k.lat) * dt; k.z += (fz * k.v - fx * k.lat) * dt;
  // 튀어 오름(드리프트 시작·방지턱)
  if (k.y > 0 || k.vy > 0) { k.vy -= 19 * dt; k.y += k.vy * dt; if (k.y <= 0) { k.y = 0; k.vy = 0; ev(R, 'land', k); } }
  // 길 위 자리
  let bi = k.idx, bd = 1e9; for (let q = -6; q <= 10; q++) { const i = (k.idx + q + T.N) % T.N, dx = k.x - T.x[i], dz = k.z - T.z[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; bi = i; } }
  if (bd > 400) { for (let i = 0; i < T.N; i++) { const dx = k.x - T.x[i], dz = k.z - T.z[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; bi = i; } } }
  const pi = k.idx; k.idx = bi; const H = T.h[bi], lx = Math.cos(H), lz = -Math.sin(H);
  k.d = (k.x - T.x[bi]) * lx + (k.z - T.z[bi]) * lz;
  const along = (k.x - T.x[bi]) * Math.sin(H) + (k.z - T.z[bi]) * Math.cos(H);
  let s = bi * T.ds + along; const ps = k.s; k.s = s; let ds = s - ps; if (ds < -T.L / 2) ds += T.L; if (ds > T.L / 2) ds -= T.L; k.prog += ds; void pi;
  // 벽
  const lim = T.HW - .8 * CFG.KS;
  if (Math.abs(k.d) > lim) {
    const sd = Math.sign(k.d), ex = Math.abs(k.d) - lim; k.x -= lx * sd * ex; k.z -= lz * sd * ex; k.d = sd * lim;
    // 벽 쪽 속도만 지우고 벽을 따라 미끄러진다. 세게 박을 때만 느려진다.
    const rel = wrap(k.mh - H), vn = Math.sin(rel) * sd * k.v + k.lat * sd;
    if (vn > 0) { if (k.wall <= 0 && vn > 2.6) { k.shed = Math.max(k.shed, Math.min(k.v * .14, vn * .24) * T.co.wall); if (!k.fin) { k.walls++; k.run = 0; k.tapped = true; if (T.co.wall > 1 && vn > 5) k.boost *= .4; } k.om += sd * Math.min(CFG.wallOm, vn * .1); k.lat = -sd * Math.min(1.6, vn * .16); ev(R, 'wall', k, { vn, sd }); } else k.lat = Math.abs(k.lat) * -sd * .3; k.v -= Math.min(k.v * .25, vn * .5) * dt; k.mh = wrap(k.mh - rel * Math.min(1, dt * 13)); if (k.wall < .4) k.wall = .4; }
    if (k.wall < .12) k.wall = .12;
  }
  if (k.wall > 0) k.wall -= dt;
  // 탑: 꺾는 반대쪽으로 기운다. 드리프트를 끌수록 쌓이고, 놓으면 바로 선다.
  const drive = -k.w * k.v / 38, rN = (CFG.tilt0 + CFG.tiltN * k.n) * T.co.tilt;
  if (k.drift) { k.c += drive * rN * (Math.abs(k.c) > CFG.tense ? (CFG.slow + Math.max(0, k.n - 4) * (k.me ? CFG.slowN : 0)) * (k.me ? T.co.slow : 1) : 1) * dt; if (k.c * k.drift > 0) k.c *= 1 - Math.min(1, dt * 7); } else k.c += (drive * .26 - k.c) * Math.min(1, dt * 9);
  k.om += ((k.c - k.th) * CFG.K - k.om * CFG.C) * dt; k.th += k.om * dt;
  if (k.drift) k.peak = Math.max(k.peak, Math.min(1, Math.abs(k.c)));
  k.pv += (-k.pitch * 60 - k.pv * 6 - clamp((k.v - v0) / Math.max(dt, .001), -60, 60) * .16) * dt; k.pitch += k.pv * dt;
  if (k.cool > 0) k.cool -= dt;
  if (!R.tower) { k.th = k.c = k.om = 0; if (k.drift) k.peak = Math.min(.95, k.peak + Math.abs(drive) * .62 * dt); }
  else if (Math.abs(k.th) >= 1 && k.cool <= 0 && !k.fin) spill(R, k, Math.sign(k.th));
  // 방지턱
  if (R.go) for (const bp of T.bumps) { const a = ((ps - bp) % T.L + T.L) % T.L, b = a + ds; if (a > T.L / 2 && b >= T.L && k.v > 9) { k.vy = 4.6; k.y += .01; ev(R, 'bump', k, { th: k.th }); if (R.tower && !k.fin) { if (Math.abs(k.th) > .55 && k.cool <= 0) spill(R, k, Math.sign(k.th), 'bump'); else k.om += (R.rnd() - .5) * 5; } } }
  // 바퀴
  if (R.go && !k.fin) {
    const lp = Math.floor(k.prog / T.L) + 1;
    if (lp > k.lap) {
      if (k.lap > 0) k.laps.push(R.t);
      k.lap = lp;
      if (lp > CFG.LAPS) { k.fin = R.t; k.keep = k.n; k.drift = 0; ev(R, 'finish', k); }
      else { k.tgt = T.co.tiers[lp - 1]; if (R.tower && k.n < k.tgt) { const add = k.tgt - k.n; k.n = k.tgt; ev(R, 'load', k, { add, n: k.n, lap: lp }); } else if (lp > 1) ev(R, 'lap', k, { lap: lp }); }
    }
  }
}
// ---------- AI ----------
export function aiInput(R, k, dt, o = {}) {
  const T = R.T, me = R.lead || R.karts[0], A = T.co.ai, skill = o.skill || (k.r.skill || 1) * A.pace, risk = o.risk || (k.r.risk || .85) + A.risk, HW = T.HW, lim = HW - 2.6;
  if (!k.me) { // 너무 벌어지지 않게 조금만 맞춘다
    const gap = k.prog - me.prog; const ez = (R.ease || 0) * (k.r.soft || 1), tgt = (skill - ez) * (1 - (gap > 0 ? Math.min(.2 + ez * .6, gap / (260 - Math.min(.1, ez) * 1300)) : Math.max(-.045, gap / 700))); k.pace = (k.pace || 1) + (tgt - (k.pace || 1)) * Math.min(1, dt * 1.2);
  }
  const look = 7 + k.v * .4, i = T.at(k.s + look), kk = T.k[i];
  let off = kk ? Math.sign(kk) * Math.min(1, Math.abs(kk) * 16) * HW * .5 : (k.r.lane || 0) * .8;
  // 앞의 그릇·카트 피하기
  if (!o.blind) { for (const D of R.deb) { if (D.y > .6 || D.dead || D.used || D.type === 0) continue; const g = gapTo(k, D); if (g.f > 1 && g.f < 15 && Math.abs(g.s) < 1.7) { off += g.s > 0 ? -2.2 : 2.2; break; } } }
  for (const c of R.karts) { if (c === k) continue; const g = gapTo(k, c); if (g.f > 0 && g.f < 7 && Math.abs(g.s) < 1.7 && c.v < k.v + 1) off += g.s > 0 ? -1.7 : 1.7; }
  if (k.fin) off = clamp(off, -1.6, 1.6);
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

const byRank = (a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog;
// ---------- 한 걸음 ----------
export function step(R, inp, dt, bot) {
  if (R.go) R.t += dt;
  for (const k of R.karts) {
    if (k.net) continue; // 남이 모는 카트(net.js 가 자리를 넣는다)
    let i; if (k.me && !k.fin && !bot) i = inp; else i = aiInput(R, k, dt, k.me ? (bot || { skill: 1, risk: .8 }) : {});
    if (k.fin) i = { ...i, drift: false };
    stepKart(R, k, i, dt);
  }
  // 카트끼리: 겹친 만큼 부드럽게 벌리고, 다가오는 속도만 나눠 가진다(앞뒤는 빠르기로, 옆은 옆 밀림으로)
  const held = R.karts.filter(k => k.net).map(k => [k, k.x, k.z, k.v, k.lat, k.om, k.vs]); // 부딪히면 내가 계산하는 쪽만 밀린다
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const A = R.karts[a], B = R.karts[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d > 1.55 || d < 1e-4) continue;
    const p = (1.55 - d) * .5 * (d < 1.05 ? .6 : .22), nx = dx / d, nz = dz / d; A.x -= nx * p; A.z -= nz * p; B.x += nx * p; B.z += nz * p; if (!R.go) continue;
    const as = Math.sin(A.mh), ac = Math.cos(A.mh), bs = Math.sin(B.mh), bc = Math.cos(B.mh), af = nx * as + nz * ac, al = nx * ac - nz * as, bf = nx * bs + nz * bc, bl = nx * bc - nz * bs;
    const vn = (bf * B.v + bl * B.lat) - (af * A.v + al * A.lat); if (vn >= 0) continue;
    const j = Math.min(1.8, -vn * .3); A.v = Math.max(0, A.v - af * j * .7); B.v += bf * j * .7; A.lat = clamp(A.lat - al * j, -5, 5); B.lat = clamp(B.lat + bl * j, -5, 5);
    if (!(A.bmp > R.t) && !(B.bmp > R.t)) { A.bmp = B.bmp = R.t + .5; const s2 = Math.min(1.5, .5 + j * .6); A.lat = clamp(A.lat - al * 1.1, -5, 5); B.lat = clamp(B.lat + bl * 1.1, -5, 5); A.om += al * s2; B.om -= bl * s2; A.vs -= al * af * j; B.vs += bl * bf * j; ev(R, 'touch', A, { o: B, j }); }
  }
  for (const [k, x, z, v, lat, om, vs] of held) { k.x = x; k.z = z; k.v = v; k.lat = lat; k.om = om; k.vs = vs; }
  // 쏟은 그릇
  for (const D of R.deb) {
    D.t += dt; if (D.dead) { D.dead += dt; continue; }
    if (D.aim >= 0) { // 뒤차 머리로 날아가는 냄비
      const o = R.karts[D.aim], u = Math.min(1, D.t / D.tt), tx = o.x, tz = o.z, ty = 2.2 * CFG.KS; D.x = D.x0 + (tx - D.x0) * u; D.z = D.z0 + (tz - D.z0) * u; D.y = D.y0 + (ty - D.y0) * u + Math.sin(u * Math.PI) * 1.9; D.a += D.wa * dt; D.b += D.wb * dt;
      if (u >= 1) { D.dead = .001; if (o.fin || o.safe > 0) continue; if (!o.me) o.pot = 2.4; o.safe = 5; o.om += (R.rnd() < .5 ? -1 : 1) * 4; R.karts[D.own].hits++; ev(R, 'pot', o, { by: R.karts[D.own] }); if (R.tower && o.n > 0 && !o.me && R.karts[D.own].hum) spill(R, o, R.rnd() < .5 ? -1 : 1, 'pot'); }
      continue;
    }
    if (!D.rest && !D.q) { // q 가 있으면 물리엔진(phys.js)이 움직인다
      D.vy -= 20 * dt; D.x += D.vx * dt; D.y += D.vy * dt; D.z += D.vz * dt; D.a += D.wa * dt; D.b += D.wb * dt;
      const g = D.type === 0 ? .06 : .16;
      if (D.y < g) { D.y = g; if (Math.abs(D.vy) > 2) ev(R, 'clink', null, { x: D.x, z: D.z, type: D.type, v: Math.abs(D.vy) }); D.vy = Math.abs(D.vy) * .38; D.vx *= .62; D.vz *= .62; D.wa *= .55; D.wb *= .55; if (D.vy < 1.1 && Math.hypot(D.vx, D.vz) < 1.2) { D.rest = 1; } }
    }
    if (D.t > D.life) D.dead = .001;
    else if (D.y < .7 && D.type !== 0 && !D.used) for (const k of R.karts) {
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

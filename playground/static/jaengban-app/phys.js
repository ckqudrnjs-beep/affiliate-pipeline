/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 쏟은 그릇과 길가 물건(상자·고깔·수박)이 진짜로 부딪히고 구르고 쌓이는 곳. 물리엔진 Rapier(Apache-2.0, vendor/).
// 카트 운전은 sim.js 가 그대로 정하고, 카트는 여기서 '밀고 지나가는 덩어리'로만 들어온다. 엔진이 아직 없거나 막히면 간단한 식으로 대신 움직인다.
const G = 20, DT = 1 / 60, HK = { box: [.29, .21, .24], cone: .3, melon: .21 }, sgn = Math.sign;
// 길가 물건 자리: 코너를 넓게 돌면 닿는 바깥쪽 끝과, 바짝 붙으면 닿는 안쪽 끝
export function layout(T) {
  // 지름길·섬·더미·뜀틀과 겹치는 자리는 비운다
  const busy = (s, d) => { s = ((s % T.L) + T.L) % T.L; return T.isl.some(o => s > o.s0 - 4 && s < o.s1 + 4 && d > o.d0 - 1.6 && d < o.d1 + 1.6) || T.obs.some(o => Math.abs(s - o.s) < 4 && Math.abs(d - o.d) < o.r + 1.6) || T.ramp.some(o => s > o.s0 - 6 && s < o.s0 + o.len + 14 && d > o.d0 - 1 && d < o.d1 + 1) || T.patch.some(o => s > o.s0 - 1 && s < o.s1 + 1 && d > o.d0 && d < o.d1) || T.coin.some(o => Math.abs(s - o.s) < 3 && Math.abs(d - o.d) < 2) || T.mov.some(o => Math.abs(s - o.s) < 3 + (o.al || 0)); };
  const L = [], add = (k, s, d, y, ry, v = 0) => { if (busy(s, d)) return; const p = T.pt(s, d); L.push({ k, x: p.x, y: p.y + y, z: p.z, ry: p.h + ry, v, gi: T.at(s) }); };
  T.corners.forEach((c, n) => {
    const out = -sgn(c.k), s1 = c.s1 + 3 + (n % 3) * 1.6, d = out * (Math.min(T.wAt(s1), T.wAt(s1 + 3)) - 1.6), gap = [T.L, 0].some(e => Math.abs(s1 - e) < 26) || T.bumps.some(b => Math.abs(s1 - b) < 9);
    if (!gap) {
      if (n % 3 === 1) { for (let i = 0; i < 5; i++) add('melon', s1 + (i % 3) * .47 + (i > 2 ? .23 : 0), d, i > 2 ? .56 : .21, i, i); add('box', s1 - 1.1, d, .21, .1, 1); add('box', s1 - 1.1, d, .63, -.15, 2); add('box', s1 + 2.1, d, .21, .2, 0); }
      else { for (let i = 0; i < 3; i++) add('box', s1 + i * .66, d, .21, (i - 1) * .06, i + n); for (let i = 0; i < 2; i++) add('box', s1 + .33 + i * .66, d, .63, .08 - i * .15, i + n + 1); add('box', s1 + .66, d, 1.05, .2, n); }
    }
    for (let i = 0; i < 3; i++) { const s = c.s0 + (c.s1 - c.s0) * (.34 + i * .16); add('cone', s, -out * (T.wAt(s) - .7), .3, i * 1.3); }
  });
  return L;
}
// 엔진은 한 번만 준비한다. 두 번 준비하면(첫 화면에서 곧바로 맵을 바꿀 때) 늦게 끝난 쪽이 앞의 엔진을 갈아 끼워, 쓰고 있던 세계가 깨진다
let ENG = null; const engine = () => ENG || (ENG = import('./vendor/rapier.js').then(async m => { await m.init(); return m; }).catch(e => { ENG = null; throw e; }));
export function makePhys(T, KS) {
  const props = layout(T).map((h, i) => ({ ...h, i, home: h, x: h.x, y: h.y, z: h.z, q: [0, Math.sin(h.ry / 2), 0, Math.cos(h.ry / 2)], px: h.x, py: h.y, pz: h.z, pq: [0, Math.sin(h.ry / 2), 0, Math.cos(h.ry / 2)], b: null, hit: 0, away: 0, vx: 0, vy: 0, vz: 0, w: 0 }));
  let A = null, W = null, karts = [], live = new Map(), mark = 0, want = false, last = null; const P = { props, on: () => !!W, load, reset: safe((...a) => reset(...a)), step: safe((...a) => step(...a)), ms: 0, free() { gone = true; const w = W; W = null; live.clear(); if (w) try { w.free(); } catch (e) { /* 이미 망가진 세계 */ } } }; let gone = false;
  // 달리다가 엔진이 말썽을 부리면 버리고 간단한 식으로 이어 간다(판이 멈추지 않게)
  function safe(f) { return (...a) => { try { return f(...a); } catch (e) { A = W = null; live.clear(); for (const o of props) o.b = null; } }; }
  async function load() { if (want) return !!A; want = true; try { const m = await engine(); if (gone) return false; A = m; build(); return true; } catch (e) { A = W = null; for (const o of props) o.b = null; return false; } }
  const V = (x, y, z) => ({ x, y, z }), Q = q => ({ x: q[0], y: q[1], z: q[2], w: q[3] });
  function build() {
    W = new A.World(V(0, -G, 0)); W.timestep = DT; W.numSolverIterations = 3; const st = A.RigidBodyDesc.fixed(); const ground = W.createRigidBody(st);
    // 길 바닥: 오르내림을 따라 놓은 얇은 판(고가 아래로도 지나가야 해서 두껍게 하지 않는다)
    const P4 = 4, tilt = (h, g) => { const a = -Math.atan(g) / 2, b = h / 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b); return Q([sa * cb, ca * sb, -sa * sb, ca * cb]); };
    for (let i = 0; i < T.N; i += P4) { const a = T.pt(i * T.ds), b = T.pt((i + P4) * T.ds), l = Math.hypot(b.x - a.x, b.z - a.z), h = Math.atan2(b.x - a.x, b.z - a.z), g = (b.y - a.y) / l, w = Math.max(T.w[i], T.w[(i + P4) % T.N]) + 3; W.createCollider(A.ColliderDesc.cuboid(w, .4, l / 2 + .12 + Math.abs(T.k[i]) * w * l / 2).setTranslation((a.x + b.x) / 2, (a.y + b.y) / 2 - .4, (a.z + b.z) / 2).setRotation(tilt(h, g)).setFriction(.8).setRestitution(.25), ground); }
    // 길을 나누는 섬
    for (const o of T.isl) for (let s = o.s0 + 1; s < o.s1 - 1; s += 3) { const g = T.islAt(o, s + 1.5), p = T.pt(s + 1.5, g.c); if (g.h > .3) W.createCollider(A.ColliderDesc.cuboid(g.h, 1, 1.6).setTranslation(p.x, p.y + 1, p.z).setRotation(Q([0, Math.sin(p.h / 2), 0, Math.cos(p.h / 2)])).setFriction(.3).setRestitution(.4), ground); }
    // 길 양옆 턱: 물건이 가게 안으로 사라지지 않게
    const S = 6; for (const sd of [-1, 1]) for (let i = 0; i < T.N; i += S) { const a = T.pt(i * T.ds, sd * (T.w[i] + 1.25)), b = T.pt((i + S) * T.ds, sd * (T.w[(i + S) % T.N] + 1.25)), l = Math.hypot(b.x - a.x, b.z - a.z), h = Math.atan2(b.x - a.x, b.z - a.z); if (l > .05) W.createCollider(A.ColliderDesc.cuboid(.35, 2, l / 2 + .1).setTranslation((a.x + b.x) / 2, (a.y + b.y) / 2 + 2, (a.z + b.z) / 2).setRotation(Q([0, Math.sin(h / 2), 0, Math.cos(h / 2)])).setFriction(.3).setRestitution(.4), ground); }
    // 카트: 앞이 비스듬한 덩어리(치면 앞으로만 밀리지 않고 위로도 튄다)
    const hull = new Float32Array([-.86, .05, 1.3, .86, .05, 1.3, -.8, .8, .62, .8, .8, .62, -.86, .05, -1.2, .86, .05, -1.2, -.8, .9, -1.1, .8, .9, -1.1]).map(v => v * KS);
    karts = [0, 1, 2, 3].map(() => { const b = W.createRigidBody(A.RigidBodyDesc.kinematicPositionBased()), c = A.ColliderDesc.convexHull(hull) || A.ColliderDesc.cuboid(.85 * KS, .45 * KS, 1.2 * KS); W.createCollider(c.setFriction(.15).setRestitution(.1).setFrictionCombineRule(A.CoefficientCombineRule.Min), b); return b; });
    for (const o of props) { const D = A.RigidBodyDesc.dynamic().setCcdEnabled(o.k === 'melon').setLinearDamping(o.k === 'melon' ? .25 : .1).setAngularDamping(o.k === 'melon' ? .5 : .4); o.b = W.createRigidBody(D);
      const c = o.k === 'box' ? A.ColliderDesc.roundCuboid(HK.box[0] - .015, HK.box[1] - .015, HK.box[2] - .015, .015).setDensity(.35).setFriction(.7) : o.k === 'cone' ? A.ColliderDesc.cone(.3, .2).setDensity(.6).setFriction(.8) : A.ColliderDesc.ball(HK.melon).setDensity(1).setFriction(.6);
      W.createCollider(c.setRestitution(o.k === 'melon' ? .35 : .25), o.b); }
    // 엔진은 늦게 올 수 있다(첫 판을 이미 달리는 중): 카트와 물건을 지금 자리에 앉힌다. 이미 치인 물건은 구르던 그대로 이어 간다
    const now = props.map(o => o.hit ? [V(o.x, o.y, o.z), Q(o.q), V(o.vx, o.vy, o.vz)] : null); props.forEach(o => put(o, o.home)); if (last) seat(last);
    for (let i = 0; i < 20; i++) W.step(); // 첫 걸음이 느리니 미리 몇 걸음 돌려 둔다
    props.forEach((o, i) => { const n = now[i]; if (!n) return home(o); o.b.setTranslation(n[0], true); o.b.setRotation(n[1], true); o.b.setLinvel(n[2], true); o.b.setAngvel(V(0, 0, 0), true); });
  }
  function home(o) { const h = o.home; o.x = o.px = h.x; o.y = o.py = h.y; o.z = o.pz = h.z; o.q[0] = o.q[2] = o.pq[0] = o.pq[2] = 0; o.q[1] = o.pq[1] = Math.sin(h.ry / 2); o.q[3] = o.pq[3] = Math.cos(h.ry / 2); o.gi = h.gi; o.hit = o.away = o.vx = o.vy = o.vz = o.w = 0; if (o.b) put(o, h); }
  function put(o, h) { o.b.setTranslation(V(h.x, h.y, h.z), false); o.b.setRotation(Q([0, Math.sin(h.ry / 2), 0, Math.cos(h.ry / 2)]), false); o.b.setLinvel(V(0, 0, 0), false); o.b.setAngvel(V(0, 0, 0), false); o.b.sleep(); }
  function seat(R) { R.karts.forEach((k, i) => { const p = V(k.x, k.yg + k.y, k.z); karts[i].setTranslation(p, false); karts[i].setRotation(kq(k), false); karts[i].setNextKinematicTranslation(p); karts[i].setNextKinematicRotation(kq(k)); }); }
  const kq = k => { const s = k.spin > 0 ? (1 - k.spin / .62) * 6.2832 * (k.id % 2 ? 1 : -1) : 0, h = (k.h + s) / 2; return { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }; };
  function reset(R) { last = R; if (W) { for (const [, b] of live) W.removeRigidBody(b); live.clear(); seat(R); } props.forEach(home); }
  // 쏟은 그릇이 새로 생기면 몸을 만들어 준다(냄비 모자로 날아가는 것은 규칙대로 날아가게 둔다)
  function dish(D) {
    const h = D.a / 2, q = [0, Math.sin(h), 0, Math.cos(h)], d = A.RigidBodyDesc.dynamic().setTranslation(D.x, D.y, D.z).setRotation(Q(q)).setLinvel(D.vx, D.vy, D.vz).setAngvel(V(D.wb * .5, D.wa * .4, D.wb * .35)).setAngularDamping(.5).setLinearDamping(.12), b = W.createRigidBody(d);
    // 그릇 모양의 가운데는 바닥이라, 부딪히는 통은 그 위에 둔다
    const c = D.type === 0 ? A.ColliderDesc.cylinder(.045 * KS, .76 * KS).setTranslation(0, .04 * KS, 0).setDensity(.5) : A.ColliderDesc.cylinder(.11 * KS, .27 * KS).setTranslation(0, .11 * KS, 0).setDensity(.9); W.createCollider(c.setFriction(.55).setRestitution(.32), b); D.q = q; D.pq = [...q]; D.vv = D.vy; live.set(D, b); }
  const pull = (o, b) => { const t = b.translation(), r = b.rotation(); o.x = t.x; o.y = t.y; o.z = t.z; o.q[0] = r.x; o.q[1] = r.y; o.q[2] = r.z; o.q[3] = r.w; }, keep = o => { o.px = o.x; o.py = o.y; o.pz = o.z; for (let i = 0; i < 4; i++) o.pq[i] = o.q[i]; };
  // 너무 빠르면 늦추고, 카트에 눌려 바닥 밑으로 빠지면 위로 꺼낸다
  const cap = (b, m, o) => { const y = b.translation(), g = T.gy(o); if (y.y < g - .12) { b.setTranslation(V(y.x, g + .12, y.z), true); const u = b.linvel(); b.setLinvel(V(u.x * .6, 1.5, u.z * .6), true); } const v = b.linvel(), l = Math.hypot(v.x, v.y, v.z); if (l > m || v.y > 6.5) { const f = l > m ? m / l : 1; b.setLinvel(V(v.x * f, Math.min(6.5, v.y * f), v.z * f), true); } return l; };
  function step(R) { last = R;
    const ev = R.ev; for (const o of props) if (o.hit) keep(o);
    if (W) {
      mark++; for (const D of R.deb) { if (D.aim < 0 && !D.q && !D.dead) dish(D); D.mk = mark; }
      for (const [D, b] of live) if (D.mk !== mark || D.dead > .5) { W.removeRigidBody(b); live.delete(D); }
      R.karts.forEach((k, i) => { karts[i].setNextKinematicTranslation(V(k.x, k.yg + k.y, k.z)); karts[i].setNextKinematicRotation(kq(k)); });
      W.step();
      for (const [D, b] of live) { if (b.isSleeping()) { keep(D); continue; } keep(D); cap(b, 24, D); pull(D, b); const vy = b.linvel().y; if (vy - D.vv > 3.2) ev.push({ e: 'clink', k: null, x: D.x, z: D.z, type: D.type, v: vy - D.vv }); D.vv = vy; }
      for (const o of props) { const b = o.b; if (b.isSleeping()) continue; const l = cap(b, 23, o); if (!o.hit && l > 2.2) knock(R, o); pull(o, b); if (!o.hit) { keep(o); } }
    } else for (const o of props) {
      if (!o.hit) { for (const k of R.karts) { const dx = o.x - k.x, dz = o.z - k.z; if (dx * dx + dz * dz > 1.5 || k.v < 3 || Math.abs(o.y - k.yg - k.y) > 2) continue; const l = Math.hypot(dx, dz) || 1; o.vx = Math.sin(k.mh) * k.v * .75 + dx / l * 3; o.vz = Math.cos(k.mh) * k.v * .75 + dz / l * 3; o.vy = 3 + (o.i % 4); o.w = 6; knock(R, o); break; } continue; }
      if (o.vx || o.vy || o.vz) { const r = o.k === 'melon' ? HK.melon : o.k === 'cone' ? .3 : .21; o.vy -= G * DT; o.x += o.vx * DT; o.y += o.vy * DT; o.z += o.vz * DT; const a = Math.atan2(o.q[1], o.q[3]) + o.w * DT / 2; o.q[1] = Math.sin(a); o.q[3] = Math.cos(a); const gy = T.gy(o); if (o.y < gy + r) { o.y = gy + r; o.vy = Math.abs(o.vy) * .35; o.vx *= .7; o.vz *= .7; o.w *= .6; if (o.vy < 1 && Math.hypot(o.vx, o.vz) < .8) o.vx = o.vy = o.vz = o.w = 0; } }
    }
    // 아무도 안 볼 때 제자리에 다시 세워 둔다(다음 바퀴에 또 치게)
    for (const o of props) if (o.hit) { let d = 1e9; for (const k of R.karts) { d = Math.min(d, Math.abs(k.x - o.x) + Math.abs(k.z - o.z), Math.abs(k.x - o.home.x) + Math.abs(k.z - o.home.z)); } o.away = d > 46 ? o.away + DT : 0; if (o.away > 1) home(o); }
  }
  let kn = 0; function knock(R, o) { o.hit = 1; let by = null, bd = 9; for (const k of R.karts) { const d = Math.hypot(k.x - o.x, k.z - o.z); if (d < bd) { bd = d; by = k; } } if (by) by.kc = (by.kc || 0) + 1; if (by && R.t > (by.kt || 0)) { by.kt = R.t + .12; R.ev.push({ e: 'knock', k: by, x: o.x, z: o.z, t: o.k, n: kn++ }); } }
  return P;
}

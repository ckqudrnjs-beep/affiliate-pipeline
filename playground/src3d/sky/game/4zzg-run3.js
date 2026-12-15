/* ---------- 하늘길 3 · 싸움 (12/8 16:58 BK + 눈먼 평가) — 하늘길(Sky Run) 안에서만 ----------
   BK: "적은 더 적게, 움직임은 더 사실적으로, 조작이 싸움을 가르게 / 한 방이 더 크고 무겁게 / 보스는 크게·이름·체력 띠·단계".
   (1) 숫자: 판 안의 피해를 RN3.K배(주는 피해·적 생명), 주인공 생명·적 피해를 RN3.HK배로 키운다(비율은 그대로). 갈래마다 '기본 공격 3~6번'이 되게 생명 덤(RN3A).
   (2) 적 수: 물결 수 약 45% 줄임(첫 물결 3~4, 그다음 2~3, 한 번에 5+층). 가끔 바짝 붙은 무리(떼 3)는 남겨 여러 마리 날리기가 일어나게.
   (3) 모든 갈래: 예고(몸 젖힘·바닥 표시) → 동작 → 빈틈(멈춰 서서 숨 고름, 받는 피해 +30% '빈틈!'). 맞으면 몸이 젖혀지고, 무거운 한 방은 짧게 휘청 + 멈춤 길게 + 크게 밀림(포물선).
       섬 끝 가까이 선 적은 팔을 휘저으며 비틀거린다(밀림 +25%).
   (4) 날리기: 섬 밖으로 날아갈 때 짧은 느린 장면 + 꼬리 + 떨어진 자리에 거리 숫자 터짐.
   (5) 우두머리(4zzh-boss3.js), 전리품(4zzi-loot3.js), 키 설정(4zzj-keys.js), 깃털·끝 화면·층 땅(4zzk-meta3.js).
   끄개: __sky.run3().off = 1 (전/후 비교). */
const RN3 = { off: 0, K: 8, HK: 2.5, DK: 11, FD: [.8, 1.3, 1.55] /* 12/15 r5: 1층 1→.8(봇 200판: 죽음의 66%가 1층, 이긴 판 25% → 39%) */, FT: 78, BK: 6, PUN: 1.3, WI: 10, hz: [], dep: 0, tossT: 0, n: { wave: 0, mobs: 0 } };
const rn3On = () => !RN3.off && typeof RN !== 'undefined' && RN.on && G && G.run;
/* 갈래마다 생명 덤(기본 공격 몇 번에 쓰러지나 맞춤) · 예고·빈틈 시간 */
const RN3A = {
  swarm: { hp: 2.4, wu: .32, rec: .45 }, chg: { hp: 1.2, rec: 1.05 }, shot: { hp: 1.3, aim: .78, rec: .65 }, lob: { hp: .85, wu: .55, rec: .75 },
  bomb: { hp: 1.6, fuse: 1.05 }, flank: { hp: 1.9, wu: .5, rec: .85 }, tank: { hp: .8, wu: .6, rec: .95 }, spit: { hp: 1.1, rec: .6 }, _: { hp: 1, wu: .38, rec: .55 } };
const rn3A = m => RN3A[m.rk] || RN3A._;
/* ---- (1) 숫자 ---- */
{ const f = mkMob; mkMob = function () { const m = f.apply(this, arguments); if (rn3On()) { m.hp = m.mhp = Math.round(m.mhp * RN3.K); m.dmg = m.dmg.map(v => v * RN3.DK); m.r3 = 1; } return m; }; }
{ const f = rn2Mob; rn2Mob = function (a) { const m = f.apply(this, arguments); if (rn3On() && m) { const A = RN3A[a] || RN3A._; const fd = RN3.FD[RN.S && RN.S.f || 0] || 1; m.hp = m.mhp = Math.round(m.mhp * A.hp * (RN3.hpk || 1)); m.dmg = m.dmg.map(v => v * fd); RN3.n.mobs++; } return m; }; }
/* 주인공 생명 ×HK. 예전 calc는 덤(×1.4)을 붙이기 전 생명으로 P.hp를 잘라서, 판 주인공이 늘 70%쯤으로 싸웠다(run1·run2 '223 / 308') → 부르기 전 생명을 지켜 둠 */
{ const f = calc; calc = function (P) { const run = !RN3.off && P && P.flags && P.flags.run, hp0 = P && P.hp; const r = f.apply(this, arguments); if (run) { P.mhp = Math.round(P.mhp * RN3.HK); P.hp = Math.min(P.mhp, hp0 == null ? P.mhp : hp0); } return r; }; }
/* 주는 피해: 맨 바깥 한 번만 키운다(엮기·번개 튐처럼 안에서 다시 부르는 피해는 이미 큰 수에서 나옴) */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { if (!rn3On() || !m || RN3.dep || WVB) return f.apply(this, arguments);
  o = o || {}; RN3.dep++; try { let d = dmg * RN3.K; const open = !o.tick && rn3Open(m);
    if (open) { d *= RN3.PUN; if (!m.r3PT || G.t - m.r3PT > 1) { m.r3PT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: '빈틈!', c: '#ffe27a', pop: 1, big: 1 }); } }
    d *= rn3GearMul(m, o, open);
    const heavy = !o.tick && !m.D.big && (crit || FL2.fin || o.r3H || (o.kb || 0) >= 6 || d >= 1.75 * (G.dAvg || d));
    const was = m.dead, h0 = G.hitstop; const r = f.call(this, m, Math.max(1, Math.round(d)), crit, o);
    if (!o.tick && !was) rn3Hit(m, d, heavy, h0);
    return r; } finally { RN3.dep--; } }; }
let rn3GearMul = () => 1; /* 4zzi-loot3.js가 채움 */
function rn3Open(m) { return m.r3R > 0 || m.rk === 'chg' && m.rR > .15 || m.r3Bo > 0; }
/* 맞는 맛: 젖힘(모든 한 방) · 무거운 한 방(치명·3연타 마무리·큰 밀침·평소 1.75배)은 휘청 0.35초 + 멈춤 0.11초 + 밀림 1.6배 + 포물선 */
function rn3Hit(m, d, heavy, h0) { m.r3L = G.t; const P = G.P, dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; m.r3Lu = [dx / l, dy / l];
  if (!heavy) return; const slow = G.slowT > 0 ? .3 : 1;
  G.hitstop = Math.max(G.hitstop, h0, .115 * slow); G.shake = Math.max(G.shake, 6.5);
  if (!m.dead && !m.D.big) { if (!(m.stun > .35)) m.stun = Math.max(m.stun || 0, .35); m.r3U = 0; m.r3W = 0; m.an = 'hurt'; m.at = 0;
    if (!m.tossT || m.tossT < G.t) { m.kx = (m.kx || 0) * 1.6; m.ky = (m.ky || 0) * 1.6; } m.r3Hop = { t: G.t, h: clamp(10 + hyp(m.kx || 0, m.ky || 0) * 1.1, 10, 26) };
    G.txt.push({ x: m.x, y: m.y, z: 2.0, t: 0, s: '휘청!', c: '#ffd0a0', pop: 1 }); }
  G.fx.push({ k: 'r3hv', x: m.x, y: m.y, t: 0, life: .32, c: '#fff4d8' }); if (A.ctx && !A.muted) { tone(90, .16, 'sine', .09, 45); noise(.09, .2, 500, 1.4); } }
/* 밀림 포물선(가벼운 밀림도 작게) */
{ const f = knock; knock = function (m, dx, dy, F) { const r = f.apply(this, arguments); if (rn3On() && m && !m.dead && !m.D.big && !m.fl && F >= 2.5 && !m.r3Hop) m.r3Hop = { t: G.t, h: clamp(F * 1.6, 5, 20) }; return r; }; }
/* 섬 끝 비틀거림: 밀림 +25% */
{ const f = knock; knock = function (m, dx, dy, F) { if (rn3On() && m && m.r3Ed > G.t && !m.D.big) F *= 1.25; return f.call(this, m, dx, dy, F); }; }
/* 빈틈엔 방패를 못 듦 */
{ const f = roleBlock; roleBlock = function (m, dmg) { if (rn3On() && m && (m.r3R > 0 || m.r3Bo > 0)) return dmg; return f.apply(this, arguments); }; }
/* ---- (2) 물결: 적게, 대신 한 마리 한 마리가 무게 있게 ---- */
{ const f = rnWave; rnWave = function () { if (!rn3On() || RN2.off || !RN2.mix) return f.apply(this, arguments); return rn3Wave(); }; }
function rn3Wave() { const R = RN.room, S = RN.S, F = RN_FL[S.f]; R.wave++; RN3.n.wave++; const boss = R.k === 'boss', elite = R.k === 'elite';
  const alive = () => G.mobs.filter(m => !m.dead && !m.D.big).length, ranged = () => G.mobs.filter(m => !m.dead && RN2RANGED[m.rk]).length, cap = boss ? 2 + (S.f > 1 ? 1 : 0) : 4 + S.f + (S.asc > 2 ? 1 : 0);
  let n = boss ? 1 + (S.f > 0 ? 1 : 0) : R.wave === 1 ? 3 + (S.f ? 1 : 0) : 2 + (Math.random() < .3 + S.f * .15 ? 1 : 0);
  if (elite && R.wave <= 2) { const p = rnSpawnAt(4.5, 7.5); if (p) { rn2Mob(Math.random() < .5 ? 'chg' : 'tank', p, F, S.f, ri(1, ELITE.length)); n = Math.max(1, n - 2); } }
  const mix = boss ? { swarm: 2, chg: 1.2, flank: 1 } : F.mix, a1 = R.wave === 1 && S.f === 0 && !boss ? pick(['swarm', 'chg']) : rn2Pick(mix), a2 = rn2Pick(mix, [a1]);
  /* 바짝 붙은 무리(떼 3마리 한 덩어리): 30% — 여러 마리 날리기가 일어나는 자리 */
  if (!boss && Math.random() < .3 && alive() + 3 <= cap + 1) { const p = rnSpawnAt(4.5, 7); if (p) { for (let j = 0; j < 3; j++) { const q = j ? [p[0] + rnd(-.45, .45), p[1] + rnd(-.45, .45)] : p; if (j && !canAt({ r: .3 }, q[0], q[1])) continue; rn2Mob('swarm', q, F, S.f, 0); } n -= 2; } }
  let made = 0; for (let i = 0; made < n && i < n + 4 && alive() < cap; i++) { let a = made < Math.ceil(n * .55) ? a1 : a2; if (RN2RANGED[a] && ranged() >= 1 + (S.f > 1 ? 1 : 0)) a = 'chg';
    const p = rnSpawnAt(4.5, 8); if (!p) continue; const k = a === 'swarm' ? 2 : 1;
    for (let j = 0; j < k && made < n && alive() < cap; j++) { const q = j ? [p[0] + rnd(-.6, .6), p[1] + rnd(-.6, .6)] : p; if (j && !canAt({ r: .3 }, q[0], q[1])) continue; rn2Mob(a, q, F, S.f, 0); made++; } }
  R.nx = R.t + (boss ? 16 : RN3.WI); }
/* 싸움 길이: 적이 적은 만큼 한 판이 너무 빨리 끝나지 않게(전체 판 18~20분, 4zzk-meta3.js 칸 수와 같이) */
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments), R = RN.room; if (rn3On() && R) { if (R.k === 'fight') R.dur = RN3.FT + RN.S.f * 8; else if (R.k === 'elite') R.dur = RN3.FT + 8; RN3.hz = []; } return r; }; }
/* ---- (3) 움직임: 예고 → 동작 → 빈틈 ---- */
/* 땅 근접(떼·방패병·그 밖): 4zze fl2Ground를 판 안에서 바꿈 */
{ const f = fl2Ground; fl2Ground = function (m, dt, d, dx, dy, sp, reach) { if (!rn3On() || !m.rn || FL2.off || m.D.fly || m.D.big || m.runner) return f.apply(this, arguments); return rn3Ground(m, dt, d, dx, dy, sp, reach); }; }
function rn3Ground(m, dt, d, dx, dy, sp, reach) { const P = G.P, A = rn3A(m), ux = dx / (d || 1), uy = dy / (d || 1), face = w2dir(dx, dy); if (!m.dvs) m.dvs = Math.random() < .5 ? -1 : 1;
  if (m.r3R > 0) { m.r3R -= dt; m.an = 'idle'; m.svx = m.svy = 0; if (m.r3R <= 0 && Math.random() < .55) m.bk = rnd(.3, .55); return true; } /* 빈틈: 숨 고르기 */
  if (m.r3U > 0) { m.r3U -= dt; m.an = 'idle'; m.svx = m.svy = 0; if (m.r3U <= 0) { m.r3U = 0; m.an = 'atk'; m.at = 0; m.hitDone = 0; m.bkP = 1; if (m.role === 'shield') { m.r3Bash = 1; } } return true; }
  if (m.bkP) { m.bkP = 0; m.r3R = m.r3R0 = A.rec * (m.elite ? .8 : 1); return true; } /* 공격이 끝남 → 빈틈 */
  if (m.bk > 0) { m.bk -= dt; fl2Steer(m, -ux * .8 - uy * m.dvs * .7, -uy * .8 + ux * m.dvs * .7, sp * .7, dt, face); return true; }
  if (d <= reach + .1 && m.cd <= 0) { m.r3U = m.r3U0 = A.wu * (m.elite ? .85 : 1); m.cd = m.D.atk * rnd(1, 1.35) * DIFF.cd * (m.cdm || 1) + A.rec; m.svx = m.svy = 0; m.dir = face; m.an = 'idle'; mobAtkStart(m); m.r3Wu = [ux, uy]; return true; }
  const ring = reach + .6;
  if (d < ring + 1.4 && m.cd > .35) { if (Math.random() < dt * .35) m.dvs = -m.dvs; const rad = clamp((d - ring) * 1.4, -1, 1); fl2Steer(m, -uy * m.dvs + ux * rad, ux * m.dvs + uy * rad, sp * .5, dt, face); return true; }
  const w = d > reach + .6 ? Math.min(.7, (d - reach) * .22) : 0; fl2Steer(m, ux - uy * m.dvs * w, uy + ux * m.dvs * w, sp, dt); return true; }
/* 방패병 밀치기: 맞으면 조금 더 아프고 뒤로 밀림 */
{ const f = mobAtkHit; mobAtkHit = function (m, hit) { const r = f.apply(this, arguments); if (rn3On() && m.r3Bash && hit) { m.r3Bash = 0; const P = G.P, dx = P.x - m.x, dy = P.y - m.y, l = hyp(dx, dy) || 1; if (!P.dead && !(P.dodge > 0)) { move(P, dx / l * .55, dy / l * .55); G.shake = Math.max(G.shake, 4); } } else if (m.r3Bash) m.r3Bash = 0; return r; }; }
/* 날개(새): 둘레를 돌다 → 0.5초 떠올라 겨눔(바닥 선) → 곧게 내리꽂음 → 0.85초 땅에 떨어져 빈틈 */
{ const f = funMobAI; funMobAI = function (m, dt, d, dx, dy) { if (rn3On() && m.rk === 'flank') return rn3Dive(m, dt, d, dx, dy);
  if (rn3On() && m.rk === 'swarm' && m.r3R > 0) { m.r3R -= dt; m.an = 'idle'; return true; }
  const rR0 = m.rR, r = f.apply(this, arguments); if (rn3On() && m.rk === 'chg' && !(rR0 > 0) && m.rR > 0) m.rR = m.rR > .5 ? rn3A(m).rec : .5; return r; }; }
function rn3Dive(m, dt, d, dx, dy) { const P = G.P, Q = rn3A(m), sp = m.spd * (m.slow > 0 ? .55 : 1); m.back = 0;
  if (m.r3R > 0) { m.r3R -= dt; m.an = 'hurt'; m.at = .05; return true; }
  if (m.r3D) { const D = m.r3D; D.t += dt; const v = 9.5, s = Math.min(v * dt, D.L - D.s); D.s += s; m.x += D.ux * s; m.y += D.uy * s; m.an = 'atk'; m.at = .2; m.hitDone = 1; m.dir = w2dir(D.ux, D.uy);
    if (!D.hit && !P.dead && hyp(P.x - m.x, P.y - m.y) < m.r + P.r + .3) { D.hit = 1; hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * 1.15, m); }
    if (D.s >= D.L - .01 || D.t > .6) { m.r3D = null; m.r3R = m.r3R0 = Q.rec; m.r3Gnd = 1; G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: .7, t: 0, life: .3 }); m.cd = m.D.atk * rnd(1.6, 2.2) * DIFF.cd + Q.rec; } return true; }
  if (m.r3W > 0) { m.r3W -= dt; m.an = 'idle'; m.dir = w2dir(m.r3Tx - m.x, m.r3Ty - m.y); if (m.r3W <= 0) { const ex = m.r3Tx - m.x, ey = m.r3Ty - m.y, l = hyp(ex, ey) || 1; m.r3D = { ux: ex / l, uy: ey / l, L: Math.min(l + 1.2, 6.5), s: 0, t: 0, hit: 0 }; sfx('dodge'); } return true; }
  m.r3Gnd = 0; if (!m.dvs) m.dvs = Math.random() < .5 ? -1 : 1; if (Math.random() < dt * .25) m.dvs = -m.dvs;
  if (m.cd <= 0 && d < 4.6 && d > 1.2 && !P.dead) { m.r3W = m.r3W0 = Q.wu * (m.elite ? .85 : 1); m.r3Tx = P.x; m.r3Ty = P.y; mobAtkStart(m); if (A.ctx && !A.muted) tone(880, .18, 'triangle', .035, 1400); return true; }
  const want = 3.2, rad = clamp((d - want) * .7, -1, 1), ux = dx / (d || 1), uy = dy / (d || 1), vx = ux * rad - uy * m.dvs, vy = uy * rad + ux * m.dvs, l = hyp(vx, vy) || 1;
  move(m, vx / l * sp * dt, vy / l * sp * dt); m.dir = w2dir(vx, vy); m.an = 'move'; separate(m); return true; }
/* 쏘개: 겨눔 0.78초(점선) → 쏨 → 0.65초 빈틈 */
{ const f = shotAI; shotAI = function (m, dt) { if (!rn3On()) return f.apply(this, arguments); const A = rn3A(m);
  if (m.r3R > 0) { m.r3R -= dt; m.an = 'idle'; return; } const a0 = m.aim; f.apply(this, arguments);
  if (!(a0 > 0) && m.aim > 0) m.aim = m.aim0 = A.aim; else if (a0 > 0 && !(m.aim > 0)) m.r3R = m.r3R0 = A.rec; }; }
/* 던지개: 0.55초 팔 들기 → 던짐(바닥 표시 1초) → 0.75초 빈틈 */
{ const f = lobAI; lobAI = function (m, dt, d) { if (!rn3On()) return f.apply(this, arguments); const A = rn3A(m);
  if (m.r3R > 0) { m.r3R -= dt; m.an = 'idle'; return; }
  if (m.r3W > 0) { m.r3W -= dt; m.an = 'idle'; m.dir = w2dir(G.P.x - m.x, G.P.y - m.y); if (m.r3W <= 0) { m.cd = 0; f.apply(this, arguments); m.r3R = m.r3R0 = A.rec; } return; }
  if (m.cd <= 0 && d >= 3.6 && d <= 7.5) { m.r3W = m.r3W0 = A.wu; mobAtkStart(m); return; } return f.apply(this, arguments); }; }
/* 터지개: 도화선 1.05초(빨간 고리) — 그사이 날려 보내면 떨어진 자리에서 터져 둘레 적도 다침 */
{ const f = bombAI; bombAI = function (m) { const f0 = m.fuse, r = f.apply(this, arguments); if (rn3On() && !(f0 > 0) && m.fuse > 0) { m.fuse = RN3A.bomb.fuse; const a = G.areas[G.areas.length - 1]; if (a && a.k === 'warn') { a.life = RN3A.bomb.fuse; a.m = m; } } return r; }; }
{ const f = bombBoom; bombBoom = function (m) { const r = f.apply(this, arguments); if (rn3On()) { let n = 0; for (const o of G.mobs) { if (o === m || o.dead || o.D.big || hyp(o.x - m.x, o.y - m.y) > 1.9) continue; hitMob(o, Math.round(o.mhp * .55 / RN3.K), false, { kb: 6, fx: m.x, fy: m.y, r3H: 1 }); n++; } if (n) G.txt.push({ x: m.x, y: m.y, z: 2.6, t: 0, s: `휘말림 ×${n}`, c: '#ff9a6a', pop: 1, big: 1 }); } return r; }; }
/* 침 뱉개: 쏜 뒤 0.6초 빈틈 */
{ const f = spitAI; spitAI = function (m, dt) { if (!rn3On()) return f.apply(this, arguments); if (m.r3R > 0) { m.r3R -= dt; m.an = 'idle'; return; } const c0 = m.cd, r = f.apply(this, arguments); if (c0 <= 0 && m.cd > 0) later(.36, () => { if (!m.dead) m.r3R = m.r3R0 = rn3A(m).rec; }); return r; }; }
/* 섬 끝 가까이: 비틀거림(팔 휘젓기) + 안쪽으로 한 걸음. 0.3초마다 잼 */
{ const f = mobUpdate; mobUpdate = function (m, dt) { const r = f.apply(this, arguments); if (!rn3On() || m.dead || m.D.fly || m.D.big || m.fl || m.toss || m.kx || m.ky || m.tossT > G.t) return r;
  if ((m.r3EdC = (m.r3EdC || 0) - dt) <= 0) { m.r3EdC = .3; const e = edgeDir(m); let near = 0; if (e) { near = tossEdge(m, e[0], e[1]); } m.r3Near = near; if (near && near < 1.15) { if (!(m.r3Ed > G.t)) m.r3EdT = G.t; m.r3Ed = G.t + .45; m.r3EdU = e; } }
  if (m.r3Ed > G.t && !(m.r3U > 0) && m.an !== 'atk' && !(m.stun > 0) && m.r3EdU) { move(m, -m.r3EdU[0] * m.spd * .35 * dt, -m.r3EdU[1] * m.spd * .35 * dt); if (!m.r3EdS || G.t - m.r3EdS > 2.5) { m.r3EdS = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '아슬!', c: '#fff0a8', small: 1 }); } }
  return r; }; }
/* 몸짓: 예고(젖힘·웅크림) · 빈틈(축 늘어짐) · 맞음(젖힘) · 포물선 · 비틀거림 */
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments); if (!rn3On() || m.dead || m.D.big) return r; const P = G.P;
  const lean = (ux, uy, px, k) => { const [ix, iy] = iso(ux, uy), il = hyp(ix, iy) || 1; r[0] += ix / il * px * k; r[1] += iy / il * px * k; };
  if (m.r3W > 0 && m.r3W0) { const k = 1 - m.r3W / m.r3W0; if (m.rk === 'flank') { r[1] -= 16 * k; r[4] += Math.sin(G.t * 50) * .05 * k; } else { lean(m.x - P.x, m.y - P.y, 6, k); r[1] -= 4 * k; r[2] *= 1 + .08 * k; r[3] *= 1 - .12 * k; } }
  if (m.r3U > 0 && m.r3U0) { const k = 1 - m.r3U / m.r3U0; lean(m.x - P.x, m.y - P.y, 7, k); r[1] -= 2 * k; r[2] *= 1 + .1 * k; r[3] *= 1 - .14 * k; r[4] += Math.sin(G.t * 60) * .035 * k; }
  if (m.r3R > 0 && m.r3R0) { const k = Math.min(1, m.r3R / m.r3R0); if (m.rk === 'flank' && m.r3Gnd) { r[1] += 6; r[4] += .35 * k; } else { r[2] *= 1 + .06 * k; r[3] *= 1 - .1 * k; r[1] += 2 * k; r[4] += Math.sin(G.t * 5) * .08 * k; } }
  if (m.r3L && G.t - m.r3L < .2 && m.r3Lu) { const k = 1 - (G.t - m.r3L) / .2; lean(m.r3Lu[0], m.r3Lu[1], 9, k); r[4] += (m.r3Lu[0] > 0 ? .18 : -.18) * k; }
  if (m.r3Hop) { const u = (G.t - m.r3Hop.t) / .36; if (u >= 1) m.r3Hop = null; else r[1] -= Math.sin(u * Math.PI) * m.r3Hop.h; }
  if (m.r3Ed > G.t) { const k = Math.min(1, (G.t - (m.r3EdT || G.t)) * 4); r[4] += Math.sin(G.t * 16 + m.id) * .16 * k; r[0] += Math.sin(G.t * 9 + m.id) * 2 * k; }
  return r; }; }
/* 바닥 예고·빈틈 표시 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (!rn3On()) return r; x.save(); const P = G.P;
  for (const m of G.mobs) { if (m.dead || m.D.big) continue; const [sx, sy] = iso(m.x, m.y);
    if (m.r3U > 0 && m.r3U0 && m.r3Wu) { const k = 1 - m.r3U / m.r3U0, R = (m.r + P.r + .5); rn3Wedge(m.x, m.y, m.r3Wu, R + (m.role === 'shield' ? .3 : 0), .9, k); }
    if (m.r3W > 0 && m.r3W0 && m.rk === 'flank' && m.r3Tx != null) { const k = 1 - m.r3W / m.r3W0, [tx, ty] = iso(m.r3Tx, m.r3Ty); x.strokeStyle = `rgba(255,80,60,${.4 + .5 * k})`; x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(sx, sy); x.lineTo(tx, ty); x.stroke(); x.setLineDash([]); x.fillStyle = `rgba(255,70,45,${.18 + .3 * k})`; x.beginPath(); x.ellipse(tx, ty, TW * .45, TH * .45, 0, 0, TAU); x.fill(); }
    if (m.r3W > 0 && m.r3W0 && m.D.fk === 'lob') { const k = 1 - m.r3W / m.r3W0, [tx, ty] = iso(P.x, P.y); x.strokeStyle = `rgba(122,176,255,${.35 + .45 * k})`; x.lineWidth = 2; x.setLineDash([5, 6]); x.beginPath(); x.moveTo(sx, sy - 20); x.quadraticCurveTo((sx + tx) / 2, Math.min(sy, ty) - 70, tx, ty); x.stroke(); x.setLineDash([]); }
    if (rn3Open(m)) { x.globalAlpha = .75; x.strokeStyle = '#ffe27a'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, TW * .32, TH * .32, 0, 0, TAU); x.stroke(); x.globalAlpha = 1; } }
  x.restore(); return r; }; }
function rn3Wedge(wx, wy, u, R, half, k) { const a = Math.atan2(u[1], u[0]), pts = []; for (let i = 0; i <= 10; i++) { const b = a - half + i / 10 * half * 2; pts.push(iso(wx + Math.cos(b) * R, wy + Math.sin(b) * R)); }
  const [cx, cy] = iso(wx, wy); x.fillStyle = `rgba(255,70,45,${.12 + .28 * k})`; x.strokeStyle = `rgba(255,90,60,${.45 + .45 * k})`; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); for (const p of pts) x.lineTo(p[0], p[1]); x.closePath(); x.fill(); x.stroke();
  const ip = []; for (let i = 0; i <= 10; i++) { const b = a - half + i / 10 * half * 2; ip.push(iso(wx + Math.cos(b) * R * k, wy + Math.sin(b) * R * k)); } x.fillStyle = `rgba(255,60,40,${.2 + .3 * k})`; x.beginPath(); x.moveTo(cx, cy); for (const p of ip) x.lineTo(p[0], p[1]); x.closePath(); x.fill(); }
/* 무거운 한 방 그림: 흰 고리 두 겹 + 땅 금 */
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k === 'r3hv') { x.save(); const e = 1 - (1 - k) * (1 - k); x.globalAlpha = (1 - k) * .9; x.strokeStyle = fx.c; x.lineWidth = 6 * (1 - k) + 1; x.beginPath(); x.ellipse(sx, sy, 30 + e * 46, (30 + e * 46) * .5, 0, 0, TAU); x.stroke(); x.lineWidth = 3 * (1 - k) + 1; x.beginPath(); x.ellipse(sx, sy - 22, 14 + e * 30, (14 + e * 30) * .8, 0, 0, TAU); x.stroke(); x.restore(); x.globalAlpha = 1; return true; }
  return f.apply(this, arguments); }; }
/* ---- (4) 날리기: 느린 장면 한 박자 + 거리 숫자 터짐 ---- */
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments); if (rn3On() && m && m.toss) { const now = performance.now(), d = m.tossD || 0;
    if (now - RN3.tossT > 900) { RN3.tossT = now; G.slowT = Math.max(G.slowT || 0, d >= 60 ? .7 : .45); G.slowK = .28; G.shake = Math.max(G.shake, 5); }
    m.r3Tr = []; G.txt.push({ x: m.x, y: m.y, z: 2.8, t: 0, s: `${d}m`, c: d >= 140 ? '#ffd166' : d >= 80 ? '#9fe4ff' : '#ffffff', pop: 1, big: 1, r3d: 1 }); } return r; }; }
{ const f = mobUpdate; mobUpdate = function (m, dt) { const r = f.apply(this, arguments); if (rn3On() && m.toss && m.r3Tr) { m.r3Tr.push([m.x, m.y, m.fy || 0]); if (m.r3Tr.length > 14) m.r3Tr.shift(); } return r; }; }
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (!rn3On()) return r; x.save(); x.lineCap = 'round';
  for (const m of G.mobs) { if (!m.toss || !m.r3Tr || m.r3Tr.length < 2) continue; const T = m.r3Tr; for (let i = 1; i < T.length; i++) { const [ax, ay] = iso(T[i - 1][0], T[i - 1][1]), [bx, by] = iso(T[i][0], T[i][1]), k = i / T.length; x.globalAlpha = .55 * k; x.strokeStyle = '#ffffff'; x.lineWidth = 3 + 9 * k; x.beginPath(); x.moveTo(ax, ay - 26 - T[i - 1][2] * 20); x.lineTo(bx, by - 26 - T[i][2] * 20); x.stroke(); } }
  x.restore(); x.globalAlpha = 1; return r; }; }
/* ---- 시험 도구 ---- */
{ const f = update; update = function () { if (DEBUG && window.__sky && !window.__sky.run3) window.__sky.run3 = () => RN3; return f.apply(this, arguments); }; }
{ const f = rnShow; rnShow = function () { if (DEBUG && window.__sky && !window.__sky.run3) window.__sky.run3 = () => RN3; return f.apply(this, arguments); }; }
setTimeout(() => { if (typeof DEBUG !== "undefined" && DEBUG && window.__sky) window.__sky.run3 = () => RN3; }, 0);
/* 직업마다 받는 피해 덤(판 안에서만): 균형 봇으로 다섯 직업을 같은 띠(이기는 판 30~45%)에 맞춤. 근접 갈래·종지기는 몸으로 받는 일이 많아 낮춤 */
const RN3CD = { warden: 1.07, drifter: .84, windcaller: 1.03, trapper: 1.45, ringer: .93 };
{ const f = hurtPlayer; hurtPlayer = function (d) { if (rn3On() && G.P && typeof d === 'number') { const a = [...arguments]; a[0] = d * (RN3.cd && RN3.cd[G.P.cls] || RN3CD[G.P.cls] || 1); return f.apply(this, a); } return f.apply(this, arguments); }; }

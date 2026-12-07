/* ---------- 두 번째 갈래가 기술 모양을 바꿈 (12/7 r15 '갈래가 +%만') ---------- */
// 세찬 바람(0): 맞은 적에게서 번개가 가까운 적 하나로 튐(50%). 날리는 바람(2): 맞은 적을 크게 밀고 1.5초 동안 날리기 거리 +40%.
function f2Hit(m, dmg, o) { f2Crack(m, o); const P = G.P, sk = o.sk || SKNOW; if (!sk || !sk.id || o.tick || o.f2z || m.dead) return; const f2 = f2Of(P, sk.id); if (f2 == null || f2 === 1) return; if (f2 === 3) { const h = F2H[sk.id]; if (h) h(m, o, P); return; }
  if (f2 === 0) { if (m.f2T > G.t) return; m.f2T = G.t + .3; let q = null, bd = 3.5; for (const r of G.mobs) { if (r === m || r.dead || r.fl) continue; const d = hyp(r.x - m.x, r.y - m.y); if (d < bd) { bd = d; q = r; } } if (!q) return;
    const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .22, s: 0, c: '#9fe4ff' }, { k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .35 }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { sk, zap: 1, f2z: 1 }); return; }
  if (f2 === 2 && !m.D.boss) { m.f2kT = G.t + 1.5; if (m.f2pT > G.t) return; m.f2pT = G.t + .4; const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy) || 1; knock(m, dx / d, dy / d, m.D.big ? 1.5 : 3); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .8, t: 0, life: .25, c: '#bfe8ff' }); } }
/* ---------- 두 번째 갈래 넷째 칸: 기술마다 하나뿐인 갈래 (12/7 r16 '10레벨 갈래가 모든 기술에 같은 바람 셋') ----------
   이름·설명은 1-data.js FORK2U. 저장 값은 P.fork2[id] = 3(앞의 0·1·2 뜻은 그대로).
   F2U[id](c): castSkill0이 기술을 쓰기 직전에 부름. true를 돌려주면 원래 동작 대신 이것만, 아니면 원래 동작 뒤에 덧붙임(later로).
   F2H[id](m, o, P): 그 기술의 피해가 들어갈 때(f2Hit). */
const f2By = P => (p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y);
function f2d(c, m, k, o) { if (!m || m.dead) return; const [d, cr] = rollDmg(G.P, m, (c.mult || c.m0) * (k || 1)); hitMob(m, d, cr, Object.assign({ sk: c.s, f2z: 1 }, o || {})); }
/* 가장 가까운 섬 끝 쪽으로 밀기(끝이 없으면 나에게서 먼 쪽) */
function f2Edge(m, f) { if (!m || m.dead || m.fl) return; const P = G.P, e = edgeDir(m) || s3n(m.x - P.x, m.y - P.y); knock(m, e[0], e[1], f); G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: e[0], dy: e[1], len: 1.1, t: 0, life: .2, s: 0, c: '#dff4ff' }); }
/* 한 점으로 끌어오기 */
function f2Pull(m, x2, y2, mx) { if (!m || m.dead || m.D.big) return; const d = hyp(x2 - m.x, y2 - m.y); if (d < .5) return; knock(m, x2 - m.x, y2 - m.y, clamp(d * 6, 2, mx || 9)); }
/* 0.1초마다 fn(t)을 dur 동안(false를 돌려주면 멈춤) */
function f2Loop(dur, fn, st) { st = st || .1; let t = 0; const go = () => { if (!G || G.P.dead) return; if (fn(t) === false) return; t += st; if (t <= dur) later(st, go); }; later(0, go); }
/* 이번에 쓴 기술이 만든 장판·화살 */
const f2New = (L, id, k) => L.filter(a => (!k || a.k === k) && a.sk && a.sk.id === id && !a.f2w && (a.f2w = 1));
const f2Line = (P, fx, fy, L, w) => mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > -.2 && a < L + m.r && Math.abs(rx * fy - ry * fx) < (w || .6) + m.r; });
const F2U = {
  /* 방패지기 */
  pierce(c) { const { P, fx, fy } = c; later(.03, () => { const m = f2Line(P, fx, fy, c.s.len * 1.2).filter(m => !m.D.big).sort(f2By(P))[0]; if (!m) return; liftMob(m, .9); knock(m, fx, fy, 8); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#fff0c8' }); }); },
  sweep(c) { const { P, s } = c; later(.03, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + .7 + m.r)) { m.kx = m.ky = 0; f2Edge(m, 7); } }); },
  bash(c) { const { P, fx, fy } = c; let cur = c.t && hyp(c.t.x - P.x, c.t.y - P.y) < 5 ? c.t : nearestMob(P.x + fx * 1.5, P.y + fy * 1.5, 4); const hit = new Set(); let px = P.x, py = P.y;
    G.fx.push({ k: 'bash', x: P.x, y: P.y, dx: fx, dy: fy, r: 1.2, arc: 1, t: 0, life: .3 }); P.an = 'atk'; P.at = 0;
    for (let j = 0; j < 3 && cur; j++) { const m = cur, x0 = px, y0 = py; hit.add(m); later(j * .14, () => { if (m.dead) return; G.fx.push({ k: 'zap', x: x0, y: y0, x2: m.x, y2: m.y, t: 0, life: .22, c: '#ffe7a8' }, { k: 'ring', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#ffd27a' }); f2d(c, m, 1, { stun: 1.2, kb: 4, fx: x0, fy: y0 }); sfx('block'); });
      px = m.x; py = m.y; cur = nearestMob(px, py, 3.5, hit); } return true; },
  hold(c) { const { P, s } = c, st = () => { if (P.dead) return; ringWave(P.x, P.y, 2.6, c.m0, { stun: 1, kb: 3, col: '#ffd27a' }); G.fx.push({ k: 'crack', x: P.x, y: P.y, t: 0, life: 1.2 }); G.shake = Math.max(G.shake, 5); }; later(.02, st); later(s.dur, st); },
  shout(c) { const { P, s } = c; later(.02, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + m.r)) f2Pull(m, P.x, P.y, 8); }); },
  flag(c) { const { P, id, s } = c; later(.01, () => { const a = f2New(G.areas, id, 'flag')[0]; if (a) f2Loop(s.dur, () => { if (a.t >= a.life) return false; a.x = P.x; a.y = P.y; }, .05); }); },
  thspear(c) { const { P, fx, fy, s } = c, L = Math.max(1, s3reach(P.x, P.y, fx, fy, s.len)), pts = [.3, .62].map(k => [P.x + fx * L * k, P.y + fy * L * k]);
    later(1, () => { for (const [x2, y2] of pts) { G.fx.push({ k: 'ehit', e: 'bolt', x: x2, y: y2, z: 4, t: 0, life: .4 }, { k: 'ring', x: x2, y: y2, r: 1.3, t: 0, life: .3, c: '#fff27a' }); for (const m of mobsIn(m => hyp(m.x - x2, m.y - y2) < 1.3 + m.r)) f2d(c, m, .6, { kb: 5, fx: x2, fy: y2 }); } sfx('bolt'); }); },
  shsurf(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3surf')[0]; if (a) f2Loop(2, () => { if (a.t < a.life) return; for (const m of a.car) if (!m.D.big) { m.kx = m.ky = 0; f2Edge(m, 10); } return false; }, .05); }); },
  rampart(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3wall')[0]; if (!a) return;
    f2Loop(2, t => { if (a.t >= a.life) return false; for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 4 && hyp(m.x - a.x, m.y - a.y) > 1)) move(m, (a.x - m.x) * .12, (a.y - m.y) * .12);
      if (t > 1.95) { G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 3, t: 0, life: .4, c: '#e8f6ff' }); G.shake = Math.max(G.shake, 6); for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 3 + m.r)) f2d(c, m, .8, { kb: 9, fx: a.x, fy: a.y }); } }); }); },
  /* 바람술사 */
  gust(c) { const { P, s, fx, fy } = c; later(.4, () => { if (P.dead) return; const R = s.r * 1.8; G.fx.push({ k: 'gust', x: P.x + fx * R, y: P.y + fy * R, dx: -fx, dy: -fy, r: R, arc: s.arc, t: 0, life: .35 });
    for (const m of coneMobs(P, fx, fy, R, s.arc * 1.2)) { if (hyp(m.x - P.x, m.y - P.y) < 1.2) continue; m.kx = m.ky = 0; f2Pull(m, P.x + fx, P.y + fy, 9); f2d(c, m, .6); } sfx('gust'); }); },
  twister(c) { const { id } = c; later(.01, () => { const L = f2New(G.proj, id, 'twister'); f2Loop(3.2, () => { let on = 0; for (const p of L) { if (p.life <= 0) continue; on = 1; for (const m of mobsIn(m => hyp(m.x - p.x, m.y - p.y) < p.r + m.r)) if (!(m.f2lT > G.t)) { m.f2lT = G.t + 1.8; liftMob(m, 1); } } if (!on) return false; }); }); },
  bolt(c) { const { P, fk, fx, fy, mult } = c, p0 = G.proj.length, n = fk === 0 ? 3 : 1; /* 화살이 첫 프레임에 맞고 사라질 수 있어 여기서 직접 쏘고 붙잡아 둠 */
    for (let j = 0; j < n; j++) { const a = (j - (n - 1) / 2) * .26, cs = Math.cos(a), sn = Math.sin(a), vx = fx * cs - fy * sn, vy = fx * sn + fy * cs; G.proj.push({ k: 'bolt', x: P.x + vx * .4, y: P.y + vy * .4, vx: vx * 13, vy: vy * 13, life: .65, mult: mult * (n > 1 ? .7 : 1), pierce: fk === 1, hit: new Set() }); }
    { const L = G.proj.slice(p0); for (const p of L) { const seen = new Set(); f2Loop(.8, () => { for (const m of p.hit) if (!seen.has(m)) { seen.add(m); f2Jump(c, m, 2, new Set(p.hit)); } if (p.life <= 0 && seen.size >= p.hit.size) return false; }, .05); } } return true; },
  chain(c) { G.f2c = []; const L = G.f2c; later(.25, () => { if (L.length < 2) return; let cx = 0, cy = 0; for (const m of L) { cx += m.x; cy += m.y; } cx /= L.length; cy /= L.length;
    G.fx.push({ k: 'ring', x: cx, y: cy, r: 1.2, t: 0, life: .35, c: '#9fe4ff' }); for (const m of L) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: cx, y2: cy, t: 0, life: .25 }); f2Pull(m, cx, cy, 9); } }); },
  cloud(c) { const { P, s } = c; f2Loop(s.dur, t => { if (!(P.buf.cloud > 0) && t > .2) return false; if (Math.round(t * 10) % 10 !== 5) return; const m = nearestMob(P.x, P.y, 4.5); if (!m) return;
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: .22 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .3 }); f2d(c, m, 1.4, { kb: 2 }); }); },
  mist(c) { const { id, fx, fy } = c; later(.01, () => { const a = f2New(G.areas, id, 'mist')[0]; if (!a) return; f2Loop(a.life, () => { if (a.t >= a.life) return false; const nx = a.x + fx * .13, ny = a.y + fy * .13; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; }
    for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < a.r)) knock(m, fx, fy, 1.6); }); }); },
  updraft(c) { const { P, s, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; later(.7, () => { G.fx.push({ k: 'gust', x: tx, y: ty, dx: 0, dy: 0, r: s.r + .6, arc: TAU, t: 0, life: .4 }); for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < s.r + .8 + m.r)) f2Edge(m, 7); sfx('gust'); }); },
  orbs(c) { const { P, id } = c; later(1.5, () => { if (P.dead) return; for (const a of G.areas) if (a.k === 's3orb' && a.sk && a.sk.id === id) a.t = a.life; G.flash = Math.max(G.flash, .08); sfx('bolt');
    for (let k = 0; k < 6; k++) { const an = k / 6 * TAU, ux = Math.cos(an), uy = Math.sin(an); G.proj.push({ k: 'bolt', x: P.x + ux * .5, y: P.y + uy * .5, vx: ux * 13, vy: uy * 13, life: .6, mult: c.mult * 1.1, pierce: true, hit: new Set(), sk: c.s, kb: 4 }); } }); },
  cloudstep(c) { const { P, s, fx, fy } = c, x0 = P.x, y0 = P.y, T = s.len / 16; later(T + .01, () => { for (const m of f2Line({ x: x0, y: y0 }, fx, fy, s.len, .9)) { liftMob(m, 1.2); f2d(c, m, .4); } }); },
  /* 떠돌이 검객 */
  slash3(c) { const { P, s, fx, fy } = c; for (let h = 0; h < 3; h++) later(h * .12 + .01, () => { if (P.dead) return; move(P, fx * .45, fy * .45); for (const m of coneMobs(P, fx, fy, s.r + .4, s.arc)) knock(m, fx, fy, 3); }); },
  whirl(c) { const { P, s } = c; later(.01, () => { const d = Math.max(.3, P.buf.whirl || s.dur); later(d, () => { if (P.dead) return; slashAround(P, 2.5, c.mult * 1.2, { kb: 8 }); G.shake = Math.max(G.shake, 6); sfx('line'); }); }); },
  dashcut(c) { const { P, s, fx, fy } = c, T = s.len / 15, car = new Set(); f2Loop(T + .05, t => { for (const m of mobsIn(m => !m.D.big && hyp(m.x - P.x, m.y - P.y) < 1.2 + m.r)) car.add(m);
    for (const m of car) if (!m.dead) move(m, P.x + fx * .9 - m.x, P.y + fy * .9 - m.y);
    if (t >= T) { for (const m of car) { G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: fx, dy: fy, len: 1.2, t: 0, life: .2, s: 1 }); knock(m, fx, fy, 8); } return false; } }, .03); },
  parry(c) { const { P, s } = c; f2Loop(s.dur + .2, t => { if (P.buf.parry > 0) return; if (t < s.dur - .08) { const m = nearestMob(P.x, P.y, 2.8); if (m && !m.D.big) { liftMob(m, .8); m.kx = m.ky = 0; f2Edge(m, 10); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .3, c: '#ffd8c8' }); } } return false; }, .03); },
  mark(c) { const { P, s, t } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 3 ? t : nearestMob(P.x, P.y, 3); if (!m) return; let x2 = m.x, y2 = m.y;
    f2Loop(s.dur + .3, k => { if (!m.dead && m.mark > 0 && k < s.dur) { x2 = m.x; y2 = m.y; return; } G.fx.push({ k: 'ring', x: x2, y: y2, r: 2.3, t: 0, life: .4, c: '#ff8a7a' }); G.shake = Math.max(G.shake, 5); for (const q of mobsIn(q => hyp(q.x - x2, q.y - y2) < 2.3 + q.r)) f2d(c, q, .9, { kb: 6, fx: x2, fy: y2 }); return false; }); },
  shadow() {},
  upcut(c) { const { P, s, fx, fy } = c; later(.05, () => { for (const m of coneMobs(P, fx, fy, s.r + .4, s.arc * 1.2)) if (liftOn(m)) { m.kx = m.ky = 0; knock(m, -fx, -fy, 7); G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: -fx, dy: -fy, len: 1.3, t: 0, life: .22, s: 1, c: '#fff0d0' }); } }); },
  kick(c) { const { t } = c; if (!t) return; const x0 = t.x, y0 = t.y; later(.3, () => { const L = mobsIn(m => m !== t && !m.D.big && hyp(m.x - x0, m.y - y0) < 3).sort(f2By({ x: x0, y: y0 })).slice(0, 2);
    for (const m of L) { G.fx.push({ k: 'zap', x: x0, y: y0, x2: m.x, y2: m.y, t: 0, life: .2, c: '#ffd8c8' }); f2d(c, m, .6); f2Edge(m, 8); } }); },
  tether(c) { const { P } = c, L = mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 5 && !m.D.boss).sort(f2By(P)).slice(0, 4); P.an = 'cast'; if (!L.length) return false;
    for (const m of L) { G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: 1.2, c: '#b080ff' }); f2d(c, m, .5); }
    later(1.2, () => { if (P.dead) return; P.an = 'atk'; P.at = 0; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 4, t: 0, life: .4, c: '#c8a0ff' }); G.shake = Math.max(G.shake, 6); for (const m of L) { if (m.dead) continue; f2d(c, m, .8); m.kx = m.ky = 0; f2Edge(m, 9); } sfx('line'); }); return true; },
  /* 덫사냥꾼 */
  pshot(c) { const p0 = G.proj.length; CSK.pshot(c); { for (const p of G.proj.slice(p0)) { const seen = new Set(), l = hyp(p.vx, p.vy) || 1; f2Loop(.7, () => { for (const m of p.hit) if (!seen.has(m)) { seen.add(m); knock(m, p.vx / l, p.vy / l, 6); } if (p.life <= 0) return false; }, .03); } } return true; },
  rain(c) { const { id, fx, fy } = c; later(.01, () => { const a = f2New(G.areas, id, 'rain')[0]; if (a) f2Loop(a.life, () => { if (a.t >= a.life) return false; const nx = a.x + fx * .16, ny = a.y + fy * .16; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } }); }); },
  trap(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 'trap')[0]; if (a) f2Loop(20.5, () => { if (a.t < a.life) return; for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 1.3 + m.r)) { liftMob(m, 1); f2Edge(m, 7); } G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.2, t: 0, life: .3, c: '#e8d8a0' }); return false; }); }); },
  net(c) { const { P, s, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; later(.95, () => { if (P.dead) return; G.fx.push({ k: 'zap', x: tx, y: ty, x2: P.x, y2: P.y, t: 0, life: .3, c: '#e8dcb0' });
    for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < s.r + .5 + m.r)) { f2Pull(m, P.x, P.y, 10); f2d(c, m, .3); } }); },
  roll(c) { const { P, fk, t, fx, fy, mult } = c, x0 = P.x, y0 = P.y; ghost(P); P.dodge = .28; P.dvx = fx * 11; P.dvy = fy * 11; P.an = 'dodge'; P.at = 0; P.inv0 = Math.max(P.inv0, .35);
    if (fk === 0) placeTrap(x0, y0, mult * 1.3, null); const hit = new Set();
    f2Loop(.3, () => { for (const m of mobsIn(m => !hit.has(m) && hyp(m.x - P.x, m.y - P.y) < 1.1 + m.r)) { hit.add(m); f2d(c, m, .5, { stun: m.D.big ? .3 : .8 }); } }, .05);
    const n = fk === 1 ? 3 : 1; for (let j = 0; j < n; j++) later(.32 + j * .1, () => { const m = t && !t.dead ? t : nearestMob(P.x, P.y, 8); shootArrow(P, m, mult * (n > 1 ? .8 : 1.1)); }); return true; },
  hawk(c) { const { id, s } = c; later(.01, () => { const L = f2New(G.areas, id, 'hawk'); f2Loop(s.dur, () => { let on = 0; for (const a of L) { if (a.t >= a.life) continue; on = 1; const D = a.dv; if (D && D.done && !D.f2) { D.f2 = 1; if (!D.m.dead && !D.m.D.big) { liftMob(D.m, 1); f2Edge(D.m, 5); } } } if (!on) return false; }, .05); }); },
  hook(c) { const { P, s, fx, fy } = c, m = f2Line(P, fx, fy, s.len, .45).sort(f2By(P))[0]; if (!m) return false; const d = hyp(m.x - P.x, m.y - P.y), T = Math.max(.05, (d - m.r - .7) / 16);
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: T + .15, c: '#e0c890' }); ghost(P); P.dash = { vx: fx * 16, vy: fy * 16, t: T, hit: new Set([m]), mult: 0 }; P.inv0 = Math.max(P.inv0, T + .2); sfx('shoot');
    later(T + .02, () => { if (m.dead) return; P.an = 'atk'; P.at = 0; f2d(c, m, 1.3); m.kx = m.ky = 0; knock(m, fx, fy, 9); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .3, c: '#f0e0b0' }); G.shake = Math.max(G.shake, 5); }); return true; },
  spring(c) { const seen = new Map(); f2Loop(6, () => { for (const m of G.mobs) { if (m.dead || m.fl) continue; if (!seen.has(m) && liftOn(m) && m.liftD >= .9 && hyp(m.x - G.P.x, m.y - G.P.y) < 9) seen.set(m, m.liftT);
      const L = seen.get(m); if (L && L > 0 && G.t >= L - .05) { seen.set(m, -1); ringWave(m.x, m.y, 1.5, c.mult * .5, { kb: 3 }); liftMob(m, .7); } } }); },
  lure(c) { const { P, id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3lure')[0]; if (a) f2Loop(a.life, () => { if (a.t >= a.life) return false; const d = hyp(a.x - P.x, a.y - P.y); if (d > 1.7) { const k = (d - 1.7) / d * .35, nx = a.x + (P.x - a.x) * k, ny = a.y + (P.y - a.y) * k; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } } }, .05); }); },
  /* 종지기 */
  toll(c) { const { P, fx, fy } = c, x0 = P.x + fx * 1.1, y0 = P.y + fy * 1.1; for (let i = 1; i <= 3; i++) later(i * .11, () => { const x2 = x0 + fx * 1.15 * i, y2 = y0 + fy * 1.15 * i; if (!ground(G.Wd, x2, y2)) return;
    G.fx.push({ k: 'bellw', x: x2, y: y2, r: 1.1, t: 0, life: .4, c: '#e8d0ff' }, { k: 'crack', x: x2, y: y2, t: 0, life: 1 }); for (const m of mobsIn(m => hyp(m.x - x2, m.y - y2) < 1.1 + m.r)) f2d(c, m, .5, { kb: 3.5, fx: x2 - fx, fy: y2 - fy }); }); },
  wave(c) { const { P, s } = c, R = s.r * (c.fk === 1 ? 1.5 : 1); for (let h = 0; h < 3; h++) later(h * .1, () => G.fx.push({ k: 'wave', x: P.x, y: P.y, r: R * (1 - h * .3), t: 0, life: .35 }));
    later(.25, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < R + m.r)) { f2d(c, m, 1); f2Pull(m, P.x, P.y, 9); } sfx('bell'); }); return true; },
  echo(c) { const { id, fx, fy } = c; later(.01, () => { for (const a of f2New(G.areas, id, 'echo')) f2Loop(a.life, () => { if (a.t >= a.life) return false; if (ground(G.Wd, a.x + fx * .07, a.y)) a.x += fx * .07; if (ground(G.Wd, a.x, a.y + fy * .07)) a.y += fy * .07; }, .05); }); },
  resound(c) { const { P } = c; if (c.echo) return; let b = null, bd = 0; for (const a of G.areas) if (a.k === 'echo' && a.t < a.life) { const d = hyp(a.x - P.x, a.y - P.y); if (d > bd) { bd = d; b = a; } } if (!b || bd < 1) return;
    const x0 = P.x, y0 = P.y; ghost(P); P.x = b.x; P.y = b.y; b.x = x0; b.y = y0; G.fx.push({ k: 'zap', x: x0, y: y0, x2: P.x, y2: P.y, t: 0, life: .3, c: '#c9a8ff' }); },
  clang(c) { const { P, s } = c; later(.01, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + m.r)) m.f2cl = G.t + 3; }); },
  dome(c) { const { P, t } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 6 ? t : nearestMob(P.x, P.y, 6); if (!m) return; const x2 = m.x, y2 = m.y;
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2, y2, t: 0, life: .2, c: '#ffd27a' }); later(.15, () => { G.fx.push({ k: 'bellw', x: x2, y: y2, r: 1.9, t: 0, life: .6, c: '#ffd27a' }, { k: 'ring', x: x2, y: y2, r: 1.9, t: 0, life: 2.5, c: '#ffd27a' }); G.shake = Math.max(G.shake, 5); sfx('bell');
      for (const q of mobsIn(q => hyp(q.x - x2, q.y - y2) < 1.9 + q.r)) f2d(c, q, .6, { stun: q.D.big ? 1 : 2.5 }); }); },
  pullbell(c) { const { P, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3, ty = t ? t.y : P.y + fy * 3, e = edgeDir({ x: tx, y: ty }); if (!e) return false; const L = tossEdge({ x: tx, y: ty }, e[0], e[1]), ex = tx + e[0] * Math.max(0, L - .6), ey = ty + e[1] * Math.max(0, L - .6);
    P.an = 'atk'; P.atkDur = .4; G.fx.push({ k: 'bellw', x: ex, y: ey, r: 1.4, t: 0, life: .5, c: '#c9a8ff' }, { k: 'zap', x: tx, y: ty, x2: ex, y2: ey, t: 0, life: .3, c: '#c9a8ff' });
    for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < 3.5 + m.r)) { f2d(c, m, .6); f2Pull(m, ex, ey, 10); }
    later(.45, () => { G.fx.push({ k: 'wave', x: ex, y: ey, r: 2.2, t: 0, life: .5 }); for (const m of mobsIn(m => hyp(m.x - ex, m.y - ey) < 2.2 + m.r)) { f2d(c, m, .8); f2Edge(m, 6); } sfx('bell'); }); return true; },
  eleap(c) { const { P } = c; for (let k = 1; k <= 2; k++) later(k * .5, () => { if (P.dead) return; const n = mobsIn(m => { const d = hyp(m.x - P.x, m.y - P.y); return d > 2.6 && d < 6.5; }).sort(f2By(P))[0]; if (!n) return;
    const [ux, uy] = s3n(n.x - P.x, n.y - P.y); P.aim = [ux, uy]; P.dir = w2dir(ux, uy); CSK.eleap(Object.assign({}, c, { t: n, fx: ux, fy: uy, fk: null })); sfx('bell'); }); },
  stake(c) { const { P, t, fx, fy } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 6 ? t : nearestMob(P.x, P.y, 6); if (!m) return; const x2 = m.x, y2 = m.y, cx = P.x + fx * 1.2, cy = P.y + fy * 1.2;
    later(.01, () => { for (const a of f2New(G.areas, c.id, 's3stake')) { a.x += x2 - cx; a.y += y2 - cy; } G.fx.push({ k: 'zap', x: P.x, y: P.y, x2, y2, t: 0, life: .2, c: '#c8c8d8' }); ringWave(x2, y2, 2, c.mult * .6, { stun: 1, col: '#ffffff' }); }); },
};
/* 번개가 다음 적으로 n번 튐 */
function f2Jump(c, m, n, hit) { let cur = m; for (let j = 0; j < n && cur; j++) { const q = nearestMob(cur.x, cur.y, 3.5, hit); if (!q) return; hit.add(q); const a = cur; later(j * .08, () => { if (q.dead) return; G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: q.x, y2: q.y, t: 0, life: .22 }); f2d(c, q, .7); }); cur = q; } }
const F2H = {
  chain(m) { if (G.f2c && !G.f2c.includes(m)) G.f2c.push(m); },
  shadow(m) { if (!m.D.big) liftMob(m, .9); },
};
/* 쇳소리 넷째 갈래: 금 간 적은 다음 한 방에 크게 튕겨 날아감(어떤 공격이든) */
function f2Crack(m, o) { if (!(m.f2cl > G.t) || o.tick || o.f2z || m.dead || m.fl) return; const sk = o.sk || SKNOW; if (sk && sk.id === 'clang') return; m.f2cl = 0;
  G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.1, t: 0, life: .35, c: '#ffffff' }); m.kx = m.ky = 0; if (!m.D.big) { liftMob(m, .6); const P = G.P; knock(m, m.x - P.x, m.y - P.y, 9); } }
function f2Cast(c) { const f = F2U[c.id]; if (!f) return false; c.m0 = c.mult || .9 * (1 + .06 * (c.lv - 1)); return f(c) === true; }

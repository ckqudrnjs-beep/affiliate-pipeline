/* 12/9 BK '새가 날갯짓을 안 하고, 먼지 같은 애들은 뛰기만 하고 공격 효과가 없어 긴장감이 없다'
   (1) 새: 겨눌 때 날개를 치켜들고(6칸), 내리꽂을 때 날개를 접음(8칸). 그림 자체의 날갯짓은 render.html flap.
   (2) 땅 근접 적: 예고 때 깊게 웅크리고 몸이 붉게 달아오름 → 공격 때 주인공 쪽으로 튀어 오르며 덮침.
   (3) 공격 순간: 적 앞에 붉은 할퀴기 반달 + 발톱 자국을 1.7배로, 맞으면 흰 별 터짐.
   끄기: #skydebug 에서 MACT.off = 1 */
const MACT = { off: 0 };
if (typeof ZU_RAW !== 'undefined') ZU_RAW.add('mswipe');
{ const f = mobFrame; mobFrame = function (m) { if (MACT.off || m.dead) return f.apply(this, arguments);
  if (m.D.fly) { if (m.r3W > 0) return 6; if (m.r3D) return 8; }
  else if (m.r3U > 0 && m.r3U0) return 1 - m.r3U / m.r3U0 > .35 ? 6 : f.apply(this, arguments);
  return f.apply(this, arguments); }; }
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments); if (MACT.off || m.dead || m.D.big || m.D.boss || m.D.fly) return r; const P = G.P;
  const dir = () => { const dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy) || 1, [ix, iy] = iso(dx / d, dy / d), l = hyp(ix, iy) || 1; return [ix / l, iy / l]; };
  if (m.r3U > 0 && m.r3U0) { const k = 1 - m.r3U / m.r3U0; r[2] *= 1 + .1 * k; r[3] *= 1 - .14 * k; m._mh = k; }
  else if (m.an === 'atk' && m.at < .38) { const u = m.at / .38, s = Math.sin(u * Math.PI), [ix, iy] = dir(); r[0] += ix * 16 * s; r[1] += iy * 16 * s - s * 12; r[2] *= 1 - .1 * s; r[3] *= 1 + .16 * s; m._mh = 0; }
  else m._mh = 0;
  return r; }; }
/* 예고 동안 몸이 붉게 달아오름(발밑 붉은 빛이 커지며 깜빡) — 바닥 쐐기와 같이 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (MACT.off) return r; x.save();
  for (const m of G.mobs) { const k = m._mh; if (!k || m.dead) continue; const [sx, sy] = iso(m.x, m.y), pu = .6 + .4 * Math.sin(G.t * 30);
    const g = x.createRadialGradient(sx, sy, 2, sx, sy, 30 + 8 * k); g.addColorStop(0, `rgba(255,70,40,${.45 * k * pu})`); g.addColorStop(1, 'rgba(255,70,40,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy, 30 + 8 * k, (30 + 8 * k) * .5, 0, 0, TAU); x.fill(); }
  x.restore(); return r; }; }
{ const f = mobAtkHit; mobAtkHit = function (m, hit) { const r = f.apply(this, arguments); if (MACT.off || m.D.boss) return r; const P = G.P, dx = P.x - m.x, dy = P.y - m.y, [ix, iy] = iso(dx, dy);
  G.fx.push({ k: 'mswipe', x: m.x, y: m.y, a: Math.atan2(iy, ix), s: (m.id || 0) % 2, t: 0, life: .22, big: m.elite ? 1.2 : m.D.mini ? 1.3 : .95 });
  if (hit) for (let i = 0; i < 6; i++) { const a = Math.random() * TAU, sp = rnd(3, 6); G.parts.push({ k: 'spark', x: P.x, y: P.y, z: 22, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(40, 140), t: 0, life: rnd(.18, .3), c: i % 2 ? '#ffffff' : '#ffb08a', s: 3 }); }
  return r; }; }
{ const f = drawEnemyFx; drawEnemyFx = function (fx, k, sx, sy) {
  if (fx.k === 'mclaw' && !MACT.off && !fx._s) { fx._s = 1; x.save(); x.translate(sx, sy - 20); x.scale(1.7, 1.7); x.translate(-sx, -(sy - 20)); const r = f.apply(this, arguments); x.restore(); fx._s = 0; return r; }
  if (fx.k !== 'mswipe') return f.apply(this, arguments);
  const R = 34 * fx.big, a0 = fx.a + (fx.s ? 1.1 : -1.1), a1 = fx.a + (fx.s ? -1.1 : 1.1), e = Math.min(1, k * 2.6), cur = a0 + (a1 - a0) * e, back = a0 + (a1 - a0) * Math.max(0, e - .6);
  x.save(); x.translate(sx, sy - 18); x.scale(1, .6); x.lineCap = 'round'; const n = 8;
  for (let i = 0; i < n; i++) { const u0 = back + (cur - back) * i / n, u1 = back + (cur - back) * (i + 1) / n, w = (i + 1) / n; x.globalAlpha = (1 - k) * (.3 + .7 * w); x.strokeStyle = i > n - 3 ? '#fff4e8' : '#ff4a2e'; x.lineWidth = (2 + 8 * w) * (1 - k * .5); x.beginPath(); x.arc(0, 0, R, Math.min(u0, u1), Math.max(u0, u1)); x.stroke(); }
  x.restore(); x.globalAlpha = 1; return true; }; }

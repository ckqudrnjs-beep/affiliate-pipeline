/* ---------- 두 번째 갈래가 기술 모양을 바꿈 (12/7 r15 '갈래가 +%만') ---------- */
// 세찬 바람(0): 맞은 적에게서 번개가 가까운 적 하나로 튐(50%). 날리는 바람(2): 맞은 적을 크게 밀고 1.5초 동안 날리기 거리 +40%.
function f2Hit(m, dmg, o) { const P = G.P, sk = o.sk || SKNOW; if (!sk || !sk.id || o.tick || o.f2z || m.dead) return; const f2 = f2Of(P, sk.id); if (f2 == null || f2 === 1) return;
  if (f2 === 0) { if (m.f2T > G.t) return; m.f2T = G.t + .3; let q = null, bd = 3.5; for (const r of G.mobs) { if (r === m || r.dead || r.fl) continue; const d = hyp(r.x - m.x, r.y - m.y); if (d < bd) { bd = d; q = r; } } if (!q) return;
    const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .22, s: 0, c: '#9fe4ff' }, { k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .35 }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { sk, zap: 1, f2z: 1 }); return; }
  if (f2 === 2 && !m.D.boss) { m.f2kT = G.t + 1.5; if (m.f2pT > G.t) return; m.f2pT = G.t + .4; const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy) || 1; knock(m, dx / d, dy / d, m.D.big ? 1.5 : 3); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .8, t: 0, life: .25, c: '#bfe8ff' }); } }

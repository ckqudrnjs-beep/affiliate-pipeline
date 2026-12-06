/* ---------- 보스전 화면 구성 (2026-12-07 평가 '보스 몸통이 체력 막대에 가림') ----------
   싸우는 보스가 가까이 있으면 카메라를 주인공과 보스 사이로 조금 옮기고, 화면을 아래로 내려서
   위쪽 보스 체력 막대 밑에 보스가 깔리지 않게 한다. */
function bossCam(P, cx, cy) { if (!G || P.dead) return [cx, cy]; let b = null, bd = 11;
  for (const m of G.mobs) { if (m.dead || !(m.D.boss || m.D.mini) || m.st === 'idle') continue; const d = hyp(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; b = m; } }
  const k = b ? Math.min(.38, .1 + bd * .035) : 0; G.bossCamK = (G.bossCamK || 0) + (k - (G.bossCamK || 0)) * .08;
  if (!b && G.bossCamK < .01) return [cx, cy]; const t = b || G.bossCamLast || P; if (b) G.bossCamLast = { x: b.x, y: b.y };
  const K = G.bossCamK; return [cx + (t.x - P.x) * K - 1.1 * K, cy + (t.y - P.y) * K - 1.1 * K]; }

/* ---------- 보스전 화면 구성 (2026-12-07 평가 '보스 몸통이 체력 막대에 가림') ----------
   싸우는 보스가 가까이 있으면 카메라를 주인공과 보스 사이로 조금 옮기고, 화면을 아래로 내려서
   위쪽 보스 체력 막대 밑에 보스가 깔리지 않게 한다. */
function bossCam(P, cx, cy) { if (!G || P.dead) return [cx, cy]; let b = null, bd = 11;
  for (const m of G.mobs) { if (m.dead || !(m.D.boss || m.D.mini) || m.st === 'idle') continue; const d = hyp(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; b = m; } }
  if (b && b.D.boss) G.bossNear = G.t; const k = b ? Math.min(.38, .1 + bd * .035) : 0; G.bossCamK = (G.bossCamK || 0) + (k - (G.bossCamK || 0)) * .08;
  if (!b && G.bossCamK < .01) return [cx, cy]; const t = b || G.bossCamLast || P; if (b) G.bossCamLast = { x: b.x, y: b.y };
  const K = G.bossCamK; let ox = cx + (t.x - P.x) * K - 1.1 * K, oy = cy + (t.y - P.y) * K - 1.1 * K;
  // 12/7 r5 '보스 몸통이 화면 위로 잘림': 보스 머리가 체력 막대(위 약 100px) 아래에 오도록 카메라를 더 올림(주인공 발은 아래 기술 칸 위에 남김)
  if (b && (b.D.boss || b.D.mini) && typeof lay !== 'undefined' && lay.Z) { const Z = lay.Z * camZ(), c = MC[b.D.spr], bh = c ? c[3] * .5 * (b.D.boss ? BSC[b.D.spr] || 1.3 : 1.04) * Z : 160 * Z, /* r16: 둥지지기(작은 보스)도 띠 밑으로 */ isoY = (a, q) => (a + q) * TH / 2;
    const feet = lay.ch / 2 + (isoY(b.x, b.y) - isoY(ox, oy)) * Z - 30 * Z, need = Math.max(105, (G.bossBandR ? G.bossBandR[1] : 0) + 8) + bh - feet; if (need > 0) { const pf = lay.ch / 2 + (isoY(P.x, P.y) - isoY(ox, oy)) * Z - 30 * Z, room = lay.ch - 110 - pf, d = Math.min(need, Math.max(0, room)) / Z / TH; ox -= d; oy -= d; } }
  return [ox, oy]; }

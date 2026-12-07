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
/* ---------- 장 보스 등장 장면 카메라 (12/7 r16 '등장 카드가 보스를 가림') ----------
   2.1초 동안(멈춤 중) 카메라가 보스 쪽으로 다가가며 살짝 당겨 찍는다. 보스 머리는 위쪽 이름 글씨(biBox) 아래, 발은 화면 아래 단추 위에 오게.
   끝나면 평소 카메라(bossCam·camZoomTick)가 부드럽게 되돌린다. */
function biCam(C, dt) { const m = C.m; if (!m || typeof lay === 'undefined' || !lay.Z) return; const P = G.P, { cw, ch } = lay, B = biBox(cw, ch), c = MC[m.D.spr];
  /* 발 아래 여백: 휴대폰은 아래 단추 줄, PC는 아래 기술 띠 위. 머리가 글씨 밑에 들어갈 만큼만 당겨 찍되 적어도 1.1배 */
  const fm = TOUCH.on ? 56 : 112, bh0 = (c ? c[3] * .5 * (BSC[m.D.spr] || 1.3) : 160) * lay.Z * C.z0, room = ch - fm - B.bot - 8, zk = clamp(room / bh0, 1.1, 1.3);
  const Z = lay.Z * C.z0 * zk, bh = bh0 * zk, feet = Math.min(ch - fm, B.bot + 8 + bh), dd = (feet - ch / 2 + 30 * Z) / Z / TH, k = 1 - Math.exp(-dt * 7);
  /* 주인공과 보스 사이 쪽으로 살짝(보스가 한가운데, 주인공이 화면 안에 남게) */
  const tx = m.x - dd + (P.x - m.x) * .12, ty = m.y - dd + (P.y - m.y) * .12;
  G.cam[0] += (tx - G.cam[0]) * k; G.cam[1] += (ty - G.cam[1]) * k; G.camZ = (G.camZ || C.z0) + (C.z0 * zk - (G.camZ || C.z0)) * k; }

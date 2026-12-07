/* ---------- 좋은 물건 떨어짐 리듬 (2026-12-07, Steam 평가 '전리품 빛기둥·소리')
   - 등급마다 다른 떨어짐 소리(손본 짧은 딩, 이름난 두 음, 전해진·한 벌 올라가는 화음 + 반짝임)
   - 전해진·한 벌은 화면 위까지 닿는 큰 빛기둥
   - 화면 밖에 떨어진 이름난 이상 물건은 가장자리에 등급 색 보석 화살표 ---------- */
function lootSfx(r) { if (!A.ctx || A.muted) return; const v = .09;
  if (r <= 1) { t2(1568, .14, 'triangle', v * .7, null, 0, .2); return; }
  if (r === 2) { t2(1047, .18, 'triangle', v, null, 0, .4); t2(1568, .32, 'triangle', v, null, .08, .5); return; }
  const ch = r === 4 ? [659, 831, 988, 1319, 1661] : [784, 988, 1175, 1568, 1976];
  ch.forEach((f, i) => t2(f, .5 + i * .06, i % 2 ? 'sine' : 'triangle', v * .9, null, i * .07, .6));
  t2(r === 4 ? 330 : 392, 1.1, 'sine', v * .8, null, 0, .5); noise(.5, .06, 6000, 1.5, .3); }
// 큰 빛기둥: 전해진·한 벌(드물어서 멀리서도 보이게)
function lootPillar(d, it, sx, sy, col) { upBeam(d, it, sx, sy); /* 지금 낀 것보다 좋으면 초록·금 빛줄기(4zq-loot2.js) */ if (it.g || it.r < 3) return; const h = 460, w = 14 + Math.sin(G.t * 3) * 2;
  const gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.55, col); gr.addColorStop(1, col);
  x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .2 + Math.sin(G.t * 2.5) * .05; x.fillStyle = gr; x.fillRect(sx - w, sy - h, w * 2, h); x.globalAlpha = .32; x.fillRect(sx - 3, sy - h, 6, h); x.restore(); }
// 화면 밖 좋은 물건 화살표
function lootArrow(cw, ch, s) { const P = G.P; if (PANEL || G.noHud || !G.drops.length) return; const V = view();
  const M = 40 * s, onS = d => { const [ix, iy] = iso(d.x, d.y), sx = ix * V.Z + V.ox, sy = iy * V.Z + V.oy; return sx > M && sx < cw - M && sy > M && sy < ch - M ? null : [sx, sy]; };
  let b = null, br = -1, bd = 1e9, bp = null; for (const d of G.drops) { const it = d.it; if (!it || it.g || it.r < 2) continue; const dd = hyp(d.x - P.x, d.y - P.y); if (dd > 30 || (it.r < br) || (it.r === br && dd >= bd)) continue; const q = onS(d); if (!q) continue; b = d; br = it.r; bd = dd; bp = q; }
  if (!b) return; const [sx, sy] = bp;
  const [px, py] = iso(P.x, P.y), hx = px * V.Z + V.ox, hy = py * V.Z + V.oy, a = Math.atan2(sy - hy, sx - hx), c = Math.cos(a), sn = Math.sin(a);
  const L = M + SAFE_L(), R = cw - M - SAFE_R(), T = 70 * s, B = ch - 90 * s; let k = 1e9; if (c > 0) k = Math.min(k, (R - hx) / c); if (c < 0) k = Math.min(k, (L - hx) / c); if (sn > 0) k = Math.min(k, (B - hy) / sn); if (sn < 0) k = Math.min(k, (T - hy) / sn);
  const ax = hx + c * k, ay = hy + sn * k, col = itemColor(b.it), p = 1 + Math.sin(G.t * 6) * .12;
  x.save(); x.translate(ax, ay); x.globalAlpha = .95; x.rotate(a); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(15 * p, 0); x.lineTo(5, -7); x.lineTo(5, 7); x.closePath(); x.fill(); x.stroke();
  x.rotate(-a); x.beginPath(); x.moveTo(0, -9 * p); x.lineTo(7 * p, 0); x.lineTo(0, 9 * p); x.lineTo(-7 * p, 0); x.closePath(); x.fill(); x.stroke(); x.restore(); }

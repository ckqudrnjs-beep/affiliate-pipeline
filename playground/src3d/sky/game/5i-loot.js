/* ---------- 좋은 물건 떨어짐 리듬 (2026-12-07, Steam 평가 '전리품 빛기둥·소리')
   - 등급마다 다른 떨어짐 소리(손본 짧은 딩, 이름난 두 음, 전해진·한 벌 올라가는 화음 + 반짝임)
   - 전해진·한 벌은 화면 위까지 닿는 큰 빛기둥
   - 화면 밖에 떨어진 이름난 이상 물건은 가장자리에 등급 색 보석 화살표 ---------- */
function lootSfx(r) { if (!A.ctx || A.muted) return; const v = .09;
  if (r <= 1) { t2(1568, .14, 'triangle', v * .7, null, 0, .2); return; }
  if (r === 2) { t2(1047, .2, 'triangle', v * 1.4, null, 0, .4); t2(1568, .36, 'triangle', v * 1.4, null, .08, .5); t2(2093, .4, 'sine', v, null, .16, .6); t2(196, .35, 'sine', v * 1.2, 98, 0, .3); noise(.25, .05, 5000, 1.2, .05); return; } /* r20: 이름난도 더 크게 — 세 음 + 낮은 쿵 + 반짝 */
  const ch = r === 4 ? [659, 831, 988, 1319, 1661] : [784, 988, 1175, 1568, 1976];
  ch.forEach((f, i) => t2(f, .5 + i * .06, i % 2 ? 'sine' : 'triangle', v * 1.15, null, i * .07, .6)); t2(r === 4 ? 165 : 196, .5, 'sine', v * 1.4, r === 4 ? 82 : 98, 0, .3); /* r20: 낮은 쿵 */
  t2(r === 4 ? 330 : 392, 1.1, 'sine', v * .8, null, 0, .5); noise(.5, .06, 6000, 1.5, .3); }
// 큰 빛기둥: 전해진·한 벌(드물어서 멀리서도 보이게)
/* r20 '이름난 이상이 떨어지는 순간이 조용함': 이름난 이상은 떨어지는 순간(1.4초) 굵은 빛기둥이 터졌다 가늘어지고, 땅에 빛 고리가 번지고, 물건에서 이름 카드가 떠오름.
   그 뒤 전해진·한 벌은 예전 큰 기둥, 이름난은 중간 기둥으로 남음. 더하기 그림은 lightW 빛 예산, 그래픽 '낮음'이면 고리 한 겹만. */
const LFL = 1.4, LCARD = 1.5;
const lootAge = d => d.rvT == null ? 9 : G.t - d.rvT;
function lootPillar(d, it, sx, sy, col) { upBeam(d, it, sx, sy); /* 지금 낀 것보다 좋으면 초록·금 빛줄기(4zq-loot2.js) */ if (it.g || it.r < 2) return;
  if (d.rvT == null) { d.rvT = G.t; d.rvX = 1; if (!G.lootC) G.lootC = []; G.lootC.push(d); if (G.lootC.length > 4) G.lootC.shift(); }
  const k = lootAge(d), lo = OPT.q === 'lo', big = it.r >= 3;
  x.save(); x.globalCompositeOperation = 'lighter';
  if (k < LFL) { const u = k / LFL, e = 1 - Math.pow(1 - u, 2), fade = 1 - u;
    /* 땅 빛: 바닥에 번지는 둥근 빛 + 바깥으로 퍼지는 고리 두 겹 */
    const R = (big ? 100 : 72) * (.35 + e * .65), A = lightW(sx, sy, R, (big ? .6 : .5) * fade);
    if (!lo) { const g = x.createRadialGradient(0, 0, 2, 0, 0, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(sx, sy); x.scale(1, .5); x.globalAlpha = A; x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore(); }
    x.strokeStyle = col; for (let i = 0; i < (lo ? 1 : 2); i++) { const r2 = R * (1.05 + i * .35) * (i ? Math.min(1, u * 1.6) : 1); x.globalAlpha = Math.min(1, A * (1.4 - i * .5)); x.lineWidth = (big ? 4 : 3) * (1 - u * .6); x.beginPath(); x.ellipse(sx, sy, r2, r2 * .5, 0, 0, TAU); x.stroke(); }
    /* 터지는 기둥: 처음엔 굵고 밝게, 점점 가늘게 */
    const h = big ? 520 : 380, w = (big ? 24 : 17) * (1 - e * .6) + 4, B = lightW(sx, sy - h * .4, w * 2, (big ? .42 : .34) * (1 - u * .7)), gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, col); gr.addColorStop(1, col);
    x.globalAlpha = B; x.fillStyle = gr; x.fillRect(sx - w, sy - h, w * 2, h); x.globalAlpha = Math.min(.75, B * 1.6); x.fillStyle = '#ffffff'; x.fillRect(sx - 1.5, sy - h * .7, 3, h * .7);
    /* 위로 솟는 빛 알갱이 */ if (!lo) { x.fillStyle = col; for (let i = 0; i < 10; i++) { const a = i * 2.4 + d.x * 7, q = (u * 1.3 + i * .09) % 1, py = sy - q * h * .7, px = sx + Math.cos(a + k * 3) * (8 + i % 4 * 5) * (1 - q * .5); x.globalAlpha = Math.min(1, B * 2) * (1 - q); x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill(); } } }
  if (big || k >= LFL) { const h = big ? 460 : 220, w = (big ? 14 : 8) + Math.sin(G.t * 3) * 2, a0 = big ? .2 : .14, gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.55, col); gr.addColorStop(1, col);
    x.globalAlpha = lightW(sx, sy - h / 2, w * 2, a0 + Math.sin(G.t * 2.5) * .05); x.fillStyle = gr; x.fillRect(sx - w, sy - h, w * 2, h); x.globalAlpha = lightW(sx, sy - h / 2, 6, big ? .32 : .24); x.fillRect(sx - 3, sy - h, 6, h); }
  x.restore(); }
/* 떠오르는 이름 카드: 물건 바로 위에서 1.5초 동안 올라가며 또렷하게(흐려지지 않고 끝나면 바로 바닥 이름표로 바뀜) */
const lootCardOn = d => !!(d && d.rvX && !d.got && lootAge(d) < LCARD && !TOSS.hud);
/* r29 스토어 04 '카드 옆 [ 조각': 카드 뒤에 깔린 다른 바닥 이름표 끝이 비어져 나왔음 → 카드 자리를 먼저 잡고(lootCardLay, 한 프레임 한 번) 겹치는 바닥 이름표는 안 그림(lootCardHide, 5-draw.js) */
let LCLAY = { n: -1, C: [] };
function lootCardHide(LB) { if (!G.lootC || !G.lootC.length || !LB.length || (typeof ztFight === 'function' && ztFight())) return; const C = lootCardLay(); if (!C.length) return;
  for (const a of LB) { if (!a.s) continue; const L0 = a.sx - a.w / 2 - 3, R0 = a.sx + a.w / 2 + 3, T0 = a.ty - 3, B0 = a.ty + a.hh + 3;
    if (C.some(c => { const hw = c.w * c.pop / 2, hh = c.h * c.pop / 2; return L0 < c.sx + hw && R0 > c.sx - hw && T0 < c.cy + hh + 7 && B0 > c.cy - hh; })) a.s = ''; } }
function lootCards(LBR) { if (!G.lootC || !G.lootC.length) return; const C = lootCardLay(); lootCardDraw(C, LBR); }
function lootCardLay() { if (LCLAY.n === G.drawN) return LCLAY.C; const L = G.lootC || []; G.lootC = L.filter(d => lootCardOn(d) && G.drops.includes(d)); const C = []; LCLAY = { n: G.drawN, C };
  for (const d of G.lootC) { const it = d.it, k = lootAge(d), [sx, sy] = iso(d.x, d.y), up = 1 - Math.pow(1 - Math.min(1, k / .9), 3), pop = k < .16 ? .55 + k / .16 * .55 : k < .3 ? 1.1 - (k - .16) / .14 * .1 : 1;
    if (!d.cardS) { if (!it.id) it.id = true; /* 바닥 이름표처럼 이름난 이상은 떨어질 때 바로 감정 */ d.cardS = '[' + RAR[it.r].n + '] ' + itemName(it); const gk = !it.g && gearUp(G.P, it) === 1 ? gearGainK(G.P, it, 2) : null; d.cardU = gk ? '▲' + (gk[0] ? ' ' + gk[0] : '') : ''; d.cardA = bestAfx(it, G.P.cls, gk && gk[1]); /* r22: 둘째 줄에 가장 쓸모 있는 성질 하나(4o-bag.js bestAfx) */ /* r21 '이름 카드에도 비교 숫자': 바닥 이름표·바로 끼기와 같은 ▲ 공격 +N% */ }
    x.font = '900 12px system-ui'; const w0 = x.measureText(d.cardS).width, wu = d.cardU ? x.measureText(d.cardU).width + 10 : 0; x.font = '700 11px system-ui'; const wa = d.cardA ? x.measureText(d.cardA).width + 20 : 0; C.push({ d, it, sx, cy: sy - 26 - up * 46 - (d.cardA ? 7 : 0), pop, w: Math.max(w0 + wu + 20, wa), w0, wu, h: d.cardA ? 36 : 22 }); }
  { const [hx, hy] = iso(G.P.x, G.P.y), HT = 112 * HERO_SC / .86, HW = 34 * HERO_SC / .86; for (const c of C) if (Math.abs(c.sx - hx) < c.w / 2 + HW && c.cy - c.h / 2 < hy + 6 && c.cy + c.h / 2 > hy - HT) c.cy = hy - HT - c.h / 2 - 8; } /* r53: 이름 카드도 주인공 몸을 비켜 머리 위로 */
  C.sort((a, b) => b.cy - a.cy); for (let i = 0; i < C.length; i++) for (let j = 0; j < i; j++) { const a = C[i], o = C[j]; if (Math.abs(a.sx - o.sx) < (a.w + o.w) / 2 + 2 && Math.abs(a.cy - o.cy) < (a.h + o.h) / 2 + 2) a.cy = o.cy - (a.h + o.h) / 2 - 3; } /* 카드끼리 겹치면 위로 비켜 쌓기 */
  return C; }
function lootCardDraw(C, LBR) {
  for (const c of C) { const col = itemColor(c.it); if (LBR) LBR.push([c.sx, c.cy, c.w / 2 + 2, c.h + 4]);
    x.save(); x.translate(c.sx, c.cy); x.scale(c.pop, c.pop); x.font = '900 12px system-ui'; x.textAlign = 'center'; const w = c.w, h = c.h;
    x.shadowColor = col; x.shadowBlur = OPT.q === 'lo' ? 0 : 12; x.fillStyle = 'rgba(22,16,10,.94)'; rr(-w / 2, -h / 2, w, h, 6); x.fill(); x.shadowBlur = 0; x.strokeStyle = col; x.lineWidth = 2; x.stroke();
    x.fillStyle = col; x.beginPath(); x.moveTo(-5, h / 2); x.lineTo(5, h / 2); x.lineTo(0, h / 2 + 6); x.closePath(); x.fill(); /* 물건을 가리키는 꼬리 */
    const ty = c.d.cardA ? -2.5 : 4.5; if (c.wu) { const x0 = -(c.w0 + c.wu) / 2; x.textAlign = 'left'; x.fillText(c.d.cardS, x0, ty); x.fillStyle = '#8fe39a'; x.fillText(c.d.cardU, x0 + c.w0 + 10, ty); x.textAlign = 'center'; } else x.fillText(c.d.cardS, 0, ty);
    if (c.d.cardA) { x.font = '700 11px system-ui'; x.fillStyle = '#f3ead2'; x.fillText(c.d.cardA, 0, 12.5) /* r30: 둘째 줄 앞 '•' 빼고 '·' 하나로 나눔(영어 'Life +95 • Domino toss' 섞인 나눔표) */; } x.restore(); } }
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

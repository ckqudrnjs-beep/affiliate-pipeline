/* ---------- r21 싸움 화면 정리 · 굴 어둠 (12/7 r20 전투 7.5 · 분위기 7.5) ----------
   1) 바닥 이름표: 주인공 6칸 안에 깨어 있는 적이 있으면(싸움) 흔한·손본 물건 이름표를 주인공 발밑 작은 알약 하나 '전리품 +N'으로 접음.
      r22: 이름난 이상도 접고 ▲ 더 좋은 장비만 작은 ▲ 표시로 남김. 조용해지면 1.2초 뒤 그대로 돌아옴.
   2) 피해 숫자: 화면 빛깔(굴 어둠 곱하기·채도 빼기) 뒤에 그려서 흰색·노란색·치명 색이 흐린 올리브로 바래지 않게.
   3) 굴·이번 주 굴: 어둠을 짙게 한 뒤 화로(따뜻한)·수정(차가운) 둘레에 낮은 빛 웅덩이를 어둠 위에 더함(lightW 빛 예산, 그래픽 '낮음'이면 가까운 넷만).
   함수는 감싸서 바꾼다(5-draw.js는 숫자 그리는 한 줄만 ztNum으로). */
const ZT = { ft: -9, q: [] };
/* 싸움 중인가: 6칸 안에 깨어 있는 적(1.2초 여유를 두어 깜박이지 않게) */
function ztFight() { if (!G || !G.P) return false; const P = G.P; for (const m of G.mobs) if (!m.dead && m.st !== 'idle' && !m.toss && hyp(m.x - P.x, m.y - P.y) < 6) { ZT.ft = G.t; break; } return G.t - ZT.ft < 1.2; }
const ztLoot = n => `전리품 +${n}`;
{ const f = lbStack; lbStack = function (LB) { const r = f.apply(this, arguments); if (!ztFight() || !LB.length) return r; const P = G.P, [hx, hy] = iso(P.x, P.y), rk = a => a.eq ? a.it.r || 0 : -1; let n = 0, top = null;
    /* r22 '이름난 이름표 셋이 피해 숫자 밑에 쌓여 주인공이 묻힘': 싸움 중엔 이름난 이상도 모두 알약으로 접고, 더 좋은 장비(▲)만 물건 자리에 작은 ▲ 표시로 남김 */
    for (let i = LB.length - 1; i >= 0; i--) { const a = LB[i]; if (!a.s) continue; const s = String(a.s), up = s.includes('▲');
      if (up) { a.s = '▲'; a.hi = false; a.hh = 13; a.n = 0; x.font = '600 10px system-ui'; a.w = x.measureText('▲').width + 8; a.ty += 6; } /* 이 물건 하나만 작은 ▲ */
      n += 1 + (a.n || 0); if (!top || rk(a) > rk(top)) top = a; if (!up) LB.splice(i, 1); }
    if (n && top) { x.font = '600 10px system-ui'; const s = ztLoot(n); const c = { sx: hx + 34, ty: hy + 10, w: x.measureText(s).width + 10, hh: 14, s: ' ', it: top.it, eq: top.eq, hi: false, n }; LB.push(c); ZT.chip = [c, s, x.getTransform()]; } /* 알약은 빈 글씨로 자리만 잡고, 굴 빛깔 뒤에 따로 그림(어둠에 묻혀 흐려 보이지 않게) */
    return LB; }; }
/* 피해 숫자: 모아 두었다가 화면 빛깔 뒤에 그림 */
function ztNum(s, px, py, sc, c) { ZT.q.push([x.getTransform(), x.font, x.lineWidth, x.strokeStyle, x.lineJoin, x.globalAlpha, s, px, py, sc, c]); if (ZT.q.length > 200) ztFlush(); }
function ztChip() { const C = ZT.chip; if (!C) return; ZT.chip = null; const [a, s, m] = C; if (TOSS.hud) return; x.save(); x.setTransform(m); x.font = '600 10px system-ui'; x.textAlign = 'center';
  x.fillStyle = 'rgba(20,16,10,.85)'; rr(a.sx - a.w / 2, a.ty, a.w, a.hh, 4); x.fill(); if (a.eq && a.it.r >= 1) { x.strokeStyle = itemColor(a.it); x.lineWidth = 1; x.stroke(); } x.fillStyle = a.eq ? itemColor(a.it) : '#f0e6d2'; x.fillText(s, a.sx, a.ty + a.hh - 3.5); x.restore(); }
function ztFlush() { ztChip(); const Q = ZT.q; if (!Q.length) return; ZT.q = []; x.save();
  for (const [m, font, lw, ss, lj, ga, s, px, py, sc, c] of Q) { x.setTransform(m); x.font = font; x.lineWidth = lw; x.strokeStyle = ss; x.lineJoin = lj; x.globalAlpha = ga; x.translate(px, py); x.scale(sc, sc); x.strokeText(s, 0, 0); x.fillStyle = c; x.fillText(s, 0, 0); }
  x.restore(); }
/* 굴 빛 웅덩이: 어둠을 덮은 뒤 화로·수정 둘레만 낮게 밝힘(화면 좌표) */
function ztPools(cw, ch, V) { const PL = typeof plProps === 'function' ? plProps() : null; if (!PL || !PL.length) return; const lo = OPT.q === 'lo', t = G.t, L = [];
  for (const o of PL) { const [ix, iy] = iso(o.x, o.y), sx = V.ox + ix * V.Z, sy = V.oy + iy * V.Z, R = (o.kind === 'fire' ? 190 : 130) * V.Z; if (sx < -R || sx > cw + R || sy < -R || sy > ch + R) continue; L.push([hyp(sx - cw / 2, sy - ch / 2), o, sx, sy, R]); }
  if (lo) { L.sort((a, b) => a[0] - b[0]); L.length = Math.min(L.length, 4); }
  { const P = G.P, [ix, iy] = iso(P.x, P.y); L.push([0, { kind: 'hero', md: plMode(), sd: 0 }, V.ox + ix * V.Z, V.oy + iy * V.Z + 8 * V.Z, 110 * V.Z]); } /* 주인공 둘레 등불(아주 옅게) */
  x.save(); x.globalCompositeOperation = 'lighter';
  for (const [, o, sx, sy, R] of L) { const fire = o.kind === 'fire', wk = o.md === 'wk', fl = fire ? .88 + Math.sin(t * 9 + o.sd) * .07 + Math.sin(t * 23 + o.sd * 2) * .05 : .85 + Math.sin(t * 1.6 + o.sd) * .15;
    const hero = o.kind === 'hero', c = hero ? (wk ? '170,214,226' : '255,200,140') : fire ? (wk ? '110,230,215' : '255,150,64') : (wk ? '96,214,226' : '255,214,160'), A = lightW(sx, sy - 6 * V.Z, R * .5, (hero ? .1 : fire ? .5 : .36) * (hero ? 1 : fl)); if (A <= .01) continue;
    const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${c},${A})`); g.addColorStop(.45, `rgba(${c},${A * .45})`); g.addColorStop(1, `rgba(${c},0)`);
    x.save(); x.translate(sx, sy - 6 * V.Z); x.scale(1, .55); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore(); }
  x.restore(); }
/* 굴 안개를 어둠 위에 한 번 더 옅게(바닥에만 깔면 어둠에 묻혀 안 보임 · r20 '안개가 안 보임') */
function ztFog(V) { if (OPT.q === 'lo' || typeof airFog !== 'function') return; const d = lay.dpr; x.save(); x.setTransform(d * V.Z, 0, 0, d * V.Z, d * V.ox, d * V.oy); { const P = G.P, [hx, hy] = iso(P.x, P.y); x.beginPath(); x.rect(-1e5, -1e5, 2e5, 2e5); x.ellipse(hx, hy - 34, 46, 62, 0, 0, TAU); x.clip('evenodd'); } /* 주인공 몸에는 안개를 안 씌움(흐린 유령 금지) */ x.globalCompositeOperation = 'screen'; x.globalAlpha = .22; airFog(); x.restore(); }
{ const f = dgDark; dgDark = function (cw, ch, V) { const r = f.apply(this, arguments); if (dgOn()) { ztFog(V); ztPools(cw, ch, V); zuHero(V); /* r22: 어둠 뒤 주인공·정령 85% 밝기(4zu-fight.js) */ } ztFlush(); return r; }; }

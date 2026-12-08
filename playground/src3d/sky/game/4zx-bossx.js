/* r24 보스 모습(PC 평가 '하늬가 얼굴 없는 파란 옷 덩어리, 보통 적과 다를 게 없다'): 새 그림 없이 코드로
   - 모든 장 보스: 발밑 기운(보스 색 둥근 빛 + 도는 점선 고리) — 보통 적의 옅은 발밑 고리와 바로 구분되게
   - 하늬(windlord): (12/8 새 3D 모델은 얼굴이 있어 코드 눈 BXEYE는 뺌) 몸을 감고 도는 바람 고리(뒤 반쪽은 몸 뒤, 앞 반쪽은 몸 앞),
     떠 있는 지팡이 끝 빛 구슬(공격 때 들어 올려 밝아짐), 크기 1.1 → 1.45배, 생명 50% 아래면 고리가 먹구름 빛 폭풍(빨라지고 번개) */
const BXCOL = { fluffking: '#ffd27a', heron: '#9fe4ff', creaker: '#e0b070', rustship: '#ff9a5a' };
const bxCol = D => (D.chboss && CHX[D.chboss] && CHX[D.chboss].boss.col) || BXCOL[D.spr] || '#ffd27a';
const bxStorm = m => m.raged || m.hp < m.mhp * .5;
/* 발밑 기운: 몸 크기에 맞춘 둥근 빛 + 도는 점선 고리 두 겹 */
function bxAura(m, sx, sy) { const D = m.D, c = MC[D.spr], col = bxCol(D), lo = OPT.q === 'lo', R = Math.max(40, Math.min(96, c[0] * .5 * (BSC[D.spr] || 1.4) * .62)), pu = .5 + Math.sin(G.t * 3 + m.id) * .5;
  x.save();
  if (!lo) { const g = x.createRadialGradient(sx, sy, R * .15, sx, sy, R); g.addColorStop(0, col + '66'); g.addColorStop(.7, col + '22'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy, R, R * .5, 0, 0, TAU); x.fill(); }
  x.strokeStyle = col; x.lineWidth = 2.4; x.globalAlpha = .55 + pu * .35; x.setLineDash([R * .32, R * .14]); x.lineDashOffset = -G.t * 30;
  x.beginPath(); x.ellipse(sx, sy, R * .86, R * .43, 0, 0, TAU); x.stroke();
  x.lineWidth = 1.4; x.globalAlpha = .4; x.setLineDash([R * .1, R * .1]); x.lineDashOffset = G.t * 22; x.beginPath(); x.ellipse(sx, sy, R * .62, R * .31, 0, 0, TAU); x.stroke();
  x.setLineDash([]); x.restore(); x.globalAlpha = 1; }
/* 바람 고리: 몸통 가운데를 기울어진 타원으로 감음. front=1이면 앞 반쪽(화면 아래쪽 반)만 */
function bxRings(m, X, Y, sc, front) { const st = bxStorm(m), lo = OPT.q === 'lo', n = st ? 4 : 3, sp = st ? 2.3 : 1.1, cy = Y - 170 * sc;
  x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
  for (let i = 0; i < n; i++) { const rx = (128 + i * 18) * sc, ry = (36 + i * 8) * sc, tilt = [-.3, .22, -.1, .38][i], oy = [-50, 30, 95, -110][i] * sc, ph = G.t * sp * (i % 2 ? -1 : 1) + i * 2.1, L = st ? 3.0 : 2.7, N = lo ? 12 : 22;
    const ct = Math.cos(tilt), stt = Math.sin(tilt), cA = st ? (i % 2 ? '#4a4e78' : '#c9d6ff') : (i % 2 ? '#d8f4ff' : '#ffffff'), cB = st ? 'rgba(30,26,60,.55)' : 'rgba(70,130,190,.45)';
    for (const h0 of [0, Math.PI]) for (let pass = lo ? 1 : 0; pass < 2; pass++) { let px = null, py = null; /* pass 0: 짙은 테(밝은 하늘·풀 위에서도 보이게), pass 1: 흰 줄 */
      for (let k = 0; k <= N; k++) { const th = ph + h0 + L * k / N, s = Math.sin(th); const ex = Math.cos(th) * rx, ey = s * ry, qx = X + ex * ct - ey * stt, qy = cy + oy + ex * stt + ey * ct;
        if (px != null && (s > 0) === !!front) { const f = k / N, e = Math.sin(f * Math.PI), w = (1.5 + e * (st ? 6 : 5)) * Math.max(.7, sc * 1.5);
          x.globalAlpha = e * (pass ? (st ? .95 : .9) : .8); x.lineWidth = pass ? w : w + 3; x.strokeStyle = pass ? cA : cB; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); }
        px = qx; py = qy; } } }
  if (st && front && !lo && (Math.floor(G.t * 7) + m.id) % 4 === 0) { /* 폭풍: 고리 사이로 짧은 번개 */ const a0 = G.t * 13 % TAU; let qx = X + Math.cos(a0) * 120 * sc, qy = cy + Math.sin(a0) * 34 * sc; x.globalAlpha = .95; x.strokeStyle = '#eef3ff'; x.lineWidth = 2.5; x.shadowColor = '#9fb6ff'; x.shadowBlur = 8; x.beginPath(); x.moveTo(qx, qy); for (let k = 0; k < 4; k++) { qx += rnd(-18, 18) * sc; qy += rnd(14, 30) * sc; x.lineTo(qx, qy); } x.stroke(); }
  x.restore(); x.globalAlpha = 1; }
/* 떠 있는 지팡이 + 끝 빛 구슬: 몸 오른쪽에 살짝 기울여, 공격 때 들어 올리고 구슬이 커짐 */
function bxStaff(m, X, Y, sc, a) { if (m.dead) return; const atk = m.an === 'atk', bob = Math.sin(G.t * 2.2 + m.id) * 6 * sc, up = atk ? 36 * sc : 0, bx = X + 80 * sc, by = Y - 16 * sc - up + bob, tx = X + 96 * sc, ty = Y - 226 * sc - up + bob, /* 12/8 새 하늬: 넓은 소매 밖으로, 머리 높이까지(개념 그림처럼) */ st = bxStorm(m), lo = OPT.q === 'lo';
  x.save(); x.globalAlpha = a == null ? 1 : a; x.lineCap = 'round'; x.strokeStyle = '#3a2414'; x.lineWidth = 13 * sc; x.beginPath(); x.moveTo(bx, by); x.lineTo(tx, ty); x.stroke();
  x.strokeStyle = '#8a5a30'; x.lineWidth = 8 * sc; x.beginPath(); x.moveTo(bx, by); x.lineTo(tx, ty); x.stroke();
  x.strokeStyle = '#7fd0f0'; x.lineWidth = 3 * sc; for (let k = 1; k < 6; k++) { const f = k / 6, qx = bx + (tx - bx) * f, qy = by + (ty - by) * f; x.beginPath(); x.moveTo(qx - 5 * sc, qy + 4 * sc); x.lineTo(qx + 5 * sc, qy - 4 * sc); x.stroke(); } /* 개념 그림의 하늘색 감은 끈 */
  x.strokeStyle = '#3a2414'; x.lineWidth = 4 * sc; x.beginPath(); x.arc(tx, ty - 6 * sc, 13 * sc, Math.PI * .15, Math.PI * .85, true); x.stroke(); /* 구슬을 받치는 갈퀴 */
  const R = (atk ? 21 : 15 + Math.sin(G.t * 4) * 1.5) * sc, oy = ty - 20 * sc, cA = st ? '#c9d6ff' : '#e8fbff';
  if (!lo) { const ga = lightW(tx, oy, R * 3.2, atk ? .9 : .6); if (ga > 0) { const g = x.createRadialGradient(tx, oy, 0, tx, oy, R * 3.2); g.addColorStop(0, 'rgba(200,240,255,' + ga + ')'); g.addColorStop(1, 'rgba(160,220,255,0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.beginPath(); x.arc(tx, oy, R * 3.2, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; } }
  const g2 = x.createRadialGradient(tx - R * .3, oy - R * .3, R * .1, tx, oy, R); g2.addColorStop(0, '#ffffff'); g2.addColorStop(.6, cA); g2.addColorStop(1, st ? '#6f86d8' : '#7fd0f0'); x.fillStyle = g2; x.beginPath(); x.arc(tx, oy, R, 0, TAU); x.fill();
  x.restore(); x.globalAlpha = 1; }
/* 그리기 묶기: 발밑 기운·뒤 고리는 몸 앞에(drawMob 앞), 앞 고리·지팡이는 몸 그림 바로 뒤(mobAcc2 — 몸과 같은 움직임 변환 안) */
{ const f = drawMob; drawMob = function (m) { const D = m.D;
    if (D.boss && !m.dead && !m.toss && IM[D.spr]) { const [sx, sy0] = iso(m.x, m.y); bxAura(m, sx, sy0); if (D.spr === 'windlord') { const sc = .5 * BSC.windlord, sy = sy0 + (m.fy || 0) * 30 + (m.hangY || 0) - liftZ(m); bxRings(m, sx, sy, sc, 0); } }
    return f.apply(this, arguments); }; }
{ const f = mobAcc2; mobAcc2 = function (m, X, Y, sc, c, a) { if (m.D.spr === 'windlord' && m.D.boss && !m.toss) { bxRings(m, X, Y, sc, 1); bxStaff(m, X, Y, sc, a); } return f.apply(this, arguments); }; }

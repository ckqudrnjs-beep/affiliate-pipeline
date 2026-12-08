/* ---------- 곳마다 제 모습 (12/7 r17 '주간 굴·어둠 굴이 보랏빛 칠한 섬일 뿐', '7장 바닥이 형광 옥빛 판', '번개 정령 20단계가 납작한 만화 해') ----------
   1) 어둠 굴·이번 주 굴 바닥: 섬 윗면(islandTop 캐시)에 풀 대신 돌판을 그린다. 칸마다 큰 판 하나 또는 작은 판 넷, 판마다 빛깔·모서리 빛·금.
      보통 굴 = 따뜻한 갈색 돌판 + 이끼 + 가장자리 화로(주황 불빛). 이번 주 굴 = 푸른 슬레이트 깨진 판 + 빛나는 옥빛 금 + 가장자리 수정(청록 빛).
      섬 테두리 풀은 돌 테두리로, 낭떠러지는 어둡게. 화면 빛깔(4w-dungeon dgDark)도 굴마다 따뜻한 빛 / 차가운 빛. 하늘은 낮 그대로(덧칠만).
   2) 7장 바닥: 1장 풀 그림 대신 흙·자갈 그림(ground 8번 칸)에 이끼 덩이·드러난 돌판·옥 줄기를 그리고, 빛깔은 덜 진하게.
   3) 번개 정령: 빛을 받는 둥근 몸(밝은 쪽·그늘 쪽·땅 반사), 푸른 테두리 빛, 꼬리·뿔·궤도 구슬, 떨어지는 불티. 모든 갈래에 작은 알갱이.
   함수는 감싸서 바꾼다(다른 파일을 덜 건드리게). 휴대폰·PC, 한국어·영어 같음(글씨 없음). */
const PLX = {
  dg: { t: ['#75695c', '#6b6054', '#807262', '#645a4f', '#706458'] /* r21: 더 어둡게 */, seam: '#5a4e43', hi: 'rgba(255,230,196,.3)', lo: 'rgba(30,18,8,.32)', lip: '#4a423b', edge: '#2a231e', cliff: '#a89888', light: [255, 170, 90], mote: '#ffb070' },
  wk: { t: ['#626c78', '#59636f', '#6b7581', '#525b66', '#616b76'], seam: '#46505c', hi: 'rgba(220,244,255,.28)', lo: 'rgba(10,14,24,.34)', lip: '#3e4652', edge: '#1a1f28', cliff: '#8e98a8', light: [110, 240, 220], mote: '#9ff0e8' } };
const plMode = () => dgOn() ? (G.P.roam.wk ? 'wk' : 'dg') : '';
/* r19 '굴 바닥이 검은 줄눈 바둑판': 판 크기(1칸·긴 판 2~3칸 가로/세로·2×2 큰 판·조각 넷)를 섞고, 모서리를 조금씩 비틀어(판마다 살짝 돌아간 듯) 줄이 이어지지 않게.
   줄눈은 가늘고 밝게. 가끔 깨진 판(금 + 한쪽 내려앉음)·빠진 판(흙 구덩이 + 부스러기 + 풀)·줄눈 이끼(보통 굴)/옥빛 이끼(이번 주 굴). */
function plSlabs(g) { if (g.plS) return g.plS; const has = new Set(g.cells.map(e => e[0] + ',' + e[1])), used = new Set(), S = [], k = (a, b) => a + ',' + b, free = (a, b) => has.has(k(a, b)) && !used.has(k(a, b));
  const cells = g.cells.slice().sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  for (const [xx, yy] of cells) { if (used.has(k(xx, yy))) continue; const h = hsh(xx * 13 + 7, yy * 17 + 3), h2 = hsh(xx * 5 + 11, yy * 3 + 19);
    let w = 1, hh = 1, kind = 0;
    if (h < .13 && free(xx + 1, yy) && free(xx, yy + 1) && free(xx + 1, yy + 1)) { w = hh = 2; }
    else if (h < .5) { const L = 1 + Math.floor(h2 * 3); if (h < .32) { while (w < L && free(xx + w, yy)) w++; } else { while (hh < L && free(xx, yy + hh)) hh++; } }
    else if (h < .58) kind = 1; /* 조각 넷 */
    else if (h < .625) kind = 2; /* 빠진 판 */
    else if (h < .69) kind = 3; /* 깨진 판 */
    for (let a = 0; a < w; a++) for (let b = 0; b < hh; b++) used.add(k(xx + a, yy + b));
    S.push({ x: xx, y: yy, w, h: hh, kind, q: hsh(xx * 7 + 3, yy * 11 + 5), r: hsh(xx + 17, yy + 29) }); }
  return g.plS = S; }
function plFloor(g, s, md) { const K = PLX[md], wk = md === 'wk', T = Math.PI * 2;
  x.fillStyle = K.seam; x.fill(g.top);
  const poly = Q => { x.beginPath(); Q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
  /* 판 모서리 비틀기: 칸 좌표 단위 ±0.05, 판마다 다름 → 같은 줄눈이 길게 이어지지 않음 */
  const jit = (o, i, a) => (hsh(Math.round(o.x * 2) * 31 + i * 7 + a, Math.round(o.y * 2) * 29 + i * 5) - .5) * .14;
  /* 한 칸짜리 판 넷 중 하나쯤은 살짝 돌려 놓음(±8°, 조금 작게) */
  const quad = (o, u, v, w, hh, e) => { const rot = w === 1 && hh === 1 && !o.kind && o.r > .4 && o.r < .62 ? (o.q - .5) * .3 : 0, mx = u + w / 2, my = v + hh / 2, sc = rot ? .9 : 1, c = Math.cos(rot), sn = Math.sin(rot);
    return [[u + e, v + e], [u + w - e, v + e], [u + w - e, v + hh - e], [u + e, v + hh - e]].map(([a, b], i) => { let dx = (a - mx) * sc, dy = (b - my) * sc; if (rot) { const t = dx * c - dy * sn; dy = dx * sn + dy * c; dx = t; } return iso(o.x + mx + dx + jit(o, i, 0), o.y + my + dy + jit(o, i, 1)); }); };
  const moss = (A, B, n, sd) => { for (let i = 0; i < n; i++) { const u = hsh(sd, i + 3), px = lerp(A[0], B[0], u), py = lerp(A[1], B[1], u), r = 1.6 + hsh(i, sd) * 2.4;
      if (wk && i % 2) continue; x.fillStyle = wk ? 'rgba(70,130,128,.6)' : 'rgba(58,84,38,.85)'; x.beginPath(); x.ellipse(px, py, r * 1.4, r * .7, 0, 0, T); x.fill(); x.fillStyle = wk ? 'rgba(150,220,210,.4)' : 'rgba(128,160,74,.75)'; x.beginPath(); x.ellipse(px - .5, py - .6, r * .8, r * .35, 0, 0, T); x.fill(); } };
  const rubble = (cx, cy, sz, n, sd) => { for (let i = 0; i < n; i++) { const ax = cx + (hsh(sd + i, 9) - .5) * sz, ay = cy + (hsh(9, sd + i) - .5) * sz * .45, r = 1.2 + hsh(i, sd) * 2.4;
      x.fillStyle = 'rgba(10,8,6,.35)'; x.beginPath(); x.ellipse(ax + .6, ay + .8, r, r * .6, 0, 0, T); x.fill(); x.fillStyle = K.t[(i + sd) % K.t.length]; x.beginPath(); x.ellipse(ax, ay, r, r * .6, hsh(i, sd + 1), 0, T); x.fill();
      x.fillStyle = K.hi; x.beginPath(); x.ellipse(ax - r * .3, ay - r * .25, r * .45, r * .2, 0, 0, T); x.fill(); } };
  const face = (Q, col, o) => { poly(Q); x.fillStyle = col; x.fill();
    /* 판마다 밝기 조금씩 */ const v = (o.q * 7.3) % 1; if (v < .35 || v > .7) { x.fillStyle = v < .35 ? `rgba(0,0,0,${.05 + v * .12})` : `rgba(255,248,236,${(v - .7) * .3})`; x.fill(); }
    x.lineWidth = .9; x.strokeStyle = K.hi; x.beginPath(); x.moveTo(Q[3][0], Q[3][1]); x.lineTo(Q[0][0], Q[0][1]); x.lineTo(Q[1][0], Q[1][1]); x.stroke();
    x.strokeStyle = K.lo; x.beginPath(); x.moveTo(Q[1][0], Q[1][1]); x.lineTo(Q[2][0], Q[2][1]); x.lineTo(Q[3][0], Q[3][1]); x.stroke(); };
  for (const o of plSlabs(g)) { const col = K.t[Math.floor(o.q * K.t.length)], e = .022;
    if (o.kind === 1) { for (let i = 0; i < 4; i++) { const u = (i % 2) * .5, v = (i >> 1) * .5, oo = { x: o.x, y: o.y, q: hsh(o.x * 7 + i, o.y * 3 + i) }, Q = quad({ x: o.x + u, y: o.y + v }, 0, 0, .5, .5, e); face(Q, K.t[Math.floor(oo.q * K.t.length)], oo); } continue; }
    const Q = quad(o, 0, 0, o.w, o.h, e), cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2, sz = Math.hypot(Q[1][0] - Q[3][0], Q[1][1] - Q[3][1]) * .5;
    if (o.kind === 2) { /* 빠진 판: 흙 구덩이(위 두 변 그늘) + 부스러기 + 풀/수정 */
      poly(Q); x.fillStyle = wk ? '#2c323c' : '#4a3a2c'; x.fill(); x.save(); poly(Q); x.clip(); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 7; x.beginPath(); x.moveTo(Q[3][0], Q[3][1]); x.lineTo(Q[0][0], Q[0][1]); x.lineTo(Q[1][0], Q[1][1]); x.stroke();
      x.fillStyle = wk ? 'rgba(120,140,160,.18)' : 'rgba(150,120,90,.25)'; x.beginPath(); x.ellipse(cx + 3, cy + 2, sz * .55, sz * .22, 0, 0, T); x.fill(); x.restore();
      x.strokeStyle = K.lo; x.lineWidth = 1; poly(Q); x.stroke(); rubble(cx, cy + 1, sz * .9, 5, o.x * 3 + o.y);
      if (!wk) { x.strokeStyle = '#6a8a3a'; x.lineWidth = 1.2; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { const bx = cx - sz * .3 + i * 2.4; x.beginPath(); x.moveTo(bx, cy + 3); x.quadraticCurveTo(bx + (i - 2) * 1.2, cy - 3, bx + (i - 2) * 2.2, cy - 7 - (i % 2) * 3); x.stroke(); } }
      else { for (let i = 0; i < 3; i++) { const ax = cx + (i - 1) * 5, ay = cy + 2 - (i % 2) * 2; x.fillStyle = i % 2 ? '#5fd8c8' : '#2a8a86'; x.beginPath(); x.moveTo(ax - 2, ay); x.lineTo(ax, ay - 7 - i); x.lineTo(ax + 2, ay); x.closePath(); x.fill(); } }
      continue; }
    face(Q, col, o);
    if (o.kind === 3) { /* 깨진 판: 들쭉날쭉 금 + 한쪽이 내려앉아 어두움 */ const a0 = .25 + o.r * .5, P0 = [lerp(Q[0][0], Q[1][0], a0), lerp(Q[0][1], Q[1][1], a0)], P1 = [lerp(Q[3][0], Q[2][0], 1 - a0 * .8), lerp(Q[3][1], Q[2][1], 1 - a0 * .8)], C = [P0];
      for (let i = 1; i < 4; i++) C.push([lerp(P0[0], P1[0], i / 4) + (hsh(o.x + i, o.y) - .5) * sz * .35, lerp(P0[1], P1[1], i / 4) + (hsh(o.y, o.x + i) - .5) * sz * .18]); C.push(P1);
      poly([...C, Q[2], Q[1]]); x.fillStyle = 'rgba(20,12,6,.16)'; x.fill();
      x.beginPath(); C.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.strokeStyle = K.seam; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = K.hi; x.lineWidth = .7; x.save(); x.translate(-.9, -.6); x.stroke(); x.restore();
      rubble(C[2][0], C[2][1] + 2, 8, 2, o.x + o.y * 5); }
    else if (o.r > .86) { /* 가는 금 */ let px = lerp(Q[0][0], Q[1][0], .3 + o.q * .4), py = lerp(Q[0][1], Q[1][1], .3 + o.q * .4); x.beginPath(); x.moveTo(px, py);
      for (let j = 1; j <= 4; j++) { px = lerp(px, cx + (hsh(o.x + j, o.y) - .5) * sz, .55) + (j === 4 ? (Q[2][0] - cx) * .5 : 0); py = lerp(py, cy + (hsh(o.y + j, o.x) - .5) * sz * .5, .55) + (j === 4 ? (Q[2][1] - cy) * .5 : 0); x.lineTo(px, py); }
      if (wk && o.r > .94) { x.strokeStyle = 'rgba(90,240,215,.5)'; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = '#d8fff6'; x.lineWidth = .9; x.stroke(); }
      else { x.strokeStyle = 'rgba(16,10,6,.42)'; x.lineWidth = 1; x.stroke(); } }
    /* 줄눈 이끼: 판 아래쪽 변을 따라 */
    if (o.r < .2) moss(Q[3], Q[2], 3 + Math.floor(o.q * 4), o.x * 7 + o.y);
    else if (o.r < .27) moss(Q[0], Q[3], 3, o.x + o.y * 7);
    else if (o.r < .33) rubble(cx + sz * .2, cy, sz * .6, 3, o.x * 5 + o.y * 2); }
  /* 돌결: 있는 바위 그림을 겹쳐 판에 결을 줌 */
  { const rp = rockPat(); if (rp) { x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .3; x.fillStyle = rp; x.fill(g.top); x.restore(); } }
  /* 큰 빛·그늘 얼룩(한 번만 굽힘) */
  x.save(); x.globalCompositeOperation = 'soft-light';
  for (const [xx, yy, , own] of g.cells) { if (!own) continue; const h = hsh(xx + 41, yy + 17); if (h > .05) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 40 + hsh(xx + 3, yy + 8) * 60, lt = hsh(yy + 2, xx + 9) > .5;
    const gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? (wk ? '#bff8ff' : '#ffe0b0') : '#000000'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .5; x.fillStyle = gg; x.save(); x.translate(sx, cy); x.scale(1, .5); x.translate(-sx, -cy); x.beginPath(); x.arc(sx, cy, r, 0, T); x.fill(); x.restore(); }
  x.restore();
  /* 가장자리 안쪽 그늘(바닥이 벽 밑에 깔린 듯) */
  x.save(); x.strokeStyle = 'rgba(8,6,10,.32)'; x.lineWidth = 16; x.stroke(g.top); x.strokeStyle = 'rgba(8,6,10,.25)'; x.lineWidth = 6; x.stroke(g.top); x.restore(); }
/* 7장 바닥 결: 이끼 덩이 · 드러난 돌판 · 옥 줄기 */
function plCh7(g) { const own = g.cells.filter(e => e[3]);
  x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .22; x.fillStyle = '#808080'; x.fill(g.top); x.restore(); /* 형광 끼 빼기 */
  for (const [xx, yy] of own) { const h = hsh(xx + 19, yy + 23); if (h > .16) continue; const [sx, sy] = iso(xx, yy), cx = sx + (hsh(xx, yy + 4) - .5) * 20, cy = sy + TH / 2 + (hsh(xx + 4, yy) - .5) * 8, q = hsh(xx + 2, yy + 31);
    if (h < .05) { /* 드러난 돌판(평평한 여러모 돌) */ const n = 6, R = 12 + q * 14, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + q * 3, rr2 = R * (.75 + hsh(xx + i, yy + i * 3) * .4); pts.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * .5]); }
      const path = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
      x.save(); x.translate(1.5, 2.5); path(); x.fillStyle = 'rgba(14,34,30,.42)'; x.fill(); x.restore();
      path(); const gg = x.createLinearGradient(cx - R, cy - R * .5, cx + R, cy + R * .5); gg.addColorStop(0, '#a9b5ae'); gg.addColorStop(1, '#78887f'); x.fillStyle = gg; x.fill(); x.strokeStyle = 'rgba(40,56,50,.7)'; x.lineWidth = 1; x.stroke();
      x.strokeStyle = 'rgba(236,244,236,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(pts[3][0], pts[3][1]); x.lineTo(pts[4][0], pts[4][1]); x.lineTo(pts[5][0], pts[5][1]); x.stroke();
      if (q > .5) { x.strokeStyle = 'rgba(40,56,50,.6)'; x.lineWidth = .9; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); x.lineTo(cx + 2, cy); x.lineTo(pts[2][0], pts[2][1]); x.stroke(); }
      x.fillStyle = 'rgba(70,104,58,.85)'; for (let i = 0; i < 4; i++) { const p = pts[(i * 2) % n]; x.beginPath(); x.ellipse(p[0], p[1], 3 + q * 2, 1.6 + q, 0, 0, TAU); x.fill(); } }
    else if (h < .11) { /* 이끼 덩이: 어두운 바탕 + 밝은 윗면 알갱이 */ const n = 5 + Math.floor(q * 4); for (let i = 0; i < n; i++) { const a = i * 2.39 + q * 7, d = 2 + i * 1.8, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * .5, r = 3.4 + hsh(i, xx + yy) * 3;
        x.fillStyle = 'rgba(30,52,30,.75)'; x.beginPath(); x.ellipse(px + .6, py + 1, r, r * .55, 0, 0, TAU); x.fill(); x.fillStyle = i % 2 ? '#56794a' : '#4a6e46'; x.beginPath(); x.ellipse(px, py, r * .9, r * .48, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(160,190,120,.6)'; x.beginPath(); x.ellipse(px - r * .25, py - r * .14, r * .35, r * .15, 0, 0, TAU); x.fill(); } }
    else { /* 옥 줄기: 땅에 드러난 가는 옥빛 결 + 작은 조각 */ let px = cx - 18, py = cy - 4, a = q * 1.2 - .6; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { a += (hsh(xx + k, yy + 7) - .5) * 1.1; px += Math.cos(a) * 7; py += Math.sin(a) * 3.5 + 1; x.lineTo(px, py); }
      x.strokeStyle = 'rgba(20,70,60,.5)'; x.lineWidth = 3.2; x.stroke(); x.strokeStyle = '#7fcfb4'; x.lineWidth = 1.5; x.stroke(); x.strokeStyle = 'rgba(230,255,244,.8)'; x.lineWidth = .6; x.stroke();
      x.fillStyle = '#9fe0c8'; x.beginPath(); x.moveTo(px, py - 4); x.lineTo(px + 2.4, py); x.lineTo(px, py + 1.6); x.lineTo(px - 2.4, py); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(px - .6, py - 2.6, 1.2, 1.6); } } }
/* 7장: 덜 진한 옥·이끼 빛깔(4zo-look CHG를 고쳐 씀) */
Object.assign(CHG[7], { col: '#4f8e7a', ca: .4, ov: .32, lt: '#f2ecc4', dk: '#163a36', la: .45 });
{ const f = chGroundGrade; chGroundGrade = function (Wd, s, g) { const md = plMode(); if (md) { plFloor(g, s, md); return; }
    const c = curCh(); if (c === 7) { const gp = groundPat(Wd); if (gp) { x.save(); x.globalAlpha = .38; x.fillStyle = gp; x.fill(g.top); x.restore(); } }
    const r = f.apply(this, arguments); if (c === 7) plCh7(g); return r; }; }
/* 7장 땅 그림: ground 8번 칸(흙·자갈) — 1장 풀 그림과 다르게 */
{ const f = groundPat; groundPat = function (Wd) { const c0 = Wd.ch >= 4 && CHX[Wd.ch] ? (CHX[Wd.ch].src || Wd.ch) : Wd.ch; if (c0 !== 7) return f.apply(this, arguments); const im = IM.ground; if (!im) return null; if (GPAT[7]) return GPAT[7];
    const S = 320, c = document.createElement('canvas'); c.width = c.height = S * 2; const g2 = c.getContext('2d');
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g2.save(); g2.translate(a ? S * 2 : 0, b ? S * 2 : 0); g2.scale(a ? -1 : 1, b ? -1 : 1); g2.drawImage(im, 3 * S, S, S, S, 0, 0, S, S); g2.restore(); }
    const p = x.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(.5, .25).rotate(45)); return GPAT[7] = p; }; }
/* 굴 섬: 풀 테두리 → 돌 테두리, 낭떠러지 어둡게(캐시를 새로 구울 때 한 번) */
{ const f = islandTop; islandTop = function (Wd, s, g, T) { const had = g.tc, c = f.apply(this, arguments), md = plMode(); if (!md || c === had || !c || !g.tw) return c;
    const K = PLX[md], S = c.width / g.tw, gx = c.getContext('2d'); gx.save(); gx.setTransform(S, 0, 0, S, -g.tox * S, -g.toy * S);
    if (s.kind === 'rock') { const ox = x; x = gx; x.save(); x.clip(g.top); plFloor(g, s, md); x.restore(); x = ox; } /* 작은 바위섬은 chGroundGrade를 안 거침 */
    gx.globalCompositeOperation = 'multiply'; gx.fillStyle = K.cliff; gx.fill(g.cliff); gx.globalCompositeOperation = 'source-over';
    gx.fillStyle = K.lip; gx.fill(g.lip); gx.strokeStyle = K.edge; gx.lineWidth = 2.2; gx.stroke(g.edge); gx.strokeStyle = K.hi; gx.lineWidth = 1; gx.save(); gx.translate(0, -1.5); gx.stroke(g.edge); gx.restore(); gx.restore(); return c; }; }
/* ---- 굴 가장자리 화로·수정 ---- */
function plProps() { const Wd = G.Wd, md = plMode(); if (!md) return null; if (Wd.plP && Wd.plP.md === md) return Wd.plP.L; const L = [], ends = [];
  for (const b of Wd.bridges || []) for (const i of b.ends || []) ends.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]);
  for (const s of Wd.masses || Wd.islands) { if (s.kind === 'rock' || !s.poly) continue; let acc = 99, n = 0; const P = s.poly;
    for (let i = 0; i < P.length && n < 10; i++) { const a = P[i], b = P[(i + 1) % P.length]; acc += hyp(b[0] - a[0], b[1] - a[1]); if (acc < 3.4) continue;
      const dx = s.cx - a[0], dy = s.cy - a[1], l = hyp(dx, dy) || 1, px = a[0] + dx / l * 1.05, py = a[1] + dy / l * 1.05;
      if (!walk(Wd, px, py) || ends.some(e => hyp(e[0] - px, e[1] - py) < 2.2)) continue; acc = 0; n++;
      const h = hsh(Math.floor(px * 7), Math.floor(py * 7)); L.push({ k: 'plp', x: px, y: py, kind: md === 'wk' ? (h < .22 ? 'fire' : 'crys') : (h < .2 ? 'crys' : 'fire'), sd: h * 100, md }); } }
  Wd.plP = { md, L }; return L; }
function plFire(o, sx, sy, t) { const wk = o.md === 'wk', f = .85 + Math.sin(t * 13 + o.sd) * .08 + Math.sin(t * 21 + o.sd * 2) * .06;
  shadow(sx, sy, 14);
  /* 돌기둥: 왼쪽 밝게, 오른쪽 어둡게 */
  const g = x.createLinearGradient(sx - 9, 0, sx + 9, 0); g.addColorStop(0, '#9a8e80'); g.addColorStop(.5, '#6e645a'); g.addColorStop(1, '#3e3730'); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx - 9, sy); x.lineTo(sx - 6.5, sy - 24); x.lineTo(sx + 6.5, sy - 24); x.lineTo(sx + 9, sy); x.ellipse(sx, sy, 9, 4, 0, 0, Math.PI); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(20,14,10,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(sx - 7.6, sy - 12); x.lineTo(sx + 7.6, sy - 12); x.stroke();
  /* 쇠 그릇 */ x.fillStyle = '#2e2622'; x.beginPath(); x.ellipse(sx, sy - 26, 12, 5, 0, 0, TAU); x.fill(); x.fillStyle = '#4a3c32'; x.beginPath(); x.ellipse(sx, sy - 27, 11, 4.2, 0, 0, TAU); x.fill();
  x.fillStyle = wk ? '#2a6a66' : '#7a2a10'; x.beginPath(); x.ellipse(sx, sy - 27, 8.5, 3, 0, 0, TAU); x.fill();
  /* 불꽃: 바깥·가운데·속 세 겹 */
  x.save(); x.globalCompositeOperation = 'lighter'; const A = lightW(sx, sy - 40, 30, .9);
  const C = wk ? ['rgba(60,200,190,', 'rgba(140,250,230,', 'rgba(230,255,250,'] : ['rgba(230,90,20,', 'rgba(255,170,50,', 'rgba(255,240,190,'];
  [[9, 20, 0], [6, 14, 1], [3, 8, 2]].forEach(([w, h, i]) => { x.fillStyle = C[i] + (A * (.75 - i * .1)) + ')'; for (let k = -1; k <= 1; k++) { const hh = h * f * (k ? .7 : 1) * (1 + Math.sin(t * 9 + k * 2 + o.sd) * .12), ox = k * w * .5 + Math.sin(t * 7 + k + o.sd) * 1.2;
      x.beginPath(); x.moveTo(sx + ox - w * .45, sy - 27); x.quadraticCurveTo(sx + ox - w * .5, sy - 27 - hh * .55, sx + ox + Math.sin(t * 5 + k) * 2, sy - 27 - hh); x.quadraticCurveTo(sx + ox + w * .5, sy - 27 - hh * .55, sx + ox + w * .45, sy - 27); x.closePath(); x.fill(); } });
  x.restore();
  if (Math.random() < .05 && G.parts.length < 300) G.parts.push({ k: 'spark', x: o.x + rnd(-.1, .1), y: o.y + rnd(-.1, .1), z: 34, vx: rnd(-.4, .4), vy: rnd(-.4, .4), vz: rnd(40, 90), t: 0, life: rnd(.6, 1.1), c: wk ? '#c8fff4' : '#ffc070', s: 1.6 }); }
function plCrys(o, sx, sy, t) { const wk = o.md === 'wk', pu = .8 + Math.sin(t * 1.8 + o.sd) * .2, base = wk ? ['#2a8a86', '#5fd8c8', '#d8fff6'] : ['#7a4a2a', '#e0a050', '#fff0c8'];
  shadow(sx, sy, 15);
  { x.save(); x.globalCompositeOperation = 'lighter'; const A = lightW(sx, sy - 18, 34, .35 * pu), gl = x.createRadialGradient(sx, sy - 16, 2, sx, sy - 16, 30); gl.addColorStop(0, wk ? `rgba(120,250,230,${A})` : `rgba(255,190,100,${A})`); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.beginPath(); x.arc(sx, sy - 16, 30, 0, TAU); x.fill(); x.restore(); }
  const S = [[-8, 2, 16, 5, -.35], [7, 3, 13, 4.5, .3], [0, 0, 30, 6.5, -.05], [-3, 4, 11, 4, -.6]];
  for (const [ox, oy, h, w, tl] of S) { const bx = sx + ox, by = sy + oy, tx = bx + Math.sin(tl) * h, ty = by - Math.cos(tl) * h, nx = Math.cos(tl) * w, ny = Math.sin(tl) * w;
    /* 왼쪽 면(밝음) · 오른쪽 면(어두움) · 가운데 날 */
    x.fillStyle = base[1]; x.beginPath(); x.moveTo(bx - nx, by - ny); x.lineTo(tx - nx * .35, ty - ny * .35 + 3); x.lineTo(tx, ty); x.lineTo(bx, by + 1.5); x.closePath(); x.fill();
    x.fillStyle = base[0]; x.beginPath(); x.moveTo(bx + nx, by + ny); x.lineTo(tx + nx * .35, ty + ny * .35 + 3); x.lineTo(tx, ty); x.lineTo(bx, by + 1.5); x.closePath(); x.fill();
    x.strokeStyle = base[2]; x.lineWidth = 1; x.globalAlpha = .55 + pu * .4; x.beginPath(); x.moveTo(bx, by + 1); x.lineTo(tx, ty); x.stroke(); x.globalAlpha = 1;
    x.strokeStyle = 'rgba(10,20,24,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(bx + nx, by + ny); x.lineTo(tx + nx * .35, ty + ny * .35 + 3); x.lineTo(tx, ty); x.stroke(); }
  if (Math.random() < .03 && G.parts.length < 300) G.parts.push({ k: 'puff', x: o.x + rnd(-.2, .2), y: o.y + rnd(-.2, .2), z: rnd(10, 30), vx: 0, vy: 0, vz: rnd(10, 30), t: 0, life: rnd(.8, 1.4), c: base[2], s: rnd(1, 1.8) }); }
{ const f = funSort; funSort = function (L, vis) { f.apply(this, arguments); const PL = plProps(); if (PL) for (const o of PL) if (vis(o.x, o.y)) L.push([o.x + o.y, 8, o]); }; }
{ const f = funDraw; funDraw = function (o) { if (o.k !== 'plp') return f.apply(this, arguments); const [sx, sy] = iso(o.x, o.y); if (o.kind === 'fire') plFire(o, sx, sy, G.t); else plCrys(o, sx, sy, G.t); }; }
/* 바닥에 비치는 불빛(땅 그리기 단계) */
{ const f = edgeGround; edgeGround = function () { const PL = plProps(); if (PL) { const V = view(), [l, tp, r, b] = [-V.ox / V.Z - 120, -V.oy / V.Z - 120, (lay.cw - V.ox) / V.Z + 120, (lay.ch - V.oy) / V.Z + 120]; x.save(); x.globalCompositeOperation = 'lighter';
      for (const o of PL) { const [sx, sy] = iso(o.x, o.y); if (sx < l || sx > r || sy < tp || sy > b) continue; const K = PLX[o.md], fire = o.kind === 'fire', fl = fire ? .85 + Math.sin(G.t * 11 + o.sd) * .1 : .8 + Math.sin(G.t * 1.8 + o.sd) * .15, c = fire ? (o.md === 'wk' ? [110, 240, 220] : [255, 150, 60]) : K.light, A = lightW(sx, sy, 110, .45 * fl);
        const gg = x.createRadialGradient(sx, sy, 4, sx, sy, 110); gg.addColorStop(0, `rgba(${c},${A})`); gg.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gg; x.save(); x.translate(sx, sy); x.scale(1, .5); x.beginPath(); x.arc(0, 0, 110, 0, TAU); x.fill(); x.restore(); }
      x.restore(); } return f.apply(this, arguments); }; }
/* ---- 번개 정령: 빛 받는 둥근 몸 + 푸른 테두리 빛 + 꼬리·뿔·궤도 구슬 ---- */
function spBall(cx, cy, r, c0, c1, c2) { const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .08, cx, cy, r * 1.15); g.addColorStop(0, c0); g.addColorStop(.5, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
spBolt = function (sx, y, r, tr, t) { const [ax, ay] = iso(SP.x, SP.y), [bx, by] = iso(SP.x - SP.vx * .25, SP.y - SP.vy * .25); let ux = bx - ax, uy = by - ay; if (hyp(ux, uy) < 2) { ux = -Math.cos(t * 1.6) * 8; uy = 5; } const ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul; const px = -uy, py = ux;
  const fl = Math.floor(t * 14), on = k => hsh(fl, k) > .35;
  /* 궤도 구슬(뒤쪽 것 먼저) */
  const M = []; if (tr >= 2) { const n = tr >= 4 ? 3 : 2; for (let i = 0; i < n; i++) { const a = t * 3.4 + i * TAU / n; M.push([sx + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * .55 - r * .1, Math.sin(a)]); } }
  const orb = m => spBall(m[0], m[1], r * .2, '#fffdf0', '#ffd860', '#b87010');
  for (const m of M) if (m[2] < 0) orb(m);
  /* 꼬리: 뒤로 갈수록 작아지는 빛덩이 셋 */
  for (let i = 3; i >= 1; i--) { const d = r * (.5 + i * .55), wob = Math.sin(t * 7 - i * 1.3) * r * .28, cx = sx + ux * d + px * wob, cy = y + uy * d + py * wob, rr2 = r * (.6 - i * .12);
    x.globalAlpha = .5 + (3 - i) * .15; spBall(cx, cy, rr2, '#fff6d0', '#f0c040', 'rgba(170,100,20,.2)'); } x.globalAlpha = 1;
  /* 뿔: 끝으로 갈수록 가늘고 밝은 번개 뿔(그늘 쪽 어둡게) */
  const nh = tr >= 4 ? 5 : tr >= 3 ? 3 : 2, sp = tr >= 4 ? .42 : .62;
  for (let i = 0; i < nh; i++) { const a = -Math.PI / 2 + (i - (nh - 1) / 2) * sp - ux * .15, L = r * (1.45 + tr * .12 + (i === (nh - 1) / 2 ? .3 : 0)) * (1 + Math.sin(t * 9 + i) * .05), b0 = a - .2, b1 = a + .2;
    const X0 = sx + Math.cos(b0) * r * .8, Y0 = y + Math.sin(b0) * r * .8, X1 = sx + Math.cos(b1) * r * .8, Y1 = y + Math.sin(b1) * r * .8, TX = sx + Math.cos(a) * L, TY = y + Math.sin(a) * L, MX = sx + Math.cos(a + .1) * L * .62, MY = y + Math.sin(a + .1) * L * .62;
    const g = x.createLinearGradient(sx, y, TX, TY); g.addColorStop(0, '#b06a10'); g.addColorStop(.55, '#f2c03a'); g.addColorStop(1, '#fff8d8'); x.fillStyle = g;
    x.beginPath(); x.moveTo(X0, Y0); x.lineTo(MX - 1.5, MY); x.lineTo(TX, TY); x.lineTo(MX + 2.5, MY + 1); x.lineTo(X1, Y1); x.closePath(); x.fill(); x.strokeStyle = 'rgba(170,230,255,.8)'; x.lineWidth = .9; x.beginPath(); x.moveTo(MX + 2.5, MY + 1); x.lineTo(TX, TY); x.stroke(); }
  /* 몸: 왼쪽 위에서 빛을 받는 둥근 몸, 아래쪽 그늘, 땅 반사, 속에서 뛰는 빛 */
  spBall(sx, y, r, '#fffdf2', '#f6cc48', '#a65e0c');
  x.save(); x.beginPath(); x.arc(sx, y, r, 0, TAU); x.clip();
  { const g = x.createRadialGradient(sx + r * .45, y + r * .6, r * .1, sx + r * .45, y + r * .6, r * 1.1); g.addColorStop(0, 'rgba(80,36,0,.38)'); g.addColorStop(1, 'rgba(80,36,0,0)'); x.fillStyle = g; x.fillRect(sx - r, y - r, r * 2, r * 2); }
  x.fillStyle = 'rgba(255,220,160,.22)'; x.beginPath(); x.ellipse(sx, y + r * 1.05, r * .8, r * .32, 0, 0, TAU); x.fill(); /* 땅에서 올라온 반사 */
  { const hb = .55 + Math.sin(t * 6) * .25, g = x.createRadialGradient(sx, y + r * .05, 0, sx, y + r * .05, r * .55); g.addColorStop(0, `rgba(255,255,240,${.45 * hb})`); g.addColorStop(1, 'rgba(255,255,240,0)'); x.fillStyle = g; x.fillRect(sx - r, y - r, r * 2, r * 2); }
  x.restore();
  /* 테두리 빛(오른쪽 위 푸른빛) + 반짝 점 */
  x.strokeStyle = 'rgba(190,240,255,.95)'; x.lineWidth = Math.max(1.2, r * .12); x.lineCap = 'round'; x.beginPath(); x.arc(sx, y, r * .93, -1.35, .35); x.stroke();
  x.strokeStyle = 'rgba(110,190,255,.4)'; x.lineWidth = 1; x.beginPath(); x.arc(sx, y, r * 1.03, 0, TAU); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.ellipse(sx - r * .4, y - r * .46, r * .2, r * .11, -.6, 0, TAU); x.fill();
  spEyes(sx - ux * r * .12, y + r * .04, r, '#4a2a04');
  /* 짧게 튀는 번개: 뿔 끝 → 구슬·옆으로(깜박이며) */
  x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(220,245,255,${lightW(sx, y, r * 3, .85)})`; x.lineWidth = 1.1; x.lineJoin = 'miter';
  const arc = (X0, Y0, X1, Y1, k) => { x.beginPath(); x.moveTo(X0, Y0); for (let j = 1; j < 4; j++) { const u = j / 4; x.lineTo(lerp(X0, X1, u) + (hsh(fl + j, k) - .5) * r * .5, lerp(Y0, Y1, u) + (hsh(k, fl + j) - .5) * r * .5); } x.lineTo(X1, Y1); x.stroke(); };
  for (const [i, m] of M.entries()) if (on(i + 3)) arc(sx + (m[0] - sx) * .45, y + (m[1] - y) * .45, m[0], m[1], i + 5);
  for (let i = 0; i < tr; i++) if (on(i + 11)) { const a = hsh(fl, i + 20) * TAU; arc(sx + Math.cos(a) * r, y + Math.sin(a) * r, sx + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.4, i + 30); }
  x.restore();
  for (const m of M) if (m[2] >= 0) orb(m);
  /* 20단계: 머리 위 기울어진 빛 고리 */
  if (tr >= 4) { x.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = t * 1.6 + i * TAU / 10, a2 = a + .38, front = Math.sin(a + .2) > 0; x.strokeStyle = front ? 'rgba(255,246,200,.95)' : 'rgba(255,220,120,.45)'; x.beginPath(); x.ellipse(sx, y - r * 1.7, r * 1.05, r * .3, 0, a, a2); x.stroke(); } } };
/* 정령 뒤 빛: 번개 정령은 작고 옅게(해처럼 보이던 큰 노란 빛 줄임) */
{ const f = spGlow; spGlow = function (sx, y, r, c, a) { if (c === SPB.bolt.c) return f.call(this, sx, y, r * .62, 'rgba(255,236,170,.9)', a * .5); return f.apply(this, arguments); }; }
/* 정령 둘레 알갱이(모든 갈래) */
{ const f = spDraw; spDraw = function (P) { f.apply(this, arguments); if (!spOn(P) || P.dead || !G.parts || G.parts.length > 320) return; const S = spOf(P), tr = spTier(S); if (!tr || Math.random() > .1 + tr * .06) return;
    const br = S.br, z = 64 + tr * 3 + Math.sin(G.t * 3) * 4 - 6, c = br === 'bolt' ? pick(['#fff4b0', '#bfeaff', '#ffd860']) : br === 'gust' ? pick(['#dff6ff', '#9fe4ff']) : pick(['#ffffff', '#e8e0ff']);
    G.parts.push(br === 'bolt' ? { k: 'spark', x: SP.x + rnd(-.15, .15), y: SP.y + rnd(-.15, .15), z, vx: rnd(-1.4, 1.4), vy: rnd(-1.4, 1.4), vz: rnd(-30, 40), t: 0, life: rnd(.25, .5), c, s: 1.3 }
      : { k: 'puff', x: SP.x + rnd(-.2, .2), y: SP.y + rnd(-.2, .2), z, vx: -SP.vx * .2 + rnd(-.2, .2), vy: -SP.vy * .2 + rnd(-.2, .2), vz: rnd(-10, 10), t: 0, life: rnd(.4, .8), c, s: rnd(1.2, 2.2) }); }; }

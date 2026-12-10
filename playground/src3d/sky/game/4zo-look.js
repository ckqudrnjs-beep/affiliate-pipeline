/* ---------- 3단계 분위기·그림 (12/7 평가 '6~7장 색이 탁하다, 7장은 바랬다, 바닥 대비가 약하다', '시든 땅이 회색 얼룩뿐', '장 보스 등장 카드') ----------
   1) 4~7장 섬 바닥 색 보정: 섬 윗면 그림(islandTop 캐시)에 한 번만 굽는다. 'color'로 장마다 깨끗한 빛깔 + 자기 자신을 overlay로 겹쳐 대비 + 햇빛·그늘 얼룩.
   2) 시든 땅(밑것 둥지) 무늬: 장마다 다른 그림(갈라진 흙·녹 얼룩·소금 딱지·이끼·그을린 돌·깨진 돌판·서리)을 무리마다 한 번 그려 두고 매 프레임 붙이기만.
   3) 장 보스 등장 카드: 얼굴·이름·별명·한 줄 대사, 2초, 누르면 넘김, 한 판(세션)에 보스마다 한 번. */
/* 장별 바닥 보정: col = 'color' 섞기 빛깔, ca = 세기, ov = 대비(overlay 겹침 세기), lt/dk = 햇빛·그늘 얼룩 빛깔, la = 얼룩 세기 */
const CHG = {
  4: { col: '#239a62', ca: .34, ov: .36, lt: '#ffe890', dk: '#062a22', la: .55, mul: null },             /* 거꾸로 숲: 푸른 기 도는 짙은 에메랄드 + 노란 햇빛 조각(1장 연두 들판과 다르게) */
  5: { col: '#3f7cd0', ca: .4, ov: .4, lt: '#e8f4ff', dk: '#102a52', la: .5, mul: null },              /* 번개 둥지: 비 갠 청록·푸른 들 */
  6: { col: '#d88a40', ca: .5, ov: .4, lt: '#fff0c8', dk: '#5a2e10', la: .45, mul: null },              /* 옛 도읍: 햇볕 든 황토·사암 */
  7: { col: '#22b3a0', ca: .52, ov: .4, lt: '#fff6c8', dk: '#0a3e5e', la: .5, mul: null }    /* 첫바람 언덕: 맑은 옥빛 풀 + 푸른 그늘. r16 '7장 바닥이 탁한 회녹색·소용돌이 무늬' → 회색 곱하기 뺌, 땅 그림은 풀 그림으로(5-draw groundPat) */
};
function chGroundGrade(Wd, s, g) { const c = curCh(), K = CHG[c], C = CHX[Wd.ch]; if (!K || !C) return; const boss = s.kind === C.hkind;
  const own = g.cells.filter(e => e[3]);
  /* 장 빛깔(밝기는 그대로 두고 색만 바꿈 → 회색 끼가 사라짐) */
  if (K.mul) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = K.mul[1]; x.fillStyle = K.mul[0]; x.fill(g.top); x.restore(); }
  x.save(); x.globalCompositeOperation = 'color'; x.globalAlpha = K.ca; x.fillStyle = K.col; x.fill(g.top); x.restore();
  /* 햇빛·그늘 큰 얼룩(soft-light): 바닥에 밝고 어두운 덩어리가 생겨 대비가 커짐 */
  x.save(); x.globalCompositeOperation = 'soft-light';
  for (const [xx, yy] of own) { const h = hsh(xx + 41, yy + 17); if (h > .06) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 40 + hsh(xx + 3, yy + 8) * 70, lt = hsh(yy + 2, xx + 9) > .42;
    const gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? K.lt : K.dk); gg.addColorStop(1, (lt ? K.lt : K.dk) + '00'); x.globalAlpha = K.la; x.fillStyle = gg;
    x.save(); x.translate(sx, cy); x.scale(1, .5); x.translate(-sx, -cy); x.beginPath(); x.arc(sx, cy, r, 0, TAU); x.fill(); x.restore(); }
  x.restore();
  /* 대비: 지금까지 그린 윗면을 자기 자신 위에 overlay로 한 번 더(어두운 곳은 더 어둡게, 밝은 곳은 더 밝게) */
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'overlay'; x.globalAlpha = K.ov * (boss ? 1.15 : 1); x.drawImage(x.canvas, 0, 0); x.restore();
  if (boss) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .18; x.fillStyle = K.dk; x.fill(g.top); x.restore(); }
  /* 장마다 바닥 장식(캐시라 한 번만 그림) */
  for (const [xx, yy] of own) { const h = hsh(xx + 7, yy + 3); if (h > (c === 6 ? .13 : .09)) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 6 + hsh(xx, yy + 6) * 10, q = hsh(xx + 5, yy + 11);
    if (c === 4) { if (h < .05) { /* 이끼 방석 */ x.fillStyle = 'rgba(20,70,28,.55)'; x.beginPath(); x.ellipse(sx, cy + 1.5, r + 2, (r + 2) * .5, 0, 0, TAU); x.fill(); x.fillStyle = '#4fb040'; x.beginPath(); x.ellipse(sx, cy, r, r * .48, 0, 0, TAU); x.fill(); x.fillStyle = '#8be060'; x.beginPath(); x.ellipse(sx - r * .25, cy - r * .12, r * .5, r * .2, 0, 0, TAU); x.fill(); }
      else { /* 떨어진 붉은 잎 */ for (let i = 0; i < 4; i++) { const a = q * 9 + i * 1.7, px = sx + Math.cos(a) * (6 + i * 4), py = cy + Math.sin(a) * (3 + i * 2); x.fillStyle = ['#e0702a', '#c8402a', '#f0b030', '#a8c838'][i]; x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 3.4, 1.6, 0, 0, TAU); x.fill(); x.restore(); } } }
    else if (c === 5) { if (h < .045) { /* 빗물 웅덩이(하늘이 비침) */ x.fillStyle = 'rgba(20,50,90,.45)'; x.beginPath(); x.ellipse(sx, cy, r * 1.4, r * .62, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,232,255,.75)'; x.beginPath(); x.ellipse(sx - r * .3, cy - r * .12, r * .7, r * .16, 0, 0, TAU); x.fill(); }
      else { /* 젖은 판돌 */ x.fillStyle = 'rgba(16,30,60,.4)'; x.beginPath(); x.ellipse(sx + 1, cy + 2, r + 1, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = '#7d98b8'; x.beginPath(); x.ellipse(sx, cy, r, r * .46, 0, 0, TAU); x.fill(); x.fillStyle = '#c8dcf0'; x.beginPath(); x.ellipse(sx - r * .3, cy - r * .15, r * .45, r * .12, 0, 0, TAU); x.fill(); } }
    else if (c === 6) { if (h > .075) continue; /* 깨진 돌판: 크기·기울기 제각각, 금은 가끔 */ const w = 22 + q * 18, hh = w * (.42 + hsh(yy, xx + 4) * .12), rot = (hsh(xx + 9, yy) - .5) * .5; x.save(); x.translate(sx, cy); x.scale(1, .9); x.rotate(rot);
      x.fillStyle = 'rgba(80,40,14,.4)'; rr(-w / 2 + 1.5, -hh / 2 + 2, w, hh, 4); x.fill(); x.fillStyle = h < .035 ? '#f2dcb0' : '#e4c492'; rr(-w / 2, -hh / 2, w, hh, 4); x.fill(); x.strokeStyle = 'rgba(110,64,28,.75)'; x.lineWidth = 1.2; x.stroke();
      if (q > .65) { x.lineWidth = 1; x.beginPath(); x.moveTo(-w * .2, -hh / 2); x.lineTo(-w * .08, -hh * .1); x.lineTo(-w * .18, hh * .2); x.lineTo(-w * .05, hh / 2); x.stroke(); } x.restore(); }
    else if (c === 7) { if (h < .05) { /* 흰 풀 무더기 */ x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .28, L = 7 + hsh(xx + i, yy) * 7; x.beginPath(); x.moveTo(sx + (i - 3) * 1.5, cy); x.quadraticCurveTo(sx + (i - 3) * 2, cy - L * .6, sx + (i - 3) * 1.5 + Math.cos(a) * L * .6, cy + Math.sin(a) * L); x.stroke(); }
        x.fillStyle = 'rgba(40,90,140,.3)'; x.beginPath(); x.ellipse(sx, cy + 1, 9, 3, 0, 0, TAU); x.fill(); }
      else { /* 푸른 그늘 진 흰 돌 */ x.fillStyle = 'rgba(40,80,140,.35)'; x.beginPath(); x.ellipse(sx + 2, cy + 2, r, r * .45, 0, 0, TAU); x.fill(); x.fillStyle = '#f4f8fa'; x.beginPath(); x.ellipse(sx, cy, r * .8, r * .4, 0, 0, TAU); x.fill(); x.fillStyle = '#a8c8e0'; x.beginPath(); x.ellipse(sx + r * .15, cy + r * .12, r * .55, r * .18, 0, 0, TAU); x.fill(); } } }
}
/* ---------- 시든 땅 무늬(장마다) ---------- */
/* 1 들꽃 섬 갈라진 흙 · 2 풍차 녹 얼룩 흙 · 3 하늘항 소금 딱지 · 4 거꾸로 숲 이끼·썩은 잎 · 5 번개 둥지 그을린 돌·번개 자국 · 6 옛 도읍 깨진 돌판 · 7 첫바람 언덕 서리 */
const BLD = { 1: ['#a07848', '#5a3a1e', '#d8b888'], 2: ['#a85a2a', '#4a2412', '#d88a48'], 3: ['#f2f4f0', '#8a9aa0', '#ffffff'], 4: ['#3e5a22', '#1a2a10', '#7a9a3a'],
  5: ['#2a2a34', '#0e0e16', '#bfe4ff'], 6: ['#9a6238', '#4a2a16', '#f0d6a8'], 7: ['#dff0ff', '#7aa0c8', '#ffffff'] };
function blDecal(pk, S) { const c = curCh(), lo = OPT.q === 'lo', R = blightR(pk), key = c + ':' + S + ':' + (lo ? 1 : 0); if (pk.bd && pk.bdK === key) return pk.bd;
  const rx = R * TW / 2 * 2.1, ry = rx * .5, W = Math.ceil(rx * 2 * S), H = Math.ceil(ry * 2 * S), cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; const gx = cv2.getContext('2d'), bs = blightShape(pk), [px0, py0] = iso(pk.x, pk.y);
  const ox = x; x = gx; x.setTransform(S, 0, 0, S, (rx - px0) * S, (ry - py0) * S); const P = BLD[c] || BLD[1], sd = Math.round(pk.x * 7 + pk.y * 13), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  /* 바탕 얼룩: 겹친 타원(가장자리 부드럽게) */
  for (const [bx, by, r] of bs.blobs) { const [ax, ay] = iso(bx, by), rr2 = r * TW / 2 * 1.2, gr = x.createRadialGradient(ax, ay, 0, ax, ay, rr2); gr.addColorStop(0, `rgba(${rgb(P[0])},.55)`); gr.addColorStop(.65, `rgba(${rgb(P[0])},.36)`); gr.addColorStop(1, `rgba(${rgb(P[0])},0)`);
    x.fillStyle = gr; x.save(); x.translate(ax, ay); x.scale(1, .5); x.translate(-ax, -ay); x.beginPath(); x.arc(ax, ay, rr2, 0, TAU); x.fill(); x.restore(); }
  const N = lo ? 10 : 26, rnd2 = i => hsh(sd, i + 300), pt = i => { const a = rnd2(i) * TAU, d = Math.sqrt(rnd2(i + 1)) * R * .85; return iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d); };
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (c === 1 || c === 2 || c === 6) { /* 갈라진 흙·돌판: 다각형 금(가운데서 뻗고 가지 침) */
    if (c === 6) for (let i = 0; i < (lo ? 4 : 9); i++) { const [ax, ay] = pt(i * 3 + 50), w = 22 + rnd2(i + 70) * 16, h = w * .5; x.fillStyle = `rgba(${rgb(P[2])},.75)`; x.save(); x.translate(ax, ay); x.rotate((rnd2(i + 80) - .5) * .3); rr(-w / 2, -h / 2, w, h, 3); x.fill(); x.strokeStyle = `rgba(${rgb(P[1])},.7)`; x.lineWidth = 1.2; x.stroke(); x.restore(); }
    if (c === 2) for (let i = 0; i < (lo ? 5 : 12); i++) { const [ax, ay] = pt(i * 3 + 90), r = 4 + rnd2(i + 99) * 9; x.fillStyle = `rgba(${rgb(P[2])},.55)`; x.beginPath(); x.ellipse(ax, ay, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = `rgba(${rgb(P[1])},.35)`; x.beginPath(); x.ellipse(ax + r * .3, ay + r * .1, r * .4, r * .2, 0, 0, TAU); x.fill(); }
    x.strokeStyle = `rgba(${rgb(P[1])},.7)`; for (let k = 0; k < (lo ? 5 : 9); k++) { let a = rnd2(k + 200) * TAU, cx2 = px0, cy2 = py0, L = R * TW * .065; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx2, cy2);
      for (let j = 0; j < 6; j++) { a += (rnd2(k * 9 + j + 210) - .5) * .9; cx2 += Math.cos(a) * L; cy2 += Math.sin(a) * L * .5; x.lineTo(cx2, cy2); if (j === 2 && !lo) { x.moveTo(cx2, cy2); x.lineTo(cx2 + Math.cos(a + 1.2) * L * .8, cy2 + Math.sin(a + 1.2) * L * .4); x.moveTo(cx2, cy2); } } x.stroke(); x.lineWidth = 1; }
    x.strokeStyle = `rgba(${rgb(P[2])},.5)`; x.lineWidth = 1; for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 400); x.beginPath(); x.moveTo(ax - 4, ay); x.lineTo(ax + 3, ay - 1.5); x.stroke(); } }
  else if (c === 3 || c === 7) { /* 소금 딱지·서리: 흰 결정 + 육각 가지 */
    for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 500), r = 2 + rnd2(i + 520) * 5; x.fillStyle = `rgba(${rgb(P[2])},${.6 + rnd2(i + 530) * .35})`; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax, ay - r * .5); x.lineTo(ax + r, ay); x.lineTo(ax, ay + r * .5); x.closePath(); x.fill(); }
    if (c === 3) for (let i = 0; i < (lo ? 5 : 12); i++) { const [ax, ay] = pt(i * 2 + 560), r = 6 + rnd2(i + 570) * 9; x.fillStyle = 'rgba(255,255,255,.7)'; x.strokeStyle = `rgba(${rgb(P[1])},.6)`; x.lineWidth = 1; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd2(i + k), rr3 = r * (.7 + rnd2(i * 7 + k) * .5); k ? x.lineTo(ax + Math.cos(a) * rr3, ay + Math.sin(a) * rr3 * .5) : x.moveTo(ax + Math.cos(a) * rr3, ay + Math.sin(a) * rr3 * .5); } x.closePath(); x.fill(); x.stroke(); }
    x.strokeStyle = `rgba(${rgb(P[1])},.7)`; x.lineWidth = 1.1; if (c === 7) for (let i = 0; i < (lo ? 4 : 10); i++) { const [ax, ay] = pt(i * 2 + 600), L = 6 + rnd2(i + 610) * 8; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd2(i); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L * .5); if (!lo) { const mx = ax + Math.cos(a) * L * .6, my = ay + Math.sin(a) * L * .3; x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + .7) * L * .3, my + Math.sin(a + .7) * L * .15); } } x.stroke(); }
    if (c === 3) { x.strokeStyle = `rgba(${rgb(P[1])},.55)`; x.lineWidth = 1.4; for (let k = 0; k < 5; k++) { const [ax, ay] = pt(k + 700); x.beginPath(); x.ellipse(ax, ay, 10 + k * 3, 5 + k * 1.5, 0, rnd2(k), rnd2(k) + 2.4); x.stroke(); } } }
  else if (c === 4) { /* 이끼·썩은 잎·버섯 */
    for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 800), r = 3 + rnd2(i + 810) * 6; x.fillStyle = i % 3 ? `rgba(${rgb(P[2])},.8)` : 'rgba(120,70,30,.75)'; x.beginPath(); x.ellipse(ax, ay, r, r * .5, rnd2(i), 0, TAU); x.fill(); }
    if (!lo) for (let i = 0; i < 7; i++) { const [ax, ay] = pt(i * 2 + 900); x.fillStyle = '#efe6d0'; x.fillRect(ax - .8, ay - 5, 1.6, 5); x.fillStyle = i % 2 ? '#c84a3a' : '#d8a040'; x.beginPath(); x.ellipse(ax, ay - 5, 3.4, 2, 0, Math.PI, TAU); x.fill(); } }
  else if (c === 5) { /* 그을린 돌 + 번개 자국(가지 친 하늘빛 줄) */
    x.strokeStyle = `rgba(${rgb(P[2])},.85)`; for (let k = 0; k < (lo ? 3 : 6); k++) { let a = rnd2(k + 1000) * TAU, cx2 = px0, cy2 = py0; x.lineWidth = 2; x.beginPath(); x.moveTo(cx2, cy2);
      for (let j = 0; j < 7; j++) { a += (rnd2(k * 11 + j + 1010) - .5) * 1.2; const L = R * TW * .07; cx2 += Math.cos(a) * L; cy2 += Math.sin(a) * L * .5; x.lineTo(cx2, cy2); } x.stroke(); }
    for (let i = 0; i < (lo ? 6 : 14); i++) { const [ax, ay] = pt(i * 2 + 1100), r = 3 + rnd2(i + 1110) * 5; x.fillStyle = 'rgba(70,70,84,.85)'; x.beginPath(); x.ellipse(ax, ay, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(150,170,200,.6)'; x.beginPath(); x.ellipse(ax - r * .3, ay - r * .15, r * .4, r * .14, 0, 0, TAU); x.fill(); } }
  x = ox; pk.bd = cv2; pk.bdK = key; pk.bdX = px0 - rx; pk.bdY = py0 - ry; pk.bdW = rx * 2; pk.bdH = ry * 2; return cv2; }
/* ---------- 장 보스 등장 장면 (12/7 3단계 '장 보스마다 짧은 한마디' → r16 '카드가 보스를 가림, 판 위에 납작한 창') ----------
   보스가 처음 싸움에 들어오면 2.1초 동안 싸움을 멈추고 카메라가 보스 쪽으로 다가간다(4z8-cam.js biCam). 보스는 그 자리에서 포효 동작·번쩍임,
   발밑에서 빛 고리가 퍼진다. 이름·별명·한 줄 대사는 창 없이 세상 위 위쪽(보스 체력 띠 아래)에 글씨로만. 누르면(아무 키·클릭·톡) 바로 넘어간다.
   한 판(창을 새로 열 때까지)에 보스마다 한 번. 두 번째부터는 예전 짧은 등장 띠. */
const BI = {
  fluffking: ['들판의 바람 먹보', '바람은 다 내 거야! 한 줌도 못 줘!', '#ffd166'],
  heron: ['둥지섬의 잿빛 날개', '남은 바람은 모두 내 날개 밑에 있다.', '#ff8a6a'],
  creaker: ['거꾸로 도는 풍차', '삐걱… 날개가 멈춘 동안은 아무도 못 지나간다.', '#ffb070'],
  rustship: ['닻줄을 끊은 배', '이제 아무도 나를 묶지 못해. 항구째 날려 주마!', '#7fb8d8'],
  oldtree: ['거꾸로 자란 천 년', '천 년을 거꾸로 매달려 있었다. 이제 네가 뿌리 밑에 깔릴 차례다.', '#9aff6a'],
  whale: ['번개를 삼킨 고래', '내 둥지에 헤엄쳐 들어왔구나. 번개 맛을 보여 주마.', '#fff27a'],
  gatekeeper: ['마지막 명령을 지키는 자', '아무도 들이지 마라. 그것이 내가 받은 마지막 명령이다.', '#ffb03a'],
  windlord: ['처음 섬을 이은 사람', '섬들이 흩어지지 않게 바람을 가뒀다. 다시 풀게 둘 순 없다.', '#9fe4ff'] };
const BI_SEEN = new Set();
function biTry(m) { const k = m.D.spr, B = BI[k]; if (!m.D.boss || !B || BI_SEEN.has(k)) return false; BI_SEEN.add(k);
  cutIn({ who: 'bi', m, k, title: m.D.n, sub: B[0], line: B[1], col: B[2], dur: 2.1, freeze: 2.1, z0: camZ(), an0: m.an }); if (typeof rsx === 'function') rsx('boss', .85, .7, .35); return true; }
function biSkip(e) { const C = G && G.ci; if (!C || C.who !== 'bi' || PANEL || C.t < .25) return; if (e.type === 'keydown' && (e.repeat || /^(Shift|Control|Alt|Meta)/.test(e.code))) return;
  if (C.t < C.dur - .3) { C.t = C.dur - .3; G.hitstop = 0; } e.preventDefault(); e.stopImmediatePropagation(); }
addEventListener('pointerdown', biSkip, true); addEventListener('keydown', biSkip, true);
/* 등장 장면 매 프레임(cutInTick이 부름, 멈춤 중에도 돈다): 보스 포효 동작 + 카메라 */
function biTick(dt) { const C = G.ci, m = C.m, P = G.P; if (!m || C.done) return; const t = C.t;
  G.shake = Math.max(0, G.shake - dt * 20); /* 멈춤 동안엔 흔들림이 안 줄어들어 2초 내내 떨렸음 */
  for (const q of G.txt) q.t += dt * 1.5; G.txt = G.txt.filter(q => q.t < 1); /* 떠 있는 글씨(무리 알림·피해 숫자)는 멈춤 중에도 사라지게: 보스 위에 남지 않음 */
  if (t >= C.dur - .3 || m.dead) { biEnd(C); return; }
  if (t > .25) { m.an = 'atk'; m.at = ((t - .25) * 1.25) % 1.1; m.dir = w2dir(P.x - m.x, P.y - m.y); }
  m.flash = t > .42 && t < .6 ? .16 : 0; if (t > .42 && !C.roar) { C.roar = 1; G.shake = Math.max(G.shake, 7); G.flash = Math.max(G.flash, .06); }
  biCam(C, dt); }
function biEnd(C) { if (C.done) return; C.done = 1; const m = C.m; if (m && !m.dead) { m.an = 'idle'; m.at = 0; m.flash = 0; } }
function biWrap(s, w, max) { const out = []; let cur = ''; const words = s.split(' ');
  for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (x.measureText(t).width <= w || !cur) cur = t; else { out.push(cur); cur = wd; } } if (cur) out.push(cur);
  if (out.length > max) { out.length = max; out[max - 1] += '…'; } return out; }
/* 글씨 자리(위쪽 보스 체력 띠 아래 ~ 대사 끝). biCam이 보스 머리를 이 아래에 둔다 */
function biBox(cw, ch) { const s = hudS0(cw, ch) * hudK(cw, ch), tch = TOUCH.on, top0 = 8 + (tch ? 40 : 32) * s + 6 + 40 * hudK(cw, ch), L = tch ? 12 : 0, R = tch ? cw - 175 : cw;
  const fN = Math.round(clamp(ch * (tch ? .074 : .062), 22, 40)), fS = Math.round(fN * .5), fL = Math.round(clamp(fN * .5, 13, 18)); return { s, top0, L, R, fN, fS, fL, bot: top0 + fS + fN * 1.15 + 10 + fL * 2.7 }; }
function drawBossCard(cw, ch) { const C = G.ci, t = C.t, m = C.m, inn = clamp(t / .3, 0, 1), out = clamp((t - (C.dur - .3)) / .3, 0, 1), e = 1 - Math.pow(1 - inn, 3), A = 1 - out, B = biBox(cw, ch);
  x.save();
  /* 1) 세상 위 어둠: 가장자리만 살짝(보스·땅은 그대로 보이게) + 위쪽 글씨 뒤 옅은 그늘(창이 아니라 그라데이션) */
  const vg = x.createRadialGradient(cw / 2, ch * .6, Math.min(cw, ch) * .3, cw / 2, ch * .6, Math.hypot(cw, ch) * .62); vg.addColorStop(0, 'rgba(12,8,22,0)'); vg.addColorStop(1, `rgba(12,8,22,${.42 * e * A})`); x.fillStyle = vg; x.fillRect(0, 0, cw, ch);
  const tg = x.createLinearGradient(0, B.top0 - 16, 0, B.bot + 26); tg.addColorStop(0, 'rgba(12,8,22,0)'); tg.addColorStop(.18, `rgba(12,8,22,${.42 * e * A})`); tg.addColorStop(.7, `rgba(12,8,22,${.28 * e * A})`); tg.addColorStop(1, 'rgba(12,8,22,0)'); x.fillStyle = tg; x.fillRect(0, B.top0 - 16, cw, B.bot - B.top0 + 42); /* 가장자리 없는 그늘(네모 창처럼 보이지 않게) */
  /* 2) 보스 발밑 빛 + 포효 고리(세상 좌표에 붙음) */
  if (m && !m.dead) { const V = view(), [bx, by] = iso(m.x, m.y), sx = V.ox + bx * V.Z, sy = V.oy + by * V.Z, Z = V.Z;
    const gl = x.createRadialGradient(sx, sy, 4, sx, sy, 120 * Z); gl.addColorStop(0, C.col + '88'); gl.addColorStop(1, C.col + '00'); x.globalAlpha = A; x.fillStyle = gl; x.save(); x.translate(sx, sy); x.scale(1, .5); x.beginPath(); x.arc(0, 0, 120 * Z, 0, TAU); x.fill(); x.restore();
    for (let i = 0; i < 3; i++) { const k = (t - .42) * 1.5 - i * .22; if (k <= 0 || k >= 1) continue; x.globalAlpha = (1 - k) * .85 * A; x.strokeStyle = i ? '#ffffff' : C.col; x.lineWidth = (5 - i) * (1 - k) + 1.2; x.beginPath(); x.ellipse(sx, sy, (40 + k * 190) * Z, (20 + k * 95) * Z, 0, 0, TAU); x.stroke(); }
    if (t > .42 && t < .9) { const k = (t - .42) / .48; x.globalAlpha = (1 - k) * .7 * A; x.strokeStyle = '#ffffff'; x.lineWidth = 2; const c0 = MC[m.D.spr], hh = c0 ? c0[3] * .5 * (BSC[m.D.spr] || 1.4) * Z * .55 : 60 * Z;
      for (let j = 0; j < 10; j++) { const a = j / 10 * TAU + .3, r0 = (30 + k * 30) * Z, r1 = (54 + k * 70) * Z; x.beginPath(); x.moveTo(sx + Math.cos(a) * r0, sy - hh + Math.sin(a) * r0 * .7); x.lineTo(sx + Math.cos(a) * r1, sy - hh + Math.sin(a) * r1 * .7); x.stroke(); } }
    x.globalAlpha = 1; }
  /* 3) 글씨: 별명(장 빛깔) · 이름(크게, 살짝 커졌다 자리 잡음) · 대사 · 넘기기 안내. 모두 테두리 글씨, 창 없음 */
  const cx = (B.L + B.R) / 2, tw = Math.min(B.R - B.L - 24, 640); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const ink = (s2, yy, font, fill, lw) => { x.font = font; x.lineWidth = lw; x.strokeStyle = 'rgba(10,6,16,.92)'; x.strokeText(s2, cx, yy); x.fillStyle = fill; x.fillText(s2, cx, yy); };
  { const y0 = B.top0 - 10, h0 = B.fS + B.fN * 1.08 + 8 + B.fL * 4.3 + 18, w0 = tw + 160, g0 = x.createLinearGradient(cx - w0 / 2, 0, cx + w0 / 2, 0); g0.addColorStop(0, 'rgba(14,10,20,0)'); g0.addColorStop(.22, 'rgba(14,10,20,.58)'); g0.addColorStop(.78, 'rgba(14,10,20,.58)'); g0.addColorStop(1, 'rgba(14,10,20,0)'); x.globalAlpha = e * A; x.fillStyle = g0; x.fillRect(cx - w0 / 2, y0, w0, h0); } /* r53 '우두머리 소개 글씨가 풀·민들레에 묻힘': 글 뒤 옅은 띠 */
  let yy = B.top0 + B.fS; x.globalAlpha = e * A; ink(C.sub, yy - (1 - e) * 10, `800 ${B.fS}px system-ui`, C.col, 4);
  yy += B.fN * 1.08; { const k2 = clamp((t - .12) / .3, 0, 1), sc = 1 + (1 - k2) * .35; x.globalAlpha = k2 * A; x.font = `900 ${B.fN}px system-ui`; let f = B.fN; while (f > 16 && x.measureText(C.title).width > tw) { f = Math.round(f * .9); x.font = `900 ${f}px system-ui`; }
    x.save(); x.translate(cx, yy - f * .35); x.scale(sc, sc); x.translate(-cx, -(yy - f * .35)); ink(C.title, yy, `900 ${f}px system-ui`, '#fff6e8', 6); x.restore(); }
  yy += 8; x.globalAlpha = e * A; x.fillStyle = C.col; const lw2 = Math.min(tw, 90 * B.s) * e; x.fillRect(cx - lw2 / 2, yy, lw2, 2.5); yy += B.fL * 1.35;
  { const k3 = clamp((t - .35) / .3, 0, 1); x.globalAlpha = k3 * A; x.font = `italic 700 ${B.fL}px system-ui`; for (const ln of biWrap(`“${C.line}”`, tw, 2)) { ink(ln, yy, `italic 700 ${B.fL}px system-ui`, '#f2ecff', 4); yy += B.fL * 1.3; } }
  x.globalAlpha = clamp((t - .6) / .3, 0, 1) * A * .9; if (!SHOT) ink(TOUCH.on ? '톡 눌러 넘기기' : '클릭·아무 키로 넘기기', yy + 2, `700 ${Math.round(B.fL * .74)}px system-ui`, '#d8cce8', 3);
  x.restore(); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; }

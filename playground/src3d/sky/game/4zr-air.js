/* ---------- 움직이는 공기 (12/7 r19 '굴·이번 주 굴이 멈춘 그림 같다', '7장 섬 가운데 큰 흰 안개') ----------
   1) 굴·이번 주 굴: 바닥에 낮게 깔려 천천히 흘러가는 안개 띠(세상에 붙어 있어 카메라가 움직이면 같이 지나감),
      화로 위로 튀어 오르는 불티, 수정 끝에서 가끔 반짝, 화로 빛 안에 떠도는 먼지.
   2) 보통 장: 섬 위로 비스듬히 떨어지는 햇살 기둥 한두 개(땅에 닿는 빛 웅덩이 + 기둥 안 먼지). 싸울 땐 옅게.
   3) 7장 시든 땅(서리): 흰 안개처럼 번지던 바탕(옅은 흰색 .55)을 줄이고, 얼음 조각·서리 낀 풀·언 웅덩이로 결을 준다.
   더하기 그림은 모두 lightW로 빛 예산을 받는다. 그래픽 품질 '낮음'이면 안개·햇살·반짝은 그리지 않고 불티만 조금.
   글씨 없음(한국어·영어 같음). 함수는 감싸서 바꾼다(다른 파일을 덜 건드리게). */
const AIR = { lo: () => OPT.q === 'lo' };
/* 세상에 붙은 자리를 카메라 둘레 창 안에서 되풀이(창 밖으로 나가면 반대편에서 들어옴) */
const airWrap = (v, c, W) => c - W / 2 + ((((v - (c - W / 2)) % W) + W) % W);
/* ---- 1) 굴 안개 띠(땅 그리기 단계, 적·주인공 아래) ---- */
function airFog() { const md = plMode(); if (!md || AIR.lo()) return; const wk = md === 'wk', [cx, cy] = iso(G.cam[0], G.cam[1]), V = view(), W = lay.cw / V.Z * 1.5, H = lay.ch / V.Z * 1.5, t = G.t;
  const col = wk ? '190,226,240' : '226,206,184';
  for (let i = 0; i < 7; i++) { const s1 = (i * .618034) % 1, s2 = (i * .414214 + .2) % 1, sp = (wk ? 7 : 10) * (.6 + (i % 3) * .3) * (i % 2 ? 1 : -1),
      px = airWrap(s1 * 2000 + t * sp, cx, W), py = airWrap(s2 * 1500 + Math.sin(t * .11 + i) * 18, cy, H), rx = 150 + (i % 4) * 45, ry = rx * .2, a = (.34 + (i % 3) * .08) * (.75 + .25 * Math.sin(t * .3 + i * 1.7)); /* r21: 어두운 바닥 위에서 보이게 더 짙게 */ /* r20 '안개가 안 보임': 1.8배 */
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); /* 옮긴 뒤 좌표(0,0) 기준 */ g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.6, `rgba(${col},${a * .55})`); g.addColorStop(1, `rgba(${col},0)`);
    x.save(); x.fillStyle = g; x.translate(px, py); x.scale(1, ry / rx); x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.restore(); } }
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); airFog(); return r; }; }
/* ---- 1) 화로 불티 · 수정 반짝 · 화로 빛 속 먼지(공중 단계) ---- */
function airProps() { const PL = plProps(); if (!PL) return; const V = view(), l = -V.ox / V.Z - 80, tp = -V.oy / V.Z - 120, r = (lay.cw - V.ox) / V.Z + 80, b = (lay.ch - V.oy) / V.Z + 80, t = G.t, lo = AIR.lo();
  x.save(); x.lineCap = 'round';
  for (const o of PL) { const [sx, sy] = iso(o.x, o.y); if (sx < l || sx > r || sy < tp || sy > b) continue; const wk = o.md === 'wk';
    if (o.kind === 'fire') { /* 불티: 그릇에서 튀어 올라 흔들리며 식음 */ const n = lo ? 3 : 13; x.globalCompositeOperation = 'lighter'; /* r20: 불티 거의 두 배(낮음은 3개) */
      for (let i = 0; i < n; i++) { const sd = o.sd + i * 13.7, k = (t * (.45 + hsh(i, o.sd | 0) * .35) + hsh(o.sd | 0, i + 3)) % 1, hx = sx + (hsh(i + 5, o.sd | 0) - .5) * 14 + Math.sin(t * 2.3 + sd) * 7 * k, hy = sy - 30 - k * (80 + (i % 3) * 30);
        const A = lightW(hx, hy, 6, (1 - k) * .95); if (A <= .02) continue; x.strokeStyle = wk ? `rgba(170,255,240,${A})` : k < .45 ? `rgba(255,214,120,${A})` : `rgba(255,120,40,${A})`; x.lineWidth = 2.4 - k * 1.2;
        x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - Math.cos(t * 2.3 + sd) * 2, hy + 4); x.stroke(); }
      if (!lo) { /* 화로 빛 속 먼지: 빛 둘레를 느리게 떠돎(더하기 아님) */ x.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 6; i++) { const a = t * (.08 + i * .015) + i * 1.9 + o.sd, d = 22 + (i * 17) % 60, mx = sx + Math.cos(a) * d, my = sy - 20 - ((t * 6 + i * 23) % 70) + Math.sin(a) * d * .3;
          x.globalAlpha = .62 * Math.sin(((t * 6 + i * 23) % 70) / 70 * Math.PI); x.fillStyle = wk ? '#dff8ff' : '#ffe6c4'; x.beginPath(); x.arc(mx, my, 1.1, 0, TAU); x.fill(); } x.globalAlpha = 1; } }
    else if (!lo) { /* 수정 반짝: 끝 하나에서 짧게 네 갈래 별 */ const ph = (t * .5 + hsh(o.sd | 0, 7)) % 1.6; if (ph > .6) continue; /* r20: 반짝이 더 자주 */ const k = Math.sin(ph / .6 * Math.PI), tip = [[0, -30], [-13, -14], [10, -15]][Math.floor(hsh(o.sd | 0, Math.floor(t * .5 / 1.6)) * 3)];
      const gx = sx + tip[0], gy = sy + tip[1], A = lightW(gx, gy, 16, k); if (A <= .02) continue; x.globalCompositeOperation = 'lighter'; x.strokeStyle = wk ? `rgba(220,255,250,${A})` : `rgba(255,244,214,${A})`; x.lineWidth = 1.3;
      const L = 4 + k * 8; x.beginPath(); x.moveTo(gx - L, gy); x.lineTo(gx + L, gy); x.moveTo(gx, gy - L); x.lineTo(gx, gy + L); x.stroke(); x.lineWidth = .9; x.beginPath(); x.moveTo(gx - L * .4, gy - L * .4); x.lineTo(gx + L * .4, gy + L * .4); x.moveTo(gx + L * .4, gy - L * .4); x.lineTo(gx - L * .4, gy + L * .4); x.stroke();
      x.fillStyle = `rgba(255,255,255,${A})`; x.beginPath(); x.arc(gx, gy, 1.6, 0, TAU); x.fill(); } }
  x.restore(); }
/* ---- 2) 보통 장 햇살 기둥: 세상 칸 11개마다 자리(35%), 카메라에 가까운 둘만 ---- */
function airShafts() { if (AIR.lo() || dgOn() || G.ambOff || typeof ambCh !== 'function') return; const k = ambCh(); if (!k || !AMB[k]) return; const S = 11, cx = G.cam[0], cy = G.cam[1], C = [];
  for (let a = Math.floor(cx / S) - 1; a <= Math.floor(cx / S) + 1; a++) for (let b = Math.floor(cy / S) - 1; b <= Math.floor(cy / S) + 1; b++) { if (hsh(a + 101, b + 57) > .4) continue; const wx = (a + .2 + hsh(a, b + 9) * .6) * S, wy = (b + .2 + hsh(a + 3, b) * .6) * S; if (!walk(G.Wd, wx, wy)) continue; C.push([hyp(wx - cx, wy - cy), wx, wy, a * 31 + b]); }
  C.sort((p, q) => p[0] - q[0]); if (!C.length) return; const t = G.t, fk = G.sunK == null ? 1 : G.sunK, rgb = [1, 3, 5].map(i => parseInt(AMB[k].tint.slice(i, i + 2), 16)).join(',');
  x.save(); x.globalCompositeOperation = 'lighter';
  for (const [, wx, wy, sd] of C.slice(0, 2)) { const [sx, sy] = iso(wx, wy), br = (.55 + .45 * Math.sin(t * .21 + sd)) * fk, w = 44 + (((sd % 3) + 3) % 3) * 14, H = 460, dx = -H * .42;
    const A = lightW(sx + dx / 2, sy - H / 2, 160, .24 * br); if (A <= .01) continue;
    const g = x.createLinearGradient(sx + dx, sy - H, sx, sy); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.55, `rgba(${rgb},${A})`); g.addColorStop(1, `rgba(${rgb},${A * .5})`); x.fillStyle = g;
    x.beginPath(); x.moveTo(sx + dx - w * 1.5, sy - H); x.lineTo(sx + dx + w * 1.5, sy - H); x.lineTo(sx + w, sy); x.lineTo(sx - w, sy); x.closePath(); x.fill();
    /* 땅에 닿은 빛 웅덩이 */ const pg = x.createRadialGradient(sx, sy, 2, sx, sy, w * 2.2); pg.addColorStop(0, `rgba(${rgb},${A * 1.1})`); pg.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = pg; x.save(); x.translate(sx, sy); x.scale(1, .45); x.beginPath(); x.arc(0, 0, w * 2.2, 0, TAU); x.fill(); x.restore();
    /* 기둥 안 먼지: 빛 속에서만 반짝이며 천천히 내려옴 */
    for (let i = 0; i < 9; i++) { const u = ((t * (.025 + (i % 3) * .01) + i * .137) % 1), px = lerp(sx + dx, sx, u) + Math.sin(t * .7 + i * 2.1) * w * .7, py = lerp(sy - H, sy, u);
      x.fillStyle = `rgba(255,252,235,${A * 3.2 * Math.sin(u * Math.PI)})`; x.beginPath(); x.arc(px, py, 1.2 + (i % 2) * .5, 0, TAU); x.fill(); } }
  x.restore(); }
/* 12/8 BK '빛이 비춰 겹쳐지는 에셋이 뭉개진다': 햇살 기둥을 소품·인물 위(더하기)에 그려 집·풍차가 하얗게 바랬음 → 땅 그림 단계(edgeGround 뒤)로 내려 소품·인물이 빛 위에 또렷이 서게 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); airShafts(); return r; }; }
{ const f = drawBlightAir; drawBlightAir = function () { const r = f.apply(this, arguments); airProps(); return r; }; }
/* ---- 3) 7장 서리 시든 땅: 흰 안개 대신 결 있는 서리 ---- */
{ const f = blDecal; blDecal = function (pk, S) { const c = curCh(); if (c !== 7) return f.apply(this, arguments); const lo = OPT.q === 'lo', R = blightR(pk), key = c + ':' + S + ':' + (lo ? 1 : 0) + ':f2'; if (pk.bd && pk.bdK === key) return pk.bd;
    const rx = R * TW / 2 * 2.1, ry = rx * .5, cv2 = document.createElement('canvas'); cv2.width = Math.ceil(rx * 2 * S); cv2.height = Math.ceil(ry * 2 * S); const gx = cv2.getContext('2d'), bs = blightShape(pk), [px0, py0] = iso(pk.x, pk.y), sd = Math.round(pk.x * 7 + pk.y * 13), rn = i => hsh(sd, i + 300);
    const ox = x; x = gx; x.setTransform(S, 0, 0, S, (rx - px0) * S, (ry - py0) * S);
    const pt = (i, m) => { const a = rn(i) * TAU, d = Math.pow(rn(i + 1), m || .5) * R * .85; return iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d); };
    /* 바탕: 차가운 푸른 회색으로 풀빛을 살짝 죽임(흰 안개 아님) — 옅게, 가장자리 부드럽게 */
    for (const [bx, by, r] of bs.blobs) { const [ax, ay] = iso(bx, by), r2 = r * TW / 2 * 1.2, g = x.createRadialGradient(ax, ay, 0, ax, ay, r2); g.addColorStop(0, 'rgba(150,182,206,.3)'); g.addColorStop(.7, 'rgba(150,182,206,.16)'); g.addColorStop(1, 'rgba(150,182,206,0)');
      x.fillStyle = g; x.save(); x.translate(ax, ay); x.scale(1, .5); x.beginPath(); x.arc(0, 0, r2, 0, TAU); x.fill(); x.restore(); }
    /* 언 웅덩이: 짙은 푸른 테두리 + 밝은 얼음 + 하늘 비친 줄 */
    for (let i = 0; i < (lo ? 2 : 4); i++) { const [ax, ay] = pt(i * 3 + 40, .8), w = 12 + rn(i + 50) * 14, n = 7, Q = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, rr2 = w * (.75 + hsh(sd + i, j) * .4); Q.push([ax + Math.cos(a) * rr2, ay + Math.sin(a) * rr2 * .46]); }
      x.beginPath(); Q.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = 'rgba(170,210,236,.7)'; x.fill(); x.strokeStyle = 'rgba(60,104,150,.6)'; x.lineWidth = 1.2; x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(ax - w * .45, ay - w * .05); x.lineTo(ax - w * .05, ay - w * .2); x.moveTo(ax + w * .05, ay + w * .08); x.lineTo(ax + w * .3, ay - w * .02); x.stroke(); }
    /* 서리 낀 풀: 짧은 흰 풀잎 무더기(아래쪽 푸른 그늘) */
    x.lineCap = 'round'; for (let i = 0; i < (lo ? 8 : 20); i++) { const [ax, ay] = pt(i * 2 + 100); x.fillStyle = 'rgba(50,90,130,.28)'; x.beginPath(); x.ellipse(ax, ay + 1, 6, 2, 0, 0, TAU); x.fill();
      for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 + (j - 2) * .32, L = 4 + hsh(i, j + sd) * 5; x.strokeStyle = j % 2 ? '#f4fbff' : '#cfe4f2'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(ax + (j - 2) * 1.3, ay); x.lineTo(ax + (j - 2) * 1.3 + Math.cos(a) * L, ay + Math.sin(a) * L); x.stroke(); } }
    /* 서리 알갱이: 가운데 쪽에 촘촘히, 작은 마름모(밝은 면·푸른 면) */
    for (let i = 0; i < (lo ? 14 : 40); i++) { const [ax, ay] = pt(i * 2 + 500, .7), r = 1.5 + rn(i + 520) * 3.2; x.fillStyle = '#ffffff'; x.globalAlpha = .55 + rn(i + 530) * .4; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax, ay - r * .55); x.lineTo(ax + r, ay); x.closePath(); x.fill(); x.fillStyle = '#8fb6d4'; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax + r, ay); x.lineTo(ax, ay + r * .5); x.closePath(); x.fill(); } x.globalAlpha = 1;
    /* 서리 꽃(눈송이) 몇 개만, 푸른 선 */
    x.strokeStyle = 'rgba(90,140,190,.7)'; x.lineWidth = 1; for (let i = 0; i < (lo ? 2 : 6); i++) { const [ax, ay] = pt(i * 2 + 600), L = 5 + rn(i + 610) * 6; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rn(i); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L * .5); } x.stroke(); }
    x = ox; pk.bd = cv2; pk.bdK = key; pk.bdX = px0 - rx; pk.bdY = py0 - ry; pk.bdW = rx * 2; pk.bdH = ry * 2; return cv2; }; }

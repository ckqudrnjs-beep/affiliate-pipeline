/* ---------- 장마다 다른 적 빛깔·모양 + 굴 소품 (12/7 r20 '1·3·7장 무리가 다 갈색·회색 가시 공', '굴이 들판 그루터기·덤불·통을 그대로 씀') ----------
   1) 적 빛깔: 적 그림(Meshy 그림, static/img/sky)은 그대로 두고, 장마다 정한 빛깔을 '색만'(밝기는 그대로) 입힌 사본을 한 번 만든다(mobIm).
      1장 민들레 노랑·가시 빨강, 2장 녹 주황·강철 파랑, 3장 바다 물빛·산호, 4장 잎 초록·보라 가시, 5장 쪽빛·번개 노랑, 6장 황토·장밋빛 돌, 7장 얼음 하늘빛·박하.
   2) 적 모양: 장마다 몸 비율(3장 납작, 7장 길쭉)과 머리 위 장식(1장 민들레 싹, 3장 소금 결정·따개비, 4장 버섯, 5장 번개 볏, 6장 돌뿔, 7장 바람 띠·깃)을 코드로 그려 실루엣이 달라 보이게.
   3) 굴(어둠 굴·이번 주 굴): 들판 소품(그루터기·덤불·통·상자·나무) 대신 코드로 그린 부서진 기둥·쇠사슬 말뚝·뼈 무더기·수정. 바위·폐허 돌은 그대로.
   새 그림(크레딧) 없음. 글씨 없음(한국어·영어 같음). 함수는 감싸서 바꾼다. */
/* [색, 색 세기, 밝게 띄우기, 가로, 세로, 장식] */
const MOBPAL = {
  fluff: ['#f2d34a', .62, .16, 1, 1, 'sprout'], seed: ['#e0402e', .6, .26, 1, 1.06, ''], mudfluff: ['#93a83a', .5, .06, 1.06, .95, 'reed'], bogpod: ['#5aa07a', .55, .24, 1, 1, ''], shellsnail: ['#7fb860', .35, .05, 1, 1, ''],
  rustfluff: ['#e0702a', .55, .1, 1, 1, 'cog'], boltpod: ['#6a92c8', .6, .3, 1, 1.05, 'cog'], rustcrow: ['#c87a3a', .35, .08, 1, 1, ''],
  saltfluff: ['#3ec6d2', .7, .18, 1.12, .9, 'salt'], barnpod: ['#ff7a62', .7, .38, 1.06, .96, 'barn'], gull: ['#ffffff', 0, .12, 1, 1, ''], sailray: ['#4a9ad8', .35, .06, 1, 1, ''],
  mossfluff: ['#62c84a', .55, .12, 1, 1, 'mush'], thornpod: ['#a86ae0', .6, .3, 1, 1.05, ''], mothbird: ['#e0b0ff', .35, .1, 1, 1, ''], rootling: ['#9a6a3a', .35, .05, 1, 1, ''],
  stormfluff: ['#6a6af8', .62, .14, 1, 1.02, 'spark'], sparkpod: ['#f8d838', .65, .36, 1, 1, 'spark'], stormbird: ['#8a9aff', .4, .1, 1, 1, ''], stormling: ['#7a8aff', .5, .1, 1, 1, ''],
  dustfluff: ['#e6a03c', .55, .08, 1.04, .97, 'horn'], stonepod: ['#d07a8a', .6, .3, 1, 1, 'horn'], ashbird: ['#c8a0a0', .3, .06, 1, 1, ''],
  galefluff: ['#5ad2ff', .72, .12, .92, 1.1, 'gale'], galepod: ['#3ee0b0', .7, .4, .94, 1.08, 'gale'], galebird: ['#7ac8ff', .55, .22, 1, 1, ''], galeling: ['#9ad8ff', .35, .1, 1, 1, '']
};
const MPAL = {}, MBOX = {};
/* r26 '정예가 까만 덩어리'(PC 평가): 그림 원본이 거의 회색·어두움(번개 덩이 평균 밝기 71, 재새 43, 번개새 42 / 255) — 'color' 칠은 밝기를 그대로 두어
   어두운 몸은 여전히 검었음. 몸 평균 밝기를 한 번 재어 어두우면 제 몸을 제 위에 'screen'으로 겹쳐(1~3번) 평균 104(보스·둥지지기 72)까지 들어 올림 — 윤곽·무늬 대비는 그대로.
   역할 빛깔(D.tint: 쏘개·부푼·던지개)도 같은 밝힌 몸 위에 얹음. 번개 덩이(stormling)는 빛깔 표에 없어서 넣음. */
const MLUM = {};
function mobLum(im) { try { const w = 120, h = Math.max(1, Math.round(120 * (im.naturalHeight || im.height) / (im.naturalWidth || im.width))), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { s += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; n++; } return n ? s / n : 128; } catch (e) { return 128; } }
function mobIm(D) { const im = IM[D.spr]; if (!im || !(im.naturalWidth || im.width)) return im; return mobPaint(im, D, MPAL, D.spr); }
/* im에 장 빛깔(MOBPAL) · 어두운 몸 밝히기 · 역할 빛깔(D.tint)을 입힌 캔버스. 날아가는 적 고해상도 그림(4zs-toss3 thiImg)도 같은 칠 */
function mobPaint(im, D, C, lk0) { const key = D.spr + '|' + (D.tint || ''); if (C[key]) return C[key]; const P = MOBPAL[D.spr];
  try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    if (P && P[1]) { g.globalCompositeOperation = 'color'; g.globalAlpha = P[1]; g.fillStyle = P[0]; g.fillRect(0, 0, w, h); }
    let L = MLUM[lk0] != null ? MLUM[lk0] : (MLUM[lk0] = mobLum(im)); const tg = D.boss || D.mini ? 72 : 104; /* 보스·둥지지기는 짙은 맛을 조금 남김 */
    for (let k = 0; k < 3 && L < tg - 4; k++) { const v = L / 255, L2 = 255 * (1 - (1 - v) * (1 - v)), al = Math.min(1, (tg - L) / (L2 - L)); g.globalCompositeOperation = 'screen'; g.globalAlpha = al; g.drawImage(cv, 0, 0); L += (L2 - L) * al; } /* 제 몸을 제 위에 screen: 어두운 곳만 밝아지고 검은 윤곽·무늬 대비는 남음(흰 칠을 얹으면 흐린 유령이 됨) */
    if (P && P[2]) { g.globalCompositeOperation = 'screen'; g.globalAlpha = P[2]; g.fillStyle = P[0]; g.fillRect(0, 0, w, h); }
    if (D.tint) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .38; g.fillStyle = D.tint; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(im, 0, 0); return C[key] = cv; } catch (e) { return C[key] = im; } }
const mobShape = D => { const P = !D.boss && !D.mini && MOBPAL[D.spr]; return P ? [P[3], P[4]] : [1, 1]; };
/* 그림 칸 첫 장면에서 실제 몸이 차지하는 칸(위 끝·왼쪽·오른쪽, 칸 기준 px) — 장식을 머리 위에 붙이려고 한 번 잼 */
function mobBox(spr, c) { if (MBOX[spr]) return MBOX[spr]; const im = IM[spr]; if (!im || !(im.naturalWidth || im.width)) return null;
  try { const cv = document.createElement('canvas'); cv.width = c[0]; cv.height = c[1]; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c[0], c[1], 0, 0, c[0], c[1]); const d = g.getImageData(0, 0, c[0], c[1]).data;
    let t = c[1], l = c[0], r = 0; for (let y = 0; y < c[1]; y++) for (let xx = 0; xx < c[0]; xx++) if (d[(y * c[0] + xx) * 4 + 3] > 140) { if (y < t) t = y; if (xx < l) l = xx; if (xx > r) r = xx; }
    return MBOX[spr] = t < c[1] ? [t, l, r] : [c[1] * .3, c[0] * .25, c[0] * .75]; } catch (e) { return MBOX[spr] = [c[1] * .3, c[0] * .25, c[0] * .75]; } }
/* 머리 위 장식: (X, Y) = 발 자리, sc = 그림 배율. 몸과 같이 숨쉬고 찌그러짐(같은 변환 안에서 그림) */
function mobAcc2(m, X, Y, sc, c, a) { const D = m.D; if (D.boss || D.mini || m.toss) return; const P = MOBPAL[D.spr]; if (!P || !P[5]) return; const B = mobBox(D.spr, c); if (!B) return;
  const top = Y - (c[3] - B[0]) * sc, cx = X + ((B[1] + B[2]) / 2 - c[2]) * sc, bw = (B[2] - B[1]) * sc, k = Math.max(.6, bw / 40), t = G.t + (m._ph || 0), q = P[5];
  x.save(); x.globalAlpha = a == null ? 1 : a; x.shadowBlur = 0; x.lineJoin = 'round'; x.lineCap = 'round'; const ol = 'rgba(30,20,14,.85)';
  if (q === 'sprout') { const sw = Math.sin(t * 2.2) * .15; x.strokeStyle = '#3f7a2a'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(cx, top + 3 * k); x.quadraticCurveTo(cx + 2 * k, top - 6 * k, cx + sw * 20 * k, top - 13 * k); x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#5fb83a' : '#7ad04a'; x.strokeStyle = ol; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, top + 1 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 8 * k, cx + s * 13 * k, top - 2 * k); x.quadraticCurveTo(cx + s * 6 * k, top + 2 * k, cx, top + 1 * k); x.fill(); x.stroke(); }
    const fx = cx + sw * 20 * k, fy = top - 14 * k; x.fillStyle = '#ffe14a'; x.strokeStyle = '#b07a10'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; x.beginPath(); x.ellipse(fx + Math.cos(an) * 3.2 * k, fy + Math.sin(an) * 3.2 * k, 2.4 * k, 1.4 * k, an, 0, TAU); x.fill(); } x.fillStyle = '#e08a10'; x.beginPath(); x.arc(fx, fy, 2 * k, 0, TAU); x.fill(); }
  else if (q === 'salt') { const S = [[-8, 2, 6, -.3], [0, -2, 8, .1], [8, 3, 5, .4], [-3, 6, 4, -.6]]; for (const [ox, oy, s, r] of S) { const px = cx + ox * k, py = top + oy * k, z = s * k;
      x.save(); x.translate(px, py); x.rotate(r); x.fillStyle = '#f4fcff'; x.strokeStyle = '#3a8aa0'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * .7, -z * .2); x.lineTo(0, z * .5); x.lineTo(-z * .7, -z * .2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#bfe8f4'; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * .7, -z * .2); x.lineTo(0, z * .5); x.closePath(); x.fill(); x.restore(); } }
  else if (q === 'barn') { for (const [ox, oy, s] of [[-.42, .35, 5], [.4, .3, 6], [-.1, .05, 4.5], [.2, .6, 4]]) { const px = cx + ox * bw, py = top + oy * bw * .55 + 4 * k, z = s * k;
      x.fillStyle = '#efe6d6'; x.strokeStyle = ol; x.lineWidth = 1; x.beginPath(); x.moveTo(px - z, py + z * .3); x.lineTo(px - z * .45, py - z); x.lineTo(px + z * .45, py - z); x.lineTo(px + z, py + z * .3); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#3a2e28'; x.beginPath(); x.ellipse(px, py - z, z * .45, z * .2, 0, 0, TAU); x.fill(); } }
  else if (q === 'mush') { const px = cx + 4 * k, py = top + 2 * k; x.fillStyle = '#efe6d0'; x.fillRect(px - 2 * k, py - 7 * k, 4 * k, 8 * k); x.fillStyle = '#e04a3a'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); x.ellipse(px, py - 7 * k, 9 * k, 6 * k, 0, Math.PI, TAU); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#fff'; for (const [ox, oy] of [[-4, -9], [2, -11], [5, -8]]) { x.beginPath(); x.arc(px + ox * k, py + oy * k, 1.3 * k, 0, TAU); x.fill(); } }
  else if (q === 'spark') { const fl = .7 + .3 * Math.sin(t * 9); x.fillStyle = `rgba(255,236,80,${fl})`; x.strokeStyle = '#5a3a8a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - 3 * k, top + 3 * k); x.lineTo(cx + 2 * k, top - 9 * k); x.lineTo(cx, top - 3 * k); x.lineTo(cx + 6 * k, top - 14 * k); x.lineTo(cx + 2 * k, top - 3 * k); x.lineTo(cx + 5 * k, top - 4 * k); x.lineTo(cx + 1 * k, top + 4 * k); x.closePath(); x.fill(); x.stroke(); }
  else if (q === 'horn') { for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#c8b496' : '#a8957a'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); x.moveTo(cx + s * 5 * k, top + 4 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 4 * k, cx + s * 14 * k, top - 10 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 1 * k, cx + s * 11 * k, top + 5 * k); x.closePath(); x.fill(); x.stroke(); } }
  else if (q === 'cog') { const px = cx, py = top + 1 * k, R = 7 * k; x.fillStyle = '#8a8f98'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); for (let i = 0; i <= 12; i++) { const an = Math.PI + i / 12 * Math.PI, rr2 = i % 2 ? R : R * 1.35; x.lineTo(px + Math.cos(an) * rr2, py + Math.sin(an) * rr2); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#c07a3a'; x.beginPath(); x.arc(px, py, R * .38, Math.PI, TAU); x.fill(); }
  else if (q === 'reed') { x.strokeStyle = '#6a7a2a'; x.lineWidth = 1.6 * k; for (const s of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + s * 3 * k, top + 3 * k); x.quadraticCurveTo(cx + s * 5 * k, top - 6 * k, cx + s * 7 * k + Math.sin(t * 2 + s) * 2, top - (11 - Math.abs(s) * 3) * k); x.stroke(); } x.fillStyle = '#7a4a22'; x.beginPath(); x.ellipse(cx + Math.sin(t * 2) * 2, top - 11 * k, 1.8 * k, 4 * k, 0, 0, TAU); x.fill(); }
  else if (q === 'gale') { /* 몸을 감도는 바람 띠(앞뒤로 도는 고리) + 머리 깃 */ const rx = bw * .62, ry = bw * .2, my = top + bw * .45, ph = t * 3;
    for (const [w, c2] of [[3.4 * k, 'rgba(20,60,90,.55)'], [2 * k, '#eaffff']]) { x.strokeStyle = c2; x.lineWidth = w; x.beginPath(); x.ellipse(cx, my, rx, ry, -.25, ph, ph + 2.3); x.stroke(); x.beginPath(); x.ellipse(cx, my + 7 * k, rx * .85, ry * .85, -.25, ph + Math.PI, ph + Math.PI + 1.7); x.stroke(); }
    for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#bff0ff' : '#6ad2ff'; x.strokeStyle = 'rgba(20,60,90,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, top + 3 * k); x.quadraticCurveTo(cx + s * 6 * k, top - 8 * k, cx + s * 3 * k + Math.sin(t * 3) * 2, top - 15 * k); x.quadraticCurveTo(cx + s * 1 * k, top - 6 * k, cx, top + 3 * k); x.fill(); x.stroke(); } }
  x.restore(); }

/* ---- 3) 굴 소품: 들판 소품 자리에 굴 소품을 그림(부딪힘 칸은 그대로) ---- */
const DGP_KEEP = /^(rock\d|ruin|stone|gate)$/;
function dgPropOf(o, md) { if (o._dgp && o._dgp.md === md) return o._dgp; const h = hsh(Math.floor(o.x * 5) + 3, Math.floor(o.y * 5) + 11), big = /^tree|^c\d_/.test(o.k) && (o.foot || 0) > .6 || /^tree/.test(o.k), box = /barrel|crate|sack|bucket|barrow|pallet|rack|lumber|fence|sign|flag|target|tent|well|stage|scaff/.test(o.k);
  const kind = big ? (h < .7 ? 'pillar' : 'crys') : box ? (h < .55 ? 'chain' : 'bones') : (h < .45 ? 'bones' : h < .75 ? 'crys' : 'pillar');
  return o._dgp = { k: 'dgp', x: o.x, y: o.y, kind, sd: h * 100, md, S: clamp(.75 + (o.foot || .5) * .5, .75, 1.45) * (big ? 1.25 : kind === 'bones' ? 1.45 : kind === 'chain' ? 1.3 : 1), src: o }; }
function dgFade(o, l, t, r, b) { const P = G.P; if (o.x + o.y <= P.x + P.y) return 1; const [hx, hy] = iso(P.x, P.y); return heroCover(hx, hy, l, t, r, b) > .2 ? .45 : 1; }
function dgPillar(o, sx, sy) { const wk = o.md === 'wk', S = o.S, w = 11 * S, H = (34 + (o.sd % 5) * 6) * S, C = wk ? ['#a8b4c2', '#7d8a99', '#4e5866'] : ['#cbb69a', '#a08a70', '#6a5846'];
  const a = dgFade(o, sx - w * 1.6, sy - H - 10, sx + w * 1.6, sy); x.globalAlpha = a; shadow(sx + 4, sy + 1, w * 1.9);
  /* 받침돌 */ x.fillStyle = C[2]; x.fillRect(sx - w * 1.45, sy - 6 * S, w * 2.9, 7 * S); x.fillStyle = C[1]; x.beginPath(); x.ellipse(sx, sy - 6 * S, w * 1.45, w * .55, 0, 0, TAU); x.fill();
  /* 기둥: 왼쪽 밝게 오른쪽 어둡게, 세로 홈, 위는 깨진 끝 */ const g = x.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, C[0]); g.addColorStop(.55, C[1]); g.addColorStop(1, C[2]); x.fillStyle = g;
  const tp = sy - 6 * S - H, J = [0, -6, -2, -9, -3, 0].map((v, i) => v * S * (hsh(o.sd | 0, i) + .4)); x.beginPath(); x.moveTo(sx - w, sy - 6 * S); x.lineTo(sx - w, tp + J[0]); for (let i = 1; i < J.length; i++) x.lineTo(sx - w + i / (J.length - 1) * w * 2, tp + J[i]); x.lineTo(sx + w, sy - 6 * S); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(30,20,14,.35)'; x.lineWidth = 1; for (const f of [-.5, 0, .5]) { x.beginPath(); x.moveTo(sx + f * w, sy - 7 * S); x.lineTo(sx + f * w, tp + 6 * S); x.stroke(); }
  x.strokeStyle = 'rgba(20,14,10,.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sx - w, sy - 6 * S); x.lineTo(sx - w, tp + J[0]); for (let i = 1; i < J.length; i++) x.lineTo(sx - w + i / (J.length - 1) * w * 2, tp + J[i]); x.lineTo(sx + w, sy - 6 * S); x.stroke();
  /* 금 하나 + 이끼/옥빛 이끼 */ x.strokeStyle = 'rgba(30,18,10,.6)'; x.beginPath(); x.moveTo(sx - w * .3, tp + 12 * S); x.lineTo(sx + w * .1, tp + 20 * S); x.lineTo(sx - w * .1, tp + 28 * S); x.stroke();
  x.fillStyle = wk ? 'rgba(90,220,200,.75)' : 'rgba(110,140,60,.8)'; x.beginPath(); x.ellipse(sx - w * .55, sy - 8 * S, w * .5, 2.5 * S, 0, 0, TAU); x.fill();
  /* 떨어진 조각 */ const fx = sx + w * 2.1, fy = sy + 2 * S; x.fillStyle = C[1]; x.beginPath(); x.moveTo(fx - 7 * S, fy); x.lineTo(fx - 5 * S, fy - 7 * S); x.lineTo(fx + 6 * S, fy - 6 * S); x.lineTo(fx + 8 * S, fy); x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,14,10,.7)'; x.stroke(); x.globalAlpha = 1; }
function dgChain(o, sx, sy) { const wk = o.md === 'wk', S = o.S, H = 40 * S, ex = sx + 26 * S, ey = sy + 8 * S, a = dgFade(o, sx - 8, sy - H - 6, ex + 6, sy + 10); x.globalAlpha = a;
  shadow(sx, sy, 8 * S); shadow(ex, ey, 6 * S);
  /* 쇠 말뚝 둘(큰 것·작은 것) */ for (const [px, py, h] of [[sx, sy, H], [ex, ey, H * .45]]) { const g = x.createLinearGradient(px - 4 * S, 0, px + 4 * S, 0); g.addColorStop(0, '#6a6e78'); g.addColorStop(1, '#2a2c32'); x.fillStyle = g; x.fillRect(px - 3.5 * S, py - h, 7 * S, h); x.fillStyle = '#4a4d56'; x.beginPath(); x.ellipse(px, py - h, 4.5 * S, 2 * S, 0, 0, TAU); x.fill(); x.strokeStyle = '#1a1b20'; x.lineWidth = 1; x.strokeRect(px - 3.5 * S, py - h, 7 * S, h); }
  /* 고리 + 늘어진 사슬(마디마다 엇갈린 고리) */ const ax = sx, ay = sy - H + 6 * S, bx = ex, by = ey - H * .45 + 4 * S, sag = 18 * S + Math.sin(G.t * 1.3 + o.sd) * 1.5 * S, n = 9;
  x.strokeStyle = '#2a2c32'; x.lineWidth = 2.2 * S; x.beginPath(); x.arc(ax, ay, 3.5 * S, 0, TAU); x.stroke();
  for (let i = 0; i <= n; i++) { const u = i / n, px = lerp(ax, bx, u), py = lerp(ay, by, u) + Math.sin(u * Math.PI) * sag, ang = Math.atan2(by - ay + Math.cos(u * Math.PI) * Math.PI * sag, bx - ax);
    x.save(); x.translate(px, py); x.rotate(ang); x.strokeStyle = '#25272c'; x.lineWidth = 2.6 * S; x.beginPath(); i % 2 ? x.ellipse(0, 0, 3.2 * S, 1 * S, 0, 0, TAU) : x.ellipse(0, 0, 3.2 * S, 2 * S, 0, 0, TAU); x.stroke(); x.strokeStyle = wk ? '#9fb6c8' : '#a8a098'; x.lineWidth = 1.1 * S; x.stroke(); x.restore(); }
  /* 끝에 매달린 녹슨 족쇄 */ x.strokeStyle = wk ? '#5a8a8a' : '#8a5a32'; x.lineWidth = 2 * S; x.beginPath(); x.arc(sx + 6 * S, sy - H * .35, 4 * S, 0, TAU); x.stroke(); x.globalAlpha = 1; }
function dgBones(o, sx, sy) { const S = o.S, a = dgFade(o, sx - 18 * S, sy - 20 * S, sx + 18 * S, sy + 4); x.globalAlpha = a; shadow(sx, sy, 16 * S);
  const bone = (cx, cy, L, r, an) => { x.save(); x.translate(cx, cy); x.rotate(an); x.fillStyle = '#e8dcc0'; x.strokeStyle = 'rgba(60,44,30,.85)'; x.lineWidth = 1; x.beginPath(); x.rect(-L / 2, -r * .45, L, r * .9); x.fill(); x.stroke();
    for (const s of [-1, 1]) for (const t of [-1, 1]) { x.beginPath(); x.arc(s * L / 2, t * r * .45, r * .55, 0, TAU); x.fill(); x.stroke(); } x.fillStyle = '#e8dcc0'; x.fillRect(-L / 2, -r * .4, L, r * .8); x.fillStyle = 'rgba(120,96,70,.35)'; x.fillRect(-L / 2, r * .1, L, r * .3); x.restore(); };
  const sd = o.sd | 0; for (let i = 0; i < 4; i++) bone(sx + (hsh(sd, i) - .5) * 20 * S, sy - 3 * S - hsh(sd, i + 9) * 6 * S, (12 + hsh(sd, i + 3) * 8) * S, 3.2 * S, (hsh(sd, i + 6) - .5) * 2.6);
  /* 해골 */ const kx = sx + (hsh(sd, 20) - .5) * 8 * S, ky = sy - 10 * S; x.fillStyle = '#efe4cc'; x.strokeStyle = 'rgba(60,44,30,.9)'; x.lineWidth = 1.1; x.beginPath(); x.arc(kx, ky, 6.5 * S, Math.PI * .85, Math.PI * 2.15); x.lineTo(kx + 4 * S, ky + 6 * S); x.lineTo(kx - 4 * S, ky + 6 * S); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2a1e16'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(kx + s * 2.6 * S, ky - .2 * S, 1.8 * S, 2.1 * S, 0, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(kx, ky + 1.8 * S); x.lineTo(kx - .9 * S, ky + 3.3 * S); x.lineTo(kx + .9 * S, ky + 3.3 * S); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(60,44,30,.8)'; x.beginPath(); for (let i = -1; i <= 1; i++) { x.moveTo(kx + i * 1.6 * S, ky + 4.4 * S); x.lineTo(kx + i * 1.6 * S, ky + 6 * S); } x.stroke(); x.globalAlpha = 1; }
{ const f = funSort; funSort = function (L, vis) { f.apply(this, arguments); const md = plMode(); if (!md) return; for (const e of L) { if (e[1] !== 0) continue; const o = e[2]; if (!o || DGP_KEEP.test(o.k)) continue; e[1] = 8; e[2] = dgPropOf(o, md); } }; }
{ const f = funDraw; funDraw = function (o) { if (o.k !== 'dgp') return f.apply(this, arguments); const [sx, sy] = iso(o.x, o.y);
    if (o.kind === 'pillar') dgPillar(o, sx, sy); else if (o.kind === 'chain') dgChain(o, sx, sy); else if (o.kind === 'bones') dgBones(o, sx, sy); else { const a = dgFade(o, sx - 16, sy - 34, sx + 16, sy); x.globalAlpha = a; plCrys(o, sx, sy, G.t); x.globalAlpha = 1; } }; }

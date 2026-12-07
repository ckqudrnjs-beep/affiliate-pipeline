/* ---------- r27 (PC 블라인드 평가 r26: '큰 싸움이 덩어리 · 숫자와 실루엣이 주인공을 덮음' · '창 뒤로 잘린 보스 띠·바람 폭주' · 'Space 칸 임시 깃발') ----------
   1) 붐비는 싸움(주인공 6칸 안 살아 있는 적 6마리↑, 4마리↓면 풀림 — r27Dense):
      - 피해 숫자: 같은 적에게 0.6초 안에 들어간 피해는 한 숫자로 더하고, 치명타 아닌 작은 피해(lo)는 새로 안 띄움, 화면 피해 숫자는 3개까지(치명·큰 것 먼저), 글씨 0.85배.
      - 보통 적(정예·보스·둥지지기·큰 적·역할 적 아님)은 채도·밝기를 낮춘 그림(r27DimIm) → 정예·보스·주인공이 먼저 읽힘. 알파는 그대로(흐린 유령 금지).
      - 주인공 잔상(ghost 효과)은 안 그림.
   2) 가리는 소품(4zv-melee.js mzProp): 흰·짙은 두 겹 테 → 얇은 짙은 테 하나. 붐비는 싸움에서는 주인공을 가릴 때만(싸우는 적을 가리는 소품은 그대로).
      주인공은 무적·구르기 중에도 반투명으로 안 그림(5-draw.js drawHero) — 반투명 몸 뒤로 직업 색 테가 비쳐 '초록 유령 실루엣'이 됐음.
   3) 창(.sk-pn)이 열려 있으면 위 가운데 띠(보스 생명·적 깃발·알림)·큰 글씨 띠(G.cut)·연속/바람 폭주 글씨를 안 그림(창 뒤에 반쯤 잘려 보였음). 휴대폰·PC 같음.
   4) Space(구르기 — 돛으로 미끄러지기, 4-play.js doDodge) 칸: 임시 돛 그림 대신 코드로 그린 기술 그림 같은 둥근 네모(하늘빛 바탕·바람 줄·부푼 돛·구름·꼭대기 깃). PC 칸·휴대폰 둥근 단추 둘 다. */
const R27 = { dense: 0, n: 0, dn: -1, off: 0, dim: 0, dimC: new WeakMap(), dic: null };
function r27Dense() { if (R27.off || !G || !G.P || !G.mobs) return 0; if (R27.dn === G.drawN) return R27.dense; R27.dn = G.drawN; const P = G.P; let n = 0;
  for (const m of G.mobs) if (!m.dead && !m.toss && !m.fl && hyp(m.x - P.x, m.y - P.y) < 6) n++;
  R27.n = n; R27.dense = R27.dense ? (n > 4 ? 1 : 0) : (n >= 6 ? 1 : 0); return R27.dense; }
/* ---- 1) 피해 숫자 ---- */
{ const f = dmgNum; dmgNum = function (m, dmg, crit, o) { o = o || {}; if (!r27Dense()) return f.call(this, m, dmg, crit, o);
    const q = G.txt.find(t => t.dm === m.id && t.t < .6 && !t.gone); if (q) q.lh = G.t; /* 같은 적 0.6초 안이면 한 숫자로 더함 */
    else if (!crit && mzDmgK(dmg, o.tick).lo) return; /* 작은 피해는 새로 안 띄움 */
    f.call(this, m, dmg, crit, o);
    const N = G.txt.filter(t => t.dm != null); if (N.length > 3) { N.sort((a, b) => ((b.big ? 1 : 0) - (a.big ? 1 : 0)) || (b.dn - a.dn)); for (const t of N.slice(3)) { const i = G.txt.indexOf(t); if (i >= 0) G.txt.splice(i, 1); } } }; }
{ const f = mzFont; mzFont = function (t) { const s = f.apply(this, arguments); return R27.dense && t && t.dm != null ? s.replace(/(\d+)px/, (a, n) => Math.round(n * .85) + 'px') : s; }; }
/* ---- 1) 보통 적 옅은 빛깔 ---- */
function r27Minor(m) { const D = m.D; return !m.elite && !D.boss && !D.mini && !D.big && !m.role && !m.toss && !m.dead; }
function r27DimIm(im) { if (!im || !(im.naturalWidth || im.width)) return im; let c = R27.dimC.get(im); if (c) return c;
  try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if ('filter' in g) { g.filter = 'saturate(.5) brightness(.85)'; g.drawImage(im, 0, 0); g.filter = 'none'; }
    else { g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,68,80,.3)'; g.fillRect(0, 0, w, h); } } catch (e) { c = im; }
  R27.dimC.set(im, c); return c; }
{ const f = drawMob; drawMob = function (m) { R27.dim = !TOSS.hud && r27Dense() && r27Minor(m) ? 1 : 0; try { return f.apply(this, arguments); } finally { R27.dim = 0; } }; }
{ const f = mobIm; mobIm = function () { const im = f.apply(this, arguments); return R27.dim ? r27DimIm(im) : im; }; }
/* ---- 1) 주인공 잔상 ---- */
{ const f = drawClsFx; drawClsFx = function (q) { if (q && q.k === 'ghost' && r27Dense()) return 1; return f.apply(this, arguments); }; }
/* ---- 2) 가리는 소품: 얇은 짙은 테 하나 ---- */
mzRing = function (im, sx, sy, sw, sh) { const k = `r27|${im.src || im.width + 'x' + im.height}|${sx}|${sy}|${sw}|${sh}`; let c = MZ.ring.get(k); if (c) return c; if (MZ.ring.size > 40) MZ.ring.clear();
  const p = 8, W = sw + p * 2, H = sh + p * 2, s = document.createElement('canvas'); s.width = W; s.height = H; const g0 = s.getContext('2d'); g0.drawImage(im, sx, sy, sw, sh, p, p, sw, sh); g0.globalCompositeOperation = 'source-in'; g0.fillStyle = '#1c120c'; g0.fillRect(0, 0, W, H);
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(s, Math.cos(a) * 2.5, Math.sin(a) * 2.5); }
  g.globalCompositeOperation = 'destination-out'; g.drawImage(im, sx, sy, sw, sh, p, p, sw, sh); MZ.ring.set(k, c); return c; };
{ const f = propFade; propFade = function () { const r = f.apply(this, arguments); return r > .5 && r < 1 && r27Dense() ? 1 : r; }; } /* .55 = 싸우는 적을 가림(주인공은 .38) */
/* ---- 3) 창이 열려 있음 ---- */
function r27Up() { try { return !!(panel && !panel.hidden); } catch (e) { return false; } }
{ const f = funHud; funHud = function () { if (r27Up()) return; return f.apply(this, arguments); }; }
/* ---- 4) Space 칸 그림 ---- */
function r27DodgeIc() { if (R27.dic) return R27.dic; const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const sk = g.createLinearGradient(0, 0, S * .35, S); sk.addColorStop(0, '#e4f5ff'); sk.addColorStop(.5, '#86c8f0'); sk.addColorStop(1, '#2c6aa6'); g.fillStyle = sk; g.fillRect(0, 0, S, S);
  { const sun = g.createRadialGradient(104, 22, 2, 104, 22, 40); sun.addColorStop(0, 'rgba(255,246,200,.95)'); sun.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = sun; g.fillRect(0, 0, S, S); }
  for (const [cx, cy, r, a] of [[14, 112, 22, .9], [42, 120, 22, .95], [74, 116, 26, .95], [106, 122, 22, .9], [128, 108, 18, .85]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(150,190,225,.55)'; for (const [cx, cy, r] of [[30, 126, 16], [64, 128, 18], [96, 130, 16]]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
  /* 바람 줄(뒤에서 앞으로) */ g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; for (const [y, x0, x1] of [[34, 6, 38], [58, 2, 30], [82, 8, 34]]) { g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y - 7, x1, y - 2); g.stroke(); }
  g.save(); g.translate(62, 66); g.scale(.86, .86); g.rotate(-.16);
  g.strokeStyle = '#2a1a0c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-6, -48); g.lineTo(-6, 46); g.stroke(); g.strokeStyle = '#8a5a2c'; g.lineWidth = 5; g.stroke(); /* 돛대 */
  g.strokeStyle = '#2a1a0c'; g.lineWidth = 8; g.beginPath(); g.moveTo(-10, 38); g.lineTo(34, 38); g.stroke(); g.strokeStyle = '#8a5a2c'; g.lineWidth = 4; g.stroke(); /* 아래 활대 */
  const sl = g.createLinearGradient(-4, -40, 40, 30); sl.addColorStop(0, '#fffbea'); sl.addColorStop(.6, '#f6e2b0'); sl.addColorStop(1, '#d9b46e');
  g.beginPath(); g.moveTo(-2, -42); g.quadraticCurveTo(50, -14, 32, 34); g.lineTo(-2, 34); g.closePath(); g.fillStyle = sl; g.fill(); g.strokeStyle = '#3a2410'; g.lineWidth = 4.5; g.stroke(); /* 부푼 돛 */
  g.strokeStyle = 'rgba(150,100,40,.55)'; g.lineWidth = 2; for (const k of [.35, .68]) { g.beginPath(); g.moveTo(-2, -42 + 76 * k); g.quadraticCurveTo(30, -26 + 66 * k, 30 + 6 * (1 - k), -6 + 40 * k); g.stroke(); }
  g.fillStyle = '#ff8a5a'; g.strokeStyle = '#3a2410'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-6, -50); g.lineTo(14, -44); g.lineTo(-6, -38); g.closePath(); g.fill(); g.stroke(); /* 꼭대기 깃 */
  g.restore();
  { const v = g.createRadialGradient(S / 2, S / 2, S * .38, S / 2, S / 2, S * .74); v.addColorStop(0, 'rgba(10,20,40,0)'); v.addColorStop(1, 'rgba(10,20,40,.5)'); g.fillStyle = v; g.fillRect(0, 0, S, S); }
  R27.dic = c; return c; }
/* round: 휴대폰 둥근 단추(가운데 원), 아니면 기술 칸처럼 둥근 네모 */
function r27DodgeDraw(X, Y, sz, round) { const c = r27DodgeIc(); x.save(); x.beginPath(); if (round) x.arc(X + sz / 2, Y + sz / 2, sz * .4, 0, TAU); else rrp(x, X + 2, Y + 2, sz - 4, sz - 4, sz * .18); x.clip(); x.imageSmoothingQuality = 'high';
  if (round) x.drawImage(c, X + sz * .1, Y + sz * .1, sz * .8, sz * .8); else x.drawImage(c, X + 2, Y + 2, sz - 4, sz - 4);
  const P = G.P; if (round && P && P.dcd > 0) { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(X + sz / 2, Y + sz / 2); x.arc(X + sz / 2, Y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + TAU * P.dcd / P.sail[1]); x.fill(); }
  x.restore(); }
Object.assign(TOSS, { r27: R27 }); /* 시험용(__sky.toss().r27.off=1 붐빔 끄기) */

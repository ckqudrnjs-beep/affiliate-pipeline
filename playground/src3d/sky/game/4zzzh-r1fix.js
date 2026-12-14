/* ---------- 4zzzh-r1fix.js — 장르 1위(Diablo급) 기준 비평 1라운드 고침 (12/13) ----------
   1) 왼쪽 위 겹침: 보스 띠가 있으면 날리기 도장·엽서 단추를 띠 아래로, 업적 알림은 큰 알림·날리기 도장과 같은 줄서기(하나씩) + 띠·엽서 단추 아래,
      할 일 상자의 '날리기 오늘'은 섬 끝 근처에서만.
   2) 보통 공격 맞는 맛: 맞은 적 2프레임 흰 실루엣(source-atop), 손그림 별 조각 4~6개, 피해 숫자 처음 0.08초 1.6배 → 1배 + 짙은 갈색 테, 치명타 주황.
      멈춤·흔들림은 4zze-feel2가 이미 보통 공격 40ms~·치명타 80ms로 켜 둠. 움직임 줄이기 설정이면 흔들림 끔.
   3) 쓰러짐 0~4초: 0.6초 실제 시간 느리게 + 회색 덮개 + 주인공 맨 위 + 가운데 '쓰러졌어요' + 작은 줄 + 'Space/탭: 다시 일어나기'(누르면 바로).
      하늘길은 결과 화면 앞 연출만. 골드 잃는 규칙·수치 그대로.
   4) 첫 전리품: 처음 10마리(그리고 첫 손본 이상 장비)는 끌어오기 0.6초 늦추고 날아오는 줄 + 손본 이상 이름 알약·빛기둥, 금화는 '+NG' 노란 글씨.
   5) 적 읽힘: 발밑 짙은 타원 그림자 + 깨어 있는 보통 적은 따뜻한 크림색 테(그림에 한 번 구워 둠).
   6) 휴대폰 단추: zhMB(메뉴 높이 44px 이상) — 5-draw.js·4zzh-ui9.js 등이 부름. 기술 48·구르기 56·물약 44는 5-draw.js hud.
   7) 컷인 띠가 지나가는 동안 떠오르는 말 글씨는 미뤄 두었다 띠가 끝나면 보임(띠 가장자리에 반쯤 잘린 '큰 우두머리 무리!').
   9) PC 아래 마우스 안내 ↔ 깨침·안 쓴 점수 알약, 첫 안내 줄 ↔ 알약 겹침 → 비킴.
   10) 보스 띠가 떠 있으면 마지막 첫 안내('준비 끝!')를 미룸.
   끄개: #skydebug-r1off 또는 __sky.r1().off = 1 (전/후 비교). 판정·수치·드롭률·점수·저장 형식은 바꾸지 않는다(그림·연출·배치만). */
const D_KEY = m => m.D.spr + '|' + (m.D.tint || '') + '|' + (m.st === 'idle' ? 0 : 1) + (m.elite ? 'e' : '');
const ZH = { off: /r1off/.test(location.hash), cur: null, white: 0, cv: null, dth: null, src: null, defer: [], gold: [], fly: [], first: 0, pcR: null, edge: [0, 0], toastT: 0, rimC: new WeakMap() };
const zhCalm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/* 6) 휴대폰 위 메뉴 단추 높이: 44px 아래로 내려가지 않음(PC는 그대로) */
function zhMB(s) { return TOUCH.on ? Math.max(44, 40 * s) : 32 * s; }
function zhEarly() { const P = G && G.P; return !!(P && !G.run && (P.kills || 0) < 10); }

/* ---- 2) 맞는 맛 ---- */
{ const f = drawMob; drawMob = function (m) { const c0 = ZH.cur, w0 = ZH.white; ZH.cur = m; ZH.white = 0;
  if (!ZH.off && m && !m.dead && !m.toss) { if (m.hitAt != null && m.zhSeen !== m.hitAt) { m.zhSeen = m.hitAt; m.zhF = 2; } if (m.zhF > 0 && m.zhN !== G.drawN) { m.zhN = G.drawN; m.zhF--; ZH.white = 1; } else if (m.zhN === G.drawN && m.zhW) ZH.white = 1; m.zhW = ZH.white; }
  try { return f.apply(this, arguments); } finally { ZH.cur = c0; ZH.white = w0; } }; }
{ const f = sprite; sprite = function (im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) { const r = f.apply(this, arguments); const m = ZH.cur;
  if (ZH.white && m && im && flash != null && flash === m.flash) { const sil = mobSil(im, 'zhW' + (im.src || D_KEY(m)), cw, ch, fr, row, '#ffffff');
    const sb = x.shadowBlur; x.shadowBlur = 0; x.globalCompositeOperation = 'source-over'; x.globalAlpha = .9 * (alpha == null ? 1 : alpha); x.drawImage(sil, X - ax * sc, Y - ay * sc, cw * sc, ch * sc); x.globalAlpha = 1; x.shadowBlur = sb; }
  return r; }; }
/* 5-draw 의 mobRimOver 가 방금 맞은 적 몸을 효과 위에 한 번 더 그려 흰 번쩍임을 덮는다 — 그 뒤에 같은 자리에 흰 실루엣을 한 번 더 */
{ const f = mobRimOver; mobRimOver = function () { const r = f.apply(this, arguments); if (ZH.off) return r; const n = G.drawN;
  for (const m of G.mobs) { if (!m.zhW || m.zhN !== n || m.dead || !m._rim || m._rim[0] !== n) continue; const R = m._rim, [cw, ch, ax, ay] = R[3], sc = R[7];
    const sil = mobSil(R[2], 'zhW' + (R[2].src || D_KEY(m)), cw, ch, R[4], m.dir, '#ffffff'); x.save(); x.setTransform(R[1]); x.shadowBlur = 0; x.globalAlpha = .9; x.drawImage(sil, R[5] - ax * sc, R[6] - ay * sc, cw * sc, ch * sc); x.restore(); }
  return r; }; }
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { o = o || {}; const ok = !ZH.off && m && !m.dead && m.hp > 0 && !m.fl && !o.tick, s0 = G.shake, r = f.apply(this, arguments);
  if (ok) { const n = crit ? 6 : 4 + (Math.random() < .5 ? 1 : 0), a0 = Math.random() * TAU, S = []; for (let i = 0; i < n; i++) S.push([a0 + i / n * TAU + rnd(-.35, .35), rnd(.75, 1.15), rnd(-1, 1)]);
    G.fx.push({ k: 'zhstar', x: m.x - .15, y: m.y - .15, z: m.D.boss ? 60 : m.D.mini ? 44 : 22, t: 0, life: crit ? .34 : .28, S, big: crit ? 1 : 0 });
    if (zhCalm()) G.shake = s0; }
  return r; }; }
function zhStar(cx, cy, R, rot) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i / 10 * TAU - Math.PI / 2, rr2 = i % 2 ? R * .45 : R; x.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } x.closePath(); }
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k !== 'zhstar') return f.apply(this, arguments);
  const Y = sy - fx.z, e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3), al = k < .6 ? 1 : 1 - (k - .6) / .4; x.save(); x.lineJoin = 'round'; x.globalAlpha = Math.max(0, al);
  for (const [a, sp, rt] of fx.S) { const d = (12 + 44 * e * sp) * (fx.big ? 1.25 : 1), R = (fx.big ? 10 : 8) * (1 - k * .4); const px = sx + Math.cos(a) * d, py = Y + Math.sin(a) * d * .7 - e * 6;
    zhStar(px, py, R, rt + k * 4 * rt); x.fillStyle = fx.big ? '#ffab3a' : '#fff3c4'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#4a2a12'; x.stroke(); }
  x.restore(); x.globalAlpha = 1; return true; }; }
/* 피해 숫자: 처음 0.08초 1.6배 → 1배, 짙은 갈색 테, 치명타 주황 */
{ const f = mzFont; mzFont = function (t) { ZH.numT = t && t.dm != null ? t : null; return f.apply(this, arguments); }; }
{ const f = ztNum; ztNum = function (s, px, py, sc, c) { const t = ZH.numT; ZH.numT = null; if (ZH.off || !t || String(t.s) !== String(s)) return f.apply(this, arguments);
  const k = t.t < .08 ? 1.6 - .6 * (t.t / .08) : 1, ss = x.strokeStyle, lw = x.lineWidth; x.strokeStyle = '#3b1f0c'; x.lineWidth = Math.max(lw, 6);
  try { return f.call(this, s, px, py, k, t.big ? '#ff9a2a' : c); } finally { x.strokeStyle = ss; x.lineWidth = lw; } }; }

/* ---- 4) 첫 전리품 ---- */
{ const f = drops; drops = function (m) { const n0 = G.drops.length, r = f.apply(this, arguments); if (ZH.off || !G || !G.P || G.run) return r; const P = G.P, early = zhEarly();
  for (let i = n0; i < G.drops.length; i++) { const d = G.drops[i]; if (!d || d.zhE) continue; const rare = d.it && !d.it.g && d.it.r >= 1;
    if (early || rare && !ZH.first && P.lv <= 8) { d.zhE = 1; d.t = (d.t || 0) - .6; d.zhTr = []; if (rare && !ZH.first) { ZH.first = 1; d.zhPill = 1; } else if (rare && early) d.zhPill = 1; } }
  return r; }; }
{ const f = drawDrop; drawDrop = function (d) { if (!d.zhE) return f.apply(this, arguments); const t0 = d.t; d.t = Math.max(0, d.t); try { f.apply(this, arguments); } finally { d.t = t0; }
  if (d.zhPill && d.it) { const it = d.it, col = itemColor(it), [sx, sy] = iso(d.x, d.y), h = 92 + Math.sin(G.t * 3) * 5;
    { const gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col); x.globalAlpha = .55; x.fillStyle = gr; x.fillRect(sx - 5, sy - h, 10, h); x.globalAlpha = .22; x.fillRect(sx - 12, sy - h * .75, 24, h * .75); x.globalAlpha = 1; }
    const s = `[${RAR[it.r].n}] ${itemName(it)}`; r28LateAdd(() => { x.font = '800 12px system-ui'; const w = x.measureText(s).width + 18, q = lblPut(sx, sy - h - 10, w / 2, 20); if (!q) return; const X = q[0] - w / 2, Yt = q[1] - 10;
      x.fillStyle = 'rgba(30,22,14,.9)'; rr(X, Yt, w, 20, 10); x.fill(); x.strokeStyle = col; x.lineWidth = 1.5; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, q[0], Yt + 10.5); x.textBaseline = 'alphabetic'; }); } }; }
{ const f = pickUp; pickUp = function (d) { const P = G.P, gold = d && d.gold, r = f.apply(this, arguments); if (ZH.off || !d || !d.got) return r;
  if (gold) { const i = G.txt.findIndex(q => q.gn && q.t < .45); if (i >= 0) G.txt.splice(i, 1); const now = performance.now(), L = ZH.gold[ZH.gold.length - 1]; if (L && now - L.t0 < 450) { L.n += gold; L.t0 = Math.max(L.t0, now - 120); } else ZH.gold.push({ n: gold, t0: now }); if (ZH.gold.length > 3) ZH.gold.shift(); }
  if (d.zhPill && d.it) ZH.pill = { s: `[${RAR[d.it.r].n}] ${itemName(d.it)}`, col: itemColor(d.it), t0: performance.now() };
  if (d.zhE && d.zhTr && d.zhTr.length) ZH.fly.push({ pts: d.zhTr.concat([[P.x, P.y]]), t0: performance.now(), col: d.gold ? '#ffd166' : d.it ? itemColor(d.it) : '#fff3c4' });
  return r; }; }
function zhLootTrack() { const P = G.P; for (const d of G.drops) { if (!d.zhE || !d.zhTr) continue; const L = d.zhTr[d.zhTr.length - 1]; if (!L) { d.zhTr.push([d.x, d.y]); continue; } if (hyp(L[0] - d.x, L[1] - d.y) > .05) { d.zhTr.push([d.x, d.y]); if (d.zhTr.length > 12) d.zhTr.shift(); d.zhMv = performance.now(); } } }
function zhLootDraw(cw, ch) { const V = view(), now = performance.now(), toS = p => { const [ix, iy] = iso(p[0], p[1]); return [V.ox + ix * V.Z, V.oy + iy * V.Z - 14 * V.Z]; };
  const line = (pts, col, a) => { if (pts.length < 2) return; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; const S = pts.map(toS);
    x.globalAlpha = a * .55; x.strokeStyle = '#3b1f0c'; x.lineWidth = 6; x.beginPath(); S.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
    x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = 3; x.stroke(); const e = S[S.length - 1]; x.fillStyle = '#fffbe8'; x.beginPath(); x.arc(e[0], e[1], 3.5, 0, TAU); x.fill(); x.restore(); };
  for (const d of G.drops) if (d.zhE && d.zhTr && d.zhTr.length > 1 && now - (d.zhMv || 0) < 250) line(d.zhTr.concat([[d.x, d.y]]), d.gold ? '#ffd166' : d.it ? itemColor(d.it) : '#fff3c4', 1);
  ZH.fly = ZH.fly.filter(F => now - F.t0 < 380); for (const F of ZH.fly) line(F.pts.slice(-6), F.col, 1 - (now - F.t0) / 380);
  x.globalAlpha = 1; }
function zhGoldDraw(cw, ch) { if (!ZH.gold.length || PANEL || G.P.dead) return; const now = performance.now(); ZH.gold = ZH.gold.filter(g => now - g.t0 < 1100); if (!ZH.gold.length) return;
  const [hx, hy] = heroScr(cw, ch), Z = lay.Z * camZ(), s = hudS(cw, ch); x.save(); x.textAlign = 'left'; x.lineJoin = 'round';
  ZH.gold.forEach((g, i) => { const k = (now - g.t0) / 1000, pop = k < .08 ? 1.5 - k / .08 * .5 : 1, a = k > .8 ? 1 - (k - .8) / .3 : 1, X = hx + 34 * Z, Y = hy + 10 * Z - k * 26 - i * 20 * s;
    x.globalAlpha = Math.max(0, a); x.font = `900 ${Math.round(17 * s * pop)}px system-ui`; x.lineWidth = 5; x.strokeStyle = '#3b1f0c'; const t = `+${g.n.toLocaleString()}G`; x.strokeText(t, X, Y); x.fillStyle = '#ffd166'; x.fillText(t, X, Y); });
  x.restore(); x.globalAlpha = 1; }
/* 첫 손본+ 장비는 줍자마자 사라지기 쉬워, 주운 뒤 1.6초 주인공 머리 위에 이름 알약을 띄움 */
function zhPillDraw(cw, ch) { const q = ZH.pill; if (!q || PANEL || G.P.dead) return; const k = (performance.now() - q.t0) / 1000; if (k > 1.6) { ZH.pill = null; return; }
  const [hx, hy] = heroScr(cw, ch), Z = lay.Z * camZ(), s = hudS(cw, ch), fz = Math.max(13, Math.round(13 * s)), a = Math.min(1, k * 8, (1.6 - k) * 4), Y = hy - 70 * Z - Math.min(1, k / .2) * 10;
  x.save(); x.globalAlpha = a; x.font = `800 ${fz}px system-ui`; const w = x.measureText(q.s).width + fz * 1.4, h = fz + 10, X = clamp(hx - w / 2, 8, cw - w - 8);
  x.fillStyle = 'rgba(30,22,14,.92)'; rr(X, Y - h / 2, w, h, h / 2); x.fill(); x.strokeStyle = q.col; x.lineWidth = 2; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = q.col; x.fillText(q.s, X + w / 2, Y + 1); x.restore(); x.globalAlpha = 1; x.textBaseline = 'alphabetic'; }

/* ---- 5) 적 읽힘: 발밑 그림자 + 깨어 있는 적 따뜻한 테 ---- */
{ const f = mobShadow; mobShadow = function (sx, sy, r) { const m = ZH.cur; if (!ZH.off && m && !m.D.fly && !m.D.boss && !m.D.mini && !m.dead && !m.fl) { x.fillStyle = 'rgba(28,16,8,.35)'; x.beginPath(); x.ellipse(sx, sy + 1, r * 2.1, r * .95, 0, 0, TAU); x.fill(); } return f.apply(this, arguments); }; }
function zhRim(im) { let c = ZH.rimC.get(im); if (c) return c; const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight; if (!W || !H || W * H > 1.7e7) return im;
  const s = document.createElement('canvas'); s.width = W; s.height = H; const q = s.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffd59a'; q.fillRect(0, 0, W, H);
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.globalAlpha = .95; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(s, Math.cos(a) * 3, Math.sin(a) * 3); } g.globalAlpha = 1; g.drawImage(im, 0, 0);
  ZH.rimC.set(im, c); return c; }
{ const f = mobIm; mobIm = function (D) { const im = f.apply(this, arguments), m = ZH.cur; if (ZH.off || !m || !im || m.D !== D || m.dead || m.toss || m.fl || m.elite || D.boss || D.mini || m.st === 'idle' || OPT.q === 'lo' || !(im.width || im.naturalWidth)) return im; return zhRim(im); }; }

/* ---- 1) 왼쪽 위 겹침 ---- */
function zhBandBot() { const B = G && G.bossBandR; return B && typeof UI9 !== 'undefined' && UI9.boss ? B[1] : 0; }
/* 거리 도장이 떠 있는 동안 그 아래 끝(대략)을 적어 둠 — 이미 떠 있던 업적 알림을 그 아래로 내림 */
function zhTossMark(cw, ch, dy) { const H = TOSS.hud; if (!H || PANEL) return; const S = clamp(Math.min(cw, ch * 1.8) / 900, .72, 1.2) * .85 * hudK(cw, ch), top = TOUCH.on ? 92 : 22;
  ZH.tsR = [G.drawN, top + dy + 34 * S + (H.d ? 54 * S : 0) + (TOUCH.on ? 1 : 2) * 24 * S + 12 * S]; }
{ const f = tossHud; tossHud = function (cw, ch) { if (ZH.off || G.run) return f.apply(this, arguments); const bb = zhBandBot(); if (!bb) { const r = f.apply(this, arguments); zhTossMark(cw, ch, 0); return r; }
  const top = TOUCH.on ? 92 : 22, dy = Math.max(0, bb + 10 - top); x.save(); x.translate(0, dy); ZH.dy = dy; try { return f.apply(this, arguments); } finally { x.restore(); ZH.dy = 0; zhTossMark(cw, ch, dy); } }; }
{ const f = pcBtn; pcBtn = function (X, Y, S) { const n0 = BTN.length, r = f.apply(this, arguments); if (BTN.length > n0) { const b = BTN[BTN.length - 1]; if (b.k === 'pcard') { b.y += ZH.dy || 0; ZH.pcR = [b.x, b.y, b.w, b.h, G.drawN]; } } return r; }; }
/* 업적 알림: 큰 알림 띠(G.msg)·날리기 도장·컷인이 있는 동안 기다렸다가 하나씩, 자리는 보스 띠·엽서 단추 아래 */
function zhBusy() { return !!(G && G.P && (G.msg.some(m => m.t < 4.5) || TOSS.hud || TMO.bn || G.ci || G.cut || ZH.dth)); }
{ const f = r37ToastNext; r37ToastNext = function () { if (ZH.off || !R37.tq.length) return f.apply(this, arguments); if (zhBusy() && performance.now() - (ZH.toastW || 0) < 9000) { if (!ZH.toastW) ZH.toastW = performance.now(); R37.tt = setTimeout(r37ToastNext, 250); return; } ZH.toastW = 0; return f.apply(this, arguments); }; }
function zhToastTop() { let t = 16; const bb = zhBandBot(); if (bb) t = Math.max(t, bb + 8); const p = ZH.pcR; if (p && p[4] >= G.drawN - 1) t = Math.max(t, p[1] + p[3] + 8); const q = ZH.tsR; if (q && q[0] >= G.drawN - 1) t = Math.max(t, q[1] + 8); t = Math.round(t); if (t !== ZH.toastT) { ZH.toastT = t; document.documentElement.style.setProperty('--zhT', t + 'px'); } }
/* 할 일 상자의 '날리기 오늘'은 섬 끝 가까이(4칸)에서만, 싸움 띠가 있으면 안 보임 */
function zhNearEdge() { const P = G.P, now = performance.now(); if (now - ZH.edge[0] > 500) { ZH.edge[0] = now; let near = 0; for (let i = 0; i < 12 && !near; i++) { const a = i / 12 * TAU, s = tossEdge(P, Math.cos(a), Math.sin(a)); if (s && s <= 4) near = 1; } ZH.edge[1] = near; } return ZH.edge[1]; }
{ const f = tdTrack; tdTrack = function () { if (ZH.off || !G || !G.P) return f.apply(this, arguments); if (zhBandBot()) return null; const C = typeof tchNow === 'function' ? tchNow() : null; if (!(C && !C.beat) && !zhNearEdge()) return null; return f.apply(this, arguments); }; }

/* ---- 7) 컷인 띠 동안 떠오르는 말 글씨 미룸 ---- */
function zhDefer() { if (G.ci) { for (let i = G.txt.length - 1; i >= 0; i--) { const t = G.txt[i]; if (t.dm != null || t.xpn || t.gn || /^[+\-]?[\d,]+!?$/.test(String(t.s)) || t.t > .5) continue; G.txt.splice(i, 1); if (ZH.defer.length < 4) ZH.defer.push([t, performance.now()]); } }
  else if (ZH.defer.length) { const now = performance.now(); for (const [t, at] of ZH.defer) if (now - at < 4000) { t.t = 0; G.txt.push(t); } ZH.defer.length = 0; } }

/* ---- 10) 보스 띠가 떠 있으면 마지막 첫 안내('준비 끝!')를 미룸 ---- */
{ const f = tutTick; tutTick = function () { const P = G && G.P; if (!ZH.off && P && P.flags.tut === TUT.length - 1 && typeof u9Boss === 'function' && u9Boss()) return; return f.apply(this, arguments); }; }
/* 첫 안내 줄이 아래 HUD 알약(안 쓴 점수 등, 이 프레임 R25.hudN 칸)과 겹치면 위로 비킴 */
{ const f = tutDraw; tutDraw = function (cw, ch) { if (ZH.off || typeof R25 === 'undefined') return f.apply(this, arguments); const Y = ch * .8, hw = Math.min(cw * .45, 330);
  let top = 1e9; for (const r of R25.hudN) { if (r[3] > 40 || r[1] > Y + 18 || r[1] + r[3] < Y - 20 || r[0] > cw / 2 + hw || r[0] + r[2] < cw / 2 - hw) continue; top = Math.min(top, r[1]); }
  if (top > 1e8) return f.apply(this, arguments); x.save(); x.translate(0, top - 22 - (Y + 16)); try { return f.apply(this, arguments); } finally { x.restore(); } }; }
/* 9) PC: 마우스 안내(기술 줄 왼쪽 위)와 바람 깨침·별 알약이 같은 자리 → 마우스 안내를 한 줄 위로 */
{ const f = r53Mouse; r53Mouse = function (g, s) { if (ZH.off) return f.apply(this, arguments); const P = G.P, aw = typeof gwPend === 'function' && (gwLeft(P) > 0 || gwPend(P)); if (!aw) return f.apply(this, arguments);
  x.save(); x.translate(0, -26 * s); try { return f.apply(this, arguments); } finally { x.restore(); } }; }

/* ---- 3) 쓰러짐 0~4초 ---- */
{ const f = hurtPlayer; hurtPlayer = function (d, src) { if (src && src.D) ZH.src = src; return f.apply(this, arguments); }; }
function zhDeathStart() { const P = G.P, tw = typeof twOn === 'function' && twOn(), src = ZH.src; ZH.src = null;
  ZH.dth = { t0: performance.now(), run: !!G.run, tw, n: src && src.D ? src.D.n : '', g: tw ? 0 : P.gold - Math.floor(P.gold * .9) };
  G.msg = []; G.slowT = Math.max(G.slowT || 0, .6); G.slowK = .3; if (zhCalm()) G.shake = 0; if (!G.run) P.dead = Math.max(P.dead, 3.4); }
function zhRevive() { const D = ZH.dth, P = G && G.P; if (!D || D.run || !P || !P.dead || performance.now() - D.t0 < 1000) return false; P.dead = Math.min(P.dead, .0001); return true; }
addEventListener('keydown', e => { if (ZH.off || !ZH.dth || !(e.code === 'Space' || e.code === 'Enter')) return; if (G && G.P && G.P.dead) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) zhRevive(); } }, true);
addEventListener('pointerdown', e => { if (ZH.off || !ZH.dth || !G || !G.P || !G.P.dead || ZH.dth.run || PANEL) return; if (zhRevive()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
function zhDeathTick() { const P = G.P; if (P.dead && !ZH.dth && !ZH.off) zhDeathStart(); else if (!P.dead && ZH.dth) ZH.dth = null;
  const D = ZH.dth; if (D) { const k = performance.now() - D.t0; if (k < 600) { G.slowT = Math.max(G.slowT || 0, .05); G.slowK = .3; } else if (G.slowK === .3 && G.slowT > 0 && !TOSS.hud) G.slowT = 0; } }
function zhDeathDraw(cw, ch) { const D = ZH.dth, P = G.P; if (!D || !P.dead || PANEL) return; const k = (performance.now() - D.t0) / 1000, ramp = Math.min(1, k / .25);
  x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .8 * ramp; x.fillStyle = '#808080'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .35 * ramp; x.fillStyle = '#1c1a22'; x.fillRect(0, 0, cw, ch); x.restore();
  { const V = view(), d = lay.dpr; x.save(); x.setTransform(d * V.Z, 0, 0, d * V.Z, d * V.ox, d * V.oy); x.globalAlpha = 1; const sq = P._sq; try { drawHero(P); } catch (e) {} P._sq = sq; x.restore(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); }
  if (k < .12) return; const touch = TOUCH.on, a = Math.min(1, (k - .12) / .2), pop = k < .32 ? 1.25 - (k - .12) / .2 * .25 : 1, cx = cw / 2, fz = Math.round(clamp(ch * .085, 30, 76));
  x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; const cy = ch * (touch ? .34 : .36);
  { const bw = Math.min(cw * .9, fz * 9), g0 = x.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0); g0.addColorStop(0, 'rgba(18,10,14,0)'); g0.addColorStop(.2, 'rgba(18,10,14,.62)'); g0.addColorStop(.8, 'rgba(18,10,14,.62)'); g0.addColorStop(1, 'rgba(18,10,14,0)'); x.fillStyle = g0; x.fillRect(cx - bw / 2, cy - fz * 1.15, bw, fz * (D.run ? 1.5 : 2.35)); }
  x.save(); x.translate(cx, cy); x.scale(pop, pop); x.font = `900 ${fz}px system-ui`; x.lineWidth = Math.max(5, fz * .12); x.strokeStyle = '#2a120a'; x.strokeText('쓰러졌어요', 0, 0); x.fillStyle = '#ffe2c8'; x.fillText('쓰러졌어요', 0, 0); x.restore();
  if (!D.run) { const fs = Math.max(14, Math.round(fz * .34)), sub = D.tw ? (D.n ? `${D.n}에게 · 골드는 그대로 · 섬으로 돌아가요` : '골드는 그대로 · 섬으로 돌아가요') : D.n ? `${D.n}에게 · 골드 −${D.g.toLocaleString()} · 마을에서 다시` : `골드 −${D.g.toLocaleString()} · 마을에서 다시`;
    x.font = `800 ${fs}px system-ui`; { const w = x.measureText(sub).width, lim = cw * .86; if (w > lim) x.font = `800 ${Math.floor(fs * lim / w)}px system-ui`; } x.lineWidth = 4; x.strokeStyle = 'rgba(20,10,8,.9)'; x.strokeText(sub, cx, cy + fs * 1.6); x.fillStyle = '#f2d8c0'; x.fillText(sub, cx, cy + fs * 1.6);
    if (k > .6) { const bt = touch ? '탭: 다시 일어나기' : 'Space: 다시 일어나기', bf = Math.max(14, Math.round(fz * .3)); x.font = `800 ${bf}px system-ui`; const bw = x.measureText(bt).width + 36, bh = Math.max(44, bf * 2.4), by = cy + fs * 1.6 + 18;
      x.globalAlpha = a * Math.min(1, (k - .6) / .2) * (k < 1 ? .6 : 1); x.fillStyle = 'rgba(255,244,220,.95)'; rr(cx - bw / 2, by, bw, bh, bh / 2); x.fill(); x.strokeStyle = '#c8a06a'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#3a2410'; x.textBaseline = 'middle'; x.fillText(bt, cx, by + bh / 2 + 1); } }
  x.restore(); x.globalAlpha = 1; x.textBaseline = 'alphabetic'; }

/* ---- 한 곳에서 부름 ---- */
{ const f = update; update = function (dt) { const r = f.apply(this, arguments); if (!ZH.off && G && G.P) { try { zhDeathTick(); zhDefer(); zhLootTrack(); } catch (e) { console.warn(e); } }
  if (DEBUG && window.__sky && !window.__sky.r1) { window.__sky.r1 = () => ZH; ZH.hk = { toss: () => TOSS, pcard: () => PCARD, tmo: () => TMO, toast: r37Toast, kst: () => kstDay(), say: (a, c) => say(a, c) }; } return r; }; }
{ const f = hud; hud = function () { const on = !ZH.off && G && G.P && !G.noHud, { cw, ch } = lay; if (on) { try { zhLootDraw(cw, ch); zhDeathDraw(cw, ch); } catch (e) { console.warn(e); } }
  const r = f.apply(this, arguments); if (on) { try { zhGoldDraw(cw, ch); zhPillDraw(cw, ch); zhToastTop(); } catch (e) { console.warn(e); } } return r; }; }
{ const s = document.createElement('style'); s.textContent = 'html:not(.u9off) .sk-ov #r37t#r37t{top:var(--zhT,16px)!important}@media (max-height:560px){html:not(.u9off) .sk-ov #r37t#r37t{top:auto!important}}'; document.head.appendChild(s); }

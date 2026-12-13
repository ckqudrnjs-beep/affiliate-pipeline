/* ---------- 4zzzi-r2fix.js — 장르 1위 기준 비평 2라운드 고침 (12/13) ----------
   1) 휴대폰 HUD 글씨 12px 아래로 안 내려감(hud 그리는 동안만 글꼴 크기 바닥) · 오른쪽 할 일 목록은 가장 중요한 한 줄로 접고 눌러서 펼침.
   2) 보통 공격 맞는 맛(방법 바꿈): 적이 맞은 쪽으로 0.3칸 밀렸다 돌아오고(그림만, 판정 자리 그대로) 1.25배 찌그러짐 → 1,
      멈춤 50ms(움직임 줄이기면 멈춤·흔들림 없음), 치명타는 숫자 2배 + 흔들림 3px, PC 피해 숫자 28px.
      PC 기본 카메라 1.2배(보스 싸움은 조금 덜 당김 — 4z8 보스 구도 그대로 동작).
   3) 보스 싸움 중 정예 등장 띠 → 작은 알림 한 줄. 휴대폰에서 띠는 화면 55% 위에. 보스 싸움 중 화면 흰 번쩍임 ≤ .18.
   4) 쓰러짐: 저절로 일어나기는 4초(누르면 1초부터), 일어난 뒤 2초 무적 + 4칸 안 적을 밀어냄. 쓰러진 동안 첫 안내 숨김.
   5) 하늘길 싸움: PC는 목표를 왼쪽 카드에만(위 띠는 칸 이름, 가운데 설명은 2초), 들판 꾸밈 소품 2배(막지 않는 풀·꽃·작은 돌),
      적이 때리기 0.4초 전부터 발밑 빨간 경고 원(그림만, 시간·피해 그대로).
   끄개: #skydebug-r2off 또는 __sky.r2().off = 1. 피해·체력·드롭·점수·저장·적 수는 바꾸지 않는다. */
const ZI = { off: /r2off/.test(location.hash), fmin: 0, qx: 0, fold: 0, dead: 0, revT: 0 };
const ziCalm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---- 1) 휴대폰 HUD 글씨 바닥 12px ---- */
{ const C2 = CanvasRenderingContext2D.prototype, dsc = Object.getOwnPropertyDescriptor(C2, 'font');
  if (dsc && dsc.set) Object.defineProperty(C2, 'font', { configurable: true, enumerable: dsc.enumerable, get: dsc.get,
    set(v) { if (ZI.fmin && this === x && typeof v === 'string') v = v.replace(/(\d+(?:\.\d+)?)px/, (a, n) => +n < ZI.fmin ? ZI.fmin + 'px' : a); dsc.set.call(this, v); } }); }
/* 할 일 목록 접기: 가장 중요한 한 줄(이야기 의뢰 → 탑 → 날리기 → 하루 의뢰 → 심부름) */
{ const f = questLines; questLines = function () { const L = f.apply(this, arguments); return ZI.fold === 2 ? L.slice(0, 1) : L; }; }
{ const f = twTrack; twTrack = function () { return ZI.fold === 2 && ZI.fHas ? null : f.apply(this, arguments); }; }
{ const f = tdTrack; tdTrack = function () { return ZI.fold === 2 && ZI.fHas ? null : f.apply(this, arguments); }; }
{ const f = dailyTrack; dailyTrack = function () { return ZI.fold === 2 && ZI.fHas ? null : f.apply(this, arguments); }; }
{ const f = errandTrack; errandTrack = function () { return ZI.fold === 2 && ZI.fHas ? null : f.apply(this, arguments); }; }
{ const f = questTracker; questTracker = function (R, T, s) { if (ZI.off || !TOUCH.on) return f.apply(this, arguments);
  let L = []; try { L = questLines().concat([twTrack(), tdTrack(), dgOn() ? null : dailyTrack(), errandTrack()].filter(Boolean)); } catch (e) {}
  if (!L.length) return; const s2 = Math.max(s, 12 / 10.5), more = L.length - 1;
  if (ZI.qx || !more) { const r = f.call(this, R, T, s2); if (more) ziQBtn(R, T, s2, L, 1, more); return r; }
  /* 접힌 상태: 첫 줄만(이야기 의뢰가 있으면 그것) */
  const ql = questLines, one = L[0]; questLines = () => [one]; ZI.fold = 2; ZI.fHas = 1; let r; try { r = f.call(this, R, T, s2); } finally { questLines = ql; ZI.fold = 0; ZI.fHas = 0; }
  ziQBtn(R, T, s2, L, 0, more); return r; }; }
function ziQBtn(R, T, s, L, open, more) { x.save(); let mw = 0; const rows = open ? L : L.slice(0, 1); for (const [n, t] of rows) { x.font = `800 ${11.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(n).width); x.font = `600 ${10.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(t).width); }
  const h = rows.length * 32 * s + 2, X = R - mw - 10, Y = T - 2;
  /* 펼침 표시: 카드 아래 작은 알약(＋N / 접기) */
  const lab = open ? '▲' : `+${more}`; x.font = `800 12px system-ui`; const pw = x.measureText(lab).width + 16, ph = 20, px = R + 4 - pw, py = Y + h + 3;
  x.fillStyle = 'rgba(30,24,18,.82)'; rr(px, py, pw, ph, 10); x.fill(); x.strokeStyle = '#ffd166'; x.lineWidth = 1.2; x.stroke(); x.fillStyle = '#ffd166'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lab, px + pw / 2, py + ph / 2 + 1); x.restore(); x.textBaseline = 'alphabetic';
  BTN.push({ k: 'ziq', x: Math.min(X, px), y: Y, w: R + 4 - Math.min(X, px), h: Math.max(44, h + ph + 6) }); }
{ const f = press; press = function (k, down) { if (k === 'ziq') { if (down) ZI.qx = ZI.qx ? 0 : 1; return; } return f.apply(this, arguments); }; }

/* ---- 2) 맞는 맛: 밀림·찌그러짐(그림만) ---- */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { o = o || {}; const ok = !ZI.off && m && !m.dead && m.hp > 0 && !m.fl && !o.tick && G && G.P, h0 = G.hitstop, s0 = G.shake, r = f.apply(this, arguments);
  if (ok) { const P = G.P, dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy) || 1; m.ziH = { t0: performance.now(), dx: dx / d, dy: dy / d, c: crit ? 1 : 0 };
    if (ziCalm()) { G.hitstop = h0; G.shake = s0; }
    else if (!m.dead && m.hp > 0) { const slow = G.slowT > 0 ? .3 : 1; G.hitstop = Math.max(G.hitstop, (crit ? .06 : .05) * slow); if (crit) G.shake = Math.max(G.shake, 3); } }
  return r; }; }
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments), H = m && m.ziH; if (ZI.off || !H || m.dead || m.toss || m.fl) return r;
  const k = (performance.now() - H.t0) / 1000; if (k > .22) { m.ziH = null; return r; } if (ziCalm()) return r;
  const push = (k < .05 ? k / .05 : 1 - (k - .05) / .17), e = push * push * (3 - 2 * push), big = m.D.boss || m.D.mini ? .35 : 1, [ix, iy] = iso(H.dx * .3 * big * e, H.dy * .3 * big * e);
  const q = Math.max(0, 1 - k / .15), sq = q * q * .25 * big; r[0] += ix; r[1] += iy; r[2] *= 1 + sq; r[3] *= 1 - sq * .6; return r; }; }
/* 피해 숫자: PC 보통 28px, 치명타 2배 */
{ const f = mzFont; mzFont = function (t) { const s = f.apply(this, arguments); if (ZI.off || !t || t.dm == null || t.lo && !t.big) return s; const pc = !TOUCH.on, n = t.big ? (pc ? 52 : 40) : pc ? 28 : 22, m0 = /(\d+)px/.exec(s);
  return m0 && +m0[1] < n ? s.replace(/\d+px/, n + 'px') : s; }; }
/* PC 기본 카메라 1.2배(보스 곁에서는 1.08배만 더) */
{ const f = camZoomTick; camZoomTick = function (dt) { if (ZI.off || TOUCH.on || !G) return f.apply(this, arguments); const o = { near: CAMZ.near, mid: CAMZ.mid, far: CAMZ.far, boss: CAMZ.boss };
  CAMZ.near *= 1.2; CAMZ.mid *= 1.2; CAMZ.far *= 1.2; CAMZ.boss *= 1.08 / 1.2; try { return f.apply(this, arguments); } finally { Object.assign(CAMZ, o); } }; }

/* ---- 3) 보스 싸움 중 정예 띠 → 작은 알림 · 휴대폰 띠 55% 위 · 흰 번쩍임 낮춤 ---- */
function ziBossOn() { return !!(G && G.mobs && G.mobs.some(m => m.D.boss && !m.dead && m.st !== 'idle')); }
{ const f = cutIn; cutIn = function (o) { if (!ZI.off && o && o.who === 'boss' && o.m && !o.m.D.boss && ziBossOn()) { say(`${o.sub} · ${o.title}`, o.col || '#c06aff'); return; } return f.apply(this, arguments); }; }
{ const f = drawCutIn; drawCutIn = function (cw, ch) { if (ZI.off || !TOUCH.on) return f.apply(this, arguments); const bh = Math.min(ch * (ch < 520 ? .3 : .44), 200), sk = bh * .35, bot = ch * .5 + bh / 2 + sk * .5, dy = Math.min(0, ch * .55 - bot);
  if (!dy) return f.apply(this, arguments); x.save(); x.translate(0, dy); try { return f.apply(this, arguments); } finally { x.restore(); } }; }

/* ---- 4) 쓰러짐: 4초 · 일어난 뒤 2초 무적 + 적 밀어냄 · 첫 안내 숨김 ---- */
{ const f = tutDraw; tutDraw = function () { if (!ZI.off && G && G.P && G.P.dead) return; return f.apply(this, arguments); }; }
function ziDeathTick() { const P = G.P, D = typeof ZH !== 'undefined' ? ZH.dth : null;
  if (D && !D.run && P.dead && !ZH.off) { const k = performance.now() - D.t0; if (!D.ziRel) { if (k < 4000) P.dead = Math.max(P.dead, .25); else P.dead = Math.min(P.dead, .0001); } }
  if (ZI.dead && !P.dead && !G.run) ziRevived(); ZI.dead = !!P.dead; }
function ziRevived() { const P = G.P; P.inv0 = Math.max(P.inv0 || 0, 2); ZI.revT = performance.now();
  for (const m of G.mobs) { if (m.dead || m.D.boss) continue; const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy); if (d >= 4) continue; const ux = d > .01 ? dx / d : 1, uy = d > .01 ? dy / d : 0;
    for (let s = 4.2; s <= 8; s += .4) { const nx = P.x + ux * s, ny = P.y + uy * s; if (walk(G.Wd, nx, ny)) { m.x = nx; m.y = ny; break; } } m.cd = Math.max(m.cd || 0, 1); } }
/* Space·탭으로 일어나면 4초 잡기를 풂 */
addEventListener('keydown', e => { if (!ZI.off && typeof ZH !== 'undefined' && ZH.dth && (e.code === 'Space' || e.code === 'Enter') && performance.now() - ZH.dth.t0 >= 1000) ZH.dth.ziRel = 1; }, true);
addEventListener('pointerdown', () => { if (!ZI.off && typeof ZH !== 'undefined' && ZH.dth && !PANEL && performance.now() - ZH.dth.t0 >= 1000) ZH.dth.ziRel = 1; }, true);

/* ---- 5) 하늘길 싸움 ---- */
/* PC: 위 띠는 칸 이름만(목표는 왼쪽 카드) */
{ const f = rnHud; rnHud = function () { if (ZI.off || TOUCH.on || typeof OBJC === 'undefined' || OBJC.off) return f.apply(this, arguments); const R = RN.room; if (!R || R.done || !R.obj) return f.apply(this, arguments);
  const g = rgObjLine; rgObjLine = () => null; try { return f.apply(this, arguments); } finally { rgObjLine = g; } }; }
/* PC: 가운데 목표 설명 알림은 2초만 */
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments); if (!ZI.off && !TOUCH.on && !RN.sim && G && G.msg) for (const m of G.msg) m.t = Math.max(m.t, 2.5); return r; }; }
/* 들판 꾸밈 소품 2배: 같은 장의 막지 않는 소품을 골라 빈 풀밭에 더 둔다(막힘·길 그대로) */
{ const f = rnField; rnField = function () { const r = f.apply(this, arguments); if (!ZI.off) try { ziDecor(); } catch (e) { console.warn(e); } return r; }; }
function ziDecor() { const Wd = G.Wd, M = Wd.masses.find(q => q.kind === 'field' && q.big) || Wd.masses.find(q => q.big); if (!M || Wd.ziDec) return; Wd.ziDec = 1;
  const inM = (a, b) => { const X = Math.floor(a), Y = Math.floor(b); return Wd.inb(X, Y) && Wd.mk[Wd.id(X, Y)] === M.k; };
  const own = Wd.props.filter(o => inM(o.x, o.y)).length, cc = Wd.ch === 8 ? 7 : Wd.ch;
  const src = ['mush', 'reeds', 'puffs', 'puffs', 'mush', 'reeds'].filter(k => PM[k]).concat(Object.keys(CPM).filter(k => k.startsWith('c' + cc + '_') && CPM[k][6] <= .35)); if (!src.length) return;
  let sd = ((RN && RN.S ? RN.S.seed : 7) ^ 0x5bd1e995) >>> 0; const rn = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const want = Math.min(240, Math.max(30, own)); let n = 0;
  for (let k = 0; k < want * 14 && n < want; k++) { const i = Math.floor(rn() * Wd.W * Wd.H); if (Wd.mk[i] !== M.k || Wd.block[i] || !(Wd.g[i] === 1 || Wd.g[i] === 2) || Wd.ed[i] < 2) continue;
    const px = i % Wd.W + .2 + rn() * .6, py = ((i / Wd.W) | 0) + .2 + rn() * .6; if (Wd.props.some(o => Math.abs(o.x - px) < 1.3 && Math.abs(o.y - py) < 1.3)) continue;
    const k2 = src[Math.floor(rn() * src.length)], m = PM[k2] || CPM[k2]; Wd.props.push({ k: k2, x: px, y: py, foot: m[6], ziD: 1 }); n++; }
  ZI.dec = [own, n]; }
/* 적이 때리기 0.4초 전부터 발밑 경고 원(그림만) */
{ const f = mobShadow; mobShadow = function (sx, sy, r) { const m = typeof ZH !== 'undefined' ? ZH.cur : null; const out = f.apply(this, arguments);
  if (!ZI.off && m && G && !m.dead && !m.fl && !m.toss && m.st !== 'idle' && G.P && !G.P.dead) { const d = hyp(G.P.x - m.x, G.P.y - m.y), reach = m.r + G.P.r + .35;
    let k = -1; if (m.wu > 0) k = .4 - m.wu; else if (d <= reach + .2 && m.cd > 0 && m.cd < .16 && !(m.an === 'atk')) k = .16 - m.cd;
    if (k >= 0) { const e = clamp(k / .4, 0, 1), R = (r * 1.8 + 8); x.save(); x.globalAlpha = .55 + .35 * e; x.strokeStyle = '#ff3b2a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(sx, sy, R, R * .5, 0, 0, TAU); x.stroke();
      x.globalAlpha = .28 + .2 * e; x.fillStyle = '#ff3b2a'; x.beginPath(); x.ellipse(sx, sy, R * e, R * .5 * e, 0, 0, TAU); x.fill(); x.restore(); x.globalAlpha = 1; } }
  return out; }; }

/* ---- 한 곳에서 부름 ---- */
{ const f = update; update = function (dt) { const r = f.apply(this, arguments); if (!ZI.off && G && G.P) { try { ziDeathTick(); } catch (e) { console.warn(e); } }
  if (DEBUG && window.__sky && !window.__sky.r2) { window.__sky.r2 = () => ZI; ZI.dbg = () => { try { return JSON.stringify([questLines(), twTrack(), tdTrack(), dailyTrack(), errandTrack()]); } catch (e) { return 'ERR ' + e.stack; } }; } return r; }; }
{ const f = hud; hud = function () { const on = !ZI.off && G && G.P && TOUCH.on; ZI.fmin = on ? 12 : 0; try { return f.apply(this, arguments); } finally { ZI.fmin = 0; } }; }
/* 휴대폰 왼쪽 위 이름·금화·안 쓴 점수 알약: 글씨가 12px가 되어도 받침 상자에 들어가게 배율을 1.1 이상으로 */
{ const f = hudStat; hudStat = function (cw, ch, s, touch) { if (ZI.off || !touch) return f.apply(this, arguments); return f.call(this, cw, ch, Math.max(s, 1.1), touch); }; }
/* 보스 싸움 중에는 화면 전체 흰 번쩍임을 .18 아래로(구름 고래 싸움이 하얗게 덮여 보스가 안 보였음) */
{ const f = draw; draw = function () { if (!ZI.off && G && G.flash > .12 && ziBossOn()) G.flash = .12; return f.apply(this, arguments); }; }

/* ---- 8) 밝은 보스(5장 구름 고래·7장)가 회녹색 땅에 묻힘 → 짙은 테(그림에 한 번 구워 둠) + 발밑 짙은 그림자 ---- */
const ZI_RIM = new WeakMap();
const ziPale = m => m && m.D && m.D.boss && G && G.Wd && (G.Wd.ch === 7 || G.Wd.ch === 5 || G.Wd.ch === 8 && G.P && G.P.roam && (G.P.roam.src === 7 || G.P.roam.src === 5));
function ziRim(im) { let c = ZI_RIM.get(im); if (c) return c; const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight; if (!W || !H || W * H > 2.4e7) return im;
  const s = document.createElement('canvas'); s.width = W; s.height = H; const q = s.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1e1426'; q.fillRect(0, 0, W, H);
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(s, Math.cos(a) * 5, Math.sin(a) * 5); } g.drawImage(im, 0, 0);
  ZI_RIM.set(im, c); return c; }
{ const f = mobIm; mobIm = function (D) { const im = f.apply(this, arguments), m = typeof ZH !== 'undefined' ? ZH.cur : null; if (ZI.off || !im || !m || m.D !== D || m.dead || m.toss || !ziPale(m) || !(im.width || im.naturalWidth)) return im; return ziRim(im); }; }
{ const f = mobShadow; mobShadow = function (sx, sy, r) { const m = typeof ZH !== 'undefined' ? ZH.cur : null; if (!ZI.off && m && !m.dead && ziPale(m)) { x.fillStyle = 'rgba(20,12,28,.5)'; x.beginPath(); x.ellipse(sx, sy + 2, r * 2.6, r * 1.15, 0, 0, TAU); x.fill(); } return f.apply(this, arguments); }; }

/* ---- 6·7·9) 창 글씨·배치 ---- */
{ const s = document.createElement('style'); const A = 'html:not(.u9off) .sk-ov', bg = typeof U9C !== 'undefined' ? U9C.bg : '#211d1a';
  s.textContent = [
    /* 6) 휴대폰 세로: 직업 다섯이 한 줄에 안 들어가 다섯째가 잘림 → 3 + 2 칸 */
    `@media (max-width:540px) and (orientation:portrait){${A} .sk-bx.sk-title .sk-cls{grid-template-columns:repeat(3,minmax(0,1fr))!important;overflow:visible!important}${A} .sk-bx.sk-title .sk-cl{min-width:0!important}}`,
    /* 6) '▼ 아래에 더 있어요'가 아래 글줄과 겹쳐 보임 → 받침을 꽉 채워 글줄을 덮고 위 여백 */
    `${A} .sk-bx.sk-title.sk-more::after{background:${bg}!important;padding-top:6px!important;border-top:1px solid rgba(255,181,71,.25)}`,
    /* 7) PC 첫 대화 창: 내용만큼만, 기술 줄·생명 구슬 위로, 글씨 16px */
    `@media (min-width:1000px) and (min-height:700px){${A} .sk-pn .sk-bx.sk-talk:not([style]){min-height:0!important;height:auto!important;max-height:none!important;margin-bottom:150px!important;padding-bottom:12px!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) p,${A} .sk-pn .sk-bx.sk-talk:not([style]) div,${A} .sk-pn .sk-bx.sk-talk:not([style]) summary{font-size:16px!important;line-height:1.6!important}${A} .sk-pn .sk-bx.sk-talk:not([style]) .who{font-size:17px!important}${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-b{font-size:16px!important}${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-toast{position:absolute!important;left:20px;right:20px;bottom:8px;margin:0!important}}`,
    /* 9) PC 첫 화면 글씨 14px 이상 */
    `@media (min-width:1200px) and (min-height:760px){${A} .sk-bx.sk-title .s{font-size:16px!important}${A} .sk-bx.sk-title .sk-cl b{font-size:18px!important}${A} .sk-bx.sk-title .sk-cl small{font-size:14px!important}${A} .sk-bx.sk-title .sk-cl .rn3-lk{font-size:13.5px!important}`
      + `${A} .sk-bx.sk-title .sk-cdesc,${A} .sk-bx.sk-title .sk-cdesc *{font-size:16px!important}${A} .sk-bx.sk-title .u9act .sk-b,${A} .sk-bx.sk-title .rn-b{font-size:18px!important}${A} .sk-bx.sk-title .rn-entry small{font-size:14px!important}${A} .sk-bx.sk-title .rn3-meta span{font-size:15px!important}${A} .sk-bx.sk-title>p{font-size:13px!important}}`
  ].join('\n'); document.head.appendChild(s); }

/* ---------- r20 날리기 주인공은 날아가는 적 (r19 채점 '날린 적이 PC에서 25px 점, 띠가 던진 것보다 큼') ----------
   1) 고해상도 적 그림: render.mjs --hi 로 뽑은 2배 칸 그림(static/img/sky/hi/<적>.webp, 3동작 × 2방향)을 큰 날리기 때만 씀.
      그 종류 적을 처음 날리려 할 때(섬 끝에서 밀림)·처음 날렸을 때 받는다(보스·나는 적은 안 날아가니 없음). 못 받으면 보통 그림.
      그림 배율은 '화면 px ÷ 원본 화소 ≤ 1.2'(SKY_AGENT_GUIDE) 안에서만 키운다 — 2배 그림이라 두 배까지 또렷.
   2) 큰 장면 카메라: 0.25초 멈춤·느린 출발(섬 끝·구름 바다가 보이게 멀리) → 꼭대기 근처(떠 있는 동안) 적 쪽으로 당겨 크게
      (주인공은 화면 안에 남게 맞춤) → 떨어질 때 다시 물러나 풍덩. 적은 빙글 돌며 버둥(맞음·휘두름·쓰러짐 그림을 번갈아).
      카메라·줌은 실제 시간(느린 장면 dt를 되돌려)으로 움직인다. 엽서는 주인공·섬 끝·적 묶음이 틀의 약 40%를 채우게 가깝게.
   3) 줄줄이: 날아가는 적에 부딪힌 적은 번쩍이고 부딪힌 쪽으로 비껴 서로 다른 방향으로 날아감. 한 줄줄이의 마릿수·합계 거리를
      도장(왼쪽 위)과 엽서에 '5마리 · 합계 412m'.
   4) 보스 등장 장면·보스(둥지지기 포함) 싸움 중에는 그 전에 날린 거리 숫자·도장·연속 패·기록 띠·엽서 단추를 지운다(거기서 새로 날리면 보임).
      '순위에 이름 올리고 기록 지키기' 알약은 싸움이 없을 때만 보인다(싸움 중에 생기면 조용해질 때까지 미룸).
   다른 파일은 고치지 않고 함수를 감싸서 바꾼다(4zp-tossmo.js 끝과 같은 방식). */
const T3B = { on: 0, t0: 0, last: 0 }; /* 보스 장면(아래) */
const THI = { im: {}, ld: {}, tint: {}, sil: new Map(), cur: null, seen: new Set(), any: 0 };
const THI_K = new Set(['fluff', 'seed', 'keeper', 'mudfluff', 'bogpod', 'rustfluff', 'boltpod', 'scarecrow', 'cogkeeper', 'saltfluff', 'barnpod', 'crab', 'shellsnail', 'barnkeeper', 'mossfluff', 'thornpod', 'rootling', 'rootkeeper', 'stormfluff', 'sparkpod', 'stormling', 'stormkeeper', 'dustfluff', 'stonepod', 'stoneguard', 'stonekeeper', 'galefluff', 'galepod', 'galeling', 'galekeeper']);
const THI_LO = [9, 7, 10], THI_ROW = [0, 0, 0, 1, 1, 1, 1, 0]; /* hi 칸 0·1·2 = 보통 그림 9(맞음)·7(휘두름)·10(쓰러짐) · 방향 0~7 → hi 줄(오른쪽 아래 / 왼쪽 아래) */
function thiLoad(spr) { if (!THI_K.has(spr) || THI.ld[spr]) return; THI.ld[spr] = 1; const im = new Image(); im.onload = () => { THI.im[spr] = im; }; im.onerror = () => { setTimeout(() => { THI.ld[spr] = 0; }, 8000); }; im.src = IMG + 'hi/' + spr + '.webp?v=__ASSETV__'; }
function thiImg(D) { const im = THI.im[D.spr]; if (!im) return null; if (!D.tint) return im; const k = D.spr + D.tint; if (THI.tint[k]) return THI.tint[k];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .38; g.fillStyle = D.tint; g.fillRect(0, 0, c.width, c.height); return THI.tint[k] = c; } /* tintedIm(4k-foes)과 같은 물들이기 */
const t3sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* 큰 장면에서 버둥: 떠 있는 동안 세 그림을 번갈아(게임 시간: 느린 장면에선 같이 느리게) */
const t3Flail = m => m.mo && m.at > .18 && m.at < TOSS_LIFE - .3 ? Math.floor(m.at * 9) % 3 : 0;
/* 그림 배율: 보통 날리기는 그대로. 큰 장면은 1.2 → 떠 있는 동안 1.55 → 구름으로 떨어지며 .7, 단 화면 px/원본 화소 ≤ 1.2 */
tossSc = function (m) { const p = Math.min(1, m.at / TOSS_LIFE); if (!m.mo) return 1.2 - p * .45;
  const want = 1.2 + .35 * t3sm(.22, .55, m.at) - .85 * t3sm(1.2, 1.9, m.at), hk = THI.im[m.D.spr] ? 2 : 1, cap = 2.4 * hk / (lay.Z * camZ() * lay.dpr);
  return Math.max(.45, Math.min(want, cap)); };
/* 솟는 높이(arcK): 꼭대기 높이만 바뀌고 구름 아래로 떨어지는 끝은 같음 */
{ const f = tossY; tossY = function (m) { const k = m.arcK; if (!k) return f(m); const p = Math.min(1, m.at / TOSS_LIFE); return k * (-560 * p + 560 * p * p) + 140 * p * p; }; }
/* drawMob 감싸기: 큰 장면 적을 그리는 동안 THI.cur — sprite/eliteRim 감싸기가 고해상도 그림으로 바꿔 그림 */
{ const f = drawMob; drawMob = function (m) { const D = m.D;
  if (IM[D.spr] && THI_K.has(D.spr)) { THI.seen.add(D.spr); if (m.toss || m.tossT > G.t) { THI.any = 1; thiLoad(D.spr); } }
  if (m.toss && m.chainG) m.flash = Math.max(0, .3 - m.at); /* 줄줄이로 맞은 적: 날아가기 시작할 때 번쩍 */
  THI.cur = m.toss && m.mo ? m : null; try { return f.apply(this, arguments); } finally { THI.cur = null; } }; }
{ const f = eliteRim; eliteRim = function (m) { if (THI.cur === m) return; return f.apply(this, arguments); }; } /* 큰 장면 적의 테는 아래 sprite에서 같은 그림(고해상도)으로 */
function t3Sil(src, key, sx, sy, sw, sh) { const k = key + '|' + sx + '|' + sy; let c = THI.sil.get(k); if (c) return c; if (THI.sil.size > 80) THI.sil.clear();
  c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d'); g.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#120a1c'; g.fillRect(0, 0, sw, sh); THI.sil.set(k, c); return c; }
{ const f = sprite; sprite = function (im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) { const m = THI.cur; if (!m || !im) return f.apply(this, arguments);
  const D = m.D, hi = thiImg(D), fi = t3Flail(m), A = alpha == null ? 1 : alpha, w = cw * sc, h = ch * sc, L = X - ax * sc, T = Y - ay * sc;
  let src = im, sx = THI_LO[fi] * cw, sy = row * ch, sw = cw, sh = ch, key = D.spr + (D.tint || '') + '|lo';
  if (hi) { src = hi; sx = fi * cw * 2; sy = THI_ROW[m.dir || 0] * ch * 2; sw = cw * 2; sh = ch * 2; key = D.spr + (D.tint || '') + '|hi'; }
  const M = x.getTransform(), o = 1 / ((Math.hypot(M.a, M.b) / lay.dpr) || 1), sb = x.shadowBlur; /* 짙은 바깥 테 약 3 화면 px(빙글 돌아도 같은 굵기) */
  if (OPT.q !== 'lo') { x.shadowBlur = 0; const s = t3Sil(src, key, sx, sy, sw, sh); x.globalAlpha = .92 * A; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(s, L + Math.cos(a) * 3 * o, T + Math.sin(a) * 3 * o, w, h); } x.shadowBlur = sb; }
  x.globalAlpha = A; x.drawImage(src, sx, sy, sw, sh, L, T, w, h);
  if (flash) { x.shadowBlur = 0; x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, flash * 6) * .28 * A; x.drawImage(src, sx, sy, sw, sh, L, T, w, h); x.globalCompositeOperation = 'source-over'; x.shadowBlur = sb; }
  x.globalAlpha = 1; }; }
/* 처음 날린 뒤로는 화면에 나온 날릴 수 있는 적 종류의 고해상도 그림을 하나씩 미리 받음(다음 큰 날리기 때 바로 또렷하게) */
function thiPrefetch() { if (!THI.any) return; for (const k of THI.seen) if (!THI.ld[k]) { thiLoad(k); return; } }
/* ---------- 큰 장면 카메라 ---------- */
/* 이번 프레임 목표: z(카메라 당김)와 화면 가운데(칸 좌표). 떠 있는 동안(hang) 적 쪽으로 당기되 주인공 몸·적이 위 메뉴·아래 단추 사이 화면 안에 들어가는 만큼만 */
function t3Plan(m) { if (m._pl && m._pl[0] === G.t) return m._pl[1]; const P = G.P, at = m.at, hang = t3sm(.26, .55, at) * (1 - t3sm(1.22, 1.5, at));
  const [hx, hy0] = iso(P.x, P.y), hy = hy0 - 30, [ex, ey0] = iso(m.x, m.y), ey = ey0 + tossY(m) - 18 * tossSc(m), Zl = lay.Z, touch = TOUCH.on, hw = lay.cw / 2 - 40, up = lay.ch / 2 - (touch ? 70 : 64), dn = lay.ch / 2 - (touch ? 96 : 104);
  /* 주인공(머리~발, 휴대폰은 허리까지)과 적 둘레를 감싼 칸 → 위 메뉴·아래 단추 사이에 꽉 차게 맞추는 당김과 가운데 */
  const l = Math.min(hx - 26, ex - 42), r = Math.max(hx + 26, ex + 42), t = Math.min(hy - 46, ey - 44), b = Math.max(hy + (touch ? 8 : 34), ey + 44);
  const zOut = at < .9 ? CAMZ.mo : .8, zIn = clamp(Math.min(2 * hw / (Zl * (r - l)), (up + dn) / (Zl * (b - t))), zOut, 1.32), z = zOut + (zIn - zOut) * hang;
  let fx = (l + r) / 2, fy = (t * dn + b * up) / (up + dn); /* 남는 자리만큼 적 쪽으로 더 옮김(적이 화면 가운데에 가깝게) */
  const sx = Math.max(0, hw / (Zl * zIn) - (r - l) / 2), sy = Math.max(0, (up + dn) / (Zl * zIn) - (b - t)) / 2; fx += clamp(ex - fx, -sx, sx); fy += clamp(ey - fy, -sy, sy);
  const w0 = .52, cx = hx + (ex - hx) * w0 + (fx - hx - (ex - hx) * w0) * hang, cy = hy + (ey - hy) * w0 + (fy - hy - (ey - hy) * w0) * hang, py = cy - 30; /* 화면 가운데 = 카메라 y + 30(heroScr) */
  const rr2 = { z, cx: px2tx(cx, py), cy: px2ty(cx, py), hang }; m._pl = [G.t, rr2]; return rr2; }
const px2tx = (px, py) => px / TW + py / TH, px2ty = (px, py) => py / TH - px / TW; /* iso() 거꾸로 */
{ const f = camZoomTick; camZoomTick = function (dt) { const m = TMO.m; if (!G || !m || !tossMo() || !m.toss) return f.apply(this, arguments);
  const rd = G.slowT > 0 ? dt / (G.slowK || .35) : dt, pl = t3Plan(m); G.camZ = (G.camZ || pl.z) + (pl.z - (G.camZ || pl.z)) * (1 - Math.exp(-rd * 3.4)); /* 느린 장면에서도 실제 시간으로 */
  const k = 1 - Math.exp(-rd * 5); G.cam[0] += (pl.cx - G.cam[0]) * k; G.cam[1] += (pl.cy - G.cam[1]) * k; }; }
{ const f = tossCamT; tossCamT = function (P) { const m = TOSS.cam; if (m && m === TMO.m && m.toss && tossMo()) { const pl = t3Plan(m); return [pl.cx, pl.cy]; } return f.apply(this, arguments); }; }
/* ---------- 엽서: 주인공·섬 끝·적 묶음이 틀의 약 40%(가로 55%) ---------- */
pcGrab = function () { const N = PCARD.now; if (!N || !PCARD.want) return; const c0 = x.canvas, dp = lay.dpr, CW = c0.width, CH = c0.height, Z = N.Z * dp, er = 44 * Z;
  const l = Math.min(N.hx - 30 * Z, N.ex - er), r = Math.max(N.hx + 30 * Z, N.ex + er), t = Math.min(N.hy - 46 * Z, N.ey - er), b = Math.max(N.hy + 44 * Z, N.ey + er); /* N.hy = 주인공 몸 가운데(발 위 40) */
  let w = Math.max((r - l) / .55, (b - t) / .55 * 16 / 9, Math.min(CW, 860 * Math.max(1, dp * .75))); w = Math.min(w, CW); let h = w * 9 / 16; if (h > CH) { h = CH; w = h * 16 / 9; }
  const hl = N.hx < N.ex, bx = (l + r) / 2 + (hl ? -.1 : .1) * w * Math.max(0, 1 - (r - l) / (w * .8)); /* 주인공이 왼쪽이면 묶음을 조금 오른쪽으로(왼쪽 아래 거리 글씨를 피함) */
  const sx = clamp(bx - w / 2, 0, CW - w), sy = clamp((t + b) / 2 - h * .48, 0, CH - h), k = Math.min(1, 1280 / w), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); try { c.getContext('2d').drawImage(c0, sx, sy, w, h, 0, 0, c.width, c.height); } catch (e) { PCARD.now = 0; PCARD.want = null; return; }
  PCARD.shot = c; PCARD.meta = PCARD.want; PCARD.meta.m = null; PCARD.want = null; PCARD.now = 0; PCARD.ready = 1; PCARD.until = performance.now() + 12000; PCARD.at = performance.now(); };
/* ---------- 줄줄이: 서로 다른 방향 + 번쩍 + 합계 ---------- */
const t3ChainLbl = g => `${g.n}마리 · 합계 ${g.d}m`;
tossChain = function (m, ux, uy) { for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.boss || o.D.fly || o.tossT > G.t) continue; if (hyp(o.x - m.x, o.y - m.y) > .95) continue;
  o.chainT = G.t; const side = ((o.x - m.x) * -uy + (o.y - m.y) * ux) >= 0 ? 1 : -1; let dx = ux, dy = uy; /* 부딪힌 쪽으로 비껴 날림: 섬 끝이 닿는 가장 큰 각도 */
  for (const a of [.75, .45, .2]) { const c = Math.cos(a * side), s = Math.sin(a * side), qx = ux * c - uy * s, qy = ux * s + uy * c, e = tossEdge(o, qx, qy); if (e && e <= 2.2 * tbRange(o)) { dx = qx; dy = qy; break; } }
  o.flash = .3; o.chainSide = side; knock(o, dx, dy, 6);
  if (o.tossT > G.t) { o.chainT = G.t; o.chainG = m.chainG || (m.chainG = { n: 0, d: 0 }); G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .9, t: 0, life: .25, c: '#bfe8ff' }, { k: 'ring', x: o.x, y: o.y, r: .5, t: 0, life: .18, c: '#ffffff' }); noise(.12, .25, 1400, 1.2);
    for (let i = 0; i < 6; i++) { const a = Math.atan2(dy, dx) + rnd(-1.1, 1.1), sp = rnd(2, 4.5); G.parts.push({ k: 'spark', x: o.x, y: o.y, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(50, 140), t: 0, life: rnd(.25, .4), c: i % 2 ? '#ffffff' : '#fff1b0', s: 2.4 }); } } } };
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments), now = performance.now(); m.tossAt = now; T3B.last = now; if (TOSS.hud) TOSS.hud.at = now; if (TOSS.ch) TOSS.ch.at = now;
  if (m.toss && m.chainSide) { const a = m.chainSide * rnd(.3, .6), c = Math.cos(a), sn = Math.sin(a), T = m.toss, vx = T.vx; T.vx = vx * c - T.vy * sn; T.vy = vx * sn + T.vy * c; m.arcK = rnd(.7, 1.35); T.spin *= -1; } /* 줄줄이로 맞은 적: 공중에서 더 옆으로 비끼고 솟는 높이도 저마다 */
  if (m.toss && TMO.m === m) { const T = m.toss, sdx = (T.vx - T.vy) * 32, sdy = (T.vx + T.vy) * 16; /* 큰 장면이 화면 아래쪽(카메라 쪽)으로 날면 솟는 적이 주인공 몸 위에 겹침(크게 그리니 더) */
    if (sdy > 0 && Math.abs(sdx) < sdy * 1.3) { const pick = a => { const c = Math.cos(a), sn = Math.sin(a), vx = T.vx * c - T.vy * sn, vy = T.vx * sn + T.vy * c; return [vx, vy, Math.abs(vx - vy)]; }, A = pick(.35), B = pick(-.35), q = A[2] >= B[2] ? A : B; T.vx = q[0] * 1.6; T.vy = q[1] * 1.6; m.arcK = .4; } } /* 조금 비끼고 낮게·빠르게 앞 절벽 아래로 */
  const g = m.chainG; if (g && m.toss) { g.n++; g.d += m.tossD || 0; if (g.n >= 2 && TOSS.hud) TOSS.hud.stk = t3ChainLbl(g); }
  if (g && PCARD.want && PCARD.want.m === m) PCARD.want.chainG = g; return r; }; }
{ const f = tmoStart; tmoStart = function (m) { const r = f.apply(this, arguments); if (r) { TMO.bnT = TMO.bn ? performance.now() : 0; thiLoad(m.D.spr); } return r; }; }
{ const f = pcMake; pcMake = function (shot, M) { const g = M && M.chainG; if (g && g.n >= 2) M = Object.assign({}, M, { by: [M.by, t3ChainLbl(g)].filter(Boolean).join(' · ') }); return f.call(this, shot, M); }; }
/* 큰 장면 동안 'N연속 처치!' 같은 줄 선 큰 띠는 쉬었다가 끝나면 나옴(r20 휴대폰: 띠가 날아가는 적과 거리 숫자를 덮음) */
{ const f = annTick; annTick = function () { const c = G && TOSS.cam; if (G && (tossMo() || c && c.toss && c.at < 1.3)) { /* 날린 거리를 세는 동안에도 */ if (G.cut && G.cut.q && !G.cut.boss) { ANQ.unshift({ s: G.cut.s, c: G.cut.c, k: 're' + G.t, p: 99 }); G.cut = null; } return; } return f.apply(this, arguments); }; }
/* ---------- 보스 장면에서 날리기 글씨 지우기 ---------- */

/* r21 '6장 돌 문지기 싸움에 69m 띠': 둥지지기 싸움(띠 켜짐) 중 날린 기록이 곧바로 이어진 문지기 싸움까지 남았음 → 띠의 주인(보스·둥지지기·굴지기 등, hud 위 띠와 같은 조건)이 바뀌면 새 싸움으로 셈 */
const t3Subj = () => G.mobs.find(m => m.D.boss && !m.dead && m.st !== 'idle') || G.mobs.find(m => m.D.mini && !m.dead && m.st !== 'idle' && hyp(m.x - G.P.x, m.y - G.P.y) < 10) || null;
function t3Boss() { if (!G) return; const bi = !!(G.ci && G.ci.who === 'bi'), sj = t3Subj(), on = !!(bi || G.bossBandR || sj); if (on && (!T3B.on || sj && T3B.sj && sj !== T3B.sj)) T3B.t0 = performance.now(); if (sj || !on) T3B.sj = sj; T3B.on = on; if (!on) return;
  const old = v => !(v > T3B.t0); /* 보스 장면이 시작되기 전에 생긴 것 */
  if (TOSS.hud && old(TOSS.hud.at)) TOSS.hud = null; if (TMO.bn && old(TMO.bn.m && TMO.bn.m.tossAt)) TMO.bn = null; if (TOSS.ch && old(TOSS.ch.at)) TOSS.ch = null;
  if (TOSS.cam && old(TOSS.cam.tossAt)) TOSS.cam = null; if (TMO.m && old(TMO.m.tossAt)) TMO.m = null; if (PCARD.want && PCARD.want.m && old(PCARD.want.m.tossAt)) { PCARD.want = null; PCARD.now = 0; } }
/* 오른쪽 위 할 일 줄의 '날리기 오늘 Nm'도 보스 장면에선 쉼(거기서 날리면 다시 보임) */
{ const f = tdTrack; tdTrack = function () { if (T3B.on && !(T3B.last > T3B.t0)) return null; return f.apply(this, arguments); }; }
{ const f = pcBtn; pcBtn = function () { if (T3B.on && !(PCARD.at > T3B.t0)) return; return f.apply(this, arguments); }; }
/* ---------- 순위 알약: 조용할 때만 ---------- */
const RKC = { pend: 0, el: null };
function t3Calm() { if (!G || G.ci || G.bossBandR || tossMo() || PANEL) return false; const P = G.P; if (P.hurt > 0 || P.dead) return false;
  for (const m of G.mobs) if (!m.dead && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 9) return false; return true; }
{ const f = rkNudge; rkNudge = function () { if (!G || pcode() || G.P.flags.rkNudge) return; if (!t3Calm()) { RKC.pend = 1; return; } RKC.pend = 0;
  const before = new Set(ov.querySelectorAll('.sk-fbchip')); const r = f.apply(this, arguments); for (const b of ov.querySelectorAll('.sk-fbchip')) if (!before.has(b)) RKC.el = b; return r; }; }
{ const f = chipHide; chipHide = function () { const r = f.apply(this, arguments); if (G && tossMo()) for (const e of ov.querySelectorAll('.sk-upchip,.sk-fbchip')) e.style.visibility = 'hidden'; /* 큰 장면 동안 '더 좋은 장비' 같은 알약도 쉼 */ const b = RKC.el; if (b) { if (!b.isConnected) RKC.el = null; else if (!t3Calm()) b.style.visibility = 'hidden'; } return r; }; }
let t3Tk = 0;
{ const f = hud; hud = function () { t3Boss(); if (++t3Tk % 30 === 0) { thiPrefetch(); if (RKC.pend && t3Calm()) rkNudge(); } return f.apply(this, arguments); }; }
Object.assign(TOSS, { thi: THI, t3Plan, t3B: T3B, rkc: RKC, rkNudge: () => rkNudge(), t3sz: m => { const c = MC[m.D.spr]; return c ? [c[1] * .5 * tossSc(m) * lay.Z * camZ(), tossSc(m), camZ(), lay.Z, lay.dpr] : 0; } }); /* 시험용(__sky.toss()) */

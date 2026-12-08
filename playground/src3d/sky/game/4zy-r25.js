/* ---------- r25a: 화면 글씨 안전 칸 · 이름표끼리 겹침 · 무리 속 주인공 (r24 PC 블라인드 평가) ----------
   평가: '기운 · 우두머리를 먼저!'가 화면 왼쪽 끝에서 잘림, 어둠 굴 이름표가 사당 알림 상자 밑에 깔림, 창 뒤로 '창고' 글씨가 흐리게 비침,
   정예 이름이 효과에 덮여 'Wind-wrappe…st Fluffling'처럼 읽힘, 무리 속에서 주인공(1080p에서 약 80px)이 묻힘.
   1) lblPut(cx, y, hw, h, md): 땅 위 이름표·알림 글씨를 ① 화면 안(npFit) ② 위 HUD 칸(알림 상자·보스 띠·깃발·메뉴·작은 지도·안 쓴 점수 알약) 밖
      ③ 이번 프레임에 먼저 그린 이름표·주인공 몸과 안 겹치게. 겹치면 위로(위가 막히면 아래로) 비키고, 너무 멀리 가야 하면 안 그림(md=1이면 겹치는 즉시 안 그림).
      HUD 칸은 hud()가 그리면서 적어 두고 다음 프레임 땅 글씨가 씀(한 프레임 늦음 — 알림은 그보다 오래 떠 있음). 창(.sk-pn)이 열려 있으면 땅 이름표는 안 그림.
   2) 정예 이름판은 그 자리에서 그리지 않고 모아 두었다가 효과·주인공을 다 그린 뒤 맨 위에(r25NpFlush). 가까운 적 6마리↑ 무리 속에서는 주인공에 가까운 2개만, 아니면 4개.
   3) PC: 주인공 그림 1.2배(맞는 칸·걸음은 그대로, HERO_SC만), 몸 테·발밑 고리 굵게, 적 발밑 그림자 짙게. 휴대폰은 그대로(화면에 비해 이미 큼). */
const R25 = { fn: -1, R: [], hud: [], hudN: [], np: [], crowd: 0 };
const R25_HSC = .86; /* 휴대폰 주인공 배율(예전 그대로) */
function r25Frame() { if (!G || !G.P || R25.fn === G.drawN) return; R25.fn = G.drawN; R25.R.length = 0; R25.np.length = 0; R25.hud = R25.hudN; R25.hudN = [];
  HERO_SC = TOUCH.on ? R33W.hero[0] : R33W.hero[1]; /* r33 세계 크기 표(4zz7-r33.js): 주인공이 마을 사람·집보다 두 배 크던 것 → 휴대폰 .78 · PC .82 (예전 .86 · 1.03) */
  /* 주인공 몸 칸을 먼저 차지(흔들림 없는 view) */ const Z = lay.Z * camZ(), [cx, cy] = iso(G.cam[0], G.cam[1]), [hx, hy] = iso(G.P.x, G.P.y), X = lay.cw / 2 + (hx - cx) * Z, Y = lay.ch / 2 + (hy - cy) * Z - 30 * Z, k = HERO_SC / R25_HSC * Z;
  R25.R.push([X - 15 * k, Y - 64 * k, 30 * k, 62 * k]);
  /* 위 가운데 띠(G.cut '5연속 처치!' 등)는 이번 프레임에 그 자리에 그려짐 → 숫자·이름표가 띠 밑에 반쯤 깔리지 않게 칸을 미리 차지 */
  if (G.cut && !G.ci) { const { cw, ch } = lay, yy = Math.max(ch * .19, 8 + (TOUCH.on ? 40 : 32) * hudS0(cw, ch) * hudK(cw, ch) + 6 + 84), BW = cw - SAFE_R() - 112 * clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) - 24; R25.hud.push([0, yy - 31, BW, 62]); }
  let n = 0; for (const m of G.mobs) if (!m.dead && !m.toss && m.st !== 'idle' && hyp(m.x - G.P.x, m.y - G.P.y) < 6) n++; R25.crowd = n; }
function r25Hit(L, T, W, H) { for (const A of [R25.R, R25.hud]) for (const r of A) if (L < r[0] + r[2] && L + W > r[0] && T < r[1] + r[3] && T + H > r[1]) return r; return null; }
/* 화면 px로 놓기: X 가운데, Y 글씨 바닥, W 너비, H 높이 → 놓인 Y 또는 null */
function r25Place(X, Y, W, H, md) { const Y0 = Y, far = Math.max(40, H * 3); for (let k = 0; k < 6; k++) { const r = r25Hit(X - W / 2, Y - H, W, H); if (!r) { R25.R.push([X - W / 2, Y - H, W, H]); return Y; } if (md) return null;
    const up = r[1] - 2; Y = up - H >= 6 && Y0 - up < far ? up : r[1] + r[3] + H + 2; if (Math.abs(Y - Y0) > far) return null; } return null; }
function lblPut(cx, y, hw, h, md) { if (!G || !G.P) return [cx, y]; r25Frame(); if (PANEL) return null; const q = npFit(cx, y, hw, h); if (!q) return null;
  const T = x.getTransform(), d = lay.dpr, a = Math.hypot(T.a, T.b) / d || 1, X = (T.a * q[0] + T.c * q[1] + T.e) / d, Y0 = (T.b * q[0] + T.d * q[1] + T.f) / d;
  const Y = r25Place(X, Y0, hw * 2 * a, h * a, md); return Y == null ? null : [q[0], q[1] + (Y - Y0) / a]; }
/* 떠오르는 글씨(5-draw.js) 겹침 칸 형식 [가운데 x, 가운데 y, 반 너비, 높이] — 지금 변환 좌표로 */
function r25Plc() { r25Frame(); const T = x.getTransform(), d = lay.dpr, a = Math.hypot(T.a, T.b) / d || 1, o = []; for (const A of [R25.R, R25.hud]) for (const r of A) o.push([((r[0] + r[2] / 2) * d - T.e) / (a * d), ((r[1] + r[3] / 2) * d - T.f) / (a * d), r[2] / 2 / a, r[3] / a]); return o; }
const r25Hud = (X, Y, W, H) => { if (W > 0 && H > 0) R25.hudN.push([X, Y, W, H]); };
/* 정예 이름판: drawMob이 부름(지금 변환 좌표) → 화면 px로 모아 둠 */
function r25NpQ(m, s, cx, y) { r25Frame(); const T = x.getTransform(), d = lay.dpr, a = Math.hypot(T.a, T.b) / d || 1; R25.np.push({ m, s, c: m.E[1], X: (T.a * cx + T.c * y + T.e) / d, Y: (T.b * cx + T.d * y + T.f) / d, a: Math.max(1, a), dd: hyp(m.x - G.P.x, m.y - G.P.y) }); }
function r25NpFlush() { r25Frame(); const Q = R25.np; if (!Q.length || PANEL) { Q.length = 0; return; } Q.sort((p, q) => p.dd - q.dd); const cap = R25.crowd >= 6 ? 2 : 4; let n = 0;
  x.save(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); x.textAlign = 'center'; x.lineJoin = 'round';
  for (const e of Q) { if (n >= cap) break; if (e.X < 0 || e.X > lay.cw || e.Y < 10 || e.Y > lay.ch) continue; /* 몸이 화면 밖이면 구석에 끌어다 붙이지 않음 */ const fs = Math.max(Math.min(15, 9 * e.a), r26NpPx()); /* r26: PC는 HUD 배율로 1080p 16px↑ */ x.font = `700 ${fs}px system-ui`; const w = x.measureText(e.s).width + 6, cw = lay.cw, X = clamp(e.X, w / 2 + 6, cw - w / 2 - 6), Y = r25Place(X, e.Y, w, fs * 1.25);
    if (Y == null) continue; n++; x.fillStyle = 'rgba(20,14,10,.62)'; rr(X - w / 2, Y - fs * 1.05, w, fs * 1.3, fs * .4); x.fill(); x.fillStyle = e.c; x.fillText(e.s, X, Y); }
  x.restore(); Q.length = 0; }
/* 적 발밑 그림자: 짙은 남보라(풀밭·돌바닥 어디서나 몸이 땅에서 떨어져 보이게), PC 무리 속 주인공 고리가 더 밝아 보이게 */
function mobShadow(sx, sy, r) { x.fillStyle = 'rgba(16,12,30,.42)'; x.beginPath(); x.ellipse(sx, sy, r * 1.08, r * .54, 0, 0, TAU); x.fill(); }
/* HUD 칸 적기: 알림 상자 · 깃발 · 보스 띠 · 메뉴 줄 · 작은 지도와 할 일 */
{ const f = msgDraw; msgDraw = function (m, cx, y, mw, s) { const h = f.apply(this, arguments); try { const fo = x.font; x.font = `700 ${13.5 * s}px system-ui`; let w = x.measureText(m.h || '').width; x.font = `500 ${10.5 * s}px system-ui`; w = Math.max(w, x.measureText(m.r || '').width); x.font = fo; w = Math.min(mw, w) + 22; r25Hud(cx - w / 2, y - 2, w, h + 4); } catch (e) {} return h; }; }
{ const f = pennant; pennant = function (cx, Y, w, m, k) { r25Hud(cx - w / 2 - 10 * (k || 1), Y, w + 20 * (k || 1), 32 * (k || 1)); return f.apply(this, arguments); }; }
{ const f = hud; hud = function () { const r = f.apply(this, arguments); if (G && G.P && !G.noHud) { const { cw, ch } = lay, s = hudS(cw, ch), touch = TOUCH.on, mb = (touch ? 40 : 32) * s, mw = mb * (touch ? 1.35 : 1.6), mx = cw - SAFE_R() - 10 - 112 * s - 8 - (mw + 4) * 4 - mb - 4;
      r25Hud(mx - 4, 0, cw - mx + 4, 8 + mb + 6); r25Hud(cw - SAFE_R() - 18 - 112 * s, 0, 112 * s + 18, 10 + 112 * s + 8 + 46 * s); const B = G.bossBandR; if (B) r25Hud(B[0], 0, B[2] - B[0], B[1]); const Bb = ZV.bar; if (Bb && !touch) r25Hud(Bb.L - 30 * s, Bb.top - 26 * s, Bb.R - Bb.L + 60 * s, ch - Bb.top + 26 * s); /* PC 아래 판자(이름·점수 알약 줄 포함) */ } return r; }; }
/* 4) 큰 날리기 300m↑: 이미 있는 큰 장면(새 기록·100m·×3 → 0.25초 멈춤 → 0.3배 느림 → 카메라가 주인공·적을 한 화면에, 4zp-tossmo·4zs-toss3) 위에
   ① 큰 장면이 켜지면 주인공 무적 0.5초(느린 동안 적도 같이 느리지만 그 사이 맞지 않게), 300m↑ 따라가기 동안은 그 끝까지
   ② 300m↑이면 적이 섬을 떠난 뒤(at 0.95~2.0) 카메라가 적을 따라 구름 바다로 내려가(빠지는 순간까지) ③ 장면이 끝나면 0.35초 만에 주인공으로 빠르게 돌아옴.
   낮은 품질(OPT.q lo)·브라우저 '동작 줄이기'에서는 ②③ 없이 예전 그대로. 휴대폰·PC 같음. */
const R25T = { m: null, back: 0, min: 300 }; /* min: 따라가기 시작 거리(시험에서만 바꿈) */
const r25Calm = () => OPT.q === 'lo' || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const r25sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
{ const f = tmoStart; tmoStart = function (m, d, best) { const on = f.apply(this, arguments); if (on && G && G.P) { const P = G.P; P.inv0 = Math.max(P.inv0 || 0, .5); if (d >= R25T.min && !r25Calm()) { R25T.m = m; P.inv0 = Math.max(P.inv0, 2.2); } } return on; }; }
{ const f = t3Plan; t3Plan = function (m) { const pl = f.apply(this, arguments); if (m !== R25T.m || !m.toss) return pl; const u = r25sm(.95, 1.3, m.at) * (1 - r25sm(1.85, 2.05, m.at)); if (!u) return pl;
    const [ex, ey0] = iso(m.x, m.y), ey = ey0 + tossY(m) - 18 * tossSc(m), [hx, hy] = iso(G.P.x, G.P.y), cx = hx + (ex - hx) * .82, cy = hy + (ey - hy) * .82 - 30, w = .82 * u; /* 주인공 쪽 18%는 남겨 둠(섬 끝이 화면 가장자리에) */
    return { z: pl.z + (Math.min(pl.z, CAMZ.mo) - pl.z) * u, cx: pl.cx + (px2tx(cx, cy) - pl.cx) * u, cy: pl.cy + (px2ty(cx, cy) - pl.cy) * u, hang: pl.hang, fol: w }; }; }
{ const f = camZoomTick; camZoomTick = function (dt) { const r = f.apply(this, arguments); if (!G || !G.P) return r; const m = R25T.m;
    if (m && !(m === TMO.m && m.toss && tossMo())) { R25T.m = null; R25T.back = performance.now(); }
    if (R25T.back && !R25T.m) { const el = (performance.now() - R25T.back) / 1000; if (el > .35 || tossMo()) R25T.back = 0; else { const rd = G.slowT > 0 ? dt / (G.slowK || .35) : dt, k = 1 - Math.exp(-rd * 16), P = G.P; G.cam[0] += (P.x - G.cam[0]) * k; G.cam[1] += (P.y - G.cam[1]) * k; } }
    return r; }; }
/* 시험 도구(디버그만) */
if (DEBUG) window.__r25 = { R25, R25T, put: (X, Y, W, H, md) => r25Place(X, Y, W, H, md) };

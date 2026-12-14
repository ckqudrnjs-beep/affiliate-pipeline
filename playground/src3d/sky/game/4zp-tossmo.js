/* ---------- 날리기 큰 장면 + 날리기 엽서 (r16 시장 평가 '가장 좋은 순간이 HUD 숫자 하나') ----------
   1) 큰 장면: 새 기록·100m 넘게·×3 연속이면 0.25초 멈춤 → 0.8초 느리게(0.3배) → 카메라가 물러나 섬 끝과 구름 바다를 보여 주며
      날아가는 적을 따라감. 적은 1.5배·빙글·엮기 성질(없으면 직업) 색 굵은 꼬리, 구름 바다를 뚫을 때 고리+물보라.
      거리 숫자는 적 옆 한 곳에서만 세어 올라가고(4z6 tossFx), 기록이면 '새 기록 · 오늘 N위' 띠. 그동안 안내·할 일 줄은 숨김.
      작은 날리기는 예전처럼 빠르게.
   2) 엽서: 새 기록이나 150m 넘게 날리면 '엽서' 단추(PC는 P). 꼭대기 순간의 화면(주인공+날아가는 적)에 직업·거리·쓴 엮기·오늘 순위·
      게임 이름을 얹어 한 장으로 만든다. 저장(내려받기)·복사, 마지막 5장은 기기에(localStorage 'sky_pc') 남아 여정 창에서 본다.
      서버 없이 동작(오프라인 OK). 휴대폰·PC, 한국어·영어 같은 규칙. */
const TMO = { m: null, t0: 0, rec: 0, rk: 0, bn: null };
function tossMo() { const m = TMO.m; if (!m) return false;
  if (!G || !m.toss || m.at > 2.05 || performance.now() - TMO.t0 > 8000 || !G.mobs.includes(m)) { TMO.m = null; return false; } return true; }
// tossKill에서 부름: 꼬리 색은 늘 정하고, 조건이 맞으면 큰 장면을 켬
function tmoStart(m, d, best) { const P = G.P, wv = m.wvK && G.t - (m.wvKt || -9) < 2.5 ? m.wvK : '';
  m.tcol = wv && WVC[wv] ? WVC[wv].c : (CLASSES[P.cls] && CLASSES[P.cls].col) || '#dcefff';
  const rec = best > 0 && d > best && d >= 30 /* r28 '싸움 속 6m 새 기록에 큰 장면·영화 띠': 30m 밑 기록은 작은 날리기로 */, on = rec || d >= 100 || TOSS.n >= 3; if (!on || !rec && d <= (TMO.d || 0) && tossMo()) { if (tossMo() && TMO.hud) { m.mo = 1; /* 같이 날아가는 적도 크게·굵은 꼬리 */ const st = TOSS.hud && TOSS.hud.stk; TOSS.hud = TMO.hud; if (st) TMO.hud.stk = st; TOSS.cam = TMO.m; } return false; } /* 큰 장면 중 더 작은 날리기: 장면·도장은 그대로(연속 수만 더함) */
  TMO.m = m; TMO.d = d; TMO.hud = TOSS.hud; TMO.t0 = performance.now(); TMO.rec = rec; m.mo = 1; tdrLoad(); TMO.rk = tdrRank(d);
  const bnOk = rec && performance.now() - (TMO.bnAt || -1e9) > 4000; /* r18 '기록 띠가 오래 남음·띠가 흔한 줄 모양': 진짜 기록일 때만, 한 연속에 한 번, 1.6초 */
  TMO.bn = bnOk ? { d, rk: TMO.rk, t0: performance.now(), m } : null; if (bnOk && TOSS.hud) TOSS.hud.sub = ''; /* '새 기록'은 띠가 말함(도장에는 다음 목표) */
  G.hitstop = Math.max(G.hitstop, .075); /* 멈춤도 느린 시간(0.3배)으로 줄어들어 실제로는 약 0.25초 */ G.slowT = Math.max(G.slowT || 0, 1.05); G.slowK = .3; G.shake = Math.max(G.shake, 8); TOSS.big = true;
  noise(.35, .3, 220, .5); tone(110, .5, 'sine', .14, 55);
  if (rec || d >= 150) PCARD.want = { m, d, c: TOSS.hud ? TOSS.hud.c : '#ffd166', cls: CLASSES[P.cls].name, by: wv && WVC[wv] ? WVC[wv].n : m.tossSk || '', rk: TMO.rk, rec, day: kstDay() };
  return true; }
// 기록 띠: 숫자가 다 세어진 순간 위쪽 가운데에 쾅
const tmoHide = () => { if (TMO.bn && performance.now() - TMO.bn.t0 > 6000) TMO.bn = null; return tossMo() || !!TMO.bn; }; /* 안내·할 일 줄을 숨기는 동안(기록 띠가 끝날 때까지) */
function tmoBanner(cw, ch) { const B = TMO.bn; if (!B) return; const m = B.m; if (m.toss && m.at < tossCE(m) && G.mobs.includes(m)) return;
  const now = performance.now(); if (!B.s0) { B.s0 = now; TMO.bnAt = now; } const k = (now - B.s0) / 1000, D = 1.6; if (k > D) { TMO.bn = null; return; } /* 실제 시간 1.6초(프레임 수로 세면 느린 기기에서 오래 남음) */
  const S = hudS0(cw, ch) * hudK(cw, ch), bw = Math.min(cw * .62, 400 * S), bh = 58 * S; if (!B.pos) B.pos = tmoBannerPos(cw, ch, S, bw, bh, m); const [bx, y] = B.pos, sc = k < .14 ? 1.45 - k / .14 * .45 : k > D - .12 ? 1 - (k - D + .12) / .12 * .4 : 1, a = Math.min(1, (D - k) * 10); /* 끝은 0.1초 만에 줄며 사라짐(옅은 띠가 남지 않게) */
  x.save(); x.globalAlpha = a; x.translate(bx, y); x.scale(sc, sc); x.lineJoin = 'round';
  { const la = lightW(0, 0, bw, .5 * (1 - k / D)); if (la > .02) { const g = x.createRadialGradient(0, 0, 0, 0, 0, bw * .6); g.addColorStop(0, 'rgba(255,220,120,.9)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.globalCompositeOperation = 'lighter'; x.globalAlpha = la * a; x.fillStyle = g; x.fillRect(-bw * .6, -bw * .6, bw * 1.2, bw * 1.2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = a; } }
  x.fillStyle = '#b8741a'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * bw * .42, -bh * .3); x.lineTo(sd * (bw * .5 + 28 * S), -bh * .3); x.lineTo(sd * (bw * .5 + 15 * S), bh * .06); x.lineTo(sd * (bw * .5 + 28 * S), bh * .42); x.lineTo(sd * bw * .42, bh * .42); x.closePath(); x.fill(); } /* 리본 꼬리 */
  x.fillStyle = '#fff6dc'; rr(-bw / 2, -bh / 2, bw, bh, 12 * S); x.fill(); x.lineWidth = 3 * S; x.strokeStyle = '#e0a030'; x.stroke(); x.lineWidth = 1.2 * S; x.strokeStyle = 'rgba(224,160,48,.6)'; rr(-bw / 2 + 5 * S, -bh / 2 + 5 * S, bw - 10 * S, bh - 10 * S, 8 * S); x.stroke();
  x.textBaseline = 'middle'; x.textAlign = 'center'; const tag = '새 기록!'; x.font = `900 ${Math.round(14 * S)}px system-ui`; const tw = x.measureText(tag).width + 24 * S; x.fillStyle = '#ff4f7a'; rr(-tw / 2, -bh / 2 - 14 * S, tw, 25 * S, 12.5 * S); x.fill(); x.lineWidth = 2 * S; x.strokeStyle = '#ffffff'; x.stroke(); x.fillStyle = '#ffffff'; x.fillText(tag, 0, -bh / 2 - 1.5 * S);
  const ns = `${B.d}m`, rs = B.rk ? `오늘 ${B.rk}위` : '', NF = `900 ${Math.round(36 * S)}px system-ui`, RF = `800 ${Math.round(15 * S)}px system-ui`; x.font = NF; const nw = x.measureText(ns).width; x.font = RF; const rw = rs ? x.measureText(rs).width + 20 * S : 0, gap = rs ? 12 * S : 0, x0 = -(nw + gap + rw) / 2, ty = 7 * S;
  x.textAlign = 'left'; x.font = NF; x.lineWidth = 7 * S; x.strokeStyle = '#3a2410'; x.strokeText(ns, x0, ty); x.fillStyle = '#ffc23a'; x.fillText(ns, x0, ty);
  if (rs) { const rx = x0 + nw + gap; x.fillStyle = '#3a2410'; rr(rx, ty - 13 * S, rw, 26 * S, 13 * S); x.fill(); x.font = RF; x.fillStyle = '#ffd166'; x.fillText(rs, rx + 10 * S, ty + 1); }
  for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + k * 1.4 + .3, r = (5 + (i % 2) * 3) * S, px = Math.cos(an) * (bw * .5 + 6 * S), py = Math.sin(an) * (bh * .5 + 12 * S); x.fillStyle = '#fff1b0'; x.strokeStyle = '#b8741a'; x.lineWidth = 1.5; x.beginPath(); for (let j = 0; j < 8; j++) { const rr2 = j % 2 ? r * .3 : r; x.lineTo(px + Math.cos(j / 8 * TAU + k * 3) * rr2, py + Math.sin(j / 8 * TAU + k * 3) * rr2); } x.closePath(); x.fill(); x.stroke(); } /* 반짝이 */
  x.restore(); }
/* r19 '기록 띠가 떨어지는 적을 덮음': 띠 자리는 처음 한 번 고름 — 위·아래·옆 후보 중 주인공 몸과 날아가는 적들(지금 자리 + 앞으로 떨어질 아래쪽 길)을 덮지 않는 첫 자리. 다 겹치면 적과 가장 먼 자리 */
function tmoBannerPos(cw, ch, S, bw, bh, m) { const [hx, hy] = heroScr(cw, ch), e = m && m._scr, ex = e ? e[0] : -1e4, ey = e ? e[1] : -1e4, W = bw + 70 * S, H = bh + 34 * S;
  const top = Math.max(ch * .22, (TOUCH.on ? 62 : 54) * S + 44), low = ch - (TOUCH.on ? 110 : 128) - H / 2, side = ex > cw / 2 ? Math.min(cw / 2, W / 2 + 8) : Math.max(cw / 2, cw - W / 2 - 8), mid = (top + low) / 2; /* 적 반대쪽 화면 끝에 붙인 자리 */
  const C = [[cw / 2, top], [side, top], [side, mid], [cw / 2, low], [side, low], [cw / 2, mid]];
  const hit = ([bx, by], l, t, r, b) => Math.max(0, Math.min(bx + W / 2, r) - Math.max(bx - W / 2, l)) * Math.max(0, Math.min(by + H / 2, b) - Math.max(by - H / 2, t));
  const fly = G.mobs.filter(o => o.toss && o !== m && o._scr && o.at < TOSS_LIFE), cost = c => hit(c, ex - 60 * S, ey - 70 * S, ex + 60 * S, ey + 220 * S) * 3 + fly.reduce((v, o) => v + hit(c, o._scr[0] - 50 * S, o._scr[1] - 60 * S, o._scr[0] + 50 * S, o._scr[1] + 200 * S) * 2, 0) + hit(c, hx - 34 * S, hy - 96 * S, hx + 34 * S, hy + 12 * S) * 3 + (TOSS.ch ? hit(c, hx - 120 * S, hy - 175 * S, hx + 120 * S, hy - 40 * S) : 0); /* 주인공 몸 + 옆 '연속 ×N' */
  let best = C[0], bc = 1e18; for (const c of C) { const v = cost(c); if (v < bc - 1) { bc = v; best = c; } if (!v) break; } return best; }
/* r18 큰 장면 거리 숫자: 작은 짙은 알약 대신 엽서처럼 큰 숫자(거리 색 + 짙은 굵은 테두리 + 'm' 작게 + 위에 '섬 밖으로 날리기'). 화면 좌표로 그려 화면 안·위 메뉴·보스 띠·아래 단추를 피함 */
function tossNumBig(m, sx, sy, sc, n, pop) { const M = x.getTransform(), dp = lay.dpr, cw = lay.cw, ch = lay.ch, Zs = M.a / dp, ex = (M.a * sx + M.e) / dp, ey = (M.d * (sy - 22 * sc) + M.f) / dp, touch = TOUCH.on;
  const F = Math.round((touch ? 46 : 64) * pop), d = m.tossD, col = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff', ns = String(n), sub = '섬 밖으로 날리기';
  x.save(); x.setTransform(dp, 0, 0, dp, 0, 0); x.lineJoin = 'round'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = `900 ${F}px system-ui`; const wn = x.measureText(ns).width; x.font = `900 ${Math.round(F * .55)}px system-ui`; const wu = x.measureText('m').width, W = wn + wu + 4, r = 26 * sc * Zs;
  const [hx0] = heroScr(cw, ch); let side = ex >= hx0 ? (ex + r + 12 + W < cw - 16 ? 1 : -1) : (ex - r - 12 - W > 12 ? -1 : 1), /* r19: 숫자는 주인공 반대쪽(주인공 몸을 덮지 않게) */ X0 = side > 0 ? ex + r + 12 : ex - r - 12 - W; X0 = clamp(X0, 12, cw - 16 - W);
  const top = Math.max(ch * .075 + 50, G.bossBandR ? G.bossBandR[1] + 6 : 0) + F * .95, bot = ch - (touch ? 104 : 118); let Y = clamp(ey + F * .35, top, Math.max(top, bot)); /* 글자 밑줄 기준 */ { const R = fkcRect(); if (R && X0 < R[0] + R[2] && X0 + W > R[0] && Y > R[1] && Y - F * 1.25 < R[1] + R[3]) X0 = Math.min(cw - 16 - W, R[0] + R[2] + 12); } /* r28 스토어 05 '갈래 카드가 큰 거리 숫자를 덮음': 카드 오른쪽으로 */
  const T2 = (s, X, Y, f, lw, c) => { x.font = f; x.lineWidth = lw; x.strokeStyle = 'rgba(18,12,34,.92)'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
  x.globalAlpha = .45; x.fillStyle = '#120c22'; x.font = `900 ${F}px system-ui`; x.fillText(ns, X0 + 2, Y + 5); x.globalAlpha = 1; /* 그늘 */
  T2(ns, X0, Y, `900 ${F}px system-ui`, F * .17, col); T2('m', X0 + wn + 4, Y, `900 ${Math.round(F * .55)}px system-ui`, F * .12, col);
  T2(sub, X0 + 2, Y - F * .86, `800 ${Math.round(F * .26)}px system-ui`, 4, '#cfe8ff'); x.restore(); TVB = { n: G.drawN, r: [X0 - 8, Y - F * 1.2, W + 16, F * 1.45] }; /* r26: 작은 거리표가 피하도록 화면 칸을 적어 둠(4zw tossTag) */ }
let TVB = null;
/* r18 구름 물보라 고리: 떨어진 자리에서 구름 덩이들이 둥글게 퍼짐(아래 짙은 그늘 덩이 + 위 흰 덩이) */
function tossCloudRing(T, L2, col) { const k = Math.min(1, T.st / L2), R = 36 + Math.sqrt(k) * 250, al = Math.max(0, 1 - k * 1.05), N = 20; if (al <= 0) return; x.save();
  for (let ps = 0; ps < 2; ps++) { x.fillStyle = ps ? '#ffffff' : 'rgba(110,140,185,.85)'; x.globalAlpha = al * (ps ? .95 : .7); for (let i = 0; i < N; i++) { const a = i / N * TAU + k * .4, r = (14 + (i * 7 % 3) * 6) * (1 + k * 1.3), px = T.px + Math.cos(a) * R, py = T.py + Math.sin(a) * R * .34; x.beginPath(); x.arc(px, py + (ps ? 0 : 5), r, 0, TAU); x.fill(); } }
  x.globalAlpha = al * .9; x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.ellipse(T.px, T.py, R * .82, R * .28, 0, 0, TAU); x.stroke(); x.restore(); }
/* r18 '연속 날리기를 따로 한 박자로': 주인공 옆에 '×N' — 날릴 때마다 구름 패가 한 장씩 쌓이고 숫자가 커짐(2.4초 뒤 사라짐). 줄줄이(날아가는 적이 다른 적을 밀어 떨어뜨림)면 이름이 바뀜 */
/* 주인공 발 화면 위치(흔들림 빼고) */
function heroScr(cw, ch) { const Z = lay.Z * camZ(), [cx, cy] = iso(G.cam[0], G.cam[1]), [hx0, hy0] = iso(G.P.x, G.P.y); return [cw / 2 + (hx0 - cx) * Z, ch / 2 + (hy0 - cy) * Z - 30 * Z]; }
function tchDraw(cw, ch) { const C = TOSS.ch; if (!C || !G || PANEL) return; const now = performance.now(), k = (now - C.t0) / 1000; if (k > 2.4 || C.n < 2) { TOSS.ch = null; return; }
  const S = clamp(Math.min(cw, ch * 1.8) / 900, .75, 1.2) * hudK(cw, ch), [hx, hy] = heroScr(cw, ch);
  const n = C.n, col = n >= 5 ? '#ff8ad8' : n >= 3 ? '#ffd166' : '#bfe8ff', FS = Math.round((30 + Math.min(n, 8) * 4) * S), pop = k < .15 ? 1.55 - k / .15 * .55 : 1, a = Math.min(1, (2.4 - k) * 5), lab = '연속 날리기'; /* r19: 이름 하나로(연속 = 4초 안에 20m 넘게 잇달아 날림). 줄줄이(날린 적이 다른 적을 밀어 떨어뜨림)는 아래 작은 꼬리표 */
  const fm = TOSS.cam && TOSS.cam.toss && TOSS.cam._scr, sd = fm && fm[0] < hx ? 1 : -1, X = clamp(hx + sd * 64 * S, 70 * S + 12, cw - 90 * S), Y = clamp(hy - 92 * S, ch * .2 + FS, ch * .66); /* 주인공 왼쪽 위(화면 안) · r19: 날아가는 적이 왼쪽이면 오른쪽 위(거리 숫자·적과 안 겹치게) */
  x.save(); x.globalAlpha = a; x.translate(X, Y); x.lineJoin = 'round';
  const nc = Math.min(n, 8), cwd = 46 * S, chh = 12 * S; for (let i = 0; i < nc; i++) { const top = i === nc - 1, dy = -i * 7 * S - (top ? (1 - Math.min(1, k / .15)) * 22 * S : 0); x.fillStyle = 'rgba(18,12,34,.85)'; rr(-cwd / 2 - 2, 18 * S + dy - 2, cwd + 4, chh + 4, chh / 2 + 2); x.fill(); x.fillStyle = i % 2 ? '#ffffff' : col; rr(-cwd / 2, 18 * S + dy, cwd, chh, chh / 2); x.fill(); } /* 쌓이는 구름 패 */
  const ty = 18 * S - (nc - 1) * 7 * S - 8 * S; x.save(); x.translate(0, ty); x.scale(pop, pop); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `900 ${FS}px system-ui`; x.lineWidth = FS * .17; x.strokeStyle = 'rgba(18,12,34,.92)'; x.strokeText(`×${n}`, 0, 0); x.fillStyle = col; x.fillText(`×${n}`, 0, 0);
  x.font = `800 ${Math.round(12 * S)}px system-ui`; x.lineWidth = 4; x.strokeText(lab, 0, -FS * .86); x.fillStyle = '#ffffff'; x.fillText(lab, 0, -FS * .86); x.restore();
  if (C.chain) { const t = '+ 줄줄이 날리기', cy = 18 * S + chh + 16 * S; x.font = `800 ${Math.round(11 * S)}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + 16 * S; x.fillStyle = 'rgba(18,12,34,.88)'; rr(-w / 2, cy - 9 * S, w, 18 * S, 9 * S); x.fill(); x.fillStyle = '#bfe8ff'; x.fillText(t, 0, cy + .5); } x.restore(); }
// 큰 장면 동안 위아래 영화 띠(화면 글씨 밑에 깔림 · 엽서에는 안 찍힘)
function tmoBars() { const on = tossMo() && !PANEL; TMO.bar = clamp((TMO.bar || 0) + (on ? 1 : -1) / 60 * 5, 0, 1); if (!TMO.bar) return; const { cw, ch } = lay, h = ch * .075 * (1 - (1 - TMO.bar) ** 2);
  x.fillStyle = 'rgba(12,8,22,.82)'; x.fillRect(0, 0, cw, h); x.fillRect(0, ch - h, cw, h); }
/* ---------- 엽서 ---------- */
/* r21: 엽서 맨 위 게임 이름. 스토어 사진에서만 디버그 __sky.brand('Galefall')로 바꿈(영어 이름 확정 전 'Broken Sky'가 스팀에 이미 있음). 보통 놀이·사이트 제목은 그대로 */
const PCB = { s: null };
const PCARD = { want: null, now: 0, shot: null, meta: null, ready: 0, until: 0 }, PCV = { sel: null }, PC_KEY = 'sky_pc';
// tossFx에서(큰 장면 적): 꼭대기를 지난 첫 프레임(1.05초, r19)을 찍을 프레임으로 표시하고 화면 위치를 적어 둠
function tmoGrabMark(m, sx, sy) { const W = PCARD.want; if (!W || W.m !== m || PCARD.now || m.at < 1.05) return; /* r19: 꼭대기를 지나 섬 끝 밖·구름 바다 위로 나간 때 */ const T = x.getTransform(), P = G.P, [hx, hy] = iso(P.x, P.y), Z = T.a / lay.dpr;
  PCARD.now = { ex: T.a * sx + T.e, ey: T.d * (sy - 20 * tossSc(m)) + T.f, hx: T.a * hx + T.e, hy: T.d * (hy - 40) + T.f, Z }; }
// 화면 글씨(HUD)를 그리기 직전에 부름: 표시된 프레임이면 주인공+적이 들어가게 16:9로 잘라 둠
function pcGrab() { const N = PCARD.now; if (!N || !PCARD.want) return; const c0 = x.canvas, dp = lay.dpr, CW = c0.width, CH = c0.height;
  /* r19 엽서 틀: 날아가는 적은 엽서 가운데 위쪽(글씨 자리 밖: 왼쪽 아래 거리·위 제목·오른쪽 아래 우표)에, 주인공과 섬 끝도 같이 들어가게 */
  const dx = N.ex - N.hx, dy = N.ey - N.hy, ue = .5 + .17 * (dx >= 0 ? 1 : -1), ve = .36;
  let h = Math.max(dy < 0 ? -dy / .42 : dy / .2, 300 * dp), w = Math.max(Math.abs(dx) * 2 + 160 * dp, h * 16 / 9, 640 * dp); w = Math.min(w, CW); h = w * 9 / 16; if (h > CH) { h = CH; w = h * 16 / 9; }
  const sx = clamp(N.ex - ue * w, 0, CW - w), sy = clamp(N.ey - ve * h, 0, CH - h), k = Math.min(1, 1280 / w), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); try { c.getContext('2d').drawImage(c0, sx, sy, w, h, 0, 0, c.width, c.height); } catch (e) { PCARD.now = 0; PCARD.want = null; return; }
  PCARD.shot = c; PCARD.meta = PCARD.want; PCARD.meta.m = null; PCARD.want = null; PCARD.now = 0; PCARD.ready = 1; PCARD.until = performance.now() + 12000; }
// 엽서 단추(도장 아래). 누르면 pcOpen
function pcBtn(X, Y, S) { if (!PCARD.ready || performance.now() > PCARD.until || PANEL) return; const touch = TOUCH.on, h = touch ? Math.max(44, 40 * S) : 32 * S, /* r1fix: 휴대폰 44px 이상 */ s = touch ? '엽서 남기기' : '엽서 남기기 (P)';
  x.save(); x.font = `800 ${Math.round(14 * S)}px system-ui`; const w = x.measureText(s).width + 52 * S, X0 = X - 10 * S, pu = .5 + .5 * Math.sin(performance.now() / 180);
  x.fillStyle = 'rgba(255,248,232,.95)'; rr(X0, Y, w, h, h / 2); x.fill(); x.lineWidth = 2 + pu * 1.5; x.strokeStyle = '#ffb347'; x.stroke();
  const cx = X0 + 20 * S, cy = Y + h / 2; x.fillStyle = '#3a2a40'; rr(cx - 10 * S, cy - 7 * S, 20 * S, 14 * S, 3 * S); x.fill(); x.fillRect(cx - 4 * S, cy - 10 * S, 8 * S, 4 * S); /* 사진기 그림(그림 글자 대신) */
  x.fillStyle = '#fff8e8'; x.beginPath(); x.arc(cx, cy, 4.5 * S, 0, TAU); x.fill(); x.fillStyle = '#3a2a40'; x.beginPath(); x.arc(cx, cy, 2.5 * S, 0, TAU); x.fill();
  x.fillStyle = '#3a2a40'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, X0 + 36 * S, cy + 1); x.restore(); BTN.push({ k: 'pcard', x: X0, y: Y, w, h }); }
function pcOpen() { if (!PCARD.ready || !PCARD.shot) return; PCARD.ready = 0; let u = ''; try { u = pcMake(PCARD.shot, PCARD.meta); } catch (e) { u = ''; } if (!u) return;
  const L = pcList(); L.unshift({ u, d: PCARD.meta.d, at: Date.now() }); pcStore(L); PCV.sel = 0; tone(1320, .08, 'square', .06); noise(.08, .2, 3000, 1); openPanel('jr'); }
// 엽서 한 장 그리기(960×540 JPEG). 화면 그림 + 테두리 + 게임 이름 + 거리 + 직업·엮기 + 오늘 순위 + 우표
function pcMake(shot, M) { const W = 960, H = 540, c = document.createElement('canvas'), S2 = typeof SHOT !== 'undefined' && SHOT ? 2 : 1; /* r31 스토어 08 '엽서가 흐림(늘린 그림)': 사진 모드는 1920×1080으로 그림(같은 배치를 2배) */ c.width = W * S2; c.height = H * S2; const g = c.getContext('2d'); g.scale(S2, S2); g.imageSmoothingQuality = 'high';
  const T = (s, X, Y, f, col, al, sw) => { g.font = f; g.textAlign = al || 'left'; g.lineJoin = 'round'; g.lineWidth = sw || 7; g.strokeStyle = 'rgba(18,12,34,.9)'; g.strokeText(s, X, Y); g.fillStyle = col; g.fillText(s, X, Y); };
  g.fillStyle = '#bfe3ff'; g.fillRect(0, 0, W, H); if (shot) { const k = Math.max(W / shot.width, H / shot.height), dw = shot.width * k, dh = shot.height * k; g.drawImage(shot, (W - dw) / 2, (H - dh) / 2, dw, dh); }
  let gr = g.createLinearGradient(0, 0, 0, H * .3); gr.addColorStop(0, 'rgba(16,12,32,.6)'); gr.addColorStop(1, 'rgba(16,12,32,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .3);
  gr = g.createLinearGradient(0, H * .52, 0, H); gr.addColorStop(0, 'rgba(16,12,32,0)'); gr.addColorStop(1, 'rgba(16,12,32,.8)'); g.fillStyle = gr; g.fillRect(0, H * .52, W, H * .48);
  g.strokeStyle = '#fffaf0'; g.lineWidth = 20; g.strokeRect(10, 10, W - 20, H - 20); g.strokeStyle = M.c || '#ffd166'; g.lineWidth = 3; g.strokeRect(26, 26, W - 52, H - 52);
  T(PCB.s || '끊어진 하늘', 46, 76, '900 36px system-ui', '#ffffff'); T('섬 밖으로 날리기', 48, 106, '800 18px system-ui', '#cfe8ff', 'left', 5);
  const bd = M.rec ? (M.rk ? `새 기록 · 오늘 ${M.rk}위` : '새 기록!') : M.rk ? `오늘 ${M.rk}위` : '';
  if (bd) { g.font = '900 24px system-ui'; const bw = g.measureText(bd).width + 36, bx = W - 46 - bw; g.fillStyle = '#ffd166'; g.beginPath(); g.roundRect ? g.roundRect(bx, 46, bw, 44, 22) : g.rect(bx, 46, bw, 44); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a2410'; g.stroke(); g.fillStyle = '#3a2410'; g.textAlign = 'center'; g.fillText(bd, bx + bw / 2, 77); }
  T(`${M.d}m`, 44, H - 86, '900 110px system-ui', M.c || '#ffd166', 'left', 10);
  T(M.by ? `${M.cls} · ${M.by}` : M.cls, 50, H - 46, '800 26px system-ui', '#ffffff', 'left', 6);
  { const sx = W - 150, sy = H - 168, sw = 104, sh = 124; g.save(); g.translate(sx + sw / 2, sy + sh / 2); g.rotate(.06); g.translate(-sw / 2, -sh / 2); /* 우표 */
    g.fillStyle = '#fff8e8'; g.fillRect(0, 0, sw, sh); g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= 8; i++) { for (const [a, b] of [[i * sw / 8, 0], [i * sw / 8, sh], [0, i * sh / 8], [sw, i * sh / 8]]) { g.beginPath(); g.arc(a, b, 4.5, 0, TAU); g.fill(); } } g.globalCompositeOperation = 'source-over';
    g.fillStyle = M.c || '#7fd1ff'; g.fillRect(9, 9, sw - 18, sh - 40); g.fillStyle = '#ffffff'; for (const [a, b, r] of [[34, 52, 14], [52, 44, 18], [72, 54, 13], [52, 58, 14]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }
    g.fillStyle = '#3a2a40'; g.font = '800 13px system-ui'; g.textAlign = 'center'; g.fillText((M.day || '').replace(/-/g, '.'), sw / 2, sh - 12); g.restore(); }
  if (S2 > 1) { PCARD.big = c; return c.toDataURL('image/jpeg', .92); } let u = c.toDataURL('image/jpeg', .8); if (u.length > 170e3) u = c.toDataURL('image/jpeg', .6); return u; }
function pcList() { try { const L = JSON.parse(localStorage.getItem(PC_KEY) || '[]'); return Array.isArray(L) ? L.filter(p => p && typeof p.u === 'string' && p.u.startsWith('data:image/')) : []; } catch (e) { return []; } }
function pcStore(L) { L = L.slice(0, 5); while (L.length) { try { localStorage.setItem(PC_KEY, JSON.stringify(L)); return; } catch (e) { L.pop(); } } }
function pcSave(p) { const a = document.createElement('a'); a.href = p.u; a.download = `broken-sky-${p.d}m.jpg`; document.body.appendChild(a); a.click(); a.remove(); toast('엽서를 저장했어요'); }
function pcCopy(p) { const png = new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => b ? ok(b) : no(), 'image/png'); }; im.onerror = no; im.src = p.u; });
  const share = () => png.then(b => { const f = new File([b], `broken-sky-${p.d}m.png`, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }); throw 0; });
  if (navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]).then(() => toast('엽서를 복사했어요 · 붙여 넣어 보내요')).catch(() => share().catch(() => toast('복사가 안 돼요 · 저장을 눌러 주세요')));
  else share().catch(() => toast('복사가 안 돼요 · 저장을 눌러 주세요')); }
// 여정 창(4zi-journey jrHtml): 방금 찍은(또는 고른) 엽서 크게 / 아래에 마지막 5장
function pcView(X) { const L = pcList(), i = PCV.sel, p = L[i]; PCV.sel = null; if (!p) return '';
  /* r29 스토어 08 '웹 같은 「Copy image」 단추': PC(마우스)에선 '엽서 저장 · 클립보드에 복사'로, 휴대폰은 그대로(복사·보내기 = 공유). 사진 모드(SHOT)에선 단추 없이 엽서만 크게 */
  const pc = !isTouch(), shot = typeof SHOT !== 'undefined' && SHOT, sv = pc ? `엽서 저장` : `저장`, cp = pc ? `클립보드에 복사` : `복사·보내기`, jn = `여정 · 엽서 ${L.length}장`;
  const BT = shot ? '' : `<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px"><button class="sk-b p" data-pc="save" data-i="${i}">${sv}</button><button class="sk-b g" data-pc="copy" data-i="${i}">${cp}</button><button class="sk-b" data-pc="back">${jn}</button><button class="sk-b" data-a="x">계속하기</button></div>`;
  return `<div class="sk-bx" style="max-width:${shot ? 1000 : 660}px;text-align:center">${X}<h3 style="margin:0 0 6px">날리기 엽서</h3><img src="${p.u}" alt="" style="display:block;margin:0 auto;max-width:100%;max-height:${shot ? 'min(74vh,560px)' : 'min(56vh,370px)'};border-radius:8px;box-shadow:0 3px 10px rgba(0,0,0,.35)">${BT}${TOAST.replace('position:sticky;bottom:0;margin-top:8px', 'position:absolute;left:14px;right:14px;bottom:12px;margin:0;pointer-events:none;z-index:2')}</div>`; } /* r23 '엽서 창 아래 빈 띠': 숨은 알림 칸(sticky)이 줄 하나만큼 자리를 먹었음 → 떠 있게 */
function pcHtml() { const L = pcList();
  return `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">날리기 엽서 <small style="color:#8a7458;font-weight:600">${L.length ? '누르면 크게 · 저장·복사' : '새 기록이나 150m 넘게 날리면 엽서를 남길 수 있어요'}</small></div>` + (L.length ? `<div style="display:flex;gap:6px;overflow-x:auto">${L.map((p, i) => `<img data-pc="v" data-i="${i}" src="${p.u}" alt="${p.d}m" style="height:62px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;border:2px solid #d8c8a8;cursor:pointer">`).join('')}</div>` : ''); }
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-pc]'); if (!t || !G) return; const a = t.dataset.pc, i = +t.dataset.i || 0, p = pcList()[i];
  if (a === 'v') { PCV.sel = i; openPanel('jr'); } else if (a === 'back') { PCV.sel = null; openPanel('jr'); } else if (a === 'save' && p) pcSave(p); else if (a === 'copy' && p) pcCopy(p); });
addEventListener('keydown', e => { if (e.code !== 'KeyP' || e.repeat || !G || PANEL || (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName))) return; if (PCARD.ready && performance.now() < PCARD.until) pcOpen(); });
/* 다른 파일 함수를 감싸서 이 파일 안에서만 고침(다른 작업과 겹치지 않게) */
{ const f = press; press = function (k, down) { if (k === 'pcard') { if (down) pcOpen(); return; } return f(k, down); }; }
{ const f = hud; hud = function () { pcGrab(); tmoBars(); return f.apply(this, arguments); }; } /* 엽서는 화면 글씨 없이 찍음 */
{ const f = wvFx; wvFx = function (k, m, base, mul) { if (m) { m.wvK = k; m.wvKt = G.t; } return f(k, m, base, mul); }; } /* 꼬리 색·엽서에 쓴 엮기 */
/* 큰 장면 동안 안내·할 일 줄·리본·화살표는 숨김 */
{ const f = questTracker; questTracker = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = tutDraw; tutDraw = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = funHud; funHud = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = ribbons; ribbons = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = goalArrow; goalArrow = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = hudTarget; hudTarget = function () { if (tossMo() || TMO.bn) return null; return f.apply(this, arguments); }; } /* 위쪽 적 이름 띠가 날아가는 적을 가리지 않게 */
{ const f = lootArrow; lootArrow = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
Object.assign(TOSS, { mo: TMO, pc: PCARD, tdr: TDR, pcMake, pcOpen, pcList, tossMo }); /* 시험용(__sky.toss()) */

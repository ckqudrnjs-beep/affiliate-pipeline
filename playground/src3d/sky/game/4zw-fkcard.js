/* ---------- 갈래 알림 카드 (r23 스팀 평가 '갈래가 메뉴 그림으로만 보이고, 싸움에서 무엇이 바뀌었는지 모른다') ----------
   ★ 넷째 갈래(기술마다 하나뿐, FORK2U)를 고른 기술을 쓰면 왼쪽에 작은 카드: 갈래 그림(F2G) · ★ 갈래 이름 · 기술 이름 · 한 줄 설명.
   같은 기술은 25초에 한 번만, 보이는 시간은 실제 시간 2.6초(performance.now). 창이 열렸으면 안 그림.
   또 섬 밖으로 날아가는 적이 둘 이상이면 카메라가 따라가지 않는 적 옆에도 작은 거리표(4z6 tossFx의 큰 거리 숫자는 하나뿐이라 '몇 m씩 날았는지' 안 보였음). */
const FKCD = { id: null, t0: 0, last: {}, pic: {} };
{ const f = castSkill; castSkill = function (i, echo) { const P = G.P, id = P.slots[i], cd0 = id ? P.cds[id] || 0 : 0, r = f.apply(this, arguments);
  if (!echo && id && id !== 'ult' && P.fork2 && P.fork2[id] === 3 && FORK2U[id] && F2G[id] && (P.cds[id] || 0) > cd0) { const now = performance.now(); if (now - (FKCD.last[id] || -1e9) > 25000) { FKCD.last[id] = now; FKCD.id = id; FKCD.t0 = now; } }
  return r; }; }
function fkcPic(P, s, sz) { const k = s.id + '|' + sz + '|' + f2El(P, s); return FKCD.pic[k] || (FKCD.pic[k] = f2Canvas(F2G[s.id], sz, ELEM[f2El(P, s)][1])); }
function fkcRect() { return FKCD.id && !PANEL ? FKCD.r : null; }
function fkcDraw() { if (!FKCD.id || PANEL) return; /* 큰 날리기 장면(tmoHide)에도 보임: 갈래가 날린 것이니 */ const P = G.P, s = skFind(P, FKCD.id); let age = (performance.now() - FKCD.t0) / 1000; if (!s) { FKCD.id = null; return; }
  if (age > 2.2 && age < 6 && G.mobs.some(m => m.toss && m.at < TOSS_LIFE - .2 && m.tossSk === s.name)) { FKCD.t0 = performance.now() - 2.2e3; age = 2.2; } /* 이 기술이 날린 적이 아직 날아가는 동안은 카드를 남김 */
  if (age > 2.6) { FKCD.id = null; return; }
  const { cw, ch } = lay, k = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) * optUi(), touch = TOUCH.on, F = FORK2U[s.id], ec = ELEM[f2El(P, s)][1];
  const a = Math.min(1, age / .18, (2.6 - age) / .35), sl = (1 - Math.min(1, age / .22)) * 30, W = Math.min(cw * .42, 300 * k), pic = 58 * k, pad = 9 * k, H = Math.max(pic, 72 * k) + pad * 2;
  const X = 14 * k - sl, Y = touch ? ch * .2 : ch * .34; FKCD.r = [X, Y, W + 14 * k, H]; /* r28: 큰 거리 숫자가 이 카드를 피함(4zp tossNumBig) */ x.save(); x.globalAlpha = a;
  x.fillStyle = 'rgba(24,16,30,.86)'; x.strokeStyle = ec; x.lineWidth = 2.5 * k; x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, 12 * k) : x.rect(X, Y, W, H); x.fill(); x.stroke();
  const c = fkcPic(P, s, Math.round(pic)); x.drawImage(c, X + pad, Y + pad, pic, pic);
  const tx = X + pad * 2 + pic, tw = W - (tx - X) - pad; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.font = `900 ${15 * k}px system-ui`; x.fillStyle = '#ffd166'; x.fillText(`★ ${F[0]}`, tx, Y + pad + 15 * k, tw);
  x.font = `700 ${11.5 * k}px system-ui`; x.fillStyle = ec; x.fillText(`${s.name} · 10레벨 갈래`, tx, Y + pad + 31 * k, tw);
  x.font = `600 ${11 * k}px system-ui`; x.fillStyle = '#e8dcc8'; { let y = Y + pad + 46 * k; for (const ln of r28Wrap(String(F[1]), tw, 3)) { x.fillText(ln, tx, y); y += 13 * k; } } /* r28 스토어 05 'you.'가 혼자 한 줄: 줄 길이를 고르게(4zz3-r28.js) */
  x.restore(); }
{ const f = hud; hud = function () { const r = f.apply(this, arguments); if (!G.noHud) fkcDraw(); return r; }; }
/* 여러 마리가 한꺼번에 날아가면 따라가지 않는 적에도 작은 거리표 */
function fkcMany() { let n = 0; for (const m of G.mobs) if (m.toss && m.at < TOSS_LIFE - .3) n++; return n >= 2; }
function tossTag(m, sx, sy, sc, Z) { if (m === TOSS.cam || !m.toss || !m.tossD || (typeof PCARD !== 'undefined' && (PCARD.now || PCARD.want && PCARD.want.m && PCARD.want.m.at >= .85)) /* 엽서로 찍힐 프레임 즈음엔 안 그림 */ || m.at > TOSS_LIFE - .3 || !fkcMany() || m.tossD < 20) return; /* r28 '0m·9m 거리표가 싸움 속에 남음': 섬 밖으로 못 나간 짧은 날림엔 거리표 없음 */
  const q = Math.min(1, m.at / .9), n = Math.round(m.tossD * (1 - (1 - q) ** 3)), s = `${n}m`, fs = 17 / Z; if (n < 10) return; /* 세기 시작(0m)은 안 그림 */
  x.save(); x.globalAlpha = 1; /* r28 스토어 07 '387m가 흐려져 적 밑에 묻힘': 사라질 때 옅게 하지 않고(흐린 글씨 금지) 끝나면 바로 안 그림 */ x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${fs}px system-ui`;
  let ty = sy - 44 * sc - 6 / Z; { const M = x.getTransform(), dp = lay.dpr || 1, X = (M.a * sx + M.c * ty + M.e) / dp; let Y = (M.b * sx + M.d * ty + M.f) / dp;
    { const B = TVB && TVB.n === G.drawN && TVB.r, Zs = Math.hypot(M.a, M.b) / dp || 1, hw = x.measureText(s).width * Zs / 2 + 6, hh = fs * Zs * .6 + 4; if (B && X + hw > B[0] && X - hw < B[0] + B[2] && Y + hh > B[1] && Y - hh < B[1] + B[3]) { const Y2 = B[1] - hh - 2; ty += (Y2 - Y) / Zs; Y = Y2; } } /* r26 스토어 05 '172m 거리표가 큰 거리 숫자(섬 밖으로 날리기)에 겹침' → 큰 숫자 칸 위로 비킴(위가 막히면 아래 조건에서 안 그림) */
    if (X > lay.cw - 280 && Y < 280 || Y < 70 || X < 20 || X > lay.cw - 20) { x.restore(); return; }  { const hw = x.measureText(s).width / 2 + 4 / Z, Q = lblPut(sx, ty + fs * .6, hw, fs * 1.2); if (!Q) { x.restore(); return; } sx = Q[0]; ty = Q[1] - fs * .6; } /* r28: 땅 글씨 칸(lblPut)을 거쳐 HUD·이름표·주인공과 안 겹치게 */ } /* 위 메뉴·작은 지도와 겹치면 안 그림 */ /* 몸 그림보다 먼저 그려지니 몸 위로 넉넉히 */ x.lineWidth = 5 / Z; x.strokeStyle = 'rgba(25,18,40,.9)'; x.strokeText(s, sx, ty); x.fillStyle = m.tossD >= 140 ? '#ffd166' : m.tossD >= 80 ? '#bfe8ff' : '#ffffff'; x.fillText(s, sx, ty); x.restore(); }

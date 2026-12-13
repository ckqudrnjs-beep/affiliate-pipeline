/* ---------- 4zzzk-r4fix.js — 장르 1위 기준 비평 4라운드 고침 (12/13) ----------
   1) 휴대폰 가로 하늘길 지도: 섬 밑 글씨 이름표(7~9px로 작음)를 빼고 그림만 남김. 섬을 누르면 지도 아래 정보 카드(이름·목표·보상, 13px 이상)가 바뀌고,
      같은 섬을 한 번 더 누르거나 카드의 '여기로 가기'를 누르면 감. 처음엔 갈 수 있는 첫 섬이 골라져 있음. '지금 여기' 글씨·말풍선도 휴대폰에선 뺌.
   2) 다음 비평이 확인할 수 있는 시험 고리(#skydebug 에서만):
      __sky.r3().hk.npcFight()  마을 사람 바로 옆에 적을 세우고 그 적을 누를 화면 좌표 {x,y} 를 돌려줌(카메라가 움직이니 0.5초 뒤 __sky.r3().hk.npcXY() 로 다시 물어 누름)
      __sky.r3().hk.wake()      레벨업과 같은 길(gainXp)로 바람 깨침 레벨을 올림 — 곁에 깨어 있는 적 셋을 두어 미룸(알림 → 조용해지면 창)을 거침
      __sky.hk.shop()           상점 창을 엶
      __sky.hk.firstLoot(o)     1장 새 캐릭터 곁에 약한 적 하나(누를 좌표를 돌려줌). o.rare 면 그 적이 손본 장비를 하나 더 떨어뜨려 첫 전리품 빛기둥 길을 꼭 탐
   3) 휴대폰 보스 띠가 떠 있을 때 알림(예: '이 장 적은 …에 약해요')은 왼쪽 상태 칸과 오른쪽 할 일 목록 사이 가운데에, 그 폭 안에서 줄바꿈.
   4) 장 도착: 흰 넘김 장면은 실제 시간으로 흐르고(멈춘 창 뒤에서도 1.2초에 끝남), 도착 말 걸기 창은 넘김이 끝난 뒤에 열림.
   5) 맞는 맛(그림만): 맞은 적이 밀리는 그림 +30%, 맞은 쪽 반대로 8° 기울기 0.1초. 판정 자리는 그대로.
   6) PC 하늘길 지도: 이름표 사이 6px 이상(가까우면 아래로 비키고, 작은 목표 이름표는 뺌).
   끄개: #skydebug-r4off 또는 __sky.r4().off = 1. 피해·체력·드롭·점수·저장·적 수·난이도는 바꾸지 않는다(시험 고리의 손본 장비는 디버그에서만). */
const ZK = { off: /r4off/.test(location.hash), sel: null, sL: 0, qc: null, bound: 0 };
const zkPhoneMap = () => !ZK.off && innerHeight < 520 && !(DZ.wide && DZ.wide());

/* ---- 1·6) 하늘길 지도 ---- */
const ZKL = { go: '여기로 가기', rw: '보상', ob: '목표', tap: '섬을 누르면 여기에 보여요 · 한 번 더 누르면 가요' };
function zkNode() { const S = RN.S, N = rnNodes(), av = rnAvail(); let n = ZK.sel != null ? N[ZK.sel] : null; if (!n || ZK.selF !== S.f) { ZK.tap = null; n = av[0] || N.find(q => q.t === 'boss') || N[0]; ZK.sel = n ? n.id : null; ZK.selF = S.f; } return n; }
function zkCard() { const S = RN.S, n = zkNode(); if (!n) return ''; const av = rnAvail().some(q => q.id === n.id), done = (S.path[S.f] || []).includes(n.id), B = n.t === 'boss' && typeof RN3B !== 'undefined' && RN3B[S.f];
  const nm = B ? ((typeof RN3BN !== 'undefined' && RN3BN[B.spr]) || B.name || RNT.boss) : RNT[n.t], st = S.at === n.id ? DZL.here : av ? DZL.can : done ? DZL.past : DZL.far, o = dzObj(n);
  const ob = o ? `${o.n}${o.d ? ` — ${o.d}` : ''}` : (B ? B.sub : DZT2[n.t]);
  return `<div class="zkcard" style="--c:${DZTC[n.t] || '#ece3d3'}"><div class="zkc1"><b>${dzEsc(nm)}</b><em class="${av ? 'on' : ''}">${dzEsc(st)}</em>${ZK.tap == null ? `<small>${dzEsc(ZKL.tap)}</small>` : ''}</div>`
    + `<div class="zkc2"><span>${dzEsc(ZKL.ob)}</span>${dzEsc(ob)}</div><div class="zkc2"><span>${dzEsc(ZKL.rw)}</span>${dzEsc(DZT[n.t])}</div>`
    + (av ? `<button class="zkgo" data-r="go" data-n="${n.id}">${dzEsc(ZKL.go)}</button>` : '') + `</div>`; }
function zkPost() { const svg = panel.querySelector('.dzr svg.dzmap'); if (!svg) return;
  if (zkPhoneMap()) { /* 글씨 이름표를 뺌(섬 표지 '?' 같은 그림 속 글자는 둠) */
    for (const t of [...svg.querySelectorAll('text')]) { if (t.closest('.dzn')) { t.remove(); continue; } const g = t.parentNode; if (!g || g === svg) { t.remove(); continue; }
      if (g.querySelector('image')) { const p = t.previousElementSibling; if (p && p.tagName === 'rect') p.remove(); t.remove(); } else g.remove(); }
    const vb = svg.viewBox.baseVal; if (vb && vb.height > 400 && vb.y === 0) svg.setAttribute('viewBox', `0 34 ${vb.width} ${vb.height - 70}`); /* 아래 구름 띠·위 빈 하늘을 잘라 지도를 크게 */
    const n = zkNode(); svg.querySelectorAll('.dzn').forEach(el => el.classList.toggle('zksel', n && +el.dataset.tip === n.id));
    const wrap = panel.querySelector('.dzwrap'); if (wrap) { const old = panel.querySelector('.zkcard'); if (old) old.remove(); wrap.insertAdjacentHTML('afterend', zkCard()); }
    return; }
  zkSpace(svg); }
/* PC: 이름표 사이 6px 이상 — 큰 이름표(뒤에 그려진 것)는 아래로 비키고, 작은 목표 이름표는 가까우면 뺌 */
function zkSpace(svg) { const G6 = 6, all = [...svg.querySelectorAll(':scope > g[pointer-events="none"]')].filter(g => g.querySelector('text')), gs = all.filter(g => !g.querySelector('image'));
  if (gs.length < 2) return; const sr = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = vb && vb.width ? sr.width / vb.width : 1; if (!(k > 0)) return;
  const big = gs.filter(g => g.querySelector('rect') && +g.querySelector('rect').getAttribute('height') > 20), small = gs.filter(g => !big.includes(g)), put = all.filter(g => g.querySelector('image')).map(g => g.getBoundingClientRect());
  const near = (a, b) => a.left < b.right + G6 && a.right > b.left - G6 && a.top < b.bottom + G6 && a.bottom > b.top - G6, mv = (r, dx, dy) => ({ left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy });
  for (const g of big) { const r = g.getBoundingClientRect(), Q = [[0, 0]], seen = new Set(); let best = null;
    for (let t = 0; t < 40 && Q.length; t++) { const [dx, dy] = Q.shift(), key = Math.round(dx) + ',' + Math.round(dy); if (seen.has(key)) continue; seen.add(key); const c = mv(r, dx, dy);
      if (c.right > sr.right - 2 || c.bottom > sr.bottom - 2) continue; const hit = put.find(q => near(c, q)); if (!hit) { best = [dx, dy]; break; }
      Q.push([dx, dy + hit.bottom + G6 + .5 - c.top], [dx + hit.right + G6 + .5 - c.left, dy]); Q.sort((p, q) => Math.hypot(p[0], p[1] * 1.3) - Math.hypot(q[0], q[1] * 1.3)); }
    if (!best) best = [0, 0]; if (best[0] || best[1]) g.setAttribute('transform', `translate(${(best[0] / k).toFixed(1)} ${(best[1] / k).toFixed(1)})`); put.push(mv(r, best[0], best[1])); }
  for (const g of small) { const r = g.getBoundingClientRect(); if (put.some(q => near(r, q))) { g.remove(); continue; } put.push(r); } }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments); try { if (!ZK.off && RN.ui && RN.ui.k === 'map' && panel) { zkPost(); zkBind(); } } catch (e) { console.warn(e); } return r; }; }
function zkBind() { if (ZK.bound) return; ZK.bound = 1;
  window.addEventListener('click', e => { if (!zkPhoneMap() || !RN.ui || RN.ui.k !== 'map' || !panel.contains(e.target)) return; const el = e.target.closest && e.target.closest('svg.dzmap .dzn'); /* 판 창 단추(rnBind)가 panel 붙잡기에 먼저 걸려 있어 window 붙잡기로 앞섬 */ if (!el) return; const id = +el.dataset.tip; if (!(id >= 0)) return;
    if (ZK.tap === id && el.classList.contains('av')) return; /* 고른 섬을 한 번 더: 원래대로 감 */
    e.stopPropagation(); e.preventDefault(); ZK.sel = id; ZK.tap = id; ZK.selF = RN.S.f; try { sfx('click'); } catch (er) {} rnRender(); }, true); }

/* ---- 3) 휴대폰 보스 띠 아래 알림: 상태 칸과 할 일 목록 사이 ---- */
{ const f = hudStat; hudStat = function (cw, ch, s) { const r = f.apply(this, arguments); ZK.sL = Math.max(+r || 0, TOUCH.on ? 10 + SAFE_L() + 35 * s * 4.4 : 0); return r; }; }
{ const f = questTracker; questTracker = function () { const cc = cloudCard; let got = null; cloudCard = function (X, Y, w, h) { if (!got) got = [X, Y, w, h]; return cc.apply(this, arguments); };
  try { return f.apply(this, arguments); } finally { cloudCard = cc; ZK.qc = got ? got.concat([G.drawN]) : null; } }; }
{ const f = msgDraw; msgDraw = function (m, cx, y, mw, s) { if (ZK.off || !TOUCH.on || !G || !G.bossBandR || !ZK.qc) return f.apply(this, arguments);
  const q = ZK.qc, L = ZK.sL + 8, R = q[0] - 8; if (y > q[1] + q[3] || cx + mw / 2 < R || R - L < 140) return f.apply(this, arguments);
  return f.call(this, m, (L + R) / 2, y, Math.min(mw, R - L - 24), s); }; }

/* ---- 4) 장 도착: 넘김은 실제 시간, 도착 말 걸기는 넘김 뒤 ---- */
{ const f = drawTrans; drawTrans = function () { const T = G.trans; if (ZK.off || !T) return f.apply(this, arguments); const now = performance.now(); if (!T.zk0) T.zk0 = now - T.t * 1000;
  T.t = Math.max(T.t, (now - T.zk0) / 1000); const r = f.apply(this, arguments); if (T.t > 1.2 && G.trans === T) G.trans = null; return r; }; }
{ const f = talk; talk = function (id, auto) { if (!ZK.off && auto === true && G && G.trans) { const g = G, t0 = performance.now(), a = arguments, me = this;
    const w = () => { if (G !== g) return; if (G.trans && performance.now() - t0 < 4000) { setTimeout(w, 120); return; } setTimeout(() => { if (G === g) f.apply(me, a); }, 150); }; setTimeout(w, 120); return; }
  return f.apply(this, arguments); }; }

/* ---- 5) 맞는 맛: 밀림 +30% · 8° 기울기 0.1초(그림만) ---- */
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments), H = m && m.ziH; if (ZK.off || !H || m.dead || m.toss || m.fl || (typeof ziCalm === 'function' && ziCalm())) return r;
  const k = (performance.now() - H.t0) / 1000; if (k > .22) return r; const push = (k < .05 ? k / .05 : 1 - (k - .05) / .17), e = push * push * (3 - 2 * push), big = m.D.boss || m.D.mini ? .35 : 1, [ix, iy] = iso(H.dx * .09 * big * e, H.dy * .09 * big * e);
  r[0] += ix; r[1] += iy; if (k < .1) { const sx = Math.sign(iso(H.dx, H.dy)[0]) || 1, u = k < .02 ? k / .02 : 1 - (k - .02) / .08; r[4] += sx * (8 * Math.PI / 180) * u * (m.D.boss ? .4 : 1); } return r; }; }

/* ---- 2) 시험 고리 ---- */
function zkScr(m) { const V = view(), [sx, sy] = iso(m.x, m.y), Z = V.Z; return { x: Math.round(V.ox + sx * Z), y: Math.round(V.oy + sy * Z - 22 * Z) }; }
const zkWeak = () => (G.mobs.filter(m => !m.dead && !m.D.boss && !m.D.mini && !m.D.big && !m.elite).sort((a, b) => a.lv - b.lv)[0] || {}).t || Object.keys(MOBDEF).find(k => !MOBDEF[k].boss && !MOBDEF[k].mini);
function zkNpcFight(id) { const Wd = G.Wd, P = G.P; if (!Wd.npcAt) return 'no npc here'; id = id || Object.keys(Wd.npcAt)[0]; const [nx, ny] = Wd.npcAt[id];
  const t = zkWeak();
  let mx = nx + .9, my = ny + .2; for (const [ax, ay] of [[.9, .2], [.2, .9], [-.9, .2], [.2, -.9], [.7, .7]]) if (walk(Wd, nx + ax, ny + ay)) { mx = nx + ax; my = ny + ay; break; }
  P.x = nx - 2.4; P.y = ny + 1.6; if (!walk(Wd, P.x, P.y)) { P.x = nx + 2; P.y = ny + 2; } P.path = null; P.goal = null; P.tgt = null; G.cam = [P.x, P.y];
  const m = mkMob(t, mx, my, Math.max(1, P.lv), 0); m.st = 'idle'; G.mobs.push(m); ZK.npcMob = m;
  const V = view(), [sx, sy] = iso(nx, ny); return Object.assign(zkScr(m), { npc: { id, x: Math.round(V.ox + sx * V.Z), y: Math.round(V.oy + sy * V.Z - 22 * V.Z) }, hp: m.hp, mob: m.t }); }
/* 카메라가 따라와 자리 잡은 뒤(0.5초쯤) 다시 물으면 정확한 좌표 */
function zkNpcXY() { const m = ZK.npcMob; if (!m || m.dead) return null; const V = view(), n = G.Wd.npcAt && G.Wd.npcAt.chief; return Object.assign(zkScr(m), { hp: m.hp }); }
function zkWake() { const P = G.P; if (!GWA[P.cls]) return 'no awakening for this class'; const L = GW_AWL[0], F = gwF(P); delete F.aw[L]; P.lv = L - 1; P.xp = 0; calc(P); G.god = true;
  const t = zkWeak();
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, m = mkMob(t, P.x + Math.cos(a) * 1.8, P.y + Math.sin(a) * 1.8, P.lv, 0); m.st = 'chase'; G.mobs.push(m); }
  G.fightT = G.t; gainXp(xpNeed(P.lv) - P.xp); return { lv: P.lv, pend: gwPend(P), fight: zjFight(), panel: PANEL }; }
function zkShop() { if (PANEL) closePanel(); SHOP = shopFresh(); SEL = null; openPanel('inv'); return { panel: PANEL, shop: !!SHOP }; }
function zkFirstLoot(o) { o = o || {}; const P = G.P, Wd = G.Wd; const t = zkWeak();
  let mx = P.x + 1.3, my = P.y + .5; for (const [ax, ay] of [[1.3, .5], [.5, 1.3], [-1.3, .5], [.5, -1.3]]) if (walk(Wd, P.x + ax, P.y + ay)) { mx = P.x + ax; my = P.y + ay; break; }
  const m = mkMob(t, mx, my, 1, 0); m.st = 'idle'; if (o.rare) m.zkRare = 1; G.mobs.push(m); return Object.assign(zkScr(m), { ch: Wd.ch, kills: P.kills || 0, early: zhEarly(), first: ZH.first, hp: m.hp }); }
{ const f = drops; drops = function (m) { const n0 = G.drops.length, r = f.apply(this, arguments); if (!m || !m.zkRare || !DEBUG) return r; const nw = G.drops.slice(n0);
  if (!nw.some(d => d.it && !d.it.g && d.it.r >= 1)) { const b = BASES.find(q => q.s === 'weapon' && (!q.cls || q.cls === G.P.cls)) || BASES[0], it = makeItem(b.id, 1, Math.max(1, m.lv)); const d = { x: m.x + .4, y: m.y + .2, it, t: 0 }; G.drops.push(d); nw.push(d); }
  for (const d of nw) if (d.it && !d.it.g && d.it.r >= 1 && !d.zhPill) { d.zhE = 1; d.t = (d.t || 0) - .6; d.zhTr = d.zhTr || []; d.zhPill = 1; ZH.first = 1; break; } return r; }; }
{ const f = update; update = function () { const r = f.apply(this, arguments); if (DEBUG && window.__sky) { const S = window.__sky; if (!S.r4) S.r4 = () => ZK;
    if (S.r3 && ZJ.hk && !ZJ.hk.npcFight) Object.assign(ZJ.hk, { npcFight: zkNpcFight, npcXY: zkNpcXY, wake: zkWake });
    if (!S.hk) S.hk = {}; if (!S.hk.shop) Object.assign(S.hk, { shop: zkShop, firstLoot: zkFirstLoot, npcFight: zkNpcFight, wake: zkWake }); } return r; }; }

/* ---- CSS: 휴대폰 지도 정보 카드 ---- */
{ const s = document.createElement('style'); const A = 'html:not(.u9off) .sk-ov .sk-pn .rn.dzr';
  s.textContent = [`${A} .zkcard{margin-top:6px;background:#211d1a;border:1px solid #6b5a44;border-left:4px solid var(--c);border-radius:8px;padding:6px 10px;line-height:1.35;color:#ece3d3;font-size:13px;display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:center}`,
    `${A} .zkcard .zkc1{grid-column:1;display:flex;gap:8px;align-items:baseline}${A} .zkcard .zkc1 b{font-size:16px;font-weight:400;color:var(--c)}${A} .zkcard .zkc1 em{font-style:normal;font-size:13px;color:#c9bba6}${A} .zkcard .zkc1 em.on{color:#ffd166}`,
    `${A} .zkcard .zkc2{grid-column:1;font-size:13px}${A} .zkcard .zkc2 span{color:#ffd166;margin-right:6px}${A} .zkcard .zkc1 small{font-size:13px;color:#c9bba6;margin-left:auto}`,
    `${A} .zkcard .zkgo{grid-column:2;grid-row:1/span 3;min-height:44px;min-width:96px;padding:0 14px;font-size:15px;border-radius:8px;border:1px solid #ffd166;background:#ffd166;color:#231707;cursor:pointer;font-family:inherit}`,
    `${A} svg.dzmap .dzn.zksel{filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 2px #ffd166)}`,
    /* 2) 휴대폰 가방·상점 창 글씨 12px 이상(빈 칸 이름 8.5px · 개수 10px · 작은 설명 10.8px 이었음) */
    `@media (max-height:520px){html:not(.u9off) .sk-ov .sk-pn .sk-eq .sk-c b{font-size:12px!important;line-height:1.05!important;word-break:break-all;white-space:normal!important;text-align:center;letter-spacing:-.3px}`
      + `html:not(.u9off) .sk-ov .sk-pn .sk-grid .sk-c i{font-size:12px!important}html:not(.u9off) .sk-ov .sk-pn .sk-row .f small,html:not(.u9off) .sk-ov .sk-pn .sk-cm h4 small,html:not(.u9off) .sk-ov .sk-pn .sk-cm p.m{font-size:12px!important}}`,
    `@media (max-height:520px){${A} .dztip{display:none!important}${A} svg.dzmap{max-height:calc(100vh - 140px)!important}${A} .zkcard{padding:4px 10px;line-height:1.3}`
      + `${A} .dzs small,${A} .dzst span,${A} .dzgs small,${A} .dzsk small,${A} .dzbs small,${A} .dztr{font-size:12px!important}}`].join('\n'); document.head.appendChild(s); }

/* ---------- 하늘길 3 · 층 땅 · 판 길이 · 점수 · 쓰러진 까닭 · 하늘 깃털(해금·하늘 계단) · 끝 화면 ----------
   (8) 층마다 다른 땅: 1층 1장 들판, 2층 2장 녹슨 풍차 군도, 3층 3장 닻돌 항구 땅(있는 장 땅·소품 그대로 빌림). 싸움터는 마을에서 멀리(화면 끝에 마을이 안 보이게).
   (6) 판 길이 18~20분: 층마다 칸 줄 하나 더(4줄 → 5줄 + 우두머리), 싸움 64~80초.
   (9) 깃털: 판이 끝나면 오른 층·쓰러뜨린 정예·우두머리·점수로 하늘 깃털을 받는다(localStorage 'sky_run_meta_v1'). 모은 깃털이 문턱을 넘으면 해금(직업·유물·시작 장비).
       이기면 '하늘 계단'(어려움 단계) 하나가 열린다. 끝 화면: 쓰러진 까닭 · 점수 나눔(날리기·우두머리·만남·끝까지) · 받은 깃털 · 다음 해금.
   점수 한 곳: 판 점수는 RN.S.score 하나뿐. 끝 화면은 그 숫자를 나눠 보여 주고, '내 최고 판'은 따로 이름을 붙여 다른 숫자로 읽히지 않게. */
const RN3M = { FCH: [1, 2, 3], K: 'sky_run_meta_v1' };
/* ---- (8) 층 땅 ---- */
{ const f = startGame; startGame = function (S) { if (RN3M.bootCh && S) S.ch = RN3M.bootCh; return f.apply(this, arguments); }; }
{ const f = rnBoot; rnBoot = function (S) { RN3M.bootCh = RN3.off ? 0 : RN3M.FCH[S.f] || 1; try { return f.apply(this, arguments); } finally { RN3M.bootCh = 0; } }; }
/* 층이 바뀌면 새 땅으로(보상 창은 그대로 다시 그림) */
{ const f = rnAfterFight; rnAfterFight = function () { const S = RN.S, f0 = S && S.f, r = f.apply(this, arguments); if (!RN3.off && S && !S.done && S.f !== f0 && RN.on) { const U = RN.ui; rnSave(); rnBoot(S); if (U) { RN.ui = U; if (!RN.sim && PANEL === 'run') rnRender(); } } return r; }; }
/* 싸움터 자리: 마을에서 28칸 넘게(넓은 화면 끝에도 마을이 안 보이게). 없으면 예전 자리 */
{ const f = rnSpots; rnSpots = function () { const Wd = G.Wd; if (Wd.rnSpots) return Wd.rnSpots; const L = f.apply(this, arguments); if (RN3.off) return L; const T = Wd.islands[Wd.town]; if (!T) return L;
  for (const lim of [30, 26, 22, 18]) { const L2 = L.filter(p => hyp(p[0] - T.cx, p[1] - T.cy) > lim); if (L2.length >= 3) return Wd.rnSpots = L2; } return L; }; }
/* ---- (6) 지도: 층마다 5줄 + 우두머리 ---- */
{ const f = rnGenMap; rnGenMap = function (seed) { if (RN3.off) return f.apply(this, arguments); return rn3GenMap(seed); }; }
function rn3GenMap(seed) { const R = srand(seed >>> 0), F = [], sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, NR = 5;
  for (let f = 0; f < 3; f++) { const N = [], rows = [], sz = [2 + (R() < .5 ? 1 : 0), 3, 2 + (R() < .5 ? 1 : 0), 2 + (R() < .6 ? 1 : 0), 2 + (R() < .5 ? 1 : 0)];
    while (sz.reduce((a, b) => a + b) > 12) { const i = 1 + Math.floor(R() * 4); if (sz[i] > 2) sz[i]--; }
    sz.forEach((n, r) => { rows.push([]); for (let i = 0; i < n; i++) { const nd = { id: N.length, r, x: (i + .5) / n + (n > 1 ? (R() - .5) * .1 : 0), t: 'fight', nx: [] }; N.push(nd); rows[r].push(nd); } });
    const boss = { id: N.length, r: NR, x: .5, t: 'boss', nx: [] }; N.push(boss); rows.push([boss]);
    const link = (a, b) => { if (!a.nx.includes(b.id)) a.nx.push(b.id); }, cross = (A, a, b) => A.some(o => o !== a && o.nx.some(j => { const q = N[j]; return (o.x < a.x && q.x > b.x) || (o.x > a.x && q.x < b.x); }));
    for (let r = 0; r < NR; r++) { const A = rows[r], B = rows[r + 1];
      A.forEach((a, i) => { const j = Math.round(i / Math.max(1, A.length - 1) * (B.length - 1)); link(a, B[j]); });
      B.forEach(b => { if (!A.some(a => a.nx.includes(b.id))) { let best = A[0]; for (const a of A) if (Math.abs(a.x - b.x) < Math.abs(best.x - b.x)) best = a; link(best, b); } });
      A.forEach(a => { if (R() < .45 && B.length > 1) { const near = B.filter(b => !a.nx.includes(b.id)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; if (near && Math.abs(near.x - a.x) < .6 && !cross(A, a, near)) link(a, near); } }); }
    const T = [null, sh(['fight', 'event', 'shop']), sh(['elite', 'fight', f ? 'shop' : 'event']), sh(['fight', 'event', 'fight']), sh(['well', 'fight', f ? 'elite' : 'event'])];
    for (let r = 1; r < NR; r++) rows[r].forEach((n, i) => n.t = T[r][i]);
    if (!rows[4].some(n => n.t === 'well')) rows[4][0].t = 'well'; if (!rows[2].some(n => n.t === 'elite') && f) rows[2][0].t = 'elite';
    F.push(N); }
  return F; }
{ const f = rnMapSvg; rnMapSvg = function () { const N = rnNodes(), top = Math.max(...N.map(n => n.r)); if (top <= 4) return f.apply(this, arguments); const keep = N.map(n => n.r); N.forEach(n => n.r = n.r * 4 / top); try { return f.apply(this, arguments); } finally { N.forEach((n, i) => n.r = keep[i]); } }; }
/* ---- 점수 나눔 + 자주 저장 ---- */
const rn3Sb = S => S.sb || (S.sb = { toss: 0, boss: 0, ev: 0, win: 0 });
{ const f = rnBurstEnd; rnBurstEnd = function () { const S = RN.S, s0 = S ? S.score : 0, r = f.apply(this, arguments); if (S && S.score !== s0) { rn3Sb(S).toss += S.score - s0; if (!RN.sim && !S.done) rnSave(); } return r; }; }
{ const f = rnClear; rnClear = function () { const S = RN.S, R = RN.room, s0 = S.score, t0 = rn3Sb(S).toss, r = f.apply(this, arguments); const d = S.score - s0 - (S.sb.toss - t0); if (d > 0) S.sb.boss += d; if (R && R.k === 'boss') S.bossN = (S.bossN || 0) + 1; return r; }; }
{ const f = rnAct; rnAct = function (a, ds) { const S = RN.S, s0 = S ? S.score : 0, r = f.apply(this, arguments); if (S && a === 'ev' && S.score > s0) rn3Sb(S).ev += S.score - s0; return r; }; }
{ const f = killMob; killMob = function (m) { const was = m && m.dead, r = f.apply(this, arguments); if (RN.on && G.run && m && !was && m.dead && m.elite && RN.S) RN.S.eliteN = (RN.S.eliteN || 0) + 1; return r; }; }
/* ---- 쓰러진 까닭 ---- */
const RN3PAT = { slam: '내려찍기', dash: '돌진', dash2: '두 번 돌진', dash3: '세 번 돌진', fan3: '부채 탄', fan5: '부채 탄', fan7: '부채 탄', rocks: '돌 비', quake: '땅 울림', cross: '열십자 바람', pull: '빨아들여 내려찍기', summon: '부르기' };
const RN3ATK = { swarm: '물어뜯기', chg: '돌진', shot: '쏜 탄', lob: '던진 돌', bomb: '터짐', flank: '내리꽂기', tank: '방패 밀치기', spit: '진흙 침' };
{ const f = hurtPlayer; hurtPlayer = function (d, src) { const P = G && G.P, h0 = P ? P.hp : 0, r = f.apply(this, arguments); if (RN.on && G.run && P && RN.S && P.hp < h0) {
  const S = RN.S, m = src && src.D ? src : null, Bo = m && m.r3B, nm = m ? (Bo ? Bo.B.name || m.D.n : m.D.n) : '', how = Bo ? RN3PAT[Bo.k] || '' : m ? RN3ATK[m.rk] || '' : '';
  S.cause = { n: nm, how, boss: Bo ? 1 : 0, el: m && m.elite ? 1 : 0, f: S.f, dmg: Math.round(h0 - P.hp), hp: Math.max(0, Math.round(P.hp)) }; } return r; }; }
function rn3CauseT(S) { const c = S.cause; if (!c || !c.n) return '알 수 없는 바람'; const who = c.boss ? `${c.n}(${c.f + 1}층 우두머리)` : c.el ? `정예 ${c.n}` : c.n; return c.how ? `${who}의 ${c.how} · 마지막 한 방 ${c.dmg}` : `${who} · 마지막 한 방 ${c.dmg}`; }
/* ---- (9) 하늘 깃털·해금·하늘 계단 ---- */
const RN3UN = [ /* 모은 깃털(누적)이 문턱을 넘으면 열림 */
  { id: 'r:rewind', at: 15, n: '유물 「되감는 바람」' }, { id: 'c:trapper', at: 30, n: '직업 「덫사냥꾼」으로 하늘길' }, { id: 'r:echo', at: 45, n: '유물 「메아리 엮기」' },
  { id: 'c:ringer', at: 60, n: '직업 「종지기」로 하늘길' }, { id: 'r:eye', at: 80, n: '유물 「폭풍의 눈」' }, { id: 'r:kite', at: 100, n: '유물 「연줄」' },
  { id: 'g:start', at: 130, n: '시작 장비: 희귀 무기' }, { id: 'r:glass', at: 160, n: '유물 「유리 바람」' }, { id: 'g:set', at: 200, n: '시작 장비: 한 벌 조각 하나' } ];
const RN3LOCK_R = RN3UN.filter(u => u.id[0] === 'r').map(u => u.id.slice(2)), RN3LOCK_C = { trapper: 'c:trapper', ringer: 'c:ringer' };
function rn3Meta() { let M = null; try { M = JSON.parse(localStorage.getItem(RN3M.K) || 'null'); } catch (e) {} return M && M.v === 1 ? M : { v: 1, fe: 0, tot: 0, asc: 0, runs: 0, wins: 0, un: [] }; }
function rn3MetaSave(M) { try { localStorage.setItem(RN3M.K, JSON.stringify(M)); } catch (e) {} }
const rn3Un = (M, id) => M.un.includes(id);
const rn3Next = M => RN3UN.find(u => !rn3Un(M, u.id));
function rn3Feathers(S) { const fl = S.win ? 3 : S.f, base = fl * 12 + (S.win ? 25 : 0) + (S.eliteN || 0) * 2 + (S.bossN || 0) * 6 + Math.floor(S.score / 1500) + 3 + Math.min(5, Math.floor((S.path || []).reduce((a, b) => a + b.length, 0) / 2)); /* 12/15 r5: 1층에서 져도 3~8개(전 1.4개) */ return Math.round(base * (1 + (S.asc || 0) * .2)); }
/* 판이 끝날 때 한 번: 깃털 받고 해금 */
{ const f = rnEnd; rnEnd = function (win) { const S = RN.S, done0 = S && S.done; if (S && !done0 && win) rn3Sb(S).win += 1500; const r = f.apply(this, arguments);
  if (!RN3.off && S && !done0 && S.done && !RN.sim) { const M = rn3Meta(), got = rn3Feathers(S); M.fe += got; M.tot += got; M.runs++; if (S.win) { M.wins++; if ((S.asc || 0) >= M.asc && M.asc < 5) { M.asc = (S.asc || 0) + 1; S.ascUp = M.asc; } }
    S.newUn = []; for (const u of RN3UN) if (!rn3Un(M, u.id) && M.tot >= u.at) { M.un.push(u.id); S.newUn.push(u.n); } S.feGot = got; rn3MetaSave(M); try { localStorage.setItem(RNK, JSON.stringify(S)); } catch (e) {} if (PANEL === 'run' && RN.ui && RN.ui.k === 'end') rnRender(); }
  return r; }; }
/* 유물·직업 잠금 + 직업이 쓸 수 없는 유물은 안 나옴(방패지기에게 번개 유물 없음) */
const RN3NEED = { fbolt: 'S', pullring: 'L', bstorm: 'B' };
function rn3NatHas(P, tg) { if (!P) return true; const own = P.slots.filter(id => id && id !== 'ult'); if (own.some(id => WVT[id] === tg)) return true; return skList(P).some(s => (s.req || 1) <= P.lv && WVT[s.id] === tg); }
function rn3RelicBan() { const S = RN.S, P = G && G.P, M = rn3Meta(), out = []; for (const r of RNR) { if (S.rel.includes(r.id)) continue; if (!RN.sim && RN3LOCK_R.includes(r.id) && !rn3Un(M, 'r:' + r.id)) out.push(r.id); else if (RN3NEED[r.id] && !rn3NatHas(P, RN3NEED[r.id])) out.push(r.id); } return out; }
const rn3WithBan = f => function () { if (RN3.off || !RN.S) return f.apply(this, arguments); const S = RN.S, ban = rn3RelicBan(), n0 = S.rel.length; S.rel.push(...ban); try { return f.apply(this, arguments); } finally { S.rel.length = n0; } };
rnRelicRand = rn3WithBan(rnRelicRand); rnOpts = rn3WithBan(rnOpts); rnShopItems = rn3WithBan(rnShopItems);
/* 처음 화면: 잠긴 직업 · 하늘 계단 고르기 · 모은 깃털 (글씨만, 꾸밈은 UI 쪽) */
RN3M.asc = 0;
{ const f = title; title = function () { const r = f.apply(this, arguments); try { rn3TitleEntry(); } catch (e) { console.warn(e); } return r; }; }
function rn3TitleEntry() { if (RN3.off) return; const box = panel && panel.querySelector('.rn-entry'); if (!box) return; const M = rn3Meta(), lk = RN3LOCK_C[TSEL], locked = lk && !rn3Un(M, lk), U = RN3UN.find(u => u.id === lk);
  RN3M.asc = Math.min(RN3M.asc, M.asc); const nb = box.querySelector('[data-r="tnew"]');
  if (locked && nb) { nb.disabled = true; nb.textContent = `${RNL.mode} · 잠김`; nb.dataset.lock = 1; }
  const d = document.createElement('div'); d.className = 'rn3-meta'; d.innerHTML = `<span class="rn3-fe">${esc(`하늘 깃털 ${M.fe}`)}</span>${locked && U ? `<span class="rn3-lock">${esc(`깃털 ${U.at}개를 모으면 열려요 (지금 ${M.tot})`)}</span>` : ''}`
    + (M.asc > 0 ? `<span class="rn3-asc">${esc('하늘 계단')} ${[...Array(M.asc + 1).keys()].map(i => `<button class="rn-b o${i === RN3M.asc ? ' a' : ''}" data-r="tasc" data-i="${i}">${i}</button>`).join('')}</span>` : '');
  box.appendChild(d); }
{ const f = rnAct; rnAct = function (a, ds) { if (a === 'tasc') { RN3M.asc = +ds.i || 0; title(); return; } if (a === 'tnew' && !RN3.off) { const M = rn3Meta(), lk = RN3LOCK_C[TSEL]; if (lk && !rn3Un(M, lk)) return; } return f.apply(this, arguments); }; }
/* 새 판: 하늘 계단 · 시작 장비 해금 */
{ const f = rnNew; rnNew = function () { const S = f.apply(this, arguments); if (!RN3.off) { S.asc = RN.sim ? (RN3.simAsc || 0) : RN3M.asc || 0; S.sb = { toss: 0, boss: 0, ev: 0, win: 0 }; if (!RN.sim) { const M = rn3Meta(); S.startG = { wpn: rn3Un(M, 'g:start') ? 1 : 0, set: rn3Un(M, 'g:set') ? 1 : 0 }; } } return S; }; }
/* 하늘 계단: 적 생명 +10%·피해 +8% 한 단마다(우두머리는 4zzh에서), 3단부터 한 번에 한 마리 더, 5단은 바람 우물 회복 25% */
{ const f = rn2Mob; rn2Mob = function () { const m = f.apply(this, arguments), a = RN.S && RN.S.asc || 0; if (m && a && rn3On()) { m.hp = m.mhp = Math.round(m.mhp * (1 + a * .1)); m.dmg = m.dmg.map(v => v * (1 + a * .08)); } return m; }; }
/* ---- 끝 화면 ---- */
{ const f = rnRender; rnRender = function () { const U = RN.ui, S = RN.S; if (RN3.off || !U || U.k !== 'end' || !S || !G) return f.apply(this, arguments); panel.innerHTML = rn3EndHtml(S); }; }
function rn3EndHtml(S) { const B = rnBest(), mm = Math.floor(S.t / 60), ss = Math.round(S.t % 60), M = rn3Meta(), nx = rn3Next(M), sb = rn3Sb(S), other = S.score - sb.toss - sb.boss - sb.ev - sb.win;
  const best = B ? (S.newBest ? `${RNL.newBest}` : `${RNL.best} ${B.score.toLocaleString()}`) : '';
  const rows = [['날리기 점수', sb.toss], ['우두머리 덤', sb.boss], ['만남', sb.ev], ['끝까지 덤', sb.win]].concat(other ? [['그 밖', other]] : []).filter(q => q[1]);
  return `<div class="rn rn3-end" style="max-width:680px"><h2>${rnEsc(S.win ? RNL.win : RNL.end)}</h2><div class="rn-sub">${rnEsc(CLASSES[S.cls].name)}${S.asc ? ' · ' + rnEsc(`하늘 계단 ${S.asc}`) : ''}</div>
  ${S.win ? '' : `<div class="rn3-cause"><small>${rnEsc('쓰러뜨린 것')}</small><b>${rnEsc(rn3CauseT(S))}</b></div>`}
  <div class="rn3-score"><small>${rnEsc(RNL.total)}</small><div class="rn-big">${S.score.toLocaleString()}</div><div class="rn3-sb">${rows.map(([k, v]) => `<span>${rnEsc(k)} <b>${v.toLocaleString()}</b></span>`).join('')}</div>${best ? `<div class="rn3-best">${rnEsc(best)}</div>` : ''}</div>
  <div class="rn-stat" style="margin:10px 0"><div><small>${rnEsc('닿은 층')}</small><b>${Math.min(3, (S.f || 0) + 1)} / 3</b></div><div><small>${rnEsc(RNL.bestToss)}</small><b>${S.best}m</b></div><div><small>${rnEsc(RNL.time)}</small><b>${rnEsc(rnTimeT(mm, ss))}</b></div><div><small>${rnEsc(RNL.tossN)}</small><b>${S.tossN}</b></div><div><small>${rnEsc(RNL.kills)}</small><b>${S.kills}</b></div><div><small>${rnEsc('쓰러뜨린 정예·우두머리')}</small><b>${(S.eliteN || 0)} · ${(S.bossN || 0)}</b></div></div>
  <div class="rn3-fe"><b>${rnEsc(`하늘 깃털 +${S.feGot || 0}`)}</b> <span>${rnEsc(`모은 깃털 ${M.tot}`)}</span>${(S.newUn || []).map(n => `<div class="rn3-un">${rnEsc(`새로 열림: ${n}`)}</div>`).join('')}${S.ascUp ? `<div class="rn3-un">${rnEsc(`하늘 계단 ${S.ascUp} 열림`)}</div>` : ''}
  ${nx ? `<div class="rn3-next">${rnEsc(`다음 해금: ${nx.n}`)} <span>${rnEsc(`깃털 ${Math.min(M.tot, nx.at)} / ${nx.at}`)}</span><i class="rn3-bar"><i style="width:${Math.round(Math.min(1, M.tot / nx.at) * 100)}%"></i></i></div>` : `<div class="rn3-next">${rnEsc('모두 열었어요')}</div>`}</div>
  ${typeof rn3GearEndHtml === 'function' ? rn3GearEndHtml(S) : ''}
  <div class="rn-side"><h4>${rnEsc(RNL.relics)}</h4><div class="rn-li">${S.rel.map(id => `<div><b>${rnEsc(RNRI[id].n)}</b> <span>${rnEsc(RNRI[id].d)}</span></div>`).join('') || `<div><span>${rnEsc(RNL.none)}</span></div>`}</div></div>
  <div class="rn-row" style="margin-top:12px"><button class="rn-b a" data-r="again">${rnEsc(RNL.again)}</button><button class="rn-b" data-r="title">${rnEsc(RNL.toTitle)}</button></div></div>`; }
const RN3_CSS = `.sk-pn .rn .rn3-cause{background:#2a2521;border:1px solid #3d3631;border-left:3px solid #d9483b;border-radius:6px;padding:7px 12px;margin:8px 0}.sk-pn .rn .rn3-cause small{display:block;color:#a6998a;font-size:11.5px}.sk-pn .rn .rn3-cause b{color:#ece3d3;font-size:14px;font-weight:400}
.sk-pn .rn .rn3-sb{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:#a6998a}.sk-pn .rn .rn3-sb b{color:#ece3d3;font-weight:400}.sk-pn .rn .rn3-best{font-size:12px;color:${RNA};margin-top:3px}
.sk-pn .rn .rn3-fe{background:#2a2521;border:1px solid #3d3631;border-radius:6px;padding:8px 12px;margin:6px 0;font-size:13px;color:#a6998a}.sk-pn .rn .rn3-fe b{color:${RNA};font-weight:400}.sk-pn .rn .rn3-un{color:#ece3d3;margin-top:3px}.sk-pn .rn .rn3-un::before{content:"";display:inline-block;width:6px;height:6px;border-radius:1px;background:${RNA};margin:0 7px 2px 0}.sk-pn .rn .rn3-next{margin-top:6px;color:#ece3d3}.sk-pn .rn .rn3-next span{color:#a6998a}
.sk-pn .rn .rn3-bar{display:block;height:6px;background:#120f0d;border-radius:3px;margin-top:5px;overflow:hidden}.sk-pn .rn .rn3-bar i{display:block;height:6px;background:${RNA}}
.sk-title .rn-entry .rn3-meta{flex:1 1 100%;display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center;justify-content:center;font-size:12.5px;color:#a6998a;margin-top:2px}.sk-title .rn-entry .rn3-fe{color:${RNA}}.sk-title .rn-entry .rn3-lock{color:#ece3d3}
html:not(.u9off) .sk-ov .sk-title .rn-entry .rn3-asc .rn-b{padding:2px 9px!important;margin-left:4px;font-size:12.5px!important;min-width:26px;border-color:#564c43!important;color:#ece3d3!important;background:#332d28!important}html:not(.u9off) .sk-ov .sk-title .rn-entry .rn3-asc .rn-b.a{background:${RNA}!important;border-color:${RNA}!important;color:#231707!important}
.sk-title .rn3-meta.rc3row{display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center;justify-content:center;font-size:12.5px;color:#a6998a;margin:8px 0 0}.sk-title .rn3-meta.rc3row .rn3-fe{color:${RNA}}.sk-title .rn3-meta.rc3row .rn3-lock{color:#ece3d3}html:not(.u9off) .sk-ov .sk-title .rn3-meta.rc3row .rn3-asc .rn-b{padding:2px 9px!important;margin-left:4px;font-size:12.5px!important;min-width:26px;border:1px solid #564c43!important;color:#ece3d3!important;background:#332d28!important;border-radius:6px!important;cursor:pointer}html:not(.u9off) .sk-ov .sk-title .rn3-meta.rc3row .rn3-asc .rn-b.a{background:${RNA}!important;border-color:${RNA}!important;color:#231707!important}
.sk-title .sk-cl .rn3-lk{display:block;font-size:10.5px;color:#a6998a;margin-top:1px}
@media (max-height:460px){.sk-title .rn3-meta.rc3row{font-size:11px;margin:3px 0 0;gap:2px 8px}html:not(.u9off) .sk-ov .sk-title .rn3-meta.rc3row .rn3-asc .rn-b{padding:0 7px!important;font-size:11px!important}.sk-title .sk-cl .rn3-lk{font-size:9.5px}.sk-pn .rn .rn3-cause{margin:4px 0;padding:4px 10px}.sk-pn .rn .rn3-fe{margin:4px 0;padding:5px 10px;font-size:12px}.sk-title .rn-entry .rn3-meta{font-size:11px;gap:2px 8px;margin:0}}`;
{ const f = rnCss; rnCss = function () { const r = f.apply(this, arguments); if (!document.getElementById('rn3css')) { const st = document.createElement('style'); st.id = 'rn3css'; st.textContent = RN3_CSS; document.head.appendChild(st); } return r; }; }
{ const f = rnShow; rnShow = function () { const r = f.apply(this, arguments); RN3.meta = rn3Meta; return r; }; }

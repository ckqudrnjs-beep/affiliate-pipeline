/* ---------- r37 ⑤ 전리품 쫓기: 겹치는 전해진 힘 나누기 + 떨어지는 곳 + 바람 깃털 소원 ----------
   (1) 힘 옵션 13종을 더해(띄우기·묶기·정예 사냥·마무리·먼/가까운 적·밀쳐 내기·날리면 칼날·바람 막이·맞으면 다시 쓰기·바람·생명·되밀기)
       전해진 장비 48개(UPW)가 힘 5종을 돌려 쓰던 것을 23종으로 나눔. 직업마다 1~7장 무기 7개의 힘이 모두 다름.
       이름표(UPW)로 붙는 힘이라 예전에 주운 장비도 새 힘으로 바로 바뀜(저장 바꿈 없음).
   (2) 떨어지는 곳: 장비 카드·도감에 '📍' 줄. 도감에 장 우두머리 전리품 표(목걸이·내 직업 무기·방어구·한 벌).
   (3) 소원(P.flags.wish): 도감에서 전해진 장비 하나에 깃털을 꽂으면, 전해진 장비가 떨어질 때 35%로 그 장비가 됨.
       장 우두머리 표에 있는 것이면 그 우두머리가 꼭 그것을 줌. 꿈의 장비도 굴 깊이 8+ 에서 꿈의 장비가 나올 때 그것으로.
       바람 깃털(P.flags.fth) 40개(한 번 찾은 것은 25개)로 바로 부르기(꿈의 장비 빼고, 내 레벨 +2 까지).
   깃털 얻는 곳: 하늘 등급 칸·업적·엔딩 뒤 장 우두머리(천둥 이상 2개)·바람탑 5층마다·어둠 굴 다 깨기(깊이 5+ 2개)·하루 의뢰 받기. */
const R37PW = [
  { k: 'plift', d: '기술에 맞은 적이 {}% 확률로 1초 떠올라요', v: [10, 18] },
  { k: 'pbind', d: '기술에 맞은 적이 {}% 확률로 2초 묶여 느려져요', v: [12, 20] },
  { k: 'pmark', d: '정예·둥지지기·보스에게 피해 +{}%', v: [12, 20] },
  { k: 'pexec', d: '생명력이 4분의 1 아래인 적에게 피해 +{}%', v: [25, 40] },
  { k: 'pfar', d: '4칸보다 먼 적에게 피해 +{}%', v: [15, 25] },
  { k: 'pnear', d: '2칸 안의 적에게 피해 +{}%', v: [12, 20] },
  { k: 'pgust', d: '적을 쓰러뜨리면 {}% 확률로 둘레 적이 바깥으로 밀려나요', v: [30, 50] },
  { k: 'ptwind', d: '날려 보낼 때마다 {}% 확률로 바람 칼날 둘이 3초 동안 둘레를 돌아요', v: [40, 60] },
  { k: 'pshield', d: '기술을 쓰면 {}% 확률로 2초 동안 받는 피해 -30%', v: [15, 25] },
  { k: 'pcalm', d: '맞으면 {}% 확률로 모든 기술 다시 쓰기 -1초', v: [15, 25] },
  { k: 'pwind', d: '적을 쓰러뜨리면 바람 +{}', v: [2, 4] },
  { k: 'plife', d: '적을 쓰러뜨리면 {}% 확률로 생명력 4% 회복', v: [10, 18] },
  { k: 'pback', d: '맞으면 {}% 확률로 때린 적을 밀어내요', v: [20, 35] }];
for (const a of R37PW) { a.w = ''; a.pw = 1; AFX.push(a); AFXK[a.k] = a; }
const R37PWS = new Set(R37PW.map(a => a.k));
/* 다시 나누기: 무기는 직업마다 1~7장이 모두 다른 힘, 방어구·목걸이·모자는 따로 */
const R37OFF = { warden: ['pnear', 'ptwin', 'pgust', 'pbind', 'pmark', 'pnova', 'pcdk'], windcaller: ['pecho', 'pchill', 'pfar', 'plift', 'pzap', 'pblade', 'pexec'],
  drifter: ['ptwin', 'pblade', 'pnear', 'pexec', 'pcdk', 'pzap', 'pgust'], trapper: ['pfar', 'pbind', 'pzap', 'pmark', 'pchill', 'ptwind', 'pecho'], ringer: ['pnova', 'plift', 'pburn', 'pgust', 'ptwind', 'pmark', 'pecho'] };
const R37DEF = { amu: { 2: 'pnova', 3: 'pchill', 4: 'plife', 5: 'pzap', 6: 'pmark', 7: 'ptwind' }, arm: { 2: 'pshock', 3: 'pback', 4: 'pcalm', 5: 'pshield', 6: 'pvamp', 7: 'pburn' } };
{ const W1 = { u_late: 'warden', u_twin: 'drifter', u_hawkeye: 'trapper', u_dawnbell: 'ringer', u_cloudfan: 'windcaller' }, put = (id, k) => { if (UPW[id] && AFXK[k]) UPW[id] = [k, AFXK[k].v[1]]; };
  for (const id in W1) put(id, R37OFF[W1[id]][0]); put('u_millcap', 'pwind');
  for (const ch in UQ_POOL) { const Q = UQ_POOL[ch]; for (const c in Q.w) put(Q.w[c], R37OFF[c][ch - 1]); put(Q.amu, R37DEF.amu[ch]); put(Q.a, R37DEF.arm[ch]); } }
/* 수치: calc 뒤에 새 힘만 따로 모음(P.pw2) */
{ const f = calc; calc = function (P) { f.apply(this, arguments); try { const q = P.pw2 = {}; for (const s in P.eq) { const it = P.eq[s]; if (!it || it.g || !it.id) continue;
    for (const [k, v] of it.af || []) if (R37PWS.has(k)) q[k] = (q[k] || 0) + v; const u = it.u && UPW[it.u]; if (u && R37PWS.has(u[0])) q[u[0]] = (q[u[0]] || 0) + u[1]; } } catch (e) { console.warn(e); } }; }
const pw2 = k => { const P = G && G.P; return P && P.pw2 ? P.pw2[k] || 0 : 0; };
const r37Roll = k => { const v = pw2(k); return v > 0 && Math.random() * 100 < v; };
{ const f = pwHit; pwHit = function (m, dmg, crit, o) { f.apply(this, arguments); const P = G.P; if (!P.pw2 || P.dead || m.dead || m.fl || o.tick || !(o.sk || SKNOW)) return;
    if (r37Roll('plift') && !m.D.boss) { liftMob(m, 1); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .7, t: 0, life: .3, c: '#c8f0ff' }); }
    if (r37Roll('pbind')) { m.slow = Math.max(m.slow || 0, 2); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .6, t: 0, life: .3, c: '#e8c890' }); } }; }
{ const f = rollDmg; rollDmg = function (P, m, mult) { const q = P && P.pw2; if (!q || P !== G.P || !m || !m.D) return f.apply(this, arguments); let b = 0;
    if (q.pmark && (m.elite || m.D.boss || m.D.mini)) b += q.pmark; if (q.pexec && m.hp < m.mhp * .25) b += q.pexec;
    if (q.pfar || q.pnear) { const d = hyp(m.x - P.x, m.y - P.y); if (q.pfar && d > 4) b += q.pfar; if (q.pnear && d < 2) b += q.pnear; }
    return b ? f.call(this, P, m, (mult || 1) * (1 + b / 100)) : f.apply(this, arguments); }; }
{ const f = pwKill; pwKill = function (m) { f.apply(this, arguments); const P = G.P; r37KillFth(m); if (!P.pw2 || P.dead) return;
    if (r37Roll('pgust')) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2, t: 0, life: .35, c: '#e8fbff' }); for (const q of G.mobs) if (!q.dead && !q.fl && q !== m && hyp(q.x - m.x, q.y - m.y) < 2.2) knock(q, q.x - m.x, q.y - m.y, 5); }
    if (pw2('pwind')) P.wind = Math.min(P.mwind, P.wind + pw2('pwind'));
    if (r37Roll('plife')) P.hp = Math.min(P.mhp, P.hp + P.mhp * .04); }; }
{ const f = pwCast; pwCast = function (P) { f.apply(this, arguments); if (P === G.P && r37Roll('pshield')) { P.buf.r37sh = 2; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1, t: 0, life: .35, c: '#ffe8a0' }); } }; }
{ const f = hurtPlayer; hurtPlayer = function (d, src) { const P = G.P, h0 = P.hp; if (P.buf && P.buf.r37sh > 0) d *= .7; const r = f.call(this, d, src);
    if (P.hp < h0 && P.pw2 && !P.dead) { if (r37Roll('pcalm')) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - 1);
      if (src && src.hp > 0 && !src.dead && r37Roll('pback')) knock(src, src.x - P.x, src.y - P.y, 6); } return r; }; }
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments); try { if (r37Roll('ptwind')) pwOrbit(G.P, .4, 3); } catch (e) {} return r; }; }

/* ---- 떨어지는 곳 ---- */
const R37CH = {}; for (const ch in UQ_POOL) { const Q = UQ_POOL[ch]; for (const id of [Q.amu, Q.a, ...Object.values(Q.w)]) if (id) R37CH[id] = +ch; }
const uqOf = id => UNIQ.find(u => u.id === id);
function dropWhere(id) { const U = uqOf(id); if (!U) return []; const L = [];
  if (U.gr && U.gr !== 'tq') return ['어둠 굴 깊이 8 이상 마지막 층 (깊이 8 10% · 9 15% · 10 25%)'];
  if (U.tqu) return ['12레벨부터 어디서나 · 전해진 장비 다섯 중 하나 꼴'];
  const ch = R37CH[id]; if (ch) { const b = MOBDEF[JR_B[ch]]; L.push(`${ch}장 우두머리 ${b ? b.n : ''} (처음 몇 번은 아직 없는 것부터)`); }
  L.push(`${lvT(Math.max(8, U.lv - 2))}~${lvT(U.lv + 16)} 어디서나 드물게`); return L; }
/* 장비 카드: 이야기 줄 앞에 📍 */
{ const f = itemCard; itemCard = function (it, P) { const h = f.apply(this, arguments); try { if (!it || it.g || !it.u || !it.id) return h; const w = dropWhere(it.u); if (!w.length) return h;
    return h.replace('<div class="st">', `<div class="m r37wh">📍 ${w.map(esc).join(' · ')}</div><div class="st">`); } catch (e) { return h; } }; }

/* ---- 소원 ---- */
const WISH_P = .35, WISH_COST = [40, 25];
const wishU = () => { const P = G && G.P, w = P && P.flags.wish; return w ? uqOf(w) : null; };
function wishMake(U, ilv) { if (U.tqu) { for (let i = 0; i < 12; i++) { const it = tqUniq(ilv); if (it && it.u === U.id) return it; } return null; } return mkUniq(U.id, ilv); }
{ const f = rollUniq; rollUniq = function (ilv) { const it = f.apply(this, arguments); try { const U = wishU(); if (it && U && (!U.gr || U.tqu) && U.lv <= ilv + 2 && it.u !== U.id && Math.random() < WISH_P) { const w = wishMake(U, ilv); if (w) { w.wish = 1; return w; } } } catch (e) {} return it; }; }
{ const f = chUniq; chUniq = function (ch, ilv) { const U = wishU(), Q = UQ_POOL[ch]; if (U && Q && (U.id === Q.amu || U.id === Q.a || U.id === Q.w[G.P.cls])) { const it = mkUniq(U.id, ilv); if (it) { it.wish = 1; return it; } } return f.apply(this, arguments); }; }
{ const f = grailDrop; grailDrop = function (dd, lv, put) { const U = wishU(); return f.call(this, dd, lv, U && GRK[U.id] ? it => put(it && it.u && GRK[it.u] ? mkUniq(U.id, lv) || it : it) : put); }; }
/* 전해진 장비를 줍는 순간: 소원한 것이면 알림 */
{ const f = cxSeeUniq; cxSeeUniq = function (P, it) { if (it && it.u && P.flags && P.flags.wish === it.u && !it.wishT) { it.wishT = 1; try { r37Toast('🪶', '소원이 바람에 실려 왔어요!', esc(uqOf(it.u).n)); } catch (e) {} } return f.apply(this, arguments); }; }
/* 어떤 전리품 상자(하늘 등급 '🎁')는 소원을 먼저 본다 */
function wishRoll(ilv) { let it = null; for (let i = 0; i < 40 && !(it && it.u); i++) it = rollUniq(ilv, G.P.cls); return it && it.u ? it : rollDrop(ilv, G.P.find + 2000, G.P.cls); }
function wishCost(P, U) { return cxSum().uq[U.id] ? WISH_COST[1] : WISH_COST[0]; }
function wishCall(id) { const P = G.P, U = uqOf(id); if (!U || (U.gr && !U.tqu)) return; const c = wishCost(P, U); if (U.lv > P.lv + 2) { toast(`${lvT(U.lv - 2)}부터 부를 수 있어요`); return; } if (fthN(P) < c) { toast('바람 깃털이 모자라요'); return; }
  const it = wishMake(U, Math.min(99, Math.max(U.lv, P.lv))); if (!it) return; P.flags.fth -= c; r37Put(it); sfx('lvl'); save(); toast(R37.full ? '불러왔어요 · 가방이 가득해서 발밑에 두었어요' : `불러왔어요 · ${it ? itemName(it) : ''}`); }
/* 깃털 얻는 곳 */
function r37KillFth(m) { const P = G.P; if (m.D.chboss && endDone(P)) fthAdd((P.diff || 0) >= 3 ? 2 : 1); }
{ const f = twClear; twClear = function () { const P = G.P, R = P.roam, fl = R && R.tw; const r = f.apply(this, arguments); try { if (R && !R.dg && fl && fl % 5 === 0) fthAdd(1); } catch (e) {} return r; }; }
{ const f = dgClear; dgClear = function (fl) { const P = G.P, R = P.roam, dd = R && R.dd || 1; const r = f.apply(this, arguments); try { if (fl >= DG_FL) fthAdd(dd >= 5 ? 2 : 1); } catch (e) {} return r; }; }
{ const f = claimTask; claimTask = function (i) { const P = G.P, q = P.daily && P.daily.tasks[i], was = q && q.got; const r = f.apply(this, arguments); try { if (q && !was && q.got) { const F = r37F(P); F.dq = (F.dq || 0) + 1; fthAdd(1, 1); } } catch (e) {} return r; }; }

/* ---- 도감: 소원 칸 + 장 우두머리 전리품 표, 전해진 칸을 누를 수 있게 ---- */
function r37UqCard(P) { const U = R37.u && uqOf(R37.u), w = wishU(), C = cxSum();
  let h = `<div class="sk-card r37wc"><div class="r37wt">🪶 ${`바람 깃털 ${fthN(P)}개`} · ${w ? `${'소원'}: <b style="color:#e0a020">${esc(w.n)}</b>` : '소원을 아직 안 걸었어요'}</div>`;
  if (!U) return h + `<small class="m">${'아래 전해진 장비·꿈의 장비를 누르면 떨어지는 곳이 보이고 소원을 걸 수 있어요. 소원을 건 장비는 전해진 장비가 떨어질 때 35%로 나와요.'}</small></div>`;
  const B = BASE[U.base], pw = UPW[U.id], gr = GRK[U.id], tq = TQU[U.id], found = C.uq[U.id], cost = wishCost(P, U), on = P.flags.wish === U.id;
  h += `<div class="n" style="color:${gr ? '#d0502a' : '#e8661a'}">${esc(U.n)} ${found ? '' : `<small class="m">(${'아직 못 찾음'})</small>`}</div><div class="m">${SLOTN[B.s === 'ring' ? 'ring1' : B.s] || ''}${B.cls ? ' · ' + CLASSES[B.cls].name : ''} · ${lvT(U.lv)}</div>`;
  if (pw) h += `<div class="a" style="color:#e0a020">✦ ${afxText(pw[0], pw[1], P.cls)}</div>`; if (gr) h += `<div class="a" style="color:#ff6a3a">✸ ${esc(gr.d)}</div>`; if (tq) h += `<div class="a" style="color:#7fc8ff">☁ ${afxText(tq.fx[0][0], tq.fx[0][1], P.cls)}</div>`;
  h += `<div class="m r37wh">📍 ${dropWhere(U.id).map(esc).join('<br>📍 ')}</div><div class="sk-acts" style="margin:4px 0 0">`
    + (on ? `<button class="sk-b p" data-a="r37wish" data-u="">🪶 ${'소원 거두기'}</button>` : `<button class="sk-b g" data-a="r37wish" data-u="${U.id}">🪶 ${'소원 걸기'}</button>`)
    + (gr && !tq ? `<small class="m" style="align-self:center">${'꿈의 장비는 부를 수 없어요'}</small>` : `<button class="sk-b" data-a="r37call" data-u="${U.id}" ${fthN(P) >= cost && U.lv <= P.lv + 2 ? '' : 'disabled'}>${`깃털 ${cost}개로 부르기`}</button>`) + '</div></div>';
  return h; }
function r37BossTable(P) { const C = cxSum(), it = id => { const U = id && uqOf(id); if (!U) return ''; return `<span class="r37dti${C.uq[id] ? '' : ' no'}${P.flags.wish === id ? ' w' : ''}" data-a="r37u" data-u="${id}">${P.flags.wish === id ? '🪶' : ''}${esc(U.n)}</span>`; };
  let h = `<h4>${'장 우두머리 전리품'} <small style="color:#8a7458">${'우두머리마다 셋 중 하나 + 한 벌 조각 · 누르면 소원'}</small></h4><div class="r37dt">`;
  for (let ch = 2; ch <= 7; ch++) { const Q = UQ_POOL[ch]; if (!Q) continue; const b = MOBDEF[JR_B[ch]], st = ch === 2 ? 'mill' : ch === 3 ? 'harbor' : CHX[ch] && CHX[ch].set && CHX[ch].set[0];
    h += `<div><b>${`${ch}장`}</b><small>${b ? esc(b.n) : ''}</small><p>${it(Q.amu)}${it(Q.w[P.cls])}${it(Q.a)}${st && SETS[st] ? `<span class="r37set">${esc(SETS[st].n)}</span>` : ''}</p></div>`; }
  return h + '</div>'; }
function r37Codex() { const P = G.P, bx = panel.querySelector('.sk-bx'); if (!bx || bx.querySelector('.r37wc')) return; const card = bx.querySelector('.sk-card'), gs = bx.querySelectorAll('.sk-cxg');
  const L = [UNIQ.filter(u => !u.gr), GRAIL]; [gs[2], gs[3]].forEach((g, j) => { if (!g) return; [...g.children].forEach((c, i) => { const U = L[j][i]; if (!U) return; c.dataset.a = 'r37u'; c.dataset.u = U.id; c.style.cursor = 'pointer'; if (R37.u === U.id) c.classList.add('r37on'); if (P.flags.wish === U.id) c.insertAdjacentHTML('afterbegin', '<em class="r37pin">🪶</em>'); }); });
  if (card) card.insertAdjacentHTML('afterend', uiFix(r37UqCard(P))); if (gs[2]) gs[2].insertAdjacentHTML('afterend', uiFix(r37BossTable(P))); }
function r37LootAct(a, t) { const P = G.P, id = t.dataset.u;
  if (a === 'r37u') { R37.u = R37.u === id ? null : id; render(); const c = panel.querySelector('.r37wc'); if (c) c.scrollIntoView({ block: 'nearest' }); return; }
  if (a === 'r37wish') { P.flags.wish = id || ''; if (id) toast(`🪶 ${'소원을 걸었어요'} · ${uqOf(id).n}`); render(); const c = panel.querySelector('.r37wc'); if (c) c.scrollIntoView({ block: 'nearest' }); return; }
  if (a === 'r37call') { wishCall(id); render(); return; } }
const R37CSS2 = '.sk-pn .r37wc{border:1.5px solid #e0a020}.sk-pn .r37wc .r37wt{font-weight:800;font-size:12.5px;margin-bottom:2px}.sk-pn .r37wh{font-size:11.5px;color:#d09a48;font-weight:700}.sk-pn .sk-cx.r37on{outline:2.5px solid #4f9fc8}.sk-pn .sk-cx{position:relative}.sk-pn .r37pin{position:absolute;right:2px;top:0;font-style:normal;font-size:12px}'
  + '.sk-pn .r37dt{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:4px;margin-bottom:6px}.sk-pn .r37dt>div{border-radius:8px;padding:4px 7px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.14);font-size:12px;color:#e8dcc8}.sk-pn .r37dt>div>b{color:#ffd166;margin-right:6px}.sk-pn .r37dt small{color:#cbb89a}.sk-pn .r37dt p{margin:2px 0 0;display:flex;flex-wrap:wrap;gap:3px}'
  + '.sk-pn .r37dti{cursor:pointer;border-radius:6px;padding:1px 6px;background:rgba(232,102,26,.22);border:1px solid #e8661a;color:#ffd8b8;font-weight:700;font-size:11.5px}.sk-pn .r37dti.no{opacity:.7;border-style:dashed}.sk-pn .r37dti.w{background:rgba(224,160,32,.35);border-color:#ffd166}.sk-pn .r37set{border-radius:6px;padding:1px 6px;background:rgba(40,176,74,.2);border:1px solid #28b04a;color:#c8f6d0;font-size:11.5px}';

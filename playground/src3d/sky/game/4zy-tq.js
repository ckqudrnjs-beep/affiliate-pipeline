/* ---------- r25b 날림 옵션·날림 전해진 장비 (스팀 r24 '전리품 5.5: 장비가 그냥 숫자 올리기, 쫓을 것이 없다') ----------
   날리기(섬 밖으로 날려 보내기)를 더 세게 만드는 옵션 7종(이름난 장비에 12%로 하나, 힘 옵션처럼 ✦ 대신 ☁)과
   날림 전해진 장비 3종(전해진 장비가 나올 때 12레벨부터 20%로 이 셋 가운데 하나, 바탕은 그 레벨에 맞는 부위 장비).
   수치(옵션 = [최소, 최대], 고정값 굴림 · 아이템 레벨 보정 없음):
   qchain 날린 적에 부딪친 적도 날아감, 부딪는 범위 +40~80%(기본 0.95칸) · qgust 날린 자리에 2.5초 소용돌이, 4~7칸 안 전리품·금화를 나에게 끌어옴
   qair 떠 있거나 섬 끝으로 밀려 가는 적에게 치명타 +12~25% · qwind 날린 10m마다 바람 +1~3(한 번에 최대 바람의 25%)
   qstk 연속 날리기 이어지는 시간 +2~4초(기본 4초) · qcd 날릴 때마다 모든 스킬 다시 쓰기 -0.4~0.8초 · qheal 날릴 때마다 생명력 2~4%
   (qwind·qcd·qheal은 20m 넘게 날린 것만: 연속 날리기와 같은 기준)
   전해진 셋: 벼랑 끝 깃발(망토: 100m 넘게 날리면 둘레 5칸 적이 1.2초 떠오름) · 구름 그물 허리띠(소용돌이가 둘레 적도 섬 끝 쪽으로 끌어당김)
   · 하늘 던지기 장갑(떠 있거나 밀려 가는 적에게는 치명타가 늘 터짐).
   비교(▲)·점수: gearRate에 날림 몫을 곱함(옵션 하나 최대치 +3%, 전해진 효과 +6%) · ▲ 글씨 앞에 '☁ 짧은 이름'.
   '오늘 기록 두 배' 같은 순위 부풀리기는 넣지 않음(순위가 장비 운으로 갈리지 않게). */
const TQ_AF = [
  { k: 'qchain', d: '날린 적에 부딪친 적도 줄줄이 날아가요(부딪는 범위 +{}%)', s: '줄줄이 날리기', ws: 'W', v: [40, 80] },
  { k: 'qgust', d: '날린 자리에 소용돌이가 남아 {}칸 안 전리품·금화를 끌어와요', s: '전리품 끌기', ws: 'AJ', v: [4, 7] },
  { k: 'qair', d: '떠 있거나 밀려 가는 적에게 치명타 +{}%', s: '공중 치명타', ws: 'WJ', v: [12, 25] },
  { k: 'qwind', d: '날린 10m마다 바람 +{}', s: '날린 만큼 바람', ws: 'AJ', v: [1, 3] },
  { k: 'qstk', d: '연속 날리기가 이어지는 시간 +{}초', s: '긴 연속 날리기', ws: 'AJ', v: [2, 4] },
  { k: 'qcd', d: '날릴 때마다 스킬 다시 쓰기 -{}초', s: '날리면 다시 쓰기', ws: 'WJ', v: [.4, .8] },
  { k: 'qheal', d: '날릴 때마다 생명력 {}% 회복', s: '날리면 회복', ws: 'A', v: [2, 4] },
  { k: 'qlift', d: '100m 넘게 날리면 둘레 5칸 적이 1.2초 떠올라요', s: '날리면 띄우기', lg: 1, v: [1, 1] },
  { k: 'qdrag', d: '소용돌이가 둘레 적도 섬 끝 쪽으로 끌어당겨요', s: '적도 끌기', lg: 1, v: [1, 1] },
  { k: 'qsky', d: '떠 있거나 밀려 가는 적에게는 치명타가 늘 터져요', s: '공중 늘 치명타', lg: 1, v: [1, 1] }];
for (const a of TQ_AF) { a.w = ''; a.pw = 1; a.tq = 1; AFX.push(a); AFXK[a.k] = a; }
Object.assign(AFXW, { qchain: 1, qgust: 1, qair: 1, qwind: 1, qstk: 1, qcd: 1, qheal: 1, qlift: 1, qdrag: 1, qsky: 1 });
const TQ_ROLL = TQ_AF.filter(a => !a.lg), TQ_NAMED = .12;
function tqRoll(ws) { const L = TQ_ROLL.filter(a => a.ws.includes(ws)), a = pick(L.length ? L : TQ_ROLL); return [a.k, a.k === 'qcd' ? Math.round(rnd(a.v[0], a.v[1]) * 10) / 10 : ri(a.v[0], a.v[1])]; }
const tqOf = it => it && !it.g && it.af ? it.af.filter(a => AFXK[a[0]] && AFXK[a[0]].tq) : [];
/* 이름난 장비(무작위 옵션)에 12%로 날림 옵션 하나 */
{ const f = makeItem; makeItem = function (bid, rar, ilv, o) { const it = f.apply(this, arguments); if (rar === 2 && !(o && (o.u || o.set)) && Math.random() < TQ_NAMED) it.af.push(tqRoll(afxSlot(BASE[bid]))); return it; }; }

/* ---- 날림 전해진 장비 3종: 바탕 부위만 정하고, 실제 바탕은 떨어질 때 레벨에 맞는 그 부위 장비 ---- */
const TQU = {
  u_tq_edge: { n: '벼랑 끝 깃발', base: 'cloak1', s: 'cloak', story: '끊어진 다리 끝에서 하늘을 향해 펄럭이던 깃발을 망토로 고쳐 지었다. 두르면 등 뒤로 바람이 밀어 준다.', fx: [['qlift', 1], ['qchain', 100], ['qstk', 4], ['tdist', 25]], st: 'hp' },
  u_tq_net: { n: '구름 그물 허리띠', base: 'belt1', s: 'belt', story: '구름을 건지던 어부의 그물을 꼬아 만든 허리띠. 지나간 자리의 바람까지 끌어모은다.', fx: [['qdrag', 1], ['qgust', 8], ['qwind', 3], ['trng', 30]], st: 'res' },
  u_tq_hand: { n: '하늘 던지기 장갑', base: 'glove1', s: 'gloves', story: '섬과 섬 사이로 짐을 던져 나르던 짐꾼의 장갑. 공중에 뜬 것은 무엇이든 정확히 잡아챈다.', fx: [['qsky', 1], ['qair', 20], ['qcd', 1], ['tboom', 60]], st: 'ac' } };
for (const id in TQU) { const U = TQU[id]; UNIQ.push({ id, n: U.n, base: U.base, story: U.story, fx: U.fx, lv: 12, tqu: 1 }); }
function tqBase(s, ilv) { let b = null; for (const B of BASES) if (B.s === s && !B.cls && B.lv <= ilv + 1 && (!b || B.lv > b.lv)) b = B; return b ? b.id : null; }
function tqUniq(ilv) { const id = pick(Object.keys(TQU)), U = TQU[id], it = makeItem(tqBase(U.s, ilv) || U.base, 3, Math.max(ilv, 12), { u: id });
  it.af.push(U.st === 'hp' ? ['hp', Math.round(20 + ilv * 2.5)] : U.st === 'res' ? ['res', Math.round(8 + ilv * .3)] : ['ac', Math.round(3 + ilv * .4)]); return it; }
/* 전해진 장비 굴림(rollUniq)에 12레벨부터 20%로 끼움. 보통 전해진 목록(rollUniq 안 UNIQ 필터)에서는 빠지게 tqu 표시 */
{ const f = rollUniq; rollUniq = function (ilv, cls) { if (ilv >= 12 && Math.random() < .2) return tqUniq(ilv); const S = UNIQ.filter(u => u.tqu); for (const u of S) u.gr = 'tq'; try { return f.apply(this, arguments); } finally { for (const u of S) delete u.gr; } }; }
/* mkUniq(굴지기 보상 등)로 이 셋이 불리면 레벨 맞는 바탕으로 */
{ const f = mkUniq; mkUniq = function (id, ilv) { return TQU[id] ? tqUniq(ilv) : f.apply(this, arguments); }; }

/* ---- 수치: calc 안 tbCalc 뒤에 P.tq ---- */
{ const f = tbCalc; tbCalc = function (P, m) { f.apply(this, arguments); const q = P.tq = {}; for (const a of TQ_AF) if (m[a.k]) q[a.k.slice(1)] = Math.min(m[a.k], TQ_CAP[a.k] || 1); }; }
/* 여러 장비에서 겹쳐도 넘지 않는 상한(줄줄이 150% · 끌기 10칸 · 공중 치명 40% · 바람 5 · 연속 +6초 · 다시 쓰기 1.5초 · 회복 6%) */
const TQ_CAP = { qchain: 150, qgust: 10, qair: 40, qwind: 5, qstk: 6, qcd: 1.5, qheal: 6 };
const tq = k => { const P = G && G.P; return P && P.tq ? P.tq[k] || 0 : 0; };
const tqAir = m => !!(m && (m.liftT > G.t || m.tossT > G.t));
/* 공중 치명타: rollDmg가 P.crit으로 굴리니 그 순간만 더함 */
{ const f = rollDmg; rollDmg = function (P, m, mult) { const q = P && P.tq; if (!q || !(q.air || q.sky) || P !== G.P || !tqAir(m)) return f.apply(this, arguments);
    const c0 = P.crit; P.crit = q.sky ? 100 : c0 + q.air; try { return f.apply(this, arguments); } finally { P.crit = c0; } }; }
/* 줄줄이: 날아가는 적 둘레 0.95칸 → ×(1+qchain%) */
{ const f = tossChain; tossChain = function (m, ux, uy) { f.apply(this, arguments); const k = tq('chain'); if (!k) return; const R = .95 * (1 + k / 100);
    for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.boss || o.D.fly || o.tossT > G.t) continue; const d = hyp(o.x - m.x, o.y - m.y); if (d <= .95 || d > R) continue;
      o.chainT = G.t; knock(o, ux, uy, 6); if (o.tossT > G.t) { G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .9, t: 0, life: .25, c: '#9fe8ff' }); noise(.12, .25, 1400, 1.2); } } }; }
/* 긴 연속: 4초 창을 늘림(연속 수 계산 전에 마지막 날린 때를 당겨 둠) */
{ const f = tossKill; tossKill = function (m) { const k = tq('stk'); if (k && TOSS.n && G.t - TOSS.t >= 3.95 && G.t - TOSS.t < 4 + k) TOSS.t = G.t - 3.95; return f.apply(this, arguments); }; }
/* 날린 뒤: 바람·다시 쓰기·생명력·소용돌이·띄우기 */
const TQG = [];
{ const f = tbOnToss; tbOnToss = function (m, d) { f.apply(this, arguments); const P = G.P, q = P.tq; if (!q || P.dead) return;
    const ok = d >= TOSS_STK_MIN, tag = [];
    if (ok && q.wind) { const w = Math.min(Math.round(P.mwind * .25), Math.floor(d / 10) * q.wind); if (w > 0) { P.wind = Math.min(P.mwind, P.wind + w); tag.push(`바람 +${w}`); } }
    if (ok && q.cd) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - q.cd);
    if (ok && q.heal) { const h = Math.round(P.mhp * q.heal / 100); P.hp = Math.min(P.mhp, P.hp + h); }
    if (q.gust) { if (TQG.length > 6) TQG.shift(); TQG.push({ x: m.x, y: m.y, r: q.gust, t: 0, life: 2.5, drag: !!q.drag, ux: m.tossU ? m.tossU[0] : 0, uy: m.tossU ? m.tossU[1] : 0, tk: 0 }); }
    if (q.lift && d >= 100) { let n = 0; for (const o of G.mobs) if (!o.dead && !o.fl && !o.D.boss && hyp(o.x - P.x, o.y - P.y) < 5) { liftMob(o, 1.2); n++; } if (n) { G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 5, t: 0, life: .45, c: '#bfefff' }); tag.push(`${n}마리 띄움`); } }
    if (tag.length && TOSS.hud && !TOSS.hud.sub) TOSS.hud.sub = tag.join(' · '); }; }
function tqTick(dt) { const P = G.P; for (let i = TQG.length - 1; i >= 0; i--) { const g = TQG[i]; g.t += dt; g.tk -= dt; if (g.t > g.life) { TQG.splice(i, 1); continue; }
    for (const d of G.drops) { if (d.got || hyp(d.x - g.x, d.y - g.y) > g.r) continue; const dx = P.x - d.x, dy = P.y - d.y, l = hyp(dx, dy); if (l < .6) continue; const s = Math.min(l - .5, 7 * dt); d.x += dx / l * s; d.y += dy / l * s; }
    if (g.drag && g.tk <= 0) { g.tk = .45; for (const o of G.mobs) { if (o.dead || o.fl || o.D.boss || o.D.fly || o.tossT > G.t) continue; const dx = g.x - o.x, dy = g.y - o.y, l = hyp(dx, dy); if (l > 3.5 || l < .4) continue; knock(o, dx / l, dy / l, 1.6); } } } }
{ const f = tbTick; tbTick = function (dt) { f.apply(this, arguments); if (G && G.P && TQG.length) tqTick(dt); }; }
/* 소용돌이 그림: 하늘색 고리가 안으로 감겨 듦(더하기 그림 없음) */
{ const f = tbGround; tbGround = function () { f.apply(this, arguments); for (const g of TQG) { const [sx, sy] = iso(g.x, g.y), a = Math.min(1, g.t * 5, (g.life - g.t) * 2), R = Math.min(g.r, 3) * 32;
    x.save(); x.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = 1 - ((g.t * 1.2 + i / 3) % 1); x.globalAlpha = .75 * a * (1 - k * .5); x.strokeStyle = i % 2 ? '#e8fbff' : '#6fd8ff'; x.beginPath(); x.ellipse(sx, sy, R * k + 6, (R * k + 6) * .5, G.t * 2 + i, 0, TAU * .7); x.stroke(); } x.restore(); } }; }

/* ---- 보이게: 카드 ☁ 줄, 바닥 이름표 짧은 말, 비교 ▲, 빛기둥 색 ---- */
const TQM = '☁️', TQC = '#4fb8e8', TQBEAM = '#6fe6ff', tqName = it => it && it.u && TQU[it.u];
function tqShort(it) { const L = tqOf(it); if (!L.length) return ''; const lg = L.find(a => AFXK[a[0]].lg); return TQM + ' ' + AFXK[(lg || L[0])[0]].s; }
{ const f = itemCard; itemCard = function (it, P) { let h = f.apply(this, arguments); if (!it || it.g || !it.id) return h;
    for (const [k, v] of tqOf(it)) { const t = afxText(k, v, P.cls); h = h.replace(`<div class="a" style="color:#e0a020">✦ ${t}</div>`, `<div class="a tqa" style="color:${AFXK[k].lg ? '#ff7a3a' : TQC};font-weight:700">${AFXK[k].lg ? '✸' : TQM} ${t}</div>`); }
    return h; }; }
{ const f = bestAfx; bestAfx = function (it, cls, skip, noPw) { const L = it && it.id ? tqOf(it).filter(a => !(skip && skip.includes(a[0]))) : []; return L.length ? TQM + ' ' + AFXK[(L.find(a => AFXK[a[0]].lg) || L[0])[0]].s : f.apply(this, arguments); }; }
/* 날림 점수: 옵션 하나 최대치 = +3%, 전해진 효과 = +6% (공격 점수에 곱함) */
function tqVal(Q) { const q = Q && Q.tq; if (!q) return 0; let v = 0; for (const a of TQ_AF) { const n = q[a.k.slice(1)]; if (n) v += a.lg ? .06 : .03 * Math.min(1.5, n / a.v[1]); } return v; }
const TQR = { off: 0 };
{ const f = gearRate; gearRate = function (Q) { const r = f.apply(this, arguments); return TQR.off ? r : r * (1 + tqVal(Q)); }; }
function tqNew(P, it) { const have = new Set(); for (const s in P.eq) for (const a of tqOf(P.eq[s] === P.eq[slotFor(P, it)] ? null : P.eq[s])) have.add(a[0]); const L = tqOf(it).filter(a => !have.has(a[0])); return L.length ? L.sort((a, b) => (AFXK[b[0]].lg || 0) - (AFXK[a[0]].lg || 0))[0] : null; }
{ const f = gearGainK; gearGainK = function (P, it, n) { TQR.off = 1; let r; try { r = f.apply(this, arguments); } finally { TQR.off = 0; } const nw = it && it.id ? tqNew(P, it) : null;
    if (!nw) return r; const s = TQM + ' ' + AFXK[nw[0]].s; return [r[0] && !/^전투력/.test(r[0]) ? s + ' · ' + r[0].split(' · ')[0] : s, [nw[0]].concat(r[1] || [])]; }; }
{ const f = gearCmpHtml; gearCmpHtml = function (P, it, key) { gearUp(P, it); TQR.off = 1; let h; try { h = f.apply(this, arguments); } finally { TQR.off = 0; } if (!h || !it || !it.id) return h; const nw = tqOf(it).filter(a => !tqOf(P.eq[slotFor(P, it)]).some(b => b[0] === a[0])), gone = tqOf(P.eq[slotFor(P, it)]).filter(a => !tqOf(it).some(b => b[0] === a[0]));
    if (!nw.length && !gone.length) return h; const row = nw.map(a => `<div class="r tqr"><span>☁️ 날림</span><span class="v">${AFXK[a[0]].s}</span><span class="g">▲ 새로</span></div>`).join('') + gone.map(a => `<div class="r tqr"><span>☁️ 날림</span><span class="v">${AFXK[a[0]].s}</span><span class="bd">▼ 빠짐</span></div>`).join('');
    return h.includes('<div class="rs">') ? h.replace('<div class="rs">', '<div class="rs">' + row) : h.replace(/<p class="m" style="margin:4px 2px">[^<]*<\/p>/, `<div class="rs">${row}</div>`); }; }
{ const f = lootPillar; lootPillar = function (d, it, sx, sy, col) { return f.call(this, d, it, sx, sy, tqName(it) ? TQBEAM : col); }; }
if (DEBUG) window.__tq = { uniq: tqUniq, roll: tqRoll, val: tqVal, mk: (b, r, l) => makeItem(b, r, l), G: TQG, onToss: (m, d) => { TOSS.hud = TOSS.hud || { s: "", sub: "" }; tbOnToss(m, d); }, calc: P => calc(P), rd: (m, k) => rollDmg(G.P, m, k || 1), drop: (l, f) => rollDrop(l, f, G.P.cls), uq: (l) => rollUniq(l, G.P.cls), walk: (x2, y2) => walk(G.Wd, x2, y2), voidAt: (x2, y2) => tossVoid(x2, y2) };

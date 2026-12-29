/* ---------- 하늘길 노가다 줄이기 (12/8 21:51 BK: 아들 시험 '노가다·앵벌이 같다' · 21:54 '스토리가 없어서 그런 것 같지 않나?') ----------
   측정(봇 40판 × 5직업): 싸움 칸이 모두 '물결 다 쓰러뜨리기'였고, 갈림길에 같은 '싸움'이 둘 셋, 싸움 한 번 80~97초.
   (1) 싸움 목표: 싸움 칸마다 목표 하나(node.obj = { k, n, d, ic, tn }) — 무너지는 섬 · 날려 떨어뜨리기 N · 바람 기둥 지키기 · 돌풍 · 몰이 · 무리 싸움(가끔),
       정예 칸은 정예 사냥(정예를 쓰러뜨리면 끝, 40초 안이면 덤). 목표마다 보상 쏠림(금화·점수·유물·장비·회복). 지도는 데이터 + 작은 글씨만(그림은 4zzn 디자인 몫).
   (2) 갈림길: 한 갈림길 안에 같은 칸(종류 + 목표)이 둘 나오지 않음. 층마다 줄 하나 더(6줄 + 우두머리) — 싸움을 늘이지 않고 칸 수로 판 길이를 맞춤.
   (3) 싸움 길이 50~85초: 목표를 이루면 바로 끝(남은 적은 바람이 쓸어 감), 시간이 다 되고 14초 지나도 남으면 쓸어 감. 우두머리는 그대로.
   (4) 첫 조합: 아직 이어진 조합이 없으면 보상에 '조합' 카드(바람 엮기 짝이 되는 기술 · 지금 성질과 이어지는 유물)를 넣음(첫 보상엔 둘). 이어지면 '조합!' 띠.
   (5) 보상 카드: 같은 종류 셋 없음(같은 종류 둘까지, 성질 바꾸기는 하나), 카드마다 '무엇이 바뀌나' 한 줄(Lv 3 → 5 · 피해 150% → 170% 등).
   (6) 이야기: 이야기 조각 12개(판이 끝날 때 하나씩, 조건: 층·우두머리·쓰러진 곳·만남), 우두머리 등장·쓰러짐 대사가 판을 거듭하며 이어짐,
       만남 칸은 층마다 RPG 인물(촌장 들메·풍차지기 대들보·항구지기 닻줄·상인 얼레·이야기꾼 솔바람) 이야기. 저장은 sky_run_meta_v1 (st·bk).
   끄개: __sky.rg().off = 1 (예전 그대로 + 측정만). 측정은 봇 out.rg(rnSimRun). */
const RG = { off: 0, NR: 7, m: null, tilt: '', st: 0, PH: 2, RAID: .5, D: { crumble: 66, knock: 82, pillar: 64, gust: 66, herd: 60, hunt: 75, plain: 62 }, DENSE: 3, EHP: [3.5, 4.5, 4.5], KHP: 1.15, /* 12/15 r5: 1.4→1.15(날려 떨어뜨리기 이룸 67→79%) */ KKB: 1.4, place: '' };
const rgOn = () => !RG.off && typeof RN !== 'undefined' && RN.on && RN.S;
/* ---- 목표 표 ---- */
const RGO = {
  crumble: { n: '무너지는 섬', d: '싸움터 가장자리가 무너져요. 금 간 땅으로 적을 몰아요', ic: 'crumble', tn: '금화 +70%', c: '#ffd27a' },
  knock: { n: '날려 떨어뜨리기', d: '', ic: 'knock', tn: '이 싸움 날리기 점수 ×1.5', c: '#9fe4ff' },
  pillar: { n: '바람 기둥 지키기', d: '적이 바람 기둥을 갉아요. 끝까지 지키면 유물 카드', ic: 'pillar', tn: '유물 카드 하나는 꼭', c: '#bfe8ff' },
  gust: { n: '돌풍 띠', d: '센 바람 띠가 모두를 밀어요. 바람 쪽으로 치면 멀리 날아가요', ic: 'gust', tn: '장비 하나', c: '#cfefff' },
  herd: { n: '몰이', d: '적이 싸움터 끝으로 달아나요. 놓치기 전에 잡아요', ic: 'herd', tn: '생명 25% 회복', c: '#b6f0a0' },
  hunt: { n: '정예 사냥', d: '정예를 쓰러뜨리면 끝. 40초 안이면 금화·점수 덤', ic: 'hunt', tn: '빨리 잡으면 덤', c: '#ff9a7a' },
  plain: { n: '무리 싸움', d: '적 무리를 모두 쓰러뜨려요', ic: 'plain', tn: '', c: '#e9dcc6' } };
const rgKnockQ = f => 3 + f;
const rgObjD = (k, f) => k === 'knock' ? `적 ${rgKnockQ(f)}마리를 섬 밖으로 날리면 끝나요` : RGO[k].d;
function rgObjFill(o, f) { const O = RGO[o.k]; if (!O) return o; o.n = O.n; o.d = rgObjD(o.k, f); o.ic = O.ic; o.tn = O.tn; if (o.k === 'knock') o.q = rgKnockQ(f); return o; }
const RGL = { pillarDownS: '끝까지 지키지 못했어요', done: '목표 완료', fail: '목표를 놓쳤어요', sweep: '바람이 남은 적을 쓸어 갔어요', combo: '조합!', cards: '조합', pillarDown: '바람 기둥이 무너졌어요', esc: '달아남!', caught: '잡았다!', huntFast: '빠른 사냥!', fork: '갈림길' };
/* ---- 지도: 6줄 + 우두머리, 싸움 칸마다 목표, 한 갈림길 안에 같은 칸 없음 ---- */
{ const f = rnGenMap; rnGenMap = function (seed) { if (RG.off || (typeof RN3 !== 'undefined' && RN3.off)) return f.apply(this, arguments); return rgGenMap(seed); }; }
function rgGenMap(seed) { const R = srand(seed >>> 0), F = [], sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, NR = RG.NR;
  for (let f = 0; f < 3; f++) { const N = [], rows = [], sz = [2 + (R() < .5 ? 1 : 0), 3]; for (let r = 2; r < NR; r++) sz.push(2 + (R() < .5 ? 1 : 0));
    while (sz.reduce((a, b) => a + b) > 2 * NR + 2) { const i = 1 + Math.floor(R() * (NR - 1)); if (sz[i] > 2) sz[i]--; }
    sz.forEach((n, r) => { rows.push([]); for (let i = 0; i < n; i++) { const nd = { id: N.length, r, x: (i + .5) / n + (n > 1 ? (R() - .5) * .1 : 0), t: 'fight', nx: [] }; N.push(nd); rows[r].push(nd); } });
    const boss = { id: N.length, r: NR, x: .5, t: 'boss', nx: [] }; N.push(boss); rows.push([boss]);
    const link = (a, b) => { if (!a.nx.includes(b.id)) a.nx.push(b.id); }, cross = (A, a, b) => A.some(o => o !== a && o.nx.some(j => { const q = N[j]; return (o.x < a.x && q.x > b.x) || (o.x > a.x && q.x < b.x); }));
    for (let r = 0; r < NR; r++) { const A = rows[r], B = rows[r + 1];
      A.forEach((a, i) => { const j = Math.round(i / Math.max(1, A.length - 1) * (B.length - 1)); link(a, B[j]); });
      B.forEach(b => { if (!A.some(a => a.nx.includes(b.id))) { let best = A[0]; for (const a of A) if (Math.abs(a.x - b.x) < Math.abs(best.x - b.x)) best = a; link(best, b); } });
      A.forEach(a => { if (R() < .45 && B.length > 1) { const near = B.filter(b => !a.nx.includes(b.id)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; if (near && Math.abs(near.x - a.x) < .6 && !cross(A, a, near)) link(a, near); } }); }
    const T = [null, sh(['fight', 'event', 'shop']), sh(['elite', 'fight', f ? 'shop' : 'event']), sh(['fight', 'event', 'fight']), sh(['fight', 'event', f ? 'elite' : 'shop'])].concat(NR > 6 ? [sh(['fight', 'event', 'fight'])] : [], [sh(['well', 'fight', f ? 'elite' : 'event'])]);
    for (let r = 1; r < NR; r++) rows[r].forEach((n, i) => n.t = (T[r] || T[3])[i % 3]);
    if (!rows[NR - 1].some(n => n.t === 'well')) rows[NR - 1][0].t = 'well'; if (!rows[2].some(n => n.t === 'elite') && f) rows[2][0].t = 'elite';
    /* 목표: 줄 안에서 서로 다르게, 바로 앞 칸(부모)과도 다르게. 무리 싸움은 층마다 하나까지 */
    let plainN = 0; for (let r = 0; r < NR; r++) { const used = new Set();
      for (const n of rows[r]) { if (n.t === 'elite') { n.obj = rgObjFill({ k: 'hunt' }, f); continue; } if (n.t !== 'fight') continue;
        const par = N.filter(a => a.nx.includes(n.id) && a.obj).map(a => a.obj.k), pool = sh(['crumble', 'knock', 'pillar', 'gust', 'herd', 'crumble', 'knock', 'pillar', 'gust', 'herd'].concat(plainN || r === 0 ? [] : ['plain', 'plain']));
        let k = pool.find(q => !used.has(q) && !par.includes(q)) || pool.find(q => !used.has(q)) || 'plain'; used.add(k); if (k === 'plain') plainN++; n.obj = rgObjFill({ k }, f); } }
    F.push(N); }
  return F; }
const rgKey = n => n.t + (n.obj && !RG.off ? ':' + n.obj.k : '');
/* 판을 다시 열면 목표 글씨를 지금 말로 다시 채움(영어 페이지에서 이어 하기) */
{ const f = rnBoot; rnBoot = function (S) { const r = f.apply(this, arguments); try { if (S && S.map) S.map.forEach((N, fi) => N.forEach(n => { if (n.obj) rgObjFill(n.obj, fi); })); RG.lk = rgLinks(G.P, S).map(q => q.id); } catch (e) {} return r; }; }
/* ---- 측정(봇·사람 공통, 끄개와 무관) ---- */
function rgClock() { const S = RN.S; return S ? S.t + (RN.sim ? (RG.m ? RG.m.ui : 0) + (S.rpUi || 0) : 0) : 0; }
{ const f = rnNew; rnNew = function () { const S = f.apply(this, arguments); RG.m = { forks: 0, same: 0, allFight: 0, fights: [], rw: 0, rwSame2: 0, rwSame3: 0, rwPair: 0, combo1: -1, comboN: 0, ui: 0, firstLinkCard: -1 }; RG.lk = []; return S; }; }
{ const f = rnGo; rnGo = function (n, resume) { if (RN.on && RN.S && RG.m && !resume) { const L = rnAvail(); if (L.length >= 2) { RG.m.forks++; const ks = L.map(rgKey); if (new Set(ks).size < ks.length) RG.m.same++; if (L.every(q => q.t === 'fight' || q.t === 'elite')) RG.m.allFight++; } if (RN.sim && !(n.t === 'fight' || n.t === 'elite' || n.t === 'boss')) RG.m.ui += 15; }
  return f.apply(this, arguments); }; }
/* ---- 조합(이어짐): 바람 엮기 짝 · 유물 + 성질 · 유물 + 유물 ---- */
const RGLK = [
  { a: 'fbolt', nat: 'S', d: '번개에 맞은 적이 떠올라 어디서든 날아가요' }, { a: 'pullring', nat: 'L', d: '끌어모은 적이 떠올라, 밀면 날아가요' },
  { a: 'bstorm', nat: 'B', d: '묶인 적이 쓰러지면 둘레 적이 밀려나요' }, { a: 'lowsky', nat: 'P', d: '밀어낸 적이 40% 더 멀리 날아가요' },
  { a: 'eye', nat: 'L', d: '끌어모아 같이 날리면 연쇄가 2씩' }, { a: 'finisher', nat: 'U', d: '띄우고 마무리하면 아주 멀리' },
  { a: 'wchain', wv: 1, d: '엮기가 터질 때마다 연쇄 배수 +1' }, { a: 'echo', wv: 1, d: '엮기가 한 번 더 터져요' },
  { a: 'domino', b: 'eye', d: '부딪혀 같이 날린 적마다 연쇄 2씩' }, { a: 'sailram', b: 'domino', d: '구르기로 민 적이 줄줄이 날아가요' },
  { a: 'rewind', b: 'draft', d: '날릴 때마다 기술 대기와 생명이 같이 돌아와요' }, { a: 'purse', b: 'lowsky', d: '멀리 날릴수록 금화가 더' }, { a: 'kite', b: 'finisher', d: '정예도 띄워 날리면 점수 2배' } ];
function rgNats(P, plus) { const s = new Set(); for (const id of P.slots) if (id && id !== 'ult' && WVT[id]) s.add(WVT[id]); if (plus) s.add(plus); return s; }
function rgLinks(P, S, o) { const nat = rgNats(P, o && o.nat), rel = new Set(S.rel.concat(o && o.rel ? [o.rel] : [])), out = [];
  for (const k in WVC) if (nat.has(k[0]) && nat.has(k[1])) out.push({ id: 'w:' + k, n: WVC[k].n, d: WVC[k].d });
  const wv = out.length > 0;
  for (const L of RGLK) { if (!rel.has(L.a)) continue; const A = RNRI[L.a]; if (!A) continue;
    if (L.nat && nat.has(L.nat)) out.push({ id: L.a + ':' + L.nat, n: `${A.n} + ${WVN[L.nat]}`, d: L.d });
    else if (L.wv && wv) out.push({ id: L.a + ':wv', n: `${A.n} + 바람 엮기`, d: L.d });
    else if (L.b && rel.has(L.b) && RNRI[L.b]) out.push({ id: L.a + ':' + L.b, n: `${A.n} + ${RNRI[L.b].n}`, d: L.d }); }
  return out; }
/* 카드 하나를 고르면 새로 생기는 조합 */
function rgOptLink(o) { const P = G.P, S = RN.S; if (!P || !S) return null; let h = null;
  if (o.k === 'skill') { if (!P.slots.slice(0, 3).some(s => !s)) return null; h = { nat: WVT[o.id] }; } else if (o.k === 'relic') h = { rel: o.id };
  else if (o.k === 'nat') { const P2 = Object.assign({}, P, { slots: P.slots.map(id => id === o.id ? '__x' : id) }); WVT.__x = o.tg; try { const a = new Set(rgLinks(P, S).map(q => q.id)), b = rgLinks(P2, S).filter(q => !a.has(q.id)); return b[0] || null; } finally { delete WVT.__x; } }
  else return null;
  const a = new Set(rgLinks(P, S).map(q => q.id)); return rgLinks(P, S, h).find(q => !a.has(q.id)) || null; }
/* 고른 뒤 새 조합이 생겼는지 */
function rgComboCheck() { const P = G && G.P, S = RN.S; if (!P || !S || !RG.m) return []; const L = rgLinks(P, S), had = new Set(RG.lk || []), nw = L.filter(q => !had.has(q.id)); RG.lk = L.map(q => q.id);
  if (nw.length) { RG.m.comboN += nw.length; if (RG.m.combo1 < 0) RG.m.combo1 = Math.round(rgClock()); S.rgCombo = (S.rgCombo || []).concat(nw.map(q => q.n)).slice(-12); } return nw; }
/* ---- 보상: 같은 종류 셋 없음 · 첫 조합 카드 ---- */
{ const f = rnOpts; rnOpts = function (kind) { let out = f.apply(this, arguments); if (RG.off || !RN.S || !G || !G.P) return rgRwStat(out);
  try { const S = RN.S, P = G.P, cnt = k => out.filter(o => o.k === k).length, key = o => o.k + ':' + o.id + ':' + (o.i != null ? o.i : '') + ':' + (o.tg || '');
    /* 같은 종류는 둘까지, 성질 바꾸기는 하나 */
    for (let tries = 0; tries < 6; tries++) { const bad = out.findIndex((o, i) => (o.k === 'nat' && out.findIndex(q => q.k === 'nat') !== i) || cnt(o.k) > 2 && out.findIndex(q => q.k === o.k) !== i); if (bad < 0) break;
      const alt = f.apply(this, arguments).find(o => o.k !== out[bad].k && cnt(o.k) < 2 && !(o.k === 'nat' && cnt('nat')) && !out.some(q => key(q) === key(o))); out[bad] = alt || { k: 'heal' }; }
    if (out.filter(o => o.k === 'heal').length > 1) out = out.filter((o, i) => o.k !== 'heal' || out.findIndex(q => q.k === 'heal') === i);
    /* 목표 쏠림: 유물 카드 하나는 꼭 */
    if (RG.tilt === 'relic' && !out.some(o => o.k === 'relic')) { const r = rnRelicRand(); if (r) out[out.length - 1] = { k: 'relic', id: r.id }; }
    /* 첫 조합: 아직 이어진 것이 없으면 조합 카드(첫 보상엔 둘) */
    if (kind !== 'relic' && !rgLinks(P, S).length) { const want = (S.picks || []).length === 0 ? 2 : 1, C = [];
      if (P.slots.slice(0, 3).some(s => !s)) for (const s of SKILLS[P.cls]) if (!P.sk[s.id] && (s.req || 1) <= P.lv && s.t !== 'ult' && WVT[s.id] && rgOptLink({ k: 'skill', id: s.id })) C.push({ k: 'skill', id: s.id });
      { const ban = typeof rn3RelicBan === 'function' ? rn3RelicBan() : []; for (const r of RNR) if (!S.rel.includes(r.id) && !ban.includes(r.id) && rgOptLink({ k: 'relic', id: r.id })) C.push({ k: 'relic', id: r.id }); }
      const have = out.filter(o => rgOptLink(o)).length; let need = want - have;
      const pk = L => L[Math.floor(rnRand() * L.length)];
      for (const kk of ['skill', 'relic']) { if (need <= 0) break; const L = C.filter(o => o.k === kk && !out.some(q => q.k === o.k && q.id === o.id)); if (!L.length) continue; const j = out.findIndex(o => !rgOptLink(o)); if (j < 0) break; out[j] = pk(L); need--; }
      if (RG.m && RG.m.firstLinkCard < 0) RG.m.firstLinkCard = out.filter(o => rgOptLink(o)).length; }
    /* 마지막으로 다시: 같은 종류 셋이면 조합이 아닌 카드 하나를 다른 종류로 */
    for (const k of ['skill', 'up', 'relic', 'fork', 'nat']) if (cnt(k) > 2) { const j = out.map((o, i) => [o, i]).filter(([o]) => o.k === k && !rgOptLink(o)).map(q => q[1]).pop(); const alt = f.apply(this, arguments).find(o => o.k !== k && !out.some(q => key(q) === key(o))); out[j == null ? out.length - 1 : j] = alt || { k: 'heal' }; }
  } catch (e) { console.warn(e); }
  return rgRwStat(out); }; }
function rgRwStat(out) { const m = RG.m; if (!m || !out || out.length < 2) return out; m.rw++; const ks = out.map(o => o.k); const mx = Math.max(...ks.map(k => ks.filter(q => q === k).length)); if (mx >= 2) m.rwSame2++; if (mx >= 3) m.rwSame3++;
  if (out.some((o, i) => out.some((q, j) => j > i && q.k === o.k && q.id && q.id === o.id))) m.rwPair++; return out; }
/* 카드마다 '무엇이 바뀌나' + 조합 표시 */
function rgChange(o) { const P = G.P, S = RN.S; if (!P || !S) return '';
  if (o.k === 'skill') { const i = P.slots.findIndex((s, j) => j < 3 && !s); return i >= 0 ? `기술 칸 ${i + 1}에 들어가요${WVT[o.id] ? ` · ${WVN[WVT[o.id]]}` : ''}` : '기술 칸이 꽉 찼어요'; }
  if (o.k === 'up' || o.k === 'fork') { const s = skFind(P, o.id); if (!s) return ''; const a = P.sk[o.id] || 1, b = o.k === 'up' ? Math.min(12, a + 2) : Math.max(5, a), m1 = Math.round(((s.m || 0) + (s.ml || 0) * (a - 1)) * 100), m2 = Math.round(((s.m || 0) + (s.ml || 0) * (b - 1)) * 100);
    return s.m ? `Lv ${a} → ${b} · 피해 ${m1}% → ${m2}%` : `Lv ${a} → ${b}`; }
  if (o.k === 'nat') return `${WVN[WVT[o.id]] || '-'} → ${WVN[o.tg]}`;
  if (o.k === 'relic') return `가진 유물 ${S.rel.length}개 → ${S.rel.length + 1}개`;
  if (o.k === 'heal') { const a = Math.ceil(P.hp), b = Math.ceil(Math.min(P.mhp, P.hp + P.mhp * .3)); return `생명 ${a} → ${b} / ${P.mhp}`; }
  if (o.k === 'pot') { const n = count('pot'); return `물약 ${n} → ${n + 1}`; }
  return ''; }
{ const f = rnCard; rnCard = function (o, i, extra) { let h = f.apply(this, arguments); if (RG.off || !o || !RN.S) return h; try { const ch = rgChange(o), L = rgOptLink(o);
    const add = (L ? `<span class="rg-cb"><i>${rnEsc(RGL.cards)}</i> ${rnEsc(L.n)}</span>` : '') + (ch ? `<span class="rg-ch">${rnEsc(ch)}</span>` : '');
    if (L) h = h.replace('class="rn-card', 'class="rn-card rg-lk'); h = h.replace(/<\/button>$/, add + '</button>'); } catch (e) {} return h; }; }
/* 고른 뒤 '조합!' */
{ const f = rnAct; rnAct = function (a, ds) { const pre = RN.S && G && G.P && (a === 'pick' || a === 'buy' || a === 'ev' || a === 'wnat'); if (pre && RG.lk == null) RG.lk = rgLinks(G.P, RN.S).map(q => q.id);
  const r = f.apply(this, arguments); if (pre && RN.S && !RN.S.done) { const nw = rgComboCheck(); if (nw.length && !RG.off && RN.ui && !RN.sim) { RN.ui.combo = nw; sfx('lvl'); rnRender(); } } return r; }; }
{ const f = rnApply; rnApply = function (o) { const r = f.apply(this, arguments); if (RN.sim) rgComboCheck(); return r; }; }
/* ---- 싸움: 목표 켜기 ---- */
{ const f = rnFight; rnFight = function (n) { rgStoryBossLine(n); RG.place = !RG.off && n.obj && n.obj.k === 'knock' ? 'edge' : ''; let r; try { r = f.apply(this, arguments); } finally { rgStoryBossLine(null); RG.place = ''; } const R = RN.room; if (!R || RG.off || !n.obj || !RGO[n.obj.k] || R.k === 'boss') return r;
  const S = RN.S, k = n.obj.k, fl = S.f; rgLanesOff(); R.obj = { k, c: 0, esc: 0, run: 0, ok: 0, q: n.obj.q || rgKnockQ(fl), t0: R.t };
  R.dur = (RG.D[k] || R.dur) + (k === 'plain' ? fl * 4 : 0);
  if (k === 'pillar') rgPillarMake(R); if (k === 'gust') rgLanesMake(R); if (k === 'crumble') R.obj.nx = 3; rgTag(R, G.mobs.filter(m => !m.dead && !m.D.big)); /* 첫 물결은 rnFight 안에서 이미 나옴 */
  if (!RN.sim) { G.cut = { s: n.obj.sn || RGO[k].n, c: n.obj.st ? '#8fd0ff' : RGO[k].c, t: 0 }; /* 12/15 r5: 부탁 칸은 큰 띠도 부탁 이름·파랑 */ say(n.obj.d || RGO[k].d, RGO[k].c); }
  return r; }; }
{ const f = rnWave; rnWave = function () { const R = RN.room, o = R && R.obj; if (!o || RG.off) return f.apply(this, arguments);
  const before = new Set(G.mobs), k0 = R.k; if (o.k === 'hunt' && R.wave >= 1) R.k = 'fight'; let r; try { r = f.apply(this, arguments); } finally { R.k = k0; }
  rgTag(R, G.mobs.filter(m => !before.has(m) && !m.dead && !m.D.big)); if (o.k === 'knock') R.nx = Math.min(R.nx, R.t + 7);
  return r; }; }
function rgTag(R, nw) { const o = R.obj;
  if (o.k === 'knock') for (const m of nw) m.hp = m.mhp = Math.round(m.mhp * RG.KHP);
  if (o.k === 'hunt') for (const m of nw) if (m.elite && !m.rgE) { m.rgE = 1; m.hp = m.mhp = Math.round(m.mhp * (RG.EHP[RN.S.f] || 5)); }
  if (o.k === 'herd') for (const m of nw) if (!RN2RANGED[m.rk] && !m.elite) { m.rgRun = 1; m.rgFT = rnd(.3, 1.6); o.run++; }
  if (o.k === 'pillar') for (const m of nw) if (!RN2RANGED[m.rk] && m.rk !== 'bomb' && !m.elite && Math.random() < RG.RAID) m.rgRaid = 1; }
function rgSweep(R) { for (const m of G.mobs) { if (m.dead || m.D.big) continue; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .4, c: '#e8f4ff' }); m.hp = 0; killMob(m, false); } if (!RN.sim) say(RGL.sweep, '#cfefff', 1); }
function rgDone(R, ok) { const o = R.obj; if (!o || o.end) return; o.end = 1; o.ok = ok ? 1 : 0; R.over = 1; rgSweep(R); rnClear(); }
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments), R = RN.room; if (!R || R.done || !R.obj || RG.off || G.P.dead) return r; const o = R.obj, P = G.P;
  if (RG.DENSE && R.t < R.dur - 6 && R.nx - R.t > RG.DENSE && o.elD == null && !G.mobs.some(m => !m.dead && !m.D.big)) R.nx = R.t + RG.DENSE; /* 마당이 비면 3초 뒤 다음 물결(기다리는 시간 줄임) */
  if (o.k === 'knock') o.c = R.tossN + (o.fall || 0); if (o.k === 'knock' && o.c >= o.q) { rgDone(R, 1); return r; }
  if (o.k === 'hunt') { if (!o.el) o.el = G.mobs.find(m => m.elite && !m.dead); if (o.el && o.el.dead && o.elD == null) { o.elD = R.t; o.ok0 = R.t - o.t0 <= 40 ? 1 : 0; R.over = 1; if (o.ok0 && !RN.sim) G.txt.push({ x: o.el.x, y: o.el.y, z: 2.8, t: 0, s: RGL.huntFast, c: '#ff9a7a', pop: 1, big: 1 }); } if (o.elD != null && R.t - o.elD > 10) { rgDone(R, o.ok0); return r; } }
  if (o.k === 'crumble' && R.t >= o.nx && R.t < R.dur) { o.nx = R.t + Math.max(2.4, 4 - R.t / 30); rgCrack(R); }
  if (o.k === 'herd') rgHerd(R, dt);
  if (o.k === 'pillar') { const Pl = o.pl; if (Pl && Pl.hp <= 0 && !Pl.down) { Pl.down = 1; if (!RN.sim) { say(o.st ? RGL.pillarDownS : RGL.pillarDown, '#ff8a74', 1); G.shake = Math.max(G.shake, 6); } } if (Pl && !Pl.down && R.t >= R.dur) { rgDone(R, 1); return r; } }
  if (o.k === 'gust') rgGustPush(dt);
  if (R.t > R.dur + 14 && !R.done) { rgDone(R, o.k === 'crumble' || o.k === 'gust' || o.k === 'plain' || (o.k === 'herd' && o.esc <= o.run / 3)); return r; }
  return r; }; }
/* 끝나면: 목표 판정(시간·전멸로 끝난 경우) + 보상 쏠림 */
{ const f = rnClear; rnClear = function () { const R = RN.room, S = RN.S, o = R && R.obj; if (R && !R.done && o && !o.end) { o.end = 1; o.ok = o.k === 'crumble' || o.k === 'gust' || o.k === 'plain' ? 1 : o.k === 'herd' ? (o.esc <= o.run / 3 ? 1 : 0) : o.k === 'pillar' ? (o.pl && !o.pl.down ? 1 : 0) : o.k === 'hunt' ? (o.ok0 || 0) : 0; }
  const r = f.apply(this, arguments);
  if (R && o && S && !RG.off) { rgLanesOff(); const tl = o.ok ? o.k : '';
    if (tl === 'crumble' && R.gold) { const b = Math.round(R.gold * .7); S.gold += b; R.gold += b; }
    if (tl === 'herd') rnHealF(.25);
    if (tl === 'gust' && typeof rn3Pend === 'function' && !RN3.off) rn3Pend().push(rn3Item(rn3Roll([[1, 60], [2, 40]])));
    if (tl === 'hunt') { const b = 25 + S.f * 10; S.gold += b; R.gold = (R.gold || 0) + b; S.score += 250 * (S.f + 1); }
  }
  if (R && RG.m) RG.m.fights.push([S.f, R.k, o ? o.k : '', Math.round(R.t), o ? o.ok : -1]);
  if (R && R.k === 'boss') rgStoryBossDown(S.f);
  return r; }; }
{ const f = rnAfterFight; rnAfterFight = function () { const R = RN.room, o = R && R.obj; RG.tilt = o && o.ok ? o.k : ''; if (RN.sim && RG.m) RG.m.ui += 12; if (o && !RG.off && RN.S) RN.S.rgRes = { k: o.k, ok: o.ok }; let r; try { r = f.apply(this, arguments); } finally { RG.tilt = ''; } return r; }; } /* 보상 창을 그리기 전에 판에 둠(장비 창이 먼저 떠도 보임) */
/* 날려 떨어뜨리기: 섬 끝이 가까운 마당 · 적이 더 잘 밀림 · 이 싸움 날리기 점수 ×1.5 */
{ const f = rnPlace; rnPlace = function (p) { if (p || RG.place !== 'edge') return f.apply(this, arguments); const Wd = G.Wd, L = rnSpots().map(q => [q, Wd.ed[Wd.id(Math.floor(q[0]), Math.floor(q[1]))] || 9]).sort((a, b) => a[1] - b[1]), n = Math.max(1, Math.ceil(L.length * .15)); return f.call(this, L[Math.floor(rnRand() * n)][0]); }; }
{ const f = knock; knock = function (m, dx, dy, F) { const R = RN.on && RN.room; if (!RG.off && R && R.obj && R.obj.k === 'knock' && !R.done) F *= RG.KKB; return f.call(this, m, dx, dy, F); }; }
{ const f = rnBurstEnd; rnBurstEnd = function () { const S = RN.S, s0 = S ? S.score : 0, r = f.apply(this, arguments), R = RN.room; if (!RG.off && S && R && R.obj && R.obj.k === 'knock' && S.score > s0) { const b = Math.round((S.score - s0) * .5); S.score += b; if (S.sb) S.sb.toss += b; } return r; }; }
/* 무너지는 섬: 적 발밑(반)·싸움터 바깥 고리(반)에 금 → 0.9초 뒤 뚫림(4zd-isle) */
function rgCrack(R) { if (typeof ISL === 'undefined') return; if (ISL.wd !== G.Wd) isleSetup(); const P = G.P, L = G.mobs.filter(m => !m.dead && !m.D.big && !m.D.fly && hyp(m.x - R.cx, m.y - R.cy) < RN_AR);
  for (let k = 0; k < 14; k++) { let x2, y2; const m = L.length && Math.random() < .55 ? pick(L) : null;
    if (m) { x2 = m.x + rnd(-.4, .4); y2 = m.y + rnd(-.4, .4); } else { const a = Math.random() * TAU, d = rnd(6.5, RN_AR - .5); x2 = R.cx + Math.cos(a) * d; y2 = R.cy + Math.sin(a) * d; }
    const r = rnd(1.1, 1.5); if (!walk(G.Wd, x2, y2) || hyp(P.x - x2, P.y - y2) < r + 1.2 || ISL.cr.some(h => hyp(h.x - x2, h.y - y2) < h.r + r + .2)) continue;
    ISL.cr.push({ x: x2, y: y2, r, st: 0, t: 0, id: Math.random() * 999 | 0, lone: 1, rg: 1 }); if (!RN.sim) { noise(.4, .18, 140, .5); G.shake = Math.max(G.shake, 2); } return; } }
{ const f = killMob; killMob = function (m, fell) { const was = m && m.dead, r = f.apply(this, arguments), R = RN.on && RN.room; if (R && R.obj && !was && m.dead && fell && R.obj.k === 'crumble') R.obj.c++; if (R && R.obj && !was && m.dead && fell && !m.toss && R.obj.k === 'knock') R.obj.fall = (R.obj.fall || 0) + 1; if (R && R.obj && !was && m.dead && m.rgRun) R.obj.c++; return r; }; }
/* 몰이: 2~3초씩 겁먹고 달아남, 싸움터 끝에 닿으면 달아남 */
function rgHerd(R, dt) { const o = R.obj; for (const m of G.mobs) { if (!m.rgRun || m.dead) continue; m.rgFT -= dt; if (m.rgFT <= 0) { m.rgFT = rnd(4, 5.5); m.fear = rnd(2, 2.8); }
    if (hyp(m.x - R.cx, m.y - R.cy) > RN_AR - .4 && !(m.kx || m.ky) && !m.toss) { o.esc++; m.rgRun = 0; if (!RN.sim) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.1, t: 0, life: .45, c: '#ff8a74' }); G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: RGL.esc, c: '#ff8a74', pop: 1 }); } G.mobs = G.mobs.filter(q => q !== m); } } }
/* 바람 기둥: 습격 적은 주인공 대신 기둥을 노림(G.P를 기둥으로 잠깐 바꿔 원래 몸짓·예고·공격 그대로) */
function rgPillarMake(R) { const P = G.P; let p = null; for (let k = 0; k < 30 && !p; k++) { const a = Math.random() * TAU, x2 = R.cx + Math.cos(a) * 2.4, y2 = R.cy + Math.sin(a) * 2.4; if (walk(G.Wd, x2, y2) && walk(G.Wd, x2 + .4, y2) && walk(G.Wd, x2 - .4, y2)) p = [x2, y2]; }
  p = p || [R.cx, R.cy]; R.obj.pl = { x: p[0], y: p[1], hp: P.mhp * RG.PH, mhp: P.mhp * RG.PH, hitT: -9 }; }
{ const f = mobUpdate; mobUpdate = function (m, dt) { const R = RN.on && RN.room, Pl = R && R.obj && R.obj.pl; if (!m.rgRaid || !Pl || Pl.down || m.dead || R.done || RG.off) return f.apply(this, arguments);
  const P0 = G.P; if (hyp(P0.x - m.x, P0.y - m.y) < 2.2 || m.rgAgg > G.t) return f.apply(this, arguments); const fp = Object.create(P0); fp.x = Pl.x; fp.y = Pl.y; fp.rgPl = Pl; G.P = fp; RG.raid = Pl; try { return f.apply(this, arguments); } finally { G.P = P0; RG.raid = null; } }; }
{ const f = hurtPlayer; hurtPlayer = function (d, src) { const Pl = RG.raid; if (Pl && typeof d === 'number') { Pl.hp -= d; Pl.hitT = G.t; if (src && src.D) src.rgAgg = 0; return; } return f.apply(this, arguments); }; }
{ const f = hitMob; hitMob = function (m) { const r = f.apply(this, arguments); if (m && m.rgRaid) m.rgAgg = G.t + 2.5; return r; }; } /* 맞으면 잠깐 주인공을 노림 */
/* 돌풍: 싸움터를 가로지르는 바람 띠 둘(4zd-isle 떠도는 바람을 빌림), 더 세게 */
function rgLanesMake(R) { if (typeof ISL === 'undefined') return; if (ISL.wd !== G.Wd) isleSetup(); for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; ISL.wl.push({ k: -1, cx: R.cx, cy: R.cy, R: RN_AR * .9, ux: Math.cos(a), uy: Math.sin(a), ph: i * 7, w: 3.4, x: R.cx, y: R.cy, on: 0, rg: 1 }); } }
function rgLanesOff() { if (typeof ISL !== 'undefined' && ISL.wl) ISL.wl = ISL.wl.filter(L => !L.rg); }
function rgGustPush(dt) { if (typeof ISL === 'undefined') return; const P = G.P; for (const L of ISL.wl) { if (!L.rg || L.on !== 2) continue;
  for (const m of G.mobs) { if (m.dead || m.D.big || m.hang) continue; const q = wlAt(m); if (q === L) move(m, L.ux * 1.4 * (isHeavy(m) ? .4 : 1) * dt, L.uy * 1.4 * (isHeavy(m) ? .4 : 1) * dt); }
  if (!P.dead && !(P.dodge > 0) && wlAt(P) === L) move(P, L.ux * .9 * dt, L.uy * .9 * dt); } }
/* ---- 그리기: 기둥 · 목표 줄 ---- */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments), R = RN.on && RN.room, Pl = R && !R.done && R.obj && R.obj.pl; if (!Pl || RG.off) return r;
  const [sx, sy] = iso(Pl.x, Pl.y), k = Math.max(0, Pl.hp / Pl.mhp), hit = G.t - Pl.hitT < .15; x.save();
  x.fillStyle = 'rgba(20,30,40,.3)'; x.beginPath(); x.ellipse(sx, sy + 4, 34, 16, 0, 0, TAU); x.fill();
  x.fillStyle = '#8d8172'; x.beginPath(); x.ellipse(sx, sy, 26, 12, 0, 0, TAU); x.fill(); x.fillStyle = '#b8ab98'; x.beginPath(); x.ellipse(sx, sy - 5, 24, 11, 0, 0, TAU); x.fill(); x.strokeStyle = '#564c43'; x.lineWidth = 1.5; x.stroke();
  if (!Pl.down) { const H = 120, g = x.createLinearGradient(0, sy - H, 0, sy); g.addColorStop(0, 'rgba(200,240,255,0)'); g.addColorStop(.5, hit ? 'rgba(255,190,170,.55)' : 'rgba(170,225,255,.5)'); g.addColorStop(1, hit ? 'rgba(255,200,190,.95)' : 'rgba(200,240,255,.9)'); x.fillStyle = g; x.beginPath(); x.moveTo(sx - 14, sy - 6); x.lineTo(sx - 8, sy - H); x.lineTo(sx + 8, sy - H); x.lineTo(sx + 14, sy - 6); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const u = ((G.t * .55 + i / 4) % 1), y0 = sy - 8 - u * (H - 14), rw = 16 - u * 7; x.globalAlpha = 1 - u * .7; x.beginPath(); x.ellipse(sx, y0, rw, rw * .32, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
  else { x.strokeStyle = '#564c43'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 14, sy - 8); x.lineTo(sx + 2, sy - 2); x.lineTo(sx + 12, sy - 9); x.stroke(); }
  const bw = 60, by = sy - 134; x.fillStyle = 'rgba(33,29,26,.92)'; x.fillRect(sx - bw / 2 - 2, by - 2, bw + 4, 10); x.fillStyle = k > .35 ? '#7fd1ff' : '#ff8a74'; x.fillRect(sx - bw / 2, by, bw * k, 6); x.restore(); return r; }; }
/* 돌풍 띠: 예고(점선 테) · 부는 동안(옅은 띠 + 흐르는 화살) */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (RG.off || typeof ISL === 'undefined' || !RN.on || !RN.room || RN.room.done) return r; x.save();
  for (const L of ISL.wl) { if (!L.rg || !L.on || L.nx == null) continue; const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => iso(L.x + L.ux * L.R * a + L.nx * L.w / 2 * b, L.y + L.uy * L.R * a + L.ny * L.w / 2 * b));
    x.beginPath(); c.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
    if (L.on === 1) { x.setLineDash([8, 8]); x.strokeStyle = 'rgba(207,239,255,.7)'; x.lineWidth = 2; x.stroke(); x.setLineDash([]); continue; }
    x.fillStyle = 'rgba(207,239,255,.13)'; x.fill(); x.strokeStyle = 'rgba(207,239,255,.45)'; x.lineWidth = 1.5; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const u = ((G.t * .35 + i / 7) % 1) * 2 - 1, v = ((i * 37) % 5 - 2) / 2.5 * L.w * .35, a = iso(L.x + L.ux * L.R * u + L.nx * v, L.y + L.uy * L.R * u + L.ny * v), b = iso(L.x + L.ux * (L.R * u + .9) + L.nx * v, L.y + L.uy * (L.R * u + .9) + L.ny * v), q = iso(L.x + L.ux * (L.R * u + .5) + L.nx * (v + .35), L.y + L.uy * (L.R * u + .5) + L.ny * (v + .35)), q2 = iso(L.x + L.ux * (L.R * u + .5) + L.nx * (v - .35), L.y + L.uy * (L.R * u + .5) + L.ny * (v - .35));
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.moveTo(q[0], q[1]); x.lineTo(b[0], b[1]); x.lineTo(q2[0], q2[1]); x.stroke(); } }
  x.restore(); return r; }; }
function rgObjLine(R) { const o = R.obj, O = RGO[o.k]; if (!o || !O) return '';
  if (o.k === 'knock') return `${o.n || O.n} ${Math.min(o.c, o.q)} / ${o.q}`;
  if (o.k === 'pillar') return o.pl.down ? (o.st ? RGL.pillarDownS : RGL.pillarDown) : `${o.n || O.n} · ${Math.max(0, Math.round(o.pl.hp / o.pl.mhp * 100))}%`;
  if (o.k === 'hunt') { const left = Math.max(0, 40 - (R.t - o.t0)); return left > 0 ? `${o.n || O.n} · 덤까지 ${Math.ceil(left)}초` : o.n || O.n; }
  if (o.k === 'herd') return `${o.n || O.n} · 잡음 ${o.c} · 놓침 ${o.esc}`;
  if (o.k === 'crumble') return `${o.n || O.n} · 떨어뜨림 ${o.c}`;
  return o.n || O.n; }
/* HUD: 하늘길 정보 띠의 '싸움' 자리에 목표와 진행(예: 날려 떨어뜨리기 2 / 4) — 띠 하나에 모아 적 이름판·보스 띠와 안 겹침 */
{ const f = rnHud; rnHud = function () { const R = RN.room; if (RG.off || !R || R.done || !R.obj || !RGO[R.obj.k]) return f.apply(this, arguments); const k = R.k, t0 = RNT[k]; RNT[k] = rgObjLine(R) || t0; try { return f.apply(this, arguments); } finally { RNT[k] = t0; } }; }
/* ---- 창: 지도 글씨 · 보상 결과 · 조합 ---- */
{ const f = rnMapSvg; rnMapSvg = function () { let h = f.apply(this, arguments); if (RG.off || !RN.S) return h; if (typeof DZ !== 'undefined' && !DZ.off) return h; /* 4zzn 디자인 지도는 node.obj를 직접 그림 */
  try { const N = rnNodes(); h = h.replace(/(data-n="(\d+)"[\s\S]*?<text[^>]*>)([^<]*)(<\/text>)/g, (all, a, id, t, z) => { const n = N[+id]; return n && n.obj ? `${a}${rnEsc(n.obj.n)}${z}` : all; }); } catch (e) {} return h; }; }
function rgChoiceHtml() { const L = rnAvail(); if (!L.length) return ''; return `<div class="rg-fk"><h4>${rnEsc(RGL.fork)}</h4>${L.map(n => `<div><b>${rnEsc(n.obj ? n.obj.n : RNT[n.t])}</b> <span>${rnEsc(n.obj ? [n.obj.d, n.obj.tn].filter(Boolean).join(' · ') : '')}</span></div>`).join('')}</div>`; }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments), U = RN.ui, S = RN.S; if (RG.off || !U || !S || PANEL !== 'run') return r; try { rgCss();
    if (U.k === 'map') { const side = panel.querySelector('.rn-side'); if (side && !panel.querySelector('.rg-fk') && (typeof DZ === 'undefined' || DZ.off)) side.insertAdjacentHTML('afterbegin', rgChoiceHtml());
      if (U.combo && U.combo.length) { const box = panel.querySelector('.rn-side') || panel.querySelector('.rn'); if (box && !panel.querySelector('.rg-combo')) box.insertAdjacentHTML('afterbegin', `<div class="rg-combo"><b>${rnEsc(RGL.combo)}</b> ${U.combo.map(q => `<span><em>${rnEsc(q.n)}</em> ${rnEsc(q.d)}</span>`).join('')}</div>`); } }
    if (U.k === 'reward' && !U.rp && S.rgRes) { U.rg = S.rgRes; const O = RGO[U.rg.k], sub = panel.querySelector('.rn > .rn-sub'); if (O && sub && !panel.querySelector('.rg-res')) sub.insertAdjacentHTML('afterend', `<div class="rg-res ${U.rg.ok ? 'ok' : 'no'}">${rnEsc(U.rg.ok ? `${RGL.done}: ${O.n}${O.tn ? ' · ' + O.tn : ''}` : `${RGL.fail}: ${O.n}`)}</div>`); }
    if (U.k === 'end') rgStoryEnd();
    if (U.k === 'event' && U.ev && U.ev.who) { const h = panel.querySelector('.rn > h2'); if (h && !h.dataset.rg) { h.dataset.rg = 1; h.insertAdjacentHTML('beforebegin', `<div class="rg-who">${rnEsc(U.ev.who)}</div>`); } }
  } catch (e) { console.warn(e); } return r; }; }
{ const f = rnAct; rnAct = function (a) { const U = RN.ui; if (U && U.combo && a === 'go') U.combo = null; if (a === 'pick' && U && U.k === 'reward' && !U.rp && RN.S) RN.S.rgRes = null; return f.apply(this, arguments); }; }
const RG_CSS = `.sk-pn .rn .rn-card .rg-ch{display:block;margin-top:7px;padding-top:6px;border-top:1px solid #3d3631;font-size:12.5px;color:#ece3d3}
.sk-pn .rn .rn-card .rg-cb{display:block;margin-top:6px;font-size:12px;color:#ffb547}.sk-pn .rn .rn-card .rg-cb i{font-style:normal;background:#ffb547;color:#231707;border-radius:4px;padding:0 5px;margin-right:4px}.sk-pn .rn .rn-card.rg-lk{border-color:#8a6a3a}
.sk-pn .rn .rg-res{font-size:13.5px;margin:0 0 8px;padding:5px 10px;border-radius:6px;background:#2a2521;border-left:3px solid #ffb547;color:#ece3d3}.sk-pn .rn .rg-res.no{border-left-color:#8d8172;color:#a6998a}
.sk-pn .rn .rg-combo{margin:0 0 10px;padding:8px 12px;border:1px solid #ffb547;border-radius:8px;background:#2f2618;animation:rgPop .5s ease-out}.sk-pn .rn .rg-combo b{color:#ffb547;font-size:17px;margin-right:8px}.sk-pn .rn .rg-combo span{display:inline-block;margin-right:10px;color:#ece3d3;font-size:13px}.sk-pn .rn .rg-combo em{font-style:normal;color:#ffd27a}
@keyframes rgPop{0%{transform:scale(.92);opacity:0}60%{transform:scale(1.03);opacity:1}100%{transform:scale(1)}}
.sk-pn .rn .rg-fk{margin-bottom:8px}.sk-pn .rn .rg-fk h4{margin:0 0 4px}.sk-pn .rn .rg-fk div{font-size:12.5px;line-height:1.4;padding:2px 0;color:#a6998a}.sk-pn .rn .rg-fk b{color:#ffb547;font-weight:400}
.sk-pn .rn .rg-who{font-size:12px;color:#ffb547;margin-bottom:2px}.sk-pn .rn .rg-st{background:#2a2521;border:1px solid #3d3631;border-left:3px solid #9fe4ff;border-radius:6px;padding:7px 12px;margin:6px 0;font-size:13px;color:#ece3d3}.sk-pn .rn .rg-st small{display:block;color:#9fe4ff;font-size:11.5px}
.sk-title .rg-stc{color:#9fe4ff}
@media (max-height:460px){.sk-pn .rn .rn-card .rg-ch{margin-top:4px;padding-top:3px;font-size:11px}.sk-pn .rn .rn-card .rg-cb{margin-top:3px;font-size:11px}.sk-pn .rn .rg-res{font-size:12px;margin:0 0 5px;padding:3px 8px}.sk-pn .rn .rg-combo{padding:5px 9px;margin:0 0 6px}.sk-pn .rn .rg-combo b{font-size:14px}.sk-pn .rn .rg-combo span{font-size:11.5px}.sk-pn .rn .rg-fk div{font-size:11px;line-height:1.3;padding:1px 0}.sk-pn .rn .rg-st{padding:4px 9px;font-size:12px;margin:4px 0}}`;
function rgCss() { if (document.getElementById('rgcss')) return; const st = document.createElement('style'); st.id = 'rgcss'; st.textContent = RG_CSS; document.head.appendChild(st); }
/* ---- 이야기 ---- */
const RGST = [ /* 이야기 조각: 판이 끝날 때 조건을 채운 첫 조각 하나만 열림 */
  { id: 'road', c: () => 1, t: '이야기꾼 솔바람: 「하늘길은 첫 이음꾼이 처음 걸은 바람길이래. 끝까지 오른 사람은 아직 없지.」' },
  { id: 'nest', c: (S, M) => M.bk[0] > 0, t: '둥지지기가 지키던 건 깃털이 아니었다. 둥지 밑에 「하늬」라고 새겨진 낡은 바람개비가 묻혀 있었다.' },
  { id: 'fall', c: S => !S.win && S.f === 0, t: '솔바람: 「처음 다리를 놓던 날, 하늬는 열 번도 넘게 떨어졌대. 그래서 이음꾼은 떨어지는 걸 겁내지 않아.」' },
  { id: 'mill', c: S => S.f >= 1 || S.win, t: '풍차지기 대들보: 「풍차가 멈춘 날을 기억하네. 바람이 끊긴 게 아니라, 누가 한꺼번에 거둬 간 것처럼 뚝 그쳤지.」' },
  { id: 'note', c: (S, M) => M.bk[1] > 0, t: '톱니 속에서 쪽지가 나왔다. 「섬들이 자꾸 멀어진다. 바람을 묶어 둬야 해. — 하늬」' },
  { id: 'meet', c: S => (S.rgEv || 0) >= 2, t: '상인 얼레: 「하늬? 우리 할머니의 할머니 적 사람이야. 섬마다 다리를 놓고, 다 놓고 나선 아무도 못 봤대.」' },
  { id: 'port', c: S => S.f >= 2 || S.win, t: '항구지기 닻줄: 「배들은 다 떠날 날만 기다리지. 그런데 바람이 안 불어. 첫 이음꾼이 바람을 가져갔다는 말이 있더군.」' },
  { id: 'boss', c: S => !S.win && S.cause && S.cause.boss, t: '솔바람: 「우두머리들은 바람이 갇히고 나서 생겼대. 갈 곳 없는 바람이 뭉쳐 둥지를 튼 거지.」' },
  { id: 'map', c: S => !!S.win, t: '녹슨 비행선 조타실에 지도가 걸려 있었다. 하늘길 끝, 첫바람 언덕에 동그라미 하나.' },
  { id: 'fear', c: (S, M) => M.bk[2] > 0 && (M.st || []).length >= 6, t: '하늬는 섬들이 멀어질까 겁이 났다. 그래서 큰바람을 언덕 꼭대기에 가뒀다. 바람이 멎자 섬들은 가라앉기 시작했다.' },
  { id: 'climb', c: S => !!S.win && (S.asc || 0) >= 1, t: '하늘 계단을 오를수록 바람이 거세진다. 언덕 쪽에서 누군가 바람을 꽉 쥐고 버티는 것처럼.' },
  { id: 'end', c: (S, M) => (M.st || []).length >= 11 && !!S.win, t: '하늘길 끝에서 바람이 속삭였다. 「이제 네가 이어 줘.」 하늬가 남긴 마지막 말이었다.' } ];
const RGBL = [ /* 우두머리 등장 대사: 쓰러뜨린 횟수에 따라 */
  ['둥지에 발을 들였구나. 깃털 하나도 못 가져간다!', '또 왔어? 이 둥지엔 그 사람 바람개비밖에 없다니까!', '…하늬가 맡긴 둥지다. 너 같은 이음꾼한테는 못 넘겨.'],
  ['삐걱… 톱니가 다시 돌면 너는 갈려 나간다.', '삐걱… 그 쪽지는 돌려줘. 그 사람 글씨야.', '삐걱… 풍차를 멈춘 건 내가 아니야. 바람이 먼저 떠났지.'],
  ['하늘 끝까지 왔다고? 여기서 떨어뜨려 주마!', '닻줄은 내가 끊었지. 바람이 안 오니 배라도 떠야 했으니까!', '언덕에 가 보겠다고? 그 사람은 아직 바람을 놓지 않았어!'] ];
const RGBD = [ /* 우두머리 쓰러질 때 */
  ['둥지지기가 털썩 주저앉았다. 둥지 밑에서 낡은 바람개비가 빙그르르 돈다.', '둥지지기: 「바람개비는… 가져가. 그 사람도 그걸 바랐을 거야.」', '둥지지기: 「언덕에… 그 사람이 아직 있어.」'],
  ['톱니 둥지지기가 멈췄다. 톱니 틈에 종이 한 장이 끼어 있다.', '톱니 둥지지기: 「삐걱… 바람이 돌아오면, 나도 다시 돌 수 있을까.」', '톱니 둥지지기: 「하늬는 섬을 지키려 했어. 방법이 틀렸을 뿐이야.」'],
  ['녹슨 비행선이 기울며 구름 밑으로 가라앉는다.', '녹슨 비행선: 「언덕까지 가거든… 바람을 풀어 달라고 전해 줘.」', '녹슨 비행선: 「이음꾼, 네가 잇는 거야. 이번엔 놓지 마.」'] ];
function rgMeta() { const M = typeof rn3Meta === 'function' ? rn3Meta() : { v: 1 }; M.st = M.st || []; M.bk = M.bk || [0, 0, 0]; return M; }
function rgMetaSave(M) { if (RN.sim) return; if (typeof rn3MetaSave === 'function') rn3MetaSave(M); }
const rgTier = n => Math.min(2, n | 0);
function rgStoryBossLine(n) { if (RG.off || typeof RN3B === 'undefined') return; if (!n) { if (RG.bl) { RG.bl[0].line = RG.bl[1]; RG.bl = null; } return; } if (n.t !== 'boss' || !RN.S) return;
  const B = RN3B[RN.S.f]; if (!B) return; const M = rgMeta(); RG.bl = [B, B.line]; B.line = RGBL[RN.S.f][rgTier(M.bk[RN.S.f])]; }
function rgStoryBossDown(f) { if (RG.off || RN.sim) return; const M = rgMeta(), t = rgTier(M.bk[f]); M.bk[f] = (M.bk[f] || 0) + 1; rgMetaSave(M); const ln = RGBD[f] && RGBD[f][t]; if (ln) setTimeout(() => { if (G && G.run) say(ln, '#cfe8ff'); }, 250); }
/* 판이 끝날 때 조각 하나 */
{ const f = rnEnd; rnEnd = function (win) { const S = RN.S, d0 = S && S.done, r = f.apply(this, arguments); if (RG.off || !S || d0 || !S.done || RN.sim) return r;
  try { const M = rgMeta(); const nx = RGST.find(q => !M.st.includes(q.id) && q.c(S, M)); if (nx) { M.st.push(nx.id); S.rgSt = nx.id; rgMetaSave(M); try { localStorage.setItem(RNK, JSON.stringify(S)); } catch (e) {} }
    if (PANEL === 'run' && RN.ui && RN.ui.k === 'end') rnRender(); } catch (e) { console.warn(e); } return r; }; }
function rgStoryEnd() { const S = RN.S, M = rgMeta(), box = panel.querySelector('.rn'); if (!box || panel.querySelector('.rg-st')) return; const q = S.rgSt && RGST.find(z => z.id === S.rgSt);
  const h = `<div class="rg-st"><small>${rnEsc(q ? `새 이야기 조각 · ${M.st.length} / ${RGST.length}` : `이야기 조각 ${M.st.length} / ${RGST.length}`)}</small>${q ? rnEsc(q.t) : rnEsc('이번 판엔 새 조각이 없어요. 다른 층·다른 끝에서 찾아보세요.')}</div>`;
  const at = panel.querySelector('.rn3-fe') || panel.querySelector('.rn-stat'); if (at) at.insertAdjacentHTML('afterend', h); else box.insertAdjacentHTML('beforeend', h); }
{ const f = title; title = function () { const r = f.apply(this, arguments); if (RG.off) return r; try { const M = rgMeta(), at = panel.querySelector('.sk-title .rn3-meta'); if (at && !at.querySelector('.rg-stc')) { rgCss(); at.insertAdjacentHTML('beforeend', `<span class="rg-stc">${esc(`이야기 조각 ${M.st.length} / ${RGST.length}`)}</span>`); } } catch (e) {} return r; }; }
/* 만남: 층마다 RPG 인물 이야기(고르기 둘). 한 판에 같은 만남은 한 번 */
const RGE = [
  { id: 'dlme', fl: 0, who: '촌장 들메', n: '민들레 마을 어귀', d: '「하늘길에 오른다고? 우리 마을 민들레 씨앗을 가져가. 바람만 불면 어디든 날아가거든.」',
    a: [['씨앗 받기 (날린 거리 +10%, 이번 층)', S => { S.rgSeed = S.f + 1; return '민들레 씨앗이 바람을 탔어요'; }], ['차 한 잔 얻어 마시기 (생명 30%)', () => { rnHealF(.3); return RNL.healD; }]] },
  { id: 'sol', fl: -1, who: '이야기꾼 솔바람', n: '바람길 쉼터', d: '「옛날이야기 하나 들어 볼 텐가? 첫 이음꾼 이야기야. 들으면 길이 조금 덜 외로울걸.」',
    a: [['이야기 듣기 (기술 하나 +2)', () => { const L = G.P.slots.filter(id => id && id !== 'ult'); if (!L.length) return RNL.none; const id = L[Math.floor(rnRand() * L.length)]; G.P.sk[id] = Math.min(12, (G.P.sk[id] || 1) + 2); calc(G.P); return `${skName(id)} 강화`; }], ['금화 30 받고 길 묻기', S => { S.gold += 30; return '금화 +30'; }]] },
  { id: 'dae', fl: 1, who: '풍차지기 대들보', n: '멈춘 큰 풍차', d: '「풍차 날개 하나만 같이 밀어 주겠나? 돌기 시작하면 바람이 조금은 돌아올 거야.」',
    a: [['같이 밀기 (생명 15%, 금화 +60)', S => { rnHurtF(.15); S.gold += 60; return '날개가 삐걱 돌았어요. 금화 +60'; }], ['톱니 기름만 얻기 (기술 대기 -10%, 이번 층)', S => { S.rgOil = S.f + 1; return '몸이 가벼워졌어요'; }]] },
  { id: 'erle', fl: -1, who: '떠돌이 상인 얼레', n: '구름 위 노점', d: '「하늬가 쓰던 물건이라는데, 진짜인지는 나도 몰라. 금화 50이면 넘기지.」',
    a: [['금화 50으로 사기 (유물)', S => { if (S.gold < 50) return RNL.poor; const r = rnRelicRand(); if (!r) return RNL.none; S.gold -= 50; S.rel.push(r.id); return `${r.n}을(를) 얻었어요`; }], ['얘기만 듣기 (점수 +200)', S => { S.score += 200; return '점수 +200'; }]] },
  { id: 'datj', fl: 2, who: '항구지기 닻줄', n: '빈 닻돌 항구', d: '「배들이 다 묶여 있어. 닻줄 하나만 풀어 주면 바람길 지름길을 알려 주지.」',
    a: [['닻줄 풀기 (생명 20%, 점수 +500)', S => { rnHurtF(.2); S.score += 500; return '점수 +500'; }], ['그물 손질 돕기 (생명 25%)', () => { rnHealF(.25); return '생명 25% 회복'; }]] } ];
RGE.forEach(e => { e.story = 1; RNE.push(e); });
{ const f = rnShow; rnShow = function (k, o) { if (!RG.off && k === 'event' && RN.S && !(o && o.ev)) { const S = RN.S, seen = S.rgSeen || (S.rgSeen = []), L = RGE.filter(e => (e.fl < 0 || e.fl === S.f) && !seen.includes(e.id)); if (L.length && rnRand() < .75) { const e = L[Math.floor(rnRand() * L.length)]; seen.push(e.id); o = Object.assign({}, o || {}, { ev: e }); } } return f.call(this, k, o); }; }
{ const f = rnAct; rnAct = function (a, ds) { const U = RN.ui; if (a === 'ev' && U && U.ev && U.ev.story && U.res == null && RN.S) RN.S.rgEv = (RN.S.rgEv || 0) + 1; return f.apply(this, arguments); }; }
/* 만남 효과: 민들레 씨앗(날린 거리) · 톱니 기름(기술 대기) — 그 층에서만 */
{ const f = tbDist; tbDist = function () { const r = f.apply(this, arguments); return rgOn() && RN.S.rgSeed === RN.S.f + 1 ? r * 1.1 : r; }; }
{ const f = castSkill; castSkill = function () { const on = rgOn() && RN.S.rgOil === RN.S.f + 1 && G.P.cds, c0 = on ? Object.assign({}, G.P.cds) : null, r = f.apply(this, arguments); if (on) for (const k in G.P.cds) if (G.P.cds[k] > (c0[k] || 0) + .05) G.P.cds[k] *= .9; return r; }; }
/* ---- 직업마다 받는 피해 배수 다시 맞춤(RN3CD는 주인공이 받는 피해 ×, 클수록 어려움 · 덫사냥꾼 적 생명 덤 끔 — 봇 40판 × 5직업) ---- */
if (typeof RN3CD !== 'undefined') Object.assign(RN3CD, { warden: .92, drifter: .95, windcaller: .93, trapper: 1.05, ringer: .82 } /* 12/15 r5: 방패 .97→.92 · 덫 1.15→1.05(봇 40판: 덫 18→50% · 방패 28→30%) */);
if (typeof R3D !== 'undefined' && R3D.hk) R3D.hk.trapper = 1;
/* ---- 봇 결과에 측정 붙이기 · 시험 도구 ---- */
{ const f = rnSimRun; rnSimRun = function () { const out = f.apply(this, arguments); out.rg = RG.m; return out; }; }
{ const f = update; update = function () { if (DEBUG && window.__sky && !window.__sky.rg) window.__sky.rg = () => Object.assign(RG, { links: () => rgLinks(G.P, RN.S), sweep: () => RN.room && rgDone(RN.room, 1), meta: rgMeta, ST: RGST }); return f.apply(this, arguments); }; }
setTimeout(() => { if (typeof DEBUG !== 'undefined' && DEBUG && window.__sky && !window.__sky.rg) window.__sky.rg = () => Object.assign(RG, { links: () => rgLinks(G.P, RN.S), sweep: () => RN.room && rgDone(RN.room, 1), meta: rgMeta, ST: RGST }); }, 0);

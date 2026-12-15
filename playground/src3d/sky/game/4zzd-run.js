/* ---------- 하늘길 도전(Sky Run) 1단계 — 12/8 BK 결정 '작은 로그라이크: 15~20분 한 판, 그림보다 조합·전략으로 다양하게' ----------
   7장 RPG는 그대로 두고, 처음 화면(직업 고르기)의 「하늘길 도전」으로 들어가는 따로 노는 한 판 모드. 이름은 끊어진 하늘 그대로.
   - 저장: localStorage 'sky_run_v1'(진행 중인 판) · 'sky_run_best_v1'(내 최고 판). RPG 저장(sky_<직업>)·구름 저장은 건드리지 않는다(save() 감쌈).
     판 안 주인공은 직업별 고정 능력(층마다 레벨 10·14·18, 기본 장비 표) + 그 직업 기술. RPG 캐릭터의 장비·레벨은 쓰지도 바꾸지도 않음.
   - 지도: 3층 × 8~10칸, 씨앗으로 만든 위로 갈라지는 길(StS 같은 DAG). 칸: 싸움·정예·바람 우물·장터·이야기·우두머리(층 끝).
   - 싸움: 1장 땅의 넓은 들판(r35 평지, 둘레는 하늘이라 날리기가 됨)에서 60~90초 물결. 다 정리하면 셋 중 하나 고르기.
   - 보상: 새 기술 · 기술 강화/갈래 · 바람 성질 바꾸기(4zg-weave WVT) · 유물. 유물은 RNR 표 한 줄 = 하나(날리기·엮기 규칙을 바꾸는 갈고리).
   - 점수: 날린 거리 × 연쇄 배수(1.6초 안에 같이 날린 수 + 유물). 끝 화면: 총점·층·최고 날리기·유물. 최고 판은 기기에 남음.
   - 화면: 평평한 짙은 판 + 한 가지 강조색(RNA), 굵은 글씨, 이모지·나무 테·그라데이션 없음. 휴대폰·PC, 한국어·영어.
   시험 도구: __sky.run (start·go·pick·clear·sim 등). 균형 봇: /tmp/claude-0/skyshot/run1/bot.js */
const RNK = 'sky_run_v1', RNBK = 'sky_run_best_v1', RN_LV = [10, 14, 18], RN_AR = 11, RNA = '#ffb547';
const RN = { on: 0, S: null, room: null, bu: null, ui: null, sim: 0, dying: 0 };
const RN_FL = [ /* 층마다 적 레벨·배수·무리 종류·우두머리 */
  { lv: [6, 8], hp: .9, dmg: .9, pool: ['fluff', 'fluff', 'seed', 'bird', 'shellsnail'], boss: 'keeper', bhp: 5.5 },
  { lv: [9, 11], hp: .95, dmg: .92, pool: ['mudfluff', 'bogpod', 'heronling', 'rustfluff', 'boltpod', 'scarecrow'], boss: 'cogkeeper', bhp: 5 },
  { lv: [12, 14], hp: 1.02, dmg: 1.02, pool: ['saltfluff', 'barnpod', 'gull', 'crab', 'rustcrow', 'rustfluff'], boss: 'fluffking', bhp: 7 } ];
const WVT0 = Object.assign({}, WVT); /* 판이 끝나면 바람 성질 표를 되돌림 */
/* ---- 글씨(번역표 extra.tsv) ---- */
const RNL = { mode: '하늘길 도전', modeSub: '한 판 15~20분 · 키운 캐릭터와 따로 · 기록도 따로', cont: '하늘길 이어 하기', fresh: '새로 도전',
  fight: '싸움', elite: '정예', well: '바람 우물', shop: '장터', event: '만남', boss: '층 우두머리', pick: '하나를 고르세요', leave: '떠나기', next: '다음으로',
  skill: '새 기술', up: '기술 강화', fork: '기술 갈래', nat: '바람 성질', relic: '유물', heal: '회복', score: '점수', gold: '금화', hp: '생명', relics: '가진 유물', skills: '기술',
  none: '아직 없어요', choose: '갈 곳을 누르세요', clear: '정리!', timeUp: '남은 적을 쓰러뜨리세요', bossDown: '우두머리를 쓰러뜨렸어요', end: '하늘길 끝', win: '하늘 끝에 닿았어요',
  again: '다시 도전', toTitle: '처음 화면', best: '내 최고 판', newBest: '새 최고 기록', total: '총점', floors: '오른 층', bestToss: '최고 날리기', tossN: '날린 적', kills: '쓰러뜨린 적', time: '걸린 시간',
  wellHeal: '바람을 마셔 생명 35% 회복', wellSwap: '기술 하나의 바람 성질 바꾸기', bought: '샀어요', poor: '금화가 모자라요', potion: '민들레 차 한 잔', potionD: '생명 40% 회복(물약 칸)',
  healD: '생명 30% 회복', chainUnit: '연쇄', curNat: '지금', left: '남은 적' };
const RNT = { fight: RNL.fight, elite: RNL.elite, well: RNL.well, shop: RNL.shop, event: RNL.event, boss: RNL.boss };
const rnFloorT = n => `${n}번째 층`, rnTimeT = (m, s) => `${m}분 ${s}초`;
/* ---- 유물 표: 한 줄 = 유물 하나. 갈고리: toss(m,d) · weave(k,m) · hit(m,o,tg) · kill(m) · dodge() · room() · mul(bu) · dist · dmgOut · dmgIn ---- */
const RNR = [
  { id: 'domino', n: '줄줄이 돌풍', d: '날아가는 적에 부딪힌 적도 함께 날아가요' },
  { id: 'fbolt', n: '깃털 번개', d: '번개 성질에 맞은 적은 1초 동안 무게가 없어져(떠올라) 어디서든 날아가요' },
  { id: 'wchain', n: '엮기 사슬', d: '이번 싸움에서 엮기를 터뜨릴 때마다 연쇄 배수 +1' },
  { id: 'finisher', n: '마무리 돌풍', d: '3연타 마무리에 맞은 적이 떠올라, 섬 끝이 멀어도 날아가요' },
  { id: 'purse', n: '바람 주머니', d: '날릴 때마다 날린 거리 12m당 금화 1' },
  { id: 'lowsky', n: '낮은 하늘', d: '날린 거리 +40%' },
  { id: 'rewind', n: '되감는 바람', d: '날릴 때마다 모든 기술 쿨다운 1.5초 줄어듦' },
  { id: 'pullring', n: '끌개 고리', d: '끌기 성질 기술에 맞은 적이 떠올라요' },
  { id: 'bstorm', n: '묶인 폭풍', d: '묶기 성질에 맞은 적이 쓰러지면 둘레 적을 세게 밀어내요' },
  { id: 'draft', n: '회복 바람', d: '날릴 때마다 생명 3% 회복' },
  { id: 'sailram', n: '돛 박치기', d: '구르기(돛)로 부딪친 적을 크게 밀쳐요' },
  { id: 'echo', n: '메아리 엮기', d: '엮기가 한 번 더 터져요(60%)' },
  { id: 'eye', n: '폭풍의 눈', d: '같이 날린 적은 연쇄를 2씩 올려요' },
  { id: 'glass', n: '유리 바람', d: '주는 피해 +40%, 받는 피해 +30%' },
  { id: 'kite', n: '연줄', d: '정예를 날리면 그 연쇄 점수 2배' } ];
const RNRI = Object.fromEntries(RNR.map(r => [r.id, r]));
const rnHas = id => RN.on && RN.S && RN.S.rel.includes(id);
/* ---- 이야기 표: 한 줄 = 이야기 하나, 고르기 둘 ---- */
const RNE = [
  { id: 'tinker', n: '떠돌이 땜장이', d: '바람에 실려 온 땜장이가 연장통을 열어요. 「금화 30이면 갑옷 끈을 다시 조여 주지. 한결 버틸 만할걸.」', /* 12/15: 동전 내기(반반 70)를 바꿈 — 내기·도박 그림은 안 씀 */
    a: [['금화 30 내고 손보기 (생명 35%)', S => { if (S.gold < 30) return RNL.poor; S.gold -= 30; rnHealF(.35); return '끈을 조이니 몸이 한결 가벼워요'; }], ['지나가기', () => '']] },
  { id: 'vane', n: '부서진 바람개비', d: '꺾인 바람개비 밑에서 무언가 반짝여요. 손을 넣으면 날이 스쳐요.',
    a: [['생명 25%를 내주고 유물 줍기', S => { const r = rnRelicRand(); if (!r) return RNL.none; rnHurtF(.25); S.rel.push(r.id); return `${r.n}을(를) 얻었어요`; }], ['바람개비 그늘에서 쉬기(생명 30%)', () => { rnHealF(.3); return RNL.healD; }]] },
  { id: 'spirit', n: '길 잃은 바람 정령', d: '작은 정령이 길을 잃었어요. 데려다주면 고마워할 거예요.',
    a: [['기술 하나를 함께 다듬기(+2)', () => { const L = G.P.slots.filter(id => id && id !== 'ult'); if (!L.length) return RNL.none; const id = L[Math.floor(rnRand() * L.length)]; G.P.sk[id] = Math.min(12, (G.P.sk[id] || 1) + 2); calc(G.P); return `${skName(id)} 강화`; }], ['금화 40 받기', S => { S.gold += 40; return '금화 +40'; }]] },
  { id: 'cloud', n: '소용돌이 구름', d: '발밑 구름이 빙글빙글 돌아요. 뛰어들면 아찔하지만 멀리 보여요.',
    a: [['뛰어들기(생명 20%, 점수 +400)', S => { rnHurtF(.2); S.score += 400; return '점수 +400'; }], ['돌아가기', () => '']] } ];
/* ---- 씨앗 난수(판마다 같은 지도·보상) ---- */
let RNRR = Math.random; const rnRand = () => RNRR();
function rnSeedNode(k) { RNRR = srand((RN.S.seed * 31 + k * 977 + RN.S.f * 7919) >>> 0); }
/* ---- 저장 ---- */
function rnLoad() { try { const s = JSON.parse(localStorage.getItem(RNK) || 'null'); return s && s.v === 1 && !s.done ? s : null; } catch (e) { return null; } }
function rnBest() { try { return JSON.parse(localStorage.getItem(RNBK) || 'null'); } catch (e) { return null; } }
function rnSave() { const S = RN.S; if (!S || RN.sim) return; if (G && G.run && G.P) { const P = G.P; S.sk = P.sk; S.slots = P.slots; S.fork = P.fork; S.hp = clamp(P.hp / P.mhp, 0, 1); S.pot = count('pot'); }
  try { localStorage.setItem(RNK, JSON.stringify(S)); } catch (e) {} }
/* RPG 저장 막기: 판 안에서는 sky_<직업>·구름 저장 대신 판 저장 */
{ const f = save; save = function () { if (G && G.run) { rnSave(); return; } return f.apply(this, arguments); }; }
/* ---- 지도 만들기 ---- */
function rnGenMap(seed) { const R = srand(seed >>> 0), F = [], sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (let f = 0; f < 3; f++) { const N = [], rows = [], sz = [2 + (R() < .5 ? 1 : 0), 3, 2 + (R() < .5 ? 1 : 0), 2 + (R() < .6 ? 1 : 0)];
    while (sz.reduce((a, b) => a + b) > 9) { const i = 1 + Math.floor(R() * 3); if (sz[i] > 2) sz[i]--; }
    sz.forEach((n, r) => { rows.push([]); for (let i = 0; i < n; i++) { const nd = { id: N.length, r, x: (i + .5) / n + (n > 1 ? (R() - .5) * .1 : 0), t: 'fight', nx: [] }; N.push(nd); rows[r].push(nd); } });
    const boss = { id: N.length, r: 4, x: .5, t: 'boss', nx: [] }; N.push(boss); rows.push([boss]);
    const link = (a, b) => { if (!a.nx.includes(b.id)) a.nx.push(b.id); }, cross = (A, a, b) => A.some(o => o !== a && o.nx.some(j => { const q = N[j]; return (o.x < a.x && q.x > b.x) || (o.x > a.x && q.x < b.x); }));
    for (let r = 0; r < 4; r++) { const A = rows[r], B = rows[r + 1];
      A.forEach((a, i) => { const j = Math.round(i / Math.max(1, A.length - 1) * (B.length - 1)); link(a, B[j]); });
      B.forEach(b => { if (!A.some(a => a.nx.includes(b.id))) { let best = A[0]; for (const a of A) if (Math.abs(a.x - b.x) < Math.abs(best.x - b.x)) best = a; link(best, b); } });
      A.forEach(a => { if (R() < .45 && B.length > 1) { const near = B.filter(b => !a.nx.includes(b.id)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; if (near && Math.abs(near.x - a.x) < .6 && !cross(A, a, near)) link(a, near); } }); }
    const T1 = sh(['fight', 'event', 'shop']), T2 = sh(['elite', 'fight', f ? 'shop' : 'event']), T3 = sh(['well', 'fight', f ? 'elite' : 'event']);
    rows[1].forEach((n, i) => n.t = T1[i]); rows[2].forEach((n, i) => n.t = T2[i]); rows[3].forEach((n, i) => n.t = T3[i]);
    if (!rows[3].some(n => n.t === 'well')) rows[3][0].t = 'well';
    F.push(N); }
  return F; }
const rnNodes = () => RN.S.map[RN.S.f];
function rnAvail() { const S = RN.S, N = rnNodes(); if (S.at < 0) return N.filter(n => n.r === 0); const a = N[S.at]; return a ? a.nx.map(i => N[i]) : []; }
/* ---- 주인공: 직업 고정 능력 + 기본 장비 표 ---- */
const RN_SLOTS = ['weapon', 'off', 'armor', 'helm', 'legs', 'boots', 'gloves', 'belt', 'sail'];
function rnHero(P, lv) { const st = CLASSES[P.cls].stat, top = Object.keys(st).filter(k => k !== 'vit').sort((a, b) => st[b] - st[a])[0], pts = 5 * (lv - 1), fr = P.mhp ? clamp(P.hp / P.mhp, 0, 1) : 1;
  P.lv = lv; P.xp = 0; P.pts = 0; P.skp = 0; P.sp = { [top]: Math.ceil(pts * .6), vit: Math.floor(pts * .4) }; P.eq = {}; calc(P);
  for (const s of RN_SLOTS) { const L = BASES.filter(b => b.s === s && (!b.cls || b.cls === P.cls) && (b.lv || 1) <= lv && !/^u_/.test(b.id) && !b.u && !b.set).sort((a, b) => (b.lv || 1) - (a.lv || 1));
    for (const b of L) { const it = makeItem(b.id, 0, lv, { id: 1, st: 0 }); if (!canWear(P, it)) { P.eq[s] = it; break; } } }
  calc(P); P.hp = Math.max(1, Math.round(P.mhp * fr)); P.wind = P.mwind; }
const RN_PW = { hp: 1.4, dmgp: 50 }; /* 판 주인공 덤: 기본 장비(보통 등급)만으로도 층 적과 맞서게(균형 봇으로 맞춤) */
{ const f = calc; calc = function (P) { const r = f.apply(this, arguments); if (P && P.flags && P.flags.run) { P.mhp = Math.round(P.mhp * RN_PW.hp); P.dmgp = (P.dmgp || 0) + RN_PW.dmgp; if (P.hp > P.mhp) P.hp = P.mhp; } return r; }; }
const skName = id => { const s = G && G.P && skFind(G.P, id); return s ? s.name : id; };
/* ---- 판 시작·이어 하기·끝 ---- */
function rnNew(cls, seed) { seed = (seed == null ? (Math.random() * 1e9) | 0 : seed) >>> 0;
  return { v: 1, seed, cls, f: 0, at: -1, node: null, map: rnGenMap(seed), gold: 30, hp: 1, sk: { [CLS_START[cls][2]]: 1 }, slots: [CLS_START[cls][2], null, null, null], fork: {}, nat: {}, rel: [], score: 0, best: 0, tossN: 0, kills: 0, t: 0, picks: [], pot: 2, fl: 0, done: 0, path: [[], [], []] }; }
function rnBoot(S) { /* RPG 저장을 안 쓰는 판 전용 G를 만든다(1장 땅: 넓은 들판). 이야기·안내·순위 알림은 판 안에서 꺼 둠 */
  RN.S = S; RN.on = 1; RN.room = null; RN.bu = null; RN.dying = 0; Object.assign(WVT, WVT0); for (const k in S.nat) WVT[k] = S.nat[k];
  const s0 = newSave(S.cls); s0.seed = (S.seed % 1e9) | 0; s0.q = {}; s0.gold = 0; s0.inv = S.pot ? [goods('pot', S.pot)] : []; s0.sk = S.sk; s0.slots = S.slots.slice(); s0.fork = S.fork; s0.kills = 0; s0.t = Date.now();
  s0.flags = { tut: 9, wvTip: 1, wlTip: 1, sk20: 1, board0: 1, tossBest: 1e6, rkNudge: 1, fbTest: 0, run: 1 }; for (const k in FOE_KIND) s0.flags['foe_' + k] = 1;
  startGame(s0); G.run = 1; const P = G.P; P.hp = 1; P.mhp = 1; rnHero(P, RN_LV[S.f]); P.hp = Math.max(1, Math.round(P.mhp * (S.hp == null ? 1 : S.hp))); autoSlots(P); P.slots = P.slots.map(id => id && id !== 'ult' && !P.sk[id] ? null : id);
  G.mobs = []; G.packs = []; G.drops = []; G.msg = []; if (FUN) FUN.o = []; rnField(); rnPlace(); }
/* 들판 정리: 해안·들판의 막는 소품(나무·통·바위)을 걷어 날리기 길을 연다. 덤불 무더기(clumps)만 남겨 몸 숨길 곳으로 */
function rnField() { const Wd = G.Wd, M = Wd.masses.find(q => q.kind === 'field' && q.big) || Wd.masses.find(q => q.big); if (!M) return; const CL = Wd.clumps || [], inM = (x2, y2) => { const X = Math.floor(x2), Y = Math.floor(y2); return Wd.inb(X, Y) && Wd.mk[Wd.id(X, Y)] === M.k; }, inC = (x2, y2, e) => CL.some(c => hyp(c[0] - x2, c[1] - y2) < c[2] + e);
  Wd.props = Wd.props.filter(o => !(inM(o.x, o.y) && !inC(o.x, o.y, .6) && Wd.block[Wd.id(Math.floor(o.x), Math.floor(o.y))] === 1));
  for (let i = 0; i < Wd.W * Wd.H; i++) if (Wd.mk[i] === M.k && Wd.block[i] && !inC(i % Wd.W + .5, ((i / Wd.W) | 0) + .5, 1.2)) Wd.block[i] = 0; Wd.rnSpots = null; }
function rnStart(cls, seed) { const S = rnNew(cls, seed); loadHero(cls).then(() => rnWaitImgs()).then(() => { rnBoot(S); rnSave(); rnShow('map'); last = performance.now(); }); }
function rnResume() { const S = rnLoad(); if (!S) return; loadHero(S.cls).then(() => rnWaitImgs()).then(() => { rnBoot(S); const n = S.node != null ? rnNodes()[S.node] : null; last = performance.now(); if (n && (n.t === 'fight' || n.t === 'elite' || n.t === 'boss')) rnGo(n, 1); else { S.node = null; rnShow('map'); } }); }
function rnWaitImgs() { const need = new Set(RN_FL.flatMap(F => F.pool.concat(F.boss)).map(t => MOBDEF[t] && MOBDEF[t].spr).filter(Boolean)); let n = 0;
  return new Promise(ok => { const chk = () => { if ([...need].every(k => IM[k] && (IM[k].naturalWidth || IM[k].width)) || ++n > 60) ok(); else setTimeout(chk, 100); }; chk(); }); }
function rnOff() { if (!RN.on) return; rnSave(); RN.on = 0; RN.room = null; RN.bu = null; RN.ui = null; Object.keys(WVT).forEach(k => { if (!(k in WVT0)) delete WVT[k]; }); Object.assign(WVT, WVT0); if (G) G.run = 0; panel.classList.remove('rnp'); }
function rnEnd(win) { const S = RN.S; if (!S || S.done) return; rnBurstEnd(); S.done = 1; S.win = win ? 1 : 0; S.fl = win ? 3 : S.f; S.score += win ? 1500 : 0; RN.room = null;
  const B = rnBest(), rec = { score: S.score, fl: S.fl, best: S.best, rel: S.rel.slice(), cls: S.cls, win: S.win, t: Math.round(S.t), at: Date.now() };
  S.newBest = !B || S.score > B.score ? 1 : 0; if (S.newBest && !RN.sim) try { localStorage.setItem(RNBK, JSON.stringify(rec)); } catch (e) {}
  if (!RN.sim) { try { localStorage.setItem(RNK, JSON.stringify(S)); } catch (e) {} rnShow('end'); } }
/* ---- 싸움 칸 ---- */
function rnSpots() { const Wd = G.Wd; if (Wd.rnSpots) return Wd.rnSpots; const M = Wd.masses.find(q => q.kind === 'field' && q.big) || Wd.masses.find(q => q.big), out = [], ends = [];
  for (const b of Wd.bridges) for (const c of b.cells) ends.push([c % Wd.W + .5, ((c / Wd.W) | 0) + .5]); for (const L of Wd.links || []) ends.push(L.pa, L.pb);
  for (let y = 2; y < Wd.H - 2; y++) for (let x2 = 2; x2 < Wd.W - 2; x2++) { const i = Wd.id(x2, y); if (Wd.mk[i] !== M.k || !(Wd.g[i] === 1 || Wd.g[i] === 2) || Wd.ed[i] < 4.5 || Wd.ed[i] > 8) continue; if ((Wd.clumps || []).some(c => hyp(c[0] - x2 - .5, c[1] - y - .5) < c[2] + 4)) continue;
    const px = x2 + .5, py = y + .5; if (ends.some(e => hyp(e[0] - px, e[1] - py) < 10)) continue; let ok = 1; for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) if (!walk(Wd, px + ox * .9, py + oy * .9)) { ok = 0; break; } if (ok) out.push([px, py]); }
  return Wd.rnSpots = out.length ? out : [[M.cx, M.cy]]; }
function rnPlace(p) { const P = G.P, L = rnSpots(); p = p || L[Math.floor(rnRand() * L.length)]; P.x = p[0]; P.y = p[1]; P.path = null; P.tgt = null; P.goal = null; P.dash = null; P.dodge = 0; G.cam = [P.x, P.y]; return p; }
function rnGo(n, resume) { const S = RN.S; S.node = n.id; rnSeedNode(n.id + (resume ? 50 : 0)); rnSave();
  if (n.t === 'fight' || n.t === 'elite' || n.t === 'boss') return rnFight(n);
  rnShow(n.t, { n }); }
function rnFight(n) { const S = RN.S, P = G.P, F = RN_FL[S.f], c = rnPlace();
  G.mobs = []; G.packs = []; G.proj = []; G.areas = []; G.drops = []; G.fx = []; G.txt = []; G.msg = []; G.ci = null; G.cut = null; if (FUN) { FUN.o = []; FUN.ev = null; } P.dead = 0; P.an = 'idle'; P.inv0 = 1.5; RN.dying = 0;
  RN.room = { n, k: n.t, t: 0, dur: n.t === 'boss' ? 0 : n.t === 'elite' ? 75 : 60 + S.f * 8, nx: 0, wave: 0, cx: c[0], cy: c[1], wvB: 0, wvN: 0, tossN: 0, kills: 0, done: 0, over: 0, boss: null, t0: G.t };
  if (n.t === 'boss') { const a = rnRand() * TAU, p = rnSpawnAt(5, 7) || [c[0] + Math.cos(a) * 5, c[1] + Math.sin(a) * 5], m = mkMob(F.boss, p[0], p[1], F.lv[1] + 2, 0); m.hp = m.mhp = Math.round(m.mhp * F.bhp * F.hp); m.dmg = m.dmg.map(v => v * F.dmg); m.hx = c[0]; m.hy = c[1]; m.st = 'chase'; G.mobs.push(m); RN.room.boss = m; RN.room.nx = 10; }
  rnWave(); closeRunUI(); last = performance.now(); }
function rnSpawnAt(r0, r1) { const R = RN.room, P = G.P; for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, d = rnd(r0, r1), x2 = P.x + Math.cos(a) * d, y2 = P.y + Math.sin(a) * d; if (hyp(x2 - R.cx, y2 - R.cy) > RN_AR - .5) continue; if (walk(G.Wd, x2, y2) && walk(G.Wd, x2 + .3, y2) && walk(G.Wd, x2 - .3, y2) && walk(G.Wd, x2, y2 + .3) && walk(G.Wd, x2, y2 - .3)) return [x2, y2]; } return null; }
function rnWave() { const R = RN.room, S = RN.S, F = RN_FL[S.f]; R.wave++; const boss = R.k === 'boss', n = boss ? 2 + (S.f > 0 ? 1 : 0) : (R.wave === 1 ? 5 : 3) + S.f + (Math.random() < .5 ? 1 : 0), cap = 10 + S.f * 2;
  let elites = R.k === 'elite' && R.wave <= 2 ? 1 : 0;
  for (let i = 0; i < n && G.mobs.filter(m => !m.dead).length < cap; i++) { const p = rnSpawnAt(4.5, 8); if (!p) continue; const t = F.pool[Math.floor(Math.random() * F.pool.length)], el = elites > 0 ? ri(1, ELITE.length) : 0; if (el) elites--;
    const m = mkMob(t, p[0], p[1], ri(F.lv[0], F.lv[1]), el); m.hp = m.mhp = Math.round(m.mhp * F.hp); m.dmg = m.dmg.map(v => v * F.dmg); m.hx = R.cx; m.hy = R.cy; m.st = 'chase'; m.rn = 1; G.mobs.push(m);
    G.fx.push({ k: 'ring', x: p[0], y: p[1], r: .8, t: 0, life: .4, c: '#ffffff' }); } }
function rnTick(dt) { const R = RN.room, P = G.P, S = RN.S; if (!R || R.done) return; R.t += dt; if (RN.sim) S.t += dt;
  if (FUN && FUN.o && FUN.o.length) FUN.o = []; if (P.gold) { S.gold += P.gold; P.gold = 0; } /* 들판 놀이판·굴 입구 끔, 덤 금화는 판 금화로 */
  if (P.dead) { if (!RN.dying) RN.dying = G.t; P.dead = Math.max(P.dead, .3); if (G.t - RN.dying > 1.6) rnEnd(false); return; }
  const alive = G.mobs.filter(m => !m.dead);
  for (const m of alive) if (hyp(m.x - R.cx, m.y - R.cy) > RN_AR + 9 && !m.D.big) { m.hp = 0; killMob(m, false); } /* 멀리 벗어난 적은 정리 */
  if (R.k === 'boss') { if (R.t >= R.nx && R.boss && !R.boss.dead) { R.nx = R.t + 14; rnWave(); }
    if (R.boss && R.boss.dead) { for (const m of alive) if (m !== R.boss) { m.hp = 0; killMob(m, false); } rnClear(); } }
  else { if (!R.over && R.t < R.dur - 6 && R.t >= R.nx) { R.nx = R.t + 9; if (R.wave > 1 || R.t > 1) rnWave(); }
    if (!R.over && R.t >= R.dur) { R.over = 1; for (const m of alive) { m.st = 'chase'; m.hx = P.x; m.hy = P.y; } if (alive.length) say(RNL.timeUp, RNA, 1); }
    if (R.wave >= 1 && R.t > 2 && !alive.length && (R.over || R.t >= R.dur - 6)) rnClear(); }
  /* 바람 벽: 싸움터 밖으로 멀리 못 감 */
  const dx = P.x - R.cx, dy = P.y - R.cy, d = hyp(dx, dy); if (d > RN_AR) { move(P, -dx / d * (d - RN_AR) * .25, -dy / d * (d - RN_AR) * .25); }
  if (RN.bu && !RN.bu.done && G.t - RN.bu.last > 1.6) rnBurstEnd(); }
function rnClear() { const R = RN.room, S = RN.S; if (R.done) return; R.done = 1; rnBurstEnd(); const g = R.k === 'boss' ? 60 + S.f * 20 : R.k === 'elite' ? 35 + S.f * 8 : 18 + S.f * 6; S.gold += g; R.gold = g; if (R.k === 'boss') S.score += 500 * (S.f + 1);
  G.cut = { s: R.k === 'boss' ? RNL.bossDown : RNL.clear, c: RNA, t: 0 }; sfx('lvl');
  if (RN.sim) return; setTimeout(() => { if (!RN.on || RN.room !== R) return; rnAfterFight(); }, 1300); }
function rnAfterFight() { const R = RN.room, S = RN.S; if (!R) return; const n = R.n; RN.room = null; S.path[S.f].push(n.id); S.at = n.id; S.node = null;
  if (n.t === 'boss') { if (S.f >= 2) { rnEnd(true); return; } S.f++; S.at = -1; rnHero(G.P, RN_LV[S.f]); rnHealF(.3); }
  rnSeedNode(n.id + 100); rnSave(); rnShow('reward', { opts: rnOpts(n.t), gold: R.gold, kind: n.t }); }
/* ---- 보상 ---- */
function rnRelicRand() { const L = RNR.filter(r => !RN.S.rel.includes(r.id)); return L.length ? L[Math.floor(rnRand() * L.length)] : null; }
function rnOpts(kind) { const P = G.P, S = RN.S, C = [], act = P.slots.filter(id => id && id !== 'ult'), free = P.slots.slice(0, 3).some(s => !s);
  if (free) for (const s of SKILLS[P.cls]) if (!P.sk[s.id] && (s.req || 1) <= P.lv && s.t !== 'ult') C.push({ k: 'skill', id: s.id, w: 3.2 });
  for (const id of act) { const lv = P.sk[id] || 0, s = skFind(P, id); if (!s) continue; if (lv >= 3 && P.fork[id] == null && s.fork) s.fork.forEach((fk, i) => C.push({ k: 'fork', id, i, w: 1.6 })); else if (lv < 11) C.push({ k: 'up', id, w: 2 });
    if (WVT[id]) for (const tg of ['P', 'L', 'U', 'B', 'S']) if (tg !== WVT[id]) C.push({ k: 'nat', id, tg, w: .45 }); }
  { const RL = RNR.filter(r => !S.rel.includes(r.id)); for (const r of RL) C.push({ k: 'relic', id: r.id, w: (typeof R3D !== 'undefined' && !R3D.off ? 2.2 : kind === 'boss' ? 8 * RL.length : kind === 'elite' ? 3 * RL.length : 1.3 * RL.length) / RL.length }); } /* run3d: 유물은 한 갈래로 묶어 무게 2.2(예전엔 유물마다 1.3이라 보상 셋 중 유물이 대부분) — 대신 정예·우두머리 뒤 '유물 고르기'(4zzm) */
  const out = [], key = o => o.k + o.id; for (let n = 0; n < 3 && C.length; n++) { const L = C.filter(o => !out.some(q => key(q) === key(o) || (q.k === o.k && q.id === o.id))); if (!L.length) break; let W = L.reduce((a, o) => a + o.w, 0) * rnRand(); let pk = L[L.length - 1]; for (const o of L) { W -= o.w; if (W <= 0) { pk = o; break; } } out.push(pk); }
  if ((kind === 'elite' || kind === 'boss') && (typeof R3D === 'undefined' || R3D.off) && !out.some(o => o.k === 'relic')) { const r = rnRelicRand(); if (r) out[out.length - 1] = { k: 'relic', id: r.id }; }
  if (!out.length) out.push({ k: 'heal' }); return out; }
function rnOptText(o) { const P = G.P;
  if (o.k === 'skill') { const s = skFind(P, o.id) || SKILLS[P.cls].find(q => q.id === o.id); return [RNL.skill, s.name, s.desc, WVT[o.id]]; }
  if (o.k === 'up') { const s = skFind(P, o.id); return [RNL.up, `${s.name} +2`, s.desc, WVT[o.id]]; }
  if (o.k === 'fork') { const s = skFind(P, o.id); return [RNL.fork, `${s.name}: ${s.fork[o.i][0]}`, s.fork[o.i][1], WVT[o.id]]; }
  if (o.k === 'nat') { const s = skFind(P, o.id); return [RNL.nat, `${s.name} → ${WVN[o.tg]}`, `${RNL.curNat} ${WVN[WVT[o.id]]}. ${rnNatHint(o.tg)}`, o.tg]; }
  if (o.k === 'relic') { const r = RNRI[o.id]; return [RNL.relic, r.n, r.d]; }
  return [RNL.heal, RNL.heal, RNL.healD]; }
const RNNH = { P: '밀기: 섬 끝 쪽으로 밀어내요', L: '끌기: 적을 끌어모아요', U: '띄우기: 띄운 적은 멀리서도 날아가요', B: '묶기: 적을 붙잡아요', S: '번개: 둘레로 튀어요' };
const rnNatHint = tg => RNNH[tg] || '';
function rnApply(o) { const P = G.P, S = RN.S; S.picks.push(o.k === 'relic' ? 'r:' + o.id : o.k === 'nat' ? 'n:' + o.tg : o.k);
  if (o.k === 'skill') { P.sk[o.id] = 1; const i = P.slots.findIndex((s, j) => j < 3 && !s); if (i >= 0) P.slots[i] = o.id; }
  else if (o.k === 'up') P.sk[o.id] = Math.min(12, (P.sk[o.id] || 1) + 2);
  else if (o.k === 'fork') { P.sk[o.id] = Math.max(5, P.sk[o.id] || 1); P.fork[o.id] = o.i; }
  else if (o.k === 'nat') { S.nat[o.id] = o.tg; WVT[o.id] = o.tg; }
  else if (o.k === 'relic') S.rel.push(o.id);
  else rnHealF(.3);
  calc(P); }
function rnHealF(k) { const P = G.P; P.hp = Math.min(P.mhp, P.hp + P.mhp * k); }
function rnHurtF(k) { const P = G.P; P.hp = Math.max(1, P.hp - P.mhp * k); }
/* ---- 점수: 날린 거리 × 연쇄 ---- */
function rnToss(m, d) { const R = RN.room, S = RN.S; if (!R || R.done) return; const now = G.t, B = RN.bu, inc = rnHas('eye') ? 2 : 1;
  if (B && !B.done && now - B.last < 1.6) { B.n += B.cnt ? inc : 1; B.cnt++; B.d += d; B.last = now; B.m = m; B.el = B.el || !!m.elite; }
  else { rnBurstEnd(); RN.bu = { n: 1, cnt: 1, d, last: now, m, el: !!m.elite, done: 0 }; }
  S.best = Math.max(S.best, d); S.tossN++; R.tossN++;
  if (rnHas('purse')) S.gold += Math.ceil(d / 12);
  if (rnHas('draft')) rnHealF(.03);
  if (rnHas('rewind')) for (const k in G.P.cds) G.P.cds[k] = Math.max(0, G.P.cds[k] - 1.5); }
function rnBurstEnd() { const B = RN.bu, S = RN.S; if (!B || B.done) return; B.done = 1; B.mul = B.n + (RN.room ? RN.room.wvB : B.wv || 0); B.pts = Math.round(B.d * B.mul * (B.el && rnHas('kite') ? 2 : 1)); if (S) S.score += B.pts; B.tEnd = performance.now(); }
/* ---- 갈고리 ---- */
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments); if (RN.on && G.run) { rnToss(m, m.tossD || 0); TOSS.hud = null; /* 왼쪽 위 도장 대신 점수 터짐(TOSS.hud가 남으면 알림·피해 숫자가 계속 숨음) */ } return r; }; }
{ const f = tbDist; tbDist = function (m) { const r = f.apply(this, arguments); return rnHas('lowsky') ? r * 1.4 : r; }; }
{ const f = tmoStart; tmoStart = function () { if (G && G.run) return 0; return f.apply(this, arguments); }; } /* 판 안: 기록 큰 장면(느린 시간·엽서) 대신 점수 터짐 */
{ const f = tossChain; tossChain = function (m, ux, uy) { if (rnHas('domino')) for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.fly || o.tossT > G.t || hyp(o.x - m.x, o.y - m.y) > 1.3) continue; o.chainT = G.t; o.liftT = G.t + .5; o.liftD = .5; TOSS_FIN = 1; try { knock(o, ux, uy, 9); } finally { TOSS_FIN = 0; } }
  return f.apply(this, arguments); }; }
{ const f = wvFx; wvFx = function (k, m, base, mul) { const r = f.apply(this, arguments); if (RN.on && RN.room && !RN.room.done) { RN.room.wvN++; if (rnHas('wchain')) RN.room.wvB++; if (rnHas('echo') && !m.rnEcho) { m.rnEcho = 1; later(.28, () => { if (!m.dead) f.call(this, k, m, base * .6, mul); m.rnEcho = 0; }); } } return r; }; }
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { if (!RN.on || !G.run || !m) return f.apply(this, arguments); o = o || {};
  if (rnHas('glass')) dmg = Math.round(dmg * 1.4); if (FL2.fin && rnHas('finisher') && !m.D.big && !m.dead) { m.liftT = G.t + .6; m.liftD = .6; }
  const r = f.call(this, m, dmg, crit, o), sk = o.sk || SKNOW, tg = sk && sk.id && WVT[sk.id]; if (!tg || o.tick || m.dead || m.D.big) return r;
  if (tg === 'S' && rnHas('fbolt')) liftMob(m, 1); else if (tg === 'L' && rnHas('pullring')) liftMob(m, 1.1); if (tg === 'B') m.rnB = G.t + 3; return r; }; }
{ const f = hurtPlayer; hurtPlayer = function (d, src) { if (rnHas('glass')) d *= 1.3; const r = f.call(this, d, src); if (G.run && G.P.dead) G.msg = []; return r; }; }
{ const f = killMob; killMob = function (m, fell) { const was = m.dead, r = f.apply(this, arguments); if (RN.on && G.run && !was && m.dead && RN.room) { RN.room.kills++; RN.S.kills++; RN.S.gold += m.elite ? 5 : 1;
  if (m.rnB > G.t && rnHas('bstorm')) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.4, t: 0, life: .4, c: RNA }); for (const o of G.mobs) { if (o === m || o.dead || o.D.big || hyp(o.x - m.x, o.y - m.y) > 2.6) continue; TOSS_FIN = 1; try { knock(o, o.x - m.x, o.y - m.y, 8); } finally { TOSS_FIN = 0; } } } } return r; }; }
{ const f = doDodge; doDodge = function () { const P = G.P, d0 = P.dodge, r = f.apply(this, arguments); if (rnHas('sailram') && P.dodge > 0 && !(d0 > 0)) { const [ux, uy] = [P.dvx, P.dvy], l = hyp(ux, uy) || 1; later(.1, () => { for (const o of G.mobs) { if (o.dead || o.D.big || hyp(o.x - P.x, o.y - P.y) > 1.5) continue; knock(o, o.x - P.x + ux / l * .5, o.y - P.y + uy / l * .5, 6); } }); } return r; }; }
/* 판 안에서 끄는 것: 경험치·떨어지는 물건·마을·이야기·안내·순위/의견 알림·지도 작은 칸·하늘 건너기 */
{ const f = gainXp; gainXp = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = drops; drops = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = inTown; inTown = function () { if (G && G.run) return false; return f.apply(this, arguments); }; }
{ const f = talk; talk = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = wingBoss; wingBoss = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = fbNudge; fbNudge = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = rkNudge; rkNudge = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = dailyCheck; dailyCheck = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = r35Go; r35Go = function () { if (G && G.run) return false; return f.apply(this, arguments); }; }
{ const f = near; near = function () { const r = f.apply(this, arguments); if (G && G.run) G.near = null; return r; }; }
{ const f = interact; interact = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = codexMods; codexMods = function () { if (G && G.run) return; return f.apply(this, arguments); }; } /* 판 주인공은 고정 능력(도감·업적 덤 없음) */
{ const f = cxKill; cxKill = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = r37Tick; r37Tick = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = minimap; minimap = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = questTracker; questTracker = function () { if (G && G.run) return; return f.apply(this, arguments); }; }
{ const f = update; update = function (dt) { const r = f.apply(this, arguments); if (RN.on && G && G.run) rnTick(dt * (G.hitstop > 0 ? 0 : 1)); return r; }; }
/* ---- 그리기: 싸움터 테·위 칸·점수 터짐 ---- */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments), R = RN.on && RN.room; if (R && !R.done) { const [sx, sy] = iso(R.cx, R.cy); x.save(); x.strokeStyle = 'rgba(255,181,71,.45)'; x.lineWidth = 2; x.setLineDash([10, 12]); x.lineDashOffset = -G.t * 12; x.beginPath(); x.ellipse(sx, sy, RN_AR * TW / 2 * 1.41, RN_AR * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.setLineDash([]); x.restore(); } return r; }; }
{ const f = tossHud; tossHud = function (cw, ch) { if (!(G && G.run)) return f.apply(this, arguments); if (PANEL) return; rnBurstDraw(cw, ch); }; }
{ const f = funHud; funHud = function () { if (G && G.run && RN.bu) return; return f.apply(this, arguments); }; } /* 점수 터짐이 떠 있으면 '3연속' 줄은 쉼(숫자 하나씩) */
{ const f = draw; draw = function () { const now = performance.now(), S = RN.S; if (RN.on && S && !S.done && !RN.sim && !document.hidden) { const d = now - (RN.lw || now); if (d > 0 && d < 1000) S.t += d / 1000; } RN.lw = now; return f.apply(this, arguments); }; } /* 판 시간: 창(지도·보상)에 있는 시간까지 실제 시간으로 */
{ const f = hud; hud = function () { const r = f.apply(this, arguments); if (G && G.run && !G.noHud && !PANEL) rnHud(); return r; }; }
function rnHud() { const { cw } = lay, S = RN.S, R = RN.room, s = hudK(lay.cw, lay.ch), touch = TOUCH.on; if (!S) return;
  const tl = R && !R.done ? (R.k === 'boss' ? '' : R.over || R.t >= R.dur ? `${G.mobs.filter(m => !m.dead).length}` : `${Math.floor(Math.max(0, R.dur - R.t) / 60)}:${String(Math.floor(Math.max(0, R.dur - R.t) % 60)).padStart(2, '0')}`) : '';
  const parts = [[`${rnFloorT(S.f + 1)} · ${R ? RNT[R.k] : ''}`, '#e8edf2'], tl && [R.over || R.t >= R.dur ? `${RNL.left} ${tl}` : tl, R.over ? RNA : '#ffffff'], S.score > 0 && [`${RNL.score} ${S.score.toLocaleString()}`, RNA], [`${RNL.gold} ${S.gold}`, '#e8edf2']].filter(Boolean);
  x.save(); x.font = `800 ${Math.round(13 * s)}px system-ui`; const pad = 12 * s, gap = 16 * s, ws = parts.map(p => x.measureText(p[0]).width), W = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1) + pad * 2, H = 28 * s, X = cw / 2 - W / 2, Y = (touch ? 50 : 44) * s;
  x.fillStyle = 'rgba(16,20,27,.86)'; rr(X, Y, W, H, 7 * s); x.fill(); x.fillStyle = RNA; x.fillRect(X, Y + H - 2 * s, W, 2 * s);
  x.textBaseline = 'middle'; x.textAlign = 'left'; let cx = X + pad; parts.forEach((p, i) => { x.fillStyle = p[1]; x.fillText(p[0], cx, Y + H / 2); cx += ws[i] + gap; }); x.restore(); G.hudBandY = Math.max(G.hudBandY || 0, Y + H + 6); }
function rnBurstDraw(cw, ch) { const B = RN.bu; if (!B) return; const m = B.m; if (m && m.toss && m.at < tossCE(m) + .2 && G.mobs.includes(m)) return; /* 적 옆 거리 숫자가 세는 동안은 안 그림(한 화면에 숫자 하나) */
  const now = performance.now(); if (B.done && now - B.tEnd > 1900) { RN.bu = null; return; } if (!B.ts) B.ts = now; const k = (now - B.ts) / 1000, s = hudK(cw, ch), mul = B.done ? B.mul : B.n + (RN.room ? RN.room.wvB : 0);
  const pop = k < .12 ? .8 + k / .12 * .28 : 1.08 - Math.min(.08, (k - .12) * .5), a = B.done ? Math.min(1, (1900 - (now - B.tEnd)) / 300) : 1, fz = TOUCH.on ? 32 : 40, Y = Math.max(G.hudBandY || 0, (TOUCH.on ? 80 : 84) * s) + fz * .62 * s;
  const main = mul > 1 ? `×${mul} ${RNL.chainUnit} · ${B.d}m` : `${B.d}m`;
  x.save(); x.globalAlpha = a; x.translate(cw / 2, Y); x.scale(pop, pop); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.font = `900 ${Math.round(fz * s)}px system-ui`; x.lineWidth = 7 * s; x.strokeStyle = 'rgba(14,16,22,.9)'; x.strokeText(main, 0, 0); x.fillStyle = mul > 1 ? RNA : '#ffffff'; x.fillText(main, 0, 0);
  if (B.done) { const t2 = `+${B.pts.toLocaleString()}`; x.font = `800 ${Math.round(20 * s)}px system-ui`; x.lineWidth = 5 * s; x.strokeText(t2, 0, fz * .82 * s); x.fillStyle = '#ffffff'; x.fillText(t2, 0, fz * .82 * s); }
  x.restore(); x.globalAlpha = 1; }
/* ---- 화면(창): 평평한 짙은 판, 강조색 하나 ---- */
const RN_CSS = `.sk-pn.rnp{background:rgba(10,13,18,.66)}.sk-pn .rn{background:#151a21;border:1px solid #2b333e;border-radius:12px;color:#e6ebf0;max-width:min(940px,100%);width:100%;max-height:100%;overflow:auto;padding:16px 18px;box-shadow:0 14px 40px rgba(0,0,0,.45);font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;text-align:left}
.sk-pn .rn h2{margin:0;font:800 21px/1.25 system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#fff}.sk-pn .rn .rn-sub{color:#97a3af;font-size:13px;margin:3px 0 12px}.sk-pn .rn .rn-hd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.sk-pn .rn .rn-hd .rn-sub{margin:0}
.sk-pn .rn .rn-b{background:#222a34;color:#e6ebf0;border:1px solid #36424f;border-radius:8px;padding:10px 16px;font:700 14px system-ui,-apple-system,"Noto Sans KR",sans-serif;cursor:pointer;margin:0}.sk-pn .rn .rn-b:hover{border-color:${RNA}}.sk-pn .rn .rn-b.a{background:${RNA};border-color:${RNA};color:#1b1205}.sk-pn .rn .rn-b:disabled{opacity:.4;cursor:default}
.sk-pn .rn .rn-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:4px 0 12px}.sk-pn .rn .rn-card{display:block;width:100%;background:#1d242d;border:1px solid #303a47;border-radius:10px;padding:12px 13px;text-align:left;cursor:pointer;color:#e6ebf0;font:inherit;margin:0}.sk-pn .rn .rn-card:hover,.sk-pn .rn .rn-card:focus{border-color:${RNA};outline:none}
.sk-pn .rn .rn-card .k{display:block;font:800 11px system-ui;color:${RNA};letter-spacing:.04em}.sk-pn .rn .rn-card b{display:block;font:800 16px/1.3 system-ui,-apple-system,"Noto Sans KR",sans-serif;margin:5px 0 4px;color:#fff}.sk-pn .rn .rn-card p{margin:0;color:#a9b4bf;font-size:13px;line-height:1.45}.sk-pn .rn .rn-card .tg{display:inline-block;margin-top:7px;font:700 11px system-ui;color:#cfd6dd;border:1px solid #3a4654;border-radius:5px;padding:1px 6px}.sk-pn .rn .rn-card .pr{float:right;color:${RNA};font:800 13px system-ui}.sk-pn .rn .rn-card.sold{opacity:.35;cursor:default}
.sk-pn .rn .rn-map{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;align-items:start}.sk-pn .rn svg{width:100%;height:auto;max-height:calc(100vh - 150px);display:block}.sk-pn .rn svg .av{cursor:pointer}.sk-pn .rn svg .av .sh{animation:rnPu 1.1s ease-in-out infinite}@keyframes rnPu{50%{stroke-width:4}}
.sk-pn .rn .rn-side h4{margin:12px 0 5px;font:800 12px system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#8d99a6;letter-spacing:.03em}.sk-pn .rn .rn-side h4:first-child{margin-top:0}.sk-pn .rn .rn-stat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.sk-pn .rn .rn-stat div{background:#1d242d;border-radius:8px;padding:7px 9px}.sk-pn .rn .rn-stat small{display:block;color:#8d99a6;font-size:11px}.sk-pn .rn .rn-stat b{font:800 16px system-ui;color:#fff}
.sk-pn .rn .rn-li{font-size:13px;line-height:1.5;color:#c9d2db}.sk-pn .rn .rn-li div{padding:3px 0;border-bottom:1px solid #222a33}.sk-pn .rn .rn-li b{color:#fff}.sk-pn .rn .rn-li span{color:#8d99a6}.sk-pn .rn .rn-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#97a3af;margin-top:6px}.sk-pn .rn .rn-leg svg{width:14px;height:14px;display:inline-block;vertical-align:-2px;margin-right:4px}
.sk-pn .rn .rn-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.sk-pn .rn .rn-msg{color:${RNA};font-weight:800;min-height:20px;margin:6px 0}.sk-pn .rn .rn-big{font:900 44px/1.1 system-ui;color:${RNA};margin:6px 0 2px}.sk-pn .rn .rn-nat{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.sk-pn .rn .rn-nat .rn-b{padding:7px 11px;font-size:13px}.sk-pn .rn .rn-nat .rn-b.cur{border-color:${RNA};color:${RNA}}
@media (max-height:460px){.sk-pn .rn{padding:10px 12px}.sk-pn .rn h2{font-size:17px}.sk-pn .rn .rn-sub{margin:2px 0 8px;font-size:12px}.sk-pn .rn .rn-card{padding:9px 10px}.sk-pn .rn .rn-card b{font-size:14px;margin:3px 0 2px}.sk-pn .rn .rn-card p{font-size:12px}.sk-pn .rn svg{max-height:calc(100vh - 92px)}.sk-pn .rn .rn-big{font-size:32px}.sk-pn .rn .rn-b{padding:8px 12px;font-size:13px}.sk-pn .rn .rn-stat b{font-size:14px}.sk-pn .rn .rn-stat div{padding:5px 7px}}
@media (min-width:1500px) and (min-height:860px){.sk-pn .rn{zoom:1.3}}
.sk-title .rn-entry{margin:8px auto 0;max-width:560px;padding:8px 10px;background:#151a21;border-radius:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.sk-title .rn-entry .rn-b{background:${RNA};border:0;color:#1b1205;border-radius:8px;padding:9px 14px;font:800 14px system-ui,-apple-system,"Noto Sans KR",sans-serif;cursor:pointer}.sk-title .rn-entry .rn-b.o{background:#262e38;color:#e6ebf0}.sk-title .rn-entry small{color:#aab4bf;font-size:12px;flex:1 1 180px}`;
let RNCSS = 0; function rnCss() { if (RNCSS) return; RNCSS = 1; const st = document.createElement('style'); st.textContent = RN_CSS; document.head.appendChild(st); }
let RNBIND = 0; function rnBind() { if (RNBIND || !panel) return; RNBIND = 1; panel.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-r]'); if (!t || !panel.contains(t)) return; e.preventDefault(); e.stopPropagation(); rnAct(t.dataset.r, t.dataset); }, true); }
function closeRunUI() { RN.ui = null; if (PANEL === 'run') { PANEL = null; panel.hidden = true; panel.innerHTML = ''; panel.classList.remove('rnp'); last = performance.now(); } }
{ const f = closePanel; closePanel = function () { if (PANEL === 'run') return; return f.apply(this, arguments); }; } /* Esc 등으로 판 창을 닫지 않음 */
{ const f = render; render = function () { if (PANEL === 'run') return rnRender(); return f.apply(this, arguments); }; }
{ const f = openPanel; openPanel = function (k) { if (G && G.run && RN.on && (k === 'map' || k === 'travel' || k === 'talk' || k === 'board' || k === 'quest')) { if (k === 'map' && !RN.room) rnShow('map'); return; } return f.apply(this, arguments); }; }
function rnShow(k, o) { if (RN.sim) { RN.ui = Object.assign({ k }, o || {}); return; } rnCss(); rnBind(); RN.ui = Object.assign({ k, msg: '' }, o || {}); PANEL = 'run'; panel.hidden = false; panel.classList.add('rnp'); ov.classList.add('play'); rnRender(); chipHide(); }
const rnEsc = s => esc(s);
function rnShape(t, cx, cy, r, cls) { const st = `class="sh ${cls || ''}"`;
  if (t === 'elite') return `<path ${st} d="M${cx} ${cy - r * 1.2}L${cx + r * 1.2} ${cy}L${cx} ${cy + r * 1.2}L${cx - r * 1.2} ${cy}Z"/>`;
  if (t === 'shop') return `<rect ${st} x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="3"/>`;
  if (t === 'event') return `<path ${st} d="M${cx} ${cy - r * 1.15}L${cx + r * 1.1} ${cy + r * .85}L${cx - r * 1.1} ${cy + r * .85}Z"/>`;
  if (t === 'well') return `<circle ${st} cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${r * .42}" fill="currentColor" stroke="none"/>`;
  if (t === 'boss') return `<path ${st} d="M${cx - r * 1.5} ${cy + r}L${cx - r * 1.5} ${cy - r * .4}L${cx - r * .75} ${cy + r * .1}L${cx} ${cy - r * 1.1}L${cx + r * .75} ${cy + r * .1}L${cx + r * 1.5} ${cy - r * .4}L${cx + r * 1.5} ${cy + r}Z"/>`;
  return `<circle ${st} cx="${cx}" cy="${cy}" r="${r}"/>`; }
function rnMapSvg() { const S = RN.S, N = rnNodes(), av = new Set(rnAvail().map(n => n.id)), done = new Set(S.path[S.f]), W = 300, H = 380, X = n => 26 + n.x * (W - 52), Y = n => H - 34 - n.r * ((H - 76) / 4);
  let e = '', nd = ''; for (const a of N) for (const j of a.nx) { const b = N[j], on = done.has(a.id) && (done.has(b.id) || av.has(b.id)), go = S.at === a.id && av.has(b.id); e += `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="${go ? RNA : on ? '#8a6a3a' : '#323c48'}" stroke-width="${go ? 2.6 : 2}" ${go ? 'stroke-dasharray="5 5"' : ''}/>`; }
  for (const n of N) { const isA = av.has(n.id), isD = done.has(n.id), r = n.t === 'boss' ? 15 : 11, col = isA ? RNA : isD ? '#8a6a3a' : '#7b8794', fill = isD ? '#3a2e1c' : '#1b222b';
    nd += `<g ${isA ? `class="av" data-r="go" data-n="${n.id}"` : ''} style="color:${col}" fill="${fill}" stroke="${col}" stroke-width="2.2">${isA ? `<circle cx="${X(n)}" cy="${Y(n)}" r="${r + 12}" fill="transparent" stroke="none"/>` : ''}${rnShape(n.t, X(n), Y(n), r)}${isA ? `<text x="${X(n)}" y="${Y(n) + r + 15}" text-anchor="middle" fill="${RNA}" stroke="none" style="font:800 11px system-ui,sans-serif">${rnEsc(RNT[n.t])}</text>` : ''}</g>`;
    if (S.at === n.id) nd += `<circle cx="${X(n)}" cy="${Y(n)}" r="${r + 5}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${e}${nd}</svg>`; }
const rnLeg = () => ['fight', 'elite', 'well', 'shop', 'event', 'boss'].map(t => `<span><svg viewBox="-16 -16 32 32" style="color:#9aa6b2" fill="#1b222b" stroke="#9aa6b2" stroke-width="3">${rnShape(t, 0, 0, t === 'boss' ? 10 : 11)}</svg>${rnEsc(RNT[t])}</span>`).join('');
function rnSide() { const S = RN.S, P = G.P;
  const sk = P.slots.filter(id => id && id !== 'ult').map(id => `<div><b>${rnEsc(skName(id))}</b> <span>${rnEsc(`Lv ${P.sk[id] || 1}`)}${WVN[WVT[id]] ? ' · ' + rnEsc(WVN[WVT[id]]) : ''}${P.fork[id] != null && skFind(P, id) && skFind(P, id).fork ? ' · ' + rnEsc(skFind(P, id).fork[P.fork[id]][0]) : ''}</span></div>`).join('');
  const rl = S.rel.map(id => `<div><b>${rnEsc(RNRI[id].n)}</b> <span>${rnEsc(RNRI[id].d)}</span></div>`).join('') || `<div><span>${rnEsc(RNL.none)}</span></div>`;
  return `<div class="rn-side"><div class="rn-stat"><div><small>${rnEsc(RNL.hp)}</small><b>${Math.ceil(P.hp)}/${P.mhp}</b></div><div><small>${rnEsc(RNL.gold)}</small><b>${S.gold}</b></div><div><small>${rnEsc(RNL.score)}</small><b>${S.score.toLocaleString()}</b></div></div><h4>${rnEsc(RNL.skills)}</h4><div class="rn-li">${sk}</div><h4>${rnEsc(RNL.relics)}</h4><div class="rn-li">${rl}</div></div>`; }
function rnCard(o, i, extra) { const [k, n, d, tg] = rnOptText(o); return `<button class="rn-card${extra && extra.sold ? ' sold' : ''}" data-r="${extra && extra.act || 'pick'}" data-i="${i}"${extra && extra.sold ? ' disabled' : ''}><span class="k">${rnEsc(k)}${extra && extra.pr ? `<span class="pr">${extra.pr}</span>` : ''}</span><b>${rnEsc(n)}</b><p>${rnEsc(d || '')}</p>${tg && WVN[tg] ? `<span class="tg">${rnEsc(WVN[tg])}</span>` : ''}</button>`; }
function rnRender() { const U = RN.ui, S = RN.S; if (!U || !S || !G) return; let h = '';
  if (U.k === 'map') h = `<div class="rn"><div class="rn-hd"><h2>${rnEsc(RNL.mode)} · ${rnEsc(rnFloorT(S.f + 1))} / 3</h2><span class="rn-sub">${rnEsc(RNL.choose)}</span></div><div class="rn-map" style="margin-top:8px"><div>${rnMapSvg()}<div class="rn-leg">${rnLeg()}</div></div>${rnSide()}</div></div>`;
  else if (U.k === 'reward') h = `<div class="rn"><h2>${rnEsc(RNL.pick)}</h2><div class="rn-sub">${U.gold ? rnEsc(`금화 +${U.gold}`) : ''}</div><div class="rn-cards">${U.opts.map((o, i) => rnCard(o, i)).join('')}</div>${rnSide()}</div>`;
  else if (U.k === 'shop') { if (!U.items) U.items = rnShopItems(); h = `<div class="rn"><div class="rn-hd"><h2>${rnEsc(RNL.shop)}</h2><span class="rn-sub">${rnEsc(RNL.gold)} ${S.gold}</span></div><div class="rn-msg">${rnEsc(U.msg || '')}</div><div class="rn-cards">${U.items.map((o, i) => rnCard(o.o, i, { act: 'buy', pr: o.pr, sold: o.sold })).join('')}</div><div class="rn-row"><button class="rn-b a" data-r="leave">${rnEsc(RNL.leave)}</button></div></div>`; }
  else if (U.k === 'event') { const E = U.ev || (U.ev = RNE[Math.floor(rnRand() * RNE.length)]); h = `<div class="rn"><h2>${rnEsc(E.n)}</h2><div class="rn-sub" style="font-size:14px;color:#c9d2db">${rnEsc(E.d)}</div>${U.res != null ? `<div class="rn-msg">${rnEsc(U.res || '')}</div><div class="rn-row"><button class="rn-b a" data-r="leave">${rnEsc(RNL.next)}</button></div>` : `<div class="rn-row">${E.a.map((a, i) => `<button class="rn-b${i ? '' : ' a'}" data-r="ev" data-i="${i}">${rnEsc(a[0])}</button>`).join('')}</div>`}</div>`; }
  else if (U.k === 'well') { const P = G.P, L = P.slots.filter(id => id && id !== 'ult' && WVT[id]); h = `<div class="rn"><h2>${rnEsc(RNL.well)}</h2><div class="rn-msg">${rnEsc(U.msg || '')}</div>${U.used ? `<div class="rn-row"><button class="rn-b a" data-r="leave">${rnEsc(RNL.next)}</button></div>` : `<div class="rn-row"><button class="rn-b a" data-r="wheal">${rnEsc(RNL.wellHeal)}</button></div><h4 style="margin:14px 0 6px;color:#8d99a6;font-size:12px">${rnEsc(RNL.wellSwap)}</h4>${L.map(id => `<div><b>${rnEsc(skName(id))}</b><div class="rn-nat">${['P', 'L', 'U', 'B', 'S'].map(tg => `<button class="rn-b${WVT[id] === tg ? ' cur' : ''}" data-r="wnat" data-id="${id}" data-tg="${tg}"${WVT[id] === tg ? ' disabled' : ''}>${rnEsc(WVN[tg])}</button>`).join('')}</div></div>`).join('')}`}${rnSide()}</div>`; }
  else if (U.k === 'end') { const B = rnBest(), mm = Math.floor(S.t / 60), ss = Math.round(S.t % 60);
    h = `<div class="rn" style="max-width:640px"><h2>${rnEsc(S.win ? RNL.win : RNL.end)}</h2><div class="rn-sub">${rnEsc(CLASSES[S.cls].name)}${S.newBest ? ' · ' + rnEsc(RNL.newBest) : ''}</div><div class="rn-sub" style="margin:0">${rnEsc(RNL.total)}</div><div class="rn-big">${S.score.toLocaleString()}</div>
      <div class="rn-stat" style="margin:10px 0"><div><small>${rnEsc(RNL.floors)}</small><b>${S.fl} / 3</b></div><div><small>${rnEsc(RNL.bestToss)}</small><b>${S.best}m</b></div><div><small>${rnEsc(RNL.time)}</small><b>${rnEsc(rnTimeT(mm, ss))}</b></div><div><small>${rnEsc(RNL.tossN)}</small><b>${S.tossN}</b></div><div><small>${rnEsc(RNL.kills)}</small><b>${S.kills}</b></div><div><small>${rnEsc(RNL.best)}</small><b>${B ? B.score.toLocaleString() : '-'}</b></div></div>
      <div class="rn-side"><h4>${rnEsc(RNL.relics)}</h4><div class="rn-li">${S.rel.map(id => `<div><b>${rnEsc(RNRI[id].n)}</b> <span>${rnEsc(RNRI[id].d)}</span></div>`).join('') || `<div><span>${rnEsc(RNL.none)}</span></div>`}</div></div>
      <div class="rn-row" style="margin-top:12px"><button class="rn-b a" data-r="again">${rnEsc(RNL.again)}</button><button class="rn-b" data-r="title">${rnEsc(RNL.toTitle)}</button></div></div>`; }
  panel.innerHTML = h; }
function rnShopItems() { const S = RN.S, out = [], r1 = rnRelicRand(); if (r1) out.push({ o: { k: 'relic', id: r1.id }, pr: 90 + S.f * 55 });
  const o2 = rnOpts('fight').filter(o => o.k !== 'relic').slice(0, 2); for (const o of o2) out.push({ o, pr: 55 + S.f * 30 });
  out.push({ o: { k: 'heal' }, pr: 35 + S.f * 15 }, { o: { k: 'pot' }, pr: 25 + S.f * 10 }); /* 12/15 r5: 값이 층마다 오름(3층 금화 1,330 vs 값 340 → 다 사고 남던 것) */ return out.slice(0, 6); }
{ const f = rnOptText; rnOptText = function (o) { if (o.k === 'pot') return [RNL.heal, RNL.potion, RNL.potionD]; return f.apply(this, arguments); }; }
function rnAct(a, ds) { const U = RN.ui, S = RN.S; if (!U) return; sfx('click');
  if (a === 'go') { const n = rnNodes()[+ds.n]; if (n && rnAvail().includes(n)) rnGo(n); return; }
  if (a === 'pick' && U.k === 'reward') { const o = U.opts[+ds.i]; if (!o) return; rnApply(o); rnSave(); rnShow('map'); return; }
  if (a === 'buy' && U.k === 'shop') { const it = U.items[+ds.i]; if (!it || it.sold) return; if (S.gold < it.pr) { U.msg = RNL.poor; rnRender(); return; } S.gold -= it.pr; it.sold = 1; if (it.o.k === 'pot') addInv(goods('pot', 1)); else rnApply(it.o); U.msg = RNL.bought; rnSave(); rnRender(); return; }
  if (a === 'ev' && U.k === 'event' && U.res == null) { const E = U.ev, r = E.a[+ds.i][1](S); U.res = r || ''; S.picks.push('e:' + E.id + ds.i); calc(G.P); rnSave(); rnRender(); return; }
  if (a === 'wheal' && U.k === 'well' && !U.used) { rnHealF(.35); U.used = 1; U.msg = RNL.wellHeal; rnRender(); return; }
  if (a === 'wnat' && U.k === 'well' && !U.used) { rnApply({ k: 'nat', id: ds.id, tg: ds.tg }); U.used = 1; U.msg = `${skName(ds.id)} → ${WVN[ds.tg]}`; rnRender(); return; }
  if (a === 'leave') { rnNodeDone(); return; }
  if (a === 'again') { const c = S.cls; rnOff(); rnStart(c); return; }
  if (a === 'title') { rnOff(); try { localStorage.removeItem(RNK); } catch (e) {} closeRunUI(); G = null; title(); return; } }
function rnNodeDone() { const S = RN.S, n = rnNodes()[S.node]; if (n) { S.path[S.f].push(n.id); S.at = n.id; } S.node = null; rnSave(); rnShow('map'); }
/* ---- 처음 화면: 「하늘길 도전」 ---- */
{ const f = title; title = function () { if (RN.on) rnOff(); const r = f.apply(this, arguments); rnCss(); rnBind(); const box = panel.querySelector('.sk-title'); if (!box) return r; const S = rnLoad(), B = rnBest(), d = document.createElement('div'); d.className = 'rn-entry';
  const note = B ? `${RNL.best} ${B.score.toLocaleString()}` : RNL.modeSub;
  d.innerHTML = S ? `<button class="rn-b" data-r="tresume">${esc(RNL.cont)} · ${esc(rnFloorT(S.f + 1))}</button><button class="rn-b o" data-r="tnew">${esc(RNL.fresh)}</button><small>${esc(note)}</small>` : `<button class="rn-b" data-r="tnew">${esc(RNL.mode)}</button><small>${esc(note)}</small>`;
  const st = box.querySelectorAll('[data-a="start"]'), ref = st[st.length - 1]; if (ref) ref.after(d); else box.appendChild(d); return r; }; } /* 시작 단추 바로 밑(휴대폰에서 스크롤 없이 보이게) */
{ const f = rnAct; rnAct = function (a, ds) { if (a === 'tnew' || a === 'tresume') { if (STARTING) return; panel.querySelectorAll('.rn-entry .rn-b').forEach(b => b.disabled = true); PANEL = null; panel.hidden = true; panel.innerHTML = ''; ov.classList.add('play'); MINI = null; if (a === 'tnew') rnStart(TSEL); else rnResume(); return; } return f.apply(this, arguments); }; }
/* ---- 균형 봇(머리 없이): 지도·보상은 무작위, 싸움은 가까운 적 치기 + 기술 돌려 쓰기 ---- */
function rnBot() { const P = G.P; if (P.dead) return; let m = P.tgt && !P.tgt.dead ? P.tgt : null; if (!m || Math.random() < .02) { m = nearestMob(P.x, P.y, 40); P.tgt = m; } if (!m) { P.tgt = null; return; }
  if ((P.rnBk = (P.rnBk || 0) - STEP) <= 0) { P.rnBk = .25; let bd = 9, bu = null; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, ux = Math.cos(a), uy = Math.sin(a), e = tossEdge(m, ux, uy); if (e && e < bd) { bd = e; bu = [ux, uy]; } } /* 적 뒤 섬 끝 쪽으로 밀어붙이는 자리 */
    P.rnGoal = bu && bd < 4.5 && !m.D.big ? [m.x - bu[0] * (m.r + .75), m.y - bu[1] * (m.r + .75)] : null; }
  if (P.rnGoal && hyp(P.rnGoal[0] - P.x, P.rnGoal[1] - P.y) > .45 && walk(G.Wd, P.rnGoal[0], P.rnGoal[1])) { P.path = P.rnGoal; P.tgt = null; } else { P.path = null; P.tgt = m; }
  const d = hyp(m.x - P.x, m.y - P.y); if (P.hp < P.mhp * .35 && count('pot') && !(P.cds.potion > 0)) { drink('pot'); P.cds.potion = 6; }
  for (let i = 0; i < 4; i++) { const id = P.slots[i]; if (!id) continue; if (id === 'ult') { if (d < 3 && !(P.cds.ult > 0)) castUlt(); continue; } if (d < (CLASSES[P.cls].melee ? 2.6 : 6.5) && !(P.cds[id] > 0) && Math.random() < .25) { aimAt(P, m); castSkill(i); } } }
function rnSimRun(cls, seed, cap) { const S = rnNew(cls, seed); RN.sim = 1; const RR = Math.random; rnBoot(S); const out = { seed, cls, fl: 0, win: 0, t: 0, ui: 0, score: 0, rel: [], picks: [], best: 0, deathF: -1, fights: [] };
  try { for (let step = 0; step < 40 && !S.done; step++) { const L = rnAvail(); if (!L.length) break; const n = L[Math.floor(Math.random() * L.length)]; rnGo(n);
      if (RN.room) { const R = RN.room, t0 = G.t; let k = 0; while (!R.done && !S.done && k < (cap || 200) * 60) { rnBot(); update(STEP); k++; } out.fights.push([S.f, n.t, Math.round(G.t - t0), G.P.dead ? 1 : 0]); if (S.done) break; if (!R.done) { rnEnd(false); break; } out.ui += 12; rnAfterFight(); if (S.done) break; const U = RN.ui; if (U && U.k === 'reward') { rnApply(U.opts[Math.floor(Math.random() * U.opts.length)]); } }
      else { const U = RN.ui; out.ui += 15;
        if (U.k === 'shop') { const items = rnShopItems(); for (const it of items.sort(() => Math.random() - .5)) if (S.gold >= it.pr && Math.random() < .7) { S.gold -= it.pr; if (it.o.k === 'pot') addInv(goods('pot', 1)); else rnApply(it.o); } }
        else if (U.k === 'event') { const E = RNE[Math.floor(rnRand() * RNE.length)]; E.a[Math.floor(Math.random() * 2)][1](S); calc(G.P); }
        else if (U.k === 'well') { if (G.P.hp < G.P.mhp * .7) rnHealF(.35); else { const L2 = G.P.slots.filter(id => id && id !== 'ult' && WVT[id]); if (L2.length) rnApply({ k: 'nat', id: pick(L2), tg: pick(['P', 'L', 'U', 'B', 'S']) }); } }
        rnNodeDone(); } } }
  finally { out.fl = S.done ? S.fl : S.f; out.win = S.win || 0; out.t = Math.round(S.t); out.score = S.score; out.rel = S.rel.slice(); out.picks = S.picks.slice(); out.best = S.best; out.toss = S.tossN; out.deathF = S.win ? -1 : S.f; out.ui += (S.rpUi || 0); out.rel3 = S.rel3 == null ? -1 : S.rel3; RN.sim = 0; rnOff(); Math.random = RR; }
  return out; }
function rnDbg() { if (DEBUG && window.__sky && !window.__sky.run) window.__sky.run = { RN, S: () => RN.S, room: () => RN.room, start: (c, seed) => { closeRunUI(); PANEL = null; panel.hidden = true; return rnStart(c || 'warden', seed); }, avail: () => rnAvail().map(n => [n.id, n.t]), go: i => rnGo(rnAvail()[i || 0]), pick: i => rnAct('pick', { i: i || 0 }), act: (a, ds) => rnAct(a, ds || {}), clear: () => { for (const m of G.mobs) if (!m.dead) { m.hp = 0; killMob(m, false); } if (RN.room) { RN.room.over = 1; RN.room.t = Math.max(RN.room.t, RN.room.dur); } }, end: w => rnEnd(!!w), toss: (m, d) => rnToss(m, d), burst: () => RN.bu, sim: (c, seed, cap) => rnSimRun(c || 'warden', seed, cap), opts: k => rnOpts(k || 'fight'), apply: o => rnApply(o), relics: () => RNR.map(r => r.id), show: (k, o) => rnShow(k, o), hero: () => { const P = G.P; return { lv: P.lv, hp: P.hp, mhp: P.mhp, dmg: P.dmg, eq: Object.keys(P.eq).map(s => P.eq[s] && P.eq[s].b), st: P.st, slots: P.slots, sk: P.sk }; } }; }
{ const f = update; update = function () { rnDbg(); return f.apply(this, arguments); }; }
{ const f = title; title = function () { const r = f.apply(this, arguments); rnDbg(); return r; }; }

/* ---------- r36 키우는 맛 (BK 12/8 '컨텐츠가 많아서 돈 주고 살 만하고 육성할 맛이 나게') ----------
   ① 하늘 별자리: 60레벨부터 레벨마다 별 하나, 66레벨이 넘으면 경험치 5,800마다 별 하나 더, 바람탑 10층마다 별 하나(끝이 없음).
      바람 성질 다섯 줄기(밀기·끌기·띄우기·묶기·번개)에 작은 별(수치)과 큰 별(노는 법이 바뀜). 가운데 '하늘 끝 별'은 끝없이 찍힘(갈수록 적게).
   ② 바람 깨침: 35·45·55·65레벨에 직업마다 둘 중 하나. 기술 모양(회오리 자국·세 갈래·한 번 더)·성질(번개·띄우기)·날리기·정령이 바뀜.
   ③ 엮기 숙련 1~20단계(예전 5단계·80번에서 끝), 10·15·20단계에 모양이 바뀜 + 단계 이름. 날리기 숙련: 날린 거리 누적 km로 칭호.
   저장: P.flags.gw = { st: {별 칸: 단계}, aw: {35: 고른 번호…}, stx: 66레벨 뒤 경험치, tm: 날린 거리(m) }. 옛 저장은 처음 켤 때 채움.
   휴대폰·PC, 한국어·영어, 다섯 직업 같은 규칙. */
const GW_LV = 60, GW_XP = 5800, GW_AWL = [35, 45, 55, 65];
const GWT = ['P', 'L', 'U', 'B', 'S'];
/* 별줄기: 작은 별 넷(한 칸 3단계, 단계마다 별 1개) + 가운데 큰 별(모두 같음) + 끝 큰 별(직업마다 다른 기술) */
const GWB = {
  P: { n: '밀기 별줄기', c: '#7fd1ff', sm: [['kb', 6], ['trng', 4], ['dmgp', 1.5], ['aspd', .8]] },
  L: { n: '끌기 별줄기', c: '#b89cff', sm: [['wreg', 5], ['lifek', 3], ['dmgp', 1.5], ['windk', 1]] },
  U: { n: '띄우기 별줄기', c: '#9ff0c0', sm: [['tdist', 4], ['move', 1.5], ['dmgp', 1.5], ['crit', .5]] },
  B: { n: '묶기 별줄기', c: '#e8b878', sm: [['hp', 20], ['res', 2], ['dmgp', 1.5], ['ac', 6]] },
  S: { n: '번개 별줄기', c: '#ffe066', sm: [['crit', .5], ['aspd', .8], ['dmgp', 1.5], ['wind', 5]] } };
const GWMID = {
  P: { n: '되밀이 바람', k: 'tchain', d: '날린 적이 떠날 때 둘레 적 둘을 같은 쪽으로 끌고 가요. 섬 끝이면 함께 떨어져요.' },
  L: { n: '소용돌이 눈', k: 'wvwhirl', d: '바람 엮기가 터진 자리에 작은 소용돌이가 1.5초 남아 둘레 적을 빨아들여요.' },
  U: { n: '높바람', k: 'tlift', d: '날린 적이 떠난 자리에서 바람이 솟아 둘레 적을 1초 띄워요. 뜬 적은 살짝만 밀어도 날아가요.' },
  B: { n: '매인 바람', k: 'sttoss', d: '기절하거나 느려진 적은 섬 끝에서 더 멀리서도 날아가고, 날리기 거리 +50%.' },
  S: { n: '번개 꼬리', k: 'wvbolt', d: '바람 엮기가 터질 때 번개가 둘레 적 둘에게 튀어요.' } };
const GWEND = { P: { n: '세 갈래 바람', k: 'split' }, L: { n: '소용돌이 자국', k: 'whirl' }, U: { n: '솟는 바람', k: 'tag', t: 'U' }, B: { n: '메아리 매듭', k: 'echo' }, S: { n: '번개 옷', k: 'tag', t: 'S' } };
const GWES = { warden: { P: 'pierce', L: 'thspear', U: 'bash', B: 'sweep', S: 'shsurf' }, windcaller: { P: 'gust', L: 'bolt', U: 'chain', B: 'updraft', S: 'twister' },
  drifter: { P: 'slash3', L: 'kick', U: 'dashcut', B: 'upcut', S: 'whirl' }, trapper: { P: 'pshot', L: 'rain', U: 'hawk', B: 'net', S: 'trap' }, ringer: { P: 'toll', L: 'eleap', U: 'clang', B: 'wave', S: 'pullbell' } };
/* 바람 깨침: 직업 × 35·45·55·65 × 둘 */
const GWK = { whirl: 'sh', split: 'sh', echo: 'sh', tag: 'el', tchain: 'to', tlift: 'to', sttoss: 'to', tspirit: 'to', spweave: 'sp', sptwin: 'sp', wvedge: 'wv', wvbolt: 'wv', wvwhirl: 'wv' };
const GWKC = { sh: '#ffcf7a', el: '#ffe066', to: '#9fe4ff', sp: '#b6f0a0', wv: '#c0a0ff' }, GWKN = { sh: '기술 모양', el: '바람 성질', to: '날리기', sp: '바람 정령', wv: '바람 엮기' };
const GWA_E = { n: '벼랑 엮기', k: 'wvedge', d: '바람 엮기가 터진 적이 가장 가까운 섬 끝 쪽으로 세게 밀려나요. 끝이 가까우면 그대로 날아가요.' };
const GWA_T = { n: '날리는 정령', k: 'tspirit', d: '적을 섬 밖으로 날릴 때마다 바람 정령이 곧바로 한 번 치고, 바람이 6 차요.' };
const GWA_W = { n: '엮는 정령', k: 'spweave', d: '바람 엮기가 터지면 정령이 옆 적에게 날아가 같은 엮기를 한 번 더 터뜨려요(50%).' };
const GWA_2 = { n: '쌍둥이 정령', k: 'sptwin', d: '바람 정령이 칠 때마다 0.3초 뒤 한 번 더 쳐요.' };
const GWA = {
  warden: { 35: [{ n: '휘감는 쓸기', k: 'whirl', s: 'sweep', d: '휘둘러 쓸기 자리에 회오리가 2초 남아 둘레 적을 빨아들이며 계속 베어요.' }, { n: '번개 창끝', k: 'tag', s: 'pierce', t: 'S', d: '꿰뚫기가 번개 성질이 돼요. 맞은 적에게서 번개가 옆 적으로 튀고, 번개 엮기가 새로 열려요.' }],
    45: [{ n: '두 번 밀치기', k: 'echo', s: 'bash', d: '방패 밀치기가 0.45초 뒤 한 번 더 나가요(45%).' }, GWA_E],
    55: [{ n: '세 갈래 벼락 창', k: 'split', s: 'thspear', d: '벼락 창이 세 갈래로 날아가요(곁 두 갈래는 45%).' }, GWA_T],
    65: [{ n: '솟는 장벽', k: 'tag', s: 'rampart', t: 'U', d: '바람 장벽이 띄우기 성질이 돼요. 벽에 닿은 적이 하늘로 떠서 살짝만 밀어도 멀리 날아가요.' }, GWA_W] },
  windcaller: { 35: [{ n: '번개 돌풍', k: 'tag', s: 'gust', t: 'S', d: '돌풍이 번개 성질이 돼요. 맞은 적에게서 번개가 옆 적으로 튀고, 번개 엮기가 새로 열려요.' }, { n: '되감는 회오리', k: 'echo', s: 'twister', d: '회오리가 0.45초 뒤 하나 더 일어나요(45%).' }],
    45: [{ n: '세 갈래 회오리', k: 'split', s: 'twister', d: '회오리가 세 갈래로 퍼져 나가요(곁 두 갈래는 45%).' }, GWA_E],
    55: [{ n: '구름 자리 회오리', k: 'whirl', s: 'cloudstep', d: '구름 타기로 내려앉은 곳 둘레에 회오리가 2초 남아 적을 빨아들여요.' }, GWA_2],
    65: [{ n: '솟구치는 구슬', k: 'tag', s: 'orbs', t: 'U', d: '번개 구슬이 띄우기 성질이 돼요. 구슬에 닿은 적이 하늘로 떠올라요.' }, GWA_W] },
  drifter: { 35: [{ n: '칼바람 자국', k: 'whirl', s: 'dashcut', d: '바람 가르기를 쓰면 가까운 적 무리에 회오리가 2초 남아 적을 빨아들이며 베어요.' }, { n: '띄워 베기', k: 'tag', s: 'slash3', t: 'U', d: '연속 베기가 띄우기 성질이 돼요. 벤 적이 잠깐 떠올라 살짝만 밀어도 멀리 날아가요.' }],
    45: [{ n: '세 갈래 올려 베기', k: 'split', s: 'upcut', d: '올려 베기가 세 쪽을 함께 베어 올려요(곁 두 쪽은 45%).' }, GWA_E],
    55: [{ n: '두 번 돌기', k: 'echo', s: 'whirl', d: '칼바람 돌기가 0.45초 뒤 한 번 더 돌아요(45%).' }, GWA_T],
    65: [{ n: '번개 걷어차기', k: 'tag', s: 'kick', t: 'S', d: '벼랑 차기가 번개 성질이 돼요. 걷어찬 적에게서 번개가 옆 적으로 튀어요.' }, GWA_2] },
  trapper: { 35: [{ n: '회오리 덫', k: 'whirl', s: 'trap', d: '덫을 놓으면 가까운 적 무리에 회오리가 2초 일어 적을 빨아들여요.' }, { n: '띄우는 화살', k: 'tag', s: 'pshot', t: 'U', d: '꿰뚫는 화살이 띄우기 성질이 돼요. 맞은 적이 잠깐 떠올라 살짝만 밀어도 멀리 날아가요.' }],
    45: [{ n: '되튕김 판', k: 'echo', s: 'spring', d: '튕김 덫이 0.45초 뒤 한 번 더 튕겨 적을 다시 띄워요(45%).' }, GWA_E],
    55: [{ n: '세 갈래 갈고리', k: 'split', s: 'hook', d: '갈고리 화살이 세 갈래로 날아가 세 적을 함께 끌어와요(곁 두 발은 45%).' }, GWA_W],
    65: [{ n: '번개 구르기', k: 'tag', s: 'roll', t: 'S', d: '물러나 쏘기가 번개 성질이 돼요. 화살 맞은 적에게서 번개가 옆 적으로 튀어요.' }, GWA_2] },
  ringer: { 35: [{ n: '회오리 종', k: 'whirl', s: 'toll', d: '큰 종을 내리친 자리에 회오리가 2초 남아 적을 빨아들이며 울려요.' }, { n: '번개 파동', k: 'tag', s: 'wave', t: 'S', d: '울림 파동이 번개 성질이 돼요. 맞은 적에게서 번개가 옆 적으로 튀고, 번개 엮기가 새로 열려요.' }],
    45: [{ n: '겹치는 종소리', k: 'echo', s: 'toll', d: '큰 종 내리치기가 0.45초 뒤 한 번 더 울려요(45%).' }, GWA_E],
    55: [{ n: '세 갈래 당김 종', k: 'split', s: 'pullbell', d: '당김 종이 세 곳에서 함께 울려 적을 세 무리로 빨아들여요(곁 둘은 45%).' }, GWA_T],
    65: [{ n: '띄우는 메아리', k: 'tag', s: 'echo', t: 'U', d: '메아리 분신의 울림이 띄우기 성질이 돼요. 울림에 맞은 적이 떠올라요.' }, GWA_W] } };
/* 엮기 숙련 단계 이름 · 날리기 숙련 칭호 */
const GWWT = [[20, '하늘 엮음'], [15, '바람결 솜씨'], [10, '능숙한 엮기'], [5, '익은 엮기'], [1, '서툰 엮기']];
const gwWvT = lv => GWWT.find(r => lv >= r[0])[1];
const GWWS = { 10: '둘째 적에게도 터져요(50%)', 15: '터진 자리 둘레 적을 밀어내고 바람 5', 20: '터진 자리에 작은 소용돌이가 남아요' };
const GWTM = [[0, '바람 견습'], [1, '섬 끝 밀이'], [5, '구름 뱃사공'], [15, '하늘 뱃사공'], [40, '바람 길잡이'], [100, '첫바람']];
function gwTmRank(m) { const km = (m || 0) / 1000; let i = 0; while (i + 1 < GWTM.length && km >= GWTM[i + 1][0]) i++; const ex = i === GWTM.length - 1 ? Math.floor((km - 100) / 100) : 0; return { i, ex, n: ex > 0 ? `${GWTM[i][1]} ★${ex}` : GWTM[i][1], next: i + 1 < GWTM.length ? GWTM[i + 1][0] : 100 * (ex + 2), km }; }
const gwTmBonus = m => { const r = gwTmRank(m); return r.i * 2 + Math.round(10 * (1 - Math.pow(.9, r.ex))); }; /* 칭호마다 날리기 거리 +2%, 첫바람 뒤 100km마다 조금씩(+10%까지) */
/* ---------- 저장 · 별 수 ---------- */
const gwF = P => { const F = P.flags.gw || (P.flags.gw = {}); if (!F.st) F.st = {}; if (!F.aw) F.aw = {}; if (F.stx == null) F.stx = 0; if (F.tm == null) F.tm = Math.round((P.flags.tossN || 0) * 45); /* 옛 저장: 날린 수로 어림 */ return F; };
function gwStars(P) { const F = gwF(P); return Math.max(0, P.lv - GW_LV + 1) + Math.floor(F.stx / GW_XP) + Math.floor((P.flags.twMax || 0) / 10); }
const gwCost = id => id === 'c' ? 1 : +id[1] === 2 || +id[1] === 5 ? 3 : 1;
const gwMax = id => id === 'c' ? 1e9 : +id[1] === 2 || +id[1] === 5 ? 1 : 3;
function gwSpent(P) { const F = gwF(P); let n = 0; for (const id in F.st) n += F.st[id] * gwCost(id); return n; }
const gwLeft = P => gwStars(P) - gwSpent(P);
/* 별 칸 이름·효과 */
function gwNode(P, id) { if (id === 'c') return { n: '하늘 끝 별', big: 2, c: '#ffffff' }; const T = id[0], i = +id[1], B = GWB[T];
  if (i === 2) return Object.assign({ big: 1, c: B.c, T }, GWMID[T]);
  if (i === 5) { const E = GWEND[T], sid = GWES[P.cls][T], s = skillOf(P.cls, sid); return { n: E.n, big: 1, c: B.c, T, k: E.k, s: sid, t: E.t, d: gwEndD(E, s ? s.name : sid) }; }
  const [k, v] = B.sm[i < 2 ? i : i - 1]; return { n: afxText(k, v, P.cls), k, v, c: B.c, T }; }
function gwEndD(E, sn) { return E.k === 'split' ? `「${sn}」 기술이 세 갈래로 나가요(곁 두 갈래는 45%).` : E.k === 'whirl' ? `「${sn}」 기술을 쓰면 가까운 적 무리에 회오리가 2초 남아 적을 빨아들여요.` : E.k === 'echo' ? `「${sn}」 기술이 0.45초 뒤 한 번 더 나가요(45%).` : E.t === 'U' ? `「${sn}」 기술이 띄우기 성질이 돼요. 맞은 적이 잠깐 떠올라요.` : `「${sn}」 기술이 번개 성질이 돼요. 맞은 적에게서 번개가 옆 적으로 튀어요.`; }
const gwCtr = n => ({ d: Math.round(100 * (1 - Math.pow(.95, n))) / 10, hp: Math.round(200 * (1 - Math.pow(.95, n))) }); /* 하늘 끝 별: 피해 +10%·생명력 +200까지 다가감 */
function gwCan(P, id) { const F = gwF(P), r = F.st[id] || 0; if (r >= gwMax(id)) return '다 찍었어요'; if (gwLeft(P) < gwCost(id)) return P.lv < GW_LV ? `${lvT(GW_LV)}부터 별이 생겨요` : '별이 모자라요';
  if (id !== 'c' && +id[1] > 0 && !(F.st[id[0] + (+id[1] - 1)] > 0)) return '앞 별을 먼저 찍어요'; return ''; }
/* ---------- 지금 켜진 효과 모음 ---------- */
const GW = { A: null, g: null, cd: {}, ask: 0, lastL: 0, wv: 0 };
function gwFx(P) { const A = { whirl: {}, split: {}, echo: {}, tag: {} }, F = gwF(P), add = o => { if (!o) return; if (o.k === 'whirl' || o.k === 'split' || o.k === 'echo') A[o.k][o.s] = 1; else if (o.k === 'tag') A.tag[o.s] = o.t; else A[o.k] = 1; };
  for (const T of GWT) { if (F.st[T + 2]) add(GWMID[T]); if (F.st[T + 5]) { const E = GWEND[T]; add({ k: E.k, s: GWES[P.cls][T], t: E.t }); } }
  const L = GWA[P.cls] || {}; for (const lv of GW_AWL) { const i = F.aw[lv]; if (i != null && P.lv >= lv && L[lv] && L[lv][i]) add(L[lv][i]); }
  return A; }
/* 수치: 스킬트리 수치에 덧붙임(장비 비교 복사본에도 같이 붙음) */
{ const f = treeMods; treeMods = function (P, m) { f.apply(this, arguments); if (!P || !P.flags) return; const F = gwF(P), add = (k, v) => { m[k] = (m[k] || 0) + v; };
  for (const T of GWT) for (const i of [0, 1, 3, 4]) { const r = F.st[T + i] || 0; if (r) { const [k, v] = GWB[T].sm[i < 2 ? i : i - 1]; add(k, Math.round(v * r * 10) / 10); } }
  if (F.st.c) add('hp', gwCtr(F.st.c).hp); const tb = gwTmBonus(F.tm); if (tb) add('tdist', tb); }; }
{ const f = calc; calc = function (P) { const r = f.apply(this, arguments); try { const F = P && P.flags && P.flags.gw; if (F && F.st && F.st.c) P.dmgp = (100 + P.dmgp) * (1 + gwCtr(F.st.c).d / 100) - 100;
  if (G && P === G.P) { GW.A = gwFx(P); const W0 = GW.wvt0 || (GW.wvt0 = Object.assign({}, WVT)); for (const k in W0) WVT[k] = W0[k]; for (const id in GW.A.tag) WVT[id] = GW.A.tag[id]; } } catch (e) { console.warn(e); } return r; }; }
const gwOn = (k, id) => GW.A && (id == null ? GW.A[k] : GW.A[k] && GW.A[k][id]);
const gwCd = (k, s) => { if ((GW.cd[k] || -9) > G.t) return 0; GW.cd[k] = G.t + s; return 1; };
/* ---------- 효과 몸통 ---------- */
function gwWhirl(x0, y0, dur, r, k, sk) { const P = G.P; let n = 0; G.fx.push({ k: 'ring', x: x0, y: y0, r, t: 0, life: .5, c: '#c8f0ff' });
  f2Loop(dur, t => { for (const q of G.mobs) { if (q.dead || q.fl || q.D.big || q.D.boss) continue; const d = hyp(q.x - x0, q.y - y0); if (d > r || d < .35) continue; q.kx += (x0 - q.x) / d * 1.1; q.ky += (y0 - q.y) / d * 1.1; }
    if (n % 3 === 0) G.fx.push({ k: 'gust', x: x0, y: y0, dx: 0, dy: 0, r: r * .85, t: 0, life: .4 }); if (n++ % 5 === 4) { if (k) for (const q of G.mobs) { if (q.dead || q.fl || hyp(q.x - x0, q.y - y0) > r) continue; const [d, cr] = rollDmg(P, q, k); hitMob(q, d, cr, { sk, tick: 1, gw: 1 }); } } }); }
function gwSkM(P, s) { const lv = skLv(P, s) || 1; return (s.m || .6) * (1 + (s.ml || .05) * (lv - 1)); }
function gwAfter(i, id, s) { const P = G.P; if (!s || P.dead) return;
  if (gwOn('whirl', id) && gwCd('w' + id, 2)) { const t = nearestMob(P.x, P.y, 7), [fx, fy] = facingW(P), cx = t ? t.x : P.x + fx * 2.4, cy = t ? t.y : P.y + fy * 2.4; later(.25, () => gwWhirl(cx, cy, 2, 2.4, gwSkM(P, s) * .07, s)); }
  if (gwOn('split', id) && gwCd('s' + id, 3)) { const [fx, fy] = facingW(P); for (const r of [-.45, .45]) later(.08, () => { if (P.dead || P.slots[i] !== id) return; const c = Math.cos(r), sn = Math.sin(r), A = P.aim, L0 = P.aimLock; P.aim = [fx * c - fy * sn, fx * sn + fy * c]; P.aimLock = 1; try { castSkill(i, 2); } finally { P.aim = A; P.aimLock = L0; } }); }
  if (gwOn('echo', id) && gwCd('e' + id, 3)) later(.45, () => { if (P.dead || P.slots[i] !== id) return; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1.2, t: 0, life: .35, c: '#ffcf7a' }); castSkill(i, 1); }); }
{ const f = castSkill; castSkill = function (i, echo) { const P = G && G.P, id = P && P.slots[i], cd0 = id ? P.cds[id] || 0 : 0; const r = f.apply(this, arguments);
  try { if (!echo && id && id !== 'ult' && (P.cds[id] || 0) > cd0) gwAfter(i, id, skFind(P, id)); } catch (e) { console.warn(e); } return r; }; }
/* 성질이 바뀐 기술: 맞을 때 띄우기·번개 튐 */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { const h0 = GW.rec && m ? Math.max(0, m.hp) : 0; const r = f.apply(this, arguments); try { if (GW.rec && m) { const sk = o && o.sk || SKNOW, k = (sk ? sk.id : 'basic') + (o && o.gw ? '+' : ''); GW.rec[k] = (GW.rec[k] || 0) + Math.min(Math.max(0, h0 - Math.max(0, m.hp)), (dmg || 0) * 4); } const sk = o && o.sk || SKNOW, T = sk && GW.A && GW.A.tag[sk.id];
  if (T && !(o && (o.tick || o.gw)) && m && (m.gwT || 0) < G.t) { m.gwT = G.t + .35;
    if (T === 'U') { if (!m.dead && !m.D.boss) { liftMob(m, .6); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#ffffff' }); } }
    else if (T === 'S') { const q = nearestMob(m.x, m.y, 3.2, new Set([m])); if (q) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .3 }); hitMob(q, Math.max(1, Math.round(dmg * .25)), false, { sk: { id: 'gw_zap', br: 0 }, tick: 1, gw: 1, zap: 1 }); } } } } catch (e) { console.warn(e); } return r; }; }
/* 날리기: 되밀이·높바람·날리는 정령 + 날리기 숙련 */
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments); try { const P = G.P, F = gwF(P), d = m.tossD || 0, T = m.toss || {}, l = hyp(T.vx || 0, T.vy || 0) || 1, ux = (T.vx || 0) / l, uy = (T.vy || 0) / l;
    if (d) { const r0 = gwTmRank(F.tm); F.tm += d; const r1 = gwTmRank(F.tm); if (r1.n !== r0.n) { calc(P); G.cut = { s: `날리기 숙련: ${r1.n}`, c: '#9fe4ff', t: 0 }; say(`날린 거리 ${Math.floor(r1.km)}km · 칭호 「${r1.n}」 · 날리기 거리 +${gwTmBonus(F.tm)}%`, '#9fe4ff'); } }
    if (gwOn('tchain') && !m.gwCh) { let n = 0; for (const q of G.mobs) { if (q === m || q.dead || q.fl || q.D.boss || hyp(q.x - m.x, q.y - m.y) > 2.2) continue; q.gwCh = 1; G.fx.push({ k: 'slash', x: q.x, y: q.y, dx: ux, dy: uy, len: 1.2, t: 0, life: .22, s: 0, c: '#9fe4ff' }); TOSS_FIN = 1; try { knock(q, ux, uy, 9); } finally { TOSS_FIN = 0; } if (++n >= 2) break; } }
    if (gwOn('tlift')) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.6, t: 0, life: .45, c: '#9ff0c0' }); for (const q of G.mobs) if (q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 2.6) liftMob(q, 1); }
    if (gwOn('tspirit') && spOn(P)) { SP.cd = Math.min(SP.cd, .05); P.wind = Math.min(P.mwind, P.wind + 6); } } catch (e) { console.warn(e); } return r; }; }
{ const f = tbDist; tbDist = function (m) { const r = f.apply(this, arguments); return gwOn('sttoss') && (m.stun > 0 || m.slow > 0) ? r * 1.5 : r; }; }
{ const f = tbRange; tbRange = function (m) { const r = f.apply(this, arguments); return gwOn('sttoss') && (m.stun > 0 || m.slow > 0) ? r * 1.3 : r; }; }
/* 엮기: 숙련 10·15·20 모양 + 큰 별·깨침 */
{ const f = wvFx; wvFx = function (k, m, base, mul) { const r = f.apply(this, arguments); if (GW.wv) return r; GW.wv = 1; try { const P = G.P, lv = wvLv(k);
    if (lv >= 10) { const q = nearestMob(m.x, m.y, 3, new Set([m])); if (q && !q.fl) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .22, c: WVC[k].c }); f(k, q, base * .5, mul); } }
    if (lv >= 15) { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.4, t: 0, life: .4, c: WVC[k].c }); for (const q of G.mobs) { if (q === m || q.dead || q.fl || q.D.boss || hyp(q.x - m.x, q.y - m.y) > 2.4) continue; knock(q, q.x - m.x, q.y - m.y, 2.5); } P.wind = Math.min(P.mwind, P.wind + 5); }
    if ((lv >= 20 || gwOn('wvwhirl')) && gwCd('wvw', .8)) gwWhirl(m.x, m.y, 1.5, 2, 0, null);
    if (gwOn('wvbolt')) { let n = 0; for (const q of G.mobs) { if (q === m || q.dead || q.fl || hyp(q.x - m.x, q.y - m.y) > 3.2) continue; G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .25 }); hitMob(q, Math.max(1, Math.round(base * .25)), false, { sk: { id: 'gw_zap', br: 0 }, tick: 1, gw: 1, zap: 1 }); if (++n >= 2) break; } }
    if (gwOn('wvedge') && !m.dead && !m.fl && !m.D.boss && gwCd('wve', .6)) { TOSS_FIN = 1; try { f2Edge(m, 7); } finally { TOSS_FIN = 0; } }
    if (gwOn('spweave') && spOn(P) && gwCd('spw', 2)) later(.3, () => { const q = nearestMob(m.x, m.y, 4.5, new Set([m])); if (!q || q.fl) return; G.fx.push({ k: 'zap', x: SP.x, y: SP.y, x2: q.x, y2: q.y, t: 0, life: .3, c: '#b6f0a0' }); SP.x = q.x; SP.y = q.y; GW.wv = 1; try { f(k, q, base * .5, mul); } finally { GW.wv = 0; } });
  } catch (e) { console.warn(e); } finally { GW.wv = 0; } return r; }; }
/* 쌍둥이 정령: 친 뒤 0.3초에 한 번 더 */
{ const f = spTick; spTick = function (dt) { const a0 = SP.fx, r = f.apply(this, arguments); try { if (gwOn('sptwin') && SP.fx >= .299 && a0 < .29) { if (!SP.gw2) { SP.gw2 = 1; SP.cd = Math.min(SP.cd, .3); } else SP.gw2 = 0; } } catch (e) { } return r; }; }
/* ---------- 경험치: 66레벨 뒤 별 경험치 · 깨침 알림 ---------- */
{ const f = gainXp; gainXp = function (n) { const P = G && G.P; if (!P) return f.apply(this, arguments); const l0 = P.lv, x0 = P.xp, s0 = gwStars(P); const r = f.apply(this, arguments);
  try { const F = gwF(P); if (l0 >= 66) { let d = P.lv === l0 ? P.xp - x0 : xpNeed(l0) - x0 + P.xp; for (let L = l0 + 1; L < P.lv; L++) d += xpNeed(L); F.stx += Math.max(0, d); }
    const s1 = gwStars(P); if (s1 > s0 && P.lv >= GW_LV) { G.txt.push({ x: P.x, y: P.y, z: 3.4, t: 0, s: `✦ 별 +${s1 - s0}`, c: '#fff3a0', big: 1, pop: 1 }); if (!F.tip) { F.tip = 1; say('✦ 하늘 별자리가 열렸어요! 별을 찍어 보세요 (기술 창 · N)', '#fff3a0'); } }
    for (const L of GW_AWL) if (l0 < L && P.lv >= L && GWA[P.cls]) { cutIn({ who: 'hero', title: '바람 깨침', sub: `${lvT(L)} · 기술 하나가 새 모양을 얻어요`, c0: 1, col: '#9fe4ff', dur: 1.3, freeze: .35 }); GW.ask = 0; sfx('lvl'); } } catch (e) { console.warn(e); } return r; }; }
const gwPend = P => GWA[P.cls] ? GW_AWL.find(L => P.lv >= L && gwF(P).aw[L] == null) : null;
/* 프레임마다(hud): 처음 켤 때 옛 저장 채우기, 깨침 카드 띄우기 */
function gwTick() { const P = G.P; if (!GW.key) { GW.key = 1; PKEY.KeyN = 'star'; } if (GW.g !== G) { GW.g = G; gwF(P); calc(P); GW.ask = G.t + 2.5; }
  const L = gwPend(P); if (!L || PANEL || G.ci || P.dead || G.t < GW.ask) return; if (G.t - (G.fightT || -99) < 2.5 && G.mobs.some(m => !m.dead && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 7)) return;
  GW.ask = G.t + 300; openPanel('awk'); }
/* HUD: 안 쓴 별이 있으면 작게 */
{ const f = hudStat; hudStat = function (cw, ch, s, touch) { const r = f.apply(this, arguments); try { if (G && G.P) { gwTick(); const P = G.P, n = gwLeft(P), L = gwPend(P); if ((n > 0 || L) && !(PANEL && !touch)) {
    const t = L ? `바람 깨침 · ${lvT(L)}` : `✦ 별 ${n}`; x.save(); x.font = `800 ${9.5 * s}px system-ui`; const tw = x.measureText(t).width + 12 * s; let bx, by;
    if (touch) { const R = 35 * s, X = 10 + SAFE_L(), cy = 10 + R * .75, Y = cy + R + 14 * s; bx = X + R * 4.4 - tw; by = Y + 9 * s; }
    else { const g = pcGeo(cw, ch, s), X = g.L + 16 * s; bx = X; by = g.top - 11 * s - 12 * s; }
    x.fillStyle = 'rgba(30,22,10,.82)'; rr(bx, by, tw, 15 * s, 7.5 * s); x.fill(); x.strokeStyle = L ? '#9fe4ff' : '#fff3a0'; x.lineWidth = 1; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = L ? '#bfefff' : '#fff3a0'; x.fillText(t, bx + tw / 2, by + 11 * s); x.restore(); } } } catch (e) { console.warn(e); } return r; }; }
/* 여정에 다음 목표 */
JR_UN.push([35, '✦', '바람 깨침 — 기술 하나가 새 모양'], [45, '✦', '바람 깨침 둘째'], [55, '✦', '바람 깨침 셋째'], [60, '✦', '하늘 별자리 — 레벨마다 별 하나'], [65, '✦', '바람 깨침 넷째']); JR_UN.sort((a, b) => a[0] - b[0]);
{ const f = jrHtml; jrHtml = function () { const h = f.apply(this, arguments); try { const P = G.P, k = '<div style="margin-top:8px"><button class="sk-b p" data-a="x">'; if (P.lv < GW_LV || h.indexOf(k) < 0 || PCV.sel != null) return h;
  const n = gwLeft(P), F = gwF(P); return h.replace(k, `<p class="gw-jr">✦ ${n > 0 ? `남은 별 <b>${n}</b>` : gwNextS(P)} · 별 ${gwSpent(P)}개 찍음 · ${gwTmRank(F.tm).n} <button class="sk-b" data-gw="star">✦ 별자리</button></p>` + k); } catch (e) { return h; } }; }
function gwNextS(P) { const F = gwF(P); if (P.lv < 66) return `다음 별: ${lvT(P.lv + 1)}`; const a = F.stx % GW_XP; return `다음 별까지 경험치 ${(GW_XP - a).toLocaleString()}`; }
/* ---------- 창 ---------- */
const GW_CSS = '.sk-pn .gw-bx{max-width:980px}.gw-two{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:12px;align-items:start}'
  + '.gw-map{position:relative;border-radius:14px;background:radial-gradient(circle at 50% 50%,#3d6d8e 0%,#24485f 55%,#1a3346 100%);box-shadow:inset 0 0 0 2px rgba(255,236,190,.18)}.gw-map svg{display:block;width:100%;height:auto;max-height:560px}'
  + '.gw-map svg text{font-family:inherit;font-weight:800;paint-order:stroke;stroke:#10202c;stroke-width:3px}.gw-map [data-gw]{cursor:pointer}'
  + '.sk-pn .gw-card{background:rgba(255,240,210,.07);border:1px solid rgba(255,220,150,.22);border-radius:10px;padding:7px 10px;margin:0 0 7px;font-size:13px;line-height:1.45;color:#ead9bb}'
  + '.sk-pn .gw-card b.n{font-size:15px}.sk-pn .gw-goal{border-color:#ffd166;background:rgba(255,209,102,.12)}.sk-pn .gw-goal .h{color:#ffd166;font-weight:800;font-size:12px;letter-spacing:.04em}'
  + '.sk-pn .gw-tg{display:inline-block;padding:0 7px;border-radius:8px;font-size:11px;font-weight:800;color:#1b1510;margin-right:4px}.sk-pn .gw-sm{font-size:11.5px;color:#c8b493}'
  + '.gw-aw{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.sk-pn .gw-aw button{padding:4px 5px;font-size:11.5px;line-height:1.25;min-height:40px;margin:0;width:100%}'
  + '.gw-ch{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sk-pn .gw-c{position:relative;padding:10px 12px;border-radius:12px;border:2px solid rgba(255,220,150,.3);background:rgba(255,240,210,.07);color:#ead9bb;font-size:14px;line-height:1.5;display:flex;flex-direction:column;gap:6px}'
  + '.sk-pn .gw-c.on{border-color:#ffd166;background:rgba(255,209,102,.14)}.sk-pn .gw-c b.n{font-size:19px;color:#fff3d0}.gw-c .sk{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#c8b493}.gw-c .sk canvas{width:40px;height:40px;border-radius:8px}.sk-pn .gw-c button{margin:auto 0 0;width:100%}'
  + '.sk-pn .gw-jr{margin:6px 0;color:#fff3a0}.sk-pn .gw-jr button{padding:2px 10px;margin-left:6px}'
  + '@media (max-height:560px){.sk-pn .gw-bx{padding-top:6px}.gw-two{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:8px}.gw-map svg{max-height:calc(100vh - 96px)}.sk-pn .gw-card{font-size:11.5px;padding:4px 8px;margin-bottom:4px;line-height:1.35}.sk-pn .gw-card b.n{font-size:13px}'
  + '.sk-pn .gw-aw button{min-height:30px;font-size:10.5px;padding:2px 3px}.sk-pn .gw-c{font-size:12px;padding:6px 9px;gap:3px;line-height:1.4}.sk-pn .gw-c b.n{font-size:15px}.gw-c .sk canvas{width:30px;height:30px}.gw-ch{gap:8px}.sk-pn .gw-bx h3{margin-bottom:4px}.sk-pn .gw-sm{font-size:10.5px}}';
let GWSEL = null;
const gwAng = i => (-90 + i * 72) * Math.PI / 180, GWR = [46, 72, 102, 130, 156, 186];
function gwMap(P) { const F = gwF(P), left = gwLeft(P); let ln = '', nd = '', lb = '';
  GWT.forEach((T, bi) => { const a = gwAng(bi), ca = Math.cos(a), sa = Math.sin(a), c = GWB[T].c; let px = 0, py = 0, pOn = 1;
    GWR.forEach((R, i) => { const id = T + i, x2 = Math.round(ca * R), y2 = Math.round(sa * R), rk = F.st[id] || 0, big = i === 2 || i === 5, rad = big ? 19 : 14, can = !gwCan(P, id), on = rk > 0;
      ln += `<line x1="${px}" y1="${py}" x2="${x2}" y2="${y2}" stroke="${on && pOn ? c : 'rgba(255,255,255,.22)'}" stroke-width="${on && pOn ? 4 : 2}"${on && pOn ? '' : ' stroke-dasharray="3 5"'}/>`;
      const fill = on ? (big || rk >= 3 ? c : `color-mix(in srgb,${c} ${35 + rk * 20}%,#1a3346)`) : '#1c3242', sel = GWSEL === id;
      nd += `<g data-gw="n:${id}"><circle cx="${x2}" cy="${y2}" r="${rad + 8}" fill="transparent"/>${sel ? `<circle cx="${x2}" cy="${y2}" r="${rad + 6}" fill="none" stroke="#fff" stroke-width="3"/>` : ''}<circle cx="${x2}" cy="${y2}" r="${rad}" fill="${fill}" stroke="${can && !on ? '#ffffff' : c}" stroke-width="${can && left > 0 ? 3 : 2}"${can && !on ? ' stroke-dasharray="4 3"' : ''}/>`
        + `<text x="${x2}" y="${y2 + (big ? 7 : 5)}" text-anchor="middle" font-size="${big ? 19 : 16}" fill="${on ? '#14202a' : c}" style="stroke:none">${big ? '★' : on ? rk : ''}</text></g>`;
      px = x2; py = y2; pOn = on; });
    const R2 = 214, lx = Math.round(ca * R2), ly = Math.round(sa * R2) + 5; lb += `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="17" fill="${c}">${WVN[T]}</text>`; });
  const cr = F.st.c || 0, sel = GWSEL === 'c';
  nd += `<g data-gw="n:c"><circle r="30" fill="transparent"/>${sel ? '<circle r="28" fill="none" stroke="#fff" stroke-width="3"/>' : ''}<circle r="23" fill="${cr ? '#fff6d8' : '#1c3242'}" stroke="#fff3a0" stroke-width="3"/><text y="${cr ? 1 : 7}" text-anchor="middle" font-size="${cr ? 15 : 20}" fill="${cr ? '#8a5a10' : '#fff3a0'}" style="stroke:none">✦</text>${cr ? `<text y="16" text-anchor="middle" font-size="11" fill="#8a5a10" style="stroke:none">${cr}</text>` : ''}</g>`;
  let st = ''; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 60 + (i * 37) % 170; st += `<circle cx="${Math.round(Math.cos(a) * r)}" cy="${Math.round(Math.sin(a) * r)}" r="${1 + i % 2}" fill="rgba(255,255,255,.35)"/>`; }
  return `<div class="gw-map"><svg viewBox="-240 -232 480 464">${st}${ln}${nd}${lb}</svg></div>`; }
function gwNodeCard(P, id) { const F = gwF(P), N = gwNode(P, id), rk = F.st[id] || 0, why = gwCan(P, id), cost = gwCost(id); let fx = '';
  if (id === 'c') { const a = gwCtr(rk), b = gwCtr(rk + 1); fx = `피해 +${a.d}% · 생명력 +${a.hp} → 다음: 피해 +${b.d}% · 생명력 +${b.hp}<div class="gw-sm">끝없이 찍을 수 있어요. 갈수록 조금씩 오르고 피해 +10%에 다가가요.</div>`; }
  else if (N.k && N.d) { const cat = GWK[N.k]; fx = `<span class="gw-tg" style="background:${GWKC[cat]}">${GWKN[cat]}</span>${esc(N.d)}`; }
  else { const a = v => afxText(N.k, Math.round(N.v * v * 10) / 10, P.cls); fx = rk ? `지금 <b>${a(rk)}</b>${rk < 3 ? ` → 다음 ${a(rk + 1)}` : ''}` : `찍으면 <b>${a(1)}</b> · 3단계까지 ${a(3)}`; }
  const rkT = id === 'c' ? `${rk}단계` : `${rk}/${gwMax(id)}`, bt = `<button class="sk-b${why ? '' : ' p'}" data-gw="buy" ${why ? 'disabled' : ''}>${why ? why : `별 ${cost}개로 찍기`}</button>` + (gwSpent(P) ? ` <button class="sk-b" data-gw="reset">${GW.conf === 'st' ? '정말 다시 놓을까요?' : `별 다시 놓기 ${respecCost(P)}G`}</button>` : '');
  return `<div class="gw-card"><b class="n" style="color:${N.c}">${N.big ? '★ ' : ''}${esc(N.n)}</b> <span class="gw-sm">${id === 'c' ? '가운데' : GWB[id[0]].n} · ${rkT}</span><div>${fx}</div><div style="margin-top:4px">${bt}</div></div>`; }
function gwGoal(P) { const n = gwLeft(P), F = gwF(P), L = gwPend(P); let h;
  if (L) h = `${lvT(L)} 바람 깨침을 아직 안 골랐어요 <button class="sk-b p" data-gw="awk">고르러 가기</button>`;
  else if (P.lv < GW_LV) h = `${lvT(GW_LV)}부터 레벨마다 별 하나 · 지금 ${lvT(P.lv)}`;
  else if (n > 0) { const nx = gwSuggest(P); h = `남은 별 <b style="color:#fff3a0">${n}</b>개${nx ? ` · 다음 추천: <b>${esc(gwNode(P, nx).n)}</b>` : ''}`; }
  else h = `${gwNextS(P)} · 바람탑 10층마다 별 하나(지금 ${P.flags.twMax || 0}층)`;
  return `<div class="gw-card gw-goal"><div class="h">다음 목표</div>${h}</div>`; }
function gwSuggest(P) { const F = gwF(P); let best = null, bs = -1; for (const T of GWT) for (let i = 0; i < 6; i++) { const id = T + i; if (gwCan(P, id)) continue; const sc = (i === 2 || i === 5 ? 50 : 0) + 10 - i + (F.st[T + 0] ? 5 : 0); if (sc > bs) { bs = sc; best = id; } } return best || (gwCan(P, 'c') ? null : 'c'); }
function gwAwRow(P) { const F = gwF(P), A = GWA[P.cls]; return `<div class="gw-aw">` + GW_AWL.map(L => { const i = F.aw[L], o = i != null && A[L][i], ok = P.lv >= L;
  return `<button class="sk-b${o ? ' p' : ok ? ' g' : ''}" data-gw="awk:${L}"${ok ? '' : ' disabled'}>${lvT(L)}<br>${o ? esc(o.n) : ok ? '고르기!' : '🔒'}</button>`; }).join('') + '</div>'; }
function gwHtml(X) { const P = G.P, sel = GWSEL || (GWSEL = gwSuggest(P) || 'P0'), tot = gwStars(P), F = gwF(P), tm = gwTmRank(F.tm);
  return `<div class="sk-bx sk-fit gw-bx">${X}<h3>✦ 하늘 별자리 <small style="font-size:12px;color:#8a7458">남은 별 <b style="color:#fff3a0">${gwLeft(P)}</b> · 모은 별 ${tot}</small></h3><div class="gw-two"><div>${gwMap(P)}</div><div>`
    + gwGoal(P) + gwNodeCard(P, sel) + `<div class="gw-card"><b>바람 깨침</b> <span class="gw-sm">35·45·55·65레벨에 하나씩 · 기술 모양이 바뀌어요</span>${gwAwRow(P)}</div>`
    + `<div class="gw-card gw-sm">날리기 숙련 <b style="color:#9fe4ff">${tm.n}</b> · ${tm.km.toFixed(1)}km / ${tm.next}km · 날리기 거리 +${gwTmBonus(F.tm)}%</div></div></div>${TOAST}</div>`; }
function gwAwHtml(X, L0) { const P = G.P, A = GWA[P.cls], F = gwF(P), L = L0 || gwPend(P) || GW.lastL || 35; GW.lastL = L; const ch = A[L], cur = F.aw[L], lk = P.lv < L;
  /* 12/8 디자인 검토: 둘 중 하나 → 두 장 카드(그림 띠·바뀌는 것·대신 못 얻는 것·고르기 단추) + 가운데 '또는' */
  const card = (o, i) => { const cat = GWK[o.k], s = o.s && skillOf(P.cls, o.s), on = cur === i, off = cur != null && !on, oth = ch[1 - i];
    return `<div class="gw-c dzch${on ? ' on' : ''}${off ? ' off' : ''}" style="--k:${GWKC[cat]}"><div class="dzpic">${s ? `<span data-gwsi="${o.s}"></span>` : ''}<span class="gw-tg">${GWKN[cat]}</span>${on ? `<i class="dzok">${esc('고름')}</i>` : ''}</div><b class="n">${esc(o.n)}</b>${s ? `<div class="sk">${esc('바뀌는 기술')} <b>${esc(s.name)}</b></div>` : ''}<div class="dzd">${esc(o.d)}</div>`
      + (oth && !on ? `<div class="dzlose">${esc(`대신 「${oth.n}」는 못 얻어요`)}</div>` : '')
      + (lk ? `<button class="sk-b" disabled>${esc(`${lvT(L)}부터`)}</button>` : on ? '' : `<button class="sk-b p" data-gw="pick:${L}:${i}">${cur == null ? '이걸로 깨치기' : `이걸로 바꾸기 ${respecCost(P)}G`}</button>`) + '</div>'; };
  return `<div class="sk-bx sk-fit gw-bx" style="max-width:860px">${X}<h3>바람 깨침 · ${lvT(L)} <small style="font-size:12px;color:#8a7458">${cur == null ? '둘 중 하나를 골라요 · 나중에 골드로 바꿀 수 있어요' : '바꾸려면 다른 쪽을 고르세요'}</small></h3><div class="gw-ch dzor">${card(ch[0], 0)}<div class="dzorm"><span>${esc('또는')}</span></div>${card(ch[1], 1)}</div>`
    + `<div style="margin-top:8px">${gwAwRow(P)}</div><div style="margin-top:6px;text-align:center"><button class="sk-b" data-gw="star">✦ 하늘 별자리</button> <button class="sk-b" data-a="x">${cur == null ? '나중에 고르기' : '닫기'}</button></div>${TOAST}</div>`; }
function gwAct(a) { const P = G.P, F = gwF(P);
  if (a.startsWith('n:')) { GWSEL = a.slice(2); GW.conf = null; render(); return; }
  if (a === 'buy') { const id = GWSEL; if (!id || gwCan(P, id)) return; F.st[id] = (F.st[id] || 0) + 1; calc(P); sfx('lvl'); const N = gwNode(P, id); if (N.big) G.cut = { s: `★ ${N.n}`, c: N.c, t: 0 }; render(); toast(`✦ ${N.n}`); return; }
  if (a === 'reset') { if (GW.conf !== 'st') { GW.conf = 'st'; render(); return; } GW.conf = null; const c = respecCost(P); if (P.gold < c) { toast('골드가 모자라요'); render(); return; } P.gold -= c; F.st = {}; calc(P); render(); toast('별을 모두 돌려받았어요'); return; }
  if (a === 'star') { GW.conf = null; openPanel('star'); return; }
  if (a === 'awk') { openPanel('awk'); return; }
  if (a.startsWith('awk:')) { GW.lastL = +a.slice(4); openPanel('awk', +a.slice(4)); return; }
  if (a.startsWith('pick:')) { const [, L, i] = a.split(':').map(Number); if (P.lv < L) return; if (F.aw[L] != null) { const c = respecCost(P); if (P.gold < c) { toast('골드가 모자라요'); return; } P.gold -= c; } F.aw[L] = i; calc(P); sfx('lvl');
    const o = GWA[P.cls][L][i]; G.cut = { s: `바람 깨침: ${o.n}`, c: '#9fe4ff', t: 0 }; const nx = gwPend(P); if (nx) { GW.lastL = nx; openPanel('awk', nx); } else { render(); toast(`${o.n}`); } return; } }
{ const f = render; render = function (arg) { const r = f.apply(this, arguments); try {
    if (!document.getElementById('gw-css')) { const st = document.createElement('style'); st.id = 'gw-css'; st.textContent = GW_CSS; document.head.appendChild(st); }
    if (!panel.gwOn) { panel.gwOn = 1; PKEY.KeyN = 'star'; /* 6-ui.js의 const라 맨 위에서 건드리면 TDZ */ panel.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-gw]'); if (!t || !G || !G.P) return; e.stopPropagation(); gwAct(t.dataset.gw); }, true); }
    const X = '<button class="sk-x" data-a="x" aria-label="닫기">✕</button>';
    if (PANEL === 'star' || PANEL === 'awk') { panel.innerHTML = uiFix(PANEL === 'star' ? gwHtml(X) : gwAwHtml(X, typeof arg === 'number' ? arg : 0)); bindPanel(arg);
      panel.querySelectorAll('[data-gwsi]').forEach(el => { const s = skillOf(G.P.cls, el.dataset.gwsi), c = document.createElement('canvas'); c.width = c.height = 84; const g = c.getContext('2d'); g.scale(2, 2); drawSkillIcon(g, s, 0, 0, 42, G.P.cls); el.replaceWith(c); }); }
    else if (PANEL === 'skill' && G && G.P) { const b = panel.querySelector('[data-a="board"]'); if (b && !panel.querySelector('[data-gw="star"]')) { const L = gwPend(G.P), n = gwLeft(G.P); b.insertAdjacentHTML('afterend', uiFix(`<button class="sk-b${L || n > 0 ? ' p' : ''}" data-gw="${L ? 'awk' : 'star'}">${L ? '바람 깨침!' : `✦ 별자리${n > 0 ? ` ${n}` : ''}`}</button>`)); } }
    else if (PANEL === 'menu') { const m = panel.querySelector('.sk-mg'); if (m && !m.querySelector('[data-gw]')) m.insertAdjacentHTML('afterbegin', uiFix('<button class="sk-b" data-gw="star">✦ 하늘 별자리</button>')); }
  } catch (e) { console.warn(e); } return r; }; }

if (DEBUG) window.__gw = { GW, gwStars, gwLeft, gwSpent, gwFx: () => GW.A, wvLv: k => wvLv(k) };

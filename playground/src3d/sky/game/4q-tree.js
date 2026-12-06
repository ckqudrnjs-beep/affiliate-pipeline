// 스킬트리(BK 12/6 '스킬트리 포함 영구적으로 반영되는 것들로 다양한 조합으로 게임 시간을 늘려줘').
// 갈래마다: 스킬A → 칸 2개(갈래 단련·손놀림) → 스킬B → 칸 2개(직업 맛 능력) → 끝판 칸 1개.
// 스킬 점수(P.skp) 하나를 같이 써서, 65레벨이 돼도 다 못 찍는다(스킬 60 + 칸 36 + 끝판 1). 끝판 칸은 세 갈래 중 하나만.
const TFL = { warden: [['crit', 'aspd'], ['ac', 'blk'], ['hp', 'lifek']], drifter: [['crit', 'aspd'], ['move', 'wreg'], ['lifek', 'find']], windcaller: [['wreg', 'windk'], ['crit', 'aspd'], ['res', 'hp']],
  trapper: [['aspd', 'crit'], ['windk', 'res'], ['find', 'move']], ringer: [['hp', 'ac'], ['wreg', 'windk'], ['crit', 'lifek']] };
const TV = { crit: 2, aspd: 4, ac: 4, blk: 3, hp: 12, lifek: 1, move: 3, wreg: 8, windk: 1, res: 4, find: 10 };
const TFN = { crit: '급소', aspd: '속공', ac: '단단함', blk: '막기', hp: '튼튼함', lifek: '흡수', move: '가벼움', wreg: '바람 숨', windk: '바람걷이', res: '버팀', find: '보물눈' };
const TRANK = 3, TCAP_PTS = 24, TCAP_LV = 30, TBRD = 5, TBCD = 5;
const CAPS = { warden: [['burst', '창끝 폭발'], ['surge', '되받아치는 방패'], ['echo', '메아리 함성']], drifter: [['echo', '잔상 베기'], ['surge', '바람걸음 되감기'], ['burst', '그림자 터짐']],
  windcaller: [['echo', '겹바람'], ['burst', '번개 터짐'], ['surge', '구름 숨결']], trapper: [['burst', '폭발 화살'], ['echo', '겹덫'], ['surge', '사냥꾼의 박자']], ringer: [['echo', '두 번 울림'], ['surge', '메아리 되감기'], ['burst', '쇳소리 터짐']] };
const CAPD = { echo: '이 갈래 스킬이 0.35초 뒤 한 번 더 나가요(45% 힘, 바람·다시 쓰기 없음).', burst: '이 갈래 스킬이 치명타를 내면 맞은 적 둘레가 터져요(50% 피해).', surge: '이 갈래 스킬이 적을 맞힐 때마다 바람 +1, 같은 갈래 다른 스킬 다시 쓰기 0.12초 줄어요.' };
function tree(P) { return P.tree || (P.tree = {}); }
function brSkills(P, b) { return SKILLS[P.cls].filter(q => q.br === b); }
// 칸 정보: id 'b1n2' → {b, n, name, desc, max}
function tNode(P, id) { const b = +id[1], n = +id[3], bn = BRANCH[P.cls][b];
  if (n === 0) return { b, n, name: '단련', desc: bn + ' 갈래 스킬 피해 +' + TBRD + '%', max: TRANK };
  if (n === 1) return { b, n, name: '손놀림', desc: bn + ' 갈래 스킬 다시 쓰기 -' + TBCD + '%', max: TRANK };
  const k = TFL[P.cls][b][n - 2]; return { b, n, k, name: TFN[k], desc: afxText(k, TV[k], P.cls), max: TRANK }; }
function capOf(P, b) { const T = P.tree; return T && T.cap === b ? CAPS[P.cls][b][0] : null; }
function brPts(P, b) { let n = 0; for (const s of brSkills(P, b)) n += P.sk[s.id] || 0; const T = tree(P); for (let i = 0; i < 4; i++) n += T['b' + b + 'n' + i] || 0; return n; }
function treeSpent(P) { const T = tree(P); let n = 0; for (const k in T) if (k !== 'cap') n += T[k]; return n + (T.cap != null ? 1 : 0); }
// 찍을 수 있는지: '' 이면 됨, 아니면 까닭
function tWhy(P, id) { const T = tree(P); if (id === 'cap') return '';
  const nd = tNode(P, id), sk = brSkills(P, nd.b)[nd.n < 2 ? 0 : 1], r = T[id] || 0;
  if (r >= nd.max) return '다 찍었어요'; if (!(P.sk[sk.id] > 0)) return '먼저 「' + sk.name + '」을 1점 배우세요'; if (!P.skp) return '스킬 점수가 없어요'; return ''; }
function capWhy(P, b) { const T = tree(P); if (T.cap === b) return '골랐어요'; if (T.cap != null) return '끝판 칸은 한 갈래만 고를 수 있어요 (다시 나누기로 바꿔요)';
  if (P.lv < TCAP_LV) return lvT(TCAP_LV) + '부터'; if (brPts(P, b) < TCAP_PTS) return '이 갈래에 ' + TCAP_PTS + '점 이상 (지금 ' + brPts(P, b) + '점)'; if (!P.skp) return '스킬 점수가 없어요'; return ''; }
function tLearn(P, id) { const T = tree(P);
  if (id.startsWith('cap')) { const b = +id[3]; if (capWhy(P, b)) return; T.cap = b; P.skp--; }
  else { if (tWhy(P, id)) return; T[id] = (T[id] || 0) + 1; P.skp--; }
  calc(P); sfx('lvl'); save(); }
// calc 안에서: 칸이 주는 수치
function treeMods(P, m) { const T = P.tree; if (!T) return; const add = (k, v) => { m[k] = (m[k] || 0) + v; };
  for (let b = 0; b < 3; b++) { add('brd' + b, (T['b' + b + 'n0'] || 0) * TBRD); add('bcd' + b, (T['b' + b + 'n1'] || 0) * TBCD); for (let n = 2; n < 4; n++) { const r = T['b' + b + 'n' + n]; if (r) { const k = TFL[P.cls][b][n - 2]; add(k, TV[k] * r); } } }
  if (T.cap != null) add('brd' + T.cap, 15); }
// 기존 기록: 스킬트리가 생겼으니 「다시 나누기」를 한 번 더 무료로
function treeIntro(P) { if (P.flags.tree1) return; P.flags.tree1 = 1; if (P.lv > 1) { delete P.flags.rk; setTimeout(() => { if (G) say('스킬트리가 생겼어요! 스킬 창(S)에서 갈래마다 칸을 찍어 보세요 · 다시 나누기 1번 무료', '#ffe08a'); }, 4000); } }
// 끝판 칸 효과: 스킬 피해 굴림 바로 뒤에 끼어든다(castSkill의 D)
function capHit(P, s, m, r) { const cap = capOf(P, s.br); if (!cap) return r;
  if (cap === 'burst' && r[1] && G.t - (m._bt || -9) > .25) { m._bt = G.t; const d = Math.max(1, Math.round(r[0] * .5));
    G.areas.push({ k: 'delay', t: -.05, fn: () => { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.3, t: 0, life: .3, c: '#ffc04a' }); G.shake = Math.max(G.shake || 0, 3); for (const o of mobsIn(o => o !== m && hyp(o.x - m.x, o.y - m.y) < 1.3 + o.r)) hitMob(o, d, false, { kb: 2 }); } }); }
  if (cap === 'surge') { P.wind = Math.min(P.mwind, P.wind + 1); for (const o of brSkills(P, s.br)) if (o.id !== s.id && P.cds[o.id] > 0) P.cds[o.id] = Math.max(0, P.cds[o.id] - .12); }
  return r; }
// 스킬 창: 갈래 기둥에 끼울 칸
function tChip(P, id, sel) { const nd = tNode(P, id), r = tree(P)[id] || 0, why = tWhy(P, id), lk = why && !r && why !== '스킬 점수가 없어요';
  return `<div class="sk-tn${sel === 'T' + id ? ' on' : ''}${lk ? ' lk' : ''}${r >= nd.max ? ' mx' : ''}" data-tn="${id}"><b>${nd.name}</b><i>${r}/${nd.max}</i></div>`; }
function tCapChip(P, b, sel) { const c = CAPS[P.cls][b], T = tree(P), on = T.cap === b, why = capWhy(P, b);
  return `<div class="sk-tn cap${sel === 'Tcap' + b ? ' on' : ''}${on ? ' mx' : why && why !== '스킬 점수가 없어요' ? ' lk' : ''}" data-tn="cap${b}"><b>★ ${c[1]}</b><i>${on ? '골랐음' : '끝판'}</i></div>`; }
function tCard(P, id) { if (id.startsWith('cap')) { const b = +id[3], c = CAPS[P.cls][b], why = capWhy(P, b);
    return `<div class="sk-card"><b style="font-size:14px">★ ${c[1]}</b> <small style="color:#8a7458">${BRANCH[P.cls][b]} 갈래 끝판 칸</small><br>${CAPD[c[0]]}<br>${BRANCH[P.cls][b]} 갈래 스킬 피해 +15%<br><small style="color:#8a7458">세 갈래 중 하나만 고를 수 있어요 · ${lvT(TCAP_LV)}, 이 갈래 ${TCAP_PTS}점 이상</small></div><div style="margin:4px -3px 0"><button class="sk-b g" data-a="tlearn" ${why ? 'disabled' : ''}>고르기</button></div>${why && why !== '골랐어요' ? '<p class="m" style="font-size:12px;color:#c84a3a">' + esc(why) + '</p>' : ''}`; }
  const nd = tNode(P, id), r = tree(P)[id] || 0, why = tWhy(P, id);
  return `<div class="sk-card"><b style="font-size:14px">${nd.name}</b> ${r}/${nd.max}<br>한 점마다: ${esc(nd.desc)}<br><small style="color:#8a7458">지금: ${r ? esc(nd.k ? afxText(nd.k, TV[nd.k] * r, P.cls) : nd.n === 0 ? '피해 +' + TBRD * r + '%' : '다시 쓰기 -' + TBCD * r + '%') : '안 찍음'}</small></div><div style="margin:4px -3px 0"><button class="sk-b g" data-a="tlearn" ${why ? 'disabled' : ''}>찍기 +1</button></div>${why && why !== '다 찍었어요' ? '<p class="m" style="font-size:12px;color:#c84a3a">' + esc(why) + '</p>' : ''}`; }

// 두 번째 직업 갈래(12/7 r4 A·B '빌드 조합 수가 적다' → 비교작의 두 직업 섞기에 해당):
// 20레벨부터 다른 직업의 갈래 하나(스킬 3개)를 빌려 와 같은 스킬 점수로 배운다. 빌린 스킬은 br 3(넷째 갈래), 속성·아이콘은 원래 직업 것.
// 섞기 시너지: 직업 쌍마다 내 스킬 하나가 정해져 있고, 그 스킬 점수 1점마다 빌린 스킬 피해 +3%, 빌린 스킬 점수 1점마다 그 스킬 피해 +3%.
// 스킬 다시 나누기를 하면 두 번째 갈래도 다시 고를 수 있다.
const DUAL_LV = 20, DUAL_K = 3, CLS_K = ['warden', 'drifter', 'windcaller', 'trapper', 'ringer'];
let DUALC = { key: '', L: [] };
function dualSk(P) { const D = P.dual; if (!D || !SKILLS[D.c]) return []; const key = D.c + D.b; if (DUALC.key !== key) DUALC = { key, L: SKILLS[D.c].filter(s => s.br === D.b).map(s => Object.assign({}, s, { br: 3, obr: D.b, dual: D.c })) }; return DUALC.L; }
function skList(P) { return P.dual ? SKILLS[P.cls].concat(dualSk(P)) : SKILLS[P.cls]; }
const skFind = (P, id) => skList(P).find(x => x.id === id);
// 이 직업 쌍의 짝 스킬(내 스킬 가운데 하나, 쌍마다 다름)
function dualMate(P) { const D = P.dual; if (!D) return null; const L = SKILLS[P.cls]; return L[(CLS_K.indexOf(D.c) * 2 + D.b * 3 + CLS_K.indexOf(P.cls)) % 6]; } /* 셋째 스킬이 생겨도 옛 짝은 그대로(앞 6개) */
function dualSyn(P, s) { const D = P.dual, mt = dualMate(P); if (!D || !mt) return 1;
  if (s.dual) return 1 + (P.sk[mt.id] || 0) * DUAL_K / 100;
  if (s.id === mt.id) { let n = 0; for (const o of dualSk(P)) n += P.sk[o.id] || 0; return 1 + n * DUAL_K / 100; } return 1; }
function dualPick(P, c, b) { if (P.lv < DUAL_LV || P.dual || c === P.cls || !SKILLS[c] || !(b >= 0 && b < 3)) return; P.dual = { c, b }; sfx('lvl'); calc(P); save(); }
// 스킬 창: 궁극 줄 아래 한 줄(고르기 전엔 고르기 단추, 고른 뒤엔 빌린 스킬 둘)
function dualRow(P, sel) { const lk = P.lv < DUAL_LV;
  if (!P.dual) return `<div class="sk-ult${sel === 'DUAL' ? ' on' : ''}" data-sk="DUAL" style="cursor:pointer"><b style="color:#6a4ab0">★ 두 번째 갈래</b> <small style="color:${lk ? '#a88a5a' : '#3a7fa8'}">${lk ? lvT(DUAL_LV) + '부터' : '골라 보세요 · 다른 직업 갈래 하나'}</small></div>`;
  const D = P.dual, mt = dualMate(P); let h = `<div class="sk-ult"><b style="color:#6a4ab0">★ ${CLASSES[D.c].name} · ${BRANCH[D.c][D.b]}</b> <small style="color:#8a7458">섞기: ${mt ? mt.name : ''}</small><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:3px">`;
  for (const s of dualSk(P)) { const lv = P.sk[s.id] || 0, lk2 = P.lv < s.req; h += `<div class="sk-s${sel === s.id ? ' on' : ''}" data-sk="${s.id}"><span data-si="${s.id}"></span><div class="f ${lk2 ? 'lk' : ''}"><b>${s.name}</b><br>${lv}/${SK_MAX}${lk2 ? ' · ' + lvT(s.req) : ''}${P.slots.includes(s.id) ? ' · <b style="color:#3a7fa8">' + (P.slots.indexOf(s.id) + 1) + '번</b>' : ''}</div></div>`; }
  return h + '</div></div>'; }
// 스킬 창 오른쪽: 고르기 판(직업 4 × 갈래 3)
function dualCard(P) { if (P.lv < DUAL_LV) return `<div class="sk-card"><b style="font-size:14px">★ 두 번째 갈래</b><br>${lvT(DUAL_LV)}이 되면 다른 직업의 갈래 하나(스킬 3개)를 빌려 와 같은 스킬 점수로 배울 수 있어요. 직업 쌍마다 섞기 시너지가 하나씩 있어요.</div>`;
  if (P.dual) { const D = P.dual, mt = dualMate(P); return `<div class="sk-card"><b style="font-size:14px">★ ${CLASSES[D.c].name} · ${BRANCH[D.c][D.b]}</b><br>빌린 스킬: ${dualSk(P).map(s => s.name).join(', ')} (왼쪽 아래 궁극 줄 밑에 있어요)<br>섞기 시너지: ${mt ? mt.name : ''} ⇄ 빌린 스킬, 서로 1점마다 피해 +${DUAL_K}%<br><small style="color:#8a7458">바꾸려면 스킬 다시 나누기를 하세요</small></div>`; }
  let h = `<div class="sk-card"><b style="font-size:14px">★ 두 번째 갈래 고르기</b><br><small style="color:#8a7458">빌린 스킬도 같은 스킬 점수로 배워요 · 스킬 다시 나누기로만 바꿀 수 있어요</small></div><div style="display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:2px 3px;align-items:center;font-size:12px;margin-top:3px">`;
  for (const c of CLS_K) { if (c === P.cls) continue; h += `<b style="font-size:11.5px">${CLASSES[c].name}</b>`; for (let b = 0; b < 3; b++) { const L = SKILLS[c].filter(s => s.br === b).map(s => s.name).join('·'); h += `<button class="sk-b" data-a="dual" data-c2="${c}" data-b="${b}" style="padding:2px 4px;font-size:11.5px;line-height:1.25" title="${esc(L)}"><b>${BRANCH[c][b]}</b> <small style="color:#8a7458;font-size:10px">${esc(L)}</small></button>`; } }
  return h + '</div>'; }
function dualSynText(P, s) { const mt = dualMate(P); if (!P.dual || !mt) return '';
  if (s.dual) return `<div style="font-size:11.5px;color:#6a4ab0;margin-top:2px">⇠ 섞기: ${mt.name} 1점마다 피해 +${DUAL_K}% <b>(지금 +${(P.sk[mt.id] || 0) * DUAL_K}%)</b> · ${CLASSES[s.dual].name}의 스킬</div>`;
  if (s.id === mt.id) { let n = 0; for (const o of dualSk(P)) n += P.sk[o.id] || 0; return `<div style="font-size:11.5px;color:#6a4ab0;margin-top:2px">⇠ 섞기: 빌린 ${BRANCH[P.dual.c][P.dual.b]} 스킬 1점마다 피해 +${DUAL_K}% <b>(지금 +${n * DUAL_K}%)</b></div>`; } return ''; }

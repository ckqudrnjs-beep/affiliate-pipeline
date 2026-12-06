// 하늘 도감 + 계정 공통 성장(BK 12/6 '영구적으로 반영되는 것들로 … 유저 총 게임시간을 늘려줘').
// 이 기기에 있는 모든 직업 기록(sky_<직업>)을 합쳐서 본다: 잡은 적 종류(P.codex), 찾은 이름난 장비(P.flags.uq), 직업별 최고 레벨.
// 모은 만큼 모든 캐릭터에 작은 힘이 붙는다 → 한 직업을 끝내면 다른 직업을 키울 이유가 생김.
const CX_CLS = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
let CXC = null, CXT = -99;
function cxKinds() { return Object.keys(MOBDEF).filter(k => !MOBDEF[k].summon && !MOBDEF[k].hide); }
function cxUniqs() { return UNIQ.filter(u => !u.gr).map(u => u.id); }
function cxSeeUniq(P, it) { if (it && it.u) { const f = P.flags.uq || (P.flags.uq = {}); if (!f[it.u]) { f[it.u] = 1; CXT = -99; return 1; } } return 0; }
function cxScan(P) { for (const it of [...P.inv, ...Object.values(P.eq), ...(P.stash || [])]) cxSeeUniq(P, it); }
// 모든 직업 기록 합치기(5초마다 한 번만)
function cxSum(force) { if (!force && CXC && G && G.t - CXT < 5) return CXC; const cur = G && G.P, kills = {}, uq = {}, lv = {};
  for (const c of CX_CLS) { let S = null; if (cur && cur.cls === c) S = cur; else try { S = JSON.parse(localStorage.getItem('sky_' + c) || 'null'); } catch (e) {}
    if (!S || S.v !== 1 && S !== cur) continue; lv[c] = S.lv || 0; for (const k in S.codex || {}) kills[k] = (kills[k] || 0) + S.codex[k]; for (const k in (S.flags && S.flags.uq) || {}) uq[k] = 1; }
  const kinds = cxKinds(), seen = kinds.filter(k => kills[k] > 0).length, mast = kinds.filter(k => kills[k] >= 100).length, nu = cxUniqs().filter(k => uq[k]).length;
  CXC = { kills, uq, lv, seen, mast, nu, kinds: kinds.length, uqn: cxUniqs().length }; CXT = G ? G.t : 0; return CXC; }
// 모든 캐릭터에 붙는 힘
function cxBonus(C) { const b = { dmgp: Math.floor(C.seen / 8), hp: Math.floor(C.mast / 5) * 10, find: C.nu * 2, xp: 0 };
  for (const c of CX_CLS) { const L = C.lv[c] || 0; if (L >= 20) b.xp += 3; if (L >= 40) b.dmgp += 2; if (L >= 60) b.hp += 20; } return b; }
function codexMods(P, m) { if (!G || !G.P || P.cls !== G.P.cls) return; const b = cxBonus(cxSum()); for (const k in b) if (b[k]) m[k] = (m[k] || 0) + b[k]; }
// 새 적 종류를 처음 잡으면 알림(도감 칸이 열림)
function cxKill(P, t) { if (P.codex[t] === 1 && MOBDEF[t] && !MOBDEF[t].summon) { const C = cxSum(true); if (!C.kills[t] || C.kills[t] === 1) { G.txt.push({ x: P.x, y: P.y, z: 2.2, t: 0, s: '📖 도감 +1', c: '#bfe8ff', small: 1 }); if (C.seen % 8 === 0) { say('도감 ' + C.seen + '종! 모든 캐릭터 피해 +1%', '#ffe08a'); calc(P); } } }
  if (P.codex[t] === 100) { const C = cxSum(true); if (C.kills[t] === 100) say('📖 ' + MOBDEF[t].n + ' 100마리 · 숙련 ★', '#ffe08a'); if (C.mast % 5 === 0) calc(P); } }
// 시작할 때 한 번: 가진 장비 훑고 힘 다시 계산
function codexTick() { if (G && !G._cxc && G.P) { G._cxc = 1; cxScan(G.P); CXT = -99; calc(G.P); } }
function codexHtml(X) { const C = cxSum(true), b = cxBonus(C), P = G.P, ks = cxKinds();
  const bt = [b.dmgp && '피해 +' + b.dmgp + '%', b.hp && '생명력 +' + b.hp, b.find && '좋은 물건 찾기 +' + b.find + '%', b.xp && '경험치 +' + b.xp + '%'].filter(Boolean).join(' · ') || '아직 없어요';
  let h = `<div class="sk-bx sk-fit" style="max-width:860px">${X}<h3>📖 하늘 도감 <small style="font-size:12px;color:#8a7458">이 기기의 모든 직업 기록을 합쳐요</small></h3>`
    + `<div class="sk-card"><b>모든 캐릭터에 붙는 힘</b><br>${bt}<br><small style="color:#8a7458">적 8종마다 피해 +1% · 100마리 숙련 5종마다 생명력 +10 · 이름난 장비 하나마다 좋은 물건 찾기 +2% · 직업마다 20레벨 경험치 +3%, 40레벨 피해 +2%, 60레벨 생명력 +20</small></div>`;
  h += `<h4>직업 <small style="color:#8a7458">다른 직업을 키우면 지금 캐릭터도 세져요</small></h4><div class="sk-cxg">` + CX_CLS.map(c => { const L = C.lv[c] || 0; return `<div class="sk-cx${L ? '' : ' no'}${c === P.cls ? ' me' : ''}"><b>${CLASSES[c].name}</b><i>${L ? L + '레벨' : '아직 안 키움'}</i><s>${L >= 60 ? '★★★' : L >= 40 ? '★★' : L >= 20 ? '★' : ''}</s></div>`; }).join('') + '</div>';
  h += `<h4>적 <small style="color:#8a7458">${C.seen}/${C.kinds}종 · 숙련 ★ ${C.mast}종</small></h4><div class="sk-cxg">` + ks.map(k => { const n = C.kills[k] || 0; return `<div class="sk-cx${n ? '' : ' no'}"><b>${n ? esc(MOBDEF[k].n) : '???'}</b><i>${n ? n + '마리' : ''}</i><s>${n >= 100 ? '★' : ''}</s></div>`; }).join('') + '</div>';
  h += `<h4>이름난 장비 <small style="color:#8a7458">${C.nu}/${C.uqn}</small></h4><div class="sk-cxg">` + UNIQ.filter(u => !u.gr).map(u => `<div class="sk-cx${C.uq[u.id] ? '' : ' no'}"><b>${C.uq[u.id] ? esc(u.n) : '???'}</b></div>`).join('') + '</div>';
  h += `<h4 style="color:#d0502a">꿈의 장비 <small style="color:#8a7458">${GRAIL.filter(R => C.uq[R.id]).length}/${GRAIL.length} · 어둠 굴 깊이 8 이상 마지막 층에서만</small></h4><div class="sk-cxg">` + GRAIL.map(R => `<div class="sk-cx${C.uq[R.id] ? '' : ' no'}"><b>${C.uq[R.id] ? esc(R.n) : '???'}</b><i>${esc(R.d)}</i></div>`).join('') + '</div>';
  h += dropHtml(P);
  return h + TOAST + '</div>'; }
// 드롭 확률표: 지금 내 좋은 물건 찾기로 계산(12/6)
function dropHtml(P) { const fd = Math.round(P.find + dT().find), O = dropOdds(fd), O0 = dropOdds(0), pc = v => (v * 100).toFixed(v < .01 ? 2 : 1) + '%';
  const rows = [[3, '전해진', O.u, O0.u], [4, '한 벌', O.set, O0.set], [2, '이름난', O[2], O0[2]], [1, '손본', O[1], O0[1]], [0, '보통', O[0], O0[0]]];
  return `<h4>드롭 확률 <small style="color:#8a7458">장비가 떨어졌을 때 · 지금 좋은 물건 찾기 +${fd}%</small></h4><div class="sk-card" style="font-size:12px">`
    + rows.map(([r, n, v, v0]) => `<b style="color:${RAR[r].c}">${n}</b> ${pc(v)} <small style="color:#8a7458">(기본 ${pc(v0)})</small>`).join(' · ')
    + `<br><small style="color:#8a7458">종류: ${Object.keys(DROP_SLOT).map(k => (SLOTN[k] || SLOTN[k + '1']) + ' ' + DROP_SLOT[k] + '%').join(' · ')} · 무기·보조는 내 직업 것이 75%</small>`
    + `<br><small style="color:#8a7458">장비가 떨어질 확률: 보통 적 14%(좋은 물건 찾기만큼 늘어요) · 정예 1~2개 · 둥지지기 2개 · 보스 3개</small></div>`; }

/* ---------- 판 끝 요약 카드 (r23 PC 스팀 평가 '판이 끝나도 무엇을 얻었고 다음에 뭘 할지 안 보인다') ----------
   어둠 굴 · 이번 주 굴 · 바람탑 한 판이 끝나면(다 깸 · 쓰러짐 · 그만둠) 한 화면 카드:
   어디까지(깊이·층) · 걸린 시간 · 쓰러뜨린 적 · 가장 멀리 날린 거리 · 주운 장비 등급별 · 순위·기록 변화 · 다음 목표 한 줄 · [다시] [돌아가기].
   새 저장 값 없음: 판 동안만 RUN에 모으고, 숫자는 이미 있는 값(P.kills, P.play, P.gold, P.flags.tw/dgW/dgD/twMax)의 차이. */
let RUN = null, RUNV = null;
function runBegin(k) { const P = G.P; if (k === 'wk') wkrLoad(); const q = k === 'wk' ? wkPos(P) : null;
  RUN = { k, t0: P.play || 0, rt0: performance.now(), k0: P.kills, g0: P.gold, toss: 0, tn: 0, loot: [0, 0, 0, 0, 0], f: 0, top: 0, dd: 0, lv: 0, cu: [], res: '', end: 0,
    wb0: wkWeek(P).best, wt0: wkWeek(P).t || 0, rk0: q ? q.n : 0, tb0: twWeek(P).best, tm0: P.flags.twMax || 0, dg0: dgDeep(P), sf: 0 }; }
/* 판 안에서 매 프레임: 층·깊이 따라가기, 끝났으면 카드 */
function runTick() { if (!RUN || !G || !G.P) return; const P = G.P, R = P.roam, inRun = G.Wd.ch === 8 && R && R.tw;
  if (inRun && !RUN.end) { RUN.f = Math.max(RUN.f, R.tw); if (R.dg) { RUN.dd = R.dd || 1; if (!RUN.lv && R.tw === 1) { RUN.lv = R.dg; RUN.cu = (R.cu || []).slice(); } } if (!RUN.sf) RUN.sf = R.tw; return; }
  if (!inRun && !RUN.end) { RUN.end = 1; RUN.t1 = P.play || 0; RUN.rt1 = performance.now(); if (!RUN.res) RUN.res = 'quit'; }
  if (RUN.end && !G.trans && !G.cut && !P.dead && !PANEL) { RUNV = RUN; RUN = null; openPanel('run'); } }
const runT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* 다음 목표 한 줄 */
function runNext(V) { const P = G.P;
  if (V.k === 'tw') { const top = Math.max(V.top, P.flags.twMax || 0), n = (Math.floor(top / 5) + 1) * 5, mx = P.flags.twMax || 0;
    const rw = n === 10 && mx < 10 ? '탑지기 금빛 날개 · 힘 옵션(✦) 장비' : n === 25 && mx < 25 ? '폭풍탑 보랏빛 날개 · 탑 새김돌' : n % 10 === 0 ? '탑지기 보스 · 힘 옵션(✦) 장비' : '둥지지기 · 탑 새김돌';
    return `${n}층: ${rw}`; }
  if (V.k === 'wk') { const n = wkTop(P); return `이번 주 굴 깊이 ${n} 첫 클리어: 굴지기 보상 + 장비 하나 더${n % 5 === 0 ? ' + 전해진 장비' : ''}`; }
  const n = dgDeep(P), rw = n >= DG_DMAX ? '전해진 장비 꼭 하나' : n >= 5 ? '전해진 장비 30%' : n >= 4 ? '끝 콘텐츠 힘 옵션(✦)' : n >= 3 ? '깊은 굴 새김돌' : `깊이 ${n + 1} 열기`;
  return `어둠 굴 깊이 ${n}: ${rw}`; }
function runHtml(X) { const V = RUNV, P = G.P; if (!V) return ''; const tw = V.k === 'tw', wk = V.k === 'wk', c = tw ? '#7fd1ff' : '#c9a8ff';
  const sec = Math.max(0, (V.t1 || 0) - V.t0) || Math.max(0, (V.rt1 - V.rt0) / 1000), kills = Math.max(0, P.kills - V.k0), gold = Math.max(0, P.gold - V.g0);
  const nm = tw ? '끝없는 바람탑' : wk ? '이번 주 굴' : '어둠 굴', where = tw ? `${V.f}층` : `깊이 ${V.dd || 1} · ${V.f}/${DG_FL}층`;
  const res = V.res === 'clear' ? '<b style="color:#7ad67a">다 깼어요!</b>' : V.res === 'dead' ? `<b style="color:#ff9a8a">${V.f}층에서 쓰러졌어요</b>` : '<b style="color:#e0c890">그만뒀어요</b>';
  const tile = (ic, v, s) => `<div class="rnt"><i>${ic}</i><b>${v}</b><small>${s}</small></div>`;
  let h = `<div class="sk-bx rnbx" style="max-width:600px">${X}<h3 style="color:${c}">${nm} <small style="font-size:13px">${res}</small></h3><div class="rng">`
    + tile(r33g(tw ? 'tower' : 'hole'), where, tw ? '올라간 층' : '들어간 곳') + tile(r33g('time'), runT(sec), '걸린 시간') + tile(r33g('sword'), `${kills}`, '쓰러뜨린 적')
    + tile(r33g('cloud'), V.toss ? `${V.toss}m` : '-', V.tn ? `최고 날리기 · ${V.tn}번` : '최고 날리기') + tile(r33g('coin'), `+${gold.toLocaleString()}`, '얻은 골드') + '</div>';
  const lt = V.loot.map((n, r) => n ? `<span class="rnl" style="border-color:${RAR[r].c};color:${RAR[r].c}">${RAR[r].n} ${n}</span>` : '').join('');
  h += `<div class="rnr"><b>주운 장비</b> ${lt || '<small style="color:#a89880">없어요</small>'}</div>`;
  let rk = '';
  if (tw) { const b1 = twWeek(P).best, m1 = P.flags.twMax || 0; rk = b1 > V.tb0 ? `이번 주 최고 ${V.tb0}층 → <b style="color:#ffd166">${b1}층 ▲</b>` : `이번 주 최고 ${b1}층 (그대로)`; if (m1 > V.tm0) rk += ` · 지금까지 최고 <b style="color:#ffd166">${m1}층</b>`; }
  else if (wk) { const W = wkWeek(P), q = wkPos(P); rk = W.best > V.wb0 ? `이번 주 최고 깊이 ${V.wb0 || '-'} → <b style="color:#ffd166">${W.best} ▲</b>` : W.t && W.t < V.wt0 ? `깊이 ${W.best} 시간 ${wkT(V.wt0)} → <b style="color:#ffd166">${wkT(W.t)} ▲</b>` : `이번 주 최고 깊이 ${W.best} (그대로)`;
    if (q) rk += q.n < V.rk0 || !V.rk0 ? ` · 순위 ${V.rk0 ? `${V.rk0}위` : '-'} → <b style="color:#ffd166">${q.n}위</b>` : ` · 순위 ${q.n}위`; }
  else { const d1 = dgDeep(P); rk = d1 > V.dg0 ? `열린 깊이 ${V.dg0} → <b style="color:#ffd166">${d1} ▲</b>` : `열린 깊이 ${d1} (그대로)`; if (V.res === 'clear') rk += ` · 다 깬 굴 ${P.flags.dgN || 0}번`; }
  h += `<div class="rnr"><b>기록</b> ${rk}</div><div class="rnr rnn"><b>다음 목표</b> ${runNext(V)}</div>`;
  let again = '', dis = '';
  if (tw) { const st = twStarts(P), f = st[st.length - 1]; again = `↻ 다시 오르기 (${f}층부터)`; }
  else if (wk) { const n = wkTop(P); again = `↻ 다시 (깊이 ${n})`; }
  else { const left = dgLeft(P, G.Wd.ch); again = left ? `↻ 다시 · ${left}분 뒤` : `↻ 다시 (깊이 ${V.dd || 1})`; if (left) dis = ' disabled'; }
  return h + `<div class="sk-acts rna"><button class="sk-b g" data-rn="again"${dis}>${again}</button><button class="sk-b" data-a="x">돌아가기</button></div></div>`; }
function runAgain() { const V = RUNV, P = G.P; if (!V || P.dead) return; closePanel();
  if (V.k === 'tw') { const st = twStarts(P); twStart(st[st.length - 1]); }
  else if (V.k === 'wk') wkStart(wkTop(P));
  else { const ch = G.Wd.ch; if (ch === 8 || dgLeft(P, ch) || !V.lv) return; sfx('lvl'); dgGo(1, V.lv, ch, V.cu, V.dd || 1); runBegin('dg'); } }
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-rn]'); if (!t || !G || t.disabled) return; if (t.dataset.rn === 'again') runAgain(); });
/* 카드 모양: 칸 다섯(PC 5열 · 휴대폰 5열 작게) + 줄 셋 + 단추 */
{ const st = document.createElement('style'); st.textContent = '.rnbx .rng{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:4px 0 8px}.rnbx .rnt{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:6px 4px;text-align:center;min-width:0}.rnbx .rnt i{display:block;font-style:normal;font-size:18px;line-height:1.1}.rnbx .rnt b{display:block;font-size:17px;color:#ffe6a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rnbx .rnt small{display:block;font-size:11.5px;color:#cbb89a;line-height:1.2}.rnbx .rnr{font-size:13px;margin:4px 0;color:#e8dcc8;line-height:1.45}.rnbx .rnr>b:first-child{margin-right:4px}.rnbx .rnn{padding:6px 9px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700}.rnbx .rnl{display:inline-block;margin:1px 3px 1px 0;padding:0 8px;border:1.5px solid;border-radius:999px;font-weight:800;font-size:12px;background:rgba(0,0,0,.25)}.rnbx .rna{justify-content:center;margin-top:8px}'
  + '@media (max-height:560px){.rnbx .rng{gap:4px;margin:2px 0 4px}.rnbx .rnt{padding:3px 2px}.rnbx .rnt i{font-size:14px}.rnbx .rnt b{font-size:14px}.rnbx .rnt small{font-size:9.5px}.rnbx .rnr{font-size:11.5px;margin:2px 0}.rnbx .rnn{padding:3px 8px}.rnbx .rna{margin-top:4px}}'; document.head.appendChild(st); }
/* 다른 파일 함수 감싸기(다른 작업과 같은 파일을 덜 건드리게) */
{ const f = twStart; twStart = function (fl) { const r = f.apply(this, arguments); if (twOn()) runBegin('tw'); return r; }; }
{ const f = dgEnter; dgEnter = function () { const r = f.apply(this, arguments); if (dgOn()) runBegin('dg'); return r; }; }
{ const f = wkStart; wkStart = function () { const r = f.apply(this, arguments); if (wkOn()) runBegin('wk'); return r; }; }
{ const f = twClear; twClear = function () { if (RUN && G.P.roam) RUN.top = Math.max(RUN.top, G.P.roam.tw); return f.apply(this, arguments); }; }
{ const f = dgOut; dgOut = function () { if (RUN) RUN.res = 'clear'; return f.apply(this, arguments); }; }
{ const f = twDead; twDead = function () { const on = twOn(); if (on && RUN) RUN.res = 'dead'; return f.apply(this, arguments); }; }
{ const f = tossKill; tossKill = function (m) { const r = f.apply(this, arguments); if (RUN && !RUN.end) { RUN.tn++; RUN.toss = Math.max(RUN.toss, m.tossD || 0); } return r; }; }
{ const f = pickUp; pickUp = function (d) { const it = d && d.it, was = d && d.got, r = f.apply(this, arguments); if (RUN && !RUN.end && it && !it.g && d.got && !was && RAR[it.r]) RUN.loot[it.r]++; return r; }; }
{ const f = twTick; twTick = function () { const r = f.apply(this, arguments); runTick(); return r; }; }
/* 여정 창: 오래 가는 기록 한 줄(r23 '긴 진행이 안 보인다') */
function runJourney() { const P = G.P, C = cxSum();
  const chip = (ic, v, s) => `<span class="rnj"><i>${ic}</i><b>${v}</b><small>${s}</small></span>`;
  const nc = [1, 2, 3, 4, 5, 6, 7].filter(c => jrDone(P, c)).length;
  return `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">쌓이는 기록 <small style="color:#8a7458;font-weight:600">모든 판이 여기에 남아요</small></div><div class="rnjw">`
    + chip(r33g('map'), `${nc}/7`, '깬 장') + chip('★', `${C.mast}`, '숙련한 적') /* r24 영어 '0 kinds' → 숫자 + 'Mastered foes' */ + chip(r33g('hole'), `깊이 ${dgDeep(P)}`, '열린 어둠 굴') + chip(r33g('tower'), `${P.flags.twMax || 0}층`, '바람탑 최고') + chip(r33g('cloud'), `${P.flags.tossBest || 0}m`, '최고 날리기') + chip(r33g('flag'), `${P.flags.dgN || 0}번`, '다 깬 굴') + '</div>'; }
{ const st = document.createElement('style'); st.textContent = '.rnjw{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.rnj{display:block;text-align:center;padding:4px 2px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);min-width:0}.rnj i{display:block;font-style:normal;font-size:14px;line-height:1.1}.rnj b{display:block;font-size:13px;color:#ffe6a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rnj small{display:block;font-size:10px;color:#cbb89a;line-height:1.15}'; document.head.appendChild(st); }
/* 시험 도구(#skydebug): 판 시작·끝을 바로 부름 */
if (/skydebug/.test(location.hash)) window.__skyRun = { get: () => RUN, view: () => RUNV, twStart: f => twStart(f), wkStart: d => wkStart(d), dgEnter: o => dgEnter(o), dgGo: (...a) => { dgGo(...a); runBegin('dg'); }, twClear: () => twClear(), twDead: () => { G.P.dead = .01; }, dgOut: () => dgOut(), show: v => { RUNV = v; openPanel('run'); }, wkWeek: () => wkWeek(G.P), twWeek: () => twWeek(G.P), jr: () => openPanel('jr') };
/* 휴대폰 여정 창: 장 그림을 작게 해서 '쌓이는 기록' 줄이 첫 화면에 들어오게(r23) */
{ const f = jrHtml; jrHtml = function () { const h = f.apply(this, arguments); return h.indexOf('position:relative;aspect-ratio:1;') < 0 ? h : h.replace('<div class="sk-bx" style="max-width:640px">', '<div class="sk-bx jrbx" style="max-width:640px">').split('<div style="position:relative;aspect-ratio:1;').join('<div class="jrc" style="position:relative;aspect-ratio:1;'); }; }
{ const st = document.createElement('style'); st.textContent = '@media (max-height:560px){.jrbx .jrc{max-width:50px;margin:0 auto}.jrbx .jrc b{font-size:13px!important}}'; document.head.appendChild(st); }

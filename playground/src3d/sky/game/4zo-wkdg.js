/* ---------- 이번 주 어둠 굴 (12/7 6→7 평가 '주마다 바뀌는 굴 + 순위') ----------
   주마다(KST 월요일) 모두 같은 굴: 같은 땅(4~7장 가운데 하나), 같은 저주 2~3개, 같은 지형, 같은 깊이 사다리.
   깊이 d: 적 레벨 8+4d(최대 99), 생명력 ×1.13^(d-1), 피해 ×1.07^(d-1). 난이도와 상관없이 모두 보통 난이도 수치(dT).
   점수 = 이번 주 가장 깊이 깬 깊이(같으면 먼저 깬 사람이 위). 깊이마다 이번 주 첫 클리어에만 굴지기 보상 + 장비 하나 더, 5깊이마다 전해진 장비.
   다시 깨면 장비 하나만(쿨타임이 없어서 되풀이 사냥터가 되지 않게). 보통 굴 쿨타임·열린 깊이(dgD)와 따로.
   들어가기: 어둠 굴 입구 창 · 바람개비 표지 · 여정. 기록: P.flags.dgW = { wk, best, at } → 서버 순위 sky_rank.wk(functions/api/skyrank.js).
   웹 체험판: 보통 굴처럼 4~7장 땅을 빌려 오지만 굴 안(8번 자리)만 쓰고, 나오면 들어간 장(1~2장)으로 돌아가요 → 체험판에서도 됨(4zj-demo.js 문구). */
const WK_MAX = 40;
const wkLv = d => Math.min(99, 8 + d * 4), wkHp = d => Math.pow(1.13, d - 1), wkDm = d => Math.pow(1.07, d - 1);
function wkSpec(wk) { wk = wk || twWk(); let h = 2166136261; for (const c of 'dgw' + wk) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const K = Object.keys(DG_CU), cu = [], n = 2 + (h >>> 5) % 2; let r = h;
  while (cu.length < n) { r = (Math.imul(r ^ (r >>> 13), 1103515245) + 12345) >>> 0; const k = K[(r >>> 8) % K.length]; if (!cu.includes(k)) cu.push(k); }
  return { wk, src: 4 + h % 4, seed: h % 1e9, cu }; }
const wkOn = () => dgOn() && !!G.P.roam.wk;
function wkWeek(P) { const W = P.flags.dgW; return W && W.wk === twWk() ? W : { wk: twWk(), best: 0, at: 0 }; }
const wkTop = P => Math.min(WK_MAX, wkWeek(P).best + 1);
/* 어디서 들어가나: 1~7장이면 그 장, 떠도는 섬이면 왔던 장. 굴·탑 안에서는 못 들어감(0) */
function wkFrom() { const P = G.P, ch = G.Wd.ch; if (ch !== 8) return ch; if (P.roam && P.roam.tw) return 0; return (P.roam && P.roam.from) || 1; }
let WKDEP = 0;
function wkStart(dd) { const P = G.P, from = wkFrom(); dd = Math.max(1, Math.min(wkTop(P), dd || wkTop(P))); if (!from || P.dead) return; const S = wkSpec();
  sfx('lvl'); WKDEP = 0; dgGo(1, wkLv(dd), from, S.cu.slice(), dd, S.wk); }
/* 굴지기를 쓰러뜨렸을 때(dgClear 3층) */
function wkClear(R, dd, lv, fb, nc, put) { const P = G.P, W = wkWeek(P), cur = R.wk === W.wk, first = cur && dd > W.best;
  P.flags.dgN = (P.flags.dgN || 0) + 1; DGDEP = 0;
  if (!cur) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls)); say('주가 바뀌어서 이번 판은 이번 주 기록에 들지 않아요. 보랏빛 기둥으로 나가요', '#c9a8ff'); return; }
  if (!first) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls)); say(`이번 주 굴 깊이 ${dd}를 다시 깼어요 · 큰 보상은 깊이마다 이번 주 한 번 · 다음 기록 깊이 ${wkTop(P)}`, '#c9a8ff'); return; }
  W.best = dd; W.at = Date.now(); P.flags.dgW = W; wkrLoad(1);
  dgLoot(dd, nc, lv, fb, put); put(dgPrize(lv + 1, P, fb + 60));
  if (dd % 5 === 0) { let u = null; for (let i = 0; i < 400 && !u; i++) { const d = rollDrop(lv + 1, P.find + 2000, P.cls); if (d && d.u) u = d; } if (u) put(u); }
  G.cut = { s: `이번 주 굴 깊이 ${dd} 첫 클리어!`, c: '#ffd166', t: 0, boss: 1 };
  say(`이번 주 굴 깊이 ${dd} 첫 클리어! 굴지기 보상에 장비 하나 더${dd % 5 === 0 ? ', 전해진 장비까지' : ''}. 보랏빛 기둥으로 나가요`, '#ffd166'); }
/* 순위 귀띔: 이번 주 상위 30을 3분에 한 번만 받아 둔다(서버가 안 되면 조용히 넘어감) */
const WKR = { at: 0, wk: '', v: null };
function wkrLoad(force) { if (!force && Date.now() - WKR.at < 180e3 || location.protocol === 'file:') return; WKR.at = Date.now();
  try { fetch('/api/skyrank?k=wk&d=0&lang=all').then(r => r.json()).then(j => { WKR.v = (j.list || []).map(r => +r.v || 0).sort((a, b) => b - a); WKR.wk = twWk(); if (PANEL === 'dgw') render(); }).catch(() => {}); } catch (e) {} }
function wkHint(b) { const L = WKR.v; if (!b) return '아직 기록 없음 · 깊이 1부터'; if (!L || WKR.wk !== twWk()) return ''; const up = L.filter(v => v > b);
  if (!up.length) return '이번 주 1위'; if (L.length >= 30 && up.length >= L.length) return `순위까지 깊이 ${L[L.length - 1] + 1}`;
  return `이번 주 ${up.length + 1}위쯤 · 다음 깊이 ${up[up.length - 1] + 1}`; }
const wkCuN = S => S.cu.map(k => DG_CU[k][0]).join(' · ');
/* 다른 창에 끼워 넣는 한 줄(어둠 굴 입구 · 바람개비 표지 · 여정) */
function wkRow() { const P = G.P, S = wkSpec(), W = wkWeek(P); wkrLoad();
  return `<div class="sk-row" style="border-top:1px solid rgba(201,168,255,.35);margin-top:6px;padding-top:6px"><div class="f"><b style="color:#c9a8ff">🕳 이번 주 굴</b> <small>${CHX[S.src].n} · ${wkCuN(S)}</small><br><small>이번 주 최고 깊이 ${W.best}${W.best ? ' · ' + wkHint(W.best) : ''}</small></div><button class="sk-b g" data-a="dgw">보기</button></div>`; }
/* 이번 주 굴 창 */
function wkHtml(X) { const P = G.P, S = wkSpec(), W = wkWeek(P), top = wkTop(P); wkrLoad(); WKDEP = Math.max(1, Math.min(top, WKDEP || top)); const dd = WKDEP, L = wkLv(dd), from = wkFrom();
  const hint = wkHint(W.best), pc = pcode();
  let h = `<div class="sk-bx sk-fit" style="max-width:600px">${X}<h3>🕳 이번 주 어둠 굴 <small style="font-size:12px;color:#8a7458">월요일마다 바뀌어요 · 모두 같은 굴</small></h3><div class="sk-two" style="grid-template-columns:1fr 1fr;gap:8px"><div>`;
  h += `<div class="sk-card" style="font-size:12px;line-height:1.45"><b style="color:#7a4ac0">땅</b> ${CHX[S.src].n}<br>` + S.cu.map(k => `<b>${DG_CU[k][0]}</b> <small style="color:#8a7458">${DG_CU[k][1]}</small>`).join('<br>') + '</div>';
  h += `<p class="m" style="font-size:11.5px;margin:4px 0">난이도와 상관없이 모두 같은 세기예요. 깊이마다 이번 주 첫 클리어에 굴지기 보상과 장비 하나 더, 5깊이마다 전해진 장비.</p></div><div>`;
  h += `<div class="sk-row"><div class="f"><b>깊이 ${dd}</b> / ${top}<br><small style="color:${P.lv + 2 < L ? '#d0402a' : '#8a7458'}">적 Lv ${L}${dd > W.best ? ' · 첫 클리어 보상' : ' · 이미 깬 깊이'}</small></div><button class="sk-b" data-a="wkd" data-k="-1">얕게</button><button class="sk-b" data-a="wkd" data-k="1">깊게</button></div>`;
  h += `<div class="sk-card" style="font-size:12.5px">이번 주 최고 <b style="color:#b0702a;font-size:15px">깊이 ${W.best}</b>${hint && W.best ? `<br><small>${hint}</small>` : ''}<br><small style="color:#8a7458">${pc ? '서버에 저장될 때 🏆 순위(어둠 굴 이번 주)에 올라가요' : '🏆 순위에서 이름을 정하면 순위에 올라가요'}</small></div>`;
  h += `<div class="sk-acts">${from ? `<button class="sk-b g" data-a="wkin">들어가기 · 깊이 ${dd}</button>` : '<button class="sk-b" disabled>굴·탑 밖에서 들어갈 수 있어요</button>'}<button class="sk-b" data-a="rank">🏆 순위</button></div>`;
  return h + '</div></div>' + TOAST + '</div>'; }

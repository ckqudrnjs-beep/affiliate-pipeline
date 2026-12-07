/* ---------- 이번 주 어둠 굴 (12/7 6→7 평가 '주마다 바뀌는 굴 + 순위', r16 '내 레벨 근처에서 시작 · 규칙 하나 · 창에 순위') ----------
   주마다(KST 월요일) 모두 같은 굴: 같은 땅(4~7장 가운데 하나), 같은 저주 2~3개, 같은 규칙 하나(WK_RULE), 같은 지형, 같은 깊이 사다리.
   r16: 사다리는 캐릭터 레벨 근처에서 시작 — 깊이 1 적 레벨 = max(8, 들어갈 때 레벨−5), 깊이마다 +3(최대 99), 생명력 ×1.13^(d-1), 피해 ×1.07^(d-1).
   난이도와 상관없이 모두 보통 난이도 수치(dT). 점수 = 이번 주 가장 깊이 깬 깊이, 같으면 그 판에 걸린 시간(플레이 시간, 짧을수록 위), 그것도 같으면 먼저 깬 사람.
   깊이마다 이번 주 첫 클리어에만 굴지기 보상 + 장비 하나 더, 5깊이마다 전해진 장비. 다시 깨면 장비 하나만(되풀이 사냥터가 되지 않게). 같은 깊이를 더 빨리 깨면 시간만 고쳐 적는다.
   기록: P.flags.dgW = { wk, best, at, t(그 판 걸린 초), lv(그때 레벨) }, 판 시작: P.flags.dgWr = { wk, t0(P.play), b(깊이 1 레벨) } → 서버 순위 sky_rank.wk / wk_t(functions/api/skyrank.js).
   웹 체험판: 보통 굴처럼 4~7장 땅을 빌려 오지만 굴 안(8번 자리)만 쓰고, 나오면 들어간 장(1~2장)으로 돌아가요 → 체험판에서도 됨(4zj-demo.js 문구). */
const WK_MAX = 40;
const wkBase = lv => Math.max(8, (lv || 1) - 5);
const wkLv = (d, b) => Math.min(99, (b || 8) + (d - 1) * 3), wkHp = d => Math.pow(1.13, d - 1), wkDm = d => Math.pow(1.07, d - 1);
/* 이번 주 규칙: 숫자가 아니라 노는 법을 바꾼다. [그림, 이름, 설명, 색] */
const WK_RULE = {
  tossheal: ['🌪', '날리면 낫는 굴', '섬 밖으로 날린 적 하나마다 생명력이 8% 차요', '#9fe4ff'],
  dry: ['🍂', '마른 굴', '민들레 차를 마실 수 없어요. 대신 적을 쓰러뜨릴 때마다 생명력이 2% 차요', '#e0a860'],
  giant: ['🗿', '거인 정예', '정예는 모두 거인이에요. 크고 두 배로 질기며 밀리지도 날아가지도 않아요', '#ff8a8a'],
  free: ['🍃', '공짜 바람', '기술에 바람이 들지 않아요. 대신 다시 쓰기 시간이 1.5배예요', '#9fe8a0'] };
let WKS = null;
function wkH(wk) { let h = 2166136261; for (const c of 'dgw' + wk) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function wkSpec(wk) { wk = wk || twWk(); if (WKS && WKS.wk === wk) return WKS; const h = wkH(wk);
  const K = Object.keys(DG_CU), cu = [], n = 2 + (h >>> 5) % 2; let r = h;
  while (cu.length < n) { r = (Math.imul(r ^ (r >>> 13), 1103515245) + 12345) >>> 0; const k = K[(r >>> 8) % K.length]; if (!cu.includes(k)) cu.push(k); }
  const RK = Object.keys(WK_RULE), ri = ((Math.round((Date.parse(wk) - Date.UTC(1970, 0, 5)) / 6048e5) % RK.length) + RK.length) % RK.length; /* 규칙은 주마다 차례로 돌아요(같은 규칙이 두 주 잇달아 나오지 않게) */
  return (WKS = { wk, src: 4 + h % 4, seed: h % 1e9, cu, rule: RK[ri] }); }
const wkOn = () => dgOn() && !!G.P.roam.wk;
const wkRule = k => wkOn() && wkSpec(G.P.roam.wk).rule === k;
function wkWeek(P) { const W = P.flags.dgW; return W && W.wk === twWk() ? W : { wk: twWk(), best: 0, at: 0 }; }
const wkTop = P => Math.min(WK_MAX, wkWeek(P).best + 1);
const wkT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* 어디서 들어가나: 1~7장이면 그 장, 떠도는 섬이면 왔던 장. 굴·탑 안에서는 못 들어감(0) */
function wkFrom() { const P = G.P, ch = G.Wd.ch; if (ch !== 8) return ch; if (P.roam && P.roam.tw) return 0; return (P.roam && P.roam.from) || 1; }
let WKDEP = 0;
function wkStart(dd) { const P = G.P, from = wkFrom(); dd = Math.max(1, Math.min(wkTop(P), dd || wkTop(P))); if (!from || P.dead) return; const S = wkSpec(), b = wkBase(P.lv);
  sfx('lvl'); WKDEP = 0; P.flags.dgWr = { wk: S.wk, t0: P.play, b }; dgGo(1, wkLv(dd, b), from, S.cu.slice(), dd, S.wk);
  WKBAN = .01; }
/* 들어간 뒤 화면이 밝아지면 규칙 띠(게임 시간으로 셈, spTick 에서 부름) */
let WKBAN = 0;
function wkTick(dt) { if (!WKBAN) return; if (!wkOn()) { if (G.Wd.ch !== 8) return; WKBAN = 0; return; } if (G.trans || G.cut && G.cut.t < 1.15) return; if ((WKBAN += dt) < .2) return; WKBAN = 0;
  const R = WK_RULE[wkSpec(G.P.roam.wk).rule]; G.cut = { s: `이번 주 규칙 · ${R[0]} ${R[1]}`, c: R[3], t: 0, boss: 1 }; say(R[2], R[3]); if (G.tw && !G.tw.w) G.tw.wait = Math.max(G.tw.wait || 0, 1.6); /* 첫 물결 띠가 규칙 띠를 덮지 않게 */ }
/* 규칙 고리(다른 파일에서 한 줄로 부름) */
function wkMob(m) { if (wkRule('giant') && m.elite) { m.gk = 1.45; m.hp = m.mhp = Math.round(m.mhp * 2); m.kbimm = 1; m.r *= 1.2; } }
function wkKill() { const P = G.P; if (wkRule('dry') && !P.dead) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); }
function wkToss() { const P = G.P; if (!wkRule('tossheal') || P.dead) return; P.hp = Math.min(P.mhp, P.hp + P.mhp * .08); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .45, c: '#9fe4ff' }); }
const wkTag = () => { const R = WK_RULE[wkSpec(G.P.roam.wk).rule]; return `${R[0]} ${R[1]} · `; };
const wkNoPot = g => g === 'pot' && wkRule('dry');
/* 굴지기를 쓰러뜨렸을 때(dgClear 3층) */
function wkClear(R, dd, lv, fb, nc, put) { const P = G.P, W = wkWeek(P), cur = R.wk === W.wk, first = cur && dd > W.best, Wr = P.flags.dgWr, t = Wr && Wr.wk === R.wk ? Math.max(1, Math.round(P.play - Wr.t0)) : 0;
  P.flags.dgN = (P.flags.dgN || 0) + 1; DGDEP = 0;
  if (!cur) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls)); say('주가 바뀌어서 이번 판은 이번 주 기록에 들지 않아요. 보랏빛 기둥으로 나가요', '#c9a8ff'); return; }
  if (!first) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls));
    if (dd === W.best && t && (!W.t || t < W.t)) { W.t = t; W.lv = P.lv; W.at = Date.now(); P.flags.dgW = W; wkrLoad(1); G.cut = { s: `깊이 ${dd} 새 기록 ${wkT(t)}`, c: '#ffd166', t: 0, boss: 1 }; say(`깊이 ${dd}를 더 빨리 깼어요(${wkT(t)}) · 같은 깊이에서는 빠른 시간이 위예요`, '#ffd166'); return; }
    say(`이번 주 굴 깊이 ${dd}를 다시 깼어요 · 큰 보상은 깊이마다 이번 주 한 번 · 다음 기록 깊이 ${wkTop(P)}`, '#c9a8ff'); return; }
  W.best = dd; W.t = t || 0; W.lv = P.lv; W.at = Date.now(); P.flags.dgW = W; wkrLoad(1);
  dgLoot(dd, nc, lv, fb, put); put(dgPrize(lv + 1, P, fb + 60));
  if (dd % 5 === 0) { let u = null; for (let i = 0; i < 400 && !u; i++) { const d = rollDrop(lv + 1, P.find + 2000, P.cls); if (d && d.u) u = d; } if (u) put(u); }
  G.cut = { s: `이번 주 굴 깊이 ${dd} 첫 클리어!`, c: '#ffd166', t: 0, boss: 1 };
  say(`이번 주 굴 깊이 ${dd} 첫 클리어! 굴지기 보상에 장비 하나 더${dd % 5 === 0 ? ', 전해진 장비까지' : ''}. 보랏빛 기둥으로 나가요`, '#ffd166'); }
/* 순위: 이번 주 상위 30을 3분에 한 번만 받아 둔다(서버가 안 되면 조용히 넘어감) */
const WKR = { at: 0, wk: '', v: null };
function wkrLoad(force) { if (!force && Date.now() - WKR.at < 180e3 || location.protocol === 'file:') return; WKR.at = Date.now();
  try { fetch('/api/skyrank?k=wk&d=0&lang=all').then(r => r.json()).then(j => { WKR.v = (j.list || []).map(r => ({ nick: String(r.nick || ''), cls: r.cls, v: +r.v || 0, t: +r.t || 0 })); WKR.wk = twWk(); if (PANEL === 'dgw') render(); }).catch(() => {}); } catch (e) {} }
/* 내 자리: 목록에서 내 줄(같은 이름·직업)은 빼고 내 기록으로 센다 */
function wkPos(P) { const W = wkWeek(P), L = WKR.v; if (!W.best || !L || WKR.wk !== twWk()) return null; let me = ''; try { me = localStorage.getItem('nr_nick') || ''; } catch (e) {}
  const mt = W.t || 1e9, oth = L.filter(r => !(r.nick === me && r.cls === P.cls)), up = oth.filter(r => r.v > W.best || r.v === W.best && (r.t || 1e9) < mt);
  return { n: up.length + 1, out: oth.length >= 30 && up.length >= oth.length, same: up.find(r => r.v <= W.best), near: up[up.length - 1] }; }
function wkHint(P) { const W = wkWeek(P); if (!W.best) return ''; const q = wkPos(P); if (!q) return '';
  if (q.n === 1) return '이번 주 1위';
  if (q.out) return `30위 밖 · 깊이 ${q.near.v + 1}면 30위 안`;
  if (q.same) return `${q.n}위 · 한 깊이 더 가면 ${esc(q.same.nick)} 추월`;
  return `${q.n}위 · 깊이 ${q.near.v + 1}면 ${esc(q.near.nick)} 추월`; }
const wkCuN = S => S.cu.map(k => DG_CU[k][0]).join(' · ');
const wkBestTxt = W => W.best ? `깊이 ${W.best}` : '아직 못 깼어요';
/* 다른 창에 끼워 넣는 한 줄(어둠 굴 입구 · 바람개비 표지 · 여정) */
function wkRow() { const P = G.P, S = wkSpec(), W = wkWeek(P), R = WK_RULE[S.rule]; wkrLoad(); const hn = W.best ? wkHint(P) : '';
  return `<div class="sk-row" style="border-top:1px solid rgba(201,168,255,.35);margin-top:6px;padding-top:6px"><div class="f"><b style="color:#c9a8ff">🕳 ${'이번 주 굴'}</b> <small>${CHX[S.src].n} · ${R[0]} ${R[1]}</small><br><small>${'이번 주 최고'} ${wkBestTxt(W)}${W.t ? ' · ' + wkT(W.t) : ''}${hn ? ' · ' + hn : ''}</small></div><button class="sk-b g" data-a="dgw">${'보기'}</button></div>`; }
/* 땅 띠: 장 색 + 장 우두머리 그림(ci_) + 저주 칩 */
const WK_CI = { boom: '💥', elite: '👑', fury: '😡', swift: '💨', many: '👥' };
function wkBanner(S) { const C = CHX[S.src], tn = C.tint || ['rgba(40,20,60,.6)', 'rgba(200,160,255,.5)'], bc = (C.boss && C.boss.col) || '#c9a8ff', k = JR_B[S.src];
  const chip = c => `<span title="${DG_CU[c][1]}" style="display:inline-block;white-space:nowrap;margin:2px 3px 0 0;padding:1px 7px;border-radius:999px;background:rgba(20,10,30,.6);border:1px solid #e0c8ff;color:#f0e4ff;font:700 11px system-ui">${WK_CI[c] || '☠'} ${DG_CU[c][0]}</span>`;
  return `<div style="display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:10px;background:linear-gradient(90deg,${tn[0]},rgba(30,16,40,.88) 55%,${tn[1]});border:1px solid ${bc}">`
    + `<img src="${IMG}ci_${k}.webp?v=__ASSETV__" alt="" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid ${bc};flex:none;background:#2a2018">`
    + `<div style="min-width:0;flex:1"><b style="color:#fff;font-size:14px;text-shadow:0 1px 2px #000">${C.n}</b><br>${S.cu.map(chip).join('')}</div></div>`; }
/* 이번 주 굴 창(휴대폰 844×390 한 화면) */
function wkHtml(X) { const P = G.P, S = wkSpec(), W = wkWeek(P), top = wkTop(P), RU = WK_RULE[S.rule]; wkrLoad(); WKDEP = Math.max(1, Math.min(top, WKDEP || top)); const dd = WKDEP, b = wkBase(P.lv), L = wkLv(dd, b), from = wkFrom();
  const hint = wkHint(P), pc = pcode(), cl = RKCLS();
  let h = `<div class="sk-bx sk-fit" style="max-width:780px">${X}<h3>🕳 ${'이번 주 어둠 굴'} <small style="font-size:12px;color:#8a7458">${'월요일마다 바뀌어요 · 모두 같은 굴'}</small></h3>`;
  h += `<div class="sk-two" style="grid-template-columns:1.1fr 1fr;gap:10px"><div>${wkBanner(S)}`;
  h += `<div style="margin:5px 0;padding:4px 8px;border-radius:8px;border:1px solid ${RU[3]};background:rgba(0,0,0,.28);font-size:12px;line-height:1.35"><b style="color:${RU[3]}">${RU[0]} ${'이번 주 규칙'} · ${RU[1]}</b><br><span style="color:#e8dcc8">${RU[2]}</span></div>`;
  h += `<div class="sk-row" style="flex-wrap:nowrap"><div class="f" style="min-width:0"><b style="white-space:nowrap">${`깊이 ${dd}`}</b> <small style="white-space:nowrap;color:#8a7458">/ ${top}</small><br><small style="white-space:nowrap;color:${P.lv + 2 < L ? '#d0402a' : '#8a7458'}">${`적 Lv ${L}`}</small> <small style="white-space:nowrap;color:${dd > W.best ? '#3a9a5a' : '#8a7458'}">${dd > W.best ? '🎁 ' + '첫 클리어 보상' : '이미 깬 깊이'}</small></div><button class="sk-b" data-a="wkd" data-k="-1">${'얕게'}</button><button class="sk-b" data-a="wkd" data-k="1">${'깊게'}</button></div>`;
  h += `<div class="sk-acts" style="margin-top:2px">${from ? `<button class="sk-b g" data-a="wkin">${`들어가기 · 깊이 ${dd}`}</button>` : `<button class="sk-b" disabled>${'굴·탑 밖에서 들어갈 수 있어요'}</button>`}<button class="sk-b" data-a="rank">🏆</button></div>`;
  h += `<p class="m" style="font-size:11px;margin:2px 0;color:#8a7458">${`깊이 1은 적 Lv ${b}(내 레벨 근처)에서 시작해 깊이마다 +3. 같은 깊이면 빨리 깬 사람이 위.`}</p></div><div>`;
  h += `<div class="sk-card" style="font-size:12.5px;padding:5px 8px;margin:0">${'내 기록'} <b style="color:#b0702a;font-size:15px">${wkBestTxt(W)}</b>${W.t ? ` <small>· ${wkT(W.t)}</small>` : ''}${hint ? `<br><small style="color:#c9a8ff;font-weight:700">${hint}</small>` : ''}${W.best ? '' : `<br><small style="color:#cbb89a">${'깊이 1부터 도전해 보세요'}</small>`}${pc ? '' : `<br><small style="color:#8a7458">${'🏆 순위에서 이름을 정하면 순위에 올라가요'}</small>`}</div>`;
  const Lr = WKR.v && WKR.wk === twWk() ? WKR.v.slice(0, 10) : null; let me = ''; try { me = localStorage.getItem('nr_nick') || ''; } catch (e) {}
  h += `<div style="font:800 12px system-ui;color:#e0bb72;margin:4px 0 1px">🏆 ${'이번 주 10위'}</div>`;
  if (!Lr) h += `<p class="m" style="font-size:11.5px;margin:0">${'순위를 불러오는 중…'}</p>`;
  else if (!Lr.length) h += `<p class="m" style="font-size:11.5px;margin:0">${'아직 아무도 못 깼어요. 첫 번째가 되어 보세요!'}</p>`;
  else h += '<div style="font-size:11.5px;line-height:1.45">' + Lr.map((r, i) => { const mine = r.nick === me && r.cls === P.cls;
    return `<div style="display:flex;gap:5px;align-items:baseline;${mine ? 'background:rgba(255,209,102,.2);border-radius:5px;' : ''}"><b style="width:16px;flex:none;text-align:right;color:${i < 3 ? '#d8a800' : '#8a7458'}">${i + 1}</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.nick)} <small style="color:#8a7458">${cl[r.cls] || ''}</small></span><b style="white-space:nowrap">${`깊이 ${r.v}`}</b><small style="width:36px;flex:none;text-align:right;color:#8a7458">${r.t ? wkT(r.t) : '—'}</small></div>`; }).join('') + '</div>';
  return h + '</div></div>' + TOAST + '</div>'; }

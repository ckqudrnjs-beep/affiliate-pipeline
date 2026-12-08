/* ---------- r37 ⑥ 업적·모으기 목표 ----------
   업적 58개(이야기·성장·날리기·엮기와 정령·우두머리·모으기·난이도·끝판). 판정은 이미 저장되는 값만 읽음(새 규칙 없음).
   - 저장: P.flags.ach {id: 얻은 시각}. 이 기기의 모든 직업 기록을 합쳐 보여 줌(도감과 같은 방식) → 한 직업에서 얻으면 다른 직업에도 조용히 옮겨 적음(보상은 처음 한 번).
   - 옛 저장: 처음 불러올 때(P.flags.achV 없음) 이미 이룬 업적을 알림 없이 다 주고 '지난 기록으로 업적 N개' 알림 한 번.
   - 보상: 바람 깃털(⑤ 소원) · 칭호 · 날개 빛깔 · 아주 작은 편의(업적 10개마다 좋은 물건 찾기 +2%, 최대 +10%). 힘은 거의 안 붙음.
   - 데스크톱(스팀) 빌드는 SkyHost.ach(id)가 있으면 그대로 넘김(docs/steam/build.md).
   - 창: 왼쪽 묶음 단추·칭호·날개 빛깔, 오른쪽 업적 카드(진행 막대). 휴대폰 844×390 한 화면(.sk-fit). */
const ACHG = [['story', '📜', '이야기'], ['grow', '🌱', '성장'], ['toss', '☁️', '날리기'], ['weave', '🌀', '엮기·정령'], ['boss', '👑', '우두머리'], ['col', '📖', '모으기'], ['diff', '🌩', '난이도'], ['end', '🏅', '끝판']];
const achC = () => cxSum();
const qDone = P => Object.values(P.q || {}).filter(q => q && q.s === 3).length;
const wvF = P => P.flags.wv || {};
const nestKills = () => { const C = achC(); let n = 0; for (const k in C.kills) if (MOBDEF[k] && MOBDEF[k].mini) n += C.kills[k]; return n; };
const allGear = P => [...Object.values(P.eq), ...P.inv, ...(P.stash || [])].filter(it => it && !it.g);
const ACH = [
  { id: 'c1', g: 'story', i: '🌼', n: '다시 부는 바람', d: '1장 우두머리를 쓰러뜨려요', v: P => P.flags.heron ? 1 : 0, need: 1, rw: { f: 1 } },
  { id: 'c2', g: 'story', i: '🌾', n: '다시 도는 풍차', d: '2장 우두머리를 쓰러뜨려요', v: P => P.flags.creaker ? 1 : 0, need: 1, rw: { f: 1 } },
  { id: 'c3', g: 'story', i: '⚓', n: '닻을 올려라', d: '3장 우두머리를 쓰러뜨려요', v: P => P.flags.rustship ? 1 : 0, need: 1, rw: { f: 1 } },
  { id: 'c4', g: 'story', i: '🌳', n: '뒤집힌 숲의 끝', d: '4장 우두머리를 쓰러뜨려요', v: P => P.flags.oldtree ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'c5', g: 'story', i: '🐋', n: '구름 고래의 노래', d: '5장 우두머리를 쓰러뜨려요', v: P => P.flags.whale ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'c6', g: 'story', i: '🏛', n: '옛 도읍의 문', d: '6장 우두머리를 쓰러뜨려요', v: P => P.flags.gatekeeper ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'c7', g: 'story', i: '🌬', n: '첫바람을 만나다', d: '7장 우두머리를 쓰러뜨려 이야기를 끝내요', v: P => P.flags.windlord ? 1 : 0, need: 1, rw: { f: 3, t: '첫바람의 벗' } },
  { id: 'q20', g: 'story', i: '🤝', n: '섬마다 부탁 하나', d: '이야기 의뢰 20개 끝내기', v: qDone, need: 20, rw: { f: 1 } },
  { id: 'q50', g: 'story', i: '📜', n: '일곱 섬의 심부름꾼', d: '이야기 의뢰 50개 끝내기', v: qDone, need: 50, rw: { f: 3, t: '일곱 섬의 심부름꾼' } },
  { id: 'lv10', g: 'grow', i: '🌱', n: '날개 돋는 중', d: '10레벨', v: P => P.lv, need: 10, rw: { f: 1 } },
  { id: 'lv40', g: 'grow', i: '🌲', n: '구름길 단골', d: '40레벨', v: P => P.lv, need: 40, rw: { f: 2 } },
  { id: 'lv60', g: 'grow', i: '⛰', n: '하늘이 좁다', d: '60레벨', v: P => P.lv, need: 60, rw: { f: 3, t: '높은 하늘 사람' } },
  { id: 'cls2', g: 'grow', i: '👥', n: '두 갈래 길', d: '두 직업을 20레벨까지', v: () => Object.values(achC().lv).filter(L => L >= 20).length, need: 2, rw: { f: 2 } },
  { id: 'cls5', g: 'grow', i: '🖐', n: '다섯 바람의 길손', d: '다섯 직업 모두 시작하기', v: () => Object.values(achC().lv).filter(L => L > 0).length, need: 5, rw: { f: 2, t: '다섯 바람의 길손' } },
  { id: 'en10', g: 'grow', i: '🔨', n: '대장간 단골', d: '장비 하나를 +10까지 강화', v: P => Math.max(0, ...allGear(P).map(it => it.en || 0)), need: 10, rw: { f: 3, t: '대장간 단골' } },
  { id: 'tame', g: 'grow', i: '🐾', n: '길들인 장비', d: '장비 하나 길들이기 끝내기(숨은 옵션 열기)', v: P => allGear(P).some(it => it.hid && it.tame >= TAME_N) ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 't1', g: 'toss', i: '💨', n: '첫 날리기', d: '적을 섬 밖으로 날려 보내요', v: P => P.flags.tossN || 0, need: 1, rw: { f: 1 } },
  { id: 't100', g: 'toss', i: '☁️', n: '백 걸음 밖으로', d: '한 번에 100m 날리기', v: P => P.flags.tossBest || 0, need: 100, rw: { f: 1 } },
  { id: 't200', g: 'toss', i: '🌤', n: '하늘 끝까지', d: '한 번에 200m 날리기', v: P => P.flags.tossBest || 0, need: 200, rw: { f: 2, c: 'snow' } },
  { id: 't300', g: 'toss', i: '🌠', n: '구름 너머로', d: '한 번에 300m 날리기', v: P => P.flags.tossBest || 0, need: 300, rw: { f: 3, t: '구름 너머 던지는 이' } },
  { id: 'tn500', g: 'toss', i: '📦', n: '바람 배달부', d: '모두 합쳐 500마리 날려 보내기', v: P => P.flags.tossN || 0, need: 500, rw: { f: 2 } },
  { id: 'tn3k', g: 'toss', i: '🌪', n: '섬 청소부', d: '모두 합쳐 3000마리 날려 보내기', v: P => P.flags.tossN || 0, need: 3000, rw: { f: 3, t: '섬 청소부' } },
  { id: 'ts5', g: 'toss', i: '✋', n: '다섯 번 잇달아', d: '연속 날리기 ×5', v: P => P.flags.tossStk || 0, need: 5, rw: { f: 1 } },
  { id: 'ts10', g: 'toss', i: '🔟', n: '열 바람 잇기', d: '연속 날리기 ×10', v: P => P.flags.tossStk || 0, need: 10, rw: { f: 3, t: '열 바람 잇는 이' } },
  { id: 'tstr', g: 'toss', i: '🎳', n: '무리째로', d: '한 무리를 모두 날려 보내기(스트라이크)', v: P => P.flags.tbStrike || 0, need: 1, rw: { f: 2 } },
  { id: 'wv1', g: 'weave', i: '🧵', n: '첫 엮기', d: '바람 엮기를 한 번 터뜨려요', v: P => Object.values(wvF(P)).reduce((a, b) => a + b, 0), need: 1, rw: { f: 1 } },
  { id: 'wv5', g: 'weave', i: '🕸', n: '다섯 바람 엮는 이', d: '바람 엮기 다섯 가지를 모두 터뜨리기', v: P => Object.keys(WVC).filter(k => wvF(P)[k] > 0).length, need: 5, rw: { f: 3, t: '다섯 바람 엮는 이', c: 'pine' } },
  { id: 'wv100', g: 'weave', i: '🎯', n: '손에 익은 엮기', d: '한 가지 엮기를 100번', v: P => Math.max(0, ...Object.values(wvF(P))), need: 100, rw: { f: 2 } },
  { id: 'sp5', g: 'weave', i: '🧚', n: '자라는 정령', d: '바람 정령 5단계', v: P => spOf(P).lv, need: 5, rw: { f: 1 } },
  { id: 'sp20', g: 'weave', i: '✨', n: '정령지기', d: '바람 정령 20단계', v: P => spOf(P).lv, need: 20, rw: { f: 3, t: '정령지기' } },
  { id: 'bf', g: 'boss', i: '👑', n: '보풀 왕관', d: '우두머리 보풀을 쓰러뜨려요', v: P => P.flags.boss ? 1 : 0, need: 1, rw: { f: 1 } },
  { id: 'all7', g: 'boss', i: '🏆', n: '일곱 섬의 은인', d: '일곱 장 우두머리를 모두 쓰러뜨리기', v: P => [1, 2, 3, 4, 5, 6, 7].filter(c => P.flags[JR_B[c]]).length, need: 7, rw: { f: 3, t: '일곱 섬의 은인', c: 'sun' } },
  { id: 'ns10', g: 'boss', i: '🪺', n: '둥지 걷기', d: '둥지지기 10마리(모든 직업 합쳐)', v: nestKills, need: 10, rw: { f: 1 } },
  { id: 'rb10', g: 'boss', i: '🏝', n: '떠도는 섬 사냥꾼', d: '떠도는 섬 우두머리 10번', v: rbSum, need: 10, rw: { f: 2 } },
  { id: 'wl2', g: 'boss', i: '🌩', n: '먹구름 속 첫바람', d: '먹구름 이상 난이도에서 7장 우두머리', v: P => P.flags.wk && P.flags.wk.windlord2 ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'cx25', g: 'col', i: '📖', n: '도감 첫 장', d: '적 도감 25%', v: () => Math.floor(achC().seen / Math.max(1, achC().kinds) * 100), need: 25, rw: { f: 1 } },
  { id: 'cx100', g: 'col', i: '📚', n: '하늘 도감지기', d: '적 도감 100%', v: () => Math.floor(achC().seen / Math.max(1, achC().kinds) * 100), need: 100, rw: { f: 4, t: '하늘 도감지기' } },
  { id: 'cxm5', g: 'col', i: '⭐', n: '숙련 다섯', d: '적 다섯 종을 100마리씩', v: () => achC().mast, need: 5, rw: { f: 2 } },
  { id: 'uq1', g: 'col', i: '🗡', n: '전해진 이야기', d: '전해진 장비 하나 찾기', v: () => achC().nu, need: 1, rw: { f: 1 } },
  { id: 'uq15', g: 'col', i: '🗃', n: '이야기 모으는 이', d: '전해진 장비 15개 찾기', v: () => achC().nu, need: 15, rw: { f: 3 } },
  { id: 'uqa', g: 'col', i: '🏺', n: '모든 이야기', d: '전해진 장비를 모두 찾기', v: () => achC().nu, need: () => achC().uqn, rw: { f: 6, t: '이야기 지기' } },
  { id: 'gr1', g: 'col', i: '✸', n: '꿈 한 조각', d: '꿈의 장비 하나 찾기', v: grailN, need: 1, rw: { f: 2 } },
  { id: 'gr8', g: 'col', i: '🌟', n: '꿈을 모은 이', d: '꿈의 장비 여덟 개 모두', v: grailN, need: 8, rw: { f: 6, t: '꿈을 모은 이' } },
  { id: 'set', g: 'col', i: '🧩', n: '한 벌 차림', d: '한 벌 장비를 모두 갖춰 입기', v: P => Object.entries(setCount(P)).some(([k, n]) => SETS[k] && n >= SETS[k].parts.length) ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'rw', g: 'col', i: '🔤', n: '말씀이 깨어나다', d: '새김돌로 말씀이 깃든 장비를 입기', v: P => Object.values(P.eq).some(it => it && !it.g && runeWord(it)) ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'brd', g: 'col', i: '🧭', n: '꽉 찬 나침반', d: '나침반판 19칸을 모두 채우기', v: P => (P.board || []).filter(Boolean).length, need: 19, rw: { f: 2 } },
  { id: 'd1', g: 'diff', i: '🌥', n: '먹구름을 걷다', d: '먹구름 난이도에서 이야기 끝내기', v: P => dClr(P) >= 1 ? 1 : 0, need: 1, rw: { f: 2 } },
  { id: 'd2', g: 'diff', i: '⛈', n: '폭풍을 뚫고', d: '폭풍 난이도에서 이야기 끝내기', v: P => dClr(P) >= 2 ? 1 : 0, need: 1, rw: { f: 3 } },
  { id: 'd3', g: 'diff', i: '⚡', n: '천둥 속에서', d: '천둥 난이도에서 이야기 끝내기', v: P => dClr(P) >= 3 ? 1 : 0, need: 1, rw: { f: 3 } },
  { id: 'd4', g: 'diff', i: '🌪', n: '회오리 눈', d: '회오리 난이도에서 이야기 끝내기', v: P => dClr(P) >= 4 ? 1 : 0, need: 1, rw: { f: 4 } },
  { id: 'd5', g: 'diff', i: '🌬', n: '큰바람을 다스리다', d: '큰바람 난이도에서 이야기 끝내기', v: P => dClr(P) >= 5 ? 1 : 0, need: 1, rw: { f: 6, t: '큰바람을 다스린 이' } },
  { id: 'tw10', g: 'end', i: '🗼', n: '탑 꼭대기를 보다', d: '끝없는 바람탑 10층', v: P => P.flags.twMax || 0, need: 10, rw: { f: 2 } },
  { id: 'tw30', g: 'end', i: '🏯', n: '구름 위 탑지기', d: '끝없는 바람탑 30층', v: P => P.flags.twMax || 0, need: 30, rw: { f: 4, t: '구름 위 탑지기' } },
  { id: 'dg5', g: 'end', i: '🕳', n: '어둠 속으로', d: '어둠 굴 깊이 5', v: P => P.flags.dgD || 0, need: 5, rw: { f: 2 } },
  { id: 'dg10', g: 'end', i: '🌑', n: '굴 밑바닥', d: '어둠 굴 깊이 10', v: P => P.flags.dgD || 0, need: 10, rw: { f: 4 } },
  { id: 'wk10', g: 'end', i: '📅', n: '이번 주의 바람', d: '이번 주 굴 깊이 10', v: wkMaxOf, need: 10, rw: { f: 3 } },
  { id: 'dq10', g: 'end', i: '🗓', n: '하루하루', d: '하루 의뢰 10개 받기', v: P => r37F(P).dq || 0, need: 10, rw: { f: 2 } },
  { id: 'lad10', g: 'end', i: '🥉', n: '하늘 등급 10', d: '하늘 등급 10', v: P => ladRank(P), need: 10, rw: { f: 3 } },
  { id: 'lad30', g: 'end', i: '🥇', n: '하늘 끝 사다리', d: '하늘 등급 30(모든 칸)', v: P => ladRank(P), need: 30, rw: { f: 6 } }];
const achNeed = a => typeof a.need === 'function' ? a.need() : a.need;
const achV = (a, P) => { try { return a.v(P) || 0; } catch (e) { return 0; } };
/* 이 기기의 모든 직업에서 얻은 업적 합치기(3초마다 한 번) */
function achUnion() { const P = G && G.P; if (R37.acc && G && G.t - R37.accT < 3) return R37.acc; const U = Object.assign({}, P && P.flags.ach);
  for (const c of CX_CLS) { if (P && P.cls === c) continue; let S = null; try { S = JSON.parse(localStorage.getItem('sky_' + c) || 'null'); } catch (e) {} const A = S && S.flags && S.flags.ach; if (A) for (const k in A) if (!U[k]) U[k] = A[k]; }
  R37.acc = U; R37.accT = G ? G.t : 0; return U; }
const achCount = () => { const U = achUnion(); return ACH.filter(a => U[a.id]).length; };
const achBonus = () => Math.min(10, Math.floor(achCount() / 10) * 2);
{ const f = codexMods; codexMods = function (P, m) { f.apply(this, arguments); try { if (G && G.P && P.cls === G.P.cls) { const b = achBonus(); if (b) m.find = (m.find || 0) + b; } } catch (e) {} }; }
function achCheck(silent) { const P = G.P, A = P.flags.ach || (P.flags.ach = {}), U = achUnion(), got = []; let fth = 0, b0 = achBonus();
  for (const a of ACH) { if (A[a.id]) continue; if (U[a.id]) { A[a.id] = U[a.id]; continue; } if (achV(a, P) < achNeed(a)) continue;
    A[a.id] = Date.now(); got.push(a); fth += a.rw.f || 0; try { if (window.SkyHost && SkyHost.ach) SkyHost.ach(a.id); } catch (e) {} }
  if (P.flags.achV !== 1) P.flags.achV = 1;
  if (!got.length) return; R37.acc = null; if (fth) fthAdd(fth, 1);
  if (silent) r37Toast('🎖', `지난 기록으로 업적 ${got.length}개를 받았어요`, `🪶 ${`바람 깃털 ${fth}개`} · ${'메뉴 → 업적'}`);
  else for (const a of got) r37Toast(a.i, `업적 · ${a.n}`, achRwTxt(a.rw));
  if (!silent) sfx('lvl'); if (achBonus() !== b0) calc(P); save(); }
function achRwTxt(rw) { const L = []; if (rw.f) L.push(`🪶 ${rw.f}`); if (rw.t) L.push(`🏷 「${rw.t}」`); if (rw.c) { const T = R37T.find(t => t.k === rw.c); if (T) L.push(`🎨 ${T.n}`); } return L.join(' · '); }
/* ---- 창 ---- */
function achHtml(X) { const P = G.P, U = achUnion(), n = achCount(), g = R37.g, L = ACH.filter(a => g === 'all' || a.g === g), b = achBonus();
  let h = `<div class="sk-bx sk-fit r37w" style="max-width:940px">${X}<h3>🎖 ${`업적 ${n}/${ACH.length}`} <small style="font-size:12px;color:#8a7458">${'이 기기의 모든 직업 기록을 합쳐요'}</small></h3><div class="sk-two r37two r37aw"><div>`;
  h += `<div class="r37bar" style="height:9px"><b style="width:${Math.round(n / ACH.length * 100)}%;background:#ffd166"></b></div><div class="r37fth" style="margin:2px 0 5px">🪶 ${`바람 깃털 ${fthN(P)}개`} · ${`업적 10개마다 좋은 물건 찾기 +2% (지금 +${b}%)`}</div>`;
  h += '<div class="r37gb">' + [['all', '🎖', '모두']].concat(ACHG).map(([k, ic, nm]) => { const T = ACH.filter(a => k === 'all' || a.g === k), d = T.filter(a => U[a.id]).length;
    return `<button class="sk-b${g === k ? ' p' : ''}" data-a="r37g" data-k="${k}"><i>${ic}</i> ${nm} <small>${d}/${T.length}</small></button>`; }).join('') + '</div>';
  const ts = r37Titles(P), tn = r37Tints(P);
  h += `<h4>🏷 ${'칭호'} <small style="color:#8a7458">${'캐릭터 창 이름 밑에 보여요'}</small></h4><div class="r37ch">` + (ts.length ? ts.map(([k, t]) => `<button class="sk-b${P.flags.ttl === k ? ' p' : ''}" data-a="r37ttl" data-k="${P.flags.ttl === k ? '' : k}">${esc(t)}</button>`).join('') : `<small class="m">${'업적·하늘 등급에서 얻어요'}</small>`) + '</div>';
  h += `<h4>🎨 ${'날개 빛깔'} <small style="color:#8a7458">${'날개(40레벨~)에 물을 들여요 · 겉모습만'}</small></h4><div class="r37ch">` + (tn.length ? tn.map(T => `<button class="sk-b${P.flags.wtint === T.k ? ' p' : ''}" data-a="r37tn" data-k="${P.flags.wtint === T.k ? '' : T.k}"><i style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${T.c};vertical-align:-1px;border:1px solid #0006"></i> ${T.n}</button>`).join('') : `<small class="m">${'아직 없어요'}</small>`) + '</div>';
  h += `<div class="sk-acts" style="margin-top:4px"><button class="sk-b" data-a="r37lad">🏅 ${'하늘 등급'}</button></div></div><div><div class="r37al">`;
  h += L.map(a => { const on = !!U[a.id], nd = achNeed(a), v = Math.min(achV(a, P), nd);
    return `<div class="r37a${on ? ' on' : ''}"><span>${on ? a.i : '🔒'}</span><div><b>${a.n}</b><small>${a.d}</small>${on ? `<em>✓ ${achRwTxt(a.rw)}</em>` : `<div class="r37bar"><b style="width:${Math.round(v / Math.max(1, nd) * 100)}%;background:#9fc4e0"></b></div><em>${v}/${nd} · ${achRwTxt(a.rw)}</em>`}</div></div>`; }).join('');
  return h + '</div></div></div>' + TOAST + '</div>'; }
const R37CSS3 = '.sk-pn .r37aw{grid-template-columns:minmax(240px,.85fr) 1.7fr}.sk-pn .r37gb{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px}.sk-pn .r37gb .sk-b{margin:0;padding:3px 4px;font-size:11.5px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sk-pn .r37gb small{display:block;font-size:10px;opacity:.8}.sk-pn .r37gb i{font-style:normal}'
  + '.sk-pn .r37ch{display:flex;flex-wrap:wrap;gap:3px}.sk-pn .r37ch .sk-b{margin:0;padding:3px 8px;font-size:11.5px}.sk-pn .r37w h4{margin:6px 0 3px}'
  + '.sk-pn .r37al{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:4px}.sk-pn .r37a{display:flex;gap:6px;align-items:flex-start;border-radius:9px;padding:4px 6px;background:rgba(0,0,0,.25);border:1.5px solid rgba(255,255,255,.12);color:#bfae94;line-height:1.25}'
  + '.sk-pn .r37a>span{font-size:20px;flex:none;width:24px;text-align:center}.sk-pn .r37a>div{min-width:0;flex:1}.sk-pn .r37a b{display:block;font-size:12.5px;color:#e8dcc8}.sk-pn .r37a small{display:block;font-size:11px}.sk-pn .r37a em{display:block;font-style:normal;font-size:10.5px;color:#9fc4e0}.sk-pn .r37a .r37bar{height:5px;margin:2px 0 1px}'
  + '.sk-pn .r37a.on{background:rgba(255,209,102,.14);border-color:#e0bb72;color:#e8d8b8}.sk-pn .r37a.on b{color:#ffd98a}.sk-pn .r37a.on em{color:#b8e0a0}'
  + '@media (max-height:560px){.sk-pn .r37gb i{display:none}.sk-pn .r37gb .sk-b{font-size:11px;padding:2px 3px}.sk-pn .r37aw{grid-template-columns:minmax(210px,.8fr) 1.8fr}.sk-pn .r37al{grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:3px}.sk-pn .r37a{padding:3px 5px}.sk-pn .r37a>span{font-size:16px;width:20px}.sk-pn .r37a b{font-size:11.5px}.sk-pn .r37a small{font-size:10px}.sk-pn .r37a em{font-size:9.5px}.sk-pn .r37w h4{margin:4px 0 2px;font-size:12px}}';
/* 시험 도구(#skydebug): skyshot/r37/*.js */
if (/skydebug/.test(location.hash)) window.__r37 = { R37, LADR, ACH, ladRank, ladClaim, ladClaimN, achCheck, achUnion, achCount, wishCall, dropWhere, upw: () => UPW, R37OFF, r37Toast, fthAdd, chUniq: (c, l) => chUniq(c, l), rollUniq: (l, c) => rollUniq(l, c), uniq: () => UNIQ };

/* ---------- 오늘의 날리기 도전 링크 (12/7 r19 viral '오늘의 섬에서 87m를 넘겨 보세요') ----------
   주소 경로는 그대로 두고 해시만 붙인다: …/sky.html#toss=87 (숫자 하나뿐, 이름·기기 같은 개인 정보 없음. 애드센스 규칙: 주소 경로 바꾸지 않음).
   그 링크로 열면 시작할 때 작은 알약 '친구 기록 87m 넘기기'가 뜨고, 오른쪽 위 할 일 줄에 오늘 최고(P.flags.td)와 남은 거리가 보인다.
   오늘 날리기 최고가 그 기록을 넘으면 '넘었어요!' 알약. 도전은 P.flags.tch {d, day, beat} — 그날(KST)만.
   링크 만들기: tossChallengeUrl(d) (다른 코드도 부를 수 있음). 순위 창 '날리기 오늘' 칸과 여정 창에 '도전 링크 복사' 단추. */
const TCH = { d: 0, init: 0, pill: null };
{ const m = /(?:^|[#&?])toss=(\d{1,4})(?![\d])/.exec(location.hash || ''); if (m) TCH.d = clamp(+m[1] || 0, 0, 9999); }
function tossChallengeUrl(d) { d = Math.round(+d || 0); const base = location.origin + location.pathname; return d > 0 ? `${base}#toss=${Math.min(9999, d)}` : base; }
function tchNow() { const P = G && G.P; if (!P) return null; const C = P.flags.tch; return C && C.day === kstDay() && C.d > 0 ? C : null; }
const tchBest = () => { const T = G.P.flags.td; return T && T.day === kstDay() ? T.best || 0 : 0; };
function tchPill(s, s2, gold) { TCH.pill = { s, s2, gold, dur: gold ? 5000 : 8000, left: gold ? 5000 : 8000, at: 0 }; } /* 보이는 동안만 시간이 줄어듦(창이 떠 있으면 기다림) */
/* 게임이 처음 돌 때 한 번: 링크로 들어왔으면 오늘 도전으로 적어 둔다(오늘 이미 넘었다면 바로 넘은 상태) */
function tchInit() { if (!G || !G.P || TCH.init === G.P) return; TCH.init = G.P; /* 캐릭터를 바꾸면 그 캐릭터에도 한 번 */ const P = G.P, day = kstDay();
  if (TCH.d > 0) { const C = P.flags.tch; if (!C || C.day !== day || C.d !== TCH.d) P.flags.tch = { d: TCH.d, day, beat: tchBest() > TCH.d ? 1 : 0 }; }
  const C = tchNow(); if (C && !C.beat) tchPill(`친구 기록 ${C.d}m 넘기기`, tchBest() ? `적을 섬 끝에서 날려 보내요 · 오늘 최고 ${tchBest()}m` : '적을 섬 끝에서 날려 보내요'); }
/* 오늘 최고(4za-tossb tbOnToss가 고침)가 도전을 넘었는지 화면 그릴 때마다 본다(숫자 비교 하나라 가벼움) */
function tchCheck() { const C = tchNow(); if (C && !C.beat && tchBest() > C.d) { C.beat = 1; tchPill(`친구 기록 ${C.d}m를 넘었어요!`, `오늘 최고 ${tchBest()}m · 순위 창에서 도전 링크를 보내요`, 1); } }
/* 할 일 줄: 도전이 있으면 그 줄을 먼저 */
{ const f = tdTrack; tdTrack = function () { const C = tchNow(); if (!C) return f.apply(this, arguments); const b = tchBest();
    if (C.beat) return [`친구 기록 ${C.d}m 넘음 ✓`, `오늘 최고 ${b}m`]; return [`친구 기록 ${C.d}m 넘기기`, b ? `오늘 최고 ${b}m · ${C.d - b + 1}m 더` : '적을 섬 끝에서 날려 보내요']; }; }
/* 알약: 위 가운데(메뉴 띠 아래), 글씨 둘. 큰 날리기 장면·창·등장 장면 동안은 안 그림(옅은 글씨 남기지 않음) */
function tchDraw() { const Pl = TCH.pill; if (!Pl) return; const now = performance.now(), dt = Pl.at ? Math.min(100, now - Pl.at) : 0; Pl.at = now; if (PANEL || G.ci || (typeof TOSS !== 'undefined' && TOSS.hud) || G.noHud || G.trans) return;
  Pl.left -= dt; if (Pl.left <= 0) { TCH.pill = null; return; }
  const { cw, ch } = lay, s = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) * optUi(), tch = TOUCH.on, f1 = Math.round(14 * s), f2 = Math.round(10.5 * s);
  x.save(); x.font = `800 ${f1}px system-ui`; const w1 = x.measureText(Pl.s).width; x.font = `600 ${f2}px system-ui`; const w2 = x.measureText(Pl.s2).width, W = Math.max(w1 + 30 * s, w2) + 26 * s, H = f1 + f2 + 16 * s;
  const X = cw / 2 - W / 2, Y = Math.round((tch ? 52 : 92) * s), A = clamp(Pl.left / 400, 0, 1) * clamp((Pl.dur - Pl.left) / 250, 0, 1);
  if (A < .98) x.translate(0, -(1 - A) * 10); /* 나타날 땐 위에서 내려오고, 사라질 땐 위로 — 반투명으로 남지 않게 짧게 */
  x.fillStyle = Pl.gold ? '#ffd166' : 'rgba(30,24,18,.88)'; rr(X, Y, W, H, H / 2); x.fill(); x.lineWidth = 2; x.strokeStyle = Pl.gold ? '#3a2410' : '#ffd166'; x.stroke();
  x.textAlign = 'center'; x.font = `800 ${f1}px system-ui`; x.fillStyle = Pl.gold ? '#3a2410' : '#ffd166'; x.fillText((Pl.gold ? '🏆 ' : '🎯 ') + Pl.s, cw / 2, Y + 6 * s + f1 * .9);
  x.font = `600 ${f2}px system-ui`; x.fillStyle = Pl.gold ? '#5a3a14' : '#ffffff'; x.fillText(Pl.s2, cw / 2, Y + 9 * s + f1 + f2 * .9); x.restore(); }
{ const f = hud; hud = function () { tchInit(); tchCheck(); const r = f.apply(this, arguments); if (G && G.P) tchDraw(); return r; }; }
/* 링크 복사 단추(순위 창 '날리기 오늘' · 여정 창) */
function tchBtn() { const b = G && G.P ? tchBest() : 0;
  return b ? `<div class="sk-row" style="gap:6px;flex-wrap:wrap"><button class="sk-b g" data-tch="copy" data-d="${b}">📋 친구에게 도전 보내기 · ${b}m</button><small style="color:#8a7458">링크에는 거리만 담겨요</small></div>`
    : `<p class="m" style="font-size:11.5px;margin:4px 0">🎯 오늘 날린 기록이 생기면 친구에게 '내 기록 넘기기' 링크를 보낼 수 있어요</p>`; }
function tchCopy(d) { const u = tossChallengeUrl(d), txt = `오늘의 섬에서 ${d}m를 넘겨 보세요! ${u}`;
  const done = () => toast('도전 링크를 복사했어요 · 붙여 넣어 보내요'), fail = () => { try { if (navigator.share) { navigator.share({ text: txt }).catch(() => {}); return; } } catch (e) {} toast(u); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fail); else fail(); }
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-tch]'); if (!t || !G) return; if (t.dataset.tch === 'copy') tchCopy(+t.dataset.d || 0); });
{ const f = rankHtml; rankHtml = function () { const h = f.apply(this, arguments); if (RK.k !== 'td') return h; const C = tchNow(), i = h.indexOf('<div style="margin:0 -3px 4px">');
    const add = (C ? `<p class="m" style="font-size:11.5px;margin:2px 0">🎯 ${C.beat ? `친구 기록 ${C.d}m 넘음 ✓` : `친구 기록 ${C.d}m 넘기기`}</p>` : '') + tchBtn(); return i < 0 ? h + add : h.slice(0, i) + add + h.slice(i); }; }
{ const f = jrHtml; jrHtml = function () { const h = f.apply(this, arguments), i = h.lastIndexOf('<div style="margin-top:8px">'); if (i < 0 || PCV.sel != null || h.indexOf('data-a="x"', i) < 0) return h;
    return h.slice(0, i) + `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">🎯 날리기 도전</div>` + tchBtn() + h.slice(i); }; }

/* ---------- run3c 합치기: 3단계-가 싸움·장비(run3a) + 화면 한 벌(run3b)이 서로 모른 채 만들어진 것을 한 화면으로 ----------
   (1) 우두머리 띠는 하나: run3a의 넓은 띠(이름·단계 눈금)를 ui9 말투로(4zzh-boss3 rn3BossBar), 그리기는 draw 맨 끝에서 — 늦은 이름표·큰 띠·날리기 글씨가 못 덮게.
       ui9의 위쪽 보스 띠(u9BossBar)는 판 우두머리를 건너뜀(띠 둘 방지).
   (2) 알림 정리(ui9 '안내는 한 번에 하나')를 run3a의 새 글씨에도: '빈틈!'·'휘청!'·'아슬!'은 같은 말 간격·한 번에 둘까지, 보스 카드·큰 띠 동안 안 띄움.
       하늘길 첫 싸움 키 안내는 큰 띠·보스 카드·다른 알림·창이 없을 때까지 기다렸다 한 번.
   (3) 처음 화면: 하늘길이 잠긴 직업 칸에 '하늘길: 깃털 n' 한 줄.
   (4) 싸움 중 다시 열기로 점수 불리기 막기: 같은 싸움을 다시 하면 이미 센 날리기 점수만큼은 다시 안 셈(그 위로 더 날린 것만).
   끄개: __sky.run3c().off = 1 */
const RC3 = { off: 0, hint: null, last: {}, W: { '빈틈!': .7, '휘청!': .5, '아슬!': 2.2 } };
/* ---- (1) 우두머리 띠 ---- */
{ const f = u9Boss; u9Boss = function () { const b = f.apply(this, arguments); return b && b.r3B && rn3On() ? null : b; }; }
{ const f = draw; draw = function () { const r = f.apply(this, arguments); const m = RN3.barM; RN3.barM = null;
  if (m && G && G.P && !G.noHud && rn3On() && !m.dead && !PANEL && !(G.ci && G.ci.who === 'bi')) { const { dpr } = lay; x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; try { rn3BossBar(m); } finally { x.restore(); } }
  return r; }; }
/* ---- (2) 알림 정리 ---- */
function rc3Txt() { if (!G || !G.txt) return; const now = performance.now() / 1000; let live = 0;
  for (let i = 0; i < G.txt.length; i++) { const t = G.txt[i], w = RC3.W[t.s]; if (w == null) continue;
    if (t.rc3) { if (t.t < .8) live++; continue; } t.rc3 = 1;
    const busy = G.ci || G.cut && G.cut.t < 1.25 || PANEL, last = RC3.last[t.s] || -9;
    if (busy || now - last < w || live >= 2) { G.txt.splice(i--, 1); continue; }
    RC3.last[t.s] = now; live++; } }
{ const f = update; update = function () { const r = f.apply(this, arguments); if (!RC3.off && G && RN.on && G.run) { try { rc3Txt(); rc3Hint(); } catch (e) {} } if (DEBUG && window.__sky && !window.__sky.run3c) window.__sky.run3c = () => RC3; return r; }; }
/* 첫 싸움 키 안내: 4zzj가 1.2초 뒤 바로 띄우던 것을 여기서 맡음 */
{ const f = rnFight; rnFight = function (n) { const S = RN.S, want = !RC3.off && !RN.sim && S && S.f === 0 && !S.kbTip && !TOUCH.on; if (want) S.kbTip = 1; const r = f.apply(this, arguments);
  if (want) { const mv = OPT.wasd && !KB3.map.u ? 'W A S D' : ['u', 'l', 'd', 'r'].map(a => kb3Name(kb3Key(a))).join(' ');
    RC3.hint = { t0: G.t, txt: `이동 ${mv} · 공격 ${kb3Name(kb3Key('atk'))}(또는 오른쪽 클릭) · 구르기 ${kb3Name(kb3Key('dodge'))} · 궁극 ${kb3Name(kb3Key('ult'))} · 키 바꾸기는 메뉴 ≡` }; }
  return r; }; }
function rc3Hint() { const H = RC3.hint; if (!H) return; const R = RN.room; if (!R || R.done || G.t - H.t0 > 14) { RC3.hint = null; return; }
  if (G.t - H.t0 < 1.2 || G.ci || G.cut && G.cut.t < 1.3 || PANEL || TOSS.hud || G.msg && G.msg.length) return; RC3.hint = null; say(H.txt, '#ffe6a8', 1); }
/* ---- (3) 처음 화면: 잠긴 직업 ---- */
{ const f = title; title = function () { const r = f.apply(this, arguments); try { if (!RN3.off && panel) { const M = rn3Meta();
    panel.querySelectorAll('.sk-cl[data-cls]').forEach(c => { const lk = RN3LOCK_C[c.dataset.cls]; if (!lk || rn3Un(M, lk) || c.querySelector('.rn3-lk')) return; const U = RN3UN.find(u => u.id === lk); if (U) c.insertAdjacentHTML('beforeend', `<span class="rn3-lk">${esc(`하늘길: 깃털 ${U.at}`)}</span>`); });
    /* 깃털·하늘 계단 줄은 단추 줄 밑 한 줄로(단추 줄 안에서 줄 바꿈하면 '이 직업으로 시작'이 두 줄 높이로 늘어났음) */
    const mt = panel.querySelector('.rn-entry .rn3-meta'), row = panel.querySelector('.sk-title .u9act'); if (mt && row) { mt.classList.add('rc3row'); row.after(mt); } } } catch (e) {} return r; }; }
/* ---- (4) 다시 열기 점수 ---- */
{ const f = rnFight; rnFight = function (n) { const S = RN.S; if (S && !RN.sim && !RC3.off && n) { const k = `${S.f}:${n.id}`; if (S.fs && S.fs.k === k) { S.fs.cap = Math.max(S.fs.cap || 0, S.fs.now || 0); S.fs.now = 0; } else S.fs = { k, now: 0, cap: 0 }; } return f.apply(this, arguments); }; }
{ const f = rnBurstEnd; rnBurstEnd = function () { const S = RN.S, F = S && S.fs; if (!S || !F || RN.sim || RC3.off || !RN.room || S.done) return f.apply(this, arguments);
  const s0 = S.score, sb = S.sb, t0 = sb ? sb.toss : 0, r = f.apply(this, arguments), d = S.score - s0;
  if (d > 0) { const n0 = F.now; F.now += d; const cr = Math.max(0, F.now - F.cap) - Math.max(0, n0 - F.cap); if (cr < d) { S.score = s0 + cr; if (sb) sb.toss = t0 + cr; if (RN.bu) RN.bu.pts = cr; rnSave(); } }
  return r; }; }
/* ---- (5) 2·3층은 2·3장 땅을 빌리는데, 그 땅의 어둠 굴 입구 안내('근처에 어둠 굴이 있어요')가 하늘길 우두머리 위에 떴음 → 판 안에서는 굴 입구를 안 봄 ---- */
{ const f = dgTick; dgTick = function () { if (G && G.run) return; return f.apply(this, arguments); }; }

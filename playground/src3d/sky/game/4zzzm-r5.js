/* 4zzzm-r5.js — 12/15 r5 '이야기 목표 칸' 비평 고침(끄개 #skydebug-r5off, 시험 손잡이 __sky.r5()).
   ① 이야기 싸움이 끝나면 그 인물의 맺음 한 줄(이룸/놓침)과 답례 금화, 보상 창은 이야기 이름으로. 우두머리 앞 맺음 줄은 그 부탁을 이룬 층에서만.
   ② 끝 화면에 '이번 판에 들어준 부탁' 줄.
   ③ 휴대폰: 위 상태 줄은 진행 숫자만(목표 이름은 둘째 줄), 단추 왼쪽 끝을 안 넘게. 두 줄 알림 줄 간격을 글씨 바닥(12px)에 맞춤. 판 창 단추 44px.
   적 수·피해·점수 규칙은 그대로. 답례 금화만 새로(15 + 10×층, 이룬 때만). */
const R5 = { off: /r5off/.test(location.hash), GOLD: [15, 25, 35] };
{ const L = { dlme: [['씨앗이 저 멀리까지 갔어. 내년엔 저기도 꽃밭이겠군.', '씨앗이 발밑에 떨어졌네. 괜찮아, 여기도 땅은 땅이지.'], ['우물이 무사하군. 차는 언제든 마시러 오게.', '우물 둘레가 좀 갉혔어. 그래도 물은 나오니 됐네.']],
    sol: [['이번엔 네가 다리의 이야기를 새로 썼어.', '이야기 속 이음꾼도 처음엔 놓쳤다더군.'], ['길목이 훤하네. 금화값은 했지?', '길목에 아직 몇 녀석 남았어. 돌아가는 길도 길이지.']],
    dae: [['날개가 저리 잘 도는 건 오랜만이야.', '바람이 좀 헛돌았군. 날개는 내가 마저 손보지.'], ['한 마리도 안 놓쳤군! 기름통은 무사해.', '몇 마리는 기름통을 핥고 갔어. 뭐, 다시 짜면 되지.']],
    erle: [['물건이 멀쩡해! 다음엔 싸게 줄게.', '수레가 좀 갉혔네. 외상에 달아 둘게.'], ['봤지? 밀면 그냥 날아간다니까.', '생각보다 안 날아가네. 내 눈대중이 틀렸나.']],
    datj: [['바람길을 제대로 탔군. 배들도 따라오겠어.', '바람길이 엇나갔어. 줄은 내가 다시 맬게.'], ['다 잡았군! 그물 구멍은 오늘 밤에 꿰매지.', '몇 마리는 바다로 갔어. 그물부터 고쳐야겠군.']] };
  for (const id in L) L[id].forEach((p, i) => { const t = STY.T[id] && STY.T[id][i]; if (t) { t.ok = p[0]; t.no = p[1]; } }); }
/* ① 맺음: 싸움이 끝날 때(보상 창을 그리기 전) 판에 적어 둠 */
{ const f = rnAfterFight; rnAfterFight = function () { try { const R = RN.room, S = RN.S, n = R && R.n, o = n && n.obj; if (S && R && !R.r5d && !(!RN2.off && !RN.sim && PANEL && PANEL !== 'run')) /* 다른 창이 열려 있으면 안쪽(run2)이 250ms 뒤 다시 부름 → 싸움마다 한 번만(답례 금화가 되풀이 들어갔음) */ { R.r5d = 1; S.styRes = null; /* 앞 싸움 맺음이 저장에 남아 다음 보상 창에 또 뜨지 않게 */
      if (!R5.off && !STY.off && R.obj && o && o.st && o.sid) { const t = STY.T[o.sid] && STY.T[o.sid][o.si], ok = R.obj.ok ? 1 : 0, g = ok ? R5.GOLD[S.f] || 15 : 0;
      if (t) { (Array.isArray(S.styD) ? S.styD : (S.styD = [])).push({ w: o.who, n: o.sn || o.n, ok }); (S.styB || (S.styB = {}))[S.f] = ok ? t.bs : null; if (g) S.gold += g; S.styRes = { w: o.who, n: o.sn || o.n, ln: ok ? t.ok : t.no, ok, g, pk: o.pk }; } } } } catch (e) { console.warn(e); }
    return f.apply(this, arguments); }; }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments); try { const U = RN.ui, S = RN.S; if (R5.off || !U || !S) return r; r5Css();
      if (U.k === 'reward' && !U.rp && S.styRes && typeof S.styRes.w === 'string' && typeof S.styRes.ln === 'string' && !panel.querySelector('.r5-fin')) { const Q = S.styRes, res = panel.querySelector('.rg-res'), O = S.rgRes && RGO[S.rgRes.k];
        if (res) res.textContent = Q.ok ? `${RGL.done}: ${Q.n}${O && O.tn ? ' · ' + O.tn : ''}` : `${RGL.fail}: ${Q.n}`;
        const h = `<div class="r5-fin ${Q.ok ? 'ok' : 'no'}"><b>${rnEsc(Q.w)}</b><span>「${rnEsc(Q.ln)}」</span>${+Q.g > 0 ? `<i>${rnEsc(`답례 금화 +${Q.g}`)}</i>` : ''}</div>`;
        const at = res || panel.querySelector('.rn > .rn-sub'); if (at) at.insertAdjacentHTML('afterend', h); } } catch (e) { console.warn(e); } return r; }; }
{ const f = rnAct; rnAct = function (a) { const U = RN.ui; if (a === 'pick' && U && U.k === 'reward' && !U.rp && RN.S) RN.S.styRes = null; return f.apply(this, arguments); }; }
/* 부탁 싸움 도중 쓰러진 판: 판이 끝나기 전에(rnEnd 가 RN.room 을 비움) '놓침'으로 적어 둠 */
{ const f = rnEnd; rnEnd = function () { try { const R = RN.room, S = RN.S, o = R && !R.r5d && R.n && R.n.obj; if (!R5.off && S && !S.done && !RN.sim && o && o.st && typeof o.who === 'string') { R.r5d = 1; (Array.isArray(S.styD) ? S.styD : (S.styD = [])).push({ w: o.who, n: o.sn || o.n, ok: 0 }); } } catch (e) { console.warn(e); } return f.apply(this, arguments); }; }
/* ② 끝 화면: 이번 판에 들어준 부탁 */
{ const f = rgStoryEnd; rgStoryEnd = function () { const r = f.apply(this, arguments); try { const S = RN.S, D = S && Array.isArray(S.styD) ? S.styD.filter(d => d && typeof d.w === 'string' && typeof d.n === 'string') : []; const Q0 = S ? styQ() : []; const RM = ''; if (R5.off || !D || !(D.length + Q0.length + (RM ? 1 : 0)) || panel.querySelector('.r5-help')) return r; const st = panel.querySelector('.rg-st'); if (!st) return r;
      st.insertAdjacentHTML('beforebegin', `<div class="rg-st r5-help"><small>${rnEsc('이번 판에 들어준 부탁')}</small>${D.map(d => `<span class="${d.ok ? 'ok' : 'no'}">${rnEsc(d.w)} · ${rnEsc(d.n)}${d.ok ? '' : ` ${rnEsc('(놓침)')}`}</span>`).join('')}${Q0.map(q => { const e = RGE.find(z => z.id === q.id), t = e && STY.T[q.id] && STY.T[q.id][q.i]; return t ? `<span class="no">${rnEsc(e.who)} · ${rnEsc(t.n)} ${rnEsc('(못 만남)')}</span>` : ''; }).join('')}${RM}</div>`); } catch (e) { console.warn(e); } return r; }; }
function r5Css() { if (document.getElementById('r5-css')) return; const st = document.createElement('style'); st.id = 'r5-css'; st.textContent = `.sk-pn .rn .r5-fin{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 8px;padding:6px 10px;border-radius:6px;background:#1d3348;border-left:3px solid #8fd0ff;font-size:14px;color:#dff1ff}
.sk-pn .rn .r5-fin.no{background:#2a2521;border-left-color:#8d8172;color:#c9bba6}.sk-pn .rn .r5-fin b{color:#8fd0ff;font-weight:400}.sk-pn .rn .r5-fin.no b{color:#a6998a}.sk-pn .rn .r5-fin i{font-style:normal;color:#ffb547;font-size:13px}
.sk-pn .rn .r5-help span{display:block}.sk-pn .rn .r5-help span.no{color:#a6998a}
@media (min-width:1500px){.sk-pn .rn .rg-st{font-size:16px}.sk-pn .rn .rg-st small{font-size:13px}}
@media (max-height:460px){.sk-pn .rn .r5-fin{font-size:12px;margin:0 0 5px;padding:3px 8px}.sk-pn .rn .r5-fin i{font-size:12px}
html.r5t .sk-pn.rnp .rn button{min-height:44px;min-width:64px}html.r5t .sk-pn .rn .rn-hd{flex-wrap:nowrap}html.r5t .sk-pn .rn .rn-hd h2{white-space:nowrap;flex:none}html.r5t .sk-pn .rn .rn-hd .r5-carry{display:block;flex:1 1 0;min-width:0;margin:0 0 0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}html.r5t .sk-pn .rn .rn-hd .r5-carry b{margin-right:8px}}
@media (max-height:340px){html.r5t .sk-pn .rn .sty-next{margin:2px 0!important;padding:2px 8px!important}html.r5t .sk-pn .rn .sty-next span{display:none}html.r5t .sk-pn .rn .rn-msg{margin:2px 0!important}}`; document.head.appendChild(st); }
/* ③ 휴대폰 위 상태 줄(직접 그림): 진행 숫자 · 시계 · 금화만, 글씨 12px 바닥. 구슬과 단추 사이에 들어가면 맨 위 줄, 안 들어가면(667·640) 단추 줄 아래. 목표 이름은 그 밑 둘째 줄 */
function r5Pill(t, cx, y, fz, col, lo, hi) { x.font = `${fz}px SkyJua,system-ui`; const w = x.measureText(t).width + 18, X = clamp(cx - w / 2, lo, Math.max(lo, hi - w)); x.fillStyle = 'rgba(22,18,15,.86)'; rr(X, y, w, fz + 9, 6); x.fill(); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X + w / 2, y + (fz + 9) / 2 + .5); return y + fz + 9; }
{ const f = rnHud; rnHud = function () { const R = RN.room, S = RN.S; if (R5.off || !TOUCH.on || !G || !G.P || !S || !R || typeof UI9 === 'undefined' || UI9.off) return f.apply(this, arguments);
    const { cw, ch } = lay, s = hudS(cw, ch), mb = zhMB(s), mw = mb * 1.35, orbR = Math.max(UI9.bandL0 || 0, 10 + SAFE_L() + 35 * Math.max(s, 1.1) * 4.4) + 8, btnL = cw - SAFE_R() - 10 - 112 * s - 8 - (mw + 4) * 4 - mb - 4 - 8, fz = Math.max(12, Math.round(13 * hudK(cw, ch)));
    const boss = R.k === 'boss', O = R.obj && RGO[R.obj.k], live = !R.done, over = R.over || R.t >= R.dur, left = Math.max(0, R.dur - R.t);
    let main = ''; try { main = O && live ? (R.obj.k === 'pillar' && R.obj.pl && R.obj.pl.down ? (R.obj.st ? RGL.pillarDownS : RGL.pillarDown) : objProg(R)[1]) || '' : ''; } catch (e) {}
    const tl = live && !boss ? (over ? `${RNL.left} ${G.mobs.filter(m => !m.dead).length}` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`) : '';
    let parts = [main, tl, `${RNL.gold} ${S.gold}`].filter(Boolean); x.save(); x.font = `${fz}px SkyJua,system-ui`; const wOf = L => x.measureText(L.join('  ·  ')).width + 18;
    let lo = orbR, hi = btnL, y = 10, lc = 0; if (wOf(parts) > hi - lo) { if (boss) { x.restore(); return; } /* 우두머리는 띠가 있으니 안 그림 */ lc = 1; lo = 10 + SAFE_L(); hi = lo + Math.max(210, cw * .34); y = 10 + 35 * Math.max(s, 1.1) * 2.2 + 3; /* 작은 휴대폰: 가운데는 주인공 자리라 왼쪽 구슬 아래 기둥에(조이스틱 위) */ while (parts.length > 1 && wOf(parts) > hi - lo) parts.pop(); }
    let yb = r5Pill(parts.join('  ·  '), lc ? lo : (lo + hi) / 2, y, fz, over && live ? RNA : '#ece3d3', lo, hi);
    const nm = O && live ? R.obj.n || O.n : ''; if (nm && !G.cut && !TOSS.hud && !PANEL) /* 큰 띠가 떠 있는 동안은 같은 이름을 두 번 안 그림 */ { let t = nm; x.font = `${fz}px SkyJua,system-ui`; while (t.length > 4 && x.measureText(t).width > hi - lo - 20) t = t.slice(0, -2) + '\u2026'; yb = r5Pill(t, lc ? lo : (lo + hi) / 2, yb + 3, fz, R.obj.st ? '#8fd0ff' : '#ffb547', lo, hi); }
    x.restore(); R5.colW = Math.max(210, cw * .34); R5.colY = lc ? yb + 4 : 10 + 35 * Math.max(s, 1.1) * 2.2 + 8; if (!lc) G.hudBandY = Math.max(G.hudBandY || 0, yb + 6); }; }
/* 지도: 들고 있는 부탁 표시(미리 붙이기 + PC 한 줄) */
{ const f = rnRender; rnRender = function () { const U = RN.ui; try { if (!R5.off && !STY.off && U && U.k === 'map') styHint(); } catch (e) { console.warn(e); } const r = f.apply(this, arguments);
    try { const S = RN.S, Q = S && styQ(); if (!R5.off && U && U.k === 'map' && Q && Q.length && !panel.querySelector('.r5-carry')) { const p = Q[0], e = RGE.find(q => q.id === p.id), t = e && STY.T[p.id][p.i], box = panel.querySelector('.rn'); if (t && box) { const h2 = box.querySelector('h2') || box.firstElementChild;
        if (TOUCH.on) { const sb = box.querySelector('.rn-hd .rn-sub'); if (sb) sb.remove(); } /* 작은 화면: 줄이 넘쳐 지도가 내려가 '여기로 가기'가 잘렸음 */
        if (h2) h2.insertAdjacentHTML('afterend', `<div class="r5-fin r5-carry"><b>${rnEsc('들고 있는 부탁')}</b><span>${rnEsc(e.who)} · ${rnEsc(t.n)}</span>${TOUCH.on ? '' : `<i>${rnEsc(p.n != null ? '파란 이름표 칸에서 들어줄 수 있어요' : '다음에 들어가는 싸움에 붙어요')}</i>`}</div>`); } } } catch (e) { console.warn(e); } return r; }; }
/* 두 줄 알림: 글씨 바닥(4zzzi ZI.fmin 12px)에 맞춰 알림 전체를 같은 배율로(줄 간격 17·13×s 가 글씨보다 작아 겹쳤음) */
/* 휴대폰 싸움 알림: 가운데(주인공 몸 위) 대신 왼쪽 구슬 아래 기둥에 쌓음. 자리(R5.colY·colW)는 앞 프레임의 rnHud 가 잰 값 */
{ const f = hud; hud = function () { R5.myL = R5.my; R5.my = 0; return f.apply(this, arguments); }; }
{ const f = msgDraw; msgDraw = function (m, cx, y, mw, s) { if (R5.off || !TOUCH.on) return f.call(this, m, cx, y, mw, s); if (typeof ZI !== 'undefined' && ZI.fmin) s = Math.max(s, ZI.fmin / 10.5);
    if (!(G && G.run && RN.room && R5.colY && typeof UI9 !== 'undefined' && !UI9.off)) return f.call(this, m, cx, y, mw, s);
    const w = R5.colW, yy = R5.colY + (R5.my || 0), h = f.call(this, m, 10 + SAFE_L() + w / 2, yy, w, s); R5.my = (R5.my || 0) + (h || 0) + 4; return -4; /* 가운데 띠 자리는 안 차지함 */ }; }
/* 휴대폰: 왼쪽 기둥 알림이 떠 있는 동안 가운데 '더 좋은 장비' 단추는 잠깐 숨김(대사 뒤쪽을 가렸음) */
{ const f = chipHide; chipHide = function () { const r = f.apply(this, arguments); if (!R5.off && TOUCH.on && G && G.run && RN.room && R5.myL > 0) for (const e of ov.querySelectorAll('.sk-upchip,.sk-fbchip')) e.style.visibility = 'hidden'; return r; }; }
{ const f = rnShow; rnShow = function () { try { document.documentElement.classList.toggle('r5t', !R5.off && !!TOUCH.on); } catch (e) {} return f.apply(this, arguments); }; }
if (/skydebug/.test(location.hash)) setTimeout(() => { if (window.__sky) window.__sky.r5 = () => R5; }, 0);

/* ---------- 빌드 미리보기 (12/7 sky-store · 빌드 7.5)
   기술 창에서 점수를 쓰기 전에 바뀌는 수치를 보여 준다.
   1) 「배우기 +1」 아래 한 줄: 다음 레벨 피해·다시 쓰기·바람(같은 갈래 다른 기술 +3.5%도)
   2) 10레벨 두 번째 갈래: PC는 단추에 마우스를 올리면, 휴대폰은 한 번 누르면 미리보기 + 한 번 더 눌러야 고름
      (갈래는 다시 나누기로만 바뀌니 잘못 누름 막기). 넷째(★) 갈래는 갈래 그림(4zr-ui.js F2G)을 같이 그림.
   수치는 castSkill0(4-play.js)과 같은 식을 복사본(P를 얕게 복사)에 넣어 잰다. 실제 P는 건드리지 않음. ---------- */
const PV = { id: null, f: null, on: 0 };
/* 바람 갈래 셋의 모양 그림(갈래 그림과 같은 기호): 세찬(번개 튐) · 가벼운(빨리 다시) · 날리는(섬 밖) */
const PVG = ['M8,44 Y12,44,30,42 F32,42 Z32,42,52,26 F52,26', 'M32,44 R32,44,15 A18,32,44,30,-10 A46,54,20,56,-10', 'E M10,44 F28,40 A32,38,60,24,-6'];
const PVGB = ['M32,44 R32,44,13 R32,44,20', PVG[1], 'M32,42 R32,44,13 F10,36 F54,36 A14,34,2,28 A50,34,62,28'];
/* 한 기술의 평균 한 방 피해·다시 쓰기·바람 (over: { sk:{id:lv}, fork2:{id:i} }) */
function pvStat(P, s0, over) {
  const Q = Object.assign({}, P, { sk: Object.assign({}, P.sk, over && over.sk), fork2: Object.assign({}, P.fork2 || {}, over && over.fork2) });
  const id = s0.id, s = synS(Q, s0), lv = skLv(Q, s); if (!lv) return null; const f2 = f2Of(Q, id);
  const mult = s.m * (1 + s.ml * (lv - 1)) * synergy(Q, s) * (f2 === 0 ? 1.25 : 1) * (1 + ((Q.brd && Q.brd[s.br]) || 0) / 100) * (skMod(Q, id, 'big') ? 1.4 : 1);
  const d = s.m ? Math.max(1, Math.round((Q.dmg[0] + Q.dmg[1] + .99) / 2 * mult * (1 + Q.dmgp / 100))) : 0;
  const cd = s.cd * (f2 === 0 ? 1.15 : f2 === 1 ? .65 : 1) * (1 - ((Q.bcd && Q.bcd[s.br]) || 0) / 100) * (skMod(Q, id, 'cd') ? .6 : 1);
  return { d, cd, cost: s.cost * (f2 === 1 ? .75 : 1) }; }
const pvSec = v => v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
const pvPct = (a, b) => { const q = (b / a - 1) * 100, p = Math.abs(q) < 10 ? Math.round(q * 10) / 10 : Math.round(q); return (p > 0 ? '+' : '') + p; };
/* 바뀌는 줄들(HTML). a 없으면 처음 배움 */
function pvLines(a, b) { const L = [];
  if (b.d && !(a && a.d === b.d)) L.push(a && a.d ? `<span class="pvd">피해 <b>${a.d}</b> → <b>${b.d}</b> <i class="${b.d >= a.d ? 'pvu' : 'pvn'}">(${pvPct(a.d, b.d)}%)</i></span>` : `<span class="pvd">피해 <b>${b.d}</b></span>`);
  if (!a || pvSec(a.cd) !== pvSec(b.cd)) L.push(a ? `<span>다시 쓰기 ${pvSec(a.cd)}초 → <b>${pvSec(b.cd)}초</b></span>` : `<span>다시 쓰기 ${pvSec(b.cd)}초</span>`);
  if (a && Math.round(a.cost) !== Math.round(b.cost)) L.push(`<span>바람 ${Math.round(a.cost)} → <b>${Math.round(b.cost)}</b></span>`);
  return L; }
/* 1) 배우기 미리보기 */
function pvLearnHtml(P, s) { const lv = P.sk[s.id] || 0; if (lv >= SK_MAX) return '';
  const a = lv ? pvStat(P, s) : null, b = pvStat(P, s, { sk: { [s.id]: lv + 1 } }); if (!b) return '';
  const L = pvLines(a, b); if (skList(P).some(o => o.br === s.br && o.id !== s.id && P.sk[o.id])) L.push('<span class="pvs">같은 갈래 다른 기술 +3.5%</span>');
  const hd = lv ? `배우면 ${lv}→${lv + 1}레벨` : '배우면 1레벨';
  return `<div class="sk-pv" data-pv="learn"><em>${hd}</em>${L.join('')}${pvStepHtml(P, s, lv, a)}</div>`; }
/* r21 '다음 5레벨 마디에서 무엇이 바뀌나': 다음 5의 배수 레벨(5·10·15·20)까지 올렸을 때 피해 + 그 레벨에 열리는 갈래 */
function pvStepHtml(P, s, lv, a) { const t = Math.min(SK_MAX, Math.ceil((lv + 1) / 5) * 5); if (t <= lv + 1) return '';
  const b = pvStat(P, s, { sk: { [s.id]: t } }); if (!b) return ''; const op = t === 5 && P.fork[s.id] == null ? ' · 갈래 고르기' : t === 10 && P.fork2[s.id] == null ? ' · 두 번째 갈래' : '';
  const dm = a && a.d && b.d ? `피해 ${a.d} → <b>${b.d}</b> <i class="pvu">(${pvPct(a.d, b.d)}%)</i>` : b.d ? `피해 <b>${b.d}</b>` : '';
  return `<span class="pvst">${t}레벨에는: ${dm}${op}</span>`; }
/* 2) 두 번째 갈래 미리보기 */
function pvForkHtml(P, s, i) { const F = fork2Of(s), f = F[i]; if (!f) return ''; const lv = Math.max(10, P.sk[s.id] || 0);
  const a = pvStat(P, s, { sk: { [s.id]: lv }, fork2: { [s.id]: null } }), b = pvStat(P, s, { sk: { [s.id]: lv }, fork2: { [s.id]: i } });
  const L = a && b ? pvLines(a, b) : []; const SH = s.m ? FORK2S : FORK2BS;
  if (i < 3) L.push(`<span class="pvs">${SH[i]}</span>`); else L.push(`<span class="pvs">${esc(f[1])}</span>`);
  const arm = TOUCH.on && PV.on && PV.f === i ? '<span class="pvgo">한 번 더 누르면 골라요 · 다시 나누기로만 바꿀 수 있어요</span>' : '';
  const hd = i === 3 ? `★ 「${f[0]}」 고르면` : `「${f[0]}」 고르면`;
  return `<div class="sk-pv pvf" data-pv="f${i}"><i data-pvg="${i}"></i><div><em>${hd}</em>${L.join('')}${arm}</div></div>`; }
function pvGlyph(P, s, i, root) { const el = root.querySelector('[data-pvg]'); if (!el) return; const sp = i === 3 ? F2G[s.id] : (s.m ? PVG : PVGB)[i]; if (!sp) { el.remove(); return; }
  const big = !TOUCH.on && innerHeight > 560, c = f2Canvas(sp, big ? 52 : 40, ELEM[f2El(P, s)][1]); c.className = 'pvg'; el.replaceWith(c); }
/* 갈래 미리보기 자리: 휴대폰은 두 번째 갈래 단추 묶음 바로 아래(눌러서 봄, 칸을 굴려 보이게),
   PC는 올린 단추 위에 뜨는 쪽지(칸 흐름을 안 밀어서 마우스 아래 단추가 안 움직임) */
function pvForkShow(i, btn) { const P = G.P, s = SEL && skFind(P, SEL); if (!s) return; panel.querySelectorAll('.sk-pv.pvf').forEach(e => e.remove()); if (i == null) { panel.querySelectorAll('.pvon').forEach(b => b.classList.remove('pvon')); return; }
  const bs = panel.querySelectorAll('button[data-a="fork2"]'), last = bs[bs.length - 1]; if (!last) return; bs.forEach(b => b.classList.toggle('pvon', +b.dataset.i === i));
  if (TOUCH.on || !btn) { last.insertAdjacentHTML('afterend', pvForkHtml(P, s, i)); const box = panel.querySelector('.sk-pv.pvf'); if (box) pvGlyph(P, s, i, box); return; }
  const bx = panel.querySelector('.sk-bx'), col = btn.closest('.sk-two>div'); if (!bx || !col) return;
  bx.insertAdjacentHTML('beforeend', pvForkHtml(P, s, i)); const tip = bx.lastElementChild; tip.classList.add('pvtip'); pvGlyph(P, s, i, tip);
  const R = bx.getBoundingClientRect(), k = R.width / (bx.offsetWidth || 1), cr = col.getBoundingClientRect(), br = btn.getBoundingClientRect();
  tip.style.left = ((cr.left - R.left) / k - bx.clientLeft) + 'px'; tip.style.width = (cr.width / k) + 'px';
  const h = tip.getBoundingClientRect().height, up = br.top - h - 6 > R.top + 4;
  tip.style.top = ((up ? br.top - h - 6 : br.bottom + 6) - R.top) / k - bx.clientTop + 'px'; }
function pvPost() { const P = G.P, s = SEL && SEL !== 'DUAL' && SEL[0] !== 'T' && skFind(P, SEL); if (!s) { PV.id = null; PV.on = 0; return; }
  if (PV.id !== s.id) { PV.id = s.id; PV.f = null; PV.on = 0; }
  const lb = panel.querySelector('button[data-a="learn"]'); if (lb && lb.parentNode) lb.parentNode.insertAdjacentHTML('afterend', pvLearnHtml(P, s));
  const can = (P.sk[s.id] || 0) >= 10 && P.fork2[s.id] == null;
  if (!can) return;
  panel.querySelectorAll('button[data-a="fork2"]').forEach(b => { const i = +b.dataset.i;
    if (!TOUCH.on) { const on = () => pvForkShow(i, b), off = () => pvForkShow(null); b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('mouseleave', off); b.addEventListener('blur', off); } });
  if (TOUCH.on && PV.on && PV.f != null) pvForkShow(PV.f); }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { if (PANEL === 'skill' && G && G.P) { pvPost(); pvHook(); } } catch (e) { console.warn(e); } return r; }; }
/* 휴대폰: 갈래 단추는 첫 번째 누름에 미리보기만(고르기는 두 번째) — panel.onclick보다 먼저 받음 */
let PVHOOK = 0;
function pvHook() { if (PVHOOK) return; PVHOOK = 1; panel.addEventListener('click', e => { if (PANEL !== 'skill' || !TOUCH.on) return; const b = e.target.closest('button[data-a="fork2"]'); if (!b || b.disabled) return;
  const i = +b.dataset.i; if (PV.on && PV.f === i && PV.id === SEL) { PV.on = 0; PV.f = null; return; } /* 두 번째: 원래 처리로 */
  e.stopImmediatePropagation(); e.preventDefault(); PV.id = SEL; PV.f = i; PV.on = 1; const col = b.closest('.sk-two>div'), y0 = col ? col.scrollTop : 0; render(); const c2 = panel.querySelector('.sk-skd'); if (c2) { c2.scrollTop = y0; const bx = panel.querySelector('.sk-pv.pvf'); if (bx) { const d = bx.getBoundingClientRect().bottom - c2.getBoundingClientRect().bottom + 6; if (d > 0) c2.scrollTop += d; } } }, true); }
const PVCSS = '.sk-pv{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 10px;margin:3px 0 4px;padding:4px 8px;border-radius:8px;background:rgba(20,40,60,.55);border:1px solid #4a7aa0;font-size:12px;line-height:1.35;color:#d8e8f4}'
  + '.sk-pn .sk-pv{color:#d8e8f4!important}.sk-pv em{font-style:normal;font-weight:800;color:#9fd8ff;margin-right:2px}.sk-pv b{color:#fff}.sk-pv i{font-style:normal;font-weight:800}.sk-pv i.pvu{color:#7be08a}.sk-pv i.pvn{color:#ff9a8a}.sk-pv .pvs{color:#bcd0e0;font-size:11.5px}'
  + '.sk-pv.pvf{flex-wrap:nowrap;align-items:center;gap:8px;border-color:#d8b060;background:rgba(60,44,20,.7)}.sk-pv.pvf>div{display:flex;flex-wrap:wrap;gap:1px 10px;align-items:baseline;min-width:0}.sk-pv.pvf em{color:#ffd98a}.sk-pv .pvg{flex:none;border-radius:7px;border:1.5px solid rgba(0,0,0,.6)}'
  + '.sk-pv .pvgo{flex-basis:100%;color:#ffd166;font-weight:800;font-size:11.5px}.sk-b.fk.pvon{box-shadow:0 0 0 2px #ffd166}.sk-pv.pvtip{position:absolute;z-index:6;margin:0;pointer-events:none;box-sizing:border-box;background:rgba(48,34,16,.97);box-shadow:0 4px 14px rgba(0,0,0,.6)}'
  + '.sk-pv .pvst{flex-basis:100%;color:#bcd0e0;font-size:11.5px}.sk-pv .pvst b{color:#e8f4ff}'
  /* r21 '휴대폰 두 번째 갈래 칸 글씨가 잘림': 세 칸 나란히 → 한 줄씩 꽉 찬 목록(이름 · 바뀌는 것) */
  + '.sk-skd .sk-f2{grid-template-columns:minmax(0,1fr);gap:3px}.sk-skd .sk-f2 .sk-b.fk{display:block;width:auto;height:auto;margin:0;text-align:left;white-space:normal;overflow:visible;font-size:11.5px;line-height:1.3;padding:4px 8px}.sk-skd .sk-f2 .sk-b.fk br{display:none}.sk-skd .sk-f2 .sk-b.fk b{margin-right:7px}.sk-skd .sk-b.fk.f2gk{width:auto;margin:3px 0 0;padding:4px 8px}.sk-skd .f2gk>span{text-align:left;line-height:1.3}'
  + '@media (max-height:560px){.sk-pv .pvst{font-size:10.5px}.sk-skd .sk-f2 .sk-b.fk,.sk-skd .sk-b.fk.f2gk{font-size:11px;padding:3px 7px}.sk-pv{font-size:11px;padding:2px 6px;margin:2px 0 3px;gap:0 8px}.sk-pv .pvs,.sk-pv .pvgo{font-size:10.5px}.sk-pv.pvf{gap:6px}}';
{ const f = css; css = function () { const r = f.apply(this, arguments); const st = document.createElement('style'); st.textContent = PVCSS; document.head.appendChild(st); return r; }; }

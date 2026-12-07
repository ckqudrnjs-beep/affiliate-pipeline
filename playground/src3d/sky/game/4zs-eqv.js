/* 12/7 BK '캐릭터 장비 칸에서 가방의 그 부위 아이템을 누르면 능력이 어떻게 변하는지 — 보통 RPG처럼'
   캐릭터 창: 장비 칸을 누르면 오른쪽에 (1) 능력표 전체 (2) 가방에서 그 부위에 낄 수 있는 것 목록.
   목록에서 하나를 누르면 능력표 모든 줄이 '지금 → 바꾸면' 초록▲/빨강▼로 바뀌고 [입기]로 바로 바꿔 낌.
   휴대폰·PC 같음. 버프(폭주·사당)는 양쪽 다 빼고 잼(gearBase와 같은 기준). */
let EQV_S = null; /* 고른 장비 칸 */
function eqvSlotOk(s, it) { if (!it || it.g || !BASE[it.b]) return false; const b = BASE[it.b].s; return b === s || (b === 'ring' && (s === 'ring1' || s === 'ring2')); }
function eqvTry(P, s, it) { const Q = { ...P, eq: { ...P.eq }, hp: null, wind: null }; if (it) Q.eq[s] = it; else delete Q.eq[s]; calc(Q); return Q; }
function eqvSheet(A, B) {
  const f1 = v => Math.round(v * 10) / 10, avg = d => (d[0] + d[1]) / 2, z = { mhp: 1, ac: 0, res: 0 };
  const rows = []; const row = (n, a, b, dv, u, pct) => { const ch = B && dv; rows.push(`<div class="r${ch ? (dv > 0 ? ' up' : ' dn') : ''}"><span class="n">${n}</span><span class="v">${a}${B && String(a) !== String(b) ? ` → <b>${b}</b>` : ''}</span><span class="d">${ch ? (dv > 0 ? '▲ +' : '▼ ') + dv + (u || '') : ''}</span></div>`); };
  const C = B || A, pc = (x, y) => y ? Math.round((x / y - 1) * 100) : 0;
  row('공격 종합', '', '', B ? pc(gearRate({ ...C, ...z }), gearRate({ ...A, ...z })) : 0, '%');
  for (const [s, n] of STATS) row(n, A.st[s], C.st[s], C.st[s] - A.st[s]);
  row('생명력', A.mhp, C.mhp, C.mhp - A.mhp); row('바람', A.mwind, C.mwind, C.mwind - A.mwind);
  row('피해(작은 적)', `${A.dmg[0]}~${A.dmg[1]}`, `${C.dmg[0]}~${C.dmg[1]}`, pc(avg(C.dmg), avg(A.dmg)), '%');
  row('피해(큰 적)', `${A.dmg[2]}~${A.dmg[3]}`, `${C.dmg[2]}~${C.dmg[3]}`, pc((C.dmg[2] + C.dmg[3]) / 2, (A.dmg[2] + A.dmg[3]) / 2), '%');
  row('피해 +%', Math.round(A.dmgp), Math.round(C.dmgp), Math.round(C.dmgp) - Math.round(A.dmgp), '%');
  row('방어력', A.ac, C.ac, C.ac - A.ac); row('저항', A.res || 0, C.res || 0, (C.res || 0) - (A.res || 0)); row('막기', `${Math.round(A.blk || 0)}%`, `${Math.round(C.blk || 0)}%`, Math.round(C.blk || 0) - Math.round(A.blk || 0), '%');
  row('공격 속도', A.aspd.toFixed(2), C.aspd.toFixed(2), Math.round((C.aspd - A.aspd) * 100) / 100);
  row('치명타', `${f1(A.crit)}%`, `${f1(C.crit)}%`, f1(C.crit - A.crit), '%'); row('이동', A.move.toFixed(1), C.move.toFixed(1), f1(C.move - A.move));
  row('좋은 물건 찾기', `${f1(A.find || 0)}%`, `${f1(C.find || 0)}%`, f1((C.find || 0) - (A.find || 0)), '%');
  return `<div class="sk-eqs">${rows.join('')}</div>`;
}
function eqvHtml(P) {
  const s = EQV_S, cur = P.eq[s], ci = SEL && SEL[0] === 'i' ? +SEL.slice(1) : -1, cand = ci >= 0 && eqvSlotOk(s, P.inv[ci]) ? P.inv[ci] : null;
  const A = gearBase(P), B = cand ? eqvTry(A, s, cand) : null, why = cand ? wearWhy(P, cand) : '';
  const list = P.inv.map((it, i) => [it, i]).filter(([it]) => eqvSlotOk(s, it)).sort((a, b) => (gearUp(P, b[0]) === 1) - (gearUp(P, a[0]) === 1) || (b[0].r - a[0].r));
  let h = `<h4 style="margin-top:0">${SLOTN[s]} <small style="color:#8a7458">${cur ? esc(itemName(cur)) : '비어 있음'}</small> <button class="sk-b" data-a="nosel" style="float:right;padding:2px 8px;font-size:11.5px">능력 점수</button></h4>`;
  if (cand) { const up = gearUp(P, cand); h += `<div class="sk-eqh"><b style="color:${itemColor(cand)}">${esc(itemName(cand))}</b> <span class="${up === 1 ? 'g' : up === -1 ? 'bd' : 'm'}">${up === 1 ? '▲ 더 좋아요' : up === -1 ? (why ? esc(why) : '못 껴요') : '≈ 비교해 보세요'}</span><br>`
    + `<button class="sk-b p" data-q="eqv-on" ${why ? 'disabled' : ''}>${eqVerb(BASE[cand.b].s)}</button> <button class="sk-b" data-q="eqv-back">바꾸지 않기</button></div>`; }
  else if (cur) h += `<div class="sk-eqh"><button class="sk-b" data-q="eqv-off">${eqVerb(s, 1)}</button>${cur.st === -1 && count('pure') ? ' <button class="sk-b g" data-a="purify">샘물로 정화</button>' : ''} <button class="sk-b" data-q="eqv-card">자세히</button></div>`;
  h += `<h4>${cand ? '바꾸면 능력이 이렇게 돼요' : '지금 능력'}</h4>` + eqvSheet(A, B);
  h += `<h4>가방에서 ${SLOTN[s]}에 낄 것 <small style="color:#8a7458">${list.length}개${list.length ? ' · 누르면 위 능력표가 바뀌어요' : ''}</small></h4>`;
  h += list.length ? `<div class="sk-grid sk-eqc">${list.map(([it, i]) => cell(it, 'i' + i)).join('')}</div>` : '<p class="m" style="font-size:12px;color:#8a7458">가방에 이 부위 장비가 없어요</p>';
  return h;
}
const EQVCSS = '.sk-eqs{display:grid;grid-template-columns:1fr;gap:1px 12px;font-size:12px;line-height:1.35;margin:2px 0 6px}'
  + '.sk-eqs .r{display:flex;gap:6px;align-items:baseline;border-bottom:1px dashed rgba(200,170,120,.18);padding:1px 0}.sk-eqs .n{flex:1;white-space:nowrap;color:#d8c4a0}.sk-eqs .v{white-space:nowrap;color:#a8906a}.sk-eqs .v b{color:#fff2d6}'
  + '.sk-eqs .d{min-width:0;white-space:nowrap;font-weight:800}.sk-eqs .up .d{color:#7be08a}.sk-eqs .dn .d{color:#ff8a7a}.sk-eqs .up{background:rgba(80,200,100,.12)}.sk-eqs .dn{background:rgba(230,90,70,.12)}'
  + '.sk-eqh{margin:2px 0 4px;font-size:12.5px}.sk-eqh .g{color:#7be08a;font-weight:800}.sk-eqh .bd{color:#ff8a7a;font-weight:800}.sk-eqh .m{color:#b8a382}.sk-eqc .sk-c{width:48px;height:48px}'
  + '@media (max-height:560px){.sk-eqs{font-size:11.5px}.sk-eqs .r.up,.sk-eqs .r.dn{order:-1}}' /* 휴대폰: 바뀌는 줄을 위로 */;
{ const f = render; render = function () {
    if (PANEL === 'char' && G && G.P) { if (SEL && SEL[0] === 'e') EQV_S = SEL.slice(1); else if (!(SEL && SEL[0] === 'i' && EQV_S)) EQV_S = null; }
    const keep = SEL; if (PANEL === 'char' && EQV_S && SEL && SEL[0] === 'i') SEL = 'e' + EQV_S; /* 원래 그림은 칸 고른 상태로 */
    const r = f.apply(this, arguments); SEL = keep;
    try { if (PANEL === 'char' && EQV_S && G && G.P && !EQV_CARD) { const P = G.P, col = panel.querySelector('.sk-fit>.sk-two>div:nth-child(2)'); if (col) {
        if (!document.getElementById('sk-eqv-css')) { const st = document.createElement('style'); st.id = 'sk-eqv-css'; st.textContent = EQVCSS; document.head.appendChild(st); }
        col.innerHTML = uiFix(eqvHtml(P)); fillIcons(c => c[0] === 'i' ? P.inv[+c.slice(1)] : null);
        panel.querySelectorAll('.sk-doll .sk-c').forEach(el => el.classList.toggle('on', el.dataset.c === 'e' + EQV_S));
        col.querySelectorAll('[data-q]').forEach(b => b.onclick = e => { e.stopPropagation(); eqvAct(b.dataset.q); }); } } } catch (e) { console.warn(e); }
    return r; }; }
let EQV_CARD = 0;
function eqvAct(q) { const P = G.P, s = EQV_S;
  if (q === 'eqv-back') { SEL = 'e' + s; }
  else if (q === 'eqv-card') { EQV_CARD = 1; SEL = 'e' + s; render(); EQV_CARD = 0; return; }
  else if (q === 'eqv-off') { unequip(s); SEL = 'e' + s; }
  else if (q === 'eqv-on') { const i = +SEL.slice(1), it = P.inv[i]; if (!it || !eqvSlotOk(s, it)) return; const why = wearWhy(P, it); if (why) { toast(why); return; } const old = P.eq[s];
    if (old && old.st === -1 && old.id) { toast('저주받은 장비는 정화하기 전에 벗을 수 없어요'); return; }
    P.inv.splice(i, 1); if (old) P.inv.push(old); P.eq[s] = it; delete it.nw; if (it.st === -1) it.id = true; calc(P); SEL = 'e' + s; render(); toast(`${itemName(it)} — 바꿔 꼈어요`); return; }
  render(); }
/* 12/7 BK '작은 화면은 창을 키워서 확대하는 방식이 좋지 않나?' → 휴대폰(높이 560 이하)에서 한 화면 창(.sk-fit)은 화면을 꽉 채우고(테두리 얇게)
   안의 글씨·칸을 1.12배 키움. 설정의 'UI 크기'는 그 위에 곱해짐. */
const BIGCSS = 'body:has(.sk-pn:not([hidden])) .sk-fbchip{display:none}@media (max-height:560px){.sk-pn:has(.sk-fit){padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)}'
  + '.sk-pn .sk-bx.sk-fit{zoom:1.12;width:100%;max-width:100%;height:100%;max-height:100%;border-width:14px;border-image-width:14px;border-image-outset:0;border-radius:10px}}';
{ const f = render; render = function () { if (!document.getElementById('sk-big-css')) { const st = document.createElement('style'); st.id = 'sk-big-css'; st.textContent = BIGCSS; document.head.appendChild(st); } return f.apply(this, arguments); }; }

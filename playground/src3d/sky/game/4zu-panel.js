/* r22 '휴대폰+PC 화면' 스팀 점검: PC 기술·가방 창 글씨가 11px로 작고, 가방 오른쪽이 비어 있음.
   (1) PC(높이 561 이상)에서 기술·가방 창을 조금 넓히고 본문 글씨를 13px 이상으로. 한 화면(.sk-fit)은 그대로.
   (2) 큰 화면(1600×900 이상)에서는 한 화면 창을 통째로 확대(1280×720 판을 그대로 키운 꼴이라 넘치지 않음).
   (3) 가방에서 아무것도 안 골랐을 때 오른쪽에 '가방 속 더 좋은 장비'(gearUp·gearGain)와 '지금 능력'(eqvSheet) 요약. */
const ZU_CSS = '@media (min-height:561px) and (min-width:641px){.sk-pn .sk-fit .sk-skw{grid-template-columns:1.5fr 1fr}}@media (min-height:561px){.sk-pn .sk-bx.sk-fit.zuW{max-width:min(1000px,100%)}.sk-pn .sk-bx.sk-fit.zuW>h3{font-size:19px}.sk-pn .sk-bx.sk-fit.zuW>h3 small{font-size:13.5px!important}.sk-pn .sk-bx.sk-fit.zuW h4{font-size:14px}'
  + '.sk-pn .sk-fit .sk-skw .sk-s .f{font-size:13px;line-height:1.3}.sk-pn .sk-fit .sk-skw .sk-s b{font-size:14px}.sk-pn .sk-fit .sk-skw .sk-s canvas{width:36px;height:36px}.sk-pn .sk-fit .sk-skw .sk-s{padding:2px 4px}'
  + '.sk-pn .sk-fit .sk-skw .sk-tn{padding:2px 4px;line-height:1.2}.sk-pn .sk-fit .sk-skw .sk-tn b{font-size:13px}.sk-pn .sk-fit .sk-skw .sk-tn i{font-size:12px}.sk-pn .sk-fit .sk-skw .sk-tr{margin:2px 0}.sk-pn .sk-fit .sk-skw .sk-tn.cap{margin:3px 2px 1px}'
  + '.sk-pn .sk-fit .sk-ult{font-size:13px;line-height:1.35;padding:4px 8px;margin-top:5px}.sk-pn .sk-fit .sk-ult small{font-size:12px}.sk-pn .sk-fit .sk-skw .sk-b{font-size:13.5px}'
  + '.sk-pn .sk-fit .sk-skd .sk-card{font-size:13.5px;line-height:1.45}.sk-pn .sk-fit .sk-skd .sk-card small{font-size:12.5px}.sk-pn .sk-fit .sk-skd .sk-b.fk,.sk-pn .sk-fit .sk-skd .sk-f2 .sk-b.fk{font-size:13px}.sk-pn .sk-fit .sk-skd p{font-size:13px!important}.sk-pn .sk-fit .sk-skd .sk-pv{font-size:12.5px}'
  + '.sk-pn .sk-fit .sk-skd .sk-row,.sk-pn .sk-fit .sk-skd .sk-row small{font-size:13px}'
  + '.sk-pn .zuW .sk-two>div:nth-child(2) p.m{font-size:13.5px!important;line-height:1.45}.sk-pn .zuW .sk-two>div:nth-child(2) .sk-row{font-size:13.5px}.sk-pn .zuW .sk-two>div:nth-child(2) .sk-row small{font-size:12.5px!important}.sk-pn .zuW .sk-two .sk-card{font-size:13px}.sk-pn .zuW .sk-two .sk-card .n{font-size:15px}.sk-pn .zuW .sk-cmp .sk-card{font-size:13px}.sk-pn .zuW .sk-cmp>div>.m{font-size:12.5px}.sk-pn .zuW .sk-kit{font-size:13.5px}.sk-pn .zuW .sk-kit small{font-size:12.5px}}'
  + '@media (max-height:560px){.sk-skw>div:first-child>div:first-child{display:flex;flex-wrap:nowrap;gap:3px;margin:-2px -1px 3px!important}.sk-skw>div:first-child>div:first-child>.sk-b{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;padding:4px 8px;font-size:11.5px}}'
  + '@media (min-width:1600px) and (min-height:900px){.sk-pn .sk-bx.sk-fit{zoom:1.25}}@media (min-width:1900px) and (min-height:1050px){.sk-pn .sk-bx.sk-fit{zoom:1.4}}'
  + '.zubag{margin:4px 0 6px}.zubag h4 small{color:#a8906a;font-size:12px}.zubag .zuup{display:flex;flex-direction:column;gap:3px}'
  + '.zubag .zur{display:flex;align-items:center;gap:8px;padding:2px 7px;border-radius:9px;background:rgba(80,200,100,.10);border:1px solid rgba(123,224,138,.35);cursor:pointer}.zubag .zur:hover{background:rgba(80,200,100,.2)}'
  + '.zubag .zur canvas{width:32px;height:32px;flex:none;border-radius:6px;background:rgba(0,0,0,.25)}.zubag .zur .t{flex:1;min-width:0;font-size:13px;line-height:1.3}.zubag .zur .t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '.zubag .zur .t span{color:#b8a382;font-size:12px}.zubag .zur .g{color:#7be08a;font-weight:800;white-space:nowrap;font-size:13px}'
  + '.zubag .sk-eqs{grid-template-columns:1fr 1fr;font-size:13px;line-height:1.25;margin:0}.zubag .sk-eqs .r{padding:0}.zubag h4{margin:6px 0 3px}.zubag .sk-eqs .r:first-child{display:none}'
  + '@media (max-height:560px){.zubag .zust{display:none}.zubag .zur{padding:2px 6px}.zubag .zur canvas{width:30px;height:30px}.zubag .zur .t,.zubag .zur .g{font-size:12px}.zubag .zur .t span{font-size:11px}}';
function zuBagHtml(P) { const up = P.inv.map((it, i) => [it, i]).filter(([it]) => it && !it.g && gearUp(P, it) === 1);
  if (up.length > 1) { const r = new Map(up.map(([it]) => [it, gearRate(gearTry(P, it))])); up.sort((a, b) => r.get(b[0]) - r.get(a[0])); }
  const ph = innerHeight <= 560, N = ph ? 2 : 3; if (ph && !up.length) return '';
  /* 더 좋은 것이 없으면 줄을 안 띄움('가장 좋게 입기'는 세트까지 보니 '없어요'와 어긋나 보일 수 있음) */
  let h = '<div class="zubag">' + (up.length ? `<h4>가방 속 더 좋은 장비 <small>${up.length}개 · 누르면 비교해요</small></h4>` + '<div class="zuup">' + up.slice(0, N).map(([it, i]) => `<div class="zur" data-c="i${i}"><span data-ic="i${i}" data-sz="32"></span><div class="t"><b style="color:${itemColor(it)}">${esc(itemName(it))}</b><span>${SLOTN[slotFor(P, it)] || ''}</span></div><span class="g">▲ ${gearGain(P, it)}</span></div>`).join('') + '</div>' : '');
  if (!document.getElementById('sk-eqv-css')) { const st = document.createElement('style'); st.id = 'sk-eqv-css'; st.textContent = EQVCSS; document.head.appendChild(st); }
  h += `<div class="zust"><h4>지금 능력</h4>${eqvSheet(gearBase(P), null)}</div></div>`; return h; }
{ const f = render; render = function () { const r = f.apply(this, arguments);
    try { let st = document.getElementById('sk-zu-css'); if (!st) { st = document.createElement('style'); st.id = 'sk-zu-css'; st.textContent = ZU_CSS; } if (document.head.lastElementChild !== st) document.head.appendChild(st);
      const bx = panel.querySelector('.sk-bx.sk-fit'); if (bx && (PANEL === 'skill' || PANEL === 'inv')) bx.classList.add('zuW');
      if (PANEL === 'inv' && G && G.P && !SALV && !SHOP) { const P = G.P, it = SEL && (SEL[0] === 'i' ? P.inv[+SEL.slice(1)] : SEL[0] === 'e' ? P.eq[SEL.slice(1)] : null), col = panel.querySelector('.sk-fit>.sk-two>div:nth-child(2)');
        const zh = !it && col ? zuBagHtml(P) : ''; if (zh) { const d = document.createElement('div'); d.innerHTML = uiFix(zh); const at = col.querySelector('p.m'), z = d.firstChild; col.insertBefore(z, at || null); fillIcons(c => c[0] === 'i' ? P.inv[+c.slice(1)] : null);
          /* 한 화면에 안 들어가면 덜 중요한 것부터 뺌: 도움말 문단 → 능력표 */
          const over = () => col.scrollHeight - col.clientHeight > 2; if (over() && at) at.style.display = 'none'; if (over()) { const t = z.querySelector('.zust'); if (t) t.remove(); if (at) at.style.display = ''; } if (!z.children.length) z.remove(); } } } catch (e) { console.warn(e); }
    return r; }; }

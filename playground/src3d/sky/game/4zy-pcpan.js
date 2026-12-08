/* ---------- r25b PC 가방·스킬 창 (스팀 r24 '가방·스킬 창이 휴대폰 옮긴 꼴') ----------
   마우스 PC(터치 아님, 너비 1000·높이 561 이상)에서만:
   (1) 가방 칸을 든 물건 수에 맞춰(한 줄 더 · 최소 두 줄) 빈 칸 벽을 없애고, 빈 자리에 '지금 능력'을 왼쪽 아래로 옮김
   (2) 칸에 마우스를 올리면 물건 카드 + 지금 낀 것과 나란히 비교(▲ 줄 포함)가 커서 옆에 뜸
   (3) 스킬 창: 스킬·트리 칸·궁극에 마우스를 올리면 그 설명 카드가 뜸
   휴대폰 창(.sk-fit 한 화면)은 그대로. 떠 있는 카드는 창 안(.sk-pn)에 붙여 다시 그릴 때 함께 지워짐. */
const pcpOn = () => !isTouch() && innerWidth >= 1000 && innerHeight >= 561;
const PCP_CSS = '.sk-pn .pctip{position:fixed;z-index:20;pointer-events:none;transform-origin:0 0;background:#2a2018;border:2px solid #c8a060;border-radius:10px;padding:8px;box-shadow:0 8px 24px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:6px;max-width:640px;color:#f3ead2}'
  + '.sk-pn .pctip .pcr{display:flex;gap:8px;align-items:flex-start}.sk-pn .pctip .pcr>div{width:290px}.sk-pn .pctip .pcr>div>.m{font-size:12px;color:#d8c29a;margin:0 0 3px 2px}'
  + '.sk-pn .pctip .sk-card{font-size:13px;line-height:1.45;margin:0;max-height:none;overflow:visible;height:auto}.sk-pn .pctip.sk1 .sk-card{border:0;background:none;box-shadow:none;padding:2px 4px}.sk-pn .pctip .sk-card .n{font-size:15px}.sk-pn .pctip .pcv{font-size:13px;padding:2px 4px}.sk-pn .pctip .pcv b.g{color:#7be08a}.sk-pn .pctip .pcv b.bd{color:#ff8a7a}'
  + '.sk-pn .pctip .rs{display:grid;grid-template-columns:auto 1fr auto;gap:1px 12px;font-size:12.5px;padding:2px 4px}.sk-pn .pctip .rs .r{display:contents}.sk-pn .pctip .rs .g{color:#7be08a;font-weight:800}.sk-pn .pctip .rs .bd{color:#ff8a7a;font-weight:800}.sk-pn .pctip .rs .v{color:#e8dcc0}'
  + '.sk-pn .pctip.sk1 .sk-card{width:330px}.sk-pn .pcst h4{margin:8px 0 3px}.sk-pn .pcst .sk-eqs{grid-template-columns:1fr 1fr;font-size:13px;margin:0}.sk-pn .pcst .sk-eqs .r:first-child{display:none}.sk-pn .pcbn{font-size:12px;color:#a8906a;font-weight:600}'
  + '.sk-pn .sk-card .st{position:static;text-align:left;text-shadow:none;padding:0;margin:2px 0;font-size:11.5px}'; /* 영어 페이지의 .st 규칙(화면 아래 글씨)이 장비 이야기 줄을 카드 밖 아래로 끌어내던 것 */
function pcpCss() { let st = document.getElementById('sk-pcp-css'); if (!st) { st = document.createElement('style'); st.id = 'sk-pcp-css'; st.textContent = PCP_CSS; } if (document.head.lastElementChild !== st) document.head.appendChild(st);
  if (!document.getElementById('sk-eqv-css')) { const s2 = document.createElement('style'); s2.id = 'sk-eqv-css'; s2.textContent = EQVCSS; document.head.appendChild(s2); } }
/* (1) 가방 칸 줄이기 + 능력표 왼쪽 아래 */
function pcpBag() { const P = G.P, gr = panel.querySelector('.sk-fit .sk-grid'); if (!gr) return; const cs = [...gr.children], cols = Math.max(1, getComputedStyle(gr).gridTemplateColumns.split(' ').length);
  const keep = Math.min(cs.length, Math.max(cols * 2, Math.ceil((P.inv.length + 1) / cols) * cols)); for (const c of cs.slice(keep)) c.remove();
  /* r28: 칸 수는 창 머리(가방 · 5/60칸) 한 곳에만(예전엔 머리 '5칸'과 가방 줄 '5/60칸'이 따로 있어 헷갈렸음) */
  if (SEL || SALV || SHOP) return; const L = panel.querySelector('.sk-fit>.sk-two>div:first-child'), R = panel.querySelector('.sk-fit>.sk-two>div:nth-child(2)'); if (!L || !R) return;
  const z = R.querySelector('.zust'); if (z) z.remove(); const d = document.createElement('div'); d.className = 'pcst'; d.innerHTML = uiFix(`<h4>지금 능력</h4>${eqvSheet(gearBase(P), null)}`); L.appendChild(d);
  if (L.scrollHeight - L.clientHeight > 2) d.remove(); const hp = R.querySelector('p.m'); if (hp) hp.innerHTML = uiFix('마우스를 올리면 지금 낀 것과 나란히 비교해요. 클릭하면 고르기, 두 번 클릭하면 빈 칸에 바로 껴요.'); }
/* (2)(3) 떠 있는 카드 */
let PCT = null;
function pcpTipEl() { if (PCT && PCT.parentNode === panel) return PCT; PCT = document.createElement('div'); PCT.className = 'pctip'; PCT.hidden = true; panel.appendChild(PCT); return PCT; }
function pcpHide() { if (PCT) PCT.hidden = true; }
function pcpItemTip(k) { const P = G.P, it = k[0] === 'i' ? P.inv[+k.slice(1)] : k[0] === 'e' ? P.eq[k.slice(1)] : null; if (!it) return '';
  if (it.g || k[0] === 'e') return `<div class="pcr sk1"><div>${itemCard(it, P)}</div></div>`;
  const cur = canWear(P, it) ? null : P.eq[slotFor(P, it)]; let top = '';
  const gc = gearCmpHtml(P, it, k); if (gc) { const t = document.createElement('div'); t.innerHTML = gc; const v = t.querySelector('.vs>b'), rs = t.querySelector('.rs'); top = (v ? `<div class="pcv">${v.outerHTML}</div>` : '') + (rs ? rs.outerHTML : ''); }
  return top + `<div class="pcr"><div><div class="m">이것</div>${itemCard(it, P)}</div>${cur ? `<div><div class="m">지금 낀 것</div>${itemCard(cur, P)}</div>` : ''}</div>`; }
function pcpSkTip(P, el) { if (el.dataset.tn) return tCard(P, el.dataset.tn).split('</div>')[0] + '</div>';
  if (el.classList.contains('sk-ult')) { const U = ULT[P.cls]; return `<div class="sk-card"><b style="font-size:15px">${U.name}</b> <small>· ${U.cd}초</small><br>${esc(U.desc)}</div>`; }
  const s = skFind(P, el.dataset.sk); if (!s) return ''; const lv = P.sk[s.id] || 0, fk = P.fork[s.id], F2 = fork2Of(s), f2 = P.fork2 && P.fork2[s.id];
  return `<div class="sk-card"><b style="font-size:15px">${s.name}</b> ${lv}/${SK_MAX}${P.lv < s.req ? ' · ' + lvT(s.req) + '부터' : ''}<br>${esc(s.desc)}<br>속성 ${elTag(P, s)}${WVT[s.id] ? ' · 바람 성질 <b style="color:#3a7fa8">' + WVN[WVT[s.id]] + '</b>' : ''}<br><small style="color:#8a7458">바람 ${s.cost} · 다시 쓰기 ${s.cd}초</small>${synText(P, s)}` /* r30: 바람·다시 쓰기는 늘 제 줄(영어 'Cooldown / 12s' 줄 끊김·줄 끝 '·') */
    + (fk != null && s.fork[fk] ? `<br>갈래 <b>${s.fork[fk][0]}</b> — ${esc(s.fork[fk][1])}` : `<br><small style="color:#8a7458">${lv >= 5 ? '클릭해서 갈래를 고를 수 있어요' : '5레벨에 갈래를 골라요'}</small>`)
    + (f2 != null && F2[f2] ? `<br>두 번째 갈래 <b>${F2[f2][0]}</b> — ${esc(F2[f2][1])}` : '') + '</div>'; }
function pcpMove(e) { if (!pcpOn() || !G || !G.P || !(PANEL === 'inv' || PANEL === 'skill' || PANEL === 'char')) return pcpHide();
  const t = e.target.closest && e.target.closest(PANEL === 'skill' ? '.sk-s[data-sk],.sk-tn[data-tn],.sk-ult' : '.sk-c[data-c]'); if (!t || t.closest('.pctip')) return pcpHide();
  const key = t.dataset.c || t.dataset.tn || t.dataset.sk || 'ult', T = pcpTipEl();
  if (T.dataset.k !== key || T.hidden) { const h = PANEL === 'skill' ? pcpSkTip(G.P, t) : pcpItemTip(key); if (!h) return pcpHide(); T.dataset.k = key; T.className = 'pctip' + (PANEL === 'skill' ? ' sk1' : ''); T.innerHTML = uiFix(h); T.hidden = false; }
  const bx = panel.querySelector('.sk-bx'), z0 = bx ? parseFloat(getComputedStyle(bx).zoom) || 1 : 1, z = Math.min(z0, (innerHeight - 16) / (T.offsetHeight || 1), (innerWidth - 16) / (T.offsetWidth || 1)); T.style.transform = `scale(${z})`; /* 낮은 화면(1280×720)에서 비교 카드가 화면보다 길면 줄여서 다 보이게 */
  const r = t.getBoundingClientRect(); if (pcpPlace(T, r, z)) return;
  const w = T.offsetWidth * z, hh = T.offsetHeight * z, W = innerWidth, H = innerHeight;
  const RC = PANEL === 'inv' && panel.querySelector('.sk-fit>.sk-two>div:nth-child(2)'); const GR = PANEL === 'inv' && panel.querySelector('.sk-fit .sk-grid'); let lx = Math.max(r.right + 12, RC ? RC.getBoundingClientRect().left - 20 : 0, GR ? GR.getBoundingClientRect().right + 14 : 0); /* r28 스토어 06: 가방 칸 맨 오른쪽 열 테두리까지 덮지 않게 */ /* 가방: 오른쪽 칸 위에 띄워 가방 칸을 덜 가림 */ if (lx + w > W - 8) lx = r.left - 12 - w; if (lx < 8) lx = Math.max(8, Math.min(W - w - 8, e.clientX + 16));
  let ty = r.top; if (ty + hh > H - 8) ty = Math.max(8, H - 8 - hh); T.style.left = Math.round(lx) + 'px'; T.style.top = Math.round(ty) + 'px'; }
/* r29 스토어 06 '툴팁이 가방 창 밖으로 넘치고 「숲지기 2/4」 한 벌 줄을 덮음': 창(.sk-bx) 안에서, 마우스 올린 칸·한 벌 줄(.sk-kit)·스킬 창 오른쪽 상자(바람 엮기·정령)를 안 덮는 빈 자리를
   칸 옆부터 찾아 놓는다. 자리가 없으면 카드를 조금씩(최대 0.66배) 줄여 다시 찾고, 그래도 없으면 옛 방식. */
function pcpPlace(T, r, z) { const bx = panel.querySelector('.sk-bx'); if (!bx) return false; const br = bx.getBoundingClientRect();
  const BL = Math.max(8, br.left + 10), BT = Math.max(8, br.top + 10), BR = Math.min(innerWidth - 8, br.right - 10), BB = Math.min(innerHeight - 8, br.bottom - 10);
  const prot = [[r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]]; for (const e of panel.querySelectorAll('.sk-fit .sk-kit, .sk-skw>div:nth-child(2)>div')) { const q = e.getBoundingClientRect(); if (q.width && q.height) prot.push([q.left, q.top, q.right, q.bottom]); }
  const W0 = T.offsetWidth, H0 = T.offsetHeight; if (!W0 || !H0) return false;
  for (const k of [1, .92, .85, .78, .72, .66]) { const zz = z * k, w = W0 * zz, h = H0 * zz; if (w > BR - BL || h > BB - BT) continue;
    const xs = [r.right + 12, r.left - 12 - w, BL, BR - w], ys = [r.top, BT, BB - h, r.bottom + 8, r.top - h - 8]; for (const p of prot) ys.push(p[3] + 8, p[1] - h - 8);
    let best = null; for (let lx of xs) for (let ty of ys) { lx = Math.max(BL, Math.min(BR - w, lx)); ty = Math.max(BT, Math.min(BB - h, ty));
      if (prot.some(p => lx < p[2] && lx + w > p[0] && ty < p[3] && ty + h > p[1])) continue; const d = Math.abs(lx - (r.right + 12)) + Math.abs(ty - r.top) * .6; if (!best || d < best[2]) best = [lx, ty, d]; }
    if (best) { T.style.transform = `scale(${zz})`; T.style.left = Math.round(best[0]) + 'px'; T.style.top = Math.round(best[1]) + 'px'; return true; } }
  return false; }
{ const f = render; render = function () { PCT = null; const r = f.apply(this, arguments);
    try { pcpCss(); if (pcpOn() && G && G.P) { if (PANEL === 'inv') pcpBag();
        if (!panel.dataset.pcp) { panel.dataset.pcp = 1; panel.addEventListener('mousemove', pcpMove); panel.addEventListener('mouseleave', pcpHide); panel.addEventListener('mousedown', pcpHide); } } } catch (e) { console.warn(e); }
    return r; }; }

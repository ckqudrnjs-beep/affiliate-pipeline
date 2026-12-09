/* 12/8 BK '한 화면에 모든 글이나 설명을 넣지 말고 따로 창을 열어서 보여주는 게 가독성·집중에 좋지 않을까?'
   기준: 첫 화면은 그림 + 한 줄 + 단추. 고를 때 꼭 볼 값(비용·얻는 것)은 그대로 두고, 읽을거리 덩어리는 '보기 ›' 단추로 작은 창(cpop)에서.
   - 기술 창: 오른쪽 바람 엮기·바람 정령 카드 → 한 줄 요약 + 보기
   - 가방 창: '지금 능력' 표(캐릭터 창에도 있음) · 긴 도움말 → 단추
   - 캐릭터 창: 날개 빛깔 목록 → 단추
   원래 칸(노드)을 그대로 작은 창으로 옮기므로 안의 단추·마우스 비교는 그대로 동작. #skydebug-cmoff 면 예전 그대로. */
const CALM = { off: /cmoff/.test(location.hash), open: null, pn: null };
function calmPop(bx, key, title, nodes) { const w = document.createElement('div'); w.className = 'cpop'; w.dataset.cp = key;
  w.innerHTML = `<div class="cpin"><div class="cph"><b>${esc(title)}</b><button class="sk-b cpx" data-cpx="1">닫기</button></div><div class="cpb"></div></div>`;
  const b = w.querySelector('.cpb'); nodes.forEach(n => n && b.appendChild(n)); bx.appendChild(w); if (CALM.open === key && CALM.pn === PANEL) w.classList.add('on'); return w; }
function calmBtn(label, sub, key) { const d = document.createElement('div'); d.className = 'cprow'; d.innerHTML = `<span><b>${esc(label)}</b>${sub ? ` <small>${esc(sub)}</small>` : ''}</span><button class="sk-b" data-cpo="${key}">보기 ›</button>`; return d; }
function calmApply() { const bx = panel.querySelector('.sk-bx'); if (!bx || bx.dataset.calm) return; bx.dataset.calm = 1;
  const txt = e => (e && e.textContent || '').replace(/\s+/g, ' ').trim();
  if (PANEL === 'skill') { const col = bx.querySelector('.sk-skd'); if (col) { [...col.querySelectorAll(':scope > .sk-card')].forEach((c, i) => { const t = c.querySelector(':scope > b'), sp = c.querySelector(':scope > span'), key = 'sk' + i;
        const ttl = txt(t) || '자세히', sub = sp ? txt(sp) : i === 0 ? '성질이 다른 기술을 이어 맞히면 터져요' : '';
        const row = calmBtn(ttl, sub, key); c.replaceWith(row); calmPop(bx, key, ttl, [c]); }); } }
  if (PANEL === 'inv') { const ps = bx.querySelector('.pcst'); if (ps) { const h = ps.querySelector('h4'), t = txt(h) || '능력', row = calmBtn(t, '', 'iv0'); ps.replaceWith(row); calmPop(bx, 'iv0', t, [ps]); if (h) h.remove(); }
    const tip = [...bx.querySelectorAll('p.m')].find(e => !e.childElementCount && txt(e).length > 40); if (tip) { const row = calmBtn('쓰는 법', '', 'iv1'); tip.replaceWith(row); calmPop(bx, 'iv1', '쓰는 법', [tip]); } }
  if (PANEL === 'char') { const ac = bx.querySelector('.sk-acts'), h = ac && ac.previousElementSibling; if (ac && h && h.tagName === 'H4') { const t = txt(h), t0 = h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent.trim() : t, row = calmBtn(t0 || t, `${ac.children.length}가지`, 'ch0'); h.replaceWith(row); calmPop(bx, 'ch0', t, [h, ac]); } } }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { if (!CALM.off && G && G.P && (PANEL === 'skill' || PANEL === 'inv' || PANEL === 'char')) calmApply(); else CALM.open = null;
    if (!panel.calmOn) { panel.calmOn = 1; panel.addEventListener('click', e => { const o = e.target.closest && e.target.closest('[data-cpo],[data-cpx]'); if (!o) { const w = e.target.closest && e.target.closest('.cpop'); if (w && e.target === w) { w.classList.remove('on'); CALM.open = null; } return; }
      e.stopPropagation(); const bx = panel.querySelector('.sk-bx'); if (!bx) return; if (o.dataset.cpx) { bx.querySelectorAll('.cpop.on').forEach(w => w.classList.remove('on')); CALM.open = null; return; }
      const w = bx.querySelector(`.cpop[data-cp="${o.dataset.cpo}"]`); if (w) { w.classList.add('on'); CALM.open = o.dataset.cpo; CALM.pn = PANEL; } }, true); } } catch (e) {} return r; }; }
{ const s = document.createElement('style'); s.textContent = '.sk-pn .sk-bx{position:relative}.sk-pn .cprow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin:0 0 7px;border-radius:10px;background:rgba(255,240,210,.06);border:1px solid rgba(255,220,150,.2);color:#ead9bb;font-size:13.5px}'
  + '.sk-pn .cprow small{color:#a89070;font-size:11.5px;margin-left:4px}.sk-pn .cprow .sk-b{margin:0;white-space:nowrap}'
  + '.sk-pn .cpop{display:none;position:absolute;inset:0;z-index:30;background:rgba(10,8,6,.55);border-radius:inherit;align-items:center;justify-content:center;padding:14px}.sk-pn .cpop.on{display:flex}'
  + '.sk-pn .cpin{background:#221c16;border:1px solid rgba(255,220,150,.35);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:min(620px,100%);width:100%;max-height:100%;overflow:auto;padding:10px 14px}'
  + '.sk-pn .cph{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:#fff3d0;font-size:15px}.sk-pn .cph .sk-b{margin:0}.sk-pn .cpb .sk-card{margin:0}'; document.head.appendChild(s); }

/* ---------- r30 (PC 블라인드 평가 r29) ----------
   1) PC 가방 마우스 카드가 창 글씨 위에 반쯤 걸쳐 '잘린 낱말'(Curren·Attack spe·ud-Net Belt)이 비어져 보였음
      → 가방 칸에 마우스를 올리면 카드가 오른쪽 칸(더 좋은 장비·한 벌 줄)을 통째로 맡아 그 자리에 뜨고, 오른쪽 칸 글씨는 숨김.
        어느 창이든 카드에 반쯤 걸친 글씨·그림은 카드가 떠 있는 동안 숨김(반 낱말 없음) + 카드 그림자 진하게.
   2) 전리품 떨어지는 순간: 한꺼번에 떨어진 물건이 등급 차례로 하나씩 튀어나옴(금화 → 보통 → 마법 → 이름난 → 전해진),
      튀어나올 때 등급 색 작은 고리가 퍼짐(바닥 빛기둥·이름 카드는 그대로).
   3) PC 피해 숫자: 치명타 0.64배, 큰 피해 0.78배, 보통 0.9배(1080p에서 '2660!'이 주인공을 덮었음). 휴대폰은 그대로. 합치기 규칙(r27)은 그대로.
   4) 어둠 굴 적이 '비치는 파란 유령': 굴 어둠(채도 빼기 + 청회색 곱하기 + 가장자리 어둠)이 적 그림에도 덮여 색·대비가 빠진 납작한 파란 덩어리가 됐음
      → 주인공처럼(zuHero) 적 몸도 어둠 위에 한 번 더 또렷하게(밝기 0.86 — 굴 분위기는 바닥·안개·가장자리가 맡음). */
const R30 = { off: 0, mq: [], mn: -1, k: 0, tk: '' };
const R30DL = [.05, .12, .2, .6, .3]; /* 등급(보통·손본·이름난·전해진·한 벌)별 튀어나오는 때(초): 전해진이 조금 쉬었다가 마지막 */
const R30CSS = '@media (min-width:1000px) and (pointer:fine){.sk-pn .sk-map .sk-lg{font-size:14px;gap:14px}.sk-pn .sk-map .sk-lg i{width:12px;height:12px}}.sk-pn .pctip{box-shadow:0 12px 36px rgba(0,0,0,.78),0 0 0 1px rgba(0,0,0,.55)}.sk-pn .r30h{visibility:hidden!important}.sk-pn .pctip small{white-space:nowrap}';
function r30Css() { if (!document.getElementById('sk-r30-css')) { const s = document.createElement('style'); s.id = 'sk-r30-css'; s.textContent = R30CSS; document.head.appendChild(s); } }
/* ---- 1) 마우스 카드 ---- */
function r30Unhide() { if (!panel) return; for (const e of panel.querySelectorAll('.r30h')) e.classList.remove('r30h'); R30.tk = ''; }
{ const f = pcpHide; pcpHide = function () { r30Unhide(); return f.apply(this, arguments); }; }
{ const f = pcpMove; pcpMove = function (e) { const r = f.apply(this, arguments); try { r30Tip(e); } catch (er) { console.warn(er); } return r; }; }
function r30Tip(e) { if (R30.off || !PCT || PCT.hidden || PCT.parentNode !== panel) return; r30Css(); const T = PCT;
  const cell = e.target.closest && e.target.closest(PANEL === 'skill' ? '.sk-s[data-sk],.sk-tn[data-tn],.sk-ult' : '.sk-c[data-c]'); if (!cell) return;
  const RC = PANEL === 'inv' && panel.querySelector('.sk-fit>.sk-two>div:nth-child(2)'), bx = panel.querySelector('.sk-bx'); let inRC = false;
  if (RC && bx && !RC.contains(cell)) { const q = RC.getBoundingClientRect(), br = bx.getBoundingClientRect(), W0 = T.offsetWidth, H0 = T.offsetHeight;
    if (W0 && H0 && q.width > 200) { const BB = Math.min(innerHeight - 8, br.bottom - 12), z = Math.min(parseFloat(getComputedStyle(bx).zoom) || 1, q.width / W0, (BB - q.top) / H0);
      T.style.transform = `scale(${z})`; T.style.left = Math.round(q.left + (q.width - W0 * z) / 2) + 'px'; T.style.top = Math.round(q.top) + 'px'; inRC = true; } }
  const tr = T.getBoundingClientRect(), key = [T.dataset.k, Math.round(tr.left), Math.round(tr.top), Math.round(tr.width)].join(); if (key === R30.tk) return; r30Unhide(); R30.tk = key;
  if (inRC) RC.classList.add('r30h');
  const L = tr.left - 2, Rr = tr.right + 2, Tp = tr.top - 2, B = tr.bottom + 2;
  for (const el of panel.querySelectorAll('.sk-bx *')) { if (el === T || T.contains(el) || el.contains(cell) || cell.contains(el) || el.closest('.r30h')) continue;
    let own = el.tagName === 'IMG' || el.tagName === 'CANVAS' || el.tagName === 'BUTTON' || el.classList.contains('sk-c'); if (!own) for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { own = true; break; } if (!own) continue;
    const bl = el.closest('button,.sk-s,.sk-tn,.sk-ult,.sk-c,.sk-row,.sk-b') || el; if (bl.contains(cell) || bl.closest('.r30h')) continue; /* 단추·칸은 통째로(반쪽 단추에 'Capstone'만 남지 않게) */
    const q = bl.getBoundingClientRect(); if (!q.width || !q.height) continue; if (q.right <= L || q.left >= Rr || q.bottom <= Tp || q.top >= B) continue;
    if (q.left >= L && q.right <= Rr && q.top >= Tp && q.bottom <= B) continue; /* 카드 밑에 다 덮인 것은 안 보이니 그대로 */
    bl.classList.add('r30h'); } }
/* ---- 2) 전리품 튀어나오기 ---- */
{ const f = drawDrop; drawDrop = function (d) {
    if (d.r30 == null) { d.r30 = 1; if (!R30.off && !d.mine && d.t >= 0 && d.t < .12) { const rr2 = d.gold ? -1 : d.it && !d.it.g ? d.it.r || 0 : 0; const dl = rr2 < 0 ? 0 : R30DL[Math.max(0, Math.min(4, rr2))] + (R30.k = (R30.k + 1) % 4) * .025; if (dl > 0) { d.t -= dl; d.r30 = 2; } } }
    if (d.t < 0) return; if (!R30.off && d.it && !d.it.g && d.it.r >= 1) r30Core(d); const r = f.apply(this, arguments); if (d.r30 === 2 && d.t < .55 && d.it && !d.it.g) r30Burst(d); return r; }; }
/* 등급 색 빛기둥 심: 더하기(lighter) 기둥은 밝은 하늘·구름 위에서 하얗게 바래 등급 색이 안 읽혔음 → 덮어 그리는 가는 색 심(손본 파랑도 기둥이 보이게) */
function r30Core(d) { const it = d.it, [sx, sy] = iso(d.x, d.y), col = itemColor(it), h = [0, 84, 170, 330, 330][it.r] * (d.t < .3 ? d.t / .3 : 1), w = it.r >= 3 ? 3.4 : 2.4; if (h < 2) return;
  const g = x.createLinearGradient(0, sy - h, 0, sy); g.addColorStop(0, col + '00'); g.addColorStop(.6, col + 'b0'); g.addColorStop(1, col); x.save(); x.globalAlpha = .75; x.fillStyle = g; x.fillRect(sx - w / 2, sy - h, w, h); x.restore(); }
function r30Burst(d) { const it = d.it, k = Math.min(1, d.t / .55), e = 1 - Math.pow(1 - k, 3), [sx, sy] = iso(d.x, d.y), col = itemColor(it), rk = it.r || 0, R = (9 + rk * 6) * (.35 + e * .95);
  x.save(); x.globalAlpha = (1 - k) * (rk >= 1 ? .95 : .55); x.strokeStyle = col; x.lineWidth = (rk >= 3 ? 3.2 : 2.2) * (1 - k * .6); x.beginPath(); x.ellipse(sx, sy, R, R * .5, 0, 0, TAU); x.stroke();
  if (rk >= 1) { x.fillStyle = col; const n = 4 + rk * 2; for (let i = 0; i < n; i++) { const a = i / n * TAU + d.x * 3, q = R * (1.1 + e * .3); x.beginPath(); x.arc(sx + Math.cos(a) * q, sy + Math.sin(a) * q * .5 - e * 6, 1.8 * (1 - k * .5), 0, TAU); x.fill(); } }
  x.restore(); x.globalAlpha = 1; }
/* ---- 3) PC 피해 숫자 크기 ---- */
{ const f = mzFont; mzFont = function (t) { const s = f.apply(this, arguments); if (R30.off || TOUCH.on || isTouch()) return s; const m = /^(\d+) (\d+)px /.exec(s); if (!m) return s;
    const k = t.big ? .64 : (t.sz || 0) > .35 ? .78 : .9; return m[1] + ' ' + Math.max(12, Math.round(+m[2] * k)) + 'px '; }; }
/* ---- 4) 어둠 굴 적 또렷하게 ---- */
{ const f = mobAcc2; mobAcc2 = function (m, X, Y, sc, c, a) { if (!R30.off && G && typeof dgOn === 'function' && dgOn() && !m.dead && !m.toss && !m.fl && !m.hang) { if (R30.mn !== G.drawN) { R30.mn = G.drawN; R30.mq.length = 0; }
      if (R30.mq.length < 60) R30.mq.push([m, x.getTransform(), mobIm(m.D), c, mobFrame(m), X, Y, sc, a == null ? 1 : a]); } return f.apply(this, arguments); }; }
function r30Mobs() { if (R30.off || R30.mn !== G.drawN || !R30.mq.length) return; const lo = OPT.q === 'lo'; x.save(); if (!lo) x.filter = 'brightness(0.86)';
  for (const [m, T, im, c, fr, X, Y, sc, a] of R30.mq) { if (!im || m.dead) continue; const [cw2, ch2, ax, ay] = c; x.setTransform(T); x.globalAlpha = a; x.shadowColor = 'rgba(12,10,18,.9)'; x.shadowBlur = lo ? 0 : 4; x.drawImage(im, fr * cw2, m.dir * ch2, cw2, ch2, X - ax * sc, Y - ay * sc, cw2 * sc, ch2 * sc); }
  x.filter = 'none'; x.restore(); x.globalAlpha = 1; x.shadowBlur = 0; R30.mq.length = 0; }
/* 굴에서는 정예 이름판·늦은 땅 글씨(r25NpFlush·r28Late)를 어둠 뒤·다시 그린 적 위로 미룸(적 몸에 이름판이 묻히거나 어둡게 바래지 않게) */
{ const f = r25NpFlush; r25NpFlush = function () { if (!R30.off && !R30.late && G && dgOn()) return; return f.apply(this, arguments); }; }
{ const f = r28Late; r28Late = function () { if (!R30.off && !R30.late && G && dgOn()) return; return f.apply(this, arguments); }; }
{ const f = zuHero; zuHero = function () { r30Mobs(); R30.late = 1; try { r25NpFlush(); r28Late(); } finally { R30.late = 0; } return f.apply(this, arguments); }; }
if (DEBUG) window.__r30 = R30;
{ const f = render; render = function () { const r = f.apply(this, arguments); try { r30Css(); } catch (e) { } return r; }; }

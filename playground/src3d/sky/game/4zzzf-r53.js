/* r53(12/10 평가 '화면에 마우스 표시가 없음' 4/7): PC 기술 줄 왼쪽 위에 작은 마우스 그림 — 왼쪽 단추 이동·적 누르면 공격, 오른쪽 단추 제자리 공격. 3레벨 뒤에도 늘 보임(글씨 줄은 3레벨까지) */
const R53 = { off: /r53off/.test(location.hash), n: { hit: 0, bnc: 0, rol: 0, tbm: 0 } }; if (typeof DEBUG !== 'undefined' && DEBUG) window.__r53 = R53;
function r53Mouse(g, s) {
  const mx = g.L + 6 * s, my = g.top - 30 * s, w = 13 * s, h = 19 * s; x.save();
  x.fillStyle = 'rgba(24,17,10,.88)'; rr(mx - 3 * s, my - 3 * s, w + 6 * s, h + 6 * s, 6 * s); x.fill();
  x.fillStyle = '#f3ead2'; rr(mx, my, w, h, w / 2); x.fill();
  x.fillStyle = '#7fd0f0'; x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.lineTo(mx, my + h * .45); x.arcTo(mx, my, mx + w / 2, my, w / 2); x.closePath(); x.fill();
  x.fillStyle = '#ffb04a'; x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.lineTo(mx + w, my + h * .45); x.arcTo(mx + w, my, mx + w / 2, my, w / 2); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(40,28,16,.9)'; x.lineWidth = Math.max(1, s * .8); rr(mx, my, w, h, w / 2); x.stroke(); x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.moveTo(mx, my + h * .45); x.lineTo(mx + w, my + h * .45); x.stroke();
  x.font = `800 ${Math.round(9.5 * s)}px system-ui`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.6)';
  const a = LANG === 'en' ? 'Move' : '이동', b = LANG === 'en' ? 'Attack' : '공격', tx = mx + w + 7 * s; x.strokeText(a, tx, my + h * .28); x.fillStyle = '#9fdcf5'; x.fillText(a, tx, my + h * .28);
  x.strokeText(b, tx, my + h * .78); x.fillStyle = '#ffc77a'; x.fillText(b, tx, my + h * .78); x.restore(); }
{ const f = pcBar; pcBar = function (cw, ch, s) { const r = f.apply(this, arguments); if (!R53.off && !isTouch() && !PANEL && !(RN.ui && RN.on) && !G.ci) r53Mouse(pcGeo(cw, ch, s), s); /* r54: 창이 열려 있으면 안 그림 */ return r; }; }
/* r53(평가 '층마다 똑같은 초록 땅'): 바람탑 한 판의 2층은 가을 주황빛, 3층은 서늘한 물빛 — 섬 윗면 그림(캐시)에 색만 입힘(밝기는 그대로, 'color' 섞기). #r53off 로 끔 */
const R53FL = [null, ['#e8901e', .6], ['#3fb0e0', .55, '#7fb8a8', .5]]; /* 3층: 바탕 그림이 옅어(구름 섬) 먼저 'multiply'로 눌러 진하게 */
{ const f = islandTop; islandTop = function (Wd, s, g, T) { const fl = !R53.off && G && G.run && RN && RN.S ? (RN.S.f | 0) : 0, k = R53FL[fl] ? fl : 0;
    if (g._r53 !== k) { g.tc = null; g._r53 = k; }
    const had = g.tc, c = f.apply(this, arguments); if (c && c !== had && k) { const S = g.tcS || Math.min(T.S, 2.4, Math.sqrt(3.5e6 / ((g.maxx - g.minx + 20) * (g.maxy - g.miny + 20)))), pad = 10, q = c.getContext('2d');
      q.save(); q.setTransform(S, 0, 0, S, (pad - g.minx) * S, (pad - g.miny) * S); q.clip(g.top); const W0 = g.minx - pad, H0 = g.miny - pad, W1 = g.maxx - g.minx + pad * 2, H1 = g.maxy - g.miny + pad * 2; if (R53FL[k][2]) { q.globalCompositeOperation = 'multiply'; q.globalAlpha = R53FL[k][3]; q.fillStyle = R53FL[k][2]; q.fillRect(W0, H0, W1, H1); } q.globalCompositeOperation = 'hue'; q.globalAlpha = R53FL[k][1]; q.fillStyle = R53FL[k][0]; q.fillRect(g.minx - pad, g.miny - pad, g.maxx - g.minx + pad * 2, g.maxy - g.miny + pad * 2); q.restore(); }
    return c; }; }
/* r53(평가 '치는 맛이 숫자로만 보임'): 내 한 방에 맞은 적 뒤쪽으로 짧은 흰 바람 줄 3개(0.14초) — 밀려나는 쪽이 사진에도 보이게 */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { const r = f.apply(this, arguments);
    try { if (!R53.off && m && !(o && o.tick) && G.P && !m.toss && (!m._r53 || G.t - m._r53 > .12)) { m._r53 = G.t; const dx = m.x - G.P.x, dy = m.y - G.P.y, d = Math.hypot(dx, dy) || 1; G.fx.push({ k: 'r53kb', x: m.x, y: m.y, ux: dx / d, uy: dy / d, t: 0, life: crit ? .2 : .14, cr: !!crit }); } } catch (e) {}
    return r; }; }
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k !== 'r53kb') return f.apply(this, arguments);
    const [ax, ay] = iso(fx.x, fx.y), [bx, by] = iso(fx.x + fx.ux, fx.y + fx.uy), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, e = 1 - (1 - k) * (1 - k);
    x.save(); x.lineCap = 'round'; x.strokeStyle = fx.cr ? '#fff2b0' : '#ffffff'; x.globalAlpha = (1 - k) * .9;
    for (let i = -1; i <= 1; i++) { const ox = -uy * i * 9, oy = ux * i * 6, s0 = 14 + e * 18 + Math.abs(i) * 4, s1 = s0 + (fx.cr ? 30 : 22) * (1 - k * .5); const w = (i ? 3 : 4.6) * (1 - k * .5); x.beginPath(); x.moveTo(sx + ox + ux * s0, sy - 24 + oy + uy * s0); x.lineTo(sx + ox + ux * s1, sy - 24 + oy + uy * s1); x.strokeStyle = 'rgba(40,28,16,.55)'; x.lineWidth = w + 2.4; x.stroke(); x.strokeStyle = fx.cr ? '#fff2b0' : '#ffffff'; x.lineWidth = w; x.stroke(); }
    x.restore(); return true; }; }
/* r53(평가 '장비가 +% 숫자만 다름'): 하늘길 장비에 움직임을 바꾸는 옵션 셋.
   벼랑 튕김(bnc): 섬 끝 2칸 안에서 내 한 방에 맞은 적이 확률로 섬 밖까지 튕겨 나감 · 구르기 밀침(rol): 구르기 시작에 둘레 적을 밀쳐 냄 · 날림 돌풍(tbm): 적을 날리면 떠난 자리 둘레 적이 밀려남 */
Object.assign(RN3GA, { bnc: [8, 12, 16, 22], rol: [40, 60, 80, 100], tbm: [40, 60, 80, 100] });
{ const f = rn3AfxT; rn3AfxT = function (id, v) { if (id === 'bnc') return `섬 끝 2칸 안에서 맞은 적이 ${v}% 확률로 튕겨 나가요`; if (id === 'rol') return `구르면 둘레 적을 밀쳐 내요 (세기 ${v}%)`; if (id === 'tbm') return `적을 날리면 둘레 적이 바람에 밀려나요 (세기 ${v}%)`; return f.apply(this, arguments); }; }
{ const W = { bnc: .9, rol: .25, tbm: .25 }, f = rn3Score; rn3Score = function (it) { let s = f.apply(this, arguments); if (it && it.af) for (const [k, v] of it.af) if (W[k]) s += (W[k] - 1) * v; return s; }; }
const r53Gx = () => (typeof RN3 !== 'undefined' && !RN3.off && RN.on && G && G.run && RN.S ? rn3F() : null);
function r53Push(x0, y0, R, F) { let n = 0; for (const o of G.mobs) { if (o.dead || o.fl || o.toss || o.D.big || o.D.boss) continue; const dx = o.x - x0, dy = o.y - y0, d = Math.hypot(dx, dy); if (d > R || d < .01) continue; knock(o, dx, dy, F * (1 - d / R * .4)); n++; }
  if (n) G.fx.push({ k: 'ring', x: x0, y: y0, r: R, t: 0, life: .32, c: '#dff4ff' }); return n; }
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { const alive = m && !m.dead, r = f.apply(this, arguments);
    try { const F = !R53.off && alive && !(o && o.tick) && r53Gx(); if (F) R53.n.hit++; if (F && F.bnc && !m.dead && !m.toss && !m.fl && !m.D.big && !m.D.boss && Math.random() * 100 < F.bnc) { const dx = m.x - G.P.x, dy = m.y - G.P.y, d = Math.hypot(dx, dy) || 1, e = tossEdge(m, dx / d, dy / d); if (e && e < 2) { knock(m, dx / d, dy / d, 7); R53.n.bnc++; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '튕김!', c: '#9fe4ff', small: 1 }); } } } catch (e) {}
    return r; }; }
{ const f = tossKill; tossKill = function (m) { const x0 = m && m.x, y0 = m && m.y, r = f.apply(this, arguments); try { const F = !R53.off && r53Gx(); if (F && F.tbm) R53.n.tbm += r53Push(x0, y0, 1.8, 2.4 * F.tbm / 100); } catch (e) {} return r; }; }
{ const f = update; update = function (dt) { const r = f.apply(this, arguments); try { const P = G && G.P; if (P) { const on = P.dodge > 0; if (on && !P._r53d) { const F = !R53.off && r53Gx(); if (F && F.rol) R53.n.rol += 1 + 0 * r53Push(P.x, P.y, 2.2, 2.8 * F.rol / 100); } P._r53d = on; } } catch (e) {} return r; }; }
Object.assign(L4.PRE, { bnc: '튕겨 내는', rol: '밀쳐 내는', tbm: '돌풍 부는' });
/* r53(평가 '끝 화면 가진 유물 제목이 윗줄에 붙음'): 끝 화면 오른쪽 제목 위아래 숨 */
{ const st = document.createElement('style'); st.textContent = 'body .rn-side h4{margin:16px 0 6px!important}body .rn-side h4:first-child{margin-top:4px!important}'; document.head.appendChild(st); }
/* r55(평가 '제목 화면이 창 하나뿐, 대표 그림·로고 없음'): PC 넓은 화면은 대표 그림(title-key.webp, 섬 끝에서 솜뭉치를 날리는 방패지기)을 깔고
   왼쪽 위에 큰 제목 글씨, 고르기 창은 왼쪽 아래로. 폰·좁은 화면은 예전 그대로. #r53off 로 끔 */
{ const st = document.createElement('style'); const K = `url(${IMG}title-key.webp?v=__ASSETV__)`;
  st.textContent = `@media (min-width:1000px) and (min-height:620px){html:not(.r53off) body .sk-ov .sk-pn:has(.sk-title){background:linear-gradient(90deg,rgba(10,8,6,.55),rgba(10,8,6,.05) 55%),${K} center/cover no-repeat!important;display:block!important}`
    + `html:not(.r53off) .sk-pn .sk-bx.sk-title{position:absolute!important;left:3.2vw;bottom:3.5vh;top:auto!important;margin:0!important;transform:none!important;max-width:min(860px,52vw)!important;background:rgba(28,22,16,.88)!important;border:2px solid #9a7440!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px rgba(255,215,140,.25),0 16px 44px rgba(0,0,0,.6)!important}`
    + `html:not(.r53off) .sk-pn .sk-title .t,html:not(.r53off) .sk-pn .sk-title>p{display:none!important}`
    + `.r53logo{position:absolute;left:3.6vw;top:5vh;pointer-events:none;font-family:SkyJua,system-ui;color:#fff3d6;font-size:clamp(56px,6.4vw,112px);line-height:1;letter-spacing:.02em;-webkit-text-stroke:3px #4a2c14;paint-order:stroke fill;text-shadow:0 5px 0 #4a2c14,0 10px 24px rgba(0,0,0,.45);transform:rotate(-2deg)}`
    + `.r53logo small{display:block;margin-top:14px;font-size:clamp(15px,1.25vw,21px);letter-spacing:.08em;-webkit-text-stroke:0;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.7);transform:rotate(2deg)}}`
    + `@media not all and (min-width:1000px) and (min-height:620px){.r53logo{display:none}}`;
  document.head.appendChild(st); if (R53.off) document.documentElement.classList.add('r53off'); }
{ const f = title; title = function () { const r = f.apply(this, arguments); try { if (!R53.off) { const bx = panel.querySelector('.sk-title'), t = bx && bx.querySelector('.t'), p = bx && bx.querySelector(':scope>p'); if (t && !panel.querySelector('.r53logo')) { const d = document.createElement('div'); d.className = 'r53logo'; d.textContent = t.textContent; if (p) { const sm = document.createElement('small'); sm.textContent = (p.textContent || '').split(/(?<=[.。])\s*/)[0] || ''; d.appendChild(sm); } panel.appendChild(d); } } } catch (e) {} return r; }; }
/* r55(평가 '창이 검은 웹 상자'): 모든 창에 놋쇠 두 줄 테두리 + 위쪽 따뜻한 빛 — 무늬 그림 없이 CSS만 */
{ const st = document.createElement('style'); st.textContent = `html:not(.r53off) body .sk-ov .sk-bx:not(.sk-title),html:not(.r53off) body .sk-ov .sk-pn .rn{border:2px solid #8a6a3a!important;border-radius:10px!important;background:radial-gradient(ellipse at 50% -10%,rgba(255,196,120,.10),transparent 55%),linear-gradient(#2b231b,#1d1813)!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px rgba(255,215,140,.22),inset 0 0 0 5px rgba(18,14,10,.85),inset 0 0 0 6px rgba(160,120,64,.38),0 14px 40px rgba(0,0,0,.55)!important}`; document.head.appendChild(st); }
/* 시험 도구(r55): 찍기용 '반 무적' G.god === 2 — 피해는 그대로 받아 생명 칸이 실제처럼 줄고, 35% 밑으로만 안 내려감(평가 사진이 늘 생명 가득이던 문제). DEBUG 전용 */
{ const f = hurtPlayer; hurtPlayer = function (d) { if (!(DEBUG && G && G.god === 2 && G.P)) return f.apply(this, arguments); const P = G.P, lo = Math.ceil(P.mhp * .35), dd = Math.min(+d || 0, P.hp - lo); if (dd <= 0) return; const a = Array.from(arguments); a[0] = dd; G.god = 0; try { return f.apply(this, a); } finally { G.god = 2; } }; }
/* r56(평가 '싸움마다 같은 연못·수레·폐허 배치'): 한 층 안에서도 싸움 칸마다 섬을 새로 짓는다(같은 장 땅, 칸 번호로 씨앗만 바꿈).
   들어가기 전 rnSave로 생명·기술·물약을 적어 두고 rnBoot로 다시 세움. 봇 시험(RN.sim)은 그대로 */
{ const f = rnFight; rnFight = function (n) { try { const S = RN.S; if (!R53.off && S && !RN.sim && G && G.run && n && S.r53n !== n.id + S.f * 100) { const first = S.r53n == null || S.r53f !== S.f; S.r53n = n.id + S.f * 100; S.r53f = S.f; if (!first) { rnSave(); const s0 = S.seed; S.seed = (s0 + (n.id + 1) * 7919 + S.f * 104729) >>> 0; try { rnBoot(S); } finally { S.seed = s0; } } } } catch (e) {} return f.apply(this, arguments); }; }
/* r56(평가 '목표 진행이 옆 창에만'): 몰이 — 달아나는 적 발밑에 빨간 점선 고리 + 달아나는 쪽 화살표(땅에), 놓치기 직전(섬 끝 3칸 안)엔 고리가 깜빡임 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); try { const R = !R53.off && RN.on && RN.room, o = R && !R.done && R.obj; if (o && o.k === 'herd') { x.save(); x.lineCap = 'round';
    for (const m of G.mobs) { if (!m.rgRun || m.dead || m.fl || m.toss) continue; const [sx, sy] = iso(m.x, m.y), dx = m.x - R.cx, dy = m.y - R.cy, d = Math.hypot(dx, dy) || 1, near = d > RN_AR - 3, bl = near ? (Math.sin(G.t * 14) > 0 ? 1 : .45) : .8;
      x.globalAlpha = bl; x.strokeStyle = '#ff5a48'; x.lineWidth = 2.4; x.setLineDash([5, 4]); x.beginPath(); x.ellipse(sx, sy, TW * .3, TH * .3, 0, 0, TAU); x.stroke(); x.setLineDash([]);
      const [ax, ay] = iso(m.x + dx / d * .9, m.y + dy / d * .9), [bx, by] = iso(m.x + dx / d * 1.7, m.y + dy / d * 1.7), ux = bx - ax, uy = by - ay, L = Math.hypot(ux, uy) || 1;
      x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.moveTo(bx, by); x.lineTo(bx - ux / L * 8 - uy / L * 6, by - uy / L * 8 + ux / L * 6); x.moveTo(bx, by); x.lineTo(bx - ux / L * 8 + uy / L * 6, by - uy / L * 8 - ux / L * 6); x.stroke(); }
    x.restore(); x.globalAlpha = 1; } } catch (e) {} return r; }; }

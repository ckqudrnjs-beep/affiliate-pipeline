/* ---------- 4zzzj-r3fix.js — 장르 1위 기준 비평 3라운드 고침 (12/13) ----------
   1) 쓰러졌다 일어난 뒤 2초 무적이 실제로 지켜지게: hurtPlayer 맨 앞(가장 바깥 감싸기)에서 실제 시간 2초 동안 모든 피해(근접·화살·바닥·지속)를 막음.
      일어난 그 프레임에 바로 밀어내고, 2초 동안 다시 2.6칸 안으로 들어오는 적도 계속 밀어냄. 주인공 발밑·몸 둘레 반짝임으로 보임.
   2) 적을 눌렀는데 옆 마을 사람 말 걸기가 열림 → 누른 곳 1.2칸 안(또는 적 몸 위)에 적이 있으면 공격이 이김. 말 걸기는 적이 없을 때만(또는 F·머리 위 표시).
   3) 휴대폰 가로(높이 420px 이하) 말 걸기 창: 아래에 붙이고 높이 46vh까지, 얼굴 40px, 글씨 13px 이상, 단추 44px 이상.
   4) PC 하늘길 지도: 가로 지도(min(1100px, 80vw))로 크게, 이름표 실제 14px 이상, 옆 정보는 지도 아래 세 칸.
   5) 맞는 맛(방법 바꿈 · 그림만): 주인공 기본 공격 몸짓 — 0.15칸 내딛었다 돌아옴 + 몸 눌림·늘어남,
      근접(방패지기·검객·종지기)은 직업 색 휘두름 자국, 원거리(바람술사·덫사냥꾼)는 쏘는 빛 + 뒤로 밀림.
      맞은 적: 실제 0.08초 몸 전체 흰 번쩍임 + 작은 조각 6~10개, 피해 숫자 30px 이상·굵은 테, 맞은 적은 0.3초 테두리를 맨 위에 그려 건물 뒤에서도 보임.
      멈춤(hitstop)은 실제 시간으로 지킴(느린 헤드리스·느린 기기에서 한 프레임에 다 써 버리던 것) — 동기 반복(봇·step)은 갱신 횟수 상한으로 막힘 없음.
   6) 바람 깨침 고르기 창이 싸움 한가운데 열림 → 6칸 안에 깨어 있는 적·보스 띠·방금 맞음/때림이면 미루고 작은 알림, 1.5초 조용하면 열림.
   끄개: #skydebug-r3off 또는 __sky.r3().off = 1. 피해·체력·드롭·점수·저장·적 수·난이도는 바꾸지 않는다. */
const ZJ = { off: /r3off/.test(location.hash), revAt: -1e9, dead0: 0, blocked: 0, ba: null, quietAt: 0, gwToast: 0, hs: null, hsLog: [], ring: new Map() };
const zjCalm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const zjInv = () => !ZJ.off && G && G.P && !G.run && performance.now() - ZJ.revAt < 2000;

/* ---- 1) 일어난 뒤 2초 무적 ---- */
function zjRevived() { const P = G.P; if (performance.now() - ZJ.revAt < 2500) return; ZJ.revAt = performance.now(); P.inv0 = Math.max(P.inv0 || 0, 2); zjPush(4.2, 1);
  for (let i = G.proj.length - 1; i >= 0; i--) { const q = G.proj[i]; if (q && (q.foe || q.mob || q.enemy || q.src) && hyp(q.x - P.x, q.y - P.y) < 3) G.proj.splice(i, 1); } }
/* 가까운 적을 바깥으로: far 칸까지(걸을 수 있는 자리), 처음엔 한 번에, 그 뒤엔 조금씩 */
function zjPush(far, snap) { const P = G.P; for (const m of G.mobs) { if (m.dead || m.D.boss || m.fl || m.toss) continue; const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy); if (d >= (snap ? far : 2.6)) continue;
    const ux = d > .01 ? dx / d : 1, uy = d > .01 ? dy / d : 0;
    if (snap) { for (let s = far; s <= far + 4; s += .4) { const nx = P.x + ux * s, ny = P.y + uy * s; if (m.D.fly || walk(G.Wd, nx, ny)) { m.x = nx; m.y = ny; break; } } }
    else { const st = Math.min(.18, 2.6 - d), nx = m.x + ux * st, ny = m.y + uy * st; if (m.D.fly || walk(G.Wd, nx, ny)) { m.x = nx; m.y = ny; } }
    m.cd = Math.max(m.cd || 0, .4); } }
{ const f = hurtPlayer; hurtPlayer = function (d, src) { const P = G && G.P; if (!ZJ.off && P && !G.run) { if (ZJ.dead0 && !P.dead) zjRevived(); if (zjInv()) { ZJ.blocked++; return; } } return f.apply(this, arguments); }; }
function zjShimmer(P, sx, sy) { const k = (performance.now() - ZJ.revAt) / 2000, a = k > .8 ? (1 - k) / .2 : 1, t = performance.now() / 1000; x.save(); x.globalAlpha = Math.max(0, a);
  const pu = .5 + .5 * Math.sin(t * 12); x.shadowColor = '#7fe0ff'; x.shadowBlur = 10; x.lineWidth = 3.5; x.strokeStyle = `rgba(200,244,255,${.7 + .3 * pu})`; x.beginPath(); x.ellipse(sx, sy, 28 + pu * 4, 14 + pu * 2, 0, 0, TAU); x.stroke();
  x.lineWidth = 2; x.strokeStyle = '#ffffff'; x.beginPath(); x.ellipse(sx, sy - 34, 30 + pu * 3, 44 + pu * 3, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.beginPath(); x.ellipse(sx, sy - 34, 30 + pu * 3, 44 + pu * 3, 0, Math.PI * .08, Math.PI * .92); x.stroke();
  x.shadowBlur = 6; for (let i = 0; i < 8; i++) { const ag = t * 2.6 + i / 8 * TAU, h = 6 + ((t * 46 + i * 11) % 72), px = sx + Math.cos(ag) * 26, py = sy - h + Math.sin(ag) * 7, r = 4.5 + (i % 2) * 1.5;
    x.fillStyle = i % 2 ? '#ffffff' : '#c8f4ff'; x.beginPath(); x.moveTo(px, py - r * 1.7); x.lineTo(px + r * .45, py - r * .45); x.lineTo(px + r * 1.7, py); x.lineTo(px + r * .45, py + r * .45); x.lineTo(px, py + r * 1.7); x.lineTo(px - r * .45, py + r * .45); x.lineTo(px - r * 1.7, py); x.lineTo(px - r * .45, py - r * .45); x.closePath(); x.fill(); }
  x.restore(); x.globalAlpha = 1; x.shadowBlur = 0; }

/* ---- 2) 적을 누르면 공격이 이김 ---- */
function zjMobPick(px, py) { const V = view(), Z = V.Z, [wx, wy] = unIso((px - V.ox) / Z, (py - V.oy) / Z); let best = null, bd = 1e9;
  for (const m of G.mobs) { if (m.dead || m.fl || m.toss || !(m.hp > 0)) continue; const dw = hyp(m.x - wx, m.y - wy), [sx, sy] = iso(m.x, m.y), X = V.ox + sx * Z, Y = V.oy + sy * Z, hh = (m.D.boss ? 120 : m.D.mini ? 84 : 54) * Z;
    const onB = Math.abs(px - X) < 24 * Z && py > Y - hh && py < Y + 10 * Z; if (dw > 1.2 && !onB) continue; const s = onB ? Math.min(dw, .4) : dw; if (s < bd) { bd = s; best = m; } }
  return best; }
{ const f = clickWorld; clickWorld = function (px, py) { if (ZJ.off || !G || !G.P || PANEL) return f.apply(this, arguments); const m = zjMobPick(px, py);
  if (m) { const P = G.P; P.tgt = m; P.path = null; P.goal = null; ZJ.pick = m; return; } return f.apply(this, arguments); }; }

/* ---- 5) 맞는 맛 ---- */
const ZJ_MELEE = { warden: 1, drifter: 1, ringer: 1 };
{ const f = basicAttack; basicAttack = function () { const r = f.apply(this, arguments); const P = G && G.P; if (r && P && !ZJ.off) { const [ax, ay] = P.aim || dirW(P.dir); ZJ.ba = { t0: G.t, dur: Math.max(.2, P.atkDur || .4), ax, ay, flip: ZJ.ba ? -ZJ.ba.flip || 1 : 1, mel: !!ZJ_MELEE[P.cls], col: CLASSES[P.cls].col || '#ffffff' }; ZJ.atkAt = performance.now(); } return r; }; }
function zjAtk(P) { const A = ZJ.ba; if (!A || P.dead) return null; const k = (G.t - A.t0) / A.dur; if (k < 0 || k > 1.1) return null; return { A, k }; }
function zjPose(A, k) { let lu = 0, kx = 1, ky = 1; const s = t => t * t * (3 - 2 * t);
  if (A.mel) { if (k < .3) { const e = s(k / .3); lu = -.04 * e; kx = 1 + .06 * e; ky = 1 - .06 * e; } else if (k < .55) { const e = s((k - .3) / .25); lu = -.04 + .19 * e; kx = 1.06 - .12 * e; ky = .94 + .13 * e; } else { const e = s(Math.min(1, (k - .55) / .45)); lu = .15 * (1 - e); kx = .94 + .06 * e; ky = 1.07 - .07 * e; } }
  else { if (k < .4) { const e = s(k / .4); kx = 1 + .04 * e; ky = 1 - .05 * e; } else if (k < .62) { const e = s((k - .4) / .22); lu = -.07 * e; kx = 1.04 - .08 * e; ky = .95 + .09 * e; } else { const e = s(Math.min(1, (k - .62) / .38)); lu = -.07 * (1 - e); kx = .96 + .04 * e; ky = 1.04 - .04 * e; } }
  const [ox, oy] = iso(A.ax * lu, A.ay * lu); return { ox, oy, kx, ky }; }
function zjTrail(A, k, sx, sy) { const [ix, iy] = iso(A.ax, A.ay), a0 = Math.atan2(iy, ix), il = Math.max(1e-3, hyp(ix, iy)), cy = sy - 26 + iy / il * 10; sx += ix / il * 14;
  if (A.mel) { if (k < .26 || k > .8) return; const u = (k - .26) / .54, e = 1 - Math.pow(1 - Math.min(1, u * 1.5), 3), sw = 1.1, h = a0 - sw * A.flip + 2 * sw * A.flip * e, tl = 1.5, al = u < .7 ? 1 : 1 - (u - .7) / .3;
    x.save(); x.lineCap = 'round'; const R = 40, N = 9;
    for (let i = 0; i < N; i++) { const q0 = i / N, q1 = (i + 1) / N, b0 = h - tl * A.flip * Math.min(e, 1) * q0, b1 = h - tl * A.flip * Math.min(e, 1) * q1, w = 11 * (1 - q0);
      x.globalAlpha = al * (1 - q0) * .95; x.strokeStyle = A.col; x.lineWidth = w + 3; x.beginPath(); x.ellipse(sx, cy, R, R * .62, 0, Math.min(b0, b1), Math.max(b0, b1)); x.stroke();
      x.globalAlpha = al * (1 - q0); x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, w * .4); x.stroke(); }
    x.restore(); x.globalAlpha = 1; return; }
  if (k < .38 || k > .7) return; const u = (k - .38) / .32, pop = u < .3 ? u / .3 : 1 - (u - .3) / .7, hx = sx + ix / il * 12, hy = cy + iy / il * 12;
  x.save(); x.globalAlpha = Math.max(0, pop); const R = 10 + 20 * pop; x.strokeStyle = A.col; x.lineWidth = 3; x.beginPath(); x.ellipse(hx, hy, R * 1.5, R * 1.2, 0, 0, TAU); x.stroke(); x.fillStyle = A.col; x.beginPath();
  for (let i = 0; i < 12; i++) { const ag = a0 + i / 12 * TAU, rr2 = i % 2 ? R * .4 : (i % 4 === 0 ? R * 1.25 : R); x.lineTo(hx + Math.cos(ag) * rr2, hy + Math.sin(ag) * rr2 * .8); } x.closePath(); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(hx, hy, R * .38, 0, TAU); x.fill(); x.restore(); x.globalAlpha = 1; }
{ const f = drawHero; drawHero = function (P) { if (ZJ.off || !G || P !== G.P) return f.apply(this, arguments); const [sx, sy] = iso(P.x, P.y), Q = zjAtk(P); let r;
  if (Q && !zjCalm()) { const o = zjPose(Q.A, Q.k); x.save(); x.translate(sx + o.ox, sy + o.oy); x.scale(o.kx, o.ky); x.translate(-sx, -sy); try { r = f.apply(this, arguments); } finally { x.restore(); } zjTrail(Q.A, Q.k, sx + o.ox, sy + o.oy); }
  else { r = f.apply(this, arguments); if (Q) zjTrail(Q.A, Q.k, sx, sy); }
  if (zjInv()) zjShimmer(P, sx, sy); return r; }; }
/* 맞은 적: 실제 0.08초 흰 번쩍임(r1 의 흰 실루엣 길을 씀) + 조각 6~10 */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { o = o || {}; const ok = !ZJ.off && m && !m.dead && m.hp > 0 && !m.fl && !o.tick && G && G.P, r = f.apply(this, arguments);
  if (ok) { const now = performance.now(); m.zjW = now; ZJ.hitAt = now; const n = 6 + Math.floor(Math.random() * 5), S = [];
    for (let i = 0; i < n; i++) S.push([Math.random() * TAU, rnd(.55, 1.2), rnd(2.2, 4.2), rnd(-8, 8), Math.random() < .5 ? 0 : 1]);
    G.fx.push({ k: 'zjchip', x: m.x, y: m.y, z: m.D.boss ? 54 : m.D.mini ? 40 : 22, t: 0, life: .42, S, c: m.D.tint || '#c8a070' }); }
  return r; }; }
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k !== 'zjchip') return f.apply(this, arguments); const Y = sy - fx.z, al = k < .65 ? 1 : 1 - (k - .65) / .35; x.save(); x.globalAlpha = Math.max(0, al); x.lineJoin = 'round';
  for (const [a, sp, sz, rt, c] of fx.S) { const d = 10 + 46 * sp * (1 - Math.pow(1 - k, 2)), px = sx + Math.cos(a) * d, py = Y + Math.sin(a) * d * .55 - 26 * sp * k + 70 * k * k; x.save(); x.translate(px, py); x.rotate(rt * k);
    x.beginPath(); x.moveTo(0, -sz); x.lineTo(sz * .9, sz * .7); x.lineTo(-sz * .8, sz * .5); x.closePath(); x.fillStyle = c ? '#fff6dc' : fx.c; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#3b1f0c'; x.stroke(); x.restore(); }
  x.restore(); x.globalAlpha = 1; return true; }; }
{ const f = drawMob; drawMob = function (m) { if (!ZJ.off && m && m.zjW && performance.now() - m.zjW < 80 && !m.dead) { m.zhSeen = m.hitAt; m.zhF = Math.max(m.zhF || 0, 1); } return f.apply(this, arguments); }; }
/* 피해 숫자 30px 이상(휴대폰 30 · PC 32) + 굵은 테 */
{ const f = mzFont; mzFont = function (t) { const s = f.apply(this, arguments); if (ZJ.off || !t || t.dm == null || t.lo && !t.big || t.big) return s; const n = TOUCH.on ? 30 : 32, m0 = /(\d+)px/.exec(s); return m0 && +m0[1] < n ? s.replace(/\d+px/, n + 'px') : s; }; }
{ const f = ztNum; ztNum = function () { if (ZJ.off) return f.apply(this, arguments); const lw = x.lineWidth; x.lineWidth = Math.max(lw, 8); try { return f.apply(this, arguments); } finally { x.lineWidth = lw; } }; }
/* 맞은 적 테두리를 0.3초 맨 위에(건물·나무 뒤에서도 보임) */
function zjRing(sil) { let c = ZJ.ring.get(sil); if (c) return c; if (ZJ.ring.size > 200) ZJ.ring.clear(); const W = sil.width, H = sil.height, p = 3; c = document.createElement('canvas'); c.width = W + p * 2; c.height = H + p * 2; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(sil, p + Math.cos(a) * p, p + Math.sin(a) * p); } g.globalCompositeOperation = 'destination-out'; g.drawImage(sil, p, p); ZJ.ring.set(sil, c); return c; }
{ const f = mobRimOver; mobRimOver = function () { const r = f.apply(this, arguments); if (ZJ.off || !G) return r; const n = G.drawN, now = performance.now();
  for (const m of G.mobs) { if (!m.zjW || now - m.zjW > 300 || m.dead || !m._rim || m._rim[0] !== n) continue; const R = m._rim, [cw, ch, ax, ay] = R[3], sc = R[7], T = R[1], X = R[5], Yy = R[6], k = (now - m.zjW) / 300;
    let sil; try { sil = mobSil(R[2], 'zhW' + (R[2].src || D_KEY(m)), cw, ch, R[4], m.dir, '#ffffff'); } catch (e) { continue; } const ring = zjRing(sil), pd = 3 * cw / sil.width;
    r28LateAdd(() => { x.save(); x.setTransform(T); x.globalAlpha = .95 * (1 - k * k); x.drawImage(ring, X - ax * sc - pd * sc, Yy - ay * sc - pd * sc, (cw + pd * 2) * sc, (ch + pd * 2) * sc); x.restore(); x.globalAlpha = 1; }); }
  return r; }; }
/* 멈춤(hitstop)을 실제 시간으로: 올라간 순간의 길이만큼 실제 ms 동안 갱신을 멈춤. 동기 반복(봇·__sky.step)은 갱신 횟수 상한(길이/STEP×2+1)으로 풀림 */
{ const f = update; update = function (dt) { const P = G && G.P; if (P) ZJ.dead0 = !!P.dead;
  if (!ZJ.off && G && !(G.slowT > 0) && !RN.sim) { const H = ZJ.hs, h = G.hitstop || 0, now = performance.now();
    if (h > 0 && (!H || h > H.h + 1e-4)) { ZJ.hs = { until: now + h * 1000, h, n: 0, cap: Math.ceil(h / STEP) * 2 + 1, t0: now }; if (ZJ.hsLog.length > 30) ZJ.hsLog.shift(); ZJ.hsLog.push([Math.round(now), Math.round(h * 1000)]); }
    else if (h <= 0) ZJ.hs = null;
    const H2 = ZJ.hs; if (H2) { H2.n++; if (now < H2.until && H2.n < H2.cap) { G.hitstop = Math.max(G.hitstop, STEP * 1.5); const r = f.apply(this, arguments); if (G.hitstop > 0) { G.hitstop = Math.max(G.hitstop, 1e-3); H2.h = G.hitstop; } return r; } G.hitstop = 0; ZJ.hs = null; } }
  const r = f.apply(this, arguments);
  if (!ZJ.off && P && G.P === P) { try { if (ZJ.dead0 && !P.dead && !G.run) zjRevived(); if (zjInv()) zjPush(2.6, 0); zjPerf(); } catch (e) { console.warn(e); } }
  if (DEBUG && window.__sky && !window.__sky.r3) { window.__sky.r3 = () => ZJ; ZJ.hk = { GW: () => GW, fight: zjFight }; } return r; }; }
function zjPerf() { const L = ZJ.fr || (ZJ.fr = []); if (ZJ.frOn) { L.push([Math.round(performance.now()), +G.t.toFixed(4), +(G.hitstop || 0).toFixed(3)]); if (L.length > 400) L.shift(); } }

/* ---- 6) 바람 깨침 창: 싸움 중엔 미룸 ---- */
function zjFight() { const P = G.P, now = performance.now(); if (P.dead) return 1; if (typeof u9Boss === 'function' && u9Boss()) return 1; if (G.t - (G.fightT || -99) < 2) return 1; if (now - (ZJ.atkAt || -1e9) < 1500 || now - (ZJ.hitAt || -1e9) < 1500) return 1;
  return G.mobs.some(m => !m.dead && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 6) ? 1 : 0; }
{ const f = gwTick; gwTick = function () { if (ZJ.off || !G || !G.P || G.run) return f.apply(this, arguments); const P = G.P, L = gwPend(P), now = performance.now();
  if (L && !PANEL) { if (zjFight()) { ZJ.quietAt = now; if (ZJ.gwToast !== L && !G.ci) { ZJ.gwToast = L; say(`바람 깨침 · ${lvT(L)} — 싸움이 끝나면 골라요`, '#9fe4ff', 1); } return; } if (now - ZJ.quietAt < 1500) return; }
  return f.apply(this, arguments); }; }

/* ---- 4) PC 하늘길 지도: 가로로 크게 ---- */
DZ.wide = () => !ZJ.off && innerWidth >= 1000 && innerHeight >= 700;

/* ---- 3·4) CSS ---- */
{ const s = document.createElement('style'); const A = 'html:not(.u9off) .sk-ov';
  s.textContent = [
    /* 3) 휴대폰 가로: 말 걸기 창 아래 붙임 · 46vh · 얼굴 40 · 글씨 13 · 단추 44 */
    `@media (max-height:420px){${A} .sk-pn:has(.sk-bx.sk-talk:not([style])){align-items:flex-end!important;justify-content:center!important;padding:0 6px 4px!important;background:linear-gradient(transparent 45%,rgba(10,8,6,.35))!important;backdrop-filter:none!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]){max-height:46vh!important;min-height:0!important;height:auto!important;overflow-y:auto!important;width:min(760px,96vw)!important;max-width:none!important;margin:0 auto!important;padding:6px 10px 6px!important;position:relative}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-npcf{width:40px!important;height:40px!important;margin:0 8px 2px 0!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) p,${A} .sk-pn .sk-bx.sk-talk:not([style]) div,${A} .sk-pn .sk-bx.sk-talk:not([style]) summary,${A} .sk-pn .sk-bx.sk-talk:not([style]) li{font-size:13px!important;line-height:1.38!important;margin-top:2px!important;margin-bottom:2px!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) .who{font-size:14px!important;margin:0!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-b{min-height:44px!important;padding:0 14px!important;font-size:14px!important;margin:2px 4px 0 0!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-x{width:44px!important;height:44px!important;top:2px!important;right:2px!important}`
      + `${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-toast{position:absolute!important;left:10px;right:10px;bottom:4px;margin:0!important;pointer-events:none}}`,
    `@media (max-width:540px) and (orientation:portrait){${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-b,${A} .sk-pn .sk-bx.sk-talk:not([style]) .sk-x{min-height:44px!important}}`,
    /* 4) PC 하늘길 지도 가로 · 넓게 */
    `@media (min-width:1000px) and (min-height:700px){${A} .sk-pn .rn.dzr{max-width:min(1100px,80vw)!important}${A} .dzr .dzgrid{grid-template-columns:1fr!important;gap:10px!important}`
      + `${A} .dzr svg.dzmap{max-height:none!important;width:100%!important}${A} .dzr .dzleg{font-size:14px!important;gap:4px 18px!important}`
      + `${A} .dzr .dzs{display:grid!important;grid-template-columns:1fr 1fr 1fr;column-gap:14px;align-items:start}${A} .dzr .dzs>.dzst{grid-column:1/3}${A} .dzr .dzs>.dzbs{grid-column:3;margin-top:0!important}${A} .dzr .dzs>section:nth-of-type(1){grid-column:1/3}${A} .dzr .dzs>section:nth-of-type(1) .dzgear{grid-template-columns:1fr 1fr 1fr 1fr}${A} .dzr .dzs h4{margin:8px 0 5px!important}}`,
    `@media (min-width:1500px) and (min-height:860px){${A} .sk-pn .rn.dzr{max-width:846px!important}}`
  ].join('\n'); document.head.appendChild(s); }

/* ---------- 하늘길 2: BK 12/8 15:59·16:01 시험 놀이 고침 (모든 모드·모든 직업·휴대폰·PC) ----------
   BK: "절벽이 생기면 낑긴다 / 일반공격이 활성화가 안되고 이펙트가 적다 / 적들이 점프를 뛰면서 동일하게 다가와 재미가 없다 /
        메뉴 선택을 누르면 켜졌다가 닫혀버린다 / 방향을 변경할 때 앞으로 계속 달려나간다"
   (1) 끼임: 발밑이 무너지면(4zd-isle isleOpen) 주인공을 구르기(move, 충돌 검사)로 밀었는데, 구멍 안에서 출발하니 걸음마다 '못 감'이 되어
       구멍이 다시 메워질 때까지(5초) 제자리에 갇혔다. → 안전한 자리로 충돌 없이 0.22초 미끄러짐. 그리고 서 있는 자리가 막힌 땅이 되면
       (구멍·끊긴 땅) 가장 가까운 걷는 자리로 빼 줌, 이미 걸친 자리에서는 나아지는 걸음은 허락(주인공·적 모두).
   (2) 일반 공격: Z·공격 단추는 '누르고 있는 상태'를 프레임마다 보아서, 짧게 누르거나(오른쪽 클릭 포함) 멈춤(hitstop)·쿨다운 중에 누르면 버려졌고,
       가까이(1.9칸) 적이 없으면 아예 휘두르지 않았다. → 누름을 0.45초 담아 두었다가 쏨, 적이 조금 멀면 한 발 내딛어 치고, 적이 없어도 허공에 휘두름.
       맞으면 큰 터짐(흰 십자 + 고리 + 불꽃), 헛치면 바람 소리.
   (3) 하늘길 적: 물결마다 2갈래 무리를 섞음(떼·돌진·쏘개·던지개·터지개·날개·방패병) — 층마다 RN_FL[].mix. 돌진은 0.6초 붉은 길 예고 뒤 곧게 달림,
       쏘개는 겨누는 동안 점선, 던지개·터지개는 바닥 원(있던 것), 방패병은 날려야 함(정면 피해 30%). 정예는 특기 하나(돌진 두 번 잇기·회전 내려치기).
   (4) 메뉴: 휴대폰은 단추를 누르는 순간 창이 열리고 뒤이은 click이 창 바탕을 눌러 바로 닫혔다 → 연 뒤 0.45초 click 무시.
       하늘길 지도·보상 창 위로 보이는 위 단추가 눌리지 않았고, I/C/S로 연 창을 닫으면 지도가 사라졌으며, 싸움이 끝난 1.3초 안에 연 가방은
       보상 창이 덮어 닫혔다 → 창이 열린 채 위 단추를 누르면 그 창으로 바꾸거나(같으면 닫기), 판 창 위에서 연 창을 닫으면 판 창으로 돌아오고, 보상은 창이 닫힐 때까지 기다림.
   (5) 방향 바꾸기: 적을 누른 채 마우스를 다른 쪽으로 끌어도 그 적을 계속 쫓았다(P.tgt가 끌기를 무시) → 누른 채 적에서 벗어나면 그쪽으로 걸음.
   끄개(전/후 비교): __sky.run2().off = 1 (적 섞기는 rn2 = 0) */
const RN2 = { off: 0, mix: 1, q: 0, mw: null, sw: 0, back: null, mob: (a, dx, dy, el) => rn2Mob(a, [G.P.x + dx, G.P.y + dy], RN_FL[RN.S.f], RN.S.f, el || 0) }; /* mob: 시험·사진용 */
/* ---------- (1) 끼임 ---------- */
const rn2Bad = (e, x2, y2) => { const r = e.r * .8; let n = 0; for (const [ox, oy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (!walk(G.Wd, x2 + ox, y2 + oy)) n++; return n; };
{ const f = canAt; canAt = function (e, x2, y2) { const ok = f.apply(this, arguments); if (ok || RN2.off || !e || e.x == null || (e.D && e.D.fly) || !G || !G.Wd) return ok;
  /* 이미 걸친 자리(구멍·끊긴 땅이 새로 생김)에서는: 가운데가 땅이고 걸친 정도가 늘지 않는 걸음은 허락 → 미끄러지듯 빠져나옴 */
  const b0 = rn2Bad(e, e.x, e.y); if (!b0 || Math.abs(x2 - e.x) + Math.abs(y2 - e.y) > .6) return ok; return walk(G.Wd, x2, y2) && rn2Bad(e, x2, y2) <= b0 && (b0 > 1 || rn2Bad(e, x2, y2) < b0) ? true : ok; }; }
function rn2Free(e, x0, y0, R) { const W = G.Wd; for (let d = .35; d <= (R || 4); d += .3) for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, x2 = x0 + Math.cos(a) * d, y2 = y0 + Math.sin(a) * d; if (!rn2Bad(e, x2, y2) && !(W.holes || []).some(h => hyp(h.x - x2, h.y - y2) < h.r + .5)) return [x2, y2]; } return null; }
function rn2Slide(P, x1, y1, dur) { P.rn2S = { x0: P.x, y0: P.y, x1, y1, t: 0, dur }; P.path = null; P.dash = null; P.dodge = 0; P.an = 'dodge'; P.at = 0; P.dir = w2dir(x1 - P.x, y1 - P.y); P.inv0 = Math.max(P.inv0, dur + .1); }
/* 발밑이 무너질 때: isleOpen이 넣은 구르기(P.dodge 0.22, dvx·dvy)를 충돌 없는 미끄러짐으로 바꿈 */
{ const f = isleOpen; isleOpen = function (h) { const P = G.P, d0 = P.dodge, r = f.apply(this, arguments); if (RN2.off || P.dead || !(P.dodge > 0) || d0 === P.dodge) return r;
  const x1 = P.x + P.dvx * P.dodge, y1 = P.y + P.dvy * P.dodge, p = rn2Bad(P, x1, y1) ? rn2Free(P, x1, y1, 3) : [x1, y1]; if (p) rn2Slide(P, p[0], p[1], .22); return r; }; }
{ const f = playerMove; playerMove = function (dt) { const P = G.P; if (R35.gl) return f.apply(this, arguments);
  if (!RN2.off && P.rn2S) { const S = P.rn2S; S.t += dt; const u = Math.min(1, S.t / S.dur), e = u * (2 - u); P.x = S.x0 + (S.x1 - S.x0) * e; P.y = S.y0 + (S.y1 - S.y0) * e; P.an = 'dodge'; if (u >= 1) { P.rn2S = null; P.an = 'idle'; P.at = 0; } return; }
  if (!RN2.off && !P.dead && !P.dash && !(P.dodge > 0) && rn2Bad(P, P.x, P.y)) { /* 서 있는 자리가 막힘: 가운데가 땅 밖이면 바로, 아니면 0.25초 뒤 빼 줌 */
    P.rn2B = (P.rn2B || 0) + dt; if (!walk(G.Wd, P.x, P.y) || P.rn2B > .25) { const p = rn2Free(P, P.x, P.y, 5); P.rn2B = 0; if (p) { rn2Slide(P, p[0], p[1], .18); return; } } } else P.rn2B = 0;
  rn2AtkTick(P, dt); return f.apply(this, arguments); }; }
{ const f = mobUpdate; mobUpdate = function (m, dt) { const r = f.apply(this, arguments);
  if (!RN2.off && !m.dead && !m.fl && !m.hang && !m.D.fly && !m.D.big && !m.kx && !m.ky && !m.jmp && !(m.tossT > G.t)) { if (rn2Bad(m, m.x, m.y)) { m.rn2B = (m.rn2B || 0) + dt; if (m.rn2B > .3) { const p = rn2Free(m, m.x, m.y, 3); m.rn2B = 0; if (p) { m.x = p[0]; m.y = p[1]; } } } else m.rn2B = 0; }
  return r; }; }
/* ---------- (2) 일반 공격 ---------- */
function rn2Req(mw) { RN2.q = performance.now(); RN2.mw = mw || null; }
{ const f = press; press = function (k, down) { const P = G && G.P, a0 = P ? P.atkT : 0, r = f.apply(this, arguments); if (k === 'atk' && down && !RN2.off && P && !(P.atkT > a0)) rn2Req(); return r; }; } /* 단추가 바로 휘둘렀으면 담지 않음(두 번 휘두름 막기) */
addEventListener('keydown', e => { if (RN2.off || e.repeat || !G || PANEL || !ov || ov.hidden || KM[e.code] !== 'atk') return; rn2Req(); });
addEventListener('pointerdown', e => { if (RN2.off || !G || PANEL || !cv || e.target !== cv || e.pointerType !== 'mouse') return; if (e.button === 2 || e.button === 0 && e.shiftKey) { const r = cv.getBoundingClientRect(); MOUSE.x = e.clientX - r.left; MOUSE.y = e.clientY - r.top; rn2Req(mouseWorld()); } }, true);
/* 공격 하나: 닿는 적 → 그대로, 조금 먼 적(근접 +1.6칸 · 원거리 8칸) → 그쪽을 보고(근접은 한 발 내딛고), 없으면 바라보는 쪽(마우스면 누른 쪽)으로 허공 휘두르기 */
function rn2Swing(mw) { const P = G.P, C = CLASSES[P.cls]; if (P.atkT > 0 || P.dead) return false;
  let t = mw ? mobAt(mw[0], mw[1]) : null; if (!t) t = P.tgt && !P.tgt.dead ? P.tgt : nearestMob(P.x, P.y, C.melee ? C.range + 2.1 : 8);
  if (t) { const d = hyp(t.x - P.x, t.y - P.y), gap = d - (C.range + t.r + .05); aimAt(P, t); if (C.melee && gap > 0) { const s = Math.min(gap + .15, 1.5); P.rn2L = { vx: (t.x - P.x) / d * s / .12, vy: (t.y - P.y) / d * s / .12, t: .12 }; } }
  else if (mw) { const dx = mw[0] - P.x, dy = mw[1] - P.y, l = hyp(dx, dy) || 1; P.aim = [dx / l, dy / l]; P.dir = w2dir(dx, dy); }
  else P.aim = dirW(P.dir);
  const tg = P.tgt; P.tgt = null; const ok = basicAttack(true); P.tgt = tg && !tg.dead ? tg : null; if (ok && P.pend) P.pend.m = t; return ok; }
function rn2AtkTick(P, dt) { if (RN2.off || P.dead) return;
  if (P.rn2L) { const L = P.rn2L; L.t -= dt; move(P, L.vx * dt, L.vy * dt); if (L.t <= 0) P.rn2L = null; }
  const busy = (P.an === 'atk' || P.an === 'cast') && P.at < (P.atkDur || .35);
  if (RN2.q && performance.now() - RN2.q > 450) RN2.q = 0;
  if (RN2.q && !busy && P.atkT <= 0 && !(P.dodge > 0) && !P.dash) { const mw = RN2.mw; RN2.q = 0; RN2.mw = null; if (rn2Swing(mw)) { RN2.sw++; return; } }
  /* 누르고 있는 Z·공격 단추: 닿는 적이 없어도 휘두름(예전엔 아무 일 없음). 오른쪽 누름은 4-play가 마우스 쪽으로 이미 휘두름 */
  if (!busy && P.atkT <= 0 && (KEYS.atk || TOUCH.held.atk) && !MOUSE.atk) { if (rn2Swing(null)) RN2.sw++; } }
/* 맞는 맛 더하기: 일반 공격이 맞으면 큰 터짐 */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { const ok = !RN2.off && o && o.bas && !o.tick && m && !m.dead && m.hp > 0 && !m.fl; const r = f.apply(this, arguments);
  if (ok) { const P = G.P, hz = m.D.boss ? 60 : m.D.mini ? 44 : 22, c = crit ? '#ffd166' : CLASSES[P.cls].melee ? '#fff1c8' : '#dff4ff'; G.fx.push({ k: 'rn2imp', x: m.x - .15, y: m.y - .15, z: hz, t: 0, life: crit ? .3 : .22, c, big: crit ? 1.35 : 1, a: Math.random() * TAU });
    for (let i = 0; i < (crit ? 8 : 5); i++) { const a = Math.random() * TAU, sp = rnd(3, 7); G.parts.push({ k: 'spark', x: m.x - .15, y: m.y - .15, z: hz, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(120, 260), t: 0, life: rnd(.22, .4), c: '#ffffff', s: crit ? 3.6 : 3 }); } }
  return r; }; }
/* 휘두를 때마다(맞든 헛치든) 바람 소리 · 원거리도 쏠 때 작은 반달 */
{ const f = basicFx; basicFx = function (P, ax, ay, m) { const r = f.apply(this, arguments); if (RN2.off) return r; if (CLASSES[P.cls].melee) { const [sx, sy] = iso(ax, ay); G.fx.push({ k: 'rn2arc', x: P.x, y: P.y, a: Math.atan2(sy, sx), s: (P.combo || 0) % 2, t: 0, life: .24, c: weaponCol(P), big: P.cls === 'ringer' ? 1.25 : 1 }); } /* 굵은 반달을 주인공 위에(헛쳐도 보임) */
  if (A.ctx && !A.muted) { noise(.11, m ? .16 : .22, m ? 1800 : 2600, 1.6); if (!m) tone(520, .1, 'sine', .04, 260); } return r; }; }
{ const f = muzzleFx; muzzleFx = function (P, ax, ay) { const r = f.apply(this, arguments); if (!RN2.off) { const [sx, sy] = iso(ax, ay); G.fx.push({ k: 'fswing', x: P.x, y: P.y, a: Math.atan2(sy, sx), s: (P.combo || 0) % 2, t: 0, life: .14, c: P.cls === 'trapper' ? '#fff0c0' : '#bfe8ff', big: .75 }); } return r; }; }
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k === 'rn2arc') { r28LateAdd(() => rn2Arc(fx, k, sx, sy)); return true; } if (fx.k !== 'rn2imp') return f.apply(this, arguments); r28LateAdd(() => rn2Imp(fx, k, sx, sy)); return true; }; }
function rn2Arc(fx, k, sx, sy) { const R = 58 * fx.big, sw = fx.s ? -1 : 1, a0 = fx.a - 1.35 * sw, a1 = fx.a + 1.35 * sw, e = Math.min(1, k * 2.6), cur = a0 + (a1 - a0) * e, back = a0 + (a1 - a0) * Math.max(0, e - .6), fade = k < .45 ? 1 : 1 - (k - .45) / .55;
  x.save(); x.translate(sx, sy - 24); x.scale(1, .58); x.lineCap = 'round'; const n = 10;
  for (const [w0, col] of [[5, 'rgba(30,20,10,.35)'], [0, null]]) for (let i = 0; i < n; i++) { const u0 = back + (cur - back) * i / n, u1 = back + (cur - back) * (i + 1) / n, w = (i + 1) / n; x.globalAlpha = fade * (.3 + .7 * w); x.strokeStyle = col || (i > n - 4 ? '#ffffff' : fx.c); x.lineWidth = (3 + 13 * w) + w0; x.beginPath(); x.arc(0, 0, R, Math.min(u0, u1), Math.max(u0, u1)); x.stroke(); }
  x.restore(); x.globalAlpha = 1; }
function rn2Imp(fx, k, sx, sy) {
  const Y = sy - fx.z, e = 1 - (1 - k) * (1 - k), R = 44 * fx.big * (.45 + e * .75); x.save(); x.translate(sx, Y); x.lineCap = 'round';
  x.globalAlpha = (1 - k) * .9; x.strokeStyle = fx.c; x.lineWidth = 3 * (1 - k) + 1; x.beginPath(); x.ellipse(0, 0, R * 1.25, R * .7, 0, 0, TAU); x.stroke();
  x.rotate(fx.a); x.globalAlpha = 1 - k; for (const [w0, c0] of [[4, 'rgba(60,30,0,.55)'], [0, '#ffffff']]) { x.strokeStyle = c0; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 4, l = R * (i % 2 ? .7 : 1.15) * (1.1 - k * .3); x.lineWidth = (i % 2 ? 4 : 8) * fx.big * (1 - k) + 1 + w0; x.beginPath(); x.moveTo(Math.cos(q) * -l, Math.sin(q) * -l * .6); x.lineTo(Math.cos(q) * l, Math.sin(q) * l * .6); x.stroke(); } }
  x.restore(); x.globalAlpha = 1; }
/* ---------- (5) 방향 바꾸기: 적을 누른 채 다른 쪽으로 끌면 그쪽으로 ---------- */
addEventListener('pointermove', e => { if (RN2.off || !G || PANEL || e.pointerType !== 'mouse' || !(e.buttons & 1) || !MOUSE.down || !cv) return; const P = G.P; if (!P.tgt || P.tgt.dead) return;
  const r = cv.getBoundingClientRect(); MOUSE.x = e.clientX - r.left; MOUSE.y = e.clientY - r.top; const [wx, wy] = mouseWorld(); if (hyp(wx - P.tgt.x, wy - P.tgt.y) > P.tgt.r + 1.1) { P.tgt = null; P.path = [wx, wy]; } }, true);
/* ---------- (4) 메뉴 ---------- */
const RN2MK = ['inv', 'char', 'skill', 'map', 'menu'];
{ const f = press; press = function (k, down) { if (down && RN2MK.includes(k) && TOUCH.on) RN2.sw0 = performance.now() + 450; return f.apply(this, arguments); }; }
addEventListener('click', e => { if (RN2.off || !panel || !(RN2.sw0 > performance.now())) return; if (e.target === panel || panel.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); /* 휴대폰: 연 직후 같은 손가락의 click이 창을 누르지 않게 */
addEventListener('click', e => { if (RN2.off || !G || !panel || panel.hidden || e.target !== panel || !cv || PANEL === 'title') return; const r = cv.getBoundingClientRect(), b = hitBtn(e.clientX - r.left, e.clientY - r.top); if (!b || !RN2MK.includes(b.k)) return;
  e.stopPropagation(); e.preventDefault(); /* 창 바탕 너머 위 단추: 같은 창이면 닫고, 다른 창이면 바꿈(판 창은 그대로 두고 위에 엶) */
  if (PANEL === 'run') { if (b.k !== 'map') { sfx('click'); openPanel(b.k); } return; } if (PANEL === b.k) closePanel(); else { SEL = null; SHOP = null; openPanel(b.k); } }, true);
{ const f = openPanel; openPanel = function (k) { const inRun = !RN2.off && G && G.run && RN.on, wasRun = PANEL === 'run', ui = RN.ui; if (inRun) {
    if (k === 'map' && RN.room && !RN.room.done) { say(RNL2.mapLater, RNA, 1); return; } /* 싸움 중 지도: 아무 일 없던 것 → 알림 */
    if (k === 'map' && wasRun) return; } /* 보상·장터 창을 지도로 덮어 고르기를 날리지 않음 */
  const r = f.apply(this, arguments); if (inRun && wasRun && PANEL && PANEL !== 'run' && ui) RN2.back = ui; return r; }; }
{ const f = rnBoot; rnBoot = function () { RN2.back = null; return f.apply(this, arguments); }; }
{ const f = closePanel; closePanel = function () { const was = PANEL, r = f.apply(this, arguments);
  if (!RN2.off && was !== 'run' && RN.on && RN2.back && !RN.room && G && G.run) { const U = RN2.back; RN2.back = null; RN.ui = U; PANEL = 'run'; panel.hidden = false; panel.classList.add('rnp'); rnRender(); chipHide(); }
  else if (was !== 'run' && !PANEL) RN2.back = null; return r; }; }
/* 싸움이 끝나고 1.3초 뒤 보상 창: 그새 연 창(가방 등)이 있으면 닫힐 때까지 기다림 */
{ const f = rnAfterFight; rnAfterFight = function () { if (!RN2.off && !RN.sim && PANEL && PANEL !== 'run' && RN.room) { const R = RN.room; setTimeout(() => { if (RN.on && RN.room === R) rnAfterFight(); }, 250); return; } return f.apply(this, arguments); }; }
const RNL2 = { mapLater: '싸움이 끝나면 지도가 열려요' };
/* ---------- (3) 하늘길 적 섞기 ---------- */
/* 갈래: t = 층마다 그림(있는 적 빌림), n = 한 자리에 함께 나오는 수 */
const RN2A = {
  swarm: { t: ['fluff', 'rustfluff', 'saltfluff'], n: 3, hp: .45, spd: 1.18 },
  chg: { t: ['seed', 'boltpod', 'barnpod'], hp: 1.15 },
  shot: { t: ['f1shot', 'f2shot', 'f3shot'], hp: 1, dmg: .7, cdm: 1.35 },
  lob: { t: ['f2lob', 'f2lob', 'f3lob'], hp: .9, dmg: .7, cdm: 1.35 },
  bomb: { t: ['f1bomb', 'f2bomb', 'f3bomb'], hp: 1 },
  flank: { t: ['bird', 'heronling', 'gull'], n: 2, hp: 1 },
  tank: { t: ['shellsnail', 'scarecrow', 'crab'], hp: 1.2, spd: .85, role: 'shield' },
  spit: { t: ['bogpod', 'bogpod', 'bogpod'], hp: 1, dmg: .75, cdm: 1.3 } };
const RN2MIX = [ /* 층마다 갈래 무게 */
  { swarm: 3, chg: 2.2, shot: 1.4, flank: 1.2, tank: .8, bomb: .9, lob: .6 },
  { swarm: 2.4, chg: 1.6, shot: 1.1, flank: 1, tank: 1.1, bomb: 1, lob: .8, spit: .5 },
  { swarm: 2.2, chg: 1.6, shot: 1.2, flank: 1.1, tank: 1.3, bomb: 1.2, lob: 1 } ];
RN_FL.forEach((F, i) => { F.mix = RN2MIX[i]; F.ex = []; for (const k in F.mix) { const t = RN2A[k].t[i]; if (MOBDEF[t] && !F.pool.includes(t)) F.ex.push(t); } });
{ const f = rnWaitImgs; rnWaitImgs = function () { const keep = RN_FL.map(F => F.pool); RN_FL.forEach(F => F.pool = F.pool.concat(F.ex)); try { return f.apply(this, arguments); } finally { RN_FL.forEach((F, i) => F.pool = keep[i]); } }; } /* 새 갈래 그림도 미리 받게 */
const RN2RANGED = { shot: 1, lob: 1, spit: 1 };
const RN2K = { hp: [1, .86, .78], dmg: [1, .76, .64] }; /* 층마다 섞인 무리 덤(균형 봇으로 맞춤: 갈래가 섞이면 피하기 어려워져 2·3층을 조금 낮춤) */
function rn2Pick(mix, not) { let W = 0; for (const k in mix) if (!not || !not.includes(k)) W += mix[k]; let r = Math.random() * W; for (const k in mix) { if (not && not.includes(k)) continue; r -= mix[k]; if (r <= 0) return k; } return Object.keys(mix)[0]; }
function rn2Mob(a, p, F, f, el) { const A2 = RN2A[a], t = MOBDEF[A2.t[f]] ? A2.t[f] : F.pool[0], m = mkMob(t, p[0], p[1], ri(F.lv[0], F.lv[1]), el || 0), R = RN.room;
  m.hp = m.mhp = Math.round(m.mhp * F.hp * (A2.hp || 1) * RN2K.hp[f]); m.dmg = m.dmg.map(v => v * F.dmg * (A2.dmg || 1) * RN2K.dmg[f]); if (A2.cdm) m.cdm = A2.cdm; if (A2.spd) m.spd *= A2.spd; if (A2.role) { m.role = 'shield'; m.rt = 7; }
  m.hx = R.cx; m.hy = R.cy; m.st = 'chase'; m.rn = 1; m.rk = a; if (a === 'chg') { m.rcd = rnd(.8, 2); m.cd = 9; }
  if (el) { if (a === 'chg') m.rN0 = 2; else m.sp = 'spin'; } G.mobs.push(m); G.fx.push({ k: 'ring', x: p[0], y: p[1], r: .8, t: 0, life: .4, c: '#ffffff' }); return m; }
{ const f = rnWave; rnWave = function () { if (RN2.off || !RN2.mix) return f.apply(this, arguments);
  const R = RN.room, S = RN.S, F = RN_FL[S.f]; R.wave++; const boss = R.k === 'boss', n = boss ? 2 + (S.f > 0 ? 1 : 0) : (R.wave === 1 ? 5 : 3) + S.f + (Math.random() < .5 ? 1 : 0), cap = 10 + S.f * 2;
  const mix = boss ? { swarm: 2, chg: 1.5, flank: 1 } : F.mix, a1 = R.wave === 1 && S.f === 0 && !boss ? pick(['swarm', 'chg']) : rn2Pick(mix), a2 = rn2Pick(mix, [a1]);
  const alive = () => G.mobs.filter(m => !m.dead).length, ranged = () => G.mobs.filter(m => !m.dead && RN2RANGED[m.rk]).length;
  let elites = R.k === 'elite' && R.wave <= 2 ? 1 : 0, made = 0;
  for (let i = 0; made < n && i < n + 4 && alive() < cap; i++) { let a = made < Math.ceil(n * .55) ? a1 : a2; if (RN2RANGED[a] && ranged() >= 1 + S.f) a = 'swarm';
    const el = elites > 0 ? ri(1, ELITE.length) : 0; if (el) { elites--; a = Math.random() < .5 ? 'chg' : 'tank'; }
    const p = rnSpawnAt(4.5, 8); if (!p) continue; const k = el ? 1 : RN2A[a].n || 1;
    for (let j = 0; j < k && made < n + 1 && alive() < cap; j++) { const q = j ? [p[0] + rnd(-.7, .7), p[1] + rnd(-.7, .7)] : p; if (j && !canAt({ r: .3 }, q[0], q[1])) continue; rn2Mob(a, q, F, S.f, el); made++; } } }; }
/* 새로 열리는 구멍(금 간 땅) 위에서 나오지 않게 */
{ const f = rnSpawnAt; rnSpawnAt = function () { for (let k = 0; k < 6; k++) { const p = f.apply(this, arguments); if (!p || RN2.off || !(G.Wd.holes || []).some(h => hyp(h.x - p[0], h.y - p[1]) < h.r + .9)) return p; } return null; }; }
/* 돌진: 3~5칸에서 둘레를 돌다 0.6초 붉은 길(예고) → 곧게 달림 → 0.7초 어지러움(때릴 틈). 정예는 두 번 이어 달림 */
function rn2Chg(m, dt, d, dx, dy, sp) { const P = G.P; m.cd = 9; m.rcd = (m.rcd || 0) - dt;
  if (m.rD > 0) { if (m.kx || m.ky) { m.rD = 0; m.rR = .4; return true; } m.rD -= dt; m.cvx = m.rux * 8.2; m.cvy = m.ruy * 8.2; chargeTrail(m); m.an = 'move'; m.dir = w2dir(m.rux, m.ruy);
    const ok = move(m, m.cvx * dt, m.cvy * dt); if (!m.rHit && !P.dead && hyp(P.x - m.x, P.y - m.y) < m.r + P.r + .3) { m.rHit = 1; hurtPlayer(rnd(m.dmg[0], m.dmg[1]), m); G.shake = Math.max(G.shake, 4); }
    if (!ok) { m.rD = 0; m.stun = Math.max(m.stun, .5); G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: .9, t: 0, life: .35 }); }
    if (m.rD <= 0) { if (m.rN > 1) { m.rN--; m.rW = .32; m.rux = dx / (d || 1); m.ruy = dy / (d || 1); m.rL = clamp(d + 1.5, 3, 6.5); } else { m.rR = .7; m.rcd = rnd(3.4, 4.6) * DIFF.cd; } } return true; }
  if (m.rR > 0) { m.rR -= dt; m.an = 'idle'; return true; }
  if (m.rW > 0) { m.rW -= dt; m.an = 'idle'; m.dir = w2dir(m.rux, m.ruy); if (m.rW <= 0) { m.rD = m.rL / 8.2; m.rHit = 0; sfx('dodge'); } return true; }
  if (m.rcd <= 0 && d > 1.6 && d < 6.2 && !P.dead) { m.rux = dx / d; m.ruy = dy / d; m.rL = clamp(d + 1.5, 3, 6.5); m.rW = .6; m.rN = m.rN0 || 1; mobAtkStart(m); if (A.ctx) tone(150, .32, 'sawtooth', .05, 90); return true; }
  if (!m.dvs) m.dvs = Math.random() < .5 ? -1 : 1; if (Math.random() < dt * .3) m.dvs = -m.dvs;
  const want = 3.6, rad = clamp((d - want) * .8, -1, 1), ux = dx / (d || 1), uy = dy / (d || 1); fl2Steer(m, ux * rad - uy * m.dvs * .9, uy * rad + ux * m.dvs * .9, sp * .8, dt, w2dir(dx, dy)); separate(m); return true; }
{ const f = funMobAI; funMobAI = function (m, dt, d, dx, dy) { if (!RN2.off && m.rk && G.run) { const sp = m.spd * (m.slow > 0 ? .55 : 1);
    if (m.rk === 'chg') return rn2Chg(m, dt, d, dx, dy, sp);
    if (m.rk === 'swarm' && d > m.r + G.P.r + .9) { const vx = dx / d, vy = dy / d; fl2Steer(m, vx, vy, sp * 1.1, dt); separate(m); return true; } }
  return f.apply(this, arguments); }; }
/* 예고 그림(바닥): 돌진 길 · 쏘개 겨눔 점선 */
function rn2Lane(m) { const k = 1 - m.rW / (m.rN0 > 1 && m.rN < m.rN0 ? .32 : .6), L = m.rL, w = .45, ux = m.rux, uy = m.ruy, nx = -uy * w, ny = ux * w;
  const pt = (s, o) => iso(m.x + ux * s + nx * o, m.y + uy * s + ny * o), poly = (s0, s1) => { const a = pt(s0, 1), b = pt(s1, 1), c = pt(s1, -1), dd = pt(s0, -1); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(dd[0], dd[1]); x.closePath(); };
  x.fillStyle = 'rgba(255,60,40,.16)'; poly(.2, L); x.fill(); x.strokeStyle = `rgba(255,90,60,${.5 + .4 * k})`; x.lineWidth = 2; x.stroke();
  x.fillStyle = `rgba(255,70,45,${.25 + .3 * k})`; poly(.2, .2 + (L - .2) * k); x.fill();
  const h0 = pt(L - .1, 0), h1 = pt(L + .55, 0), hl = pt(L - .1, 1.7), hr = pt(L - .1, -1.7); x.fillStyle = `rgba(255,80,50,${.55 + .35 * k})`; x.beginPath(); x.moveTo(h1[0], h1[1]); x.lineTo(hl[0], hl[1]); x.lineTo(h0[0], h0[1]); x.lineTo(hr[0], hr[1]); x.closePath(); x.fill(); }
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (RN2.off) return r; x.save();
  for (const m of G.mobs) { if (m.dead) continue;
    if (m.rW > 0 && m.rk === 'chg') rn2Lane(m);
    else if (m.D.fk === 'shot' && m.aim > 0) { const P = G.P, [ax, ay] = iso(m.x, m.y), a = Math.atan2(P.y - m.y, P.x - m.x), [bx, by] = iso(m.x + Math.cos(a) * 5.5, m.y + Math.sin(a) * 5.5); x.strokeStyle = 'rgba(255,150,60,.75)'; x.lineWidth = 2; x.setLineDash([7, 7]); x.lineDashOffset = -G.t * 40; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.setLineDash([]); } }
  x.restore(); return r; }; }
/* 돌진 예고 동안 몸을 뒤로 젖힘(4zze 멈칫 예고와 같은 모양) */
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments); if (RN2.off || !(m.rW > 0) || m.dead) return r; const [ix, iy] = iso(m.rux, m.ruy), il = hyp(ix, iy) || 1, k = Math.min(1, 1 - m.rW / .6);
  r[0] -= ix / il * 6 * k; r[1] -= iy / il * 6 * k + 2 * k; r[2] *= 1 + .12 * k; r[3] *= 1 - .14 * k; r[0] += Math.sin(G.t * 70) * 1.4 * k; return r; }; }
{ const f = update; update = function () { if (DEBUG && window.__sky && !window.__sky.run2) window.__sky.run2 = () => RN2; return f.apply(this, arguments); }; }
/* 받은 피해를 적 갈래별로 셈(균형 봇이 읽음: __sky.run2().hurt) */
{ const f = hurtPlayer; hurtPlayer = function (d, src) { const P = G && G.P, h0 = P ? P.hp : 0, r = f.apply(this, arguments); if (G && G.run && P) { const k = src && src.D ? (src.rk || src.t) + (src.D.big ? '*' : '') : '?', H = RN2.hurt || (RN2.hurt = {}); H[k] = (H[k] || 0) + Math.max(0, h0 - P.hp); } return r; }; }

/* ---------- 섬·바람이 전투 규칙 (12/7 BK 고름: 뻔한 틀에서 벗어나기) ----------
   1) 무너지는 가장자리: 섬 끝 가까이에서 센 한 방(밀치기·3연타 마무리)이 나면 그 자리 땅에 금이 가고(0.9초),
      곧 몇 초 동안 뚫린다. 그 위의 적은 구름 아래로 떨어지고, 나는 가까운 땅으로 밀려난다. 시간이 지나면 다시 메워진다.
   2) 떠도는 바람: 싸움 섬마다 바람 띠가 섬 위를 천천히 옮겨 다닌다(불다가 쉬다가). 띠 안에서는 나·적·화살이 바람 쪽으로 밀리고,
      바람을 등지고 쏜 탄은 세지고, 바람 쪽으로 친 적은 더 멀리 밀리고 날아간다.
   3) 떨어짐에 반응하는 적: 보통 적은 섬 끝을 꺼리고 금 간 땅 위에서는 겁에 질려 굳는다. 무거운 적(도는 적·바위 병정·방패병·단단한 정예)은
      잘 안 밀리고, 땅이 꺼지면 가장자리에 매달렸다가 기어오른다(매달린 동안 치면 떨어짐). 날개 적은 떨어지지 않고 휘청거리며 큰 피해만 입는다. */
const ISL = { wd: null, cr: [], ch: [], wl: [], cd: 0 };
const isHeavy = m => !m.D.fly && !m.D.big && (m.D.ai === 'spin' || /(ling|guard|snail)$/.test(m.t) || m.role === 'shield' || m.elite === 2);
const isleOff = () => !G || !G.Wd || twOn() || dgOn();
// 2-world ground()에서 부름: 뚫린 땅이면 1
function holeAt(W, x, y) { for (const h of W.holes) if (h.st >= 1 && (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) < h.r * h.r) return 1; return 0; }
function isleSetup() { const W = G.Wd; ISL.wd = W; ISL.cr = W.holes = []; ISL.ch = []; ISL.wl = []; if (isleOff() || !W.fi) return;
  for (const k of W.fi) { if (k === W.town) continue; const s = W.islands[k]; if (s.r < 3.5) continue; const a = Math.random() * TAU;
    ISL.wl.push({ k, cx: s.cx, cy: s.cy, R: s.r, ux: Math.cos(a), uy: Math.sin(a), ph: Math.random() * 14, w: 1.6, x: s.cx, y: s.cy, on: 0 }); } }
/* ---- 1) 무너지는 가장자리 ---- */
// knock()에서 부름(밀기 전): 센 한 방이 섬 끝 가까이에서 나면 금이 간다
function isleCrack(m, dx, dy, f) { if (isleOff() || !(TOSS_FIN || f >= 3) || m.D.fly) return; const W = G.Wd; if (ISL.wd !== W) isleSetup();
  if (G.t < ISL.cd || ISL.cr.length >= 3) return; if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const s = tossEdge(m, ux, uy); if (!s || s > 2.2) return; const X = Math.floor(m.x), Y = Math.floor(m.y); if (!W.inb(X, Y) || W.isl[W.id(X, Y)] === W.town) return;
  const r = clamp(s * .5 + .8, 1.05, 1.6), cx = m.x + ux * (s * .5 - .1), cy = m.y + uy * (s * .5 - .1), near = (o, d) => hyp(o.x - cx, o.y - cy) < r + d;
  if (ISL.cr.some(h => hyp(h.x - cx, h.y - cy) < h.r + r + .3) || (W.props || []).some(p => near(p, .2)) || W.wps.some(w => near(w, 1)) || (FUN && FUN.o || []).some(o => near(o, .8))) return;
  ISL.cd = G.t + 1.6; ISL.cr.push({ x: cx, y: cy, r, st: 0, t: 0, id: Math.random() * 999 | 0, lone: 1 });
  noise(.5, .22, 140, .5); G.shake = Math.max(G.shake, 3); }
function isleSafe(x, y, h) { // 뚫린 자리 밖 가장 가까운 걷는 자리
  const W = G.Wd, a0 = Math.atan2(y - h.y, x - h.x); for (let d = h.r + .45; d < h.r + 3; d += .35) for (let j = 0; j < 12; j++) { const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .45, px = h.x + Math.cos(a) * d, py = h.y + Math.sin(a) * d; if (walk(W, px, py) && walk(W, px + .3, py) && walk(W, px - .3, py) && walk(W, px, py + .3) && walk(W, px, py - .3)) return [px, py]; }
  return null; }
function isleFall(m, txt) { m.kx = m.ky = 0; m.fl = 1; m.an = 'hurt'; m.hp = 0; killMob(m, true); G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: txt, c: '#ffd27a', pop: 1, big: 1 }); G.P.flags.isleN = (G.P.flags.isleN || 0) + 1; }
function isleOpen(h) { const P = G.P; h.st = 1; h.t = 0; noise(.7, .35, 70, .4); G.shake = Math.max(G.shake, 6); G.flash = Math.max(G.flash, .06);
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, d = Math.random() * h.r * .9; ISL.ch.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, t: 0, s: rnd(5, 11), r0: Math.random() * TAU, d: rnd(0, .25) }); }
  for (const m of G.mobs) { if (m.dead || hyp(m.x - h.x, m.y - h.y) >= h.r) continue;
    if (m.D.big) { const p = isleSafe(m.x, m.y, h); if (p) { m.x = p[0]; m.y = p[1]; } continue; }
    if (m.D.fly) { m.stun = Math.max(m.stun, 1); G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '휘청!', c: '#bfe8ff', pop: 1 }); continue; }
    if (isHeavy(m)) { const p = isleSafe(m.x, m.y, h); if (p) { const a = Math.atan2(p[1] - h.y, p[0] - h.x); m.x = h.x + Math.cos(a) * (h.r - .05); m.y = h.y + Math.sin(a) * (h.r - .05); m.hang = { t: 1.6, p, h }; m.stun = 1.7; m.kx = m.ky = 0; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '매달림!', c: '#ffd27a', pop: 1 }); continue; } }
    isleFall(m, '무너뜨림!'); }
  if (!P.dead && hyp(P.x - h.x, P.y - h.y) < h.r + P.r * .5) { const p = isleSafe(P.x, P.y, h) || P.safe; if (p) { const dx = p[0] - P.x, dy = p[1] - P.y; P.path = null; P.dodge = .22; P.dvx = dx / .22; P.dvy = dy / .22; P.an = 'dodge'; P.at = 0; P.dir = w2dir(dx, dy); G.fx.push({ k: 'sail', x: P.x, y: P.y, t: 0, life: .35 }); say('발밑이 무너져 옆으로 뛰었어요', '#ffd27a', 1); } } /* r34 BK '움직이다 어느 순간 뛴다': 순간 이동 → 구르기처럼 0.22초 미끄러짐 */
  for (const d of G.drops) if (hyp(d.x - h.x, d.y - h.y) < h.r) { const p = isleSafe(d.x, d.y, h); if (p) { d.x = p[0]; d.y = p[1]; } } }
// hitMob 맨 앞에서 부름: 매달린 적을 치면 떨어진다
function isleDrop(m) { isleFall(m, '떨어뜨림!'); m.hang = null; return 1; }
/* ---- 2) 떠도는 바람 ---- */
// 바람 띠 한 주기 14초: 0~1.5 예고(옅게) · 1.5~8 붊 · 8~14 쉼. 쉬는 동안 방향이 바뀐다
function wlAt(e) { for (const L of ISL.wl) if (L.on && Math.abs((e.x - L.x) * L.nx + (e.y - L.y) * L.ny) < L.w / 2 && Math.abs((e.x - L.x) * L.ux + (e.y - L.y) * L.uy) < L.R * 1.15) return L; return null; }
function wlKnock(m, dx, dy, f) { const L = wlAt(m); if (!L || L.on < 2) return f; const l = hyp(dx, dy) || 1; if ((dx * L.ux + dy * L.uy) / l < .3) return f; m.wlT = G.t + 2; return f * 1.5; }
function isleTick(dt) { const W = G && G.Wd; if (!W) return; if (ISL.wd !== W) isleSetup(); if (isleOff()) return; const P = G.P;
  if (!P.dead && walk(W, P.x, P.y) && !ISL.cr.some(h => hyp(P.x - h.x, P.y - h.y) < h.r + 1)) P.safe = [P.x, P.y];
  for (const h of ISL.cr) { h.t += dt;
    if (h.st === 0) { if (Math.random() < dt * 14) G.parts.push({ k: 'dust', x: h.x + rnd(-h.r, h.r) * .8, y: h.y + rnd(-h.r, h.r) * .8, z: 0, vx: 0, vy: 0, vz: rnd(30, 80), t: 0, life: .6, c: 'rgba(150,120,90,.6)', s: rnd(3, 6) });
      for (const m of G.mobs) if (!m.dead && !m.D.fly && !m.D.big && !isHeavy(m) && hyp(m.x - h.x, m.y - h.y) < h.r) { m.stun = Math.max(m.stun, .95 - h.t); if (!m.shk) { m.shk = 1; G.txt.push({ x: m.x, y: m.y, z: 2, t: 0, s: '덜덜', c: '#e8e0d0', small: 1 }); } }
      if (h.t > .9) isleOpen(h); }
    else if (h.st === 1 && h.t > 4.5) { h.st = 2; h.t = 0; }
    else if (h.st === 2 && h.t > .6) h.st = 3; }
  ISL.cr = W.holes = ISL.cr.filter(h => h.st < 3);
  for (const c of ISL.ch) c.t += dt; ISL.ch = ISL.ch.filter(c => c.t < 1.4);
  for (const m of G.mobs) if (m.hang && !m.dead) { m.hang.t -= dt; m.hangY = 14 + Math.sin(G.t * 9) * 2; if (m.hang.t <= 0) { const p = m.hang.p; m.x = p[0]; m.y = p[1]; m.hang = null; m.hangY = 0; m.stun = .3; } }
  // 바람 띠
  const t = G.t; for (const L of ISL.wl) { const c = (t + L.ph) % 14, cyc = Math.floor((t + L.ph) / 14);
    if (cyc !== L.cyc) { L.cyc = cyc; const a = Math.atan2(L.uy, L.ux) + rnd(1.6, 4.6); L.ux = Math.cos(a); L.uy = Math.sin(a); }
    L.nx = -L.uy; L.ny = L.ux; const off = Math.sin(t * .22 + L.ph) * L.R * .55; L.x = L.cx + L.nx * off; L.y = L.cy + L.ny * off; L.on = c < 1.5 ? 1 : c < 8 ? 2 : 0; }
  if (!ISL.wl.length) return; const S = 1.5;
  if (!P.dead && !(P.dodge > 0)) { const L = wlAt(P); if (L && L.on === 2) { const k = Math.min(1, ((t + L.ph) % 14 - 1.5) / .8, (8 - (t + L.ph) % 14) / .8); move(P, L.ux * S * .5 * k * dt, L.uy * S * .5 * k * dt); /* r34: 나는 절반만, 바람이 붙고 멎을 때 0.8초에 걸쳐 서서히(갑자기 빨라지지 않게) */ if (!P.flags.wlTip) { P.flags.wlTip = 1; say('떠도는 바람: 바람 쪽으로 쏘면 세지고, 적이 더 멀리 날아가요', '#cfefff'); } } }
  for (const m of G.mobs) { if (m.dead || m.D.big || m.hang) continue; const L = wlAt(m); if (L && L.on === 2) move(m, L.ux * S * (isHeavy(m) ? .35 : .8) * dt, L.uy * S * (isHeavy(m) ? .35 : .8) * dt); }
  for (const p of G.proj) { const L = wlAt(p); if (!L || L.on < 2) continue; p.x += L.ux * 2.5 * dt; p.y += L.uy * 2.5 * dt; const v = hyp(p.vx || 0, p.vy || 0); if (!p.wb && v > .5 && ((p.vx * L.ux + p.vy * L.uy) / v) > .5) { p.wb = 1; p.mult = (p.mult || 1) * 1.3; G.txt.push({ x: p.x, y: p.y, z: 1.6, t: 0, s: '바람 탄 한 발', c: '#cfefff', small: 1 }); } }
  for (const a of G.areas) if (a.vx != null) { const L = wlAt(a); if (L && L.on === 2) { a.x += L.ux * 2.5 * dt; a.y += L.uy * 2.5 * dt; } }
  for (const L of ISL.wl) if (L.on === 2 && hyp(L.x - P.x, L.y - P.y) < 16 && Math.random() < dt * 9) { const u = rnd(-1, 1) * L.R, v = rnd(-.5, .5) * L.w, px = L.x + L.ux * u + L.nx * v, py = L.y + L.uy * u + L.ny * v; if (walk(W, px, py)) G.parts.push({ k: 'leaf', x: px, y: py, z: rnd(8, 30), vx: L.ux * 5, vy: L.uy * 5, vz: rnd(40, 90), t: 0, life: 1.4, rot: Math.random() * 6, c: pick(['#cfe8a0', '#9fd070', '#f0f6e0']), s: rnd(2.5, 4) }); } }
/* ---- 3) 적의 반응: 보통 적은 섬 끝을 꺼림 (mobUpdate에서) ---- */
function isleMob(m, dt) { if (m.hang) { m.kx = m.ky = 0; return; } if (m.D.fly || m.D.big || isHeavy(m) || m.tossT > G.t || isleOff()) return;
  if ((m.eT = (m.eT || 0) - dt) <= 0) { m.eT = .3; const W = G.Wd; let vx = 0, vy = 0; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, c = Math.cos(a), s = Math.sin(a); if (!walk(W, m.x + c * (m.r + .6), m.y + s * (m.r + .6))) { vx -= c; vy -= s; } } const l = hyp(vx, vy); m.eav = l ? [vx / l, vy / l] : null; }
  if (m.eav && !(m.stun > 0) && m.an !== 'atk') move(m, m.eav[0] * m.spd * .45 * dt, m.eav[1] * m.spd * .45 * dt); }
// 무거운 적: 덜 밀리고, 섬 끝에 더 가까워야 날아감
const heavyKb = m => isHeavy(m) ? .55 : 1;
/* ---- 그림(바닥 단계) ---- */
function holePath(h, k, dy) { const N = 30; x.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * TAU, rr2 = h.r * k * (.84 + hsh(h.id, i % N) * .16 + (i % 2) * .07), /* r15: 들쭉날쭉한 부서진 가장자리 */ [sx, sy] = iso(h.x + Math.cos(a) * rr2, h.y + Math.sin(a) * rr2); i ? x.lineTo(sx, sy + dy) : x.moveTo(sx, sy + dy); } x.closePath(); }
function isleGround() { if (ISL.wd !== G.Wd || isleOff()) return; const t = G.t;
  for (const h of ISL.cr) { const [cx, cy] = iso(h.x, h.y);
    if (h.st === 0) { const k = Math.min(1, h.t / .9), j = Math.sin(t * 60) * k * 1.2; x.save(); x.translate(j, 0);
      x.fillStyle = `rgba(70,40,20,${.12 + .2 * k})`; holePath(h, 1, 0); x.fill(); x.strokeStyle = `rgba(255,150,90,${.35 + .5 * k * (Math.sin(t * 22) > 0 ? 1 : .6)})`; x.lineWidth = 2; x.setLineDash([6, 4]); x.stroke(); x.setLineDash([]);
      x.strokeStyle = `rgba(50,30,16,${.55 + .4 * k})`; x.lineWidth = 2.2; x.beginPath();
      for (let i = 0; i < 7; i++) { const a = hsh(h.id, i + 20) * TAU, L2 = h.r * (.4 + .6 * k); let px = h.x, py = h.y, [sx, sy] = iso(px, py); x.moveTo(sx, sy); for (let q = 1; q <= 3; q++) { const aa = a + (hsh(h.id, i * 3 + q) - .5) * .9; px = h.x + Math.cos(aa) * L2 * q / 3; py = h.y + Math.sin(aa) * L2 * q / 3; [sx, sy] = iso(px, py); x.lineTo(sx, sy); } }
      x.stroke(); x.restore(); continue; }
    const k = h.st === 2 ? 1 - h.t / .6 : Math.min(1, h.t / .12); if (k <= 0) continue; const D = 26 * k, M = x.getTransform();
    x.save(); holePath(h, k, 0); x.clip(); x.fillStyle = rockPat() || '#6a5444'; x.fill(); const gr = x.createLinearGradient(0, cy - 40, 0, cy + 30); gr.addColorStop(0, 'rgba(60,40,26,.25)'); gr.addColorStop(1, 'rgba(20,14,10,.75)'); x.fillStyle = gr; x.fill();
    holePath(h, k, D); x.clip(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); drawSky(lay.cw, lay.ch); x.setTransform(M);
    { const [ex, ey] = iso(h.x + h.r * k, h.y), R = Math.max(20, hyp(ex - cx, ey - cy)), fg = x.createRadialGradient(cx, cy + D + R * .35, R * .1, cx, cy + D + R * .35, R * 1.1); fg.addColorStop(0, 'rgba(255,255,255,.85)'); fg.addColorStop(.55, 'rgba(240,246,255,.45)'); fg.addColorStop(1, 'rgba(240,246,255,0)'); x.fillStyle = fg; x.fillRect(cx - R * 1.5, cy - R, R * 3, R * 3); } /* r15: 구멍 아래로 구름 바다가 보이게 */
    for (const c of ISL.ch) { if (hyp(c.x - h.x, c.y - h.y) > h.r) continue; const q = Math.max(0, c.t - c.d), [sx, sy] = iso(c.x, c.y); x.save(); x.globalAlpha = Math.max(0, 1 - q / 1.2); x.translate(sx, sy + q * q * 380 + D * .3); x.rotate(c.r0 + q * 5); x.fillStyle = '#7a5e44'; x.beginPath(); x.moveTo(-c.s, -c.s * .4); x.lineTo(c.s * .2, -c.s * .7); x.lineTo(c.s, 0); x.lineTo(-c.s * .3, c.s * .6); x.closePath(); x.fill(); x.fillStyle = '#9ac46a'; x.fillRect(-c.s * .6, -c.s * .6, c.s, c.s * .25); x.restore(); }
    x.restore(); x.lineJoin = 'round'; x.strokeStyle = '#2a1e14'; x.lineWidth = 3.2; holePath(h, k, 1); x.stroke(); x.strokeStyle = '#8cc65e'; x.lineWidth = 2.6; holePath(h, k, -1.5); x.stroke(); /* r15 '평평한 갈색 선': 아래 흙 그림자 + 위 풀 가장자리 */
    for (let i = 0; i < 9; i++) { const a = hsh(h.id, i + 40) * TAU, rd = h.r * k * (1.02 + hsh(h.id, i + 60) * .25), [px, py] = iso(h.x + Math.cos(a) * rd, h.y + Math.sin(a) * rd), z = 2 + hsh(h.id, i + 80) * 3.5; x.fillStyle = i % 3 ? '#7a6250' : '#5a4636'; x.beginPath(); x.moveTo(px - z, py); x.lineTo(px - z * .2, py - z * .8); x.lineTo(px + z, py - z * .2); x.lineTo(px + z * .3, py + z * .5); x.closePath(); x.fill(); } } /* 가장자리에 부서진 돌 조각 */
  for (const L of ISL.wl) { if (!L.on || hyp(L.x - G.P.x, L.y - G.P.y) > 18) continue; const al = L.on === 1 ? .3 : .9; x.save(); x.lineCap = 'round';
    for (let j = 0; j < 16; j++) { const v = (hsh(j, 7) - .5) * L.w, sp = ((t * (L.on === 1 ? .15 : .45) + hsh(j, 9)) % 1) * 2 - 1, u0 = sp * L.R * 1.1, px = L.x + L.ux * u0 + L.nx * v, py = L.y + L.uy * u0 + L.ny * v;
      if (!walk(G.Wd, px, py)) continue; const [ax, ay] = iso(px, py), [bx, by] = iso(px + L.ux * 1.9, py + L.uy * 1.9), [qx, qy] = iso(px + L.ux * .95 + L.nx * .22 * Math.sin(t * 4 + j), py + L.uy * .95 + L.ny * .22 * Math.sin(t * 4 + j));
      x.globalAlpha = al * (1 - Math.abs(sp)); x.strokeStyle = j % 3 ? '#ffffff' : '#bfe8ff'; x.lineWidth = j % 3 ? 3.2 : 4.6; x.shadowColor = 'rgba(120,190,255,.8)'; x.shadowBlur = 6; x.beginPath(); x.moveTo(ax, ay - 4); x.quadraticCurveTo(qx, qy - 10, bx, by - 4); x.stroke(); }
    x.restore(); } }

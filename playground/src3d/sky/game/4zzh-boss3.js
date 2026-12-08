/* ---------- 하늘길 3 · 층 우두머리 (12/8 BK '보스는 주인공 2~3배, 이름 등장, 가리지 않는 넓은 체력 띠, 예고가 있는 단계' · 평가 '3층 보스가 너무 쉬움, 2층이 가장 어려움') ----------
   층마다 다른 우두머리(보통 적을 키운 것이 아님): 1층 둥지지기 · 2층 톱니 둥지지기 · 3층 녹슨 비행선(3장 보스 그림).
   - 크기: 주인공의 2~3배(m.gk), 맞는 둘레도 키움. 들어오면 이름·별명·한마디 등장 장면(4zo-look 보스 카드).
   - 체력 띠: 화면 위 판 줄 아래, 화면 너비 거의 다(알림은 그 밑으로 내려감). 단계 눈금(66%·33%).
   - 기술: 모두 바닥 예고(붉은 칸이 차오름) → 동작 → 빈틈(멈춰 섬, '빈틈!' 피해 +30%). 외울 수 있게 단계마다 정해진 순서로 돈다.
     내려찍기(slam) · 돌진(dash, 2·3번 잇기) · 부채 탄(fan) · 돌 비(rocks) · 땅 울림 세 겹(quake) · 열십자(cross) · 빨아들이기(pull) · 부르기(summon).
   - 단계: 66%·33%에서 포효(1.3초, 안 다침) → 다음 순서. 3층은 체력이 아니라 무늬로 어렵게(빈틈 짧게, 이어 하기 많게).
   끄개: __sky.run3().off */
const RN3B = [
  { spr: 'keeper', gk: 2.3, r: 1, hpk: .9, dmk: .5, gap: 1.6, recK: 1, col: '#ffd166', sub: '들판 둥지의 문지기', line: '둥지에 발을 들였구나. 깃털 하나도 못 가져간다!',
    ph: [['slam', 'dash'], ['dash', 'slam', 'fan3'], ['dash', 'slam', 'dash', 'fan3']] },
  { spr: 'cogkeeper', gk: 2.3, r: 1, hpk: .95, dmk: .95, gap: 1.4, recK: 1, col: '#ffb070', sub: '멈춘 풍차의 톱니 지기', line: '삐걱… 톱니가 다시 돌면 너는 갈려 나간다.',
    ph: [['dash', 'slam', 'rocks'], ['dash2', 'slam', 'rocks', 'summon'], ['rocks', 'dash2', 'slam', 'fan5']] },
  { spr: 'rustship', gk: 1.9, r: 1.3, hpk: 1, dmk: 1.05, gap: 1.15, recK: .8, col: '#7fb8d8', sub: '닻줄을 끊은 녹슨 배', line: '하늘 끝까지 왔다고? 여기서 떨어뜨려 주마!', name: '녹슨 비행선',
    ph: [['quake', 'dash', 'fan5'], ['cross', 'slam', 'rocks', 'dash2'], ['pull', 'cross', 'quake', 'dash3', 'fan7']] } ];
const RN3BN = { keeper: '둥지지기', cogkeeper: '톱니 둥지지기', rustship: '녹슨 비행선' };
const rn3Boss = () => { const R = RN.on && RN.room; return R && R.boss && !R.boss.dead && R.boss.r3B ? R.boss : null; };
/* 층 우두머리 바꾸기: 3층은 큰 보풀 대신 녹슨 비행선. 생명·피해는 예전 우두머리 식을 그대로 이어받고 층 덤(hpk·dmk)만 */
RN_FL[2].boss0 = RN_FL[2].boss; RN_FL[2].boss = 'rustship';
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments), R = RN.room; if (!rn3On() || !R || !R.boss) return r; const m = R.boss, S = RN.S, F = RN_FL[S.f], B = RN3B[S.f];
  const old = F.boss0 ? mkMob(F.boss0, m.x, m.y, F.lv[1] + 2, 0) : null; if (old) { m.hp = m.mhp = Math.round(old.mhp * F.bhp * F.hp); m.dmg = old.dmg.map(v => v * F.dmg); }
  m.hp = m.mhp = Math.round(m.mhp * B.hpk * (1 + (S.asc || 0) * .08)); m.dmg = m.dmg.map(v => v * B.dmk * (RN3.BK / RN3.DK) * (1 + (S.asc || 0) * .06)); m.gk = B.gk; m.r = B.r; m.kbimm = 1;
  m.r3B = { f: S.f, ph: 0, q: 0, st: 'intro', t: .5, B }; m.st = 'chase'; RN3.hz = []; R.nx = 22;
  cutIn({ who: 'bi', m, k: B.spr, title: B.name || m.D.n, sub: `${rnFloorT(S.f + 1)} · ${B.sub}`, line: B.line, col: B.col, dur: 2.1, freeze: 2.1, z0: camZ(), an0: m.an }); if (typeof rsx === 'function') rsx('boss', .85, .7, .35);
  return r; }; }
/* ---- 우두머리 움직임 ---- */
{ const f = bossAI; bossAI = function (m, dt, d, dx, dy) { if (!rn3On() || !m.r3B) return f.apply(this, arguments); return rn3BossAI(m, dt, d, dx, dy); }; }
function rn3BossAI(m, dt, d, dx, dy) { const Bo = m.r3B, B = Bo.B, P = G.P, hpF = m.hp / m.mhp, ux = dx / (d || 1), uy = dy / (d || 1); m.r3Bo = 0;
  if (Bo.st !== 'roar' && Bo.ph < 2 && hpF < (Bo.ph ? .33 : .66)) { Bo.ph++; Bo.q = 0; Bo.st = 'roar'; Bo.t = 1.3; RN3.hz = RN3.hz.filter(h => h.m !== m); m.an = 'atk'; m.at = 0; m.hitDone = 1;
    G.cut = { s: `${B.name || m.D.n} · ${Bo.ph + 1}단계`, c: B.col, t: 0, boss: 1 }; G.shake = Math.max(G.shake, 9); sfx('slam'); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 3.4, t: 0, life: .6, c: B.col }); if (d < 3.2 && !P.dead) { const k = (3.2 - d); rn2Slide(P, P.x + ux * k, P.y + uy * k, .25); } return; }
  if (Bo.st === 'intro') { Bo.t -= dt; m.an = 'idle'; m.dir = w2dir(dx, dy); if (Bo.t <= 0) { Bo.st = 'walk'; Bo.t = .6; } return; }
  if (Bo.st === 'roar') { Bo.t -= dt; m.an = Bo.t > .5 ? 'atk' : 'idle'; m.at = Math.min(m.at, .3); if (Bo.t <= 0) { Bo.st = 'walk'; Bo.t = .5; } return; }
  if (Bo.st === 'rec') { Bo.t -= dt; m.r3Bo = Bo.t; m.an = 'hurt'; m.at = .05; if (Bo.t <= 0) { Bo.st = 'walk'; Bo.t = B.gap * (Bo.ph === 2 ? .8 : 1); } return; }
  if (Bo.st === 'walk') { Bo.t -= dt; m.dir = w2dir(dx, dy); const want = 2.4; if (d > want + .3) { move(m, ux * Math.max(1.6, m.spd) * dt, uy * Math.max(1.6, m.spd) * dt); m.an = 'move'; } else if (d < 1.4) { move(m, -ux * m.spd * .5 * dt, -uy * m.spd * .5 * dt); m.an = 'move'; } else m.an = 'idle';
    if (Bo.t <= 0 && !P.dead) { const L = B.ph[Bo.ph], k = L[Bo.q % L.length], near = k === 'slam' || k === 'pull' || k === 'quake';
      if (near && d > 3 && Bo.t > -1.6) return; /* 가까이 와야 쓰는 기술: 조금 더 걸어옴, 그래도 멀면 돌진으로 */
      rn3BossStart(m, near && d > 3 ? 'dash' : k); Bo.q++; } return; }
  if (Bo.st === 'act') return rn3BossAct(m, dt, d, dx, dy); }
const rn3Dm = (m, k) => rnd(m.dmg[0], m.dmg[1]) * k;
/* 바닥 위험: circ(원) · ring(고리) · lane(띠). w초 동안 차오른 뒤 한 번 터짐 */
function rn3Hz(o) { const h = Object.assign({ t: 0, done: 0 }, o); RN3.hz.push(h); return h; }
function rn3InHz(h, px, py, pad) { pad = pad || 0;
  if (h.k === 'circ') return hyp(px - h.x, py - h.y) < h.r + pad;
  if (h.k === 'ring') { const d = hyp(px - h.x, py - h.y); return d > h.r0 - pad && d < h.r1 + pad; }
  if (h.k === 'lane') { const qx = px - h.x, qy = py - h.y, s = qx * h.ux + qy * h.uy, o = Math.abs(-qx * h.uy + qy * h.ux); return s > -.3 - pad && s < h.L + pad && o < h.wd / 2 + pad; } return false; }
function rn3HzTick(dt) { const P = G.P; for (const h of RN3.hz) { h.t += dt; if (h.done || h.t < h.w) continue; h.done = 1; if (h.m && h.m.dead) continue;
    if (h.dmg && !P.dead && rn3InHz(h, P.x, P.y, P.r * .6)) hurtPlayer(h.dmg, h.m);
    if (h.k === 'circ') { G.fx.push({ k: 'ring', x: h.x, y: h.y, r: h.r, t: 0, life: .35, c: h.c || '#ffb070' }, { k: 'crack', x: h.x, y: h.y, t: 0, life: .8 }); }
    else if (h.k === 'ring') G.fx.push({ k: 'ring', x: h.x, y: h.y, r: h.r1, t: 0, life: .3, c: h.c || '#ffb070' });
    else for (let s = .5; s < h.L; s += 1.1) G.parts.push({ k: 'puff', x: h.x + h.ux * s, y: h.y + h.uy * s, z: 4, vx: rnd(-1, 1), vy: rnd(-1, 1), vz: rnd(40, 110), t: 0, life: .5, c: '#c8b090', s: 4 });
    if (!h.q) { G.shake = Math.max(G.shake, h.big ? 7 : 4); sfx('slam'); } }
  RN3.hz = RN3.hz.filter(h => h.t < h.w + .35); }
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments); if (rn3On() && RN.room && !RN.room.done) rn3HzTick(dt * (G.slowT > 0 ? (G.slowK || .35) : 1)); else if (RN3.hz.length) RN3.hz = []; return r; }; }
function rn3BossStart(m, k) { const Bo = m.r3B, B = Bo.B, P = G.P, rk = B.recK * (Bo.ph === 2 ? .85 : 1), c = B.col; Bo.st = 'act'; Bo.k = k; Bo.t = 0; Bo.i = 0; m.an = 'idle'; m.at = 0; m.hitDone = 1; mobAtkStart(m);
  const toP = () => { const dx = P.x - m.x, dy = P.y - m.y, l = hyp(dx, dy) || 1; return [dx / l, dy / l, l]; };
  if (k === 'slam') { Bo.h = rn3Hz({ k: 'circ', x: m.x, y: m.y, r: 2.7, w: .9, dmg: rn3Dm(m, 1.5), m, big: 1, c }); Bo.end = .95; Bo.rec = 1.05 * rk; }
  else if (k === 'dash' || k === 'dash2' || k === 'dash3') { Bo.n = k === 'dash' ? 1 : k === 'dash2' ? 2 : 3; rn3Lane(m, .75); Bo.rec = 1.1 * rk; }
  else if (k.startsWith('fan')) { const n = +k.slice(3), [ux, uy] = toP(); Bo.n = n; Bo.u = [ux, uy]; Bo.end = .7; Bo.rec = .6 * rk; Bo.spread = n >= 7 ? .95 : n >= 5 ? .7 : .45; }
  else if (k === 'rocks') { const n = Bo.ph ? 6 : 5; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i ? rnd(1.2, 3.2) : 0, tx = P.x + Math.cos(a) * r, ty = P.y + Math.sin(a) * r; rn3Hz({ k: 'circ', x: tx, y: ty, r: 1.05, w: 1 + i * .14, dmg: rn3Dm(m, 1.15), m, c: '#c8a070' }); G.areas.push({ k: 'rock', x0: m.x, y0: m.y, x: tx, y: ty, t: 0, life: 1 + i * .14, c: '#c8a070' }); } Bo.end = .6; Bo.rec = .5 * rk; m.an = 'atk'; }
  else if (k === 'quake') { [[.3, 1.6], [1.6, 2.9], [2.9, 4.3]].forEach(([a, b], i) => rn3Hz({ k: 'ring', x: m.x, y: m.y, r0: a, r1: b, w: .75 + i * .5, dmg: rn3Dm(m, 1.2), m, c, q: i > 0 })); Bo.end = 1.85; Bo.rec = .9 * rk; }
  else if (k === 'cross') { const [ux, uy] = toP(), a0 = Math.atan2(uy, ux); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2 + j * Math.PI / 4; rn3Hz({ k: 'lane', x: m.x, y: m.y, ux: Math.cos(a), uy: Math.sin(a), L: 7, wd: 1.05, dmg: rn3Dm(m, 1.3), m, c, w: .9 + j * .65, q: i > 0 }); } Bo.end = 1.65; Bo.rec = .9 * rk; }
  else if (k === 'pull') { Bo.h = rn3Hz({ k: 'circ', x: m.x, y: m.y, r: 2.3, w: 1.4, dmg: rn3Dm(m, 1.7), m, big: 1, c }); Bo.end = 1.45; Bo.rec = 1.1 * rk; say('빨아들여요! 바깥으로 달리거나 구르세요', B.col, 1); }
  else if (k === 'summon') { const adds = G.mobs.filter(o => !o.dead && !o.D.big).length; if (adds < 3) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, p = [m.x + Math.cos(a) * 1.8, m.y + Math.sin(a) * 1.8]; if (walk(G.Wd, p[0], p[1])) rn2Mob('swarm', p, RN_FL[RN.S.f], RN.S.f, 0); } G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2, t: 0, life: .5, c }); Bo.end = .6; Bo.rec = .3; m.an = 'atk'; } }
/* 돌진 띠: 보스 → 주인공 쪽, 막힌 땅·마당 밖 앞에서 끊음 */
function rn3Lane(m, w) { const P = G.P, Bo = m.r3B, dx = P.x - m.x, dy = P.y - m.y, l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, R = RN.room; let L = clamp(l + 2.2, 4, 8.5);
  for (let s = .5; s <= L; s += .25) { const x2 = m.x + ux * s, y2 = m.y + uy * s; if (!walk(G.Wd, x2, y2) || !walk(G.Wd, x2 + .4, y2) || !walk(G.Wd, x2, y2 + .4) || R && hyp(x2 - R.cx, y2 - R.cy) > RN_AR - .5) { L = s - .5; break; } }
  Bo.lane = rn3Hz({ k: 'lane', x: m.x, y: m.y, ux, uy, L: Math.max(1, L), w, wd: 1.3, dmg: 0, m, c: Bo.B.col, q: 1, dash: 1 }); Bo.dash = null; }
function rn3BossAct(m, dt, d, dx, dy) { const Bo = m.r3B, B = Bo.B, P = G.P; Bo.t += dt; const k = Bo.k;
  const fin = () => { Bo.st = 'rec'; Bo.t = Bo.rec; m.an = 'hurt'; };
  if (k === 'slam' || k === 'pull') { m.an = Bo.t < Bo.end - .15 ? 'idle' : 'atk'; m.at = Math.max(0, Bo.t - (Bo.end - .15)); m.r3Up = Math.min(1, Bo.t / Bo.end);
    if (k === 'pull' && Bo.t < Bo.end - .1 && !P.dead && !(P.dodge > 0)) { const ex = m.x - P.x, ey = m.y - P.y, l = hyp(ex, ey) || 1; if (l > .8) move(P, ex / l * 1.75 * dt, ey / l * 1.75 * dt); if (Math.random() < .5) G.parts.push({ k: 'puff', x: P.x + rnd(-1, 1), y: P.y + rnd(-1, 1), z: 6, vx: ex / l * 3, vy: ey / l * 3, vz: 0, t: 0, life: .35, c: 'rgba(220,235,255,.7)', s: 3 }); }
    if (Bo.t >= Bo.end) { m.r3Up = 0; fin(); } return; }
  if (k.startsWith('dash')) { const Ln = Bo.lane; if (!Ln) { fin(); return; }
    if (!Bo.dash) { m.an = 'idle'; m.dir = w2dir(Ln.ux, Ln.uy); m.r3Up = Math.min(1, Ln.t / Ln.w) * .6; if (Ln.t >= Ln.w) { Bo.dash = { s: 0, hit: 0 }; sfx('dodge'); if (A.ctx && !A.muted) tone(120, .3, 'sawtooth', .06, 70); } return; }
    const D = Bo.dash, v = 11.5, s = Math.min(v * dt, Ln.L - D.s); D.s += s; m.x += Ln.ux * s; m.y += Ln.uy * s; m.an = 'move'; m.r3Up = 0; chargeTrail(m);
    if (!D.hit && !P.dead && hyp(P.x - m.x, P.y - m.y) < m.r + P.r + .2) { D.hit = 1; hurtPlayer(rn3Dm(m, 1.35), m); G.shake = Math.max(G.shake, 6); }
    if (D.s >= Ln.L - .01) { Bo.n--; G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: 1.2, t: 0, life: .35 }); G.shake = Math.max(G.shake, 4); if (Bo.n > 0) rn3Lane(m, .45); else { Bo.lane = null; fin(); } } return; }
  if (k.startsWith('fan')) { m.an = Bo.t < Bo.end ? 'idle' : 'atk'; m.dir = w2dir(Bo.u[0], Bo.u[1]);
    if (Bo.t >= Bo.end && !Bo.i) { Bo.i = 1; const a0 = Math.atan2(Bo.u[1], Bo.u[0]); for (let i = 0; i < Bo.n; i++) { const a = a0 - Bo.spread + i / (Bo.n - 1) * Bo.spread * 2; foeShot(m, a, 5.6, 1); const q = G.areas[G.areas.length - 1]; if (q) q.c = B.col; } sfx('cone'); }
    if (Bo.t >= Bo.end + .25) fin(); return; }
  if (Bo.t >= Bo.end) fin(); else m.an = k === 'rocks' || k === 'summon' ? 'atk' : 'idle'; }
/* 포효 중엔 안 다침 · 우두머리 빈틈은 받는 피해 +30%(4zzg rn3Open) */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { if (rn3On() && m && m.r3B && (m.r3B.st === 'roar' || m.r3B.st === 'intro')) { if (!m.r3IT || G.t - m.r3IT > .8) { m.r3IT = G.t; G.txt.push({ x: m.x, y: m.y, z: 3, t: 0, s: '막힘', c: '#c8c0b0', pop: 1 }); } return; } return f.apply(this, arguments); }; }
/* 몸짓: 기술 모으는 동안 크게 부풀고 들썩임 */
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments); if (!rn3On() || !m.r3B || m.dead) return r; const u = m.r3Up || 0; if (u > 0) { r[1] -= 10 * u; r[2] *= 1 + .06 * u; r[3] *= 1 + .1 * u; r[4] += Math.sin(G.t * 40) * .025 * u; } return r; }; }
/* 바닥 예고 그림 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (!rn3On() || !RN3.hz.length) return r; x.save();
  for (const h of RN3.hz) { if (h.done) continue; const k = clamp(h.t / h.w, 0, 1), c = h.c || '#ff6a4a';
    x.lineWidth = 2.5; x.strokeStyle = `rgba(255,70,45,${.55 + .4 * k})`; x.fillStyle = `rgba(255,60,40,${.1 + .12 * k})`;
    if (h.k === 'circ') { const [sx, sy] = iso(h.x, h.y); x.beginPath(); x.ellipse(sx, sy, h.r * TW / 2 * 1.41, h.r * TH / 2 * 1.41, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = `rgba(255,60,40,${.18 + .3 * k})`; x.beginPath(); x.ellipse(sx, sy, h.r * k * TW / 2 * 1.41, h.r * k * TH / 2 * 1.41, 0, 0, TAU); x.fill(); }
    else if (h.k === 'ring') { const [sx, sy] = iso(h.x, h.y), e = (rr0, rr1) => { x.beginPath(); x.ellipse(sx, sy, rr1 * TW / 2 * 1.41, rr1 * TH / 2 * 1.41, 0, 0, TAU); x.ellipse(sx, sy, rr0 * TW / 2 * 1.41, rr0 * TH / 2 * 1.41, 0, 0, TAU, true); };
      e(h.r0, h.r1); x.fill(); x.stroke(); x.fillStyle = `rgba(255,60,40,${.16 + .3 * k})`; e(h.r0, h.r0 + (h.r1 - h.r0) * k); x.fill(); }
    else { const nx = -h.uy * h.wd / 2, ny = h.ux * h.wd / 2, pt = (s, o) => iso(h.x + h.ux * s + nx * o, h.y + h.uy * s + ny * o), poly = (s0, s1) => { const a = pt(s0, 1), b = pt(s1, 1), c2 = pt(s1, -1), d2 = pt(s0, -1); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c2[0], c2[1]); x.lineTo(d2[0], d2[1]); x.closePath(); };
      poly(0, h.L); x.fill(); x.stroke(); x.fillStyle = `rgba(255,60,40,${.18 + .3 * k})`; poly(0, h.L * k); x.fill(); } }
  x.restore(); return r; }; }
/* 우두머리 한 걸음: 예전 공격 동작 갈래(an 'atk'이면 AI를 건너뜀)를 거치지 않고 판 우두머리 AI만 돌림. 피 흘림·표식·기절(짧게)은 그대로 */
{ const f = mobUpdate; mobUpdate = function (m, dt) { if (!rn3On() || !m.r3B || m.dead) return f.apply(this, arguments);
  m.at += dt; if (m.flash) m.flash = Math.max(0, m.flash - dt); m.kx = m.ky = 0;
  if (m.bleed) { m.bleed.t -= dt; m.btick = (m.btick || 0) + dt; if (m.btick > .5) { m.btick = 0; hitMob(m, Math.max(1, Math.round(m.bleed.d)), false, { tick: 1 }); } if (m.bleed && m.bleed.t <= 0) m.bleed = 0; if (m.dead) return; }
  if (m.mark > 0) m.mark -= dt; if (m.slow > 0) m.slow -= dt; if (m.taunt > 0) m.taunt -= dt; if (m.fear > 0) m.fear = 0; m.cd -= dt;
  if (m.stun > 0) { m.stun = Math.min(m.stun, .45) - dt; if (m.r3B.st !== 'act' || !m.r3B.dash) { m.an = 'hurt'; return; } }
  const P = G.P, dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy); rn3BossAI(m, dt, d, dx, dy); }; }
/* ---- 넓은 체력 띠: 위 판 줄 아래, 화면 너비 거의 다 ---- */
RN3.mOff = 0; RN3.mY = null;
{ const f = hud; hud = function () { const m = rn3Boss(); if (!m || G.noHud) return f.apply(this, arguments); const i = G.mobs.indexOf(m); RN3.mY = null; RN3.mOff = rn3BarGeo().b;
  if (i >= 0) G.mobs.splice(i, 1); let r; try { r = f.apply(this, arguments); } finally { if (i >= 0) G.mobs.splice(i, 0, m); RN3.mOff = 0; } RN3.barM = !PANEL && !(G.ci && G.ci.who === 'bi') ? m : null; /* run3c: 띠는 draw 맨 끝에서(4zzl-run3c.js) — 다른 HUD·늦은 이름표·큰 띠가 못 덮게 */ return r; }; }
{ const f = msgDraw; msgDraw = function (m, cx, y, mw, s) { if (RN3.mOff) { if (RN3.mY == null) RN3.mY = Math.max(0, RN3.mOff - y); y += RN3.mY; } return f.call(this, m, cx, y, mw, s); }; }
/* run3c: 화면 한 벌(4zzh-ui9) 말투 — 평평한 석판 판 · 1px 테 · 납작한 빨강 · 강조색 단계 글씨. 위 단추 줄 바로 밑, 화면 너비 90%.
   하늘길 정보 알약이 맨 위 줄로 올라갔으니(ui9) 띠도 그 바로 밑으로. UI9.off면 예전 자리(알약 밑). */
function rn3BarGeo() { const { cw, ch } = lay, s = hudK(cw, ch), touch = TOUCH.on, u9 = typeof UI9 !== 'undefined' && !UI9.off;
  const top = u9 ? 8 + (touch ? 40 : 32) * hudS(cw, ch) + 8 : (touch ? 50 : 44) * s + 28 * s + 8 * s, h = Math.round((u9 ? 36 : 24) * s), X0 = Math.round(cw * .05), W0 = Math.round(cw * .9);
  /* 휴대폰은 왼쪽 위에 생명·바람 그릇 묶음이 띠 높이까지 내려오니 그 오른쪽부터 */
  const X = u9 && touch ? Math.round(Math.max(X0, UI9.bandL0 + 10)) : X0, W = u9 && touch ? Math.round(cw - SAFE_R() - 10 - X) : W0;
  return { X, Y: Math.round(top), W, h, s, b: top + h + (u9 ? 10 : 22) * s }; }
function rn3BossBar(m) { const g = rn3BarGeo(), Bo = m.r3B, B = Bo.B, f = clamp(m.hp / m.mhp, 0, 1), { X, Y, W, h, s } = g, u9 = typeof UI9 !== 'undefined' && !UI9.off; x.save();
  m.r3Hd = m.r3Hd == null ? f : Math.max(f, m.r3Hd - .25 / 60);
  const nm = `${B.name || m.D.n}`, ph = `${Bo.ph + 1}단계 / 3`;
  if (u9) { const pad = 12 * s, fz = Math.round(14 * s), by = Y + 21 * s, bh = Math.max(6, Math.round(9 * s)), bw = W - pad * 2;
    x.fillStyle = '#211d1a'; rr(X, Y, W, h, 6 * s); x.fill(); x.strokeStyle = 'rgba(255,240,220,.18)'; x.lineWidth = 1; rr(X + .5, Y + .5, W - 1, h - 1, 6 * s); x.stroke();
    x.font = `800 ${fz}px system-ui`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#ece3d3'; x.fillText(nm, X + pad, Y + 15 * s);
    const nw = x.measureText(nm).width; x.font = `700 ${Math.round(12 * s)}px system-ui`; x.fillStyle = '#a6998a'; x.fillText(`${rnFloorT(Bo.f + 1)} · ${B.sub}`, X + pad + nw + 10 * s, Y + 15 * s);
    x.textAlign = 'right'; x.font = `800 ${Math.round(13 * s)}px system-ui`; x.fillStyle = '#ffb547'; x.fillText(ph, X + W - pad, Y + 15 * s);
    x.fillStyle = '#120f0d'; x.fillRect(X + pad, by, bw, bh); x.fillStyle = 'rgba(255,230,200,.35)'; x.fillRect(X + pad, by, bw * m.r3Hd, bh); x.fillStyle = '#d9483b'; x.fillRect(X + pad, by, bw * f, bh);
    for (const t of [.66, .33]) { const tx = X + pad + bw * t; x.fillStyle = 'rgba(33,29,26,1)'; x.fillRect(tx - 1.5 * s, by, 3 * s, bh); x.fillStyle = f > t ? '#a6998a' : '#ffb547'; x.beginPath(); x.moveTo(tx, by - 1); x.lineTo(tx - 4 * s, by - 6 * s); x.lineTo(tx + 4 * s, by - 6 * s); x.closePath(); x.fill(); }
    x.restore(); G.bossBandR = [X, Y + h, X + W]; return; }
  x.fillStyle = 'rgba(14,16,22,.88)'; rr(X - 3 * s, Y - 3 * s, W + 6 * s, h + 6 * s, 6 * s); x.fill();
  x.fillStyle = '#3a1a1a'; x.fillRect(X, Y, W, h); x.fillStyle = 'rgba(255,230,200,.55)'; x.fillRect(X, Y, W * m.r3Hd, h);
  const gr = x.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, '#ff7a5a'); gr.addColorStop(1, '#c0302a'); x.fillStyle = gr; x.fillRect(X, Y, W * f, h);
  x.fillStyle = 'rgba(14,16,22,.9)'; for (const t of [.66, .33]) x.fillRect(X + W * t - 1.5 * s, Y, 3 * s, h);
  x.font = `900 ${Math.round(14 * s)}px system-ui`; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4 * s; x.strokeStyle = 'rgba(14,16,22,.9)';
  x.textAlign = 'left'; x.strokeText(nm, X + 10 * s, Y + h / 2 + 1); x.fillStyle = '#fff'; x.fillText(nm, X + 10 * s, Y + h / 2 + 1);
  x.textAlign = 'right'; x.font = `800 ${Math.round(12 * s)}px system-ui`; x.strokeText(ph, X + W - 10 * s, Y + h / 2 + 1); x.fillStyle = B.col; x.fillText(ph, X + W - 10 * s, Y + h / 2 + 1);
  x.restore(); }
/* 균형 봇: 바닥 위험 안이면 바깥으로 빠져나감(사람은 구르기도 씀) */
{ const f = rnBot; rnBot = function () { const P = G.P; if (rn3On() && !P.dead && RN3.hz.length) { for (const h of RN3.hz) { if (h.done || !rn3InHz(h, P.x, P.y, .5)) continue; let best = null, bd = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; for (const r of [1, 2, 3, 4.5]) { const px = P.x + Math.cos(a) * r, py = P.y + Math.sin(a) * r; if (!walk(G.Wd, px, py) || RN3.hz.some(q => !q.done && rn3InHz(q, px, py, .4))) continue; if (r < bd) { bd = r; best = [px, py]; } break; } } if (best && Math.random() < RN3.botDodge) { P.path = best; P.tgt = null; return; } break; } } return f.apply(this, arguments); }; }
RN3.botDodge = .9;
/* 시험 도구: __sky.run3().go('boss') · floor(2) */
RN3.go = t => { const n = rnNodes().find(q => q.t === t); if (n) rnGo(n); return !!n; };
RN3.floor = f => { const S = RN.S; S.f = f; S.at = -1; S.node = null; closeRunUI(); rnBoot(S); rnShow('map'); };

/* ---------- 셋째 스킬 15개 (12/7 채점 '갈래마다 스킬 2개뿐 → 빌드 5.5점') ----------
   직업마다 갈래 셋 × 셋째 스킬 하나. 모두 18레벨부터(1-data.js req). 새 모양(던져 꽂기·타고 가기·벽·기둥·구슬·순간이동·사슬·갈고리·튕김판·미끼…)이고
   섬 밖 날리기·바람 엮기와 이어진다. 바람술사·검객·덫사냥꾼이 없던 '띄우기'를 얻는다.
   띄우기(liftMob): 1.2초 동안 공중에 떠 꼼짝 못 하고, 뜬 적은 약한 밀기로도 섬 밖으로 날아간다(tossKb).
   지속 장치는 G.areas(k: s3…)에 두고 clsArea 앞에서 sk3Area가 처리, 바닥 그림은 sk3Ground. */
const S3K = new Set(['thspear', 'shsurf', 'rampart', 'updraft', 'orbs', 'cloudstep', 'upcut', 'kick', 'tether', 'hook', 'spring', 'lure', 'pullbell', 'eleap', 'stake']);
function liftMob(m, t) { if (!m || m.dead || m.fl || m.D.boss) return; t *= m.D.big ? .4 : 1; m.liftT = G.t + t; m.liftD = t; m.stun = Math.max(m.stun || 0, t); m.kx = m.kx || 0; m.ky = m.ky || 0;
  G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .8, t: 0, life: .3, c: '#ffffff' }); }
const liftOn = m => m.liftT > G.t;
/* 뜬 높이(그림용 픽셀) */
function liftZ(m) { if (!(m.liftT > G.t) || m.dead) return 0; const k = 1 - (m.liftT - G.t) / (m.liftD || 1); return Math.sin(Math.min(1, k) * Math.PI) * 46; }
const s3n = (ux, uy) => { const l = hyp(ux, uy) || 1; return [ux / l, uy / l]; };
/* 섬 끝까지 가장 가까운 쪽(없으면 null) */
function edgeDir(m) { let best = null, bd = 99; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, ux = Math.cos(a), uy = Math.sin(a), s = tossEdge(m, ux, uy); if (s && s < bd) { bd = s; best = [ux, uy]; } } return best; }
/* 스킬 피해 한 번(엮기·끝판 칸이 걸리게 sk를 꼭 넘김) */
function s3hit(a, m, k, o) { const [d, c] = rollDmg(G.P, m, a.mult * (k || 1)); hitMob(m, d, c, Object.assign({ sk: a.sk }, o || {})); }
const s3area = (o) => { G.areas.push(Object.assign({ t: 0, sk: SKNOW }, o)); return G.areas[G.areas.length - 1]; };
/* 위치에서 앞으로 길이 L 안의 땅 끝(허공 전까지) */
function s3reach(x0, y0, ux, uy, L) { let s = 0; for (let q = .25; q <= L; q += .25) { const X = x0 + ux * q, Y = y0 + uy * q; if (!ground(G.Wd, X, Y)) break; s = q; } return s; }

Object.assign(CSK, {
  /* 방패지기 · 창: 벼락 창 */
  thspear({ P, s, fk, fx, fy, mult, D }) { const L = Math.max(1, s3reach(P.x, P.y, fx, fy, s.len)), ex = P.x + fx * L, ey = P.y + fy * L; P.atkDur = .4;
    G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: fx, dy: fy, len: L, t: 0, life: .3 });
    for (const m of mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > 0 && a < L + m.r && Math.abs(rx * fy - ry * fx) < .5 + m.r; })) { const [d, c] = D(m); hitMob(m, d, c, { kb: 1.2 }); }
    s3area({ k: 's3spear', x: ex, y: ey, fx, fy, life: fk === 1 ? 5.6 : 1.4, tick: 1, fk, mult, n: 0 }); },
  /* 방패지기 · 방패: 방패 미끄럼 */
  shsurf({ P, s, fk, fx, fy, mult }) { const solo = fk === 0, sp = solo ? 14 : 12, L = solo ? 7 : s.len;
    if (!solo) { P.inv0 = Math.max(P.inv0, L / sp + .15); ghost(P); P.an = 'atk'; P.at = 0; }
    s3area({ k: 's3surf', x: P.x + (solo ? fx * .6 : 0), y: P.y + (solo ? fy * .6 : 0), fx, fy, sp, life: L / sp, fk, mult, solo, car: [] }); },
  /* 방패지기 · 함성: 바람 장벽 */
  rampart({ P, s, fk, fx, fy, mult }) { P.an = 'cast'; if (fk === 1) s3area({ k: 's3wall', ring: 1, x: P.x, y: P.y, r: 2.4, life: s.dur, mult, fk });
    else s3area({ k: 's3wall', x: P.x + fx * 1.6, y: P.y + fy * 1.6, nx: fx, ny: fy, half: 2.3, life: s.dur, mult, fk }); G.fx.push({ k: 'gust', x: P.x, y: P.y, dx: fx, dy: fy, r: 2, arc: 2, t: 0, life: .35 }); },
  /* 바람술사 · 바람: 솟구침 */
  updraft({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; P.an = 'cast';
    s3area({ k: 's3draft', x: tx, y: ty, r: s.r, life: fk === 0 ? 3.2 : 1.6, fk, mult, arm: .35, hit: new Map() }); G.fx.push({ k: 'ring', x: tx, y: ty, r: s.r, t: 0, life: .4, c: '#dff4ff' }); },
  /* 바람술사 · 번개: 번개 구슬 */
  orbs({ P, s, fk, fx, fy, mult }) { P.an = 'cast';
    if (fk === 1) s3area({ k: 's3orb', big: 1, x: P.x + fx, y: P.y + fy, vx: fx * 1.7, vy: fy * 1.7, life: 4, tick: 0, mult, fk });
    else s3area({ k: 's3orb', x: P.x, y: P.y, n: fk === 0 ? 5 : 3, ang: 0, life: fk === 0 ? 4.6 : s.dur, tick: .4, mult, fk }); },
  /* 바람술사 · 구름: 구름 타기 */
  cloudstep({ P, s, fk, fx, fy, mult }) { const sp = 16, T = s.len / sp, x0 = P.x, y0 = P.y; ghost(P); P.dash = { vx: fx * sp, vy: fy * sp, t: T, hit: new Set(), mult: mult * .4 }; P.inv0 = Math.max(P.inv0, T + .25); P.jump = .48;
    G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .5, c: '#f4f8ff' });
    later(T + .02, () => { const A = { sk: SKNOW, mult };
      if (fk === 0) s3area({ k: 's3rain', x: x0, y: y0, x1: P.x, y1: P.y, life: 4, tick: 0, mult: mult * .25 });
      G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 3, t: 0, life: .45, c: fk === 1 ? '#ffffff' : '#bfe8ff' }, { k: 'gust', x: P.x, y: P.y, dx: 0, dy: 0, r: 3, arc: TAU, t: 0, life: .5 }); G.shake = Math.max(G.shake, 4);
      for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 3.2 + m.r)) { if (fk === 1) s3hit(A, m, 1.2, { kb: 5 }); else { if (!m.D.big) { const [ux, uy] = s3n(P.x - m.x, P.y - m.y), d = hyp(P.x - m.x, P.y - m.y); m.kx += ux * Math.min(4.5, d * 2.2); m.ky += uy * Math.min(4.5, d * 2.2); } s3hit(A, m, 1, { kb: 0 }); } } }); },
  /* 떠돌이 검객 · 칼날: 올려 베기 */
  upcut({ P, s, fk, fx, fy, mult, D }) { P.atkDur = .35;
    if (fk === 1) { s3area({ k: 's3cres', x: P.x + fx * .5, y: P.y + fy * .5, vx: fx * 11, vy: fy * 11, life: .55, mult, hit: new Set() }); G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: fx, dy: fy, len: 1.6, t: 0, life: .2, s: 1, c: '#dff4ff' }); return; }
    G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: fx, dy: fy, len: s.r, t: 0, life: .22, s: 1, c: '#fff0d0' }); const got = [];
    for (const m of coneMobs(P, fx, fy, s.r, s.arc)) { const [d, c] = D(m); hitMob(m, d, c, { col: '#ffb8a0' }); liftMob(m, fk === 0 ? 1.4 : 1.1); got.push(m); }
    if (fk === 0) { P.jump = .48; P.inv0 = Math.max(P.inv0, .7); for (let h = 0; h < 3; h++) later(.14 + h * .14, () => { P.an = 'atk'; P.at = 0; const last = h === 2; sfx('line');
      for (const m of got) { if (m.dead || m.fl) continue; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: fx, dy: fy, len: 1.1, t: 0, life: .18, s: h % 2 }); const [d, c] = rollDmg(P, m, mult * (last ? 1 : .5)); if (last) { m.liftT = 0; m.stun = Math.min(m.stun, .2); } hitMob(m, d, c, { kb: last ? 6 : 0, fx: m.x - fx, fy: m.y - fy, col: '#ffb8a0', tick: last ? 0 : 1 }); } if (last) G.shake = Math.max(G.shake, 6); }); } },
  /* 떠돌이 검객 · 바람걸음: 벼랑 차기 */
  kick({ P, fk, t, mult }) { const n = fk === 0 ? 3 : 1, done = new Set(); P.inv0 = Math.max(P.inv0, n * .26 + .2);
    for (let j = 0; j < n; j++) later(j * .26, () => { const m = j === 0 && t && !t.dead && hyp(t.x - P.x, t.y - P.y) < 5.5 ? t : nearestMob(P.x, P.y, 5.5, done); if (!m) return; done.add(m);
      const e = edgeDir(m) || s3n(m.x - P.x, m.y - P.y), bx = m.x - e[0] * (m.r + .55), by = m.y - e[1] * (m.r + .55); ghost(P); if (canAt(P, bx, by)) { P.x = bx; P.y = by; } aimAt(P, m); P.an = 'atk'; P.at = 0;
      G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: e[0], dy: e[1], len: 1.6, t: 0, life: .22 }, { k: 'ehit', e: 'phys', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); G.shake = Math.max(G.shake, 4); sfx('slam');
      const [d, c] = rollDmg(P, m, mult); TOSS_FIN = 1; try { hitMob(m, d, c, { kb: m.D.big ? 2 : 5.5, fx: m.x - e[0], fy: m.y - e[1], col: '#ffb8a0' }); } finally { TOSS_FIN = 0; }
      if (fk === 1 && !m.dead && !m.D.big) s3area({ k: 's3bowl', m, ux: e[0], uy: e[1], life: .7, mult: mult * .7, hit: new Set([m]) }); }); },
  /* 떠돌이 검객 · 그림자: 그림자 사슬 */
  tether({ P, s, fk, mult }) { const L = mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 5 && !m.D.boss).sort((p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y)).slice(0, 4); P.an = 'cast';
    if (!L.length) { G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 2, t: 0, life: .3, c: '#c8a0ff' }); return; }
    const A = s3area({ k: 's3teth', x: P.x, y: P.y, L, life: s.dur, mult, fk });
    for (const m of L) { m.teth = A; G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: .3, c: '#b080ff' }); s3hit(A, m, .5); } },
  /* 덫사냥꾼 · 사격: 갈고리 화살 */
  hook({ P, s, fk, fx, fy, mult }) { const L = s.len, hits = mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > 0 && a < L + m.r && Math.abs(rx * fy - ry * fx) < .45 + m.r; }).sort((p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y));
    const got = fk === 1 ? hits : hits.slice(0, 1), far = got.length ? hyp(got[got.length - 1].x - P.x, got[got.length - 1].y - P.y) : L; sfx('shoot');
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: P.x + fx * far, y2: P.y + fy * far, t: 0, life: .35, c: '#e0c890' }); const A = { sk: SKNOW, mult };
    got.forEach((m, i) => { s3hit(A, m, 1, { col: '#f0e0b0' }); if (m.dead) return;
      if (m.D.big || m.D.boss) { if (i === 0 && fk !== 1) P.dash = { vx: fx * 14, vy: fy * 14, t: Math.max(.05, (hyp(m.x - P.x, m.y - P.y) - m.r - .7) / 14), hit: new Set([m]), mult: 0 }; return; }
      s3area({ k: 's3reel', m, life: .32 + i * .05, fx, fy, mult, fk, ox: m.x, oy: m.y, gap: .9 + i * .55 }); }); },
  /* 덫사냥꾼 · 덫: 튕김 덫 */
  spring({ P, fk, fx, fy, mult }) { P.an = 'cast'; const d = Math.max(.6, s3reach(P.x, P.y, fx, fy, 1.6)); const old = G.areas.filter(a => a.k === 's3spring'); if (old.length >= 3) old[0].t = old[0].life;
    s3area({ k: 's3spring', x: P.x + fx * d, y: P.y + fy * d, fx, fy, life: 15, arm: .35, n: fk === 1 ? 4 : 1, rec: 0, mult, fk }); G.fx.push({ k: 'ring', x: P.x + fx * d, y: P.y + fy * d, r: .8, t: 0, life: .3, c: '#c6e07a' }); },
  /* 덫사냥꾼 · 사냥: 미끼 */
  lure({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 4, ty = t ? t.y : P.y + fy * 4; P.an = 'cast'; G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: tx, y2: ty, t: 0, life: .2, c: '#e8a080' });
    s3area({ k: 's3lure', x: tx, y: ty, life: s.dur, mult, fk });
    if (fk === 1) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + .5, px = tx + Math.cos(a) * 1.2, py = ty + Math.sin(a) * 1.2; if (canAt(P, px, py)) placeTrap(px, py, mult * 1.2, null, .2); } },
  /* 종지기 · 울림: 당김 종 */
  pullbell({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 3, ty = t ? t.y : P.y + fy * 3; P.an = 'atk'; P.atkDur = .4;
    s3area({ k: 's3suck', x: tx, y: ty, r: s.r, life: .7, mult, fk }); G.fx.push({ k: 'bellw', x: tx, y: ty, r: s.r, t: 0, life: .5, c: '#b8a0ff' }); },
  /* 종지기 · 메아리: 메아리 건너기 */
  eleap({ P, s, fk, t, fx, fy, mult }) { const x0 = P.x, y0 = P.y; let tx = t && hyp(t.x - P.x, t.y - P.y) < 6.5 ? t.x - fx * .6 : P.x + fx * s.len, ty = t && hyp(t.x - P.x, t.y - P.y) < 6.5 ? t.y - fy * .6 : P.y + fy * s.len;
    if (!canAt(P, tx, ty)) { const L = s3reach(P.x, P.y, fx, fy, s.len); tx = P.x + fx * L; ty = P.y + fy * L; } ghost(P); if (canAt(P, tx, ty)) { P.x = tx; P.y = ty; G.cam = [tx, ty]; }
    const E = s3area({ k: 'echo', x: x0, y: y0, dir: P.dir, life: 4.5, tick: .5, mult: mult * .5, fk: null }); G.fx.push({ k: 'bellw', x: x0, y: y0, r: 1.2, t: 0, life: .5, c: '#c9a8ff' });
    const A = { sk: SKNOW, mult }; G.fx.push({ k: 'wave', x: P.x, y: P.y, r: 2.4, t: 0, life: .5 }); G.shake = Math.max(G.shake, 4);
    for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.4 + m.r)) s3hit(A, m, 1, { kb: 4.2 });
    if (fk === 0) s3area({ k: 's3line', E, life: 4, tick: 0, mult: mult * .35 });
    if (fk === 1) later(2.5, () => { if (P.dead || E.t >= E.life) return; ghost(P); const bx = E.x, by = E.y; if (canAt(P, bx, by)) { P.x = bx; P.y = by; } E.t = E.life; G.fx.push({ k: 'wave', x: P.x, y: P.y, r: 2.4, t: 0, life: .5 }); sfx('bell');
      for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.4 + m.r)) s3hit(A, m, 1, { kb: 4.2 }); }); },
  /* 종지기 · 쇳소리: 울림 말뚝 */
  stake({ P, s, fk, fx, fy, mult }) { P.an = 'atk'; P.atkDur = .4; const cx = P.x + fx * 1.2, cy = P.y + fy * 1.2, L = fk === 0 ? [0, 1, 2].map(j => { const a = j / 3 * TAU + Math.atan2(fy, fx); return [cx + Math.cos(a) * 1.5, cy + Math.sin(a) * 1.5]; }) : [[cx, cy]];
    const old = G.areas.filter(a => a.k === 's3stake'); for (const a of old) a.t = a.life;
    for (const [x2, y2] of L) { const ok = canAt(P, x2, y2), A = s3area({ k: 's3stake', x: ok ? x2 : P.x, y: ok ? y2 : P.y, r: fk === 0 ? 1.7 : 2.3, life: s.dur, mult: mult * (fk === 0 ? .6 : 1), fk, ring: .01 }); } },
});
/* 기술을 쓸 때마다 울림 말뚝이 울림(castSkill이 부름) */
function sk3OnCast(s) { if (!s || s.id === 'stake') return; for (const a of G.areas) if (a.k === 's3stake' && a.t < a.life) a.ring = .12; }
/* 사슬: 묶인 적이 섬 밖으로 떨어졌을 때(갈래 A) / 피해 나누기(갈래 B) — hitMob이 부름 */
function sk3Hit(m, dmg, o) { const A = m.teth; if (!A || A.t >= A.life || A.fk !== 1 || o.share || dmg <= 0) return;
  for (const q of A.L) if (q !== m && !q.dead && !q.fl) { hitMob(q, Math.max(1, Math.round(dmg * .4)), false, { share: 1, tick: 1 }); G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .18, c: '#b080ff' }); } }

function sk3Area(a, dt) { const P = G.P; if (!a.k.startsWith('s3')) return 0;
  if (a.k === 's3spear') { a.tick -= dt; if (a.tick > 0) return 1; a.n++; a.tick = 1;
    if (a.n === 1) { G.fx.push({ k: 'ehit', e: 'bolt', x: a.x, y: a.y, z: 8, big: true, t: 0, life: .5 }, { k: 'ring', x: a.x, y: a.y, r: 2.3, t: 0, life: .4, c: '#ffe066' }); G.flash = Math.max(G.flash || 0, .08); G.shake = Math.max(G.shake, 6); sfx('bolt');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 2.3 + m.r)) s3hit(a, m, 1.2, { kb: 4.5, fx: a.x, fy: a.y });
      if (a.fk === 0) { a.t = a.life; const x0 = a.x, y0 = a.y, ux = P.x - x0, uy = P.y - y0, L = hyp(ux, uy) || 1; G.fx.push({ k: 'thrust', x: x0, y: y0, dx: ux / L, dy: uy / L, len: L, t: 0, life: .3 });
        for (const m of mobsIn(m => segD(m.x, m.y, x0, y0, P.x, P.y) < .6 + m.r && hyp(m.x - P.x, m.y - P.y) > 1.2)) { s3hit(a, m, .6, { tick: 1 }); if (!m.D.big) { const d = hyp(P.x - m.x, P.y - m.y); m.kx += (P.x - m.x) / d * Math.min(5, d * 2); m.ky += (P.y - m.y) / d * Math.min(5, d * 2); } } } }
    else if (a.fk === 1) { const m = nearestMob(a.x, a.y, 3.6); if (m) { G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: m.x, y2: m.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); s3hit(a, m, .6, { kb: 2.2, fx: a.x, fy: a.y }); } }
    return 1; }
  if (a.k === 's3surf') { const sx = a.solo ? a : P, mv = a.solo ? (a.x += a.fx * a.sp * dt, a.y += a.fy * a.sp * dt, ground(G.Wd, a.x, a.y)) : move(P, a.fx * a.sp * dt, a.fy * a.sp * dt);
    if (!a.solo) P.an = 'atk';
    for (const m of mobsIn(m => !a.car.includes(m) && hyp(m.x - sx.x, m.y - sx.y) < m.r + .8)) { a.car.push(m); s3hit(a, m, .5, { tick: 1 }); }
    for (const m of a.car) if (!m.dead && !m.fl && !m.D.big) { const tx = sx.x + a.fx * (.9 + m.r), ty = sx.y + a.fy * (.9 + m.r); move(m, tx - m.x, ty - m.y); }
    if (Math.random() < .5) G.parts.push({ k: 'dust', x: sx.x, y: sx.y, z: 2, vx: -a.fx * 3 + rnd(-1, 1), vy: -a.fy * 3 + rnd(-1, 1), vz: rnd(40, 90), t: 0, life: .4, c: '#e8dcc0', s: 4, rot: 0 });
    if (a.t + dt >= a.life || !mv) { a.t = a.life; G.shake = Math.max(G.shake, 6); sfx('slam');
      if (a.fk === 1) { P.jump = .48; later(.4, () => { G.fx.push({ k: 'crack', x: P.x, y: P.y, t: 0, life: 1.2 }, { k: 'ring', x: P.x, y: P.y, r: 2.4, t: 0, life: .4, c: '#ffd27a' }); G.shake = Math.max(G.shake, 8);
        for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.6 + m.r || a.car.includes(m))) { s3hit(a, m, a.car.includes(m) ? 1.3 : .8, { stun: 1.5 }); if (a.car.includes(m)) liftMob(m, 1.3); } }); }
      else for (const m of a.car) if (!m.dead) s3hit(a, m, 1.3, { kb: 7, fx: m.x - a.fx, fy: m.y - a.fy });
      G.fx.push({ k: 'bash', x: sx.x, y: sx.y, dx: a.fx, dy: a.fy, r: 2, arc: 1.4, t: 0, life: .35 }); }
    return 1; }
  if (a.k === 's3wall') { if (a.ring) { a.x = P.x; a.y = P.y; }
    else if (a.fk === 0) { const nx = a.x + a.nx * 1.1 * dt, ny = a.y + a.ny * 1.1 * dt; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } }
    for (const m of G.mobs) { if (m.dead || m.fl || (m.wallT || 0) > G.t) continue; let ux, uy, on;
      if (a.ring) { const d = hyp(m.x - a.x, m.y - a.y); on = Math.abs(d - a.r) < .45 + m.r; [ux, uy] = s3n(m.x - a.x, m.y - a.y); }
      else { const rx = m.x - a.x, ry = m.y - a.y, al = rx * a.nx + ry * a.ny, la = rx * -a.ny + ry * a.nx; on = Math.abs(al) < .45 + m.r && Math.abs(la) < a.half; ux = a.nx; uy = a.ny; }
      if (!on) continue; m.wallT = G.t + (a.fk === 0 ? .5 : .7); G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: ux, dy: uy, r: 1, arc: 1, t: 0, life: .3 }); s3hit(a, m, 1, { kb: a.fk === 0 ? 4 : 4.5, fx: m.x - ux, fy: m.y - uy }); }
    return 1; }
  if (a.k === 's3draft') { a.arm -= dt; if (a.arm > 0) return 1; if (Math.random() < .8) { const an = Math.random() * TAU, rr2 = a.r * Math.random(); G.parts.push({ k: 'leaf', x: a.x + Math.cos(an) * rr2, y: a.y + Math.sin(an) * rr2, z: 2, vx: 0, vy: 0, vz: rnd(160, 260), t: 0, life: .6, c: pick(['#dff4ff', '#ffffff', '#bfe8ff']), s: 3, rot: an }); }
    for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const last = a.hit.get(m); if (last != null && (a.fk !== 0 || G.t - last < 1.4)) continue; a.hit.set(m, G.t); s3hit(a, m, last == null ? 1 : .4, { tick: last == null ? 0 : 1 }); liftMob(m, 1.2);
      if (a.fk === 1) later(1.05, () => { if (m.dead || m.fl) return; m.liftT = 0; G.fx.push({ k: 'crack', x: m.x, y: m.y, t: 0, life: .8 }, { k: 'ring', x: m.x, y: m.y, r: 1.4, t: 0, life: .3, c: '#dff4ff' }); G.shake = Math.max(G.shake, 4); s3hit(a, m, 1.5, { tick: 1, stun: .4 });
        for (const q of mobsIn(q => q !== m && hyp(q.x - m.x, q.y - m.y) < 1.5 + q.r)) s3hit(a, q, .5, { kb: 3.8, fx: m.x, fy: m.y, tick: 1 }); }); }
    if (a.fk !== 0 && a.t > .5) a.t = Math.max(a.t, a.life - .01); return 1; }
  if (a.k === 's3orb') { a.tick -= dt;
    if (a.big) { const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; }
      for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 2.8)) move(m, (a.x - m.x) * dt * 1.8, (a.y - m.y) * dt * 1.8);
      if (a.tick <= 0) { a.tick = .35; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 1.3 + m.r)) { G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: m.x, y2: m.y, t: 0, life: .2 }); s3hit(a, m, .7, { tick: (m.orbT || 0) > G.t ? 1 : 0 }); m.orbT = G.t + 1.2; } } return 1; }
    if (a.fk === 0) { if (a.tick <= 0 && a.n > 0) { a.tick = .8; const m = nearestMob(P.x, P.y, 7); if (m) { a.n--; const [ux, uy] = s3n(m.x - P.x, m.y - P.y); G.proj.push({ k: 'bolt', x: P.x + ux * .5, y: P.y + uy * .5, vx: ux * 13, vy: uy * 13, life: .65, mult: a.mult * 1.5, pierce: true, hit: new Set(), sk: a.sk, kb: 2 }); sfx('bolt'); } } return 1; }
    a.ang += dt * 3.2; a.x = P.x; a.y = P.y;
    for (let j = 0; j < a.n; j++) { const an = a.ang + j / a.n * TAU, ox = P.x + Math.cos(an) * 1.7, oy = P.y + Math.sin(an) * 1.7;
      for (const m of mobsIn(m => (m.orbT || 0) < G.t && hyp(m.x - ox, m.y - oy) < .6 + m.r)) { m.orbT = G.t + .5; G.fx.push({ k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .3 }); s3hit(a, m, 1, { kb: 2.6, fx: P.x, fy: P.y }); } }
    return 1; }
  if (a.k === 's3rain') { a.tick -= dt; if (a.tick <= 0) { a.tick = .5; for (const m of mobsIn(m => segD(m.x, m.y, a.x, a.y, a.x1, a.y1) < .9 + m.r)) { m.slow = Math.max(m.slow || 0, 1.2); s3hit(a, m, 1, { tick: 1 }); } } return 1; }
  if (a.k === 's3cres') { a.x += a.vx * dt; a.y += a.vy * dt; if (Math.random() < .6) G.fx.push({ k: 'slash', x: a.x, y: a.y, dx: a.vx, dy: a.vy, len: 1.2, t: 0, life: .15, s: 1, c: '#dff4ff' });
    for (const m of mobsIn(m => !a.hit.has(m) && hyp(m.x - a.x, m.y - a.y) < 1 + m.r)) { a.hit.add(m); s3hit(a, m, 1, { col: '#dff4ff' }); liftMob(m, 1.1); } return 1; }
  if (a.k === 's3bowl') { const m = a.m; if (m.dead || m.fl) { a.t = a.life; return 1; }
    for (const q of mobsIn(q => !a.hit.has(q) && hyp(q.x - m.x, q.y - m.y) < q.r + m.r + .35)) { a.hit.add(q); G.fx.push({ k: 'ehit', e: 'phys', x: q.x, y: q.y, z: 4, t: 0, life: .3 }); s3hit(a, q, 1, { kb: 4.5, fx: q.x - a.ux, fy: q.y - a.uy }); } return 1; }
  if (a.k === 's3teth') { const L = a.L.filter(m => !m.dead && !m.fl); if (a.fk === 0) for (const m of a.L) if (m.fl && !m.tethF) { m.tethF = 1; TOSS_FIN = 1; try { for (const q of L) { const [ux, uy] = s3n(m.x - q.x, m.y - q.y); knock(q, ux, uy, 6); G.fx.push({ k: 'zap', x: q.x, y: q.y, x2: m.x, y2: m.y, t: 0, life: .3, c: '#b080ff' }); } } finally { TOSS_FIN = 0; } }
    if (!L.length) { a.t = a.life; return 1; } let cx = 0, cy = 0; for (const m of L) { cx += m.x; cy += m.y; } a.x = cx / L.length; a.y = cy / L.length;
    if (a.t + dt >= a.life && !a.done) { a.done = 1; for (const m of L) { m.teth = null; if (!m.D.big) { const [ux, uy] = s3n(a.x - m.x, a.y - m.y), d = hyp(a.x - m.x, a.y - m.y); m.kx += ux * Math.min(6, d * 3); m.ky += uy * Math.min(6, d * 3); } }
      later(.25, () => { G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.6, t: 0, life: .35, c: '#c8a0ff' }); G.shake = Math.max(G.shake, 5); for (const m of L) if (!m.dead) s3hit(a, m, 1.5, { stun: .6 }); }); }
    return 1; }
  if (a.k === 's3reel') { const m = a.m; if (m.dead || m.fl) { a.t = a.life; return 1; } const k = Math.min(1, a.t / a.life), tx = P.x + a.fx * a.gap, ty = P.y + a.fy * a.gap; move(m, lerp(a.ox, tx, k) - m.x, lerp(a.oy, ty, k) - m.y);
    if (a.t + dt >= a.life && !a.done) { a.done = 1; m.stun = Math.max(m.stun || 0, .4);
      if (a.fk === 0) { G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: -a.fx, dy: -a.fy, len: 1.8, t: 0, life: .25, s: 0, c: '#f0e0b0' }); if (canAt(m, P.x - a.fx * .9, P.y - a.fy * .9)) { m.x = P.x - a.fx * .9; m.y = P.y - a.fy * .9; } m.stun = 0; TOSS_FIN = 1; try { s3hit(a, m, .8, { kb: 6.5, fx: P.x, fy: P.y, tick: 1 }); } finally { TOSS_FIN = 0; } } }
    return 1; }
  if (a.k === 's3spring') { if (a.rec > 0) { a.rec -= dt; return 1; } a.arm -= dt; if (a.arm > 0) return 1; const m = G.mobs.find(m => !m.dead && !m.fl && !liftOn(m) && hyp(m.x - a.x, m.y - a.y) < .7 + m.r); if (!m) return 1;
    G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.6, t: 0, life: .35, c: '#c6e07a' }, { k: 'snap', x: a.x, y: a.y, t: 0, life: .4 }); sfx('block');
    for (const q of mobsIn(q => hyp(q.x - a.x, q.y - a.y) < 1.6 + q.r)) { s3hit(a, q, q === m ? 1 : .6, {}); liftMob(q, 1.2);
      if (a.fk === 0 && !q.D.big) later(.55, () => { if (q.dead || q.fl) return; q.liftT = 0; q.stun = 0; TOSS_FIN = 1; try { knock(q, a.fx, a.fy, 6); } finally { TOSS_FIN = 0; } G.fx.push({ k: 'gust', x: q.x, y: q.y, dx: a.fx, dy: a.fy, r: 1.4, arc: 1, t: 0, life: .3 }); }); }
    if (--a.n <= 0) a.t = a.life; else a.rec = 1.2; return 1; }
  if (a.k === 's3lure') { for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 6.5)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .9) move(m, (a.x - m.x) / d * dt * (m.D.big ? 1.2 : 2.6), (a.y - m.y) / d * dt * (m.D.big ? 1.2 : 2.6)); }
    if (Math.random() < .2) G.parts.push({ k: 'puff', x: a.x, y: a.y, z: 10, vx: rnd(-1, 1), vy: rnd(-1, 1), vz: 60, t: 0, life: .6, c: '#f0c8b0', s: 3, rot: 0 });
    if (a.t + dt >= a.life && !a.done) { a.done = 1; const R = a.fk === 0 ? 2.6 : 1.9; G.fx.push({ k: 'ring', x: a.x, y: a.y, r: R, t: 0, life: .4, c: '#ffb090' }, { k: 'ehit', e: 'phys', x: a.x, y: a.y, z: 4, big: a.fk === 0, t: 0, life: .4 }); G.shake = Math.max(G.shake, a.fk === 0 ? 8 : 4); sfx('slam');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < R + m.r)) s3hit(a, m, a.fk === 0 ? 1.6 : 1.1, a.fk === 0 ? { kb: 6.5, fx: a.x, fy: a.y } : { stun: .6 }); }
    return 1; }
  if (a.k === 's3suck') { for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .3) move(m, (a.x - m.x) / d * Math.min(d, 6 * dt), (a.y - m.y) / d * Math.min(d, 6 * dt)); }
    if (a.t + dt >= a.life && !a.done) { a.done = 1; sfx('bell'); G.shake = Math.max(G.shake, 5); G.fx.push({ k: 'wave', x: a.x, y: a.y, r: 2, t: 0, life: .5 });
      if (a.fk === 0) { s3area({ k: 'bigbell', x: a.x, y: a.y, life: 2.2, sk: a.sk }); }
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < (a.fk === 1 ? 2.4 : 1.8) + m.r)) s3hit(a, m, a.fk === 1 ? 1.3 : 1, a.fk === 1 ? { kb: 7, fx: a.x, fy: a.y } : a.fk === 0 ? { stun: 2 } : { kb: 1, fx: a.x, fy: a.y }); }
    return 1; }
  if (a.k === 's3line') { const E = a.E; if (E.t >= E.life) { a.t = a.life; return 1; } a.tick -= dt; if (a.tick <= 0) { a.tick = .4; G.fx.push({ k: 'zap', x: E.x, y: E.y, x2: P.x, y2: P.y, t: 0, life: .3, c: '#c9a8ff' });
      for (const m of mobsIn(m => segD(m.x, m.y, E.x, E.y, P.x, P.y) < .6 + m.r)) s3hit(a, m, 1, { tick: 1, kb: .8 }); } return 1; }
  if (a.k === 's3stake') { if (a.fk === 1) for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 3.6)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .8) move(m, (a.x - m.x) / d * dt * 1.6, (a.y - m.y) / d * dt * 1.6); }
    if (a.ring > 0) { a.ring -= dt; if (a.ring <= 0) { G.fx.push({ k: 'bellw', x: a.x, y: a.y, r: a.r, t: 0, life: .4, c: '#ffffff' }); sfx('bell');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) s3hit(a, m, 1, { stun: m.D.big ? .3 : .8 }); } }
    return 1; }
  return 1; }

/* 바닥 그림(창·벽·기둥·구슬·판·미끼·말뚝·사슬) */
function sk3Ground() { for (const a of G.areas) { if (a.t < 0 || !a.k || !a.k.startsWith('s3')) continue; const [ax, ay] = iso(a.x, a.y), al = Math.max(0, Math.min(1, a.t * 5, (a.life - a.t) * 3)); x.save(); x.globalAlpha = al;
  if (a.k === 's3spear') { x.strokeStyle = '#8a6a44'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax - 4, ay - 34); x.stroke(); x.fillStyle = '#e8eef4'; x.beginPath(); x.moveTo(ax - 4, ay - 34); x.lineTo(ax - 8, ay - 44); x.lineTo(ax, ay - 41); x.fill(); if (a.fk === 1) { x.strokeStyle = `rgba(255,230,100,${.4 + Math.sin(G.t * 20) * .3})`; x.lineWidth = 1.5; ELL(ax, ay, 3.6); x.stroke(); } }
  else if (a.k === 's3surf' && a.solo) { x.fillStyle = '#c8a060'; x.strokeStyle = '#6a4a2a'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax, ay - 8, 14, 9, 0, 0, TAU); x.fill(); x.stroke(); }
  else if (a.k === 's3wall') { x.strokeStyle = 'rgba(220,244,255,.85)'; x.lineWidth = 4; x.setLineDash([8, 5]); x.lineDashOffset = -G.t * 40;
    if (a.ring) { ELL(ax, ay, a.r); x.stroke(); } else { const [p1x, p1y] = iso(a.x - a.ny * a.half, a.y + a.nx * a.half), [p2x, p2y] = iso(a.x + a.ny * a.half, a.y - a.nx * a.half); for (let h = 0; h < 3; h++) { x.globalAlpha = al * (1 - h * .3); x.beginPath(); x.moveTo(p1x, p1y - h * 12); x.lineTo(p2x, p2y - h * 12); x.stroke(); } } x.setLineDash([]); }
  else if (a.k === 's3draft') { const p = a.arm > 0 ? .3 : .6; x.fillStyle = `rgba(220,244,255,${p * .35})`; ELL(ax, ay, a.r); x.fill(); x.strokeStyle = `rgba(255,255,255,${p})`; x.lineWidth = 2; for (let h = 0; h < 4; h++) { x.beginPath(); x.ellipse(ax, ay - h * 16 - (G.t * 40 % 16), a.r * TW * .7 * (1 - h * .12), a.r * TH * .7 * (1 - h * .12), 0, 0, TAU); x.stroke(); } }
  else if (a.k === 's3orb') { const dot = (ox, oy, R) => { const [sx, sy] = iso(ox, oy); x.fillStyle = 'rgba(255,240,140,.95)'; x.shadowColor = '#ffe066'; x.shadowBlur = 12; x.beginPath(); x.arc(sx, sy - 26, R, 0, TAU); x.fill(); x.shadowBlur = 0; };
    if (a.big) dot(a.x, a.y, 14 + Math.sin(G.t * 12) * 2); else if (a.fk === 0) { for (let j = 0; j < a.n; j++) { const an = G.t * 3 + j / 5 * TAU; dot(G.P.x + Math.cos(an) * .7, G.P.y + Math.sin(an) * .7, 5); } } else for (let j = 0; j < a.n; j++) { const an = a.ang + j / a.n * TAU; dot(G.P.x + Math.cos(an) * 1.7, G.P.y + Math.sin(an) * 1.7, 7); } }
  else if (a.k === 's3rain') { const [bx, by] = iso(a.x1, a.y1); x.strokeStyle = 'rgba(200,220,240,.55)'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
  else if (a.k === 's3teth') { x.strokeStyle = 'rgba(120,70,200,.85)'; x.lineWidth = 2.5; for (const m of a.L) { if (m.dead) continue; const [mx, my] = iso(m.x, m.y); x.beginPath(); x.moveTo(ax, ay - 10); x.lineTo(mx, my - 14 - liftZ(m)); x.stroke(); } x.fillStyle = 'rgba(80,40,140,.6)'; x.beginPath(); x.arc(ax, ay - 10, 5, 0, TAU); x.fill(); }
  else if (a.k === 's3reel') { const [mx, my] = iso(a.m.x, a.m.y), [px, py] = iso(G.P.x, G.P.y); x.strokeStyle = '#c8b080'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py - 20); x.lineTo(mx, my - 16); x.stroke(); }
  else if (a.k === 's3spring') { const on = a.arm <= 0 && !(a.rec > 0); x.fillStyle = 'rgba(70,90,40,.6)'; x.beginPath(); x.ellipse(ax, ay, 15, 7.5, 0, 0, TAU); x.fill(); x.strokeStyle = on ? '#c6e07a' : '#889'; x.lineWidth = 2; for (let h = 0; h < 3; h++) { x.beginPath(); x.ellipse(ax, ay - h * 3, 11 - h * 2, 5.5 - h, 0, 0, TAU); x.stroke(); }
    if (a.fk === 0) { const [tx, ty] = iso(a.x + a.fx * .9, a.y + a.fy * .9); x.beginPath(); x.moveTo(ax, ay); x.lineTo(tx, ty); x.stroke(); } }
  else if (a.k === 's3lure') { x.fillStyle = '#b05040'; x.beginPath(); x.ellipse(ax, ay - 5, 7, 5, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,170,140,.5)'; x.lineWidth = 1.5; x.setLineDash([4, 6]); ELL(ax, ay, 2 + Math.sin(G.t * 4) * .3); x.stroke(); x.setLineDash([]); }
  else if (a.k === 's3suck') { x.strokeStyle = 'rgba(184,160,255,.7)'; x.lineWidth = 2; for (let h = 0; h < 3; h++) { const k = 1 - ((a.t * 2 + h / 3) % 1); ELL(ax, ay, a.r * k); x.stroke(); } }
  else if (a.k === 's3stake') { x.strokeStyle = '#5a5a6a'; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay - 26); x.stroke(); x.fillStyle = '#c8c8d8'; x.beginPath(); x.arc(ax, ay - 27, 4, 0, TAU); x.fill(); x.strokeStyle = 'rgba(232,208,255,.45)'; x.lineWidth = 1.2; x.setLineDash([3, 5]); ELL(ax, ay, a.r); x.stroke(); x.setLineDash([]); }
  x.restore(); } }
/* 스킬 그림(그림 칸이 없어 선으로 그림 — 5-draw drawSkillIcon이 부름) */
function s3Icon(g, id, cx, cy, r, L) { const C = (a, b, rr, f) => { g.beginPath(); g.arc(a, b, rr, 0, TAU); f ? g.fill() : g.stroke(); }, A = (x1, y1, x2, y2) => { L(x1, y1, x2, y2); const an = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - Math.cos(an - .5) * r * .4, y2 - Math.sin(an - .5) * r * .4); g.lineTo(x2 - Math.cos(an + .5) * r * .4, y2 - Math.sin(an + .5) * r * .4); g.closePath(); g.fill(); };
  switch (id) {
    case 'thspear': A(cx - r, cy + r, cx + r * .7, cy - r * .7); g.beginPath(); g.moveTo(cx + r * .9, cy - r * 1.3); g.lineTo(cx + r * .3, cy - r * .3); g.lineTo(cx + r * .8, cy - r * .3); g.lineTo(cx + r * .2, cy + r * .6); g.stroke(); break;
    case 'shsurf': g.beginPath(); g.ellipse(cx + r * .2, cy, r * .7, r * .9, 0, 0, TAU); g.fill(); for (let i = 0; i < 3; i++) L(cx - r * 1.2, cy - r * .5 + i * r * .5, cx - r * .6, cy - r * .5 + i * r * .5); break;
    case 'rampart': for (let i = 0; i < 3; i++) L(cx - r * .7 + i * r * .7, cy - r, cx - r * .7 + i * r * .7, cy + r); A(cx - r * .2, cy + r * 1.1, cx - r * .2, cy + r * .2); break;
    case 'updraft': for (let i = 0; i < 3; i++) A(cx - r * .8 + i * r * .8, cy + r, cx - r * .8 + i * r * .8, cy - r * .9 + (i % 2) * r * .3); break;
    case 'orbs': g.lineWidth *= .6; C(cx, cy, r * .9); g.lineWidth /= .6; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - .4; C(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9, r * .3, 1); } break;
    case 'cloudstep': g.beginPath(); g.arc(cx - r * .45, cy + r * .4, r * .4, 0, TAU); g.arc(cx + r * .1, cy + r * .2, r * .5, 0, TAU); g.arc(cx + r * .6, cy + r * .45, r * .35, 0, TAU); g.fill(); A(cx - r, cy - r * .3, cx + r * 1.1, cy - r * .9); break;
    case 'upcut': g.beginPath(); g.arc(cx + r * .3, cy + r * .3, r * 1.1, Math.PI * .9, Math.PI * 1.6); g.stroke(); A(cx, cy + r * .6, cx, cy - r * 1.1); break;
    case 'kick': L(cx + r * .6, cy - r * 1.1, cx + r * .6, cy + r * 1.1); g.beginPath(); g.moveTo(cx - r * 1.1, cy - r * .2); g.lineTo(cx - r * .2, cy - r * .2); g.lineTo(cx - r * .2, cy + r * .4); g.lineTo(cx - r * 1.1, cy + r * .4); g.closePath(); g.fill(); A(cx, cy + r * .1, cx + r * 1.2, cy + r * .1); break;
    case 'tether': g.lineWidth *= .8; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx - r * .8 + i * r * .8, cy + (i - 1) * r * .3, r * .42, r * .26, -.4, 0, TAU); g.stroke(); } break;
    case 'hook': g.beginPath(); g.moveTo(cx - r * 1.1, cy - r); g.lineTo(cx + r * .3, cy - r * .1); g.stroke(); g.beginPath(); g.arc(cx + r * .3, cy + r * .4, r * .5, -Math.PI / 2, Math.PI * .9); g.stroke(); break;
    case 'spring': g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(cx + (i % 2 ? r * .6 : -r * .6), cy + r * .9 - i * r * .3); g.stroke(); A(cx, cy - r * .9, cx, cy - r * 1.4); break;
    case 'lure': C(cx - r * .3, cy - r * .2, r * .6, 1); L(cx + r * .1, cy + r * .2, cx + r * .9, cy + r * 1); C(cx + r, cy + r * .9, r * .18, 1); break;
    case 'pullbell': g.beginPath(); g.moveTo(cx - r * .5, cy + r * .3); g.quadraticCurveTo(cx - r * .4, cy - r * .6, cx, cy - r * .7); g.quadraticCurveTo(cx + r * .4, cy - r * .6, cx + r * .5, cy + r * .3); g.closePath(); g.fill(); A(cx - r * 1.3, cy + r * .9, cx - r * .6, cy + r * .5); A(cx + r * 1.3, cy + r * .9, cx + r * .6, cy + r * .5); break;
    case 'eleap': g.globalAlpha = .5; C(cx - r * .8, cy + r * .2, r * .35, 1); g.globalAlpha = 1; C(cx + r * .8, cy - r * .2, r * .35, 1); g.setLineDash([r * .25, r * .2]); A(cx - r * .4, cy + r * .1, cx + r * .4, cy - r * .1); g.setLineDash([]); break;
    case 'stake': L(cx, cy - r * 1.1, cx, cy + r * .9); g.lineWidth *= .6; for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy + r * .9, r * .5 * i, r * .22 * i, 0, 0, TAU); g.stroke(); } break;
  } }
/* 휴대폰(낮은 화면) 스킬 창. r22 '이름이 한 글자씩 줄바꿈·궁극 줄이 잘림' → 갈래 칸 안을 [아이콘+이름(한 줄, 길면 두 줄)·점수] 줄 아래에
   트리 칸 둘을 나란히 놓는 세로 쌓기로 바꿈. 이름 열이 갈래 칸 너비를 다 씀. 왼쪽(나무) 열을 넓히고 아이콘·칸 여백을 줄여 844×390에 한 화면 */
const SK3CSS = '@media (min-width:641px){.sk-fit .sk-skw{grid-template-columns:1.9fr 1fr}}@media (max-height:560px){.sk-fit .sk-skw{grid-template-columns:2.7fr 1fr;gap:6px}.sk-skw .sk-sk{gap:4px}'
  + '.sk-skw .sk-br{display:flex;flex-direction:column;gap:1px;padding:2px 4px 3px}.sk-skw .sk-br>h4{margin:0;font-size:11.5px;line-height:1.3}'
  + '.sk-skw .sk-br>.sk-s{padding:1px 3px;gap:5px;align-items:center}.sk-skw .sk-s canvas{width:26px;height:26px}.sk-skw .sk-s .f{line-height:1.2;font-size:11px}'
  + '.sk-skw .sk-br>.sk-s b:first-child{white-space:normal;word-break:keep-all;overflow-wrap:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.15;font-size:12px}.sk-skw .sk-br>.sk-s .f>br{display:none}'
  + '.sk-skw .sk-br>.sk-tr{flex-direction:row;height:auto;width:auto;gap:3px;margin:0 0 2px;padding:0}'
  + '.sk-skw .sk-br>.sk-tr>.sk-tn,.sk-skw .sk-br>.sk-tn.cap{display:flex;gap:4px;align-items:baseline;justify-content:center;padding:1px 4px;border-width:1.5px}.sk-skw .sk-br>.sk-tr>.sk-tn b{min-width:0}'
  + '.sk-skw .sk-br>.sk-tn.cap{margin:1px 0 0}.sk-skw .sk-br>.sk-tn.cap b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.sk-skw .sk-br>.sk-tn.cap i{flex:none}'
  + '.sk-skw .sk-ult{margin-top:4px;padding:2px 8px;line-height:1.3}'
  /* 두 번째 갈래를 고른 뒤: 머리말과 빌린 스킬 셋을 한 줄로(이름 옆에 점수) */
  + '.sk-skw .sk-ult:has(>div){display:flex;align-items:center;gap:6px;padding:1px 6px}.sk-skw .sk-ult:has(>div)>b{white-space:nowrap}.sk-skw .sk-ult:has(>div)>small{display:none}.sk-skw .sk-ult>div{flex:1;min-width:0;margin-top:0!important}'
  + '.sk-skw .sk-ult .sk-s{padding:1px 3px;gap:4px;align-items:center}.sk-skw .sk-ult .sk-s canvas{width:20px;height:20px}.sk-skw .sk-ult .sk-s .f{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}.sk-skw .sk-ult .sk-s .f>br{display:none}.sk-skw .sk-ult .sk-s .f>b:first-child{margin-right:4px}}';

/* ---------- 손맛 2 (12/8 BK 하늘길 결정과 같이: '때리는 맛이 약하다 · 적이 덜덜 떨며 곧장 쫓아온다') — 모든 모드(RPG·하늘길), 모든 직업 ----------
   있는 손맛(4-play hitMob 멈춤·흔들림, 5c-juice 휘두르기·찌그러짐, 4u-fun 3연타)을 새로 만들지 않고 세게 한다.
   (a) 맞는 맛: 멈춤 40~80ms를 피해 크기(내 평소 한 방 G.dAvg 대비)로, 흔들림도 피해 크기로. 맞은 처음 0.06초는 하얗게 번쩍(그다음은 예전처럼 옅게).
       일반 공격 밀림 1.5배, 근접 휘두르기에 반달 꼬리(fswing), 3연타 마무리는 1.5배 세게 민다(FL2.fin).
   (b) 땅 적 움직임(날지 않는 보통 적): 다가가기(옆으로 휘어 들어옴, 새 급강하처럼) → 가까우면 둘레 돌기(쿨다운 동안) → 멈칫 예고(0.24초 몸을 뒤로 젖힘 + 붉은 예고) → 공격 → 잠깐 물러나기.
       속도를 부드럽게 이어서(svx·svy) 덜덜 떨림을 없앤다. 서로 떨어지기는 4zv-melee mzSpread가 맡는다.
   끄개: __sky.feel().off = 1 (전/후 비교). */
const FL2 = { off: 0, fin: 0, ai: 1 };
/* ---- (a) 맞는 맛 ---- */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) {
  o = o || {}; if (FL2.off || !m || m.dead || m.hp <= 0 || m.fl || o.tick) return f.call(this, m, dmg, crit, o);
  if (o.bas && o.kb) o.kb *= 1.5;
  const h0 = G.hitstop, s0 = G.shake, r = f.call(this, m, dmg, crit, o);
  const rel = dmg / Math.max(1, G.dAvg || dmg), slow = G.slowT > 0 ? .3 : 1; /* 느린 장면 중엔 멈춤이 3배 늘어남(가이드 62) */
  if (!m.dead && m.hp > 0) { G.hitstop = Math.max(h0, (crit ? .08 : clamp(.04 + (rel - .6) * .045, .04, .075)) * slow); m.fwT = G.t; } /* 처치는 killFx 멈춤을 그대로 둔다 */
  G.shake = Math.max(s0, clamp(1.4 + rel * 2.1 + (crit ? 1.8 : 0), 1.6, 7.5));
  return r; }; }
/* 맞은 처음 0.06초: 하얀 번쩍(뒤는 예전 30% 그대로) */
{ const f = sprite; sprite = function (im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) { const r = f.apply(this, arguments);
  if (!FL2.off && im && flash > .1 && OPT.q !== 'lo') { const k = Math.min(1, (flash - .1) / .06), sb = x.shadowBlur; x.shadowBlur = 0; x.globalCompositeOperation = 'lighter'; x.globalAlpha = .62 * k * (alpha == null ? 1 : alpha);
    const w = cw * sc, h = ch * sc; x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h); x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.shadowBlur = sb; }
  return r; }; }
/* 근접 휘두르기 반달 꼬리 */
{ const f = basicFx; basicFx = function (P, ax, ay, m) { const r = f.apply(this, arguments); if (!FL2.off && CLASSES[P.cls].melee) { const [sx, sy] = iso(ax, ay); G.fx.push({ k: 'fswing', x: P.x, y: P.y, a: Math.atan2(sy, sx), s: (P.combo || 0) % 2, t: 0, life: .17, c: weaponCol(P), big: P.cls === 'ringer' ? 1.15 : 1 }); } return r; }; }
{ const f = drawJuiceFx; drawJuiceFx = function (fx, k, sx, sy) { if (fx.k !== 'fswing') return f.apply(this, arguments);
  const R = 44 * fx.big, a0 = fx.a + (fx.s ? 1.25 : -1.25), a1 = fx.a + (fx.s ? -1.25 : 1.25), e = Math.min(1, k * 2.4), cur = a0 + (a1 - a0) * e, back = a0 + (a1 - a0) * Math.max(0, e - .55);
  x.save(); x.translate(sx, sy - 20); x.scale(1, .56); x.lineCap = 'round'; const n = 9;
  for (let i = 0; i < n; i++) { const u0 = back + (cur - back) * i / n, u1 = back + (cur - back) * (i + 1) / n, w = (i + 1) / n; x.globalAlpha = (1 - k) * (.25 + .75 * w); x.strokeStyle = i > n - 3 ? '#ffffff' : fx.c; x.lineWidth = (2 + 9 * w) * (1 - k * .5); x.beginPath(); x.arc(0, 0, R, Math.min(u0, u1), Math.max(u0, u1)); x.stroke(); }
  x.restore(); x.globalAlpha = 1; return true; }; }
/* 3연타 마무리: 더 세게 민다 */
{ const f = funFinish; funFinish = function () { FL2.fin = 1; try { return f.apply(this, arguments); } finally { FL2.fin = 0; } }; }
{ const f = knock; knock = function (m, dx, dy, F) { if (FL2.fin && !FL2.off) F *= 1.5; return f.call(this, m, dx, dy, F); }; }
/* ---- (b) 땅 적 움직임: 4-play.js mobUpdate 끝(보통 근접 적)에서 부름. 처리했으면 true ---- */
function fl2Steer(m, vx, vy, sp, dt, face) { const l = hyp(vx, vy) || 1, k = 1 - Math.exp(-dt * 7); m.svx = (m.svx || 0) + (vx / l * sp - (m.svx || 0)) * k; m.svy = (m.svy || 0) + (vy / l * sp - (m.svy || 0)) * k;
  const ok = move(m, m.svx * dt, m.svy * dt); if (!ok) { m.dvs = -(m.dvs || 1); m.svx *= .3; m.svy *= .3; }
  const v = hyp(m.svx, m.svy); if (face) m.dir = face; else if (v > .25) m.dir = w2dir(m.svx, m.svy); m.an = v > .15 ? 'move' : 'idle'; }
function fl2Ground(m, dt, d, dx, dy, sp, reach) { if (FL2.off || !FL2.ai || m.D.fly || m.D.big || m.runner) return false;
  const P = G.P, ux = dx / (d || 1), uy = dy / (d || 1), face = w2dir(dx, dy); if (!m.dvs) m.dvs = Math.random() < .5 ? -1 : 1;
  if (m.wu > 0) { m.wu -= dt; m.dir = face; m.an = 'idle'; m.svx = m.svy = 0; if (m.wu <= 0) { m.wu = 0; m.an = 'atk'; m.at = 0; m.hitDone = 0; m.bkP = 1; } return true; } /* 멈칫 예고 → 공격 */
  if (m.bkP) { m.bkP = 0; if (Math.random() < .65) m.bk = rnd(.35, .6); } /* 방금 공격이 끝남 */
  if (m.bk > 0) { m.bk -= dt; fl2Steer(m, -ux * .8 - uy * m.dvs * .7, -uy * .8 + ux * m.dvs * .7, sp * .7, dt, face); return true; } /* 물러나기(나를 본 채) */
  if (d <= reach + .1 && m.cd <= 0) { m.wu = .24; m.cd = m.D.atk * rnd(.9, 1.3) * DIFF.cd * (m.cdm || 1); m.svx = m.svy = 0; m.dir = face; m.an = 'idle'; mobAtkStart(m); return true; }
  const ring = reach + .55;
  if (d < ring + 1.4 && m.cd > .35) { if (Math.random() < dt * .35) m.dvs = -m.dvs; const rad = clamp((d - ring) * 1.4, -1, 1); fl2Steer(m, -uy * m.dvs + ux * rad, ux * m.dvs + uy * rad, sp * .55, dt, face); return true; } /* 둘레 돌기 */
  const w = d > reach + .6 ? Math.min(.7, (d - reach) * .22) : 0; fl2Steer(m, ux - uy * m.dvs * w, uy + ux * m.dvs * w, sp, dt); return true; } /* 옆으로 휘어 다가옴 */
/* 멈칫 예고: 몸을 뒤로 젖히고 웅크림 */
{ const f = mobMotion; mobMotion = function (m) { const r = f.apply(this, arguments); if (FL2.off || !(m.wu > 0) || m.dead) return r; const P = G.P, dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy) || 1, [ix, iy] = iso(dx / d, dy / d), k = 1 - m.wu / .24;
  r[0] -= ix * 5 * k; r[1] -= iy * 5 * k + 2 * k; r[2] *= 1 + .1 * k; r[3] *= 1 - .12 * k; r[4] += Math.sin(G.t * 60) * .03 * k; return r; }; }
{ const f = update; update = function (dt) { if (DEBUG && window.__sky && !window.__sky.feel) window.__sky.feel = () => FL2; return f.apply(this, arguments); }; }

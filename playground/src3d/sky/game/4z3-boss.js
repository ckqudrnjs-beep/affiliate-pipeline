// 보스 고유 기술(12/6 4차 평가 '장 보스가 같은 기술 묶음을 나눠 쓴다'): 장마다 그 보스만 쓰는 기술 하나 + 25% 아래 3단계에서 싸움터가 바뀌어요.
// 바닥 위험(HZ): 색 있는 웅덩이가 남아 그 위에 서 있으면 아파요. 경고(warn)가 먼저 보여서 피할 수 있어요.
let HZ = [];
const BSIG = {
  1: { n: '씨앗 폭풍', cd: 8, c: '#fff3b0', p3: '민들레 씨앗이 하늘을 덮어요!' },
  2: { n: '도는 날개', cd: 9, c: '#ffb070', p3: '날개가 둘로 늘었어요!' },
  3: { n: '닻 내려찍기', cd: 8, c: '#7fb8d8', p3: '갑판에 물이 차올라요!' },
  4: { n: '뿌리 줄', cd: 7, c: '#7ac85a', p3: '거꾸로 뿌리가 둘레를 감싸요!' },
  5: { n: '피뢰 기둥', cd: 16, c: '#9fe4ff', p3: '피뢰 기둥이 다시 솟아요! 부수기 전엔 거의 안 맞아요' },
  6: { n: '물기둥', cd: 8, c: '#6ab0c8', p3: '싸움터 가장자리가 무너져요! 가운데로!' },
  7: { n: '첫바람 밀기', cd: 7, c: '#dff6ff', p3: '바람이 더 자주 밀어요!' } };
function hzAdd(x2, y2, r, life, c, d, delay) { G.areas.push({ k: 'warn', x: x2, y: y2, r, t: 0, life: delay || .9 }); G.areas.push({ k: 'delay', t: -(delay || .9), fn: () => { HZ.push({ x: x2, y: y2, r, t: 0, life, c, d, tk: 0 }); const P = G.P; if (hyp(P.x - x2, P.y - y2) < r + (P.r || .3)) hurtPlayer(d * 2, null); G.fx.push({ k: 'ring', x: x2, y: y2, r, t: 0, life: .35, c }); } }); }
function hzTick(dt) { if (!HZ.length) return; if (HZ.wd !== G.Wd) { HZ = []; HZ.wd = G.Wd; return; } const P = G.P;
  for (const h of HZ) { h.t += dt; h.tk -= dt; if (h.tk <= 0 && !P.dead && hyp(P.x - h.x, P.y - h.y) < h.r + (P.r || .3)) { h.tk = .5; hurtPlayer(h.d, null); } } HZ = HZ.filter(h => h.t < h.life); HZ.wd = G.Wd; }
function hzGround() { for (const h of HZ) { const [sx, sy] = iso(h.x, h.y), a = Math.min(1, (h.life - h.t) * 1.5, h.t * 4); x.save(); x.globalAlpha = .38 * a; x.fillStyle = h.c; x.beginPath(); x.ellipse(sx, sy, h.r * 32, h.r * 16, 0, 0, TAU); x.fill();
  x.globalAlpha = .7 * a; x.strokeStyle = h.c; x.lineWidth = 2; x.stroke(); x.restore(); } }
function bossSig(m, dt) { if (!m.D.boss || m.dead || m.st === 'idle' || m.rod) return; const ch = elCh(), S = BSIG[ch]; if (!S) return; const P = G.P, d = hyp(P.x - m.x, P.y - m.y), k = m.hp / m.mhp, p3 = k < .25, dm = funAvg(m) * .45;
  if (p3 && !m.sig3) { m.sig3 = 1; G.cut = { s: S.p3, boss: 1, t: 0, c: S.c }; G.shake = Math.max(G.shake, 10); sfx('slam'); m.sigT = .5; if (ch === 5) bossRods(m, S); if (ch === 6) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; hzAdd(m.hx + Math.cos(a) * 6.2, m.hy + Math.sin(a) * 6.2, 1.5, 999, S.c, dm * .8, 1.6); } }
  if (m.hx == null) { m.hx = m.x; m.hy = m.y; }
  m.sigT = (m.sigT ?? S.cd * .6) - dt * (p3 ? 1.8 : 1); if (m.sigT > 0 || d > 12) return; m.sigT = S.cd * rnd(.85, 1.15); say(`${MOBDEF[m.t].n}: ${S.n}!`, S.c, 1);
  if (ch === 1) { for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, r = i < 2 ? 0 : rnd(.8, 3.2); G.areas.push({ k: 'delay', t: -i * .18, fn: () => hzAdd(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, .9, 2.5, S.c, dm * .6, .8) }); } }
  else if (ch === 2) { const n = p3 ? 2 : 1, a0 = Math.atan2(P.y - m.y, P.x - m.x); for (let j = 0; j < n; j++) for (let i = 1; i <= 6; i++) { const a = a0 + j * Math.PI + .5; G.areas.push({ k: 'delay', t: -i * .08, fn: () => hzAdd(m.x + Math.cos(a) * i * 1.1, m.y + Math.sin(a) * i * 1.1, .8, 1.5, S.c, dm, .9) }); } }
  else if (ch === 3) { hzAdd(P.x, P.y, 2.2, p3 ? 6 : 3.5, S.c, dm * 1.2, 1.3); }
  else if (ch === 4) { const ux = (P.x - m.x) / (d || 1), uy = (P.y - m.y) / (d || 1); for (let i = 1; i <= 9; i++) G.areas.push({ k: 'delay', t: -i * .06, fn: () => hzAdd(m.x + ux * i * 1.1, m.y + uy * i * 1.1, .75, 4, S.c, dm * .7, .9) }); }
  else if (ch === 5) bossRods(m, S);
  else if (ch === 6) { for (let j = 0; j < 3; j++) { const a = Math.random() * TAU, r = j ? rnd(1.5, 3) : 0; hzAdd(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 1.3, 2.5, S.c, dm, 1 + j * .2); } }
  else if (ch === 7) { G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 5, t: 0, life: 1 }); G.areas.push({ k: 'delay', t: -1, fn: () => { const dx = P.x - m.x, dy = P.y - m.y, dd = hyp(dx, dy) || 1; if (dd > 5.2 || P.dead) return; for (let i = 0; i < 12; i++) { const nx = P.x + dx / dd * .35, ny = P.y + dy / dd * .35; if (!canAt(P, nx, ny)) break; P.x = nx; P.y = ny; } hurtPlayer(dm * .8, m); G.shake = Math.max(G.shake, 6); sfx('cone'); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 5, t: 0, life: .4, c: S.c }); } }); } }
// 5장: 피뢰 기둥 셋. 기둥이 서 있는 동안 보스는 피해를 75% 덜 받아요.
function bossRods(m, S) { if (G.mobs.some(o => o.rod && !o.dead && o.rodOf === m)) return; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.random(), x2 = m.x + Math.cos(a) * 3.2, y2 = m.y + Math.sin(a) * 3.2; if (!walk(G.Wd, x2, y2)) continue;
  const o = mkMob(m.D.sum || G.mobs.find(q => !q.D.boss && !q.dead)?.t || m.t, x2, y2, Math.max(1, m.lv - 3), 0); o.rod = 1; o.rodOf = m; o.spd = 0; o.hp = o.mhp = Math.round(m.mhp * .04); o.xpm = .2; o.st = 'chase'; o.gk = .8; G.mobs.push(o); G.fx.push({ k: 'ring', x: x2, y: y2, r: 1, t: 0, life: .5, c: S.c }); }
  say('피뢰 기둥을 부숴야 보스가 맞아요!', S.c, 1); }
const bossShield = m => m.D.boss && G.mobs.some(o => o.rod && !o.dead && o.rodOf === m) ? .25 : 1;
function rodGround() { for (const o of G.mobs) { if (!o.rod || o.dead) continue; const [sx, sy] = iso(o.x, o.y), B = o.rodOf; x.save(); x.strokeStyle = '#9fe4ff'; x.lineWidth = 3; x.globalAlpha = .6 + .3 * Math.sin(G.t * 12); x.beginPath(); x.moveTo(sx, sy - 40); x.lineTo(sx, sy - 90);
  if (B && !B.dead) { const [bx, by] = iso(B.x, B.y); x.lineTo(bx, by - 60); } x.stroke(); x.restore(); } }

// 재미 요소 10가지 (BK 12/6 '일반 공격이 너무 밋밋해 … 맵 특정 포인트에 이벤트 게임 … 재미요소 10가지').
// 싸움: ① 3연타 마무리(직업마다 다름) ② 마무리 일격(피 적은 적 한 번에) ③ 구르고 반격 ④ 연속 처치 ⑤ 싹쓸이 ⑥ 바람 폭주
// 들판: ⑦ 바람 사당(40초 힘) ⑧ 바람통(치면 터짐) ⑨ 놀이판(과녁 깨기·바람 구슬 모으기·원 버티기) ⑩ 금빛 주머니(도망가는 적)
const FUN_SHR = { haste: ['질풍 사당', '공격 속도 +40%', '#9fe4ff', '질풍'], might: ['맹공 사당', '피해 +30%', '#ff9a6a', '맹공'], swift: ['바람길 사당', '이동 속도 +30%', '#b6f0a0', '바람길'], life: ['생명샘 사당', '생명력 다 차고 처치마다 회복', '#ff8ab0', '생명샘'] };
const FUN_EV = { tgt: ['과녁 깨기', '14초 안에 과녁 7개를 다 깨요'], orb: ['바람 구슬 모으기', '15초 안에 구슬 10개를 주워요'], hold: ['원 버티기', '원 안에서 20초 버텨요'] };
const FUN_STK = [5, 10, 20, 30, 50, 100];
// ⑪ 무리 성격(BK 12/6 '3개 정도의 무리를 없애는데 흥미가 떨어져'): 무리가 다시 생길 때마다 새로 뽑아요
const FUN_PK = { boom: ['터지는 무리', '#ff9a4a'], gold: ['보물 나르는 무리', '#ffd166'], giant: ['큰 우두머리 무리', '#ff6a8a'], swift: ['날쌘 무리', '#9fe4ff'] };
function funPack(pk) { pk.tr = null; pk.told = 0; if (pk.boss || pk.tw || pk.ev || pk.nest || !pk.mobs || pk.mobs.length < 2 || Math.random() > .6) return;
  const k = pick(Object.keys(FUN_PK)); pk.tr = k; const M = pk.mobs, m0 = M.find(m => !m.D.big && !m.D.mini) || M[0];
  if (k === 'giant') { m0.gk = 1.45; m0.hp = m0.mhp = Math.round(m0.mhp * 3); m0.dmg = m0.dmg.map(v => v * 1.4); m0.xpm = (m0.xpm || 1) * 3; m0.r *= 1.25; m0.carry = 1; }
  else if (k === 'gold') m0.carry = 1;
  else if (k === 'swift') for (const m of M) { m.spd *= 1.35; m.hp = m.mhp = Math.round(m.mhp * .85); }
  for (const m of M) m.tr = k; }
function funTrKill(m) { const P = G.P;
  if (m.carry) { for (let i = 0; i < 3; i++) G.drops.push({ x: m.x + rnd(-.8, .8), y: m.y + rnd(-.8, .8), gold: Math.round(m.lv * rnd(3, 5) * dT().gold), t: 0 }); G.drops.push({ x: m.x, y: m.y, it: rollDrop(Math.min(99, m.lv + 1), P.find + 80 + dT().find, P.cls), t: 0 }); sfx('coin'); }
  if (m.tr === 'swift' && Math.random() < .5) G.drops.push({ x: m.x, y: m.y, gold: Math.round(m.lv * 2 * dT().gold), t: 0 });
  if (m.tr === 'boom') { const bx = m.x, by = m.y, dm = (m.dmg[0] + m.dmg[1]) / 2 * 1.2; G.areas.push({ k: 'warn', x: bx, y: by, r: 1.6, t: 0, life: .7 });
    G.areas.push({ k: 'delay', t: -.7, fn: () => { G.fx.push({ k: 'ring', x: bx, y: by, r: 1.6, t: 0, life: .35, c: '#ff9a4a' }, { k: 'hit', x: bx, y: by, z: 16, t: 0, life: .3, c: '#ff9a4a', big: 1 }); G.shake = Math.max(G.shake, 5); sfx('slam');
      if (hyp(P.x - bx, P.y - by) < 1.6 + (P.r || .3) && !P.buf.parry) hurtPlayer(dm, null);
      const d2 = Math.max(2, Math.round(weapAvg(P, false) * 1.5 * (1 + P.dmgp / 100))); for (const o of mobsIn(o => hyp(o.x - bx, o.y - by) < 1.6 + o.r)) hitMob(o, d2, false, { kb: 4, fx: bx, fy: by, col: '#ff9a4a' }); } }); } }
let FUN = null, FUNB = 0; // FUNB: 지금 기본 공격을 처리하는 중
function funOn() { return !!(G && G.Wd && !twOn()); }
function funLv() { const P = G.P, s = G.Wd.islands[funIsl(P.x, P.y)]; return Math.max(1, Math.min(99, s && s.lv ? (Array.isArray(s.lv) ? s.lv[0] : s.lv) : P.lv)); }
function funIsl(x, y) { const Wd = G.Wd; let bk = Wd.fi[0], bd = 1e9; for (const k of Wd.fi) { const s = Wd.islands[k], d = hyp(s.cx - x, s.cy - y); if (d < bd) { bd = d; bk = k; } } return bk; }
function funSpot(cx, cy, r0, r1, far) { const Wd = G.Wd; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = rnd(r0, r1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    if (walk(Wd, x, y) && walk(Wd, x + .5, y) && walk(Wd, x - .5, y) && walk(Wd, x, y + .5) && walk(Wd, x, y - .5) && !(far || []).some(o => hyp(o.x - x, o.y - y) < 2.2)) return { x, y }; } return null; }
// 섬마다 사당·바람통·놀이판을 놓는다(장이 바뀌면 새로)
function funSetup() { const Wd = G.Wd, O = []; FUN = { wd: Wd, o: O, st: { n: 0, t: -9 }, rn: G.t + rnd(60, 100), ev: null, fire: [] };
  if (!funOn() || !Wd.fi || !Wd.fi.length) return; const fi = Wd.fi.slice(), sk = Object.keys(FUN_SHR), ek = Object.keys(FUN_EV);
  fi.forEach((k, i) => { const s = Wd.islands[k];
    for (let j = 0; j < 2 && O.filter(o => o.k === 'barrel').length < 10; j++) { const p = funSpot(s.cx, s.cy, s.r * .25, s.r * .7, O); if (p) O.push({ k: 'barrel', ...p, cd: 0 }); }
    if (i % 2 === 1 || fi.length === 1) { const p = funSpot(s.cx, s.cy, s.r * .2, s.r * .55, O); if (p) O.push({ k: 'shrine', ...p, b: sk[(i + Wd.ch) % sk.length], cd: 0 }); }
    if (i % 2 === 0 && O.filter(o => o.k === 'ev').length < 3) { const p = funSpot(s.cx, s.cy, 0, s.r * .35, O); if (p) O.push({ k: 'ev', ...p, ty: ek[(O.filter(o => o.k === 'ev').length + Wd.ch) % ek.length], cd: 0 }); } });
  { const T = Wd.islands[Wd.town]; let bk = fi[0], bd = -1; for (const k of fi) { const s = Wd.islands[k], d = hyp(s.cx - T.cx, s.cy - T.cy); if (d > bd) { bd = d; bk = k; } } const s = Wd.islands[bk]; let p = null; for (let i = 0; i < 12; i++) { p = funSpot(s.cx, s.cy, s.r * .3, s.r * .7, O); if (p && !(G.packs || []).some(pk => hyp(pk.x - p.x, pk.y - p.y) < 3.2)) break; } if (p) O.push({ k: 'dg', ...p, isl: bk, lv: 0, cd: 0 }); }
  if (Wd.ch >= 1 && Wd.ch <= 7) { const p = lmSpot(Wd, O); if (p) O.push({ k: 'lm', ...p, cd: 0 }); } }
// 칼질·화살이 바람통·과녁에 닿았는지
function funObjHit(x2, y2, r) { if (!FUN || FUN.wd !== G.Wd) return false; let hit = false;
  for (const o of FUN.o) { if (o.cd > 0 || o.k !== 'barrel' && o.k !== 'tgt' || o.gone) continue; if (hyp(o.x - x2, o.y - y2) > r + .45) continue; hit = true; if (o.k === 'barrel') funBoom(o); else funTgt(o); } return hit; }
function funBoom(o) { const P = G.P, d = Math.max(4, Math.round(weapAvg(P, false) * 3.2 * (1 + P.dmgp / 100))); o.cd = 90; G.shake = Math.max(G.shake, 9); G.hitstop = Math.max(G.hitstop, .08); sfx('slam');
  G.fx.push({ k: 'ring', x: o.x, y: o.y, r: 2.3, t: 0, life: .45, c: '#ffb04a' }, { k: 'ring', x: o.x, y: o.y, r: 1.2, t: 0, life: .3, c: '#fff1c8' }, { k: 'hit', x: o.x, y: o.y, z: 20, t: 0, life: .35, c: '#ffb04a', big: 1 });
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, sp = rnd(2, 7); G.parts.push({ k: i % 2 ? 'chip' : 'spark', x: o.x, y: o.y, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(80, 300), t: 0, life: rnd(.4, .8), c: i % 2 ? '#8a5a30' : '#ffc04a', s: rnd(2.5, 5), rot: Math.random() * TAU }); }
  G.txt.push({ x: o.x, y: o.y, z: 1.6, t: 0, s: '쾅!', c: '#ffb04a', big: 1, pop: 1 });
  for (const m of mobsIn(m => hyp(m.x - o.x, m.y - o.y) < 2.3 + m.r)) hitMob(m, m.D.big ? Math.round(d * .5) : d, false, { kb: 6, fx: o.x, fy: o.y, col: '#ffb04a' }); }
function funTgt(o) { o.gone = 1; sfx('block'); G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .8, t: 0, life: .3, c: '#ffd166' }); G.txt.push({ x: o.x, y: o.y, z: 1.2, t: 0, s: '딱!', c: '#ffd166', pop: 1 });
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = rnd(2, 5); G.parts.push({ k: 'chip', x: o.x, y: o.y, z: 18, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(80, 220), t: 0, life: rnd(.4, .7), c: i % 2 ? '#e84a3a' : '#fff1c8', s: rnd(2.5, 4), rot: Math.random() * TAU }); }
  const R = FUN.ev; if (R && R.ty === 'tgt') R.n++; }
// ① 3연타 마무리: 직업마다 다른 큰 한 방
function funFinish(P, ax, ay, m, mult) { const C = CLASSES[P.cls], c = CLSC[P.cls] || '#fff'; G.txt.push({ x: P.x, y: P.y, z: 2.4, t: 0, s: '3연타!', c, small: 1 });
  G.shake = Math.max(G.shake, 4.5); G.hitstop = Math.max(G.hitstop, .06);
  if (P.cls === 'warden') { // 창: 길게 꿰뚫는 찌르기
    G.fx.push({ k: 'thrust2', x: P.x, y: P.y, dx: ax, dy: ay, len: 3, t: 0, life: .24, c: '#fff1c8' }, { k: 'ring', x: P.x + ax * 2.8, y: P.y + ay * 2.8, r: .8, t: 0, life: .3, c }); sfx('slam');
    for (const o of mobsIn(o => { const rx = o.x - P.x, ry = o.y - P.y, f = rx * ax + ry * ay, s2 = Math.abs(rx * ay - ry * ax); return f > -.2 && f < 3 + o.r && s2 < .6 + o.r; })) { const [d, cr] = rollDmg(P, o, 1.5 * mult); hitMob(o, d, cr, { kb: 4, stun: .3 }); funExec(o); }
    funObjHit(P.x + ax * 1.5, P.y + ay * 1.5, 1.4); }
  else if (P.cls === 'drifter') { // 쌍칼: 둘레 회오리 베기
    G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1.9, t: 0, life: .3, c: '#ffe6e6' }, { k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.9, t: 0, life: .22, s: 0, c }, { k: 'slash', x: P.x, y: P.y, dx: -ax, dy: -ay, len: 1.9, t: -.05, life: .22, s: 1, c }); sfx('dodge');
    for (const o of mobsIn(o => hyp(o.x - P.x, o.y - P.y) < 1.9 + o.r)) { const [d, cr] = rollDmg(P, o, 1.05 * mult); hitMob(o, d, cr, { kb: 2.5 }); funExec(o); } funObjHit(P.x, P.y, 1.9); }
  else if (P.cls === 'ringer') { // 망치: 땅울림, 둘레 적 잠깐 멈춤
    const cx = m && !m.dead ? m.x : P.x + ax * 1.2, cy = m && !m.dead ? m.y : P.y + ay * 1.2; G.fx.push({ k: 'bellw', x: cx, y: cy, r: 2.1, t: 0, life: .4, c: '#e8d0ff' }, { k: 'dustring', x: cx, y: cy, r: 2, t: 0, life: .45 }); G.shake = Math.max(G.shake, 6.5); sfx('slam');
    for (const o of mobsIn(o => hyp(o.x - cx, o.y - cy) < 2.1 + o.r)) { const [d, cr] = rollDmg(P, o, (o === m ? 1.5 : .85) * mult); hitMob(o, d, cr, { kb: 3, stun: .55, fx: cx, fy: cy }); funExec(o); } funObjHit(cx, cy, 2); }
  else if (P.cls === 'trapper') { // 활: 세 갈래 화살
    muzzleFx(P, ax, ay); sfx('shoot'); for (const a of [-.24, 0, .24]) { const ca = Math.cos(a), sa = Math.sin(a), vx = ax * ca - ay * sa, vy = ax * sa + ay * ca; G.proj.push({ k: 'arrow', x: P.x + vx * .4, y: P.y + vy * .4, vx: vx * 16, vy: vy * 16, life: .6, mult: .9 * mult, hit: new Set(), basic: 1, kb: 1.5, fin: 1 }); } }
  else { // 바람술사: 꿰뚫는 큰 돌풍
    muzzleFx(P, ax, ay); sfx('shoot'); G.proj.push({ k: 'wind', x: P.x + ax * .4, y: P.y + ay * .4, vx: ax * 11, vy: ay * 11, life: 1, mult: 1.45 * mult, hit: new Set(), basic: 1, pierce: 1, kb: 4, big: 1, fin: 1 }); }
  return !!C; }
// ② 마무리 일격: 기본 공격에 맞은 적의 생명력이 12% 아래면 바로 쓰러뜨림(보스·둥지지기 빼고)
function funExec(m) { if (!m || m.dead || m.hp <= 0 || m.D.big || m.D.mini || m.runner || m.hp > m.mhp * .12) return; const P = G.P;
  G.txt.push({ x: m.x, y: m.y, z: 1.8, t: 0, s: '마무리!', c: '#ff6a5a', big: 1, pop: 1 }); G.hitstop = Math.max(G.hitstop, .1); G.flash = Math.max(G.flash, .08);
  G.fx.push({ k: 'slash', x: m.x - .6, y: m.y - .6, dx: .7, dy: .7, len: 1.4, t: 0, life: .25, s: 0, c: '#ff6a5a' }); hitMob(m, m.hp, true, { kb: 3 }); if (P.fb && P.fb.k === 'life') P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); }
// 기본 공격 한 번(4-play resolveBasic에서 부름): 몇 번째 타인지 세고, 셋째는 마무리
function funBasic(P, near) { const now = G.t; if (now - (P.lastAtk || -9) > 1.2 || !near) P.combo = 0; P.lastAtk = now; if (near) P.combo = (P.combo || 0) + 1; /* 12/8 BK '허공에 쳐도 3연타': 닿을 적이 없으면 세지 않음 */
  let mult = 1; if (P.ctrT > now) { P.ctrT = 0; mult = 1.8; G.txt.push({ x: P.x, y: P.y, z: 2.6, t: 0, s: '반격!', c: '#9fe4ff', big: 1, pop: 1 }); G.flash = Math.max(G.flash, .06); }
  return { fin: P.combo > 0 && P.combo % 3 === 0, mult }; }
// ③ 구르고 반격: 구른 뒤 0.8초 안 첫 공격은 1.8배
function funDodge(P) { P.ctrT = G.t + .8; }
// ④ 연속 처치 ⑤ 싹쓸이 ⑩ 금빛 주머니 보상
function funKill(m, fell) { if (!FUN || FUN.wd !== G.Wd) return; const P = G.P, S = FUN.st;
  if (G.t - S.t < 2.5) S.n++; else S.n = 1; S.t = G.t; if (S.n > (P.flags.stkBest || 0)) P.flags.stkBest = S.n;
  if (FUN_STK.includes(S.n)) { const g = Math.round(m.lv * S.n * .6 * dT().gold); G.drops.push({ x: m.x, y: m.y, gold: g, t: 0 }); annPush(`${S.n}연속 처치!`, '#ffd166', 'stk', 9); /* r17: 띠 줄(4zq-loot2.js) */ sfx('coin');
    if (S.n >= 10 && !(P.fever > G.t)) { P.fever = G.t + 8; calc(P); say('바람 폭주! 8초 동안 공격이 빨라지고 세져요', '#ffd166', 1); } }
  if (P.fb && P.fb.k === 'life') P.hp = Math.min(P.mhp, P.hp + P.mhp * .03);
  if (m.tr || m.carry) funTrKill(m);
  if (!fell) { funEliteKill(m); runeDrop(m); }
  const pk = m.pk; if (pk && !pk.tw && !pk.ev && pk.mobs.length >= 3) { if (!pk.k0) pk.k0 = G.t;
    if (pk.mobs.every(o => o.dead) && G.t - pk.k0 < 10 && !pk.swept) { pk.swept = 1; G.drops.push({ x: m.x, y: m.y, gold: Math.round(m.lv * 6 * dT().gold), t: 0 }); G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '싹쓸이!', c: '#b6f0a0', big: 1, pop: 1 }); sfx('lvl'); } }
  if (m.runner && !fell) { const lv = m.lv; sfx('coin'); G.flash = Math.max(G.flash, .15); G.cut = { s: '금빛 주머니를 잡았어요!', c: '#ffd166', t: 0 };
    for (let i = 0; i < 7; i++) G.drops.push({ x: m.x + rnd(-1, 1), y: m.y + rnd(-1, 1), gold: Math.round(lv * rnd(3, 6) * dT().gold), t: 0 });
    G.drops.push({ x: m.x, y: m.y, it: rollDrop(Math.min(99, lv + 2), P.find + 150 + dT().find, P.cls), t: 0 }); } }
// ⑥ 바람 폭주 · ⑦ 사당 힘 → calc
function funMods(P, m) { if (!G || !G.P || P !== G.P) return; const add = (k, v) => { m[k] = (m[k] || 0) + v; };
  if (P.fever > G.t) { add('aspd', 30); add('dmgp', 15); }
  const B = P.fb; if (B && B.t > G.t) { if (B.k === 'haste') add('aspd', 40); else if (B.k === 'might') add('dmgp', 30); else if (B.k === 'swift') add('move', 30); } }
function funShrine(o) { const P = G.P, S = FUN_SHR[o.b]; o.cd = 180; P.fb = { k: o.b, t: G.t + 40 }; if (o.b === 'life') P.hp = P.mhp; calc(P); sfx('ench');
  G.fx.push({ k: 'ring', x: o.x, y: o.y, r: 1.6, t: 0, life: .6, c: S[2] }, { k: 'lvl', x: P.x, y: P.y, t: 0, life: 1 }); say(`${S[0]} · 40초 · ${S[1]}`, S[2]); }
// ⑨ 놀이판
function funEvStart(o) { const P = G.P, lv = funLv(), R = FUN.ev = { o, ty: o.ty, t: 0, n: 0, lv, out: 0, w: 0 }, nm = FUN_EV[o.ty];
  if (o.ty === 'tgt') { R.need = 7; R.dur = 14; for (let i = 0; i < 7; i++) { const p = funSpot(o.x, o.y, 1.6, 3.6, FUN.o.filter(q => q.k === 'tgt')); if (p) FUN.o.push({ k: 'tgt', ...p, cd: 0, ev: 1 }); else R.need--; } }
  else if (o.ty === 'orb') { R.need = 10; R.dur = 15; for (let i = 0; i < 10; i++) { const p = funSpot(o.x, o.y, 1.2, 5, FUN.o.filter(q => q.k === 'orb')); if (p) FUN.o.push({ k: 'orb', ...p, cd: 0, ev: 1 }); else R.need--; } }
  else { R.need = 20; R.dur = 40; R.wt = 1; }
  G.cut = { s: `놀이판 · ${nm[0]}`, c: '#ffd166', t: 0 }; say(nm[1], '#ffd166'); sfx('lvl'); }
function funEvEnd(ok) { const R = FUN.ev, o = R.o, P = G.P; FUN.ev = null; FUN.o = FUN.o.filter(q => !q.ev); o.cd = ok ? 120 : 45;
  if (ok) { const lv = R.lv; G.cut = { s: '놀이판 성공!', c: '#b6f0a0', t: 0 }; sfx('lvl'); G.flash = Math.max(G.flash, .12); P.flags.evWin = (P.flags.evWin || 0) + 1;
    for (let i = 0; i < 4; i++) G.drops.push({ x: o.x + rnd(-1, 1), y: o.y + rnd(-1, 1), gold: Math.round(lv * rnd(3, 5) * dT().gold), t: 0 });
    G.drops.push({ x: o.x, y: o.y, it: rollDrop(Math.min(99, lv + 1), P.find + 100 + dT().find, P.cls), t: 0 }); if (Math.random() < .5) G.drops.push({ x: o.x + .5, y: o.y, it: goods(pick(['pot', 'wpot', 'hone', 'glue'])), t: 0 });
    gainXp(Math.round(xpNeed(P.lv) * .04)); }
  else { G.cut = { s: '아깝다! 놀이판은 조금 뒤 다시', c: '#ff9a8a', t: 0 }; } }
function funEvTick(dt) { const R = FUN.ev, P = G.P, o = R.o; if (P.dead) return funEvEnd(false);
  if (R.ty === 'hold') { const inR = hyp(P.x - o.x, P.y - o.y) < 3.2; if (inR) R.n += dt; R.t += dt; R.out = inR ? 0 : R.out + dt;
    if ((R.wt -= dt) <= 0 && R.n < R.need) { R.wt = 5; R.w++; const kinds = funKinds(); const a = Math.random() * TAU, px = o.x + Math.cos(a) * 3, py = o.y + Math.sin(a) * 3, sx = walk(G.Wd, px, py) ? px : o.x, sy = walk(G.Wd, px, py) ? py : o.y;
      const pk = { isl: funIsl(o.x, o.y), x: sx, y: sy, lv: [R.lv, R.lv + 1], kinds, n: 2 + R.w, ev: 1, chd: 1 }; G.packs.push(pk); spawnPack(pk); for (const m of pk.mobs) { m.st = 'chase'; m.hx = o.x; m.hy = o.y; } }
    if (R.n >= R.need) { for (const pk of G.packs) if (pk.ev) for (const m of pk.mobs) if (!m.dead) { m.st = 'idle'; m.fear = 2; } G.packs = G.packs.filter(pk => !pk.ev || pk.mobs.some(m => !m.dead)); return funEvEnd(true); }
    if (R.out > 6 || R.t > R.dur) return funEvEnd(false); return; }
  R.t += dt;
  if (R.ty === 'orb') for (const q of FUN.o) if (q.k === 'orb' && !q.gone && hyp(q.x - P.x, q.y - P.y) < .8) { q.gone = 1; R.n++; sfx('pick'); G.fx.push({ k: 'ring', x: q.x, y: q.y, r: .7, t: 0, life: .3, c: '#9fe4ff' }); }
  if (R.n >= R.need) return funEvEnd(true); if (R.t > R.dur) return funEvEnd(false); }
function funKinds() { const ks = [...new Set(G.mobs.filter(m => !m.dead && !m.D.big && !m.D.mini && !m.runner && !m.D.summon).map(m => m.t))]; return ks.length ? ks.slice(0, 2) : ['fluff']; }
// ⑩ 금빛 주머니: 가끔 들판에 나타나 도망가요(12초 안에 잡으면 금화 비)
function funRunner() { const P = G.P, Wd = G.Wd, T = Wd.islands[Wd.town]; if (T && hyp(P.x - T.cx, P.y - T.cy) < T.r + 1) return false; const ks = funKinds(); if (!ks.length) return false;
  const p = funSpot(P.x, P.y, 2.5, 4, []); if (!p) return false; const lv = funLv(), m = mkMob(ks[0], p.x, p.y, lv, 0);
  m.hp = m.mhp = Math.round(m.mhp * 2.2); m.runner = 1; m.fear = 99; m.st = 'chase'; m.spd *= 1.2; m.dmg = [0, 0]; m.xpm = 2; m.rt = G.t + 12; G.mobs.push(m);
  G.cut = { s: '금빛 주머니가 나타났어요!', c: '#ffd166', t: 0 }; say('금빛 주머니가 도망가요! 12초 안에 잡으면 금화가 쏟아져요', '#ffd166'); sfx('coin'); return true; }
// 매 프레임
function funTick(dt) { if (!G || !G.Wd) return; if (!G.P.flags.sk20) skMigrate(G.P); auraTick(dt); tbTick(dt); dgAudio(dt); ambTick(); elTell(); if (!FUN || FUN.wd !== G.Wd) funSetup(); funFireTick(dt); for (const m of G.mobs) if (m.D.big) { funBoss(m, dt); bossSig(m, dt); } hzTick(dt); for (const o of G.mobs) if (o.rod && !o.dead && o.rodOf && o.rodOf.dead) killMob(o); if (!funOn()) return; const P = G.P;
  if (P.fever && P.fever <= G.t) { P.fever = 0; calc(P); } if (P.fb && P.fb.t <= G.t) { P.fb = null; calc(P); }
  if (P.fever > G.t && Math.random() < .5) { const a = Math.random() * TAU; G.parts.push({ k: 'spark', x: P.x + Math.cos(a) * .4, y: P.y + Math.sin(a) * .4, z: rnd(5, 40), vx: 0, vy: 0, vz: rnd(60, 140), t: 0, life: .5, c: pick(['#ffd166', '#fff1c8']), s: 2.4 }); }
  for (const o of FUN.o) { if (o.cd > 0) { o.cd -= dt; continue; } if (P.dead) continue; const d = hyp(o.x - P.x, o.y - P.y);
    if (o.k === 'dg') { if (!o.lv) o.lv = dgLv(o); dgTick(o, d, dt); continue; } if (o.k === 'lm') continue;
    if (o.k === 'shrine' && d < .9) funShrine(o); else if (o.k === 'ev' && !FUN.ev && d < .9) funEvStart(o); else if (o.k === 'ev' && !FUN.ev && d < 6 && !o.told) { o.told = 1; say(`근처에 놀이판(★)이 있어요. 올라서면 「${FUN_EV[o.ty][0]}」 시작`, '#ffd166', 1); } }
  if (FUN.ev) funEvTick(dt);
  for (const pk of G.packs) if (pk.tr && !pk.told && pk.mobs && pk.mobs.some(m => !m.dead && m.st !== 'idle')) { pk.told = 1; const m = pk.mobs.find(o => !o.dead) || pk.mobs[0], T = FUN_PK[pk.tr]; G.txt.push({ x: m.x, y: m.y, z: 2.8, t: 0, s: T[0] + '!', c: T[1], pop: 1 }); }
  for (const m of G.mobs) if (m.runner && !m.dead) { m.hx = m.x; m.hy = m.y; m.fear = 99; if (m.st === 'idle') m.st = 'chase'; if (Math.random() < .35) G.parts.push({ k: 'spark', x: m.x, y: m.y, z: rnd(5, 25), vx: 0, vy: 0, vz: 90, t: 0, life: .45, c: '#ffd166', s: 2.4 });
    if (G.t > m.rt) { m.dead = 1; m.an = 'die'; m.at = 0; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .35, c: '#ffd166' }); say('금빛 주머니가 구름 속으로 숨었어요', '#ffcf9a', 1); } }
  if (G.t > FUN.rn) { const busy = G.mobs.some(m => !m.dead && m.D.big && m.st !== 'idle') || FUN.ev || G.mobs.some(m => m.runner && !m.dead); FUN.rn = G.t + (busy ? 20 : rnd(110, 170)); if (!busy && !funRunner()) FUN.rn = G.t + 15; } }
// 그리기: 땅 위 무늬(사당·놀이판 자리·원 버티기 원)
function funGround() { if (!FUN || FUN.wd !== G.Wd) return; for (const f of FUN.fire) { const [sx, sy] = iso(f.x, f.y), a = Math.min(1, (f.life - f.t) * 2); x.save(); x.globalAlpha = .45 * a; x.fillStyle = '#ff7a3a'; x.beginPath(); x.ellipse(sx, sy, 1.1 * TW / 2 * 1.41, 1.1 * TH / 2 * 1.41, 0, 0, TAU); x.fill(); x.restore(); } if (!funOn()) return;
  for (const o of FUN.o) { const [sx, sy] = iso(o.x, o.y);
    if (o.k === 'ev') { const on = o.cd <= 0, R = FUN.ev && FUN.ev.o === o; x.save(); x.globalAlpha = on || R ? .9 : .35; x.strokeStyle = '#ffd166'; x.lineWidth = 2.5; x.setLineDash([7, 5]); x.lineDashOffset = -G.t * 20; x.beginPath(); x.ellipse(sx, sy, 30, 15, 0, 0, TAU); x.stroke(); x.setLineDash([]);
      if (R && FUN.ev.ty === 'hold') { x.strokeStyle = 'rgba(255,209,102,.8)'; x.lineWidth = 3; x.beginPath(); x.ellipse(sx, sy, 3.2 * TW / 2 * 1.41, 3.2 * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,209,102,.08)'; x.fill(); } x.restore(); }
    else if (o.k === 'shrine' && o.cd <= 0) { const c = FUN_SHR[o.b][2]; x.save(); x.globalAlpha = .5 + Math.sin(G.t * 3) * .15; x.fillStyle = c; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.fill(); x.restore(); } }
  for (const m of G.mobs) if (m.tr && !m.dead && !m.runner) { const [sx, sy] = iso(m.x, m.y), c = FUN_PK[m.tr][1], r = m.carry ? 26 : 16; x.save(); x.globalAlpha = m.carry ? .6 : .35; x.strokeStyle = c; x.lineWidth = m.carry ? 3 : 2; x.beginPath(); x.ellipse(sx, sy, r * (m.gk || 1), r * .5 * (m.gk || 1), 0, 0, TAU); x.stroke(); x.restore(); }
  for (const m of G.mobs) if (m.runner && !m.dead) { const [sx, sy] = iso(m.x, m.y); x.save(); x.globalAlpha = .55; x.fillStyle = '#ffd166'; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.fill(); x.restore(); } }
function funSort(L, vis) { if (!FUN || FUN.wd !== G.Wd || !funOn()) return; for (const o of FUN.o) if (vis(o.x, o.y) && !o.gone && (o.cd <= 0 || o.k === 'ev' || o.k === 'shrine' || o.k === 'dg' || o.k === 'lm')) L.push([o.x + o.y, 8, o]); }
function funDraw(o) { const [sx, sy] = iso(o.x, o.y), t = G.t; if (o.k === 'dg') return dgDraw(o, sx, sy, t); if (o.k === 'lm') return lmDraw(o, sx, sy, t);
  if (o.k === 'barrel') { shadow(sx, sy, 12); x.fillStyle = '#8a5a30'; x.strokeStyle = '#3a2410'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy - 4, 11, 5, 0, 0, Math.PI); x.lineTo(sx - 11, sy - 24); x.ellipse(sx, sy - 24, 11, 5, 0, Math.PI, 0, true); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#a8743c'; x.beginPath(); x.ellipse(sx, sy - 24, 11, 5, 0, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = '#ffc04a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(sx - 11, sy - 14); x.quadraticCurveTo(sx, sy - 9, sx + 11, sy - 14); x.stroke();
    x.fillStyle = '#ffc04a'; x.font = '900 12px system-ui'; x.textAlign = 'center'; x.fillText('✦', sx, sy - 13 + Math.sin(t * 4) * 1); }
  else if (o.k === 'tgt') { shadow(sx, sy, 10); x.strokeStyle = '#5a3a20'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 16); x.stroke(); for (const [r, c] of [[12, '#fff1c8'], [8, '#e84a3a'], [4, '#fff1c8']]) { x.fillStyle = c; x.beginPath(); x.ellipse(sx, sy - 26, r, r, 0, 0, TAU); x.fill(); } x.strokeStyle = '#5a3a20'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(sx, sy - 26, 12, 12, 0, 0, TAU); x.stroke(); }
  else if (o.k === 'orb') { const z = 14 + Math.sin(t * 4 + o.x) * 4; shadow(sx, sy, 8); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(sx, sy - z, 0, sx, sy - z, 14); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#9fe4ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(sx - 16, sy - z - 16, 32, 32); x.restore(); }
  else if (o.k === 'shrine') { const S = FUN_SHR[o.b], on = o.cd <= 0; shadow(sx, sy, 14); x.globalAlpha = on ? 1 : .45; x.fillStyle = '#d8d2c4'; x.strokeStyle = '#5a5248'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 8, sy - 2); x.lineTo(sx - 6, sy - 34); x.lineTo(sx + 6, sy - 34); x.lineTo(sx + 8, sy - 2); x.closePath(); x.fill(); x.stroke();
    if (on) { const z = sy - 46 + Math.sin(t * 3) * 3; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(sx, z, 0, sx, z, 16); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, S[2]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(sx - 18, z - 18, 36, 36); x.restore(); } x.globalAlpha = 1; }
  else if (o.k === 'ev') { const on = o.cd <= 0 && !FUN.ev; x.globalAlpha = on ? 1 : .5; x.font = '900 22px system-ui'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(60,40,0,.8)'; const z = sy - 26 + Math.sin(t * 3) * 3; x.strokeText('★', sx, z); x.fillStyle = '#ffd166'; x.fillText('★', sx, z);
    if (on && !ztFight() && !G.drops.some(d => Math.hypot(d.x - o.x, d.y - o.y) < 4)) /* r22: 싸움 중엔 '원 버티기' 글씨가 적·숫자 밑에 깔려 잘려 보임 → ★만 · r26 스토어 04 '전리품 이름표 뒤에 잘린 H': 가까이 전리품이 떨어져 있으면 ★만, 주인공 몸과 겹쳐도 안 그림 */ { x.font = '800 11px system-ui'; const q = lblPut(sx, z - 18, x.measureText(FUN_EV[o.ty][0]).width / 2 + 2, 13, 1); if (q) { x.strokeText(FUN_EV[o.ty][0], q[0], q[1]); x.fillStyle = '#fff'; x.fillText(FUN_EV[o.ty][0], q[0], q[1]); } } x.globalAlpha = 1; } }
// 화면 위 글: 연속 처치 · 놀이판 남은 시간 · 사당 힘
function funHud(cw, ch) { if (!FUN || !funOn() || G.ci || G.cut && G.cut.t > .02) return; /* r17: 큰 띠가 떠 있는 동안은 쉼(한 번에 하나) */ const P = G.P, S = FUN.st, lines = [];
  if (S.n >= 3 && G.t - S.t < 2.5 && !annBusy()) lines.push([`${S.n}연속`, '#ffd166', 1 - (G.t - S.t) / 2.5]);
  const R = FUN.ev; if (R) lines.push([R.ty === 'hold' ? (hyp(P.x - R.o.x, P.y - R.o.y) >= 3.2 ? `${FUN_EV.hold[0]} ${Math.floor(R.n)}/${R.need}초 · 원 안으로!` : `${FUN_EV.hold[0]} ${Math.floor(R.n)}/${R.need}초`) : `${FUN_EV[R.ty][0]} ${R.n}/${R.need} · ${Math.max(0, Math.ceil(R.dur - R.t))}초`, '#ffd166', R.ty === 'hold' ? R.n / R.need : 1 - R.t / R.dur]);
  if (P.fever > G.t) lines.push(['바람 폭주', '#ffb04a', (P.fever - G.t) / 8]);
  if (P.fb && P.fb.t > G.t) lines.push([FUN_SHR[P.fb.k][3], FUN_SHR[P.fb.k][2], (P.fb.t - G.t) / 40]);
  if (!lines.length) return; x.save(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); const K = hudK(cw, ch); let y = Math.round(Math.max(86 * K, TOUCH.on ? ch * .2 : 0, (G.hudBandY || 0) + 14 * K)); /* 위 가운데 띠(보스·적 깃발·알림) 아래로 · r23a PC는 띠 바로 밑(가운데 큰 피해 숫자 자리에서 비킴) */ x.textAlign = 'center';
  for (const [s, c, k] of lines) { x.font = `900 ${15 * K}px system-ui`; const w = x.measureText(s).width + 26 * K, h = 24 * K; let X = cw / 2; for (const dx of [0, -1, 1, -2, 2]) { const X2 = cw / 2 + dx * (w * .5 + 110 * K); if (zvFree(X2 - w / 2, y - 15 * K, w, h)) { X = X2; break; } } /* r23a: 큰 피해 숫자를 덮지 않게 옆으로 */
    rpgPlate(X - w / 2, y - 15 * K, w, h, 8 * K, 0); x.fillStyle = c; x.fillText(s, X, y + 2 * K); x.fillStyle = c; x.globalAlpha = .8; x.fillRect(X - w / 2 + 8 * K, y + 5 * K, (w - 16 * K) * Math.max(0, Math.min(1, k)), 2.5 * K); x.globalAlpha = 1; y += 28 * K; }
  x.restore(); }

/* ---------- 2단계(12/6 '8점까지'): 적마다 특수 동작 · 정예 2종 · 보스 단계 ---------- */
const FUN_SP = ['lunge', 'spin', 'howl', null];
function funSpOf(m) { const h = [...m.t].reduce((a, c) => a + c.charCodeAt(0), 0) % FUN_SP.length; return FUN_SP[h] || (m.elite ? 'lunge' : null); }
const funAvg = m => (m.dmg[0] + m.dmg[1]) / 2;
function funMobAI(m, dt, d, dx, dy) { if (m.runner || m.D.big || m.D.summon) return false; const P = G.P;
  if (m.hw && G.t > m.hw) { m.spd = m.spd0; m.hw = 0; }
  const sp = m.sp !== undefined ? m.sp : (m.sp = funSpOf(m)); if (!sp || sp === 'howl') return false;
  if (m.jmp) { const J = m.jmp; J.t += dt; if (J.t < 0) { m.an = 'idle'; m.dir = w2dir(J.x1 - m.x, J.y1 - m.y); return true; }
    const k = Math.min(1, J.t / .3); m.x = J.x0 + (J.x1 - J.x0) * k; m.y = J.y0 + (J.y1 - J.y0) * k; m.an = 'atk'; m.at = .1; m.hitDone = 1;
    if (k >= 1) { m.jmp = null; m.an = 'idle'; m.at = 0; m.spcd = rnd(5, 8); G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: 1, t: 0, life: .4 }); G.shake = Math.max(G.shake, 3); if (hyp(P.x - m.x, P.y - m.y) < .9 + (P.r || .3)) hurtPlayer(funAvg(m) * 1.3, m); } return true; }
  if (m.spin > 0) { m.spin -= dt; m.an = 'idle'; if (m.spin <= 0) { m.spcd = rnd(6, 9); m.an = 'atk'; m.at = 0; m.hitDone = 1; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.7, t: 0, life: .35, c: '#ff6a4a' }, { k: 'dustring', x: m.x, y: m.y, r: 1.6, t: 0, life: .4 }); if (hyp(P.x - m.x, P.y - m.y) < 1.7 + (P.r || .3)) hurtPlayer(funAvg(m) * 1.2, m); } return true; }
  m.spcd = (m.spcd === undefined ? rnd(2, 5) : m.spcd) - dt; if (m.spcd > 0 || m.st !== 'chase' || P.dead || m.stun > 0 || m.lv < 4) return false;
  if (sp === 'lunge' && d > 2 && d < 4.2) { const x1 = P.x, y1 = P.y; if (!walk(G.Wd, x1, y1)) return false; G.areas.push({ k: 'warn', x: x1, y: y1, r: .9, t: 0, life: .55 }); m.jmp = { t: -.55, x0: m.x, y0: m.y, x1, y1 }; return true; }
  if (sp === 'spin' && d < 1.6) { m.spin = .6; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.7, t: 0, life: .6 }); return true; }
  return false; }
// 부르짖음: 처음 맞으면 둘레 친구들이 4초 동안 빨라짐
function funHowl(m) { if (m.howled || m.D.big || m.runner) return; const sp = m.sp !== undefined ? m.sp : (m.sp = funSpOf(m)); if (sp !== 'howl') return; m.howled = 1;
  G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: '부르짖음!', c: '#ff8f7a', small: 1 }); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 4, t: 0, life: .5, c: '#ff8f7a' });
  for (const o of mobsIn(o => o !== m && !o.D.big && hyp(o.x - m.x, o.y - m.y) < 5)) { if (!o.hw) o.spd0 = o.spd; o.spd = o.spd0 * 1.35; o.hw = G.t + 4; if (o.st === 'idle') { o.st = 'chase'; } } }
// 정예 2종: 쪼개지는(둘로), 불씨 두른(불 자리)
function funEliteKill(m) { if (!m.elite || !m.E) return; const n = m.E[0];
  if (n === '쪼개지는' && !m.small) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * .6, y2 = m.y + Math.sin(a) * .6; if (!walk(G.Wd, x2, y2)) continue; const o = mkMob(m.t, x2, y2, m.lv, 0); o.small = 1; o.gk = .72; o.hp = o.mhp = Math.max(1, Math.round(o.mhp * .45)); o.r *= .8; o.st = 'chase'; o.xpm = .5; G.mobs.push(o); }
  if (n === '불씨 두른') { FUN.fire.push({ x: m.x, y: m.y, t: 0, life: 3.5, tk: 0, d: funAvg(m) * .35 }); } }
// 보스 단계: 50% 부하 부르기 + 빨라짐, 25% 둘레 터짐(5초마다)
function funBoss(m, dt) { const P = G.P; if (m.dead || m.st === 'idle') return; const k = m.hp / m.mhp;
  if (!m.ph2 && k < .5) { m.ph2 = 1; m.spd *= 1.15; G.shake = Math.max(G.shake, 8); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 3, t: 0, life: .6, c: '#ff6a4a' }); const ks = funKinds();
    for (let i = 0; i < 3 + (m.D.chboss ? 1 : 0); i++) { const p = funSpot(m.x, m.y, 1.2, 2.6, []) || { x: m.x, y: m.y }, x2 = p.x, y2 = p.y; const o = mkMob(ks[i % ks.length], x2, y2, Math.max(1, m.lv - 2), 0); o.st = 'chase'; o.hx = m.x; o.hy = m.y; o.xpm = .5; G.mobs.push(o); }
    say('우두머리가 부하를 불렀어요!', '#ff8f7a', 1); }
  if (k < .25) { m.ph3 = (m.ph3 || 1.5) - dt; if (m.ph3 <= 0) { m.ph3 = 5; const R = 2.6, n = 7, a0 = Math.random() * TAU, pts = [];
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, x2 = m.x + Math.cos(a) * R, y2 = m.y + Math.sin(a) * R; pts.push([x2, y2]); G.areas.push({ k: 'warn', x: x2, y: y2, r: 1, t: 0, life: .9 }); }
      pts.push([m.x, m.y]); G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.2, t: 0, life: .9 });
      G.areas.push({ k: 'delay', t: -.9, fn: () => { G.shake = Math.max(G.shake, 7); sfx('slam'); let hit = false; for (const [x2, y2] of pts) { G.fx.push({ k: 'ring', x: x2, y: y2, r: 1, t: 0, life: .35, c: '#ff6a4a' }); if (!hit && hyp(P.x - x2, P.y - y2) < 1 + (P.r || .3)) { hit = true; hurtPlayer(funAvg(m) * .9, m); } } } }); } } }
function funFireTick(dt) { const P = G.P; for (const f of FUN.fire) { f.t += dt; f.tk -= dt; if (Math.random() < .4) G.parts.push({ k: 'spark', x: f.x + rnd(-.8, .8), y: f.y + rnd(-.8, .8), z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .5, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.4 });
    if (f.tk <= 0 && hyp(P.x - f.x, P.y - f.y) < 1.1 + (P.r || .3)) { f.tk = .5; hurtPlayer(f.d, null); } } FUN.fire = FUN.fire.filter(f => f.t < f.life); }

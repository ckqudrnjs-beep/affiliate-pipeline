/* ---------- 하늘길 3 · 판 안 전리품 (12/8 BK '드롭은 적게, 대신 하나하나 의미 있게 · 등급 · 날리기·엮기와 이어지는 옵션 · 한 판 안에 맞출 수 있는 2~3조각 세트') ----------
   - 칸 넷: 무기·갑옷·장신구·돛. 등급: 일반·희귀·영웅·전설(+세트 조각). 옵션은 날리기·엮기·빈틈·섬 끝과 이어져 노는 법을 바꾼다.
   - 세트 7벌(2~3조각): 한 벌 조각이 나오면 65%는 이미 가진 벌의 빠진 칸으로 → 한 판 안에 맞출 수 있다.
   - 나오는 곳: 정예(1개 꼭), 우두머리(2개, 하나는 세트·전설), 싸움 칸 상자(35%), 보통 적(2.5%), 장터(1개).
   - 땅에 빛기둥으로 떨어지고 걸어가면 줍는다(싸움이 끝나면 남은 것도 주움). 싸움이 끝나면 '새 장비 · 지금 낀 것' 비교 창 → 끼기 / 금화로 바꾸기.
   - 판 저장(RN.S.gear·gpend)에만 있고 RPG 가방·장비와는 상관없음. 화면은 글씨·칸만(꾸밈은 UI 쪽 class: rn3-loot rn3-card rn3-r0~4 rn3-cmp rn3-set). */
const RN3G = { gnd: [], chest: null, dodgeT: -9, nextH: 0, fx: null, uid: 1 };
const RN3GS = { wpn: '무기', arm: '갑옷', trk: '장신구', sail: '돛' }, RN3GSL = ['wpn', 'arm', 'trk', 'sail'];
/* run3c: 등급 빛깔은 RPG 가방(RAR: 보통 크림·손본 파랑·전해진 주황·한 벌 초록)과 보상 카드 유물 등급(흔함 크림·드묾 파랑·귀함 보라)과 한 벌 */
const RN3GR = [{ n: '일반', c: '#d8cdbb' }, { n: '희귀', c: '#6ab4ff' }, { n: '영웅', c: '#c27aff' }, { n: '전설', c: '#ff8a3a' }, { n: '세트', c: '#5ee07a' }];
const RN3GB = { wpn: ['dmg', [10, 15, 20, 24, 18]], arm: ['hp', [10, 15, 20, 24, 18]], trk: ['crit', [3, 4, 6, 7, 5]], sail: ['move', [4, 6, 8, 9, 7]] };
const RN3GA = { /* 옵션: 값 [일반, 희귀, 영웅, 전설/세트] */
  dmg: [6, 9, 12, 15], hp: [6, 9, 12, 15], crit: [2, 3, 4, 5], tossd: [10, 15, 20, 26], tossheal: [1, 1.5, 2, 3], tosscd: [.3, .5, .7, .9],
  wvdmg: [20, 30, 40, 50], wvwind: [4, 6, 8, 10], edge: [15, 22, 30, 38], punish: [15, 22, 30, 40], heavy: [20, 30, 40, 50], elite: [8, 12, 16, 20], kill: [1, 1.5, 2, 3], dodge: [15, 22, 30, 40] };
function rn3AfxT(id, v) { switch (id) {
  case 'dmg': return `피해 +${v}%`; case 'hp': return `생명 +${v}%`; case 'crit': return `치명 +${v}`; case 'move': return `이동 속도 +${v}%`;
  case 'tossd': return `날린 거리 +${v}%`; case 'tossheal': return `날릴 때마다 생명 +${v}%`; case 'tosscd': return `날릴 때마다 기술 쿨다운 −${v}초`;
  case 'wvdmg': return `엮기 피해 +${v}%`; case 'wvwind': return `엮기가 터지면 바람 +${v}`; case 'edge': return `섬 끝 2칸 안 적에게 피해 +${v}%`;
  case 'punish': return `빈틈 적에게 피해 +${v}%`; case 'heavy': return `무거운 한 방 밀림 +${v}%`; case 'elite': return `정예·우두머리에게 피해 +${v}%`;
  case 'kill': return `쓰러뜨리면 생명 +${v}%`; case 'dodge': return `구르기 뒤 1초 동안 피해 +${v}%`; } return id; }
const RN3GU = { /* 전설 이름·특기 */
  wpn: { id: 'galeheart', n: '돌풍 심장', d: '3연타 마무리에 맞은 적이 늘 떠올라, 섬 끝이 멀어도 날아가요' },
  arm: { id: 'anchor', n: '끊긴 닻', d: '맞을 때 35% 확률로 둘레 적을 세게 밀쳐 내요' },
  trk: { id: 'bell', n: '메아리 방울', d: '엮기가 터지면 가까운 적 둘에게 한 번 더 터져요(50%)' },
  sail: { id: 'skysail', n: '하늘 돛', d: '구르기로 스친 적이 떠올라요(띄운 적은 멀리서도 날아감)' } };
const RN3GSET = [ /* 세트: 칸 · 2조각 · 3조각 */
  { id: 'gale', n: '돌풍 사냥꾼', s: ['wpn', 'sail', 'trk'], b2: '날린 거리 +25%', b3: '적을 날리면 다음 일반 공격이 무거운 한 방(휘청)', fx2: { tossd: 25 }, fx3: { nextH: 1 } },
  { id: 'storm', n: '폭풍 엮개', s: ['wpn', 'arm', 'trk'], b2: '엮기 피해 +35%', b3: '엮기가 터지면 모든 기술 쿨다운 −1초', fx2: { wvdmg: 35 }, fx3: { wvcd: 1 } },
  { id: 'cliff', n: '벼랑지기', s: ['arm', 'sail'], b2: '섬 끝 2칸 안 적에게 피해 +30% · 밀림 +30%', fx2: { edge: 30, heavy: 30 } },
  { id: 'cloud', n: '구름 갑주', s: ['arm', 'trk', 'sail'], b2: '생명 +20%', b3: '구르기 뒤 1초 동안 받는 피해 −50%', fx2: { hp: 20 }, fx3: { dodgeDR: 1 } },
  { id: 'gap', n: '빈틈 사냥', s: ['wpn', 'trk'], b2: '빈틈 적에게 피해 +40% · 치명 +6', fx2: { punish: 40, crit: 6 } },
  { id: 'chain', n: '연쇄 깃', s: ['wpn', 'sail', 'arm'], b2: '두 마리 넘게 같이 날리면 연쇄 배수 +1', b3: '같이 날린 적마다 생명 +2%', fx2: { chainB: 1 }, fx3: { chainH: 2 } },
  { id: 'falcon', n: '매 사냥', s: ['trk', 'wpn'], b2: '정예·우두머리에게 피해 +35% · 정예가 전리품 하나 더', fx2: { elite: 35, eliteDrop: 1 } } ];
const RN3GSI = Object.fromEntries(RN3GSET.map(z => [z.id, z]));
const rn3GS = () => RN.S && (RN.S.gear || (RN.S.gear = {}));
const rn3Pend = () => RN.S && (RN.S.gpend || (RN.S.gpend = []));
/* ---- 아이템 만들기 ---- */
function rn3Roll(L) { let W = L.reduce((a, q) => a + q[1], 0) * Math.random(); for (const q of L) { W -= q[1]; if (W <= 0) return q[0]; } return L[L.length - 1][0]; }
function rn3Item(r, s, o) { o = o || {}; const S = RN.S, f = S ? S.f : 0, fk = 1 + f * .25, rr = Math.min(3, r);
  if (r === 4 && !o.set) { const own = Object.values(rn3GS() || {}).filter(it => it && it.set).map(it => it.set), cand = RN3GSET.filter(z => own.includes(z.id) && z.s.some(sl => !(rn3GS()[sl] && rn3GS()[sl].set === z.id)));
    const z = cand.length && Math.random() < .65 ? pick(cand) : pick(RN3GSET); o.set = z.id; if (!s) { const miss = z.s.filter(sl => !(rn3GS()[sl] && rn3GS()[sl].set === z.id)); s = pick(miss.length ? miss : z.s); } }
  if (o.set && !s) s = pick(RN3GSI[o.set].s); s = s || pick(RN3GSL);
  const [bk, bv] = RN3GB[s], it = { u: RN3G.uid++ + Math.floor(Math.random() * 1e6), s, r, f, b: [bk, Math.round(bv[r] * fk * (s === 'trk' || s === 'sail' ? 1 : 1))], af: [] };
  const n = r === 0 ? 1 : r === 1 ? 2 : r === 4 ? 1 : 3, pool = Object.keys(RN3GA).filter(k => k !== bk);
  for (let i = 0; i < n && pool.length; i++) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], v = RN3GA[k][rr] * (k === 'tosscd' || k === 'tossheal' || k === 'kill' ? 1 : fk); it.af.push([k, Math.round(v * 10) / 10]); }
  if (r === 3) it.uq = RN3GU[s].id; if (o.set) it.set = o.set; return it; }
function rn3ItemName(it) { if (it.uq) return RN3GU[it.s].n; if (it.set) return `${RN3GSI[it.set].n} ${RN3GS[it.s]}`; return `${RN3GR[it.r].n} ${RN3GS[it.s]}`; }
const rn3UqD = it => it.uq ? RN3GU[it.s].d : '';
/* ---- 효과 모으기 ---- */
function rn3GearFx() { const fx = { setN: {} }, G0 = rn3GS() || {}; const add = (k, v) => fx[k] = (fx[k] || 0) + v;
  for (const s of RN3GSL) { const it = G0[s]; if (!it) continue; add(it.b[0], it.b[1]); for (const [k, v] of it.af) add(k, v); if (it.uq) fx[it.uq] = 1; if (it.set) fx.setN[it.set] = (fx.setN[it.set] || 0) + 1; }
  for (const id in fx.setN) { const z = RN3GSI[id], n = fx.setN[id]; if (n >= 2) for (const k in z.fx2) add(k, z.fx2[k]); if (n >= 3 && z.fx3) for (const k in z.fx3) add(k, z.fx3[k]); }
  return RN3G.fx = fx; }
const rn3F = () => RN3G.fx || rn3GearFx();
/* 능력치 */
{ const f = calc; calc = function (P) { const run = !RN3.off && P && P.flags && P.flags.run && RN.S, hp0 = P && P.hp, r = f.apply(this, arguments); if (run) { const F = rn3GearFx();
  P.dmgp = (P.dmgp || 0) + (F.dmg || 0); P.crit = (P.crit || 0) + (F.crit || 0); P.move = P.move * (1 + (F.move || 0) / 100); P.mhp = Math.round(P.mhp * (1 + (F.hp || 0) / 100)); P.hp = Math.min(P.mhp, hp0 == null ? P.mhp : hp0); } return r; }; }
/* 주는 피해 덤(4zzg hitMob이 부름) */
rn3GearMul = function (m, o, open) { if (!RN.S) return 1; const F = rn3F(); let k = 1;
  if (open && F.punish) k *= 1 + F.punish / 100; if ((m.elite || m.D.big) && F.elite) k *= 1 + F.elite / 100; if (F.edge && m.r3Near && m.r3Near < 2) k *= 1 + F.edge / 100;
  if (F.dodge && G.t - RN3G.dodgeT < 1) k *= 1 + F.dodge / 100; return k; };
/* 무거운 한 방: 밀림 덤 · 세트 '다음 일반 공격이 무거운 한 방' */
{ const f = hitMob; hitMob = function (m, dmg, crit, o) { if (rn3On() && RN.S && o && o.bas && RN3G.nextH && !o.tick) { RN3G.nextH = 0; o.r3H = 1; o.kb = Math.max(o.kb || 0, 6); } if (rn3On() && RN.S && o && o.kb && !o.tick) { const F = rn3F(); if (F.heavy && (o.r3H || crit || FL2.fin)) o.kb *= 1 + F.heavy / 100; } return f.apply(this, arguments); }; }
{ const f = funFinish; funFinish = function () { if (rn3On() && RN.S && rn3F().galeheart) { const L = G.mobs.filter(q => !q.dead && !q.D.big && hyp(q.x - G.P.x, q.y - G.P.y) < 3.2); for (const q of L) { q.liftT = G.t + .6; q.liftD = .6; } } return f.apply(this, arguments); }; }
/* 날리기 */
{ const f = tbDist; tbDist = function (m) { const r = f.apply(this, arguments); return rn3On() && RN.S ? r * (1 + (rn3F().tossd || 0) / 100) : r; }; }
{ const f = rnToss; rnToss = function (m, d) { const r = f.apply(this, arguments); if (rn3On() && RN.S) { const F = rn3F(), P = G.P;
  if (F.tossheal) rnHealF(F.tossheal / 100); if (F.tosscd) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - F.tosscd); if (F.nextH) RN3G.nextH = 1; const B = RN.bu; if (F.chainH && B && B.cnt >= 2) rnHealF(F.chainH / 100); } return r; }; }
{ const f = rnBurstEnd; rnBurstEnd = function () { const B = RN.bu; if (rn3On() && RN.S && B && !B.done && B.cnt >= 3 && rn3F().chainB) B.n += 1; return f.apply(this, arguments); }; }
/* 엮기 */
{ const f = wvFx; wvFx = function (k, m, base, mul) { if (!rn3On() || !RN.S) return f.apply(this, arguments); const F = rn3F(), P = G.P; base *= 1 + (F.wvdmg || 0) / 100; const r = f.call(this, k, m, base, mul);
  if (F.wvwind) P.wind = Math.min(P.mwind, P.wind + F.wvwind); if (F.wvcd) for (const q in P.cds) P.cds[q] = Math.max(0, P.cds[q] - F.wvcd);
  if (F.bell && Math.random() < .5) { let n = 0; for (const q of G.mobs) { if (q === m || q.dead || hyp(q.x - m.x, q.y - m.y) > 3) continue; G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .25, c: '#c27aff' }); f.call(this, k, q, base * .6, mul); if (++n >= 2) break; } }
  return r; }; }
/* 처치 회복 · 구르기 · 맞을 때 */
{ const f = killMob; killMob = function (m) { const was = m && m.dead, r = f.apply(this, arguments); if (rn3On() && RN.S && m && !was && m.dead) { const F = rn3F(); if (F.kill) rnHealF(F.kill / 100); rn3DropOn(m); } return r; }; }
{ const f = doDodge; doDodge = function () { const P = G.P, d0 = P.dodge, r = f.apply(this, arguments); if (rn3On() && RN.S && P.dodge > 0 && !(d0 > 0)) { RN3G.dodgeT = G.t + .3; if (rn3F().skysail) later(.12, () => { for (const o of G.mobs) if (!o.dead && !o.D.big && hyp(o.x - P.x, o.y - P.y) < 1.6) liftMob(o, .9); }); } return r; }; }
{ const f = hurtPlayer; hurtPlayer = function (d, src) { if (rn3On() && RN.S) { const F = rn3F(), P = G.P; if (F.dodgeDR && G.t - RN3G.dodgeT < 1) d *= .5;
    if (F.anchor && !P.dead && !(P.dodge > 0) && Math.random() < .35) { G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 2, t: 0, life: .35, c: '#ffa63a' }); for (const o of G.mobs) { if (o.dead || o.D.big || hyp(o.x - P.x, o.y - P.y) > 2.2) continue; TOSS_FIN = 1; try { knock(o, o.x - P.x, o.y - P.y, 7); } finally { TOSS_FIN = 0; } } } }
  return f.call(this, d, src); }; }
/* ---- 나오는 곳 ---- */
function rn3DropAt(x2, y2, it) { RN3G.gnd.push({ x: x2, y: y2, it, t0: G.t }); const R = RN3GR[it.set ? 4 : it.r]; G.txt.push({ x: x2, y: y2, z: 2.6, t: 0, s: `${R.n}!`, c: R.c, pop: 1, big: it.r >= 2 }); sfx(it.r >= 2 ? 'lvl' : 'coin'); if (it.r >= 3) G.shake = Math.max(G.shake, 4); }
function rn3DropOn(m) { const R = RN.room; if (!R || R.done && !m.D.big || RN3.off) return; const S = RN.S, F = rn3F();
  if (m.D.big && R.boss === m) { rn3DropAt(m.x, m.y, rn3Item(Math.random() < .3 ? 3 : 4)); rn3DropAt(m.x + .8, m.y + .4, rn3Item(rn3Roll([[1, 50], [2, 50]]))); return; }
  if (m.elite) { rn3DropAt(m.x, m.y, rn3Item(rn3Roll([[1, 42], [2, 33], [4, 20], [3, 5]]))); if (F.eliteDrop) rn3DropAt(m.x + .6, m.y, rn3Item(rn3Roll([[1, 60], [2, 40]]))); return; }
  if (!m.D.big && Math.random() < .025) rn3DropAt(m.x, m.y, rn3Item(rn3Roll([[0, 60], [1, 40]]))); }
/* 상자: 싸움 칸 35%, 20초쯤 싸움터 가장자리 쪽에 */
{ const f = rnFight; rnFight = function (n) { RN3G.gnd = []; RN3G.chest = null; RN3G.nextH = 0; RN3G.fx = null; const r = f.apply(this, arguments); if (rn3On() && RN.room && RN.room.k === 'fight' && Math.random() < .35) RN3G.chest = { at: rnd(14, 26), x: 0, y: 0, on: 0 }; return r; }; }
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments), R = RN.room, P = G.P; if (!rn3On() || !R) return r;
  const C = RN3G.chest; if (C && !C.on && !C.open && R.t >= C.at && !R.done) { const p = rnSpawnAt(3.5, 6.5); if (p) { C.x = p[0]; C.y = p[1]; C.on = 1; G.fx.push({ k: 'ring', x: C.x, y: C.y, r: 1, t: 0, life: .5, c: '#ffd166' }); say('보물 상자가 나타났어요!', '#ffd166', 1); } else C.at += 2; }
  if (C && C.on && !C.open && !P.dead && hyp(P.x - C.x, P.y - C.y) < .95) { C.open = 1; rn3DropAt(C.x, C.y, rn3Item(rn3Roll([[1, 50], [2, 33], [4, 17]]))); G.fx.push({ k: 'ring', x: C.x, y: C.y, r: 1.4, t: 0, life: .45, c: '#ffd166' }); }
  for (const g of RN3G.gnd) if (!g.got && !P.dead && hyp(P.x - g.x, P.y - g.y) < .9) rn3Pick(g);
  if (R.done) { for (const g of RN3G.gnd) if (!g.got) rn3Pick(g); if (C && C.on && !C.open) { C.open = 1; rn3Pend().push(rn3Item(rn3Roll([[1, 50], [2, 33], [4, 17]]))); } }
  return r; }; }
function rn3Pick(g) { g.got = 1; rn3Pend().push(g.it); const R = RN3GR[g.it.set ? 4 : g.it.r]; G.txt.push({ x: g.x, y: g.y, z: 3.2, t: 0, s: rn3ItemName(g.it), c: R.c, small: 1 }); /* 12/9: 주운 이름이 큰 글씨로 주인공을 덮던 것 → 머리 위 작은 글씨 */ sfx('pick'); }
/* 땅 그림: 빛기둥 + 마름모 + 이름(맨 위) · 상자 */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (!rn3On()) return r; x.save();
  for (const g of RN3G.gnd) { if (g.got) continue; const [sx, sy] = iso(g.x, g.y), R = RN3GR[g.it.set ? 4 : g.it.r], b = Math.sin(G.t * 3 + g.x) * 3, h = 60 + g.it.r * 22;
    const gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, R.c + '00'); gr.addColorStop(1, R.c + 'aa'); x.fillStyle = gr; { const bw = g.it.r >= 1 || g.it.set ? 14 : 8; x.fillRect(sx - bw / 2, sy - h, bw, h); } /* 12/9 r44: 희귀 이상 빛기둥 넓게 */
    x.globalAlpha = .55; x.strokeStyle = R.c; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, 16, 8, 0, 0, TAU); x.stroke(); x.globalAlpha = 1;
    if (typeof l4Gnd === 'function' && l4Gnd(g, sx, sy + b, R)) { } else { x.fillStyle = R.c; x.strokeStyle = '#141820'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy - 26 + b); x.lineTo(sx + 9, sy - 16 + b); x.lineTo(sx, sy - 6 + b); x.lineTo(sx - 9, sy - 16 + b); x.closePath(); x.fill(); x.stroke(); }
    const nm = g.it.uq || g.it.set ? `${R.n} · ${rn3ItemName(g.it)}` : rn3ItemName(g.it); /* 12/8: 전설·세트 이름에도 등급 낱말 */ r28LateAdd(() => rn3GndTag(nm, R.c, sx, sy - (typeof l4Pic === 'function' && !L4.off && l4Pic(g.it) ? 58 + (g.it.set ? 3 : g.it.r | 0) * 4 : 34) + b)); }
  const C = RN3G.chest; if (C && C.on && !C.open) { const [sx, sy] = iso(C.x, C.y), b = Math.abs(Math.sin(G.t * 2.5)) * 3; x.globalAlpha = .5 + .3 * Math.sin(G.t * 4); x.strokeStyle = '#ffd166'; x.lineWidth = 3; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.stroke(); x.globalAlpha = 1;
    x.fillStyle = '#8a5a2a'; x.strokeStyle = '#2a1a0a'; x.lineWidth = 2; rr(sx - 15, sy - 22 - b, 30, 20, 4); x.fill(); x.stroke(); x.fillStyle = '#a8703a'; rr(sx - 15, sy - 26 - b, 30, 9, 4); x.fill(); x.stroke(); x.fillStyle = '#ffd166'; x.fillRect(sx - 3, sy - 21 - b, 6, 7); }
  x.restore(); return r; }; }
/* 땅 이름표: 석판 판 + 등급 빛 1px 테(글씨 테두리 없음) */
function rn3GndTag(nm, c, cx, by) { x.save(); x.font = '700 12.5px system-ui'; const w = x.measureText(nm).width + 14, h = 20, X = cx - w / 2, Y = by - h + 4;
  x.fillStyle = 'rgba(33,29,26,.92)'; rr(X, Y, w, h, 4); x.fill(); x.strokeStyle = c; x.lineWidth = 1; rr(X + .5, Y + .5, w - 1, h - 1, 4); x.stroke();
  x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm, cx, Y + h / 2 + .5); x.restore(); }
/* ---- 비교·끼기 창 ---- */
{ const f = rnShow; rnShow = function (k, o) { if (RN3.off || !RN.S) return f.apply(this, arguments);
  if (k === 'reward' && rn3Pend().length) { if (RN.sim) { rn3SimEquip(); return f.apply(this, arguments); } RN3G.after = ['reward', o]; return f.call(this, 'loot', {}); }
  return f.apply(this, arguments); }; }
function rn3Score(it) { if (!it) return 0; const W = { dmg: 1.2, hp: .9, crit: 2, move: .8, tossd: .45, tossheal: 6, tosscd: 12, wvdmg: .35, wvwind: 1.2, edge: .4, punish: .4, heavy: .2, elite: .6, kill: 5, dodge: .3 }; let s = (W[it.b[0]] || 1) * it.b[1]; for (const [k, v] of it.af) s += (W[k] || 1) * v; if (it.uq) s += 18; return s; }
function rn3SetGain(it) { if (!it.set) return 0; const G0 = rn3GS(), z = RN3GSI[it.set]; const n0 = z.s.filter(sl => G0[sl] && G0[sl].set === it.set).length, cur = G0[it.s] && G0[it.s].set === it.set ? 1 : 0; return n0 - cur + 1 >= 2 ? 25 : 8; }
function rn3SimEquip() { const P = rn3Pend(), G0 = rn3GS(); while (P.length) { const it = P.shift(), cur = G0[it.s]; if (!cur || rn3Score(it) + rn3SetGain(it) > rn3Score(cur) + (cur.set ? rn3SetGain(cur) * .6 : 0)) G0[it.s] = it; else RN.S.gold += rn3Sell(it); } RN3G.fx = null; calc(G.P); }
const rn3Sell = it => 6 + it.r * 6 + (it.set ? 8 : 0);
function rn3CardHtml(it, lab, cmp) { if (!it) return `<div class="rn3-card rn3-none"><small>${rnEsc(lab)}</small><b>${rnEsc('비어 있음')}</b></div>`; const R = RN3GR[it.set ? 4 : it.r], z = it.set && RN3GSI[it.set], G0 = rn3GS();
  const line = (k, v) => { const o = cmp ? rn3StatOf(cmp, k) : null, d = o == null ? v : v - o; return `<li>${rnEsc(rn3AfxT(k, v))}${cmp ? ` <em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : '='}</em>` : ''}</li>`; };
  let set = ''; if (z) { const have = z.s.filter(sl => G0[sl] && G0[sl].set === z.id && G0[sl] !== it).length + 1; set = `<div class="rn3-set"><b>${rnEsc(`세트 「${z.n}」 ${have}/${z.s.length}`)}</b><span>${rnEsc(z.s.map(sl => RN3GS[sl]).join(' · '))}</span><div class="${have >= 2 ? 'on' : ''}">${rnEsc(`2조각: ${z.b2}`)}</div>${z.b3 ? `<div class="${have >= 3 ? 'on' : ''}">${rnEsc(`3조각: ${z.b3}`)}</div>` : ''}</div>`; }
  return `<div class="rn3-card rn3-r${it.set ? 4 : it.r}" style="border-color:${R.c}"><i class="rn3ic" style="color:${R.c};border-color:${R.c}">${rn3SlotSvg(it.s)}</i><small>${rnEsc(lab)}</small><b style="color:${R.c}">${rnEsc(rn3ItemName(it))}</b><span class="rn3-rk"><i class="dztr" style="--q:${R.c}">${rnEsc(R.n)}</i> ${rnEsc(RN3GS[it.s])}</span><ul>${line(it.b[0], it.b[1])}${it.af.map(([k, v]) => line(k, v)).join('')}</ul>${it.uq ? `<p class="rn3-uq">${rnEsc(rn3UqD(it))}</p>` : ''}${set}</div>`; }
const RN3GIC = { wpn: '<path d="M5 19L17 7M14 4l6 6M3 17l4 4M8 16l-2 2"/>', arm: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3z"/>', trk: '<circle cx="12" cy="14" r="5"/><path d="M9 4h6l-3 5z"/>', sail: '<path d="M12 3v16M12 4l7 11h-7M5 19h14"/>' };
const rn3SlotSvg = sl => `<svg viewBox="0 0 24 24" aria-hidden="true">${RN3GIC[sl] || ''}</svg>`;
function rn3StatOf(it, k) { if (!it) return 0; let v = it.b[0] === k ? it.b[1] : 0; for (const [q, w] of it.af) if (q === k) v += w; return v; }
function rn3LootHtml() { const P = rn3Pend(), it = P[0], G0 = rn3GS(); if (!it) return ''; const cur = G0[it.s], better = rn3Score(it) + rn3SetGain(it) > rn3Score(cur) + (cur && cur.set ? rn3SetGain(cur) * .6 : 0);
  return `<div class="rn rn3-loot"><div class="rn-hd"><h2>${rnEsc('새 장비')}</h2><span class="rn-sub">${rnEsc(P.length > 1 ? `${P.length}개 중 첫째` : '하나')}</span></div>
  <div class="rn3-cmp">${rn3CardHtml(it, '새로 얻음', cur)}${rn3CardHtml(cur, '지금 낀 것', null)}</div>
  <div class="rn3-hint">${rnEsc(better ? '더 좋아 보여요' : cur ? '지금 것이 더 나을 수도 있어요' : '빈 칸이에요')}</div>
  <div class="rn-row"><button class="rn-b a" data-r="geq">${rnEsc('끼기')}</button><button class="rn-b" data-r="gsell">${rnEsc(`금화로 바꾸기 (+${rn3Sell(it)})`)}</button></div></div>`; }
{ const f = rnRender; rnRender = function () { const U = RN.ui; if (U && U.k === 'loot' && RN.S && G) { const h = rn3LootHtml(); if (h) { panel.innerHTML = h; return; } } return f.apply(this, arguments); }; }
{ const f = rnAct; rnAct = function (a, ds) { const U = RN.ui; if ((a === 'geq' || a === 'gsell') && U && U.k === 'loot') { const P = rn3Pend(), it = P.shift(); if (it) { if (a === 'geq') { const old = rn3GS()[it.s]; rn3GS()[it.s] = it; if (old) RN.S.gold += rn3Sell(old); } else RN.S.gold += rn3Sell(it); RN3G.fx = null; calc(G.P); rnSave(); sfx('click'); }
    if (P.length) { rnRender(); return; } const A = RN3G.after; RN3G.after = null; if (A && A[0] === 'ret') { RN.ui = A[1]; rnRender(); return; } if (A) { rnShow(A[0], A[1]); return; } rnShow('map'); return; } return f.apply(this, arguments); }; }
/* 장터: 장비 하나(희귀·영웅·세트) */
{ const f = rnShopItems; rnShopItems = function () { const L = f.apply(this, arguments); if (RN3.off || !RN.S) return L; const it = rn3Item(rn3Roll([[1, 50], [2, 30], [4, 20]])); L.splice(Math.min(L.length, 1), 0, { o: { k: 'gear', it }, pr: 60 + RN.S.f * 15 + it.r * 15 }); return L.slice(0, 6); }; }
{ const f = rnOptText; rnOptText = function (o) { if (o.k === 'gear') { const it = o.it; return [`${RN3GR[it.set ? 4 : it.r].n} ${RN3GS[it.s]}`, rn3ItemName(it), [rn3AfxT(it.b[0], it.b[1])].concat(it.af.map(([k, v]) => rn3AfxT(k, v))).join(' · ')]; } return f.apply(this, arguments); }; }
{ const f = rnApply; rnApply = function (o) { if (o && o.k === 'gear') { rn3Pend().push(o.it); if (RN.sim) { rn3SimEquip(); return; } RN3G.after = ['ret', RN.ui]; RN.ui = { k: 'loot' }; rnRender(); return; } return f.apply(this, arguments); }; }
{ const f = rnApply; rnApply = function (o) { const r = f.apply(this, arguments); if (o && o.k === 'gear' && !RN.sim) { RN.S.picks.push('gear'); } return r; }; }
/* 지도 옆 칸: 낀 장비와 세트 */
{ const f = rnSide; rnSide = function () { const h = f.apply(this, arguments); if (RN3.off || !RN.S) return h; return h.replace(/<\/div>$/, rn3GearSide() + '</div>'); }; }
function rn3GearSide() { const G0 = rn3GS(), F = rn3GearFx(); const li = RN3GSL.map(s => { const it = G0[s]; return `<div><span>${rnEsc(RN3GS[s])}</span> ${it ? `<b class="rn3q" style="--q:${RN3GR[it.set ? 4 : it.r].c};color:${RN3GR[it.set ? 4 : it.r].c}">${rnEsc(rn3ItemName(it))}</b>` : `<span>${rnEsc('비어 있음')}</span>`}</div>`; }).join('');
  const sets = Object.keys(F.setN).map(id => { const z = RN3GSI[id], n = F.setN[id]; return `<div class="rn3-set"><b>${rnEsc(`${z.n} ${n}/${z.s.length}`)}</b><i class="rn3pip">${z.s.map((q, i) => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</i> <span class="${n >= 2 ? 'on' : ''}">${rnEsc(n >= 2 ? z.b2 : `2조각: ${z.b2}`)}</span></div>`; }).join('');
  return `<h4>${rnEsc('장비')}</h4><div class="rn-li rn3-gear">${li}${sets}</div>`; }
function rn3GearEndHtml(S) { const G0 = S.gear || {}; const L = RN3GSL.filter(s => G0[s]); if (!L.length) return ''; return `<div class="rn-side"><h4>${rnEsc('장비')}</h4><div class="rn-li">${L.map(s => { const R = RN3GR[G0[s].set ? 4 : G0[s].r]; return `<div><b class="rn3q" style="--q:${R.c};color:${R.c}">${rnEsc(rn3ItemName(G0[s]))}</b> <i class="dztr" style="--q:${R.c}">${rnEsc(R.n)}</i> <span>${rnEsc(RN3GS[s])}</span></div>`; }).join('')}</div></div>`; }
/* 시작 장비 해금(4zzk): 희귀 무기 · 세트 조각 */
{ const f = rnStart; rnStart = function () { const r = f.apply(this, arguments); return r; }; }
{ const f = rnBoot; rnBoot = function (S) { const r = f.apply(this, arguments); if (!RN3.off && S && S.startG && !S.startDone) { S.startDone = 1; const G0 = S.gear || (S.gear = {}); if (S.startG.wpn) G0.wpn = rn3Item(1, 'wpn'); if (S.startG.set) { const it = rn3Item(4); G0[it.s] = it; } RN3G.fx = null; calc(G.P); } RN3G.fx = null; return r; }; }
const RN3G_CSS = `.sk-pn .rn.rn3-loot{max-width:860px}.sk-pn .rn .rn3-cmp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}
.sk-pn .rn .rn3-card{position:relative;background:#2a2521;border:1px solid #3d3631;border-radius:8px;padding:12px 14px 12px 70px;font-size:13px;min-height:84px}.sk-pn .rn .rn3-card.rn3-none{padding-left:14px;color:#a6998a}
.sk-pn .rn .rn3-card .rn3ic{position:absolute;left:12px;top:12px;width:46px;height:46px;border-radius:8px;background:#1b1815;border:1px solid;display:grid;place-items:center}.sk-pn .rn .rn3-card .rn3ic svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sk-pn .rn .rn3-card small{display:block;color:#a6998a;font-size:11.5px}.sk-pn .rn .rn3-card b{display:block;font-size:17px;font-weight:400;margin:2px 0}
.sk-pn .rn .rn3-card .rn3-rk{color:#a6998a;font-size:12px}.sk-pn .rn .rn3-card ul{margin:6px 0 0;padding-left:16px;color:#ece3d3;line-height:1.5}.sk-pn .rn .rn3-card em{font-style:normal}.sk-pn .rn .rn3-card em.up{color:#9fe8a0}.sk-pn .rn .rn3-card em.dn{color:#ff8a74}
.sk-pn .rn .rn3-uq{color:#ff8a3a;margin:6px 0 0}.sk-pn .rn .rn3-set{margin-top:8px;padding-top:7px;border-top:1px solid #3d3631;color:#a6998a;font-size:12px}.sk-pn .rn .rn3-set b{display:inline;font-size:12.5px;font-weight:400;color:#5ee07a}.sk-pn .rn .rn3-set div{color:#a6998a}.sk-pn .rn .rn3-set div.on,.sk-pn .rn .rn3-set span.on{color:#5ee07a}
.sk-pn .rn .rn3-card .rn3-set>span{margin-left:6px}.sk-pn .rn .rn3pip{display:inline-flex;gap:3px;margin:0 6px;vertical-align:1px}.sk-pn .rn .rn3pip u{display:inline-block;width:8px;height:8px;border-radius:2px;border:1px solid #5ee07a}.sk-pn .rn .rn3pip u.on{background:#5ee07a}
.sk-pn .rn .rn3-hint{color:${RNA};margin:2px 0 6px}html:not(.u9off) .sk-ov .sk-pn .rn .rn-li b.rn3q{color:var(--q)!important}
@media (max-height:460px){.sk-pn .rn .rn3-card{padding:7px 9px 7px 52px;font-size:12px;min-height:0}.sk-pn .rn .rn3-card .rn3ic{left:8px;top:8px;width:36px;height:36px}.sk-pn .rn .rn3-card .rn3ic svg{width:22px;height:22px}.sk-pn .rn .rn3-card b{font-size:14px}.sk-pn .rn .rn3-card ul{margin-top:3px;line-height:1.3}.sk-pn .rn .rn3-set{margin-top:4px;padding-top:4px}}`;
{ const f = rnCss; rnCss = function () { const r = f.apply(this, arguments); if (!document.getElementById('rn3gcss')) { const st = document.createElement('style'); st.id = 'rn3gcss'; st.textContent = RN3G_CSS; document.head.appendChild(st); } return r; }; }
RN3.loot = () => RN3G; RN3.item = (r, s) => rn3Item(r, s); RN3.drop = (r, s) => { const P = G.P, it = rn3Item(r, s); rn3DropAt(P.x + 1, P.y + .5, it); return it; };

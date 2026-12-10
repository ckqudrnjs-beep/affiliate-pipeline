/* ---------- 노가다 줄이기 (BK 12/8 21:51 '아들(시험하는 사람)이 본편도 노가다·앵벌이 같대', 21:54 '스토리가 없어서 그런 것 같지 않나?') ----------
   측정·전후 표: docs/SKY_GRIND.md (봇 /tmp/claude-0/grind/botp.js).  본편 1~2장(웹 체험판)만 손댄다. 하늘길(G.run)·어둠 굴·바람탑은 그대로.
   1) '몇 마리 잡기·몇 개 모으기' 일을 섬마다 다른 일로: 섬 밖으로 날리기(q2·q10) · 바람 기둥/풍차 지키기(q6·q8) · 숫돌 도둑 쫓기(q4) · 땅이 꺼지기 전 녹 왕보풀(q11).
      날리기 일 동안 그 적이 섬 끝 3칸 안에서 마지막 한 대를 맞으면 쓰러지지 않고 끝으로 밀려 떨어짐(높은 레벨이라 3연타 전에 죽는 일 막기).
      일이 시작될 때 그 섬 사람이 한두 마디(왜 해야 하는지)를 말하고, 섬에 그 까닭이 보인다(기둥·풍차·꺼지는 땅·도망가는 도둑).
   2) 무리는 적게, 대신 크게: 보통 무리 셋 중 하나를 빼고 남은 무리에 한 마리 더 + 무리를 다 잡으면 '무리 정리' 경험치.
   3) 빨리 크기: 1~2장 8레벨 아래 적 경험치 ×1.25, 일 보상 경험치 ×1.15 (무리가 적어진 만큼 무리 정리·날림·연속 처치로 메움).
   4) 솜씨가 바로 보상: 섬 밖으로 날린 적 +60% 경험치, 바람 엮기 +경험치, 연속 처치 단계마다 경험치(떠오르는 글씨로 보임).
   5) 잔일 줄이기: 금화·물약·재료는 멀리서도 끌려와 저절로 주움, 지금 낀 것보다 나쁜 일반·마법 장비는 주울 때 저절로 분해(가방 창에서 끔/켬, P.flags.grdAS),
      보통 적의 잡동사니 장비 덜 떨굼, 가방이 차면 나쁜 일반·마법 장비부터 저절로 분해해 자리를 만듦.
   GRD.off = 1 이면 2)~5)를 끈다(봇 전/후 비교용). 저장 값: P.flags.grdAS(0=분해 끔), P.q 기존 그대로(옛 저장의 진행 숫자는 새 목표 수로 맞춰 줌). */
const GRD = { off: 0, rec: null, o: [], ev: null, thief: null, cd: {}, tip: 0 };
const grdOn = () => !GRD.off && G && G.P && !G.run && G.Wd && G.Wd.ch <= 2 && !twOn() && !dgOn();
/* ---- 일 글(1·2장) ---- */
const GRDQT = {
  q2: { n: '솜뭉치는 구름 밖으로', goal: '들판의 보풀이 5마리를 섬 끝에서 구름바다로 날려 보내기', need: 5,
    talk: ['보풀이는 베어도 솜처럼 흩어졌다가 밤이면 다시 뭉쳐. 그래서 아무리 잡아도 줄지를 않아.', '섬 끝으로 몰아서 밀쳐 내. 구름바다에 떨어진 솜은 다시는 못 올라와. 다섯 마리면 들판이 한숨 돌릴 거야.'],
    done: ['봤지? 구름 밑으로 떨어진 솜은 다시 안 뭉쳐. 이건 내가 끼던 반지야, 가져가.'] },
  q4: { n: '숫돌 도둑', goal: '숫돌 자루를 물고 달아난 날쌘 보풀이를 붙잡기', need: 3,
    talk: ['이것 좀 봐, 내 숫돌 자루가 없어졌어! 날쌘 보풀이 녀석이 물고 들판으로 내뺐지.', '들판에 나가면 약 올리듯 나타날 거야. 보이면 바로 쫓아가. 놓치면 또 숨었다가 나와.'] },
  q6: { n: '바람 기둥을 지켜라', goal: '갈대 늪 어귀의 바람 기둥을 밑것들에게서 지키기', need: 1,
    talk: ['늪 어귀에 바람 기둥이 하나 남았어. 늪 사람들이 그 기둥 바람을 타고 마을로 피해 오고 있어.', '밑것들이 그걸 알고 기둥 밑동을 갉으러 몰려와. 세 번 몰려올 때까지만 버텨 줘.'],
    done: ['기둥이 버텼어! 마지막 사람들까지 바람을 타고 넘어왔대. 이건 내가 아끼던 귀걸이야.'] },
  q8: { n: '마지막 풍차', goal: '방앗간 들의 마지막 풍차를 녹슨 밑것들에게서 지키기', need: 1,
    talk: ['자네가 민들레 섬의 바람을 되찾았다는 이음꾼인가! 바람길을 타고 여기까지 오다니.', '방앗간 들에 아직 도는 풍차가 하나 있네. 마을 빵이 다 저기서 나오지.', '녹 보풀이며 허수아비가 풍차 날개를 갉으러 몰려오고 있어. 세 번만 막아 주게.'],
    done: ['풍차가 아직 돈다! 오늘 밤엔 마을에 빵 냄새가 나겠구먼.'] },
  q10: { n: '허수아비 쉬게 하기', goal: '낫 허수아비 4마리를 섬 밖 구름바다로 날려 보내기', need: 4,
    talk: ['솔바람이야, 나도 바람길 따라 왔어! 여기 허수아비들 봤어? 원래는 새만 쫓던 착한 애들이었대.', '녹이 속까지 슬어서 베어 넘겨도 다시 일어나. 구름바다에 떨어지면 녹이 씻겨서 잠들 수 있대. 네 마리만 부탁해.'] },
  q11: { n: '톱니 삼킨 녹 왕보풀', goal: '땅이 꺼지기 전에 톱니 삼킨 녹 왕보풀을 쓰러뜨려 톱니 5개 찾기', need: 5,
    talk: ['난 풀무, 여기 대장장이야. 무쇠 녀석 이야기는 들었지.', '녹 보풀 왕초가 풍차에서 빠진 톱니를 몽땅 삼켰어. 녀석이 섬 뿌리까지 갉아서, 녀석이 있는 땅이 꺼지고 있어.', '땅이 다 꺼지기 전에 잡아. 놓치면 녀석은 구름 밑으로 숨어 버려.'] } };
for (const id in GRDQT) Object.assign(QUESTS[id], GRDQT[id]);
/* 2장 하던 일 중 말: 옛 '스무 마리만'·'꼬투리가 물고 다녀'가 남지 않게 */
{ const f = talk2; talk2 = function (id) { const r = f.apply(this, arguments); try { const q = G.P.q; if (!GRD.off && r) {
  if (id === 'chief' && q.q8 && q.q8.s === 1) r.lines = ['방앗간 들 풍차 곁에 서 있으면 녀석들이 몰려올 걸세. 날개만 지켜 주게.'];
  if (id === 'smith' && q.q11 && q.q11.s === 1 && count('cog') < 5) r.lines = ['가운데 풍차섬에 가 봐. 녀석 곁에 서면 땅이 꺼지기 시작할 거야. 고리 안에서 끝내!']; } } catch (e) {} return r; }; }
/* 이 일들은 보통 처치로 숫자가 오르지 않는다(내 코드가 GRD.allow로 올림) */
const GRDQ_NOKILL = { q2: 1, q6: 1, q8: 1, q10: 1 };
{ const f = qAdd; qAdd = function (id) { if (GRDQ_NOKILL[id] && !GRD.allow) return; return f.apply(this, arguments); }; }
function grdAdd(id, n) { GRD.allow = 1; try { qAdd(id, n || 1); } finally { GRD.allow = 0; } }
const grdQ = (id, s) => { const q = G.P.q[id]; return !!q && q.s === (s || 1); };
/* 시험 기록(봇이 켬) */
function grdRec(k, v) { const R = GRD.rec; if (!R) return; if (v === undefined) R[k] = (R[k] || 0) + 1; else (R[k] || (R[k] = [])).push(v); }
/* 떠오르는 보상 글씨 */
function grdTxt(x2, y2, s, c) { G.txt.push({ x: x2, y: y2, z: 2.6, t: 0, s, c: c || '#b6f0a0', small: 1, xpn: 1 }); }
function grdXp(n, x2, y2, label) { n = Math.max(1, Math.round(n)); gainXp(n); grdTxt(x2, y2, label ? `${label} +${n}` : `+${n}`, '#b6f0a0'); if (GRD.rec) GRD.rec.bonusXp = (GRD.rec.bonusXp || 0) + n; }

/* ---- 1) 섬마다 다른 일 ---- */
/* 섬 밖으로 날리기: q2(보풀이) · q10(허수아비). 그 일을 하는 동안 그 적은 가벼워서 잘 밀림 */
const GRD_TOSS = { q2: 'fluff', q10: 'scarecrow' };
{ const f = knock; knock = function (m, dx, dy, fz) { if (G && G.P && !G.run && m && (m.t === 'fluff' && grdQ('q2') || m.t === 'scarecrow' && grdQ('q10'))) fz *= 1.5; return f.call(this, m, dx, dy, fz); }; }
/* 숫돌 도둑(q4) */
function grdThiefTick() { const P = G.P, Wd = G.Wd; if (Wd.ch !== 1 || !grdQ('q4') || count('hone') >= 3) return; const T = GRD.thief;
  if (T && !T.dead && G.mobs.includes(T)) { if (G.t > T.grdT) { T.dead = 1; T.hp = 0; G.mobs.splice(G.mobs.indexOf(T), 1); GRD.thief = null; GRD.cd.thief = G.t + 20; say('숫돌 도둑이 풀숲으로 숨었어요. 곧 다시 나타나요', '#ffe08a', 1); } return; }
  if (G.t < (GRD.cd.thief || 0) || inTown() || P.dead || G.ci || FUN && FUN.ev || GRD.ev) return;
  const p = funSpot(P.x, P.y, 3, 5, []); if (!p) return; const lv = Math.max(1, Math.min(P.lv + 1, 8)), m = mkMob('fluff', p.x, p.y, lv, 1);
  m.hp = m.mhp = Math.round(m.mhp * 2.4); m.E = ['숫돌 도둑', '#ffd166', {}]; m.fear = 99; m.st = 'chase'; m.spd *= 1.1; m.dmg = [0, 0]; m.xpm = 3; m.grdThief = 1; m.grdT = G.t + 28; m.tr = 'gold'; m.carry = 1; G.mobs.push(m); GRD.thief = m;
  G.cut = { s: '숫돌 도둑이다!', c: '#ffd166', t: 0 }; say(`${NPCDEF.smith.n}: "저 녀석이야! 내 숫돌 자루!" 28초 안에 붙잡아요`, '#ffd166'); sfx('coin'); }
/* 지키기(q6 바람 기둥 · q8 마지막 풍차): 세 번 몰려오는 적을 막는다. 적은 나보다 기둥을 노린다 */
const GRD_GUARD = { q6: { ch: 1, isl: Wd => Wd.mi[0], kinds: ['mudfluff', 'bogpod', 'heronling'], lead: 'bogpod', who: 'sage', n: '바람 기둥', nS: '바람 기둥이', nO: '바람 기둥을', say0: '"온다! 기둥 밑동만은 못 갉게 해!"', sayW: '늪 꼬투리 우두머리가 기둥을 노려요!', sayOk: '마지막 피난 바람이 기둥을 타고 올라가요!', c: '#9fe4ff' },
  q8: { ch: 2, isl: Wd => Wd.fi[0], kinds: ['rustfluff', 'scarecrow', 'boltpod'], lead: 'scarecrow', who: 'chief', n: '마지막 풍차', nS: '마지막 풍차가', nO: '마지막 풍차를', say0: '"녀석들 날개를 노리네! 풍차 곁을 떠나지 말게!"', sayW: '녹슨 우두머리가 풍차 날개를 노려요!', sayOk: '풍차 날개가 다시 바람을 받아요!', c: '#ffd27a' } };
function grdSpot(id) { const Wd = G.Wd, D = GRD_GUARD[id], key = id + Wd.ch; let o = GRD.o.find(q => q.id === key && q.wd === Wd); if (o) return o; const s = Wd.islands[D.isl(Wd)]; if (!s) return null;
  /* 둥지·무리에서 가장 먼 자리(둥지지기가 끼어들면 지키기가 흐려짐) */ let p = null, bs = -1; for (let i = 0; i < 40; i++) { const q = funSpot(s.cx, s.cy, 0, s.r * .7, GRD.o.filter(z => z.wd === Wd)); if (!q) continue; let md = 99; for (const pk of G.packs || []) md = Math.min(md, hyp(pk.x - q.x, pk.y - q.y) - (pk.nest || pk.boss ? 4 : 0)); if (md > bs) { bs = md; p = q; } } if (!p) return null; o = { k: 'gpil', id: key, q: id, wd: Wd, x: p.x, y: p.y, hp: 100, t: 0 }; GRD.o.push(o); return o; }
function grdGuardTick(dt) { const P = G.P, Wd = G.Wd;
  for (const id in GRD_GUARD) { const D = GRD_GUARD[id]; if (D.ch !== Wd.ch || !grdQ(id)) continue; const o = grdSpot(id); if (!o) continue; const E = GRD.ev;
    if (!E) { if (hyp(P.x - o.x, P.y - o.y) < 4.5 && G.t > (o.cd || 0) && !(FUN && FUN.ev) && !P.dead) { GRD.ev = { k: 'guard', id, o, w: 0, wt: 2, t: 0, mobs: [] }; o.hp = 100; G.cut = { s: `${D.n} 지키기`, c: D.c, t: 0 }; say(`${NPCDEF[D.who].n}: ${D.say0}`, D.c); sfx('lvl'); } continue; }
    if (E.id !== id) continue; E.t += dt; const alive = E.mobs.filter(m => !m.dead && G.mobs.includes(m));
    if ((E.wt -= dt) <= 0 && E.w < 3 && (alive.length <= 1 || E.wt < -10)) { E.w++; E.wt = 9; if (E.w > 1) o.hp = Math.min(100, o.hp + 15); const s = Wd.islands[D.isl(Wd)], lv = s && s.lv ? Math.max(...[].concat(s.lv)) : P.lv;
      for (let side = 0; side < (E.w === 3 && !o.fl ? 2 : 1); side++) { const a = Math.random() * TAU; let sx = o.x, sy = o.y; for (let r = 7.5; r > 3; r -= .5) { const tx = o.x + Math.cos(a) * r, ty = o.y + Math.sin(a) * r; if (walk(Wd, tx, ty)) { sx = tx; sy = ty; break; } }
        const pk = { isl: D.isl(Wd), x: sx, y: sy, lv: [lv, lv + (E.w === 3 ? 1 : 0)], kinds: D.kinds, n: 2 + E.w - (o.fl ? 1 : 0), ev: 1, chd: 1, grd: 1, lead: E.w === 3 && side === 0 ? D.lead : null, elite: E.w === 3 && side === 0 ? 2 : 0 }; G.packs.push(pk); spawnPack(pk);
        for (const m of pk.mobs) { m.st = 'chase'; m.hx = o.x; m.hy = o.y; m.grdP = o; E.mobs.push(m); } }
      if (E.w === 3) say(D.sayW, '#ff9a8a', 1); else if (E.w === 2) say('두 번째로 몰려와요!', '#ffe08a', 1); }
    if (o.hp <= 0 || P.dead) { GRD.ev = null; o.cd = G.t + 8; o.fl = (o.fl || 0) + 1; for (const m of E.mobs) if (!m.dead) { m.grdP = null; m.st = 'idle'; } G.packs = G.packs.filter(pk => !pk.grd || pk.mobs.some(m => !m.dead)); G.cut = { s: `${D.nS} 쓰러졌어요… 다가가면 다시`, c: '#ff9a8a', t: 0 }; say('다음엔 조금 덜 몰려와요. 곁에 붙어서 막아요!', '#ffe08a', 1); continue; }
    if (E.w >= 3 && !alive.length) { GRD.ev = null; qSet(id, 2); o.done = 1; G.packs = G.packs.filter(pk => !pk.grd); const lv = P.lv; G.cut = { s: `${D.nO} 지켰어요!`, c: '#b6f0a0', t: 0 }; say(`${D.sayOk} ${NPCDEF[QUESTS[id].from].n}에게 돌아가요.`, '#ffd166'); sfx('lvl'); G.flash = Math.max(G.flash, .15);
      for (let i = 0; i < 5; i++) G.drops.push({ x: o.x + rnd(-1, 1), y: o.y + rnd(-1, 1), gold: Math.round(lv * rnd(4, 7) * dT().gold), t: 0 });
      G.drops.push({ x: o.x + .6, y: o.y, it: rollDrop(Math.min(99, lv + 1), P.find + 120, P.cls), t: 0 }); grdXp(xpNeed(P.lv) * .12, o.x, o.y, '지킴'); } } }
{ const f = mobUpdate; mobUpdate = function (m, dt) { const o = m.grdP; if (!o || m.dead || !GRD.ev || GRD.ev.o !== o || m.stun > 0 || m.kx || m.ky || m.fl || m.fear > 0) return f.apply(this, arguments);
  const P = G.P, dp = hyp(P.x - m.x, P.y - m.y); if (dp < 2.2 || m.an === 'atk' && !m.grdA || m.charge > 0) return f.apply(this, arguments);
  m.at += dt; if (m.flash) m.flash = Math.max(0, m.flash - dt); m.cd -= dt; physKnock(m, dt); const ex = o.x - m.x, ey = o.y - m.y, d = hyp(ex, ey) || 1; m.dir = w2dir(ex, ey);
  if (d > 1.1) { m.grdA = 0; const sp = m.spd * (m.slow > 0 ? .55 : 1); if (m.slow > 0) m.slow -= dt; move(m, ex / d * sp * dt, ey / d * sp * dt); m.an = 'move'; separate(m); }
  else { m.grdA = 1; m.an = Math.sin(G.t * 9 + m.id * 9) > 0 ? 'atk' : 'idle'; m.hitDone = 1; if (o.ht !== G.t) { o.ht = G.t; o.hf = 0; } const a = Math.min(dt * (m.elite ? 6 : 3), dt * 12 / (1 + (o.fl || 0) * .5) - o.hf); if (a > 0) { o.hp -= a; o.hf += a; } /* 한꺼번에 몰려도 1초에 12까지(전엔 5초 만에 쓰러졌음) */ o.hit = G.t; if (Math.random() < dt * 3) G.parts.push({ k: 'chip', x: o.x + rnd(-.3, .3), y: o.y + rnd(-.3, .3), z: 20, vx: rnd(-1, 1), vy: rnd(-1, 1), vz: rnd(60, 140), t: 0, life: .6, c: '#8a7050', s: 2.5, rot: 0 }); } }; }
/* 땅이 꺼지기 전에(q11): 녹 왕보풀 + 꺼지는 고리. 고리 밖은 무너져 아프다. 시간이 다 되면 왕보풀이 구름 밑으로 숨는다 */
function grdCrIsl(Wd) { return Wd.islands[Wd.fi[2]] ? Wd.fi[2] : Wd.fi[0]; }
function grdCrumbleTick(dt) { const P = G.P, Wd = G.Wd, E0 = GRD.ev; if (Wd.ch !== 2 || !grdQ('q11') || count('cog') >= 5 && !(E0 && E0.k === 'crumble')) { if (E0 && E0.k === 'crumble' && !grdQ('q11')) GRD.ev = null; return; }
  let o = GRD.o.find(q => q.id === 'cr' && q.wd === Wd); if (!o) { const s = Wd.islands[grdCrIsl(Wd)]; const p = funSpot(s.cx, s.cy, 0, s.r * .35, GRD.o.filter(z => z.wd === Wd)); if (!p) return; o = { k: 'gcr', id: 'cr', wd: Wd, x: p.x, y: p.y, cd: 0 }; GRD.o.push(o); }
  const E = GRD.ev;
  if (!E) { if (hyp(P.x - o.x, P.y - o.y) < 6 && G.t > (o.cd || 0) && !(FUN && FUN.ev) && !P.dead) { const s = Wd.islands[grdCrIsl(Wd)], lv = Math.max(...[].concat(s.lv || [P.lv])) + 1;
      const m = mkMob('rustfluff', o.x, o.y, lv, 2); m.hp = m.mhp = Math.round(m.mhp * 3.2); m.gk = 1.5; m.r *= 1.3; m.xpm = (m.xpm || 1) * 4; m.dmg = m.dmg.map(v => v * 1.2); m.st = 'chase'; m.grdKing = 1; m.kbimm = 1; G.mobs.push(m);
      const pk = { isl: grdCrIsl(Wd), x: o.x + 1, y: o.y + 1, lv: [lv - 1, lv - 1], kinds: ['rustfluff', 'boltpod'], n: 3, ev: 1, chd: 1, grd: 1 }; G.packs.push(pk); spawnPack(pk); for (const q of pk.mobs) q.st = 'chase';
      GRD.ev = { k: 'crumble', o, m, t: 0, dur: 70, R0: 9.5 }; G.cut = { s: '땅이 꺼진다!', c: '#ff9a4a', t: 0, boss: 1 }; say(`${NPCDEF.smith.n}: "저 녀석이야! 톱니를 토해 내게 해!" 땅이 다 꺼지기 전에 70초`, '#ff9a4a'); sfx('slam'); G.shake = Math.max(G.shake, 6); }
    return; }
  if (E.k !== 'crumble') return; E.t += dt; const R = E.R0 - (E.R0 - 3.5) * Math.min(1, E.t / E.dur); E.R = R;
  if (Math.random() < dt * 14) { const a = Math.random() * TAU, rr = R + rnd(0, .8); G.parts.push({ k: 'chip', x: o.x + Math.cos(a) * rr, y: o.y + Math.sin(a) * rr, z: 2, vx: 0, vy: 0, vz: rnd(30, 90), t: 0, life: .7, c: pick(['#8a6a4a', '#6a5038', '#c8a070']), s: rnd(2, 3.5), rot: 0 }); }
  const dP = hyp(P.x - o.x, P.y - o.y); if (!P.dead && dP > R + .3 && dP < R + 5) { E.hurtT = (E.hurtT || 0) - dt; if (E.hurtT <= 0) { E.hurtT = .7; hurtPlayer(P.mhp * .05, null); if (!E.warned) { E.warned = 1; say('발밑이 꺼져요! 고리 안으로!', '#ff9a8a', 1); } } }
  if (E.m.dead) { GRD.ev = null; o.cd = G.t + 9999; const need = 5 - count('cog') - G.drops.filter(d => d.it && d.it.g === 'cog').length; if (need > 0) G.drops.push({ x: E.m.x, y: E.m.y, it: goods('cog', need), t: 0 }); G.cut = { s: '녹 왕보풀이 톱니를 토해 냈어요!', c: '#b6f0a0', t: 0 }; say(`땅이 멈췄어요. 톱니를 주워 ${NPCDEF.smith.n}에게 가요.`, '#ffd166'); grdXp(xpNeed(P.lv) * .1, E.m.x, E.m.y, '시간 안에'); return; }
  if (E.t > E.dur || P.dead) { const m = E.m; if (!m.dead) { m.dead = 1; m.hp = 0; const i = G.mobs.indexOf(m); if (i >= 0) G.mobs.splice(i, 1); } GRD.ev = null; o.cd = G.t + 20; G.packs = G.packs.filter(pk => !pk.grd || pk.mobs.some(q => !q.dead)); G.cut = { s: '녹 왕보풀이 구름 밑으로 숨었어요', c: '#ff9a8a', t: 0 }; say('20초 뒤 다시 올라와요. 이번엔 더 빨리!', '#ffe08a', 1); } }
/* 톱니(q11)는 녹 왕보풀만 토해 냄: 보통 녹 보풀·쇠못 꼬투리가 20%로 떨구던 톱니(ch2Kill)는 걷어 냄(다시 '몇 개 모으기'가 되지 않게) */
{ const f = ch2Kill; ch2Kill = function (m) { const n0 = G.drops.length, r = f.apply(this, arguments); if (grdOn() && !m.grdKing) for (let i = G.drops.length - 1; i >= n0; i--) { const d = G.drops[i]; if (d.it && d.it.g === 'cog') G.drops.splice(i, 1); } return r; }; }
/* 처치: 날리기 일 · 도둑 · 솜씨 보상 · 널빤지 */
{ const f = killMob; killMob = function (m, fell) { const was = m && m.dead, r = f.apply(this, arguments);
  if (m && !was && m.dead && G && G.P) { if (GRD.rec) { const pk = m.pk; grdRec('kill', [G.t, m.t, pk ? (pk.boss ? 'B' : pk.nest ? 'N' : pk.ev ? 'E' : 'O') : '-', m.elite ? 1 : 0, fell ? 1 : 0, G.Wd.ch]); }
    if (!G.run) { for (const id in GRD_TOSS) if (GRD_TOSS[id] === m.t && grdQ(id)) { if (fell) { grdAdd(id); const q = G.P.q[id]; grdTxt(m.x, m.y, `${Math.min(q.n, QUESTS[id].need)}/${QUESTS[id].need}`, '#ffd166'); } else if (G.t - GRD.tip > 14) { GRD.tip = G.t; grdTxt(m.x, m.y, m.t === 'fluff' ? '솜이 흩어졌다가 다시 뭉쳐요… 섬 밖으로!' : '다시 일어나요… 섬 밖으로!', '#ffe08a'); } }
      if (m.grdThief) { GRD.thief = null; const need = 3 - count('hone'); if (need > 0) G.drops.push({ x: m.x, y: m.y, it: goods('hone', need), t: 0 }); G.cut = { s: '숫돌 자루를 되찾았어요!', c: '#b6f0a0', t: 0 }; say(`${NPCDEF.smith.n}에게 숫돌을 가져다줘요.`, '#ffd166'); } }
    if (grdOn()) grdKillPay(m, fell); }
  return r; }; }
/* 날리기 일: 섬 끝 3칸 안에서 마지막 한 대를 맞으면 쓰러지지 않고 끝으로 밀려 떨어짐(레벨이 높아 3연타 전에 죽어 버리는 일 막기) */
{ const f = killMob; killMob = function (m, fell) {
  if (m && !fell && !m.dead && G && G.P && !G.run && !m.D.fly && !m.D.big && !m.elite && !m.sum) for (const id in GRD_TOSS) if (GRD_TOSS[id] === m.t && grdQ(id)) {
    if (m.tossT > G.t) { m.hp = 1; return; }
    const u = edgeDir(m), s = u && tossEdge(m, u[0], u[1]); if (s && s <= 3.2) { m.hp = 1; m.tossT = G.t + 1.5; m.tossS = s; m.tossSk = ''; m.tossU = [u[0], u[1]]; m.kx = u[0] * (s + 1) * 8; m.ky = u[1] * (s + 1) * 8; return; } }
  return f.apply(this, arguments); }; }
function grdKillPay(m, fell) { const P = G.P, D = m.D; if (m.sum || D.summon || m.grdThief) return; const base = (D.xp[0] + D.xp[1] * m.lv) * (m.xpm || 1) * P.xpm;
  if (fell && !D.big) grdXp(base * .6, m.x, m.y, '날림');
  const pk = m.pk; if (pk && !pk.boss && !pk.ev && pk.mobs.length >= 3 && pk.mobs.every(o => o.dead) && !pk.grdPaid) { pk.grdPaid = 1; const sum = pk.mobs.reduce((a, o) => a + (o.D.xp[0] + o.D.xp[1] * o.lv) * (o.xpm || 1), 0) * P.xpm; grdXp(sum * .25, m.x, m.y, '무리 정리');
    if (grdQ('q1') && G.Wd.ch === 1) { const n = Math.min(2, 6 - count('plank') - G.drops.filter(d => d.it && d.it.g === 'plank').length); if (n > 0) { G.drops.push({ x: m.x + .3, y: m.y, it: goods('plank', n), t: 0 }); grdTxt(m.x, m.y - .4, '둥지에 깔린 널빤지!', '#ffe08a'); } } } }
/* 다시 생긴 무리는 보상 다시 */
{ const f = spawnPack; spawnPack = function (pk) { if (pk) pk.grdPaid = 0; return f.apply(this, arguments); }; }
/* 연속 처치 단계 · 바람 엮기 → 경험치 */
{ const f = funKill; funKill = function (m, fell) { const r = f.apply(this, arguments); if (grdOn() && FUN && FUN.st && FUN.st.n >= 5 && FUN_STK.includes(FUN.st.n)) grdXp(xpNeed(G.P.lv) * .006 * (FUN_STK.indexOf(FUN.st.n) + 1) + 2, m.x, m.y, `${FUN.st.n}연속`); return r; }; }
{ const f = weave; weave = function (m, dmg, o) { const k0 = m && m.wvCd, r = f.apply(this, arguments); if (grdOn() && m && m.wvCd !== k0 && m.wvCd > G.t) { const D = m.D; grdXp((D.xp[0] + D.xp[1] * m.lv) * .5 + 1, m.x, m.y - .3, '엮기'); } return r; }; }

/* ---- 2) 무리는 적게, 크게 ---- */
{ const f = spawnAll; spawnAll = function () { const r = f.apply(this, arguments); if (GRD.off || !G || G.run || !G.Wd || G.Wd.ch > 2 || twOn()) return r;
  const byI = {}; for (const pk of G.packs) if (!pk.boss && !pk.nest && !pk.ev && !pk.lead) (byI[pk.isl] || (byI[pk.isl] = [])).push(pk);
  for (const k in byI) byI[k].forEach((pk, i) => { for (const m of pk.mobs) { const j = G.mobs.indexOf(m); if (j >= 0) G.mobs.splice(j, 1); } if (i % 3 === 2) G.packs.splice(G.packs.indexOf(pk), 1); else { pk.n += 1; pk.grdBig = 1; spawnPack(pk); } });
  return r; }; }
/* 1~2장 적 경험치 */
{ const f = mkMob; mkMob = function () { const m = f.apply(this, arguments); if (!GRD.off && G && G.P && !G.run && G.Wd && G.Wd.ch <= 2 && !twOn() && !dgOn()) m.xpm = (m.xpm || 1) * (G.P.lv < 8 ? 1.25 : 1); return m; }; }
{ const f = finishQuest; finishQuest = function (id) { const P = G && G.P, ch = qCh(id), x0 = P && P.xp, l0 = P && P.lv, s0 = P && P.q[id] && P.q[id].s; const r = f.apply(this, arguments);
  if (P && !GRD.off && ch <= 2 && s0 !== 3 && P.q[id] && P.q[id].s === 3) { let d = P.lv === l0 ? P.xp - x0 : xpNeed(l0) - x0 + P.xp; for (let L = l0 + 1; L < P.lv; L++) d += xpNeed(L); if (d > 0) gainXp(Math.round(d * .15)); } return r; }; }

/* ---- 5) 잔일 줄이기 ---- */
const grdAS = P => !GRD.off && (P.flags.grdAS ?? 1);
const grdJunk = (P, it) => !!it && !it.g && !it.u && !it.set && !it.so && !it.lk && it.r <= 1 && !!BASE[it.b] && gearUp(P, it) <= 0;
function grdSalv(P, it, x2, y2) { const s = salvageOf(it); if (!s) return false; const h = P.inv.find(q => q.g === s[0]); if (h) h.n += s[1]; else P.inv.push(goods(s[0], s[1])); if (x2 != null) grdTxt(x2, y2, `분해 → ${GOODS[s[0]].n} ${s[1]}`, '#cfc0a0'); if (GRD.rec) grdRec('autoSalv'); return true; }
{ const f = pickUp; pickUp = function (d) { const was = d && d.got, nom = d && d.nomag, P = G.P;
  if (d && !d.got && d.it && !G.run && grdAS(P) && grdJunk(P, d.it)) { if (GRD.rec) grdRec('pGearJunk'); if (grdSalv(P, d.it, d.x, d.y)) { d.got = 1; sfx('pick'); return; } }
  if (d && !d.got && d.it && !d.it.g && !G.run && grdAS(P) && P.inv.length >= INV_MAX - 1) { const i = P.inv.findIndex(q => grdJunk(P, q)); if (i >= 0) { const it = P.inv.splice(i, 1)[0]; grdSalv(P, it, d.x, d.y); } }
  const r = f.apply(this, arguments);
  if (GRD.rec && d && !was) { if (d.got) { const it = d.it; if (d.gold) grdRec('pGold'); else if (it && it.g) grdRec('pGood'); else if (it) grdRec(gearUp(P, it) > 0 ? 'pGearUp' : 'pGearJunk'); } else if (!nom && d.nomag) grdRec('bagFull'); }
  return r; }; }
/* 보통 적의 잡동사니 장비를 덜: 새로 떨어진 일반·마법 장비 절반쯤을 금화 몇 닢으로 */
{ const f = drops; drops = function (m) { const n0 = G.drops.length, r = f.apply(this, arguments); if (grdOn() && m && !m.elite && !m.D.big && !m.D.mini) for (let i = G.drops.length - 1; i >= n0; i--) { const d = G.drops[i]; if (d.it && !d.it.g && d.it.r <= 1 && !d.it.u && Math.random() < .5) G.drops[i] = { x: d.x, y: d.y, gold: Math.max(1, Math.round(m.lv * 2 * dT().gold)), t: 0 }; } return r; }; }
/* 금화·물약·재료는 멀리서도 끌려옴 */
function grdMagnet(dt) { const P = G.P; if (P.dead) return; for (const d of G.drops) { if (d.got || d.t < .5 || !(d.gold || d.it && d.it.g)) continue; const dd = hyp(d.x - P.x, d.y - P.y); if (dd < 6.5 && dd > .5) { const sp = Math.min(dd, dt * (5 + (6.5 - dd) * 2)); d.x += (P.x - d.x) / dd * sp; d.y += (P.y - d.y) / dd * sp; } } }
/* 가방 창: 저절로 분해 끔/켬 */
{ const f = openPanel; openPanel = function (k) { const r = f.apply(this, arguments); try { if (k === 'inv' && G && G.P && !G.run && !GRD.off) grdBagBtn(); } catch (e) {} return r; }; }
function grdBagBtn() { const P = G.P, h = panel.querySelector('h3'); if (!h || panel.querySelector('.grdas')) return; const b = document.createElement('button'); b.className = 'sk-b grdas'; b.style.cssText = 'margin-left:8px;font-size:12px;padding:2px 8px;vertical-align:middle';
  const lab = () => { b.textContent = grdAS(P) ? '입은 것보다 나쁜 장비 → 분해: 켬' : '입은 것보다 나쁜 장비 → 분해: 끔'; }; lab(); b.title = '지금 낀 것보다 나쁜 일반·마법 장비를 주울 때 바로 분해해 숫돌·아교로 바꿔요';
  b.onclick = e => { e.stopPropagation(); P.flags.grdAS = grdAS(P) ? 0 : 1; lab(); save(); }; h.appendChild(b); }

/* ---- 매 프레임 ---- */
{ const f = update; update = function (dt) { if (DEBUG && window.__sky && !window.__sky.grind) window.__sky.grind = () => ({ GRD, upd: d => update(d), questGoals, qSet, qAvail, interact, near, talk, finishQuest, castSkill, basicAttack, gearUp, equip, autoSlots, count, drink, skList, skFind, wearWhy, canWear, salvageOf, r35Open, walk: (x2, y2) => walk(G.Wd, x2, y2), goChapter, QUESTS, SKILLS, ULT, CLASSES, NPCDEF, calc, closePanel, PANEL: () => PANEL, edgeDir, tossEdge, spOf: typeof spOf === 'function' ? spOf : null });
  if (GRD.bot && !GRD.inBot) return; const r = f.apply(this, arguments);
  if (G && G.P && !G.run && G.Wd && G.Wd.ch <= 2 && !twOn() && !dgOn() && !(G.hitstop > 0)) { try {
    for (const id in GRD_TOSS) { const q = G.P.q[id]; if (q && q.s === 1 && q.n >= QUESTS[id].need) qSet(id, 2); } /* 옛 저장: 이미 센 숫자가 새 목표 수를 넘으면 끝난 것으로 */
    for (const id in GRD_GUARD) { const q = G.P.q[id]; if (q && q.s === 1 && q.n >= 1) qSet(id, 2); }
    grdThiefTick(); grdGuardTick(dt); grdCrumbleTick(dt); if (!GRD.off) grdMagnet(dt); } catch (e) { if (DEBUG) console.warn('grd', e); } }
  return r; }; }
/* 장이 바뀌면 진행 중인 사건은 접는다 */
{ const f = goChapter; goChapter = function () { GRD.ev = null; GRD.thief = null; return f.apply(this, arguments); }; }
/* 목표 자리(지도·화면 끝 화살표) */
{ const f = questGoals; questGoals = function () { const g = f.apply(this, arguments); try { const Wd = G.Wd; if (Wd.ch <= 2 && !G.run) {
  for (const id in GRD_GUARD) if (GRD_GUARD[id].ch === Wd.ch && grdQ(id)) { const o = grdSpot(id); if (o) g.unshift([o.x, o.y]); }
  if (Wd.ch === 2 && grdQ('q11') && count('cog') < 5) { const o = GRD.o.find(q => q.id === 'cr' && q.wd === Wd), s = Wd.islands[grdCrIsl(Wd)]; g.unshift(o ? [o.x, o.y] : [s.cx, s.cy]); }
  if (Wd.ch === 2 && grdQ('q9') && count('chain') < 4) { let b = null, bd = 1e9; for (const m of G.mobs) if (m.t === 'cogkeeper' && !m.dead) { const d = hyp(m.x - G.P.x, m.y - G.P.y); if (d < bd) { bd = d; b = m; } } if (b) g.unshift([b.x, b.y]); } /* 사슬 고리: 다리만 가리키던 화살표가 가장 가까운 톱니 둥지지기도 가리킴 */
  if (GRD.thief && !GRD.thief.dead && G.mobs.includes(GRD.thief)) g.unshift([GRD.thief.x, GRD.thief.y]); } } catch (e) {} return g; }; }
/* 할 일 줄 */
{ const f = questLines; questLines = function () { const L = f.apply(this, arguments), P = G.P; for (const row of L) { const id = Object.keys(GRDQT).find(k => QUESTS[k].n === row[0]); const q = id && P.q[id]; if (!q || q.s !== 1) continue;
  if (GRD_TOSS[id]) row[1] = id === 'q2' ? `보풀이 ${q.n}/${QUESTS[id].need} · 섬 끝에서 밀쳐 내기` : `낫 허수아비 ${q.n}/${QUESTS[id].need} · 섬 끝에서 밀쳐 내기`;
  else if (GRD_GUARD[id]) { const E = GRD.ev; row[1] = E && E.id === id ? `${GRD_GUARD[id].n} 지키기 · ${E.w}/3번째` : `${GRD_GUARD[id].n} 곁으로 가기`; }
  else if (id === 'q4') row[1] = `숫돌 ${Math.min(3, count('hone'))}/3 · 들판의 숫돌 도둑 붙잡기`;
  else if (id === 'q11') { const E = GRD.ev; row[1] = E && E.k === 'crumble' ? `녹 왕보풀 · 땅이 꺼지기까지 ${Math.max(0, Math.ceil(E.dur - E.t))}초` : `톱니 ${Math.min(5, count('cog'))}/5 · 가운데 풍차섬의 녹 왕보풀`; } }
  return L; }; }
/* 그리기: 바람 기둥·풍차(지키기) · 꺼지는 땅 고리 */
{ const f = funSort; funSort = function (L, vis) { f.apply(this, arguments); if (!G || G.run) return; for (const o of GRD.o) if (o.wd === G.Wd && !o.done && o.k === 'gpil' && grdQ(o.q) && vis(o.x, o.y)) L.push([o.x + o.y, 8, o]); }; }
{ const f = funDraw; funDraw = function (o) { if (o && o.k === 'gpil') return grdDrawPil(o); return f.apply(this, arguments); }; }
function grdDrawPil(o) { let [sx, sy] = iso(o.x, o.y); const t = G.t, D = GRD_GUARD[o.q], E = GRD.ev && GRD.ev.o === o ? GRD.ev : null, hit = G.t - (o.hit || -9) < .15; shadow(sx, sy, 24); x.save(); x.translate(sx, sy); x.scale(1.45, 1.45); x.translate(-sx, -sy);
  if (D.ch === 1) { x.fillStyle = hit ? '#fff' : '#d8d2c4'; x.strokeStyle = '#5a5248'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 10, sy - 2); x.lineTo(sx - 7, sy - 58); x.lineTo(sx + 7, sy - 58); x.lineTo(sx + 10, sy - 2); x.closePath(); x.fill(); x.stroke();
    x.save(); for (let i = 0; i < 4; i++) { const u = ((t * 30 + i * 22) % 80) / 80, ph = t * 2.4 + i * 1.6; x.globalAlpha = .6 * (1 - u); x.strokeStyle = '#9fe4ff'; x.lineWidth = 3; x.beginPath(); x.ellipse(sx + Math.sin(ph) * 3, sy - 62 - u * 80, 12, 4, 0, 0, TAU); x.stroke(); } x.restore(); x.globalAlpha = 1; }
  else { x.fillStyle = hit ? '#fff' : '#a8743c'; x.strokeStyle = '#4a3020'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 11, sy - 2); x.lineTo(sx - 7, sy - 52); x.lineTo(sx + 7, sy - 52); x.lineTo(sx + 11, sy - 2); x.closePath(); x.fill(); x.stroke();
    x.save(); x.translate(sx, sy - 52); x.rotate(t * (E ? 1.2 : 2.2)); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = i % 2 ? '#e8d8b0' : '#c8a878'; x.beginPath(); x.moveTo(0, 0); x.lineTo(28, -5); x.lineTo(30, 5); x.closePath(); x.fill(); x.strokeStyle = '#5a3e24'; x.lineWidth = 1.2; x.stroke(); } x.restore(); }
  x.restore(); x.globalAlpha = 1; const sy0 = sy; sy = sy0 - 30;
  if (E) { const w = 46, k = Math.max(0, o.hp / 100); x.fillStyle = 'rgba(20,16,12,.7)'; x.fillRect(sx - w / 2 - 1, sy - 82, w + 2, 7); x.fillStyle = k > .4 ? '#9fe08a' : '#ff8a6a'; x.fillRect(sx - w / 2, sy - 81, w * k, 5); }
  else { const z = sy - 90 + Math.sin(t * 3) * 3; x.font = 'bold 15px system-ui'; x.textAlign = 'center'; x.fillStyle = '#ffd166'; x.strokeStyle = '#3a2a10'; x.lineWidth = 3; x.strokeText('!', sx, z); x.fillText('!', sx, z); } }
function grdGround() { const E = GRD.ev; if (!E || E.k !== 'crumble' || !G || E.o.wd !== G.Wd) return; const o = E.o, R = E.R || E.R0, ring = (r) => { for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, [px, py] = iso(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r); i ? x.lineTo(px, py) : x.moveTo(px, py); } };
  x.save(); x.globalAlpha = .22; x.fillStyle = '#2a1a10'; x.beginPath(); ring(R + 2.4); for (let i = 48; i >= 0; i--) { const a = i / 48 * TAU, [px, py] = iso(o.x + Math.cos(a) * R, o.y + Math.sin(a) * R); x.lineTo(px, py); } x.fill();
  x.globalAlpha = .9; x.strokeStyle = '#ff9a4a'; x.lineWidth = 3; x.setLineDash([10, 7]); x.beginPath(); ring(R); x.stroke(); x.setLineDash([]); x.restore(); x.globalAlpha = 1; }
{ const f = funGround; funGround = function () { f.apply(this, arguments); try { grdGround(); } catch (e) {} }; }
/* 위 가운데 알약: 지키기·꺼지는 땅·도둑 (funHud 줄 아래) */
function grdHud(cw, ch) { if (!G || G.run || G.ci || G.cut && G.cut.t > .02) return; const E = GRD.ev, T = GRD.thief; let s = null, c = '#ffd166', k = 1;
  if (E && E.k === 'guard') { const D = GRD_GUARD[E.id]; s = `${D.n} ${Math.max(0, Math.round(E.o.hp))}% · ${E.w}/3번째`; c = D.c; k = E.o.hp / 100; }
  else if (E && E.k === 'crumble') { s = `녹 왕보풀 · 땅이 꺼지기까지 ${Math.max(0, Math.ceil(E.dur - E.t))}초`; c = '#ff9a4a'; k = 1 - E.t / E.dur; }
  else if (T && !T.dead && G.mobs.includes(T)) { s = `숫돌 도둑 · ${Math.max(0, Math.ceil(T.grdT - G.t))}초`; k = (T.grdT - G.t) / 28; }
  if (!s) return; const P = G.P, S = FUN && FUN.st; let n = 0; if (S && S.n >= 3 && G.t - S.t < 2.5) n++; if (FUN && FUN.ev) n++; if (P.fever > G.t) n++; if (P.fb && P.fb.t > G.t) n++;
  x.save(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); const K = hudK(cw, ch); const y = Math.round(Math.max(86 * K, TOUCH.on ? ch * .2 : 0, (G.hudBandY || 0) + 14 * K)) + n * 28 * K; x.textAlign = 'center'; x.font = `900 ${15 * K}px system-ui`;
  const w = x.measureText(s).width + 26 * K, h = 24 * K, X = cw / 2; rpgPlate(X - w / 2, y - 15 * K, w, h, 8 * K, 0); x.fillStyle = c; x.fillText(s, X, y + 2 * K); x.globalAlpha = .8; x.fillRect(X - w / 2 + 8 * K, y + 5 * K, (w - 16 * K) * Math.max(0, Math.min(1, k)), 2.5 * K); x.globalAlpha = 1; x.restore(); }
{ const f = funHud; funHud = function (cw, ch) { f.apply(this, arguments); try { grdHud(cw, ch); } catch (e) {} }; }

/* ---- 바람 깃털 얻는 곳 (12/8 22:12 시험하는 사람 '바람 깃털은 어디서 모으는 건지?') ----
   1) 깃털이 보이는 곳(소원 칸·하늘 등급·업적)마다 '얻는 곳' 한 줄: 지금 갈 수 있는 곳 + 다음 곳.  2) 1·2장 우두머리(우두머리 보풀·큰 왜가리·삐걱 파수꾼)를 처음 쓰러뜨리면 깃털 1개(P.flags.grdF). */
const GRDF = { fluffking: 1, heron: 2, creaker: 4 };
function grdFthLine(P) { const F = P.flags.grdF || 0, left = Object.keys(GRDF).filter(k => !(F & GRDF[k])).length, now = [];
  if (left) now.push(`1·2장 우두머리 첫 처치(남은 ${left})`); now.push('하루 의뢰 받기(마을 게시판)'); now.push(`어둠 굴 ${DG_FL}층 끝까지`); now.push('업적');
  const nx = P.lv < TW_LV0 ? `바람탑 5층마다(${lvT(TW_LV0)}부터)` : '바람탑 5층마다'; return `얻는 곳: ${now.join(' · ')} — 다음: ${nx} · 엔딩 뒤 하늘 등급`; }
{ const f = killMob; killMob = function (m) { const was = m && m.dead, r = f.apply(this, arguments); try { const P = G && G.P, b = m && GRDF[m.t];
  if (b && P && !was && m.dead && !G.run && !(P.flags.grdF & b)) { P.flags.grdF = (P.flags.grdF || 0) | b; fthAdd(1, 1); setTimeout(() => { if (!G || G.P !== P) return; r37Toast('🪶', '바람 깃털 +1', '도감에서 갖고 싶은 전해진 장비에 소원을 걸 때 써요'); }, 2600); } } catch (e) {} return r; }; }
{ const f = r37Post; r37Post = function () { const r = f.apply(this, arguments); try { const P = G && G.P; if (P && panel) for (const el of panel.querySelectorAll('.r37fth, .r37wt')) { if (el.nextElementSibling && el.nextElementSibling.classList.contains('grdfw')) continue; const s = grdFthLine(P); el.title = s; el.insertAdjacentHTML('afterend', `<small class="grdfw" style="display:block;color:#8a7458;font-size:11.5px;margin:0 0 4px">${esc(s)}</small>`); } } catch (e) {} return r; }; }

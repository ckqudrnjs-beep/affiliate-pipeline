// 정예 기운과 갈래 버팀(12/6 2차 평가 '전투에서 전술을 바꿀 이유가 없다').
// 기운: 무리 우두머리가 두르면 무리 전체가 세져요(우두머리를 먼저 잡으면 풀려요). 버팀: 정예 일부는 한 갈래 스킬 피해를 60% 덜 받아요.
const AURA = { haste: ['질풍 기운', '#7fd1ff'], fury: ['성난 기운', '#ff6a4a'], mend: ['되살림 기운', '#8ad86a'] };
function auraPack(pk) { if (!pk.mobs || !pk.mobs.length || pk.boss || pk.ev) return; const L = pk.mobs.find(m => m.elite) || null;
  for (const m of pk.mobs) if (m.elite && Math.random() < .45) m.rb = ri(0, 2);
  const lv = pk.lv ? pk.lv[0] : 1; if (pk.mobs.length < 2 || !(L ? Math.random() < .5 : lv >= 8 && Math.random() < .07)) return;
  const k = pick(Object.keys(AURA)), A = L || pk.mobs[0]; pk.au = k; pk.auL = A; A.auL = 1;
  for (const m of pk.mobs) { if (k === 'haste') { m.spd *= 1.22; m.cdm = (m.cdm || 1) * .85; } if (k === 'fury') m.dmg = m.dmg.map(v => v * 1.25); } }
function auraOff(pk) { const k = pk.au; pk.au = null; for (const m of pk.mobs) { if (m.dead) continue; if (k === 'haste') { m.spd /= 1.22; m.cdm = (m.cdm || 1) / .85; } if (k === 'fury') m.dmg = m.dmg.map(v => v / 1.25); }
  const m = pk.auL; G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: `${AURA[k][0]} 풀림`, c: AURA[k][1], pop: 1 }); sfx('dodge'); }
function auraTick(dt) { if (!G || !G.packs) return; for (const pk of G.packs) { if (!pk.au || !pk.mobs) continue; const L = pk.auL;
  if (!L || L.dead) { auraOff(pk); continue; }
  if (!pk.auTold && pk.mobs.some(m => !m.dead && m.st !== 'idle')) { pk.auTold = 1; G.txt.push({ x: L.x, y: L.y, z: 3.1, t: 0, s: `${AURA[pk.au][0]} · 우두머리를 먼저!`, c: AURA[pk.au][1], pop: 1 }); }
  if (pk.au === 'mend') for (const m of pk.mobs) if (!m.dead && m.hp < m.mhp) m.hp = Math.min(m.mhp, m.hp + m.mhp * .025 * dt); }
  for (const m of G.mobs) if (m.rb != null && !m.rbTold && !m.dead && m.st !== 'idle') { m.rbTold = 1; const B = BRANCH[G.P.cls]; if (B) G.txt.push({ x: m.x, y: m.y, z: 2.8, t: 0, s: `${B[m.rb]} 스킬에 강해요`, c: '#c8c0b0', pop: 1 }); } }
// 버팀: hitMob에서 부른다
function auraResist(m, sk, dmg) { if (m.rb == null || !sk || sk.br !== m.rb) return dmg; if (!m.rbT || G.t - m.rbT > 1.5) { m.rbT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '버팀!', c: '#a8a8b8', pop: 1 }); } return Math.max(1, Math.round(dmg * .4)); }
// 바닥: 기운 두른 무리는 발밑에 색 고리, 버티는 적은 회색 방패 테
function auraGround() { if (!G || !G.packs) return; x.save();
  for (const pk of G.packs) { if (!pk.au || !pk.mobs) continue; const c = AURA[pk.au][1], pu = .5 + .5 * Math.sin(G.t * 4);
    for (const m of pk.mobs) { if (m.dead) continue; const [sx, sy] = iso(m.x, m.y), L = m === pk.auL; x.globalAlpha = (L ? .75 : .45) + pu * .2; x.strokeStyle = c; x.lineWidth = L ? 3 : 2; x.beginPath(); x.ellipse(sx, sy, L ? 30 : 20, L ? 15 : 10, 0, 0, TAU); x.stroke(); } }
  for (const m of G.mobs) { if (m.dead || m.rb == null) continue; const [sx, sy] = iso(m.x, m.y); x.globalAlpha = .7; x.strokeStyle = '#d8d8e8'; x.lineWidth = 2.5; x.setLineDash([4, 4]); x.beginPath(); x.ellipse(sx, sy, 24, 12, 0, 0, TAU); x.stroke(); x.setLineDash([]); }
  x.restore(); }
// 스킬 20레벨로 바뀐 날(12/6) 예전 저장은 스킬 점수를 한 번 무료로 돌려준다(다시 나누기 무료 1번은 그대로 남겨 둠)
function skMigrate(P) { P.flags.sk20 = 1; let n = treeSpent(P); for (const k in P.sk) n += P.sk[k]; n -= 1; if (n <= 0) return; const st = CLS_START[P.cls][2];
  P.tree = {}; P.sk = { [st]: 1 }; P.fork = {}; P.fork2 = {}; P.cdx = {}; P.skp += n; P.slots = P.slots.map(x2 => x2 === 'ult' ? 'ult' : null); autoSlots(P); calc(P); save();
  setTimeout(() => say(`스킬이 20레벨까지 오르도록 바뀌어서 스킬 점수 ${n}점을 돌려 드렸어요. 기술(S)에서 다시 찍어 주세요`, '#ffd166'), 1500); }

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
function auraTick(dt) { if (!G || !G.packs) return; roleTick(dt); for (const pk of G.packs) { if (!pk.au || !pk.mobs) continue; const L = pk.auL;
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
// 적 역할(12/6 3차 평가 '누구부터 잡을지 고민할 거리'): 같은 그림의 적에게 역할을 붙여요.
// 무당: 6초마다 쓰러진 동료 하나를 일으켜요. 부름꾼: 7초마다 작은 졸개 둘을 불러요(최대 6). 방패병: 공격하지 않을 때 받는 피해 -70%(기절·공격 중엔 그대로).
const ROLE = { shaman: ['무당', '#c08aff'], summ: ['부름꾼', '#ffb04a'], shield: ['방패병', '#c8c0b0'] };
function rolePack(pk) { if (!pk.mobs || pk.mobs.length < 3 || pk.boss || pk.ev) return; const lv = pk.lv ? pk.lv[0] : 1; if (lv < 5 || Math.random() > .25) return;
  const c = pk.mobs.filter(m => !m.elite && !m.D.big && !m.D.mini && !m.carry); if (!c.length) return; const m = pick(c), k = pick(Object.keys(ROLE)); m.role = k; m.rt = k === 'shaman' ? 6 : 7;
  if (k === 'shield') { m.hp = m.mhp = Math.round(m.mhp * 1.3); } if (k === 'summ' || k === 'shaman') { m.hp = m.mhp = Math.round(m.mhp * .85); m.xpm = (m.xpm || 1) * 2; } }
function roleSpawn(src, t, x2, y2, lv, k) { const pk = src.pk; const m = mkMob(t, x2, y2, Math.max(1, lv), 0); m.hp = m.mhp = Math.max(1, Math.round(m.mhp * k)); m.sum = 1; m.xpm = .25; m.st = 'chase'; m.pk = pk; if (src.tw) { m.tw = 1; m.hx = src.hx; m.hy = src.hy; } if (pk) { pk.mobs.push(m); } G.mobs.push(m); G.fx.push({ k: 'ring', x: x2, y: y2, r: .9, t: 0, life: .4, c: ROLE[src.role][1] }); return m; }
function roleTick(dt) { for (const m of G.mobs) { if (!m.role || m.dead || m.st === 'idle' || m.stun > 0) continue; if ((m.rt -= dt) > 0) continue;
  if (m.role === 'shaman') { m.rt = 6; const pk = m.pk, d = pk && pk.mobs.find(q => q.dead && !q.rev && !q.sum && q !== m && hyp(q.x - m.x, q.y - m.y) < 5); if (d) { d.rev = 1; roleSpawn(m, d.t, d.x, d.y, d.lv, .5); G.txt.push({ x: m.x, y: m.y, z: 2.6, t: 0, s: '일어나라!', c: ROLE.shaman[1], pop: 1 }); sfx('ench'); } }
  else if (m.role === 'summ') { m.rt = 7; const n = G.mobs.filter(q => q.sum && !q.dead && q.pk === m.pk).length; if (n < 6) { for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 1.2, y2 = m.y + Math.sin(a) * 1.2; if (walk(G.Wd, x2, y2)) roleSpawn(m, m.t, x2, y2, m.lv - 1, .4); } G.txt.push({ x: m.x, y: m.y, z: 2.6, t: 0, s: '불러라!', c: ROLE.summ[1], pop: 1 }); } } } }
function roleBlock(m, dmg) { if (m.role !== 'shield' || m.stun > 0 || m.an === 'atk') return dmg; if (!m.blT || G.t - m.blT > 1.2) { m.blT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '방패!', c: '#c8c0b0', pop: 1 }); } return Math.max(1, Math.round(dmg * .3)); }
function roleGround() { x.save(); x.font = '800 10px system-ui'; x.textAlign = 'center'; for (const m of G.mobs) { if (!m.role || m.dead) continue; const [sx, sy] = iso(m.x, m.y), R = ROLE[m.role], w = x.measureText(R[0]).width + 8;
  x.globalAlpha = .9; x.fillStyle = 'rgba(20,16,24,.75)'; x.fillRect(sx - w / 2, sy + 8, w, 13); x.fillStyle = R[1]; x.fillText(R[0], sx, sy + 18); } x.restore(); }

/* 4zzt-crowd.js — 무리 목표 칸의 잔챙이(12/9 r43 '한 화면에 적 2~4마리뿐' + BK '숫자만 많으면 지루, 스토리 라인대로').
   센 적 수(rn3Wave의 cap)는 그대로 두고, 한 대에 날아가는 '잔챙이' 무리를 물결마다 더 붙인다.
   잔챙이: 떼(swarm) 몸에 체력 .4배, 피해 .5배, 경험치 .35배, 조금 작게. 날리기 대상이 늘어 여러 마리 날리기가 자주 난다.
   #skydebug-crowdoff 로 끔. */
const CRW = { off: /crowdoff/.test(location.hash), HP: .4, DMG: .5, XP: .35, OBJ: new Set(['herd', 'knock', 'crumble']) }; /* BK 12/9 '적 숫자만 많으면 지루하다, 스토리 라인대로': 모든 싸움이 아니라 목표가 무리를 부르는 칸(몰이·날려 떨어뜨리기·무너지는 섬)에서만 */
function crwCap(S, boss) { return boss ? 3 + S.f : 6 + S.f * 2; }
function crwSpawn() { const R = RN.room, S = RN.S; if (!R || !S || !R.obj || !CRW.OBJ.has(R.obj.k)) return; const F = RN_FL[S.f], boss = R.k === 'boss';
  const fod = () => G.mobs.filter(m => !m.dead && m.fod).length, cap = crwCap(S, boss); let want = Math.min(cap - fod(), R.wave === 1 ? 5 + S.f : 3 + S.f);
  for (let g = 0; g < 3 && want > 0; g++) { const p = rnSpawnAt(4.5, 8.5); if (!p) continue; const k = Math.min(want, ri(3, 4));
    for (let j = 0; j < k; j++) { const q = j ? [p[0] + rnd(-.7, .7), p[1] + rnd(-.7, .7)] : p; if (j && !canAt({ r: .3 }, q[0], q[1])) continue;
      const m = rn2Mob('swarm', q, F, S.f, 0); m.fod = 1; m.hp = m.mhp = Math.max(1, Math.round(m.mhp * CRW.HP)); m.dmg = m.dmg.map(v => v * CRW.DMG); m.xpm = (m.xpm || 1) * CRW.XP; m.r = (m.r || .3) * .9; m.cd = rnd(.6, 1.6); want--; } } }
{ const f = rnWave; rnWave = function () { const r = f.apply(this, arguments); if (!CRW.off && typeof rn3On === 'function' && rn3On()) crwSpawn(); return r; }; }

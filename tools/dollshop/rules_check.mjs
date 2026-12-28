// 얼음! 인형가게 규칙 지킬 것 검사(12/28 기획 2판). 쓰기: sh tools/dollshop/sync.sh 뒤 node tools/dollshop/rules_check.mjs
//   1 별 문턱: 1 ≤ 문 개수 < 별 2개 문턱 ≤ 전부, 1판은 3·4·5
//   2 들키면: 문 개수를 넘긴 금빛(욕심) 사탕만 주인이 먹어 그 판에서 없어지고, 나머지는 제자리로. 오늘의 가게는 먹지 않음
//   3 빛이 오기 전에 가만히 서 있던 인형은 사탕을 전부 이고 있어도 들키지 않음(판 40개, 주인이 다니는 길 위에 세워 둠)
//   4 벽 카메라는 코앞이라도 비추는 쪽만 빛남(12/28: 카메라에 0.2 m 안으로 붙으면 빛이 안 닿는 뒤쪽에서도 늘 들켰음). 주인·로봇에 닿으면 들키는 것은 그대로
import * as S from './sim.mjs';
const DT = 1 / 60, STILL = { x: 0, z: 0 }, bad = [];
const ok = (c, m) => { if (!c) bad.push(m); };
const hold = (g, k) => { const p = g.p; p.carried = g.items.splice(0, k); p.carry = p.carried.length; };
const put = (g, x, z) => { const p = g.p; p.x = x; p.z = z; p.vx = p.vz = p.wx = p.wz = p.wvx = p.wvz = 0; p.still = true; p.lastMove = -9; };
const free = (g, x, z) => x > g.x0 + .6 && x < g.x1 - .6 && z > g.z0 + .6 && z < g.z1 - .6 && !g.blocks.some(b => Math.abs(x - b.x) < b.w / 2 + .45 && Math.abs(z - b.z) < b.d / 2 + .45);

// 1 별 문턱
for (let n = 1; n <= 40; n++) { const g = S.newGame(n, 7);
  ok(g.need >= 1 && g.need < g.star2 && g.star2 <= g.total, `${n}판 별 문턱 ${g.need}/${g.star2}/${g.total}`);
  ok(S.starsFor(g, g.need - 1) === 0 && S.starsFor(g, g.need) === 1 && S.starsFor(g, g.star2) === 2 && S.starsFor(g, g.total) === 3 && (g.star2 - 1 < g.need || S.starsFor(g, g.star2 - 1) === 1), `${n}판 별 계산`); }
{ const g = S.newGame(1, 7); ok(g.need === 3 && g.star2 === 4 && g.total === 5, `1판은 3·4·5 여야 함: ${g.need}/${g.star2}/${g.total}`); }

// 2 들키면 금빛 사탕만 없어짐
for (const n of [1, 12, 25, 35]) { const g = S.newGame(n, 7), G0 = g.guards[0], tot = g.total; hold(g, tot); S.step(g, STILL, DT); ok(g.open, `${n}판 사탕을 다 이면 문이 열려야 함`);
  let i = 0; for (; i < 60 * 30 && !g.stats.caught; i++) { const L = G0.L; put(g, L.x + Math.sin(L.dir) * 1.6, L.z + Math.cos(L.dir) * 1.6); g.p.still = false; g.p.vx = 2; S.step(g, { x: 1, z: 0 }, DT); } // 주인 코앞 빛 속에서 계속 움직임
  ok(g.stats.caught === 1, `${n}판 빛 속에서 움직였는데 안 들킴`);
  ok(g.eaten === tot - g.need && g.left === g.need && g.items.length === g.need && g.lives === S.CFG.lives - 1 && !g.open && g.p.carry === 0, `${n}판 들킨 뒤: 먹힌 ${g.eaten}(${tot - g.need}) 남은 ${g.left}(${g.need}) 바닥 ${g.items.length} 목숨 ${g.lives} 문 ${g.open}`);
  ok(S.starsFor(g, g.left) === 1, `${n}판 금빛 사탕을 다 먹힌 뒤 받을 수 있는 별은 1개`); }
{ const g = S.newGame(0, 7), G0 = g.guards[0]; hold(g, 5); let i = 0; for (; i < 60 * 30 && !g.stats.caught; i++) { const L = G0.L; put(g, L.x + Math.sin(L.dir) * 1.6, L.z + Math.cos(L.dir) * 1.6); g.p.still = false; g.p.vx = 2; S.step(g, { x: 1, z: 0 }, DT); }
  ok(g.stats.caught === 1 && g.eaten === 0, `오늘의 가게는 주인이 사탕을 먹지 않음(먹힌 ${g.eaten})`); }

// 3 미리 멈춰 있으면 안전: 주인 길 위 여러 곳에 사탕을 전부 인 채 40초씩 가만히
let lit = 0, runs = 0;
for (let n = 1; n <= 40; n++) { const lv = S.levelOf(n), pts = [];
  for (const gd of lv.g) for (const q of gd.p) pts.push([q[0], q[1]], [q[0] + .8, q[1]], [q[0], q[1] + .8]);
  for (const [x, z] of pts) { const g = S.newGame(n, 11); if (!free(g, x, z) || Math.hypot(x - g.door.x, z - g.door.z) < 1.6) continue;
    hold(g, g.total); put(g, x, z); runs++;
    for (let i = 0; i < 60 * 40 && !g.over; i++) { S.step(g, STILL, DT); if (g.p.litBy) lit++; }
    ok(g.stats.caught === 0, `${n}판 (${x},${z}) 가만히 서 있었는데 들킴 ${g.stats.caught}번`); } }
ok(runs > 150 && lit > 60 * 200, `3번 검사가 빛을 충분히 못 받음(자리 ${runs}곳, 빛 받은 시간 ${(lit / 60).toFixed(0)}초)`);

// 4 벽 카메라 코앞: 비추는 쪽만 빛남. 주인에게 닿으면(0.2 m 안) 어느 쪽이든 빛남
let camN = 0;
for (let n = 1; n <= 40; n++) { const g = S.newGame(n, 7);
  for (const c of g.cams) { camN++; const L = c.L;
    for (const dir of [c.base - c.amp, c.base, c.base + c.amp]) { L.dir = dir;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = L.x + Math.sin(a) * .15, z = L.z + Math.cos(a) * .15, da = Math.abs(Math.atan2(Math.sin(a - dir), Math.cos(a - dir)));
        if (da > L.half + .02) ok(!S.lit(g, L, x, z), `${n}판 카메라 (${L.x},${L.z}) 가 비추지 않는 쪽 코앞에서 빛남`); } } }
  if (n === 1) { const L = g.guards[0].L; ok(S.lit(g, L, L.x - Math.sin(L.dir) * .15, L.z - Math.cos(L.dir) * .15), '주인 등 뒤라도 닿을 만큼 가까우면 들켜야 함'); } }
ok(camN >= 10, `카메라가 너무 적음(${camN}대)`);

if (bad.length) { console.log(bad.join('\n')); console.log(`규칙 검사 실패 ${bad.length}건`); process.exit(1); }
console.log(`규칙 검사 통과: 별 문턱 40판, 들킴 5판, 가만히 서 있기 ${runs}곳(빛 받은 시간 ${(lit / 60).toFixed(0)}초), 카메라 ${camN}대 코앞`);

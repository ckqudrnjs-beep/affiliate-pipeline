// 공략 글(playground/guides/dollshop.md) 표의 숫자를 지금 규칙으로 다시 잼. 쓰기: sh tools/dollshop/sync.sh 뒤 node tools/dollshop/guide_numbers.mjs
//   빛이 닿고 t초 뒤 손을 뗐을 때 남는 의심(사탕 n개, 문 개수 3) · 빛 속에서 계속 움직이면 들키기까지 · 사탕 수마다 걷는 빠르기와 얼음이 되기까지
import * as S from './sim.mjs';
const DT = 1 / 60;
function run(carry, rel, runMode = false, sus0 = 0) {
  const g = S.newGame(1, 7); g.guards = []; g.robo = null; g.cams = []; g.blocks = []; g.items = []; g.x0 = -40; g.x1 = 40; g.z0 = -20; g.z1 = 20; g.door = { x: 39, z: 19 }; g.need = 3; g.total = 12; g.star2 = 9;
  const p = g.p; p.x = -30; p.z = 0; p.carry = carry; p.carried = Array.from({ length: carry }, (_, i) => ({ x: 0, z: 0, hx: 0, hz: 0, id: i })); g.open = carry >= 3; g.sus = sus0;
  const cam = { x: 0, z: 0, base: 0, amp: 0, spd: 0, L: { on: false, x: 0, z: 0, dir: 0, range: 1e3, half: 3.1 } }; g.cams.push(cam);
  for (let i = 0; i < 120; i++) S.step(g, { x: 1, z: 0, run: runMode }, DT); // 다 속도가 붙을 때까지
  g.sus = sus0; cam.L.x = p.x - 50; cam.L.z = p.z; cam.L.dir = Math.PI / 2; cam.L.on = true; let t = 0;
  for (let i = 0; i < 60 * 6 && !g.stats.caught; i++) { const push = t < rel - 1e-9; S.step(g, push ? { x: 1, z: 0, run: runMode } : { x: 0, z: 0 }, DT); t += DT; if (!push && g.p.still && !g.p.entry) break; }
  return g.stats.caught ? '들킴' : g.sus.toFixed(2);
}
for (const runMode of [false, true]) { console.log(runMode ? '달리던 중' : '걷던 중');
  for (const c of [0, 3, 4, 5, 6]) console.log(`  사탕 ${c}개(금빛 ${Math.max(0, c - 3)}개): ` + [.1, .2, .3, .4, .5, .6, .7, .8].map(r => `${r}초 ${run(c, r, runMode)}`).join(' · ')); }
console.log('--- 세밀');
for (const runMode of [false, true]) console.log((runMode ? '달리던 중' : '걷던 중') + ' 사탕 0개: ' + [.1, .3, .5, .6, .7, .75, .8, .85, .9, 1].map(r => `${r}초 ${run(0, r, runMode)}`).join(' · '));
// 빛 속에서 계속 움직이면 들키기까지
function keep(carry, runMode, fromStill) {
  const g = S.newGame(1, 7); g.guards = []; g.robo = null; g.cams = []; g.blocks = []; g.items = []; g.x0 = -40; g.x1 = 40; g.z0 = -20; g.z1 = 20; g.door = { x: 39, z: 19 }; g.need = 3; g.total = 12; g.star2 = 9;
  const p = g.p; p.x = -30; p.z = 0; p.carry = carry; p.carried = Array.from({ length: carry }, (_, i) => ({ x: 0, z: 0, hx: 0, hz: 0, id: i })); g.open = carry >= 3;
  const cam = { x: 0, z: 0, base: 0, amp: 0, spd: 0, L: { on: false, x: -90, z: 0, dir: Math.PI / 2, range: 1e3, half: 3.1 } }; g.cams.push(cam);
  if (!fromStill) for (let i = 0; i < 120; i++) S.step(g, { x: 1, z: 0, run: runMode }, DT);
  cam.L.on = true; if (fromStill) for (let i = 0; i < 30; i++) S.step(g, { x: 0, z: 0 }, DT);
  let t = 0; for (let i = 0; i < 600 && !g.stats.caught; i++) { S.step(g, { x: 1, z: 0, run: runMode }, DT); t += DT; } return t.toFixed(2);
}
console.log('빛 속 얼음을 풀고 달림', keep(0, true, true), '걸음', keep(0, false, true), '· 빛이 닿았는데 계속 달림', keep(0, true, false), '걸음', keep(0, false, false));
// 손을 떼고 얼음이 되기까지(걷다가)
for (const c of [0, 2, 4, 6, 8, 10]) { const g = S.newGame(1, 7); g.guards = []; g.robo = null; g.cams = []; g.blocks = []; g.items = []; g.x0 = -40; g.x1 = 40; g.z0 = -20; g.z1 = 20; g.door = null; const p = g.p; p.x = -30; p.z = 0; p.carry = c;
  for (let i = 0; i < 180; i++) S.step(g, { x: 1, z: 0 }, DT); const v = p.v; let t = 0; for (let i = 0; i < 300 && !p.still; i++) { S.step(g, { x: 0, z: 0 }, DT); t += DT; } console.log(`사탕 ${c}개: 걷는 빠르기 ${(v / S.CFG.walk * 100).toFixed(0)}% · 얼음까지 ${t.toFixed(2)}초`); }

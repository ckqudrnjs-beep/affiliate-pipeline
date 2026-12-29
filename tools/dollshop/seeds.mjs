// 판마다 씨앗 하나를 고른다(기획 3판): 후보 8개 가운데 '처음 하는 손이 문만 열고 나가면 통과'가 되고, 익숙한 손의 ★★★ 비율이 가운데인 것(미끼 판은 30~50% 안에서 가장 가까운 것).
//   node tools/dollshop/seeds.mjs [손 씨앗 수=24] [첫 판=1] [끝 판=40]   → 판, 고른 씨앗, 후보마다 [★★★ 비율, 문만 통과율]
import * as S from './sim.mjs'; import { play } from './bot_human.mjs'; import { BAIT } from './bait.mjs';
const N = +process.argv[2] || 24, A = +process.argv[3] || 1, B = +process.argv[4] || 40;
for (let n = A; n <= B; n++) {
  const lv = S.levelOf(n); if (!lv.g.some(g => g.back || g.graph) && !lv.fastAt) { console.log(JSON.stringify([n, 0])); continue; }
  const c = []; for (let s = 1; s <= 8; s++) { let a = 0, d = 0; for (let i = 1; i <= N; i++) { a += play('mid', n, i * 91, { pol: 'all', maxT: 200, g0: S.newGame(n, s) }).stars === 3 ? 1 : 0; d += play('first', n, i * 57, { pol: 'door', maxT: 200, g0: S.newGame(n, s) }).win; } c.push([s, +(a / N).toFixed(2), +(d / N).toFixed(2)]); }
  const med = c.map(x => x[1]).sort((x, y) => x - y)[4], want = BAIT.includes(n) ? Math.max(.33, Math.min(.47, med)) : med;
  const ok = c.filter(x => x[2] >= .9), P = (ok.length ? ok : c).slice().sort((x, y) => (ok.length ? 0 : y[2] - x[2]) || Math.abs(x[1] - want) - Math.abs(y[1] - want) || y[2] - x[2]);
  console.log(JSON.stringify([n, P[0][0], P[0][1], P[0][2], BAIT.includes(n) ? '미끼' : '', c.map(x => x[1] + '/' + x[2]).join(' ')]));
}

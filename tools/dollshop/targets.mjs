// 목표 시간 세 단계(기획 3판). 잣대: 익숙한 손이 ★★★ 한 판 가운데 둘째 목표를 40~60%, 셋째를 5~20% 넘음. 첫째 = 처음 하는 손의 ★★★ 가운데값(둘째보다 0.5초 이상 느릴 때만, 아니면 익숙한 손의 느린 10%).
// 0.5초 단위라 차이가 0.5초 미만이면 합침(셋째를 남김). 안 멈추고 달리는 손(noStop)의 ★★★ 도 같이 셈: 빛을 안 피하는 손(first)·피하는 손(mid)
//   node tools/dollshop/targets.mjs [손 씨앗 수=80] [첫 판=1] [끝 판=40]  → 판마다 한 줄 JSON
import { newGame } from './sim.mjs'; import { play } from './bot_human.mjs';
const N = +process.argv[2] || 80, A = +process.argv[3] || 1, B = +process.argv[4] || 40;
for (let n = A; n <= B; n++) {
  const run = (k, m, o = {}) => { const r = []; for (let i = 1; i <= m; i++) { const x = play(k, n, i * 91, { pol: 'all', maxT: 200, g0: newGame(n), ...o }); if (x.stars === 3) r.push(x.t); } return r.sort((a, b) => a - b); };
  const m = run('mid', N), f = run('first', N), hit = v => m.filter(x => x <= v).length / m.length;
  let c = []; for (let v = Math.floor(m[0] * 2) / 2; v <= m[m.length - 1] + .5; v += .5) c.push([v, hit(v)]);
  const pick = (w, lo, hi) => { const I = c.filter(x => x[1] >= lo && x[1] <= hi); return (I.length ? I : c.filter(x => x[1] > 0)).slice().sort((x, y) => Math.abs(x[1] - w) - Math.abs(y[1] - w))[0][0]; };
  const t3 = pick(.12, .05, .2), t2 = pick(.5, .4, .6), fm = f.length ? f[f.length >> 1] : 0, t1 = Math.round((fm >= t2 + .5 ? fm : m[Math.floor(m.length * .9)]) * 2) / 2;
  const t = [t1, t2, t3].filter((v, i, a) => i === 2 || v >= a[i + 1] + .5), z = ['first', 'mid'].map(k => run(k, 24, { noStop: 1 }).length);
  console.log(JSON.stringify([n, t, { m: m.length, f: f.length, h2: +hit(t2).toFixed(2), h3: +hit(t3).toFixed(2), z }]));
}

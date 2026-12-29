// node tools/jaengban/ghosts.mjs [맵…] : 연습 그림자(컴퓨터가 달린 기록)를 맵마다 넷(정식·단골·베테랑·달인) 만들어 playground/static/jaengban-app/gh/<맵>.json 에 쓴다.
// 길(maps.js)이나 달리는 규칙(sim.js)을 고치면 다시 돌린다. 사람 흉내 봇(bot.mjs)이 등급 기준 바로 안쪽으로 들어온 판만 고른다. tests/test_jaengban_keep.py 가 길과 짝이 맞는지 본다
import { writeFileSync, mkdirSync } from 'node:fs';
import { LV, human } from './bot.mjs'; import { seeded } from './bot_base.mjs';
const A = new URL('../../playground/static/jaengban-app/', import.meta.url), S = await import(new URL('sim.js', A)), { cutOf, roadSig } = await import(new URL('road.js', A));
const { encode } = await import(new URL('ghosts.js', A));
const L4 = [LV.처음, LV.초보, LV.중수, LV.고수], mix = q => { const i = Math.min(2, Math.floor(q)), f = q - i, o = {}; for (const k in L4[i + 1]) { const a = L4[i][k], b = L4[i + 1][k]; o[k] = typeof b === 'number' ? (typeof a === 'number' ? a + (b - a) * f : b) : b; } return o; };
function run(T, L, seed) {
  const R = S.newRace(T, seeded(5)), b = human(S, T, L, seeded(seed)), p = []; let n = 0; R.tower = true;
  for (let i = 0; i < 60 * 150; i++) { if (i === 60) R.go = true; S.step(R, b(R), 1 / 60); R.ev.length = 0; const k = R.karts[0]; if (R.go) { if (!k.fin && n % 6 === 0) p.push(Math.round(k.x * 20), Math.round(k.z * 20), Math.round((k.yg + k.y) * 20), Math.round(k.h * 100)); n++; } if (k.fin) return { t: k.fin, p, sp: k.spilled }; }
  return { t: 999, p, sp: 9 };
}
mkdirSync(new URL('gh/', A), { recursive: true });
S.COURSES.forEach((co, i) => {
  if (process.argv.length > 2 && !process.argv.includes(co.id)) return; const T = S.buildTrack(co), out = [];
  for (let g = 1; g < 5; g++) {
    const c = cutOf(co, g); let best = null, lo = 0, hi = 3; // 등급마다 알맞은 솜씨를 반씩 좁혀 찾고, 기준보다 0~1.2% 빠른 판을 고른다
    for (let z = 0; z < 160; z++) { const q = z < 60 ? [0, .5, 1, 1.5, 2, 2.5, 2.8, 3][z % 8] : Math.max(0, Math.min(3, best.q + ((z * 37) % 21 - 10) / 25)), r = run(T, mix(q), 901 + z * 71 + g * 7), e = r.t <= c ? (c - r.t) / c : 1 + (r.t - c); if (!best || e < best.e) best = { e, q, ...r }; if (best.e < .004) break; }
    if (best.t > c || best.e > .02) console.log('!! 못 맞춤', co.id, g, c, best.t.toFixed(2)); out.push([Math.round(best.t * 100) / 100, encode(best.p)]);
  }
  writeFileSync(new URL('gh/' + co.id + '.json', A), JSON.stringify({ g: roadSig(co), v: out })); console.log(co.id, out.map((o, j) => o[0] + '/' + cutOf(co, j + 1)).join('  '), JSON.stringify(out).length);
});

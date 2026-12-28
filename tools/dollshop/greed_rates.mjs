// 욕심 고민이 있는지 재기(12/28 기획 2판의 통과 잣대). 10판 묶음마다 별 평균(통과율 · 들킨 횟수 · 서 있는 시간 비율).
//   node tools/dollshop/greed_rates.mjs [씨앗 수=20]
//   숫자를 바꿔 보며 잴 때(파일은 안 고침): GK=0.3 GF=0.2 NEED=17:6,20:7 ROWS=dumb,mid V=1 node tools/dollshop/greed_rates.mjs 20
//     GK = CFG.greedKeep, GF = CFG.greedFair, NEED = 판:문 개수, ROWS = 잴 줄(dumb first mid pro), B = 잴 묶음의 첫 판(1,11,21,31), V=1 = 판마다 별
// 생각 없는 손 = 주인을 안 보고 가장 가까운 사탕부터 전부 집고, 빛·돌아봄을 보면 0.3초 뒤 손을 뗌. 나머지는 사람 흉내 봇(bot_human)의 처음·익숙·고수.
// 잣대: 생각 없는 손 11~40판 평균 1.8 이하 · 익숙한 손 묶음마다 2.4 이상(미끼 판은 '하나 더'와 '전부' 가운데 판 평균이 나은 쪽, 나머지는 '전부'. 12/28 기획자 판정), 생각 없는 손과 차이 0.45 이상 · 처음 하는 손은 11~30판에서 '70%에 나가기'가 '전부'보다 높음
//       · 처음 하는 손이 문 열리면 나감: 1~10판 95% 이상, 뒤 묶음마다 90% 이상 · 고수는 모든 판에서 별 3개를 한 번은 받음
import * as S from './sim.mjs'; import { play } from './bot_human.mjs'; import { BAIT } from './bait.mjs';
const N = +process.argv[2] || 20, dt = 1 / 60, E = process.env;
if (E.GK) S.CFG.greedKeep = +E.GK; if (E.GF) S.CFG.greedFair = +E.GF;
if (E.NEED) for (const kv of E.NEED.split(',')) { const [n, v] = kv.split(':').map(Number); S.levelOf(n).need = v; }
const only = E.ROWS ? E.ROWS.split(',') : null, BL = E.B ? E.B.split(',').map(Number) : [1, 11, 21, 31]; // B=31 처럼 주면 그 묶음만(잣대 줄은 안 나옴)
function dumb(n, seed) {
  const g = S.newGame(n, seed), h = []; let still = 0;
  while (!g.over && g.t < 200) {
    const p = g.p; h.push(p.litBy || g.guards.some(G => G.mode === 'look' && (G.lag > 0 || G.shine))); let inp = { x: 0, z: 0 };
    if (!h[Math.max(0, h.length - 19)]) { let goal = g.items.length ? null : [g.door.x, g.door.z], bd = 1e9; for (const i of g.items) { const q = Math.hypot(i.x - p.x, i.z - p.z); if (q < bd) { bd = q; goal = [i.x, i.z]; } } const r = S.route(g, p.x, p.z, ...goal); if (r) { let t = r[0]; if (Math.hypot(t[0] - p.x, t[1] - p.z) < .15 && r[1]) t = r[1]; const q = Math.hypot(t[0] - p.x, t[1] - p.z) || 1; inp = { x: (t[0] - p.x) / q, z: (t[1] - p.z) / q }; } }
    if (p.v < .1 && p.held <= 0) still += dt; S.step(g, inp, dt); g.ev.length = 0;
  }
  return { win: g.win ? 1 : 0, stars: g.stars || 0, caught: g.stats.caught, idle: still / g.t };
}
const rows = [['생각 없는 손', 'dumb'], ['처음 · 문 열리면 나감', 'first', 'door'], ['처음 · 70%에 나감', 'first', '70'], ['처음 · 전부', 'first', 'all'], ['익숙 · 70%에 나감', 'mid', '70'], ['익숙 · 하나 더', 'mid', 'one'], ['익숙 · 전부', 'mid', 'all'], ['고수 · 전부', 'pro', 'all']].filter(r => !only || only.includes(r[1]));
const out = {}, win = {}, per = {};
for (const [name, k, pol] of rows) {
  const cells = []; out[name] = []; win[name] = []; per[name] = [];
  for (const a of BL) {
    const o = { win: 0, stars: 0, caught: 0, idle: 0 }; let c = 0;
    for (let n = a; n < a + 10; n++) { let s = 0, mx = 0; for (let i = 1; i <= N; i++) { const r = k === 'dumb' ? dumb(n, i * 91) : play(k, n, i * 91, { pol, maxT: 200, c0: S.newGame(n, 1).need }); for (const z in o) o[z] += r[z]; s += r.stars; mx = Math.max(mx, r.stars); c++; } per[name][n] = [s / N, mx]; }
    out[name].push(o.stars / c); win[name].push(o.win / c); cells.push(`${(o.stars / c).toFixed(2)} (${Math.round(o.win / c * 100)}% 들킴 ${(o.caught / c).toFixed(1)} 섬 ${Math.round(o.idle / c * 100)}%)`);
  }
  console.log(name.padEnd(16), cells.join('   '));
}
const full0 = BL.length === 4, f2 = v => v.toFixed(2), d = out['생각 없는 손'], ma = out['익숙 · 전부'], po = per['익숙 · 하나 더'], pa = per['익숙 · 전부'], m = ma && po && full0 ? BL.map(a => { let s = 0; for (let n = a; n < a + 10; n++) s += BAIT.includes(n) ? Math.max(po[n][0], pa[n][0]) : pa[n][0]; return s / 10; }) : null, f7 = out['처음 · 70%에 나감'], fa = out['처음 · 전부'], fd = win['처음 · 문 열리면 나감'], pr = per['고수 · 전부'];
const ok = b => b ? '맞음' : '안 맞음', full = BL.length === 4;
if (full && d && m) console.log(`잣대 1 생각 없는 손 11~40판 평균 ${f2((d[1] + d[2] + d[3]) / 3)} (1.8 이하): ${ok((d[1] + d[2] + d[3]) / 3 <= 1.8)} · 익숙(미끼 판은 나은 쪽) 묶음 ${m.slice(1).map(f2).join('/')} (2.4 이상): ${ok(m.slice(1).every(v => v >= 2.4))} · 익숙(모두 전부) ${ma.slice(1).map(f2).join('/')} · 차이 ${[1, 2, 3].map(i => f2(m[i] - d[i])).join('/')} (0.45 이상): ${ok([1, 2, 3].every(i => m[i] - d[i] >= .45))}`);
if (full && f7 && fa) console.log(`잣대 2 처음 70% 대 전부 11~30판 평균 ${f2((f7[1] + f7[2]) / 2)}:${f2((fa[1] + fa[2]) / 2)} (묶음별 ${f2(f7[1])}:${f2(fa[1])} ${f2(f7[2])}:${f2(fa[2])}): ${ok(f7[1] + f7[2] > fa[1] + fa[2])} · 처음 전부 1~10판 통과 ${Math.round(win['처음 · 전부'][0] * 100)}% (85% 이상): ${ok(win['처음 · 전부'][0] >= .85)}`);
if (full && fd) console.log(`잣대 3 처음 · 문 열리면 나감 통과 ${fd.map(v => Math.round(v * 100) + '%').join('/')} (95% · 뒤는 90% 이상): ${ok(fd[0] >= .95 && fd.slice(1).every(v => v >= .9))}`);
if (full && pr) { const bad = []; for (let n = 1; n <= 40; n++) if (pr[n][1] < 3) bad.push(n); console.log(`잣대 4 고수가 별 3개를 한 번도 못 받은 판: ${bad.length ? bad.join(', ') : '없음'}`); }
if (E.V) for (const a of BL) for (let n = a; n < a + 10; n++) console.log(String(n).padStart(2), `문 ${S.newGame(n, 1).need}/${S.newGame(n, 1).star2}/${S.newGame(n, 1).total}`, rows.map(([name, k, pol]) => `${k}${pol ? ' ' + pol : ''} ${f2(per[name][n][0])}`).join(' | '));

// 문이 열린 순간의 고민 재기(12/28 비평 4라운드): 문이 열린 바로 그 상태를 복사해 세 가지 선택(지금 나감 · 하나 더 · 전부)을 여러 번씩 해 보고,
// 판마다 어느 선택의 별 평균이 가장 높은지 센다. 답이 판의 모양에 따라 달라져야 고민이 생긴다(4라운드: 익숙한 손 160번 중 157번이 '전부').
//   node tools/dollshop/door_moment.mjs [손=mid] [첫 판=11] [끝 판=40] [씨앗 수=4] [선택마다 몇 번=14]
//   사탕 자리·문 개수를 바꿔 보며 잴 때(파일은 안 고침): C=12:3:1.5:-4,12:5:7:2 NEED=12:5 node tools/dollshop/door_moment.mjs mid 12 12
//     C = 판:사탕 번호(0부터):x:z, NEED = 판:문 개수. V=1 이면 씨앗마다 한 줄
//   SO=31000 이면 씨앗을 그만큼 밀어 잼(자리를 고를 때 안 쓴 씨앗으로 확인할 때)
//   판 번호 뒤 * = 미끼 판(bait.mjs)
// 잣대(비평 4라운드): 익숙한 손(mid)의 '전부'가 가장 나은 경우가 11~40판에서 75% 이하. 기획 2판 잣대(greed_rates.mjs)도 같이 맞아야 함
import * as S from './sim.mjs'; import { play } from './bot_human.mjs'; import { BAIT } from './bait.mjs';
const [kind = 'mid', A = 11, B = 40, NS = 4, R = 14] = process.argv.slice(2).map((v, i) => i ? +v : v), E = process.env, SO = +(E.SO || 0);
if (E.C) for (const q of E.C.split(',')) { const [n, i, x, z] = q.split(':').map(Number); S.levelOf(n).c[i] = [x, z]; }
if (E.NEED) for (const kv of E.NEED.split(',')) { const [n, v] = kv.split(':').map(Number); S.levelOf(n).need = v; }
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clone = (g, sd) => { const fr = Object.entries(g).filter(([k, v]) => typeof v === 'function' || k === 'lv'), o = {}; for (const k in g) if (!fr.some(f => f[0] === k)) o[k] = g[k]; const c = structuredClone(o); for (const [k, v] of fr) c[k] = v; c.r = rng(sd); return c; };
const POL = ['door', 'one', 'all'], tot = { door: 0, one: 0, all: 0, N: 0 }, blk = {}, bt = { door: 0, one: 0, all: 0, N: 0 };
for (let n = A; n <= B; n++) {
  const best = { door: 0, one: 0, all: 0 }, sum = { door: 0, one: 0, all: 0 }, cg = { door: 0, one: 0, all: 0 }, three = { all: 0 }; let N = 0, info = '';
  for (let i = 1; i <= NS; i++) {
    const g = play(kind, n, SO + i * 133, { pol: 'all', stopOpen: 1, maxT: 120 }); if (!g.open || g.over || !g.guards) continue; N++; info = `${g.need}/${g.star2}/${g.total}`; const m = {};
    for (const pol of POL) { let s = 0; for (let r = 0; r < R; r++) { const q = play(kind, n, 1000 + i * 50 + r, { g0: clone(g, r * 977 + i), pol, maxT: g.t + 120, c0: g.p.carry, L0: g.lives }); s += q.stars; cg[pol] += q.caught - g.stats.caught; if (pol === 'all' && q.stars === 3) three.all++; } m[pol] = s / R; sum[pol] += m[pol]; }
    const o = Object.entries(m).sort((x, y) => y[1] - x[1]); best[o[0][0]]++; if (E.V) console.log(`  ${n}판 씨앗 ${i}: 나감 ${m.door.toFixed(2)} 하나 더 ${m.one.toFixed(2)} 전부 ${m.all.toFixed(2)} → ${o[0][0]}`);
  }
  if (!N) { console.log(`${n}판: 문을 못 엶`); continue; }
  const b = Math.floor((n - 1) / 10) * 10 + 1; blk[b] = blk[b] || { door: 0, one: 0, all: 0, N: 0, s: { door: 0, one: 0, all: 0 } }; for (const p of POL) { blk[b][p] += best[p]; tot[p] += best[p]; blk[b].s[p] += sum[p]; if (BAIT.includes(n)) bt[p] += best[p]; } blk[b].N += N; tot.N += N; if (BAIT.includes(n)) bt.N += N;
  console.log(`${String(n).padStart(2)}판${BAIT.includes(n) ? '*' : ' '}(${info}) 나감 ${(sum.door / N).toFixed(2)} · 하나 더 ${(sum.one / N).toFixed(2)} · 전부 ${(sum.all / N).toFixed(2)} (별 3개 ${Math.round(three.all / N / R * 100)}%, 들킴 ${(cg.all / N / R).toFixed(2)}) | 가장 나은 답: 나감 ${best.door} 하나 더 ${best.one} 전부 ${best.all}`);
}
for (const b in blk) { const q = blk[b]; console.log(`${b}~${+b + 9}판 묶음: 별 평균 나감 ${(q.s.door / q.N).toFixed(2)} · 하나 더 ${(q.s.one / q.N).toFixed(2)} · 전부 ${(q.s.all / q.N).toFixed(2)} | 가장 나은 답 나감 ${q.door} · 하나 더 ${q.one} · 전부 ${q.all} (전부 ${Math.round(q.all / q.N * 100)}%)`); }
console.log(`${kind} ${A}~${B}판: '전부'가 가장 나은 경우 ${tot.all}/${tot.N} = ${Math.round(tot.all / tot.N * 100)}% (잣대: 익숙한 손 11~40판 75% 이하)${bt.N ? ` · 미끼 판만 ${bt.all}/${bt.N} = ${Math.round(bt.all / bt.N * 100)}% (하나 더 ${bt.one}, 나감 ${bt.door})` : ''}`);

// 빙글 탑 밸런스 봇(화면 없이 규칙만 돌림). 손 수준별로 몇 단계까지 가는지·몇 분 걸리는지 잰다.
//   node tools/binggeul_bot.mjs <dumb|noRot|casual|mid|pro|all> [씨앗=오늘] [최대 초=2400] [조건=none] [endless]
// dumb  = 빈 자리 아무 데나 앉히고 안 돌림      noRot = 줄을 보고 앉히지만 안 돌림
// casual= 1.5초에 한 번, 게이지가 차면 아무 줄이나 맞춤   mid = 0.7초에 한 번, 젤리가 많은 줄을 골라 맞춤(한 칸)
// pro   = 0.3초에 한 번, 두 칸까지 내다보고 맞춤
import * as S from '../playground/static/binggeul-app/sim.js';
import { TIERS, SLOTS, lineA, angDiff } from '../playground/static/binggeul-app/geo.js';

const REACT = { dumb: 1.5, noRot: 1.0, casual: 1.5, mid: 0.7, pro: 0.3 };
export function run(mode, seed, maxT = 2400, opts = {}) {
  const G = S.newGame(seed, opts);
  let lastAct = 0, rots = 0, fullAt = 0, pend = [];
  const tierCount = k => G.slots[k].filter(Boolean).length;
  function placeHand() {
    if (!G.hand.length) return;
    const c = G.hand[0]; let best = null, bs = -1e9;
    for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
      if (G.slots[k][j]) continue;
      let sc = 0;
      if (mode !== 'dumb') {
        const m = (j + G.rot[k]) % SLOTS, L = S.lineAt(G, m);
        sc += L.filter(x => S.WILD[c] ? true : (x.u.c === c || S.WILD[x.u.c])).length * 2 - L.filter(x => !S.WILD[c] && x.u.c !== c && !S.WILD[x.u.c]).length * 0.5;
        sc -= tierCount(k) * 0.3;
        if (mode === 'casual') sc = sc * 0.5 + ((G.tick * 7 + k * 3 + j) % 5) * 0.3;
      } else sc = -(k * SLOTS + j);
      if (sc > bs) { bs = sc; best = { k, j }; }
    }
    if (best) S.input(G, { type: 'place', k: best.k, j: best.j });
  }
  // 지금 rot 상태에서 '새로 맞춰져 터질' 줄들의 값(줄 둘레 젤리 수 × 세기)
  function fireValue() {
    let v = 0, any = 0;
    for (let m = 0; m < SLOTS; m++) {
      const c = S.comboOf(G, m); if (!c) continue; const prev = G.lines[m];
      if (prev && prev.color === c.color && c.n <= prev.n) continue;
      any++;
      const A = lineA(m), w = c.n >= 3 ? 0.42 : 0.3; let near = 0;
      for (const mob of G.mobs) if (!mob.dead && !mob.out && Math.abs(angDiff(mob.a, A)) <= w) near += S.MOB[mob.type].boss ? 6 : 1 + mob.s / S.PATH_LEN;
      v += (mode === 'casual' ? 1 : near + 0.2) * (c.n >= 3 ? 3.2 : 1.6);
    }
    return { v, any };
  }
  function tryMoves(depth) {
    let best = null, bv = 0.5;
    const rec = (moves, d) => {
      const f = fireValue(); const val = f.v - moves.length * 0.15;
      if (moves.length && f.any && val > bv) { bv = val; best = moves.slice(); }
      if (d === 0) return;
      for (let k = 0; k < TIERS.length; k++) for (const dir of [1, -1]) {
        const save = G.rot[k]; G.rot[k] = ((save + dir) % SLOTS + SLOTS) % SLOTS; moves.push([k, dir]); rec(moves, d - 1); moves.pop(); G.rot[k] = save;
      }
    };
    rec([], depth); return best;
  }
  while (!G.over && G.t < maxT) {
    S.step(G); G.ev.length = 0;
    if (!fullAt && G.placed >= 16) fullAt = G.t;
    if (G.t - lastAct < REACT[mode]) continue;
    lastAct = G.t; placeHand();
    if (mode === 'dumb' || mode === 'noRot') continue;
    if (pend.length) { const [k, d] = pend.shift(); S.input(G, { type: 'rot', k, d }); rots++; continue; }
    if (G.gauge < 1) continue;
    const mv = tryMoves(mode === 'pro' ? 2 : 1);
    if (mv) { const [k, d] = mv[0]; S.input(G, { type: 'rot', k, d }); rots++; pend = mv.slice(1); }
    else { // 맞출 새 줄이 없으면: 지금 맞춰진 줄 하나를 풀어 둔다(다음 손에 다시 맞추면 터짐)
      let bk = -1, bn = 0;
      for (let m = 0; m < SLOTS; m++) { const c = S.comboOf(G, m); if (c && c.n > bn) { bn = c.n; bk = c.members[c.members.length - 1].k; } }
      if (bk >= 0) { S.input(G, { type: 'rot', k: bk, d: (G.tick >> 3) % 2 ? 1 : -1 }); rots++; }
    }
  }
  const lv = [0, 0, 0]; for (const row of G.slots) for (const u of row) if (u) lv[u.lv]++;
  return { mode, seed, stage: S.stageOf(G), cleared: G.cleared, wave: G.wave, win: G.win, honey: G.honey, sec: Math.round(G.t), combos: G.combos, kills: G.kills, rots, best: G.best, lv: lv.join('/'), full: Math.round(fullAt), score: S.finalScore(G), inputs: G.inputs.length, G };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [mode = 'all', seedArg, maxT = '2400', mod = 'none', endless] = process.argv.slice(2);
  const seed = seedArg ? +seedArg : S.daySeed();
  for (const m of mode === 'all' ? ['dumb', 'noRot', 'casual', 'mid', 'pro'] : [mode]) {
    const r = run(m, seed, +maxT, { mod, endless: !!endless }); delete r.G; console.log(JSON.stringify(r));
  }
}

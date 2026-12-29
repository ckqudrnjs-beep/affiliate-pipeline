// 빙글 탑 밸런스 봇(화면 없이 규칙만 돌림). 손 수준별로 몇 단계까지 가는지·몇 분 걸리는지 잰다.
//   node tools/binggeul_bot.mjs <dumb|noRot|casual|mid|pro|all> [씨앗=오늘] [최대 초=2400] [조건=none] [endless]
//   node tools/binggeul_bot.mjs sweep [씨앗 수=8] [조건=none]      ← 여러 날 씨앗의 평균·최저·최고
// dumb  = 빈 자리 아무 데나 앉히고 안 돌림          noRot = 색 줄을 보고 앉히지만 안 돌림
// casual= 1.2초에 한 번, 아무 때나 까딱(겨누지 않음)    mid = 0.6초에 한 번, 젤리가 많은 줄을 겨눔(색은 안 봄)
// pro   = 0.25초에 한 번, 색·세기를 따져 가장 아픈 줄을 겨누고 떼가 줄에 들어올 때까지 잠깐 기다림
// mash  = 눈 감고 0.6초마다 아무 층이나 돌림   spin = 가운데 층만 계속 한 방향   clack = 게이지가 차면 가운데 층을 안 보고 뺐다 넣음
//   (셋 다 색을 보고 앉힘. 규칙이 '안 보고 두기'에 지지 않는지 보는 꼼수 봇: mid 의 60% 를 넘으면 실패로 봄)
// ace   = 층을 잡은 채 세 번까지 돌려 '그 색 줄'을 떼 앞에 만들어 놓고 놓음(사람 고수가 할 수 있는 최대치에 가깝게)
import * as S0 from '../playground/static/binggeul-app/sim.js';
import { TIERS, SLOTS, lineA, angDiff, pathAt } from '../playground/static/binggeul-app/geo.js';

const REACT = { dumb: 1.5, noRot: 1.0, casual: 1.2, mid: 0.6, pro: 0.25, ace: 0.2, mash: 0.6, spin: 0.6, clack: 0.25 };
const T = S0.TUNE, ipow = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r *= b; return r; };
const mod6 = x => ((x % SLOTS) + SLOTS) % SLOTS;
export function run(mode, seed, maxT = 2400, opts = {}) {
  const S = opts.noaim ? { ...S0, input: (G, x) => S0.input(G, 'h' in x ? { ...x, h: -1 } : x) } : S0;
  const G = S.newGame(seed, opts);
  let lastAct = 0, rots = 0, fullAt = 0, waited = 0, flip = 1, fires = 0, good = 0, bad = 0, hitsSum = 0;
  const tierCount = k => G.slots[k].filter(Boolean).length;
  function placeHand() {
    if (!G.hand.length) return;
    const c = G.hand[0]; let best = null, bs = -1e9;
    for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
      if (G.slots[k][j]) continue;
      let sc = 0;
      if (mode !== 'dumb') {
        const m = mod6(j + G.rot[k]), L = S.lineAt(G, m);
        sc += L.filter(x => S.WILD[c] ? true : (x.u.c === c || S.WILD[x.u.c])).length * 2 - L.filter(x => !S.WILD[c] && x.u.c !== c && !S.WILD[x.u.c]).length * 0.5;
        sc -= tierCount(k) * 0.3;
        if (mode === 'ace' || mode === 'pro') sc += L.length === 0 && !G.slots.some((row, kk) => kk !== k && row.some(u => u && u.c === c)) ? 0.4 : 0;
        if (mode === 'casual') sc = sc * 0.5 + ((G.tick * 7 + k * 3 + j) % 5) * 0.3;
      } else sc = -(k * SLOTS + j);
      if (sc > bs) { bs = sc; best = { k, j }; }
    }
    if (best) S.input(G, { type: 'place', k: best.k, j: best.j });
  }
  // 층 k 를 d 만큼 돌리면 '새로 맞춰질' 줄들(규칙의 relax 를 그대로 흉내)
  function freshAfter(k, d) {
    const save = G.rot[k]; G.rot[k] = mod6(save + d); const out = [];
    for (let m = 0; m < SLOTS; m++) {
      const c = S.comboOf(G, m); if (!c) continue; let prev = G.lines[m];
      if (prev && prev.color !== c.color) prev = null;
      if (!prev || c.n > Math.min(prev.n, c.n)) out.push({ m, c });
    }
    G.rot[k] = save; return out;
  }
  const P = {};
  // 줄 m(합동 c)을 tau 초 뒤에 터뜨리면 얼마나 아픈가. 색·껍데기·세기를 따짐(real) 또는 마릿수만(count)
  function value(m, c, tau, real) {
    const A = lineA(m), GL = S.levelOf(G), w = S.beamHalf(c.n, GL); let lv = 0; for (const x of c.members) lv += x.u.lv;
    const base = T.comboBase * (c.n >= 3 ? T.big : 1) * (1 + lv * T.lvCombo) * ipow(T.comboGrow, G.wave - 1) * (G.M.combo || 1) * T.lvDmg[GL - 1];
    let v = 0;
    for (const mob of G.mobs) {
      if (mob.dead || S.guarding(mob)) continue; const D = S.MOB[mob.type];
      const s = mob.s + (mob.stunT > 0 ? 0 : (mob.carry ? -S.thiefSpd(mob) : 1) * mob.spd * (mob.slowT > 0 ? 1 - mob.slow : 1) * tau); if (s >= S.PATH_LEN || s <= 0) continue;
      if (S.hidden(G, { s })) continue; pathAt(s, P); if (P.out || Math.abs(angDiff(P.a, A)) > w) continue;
      if (!real) { v += D.boss ? 4 : mob.carry ? 2 : 1; continue; }
      const wk = S.weakOf(G, mob), f = wk ? (wk === c.color ? T.same : GL >= 3 ? T.any3 : T.other) : 1;
      v += Math.min(mob.hp, base * f) / (26 * mob.hpMul) * (mob.carry ? 3 : 1 + 1.5 * s / S.PATH_LEN) * (D.boss ? 1.5 : 1);
    }
    return v;
  }
  // 얼마나 맞을 때 터뜨릴까: 게이지가 덜 모였으면 많이 맞을 때만, 세 칸이 차면 웬만하면 터뜨림. 도둑이 달아나거나 꼭대기가 위험하면 바로
  const urgent = () => G.mobs.some(m => !m.dead && (m.carry || m.s > 118));
  const NEED = opts.need || [0, 8, 5, 2], need = () => (urgent() && !opts.calm ? 1.2 : NEED[S.levelOf(G)]);
  let out = false;
  function blind() {
    const x = S.rng(G.tick)();
    if (mode === 'mash') S.input(G, { type: 'rot', k: Math.floor(x * 3), d: x * 97 % 1 < 0.5 ? 1 : -1, h: Math.floor(S.rng(G.tick + 9)() * 6) });
    else if (mode === 'spin') S.input(G, { type: 'rot', k: 1, d: 1, h: -1 });
    else if (out) { S.input(G, { type: 'rot', k: 1, d: -1, h: -1 }); out = false; S.input(G, { type: 'hold', on: 0, h: -1 }); }
    else if (G.gauge >= (opts.lv || 1)) { S.input(G, { type: 'hold', on: 1, h: -1 }); S.input(G, { type: 'rot', k: 1, d: 1, h: -1 }); out = true; }
    rots++;
  }
  function act() {
    // 한 번 돌려 새 줄이 생기는 수들
    const cands = [];
    for (let k = 0; k < TIERS.length; k++) for (const d of [1, -1]) { const f = freshAfter(k, d); if (f.length) cands.push({ k, d, f }); }
    if (cands.length) {
      if (mode === 'casual') { const c = cands[(G.tick >> 2) % cands.length]; S.input(G, { type: 'rot', k: c.k, d: c.d, h: (G.tick >> 4) % SLOTS }); rots++; return; }
      if (G.gauge < 1) return;                                   // 겨누는 봇은 게이지가 찰 때까지 기다림
      let best = null, bv = -1, future = 0;
      for (const c of cands) for (const x of c.f) {
        const v = value(x.m, x.c, 0.25, mode === 'pro');        // 돌아가는 데 0.2초
        if (v > bv) { bv = v; best = { k: c.k, d: c.d, m: x.m }; }
        if (mode === 'pro') for (const tau of [0.55, 0.85, 1.15]) future = Math.max(future, value(x.m, x.c, tau, true));
      }
      const limit = mode === 'pro' ? 3.0 : 2.0;
      if (mode === 'pro' ? bv < need() || (future > bv * 1.15 && waited < limit) : bv < (urgent() ? 1 : [0, 5, 3, 1][S.levelOf(G)]) && waited < 9) { waited += REACT[mode]; return; }
      waited = 0; S.input(G, { type: 'rot', k: best.k, d: best.d, h: best.m }); rots++; return;
    }
    // 새 줄을 만들 수가 없음 → 맞춰 둔 줄을 한 칸 빼 둔다(철컥). 빼는 순간 엉뚱한 줄이 맞춰지지 않는 수를 고름
    let pick = null, pv = 0;
    for (let k = TIERS.length - 1; k >= 0; k--) for (const d of [flip, -flip]) {
      const save = G.rot[k]; G.rot[k] = mod6(save + d); const back = freshAfterBack(k, -d, save); G.rot[k] = save;
      if (back > pv) { pv = back; pick = { k, d }; }
    }
    if (pick) { S.input(G, { type: 'rot', k: pick.k, d: pick.d, h: -1 }); rots++; flip = -flip; }
  }
  // 층 k 를 d 만큼 뺐다가 되돌리면 새 줄이 몇 개(마릿수 합) 생기나. 빼는 순간 새 줄이 생기면 0(게이지를 엉뚱하게 씀)
  function freshAfterBack(k, dBack, saveRot) {
    // 지금 G.rot[k] 는 이미 빼 둔 상태
    const now = G.rot[k]; G.rot[k] = saveRot; const before = []; for (let m = 0; m < SLOTS; m++) { const c = S.comboOf(G, m); before.push(c ? { color: c.color, n: c.n } : null); }
    G.rot[k] = now; let made = 0, sum = 0;
    for (let m = 0; m < SLOTS; m++) {
      const c = S.comboOf(G, m), prev = G.lines[m];
      if (c && (!prev || prev.color !== c.color || c.n > prev.n)) made++;            // 빼는 순간 새 줄 → 안 됨
      const b = before[m]; if (b && (!c || c.color !== b.color || c.n < b.n)) sum += b.n;   // 되돌리면 새 줄이 될 줄
    }
    return made ? 0 : sum;
  }
  // ── ace: 잡고(hold) 세 번까지 돌린 뒤 놓는 수를 모두 따져 가장 아픈 줄을 고름
  let queue = [], aimAt = -1;
  function bestPlan(tau0) {
    const rot0 = G.rot.slice(), lines0 = G.lines.map(l => l && { color: l.color, n: l.n }); let best = null;
    const rec = (lines, moves) => {
      if (moves.length) {
        const tau = tau0 + 0.22 * moves.length + 0.1;
        for (let m = 0; m < SLOTS; m++) { const c = S.comboOf(G, m), p = lines[m]; if (!c || (p && c.n <= p.n)) continue; const v = value(m, c, tau, true) - moves.length * 0.05; if (!best || v > best.v) best = { v, m, moves: moves.slice() }; }
      }
      if (moves.length >= 3) return;
      for (let k = 0; k < TIERS.length; k++) for (const d of [1, -1]) {
        if (moves.length && moves[moves.length - 1][0] === k && moves[moves.length - 1][1] === -d && moves.length < 2) { /* 뺐다 넣기는 두 수짜리로 허용 */ }
        const save = G.rot[k]; G.rot[k] = mod6(save + d);
        const nl = lines.map((p, m) => { if (!p) return null; const c = S.comboOf(G, m); return !c || c.color !== p.color ? null : c.n < p.n ? { color: p.color, n: c.n } : p; });
        moves.push([k, d]); rec(nl, moves); moves.pop(); G.rot[k] = save;
      }
    };
    rec(lines0, []);
    for (let k = 0; k < TIERS.length; k++) G.rot[k] = rot0[k];
    return best;
  }
  function actAce() {
    if (queue.length) { const [k, d] = queue.shift(); S.input(G, { type: 'rot', k, d, h: aimAt }); rots++; if (!queue.length) S.input(G, { type: 'hold', on: 0, h: aimAt }); return; }
    if (G.gauge < 0.93) return;
    const now = bestPlan(0); if (!now) return;
    const later = Math.max((bestPlan(0.5) || { v: 0 }).v, (bestPlan(1.0) || { v: 0 }).v);
    if (now.v < need() || (later > now.v * 1.15 && waited < 3)) { waited += REACT.ace; return; }
    waited = 0; aimAt = now.m; queue = now.moves.slice(); S.input(G, { type: 'hold', on: 1, h: aimAt });
    const [k, d] = queue.shift(); S.input(G, { type: 'rot', k, d, h: aimAt }); rots++; if (!queue.length) S.input(G, { type: 'hold', on: 0, h: aimAt });
  }
  while (!G.over && G.t < maxT) {
    S.step(G);
    for (const e of G.ev) if (e.e === 'combo') { fires++; good += e.good; bad += e.bad; hitsSum += e.hits; }
    if (opts.onEv) for (const e of G.ev) opts.onEv(e, G);
    G.ev.length = 0;
    if (!fullAt && G.placed >= 16) fullAt = G.t;
    if (G.t - lastAct < REACT[mode]) continue;
    lastAct = G.t; placeHand();
    if (mode === 'dumb' || mode === 'noRot') continue;
    if (mode === 'ace') actAce(); else if (mode === 'mash' || mode === 'spin' || mode === 'clack') blind(); else act();
  }
  const lv = [0, 0, 0]; for (const row of G.slots) for (const u of row) if (u) lv[u.lv]++;
  return { mode, seed, stage: S.stageOf(G), cleared: G.cleared, win: G.win, honey: G.honey, saved: G.saved, sec: Math.round(G.t), combos: G.combos, hitsPer: fires ? +(hitsSum / fires).toFixed(1) : 0, good, bad, kills: G.kills, comboShare: +(G.dmgC / Math.max(1, G.dmgC + G.dmgA)).toFixed(2), rots, lv: lv.join('/'), full: Math.round(fullAt), score: S.finalScore(G), inputs: G.inputs.length, G };
}
const MODES = ['dumb', 'noRot', 'casual', 'mid', 'pro', 'ace', 'mash', 'spin', 'clack'];
if (import.meta.url === `file://${process.argv[1]}`) {
  const [mode = 'all', a1, a2 = '2400', mod = 'none', endless] = process.argv.slice(2);
  if (mode === 'sweep') {
    const n = a1 ? +a1 : 8, m2 = a2 === '2400' ? 'none' : a2, rows = [];
    for (const m of MODES) {
      const st = [], sec = [], fs = [], sp = [], big = [], sv = [], win = [];
      for (let i = 0; i < n; i++) { let f = 0, nb = 0, nc = 0; const r = run(m, 20261228 + i * 37, 2400, { mod: m2, onEv: (e, G) => { if (e.e === 'steal' && !f) f = G.t; if (e.e === 'combo') { nc++; if (e.good + e.hits - e.bad - e.good >= 3) nb++; } } }); st.push(r.stage); sec.push(r.sec); fs.push(f || r.sec); sp.push(r.sec - (f || r.sec)); big.push(nb / Math.max(1, nc)); sv.push(r.G.saved); win.push(r.win ? 1 : 0); }
      const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
      rows.push(`${m.padEnd(7)} 단계 평균 ${avg(st).toFixed(1).padStart(5)} (최저 ${Math.min(...st)} ~ 최고 ${Math.max(...st)})  시간 ${Math.round(avg(sec))}초 · 첫 도둑 ${Math.round(avg(fs))}초 · 첫 도둑→끝 ${Math.round(avg(sp))}초 · 되찾은 꿀 ${avg(sv).toFixed(1)} · 셋 이상 맞은 합동 ${Math.round(avg(big) * 100)}% · 완주 ${win.reduce((a, b) => a + b, 0)}/${n}  [${st.join(' ')}]`);
    }
    console.log(rows.join('\n'));
  } else {
    const seed = a1 ? +a1 : S0.daySeed();
    for (const m of mode === 'all' ? MODES : [mode]) { const r = run(m, seed, +a2, { mod, endless: !!endless }); delete r.G; console.log(JSON.stringify(r)); }
  }
}

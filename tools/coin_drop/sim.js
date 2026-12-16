// 동전 아재 '월급 동전 100개' 물리 시뮬 (matter-js 0.20.0, MIT). 결과는 진짜 물리 계산 그대로(편집 없음).
// 쓰기: cd tools/coin_drop && npm ci && AW=70 CAP=8 TEND=10 NUDGE=8.3,-1,-7,0.3 node sim.js 191 out.json
// AW 오락실 칸 폭, CAP 오락실 칸 위 작은 못 반지름, NUDGE 그 시각에 칸 위에 걸린 동전에 주는 속도(아재 입김: 시각,vx,vy[,회전])
const M = require('matter-js');
const seed = +process.argv[2] || 1, out = process.argv[3];
let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
M.Common._seed = seed;
const W = 1080, R = +(process.env.R||19), N = 100, PG = +(process.env.PG||134);
const AW = +(process.env.AW||70); const SLOTS = [["월세", 0, 290], ["카드값", 290, 520], ["여보 용돈", 520, 760], ["치킨", 760, 1080-AW], ["오락실", 1080-AW, 1080]];
const SLOT_TOP = +(process.env.TOP||1430), FLOOR = 1840;
const eng = M.Engine.create({ gravity: { y: 1.25 }, positionIterations: 10, velocityIterations: 8 });
const st = { isStatic: true, restitution: 0.4, friction: 0.05, frictionStatic: 0.05 };
const walls = [M.Bodies.rectangle(-30, 1000, 60, 2400, st), M.Bodies.rectangle(W + 30, 1000, 60, 2400, st),
  M.Bodies.rectangle(W / 2, FLOOR + 30, W, 60, st)];
for (const [, a] of SLOTS.slice(1)) walls.push(M.Bodies.rectangle(a, (SLOT_TOP + FLOOR) / 2 + 10, 14, FLOOR - SLOT_TOP + 20, { ...st, chamfer: { radius: 7 } }));
const pegs = [];
// 벽 혹(반원): 벽 따라 미끄러지는 동전을 안쪽으로 튕김 (벽과 못 사이 끼임 방지)
const BUMP = +(process.env.BUMP || 0);
if (BUMP) for (let r = 0; r < +(process.env.ROWS || 8); r++) { const y = 560 + r * +(process.env.RG || 105) + 60; for (const x of [0, W]) walls.push(M.Bodies.circle(x, y, BUMP, st)); }
const ROWS = +(process.env.ROWS||8), RG = +(process.env.RG||105);
for (let r = 0; r < ROWS; r++) {
  const y = 560 + r * RG, off = r % 2 ? PG / 2 : 0;
  for (let x = PG / 2 + off; x < W - 20; x += PG) if (x > BUMP + 2 * R + 40 && x < W - BUMP - 2 * R - 40) pegs.push(M.Bodies.circle(x, y, +(process.env.PR||11), { ...st, restitution: 0.55 }));
}
// 오락실 칸 위를 가리는 '지갑 수비수' 경사 (오락실 가기 어렵게)
if (process.env.CAP) walls.push(M.Bodies.circle(1080-AW/2, SLOT_TOP-30, +process.env.CAP, st));
M.Composite.add(eng.world, [...walls, ...pegs]);
const coins = [];
const DT = 1000 / 120, T_END = +(process.env.TEND||9.0); const NUDGE = process.env.NUDGE ? process.env.NUDGE.split(',').map(Number) : null; let nudged = false;
let t = 0, next = 0;
const frames = [];
const slotOf = (x) => SLOTS.findIndex(([, a, b]) => x >= a && x < b);
const land = new Array(N).fill(null);
while (t < T_END) {
  while (coins.length < N && t >= next) {
    const c = M.Bodies.circle(540 + (rnd() - 0.5) * 120, 330 + (rnd() - 0.5) * 40, R, { restitution: 0.45, friction: 0.02, frictionStatic: 0.1, frictionAir: 0.004, density: 0.004 });
    M.Body.setVelocity(c, { x: (rnd() - 0.5) * 14, y: -3 - rnd() * 4 });
    M.Body.setAngularVelocity(c, (rnd() - 0.5) * 0.6);
    coins.push(c); M.Composite.add(eng.world, c); next += 0.016;
  }
  if (NUDGE && !nudged && t >= NUDGE[0]) { nudged = true; coins.forEach(c => { if (c.position.y < SLOT_TOP && c.position.x > 950) { M.Body.setVelocity(c, { x: NUDGE[1], y: NUDGE[2] }); M.Body.setAngularVelocity(c, NUDGE[3] || 0); } }); }
  M.Engine.update(eng, DT); t += DT / 1000;
  coins.forEach((c, i) => { if (land[i] === null && c.position.y > SLOT_TOP + 20) land[i] = { t: +t.toFixed(3), slot: slotOf(c.position.x) }; });
  if (Math.round(t * 120) % 2 === 0) frames.push(coins.map(c => [Math.round(c.position.x * 10) / 10, Math.round(c.position.y * 10) / 10, Math.round(c.angle * 100) / 100]));
}
const count = SLOTS.map((_, k) => land.filter(l => l && l.slot === k).length);
const lands = land.map((l, i) => ({ i, ...(l || { t: null, slot: -1 }) })).filter(l => l.t !== null).sort((a, b) => a.t - b.t);
const last = lands[lands.length - 1];
const arc = lands.filter(l => l.slot === 4);
const res = { seed, count, missing: land.filter(l => !l).length, last, arc: arc.map(a => a.t) };
if (out) require('fs').writeFileSync(out, JSON.stringify({ ...res, fps: 60, slots: SLOTS, slotTop: SLOT_TOP, floor: FLOOR, R,
  pegs: pegs.map(p => [p.position.x, p.position.y]), frames }));
console.log(JSON.stringify(res));

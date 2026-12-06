/* ---------- 섬 밖으로 날려 보내기 (12/6 BK 고름: 친구에게 보여 줄 5초 장면) ----------
   섬 끝 가까이 있는 적을 3연타 마무리(모든 직업)나 센 밀치기로 치면, 끝까지 쭉 밀려 나가
   하늘로 솟았다가 구름 아래로 빙글빙글 사라진다. 날아간 거리(m)·연속 기록·최고 기록이 뜨고,
   떨어진 적도 보통 전리품을 발밑에 남긴다(거리만큼 금화 덤). */
let TOSS_FIN = 0; // 3연타 마무리가 때리는 동안 1
const TOSS = { n: 0, t: -9 };
// 밀리는 쪽으로 섬 끝까지 몇 칸인지(막힌 칸이나 3칸 안에 끝이 없으면 0)
function tossEdge(m, ux, uy) { const W = G.Wd;
  for (let s = .3; s <= 3; s += .25) { const x = m.x + ux * s, y = m.y + uy * s, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return s; if (W.block[W.id(X, Y)]) return 0; if (ground(W, x, y) === 0) return s; }
  return 0; }
// knock()에서 부름: 끝이 가까우면 끝을 넘을 만큼 세게 민다
function tossKb(m, dx, dy, f) { if (m.D.fly) return [dx, dy, f]; const fin = TOSS_FIN, strong = f >= 3.5; if (!fin && !strong) return [dx, dy, f];
  if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } // 망치 땅울림처럼 적 자리에서 터지면 플레이어 반대쪽으로
  const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, s = tossEdge(m, ux, uy); if (!s || s > (fin ? 2.6 : 1.5)) return [dx, dy, f];
  m.tossT = G.t + 1.5; m.tossU = [ux, uy]; m.kx = 0; m.ky = 0; return [ux, uy, Math.max(f, (s + 1) * 8)]; } // 여러 발(세 갈래 화살)이 겹쳐도 한 번만큼
// physKnock()에서 부름: 날려 보내는 중이면 몸 반쪽 앞이 허공일 때 바로 떨어짐(가장자리에 걸려 멈추지 않게)
function tossVoid(x, y) { const W = G.Wd, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return 1; return !W.block[W.id(X, Y)] && ground(W, x, y) === 0; }
function tossFall(m, dt) { if (!(m.tossT > G.t) || m.D.fly) return 0; const [ux, uy] = m.tossU, r = m.r, st = Math.max(.15, hyp(m.kx, m.ky) * (dt || .016));
  // 이번 걸음이 지나갈 길(+몸 반쪽) 위에 허공이 있거나, 걸음 끝 몸 둘레(canAt가 보는 네 점) 앞쪽이 허공이면 떨어짐
  let hit = 0; for (let s2 = .1; s2 <= st + r + .2 && !hit; s2 += .15) if (tossVoid(m.x + ux * s2, m.y + uy * s2)) hit = s2;
  if (!hit) { const nx = m.x + ux * st, ny = m.y + uy * st; if ([[r * .8, 0], [-r * .8, 0], [0, r * .8], [0, -r * .8]].some(([a, b]) => (a * ux + b * uy) > 0 && tossVoid(nx + a, ny + b))) hit = st; }
  if (!hit) return 0; m.x += ux * Math.min(hit, st); m.y += uy * Math.min(hit, st);
  m.fl = 1; m.an = 'hurt'; m.hp = 0; killMob(m, true); return 1; }
// 떨어진 순간(killMob fell): 날아가는 길·거리·연속·기록
function tossKill(m) { const P = G.P, v = hyp(m.kx || 0, m.ky || 0), l = v || 1;
  const ux = v ? m.kx / l : (m.x - P.x) / (hyp(m.x - P.x, m.y - P.y) || 1), uy = v ? m.ky / l : (m.y - P.y) / (hyp(m.x - P.x, m.y - P.y) || 1);
  const sp = clamp(v, 3, 40), big = m.tossT > G.t;
  m.an = 'hurt'; // 쓰러지는 그림 대신 맞은 그림으로 빙글빙글
  m.toss = { vx: ux * (1.5 + sp * .12), vy: uy * (1.5 + sp * .12), spin: (Math.random() < .5 ? -1 : 1) * (6 + sp * .35), puff: 0 };
  if (G.t - TOSS.t < 4) TOSS.n++; else TOSS.n = 1; TOSS.t = G.t;
  const d = Math.round((12 + sp * 6.2 + rnd(0, 30)) * (m.elite ? 1.3 : 1) * (1 + Math.min(TOSS.n - 1, 5) * .08)); m.tossD = d;
  const c = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff';
  const tx = (m.x + P.x) / 2, ty = (m.y + P.y) / 2; G.txt.push({ x: tx, y: ty, z: 3.6, t: 0, s: `☁ ${d}m!`, c, big: d >= 80, pop: 1 }); if (d >= 200) G.txt.push({ x: tx, y: ty, z: 4.6, t: 0, s: '하늘 끝까지!', c, small: 1 });
  P.flags.tossN = (P.flags.tossN || 0) + 1; if (TOSS.n > (P.flags.tossStk || 0)) P.flags.tossStk = TOSS.n;
  const best = P.flags.tossBest || 0;
  if (d > best) { P.flags.tossBest = d; if (best) { G.cut = { s: `새 기록! ${d}m`, c: '#ffd166', t: 0 }; tone(660, .18, 'triangle', .14); tone(990, .3, 'triangle', .12, 0, .12); } }
  else if (TOSS.n >= 2) G.cut = { s: `섬 밖으로 ×${TOSS.n}`, c: '#7fd1ff', t: 0 };
  // 슝: 바람 가르는 소리 + 멀어지는 휘파람
  noise(.45, .22, 900, .8); tone(900, .55, 'sine', .07, 260, .05);
  G.hitstop = Math.max(G.hitstop, big ? .1 + Math.min(TOSS.n, 4) * .02 : .05); G.shake = Math.max(G.shake, big ? 6 : 3); if (TOSS.n >= 3) G.flash = Math.max(G.flash, .1);
  for (let i = 0; i < 8; i++) { const a = Math.atan2(uy, ux) + rnd(-.9, .9), s = rnd(2, 5); G.parts.push({ k: 'spark', x: m.x, y: m.y, z: 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(60, 180), t: 0, life: rnd(.3, .5), c: i % 2 ? '#ffffff' : '#bfe8ff', s: 2.6 }); }
}
// 죽은 뒤 움직임: 바깥으로 날아가고, 1.05초쯤 구름에 퐁 사라짐
function tossMove(m, dt) { const T = m.toss; m.x += T.vx * dt; m.y += T.vy * dt; T.vx *= Math.exp(-dt * .6); T.vy *= Math.exp(-dt * .6);
  const z = -tossY(m) + 18; T.tr = (T.tr || 0) + dt; // 바람 꼬리: 지나간 자리에 흰 점이 남음
  if (m.at < TOSS_LIFE - .2 && T.tr > .03) { T.tr = 0; G.parts.push({ k: 'spark', x: m.x + rnd(-.1, .1), y: m.y + rnd(-.1, .1), z, vx: -T.vx * .15, vy: -T.vy * .15, vz: rnd(-20, 20), t: 0, life: rnd(.3, .45), c: Math.random() < .5 ? '#ffffff' : '#bfe8ff', s: 3 }); }
  if (!T.puff && m.at > TOSS_LIFE - .25) { T.puff = 1; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = rnd(1.2, 2.4); G.parts.push({ k: 'spark', x: m.x, y: m.y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(-40, 80), t: 0, life: rnd(.4, .7), c: i % 2 ? '#ffffff' : '#ffe9a8', s: 4 }); } } }
// 그리기: 위로 솟았다가 아래로(픽셀), 점점 작아짐
const TOSS_LIFE = 1.4;
function tossY(m) { const p = Math.min(1, m.at / TOSS_LIFE); return -560 * p + 600 * p * p; }
function tossSc(m) { return 1.35 - Math.min(1, m.at / TOSS_LIFE) * .75; /* 처음엔 크게, 멀어지며 작아짐 */ }
function tossA(m) { return Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .25)) * 4); }

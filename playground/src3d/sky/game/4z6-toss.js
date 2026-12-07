/* ---------- 섬 밖으로 날려 보내기 (12/6 BK 고름: 친구에게 보여 줄 5초 장면) ----------
   섬 끝 가까이 있는 적을 3연타 마무리(모든 직업)나 센 밀치기로 치면, 끝까지 쭉 밀려 나가
   하늘로 솟았다가 구름 아래로 빙글빙글 사라진다. 날아간 거리(m)·연속 기록·최고 기록이 뜨고,
   떨어진 적도 보통 전리품을 발밑에 남긴다(거리만큼 금화 덤). */
let TOSS_FIN = 0; // 3연타 마무리가 때리는 동안 1
const TOSS = { n: 0, t: -9 };
// 밀리는 쪽으로 섬 끝까지 몇 칸인지(막힌 칸이나 3칸 안에 끝이 없으면 0)
function tossEdge(m, ux, uy) { const W = G.Wd;
  for (let s = .3; s <= 7.5; s += .25) { const x = m.x + ux * s, y = m.y + uy * s, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return s; if (W.block[W.id(X, Y)]) return 0; if (ground(W, x, y) === 0) return s; }
  return 0; }
// knock()에서 부름: 끝이 가까우면 끝을 넘을 만큼 세게 민다
function tossKb(m, dx, dy, f) { if (m.D.fly) return [dx, dy, f]; const up = m.liftT > G.t, fin = TOSS_FIN || up, strong = f >= (up ? 1.5 : 3.5); if (!fin && !strong) return [dx, dy, f]; /* 띄운 적(셋째 스킬 띄우기)은 약하게 밀어도, 더 먼 끝에서도 날아감 */
  if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } // 망치 땅울림처럼 적 자리에서 터지면 플레이어 반대쪽으로
  const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, s = tossEdge(m, ux, uy); if (!s || s > (fin ? 3.4 : 2.2) * tbRange(m) * (up ? 1.5 : 1)) return [dx, dy, f]; // 12/7: 섬 끝에서 조금 더 멀어도 날아가게(더 자주)
  m.tossT = G.t + 1.5; m.tossS = s; m.tossU = [ux, uy]; m.kx = 0; m.ky = 0; if (up) { m.liftT = 0; m.stun = 0; } return [ux, uy, Math.max(f, (s + 1) * 8)]; } // 여러 발(세 갈래 화살)이 겹쳐도 한 번만큼
// physKnock()에서 부름: 날려 보내는 중이면 몸 반쪽 앞이 허공일 때 바로 떨어짐(가장자리에 걸려 멈추지 않게)
function tossVoid(x, y) { const W = G.Wd, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return 1; return !W.block[W.id(X, Y)] && ground(W, x, y) === 0; }
function tossFall(m, dt) { if (!(m.tossT > G.t) || m.D.fly) return 0; const [ux, uy] = m.tossU, r = m.r, st = Math.max(.15, hyp(m.kx, m.ky) * (dt || .016));
  tossChain(m, ux, uy);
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
  const d = Math.round((18 + sp * 6.2 + (m.tossS || 0) * 16) * (m.elite ? 1.3 : 1) * tbDist(m) * (1 + Math.min(TOSS.n - 1, 5) * .08)); m.tossD = d; spFeed(m, d); /* 바람 정령이 바람 조각을 먹음 */
  const c = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff';
  TOSS.hud = { s: `☁ ${d}m!`, d, c, t: d >= 80 ? -.55 : 0, sub: d >= 200 ? '하늘 끝까지!' : '' }; TOSS.cam = m; TOSS.big = d >= 80; /* r14 C팀 '날아가는 적이 안 보이고 글씨만': 80m 넘으면 화면을 조금 멀리·적을 더 따라가고, 큰 글씨는 0.55초 늦게(먼저 적 머리 위 거리표가 따라감) */ // 거리 글씨는 화면 가운데 큰 글씨(피해 숫자와 안 겹치게), 카메라는 잠깐 날아가는 적 쪽으로
  P.flags.tossN = (P.flags.tossN || 0) + 1; if (TOSS.n > (P.flags.tossStk || 0)) P.flags.tossStk = TOSS.n;
  const best = P.flags.tossBest || 0; TOSS.hud.pb = best;
  if (d > best) { P.flags.tossBest = d; if (best) { TOSS.hud.sub = '새 기록!'; /* r15: 세어 올라가는 숫자와 다른 숫자가 같이 보여 헷갈림 → 숫자 빼기 */ TOSS.hud.rec = 1; tone(660, .18, 'triangle', .14); tone(990, .3, 'triangle', .12, 0, .12); } }
  if (TOSS.n >= 2) TOSS.hud.stk = `섬 밖으로 ×${TOSS.n}`;
  if (m.elite) { TOSS.hud.sub = TOSS.hud.sub || '정예를 날려 보냈어요!'; G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(m.lv * 4 * dT().gold), t: 0 }); }
  if (TOSS.n === 5) { const it = rollDrop(Math.min(m.lv, 99) + 1, P.find + dT().find + 120, P.cls); G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), it, t: 0 }); TOSS.hud.sub = '5연속! 선물 상자'; sfx('lvl'); } // 연속 5번: 좋은 물건 하나
  // 슝: 바람 가르는 소리 + 멀어지는 휘파람
  noise(.45, .22, 900, .8); tone(900, .55, 'sine', .07, 260, .05); rsx('whoosh', .55, .85);
  if (big && (TOSS.n >= 2 || TOSS.hud.rec || m.elite || m.chainT || d >= 140)) G.slowT = .55; // 연속·새 기록·정예·줄줄이: 잠깐 느리게
  if (m.chainT) TOSS.hud.stk = `줄줄이 ×${TOSS.n}`;
  tbOnToss(m, d);
  G.hitstop = Math.max(G.hitstop, big ? .1 + Math.min(TOSS.n, 4) * .02 : .05); G.shake = Math.max(G.shake, big ? 6 : 3); if (TOSS.n >= 3) G.flash = Math.max(G.flash, .1);
  // 날아가는 순간: 바람 터짐 그림(vfxa 바람 줄) + 큰 흰 고리
  G.fx.push({ k: 'ehit', e: 'wind', x: m.x, y: m.y, z: 10, big: true, t: 0, life: .5 }, { k: 'ring', x: m.x, y: m.y, r: 1.6, t: 0, life: .35, c: '#ffffff' });
  for (let i = 0; i < 8; i++) { const a = Math.atan2(uy, ux) + rnd(-.9, .9), s = rnd(2, 5); G.parts.push({ k: 'spark', x: m.x, y: m.y, z: 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(60, 180), t: 0, life: rnd(.3, .5), c: i % 2 ? '#ffffff' : '#bfe8ff', s: 2.6 }); }
}
// 죽은 뒤 움직임: 바깥으로 날아가고, 1.05초쯤 구름에 퐁 사라짐
function tossMove(m, dt) { const T = m.toss; m.x += T.vx * dt; m.y += T.vy * dt; T.vx *= Math.exp(-dt * .6); T.vy *= Math.exp(-dt * .6);
  const z = -tossY(m) + 18; T.tr = (T.tr || 0) + dt; // 바람 꼬리: 지나간 자리에 흰 점이 남음
  if (m.at < TOSS_LIFE - .2 && T.tr > .03) { T.tr = 0; G.parts.push({ k: 'spark', x: m.x + rnd(-.1, .1), y: m.y + rnd(-.1, .1), z, vx: -T.vx * .15, vy: -T.vy * .15, vz: rnd(-20, 20), t: 0, life: rnd(.3, .45), c: Math.random() < .5 ? '#ffffff' : '#bfe8ff', s: 3 }); }
  if (!T.puff && m.at > TOSS_LIFE - .25) { T.puff = 1; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = rnd(1.2, 2.4); G.parts.push({ k: 'spark', x: m.x, y: m.y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(-40, 80), t: 0, life: rnd(.4, .7), c: i % 2 ? '#ffffff' : '#ffe9a8', s: 4 }); } } }
// 그리기: 위로 솟았다가 아래로(픽셀), 점점 작아짐
const TOSS_LIFE = 1.9; // 12/7 r4 '금방 사라져 거리감이 없다': 1.4→1.9초, 더 높이 솟음
function tossY(m) { const p = Math.min(1, m.at / TOSS_LIFE); return -560 * p + 700 * p * p; /* 솟았다가(약 110px) 구름 아래로 떨어짐: 휴대폰 가로 화면에서도 위로 벗어나지 않게 */ }
function tossSc(m) { return 2.8 - Math.min(1, m.at / TOSS_LIFE) * 1.6; /* r15: 끝까지 1.2배(전엔 .7배까지 작아져 안 보임) */ /* 처음엔 크게, 멀어지며 작아짐 */ }
function tossA(m) { return Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .25)) * 4); }
// 그리기 덧붙임(drawMob에서, 몸 그림보다 먼저): 화면에 남는 흰 바람 꼬리 + 사라질 때 반짝 별
function tossFx(m, sx, sy) { const T = m.toss, h = T.h || (T.h = []); if (m === TOSS.cam && m.tossD >= 80 && m.at < TOSS_LIFE - .15) { const q = Math.min(1, .25 + m.at / .9), n = Math.round(m.tossD * (1 - (1 - q) ** 3)), ty = sy - 46 * tossSc(m) - 14; x.save(); x.textAlign = 'center'; x.lineJoin = 'round'; x.font = '900 24px system-ui'; x.lineWidth = 6; x.strokeStyle = 'rgba(25,18,40,.85)'; x.strokeText(`☁ ${n}m`, sx, ty); x.fillStyle = m.tossD >= 200 ? '#ff8ad8' : m.tossD >= 140 ? '#ffd166' : '#bfe8ff'; x.fillText(`☁ ${n}m`, sx, ty); x.restore(); } /* r14: 날아가는 적 머리 위에서 거리가 세어 올라감 */ if (m.at < TOSS_LIFE) { h.push([sx, sy - 18 * tossSc(m)]); if (h.length > 9) h.shift(); }
  if (h.length > 1 && m.at < TOSS_LIFE + .1) { const fade = Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .3)) * 3); x.save(); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
    for (let i = 1; i < h.length; i++) { const k = i / h.length; x.strokeStyle = `rgba(220,240,255,${(k * .38 * fade).toFixed(3)})`; x.lineWidth = 2 + k * 9 * tossSc(m); /* 12/7 r5 '흰 덩어리가 적을 가림' → 가늘고 옅게 */ x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); }
    x.restore(); }
  if (m.at >= TOSS_LIFE - .2 && !T.spl && h.length) { T.spl = 1; rsx('splash', .4, .9 + Math.random() * .2); const [px, py] = h[h.length - 1]; // 12/7 r5: 구름 바다에 풍덩(흰 구름 물보라)
    T.sp = Array.from({ length: 24 }, (_, i) => { const a = Math.PI + (i / 23) * Math.PI; return { x: px, y: py, vx: Math.cos(a) * rnd(60, 190), vy: Math.sin(a) * rnd(90, 230), r: rnd(11, 24) }; }); T.st = 0; T.px = px; T.py = py; }
  if (T.sp && T.st < .5) { T.st += 1 / 60; const a = Math.max(0, 1 - T.st / .5); x.save(); x.fillStyle = `rgba(246,250,255,${(a * .85).toFixed(3)})`;
    for (const q of T.sp) { const t = T.st; x.beginPath(); x.arc(q.x + q.vx * t, q.y + q.vy * t + 420 * t * t, q.r * (1 + t * 2.2), 0, TAU); x.fill(); }
    { const t = T.st, h2 = 120 * Math.sin(Math.min(1, t / .35) * Math.PI / 2), w2 = 26 * (1 - t / .5) + 6; x.fillStyle = `rgba(255,226,140,${(a * .55).toFixed(3)})`; x.fillRect(T.px - w2 / 2, T.py - h2, w2, h2); } /* 12/7 r7: 풍덩 노란 기둥 */ x.restore(); }
  const k = (m.at - (TOSS_LIFE - .2)) / .45; if (k > 0 && k < 1 && h.length) { const [px, py] = h[h.length - 1], r = Math.sin(k * Math.PI) * 22, a = Math.sin(k * Math.PI);
    x.save(); x.translate(px, py); x.rotate(k * 1.2); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.fillStyle = '#fff6c8';
    x.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .22 : r; x.lineTo(Math.cos(i / 8 * TAU) * rr, Math.sin(i / 8 * TAU) * rr); } x.closePath(); x.fill();
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r * .9); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .9, 0, TAU); x.fill(); x.restore(); } }
// 카메라: 날려 보낸 뒤 0.7초 동안 플레이어와 날아가는 적 사이쯤을 비춤(4-play 카메라에서 부름)
function tossCamT(P) { const m = TOSS.cam, k = m && !m.toss ? 0 : m ? Math.max(0, 1 - m.at / 1.6) : 0; if (!k) { TOSS.cam = null; return [P.x, P.y]; } const w = (TOSS.big ? .6 : .42) * Math.min(1, k * 2.5); /* 12/7 r7: 1.6초 동안 날아가는 적 쪽으로(주인공이 화면 밖으로 안 나가게 .42) */ return [P.x + (m.x - P.x) * w, P.y + (m.y - P.y) * w]; }
// 화면 가운데 큰 글씨: 거리 + 연속 + 기록/선물 한 줄
function tossHud(cw, ch) { const H = TOSS.hud; if (!H) return; H.t += 1 / 60; const k = H.t; if (k > 1.9) { TOSS.hud = null; return; } if (k < 0) return;
  /* r15 '가운데 큰 글씨가 주인공을 덮음·휴대폰에선 적이 글씨에 가림': 왼쪽 위 도장으로 옮김(주인공·날아가는 적은 화면 가운데에 그대로 보임) */
  const touch = TOUCH.on, S = clamp(Math.min(cw, ch * 1.8) / 900, .72, 1.2), X0 = SAFE_L() + 14, y0 = (touch ? 96 : 22) + 40 * S, pop = k < .12 ? .7 + k / .12 * .4 : 1.1 - Math.min(.1, (k - .12)), a = Math.min(1, (1.9 - k) * 4), slide = (1 - Math.min(1, k / .15)) * -40;
  x.save(); x.globalAlpha = a; x.textAlign = 'left'; x.lineJoin = 'round'; x.translate(X0 + slide, y0); x.scale(pop, pop);
  const big = (s, y, sz, c) => { x.font = `900 ${Math.round(sz * S)}px system-ui`; x.lineWidth = 6 * S; x.strokeStyle = 'rgba(25,18,40,.88)'; x.strokeText(s, 0, y); x.fillStyle = c; x.fillText(s, 0, y); };
  const W = 280 * S, lines = [H.stk && [H.stk, '#bfe8ff'], H.sub && [H.sub, H.rec ? '#ffd166' : '#fff1c8']].filter(Boolean).slice(0, touch ? 1 : 2), bh = 40 * S + (H.d ? 44 * S : 0) + lines.length * 26 * S;
  x.fillStyle = 'rgba(20,14,34,.55)'; rr(-10 * S, -40 * S, W + 20 * S, bh + 12 * S, 12 * S); x.fill(); x.fillStyle = H.c; x.fillRect(-10 * S, -40 * S, 5 * S, bh + 12 * S); /* 받침(도장) */
  { const q = Math.min(1, k / .5), n = Math.round(H.d * (1 - (1 - q) ** 3)); big(q < 1 ? `☁ ${n}m` : H.s, 0, 40, H.c); } // 거리 숫자가 0.5초 동안 세어 올라감
  if (H.d) { const gy = 14 * S, pb = H.pb || 0, mx = Math.max(250, pb * 1.12, H.d * 1.08), Xv = v => Math.min(1, v / mx) * W, q = Math.min(1, k / .5), n = H.d * (1 - (1 - q) ** 3);
    x.fillStyle = 'rgba(20,14,34,.8)'; rr(-3, gy - 3, W + 6, 13, 6); x.fill(); x.fillStyle = H.c; rr(0, gy, Math.max(6, Xv(n)), 7, 3.5); x.fill();
    x.font = `800 ${Math.round(10 * S)}px system-ui`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(20,14,34,.9)';
    for (const v of [50, 100, 200, 300, 500]) { if (v > mx) break; const tx = Xv(v); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(tx - 1, gy - 2, 2, 11); x.strokeText(`${v}m`, tx, gy + 22 * S); x.fillStyle = '#e8f4ff'; x.fillText(`${v}m`, tx, gy + 22 * S); }
    if (pb) { const tx = Xv(pb); x.fillStyle = '#ffd166'; x.fillRect(tx - 1.5, gy - 12 * S, 3, 20 * S); x.beginPath(); x.moveTo(tx + 1.5, gy - 12 * S); x.lineTo(tx + 12 * S, gy - 8 * S); x.lineTo(tx + 1.5, gy - 4 * S); x.fill(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(Xv(n), gy + 3.5, 6 * S, 0, TAU); x.fill(); x.strokeStyle = H.c; x.lineWidth = 2.5; x.stroke(); x.textAlign = 'left'; }
  lines.forEach(([t, c], i) => big(t, (H.d ? 44 : 0) * S + (i + 1) * 26 * S - 4 * S, 19, c));
  x.restore(); }
// 줄줄이 날리기(12/7 평가 '우리만의 장치로'): 날아가는 적이 길에 있는 다른 적을 부딪쳐 함께 섬 밖으로 민다(보스·큰 적 제외)
function tossChain(m, ux, uy) { for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.boss || o.D.fly || o.tossT > G.t) continue; if (hyp(o.x - m.x, o.y - m.y) > .95) continue;
  o.chainT = G.t; knock(o, ux, uy, 6); if (o.tossT > G.t) { o.chainT = G.t; G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .9, t: 0, life: .25, c: '#bfe8ff' }); noise(.12, .25, 1400, 1.2); } } }

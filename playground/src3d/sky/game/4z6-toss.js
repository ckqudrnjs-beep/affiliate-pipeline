/* ---------- 섬 밖으로 날려 보내기 (12/6 BK 고름: 친구에게 보여 줄 5초 장면) ----------
   섬 끝 가까이 있는 적을 3연타 마무리(모든 직업)나 센 밀치기로 치면, 끝까지 쭉 밀려 나가
   하늘로 솟았다가 구름 아래로 빙글빙글 사라진다. 날아간 거리(m)·연속 기록·최고 기록이 뜨고,
   떨어진 적도 보통 전리품을 발밑에 남긴다(거리만큼 금화 덤). */
let TOSS_FIN = 0; // 3연타 마무리가 때리는 동안 1
const TOSS = { n: 0, t: -9 }, TOSS_STK_MIN = 20; /* r19: 연속 날리기로 세는 최소 거리(m) */
// 밀리는 쪽으로 섬 끝까지 몇 칸인지(막힌 칸이나 3칸 안에 끝이 없으면 0)
function tossEdge(m, ux, uy) { const W = G.Wd;
  for (let s = .3; s <= 7.5; s += .25) { const x = m.x + ux * s, y = m.y + uy * s, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return s; if (W.block[W.id(X, Y)]) return 0; if (ground(W, x, y) === 0) return s; }
  return 0; }
// knock()에서 부름: 끝이 가까우면 끝을 넘을 만큼 세게 민다
function tossKb(m, dx, dy, f) { if (m.D.fly) return [dx, dy, f]; const up = m.liftT > G.t, fin = TOSS_FIN || up, strong = f >= (up ? 1.5 : 3.5); if (!fin && !strong) return [dx, dy, f]; /* 띄운 적(셋째 스킬 띄우기)은 약하게 밀어도, 더 먼 끝에서도 날아감 */
  if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } // 망치 땅울림처럼 적 자리에서 터지면 플레이어 반대쪽으로
  const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, s = tossEdge(m, ux, uy); if (!s || s > (fin ? 3.4 : 2.2) * tbRange(m) * (up ? 1.5 : 1)) return [dx, dy, f]; // 12/7: 섬 끝에서 조금 더 멀어도 날아가게(더 자주)
  m.tossT = G.t + 1.5; m.tossS = s; m.tossSk = SKNOW && SKNOW.name || (TOSS_FIN ? '3연타 마무리' : ''); /* r16 엽서: 어떤 기술로 날렸나 */ m.tossU = [ux, uy]; m.kx = 0; m.ky = 0; if (up) { m.liftT = 0; m.stun = 0; } return [ux, uy, Math.max(f, (s + 1) * 8)]; } // 여러 발(세 갈래 화살)이 겹쳐도 한 번만큼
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
  const n1 = G.t - TOSS.t < 4 ? TOSS.n + 1 : 1;
  const d = Math.round((18 + sp * 6.2 + (m.tossS || 0) * 16) * (m.elite ? 1.3 : 1) * tbDist(m) * (1 + Math.min(n1 - 1, 5) * .08));
  const cnt = d >= TOSS_STK_MIN; if (cnt) { TOSS.n = n1; TOSS.t = G.t; } else if (G.t - TOSS.t >= 4) TOSS.n = 0; /* r19: 연속 날리기는 20m 넘게 날린 것만 셈(짧게 떨어진 것은 이어 주지도 끊지도 않음) */ m.tossD = d; spFeed(m, d); /* 바람 정령이 바람 조각을 먹음 */
  const c = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff';
  TOSS.hud = { s: `☁ ${d}m`, d, c, t: 0, m, sub: d >= 200 ? '하늘 끝까지!' : '' }; /* r16: 거리는 날아가는 적 옆에서만 세어 올라가고, 왼쪽 위 도장은 다 센 뒤 작은 요약으로 */ TOSS.cam = m; TOSS.big = d >= 80; /* r14 C팀 '날아가는 적이 안 보이고 글씨만': 80m 넘으면 화면을 조금 멀리·적을 더 따라가고, 큰 글씨는 0.55초 늦게(먼저 적 머리 위 거리표가 따라감) */ // 거리 글씨는 화면 가운데 큰 글씨(피해 숫자와 안 겹치게), 카메라는 잠깐 날아가는 적 쪽으로
  P.flags.tossN = (P.flags.tossN || 0) + 1; if (cnt && TOSS.n > (P.flags.tossStk || 0)) P.flags.tossStk = TOSS.n;
  const best = P.flags.tossBest || 0; TOSS.hud.pb = best;
  if (d > best) { P.flags.tossBest = d; if (best) { TOSS.hud.sub = '새 기록!'; /* r15: 세어 올라가는 숫자와 다른 숫자가 같이 보여 헷갈림 → 숫자 빼기 */ TOSS.hud.rec = 1; tone(660, .18, 'triangle', .14); tone(990, .3, 'triangle', .12, 0, .12); } }
  if (cnt && TOSS.n >= 2) TOSS.ch = { n: TOSS.n, t0: performance.now(), chain: !!m.chainT }; /* r19: '줄줄이'는 이번 날리기가 다른 적에 밀려 떨어졌을 때만 작은 꼬리표(연속 수 이름은 늘 '연속 날리기') */ /* r18: 연속 수는 도장 줄이 아니라 주인공 옆 '×N' 쌓기(4zp tchDraw) */
  if (m.elite) { TOSS.hud.sub = TOSS.hud.sub || '정예를 날려 보냈어요!'; G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(m.lv * 4 * dT().gold), t: 0 }); }
  if (cnt && TOSS.n === 5) { const it = rollDrop(Math.min(m.lv, 99) + 1, P.find + dT().find + 120, P.cls); G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), it, t: 0 }); TOSS.hud.sub = '5연속! 선물 상자'; sfx('lvl'); } // 연속 5번: 좋은 물건 하나
  // 슝: 바람 가르는 소리 + 멀어지는 휘파람
  noise(.45, .22, 900, .8); tone(900, .55, 'sine', .07, 260, .05); rsx('whoosh', .55, .85);
  const mo = tmoStart(m, d, best); /* r16: 새 기록·100m·×3 연속이면 큰 장면(4zp-tossmo.js) */
  if (!mo && big && (TOSS.n >= 2 || m.elite || m.chainT || d >= 140)) G.slowT = .55; // 연속·새 기록·정예·줄줄이: 잠깐 느리게
  tbOnToss(m, d);
  if (!mo) G.hitstop = Math.max(G.hitstop, big ? .1 + Math.min(TOSS.n, 4) * .02 : .05); G.shake = Math.max(G.shake, big ? 6 : 3); if (TOSS.n >= 3) G.flash = Math.max(G.flash, .1);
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
function tossSc(m) { const p = Math.min(1, m.at / TOSS_LIFE); return m.mo ? 1.2 - p * .6 : 1.2 - p * .45; /* r19 '날아가는 적이 번진 덩어리'(r18 큰 장면 약 4.8배 → 그림 원본 화소보다 2~4배 늘어나 흐림): 보통 크기의 1.2배까지만, 멀어지며 작아짐. 큰 장면 맛은 카메라(섬 끝+구름 바다+주인공)와 긴 꼬리로 */ }
function tossA(m) { return Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .25)) * 4); }
// 그리기 덧붙임(drawMob에서, 몸 그림보다 먼저): 바람 꼬리 + 적 옆에서 세어 올라가는 거리 + 구름 바다에 풍덩
const tossCE = m => m.mo ? 1.15 : .8; /* r16: 거리 숫자가 다 세어지는 때(적의 날아간 시간) */
function tossFx(m, sx, sy) { const T = m.toss, h = T.h || (T.h = []), mo = m.mo, sc = tossSc(m), Z = (x.getTransform().a / lay.dpr) || 1, col = m.tcol || '#dcefff';
  { const M0 = x.getTransform(); m._scr = [(M0.a * sx + M0.e) / lay.dpr, (M0.d * (sy - 18 * sc) + M0.f) / lay.dpr]; } /* r19: 기록 띠가 날아가는 적을 피하게 화면 위치를 적어 둠(4zp tmoBanner) */
  if (mo) tmoGrabMark(m, sx, sy); /* 엽서: 꼭대기 한 장면을 찍을 프레임이면 이번엔 숫자를 안 그림 */
  if (m.at < TOSS_LIFE && (!mo || m.at - (T.lt == null ? -1 : T.lt) >= .016)) { T.lt = m.at; h.push([sx, sy - 18 * sc]); if (h.length > (mo ? 64 : 14)) h.shift(); /* r19: 작은 적 + 긴 꼬리 */ } /* 큰 장면: 느린 시간에도 꼬리 길이가 같게 게임 시간으로 */
  if (h.length > 1 && m.at < TOSS_LIFE + .1) { const fade = Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .3)) * 3); x.save(); x.lineCap = 'round';
    if (mo) { /* r16 큰 장면: 엮기 성질·직업 색의 굵은 꼬리 + 흰 심 */
      for (let i = 1; i < h.length; i++) { const k = i / h.length; x.globalAlpha = k * .8 * fade; x.strokeStyle = col; x.lineWidth = 3 + k * 15; x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); }
      x.globalCompositeOperation = 'lighter'; for (let i = 1; i < h.length; i++) { const k = i / h.length; x.globalAlpha = k * .7 * fade; x.strokeStyle = '#ffffff'; x.lineWidth = 1.5 + k * 5; x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); } }
    else { x.globalCompositeOperation = 'lighter'; for (let i = 1; i < h.length; i++) { const k = i / h.length; x.strokeStyle = `rgba(220,240,255,${(k * .38 * fade).toFixed(3)})`; x.lineWidth = 2 + k * 10; /* 12/7 r5 '흰 덩어리가 적을 가림' → 가늘고 옅게 */ x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); } }
    x.restore(); }
  /* r16 '같은 숫자가 두 군데': 거리는 여기(적 옆) 한 곳에서만 세어 올라감. 다 세면 왼쪽 위 도장이 이어받고 이건 사라짐 */
  if (m === TOSS.cam && !PCARD.now && m.at >= .06 /* r28 '0m' 큰 숫자: 세기 시작 첫 프레임은 안 그림 */ && m.at < TOSS_LIFE - .1 && !(TOSS.hud && TOSS.hud.m === m && TOSS.hud.t > 0) && !(TMO.bn && TMO.bn.m === m && m.at >= tossCE(m))) { /* 기록이면 다 센 순간 띠가 숫자를 이어받음 */ const CE = tossCE(m), q = Math.min(1, m.at / CE), n = Math.round(m.tossD * (1 - (1 - q) ** 3)), land = m.at - CE,
      pop = land > 0 ? 1 + Math.max(0, .18 - land) * 2.2 : 1, fs = (mo ? 34 : 22) * pop / Z, s = `${n}m`, M = x.getTransform(), dp = lay.dpr;
    x.save(); x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${fs}px system-ui`; const tw = x.measureText(s).width;
    let side = (T.vx - T.vy) >= 0 ? 1 : -1, tx = sx + side * (24 * sc + 10 / Z), ty = sy - 24 * sc; /* 화면 밖(위 메뉴·오른쪽 지도)으로 나가면 반대쪽·아래로 */
    const scrX = v => (M.a * v + M.e) / dp, scrY = v => (M.d * v + M.f) / dp;
    if (side > 0 && scrX(tx + tw) > lay.cw - 140) side = -1; else if (side < 0 && scrX(tx - tw) < 12) side = 1; tx = sx + side * (24 * sc + 10 / Z);
    if (scrY(ty - fs * .6) < Math.max(lay.ch * .075 + 50, G.bossBandR ? G.bossBandR[1] + 6 : 0)) ty = sy + fs * .7; /* r17: 보스 체력 띠도 피함 */ x.textAlign = side > 0 ? 'left' : 'right';
    if (mo) { x.restore(); tossNumBig(m, sx, sy, sc, n, pop); } else {
    x.lineWidth = 6 / Z; x.strokeStyle = 'rgba(25,18,40,.9)'; x.strokeText(s, tx, ty); x.fillStyle = m.tossD >= 200 ? '#ff8ad8' : m.tossD >= 140 ? '#ffd166' : m.tossD >= 80 ? '#bfe8ff' : '#ffffff'; x.fillText(s, tx, ty); x.restore(); } }
  tossTag(m, sx, sy, sc, Z); /* r23 여러 마리 날아가면 저마다 작은 거리표(4zw-fkcard.js) */
  if (m.at >= TOSS_LIFE - .2 && !T.spl && h.length) { T.spl = 1; rsx('splash', mo ? .6 : .4, .9 + Math.random() * .2); const [px, py] = h[h.length - 1]; // 12/7 r5: 구름 바다에 풍덩(흰 구름 물보라)
    const NS = mo ? 36 : 24; T.sp = Array.from({ length: NS }, (_, i) => { const a = Math.PI + (i / (NS - 1)) * Math.PI; return { x: px, y: py, vx: Math.cos(a) * rnd(60, mo ? 260 : 190), vy: Math.sin(a) * rnd(90, mo ? 300 : 230), r: rnd(11, mo ? 30 : 24) }; }); T.st = 0; T.px = px; T.py = py; if (mo) { G.shake = Math.max(G.shake, 5); tone(180, .4, 'sine', .12, 90); } }
  if (T.sp && T.st < (mo ? 1.1 : .5)) { const now = performance.now(); T.st += T.sl ? Math.min(.05, (now - T.sl) / 1000) : 1 / 60; T.sl = now; /* r18: 실제 시간(느린 프레임에서도 같은 길이) */ const L2 = mo ? 1.1 : .5, a = Math.max(0, 1 - T.st / L2); x.save(); x.fillStyle = `rgba(246,250,255,${(a * .85).toFixed(3)})`;
    for (const q of T.sp) { const t = T.st; x.beginPath(); x.arc(q.x + q.vx * t, q.y + q.vy * t + 420 * t * t, q.r * (1 + t * 2.2), 0, TAU); x.fill(); }
    { const t = T.st, h2 = (mo ? 170 : 120) * Math.sin(Math.min(1, t / .35) * Math.PI / 2), w2 = 26 * (1 - t / L2) + 6; x.fillStyle = `rgba(255,226,140,${(a * .55).toFixed(3)})`; x.fillRect(T.px - w2 / 2, T.py - h2, w2, h2); } /* 12/7 r7: 풍덩 노란 기둥 */
    if (mo) tossCloudRing(T, L2, col);
    if (mo) { /* r16: 구름 바다를 뚫는 고리 둘(성질 색 + 흰색) */ for (let j = 0; j < 2; j++) { const t = Math.max(0, T.st - j * .12), r = 24 + Math.sqrt(t / L2) * (j ? 150 : 230), al = Math.max(0, 1 - t / (L2 - j * .12)); if (!t) continue; x.globalAlpha = al; x.strokeStyle = j ? '#ffffff' : col; x.lineWidth = (j ? 4 : 9) * al + 1; x.beginPath(); x.ellipse(T.px, T.py, r, r * .32, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
    x.restore(); }
  const k = (m.at - (TOSS_LIFE - .2)) / .45; if (k > 0 && k < 1 && h.length) { const [px, py] = h[h.length - 1], r = Math.sin(k * Math.PI) * 22, a = Math.sin(k * Math.PI);
    x.save(); x.translate(px, py); x.rotate(k * 1.2); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.fillStyle = '#fff6c8';
    x.beginPath(); for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * .22 : r; x.lineTo(Math.cos(i / 8 * TAU) * rr2, Math.sin(i / 8 * TAU) * rr2); } x.closePath(); x.fill();
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r * .9); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .9, 0, TAU); x.fill(); x.restore(); }
}
// 카메라: 날려 보낸 뒤 1.6초(큰 장면은 2.1초) 동안 플레이어와 날아가는 적 사이쯤을 비춤(4-play 카메라에서 부름)
function tossCamT(P) { const m = TOSS.cam, k = m && !m.toss ? 0 : m ? Math.max(0, 1 - m.at / (m.mo ? 2.1 : 1.6)) : 0; if (!k) { TOSS.cam = null; return [P.x, P.y]; }
  const w = (m.mo ? .52 : TOSS.big ? .6 : .42) * Math.min(1, k * (m.mo ? 5 : 2.5)), /* r19 큰 장면: 적만 따라가지 않고 주인공(섬 끝)과 날아가는 적 가운데쯤을 비춤 — 섬 끝·주인공·작은 적·긴 꼬리·구름 바다가 한 화면에 */ dn = m.mo ? tossY(m) / TH * w : 0; /* 12/7 r7: 주인공이 화면 밖으로 안 나가게 · r16 큰 장면: 솟고 떨어지는 높이까지 따라감 */ return [P.x + (m.x - P.x) * w + dn, P.y + (m.y - P.y) * w + dn]; }
// 왼쪽 위 작은 도장: 적 옆 숫자가 다 세어진 뒤 요약(거리 + 막대 + 연속/기록 한 줄). 메뉴 창이 열리면 숨김
function tossHud(cw, ch) { if (PANEL) return; const S = clamp(Math.min(cw, ch * 1.8) / 900, .72, 1.2) * .85 * hudK(cw, ch), touch = TOUCH.on, X0 = SAFE_L() + 14, y0 = (touch ? 92 : 22) + 34 * S;
  tmoBanner(cw, ch); tchDraw(cw, ch); const H = TOSS.hud; if (!H) { pcBtn(X0, y0 - 30 * S, S); return; } const m = H.m;
  if (H.t <= 0 && (m && m.toss && m.at < tossCE(m) + .25 && G.mobs.includes(m) || TMO.bn)) { pcBtn(X0, y0 - 30 * S, S); return; } /* 아직 적 옆에서 세는 중이거나 기록 띠가 떠 있음(한 번에 하나만) */
  { const now = performance.now(); H.t += H.lt ? Math.min(.05, (now - H.lt) / 1000) : 1 / 60; H.lt = now; } const k = H.t; if (k > 2.6) { TOSS.hud = null; return; } /* r18: 실제 시간(느린 프레임에서 도장이 오래 남던 것) */
  const pop = k < .1 ? .85 + k / .1 * .2 : 1.05 - Math.min(.05, (k - .1)), a = Math.min(1, (2.6 - k) * 4, k * 8), slide = (1 - Math.min(1, k / .15)) * 18; /* r16: 왼쪽 끝에서 잘리지 않게 안쪽에서 들어옴 */
  x.save(); x.globalAlpha = a; x.textAlign = 'left'; x.lineJoin = 'round'; x.translate(X0 + slide, y0); x.scale(pop, pop);
  const big = (s, y, sz, c) => { x.font = `900 ${Math.round(sz * S)}px system-ui`; x.lineWidth = 6 * S; x.strokeStyle = 'rgba(25,18,40,.88)'; x.strokeText(s, 0, y); x.fillStyle = c; x.fillText(s, 0, y); };
  const W = 250 * S, lines = [H.stk && [H.stk, '#bfe8ff'], H.sub && [H.sub, H.rec ? '#ffd166' : '#fff1c8']].filter(Boolean).slice(0, touch ? 1 : 2), top = tdrTop(), bh = 34 * S + (H.d ? 44 * S : 0) + lines.length * 24 * S + (top ? 10 * S : 0);
  x.fillStyle = 'rgba(20,14,34,.55)'; rr(-10 * S, -34 * S, W + 20 * S, bh + 10 * S, 12 * S); x.fill(); x.fillStyle = H.c; x.fillRect(-10 * S, -34 * S, 5 * S, bh + 10 * S); /* 받침(도장) */
  big(H.s, 0, 32, H.c);
  if (H.d) { const gy = 14 * S + (top ? 10 * S : 0), pb = H.pb || 0, mx = Math.max(250, pb * 1.12, H.d * 1.08, top ? top.v * 1.06 : 0), Xv = v => Math.min(1, v / mx) * W, n = H.d * Math.min(1, k / .25);
    x.fillStyle = 'rgba(20,14,34,.8)'; rr(-3, gy - 3, W + 6, 13, 6); x.fill(); x.fillStyle = H.c; rr(0, gy, Math.max(6, Xv(n)), 7, 3.5); x.fill();
    x.font = `800 ${Math.round(10 * S)}px system-ui`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(20,14,34,.9)';
    { let lr = -1e9; for (const v of [50, 100, 200, 300, 500, 1000]) { if (v > mx) break; const tx = Xv(v); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(tx - 1, gy - 2, 2, 11); const s = `${v}m`, hw = x.measureText(s).width / 2, cx = clamp(tx, hw, W - hw); if (cx - hw < lr + 6 * S) continue; /* r28 스토어 07 '5100200300m': 눈금 글씨가 붙으면 그 글씨는 건너뜀(눈금은 그대로) */ lr = cx + hw; x.strokeText(s, cx, gy + 22 * S); x.fillStyle = '#e8f4ff'; x.fillText(s, cx, gy + 22 * S); } }
    if (pb) { const tx = Xv(pb); x.fillStyle = '#ffd166'; x.fillRect(tx - 1.5, gy - 12 * S, 3, 20 * S); x.beginPath(); x.moveTo(tx + 1.5, gy - 12 * S); x.lineTo(tx + 12 * S, gy - 8 * S); x.lineTo(tx + 1.5, gy - 4 * S); x.fill(); }
    if (top) { /* r16: 오늘 1위 깃발 + 이름 */ const tx = Xv(top.v); x.fillStyle = '#ff8ad8'; x.fillRect(tx - 1.5, gy - 20 * S, 3, 28 * S); x.beginPath(); x.moveTo(tx + 1.5, gy - 20 * S); x.lineTo(tx + 13 * S, gy - 15 * S); x.lineTo(tx + 1.5, gy - 10 * S); x.fill();
      x.font = `800 ${Math.round(10 * S)}px system-ui`; x.textAlign = 'right'; const nm = `1위 ${top.nick}`; x.strokeText(nm, tx - 4, gy - 11 * S); x.fillStyle = '#ffc8ec'; x.fillText(nm, tx - 4, gy - 11 * S); x.textAlign = 'center'; }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(Xv(n), gy + 3.5, 6 * S, 0, TAU); x.fill(); x.strokeStyle = H.c; x.lineWidth = 2.5; x.stroke(); x.textAlign = 'left'; }
  lines.forEach(([t, c], i) => big(t, (H.d ? 44 : 0) * S + (top ? 10 * S : 0) + (i + 1) * 24 * S - 4 * S, 17, c));
  x.restore(); pcBtn(X0, y0 - 34 * S + bh + 18 * S, S); }
// 줄줄이 날리기(12/7 평가 '우리만의 장치로'): 날아가는 적이 길에 있는 다른 적을 부딪쳐 함께 섬 밖으로 민다(보스·큰 적 제외)
function tossChain(m, ux, uy) { for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.boss || o.D.fly || o.tossT > G.t) continue; if (hyp(o.x - m.x, o.y - m.y) > .95) continue;
  o.chainT = G.t; knock(o, ux, uy, 6); if (o.tossT > G.t) { o.chainT = G.t; G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .9, t: 0, life: .25, c: '#bfe8ff' }); noise(.12, .25, 1400, 1.2); } } }

/* ---------- 손맛 원칙(12/7 바이블 스터디 #3·#4, Vlambeer 「The Art of Screenshake」) ----------
   #3 흔적: 쓰러진 자리에 눌린 풀 자국과 부스러기가 12초 남는다(최대 40개, 어둠 굴 얼룩과 따로).
   #4 가끔 터짐: 보통 적의 3분의 1은 쓰러질 때 '펑' 하고 크게 터진다(피해 없음, 보는 맛만). */
const FEEL = { mk: [] };
const FEEL_C = ['#6a5038', '#8a6a48', '#5a4a3a', '#a08060', '#4a5a3a'];
function feelKill(m, fell) { if (fell || !G || !G.Wd) return; const D = m.D, big = D.boss ? 2.2 : D.mini ? 1.6 : m.elite ? 1.3 : 1;
  const bits = []; for (let i = 0; i < 3 + Math.round(big * 2); i++) { const a = Math.random() * TAU, d = rnd(.15, .55) * big; bits.push([Math.cos(a) * d, Math.sin(a) * d, rnd(2, 4.5) * Math.sqrt(big), pick(FEEL_C), Math.random() * TAU]); }
  FEEL.mk.push({ x: m.x, y: m.y, t: G.t, r: (.35 + Math.random() * .15) * big, bits, wd: G.Wd }); if (FEEL.mk.length > 40) FEEL.mk.shift();
  if (!D.boss && !D.mini && Math.random() < .33) { G.fx.push({ k: 'ehit', e: 'phys', x: m.x, y: m.y, z: 12, big: true, t: 0, life: .45 }, { k: 'ring', x: m.x, y: m.y, r: 1.5, t: 0, life: .35, c: '#ffd9a0' });
    G.shake = Math.max(G.shake, 4); noise(.18, .22, 220, .7);
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = rnd(3, 7); G.parts.push({ k: 'chip', x: m.x, y: m.y, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(150, 320), t: 0, life: rnd(.6, 1), c: pick(FEEL_C), s: rnd(2.5, 4.5), rot: Math.random() * 6 }); } } }
function feelGround() { if (!FEEL.mk.length) return; const W = G.Wd; x.save();
  for (const s of FEEL.mk) { const age = G.t - s.t; if (s.wd !== W || age > 12 || age < 0) continue; const [sx, sy] = iso(s.x, s.y), a = Math.min(1, (12 - age) / 3, age * 6);
    x.globalAlpha = .32 * a; x.fillStyle = '#3a2c1c'; x.beginPath(); x.ellipse(sx, sy, s.r * 46, s.r * 23, 0, 0, TAU); x.fill();
    x.globalAlpha = .9 * a; for (const [bx, by, bs, bc, br] of s.bits) { const [px, py] = iso(s.x + bx, s.y + by); x.fillStyle = bc; x.beginPath(); x.moveTo(px + Math.cos(br) * bs, py + Math.sin(br) * bs * .5); x.lineTo(px + Math.cos(br + 2.2) * bs * .8, py + Math.sin(br + 2.2) * bs * .4); x.lineTo(px + Math.cos(br + 4.1) * bs * .9, py + Math.sin(br + 4.1) * bs * .45); x.closePath(); x.fill(); } }
  x.restore(); FEEL.mk = FEEL.mk.filter(s => G.t - s.t <= 12 && G.t >= s.t); }
/* 12/7 BK '한눈에 보이는 재미' 평가: 주인공·가까운 적 앞을 가리는 나무·소품은 반투명(그림 칸이 주인공 몸 칸과 겹치면) */
function propFade(o, m, sx, sy, hs) { const P = G.P; if (o.x + o.y <= P.x + P.y) return 1; const L = sx - m[4] * hs, T = sy - m[5] * hs, R = L + m[2] * hs, B = T + m[3] * hs;
  const cover = (wx, wy, hw, hh) => { if (wx + wy >= o.x + o.y) return false; const [ex, ey] = iso(wx, wy); return ex + hw > L && ex - hw < R && ey > T + 6 && ey - hh < B - 6; };
  if (cover(P.x, P.y, 18, 64)) return .38; for (const q of G.mobs) if (!q.dead && q.st !== 'idle' && hyp(q.x - P.x, q.y - P.y) < 7 && cover(q.x, q.y, 14, 40)) return .55; return 1; }
/* 12/7 BK '한눈에 보이는 재미': 내가 치면 섬 밖으로 날아갈 적은 발밑에 금 + 끝 쪽 화살표(멈춘 화면에서도 '저기로 날리면 되겠다'가 보이게) */
function edgeMark(m, dt) { if ((m.emT = (m.emT || 0) - dt) > 0) return; m.emT = .35; m.eK = 0; const P = G.P; if (m.dead || m.D.fly || m.D.big || m.hang || isleOff()) return;
  const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy); if (d > 8 || d < .2) return; const ux = dx / d, uy = dy / d, e = tossEdge(m, ux, uy), lim = isHeavy(m) ? 1.6 : 2.6; if (e > 0 && e <= lim) { m.eK = 1; m.eU = [ux, uy]; m.eD = e; } }
function edgeGround() { for (const m of G.mobs) { if (!m.eK || m.dead) continue; const [mx, my] = iso(m.x, m.y), [ex, ey] = iso(m.x + m.eU[0] * m.eD, m.y + m.eU[1] * m.eD), pu = .55 + .35 * Math.sin(G.t * 6 + m.x);
    x.save(); x.globalAlpha = pu; x.strokeStyle = "#ffe08a"; x.lineWidth = 3; x.lineCap = "round"; x.setLineDash([6, 6]); x.lineDashOffset = -G.t * 30; x.beginPath(); x.moveTo(mx, my); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
    const a = Math.atan2(ey - my, ex - mx); x.fillStyle = '#ffe08a'; x.beginPath(); x.moveTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8); x.lineTo(ex + Math.cos(a + 2.5) * 8, ey + Math.sin(a + 2.5) * 8); x.lineTo(ex + Math.cos(a - 2.5) * 8, ey + Math.sin(a - 2.5) * 8); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(60,40,20,.7)'; x.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const b = k * 1.6 + m.x; x.beginPath(); x.moveTo(mx, my + 2); x.lineTo(mx + Math.cos(b) * 12, my + 2 + Math.sin(b) * 6); x.lineTo(mx + Math.cos(b + .4) * 18, my + 2 + Math.sin(b + .4) * 8); x.stroke(); } x.restore(); } }

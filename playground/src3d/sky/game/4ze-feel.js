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

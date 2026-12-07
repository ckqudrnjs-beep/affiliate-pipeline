// 날리기 빌드 축(12/7 BK 고름 '날리기를 빌드 축으로', r4 C팀 '날리기가 다른 장치와 이어지지 않아 곁가지'):
// ① 장비 옵션 셋: 날리기 범위(섬 끝에서 더 멀리 있어도 날아감)·날린 적 터짐(둘레 피해)·날리기 거리(기록)
// ② 새김 말씀 셋: 돌풍(무기)·회오리(장신구)·불씨(무기: 날린 자리에 불씨가 남아 적을 태움)
// ③ 바람길: 마을 아닌 섬마다 끝자락 한 곳. 그 둘레에서 날리면 더 잘 날아가고 거리 ×1.6
// ④ 스트라이크: 한 무리를 남김없이 모두 섬 밖으로 날리면 큰 글씨 + 금화·좋은 물건
// ⑤ 오늘의 날리기 순위: P.flags.td {best, day, at} → 서버 순위(skyrank td)
AFX.push({ k: 'trng', d: '날리기 범위 +{}%', w: 'WJ', v: [15, 40] }, { k: 'tboom', d: '날린 적이 터져 둘레에 피해 {}%', w: 'W', v: [30, 80] }, { k: 'tdist', d: '날리기 거리 +{}%', w: 'AJ', v: [10, 25] });
for (const a of AFX.slice(-3)) AFXK[a.k] = a;
Object.assign(ADJ, { trng: '멀리 미는', tboom: '터뜨리는', tdist: '높이 띄우는' });
RWORD.push({ id: 'squall', n: '돌풍 말씀', seq: ['sky', 'iron', 'sky'], w: 'W', lv: 12, fx: { kb: 40, trng: 40, tboom: 60 } },
  { id: 'whirl', n: '회오리 말씀', seq: ['sky', 'fire'], w: 'J', lv: 8, fx: { tdist: 25, trng: 20 } },
  { id: 'ember', n: '불씨 말씀', seq: ['fire', 'sky', 'fire'], w: 'W', lv: 18, fx: { tember: 1, tboom: 40, dmgp: 15 } });
function tbCalc(P, m) { P.trng = m.trng || 0; P.tboom = m.tboom || 0; P.tdist = m.tdist || 0; P.tember = m.tember || 0; }
const TB = { wd: null, gust: [], emb: [] };
// 바람길 자리: 섬 둘레에서 바깥 2칸이 허공인 걷는 칸
function tbSetup() { const W = G.Wd; TB.wd = W; TB.gust = []; TB.emb = []; tdrLoad(); /* r19: 첫 날리기 전에 오늘 순위를 받아 둠(첫 도장에도 'N위까지 m') */ if (!W || !W.fi || twOn()) return;
  for (const k of W.fi) { if (k === W.town) continue; const s = W.islands[k];
    for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, r = s.r * rnd(.7, 1.05), x2 = s.cx + Math.cos(a) * r, y2 = s.cy + Math.sin(a) * r, ux = Math.cos(a), uy = Math.sin(a);
      if (!walk(W, x2, y2) || !walk(W, x2 - ux * .8, y2 - uy * .8)) continue; let e = 0; for (let d = .5; d <= 2.2; d += .3) { const X = Math.floor(x2 + ux * d), Y = Math.floor(y2 + uy * d); if (!W.inb(X, Y) || (!W.block[W.id(X, Y)] && ground(W, x2 + ux * d, y2 + uy * d) === 0)) { e = d; break; } }
      if (!e) continue; TB.gust.push({ x: x2, y: y2, ux, uy }); break; } } }
function tbGust(m) { for (const g of TB.gust) if (hyp(g.x - m.x, g.y - m.y) < 2.6) return g; return null; }
// tossKb에서: 섬 끝을 얼마나 멀리까지 보고 날릴지 배수
function tbRange(m) { return (1 + (G.P.trng || 0) / 100) * (tbGust(m) ? 1.5 : 1) * (isHeavy(m) ? .55 : 1) * (m.wlT > G.t ? 1.3 : 1); }
// tossKill에서: 거리 배수 + 터짐·불씨·스트라이크·오늘 기록
function tbDist(m) { const g = tbGust(m); m.tbG = !!g; return (1 + (G.P.tdist || 0) / 100) * (g ? 1.6 : 1) * (m.wlT > G.t ? 1.4 : 1) * (m.f2kT > G.t ? 1.4 : 1); }
function tbOnToss(m, d) { const P = G.P;
  if (m.tbG) { TOSS.hud.stk = TOSS.hud.stk ? TOSS.hud.stk + ' · 바람길!' : '바람길!'; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.2, t: 0, life: .45, c: '#b6f0a0' }); }
  if (P.tboom) { const dm = Math.max(2, Math.round(weapAvg(P, false) * P.tboom / 100 * (1 + P.dmgp / 100))); G.fx.push({ k: 'ehit', e: 'fire', x: m.x, y: m.y, z: 6, big: true, t: 0, life: .5 }, { k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .35, c: '#ffb070' }); noise(.25, .3, 300, .6);
    for (const o of mobsIn(o => o !== m && !o.dead && hyp(o.x - m.x, o.y - m.y) < 1.8 + o.r)) hitMob(o, dm, false, { kb: 3, fx: m.x, fy: m.y, col: '#ff9a4a' }); }
  if (P.tember) TB.emb.push({ x: m.x, y: m.y, t: 0, life: 4, tk: 0, d: Math.max(1, Math.round(weapAvg(P, false) * .3 * (1 + P.dmgp / 100))) });
  // 스트라이크: 이 적의 무리가 모두 쓰러졌고 그 가운데 날려 보낸 게 3마리 이상, 살아남은 게 없음
  const pk = m.pk; if (pk && !pk.tbS && pk.mobs.length >= 3 && pk.mobs.every(o => o.dead) && pk.mobs.every(o => o.fl)) { pk.tbS = 1;
    TOSS.hud.sub = '스트라이크! 무리를 모두 날렸어요'; TOSS.hud.rec = 1; G.slowT = Math.max(G.slowT || 0, .7); G.flash = Math.max(G.flash, .16); sfx('lvl');
    G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(pk.mobs.length * m.lv * 3 * dT().gold), t: 0 });
    G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), it: rollDrop(Math.min(m.lv, 99) + 1, P.find + dT().find + 80, P.cls), t: 0 }); P.flags.tbStrike = (P.flags.tbStrike || 0) + 1; }
  // 오늘(KST)의 최고 거리: 순위에 올라감
  const day = kstDay(), T = P.flags.td && P.flags.td.day === day ? P.flags.td : (P.flags.td = { best: 0, day, at: 0 }); tdrLoad(); if (d > T.best) { T.best = d; T.at = Date.now(); if (!TOSS.hud.sub) TOSS.hud.sub = tdrHint(d); } }
// 12/7 r7 C팀 '다음 목표가 늘 보이게': 오늘 날린 기록이 있으면 오른쪽 위 할 일 줄에 오늘 최고·순위·다음까지
function tdTrack() { const P = G.P, T = P.flags.td; if (!T || T.day !== kstDay() || !T.best) return null; tdrLoad(); return [`날리기 오늘 ${T.best}m`, tdrHint(T.best) || '섬 끝에서 마무리하면 더 멀리 날아가요']; }
// 12/7 r5 '날린 뒤 오늘 몇 위인지': 오늘 순위(상위 30)를 3분에 한 번만 받아 두고, 오늘 최고가 오르면 '오늘 N위 · 다음까지 +m'
const TDR = { at: 0, day: '', v: null };
function tdrLoad() { if (Date.now() - TDR.at < 180e3 || location.protocol === 'file:') return; TDR.at = Date.now();
  fetch('/api/skyrank?k=td&d=0&lang=all').then(r => r.json()).then(j => { const L = (j.list || []).filter(r => +r.v > 0); TDR.v = L.map(r => +r.v || 0).sort((a, b) => b - a); TDR.top = L.reduce((t, r) => !t || +r.v > t.v ? { v: +r.v, nick: String(r.nick || '').slice(0, 10) } : t, null); TDR.day = kstDay(); }).catch(() => {}); }
/* r16: 거리 막대에 오늘 1위 깃발(이름) · 큰 장면 '오늘 N위' */
const tdrTop = () => TDR.top && TDR.top.nick && TDR.day === kstDay() ? TDR.top : null;
function tdrRank(d) { const L = TDR.v; if (!L || TDR.day !== kstDay()) return 0; const n = L.filter(v => v > d).length + 1; return L.length >= 30 && n > L.length ? 0 : n; }
function tdrHint(b) { const L = TDR.v; if (!L || TDR.day !== kstDay()) return ''; const up = L.filter(v => v > b);
  if (!up.length) return `오늘 1위 · ${b}m`; if (L.length >= 30 && up.length >= L.length) return `오늘 순위까지 +${L[L.length - 1] - b + 1}m`;
  return `오늘 ${up.length + 1}위 · ${up.length}위까지 ${up[up.length - 1] - b + 1}m`; /* r19 '다음 목표가 숫자로': 몇 위까지 몇 m */ }
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function tbTick(dt) { if (!G || !G.Wd) return; if (TB.wd !== G.Wd) tbSetup(); pwTick(dt); isleTick(dt);
  for (const e of TB.emb) { e.t += dt; e.tk -= dt; if (Math.random() < .5) G.parts.push({ k: 'spark', x: e.x + rnd(-.7, .7), y: e.y + rnd(-.7, .7), z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .5, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.4 });
    if (e.tk <= 0) { e.tk = .5; for (const o of mobsIn(o => !o.dead && hyp(o.x - e.x, o.y - e.y) < 1.4 + o.r)) hitMob(o, e.d, false, { col: '#ff9a4a' }); } }
  TB.emb = TB.emb.filter(e => e.t < e.life); }
// 바닥 그림: 바람길(바깥을 가리키는 초록 바람 고리와 화살) + 불씨 자리
function tbGround() { if (TB.wd !== G.Wd) return; const t = G.t;
  for (const g of TB.gust) { const [sx, sy] = iso(g.x, g.y); if (Math.abs(g.x - G.P.x) + Math.abs(g.y - G.P.y) > 30) continue; x.save(); x.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const k = ((t * .8 + i / 3) % 1); x.globalAlpha = .85 * (1 - k); x.strokeStyle = i % 2 ? '#eaffd8' : '#8fe070'; x.lineWidth = 4; x.beginPath(); x.ellipse(sx, sy, 20 + k * 40, (20 + k * 40) * .5, 0, 0, TAU); x.stroke(); }
    const [ex, ey] = iso(g.x + g.ux * 1.6, g.y + g.uy * 1.6), dx = ex - sx, dy = ey - sy, l = hyp(dx, dy) || 1; x.globalAlpha = .95; x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.shadowColor = '#5ac84a'; x.shadowBlur = 8;
    for (let j = 0; j < 2; j++) { const o = ((t * 1.2 + j * .5) % 1) * .6, px = sx + dx * o, py = sy + dy * o, ax = px + dx / l * 16, ay = py + dy / l * 16; x.beginPath(); x.moveTo(px, py); x.lineTo(ax, ay); x.moveTo(ax, ay); x.lineTo(ax - dx / l * 8 - dy / l * 6, ay - dy / l * 8 + dx / l * 6); x.moveTo(ax, ay); x.lineTo(ax - dx / l * 8 + dy / l * 6, ay - dy / l * 8 - dx / l * 6); x.stroke(); }
    x.restore(); }
  for (const e of TB.emb) { const [sx, sy] = iso(e.x, e.y), a = Math.min(1, (e.life - e.t) * 2); x.save(); x.globalAlpha = .35 * a; x.fillStyle = '#ff7a3a'; x.beginPath(); x.ellipse(sx, sy, 1.4 * 32, 1.4 * 16, 0, 0, TAU); x.fill(); x.restore(); } }

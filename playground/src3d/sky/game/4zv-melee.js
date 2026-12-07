/* ---------- r23b 싸움 덩어리 풀기 (r22 PC 스팀 평가 전투 6: '적이 비치는 덩어리 · 나무가 반투명으로 덮음 · 숫자가 약함 · 보스 예고가 안 보임') ----------
   1) 적은 늘 또렷하게: 주인공 앞을 가리는 적도 옅게 하지 않는다(주인공은 어차피 맨 위에 그림, 4zq-hero.js HFADE_MOB=1).
      빛이 쌓인 칸의 적 덧그림(mobRimOver)도 거의 불투명하게(5-draw.js).
   2) 적끼리 살짝 떨어지기(mzSpread): 주인공 둘레 10칸 안 가까운 적 48마리까지만, 그림 크기만큼 서로 부드럽게 밀어냄(쌍마다 한 번, 프레임당 최대 0.05칸).
      보스·둥지지기는 안 밀리고(남을 밀기만), 날아가는 적·매달린 적·떨어지는 적은 뺌. 벽·섬 끝은 move()가 막음.
   3) 소품(나무 등)이 주인공·싸우는 적을 가리면 50% 반투명 대신 '거의 투명(14%) + 짙은·밝은 두 겹 테두리'로(mzProp). 0.15초쯤에 걸쳐 바뀜.
   4) 피해 숫자 크기·굵기·색: 내 평소 한 방(G.dAvg) 대비. 작은 피해(45% 밑·지속 피해)는 작고 회색, 보통은 흰 21px, 큰 피해는 37px까지 크고 옅은 금빛, 치명타는 32~48px 금빛.
   5) 보스·위험 예고: 처음부터 붉은 바닥 + 짙은 바깥 테 + 밝은 테, 차오르는 안쪽, 끝 무렵 흰 깜빡임. 앞쪽 반 테는 적 그림 위에도 한 번 더(큰 몸에 가려지지 않게).
   6) PC 보통 난이도 2~7장 보통 무리(3마리 이상, 보스 무리 빼고)에 한 마리 더. 대신 그 무리 경험치·전리품 확률은 n/(n+1)로 나눠 보상 속도는 그대로(mzPack). */
const MZ = { n: 0, pairs: 0, off: 0, packOff: 0, ring: new Map() };
/* ---- 2) 적끼리 떨어지기 ---- */
const MZ_N = 48, MZ_R = 10;
function mzRad(m) { const D = m.D; return D.big || D.boss ? 1.1 : D.mini ? .8 : m.elite ? .56 : D.fly ? .36 : .46; }
function mzSpread(dt) { if (MZ.off || !G.P || !G.mobs || G.mobs.length < 2) return; const P = G.P, C = [];
  for (const m of G.mobs) { if (m.dead || m.toss || m.hang || m.fl || m.charge > 0 || m.jmp) continue; const d = hyp(m.x - P.x, m.y - P.y); if (d < MZ_R) C.push([d, m]); }
  if (C.length < 2) return; if (C.length > MZ_N) { C.sort((a, b) => a[0] - b[0]); C.length = MZ_N; }
  const k = Math.min(1, dt * 20) * .5, cap = .08; let n = 0;
  for (let i = 0; i < C.length; i++) { const a = C[i][1], ra = mzRad(a), fa = a.D.big || a.D.boss || a.D.mini;
    for (let j = i + 1; j < C.length; j++) { const b = C[j][1], dx = a.x - b.x, dy = a.y - b.y; const R = ra + mzRad(b); if (Math.abs(dx) > R || Math.abs(dy) > R) continue; const d = hyp(dx, dy); if (d >= R) continue; n++;
      const fb = b.D.big || b.D.boss || b.D.mini; if (fa && fb) continue; let ux = dx, uy = dy, l = d; if (l < 1e-3) { const t = (a.id * 97 + b.id * 13) % TAU; ux = Math.cos(t); uy = Math.sin(t); l = 1; }
      const s = Math.min(cap, (R - d) * k), wa = fa ? 0 : fb ? 1 : .5, wb = fb ? 0 : fa ? 1 : .5;
      if (wa) move(a, ux / l * s * wa * 2, uy / l * s * wa * 2); if (wb) move(b, -ux / l * s * wb * 2, -uy / l * s * wb * 2); } }
  MZ.n = C.length; MZ.pairs = n; }
{ const f = update; update = function (dt) { const r = f.apply(this, arguments); if (!(G.hitstop > 0) && G.P && !G.P.dead) mzSpread(dt * (G.slowT > 0 ? (G.slowK || .35) : 1)); return r; }; }
/* ---- 3) 가리는 소품: 거의 투명 + 테두리 ---- */
function mzRing(im, sx, sy, sw, sh) { const k = `${im.src || im.width + 'x' + im.height}|${sx}|${sy}|${sw}|${sh}`; let c = MZ.ring.get(k); if (c) return c; if (MZ.ring.size > 40) MZ.ring.clear();
  const p = 8, W = sw + p * 2, H = sh + p * 2, sil = col => { const s = document.createElement('canvas'); s.width = W; s.height = H; const g = s.getContext('2d'); g.drawImage(im, sx, sy, sw, sh, p, p, sw, sh); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, W, H); return s; };
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), dk = sil('#1c120c'), lt = sil('#fff6dc');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(dk, Math.cos(a) * 6, Math.sin(a) * 6); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.drawImage(lt, Math.cos(a) * 3, Math.sin(a) * 3); }
  g.globalCompositeOperation = 'destination-out'; g.drawImage(im, sx, sy, sw, sh, p, p, sw, sh); MZ.ring.set(k, c); return c; }
/* 5-draw.js 소품 그리기에서 부름. fade<1이면 가리는 중. 반환값 없음(그림까지 여기서) */
function mzProp(o, im, m, X, Y, W, H, fade) { const tg = fade < .99 ? 1 : 0; o._mz = o._mz == null ? tg : o._mz + (tg - o._mz) * .22; if (o._mz < .02) { o._mz = 0; x.globalAlpha = 1; x.drawImage(im, m[0], m[1], m[2], m[3], X, Y, W, H); return; }
  const g = o._mz; x.globalAlpha = 1 - g * .86; x.drawImage(im, m[0], m[1], m[2], m[3], X, Y, W, H);
  const r = mzRing(im, m[0], m[1], m[2], m[3]), s = W / m[2]; x.globalAlpha = g * .8; x.drawImage(r, X - 8 * s, Y - 8 * s, r.width * s, r.height * s); x.globalAlpha = 1; }
/* ---- 4) 피해 숫자 ---- */
function mzDmgK(d, tick) { const r = d / Math.max(1, G.dAvg || d); return { lo: !!tick || r < .45, sz: tick ? 0 : Math.max(0, Math.min(1, (r - 1.1) / 2)) }; }
function mzFont(t) { if (t.lo && !t.big) return '800 15px '; return '900 ' + Math.round((t.big ? 32 : 21) + (t.sz || 0) * 16) + 'px '; }
function mzCol(t) { return t.big ? '#ffcf4a' : t.lo ? '#cbc4b8' : (t.sz || 0) > .35 ? '#fff0b0' : '#ffffff'; }
/* ---- 5) 위험 예고 ---- */
/* 보스·둥지지기 둘레 예고(mzB)는 진하게, 보통 적 예고는 테는 또렷하되 바닥 칠은 옅게(12/7 r4 '빨간 원이 바닥을 덮는다') */
function mzBig(a) { if (a.mzB == null) a.mzB = G.mobs.some(m => !m.dead && (m.D.big || m.D.boss || m.D.mini) && hyp(m.x - a.x, m.y - a.y) < a.r + 6) ? 1 : 0; return a.mzB; }
function mzWarn(a) { const [ax, ay] = iso(a.x, a.y), k = Math.min(1, a.t / a.life), RX = a.r * TW / 2 * 1.41, RY = a.r * TH / 2 * 1.41, end = k > .72 && Math.sin(G.t * 40) > 0, B = mzBig(a);
  x.save(); x.fillStyle = `rgba(255,40,30,${B ? .16 + .08 * k : .07 + .05 * k})`; x.beginPath(); x.ellipse(ax, ay, RX, RY, 0, 0, TAU); x.fill();
  x.fillStyle = end ? `rgba(255,236,200,${B ? .55 : .35})` : `rgba(255,60,40,${B ? .22 + .33 * k : .12 + .2 * k})`; x.beginPath(); x.ellipse(ax, ay, RX * k, RY * k, 0, 0, TAU); x.fill();
  x.lineWidth = 6; x.strokeStyle = 'rgba(46,6,6,.72)'; x.beginPath(); x.ellipse(ax, ay, RX, RY, 0, 0, TAU); x.stroke();
  x.lineWidth = 3; x.strokeStyle = end ? '#ffffff' : '#ff4630'; x.stroke(); if (k > .05) { x.lineWidth = 2; x.strokeStyle = 'rgba(255,230,200,.85)'; x.beginPath(); x.ellipse(ax, ay, RX * k, RY * k, 0, 0, TAU); x.stroke(); } x.restore(); }
/* 적 그림을 다 그린 뒤: 큰 예고의 앞쪽 반 테를 한 번 더(큰 보스 몸·앞 적에 가려지지 않게) */
function mzWarnTop() { const WN = G.areas.filter(a => a.k === 'warn' && a.r >= 1.5 && mzBig(a)).sort((p, q) => q.t / q.life - p.t / p.life).slice(0, 4); if (!WN.length) return; x.save(); x.shadowBlur = 0;
  for (const a of WN) { const [ax, ay] = iso(a.x, a.y), k = Math.min(1, a.t / a.life), RX = a.r * TW / 2 * 1.41, RY = a.r * TH / 2 * 1.41, end = k > .72 && Math.sin(G.t * 40) > 0;
    x.globalAlpha = .9; x.lineWidth = 5; x.strokeStyle = 'rgba(46,6,6,.6)'; x.beginPath(); x.ellipse(ax, ay, RX, RY, 0, .08, Math.PI - .08); x.stroke(); x.lineWidth = 2.6; x.strokeStyle = end ? '#ffffff' : '#ff4630'; x.stroke(); }
  x.restore(); x.globalAlpha = 1; }
{ const f = mobRimOver; mobRimOver = function () { const r = f.apply(this, arguments); if (!TOSS.hud) mzWarnTop(); return r; }; }
/* ---- 6) PC 보통 난이도 무리 한 마리 더 ---- */
function mzPackOn(pk) { if (MZ.packOff || TOUCH.on || pk.boss || pk.mz || (pk.n || 0) < 3) return false; const W = G.Wd; if (!W || W.ch < 2 || W.ch > 7) return false; if (typeof dgOn === 'function' && dgOn()) return false; return dT() === DIFFT[0]; }
{ const f = spawnPack; spawnPack = function (pk) { const add = mzPackOn(pk); if (add) { pk.n++; pk.mz = 1; } const r = f.apply(this, arguments);
    if (pk.mz && pk.mobs) { const k = (pk.n - 1) / pk.n; for (const m of pk.mobs) { m.xpm = (m.xpm || 1) * k; m.dropK = k; } } return r; }; }
{ const f = drops; drops = function (m) { if (m.dropK && Math.random() > m.dropK) return; return f.apply(this, arguments); }; }
Object.assign(TOSS, { mz: MZ }); /* 시험용(__sky.toss().mz.off=1 끄기 · packOff=1 무리 더하기 끄기) */

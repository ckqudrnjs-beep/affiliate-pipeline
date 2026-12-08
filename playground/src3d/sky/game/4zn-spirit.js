/* ---------- 바람 정령 (RPG 깊이 3번, 12/7 r15 '두 번째 성장 축', r16 '보이고 키우는 맛') ----------
   섬 밖으로 날린 적이 '바람 조각'을 남기고, 정령이 그걸 먹고 자란다(1~20단계, P.flags.spr 저장).
   r16: 그냥 쓰러뜨린 적도 조금(3마리에 1개쯤, 정예 1, 보스 3) → 날리기를 안 쓰는 빌드도 자란다.
   5단계에 세 갈래 중 하나로 승급: 돌풍(밀기)·번개(번개)·구름(묶기). 정령이 맞힌 공격은 그 성질로 바람 엮기에 끼어든다
   → 기술 하나만으로도 엮기가 터짐. 10·15·20단계에서 이름이 바뀌고 세진다.
   r16: 10·15단계에 갈래마다 정령 재주 둘 중 하나를 고른다(P.flags.spr.pa = { br, 10, 15 }, 갈래를 바꾸면 다시 고름).
   세상 속 모습은 갈래·단계(5/10/15/20)마다 또렷이 바뀐다(코드 그림): 돌풍 = 꼬리 달린 소용돌이 바람결, 번개 = 지지직 튀는 빛 구슬, 구름 = 눈 달린 작은 구름.
   휴대폰·PC, 한국어·영어 같은 규칙. 옛 저장(pa·kf 없음)도 그대로. */
const SPB = { gust: { n: '돌풍 정령', c: '#9fe4ff', tg: 'P', cd: 5, d: '5초마다 가까운 적을 섬 끝 쪽으로 세게 밀어요(밀기 엮기에 끼어듦)' },
  bolt: { n: '번개 정령', c: '#ffe066', tg: 'S', cd: 4, d: '4초마다 가까운 적에게 번개를 쳐요(번개 엮기에 끼어듦)' },
  cloud: { n: '구름 정령', c: '#d8d0ff', tg: 'B', cd: 6, d: '6초마다 둘레 적을 묶어요(묶기 엮기에 끼어듦)' } };
/* 정령 재주: 갈래마다 10·15단계에 둘 중 하나 */
const SPP = {
  gust: { 10: [['넓은 돌풍', '둘레 1.6칸 안의 적을 모두 함께 밀어요'], ['바람 되먹기', '정령이 칠 때마다 내 바람이 6 차요']],
    15: [['잦은 돌풍', '5초 대신 3초마다 쳐요'], ['센 돌풍', '피해 1.6배, 훨씬 멀리 밀어요']] },
  bolt: { 10: [['갈래 번개', '가까운 적 2마리에게 더 튀어요(피해 60%)'], ['번쩍임', '맞은 적이 0.8초 멈춰요']],
    15: [['잦은 번개', '4초 대신 2.5초마다 쳐요'], ['큰 번개', '피해 2배']] },
  cloud: { 10: [['넓은 구름', '묶는 둘레가 1.8칸에서 2.8칸으로'], ['단비', '묶을 때마다 내 생명력이 3% 차요']],
    15: [['긴 묶기', '묶는 시간이 0.6초에서 1.4초로(보스는 짧게)'], ['천둥 구름', '묶인 적마다 작은 번개가 떨어져요(번개 엮기에도 끼어듦)']] } };
['sp_gust', 'sp_bolt', 'sp_cloud'].forEach((k, i) => { WVT[k] = ['P', 'S', 'B'][i]; });
const SP = { x: 0, y: 0, cd: 2, fx: 0, vx: 0, vy: 0 };
const spOf = P => P.flags.spr || (P.flags.spr = { lv: 1, xp: 0, br: '' });
const spNeed = lv => 12 + lv * 10;
const spOn = P => P && P.lv >= 6;
const spTier = S => !S.br || S.lv < 5 ? 0 : S.lv >= 20 ? 4 : S.lv >= 15 ? 3 : S.lv >= 10 ? 2 : 1;
const spPa = (S, k) => S.br && S.lv >= k && S.pa && S.pa.br === S.br && S.pa[k] != null ? S.pa[k] : -1;
function spName(S) { if (!S.br) return '아기 바람 정령'; const n = SPB[S.br].n; return S.lv >= 20 ? `하늘 ${n}` : S.lv >= 15 ? `큰 ${n}` : n; }
function spGain(n) { const P = G.P, S = spOf(P); if (S.lv >= 20) return; S.xp += n;
  while (S.lv < 20 && S.xp >= spNeed(S.lv)) { S.xp -= spNeed(S.lv); S.lv++; G.txt.push({ x: P.x, y: P.y, z: 3, t: 0, s: `정령 ${S.lv}단계`, c: '#bfe8ff', pop: 1 }); sfx('lvl');
    if (S.lv === 5 && !S.br) say('바람 정령이 5단계가 됐어요! 기술 창 아래에서 갈래를 고르세요', '#9fe4ff');
    else if ((S.lv === 10 || S.lv === 15) && S.br) say(`바람 정령 ${S.lv}단계! 모습이 바뀌었어요 · 기술 창에서 정령 재주를 고르세요`, '#9fe4ff');
    else if (S.lv === 20) say('바람 정령이 끝까지 자랐어요! 「하늘」 정령이 됐어요', '#ffd166'); } }
/* 날린 적(4z6-toss.js 에서 부름) */
function spFeed(m, d) { wkToss(); const P = G.P; if (!spOn(P)) return; const S = spOf(P); if (S.lv >= 20) return;
  G.fx.push({ k: 'ring', x: P.x, y: P.y, r: .6, t: 0, life: .3, c: '#bfe8ff' }); spGain(1 + Math.floor(d / 60) + (m.elite ? 2 : 0) + (m.D.big ? 1 : 0)); }
/* 그냥 쓰러뜨린 적(killMob 에서 부름): 날린 적보다 적게 */
function spKill(m, fell) { const P = G.P; if (fell || !spOn(P) || m.rod || m.small) return; const S = spOf(P); if (S.lv >= 20) return;
  S.kf = (S.kf || 0) + (m.D.boss ? 3 : m.D.mini ? 1.5 : m.elite ? 1 : .34); const n = Math.floor(S.kf); if (n) { S.kf -= n; spGain(n); } }
function spPick(k, i) { const P = G.P, S = spOf(P); if (!S.br || S.lv < k || !SPP[S.br][k] || !SPP[S.br][k][i] || spPa(S, k) >= 0) return;
  if (!S.pa || S.pa.br !== S.br) S.pa = { br: S.br }; S.pa[k] = i; toast(`정령 재주 「${SPP[S.br][k][i][0]}」를 골랐어요`); save(); }
function spTick(dt) { wkTick(dt); const P = G.P; if (!spOn(P) || P.dead) return; const S = spOf(P), a = G.t * 1.6;
  const tx = P.x - 1.1 + Math.cos(a) * .35, ty = P.y + .25 + Math.sin(a) * .35, ox = SP.x, oy = SP.y; SP.x += (tx - SP.x) * Math.min(1, dt * 4); SP.y += (ty - SP.y) * Math.min(1, dt * 4); if (hyp(SP.x - P.x, SP.y - P.y) > 6) { SP.x = P.x; SP.y = P.y; }
  if (dt > 0) { SP.vx += ((SP.x - ox) / dt - SP.vx) * Math.min(1, dt * 6); SP.vy += ((SP.y - oy) / dt - SP.vy) * Math.min(1, dt * 6); }
  SP.fx = Math.max(0, SP.fx - dt); if ((SP.cd -= dt) > 0) return; const B = S.br && SPB[S.br], p10 = spPa(S, 10), p15 = spPa(S, 15);
  SP.cd = !B ? 6 : S.br === 'gust' && p15 === 0 ? 3 : S.br === 'bolt' && p15 === 0 ? 2.5 : B.cd;
  let m = null, bd = 6; for (const q of G.mobs) { if (q.dead || q.fl || q.st === 'idle') continue; const d = hyp(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; m = q; } } if (!m) { SP.cd = .5; return; }
  const pw = .35 + S.lv * .045 + (S.lv >= 10 ? .15 : 0) + (S.lv >= 15 ? .2 : 0) + (S.lv >= 20 ? .3 : 0), dm = Math.max(1, Math.round(weapAvg(P, false) * pw * (1 + P.dmgp / 100))), dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; SP.fx = .3;
  const o = { sk: { id: 'sp_' + (S.br || 'gust'), br: 0 } };
  if (!B || S.br === 'gust') { const big = B && p15 === 1, f = (B ? 3 + S.lv * .12 : 1.5) * (big ? 1.6 : 1), dmg = Math.round(dm * (big ? 1.6 : 1));
    G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: dx / l, dy: dy / l, r: p10 === 0 ? 1.6 : 1, t: 0, life: .4 });
    const L = B && p10 === 0 ? G.mobs.filter(q => !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 1.6) : [m];
    for (const q of L) { const qx = q.x - P.x, qy = q.y - P.y, ql = hyp(qx, qy) || 1; hitMob(q, dmg, false, o); if (!q.dead && !q.D.boss) knock(q, qx / ql, qy / ql, f); }
    if (B && p10 === 1) P.wind = Math.min(P.mwind, P.wind + 6); }
  else if (S.br === 'bolt') { const k = p15 === 1 ? 2 : 1; G.fx.push({ k: 'zap', x: SP.x, y: SP.y, x2: m.x, y2: m.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); hitMob(m, Math.round(dm * 1.3 * k), false, o); if (p10 === 1 && !m.dead) m.stun = Math.max(m.stun || 0, m.D.boss ? .2 : .8);
    if (p10 === 0) { const L = G.mobs.filter(q => q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 3).sort((a2, b2) => hyp(a2.x - m.x, a2.y - m.y) - hyp(b2.x - m.x, b2.y - m.y)).slice(0, 2);
      for (const q of L) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .22 }); hitMob(q, Math.round(dm * .78 * k), false, o); } } }
  else { const rr = p10 === 0 ? 2.8 : 1.8, st = p15 === 0 ? 1.4 : .6; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: rr, t: 0, life: .45, c: '#d8d0ff' });
    for (const q of G.mobs) { if (q.dead || q.fl || hyp(q.x - m.x, q.y - m.y) > rr) continue; if (!q.D.boss) q.slow = Math.max(q.slow || 0, 2); q.stun = Math.max(q.stun || 0, q.D.boss ? .2 : st); hitMob(q, Math.round(dm * .6), false, o);
      if (p15 === 1 && !q.dead) { G.fx.push({ k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .3 }); hitMob(q, Math.round(dm * .5), false, { sk: { id: 'sp_bolt', br: 0 } }); } }
    if (p10 === 1) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .03); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .4, c: '#b6f0a0' }); } } }
/* ---- 그림: 갈래·단계마다 또렷이 다른 모습(크기 7→18) ---- */
function spEyes(sx, y, r, ink) { x.fillStyle = ink; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * r * .32, y - r * .02, r * .11, r * .16, 0, 0, TAU); x.fill(); } x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(sx + s * r * .32 + r * .04, y - r * .08, r * .045, 0, TAU); x.fill(); } }
function spGlow(sx, y, r, c, a) { const g = x.createRadialGradient(sx, y, 0, sx, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.fill(); x.globalAlpha = 1; }
function spGust(sx, y, r, tr, t) { const c = '#9fe4ff', [ax, ay] = iso(SP.x, SP.y), [bx, by] = iso(SP.x - SP.vx * .25, SP.y - SP.vy * .25); let ux = bx - ax, uy = by - ay; const ul = hyp(ux, uy); if (ul < 2) { ux = -Math.cos(t * 1.6) * 8; uy = 6; } const l = hyp(ux, uy) || 1; ux /= l; uy /= l;
  const px = -uy, py = ux, len = r * (2.6 + tr * .5), nS = tr >= 2 ? 2 : 1;
  for (let s = 0; s < nS; s++) { const ph = s * 2.2, w = s ? .55 : 1; x.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, cu = Math.sin(t * 5 - u * 5 + ph) * r * .55 * u + (s ? -1 : 1) * r * .25 * u, X = sx + ux * len * u + px * cu, Y = y + uy * len * u + py * cu; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
    x.strokeStyle = s ? 'rgba(220,246,255,.75)' : c; x.lineCap = 'round'; x.lineWidth = r * .55 * w; x.globalAlpha = .55; x.stroke(); x.lineWidth = r * .22 * w; x.strokeStyle = '#fff'; x.globalAlpha = .8; x.stroke(); x.globalAlpha = 1; }
  { const ex = sx + ux * len, ey = y + uy * len; x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.arc(ex, ey, r * .35, t * 6, t * 6 + 4.2); x.stroke(); } /* 꼬리 끝 말림 */
  if (tr >= 3) { x.strokeStyle = '#e8fbff'; x.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const a = t * 3.2 + i * TAU / 3; x.beginPath(); x.ellipse(sx, y, r * 1.55, r * .75, 0, a, a + 1.1); x.stroke(); } }
  const g = x.createRadialGradient(sx - r * .3, y - r * .35, r * .1, sx, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#d8f6ff'); g.addColorStop(1, c); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx + ux * r * 1.5, y + uy * r * 1.5); x.quadraticCurveTo(sx + px * r * 1.1, y + py * r * 1.1, sx - ux * r, y - uy * r); x.quadraticCurveTo(sx - px * r * 1.1, y - py * r * 1.1, sx + ux * r * 1.5, y + uy * r * 1.5); x.fill(); x.beginPath(); x.arc(sx, y, r * .9, 0, TAU); x.fill();
  spEyes(sx, y, r, '#1d4a66');
  if (tr >= 4) { x.fillStyle = '#ffd166'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .5; x.beginPath(); x.moveTo(sx + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); x.lineTo(sx + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); x.lineTo(sx + Math.cos(a + .18) * r * .95, y + Math.sin(a + .18) * r * .95); x.fill(); } } }
function spBolt(sx, y, r, tr, t) { const c = '#ffe066', sd = Math.floor(t * 12); let s = sd * 9301 + 49297; const rn = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  if (tr >= 2) { x.strokeStyle = 'rgba(255,240,170,.8)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(sx, y, r * 1.7, r * .55, -.25, 0, TAU); x.stroke(); for (let i = 0; i < 2; i++) { const a = t * 4 + i * Math.PI, X = sx + Math.cos(a) * r * 1.7, Y = y + Math.sin(a) * r * .55; x.fillStyle = '#fff8c0'; x.beginPath(); x.arc(X, Y, 2.4, 0, TAU); x.fill(); } }
  if (tr >= 3) { x.strokeStyle = 'rgba(255,230,120,.7)'; x.beginPath(); x.ellipse(sx, y, r * 1.5, r * .5, .9, 0, TAU); x.stroke(); }
  const g = x.createRadialGradient(sx - r * .25, y - r * .3, r * .1, sx, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#fff2a0'); g.addColorStop(1, '#e0a800'); x.fillStyle = g; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.fill();
  x.strokeStyle = '#fffbe0'; x.lineWidth = 1.4; x.lineJoin = 'miter'; x.shadowColor = '#ffe066'; x.shadowBlur = 4; const n = 3 + tr * 2;
  for (let i = 0; i < n; i++) { const a = rn() * TAU, L = r * (.6 + rn() * .6 + tr * .08), ca = Math.cos(a), sa = Math.sin(a); let X = sx + ca * r * .9, Y = y + sa * r * .9; x.beginPath(); x.moveTo(X, Y); for (let k = 1; k <= 4; k++) { const d = r * .9 + L * k / 4, j = (k % 2 ? 1 : -1) * r * (.18 + rn() * .12); X = sx + ca * d - sa * j; Y = y + sa * d + ca * j; x.lineTo(X, Y); } x.stroke(); }
  x.shadowBlur = 0; x.strokeStyle = c; x.lineWidth = 1; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.stroke();
  spEyes(sx, y, r, '#5a3a00');
  if (tr >= 4) for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3, X = sx + Math.cos(a) * r * 2.1, Y = y + Math.sin(a) * r * .9; x.strokeStyle = 'rgba(255,248,200,.85)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sx + Math.cos(a) * r, y + Math.sin(a) * r * .5); x.lineTo((X + sx) / 2 + (rn() - .5) * 6, (Y + y) / 2 + (rn() - .5) * 6); x.lineTo(X, Y); x.stroke(); x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(X, Y, r * .28, 0, TAU); x.fill(); } }
function spCloud(sx, y, r, tr, t) { const c = '#d8d0ff', PU = [[-.75, .12, .58], [.75, .12, .58], [0, -.28, .8], [-.4, .32, .55], [.4, .32, .55], [-.42, -.2, .5], [.45, -.18, .48]].slice(0, 3 + Math.min(4, tr + 1));
  if (tr >= 3) { x.strokeStyle = 'rgba(150,200,255,.85)'; x.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const ph = (t * 1.4 + i * .27) % 1, X = sx + (i - 1.5) * r * .45; x.globalAlpha = 1 - ph; x.beginPath(); x.moveTo(X, y + r * .9 + ph * r * 1.4); x.lineTo(X - 1, y + r * 1.25 + ph * r * 1.4); x.stroke(); } x.globalAlpha = 1; }
  if (tr >= 4) { const C = ['#ff9a9a', '#ffd88a', '#a8e8a0', '#9ac8ff']; x.lineWidth = 2; C.forEach((cc, i) => { x.strokeStyle = cc; x.globalAlpha = .7; x.beginPath(); x.arc(sx, y - r * .1, r * (1.75 - i * .14), Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }); x.globalAlpha = 1; }
  x.fillStyle = '#b8acd8'; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2 + 1.5, s * r * 1.2, 0, TAU); x.fill(); }
  x.fillStyle = '#fbfaff'; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2, s * r * 1.12, 0, TAU); x.fill(); }
  x.strokeStyle = c; x.lineWidth = 1; x.globalAlpha = .6; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2, s * r * 1.12, Math.PI * .1, Math.PI * .9); x.stroke(); } x.globalAlpha = 1;
  const blink = (t % 4) < .12; if (blink) { x.strokeStyle = '#3a3060'; x.lineWidth = 1.5; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(sx + s * r * .32 - r * .1, y + r * .05); x.lineTo(sx + s * r * .32 + r * .1, y + r * .05); x.stroke(); } } else spEyes(sx, y + r * .06, r, '#3a3060');
  if (tr >= 2) { x.fillStyle = 'rgba(255,150,170,.55)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * r * .58, y + r * .28, r * .14, r * .08, 0, 0, TAU); x.fill(); } } }
function spDraw(P) { if (!spOn(P) || P.dead) return; const S = spOf(P), tr = spTier(S), c = S.br ? SPB[S.br].c : '#e8f4ff', [sx, sy] = iso(SP.x, SP.y), t = G.t, bob = Math.sin(t * 3) * 4, y = sy - 64 - tr * 3 + bob, r = [7, 10, 12, 14.5, 17.5][tr] + SP.fx * 5;
  x.save(); x.globalAlpha = .16; x.fillStyle = '#1a2a3a'; x.beginPath(); x.ellipse(sx, sy, r * 1.1, r * .4, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  spGlow(sx, y, r * (2.2 + tr * .15), c, .45 + SP.fx);
  if (!tr) { const g = x.createRadialGradient(sx, y, 0, sx, y, r * 1.3); g.addColorStop(0, '#fff'); g.addColorStop(.5, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, y, r * 1.3, 0, TAU); x.fill();
    x.strokeStyle = c; x.lineWidth = 1.5; x.globalAlpha = .75; x.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; x.moveTo(sx + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * .8); x.arc(sx, y, r * 1.6, a, a + .9); } x.stroke(); x.globalAlpha = 1; spEyes(sx, y, r * .9, '#2a4a66'); }
  else if (S.br === 'gust') spGust(sx, y, r, tr, t); else if (S.br === 'bolt') spBolt(sx, y, r, tr, t); else spCloud(sx, y, r, tr, t);
  x.restore(); }
/* 기술 창 정령 칸 */
function spHtml(P) { if (!spOn(P)) return ''; const S = spOf(P), nx = S.lv >= 20 ? 0 : spNeed(S.lv);
  let h = `<div class="sk-card" style="margin-top:6px"><b>${spName(S)}</b> <span style="font-size:12px;color:#cbb89a">${`${S.lv}단계`}${nx ? ` · ${`바람 조각 ${S.xp}/${nx}`}` : ' · ' + '끝까지 자랐어요'}</span><div style="font-size:11px;color:#c8b8a0">${'섬 밖으로 날린 적이 바람 조각을 남겨요(멀리 날릴수록·정예일수록 많이). 그냥 쓰러뜨린 적도 조금 남겨요. 5·10·15·20단계에 모습이 바뀌어요.'}</div>`;
  if (S.br) { h += `<div style="font-size:12px;color:${SPB[S.br].c}">${SPB[S.br].d}</div>`;
    for (const k of [10, 15]) { const pk = spPa(S, k), L = SPP[S.br][k];
      if (pk >= 0) h += `<div style="font-size:12px;margin-top:3px"><b style="color:#ffd166">${`${k}단계 재주`}</b> ${L[pk][0]} <small style="color:#c8b8a0">${L[pk][1]}</small></div>`;
      else if (S.lv >= k) h += `<div style="font-size:12px;margin-top:4px;color:#ffd166">${`${k}단계 정령 재주를 하나 고르세요`}</div>` + L.map((f, i) => `<button class="sk-b fk" data-a="spp" data-k="${k}" data-i="${i}"><b>${f[0]}</b>: ${f[1]}</button>`).join('');
      else h += `<div style="font-size:11px;color:#a98;margin-top:2px">${`${k}단계: 재주 고르기`} (${L.map(f => f[0]).join(' / ')})</div>`; } }
  else if (S.lv >= 5) h += `<div style="font-size:12px;margin-top:4px">${'갈래를 고르세요(다시 나누기로 바꿀 수 있어요)'}</div>` + Object.keys(SPB).map(k => `<button class="sk-b fk" data-a="spb" data-i="${k}"><b style="color:${SPB[k].c}">${SPB[k].n}</b>: ${SPB[k].d}</button>`).join('');
  else h += `<div style="font-size:11px;color:#a98">${'5단계가 되면 돌풍·번개·구름 중 하나로 자라요'}</div>`;
  return h + '</div>'; }

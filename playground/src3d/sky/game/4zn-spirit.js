/* ---------- 바람 정령 (RPG 깊이 3번, 12/7 r15 '두 번째 성장 축') ----------
   섬 밖으로 날린 적이 '바람 조각'을 남기고, 정령이 그걸 먹고 자란다(1~20단계, P.flags.spr 저장).
   5단계에 세 갈래 중 하나로 승급: 돌풍(밀기)·번개(번개)·구름(묶기). 정령이 맞힌 공격은 그 성질로 바람 엮기에 끼어든다
   → 기술 하나만으로도 엮기가 터짐. 10·15·20단계에서 이름이 바뀌고 세진다. 휴대폰·PC, 한국어·영어 같은 규칙. */
const SPB = { gust: { n: '돌풍 정령', c: '#9fe4ff', tg: 'P', cd: 5, d: '5초마다 가까운 적을 섬 끝 쪽으로 세게 밀어요(밀기 엮기에 끼어듦)' },
  bolt: { n: '번개 정령', c: '#ffe066', tg: 'S', cd: 4, d: '4초마다 가까운 적에게 번개를 쳐요(번개 엮기에 끼어듦)' },
  cloud: { n: '구름 정령', c: '#d8d0ff', tg: 'B', cd: 6, d: '6초마다 둘레 적을 2초 묶어요(묶기 엮기에 끼어듦)' } };
const SPT = ['', '', '큰 ', '하늘 ']; // 10·15·20단계 이름 앞말
['sp_gust', 'sp_bolt', 'sp_cloud'].forEach((k, i) => { WVT[k] = ['P', 'S', 'B'][i]; });
const SP = { x: 0, y: 0, cd: 2, fx: 0 };
const spOf = P => P.flags.spr || (P.flags.spr = { lv: 1, xp: 0, br: '' });
const spNeed = lv => 12 + lv * 10;
const spOn = P => P && P.lv >= 6;
function spName(S) { if (!S.br) return '아기 바람 정령'; return (S.lv >= 20 ? SPT[3] : S.lv >= 15 ? SPT[2] : '') + SPB[S.br].n; }
function spFeed(m, d) { const P = G.P; if (!spOn(P)) return; const S = spOf(P); if (S.lv >= 20) return; let n = 1 + Math.floor(d / 60) + (m.elite ? 2 : 0) + (m.D.big ? 1 : 0); S.xp += n;
  G.fx.push({ k: 'ring', x: P.x, y: P.y, r: .6, t: 0, life: .3, c: '#bfe8ff' });
  while (S.lv < 20 && S.xp >= spNeed(S.lv)) { S.xp -= spNeed(S.lv); S.lv++; G.txt.push({ x: P.x, y: P.y, z: 3, t: 0, s: `✨ 정령 ${S.lv}단계`, c: '#bfe8ff', pop: 1 }); sfx('lvl');
    if (S.lv === 5 && !S.br) say('바람 정령이 5단계가 됐어요! 기술 창 아래에서 갈래를 고르세요', '#9fe4ff'); } }
function spTick(dt) { const P = G.P; if (!spOn(P) || P.dead) return; const S = spOf(P), a = G.t * 1.6;
  const tx = P.x + Math.cos(a) * .9, ty = P.y + Math.sin(a) * .9; SP.x += (tx - SP.x) * Math.min(1, dt * 4); SP.y += (ty - SP.y) * Math.min(1, dt * 4); if (hyp(SP.x - P.x, SP.y - P.y) > 6) { SP.x = P.x; SP.y = P.y; }
  SP.fx = Math.max(0, SP.fx - dt); if ((SP.cd -= dt) > 0) return; const B = S.br && SPB[S.br]; SP.cd = B ? B.cd : 6;
  let m = null, bd = 6; for (const q of G.mobs) { if (q.dead || q.fl || q.st === 'idle') continue; const d = hyp(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; m = q; } } if (!m) { SP.cd = .5; return; }
  const pw = .35 + S.lv * .045 + (S.lv >= 10 ? .15 : 0) + (S.lv >= 15 ? .2 : 0) + (S.lv >= 20 ? .3 : 0), dm = Math.max(1, Math.round(weapAvg(P, false) * pw * (1 + P.dmgp / 100))), dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; SP.fx = .3;
  const o = { sk: { id: 'sp_' + (S.br || 'gust'), br: 0 } };
  if (!B || S.br === 'gust') { G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: dx / l, dy: dy / l, r: 1, t: 0, life: .4 }); hitMob(m, dm, false, o); if (!m.dead && !m.D.boss) knock(m, dx / l, dy / l, B ? 3 + S.lv * .12 : 1.5); }
  else if (S.br === 'bolt') { G.fx.push({ k: 'zap', x: SP.x, y: SP.y, x2: m.x, y2: m.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); hitMob(m, Math.round(dm * 1.3), false, o); }
  else { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .45, c: '#d8d0ff' }); for (const q of G.mobs) { if (q.dead || q.fl || hyp(q.x - m.x, q.y - m.y) > 1.8) continue; if (!q.D.boss) q.slow = Math.max(q.slow || 0, 2); q.stun = Math.max(q.stun || 0, q.D.boss ? .2 : .6); hitMob(q, Math.round(dm * .6), false, o); } } }
function spDraw(P) { if (!spOn(P) || P.dead) return; const S = spOf(P), c = S.br ? SPB[S.br].c : '#e8f4ff', [sx, sy] = iso(SP.x, SP.y), bob = Math.sin(G.t * 3) * 4, y = sy - 44 + bob, r = 5 + Math.min(20, S.lv) * .25 + SP.fx * 8;
  x.save(); const g = x.createRadialGradient(sx, y, 0, sx, y, r * 2.6); g.addColorStop(0, '#fff'); g.addColorStop(.35, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, y, r * 2.6, 0, TAU); x.fill();
  x.strokeStyle = c; x.lineWidth = 1.5; x.globalAlpha = .7; x.beginPath(); for (let i = 0; i < 3; i++) { const a = G.t * 4 + i * 2.1; x.moveTo(sx + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * .8); x.arc(sx, y, r * 1.6, a, a + .9); } x.stroke(); x.restore(); }
function spHtml(P) { if (!spOn(P)) return ''; const S = spOf(P), nx = S.lv >= 20 ? 0 : spNeed(S.lv);
  let h = `<div class="sk-card" style="margin-top:6px"><b>🌬 ${spName(S)}</b> <span style="font-size:12px;color:#cbb89a">${S.lv}단계${nx ? ` · 바람 조각 ${S.xp}/${nx}` : ' · 끝까지 자랐어요'}</span><div style="font-size:11px;color:#c8b8a0">섬 밖으로 날린 적이 바람 조각을 남겨요(멀리 날릴수록·정예일수록 많이). 정령이 맞힌 공격도 바람 엮기에 끼어들어요.</div>`;
  if (S.br) h += `<div style="font-size:12px;color:${SPB[S.br].c}">${SPB[S.br].d}</div>`;
  else if (S.lv >= 5) h += `<div style="font-size:12px;margin-top:4px">갈래를 고르세요(다시 나누기로 바꿀 수 있어요)</div>` + Object.keys(SPB).map(k => `<button class="sk-b fk" data-a="spb" data-i="${k}"><b style="color:${SPB[k].c}">${SPB[k].n}</b> — ${SPB[k].d}</button>`).join('');
  else h += `<div style="font-size:11px;color:#a98">5단계가 되면 돌풍·번개·구름 중 하나로 자라요</div>`;
  return h + '</div>'; }

// 힘 옵션(12/6 2차 평가 '전설이 숫자만 다르다'): 스킬 동작을 바꾸는 옵션. 전해진 장비마다 하나씩, 이름난 장비에 5%로 하나.
// 예전에 주운 전해진 장비도 이름표(UPW)로 바로 붙어요(저장에 따로 넣지 않음).
const PW_KEYS = ['pzap', 'pecho', 'pnova', 'pcdk', 'ptwin'];
AFX.push({ k: 'pzap', d: '스킬 치명타 때 {}% 확률로 번개가 둘레 적 2마리에게 튀어요', w: '', v: [20, 30], pw: 1 },
  { k: 'pecho', d: '스킬을 쓰면 {}% 확률로 한 번 더 나가요(45% 힘)', w: '', v: [10, 18], pw: 1 },
  { k: 'pnova', d: '적을 쓰러뜨리면 {}% 확률로 바람이 터져 둘레를 쳐요', w: '', v: [20, 35], pw: 1 },
  { k: 'pcdk', d: '적을 쓰러뜨릴 때마다 스킬 다시 쓰기 -{}초', w: '', v: [.3, .5], pw: 1 },
  { k: 'ptwin', d: '3연타 마무리가 한 번 더 나가요', w: '', v: [1, 1], pw: 1 });
for (const a of AFX.slice(-5)) AFXK[a.k] = a;
const UPW = {}; UNIQ.forEach((U, i) => { const k = PW_KEYS[i % PW_KEYS.length], a = AFXK[k]; UPW[U.id] = [k, a.v[1]]; });
// 12/7 r9 '전리품 폭'(스팀 r7: 힘 옵션 5종뿐): 힘 옵션 5종 더. 예전 전해진 장비의 힘 옵션(UPW)은 그대로 두고, 이름난 장비가 굴리는 힘 옵션(pwRoll)과 끝 콘텐츠 장비에서 나옴
const PW_NEW = ['pvamp', 'pchill', 'pblade', 'pburn', 'pshock'];
AFX.push({ k: 'pvamp', d: '치명타로 준 피해의 {}%만큼 생명력을 되찾아요', w: '', v: [3, 6], pw: 1 },
  { k: 'pchill', d: '스킬에 맞은 적이 {}% 확률로 1초 얼어붙어요', w: '', v: [8, 15], pw: 1 },
  { k: 'pblade', d: '스킬을 쓰면 {}% 확률로 바람 칼날 둘이 3초 동안 둘레를 돌아요', w: '', v: [20, 35], pw: 1 },
  { k: 'pburn', d: '적을 쓰러뜨리면 {}% 확률로 그 자리에 3초 동안 불길이 남아요', w: '', v: [25, 40], pw: 1 },
  { k: 'pshock', d: '맞으면 {}% 확률로 둘레에 충격파가 퍼져 적을 밀어내요', w: '', v: [15, 25], pw: 1 });
for (const a of AFX.slice(-5)) AFXK[a.k] = a;
const PW_ALL = PW_KEYS.concat(PW_NEW);
// 새 힘 옵션 5종은 끝 콘텐츠 전용: 어둠 굴 깊이 4 이상 마지막 상자, 바람탑 20층부터의 선물에서만(pwRollDeep)
function pwRollDeep() { const k = pick(PW_NEW), a = AFXK[k]; return [k, ri(a.v[0], a.v[1])]; }
function pwAddDeep(it) { if (it && !it.u && !it.set && it.af && !it.af.some(a => AFXK[a[0]] && AFXK[a[0]].pw)) { it.af.push(pwRollDeep()); it.deep = 1; } return it; }
function pwRoll() { const k = pick(PW_KEYS), a = AFXK[k]; return [k, k === 'pcdk' ? a.v[0] + Math.round(Math.random() * 2) / 10 : ri(a.v[0], a.v[1])]; }
// 번개 튀기기: hitMob에서 부른다
function pwZap(m, dmg, crit, o) { const P = G.P; const sk = o.sk || SKNOW; if (!crit || o.zap || !sk || !(skMod(P, sk.id, 'zap') || gfx(P, 'storm') || P.pw && P.pw.zap && Math.random() * 100 < P.pw.zap)) return;
  const L = G.mobs.filter(q => q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 3.2).sort((a, b) => hyp(a.x - m.x, a.y - m.y) - hyp(b.x - m.x, b.y - m.y)).slice(0, 2);
  for (const q of L) { const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .2, s: 0, c: '#9fe4ff' }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { zap: 1 }); }
  if (L.length) sfx('bolt'); }
function pwKill(m) { const P = G.P; if (!P.pw) return; if (P.pw.burn && Math.random() * 100 < P.pw.burn) pwSpot(m.x, m.y, .35, 3, 1.1); if (P.pw.cdk) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - P.pw.cdk);
  if (gfx(P, 'gale') || P.pw.nova && Math.random() * 100 < P.pw.nova) { const d = Math.max(3, Math.round(weapAvg(P, false) * 1.6 * (1 + P.dmgp / 100))); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .35, c: '#bfefff' });
    for (const q of G.mobs) if (!q.dead && q !== m && hyp(q.x - m.x, q.y - m.y) < 1.8) hitMob(q, d, false, { nova: 1 }); } }
// 전해진 장비의 집중(12/6 3차 평가 '전설이 스킬을 바꾸지 않는다'): 전해진 장비마다 내 직업 스킬 하나를 골라 +2~3과 동작 하나를 바꿔요.
// 같은 장비라도 직업마다 고르는 스킬이 달라요(이름표로 정해져서 늘 같아요).
const UF_M = { cd: '다시 쓰기 -40%', echo: '쓰면 늘 한 번 더 나가요(45% 힘)', free: '바람을 쓰지 않아요', zap: '치명타면 늘 번개가 튀어요', big: '피해 +40%' };
const UF_K = Object.keys(UF_M);
function ufHash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function ufocOf(uid, cls) { const U = UNIQ.find(u => u.id === uid), L = SKILLS[cls]; if (!U || !L) return null; const h = ufHash(uid + cls); const k = L[h % 6]; /* 셋째 스킬이 생겨도 옛 고유 장비가 고른 스킬은 그대로(앞 6개) */ return { id: k.id, n: U.lv >= 20 ? 3 : 2, m: UF_K[(h >>> 5) % UF_K.length], sh: (h >>> 11) % 2 ? null : UF_FAN.has(k.t) ? ((h >>> 13) % 2 ? 'chain' : 'fan') : ['ring', 'orbit', 'trail'][(h >>> 13) % 3] }; }
// 12/7 r6 '기술 모양을 바꾸는 고유 장비': 고유 장비 절반은 수치에 더해 기술 모양도 바꿈(겨누는 기술은 양옆 두 갈래, 나머지는 바람 고리). 기존 수치 바꿈(m)은 그대로 두고 더하기만 함
const UF_FAN = new Set(['line', 'cone', 'bolt', 'pshot', 'shoot', 'twister', 'net']), UF_S = { fan: '양옆으로 두 갈래 더 나가요(45% 힘)', ring: '쓸 때 둘레로 바람 고리가 퍼져요(50% 힘)', chain: '번개가 가까운 적 넷에게 이어 튀어요(40% 힘)', orbit: '바람 칼날 둘이 3초 동안 둘레를 돌아요(30% 힘)', trail: '2.5초 동안 지나간 자리에 불길이 남아요(25% 힘)' };
function ufocCalc(P) { P.skf = {}; P.skm = {}; P.sks = {}; for (const s in P.eq) { const it = P.eq[s]; if (!it || !it.u || !it.id) continue; const f = ufocOf(it.u, P.cls); if (!f) continue; P.skf[f.id] = (P.skf[f.id] || 0) + f.n; P.skm[f.id] = f.m; if (f.sh) P.sks[f.id] = f.sh; } }
const skMod = (P, id, k) => !!(P.skm && P.skm[id] === k);
function ufocText(it, cls) { const f = ufocOf(it.u, cls); if (!f) return ''; const s = skillOf(cls, f.id); return `<div class="a" style="color:#e0a020">✦ 「${s.name}」 +${f.n} · ${UF_M[f.m]}</div>` + (f.sh ? `<div class="a" style="color:#ffb347">✦ 「${s.name}」 모양 바뀜: ${UF_S[f.sh]}</div>` : ''); }

// ---- 12/7 r9 새 힘 옵션·기술 모양 처리 ----
// 불길 자리(PWT): 불 웅덩이·지나간 자리. tbTick(4za)에서 pwTick을 부름
const PWT = [];
function pwSpot(x0, y0, mult, life, r) { if (PWT.length > 40) PWT.shift(); PWT.push({ x: x0, y: y0, m: mult, t: 0, life, r: r || .9, tk: 0 }); }
function pwTick(dt) { const P = G.P; if (!P) return;
  if (P.trailT > G.t && !P.dead) { P.trailK = (P.trailK || 0) - dt; if (P.trailK <= 0) { P.trailK = .14; pwSpot(P.x, P.y, P.trailM, 1.6, .7); } }
  for (let i = PWT.length - 1; i >= 0; i--) { const e = PWT[i]; e.t += dt; e.tk -= dt; if (e.t > e.life) { PWT.splice(i, 1); continue; }
    if (Math.random() < .45) G.parts.push({ k: 'spark', x: e.x + rnd(-e.r, e.r) * .7, y: e.y + rnd(-e.r, e.r) * .7, z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .45, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.2 });
    if (e.tk <= 0) { e.tk = .5; for (const m of mobsIn(m => hyp(m.x - e.x, m.y - e.y) < e.r + m.r)) { const [d, c] = rollDmg(P, m, e.m); hitMob(m, d, c, { tick: 1, pwt: 1 }); } } } }
// 둘레를 도는 바람 칼날 둘
function pwOrbit(P, mult, dur) { const n = Math.round(dur / .15), a0 = Math.random() * TAU; for (let i = 0; i < n; i++) G.areas.push({ k: 'delay', t: -i * .15, fn: () => { if (P.dead) return;
  for (let j = 0; j < 2; j++) { const a = a0 + i * .55 + j * Math.PI, ox = P.x + Math.cos(a) * 1.4, oy = P.y + Math.sin(a) * 1.4; G.fx.push({ k: 'slash', x: ox, y: oy, dx: -Math.sin(a), dy: Math.cos(a), len: .7, t: 0, life: .16, s: j, c: '#e8fbff' });
    if (i % 2 === 0) for (const m of mobsIn(m => hyp(m.x - ox, m.y - oy) < .6 + m.r)) { const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: .6, orb: 1 }); } } } }); }
// 번개가 가까운 적 셋에게 이어 튐
function pwChain(P, mult) { let src = null, bd = 6; for (const m of G.mobs) { if (m.dead || m.fl) continue; const d = hyp(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; src = m; } } if (!src) return;
  const hit = [src]; let cur = src; for (let k = 0; k < 3; k++) { let nx = null, nd = 3.6; for (const m of G.mobs) { if (m.dead || m.fl || hit.includes(m)) continue; const d = hyp(m.x - cur.x, m.y - cur.y); if (d < nd) { nd = d; nx = m; } } if (!nx) break; hit.push(nx); cur = nx; }
  let px = P.x, py = P.y; for (const m of hit) { const dx = m.x - px, dy = m.y - py, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: px, y: py, dx: dx / d, dy: dy / d, len: d, t: 0, life: .22, s: 0, c: '#9fe4ff' }); const [dm, c] = rollDmg(P, m, mult); hitMob(m, dm, c, { zap: 1 }); px = m.x; py = m.y; } sfx('bolt'); }
// hitMob에서: 얼리기·치명타 흡혈
function pwHit(m, dmg, crit, o) { const P = G.P; if (!P.pw || P.dead) return;
  if (crit && P.pw.vamp) P.hp = Math.min(P.mhp, P.hp + Math.min(P.mhp * .05, dmg * P.pw.vamp / 100));
  if (P.pw.chill && (o.sk || SKNOW) && !o.tick && !m.dead && Math.random() * 100 < P.pw.chill) { m.stun = Math.max(m.stun || 0, m.D.boss ? .3 : m.D.big ? .5 : 1); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .7, t: 0, life: .3, c: '#bfe8ff' }); } }
// 스킬을 쓸 때: 칼날
function pwCast(P, mult) { if (P.pw && P.pw.blade && Math.random() * 100 < P.pw.blade) pwOrbit(P, mult * .3, 3); }
// 맞을 때: 충격파
function pwHurt(P) { if (P.pw && P.pw.shock && Math.random() * 100 < P.pw.shock) { ringWave(P.x, P.y, 2.2, 1.1, { kb: 4, col: '#ffe0a0' }); G.shake = Math.max(G.shake, 3); } }
/* 불길 자리 바닥 빛(12/7 r9): 불티만으로는 범위가 안 보여서 주황 원을 깐다 */
function pwGround() { for (const e of PWT) { const [ax, ay] = iso(e.x, e.y), al = Math.min(1, e.t * 4, (e.life - e.t) * 2), fl = .85 + Math.sin(G.t * 14 + e.x * 3) * .15;
  const g = x.createRadialGradient(ax, ay, 2, ax, ay, e.r * TW / 2 * 1.41); g.addColorStop(0, `rgba(255,210,110,${.55 * al * fl})`); g.addColorStop(.6, `rgba(255,120,50,${.35 * al})`); g.addColorStop(1, 'rgba(255,90,40,0)');
  x.fillStyle = g; x.beginPath(); x.ellipse(ax, ay, e.r * TW / 2 * 1.41, e.r * TH / 2 * 1.41, 0, 0, TAU); x.fill(); } }

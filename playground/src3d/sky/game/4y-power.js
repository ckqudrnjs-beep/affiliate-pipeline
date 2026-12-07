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
function pwRoll() { const k = pick(PW_KEYS), a = AFXK[k]; return [k, k === 'pcdk' ? a.v[0] + Math.round(Math.random() * 2) / 10 : ri(a.v[0], a.v[1])]; }
// 번개 튀기기: hitMob에서 부른다
function pwZap(m, dmg, crit, o) { const P = G.P; const sk = o.sk || SKNOW; if (!crit || o.zap || !sk || !(skMod(P, sk.id, 'zap') || gfx(P, 'storm') || P.pw && P.pw.zap && Math.random() * 100 < P.pw.zap)) return;
  const L = G.mobs.filter(q => q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 3.2).sort((a, b) => hyp(a.x - m.x, a.y - m.y) - hyp(b.x - m.x, b.y - m.y)).slice(0, 2);
  for (const q of L) { const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .2, s: 0, c: '#9fe4ff' }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { zap: 1 }); }
  if (L.length) sfx('bolt'); }
function pwKill(m) { const P = G.P; if (!P.pw) return; if (P.pw.cdk) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - P.pw.cdk);
  if (gfx(P, 'gale') || P.pw.nova && Math.random() * 100 < P.pw.nova) { const d = Math.max(3, Math.round(weapAvg(P, false) * 1.6 * (1 + P.dmgp / 100))); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .35, c: '#bfefff' });
    for (const q of G.mobs) if (!q.dead && q !== m && hyp(q.x - m.x, q.y - m.y) < 1.8) hitMob(q, d, false, { nova: 1 }); } }
// 전해진 장비의 집중(12/6 3차 평가 '전설이 스킬을 바꾸지 않는다'): 전해진 장비마다 내 직업 스킬 하나를 골라 +2~3과 동작 하나를 바꿔요.
// 같은 장비라도 직업마다 고르는 스킬이 달라요(이름표로 정해져서 늘 같아요).
const UF_M = { cd: '다시 쓰기 -40%', echo: '쓰면 늘 한 번 더 나가요(45% 힘)', free: '바람을 쓰지 않아요', zap: '치명타면 늘 번개가 튀어요', big: '피해 +40%' };
const UF_K = Object.keys(UF_M);
function ufHash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function ufocOf(uid, cls) { const U = UNIQ.find(u => u.id === uid), L = SKILLS[cls]; if (!U || !L) return null; const h = ufHash(uid + cls); const k = L[h % L.length]; return { id: k.id, n: U.lv >= 20 ? 3 : 2, m: UF_K[(h >>> 5) % UF_K.length], sh: (h >>> 11) % 2 ? null : UF_FAN.has(k.t) ? 'fan' : 'ring' }; }
// 12/7 r6 '기술 모양을 바꾸는 고유 장비': 고유 장비 절반은 수치에 더해 기술 모양도 바꿈(겨누는 기술은 양옆 두 갈래, 나머지는 바람 고리). 기존 수치 바꿈(m)은 그대로 두고 더하기만 함
const UF_FAN = new Set(['line', 'cone', 'bolt', 'pshot', 'shoot', 'twister', 'net']), UF_S = { fan: '양옆으로 두 갈래 더 나가요(45% 힘)', ring: '쓸 때 둘레로 바람 고리가 퍼져요(50% 힘)' };
function ufocCalc(P) { P.skf = {}; P.skm = {}; P.sks = {}; for (const s in P.eq) { const it = P.eq[s]; if (!it || !it.u || !it.id) continue; const f = ufocOf(it.u, P.cls); if (!f) continue; P.skf[f.id] = (P.skf[f.id] || 0) + f.n; P.skm[f.id] = f.m; if (f.sh) P.sks[f.id] = f.sh; } }
const skMod = (P, id, k) => !!(P.skm && P.skm[id] === k);
function ufocText(it, cls) { const f = ufocOf(it.u, cls); if (!f) return ''; const s = skillOf(cls, f.id); return `<div class="a" style="color:#e0a020">✦ 「${s.name}」 +${f.n} · ${UF_M[f.m]}</div>` + (f.sh ? `<div class="a" style="color:#ffb347">✦ 「${s.name}」 모양 바뀜: ${UF_S[f.sh]}</div>` : ''); }

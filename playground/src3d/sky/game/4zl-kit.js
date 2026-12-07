/* ---------- 장비 한 번에 맞추기 (BK 12/7 '가방 아이템과 장비 상태를 보면서 바꾸거나 세트를 맞추거나… 유저 편의에 맞춰') ----------
   kitPlan: 가방 장비까지 모두 넣고 부위마다 가장 좋은 조합을 찾는다(gearRate, 세트 보너스는 calc 가 셈).
     ① 지금 입은 것에서 시작해 부위마다 바꿔 보며 더 좋아지면 바꾸기(두 바퀴) ② 가진 세트마다 '그 세트 조각을 다 입은 상태'에서 다시 ①
     → 가장 점수 높은 것. 저주받은 채 입은 장비·못 끼는 장비·감정 안 된 장비는 건드리지 않는다. 반지 두 칸은 둘 다 따져 본다.
   kitSets: 입은 것 + 가방(감정된 것)으로 세트마다 몇 개 모았는지와 다음 보너스. 감정 안 된 세트 조각은 따로 센다. */
const KIT_SL = SLOTS.map(([s]) => s);
const kitBase = s => s === 'ring1' || s === 'ring2' ? 'ring' : s;
function kitScore(P, eq) { const Q = { ...P, eq, hp: null, wind: null }; calc(Q); return gearRate(Q); }
function kitPool(P) { return P.inv.filter(it => it && !it.g && it.id && BASE[it.b] && !canWear(P, it) && BASE[it.b].s !== 'sail'); }
function kitLocked(it) { return it && it.st === -1 && it.id; }
function kitGreedy(P, eq, pool, fixed) { let best = kitScore(P, eq);
  for (let pass = 0; pass < 2; pass++) for (const s of KIT_SL) { if (s === 'sail' || kitLocked(eq[s]) || fixed && fixed.has(s)) continue;
    const used = new Set(Object.values(eq)); for (const it of pool) { if (used.has(it) || BASE[it.b].s !== kitBase(s)) continue;
      const e2 = { ...eq, [s]: it }, v = kitScore(P, e2); if (v > best * 1.003) { best = v; eq = e2; used.clear(); for (const q of Object.values(eq)) used.add(q); } } }
  return [eq, best]; }
function kitPlan(P) { const pool = kitPool(P), base = kitScore(P, P.eq); let [eq, v] = kitGreedy(P, { ...P.eq }, pool);
  const sets = new Set([...pool, ...Object.values(P.eq)].filter(it => it && it.set && it.id).map(it => it.set));
  for (const k of sets) { let e = { ...P.eq }; const fx = new Set();
    for (const it of [...Object.values(P.eq), ...pool].filter(it => it && it.set === k)) { const bs = BASE[it.b].s, cand = bs === 'ring' ? ['ring1', 'ring2'] : [bs];
      const s = cand.find(c => !fx.has(c) && !kitLocked(e[c])); if (!s) continue; e[s] = it; fx.add(s); }
    const [e2, v2] = kitGreedy(P, e, pool, fx); const [e3, v3] = kitGreedy(P, e2, pool); if (v3 > v) { v = v3; eq = e3; } }
  const ch = KIT_SL.filter(s => eq[s] !== P.eq[s]); return { eq, gain: base ? Math.round((v / base - 1) * 100) : 0, ch }; }
function kitApply(P, plan) { if (!plan.ch.length) return 0; const out = [];
  for (const s of plan.ch) { if (kitLocked(P.eq[s])) return 0; }
  for (const s of plan.ch) { const old = P.eq[s], nw = plan.eq[s]; const i = nw ? P.inv.indexOf(nw) : -1; if (nw && i < 0 && !Object.values(P.eq).includes(nw)) continue;
    if (i >= 0) P.inv.splice(i, 1); if (old && !Object.values(plan.eq).includes(old)) out.push(old); if (nw) P.eq[s] = nw; else delete P.eq[s]; }
  for (const o of out) P.inv.push(o); calc(P); return plan.ch.length; }
function kitSets(P) { const R = {};
  const add = (it, w) => { if (!it || !it.set || !SETS[it.set]) return; const r = R[it.set] || (R[it.set] = { w: new Set(), b: new Set(), u: 0 }); if (!it.id) { r.u++; return; } (w ? r.w : r.b).add(it.b); };
  for (const s in P.eq) add(P.eq[s], 1); for (const it of P.inv) add(it, 0);
  return Object.entries(R).map(([k, r]) => { const S = SETS[k], have = new Set([...r.w, ...r.b]).size, nx = S.bonus.find(([n]) => n > r.w.size);
    return { k, n: S.n, tot: S.parts.length, worn: r.w.size, have, u: r.u, nx, can: have > r.w.size }; }).sort((a, b) => b.have - a.have); }
let KITC = null; /* 가방 창을 그릴 때마다 다시 계산하지 않게: 입은 장비·가방 모양이 같으면 재사용 */
function kitCached(P) { const sig = P.cls + P.lv + KIT_SL.map(s => P.eq[s] ? P.eq[s].uid + '.' + P.eq[s].en : '-').join() + '|' + P.inv.map(it => it.uid + (it.id ? 'i' : '') + (it.en || 0)).join() + JSON.stringify(P.sp);
  if (!KITC || KITC.sig !== sig) KITC = { sig, plan: kitPlan(P), sets: kitSets(P) }; return KITC; }
function kitHtml(P) { const K = kitCached(P), p = K.plan; let h = '';
  if (p.ch.length && p.gain >= 1) h += `<div class="sk-kit"><button class="sk-b g" data-a="kit">✨ 가장 좋게 입기 · 힘 +${p.gain}%</button><small class="m">${p.ch.map(s => SLOTN[s]).join(' · ')} 바꿈</small></div>`;
  for (const S of K.sets.slice(0, 3)) { const nx = S.nx ? `다음 ${S.nx[0]}벌: ${S.nx[1].map(([k, v]) => afxText(k, v, P.cls)).join(', ')}` : '모두 켜짐';
    h += `<div class="sk-kit"><b style="color:#2e8a3e">「${S.n}」</b> 입음 ${S.worn}/${S.tot}${S.have > S.worn ? ` · 가방에 ${S.have - S.worn}개` : ''}${S.u ? ` · 감정 안 된 조각 ${S.u}개` : ''}<br><small class="m">${nx}</small></div>`; }
  return h; }

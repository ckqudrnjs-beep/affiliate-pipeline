
/* =================== 장비·물건 =================== */
let UID = 1;
const TAME_N = 150; // 길들이기: 끼고 쓰러뜨린 수
const ADJ = { dmgp: '날 선', ac: '단단한', aspd: '가벼운', hp: '질긴', wind: '바람 먹은', wreg: '맑은', crit: '날카로운', move: '날랜', thorn: '따끔한', kb: '묵직한', str: '굳센', agi: '재빠른', vit: '끈질긴', spi: '숨 깊은', res: '든든한', lifek: '기운 나는', windk: '바람 머금은', blk: '야무진', xp: '배우는', find: '눈 밝은', sk0: '갈래 품은', sk1: '갈래 품은', sk2: '갈래 품은', mind: '고른' };
const encKind = b => b.s === 'weapon' ? 'weapon' : (b.noench ? null : 'armor');
const afxSlot = b => b.s === 'weapon' ? 'W' : ['amulet', 'ear', 'ring'].includes(b.s) ? 'J' : 'A';
function goods(g, n) { return { uid: UID++, g, n: n || 1 }; }
/* r22 '이름난이 손본과 별 차이 없다'(r21 평가: 이름난 신발 ▲ 공격 +1%): 예전엔 두 등급이 같은 범위에서 굴려 개수만 달랐다.
   이름난(q=1)은 ① 첫 성질을 부위의 핵심 성질(AFX_PRIME)에서 고르고 ② 값은 범위 위쪽 절반에서 굴려 ×1.3(NAMED_AFX).
   예: 피해 % 손본 7~22 → 이름난 19~28, 생명력 손본 7~29 → 이름난 23~37(아이템 레벨 12 이상 기준). 고정값(갈래 스킬 +1)은 그대로. */
const NAMED_AFX = 1.3, AFX_PRIME = { W: ['dmgp', 'dmgp', 'crit', 'aspd'], A: ['hp', 'hp', 'res', 'ac'], J: ['dmgp', 'crit', 'res', 'hp'] };
function rollAfx(b, ilv, n, have, q) {
  const out = [], ws = afxSlot(b), used = new Set((have || []).map(a => a[0]));
  const pool = AFX.filter(a => (a.w === 'a' || a.w.includes(ws)) && !used.has(a.k));
  for (let i = 0; i < n && pool.length; i++) {
    let a; if (q && i === 0 && !(have && have.length)) a = pool.find(o => o.k === pick(AFX_PRIME[ws]));
    if (!a) do { a = pool[Math.floor(Math.random() * pool.length)]; } while (a.rare && Math.random() < .7 && pool.length > 3);
    pool.splice(pool.indexOf(a), 1);
    const f = clamp(.35 + ilv / 14, .35, 1.2), fix = a.v[0] === a.v[1], lo = q && !fix ? (a.v[0] + a.v[1]) / 2 : a.v[0], v = Math.max(1, Math.round(rnd(lo, a.v[1]) * (fix ? 1 : f * (q ? NAMED_AFX : 1))));
    out.push([a.k, v]);
  }
  return out;
}
function makeItem(bid, rar, ilv, o) {
  o = o || {}; const b = BASE[bid], it = { uid: UID++, b: bid, r: rar, ilv, en: 0, st: 0, id: rar < 2, af: [], tame: 0 };
  if (rar === 1 || rar === 2) { const [a, c] = RAR[rar].k, q = rar === 2 ? 1 : 0; it.af = rollAfx(b, ilv, ri(a, c), null, q); it.hid = rollAfx(b, ilv, 1, it.af, q)[0] || null; }
  if (rar === 2 && Math.random() < .05) it.af.push(pwRoll());
  if (rar === 2) it.nm = pick(NM1) + ' ' + pick(b.s === 'weapon' && ({ windcaller: NM2.weaponS, drifter: NM2.weaponD, trapper: NM2.weaponT, ringer: NM2.weaponR })[b.cls] || NM2[b.s] || ['물건']);
  if (o.u) { const U = UNIQ.find(u => u.id === o.u); it.u = o.u; it.af = U.fx.map(x => x.slice()); it.id = false; }
  if (o.set) { it.set = o.set; it.af = []; it.id = false; }
  if (b.s !== 'ring' && b.s !== 'amulet' && b.s !== 'ear' && !o.u && !o.set) { const r = Math.random(); it.st = r < .06 ? 1 : r < .1 ? -1 : 0; }
  if (o.st != null) it.st = o.st;
  if (b.s === 'weapon' && !o.u && !o.set && Math.random() < .75) it.tp = pick(['h', 'q', 's']); /* 12/7 바이블 #6 무기 성격: 서로 맞바꾸는 성질 */
  if (o.id) it.id = true;
  return it;
}
// 드롭 확률표(BK 12/6 '아이템 등급 별 드랍 확률을 명확하게 구분하고 종류 별 드랍 확률도 체크'):
// 등급은 한 번 굴려서 정해요. 좋은 물건 찾기(find)는 보통 아닌 등급을 (1 + find/100)배로 올리되 등급마다 상한이 있어요.
const DROP_RAR = [['u', '전해진', .005, .025], ['set', '한 벌', .015, .06], [2, '이름난', .06, .2], [1, '손본', .27, .45]];
// 종류는 레벨과 상관없이 늘 같은 비율(%). 무기·보조손은 내 직업 것이 75%
const DROP_SLOT = { weapon: 20, off: 10, helm: 8, armor: 8, legs: 7, inner: 5, cloak: 5, gloves: 6, belt: 5, boots: 6, ring: 6, amulet: 4, ear: 4, sail: 6 };
function dropOdds(find) { const f = 1 + Math.max(0, find) / 100, o = {}; let left = 1;
  for (const [k, , b, cap] of DROP_RAR) { const v = k === 1 ? Math.min(cap, b + .06 * (f - 1)) : Math.min(cap, b * f); o[k] = Math.min(left, v); left -= o[k]; } o[0] = left; return o; }
function rollSlot() { let r = Math.random() * 100; for (const k in DROP_SLOT) { r -= DROP_SLOT[k]; if (r < 0) return k; } return 'weapon'; }
function rollDrop(ilv, find, cls) { const it = rollDrop0(ilv, find, cls); luckRoll(ilv, it); return it; }
function rollDrop0(ilv, find, cls) {
  const O = luckOdds(dropOdds(find), ilv); let r = Math.random(), rar = 0;
  for (const k of ['u', 'set', 2, 1]) { if (r < O[k]) { rar = k; break; } r -= O[k]; }
  if (rar === 'u') { const u = ilv >= 8 && rollUniq(ilv, cls); if (u) return u; rar = 2; }
  if (rar === 'set') { if (ilv >= 3) { const sk = SET_TIERS.filter(t => ilv >= t[0]).map(t => t[1]).pop() || (ilv >= 26 && SETS.harbor ? 'harbor' : ilv >= 14 && SETS.mill ? 'mill' : 'dandelion'), sp = pick(SETS[sk].parts); return makeItem(sp[0], 4, Math.max(3, ilv), { set: sk }); } rar = 2; }
  const sl = rollSlot(), mine = Math.random() < .75;
  const fit = b => b.lv <= ilv + 1 && (!b.cls || (mine ? b.cls === cls : b.cls !== cls));
  let ok = BASES.filter(b => b.s === sl && fit(b)); const hi = ok.filter(b => b.lv >= ilv - 9); if (hi.length) ok = hi;
  if (!ok.length) { ok = BASES.filter(b => b.lv <= ilv + 1 && (!b.cls || b.cls === cls)); const h2 = ok.filter(b => b.lv >= ilv - 9); if (h2.length >= 8) ok = h2; }
  return runeHoles(makeItem(pick(ok).id, rar, ilv));
}
function itemName(it) {
  if (it.g) return GOODS[it.g].n + (it.n > 1 ? ' ×' + it.n : '');
  const b = BASE[it.b]; let n;
  if (!it.id) return '감정 안 된 ' + b.n;
  if (it.u) n = UNIQ.find(u => u.id === it.u).n;
  else if (it.set) n = SETS[it.set].parts.find(p => p[0] === it.b)[1];
  else if (it.r === 2) n = LANG === 'en' ? it.nm.replace(/^(\S+) (.+)$/, (_, a, b2) => tr(a) + ' ' + tr(b2)) : it.nm;
  else if (it.r === 1 && it.af.length) n = ADJ[it.af[0][0]] + ' ' + b.n;
  else n = b.n;
  if (it.so) n = runeName(it, n);
  return (it.st === 1 ? '축복 받은 ' : it.st === -1 ? '저주받은 ' : '') + (it.en ? '+' + it.en + ' ' : '') + n;
}
const itemColor = it => it.g ? (GOODS[it.g].quest ? '#ffe08a' : '#e7e2d4') : RAR[it.r].c;
function afxText(k, v, cls) { const a = AFXK[k]; let t = a.d.replace('{}', v); const br = BRANCH[cls] || BRANCH.warden; return t.replace('{br0}', br[0]).replace('{br1}', br[1]).replace('{br2}', br[2]); }
// 장비 하나가 주는 수치 합
/* 무기 성격: [이름, 피해 배수, 공격 속도 배수, 치명 +%, 설명] */
const WTP = { h: ['묵직한', 1.18, .88, 0, '피해 +18% · 공격 속도 -12%'], q: ['날랜', .9, 1.15, 0, '공격 속도 +15% · 피해 -10%'], s: ['날카로운', .95, 1, 6, '치명타 확률 +6% · 피해 -5%'] };
function itemMods(it, out) {
  const b = BASE[it.b], add = (k, v) => { out[k] = (out[k] || 0) + v; };
  const bl = it.st || 0;
  if (b.dmg) { const e = it.en + bl; out.dmg = b.dmg.map(v => Math.max(1, v + e)); out.wspd = b.spd || 1; const T = WTP[it.tp]; if (T) { out.dmg = out.dmg.map(v => Math.max(1, Math.round(v * T[1]))); out.wspd *= T[2]; if (T[3]) add('crit', T[3]); } }
  if (b.ac != null) add('ac', b.ac + (b.s !== 'weapon' && !b.noench ? it.en + bl : 0));
  if (b.blk) add('blk', b.blk);
  if (b.sail) out.sail = b.sail.slice();
  for (const k in b.fix || {}) add(k, b.fix[k]);
  if (it.id) { for (const [k, v] of it.af) add(k, v); if (it.hid && it.tame >= TAME_N) add(it.hid[0], it.hid[1]); if (it.u && UPW[it.u]) add(UPW[it.u][0], UPW[it.u][1]); }
  runeMods(it, add);
  return out;
}
function priceOf(it) { if (it.g) return Math.round((GOODS[it.g].price || 8) * .4) * it.n; const b = BASE[it.b]; return Math.round((6 + b.lv * 4 + it.en * 10) * [1, 2, 4, 8, 6][it.r] * (it.id ? 1 : .6)); }
function canWear(P, it) { const b = BASE[it.b]; if (it.g) return '장비가 아니에요'; if (b.cls && b.cls !== P.cls) return CLASSES[b.cls].name + ' 전용'; if (P.lv < b.lv) return lvT(b.lv) + '부터';
  for (const k in b.req || {}) if (P.st[k] < b.req[k]) return STATS.find(s => s[0] === k)[1] + ' ' + b.req[k] + ' 필요'; return ''; }
// 강화: mat = 'hone'|'glue'|'bhone'|'bglue' → {ok, msg}
function enchant(it, mat) {
  const b = BASE[it.b], kind = encKind(b), blessedMat = mat[0] === 'b';
  if (!kind) return { ok: 0, msg: '장신구는 강화할 수 없어요' };
  if ((kind === 'weapon') !== (mat === 'hone' || mat === 'bhone')) return { ok: 0, msg: kind === 'weapon' ? '무기는 숫돌로 강화해요' : '방어구는 아교로 강화해요' };
  if (it.en >= MAXENCH) return { ok: 0, msg: '+10이 끝이에요' };
  if (!it.id) return { ok: 0, msg: '먼저 감정해야 해요' };
  const next = it.en + 1, safe = next <= SAFE[kind], rate = safe ? 1 : ENCH_RATE[kind][next] || .05;
  if (blessedMat) { if (safe || Math.random() < Math.max(rate, .5)) { const up = (Math.random() < .35 && next < MAXENCH) ? 2 : 1; it.en += up; return { ok: 1, up, msg: '+' + it.en + ' 성공!' + (up > 1 ? ' 두 단계!' : '') }; } return { ok: 2, msg: '실패했지만 축복 덕분에 그대로예요' }; }
  if (Math.random() < rate) { it.en = next; return { ok: 1, up: 1, msg: '+' + it.en + ' 성공!' }; }
  if (it.st === 1) { it.st = 0; return { ok: 2, bl: 1, msg: '실패! 축복이 대신 사라졌어요(단계 유지)' }; }
  it.en = Math.max(0, it.en - 1); return { ok: 3, msg: '실패… +' + it.en + '(으)로 내려갔어요' };
}
function reroll(it) { const b = BASE[it.b]; if (!(it.r === 1 || it.r === 2) || !it.af.length) return false; const pool = it.af.map((_, j) => j).filter(j => j !== it.afk); if (!pool.length) return false; const i = pool[Math.floor(Math.random() * pool.length)]; const rest = it.af.filter((_, j) => j !== i); const n = rollAfx(b, it.ilv, 1, rest.concat([it.af[i]]), it.r === 2 ? 1 : 0)[0]; if (!n) return false; it.af[i] = n; return i; }

/* ---------- 캐릭터 수치 ---------- */
function setCount(P) { const c = {}; for (const s in P.eq) { const it = P.eq[s]; if (it && it.set && it.id) c[it.set] = (c[it.set] || 0) + 1; } return c; }
function calc(P) {
  const C = CLASSES[P.cls], m = { ac: 0 };
  for (const s in P.eq) if (P.eq[s]) itemMods(P.eq[s], m);
  const sc = setCount(P); for (const k in sc) for (const [n, fx] of SETS[k].bonus) if (sc[k] >= n) for (const [a, v] of fx) m[a] = (m[a] || 0) + v;
  boardMods(P, m); treeMods(P, m); treeIntro(P); codexMods(P, m); funMods(P, m);
  const st = {}; for (const [k] of STATS) st[k] = C.stat[k] + (P.sp[k] || 0) + (m[k] || 0);
  const S = P.st = st;
  P.mhp = Math.round(30 + S.vit * 4 + P.lv * 6 + (m.hp || 0));
  P.mwind = Math.round(18 + S.spi * 2 + P.lv * 2 + (m.wind || 0));
  P.ac = (m.ac || 0) + Math.floor(S.agi / 5) + (P.buf.shout ? 6 : 0);
  P.dmg = m.dmg || [1, 2, 1, 3]; if (m.mind) { P.dmg = P.dmg.slice(); P.dmg[0] += m.mind; P.dmg[2] += m.mind; }
  P.dmgp = (m.dmgp || 0) + (C.main ? S[C.main] : C.melee ? S.str : S.spi) + (P.buf.brave ? 25 : 0);
  P.aspd = C.aspd * (m.wspd || 1) * (1 + ((m.aspd || 0) + S.agi * .6) / 100) * (P.buf && P.buf.haste ? 1.4 : 1);
  P.crit = 3 + S.agi * .25 + (m.crit || 0);
  P.move = 3.6 * (1 + ((m.move || 0) + Math.min(10, S.agi * .2)) / 100);
  P.wreg = (.9 + S.spi * .06) * (1 + (m.wreg || 0) / 100);
  P.blk = P.cls === 'warden' ? (m.blk || 0) + S.agi * .1 : (m.blk || 0);
  P.res = m.res || 0; P.thorn = m.thorn || 0; P.kbm = 1 + (m.kb || 0) / 100; P.lifek = m.lifek || 0; P.windk = m.windk || 0; P.xpm = 1 + (m.xp || 0) / 100; P.find = m.find || 0;
  ufocCalc(P); elCalc(P, m); tbCalc(P, m); P.skb = [m.sk0 || 0, m.sk1 || 0, m.sk2 || 0]; P.pw = { zap: m.pzap || 0, echo: m.pecho || 0, nova: m.pnova || 0, cdk: m.pcdk || 0, twin: m.ptwin || 0, vamp: m.pvamp || 0, chill: m.pchill || 0, blade: m.pblade || 0, burn: m.pburn || 0, shock: m.pshock || 0 };
  P.brd = [m.brd0 || 0, m.brd1 || 0, m.brd2 || 0]; P.bcd = [m.bcd0 || 0, m.bcd1 || 0, m.bcd2 || 0]; // 스킬트리(4q-tree.js)
  grailCalc(P); P.sail = m.sail || [2.4, 1.6];
  P.hp = Math.min(P.hp == null ? P.mhp : P.hp, P.mhp); P.wind = Math.min(P.wind == null ? P.mwind : P.wind, P.mwind);
}
const xpNeed = L => Math.round(40 * Math.pow(L, 1.45));
// 12/6 BK 카드: 스킬 최고 20레벨. 점수당 힘은 0.6배라 20레벨 ≈ 예전 12레벨. 점수가 모자라 6개 중 3개쯤만 끝까지 키울 수 있어요.
const SK_MAX = 20;
function skLv(P, s) { const base = P.sk[s.id] || 0, raw = base ? base + (P.skb[s.br] || 0) + ((P.skf && P.skf[s.id]) || 0) : 0; return raw ? 1 + (raw - 1) * .6 : 0; }
function synergy(P, s) { let n = 0; for (const o of skList(P)) if (o.br === s.br && o.id !== s.id) n += P.sk[o.id] || 0; return (1 + n * .035) * dualSyn(P, s); }

/* ---------- 나침반판 계산 ---------- */
function boardGroups(B) { // 같은 색으로 이어진 묶음들 [{c, cells}]
  const seen = new Set(), out = [];
  B.forEach((sh, i) => { if (!sh || seen.has(i)) return; const st = [i], cells = []; seen.add(i);
    while (st.length) { const j = st.pop(); cells.push(j); for (const n of HEXN[j]) if (!seen.has(n) && B[n] && B[n].c === sh.c) { seen.add(n); st.push(n); } }
    out.push({ c: sh.c, cells }); });
  return out;
}
function boardInfo(P) { // 칸마다 실제 효과 배율 + 켜진 묶음 보너스
  const B = P.board || [], mul = B.map((sh, i) => sh ? sh.q * (1 + .25 * HEXN[i].filter(n => B[n] && B[n].c === sh.c).length) * (i === HEXC ? 1.5 : 1) : 0);
  const sets = {}; for (const g of boardGroups(B)) if (g.cells.length >= 3) sets[g.c] = 1;
  return { mul, sets, trio: Object.keys(SHARD).every(c => sets[c]) };
}
function boardMods(P, m) {
  if (!P.board) return; const I = boardInfo(P), add = (k, v) => { m[k] = (m[k] || 0) + v; };
  P.board.forEach((sh, i) => { if (sh) for (const [k, v] of SHARD[sh.c].fx) add(k, Math.round(v * I.mul[i])); });
  for (const c in I.sets) for (const [k, v] of SHARD[c].set) add(k, v);
  if (I.trio) for (const [k, v] of TRIO) add(k, v);
}
function boardSum(P) { const m = {}; boardMods(P, m); return m; }
const shardName = sh => SHARD[sh.c].n + ' ' + SHQ[sh.q];

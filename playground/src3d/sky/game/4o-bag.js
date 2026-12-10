// 가방 편의(BK 12/6): 눌러 보기 전에 좋은지·못 끼는지 보이게, 주우면 바로 끼기, 정리, 한 개 분해.
// 좋고 나쁨은 그 장비로 바꿔 꼈다고 치고 능력을 다시 계산해서(calc) 공격·버티기 점수로 비교한다.
function gearRate(Q) { const d = Q.dmg, avg = (d[0] + d[1] + d[2] + d[3]) / 4;
  const off = avg * (1 + Q.dmgp / 100) * Q.aspd * (1 + Math.min(60, Q.crit) / 100), def = Q.mhp * (1 + Q.ac / 60) * (1 + (Q.res || 0) / 200);
  return off * Math.sqrt(def); }
/* r17: 바람 폭주·사당 힘(funMods)은 G.P에만 붙어서, 비교할 땐 양쪽 다 버프 없는 복사본으로 잰다(폭주 중 ▲가 틀리던 것) */
function gearBase(P) { const Q = { ...P, hp: null, wind: null }; calc(Q); return Q; }
function gearTry(P, it) { const s = slotFor(P, it), Q = { ...P, eq: { ...P.eq, [s]: it }, hp: null, wind: null }; calc(Q); return Q; }
let UPC = new Map(), UPS = ''; // 계산 기억(입은 장비·레벨·직업이 바뀌면 비움)
// 1 = 지금 낀 것보다 좋음 · -1 = 못 낌 · 0 = 그 밖
function gearUp(P, it) { if (!it || it.g || !BASE[it.b]) return 0; if (canWear(P, it)) return -1;
  const sig = P.cls + P.lv + Object.keys(P.eq).map(q => q + (P.eq[q] ? P.eq[q].uid + '.' + P.eq[q].en : '')).join() + JSON.stringify(P.sp) + (P.board ? P.board.length : 0); if (sig !== UPS) { UPS = sig; UPC.clear(); }
  const k = it.uid + '.' + (it.en || 0) + (it.id ? 'i' : ''); if (UPC.has(k)) return UPC.get(k);
  const s = slotFor(P, it), cur = P.eq[s]; let v = 0;
  if (BASE[it.b].s === 'sail') v = 0; else if (!cur) v = 1; else { const a = gearRate(gearTry(P, it)), b = gearRate(gearBase(P)); v = a > b * 1.01 ? 1 : 0; }
  UPC.set(k, v); return v; }
// 바꿔 끼면 무엇이 달라지는지 한 줄
function gearDiff(P, it) { if (!it || it.g || canWear(P, it)) return ''; const Q = gearTry(P, it), L = []; P = gearBase(P);
  const pct = (a, b) => b ? Math.round((a / b - 1) * 100) : 0, dA = gearRate({ ...Q, mhp: 1, ac: 0, res: 0 }), dB = gearRate({ ...P, mhp: 1, ac: 0, res: 0 });
  const add = (n, v, u) => { if (v) L.push(`<b style="color:${v > 0 ? '#2e8a3e' : '#c84a3a'}">${n} ${v > 0 ? '+' : ''}${v}${u || ''}</b>`); };
  add('공격', pct(dA, dB), '%'); add('체력', Q.mhp - P.mhp); add('방어', Q.ac - P.ac); add('바람', Q.mwind - P.mwind);
  return L.length ? '<p style="font-size:12.5px;margin:2px 4px 4px">바꿔 끼면: ' + L.join(' · ') + '</p>' : '<p class="m" style="font-size:12px;margin:2px 4px 4px">바꿔 껴도 능력은 거의 같아요</p>'; }
// 12/7 r6 '바닥에서 바로 비교': 바닥 이름표 ▲ 뒤에 가장 크게 오르는 것
/* r22 '이름난 ▲ 공격 +1%가 심심하다': 예전엔 공격 %를 늘 먼저 보여서 생명력 +70이 올라도 '공격 +1%'만 나왔고, 저항·바람만 오르면 숫자 없는 ▲.
   이제 오르는 것마다 전체 점수(gearRate)에 주는 몫으로 줄 세워 가장 큰 것(n=2면 둘째가 첫째의 40% 넘을 때 함께)을 보인다.
   피해는 공격 점수(피해·속도·치명) 변화, 생명력·방어·저항은 버티기 쪽이라 몫이 절반(√). 아무것도 1 넘게 안 오르면 '전투력 +N%'(전체 점수).
   바닥 이름표(5-draw.js)·이름 카드(5i-loot.js)·바로 끼기 알약이 모두 이 함수 하나를 쓴다. */
function gearGain(P, it, n) { return gearGainK(P, it, n)[0]; }
function gearGainK(P, it, n) { const Q = gearTry(P, it); P = gearBase(P); const z = { mhp: 1, ac: 0, res: 0 }, dA = gearRate({ ...Q, ...z }), dB = gearRate({ ...P, ...z }), a = dB ? Math.round((dA / dB - 1) * 100) : 0;
  const L = [], add = (w, s, k) => { if (w > 0) L.push([w, s, k]); }, hp = Q.mhp - P.mhp, ac = Q.ac - P.ac, rs = Math.round((Q.res || 0) - (P.res || 0)), mv = P.move ? Math.round((Q.move / P.move - 1) * 100) : 0, wd = Q.mwind - P.mwind;
  if (a >= 1) add(dA / dB - 1, `피해 +${a}%`, 'dmgp');
  if (hp >= 1) add(.5 * (Q.mhp / P.mhp - 1), `생명력 +${hp}`, 'hp');
  if (ac >= 1) add(.5 * ((1 + Q.ac / 60) / (1 + P.ac / 60) - 1), `방어 +${ac}`, 'ac');
  if (rs >= 1) add(.5 * ((1 + Q.res / 200) / (1 + (P.res || 0) / 200) - 1), `저항 +${rs}%`, 'res');
  if (mv >= 1) add(.0015 * mv, `이동 속도 +${mv}%`, 'move');
  if (wd >= 1) add(.15 * (Q.mwind / P.mwind - 1), `바람 +${wd}`, 'wind');
  L.sort((p, q) => q[0] - p[0]); if (!L.length) { const r = gearRate(P), t = r ? Math.round((gearRate(Q) / r - 1) * 100) : 0; return [t >= 1 ? `전투력 +${t}%` : '', []]; }
  const T = L.slice(0, (n || 1) > 1 && L[1] && L[1][0] >= L[0][0] * .4 ? 2 : 1); return [T.map(v => v[1]).join(' · '), T.map(v => v[2])]; }
/* r22 이름 카드 둘째 줄: 그 장비에서 가장 쓸모 있는 성질 하나(무게 × 범위 안에서 얼마나 높게 굴렀나). 특수 힘(pw)·갈래 기술이 가장 앞 */
const AFXW = { sk0: 3, sk1: 3, sk2: 3, dmgp: 2, crit: 1.6, aspd: 1.5, hp: 1.5, res: 1.2, ac: 1.2, mind: 1.2, str: 1, agi: 1, vit: 1, tboom: 1, spi: .8, blk: .8, move: .8, lifek: .8, windk: .8, trng: .6, tdist: .6, wind: .6, wreg: .6, thorn: .5, find: .5, kb: .4, xp: .4 };
/* skip: ▲ 비교에 이미 나온 성질(같은 말 두 번 안 쓰게) · noPw: 특수 힘은 글이 길어 바닥 이름표에선 뺌 */
function bestAfx(it, cls, skip, noPw) { if (!it || it.g || !it.id || !it.af || !it.af.length) return ''; let b = null, bw = -1; for (const [k, v] of it.af) { const a = AFXK[k]; if (!a || (skip && skip.includes(k)) || (noPw && a.pw)) continue; const w = a.pw ? 4 : (AFXW[k] || .5) * v / (a.v[1] * 1.2); if (w > bw) { bw = w; b = [k, v]; } } return b ? afxText(b[0], b[1], cls) : ''; }
// 가방 정리: 장비는 부위 순서 → 등급 높은 것 → 레벨 높은 것, 재료·물약은 뒤로
const SLOT_ORD = Object.fromEntries(SLOTS.map(([s], i) => [s === 'ring1' ? 'ring' : s, i]));
function bagSort(P) { const key = it => it.g ? [1, 0, 0, it.g] : [0, SLOT_ORD[BASE[it.b].s] || 0, -(it.r || 0), -(BASE[it.b].lv || 0)];
  P.inv.sort((a, b) => { const A = key(a), B = key(b); for (let i = 0; i < 4; i++) if (A[i] !== B[i]) return A[i] < B[i] ? -1 : 1; return 0; }); }
// 주운 장비가 더 좋으면 「바로 끼기」 단추(싸우는 동안은 기다렸다가 띄움)
function upNote(it) { const P = G.P; if (!it || it.g || gearUp(P, it) !== 1) return; G.upIt = it; G.upT = G.t; }
// 창이 열려 있거나 컷인 중이면 떠 있는 단추(바로 끼기·순위 안내 등)를 숨긴다(평가 12/6: 창을 가림)
function chipHide() { const h = !!(PANEL || (G && G.ci)); for (const b of ov.querySelectorAll('.sk-upchip,.sk-fbchip')) b.style.visibility = h ? 'hidden' : ''; }
function upChipTick() { chipHide(); if (!G || !G.upIt || PANEL || G.ci) return; const P = G.P, it = G.upIt;
  if (G.t - G.upT > 40 || !P.inv.includes(it) || gearUp(P, it) !== 1) { G.upIt = null; return; }
  if (G.t - (G.fightT || -9) < 2) return; G.upIt = null;
  const old = document.querySelector('.sk-upchip'); if (old) old.remove();
  const b = document.createElement('button'); b.className = 'sk-upchip'; const gg = gearGain(P, it, 2); { const t = (tg, v) => { const e = document.createElement(tg); e.textContent = v; return e; }; b.append(t('b', '▲'), t('span', '더 좋은 ' + itemName(it)), ...(gg ? [t('em', gg)] : []), t('i', '바로 끼기')); } /* r34: 나무 판 알약(4zz8-ui.js CSS) — 글씨는 그대로 */ /* r22: 알약에도 같은 비교 숫자 · r24: PC 화면 글씨가 커지면(hudS) 알약도 그만큼 위로 — 1920에서 직업 이름표를 덮었음 */
  b.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:' + Math.round(Math.max(150, 150 * hudS(innerWidth, innerHeight) / 1.25)) + 'px;z-index:5;max-width:80%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:999px;padding:9px 16px;background:#8fe39a;color:#123a1a;font:800 13px system-ui;box-shadow:0 3px 0 #3f9a4c;cursor:pointer;animation:skPop .35s ease-out';
  b.onclick = e => { e.stopPropagation(); b.remove(); const i = P.inv.indexOf(it); if (i < 0) return; const why = wearWhy(P, it); if (why) { say(why, '#ff9a8a', 1); return; }
    const s = slotFor(P, it), was = P.eq[s]; equip(single(i)); if (P.eq[s] === it) { delete it.nw; sfx('pick'); say(itemName(it) + ' 꼈어요' + (was ? ' · 쓰던 것은 가방에' : ''), '#8fe39a', 1); save(); } };
  ov.appendChild(b); setTimeout(() => b.remove(), 9000); }

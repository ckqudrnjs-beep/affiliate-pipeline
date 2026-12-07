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
// 12/7 r6 '바닥에서 바로 비교': 바닥 이름표 ▲ 뒤에 가장 크게 오르는 것 하나(공격 %·체력·방어)
function gearGain(P, it) { const Q = gearTry(P, it); P = gearBase(P); const z = { mhp: 1, ac: 0, res: 0 }, dA = gearRate({ ...Q, ...z }), dB = gearRate({ ...P, ...z }), a = dB ? Math.round((dA / dB - 1) * 100) : 0;
  if (a > 0) return `공격 +${a}%`; if (Q.mhp > P.mhp) return `체력 +${Q.mhp - P.mhp}`; if (Q.ac > P.ac) return `방어 +${Q.ac - P.ac}`; return ''; }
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
  const b = document.createElement('button'); b.className = 'sk-upchip'; b.textContent = '▲ 더 좋은 ' + itemName(it) + ' · 바로 끼기';
  b.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:150px;z-index:5;max-width:80%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:999px;padding:9px 16px;background:#8fe39a;color:#123a1a;font:800 13px system-ui;box-shadow:0 3px 0 #3f9a4c;cursor:pointer;animation:skPop .35s ease-out';
  b.onclick = e => { e.stopPropagation(); b.remove(); const i = P.inv.indexOf(it); if (i < 0) return; const why = wearWhy(P, it); if (why) { say(why, '#ff9a8a', 1); return; }
    const s = slotFor(P, it), was = P.eq[s]; equip(single(i)); if (P.eq[s] === it) { delete it.nw; sfx('pick'); say(itemName(it) + ' 꼈어요' + (was ? ' · 쓰던 것은 가방에' : ''), '#8fe39a', 1); save(); } };
  ov.appendChild(b); setTimeout(() => b.remove(), 9000); }

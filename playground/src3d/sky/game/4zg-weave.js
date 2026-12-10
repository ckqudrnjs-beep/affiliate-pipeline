/* ---------- 바람 엮기 (BK 12/7 'RPG 본연의 육성과 게임 목적을 위한 기술 조합') ----------
   기술마다 바람 성질 하나: 밀기(P)·끌기(L)·띄우기(U)·묶기(B)·번개(S).
   같은 적을 2.2초 안에 다른 성질 기술로 맞히면 '엮기'가 터진다. 엮기는 모두 '날리기'나 싸움 흐름과 이어진다.
   엮기를 쓸수록 그 엮기가 1→5단계로 자란다(P.flags.wv, 저장됨). 휴대폰·PC, 한국어·영어 같은 규칙. */
const WVT = { pierce: 'P', bash: 'P', gust: 'P', pshot: 'P', dashcut: 'P', clang: 'P', wave: 'P', roll: 'P',
  twister: 'L', whirl: 'L', shout: 'L',
  sweep: 'U', toll: 'U', resound: 'U',
  trap: 'B', net: 'B', mark: 'B', parry: 'B', mist: 'B', dome: 'B', flag: 'B', cloud: 'B',
  bolt: 'S', chain: 'S', shadow: 'S', hawk: 'S', rain: 'S', echo: 'S', slash3: 'S',
  /* 셋째 기술: 바람술사·검객·덫사냥꾼이 '띄우기', 덫사냥꾼·종지기가 '끌기', 방패지기가 '번개'를 얻음 */
  thspear: 'S', shsurf: 'P', rampart: 'P', updraft: 'U', orbs: 'S', cloudstep: 'L', upcut: 'U', kick: 'P', tether: 'L', hook: 'L', spring: 'U', lure: 'L', pullbell: 'L', eleap: 'P', stake: 'B' };
const WVN = { P: '밀기', L: '끌기', U: '띄우기', B: '묶기', S: '번개' };
const WVC = {
  LP: { n: '회오리 내던지기', c: '#9fe4ff', d: '끌어모은 적을 밀면 무조건 섬 밖 쪽으로 세게 날아가요' },
  UP: { n: '하늘 날리기', c: '#c8f0ff', d: '띄운 적을 밀면 아주 멀리 날아가요(끝이 멀어도)' },
  BS: { n: '번개 말뚝', c: '#ffe066', d: '묶인 적에게 번개를 치면 피해 +60%, 둘레 적 둘에게 튀어요' },
  PB: { n: '벽꽂기', c: '#e8c890', d: '밀어낸 적을 묶으면 2초 기절, 피해 +40%' },
  SL: { n: '번개 소용돌이', c: '#c0a0ff', d: '번개 맞은 적을 끌면 둘레 적을 끌어모으며 찌릿해요' } };
/* r36 '80번이면 끝' → 1~20단계: 5단계까지 그대로(80번), 6단계부터 80 + 11·(단계-5)²번(20단계 2,555번). 피해 배수는 5단계 1.6 → 20단계 1.75(단계마다 +0.01) */
const wvNeed = L => L <= 5 ? 5 * (L - 1) * (L - 1) : 80 + 11 * (L - 5) * (L - 5);
const wvLvN = n => { let L = 1; while (L < 20 && n >= wvNeed(L + 1)) L++; return L; };
const wvLv = k => wvLvN((G.P.flags.wv || {})[k] || 0);
const wvNext = k => { const lv = wvLv(k); return lv >= 20 ? 0 : wvNeed(lv + 1); };
const wvMul = lv => 1 + .15 * (Math.min(lv, 5) - 1) + .01 * Math.max(0, lv - 5);
let WVB = 0;
function weave(m, dmg, o) { if (WVB || o.tick || m.dead) return; const sk = o.sk || SKNOW; if (!sk || !sk.id) return; const tg = WVT[sk.id]; if (!tg) return;
  const w = m.wv; m.wv = { tg, t: G.t }; if (!w || w.tg === tg || G.t - w.t > 2.2 || (m.wvCd || 0) > G.t) return; const k = w.tg + tg, C = WVC[k]; if (!C) return;
  m.wvCd = G.t + 1.2; m.wv = null; const P = G.P, F = P.flags.wv || (P.flags.wv = {}); const lv0 = wvLv(k); F[k] = (F[k] || 0) + 1; const lv = wvLv(k), mul = wvMul(lv), base = Math.max(1, dmg); if (lv > lv0 && lv >= 6) { say(`${C.n} 숙련 ${lv} · ${gwWvT(lv)}${GWWS[lv] ? ` · 새 모양: ${GWWS[lv]}` : ''}`, C.c); if (GWWS[lv]) G.cut = { s: `${C.n} ${lv}단계`, c: C.c, t: 0 }; }
  G.txt.push({ x: m.x, y: m.y, z: 3, t: 0, s: '◆ ' + C.n + (lv > 1 ? ' ' + lv : ''), c: C.c, big: 1, pop: 1, wv: 1 }); /* r15: 엮기 이름 크게 · r31: wv = 다른 글씨('40연타!')보다 먼저 보임(5-draw.js TW2) */ G.shake = Math.max(G.shake, 5); sfx('crit');
  if (!P.flags.wvTip) { P.flags.wvTip = 1; say('바람 엮기! 성질이 다른 기술을 이어 맞히면 터져요(기술 창에서 확인)', '#9fe4ff'); }
  G.areas.push({ k: 'delay', t: -.06, fn: () => wvFx(k, m, base, mul) }); }
function wvFx(k, m, base, mul) { if (m.dead) return; const P = G.P, dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; WVB = 1;
  try {
    if (k === 'LP' || k === 'UP') { const f = (k === 'UP' ? 8 : 6.5) * mul; TOSS_FIN = 1; knock(m, dx / l, dy / l, f); TOSS_FIN = 0; hitMob(m, Math.round(base * .5 * mul), false, { tick: 1 }); }
    else if (k === 'BS') { hitMob(m, Math.round(base * .6 * mul), true, { tick: 1 }); let n = 0; for (const q of G.mobs) { if (q === m || q.dead || hyp(q.x - m.x, q.y - m.y) > 3.5) continue; hitMob(q, Math.round(base * .45 * mul), false, { tick: 1 }); G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .25 }); if (++n >= 2) break; } }
    else if (k === 'PB') { m.stun = Math.max(m.stun || 0, 2 * (.8 + .2 * mul)); hitMob(m, Math.round(base * .4 * mul), false, { tick: 1 }); }
    else if (k === 'SL') { for (const q of G.mobs) { if (q === m || q.dead || q.D.big || hyp(q.x - m.x, q.y - m.y) > 3.6 * mul) continue; const ex = m.x - q.x, ey = m.y - q.y, el = hyp(ex, ey) || 1; q.kx += ex / el * 3.2; q.ky += ey / el * 3.2; hitMob(q, Math.round(base * .3 * mul), false, { tick: 1 }); } }
  } finally { WVB = 0; TOSS_FIN = 0; }
  G.fx.push({ k: 'ring', x: m.x, y: m.y, t: 0, life: .45, r: 1.6, c: WVC[k].c }); wvLook(k, m); }
/* r15 '엮기가 눈에 안 띔': 다섯 엮기마다 다른 그림 */
function wvLook(k, m) { const F = (o) => G.fx.push(Object.assign({ x: m.x, y: m.y, t: 0 }, o)), c = WVC[k].c;
  if (k === 'LP') { F({ k: 'gust', dx: 0, dy: 0, r: 2.6, life: .6 }); F({ k: 'ehit', e: 'wind', z: 5, big: true, life: .5 }); F({ k: 'ring', r: 2.6, life: .5, c }); }
  else if (k === 'UP') { for (let i = 0; i < 3; i++) F({ k: 'ring', r: .9 + i * .7, life: .35 + i * .12, c: '#ffffff' }); F({ k: 'ehit', e: 'wind', z: 14, big: true, life: .55 }); F({ k: 'ehit', e: 'phys', z: 4, life: .35 }); }
  else if (k === 'BS') { F({ k: 'ehit', e: 'bolt', z: 6, big: true, life: .5 }); F({ k: 'ring', r: 3.5, life: .35, c }); G.flash = Math.max(G.flash || 0, .1); }
  else if (k === 'PB') { F({ k: 'crack', life: .7 }); F({ k: 'ehit', e: 'phys', z: 3, big: true, life: .45 }); G.shake = Math.max(G.shake, 9); }
  else if (k === 'SL') { F({ k: 'gust', dx: 0, dy: 0, r: 3.4, life: .7 }); F({ k: 'ehit', e: 'bolt', z: 5, big: true, life: .5 }); F({ k: 'ring', r: 3.6, life: .5, c }); } }
/* 기술 창 아래 '바람 엮기' 칸: 내 기술 성질 + 엮기 5종 단계 */
function wvHtml(P) { const mine = new Set(skList(P).map(s => WVT[s.id]).filter(Boolean)), F = P.flags.wv || {};
  const tags = ['P', 'L', 'U', 'B', 'S'].map(t => `<span style="padding:1px 6px;border-radius:8px;margin-right:3px;background:${mine.has(t) ? '#3a5a6a' : '#2a2018'};color:${mine.has(t) ? '#bfefff' : '#776'};display:inline-block;margin-bottom:2px">${WVN[t]}</span>`).join(' '); /* 좁은 열에서 줄바꿈되게 */
  const rows = Object.keys(WVC).map(k => { const C = WVC[k], can = mine.has(k[0]) && mine.has(k[1]), n = F[k] || 0, lv = wvLv(k), nx = wvNext(k);
    const p0 = wvNeed(lv), pc = nx ? Math.round((n - p0) / (nx - p0) * 100) : 100, ns = [10, 15, 20].find(v => v > lv); /* r36: 단계 막대 + 단계 이름 + 다음 모양 */
    return `<div style="opacity:${can ? 1 : .5};margin:2px 0"><b style="color:${C.c}">${C.n}</b> <span style="color:#a98">${WVN[k[0]]}→${WVN[k[1]]}</span> · 숙련 ${lv} <span style="color:#e8d8a8">${gwWvT(lv)}</span>${nx ? ` · ${n}/${nx}번` : ''}<div style="height:4px;border-radius:2px;background:rgba(0,0,0,.35);margin:1px 0 1px"><div style="height:4px;border-radius:2px;width:${pc}%;background:${C.c}"></div></div>${n ? (ns ? `<div style="font-size:10.5px;color:#c8b8a0">${ns}단계: ${GWWS[ns]}</div>` : '') : `<div style="font-size:11px;color:#c8b8a0">${C.d}</div>`}</div>`; }).join('');
  const used = Object.values(F).some(v => v > 0);
  return `<div class="sk-card" style="margin-top:6px"><b>바람 엮기</b>${used ? '' : ' <span style="font-size:11px;color:#a98">성질이 다른 기술을 2초 안에 같은 적에게 이어 맞히면 터져요</span>'}<div style="margin:4px 0;font-size:12px">${tags}</div><div style="font-size:12px">${rows}</div>${gwTossRow(P)}</div>`; }
/* r36 날리기 숙련 줄(기술 창 엮기 칸 아래) */
function gwTossRow(P) { const F = gwF(P), r = gwTmRank(F.tm), p = Math.min(100, Math.round(r.km / r.next * 100)); return `<div style="font-size:12px;margin-top:4px;border-top:1px solid rgba(255,220,150,.18);padding-top:3px"><b style="color:#9fe4ff">날리기 숙련</b> 「${r.n}」 · ${r.km.toFixed(1)}/${r.next}km · 날리기 거리 +${gwTmBonus(F.tm)}%<div style="height:4px;border-radius:2px;background:rgba(0,0,0,.35);margin-top:2px"><div style="height:4px;border-radius:2px;width:${p}%;background:#9fe4ff"></div></div></div>`; }

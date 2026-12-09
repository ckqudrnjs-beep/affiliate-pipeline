// 피해 속성과 저항(12/6 3차 평가 '빌드 6점: 속성이 없다'): 물리·불·번개·바람 넷.
// 기술은 직업 갈래마다 속성이 정해져 있고(평타는 물리), 장마다 적이 강한 속성·약한 속성이 달라요. 장비의 「○ 피해 +%」로 내 속성을 키워요.
const ELEM = { phys: ['물리', '#e8e0d0'], fire: ['불', '#ff8a4a'], bolt: ['번개', '#9fe4ff'], wind: ['바람', '#b6f0a0'] };
const EL_BR = { warden: ['phys', 'phys', 'wind'], drifter: ['phys', 'wind', 'phys'], windcaller: ['wind', 'bolt', 'wind'], trapper: ['phys', 'fire', 'phys'], ringer: ['wind', 'bolt', 'fire'] };
// 장마다 적 저항(%): +는 강함, -는 약점
const EL_RES = { 1: {}, 2: { wind: 25, fire: -20 }, 3: { fire: 25, bolt: -25 }, 4: { phys: 20, fire: -30 }, 5: { bolt: 45, wind: 15, phys: -15 }, 6: { phys: 25, wind: -20 }, 7: { wind: 40, bolt: -25 } };
AFX.push({ k: 'ephys', d: '물리 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'efire', d: '불 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'ebolt', d: '번개 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'ewind', d: '바람 피해 +{}%', w: 'WJ', v: [8, 20] });
for (const a of AFX.slice(-4)) AFXK[a.k] = a;
Object.assign(ADJ, { ephys: '묵직한', efire: '불붙은', ebolt: '번쩍이는', ewind: '바람결' });
const elOf = (P, sk, o) => grailEl(P) || (o && o.zap ? 'bolt' : o && o.nova ? 'wind' : sk && sk.dual && EL_BR[sk.dual] ? EL_BR[sk.dual][sk.obr] : sk && EL_BR[P.cls] ? EL_BR[P.cls][sk.br] : 'phys');
const elCh = () => { const ch = G.Wd ? G.Wd.ch : 1; return ch === 8 ? (G.P.roam && G.P.roam.src) || 7 : ch; };
function elRes(m, e) { let r = (EL_RES[elCh()] || {})[e] || 0; if (m.er === e) r += 40; return Math.max(-50, Math.min(75, r)); }
function elDmg(m, sk, dmg, o) { const P = G.P, e = elOf(P, sk, o), r = elRes(m, e), k = (1 + ((P.ed && P.ed[e]) || 0) / 100) * (1 - r / 100);
  if ((r <= -15 || r >= 30) && (!m.elT || G.t - m.elT > 1.6)) { m.elT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.5, t: 0, s: r < 0 ? (helpLeft('elW', 4) ? (helpSeen('elW'), `${ELEM[e][0]} 약점!`) : '약점!') : (helpLeft('elR', 4) ? (helpSeen('elR'), `${ELEM[e][0]}에 강해요`) : '강함'), c: r < 0 ? '#ffb347' : '#a8a8b8', pop: 1 }); }
  if ((!m.ehT || G.t - m.ehT > .22) && G.fx.filter(f => f.k === 'ehit').length < 12) { m.ehT = G.t; G.fx.push({ k: 'ehit', e, x: m.x, y: m.y, z: (m.D && m.D.big) ? 20 : 4, big: !!(m.D && (m.D.big || m.D.boss)), t: 0, life: .5 }); }
  return Math.max(1, Math.round(dmg * k * bossShield(m))); }
// 정예 가운데 30%는 한 속성에 더 강해요(+40%). 발밑에 그 속성 빛 점.
function elPack(pk) { for (const m of pk.mobs) if (m.elite && Math.random() < .3) m.er = pick(Object.keys(ELEM)); }
// 장에 들어서면 한 번 알려 줘요
let EL_TOLD = 0;
function elTell() { const ch = elCh(); if (EL_TOLD === ch || !G.P.flags.tut) return; EL_TOLD = ch; const R = EL_RES[ch] || {}, S = Object.keys(R).filter(e => R[e] > 0), W = Object.keys(R).filter(e => R[e] < 0); if (!S.length && !W.length) return;
  say(`이 장 적은 ${S.map(e => ELEM[e][0]).join('·') || '없음'}에 강하고 ${W.map(e => ELEM[e][0]).join('·') || '없음'}에 약해요`, '#ffd9a0', 1); }
function elCalc(P, m) { P.ed = { phys: m.ephys || 0, fire: m.efire || 0, bolt: m.ebolt || 0, wind: m.ewind || 0 }; }
function elTag(P, s) { const e = s.dual && EL_BR[s.dual] ? EL_BR[s.dual][s.obr] : EL_BR[P.cls] ? EL_BR[P.cls][s.br] : 'phys'; return `<b style="color:${ELEM[e][1]};text-shadow:0 0 2px #000">${ELEM[e][0]}</b>`; }

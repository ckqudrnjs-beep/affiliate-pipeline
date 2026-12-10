/* 4zzw-loot4.js — 하늘길 장비 줍는 맛(12/9 r44 블라인드: 장비 4~6점 '땅에 회색 마름모 하나', '같은 이름 장비 견주기').
   1) 하늘길 장비 그림: 이야기 모드 장비 그림판(items.webp, 같은 3D 장난감 그림체)에서 칸·등급에 맞는 그림을 골라
      땅(마름모 대신)과 견주기 창(선 그림 대신)에 씀. 무기는 직업 무기.
   2) 이름 앞에 첫 옵션 낱말: '튼튼한 돛천 덧옷' / '되살리는 돛천 덧옷' — 같은 물건이라도 무엇이 다른지 이름에서 보임.
   3) 땅 빛기둥: 희귀 이상은 넓고 진하게, 바닥 빛 고리. #skydebug-loot4off 로 끔. */
const L4 = { off: /loot4off/.test(location.hash),
  W: { warden: 'spear', drifter: 'sword', windcaller: 'staff', trapper: 'xbow', ringer: 'hammer' },
  T: { wpn: [0, 2, 4, 6, 5], arm: [0, 2, 4, 6, 5], trk: [0, 1, 2, 3, 3], sail: [0, 2, 4, 5, 5] },
  PRE: { dmg: '날카로운', hp: '튼튼한', crit: '매서운', move: '가벼운', tossd: '멀리 보내는', tossheal: '되살리는', tosscd: '재빠른', wvdmg: '엮는', wvwind: '바람 먹는',
    edge: '벼랑의', punish: '빈틈 노리는', heavy: '묵직한', elite: '사냥꾼의', kill: '거두는', dodge: '구르는' } };
/* 12/9 r46 '땅 장비가 모두 같은 고리+공': 이름(4zzm R3DN·R3DSET)에 맞는 그림 — 부적·목걸이·방울·나침반, 조끼·외투·흉갑, 돛 */
L4.N = { trk: [['ear1', 'amu1'], ['ear2', 'amu2'], ['bell2', 'ring3']], arm: [['inner1', 'armor1'], ['cloak1', 'armor3'], ['armor4', 'armor6']], sail: [['sail0', 'sail1'], ['sail2', 'sail4'], ['sail4', 'sail5']] };
L4.S = { gale: { trk: 'gong1', sail: 'sail2' }, storm: { arm: 'cloak3', trk: 'ring1' }, cliff: { arm: 'armor2', sail: 'sail1' }, cloud: { arm: 'armor5', trk: 'amu3', sail: 'sail5' }, gap: { trk: 'ring4' }, chain: { sail: 'sail4', arm: 'cloak4' }, falcon: { trk: 'ear3' } };
L4.U = { trk: 'bell3', arm: 'armor6', sail: 'sail5' };
function l4Key(it) { if (!it || !ITM) return null; const t = L4.T[it.s]; if (!t) return null;
  if (it.s !== 'wpn') { const k = it.uq ? L4.U[it.s] : it.set ? L4.S[it.set] && L4.S[it.set][it.s] : L4.N[it.s] && L4.N[it.s][Math.min(2, it.r | 0)][Math.abs(it.u | 0) % 2]; if (k && ITM[k]) return k; } const q = t[it.set ? 4 : Math.min(3, it.r | 0)];
  const b = it.s === 'wpn' ? L4.W[r3dCls()] || 'spear' : it.s === 'arm' ? 'armor' : it.s === 'trk' ? 'amu' : 'sail';
  for (let k = q; k >= 0; k--) if (ITM[b + k]) return b + k; return null; }
function l4Pic(it) { const k = l4Key(it); return k && IM.items && ITM[k] ? ITM[k] : null; }
/* 땅: 그림 + 등급 빛 */
function l4Gnd(g, sx, sy, R) { if (L4.off) return false; const p = l4Pic(g.it); if (!p) return false; const r = g.it.set ? 3 : g.it.r | 0, s = 46 + r * 4;
  if (r >= 1) { x.save(); x.globalAlpha = .35 + .15 * Math.sin(G.t * 3 + g.x); const gg = x.createRadialGradient(sx, sy, 2, sx, sy, 26); gg.addColorStop(0, R.c); gg.addColorStop(1, R.c + '00'); x.fillStyle = gg; x.beginPath(); x.ellipse(sx, sy, 26, 13, 0, 0, TAU); x.fill(); x.restore(); }
  x.save(); x.shadowColor = R.c; x.shadowBlur = r >= 1 ? 12 : 5; x.drawImage(IM.items, p[0], p[1], p[2], p[3], sx - s / 2, sy - s - 6, s, s); x.restore(); return true; }
/* 견주기 창 그림 */
function l4CardPic(it) { const p = l4Pic(it), im = IM.items, c = (RN3GR[it.set ? 4 : it.r] || {}).c || '#fff'; if (!p || !im) return ''; const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = 44 / p[2];
  return `<i class="rn3ic l4pic" style="background:url('${im.src}') -${p[0] * k}px -${p[1] * k}px / ${W * k}px ${H * k}px no-repeat;border-color:${c}"></i>`; }
{ const f = rn3CardHtml; rn3CardHtml = function (it) { const h = f.apply(this, arguments); if (L4.off || !it) return h; const pic = l4CardPic(it); if (!pic) return h;
  return h.replace(/<i class="rn3ic"[^>]*>[\s\S]*?<\/svg><\/i>/, pic); }; }
{ const f = rn3ItemName; rn3ItemName = function (it) { const n = f.apply(this, arguments); if (L4.off || !it || it.uq || it.set || !it.af || !it.af.length) return n; const p = L4.PRE[it.af[0][0]]; return p ? `${p} ${n}` : n; }; }
if (!document.getElementById('l4-css')) { const st = document.createElement('style'); st.id = 'l4-css'; st.textContent = `.sk-pn .rn .rn3ic.l4pic{display:inline-block;width:44px!important;height:44px!important;background-color:#231e1a!important;border:1px solid;border-radius:8px}`; document.head.appendChild(st); }
if (/skydebug/.test(location.hash)) window.__l4 = { drop: (r, dx) => rn3DropAt(G.P.x + (dx || 1.2), G.P.y + .3, rn3Item(r)) };
/* 12/9 r46 '땅 장비 이름표가 서로 겹침': 같은 화면에서 먼저 놓인 이름표와 겹치면 위로 한 줄씩 올림 */
{ const f = rn3GndTag, Q = { n: -1, r: [] }; rn3GndTag = function (nm, c, cx, by) { if (L4.off) return f.apply(this, arguments); if (Q.n !== G.drawN) { Q.n = G.drawN; Q.r.length = 0; }
  x.save(); x.font = '700 12.5px system-ui'; const w = x.measureText(nm).width + 14; x.restore(); let y = by;
  for (let k = 0; k < 6; k++) { const hit = Q.r.find(q => Math.abs(q[0] - cx) < (q[2] + w) / 2 + 4 && Math.abs(q[1] - y) < 22); if (!hit) break; y = hit[1] - 23; }
  Q.r.push([cx, y, w]); return f.call(this, nm, c, cx, y); }; }

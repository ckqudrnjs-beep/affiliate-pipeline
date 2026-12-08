/* ---------- r17 전리품 6.5 → (12/7 sky-loot)
   1) 알림 줄: 'N연속 처치!' 띠·이름난 장비 알림·연속 글씨가 겹치지 않게 한 줄로 세워 하나씩 짧게(ANQ)
   2) 바닥에 지금 낀 것보다 좋은 장비 → 초록·금빛 꼬인 빛줄기(등급 빛기둥과 다른 모양) + 짧은 '띵-딩'
   3) 가방에서 고른 장비 ↔ 지금 낀 것 비교 칸: 큰 그림 둘 + 능력마다 초록(+)/빨강(-)
   4) 가방 칸 그림: 테두리 빛으로 얇은 무기도 보이게, 칸을 꽉 채우게, 등급 테두리 또렷하게 ---------- */
const ANQ = [];
/* 같은 종류(k)는 새 것으로 바꾼다(연속 20 → 30이면 30만). 물건은 등급 높은 것이 이긴다 */
function annPush(s, c, k, p) { const i = ANQ.findIndex(a => a.k === k); if (i >= 0) { if (ANQ[i].p > p) return; ANQ.splice(i, 1); } ANQ.push({ s, c, k, p }); }
/* 큰 띠가 화면에 보이는 동안(또는 줄에 기다리는 것이 있으면) 다른 위 글씨는 쉰다 */
function annBusy() { return !!(G && G.cut && !G.ci && G.cut.t > .02) || ANQ.length > 0; }
function annTick(dt) { if (!G) return;
  if (G.cut && G.cut.q && G.cut.t > .05) G.cut.t += dt * .25; /* 줄 선 띠는 조금 더 짧게(약 1초) */
  if (G.cut && !G.ci && G.cut.t > .02) for (const m of G.msg) m.t = Math.max(0, m.t - dt); /* 띠가 떠 있는 동안 알림 시간은 멈춤(띠가 끝나면 이어서) */
  if (G.cut || G.ci || G.trans || !ANQ.length) return; ANQ.sort((a, b) => b.p - a.p); const a = ANQ.shift(); G.cut = { s: a.s, c: a.c, t: 0, q: 1 }; }
/* 이름난 이상 장비를 주웠을 때(4-play.js) */
function lootAnn(it) { annPush(`${RAR[it.r].n} 장비 · ${itemName(it)}`, RAR[it.r].c, 'loot', it.r); }
{ const f = funTick; funTick = function (dt) { annTick(dt); return f.apply(this, arguments); }; }
{ const f = msgDraw; msgDraw = function () { if (G && G.cut && !G.ci && G.cut.t > .02) return 0; return f.apply(this, arguments); }; }

/* ---------- 2) 더 좋은 장비 빛줄기 ---------- */
let UPSFX = -9;
function upSfx() { if (!A.ctx || A.muted || G.t - UPSFX < .5) return; UPSFX = G.t; const v = .07; t2(988, .09, 'square', v * .45, null, 0, .1); t2(1319, .16, 'triangle', v, null, .07, .25); t2(1760, .2, 'sine', v * .6, null, .14, .3); }
function upBeam(d, it, sx, sy) { if (it.g || !(it.r >= 1) || d.got) return; const P = G.P;
  if (d.upN == null || G.t > d.upN) { d.up = gearUp(P, it) === 1 ? 1 : 0; d.upN = G.t + .8; } if (!d.up) return;
  if (!d.upS) { d.upS = 1; upSfx(); }
  const h = 128, t = G.t, k = Math.min(1, (d.t || 0) * 3 + .3);
  x.save(); x.lineCap = 'round';
  /* 바닥 고리: 초록 + 금빛 두 겹 */
  x.globalAlpha = .85 * k; x.strokeStyle = '#7dff8a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.stroke();
  x.strokeStyle = '#ffd84a'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(sx, sy, 26 + Math.sin(t * 5) * 2, 13, 0, 0, TAU); x.stroke();
  /* 꼬인 두 줄(초록·금) — 위로 갈수록 흐려짐 */
  for (const [c, ph, lw] of [['rgba(16,40,12,.55)', 0, 6], ['rgba(40,30,6,.55)', Math.PI, 6], ['#62e87a', 0, 3.5], ['#ffd24a', Math.PI, 3.5]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); /* 어두운 밑줄 먼저 → 풀밭 위에서도 보이게 */
    for (let i = 0; i <= 24; i++) { const u = i / 24, yy = sy - 6 - u * h, xx = sx + Math.sin(u * 9 - t * 6 + ph) * (9 - u * 4); if (!i) x.moveTo(xx, yy); else x.lineTo(xx, yy); }
    x.globalAlpha = .9 * k; x.stroke(); }
  /* 위로 오르는 ▲ 셋 */
  for (let i = 0; i < 3; i++) { const u = ((t * .9 + i / 3) % 1), yy = sy - 18 - u * h * .9, a = Math.sin(u * Math.PI); x.globalAlpha = a * k; x.fillStyle = i % 2 ? '#ffe066' : '#8dff9a'; x.strokeStyle = 'rgba(20,50,20,.8)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(sx, yy - 6); x.lineTo(sx + 6, yy + 3); x.lineTo(sx - 6, yy + 3); x.closePath(); x.fill(); x.stroke(); }
  /* 가운데 빛(빛 예산 안에서) */
  const la = lightW(sx, sy - h * .45, 40, .22 * k); if (la > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = la; const g = x.createLinearGradient(0, sy - h, 0, sy); g.addColorStop(0, 'rgba(120,255,140,0)'); g.addColorStop(.6, 'rgba(160,255,120,.8)'); g.addColorStop(1, 'rgba(255,220,90,.9)'); x.fillStyle = g; x.fillRect(sx - 5, sy - h, 10, h); }
  x.restore(); x.globalAlpha = 1; }

/* ---------- 3) 가방 비교 칸 ---------- */
function gearCmpHtml(P, it, key) { if (!it || it.g || canWear(P, it)) return ''; const s = slotFor(P, it), cur = P.eq[s], Q = gearTry(P, it); P = gearBase(P); const z = { mhp: 1, ac: 0, res: 0 };
  const f1 = v => Math.round(v * 10) / 10, oA = gearRate({ ...P, ...z }), oB = gearRate({ ...Q, ...z }), avg = d => (d[0] + d[1]) / 2, pc = (a, b) => b ? Math.round((a / b - 1) * 100) : 0, R = [];
  const row = (n, a, b, dv, u) => { if (!dv) return; R.push(`<div class="r"><span>${n}</span><span class="v">${a === '' ? '' : `${a} → <b>${b}</b>`}</span><span class="${dv > 0 ? 'g' : 'bd'}">${dv > 0 ? '▲ +' : '▼ '}${dv}${u || ''}</span></div>`); };
  row('공격 종합', '', '', pc(oB, oA), '%');
  row('피해', `${P.dmg[0]}~${P.dmg[1]}`, `${Q.dmg[0]}~${Q.dmg[1]}`, pc(avg(Q.dmg), avg(P.dmg)), '%');
  row('공격 속도', '', '', pc(Q.aspd, P.aspd), '%'); row('치명', `${f1(P.crit)}%`, `${f1(Q.crit)}%`, f1(Q.crit - P.crit), '%');
  row('생명력', P.mhp, Q.mhp, Q.mhp - P.mhp); row('방어력', P.ac, Q.ac, Q.ac - P.ac); row('저항', P.res || 0, Q.res || 0, (Q.res || 0) - (P.res || 0)); row('바람', P.mwind, Q.mwind, Q.mwind - P.mwind);
  row('이동 속도', '', '', pc(Q.move, P.move), '%'); row('좋은 물건 찾기', `${f1(P.find || 0)}%`, `${f1(Q.find || 0)}%`, f1((Q.find || 0) - (P.find || 0)), '%');
  /* r33 '숫자가 내려가는데 ▲ Upgrade': 머리 글은 실제로 오르고 내리는 줄 수를 따름 */
  const nU = R.filter(r => r.includes('class="g"')).length, nD = R.filter(r => r.includes('class="bd"')).length, up = gearUp(P, it) === 1;
  const vd = nU && !nD ? '<b class="g">▲ 더 좋아요</b>' : nD && !nU ? '<b class="bd">▼ 지금 것이 나아요</b>' : nU && nD ? `<b class="m">${up ? '▲' : '▼'} 오름 ${nU} · 내림 ${nD} · 옵션을 보세요</b>` : '<b class="m">≈ 비슷해요 · 옵션을 보세요</b>';
  const old = cur ? `<span data-ic="e${s}" data-sz="44"></span>` : `<div class="em">빈 칸</div>`;
  return `<div class="sk-gc"><div class="hd"><div class="ic nw r${it.r}"><span data-ic="${key}" data-sz="64"></span></div><div class="vs">${vd}<small>${esc(itemName(it))}</small><small class="m">지금: ${cur ? esc(itemName(cur)) : `${SLOTN[s]} 비어 있음`}</small></div><div class="ic od${cur ? ' r' + cur.r : ''}">${old}</div></div>`
    + (R.length ? `<div class="rs">${R.join('')}</div>` : '<p class="m" style="margin:4px 2px">바꿔 껴도 능력은 거의 같아요</p>') + (!it.id ? '<p class="m" style="margin:2px">감정 전이라 숨은 옵션은 빼고 비교해요</p>' : '') + '</div>'; }

/* ---------- 4) 칸 그림 또렷하게 + 비교 칸 모양 ---------- */
const LOOTCSS = '.sk-c canvas{width:94%;height:94%;filter:drop-shadow(0 0 1px rgba(255,238,205,.95)) drop-shadow(0 1px 1.5px rgba(0,0,0,.8)) brightness(1.12) saturate(1.1)}'
  + '.sk-c{background:radial-gradient(circle at 50% 42%,#5a4a38 0,#2a2018 62%,#16110c 100%)}.sk-c:not(.r1):not(.r2):not(.r3):not(.r4):has(canvas){background:radial-gradient(circle at 50% 42%,#6a5a46 0,#30261c 64%,#16110c 100%)}'
  + '.sk-c.r1{border:2px solid #5aa0ff;background:radial-gradient(circle at 50% 42%,#3a6aa8 0,#17304e 62%,#0c1626 100%)}'
  + '.sk-c.r2{border:2px solid #ffc81a;background:radial-gradient(circle at 50% 42%,#8a6a1c 0,#3a2c0c 62%,#1a1206 100%)}'
  + '.sk-c.r3{border:2px solid #ff8a3a;background:radial-gradient(circle at 50% 42%,#8a4418 0,#3a1a08 62%,#1a0a04 100%)}'
  + '.sk-c.r4{border:2px solid #4ee070;background:radial-gradient(circle at 50% 42%,#22803e 0,#0e3a1c 62%,#06180c 100%)}'
  + '.sk-c:has(canvas)>b{display:none}.sk-c>b{left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;opacity:.75}'
  + '.sk-gc{border:1.5px solid #8a6a3a;border-radius:8px;background:linear-gradient(rgba(0,0,0,.32),rgba(0,0,0,.2));padding:6px 8px;margin:4px 0 6px;font-size:12px;line-height:1.35}'
  + '.sk-gc .hd{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center}.sk-gc .ic{border-radius:8px;border:2px solid #6a5238;background:radial-gradient(circle at 50% 42%,#6a5a46,#1e1710);display:flex;align-items:center;justify-content:center}'
  + '.sk-gc .ic.nw{width:72px;height:72px}.sk-gc .ic.od{width:50px;height:50px;opacity:.92}.sk-gc .ic canvas{filter:drop-shadow(0 0 1px rgba(255,238,205,.95)) brightness(1.12)}'
  + '.sk-gc .ic.r1{border-color:#5aa0ff}.sk-gc .ic.r2{border-color:#ffc81a}.sk-gc .ic.r3{border-color:#ff8a3a}.sk-gc .ic.r4{border-color:#4ee070}.sk-gc .em{font-size:10.5px;color:#a8906a}'
  + '.sk-gc .vs{display:flex;flex-direction:column;gap:1px;min-width:0}.sk-gc .vs>b{font-size:14px}.sk-gc .vs small{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f0dcb4}.sk-gc .vs small.m{color:#a8906a}'
  + '.sk-gc .rs{display:grid;grid-template-columns:1fr 1fr;gap:1px 10px;margin-top:5px}.sk-gc .r{display:flex;gap:6px;align-items:baseline;border-bottom:1px dashed rgba(200,170,120,.18);padding:1px 0}.sk-gc .r>span:first-child{flex:1;color:#d8c4a0;white-space:nowrap}.sk-gc .r .v{color:#a8906a;font-size:11px;white-space:nowrap}.sk-gc .r .v b{color:#f0dcb4}'
  + '.sk-gc .g{color:#7be08a;font-weight:800;white-space:nowrap}.sk-gc .bd{color:#ff8a7a;font-weight:800;white-space:nowrap}.sk-gc .m{color:#a8906a}'
  + '@media (max-height:560px){.sk-gc{padding:4px 6px;margin:2px 0 4px;font-size:11px}.sk-gc .ic.nw{width:60px;height:60px}.sk-gc .ic.od{width:42px;height:42px}.sk-gc .rs{grid-template-columns:1fr}.sk-gc .vs>b{font-size:13px}}';

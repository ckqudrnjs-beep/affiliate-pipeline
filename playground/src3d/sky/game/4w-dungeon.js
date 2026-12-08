// 어둠 굴(12/6 BK '던전 포인트를 중간중간… 적정 레벨… 무섭고 어둡게'): 장마다 입구 하나, 3층.
// 바람탑 틀(떠도는 섬 8장 + 물결)을 빌려 쓰고, 안은 어둡게 그린다. 바깥 하늘은 그대로 낮.
const DG_FL = 3, DG_CD = 480;
const dgOn = () => !!(G && G.Wd && G.Wd.ch === 8 && G.P.roam && G.P.roam.dg);
// 권장 레벨: 이 장 들판 무리 가운데 가장 센 레벨 + 1
function dgLv(o) { let mx = 0; for (const pk of G.packs || []) if (!pk.boss && !pk.tw && pk.lv && pk.isl === o.isl) mx = Math.max(mx, pk.lv[1]); if (!mx) for (const pk of G.packs || []) if (!pk.boss && !pk.tw && pk.lv) mx = Math.max(mx, pk.lv[0]); return Math.max(2, mx + 1); }
function dgLeft(P, ch) { const t = ((P.flags.dg || {})[ch] || 0) + DG_CD * 1000 - Date.now(); return t > 0 ? Math.ceil(t / 60000) : 0; }
function dgGo(f, lv, from, cu, dd, wk) { const P = G.P, S = wk ? wkSpec(wk) : null, src = S ? S.src : from >= 4 && from <= 7 ? from : 4 + (from + 1) % 4; /* wk: 이번 주 굴(4zo-wkdg.js) = 모두 같은 땅·저주·지형 */
  P.roam = { src, seed: S ? (S.seed + f * 7919) % 1e9 : (Math.random() * 1e9) | 0, lv, boss: 1, from, tw: f, dg: lv, cu: cu || [], dd: dd || 1 }; if (S) P.roam.wk = S.wk; roamSetup(P.roam); goChapter(8); }
// 굴 저주(12/6 2차 평가 '반복할 이유'): 들어가기 전에 0~5개. 저주 하나마다 좋은 물건 찾기 +40%, 아이템 레벨 +1. 셋 이상 고르면 전해진 장비 하나 더.
const DG_CU = { boom: ['터지는 적', '쓰러진 적이 0.7초 뒤 터져요'], elite: ['정예 떼', '무리마다 정예가 거의 꼭 나와요'], fury: ['성난 굴', '적 피해 +25%, 빠르기 +20%'], swift: ['날랜 적', '적이 35% 더 빨리 움직여요'], many: ['떼거리', '물결마다 적이 3마리 더 나와요'] };
// 굴 깊이(12/6 3차 평가 '반복'): 3층을 다 깨면 한 단계 더 깊이 들어갈 수 있어요(최대 10). 한 단계마다 적 레벨 +2, 생명력 +15%, 좋은 물건 찾기 +30%.
// 깊이 3부터 「깊은 굴 새김돌」(굴에서만 나와요), 깊이 5부터 전해진 장비 30%, 깊이 10은 꼭 하나.
const DG_DMAX = 10; let DGDEP = 0;
const dgDeep = P => Math.min(DG_DMAX, ((P.flags && P.flags.dgD) || 0) + 1);
let DGO = null, DGSEL = {};
function dgHtml() { const o = DGO; if (!o) return ''; const n = Object.keys(DGSEL).filter(k => DGSEL[k]).length;
  const P = G.P, mx = dgDeep(P); DGDEP = Math.max(1, Math.min(mx, DGDEP || mx)); const dd = DGDEP;
  let h = `<div class="sk-bx" style="max-width:520px"><button class="sk-x" data-a="x">✕</button><h3>어둠 굴 <small style="font-size:12px;color:#8a7458">권장 Lv ${o.lv + (dd - 1) * 2} · 3층</small></h3>`
    + `<div class="sk-row"><div class="f"><b>깊이 ${dd}</b> / 열린 깊이 ${mx}<br><small>${dd >= 3 ? '깊은 굴 새김돌이 나와요' : '깊이 3부터 깊은 굴 새김돌이 나와요'}${dd >= 5 ? ' · 전해진 장비 ' + (dd >= DG_DMAX ? '꼭 하나' : '30%') : ''}</small></div><button class="sk-b" data-a="dgd" data-k="-1">얕게</button><button class="sk-b" data-a="dgd" data-k="1">깊게</button></div>`
    + `<p class="m" style="font-size:12px;margin:2px 0">저주 하나마다 좋은 물건 찾기 +40%, 아이템 레벨 +1. 셋 이상이면 전해진 장비 하나 더.</p>`;
  h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:4px 0">'; for (const k in DG_CU) h += `<button class="sk-b${DGSEL[k] ? ' p' : ''}" data-a="dgc" data-k="${k}" style="text-align:left;line-height:1.25;padding:5px 8px">${DGSEL[k] ? '☑' : '☐'} ${DG_CU[k][0]}<br><small style="font-weight:500;opacity:.8">${DG_CU[k][1]}</small></button>`; h += '</div>';
  return h + `<div class="sk-acts"><button class="sk-b g" data-a="dgin">들어가기 (저주 ${n}개)</button></div>${wkRow()}</div>`; }
function dgEnter(o) { const P = G.P, ch = G.Wd.ch; if (dgLeft(P, ch)) return; o.h = 0; sfx('lvl'); const cu = Object.keys(DGSEL).filter(k => DGSEL[k]), dd = Math.max(1, Math.min(dgDeep(P), DGDEP || 1)); DGO = null; dgGo(1, o.lv + (dd - 1) * 2, ch, cu, dd); }
// 입구 위에 서 있으면 1.2초 뒤 들어간다(지나가다 잘못 들어가지 않게)
function dgTick(o, d, dt) { const P = G.P; if (o.off) { if (d > 1.3) o.off = 0; return; } if (d > .9) { o.h = 0; if (d < 6 && !o.told) { o.told = 1; say(`근처에 어둠 굴이 있어요 · 권장 Lv ${o.lv} · 입구에 잠깐 서 있으면 들어가요`, '#c9a8ff', 1); } return; }
  const left = dgLeft(P, G.Wd.ch); if (left) { if (!o.cdTold || G.t - o.cdTold > 6) { o.cdTold = G.t; say(`어둠 굴이 아직 닫혀 있어요 · ${left}분 뒤`, '#c9a8ff', 1); } return; }
  o.h = (o.h || 0) + dt; if (o.h >= 1.2 && !PANEL) { o.h = 0; DGO = o; o.off = 1; openPanel('dg'); } }
function dgDraw(o, sx, sy, t) { const left = dgLeft(G.P, G.Wd.ch);
  if (!left && Math.random() < .25) G.parts.push({ k: 'spark', x: o.x + rnd(-.5, .5), y: o.y + rnd(-.3, .3), z: rnd(2, 20), vx: 0, vy: 0, vz: rnd(20, 60), t: 0, life: rnd(.8, 1.4), c: pick(['#8a4ac8', '#c9a8ff', '#3a1a5a']), s: rnd(2, 4) });
  x.save(); x.translate(sx, sy); x.scale(1.5, 1.5); x.translate(-sx, -sy); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(sx, sy + 2, 30, 13, 0, 0, TAU); x.fill();
  x.fillStyle = '#5a5060'; x.strokeStyle = '#2a2230'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 28, sy); x.quadraticCurveTo(sx - 30, sy - 44, sx, sy - 50); x.quadraticCurveTo(sx + 30, sy - 44, sx + 28, sy); x.closePath(); x.fill(); x.stroke();
  const g = x.createRadialGradient(sx, sy - 14, 2, sx, sy - 14, 22); g.addColorStop(0, '#000'); g.addColorStop(.7, '#120a1c'); g.addColorStop(1, left ? '#2a2230' : '#3a1a5a'); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx - 18, sy - 1); x.quadraticCurveTo(sx - 19, sy - 34, sx, sy - 38); x.quadraticCurveTo(sx + 19, sy - 34, sx + 18, sy - 1); x.closePath(); x.fill();
  if (!left) { const p = .5 + Math.sin(t * 2.4) * .5; x.fillStyle = `rgba(255,60,60,${.55 + p * .4})`; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * 5, sy - 20, 2.2, 1.3, 0, 0, TAU); x.fill(); }
    if (o.h) { x.strokeStyle = '#c9a8ff'; x.lineWidth = 3; x.beginPath(); x.arc(sx, sy - 22, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, o.h / 1.2)); x.stroke(); } }
  x.font = '800 11px system-ui'; x.textAlign = 'center'; const s = left ? `어둠 굴 · ${left}분 뒤` : `어둠 굴 · 권장 Lv ${o.lv}`, w = x.measureText(s).width + 12;
  const q = lblPut(sx, sy - 53, w / 2, 17); /* r25a: 화면 안·위 알림 상자·다른 이름표(사당 등)와 안 겹치게 */ if (q) r28LateAdd(() => { const X = q[0], Y = q[1] + 53; x.font = '800 11px system-ui'; x.textAlign = 'center'; x.fillStyle = 'rgba(20,10,30,.82)'; x.fillRect(X - w / 2, Y - 70, w, 17); x.fillStyle = left ? '#a89cb0' : G.P.lv + 2 < o.lv ? '#ff8a8a' : '#e0c8ff'; x.fillText(s, X, Y - 58); }); /* r28 '어둠 굴 · 권장…'이 굴 그림·적에 덮여 잘림: 칸은 지금 잡고(lblPut) 그리기는 적·주인공·효과 다음에 */ x.restore(); }
// 굴 안 물결: 층마다 세지고, 3층 마지막엔 둥지지기 + 정예
function dgWave(f, w, last, M) { const R = G.P.roam, L = R.dg + f - 1, n = Math.min(12, 3 + f + (w - 1) + ((G.P.roam.cu || []).includes('many') ? 3 : 0)), kinds = pick([[M.a, M.b], [M.c, M.a], [M.d, M.b], [M.a, M.d]]);
  const cu = R.cu || [], pk = { lv: [L, L + 1], kinds, n, elite: last || Math.random() < (cu.includes('elite') ? .9 : .35) ? ri(1, ELITE.length) : 0 }; if (last && f === DG_FL) pk.lead = M.k; return pk; }
function dgScale(m, f) { const R = G.P.roam, dd = R.dd || 1, k = (1.15 + (f - 1) * .15) * (R.wk ? wkHp(dd) : 1 + (dd - 1) * .15), kd = R.wk ? wkDm(dd) : 1, cu = R.cu || []; m.hp = m.mhp = Math.round(m.mhp * k); m.dmg = m.dmg.map(v => v * (1.05 + (f - 1) * .08) * kd * (cu.includes('fury') ? 1.25 : 1)); if (cu.includes('fury')) m.spd *= 1.2; if (cu.includes('swift')) m.spd *= 1.35; if (cu.includes('boom')) m.tr = 'boom'; if (R.wk) wkMob(m); /* 이번 주 규칙 */ }
function dgPrize(lv, P, fb) { for (let i = 0; i < 30; i++) { const it = rollDrop(lv, P.find + 300 + (fb || 0), P.cls); if (it && (it.u || it.set || it.r >= 2)) return it; } return rollDrop(lv, P.find + 300, P.cls); }
function dgClear(f, put) { const P = G.P, R = P.roam, nc = (R.cu || []).length, dd = R.dd || 1, lv = Math.min(99, R.dg + f + dT().ilv + nc), fb = nc * 40 + (dd - 1) * 30;
  put({ gold: Math.round((30 + R.dg * 8) * f * dT().gold) }); put(rollDrop(lv, P.find + 100 + fb, P.cls));
  if (f < DG_FL) { say(`어둠 굴 ${f}층을 지났어요. 보랏빛 기둥에 들어가면 ${f + 1}층`, '#c9a8ff'); return; }
  if (R.wk) { wkClear(R, dd, lv, fb, nc, put); return; }
  dgLoot(dd, nc, lv, fb, put); if (dd >= ((P.flags.dgD || 0) + 1)) { P.flags.dgD = Math.min(DG_DMAX, dd); if (dd < DG_DMAX) say(`어둠 굴 깊이 ${dd + 1}이 열렸어요`, '#c9a8ff'); } DGDEP = 0; const D = P.flags.dg = Object.assign({}, P.flags.dg); D[R.from] = Date.now(); P.flags.dgN = (P.flags.dgN || 0) + 1;
  say('어둠 굴을 다 깼어요! 이름난 장비 이상 2개와 새김돌이 떨어졌어요. 보랏빛 기둥으로 나가요', '#ffd166'); }
/* 굴지기 보상(보통 굴·이번 주 굴 첫 클리어가 같이 씀) */
function dgLoot(dd, nc, lv, fb, put) { const P = G.P;
  { const a = dgPrize(lv + 1, P, fb), b = dgPrize(lv + 1, P, fb); if (dd >= 4) { pwAddDeep(a); say('깊은 굴의 선물: 끝 콘텐츠에서만 나오는 힘 옵션!', '#c9a8ff'); } if (dd >= 7) pwAddDeep(b); put(a); put(b); } /* 12/7 r9 끝 콘텐츠 사다리 */ if (nc >= 3 || dd >= DG_DMAX || dd >= 5 && Math.random() < .3) { let u = null; for (let i = 0; i < 400 && !u; i++) { const d = rollDrop(lv + 1, P.find + 2000, P.cls); if (d && d.u) u = d; } if (u) put(u); } for (let i = 0; i < 2; i++) { let r = Math.random() * 100, k = 'fire'; for (const q in RUNE_W) { r -= RUNE_W[q]; if (r < 0) { k = q; break; } } put(goods('rn_' + k)); }
  if (Math.random() < .15) put(goods('rn_storm')); // 굴지기만 주는 기회: 폭풍 새김돌 15%
  grailDrop(dd, lv + 1, put); if (dd >= 3) for (let i = 0; i < (dd >= 6 ? 2 : 1); i++) put(goods('rn_deep'));
  if (Math.random() < .5) put(goods('bhone')); }
// 기둥에 들어갈 때 바닥에 남은 보상을 챙겨 준다(놓치고 나가지 않게)
function dgGrab() { for (const d of G.drops.slice()) if (!d.got) pickUp(d); G.drops = G.drops.filter(d => !d.got); }
function dgOut() { const P = G.P, from = P.roam.from || 1; P.roam.tw = 0; P.roam.dg = 0; goChapter(from); }
// 어둠: 화면 전체를 어둡게, 주인공 둘레만 등불처럼 밝게(살짝 깜박임)
function dgDark(cw, ch, V) { if (!dgOn()) return; const P = G.P, [hx, hy] = iso(P.x, P.y), sx = V.ox + hx * V.Z, sy = V.oy + (hy - 20) * V.Z, fl = 1 + Math.sin(G.t * 9) * .015, r = Math.hypot(cw, ch) * .62 * fl;
  // 12/6 BK '너무 어두워, 분위기만 어둡게': 화면은 잘 보이게, 색은 차갑고 바랜 돌빛 + 가장자리만 어둡게
  // 12/7 r17 '보랏빛 칠한 섬': 굴마다 제 빛깔 — 보통 굴은 화롯불 같은 따뜻한 빛, 이번 주 굴은 수정 같은 차가운 청록 빛(4zq-place.js 바닥·화로·수정과 짝)
  const wk = !!G.P.roam.wk, VG = wk ? ['6,16,24', '4,10,18'] : ['26,14,6', '14,7,3'];
  x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .32; x.fillStyle = '#808080'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 1; x.fillStyle = wk ? '#93a6b2' : '#b49c84'; /* r21 '밝은 회색 섬': 더 어둡게(빛 웅덩이는 4zt-calm.js가 어둠 위에) */ x.fillRect(0, 0, cw, ch); x.restore();
  x.save(); for (let i = 0; i < 26; i++) { const s = (i * 97.3) % 1, ux = ((s * cw + G.t * (8 + i % 5 * 3)) % (cw + 40)) - 20, uy = ((((i * 53.7 % 1) * ch + Math.sin(G.t * .7 + i) * 14 - G.t * (wk ? 4 : 10) * (1 + i % 3)) % ch) + ch) % ch; x.globalAlpha = .18 + .14 * Math.sin(G.t * 2 + i); x.fillStyle = wk ? (i % 4 ? '#bff4ee' : '#7fe8ff') : (i % 4 ? '#ffc890' : '#ff8a4a'); x.beginPath(); x.arc(ux, uy, i % 4 ? 1.4 : 1.1, 0, TAU); x.fill(); } x.restore(); /* 떠오르는 불티 / 수정 가루 */
  const g = x.createRadialGradient(sx, sy, r * .26, sx, sy, r); g.addColorStop(0, `rgba(${VG[0]},0)`); g.addColorStop(.5, `rgba(${VG[0]},.34)`); g.addColorStop(1, `rgba(${VG[1]},.8)`); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
// 굴 소리(12/6 2차 평가 '분위기'): 낮게 웅웅거리는 소리 + 가끔 멀리서 울리는 소리. 굴을 나가면 꺼져요.
let DGA = null;
function dgAudio(dt) { const on = dgOn() && A.ctx && !A.muted;
  if (on && !DGA) { const c = A.ctx, g = c.createGain(), lp = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 320;
    const os = [55, 82.4, 110.6].map((f, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = i * 7 - 7; const og = c.createGain(); og.gain.value = i === 2 ? .12 : .3; o.connect(og); og.connect(lp); o.start(); return o; });
    lfo.frequency.value = .13; lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); lp.connect(g); g.connect(A.mus || A.master); g.gain.setTargetAtTime(.05, c.currentTime, 1.2); DGA = { g, os, lfo, t: 4 }; }
  else if (!on && DGA) { const c = A.ctx, D = DGA; DGA = null; if (c) { D.g.gain.setTargetAtTime(0, c.currentTime, .4); setTimeout(() => { for (const o of D.os) o.stop(); D.lfo.stop(); D.g.disconnect(); }, 2000); } }
  if (DGA && (DGA.t -= dt) <= 0) { DGA.t = rnd(6, 13); const f = pick([92, 110, 123, 146]); t2(f, 2.2, 'sine', .05, f * .94, 0, .7); if (Math.random() < .5) n2(.9, .03, 200, 80, 1, .3, .6); } }
// 굴 바닥: 쓰러진 적 자리에 검붉은 자국이 20초 남아요
function dgStain(m) { if (!dgOn()) return; (G.dgSt || (G.dgSt = [])).push({ x: m.x, y: m.y, t: G.t, r: rnd(.5, .8), a: Math.random() * TAU }); if (G.dgSt.length > 40) G.dgSt.shift(); }
function dgGround() { if (!dgOn() || !G.dgSt) return; x.save(); for (const s of G.dgSt) { const age = G.t - s.t; if (age > 20) continue; const [sx, sy] = iso(s.x, s.y); x.globalAlpha = .4 * Math.min(1, (20 - age) / 4); x.fillStyle = '#3a1020';
  x.beginPath(); x.ellipse(sx, sy, s.r * 40, s.r * 18, 0, 0, TAU); x.fill(); x.fillStyle = '#5a1a2a'; x.beginPath(); x.ellipse(sx + Math.cos(s.a) * 10, sy + Math.sin(s.a) * 4, s.r * 14, s.r * 6, 0, 0, TAU); x.fill(); } x.restore(); }

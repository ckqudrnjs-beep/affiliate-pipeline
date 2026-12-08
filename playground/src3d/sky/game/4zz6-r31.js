/* ---------- r31 (PC 블라인드 재채점 r31: 38/60 · 38.5/60) ----------
   1) 붐비는 싸움에서 회색 돌 정령(뿌리·번개·돌·바람 덩이 = stoneguard 바탕 그림)과 보풀이(부푼 공)가 바닥과 섞임
      → 그 두 무리만 장마다 다른 속성 빛깔을 조금 더 입히고(MOBPAL), 그림 사본에 '짙은 바깥 테 + 위쪽 속성 빛 테'를 한 번 구워 둠
        (그릴 때 drawImage 추가 없음 — 몸 칠 사본 mobPaint에 같이). 발밑에 작고 짙은 그림자 하나 더(땅에 닿은 자리).
        주인공 테(굵은 직업 색)보다 얇고 옅게(주인공이 가장 또렷), 번쩍이지 않게.
      무리 속(가까운 적 6마리↑) 이름판: 역할 이름판(부름꾼·무당·방패병)은 가까운 둘만, 10마리↑면 정예 이름·역할 이름판 하나씩만.
   2) 창(가방·기술·지도·엽서…)이 열려 있으면 오른쪽 위 할 일 줄(하루 의뢰·오늘의 섬)을 안 그림 — 창 가장자리에 잘려 'd: Raincloud Hollow'처럼 보였음.
   3) 전리품 이름 카드: 첫 줄 '[전해진] 이름', 둘째 줄 '성질 · 성질 · ▲ 생명력 +105'처럼 한 줄에 같은 나눔표(·)로 — 영어 '▲ Toss lifts foes · Life +105 Domino toss'.
   4) 기술 카드 '속성': 피해가 없는 기술(구름 방패·굳건히·부르짖음·종 덮개)은 '없음(보조 기술)' — 구름 갈래 기술에 'Element: Wind'로 보였음(영어는 'Damage:'로).
   새 그림·크레딧 없음. 휴대폰·PC, 한국어·영어, 다섯 직업 같은 규칙. ---------- */
const R31 = { off: 0, cur: null };
/* [몸 빛깔, 세기, 밝게, 가로, 세로, 장식] — 바닥 빛깔과 반대 쪽으로: 4장 초록 숲 → 따뜻한 나무껍질, 5장 물빛 바닥 → 짙은 보라 번개, 6장 황토 → 차가운 청회, 7장 초록 → 얼음 하늘빛 */
Object.assign(MOBPAL, {
  rootling: ['#c27a3c', .55, .08, 1, 1, ''], stormling: ['#8a6cff', .62, .1, 1, 1, ''], stoneguard: ['#8a9ccc', .42, .1, 1, 1, ''], galeling: ['#6cc8ff', .58, .12, 1, 1, '']
});
/* 테 빛깔: [위쪽 빛 테, 짙은 바깥 테] — 장 속성(4장 잎·5장 번개·6장 돌(차가운 빛)·7장 바람) */
const R31FAM = {
  rootling: ['#d8ff9a', '#1c1208'], stormling: ['#ffe878', '#140c2a'], stoneguard: ['#cfe6ff', '#161a2a'], galeling: ['#e4fbff', '#0c1c2c'],
  fluff: ['#fff2a0', '#2a1c08'], mudfluff: ['#e8ffb0', '#16200a'], rustfluff: ['#ffd0a0', '#2a1206'], saltfluff: ['#e0ffff', '#06222a'],
  mossfluff: ['#dcffb0', '#10200a'], stormfluff: ['#fff08a', '#140c2a'], dustfluff: ['#ffe2b8', '#2a1608'], galefluff: ['#eaffff', '#0a1c2a']
};
/* 그림 칸 안 바깥 테 굵기(그림 px) — 적은 보통 0.5배 × 화면 배율로 그려져 화면 1.2~1.8px */
const R31_RW = 2.6;
function r31Halo(cv, spr) { const F = R31FAM[spr]; if (!F) return cv; try {
    const w = cv.width, h = cv.height, mk = col => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return c; };
    const dk = mk(F[1]), lt = mk(F[0]), o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'), r = R31_RW;
    g.globalAlpha = .78; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(dk, Math.cos(a) * r, Math.sin(a) * r); } /* 짙은 바깥 테 */
    g.globalAlpha = .62; g.drawImage(lt, 0, -r * 1.05); g.globalAlpha = .4; g.drawImage(lt, r * .7, -r * .75); g.drawImage(lt, -r * .7, -r * .75); /* 위쪽 속성 빛 테(몸 뒤라 가장자리만 보임) */
    g.globalAlpha = 1; g.drawImage(cv, 0, 0); return o; } catch (e) { return cv; } }
{ const f = mobPaint; mobPaint = function (im, D, C, lk0) { const key = D.spr + '|' + (D.tint || ''), had = !!C[key], r = f.apply(this, arguments);
    if (had || R31.off || C !== MPAL || D.boss || D.mini || !R31FAM[D.spr] || r === im) return r; return C[key] = r31Halo(r, D.spr); }; }
/* 땅에 닿은 자리: 그 두 무리만 발밑 가운데 작고 짙은 그림자 하나 더 */
{ const f = drawMob; drawMob = function (m) { R31.cur = m; try { return f.apply(this, arguments); } finally { R31.cur = null; } }; }
{ const f = mobShadow; mobShadow = function (sx, sy, r) { const q = f.apply(this, arguments); const m = R31.cur; if (!R31.off && m && !m.elite && !m.dead && R31FAM[m.D.spr] && !m.D.boss && !m.D.mini) { x.fillStyle = 'rgba(10,8,18,.38)'; x.beginPath(); x.ellipse(sx, sy, r * .66, r * .3, 0, 0, TAU); x.fill(); } return q; }; }
/* 무리 속 이름판 줄이기 */
{ const f = ZU.role; ZU.role = function () { const n = R25.crowd; if (R31.off || n < 6) return f.apply(this, arguments);
    const cap = n >= 10 ? 1 : 2, P = G.P, L = G.mobs.filter(m => m.role && !m.dead).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y)), keep = new Set(L.slice(0, cap)), all = G.mobs;
    G.mobs = all.filter(m => !m.role || keep.has(m)); try { return f.apply(this, arguments); } finally { G.mobs = all; } }; }
{ const f = r25NpFlush; r25NpFlush = function () { if (!R31.off && R25.crowd >= 10 && R25.np.length > 1) { R25.np.sort((p, q) => p.dd - q.dd); R25.np.length = 1; } return f.apply(this, arguments); }; }
/* ---- 2) 창이 열리면 할 일 줄 안 그림 ---- */
{ const f = questTracker; questTracker = function () { if (PANEL) return; return f.apply(this, arguments); }; }
/* ---- 3) 전리품 이름 카드 둘째 줄 ---- */
function r31Card(d) { if (d.r31c || !d.cardS) return false; d.r31c = 1; const U = (d.cardU || '').replace(/^▲\s*/, ''), A = d.cardA || ''; if (!U && !A) return false;
  const tr = [], up = [], st = [], seen = new Set(), add = (s, upg) => { s = s.trim(); if (!s) return; const t = s.startsWith(TQM) || s.startsWith('\u2601'); const k = t ? s.replace(/^(\u2601\uFE0F?|◇)\s*/, '') : s; if (!k || seen.has(k)) return; seen.add(k); (t ? tr : upg ? up : st).push(k); };
  for (const s of U.split(' · ')) add(s, 1); for (const s of A.split(' · ')) add(s, 0);
  const parts = []; if (tr.length) parts.push(TQM + ' ' + tr.join(' · ')); if (up.length) parts.push('▲ ' + up.join(' · ')); for (const s of st) parts.push(s);
  d.cardU = ''; d.cardA = parts.join(' · '); return true; }
{ const f = lootCardLay; lootCardLay = function () { let C = f.apply(this, arguments); if (R31.off) return C; let ch = false; for (const c of C) if (r31Card(c.d)) ch = true; if (ch) { LCLAY.n = -1; C = f.apply(this, arguments); } return C; }; }
/* ---- 4) 피해 없는 기술의 속성 ---- */
{ const f = elTag; elTag = function (P, s) { if (!R31.off && s && s.m === 0 && !(s.ml > 0)) { const t = '없음(보조 기술)'; return `<b style="color:#c8b8a0">${t}</b>`; } return f.apply(this, arguments); }; }
/* ---- 5) 사진 모드: 보스 등장 카드(이름·한 줄 설명이 화면 가운데를 덮음)는 안 띄움 — 싸움 장면을 가렸음. 보통 놀이는 그대로 ---- */
{ const f = cutIn; cutIn = function (o) { if (typeof SHOT !== 'undefined' && SHOT && o && o.who === 'bi') return; return f.apply(this, arguments); }; }

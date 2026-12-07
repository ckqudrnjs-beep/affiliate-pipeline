/* r24 '날아오른 적이 주인공 위에 그려져 주인공을 가림': 큰 날리기 장면(m.mo)의 적은 주인공 위에 그리지만(r19), 주인공 몸 칸과 겹치는 동안만은 주인공 밑에 그린다(5-draw.js draw).
   적 그림 칸(발 기준 가운데 좁은 칸)을 heroCover로 재서 주인공 몸을 6% 넘게 덮으면 '겹침' */
function tossOnHero(m, hx, hy) { const c = MC[m.D.spr]; if (!c || window.__tvOff) return false; /* __tvOff: 시험에서 전/후 비교 */ const [sx, sy0] = iso(m.x, m.y), sy = sy0 + tossY(m) + (m.hangY || 0), sc = .5 * tossSc(m) * (m.elite ? 1.22 : 1), w = c[0] * sc * .36, h = c[3] * sc * .85;
  return heroCover(hx, hy, sx - w, sy - h - 18, sx + w, sy) > .06; }
/* r24 스토어 05 '거리표(94m)·큰 거리 숫자가 뒤에 그려진 날아가는 적에 가려 잘림': 거리 글씨는 날아가는 적을 다 그린 뒤 한꺼번에(5-draw.js draw에서 tvFlush) */
const TVQ = [];
function tvFlush() { const R = []; for (const e of TVQ) { const a = e[2]; if (!a || a[0] === TOSS.cam || !a[0].tossD) continue; const Z = a[4] || 1, w = 26 / Z, h = 19 / Z; let ty = a[2] - 44 * a[3]; /* 작은 거리표끼리 겹치면 위로 비켜 쌓기 */
    for (let k = 0; k < 6 && R.some(r => Math.abs(r[0] - a[1]) < w + r[2] && Math.abs(r[1] - ty) < h); k++) ty -= h; a[2] = ty + 44 * a[3]; R.push([a[1], ty, w]); }
  TVQ.sort((p, q) => (p[2] ? 1 : 0) - (q[2] ? 1 : 0)); /* r26: 큰 숫자를 먼저 그려 칸을 적고(TVB) 작은 거리표가 피함 */
  for (const [T, f] of TVQ.splice(0)) { x.save(); x.setTransform(T); try { f(); } finally { x.restore(); } } x.globalAlpha = 1; }
{ for (const k of ['tossTag', 'tossNumBig']) { const f = k === 'tossTag' ? tossTag : tossNumBig, g = function () { const a = arguments, t = this; if (TVQ.length < 64) TVQ.push([x.getTransform(), () => f.apply(t, a), k === 'tossTag' ? a : null]); };
    if (k === 'tossTag') tossTag = g; else tossNumBig = g; } }

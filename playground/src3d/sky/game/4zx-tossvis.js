/* r24 '날아오른 적이 주인공 위에 그려져 주인공을 가림': 큰 날리기 장면(m.mo)의 적은 주인공 위에 그리지만(r19), 주인공 몸 칸과 겹치는 동안만은 주인공 밑에 그린다(5-draw.js draw).
   적 그림 칸(발 기준 가운데 좁은 칸)을 heroCover로 재서 주인공 몸을 6% 넘게 덮으면 '겹침' */
function tossOnHero(m, hx, hy) { const c = MC[m.D.spr]; if (!c || window.__tvOff) return false; /* __tvOff: 시험에서 전/후 비교 */ const [sx, sy0] = iso(m.x, m.y), sy = sy0 + tossY(m) + (m.hangY || 0), sc = .5 * tossSc(m) * (m.elite ? 1.22 : 1), w = c[0] * sc * .36, h = c[3] * sc * .85;
  return heroCover(hx, hy, sx - w, sy - h - 18, sx + w, sy) > .06; }

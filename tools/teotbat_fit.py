# 할머니 텃밭 — 글과 그림 맞춤(12/25 맞춤 5). 화가 사본(playground/shelf/teotbat/js/teotbat-fa-*.js)을 손으로 고친 자리를 치환 쌍으로 적어 둔 곳.
# teotbat_art_sync.py 가 맨 끝(fast 뒤)에 fit(파일 이름, 글)로 다시 입힌다. 그래서 도구를 다시 돌려도 이 고침은 남는다.
# 이미 들어가 있으면 지나가고, 붙일 자리 글이 바뀌어 못 찾으면 '맞춤 못 찾음'을 찍고 그 쌍만 건너뛴다.
SACK = "for (const [x, y, c] of [[24, 56, 'straw'], [70, 44, 'white'], [118, 54, 'straw'], [48, 26, 'white'], [96, 20, 'straw']]) { s.part(rr(x, y, 48, 60, 14), P[c], { r: 5, k: 1.5, base: .52 }); s.part(ell(x + 24, y + 1, 11, 5), P[c], { r: 1, base: .7 }); s.part(cap(x + 14, y + 7, x + 34, y + 7, 1.6, 1.6), P.red, { r: 1 }); }"
HUG = "Z.who(two('halmoni', { k: K, legs: 'stand', turn: -1, arms: [[-22, 8, -31, 9], [2, 14, -27, 3]], mood: 'tear', lean: -8, tilt: -.1 }), hx, gy, .7); Z.who(two('me', { k: K, legs: 'stand', turn: 1, arms: [[-19, 12, -12, 20], [21, 7, 30, 7]], mood: 'tear', lean: 9, tilt: .1 }), me, gy + 6, 1.1);"
WALL = "dot(x, j, j < y + 2 ? O.roof[tod === 'snow' ? 2 : 1] : ((x + ((j - y) / 4 | 0) * 3) % 8 === 0 || (j - y) % 4 === 1) ? O.roof[0] : O.roof[1]); if (tod === 'snow') dot(x, y - 2 - (vn(x / 6, 1, 2) * 2 | 0), '#ffffff', 1, 3);"
PLACE = [
 # 1 버스: 1일(눈)도 24일과 같은 차(coach)·같은 사람 크기로. 눈은 바닥과 산에만
 ("SC.bus = (kind, o = {}) => o.snow ? bus0(kind, o) : stage(kind, o, Z => { const { W, H, ph, bg } = Z, hz = ph ? 330 : 130, ry = ph ? 520 : 238, rd = ph ? 110 : 74; withSnow(0, () => { const R = ridges(W, hz + 10, 1, 4, 'day');",
  "SC.bus = (kind, o = {}) => stage(kind, o, Z => { const { W, H, ph, bg } = Z, sn = o.snow ? 1 : 0, hz = ph ? 330 : 130, ry = ph ? 520 : 238, rd = ph ? 110 : 74; /* 1일(눈)과 24일이 같은 차, 같은 사람 크기 */ withSnow(sn, () => { const R = ridges(W, hz + 10, sn ? 0 : 1, 4, 'day');"),
 ("const n = vn(x / 34, (y - hz) / 10, 4); if (y < ry - 18 && y > hz + 8) {",
  "const n = vn(x / 34, (y - hz) / 10, 4); if (sn) return P.snow.c[n > .6 ? 4 : n > .3 ? 3 : 2]; if (y < ry - 18 && y > hz + 8) {"),
 (HUG, "if (sn) Z.who(two('me', { k: K, legs: 'stand', turn: 1, arms: 'down', mood: 'smile' }), me + 30, gy + 6, 1.1); else { " + HUG + " }"),
 ("F.smoke(g, bx + (ph ? 0 : 150), by - 14, t, .9, 5); F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, ((hx + me) / 2 | 0) - 4, gy - 104, (t % 3) / 2); }",
  "F.smoke(g, bx + (ph ? 0 : 150), by - 14, t, .9, 5); if (sn) return; F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, ((hx + me) / 2 | 0) - 4, gy - 104, (t % 3) / 2); }"),
 # 3 12일 밤 트럭: 자루 대신 접은 천막 둘(줄무늬 천 묶음)과 장대
 ("Big.truck = () => { const s = new Px(300, 176), B = P.sky; " + SACK,
  "Big.truck = (tent) => { const s = new Px(300, 176), B = P.sky; if (tent) { /* 접은 천막 둘: 줄무늬 천 묶음, 묶은 끈, 장대 */ for (const [x, y, w, h, c] of [[12, 58, 164, 40, 'red'], [26, 30, 136, 32, 'must']]) { const f = rr(x, y, w, h, 10); s.part(f, P.white, { r: 4, k: 1.5, base: .62 }); s.part((X, Y) => f(X, Y) && (X - x) % 16 < 8, P[c], { r: 2, base: .56, line: false }); for (const u of [.22, .76]) s.part(rect(Math.round(x + w * u), y, 3, h), P.straw, { r: 1, base: .7 }); } for (const [y, d] of [[22, 0], [27, 5]]) { s.part(cap(3 + d, y + 3, 176 - d, y, 2.2, 2.2), P.wood, { r: 1, base: .62 }); s.part(ell(4 + d, y + 3, 2.6, 2.6), P.iron, { r: 1 }); } } else " + SACK),
 ("if (truck) { const tr = memo('tr5', () => F.Big.truck()); Z.put(tr,",
  "if (truck) { const tent = +o.day === 12, tr = memo(tent ? 'tr5t' : 'tr5', () => F.Big.truck(tent)); Z.put(tr,"),
 # 4 창밖: 눈 덮인 날(9일 전)은 마당·이웃 지붕·담·가지에 눈. 날이 갈수록 녹는다(계절표 snow)
 ("const O = OUT[tod], s = new Px(w, h), hz = Math.round(h * .66),",
  "const O = OUT[tod], sn = tod === 'snow' || tod === 'rain' ? 0 : seaOf({ day }, 12).snow || 0, SW = { morning: ['#d3daee', '#fbf3ee'], day: ['#cddcee', '#f3f8fb'], dusk: ['#a57a9e', '#e2aaa2'], night: ['#2a3768', '#46588e'] }[tod] || ['#cddcee', '#f3f8fb'], s = new Px(w, h), hz = Math.round(h * .66),"),
 ("hill(hz - h * .06, h * .26, w * .26, 3, O.far); hill(hz + 2, h * .16, w * .17, 8, O.mid);",
  "hill(hz - h * .06, h * .26, w * .26, 3, O.far); hill(hz + 2, h * .16, w * .17, 8, sn > .4 && tod !== 'night' ? [O.mid[0], SW[0]] : O.mid);"),
 ("for (let y = hz; y < h; y++) for (let x = 0; x < w; x++) dot(x, y, O.yard[vn(x / 12, y / 4, 6) > .52 ? 1 : 0]);",
  "for (let y = hz; y < h; y++) for (let x = 0; x < w; x++) dot(x, y, (sn > .05 && vn(x / 9, y / 3, 11) < sn * 1.25 ? SW : O.yard)[vn(x / 12, y / 4, 6) > .52 ? 1 : 0]);"),
 ("dot(bx + x, by - wh - rh + y, y < 2 ? O.roof[2] : (x % 5) < 2 ? O.roof[0] : O.roof[1]); }",
  "dot(bx + x, by - wh - rh + y, sn > .4 && y < Math.max(3, rh >> 1) ? SW[y < 2 || (x + y) % 3 ? 1 : 0] : y < 2 ? O.roof[2] : (x % 5) < 2 ? O.roof[0] : O.roof[1]); }"),
 (WALL, WALL + " else if (sn > .4) dot(x, y - 2 - (vn(x / 6, 1, 2) * 2 | 0), SW[1], 1, 3);"),
 ("if (f(x, y)) dot(x, y, O.tree); if (tod === 'snow') for (let u = 0; u <= 1; u += .04) dot(q[0] + (q[2] - q[0]) * u, q[1] + (q[3] - q[1]) * u - q[4], '#ffffff', 2, 1); }",
  "if (f(x, y)) dot(x, y, O.tree); if (tod === 'snow' || sn > .4) for (let u = 0; u <= 1; u += .04) dot(q[0] + (q[2] - q[0]) * u, q[1] + (q[3] - q[1]) * u - q[4], tod === 'snow' ? '#ffffff' : SW[1], 2, 1); }"),
]

# 5 9일 밤 밭둑길(글: 막차·정류장·불 켜진 국밥집): 길 끝에 불 켜진 가게(간판은 꺼짐)와 정류장 표지, 떠나는 막차(1·24일과 같은 크림색 몸·빨간 띠)
PLACE += [
 ("/* 먼 마을 */ const vg = F._.village(ph ? 260 : 330, 62); bg.blit(vg, Math.round(vx - vg.w * .36), hz - 46);",
  "/* 먼 마을 */ const vg = F._.village(ph ? 260 : 330, 62); bg.blit(vg, Math.round(vx - vg.w * .36), hz - 46);\n"
  "  /* 9일 밤: 길 끝 정류장에 막차, 그 옆 불 켜진 국밥집(간판은 꺼졌다) */ const late = T.nt && day === 9, lx9 = Math.round(ph ? vx + 16 : vx - 112), ly9 = hz - 41; if (late) { const s = new Px(106, 42); s.part(rect(2, 16, 38, 22), P.cream, { r: 1, base: .5 }); s.part(poly([[0, 18], [42, 18], [37, 9], [5, 9]]), P.navy, { r: 1, base: .4 }); s.part(rect(6, 22, 18, 10), P.must, { r: 1, base: .95, line: false }); s.box(14, 22, 1, 10, P.wood.c[1]); s.part(rect(28, 22, 8, 16), P.brown, { r: 1 }); s.part(rr(9, 1, 24, 9, 2), P.navy, { r: 1, base: .2 }); s.part(rect(53, 14, 2, 24), P.stone, { r: 1 }); s.part(ell(54, 10, 5, 5), P.sky, { r: 1, base: .5 }); s.part(rr(62, 16, 42, 20, 4), P.cream, { r: 2, base: .7 }); s.part(rect(63, 27, 40, 4), P.red, { r: 1, base: .56, line: false }); s.box(63, 26, 40, 1, P.must.c[2]); for (let i = 0; i < 3; i++) s.part(rect(66 + i * 11, 19, 8, 6), P.must, { r: 1, base: .95, line: false }); for (const x of [71, 96]) s.part(ell(x, 37, 3.4, 3.4), P.black, { r: 1 }); s.part(ell(63, 31, 1.6, 1.6), P.red, { r: 1, base: .9, line: false }); bg.blit(s.outline(), lx9, ly9); }"),
 ("if (T.nt) M.spot(cx(hz + 120), hz + 120, 160, 130, 1.4, .8); }, dyn: T.nt && +o.torch",
  "if (T.nt) M.spot(cx(hz + 120), hz + 120, 160, 130, 1.4, .8); if (late) { M.lamp(lx9 + 15, ly9 + 27, 30, 3.6, .5); M.lamp(lx9 + 83, ly9 + 22, 24, 1.7, .5); } }, dyn: T.nt && +o.torch"),
]

FIT = {'teotbat-fa-place.js': PLACE}
def fit(n, s):
    for a, b in FIT.get(n, ()):
        if b in s: continue
        if s.count(a) != 1: print('맞춤 못 찾음', n, s.count(a), a[:70]); continue
        s = s.replace(a, b)
    return s

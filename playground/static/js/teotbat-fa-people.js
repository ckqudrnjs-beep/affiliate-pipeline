/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 이야기 인물(게임 코드의 이름 그대로) + 네 방향 걷기 + 주인공 일하는 동작 + 모두의 몸짓(손 뻗기·기쁨·아쉬움) */
(function (G) {
'use strict';
const F = G.FarmArt, { P, C, Px, person, CAST, Goods } = F, { ell, rect, rr, cap, poly, rot, or, castShadow, PF, cache } = F._;
/* ───────── 1. 인물표 ───────── */
CAST.me = { ...CAST.clerk, mood: 0, mouth: 'smile', armL: null, armR: null };
CAST.sunja = { ...CAST.granny, mood: 0, eyes: 'smile', mouth: 'smile', armL: null, armR: null };
const kid0 = CAST.kid; CAST.doyun = { ...kid0, hat: { k: 'knit', c: 'sky', p: 'white', st: 1 }, pack: 'navy', leg: 7, armL: null, armR: null }; /* 도윤이는 어느 이름으로 불러도 하늘 줄무늬 모자에 흰 방울 */ CAST.kid = { ...kid0, hat: { ...CAST.doyun.hat } };
Object.assign(CAST, {
halmoni: { hair: 'silver', hs: 'bun', pin: 'must', top: 'pink', vest: 'leaf', sleeve: 'leaf', bottom: 'purple', print: 'pink', old: 1, pant: 3.4, cuff: 2.4, shoe: 'white', leg: 7, tor: 13, turn: 1, eyes: 'smile' },
  boss:  { skin: 'tan', hair: 'black', hat: { k: 'towel', c: 'white' }, top: 'navy', apron: 'white', bottom: 'brown', wd: 9, tor: 15, stache: 'black', turn: -1, mouth: 'grin' },
  mom:   { hair: 'brown', hs: 'tail', top: 'red', coat: 4, scarf: 'cream', bottom: 'black', turn: 1, wd: 6, leg: 10 },
  v1:    { hair: 'brown', hs: 'perm', top: 'red', coat: 3, bottom: 'black', turn: -1 },
  v2:    { skin: 'tan', hair: 'black', hat: { k: 'cap2', c: 'navy' }, top: 'clay', coat: 2, zip: 1, bottom: 'navy', turn: 1, mouth: 'flat', wd: 8 },
  v3:    { hair: 'silver', hs: 'bun', pin: 'red', top: 'green', flower: 'must', bottom: 'purple', pant: 3.4, turn: -1, old: 1, leg: 7, tor: 13 },
  v4:    { hair: 'black', top: 'sky', coat: 4, scarf: 'white', bottom: 'black', turn: 1, wd: 6, leg: 10 },
  v5:    { skin: 'tan', hair: 'black', hat: { k: 'towel', c: 'sky' }, top: 'sky', apron: 'white', bottom: 'brown', wd: 8, turn: -1, mouth: 'grin' },
  v6:    { hair: 'brown', hat: { k: 'cap2', c: 'red' }, top: 'must', zip: 1, bottom: 'navy', stache: 'brown', turn: 1, wd: 8 },
  v7:    { skin: 'tan', hair: 'silver', top: 'clay', coat: 4, scarf: 'must', bottom: 'black', stache: 'silver', brow: 'silver', old: 1, turn: -1, mouth: 'flat' },
  v8:    { hair: 'brown', hs: 'bun', top: 'coral', flower: 'white', apron: 'cream', bottom: 'navy', turn: 1 },
  h1:    { skin: 'tan', hair: 'black', hat: { k: 'cap2', c: 'coral' }, top: 'coral', zip: 1, scarf: 'navy', pack: 'navy', bottom: 'navy', turn: 1, wd: 8, mouth: 'grin' },
  h2:    { hair: 'brown', hs: 'tail', hat: { k: 'cap2', c: 'lime' }, top: 'lime', zip: 1, scarf: 'must', pack: 'purple', bottom: 'navy', turn: -1, wd: 6 },
  s1:    { hair: 'black', hs: 'perm', top: 'red', flower: 'white', bottom: 'navy', turn: 1, mouth: 'laugh', eyes: 'smile' },
  s2:    { hair: 'brown', hs: 'perm', top: 'purple', flower: 'must', bottom: 'black', turn: -1, glass: 1 },
  s3:    { skin: 'tan', hair: 'brown', hs: 'bun', top: 'must', flower: 'red', bottom: 'brown', turn: -1, mouth: 'grin' },
  b1:    { hair: 'black', hat: { k: 'cap2', c: 'sky' }, top: 'sky', pack: 'red', bottom: 'black', shoe: 'white', turn: 1, leg: 7, tor: 11, wd: 6, hw: 7.8, hh: 7.2, mouth: 'open' },
  b2:    { hair: 'brown', top: 'green', pack: 'must', bottom: 'navy', shoe: 'white', turn: -1, leg: 7, tor: 11, wd: 6, hw: 7.8, hh: 7.2, glass: 1 },
  g1:    { hair: 'silver', hat: { k: 'flat', c: 'navy' }, top: 'stone', coat: 3, scarf: 'red', bottom: 'black', stache: 'silver', brow: 'silver', old: 1, turn: 1 },
  g2:    { skin: 'tan', hair: 'silver', top: 'red', quilt: 1, sleeve: 'cream', scarf: 'cream', bottom: 'brown', brow: 'silver', old: 1, eyes: 'smile', turn: -1 },
  g3:    { skin: 'tan', hair: 'silver', hat: { k: 'straw', c: 'straw' }, top: 'sky', vest: 'brown', bottom: 'navy', old: 1, brow: 'silver', stache: 'silver', turn: 1, eyes: 'smile' },
  party: { hair: 'black', hs: 'perm', top: 'red', flower: 'must', apron: 'must', bottom: 'purple', turn: 1, mouth: 'laugh', eyes: 'smile', wd: 8 },
  jiyoung: { hair: 'brown', hs: 'tail', top: 'red', coat: 4, scarf: 'cream', bottom: 'black', turn: 1, wd: 6, leg: 10 },
  bonggu: { skin: 'tan', hair: 'black', hat: { k: 'towel', c: 'must' }, top: 'purple', vest: 'brown', bottom: 'navy', wd: 8, turn: 1, stache: 'black', mouth: 'grin' },
  mikyung: { skin: 'tan', hair: 'black', hs: 'perm', top: 'navy', apron: 'coral', bottom: 'navy', shoe: 'red', mouth: 'grin', eyes: 'smile', wd: 8, turn: -1 },
  junho:  { skin: 'tan', hair: 'black', hs: 'short', glass: 1, hat: { k: 'cap2', c: 'green' }, top: 'red', vest: 'sky', bottom: 'sky', shoe: 'must', wd: 7, leg: 10, tor: 15, turn: -1, mouth: 'open' },
  jeongho: { hair: 'silver', hat: { k: 'cap2', c: 'navy' }, top: 'sky', vest: 'navy', scarf: null, bottom: 'navy', shoe: 'black', wd: 8, leg: 9, tor: 15, turn: 1, old: 1, brow: 'silver', eyes: 'smile' },
  bride: { hair: 'brown', hs: 'bun', pin: 'red', top: 'straw', scarf: 'red', bottom: 'navy', shoe: 'red', coat: 4, flare: 3, turn: -1, wd: 6 },
});
CAST.gran = CAST.halmoni;
const STORY = ['me', 'halmoni', 'jiyoung', 'bonggu', 'mikyung', 'junho', 'jeongho', 'sunja', 'doyun', 'mom', 'boss', 'g3', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'h1', 'h2', 's1', 's2', 's3', 'b1', 'b2', 'g1', 'g2', 'party', 'bride'];
/* ───────── 2. 주인공 일하는 동작 (오른쪽을 보고 그리고, 왼쪽은 뒤집는다) ───────── */
const B = { W: 88, H: 96 }, FT = 91;                              // 칸 88x96, 가운데 44, 발끝 91
const pack = (s, dy = 0, foot = FT) => ({ c: s.cv(), sh: castShadow(s, foot), dy });
const turnF = (f, cx, cy, a) => { const c = Math.cos(a), d = Math.sin(a); return (x, y) => f((x - cx) * c + (y - cy) * d, -(x - cx) * d + (y - cy) * c); };
const hand = (s, x, y, sk) => s.part(ell(x, y, 2.1, 2.1), sk, { r: 1, base: .62 });
function waterCan(s, x, y, a) { const R = P.sky, T = f => turnF(f, x, y, a); s.part(T(cap(5, 2, 13, -5, 1.3, 1)), R, { r: 1, base: .5 }); s.part(T(rot(13.5, -5.6, 1.6, 3, .85)), P.white, { r: 1, base: .6 }); s.part(T(rr(-6, -4, 12, 10, 2)), R, { r: 3, k: 1.7 }); s.part(T((X, Y) => { const d = Math.hypot(X, (Y + 4) * 1.1); return d < 6.6 && d > 4.6 && Y < -3; }), R, { r: 1, base: .3 }); s.part(T(rect(-5, 0, 10, 2)), P.white, { r: 1, base: .7, line: false }); }
const SEQ = {
  /* 괭이질 6장: 준비 → 들기 → 머리 위 → 내려치기 → 흙 튐 → 당기기 */
  hoe() { const ang = [-.55, -1.35, -2.0, -.6, .62, .42], g1 = [[5, 10], [5, 3], [2, -5], [8, 1], [8, 8], [5, 9]], bob = [0, 0, -1, 1, 3, 3], lean = [0, 0, -2, 2, 4, 2];
    return ang.map((a, i) => { const [x, y] = g1[i], dx = Math.cos(a), dy = Math.sin(a), h2 = [x + dx * 8, y + dy * 8]; return pack(person(CAST.me, { ...B, bob: bob[i], crouch: i > 3 ? 2 : 0, o: { turn: 1, lean: lean[i], mood: 'firm', mouth: i === 2 ? 'open' : 'flat' }, armL: [x * .4 - 2, y * .5 + 4, x, y], armR: [h2[0] * .6 + 2, h2[1] * .5 + 3, h2[0], h2[1]],
      extra(s, q) { const X = q.cx + x, Y = q.shY + y, tx = X + dx * 27, ty = Math.min(Y + dy * 27, FT - 2); s.part(cap(X - dx * 5, Y - dy * 5, tx, ty, 1.1, 1.1), P.wood, { r: 1, base: .62 }); const nx = -dy, ny = dx; s.part(poly([[tx - nx, ty - ny], [tx + dx * 3, ty + dy * 3], [tx + dx * 4 + nx * 8, ty + dy * 4 + ny * 8], [tx - dx * 2 + nx * 9, ty - dy * 2 + ny * 9]]), P.stone, { r: 1, base: .6 }); hand(s, X, Y, q.sk); hand(s, q.cx + h2[0], q.shY + h2[1], q.sk);
        if (i > 3) for (const [a2, b, r2] of i === 4 ? [[24, -4, 2], [30, -9, 1.6], [18, -11, 1.3], [34, -2, 1.6]] : [[26, -2, 2.4], [20, -2, 2], [32, -1, 1.4]]) s.part(ell(q.cx + a2, FT + b, r2, r2 * .8), P.soil, { r: 1 }); } })); }); },
  /* 물주기 6장 */
  water() { const tilt = [0, .2, .55, .6, .55, .25], hx = [9, 10, 12, 12, 12, 10], hy = [9, 6, 2, 1, 2, 6];
    return tilt.map((a, i) => pack(person(CAST.me, { ...B, bob: i > 1 && i < 5 ? 1 : 0, o: { turn: 1, lean: i > 1 && i < 5 ? 1 : 0 }, armL: [2, hy[i] - 3, hx[i] - 3, hy[i]], armR: [hx[i] - 1, hy[i] - 4, hx[i] + 3, hy[i] - 1],
      extra(s, q) { const X = q.cx + hx[i] + 3, Y = q.shY + hy[i] + 6; waterCan(s, X, Y, a); hand(s, X - 1, Y - 6, q.sk); if (i > 1 && i < 5) { const ox = X + 13 * Math.cos(a) + 5.6 * Math.sin(a) + 1, oy = Y + 13 * Math.sin(a) - 5.6 * Math.cos(a) + 2; for (let k = 0; k < 9; k++) { const u = ((k * .37 + i * .29) % 1), x = ox + u * 5 + (k % 3) * 2.4, y = oy + 2 + u * u * (FT - 3 - oy); s.box(x, y, 1, 3, P.sky.c[3], P.sky.c[1]); s.set(x, y + 2, P.white.c[2], P.sky.c[1]); } for (const k of [-3, 2, 6]) s.box(ox + 5 + k, FT - 2 + (k & 1), 2, 1, P.sky.c[3], P.sky.c[1]); } } }))); },
  /* 뽑기 6장: 잡고 → 버티고 → 쑥 → 들어 올리기 */
  pull(veg = 'spinach') { const v = Goods[veg](), pose = [[4, 4, 15, 0], [5, 5, 16, 0], [4, 4, 14, -1], [2, 2, 8, 1], [0, 0, 0, 2], [0, 0, -2, 2]];
    return pose.map(([cr, bob, hy, st], i) => pack(person(CAST.me, { ...B, crouch: cr, bob, blink: i === 1 || i === 2, o: { turn: 1, lean: st > 0 ? 0 : 3, mood: st > 0 ? 0 : 'firm', mouth: st > 1 ? 'laugh' : st ? 'open' : 'flat', eyes: st > 1 ? 'smile' : 'dot' }, armL: [5, hy * .5 + 2, 11, hy], armR: [11, hy * .5 + 1, 15, hy],
      extra(s, q) { const X = q.cx + 13, Y = q.shY + hy; if (st < 1) { for (const [a, l] of [[-2.2, 11], [-1.7, 13], [-1.2, 12], [-.7, 10], [-2.7, 9]]) { const tx = X + 2 + Math.cos(a) * l, ty = Y - 1 + Math.sin(a) * l; s.part(cap(X + 2, Y + 3, tx, ty, 1, 1), P.lime, { r: 1 }); s.part(rot(tx, ty, 4.6, 3, a), veg === 'radish' ? P.lime : P.leaf, { r: 2, k: 1.6 }); } s.part(ell(X + 2, FT - 2, 9, 3), P.soil, { r: 1, base: .5 }); } else { s.blit(v, X - 13, Y - 14 - (st > 1 ? 4 : 0)); if (st === 1) for (const [a, b] of [[-6, 10], [2, 15], [9, 9], [12, 16]]) s.part(ell(X + a, Y + b, 1.7, 1.5), P.soil, { r: 1 }); if (i < 5) s.part(ell(X + 3, FT - 1, 7, 2), P.soil, { r: 1, base: .3 }); } hand(s, X - 2, Y, q.sk); hand(s, X + 3, Y + 1, q.sk); } }))); },
  /* 들고 기뻐하기 6장: 웅크림 → 폴짝 → 내려앉기 */
  joy(veg = 'spinach') { const v = Goods[veg](); return [0, 2, 5, 6, 4, 0].map((dy, i) => pack(person(CAST.me, { ...B, crouch: i === 0 || i === 5 ? 2 : 0, bob: i === 0 || i === 5 ? 2 : 0, o: { turn: 0, eyes: 'smile', mouth: 'laugh' }, armL: [-12, -1, -7, -15], armR: [12, -1, 7, -15],
      extra(s, q) { s.blit(v, q.cx - 15, q.shY - 44 + (i === 0 || i === 5 ? 1 : 0)); hand(s, q.cx - 6, q.shY - 16, q.sk); hand(s, q.cx + 6, q.shY - 16, q.sk); const R = i % 2 ? 1 : 0; for (const [a, b] of [[-22, -34], [21, -38], [-25, -14], [25, -16]]) { s.box(q.cx + a - 1 - R, q.shY + b, 3 + R * 2, 1, P.must.c[3], P.must.c[1]); s.box(q.cx + a, q.shY + b - 1 - R, 1, 3 + R * 2, P.must.c[3], P.must.c[1]); } } }), dy)); },
  /* 씨뿌리기 4장 */
  sow() { return [[8, 8, 0], [11, 5, 0], [15, 7, 1], [12, 10, 2]].map(([x, y, st], i) => pack(person(CAST.me, { ...B, bob: st ? 1 : 0, o: { turn: 1, lean: st ? 2 : 0 }, armL: [-6, 7, -1, 9], armR: [x * .6 + 3, y - 3, x, y],
      extra(s, q) { const X = q.cx - 2, Y = q.shY + 9; s.part(rr(X - 5, Y, 10, 9, 2), P.straw, { r: 2 }); s.box(X - 3, Y, 6, 1, P.must.c[3]); hand(s, X - 3, Y + 2, q.sk); hand(s, q.cx + x, q.shY + y, q.sk); if (st) for (let k = 0; k < 6; k++) s.box(q.cx + x + 3 + k * 2.4, q.shY + y + 3 + (st - 1) * 9 + (k % 3) * 3, 2, 1, P.must.c[k % 2 ? 3 : 2], P.wood.c[0]); } }))); },
};
function hero(act, veg) { const k = 'h' + act + (veg || ''); return cache[k] || (cache[k] = SEQ[act](veg)); }
/* 동작이 발에서 얼마나 앞을 건드리나(칸을 맞출 때): 괭이 27, 물 22, 뽑기 14, 씨 22 */
const REACH = { hoe: 27, water: 22, pull: 14, sow: 22, joy: 0 };
/* ───────── 3. 네 방향 걷기: 0 아래 1 오른쪽 2 위 (왼쪽은 1을 뒤집는다). 초당 7.5장, 20px ─────────
   xi: 머리 모양·옷 빛이 extra 에 들어 있는 사람(하품하는 청년·목도리 아이)은 서 있을 때도 extra 를 그린다: 큰 얼굴과 같은 사람으로 보이게 */
const WALK = { fps: 7.5, speed: 20 };
function walk4(name) { const k = 'w4' + name; if (cache[k]) return cache[k]; const o = CAST[name], pk = s => pack(s, 0, PF);
  const mkd = q => ({ idle: [0, 1].map(b => pk(person({ ...o, ...q, armL: null, armR: null, extra: o.xi ? o.extra : null }, { bob: b }))), walk: [0, 1, 2, 3, 4, 5].map(i => pk(person({ ...o, ...q, armL: null, armR: null, mood: 0 }, { w: i, bob: i % 3 === 1 ? -1 : 0, sway: [0, 1, 1, 0, -1, -1][i] }))) });
  return cache[k] = [mkd({ turn: 0, back: 0 }), mkd({ turn: 1, back: 0 }), mkd({ turn: 0, back: 1 })]; }
/* ───────── 4. 모두의 몸짓: reach 손 뻗기 2장, joy 기쁨 3장, sad 아쉬움 2장. turn으로 보는 쪽을 정한다 ───────── */
function gest(name, act, turn = 1, veg) { const k = 'g' + name + act + turn + (veg || ''); if (cache[k]) return cache[k]; const o = { ...CAST[name], turn, armL: null, armR: null, extra: null, tray: null }, T = turn || 1, near = T > 0 ? 'armR' : 'armL', far = T > 0 ? 'armL' : 'armR', pk = (f, dy) => pack(person(o, f), dy, PF), hy = (o.tor || 14) < 12 ? -1 : 0;
  const v = veg && Goods[veg]();
  const R = { reach: () => [pk({ [near]: [T * 9, 5, T * 14, 4 + hy], o: { lean: 1, mouth: 'open' } }), pk({ bob: 1, [near]: [T * 11, 4, T * 18, 3 + hy], o: { lean: 3, mouth: 'open' } })],
    joy: () => [[2, 0, 5, 0], [0, 4, -6, 1], [0, 1, -3, 0]].map(([bob, dy, ay, up], i) => pk({ bob, crouch: i ? 0 : 1, armL: [-11, 3, -9 - up * 2, ay], armR: [11, 3, 9 + up * 2, ay], o: { turn: 0, eyes: 'smile', mouth: 'laugh', mood: 0 }, extra: v ? (s, q) => { s.blit(v, q.cx - 15 + T * 12, q.shY + ay - 24); hand(s, q.cx + T * (9 + up * 2), q.shY + ay, q.sk); } : null }, dy)),
    sad: () => [pk({ bob: 2, armL: [-8, 8, -7, 13], armR: [8, 8, 7, 13], o: { lean: 2, mood: 'worry', mouth: 'flat', eyes: 'dot' } }), pk({ bob: 3, blink: 1, armL: [-8, 9, -6, 14], armR: [8, 9, 6, 14], o: { lean: 3, mood: 'worry', mouth: 'flat', eyes: 'dot' } })] };
  return cache[k] = R[act](); }
/* ───────── 5. 앉기·서 있기. sit: 무릎 접고 앉음(back 1이면 뒷모습). arms: 'lap' 무릎 위, 'eat' 숟가락, 'point' 가리키기, 'call' 전화, 'up' 손 들기, 'plant' 심기 ───────── */
const ARMS = { lap: T => [[-9, 7, -4, 10], [9, 7, 4, 10]], eat: T => [[-9, 7, -5, 9], [10, 5, 6, 0]], point: T => T < 0 ? [[-11, 4, -18, 3], [9, 7, 5, 10]] : [[-9, 7, -5, 10], [11, 4, 18, 3]], call: T => T < 0 ? [[-10, 3, -9, -5], [9, 7, 4, 10]] : [[-9, 7, -4, 10], [10, 3, 9, -5]], up: () => [[-10, 1, -12, -6], [10, 1, 12, -6]], plant: T => [[T * 2, 8, T * 8, 14], [T * 9, 8, T * 13, 14]], hold: () => [[-9, 7, -4, 8], [9, 7, 4, 8]], one: T => [[-9, 7, -8, 12], [10, 2, 12, -6]] };
function sit(name, { turn = 0, back = 0, arms = 'lap', mood = 'smile', bob = 0, blink = 0, prop } = {}) { const k = ['sit', name, turn, back, arms, mood, bob, blink, prop].join(); if (cache[k]) return cache[k]; const o = CAST[name], lo = P[o.bottom || 'navy'], sh = P[o.shoe || 'brown'], [L, R] = ARMS[arms](turn || 1), md = { smile: { eyes: 'smile', mouth: 'smile', mood: 0 }, laugh: { eyes: 'smile', mouth: 'laugh', mood: 0 }, calm: { eyes: 'dot', mouth: 'smile', mood: 0 }, sad: { eyes: 'dot', mouth: 'flat', mood: 'worry' }, oh: { eyes: 'dot', mouth: 'open', mood: 0 }, eat: { eyes: 'smile', mouth: 'o', mood: 0 }, front: { eyes: 'dot', mouth: 'flat', mood: 0 } }[mood];
  const s = person({ ...o, ...md, turn, back, extra: null, tray: null, lean: arms === 'plant' ? 3 : 0 }, { W: 64, H: 72, crouch: (o.leg ?? 9) + ((o.leg ?? 9) > 6 ? 2 : 0) - 4, bob, blink, armL: L, armR: R, extra(s, q) { const y = q.FT - 3; if (!back) { s.part(or(cap(q.cx - 8, y, q.cx + 3, y - 1, 3.3, 3), cap(q.cx + 8, y, q.cx - 3, y - 1, 3.3, 3)), lo, { r: 2, base: .55 }); for (const d of [-1, 1]) s.part(ell(q.cx + d * 3, y + 2, 2.6, 1.6), sh, { r: 1 }); if (arms === 'lap' || arms === 'hold') for (const d of [-1, 1]) hand(s, q.cx + d * 4, q.shY + 9, q.sk); } else s.part(rr(q.cx - 10, y - 2, 21, 6, 3), lo, { r: 2 }); if (prop) PROP[prop](s, q, turn || 1); } }); return cache[k] = { c: s.cv(), sh: castShadow(s, 67), s, foot: 67, cx: 32 }; }
const PROP = { spoon(s, q, T) { s.part(cap(q.cx + 6, q.shY, q.cx + 2, q.shY - 4, .8, .8), P.stone, { r: 1, base: .7 }); hand(s, q.cx + 6, q.shY, q.sk); }, phone(s, q, T) { s.part(cap(q.cx + T * 9, q.shY - 9, q.cx + T * 9, q.shY - 1, 1.7, 1.7), P.red, { r: 1 }); s.part(ell(q.cx + T * 8, q.shY - 9, 2.4, 2), P.red, { r: 1 }); hand(s, q.cx + T * 9, q.shY - 5, q.sk); }, cell(s, q, T) { s.part(rr(q.cx + T * 9 - 2, q.shY - 11, 4, 9, 1), P.iron, { r: 1 }); hand(s, q.cx + T * 9, q.shY - 5, q.sk); }, bowl(s, q) { s.part((x, y) => ell(q.cx, q.shY + 7, 6, 5)(x, y) && y > q.shY + 6, P.white, { r: 1, base: .7 }); s.part(ell(q.cx, q.shY + 6, 5.4, 2), P.white, { r: 1, base: .9 }); hand(s, q.cx - 5, q.shY + 8, q.sk); hand(s, q.cx + 5, q.shY + 8, q.sk); }, homi(s, q, T) { const X = q.cx + T * 13, Y = q.shY + 13; s.part(cap(X, Y, X + T * 7, Y - 3, 1, 1), P.wood, { r: 1 }); s.part(poly([[X + T * 6, Y - 5], [X + T * 12, Y], [X + T * 7, Y + 5], [X + T * 7, Y]]), P.stone, { r: 1 }); hand(s, X, Y, q.sk); }, cloth(s, q) { s.part(rr(q.cx - 8, q.shY + 5, 16, 9, 2), P.pink, { r: 1 }); hand(s, q.cx - 7, q.shY + 9, q.sk); hand(s, q.cx + 7, q.shY + 9, q.sk); }, paper(s, q) { s.part(poly([[q.cx - 6, q.shY + 3], [q.cx + 6, q.shY + 2], [q.cx + 7, q.shY + 11], [q.cx - 5, q.shY + 12]]), P.white, { r: 1, base: .8 }); for (const y of [5, 7, 9]) s.box(q.cx - 3, q.shY + y, 7, 1, P.navy.c[2]); hand(s, q.cx - 6, q.shY + 9, q.sk); hand(s, q.cx + 7, q.shY + 8, q.sk); } };
/* 서 있는 한 장: 팔 모양·기분을 골라서 */
function stand(name, { turn, back = 0, arms, mood = 'smile', bob = 0, blink = 0, prop } = {}) { const k = ['std', name, turn, back, arms, mood, bob, blink, prop].join(); if (cache[k]) return cache[k]; const o = CAST[name], T = turn ?? o.turn ?? 0, a = arms ? ARMS[arms](T || 1) : [null, null], md = { smile: { eyes: 'smile', mouth: 'smile', mood: 0 }, laugh: { eyes: 'smile', mouth: 'laugh', mood: 0 }, calm: { eyes: 'dot', mouth: 'smile', mood: 0 }, sad: { eyes: 'dot', mouth: 'flat', mood: 'worry' }, oh: { eyes: 'dot', mouth: 'open', mood: 0 }, firm: { eyes: 'dot', mouth: 'flat', mood: 'firm' } }[mood]; const s = person({ ...o, ...md, turn: T, back, armL: null, armR: null, extra: null, tray: null }, { W: 64, H: 72, bob, blink, armL: a[0], armR: a[1], extra: prop ? (s, q) => PROP[prop](s, q, T || 1) : null }); return cache[k] = { c: s.cv(), sh: castShadow(s, 67), s, foot: 67, cx: 32 }; }
Object.assign(F, { sit, stand, ARMS, STORY, hero, walk4, gest, REACH, WALK });
})(window);

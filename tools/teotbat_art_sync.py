# 화가 그림 → 저장소 사본. 원본은 읽기만 하고, 게임에 붙이는 몇 줄은 여기서 자동으로 넣는다(그림이 바뀌면 다시 돌리면 끝).
# 붙일 자리 글이 바뀌었으면 '못 찾음'으로 멈추고 아무 파일도 쓰지 않는다. 쓰는 법: teotbat_art_sync.sh [새 그림 폴더] [장터 그림 폴더]
# 장터 그림 폴더에 - 를 주면 장터 바탕(fa-mk)은 건드리지 않는다. 얼굴·큰 인물(portraits.js)은 새 그림 폴더 쪽에서 가져온다. 새 그림 폴더에 없는 파일은 새그림-4/코드 → 새그림-3 차례로 찾는다.
import os,sys
G=os.environ.get('TEOTBAT_ART','.').rstrip('/')+'/';a=(sys.argv[1:]+['',''])[:2];M=(a[1] or G+'새그림-장터').rstrip('/')+'/';DIR=[x for x in (a[0],G+'새그림-4/코드',G+'새그림-3') if x]
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','playground/shelf/teotbat/js/');OUT={}
def src(n):
    for d in DIR:
        if os.path.exists(os.path.join(d,n+'.js')): return open(os.path.join(d,n+'.js')).read()
    raise SystemExit('그림 파일 없음: '+n)
def put(n,s):OUT[n]=s
B=open(J+'teotbat-draw.js').read().split('\n')[0]+'\n'
def ed(s,*prs):
    for a,b in prs:
        assert s.count(a)==1,('못 찾음',s.count(a),a[:90]); s=s.replace(a,b)
    return s
# ── 밭: 게임이 넘기는 것(작물 흔들림·사람·허수아비·시점)을 받는 자리
s=ed(src('field'),
 ("function scarecrow(f = 0) {","function scarecrow(f = 0, hat = '') {"),
 ("  s.part(ell(28 + d, 10, 14, 3.4), P.straw, { r: 2, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part((x, y) => ell(28 + d, 8, 7.6, 7)(x, y) && y < 10, P.straw, { r: 3, base: .6 }); s.box(21 + d, 8, 15, 2, P.green.c[1]); return s.outline(); }",
  "  if (hat === 'none') { for (const a of [-4, -1, 2, 5]) s.part(cap(28 + d + a * .6, 9, 28 + d + a * 1.4, 4, .8, .5), P.straw, { r: 1, base: .6 }); } else if (hat === 'hknit' || hat === 'hred') { const H = hat === 'hred' ? P.red : P.must; s.part((x, y) => ell(28 + d, 11, 8.4, 8)(x, y) && y < 11, H, { r: 3, base: .6 }); s.part(rr(20 + d, 9, 17, 4, 2), hat === 'hred' ? P.white : P.cream, { r: 1, base: .7 }); s.part(ell(28 + d, 3, 2.6, 2.6), hat === 'hred' ? P.white : P.red, { r: 1, base: .7 }); }\n"
  "  else { s.part(ell(28 + d, 10, 14, 3.4), P.straw, { r: 2, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part((x, y) => ell(28 + d, 8, 7.6, 7)(x, y) && y < 10, P.straw, { r: 3, base: .6 }); s.box(21 + d, 8, 15, 2, P.green.c[1]); } return s.outline(); }"),
 ("  const sc = [0, 1].map(i => scarecrow(i)),","  if (!F.GAME) { const sc = [0, 1].map(i => scarecrow(i)),"),
 ("ssg.drawImage(sci[0].sh, sx - 28 - sci[0].sh.ox, sy);","ssg.drawImage(sci[0].sh, sx - 28 - sci[0].sh.ox, sy); }"),
 ("  { const m = [0, 1, 2].map(i => Goods.magpie(i).cv())","  if (!F.GAME) { const m = [0, 1, 2].map(i => Goods.magpie(i).cv())"),
 ("  const S = { W, H, SW: L.SW,","  const S = { made, lights, prep(day, time, weather) { const mood = weather && time !== 'night' ? weather : time, dk = day + mood; setCell(kind); return get(dk, day, mood); }, keep(ds) { for (const o of [made, lights]) for (const k in o) if (!ds.includes(parseInt(k))) delete o[k]; }, W, H, SW: L.SW,"),
 # 하루에 한 번만 크게 굽고(1초 안팎), 아침·낮·노을·밤은 해 그림자만 다시 눕힌다(0.1초 안팎)
 ("ssg = sst.getContext('2d'), fgc = mk(W, H), fgg = fgc.getContext('2d'), phone = kind === 'phone', ents = [], [fx, fy] = L.field; let tm = 0;",
  "ssR = sst.getContext('2d'), LOG = [], ssg = { set fillStyle(v) { ssR.fillStyle = v; }, beginPath() { ssR.beginPath(); }, moveTo(x, y) { ssR.moveTo(x, y); }, lineTo(x, y) { ssR.lineTo(x, y); }, fill() { ssR.fill(); }, drawImage(c, x, y) { LOG.push([c, x + (c.ox || 0), y]); ssR.drawImage(c, x, y); } }, cast = (s, f, u) => { const c = F.cast(s, f, u); c._src = [s, f]; return c; }, fgc = mk(W, H), fgg = fgc.getContext('2d'), phone = kind === 'phone', ents = [], [fx, fy] = L.field; let tm = 0, sunN = sun; const eave = (g, sun) => { const [hX, hY] = L.house, d = 20 + sun[1] * 50, lx = sun[0] * 60; g.fillStyle = SH; g.beginPath(); g.moveTo(hX + 14, hY + 129); g.lineTo(hX + 222, hY + 129); g.lineTo(hX + 222 + lx, hY + 129 + d); g.lineTo(hX + 14 + lx, hY + 129 + d); g.fill(); };"),
 ("const c = s.cv(), sh = F.cast(s, foot, sun); ssg.drawImage","const c = s.cv(), sh = cast(s, foot, sun); ssg.drawImage"),
 ("{ const kx = sun[0], d = 20 + sun[1] * 50, lx = kx * 60; ssg.fillStyle = SH; ssg.beginPath(); ssg.moveTo(hX + 14, hY + 129); ssg.lineTo(hX + 222, hY + 129); ssg.lineTo(hX + 222 + lx, hY + 129 + d); ssg.lineTo(hX + 14 + lx, hY + 129 + d); ssg.fill(); }","eave(ssg, sun);"),
 ("sh = F.cast(pf, 23, sun);","sh = cast(pf, 23, sun);"),
 ("const q = F.cast(j, h + 4, sun);","const q = cast(j, h + 4, sun);"),
 ("c = s.cv(), q = F.cast(s, 53, sun), X = ex","c = s.cv(), qs = {}, qf = () => qs[sunN] || (qs[sunN] = F.cast(s, 53, sunN)), X = ex"),
 ("add(Y, g => { g.globalAlpha = .38;","add(Y, g => { const q = qf(); g.globalAlpha = .38;"),
 ("setT: t => { tm = t; },","setT: (t, u) => { tm = t; if (u) sunN = u; }, relight(m2) { const u = F.SUN[m2], c = mk(W, H), g = c.getContext('2d'); eave(g, u); for (const [q, x, y] of LOG) { const n = q._src ? F.cast(q._src[0], q._src[1], u) : q; g.drawImage(n, x - (n.ox || 0), y); } return Object.assign({}, this, { sst: c, sun: u, mood: m2 }); },"),
 ("D = made[dk] || (made[dk] = build(kind, day, mood)), sun = D.sun; D.setT(t);","D = get(dk, day, mood), sun = D.sun; D.setT(t, sun);"),
 ("  const TOOLS = ['hoe', 'can', 'seed', 'film', 'hand'];","  const get = (dk, day, mood) => { if (made[dk]) return made[dk]; const k = Object.keys(made).find(k => parseInt(k) === day); return made[dk] = k ? made[k].relight(mood) : build(kind, day, mood); };\n  const TOOLS = ['hoe', 'can', 'seed', 'film', 'hand'];"),
 ("const ox = -Math.round((W - vw) / 2), oy = -Math.round(((L.base || H) - vh) / 2),","const ox = st.cam ? st.cam[0] : -Math.round((W - vw) / 2), oy = st.cam ? st.cam[1] : -Math.round(((L.base || H) - vh) / 2),"),
 ("st.plots.forEach((p, i) => { const [x, y] = cellAt(L, i), k =","st.plots.forEach((p, i) => { const [x, y] = cellAt(L, i), DX = p.dx || 0, UP = p.lift || 0, k ="),
 ("() => soil(k, i % 5, se.snow).cv()), x, y]);","() => soil(k, i % 5, se.snow).cv()), x, y]); if (p.s === 0 && p.h) ground.push([memo(['soh', i % 5, day, CW].join(), () => { const c = soil('till', i % 5, se.snow).cv(), h = Math.round(CH * .5), q = mk(CW, h); q.getContext('2d').drawImage(c, 0, 0); return q; }), x, y]);"),
 ("g.drawImage(q.c, 0, 0, w, 22, x - 4, yf - 37, w, 22); g.drawImage(q.c, 0, 22, w, 18, x - 5, yf - 15, w, 18); } else g.drawImage(q.c, x - 5, yf - 37); }","g.drawImage(q.c, 0, 0, w, 22, x - 4 + DX, yf - 37 - UP, w, 22); g.drawImage(q.c, 0, 22, w, 18, x - 5 + DX, yf - 15 - UP, w, 18); } else g.drawImage(q.c, x - 5 + DX, yf - 37 - UP); }"),
 ("add(y, g => { g.drawImage(b.c, x - 25, y - 32);","const [NX, NY] = st.ngm && st.ngm[i] || [0, 0]; add(y, g => { g.drawImage(b.c, x - 25 + NX, y - 32 - NY);"),
 ("    ents.sort((a, b) => a.y - b.y || a.i - b.i); const cut = ents.findIndex(e => !e.st),","    if (st.ents) for (const e of st.ents) add(e.y, e.draw, e.shadow); const LIM = L.house[1] + 127;                 /* 이 줄보다 위에 선 움직이지 않는 것만 바탕에 굽는다(사람이 오가도 바탕이 안 바뀐다) */\n"
  "    ents.sort((a, b) => a.y - b.y || a.i - b.i); { const A = ents.filter(e => e.st && e.y < LIM), Z = ents.filter(e => !(e.st && e.y < LIM)); ents.length = 0; ents.push(...A, ...Z); ents.cut = A.length; } const cut = ents.cut,"),
 ("if (time === 'night' && st.me) { const p = st.me.x != null","if (st.glow) for (const [x, y, r, k] of st.glow) dyn.push({ x, y, r, k }); if (time === 'night' && (st.me || st.lamp)) { const p = st.lamp ? st.lamp : st.me.x != null"),
 ("p.mode || 0, p.cover ? 1 : 0]","p.mode || 0, p.cover ? 1 : 0, p.h ? 1 : 0]"),
 ("frames(q, kind, se, t, vw, vh, ox, oy, st.noUI);","{ const V = st.view; if (V) frames(q, kind, se, t, V[2], V[3], -V[0], -V[1], false); else frames(q, kind, se, t, vw, vh, ox, oy, st.noUI); }"),
 ("setCell, wear });","setCell, wear, ICON, uiTool: tool, uiBtn: btn, uiDrop: drop, rim, dark, foot });"),
)
# 파 옆자리(3회차 3번): 짝이 된 두 칸은 서로 기운다
s=ed(s,
 ('add(yf, g => { if (sw) {','add(yf, g => { if (p.lean && p.st > 0) lean(g, q.c, x - 5 + DX, yf - 37 - UP, p.lean * (p.st * 4 + sw)); else if (sw) {'),
 ('    st.plots.forEach((p, i) => { const [x, y] = cellAt(L, i), DX','    const lean = (g, c, x, y, d) => { for (let v = 0; v < 40; v += 4) { const k = Math.max(0, (36 - v) / 36), h = Math.min(4, c.height - v); if (h > 0) g.drawImage(c, 0, v, c.width, h, x + Math.round(d * k * k ** .3), y + v, c.width, h); } };   // 파 옆자리: 뿌리는 그대로, 위로 갈수록 짝 쪽으로\n    st.plots.forEach((p, i) => { const [x, y] = cellAt(L, i), DX'))
for a_,b_ in (('F.stars(g, W, L.g0 * .75, t, (x, y) => y < s.top(x) - 3 && !(x > hx0 - 4', "const sky1 = (x, y) => y < s.top(x) - 1 && !(x > hx0 - 4 && x < hx0 + 230 && y > hy0 - 2); if (+day === 12) g.drawImage(memo('nc' + kind, () => F.nightCloud(g, W, L.g0, sky1, Math.round(W * .68), Math.round(L.g0 * .3) + 22)), 0, 0); else { F.stars(g, W, L.g0 * .75, t, (x, y) => y < s.top(x) - 3 && !(x > hx0 - 4"),
  ('Math.round(L.g0 * .3) + 11); }', 'Math.round(L.g0 * .3) + 11); } }'),): s=s.replace(a_,b_)   # 12일 밤은 달 대신 먹구름
put('teotbat-fa-field.js',B+s)
# 덩어리 칠하기(Px.part) 빠르게: 그림은 한 점도 안 바뀐다(tools/teotbat_part_check.js 로 확인). 모양마다 테두리 네모(f.b)를 달아 그 안만 훑고, 둘레 기울기는 누적 합으로 센다
def quick(q,bb=1):
    if bb:
        for n,a in (('ell','(cx, cy, rx, ry)'),('rect','(x0, y0, w, h)'),('rr','(x0, y0, w, h, r)'),('cap','(x0, y0, x1, y1, r, r2 = r)'),('poly','p'),('rot','(cx, cy, rx, ry, a)')):
            assert q.count('\nconst %s = %s => '%(n,a))==1,('못 찾음',n); q=q.replace('\nconst %s = %s => '%(n,a),'\nconst %s0 = %s => '%(n,a))
        assert q.count('\nconst or = (...f) => (x, y) => f.some(g => g(x, y));')==1,('못 찾음','or')
        q=q.replace('\nconst or = (...f) => (x, y) => f.some(g => g(x, y));',"""
const BX = (f, a, b, c, d) => { f.b = [a - 1, b - 1, c + 1, d + 1]; return f; }, ell = (x, y, u, v) => BX(ell0(x, y, u, v), x - Math.abs(u), y - Math.abs(v), x + Math.abs(u), y + Math.abs(v)), rect = (x, y, w, h) => BX(rect0(x, y, w, h), x, y, x + w, y + h), rr = (x, y, w, h, r) => BX(rr0(x, y, w, h, r), x, y, x + w, y + h);
const cap = (x, y, u, v, r, r2 = r) => { const m = Math.max(Math.abs(r), Math.abs(r2)); return BX(cap0(x, y, u, v, r, r2), Math.min(x, u) - m, Math.min(y, v) - m, Math.max(x, u) + m, Math.max(y, v) + m); }, rot = (x, y, u, v, a) => { const m = Math.max(Math.abs(u), Math.abs(v)); return BX(rot0(x, y, u, v, a), x - m, y - m, x + m, y + m); };
const poly = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return BX(poly0(p), a, b, c, d); };
const or = (...f) => { const u = (x, y) => { for (const g of f) if (g(x, y)) return true; return false; }; if (f.length && f.every(g => g.b)) u.b = [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...f.map(g => g.b[i]))); return u; };""")
        q=ed(q,("    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) { m[y * w + x] = 1;","    const B = f.b || [0, 0, w, h], bx0 = Math.max(0, Math.floor(B[0])), by0 = Math.max(0, Math.floor(B[1])), bx1 = Math.min(w, Math.ceil(B[2]) + 1), by1 = Math.min(h, Math.ceil(B[3]) + 1);\n    for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) if (f(x, y)) { m[y * w + x] = 1;"))
    return ed(q,("    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { if (!m[y * w + x]) continue;","    const sat = r > 1 && r === (r | 0), sw = X1 - X0 + 2, S = sat ? new Int32Array(sw * (Y1 - Y0 + 2)) : null, cX = v => v < 0 ? 0 : v > sw - 1 ? sw - 1 : v, cY = v => (v < 0 ? 0 : v > Y1 - Y0 + 1 ? Y1 - Y0 + 1 : v) * sw, GN = (2 * r + 1) ** 2;\n    if (sat) for (let y = Y0, i = sw + 1; y <= Y1; y++, i++) for (let x = X0, a = 0; x <= X1; x++, i++) { a += m[y * w + x]; S[i] = S[i - sw] + a; }\n    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { if (!m[y * w + x]) continue;"),
     ("      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = at(x + i, y + j);","      if (sat) { const X = x - X0, Y = y - Y0, a = cX(X - r), b = X, c = X + 1, d = cX(X + r + 1), t = cY(Y - r), u = Y * sw, v = u + sw, z = cY(Y + r + 1); g = GN; gx = S[z + d] - S[t + d] - S[z + c] + S[t + c] - (S[z + b] - S[t + b] - S[z + a] + S[t + a]); gy = S[z + d] - S[z + a] - S[v + d] + S[v + a] - (S[u + d] - S[u + a] - S[t + d] + S[t + a]); }\n      else for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = at(x + i, y + j);"))
# ── 나머지 새 그림(계절·도구·사람·빛·물건·화면 틀·장면)은 그대로
for n in ('season','art','people','light','items','ui','screens','talk'):
    t=src(n)
    if n=='screens': t=ed(t,('(r.ui && r.ui(g, t, vw, vh)) || []','(!F.NOUI && r.ui && r.ui(g, t, vw, vh)) || []'))   # 그림 속 단추·대사창은 게임이 그린다
    if n=='art': t=ed(quick(t),   # 매화 가지: 마디진 가지도 둘레 네모를 달아 그 안만 훑는다
      ("s.part(kn < 0 ? cap(x, y, x2, y2, r, r * .7) : (X, Y) => {","s.part(kn < 0 ? cap(x, y, x2, y2, r, r * .7) : BX((X, Y) => {"),
      ("return Math.hypot(X - x - c0 * t, Y - y - s0 * t) <= k && Math.abs(ac) <= k + .1; }, P.brown,","return Math.hypot(X - x - c0 * t, Y - y - s0 * t) <= k && Math.abs(ac) <= k + .1; }, Math.min(x, x2) - r * 1.3 - 2, Math.min(y, y2) - r * 1.3 - 2, Math.max(x, x2) + r * 1.3 + 2, Math.max(y, y2) + r * 1.3 + 2), P.brown,"))
    if n=='items' and "T(['할머니 텃밭', '손주네 텃밭', '할머니와 손주'][k]," in t: t=t.replace("T(['할머니 텃밭', '손주네 텃밭', '할머니와 손주'][k],","T(['영례네 텃밭', '손주네 텃밭', '영례랑 손주네 텃밭'][k],")   # 간판 이름을 이야기 글과 같게
    if n=='light': t=t.replace('v = n(x) * (1 - u) + n(x + W) * u, e =','v = n(x) * (1 - u) + n(x - W) * u, e =')   # 안개 띠가 이어지는 곳에 세로 금이 보이던 것(원본이 고쳐지면 아무 일 없음)
    if n=='people':                                                # 작은 몸을 큰 얼굴에 맞춤(원본이 고쳐지면 아무 일 없음)
        for x,y in (
          ("hs: 'short', hat: { k: 'cap2', c: 'green' }, top: 'red', vest: 'sky'","hs: 'short', glass: 1, hat: { k: 'cap2', c: 'green' }, top: 'red', vest: 'sky'"),
          ("g1:    { ...CAST.grandpa, top: 'cream', hat: { k: 'flat', c: 'tile' } },","g1:    { hair: 'silver', hat: { k: 'flat', c: 'navy' }, top: 'stone', coat: 3, scarf: 'red', bottom: 'black', stache: 'silver', brow: 'silver', old: 1, turn: 1 },"),
          ("g2:    { hair: 'silver', top: 'brown', coat: 4, bottom: 'black', stache: 'silver', brow: 'silver', old: 1, eyes: 'smile', turn: -1 },","g2:    { skin: 'tan', hair: 'silver', top: 'red', quilt: 1, sleeve: 'cream', scarf: 'cream', bottom: 'brown', brow: 'silver', old: 1, eyes: 'smile', turn: -1 },"),
          ("bride: { hair: 'brown', hs: 'bun', pin: 'red', top: 'pink', scarf: 'white', bottom: 'cream', coat: 4, flare: 3, turn: -1, wd: 6 },","bride: { hair: 'brown', hs: 'bun', pin: 'red', top: 'straw', scarf: 'red', bottom: 'navy', shoe: 'red', coat: 4, flare: 3, turn: -1, wd: 6 },"),
        ): t=t.replace(x,y)
    if n=='light':
        for a_,b_ in (('const lampGlow = (g, lamps', '/* 달을 가린 밤 구름. ok(x, y) 인 자리에만 */\nconst nightCloud = (g, W, h, ok, mx, my) => paint(W, h, (x, y) => { if (!ok(x, y)) return; const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]][y & 3][x & 3] / 16 * .05, d = vn(x / 44, y / 11, 4) * .68 + vn(x / 15, y / 6, 9) * .32 + Math.max(0, 1 - Math.hypot(x - mx, (y - my) * 1.5) / 30) * .2 + B; return d > .74 ? [116, 128, 164, 255] : d > .62 ? [82, 93, 134, 255] : d > .5 ? [60, 70, 110, 255] : d > .38 ? [44, 53, 92, 255] : [34, 42, 78, 255]; });\nconst lampGlow = (g, lamps'),
          ('moonC, stars, lampGlow', 'moonC, stars, nightCloud, lampGlow'),): t=t.replace(a_,b_)   # 먹구름
    put('teotbat-fa-%s.js'%n,B+t)
# 장터 장면을 게임이 몰 수 있게 끼우는 몇 줄(opt.game). 원본 값은 그대로고, 게임일 때만 다르게 움직인다. 연결은 teotbat-mkskin.js
def mkGame(q):
    def opt(q,a,b):                                                # 없어도 게임은 도는 것: 못 찾으면 알리고 넘어간다
        if q.count(a)!=1: print('건너뜀(장터 그림이 바뀜)',a[:70]); return q
        return q.replace(a,b)
    q=opt(q,"top: 'coral', scarf: 'white', extra: (s, q) =>","top: 'sky', scarf: 'red', extra: (s, q) =>")   # 도윤이 옷: 대화 얼굴·밭과 같은 하늘색에 빨간 목도리
    # 작은 몸을 큰 얼굴에 맞춤: 준호(초록 모자·검은 머리·빨강 옷·하늘 조끼), 지영(묶은 머리)
    q=opt(q,"junho: { hair: 'brown', glass: 1, top: 'white', vest: 'sky', sleeve: 'white', bottom: 'sky', shoe: 'must', turn: 1, wd: 6, leg: 11 }","junho: { skin: 'tan', hair: 'black', glass: 1, hat: { k: 'cap', c: 'green' }, top: 'red', vest: 'sky', bottom: 'sky', shoe: 'must', turn: 1, wd: 7, leg: 11 }")
    q=opt(q,"lady:   { hair: 'brown', hs: 'bob',","lady:   { hair: 'brown', hs: 'tail',")
    i=q.index('draw(g, t, vw = W, vh = H) {'); h,d=q[:i],q[i:]
    n=d.count('of ents) if ('); assert n>=4,('못 찾음',n,'draw 의 ents 돌기'); d=d.replace('of ents) if (','of all) if (')
    d=ed(d,
     ("const [ox, oy] = S.view(vw, vh);","const [ox, oy] = S.cam || S.view(vw, vh), all = S.dyn && S.dyn.length ? [...ents, ...S.dyn].sort((a, b) => a.y - b.y || (a.i || 0) - (b.i || 0)) : ents;"),
     ("    if (D.goods === 'basket') { const lx = bx[0]","    if (S.top) S.top(g, t);\n    if (D.goods === 'basket' && !opt.game) { const lx = bx[0]"),
     (" ui(g, vw, vh); } });"," if (!opt.game) ui(g, vw, vh); } });"),
     ("p.dx = p.dy = 0;","p.dx = p.mx || 0; p.dy = 0;"),
    )
    dk=next(k for k in ('  else (yield* listG(deck,','  else deck.map(') if k in h)
    h=ed(h,
     (dk,"  else if (opt.game && D.goods === 'basket') add(ty + 25, g => { for (let i = 0; i < 3; i++) if (S.deck) S.deck(g, i, bx[i], ty); });\n"+dk),
     ("if (mgHide || D.umb) return; const q = tm % 5;","if (mgHide || S.noMag || D.umb) return; const q = tm % 5;"),
     ("people.push(me); add(y, g => { ","people.push(me); add(y, g => { if (me.off) return; "),
     ("g => g.drawImage(actorP(n, me.pose).idle[0].sh,","g => me.off || g.drawImage(actorP(n, me.pose).idle[0].sh,"),
     ("  return Object.assign(S, { W, H, kind, ents,","  Object.assign(S, { clerk, people, geo: { mx, my, mw, ty, bx, gy, lane: L.lane, back: L.back, phone } });\n  return Object.assign(S, { W, H, kind, ents,"),
    )
    h=opt(h,'{ const sg = cardSign(D.sign), c = sg.wv(); add(ty + 25.2, g => g.drawImage(c, Math.round(mx - sg.w / 2), ty + 27)); }','{ const sg = cardSign(D.sign), c = sg.wv(); add(ty + 25.2, g => { const q = S.board; if (q) g.drawImage(q, Math.round(mx - q.width / 2), ty + 18); else g.drawImage(c, Math.round(mx - sg.w / 2), ty + 27); }); }')   # 18일에 고른 간판(S.board)
    # 18일 보따리: 누구 것이 남았는지·꼬리표·솟기는 게임이 정한다(S.bag)
    h=opt(h,"g.drawImage(c, mx + dx - 19, ty - 22 + (i % 2) * 2);","if (S.bag) S.bag(g, i, c, mx + dx - 19, ty - 22 + (i % 2) * 2); else g.drawImage(c, mx + dx - 19, ty - 22 + (i % 2) * 2);")
    h=opt(h,"add(ty + 25, g => { g.fillStyle = '#7f4b38'; g.fillRect(mx + dx - 14","add(ty + 25, g => { if (S.gone && S.gone[i]) return; g.fillStyle = '#7f4b38'; g.fillRect(mx + dx - 14")
    h=opt(h,"if (n === 'grandpa') {","if (n === 'grandpa' || n === 'dogman') {")
    # 새벽 빛: 밤 빛도 미리 굽고(time2), 밝아지는 동안 S.mix(1→0)로 걷어 낸다
    h=opt(h,"  if (MOODS[opt.time]) { S.time = opt.time;","  if (opt.game && MOODS[opt.time2]) moods[opt.time2] = yield* moodG(opt.time2);\n  if (MOODS[opt.time]) { S.time = opt.time;")
    d=opt(d,"nt = S.time === 'night'; g.globalCompositeOperation = 'multiply'; g.drawImage(M.mul, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(M.up, 0, 0); g.globalAlpha = nt ? .34 : .2;","nt = S.time === 'night', mx1 = opt.game && S.mix != null ? S.mix : 1; g.globalAlpha = mx1; g.globalCompositeOperation = 'multiply'; g.drawImage(M.mul, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(M.up, 0, 0); g.globalAlpha = (nt ? .34 : .2) * mx1;")
    d=opt(d,"warm(g, 0, nt ? .8 : .4); warm(g, 1, nt ? .9 : .45); bulbs(g);","warm(g, 0, (nt ? .8 : .4) * mx1); warm(g, 1, (nt ? .9 : .45) * mx1); if (mx1 > .5) bulbs(g);")
    h=opt(h,"cloth: 'green', tarp: 'sky', back","cloth: 'green', tarp: opt.tarp || 'sky', back")
    # 한 장 비용: 뒤쪽(그림자·먼 사람·빛 섞기)과 앞쪽 띠는 세 장에 나눠 뒤집어 그린다. 손님 이름난 그림(f)은 늘 매 장 새로
    a,b,c,e='    sl.clearRect(0, 0, W, H);','    drips(g); flags(g);',"    g.globalCompositeOperation = 'saturation';",'g.drawImage(gAir, 0, 0);'
    i0,i1,i2=d.index(a),d.index(b),d.index(c); i3=d.index(e,i2)+len(e); t1,t2,t3=d[i0:i1],d[i1:i2],d[i2:i3]
    n0=d.index('    ng.clearRect(0, 0, W, H);'); n1=d.index('g.drawImage(near, 0, 0);',n0); nr=d[n0:n1]
    t1=ed(t1,('if (e.shadow) e.shadow(sl)','if (e.shadow && !(e.live && e.f)) e.shadow(sl)'))
    stg=('    { const go = i => { const g = S.lay[1 - S.li].getContext(\'2d\'); if (i === 0) { g.globalAlpha = 1; g.drawImage(bg, 0, 0);\n'+t1+' } else if (i === 1) {\n'+t2+' } else {\n'+t3+'\n S.li = 1 - S.li; } };\n'
      '      if (!S.lay) { S.lay = [mk(W, H), mk(W, H)]; S.li = 0; S.st = 0; S.sync = 1; } if (S.sync) { S.sync = 0; go(0); go(1); go(2); S.st = 0; S.nr = 1; } else { go(S.st); S.st = (S.st + 1) % 3; }\n'
      '      g.drawImage(S.lay[S.li], 0, 0); g.globalAlpha = D.shadow; for (const e of all) if (e.live && e.f && e.shadow) e.shadow(g); g.globalAlpha = 1; }\n')
    d=d[:i0]+stg+d[i3:n0]+'    if (S.nr || S.st === 1) { S.nr = 0;\n'+nr+'}\n    '+d[n1:]
    d=ed(d,('g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0);','g.imageSmoothingEnabled = false;'))
    q=h+d
    return ed(q,("G.FarmArt = { P, C, PAL,","G.FarmArt = { PF, walkSideG, castShadow, text, mat, dim, bold, P, C, PAL,"))
# 간판 글자(갈무리11, SIL OFL 1.1, © Lee Minseo quiple): 그림에 나오는 글자만 추려 파일 안에 넣는다. fonttools 가 없으면 전에 추린 것을 그대로 쓴다
def extra():
    import base64,re,subprocess,tempfile
    f=J+'teotbat-fa-mk.js'; old=re.findall(r"url\((data:font/woff2[^)]*)\)",open(f).read()) if os.path.exists(f) else []
    try:
        import fontTools.subset,brotli
        ch=''.join(sorted(set(re.findall('[가-힣]',''.join(re.findall("'[^'\\n]{1,14}'",open(M+'art.js').read()))+'영례네텃밭할머니와손주채소아그건맡둔거구나시금치냉이열무상추쪽파달래봄동쑥은는다음장에살게요~'+'초열스무하루이틀사흘나흘닷새엿이레여드레아흐레날'+''.join(re.findall(r'const BARK=\{.*?\n\s*const BK=',open(J+'teotbat-story.js').read(),re.S))+''.join(l for l in open(J+'teotbat.js').read().split('\n') if 'NK.say(' in l or 'NK.bye(' in l)))))+' !?.,·~…'
        u=[]
        for w in ('Galmuri11','Galmuri11-Bold'):
            o=tempfile.mktemp('.woff2'); subprocess.check_call([sys.executable,'-m','fontTools.subset',M+w+'.woff2','--text='+ch,'--flavor=woff2','--output-file='+o,'--layout-features=','--name-IDs=0,1,13,14'])
            u.append('data:font/woff2;base64,'+base64.b64encode(open(o,'rb').read()).decode()); os.remove(o)
    except ImportError:
        assert len(old)==2,'fonttools 와 brotli 가 필요해요(pip install fonttools brotli)'; u=old
    return "\nW2.FarmArt.fontReady=Promise.all([['400','url("+u[0]+")'],['700','url("+u[1]+")']].map(([w,u])=>{try{const f=new FontFace('Galmuri',u,{weight:w});document.fonts.add(f);return f.load().catch(()=>0)}catch(e){return 0}}));"
# 장터 그림(FarmArt2)과 대화 얼굴(Portraits): 밭 그림 도구와 이름이 겹치지 않게 따로 가둔다
for n,q in (() if M=='-/' else (('mk',open(M+'art.js').read()),))+(('face',src('portraits')),):
    assert '})(window);' in q
    if n=='face': q=q.replace('const { flat, rr } = G.FarmArt._','const { flat, rr } = window.FarmArt._')   # 얼굴은 장터 도구(FarmArt2)와 묶이는데 이 둘은 밭 도구에만 있다
    if n=='face': q=ed(q,("veg(s, 'radish', 66, 62); s.part(rr(65, 82, 26, 16, 3)",'s.part((x, y) => { const d = Math.hypot(x - 78, y - 82); return d < 10 && d > 7 && y < 83; }, P.cream, { r: 1, base: .5 }); s.part(rr(65, 82, 26, 16, 3)'))   # 새댁 장바구니는 비워 둔다: 장터 손님으로 나올 때 얼굴에서 답이 보이지 않게
    if n=='face':
        i=q.index("for (const [a, b, w, r] of [[-9, -26, 4.4, P.leaf]");j=q.index("const m = put(s, mask([[x - 15, y - 3, 1]",i)
        q=q[:i]+"put(s, tube([[x - 9, y + 4], [x - 7, y - 12], [x + 8, y - 12], [x + 10, y + 4]], [1.7, 1.7, 1.7, 1.7]), P.straw, { sh: [1, 1] }); "+q[j:]   # 큰 인물도 대파 대신 손잡이만
    if n=='face': q=q.rstrip('\n')+'\n\n'+ed(src('portraits-add'),('const { flat, rr } = F._','const { flat, rr } = G.FarmArt._'),('const { ell, rr, cap } = F._','const { ell, rr, cap } = { ...window.FarmArt._, ...F._ }')).replace('const { flat, rr } = G.FarmArt._','const { flat, rr } = window.FarmArt._')   # 더하는 얼굴(목도리 아이·모자 벗은 아저씨)
    q=q.replace('})(window);','})(W2);')
    if n=='mk': q='var W2={};\n'+quick(mkGame(q),0)+extra()+'\nwindow.FarmArt2=W2.FarmArt;'
    else: q=q.replace('const { flat, rr } = G.FarmArt._','const { flat, rr } = { ...window.FarmArt, ...window.FarmArt._, ...G.FarmArt, ...G.FarmArt._ }');q='var W2={FarmArt:window.FarmArt2};\n'+q+'\nwindow.Portraits=W2.Portraits;'
    put('teotbat-fa-%s.js'%n,B+'(function(){\n'+q+'\n})();\n')

# 이야기 장소 그림: 부엌·버스 정류장·마루의 밤·내 방 창·요리 여섯·옛 사진·물건. 밭 그림 도구(FarmArt)를 같이 쓰고, 무거워서 게임이 열린 뒤 뒤에서 불러온다
q=''
def pt(s,a,b,n=1):
    assert s.count(a)==n,('못 찾음',s.count(a),a[:70]); return s.replace(a,b)
def feastq(t):   # 23일 한 상 고침. 원본 moments.js 에도 넣어 두었으니, 옛 원본을 가져올 때만 여기서 넣는다
    if 'F.feastPrep' in t: return t
    # 23일 한 상을 나눠 굽기: F.feastPrep(종류, 값) 이 큰 조각(사람·집·산·나무·상)을 하나씩 굽는 일 목록을 돌려준다. 다 하고 나서 SCREENS.feast 를 부르면 금방 모인다
    t=pt(t,"SCREENS: SC, hanok, ridges, fig } = F,","SCREENS: SC, stage: stage0, hanok: hanok0, ridges: ridges0, fig: fig0 } = F,"); i=t.index("SCREENS: SC, stage: stage0"); j=t.rindex("const F = G.FarmArt",0,i); t=t[:j]+t[j:i].replace(" stage,","")+t[i:]
    t=pt(t,"const oldFeast = SC.feast,","""const PRE = { on: 0, q: [], m: new Map() }, tiny = F._.mk(2, 2), dum = () => { const s = new Px(4, 4); s.top = () => 0; return s; }, lazy = (k, f) => { if (PRE.on) { if (!PRE.m.has(k)) { PRE.m.set(k, 0); PRE.q.push(() => PRE.m.set(k, withSnow(0, f))); } return dum(); } return PRE.m.get(k) || f(); };
const hanok = (...a) => lazy('hanok' + a, () => hanok0(...a)), ridges = (...a) => lazy('ridges' + a, () => ridges0(...a)), plum = (...a) => lazy('plum' + JSON.stringify(a), () => F.plum(...a)), fig = (n, q) => { if (!PRE.on) return fig0(n, q); PRE.q.push(() => fig0(n, q)); return { c: tiny, s: dum(), cx: 0, foot: 0 }; };
const stage = (kind, o, build) => { if (!PRE.on) return stage0(kind, o, build); const ph = kind === 'phone', ents = [], push = () => ents.push({}), Z = { W: ph ? 440 : 800, H: ph ? 940 : 450, ph, bg: new Px(1, 1), tm: 0, sun: F.SUN.day, lamps: [], ents, add: push, put: push, who: push }; build(Z, o); };
F.feastPrep = (kind, o) => { const Q = Px.prototype, ks = ['part', 'each', 'blit', 'outline', 'box', 'cv'], old = ks.map(k => Q[k]); PRE.on = 1; PRE.q = []; try { ks.forEach(k => { Q[k] = k === 'cv' ? () => tiny : function () { return this; }; }); SC.feast(kind, o); } finally { ks.forEach((k, i) => { Q[k] = old[i]; }); PRE.on = 0; } return PRE.q; };
F.feastFree = () => PRE.m.clear();
const oldFeast = SC.feast,""")
    t=pt(t,"cvOf = (k, f) => memo(k, () => f().cv());","cvOf = (k, f) => { const w = () => memo(k, () => f().cv()); if (!PRE.on || cache[k]) return w(); PRE.q.push(w); return tiny; };")
    t=t.replace("F.plum(","plum(").replace("() => plum(...a))","() => F.plum(...a))")
    t=pt(t,"{ const s = new Px(pw + 4, pd + 24); for","{ const s = lazy('deck' + pw + ',' + pd, () => { const s = new Px(pw + 4, pd + 24); for")
    t=pt(t," Z.put(s.outline(), px + pw / 2, py, 0);"," return s.outline(); }); Z.put(s, px + pw / 2, py, 0);")
    t=pt(t,"M.spot(ph ? 350 : 664, ph ? 320 : 160, 80, 90, 2.6);","M.spot(ph ? (across ? 214 : 106) : 640, ph ? 414 : 306, ph && across ? 200 : 90, 80, ph ? 1.6 : 3.4);")   # 남매 자리에 볕
    # 23일 남매: 서 있던 만석·미경을 앉힌다. 나란히(side) = 둘이 붙어 앞만, 마주(across) = 서로 본다. 그 자리에 있던 사람은 뒤에 선다. 화가 그림이 새로 오면 이 묶음은 지운다
    t=pt(t,"sit = (n, x, y, q, fps = .7, ck = 1) => { if (nn++ >= came) return;","sit = (n, x, y, q, fps = .7, ck = 1) => { if (nn++ >= came) return; if (SB[n]) [x, y, q, ck] = SB[n];")
    t=pt(t,"\n  if (ph) { const y1 = 446; sit('bonggu'","""
  const M1 = d => E({ turn: d, look: d, arms: 'lap', mood: 'calm', lean: d * 2, k: 1.08 }, { ...eats(d, 'chew'), k: 1.08 }), M2 = d => E({ turn: d, look: d, arms: 'lap', mood: 'calm', lean: d * 2, k: 1.08 }, { ...eats(d), k: 1.08 }), up = (x, y, t) => [x, y, std(t, 'chew'), 0];
  const SB = ph ? (across ? { boss: [86, 450, M1(1), 1], mikyung: [342, 452, M2(-1), 1], bonggu: up(70, 376, 1), junho: up(372, 376, -1) } : { boss: [80, 450, M1(0), 1], mikyung: [132, 452, M2(0), 1], bonggu: up(322, 374, -1), jiyoung: up(376, 376, -1) }) : across ? { boss: [604, 336, M1(1), 1], mikyung: [674, 336, M2(-1), 1], h1: up(690, 218, -1), mom: up(112, 214, 1) } : { boss: [618, 336, M1(0), 1], mikyung: [666, 338, M2(0), 1], h1: up(700, 220, -1), mom: up(656, 216, -1) };
  if (ph) { const y1 = 446; sit('bonggu'""")
    return t
for n in ('figures','places','moments','props2','scenes2','scenes3','scenes4','scenes5'):   # 요리는 teotbat_cook_sync.py 가 따로
    t=src(n)
    if n=='props2': t=t.replace("twiglady: { hair: 'brown', hs: 'perm', top: 'purple', quilt: 1, coat: 3, scarf: 'must', bottom: 'brown', shoe: 'black',","twiglady: { hair: 'black', hs: 'perm', top: 'red', flower: 'must', apron: 'must', bottom: 'purple', shoe: 'black',")   # 가지 든 아주머니: 말할 때 얼굴(party)과 같은 머리·옷
    if n=='places':
        # 부엌: 할머니 자리에 그 장면의 사람. 없으면 비움
        t=pt(t,"Z.who(pose(stand, 'halmoni', { turn: -1, mood: 'smile', arms: 'one' }), sx + 244, sy + 14, .8);","(o.who || []).slice(0, 2).forEach((n, i) => Z.who(pose(stand, n, { turn: -1, mood: 'smile', arms: 'one' }), sx + 244 + i * 44, sy + 14 + i * 8, .8, i * .3));")
        # 버스: 첫날은 눈 덮인 정류장에 기사님만
        t=pt(t,"Z.who(pose(stand, 'halmoni', { turn: -1, arms: 'one', mood: 'laugh' }), dx - 6, gy + 2, .7, .3); {","if (!o.snow) Z.who(pose(stand, 'halmoni', { turn: -1, arms: 'one', mood: 'laugh' }), dx - 6, gy + 2, .7, .3); {")
        t=pt(t,"return P.grass.c[n > .6 ? 4 : n > .3 ? 3 : 2]; }); });\n  const x0 = ph ? 0 : 60;","return (o.snow ? P.snow : P.grass).c[n > .6 ? 4 : n > .3 ? 3 : 2]; }); });\n  const x0 = ph ? 0 : 60;")
        t=pt(t,"if (fld && (y - hz) > 8) {","if (fld && !o.snow && (y - hz) > 8) {")
        t=pt(t,"withSnow(0, () => { { const R = ridges(W, hz + 10, 1, 4, 'day'); Z.top","withSnow(o.snow || 0, () => { { const R = ridges(W, hz + 10, o.snow ? 0 : 1, 4, 'day'); Z.top")
        t=pt(t,"F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, dx - 40, gy - 56, (t % 3) / 2);","if (!o.snow) { F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, dx - 40, gy - 56, (t % 3) / 2); }")
        # 마루의 밤: 전화 말고 다른 밤 장면에도 쓴다
        # 창: 남의 집 창(그림자 여럿)
        t=pt(t,"return c ? S : undefined; }); }), wx, wy);","return c ? S : undefined; }); if (o.sil) o.sil(s, ww, wh, S); }), wx, wy);")
        t=pt(t,"Z.who(pose(stand, 'me', { back: 1 }), ph ? 200 : 372, fl + (ph ? 120 : 38), .6);","if (!o.sil) Z.who(pose(stand, 'me', { back: 1 }), ph ? 200 : 372, fl + (ph ? 120 : 38), .6);")
        t=pt(t,"top(g, t) { F.petals(g, W, H, t, 12); }, ui","top(g, t) { if (!o.cold) F.petals(g, W, H, t, 12); }, ui")
    if n=='scenes2':
        # 손님 창 글자는 게임이 쓴다(o.ui: wrap·say·tag·btn·sign·lh·lc, 휴대폰 16px). 휴대폰은 눈에 띈 것을 단추 위로 쌓아 겹치지 않게
        i=t.index("F.Win.guest = (g,");j=t.index("SC.guest = ",i);w=t[i:j]
        w=pt(w,"PT = G.Portraits, ph = vh > vw,","PT = G.Portraits, UI9 = o.ui || { wrap: F.wrapT, say: F.sayAt, tag: (g, s, x, y) => g.drawImage(F.tag(s), x, y), btn: (g, s, x, y, w) => g.drawImage(F.btnT(s, w, 0), x, y), lh: 19, lc: 17 }, ph = vh > vw,")
        w=w.replace("F.wrapT(","UI9.wrap(").replace("F.sayAt(","UI9.say(").replace("wrap: F.wrapT, say: F.sayAt","wrap: F.wrapT, say: F.sayAt")
        w=pt(w,"Math.max(1, l.length) * 19)","Math.max(1, l.length) * UI9.lh)");w=pt(w,"Math.max(0, l.length - 2) * 19;","Math.max(0, l.length - 2) * UI9.lh;");w=pt(w,"y + 15 + i * 19)","y + 15 + i * UI9.lh)")
        w=pt(w,"13 + q.length * 17","13 + q.length * UI9.lc");w=pt(w,"cy + 9 + i * 17)","cy + 9 + i * UI9.lc)")
        w=pt(w,"y = ph ? by - h - 22 :","Yb = top - 12 - btns.length * 40, Hc = cl.length ? 13 + UI9.wrap(clue, vw - 224).length * UI9.lc : 0, Yc = Math.min(by + 26, Yb - Hc - 6), y = ph ? Math.min(by - h - 22, cl.length ? Yc - h - 8 : 999) :")
        w=pt(w,"cy = ph ? by + 26 : ty","cy = ph ? Yc : ty");w=pt(w,"top - 92 + i * 40","Yb + i * 40")
        w=pt(w,"X = ph ? vw - 14 - bw : tx + 4 + i * (bw + 8), Y = ph ? Yb + i * 40 : ty;","X = ph ? vw - 14 - bw : tx + w + 14, Y = ph ? Yb + i * 40 : Math.max(52, y + 14) + i * 40;")   # 피시: 단추는 말풍선 오른쪽(좌판 물건과 겹치지 않게)
        w=pt(w,"g.drawImage(F.tag(name), tx + 12, y - 9);","UI9.tag(g, name, tx + 12, y - 9);")
        w=pt(w,"g.drawImage(F.btnT(q, bw, 0), X, Y);","UI9.btn(g, q, X, Y, bw, i);")
        w=pt(w,"g.drawImage(sign9(q.name || '', on ? 1 : 0), cx - (sign9(q.name || '', on ? 1 : 0).width >> 1), y + 31);","if (UI9.sign && UI9.sign(g, q.name, cx, y + 31, on, on => sign9('', on))) ; else g.drawImage(sign9(q.name || '', on ? 1 : 0), cx - (sign9(q.name || '', on ? 1 : 0).width >> 1), y + 31);")
        w=pt(w,"memo('gha' + k, () => { const s = new Px(170, 150);","memo('gha' + k + rows, () => { const s = new Px(170, 150 + (ph ? rows - 1 : 0) * 114);")
        w=pt(w,"s.part(cap(X(70), 148, X(37), 66, 19, 13), P.cream,","s.part(ph && rows > 1 ? or(cap(X(70), 148, X(37), 66, 19, 13), cap(X(70), 148, X(74), 148 + rows * 114, 19, 20)) : cap(X(70), 148, X(37), 66, 19, 13), P.cream,")   # 휴대폰: 팔이 화면 아래까지
        t=t[:i]+w+t[j:]
    if n=='moments':
        # 첫날 버스는 눈 덮인 옛 그림, 24일은 할머니가 내리는 새 그림
        t=feastq(t)
        t=pt(t,"SC.bus = (kind, o = {}) => stage(","const bus0 = SC.bus; SC.bus = (kind, o = {}) => o.snow ? bus0(kind, o) : stage(")
    if n=='scenes3':
        # 공책·장 끝 사진·끝판: 글자와 단추는 게임이 쓴다(o.ui: w·wrap·say·btn·lh). 없으면 화가 글자 그대로
        import re
        t=pt(t,"const say = (g, str, x, y, col = C.ink) => F.sayAt(","let U3 = null; const LN = () => U3 ? U3.lh : 18, Tw = s => U3 ? U3.w(s) : T(s).w, BT = (g, s, x, y, w, hot, id) => U3 ? U3.btn(g, s, x, y, w, hot, id) : g.drawImage(F.btnT(s, w, hot), x, y);\nconst say = (g, str, x, y, col = C.ink) => U3 ? U3.say(g, str, Math.round(x), Math.round(y), col) : F.sayAt(")
        t=pt(t,'if (day === 18 || day === 23) { const sw = 62 * K,','if ((day === 18 || day === 23) && o.sign) { /* 고른 간판 */ const t = T(o.sign, P.wood.l, 1), bp = K < 1.4 ? 4 : 5, bw = t.w + 22, bh = t.h + bp * 2, sx = Math.round(IW / 2 - bw / 2), sy = tall ? Math.round(ay + ah * .4 - bh) : 1; s.part(rr(sx, sy, bw, bh, 3), P.wood, { r: 2, base: .62 }); s.part(rr(sx + 3, sy + 3, bw - 6, bh - 6, 2), P.cream, { r: 1, base: .8 }); s.blit(t, sx + 11, sy + bp); }\n    else if (day === 18 || day === 23) { const sw = 62 * K,');t=pt(t,"memo(['gph', day, f, w, c, pw, ph, K, o.me, o.foot].join('|'), make)","memo(['gph', day, f, w, c, pw, ph, K, o.me, o.foot, o.sign].join('|'), make)")   # 단체 사진에 고른 간판 글씨
        i=t.index("const bal = (str, w)");h,w=t[:i],t[i:]
        h=pt(h,"x - T(str).w / 2","x - Tw(str) / 2")
        w=w.replace("F.wrapT(","WR(");w="const WR = (s, w) => U3 ? U3.wrap(s, w) : F.wrapT(s, w);\n"+w
        w=re.sub(r"\bT\(([\w.]+)\)\.w",r"Tw(\1)",w)
        w,k=re.subn(r"g\.drawImage\(F\.btnT\(([\w.]+), (\w+), ([\w.]+)\), ([^,]+), (\w+)\)",lambda m:"BT(g, %s, %s, %s, %s, %s, '%s')"%(m[1],m[4],m[5],m[2],m[3],{'next':'next','hook':'hook','btn':'endok'}.get(m[1],'')),w);assert k==4,('못 찾음',k,'단추')
        w=pt(w,"low = ph && vh < 760","low = 0");w=pt(w,"(low ? 10 : 34)","46")   # 휴대폰: 제목판이 소리·닫기 단추 아래로
        w=pt(w,"b.hot, '')","b.hot, b.id)")
        for a,b in (("Rl.length * 18","Rl.length * LN()"),("A.length * 18","A.length * LN()"),("(crop ? 18 : 0)","(crop ? LN() : 0)"),("P.leaf.c[0]); y += 18;","P.leaf.c[0]); y += LN();"),("P.brown.c[1]); y += 18;","P.brown.c[1]); y += LN();"),("INK2); y += 18; });","INK2); y += LN(); });"),("44 + PH + L.length * 18","44 + PH + L.length * LN()"),("PH + i * 18, INK2","PH + i * LN(), INK2"),("r.length * 18 + 8, 0)","r.length * LN() + 8, 0)"),("ty + j * 18","ty + j * LN()"),("ty += r.length * 18 + 8","ty += r.length * LN() + 8")): w=pt(w,a,b)
        w=pt(w,"/* ───────── 보기 화면 ───────── */","for (const k of ['notebook', 'photo', 'dayrope', 'dayCard', 'roads']) { const f = F.Win[k]; F.Win[k] = (g, t, vw, vh, o = {}) => { U3 = o.ui || null; try { return f(g, t, vw, vh, o); } finally { U3 = null; } }; }\n/* 뒤에서 미리 굽는 일꾼이 부른다 */ F.photoSize = photoSize;\n/* ───────── 보기 화면 ───────── */")
        t=h+w
    if n=='scenes2': t=pt(t,'return { low: 1, shade: .3, mood: \'day\', near: 5,','return { shade: .3, mood: \'day\', near: 5,')
    if n=='scenes4': t=pt(t,'return { low: 1, shade: .3,','return { shade: .3,')   # 눕힌 휴대폰에서 머리가 잘리지 않게 가운데를 보인다
    if n=='scenes5':   # 부엌에 그 장면의 사람을 세운다(화가 판은 24일 할머니만)
        t=pt(t,"if (ppl && day > 23) Z.who(pose(stand, 'halmoni', { turn: -1, mood: 'smile', arms: 'one' }), sx + 244, sy + 14, .8);","if (ppl) (o.who || []).slice(0, 2).forEach((n, i) => Z.who(pose(stand, n, { turn: -1, mood: 'smile', arms: 'one' }), sx + 244 + i * 44, sy + 14 + i * 8, .8, i * .3));")
    q+=t+'\n'
q+=ed(src('props-3'),("wrap('alley', o => yes(o.lamp), (kind, o) => { const q = lampOn(kind, 'alley'), b = A.BALL[kind]; return +o.lamp > 1 ?","/* lamp: 3 = 막차 타러 뛰던 지영 씨가 등 밑을 걸어간다 */\nconst stroll = kind => { const ph = kind === 'phone', k = ph ? .95 : 1.15, y = A.BALL[kind][1] + 6, st = [0, 1].map(i => fig('jiyoung', { k, legs: 'stand', turn: 1, arms: 'rest', mood: 'smile', bob: i })), x0 = ph ? 70 : 150, x1 = ph ? 380 : 620; return (g, t) => { const u = Math.min(1, t / 9), x = x0 + (x1 - x0) * u, s = Math.floor(t * 3.4) % 2, f = st[s], up = s ? 2 : 0, L = Math.round(x), sw = u < 1 ? (s ? 1 : -1) : 0; g.globalAlpha = .4; g.fillStyle = '#2f2c66'; g.fillRect(Math.round(x - 16 * k), y - 2, Math.round(34 * k), 4); g.globalAlpha = 1; const h = f.c.height, cut = Math.round(f.foot - 26 * k), dx = L - f.cx, dy = Math.round(y - f.foot) - up; g.drawImage(f.c, 0, 0, f.c.width, cut, dx, dy, f.c.width, cut); /* 다리 둘을 번갈아 내딛는다 */ const m = Math.round(f.cx), n = h - cut; g.drawImage(f.c, 0, cut, m, n, dx + sw * 4, dy + cut + (sw > 0 ? 0 : up), m, n); g.drawImage(f.c, m, cut, f.c.width - m, n, dx + m - sw * 4, dy + cut + (sw < 0 ? 0 : up), f.c.width - m, n); }; };\nwrap('alley', o => yes(o.lamp), (kind, o) => { const q = lampOn(kind, 'alley'), b = A.BALL[kind]; return +o.lamp === 3 ? { ...q, move: stroll(kind) } : +o.lamp > 1 ?")).rstrip()+'\n'                                       # 동전으로 산 것들(3회차): 그대로
for a_,b_ in (("wx: (o && o.wx) || T.wx || '' }; };", "wx: (o && o.wx) || T.wx || (k === 'night' && +(o && o.day) === 12 ? 'cloud' : '') }; };   // 12일 밤은 먹구름"),
  ('const mx = Math.round(w * .74), my = Math.round(h * .22); ', "const mx = Math.round(w * .74), my = Math.round(h * .22); if (wx === 'cloud') g.drawImage(F.nightCloud(g, w, hz, () => 1, mx, my), 0, 0); "),
  ('return (g, t) => { if (moon) {', "const cl = T.wx === 'cloud' ? F.nightCloud(null, W, Math.max(1, Math.ceil(ymax)), (x, y) => (d[(y * W + x) * 4 + 3] ?? 255) < 40 && y < Z.top(x) - 1, mx, my) : null; return (g, t) => { if (cl) g.drawImage(cl, 0, 0); if (moon) {"),
  ("btn = o.v === 'button', hz = ph ? 262 : 118; yard(Z, 'day', hz,", "btn = o.v === 'button', hz = ph ? 262 : 118; yard(Z, btn ? 'day' : 'dusk', hz,"),
  ("return { shade: .32, mood: 'day', near: 5, light(M) { M.fill(5.3).edge = 1.8;", "return { shade: .32, mood: btn ? 'day' : 'dusk', near: 5, light(M) { M.fill(btn ? 5.3 : 4.6).edge = 1.8;"),
  ("mood: 'day', near: 6, light(M) { M.fill(5.5).edge = 1.5;", "mood: 'dusk', near: 5.4, light(M) { M.fill(5.5).edge = 1.5;"),): q=q.replace(a_,b_)   # 12일 밤 먹구름, 24일 저녁상과 얼굴 그림은 노을 빛
put('teotbat-fa-place.js',B+q+'window.FarmArt3=window.FarmArt;\n')
from teotbat_fast import fast                                        # 굽기 빠르게(점은 그대로): 밭·빛·얼굴·장터 그림에 저절로 끼운다
from teotbat_fit import fit                                          # 글과 그림 맞춤(손으로 고친 자리)을 맨 끝에 다시 입힌다
for n,x in OUT.items():
    x=fit(n,fast(n[11:-3],x))
    if os.environ.get('ONLY') and n[11:-3] not in os.environ['ONLY'].split(','): continue
    p=J+n;old=open(p).read() if os.path.exists(p) else ''
    if old!=x: open(p,'w').write(x);print('바뀜',n,len(x)//1024,'KB')
print('끝')

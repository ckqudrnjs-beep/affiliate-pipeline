# 화가 그림 → 저장소 사본. 원본은 읽기만 하고, 게임에 붙이는 몇 줄은 여기서 자동으로 넣는다(그림이 바뀌면 다시 돌리면 끝).
# 붙일 자리 글이 바뀌었으면 '못 찾음'으로 멈추고 아무 파일도 쓰지 않는다. 쓰는 법: teotbat_art_sync.sh [새 그림 폴더] [장터 그림 폴더]
# 장터 그림 폴더에 - 를 주면 장터 바탕(fa-mk)은 건드리지 않는다. 얼굴·큰 인물(portraits.js)은 새 그림 폴더 쪽에서 가져온다. 새 그림 폴더에 없는 파일은 새그림-4/코드 → 새그림-3 차례로 찾는다.
import os,sys
G='/mnt/project-files/5raksil-farm/';a=(sys.argv[1:]+['',''])[:2];M=(a[1] or G+'새그림-장터').rstrip('/')+'/';DIR=[x for x in (a[0],G+'새그림-4/코드',G+'새그림-3') if x]
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','playground/static/js/');OUT={}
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
 ("if (time === 'night' && st.me) { const p = st.me.x != null","if (time === 'night' && (st.me || st.lamp)) { const p = st.lamp ? st.lamp : st.me.x != null"),
 ("p.mode || 0, p.cover ? 1 : 0]","p.mode || 0, p.cover ? 1 : 0, p.h ? 1 : 0]"),
 ("frames(q, kind, se, t, vw, vh, ox, oy, st.noUI);","{ const V = st.view; if (V) frames(q, kind, se, t, V[2], V[3], -V[0], -V[1], false); else frames(q, kind, se, t, vw, vh, ox, oy, st.noUI); }"),
 ("setCell, wear });","setCell, wear, ICON, uiTool: tool, uiBtn: btn, uiDrop: drop, rim, dark, foot });"),
)
put('teotbat-fa-field.js',B+s)
# ── 나머지 새 그림(계절·도구·사람·빛·물건·화면 틀·장면)은 그대로
for n in ('season','art','people','light','items','ui','screens','talk'):
    t=src(n)
    if n=='screens': t=ed(t,('(r.ui && r.ui(g, t, vw, vh)) || []','(!F.NOUI && r.ui && r.ui(g, t, vw, vh)) || []'))   # 그림 속 단추·대사창은 게임이 그린다
    if n=='light': t=t.replace('v = n(x) * (1 - u) + n(x + W) * u, e =','v = n(x) * (1 - u) + n(x - W) * u, e =')   # 안개 띠가 이어지는 곳에 세로 금이 보이던 것(원본이 고쳐지면 아무 일 없음)
    put('teotbat-fa-%s.js'%n,B+t)
# 장터 그림(FarmArt2)과 대화 얼굴(Portraits): 밭 그림 도구와 이름이 겹치지 않게 따로 가둔다
for n,q in (() if M=='-/' else (('mk',open(M+'art.js').read()),))+(('face',src('portraits')),):
    assert '})(window);' in q
    q=q.replace('})(window);','})(W2);')
    if n=='mk': q='var W2={};\n'+q+'\nwindow.FarmArt2=W2.FarmArt;'
    else: q='var W2={FarmArt:window.FarmArt2};\n'+q+'\nwindow.Portraits=W2.Portraits;'
    put('teotbat-fa-%s.js'%n,B+'(function(){\n'+q+'\n})();\n')

# 이야기 장소 그림: 부엌·버스 정류장·마루의 밤·내 방 창·요리 여섯·옛 사진·물건. 밭 그림 도구(FarmArt)를 같이 쓰고, 무거워서 게임이 열린 뒤 뒤에서 불러온다
q=''
def pt(s,a,b,n=1):
    assert s.count(a)==n,('못 찾음',s.count(a),a[:70]); return s.replace(a,b)
for n in ('figures','places','cook','moments'):
    t=src(n)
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
    if n=='moments':
        # 첫날 버스는 눈 덮인 옛 그림, 24일은 할머니가 내리는 새 그림
        t=pt(t,"SC.bus = (kind, o = {}) => stage(","const bus0 = SC.bus; SC.bus = (kind, o = {}) => o.snow ? bus0(kind, o) : stage(")
    q+=t+'\n'
put('teotbat-fa-place.js',B+q+'window.FarmArt3=window.FarmArt;\n')
for n,x in OUT.items():
    p=J+n;old=open(p).read() if os.path.exists(p) else ''
    if old!=x: open(p,'w').write(x);print('바뀜',n,len(x)//1024,'KB')
print('끝')

# 할머니 텃밭 그림 굽기 빠르게: 그려지는 점은 하나도 바꾸지 않고, 셈하는 방법만 바꾼다(tools/teotbat_fast_check.js 가 점 하나하나 견준다).
# art_sync 가 그림을 옮길 때 저절로 끼운다. 따로 돌리면(python tools/teotbat_fast.py) 저장소 사본에 바로 끼운다. 이미 끼워져 있으면 아무 일 없음.
import os,re
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','playground/shelf/teotbat/js/')
MARK='/* 빠른 굽기 */'
# 모양마다 있을 수 있는 네모(.b)를 달아, 큰 그림에 작은 덩어리를 얹을 때 그 네모만 훑는다
BOX=MARK+""" const bx = (f, a, b, c, d) => { f.b = [a - 1, b - 1, c + 1, d + 1]; return f; };
"""
SHAPE=[
 ("const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;",
  BOX+"const ell = (cx, cy, rx, ry) => bx((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, cx - Math.abs(rx), cy - Math.abs(ry), cx + Math.abs(rx), cy + Math.abs(ry));"),
 ("const rect = (x0, y0, w, h) => (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;",
  "const rect = (x0, y0, w, h) => bx((x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h, x0, y0, x0 + w, y0 + h);"),
 ("const rr = (x0, y0, w, h, r) => (x, y) => { if (x < x0 || y < y0 || x > x0 + w - 1 || y > y0 + h - 1) return false; const dx = Math.max(x0 + r - x, x - (x0 + w - 1 - r), 0), dy = Math.max(y0 + r - y, y - (y0 + h - 1 - r), 0); return dx * dx + dy * dy <= r * r + .6; };",
  "const rr = (x0, y0, w, h, r) => bx((x, y) => { if (x < x0 || y < y0 || x > x0 + w - 1 || y > y0 + h - 1) return false; const dx = Math.max(x0 + r - x, x - (x0 + w - 1 - r), 0), dy = Math.max(y0 + r - y, y - (y0 + h - 1 - r), 0); return dx * dx + dy * dy <= r * r + .6; }, x0, y0, x0 + w, y0 + h);"),
 ("const cap = (x0, y0, x1, y1, r, r2 = r) => (x, y) => { const dx","const cap = (x0, y0, x1, y1, r, r2 = r) => bx((x, y) => { const dx"),
 ("return (x - x0 - dx * q) ** 2 + (y - y0 - dy * q) ** 2 <= k * k; };",
  "return (x - x0 - dx * q) ** 2 + (y - y0 - dy * q) ** 2 <= k * k; }, Math.min(x0, x1) - Math.max(Math.abs(r), Math.abs(r2)), Math.min(y0, y1) - Math.max(Math.abs(r), Math.abs(r2)), Math.max(x0, x1) + Math.max(Math.abs(r), Math.abs(r2)), Math.max(y0, y1) + Math.max(Math.abs(r), Math.abs(r2)));"),
 ("const poly = p => (x, y) => { let c = false;","const poly = p => bx((x, y) => { let c = false;"),
 ("* (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };",
  "* (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }, Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1])));"),
 ("const rot = (cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => {","const rot = (cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a), R = Math.max(Math.abs(rx), Math.abs(ry)); return bx((x, y) => {"),
 ("return (X / rx) ** 2 + (Y / ry) ** 2 <= 1; }; };","return (X / rx) ** 2 + (Y / ry) ** 2 <= 1; }, cx - R, cy - R, cx + R, cy + R); };"),
 ("const or = (...f) => (x, y) => f.some(g => g(x, y));",
  "const or = (...f) => { const u = (x, y) => { for (let i = 0; i < f.length; i++) if (f[i](x, y)) return true; return false; }; if (f.every(g => g.b)) u.b = [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...f.map(g => g.b[i]))); return u; };"),
]
# 덩어리 칠하기: 네모 안만 훑고, 둘레 (2r+1)² 점 더하기는 쌓은 합(누적 합)으로 한 번에. 값은 정수라 옛 셈과 똑같다
PART=MARK+""" part(f, ramp, o = {}) {
    const { w, h, p: pp, o: po } = this, r = o.r ?? 3, k = o.k ?? 1.5, base = o.base ?? .5, C_ = ramp.c, n = C_.length, B = f.b && f.b.every(Number.isFinite) ? f.b : [0, 0, w, h];
    const bx0 = Math.max(0, Math.floor(B[0])), by0 = Math.max(0, Math.floor(B[1])), bx1 = Math.min(w, Math.ceil(B[2]) + 1), by1 = Math.min(h, Math.ceil(B[3]) + 1); if (bx1 <= bx0 || by1 <= by0) return this;
    const R = Math.max(1, Math.ceil(r)), mw = bx1 - bx0 + R * 2 + 2, mh = by1 - by0 + R * 2 + 2, ax = bx0 - R - 1, ay = by0 - R - 1, m = new Uint8Array(mw * mh); let X0 = w, Y0 = h, X1 = -1, Y1 = -1;
    for (let y = by0; y < by1; y++) for (let x = bx0, i = (y - ay) * mw + bx0 - ax; x < bx1; x++, i++) if (f(x, y)) { m[i] = 1; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
    if (X1 < 0) return this;
    if (o.line !== false) for (let y = Math.max(0, Y0 - 1); y <= Math.min(h - 1, Y1 + 1); y++) for (let x = Math.max(0, X0 - 1); x <= Math.min(w - 1, X1 + 1); x++) { const i = y * w + x, j = (y - ay) * mw + x - ax; if (!m[j] && pp[i] && (m[j - 1] || m[j + 1] || m[j - mw] || m[j + mw])) pp[i] = o.lc || ramp.l; }
    const S = new Int32Array(mw * mh), fn = o.fn, whole = Number.isInteger(r) && r > 0, g = whole ? (2 * r + 1) ** 2 : 0; if (whole) for (let y = 1; y < mh; y++) { let s = 0; for (let x = 1, i = y * mw + 1; x < mw; x++, i++) S[i] = S[i - mw] + (s += m[i]); }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const j = (y - ay) * mw + x - ax; if (!m[j]) continue; let gx = 0, gy = 0, gg = g;
      if (whole) { const a = j - (r + 1) * mw, b = j + r * mw, L0 = -r - 1, l = S[b - 1] - S[a - 1] - S[b + L0] + S[a + L0], q = S[b + r] - S[a + r] - S[b] + S[a], t = S[j - mw + r] - S[a + r] - S[j - mw + L0] + S[a + L0], u = S[b + r] - S[j + r] - S[b + L0] + S[j + L0]; gx = q - l; gy = u - t; }
      else for (let c = -r; c <= r; c++) for (let i = -r; i <= r; i++) { const v = m[j + c * mw + i]; gx += v * Math.sign(i); gy += v * Math.sign(c); gg++; }
      const l = base + k * (gx * .55 + gy * .85) / gg * .8 + (fn ? fn(x, y) : 0), i = y * w + x; pp[i] = C_[Math.max(0, Math.min(n - 1, Math.floor(l * n)))]; po[i] = ramp.l; }
    return this;
  }
"""
# 붓: 새 빛으로 처음 물들일 때 한 장에 쓸 시간(M.due)을 넘기면 나머지는 다음 장으로 미룬다(M.miss)
BRUSH=("if (!e) { if (!c._px) c._px","if (!e) { if (M.due) { if (performance.now() > M.due) { M.miss = 1; return; } } if (!c._px) c._px")
CV=("new Uint32Array(d.data.buffer).set(this.p.map(snap));",
    "{ const q = new Uint32Array(d.data.buffer), s = this.p; let a = 0, b = 0; for (let i = 0; i < s.length; i++) { const v = s[i]; if (v !== a) { a = v; b = snap(v); } q[i] = b; } if (s.length <= 12000) c._px = q; }")
# 눕힌 그림자: 점마다 fillRect 를 부르지 않고 한 장에 모아 한 번에 찍는다
CAST1=("g.fillStyle = SH;\n  for (let y = 0; y < Math.min(foot, s.h); y++) { const d = foot - y; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) g.fillRect(Math.round(x + d * kx), Math.round(d * ky) + 1, 1, 1); }",
       "const im = g.createImageData(c.width, c.height), q = new Uint32Array(im.data.buffer), W = c.width, H = c.height;\n  for (let y = 0; y < Math.min(foot, s.h); y++) { const d = foot - y, Y = Math.round(d * ky) + 1; if (Y < 0 || Y >= H) continue; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) { const X = Math.round(x + d * kx); if (X >= 0 && X < W) q[Y * W + X] = 0xff662c2f; } }\n  g.putImageData(im, 0, 0);")
CAST2=("g.fillStyle = '#2f2c66'; for (let y = 0; y < h; y++) { const d = foot - y; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) g.fillRect(Math.round(x + ox + d * kx), Math.round(d * ky) + 1, 1, 1); }",
       "const im = g.createImageData(c.width, c.height), q = new Uint32Array(im.data.buffer), W = c.width, H = c.height; for (let y = 0; y < h; y++) { const d = foot - y, Y = Math.round(d * ky) + 1; if (Y < 0 || Y >= H) continue; for (let x = 0; x < s.w; x++) if (s.p[y * s.w + x]) { const X = Math.round(x + ox + d * kx); if (X >= 0 && X < W) q[Y * W + X] = 0xff662c2f; } } g.putImageData(im, 0, 0);")
# 바탕 다시 굽기: 밭 한 칸이 바뀌면 달라진 점만 다시 물들인다(빛은 그대로라 위에 선 그림도 다시 물들이지 않는다)
BAKE=MARK+""" bake(key, vw, vh, ox, oy, paint) { const k = [key, vw, vh, ox, oy].join('|'); if (k === this.bk) return this; this.bk = k; const hold = this.fires, vk = [ox, oy, vw, vh].join(), same = this.im && this.vk === vk && this.ox === ox && this.oy === oy;
    const c = RAW[vw + 'x' + vh] || (RAW[vw + 'x' + vh] = F._.mk(vw, vh)), g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, vw, vh); g.setTransform(1, 0, 0, 1, ox, oy); g.imageSmoothingEnabled = false; paint(g); g.setTransform(1, 0, 0, 1, 0, 0);
    const im = g.getImageData(0, 0, vw, vh), d = new Uint32Array(im.data.buffer); let x0 = 0, y0 = 0, x1 = vw, y1 = vh;
    if (!same) { this.vk = ''; this.view(ox, oy, vw, vh); this.gen = (this.gen || 0) + 1; this.ox = ox; this.oy = oy; this.vw = vw; this.vh = vh; const tb = this.tb = table(this.mood); this.A0 = this.A.slice(); this.U = d.slice(); for (const [x, y, r, sy] of hold) this.glowTo(this.A, { x, y, r, sy, k: .45 }); swap(d, this.A, tb.T, tb); this.im = im; this.base = F._.mk(vw, vh); this.base.getContext('2d').putImageData(im, 0, 0); this.C = this.A.slice(); this.flick = []; }
    else { const U = this.U, O = new Uint32Array(this.im.data.buffer), A = this.A, tb = this.tb, T = tb.T, n = d.length; let lo = n, hi = -1; x0 = vw; x1 = 0; for (let i = 0; i < n; i++) if (d[i] !== U[i]) { const v = d[i], lv = A[i]; if (lv === 15) O[i] = v; else { const id = lv << 15 | v >>> 3 & 31 | v >>> 6 & 992 | v >>> 9 & 31744; O[i] = T[id] || calc(tb, id); } if (i < lo) lo = i; hi = i; const x = i % vw; if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; }
      if (hi < 0) return this; y0 = lo / vw | 0; y1 = (hi / vw | 0) + 1; this.U = d; this.base.getContext('2d').putImageData(this.im, 0, 0, x0, y0, x1 - x0, y1 - y0); this.C.set(A); }
    this.old = []; this.dk = ''; this.dm = null; const A0 = this.A0;
    /* 불빛 흔들림: 단계 넷을 미리 물들여 달라진 점만 남긴다 */
    this.flick = hold.map(([x, y, r, sy], hi) => { if (same && this.flick[hi] && (x + ox + r < x0 || x + ox - r > x1 || y + oy + r < y0 || y + oy - r > y1)) return this.flick[hi]; return [0, .3, .62, .92].map(kk => { const B = A0.slice(), box = this.glowTo(B, { x, y, r, sy, k: kk }); if (!box) return null; const [x0, y0, w, h] = box, q = F._.mk(w, h), qg = q.getContext('2d', { willReadFrequently: true }), qi = qg.createImageData(w, h), o = new Uint32Array(qi.data.buffer); let n = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (y0 + j) * vw + x0 + i; if (B[e] !== this.A[e] && Math.abs(B[e] - this.A[e]) < 3) { o[j * w + i] = one(this.U[e], B[e], this.tb); n++; } } if (!n) return null; qg.putImageData(qi, 0, 0); return [q, x0, y0]; }); }); return this; }
"""
# 일꾼이 보낸 빛판(TBBake.LT)을 되살린다. 없으면 null → 그 자리에서 굽는다
FROM="""F.lightFrom = key => { const B = G.TBBake, m = B && B.LT && B.LT[key]; if (!m) return null; delete B.LT[key]; const v = m.v, M = Object.create(LightMap.prototype), tb = table(v.mood); for (let i = 0; i < m.ti.length; i++) tb.T[m.ti[i]] = m.tv[i]; for (const k of ['W', 'H', 'mood', 'edge', 'soft', 'fires', 'vk', 'bk', 'vw', 'vh', 'ox', 'oy', 'f', 'V', 'A', 'A0', 'U']) M[k] = v[k]; M.tb = tb; M.C = M.A.slice(); M.gen = 1; M.old = []; M.dk = ''; M.dm = null; M.im = new ImageData(v.out, M.vw, M.vh); M.base = F._.mk(M.vw, M.vh); M.base.getContext('2d').putImageData(M.im, 0, 0); M.flick = v.flick.map(a => a && a.map(p => { if (!p) return null; const [w, h, buf] = p[0].$c, c = F._.mk(w, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf), w, h), 0, 0); return [c, p[1], p[2]]; })); return M; };
"""
LIGHT=[BRUSH,("const RN = {};","const RN = {}, RAW = {}; "+FROM)]
import re as _re
def bake(s):
    if MARK+' bake(' in s: return s
    i=s.index('  bake(key, vw, vh, ox, oy, paint) {'); j=s.index('  /* 움직이는 불 하나를 단계판에 얹는다.',i); return s[:i]+' '+BAKE+s[j:]
# 밭: 하루에 한 번 굽는 큰 그림들에 이름표(K:날:이름)를 붙여, 일꾼이 먼저 구워 보내면 그대로 쓴다
KEEP=("const SH = '#2f2c66', memo = (k, f) => cache[k] || (cache[k] = f());",
      "const SH = '#2f2c66', memo = (k, f) => cache[k] || (cache[k] = f()), KP = (d, k, f) => memo('K:' + d + ':' + k, f);")
FIELD=[KEEP,
 ("const bg = withSnow(sn, () => { const s = land(","const bg = KP(day, 'bg' + kind, () => withSnow(sn, () => { const s = land("),
 ("s.blit(wall(w), x, y - 24); return s; });","s.blit(wall(w), x, y - 24); return s; }));"),
 ("const h = hanok(), [hX, hY] = L.house;","const h = KP(day, 'hanok', hanok), [hX, hY] = L.house;"),
 ("const tr = plum(188, 150, 4, [89, 148, -1.45, 40, 6], se.bloom);","const tr = KP(day, 'plum' + kind, () => plum(188, 150, 4, [89, 148, -1.45, 40, 6], se.bloom));"),
 ("const j = Goods.jar(w, h), c = j.cv()","const j = KP(day, 'jar' + [w, h], () => Goods.jar(w, h)), c = j.cv()"),
 ("sprite(Goods.wood(4), hX","sprite(KP(day, 'wood4', () => Goods.wood(4)), hX"),
 ("sprite(Goods.sack('stone', 'soil'), L","sprite(KP(day, 'sack', () => Goods.sack('stone', 'soil')), L"),
 ("sprite(Goods.crate(30, sp > .5 ? 'lime' : 'must'), L","sprite(KP(day, 'crate', () => Goods.crate(30, sp > .5 ? 'lime' : 'must')), L"),
 ("[wall(w).cv(), x, y - 24]","[KP(day, 'wall' + w, () => wall(w)).cv(), x, y - 24]"),
 ("const s = junk(k, day, sn),","const s = KP(day, 'junk' + k, () => junk(k, day, sn)),"),
 ("const s = ridges(W, L.g0 + 6, se, 4, m);","const s = KP(day, 'sky' + kind + m, () => ridges(W, L.g0 + 6, se, 4, m));"),
 ("(lights[lk] = lit(D, L, kind, mood, time, st.plots.length > 12))","(lights[lk] = (F.lightFrom && F.lightFrom(kind + lk)) || lit(D, L, kind, mood, time, st.plots.length > 12))"),
 ("if (!ds.includes(parseInt(k))) delete o[k]; }","if (!ds.includes(parseInt(k))) delete o[k]; for (const k in cache) if (k.startsWith('K:') && !ds.includes(parseInt(k.slice(2)))) delete cache[k]; }"),
]
def field(s):
    for a,b in FIELD: s=one(s,a,b)
    for n in ('chimney','pump','cottage','persimmon','pine','bush','shrub','reed','rock'):
        s=_re.sub(r"sprite\("+n+r"\(((?:[^()]|\([^()]*\))*)\), ",lambda m:"sprite(KP(day, '"+n+"' + ["+_re.sub(r"P\.wood2","2",m.group(1))+"], () => "+n+"("+m.group(1)+")), ",s)
    return s
# 큰 인물: 일꾼이 구운 것을 받는 자리(bmemo). 말하는 입·깜빡임이 아직 안 왔으면 다문 입으로 잠깐 대신한다(그 자리에서 굽느라 멈추지 않게)
FACE=[("G.Portraits = { N, WHO,","G.Portraits = { memo, N, WHO,"),
 ("if (memo[id]) return memo[id]; const c = draw(k, mood,","if (memo[id]) return memo[id]; if (window.TBBake && window.TBBake.on && (t || op.blink)) return this.bust(who, mood); const c = draw(k, mood,"),
 ("Object.assign(G.Portraits, { bust(who,","Object.assign(G.Portraits, { bmemo: memo, bustIs: who => !!(D[who] || D[G.Portraits.ALIAS[who]]), bustHas: (who, mood) => !!memo[[D[who] ? who : G.Portraits.ALIAS[who], mood, 0, 0].join()], bust(who,")]
def one(s,a,b):
    if b in s: return s
    assert s.count(a)==1,('못 찾음(빠른 굽기)',s.count(a),a[:90]); return s.replace(a,b)
def part(s):
    if MARK+' part(' in s: return s
    i=s.index('  part(f, ramp, o = {}) {'); j=s.index('  outline(over)',i); return s[:i]+'  '+PART+s[j:]
def fast(n,s):
    if n=='art':
        if 'const ell0 = ' not in s:               # art_sync 의 quick() 이 모양 네모를 이미 달았으면 건너뛴다
            for a,b in SHAPE: s=one(s,a,b)
        s=one(part(s),*CV); s=one(s,*CAST1)
        assert "const SH = '#2f2c66'" in s
    if n=='light':
        s=bake(one(s,*CAST2))
        for a,b in LIGHT: s=one(s,a,b)
    if n=='field': s=field(s)
    if n=='face':
        for a,b in FACE: s=one(s,a,b)
    if n=='mk': s=part(s).replace('y++, y % 6 || (yield))','y++, y & 1 || (yield))')   # 장터 빛판: 두 줄마다 쉬어 간다
    return s
if __name__=='__main__':
    for n in ('art','light','field','face','mk'):
        p=J+'teotbat-fa-%s.js'%n; a=open(p).read(); b=fast(n,a)
        if a!=b: open(p,'w').write(b); print('바뀜',n)
    print('끝')

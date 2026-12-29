# 에잇섬 배경 소품: 모양을 코드로 짓고(Blender 파이썬 모듈 bpy) → 한 장 무늬 자리에 펴고 → 자리·법선·그늘(AO)을 구워 npz 로 내보냄.
# 색·거칠기·잔 결은 paint.py 가 그 npz 위에 칠한다(무늬만 고칠 때는 paint.py 만 다시 돌리면 됨). 좌표 = 게임과 같음(m, y 위).
#   /tmp/bpyenv/bin/python tools/isle_props/build.py <작업 폴더> [무늬 크기]
import bpy, bmesh, math, os, sys, random, zlib
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from isle_veh_lib import write_glb
OUT = sys.argv[1]; TX = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
R = random.Random(7)
# 재료 번호(paint.py 와 같음)
M = dict(wood=1, paint=2, sack=3, net=4, rope=5, iron=6, float=7, cable=8, stone=9, solar=10, alu=11, fish=12, enamel=13, bulb=14, endgrain=15, tar=16, dark=17, tile=18, yellow=19, salt=20)
def V(*a): return np.array(a, float)
def nz(v): return v / (np.linalg.norm(v) or 1)
def rot(rx=0, ry=0, rz=0):
    a, b, c = [math.radians(v) for v in (rx, ry, rz)]
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Y @ X @ Z
class Prop:
    def __init__(s): s.P, s.F, s.S, s.A, s.B, s.n, s.sh = [], [], [], [], [], 0, []
    # 점 P · 면 F(번호) · 면마다 무늬 좌표 S(m) · 재료 · smooth
    # face: 'up'·'down' = 그쪽을 보게, 'out' = 바깥을 보게, 점 = 그 방향을 보게(감긴 차례를 맞춤)
    def add(s, P, F, S, mat, smooth=True, var=None, face=None):
        if face is not None:
            Q = [np.array([P[i] for i in f], float) for f in F]; N = [np.cross(q[1] - q[0], q[2] - q[0]) + (np.cross(q[2] - q[0], q[3] - q[0]) if len(q) > 3 else 0) for q in Q]; C = np.mean([q.mean(0) for q in Q], 0)
            k = sum(n.dot(q.mean(0) - C) for n, q in zip(N, Q)) if isinstance(face, str) and face == 'out' else sum(n.dot(V(0, 1, 0) if isinstance(face, str) and face == 'up' else V(0, -1, 0) if isinstance(face, str) else face) for n in N)
            if k < 0: F = [f[::-1] for f in F]; S = [u[::-1] for u in S]
        o = len(s.P); s.P += [tuple(p) for p in P]; s.n += 1; v = R.random() if var is None else var
        mm = mat if isinstance(mat, list) else [mat] * len(F)
        for f, u, m in zip(F, S, mm): s.F.append([i + o for i in f]); s.S.append(u); s.A.append((M[m], v, s.n)); s.sh.append(smooth)
    # 상자(널): 긴 쪽이 결 방향. bend = 휨, ends 재료 따로
    def box(s, c, sz, r=(0, 0, 0), mat='wood', end=None, skip='', jit=0.0, **k):
        x, y, z = [v / 2 for v in sz]; Q = rot(*r); ax = int(np.argmax(sz)); vs = []
        for sx, sy, sz_ in [(a, b, c_) for a in (-1, 1) for b in (-1, 1) for c_ in (-1, 1)]: vs.append(V(sx * x, sy * y, sz_ * z) + V(*[(R.random() - .5) * jit for _ in range(3)]))
        F = {'-x': (0, 1, 3, 2), '+x': (4, 6, 7, 5), '-y': (0, 4, 5, 1), '+y': (2, 3, 7, 6), '-z': (0, 2, 6, 4), '+z': (1, 5, 7, 3)}
        fs, us, ms = [], [], []; o = R.random() * 5
        for n, f in F.items():
            if n in skip.split(','): continue
            a = 'xyz'.index(n[1]); oth = [i for i in range(3) if i != a]
            if ax in oth: oth = [ax] + [i for i in oth if i != ax]
            fs.append(f); us.append([(vs[i][oth[0]] + o, vs[i][oth[1]] + o * .37 + a * .3) for i in f]); ms.append((end or mat) if a == ax and mat in ('wood', 'paint') else mat)
            if a == ax and mat in ('wood', 'paint') and end is None: ms[-1] = 'endgrain'
        s.add([Q @ p + V(*c) for p in vs], fs, us, ms, smooth=False, **k)
    # 관(밧줄·기둥): 길 pts, 반지름 r(값 또는 목록)
    def tube(s, pts, r, seg=6, mat='rope', caps=True, capmat=None, closed=False, **k):
        pts = [V(*p) for p in pts]; n = len(pts); rr = r if isinstance(r, (list, tuple)) else [r] * n
        T = [nz((pts[(i + 1) % n] if closed or i < n - 1 else pts[i]) - (pts[i - 1] if closed or i > 0 else pts[i])) for i in range(n)]
        up = V(0, 1, 0) if abs(T[0][1]) < .9 else V(1, 0, 0); N = nz(np.cross(T[0], up)); P, L, l = [], [], 0
        for i in range(n):
            N = nz(N - T[i] * N.dot(T[i])); Bn = np.cross(T[i], N)
            if i: l += np.linalg.norm(pts[i] - pts[i - 1])
            L.append(l)
            for j in range(seg): a = j / seg * 2 * math.pi; P.append(pts[i] + (N * math.cos(a) + Bn * math.sin(a)) * rr[i])
        F, S = [], []; m = n if closed else n - 1; o = R.random() * 5; per = 2 * math.pi * max(rr)
        for i in range(m):
            for j in range(seg):
                i2, j2 = (i + 1) % n, (j + 1) % seg; F.append((i * seg + j, i * seg + j2, i2 * seg + j2, i2 * seg + j)); l2 = L[i + 1] if i + 1 < n else L[-1] + np.linalg.norm(pts[0] - pts[-1])
                S.append([(L[i] + o, j / seg * per), (L[i] + o, (j + 1) / seg * per), (l2 + o, (j + 1) / seg * per), (l2 + o, j / seg * per)])
        s.add(P, F, S, mat, **k)
        if caps and not closed:
            for i, sgn in ((0, -1), (n - 1, 1)):
                ring = list(range(i * seg, i * seg + seg)); ring = ring if sgn > 0 else ring[::-1]; C = [P[q] for q in ring]
                s.add(C, [tuple(range(seg))], [[((p - pts[i]).dot(N) + o, (p - pts[i]).dot(np.cross(T[i], N))) for p in C]], capmat or ('endgrain' if mat in ('wood',) else mat), smooth=False)
    # 돌림 모양: prof = [(r, y, 재료)], 축 y. 면 재료는 앞 점의 것
    def lathe(s, prof, seg, c=(0, 0, 0), Q=None, **k):
        P, F, S, ms = [], [], [], []; Q = np.eye(3) if Q is None else Q; ln = [0]
        for a, b in zip(prof, prof[1:]): ln.append(ln[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        for r, y, *_ in prof:
            for j in range(seg): a = j / seg * 2 * math.pi; P.append(Q @ V(math.cos(a) * r, y, -math.sin(a) * r) + V(*c))
        rm = max(p[0] for p in prof)
        for i in range(len(prof) - 1):
            for j in range(seg):
                j2 = (j + 1) % seg; f = (i * seg + j, i * seg + j2, (i + 1) * seg + j2, (i + 1) * seg + j); flat = abs(prof[i][1] - prof[i + 1][1]) < 1e-4 or prof[i][2] in ('wood', 'endgrain') and abs(prof[i][1] - prof[i + 1][1]) < .02
                if prof[i][0] < 1e-5: f = (f[0], f[2], f[3])
                elif prof[i + 1][0] < 1e-5: f = (f[0], f[1], f[2])
                F.append(f); ms.append(prof[i][2])
                if flat: S.append([(P[q][0], P[q][2]) for q in f])
                else:
                    uu = [(j / seg * 2 * math.pi * rm, ln[i]), ((j + 1) / seg * 2 * math.pi * rm, ln[i]), ((j + 1) / seg * 2 * math.pi * rm, ln[i + 1]), (j / seg * 2 * math.pi * rm, ln[i + 1])]
                    S.append(uu if len(f) == 4 else ([uu[0], uu[2], uu[3]] if prof[i][0] < 1e-5 else uu[:3]))
        k.setdefault('face', 'out'); s.add(P, F, S, ms, **k)
    # 곡면: fn(u 0~1, v 0~1) → 점, 무늬 좌표 su,sv 배율(m)
    def grid(s, fn, nu, nv, mat, sc=(1, 1), wrap=False, matf=None, flip=False, **k):
        P = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; F, S, ms = [], [], []
        for i in range(nu):
            for j in range(nv):
                f = [i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j]; u = [(i / nu * sc[0], j / nv * sc[1]), (i / nu * sc[0], (j + 1) / nv * sc[1]), ((i + 1) / nu * sc[0], (j + 1) / nv * sc[1]), ((i + 1) / nu * sc[0], j / nv * sc[1])]
                if flip: f, u = f[::-1], u[::-1]
                F.append(f); S.append(u); ms.append(matf(i, j) if matf else mat)
        s.add(P, F, S, ms, **k)
def sm(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def wob(x, y, s): return math.sin(x * 2.1 + s) * math.cos(y * 1.7 + s * 2) + .5 * math.sin(x * 5.3 + s * 3 + y * 3.1) + .3 * math.sin(y * 7.7 + x * 2 + s)
PR = {}
def hullk(x): return 1 - min(1, abs(x) / 2.1) ** 2.2 * .82
# ── 엎어 둔 나룻배: 겹쳐 댄 널 다섯 줄 + 용골 + 뱃전 띠(반지름 0.8, 길이 4.2 는 예전과 같음)
def boat_up():
    p = Prop(); NX = 14; XS = [math.copysign(abs(t) ** .8, t) * 2.1 for t in np.linspace(-1, 1, NX + 1)]
    ang = [0, 24, 47, 68, 88]
    for sd in (1, -1):
        for a in range(4):
            a0, a1 = math.radians(ang[a]), math.radians(ang[a + 1])
            def fn(u, v, a0=a0, a1=a1):
                x = XS[int(round(u * NX))]; k = hullk(x) * .8; t = a0 + (a1 - a0) * v; r = k + (.013 if v < .5 else -.013) * (1 if k > .25 else .5)
                return V(x, math.sin(t) * r * 1.0 - .005, sd * math.cos(t) * r)
            p.grid(fn, NX, 1, 'paint', sc=(4.4, .3), flip=sd > 0, smooth=True)
            # 널 아래 턱(겹친 두께)
            if a:
                def lip(u, v, a0=a0):
                    x = XS[int(round(u * NX))]; k = hullk(x) * .8; r = k + (.013 if v < .5 else -.013) * (1 if k > .25 else .5); return V(x, math.sin(a0) * r - .005, sd * math.cos(a0) * r)
                p.grid(lip, NX, 1, 'paint', sc=(4.4, .026), flip=sd > 0, smooth=False)
    # 용골
    def keel(u, v):
        x = XS[int(round(u * NX))]; y = hullk(x) * .8; j = int(round(v * 3)); return V(x, y + [-.03, .028, .028, -.03][j], [-.035, -.03, .03, .035][j])
    p.grid(keel, NX, 3, 'wood', sc=(4.2, .16), smooth=False, flip=False)
    for sx in (-1, 1): p.box((sx * 2.1, .055, 0), (.07, .17, .1), mat='wood'); p.box((sx * 2.085, .02, 0), (.05, .09, .3), mat='wood')
    # 뱃전 띠(땅에 닿는 가장자리)
    for sd in (1, -1):
        def rail(u, v):
            x = XS[int(round(u * NX))]; k = hullk(x) * .8; j = int(round(v * 2)); return V(x, [.0, .06, .068][j], sd * (k + [.028, .028, -.01][j]))
        p.grid(rail, NX, 2, 'wood', sc=(4.3, .1), flip=sd > 0, smooth=False)
    return p
PR['boat'] = boat_up()
# ── 물에 뜬 나룻배(부두 끝): 안이 보이는 배
def boat_moored(L=2.3, B=.72, H=0., dry=False):
    p = Prop(); NX = 12; XS = [t * L for t in np.linspace(-1, 1, NX + 1)]
    W = lambda x: B * (1 - (max(0, x / L)) ** 2.4 * .93 - (max(0, -x / L)) ** 4 * .30); top = lambda x: .52 + H + .16 * (x / L) ** 2 + (.12 if x > 1.9 else 0) * (x - 1.9); bot = lambda x: -.24 + H + .34 * max(0, x / L) ** 4 + .12 * max(0, -x / L) ** 3
    prof = [(0, 0), (.62, .0), (.86, .42), (1, 1)]
    for sd in (1, -1):
        for a in range(3):
            def fn(u, v, a=a, off=0.):
                x = XS[int(round(u * NX))]; q = [prof[a][i] + (prof[a + 1][i] - prof[a][i]) * v for i in (0, 1)]; w = W(x) - off; return V(x, bot(x) + (top(x) - bot(x)) * q[1] + (off if a == 0 else 0), sd * w * q[0])
            p.grid(fn, NX, 1, 'paint', sc=(4.6, .35), flip=sd > 0); p.grid(lambda u, v, fn=fn: fn(u, v, off=.03), NX, 1, 'wood', sc=(4.6, .35), flip=sd < 0)
        def rail(u, v):
            x = XS[int(round(u * NX))]; j = int(round(v * 3)); return V(x, top(x) + [-.05, .015, .02, -.02][j], sd * (W(x) + [.03, .03, -.045, -.045][j]))
        p.grid(rail, NX, 3, 'wood', sc=(4.6, .16), flip=sd > 0, smooth=False)
    x = -L; w = W(x); y0, y1 = bot(x), top(x) + .01
    P = [V(x, y0, -w * .62), V(x, y0, w * .62), V(x, y0 + (y1 - y0) * .42, w * .86), V(x, y1, w), V(x, y1, -w), V(x, y0 + (y1 - y0) * .42, -w * .86)]
    p.add(P, [tuple(range(6))], [[(q[2], q[1]) for q in P]], 'paint', smooth=False); P2 = [q + V(.04, 0, 0) for q in P]; p.add(P2, [tuple(range(6))[::-1]], [[(q[2], q[1]) for q in P2][::-1]], 'wood', smooth=False)
    for x in (-1.5, -.2, 1.0): p.box((x, .36 + H, 0), (.26 if x > -1 else .5, .035, 2 * W(x) * .93), mat='wood')
    
    for j in range(5):   # 바닥 널 다섯(배 폭에 맞춤)
        z = (j - 2) * .2
        def flo(u, v, z=z): x = -2.2 + u * 3.7; lim = W(x) * .76; return V(x, .07 + H, max(-lim, min(lim, z + (v - .5) * .188)))
        p.grid(flo, 5, 1, 'wood', sc=(3.7, .188), smooth=False, face='up')
    p.grid(lambda u, v: V(-2.2 + u * 3.7, .062 + H, (v - .5) * 2 * W(-2.2 + u * 3.7) * .76), 5, 1, 'dark', sc=(1, 1), smooth=False, face='up')
    for sd, x0 in ((1, -.5), (-1, -.2)):   # 노 두 개
        p.tube([(x0 - 1.2, .43 + H, sd * .28), (x0 + .5, .44 + H, sd * .33)], .022, 6, 'wood'); p.box((x0 + .85, .44 + H, sd * .34), (.75, .02, .13), (0, -2 * sd, 0), 'wood')
    p.tube([(1.9 + .1 * math.cos(a) * (1 - .02 * a), .33 + H + .012 * a, .1 * math.sin(a)) for a in np.linspace(0, 11, 20)], .016, 5, 'rope')
    if not dry: p.tube([(-2.3, .5, 0), (-2.36, .3, 0), (-2.37, -.1, 0)], [.02, .03, .03], 5, 'iron')
    else:   # 뭍에 올린 배: 받침목 두 틀 + 옆 버팀목 + 용골 + 배 안의 그물·뜸
        p.box((-.2, bot(0) - .05, 0), (2 * L * .84, .12, .07), mat='wood')
        for x in (-1.45, 1.15):
            y = bot(x) - .11; p.box((x, y / 2, 0), (.16, y, 1.5), mat='wood', jit=.01)
            for sd in (1, -1): w = W(x) * .84; a, b = V(x, .02, sd * min(1.08, w + .30)), V(x, bot(x) + .38, sd * (w + .035)); d = b - a; p.box((a + b) / 2, (.09, float(np.linalg.norm(d)), .07), (math.degrees(math.atan2(d[2], d[1])), 0, 0), 'wood')
        for i in range(5): p.lathe([(.0, -.085, 'float'), (.05, -.06, 'float'), (.055, .05, 'float'), (.0, .085, 'float')], 6, (-1.9 + .13 * i, .14 + H + .05 * (i % 2), .12 * (i % 3 - 1)), rot(70, 40 * i, 20 * i), var=[.2, .5, .9][i % 3])
        p.grid(lambda u, v: V(-1.75 + .5 * (1 - u) * math.cos(v * 6.283), .08 + H + .24 * (1 - (1 - u) ** 2) * (.8 + .2 * math.sin(v * 25)), .42 * (1 - u) * math.sin(v * 6.283)), 3, 12, 'net', sc=(.6, 3), face='up')
    return p
# ── 통발 더미: 쇠테에 그물을 씌운 통 넷 + 위 하나 + 감긴 밧줄·뜸
def creel():
    p = Prop()
    def cage(cx, cy, cz, ry, k):
        Q = rot(0, ry, 0); X, Y, Z = .345, .37, .255; at = lambda x, y, z: Q @ V(x, y, z) + V(cx, cy, cz); col = [.1, .5, .9][k % 3]
        def side(a, b):   # 그물이 틀 사이에서 살짝 안으로 처짐
            def fn(u, v): q = a * (1 - u) + b * u; s_ = .035 * math.sin(u * math.pi) * math.sin(v * math.pi); m_ = V(-q[0], 0, -q[2]) if True else 0; mm = (a + b) / 2; n_ = nz(V(mm[0], 0, mm[2])); return at(q[0] - n_[0] * s_, .015 + v * (Y - .03), q[2] - n_[2] * s_)
            mm = (a + b) / 2; p.grid(fn, 2, 2, 'net', sc=(.7, 1.45), face=Q @ V(mm[0], 0, mm[2]), var=col)
        c = [V(-X, 0, -Z), V(X, 0, -Z), V(X, 0, Z), V(-X, 0, Z)]
        for i in range(4): side(c[i], c[(i + 1) % 4])
        p.grid(lambda u, v: at(-X + u * 2 * X, Y - .012 - .03 * math.sin(u * math.pi) * math.sin(v * math.pi), -Z + v * 2 * Z), 2, 2, 'net', sc=(1.0, 2.0), face='up', var=col)
        for y in (.012, Y): p.tube([at(q[0], y, q[2]) for q in c], .011, 4, 'iron', closed=True, var=col)
        for q in c: p.tube([at(q[0], .0, q[2]), at(q[0], Y, q[2])], .011, 4, 'iron', caps=False, var=col)
        E = Q @ V(1, 0, 0); m_ = at(X - .03, .19, 0); p.tube([m_ + Q @ V(.02, .085 * math.cos(a), .085 * math.sin(a)) for a in np.linspace(0, 6.283, 9)[:-1]], .012, 4, 'float', closed=True, var=[.2, .5, .8][k % 3]); p.add([m_ + Q @ V(.022, .08 * math.cos(a), .08 * math.sin(a)) for a in np.linspace(0, 6.283, 9)[:-1]], [tuple(range(8))], [[(0, 0)] * 8], 'dark', face=E)
    for k, (x, y, z, r_) in enumerate([(-.365, 0, -.275, 2), (.37, 0, -.27, -3), (-.37, 0, .275, -2), (.365, 0, .275, 4), (.04, .385, .0, 17)]): cage(x, y, z, r_, k)
    for t in range(4): p.tube([(-.50 + .15 * math.cos(a), .40 + t * .025, .28 + .15 * math.sin(a) * .8) for a in np.linspace(0, 6.283, 11)[:-1]], .014, 4, 'rope', closed=True)
    p.tube([(-.36, .41, .28), (-.2, .41, .42), (-.05, .36, .55), (-.03, .15, .575), (.05, .012, .62), (.25, .012, .66)], .012, 4, 'rope')
    for i, a in enumerate((.2, 1.6)): p.lathe([(.0, -.08, 'float'), (.042, -.06, 'float'), (.048, .05, 'float'), (.0, .08, 'float')], 7, (.52 + .09 * i, .43, .22 - .12 * i), rot(80, 60 * a, 0), var=[.1, .5][i])
    return p
PR['boat2'] = boat_moored()
PR['dinghy'] = boat_moored(2.72, .98, .56, True)
PR['creel'] = creel()
# ── 소금 더미: 흘러내린 골이 있는 둥근 산 + 밑에 깐 멍석
def salt():
    p = Prop(); NV = 28
    def fn(u, v):
        a = v * 2 * math.pi; r = 1.27 * (1 - u) ** .95; g = .5 + .5 * math.sin(a * 7 + math.sin(a * 3) * 1.6 + r * 2); q = 1 - r / 1.30
        y = 1.122 - math.sqrt((r * .8615) ** 2 + .0049) + .035 * math.sin(q * 3.1) - .075 * g * math.sin(min(1, q * 1.15) * 3.14); rr = r * (1 + .045 * math.sin(a * 5 + 2) * (r / 1.3)); return V(rr * math.cos(a) , max(.015, y), rr * math.sin(a))
    p.grid(fn, 12, NV, 'salt', sc=(1.7, 5), face='up'); p.lathe([(1.18, .03, 'sack'), (1.33, .022, 'sack'), (1.36, -.03, 'sack')][::-1], 20, var=.1, face='up')
    return p
PR['salt'] = salt()
# ── 마대 넷(셋 위에 하나): 자리·크기는 예전 공 넷과 같음
def sacks():
    p = Prop(); 
    for k, (cx, cy, cz, L, H, W, ry) in enumerate([(-.3, .245, 0, .43, .245, .32, 4), (.38, .245, .12, .43, .245, .32, -7), (.1, .24, -.5, .40, .24, .30, 84), (.02, .60, .06, .41, .235, .32, 9)]):
        Q = rot(0, ry, (k * 7 % 5 - 2) * 1.5); nu, nv = 10, 10
        def fn(u, v):
            t = (u - .5) * 2; a = v * 2 * math.pi; e = max(0, 1 - abs(t) ** 3.2) ** .42; flat = .13 * sm(.86, 1, abs(t)); c, s_ = math.cos(a), math.sin(a)
            hx = t * L * (1 + .05 * abs(c)); hz = W * (abs(c) ** .82 * math.copysign(1, c)) * (e * .86 + .14 + (.10 * sm(.8, 1, abs(t)))); hy = H * (abs(s_) ** .8 * math.copysign(1, s_)) * max(e, .10)
            w = wob(t * 2.6 + k * 3, a * 1.0, k * 1.7) * .016 * e; hz += w * c; hy += w * s_
            if s_ < 0: hy *= .93
            if k == 3: hy -= .035 * math.cos(t * 1.6) ** 2   # 위 자루는 가운데가 처짐
            return Q @ V(hx, hy, hz) + V(cx, cy, cz)
        p.grid(fn, nu, nv, 'sack', sc=(2 * L, 1.6), flip=True, var=[.15, .55, .85, .35][k])
        for t in (-1, 1):   # 꿰맨 양 끝
            P = [fn((t + 1) / 2, j / nv) for j in range(nv)]; p.add(P, [tuple(range(nv))], [[(q[2], q[1]) for q in P]], 'sack', var=[.15, .55, .85, .35][k], face=Q @ V(t, 0, 0))
    return p
PR['sack'] = sacks()
# ── 그물 더미: 접힌 주름 + 뜸 줄 + 감긴 밧줄
def net():
    p = Prop()
    def ht(x, z):
        r = math.hypot(x, z) / .70; a = math.atan2(z, x); f = .5 + .5 * math.sin(a * 5 + 3 * r + math.sin(a * 2) * 1.4); h = .33 * max(0, 1 - r ** 2.4) ** .6 * (.72 + .30 * f); d = math.hypot(x - .2, z - .1) / .43
        return max(h, .47 * max(0, 1 - d ** 2.6) ** .5 * (.88 + .13 * math.sin(a * 7 + d * 6)))
    def fn(u, v):
        r = .02 + (1 - u) * .70; a = v * 2 * math.pi; rr = r * (1 + .05 * math.sin(a * 5 + 1) * (1 - u)); x, z = rr * math.cos(a), rr * math.sin(a); return V(x + .1 * u, ht(x, z) + .0, z + .05 * u)
    p.grid(fn, 8, 24, 'net', sc=(1.0, 4.0), face='up')
    def on(a, r, dy=0): x, z = r * math.cos(a), r * math.sin(a); return V(x + .1 * (1 - r / .7), ht(x, z) + dy, z + .05 * (1 - r / .7))
    pts = [on(a, .56 - .036 * a + .05 * math.sin(a * 3), .02) for a in np.linspace(0, 9.2, 34)]; p.tube(pts, .012, 4, 'rope')
    for i in range(2, 34, 4):
        q, d = pts[i], nz(pts[min(33, i + 1)] - pts[i - 1]); up = V(0, 1, 0); s_ = nz(np.cross(d, up)); u_ = np.cross(s_, d); Q = np.stack([s_, d, -u_ * -1], 1)
        if np.linalg.det(Q) < 0: Q[:, 2] *= -1
        p.lathe([(.0, -.085, 'float'), (.034, -.078, 'float'), (.047, -.03, 'float'), (.047, .03, 'float'), (.034, .078, 'float'), (.0, .085, 'float')], 6, q + V(0, .03, 0), Q, var=[.2, .8, .5][i % 3])
    for t in range(3): p.tube([(-.42 + (.13 - .008 * t) * math.cos(a), .035 + ht(-.42, .42) * .8 + t * .026, .40 + (.13 - .008 * t) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], .015, 4, 'rope', closed=True)
    return p
PR['net'] = net()
# ── 부표: 이음매 띠·위아래 고리·쇠대·작은 등
def buoy():
    p = Prop(); r = .32; pr = [(0, .3 - r, 'float')]
    for d in range(-72, 73, 18):
        a = math.radians(d); pr.append((math.cos(a) * r, .3 + math.sin(a) * r, 'float'))
        if d == 0: pr[-1:] = [(r, .285, 'float'), (r + .018, .288, 'float'), (r + .018, .312, 'float'), (r, .315, 'float')]
    pr += [(.055, .615, 'float'), (.05, .66, 'float'), (0, .66, 'float')]; p.lathe(pr, 18, var=.2)
    p.tube([(0, .6, 0), (0, 1.0, 0)], .014, 6, 'iron'); p.lathe([(0, .98, 'dark'), (.045, .98, 'dark'), (.045, 1.02, 'yellow'), (.052, 1.03, 'yellow'), (.046, 1.10, 'yellow'), (.02, 1.13, 'yellow'), (0, 1.13, 'yellow')], 9)
    p.tube([(.05 * math.cos(a), .655 + .016 * math.sin(a * 2), .07 * math.sin(a)) for a in np.linspace(0, 6.283, 11)[:-1]], .013, 4, 'rope', closed=True); p.tube([(.06, .65, .03), (.17, .60, .08), (.28, .45, .14), (.31, .28, .17), (.36, .05, .22), (.5, .012, .26), (.62, .012, .16)], .012, 4, 'rope')
    return p
PR['buoy'] = buoy()
# ── 생선 말리는 틀: 껍질 벗긴 통나무 기둥, 묶은 밧줄, 줄에 꿴 생선
def fish():
    p = Prop()
    for sx in (-1, 1):
        p.tube([(sx * 1.2, -.1, 0), (sx * 1.215, .6, .01), (sx * 1.19, 1.2, -.01), (sx * 1.2, 1.71, 0)], [.058, .054, .05, .045], 7, 'wood')
        for y in (1.65, 1.05):
            for k in range(2): p.tube([(sx * 1.2 + .062 * math.cos(a), y - .02 + k * .03 + .02 * math.sin(a), .066 * math.sin(a)) for a in np.linspace(0, 6.283, 8)[:-1]], .011, 4, 'rope', closed=True)
    for y in (1.65, 1.05): p.tube([(-1.27, y + .01, .0), (-.4, y - .012, .008), (.45, y - .014, -.006), (1.28, y + .008, 0)], .031, 6, 'wood')
    def one(x, y, L, i):
        ry = (i * 47 % 40) - 20; Q = rot(0, ry + 0, (i * 31 % 9 - 4)); w = L * .165
        st = [(0, .12, .3), (.08, .6, .85), (.27, 1, 1), (.55, .8, .7), (.86, .22, .2)]   # 머리(위) → 꼬리(아래): 자리, 폭, 두께
        P, F, S = [], [], []
        for t, a, b in st:
            for q in range(5): g = q / 5 * 2 * math.pi; P.append(Q @ V(math.cos(g) * a * w, -t * L, math.sin(g) * b * w * .36) + V(x, y, 0))
        for k in range(len(st) - 1):
            for q in range(5): q2 = (q + 1) % 5; f = (k * 5 + q, k * 5 + q2, (k + 1) * 5 + q2, (k + 1) * 5 + q); F.append(f[::1]); S.append([(st[k][0], q / 5), (st[k][0], (q + 1) / 5), (st[k + 1][0], (q + 1) / 5), (st[k + 1][0], q / 5)])
        p.add(P, F, S, 'fish', var=(i * 37 % 100) / 100)
        T = [V(-.2, -.85, 0), V(.2, -.85, 0), V(.95, -1.02, 0), V(.25, -.94, 0), V(-.25, -.94, 0), V(-.95, -1.02, 0)]; T = [Q @ V(q[0] * w * .9, q[1] * L, 0) + V(x, y, 0) for q in T]
        for f in ((0, 1, 2, 3), (0, 3, 4), (0, 4, 5)): p.add([T[j] for j in f] , [tuple(range(len(f)))], [[(.92, .1), (.92, .3), (1, .5), (.97, .3)][:len(f)]], 'fish', smooth=False, var=.5); p.add([T[j] for j in f], [tuple(range(len(f)))[::-1]], [[(.92, .1), (.92, .3), (1, .5), (.97, .3)][:len(f)]], 'fish', smooth=False, var=.5)
        p.tube([(x, y + .09, 0), (x, y - .03, 0)], .005, 3, 'rope', caps=False)
    for i in range(7): one(-.92 + i * .305 + ((i * 5) % 3 - 1) * .02, 1.55, .37 + (i * 3 % 4) * .02, i)
    for i in range(6): one(-.76 + i * .305 + ((i * 7) % 3 - 1) * .02, .95, .34 + (i * 5 % 4) * .02, i + 9)
    return p
PR['fish'] = fish()
# ── 널 더미
def planks():
    p = Prop()
    for x in (-.75, .7): p.box((x, .022, 0), (.09, .044, .72), (0, 3 * x, 0), 'wood')
    y = .044
    for l in range(3):
        for j, z in enumerate((-.275, 0, .275)):
            L = 2.36 - (l * 5 + j * 3) % 4 * .07; p.box((((l * 7 + j * 5) % 5 - 2) * .022, y + .046, z + ((l + j) % 3 - 1) * .012), (L, .082, .245), (0, ((l * 3 + j * 7) % 5 - 2) * .5, 0), 'wood', jit=.008)
        y += .088
        if l < 2:
            for x in (-.72, .74): p.box((x, y + .008, 0), (.06, .016, .78), (0, 0, 0), 'wood')
            y += .012
    p.box((.62, y + .04, .02), (.26, .06, 1.0), (0, 11, 0), 'wood', jit=.008); p.box((-.35, y + .022, .1), (1.5, .036, .16), (0, 4, 0), 'wood', jit=.006)
    p.tube([(-.92, .03, -.43), (-.92, .2, -.43), (-.92, y + .004, -.40), (-.92, y + .012, 0), (-.92, y + .004, .40), (-.92, .2, .43), (-.92, .03, .43)], .011, 4, 'rope')
    return p
PR['planks'] = planks()
# ── 전선 드럼: 널로 짠 두 판 + 감긴 검은 전선 + 볼트
def reel():
    p = Prop(); q = .69
    for y0 in (0, 1.0):
        p.lathe([(.05, y0 + .1, 'wood'), (.05, y0 + .1, 'wood'), (q - .008, y0 + .1, 'wood'), (q, y0 + .092, 'endgrain'), (q, y0 + .008, 'wood'), (q - .008, y0, 'wood'), (.05, y0, 'wood')][1:], 22, smooth=False, var=.3 + y0 * .3)
        t = y0 + .1 if y0 else 0
    p.lathe([(.0, 1.108, 'iron'), (.105, 1.108, 'iron'), (.12, 1.1, 'iron')][::-1], 12); p.lathe([(.0, 1.075, 'dark'), (.05, 1.112, 'dark')][::-1], 8)
    for i in range(6): a = i / 6 * 6.283 + .3; p.lathe([(0, 1.117, 'iron'), (.016, 1.117, 'iron'), (.02, 1.1, 'iron')][::-1], 6, (.3 * math.cos(a), 0, .3 * math.sin(a)))
    for a in (0, 90): p.box((0, 1.112, 0) if a else (0, 1.106, 0), (1.18, .018, .10), (0, a + 33, 0), 'wood')
    p.lathe([(.395, .1, 'cable'), (.42, .22, 'cable'), (.425, .55, 'cable'), (.41, .86, 'cable'), (.385, 1.0, 'cable')], 18)
    p.tube([(.40 * math.cos(a), .74 - .035 * a, .41 * math.sin(a)) for a in np.linspace(.2, 2.2, 7)] + [(-.36, .52, .30), (-.52, .30, .36), (-.60, .13, .30), (-.63, .118, .1)], .018, 5, 'cable')
    return p
PR['drum'] = reel()
# ── 갓등: 나무 기둥 + 돌 받침 + 쇠 팔 + 법랑 갓
def lamp():
    p = Prop(); p.tube([(0, -.05, 0), (.008, 1.0, .004), (-.004, 2.1, -.004), (0, 3.2, 0)], [.088, .08, .07, .058], 9, 'wood'); p.lathe([(0, 3.235, 'iron'), (.04, 3.225, 'iron'), (.066, 3.2, 'iron'), (.066, 3.17, 'iron')][::-1], 9)
    p.lathe([(.2, -.1, 'stone'), (.195, .19, 'stone'), (.17, .23, 'stone'), (.08, .245, 'stone')], 10, smooth=True)
    for y in (1.18, 2.72, 3.08): r = .088 - y * .0085 + .002; p.lathe([(r, y, 'iron'), (r + .004, y, 'iron'), (r + .004, y + .045, 'iron'), (r, y + .045, 'iron')][1:3], 9)
    p.tube([(.04, 3.1, 0), (.2, 3.17, 0), (.42, 3.18, 0), (.57, 3.15, 0), (.62, 3.08, 0), (.62, 3.0, 0)], .017, 6, 'iron'); p.tube([(.05, 2.74, 0), (.2, 2.86, 0), (.34, 3.17, 0)], .011, 5, 'iron')
    c = (.62, 0, 0); p.lathe([(.165, 2.80, 'enamel'), (.168, 2.815, 'enamel'), (.12, 2.885, 'enamel'), (.06, 2.935, 'enamel'), (.045, 2.96, 'iron'), (.045, 3.03, 'iron'), (.0, 3.04, 'iron')], 14, c); p.lathe([(.16, 2.80, 'bulb'), (.115, 2.875, 'bulb'), (.0, 2.90, 'bulb')][::-1], 14, c, smooth=True, var=.0, face='down')
    p.lathe([(0, 2.735, 'bulb'), (.035, 2.75, 'bulb'), (.048, 2.79, 'bulb'), (.03, 2.86, 'bulb')], 8, c, var=1.)
    p.tube([(.07, 2.9, .03), (.085, 2.4, .02), (.09, 1.8, .03), (.095, 1.25, .02)], .007, 4, 'cable', caps=False); p.box((.095, 1.2, .02), (.05, .14, .09), mat='iron')
    return p
PR['lamp'] = lamp()
# ── 태양광 판
def panel():
    p = Prop(); t = -.5; Q = rot(math.degrees(t)); W, D = 1.03, .63
    def at(x, y, z): return Q @ V(x, y, z) + V(0, .84, 0)
    def pbox(c, sz, mat, skip=''):
        n0 = len(p.P); p.box((0, 0, 0), sz, mat=mat, skip=skip)
        for i in range(n0, len(p.P)): p.P[i] = tuple(at(*(V(*p.P[i]) + V(*c))))
    P = [at(-W, .026, D), at(W, .026, D), at(W, .026, -D), at(-W, .026, -D)]; p.add(P, [(0, 1, 2, 3)], [[(-W, D), (W, D), (W, -D), (-W, -D)]], 'solar', smooth=False)
    P = [at(-W, -.01, D), at(W, -.01, D), at(W, -.01, -D), at(-W, -.01, -D)]; p.add(P, [(3, 2, 1, 0)], [[(-W, -D), (W, -D), (W, D), (-W, D)]], 'enamel', smooth=False)
    for s_ in (-1, 1): pbox((0, .012, s_ * (D - .012)), (2 * W, .046, .026), 'alu'); pbox((s_ * (W - .013), .012, 0), (.026, .046, 2 * D), 'alu')
    for z in (-.42, .42): pbox((0, -.03, z), (1.9, .036, .04), 'alu')
    pbox((.2, -.035, -.2), (.16, .05, .12), 'dark')
    for sx in (-1, 1):
        for z, h in ((.45, 1.05), (-.45, 1.12)): p.box((sx * .85, h / 2 - .05, z), (.045, h + .1, .045), mat='alu'); p.box((sx * .85, .012, z), (.16, .024, .16), mat='iron')
        a, b = V(sx * .85, 1.09, -.45), V(sx * .85, 1.145, .53); d = b - a; p.box((a + b) / 2 + V(sx * -.032, 0, 0), (.014, .034, float(np.linalg.norm(d))), (math.degrees(math.atan2(-d[1], d[2])), 0, 0), 'alu'); a, b = V(sx * .85, .10, -.43), V(sx * .85, .80, .43); d = b - a; p.box((a + b) / 2 + V(sx * -.032, 0, 0), (.012, .03, float(np.linalg.norm(d))), (math.degrees(math.atan2(-d[1], d[2])), 0, 0), 'alu')
    p.tube([(.2, .70, -.2), (.25, .45, -.3), (.32, .15, -.35), (.45, .015, -.42), (.8, .012, -.5)], .009, 4, 'cable')
    return p
PR['panel'] = panel()
# ── 우물: 쌓은 돌 테 + 나무 기둥·도르래·두레박 + 기와 얹은 맞배지붕(예전 크기 안)
def well():
    p = Prop(); n = 0
    for ring in range(4):
        N = 13; y0 = ring * .235
        for i in range(N):
            a0 = (i + (ring % 2) * .5 + (R.random() - .5) * .14) / N * 6.283; a1 = a0 + 6.283 / N * (.95); hh = .228 * (1 - R.random() * .04); ro = 1.13 + (R.random() - .5) * .045; ri = .83
            P = []
            for y in (y0, y0 + hh):
                for a, r in ((a0, ri), (a0, ro), ((a0 + a1) / 2, ro + .012), (a1, ro), (a1, ri)): P.append(V(math.cos(a) * r, y + (R.random() - .5) * .012, math.sin(a) * r))
            F = [(1, 2, 7, 6), (2, 3, 8, 7), (4, 0, 5, 9)] + ([(5, 6, 7, 8, 9)] if ring == 3 else []); o = R.random() * 4
            p.add(P, [f[::-1] for f in F], [[((P[q][0] ** 2 + P[q][2] ** 2) ** .5 + o if len(f) == 5 else math.atan2(P[q][2], P[q][0]) * 1.1 + o, P[q][1] + o if len(f) < 5 else math.atan2(P[q][2], P[q][0]) * 1.1) for q in f[::-1]] for f in F], 'stone', smooth=False)
    p.lathe([(.0, .3, 'dark'), (.9, .3, 'dark')][::-1], 14, smooth=False, var=.9, face='up'); p.lathe([(1.03, .0, 'dark'), (1.03, .9, 'dark')], 14, var=.1)
    for sx in (-1, 1): p.box((sx * 1.05, 1.28, 0), (.13, 2.0, .13), mat='wood'); p.box((sx * .93, 2.02, 0), (.36, .07, .07), (0, 0, sx * -50), 'wood')
    p.tube([(-1.2, 1.78, 0), (1.2, 1.78, 0)], .055, 8, 'wood'); p.tube([(-.25 + i * .05, 1.78 + .066 * math.sin(i * 1.571), .066 * math.cos(i * 1.571)) for i in range(11)], .014, 4, 'rope')
    p.tube([(.12, 1.76, .068), (.12, 1.24, .065)], .012, 4, 'rope'); p.lathe([(.0, .9, 'wood'), (.105, .9, 'wood'), (.125, 1.02, 'iron'), (.128, 1.045, 'wood'), (.14, 1.13, 'wood'), (.125, 1.13, 'dark'), (.1, .96, 'dark'), (0, .96, 'dark')], 10, (.12, 0, .065)); p.tube([(-.015, 1.12, .065), (.02, 1.22, .065), (.12, 1.26, .065), (.22, 1.22, .065), (.255, 1.12, .065)], .008, 4, 'iron')
    # 지붕: 가로 2.4 · 깊이 1.7, 용마루 2.98
    hw, hd, y0, y1 = 1.32, .92, 2.24, 2.92
    for sd in (1, -1):
        NR = 11
        def roof(u, v):
            i = u * NR * 2; x = -hw + u * 2 * hw; z = hd * (1 - v); y = y0 + (y1 - y0) * v+ (.028 if int(round(i)) % 2 else 0); return V(x, y, sd * z)
        p.grid(roof, NR * 2, 4, 'tile', sc=(2 * hw, 1.15), smooth=True, face='up')
        p.add([V(-hw, y0 - .02, sd * hd), V(hw, y0 - .02, sd * hd), V(hw, y1 - .03, 0), V(-hw, y1 - .03, 0)], [(0, 1, 2, 3)[::sd * -1]], [[(0, 0), (2.6, 0), (2.6, 1), (0, 1)][::sd * -1]], 'wood', smooth=False, face='down')
        p.box((0, y0 - .02, sd * (hd - .01)), (2 * hw, .06, .035), mat='wood')
        for sx in (-1, 1): a, b = V(sx * hw, y0 - .02, sd * hd), V(sx * hw, y1 - .01, 0); d = b - a; p.box((a + b) / 2, (.035, .1, float(np.linalg.norm(d))), (math.degrees(math.atan2(-d[1], d[2])), 0, 0), 'wood')
    p.tube([(-hw - .02, y1 + .015, 0), (hw + .02, y1 + .015, 0)], .06, 8, 'tile')
    return p
PR['well'] = well()

# ───────── 굽기 ─────────
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
W_ = bpy.data.worlds.new('w'); sc.world = W_
mat = bpy.data.materials.new('b'); nt = mat.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new(t)
im = N('ShaderNodeTexImage'); nt.nodes.active = im; outn = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); pb = N('ShaderNodeBsdfPrincipled'); bv = N('ShaderNodeBevel'); bv.samples = 8; bv.inputs['Radius'].default_value = .008; nt.links.new(bv.outputs[0], pb.inputs['Normal'])
tc = N('ShaderNodeTexCoord'); a1 = N('ShaderNodeAttribute'); a1.attribute_name = 'A1'; a2 = N('ShaderNodeAttribute'); a2.attribute_name = 'A2'; geo = N('ShaderNodeNewGeometry')
obs = []; OFFX = {}
for k, (name, p) in enumerate(PR.items()):
    bm = bmesh.new(); vs = [bm.verts.new((q[0], -q[2], q[1])) for q in p.P]; l1 = bm.loops.layers.float_color.new('A1'); l2 = bm.loops.layers.float_color.new('A2')
    for f, S, A, sh in zip(p.F, p.S, p.A, p.sh):
        try: fc = bm.faces.new([vs[i] for i in f])
        except ValueError: continue
        fc.smooth = sh
        for lp, u in zip(fc.loops, S): lp[l1] = (u[0], u[1], A[0], 1); lp[l2] = (A[1], A[2], k + 1, 1)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(48)); me.uv_layers.new(name='uv'); me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); ob.location = (k * 12, 0, 0); sc.collection.objects.link(ob); obs.append(ob); me.calc_loop_triangles(); print(name, len(me.loop_triangles), flush=True)
bpy.context.view_layer.objects.active = obs[0]
for o in obs: o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, area_weight=.3, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
# 작고 눈에 띄는 소품은 무늬를 넉넉히, 큰 배는 조금 아낌
SCALE = dict(boat=1.0, boat2=.70, dinghy=.70, creel=.85, sack=1.15, net=1.05, buoy=1.25, fish=1.05, planks=.80, drum=.95, lamp=1.05, panel=.85, well=.78, salt=.72)
for o in obs:
    uv = o.data.uv_layers['uv'].data; a = np.zeros(len(uv) * 2); uv.foreach_get('uv', a); uv.foreach_set('uv', a * SCALE[o.name])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=3.0 / TX, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
if '--uv' in sys.argv: sys.exit()
# 땅(그늘용)
for k, o in enumerate(obs):
    if o.name in ('boat2',): continue
    bpy.ops.mesh.primitive_plane_add(size=6, location=(k * 12, 0, -.004))
for o in bpy.context.selected_objects: o.select_set(False)
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]
def bake(kind, src=None, spp=1, **kw):
    im_ = bpy.data.images.new(kind, TX, TX, float_buffer=True, alpha=True); im_.colorspace_settings.name = 'Non-Color'; im.image = im_
    for l in list(outn.inputs[0].links): nt.links.remove(l)
    if src: nt.links.new(src, em.inputs[0]); nt.links.new(em.outputs[0], outn.inputs[0])
    else: nt.links.new(pb.outputs[0], outn.inputs[0])
    sc.cycles.samples = spp; bpy.ops.object.bake(type=kw.pop('t', 'EMIT'), margin=3, use_clear=True, **kw); a = np.zeros(TX * TX * 4, np.float32); im_.pixels.foreach_get(a); return a.reshape(TX, TX, 4)
import time; t0 = time.time(); D = {}
D['pos'] = bake('pos', tc.outputs['Object'])[..., :3]; D['a1'] = bake('a1', a1.outputs['Color'])[..., :3]; D['a2'] = bake('a2', a2.outputs['Color'])[..., :3]; print('emit', time.time() - t0, flush=True)
D['nor'] = bake('nor', None, 3, t='NORMAL', normal_space='TANGENT')[..., :3]; D['onor'] = bake('onor', None, 1, t='NORMAL', normal_space='OBJECT')[..., :3]; print('nor', time.time() - t0, flush=True)
W_.light_settings.distance = .55; D['ao'] = bake('ao', None, 18, t='AO')[..., :1]; print('ao', time.time() - t0, flush=True)
np.savez(os.path.join(OUT, 'bake.npz'), **{k: v.astype(np.float32) for k, v in D.items()})
# ───────── 모양 내보내기(PC + 폰용 가벼운 모양) ─────────
def tris(o):
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles); L = np.zeros(n * 3, int); me.loop_triangles.foreach_get('loops', L); Vi = np.zeros(n * 3, int); me.loop_triangles.foreach_get('vertices', Vi)
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[Vi]; nn = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3)[L]; uv = np.zeros(len(me.loops) * 2); me.uv_layers['uv'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[L]
    return np.c_[co[:, 0], co[:, 2], -co[:, 1], nn[:, 0], nn[:, 2], -nn[:, 1], uv[:, 0], 1 - uv[:, 1]]
G = {o.name: tris(o) for o in obs}
LITE = dict(sack=.5, net=.5, buoy=.5, fish=.5, well=.55)
for o in [o for o in obs if o.name in LITE]: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = LITE[o.name]
bpy.context.view_layer.update()
G.update({o.name + '_l': tris(o) for o in obs if o.name in LITE})
write_glb(os.path.join(OUT, 'props.glb'), G); print('done', time.time() - t0)

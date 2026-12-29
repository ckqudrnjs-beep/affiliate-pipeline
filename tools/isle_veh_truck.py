# 마을 1톤 트럭 + 승합차(우리 디자인, 상표 없음): python isle_veh_truck.py <q 1|0> <굽는 크기> <나올 폴더> [x = 삼각형 수만]
# 묶음: tp·tf 트럭(칠·고정색) · vp·vf 승합차 · cargo 짐칸 천막말이. 칠은 무채색으로 굽고 게임에서 꼭짓점 색으로 차마다 물들임. 충돌 상자(island-sim truck·van) 안에 맞춤
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from isle_veh_lib import *
import math
q, size, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
K = Kit('truck', q); H = bool(q)
GY = (0.66, 0.66, 0.66); DC = (0.33, 0.26, 0.175)
K.mat('paint', GY, 0.36, wear=0.75, chip=0.75, dust=0.26, mud=0.85, y0=0.22, y1=0.90, streak=0.5, fade=0.0, rust=0.10, wcol=(0.22, 0.13, 0.075), dcol=DC)
K.mat('bed', GY, 0.55, wear=1.0, chip=1.0, dust=0.40, mud=0.5, y0=0.5, y1=1.0, streak=0.6, rust=0.35, wcol=(0.20, 0.115, 0.07), dcol=DC)
K.mat('deck', (0.17, 0.165, 0.155), 0.6, wear=0.9, chip=1.0, dust=0.55, rust=0.55, wcol=(0.32, 0.31, 0.29), dcol=DC)
K.mat('rim', (0.29, 0.29, 0.28), 0.48, wear=0.7, chip=0.8, dust=0.45, rust=0.35, wcol=(0.2, 0.12, 0.07), dcol=DC)
K.mat('frame', (0.026, 0.026, 0.026), 0.7, wear=0.7, chip=0.6, dust=0.35, mud=0.7, y0=0.2, y1=0.8, rust=0.4, wcol=(0.17, 0.12, 0.09), dcol=DC)
K.mat('plastic', (0.040, 0.041, 0.043), 0.62, wear=0.5, chip=0.6, dust=0.3, mud=0.8, y0=0.2, y1=0.75, wcol=(0.12, 0.12, 0.12), bump=0.2, bscale=160, dcol=DC)
K.mat('black', (0.020, 0.020, 0.021), 0.66, dust=0.3, bump=0.15, bscale=140, dcol=DC)
K.mat('rubber', (0.014, 0.014, 0.014), 0.8, dust=0.22, dcol=DC)
K.mat('glass', (0.018, 0.022, 0.025), 0.06, dust=0.05, var=0.05, ao=0.25)
K.mat('tyre', (0.021, 0.0205, 0.020), 0.86, dust=0.45, var=0.25, bump=0.2, bscale=120, dcol=DC)
K.mat('lug', (0.027, 0.026, 0.025), 0.8, wear=0.4, wcol=(0.07, 0.065, 0.055), dust=0.2, var=0.25)
K.mat('canvas', (0.085, 0.135, 0.085), 0.9, weave=0.6, dust=0.3, wrinkle=0.8, var=0.2, bump=0.35, bscale=200)
K.mat('rope', (0.36, 0.29, 0.17), 0.9, dust=0.2)
K.mat('bolt', (0.15, 0.145, 0.135), 0.45, rust=0.5, dust=0.3)
K.mat('steel', (0.27, 0.265, 0.255), 0.4, rust=0.3, dust=0.25, chip=0.3)
K.mat('seam', (0.012, 0.011, 0.010), 0.95, dust=0.25)
K.mat('dark', (0.008, 0.008, 0.008), 0.95, dust=0.1)
K.mat('lens', (0.62, 0.64, 0.62), 0.08, dust=0.14, var=0.05, ao=0.5)
K.mat('bulb', (0.88, 0.88, 0.80), 0.12, ao=0.3)
K.mat('red', (0.30, 0.013, 0.009), 0.16, dust=0.16, ao=0.5)
K.mat('amber', (0.55, 0.19, 0.012), 0.16, dust=0.16, ao=0.5)
K.mat('mirror', (0.34, 0.40, 0.45), 0.06, dust=0.12, ao=0.3)
K.mat('plate', (0.55, 0.55, 0.50), 0.5, dust=0.35, wear=0.4, chip=0.4)
mirror_mats(K)
OUT, UP, FR, BK = (1, 0, 0), (0, 1, 0), (0, 0, -1), (0, 0, 1)
L = dict(mir=True)
# ───── 바퀴(가운데 (6, .32, 0), 바깥 -x, 반지름 .32, 폭 .2) ─────
W = (6.0, 0.32, 0.0); AX = (-1, 0, 0); ns = 20 if H else 10
ty = [(0.30, -0.195), (0.318, -0.17), (0.320, -0.035), (0.300, -0.008), (0.205, 0.0)] if H else [(0.318, -0.19), (0.320, -0.03), (0.205, 0.0)]
K.lathe(ty, W, AX, 'tyre', seg=ns, grp='wheel', mir=False, uvs=1.0, smooth=60, nohi=True)
K.lathe([(0.24, -0.20), (0.300, -0.194), (0.313, -0.17), (0.313, -0.036), (0.300, -0.012), (0.285, -0.003), (0.278, -0.0045), (0.268, 0.0015), (0.225, 0.001), (0.212, -0.003), (0.205, -0.004)], W, AX, 'tyre', seg=80, mir=False, hide=True, smooth=40)
for i in range(44):   # 길용 가는 홈 무늬: 어깨 살 + 가운데 세 줄
    th = 360 / 44 * i; X = rot((th, 0, 0))
    for xo, w_, sk in ((0.050, 0.030, 14), (0.158, 0.030, -14)): K.box(np.array(W) + X @ V(xo, 0.3165, 0), (w_, 0.010, 0.034), 'lug', r=X @ rot((0, sk, 0)), mir=False, hide=True)
    for xo, sk in ((0.086, 28), (0.122, -28)): K.box(np.array(W) + X @ V(xo, 0.3165, 0.01), (0.026, 0.010, 0.036), 'lug', r=X @ rot((0, sk, 0)), mir=False, hide=True)
rm = [(0.205, 0.0), (0.194, 0.004), (0.176, -0.062), (0.100, -0.030), (0.068, -0.012), (0.0, 0.0)] if H else [(0.205, 0.002), (0.176, -0.055), (0.07, -0.015), (0, 0.0)]
K.lathe(rm, W, AX, 'rim', seg=16 if H else 8, grp='wheel', mir=False, uvs=1.5, smooth=45, nohi=True)
K.lathe([(0.207, -0.003), (0.203, 0.005), (0.192, 0.004), (0.186, -0.014), (0.176, -0.060), (0.160, -0.066), (0.105, -0.032), (0.080, -0.034), (0.070, -0.012), (0.0, 0.0)], W, AX, 'rim', seg=48, mir=False, hide=True)
for i in range(6): a = math.radians(60 * i); K.disc(np.array(W) + V(0.045, 0, 0) + V(0, math.cos(a), math.sin(a)) * 0.135, AX, [(0.021, 0.001)], 'dark', n=14, mir=False)
for i in range(6): a = math.radians(60 * i + 30); K.bolt(np.array(W) + V(0.033, 0, 0) + V(0, math.cos(a), math.sin(a)) * 0.088, AX, 0.0085, 'steel', h=0.006, mir=False)
def arch(zc, yc, r, yb, n): t0 = math.degrees(math.asin((yb - yc) / r)); return arc(zc, yc, r, t0, 180 - t0, n)
AN = 8 if H else 4
# ───── 유리 몸통: 가로 단면(반쪽)을 높이로 쌓음 ─────
def sec(y, w, zf, zb, r): return [(0, y, zf), (w * 0.6, y, zf + 0.010), (w - r, y, zf + 0.028), (w - r * 0.28, y, zf + 0.028 + r * 0.30), (w, y, zf + 0.03 + r), (w, y, zb - r * 0.7), (w - r * 0.7, y, zb), (0, y, zb)]
def secl(s): return [s[0], s[2], s[4], s[5], s[7]] if not H else s
class House:   # ys = [(y, w, zf, zb)]
    def __init__(s, ys, r, z0, gp, roof):
        s.ys, s.r, s.z0 = ys, r, z0; S = [secl(sec(y, w, a + z0, b + z0, r)) for y, w, a, b in ys]
        K.loft(S, 'paint', closed=False, cap=False, smooth=62, grp=gp, uvs=1.0)
        t = secl(sec(roof[0], roof[1], roof[2] + z0, roof[3] + z0, r)); K.loft([S[-1], t], 'paint', closed=False, cap=False, smooth=62, grp=gp, uvs=0.6); K.add(t, [tuple(range(len(t)))], 'paint', grp=gp, uvs=0.6, to=UP)
    def at(s, y): Y = [v[0] for v in s.ys]; return [np.interp(y, Y, [v[i] for v in s.ys]) for i in (1, 2, 3)]
    def fz(s, x, y): w, a, b = s.at(y); return a + s.z0 + np.interp(x, [0, w * 0.6, w - s.r], [0, 0.010, 0.028])
    def side(s, Q, m, off):   # 옆 네 점(z,y) 판: 모서리 둥글게
        P = rnd(Q, 0.05); K.add([(s.at(y)[0] + off, y, z + s.z0) for z, y in P], [tuple(range(len(P)))], m, hide=True, to=OUT)
    def front(s, y0, y1, x1t, x1b, m, off):
        xs = [0, 0.25, 0.45, 0.55, 1.0]; P = [(x * x1b, y0, s.fz(x * x1b, y0) - off) for x in xs] + [(x * x1t, y1, s.fz(x * x1t, y1) - off) for x in xs[::-1]]; n = len(xs)
        K.add(P, [(i, i + 1, 2 * n - 2 - i, 2 * n - 1 - i) for i in range(n - 1)], m, hide=True, to=FR)
def rnd(Q, r):   # 다각형 모서리 둥글게
    o = []; n = len(Q)
    for i in range(n):
        a, b, c = [np.array(Q[(i + k - 1) % n], float) for k in range(3)]; u, v = nrm(a - b), nrm(c - b)
        for t in (0, 0.33, 0.66, 1): p = b + u * r * (1 - t) ** 2 + v * r * t ** 2; o.append(tuple(p))
    return o
def rubber(h, Q, w=0.016):   # 창 둘레 고무
    P = rnd(Q, 0.05); P = P + P[:2]; K.seam([(h.at(y)[0], y, z + h.z0) for z, y in P], OUT, w=w, h=0.004, raised=True, mat='rubber', reach=0.05)
def lamp(x, y, z, w, h, gp, tilt=0):   # 네모 전조등: 검은 틀 + 볼록 유리 + 속 세로결 + 안쪽 알
    K.box((x, y, z), (w, h, 0.05), 'black', b=0.012, skip='+z', grp=gp, uvs=1.2, hide=not H)
    K.box((x, y, z - (0.030 if H else 0.012)), (w - 0.035, h - 0.035, 0.03), 'lens', b=0.010, skip='+z', grp=gp, uvs=1.6)
    zz = z - (0.045 if H else 0.027); n = int(w / 0.022)
    for i in range(1, n - 1): xx = x - w / 2 + 0.018 + (w - 0.036) * i / (n - 1); K.seam([(xx, y - h / 2 + 0.03, zz), (xx, y + h / 2 - 0.03, zz)], FR, w=0.006, mat='lens', raised=True, h=0.002)
    K.disc((x - w * 0.18, y, zz), FR, [(0.034, 0.001), (0.030, 0.0035)], 'bulb', n=20); K.plate((x + w * 0.36, y, zz), FR, w * 0.14, h - 0.05, 0.002, 'amber')
def mirror(x0, y, z, gp):
    K.tube([(x0 - 0.01, y - 0.05, z + 0.02), (x0 + 0.05, y - 0.07, z), (x0 + 0.095, y - 0.05, z)], 0.009, 'plastic', seg=4 if H else 3, cap=False, grp=gp); K.tube([(x0 - 0.01, y + 0.09, z + 0.02), (x0 + 0.05, y + 0.10, z), (x0 + 0.095, y + 0.07, z)], 0.009, 'plastic', seg=4, cap=False, grp=gp, hide=not H)
    K.box((x0 + 0.10, y + 0.01, z), (0.115, 0.215, 0.05), 'plastic', b=0.014, grp=gp, uvs=1.0); K.box((x0 + 0.10, y + 0.01, z + 0.026), (0.095, 0.19, 0.001), 'mirror', skip='-z,-x,+x,-y,+y', grp=gp, uvs=1.1); mirror_view(K, (x0 + 0.10, y + 0.01, z + 0.0265), 0.095, 0.19)
def face(gp, gf, zf, hw, ybz):   # 앞모습 공통: 그릴 + 등 + 범퍼 + 번호판 자리(빈 판)
    K.plate((0.0, 0.79, zf), FR, 0.74, 0.175, 0.002, 'dark', mir=False)
    for i in range(5): K.seam([(-0.355, 0.725 + i * 0.033, zf), (0.355, 0.725 + i * 0.033, zf)], FR, w=0.013, h=0.005, raised=True, mat='plastic', mir=False)
    K.seam([(-0.37, 0.70, zf), (0.37, 0.70, zf), (0.37, 0.88, zf), (-0.37, 0.88, zf), (-0.37, 0.70, zf)], FR, w=0.014, h=0.005, raised=True, mat='plastic', mir=False)
    lamp(0.60, 0.79, zf - 0.012, 0.36, 0.185, gf)
    K.seam([(0.0, 0.945, zf), (0.40, 0.945, zf), (hw - 0.05, 0.92, zf)], FR, w=0.007); K.seam([(0.0, 0.62, zf), (hw - 0.05, 0.62, zf)], FR, w=0.007)
    K.prism([(zf + 0.03, 0.22), (zf - 0.035, 0.22), (zf - 0.052, 0.255), (zf - 0.052, 0.455), (zf - 0.030, 0.495), (zf + 0.03, 0.495)], 0.0, hw + 0.004, 'plastic', b=0.02, only='b', caps='b', grp=gf, uvs=0.9)
    K.plate((0.0, 0.37, zf - 0.052), FR, 0.35, 0.115, 0.005, 'plate', mir=False); [K.bolt((x, 0.40, zf - 0.057), FR, 0.007, reach=0.03) for x in (0.12,)]
    K.plate((0.54, 0.345, zf - 0.052), FR, 0.20, 0.085, 0.001, 'dark'); K.disc((0.54, 0.345, zf - 0.052), FR, [(0.036, 0.002), (0.030, 0.005)], 'lens', n=18)
    K.seam([(0.0, 0.445, zf - 0.052), (hw - 0.03, 0.445, zf - 0.052)], FR, w=0.006)
    for x in (0.14, 0.30): K.plate((x, 0.27, zf - 0.052), FR, 0.12, 0.022, 0.001, 'dark')
def wipers(h, y, gf):
    if H:
        for x in (-0.42, 0.16): K.tube([(x, y - 0.05, h.fz(abs(x), y - 0.05) - 0.012), (x + 0.10, y + 0.02, h.fz(abs(x), y) - 0.020), (x + 0.36, y + 0.045, h.fz(abs(x + 0.36), y) - 0.020)], 0.006, 'black', seg=3, cap=False, mir=False, grp=gf)
    else: K.seam([(0.1, y, h.fz(0, y)), (0.4, y + 0.03, h.fz(0.4, y))], FR, w=0.012, mat='black', raised=True)
# ═════ 트럭 ═════
zf = -2.262
K.prism([(-0.81, 0.29)] + arch(-1.45, 0.32, 0.41, 0.29, AN) + [(-2.16, 0.29), (zf + 0.008, 0.38), (zf, 0.55), (zf, 1.09), (zf + 0.010, 1.185), (-0.81, 1.185)], 0.0, 0.85, 'paint', b=0.028, only='b', caps='b', grp='tp', uvs=1.0)
C = House([(1.175, 0.842, zf + 0.008, -0.815), (1.26, 0.835, zf + 0.016, -0.82), (1.90, 0.790, zf + 0.075, -0.84), (1.955, 0.765, zf + 0.100, -0.86)], 0.09, 0, 'tp', (1.995, 0.68, zf + 0.20, -0.93))
C.front(1.27, 1.885, 0.655, 0.715, 'rubber', 0.0018); C.front(1.293, 1.862, 0.632, 0.690, 'glass', 0.0045)
door = [(-2.04, 1.275), (-1.02, 1.275), (-1.02, 1.86), (-1.955, 1.86)]; C.side(door, 'glass', 0.0025); rubber(C, door, 0.024); K.seam([(C.at(1.275)[0], 1.275, -1.86), (C.at(1.862)[0], 1.862, -1.86)], OUT, w=0.016, h=0.004, raised=True, mat='rubber')
K.seam([(0.85, 0.46, -1.055), (0.85, 0.80, -0.945), (0.85, 1.17, -0.945), (0.80, 1.88, -0.945), (0.78, 1.92, -1.0), (0.78, 1.92, -1.95), (0.80, 1.88, -2.03), (0.85, 1.20, -2.135), (0.85, 0.80, -2.135), (0.85, 0.47, -1.848)], OUT, w=0.008)
K.seam([(0.85, 0.97, -2.10), (0.85, 0.97, -0.98)], OUT, w=0.030, h=0.004, raised=True, mat='paint')   # 문 힘살
K.plate((0.85, 1.085, -1.07), OUT, 0.15, 0.048, 0.001, 'dark'); K.box((0.856, 1.092, -1.07), (0.016, 0.022, 0.125), 'plastic', b=0.005, skip='-x', grp='tf', hide=not H); K.disc((0.85, 1.04, -1.02), OUT, [(0.012, 0.002)], 'steel', n=12)
K.plate((0.85, 0.80, -2.19), OUT, 0.045, 0.05, 0.004, 'amber'); K.seam([(0.85, 0.36, -0.87), (0.85, 1.17, -0.87)], OUT, w=0.006)
for y in (0.72, 1.12): K.plate((0.85, y, -2.125), OUT, 0.05, 0.045, 0.004, 'paint')   # 경첩
rb = [(0.0, 1.38), (0.44, 1.38), (0.44, 1.80), (0, 1.80)]; bz = lambda y: C.at(y)[2] + 0.0   # 뒤 창
K.add([(x, y, bz(y) + 0.0015) for x, y in rb], [(0, 1, 2, 3)], 'rubber', hide=True, to=BK); K.add([(max(0, x - 0.02), y + (0.02 if y < 1.5 else -0.02), bz(y) + 0.003) for x, y in rb], [(0, 1, 2, 3)], 'glass', hide=True, to=BK)
K.seam([(0.0, 1.988, -1.55), (0.60, 1.985, -1.55)], UP, w=0.02, h=0.004, raised=True, mat='paint')
face('tp', 'tf', zf, 0.85, 0); wipers(C, 1.29, 'tf'); mirror(0.835, 1.39, -2.13, 'tf')
K.prism(arc(-1.45, 0.32, 0.405, 0, 180, AN), 0.45, 0.80, 'dark', caps='', grp='tf', uvs=0.25)   # 바퀴집 속
K.add([(0.80, 0.30, -2.16), (0, 0.30, -2.16), (0, 0.30, -0.81), (0.80, 0.30, -0.81)], [(0, 1, 2, 3)], 'dark', grp='tf', uvs=0.12, to=(0, -1, 0)); K.add([(0, 0.3, -0.806), (0.8, 0.3, -0.806), (0.8, 1.17, -0.806), (0, 1.17, -0.806)], [(0, 1, 2, 3)], 'frame', grp='tf', uvs=0.3, to=BK)
# 뼈대·축·공구함·옆 보호대
K.box((0.38, 0.52, 0.72), (0.08, 0.15, 3.06), 'frame', skip='-z', grp='tf', uvs=0.5); K.tube([(0, 0.32, 1.45), (0.64, 0.32, 1.45)], 0.05, 'frame', seg=5, cap=False, grp='tf', uvs=0.4)
if H: K.lathe([(0.0, -0.11), (0.08, -0.08), (0.12, 0), (0.08, 0.08), (0, 0.11)], (0, 0.32, 1.45), BK, 'frame', seg=8, mir=False, grp='tf', uvs=0.5)
K.box((0.71, 0.42, -0.33), (0.31, 0.36, 0.76), 'frame', b=0.02, grp='tf', uvs=0.9); K.seam([(0.865, 0.52, -0.69), (0.865, 0.52, 0.03)], OUT, w=0.008); K.box((0.872, 0.50, -0.33), (0.014, 0.05, 0.09), 'steel', b=0.004, skip='-x', grp='tf', hide=not H)
for z in (-0.60, -0.06): K.plate((0.865, 0.53, z), OUT, 0.05, 0.06, 0.004, 'steel'); K.bolt((0.865, 0.30, z), OUT, 0.008)
for y in (0.34, 0.53): K.box((0.862, y, 0.54), (0.022, 0.075, 0.86), 'steel', b=0.006, skip='', grp='tf', uvs=0.9)
if H:
    for z in (0.22, 0.86): K.box((0.80, 0.49, z), (0.09, 0.40, 0.035), 'frame', skip='+y', grp='tf', uvs=0.6)
K.box((0.71, 0.45, 2.09), (0.28, 0.20, 0.05), 'black', skip='+y', grp='tf', uvs=0.5); K.box((0.71, 0.33, 1.87), (0.25, 0.40, 0.012), 'black', skip='+y', grp='tf', uvs=0.7)   # 흙받이
K.prism(arc(1.45, 0.32, 0.40, 10, 170, AN), 0.60, 0.87, 'black', caps='', grp='tf', uvs=0.4) if H else None
# 짐칸
K.box((0.435, 0.70, 0.76), (0.87, 0.10, 3.04), 'deck', skip='-x', grp='tf', uvs=0.85)
for i in range(12): K.seam([(0.035 + i * 0.075, 0.75, -0.70), (0.035 + i * 0.075, 0.75, 2.20)], UP, w=0.030, h=0.004, raised=True, mat='deck')
for z in (-0.2, 0.5, 1.2, 1.9): K.seam([(0, 0.754, z), (0.84, 0.754, z)], UP, w=0.01)
def board(c, sz, n):   # 옆판: 접은 테 + 눌러 만든 골 셋
    K.box(c, sz, 'bed', b=0.010 if H else 0, skip='-y', grp='tp', uvs=0.95)
board((0.863, 0.90, 0.76), (0.036, 0.30, 3.04), OUT); K.box((0.42, 0.90, 2.262), (0.84, 0.30, 0.036), 'bed', b=0.0, skip='-y,-x,+x', grp='tp', uvs=0.95); K.box((0.42, 0.90, -0.742), (0.84, 0.30, 0.036), 'bed', skip='-y,-x,+x', grp='tp', uvs=0.8)
for y in (0.83, 0.90, 0.97):
    for a, b in ((-0.62, 0.66), (0.86, 2.14)): K.seam([(0.881, y, a), (0.881, y, b)], OUT, w=0.034, h=0.005, raised=True, mat='bed'); K.seam([(0.845, y, a), (0.845, y, b)], (-1, 0, 0), w=0.034, h=0.005, raised=True, mat='bed')
    K.seam([(0, y, 2.28), (0.74, y, 2.28)], BK, w=0.034, h=0.005, raised=True, mat='bed'); K.seam([(0, y, 2.244), (0.78, y, 2.244)], FR, w=0.034, h=0.005, raised=True, mat='bed')
for z in (-0.73, 0.76, 2.25): K.box((0.884, 0.885, z), (0.016, 0.34, 0.055), 'frame', b=0.004, skip='-x', grp='tf', uvs=0.8); K.bolt((0.892, 0.98, z), OUT, 0.009); K.bolt((0.892, 0.78, z), OUT, 0.009)
for z in (-0.35, 0.12, 0.42, 1.10, 1.45, 1.85): K.plate((0.881, 0.775, z), OUT, 0.045, 0.05, 0.005, 'steel'); K.bolt((0.886, 0.775, z), OUT, 0.006)   # 경첩·줄 걸이
K.box((0.60, 0.99, 2.290), (0.10, 0.035, 0.022), 'steel', b=0.005, skip='-z', grp='tf', hide=not H); K.plate((0.60, 0.92, 2.28), BK, 0.03, 0.12, 0.004, 'steel')
# 운전칸 보호대(관)
K.tube([(0.79, 1.04, -0.742), (0.79, 1.62, -0.742), (0.765, 1.665, -0.742), (0.72, 1.68, -0.742), (0, 1.68, -0.742)] if H else [(0.79, 1.04, -0.742), (0.79, 1.66, -0.742), (0, 1.66, -0.742)], 0.021, 'frame', seg=6 if H else 4, cap=False, grp='tf', uvs=0.8)
K.tube([(0.79, 1.36, -0.742), (0, 1.36, -0.742)], 0.014, 'frame', seg=4, cap=False, grp='tf', uvs=0.8)
if H:
    for x in (0.19, 0.50): K.tube([(x, 1.05, -0.742), (x, 1.67, -0.742)], 0.010, 'frame', seg=4, cap=False, grp='tf', uvs=0.8)
# 뒤: 등 뭉치 · 번호판 · 범퍼 막대
K.box((0.66, 0.565, 2.235), (0.33, 0.125, 0.06), 'black', b=0.012, skip='-z', grp='tf', uvs=1.3)
K.plate((0.755, 0.565, 2.265), BK, 0.11, 0.095, 0.005, 'red'); K.plate((0.645, 0.565, 2.265), BK, 0.09, 0.095, 0.005, 'amber'); K.plate((0.548, 0.565, 2.265), BK, 0.08, 0.095, 0.005, 'lens')
K.box((0, 0.50, 2.245), (0.38, 0.14, 0.02), 'black', skip='-z', mir=False, grp='tf', uvs=0.9); K.plate((0, 0.50, 2.255), BK, 0.34, 0.11, 0.005, 'plate', mir=False)
K.box((0.40, 0.35, 2.235), (0.80, 0.075, 0.05), 'frame', skip='-x', b=0.01, grp='tf', uvs=0.8); K.box((0.40, 0.44, 2.20), (0.05, 0.14, 0.04), 'frame', grp='tf', skip='+y,-y', uvs=0.5) if H else None
# 짐: 천막말이 + 줄 두 가닥
K.tube([(0, 0.838, -0.50), (0.55, 0.836, -0.49)], 0.088, 'canvas', seg=9 if H else 6, sh=(1, 0.95), grp='cargo', uvs=0.8, smooth=70)
for x in (0.20, 0.44): K.tube([(x, 0.838 + math.sin(a) * 0.086, -0.495 + math.cos(a) * 0.090) for a in [math.radians(i * 30) for i in range(12)]], 0.007, 'rope', seg=5, closed=True, hide=True)
# ═════ 승합차 (z +9 자리에서 구움) ═════
Z = 9.0; vf_, vr = -2.322, 2.30
z_ = lambda P: [(z + Z, y) for z, y in P]
K.prism(z_([(vr - 0.05, 0.29)] + arch(1.5, 0.30, 0.40, 0.29, AN) + arch(-1.5, 0.30, 0.40, 0.29, AN) + [(-2.22, 0.29), (vf_ + 0.008, 0.38), (vf_, 0.55), (vf_, 1.00), (vf_ + 0.010, 1.07), (vr, 1.07), (vr, 0.40)]), 0.0, 0.88, 'paint', b=0.028, only='b', caps='b', grp='vp', uvs=1.0)
N = House([(1.06, 0.872, vf_ + 0.008, vr - 0.004), (1.13, 0.866, vf_ + 0.014, vr - 0.008), (1.84, 0.822, vf_ + 0.085, vr - 0.045), (1.905, 0.795, vf_ + 0.115, vr - 0.065)], 0.09, Z, 'vp', (1.945, 0.70, vf_ + 0.24, vr - 0.14))
N.front(1.14, 1.835, 0.685, 0.742, 'rubber', 0.0018); N.front(1.163, 1.812, 0.662, 0.718, 'glass', 0.0045)
for Q in ([(-2.12, 1.15), (-1.30, 1.15), (-1.30, 1.80), (-2.02, 1.80)], [(-1.02, 1.17), (0.14, 1.17), (0.14, 1.80), (-1.02, 1.80)], [(0.40, 1.17), (2.02, 1.17), (2.00, 1.80), (0.40, 1.80)]): N.side(Q, 'glass', 0.0025); rubber(N, Q, 0.024)
def vs(P, **k): K.seam([(x, y, z + Z) for x, y, z in P], OUT, **k)
vs([(N.at(1.15)[0], 1.15, -1.92), (N.at(1.802)[0], 1.802, -1.92)], w=0.016, h=0.004, raised=True, mat='rubber'); vs([(N.at(1.18)[0], 1.18, -0.42), (N.at(1.79)[0], 1.79, -0.42)], w=0.014, h=0.004, raised=True, mat='rubber'); vs([(N.at(1.18)[0], 1.18, 1.22), (N.at(1.79)[0], 1.79, 1.22)], w=0.014, h=0.004, raised=True, mat='rubber')
vs([(0.88, 0.45, -1.115), (0.88, 0.70, -1.22), (0.88, 1.05, -1.22), (0.83, 1.83, -1.22), (0.82, 1.86, -1.27), (0.82, 1.86, -2.0), (0.83, 1.82, -2.07), (0.88, 1.06, -2.17), (0.88, 0.75, -2.17), (0.88, 0.43, -1.888)], w=0.008)
vs([(0.88, 0.36, -1.02), (0.88, 0.60, -1.10), (0.88, 1.05, -1.10), (0.83, 1.86, -1.10), (0.83, 1.86, 0.27), (0.88, 1.05, 0.27), (0.88, 0.36, 0.27), (0.88, 0.36, -1.02)], w=0.008)
vs([(0.88, 0.99, 0.30), (0.88, 0.99, 2.12)], w=0.020); vs([(0.88, 0.80, -2.14), (0.88, 0.80, 2.24)], w=0.045, h=0.005, raised=True, mat='plastic'); vs([(0.88, 0.36, 0.40), (0.88, 0.36, 1.04)], w=0.02, h=0.004, raised=True, mat='paint')
for z in (-1.33, -0.98): K.plate((0.88, 0.945, z + Z), OUT, 0.14, 0.046, 0.001, 'dark'); K.box((0.886, 0.952, z + Z), (0.016, 0.022, 0.115), 'plastic', b=0.005, skip='-x', grp='vf', hide=not H)
K.plate((0.88, 0.80, -2.225 + Z), OUT, 0.045, 0.05, 0.004, 'amber')
K.seam([(0.88, 0.93, 1.80 + Z), (0.88, 0.93, 1.95 + Z), (0.88, 0.85, 1.95 + Z), (0.88, 0.85, 1.80 + Z), (0.88, 0.93, 1.80 + Z)], OUT, w=0.006)
face('vp', 'vf', vf_ + Z, 0.88, 0); wipers(N, 1.165, 'vf'); mirror(0.868, 1.28, -2.18 + Z, 'vf')
bz = lambda y: N.at(y)[2] + Z; rb = [(0, 1.22), (0.64, 1.22), (0.60, 1.78), (0, 1.78)]
K.add([(x, y, bz(y) + 0.0015) for x, y in rb], [(0, 1, 2, 3)], 'rubber', hide=True, to=BK); K.add([(max(0, x - 0.022), y + (0.022 if y < 1.5 else -0.022), bz(y) + 0.003) for x, y in rb], [(0, 1, 2, 3)], 'glass', hide=True, to=BK)
K.seam([(0, 1.85, vr - 0.05 + Z), (0.68, 1.85, vr - 0.05 + Z), (0.72, 1.80, vr - 0.04 + Z), (0.74, 1.10, vr + Z), (0.72, 0.55, vr + Z), (0, 0.55, vr + Z)], BK, w=0.009)
K.box((0.795, 0.85, vr + 0.004 + Z), (0.10, 0.36, 0.03), 'black', b=0.010, skip='-z', grp='vf', uvs=1.4); K.plate((0.795, 0.945, vr + 0.019 + Z), BK, 0.075, 0.13, 0.005, 'red'); K.plate((0.795, 0.825, vr + 0.019 + Z), BK, 0.075, 0.085, 0.005, 'amber'); K.plate((0.795, 0.735, vr + 0.019 + Z), BK, 0.075, 0.07, 0.005, 'lens')
K.box((0, 0.985, vr + 0.008 + Z), (0.36, 0.05, 0.03), 'plastic', b=0.008, skip='-z', mir=False, grp='vf', hide=not H); K.plate((0, 0.80, vr + Z), BK, 0.44, 0.17, 0.001, 'dark', mir=False); K.plate((0, 0.80, vr + 0.001 + Z), BK, 0.35, 0.115, 0.004, 'plate', mir=False)
K.prism(z_([(vr - 0.03, 0.24), (vr + 0.03, 0.24), (vr + 0.045, 0.27), (vr + 0.045, 0.47), (vr + 0.02, 0.50), (vr - 0.03, 0.50)]), 0.0, 0.884, 'plastic', b=0.018, only='b', caps='b', grp='vf', uvs=0.9); K.seam([(0, 0.44, vr + 0.045 + Z), (0.84, 0.44, vr + 0.045 + Z)], BK, w=0.006); K.plate((0.66, 0.34, vr + 0.045 + Z), BK, 0.16, 0.045, 0.004, 'red')
for z in (-1.5, 1.5): K.prism(z_(arc(z, 0.30, 0.395, 0, 180, AN)), 0.45, 0.83, 'dark', caps='', grp='vf', uvs=0.25)
K.add([(0.84, 0.30, -2.2 + Z), (0, 0.30, -2.2 + Z), (0, 0.30, 2.26 + Z), (0.84, 0.30, 2.26 + Z)], [(0, 1, 2, 3)], 'dark', grp='vf', uvs=0.1, to=(0, -1, 0))
K.box((0.72, 0.30, 1.96 + Z), (0.24, 0.26, 0.012), 'black', skip='+y', grp='vf', uvs=0.7)
if H: K.tube([(0.70, 1.945, -1.70 + Z), (0.70, 1.968, -1.62 + Z), (0.70, 1.968, 1.95 + Z), (0.70, 1.94, 2.02 + Z)], 0.012, 'plastic', seg=4, cap=False, grp='vf', uvs=0.6)
for i in range(3): K.seam([(0.18 + 0.2 * i, 1.945, -1.5 + Z), (0.18 + 0.2 * i, 1.945, 1.9 + Z)], UP, w=0.03, h=0.004, raised=True, mat='paint')
print('parts', len(K.parts)); K.tris(len(sys.argv) > 4)
if len(sys.argv) > 4:
    G = K.groups() if len(sys.argv) > 5 else None; sys.exit()
K.bake(size, f'{out}/truck{q}.npz', samples=int(os.environ.get('SPP', 10)))
G = K.groups(); w = xform(G.pop('wheel'), t=(-6.0, -0.32, 0)); FL = np.diag([-1, 1, -1.0])   # 오른쪽 바퀴 = 반 바퀴 돌림
def wheels(zs, x0, s): return [xform(w, R @ (np.eye(3) * s), (sx * x0, 0.32 * s, z)) for z in zs for sx, R in ((-1, np.eye(3)), (1, FL))]
def fixn(T): T = T.copy(); T[:, 3:6] /= np.linalg.norm(T[:, 3:6], axis=1, keepdims=True); return T
for a in ('vp', 'vf'): G[a] = xform(G[a], t=(0, 0, -Z))
G['tf'] = np.concatenate([G['tf']] + [fixn(t) for t in wheels((-1.45,), 0.832, 1) + wheels((1.45,), 0.846, 1)]); G['vf'] = np.concatenate([G['vf']] + [fixn(t) for t in wheels((-1.5, 1.5), 0.868, 0.9375)])
write_glb(f'{out}/truck{q}.glb', G)

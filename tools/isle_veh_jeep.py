# 지프(우리 디자인): python isle_veh_jeep.py <q 1|0> <굽는 크기> <나올 폴더>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from isle_veh_lib import *
import math
q, size, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
K = Kit('jeep', q); H = bool(q)
def mats(K):
    OL = (0.128, 0.134, 0.062)
    K.mat('paint', OL, 0.52, wear=1.0, chip=0.8, dust=0.36, mud=1.0, y0=0.40, y1=1.02, streak=0.45, fade=0.5, wcol=(0.27, 0.255, 0.225))
    K.mat('inner', [v * 0.62 for v in OL], 0.7, wear=0.8, chip=0.7, dust=0.5, mud=0.5, y0=0.5, y1=0.95, wcol=(0.17, 0.155, 0.13))
    K.mat('rim', [v * 0.95 for v in OL], 0.55, wear=1.0, chip=0.9, dust=0.45, wcol=(0.2, 0.18, 0.15), rust=0.12)
    K.mat('frame', (0.028, 0.027, 0.026), 0.62, wear=0.9, chip=0.6, dust=0.25, mud=0.55, y0=0.3, y1=0.8, rust=0.25, wcol=(0.19, 0.17, 0.15), bump=0.15, bscale=90)
    K.mat('bar', (0.024, 0.024, 0.025), 0.5, wear=0.9, chip=0.5, dust=0.22, wcol=(0.2, 0.19, 0.18))
    K.mat('black', (0.022, 0.022, 0.023), 0.68, wear=0.3, dust=0.32, wcol=(0.09, 0.09, 0.09), bump=0.25, bscale=140)
    K.mat('wheelrim', (0.018, 0.018, 0.019), 0.46, wear=0.0, dust=0.12, bump=0.3, bscale=180)
    K.mat('tyre', (0.021, 0.0205, 0.020), 0.86, dust=0.42, var=0.25, bump=0.2, bscale=120)
    K.mat('lug', (0.027, 0.026, 0.025), 0.8, wear=0.5, wcol=(0.075, 0.068, 0.058), dust=0.2, var=0.25)
    K.mat('canvas', (0.205, 0.165, 0.098), 0.92, weave=0.75, dust=0.12, wrinkle=0.55, var=0.18, bump=0.35, bscale=260, dcol=(0.12, 0.095, 0.065))
    K.mat('stitch', (0.34, 0.30, 0.21), 0.9, dust=0.1)
    K.mat('bolt', (0.13, 0.125, 0.115), 0.45, rust=0.35, dust=0.3, wear=0.6, wcol=(0.35, 0.34, 0.32))
    K.mat('steel', (0.23, 0.225, 0.215), 0.36, rust=0.2, dust=0.2, chip=0.2)
    K.mat('chrome', (0.42, 0.42, 0.41), 0.2, rust=0.1, dust=0.15)
    K.mat('seam', (0.012, 0.011, 0.009), 0.95, dust=0.25)
    K.mat('dark', (0.008, 0.008, 0.008), 0.95, dust=0.1)
    K.mat('lens', (0.62, 0.64, 0.62), 0.08, dust=0.14, var=0.05, ao=0.5)
    K.mat('bulb', (0.88, 0.88, 0.80), 0.12, dust=0.0, ao=0.3)
    K.mat('red', (0.26, 0.012, 0.008), 0.18, dust=0.18, ao=0.5)
    K.mat('amber', (0.50, 0.17, 0.012), 0.18, dust=0.18, ao=0.5)
    K.mat('dial', (0.012, 0.012, 0.013), 0.6, dust=0.05)
    K.mat('needle', (0.75, 0.16, 0.02), 0.45, dust=0.0, var=0.0, ao=0.0)
    K.mat('white', (0.62, 0.60, 0.53), 0.5, dust=0.05)
    K.mat('wood', (0.17, 0.095, 0.045), 0.7, wear=0.4, chip=0.5, dust=0.25, wcol=(0.24, 0.16, 0.09))
    K.mat('mirror', (0.34, 0.40, 0.45), 0.06, dust=0.12, ao=0.3)
    K.mat('decal', (0.42, 0.40, 0.33), 0.6, chip=1.0, dust=0.3, wear=0.5)
mats(K)
# ───── 바퀴(가운데 (5, .443, 0), 바깥 = -x) ─────
W = (5.0, 0.443, 0.0); AX = (-1, 0, 0); ns = 24 if H else 12
def wheel(K, W, ns, H):
    wob = (lambda j, i: ((0.004 if j % 2 else -0.004) if i in (1, 3) and H else 0, 0))
    ty = [(0.34, -0.100), (0.434, -0.074), (0.443, 0.040), (0.434, 0.172), (0.388, 0.200), (0.268, 0.186)] if H else [(0.434, -0.080), (0.440, 0.150), (0.40, 0.198), (0.268, 0.186)]
    K.lathe(ty, W, AX, 'tyre', seg=ns, wob=wob, grp='wheel', mir=False, uvs=0.9, smooth=60, nohi=True)
    base = [(0.262, -0.080), (0.36, -0.100), (0.416, -0.080), (0.431, -0.050), (0.431, 0.150), (0.416, 0.180), (0.392, 0.196), (0.385, 0.2015), (0.372, 0.203), (0.366, 0.199), (0.335, 0.2045), (0.325, 0.2005), (0.30, 0.1985), (0.292, 0.1925), (0.268, 0.184)]
    K.lathe(base, W, AX, 'tyre', seg=90, mir=False, hide=True, smooth=40)
    nl = 30
    for i in range(nl):
        for sd in (0, 1):
            th = 360 / nl * (i + (0.5 if sd else 0)); X = rot((th, 0, 0)); L = X @ rot((0, 22 if sd else -22, 0)); xo = 0.112 if sd else -0.010
            c = np.array(W) + X @ V(-xo, 0.4365, 0); K.box(c, (0.105, 0.0125, 0.056), 'lug', r=L, b=0.002, mir=False, hide=True)
            c2 = np.array(W) + X @ V(-(0.166 if sd else -0.066), 0.424, 0.010 if sd else 0.010); K.box(c2, (0.034, 0.022, 0.05), 'lug', r=X @ rot((0, 0, 38 if sd else -38)), b=0.002, mir=False, hide=True)
        th = 360 / nl * (i + 0.25); X = rot((th, 0, 0)); K.box(np.array(W) + X @ V(-0.051, 0.4365, 0), (0.034, 0.0125, 0.034), 'lug', r=X @ rot((0, 30, 0)), b=0.002, mir=False, hide=True)
        X = rot((th * 1.0, 0, 0)); K.box(np.array(W) + X @ V(-0.2035, 0.350, 0), (0.0035, 0.018, 0.012), 'tyre', r=X, mir=False, hide=True)   # 옆면 잔 돌기
    rm = [(0.268, 0.186), (0.252, 0.193), (0.224, 0.114), (0.110, 0.134), (0.080, 0.160), (0.0, 0.176)] if H else [(0.268, 0.190), (0.222, 0.114), (0.10, 0.134), (0.0, 0.172)]
    K.lathe(rm, W, AX, 'rim', seg=ns if not H else 14, grp='wheel', mir=False, uvs=1.35, smooth=45, nohi=True)
    K.lathe([(0.0, -0.03), (0.365 if H else 0.40, -0.088)], W, AX, 'frame', seg=10 if H else 6, grp='wheel', mir=False, uvs=0.35)
    K.lathe([(0.268, 0.184), (0.264, 0.192), (0.250, 0.190), (0.243, 0.172), (0.222, 0.118), (0.205, 0.108), (0.120, 0.134), (0.088, 0.130), (0.078, 0.160), (0.0, 0.176)], W, AX, 'rim', seg=48, mir=False, hide=True)
    for i in range(8):   # 휠 구멍
        a = math.radians(45 * i + 10); d = V(0, math.cos(a), math.sin(a)); K.disc(np.array(W) + V(-0.123, 0, 0) + d * 0.166, AX, [(0.026, 0.0012), (0.0245, 0.003), (0.022, 0.0012)], 'rim', n=16, mir=False); K.disc(np.array(W) + V(-0.123, 0, 0) + d * 0.166, AX, [(0.0215, 0.002)], 'dark', n=16, mir=False)
    for i in range(5):
        a = math.radians(72 * i); d = V(0, math.cos(a), math.sin(a)); K.bolt(np.array(W) + V(-0.133, 0, 0) + d * 0.106, AX, 0.0105, 'steel', h=0.012, mir=False)
    for i in range(6): a = math.radians(60 * i + 20); K.bolt(np.array(W) + V(-0.17, 0, 0) + V(0, math.cos(a), math.sin(a)) * 0.05, AX, 0.005, 'bolt', h=0.004, mir=False, washer=False)
wheel(K, W, ns, H)
# ───── 옆판(문 트임 + 뒷바퀴 아치) ─────
n = 7 if H else 4
side = [(-0.655, 0.56), (-0.60, 1.10), (-0.60, 1.355), (-0.505, 1.355), (-0.455, 1.30), (-0.43, 1.16), (-0.405, 0.92), (-0.36, 0.81), (-0.30, 0.785), (0.02, 0.785), (0.09, 0.82), (0.145, 0.90), (0.235, 1.12), (0.30, 1.215), (0.40, 1.255), (1.36, 1.255), (1.36, 0.64)] + arc(0.73, 0.44, 0.515, 13.5, 166.5, n)
if not H: side = [p for i, p in enumerate(side) if i not in (4, 6, 8, 10, 13)]
K.prism(side, 0.695, 0.765, 'paint', b=0.012, only='b')
rt = [(0.20, 1.02), (0.29, 1.205), (0.395, 1.255), (1.36, 1.255)]
if H: K.tube([(0.735, y + 0.004, z) for z, y in rt], 0.017, 'paint', seg=4, a0=math.pi / 4, sh=(1.5, 0.6), uvs=0.8)   # 위 테(말아 접은 철판)
# 앞바퀴 덮개: 납작한 윗판 + 아치 속
fen = [(-1.565, 0.775), (-1.555, 0.98), (-1.52, 1.045), (-1.45, 1.075), (-0.80, 1.075), (-0.70, 1.045), (-0.645, 0.95), (-0.615, 0.585), (-0.675, 0.585)] + arc(-1.17, 0.44, 0.525, 18, 140, n)
if not H: fen = [p for i, p in enumerate(fen) if i not in (2, 5)]
K.prism(fen, 0.53, 0.885, 'paint', b=0.014, only='b')
# 뒷바퀴 덮개
rf = arc(0.73, 0.44, 0.515, 14, 166, n) + arc(0.73, 0.44, 0.58, 166, 14, n)
K.prism(rf, 0.755, 0.885, 'paint', b=0.012, only='b', caps='b')
# 뒷바퀴 집(짐칸 안쪽)
K.prism([(0.20, 0.75), (0.24, 0.98), (0.32, 1.03), (1.14, 1.03), (1.22, 0.98), (1.26, 0.75)], 0.52, 0.70, 'inner', b=0.02 if H else 0, only='a', caps='a', uvs=0.8)
# 바닥·벽
K.box((0.35, 0.735, 0.80), (0.70, 0.03, 1.10), 'inner', skip='-x,+x,-z,-y', uvs=0.75)   # 짐칸 바닥(윗면 .75)
K.box((0.35, 0.565, -0.10), (0.70, 0.03, 1.06), 'inner', skip='-x,+x,-z', uvs=0.7)
K.add([(0, 0.56, 0.255), (0.70, 0.56, 0.255), (0.70, 0.75, 0.255), (0, 0.75, 0.255)], [(0, 1, 2, 3)], 'inner', uvs=0.5, to=(0, 0, -1))
K.add([(0, 0.52, 0.24), (0.70, 0.52, 0.24), (0.70, 0.70, 1.33), (0, 0.70, 1.33)], [(0, 1, 2, 3)], 'dark', uvs=0.15, to=(0, -1, 0))
K.add([(0, 0.56, -0.60), (0.70, 0.56, -0.60), (0.70, 1.34, -0.575), (0, 1.34, -0.575)], [(0, 1, 2, 3)], 'inner', uvs=0.6, to=(0, 0, 1))
K.add([(0.50, 0.56, -0.625), (0.72, 0.56, -0.625), (0.72, 1.35, -0.61), (0.50, 1.35, -0.61)], [(0, 1, 2, 3)], 'paint', uvs=0.5, to=(0, 0, -1))   # 보닛과 옆판 사이 벽
K.box((0.35, 0.985, 1.335), (0.70, 0.54, 0.05), 'paint', b=0.012 if H else 0, skip='-x,+x', smooth=60)   # 뒤판
K.prism([(-0.075, 0.57), (-0.07, 0.72), (-0.045, 0.755), (0, 0.76), (0, 0.57)], -0.58, 0.25, 'inner', ax='z', caps='b', uvs=0.7, mir=True)   # 가운데 굴(변속기)
# 앞 가로판(카울) + 계기판
K.loft([[(x, y, z) for x in (0.0, 0.70)] for y, z in ((1.345, -0.64), (1.372, -0.60), (1.375, -0.515), (1.362, -0.488), (1.335, -0.478), (1.13, -0.50), (1.10, -0.53))], 'paint', closed=False, cap=False, smooth=60, uvs=1.5)
# 보닛: 가운데가 살짝 솟은 둥근 판
def hood(z, w, y): return [(0, y + 0.018, z), (w * 0.50, y + 0.014, z), (w * 0.82, y, z), (w * 0.95, y - 0.022, z), (w, y - 0.065, z), (w + 0.004, y - 0.27, z)]
hs = [(-1.555, 0.485, 1.185), (-1.54, 0.495, 1.215), (-1.50, 0.505, 1.233), (-1.20, 0.54, 1.275), (-0.90, 0.57, 1.312), (-0.590, 0.602, 1.344)]
if not H: hs = [hs[0], hs[2], hs[3], hs[5]]
K.loft([hood(*h) for h in hs], 'paint', closed=False, cap=False, smooth=70, uvs=1.05)
# 그릴 얼굴
gz = -1.552
K.prism([(0, 0.80), (0.49, 0.80), (0.525, 0.84), (0.525, 1.13), (0.485, 1.19), (0, 1.205)], gz + 0.06, gz, 'paint', ax='z', b=0.012, only='b', caps='b', uvs=1.1)
K.prism([(0.0, 0.88), (0.275, 0.88), (0.285, 0.89), (0.285, 1.13), (0.275, 1.14), (0.0, 1.14)], gz - 0.001, gz - 0.0035, 'dark', ax='z', caps='b', uvs=0.35, hide=not H) if H else None
for y in ([0.905 + i * 0.0525 for i in range(5)]): K.box((0.142, y, gz - 0.006), (0.286, 0.020, 0.022), 'paint', r=(-24, 0, 0), b=0.004, skip='-x,+x,+z', hide=not H, uvs=0.9)
if not H: K.plate((0.142, 1.01, gz), (0, 0, -1), 0.284, 0.26, 0.001, 'dark')
K.box((0.0, 1.01, gz - 0.012), (0.03, 0.27, 0.018), 'paint', b=0.004, skip='+z', hide=not H, mir=False)
# 전조등: 테 + 볼록 유리 + 살 둘
hl = (0.405, 1.025, gz)
K.lathe([(0.100, 0.0), (0.099, 0.026), (0.086, 0.030), (0.078, 0.012)] if H else [(0.10, 0.0), (0.096, 0.028), (0.08, 0.014)], hl, (0, 0, -1), 'black', seg=14 if H else 8, uvs=1.3)
K.lathe([(0.078, 0.012), (0.050, 0.024), (0.0, 0.030)] if H else [(0.08, 0.014), (0, 0.026)], hl, (0, 0, -1), 'lens', seg=14 if H else 8, uvs=1.8, smooth=60)
K.disc((hl[0], hl[1], gz - 0.03), (0, 0, -1), [(0.030, 0.001), (0.026, 0.003)], 'bulb', n=20)
for i in range(-4, 5): K.seam([(hl[0] + i * 0.0165, hl[1] - math.sqrt(max(0, 0.074 ** 2 - (i * 0.0165) ** 2)), gz - 0.03), (hl[0] + i * 0.0165, hl[1] + math.sqrt(max(0, 0.074 ** 2 - (i * 0.0165) ** 2)), gz - 0.03)], (0, 0, -1), w=0.006, mat='lens', raised=True, h=0.0025)
for dy in (-0.032, 0.032): K.tube([(hl[0] - 0.103, hl[1] + dy, gz - 0.012), (hl[0] - 0.08, hl[1] + dy, gz - 0.043), (hl[0] + 0.08, hl[1] + dy, gz - 0.043), (hl[0] + 0.103, hl[1] + dy, gz - 0.012)], 0.0055, 'bar', seg=3, cap=False, hide=not H, uvs=0.8)
# 방향등(덮개 앞) · 뒤등
K.box((0.735, 0.985, -1.568), (0.085, 0.045, 0.03), 'amber', b=0.006, skip='+z', uvs=1.4)
K.lathe([(0.052, 0.0), (0.052, 0.022), (0.044, 0.028)] if H else [(0.05, 0), (0.046, 0.026)], (0.585, 1.06, 1.36), (0, 0, 1), 'black', seg=10 if H else 7, uvs=1.2); K.lathe([(0.044, 0.026), (0.0, 0.034)], (0.585, 1.06, 1.36), (0, 0, 1), 'red', seg=10 if H else 7, uvs=1.6)
K.box((0.585, 0.965, 1.37), (0.075, 0.042, 0.028), 'amber', b=0.005, skip='-z', uvs=1.4)
# 앞 범퍼(ㄷ자 철) + 끌고리 + 권양기 자리
K.prism([(-1.66, 0.605), (-1.755, 0.605), (-1.785, 0.635), (-1.785, 0.755), (-1.755, 0.785), (-1.66, 0.785)], 0.0, 0.80, 'frame', b=0.012, only='b', caps='b', uvs=1.0)
K.box((0.43, 0.70, -1.60), (0.09, 0.13, 0.14), 'frame', skip='-z,+z', uvs=0.5)
if H:
    K.tube([(0.43 + math.cos(a) * 0.034, 0.80 + math.sin(a) * 0.045, -1.735) for a in [math.radians(v) for v in (-35, 30, 90, 150, 215)]], 0.010, 'steel', seg=3, cap=False, uvs=0.9)
    for s_ in (-1, 1): K.box((0.43 + s_ * 0.034, 0.789, -1.735), (0.014, 0.05, 0.05), 'frame', b=0.004, skip='-y', uvs=0.8)
K.box((0.0, 0.695, -1.792), (0.20, 0.115, 0.018), 'steel', b=0.005, skip='+z', mir=False); K.plate((0, 0.695, -1.80), (0, 0, -1), 0.13, 0.03, 0.002, 'dark', mir=False)
K.tube([(-0.028, 0.695, -1.81), (0.028, 0.695, -1.81)], 0.016, 'frame', seg=6, mir=False) if H else None
# 뒤 범퍼 반쪽 둘
K.prism([(1.37, 0.625), (1.47, 0.625), (1.495, 0.65), (1.495, 0.745), (1.47, 0.77), (1.37, 0.77)], 0.28, 0.80, 'frame', b=0.010, only='b', uvs=0.9)
# 뼈대·차축·판스프링
K.box((0.40, 0.50, -0.10), (0.07, 0.11, 3.0), 'frame', skip='', uvs=0.45)
for z in (-1.17, 0.73):
    K.tube([(0.0, 0.443, z), (0.62, 0.443, z)], 0.042, 'frame', seg=6 if H else 5, cap=False, uvs=0.5)
    if H: K.tube([(0.46, 0.45, z - 0.42), (0.46, 0.38, z), (0.46, 0.45, z + 0.42)], 0.03, 'frame', seg=3, cap=False, uvs=0.5)
K.lathe([(0.0, -0.12), (0.07, -0.10), (0.12, -0.03), (0.12, 0.03), (0.07, 0.10), (0, 0.12)], (0.0, 0.443, 0.73), (0, 0, 1), 'frame', seg=8, mir=False, uvs=0.5) if H else None
K.add([(0.52, 0.52, -1.5), (0.52, 1.07, -1.5), (0.52, 1.07, -0.62), (0.52, 0.52, -0.62)], [(0, 1, 2, 3)], 'dark', uvs=0.2, to=(1, 0, 0))
K.add([(0, 0.55, -1.50), (0.52, 0.55, -1.50), (0.52, 0.55, 0.24), (0, 0.55, 0.24)], [(0, 1, 2, 3)], 'dark', uvs=0.12, to=(0, -1, 0))
K.box((0.785, 0.515, -0.21), (0.10, 0.03, 0.62), 'frame', uvs=0.9)   # 옆 디딤판
# 앞유리 틀(위 묶음: 내 운전 화면에선 안 그림)
wb, wt = V(0.655, 1.365, -0.572), V(0.60, 1.925, -0.415); wd = nrm(wt - wb)
K.tube([wb, wb + (wt - wb) * 0.90, wt + V(-0.022, -0.018, 0), wt + V(-0.075, 0, 0), (0.0, 1.925, -0.415)], 0.026, 'paint', seg=6 if H else 4, sh=(1.0, 0.62), up=(0, -0.27, 0.96), grp='top', cap=False, a0=0 if H else math.pi / 4)
K.tube([(0.655, 1.392, -0.565), (0, 1.392, -0.565)], 0.024, 'paint', seg=4, a0=math.pi / 4, sh=(0.8, 1), grp='top', cap=False)
K.box((0.0, 1.80, -0.425), (0.17, 0.055, 0.022), 'black', r=(14, 0, 0), b=0.008, grp='top', mir=False); K.tube([(0, 1.83, -0.43), (0, 1.92, -0.418)], 0.008, 'bar', seg=4, grp='top', mir=False, cap=False) if H else None
K.box((0.0, 1.80, -0.4125), (0.155, 0.043, 0.001), 'mirror', r=(14, 0, 0), grp='top', mir=False, skip='-z,-x,+x,-y,+y')
if H:
    for x in (-0.33, 0.20): K.tube([(x, 1.40, -0.602), (x + 0.10, 1.415, -0.612), (x + 0.27, 1.425, -0.606)], 0.0055, 'bar', seg=3, mir=False, cap=False, grp='top')
    K.box((0.655, 1.355, -0.56), (0.045, 0.05, 0.06), 'frame', b=0.008, skip='-y', uvs=0.8)   # 앞유리 접는 경첩
# 옆 거울
K.tube([(0.745, 1.30, -0.565), (0.80, 1.40, -0.585), (0.822, 1.455, -0.585)], 0.0085, 'bar', seg=5 if H else 3, cap=False)
K.box((0.832, 1.525, -0.583), (0.125, 0.165, 0.026), 'black', r=(0, 0, 0), b=0.010, skip='', uvs=0.9); K.box((0.832, 1.525, -0.5685), (0.107, 0.147, 0.001), 'mirror', skip='-z,-x,+x,-y,+y', uvs=1.1)
mirror_mats(K); mirror_view(K, (0.832, 1.525, -0.568), 0.107, 0.147)
# 철봉(위 묶음)
K.tube([(0.665, 1.26, 0.80), (0.652, 1.62, 0.700), (0.632, 1.96, 0.580), (0.60, 2.065, 0.545), (0.53, 2.110, 0.530), (0.0, 2.110, 0.530)] if H else [(0.665, 1.26, 0.80), (0.635, 1.98, 0.575), (0.54, 2.110, 0.530), (0.0, 2.11, 0.53)], 0.032, 'bar', seg=7 if H else 5, grp='top', cap=False, uvs=0.85)
K.box((0.665, 1.262, 0.80), (0.10, 0.014, 0.13), 'bar', skip='-y', b=0.003)
# 의자(천): 방석 + 등받이 + 관 틀
def seat(x, H):
    bv = 0.045 if H else 0.032; sg = 2 if H else 1
    K.box((x, 0.892, 0.005), (0.44, 0.115, 0.45), 'canvas', b=bv, seg=sg, r=(-3, 0, 0), skip='-y', uvs=1.0, smooth=70)
    K.box((x, 1.185, 0.300), (0.43, 0.52, 0.095), 'canvas', b=bv, seg=sg, r=(12, 0, 0), uvs=1.0, smooth=70)
    if H:
        K.tube([(x - 0.19, 0.84, 0.23), (x - 0.19, 1.05, 0.325), (x - 0.19, 1.40, 0.398), (x - 0.15, 1.435, 0.404), (x + 0.15, 1.435, 0.404), (x + 0.19, 1.40, 0.398), (x + 0.19, 1.05, 0.325), (x + 0.19, 0.84, 0.23)], 0.0125, 'bar', seg=3, cap=False, uvs=0.8)
        for dx in (-0.17, 0.17): K.box((x + dx, 0.70, 0.0), (0.03, 0.27, 0.40), 'frame', skip='+y,-y', uvs=0.5)
    else: K.box((x, 0.70, 0.0), (0.34, 0.27, 0.40), 'frame', skip='+y,-y', uvs=0.35)
    up = (0, 1, 0); fw = (0, 0.2, -1)
    for dx in (-0.075, 0.075): K.seam([(x + dx, 0.95, -0.17), (x + dx, 0.95, 0.19)], up, w=0.012, h=0.003, mat='canvas'); K.seam([(x + dx, 0.98, 0.21), (x + dx, 1.40, 0.29)], fw, w=0.012, h=0.003, mat='canvas')
    for a, b, d in (((-0.165, 0.95, -0.165), (0.165, 0.95, -0.165), up), ((-0.165, 0.95, 0.185), (0.165, 0.95, 0.185), up), ((-0.165, 0.98, 0.20), (0.165, 0.98, 0.20), fw), ((-0.165, 1.395, 0.30), (0.165, 1.395, 0.30), fw), ((-0.165, 0.98, 0.20), (-0.165, 1.395, 0.30), fw), ((0.165, 0.98, 0.20), (0.165, 1.395, 0.30), fw), ((-0.165, 0.95, -0.165), (-0.165, 0.95, 0.185), up), ((0.165, 0.95, -0.165), (0.165, 0.95, 0.185), up)):
        a, b = V(*a), V(*b); m = max(2, int(np.linalg.norm(b - a) / 0.018))
        for i in range(m): p0, p1 = a + (b - a) * (i + 0.2) / m, a + (b - a) * (i + 0.75) / m; K.seam([p0 + V(x, 0, 0), p1 + V(x, 0, 0)], d, w=0.0045, h=0.002, mat='stitch', raised=True, step=0.05)
seat(0.42, H)
# ───── 운전대(따로 돌림) ─────
SC, SN = V(-0.31, 1.451, -0.3155), nrm((0, 0.612, 0.791)); su = nrm(V(0, 0.791, -0.612)); sr = V(1, 0, 0)
ring = [SC + (sr * math.cos(a) + su * math.sin(a)) * 0.196 for a in [2 * math.pi * i / (26 if H else 14) for i in range(26 if H else 14)]]
K.tube(ring, 0.0195, 'wheelrim', seg=6 if H else 4, closed=True, grp='steer', mir=False, uvs=1.3, up=SN)
for a in (90, 210, 330) if H else (90, 210, 330):
    a = math.radians(a + 180); d = sr * math.cos(a) + su * math.sin(a); K.tube([SC - SN * 0.035 + d * 0.03, SC - SN * 0.022 + d * 0.11, SC - SN * 0.004 + d * 0.188], 0.013, 'bar', seg=4, sh=(1.1, 0.5), up=SN, grp='steer', mir=False, cap=False, uvs=1.2)
K.lathe([(0.050, -0.05), (0.052, -0.022), (0.026, -0.010), (0.0, -0.004)] if H else [(0.05, -0.05), (0.05, -0.02), (0, -0.006)], SC, SN, 'wheelrim', seg=12 if H else 8, grp='steer', mir=False, uvs=1.4)
for i in range(40): a = 2 * math.pi * i / 40; d = sr * math.cos(a) + su * math.sin(a); t = nrm(np.cross(SN, d)); K.seam([SC + d * 0.196 - t * 0.0001 + d * 0.012 + SN * 0.013, SC + d * 0.196 - d * 0.012 + SN * 0.013], SN, w=0.0035, h=0.0012, mat='wheelrim', mir=False, step=0.01, reach=0.03)
# 기둥 · 계기판 · 손잡이
K.tube([SC - SN * 0.045, V(-0.31, 1.20, -0.52) + V(0, 0.02, -0.03)], 0.027, 'black', seg=8 if H else 5, mir=False, cap=False)
K.tube([V(-0.335, 1.372, -0.40), V(-0.44, 1.39, -0.375)], 0.006, 'bar', seg=4, mir=False) if H else None   # 방향등 손잡이
fc = (0, 0.05, 1); BKv = (0, 0, 1)
K.box((-0.02, 1.255, -0.480), (0.29, 0.145, 0.03), 'black', b=0.010, mir=False, skip='-z', r=(-5, 0, 0), uvs=2.2)
def gauge(x, y, r, hand=True):
    K.lathe([(r * 1.14, 0.0), (r * 1.14, 0.010), (r * 1.02, 0.014), (r * 0.98, 0.006)], (x, y, -0.4655), fc, 'chrome', seg=24, mir=False, hide=True)
    p = (x, y, -0.460); K.disc(p, fc, [(r, 0.0062)], 'dial', n=24, mir=False)
    for i in range(13): a = math.radians(-215 + i * 20); d = V(math.cos(a), -math.sin(a), 0); K.seam([np.array(p) + d * r * (0.70 if i % 3 else 0.58), np.array(p) + d * r * 0.88], fc, w=0.0024 if i % 3 else 0.0036, h=0.001, raised=True, mat='white', mir=False, step=0.1)
    a = math.radians(150); K.seam([np.array(p), np.array(p) + V(math.cos(a), math.sin(a), 0) * r * 0.75], fc, w=0.0035, h=0.002, raised=True, mat='amber', mir=False, step=0.1)
gauge(-0.10, 1.262, 0.036); gauge(-0.01, 1.285, 0.028); gauge(-0.01, 1.215, 0.028); gauge(0.065, 1.262, 0.030)
# 운전자 앞 계기 둘(카울 위, 운전대 위쪽 틈으로 보임): 큰 것 = 속도(바늘은 게임이 돌림), 작은 것 = 엔진 회전
DN = nrm((-0.05, 0.50, 0.86)); DU = nrm(V(0, 1, 0) - DN * DN[1]); DR = np.cross(DU, DN)
def dial(c, r, spd):
    c = np.array(c, float); K.lathe([(r * 1.02, -0.05), (r * 1.13, 0.012), (r * 0.98, 0.013), (r * 0.96, 0.004), (0, 0.004)] if H else [(r * 1.1, -0.04), (r * 1.1, 0.01), (0, 0.006)], c, DN, 'black', seg=13 if H else 8, mir=False, uvs=2.7, smooth=45)
    p = c + DN * 0.004; K.disc(p, DN, [(r * 0.95, 0.0006)], 'dial', n=32, mir=False, reach=0.03); n = 25 if spd else 17
    for i in range(n): a = math.radians(-125 + i * 250 / (n - 1)); e = DU * math.cos(a) + DR * math.sin(a); big = i % 4 == 0; K.seam([p + e * r * (0.66 if big else 0.76), p + e * r * 0.90], DN, w=0.0040 if big else 0.0022, h=0.0012, raised=True, mat='red' if i > n * 0.84 else 'white', mir=False, step=0.1, reach=0.03)
    K.seam([p + DU * -r * 0.52 - DR * r * 0.22, p + DU * -r * 0.52 + DR * r * 0.22], DN, w=0.012, h=0.0012, raised=True, mat='seam', mir=False, step=0.1, reach=0.03)
    if not spd: a = math.radians(-60); K.seam([p, p + (DU * math.cos(a) + DR * math.sin(a)) * r * 0.78], DN, w=0.0036, h=0.0022, raised=True, mat='amber', mir=False, step=0.1, reach=0.03)
    K.disc(p, DN, [(0.007, 0.002), (0.005, 0.004)], 'black', n=12, mir=False, reach=0.03)
DC = V(-0.345, 1.437, -0.462); dial(DC, 0.050, True); dial((-0.232, 1.424, -0.462), 0.036, False)
K.box((-0.295, 1.385, -0.490), (0.24, 0.05, 0.05), 'black', b=0.008, mir=False, skip='-y,-z', uvs=1.0)
for i, m_ in enumerate(('red', 'amber', 'lens')): K.disc((-0.345 + i * 0.028, 1.386, -0.465), BKv, [(0.007, 0.001), (0.0055, 0.004)], m_, n=10, mir=False)
for i in range(4):   # 똑딱이 스위치 넷
    x = 0.16 + i * 0.034; K.disc((x, 1.30, -0.49), fc, [(0.0105, 0.001), (0.0085, 0.004)], 'chrome', n=10, mir=False); K.seam([(x, 1.300, -0.49), (x, 1.314 if i % 2 else 1.286, -0.49)], fc, w=0.0055, h=0.005, raised=True, mat='chrome', mir=False, step=0.1)
NP = V(12, 0, 0)   # 속도 바늘(따로 도는 조각): 가운데 원점, 위(+y)가 0도, 앞(+z)이 보이는 쪽
K.add([NP + V(*p) for p in ((-0.0028, -0.010, 0.0085), (0.0028, -0.010, 0.0085), (0.0012, 0.040, 0.0085), (-0.0012, 0.040, 0.0085))], [(0, 1, 2, 3)], 'needle', grp='needle', mir=False, uvs=1.5, to=(0, 0, 1))
for i in range(3): K.disc((0.135, 1.215 + i * 0.035, -0.462), fc, [(0.009, 0.001), (0.008, 0.006), (0.004, 0.012)], 'chrome', n=10, mir=False)
K.plate((0.46, 1.235, -0.49), fc, 0.28, 0.15, 0.002, 'paint', mir=False); K.plate((0.46, 1.285, -0.488), fc, 0.05, 0.016, 0.006, 'bar', mir=False)
K.tube([(0.30, 1.352, -0.452), (0.32, 1.362, -0.425), (0.54, 1.362, -0.425), (0.56, 1.352, -0.452)], 0.009, 'bar', seg=5, mir=False, cap=False) if H else None   # 앞자리 손잡이
K.tube([(-0.02, 0.74, -0.20), (-0.02, 0.90, -0.19), (0.0, 1.02, -0.14)], 0.010, 'steel', seg=5 if H else 3, mir=False, cap=False); K.lathe([(0.0, -0.026), (0.022, -0.014), (0.026, 0.004), (0.016, 0.022), (0, 0.027)], (0.002, 1.035, -0.133), (0.1, 1, 0.3), 'black', seg=8 if H else 5, mir=False)
if H:
    K.lathe([(0.055, 0), (0.045, 0.02), (0.018, 0.06)], (-0.02, 0.75, -0.20), (0, 1, 0), 'black', seg=8, mir=False, uvs=0.7)
    for x in (-0.47, -0.36, -0.25): K.box((x, 0.70, -0.50), (0.055, 0.075, 0.014), 'black', r=(-35, 0, 0), b=0.004, mir=False, uvs=0.7)
# 예비 바퀴 걸이 + 삽(오른쪽) + 기름통(왼쪽 뒤)
K.box((0.0, 1.21, 1.42), (0.10, 0.42, 0.14), 'frame', b=0.01, mir=False, skip='-z', uvs=0.7)
K.lathe([(0.085, 0.0), (0.085, 0.10)], (0.0, 1.355, 1.44), (0, 0, 1), 'frame', seg=8, mir=False, uvs=0.5)
SX = 8.0   # 오른쪽에만 붙는 삽은 멀리서 구워 옮김(좌우가 같이 쓰는 옆판 무늬에 그림자가 묻지 않게)
if H:
    K.tube([(SX + 0.782, 1.165, 0.40), (SX + 0.782, 1.165, 1.02)], 0.0125, 'wood', seg=5, mir=False, grp='tool'); K.box((SX + 0.784, 1.165, 1.13), (0.014, 0.135, 0.22), 'steel', b=0.006, mir=False, grp='tool'); K.tube([(SX + 0.782, 1.215, 0.385), (SX + 0.782, 1.115, 0.385)], 0.010, 'wood', seg=4, mir=False, grp='tool')
    for z in (0.52, 0.95): K.box((SX + 0.780, 1.165, z), (0.036, 0.045, 0.028), 'canvas', b=0.004, mir=False, grp='tool')
else: K.box((SX + 0.780, 1.165, 0.76), (0.02, 0.05, 0.74), 'wood', mir=False, skip='-x', grp='tool')
for z0, r0, a, b in ((-1.17, 0.545, 18, 138), (0.73, 0.536, 15, 165)): K.seam([(0.89, y, z) for z, y in arc(z0, 0.44, r0, a, b, 24)], (1, 0, 0), w=0.017, h=0.004, raised=True, mat='black')   # 바퀴집 고무 테
# ───── 붙임 조각: 철판 틈 · 볼트 · 살 ─────
UP, OUT, FR, BK = (0, 1, 0), (1, 0, 0), (0, 0, -1), (0, 0, 1)
K.seam([(0.0, 1.36, -0.618), (0.40, 1.36, -0.618), (0.60, 1.33, -0.618)], UP, w=0.009); K.seam([(0.55, 1.15, -1.50), (0.59, 1.15, -1.05), (0.61, 1.17, -0.62)], OUT, w=0.008)
K.seam([(0.0, 1.235, -1.505), (0.30, 1.235, -1.505), (0.50, 1.20, -1.505)], (0, 1, -0.3), w=0.008)
K.seam([(0.20, 1.29, -1.44), (0.23, 1.36, -0.70)], UP, w=0.022, h=0.004, raised=True, mat='paint')   # 보닛 힘살
for i in range(5): z = -1.02 + i * 0.066; K.plate((0.60, 1.215, z), OUT, 0.020, 0.085, 0.006, 'paint'); K.plate((0.60, 1.215, z + 0.017), OUT, 0.010, 0.082, 0.0008, 'dark')
K.box((0.565, 1.165, -1.30), (0.03, 0.085, 0.035), 'black', b=0.005, uvs=0.8, hide=not H); K.plate((0.565, 1.225, -1.30), OUT, 0.02, 0.05, 0.004, 'steel')   # 보닛 걸쇠
K.seam([(0.77, 1.10, 0.27), (0.77, 1.10, 0.42)], OUT); K.seam([(0.77, 1.245, 1.30), (0.77, 0.70, 1.30)], OUT); K.seam([(0.77, 0.70, -0.60), (0.77, 0.70, 0.18)], OUT, w=0.008); K.seam([(0.77, 1.34, -0.52), (0.77, 0.66, -0.58)], OUT, w=0.006)
K.seam([(0.77, 1.06, 0.36), (0.77, 1.06, 1.27)], OUT, w=0.018, h=0.004, raised=True, mat='paint')
K.seam([(0.0, 0.76, 1.36), (0.52, 0.76, 1.36), (0.52, 1.22, 1.36), (0, 1.22, 1.36)], BK, w=0.009)
for y in (0.86, 1.0, 1.14): K.seam([(0.13, y, 1.36), (0.46, y, 1.36)], BK, w=0.022, h=0.004, raised=True, mat='paint')
for y in (0.80, 1.18): K.plate((0.50, y, 1.36), BK, 0.075, 0.035, 0.006, 'paint'); [K.bolt((0.475 + i * 0.05, y, 1.36), BK, 0.006) for i in range(2)]
K.plate((0.30, 0.685, 1.36), BK, 0.13, 0.024, 0.003, 'dark')
for z in (-1.40, -1.17, -0.94): K.bolt((0.62, 1.075, z), UP, 0.008); K.bolt((0.84, 1.075, z), UP, 0.007)
K.seam([(0.57, 1.075, -1.44), (0.57, 1.075, -0.80)], UP, w=0.007); K.seam([(0.66, 1.075, -1.38), (0.66, 1.075, -0.86)], UP, w=0.02, h=0.004, raised=True, mat='paint'); K.seam([(0.77, 1.075, -1.38), (0.77, 1.075, -0.86)], UP, w=0.02, h=0.004, raised=True, mat='paint')
for a in range(20, 165, 24): K.bolt((0.89, 0.44 + math.sin(math.radians(a)) * 0.553, 0.73 + math.cos(math.radians(a)) * 0.553), OUT, 0.007)
for a in (40, 75, 105, 135): K.bolt((0.89, 0.44 + math.sin(math.radians(a)) * 0.575, -1.17 + math.cos(math.radians(a)) * 0.575), OUT, 0.007)
for x in (0.20, 0.36, 0.56, 0.72): K.bolt((x, 0.74, -1.79), FR, 0.010); K.bolt((x, 0.65, -1.79), FR, 0.010)
for x in (0.36, 0.72): K.bolt((x, 0.70, 1.50), BK, 0.010)
for x, y in ((0.02, 0.83), (0.27, 0.835), (0.50, 0.86), (0.50, 1.11), (0.27, 1.17), (0.05, 1.18)): K.bolt((x, y, gz - 0.005), FR, 0.007)
for x in (0.04, 0.30, 0.55): K.bolt((x, 1.372, -0.56), UP, 0.007)
for i in range(7): K.plate((0.14 + i * 0.035, 1.374, -0.590 + 0.02), UP, 0.012, 0.055, 0.003, 'dark', upd=(0, 0, 1))   # 바람 들이는 살
for x in (0.10, 0.25, 0.40): K.seam([(x, 0.752, 0.32), (x, 0.752, 1.28)], UP, w=0.030, h=0.005, raised=True, mat='inner')
for z in (0.36, 0.80, 1.26): K.bolt((0.175, 0.752, z), UP, 0.007); K.bolt((0.325, 0.752, z), UP, 0.007)
for p in ((0.63, 1.27, 0.755), (0.70, 1.27, 0.755), (0.63, 1.27, 0.845), (0.70, 1.27, 0.845)): K.bolt(p, UP, 0.007)
K.disc((0.77, 1.155, 1.02), (1, 0, 0), [(0.055, 0.001), (0.050, 0.006), (0.046, 0.004), (0.030, 0.004), (0.027, 0.012), (0.024, 0.013)], 'frame', n=24)   # 기름 마개
for y in (1.20, 1.0, 0.80): K.bolt((0.765, y, 1.335), OUT, 0.006)
for z in (-0.52, -0.30, -0.08, 0.12): K.bolt((0.765, 0.60, z), OUT, 0.006)
for z in (-0.45, -0.32, -0.19, -0.06, 0.07): K.plate((0.785, 0.53, z), UP, 0.075, 0.020, 0.004, 'steel')
K.plate((0.765, 0.955, -0.52), OUT, 0.09, 0.06, 0.002, 'decal')   # 바랜 네모 표시(글자 없음)
print('parts', len(K.parts)); K.tris(len(sys.argv) > 4)
if len(sys.argv) > 4: sys.exit()
res = K.bake(size, f'{out}/jeep{q}.npz', samples=int(os.environ.get('SPP', 10)))
G = K.groups()
G['wheel'] = xform(G['wheel'], t=(-5.0, -0.443, 0)); C0 = V(-0.31, 1.451, -0.3155); G['steer'] = xform(G['steer'], t=-C0); G['needle'] = xform(G['needle'], t=-NP); print('dial', DC, DN)
R = rot((0, 90, 0))   # 바깥(-x) → 뒤(+z)
G['body'] = np.r_[G['body'], xform(G.pop('tool'), t=(-SX, 0, 0)), xform(G['wheel'], R @ np.diag([1, 1, 1.0]), (0, 1.355, 1.60))]
write_glb(f'{out}/jeep{q}.glb', G)

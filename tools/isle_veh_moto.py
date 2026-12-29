# 오토바이(우리 디자인, 오프로드형): python isle_veh_moto.py <q 1|0> <굽는 크기> <나올 폴더>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from isle_veh_lib import *
import math
q, size, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
K = Kit('moto', q); H = bool(q)
OL = (0.128, 0.134, 0.062)
K.mat('paint', OL, 0.42, wear=1.0, chip=0.8, dust=0.32, mud=0.55, y0=0.35, y1=0.85, fade=0.35, wcol=(0.27, 0.255, 0.225))
K.mat('frame', (0.026, 0.026, 0.026), 0.5, wear=0.9, chip=0.5, dust=0.25, mud=0.5, y0=0.25, y1=0.75, rust=0.12, wcol=(0.2, 0.18, 0.16))
K.mat('black', (0.022, 0.022, 0.023), 0.66, wear=0.25, dust=0.28, wcol=(0.09, 0.09, 0.09), bump=0.25, bscale=140)
K.mat('grip', (0.017, 0.017, 0.018), 0.74, dust=0.15, bump=0.3, bscale=200)
K.mat('tyre', (0.021, 0.0205, 0.020), 0.86, dust=0.42, var=0.25, bump=0.2, bscale=120)
K.mat('lug', (0.027, 0.026, 0.025), 0.8, wear=0.5, wcol=(0.075, 0.068, 0.058), dust=0.2, var=0.25)
K.mat('leather', (0.032, 0.026, 0.021), 0.55, wear=0.8, chip=0.3, wrinkle=0.35, dust=0.25, bump=0.4, bscale=170, wcol=(0.12, 0.09, 0.065))
K.mat('canvas', (0.205, 0.165, 0.098), 0.92, weave=0.75, dust=0.12, wrinkle=0.7, var=0.2, bump=0.35, bscale=260, dcol=(0.12, 0.095, 0.065))
K.mat('strap', (0.075, 0.050, 0.030), 0.7, wear=0.6, wcol=(0.16, 0.11, 0.07), dust=0.2)
K.mat('stitch', (0.34, 0.30, 0.21), 0.9, dust=0.1)
K.mat('alloy', (0.20, 0.20, 0.195), 0.48, wear=0.5, dust=0.28, mud=0.6, y0=0.25, y1=0.7, bump=0.35, bscale=150, wcol=(0.34, 0.34, 0.33))
K.mat('fin', (0.085, 0.085, 0.085), 0.55, wear=0.8, dust=0.3, mud=0.3, y0=0.3, y1=0.8, wcol=(0.28, 0.28, 0.27))
K.mat('steel', (0.23, 0.225, 0.215), 0.34, rust=0.15, dust=0.18, chip=0.2)
K.mat('chrome', (0.42, 0.42, 0.41), 0.2, rust=0.08, dust=0.15)
K.mat('pipe', (0.115, 0.092, 0.072), 0.42, rust=0.45, dust=0.2, chip=0.3)
K.mat('bolt', (0.15, 0.145, 0.135), 0.42, rust=0.3, dust=0.25, wear=0.6, wcol=(0.35, 0.34, 0.32))
K.mat('seam', (0.012, 0.011, 0.009), 0.95, dust=0.25)
K.mat('dark', (0.008, 0.008, 0.008), 0.95, dust=0.1)
K.mat('lens', (0.62, 0.64, 0.62), 0.08, dust=0.14, var=0.05, ao=0.5)
K.mat('bulb', (0.88, 0.88, 0.80), 0.12, dust=0.0, ao=0.3)
K.mat('red', (0.26, 0.012, 0.008), 0.18, dust=0.18, ao=0.5)
K.mat('amber', (0.50, 0.17, 0.012), 0.18, dust=0.18, ao=0.5)
K.mat('dial', (0.016, 0.017, 0.018), 0.6, dust=0.05)
K.mat('white', (0.62, 0.60, 0.53), 0.5, dust=0.05)
K.mat('mirror', (0.34, 0.40, 0.45), 0.06, dust=0.12, ao=0.3)
mirror_mats(K)
UP, OUT, FR, BK = (0, 1, 0), (1, 0, 0), (0, 0, -1), (0, 0, 1)
# ───── 바퀴(멀리서 구움): 굵은 산길 무늬 타이어 + 철살 ─────
def wheel(W, R, hw, grp, front):
    W = np.array(W, float); AX = (1, 0, 0); rr = R - 0.085; ns = 26 if H else 12
    ty = [(rr, -hw * 0.62), (R - 0.040, -hw), (R - 0.004, -hw * 0.72), (R, 0.0), (R - 0.004, hw * 0.72), (R - 0.040, hw), (rr, hw * 0.62)] if H else [(rr, -hw * 0.6), (R - 0.03, -hw), (R, 0.0), (R - 0.03, hw), (rr, hw * 0.6)]
    K.lathe(ty, W, AX, 'tyre', seg=ns, grp=grp, mir=False, uvs=0.85, smooth=60, nohi=True, wob=(lambda j, i: (0.004 if j % 2 else -0.004, 0) if i in (2, 4) and H else (0, 0)))
    g = 0.013; K.lathe([(rr, -hw * 0.62), (R - 0.045, -hw * 0.99), (R - 0.02, -hw * 0.86), (R - 0.004 - g, -hw * 0.62), (R - g, 0), (R - 0.004 - g, hw * 0.62), (R - 0.02, hw * 0.86), (R - 0.045, hw * 0.99), (rr, hw * 0.62)], W, AX, 'tyre', seg=72, mir=False, hide=True)
    nl = 26 if front else 24
    for i in range(nl):
        th = 360 / nl * i; X = rot((th, 0, 0)); X2 = rot((th + 180 / nl, 0, 0)); pw = 2 * math.pi * R / nl
        K.box(W + X @ V(0, R - 0.008, 0), (hw * 0.62, 0.016, pw * 0.52), 'lug', r=X, b=0.002, mir=False, hide=True)
        for sd in (-1, 1):
            K.box(W + X2 @ V(sd * hw * 0.52, R - 0.010, 0), (hw * 0.42, 0.016, pw * 0.50), 'lug', r=X2 @ rot((0, 0, -sd * 8)), b=0.002, mir=False, hide=True)
            K.box(W + X @ V(sd * hw * 0.80, R - 0.022, 0), (hw * 0.34, 0.018, pw * 0.50), 'lug', r=X @ rot((0, 0, -sd * 48)), b=0.002, mir=False, hide=True)
    for s in (1, -1):   # 철 테(양쪽 테두리 + 속 홈)
        K.lathe([(rr + 0.006, hw * 0.66), (rr - 0.014, hw * 0.66), (rr - 0.020, 0.0)] if H else [(rr + 0.006, hw * 0.62), (rr - 0.018, 0.0)], W, np.array(AX) * s, 'alloy', seg=ns, grp=grp, mir=False, uvs=0.9)
    K.tube([W + V(-hw * 0.95, 0, 0), W + V(-hw * 0.8, 0, 0), W + V(hw * 0.8, 0, 0), W + V(hw * 0.95, 0, 0)], [0.026, 0.040, 0.040, 0.026], 'alloy', seg=9 if H else 5, grp=grp, mir=False, uvs=0.8)
    n = 20 if H else 8
    for i in range(n):   # 살: 허브 옆면에서 테 가운데로 엇갈려
        a = 2 * math.pi * i / n; b = a + (0.55 if i // 2 % 2 else -0.55); s = 1 if i % 2 else -1
        p0 = W + V(s * hw * 0.72, math.cos(b) * 0.036, math.sin(b) * 0.036); p1 = W + V(s * 0.004, math.cos(a) * (rr - 0.014), math.sin(a) * (rr - 0.014)); K.tube([p0, p1], 0.0036 if H else 0.0055, 'steel', seg=3, cap=False, grp=grp, mir=False, uvs=0.55)
    ds = -1 if front else 1; K.lathe([(0.105 if front else 0.09, 0.0), (0.105 if front else 0.09, 0.005), (0.055, 0.005)], W + V(ds * hw * 0.86, 0, 0), (ds, 0, 0), 'steel', seg=16 if H else 9, grp=grp, mir=False, uvs=0.8)   # 브레이크 원판
    for i in range(12): a = 2 * math.pi * i / 12; K.disc(W + V(ds * hw * 0.86 + ds * 0.005, math.cos(a) * 0.086, math.sin(a) * 0.086), (ds, 0, 0), [(0.006, 0.001)], 'dark', n=8, mir=False)
    if not front: K.lathe([(0.075, 0.0), (0.082, 0.003), (0.082, 0.008), (0.05, 0.010)], W + V(-hw * 0.86, 0, 0), (-1, 0, 0), 'steel', seg=14, grp=grp, mir=False, hide=not H, uvs=0.8, wob=(lambda j, i: (0.004 if j % 2 else -0.003, 0) if i in (1, 2) and H else (0, 0)))
FW, RW = V(6, 0.339, -0.729), V(9, 0.3117, 0.6723)
wheel(FW, 0.3362, 0.048, 'wheelF', True); wheel(RW, 0.3046, 0.058, 'wheelR', False)
fz, fy, rz, ry = -0.729, 0.339, 0.6723, 0.3117
# ───── 핸들 뭉치(bar): 앞갈퀴 · 삼각판 · 전조등 · 핸들 · 거울 · 앞 흙받이 ─────
ft = V(0.088, 1.03, -0.405); fb = V(0.088, fy, fz + 0.012); fd = nrm(ft - fb)   # 갈퀴 윗끝·아랫끝
L = np.linalg.norm(ft - fb); at = lambda t, dx=0: fb + (ft - fb) * t + V(dx, 0, 0); g_ = 'bar'
K.tube([at(-0.03), at(0.0), at(0.40)], [0.020, 0.030, 0.026], 'alloy', seg=8 if H else 5, grp=g_, uvs=0.9)   # 아래 통
if H:
    ph = [at(0.40 + 0.30 * i / 12) for i in range(13)]; K.tube(ph, [0.030 if i % 2 else 0.0235 for i in range(13)], 'black', seg=10, cap=False, hide=True)
    K.tube([at(0.40), at(0.70)], 0.029, 'black', seg=8, grp=g_, nohi=True)   # 주름 고무(굽기에만 주름)
else: K.tube([at(0.40), at(0.70)], 0.027, 'black', seg=5, grp=g_, cap=False)
K.tube([at(0.70), at(1.03)], 0.019, 'chrome', seg=7 if H else 4, grp=g_)
for t, w in ((0.79, 0.075), (0.985, 0.075)): c = at(t); c[0] = 0; K.box(c, (0.25, 0.034, w), 'frame', r=(math.degrees(math.atan2(fd[2], fd[1])), 0, 0), b=0.008, grp=g_, mir=False); K.bolt(at(t) + V(0, 0, -0.04), FR, 0.008); K.bolt(at(t) + V(0, 0.03, 0), UP, 0.011)
K.tube([at(0.05) + V(0, 0, 0.03), at(-0.01) + V(0, 0, 0.035)], 0.018, 'alloy', seg=5, grp=g_, mir=True) if H else None
K.tube([(-0.105, fy, fz), (0.105, fy, fz)], 0.013, 'steel', seg=6 if H else 4, grp=g_, mir=False)
if H: K.box(fb + V(-0.176 - 0.0, 0.085, 0.075), (0.032, 0.085, 0.06), 'alloy', b=0.008, grp=g_, mir=False)   # 브레이크 물개
# 앞 흙받이: 높이 든 산길형
def guard(cz, cy, R, a0, a1, n, hw, tip=0):
    S = []
    for i in range(n + 1):
        t = i / n; a = math.radians(a0 + (a1 - a0) * t); w = hw * (0.55 + 0.45 * math.sin(math.pi * min(1, 0.18 + t * 0.75))); r = R + tip * (1 - t) ** 2
        p = lambda x, dr: (x, cy + math.sin(a) * (r + dr), cz + math.cos(a) * (r + dr)); S.append([p(0, 0.014), p(w * 0.62, 0.010), p(w, -0.012), p(w * 0.97, -0.022), p(w * 0.55, -0.004), p(0, 0.000)])
    return S
K.loft(guard(fz, fy, 0.388, 150, 30, 8 if H else 5, 0.082, 0.035), 'paint', closed=True, cap=True, grp=g_, smooth=65, uvs=1.0)
hc = V(0, 0.965, -0.535)   # 전조등 통
K.lathe([(0.0, -0.105), (0.055, -0.098), (0.088, -0.055), (0.098, 0.0), (0.103, 0.004), (0.103, 0.022), (0.090, 0.026), (0.086, 0.014)] if H else [(0.0, -0.10), (0.08, -0.06), (0.10, 0.02), (0.086, 0.016)], hc, FR, 'paint', seg=18 if H else 9, grp=g_, mir=False, uvs=1.1, smooth=60)
K.lathe([(0.087, 0.013), (0.055, 0.024), (0.0, 0.031)] if H else [(0.087, 0.015), (0, 0.028)], hc, FR, 'lens', seg=18 if H else 9, grp=g_, mir=False, uvs=1.7, smooth=60)
K.disc(hc + V(0, 0, -0.031), FR, [(0.034, 0.001), (0.028, 0.004)], 'bulb', n=20, mir=False)
for i in range(-4, 5): h = math.sqrt(max(0, 0.080 ** 2 - (i * 0.018) ** 2)); K.seam([hc + V(i * 0.018, -h, -0.03), hc + V(i * 0.018, h, -0.03)], FR, w=0.007, mat='lens', raised=True, h=0.0025, mir=False)
for dy in (-0.036, 0.036): K.tube([hc + V(-0.104, dy, -0.014), hc + V(-0.075, dy, -0.046), hc + V(0.075, dy, -0.046), hc + V(0.104, dy, -0.014)], 0.005, 'frame', seg=3, cap=False, grp=g_, mir=False, hide=not H, uvs=0.8)
if H: K.tube([hc + V(0.098, 0, 0.02), V(0.088, 0.965, -0.43)], 0.011, 'frame', seg=4, cap=False, grp=g_)
for s in (1, -1): K.lathe([(0.0, -0.022), (0.026, -0.016), (0.029, 0.006), (0.0, 0.016)], V(s * 0.150, 0.905, -0.500), FR, 'amber', seg=8 if H else 5, grp=g_, mir=False, uvs=1.3)
K.tube([(-0.13, 0.905, -0.47), (0.13, 0.905, -0.47)], 0.007, 'frame', seg=4 if H else 3, cap=False, grp=g_, mir=False)
# 계기 둘
for x, r in ((-0.045, 0.040), (0.045, 0.032)):
    c, d = V(x, 1.088, -0.462), nrm((0, 0.80, 0.60)); K.lathe([(r * 0.8, -0.045), (r * 1.10, -0.03), (r * 1.12, 0.006), (r * 0.98, 0.008), (0, 0.004)], c, d, 'black', seg=14 if H else 6, grp=g_, mir=False, uvs=1.7, smooth=40)
    p = c + d * 0.006; K.disc(p, d, [(r * 0.94, 0.0006)], 'dial', n=24, mir=False, reach=0.03); u = V(1, 0, 0); v = nrm(np.cross(d, u))
    for i in range(13): a = math.radians(215 - i * 20); e = u * math.cos(a) + v * math.sin(a); K.seam([p + e * r * (0.72 if i % 3 else 0.58), p + e * r * 0.88], d, w=0.0022 if i % 3 else 0.0034, h=0.0014, raised=True, mat='white', mir=False, step=0.1, reach=0.03)
    if x < 0: MC, MD = p, d   # 왼쪽 = 속도(바늘은 게임이 돌림)
    else: K.seam([p, p + (u * -0.6 + v * 0.45) * r], d, w=0.0032, h=0.002, raised=True, mat='red', mir=False, step=0.1, reach=0.03)
# 핸들: 가운데 → 위로 꺾임 → 손잡이(손 자리 그대로: 오른 [.485,1.178,-.262] · 왼 [-.478,1.127,-.258])
for s, G_, tip in ((1, V(0.485, 1.178, -0.262), V(0.583, 1.170, -0.226)), (-1, V(-0.478, 1.127, -0.258), V(-0.583, 1.119, -0.220))):
    ga = nrm(tip - G_); st = G_ - ga * 0.075; bend = V(s * 0.255, 1.180 if s > 0 else 1.150, -0.345); low = V(s * 0.115, 1.085, -0.405)
    K.tube([V(0, 1.080, -0.408), low, low + (bend - low) * 0.88, bend + (st - bend) * 0.18, st - ga * 0.02], 0.0125, 'frame', seg=7 if H else 4, cap=False, grp=g_, mir=False, uvs=1.1)
    K.tube([st, tip], 0.0185, 'grip', seg=9 if H else 5, grp=g_, mir=False, uvs=1.3, nohi=True); K.tube([st, tip], 0.0168, 'grip', seg=16, mir=False, hide=True)
    for i in range(22): c = st + (tip - st) * (0.04 + i * 0.043); K.lathe([(0.0165, -0.0022), (0.0186, -0.0012), (0.0186, 0.0012), (0.0165, 0.0022)], c, ga, 'grip', seg=16, mir=False, hide=True)   # 손잡이 고무 고리
    K.lathe([(0.024, -0.003), (0.024, 0.003), (0.0, 0.004)], tip, ga, 'grip', seg=9 if H else 5, grp=g_, mir=False)
    hb = st - ga * 0.035; K.tube([hb - ga * 0.022, hb + ga * 0.037], 0.023, 'black', seg=7 if H else 4, grp=g_, mir=False)   # 스위치 뭉치
    fw = nrm(np.cross(ga, V(0, 1, 0))) * -s; fw = fw if fw[2] < 0 else -fw
    lv = [hb + fw * 0.025, hb + fw * 0.058 + ga * 0.03, hb + fw * 0.066 + ga * 0.12, hb + fw * 0.058 + ga * 0.185]; K.tube([p + V(0, -0.010, 0) for p in lv], [0.010, 0.0085, 0.0075, 0.009], 'alloy', seg=5 if H else 3, grp=g_, mir=False, uvs=1.0)
    m0 = hb + V(0, 0.02, 0); mc = V(s * 0.335, 1.310 if s > 0 else 1.285, -0.395); K.tube([m0, m0 + V(-s * 0.012, 0.05, -0.01), mc + V(0, -0.02, -0.012)], 0.0055, 'frame', seg=4 if H else 3, cap=False, grp=g_, mir=False)
    pf = [(-0.062, -0.030), (-0.045, -0.044), (0.048, -0.040), (0.066, -0.022), (0.062, 0.030), (0.045, 0.042), (-0.045, 0.040), (-0.062, 0.025)]; M = rot((-8, s * -10, 0)); K.prism([(x * s, y) for x, y in pf], -0.018, 0.004, 'black', ax='z', M=M, off=mc, grp=g_, mir=False, uvs=1.0); K.prism([(x * s * 0.9, y * 0.88) for x, y in pf], 0.003, 0.0050, 'mirror', ax='z', M=M, off=mc, grp=g_, mir=False, caps='b', uvs=1.2); mirror_view(K, mc + M @ V(0, 0, 0.0050), 0.108, 0.070, M @ V(0, 0, 1), M @ V(0, 1, 0), mir=False)
    if H: K.tube([hb + V(0, -0.012, -0.012), V(s * 0.20, 1.09, -0.46), V(s * 0.06, 1.02, -0.47), V(s * 0.05, 0.86, -0.45)], 0.0045, 'black', seg=3, cap=False, grp=g_, mir=False, uvs=0.6)   # 줄
K.box((0, 1.092, -0.402), (0.10, 0.035, 0.045), 'frame', b=0.008, grp=g_, mir=False)
# ───── 몸통: 뼈대 · 기름통 · 안장 · 엔진 · 배기관 · 뒷갈퀴 ─────
hd = V(0, 0.985, -0.372); hl_ = V(0, 0.80, -0.448)
K.tube([hd, hl_], 0.030, 'frame', seg=8 if H else 5, mir=False, cap=False)
K.tube([hl_ + V(0.012, 0.03, 0.02), (0.045, 0.60, -0.352), (0.085, 0.31, -0.235), (0.095, 0.235, -0.15), (0.10, 0.225, 0.13), (0.10, 0.30, 0.235), (0.092, 0.62, 0.245)] if H else [hl_, (0.085, 0.31, -0.235), (0.095, 0.23, -0.12), (0.10, 0.26, 0.21), (0.092, 0.62, 0.245)], 0.0155, 'frame', seg=6 if H else 3, cap=False, uvs=0.8)
K.tube([hd + V(0, -0.07, 0.01), (0, 0.80, 0.02), (0.0, 0.745, 0.24)], 0.021, 'frame', seg=6 if H else 4, cap=False, mir=False, uvs=0.7)
K.tube([(0.088, 0.735, 0.13), (0.090, 0.745, 0.42), (0.088, 0.80, 0.86)], 0.0135, 'frame', seg=6 if H else 3, uvs=0.8); K.tube([(0.10, 0.31, 0.235), (0.092, 0.76, 0.52)], 0.012, 'frame', seg=5 if H else 3, cap=False, uvs=0.7)
# 기름통: 둥근 단면을 이음
def tank(z, w, yb, yt, e=2.6, n=14 if H else 8):
    P = []
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n; c, s_ = math.cos(a), math.sin(a); x = w * math.copysign(abs(c) ** (2 / e), c); ym = yb + (yt - yb) * 0.42; y = ym + (s_ and math.copysign(abs(s_) ** (2 / e), s_)) * ((yt - ym) if s_ > 0 else (ym - yb)); P.append((x * (1 - 0.16 * max(0, (y - ym) / (yt - ym))), y, z))
    return P
tk = [(-0.335, 0.050, 0.855, 0.945), (-0.318, 0.085, 0.815, 0.985), (-0.27, 0.118, 0.785, 1.020), (-0.18, 0.142, 0.770, 1.045), (-0.07, 0.145, 0.765, 1.035), (0.03, 0.118, 0.775, 0.990), (0.095, 0.085, 0.79, 0.935), (0.125, 0.060, 0.80, 0.89)]
if not H: tk = [tk[0], tk[2], tk[4], tk[6]]
K.loft([tank(*t) for t in tk], 'paint', mir=False, smooth=75, uvs=1.25)
K.lathe([(0.036, 0.0), (0.036, 0.012), (0.030, 0.020), (0.0, 0.021)], (0, 1.038, -0.165), (0, 1, -0.05), 'chrome', seg=14 if H else 7, mir=False, uvs=1.2)
# 안장(가운데가 낮고 뒤가 살짝 들린 긴 의자): 운전 자리 윗면 .85 · 뒷자리 .92
st = [(-0.02, 0.055, 0.815, 0.868), (0.04, 0.085, 0.80, 0.862), (0.16, 0.118, 0.79, 0.856), (0.32, 0.135, 0.79, 0.880), (0.42, 0.130, 0.80, 0.918), (0.58, 0.128, 0.81, 0.925), (0.72, 0.115, 0.82, 0.930), (0.765, 0.085, 0.835, 0.915)]
if not H: st = [st[0], st[2], st[4], st[6]]
K.loft([tank(z, w, yb, yt, 3.4, 12 if H else 7) for z, w, yb, yt in st], 'leather', mir=False, smooth=70, uvs=1.1)
for sx in (1, -1): K.seam([(sx * 0.105, 0.90, z) for z in (0.10, 0.25, 0.36, 0.45, 0.6, 0.74)], (sx * 0.35, 1, 0), w=0.012, h=0.004, raised=True, mat='leather', mir=False)
for i in range(7): z = 0.44 + i * 0.045; K.seam([(-0.10, 0.93, z), (0.10, 0.93, z)], UP, w=0.012, h=0.0035, mat='leather', mir=False)
# 옆 덮개 + 공기통
K.prism([(0.06, 0.60), (0.045, 0.745), (0.30, 0.755), (0.36, 0.70), (0.30, 0.585)], 0.075, 0.128, 'paint', b=0.012, only='b', caps='b', uvs=1.1); K.seam([(0.13, 0.62, 0.10), (0.13, 0.725, 0.09), (0.13, 0.73, 0.28), (0.13, 0.69, 0.325), (0.13, 0.61, 0.275), (0.13, 0.62, 0.10)], OUT, w=0.007)
for p in ((0.62, 0.08), (0.735, 0.075), (0.735, 0.29)): K.bolt((0.13, p[0], p[1]), OUT, 0.007, dome=True)
K.box((0, 0.67, 0.17), (0.15, 0.16, 0.24), 'dark', mir=False, uvs=0.3)
# 엔진: 크랭크 통 · 옆 뚜껑 · 식힘 날개 실린더 · 머리
K.prism([(-0.205, 0.30), (-0.215, 0.40), (-0.16, 0.475), (0.10, 0.475), (0.215, 0.41), (0.225, 0.31), (0.16, 0.25), (-0.13, 0.245)], -0.105, 0.105, 'alloy', b=0.018, mir=False, uvs=0.95)
K.lathe([(0.105, 0.0), (0.105, 0.030), (0.088, 0.044), (0.0, 0.046)], (0.105, 0.355, -0.085), OUT, 'alloy', seg=16 if H else 8, mir=False, uvs=1.1); K.lathe([(0.085, 0.0), (0.085, 0.024), (0.070, 0.036), (0.0, 0.038)], (0.105, 0.355, 0.115), OUT, 'alloy', seg=14 if H else 7, mir=False, uvs=1.1)
K.lathe([(0.098, 0.0), (0.098, 0.034), (0.080, 0.050), (0.0, 0.052)], (-0.105, 0.36, -0.075), (-1, 0, 0), 'alloy', seg=16 if H else 8, mir=False, uvs=1.1); K.lathe([(0.060, 0.0), (0.060, 0.020), (0.0, 0.024)], (-0.105, 0.35, 0.115), (-1, 0, 0), 'fin', seg=12 if H else 7, mir=False)
for sx, cz, cy, rr, m in ((1, -0.085, 0.355, 0.096, 6), (1, 0.115, 0.355, 0.077, 5), (-1, -0.075, 0.36, 0.089, 6)):
    for i in range(m): a = 2 * math.pi * i / m + 0.3; K.bolt((sx * 0.15, cy + math.cos(a) * rr, cz + math.sin(a) * rr), (sx, 0, 0), 0.0065, mir=False)
    K.disc((sx * 0.155, cy, cz), (sx, 0, 0), [(rr * 0.42, 0.001), (rr * 0.40, 0.004), (rr * 0.30, 0.004), (rr * 0.28, 0.0015)], 'alloy', n=20, mir=False)
tl = rot((-13, 0, 0)); cc = V(0, 0.585, -0.095)
K.box(cc, (0.155, 0.235, 0.155), 'fin', r=tl, mir=False, uvs=1.0)
nf = 7 if H else 3
for i in range(nf): y = -0.090 + i * 0.18 / (nf - 1); K.box(cc + tl @ V(0, y, 0), (0.212, 0.0085 if H else 0.016, 0.205), 'fin', r=tl, mir=False, uvs=0.8)
K.box(cc + tl @ V(0, 0.135, 0), (0.165, 0.055, 0.165), 'alloy', r=tl, b=0.012, mir=False, uvs=0.9)
for sx in (1, -1):
    for dz in (-0.05, 0.05): K.bolt(cc + tl @ V(sx * 0.055, 0.17, dz), UP, 0.009, mir=False)
K.tube([cc + V(0.01, 0.10, 0.09), (0.02, 0.665, 0.03), (0.02, 0.675, 0.09)], 0.026, 'black', seg=7 if H else 4, mir=False, cap=False); K.box((0.02, 0.655, 0.035), (0.075, 0.085, 0.06), 'alloy', b=0.01, mir=False, uvs=0.8)   # 기화기
# 배기관(오른쪽): 앞으로 나와 아래로 → 뒤 위로 → 소리통 + 구멍 난 덮개
ex = [cc + tl @ V(0.045, 0.045, -0.095), (0.055, 0.60, -0.285), (0.075, 0.47, -0.315), (0.115, 0.31, -0.245), (0.152, 0.262, -0.10), (0.168, 0.275, 0.12), (0.176, 0.36, 0.28), (0.180, 0.43, 0.38)]
if not H: ex = [ex[i] for i in (0, 1, 3, 4, 6, 7)]
K.tube(ex, 0.0215, 'pipe', seg=8 if H else 4, mir=False, cap=False, uvs=0.9)
mp = [V(0.180, 0.425, 0.37), V(0.181, 0.445, 0.41), V(0.186, 0.565, 0.72), V(0.186, 0.580, 0.76)]; K.tube(mp, [0.024, 0.045, 0.045, 0.026], 'pipe', seg=10 if H else 6, mir=False, uvs=0.9)
md = nrm(mp[2] - mp[1]); K.tube([mp[3], mp[3] + md * 0.035], 0.016, 'dark', seg=6 if H else 4, mir=False)
if H:
    sh = [mp[1] + md * 0.03, mp[2] - md * 0.03]; un = nrm(np.cross(md, V(1, 0, 0))); un = un if un[1] > 0 else -un
    K.loft([[p + V(math.cos(a) * 0.053, 0, 0) + un * math.sin(a) * 0.053 for a in [math.radians(v) for v in (-62, -30, 0, 30, 62)]] for p in sh], 'frame', closed=False, cap=False, mir=False, smooth=70, uvs=1.0)
    for i in range(6):
        for a in (-26, 26): a_ = math.radians(a); p = sh[0] + (sh[1] - sh[0]) * (0.12 + i * 0.152); K.plate(p + V(math.cos(a_) * 0.053, 0, 0) + un * math.sin(a_) * 0.053, V(math.cos(a_), 0, 0) + un * math.sin(a_), 0.012, 0.034, 0.0008, 'dark', upd=md, mir=False, reach=0.03)
# 뒷갈퀴 + 충격 흡수대(용수철) + 사슬
K.tube([(0.085, 0.345, 0.225), (0.092, 0.330, 0.45), (0.092, ry, rz + 0.05)], 0.021, 'frame', seg=4, a0=math.pi / 4, sh=(0.75, 1.15), uvs=0.8); K.tube([(-0.115, ry, rz), (0.115, ry, rz)], 0.012, 'steel', seg=6 if H else 4, mir=False)
s0, s1 = V(0.128, 0.375, 0.60), V(0.118, 0.745, 0.49); sd = nrm(s1 - s0)
K.tube([s0, s1], 0.013, 'chrome', seg=5 if H else 3, cap=False); K.tube([s0 + sd * 0.05, s1 - sd * 0.05], 0.030, 'paint', seg=8 if H else 5, nohi=True, uvs=1.0); K.tube([s0 + sd * 0.05, s1 - sd * 0.05], 0.021, 'dark', seg=12, hide=True)
hx = []
for i in range(9 * 10 + 1): a = 2 * math.pi * i / 10; u_ = nrm(np.cross(sd, V(1, 0, 0))); w_ = np.cross(sd, u_); hx.append(s0 + sd * (0.055 + 0.262 * i / 90) + (u_ * math.cos(a) + w_ * math.sin(a)) * 0.0255)
K.tube(hx, 0.0055, 'paint', seg=5, hide=True)
for a, b in ((0.405, 0.355), (0.268, 0.236)): K.tube([(-0.066, a, 0.10), (-0.066, b, rz)], 0.0085, 'steel', seg=4, a0=math.pi / 4, sh=(0.8, 1.1), mir=False, cap=False, uvs=0.9, nohi=True)
for a, b in ((0.405, 0.355), (0.268, 0.236)):
    for i in range(36): t = i / 36; K.box((-0.066, a + (b - a) * t, 0.10 + (rz - 0.10) * t), (0.014, 0.013, 0.012), 'steel', b=0.003, mir=False, hide=True)
K.prism([(0.16, 0.43), (0.60, 0.385), (0.64, 0.365), (0.60, 0.365), (0.16, 0.405)], -0.080, -0.055, 'frame', mir=False)
# 뒤 흙받이 · 짐받이 · 뒤등 · 번호판 자리(빈 판)
K.loft(guard(rz, ry, 0.445, 122, 14, 7 if H else 4, 0.090), 'paint', closed=True, cap=True, smooth=65)
if H:
    K.tube([(0.088, 0.80, 0.80), (0.105, 0.955, 0.74), (0.105, 0.965, 1.00), (0.07, 0.968, 1.035), (0.0, 0.968, 1.037)], 0.0095, 'frame', seg=5, cap=False); K.tube([(0.105, 0.957, 0.76), (0.0, 0.957, 0.76)], 0.0085, 'frame', seg=4, cap=False)
    for x in (0.0, 0.055): K.tube([(x, 0.965, 0.76), (x, 0.972, 1.034)], 0.0065, 'frame', seg=4, cap=False, mir=x > 0)
    K.tube([(0.105, 0.96, 0.97), (0.088, 0.80, 0.85)], 0.008, 'frame', seg=4, cap=False)
else:
    K.box((0, 0.965, 0.895), (0.21, 0.014, 0.28), 'frame', mir=False); K.tube([(0.088, 0.80, 0.80), (0.10, 0.955, 0.86)], 0.010, 'frame', seg=3, cap=False)
rl = V(0, 0.835, 0.985); K.box(rl + V(0, 0, 0.0), (0.105, 0.065, 0.045), 'black', b=0.01, mir=False); K.box(rl + V(0, 0, 0.032), (0.092, 0.052, 0.026), 'red', b=0.008, mir=False, uvs=1.5); K.lathe([(0.0, -0.022), (0.024, -0.016), (0.027, 0.006), (0.0, 0.016)], (0.125, 0.80, 0.93), BK, 'amber', seg=8 if H else 5, uvs=1.2); K.tube([(0, 0.80, 0.92), (0.12, 0.80, 0.92)], 0.007, 'frame', seg=4 if H else 3, cap=False)
K.box((0, 0.715, 1.010), (0.16, 0.105, 0.006), 'steel', r=(-14, 0, 0), mir=False)
# 짐가방(천 + 가죽 띠) 양쪽
bc = V(0.222, 0.655, 0.745); K.box(bc, (0.135, 0.275, 0.305), 'canvas', b=0.034, seg=2, r=(0, 0, 4), uvs=1.0, smooth=70)
K.prism([(0.592, 0.70), (0.590, 0.800), (0.62, 0.812), (0.87, 0.812), (0.900, 0.800), (0.898, 0.70)], 0.150, 0.302, 'canvas', b=0.016, only='b', uvs=1.0, smooth=60)
for z in (0.665, 0.825): K.box((0.300, 0.665, z), (0.012, 0.20, 0.030), 'strap', b=0.002, r=(0, 0, 3), hide=not H); K.plate((0.312, 0.655, z), OUT, 0.040, 0.034, 0.005, 'steel'); K.plate((0.316, 0.655, z), OUT, 0.026, 0.020, 0.002, 'strap')
for z0, z1, y in ((0.605, 0.885, 0.712), (0.605, 0.885, 0.700)): K.seam([(0.31, y, z0), (0.31, y, z1)], OUT, w=0.004 if y > 0.705 else 0.006, h=0.002, raised=y > 0.705, mat='stitch' if y > 0.705 else 'seam')
if H: K.tube([(0.10, 0.82, 0.70), (0.16, 0.822, 0.70)], 0.012, 'strap', seg=4, cap=False)
# 발판 · 받침다리 · 페달
K.box((0.225, 0.305, 0.155), (0.115, 0.022, 0.05), 'black', b=0.005); K.tube([(0.10, 0.30, 0.155), (0.18, 0.303, 0.155)], 0.010, 'steel', seg=5 if H else 3, cap=False)
K.box((0.175, 0.43, 0.42), (0.085, 0.020, 0.038), 'black') if H else None
K.tube([(-0.125, 0.25, 0.14), (-0.150, 0.215, 0.20), (-0.195, 0.155, 0.40)], 0.0095, 'frame', seg=5 if H else 3, mir=False); K.box((-0.198, 0.150, 0.415), (0.05, 0.010, 0.04), 'frame', mir=False)   # 받침다리(접힌 자세)
if H: K.tube([(0.135, 0.285, 0.13), (0.150, 0.262, -0.02), (0.172, 0.268, -0.05)], 0.0075, 'steel', seg=4, mir=False); K.tube([(-0.150, 0.315, 0.12), (-0.158, 0.30, -0.02), (-0.195, 0.30, -0.035)], 0.0075, 'steel', seg=4, mir=False)
# 기름통 무늬: 옆 우묵한 띠 · 이음새 · 볼트
for sx in (1, -1): K.seam([(sx * 0.16, 0.815, -0.29), (sx * 0.17, 0.795, -0.12), (sx * 0.16, 0.805, 0.05)], (sx, 0, 0), w=0.007, mir=False); K.seam([(sx * 0.15, 0.90, -0.27), (sx * 0.16, 0.915, -0.12), (sx * 0.14, 0.89, 0.03)], (sx, 0, 0), w=0.020, h=0.004, mat='paint', mir=False); K.disc((sx * 0.16, 0.86, 0.015), (sx, 0, 0), [(0.036, 0.0005), (0.033, 0.005), (0.0, 0.006)], 'black', n=16, mir=False)
K.seam([(0, 1.06, -0.30), (0, 1.06, -0.21)], UP, w=0.006, mir=False); K.seam([(0, 1.06, -0.12), (0, 1.0, 0.08)], UP, w=0.006, mir=False)
for i in range(6): a = 2 * math.pi * i / 6; K.bolt((math.sin(a) * 0.046, 1.05, -0.165 + math.cos(a) * 0.046), UP, 0.0035, mir=False, washer=False)
print('parts', len(K.parts)); K.tris(len(sys.argv) > 4)
if len(sys.argv) > 4: sys.exit()
NP = V(12, 0, 0); K.add([NP + V(*p) for p in ((-0.0024, -0.008, 0.004), (0.0024, -0.008, 0.004), (0.001, 0.032, 0.004), (-0.001, 0.032, 0.004))], [(0, 1, 2, 3)], 'red', grp='needle', mir=False, uvs=1.5, to=(0, 0, 1))
K.bake(size, f'{out}/moto{q}.npz', samples=int(os.environ.get('SPP', 10)))
G = K.groups(); G['wheelF'] = xform(G['wheelF'], t=-FW); G['wheelR'] = xform(G['wheelR'], t=-RW)
G['needle'] = xform(G['needle'], t=-NP); print('dial', MC, MD)
write_glb(f'{out}/moto{q}.glb', G)

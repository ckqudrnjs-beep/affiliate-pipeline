# build.py 가 구운 자리·그늘 위에 색·잔 결을 칠해 props_c(색) · props_n(법선) 으로 저장. 사진 무늬는 저장소에 이미 있는 Poly Haven CC0(tex/town·tex/gnd)와 우리 나뭇결만 밝기로 씀.
#   /tmp/bpyenv/bin/python tools/isle_props/paint.py <작업 폴더> <저장 폴더>
import numpy as np, sys, os
from PIL import Image
W, OUT = sys.argv[1], sys.argv[2]; TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../playground/static/duel-app/tex/')
d = np.load(W + '/bake.npz'); TX = d['pos'].shape[0]; ok = d['a1'][..., 2] > .5; ix = np.nonzero(ok)
P = d['pos'][ix]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); su, sv, mid = [d['a1'][ix][:, i] for i in range(3)]; mid = np.round(mid).astype(int); var, pid, prop = [d['a2'][ix][:, i] for i in range(3)]; prop = np.round(prop).astype(int); pid = np.round(pid).astype(int)
on = d['onor'][ix] * 2 - 1; up = on[:, 2]; ao = d['ao'][ix][:, 0]; tn = d['nor'][ix] * 2 - 1; edge = np.clip(np.hypot(tn[:, 0], tn[:, 1]) * 1.6, 0, 1)
NAMES = ['boat', 'boat2', 'dinghy', 'creel', 'salt', 'sack', 'net', 'buoy', 'fish', 'planks', 'drum', 'lamp', 'panel', 'well']; is_ = lambda n: prop == NAMES.index(n) + 1
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
def smo(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = np.asarray(t)[:, None] if np.ndim(t) == 1 else t; return a * (1 - t) + b * t
_c = {}
def photo(n, u, v):   # 되풀이 무늬(선형 빛, 평균으로 나눈 밝기, 색)
    if n not in _c: a = np.asarray(Image.open(TEX + n).convert('RGB'), np.float32) / 255; _c[n] = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    a = _c[n]; h, w = a.shape[:2]; x = (u % 1) * w; y = (v % 1) * h; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]; g = lambda i, j: a[(y0 + j) % h, (x0 + i) % w]
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy
def lum(n, u, v): c = photo(n, u, v) @ np.array([.3, .59, .11], np.float32); return c / (_c[n] @ np.array([.3, .59, .11], np.float32)).mean()
def vn(p, s):   # 3차원 값 잡음 0~1
    q = p + s * 17.31; i = np.floor(q).astype(np.int64); f = (q - i).astype(np.float32); f = f * f * (3 - 2 * f)
    def h(a, b, c): n = (a * 374761393 + b * 668265263 + c * 2147483647 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff).astype(np.float32) / 65535
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def fbm(p, s, o=4): r, k = 0, .5; return sum(vn(p * 2 ** j, s + j) * .5 ** (j + 1) for j in range(o)) / (1 - .5 ** o)
C = np.zeros((len(P), 3), np.float32); H = np.zeros(len(P), np.float32); RG = np.full(len(P), .86, np.float32)   # H = 높이(m)
Pp = P + (prop[:, None] * 3.7)
n1 = fbm(Pp * 3.0, 1); n2 = fbm(Pp * 11, 5); n3 = fbm(Pp * 38, 9, 3)
low = 1 - smo(.0, .28, P[:, 1])   # 땅에 가까운 곳: 흙때
hsh = (np.sin(pid * 12.9898) * 43758.5453) % 1
# 나무: 결 방향 su
def wood(m, tint, tint2, grey):
    u, v = su[m] / .85 + hsh[m] * 7, sv[m] / .42 + hsh[m] * 3; g = lum('gun_wood_512.jpg', u, v); g2 = lum('town/planks_d_1k.jpg', (sv[m] * .5 % .085) + .01 + np.floor(hsh[m] * 9) * .1, su[m] / 1.6 + hsh[m])
    g = np.clip(g, .25, 2.2) ** .75 * np.clip(g2, .3, 1.9) ** .55; b = mix(tint, tint2, hsh[m]); b = mix(b, lin('#8d8a80'), np.clip(grey * (.35 + 1.1 * n1[m] - .2), 0, .85)); return b * g[:, None] * (.8 + .4 * n2[m])[:, None], (np.clip(g, .3, 1.7) - 1) * .0016
wm = np.isin(mid, (1, 2, 15)); cw, hw = wood(wm, lin('#8a6d4c'), lin('#6d5138'), .75); C[wm] = cw; H[wm] = hw
m = mid == 15; r_ = np.hypot(su[m] % .3 - .15, sv[m] % .3 - .12); ring = .5 + .5 * np.sin(r_ * 420 + n2[m] * 9); C[m] = mix(lin('#6f5840'), lin('#40301f'), ring * .5 + .4 * n3[m]) ; H[m] = ring * .0005
for nm, dark in (('lamp', .75), ('fish', .85)): C[wm & is_(nm)] *= dark
# 칠한 배
m = mid == 2; g = lum('town/paintwood_d_1k.jpg', su[m] / 1.7 + hsh[m], sv[m] / .9 + hsh[m] * 2); y = P[m, 1]; x = P[m, 0]; b1 = is_('boat')[m]; wv = (n1[m] - .5) * .03
teal, red, wht = lin('#3f7480'), lin('#7c3a2b'), lin('#c9c3b0')
c1 = np.where((y > .60 + wv * .3)[:, None], red, np.where((y > .545 + wv * .3)[:, None], wht, teal)); yy_ = y - .56 * is_('dinghy')[m]; wl = .16 + .04 * np.abs(x) ** 1.2; c2 = np.where((yy_ > wl + .16)[:, None], wht * .92, np.where((yy_ > wl)[:, None], np.where(is_('dinghy')[m][:, None], lin('#4c6b58'), teal), red))
pc = np.where(b1[:, None], c1, c2) * (np.clip(g, .55, 1.5) * (.78 + .44 * n2[m]))[:, None]; pc = mix(pc, lin('#9b9c93'), .22 * n1[m])
np_ = np.stack([Pp[m, 0] * 7, Pp[m, 1] * 34, Pp[m, 2] * 34], 1); an = .6 * vn(np_, 81) + .4 * vn(np_ * 2.6, 82); chip = smo(.60, .64, an * .62 + n1[m] * .30 + n3[m] * .16 + edge[m] * .22 + .04 * low[m] * b1); stk = smo(.55, .8, vn(np.stack([x * 34, y * 1.2, P[m, 2] * 34], 1), 31)); rustl = smo(.62, .75, n1[m]) * .35 * stk
c = mix(pc, C[m] * .9, chip); c = mix(c, lin('#6a4c34'), rustl); C[m] = c * (1 - .28 * stk * (y < .5))[:, None]; H[m] = H[m] * (.4 + chip) - chip * .0008; RG[m] = .62 + .3 * chip
# 마대
m = mid == 3; w1 = np.sin(su[m] * 6.2832 / .017) * np.sin(sv[m] * 6.2832 / .017); wr = fbm(np.stack([su[m] * 5 + hsh[m] * 9, sv[m] * 16, hsh[m] * 20], 1), 21); b = np.where((var[m] < .3)[:, None], lin('#a58e66'), np.where((var[m] < .5)[:, None], lin('#b3a88f'), np.where((var[m] < .7)[:, None], lin('#97825c'), lin('#aca28c'))))
st = (np.abs(((sv[m] + .08) % .8) - .4) < .035) & (var[m] > .3) & (var[m] < .7); b = np.where(st[:, None], mix(b, lin('#4f6f78'), .55), b); L_ = np.abs(su[m] - .43); sew = (L_ > .372) & (L_ < .384); b = np.where(sew[:, None] & (np.sin(sv[m] * 260) > -.2)[:, None], lin('#d8d0ba'), b)
C[m] = b * (.80 + .16 * w1 + .5 * (wr - .5) + .35 * (n2[m] - .5))[:, None]; C[m] = mix(C[m], lin('#5b4b36'), np.clip(low[m] * 1.0 * (.3 + n1[m]) + .5 * smo(.55, .75, n1[m]), 0, .75)); H[m] = w1 * .0007 + (wr - .5) * .017 - sew * .003
# 그물: 비스듬한 코 두 겹(주름을 따라 일그러짐)
m = mid == 4; wx = (n1[m] - .5) * .25 + (n2[m] - .5) * .06; wy = (fbm(Pp[m] * 3, 41) - .5) * .25
def mesh(a, b, s, w): p, q = (a + b) / s, (a - b) / s; k = np.minimum(np.abs((p % 1) - .5), np.abs((q % 1) - .5)); return 1 - smo(w * .5, w, k)
cr = is_('creel')[m]; a1, b1_ = np.where(cr, su[m] + .03 * wx, su[m] * .72 + wx), np.where(cr, sv[m] * .26 + .03 * wy, sv[m] * (.25 + .75 * np.hypot(P[m, 0], P[m, 2]) / .7) + wy); L1, L2 = np.where(cr, mesh(a1, b1_, .078, .20), mesh(a1, b1_, .066, .17)), mesh(a1 * 1.0 + .5 + wy * ~cr, b1_ * .93 - wx * ~cr, .058, .15); fold = fbm(np.stack([sv[m] * 3.0, su[m] * 1.5, 0 * wx], 1), 51)
c = mix(lin('#15201d') * (.6 + fold[:, None]), lin('#2f5a4f'), L2 * .75); c = mix(c, mix(lin('#4d7f6f'), lin('#7b8a72'), smo(.45, .7, n1[m])), L1); C[m] = mix(c, lin('#6b5b42'), .30 * low[m] * n2[m]) * (.40 + .72 * fold)[:, None]; cc = np.where((var[m] < .3)[:, None], lin('#4d6b78'), np.where((var[m] < .7)[:, None], lin('#8a6850'), lin('#566f55'))); C[m] = np.where(cr[:, None], mix(lin('#1f211e') * (.7 + .7 * n1[m])[:, None], cc * (.75 + .6 * n2[m])[:, None], np.maximum(L1, L2 * .25)), C[m]); H[m] = L1 * .004 + L2 * .002 + fold * .03 * ~cr
# 밧줄
m = mid == 5; tw = np.sin(6.2832 * (su[m] / .045 + sv[m] / .05)); C[m] = mix(lin('#a8946d'), lin('#7d7256'), n1[m] * 1.1) * (.72 + .30 * tw + .25 * n3[m])[:, None]; H[m] = tw * .003
# 쇠: 검은 칠 위 녹
m = mid == 6; ru = smo(.42, .62, n2[m] * .6 + n1[m] * .4 + .1 * edge[m]); C[m] = mix(lin('#4a4d4d') * (.8 + .4 * n3[m])[:, None], mix(lin('#7d4a2a'), lin('#4c2c1c'), n3[m]), ru); H[m] = (n3[m] - .5) * ru * .003; RG[m] = .62 + .3 * ru
# 뜸·부표: 볕에 바랜 플라스틱
m = mid == 7; bu = is_('buoy')[m]; y = P[m, 1]; b = np.where(bu[:, None], lin('#a33f25'), np.where((var[m] < .4)[:, None], lin('#b5642f'), np.where((var[m] < .7)[:, None], lin('#c4bda8'), lin('#5b7f80'))))
b = np.where((bu & (y > .40) & (y < .475))[:, None], lin('#cbc5b2'), b); c = mix(b, lin('#b98a70'), .38 * smo(-.1, 1, up[m]) * (.4 + n1[m]) * bu); sc = smo(.62, .7, vn(np.stack([Pp[m, 0] * 9, Pp[m, 1] * 70, Pp[m, 2] * 9], 1), 61)) * n2[m]; c = mix(c, lin('#ddd3c2'), sc * .5)
al = smo(.36, .10, y + (n2[m] - .5) * .22) * bu; c = mix(c, mix(lin('#3f4630'), lin('#7a7862'), smo(.55, .62, n3[m])), al * .88); C[m] = c * (.78 + .42 * n2[m])[:, None]; H[m] = -sc * .001 + al * (n3[m] - .4) * .01 + (n3[m] - .5) * .0012; RG[m] = .55 + .35 * al
# 전선 드럼 심: 감긴 전선 골
m = mid == 8; dr = is_('drum')[m] & (np.hypot(P[m, 0], P[m, 2]) < .432) & (np.abs(up[m]) < .35); yy = P[m, 1] + np.arctan2(P[m, 2], P[m, 0]) / 6.2832 * .036; co = np.where(dr, np.abs(np.sin(yy * np.pi / .036)), .75); C[m] = lin('#34373a') * (.28 + .85 * co ** .7 + .5 * (n2[m] - .5))[:, None]; C[m] = mix(C[m], lin('#7b6d56'), .30 * n1[m] * (.3 + .7 * co)); H[m] = np.where(dr, np.sqrt(np.clip(co, 0, 1)) * .012, 0); RG[m] = .7
# 돌
m = mid == 9; t = photo('gnd_rock_c_512.jpg', su[m] * .55 + hsh[m] * 5, sv[m] * .55 + hsh[m] * 3); l = (t @ np.array([.3, .59, .11], np.float32)); l = l / l.mean(); b = mix(lin('#8b867a'), lin('#6e675a'), hsh[m]); b = np.where((hsh[m] > .8)[:, None], lin('#97897a'), b)
moss = smo(.50, .66, n1[m] * .6 + n2[m] * .4 + .12 * low[m] - .05 + .05 * np.clip(up[m], 0, 1)); C[m] = mix(b * (np.clip(l, .4, 1.7) * (.8 + .4 * n2[m]))[:, None], lin('#4c5533') * (.6 + .8 * n3[m])[:, None], moss * .75); H[m] = (np.clip(l, .4, 1.7) - 1) * .007 + (n2[m] - .5) * .02
# 태양광 판
m = mid == 10; cx, cz = (su[m] + 1.03) / 2.06 * 12, (sv[m] + .63) / 1.26 * 7; fx, fz = np.abs((cx % 1) - .5), np.abs((cz % 1) - .5); gap = np.maximum(smo(.462, .478, fx), smo(.462, .478, fz)); cor = smo(.86, .90, fx + fz); bus = smo(.022, .010, np.abs(np.abs((cx % 1) - .5) - .22)); fin = .5 + .5 * np.sin(cz * 6.2832 * 9)
ci = (np.sin(np.floor(cx) * 7.1 + np.floor(cz) * 13.7) * 4375.5) % 1; c = mix(lin('#131f38'), lin('#1f2f52'), ci * .7 + .3 * n2[m]); c = c * (.9 + .15 * fin)[:, None]; c = mix(c, lin('#8f979b'), np.maximum(np.maximum(gap, cor) * .8, bus * .65)); dust = np.clip(.10 + .35 * n1[m] + .4 * smo(.35, .63, sv[m]) * n2[m] + smo(.66, .74, n2[m]) * .4, 0, .62); C[m] = mix(c, lin('#a19a88'), dust * .42); RG[m] = .28 + .5 * dust
m = mid == 11; C[m] = lin('#8b9091') * (.75 + .5 * n2[m])[:, None]; C[m] = mix(C[m], lin('#6a5a45'), .5 * low[m] * n1[m] + .25 * smo(.55, .7, n2[m])); RG[m] = .6
# 생선: 등은 어둡고 배는 은빛, 말라서 누런 기
m = mid == 12; t, a = su[m], sv[m]; bel = .5 + .5 * np.cos(a * 6.2832); c = mix(lin('#59605c'), lin('#b4ab93'), smo(.25, .75, bel)); c = mix(c, lin('#a5814f'), .30 + .3 * n2[m]); sc_ = np.sin(t * 150 + np.round(a * 14) * 3.14) * smo(.25, .3, t) * smo(.88, .8, t); eye = smo(.028, .018, np.hypot((t - .115), (np.abs((a * 2 % 1) - .5) - .0) * .35)); gill = smo(.012, .004, np.abs(t - .215 - .02 * np.cos(a * 12.6)))
c = c * (.85 + .10 * sc_ + .4 * (n3[m] - .5))[:, None]; c = mix(c, lin('#16130f'), np.maximum(eye * .95, gill * .6)); C[m] = mix(c, lin('#6d5236'), smo(.86, .98, t) * .6); H[m] = sc_ * .0008; RG[m] = .5
# 법랑 갓(바랜 짙은 초록, 테두리 벗겨짐) · 판 뒷면은 흰빛
m = mid == 13; pn = is_('panel')[m]; ch = smo(.55, .62, n2[m] * .7 + n3[m] * .2 + .28 * smo(2.83, 2.80, P[m, 1]) * ~pn); C[m] = np.where(pn[:, None], lin('#a9aaa5') * (.8 + .3 * n1[m])[:, None], mix(lin('#3c5a4f') * (.75 + .5 * n2[m])[:, None], lin('#4a2f20'), ch)); H[m] = -ch * .001; RG[m] = .45 + .4 * ch
m = mid == 14; C[m] = np.where((var[m] > .5)[:, None], lin('#fff1c8'), lin('#cfc7b2') * (.75 + .4 * n2[m])[:, None]); RG[m] = .5
m = mid == 17; C[m] = np.where((is_('well')[m] & (var[m] > .5))[:, None], lin('#16282c'), lin('#1b1b1a')); RG[m] = np.where(is_('well')[m], .25, .7)
# 기와: 줄마다 겹침, 이끼·얼룩
m = mid == 18; rw = (sv[m] / .19) % 1; ln_ = smo(.10, .0, rw); t = lum('town/concrete_d_1k.jpg', su[m] * .7, sv[m] * .7); li = smo(.56, .68, n2[m] * .5 + n1[m] * .5); C[m] = mix(lin('#54565a'), lin('#6b6a66'), n1[m]) * (np.clip(t, .5, 1.5) * (.75 + .5 * n3[m]) * (1 - .6 * ln_))[:, None]; C[m] = mix(C[m], lin('#7f8268'), li * .5); H[m] = rw * .010 + (n3[m] - .5) * .003
m = mid == 19; C[m] = lin('#c08a2e') * (.75 + .5 * n2[m])[:, None]; RG[m] = .5
# 소금: 굵은 알갱이, 물 먹은 밑동은 잿빛
m = mid == 20; y = P[m, 1]; n4 = vn(Pp[m] * 95, 71); C[m] = mix(lin('#d3d3cc'), lin('#a9aca8'), np.clip(.9 * smo(.42, .62, n1[m]) + .8 * smo(.30, .02, y + (n2[m] - .5) * .2), 0, 1)) * (.80 + .16 * n4 + .22 * (n3[m] - .5) + .2 * (n2[m] - .5) + .04)[:, None]; C[m] = mix(C[m], lin('#8d8270'), .55 * smo(.16, .0, y + (n2[m] - .5) * .14)); sl = vn(np.stack([np.arctan2(P[m, 2], P[m, 0]) * 7, y * 1.3, 0 * y], 1), 91); C[m] *= (.80 + .32 * sl)[:, None]; H[m] = (n3[m] - .5) * .03 + (n4 - .5) * .008 + (n2[m] - .5) * .07 + sl * .05; RG[m] = .8
# 널 사이 틈(드럼 판): 결은 x 방향
m = (mid == 1) & is_('drum') & (np.abs(up) > .8) & (np.hypot(P[:, 0], P[:, 2]) < .70) & (P[:, 1] < 1.103) ; zz = P[m, 2] / .172 + .5; gp = smo(.44, .485, np.abs((zz % 1) - .5)); k = np.floor(zz); C[m] = C[m] * (1.0 + .5 * ((np.sin(k * 5.3 + 1) * 43.7) % 1))[:, None]; C[m] *= (1 - .85 * gp)[:, None]; H[m] -= gp * .006
# 모든 소품: 모서리 닳음(나무·돌·쇠), 흙때, 그늘
wd = np.isin(mid, (1, 15, 9)); C[wd] = mix(C[wd], C[wd] * 1.55 + .01, edge[wd] * .65 * n2[wd]); nob = ~np.isin(mid, (14, 4, 20)) ; hang = np.isin(prop, [NAMES.index('boat2') + 1, NAMES.index('creel') + 1]); g = low * nob * ~hang * smo(.25, .75, n2 + .25 * low); C = mix(C, lin('#54452f'), np.clip(g * .55, 0, .6))
glow = (mid == 14) & (var > .5); a_ = np.where(glow, 1, .16 + .84 * np.clip(ao * 1.05, 0, 1) ** 1.15); C *= a_[:, None]; C = np.clip(C, .004, .82)
# ── 높이 → 법선(무늬 자리 기울기) + 둥근 모서리(bevel 굽기)
def img(a): o = np.zeros((TX, TX) + a.shape[1:], np.float32); o[ix] = a; return o
Hi, Pi, Id = img(H), img(P + prop[:, None] * 50), img(pid.astype(np.float32) + prop * 1000)
def grad(ax):
    f, b = np.roll(Hi, -1, ax), np.roll(Hi, 1, ax); pf, pb = np.roll(Pi, -1, ax), np.roll(Pi, 1, ax); same = (np.roll(Id, -1, ax) == Id) & (np.roll(Id, 1, ax) == Id) & ok; dl = np.linalg.norm(pf - pb, axis=2); return np.where(same & (dl > 1e-5) & (dl < .05), (f - b) / np.maximum(dl, 1e-5), 0)
gx, gy = grad(1), grad(0); T = np.zeros((TX, TX, 3), np.float32); T[..., 2] = 1; T[ix] = tn; T[..., 0] -= np.clip(gx, -1.4, 1.4) * .9; T[..., 1] -= np.clip(gy, -1.4, 1.4) * .9; T[..., 2] = np.maximum(T[..., 2], .25); T /= np.linalg.norm(T, axis=2, keepdims=True)
Ci, Ri = img(C), img(RG); 
# 빈 자리 번지게(밉맵에서 검은 테 방지)
fill = ok.copy()
for _ in range(10):
    n = np.zeros((TX, TX), np.float32); s = np.zeros_like(Ci); r = np.zeros_like(Ri); t = np.zeros_like(T)
    for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): f = np.roll(fill, sh, ax); n += f; s += np.roll(Ci, sh, ax) * f[..., None]; r += np.roll(Ri, sh, ax) * f; t += np.roll(T, sh, ax) * f[..., None]
    g = (~fill) & (n > 0); Ci[g] = s[g] / n[g][:, None]; Ri[g] = r[g] / n[g]; T[g] = t[g] / n[g][:, None]; fill |= g
Ci[~fill] = Ci[ok].mean(0); Ri[~fill] = .85; T[~fill] = (0, 0, 1)
def rs(a, n): k = TX // n; return a.reshape(n, k, n, k, -1).mean((1, 3))
def srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1])   # glTF 처럼 위가 0
os.makedirs(OUT, exist_ok=True)
def save(a, f, kb):   # 정한 크기(KB) 안에서 가장 좋은 품질
    for q in range(86, 30, -4):
        a.save(f, quality=q, method=6)
        if os.path.getsize(f) <= kb * 1024: break
for n, kb in ((min(2048, TX), 278), (min(1024, TX // 2), 94)): save(im(srgb(rs(Ci, n))), f'{OUT}/props_c_{n}.webp', kb)
n = min(1024, TX); t = rs(T, n); t /= np.linalg.norm(t, axis=2, keepdims=True); o = np.concatenate([t[..., :1] * .5 + .5, rs(Ri, n), t[..., 1:2] * .5 + .5], 2); save(im(o), f'{OUT}/props_n_{n}.webp', 80)
im(np.concatenate([t * .5 + .5], 2)).save(W + '/prev_n.png'); im(srgb(Ci)).save(W + '/prev_c.png')
for f in sorted(os.listdir(OUT)):
    if f.startswith('props'): print(f, os.path.getsize(OUT + '/' + f))

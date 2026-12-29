"""「빙글 탑」 글자 칸 그림 만들기: 나무 팻말·천 이름표·종이테이프·나무 단추·꿀 홈·펠트 조각.
우리가 이미 쓰는 CC0 재질(playground/static/binggeul-app/tex)과 계산으로 그린 결만 씀. 실행: python3 tools/binggeul_ui.py → ui/*.webp
아홉 조각(border-image)으로 늘려 쓰므로 모서리 44px(화면 22px) 안에만 못·바느질 모서리가 있다."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'playground/static/binggeul-app')
OUT = os.path.join(ROOT, 'ui')
R = np.random.default_rng(7)
SS = 2


def tex(name, box, size, turn=False):
    if turn:   # 결을 가로로 눕힘
        return tex(name, box, size[::-1]).transpose(1, 0, 2)
    return np.asarray(Image.open(os.path.join(ROOT, 'tex', name)).convert('RGB').crop(box).resize(size, Image.LANCZOS), float) / 255


def blur(a, r):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), float) / 255


def wob(n, step, amp):
    """부드럽게 흔들리는 가장자리"""
    k = R.normal(0, amp, n // step + 3)
    return np.interp(np.arange(n) / step, np.arange(len(k)), k)


def rect_mask(w, h, m, amp, cut):
    """손으로 자른 네모: 네 변이 조금씩 흔들리고 모서리는 비스듬히 깎임(둥근 모서리 아님)"""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    t, b, l, r = m + wob(w, 34, amp), h - m - 4 + wob(w, 34, amp), m + wob(h, 20, amp), w - m + wob(h, 20, amp)
    d = np.minimum.reduce([y - t[None], b[None] - y, x - l[:, None], r[:, None] - x])
    for sx, sy, c in ((x - m, y - m, cut), (w - m - x, y - m, cut * .7), (x - m, h - m - 4 - y, cut * .8), (w - m - x, h - m - 4 - y, cut * 1.1)):
        d = np.minimum(d, (sx + sy * 1.25 - c) / 1.6)
    return np.clip(d + .5, 0, 1)


def save(name, rgb, a, shadow=.5, sr=5, sy=4, q=82):
    h, w = a.shape
    sh = np.roll(blur(a, sr), sy, 0) * shadow
    al = a + sh * (1 - a)
    c = np.where(al[..., None] > 0, (rgb * a[..., None] + np.array([.09, .05, .02]) * (sh * (1 - a))[..., None]) / np.maximum(al, 1e-4)[..., None], 0)
    im = Image.fromarray(np.uint8(np.clip(np.dstack([c, al]), 0, 1) * 255 + .5), 'RGBA')
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=90)
    return im


def bevel(a, k=.35, r=2.2):
    b = blur(a, r)
    gy, gx = np.gradient(b)
    return np.clip(1 + k * 9 * (gy * 1.0 + gx * .35), .35, 1.6)


def nail(rgb, cx, cy, r=6.5):
    h, w, _ = rgb.shape
    y, x = np.mgrid[0:h, 0:w]
    d = np.hypot(x - cx, y - cy)
    rgb *= (1 - .45 * np.clip(1 - np.abs(d - r - 1) / 2.5, 0, 1))[..., None]
    m = np.clip(r - d + .5, 0, 1)[..., None]
    lit = .62 - .035 * (x - cx) - .055 * (y - cy)
    return rgb * (1 - m) + m * (lit[..., None] * np.array([.86, .72, .5]))


def plank(name, grain, tint, gamma=1.0, paint=None, w=420, h=132, nails=True, q=82):
    g = grain ** gamma
    rgb = g * np.array(tint)
    a = rect_mask(w, h, 8, 1.1, 11)
    if paint is not None:   # 칠한 나무: 결이 비치고 가장자리는 칠이 닳음
        lum = g.mean(2, keepdims=True)
        lum = lum / lum.mean()
        p = np.array(paint) * (0.80 + .20 * np.clip(lum, .3, 1.5))
        worn = np.clip((blur(a, 7) - .60 + .55 * (lum[..., 0] - 1)) * 7, 0, 1)[..., None]
        rgb = p * worn + rgb * (1 - worn)
    rgb = rgb * bevel(a)[..., None]
    # 판 두께: 아래 7px 은 옆면
    side = np.clip(1 - np.roll(a, -7, 0), 0, 1) * a
    rgb = rgb * (1 - .5 * side[..., None])
    if nails:
        for cx in (25, w - 25):
            rgb = nail(rgb, cx + R.uniform(-2, 2), 25 + R.uniform(-1, 2), 5.5)
    return save(name, rgb, a, q=q)


def linen(name, base, thread, w=44 * 2 + 16 * 12, h=44 * 2 + 16 * 6):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    warp, weft = R.normal(0, 1, w), R.normal(0, 1, h)
    wv = .5 + .5 * np.sin(x * np.pi / 2 + np.pi * (np.floor(y / 2) % 2)) * np.sin(y * np.pi / 2)
    lum = .93 + .06 * wv + .022 * warp[None] + .022 * weft[:, None] + .02 * blur(np.clip(R.random((h, w)), 0, 1), 6)
    rgb = lum[..., None] * np.array(base)
    zz = lambda t: np.abs((t / 16) % 1 - .5) * 2 * 6      # 핑킹가위로 자른 톱니
    m = 7
    d = np.minimum.reduce([y - m - zz(x), h - m - 4 - y - zz(x), x - m - zz(y), w - m - x - zz(y)])
    a = np.clip(d + .5, 0, 1)
    im = Image.new('L', (w * SS, h * SS), 0)
    dr = ImageDraw.Draw(im)
    ins = 23
    for i in range(0, w // 16 + 1):
        x0 = 4 + i * 16
        if ins - 2 < x0 < w - ins - 6:
            for yy in (ins, h - ins - 4):
                dr.line([(x0 * SS, (yy + .8) * SS), ((x0 + 9) * SS, (yy - .8) * SS)], fill=255, width=5)
    for i in range(0, h // 16 + 1):
        y0 = 4 + i * 16
        if ins + 2 < y0 < h - ins - 10:
            for xx in (ins - 1, w - ins + 1):
                dr.line([((xx - .8) * SS, y0 * SS), ((xx + .8) * SS, (y0 + 9) * SS)], fill=255, width=5)
    st = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
    rgb = rgb * (1 - .32 * np.clip(np.roll(np.roll(blur(st, 1.4), 2, 0), 1, 1) - st, 0, 1))[..., None]
    rgb = rgb * (1 - st[..., None]) + st[..., None] * np.array(thread)
    return save(name, rgb * bevel(a, .2)[..., None], a, .45)


def tape(name, base, w=300, h=84):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    cre = blur(np.clip(.5 + .25 * R.normal(0, 1, (h, w)), 0, 1), 1.1)
    stripe = np.interp(np.arange(w), np.arange(0, w + 8, 4), R.normal(0, 1, len(range(0, w + 8, 4))))
    lum = .97 + .22 * (cre - .5) + .012 * stripe[None]
    rgb = lum[..., None] * np.array(base)
    tear = lambda: 9 + np.abs(((np.arange(h) / 9.3) % 1) - .5) * 9 + wob(h, 5, 1.3)
    l, r = tear(), w - tear()
    d = np.minimum.reduce([y - 7 - wob(w, 60, .5)[None], h - 11 - y, x - l[:, None], r[:, None] - x])
    a = np.clip(d + .5, 0, 1)
    return save(name, rgb * bevel(a, .14)[..., None], a, .42, 4, 3)


def disc(name, n=116):
    y, x = np.mgrid[0:n, 0:n].astype(float)
    c = n / 2 - .5
    ang = np.arctan2(y - c, x - c)
    d = np.hypot(x - c, y - c + 2)
    g = tex('oak_veneer_01_d.jpg', (300, 200, 560, 460), (n, n))
    g = g / g.mean() * np.array([.55, .35, .19])
    rad = n / 2 - 9 + .5 * np.sin(ang * 3 + 1)
    a = np.clip(rad - d + .5, 0, 1)
    dish = np.clip((d - (rad - 13)) / 4, 0, 1)      # 테두리가 도톰하고 가운데가 오목한 나무 단추
    hgt = blur(a, 2) * .8 + blur(dish * a, 1.8) * .55
    gy, gx = np.gradient(hgt)
    sh = np.clip(1 + 4.2 * (gy + gx * .4), .4, 1.75)
    rgb = g * (sh * (.82 + .24 * dish))[..., None]
    return save(name, rgb, a, .55)


def felt(name, base, thread, n=132):
    y, x = np.mgrid[0:n, 0:n].astype(float)
    t = tex('curly_teddy_natural_d.jpg', (100, 100, 360, 360), (n, n)).mean(2)
    t = t / t.mean()
    c = n / 2 - .5
    ang = np.arctan2(y - c, x - c)
    r = (np.abs(x - c) ** 3.2 + np.abs(y - c + 2) ** 3.2) ** (1 / 3.2)
    rad = n / 2 - 11 + 1.6 * np.sin(ang * 5 + .6) + 1.1 * np.sin(ang * 9) + R.normal(0, .5, (n, n))
    a = np.clip((rad - r) / 1.6 + .5, 0, 1)
    rgb = np.clip(.68 + .32 * t, .5, 1.2)[..., None] * np.array(base)
    im = Image.new('L', (n * SS, n * SS), 0)
    dr = ImageDraw.Draw(im)
    for i in range(26):     # 담요 바느질
        q = i / 26 * 6.2832
        k = (abs(np.cos(q)) ** 3.2 + abs(np.sin(q)) ** 3.2) ** (-1 / 3.2)
        p = [((c + np.cos(q) * k * s) * SS, (c - 2 + np.sin(q) * k * s) * SS) for s in (n / 2 - 9, n / 2 - 21)]
        dr.line(p, fill=255, width=5)
    st = np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255 * np.clip(a * 1.3, 0, 1)
    rgb = rgb * bevel(a, .22, 3)[..., None]
    rgb = rgb * (1 - st[..., None]) + st[..., None] * np.array(thread)
    return save(name, rgb, a, .5)


def trough(name, w=420, h=92):
    """합동 게이지: 나무 막대에 판 홈. 가운데는 비워 두지 않고 어두운 홈 바닥을 그려 둔다"""
    g = tex('oak_veneer_01_d.jpg', (100, 0, 330, 1000), (w, h), True)
    rgb = g / g.mean() * np.array([.66, .45, .25])
    a = rect_mask(w, h, 7, .8, 9)
    rgb = rgb * bevel(a)[..., None]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    q = 18
    d = np.minimum.reduce([y - q, h - q - 4 - y, x - q - 2, w - q - 2 - x])
    hole = np.clip(d + .5, 0, 1)
    lip = blur(hole, 2.5)
    gy, _ = np.gradient(lip)
    rgb = rgb * np.clip(1 - 5 * gy, .5, 1.5)[..., None]
    floor = np.array([.20, .115, .055]) * (.8 + .35 * np.clip((y - q) / (h - 2 * q), 0, 1))[..., None] * (g / g.mean())
    rgb = rgb * (1 - hole[..., None]) + floor * hole[..., None]
    return save(name, rgb, a, .5)


def honey(name, w=256, h=64):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    v = y / h
    lum = 1.0 - .34 * v + .30 * np.exp(-((v - .24) / .09) ** 2) + .05 * np.sin(x / w * 6.2832 * 2 + 4 * v)
    rgb = np.clip(np.array([.95, .62, .10]) * lum[..., None], 0, 1)
    for _ in range(12):     # 꿀 속 공기 방울
        cx, cy, r = R.uniform(0, w), R.uniform(h * .42, h * .85), R.uniform(1.6, 3.6)
        for ox in (-w, 0, w):
            d = np.hypot(x - cx - ox, y - cy)
            rgb += (.20 * np.clip(1 - np.abs(d - r) / 1.2, 0, 1) + .12 * np.clip(r - d, 0, 1))[..., None] * np.array([1, .9, .5])
    Image.fromarray(np.uint8(np.clip(rgb, 0, 1) * 255)).save(os.path.join(OUT, name + '.webp'), quality=80, method=6)


def main():
    os.makedirs(OUT, exist_ok=True)
    dark = tex('wood_table_d.jpg', (0, 60, 1000, 374), (420, 132))
    dark = .55 * dark + .45 * dark.mean(2, keepdims=True)     # 붉은 기를 덜어 받침·길 나무와 맞춤
    dark = dark / dark.mean()
    oak = tex('oak_veneer_01_d.jpg', (300, 0, 620, 1000), (420, 132), True)
    oak = oak / oak.mean()
    plank('sign', dark, (.33, .21, .125), 1.15)
    plank('paint', oak, (.55, .36, .2), 1.6, paint=(.965, .70, .13), nails=False)
    linen('linen', (.945, .885, .765), (.70, .26, .13))
    tape('tape', (.945, .87, .70))
    tape('tape_y', (.975, .77, .27))
    tape('tape_r', (.735, .27, .135))
    disc('button')
    felt('felt', (.95, .67, .14), (.40, .22, .07))
    felt('felt_r', (.83, .32, .13), (1, .93, .78))
    felt('felt_g', (.71, .655, .575), (.36, .29, .22))
    trough('trough')
    honey('honey')
    big = tex('wood_table_d.jpg', (0, 60, 1000, 1000), (520, 492))   # 멈춤 판: 늘리지 않게 크게 따로
    big = .55 * big + .45 * big.mean(2, keepdims=True)
    plank('board', big / big.mean(), (.33, .21, .125), 1.15, w=520, h=492, q=58)


if __name__ == '__main__':
    main()

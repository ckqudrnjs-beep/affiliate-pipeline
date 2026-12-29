"""대충이(감자 머리 졸라맨) 손그림 도구 — 12/11 병맛 만화 시제품(project-files 5raksil-toon/byung.py)에서 옮김.
BK 12/15 22:16: '그 시절 오락실' 쇼츠의 고정 캐릭터로 다시 씀(얄코처럼 매번 같은 캐릭터). 코드로 그린 것, 0원.
"""
import math
import pathlib
import random

from PIL import ImageDraw, ImageFont

REPO = pathlib.Path(__file__).resolve().parents[2]
F_JUA = str(REPO / "config/fonts/Jua-Regular.ttf")
F_BH = str(REPO / "config/fonts/BlackHanSans-Regular.ttf")
INK = (25, 22, 20)
_fonts = {}


def font(path, size):
    k = (path, size)
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(path, size)
    return _fonts[k]


class Pen:
    """한 프레임 그리기 도구. boil = 3프레임마다 바뀌는 흔들림 씨앗."""
    def __init__(self, img, boil, ox=0, oy=0, s=1.0):
        self.d = ImageDraw.Draw(img)
        self.img = img
        self.boil = boil
        self.ox, self.oy, self.s = ox, oy, s
        self.n = 0

    def P(self, x, y):
        return (self.ox + x * self.s, self.oy + y * self.s)

    def _rng(self):
        self.n += 1
        return random.Random(self.boil * 7919 + self.n * 104729)

    def wob(self, pts, amp=3.2, closed=False):
        r = self._rng()
        out = []
        seq = pts + ([pts[0]] if closed else [])
        for i in range(len(seq) - 1):
            (x0, y0), (x1, y1) = seq[i], seq[i + 1]
            L = math.hypot(x1 - x0, y1 - y0)
            k = max(1, int(L / 28))
            for j in range(k):
                t = j / k
                out.append((x0 + (x1 - x0) * t + r.uniform(-amp, amp), y0 + (y1 - y0) * t + r.uniform(-amp, amp)))
        out.append((seq[-1][0] + r.uniform(-amp, amp), seq[-1][1] + r.uniform(-amp, amp)))
        if closed:
            out[-1] = out[0]
        return [self.P(x, y) for x, y in out]

    def line(self, pts, w=7, col=INK, amp=3.2):
        q = self.wob(pts, amp)
        self.d.line(q, fill=col, width=max(1, int(w * self.s)), joint="curve")

    def poly(self, pts, fill=None, w=7, col=INK, amp=3.2):
        q = self.wob(pts, amp, closed=True)
        if fill:
            self.d.polygon(q, fill=fill)
        if w:
            self.d.line(q, fill=col, width=max(1, int(w * self.s)), joint="curve")

    def ell(self, cx, cy, rx, ry, fill=None, w=7, col=INK, amp=2.6, rot=0.0):
        n = max(14, int((rx + ry) / 6))
        pts = []
        for i in range(n):
            a = 2 * math.pi * i / n
            x, y = rx * math.cos(a), ry * math.sin(a)
            pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
        self.poly(pts, fill, w, col, amp)

    def rect(self, x0, y0, x1, y1, fill=None, w=7, col=INK, amp=3.0):
        self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill, w, col, amp)

    def dot(self, x, y, r=9, col=INK):
        cx, cy = self.P(x, y)
        r *= self.s
        self.d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)

    def text(self, x, y, s, size, col=INK, fpath=F_JUA, stroke=0, scol=(255, 255, 255), anchor="mm"):
        f = font(fpath, int(size * self.s))
        self.d.text(self.P(x, y), s, font=f, fill=col, anchor=anchor, stroke_width=int(stroke * self.s), stroke_fill=scol)

    def bubble(self, x, y, s, size=64, tail=None, shout=False):
        f = font(F_JUA, int(size))
        lines = s.split("\n")
        tw = max(f.getlength(l) for l in lines) / self.s
        th = size * 1.15 * len(lines) / self.s
        rx, ry = tw / 2 + 46, th / 2 + 34
        if tail:
            tx, ty = tail
            self.poly([(x - 30, y + ry * 0.5), (tx, ty), (x + 30, y + ry * 0.6)], fill=(255, 255, 255), w=7)
        if shout:
            pts = []
            n = 22
            for i in range(n):
                a = 2 * math.pi * i / n
                k = 1.18 if i % 2 else 0.98
                pts.append((x + rx * k * math.cos(a), y + ry * k * math.sin(a)))
            self.poly(pts, fill=(255, 255, 255), w=7)
        else:
            self.ell(x, y, rx, ry, fill=(255, 255, 255), w=7)
        for i, l in enumerate(lines):
            self.text(x, y + (i - (len(lines) - 1) / 2) * size * 1.12 / self.s, l, size / self.s)




def daechung(p, x, y, sc=1.0, eyes="dot", mouth="flat", arms="phone", lean=0.0, legs="sit", brows=None, sweat=False):
    """대충이: 큰 감자 머리 + 머리카락 세 가닥 + 막대 몸. (x,y)=목."""
    hx, hy = x + lean * 60 * sc, y - 115 * sc
    # 몸
    hip = (x - lean * 30 * sc, y + 190 * sc)
    p.line([(x + lean * 20 * sc, y), hip], w=8)
    if legs == "sit":
        p.line([hip, (hip[0] + 110 * sc, hip[1] + 10 * sc), (hip[0] + 120 * sc, hip[1] + 120 * sc)], w=8)
        p.line([hip, (hip[0] + 90 * sc, hip[1] + 30 * sc), (hip[0] + 85 * sc, hip[1] + 130 * sc)], w=8)
    elif legs == "stand":
        p.line([hip, (hip[0] - 50 * sc, hip[1] + 170 * sc)], w=8)
        p.line([hip, (hip[0] + 50 * sc, hip[1] + 170 * sc)], w=8)
    elif legs == "flail":
        p.line([hip, (hip[0] - 90 * sc, hip[1] + 80 * sc), (hip[0] - 60 * sc, hip[1] + 160 * sc)], w=8)
        p.line([hip, (hip[0] + 100 * sc, hip[1] + 40 * sc), (hip[0] + 150 * sc, hip[1] + 120 * sc)], w=8)
    elif legs == "matrix":
        p.line([hip, (hip[0] - 20 * sc, hip[1] + 100 * sc), (hip[0] - 40 * sc, hip[1] + 200 * sc)], w=8)
        p.line([hip, (hip[0] + 40 * sc, hip[1] + 100 * sc), (hip[0] + 30 * sc, hip[1] + 200 * sc)], w=8)
    sh = (x + lean * 15 * sc, y + 40 * sc)
    if arms == "phone":
        ph = (x + 95 * sc, y + 60 * sc)
        p.line([sh, (x + 60 * sc, y + 110 * sc), ph], w=8)
        p.line([sh, (x - 30 * sc, y + 100 * sc), (ph[0] - 10 * sc, ph[1] + 10 * sc)], w=8)
    elif arms == "up":
        p.line([sh, (x - 80 * sc, y - 60 * sc), (x - 110 * sc, y - 150 * sc)], w=8)
        p.line([sh, (x + 80 * sc, y - 60 * sc), (x + 110 * sc, y - 150 * sc)], w=8)
    elif arms == "place":
        p.line([sh, (x + 70 * sc, y - 10 * sc), (x + 120 * sc, y - 70 * sc)], w=8)
        p.line([sh, (x - 70 * sc, y + 60 * sc)], w=8)
    elif arms == "back":
        p.line([sh, (x - 90 * sc, y + 30 * sc), (x - 150 * sc, y + 10 * sc)], w=8)
        p.line([sh, (x + 40 * sc, y + 90 * sc), (x + 120 * sc, y + 70 * sc)], w=8)
    elif arms == "flat":
        p.line([sh, (x - 50 * sc, y + 140 * sc)], w=8)
        p.line([sh, (x + 50 * sc, y + 140 * sc)], w=8)
    # 머리
    p.ell(hx, hy, 105 * sc, 120 * sc, fill=(255, 226, 196), w=8, rot=0.08 + lean * 0.4)
    for k in (-1, 0, 1):
        bx = hx + k * 26 * sc
        p.line([(bx, hy - 118 * sc), (bx + k * 14 * sc + 6 * sc, hy - 168 * sc)], w=6)
    ex, ey = hx + 10 * sc, hy - 10 * sc
    if eyes == "dot":
        p.dot(ex - 38 * sc, ey, 9 * sc); p.dot(ex + 38 * sc, ey, 9 * sc)
    elif eyes == "wide":
        for dx in (-40, 40):
            p.ell(ex + dx * sc, ey, 24 * sc, 28 * sc, fill=(255, 255, 255), w=6)
            p.dot(ex + dx * sc, ey + 4 * sc, 7 * sc)
    elif eyes == "tired":
        for dx in (-40, 40):
            p.line([(ex + dx * sc - 20 * sc, ey), (ex + dx * sc + 20 * sc, ey)], w=6)
            p.line([(ex + dx * sc - 18 * sc, ey + 18 * sc), (ex + dx * sc + 18 * sc, ey + 22 * sc)], w=4, col=(120, 90, 140))
    elif eyes == "cool":
        p.rect(ex - 75 * sc, ey - 18 * sc, ex - 8 * sc, ey + 16 * sc, fill=INK, w=5)
        p.rect(ex + 8 * sc, ey - 18 * sc, ex + 75 * sc, ey + 16 * sc, fill=INK, w=5)
        p.line([(ex - 8 * sc, ey - 8 * sc), (ex + 8 * sc, ey - 8 * sc)], w=5)
    elif eyes == "x":
        for dx in (-40, 40):
            cx = ex + dx * sc
            p.line([(cx - 16 * sc, ey - 16 * sc), (cx + 16 * sc, ey + 16 * sc)], w=6)
            p.line([(cx + 16 * sc, ey - 16 * sc), (cx - 16 * sc, ey + 16 * sc)], w=6)
    if brows == "smug":
        p.line([(ex - 62 * sc, ey - 44 * sc), (ex - 16 * sc, ey - 30 * sc)], w=6)
        p.line([(ex + 16 * sc, ey - 30 * sc), (ex + 62 * sc, ey - 44 * sc)], w=6)
    my = hy + 55 * sc
    if mouth == "flat":
        p.line([(hx - 20 * sc, my), (hx + 30 * sc, my + 2 * sc)], w=6)
    elif mouth == "o":
        p.ell(hx + 5 * sc, my + 5 * sc, 18 * sc, 24 * sc, fill=INK, w=4)
    elif mouth == "scream":
        p.ell(hx + 5 * sc, my + 10 * sc, 34 * sc, 40 * sc, fill=(120, 20, 30), w=6)
    elif mouth == "smirk":
        p.line([(hx - 25 * sc, my + 4 * sc), (hx + 10 * sc, my + 4 * sc), (hx + 35 * sc, my - 10 * sc)], w=6)
    if sweat:
        p.poly([(hx + 100 * sc, hy - 60 * sc), (hx + 88 * sc, hy - 25 * sc), (hx + 112 * sc, hy - 25 * sc)], fill=(140, 200, 255), w=4)


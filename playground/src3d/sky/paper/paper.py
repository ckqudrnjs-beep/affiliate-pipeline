"""끊어진 하늘 손그림 적(12/9 BK '배경 화풍에 맞춰 적을 다시'): 적마다 앞모습 한 장(src/<적>.webp) →
게임 그림 칸(12동작 × 8방향, defs.js MOBS cell)과 큰 날리기 그림(hi/<적>.webp)을 조각 움직임으로 만든다.
  날개(wing): 몸 바깥 날개를 어깨 축으로 올리고 내림 · 덩이(blob): 통통 튀고 웅크렸다 덮침 · 걷개(walk): 뒤뚱 걸음·몸통 숙여 내려침
크기·발 위치는 예전 3D 그림 칸(앞모습 첫 칸)에 맞춘다 → 게임 코드(충돌·체력바·테두리)는 그대로.
사용: cd playground/src3d/sky/paper && python3 paper.py [적…]   (예전 그림은 project-files 5raksil-sky/sprite-3d-backup)
"""
import json, math, os, re, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '../../../static/img/sky'))
BAK = '/mnt/project-files/5raksil-sky/sprite-3d-backup'
PLAN = json.load(open(os.path.join(HERE, 'plan.json')))

def cells():
    s = open(os.path.join(HERE, '../defs.js')).read()
    r = {}
    for m in re.finditer(r"^\s+(\w+): \{[^\n]*?cell: \[(\d+), (\d+), (\d+), (\d+)\]", s, re.M):
        r[m.group(1)] = tuple(int(m.group(i)) for i in range(2, 6))
    return r

def old_box(k, cw, ch):
    p = os.path.join(BAK, k + '.webp')
    if not os.path.exists(p): p = os.path.join(OUT, k + '.webp')
    im = Image.open(p).convert('RGBA'); w, h = im.size; cw2, ch2 = w // 12, h // 8
    return im.crop((0, 2 * ch2, cw2, 3 * ch2)).getbbox(), cw2 / cw

def soft(w, h, x0, x1, f=4):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rectangle((x0, -10, x1, h + 10), 255); return m.filter(ImageFilter.GaussianBlur(f))

def cut(img, m):
    p = img.copy(); p.putalpha(ImageChops.multiply(p.split()[3], m)); return p

class Art:
    def __init__(s, k, P):
        a = Image.open(os.path.join(HERE, 'src', k + '.webp')).convert('RGBA'); a = a.crop(a.getbbox())
        pad = int(max(a.size) * .45); s.W, s.H = a.width + pad * 2, a.height + pad * 2
        s.img = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0)); s.img.alpha_composite(a, (pad, pad))
        s.bx0, s.by0, s.bx1, s.by1 = pad, pad, pad + a.width, pad + a.height; s.P = P
        if P['plan'] == 'wing':
            bw = a.width * P.get('body', .34) / 2; cx = (s.bx0 + s.bx1) / 2
            s.L0, s.R0 = cx - bw, cx + bw; s.sy = s.by0 + a.height * P.get('shoulder', .36)
            s.body = cut(s.img, soft(s.W, s.H, s.L0 - 6, s.R0 + 6, 5))
            lm, rm = soft(s.W, s.H, -9, s.L0 + 34, 3), soft(s.W, s.H, s.R0 - 34, s.W + 9, 3)
            if P.get('wbot'):  # 다리 위까지만 날개로(서 있는 큰 새: 다리가 날개와 같이 돌아 팔처럼 보이던 것)
                vb = Image.new('L', (s.W, s.H), 0); ImageDraw.Draw(vb).rectangle((0, 0, s.W, s.by0 + a.height * P['wbot']), 255); vb = vb.filter(ImageFilter.GaussianBlur(3))
                lm, rm = ImageChops.multiply(lm, vb), ImageChops.multiply(rm, vb)
            s.lw = cut(s.img, lm); s.rw = cut(s.img, rm)

    def frame(s, ang=0, sqx=1, sqy=1, rot=0, dx=0, dy=0, wsq=1):
        """ang: 날개 각(+ 아래로), sqx/sqy: 몸 늘이기(발 기준), rot: 기울기, dx/dy: 그림 폭 비율만큼 옮김"""
        c = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0))
        if s.P['plan'] == 'wing':
            for wing, px, sg in ((s.lw, s.L0 + 20, -1), (s.rw, s.R0 - 20, 1)):
                w = wing
                if wsq != 1:
                    w2 = wing.resize((s.W, max(1, int(s.H * wsq))), Image.LANCZOS); w = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0)); w.alpha_composite(w2, (0, int(s.sy * (1 - wsq))))
                c.alpha_composite(w.rotate(-sg * ang, center=(px, s.sy), resample=Image.BICUBIC))
            c.alpha_composite(s.body)
        else:
            c.alpha_composite(s.img)
        fx, fy = (s.bx0 + s.bx1) / 2, s.by1  # 발
        if sqx != 1 or sqy != 1:
            nw, nh = max(1, int(s.W * sqx)), max(1, int(s.H * sqy)); z = c.resize((nw, nh), Image.LANCZOS)
            c = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0)); c.paste(z, (int(round(fx - fx * sqx)), int(round(fy - fy * sqy))), z)
        if rot: c = c.rotate(rot, center=(fx, fy) if s.P['plan'] != 'wing' else (fx, (s.by0 + s.by1) / 2), resample=Image.BICUBIC)
        if dx or dy: z = c; c = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0)); c.paste(z, (int(dx * (s.bx1 - s.bx0)), int(dy * (s.by1 - s.by0))), z)
        return c

def poses(plan):
    """12칸: idle0 idle1 move×4 atk×3 hurt die×2 → frame() 인자"""
    if plan == 'wing':
        return [dict(ang=-12, wsq=.95), dict(ang=14, wsq=.85),
                dict(ang=-30, wsq=.92, dy=-.03), dict(ang=0), dict(ang=30, wsq=.78, dy=.03), dict(ang=4),
                dict(ang=-46, wsq=.85, dy=-.08, sqy=1.04), dict(ang=55, wsq=.6, dy=.04, rot=-8), dict(ang=40, wsq=.7, dy=.06, sqx=1.06, sqy=.94),
                dict(ang=-20, rot=14, sqx=1.05, sqy=.92), dict(ang=25, rot=40, dy=.1), dict(ang=50, wsq=.5, rot=80, sqy=.8, dy=.22)]
    if plan == 'blob':
        return [dict(), dict(sqx=1.04, sqy=.95),
                dict(sqx=.93, sqy=1.08), dict(), dict(sqx=1.1, sqy=.88), dict(sqx=1.02, sqy=.98),
                dict(sqx=1.16, sqy=.78), dict(sqx=.86, sqy=1.18, dy=-.08, rot=-6), dict(sqx=1.12, sqy=.86, rot=-3),
                dict(sqx=1.08, sqy=.9, rot=12), dict(sqx=1.1, sqy=.85, rot=30), dict(sqx=1.25, sqy=.55, rot=8)]
    # walk
    return [dict(), dict(sqx=1.02, sqy=.97),
            dict(rot=-6, sqy=1.02), dict(sqy=.97), dict(rot=6, sqy=1.02), dict(sqy=.97),
            dict(rot=8, sqx=1.04, sqy=.92), dict(rot=-14, sqx=.96, sqy=1.06, dy=.03), dict(rot=-8, sqx=1.08, sqy=.9),
            dict(rot=12, sqx=1.04, sqy=.94), dict(rot=30, sqy=.92), dict(rot=18, sqx=1.15, sqy=.55)]

MIR = {3, 4, 5}
def build(k, C):
    P = PLAN[k]; A = Art(k, P); CW, CH, AX, AY = C[k]; (bx0, by0, bx1, by1), s2 = old_box(k, CW, CH)
    th = (by1 - by0) / s2 * P.get('h', 1.0); bot = by1 / s2 + P.get('lift', 0)
    sc = th / (A.by1 - A.by0)
    if (A.bx1 - A.bx0) * sc > CW - 6: sc = (CW - 6) / (A.bx1 - A.bx0)
    frames = [A.frame(**f) for f in poses(P['plan'])]
    def place(fr, d, S, cw, ch, ax):
        z = fr.resize((max(1, int(A.W * sc * S)), max(1, int(A.H * sc * S))), Image.LANCZOS)
        if d in MIR: z = z.transpose(Image.FLIP_LEFT_RIGHT)
        cx = (A.bx0 + A.bx1) / 2 * sc * S; fy = A.by1 * sc * S
        if d in MIR: cx = z.width - cx
        cell = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); cell.paste(z, (int(round(ax - cx)), int(round(bot * S - fy))), z)
        return cell
    sheet = Image.new('RGBA', (CW * 12, CH * 8), (0, 0, 0, 0))
    for d in range(8):
        for i, fr in enumerate(frames): sheet.alpha_composite(place(fr, d, 1, CW, CH, AX), (i * CW, d * CH))
    sheet.save(os.path.join(OUT, k + '.webp'), quality=88, method=6)
    hi = os.path.join(OUT, 'hi', k + '.webp')
    if os.path.exists(hi) or os.path.exists(os.path.join(BAK, 'hi', k + '.webp')):
        H = Image.new('RGBA', (CW * 2 * 3, CH * 2 * 2), (0, 0, 0, 0))
        for j, d in enumerate((1, 3)):
            for i, fi in enumerate((9, 7, 10)): H.alpha_composite(place(frames[fi], d, 2, CW * 2, CH * 2, AX * 2), (i * CW * 2, j * CH * 2))
        H.save(hi, quality=88, method=6)
    print(k, 'ok', CW, CH)

if __name__ == '__main__':
    C = cells(); ks = sys.argv[1:] or [k for k in PLAN if os.path.exists(os.path.join(HERE, 'src', k + '.webp'))]
    for k in ks: build(k, C)

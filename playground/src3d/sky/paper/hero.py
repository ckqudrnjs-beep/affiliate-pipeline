"""끊어진 하늘 손그림 주인공(12/10 BK 카드 '나) 손그림, 방향별 3장 + 조각 움직임').
주인공마다 앞·옆·뒤 그림 세 장 + 무기 한 장(src/hero/<직업>-front|side|back|wpn.webp) →
게임 주인공 칸(23동작 × 8방향, HCH 168×176, 발 84,128 — game/5-draw.js HF 순서)을 조각 움직임으로 만든다.
  몸: 숨쉬기(위아래 늘이기)·달리기(다리 두 쪽 번갈아 들기 + 몸 흔들기)·맞음·피하기·쓰러짐
  무기: 손 위치(hand)에 쥔 자리(grip)를 맞춰 돌리고 밀어 찌르기·들어올리기
방향: 0 오른 1 오른아래 2 아래 3 왼아래 4 왼 5 왼위 6 위 7 오른위. 앞 그림 = 1·2·3, 옆 = 0·4, 뒤 = 5·6·7 (왼쪽은 좌우 뒤집기).
예전 3D 그림은 project-files 5raksil-sky/sprite-3d-backup/hero 에 있다.
사용: cd playground/src3d/sky/paper && python3 hero.py [직업…]
"""
import json, math, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '../../../static/img/sky'))
BAK = '/mnt/project-files/5raksil-sky/sprite-3d-backup/hero'
PLAN = json.load(open(os.path.join(HERE, 'heroplan.json')))
CW, CH, AX, AY = 168, 176, 84, 128
HF = ['idle0', 'idle1', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'atk0', 'atk1', 'atk2', 'atk3', 'cast0', 'cast1', 'cast2',
      'hurt', 'dodge', 'die0', 'die1', 'idle2', 'idle3', 'run6', 'run7']
VIEW = {0: ('side', 0), 1: ('front', 0), 2: ('front', 0), 3: ('front', 1), 4: ('side', 1), 5: ('back', 1), 6: ('back', 0), 7: ('back', 0)}


def load(k, n):
    return Image.open(os.path.join(HERE, 'src', 'hero', '%s-%s.webp' % (k, n))).convert('RGBA')


def soft_rect(size, box, f=3):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rectangle(box, 255); return m.filter(ImageFilter.GaussianBlur(f))


def soft_circle(size, c, r, f=2):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), 255); return m.filter(ImageFilter.GaussianBlur(f))


def cut(img, m):
    p = img.copy(); p.putalpha(ImageChops.multiply(p.split()[3], m)); return p


class View:
    """한 방향 그림: 몸·두 다리·손 조각. 좌표는 넉넉히 둘러싼 판(W×H) 기준."""
    def __init__(s, img, V):
        pad = int(max(img.size) * .9); s.W, s.H = img.width + pad * 2, img.height + pad * 2
        s.img = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0)); s.img.alpha_composite(img, (pad, pad))
        s.pad, s.w, s.h = pad, img.width, img.height
        s.foot = (pad + img.width * V.get('cx', .5), pad + img.height)
        s.hand = (pad + V['hand'][0], pad + V['hand'][1])
        hip = pad + img.height * V.get('hip', .82); mid = pad + img.width * V.get('legx', .5)
        sz = (s.W, s.H)
        up = soft_rect(sz, (0, 0, s.W, hip), 2)
        s.top = cut(s.img, up)
        lo = ImageChops.invert(up)
        s.legL = cut(s.img, ImageChops.multiply(lo, soft_rect(sz, (0, 0, mid, s.H), 2)))
        s.legR = cut(s.img, ImageChops.multiply(lo, soft_rect(sz, (mid, 0, s.W, s.H), 2)))
        s.fist = cut(s.img, soft_circle(sz, s.hand, V.get('fistr', 17)))
        s.wfront = V.get('wfront', 1)


def shift(im, dx, dy):
    c = Image.new('RGBA', im.size, (0, 0, 0, 0)); c.paste(im, (int(round(dx)), int(round(dy))), im); return c


class Hero:
    def __init__(s, k):
        P = PLAN[k]; s.P = P
        s.views = {n: View(load(k, n), P['views'][n]) for n in ('front', 'side', 'back')}
        s.wpn = load(k, 'wpn'); s.grip = P['grip']  # 무기 그림에서 쥔 자리(px)
        s.wlen = P.get('wscale', 1.0)

    def weapon(s, ang, slide=0):
        """무기를 쥔 자리 기준으로 ang(도, 화면 시계 방향; 0 = 칼끝 위)만큼 돌림 → (그림, 쥔 자리 좌표)"""
        w = s.wpn
        if s.wlen != 1: w = w.resize((max(1, int(w.width * s.wlen)), max(1, int(w.height * s.wlen))), Image.LANCZOS)
        g = (s.grip[0] * s.wlen, s.grip[1] * s.wlen - slide * w.height)
        R = int(math.hypot(w.width, w.height)) + 4; c = Image.new('RGBA', (R * 2, R * 2), (0, 0, 0, 0))
        c.alpha_composite(w, (int(R - g[0]), int(R - g[1])))
        return c.rotate(-ang, center=(R, R), resample=Image.BICUBIC), (R, R)

    def frame(s, view, f, aim):
        """f: 동작 인자, aim: 이 방향에서 찌르는 화면 각(0 위, 90 오른, 180 아래)"""
        V = s.views[view]; c = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0))
        lift = f.get('lift', (0, 0)); bob = f.get('bob', 0) * V.h
        # 다리(따로 들기) → 몸통(흔들기)
        for leg, l in ((V.legL, lift[0]), (V.legR, lift[1])): c.alpha_composite(shift(leg, 0, -l * V.h))
        top = shift(V.top, 0, bob)
        c.alpha_composite(top)
        # 무기
        wa = f.get('w', None)
        if wa is not None and s.P.get('weapon', 1):
            mode = wa[0]
            if mode == 'idle': ang = s.P.get('idle_ang', {}).get(view, 8)
            elif mode == 'aim': ang = aim + wa[1] + (s.P['views'][view].get('aimoff', 0) if abs(((aim - 180) + 180) % 360 - 180) < 50 else 0)
            else: ang = wa[1]
            wi, g = s.weapon(ang, f.get('slide', 0))
            hx, hy = V.hand[0] + f.get('hdx', 0) * V.w, V.hand[1] + bob + f.get('hdy', 0) * V.h
            layer = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); layer.paste(wi, (int(hx - g[0]), int(hy - g[1])), wi)
            if V.wfront: c.alpha_composite(layer); c.alpha_composite(shift(V.fist, f.get('hdx', 0) * V.w, bob + f.get('hdy', 0) * V.h))
            else: layer.alpha_composite(c); c = layer
        # 몸 전체: 늘이기·기울이기·옮기기(발 기준)
        fx, fy = V.foot
        sqx, sqy = f.get('sqx', 1), f.get('sqy', 1)
        if sqx != 1 or sqy != 1:
            z = c.resize((max(1, int(V.W * sqx)), max(1, int(V.H * sqy))), Image.LANCZOS)
            c = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); c.paste(z, (int(round(fx - fx * sqx)), int(round(fy - fy * sqy))), z)
        if f.get('rot'): c = c.rotate(f['rot'], center=(fx, fy - f.get('rc', 0) * V.h), resample=Image.BICUBIC)
        if f.get('dx') or f.get('dy'): c = shift(c, f.get('dx', 0) * V.w, f.get('dy', 0) * V.h)
        if f.get('red'):
            r = Image.new('RGBA', c.size, (255, 70, 50, 0)); r.putalpha(c.split()[3].point(lambda v: int(v * f['red']))); c.alpha_composite(r)
        return c


def poses():
    """23칸 동작 인자. w: ('idle',) 서 있는 각 / ('aim', 더할 각) 찌르는 쪽 / ('fix', 각). lift: 다리 들기(키 비율)."""
    I = ('idle', 0)
    P = {
        'idle0': dict(w=I), 'idle1': dict(w=I, sqy=.985, bob=.006), 'idle2': dict(w=I, sqy=.975, bob=.01), 'idle3': dict(w=I, sqy=.985, bob=.006),
        'dodge': dict(w=('aim', 60), rot=0, sqx=1.12, sqy=.8, dy=.02),
        'hurt': dict(w=('idle', 0), rot=0, sqx=.95, sqy=1.03, red=.25, dy=-.02),
        'die0': dict(w=('fix', 40), rot=0, sqy=.9, red=.2),
        'die1': dict(w=('fix', 100), sqx=1.25, sqy=.42, dy=.02),
        'atk0': dict(w=('aim', -25), slide=-.12, sqx=.97, sqy=1.03),
        'atk1': dict(w=('aim', 0), slide=.08, sqx=1.04, sqy=.96),
        'atk2': dict(w=('aim', 0), slide=.18, sqx=1.06, sqy=.94),
        'atk3': dict(w=('aim', 0), slide=.05, sqy=.98),
        'cast0': dict(w=('fix', -10), hdy=-.08, sqy=1.03, bob=-.01),
        'cast1': dict(w=('fix', 0), hdy=-.18, sqy=1.06, bob=-.03),
        'cast2': dict(w=('aim', 0), hdy=-.04, sqx=1.05, sqy=.93),
    }
    run = [(.07, 0, -.02), (.04, 0, -.01), (0, 0, .0), (0, .07, -.02), (0, .04, -.01), (0, 0, 0), (.03, 0, -.005), (0, .03, -.005)]
    for i, n in enumerate(['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7']):
        l, r, b = run[i]; P[n] = dict(w=I, lift=(l, r), bob=b)
    return [P[n] for n in HF]


def build(k):
    H = Hero(k); P = H.P
    old = Image.open(os.path.join(BAK, k + '.webp')).convert('RGBA')
    ob = old.crop((0, 2 * CH, CW, 3 * CH)).getbbox()
    th = P.get('h', 92)  # 몸 키(px, 2배 그림 칸)
    sheet = Image.new('RGBA', (CW * 23, CH * 8), (0, 0, 0, 0))
    PS = poses()
    lean = P.get('lean', {})
    for d in range(8):
        view, mir = VIEW[d]; V = H.views[view]; sc = th / V.h
        # 이 그림에서 찌르는 화면 각(뒤집기 전 기준)
        aim = (d * 45 + 90) % 360  # 0 오른 → 90
        if mir: aim = (360 - aim) % 360
        for i, f in enumerate(PS):
            f = dict(f)
            n = HF[i]
            if n.startswith('run'): f['rot'] = f.get('rot', 0) + (-4 if view == 'side' else 0)
            if n == 'hurt': f['rot'] = 8 if view != 'back' else -6
            if n == 'die0': f['rot'] = 30
            if n == 'die1': f['rot'] = 0
            if n == 'dodge' and view == 'side': f['rot'] = -14
            if P.get('atk') == 'swing' and n.startswith('atk'):  # 칼·망치: 들어 올렸다 내리쳐 휘두름
                f['w'] = ('aim', {'atk0': -120, 'atk1': -55, 'atk2': 15, 'atk3': 5}[n]); f['slide'] = 0
                if n == 'atk0': f['hdy'] = -.06
            im = H.frame(view, f, aim)
            z = im.resize((max(1, int(V.W * sc)), max(1, int(V.H * sc))), Image.LANCZOS)
            fx, fy = V.foot[0] * sc, V.foot[1] * sc
            if mir: z = z.transpose(Image.FLIP_LEFT_RIGHT); fx = z.width - fx
            cell = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); cell.paste(z, (int(round(AX - fx)), int(round(AY + P.get('lift', 0) - fy))), z)
            sheet.alpha_composite(cell, (i * CW, d * CH))
    sheet.save(os.path.join(OUT, k + '.webp'), quality=90, method=6)
    print(k, 'ok', 'old box', ob)


if __name__ == '__main__':
    for k in sys.argv[1:] or [k for k in PLAN if os.path.exists(os.path.join(HERE, 'src', 'hero', k + '-front.webp'))]: build(k)

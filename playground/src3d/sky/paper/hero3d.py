"""손그림 주인공을 3D 뼈대 동작(Meshy 동작 glb)의 자세로 움직이는 견본(12/15 BK '방패지기 1명 견본 먼저').
hero.py 의 조각(머리·몸통·두 다리·주먹·무기)은 그대로 쓰고, 달리기 8칸·공격 4칸의 다리 들기·앞뒤 흔들기·몸 높이·손 위치를
코드로 지어내는 대신 fk.py 로 읽은 뼈 위치에서 가져온다. 게임 그림은 건드리지 않고 OUT3 에 따로 쓴다.
사용: python3 hero3d.py warden [모델 폴더] [나갈 파일]"""
import math, os, sys
import numpy as np
from PIL import Image
import hero as HB
from fk import sample

K = sys.argv[1] if len(sys.argv) > 1 else 'warden'
MD = sys.argv[2] if len(sys.argv) > 2 else '/mnt/project-files/5raksil-sky/meshy-원본/' + K
OUT3 = sys.argv[3] if len(sys.argv) > 3 else '/tmp/%s-3dpose.webp' % K
RUNS = ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7']
ATK_T = {'atk0': .17, 'atk1': .27, 'atk2': .36, 'atk3': .78}  # 공격 동작에서 뽑을 때(당김·찌름·다 뻗음·거둠)


def feats(clip, ts):
    _, o = sample(os.path.join(MD, clip + '.glb'), ts); g = lambda f, k: np.array(f[k])
    H = np.mean([g(f, 'Head')[1] for f in o]) + .09  # 대략 키
    gy = min(min(g(f, 'LeftFoot')[1], g(f, 'RightFoot')[1]) for f in o)
    hy = np.mean([g(f, 'Hips')[1] for f in o]); leg = hy - gy
    R = []
    for f in o:
        hp = g(f, 'Hips'); d = {}
        for s, n in (('L', 'LeftFoot'), ('R', 'RightFoot')):
            p = g(f, n); d['lift' + s] = (p[1] - gy) / H; d['sw' + s] = float(np.clip((p[2] - hp[2]) / leg, -1, 1))
        rh = g(f, 'RightHand') - hp; hd = g(f, 'Head') - hp
        d.update(bob=(hp[1] - hy) / H, hz=rh[2] / H, hy=rh[1] / H, hx=rh[0] / H, lean=math.degrees(math.atan2(hd[2], hd[1])), adv=hp[2] / H)
        R.append(d)
    return R


class Hero3(HB.Hero):
    def frame(s, view, f, aim):
        p = f.get('p3')
        if not p: return super().frame(view, f, aim)
        V = s.views[view]; c = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); side = view == 'side'; back = view == 'back'
        ll = V.foot[1] - V.hipY; bob = -p['bob'] * V.h * 1.6
        legs = [(V.legL, 'L'), (V.legR, 'R')]
        if back: legs = [(V.legL, 'R'), (V.legR, 'L')]  # 뒷모습은 왼오른이 뒤바뀜
        legs.sort(key=lambda a: p['lift' + a[1]])  # 든 다리를 나중에(위에) 그림
        for L, k in legs:
            lf = max(0, p['lift' + k]) * .55; sw = p['sw' + k]
            if side:
                L = L.rotate(sw * 34, center=(V.mid, V.hipY), resample=Image.BICUBIC); L = HB.shift(L, 0, bob * .5 - lf * V.h * .7)
            else:  # 앞·뒤: 드는 다리는 엉덩이에 붙은 채 짧아지고, 앞으로 내민 발은 화면 아래(앞모습)·위(뒷모습)로
                fw = sw * (-.10 if back else .10)
                sy = max(.35, 1 - lf * V.h / ll + fw); z = L.resize((V.W, max(1, int(V.H * sy))), Image.LANCZOS)
                L = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); L.paste(z, (0, int(round(V.hipY - V.hipY * sy + bob))), z)
            c.alpha_composite(L)
        c.alpha_composite(HB.shift(V.torso, 0, bob))
        hd = V.head.rotate(f.get('htilt', 0), center=V.neck, resample=Image.BICUBIC) if f.get('htilt') else V.head
        c.alpha_composite(HB.shift(hd, 0, bob * 1.25))
        f2 = dict(f); f2.pop('p3'); f2.pop('gait', None)
        # 손: 옆모습은 앞뒤(hz)가 화면 좌우, 앞·뒤 모습은 화면 위아래
        f2['hdx'] = f2.get('hdx', 0) + (p['hz'] * .55 if side else 0)
        f2['hdy'] = f2.get('hdy', 0) - (p['hy'] - .1) * .45 + (0 if side else p['hz'] * (-.18 if back else .18))
        wa = f2.get('w')
        if wa is not None and s.P.get('weapon', 1):
            mode = wa[0]
            ang = s.P.get('idle_ang', {}).get(view, 8) if mode == 'idle' else (aim + wa[1] + (s.P['views'][view].get('aimoff', 0) if abs(((aim - 180) + 180) % 360 - 180) < 20 else 0) if mode == 'aim' else wa[1])
            if mode == 'idle': ang += p['hz'] * (60 if side else 18)  # 달릴 때 창이 팔과 같이 흔들림
            wi, g = s.weapon(ang, f2.get('slide', 0)); hx, hy = V.hand[0] + f2['hdx'] * V.w, V.hand[1] + bob + f2['hdy'] * V.h
            layer = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); layer.paste(wi, (int(hx - g[0]), int(hy - g[1])), wi)
            fist = HB.shift(V.fist, f2['hdx'] * V.w, bob + f2['hdy'] * V.h)
            if V.wfront and not f2.get('wback'): c.alpha_composite(layer); c.alpha_composite(fist)
            else: layer.alpha_composite(c); c = layer; c.alpha_composite(fist) if f2.get('wback') else None
        fx, fy = V.foot; sqx, sqy = f2.get('sqx', 1), f2.get('sqy', 1)
        if sqx != 1 or sqy != 1:
            z = c.resize((max(1, int(V.W * sqx)), max(1, int(V.H * sqy))), Image.LANCZOS); c = Image.new('RGBA', (V.W, V.H), (0, 0, 0, 0)); c.paste(z, (int(round(fx - fx * sqx)), int(round(fy - fy * sqy))), z)
        if f2.get('rot'): c = c.rotate(f2['rot'], center=(fx, fy), resample=Image.BICUBIC)
        if f2.get('dx') or f2.get('dy'): c = HB.shift(c, f2.get('dx', 0) * V.w, f2.get('dy', 0) * V.h)
        return c


def build(k):
    H = Hero3(k); P = H.P; th = P.get('h', 92); sheet = Image.new('RGBA', (HB.CW * 23, HB.CH * 8), (0, 0, 0, 0)); PS = HB.poses()
    run = feats('run', [i / 8 for i in range(8)]); atk = dict(zip(ATK_T, feats('atk', list(ATK_T.values())))); a0 = atk['atk0']['adv']
    for d in range(8):
        view, mir = HB.VIEW[d]; V = H.views[view]; sc = th / V.h; aim = (d * 45 + 90) % 360
        if mir: aim = (360 - aim) % 360
        for i, f in enumerate(PS):
            f = dict(f); n = HB.HF[i]
            if n in RUNS:
                f['p3'] = run[RUNS.index(n)]; f['rot'] = (-6 if view == 'side' else 0) + (0 if view == 'side' else 2.2 * math.sin(RUNS.index(n) / 8 * 2 * math.pi))
            elif n in atk:
                p = dict(atk[n]); f['p3'] = p; L = f.pop('lean', 0); sx_ = math.sin(math.radians(aim)); cy_ = -math.cos(math.radians(aim))
                adv = (p['adv'] - a0) * .5  # 찌르며 몸이 나감(키 비율) → 화면에서 찌르는 쪽으로
                f['dx'] = adv * sx_ * (V.h / V.w); f['dy'] = adv * cy_ * .5; f['rot'] = -L * 1.3 * sx_
                if abs(sx_) < .5: f['sqy'] = f.get('sqy', 1) * (1 - .008 * L); f['sqx'] = f.get('sqx', 1) * (1 + .006 * L)
                p['hz'] = 0; p['hy'] = .1  # 손은 hero.py 의 찌르기(무기 밀기) 그대로, 몸·다리만 3D
                if view == 'front' and abs(aim - 180) < 20 and n != 'atk0': f['wback'] = 1
            else:
                L = f.pop('lean', 0)
                if n == 'hurt': f['rot'] = 8 if view != 'back' else -6
                if n == 'die0': f['rot'] = 30
                if n == 'dodge' and view == 'side': f['rot'] = -14
            im = H.frame(view, f, aim); z = im.resize((max(1, int(V.W * sc)), max(1, int(V.H * sc))), Image.LANCZOS); fx, fy = V.foot[0] * sc, V.foot[1] * sc
            if mir: z = z.transpose(Image.FLIP_LEFT_RIGHT); fx = z.width - fx
            cell = Image.new('RGBA', (HB.CW, HB.CH), (0, 0, 0, 0)); cell.paste(z, (int(round(HB.AX - fx)), int(round(HB.AY + P.get('lift', 0) - fy))), z); sheet.alpha_composite(cell, (i * HB.CW, d * HB.CH))
    sheet.save(OUT3, quality=90, method=6); print(k, 'ok', OUT3)


if __name__ == '__main__': build(K)

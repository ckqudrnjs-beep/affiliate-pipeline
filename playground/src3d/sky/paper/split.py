"""손그림 주인공 돌려보기 그림(앞·옆·뒤·무기 한 장, 배경 지움) → src/hero/<직업>-front|side|back|wpn.webp + heroplan.json 손·쥔 자리.
turn.json: 직업마다 그림 파일, 네 조각 x 범위, 손(절대 좌표), 무기 쥔 자리(절대 좌표). 사용: python3 split.py [직업…]"""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(HERE, 'turn.json'))); PP = os.path.join(HERE, 'heroplan.json'); PL = json.load(open(PP))
for k in sys.argv[1:] or list(T):
    t = T[k]; im = Image.open(t['file']).convert('RGBA'); im.putalpha(im.split()[3].point(lambda v: 0 if v < 40 else v))
    P = PL.get(k, {}); V = P.setdefault('views', {}); org = {}
    for n, (x0, x1) in zip(['front', 'side', 'back', 'wpn'], t['x']):
        c = im.crop((max(0, x0 - 4), 0, min(im.width, x1 + 4), im.height)); bb = c.getbbox(); c = c.crop(bb)
        org[n] = (max(0, x0 - 4) + bb[0], bb[1]); c.save(os.path.join(HERE, 'src', 'hero', '%s-%s.webp' % (k, n)), quality=92)
        if n != 'wpn': V.setdefault(n, {})['hand'] = [t['hand'][n][0] - org[n][0], t['hand'][n][1] - org[n][1]]
        else: P['grip'] = [t['grip'][0] - org[n][0], t['grip'][1] - org[n][1]]
        if n == 'front': P['h'] = round(96 * c.height / 366)
    for n, o in t.get('views', {}).items(): V[n].update(o)
    for key in ('idle_ang', 'atk', 'wscale'):
        if key in t: P[key] = t[key]
    PL[k] = P; print(k, P)
json.dump(PL, open(PP, 'w'), indent=1, ensure_ascii=False)

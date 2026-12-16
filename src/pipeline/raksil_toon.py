"""「그 시절 오락실」 병맛 만화 쇼츠 — 동전 아재 (BK 12/15 23:32 '오락실 쇼츠 병맛 만화 심사숙고해서 만들어 주세요').

대본: project-files 5raksil-toon/그시절오락실-병맛-대본-1215/v2-비평-최종3편.md (비평 루프를 거친 최종 3편).
  1 이어하기 10초 (피하기 게임) · 2 회사라며 (탑 쌓기 49→50층) · 3 아저씨 그거 쉬운데요 (탑 쌓기 첫 블록에 끝)
공통: 장면 3개(상황 → 실제 게임 → 반전), 반전은 화면 60% 이상·1.2초 이상 멈춤 + 바로 앞 정적, 대사 한 줄 8음절 안팎,
오락기 간판 '5락실'(주소 아님), 실제 게임은 오락기 화면 안에만(분할 화면 없음), 끝 외침 "당장 오락실로 와! 프로필 링크!".
그림: 동전 아재 표정 컷 6장(media/raksil_toon/ajae, BK 고정 모습 빨간 조끼) + 코드로 그린 오락실·소품. AI 영상 없음.
숫자는 실제 녹화 그대로(피하기 0.1초, 탑 0층·50층).

만드는 순서 (일레븐랩스 키는 GitHub 에만 있음):
  1) 이 컨테이너: python -m pipeline.raksil_toon render <편> <녹화 폴더>  → media/raksil_toon/ep<편>.mp4(그림만) + ep<편>-sfx.wav + ep<편>.json(대사 시각)
  2) GitHub(raksil-voice-shorts, 입력 toon=<편>): python -m pipeline.raksil_toon publish <편> → 목소리 입혀 비공개 업로드
  미리보기(로컬 목소리): python -m pipeline.raksil_toon preview <편>
"""
from __future__ import annotations

import json
import re
import math
import os
import pathlib
import random
import sys

from . import raksil_voice as v

W, H, FPS, SR = 1080, 1920, 30, 44100
ROOT = pathlib.Path("media/raksil_toon")
AJAE = ROOT / "ajae"
SHOUT = "당장 오락실로 와! 프로필 링크!"
SHOUT_CAP = ["당장 5락실로 와!", "프로필 링크 ▶"]
PIN = "여러분의 오락실 추억 한 줄 남겨 주세요"
PINS = {8: "몇 개 예상했어요? 여러분 월급은 오락실에 몇 개 가요?"}
# 목소리 (일레븐랩스). 비거나 못 쓰면 대표 목소리 + 음높이로 대신함
VOICES = {
    "uncle": {"id": "IAETYMYM3nJvjnlkVTKI", "pitch": -2.0},      # 동전 아재: 걸걸한 아저씨 (후보 Deoksu)
    "wife": {"id": "EXAVITQu4vr4xnSDxMaL", "pitch": 3.0, "phone": True},   # 아내: 전화 소리
    "kid": {"id": "", "pitch": 5.0},                              # 초딩: 대표 목소리 음 올림(건조하게)
    "arcade": {"id": "", "pitch": -1.0, "robot": True},           # 오락기 안내음
}
SCR = (300, 300, 780, 1020)      # 오락기 화면 (세로 2:3)


# ---------- 그림 도구 ----------
_cache: dict = {}


def _font(n: int, jua: bool = False):
    return v._font(n, jua)


# 허리 주머니의 동전 자리(그림 좌표). 1편('동전이 없다')에서는 빈 주머니로 덮는다 (감독관 1편 5번)
POCKET = {"sly": (50, 610, 210, 660), "shock": (584, 608, 672, 664), "cheer": (618, 552, 726, 604),
          "focus": (40, 552, 138, 604), "cry": (552, 545, 626, 586), "blank": (428, 594, 550, 636)}


def _ajae(name: str, empty: bool = False):
    key = name + ("~" if empty else "")
    if key not in _cache:
        from PIL import Image, ImageDraw
        a = Image.open(AJAE / f"{name}.png").convert("RGBA")
        if empty and name in POCKET:
            x0, y0, x1, y1 = POCKET[name]
            ImageDraw.Draw(a).rounded_rectangle([x0, y0, x1, y1], 10, fill=(112, 82, 46, 255), outline=(30, 20, 10, 255), width=4)
        _cache[key] = a
    return _cache[key]


def cam(im, z: float, cx: float = 540, cy: float = 640):
    """카메라로 오락기를 확대 (화면만 따로 붙이지 않음: 틀과 간판이 테두리에 남음, 감독관 1편 6번)."""
    from PIL import Image
    w, h = W / z, H / z
    x0 = max(0, min(W - w, cx - w / 2)); y0 = max(0, min(H - h, cy - h / 2))
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W, H), Image.LANCZOS)


def flash(im, a: float):
    from PIL import Image
    if a > 0:
        im.paste(Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), min(1.0, a)))


def background():
    """오락실 안: 어두운 벽 + 네온 줄 + 뒤쪽 오락기 그림자 + 오락기(간판 '5락실')."""
    if "bg" in _cache:
        return _cache["bg"].copy()
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new("RGB", (W, H), (18, 10, 30)); d = ImageDraw.Draw(im)
    for y in range(0, H, 8):
        k = y / H
        d.rectangle([0, y, W, y + 8], fill=(int(24 + 20 * k), int(12 + 6 * k), int(40 - 10 * k)))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for x0, c in ((-60, (60, 220, 255, 120)), (900, (255, 80, 190, 120))):   # 뒤쪽 다른 오락기 불빛
        g.rounded_rectangle([x0, 380, x0 + 240, 1150], 30, fill=c)
    g.rectangle([0, 1180, W, 1200], fill=(255, 60, 170, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(40)); im.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(im)
    # 오락기 몸통
    d.polygon([(210, 70), (870, 70), (900, 1260), (180, 1260)], fill=(140, 24, 40))
    d.polygon([(240, 100), (840, 100), (860, 1240), (220, 1240)], fill=(178, 34, 52))
    # 간판 '5락실'
    sign = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sign)
    sd.rounded_rectangle([250, 110, 830, 260], 26, fill=(20, 8, 30, 255), outline=(255, 214, 64, 255), width=8)
    sg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sg).text((540, 186), "5락실", font=_font(120), fill=(255, 70, 180, 255), anchor="mm")
    sign.alpha_composite(sg.filter(ImageFilter.GaussianBlur(14)))
    ImageDraw.Draw(sign).text((540, 186), "5락실", font=_font(120), fill=(255, 225, 245, 255), anchor="mm",
                              stroke_width=4, stroke_fill=(255, 70, 180, 255))
    im.paste(sign, (0, 0), sign)
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = SCR
    d.rounded_rectangle([x0 - 30, y0 - 30, x1 + 30, y1 + 30], 30, fill=(10, 8, 14))
    d.rounded_rectangle([200, 1080, 880, 1240], 20, fill=(40, 30, 50), outline=(90, 70, 100), width=6)   # 조작판
    _cache["bg"] = im
    return im.copy()


def screen_img(kind: str, t: float, data: dict):
    """오락기 화면 내용 (세로 480x720). kind: game / countdown / continue / blank."""
    from PIL import Image, ImageDraw
    sw, sh = SCR[2] - SCR[0], SCR[3] - SCR[1]
    if kind == "game":
        idx = data["frame"] if "frame" in data else data["f0"] + int(t * FPS)
        fr = data["rec"] / f"f{min(data['n'] - 1, max(0, int(idx))):05d}.jpg"
        g = Image.open(fr).convert("RGB")
        gw, gh = g.size
        ch = int(gw * sh / sw)
        top = max(0, min(gh - ch, int(data.get("cy", 0.5) * gh - ch / 2)))
        g = g.crop((0, top, gw, top + ch)).resize((sw, sh))
        if data.get("over"):   # 실패가 소리 없이 읽히게: 화면 안 큰 빨간 GAME OVER
            d = ImageDraw.Draw(g)
            oy = int(data.get("over_y", 90))
            d.rectangle([0, oy, sw, oy + 220], fill=(0, 0, 0))
            _fit(d, "GAME", sw / 2, oy + 65, int(sw * 0.8), 120, (255, 50, 50))
            _fit(d, "OVER", sw / 2, oy + 165, int(sw * 0.8), 120, (255, 50, 50))
        return g
    im = Image.new("RGB", (sw, sh), (4, 4, 16)); d = ImageDraw.Draw(im)
    for y in range(0, sh, 4):
        d.line([0, y, sw, y], fill=(0, 0, 0))
    if kind == "countdown":
        blink = int(t * 6) % 2 == 0
        if blink or data.get("steady"):
            _fit(d, "CONTINUE?", sw / 2, 150, int(sw * 0.85), 74, (255, 214, 64))
        d.text((sw / 2, 420), str(data["n"]), font=_font(360), fill=(255, 230, 90), anchor="mm",
               stroke_width=10, stroke_fill=(120, 40, 0))
        if not data.get("nocoin"):
          d.text((sw / 2, 640), "INSERT COIN", font=_font(44), fill=(255, 120, 120) if blink else (120, 60, 60), anchor="mm")
    elif kind == "continue":
        c = (255, 214, 64) if int(t * 10) % 2 else (255, 255, 255)
        _fit(d, "CONTINUE!", sw / 2, sh / 2, int(sw * 0.85), 96, c, (150, 40, 0))
    return im


def _fit(d, text, x, y, maxw, size, fill, stroke=(0, 0, 0)):
    """글자가 틀에 잘리지 않게 폭 안으로 줄임 (감독관 1편 2번 ':ONTINUE')."""
    while size > 20 and d.textlength(text, font=_font(size)) + 2 * max(4, size // 14) > maxw:
        size -= 4
    d.text((x, y), text, font=_font(size), fill=fill, anchor="mm", stroke_width=max(4, size // 14), stroke_fill=stroke)


def put_screen(im, scr, scale: float = 1.0, cy: int | None = None, shake: float = 0.0):
    """화면을 오락기 자리(scale 1) 또는 크게(scale>1, 화면 가운데로) 붙임."""
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = SCR
    w, h = int((x1 - x0) * scale), int((y1 - y0) * scale)
    cx = 540 + random.uniform(-shake, shake)
    cyy = (cy if cy is not None else (y0 + y1) / 2) + random.uniform(-shake, shake)
    if scale > 1.01:
        dim = Image.new("RGBA", (W, H), (0, 0, 0, 150)); im.paste(dim, (0, 0), dim)
        ImageDraw.Draw(im).rounded_rectangle([cx - w / 2 - 24, cyy - h / 2 - 24, cx + w / 2 + 24, cyy + h / 2 + 24], 34, fill=(10, 8, 14))
    s = scr.resize((w, h))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w, h], int(24 * scale), fill=255)
    im.paste(s, (int(cx - w / 2), int(cyy - h / 2)), m)


def put_ajae(im, name: str, width: int = 900, x: int = 540, bottom: int = H + 40, flip: bool = False,
             shake: float = 0.0, squash: float = 0.0, dy: float = 0.0, empty: bool = False):
    from PIL import Image
    a = _ajae(name, empty)
    if flip:
        a = a.transpose(Image.FLIP_LEFT_RIGHT)
    sc = width / a.width
    w, h = int(a.width * sc * (1 + squash)), int(a.height * sc * (1 - squash))
    a = a.resize((w, h))
    im.paste(a, (int(x - w / 2 + random.uniform(-shake, shake)), int(bottom - h + dy + random.uniform(-shake, shake))), a)


CAP_STYLE = [""]   # 편 형식별 자막 모양: "" 기본 / news 뉴스 자막바 / doc 다큐 자막 (BK 12/16 '형식은 반복하지 않고')


def big_text(im, text: str, y: int, color=(255, 230, 60), width: int = 860, max_size: int = 190, stroke=(20, 8, 0)):
    """큰 자막: 화면 폭 70% 이상(감독관 점검표), 굵은 테두리."""
    from PIL import ImageDraw
    if CAP_STYLE[0] == "news" and 900 < y < 1600:
        return news_bar(im, text, y)
    if CAP_STYLE[0] == "doc" and 900 < y < 1600:
        return doc_sub(im, text, y)
    d = ImageDraw.Draw(im)
    size = max_size
    while size > 60 and d.textlength(text, font=_font(size)) > width:
        size -= 6
    d.text((540, y), text, font=_font(size), fill=color, anchor="mm", stroke_width=max(8, size // 11), stroke_fill=stroke)


def bubble(im, text: str, x: int, y: int, tail: tuple[int, int] | None = None, size: int = 62, kid: bool = False):
    """말풍선. 꼬리 밑변은 꼬리 방향에 직각(옆을 가리켜도 굵게 보임). kid=True 는 사탕과 같은 분홍 테두리(초딩 말)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    f = _font(size, True)
    tw = d.textlength(text, font=f)
    rx, ry = tw / 2 + 44, size * 0.9
    line = (255, 80, 140) if kid else (20, 20, 20)
    if tail:
        a = math.atan2((tail[1] - y) / ry, (tail[0] - x) / rx)
        bx, by = x + math.cos(a) * rx * 0.8, y + math.sin(a) * ry * 0.8
        px, py = -math.sin(a) * 48, math.cos(a) * 48
        d.polygon([(bx + px, by + py), tail, (bx - px, by - py)], fill=(255, 255, 255), outline=line, width=8)
    d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=(255, 255, 255), outline=line, width=10 if kid else 6)
    d.text((x, y), text, font=f, fill=(20, 20, 20), anchor="mm")


def coin(im, x, y, r, spin: float = 0.0, sparkle: bool = False):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    rx = max(6, r * abs(math.cos(spin)))
    d.ellipse([x - rx, y - r, x + rx, y + r], fill=(214, 216, 222), outline=(110, 112, 120), width=max(3, r // 14))
    if rx > r * 0.5:
        d.text((x, y), "100", font=_font(int(r * 0.7)), fill=(110, 114, 120), anchor="mm")
    if sparkle:
        for k in range(4):
            a = k * math.pi / 2 + 0.6
            sx, sy = x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5
            s = r * 0.35
            d.polygon([(sx, sy - s), (sx + s * 0.25, sy), (sx, sy + s), (sx - s * 0.25, sy)], fill=(255, 250, 200))
            d.polygon([(sx - s, sy), (sx, sy - s * 0.25), (sx + s, sy), (sx, sy + s * 0.25)], fill=(255, 250, 200))


def end_card(im, t: float, empty: bool = False, face: str = "cheer", drop: int = 0):
    """끝 외침: 환호 컷 + 두 줄 자막 (끝 0.3초는 render 가 첫 프레임 구도로 섞음)."""
    if face:   # face=None 이면 장면은 그대로 두고 자막만 (7편: 기다리는 장면이 반복까지 이어지게)
        put_ajae(im, face, 960, bottom=H + 30 + drop, dy=-abs(math.sin(t * 9)) * 30, shake=4, empty=empty)
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    big_text(im, SHOUT_CAP[0], 1130, color=(255, 255, 255), width=900, max_size=130)
    f = _font(110)
    row = SHOUT_CAP[1].rstrip("▶").strip()
    w = d.textlength(row, font=f) + 100
    x0 = 540 - w / 2
    d.text((x0, 1280), row, font=f, fill=(255, 230, 60), anchor="lm", stroke_width=11, stroke_fill=(20, 8, 0))
    tx = x0 + w - 70
    d.polygon([(tx, 1240), (tx + 70, 1280), (tx, 1320)], fill=(255, 60, 60), outline=(20, 8, 0), width=8)


# ---------- 편 ----------
def pocket_out(im, t: float, x: int = 250, y: int = 1310):
    """뒤집어 든 빈 주머니(화면 높이 60% 자리, 크게) + 입구에서만 떨어지는 먼지."""
    from PIL import Image, ImageDraw, ImageFilter
    d = ImageDraw.Draw(im)
    sw = math.sin(t * 22) * 18
    pts = [(x - 150 + sw, y - 170), (x + 150 + sw, y - 170), (x + 120, y + 130), (x - 120, y + 130)]
    d.polygon(pts, fill=(246, 242, 232), outline=(30, 30, 30), width=8)
    for k in range(6):   # 바느질 선
        yy = y - 140 + k * 45
        d.line([x - 125 + sw * (1 - k / 6), yy, x + 125 + sw * (1 - k / 6), yy], fill=(200, 190, 175), width=4)
    d.rectangle([x - 170 + sw, y - 210, x + 170 + sw, y - 165], fill=(112, 82, 46), outline=(30, 30, 30), width=6)   # 허리띠 쪽
    fog = Image.new("RGBA", (W, H), (0, 0, 0, 0)); fd = ImageDraw.Draw(fog)
    for n in range(10):   # 먼지: 주머니 입구(아래)에서만 아래로
        q = ((t * 1.6) + n / 10) % 1.0
        r = 18 + 40 * q
        fd.ellipse([x - 60 + (n * 29) % 120 - r, y + 140 + q * 330 - r, x - 60 + (n * 29) % 120 + r, y + 140 + q * 330 + r],
                   fill=(190, 185, 175, int(230 * (1 - q))))
    fog = fog.filter(ImageFilter.GaussianBlur(5)); im.paste(fog, (0, 0), fog)


def ep1(t: float, R: dict):
    """이어하기 10초 (10.7초). 감독관 2회 반영: 빈 주머니 크게, INSERT COIN 겹침 없앰, 콧수염 동전, 정적 0.4초, 게임 0.45초 슬로."""
    im = background()
    E = dict(empty=True)
    if t < 1.4:
        put_screen(im, screen_img("countdown", t, {"n": 9, "nocoin": True}))
        put_ajae(im, "shock", 940, x=640, shake=10 + 8 * math.sin(t * 30), **E)
        if t > 0.3:
            pocket_out(im, t)
        big_text(im, "동전 어딨어!!", 990)
    elif t < 2.6:
        n = 8 - int((t - 1.4) / 0.24)
        put_screen(im, screen_img("countdown", t, {"n": max(4, n), "nocoin": True}), shake=6 + (t - 1.4) * 10)
        if t < 1.9:
            put_ajae(im, "shock", 940, flip=int(t * 8) % 2 == 1, shake=12 + (t - 1.4) * 14, **E)
        else:   # 얼굴 확대 컷
            put_ajae(im, "shock", 1500, bottom=H + 380, shake=10, **E)
        big_text(im, "동전 어딨어!!", 990)
    elif t < 3.4:
        z = 1.0 + (t - 2.6) * 0.5
        put_screen(im, screen_img("countdown", t, {"n": 3, "steady": True}))
        put_ajae(im, "shock", int(940 * z), bottom=H + 40 + int((z - 1) * 300), **E)
    elif t < 4.8:
        put_screen(im, screen_img("countdown", t, {"n": 2 if t < 4.1 else 1, "steady": True, "nocoin": True}))
        put_ajae(im, "sly", 900, **E)
        p = min(1.0, (t - 3.4) / 0.35)
        # 콧수염 한가운데(약 704,1515)에서 '쑥' → 얼굴 오른쪽에 화면 폭 30% 크기로
        coin(im, int(704 + 96 * p), int(1515 - 135 * p), int(18 + 152 * p), spin=t * 3 if p >= 1 else 0, sparkle=p >= 1)
        big_text(im, "수염 비상금", 990, color=(255, 255, 255))
    elif t < 5.4:
        put_screen(im, screen_img("countdown" if t < 5.2 else "continue", t, {"n": 1, "steady": True, "nocoin": True}))
        put_ajae(im, "sly", 900, **E)
        p = min(1.0, (t - 4.8) / 0.35)
        from PIL import ImageDraw
        d = ImageDraw.Draw(im)
        sx, sy, ex, ey = 800, 1380, 540, 960
        for k in range(10):   # 굵은 궤적
            q = p * k / 10
            x, y = sx + (ex - sx) * q, sy + (ey - sy) * q - math.sin(q * math.pi) * 200
            d.ellipse([x - 26, y - 26, x + 26, y + 26], fill=(255, 230, 90))
        if p < 1:
            x, y = sx + (ex - sx) * p, sy + (ey - sy) * p - math.sin(p * math.pi) * 200
            coin(im, int(x), int(y), int(170 - 110 * p), spin=t * 14)
        else:
            big_text(im, "철컥!", 1150, color=(255, 255, 255), max_size=200, width=520)
    elif t < 5.9:
        put_screen(im, screen_img("continue", t, {}))
        k = (t - 5.4) / 0.5
        put_ajae(im, "cheer", 940, dy=-math.sin(min(1, k * 2) * math.pi) * 160, squash=0.08 * math.sin(k * 12), **E)
        big_text(im, "살았다!!", 1000, color=(255, 230, 60))
    elif t < 7.7:
        gt = t - 5.9
        slow = 0.45   # 실제 0.1초(3프레임)를 0.45초 슬로로: 무슨 게임인지 보이게 (자막은 실제 0.1초)
        fr = min(3.0, gt / slow * 3) if gt < slow else 3.0
        dead = gt >= slow
        put_ajae(im, "focus", 900, **E)
        put_screen(im, screen_img("game", 0, {**R["d1"], "frame": fr, "over": gt >= slow + 0.1}))
        im = cam(im, 1.6, cy=650)
        if dead:
            dt = gt - slow
            flash(im, 1.0 - dt / 0.15)
            if dt < 0.35:
                im = cam(im, 1.0 + 0.03 * math.sin(dt * 90))
        if gt >= slow + 0.2:
            big_text(im, "0.1초 컷", 1160, color=(255, 255, 255), width=900, max_size=240, stroke=(200, 0, 0))
    elif t < 9.0:
        k = (t - 7.7) / 1.3
        put_screen(im, screen_img("game", 0, {**R["d1"], "frame": 3, "over": True}))
        put_ajae(im, "cry", int(1400 + 160 * k), bottom=H + 60, shake=3, **E)   # 반전: 오열 화면 60% 이상, 1.3초
    else:   # 끝 외침: 눈물 젖은 얼굴 그대로. 끝 0.35초는 오락기가 다시 CONTINUE? 9 (첫 프레임으로 이어짐, 12/16 반복 200% 목표)
        if t > 10.35:
            put_screen(im, screen_img("countdown", t, {"n": 9, "nocoin": True, "steady": True}))
        else:
            put_screen(im, screen_img("game", 0, {**R["d1"], "frame": 3, "over": True}))
        end_card(im, t - 9.0, empty=True, face="cry")
    return im


def ep2(t: float, R: dict):
    """회사라며 (11.0초). 감독관 1회: 거짓말을 큰 자막으로, 아내 말은 전화에서 나오게, 끊는 장면 크게, 끝도 50층 유지."""
    im = background()
    g = R["t50"]
    if t < 1.3:
        put_screen(im, screen_img("game", 0, g))
        screen_tag(im, "최고 49층")
        put_ajae(im, "shock", 940, shake=6)
        phone(im, 820, 1350, t, caller=True)
        big_text(im, "여, 여보?!", 1100)
    elif t < 3.0:
        put_screen(im, screen_img("game", 0, g))
        screen_tag(im, "최고 49층")
        put_ajae(im, "focus", 920, shake=2)
        phone(im, 262, 1415, t, caller=False, small=True)   # 귀에 대고 속삭임
        big_text(im, "나 회의 중.", 1100)
    elif t < 5.0:
        put_screen(im, screen_img("game", t - 3.0, g))
        im = cam(im, 1.6, cy=650)
        if t - 3.0 >= 1.0:   # 50층 (실제 녹화 30번째 프레임)
            new_record(im, t - 4.0)
            big_text(im, "신기록!!", 1150, color=(255, 230, 60))
    elif t < 5.5:
        put_screen(im, screen_img("game", 2.0, g))
        put_ajae(im, "shock", 940)
        phone(im, 860, 1400, t, caller=False)
    elif t < 7.2:
        put_screen(im, screen_img("game", 2.0, g))
        k = min(1.0, (t - 5.5) / 0.25)
        put_ajae(im, "shock", int(1000 + 600 * k), x=470, bottom=H + 260, shake=6)   # 반전: 질린 얼굴 화면 60% 이상, 떨림
        from PIL import Image
        pale = Image.new("RGB", im.size, (225, 235, 255)); im.paste(Image.blend(im, pale, 0.28 * k))
        pk = min(1.0, (t - 5.5) / 0.12)
        phone(im, 860, 1500, t, caller=False)
        wife_says(im, "회의 중에 신기록?", 860, 1240, pop=pk)
    elif t < 8.6:
        put_screen(im, screen_img("game", 2.0, g))
        put_ajae(im, "cheer", 940, dy=-abs(math.sin((t - 7.2) * 8)) * 40)
        big_text(im, "50층이야, 여보!", 1080, color=(255, 230, 60), width=900)
    elif t < 9.3:
        put_screen(im, screen_img("game", 2.0, g))
        put_ajae(im, "blank", 940)
        phone(im, 540, 1330, t, caller=False, ended=True, big=True)
        big_text(im, "뚝.", 1000, color=(255, 255, 255), max_size=260, width=400)
    else:
        put_screen(im, screen_img("game", 2.0, g))
        if t < 10.7:
            end_card(im, t - 9.3)
        else:   # 첫 프레임 구도로 (자막 없이): 전화가 다시 울림 → 반복
            put_ajae(im, "shock", 940, shake=6)
            phone(im, 820, 1350, t, caller=True)
    return im


def screen_tag(im, text: str):
    """오락기 화면 위 덧글씨 (무엇이 걸렸는지 첫 프레임에 보이게)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([330, 560, 750, 700], 24, fill=(10, 6, 30))
    d.text((540, 630), text, font=_font(96), fill=(255, 230, 60), anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))


def wife_says(im, text: str, px: int, py: int, pop: float = 1.0):
    """아내 말: 전화기(px,py=전화 윗변)에서 튀어나오는 분홍 테두리 큰 말풍선 + '여보' 표시. pop 0→1 = 튀어나옴."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    size = 150
    while size > 80 and d.textlength(text, font=_font(size)) > 940:
        size -= 6
    f = _font(size)
    tw = d.textlength(text, font=f)
    cy = py - 60 - (py - 60 - 915) * pop
    x0, y0, x1, y1 = 540 - tw / 2 - 30, cy - size * 0.75, 540 + tw / 2 + 30, cy + size * 0.75
    d.polygon([(px - 120, y1 - 8), (px, py + 10), (px - 10, y1 - 8)], fill=(255, 255, 255), outline=(255, 80, 150))
    d.rounded_rectangle([x0, y0, x1, y1], 50, fill=(255, 255, 255), outline=(255, 80, 150), width=12)
    d.text((540, (y0 + y1) / 2), text, font=f, fill=(20, 20, 20), anchor="mm")
    d.line([(px - 112, y1 - 9), (px - 18, y1 - 9)], fill=(255, 255, 255), width=14)
    d.rounded_rectangle([x0, y0 - 80, x0 + 190, y0 - 6], 22, fill=(255, 80, 150))
    d.text((x0 + 95, y0 - 43), "여보", font=_font(56), fill=(255, 255, 255), anchor="mm")


def ep3(t: float, R: dict):
    """아저씨 그거 쉬운데요 (10.4초). 감독관 1회 반영: 연습 구간 잘라 냄, GAME OVER, 초딩이 읽히는 첫 프레임, 오열 1500px."""
    im = background()
    g = R["t1"]
    g = {**g, "over_y": 440}   # 탑 게임은 위쪽에 실제 결과 카드('탑이 무너졌어요! 0층')가 있어 아래에 띄움
    over = {**g, "frame": 92, "over": True}
    if t < 1.4:
        put_screen(im, screen_img("game", 0, {**g, "frame": 30}))
        z = 0.0 if t < 0.7 else min(1.0, (t - 0.7) / 0.2)   # 0.7초: 아재 얼굴로 확 당김
        put_ajae(im, "focus", int(920 + 260 * z), x=470, bottom=H + 40 + int(160 * z), shake=3 * z)
        candy(im, t, up=0.0 if t < 0.1 else min(1.0, (t - 0.1) / 0.2))
        bubble(im, "그거 쉬운데요?", 470, 1080, (880, 1150), size=92, kid=True)
        big_text(im, "0층의 비밀", 780, width=900)
    elif t < 3.0:
        put_screen(im, screen_img("game", 0, {**g, "frame": 30}))
        k = (t - 1.4)
        put_ajae(im, "sly", 900, x=470, flip=True, dy=math.sin(k * 20) * 10 if k > 0.6 else 0)
        candy(im, t, wobble=2.1 < t < 2.6)
        bubble(im, "꼬마야. 잘 봐라.", 480, 1060, (440, 1220), size=92)
    elif t < 4.6:
        gt = t - 3.0
        if gt < 0.85:   # 첫 블록: 좌우로 흔들리다 바닥판 밖으로 빗나가 떨어짐 (실제 게임 화면 위에 같은 블록 그림)
            sc = screen_img("game", 0, {**g, "frame": 30})
            miss_block(sc, gt)
        else:           # 실제 녹화: 탑이 무너졌어요! 0층 카드
            sc = screen_img("game", 0, {**g, "frame": 58, "over": gt >= 0.9})   # 큰 '0층'과 겹치지 않게 결과 카드는 다음 컷부터
        put_screen(im, sc)
        im = cam(im, 1.6, cy=650)
        if 0.55 <= gt < 0.75:
            im = cam(im, 1.0 + 0.03 * math.sin(gt * 90))
        if gt >= 1.0:
            big_text(im, "0층", 860, color=(255, 50, 50), max_size=560, width=820)
    elif t < 6.8:
        put_screen(im, screen_img("game", 0, over))
        put_ajae(im, "blank", 920, x=470, shake=2.5)   # 굳음: 미세하게 떨림 + 땀방울
        from PIL import ImageDraw
        d = ImageDraw.Draw(im)
        dy = (t * 120) % 60
        d.polygon([(610, 1210 + dy), (585, 1260 + dy), (635, 1260 + dy)], fill=(150, 210, 255), outline=(20, 40, 80))
        d.ellipse([585, 1240 + dy, 635, 1290 + dy], fill=(150, 210, 255), outline=(20, 40, 80), width=3)
        candy(im, t, wobble=5.2 <= t < 6.4)
        if 5.2 <= t < 6.4:
            bubble(im, "제 동생 30층 가요.", 450, 1080, (880, 1150), size=80, kid=True)
    elif t < 8.8:
        from PIL import Image
        dim = Image.new("RGBA", (W, H), (8, 4, 16, 235)); im.paste(dim, (0, 0), dim)   # 뒤 간판·카드 글자가 비치지 않게
        put_ajae(im, "cry", 1830, x=560, bottom=H - 10, shake=5)    # 반전: 오열 높이 1500px, 머리 y≈400, 2초
        candy(im, t, wobble=True)
        big_text(im, "동생 5살", 290, color=(255, 255, 255), max_size=250, width=900)
        if 7.7 <= t < 8.75:   # 중간 구독 한 줄 (BK 12/11: 1초 목소리+자막, 끝 카드 없이)
            big_text(im, "구독해 줘ㅠㅠ", 1420, color=(255, 230, 60), width=880, max_size=240, stroke=(200, 0, 40))
    else:   # 끝 0.3초는 오락기가 첫 장면(새 판)으로 돌아가 처음과 이어짐 (12/16 반복 200% 목표)
        put_screen(im, screen_img("game", 0, {**g, "frame": 30} if t > 10.1 else over))
        end_card(im, t - 8.8, drop=180)   # 자막이 얼굴을 덮지 않게 아재를 내림
    return im


def miss_block(sc, gt: float):
    """오락기 화면(480x720) 위 블록: 0~0.35초 좌우로 흔들림 → 놓으면 바닥판 오른쪽 끝에 걸려 기울며 아래로 떨어짐."""
    from PIL import Image, ImageDraw
    k = 0.444   # 녹화(1080x1920, 위 54px 잘림) → 화면 비율
    bw, bh = 300, 110
    if gt < 0.35:
        cx, cy, ang = 540 + math.sin(gt * 14) * 330, 900, 0.0
    else:
        q = gt - 0.35
        cx = 700 + 330 * min(1.0, q / 0.2) + 120 * max(0.0, q - 0.2)   # 바닥판(200~830) 오른쪽 끝 밖으로
        cy = 900 + 2600 * q * q + 300 * q
        ang = -min(80.0, max(0.0, q - 0.12) * 260)
    blk = Image.new("RGBA", (int(bw * k) + 8, int(bh * k) + 8), (0, 0, 0, 0))
    ImageDraw.Draw(blk).rounded_rectangle([2, 2, int(bw * k) + 4, int(bh * k) + 4], 6, fill=(126, 220, 206, 255), outline=(30, 90, 90, 255), width=3)
    blk = blk.rotate(ang, expand=True)
    sc.paste(blk, (int(cx * k - blk.width / 2), int((cy - 54) * k - blk.height / 2)), blk)


def phone(im, x, y, t, caller=True, small=False, ended=False, big=False):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    s = 0.6 if small else 1.6 if big else 1.0
    jx = math.sin(t * 70) * 10 * s if caller else 0
    w, h = 300 * s, 520 * s
    d.rounded_rectangle([x - w / 2 + jx, y - h / 2, x + w / 2 + jx, y + h / 2], int(40 * s), fill=(30, 30, 40), outline=(10, 10, 10), width=8)
    d.rounded_rectangle([x - w / 2 + 18 * s + jx, y - h / 2 + 40 * s, x + w / 2 - 18 * s + jx, y + h / 2 - 40 * s], int(20 * s),
                        fill=(40, 50, 90) if not ended else (200, 40, 40))
    d.text((x + jx, y - 80 * s), "통화 종료" if ended else "여보", font=_font(int(66 * s)), fill=(255, 255, 255), anchor="mm")
    if not ended:   # 하트 (글꼴에 ♥ 없음)
        hx, hy, r = x + jx, y + 20 * s, 26 * s
        d.ellipse([hx - 2 * r, hy - r, hx, hy + r], fill=(255, 80, 120)); d.ellipse([hx, hy - r, hx + 2 * r, hy + r], fill=(255, 80, 120))
        d.polygon([(hx - 2 * r + 2, hy + 6), (hx + 2 * r - 2, hy + 6), (hx, hy + 2.6 * r)], fill=(255, 80, 120))
    if caller:
        for k in range(3):
            a = 30 + k * 26
            d.arc([x - w / 2 - a + jx, y - h / 2 - a, x + w / 2 + a + jx, y + h / 2 + a], 300, 340, fill=(255, 255, 255), width=6)


def new_record(im, t):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    rng = random.Random(7)
    for k in range(28):   # 폭죽
        a = rng.uniform(0, 2 * math.pi); r = 80 + t * rng.uniform(300, 700)
        x, y = 540 + math.cos(a) * r, 1000 + math.sin(a) * r
        c = [(255, 230, 60), (255, 80, 180), (80, 230, 255), (120, 255, 140)][k % 4]
        d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=c)
    col = [(255, 230, 60), (255, 120, 200), (120, 240, 255)][int(t * 10) % 3]
    d.text((540, 975), "NEW RECORD!!", font=_font(130), fill=col, anchor="mm", stroke_width=10, stroke_fill=(40, 0, 40))


def candy(im, t, up: float = 1.0, wobble: bool = False):
    """초딩 = 오른쪽 아래에서 올라오는 막대사탕 (사람은 안 그림)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    ang = math.sin(t * 18) * 0.12 if wobble else 0.0
    bx, by = 960, 1960 - 520 * up
    hx, hy = bx + math.sin(ang) * 300, by - math.cos(ang) * 300
    d.line([bx, by + 200, hx, hy], fill=(250, 250, 250), width=22)
    for k, c in enumerate([(255, 80, 140), (255, 255, 255), (255, 80, 140), (255, 255, 255)]):
        r = 110 - k * 26
        d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=c, outline=(20, 20, 20) if k == 0 else None, width=6)


# 시간 다시 짜기 (새 t → 옛 t 구간). BK 12/16 #1 Studio: 평균 시청 약 50% → 늘어지는 앞부분을 줄여 반복 시청을 노림
REMAP = {1: [(0.0, 1.4, 0.0, 1.4), (1.4, 2.3, 1.4, 2.6), (2.3, 3.1, 2.6, 3.4), (3.1, 4.2, 3.4, 4.8),
             (4.2, 4.75, 4.8, 5.4), (4.75, 10.05, 5.4, 10.7)]}


def old_t(ep: int, t: float) -> float:
    for n0, n1, o0, o1 in REMAP.get(ep, []):
        if t < n1 or (n1, o1) == REMAP[ep][-1][1::2]:
            return o0 + (t - n0) * (o1 - o0) / (n1 - n0)
    return t


def new_t(ep: int, t: float) -> float:
    for n0, n1, o0, o1 in REMAP.get(ep, []):
        if t < o1 or o1 == REMAP[ep][-1][3]:
            return n0 + (t - o0) * (n1 - n0) / (o1 - o0)
    return t


def ep1b(t: float, R: dict):
    """2편으로 나갈 이어하기 v2 (10.05초): 앞부분을 줄이고, 동전 찾다가 시청자에게 '구독하면 동전 줘?!'(중간 구독 한 줄, BK 12/11)."""
    im = ep1(old_t(1, t), R)
    if 2.3 <= t < 3.1:
        sub_text(im, "구독! 동전 좀!!", 990, width=860)
    return im


# ---------- 새 게임 4편 (12/16 BK '공개된 다른 게임 보여주고 빠르게 홍보') ----------
EYES = {"focus": (0.40, 0.53, 0.23), "sly": (0.62, 0.80, 0.33), "blank": (0.44, 0.61, 0.21)}   # 왼눈 x, 오른눈 x, 눈 y (그림 비율)


def ajae_box(im, name: str, width: int = 900, x: int = 540, bottom: int = H + 40, rot: float = 0.0,
             flip: bool = False, shake: float = 0.0, dy: float = 0.0, glasses: bool = False):
    """아재를 기울여(rot 도, +는 왼쪽으로 기울어짐) 붙이고, glasses 면 돋보기안경을 눈에 그림."""
    from PIL import Image, ImageDraw
    a = _ajae(name).copy()
    if flip:
        a = a.transpose(Image.FLIP_LEFT_RIGHT)
    sc = width / a.width
    a = a.resize((int(a.width * sc), int(a.height * sc)))
    if glasses and name in EYES:
        lx, rx, ey = EYES[name]
        if flip:
            lx, rx = 1 - rx, 1 - lx
        lay = Image.new("RGBA", a.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay); r = a.width * 0.075
        for ex in (lx, rx):
            cx, cy = ex * a.width, ey * a.height
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(200, 235, 255, 110), outline=(30, 20, 10, 255), width=max(6, int(r / 6)))
            d.arc([cx - r * 0.6, cy - r * 0.7, cx + r * 0.2, cy - r * 0.1], 200, 290, fill=(255, 255, 255, 230), width=5)
        d.line([lx * a.width + r, ey * a.height, rx * a.width - r, ey * a.height], fill=(30, 20, 10, 255), width=max(6, int(r / 6)))
        a.alpha_composite(lay)   # 렌즈가 얼굴 위에 덮이게 (마스크로 쓰면 뒤 배경이 비쳐 선글라스처럼 보임, 감독관 4편 3번)
    if abs(rot) > 0.1:
        a = a.rotate(rot, expand=True, resample=Image.BICUBIC)
    im.paste(a, (int(x - a.width / 2 + random.uniform(-shake, shake)), int(bottom - a.height + dy + random.uniform(-shake, shake))), a)


def speed_lines(im, x: int, y: int, side: int):
    """몸 기울이는 쪽 반대편 움직임 선."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    for j in range(5):
        yy = y - 220 + j * 110
        d.line([x, yy, x + side * (140 + 40 * (j % 2)), yy - 30], fill=(255, 255, 255), width=10)


def stamp(im, text: str, x: int, y: int, size: int = 120, rot: float = -12, color=(230, 30, 40), pop: float = 1.0):
    """빨간 도장 글씨 (기울어진 테두리 상자)."""
    from PIL import Image, ImageDraw
    f = _font(size)
    tw = ImageDraw.Draw(im).textlength(text, font=f)
    s = Image.new("RGBA", (int(tw + 80), int(size * 1.6)), (0, 0, 0, 0)); d = ImageDraw.Draw(s)
    d.rounded_rectangle([6, 6, s.width - 6, s.height - 6], 22, fill=(255, 245, 235, 235), outline=color + (255,), width=12)
    d.text((s.width / 2, s.height / 2), text, font=f, fill=color + (255,), anchor="mm")
    k = 1.0 + 0.6 * (1 - min(1.0, pop))
    s = s.resize((int(s.width * k), int(s.height * k))).rotate(rot, expand=True, resample=Image.BICUBIC)
    im.paste(s, (int(x - s.width / 2), int(y - s.height / 2)), s)


def glasses_hand(im, x: float, y: float):
    """주머니에서 꺼내 드는 돋보기안경 (손에 쥔 모양)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im); r = 62
    for cx in (x - 75, x + 75):   # 쓴 안경과 같은 회색 렌즈 + 반사광, 손 도형 없음 (감독관 4편 2차 1번)
        d.ellipse([cx - r, y - r, cx + r, y + r], fill=(150, 160, 170), outline=(30, 20, 10), width=10)
        d.arc([cx - r + 18, y - r + 18, cx + r - 18, y + r - 18], 200, 250, fill=(245, 245, 250), width=8)
    d.line([x - 13, y, x + 13, y], fill=(30, 20, 10), width=10)
    d.line([x - 75 - r, y, x - 75 - r - 40, y + 70], fill=(30, 20, 10), width=9)   # 안경다리


def cobwebs(im, k: float = 1.0):
    """3시간째: 아재·오락기 위 거미줄 + 먼지 (k=진하기)."""
    from PIL import Image, ImageDraw
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    a = int(230 * k)
    for cx, cy, R in ((0, 1180, 420), (W, 1240, 400), (180, 80, 260), (W - 160, 60, 240)):
        for j in range(9):
            ang = math.pi * 2 * j / 9
            d.line([cx, cy, cx + math.cos(ang) * R, cy + math.sin(ang) * R], fill=(235, 235, 245, a), width=4)
        for ring in range(1, 6):
            rr = R * ring / 6
            pts = [(cx + math.cos(math.pi * 2 * j / 9) * rr, cy + math.sin(math.pi * 2 * j / 9) * rr) for j in range(10)]
            d.line(pts, fill=(235, 235, 245, a), width=3)
    rng = random.Random(3)
    for _ in range(120):   # 먼지
        x, y = rng.uniform(0, W), rng.uniform(300, H)
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(200, 190, 170, int(160 * k)))
    im.paste(lay, (0, 0), lay)


def kid_heads(im, t: float, r0: float, n: int = 22, cx: int = 540, cy: int = 1500, spin: float = 0.4, size: int = 70):
    """초딩 머리(동그라미 얼굴 + 점 눈)가 아재 둘레로 둘러쌈. r0 = 원 반지름."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    for j in range(n):
        a = math.pi * 2 * j / n + t * spin
        x, y = cx + math.cos(a) * r0, cy + math.sin(a) * r0 * 0.75
        if not (-120 < x < W + 120 and -120 < y < H + 120):
            continue
        s = size * (0.85 + 0.3 * ((j * 7) % 5) / 5)
        d.ellipse([x - s, y - s, x + s, y + s], fill=(255, 214, 170), outline=(20, 20, 20), width=6)
        d.pieslice([x - s, y - s, x + s, y + s * 0.2], 180, 360, fill=(40, 30, 30))   # 머리카락
        for ex in (-0.35, 0.35):
            d.ellipse([x + ex * s - 9, y + s * 0.1 - 9, x + ex * s + 9, y + s * 0.1 + 9], fill=(20, 20, 20))
        d.arc([x - s * 0.3, y + s * 0.25, x + s * 0.3, y + s * 0.6], 20, 160, fill=(20, 20, 20), width=5)


def clock_tag(im, text: str, y: int = 1150, color=(255, 255, 255)):
    """시계 아이콘 + 글씨 (몇 시간째)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    f = _font(110); tw = d.textlength(text, font=f)
    x0 = 540 - (tw + 140) / 2
    d.ellipse([x0, y - 60, x0 + 120, y + 60], fill=(255, 255, 255), outline=(20, 20, 20), width=8)
    d.line([x0 + 60, y, x0 + 60, y - 42], fill=(20, 20, 20), width=8); d.line([x0 + 60, y, x0 + 92, y + 12], fill=(20, 20, 20), width=8)
    d.text((x0 + 140, y), text, font=f, fill=color, anchor="lm", stroke_width=10, stroke_fill=(20, 8, 0))


def sub_text(im, text: str, y: int = 990, width: int = 820):
    """중간 구독 한 줄 자막 (BK 12/11: 약 1초, 끝 카드 없이). '구독'만 빨강(DIRECTION 2-0), 나머지 흰색, 오른쪽 버튼 줄 피함."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    size = 190
    while size > 60 and d.textlength(text, font=_font(size)) > width:
        size -= 6
    f = _font(size); sw = max(8, size // 11)
    x = 520 - d.textlength(text, font=f) / 2
    i = text.find("구독")
    parts = [(text, (255, 255, 255))] if i < 0 else [(text[:i], (255, 255, 255)), ("구독", (255, 50, 50)), (text[i + 2:], (255, 255, 255))]
    for seg, col in parts:
        if seg:
            d.text((x, y), seg, font=f, fill=col, anchor="lm", stroke_width=sw, stroke_fill=(20, 8, 0))
            x += d.textlength(seg, font=f)


def counter_screen(R, secs: float, frozen: bool = False, label: str = ""):
    """반응속도: 실제 녹화 '지금!' 화면 위에 큰 초시계."""
    from PIL import ImageDraw
    sc = screen_img("game", 0, {**R["rx"], "frame": 120})
    d = ImageDraw.Draw(sc); sw = sc.width
    d.rounded_rectangle([20, 520, sw - 20, 690], 26, fill=(0, 0, 0))
    _fit(d, label or f"{secs:0.2f}초", sw / 2, 605, int(sw * 0.86), 150, (255, 80, 80) if frozen else (255, 255, 255))
    return sc


def ep4(t: float, R: dict, hold=None):
    """반응속도 측정 — 노안 (10.0초). 비평 v1 반영: 첫 프레임부터 초록 '지금!' + 초가 흐름, 안경, 끝은 부정(음흉)."""
    if t >= 9.7:   # 반복 앞 0.3초는 카운터 0.00 고정 (되감기 안 보이게)
        return ep4(t - 9.7, R, hold=0.0)
    im = background()
    if t < 3.3:
        put_screen(im, counter_screen(R, t if hold is None else hold))
    else:
        put_screen(im, counter_screen(R, 3.28, frozen=True))
    if t < 1.0:
        ajae_box(im, "focus", 860, x=600, bottom=H + 60, rot=-10)
        big_text(im, "0.1초라더니", 1190, width=820)
    elif t < 2.3:
        k = min(1.0, (t - 1.0) / 0.4)
        ajae_box(im, "focus", int(860 - 160 * k), x=int(600 + 70 * k), bottom=H + 60, rot=-10 - 12 * k, shake=2)
        big_text(im, "글씨가 안 보임", 1190, width=860)
    elif t < 3.3:
        ajae_box(im, "sly", 900, x=560, bottom=H + 30)
        q = min(1.0, (t - 2.3) / 0.35)
        glasses_hand(im, 360 + 100 * q, 1480 - 220 * q)
        sub_text(im, "구독 버튼만 보여!", 1150)
    elif t < 3.6:   # 쾅! 버튼 누르는 손 먼저 (감독관 4편 2번)
        ajae_box(im, "focus", 900, x=540, bottom=H + 40, glasses=True, shake=14)
        flash(im, 0.7 - (t - 3.3) * 2)
    elif t < 4.6:
        k = t - 3.6
        ajae_box(im, "focus", 900, x=540, bottom=H + 40, glasses=True)
        im = cam(im, 1.35, cy=680)
        stamp(im, "할아버지 기록", 540, 1560, 120, pop=k / 0.15)
    elif t < 4.9:
        ajae_box(im, "focus", 900, x=540, bottom=H + 40, glasses=True)
        stamp(im, "할아버지 기록", 540, 1250, 100)
    elif t < 6.2:
        ajae_box(im, "sly", 900, x=560, bottom=H + 30, glasses=True, dy=-abs(math.sin(t * 4)) * 8)
        big_text(im, "안경 빼면 0.1초", 1180, width=820)
    elif t < 7.5:   # 몰래 숫자 고침 → 들킴 (감독관 4편 1번: 2.6초 같은 컷 깨기)
        fake = t < 6.9
        put_screen(im, counter_screen(R, 0.10 if fake else 3.28, frozen=not fake))
        ajae_box(im, "sly" if fake else "shock", 900, x=560, bottom=H + 30, glasses=fake, shake=0 if fake else 8)
        if fake:
            im = cam(im, 1.15 + 0.3 * (t - 6.2), cy=760)
            big_text(im, "몰래 고치는 중", 1460, width=820)
        else:
            stamp(im, "들킴", 540, 1060, 150, pop=(t - 6.9) / 0.12)
    else:
        end_card(im, t - 7.5, drop=150)
        im = cam(im, 1.0 + 0.12 * (t - 7.5) / 2.2, cy=900)   # 2.2초 같은 포즈 → 천천히 다가감
    return im


def ep5(t: float, R: dict):
    """별빛 요격대 — 몸으로 피하는 아재 (10.0초). 비행기는 자동 발사(봇 녹화), 아재는 몸만 기울임."""
    if t >= 9.7:
        return ep5(t - 9.7, R)
    im = background()
    # 녹화(240장)는 늘 앞으로만: 장면이 바뀌는 3.8·6.6초에 다른 구간으로 건너뜀 (감독관 5편 2차 1번: 거꾸로 재생 금지)
    f0 = t * FPS if t < 3.8 else 114 + (t - 3.8) * FPS if t < 6.6 else 146 + (t - 6.6) * FPS   # 앞부분(호기심)은 200~ 구간
    g = {**R["sl"], "frame": min(239, int(f0))}
    put_screen(im, screen_img("game", t, g))
    if t < 1.0:
        ajae_box(im, "focus", 860, x=320, bottom=H + 120, rot=28 + 4 * math.sin(t * 12))
        speed_lines(im, 700, 1500, 1)
        big_text(im, "몸으로 피하는 중", 1180, width=820)
    elif t < 1.8:
        ajae_box(im, "focus", 860, x=780, bottom=H + 120, rot=-34 + 4 * math.sin(t * 12))
        speed_lines(im, 380, 1500, -1)
        big_text(im, "몸으로 피하는 중", 1180, width=820)
    elif t < 3.3:
        r = 40 + 12 * min(1.0, (t - 1.8) / 0.5) + 6 * math.sin(t * 20)
        ajae_box(im, "focus", 860, x=260, bottom=H + 160, rot=r, shake=4)
        speed_lines(im, 640, 1450, 1)
        if t >= 2.4:
            sub_text(im, "구독! 넘어진다!", 1180)
    elif t < 3.8:
        q = (t - 3.3) / 0.5
        ajae_box(im, "shock", 860, x=int(340 - 500 * q), bottom=int(H + 40 + 500 * q * q), rot=45 + 60 * q)
    elif t < 6.6:
        if t < 4.3:   # 먼지
            from PIL import ImageDraw
            d = ImageDraw.Draw(im)
            for j in range(12):
                q = (t - 3.8) / 0.5
                x, y = 120 + j * 25, 1800 - q * (80 + j * 18)
                d.ellipse([x - 40, y - 40, x + 40, y + 40], fill=(190, 185, 175))
        from PIL import ImageDraw
        sc_pts = [(0, 239), (40, 960), (90, 2099), (150, 3480), (200, 3760), (240, 3760)]   # 녹화 화면 왼쪽 위 실제 점수
        f = 40 + (t - 3.8) * 60   # 녹화 점수 흐름을 2배 빠르게
        sc = next(int(a1 + (b1 - a1) * (f - a0) / (b0 - a0)) for (a0, a1), (b0, b1) in zip(sc_pts, sc_pts[1:]) if f <= b0 or b0 == 240)
        d = ImageDraw.Draw(im)
        d.rounded_rectangle([330, 320, 750, 440], 20, fill=(0, 0, 0))
        d.text((540, 380), f"{min(sc, 3760):,}점", font=_font(90), fill=(255, 230, 60), anchor="mm")
        im = cam(im, 1.3, cy=700)
        big_text(im, "손 떼니까..." if t < 5.3 else "혼자 더 잘함", 1180, width=820)
        if t >= 5.3:
            ajae_box(im, "shock", 640, x=540, bottom=1790 + int(120 * max(0.0, 1 - (t - 5.3) / 0.2)))   # 가운데 오락기 판 뒤에서 머리 쏙 (감독관 5편 2차 2번)
    elif t < 7.7:
        q = min(1.0, (t - 6.6) / 0.4)
        ajae_box(im, "focus", 860, x=420, bottom=int(H + 120 + 400 * (1 - q)), rot=26)
        big_text(im, "비켜, 내 차례!", 1180, width=800)
    else:
        end_card(im, t - 7.7, drop=150)
    return im


def ep6(t: float, R: dict):
    """네온 생존자 — 현실도 포위됨 (10.0초). 게임 속 포위 = 오락실 초딩들 포위."""
    if t >= 9.7:
        return ep6(t - 9.7, R)
    im = background()
    sv = R["sv"]
    if t < 1.2:
        put_screen(im, screen_img("game", 0, {**sv, "frame": 120 + int(t * FPS)}))
        im = cam(im, 1.75, cy=660)
        ajae_box(im, "shock", 760, x=540, bottom=H + 260, shake=6)
        big_text(im, "적 300마리", 1420, color=(255, 80, 80), width=760)
        return im
    if t < 3.4:
        put_screen(im, screen_img("game", 0, {**sv, "frame": 120 + int(t * FPS)}))
        k = min(1.0, (t - 1.2) / 0.5)
        kid_heads(im, t, 720 - 170 * k, n=26)
        if t < 2.4:
            ajae_box(im, "shock", 820, x=540, bottom=H + 40, shake=5)
            big_text(im, "현실도 포위됨", 1180, width=820)
            if t >= 1.3:
                bubble(im, "제 차례요!", 800, 1040, (930, 1130), size=70, kid=True)
        else:
            ajae_box(im, "sly", 860, x=560, bottom=H + 30)
            sub_text(im, "구독! 비켜 줘!", 1180)
        return im
    if t < 5.0:
        k = t - 3.4
        put_screen(im, screen_img("game", 0, {**sv, "frame": 170 + int(k * 30) % 60}))
        kid_heads(im, t, 550 + 1400 * k * k, n=26, spin=3.0)
        ajae_box(im, "focus", 900, x=540, bottom=H + 40, shake=8)
        flash(im, 0.5 - k * 2)   # 번쩍임은 한 번만 (감독관 6편 1번: 깜빡임 제한)
        big_text(im, "필살기!", 1180, color=(120, 240, 255), width=700)
        return im
    if t < 6.0:
        put_screen(im, screen_img("game", 0, {**sv, "frame": 200}))
        ajae_box(im, "cheer", 920, x=540, bottom=H + 30, dy=-abs(math.sin(t * 9)) * 20)
        big_text(im, "이게 실력이지", 1180, width=820)
        return im
    from PIL import ImageDraw   # WAVE 2: 두 겹 포위가 끝 외침 아래로 반복까지 이어짐 (감독관 6편 3·4번)
    put_screen(im, screen_img("game", 0, {**sv, "frame": 120 + int((t - 6.0) * FPS)}))
    k = min(1.0, (t - 6.0) / 0.6)
    kid_heads(im, t, 1300 - 650 * k, n=30, size=62)
    kid_heads(im, -t, 1500 - 700 * k, n=34, size=56)
    dd = ImageDraw.Draw(im); dd.rectangle([300, 600, 780, 720], fill=(0, 0, 0))
    _fit(dd, "WAVE 2", 540, 660, 400, 110, (255, 80, 80))
    ajae_box(im, "shock", 820, x=540, bottom=H + 40, shake=6)
    if t < 7.7:
        big_text(im, "두 배로 왔어!!", 1180, width=820)
    else:
        end_card(im, t - 7.7, face=None)
    return im


def stop_screen(R, t: float, miss: bool = False):
    from PIL import ImageDraw
    st = R["st"]
    sc = screen_img("game", 0, {**st, "frame": 35 if miss else int(t * FPS) % 55})
    if miss:   # 막대가 초록 칸 바로 밖에서 멈춤: 돋보기로 틈을 크게 + 위에 FAIL
        from PIL import Image
        d = ImageDraw.Draw(sc)
        bx0, by0, bx1, by1 = int(sc.width * 0.5), 250, int(sc.width * 0.82), 350
        mag = sc.crop((bx0, by0, bx1, by1)).resize(((bx1 - bx0) * 2, (by1 - by0) * 2), Image.LANCZOS)
        cx, cy = sc.width // 2, 520
        m = Image.new("L", mag.size, 0); ImageDraw.Draw(m).ellipse([0, -mag.height * 0.4, mag.width, mag.height * 1.4], fill=255)
        sc.paste(mag, (cx - mag.width // 2, cy - mag.height // 2), m)
        d.ellipse([cx - mag.width // 2, cy - mag.height * 0.9, cx + mag.width // 2, cy + mag.height * 0.9], outline=(255, 230, 60), width=8)
        d.rectangle([0, 20, sc.width, 150], fill=(0, 0, 0))
        _fit(d, "FAIL", sc.width / 2, 85, int(sc.width * 0.7), 120, (255, 50, 50))
    return sc


def ep7(t: float, R: dict):
    """딱 멈춰! — 3시간째 (10.0초). 첫 장면이 거미줄 3시간째, 끝에 다시 기다리는 중 → 반복."""
    if t >= 9.7:
        return ep7(t - 9.7, R)
    im = background()
    if t < 1.2:
        put_screen(im, stop_screen(R, t + 0.4))
        cobwebs(im)
        ajae_box(im, "focus", 880, x=540, bottom=H + 40, dy=-abs(math.sin(t * 5)) * 14)
        cobwebs(im, 0.8)
        clock_tag(im, "3시간째", 1150)
        im = cam(im, 1.0 + 0.08 * t / 1.2, cy=1000)   # 첫 1초도 움직이게 (감독관 7편 2차 3번)
    elif t < 2.95:
        put_screen(im, stop_screen(R, t + 0.4))
        cobwebs(im)
        ajae_box(im, "sly", 880, x=560, bottom=H + 30)
        cobwebs(im, 0.6)
        if t < 2.2:
            im = cam(im, 1.35, cy=640)   # 막대가 초록을 지나가는 게 보이게 (감독관 7편 3번)
            big_text(im, "방금 초록이었는데?", 1450, width=820)
        else:
            sub_text(im, "구독은 지금 눌러!", 1150)
    elif t < 3.3:   # 쾅! 누르는 손을 먼저 또렷이, 번쩍임은 그 뒤 (감독관 7편 2차 2번)
        put_screen(im, stop_screen(R, t + 0.4))
        cobwebs(im)
        ajae_box(im, "focus", 900, x=540, bottom=H + 40, shake=14)
        if t >= 3.15:
            flash(im, 0.5 - (t - 3.15) * 3)
    elif t < 4.5:
        k = t - 3.3
        put_screen(im, stop_screen(R, 0, miss=True))
        ajae_box(im, "focus", 880, x=540, bottom=H + 40, shake=8 if k < 0.3 else 0)
        flash(im, 0.6 - k * 3)
        im = cam(im, 1.3, cy=640)
        big_text(im, "1픽셀 차이", 1500, color=(255, 80, 80), width=700)
    elif t < 6.0:
        put_screen(im, stop_screen(R, 0, miss=True))
        from PIL import Image
        dim = Image.new("RGBA", (W, H), (8, 4, 16, 200)); im.paste(dim, (0, 0), dim)
        ajae_box(im, "cry", 1500, x=560, bottom=H - 10, shake=4)
        if t >= 4.8:
            big_text(im, "3시간이...", 300, color=(255, 255, 255), width=700)
    else:   # 다시 기다림이 반복까지 이어짐: 끝 외침은 자막만, 9.0초부터 거미줄이 빠르게 다시 낌 (감독관 7편 1번)
        put_screen(im, stop_screen(R, t))
        web = max(0.0, min(1.0, (t - 9.0) / 0.7))
        if web:
            cobwebs(im, web)
        ajae_box(im, "focus", 880, x=540, bottom=H + 40, dy=-abs(math.sin(t * 5)) * 14)   # 숨 쉬는 들썩임
        if web:
            cobwebs(im, 0.8 * web)
        hrs = f"{min(3, int((t - 6.0) / 0.9))}시간째"   # 0→3시간째: 반복 첫 장면 '3시간째'로 이어짐 (감독관 7편 2차 1번)
        if t < 7.6:
            clock_tag(im, hrs, 1150)
        else:
            clock_tag(im, hrs, 900)
            end_card(im, t - 7.6, face=None)
        z = 0.12 * min(1.0, (t - 6.0) / 3.0) * (1 - web)
        im = cam(im, 1.0 + z, cy=1000)   # 천천히 다가갔다가 거미줄이 낄 때 첫 장면 크기로
    return im


EPS = {
       1: (ep1b, 10.05, "피하기 게임", "이어하기 0.1초 만에 끝남ㅋㅋ"),
       2: (ep2, 11.0, "탑쌓기 게임", "50층 찍는 순간 와이프 전화옴ㅋㅋ"),
       3: (ep3, 10.4, "탑쌓기 게임", "초딩 훈수 듣고 0층에서 죽음ㅋㅋ"),
       4: (ep4, 10.0, "반응속도 테스트", "0.1초라던 아재 실제 기록ㅋㅋ"),
       5: (ep5, 10.0, "비행기 슈팅 게임", "몸으로 피하다 넘어감ㅋㅋ"),
       6: (ep6, 10.0, "뱀서라이크 생존 게임", "적 300마리보다 무서운 것ㅋㅋ"),
       7: (ep7, 10.0, "타이밍 게임", "3시간 기다리고 1픽셀 차이ㅋㅋ")}
SLUG = {1: "dodge", 2: "tower", 3: "tower", 4: "reaction", 5: "starlight", 6: "survivor", 7: "stop"}

# 대사: (시각, 말하는 이, 글, 최대 길이)
LINES = {
    1: [(0.12, "uncle", "[shouting] 동전! 동전!!", 1.25), (1.45, "uncle", "[panicked] 어딨어어!!", 1.1),
        (3.45, "uncle", "[whispers] 수염 비상금.", 1.3), (5.38, "uncle", "[excited] 살았다!", 0.45),
        (7.75, "uncle", "[crying] 흐어어엉…", 1.2), (9.05, "uncle", "[shouting] " + SHOUT, 1.6)],
    2: [(0.1, "uncle", "[panicked] 여, 여보?!", 1.1), (1.35, "uncle", "[whispers] 어, 여보. 나 회의 중.", 1.6),
        (4.02, "arcade", "[shouting] 뉴 레코드!!", 0.95),
        (5.55, "wife", "[cold] 회의 중에 신기록?", 1.6), (7.25, "uncle", "[excited] 50층이야, 여보!", 1.3),
        (9.35, "uncle", "[shouting] " + SHOUT, 1.6)],
    3: [(0.12, "kid", "그거 쉬운데요?", 1.3), (1.5, "uncle", "[smug] 꼬마야. 잘 봐라.", 1.45),
        (5.25, "kid", "제 동생 30층 가요.", 1.15), (6.85, "kid", "다섯 살.", 0.85), (7.72, "uncle", "[crying] 구독해 줘어…", 0.8),
        (8.7, "uncle", "[shouting] " + SHOUT, 1.3)],
    4: [(0.1, "uncle", "[confident] 난 0.1초지.", 0.85), (1.1, "uncle", "[squinting] 글씨가 왜 이리 작아…", 1.2),
        (2.4, "uncle", "[excited] 구독 버튼만 보여!", 0.9), (4.95, "uncle", "[smug] 안경 빼면 0.1초야.", 1.3),
        (7.6, "uncle", "[shouting] " + SHOUT, 1.75)],
    5: [(0.1, "uncle", "[grunting] 피해! 피해!!", 1.1), (2.45, "uncle", "[panicked] 구독! 넘어진다!", 0.85),
        (5.35, "uncle", "[shocked] 혼자 더 잘하네?", 1.1), (6.7, "uncle", "[determined] 비켜, 내 차례!", 0.95),
        (7.8, "uncle", "[shouting] " + SHOUT, 1.65)],
    6: [(0.1, "uncle", "[panicked] 사방이 적이야!!", 1.05), (1.3, "kid", "아저씨, 제 차례요.", 1.0),
        (2.45, "uncle", "[smug] 구독! 비켜 줘!", 0.9), (5.05, "uncle", "[smug] 이게 실력이지.", 0.9),
        (6.2, "uncle", "[panicked] 두 배로 왔어!!", 1.0), (7.8, "uncle", "[shouting] " + SHOUT, 1.65)],
    7: [(0.1, "uncle", "[whispers] 아직… 아직이야…", 1.05), (1.3, "uncle", "[smug] 함정이야.", 0.8),
        (2.3, "uncle", "[excited] 구독은 지금 눌러!", 0.95), (4.85, "uncle", "[crying] 3시간이…", 1.0),
        (6.1, "uncle", "[whispers] 다시… 기다린다.", 1.2), (7.7, "uncle", "[shouting] " + SHOUT, 1.7)],
}


# ---------- 효과음 ----------
def _tone(f, d, vol=0.3, shape="sq", decay=6.0):
    import numpy as np
    t = np.arange(int(d * SR)) / SR
    ph = 2 * np.pi * (f(t) if callable(f) else f) * t if not callable(f) else 2 * np.pi * np.cumsum(f(t)) / SR
    w = np.sign(np.sin(ph)) if shape == "sq" else np.sin(ph)
    return (w * np.exp(-t * decay) * vol).astype("float32")


def _noise(d, vol=0.3, decay=20.0, seed=1):
    import numpy as np
    t = np.arange(int(d * SR)) / SR
    return (np.random.default_rng(seed).normal(0, 1, len(t)) * np.exp(-t * decay) * vol).astype("float32")


def sfx(name: str):
    import numpy as np
    if name == "beep": return _tone(988, 0.12, 0.18, decay=8)
    if name == "dust": return _noise(0.35, 0.12, 8)
    if name == "heart": return np.concatenate([_tone(55, 0.12, 0.6, "sin", 18), np.zeros(int(0.08 * SR), "float32"), _tone(50, 0.12, 0.5, "sin", 18)])
    if name == "ding": return _tone(1568, 0.5, 0.25, "sin", 5) + np.pad(_tone(2093, 0.4, 0.2, "sin", 5), (int(0.1 * SR), 0))[: int(0.5 * SR)]
    if name == "clunk": return _noise(0.12, 0.5, 60) + _tone(140, 0.12, 0.4, "sq", 30)
    if name == "fanfare":
        out = np.zeros(int(0.7 * SR), "float32")
        for k, f in enumerate((523, 659, 784, 1047)):
            s = _tone(f, 0.3, 0.16, "sq", 4); i = int(k * 0.1 * SR); out[i:i + len(s)] += s[: len(out) - i]
        return out
    if name == "hit": return _noise(0.2, 0.7, 25) + _tone(90, 0.2, 0.5, "sin", 12)
    if name == "gameover": return _tone(lambda t: 600 - 400 * t / 0.8, 0.8, 0.2, "sq", 2)
    if name == "flat": return _tone(1000, 1.0, 0.12, "sin", 0.3)
    if name == "buzz": return (_tone(110, 1.2, 0.4, "sq", 0.2) * (np.sin(np.arange(int(1.2 * SR)) / SR * 2 * np.pi * 6) > 0)).astype("float32")
    if name == "click": return _noise(0.04, 0.4, 120)
    if name == "boom": return _noise(1.0, 0.6, 3) * 0.6 + _tone(70, 1.0, 0.5, "sin", 3)
    if name == "hangup":
        out = np.concatenate([_noise(0.08, 0.5, 60), np.zeros(int(0.2 * SR), "float32")])
        for _ in range(3):
            out = np.concatenate([out, _tone(425, 0.35, 0.18, "sin", 0.1), np.zeros(int(0.2 * SR), "float32")])
        return out
    if name == "hangup1": return np.concatenate([_noise(0.08, 0.6, 60), np.zeros(int(0.25 * SR), "float32"), _tone(425, 0.3, 0.2, "sin", 0.1)])
    if name == "pop": return _tone(lambda t: 400 + 1600 * t / 0.08, 0.08, 0.3, "sin", 20)
    if name == "crack": return _noise(0.05, 0.6, 90)
    if name == "whoosh": return (_noise(0.5, 0.25, 2, 3) * np.linspace(0, 1, int(0.5 * SR))).astype("float32")
    if name == "thud": return _tone(60, 0.5, 0.7, "sin", 6) + _noise(0.5, 0.4, 15)
    if name == "sob": return _tone(lambda t: 300 + 40 * np.sin(t * 30), 1.0, 0.1, "sin", 1)
    if name == "cheer": return _noise(0.6, 0.15, 3, 9)
    if name == "rewind": return _tone(lambda t: 300 + 3000 * t / 0.3, 0.3, 0.15, "sq", 1)
    if name == "quizq": return np.concatenate([_tone(784, 0.12, 0.2, "sin", 6), _tone(1047, 0.25, 0.2, "sin", 4)])
    if name == "tick": return _tone(2000, 0.03, 0.2, "sq", 60)
    if name == "newsjingle":
        out = np.zeros(int(0.9 * SR), "float32")
        for k, f in enumerate((392, 523, 659, 784)):
            s = _tone(f, 0.5, 0.14, "sin", 3); i = int(k * 0.08 * SR); out[i:i + len(s)] += s[: len(out) - i]
        return out
    if name == "wind": return (_noise(1.2, 0.08, 0.5, 5) * np.hanning(int(1.2 * SR))).astype("float32")
    if name == "buzzer": return _tone(140, 0.35, 0.3, "sq", 2)
    if name == "clink":
        a = _tone(2637 + random.uniform(-300, 300), 0.09, 0.07, "sin", 35)
        b = _tone(3951, 0.06, 0.04, "sin", 50)
        a[: len(b)] += b
        return a
    raise KeyError(name)


SFX = {
    1: [(0.0, "beep"), (0.4, "dust"), (0.9, "beep"), (1.15, "heart"), (1.4, "beep"), (1.65, "beep"), (1.9, "beep"), (2.15, "beep"),
        (2.4, "beep"), (1.5, "heart"), (2.1, "heart"), (2.6, "beep"), (2.8, "heart"), (3.1, "heart"), (3.42, "ding"),
        (4.8, "whoosh"), (5.15, "clunk"), (5.2, "fanfare"), (5.4, "cheer"),
        (6.35, "hit"), (6.45, "gameover"), (7.0, "beep"), (7.7, "flat"), (7.8, "sob"), (8.6, "sob"), (10.6, "beep")],
    2: [(0.0, "buzz"), (1.4, "click"), (2.2, "click"), (3.0, "heart"), (3.5, "heart"), (3.55, "whoosh"), (4.0, "click"),
        (4.0, "fanfare"), (4.05, "boom"), (8.6, "hangup1"), (10.75, "buzz")],
    3: [(0.0, "pop"), (1.9, "crack"), (2.3, "crack"), (3.0, "ding"), (3.35, "whoosh"), (3.58, "thud"), (3.9, "gameover"),
        (4.95, "heart"), (6.8, "thud"), (6.9, "sob"), (10.2, "pop")],
    4: [(0.0, "beep"), (0.5, "heart"), (1.0, "heart"), (1.5, "heart"), (2.3, "whoosh"), (3.3, "hit"), (3.32, "clunk"),
        (3.45, "gameover"), (4.9, "ding"), (6.9, "hit"), (7.4, "fanfare"), (9.7, "beep")],
    5: [(0.0, "whoosh"), (1.0, "whoosh"), (1.8, "whoosh"), (3.4, "crack"), (3.75, "thud"), (3.8, "dust"), (5.3, "fanfare"),
        (6.6, "whoosh"), (9.7, "whoosh")],
    6: [(0.0, "hit"), (1.2, "whoosh"), (3.4, "boom"), (3.9, "boom"), (5.0, "cheer"), (6.0, "gameover"), (9.7, "hit")],
    7: [(0.0, "heart"), (0.6, "heart"), (1.2, "ding"), (3.3, "clunk"), (3.35, "gameover"), (4.8, "sob"), (6.0, "beep"),
        (9.7, "heart")],
}
# 정적(반전 앞): 이 구간에는 효과음·배경음 없음
SILENT = {1: [(5.92, 6.34)], 2: [(5.0, 5.5)], 3: [(4.6, 4.9), (6.5, 6.8)], 4: [(4.6, 4.9)], 5: [(3.8, 4.05)], 6: [], 7: [(4.5, 4.8)]}
# 1편 시간 다시 짜기(REMAP)에 맞춤 + 중간 구독 한 줄
SFX[1] = [(round(new_t(1, a), 3), n) for a, n in SFX[1]]
SILENT[1] = [(round(new_t(1, a), 3), round(new_t(1, b), 3)) for a, b in SILENT[1]]
LINES[1] = [(round(new_t(1, a), 3), w, x, 1.0 if "비상금" in x else 0.85 if "어딨어" in x else m) for a, w, x, m in LINES[1]] + [
    (2.33, "uncle", "[pleading] 구독! 동전 좀!!", 0.75)]
LINES[1] = [(8.33, w, x, m) if "프로필" in x else (a, w, x, m) for a, w, x, m in LINES[1]]   # 감독관: 끝 외침이 반복 지점 전에 끝나게
LINES[1].sort()
SILENT[1] = [(5.27, 5.5)]; SFX[1].append((5.52, "whoosh"))   # 감독관: 0.35초 정적이 소리 끊김처럼 들림 → 짧게 + 휙
# ---------- 호기심 첫 화면 + 편마다 다른 형식 (BK 12/16 '호기심을 끌게, 형식은 반복하지 않고 지루하지 않게') ----------
VOICES["narr"] = {"id": "", "pitch": 0.0}   # 해설·앵커·퀴즈 진행: 대표 목소리 Mike 그대로


def news_bar(im, text: str, y: int = 1180):
    """뉴스 자막바: 왼쪽 빨간 '속보' 딱지 + 흰 바탕 검은 글씨."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rectangle([30, y - 78, 900, y + 78], fill=(250, 250, 250)); d.rectangle([30, y - 78, 230, y + 78], fill=(210, 20, 30))
    _fit(d, "속보", 130, y, 170, 80, (255, 255, 255), stroke=(140, 0, 0))
    _fit(d, text, 565, y, 640, 96, (15, 15, 25), stroke=(250, 250, 250))   # 오른쪽 버튼 줄(x>900) 피함


def live_badge(im, t: float):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([24, 200, 260, 280], 14, fill=(210, 20, 30))
    if int(t * 2) % 2 == 0:
        d.ellipse([44, 222, 80, 258], fill=(255, 255, 255))
    _fit(d, "LIVE", 170, 240, 140, 64, (255, 255, 255), stroke=(140, 0, 0))
    _fit(d, "5락실 뉴스", 142, 320, 230, 52, (255, 255, 255))


def doc_sub(im, text: str, y: int = 1180):
    """다큐 자막: 가는 흰 글씨 + 반투명 검은 띠."""
    from PIL import Image, ImageDraw
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rectangle([0, y - 70, W, y + 70], fill=(0, 0, 0, 150)); im.paste(lay, (0, 0), lay)
    _fit(ImageDraw.Draw(im), text, 540, y, 860, 100, (255, 255, 255), stroke=(0, 0, 0))


def letterbox(im, label: str = "오락실 다큐 ㅣ 야생의 아재"):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 150], fill=(0, 0, 0))
    _fit(d, label, 540, 105, 700, 50, (230, 220, 190))


def eye_bar(im, y: int = 1395, w: int = 520):
    """뉴스식 눈 가림 막대 (익명 처리 패러디)."""
    from PIL import ImageDraw
    ImageDraw.Draw(im).rectangle([540 - w // 2, y - 45, 540 + w // 2, y + 45], fill=(0, 0, 0))


def vhs(im, k: float, label: str):
    """되감기 화면: 가로 줄무늬 + ◀◀ 표시."""
    from PIL import Image, ImageDraw
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    rng = random.Random(int(k * 40))
    for _ in range(14):
        y = rng.uniform(0, H); d.rectangle([0, y, W, y + rng.uniform(6, 30)], fill=(255, 255, 255, 90))
    im.paste(lay, (0, 0), lay)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([250, 420, 830, 540], 50, fill=(0, 0, 0))
    for x0 in (290, 345):   # ◀◀ 는 폰트에 없어 도형으로
        d.polygon([(x0 + 50, 445), (x0 + 50, 515), (x0, 480)], fill=(255, 255, 255))
    _fit(d, label, 600, 480, 360, 90, (255, 255, 255))


def prefixed(base, H0: float, pre, cut: float | None = None):
    """첫 H0초는 pre(호기심 장면), 그 뒤는 base. cut 을 주면 base 는 거기까지만 (반복은 첫 장면으로)."""
    def f(t, R):
        return pre(t, R) if t < H0 else base(t - H0, R)
    return f


def shifted(ep: int, H0: float, lines=(), sfx_=()):
    LINES[ep] = sorted([(round(a + H0, 3), w, x, m) for a, w, x, m in LINES[ep]] + list(lines))
    SFX[ep] = [(round(a + H0, 3), n) for a, n in SFX[ep]] + list(sfx_)
    SILENT[ep] = [(a + H0, b + H0) for a, b in SILENT[ep]]


# 2편 이어하기(#2): 결과 먼저 → 되감기 '10초 전'
def hook1(t, R):
    if t < 1.05:
        im = ep1b(7.6, R)
        big_text(im, "0.1초 만에?!", 720, width=900)
        return im
    k = (t - 1.05) / 0.3
    im = ep1b(4.8 * (1 - k), R)   # GAME OVER 앞 구간으로 되감기
    vhs(im, k, "10초 전")
    return im


# 쉬운데요(#7): 수수께끼 먼저 '0층에서 죽은 이유?' → 답은 끝에
def hook3(t, R):
    im = background()
    put_screen(im, screen_img("game", 0, {**R["t1"], "frame": 30}))
    ajae_box(im, "shock", 900, x=540, bottom=H + 60, shake=5)
    big_text(im, "0층에서 죽은 이유?", 1000, width=900)
    if t > 0.5:
        big_text(im, "누구 말 듣고...", 1130, color=(255, 255, 255), width=640, max_size=110)
    return im


# 반응속도(#3): 가짜 뉴스 속보
def hook4(t, R):
    im = background()
    put_screen(im, counter_screen(R, 0, frozen=True, label="?.??초"), scale=1.08)
    ajae_box(im, "focus", 960, x=540, bottom=H + 40)
    eye_bar(im, y=1515, w=560)
    news_bar(im, "0.1초 아재, 실제 기록 공개", 1180)
    live_badge(im, t)
    return im


def ep4n(t, R):
    CAP_STYLE[0] = "news"
    try:
        im = ep4(t, R)
    finally:
        CAP_STYLE[0] = ""
    if t < 7.5:
        live_badge(im, t)
    return im


# 비행기 슈팅(#4): 가짜 자연 다큐 (Mike 해설)
def hook5(t, R):
    im = background()
    put_screen(im, screen_img("game", t, {**R["sl"], "frame": 200 + int(t * FPS)}))
    ajae_box(im, "focus", 900, x=380, bottom=H + 60, rot=30 + 4 * math.sin(t * 12))
    speed_lines(im, 760, 1450, 1)
    doc_frame(im)
    doc_sub(im, "이 아재, 3초 뒤 쓰러진다", 1180)
    return im


def doc_frame(im):
    """다큐 표시: 노란 테두리 + 왼쪽 위 '야생 다큐' 딱지 (간판은 가리지 않음)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rectangle([8, 8, W - 8, H - 8], outline=(255, 205, 0), width=16)
    d.rectangle([24, 200, 270, 300], fill=(255, 205, 0))
    _fit(d, "야생 다큐", 147, 250, 220, 70, (20, 20, 20), stroke=(255, 205, 0))


def ep5d(t, R):
    CAP_STYLE[0] = "doc"
    try:
        im = ep5(t, R)
    finally:
        CAP_STYLE[0] = ""
    doc_frame(im)
    return im


# 생존 게임(#5): 퀴즈 (③ 은 가려 두고 나중에 공개)
def quiz_card(im, t: float, reveal: bool = False):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([60, 640, 1020, 1100], 30, fill=(20, 20, 60), outline=(255, 230, 60), width=8)
    _fit(d, "Q. 아재가 제일 무서운 건?", 540, 720, 880, 84, (255, 230, 60))
    for i, (a, b) in enumerate((("1.", "적 300마리"), ("2.", "최종 보스"), ("3.", "초딩" if reveal else "???"))):
        if True:
            _fit(d, f"{a} {b}", 540, 835 + i * 100, 760, 96, (255, 80, 80) if (reveal and i == 2) else (255, 255, 255))


def hook6(t, R):
    im = background()
    sv = R["sv"]
    put_screen(im, screen_img("game", 0, {**sv, "frame": 60 + int(t * FPS)}))
    ajae_box(im, "shock", 820, x=540, bottom=H + 60, shake=4)
    quiz_card(im, t)
    return im


def ep6q(t, R):
    im = ep6(t, R)
    if 6.6 <= t < 7.7:   # 정답은 반전(두 배) 뒤에 (감독관 2회차: 답을 너무 일찍 풂)
        stamp(im, "정답 3번 초딩", 540, 470, 96, pop=(t - 6.6) / 0.15)
    return im


# 타이밍 게임(#6): 세 번 도전 (1트·2트는 빨리, 3트는 3시간)
def try_tag(im, n: int):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([24, 200, 230, 300], 18, fill=(255, 230, 60))
    _fit(d, f"{n}트", 127, 250, 170, 80, (20, 10, 0), stroke=(255, 230, 60))


def hook7(t, R):
    if t < 1.1:   # 첫 화면: 3트 결과 예고 (거미줄 + 3시간째) + 목소리
        im = ep7(0.3 + t * 0.3, R)
        big_text(im, "3시간 기다린 결과는?", 400, width=900)
        try_tag(im, 3)
        return im
    t -= 1.1
    im = background()
    n = 1 if t < 0.9 else 2
    k = t - (0 if n == 1 else 0.9)
    if k < 0.35:
        put_screen(im, stop_screen(R, (0.1 if n == 1 else 1.2) + k))
        ajae_box(im, "focus", 880, x=540, bottom=H + 40, shake=6 if k > 0.3 else 0)
    else:
        put_screen(im, stop_screen(R, 0, miss=True))
        ajae_box(im, "shock" if n == 1 else "cry", 880, x=540, bottom=H + 40, shake=5)
        big_text(im, "너무 빨라!" if n == 1 else "너무 늦어!", 1180, color=(255, 80, 80), width=760)
    try_tag(im, n)
    return im


def ep7t(t, R):
    im = ep7(t, R)
    if t < 4.5:
        try_tag(im, 3)
    return im


EPS[1] = (prefixed(lambda t, R: ep1b(7.6, R) if t >= 9.7 else ep1b(t, R), 1.35, hook1), 1.35 + 10.05, EPS[1][2], EPS[1][3])
shifted(1, 1.35, lines=[(0.1, "uncle", "[crying] 0.1초 만에…?!", 0.95)], sfx_=[(0.0, "sob"), (1.05, "rewind")])
EPS[3] = (prefixed(ep3, 1.2, hook3), 1.2 + 10.4, EPS[3][2], EPS[3][3])
shifted(3, 1.2, lines=[(0.1, "narr", "[curious] 0층에서 죽은 이유는?", 1.0)], sfx_=[(0.0, "thud")])
def ep4s(t, R):
    im = ep4n(t, R)
    if t >= 9.4:   # 끝 0.3초에 첫 화면(속보)으로 녹여 반복 이음을 부드럽게 (감독관 2회차 p4-1)
        from PIL import Image
        im = Image.blend(im.convert("RGB"), hook4(0, R).convert("RGB"), min(1.0, (t - 9.4) / 0.3))
    return im


EPS[4] = (prefixed(ep4s, 1.35, hook4), 1.35 + 9.7, EPS[4][2], EPS[4][3])
LINES[4] = [x for x in LINES[4]] + [(6.95, "narr", "[news anchor] 조작입니다.", 0.6)]
shifted(4, 1.35, lines=[(0.1, "narr", "[news anchor] 속보! 0.1초 아재 기록 공개.", 1.2)], sfx_=[(0.0, "newsjingle")])
EPS[5] = (prefixed(ep5d, 1.25, hook5), 1.25 + 9.7, EPS[5][2], EPS[5][3])
SILENT[5] = []
LINES[5] = [x for x in LINES[5] if "혼자 더" not in x[2]] + [(3.4, "narr", "[calm narrator] 결국, 쓰러졌다.", 0.95),
                                                         (5.35, "narr", "[calm narrator] 기계는, 혼자 더 잘한다.", 1.2)]
shifted(5, 1.25, lines=[(0.1, "narr", "[calm narrator] 3초 뒤, 그는 쓰러진다.", 1.1)], sfx_=[(0.0, "wind")])
EPS[6] = (prefixed(ep6q, 1.5, hook6), 1.5 + 9.7, EPS[6][2], EPS[6][3])
shifted(6, 1.5, lines=[(0.1, "narr", "[quiz show host] 아재가 제일 무서운 건?", 1.25)],
        sfx_=[(0.0, "quizq"), (0.3, "tick"), (0.5, "tick"), (0.7, "tick"), (0.9, "tick"), (1.1, "tick"), (1.3, "tick"), (8.1, "ding")])
EPS[7] = (prefixed(ep7t, 2.9, hook7), 2.9 + 9.7, EPS[7][2], EPS[7][3])
shifted(7, 2.9, lines=[(0.1, "narr", "[curious] 3시간 기다린 결과는?", 0.95),
                       (1.12, "uncle", "[confident] 1트!", 0.4), (1.5, "uncle", "[shocked] 어?", 0.35),
                       (2.02, "uncle", "[confident] 2트!", 0.4), (2.4, "uncle", "[groaning] 아악!", 0.45)],
        sfx_=[(0.0, "heart"), (1.1, "whoosh"), (1.42, "clunk"), (1.47, "buzzer"), (2.32, "clunk"), (2.37, "buzzer")])
BGM_STYLE = {1: "chip", 2: "chip", 3: "chip_slow", 4: "news", 5: "doc", 6: "quiz", 7: "drum"}

BGM_VOL = 0.55   # 8비트 오락실 BGM (코드로 만든 소리, 12/15 22:40 「그 시절 오락실」과 같은 곡) — 정적 구간에서만 끊김


def bgm(style: str, secs: float):
    """편마다 다른 배경음 (코드로 만든 소리): news 뉴스 긴박 / doc 잔잔한 패드 / quiz 시계 똑딱 / drum 북 리듬."""
    import numpy as np
    n = int(secs * SR); out = np.zeros(n, "float32"); t = np.arange(n) / SR
    if style == "news":
        out += (np.sign(np.sin(2 * np.pi * 110 * t)) * 0.05 * (np.sin(2 * np.pi * 2.2 * t) > 0)).astype("float32")
        for b in np.arange(0, secs, 0.5):
            s = _tone(880, 0.06, 0.08, "sin", 30); i = int(b * SR); j = min(n, i + len(s)); out[i:j] += s[: j - i]
    elif style == "doc":
        for f in (220, 277, 330):
            out += (np.sin(2 * np.pi * f * t) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t))).astype("float32")
    elif style == "quiz":
        for b in np.arange(0, secs, 0.25):
            s = _tone(1200 if int(b * 4) % 2 else 900, 0.04, 0.12, "sq", 50); i = int(b * SR); j = min(n, i + len(s)); out[i:j] += s[: j - i]
        out += (np.sin(2 * np.pi * 131 * t) * 0.06).astype("float32")
    elif style == "drum":
        for b in np.arange(0, secs, 0.375):
            s = _tone(70, 0.2, 0.5, "sin", 14) if int(b / 0.375) % 2 == 0 else _noise(0.08, 0.25, 40)
            i = int(b * SR); j = min(n, i + len(s)); out[i:j] += s[: j - i]
    f = int(0.05 * SR); out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
    return out


def sfx_track(ep: int, total: float):
    import numpy as np
    a = np.zeros(int(total * SR) + SR, "float32")
    for t, name in SFX[ep]:
        s = sfx(name); i = int(t * SR); j = min(len(a), i + len(s)); a[i:j] += s[: j - i]
    try:
        from . import raksil_ad
        import wave
        st = BGM_STYLE.get(ep, "chip")
        p = pathlib.Path(f"/tmp/raksil_toon_bgm{ep}.wav")
        if st in ("chip", "chip_slow"):
            raksil_ad.chiptune(p, secs=total + 0.1, bpm=110 if st == "chip" else 96)
        else:
            v.write_wav(bgm(st, total + 0.1), p)
        with wave.open(str(p)) as w:
            b = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype("float32") / 32767
        n = min(len(a), len(b)); a[:n] += b[:n] * BGM_VOL
    except Exception as e:  # noqa: BLE001
        print(f"BGM 못 만듦: {e}", file=sys.stderr)
    for t0, t1 in SILENT[ep]:
        a[int(t0 * SR):int(t1 * SR)] = 0
    if ep >= 8:   # 효과음이 0 dB 를 치지 않게 (목소리 얹을 자리, 감독관 8편 6번)
        pk = float(np.abs(a).max())
        if pk > 0.6:
            a *= 0.6 / pk
    return a[: int(total * SR)]


# ---------- 8편: 월급 동전 100개 물리 쇼츠 (BK 12/17 카드 '1 물리 동전 쇼츠 (matter.js)') ----------
# 결과는 tools/coin_drop/sim.js(matter-js, MIT) 가 실제로 계산한 그대로. 씨앗 71: 월세 25·카드값 17·여보 용돈 24·치킨 33·오락실 1,
# 하나는 치킨|오락실 칸막이 위에 5초부터 걸림 → 아재 입김(시뮬 7.6초에 그 동전에만 속도) → 치킨 칸으로(치킨 34). 유튜브 오른쪽 버튼을 피하려고 좌우를 뒤집어 그림(오락실 = 왼쪽 끝).
COIN_SIM = {"seed": 71, "env": {"R": "26", "PG": "160", "ROWS": "6", "RG": "125", "PR": "14", "BUMP": "50", "AW": "120",
                               "CAP": "14", "TOP": "1330", "TEND": "10", "NUDGE": "7.6,-1,-7,0.3"}}
CY = -40                                      # 시뮬 y → 화면 y
C8_TMAP = [(0.0, 0.3), (4.4, 4.4), (5.0, 4.6), (6.2, 5.6), (8.4, 7.6), (9.6, 8.35), (12.0, 8.6)]   # (영상 초, 시뮬 초)
C8_STUCK = 48                                 # 씨앗 71 에서 오락실 문턱에 걸리는 동전 번호
C8_NAMES = {0: "월세", 1: "카드값", 2: "여보 용돈", 3: "치킨", 4: "오락실"}


def _coins_sim() -> dict:
    if "c8" in _cache:
        return _cache["c8"]
    import subprocess
    p = pathlib.Path("/tmp/raksil_coins8.json")
    if not p.exists():
        d = pathlib.Path("tools/coin_drop")
        if not (d / "node_modules").exists():
            subprocess.run(["npm", "ci", "--silent"], cwd=d, check=True)
        subprocess.run(["node", "sim.js", str(COIN_SIM["seed"]), str(p.resolve())], cwd=d, check=True,
                       env={**os.environ, **COIN_SIM["env"]})
    _cache["c8"] = json.loads(p.read_text())
    return _cache["c8"]


def _c8_sim_t(t: float) -> float:
    for (a, sa), (b, sb) in zip(C8_TMAP, C8_TMAP[1:]):
        if t <= b:
            return sa + (sb - sa) * (t - a) / (b - a)
    return C8_TMAP[-1][1]


def _c8_pos(D: dict, st: float):
    fr = D["frames"]; f = st * D["fps"]; i = min(len(fr) - 2, int(f)); k = min(1.0, f - i)
    return [(1080 - (a[0] + (b[0] - a[0]) * k), a[1] + (b[1] - a[1]) * k + CY, a[2] + (b[2] - a[2]) * k)
            for a, b in zip(fr[i], fr[i + 1])]


def _c8_slots(D: dict):
    """뒤집힌 화면 기준 칸: (이름, x0, x1)."""
    return [(C8_NAMES[k], 1080 - b, 1080 - a) for k, (_, a, b) in enumerate(D["slots"])]


def _c8_board(D: dict):
    if "c8bg" in _cache:
        return _cache["c8bg"].copy()
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new("RGB", (W, H), (18, 10, 30)); d = ImageDraw.Draw(im)
    for y in range(0, H, 8):
        k = y / H
        d.rectangle([0, y, W, y + 8], fill=(int(26 + 18 * k), int(14 + 8 * k), int(44 - 12 * k)))
    top, fl = D["slotTop"] + CY, D["floor"] + CY
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for name, x0, x1 in _c8_slots(D):
        c = (255, 70, 180, 150) if name == "오락실" else (60, 200, 255, 60)
        g.rectangle([x0, top, x1, fl], fill=c)
    glow = glow.filter(ImageFilter.GaussianBlur(30)); im.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(im)
    for name, x0, x1 in _c8_slots(D):   # 칸 바닥·칸막이
        d.rectangle([x0, top, x1, fl], fill=(36, 22, 54) if name != "오락실" else (70, 16, 60))
    for name, x0, x1 in _c8_slots(D)[1:]:
        d.rounded_rectangle([x1 - 7, top - 10, x1 + 7, fl], 7, fill=(200, 200, 215), outline=(90, 90, 110), width=3)
    d.rectangle([0, fl, W, H], fill=(14, 8, 22))
    d.line([0, fl, W, fl], fill=(200, 200, 215), width=8)
    for x, y in D["pegs"]:   # 못 (금색)
        X, Y = 1080 - x, y + CY
        d.ellipse([X - 11, Y - 11, X + 11, Y + 11], fill=(250, 200, 70), outline=(120, 80, 20), width=3)
        d.ellipse([X - 5, Y - 7, X + 1, Y - 2], fill=(255, 245, 200))
    cap = int(COIN_SIM["env"]["CAP"]); ax = int(COIN_SIM["env"]["AW"]) / 2   # 오락실 칸 위 문턱 못
    d.ellipse([ax - cap, top - 30 - cap, ax + cap, top - 30 + cap], fill=(255, 80, 180), outline=(90, 10, 60), width=3)
    _cache["c8bg"] = im
    return im.copy()


def _c8_labels(im, D: dict, P, t: float, pops: dict, badge: bool = True):
    """칸 이름 + 실시간 개수(칸 위)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    top = D["slotTop"] + CY
    cnt = [0] * 5
    for x, y, _ in P:
        if y > top + 20:
            for k, (name, x0, x1) in enumerate(_c8_slots(D)):
                if x0 <= x < x1:
                    cnt[k] += 1
    for k, (name, x0, x1) in enumerate(_c8_slots(D)):
        if name == "오락실":
            continue
        cx = (x0 + x1) / 2 if name != "월세" else x0 + (x1 - x0) * 0.4   # 월세: 오른쪽 유튜브 버튼 피함
        d.text((cx, top + 60), name, font=_font(52), fill=(255, 255, 255), anchor="mm", stroke_width=7, stroke_fill=(20, 8, 30))
        n = cnt[k]; s = 96 + (40 if 0 <= t - pops.get(k, -9) < 0.35 else 0)
        d.text((cx, top + 150), str(n), font=_font(s), fill=(255, 230, 60), anchor="mm", stroke_width=9, stroke_fill=(20, 8, 0))
    if not badge:
        return cnt
    # 오락실: 좁은 칸이라 이름은 위 네온 간판 + 화살표
    n = cnt[4]
    from PIL import Image, ImageFilter
    sg = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sg)
    sd.rounded_rectangle([14, top - 250, 330, top - 120], 22, fill=(20, 8, 30, 235), outline=(255, 214, 64, 255), width=6)
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).text((172, top - 186), f"오락실 {n}", font=_font(78), fill=(255, 70, 180, 255), anchor="mm")
    sg.alpha_composite(gl.filter(ImageFilter.GaussianBlur(10)))
    ImageDraw.Draw(sg).text((172, top - 186), f"오락실 {n}", font=_font(78), fill=(255, 225, 245, 255), anchor="mm",
                            stroke_width=3, stroke_fill=(255, 70, 180, 255))
    im.paste(sg, (0, 0), sg)
    d = ImageDraw.Draw(im)
    d.polygon([(22, top - 112), (68, top - 112), (45, top - 70)], fill=(255, 214, 64))
    return cnt


def _c8_envelope(im, t: float):
    """맨 위 월급 봉투(0초에 터지며 동전이 쏟아짐)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    k = min(1.0, t / 0.25); sh = math.sin(t * 40) * 6 * (1 - k)
    x, y = 540 + sh, 310
    d.rectangle([x - 150, y - 70, x + 150, y + 70], fill=(240, 228, 196), outline=(60, 40, 20), width=6)
    d.polygon([(x - 150, y - 70), (x, y - 70 - 90 * k), (x + 150, y - 70)], fill=(226, 210, 172), outline=(60, 40, 20), width=6)
    d.text((x, y + 8), "월급", font=_font(64), fill=(180, 30, 40), anchor="mm")


def _c8_hearts(im, t: float, x: int, y: int):
    """심장 소리(SFX heart) 때마다 커졌다 사라지는 빨간 하트."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    for b in (6.3, 6.9, 7.5):
        k = t - b
        if 0 <= k < 0.45:
            r = 34 + 40 * k / 0.45; a = int(255 * (1 - k / 0.45))
            col = (230, 30, 60)
            d.ellipse([x - r, y - r * 0.6, x, y + r * 0.3], fill=col); d.ellipse([x, y - r * 0.6, x + r, y + r * 0.3], fill=col)
            d.polygon([(x - r * 0.97, y - 0.05 * r), (x + r * 0.97, y - 0.05 * r), (x, y + r * 1.1)], fill=col)


def _sub_line(im, y: int):
    """구독 한 줄 ('구독'만 빨간 글씨)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im); f = _font(74)
    a, b = "구독! ", "오락실로 가라!"
    w = d.textlength(a + b, font=f); x = 500 - w / 2
    d.text((x, y), a, font=f, fill=(255, 50, 60), anchor="lm", stroke_width=8, stroke_fill=(255, 255, 255))
    d.text((x + d.textlength(a, font=f), y), b, font=f, fill=(255, 255, 255), anchor="lm", stroke_width=8, stroke_fill=(20, 8, 30))


C8_END = 10.3


def ep8(t: float, R: dict):
    from PIL import Image, ImageDraw
    D = _coins_sim()
    st = _c8_sim_t(t)
    im = _c8_board(D)
    _c8_envelope(im, t)
    P = _c8_pos(D, st)
    top = D["slotTop"] + CY
    # 얼굴 (오른쪽 위, 넓은 화면일 때): 월급날 환호 → 집중 → 1개 환호 → 어?
    face = "cheer" if t < 1.2 else "focus" if t < 4.72 else "cheer" if t < 5.45 else "shock"
    if t < 5.6:
        put_ajae(im, face, 300, x=915, bottom=500, shake=4 if face == "shock" else 0,
                 dy=-abs(math.sin(t * 9)) * 14 if face == "cheer" else 0)
    d0 = ImageDraw.Draw(im)
    ax1 = _c8_slots(D)[4][2]
    for k, (x, y, a) in enumerate(P):   # 오락실 칸 동전·칸막이에 걸린 동전은 빛나는 테두리로 (한 개라도 눈에 띄게)
        if (x < ax1 and y > top) or (k == C8_STUCK and 5.4 <= t < 9.6):
            r = D["R"] + 10 + 3 * math.sin(t * 12)
            d0.ellipse([x - r, y - r, x + r, y + r], outline=(255, 230, 60) if k == C8_STUCK else (255, 80, 200), width=7)
    for k, (x, y, a) in enumerate(P):
        if k == C8_STUCK and 6.3 <= t < 8.4:   # 걸린 동전: 그림만 살짝 떨림(물리 위치는 그대로)
            x += 3.5 * math.sin(t * 2 * math.pi * 7)
        coin(im, x, y, D["R"], spin=0.35 * math.sin(a * 2))   # 살짝만 기울임 (옆으로 서면 동전이 안 보임)
    d = ImageDraw.Draw(im)
    sx, sy, _ = P[C8_STUCK] if len(P) > C8_STUCK else (97, 1273, 0)
    if 5.5 <= t < 6.3:   # 말풍선은 배지보다 아래 층 (꼬리가 '오락실 1' 을 가리지 않게)
        bubble(im, "어?", 430, top - 470, tail=(sx + 40, sy - 40), size=80)
    if 6.3 <= t < 8.4:
        bubble(im, "하나만 더..", 400, top - 520, tail=(sx + 40, sy - 40), size=64)
    _c8_labels(im, D, P, t, {3: 9.6}, badge=t < C8_END)
    if t < C8_END:   # 질문 (0초부터)
        big_text(im, "오락실엔 몇 개?", 122, color=(255, 230, 60), width=900, max_size=120)
        d.text((540, 206), "월급 동전 100개", font=_font(54), fill=(255, 255, 255), anchor="mm", stroke_width=7, stroke_fill=(20, 8, 30))
    if 2.8 <= t < 3.95:
        _sub_line(im, 450)
    if 4.72 <= t < 5.5:   # 첫(이자 마지막) 오락실 동전
        stamp(im, "1개 왔다!", 330, top - 330, size=100, rot=-8, color=(230, 30, 120), pop=(t - 4.72) / 0.15)
    if 6.3 <= t < 8.4:
        _c8_hearts(im, t, int(sx) + 230, int(sy) - 20)
    if 8.4 <= t < 9.6:   # 입김 줄 (아재 입 쪽에서 걸린 동전 쪽으로; 아재 컷은 확대 뒤에 붙임)
        for j in range(5):
            k = ((t - 8.4) * 2.5 + j * 0.2) % 1.0
            x0 = 470 - k * 300 + j * 10; y0 = 880 + k * 330 + j * 22
            d.line([x0, y0, x0 - 80, y0 + 85], fill=(220, 240, 255), width=9)
    # 카메라: 칸막이에 걸린 동전을 크게 → 다시 전체. '카드값' 칸은 화면 밖으로 (감독관 1회차 5번)
    z = 0.0
    if 5.6 <= t < C8_END:
        z = 0.9 * min(1.0, (t - 5.6) / 0.4) * (1 - max(0.0, (t - (C8_END - 0.35)) / 0.35))
        if 6.3 <= t < 8.4:
            z += 0.08 * min(1.0, (t - 6.3) / 2.1)   # 천천히 더 다가감
    if z > 0.01:
        im = cam(im, 1.0 + z, cx=280, cy=1150)
    # 확대 화면 위에 붙이는 아재 컷 (잘리지 않게 확대 뒤)
    if 6.9 <= t < 8.4:
        put_ajae(im, "focus", 360, x=880, bottom=620, dy=-abs(math.sin(t * 6)) * 8)
    if 8.4 <= t < 9.6:   # 입김: 왼쪽 위에서 들어와 부는 아재
        k = min(1.0, (t - 8.4) / 0.2)
        put_ajae(im, "sly", 460, x=int(-200 + 470 * k), bottom=720, squash=0.06 * math.sin(t * 20))
        bubble(im, "후우~", 700, 380, size=86)
    if 9.6 <= t < C8_END:   # 반전: 우는 아재 크게
        put_ajae(im, "cry", 980, x=540, bottom=H + 40, shake=6)
        big_text(im, "또 치킨이야?!", 200, color=(255, 255, 255), width=900, max_size=130)
        stamp(im, "치킨 +1", 540, 450, size=110, rot=8, color=(230, 30, 40), pop=(t - 9.6) / 0.15)
    if t >= C8_END:
        dim = Image.new("RGBA", (W, H), (0, 0, 0, int(150 * min(1.0, (t - C8_END) / 0.2)))); im.paste(dim, (0, 0), dim)
        for x, y, _ in P:   # 어두워진 화면 위에 오락실 동전만 다시 밝게
            if x < ax1 and y > top:
                r = D["R"] + 14 + 4 * math.sin(t * 12)
                ImageDraw.Draw(im).ellipse([x - r, y - r, x + r, y + r], outline=(255, 80, 200), width=9)
                coin(im, x, y, D["R"], sparkle=True)
        put_ajae(im, "cheer", 700, x=640, bottom=H - 240, dy=-abs(math.sin(t * 9)) * 22)
        big_text(im, "오락실 1개!", 170, color=(255, 120, 200), width=900, max_size=150)
        end_card(im, t, face=None)
    if t >= 11.7:   # 반복 이음: 끝 0.3초에 첫 장면으로
        im = Image.blend(im.convert("RGB"), ep8(0.0, R).convert("RGB"), min(1.0, (t - 11.7) / 0.3))
    return im


EPS[8] = (ep8, 12.0, "동전 물리 시뮬레이션", "월급 100개 중 오락실엔 몇 개?")
SLUG[8] = "coins"
LINES[8] = [(0.1, "uncle", "[excited] 월급날이다!!", 1.0), (1.25, "narr", "[curious] 동전 100개, 오락실엔 몇 개?", 1.45),
            (2.8, "uncle", "[pleading] 구독! 오락실로 가라!", 1.05), (3.95, "uncle", "[panicked] 치킨이 다 먹어!", 0.75),
            (4.75, "uncle", "[excited] 하나 왔다!!", 0.7), (5.55, "uncle", "[shocked] 어?", 0.4),
            (6.4, "uncle", "[whispers] 하나만 더...", 1.0), (8.4, "uncle", "[blowing] 후우우~", 0.6),
            (9.6, "uncle", "[crying] 또 치킨이야?!", 0.65), (10.35, "uncle", "[shouting] " + SHOUT, 1.35)]
SFX[8] = [(0.0, "pop"), (0.05, "whoosh"), (4.72, "ding"), (4.75, "fanfare"), (5.5, "crack"), (6.3, "heart"), (6.9, "heart"),
          (7.5, "heart"), (8.4, "wind"), (9.6, "thud"), (9.65, "sob"), (11.8, "pop")]
SILENT[8] = [(8.2, 8.4)]
BGM_STYLE[8] = "chip"


def _c8_clinks():
    """동전이 칸에 닿을 때마다 짤랑 (실제 착지 시각 → 영상 시각)."""
    D = _coins_sim(); top = D["slotTop"]
    seen, out = set(), []
    inv = lambda s: next((a + (b - a) * (s - sa) / (sb - sa) for (a, sa), (b, sb) in zip(C8_TMAP, C8_TMAP[1:]) if sa <= s <= sb), 12.0)
    for f, fr in enumerate(D["frames"]):
        for i, (x, y, _) in enumerate(fr):
            if i not in seen and y > top + 20:
                seen.add(i); out.append((round(inv(f / D["fps"]), 3), "clink"))
    return out


# ---------- 만들기 ----------
def recs(base: pathlib.Path) -> dict:
    out = {}
    for key, f0, cy in (("d1", 0, 0.62), ("t50", 0, 0.42), ("t1", 0, 0.45), ("rx", 0, 0.45), ("sl", 0, 0.5),
                        ("sv", 0, 0.42), ("st", 0, 0.42)):
        d = base / key
        if d.exists():
            out[key] = {"rec": d, "f0": f0, "n": len(list(d.glob("f*.jpg"))), "cy": cy}
    return out


def render(ep: int, base: pathlib.Path) -> pathlib.Path:
    """그림(목소리 없음) + 효과음 → media/raksil_toon/ep<N>.mp4 / ep<N>-sfx.wav / ep<N>.json"""
    fn, total, kw, hook = EPS[ep]
    R = recs(base)
    tmp = pathlib.Path(f"/tmp/raksil_toon_ep{ep}"); tmp.mkdir(parents=True, exist_ok=True)
    from PIL import Image
    random.seed(0); first = fn(0.0, R).convert("RGB")
    for i in range(int(total * FPS)):
        random.seed(i)
        t = i / FPS
        fr = fn(t, R).convert("RGB")
        fr.save(tmp / f"f{i:05d}.jpg", quality=90)
    out = ROOT / f"ep{ep}.mp4"; ROOT.mkdir(parents=True, exist_ok=True)
    v._ff("-framerate", FPS, "-i", tmp / "f%05d.jpg", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", out)
    if ep == 8:
        SFX[8] = SFX[8] + _c8_clinks()
    v.write_wav(sfx_track(ep, total), ROOT / f"ep{ep}-sfx.wav")
    (ROOT / f"ep{ep}.json").write_text(json.dumps({"ep": ep, "secs": total, "lines": LINES[ep]}, ensure_ascii=False, indent=1), encoding="utf-8")
    return out


def _shift(a, semis: float):
    """음높이 바꾸기 (길이 유지: ffmpeg rubberband 없으면 asetrate+atempo)."""
    import subprocess
    import numpy as np
    if abs(semis) < 0.01:
        return a
    r = 2 ** (semis / 12)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af",
                          f"asetrate={int(SR * r)},aresample={SR},atempo={1 / r:.4f}", "-f", "f32le", "pipe:1"],
                         input=a.astype("float32").tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def _fx(a, phone=False, robot=False):
    import subprocess
    import numpy as np
    af = []
    if phone:
        af.append("highpass=f=380,lowpass=f=3000,acompressor=threshold=0.1:ratio=4")
    if robot:
        af.append("aecho=0.8:0.6:18:0.5,acrusher=bits=8:mix=0.4")
    if not af:
        return a
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af", ",".join(af),
                          "-f", "f32le", "pipe:1"], input=a.astype("float32").tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def speak(who: str, text: str):
    """한 줄 목소리. 일레븐랩스면 인물 목소리(없거나 실패면 대표 목소리 + 음높이), 아니면 로컬 목소리 + 음높이."""
    import numpy as np
    cfg = {**VOICES.get(who, {}), **((v._load(v.CFG, {}).get("toon_voices") or {}).get(who) or {})}
    el = v.tts_provider() == "elevenlabs"
    plain = v.TAG.sub("", text).strip()
    clip, pitched = None, False
    if el and cfg.get("id"):
        keep = v._EL.get("voice")
        try:
            v.el_voice_id()          # 대표 목소리 확인(예산·키)
            v._EL["voice"] = cfg["id"]
            clip = v.el_synth(v.speakable(text if v.el_preset()[0] == "eleven_v3" else plain))
        except Exception as e:  # noqa: BLE001
            print(f"{who} 목소리 실패 → 대표 목소리로: {e}", file=sys.stderr); clip = None
        finally:
            if keep:
                v._EL["voice"] = keep
    if clip is None:
        clip = v.el_synth(v.speakable(text if v.el_preset()[0] == "eleven_v3" else plain)) if el else v.say(plain)
        if clip is None and not el:   # 울음·감탄처럼 받아쓰기가 안 되는 소리는 검사 없이 한 번 (로컬 미리보기용)
            import numpy as np
            from .uncle import resample
            t, style = v._tts()
            wav, _ = t.synthesize(v.speakable(plain), voice_style=style, lang="ko", total_steps=32, speed=v.SPEED)
            clip = resample(wav.reshape(-1).astype(np.float32), t.sample_rate)
        pitched = True
    if clip is None:
        return None
    clip = clip / max(1e-6, float(np.abs(clip).max())) * 0.9
    loud = np.flatnonzero(np.abs(clip) > 0.04)
    if len(loud):
        clip = clip[max(0, loud[0] - int(0.02 * SR)): loud[-1] + int(0.08 * SR)]
    if pitched and cfg.get("pitch"):
        clip = _shift(clip, cfg["pitch"])
    return _fx(clip, cfg.get("phone"), cfg.get("robot"))


def voice_track(ep: int, total: float):
    import numpy as np
    import subprocess
    a = np.zeros(int(total * SR) + SR, "float32")
    for t, who, text, maxd in LINES[ep]:
        c = speak(who, text)
        if c is None:
            raise RuntimeError(f"목소리 못 만듦: {text}")
        d = len(c) / SR
        if d > maxd:   # 자리보다 길면 조금 빠르게(최대 1.35배), 그래도 길면 자름
            r = min(1.35, d / maxd)
            raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af",
                                  f"atempo={r:.3f}", "-f", "f32le", "pipe:1"], input=c.tobytes(), capture_output=True, check=True).stdout
            c = np.frombuffer(raw, dtype=np.float32).copy()[: int((maxd + 0.15) * SR)]
        c = c[: max(0, int((total - 0.25 - t) * SR))].copy()   # 반복 지점 0.25초 전에는 목소리가 끝나게 (감독관 3편 2번)
        f = min(len(c), int(0.06 * SR))
        if f:
            c[-f:] *= np.linspace(1.0, 0.0, f, dtype="float32")   # 잘린 끝이 뚝 끊기지 않게
        i = int(t * SR); j = min(len(a), i + len(c)); a[i:j] += c[: j - i]
    return a[: int(total * SR)]


def mux(ep: int, out: pathlib.Path) -> pathlib.Path:
    import numpy as np
    _, total, _, _ = EPS[ep]
    voice = voice_track(ep, total)
    import wave
    with wave.open(str(ROOT / f"ep{ep}-sfx.wav")) as w:
        sf = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype("float32") / 32767
    sf = np.pad(sf, (0, max(0, len(voice) - len(sf))))[: len(voice)]
    mix = voice * 1.0 + sf * 0.8
    for t0, t1 in SILENT[ep]:   # 정적은 목소리 꼬리까지 0 (감독관 1편 2회차 3번)
        mix[int(t0 * SR):int(t1 * SR)] = 0
    tmp = out.with_suffix(".wav"); v.write_wav(mix, tmp)
    v._ff("-i", ROOT / f"ep{ep}.mp4", "-i", tmp, "-filter_complex", "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]", "-map", "0:v", "-map", "[a]",
          "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out)
    return out


def meta(ep: int, game: dict, title: str = "") -> dict:
    _, _, kw, hook = EPS[ep]
    url = f"https://5raksil.com/games/{game['slug']}?s=yt-toon-{ep}" if game.get("slug") != "coins" else f"https://5raksil.com/games?s=yt-toon-{ep}"
    n = re.search(r"동전 아재 #(\d+)", title)
    series = f"동전 아재 #{n.group(1)}" if n else f"그 시절 오락실 #{ep}"
    return {
        "title": (title or f"{kw} {hook} | {series} #shorts")[:100],
        "description": "\n".join([
            f"{series}. 당장 오락실로 와!", "",
            *([f"영상 속 게임: 5락실 '{game['name']}'", f"▶ {url}", "",
               "동전 아재와 오락실은 그림, 게임 화면은 자동 플레이(봇) 실제 녹화예요. 목소리는 AI 음성이에요.", ""]
              if game.get("slug") != "coins" else
              ["5락실 무료 웹게임 ▶ " + url, "",
               "동전 100개는 물리 엔진(matter.js)으로 실제로 떨어뜨린 결과 그대로예요. 결과를 손대지 않았어요.",
               "동전 아재는 그림, 목소리는 AI 음성이에요.", ""]),
            f"💬 {PINS.get(ep, PIN)}", "", "#그시절오락실 #병맛 #옛날오락실 #5락실"]),
        "tags": [kw, "병맛 만화", "옛날 오락실", "그 시절 오락실", "5락실", game["name"], "shorts"],
    }


def main(argv: list[str]) -> int:
    if len(argv) >= 4 and argv[1] == "render":
        print(render(int(argv[2]), pathlib.Path(argv[3]))); return 0
    if len(argv) >= 3 and argv[1] == "preview":
        ep = int(argv[2]); out = pathlib.Path(argv[3] if len(argv) > 3 else f"/tmp/toon-ep{ep}.mp4")
        print(mux(ep, out)); return 0
    if len(argv) >= 3 and argv[1] == "publish":   # GitHub: 목소리 입혀 비공개 업로드 (BK 확인용). publish N 날짜 → 그날 config queue 제목으로 12:30 공개 예약
        import datetime as dt
        ep = int(argv[2]); slug = SLUG[ep]
        os.environ["RAKSIL_VOICE_SAMPLE"] = "1"
        out = pathlib.Path(f"media/raksil_voice/toon-ep{ep}.mp4"); out.parent.mkdir(parents=True, exist_ok=True)
        if v.tts_provider() == "elevenlabs":
            v.el_check(4 * sum(len(x[2]) for x in LINES[ep]))
        mux(ep, out)
        g = v.game_info(slug) if slug != "coins" else {"slug": "coins", "name": "동전 물리 시뮬레이션"}
        cfg = v._load(v.CFG, {})
        on = argv[3] if len(argv) > 3 and argv[3] else ""
        q = (cfg.get("queue") or {}).get(on, {}) if on else {}
        if on and not q:
            print(f"{on} 은 config queue 에 없음 → 예약 안 함", file=sys.stderr); return 1
        m = meta(ep, g, q.get("title", ""))
        v.LAST["pin"] = PINS.get(ep, PIN)
        if q:
            v.LAST["series"] = q.get("series", "toon")
        day = dt.date.fromisoformat(on) if on else dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).date()
        return v.upload_short(day, slug, out, m, [{"text": x[2]} for x in LINES[ep]],
                              {**cfg, "visibility": "schedule" if q else "private", "sample_schedule": bool(q)})
    print(__doc__); return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

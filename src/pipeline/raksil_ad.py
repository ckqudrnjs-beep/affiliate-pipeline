"""5락실 '그 시절 오락실 #N' 광고식 쇼츠 (BK 12/15 22:12·22:14).

BK: '광고를 보면 처음부터 제품을 홍보하지 않고 스토리나 주의를 환기시키고 제품을 보여주는 식', '브금을 써서 추억돋는 사진이나 장면 …
광고카피라이터의 방식'. 기획안: project-files reports/2026-12-15/5락실-카피라이터식-쇼츠-기획안.md

구조 (약 9~10초, 반복):
  0~1초   추억 카피 한 줄(목소리 Mike) + 동전 넣는 소리 + 동전 투입구 클로즈업 (코드 그림)
  1~2.4초 브라운관 오락실 화면(코드 그림, 픽셀 탑이 흔들림) 으로 다가감
  2.4초~  같은 브라운관 효과를 입힌 실제 5락실 플레이 위기 장면 (그때 → 지금)
  끝 1.2초 대충이(12/11 병맛 만화 캐릭터)가 얼굴 들이밀며 "당장 오락실로 와!", 자막 "당장 5락실로 와!" (BK 12/15 22:16
          '얄코·오인용·병맛 만화 같은 것들로 브랜딩, 마지막 코멘트 당장 오락실로 와') → 동전 소리로 처음
목소리는 첫 줄과 마지막 외침만(가운데는 게임 소리·BGM). 주소·'무료' 같은 홍보 말은 화면에 없음(마지막 외침은 캐치프레이즈로 허용).
오인용·이말년 등의 그림·대사·목소리는 흉내 내지 않고 구조(같은 캐릭터·같은 소리·마지막 한 칸 반전)만 가져옴.
그림·소리는 모두 코드로 만든 것(남의 게임 화면·캐릭터·이름·음악·사진 없음). BGM = 코드로 만든 8비트(0원, 출처 표기 불필요).
"""
from __future__ import annotations

import json
import math
import pathlib
import sys

from . import raksil_voice as v

SLOGAN = "당장 오락실로 와!"   # 12/15: 슬로건 띠는 빼고 마지막 외침 하나로 통일 (1천 벽 스레드가 BK께 말씀, 반대 없음)
PIN = "여러분의 오락실 추억 한 줄 남겨 주세요"
INTRO = 2.4
OUTRO = 1.2
COPY_NOW = [""]   # 이번 편 카피 (끝→처음 이음 그림용)
SHOUT, SHOUT_CAP = "당장 오락실로 와!", "당장 5락실로 와!"
CUR = {"shout": SHOUT, "cap": SHOUT_CAP, "outro": OUTRO}   # 설정 ad_shout·ad_shout_cap·ad_outro 로 바꿈 (BK 12/15 끝 한마디 조정 중)


def load_shout(cfg: dict | None = None) -> dict:
    cfg = cfg if cfg is not None else v._load(v.CFG, {})
    CUR.update(shout=str(cfg.get("ad_shout") or SHOUT), cap=str(cfg.get("ad_shout_cap") or SHOUT_CAP),
               outro=float(cfg.get("ad_outro") or OUTRO))
    return CUR
SERIES = [   # 기획안 4장 10편 (첫 줄 카피, 마지막 줄)
    {"copy": "100원이 전부였던 시절", "end": "손이 아직 기억해"},
    {"copy": "형들 뒤에서 구경만 했지", "end": "이번엔 내 차례"},
    {"copy": "엄마 몰래 간 날", "end": "저녁밥까지 3분"},
    {"copy": "목숨 하나 남았을 때", "end": "손에 땀, 그대로"},
    {"copy": "기록판에 이름 세 글자", "end": "오늘 1등은?"},
    {"copy": "동전 떨어지는 그 소리", "end": "멈출 수 없던 소리"},
    {"copy": "친구랑 100원 내기", "end": "진 사람이 떡볶이"},
    {"copy": "이어하기? 10, 9, 8…", "end": "마지막 한 판"},
    {"copy": "문 닫을 시간입니다", "end": "마지막 한 판"},
    {"copy": "그 빨간 의자, 기억나?", "end": "한 판만 더"},
]


def ad_mode(cfg: dict | None = None) -> bool:
    import os
    return (os.environ.get("RAKSIL_STYLE") or (cfg if cfg is not None else v._load(v.CFG, {})).get("style") or "") == "ad"


def episode(log: dict, cfg: dict | None = None) -> tuple[int, dict]:
    """다음 편 번호와 (카피, 마지막 줄). 설정 ad_series 가 있으면 그걸 씀."""
    cfg = cfg if cfg is not None else v._load(v.CFG, {})
    series = cfg.get("ad_series") or SERIES
    n = 1 + sum(1 for e in log.values() if isinstance(e, dict) and isinstance(e.get("series"), int))   # 병맛(series 'toon')은 '동전 아재 #N' 따로
    return n, series[(n - 1) % len(series)]


# ---------- 그림 ----------
def _split(copy: str) -> list[str]:
    """12자 넘으면 두 줄 (공백 기준 가운데 가까이)."""
    if len(copy) <= 9 or " " not in copy:
        return [copy]
    sp = [i for i, c in enumerate(copy) if c == " "]
    i = min(sp, key=lambda k: abs(k - len(copy) / 2))
    return [copy[:i], copy[i + 1:]]


def _copy_layer(copy: str, alpha: float = 1.0):
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    rows = _split(copy)
    size = 118 if len(rows) > 1 else 104
    f = v._font(size)
    y0 = 330 - (len(rows) - 1) * size * 0.55
    for k, row in enumerate(rows):
        dr.text((540, y0 + k * size * 1.12), row, font=f, fill=(255, 236, 170, int(255 * alpha)), anchor="mm",
                stroke_width=7, stroke_fill=(20, 8, 0, int(255 * alpha)))
    return im


def _coin_frame(t: float):
    """0~1초: 오락실 기계 앞판, 동전 투입구 클로즈업. 동전이 0.3초에 들어가고 투입구가 빛남."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 1080, 1920
    im = Image.new("RGB", (W, H), (28, 14, 22)); dr = ImageDraw.Draw(im)
    for y in range(0, H, 6):   # 금속 앞판 세로 그라데이션 + 가는 줄무늬
        k = y / H
        c = (int(70 - 40 * k), int(36 - 20 * k), int(44 - 22 * k))
        dr.rectangle([0, y, W, y + 5], fill=c)
    for x in range(0, W, 14):
        dr.line([x, 0, x, H], fill=(255, 255, 255, 8), width=1)
    # 투입구 판
    cx, cy = 540, 1080
    dr.rounded_rectangle([cx - 230, cy - 330, cx + 230, cy + 330], 40, fill=(52, 40, 46), outline=(120, 96, 92), width=8)
    for sx, sy in ((cx - 190, cy - 290), (cx + 190, cy - 290), (cx - 190, cy + 290), (cx + 190, cy + 290)):
        dr.ellipse([sx - 14, sy - 14, sx + 14, sy + 14], fill=(150, 140, 130))
    glow_on = 0.5 <= t <= 0.95
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
    amp = (1.0 - abs(t - 0.65) / 0.3) if glow_on else 0.35
    gd.rounded_rectangle([cx - 40, cy - 200, cx + 40, cy + 120], 30, fill=(255, 140, 30, int(200 * max(0.3, amp))))
    g = g.filter(ImageFilter.GaussianBlur(38))
    im.paste(g, (0, 0), g)
    dr = ImageDraw.Draw(im)
    dr.rounded_rectangle([cx - 22, cy - 170, cx + 22, cy + 90], 16, fill=(10, 4, 2), outline=(255, 170, 60), width=5)
    dr.text((cx, cy + 210), "100", font=v._font(76), fill=(255, 190, 80), anchor="mm")
    dr.text((cx, cy + 280), "COIN", font=v._font(40), fill=(200, 150, 90), anchor="mm")
    # 동전: 오른쪽 위에서 투입구로 (0~0.3초), 들어가며 얇아짐
    if t < 0.58:
        p = min(1.0, (t + 0.08) / 0.55)
        e = 1 - (1 - p) ** 3
        x = cx + (260 - 260 * e); y = cy - 400 + (320 * e)
        rx = 120 * (1 - 0.82 * e); ry = 120
        coin = Image.new("RGBA", (W, H), (0, 0, 0, 0)); cd = ImageDraw.Draw(coin)
        cd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=(196, 200, 206), outline=(120, 124, 130), width=8)
        if rx > 50:
            cd.ellipse([x - rx * 0.78, y - ry * 0.78, x + rx * 0.78, y + ry * 0.78], outline=(150, 154, 160), width=4)
            cd.text((x, y), "100", font=v._font(int(70 * rx / 120) + 10), fill=(110, 114, 120), anchor="mm")
        if p > 0.75:   # 투입구 위쪽만 보이게(들어가는 느낌)
            mask = Image.new("L", (W, H), 255); ImageDraw.Draw(mask).rectangle([0, cy - 170, W, H], fill=0)
            coin.putalpha(Image.composite(coin.getchannel("A"), Image.new("L", (W, H), 0), mask))
        im.paste(coin, (0, 0), coin)
    if 0.55 <= t < 0.75:   # 철컥: 번쩍 + 한 번 흔들림
        from PIL import ImageEnhance
        im = ImageEnhance.Brightness(im).enhance(1.35 - (t - 0.55))
        im = im.transform(im.size, Image.AFFINE, (1, 0, 14 if int(t * 30) % 2 else -14, 0, 1, 0))
    z = 1.0 + 0.12 * t                      # 천천히 다가감(멈춘 그림 없게)
    cw, ch = W / z, H / z
    return im.crop((int(540 - cw / 2), int(1000 - ch / 2), int(540 + cw / 2), int(1000 + ch / 2))).resize((W, H))


def _crt_frame(t: float):
    """1~2.4초: 브라운관 오락실 화면. 픽셀 탑 위에서 마지막 블록이 좌우로 흔들림. 점점 화면으로 다가감."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 1080, 1920
    im = Image.new("RGB", (W, H), (14, 6, 20)); dr = ImageDraw.Draw(im)
    # 위 간판 불빛(글자 없음) + 바닥 네온 반사
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.rectangle([120, 560, 960, 620], fill=(255, 70, 170, 200))
    gd.rectangle([120, 1560, 960, 1590], fill=(60, 220, 255, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(30)); im.paste(glow, (0, 0), glow)
    dr = ImageDraw.Draw(im)
    dr.rounded_rectangle([110, 640, 970, 1500], 40, fill=(30, 22, 34), outline=(70, 56, 70), width=10)   # 기계 몸통
    sx0, sy0, sx1, sy1 = 180, 700, 900, 1260                                                              # 브라운관
    dr.rounded_rectangle([sx0 - 26, sy0 - 26, sx1 + 26, sy1 + 26], 50, fill=(6, 6, 8))
    scr = Image.new("RGB", (sx1 - sx0, sy1 - sy0), (6, 10, 28)); sd = ImageDraw.Draw(scr)
    px = 24
    rng = __import__("random").Random(3)
    for _ in range(22):   # 별 픽셀
        x = rng.randrange(0, sx1 - sx0, px); y = rng.randrange(0, 260, px)
        sd.rectangle([x, y, x + px // 3, y + px // 3], fill=(120, 140, 220))
    base_y = sy1 - sy0 - px
    widths = [17, 16, 15, 15, 14, 13, 12, 12, 11, 10, 9, 9, 8]
    shown = min(len(widths), 6 + int(t / 0.2))            # 0.2초마다 한 칸씩 쌓임 (실제 게임처럼 분홍 블록)
    for k, w in enumerate(widths[:shown]):
        x = (sx1 - sx0) // 2 - w * px // 2 + (k % 2) * px // 2
        y = base_y - k * px
        c = (255 - k * 6, 120 + k * 4, 180 + k * 3)
        sd.rectangle([x, y, x + w * px - 2, y + px - 2], fill=c)
        sd.rectangle([x, y, x + w * px - 2, y + 5], fill=(255, 200, 230))      # 윗면 밝게(입체 느낌)
        sd.rectangle([x + w * px - 10, y, x + w * px - 2, y + px - 2], fill=(170, 70, 130))
    sway = math.sin(t * 7.5) * 5 * px                    # 다음 블록 흔들림
    w = widths[min(shown, len(widths) - 1)]; x = (sx1 - sx0) // 2 - w * px // 2 + sway; y = base_y - shown * px - px * 2
    sd.rectangle([x, y, x + w * px - 2, y + px - 2], fill=(255, 150, 200))
    for yy in range(0, sy1 - sy0, 4):                     # 주사선
        sd.line([0, yy, sx1 - sx0, yy], fill=(0, 0, 0), width=1)
    scr = scr.filter(ImageFilter.GaussianBlur(0.8))
    flick = 0.9 + 0.1 * math.sin(t * 60)
    scr = Image.eval(scr, lambda c: int(c * flick))
    m = Image.new("L", scr.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, *scr.size], 46, fill=255)
    im.paste(scr, (sx0, sy0), m)
    dr = ImageDraw.Draw(im)
    dr.rounded_rectangle([200, 1320, 880, 1470], 20, fill=(44, 30, 40), outline=(80, 60, 70), width=6)   # 조작판
    dr.line([360, 1400, 360 + 18 * math.sin(t * 9), 1340], fill=(30, 30, 30), width=18)
    dr.ellipse([336 + 18 * math.sin(t * 9), 1310, 384 + 18 * math.sin(t * 9), 1358], fill=(230, 40, 50))
    for bx, c in ((620, (255, 214, 64)), (720, (60, 200, 255))):
        dr.ellipse([bx - 34, 1366, bx + 34, 1434], fill=c, outline=(20, 20, 20), width=4)
    # 다가가기: 1.0 → 1.35배 (브라운관 가운데로)
    z = 1.0 + 0.35 * (t / (INTRO - 1.0))
    cw, ch = W / z, H / z; cx, cy = 540, 980
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    im = im.crop(tuple(int(b) for b in box)).resize((W, H))
    from .daechung import Pen, daechung   # 대충이: 기계 앞에서 버튼 누르며 진땀 (뒤쪽 아래)
    bob = math.sin(t * 14) * 8                           # 손 떨며 앞으로 숙임
    daechung(Pen(im, int(t * 10)), 250, 1380 + bob, 1.05, eyes="wide", mouth="o" if int(t * 6) % 2 else "flat",
             arms="place", legs="stand", lean=0.15 + 0.1 * math.sin(t * 9), sweat=True)
    return im


def _shout_frame(t: float):
    """끝 1.2초: 대충이가 화면으로 얼굴을 들이밀며 외침. 집중선 + 큰 자막(병맛 플래시 느낌)."""
    from PIL import Image, ImageDraw
    from .daechung import Pen, daechung
    W, H = 1080, 1920
    im = Image.new("RGB", (W, H), (255, 214, 64)); dr = ImageDraw.Draw(im)
    rng = __import__("random").Random(int(t * 12))
    for k in range(48):   # 집중선
        a = 2 * math.pi * k / 48 + rng.uniform(-0.03, 0.03)
        r0 = rng.uniform(380, 520)
        dr.polygon([(540 + r0 * math.cos(a), 900 + r0 * math.sin(a)),
                    (540 + 1500 * math.cos(a - 0.025), 900 + 1500 * math.sin(a - 0.025)),
                    (540 + 1500 * math.cos(a + 0.025), 900 + 1500 * math.sin(a + 0.025))], fill=(30, 20, 10))
    p = min(1.0, t / 0.25)
    sc = 1.2 + 0.9 * (1 - (1 - p) ** 3)
    shake = rng.uniform(-10, 10) if t > 0.25 else 0
    daechung(Pen(im, int(t * 10)), 520 + shake, 800 + 115 * sc, sc, eyes="wide", mouth="scream", arms="up", legs="stand", sweat=True)
    dr = ImageDraw.Draw(im)
    f = v._font(132)
    rows = CUR["cap"].split("\n")
    if len(rows) > 1 or len(rows[0]) > 10:
        f = v._font(88 if len(rows) > 1 else 96)
    for k, row in enumerate(rows):
        y = 1560 - (len(rows) - 1) * 60 + k * 122
        tri = row.rstrip().endswith("▶")   # 글꼴에 ▶ 가 없어 직접 그림
        row = row.rstrip().rstrip("▶").rstrip()
        w = dr.textlength(row, font=f) + (90 if tri else 0)
        x0 = 540 + shake - w / 2
        dr.text((x0, y), row, font=f, fill=(255, 255, 255), anchor="lm", stroke_width=12, stroke_fill=(20, 10, 0))
        if tri:
            tx = x0 + w - 62
            dr.polygon([(tx, y - 36), (tx + 62, y), (tx, y + 36)], fill=(255, 60, 60), outline=(20, 10, 0), width=8)
    return im


def outro_video(out: pathlib.Path, secs: float | None = None) -> pathlib.Path:
    secs = secs or CUR["outro"]
    tmp = out.parent / (out.stem + "-f"); tmp.mkdir(parents=True, exist_ok=True)
    from PIL import Image
    first = _grain(_coin_frame(0.0), 0).convert("RGBA"); first.alpha_composite(_copy_layer(COPY_NOW[0]))
    first = first.convert("RGB")
    for i in range(int(secs * v.FPS)):
        t = i / v.FPS
        im = _grain(_shout_frame(t), 100 + i)
        if t > secs - 0.3:   # 반복 이음: 첫 장면(동전 투입구+카피)으로 녹아듦 (감독관 12/15)
            im = Image.blend(im, first, min(1.0, (t - (secs - 0.3)) / 0.27))
        im.save(tmp / f"o{i:04d}.jpg", quality=92)
    v._ff("-framerate", v.FPS, "-i", tmp / "o%04d.jpg", *v.ENC, out)
    return out


def _grain(im, seed: int):
    import numpy as np
    from PIL import Image
    a = np.asarray(im).astype(np.int16)
    n = np.random.default_rng(seed).normal(0, 7, a.shape[:2])[..., None]
    a = np.clip(a * np.array([1.06, 1.0, 0.9]) + n, 0, 255).astype(np.uint8)   # 따뜻한 옛날 색 + 필름 알갱이
    return Image.fromarray(a)


def intro_video(copy: str, out: pathlib.Path, secs: float = INTRO) -> pathlib.Path:
    tmp = out.parent / (out.stem + "-f"); tmp.mkdir(parents=True, exist_ok=True)
    n = int(secs * v.FPS)
    for i in range(n):
        t = i / v.FPS
        im = _coin_frame(t) if t < 1.0 else _crt_frame(t - 1.0)
        im = _grain(im, i).convert("RGBA")
        a = 1.0 if t < secs - 0.25 else max(0.0, (secs - t) / 0.25)   # 카피는 첫 프레임부터 (썸네일 역할)
        im.alpha_composite(_copy_layer(copy, a))
        im.convert("RGB").save(tmp / f"i{i:04d}.jpg", quality=92)
    v._ff("-framerate", v.FPS, "-i", tmp / "i%04d.jpg", *v.ENC, out)
    return out


def scanlines_png(p: pathlib.Path) -> pathlib.Path:
    """실제 플레이 위에 얹는 브라운관 주사선 + 가장자리 어둡게 (그때 → 지금 이어짐)."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    for y in range(0, 1920, 4):
        dr.line([0, y, 1080, y], fill=(0, 0, 0, 46), width=1)
    edge = Image.new("L", (1080, 1920), 0); ed = ImageDraw.Draw(edge)
    ed.rectangle([0, 0, 1080, 1920], fill=120); ed.rounded_rectangle([40, 40, 1040, 1880], 120, fill=0)
    edge = edge.filter(ImageFilter.GaussianBlur(60))
    dark = Image.new("RGBA", (1080, 1920), (10, 4, 0, 255)); dark.putalpha(edge)
    im.alpha_composite(dark)
    im.save(p); return p


# ---------- 소리 ----------
def chiptune(path: pathlib.Path, secs: float = 8.73, bpm: int = 110) -> pathlib.Path:
    """추억 8비트 BGM (Am-F-C-G, 네모파 아르페지오 + 세모파 베이스). 코드로 만든 소리, 0원·출처 표기 불필요."""
    import numpy as np
    sr = v.SR; beat = 60 / bpm
    n = int(secs * sr); out = np.zeros(n, dtype=np.float32)
    chords = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]   # Am F C G
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)   # noqa: E731
    step = beat / 4
    for b in range(int(secs / step)):
        ch = chords[int(b * step / (beat * 4)) % 4]
        note = ch[[0, 1, 2, 1][b % 4]] + 12
        t = np.arange(int(step * sr)) / sr
        sq = np.sign(np.sin(2 * np.pi * hz(note) * t)) * np.exp(-t * 9) * 0.16
        i0 = int(b * step * sr); j = min(n, i0 + len(t)); out[i0:j] += sq[: j - i0]
        if b % 4 == 0:   # 베이스 한 박
            tb = np.arange(int(beat * sr)) / sr
            tri = (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * hz(ch[0] - 12) * tb)) * 0.3 * np.exp(-tb * 2)
            j = min(n, i0 + len(tb)); out[i0:j] += tri[: j - i0]
    fade = int(0.05 * sr); out[:fade] *= np.linspace(0, 1, fade); out[-fade:] *= np.linspace(1, 0, fade)
    v.write_wav(out, path)
    return path


# ---------- 한 편 ----------
def _shout_clip():
    """대충이 외침. 설정 el_voice_char(만화 캐릭터 목소리)가 있으면 그 목소리, 없으면 대표 목소리."""
    char = str(v._load(v.CFG, {}).get("el_voice_char") or "")
    if v.tts_provider() != "elevenlabs" or not char:
        return v.say(CUR["shout"])
    keep = v._EL.get("voice")
    v._EL["voice"] = char
    try:
        text = "[excited] " + CUR["shout"] if v.el_preset()[0] == "eleven_v3" else CUR["shout"]
        clip = v.say(text)
        return clip if clip is not None else v.el_synth(v.speakable(text))   # 과장된 만화 목소리는 받아쓰기 검사에 자주 걸림 → 한 번 더 그대로
    finally:
        if keep:
            v._EL["voice"] = keep
        else:
            v._EL.pop("voice", None)


def render_ad(rec: pathlib.Path, game: dict, out: pathlib.Path, start: int, secs: float, ep: dict) -> dict:
    """그 시절 오락실 #N 한 편. secs = 실제 플레이 길이(crisis_window)."""
    from PIL import Image
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    tmp = out.parent / (out.stem + "-parts"); tmp.mkdir(parents=True, exist_ok=True)
    COPY_NOW[0] = ep["copy"]
    over = next((r["f"] for r in info.get("timeline") or [] if r.get("mode") in ("dying", "over", "clear", "win", "lose")
                 and start <= r["f"] < start + secs * v.FPS), None)
    if over is not None:   # 결과 카드(판 끝 약 1초 뒤)를 0.8초만 보이고 바로 외침 (감독관 12/15: 외침 전 빈 구간)
        secs = min(secs, round((over - start) / v.FPS + 1.8, 2))
    load_shout()
    total = INTRO + secs + CUR["outro"]
    lines = [{"t": 0.12, "text": ep["copy"]}]
    if v.tts_provider() == "elevenlabs":
        v.el_check(2 * (len(v.speakable(ep["copy"])) + len(CUR["shout"])))
    voice, cues = v.voice_track(lines, total)
    shout = _shout_clip()
    if not cues or shout is None:
        raise RuntimeError("광고식 쇼츠: 첫 줄·마지막 외침 목소리를 못 만듦")
    import numpy as np
    shout = shout / max(1e-6, float(np.abs(shout).max())) * 0.95
    i0 = int((INTRO + secs + 0.02) * v.SR); j = min(len(voice), i0 + len(shout)); voice[i0:j] += shout[: j - i0]
    cues.append({"t": round(INTRO + secs + 0.02, 2), "end": round(min(total, (i0 + len(shout)) / v.SR), 2), "text": CUR["cap"].replace("\n", " ")})
    voice = v.add_outro(v.add_coin(voice), max(0.0, INTRO + secs - 0.62))
    v.write_wav(voice, tmp / "voice.wav")
    intro = intro_video(ep["copy"], tmp / "intro.mp4")
    # 실제 플레이: 브라운관 효과 + 'AI 음성' 표시 + 마지막 줄 자막 + 슬로건 띠(결과 카드 아래)
    scan = scanlines_png(tmp / "scan.png")
    foot = tmp / "foot.png"; v.short_foot("", 1390).save(foot)
    flt = ("[0:v]trim=0:{s},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=decrease,"
           "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x0c0620,setsar=1,eq=saturation=0.9:gamma_r=1.05:gamma_b=0.92,split=3[g][gl][gr];"
           "[gl]crop=300:150:0:0,boxblur=18:2[bl];[gr]crop=200:150:880:0,boxblur=18:2[br];"   # 게임 X·소리·일시정지 버튼 흐리게 (감독관 12/15)
           "[g][bl]overlay=0:0[g1];[g1][br]overlay=880:0[v0];"
           "[v0]null[v1];[v1][2:v]overlay=0:0[v2];"
           "[v2]null[o]").format(s=secs)
    play = tmp / "play.mp4"
    v._ff("-framerate", v.FPS, "-start_number", start, "-i", rec / "f%05d.jpg", "-loop", "1", "-i", scan,
          "-loop", "1", "-i", foot, 
          "-filter_complex", flt, "-map", "[o]", "-t", secs, *v.ENC, play)
    video = tmp / "video.mp4"
    outro = outro_video(tmp / "outro.mp4")
    v._ff("-i", intro, "-i", play, "-i", outro, "-loop", "1", "-i", scan, "-filter_complex",
          "[0:v][1:v][2:v]concat=n=3:v=1:a=0[c];[c][3:v]overlay=0:0:shortest=1[o]", "-map", "[o]", *v.ENC, video)   # 세 구간 같은 주사선으로 이음
    audio = tmp / "audio.wav"
    v.mix_audio(tmp / "voice.wav", total, audio, chiptune(tmp / "bgm.wav"), bgm_vol=0.3, fade=False)
    v._ff("-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out)
    last = (info.get("timeline") or [{}])[-1]
    res = int(last["score"]) if v._num(last.get("score")) else None
    meta = {"slug": game["slug"], "file": str(out), "secs": round(total, 1), "lines": cues, "copy": ep["copy"],
            "shout": CUR["shout"], "slogan": SLOGAN, "bgm": "코드로 만든 8비트(raksil_ad.chiptune)", "result": res,
            "final": info.get("final")}
    try:
        from .shorts_check import check
        meta["check"] = check(out)
    except Exception as e:  # noqa: BLE001
        print(f"점검표 검사 실패: {e}", file=sys.stderr)
    (tmp / "script.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    return meta


def ad_meta(game: dict, n: int, num: str) -> dict:
    """제목 = 검색어 + 숫자 + 감성 (기획안 5장): '옛날 오락실 감성 탑쌓기 게임 38층 | 그 시절 오락실 #1'."""
    kw = game.get("search") or "웹게임"
    title = f"옛날 오락실 감성 {kw}{(' ' + num) if num else ''} | 그 시절 오락실 #{n} #shorts"
    tag = f"yt-ad-{game['slug']}"[:24]
    url = f"https://5raksil.com/games/{game['slug']}?s={tag}"
    return {
        "title": title[:100],
        "description": "\n".join([
            f"그 시절 오락실 #{n}. 당장 오락실로 와!", "",
            f"영상 속 게임: 5락실 '{game['name']}' (설치·가입 없이 PC와 휴대폰에서 바로)", f"▶ {url}", "",
            "앞부분 오락실 장면과 배경음은 코드로 직접 그리고 만든 것이고, 게임 화면은 자동 플레이(봇) 실제 녹화예요. 목소리는 AI 음성이에요.", "",
            f"💬 {PIN}", "",
            f"#그시절오락실 #옛날오락실 #5락실 #{game['name'].replace(' ', '')}"]),
        "tags": [kw, "옛날 오락실", "추억의 오락실", "그 시절 오락실", "5락실", game["name"], "무료게임", "shorts"],
    }

"""경제 한 컷 음성판 (BK 12/16): 큰 질문 + 보기 3개 첫 화면, 목소리 한 명(ElevenLabs Manbo), 코드 그림만.

스톡 영상 없음(BK 12/16). 음높이 조절 없음. 목소리 파일과 단어 시간표(words.json)를 받아
장면을 단어 시각에 맞춰 바꾼다.
사용: python tools/uncle_econ/voiced.py tools/uncle_econ/episodes/09-severance.json
"""
from __future__ import annotations

import json
import math
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

REPO = pathlib.Path(__file__).resolve().parents[2]
F = REPO / "config/fonts"
W, H, FPS = 1080, 1920, 30
YEL, RED, BLU, GRN = (255, 214, 0), (229, 57, 53), (30, 136, 229), (67, 160, 71)
C3 = [RED, BLU, GRN]


def BH(s):
    return ImageFont.truetype(str(F / "BlackHanSans-Regular.ttf"), s)


def JU(s):
    return ImageFont.truetype(str(F / "Jua-Regular.ttf"), s)


def ease(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def pop(t):  # 0→1.12→1 튀어나옴
    t = max(0.0, min(1.0, t))
    return 1 + 0.12 * math.sin(math.pi * t) if t < 1 else 1.0


class Canvas:
    def __init__(self, bg1, bg2, band):
        im = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(im)
        for y in range(H):
            t = y / H
            d.line([(0, y), (W, y)], fill=tuple(int(a * (1 - t) + b * t) for a, b in zip(bg1, bg2)))
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        cx, cy = W / 2, 1050
        for i in range(24):
            a = i * math.pi / 12
            b = a + math.pi / 24
            ld.polygon([(cx, cy), (cx + 2000 * math.cos(a), cy + 2000 * math.sin(a)),
                        (cx + 2000 * math.cos(b), cy + 2000 * math.sin(b))], fill=(255, 255, 255, 14))
        self.grad = im.copy()
        self.band = band
        im.paste(lay, (0, 0), lay)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, W, 120], fill=(10, 10, 14))
        d.text((40, 30), "경제 한 컷", font=BH(52), fill="white")
        t = band
        d.text((W - 40 - d.textlength(t, font=JU(40)), 40), t, font=JU(40), fill=YEL)
        self.bg = im

    def at(self, t):
        """햇살 배경이 천천히 돈다(초당 8도): 화면이 멈춰 보이지 않게."""
        im = self.grad.copy()
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        cx, cy = W / 2, 1050
        off = math.radians(8 * t)
        for i in range(24):
            a = i * math.pi / 12 + off
            b = a + math.pi / 24
            ld.polygon([(cx, cy), (cx + 2000 * math.cos(a), cy + 2000 * math.sin(a)),
                        (cx + 2000 * math.cos(b), cy + 2000 * math.sin(b))], fill=(255, 255, 255, 14))
        im.paste(lay, (0, 0), lay)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, W, 120], fill=(10, 10, 14))
        d.text((40, 30), "경제 한 컷", font=BH(52), fill="white")
        d.text((W - 40 - d.textlength(self.band, font=JU(40)), 40), self.band, font=JU(40), fill=YEL)
        return im


def center(d, y, t, f, fill, stroke=6, sf=(0, 0, 0)):
    w = d.textlength(t, font=f)
    d.text(((W - w) / 2, y), t, font=f, fill=fill, stroke_width=stroke, stroke_fill=sf)


def card(im, x, y, w, h, fill, scale=1.0, outline="white"):
    d = ImageDraw.Draw(im)
    cx, cy = x + w / 2, y + h / 2
    w2, h2 = w * scale / 2, h * scale / 2
    d.rounded_rectangle([cx - w2 + 8, cy - h2 + 10, cx + w2 + 8, cy + h2 + 10], 40, fill=(0, 0, 0))
    d.rounded_rectangle([cx - w2, cy - h2, cx + w2, cy + h2], 40, fill=fill, outline=outline, width=6)
    return cx, cy, w2, h2


def choices(im, y, items, lit=None, answer=None, t_ans=0.0):
    d = ImageDraw.Draw(im)
    gw, gap, x0 = 270, 24, 70
    for i, (lab, txt) in enumerate(items):
        x = x0 + i * (gw + gap)
        col = C3[i]
        sc = 1.0
        if answer is not None:
            if i == answer:
                sc = pop(t_ans * 2.5) * 1.06
                col = GRN
            else:
                col = (90, 90, 90)
        elif lit == i:
            sc = 1.08
        cx, cy, w2, h2 = card(im, x, y, gw, 220, col, sc, YEL if (lit == i or answer == i) else "white")
        d.text((cx - w2 + 28, cy - h2 + 18), lab, font=BH(54), fill="white")
        f = BH(70)
        w = d.textlength(txt, font=f)
        d.text((cx - w / 2, cy - h2 + 95), txt, font=f, fill="white", stroke_width=4, stroke_fill=(0, 0, 0))


def caption(im, text):
    if not text:
        return
    d = ImageDraw.Draw(im)
    f = JU(62)
    w = d.textlength(text, font=f)
    if w > W - 100:
        f = JU(int(62 * (W - 100) / w))
        w = d.textlength(text, font=f)
    y = 1420
    d.rounded_rectangle([(W - w) / 2 - 30, y - 16, (W + w) / 2 + 30, y + 84], 24, fill=(0, 0, 0))
    d.text(((W - w) / 2, y), text, font=f, fill="white")


# ── 장면 그리기 (퇴직금 편) ─────────────────────────────────────

def months(im, y0, filled, mark_last=True, k=1.0, t=0.0):
    d = ImageDraw.Draw(im)
    x0, s, g = 90, 180, 18
    for i in range(12):
        r, c = divmod(i, 4)
        x, y = x0 + c * (s + g), y0 + r * (s + g)
        last = i == 11
        on = i < filled
        fill = YEL if (last and mark_last and not on) else (255, 255, 255)
        if last and on:
            fill = (200, 245, 200)
        d.rounded_rectangle([x, y, x + s, y + s], 24, fill=fill, outline=(0, 0, 0), width=6)
        d.text((x + 16, y + 10), f"{i + 1}월", font=JU(40), fill=(90, 90, 90))
        if on:
            d.line([(x + 50, y + 110), (x + 85, y + 150), (x + 150, y + 70)], fill=GRN if last else RED, width=16)
        elif last and mark_last:
            f = BH(int(110 * (1 + 0.15 * abs(math.sin(t * 5)))))
            w = d.textlength("?", font=f)
            d.text((x + (s - w) / 2, y + 100 - f.size / 2), "?", font=f, fill=RED)


def stamp(im, text, cx, cy, t, color=RED, size=200):
    sc = 2.2 - 1.2 * ease(t * 3)
    f = BH(int(size * sc))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    w = ld.textlength(text, font=f)
    a = int(255 * min(1, t * 4))
    ld.text((cx - w / 2, cy - f.size / 2), text, font=f, fill=color + (a,), stroke_width=10, stroke_fill=(255, 255, 255, a))
    lay = lay.rotate(-8, center=(cx, cy))
    im.paste(lay, (0, 0), lay)


def scene_severance(t, ep, bg, ws, uncle):
    """t: 초. ws: 단어 시작 시각 dict(라벨→초)."""
    im = bg.copy()
    d = ImageDraw.Draw(im)
    T = ws
    items = [("A", "절반"), ("B", "0원"), ("C", "1달치")]
    if t < T["zero"]:
        # 첫 화면: 큰 질문 + 달력 + 보기 (0초부터 다 보임, 0~0.4초 글자가 튀어나옴)
        k = (0.55 + 0.45 * ease(t * 3)) * pop(t * 2)
        center(d, 190, "11개월 일하고", BH(int(110 * k)), "white")
        center(d, 330, "그만두면 퇴직금은?", BH(int(110 * k)), YEL)
        months(im, 560, 11, t=t)
        lit = None
        if t >= T["ans"]:
            lit = int((t - T["ans"]) * 8) % 3  # 두구두구: 보기가 돌아가며 깜빡
        else:
            for i, key in enumerate(("c1", "c2", "c3")):
                if T[key] <= t < T[key] + 0.55:
                    lit = i
        choices(im, 1250, items, lit=lit)
        d = ImageDraw.Draw(im)
        if t < T["ans"]:
            d.text((70, 1510), "정답은 잠시 뒤!", font=JU(64), fill="white")
    elif t < T["rule"]:
        center(d, 190, "11개월 일하고", BH(110), "white")
        center(d, 330, "그만두면 퇴직금은?", BH(110), YEL)
        months(im, 560, 11, t=t)
        choices(im, 1250, items, answer=1, t_ans=t - T["zero"])
        stamp(im, "0원!", W / 2, 840, t - T["zero"])
    elif t < T["year"]:
        center(d, 200, "퇴직금 받는 조건", BH(110), YEL)
        rows = [("1년 이상 일하기", T["rule"]), ("주 15시간 이상", T["hours"])]
        for i, (txt, ts) in enumerate(rows):
            k = ease((t - ts) * 3)
            if k <= 0:
                continue
            y = 520 + i * 330
            x = int(-900 * (1 - k)) + 90
            card(im, x, y, 900, 260, (250, 248, 240), 1.0, (0, 0, 0))
            d = ImageDraw.Draw(im)
            d.ellipse([x + 40, y + 60, x + 180, y + 200], fill=GRN, outline=(0, 0, 0), width=6)
            d.line([(x + 70, y + 130), (x + 100, y + 165), (x + 155, y + 95)], fill="white", width=16)
            d.text((x + 220, y + 80), txt, font=BH(96), fill=(30, 30, 30))
        if t >= T["hours"] + 0.4:
            k = pop((t - T["hours"] - 0.4) * 2)
            f = BH(int(84 * k))
            center(d, 1180, "둘 다 채워야 받아요!", f, YEL)
    elif t < T["day"]:
        center(d, 190, "딱 1년 채우면", BH(110), "white")
        center(d, 330, "약 한 달 치 월급!", BH(110), YEL)
        months(im, 560, 12 if t > T["year"] + 0.5 else 11, mark_last=True, t=t)
        if t > T["year"] + 0.5:
            stamp(im, "+1달치", W / 2 + 12 * math.sin(t * 9), 1270, t - T["year"] - 0.5, GRN, 170)
    elif t < T["cta"]:
        k = t - T["day"]
        center(d, 260, "하루 차이로", BH(120), "white")
        f = BH(int(150 * pop(k * 2)))
        center(d, 420, "수백만 원", f, YEL, 8)
        # 364일 vs 365일 막대 (월급 300만 원 예시)
        for i, (lab, val, frac, col) in enumerate((("364일", "0원", 0.0, (120, 120, 120)), ("365일", "약 300만 원", 1.0, GRN))):
            y = 680 + i * 260
            d.text((80, y + 40), lab, font=BH(80), fill="white")
            g = ease((k - 0.3 - 0.5 * i) * 2) * frac
            bw = 40 + int(300 * g)
            d.rounded_rectangle([300, y + 30, 300 + bw, y + 140], 20, fill=col, outline=(0, 0, 0), width=5)
            if k > 0.3 + 0.5 * i:
                d.text((320 + bw, y + 50), val, font=BH(64), fill=YEL if frac else (200, 200, 200))
        d.text((80, 1220), "월급 300만 원 예시", font=JU(52), fill=(220, 220, 220))
    else:
        k = t - T["cta"]
        center(d, 220, "도움 됐으면", BH(110), "white")
        # 구독·좋아요 버튼
        for i, (txt, col, ts) in enumerate((("구독", RED, T["cta"]), ("좋아요", BLU, T["sub"]))):
            kk = ease((t - ts) * 4)
            if kk <= 0:
                continue
            x = 120 + i * 440
            card(im, x, 440, 400, 200, col, (0.6 + 0.4 * kk) * (1 + 0.05 * math.sin(t * 8 + i)))
            dd = ImageDraw.Draw(im)
            f = BH(96)
            w = dd.textlength(txt, font=f)
            dd.text((x + 200 - w / 2, 485), txt, font=f, fill="white")
        if t >= T["prof"]:
            kk = t - T["prof"]
            dd = ImageDraw.Draw(im)
            center(dd, 800, "자세한 계산은", BH(100), "white")
            center(dd, 930, "프로필 링크에", BH(120), YEL)
            yy = 1120 + 40 * abs(math.sin(kk * 6))
            dd.polygon([(W / 2 - 90, yy), (W / 2 + 90, yy), (W / 2, yy + 150)], fill=YEL, outline=(0, 0, 0))
            dd.rectangle([W / 2 - 40, yy - 120, W / 2 + 40, yy], fill=YEL)
    return im


def word_times(words, marks):
    """marks: 라벨 → 단어 앞부분. 처음 나오는 단어의 시작 시각."""
    out = {}
    for lab, (pref, nth) in marks.items():
        hits = [w["start"] for w in words if w["text"].startswith(pref)]
        out[lab] = hits[nth]
    return out


def captions_from(words, groups):
    """groups: [(시작 단어 index, 끝 index, 글)] → 시각 구간."""
    out = []
    for a, b, txt in groups:
        out.append((words[a]["start"], words[b]["end"] + 0.15, txt))
    return out


def clip_reader(path, start=0.0, dur=2.5):
    tmp = pathlib.Path(tempfile.mkdtemp())
    subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(dur), "-i", str(path),
                    "-vf", f"fps={FPS},scale=540:960", str(tmp / "%04d.png")], check=True)
    frames = sorted(tmp.glob("*.png"))

    def get(k):
        i = int(k * FPS)
        if not frames:
            return None
        return Image.open(frames[min(i, len(frames) - 1)]).convert("RGB")
    return get


def main(ep_path):
    ep = json.loads(pathlib.Path(ep_path).read_text(encoding="utf-8"))
    vdir = REPO / ep["voice_dir"]
    words = json.loads((vdir / "words.json").read_text(encoding="utf-8"))
    voice = vdir / "voice.mp3"
    T = word_times(words, {k: tuple(v) for k, v in ep["marks"].items()})
    caps = captions_from(words, ep["captions"])
    tail = words[-1]["end"] + 0.1  # 끝 0.45초는 첫 화면으로 돌아가 반복 이음
    total = tail + 0.45
    cv = Canvas(tuple(ep["bg"][0]), tuple(ep["bg"][1]), ep["site_corner"])
    uncle = clip_reader(REPO / ep["uncle_clip"], 0.0, 2.5) if ep.get("uncle_clip") else None
    out = REPO / "media" / ep["id"]
    out.mkdir(parents=True, exist_ok=True)
    fr = pathlib.Path(tempfile.mkdtemp())
    n = int(total * FPS)
    for i in range(n):
        t = i / FPS
        if t >= tail:
            im = scene_severance(0.45 + (t - tail), ep, cv.at(t), T, uncle)
            cap = ""
        else:
            im = scene_severance(t, ep, cv.at(t), T, uncle)
            cap = next((c for a, b, c in caps if a <= t < b), "")
        caption(im, cap)
        im.save(fr / f"{i:05d}.png")
        if i in (0, int(T["ans"] * FPS) + 8, int(T["zero"] * FPS) + 8, int(T["rule"] * FPS) + 20, int(T["year"] * FPS) + 25,
                 int(T["day"] * FPS) + 20, int(T["prof"] * FPS) + 10):
            im.save(out / f"check-{t:05.2f}.png")
    # 효과음: 정답 띵, 도장 쿵 (코드로 만든 소리)
    sfx = fr / "sfx.wav"
    ding, thud = T["zero"], T["zero"] + 0.02
    subprocess.run([
        "ffmpeg", "-v", "error", "-y",
        "-f", "lavfi", "-i", f"sine=frequency=1320:duration=0.35,volume=0.25,afade=t=out:st=0.1:d=0.25,adelay={int(ding * 1000)}|{int(ding * 1000)}",
        "-f", "lavfi", "-i", f"sine=frequency=90:duration=0.25,volume=0.6,afade=t=out:st=0.05:d=0.2,adelay={int(thud * 1000)}|{int(thud * 1000)}",
        "-filter_complex", f"[0][1]amix=inputs=2:normalize=0,apad=whole_dur={total}", "-t", str(total), str(sfx)], check=True)
    bgm = REPO / ep["bgm"]
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(fr / "%05d.png"),
        "-i", str(voice), "-i", str(sfx), "-stream_loop", "-1", "-i", str(bgm),
        "-filter_complex",
        f"[1]apad[v];[3]volume=0.10,atrim=0:{total}[b];[v][2][b]amix=inputs=3:normalize=0:duration=first,atrim=0:{total},afade=t=out:st={total - 0.4}:d=0.4[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
        "-c:a", "aac", "-b:a", "160k", "-t", str(total), str(out / "video.mp4")], check=True)
    print(out / "video.mp4", round(total, 2))


if __name__ == "__main__":
    main(sys.argv[1])

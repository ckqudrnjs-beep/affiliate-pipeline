"""삼촌 경제 한 컷 (BK 2026-12-12): 에피소드 JSON 하나 → 14초 반복형 쇼츠 + 2쪽 정리 PDF.

BK 결정: 삼촌 채널 = 경제 인사이트를 재미있게(지루하면 안 됨), 구독 어필 + 편마다 자료(PDF)로 사이트 유도.
지킬 것:
- 영상 안에 사이트 주소·홍보 문구 없음(설명란·고정 댓글만). 날아가는 동전·'돈이 샌다'·금화 금지.
- 무음(말풍선 + 효과음 + BGM). 첫 3초에 실사 AI 삼촌 얼굴 없음(반응 컷은 3초 뒤).
- 숫자마다 1차 출처 하나(episode["sources"][*]["claims"]). 출처 없는 숫자는 check() 가 막는다.
- 자료는 보는 사람 누구나 받는다(구독 조건 보상 금지 — 유튜브 스팸 정책).
- 공개 업로드 때 containsSyntheticMedia=true(AI 삼촌 얼굴).

사용: python3 tools/uncle_econ/econ.py <episodes/NN-slug.json> <출력폴더>
  → <출력폴더>/video.mp4, thumb.jpg, sheet.pdf, page1.jpg, page2.jpg
"""
from __future__ import annotations

import html
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont

REPO = pathlib.Path(__file__).resolve().parents[2]
FONTS = REPO / "config/fonts"
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
W, H, FPS = 1080, 1920, 30
BG, INK, RED, YEL, GRN, GRY, BLU = (255, 246, 228), (40, 30, 25), (226, 64, 52), (255, 199, 44), (46, 150, 96), (150, 140, 130), (90, 110, 160)
COLORS = {"gray": GRY, "red": RED, "green": GRN, "blue": BLU, "yellow": YEL}
BANNED = ("돈이 샌다", "새는 돈", "금화", "don3chon", ".com", "프로필 링크", "설치 없이")


def BH(s): return ImageFont.truetype(str(FONTS / "BlackHanSans-Regular.ttf"), s)
def JU(s): return ImageFont.truetype(str(FONTS / "Jua-Regular.ttf"), s)


def ease(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def check(ep: dict) -> list[str]:
    """영상·PDF 글에 숫자가 있으면 출처 claims 안에 그 숫자가 있어야 한다. 금지 표현도 막는다."""
    errs = []
    claims = " ".join(c for s in ep["sources"] for c in s.get("claims", []))
    texts = []
    for sc in ep["scenes"]:
        texts += [v for k, v in sc.items() if isinstance(v, str) and k not in ("kind", "clip", "color")]
    for t in texts:
        for b in BANNED:
            if b in t:
                errs.append(f"금지 표현 '{b}': {t}")
        for n in re.findall(r"\d[\d,]*", t):
            if n not in claims and len(n.replace(",", "")) > 1:
                errs.append(f"출처 없는 숫자 '{n}': {t}")
    if not ep.get("terms") or len(ep["terms"]) < 3:
        errs.append("경제 용어 3개 이상 필요")
    first = ep["scenes"][0]
    if first["kind"] == "react" or first.get("dur", 3) < 2:
        errs.append("첫 장면은 질문 장면이어야 함(실사 얼굴 금지)")
    return errs


# ---------- 그림 ----------
def ctext(d, y, s, font, fill=INK):
    d.text(((W - d.textlength(s, font=font)) / 2, y), s, font=font, fill=fill)


def popcorn(d, cx, cy, sc, t):
    tw, bw, h = 360 * sc, 260 * sc, 420 * sc
    top, bot = cy - h / 2, cy + h / 2
    for i in range(6):
        pts = [(cx - tw / 2 + tw * i / 6, top), (cx - tw / 2 + tw * (i + 1) / 6, top),
               (cx - bw / 2 + bw * (i + 1) / 6, bot), (cx - bw / 2 + bw * i / 6, bot)]
        d.polygon(pts, fill=RED if i % 2 == 0 else (255, 255, 255))
    d.line([(cx - tw / 2, top), (cx - bw / 2, bot), (cx + bw / 2, bot), (cx + tw / 2, top)], fill=INK, width=int(8 * sc))
    rng = np.random.default_rng(3)
    for k in range(26):
        a = rng.uniform(-1, 1)
        px, py = cx + a * tw * 0.48, top - rng.uniform(10, 120) * sc * (1 - abs(a) * 0.5)
        jump = max(0.0, math.sin((t * 3 + k * 0.37) * math.pi)) * 40 * sc
        r = rng.uniform(26, 40) * sc
        d.ellipse([px - r, py - r - jump, px + r, py + r - jump], fill=(255, 250, 235), outline=(214, 170, 80), width=int(4 * sc))


_EMO = {}


def emoji(im, ch, cx, cy, size, t):
    """그 편의 물건. 'popcorn' 은 직접 그린 통, 나머지는 컬러 이모지를 키워 붙인다."""
    if ch == "popcorn":
        popcorn(ImageDraw.Draw(im), cx, cy, size / 420, t)
        return
    if ch not in _EMO:
        f = ImageFont.truetype(EMOJI, 109)
        g = Image.new("RGBA", (140, 140))
        ImageDraw.Draw(g).text((0, 0), ch, font=f, embedded_color=True)
        _EMO[ch] = g.crop(g.getbbox())
    g = _EMO[ch]
    s = size / max(g.size)
    g = g.resize((int(g.width * s), int(g.height * s)), Image.LANCZOS)
    bob = int(math.sin(t * 6) * 10)
    im.paste(g, (int(cx - g.width / 2), int(cy - g.height / 2) + bob), g)


def bar(d, y, parts, t):
    x, w, h = 90, 900, 170
    d.rounded_rectangle([x, y, x + w, y + h], 24, fill=(235, 226, 210))
    cur, full = x, w * ease(t)
    for frac, col, label in parts:
        pw = w * frac
        vis = max(0, min(pw, x + full - cur))
        if vis > 0:
            d.rectangle([cur, y, cur + vis, y + h], fill=COLORS.get(col, GRN))
        f = JU(46)
        if vis >= pw * 0.95 and label and d.textlength(label, font=f) < pw - 10:
            d.text((cur + (pw - d.textlength(label, font=f)) / 2, y + (h - 52) / 2), label, font=f, fill=(255, 255, 255))
        cur += pw
    d.rounded_rectangle([x, y, x + w, y + h], 24, outline=INK, width=6)


def bubble(d, x, y, w, h, s, font):
    d.rounded_rectangle([x, y, x + w, y + h], 40, fill=(255, 255, 255), outline=INK, width=6)
    d.polygon([(x + w * .3, y + h - 3), (x + w * .42, y + h - 3), (x + w * .28, y + h + 60)], fill=(255, 255, 255))
    d.line([(x + w * .3, y + h), (x + w * .28, y + h + 60), (x + w * .42, y + h)], fill=INK, width=6)
    lines = s.split("\n")
    lh = font.size * 1.25
    for i, ln in enumerate(lines):
        d.text((x + (w - d.textlength(ln, font=font)) / 2, y + (h - lh * len(lines)) / 2 + 6 + i * lh), ln, font=font, fill=INK)


def render_video(ep: dict, out: pathlib.Path, tmp: pathlib.Path):
    scenes = ep["scenes"]
    starts, t0 = [], 0.0
    for sc in scenes:
        starts.append(t0)
        t0 += sc["dur"]
    dur = t0
    react_frames = {}
    for sc in scenes:
        if sc["kind"] == "react" and sc.get("clip") and sc["clip"] not in react_frames:
            dd = tmp / f"react-{len(react_frames)}"
            dd.mkdir()
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(REPO / "media/uncle" / sc["clip"]),
                            "-vf", f"fps={FPS},scale=1080:-1", str(dd / "%04d.png")], check=True)
            react_frames[sc["clip"]] = sorted(dd.iterdir())
    # 표정 정지 컷 (BK 12/12 10:49 '삼촌 말하는 모습말고 표정만'): 클립에서 입을 다문 표정 프레임만 뽑아 쓴다
    stills = {}
    for sc in scenes:
        for clip, at in sc.get("faces", []):
            key = (clip, at)
            if key not in stills:
                png = tmp / f"still-{len(stills)}.png"
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", str(REPO / "media/uncle" / clip),
                                "-frames:v", "1", "-vf", "scale=1080:-1", str(png)], check=True)
                stills[key] = Image.open(png).convert("RGB")
    band = f"경제 한 컷 | {ep['band']}"
    obj = ep["object"]
    fr_dir = tmp / "f"
    fr_dir.mkdir()
    for i in range(int(dur * FPS)):
        t = i / FPS
        k = max(j for j, s in enumerate(starts) if s <= t + 1e-9)
        sc, lt = scenes[k], t - starts[k]
        im = Image.new("RGB", (W, H), BG)
        d = ImageDraw.Draw(im)
        kind = sc["kind"]
        if kind == "react" and sc.get("faces"):
            n = len(sc["faces"])
            j = min(n - 1, int(lt / (sc["dur"] / n)))
            lj = lt - j * sc["dur"] / n
            z = 1.0 + 0.06 * ease(lj / 0.25) + 0.02 * lj  # 바뀔 때 살짝 다가가는 '툭' + 천천히 확대
            st = stills[tuple(sc["faces"][j])]
            sw, sh = int(st.width * z), int(st.height * z)
            big = st.resize((sw, sh), Image.LANCZOS)
            im.paste(big, (-(sw - W) // 2, 330 - (sh - st.height) // 3))
        elif kind == "react":
            frs = react_frames[sc["clip"]]
            im.paste(Image.open(frs[min(len(frs) - 1, int(lt * FPS))]).convert("RGB"), (0, 330))
        if kind == "react":
            d = ImageDraw.Draw(im)
            bubble(d, 110, 330, 860, 220, sc["bubble"], BH(70))
            if sc.get("sub") and lt > 1.0:
                d.rounded_rectangle([120, 1700, W - 120, 1840], 36, fill=RED)
                ctext(d, 1722, sc["sub"], JU(58), fill=(255, 255, 255))
        if kind == "question":
            ctext(d, 420, sc["l1"], BH(104))
            ctext(d, 550, sc["l2"], BH(104), fill=RED)
            emoji(im, obj, W / 2, 1180, 420 * (0.6 + 0.5 * ease(lt / 0.5)) + 15 * math.sin(t * 9), t)
            d = ImageDraw.Draw(im)
            if sc.get("tag"):
                f = BH(90)
                tw = d.textlength(sc["tag"], font=f)
                d.rounded_rectangle([W - 110 - tw - 50, 1450, W - 110, 1580], 30, fill=YEL, outline=INK, width=6)
                d.text((W - 110 - tw - 25, 1465), sc["tag"], font=f, fill=INK)
        elif kind == "bar":
            ctext(d, 420, sc["title"], BH(100))
            ctext(d, 545, sc.get("sub", ""), JU(60), fill=GRY)
            bar(d, 720, [(p[0], p[1], p[2]) for p in sc["parts"]], lt / 1.5)
            if lt > 1.5:
                ctext(d, 980, sc["big"], BH(110), fill=COLORS.get(sc.get("color", "green"), GRN))
                ctext(d, 1120, sc.get("small", ""), JU(56), fill=GRY)
            emoji(im, obj, W / 2, 1520, 230, t)
        elif kind == "term":
            d.rounded_rectangle([70, 380, W - 70, 1380], 50, fill=(255, 255, 255), outline=INK, width=8)
            d.rounded_rectangle([W / 2 - 230, 340, W / 2 + 230, 430], 40, fill=GRN)
            ctext(d, 352, "오늘의 경제 용어", JU(58), fill=(255, 255, 255))
            ctext(d, 520, sc["term"], BH(150), fill=RED)
            for j, ln in enumerate(sc["meaning"].split("\n")):
                ctext(d, 760 + j * 95, ln, BH(72))
            if lt > 0.8:
                ctext(d, 1110, sc.get("example", ""), JU(58), fill=GRY)
            emoji(im, obj, W / 2, 1620, 260, t)
        elif kind == "loop":
            ctext(d, 760, sc["line"], BH(96))
            emoji(im, obj, W / 2, 1180, 420 * (0.55 + 0.05 * lt), t)
        d.rectangle([0, 0, W, 300], fill=INK)
        ctext(d, 150 if not ep.get("site_corner") else 120, band, BH(84), fill=(255, 255, 255))
        if ep.get("site_corner"):  # BK 12/12 10:49 제안: 주소를 오른쪽에 고정 (쇼츠 오른쪽 버튼에 안 가리게 띠 안 오른쪽 아래)
            f = JU(46)
            sw_ = d.textlength(ep["site_corner"], font=f)
            d.text((W - 60 - sw_, 228), ep["site_corner"], font=f, fill=YEL)
        im.save(fr_dir / f"{i:04d}.png")
    # 효과음(합성): 장면 시작마다 '톡', 막대 차오를 때 '촥'
    sr = 44100
    au = np.zeros(int(dur * sr))

    def add(at, s):
        j = int(at * sr)
        au[j:j + len(s)] += s[: max(0, len(au) - j)]
    tt = np.arange(int(0.06 * sr)) / sr
    pop = np.sin(2 * np.pi * (900 - 6000 * tt) * tt) * np.exp(-tt * 70)
    n = int(0.5 * sr)
    sw = np.convolve(np.random.default_rng(1).standard_normal(n), np.ones(30) / 30, "same") * np.sin(np.linspace(0, np.pi, n)) * 0.25
    for k, sc in enumerate(scenes):
        add(starts[k], pop * 0.8)
        if sc["kind"] == "bar":
            add(starts[k] + 0.1, sw)
            add(starts[k] + 1.5, pop * 0.8)
        if sc["kind"] == "question":
            for a in (0.25, 0.5, 0.8, 1.2):
                add(starts[k] + a, pop * 0.5)
    wav = tmp / "sfx.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(au, -1, 1) * 32000).astype(np.int16).tobytes())
    bgm = REPO / "media/bgm/uncle" / ep.get("bgm", "coin-stroll.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(fr_dir / "%04d.png"), "-i", str(wav), "-i", str(bgm),
                    "-filter_complex", f"[2:a]atrim=0:{dur},volume=0.35,afade=t=in:d=0.3,afade=t=out:st={dur - 0.4}:d=0.4[b];[1:a][b]amix=inputs=2:duration=first[a]",
                    "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-t", str(dur), str(out / "video.mp4")], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0.5", "-i", str(out / "video.mp4"), "-frames:v", "1", "-q:v", "3", str(out / "thumb.jpg")], check=True)


# ---------- PDF ----------
CSS = """@font-face{font-family:J;src:url(file://%(f)s/Jua-Regular.ttf)}@font-face{font-family:B;src:url(file://%(f)s/BlackHanSans-Regular.ttf)}
@font-face{font-family:G;src:url(file://%(f)s/GowunBatang-Regular.ttf)}@page{size:A4;margin:0}body{margin:0;font-family:G;color:#28201a;background:#fff6e4}
.p{width:210mm;height:297mm;box-sizing:border-box;padding:16mm 16mm 12mm;page-break-after:always;overflow:hidden;position:relative}
h1{font-family:B;font-size:28pt;margin:0}h1 span{color:#e24034}.sub{font-family:J;color:#8a7d70;font-size:13pt;margin:2mm 0 5mm}
.box{background:#fff;border:2.5px solid #28201a;border-radius:6mm;padding:4mm 7mm;margin-bottom:4mm}h2{font-family:J;font-size:16pt;margin:0 0 1mm}
.big{font-family:B;font-size:20pt;color:#2e9660}.bar{display:flex;height:11mm;border:2px solid #28201a;border-radius:3mm;overflow:hidden;font-family:J;color:#fff;font-size:11pt;margin:3mm 0}
.bar div{display:flex;align-items:center;justify-content:center}p,li{font-size:11.5pt;line-height:1.55}.box p{margin:1.5mm 0}ul{margin:0;padding-left:5mm}
.src{font-size:9pt;color:#6d6359;line-height:1.5}.foot{font-family:J;color:#8a7d70;font-size:11pt;position:absolute;right:16mm;bottom:10mm}"""
HEX = {"gray": "#968c82", "red": "#e24034", "green": "#2e9660", "blue": "#5a6ea0", "yellow": "#ffc72c"}


def sheet_html(ep: dict) -> str:
    e = html.escape
    no = ep["no"]
    boxes = []
    for i, b in enumerate(ep["summary"], 1):
        bar_html = ""
        if b.get("bar"):
            bar_html = '<div class="bar">' + "".join(f'<div style="width:{p[0] * 100:.0f}%;background:{HEX[p[1]]}">{e(p[2])}</div>' for p in b["bar"]) + "</div>"
        big = f' <span class="big">{e(b["big"])}</span>' if b.get("big") else ""
        boxes.append(f'<div class="box"><h2>{"①②③④⑤"[i - 1]} {e(b["h"])}</h2>{bar_html}<p>{b["p"]}{big}</p></div>')
    src = " · ".join(f'{e(s["name"])}' + (f' ({e(s["url"])})' if s.get("url") else "") for s in ep["sources"])
    terms = "".join(f'<div class="box"><h2>{"①②③④⑤"[i]} {e(t["term"])}</h2><p>{e(t["meaning"])} <b>예:</b> {e(t["example"])}</p></div>' for i, t in enumerate(ep["terms"][:5]))
    quiz = "".join(f"<li>Q{i}. {e(q['q'])}</li>" for i, q in enumerate(ep["quiz"], 1))
    ans = " · ".join(f"Q{i} {e(q['a'])}" for i, q in enumerate(ep["quiz"], 1))
    foot = '<div class="foot">돈삼촌 don3chon.com · 경제 한 컷 모아 보기</div>'
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS % {"f": FONTS}}</style></head><body>
<div class="p"><h1>{e(ep["pdf_title"][0])} <span>{e(ep["pdf_title"][1])}</span></h1><div class="sub">돈삼촌 경제 한 컷 #{no} · 한 장 정리</div>
{"".join(boxes)}<div class="box"><h2>오늘 한 가지</h2><p>{e(ep["today"])}</p></div>
<div class="src">출처: {src}. {e(ep.get("limits", ""))}</div>{foot}</div>
<div class="p"><h1>오늘 배운 <span>경제 용어</span></h1><div class="sub">돈삼촌 경제 한 컷 #{no} · {e(ep["band"])} 편에서 나온 말 {len(ep["terms"][:5])}개</div>
{terms}<div class="box"><h2>3초 퀴즈</h2><ul>{quiz}</ul><p class="src">답: {ans}</p></div>{foot}</div></body></html>"""


def render_pdf(ep: dict, out: pathlib.Path, tmp: pathlib.Path):
    page = tmp / "sheet.html"
    page.write_text(sheet_html(ep), encoding="utf-8")
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:794,height:1123}}}});
await p.goto('file://{page}');await p.waitForTimeout(400);await p.pdf({{path:'{out / "sheet.pdf"}',format:'A4',printBackground:true}});
const els=await p.$$('.p');for(let i=0;i<els.length;i++)await els[i].screenshot({{path:'{out}/page'+(i+1)+'.png'}});await b.close()}})()"""
    subprocess.run(["node", "-e", js], check=True)
    for i in (1, 2):
        Image.open(out / f"page{i}.png").convert("RGB").save(out / f"page{i}.jpg", quality=85)
        (out / f"page{i}.png").unlink()


def main():
    ep = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = pathlib.Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    errs = check(ep)
    if errs:
        print("\n".join(errs))
        sys.exit(1)
    tmp = pathlib.Path(tempfile.mkdtemp())
    try:
        render_pdf(ep, out, tmp)
        render_video(ep, out, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("ok", out)


if __name__ == "__main__":
    main()

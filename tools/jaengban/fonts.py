#!/usr/bin/env python3
"""쟁반 드리프트 손글씨 줄이기: python tools/jaengban/fonts.py <YeonSung-Regular.ttf>  (fonttools, brotli 필요)

연성 = 전표와 장부에 펜으로 쓴 글(게임 글에 나오는 글자만). 인쇄된 글은 인형가게가 쓰는 도현 파일을 같이 쓴다. 둘 다 SIL OFL 1.1.
글을 바꿔 없는 글자가 생기면 도현으로 보이므로 다시 돌린다.
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "playground" / "static"


def main():
    src = "".join((ROOT / "jaengban-app" / f).read_text(encoding="utf-8")
                  for f in ("index.html", "main.js", "grade.js", "maps.js", "order.js", "room.js", "sim.js"))
    text = "".join(sorted(set(re.findall("[가-힣]", src)))) + "".join(map(chr, range(32, 127))) + "…·"
    subprocess.run([sys.executable, "-m", "fontTools.subset", sys.argv[1], "--text=" + text, "--flavor=woff2",
                    f"--output-file={ROOT / 'fonts' / 'jaengban-pen.woff2'}"], check=True)


if __name__ == "__main__":
    main()

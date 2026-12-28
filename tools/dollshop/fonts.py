#!/usr/bin/env python3
"""인형가게 글꼴 줄이기: python tools/dollshop/fonts.py <DoHyeon.ttf> <YeonSung.ttf>  (fonttools, brotli 필요)

도현 = 단추·숫자·안내(KS 완성형 2,350자), 연성 = 간판·외침(게임 글에 나오는 글자만).
글을 바꿔 연성에 없는 글자가 생기면 도현으로 보이므로 다시 돌린다. 둘 다 SIL OFL 1.1.
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "playground" / "static"


def main():
    ascii_ = "".join(map(chr, range(32, 127))) + "…·×★☆▶"
    ks = "".join(bytes([a, b]).decode("euc-kr", "ignore") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
    src = "".join((ROOT / "dollshop-app" / f).read_text(encoding="utf-8") for f in ("index.html", "main.js", "levels.js"))
    used = "".join(sorted(set(re.findall("[가-힣]", src))))
    for ttf, out, text in ((sys.argv[1], "dollshop-dohyeon", ks), (sys.argv[2], "dollshop-yeonsung", used)):
        subprocess.run([sys.executable, "-m", "fontTools.subset", ttf, "--text=" + text + ascii_, "--flavor=woff2",
                        f"--output-file={ROOT / 'fonts' / (out + '.woff2')}"], check=True)


if __name__ == "__main__":
    main()

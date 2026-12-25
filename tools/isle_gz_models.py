#!/usr/bin/env python3
"""섬 게임 모델(.glb)의 눌러 둔 짝(.glb.gz)을 만든다. 사이트 서버(Cloudflare)는 .glb 를 눌러 보내지 않아 느린 전화망에서 첫 화면이 늦었음(12/25).
쓰는 법: python3 tools/isle_gz_models.py          # .glb 를 바꾼 뒤 꼭 다시
         python3 tools/isle_gz_models.py --check  # 어긋난 것이 있으면 1 로 끝남(tests/test_isle_smooth.py 가 확인)
받는 쪽: island.js gzModels(). 짝이 없거나 풀 수 없으면 원래 .glb 를 받는다."""
import gzip
import re
import sys
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "playground/static/duel-app"


def names():
    src = (APP / "island.js").read_text(encoding="utf-8")
    return re.search(r"const GZ_MODELS = \[(.*?)\]", src).group(1).replace('"', "").replace(" ", "").split(",")


def main(check=False):
    bad = []
    for n in names():
        raw = (APP / "models" / n).read_bytes()
        out = APP / "models" / (n + ".gz")
        if out.is_file() and gzip.decompress(out.read_bytes()) == raw:
            continue
        bad.append(n)
        if not check:
            out.write_bytes(gzip.compress(raw, 9, mtime=0))
            print(f"{n}: {len(raw) // 1024}KB -> {out.stat().st_size // 1024}KB")
    if check and bad:
        print("다시 만들어야 함:", ", ".join(bad))
    return bad


if __name__ == "__main__":
    c = "--check" in sys.argv[1:]
    sys.exit(1 if main(c) and c else 0)

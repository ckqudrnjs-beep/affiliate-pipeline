"""5락실 특별편 쇼츠: 미리 만든 영상을 BK 확인 후 손으로 한 편 올린다 (12/5 네온 듀얼, BK '쇼츠 올려줘').

data/raksil_special/<이름>.json 에 제목·설명·파일을 적고 raksil-special 워크플로를 그 이름으로 실행.
기록은 매일 쇼츠와 같은 data/youtube/raksil_uploaded.json (key 가 날짜와 달라 매일 편과 겹치지 않음).
"""
from __future__ import annotations

import json
import pathlib
import sys

DIR = pathlib.Path("data/raksil_special")


def load(name: str) -> dict:
    meta = json.loads((DIR / f"{name}.json").read_text(encoding="utf-8"))
    for k in ("key", "qid", "date", "file", "title", "description"):
        if not meta.get(k):
            raise ValueError(f"{name}: {k} 없음")
    if meta["key"] == meta["date"]:
        raise ValueError("key 가 날짜와 같으면 그날 매일 쇼츠와 겹침")
    if not pathlib.Path(meta["file"]).exists():
        raise FileNotFoundError(meta["file"])
    if len(meta["title"]) > 100:
        raise ValueError("제목 100자 초과")
    return meta


def main(argv: list[str]) -> int:
    from .raksil_shorts import upload_meta
    return upload_meta(load(argv[0]))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

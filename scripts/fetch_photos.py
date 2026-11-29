"""글 사진 내려받기 (2026-11-29 BK '글에 넣을 사진은 찾아주면 안돼??' → Pexels 6장 승인).

data/photo_sources.json 의 사진 중 static/photos/ 에 없는 것만 Pexels에서 받는다(가로 1200px).
Pexels 라이선스: 상업 이용·수정 가능, 출처 표기 의무 없음(그래도 캡션에 '사진: 작가 / Pexels'를 적는다).
사진을 받으면 글 파일의 photo 칸은 이미 들어가 있으므로 다음 사이트 빌드부터 보인다(파일이 없으면 blog.py 가 안 그림).
GitHub Actions 'fetch-photos' 에서 실행한다(작업 공간에서는 사진 사이트 접속이 막혀 있음).
"""
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main() -> int:
    out = ROOT / "static" / "photos"
    out.mkdir(parents=True, exist_ok=True)
    bad = 0
    for s in json.loads((ROOT / "data" / "photo_sources.json").read_text(encoding="utf-8")):
        f = out / s["file"]
        if f.exists():
            continue
        url = f"https://images.pexels.com/photos/{s['id']}/pexels-photo-{s['id']}.jpeg?auto=compress&cs=tinysrgb&w=1200"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=60).read()
            if data[:3] != b"\xff\xd8\xff" or len(data) < 10_000:
                raise ValueError(f"JPEG 아님 ({len(data)}바이트)")
            f.write_bytes(data)
            print("받음", s["file"], len(data))
        except Exception as e:  # noqa: BLE001
            bad += 1
            print("실패", s["file"], e, file=sys.stderr)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

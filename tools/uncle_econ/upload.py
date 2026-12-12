"""삼촌 경제 한 컷 올리기 (GitHub Actions 전용, workflow uncle-econ-upload).

- 기본: 작업 브랜치 media/<id>/video.mp4 를 돈 줍는 삼촌 채널에 **비공개**로 올린다(BK 검토용, 12/11 규칙).
- publish=<id>: BK '올려' 뒤 그 영상을 공개로 바꾼다(다시 올리지 않음).
- 항상 containsSyntheticMedia=true (AI 실사 삼촌 얼굴), 아동용 아님.
- 토큰은 YT_REFRESH_TOKEN(돈삼촌). access_token 이 채널을 확인하고 다르면 멈춘다.
기록: data/youtube/uncle_econ.json
사용: python tools/uncle_econ/upload.py <episode.json> <video.mp4>   |   python tools/uncle_econ/upload.py --publish <id>
"""
from __future__ import annotations

import json
import os
import pathlib
import sys
import urllib.request

REPO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "src"))
LOG = REPO / "data/youtube/uncle_econ.json"
PDF_BASE = "https://don3chon.com/free/"


def token():
    from pipeline.youtube import access_token
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        raise SystemExit("돈삼촌 유튜브 비밀값 없음")
    return access_token(*(os.environ[k] for k in need))


def main() -> int:
    from pipeline.youtube import summary, upload
    log = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    tok = token()
    if sys.argv[1] == "--publish":
        eid = sys.argv[2]
        vid = log[eid]["yt"]
        body = {"id": vid, "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False,
                                      "containsSyntheticMedia": True, "embeddable": True}}
        req = urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=status", data=json.dumps(body).encode(),
                                     method="PUT", headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
        urllib.request.urlopen(req, timeout=60).read()
        log[eid]["visibility"] = "public"
        summary(f"공개로 바꿈: https://youtu.be/{vid}")
    else:
        ep = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
        replace = "--replace" in sys.argv  # 고친 영상을 새로 올리고 기록을 새 영상으로 바꿈(옛 비공개 영상 id 는 old 에 남김)
        if ep["id"] in log and not replace:
            summary(f"{ep['id']} 이미 올림: https://youtu.be/{log[ep['id']]['yt']}")
            return 0
        desc = ep["description"].replace("{pdf_url}", f"{PDF_BASE}{ep['id']}.html")
        body = {"snippet": {"title": ep["title"], "description": desc, "tags": ["경제", "경제상식", ep["band"]],
                            "categoryId": "27", "defaultLanguage": "ko", "defaultAudioLanguage": "ko"},
                "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": False,
                           "containsSyntheticMedia": True, "embeddable": True}}
        r = upload(tok, body, pathlib.Path(sys.argv[2]))
        old = [log[ep["id"]]["yt"]] + log[ep["id"]].get("old", []) if ep["id"] in log else []
        log[ep["id"]] = {"yt": r["id"], "title": ep["title"], "visibility": "private"}
        if old:
            log[ep["id"]]["old"] = old
        summary(f"💡 {ep['title']} 비공개 업로드: https://youtu.be/{r['id']}")
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

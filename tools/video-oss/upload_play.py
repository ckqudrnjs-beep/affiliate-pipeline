"""'후드가 직접 한다' 롱폼 올리기 (GitHub Actions 전용, workflow raksil-play-upload).

미리 렌더한 영상·썸네일(저장소 릴리스 첨부 파일)을 받아 5락실 채널에 **비공개**로 올린다(BK 확인 뒤 Studio 또는 publish 입력으로 공개).
기록은 data/youtube/raksil_play.json 에만 남긴다(해설 쇼츠 기록 raksil_voice.json 은 7일 간격 계산용이라 건드리지 않음).
사용: python tools/video-oss/upload_play.py <에피소드.json> <영상.mp4> <썸네일.jpg>
"""
from __future__ import annotations

import json
import os
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "src"))
LOG = REPO / "data/youtube/raksil_play.json"


def main() -> int:
    from pipeline.youtube import access_token, summary, upload
    from pipeline.raksil_longform import set_thumbnail
    ep = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    video, thumb = pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
    log = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    if ep["id"] in log:
        summary(f"{ep['id']} 이미 올림: https://youtu.be/{log[ep['id']]['yt']}")
        return 0
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        summary("5락실 유튜브 비밀값 없음 → 업로드 안 함")
        return 1
    tok = access_token(*(os.environ[k] for k in need))
    body = {"snippet": {"title": ep["title"], "description": ep["description"], "tags": ep.get("tags", []),
                        "categoryId": "20", "defaultLanguage": "ko", "defaultAudioLanguage": "ko"},
            "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": False,
                       "containsSyntheticMedia": False, "embeddable": True}}
    r = upload(tok, body, video)
    ok = set_thumbnail(tok, r["id"], thumb)
    log[ep["id"]] = {"yt": r["id"], "title": ep["title"], "visibility": "private"}
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    summary(f"🎮 {ep['title']} 비공개 업로드: https://youtu.be/{r['id']}" + ("" if ok else " (썸네일 실패)"))
    return 0


if __name__ == "__main__":
    sys.exit(main())

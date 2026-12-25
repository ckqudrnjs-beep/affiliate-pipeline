"""'후드가 직접 한다' 롱폼 올리기 (GitHub Actions 전용, workflow raksil-play-upload).

미리 렌더한 영상·썸네일(저장소 릴리스 첨부 파일)을 받아 5락실 채널에 **비공개**로 올린다(BK 확인 뒤 Studio 또는 publish 입력으로 공개).
기록은 data/youtube/raksil_play.json 에만 남긴다(해설 쇼츠 기록 raksil_voice.json 은 7일 간격 계산용이라 건드리지 않음).
사용: python tools/video-oss/upload_play.py <에피소드.json> <영상.mp4> <썸네일.jpg> [--update]
--update: 이미 올린 편의 제목·설명·태그(에피소드 파일 값)와 썸네일만 바꾼다. 공개 상태는 건드리지 않는다(BK 12/12 '공개된것 바꿔줘').
  단 에피소드에 publish_at(ISO, 예 2026-12-18T10:00:00Z)이 있으면 그 시각으로 공개 예약(BK OK 뒤에만 적는다, 12/17).
"""
from __future__ import annotations

import json
import os
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "src"))
LOG = REPO / "data/youtube/raksil_play.json"


def title_issues(title: str) -> list[str]:
    """노출 3종 규칙(BK 12/12, docs/DIRECTION.md 2-0a): 제목은 검색어 + 숫자, 모르는 이름으로 시작 안 함."""
    bad = []
    if "후드" in title:
        bad.append("제목에 캐릭터 이름 '후드'")
    if "게임" not in title:
        bad.append("제목에 검색어 '게임' 없음")
    if not any(c.isdigit() for c in title):
        bad.append("제목에 숫자 없음")
    if len(title) > 60:
        bad.append("제목 60자 넘음")
    return bad


def update(ep: dict, thumb: pathlib.Path, log: dict) -> int:
    from pipeline.youtube import VIDEOS_URL, access_token, api, summary
    from pipeline.raksil_longform import set_thumbnail
    if ep["id"] not in log:
        summary(f"{ep['id']} 올린 기록 없음 → 바꿀 영상 없음")
        return 1
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        summary("5락실 유튜브 비밀값 없음 → 안 바꿈")
        return 1
    tok = access_token(*(os.environ[k] for k in need))
    vid = log[ep["id"]]["yt"]
    cur = (api(tok, "GET", f"{VIDEOS_URL}?part=snippet&id={vid}").get("items") or [{}])[0].get("snippet")
    if not cur:
        summary(f"{vid} 영상을 못 찾음")
        return 1
    sn = {"title": ep["title"], "description": ep["description"], "tags": ep.get("tags", []),
          "categoryId": cur.get("categoryId", "20"), "defaultLanguage": "ko", "defaultAudioLanguage": "ko"}
    api(tok, "PUT", f"{VIDEOS_URL}?part=snippet", {"id": vid, "snippet": sn})
    ok = set_thumbnail(tok, vid, thumb) if thumb.exists() else False
    when = ""
    if ep.get("publish_at"):   # 12/17: BK 가 비공개 링크를 보고 OK 한 뒤에만 에피소드에 공개 시각을 적고 update 로 예약(12/11 규칙)
        api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {
            "privacyStatus": "private", "publishAt": ep["publish_at"], "selfDeclaredMadeForKids": False,
            "containsSyntheticMedia": bool(ep.get("synthetic", False)), "embeddable": True}})
        log[ep["id"]]["publish_at"] = ep["publish_at"]
        when = f", 공개 예약 {ep['publish_at']}"
    log[ep["id"]]["title"] = ep["title"]
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    summary(f"🎮 {vid} 제목 '{cur.get('title')}' → '{ep['title']}'" + (", 썸네일 바꿈" if ok else ", 썸네일 실패") + when)
    return 0 if ok else 1


def main() -> int:
    from pipeline.youtube import access_token, summary, upload
    from pipeline.raksil_longform import set_thumbnail
    ep = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    video, thumb = pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
    log = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    if ep.get("stats_ids"):   # 읽기만: 영상별 지금 조회수(영상은 바꾸지 않는다)
        from pipeline.youtube import VIDEOS_URL, api
        tok = access_token(*(os.environ[k] for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")))
        for v in api(tok, "GET", f"{VIDEOS_URL}?part=snippet,status,statistics&id={','.join(ep['stats_ids'])}").get("items", []):
            summary(f"📊 {v['id']} {v['status']['privacyStatus']} {v['snippet']['publishedAt']} {v['statistics']} {v['snippet']['title']}")
        import urllib.parse
        for q in ep.get("search", []):   # 수요 근거: 같은 주제 영상의 조회수
            u = VIDEOS_URL.replace("/videos", "/search") + "?" + urllib.parse.urlencode({
                "part": "id", "type": "video", "q": q, "maxResults": 25, "regionCode": "KR", "relevanceLanguage": "ko",
                "order": "viewCount", "publishedAfter": ep["since"]})
            ids = ",".join(i["id"]["videoId"] for i in api(tok, "GET", u).get("items", []))
            for v in api(tok, "GET", f"{VIDEOS_URL}?part=snippet,statistics,contentDetails&id={ids}").get("items", []) if ids else []:
                print(f"🔎 {q} | {v['statistics'].get('viewCount')} | {v['contentDetails'].get('duration')} | {v['snippet']['publishedAt'][:10]} | {v['snippet']['channelTitle']} | {v['snippet']['title']}")
        return 0
    bad = title_issues(ep["title"])
    if bad:
        print("노출 규칙(BK 12/12) 위반: " + " / ".join(bad), file=sys.stderr)
        return 1
    if "--update" in sys.argv:
        return update(ep, thumb, log)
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
                       "containsSyntheticMedia": bool(ep.get("synthetic", False)), "embeddable": True}}
    r = upload(tok, body, video)
    ok = set_thumbnail(tok, r["id"], thumb)
    log[ep["id"]] = {"yt": r["id"], "title": ep["title"], "visibility": "private"}
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    summary(f"🎮 {ep['title']} 비공개 업로드: https://youtu.be/{r['id']}" + ("" if ok else " (썸네일 실패)"))
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""5락실·BEEKAY SONGS 영상에 영어 제목·설명 붙이기 (BK 11/29 '네' — 해외 검색 노출).

- YouTube Data API videos.localizations 의 'en' 만 붙인다. 기본 언어(한국어) 제목·설명·영상 화면은 그대로.
  채널 국가 설정은 건드리지 않는다.
- 새 업로드: 각 업로드 코드가 올린 직후 `after_upload(token, video_id, snippet, kind)` 를 부른다.
  업로드를 막지 않게, 실패하면 한 줄 남기고 넘어간다(업로드 자체는 이미 끝남). videos.update 1건 = 50 유닛.
- 기존 영상: `python -m pipeline.yt_english backfill raksil|music [--limit N]` (워크플로 yt-english).
  채널 업로드 목록을 읽어 'en' 이 없는 영상만, 하루 최대 N개(기본 20개 ≈ 1,000 유닛) — 업로드 할당량(1건 1,600) 몫을 남긴다.
- 번역: Claude Sonnet, 자연스러운 영어(직역 금지). 작업 이름 'english' 로 크레딧 장부에 적고 회차 상한을 지킨다.
  한 편 약 0.005달러. 링크(URL)·#shorts 는 그대로 남아야 통과, 아니면 붙이지 않는다.
- 끄기: 환경 변수 YT_ENGLISH=0. 토큰은 youtube.access_token 의 채널 확인을 거친다(4채널·구글 계정 2개 헷갈림 방지).
"""
from __future__ import annotations

import json
import os
import re
import sys
import urllib.parse

VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"
API = "https://www.googleapis.com/youtube/v3"
LYRICS_MARK = "🎤 가사 Lyrics"
URL_RE = re.compile(r"https?://\S+")
HANGUL = re.compile(r"[가-힣]")

CONTEXT = {
    "raksil": (
        "Channel: 5락실 (5raksil), a Korean web-arcade channel. Mascot: 몽글이 (write 'Mongle'). "
        "Shorts are mostly 'balance game' (would-you-rather) questions about everyday Korean life, plus clips of free "
        "browser games on 5raksil.com (no install). Viewers vote A or B in the comments. "
        "Title style in English: a natural would-you-rather or 'A or B?' question, or a short game hook."),
    "music": (
        "Channel: BEEKAY SONGS, original K-pop / ballad songs made with AI (Suno). Lyrics are Korean. "
        "Translate the song title's meaning into a natural English song title (not word-for-word), "
        "keep '| BEEKAY SONGS', '🎧', '#shorts' and 'Part N' as they are. A quoted lyric line becomes a natural English line."),
}

SYSTEM = """You localize YouTube titles and descriptions from Korean into natural, native-sounding English for viewers abroad.
Rules:
- Rewrite the meaning the way an English-speaking YouTuber would write it. No awkward literal translation, no translationese.
- Keep it honest: do not add claims, numbers, prizes or calls to action that are not in the Korean text.
- Korean-only cultural terms: use the closest natural English, or keep the Korean word romanized with a short gloss.
- Keep every URL exactly as written, keep emojis and hashtags (translate a hashtag only if it is a Korean word; keep #shorts).
- Title must be at most 95 characters. Never use the characters < or >.
- Output English only (except names you were told to keep)."""

SCHEMA = {
    "type": "object",
    "properties": {"title": {"type": "string"}, "description": {"type": "string"}},
    "required": ["title", "description"],
    "additionalProperties": False,
}


def enabled() -> bool:
    return os.environ.get("YT_ENGLISH", "1") != "0" and bool(os.environ.get("ANTHROPIC_API_KEY"))


def split_lyrics(desc: str) -> tuple[str, str]:
    """노래 설명의 가사 부분은 번역하지 않고 'Lyrics (Korean)' 으로 그대로 붙인다(비용·가사 왜곡 방지)."""
    if LYRICS_MARK in desc:
        head, tail = desc.split(LYRICS_MARK, 1)
        return head.rstrip(), "🎤 Lyrics (Korean)" + tail
    return desc, ""


def valid(src_title: str, src_desc: str, out: dict) -> list[str]:
    """붙이기 전에 검사. 문제 목록(비면 통과)."""
    t, d = (out.get("title") or "").strip(), (out.get("description") or "").strip()
    bad = []
    if not t or len(t) > 100:
        bad.append(f"제목 길이 {len(t)}")
    if len(d) > 4900:
        bad.append(f"설명 길이 {len(d)}")
    if any(c in t + d for c in "<>"):
        bad.append("< > 문자")
    if len(HANGUL.findall(t)) > max(2, len(t) // 4):
        bad.append("제목에 한글이 많음")
    for u in URL_RE.findall(src_desc):
        if u.rstrip(".,)") not in d:
            bad.append(f"링크 빠짐 {u[:40]}")
    if "#shorts" in (src_title + src_desc).lower() and "#shorts" not in (t + d).lower():
        bad.append("#shorts 빠짐")
    return bad


def translate(kind: str, title: str, description: str) -> dict | None:
    """{'title','description'} 영어본. 꺼져 있거나 실패·검사 탈락이면 None."""
    if not enabled():
        return None
    from . import claude_jobs as cj
    head, lyrics = split_lyrics(description or "")
    user = (f"{CONTEXT.get(kind, '')}\n\nKorean title:\n{title}\n\nKorean description:\n{head}\n\n"
            "Return the English title and description.")
    try:
        out = cj.ask("english", SYSTEM, user, model=cj.SONNET, effort="low", schema=SCHEMA, max_tokens=3000, need=0.03)
    except Exception as e:  # noqa: BLE001 — 업로드·다른 작업을 막지 않는다
        print(f"영어 제목 번역 건너뜀: {e}", file=sys.stderr)
        return None
    out = {"title": out["title"].strip(), "description": out["description"].strip()}
    if lyrics:
        out["description"] = (out["description"] + "\n\n" + lyrics.strip())[:4900]
    bad = valid(title, head, out)
    if bad:
        print(f"영어 제목 검사 탈락({', '.join(bad)}): {out['title'][:60]}", file=sys.stderr)
        return None
    return out


def update_body(vid: str, snippet: dict, en: dict, existing: dict | None = None) -> dict:
    """videos.update(part=snippet,localizations) 본문. 한국어 snippet 은 그대로 다시 보낸다
    (snippet 을 빼고 보내면 태그·설명이 지워짐). defaultLanguage 가 없던 영상은 ko 로."""
    keep = {k: snippet[k] for k in ("title", "description", "tags", "categoryId", "defaultLanguage",
                                     "defaultAudioLanguage") if k in snippet}
    keep.setdefault("defaultLanguage", "ko")
    loc = dict(existing or {})
    loc["en"] = {"title": en["title"], "description": en["description"]}
    return {"id": vid, "snippet": keep, "localizations": loc}


def apply(token: str, vid: str, snippet: dict, kind: str, existing: dict | None = None) -> bool:
    from .youtube import api
    en = translate(kind, snippet.get("title", ""), snippet.get("description", ""))
    if not en:
        return False
    api(token, "PUT", f"{VIDEOS_URL}?part=snippet,localizations", update_body(vid, snippet, en, existing))
    print(f"영어 제목 붙임 {vid}: {en['title']}")
    return True


def after_upload(token: str, vid: str, snippet: dict, kind: str) -> bool:
    """새 업로드 직후. 어떤 오류든 False (업로드는 이미 끝났으므로)."""
    try:
        return apply(token, vid, snippet, kind)
    except Exception as e:  # noqa: BLE001
        print(f"영어 제목 붙이기 실패 {vid}: {getattr(e, 'code', '')} {e}", file=sys.stderr)
        return False


# ---------- 기존 영상 일괄 (backfill) ----------
TOKENS = {"raksil": "RAKSIL_YT_REFRESH_TOKEN", "music": "MUSIC_YT_REFRESH_TOKEN"}


def _get(token: str, path: str) -> dict:
    from .youtube import api
    return api(token, "GET", f"{API}/{path}")


def upload_ids(token: str, cap: int = 500) -> list[str]:
    ch = (_get(token, "channels?part=contentDetails&mine=true").get("items") or [{}])[0]
    pl = ch.get("contentDetails", {}).get("relatedPlaylists", {}).get("uploads")
    if not pl:
        return []
    ids, page = [], ""
    while len(ids) < cap:
        r = _get(token, f"playlistItems?part=contentDetails&maxResults=50&playlistId={pl}"
                        + (f"&pageToken={urllib.parse.quote(page)}" if page else ""))
        ids += [it["contentDetails"]["videoId"] for it in r.get("items", [])]
        page = r.get("nextPageToken", "")
        if not page:
            break
    return ids


def missing(items: list[dict]) -> list[dict]:
    """'en' 이 없는 영상만 (오래된 것부터가 아니라 목록 순서 = 최근 것부터)."""
    return [it for it in items if "en" not in (it.get("localizations") or {})]


def backfill(kind: str, limit: int = 20, dry: bool = False) -> int:
    from .youtube import access_token, summary
    env = TOKENS[kind]
    if not all(os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", env)):
        summary(f"영어 제목 일괄({kind}): 비밀값 없음")
        return 1
    tok = access_token(os.environ["YT_CLIENT_ID"], os.environ["YT_CLIENT_SECRET"], os.environ[env])  # 채널 확인 포함
    ids = upload_ids(tok)
    items = []
    for i in range(0, len(ids), 50):
        items += _get(tok, f"videos?part=snippet,localizations&id={','.join(ids[i:i + 50])}").get("items", [])
    todo = missing(items)
    done = 0
    for it in todo[:limit]:
        if dry:
            print(f"[dry] {it['id']} {it['snippet'].get('title', '')}")
            continue
        try:
            done += apply(tok, it["id"], it["snippet"], kind, it.get("localizations"))
        except Exception as e:  # noqa: BLE001
            print(f"{it['id']} 실패: {getattr(e, 'code', '')} {e}", file=sys.stderr)
    summary(f"영어 제목 일괄({kind}): 영상 {len(items)}개 중 남은 {len(todo)}개, 이번에 {done}개 붙임"
            + (" (dry-run)" if dry else ""))
    return 0


def main(argv: list[str]) -> int:
    if len(argv) >= 3 and argv[1] == "backfill" and argv[2] in TOKENS:
        limit = int(argv[argv.index("--limit") + 1]) if "--limit" in argv else 20
        return backfill(argv[2], limit, dry="--dry" in argv)
    print("사용: python -m pipeline.yt_english backfill raksil|music [--limit 20] [--dry]")
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

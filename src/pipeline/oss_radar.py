"""상업용 오픈소스 주간 레이더 (2026-12-17, BK "주기적으로 상업용으로 가능한 오픈소스 체크해서 검토 보고서").

매주 월요일 아침, config/oss_radar.json 의 분야별 검색어로 GitHub 공식 검색 API를 불러
'최근에 손본 인기 저장소'를 모으고, 라이선스로 상업용 가능 여부를 1차로 가른 뒤
docs/OSS_RADAR_WEEKLY.md 표를 만든다. Claude 토큰 0, 비용 0.

- 공식 API만 쓴다(스크래핑 없음). 저장소 코드는 받지 않는다. **아무것도 설치하지 않는다.**
- 라이선스는 GitHub 가 LICENSE 파일에서 읽은 SPDX 값이다. 'NOASSERTION'(직접 만든 라이선스: PolyForm,
  Remotion 같은 것)과 AI 모델 가중치 라이선스는 여기서 못 가린다 → '확인 필요'로 두고 깊은 검토
  (.claude/agents/oss-scout.md)가 LICENSE 원문을 읽는다.
- 이미 쓰는 것·이미 뺀 것(config known)과 지난주에 보인 것(data/oss_radar/seen.json)은 표에서 뺀다.
- 키: Actions 기본 GITHUB_TOKEN (검색 분당 30회). 없으면 비로그인(분당 10회)으로 천천히.

    python -m pipeline.oss_radar            # 표 만들기 (+ seen 갱신)
    python -m pipeline.oss_radar --dry      # 화면에만
"""
from __future__ import annotations

import datetime as dt
import json
import math
import os
import pathlib
import sys
import time
import urllib.parse
import urllib.request

CONFIG = pathlib.Path("config/oss_radar.json")
OUT = pathlib.Path("docs/OSS_RADAR_WEEKLY.md")
SEEN = pathlib.Path("data/oss_radar/seen.json")
API = "https://api.github.com/search/repositories"
KST = dt.timezone(dt.timedelta(hours=9))
SEEN_DAYS = 56  # 8주 지나면 다시 보여도 됨(큰 변화가 있었을 수 있음)

# 상업용 1차 판정. 'OK' = 그대로 써도 됨(표기만), '조건' = 쓰는 방법에 따라, 'NO' = 공개 저장소·서비스에 섞지 않음.
OK = {"MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "Unlicense", "CC0-1.0", "0BSD", "Zlib",
      "BSL-1.0", "MIT-0", "WTFPL", "PostgreSQL", "Python-2.0", "OFL-1.1", "CC-BY-4.0"}
COND = {"MPL-2.0": "고친 파일만 공개", "LGPL-2.1": "라이브러리로만(고치면 공개)", "LGPL-3.0": "라이브러리로만(고치면 공개)",
        "EPL-2.0": "고친 파일 공개", "GPL-2.0": "도구로 실행만, 코드 섞으면 전체 GPL", "GPL-3.0": "도구로 실행만, 코드 섞으면 전체 GPL",
        "CC-BY-SA-4.0": "같은 조건 공유"}
NO = {"AGPL-3.0": "서비스로 써도 전체 공개 의무", "CC-BY-NC-4.0": "비상업", "CC-BY-NC-SA-4.0": "비상업",
      "SSPL-1.0": "서비스 제공 시 전체 공개", "BUSL-1.1": "상업 제한(기간)"}


def verdict(spdx: str | None) -> tuple[str, str]:
    """SPDX → (판정, 한 줄 이유)."""
    s = (spdx or "").strip()
    if s in OK:
        return "OK", s
    if s in COND:
        return "조건", f"{s}: {COND[s]}"
    if s in NO:
        return "NO", f"{s}: {NO[s]}"
    if s in ("", "NOASSERTION", "none", "other"):
        return "확인", "라이선스 원문 확인 필요(자체 라이선스·없음)"
    return "확인", f"{s}: 원문 확인"


def load_config(path: pathlib.Path = CONFIG) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def known_set(cfg: dict) -> set[str]:
    k = cfg.get("known", {})
    return {n.lower() for key in ("in_use", "rejected", "held") for n in k.get(key, [])}


def load_seen(path: pathlib.Path = SEEN) -> dict[str, str]:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def prune_seen(seen: dict[str, str], today: dt.date) -> dict[str, str]:
    keep = {}
    for name, day in seen.items():
        try:
            if (today - dt.date.fromisoformat(day)).days < SEEN_DAYS:
                keep[name] = day
        except ValueError:
            continue
    return keep


def build_query(q: str, stars: int, pushed_since: dt.date) -> str:
    return f"{q} stars:>={stars} pushed:>={pushed_since.isoformat()} archived:false fork:false"


def _search(query: str, n: int, token: str | None) -> list[dict]:
    params = urllib.parse.urlencode({"q": query, "sort": "stars", "order": "desc", "per_page": n})
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "oss-radar", "X-GitHub-Api-Version": "2022-11-28"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"{API}?{params}", headers=headers)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read()).get("items", [])


def score(item: dict, today: dt.date, new_days: int) -> float:
    """정렬용 점수: 별(로그) + 새로 생긴 저장소 가산 + 상업용 OK 가산. 판단이 아니라 줄 세우기만."""
    stars = item.get("stargazers_count", 0)
    s = math.log10(stars + 1)
    created = (item.get("created_at") or "")[:10]
    try:
        age = (today - dt.date.fromisoformat(created)).days
    except ValueError:
        age = 9999
    if age <= new_days:
        s += 1.0 + (stars / max(age, 7)) / 50  # 젊고 빨리 큰 것
    v, _ = verdict((item.get("license") or {}).get("spdx_id"))
    s += {"OK": 0.5, "조건": 0.0, "확인": -0.2, "NO": -2.0}[v]
    return round(s, 3)


def collect(cfg: dict, today: dt.date, token: str | None, search=_search, sleep=time.sleep) -> tuple[dict, dict]:
    """분야별 후보와 통계. search 는 시험에서 바꿔 끼운다."""
    pushed = today - dt.timedelta(days=cfg.get("pushed_days", 45))
    per_q = cfg.get("per_query", 6)
    known = known_set(cfg)
    out: dict[str, list[dict]] = {}
    stats = {"queries": 0, "errors": 0, "known": 0}
    gap = 2.2 if token else 6.5
    for area in cfg["areas"]:
        bucket: dict[str, dict] = {}
        for qd in area["queries"]:
            q = build_query(qd["q"], qd.get("stars", 200), pushed)
            try:
                items = search(q, per_q, token)
            except Exception as e:  # 한 검색이 실패해도 나머지는 계속
                print(f"검색 실패 {qd['q']}: {e}", file=sys.stderr)
                stats["errors"] += 1
                items = []
            stats["queries"] += 1
            for it in items:
                name = it.get("full_name", "")
                if not name:
                    continue
                if name.lower() in known:
                    stats["known"] += 1
                    continue
                bucket.setdefault(name, it)
            sleep(gap)
        out[area["key"]] = sorted(bucket.values(), key=lambda it: -score(it, today, cfg.get("new_days", 120)))
    return out, stats


def pick(found: dict, seen: dict[str, str], per_area: int) -> tuple[dict, int]:
    """지난 8주에 이미 보인 것을 빼고 분야별 상위 per_area 개. 같은 저장소가 두 분야에 걸리면 앞 분야에만."""
    shown: set[str] = set()
    res: dict[str, list[dict]] = {}
    skipped = 0
    for key, items in found.items():
        res[key] = []
        for it in items:
            n = it["full_name"].lower()
            if n in shown:
                continue
            if n in seen:
                skipped += 1
                continue
            res[key].append(it)
            shown.add(n)
            if len(res[key]) >= per_area:
                break
    return res, skipped


def _cell(s: str, n: int = 70) -> str:
    s = (s or "").replace("|", "/").replace("\n", " ").strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def render(today: dt.date, cfg: dict, picked: dict, stats: dict, skipped: int) -> str:
    names = {a["key"]: a["name"] for a in cfg["areas"]}
    total = sum(len(v) for v in picked.values())
    ok = sum(1 for v in picked.values() for it in v if verdict((it.get("license") or {}).get("spdx_id"))[0] == "OK")
    lines = [
        f"# 상업용 오픈소스 레이더 ({today.isoformat()})",
        "",
        "GitHub 공식 검색으로 매주 월 06:30 KST 자동 갱신 (`oss-radar`). 1차 판정은 GitHub 가 읽은 라이선스 값뿐이다.",
        "**설치·복사는 하지 않는다.** 쓸 만한 것은 저녁 정리에서 고르고 → `oss-scout` 에이전트가 LICENSE 원문·모델 가중치·우리와 겹침을 깊게 본 뒤 → BK 확인.",
        "규칙: [OSS_RADAR.md](OSS_RADAR.md) · 이미 쓰는 것/뺀 것: `config/oss_radar.json` known.",
        "",
        f"새 후보 {total}개 (상업용 OK {ok}) · 지난 8주에 본 것 {skipped}개·이미 아는 것 {stats['known']}건 뺌 · 검색 {stats['queries']}회(실패 {stats['errors']})",
        "",
        "판정: **OK** 상업용 가능(출처 표기) · **조건** 쓰는 방법 따라 · **확인** 원문 확인 필요 · **NO** 공개 저장소·서비스에 섞지 않음",
        "",
    ]
    for key, items in picked.items():
        lines.append(f"## {names.get(key, key)}")
        lines.append("")
        if not items:
            lines.append("새 후보 없음.")
            lines.append("")
            continue
        lines.append("| 판정 | 저장소 | ★ | 최근 손봄 | 만든 날 | 라이선스 | 한 줄 |")
        lines.append("|---|---|---:|---|---|---|---|")
        for it in items:
            v, why = verdict((it.get("license") or {}).get("spdx_id"))
            lines.append(
                f"| {v} | [{it['full_name']}]({it.get('html_url', '')}) | {it.get('stargazers_count', 0):,} | "
                f"{(it.get('pushed_at') or '')[:10]} | {(it.get('created_at') or '')[:10]} | {_cell(why, 40)} | "
                f"{_cell(it.get('description') or '')} |"
            )
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def run(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    dry = "--dry" in argv
    cfg = load_config()
    today = dt.datetime.now(KST).date()
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    found, stats = collect(cfg, today, token)
    seen = prune_seen(load_seen(), today)
    picked, skipped = pick(found, seen, cfg.get("per_area", 5))
    md = render(today, cfg, picked, stats, skipped)
    print(md)
    if dry:
        return 0
    if stats["queries"] and stats["errors"] == stats["queries"]:
        print("모든 검색 실패 → 파일 안 바꿈", file=sys.stderr)
        return 1
    OUT.write_text(md, encoding="utf-8")
    for items in picked.values():
        for it in items:
            seen[it["full_name"].lower()] = today.isoformat()
    SEEN.parent.mkdir(parents=True, exist_ok=True)
    SEEN.write_text(json.dumps(dict(sorted(seen.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(run())

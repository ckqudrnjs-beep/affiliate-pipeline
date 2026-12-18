"""삼촌 경제 쇼츠 '다음 주제' 레이더 (2026-12-18, BK '네이버 API와 연결해서 시기만 맞춰서 선택해서 만들었으면').

공식 문장으로 확인된 주제(config/uncle_shorts_topics.json)마다 사람들이 치는 검색어의 최근 한 달 검색 수를
네이버 검색광고 키워드 도구(keyword_radar 와 같은 키)로 재고, 지난주보다 늘었는지와 철(peak 달)을 더해 순위를 낸다.
결과: docs/UNCLE_SHORTS_RADAR.md, data/seo/shorts_topics.json (지난주 값과 비교하려고 남김). 이미 만든 편(done)은 빼고 본다.
검색 수는 고르는 데만 쓰고 영상 화면에는 넣지 않는다.

    python -m pipeline.shorts_radar
"""
from __future__ import annotations

import json
import math
import os
import pathlib
import sys

from pipeline import keyword_radar as K

CONFIG = pathlib.Path("config/uncle_shorts_topics.json")
OUT = pathlib.Path("data/seo/shorts_topics.json")
DOC = pathlib.Path("docs/UNCLE_SHORTS_RADAR.md")


def rise(now: int, before: int | None) -> float:
    """지난주보다 늘어난 비율(-0.5~+1.0에서 자름). 지난 값이 없으면 0."""
    if not before:
        return 0.0
    return max(-0.5, min(1.0, (now - before) / before))


def rank(cfg: dict, today, vol: dict[str, int] | None, prev: dict[str, int]) -> list[dict]:
    """점수 = 검색 수 크기(로그, 1만 회 = 1.0) × (1 + 0.5 × 철) × (1 + 0.5 × 지난주 대비 증가). 검색 수 없으면 철만."""
    rows = []
    for order, t in enumerate(cfg["topics"]):
        r = {"id": t["id"], "hook": t["hook"], "order": order, "season": K.season_score(t.get("peak", []), today),
             "done": t.get("done", "")}
        if vol is not None:
            r["volume"] = sum(vol.get(k, 0) for k in t["keywords"])
            r["top_keyword"] = max(t["keywords"], key=lambda k: vol.get(k, 0))
            r["rise"] = round(rise(r["volume"], prev.get(t["id"])), 2)
            r["score"] = round(math.log10(max(r["volume"], 1)) / 4 * (1 + 0.5 * r["season"]) * (1 + 0.5 * r["rise"]), 3)
        else:
            r["score"] = r["season"]
        rows.append(r)
    rows.sort(key=lambda r: (bool(r["done"]), -r["score"], r["order"]))
    return rows


def render(rows: list[dict], today, source: str) -> str:
    lines = [f"# 삼촌 경제 쇼츠 다음 주제 ({today.isoformat()} 자동 생성)", "",
             "자동 생성: python -m pipeline.shorts_radar (매주 월 06:55 KST, keyword-radar 작업 안). 위에서부터 아직 안 만든 주제를 고른다. "
             "주제는 config/uncle_shorts_topics.json 에 공식 출처 문장과 함께 있다. 검색 수는 고르는 데만 쓰고 화면엔 넣지 않는다.", "",
             f"순위 근거: {source}", "",
             "| 순위 | 주제(첫 2초 사실) | 점수 | 한 달 검색 수 | 지난주 대비 | 철 | 많이 찾는 말 | 만든 편 |", "|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(rows, 1):
        ch = f"{r['rise']:+.0%}" if "rise" in r else "-"
        lines.append(f"| {i} | {r['hook']} | {r['score']} | {r.get('volume', '-')} | {ch} | {r['season']} | {r.get('top_keyword', '-')} | {r['done']} |")
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    today = K.today_kst()
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    prev = {}
    if OUT.exists():
        prev = {r["id"]: r["volume"] for r in json.loads(OUT.read_text(encoding="utf-8")).get("rows", []) if "volume" in r}
    key, secret, cust = (os.environ.get(n, "") for n in ("NAVER_AD_API_KEY", "NAVER_AD_SECRET", "NAVER_AD_CUSTOMER_ID"))
    vol, source = None, "철 달력만 (네이버 검색광고 API 키 없음)"
    if key and secret and cust:
        try:
            kws = sorted({k for t in cfg["topics"] for k in t["keywords"]})
            vol, _ = K.volumes(kws, key, secret, cust)
            source = "네이버 검색광고 키워드 도구(최근 한 달 검색 수 합) × 철 × 지난주 대비 증가"
        except Exception as e:
            print(f"검색광고 API 실패, 철 달력만: {type(e).__name__} {str(e)[:120]}", file=sys.stderr)
    rows = rank(cfg, today, vol, prev)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"date": today.isoformat(), "source": source, "rows": rows}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    DOC.write_text(render(rows, today, source), encoding="utf-8")
    nxt = next((r for r in rows if not r["done"]), None)
    print(f"쇼츠 주제 레이더 {today}: {source}\n다음 주제: {nxt['hook'] if nxt else '없음'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

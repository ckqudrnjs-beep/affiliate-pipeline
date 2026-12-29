"""삼촌 글 검색어 레이더 (2026-12-14, BK '가장 핫한 키워드를 추려서 검색어에 노출 시키고 유입 인원을 늘려 꾸준하게').

매주 월요일, 사이트 범위 안의 검색어 후보(config/search_keywords.json)가 앞으로 2~4주 동안 얼마나 뜰지 순위를 매겨
docs/KEYWORD_RADAR.md 와 data/seo/keywords.json 을 만든다. 자동 글(ARTICLES_AUTO.md 1단계)이 이 순위로 주제를 고르고,
제목·설명 앞부분에 그 검색어를 그대로 넣는다.

- 네이버 검색광고 '키워드 도구' 공식 API(무료, 광고비 없이 개인 가입 가능)로 검색어별 최근 한 달 검색 수와 연관 검색어를 본다.
  키: 저장소 비밀 NAVER_AD_API_KEY / NAVER_AD_SECRET / NAVER_AD_CUSTOMER_ID. 데이터랩 검색어트렌드는 2026년 개발자센터에서
  네이버 클라우드 API HUB(가입·결제 수단 필요)로 옮겨 가서 쓰지 않는다.
- 키가 없거나 실패하면 계절 달력(peak 달)만으로 순위를 낸다. 실시간 급상승어(연예·사건)는 범위 밖이라 쓰지 않는다.
- 연관 검색어는 참고 목록으로만 보여 준다. 후보에 넣을지는 사람이(또는 범위 안인지 확인한 뒤) config 에 더한다.

    python -m pipeline.keyword_radar
"""
from __future__ import annotations

import base64
import datetime as dt
import hashlib
import hmac
import json
import math
import os
import pathlib
import sys
import time
import urllib.parse
import urllib.request

CONFIG = pathlib.Path("config/search_keywords.json")
OUT = pathlib.Path("data/seo/keywords.json")
DOC = pathlib.Path("docs/KEYWORD_RADAR.md")
AD_API = "https://api.searchad.naver.com"
KST = dt.timezone(dt.timedelta(hours=9))
TOP = 15
VOL_CAP = 30000   # 한 달 3만 회가 넘는 말은 국세청·큰 매체가 차지해 새 블로그 몫이 거의 없다: 그 위는 더 쳐주지 않음
COMP_WEIGHT = {"높음": 0.7, "중간": 0.9}  # 검색광고 API 의 경쟁 정도(compIdx)
COMP: dict[str, str] = {}


def today_kst() -> dt.date:
    return dt.datetime.now(KST).date()


def season_score(peak: list[int], today: dt.date) -> float:
    """다가올 달이 peak 면 높다: 이번 달 1.0, 다음 달 0.8(글이 색인될 시간), 다다음 달 0.4."""
    m = today.month
    nxt = [(m - 1 + k) % 12 + 1 for k in range(3)]
    return max([w for mm, w in zip(nxt, (1.0, 0.8, 0.4)) if mm in peak] or [0.0])


SYN = (("전기세", "전기요금"), ("아끼기", "아끼"), ("아끼는", "아끼"), ("절약", "아끼"), ("줄이기", "줄이"), ("줄이는", "줄이"))
FILLER = {"법", "방법", "하는", "하기"}


def _norm(t: str) -> str:
    t = t.replace(" ", "")
    for a, b in SYN:
        t = t.replace(a, b)
    return t


def covered(q: str, arts: list[dict], by: str = "") -> str:
    """이미 이 검색어로 쓴 글이 있으면 그 slug. config 의 covered_by(사람이 적은 짝) → 글의 search 칸 →
    첫 키워드(그 글의 주 검색어)가 검색어와 같음(전기세=전기요금 같은 말 맞춤) → 제목에 꾸밈 낱말(법·방법) 뺀 낱말이 모두 들어 있음.
    keywords 칸을 통째로 이어 붙여 보지는 않는다(귀성길 글의 '타이어' 같은 곁가지 낱말로 제철 검색어가 빠짐)."""
    if by:
        return by
    nq = _norm(q)
    words = [_norm(w) for w in q.split() if w not in FILLER] or [nq]
    for a in arts:  # 정확한 짝(search 칸·주 검색어)을 먼저 본다. 제목 낱말 맞춤과 한 바퀴에 섞으면 글 순서에 따라 답이 바뀐다(12/20 daily 실패)
        if a.get("search") == q or _norm((a.get("keywords") or [""])[0]) == nq:
            return a.get("slug", "")
    for a in arts:
        title = _norm(a.get("title", ""))
        if all(w in title for w in words):
            return a.get("slug", "")
    return ""


def _ad_get(path: str, query: str, key: str, secret: str, customer: str) -> dict:
    ts = str(int(time.time() * 1000))
    sig = base64.b64encode(hmac.new(secret.encode(), f"{ts}.GET.{path}".encode(), hashlib.sha256).digest()).decode()
    req = urllib.request.Request(f"{AD_API}{path}?{query}", headers={
        "X-Timestamp": ts, "X-API-KEY": key, "X-Customer": customer, "X-Signature": sig})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def _count(v) -> int:
    """검색광고 API 는 적은 수를 '< 10' 문자열로 준다."""
    return int(v) if isinstance(v, (int, float)) else 5


def volumes(kws: list[str], key: str, secret: str, customer: str) -> tuple[dict[str, int], list[dict]]:
    """검색어별 최근 한 달 검색 수(PC+모바일)와 연관 검색어. 한 번에 힌트 5개, 띄어쓰기는 빼고 보낸다."""
    vol, related, comp = {}, {}, {}
    for i in range(0, len(kws), 5):
        chunk = kws[i:i + 5]
        q = urllib.parse.urlencode({"hintKeywords": ",".join(k.replace(" ", "") for k in chunk), "showDetail": "1"})
        res = _ad_get("/keywordstool", q, key, secret, customer)
        for r in res.get("keywordList", []):
            n = _count(r.get("monthlyPcQcCnt")) + _count(r.get("monthlyMobileQcCnt"))
            related[r["relKeyword"]] = max(n, related.get(r["relKeyword"], 0))
            comp[r["relKeyword"]] = r.get("compIdx", "")
        for k in chunk:
            vol[k] = related.get(k.replace(" ", ""), 0)
            COMP[k] = comp.get(k.replace(" ", ""), "")
        time.sleep(0.3)
    ours = {k.replace(" ", "") for k in kws}
    rel = sorted(({"q": k, "volume": n} for k, n in related.items() if k not in ours), key=lambda r: -r["volume"])
    return vol, rel[:40]


def rank(cfg: dict, arts: list[dict], today: dt.date, vol: dict[str, int] | None) -> list[dict]:
    """점수 = 검색 수 크기(로그, 1만 회 = 1.0, 3만 회에서 멈춤) × (1 + 0.5 × 계절) × 경쟁(높음 0.7·중간 0.9). 검색 수가 없으면 계절 달력만."""
    rows = []
    for order, k in enumerate(cfg["keywords"]):
        q = k["q"]
        r = {"q": q, "order": order, "season": season_score(k.get("peak", []), today), "covered": covered(q, arts, k.get("covered_by", ""))}
        if k.get("source"):
            r["source"] = k["source"]
        if vol is not None:
            r["volume"] = vol.get(q, 0)
            r["comp"] = COMP.get(q, "")
            r["score"] = round(math.log10(min(max(r["volume"], 1), VOL_CAP)) / 4 * (1 + 0.5 * r["season"])
                               * COMP_WEIGHT.get(r["comp"], 1.0), 3)
        else:
            r["score"] = r["season"]
        rows.append(r)
    rows.sort(key=lambda r: (bool(r["covered"]), -r["score"], r["order"]))  # 같은 점수면 config 순서(사람이 정한 우선순위)
    return rows


def render(rows: list[dict], today: dt.date, source: str, related: list[dict] | None = None) -> str:
    lines = [f"# 삼촌 글 검색어 레이더 ({today.isoformat()} 자동 생성)", "",
             "자동 생성: python -m pipeline.keyword_radar (매주 월 06:55 KST). 자동 글은 1단계에서 위쪽부터 아직 글이 없는 검색어를 고르고, "
             "제목 앞부분·desc 첫 문장에 검색어를 그대로 넣는다(ARTICLES_AUTO.md '검색어 고르기').", "",
             f"순위 근거: {source}", "",
             "검색 수는 지난 30일 값이라 계절보다 한발 늦다. 그래서 계절 달력을 같이 본다. '세금' 표시는 해마다 숫자가 바뀌는 검색어라 그 해 공식 안내로 확인해야 쓸 수 있다.", "",
             "| 순위 | 검색어 | 점수 | 한 달 검색 수 | 경쟁 | 계절 | 이미 쓴 글 |", "|---|---|---|---|---|---|---|"]
    shown = 0
    for i, r in enumerate(rows, 1):
        if not r["covered"]:
            shown += 1
            if shown > TOP:
                continue
        lines.append(f"| {i} | {r['q']}{' (세금)' if r.get('source') else ''} | {r['score']} | {r.get('volume', '-')} | {r.get('comp') or '-'} | {r['season']} | {r['covered'] or ''} |")
    if related:
        lines += ["", "## 연관 검색어 (참고, 검색 수 많은 순)", "",
                  "범위(살림·돈) 안이고 기존 글과 겹치지 않을 때만 config/search_keywords.json 에 더한다.", ""]
        lines += [f"- {r['q']} ({r['volume']:,})" for r in related]
    return "\n".join(lines) + "\n"


TOPICS = pathlib.Path("data/article_topics.json")
PROMOTE = 5


def promote_topics(rows: list[dict], topics: list[dict], n: int = PROMOTE) -> list[dict]:
    """아직 글이 없는 위쪽 검색어 n개를 주제 목록 맨 앞(안 쓴 주제 중)으로 올린다. 매일 글 예약 작업은
    '안 쓴 첫 주제'를 고르므로, 이렇게 해 두면 그 지시문을 못 바꿔도 검색어 순서대로 쓴다. 맞는 질문이 없으면 새로 만든다."""
    # 세금·지원금(source) 검색어는 자동 글 앞으로 올리지 않는다: 예약 작업이 그 해 공식 안내를 실제로 열어 볼 수 있는지
    # 확인되기 전까지(감독관 12/14). 표에는 '(세금)'으로 남아 사람이 쓰거나 확인된 날 고를 수 있다.
    picks = [r["q"] for r in rows if not r["covered"] and not r.get("source")][:n]
    done = [t for t in topics if t.get("done")]
    # 지난주 레이더가 만든 주제가 이번 주 5개에서 빠졌으면 지운다(철 지난 낱말 주제가 쌓이지 않게). 순위 표시는 모두 새로.
    todo = [t for t in topics if not t.get("done") and not (t.get("from") == "radar" and t.get("search") not in picks)]
    for t in todo:
        t.pop("rank", None)
    front = []
    for i, q in enumerate(picks, 1):
        words = q.split()
        hit = next((t for t in todo if t.get("search") == q or all(w in t.get("q", "") for w in words)), None)
        if hit is None:
            hit = {"q": f"{q}, 언제·얼마·어떻게 하면 되나요?", "done": False,
                   "format": "정보", "from": "radar"}
        else:
            todo.remove(hit)
            if hit.get("from") == "radar":
                hit["q"] = f"{q}, 언제·얼마·어떻게 하면 되나요?"
        hit["search"], hit["rank"] = q, i
        front.append(hit)
    return done + front + todo


def load_articles(d: str = "data/articles") -> list[dict]:
    return [json.loads(f.read_text(encoding="utf-8")) for f in sorted(pathlib.Path(d).glob("*.json"))]


def ask(words: list[str], key: str, secret: str, customer: str) -> str:
    """고른 말들의 한 달 검색 수만 보여 준다(5락실 등 삼촌 글 밖의 말을 재 볼 때). 파일은 아무것도 바꾸지 않는다."""
    vol, related = volumes(words, key, secret, customer)
    rows = sorted(((vol.get(w, 0), w) for w in words), reverse=True)
    return "\n".join(["| 검색어 | 한 달 검색 수(PC+모바일) |", "|---|---:|", *[f"| {w} | {n:,} |" for n, w in rows],
                      *[f"| (연관) {r['q']} | {r['volume']:,} |" for r in related[:20]]])


def main(argv: list[str] | None = None) -> int:
    today = today_kst()
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    arts = load_articles()
    key, secret, cust = (os.environ.get(n, "") for n in ("NAVER_AD_API_KEY", "NAVER_AD_SECRET", "NAVER_AD_CUSTOMER_ID"))
    args = argv if argv is not None else sys.argv[1:]
    if args[:1] == ["--ask"]:
        words = [w.strip() for w in ",".join(args[1:]).split(",") if w.strip()][:50]
        if not words or not (key and secret and cust):
            print("잴 말이나 네이버 검색광고 키가 없습니다.")
            return 1
        print(ask(words, key, secret, cust))
        return 0
    vol, related, source = None, [], "계절 달력만 (네이버 검색광고 API 키 없음)"
    if key and secret and cust:
        try:
            vol, related = volumes([k["q"] for k in cfg["keywords"]], key, secret, cust)
            source = "네이버 검색광고 키워드 도구(최근 한 달 PC+모바일 검색 수) × 계절 달력"
        except Exception as e:  # 실패해도 계절 달력으로 순위는 낸다
            print(f"검색광고 API 실패, 계절 달력만: {type(e).__name__} {str(e)[:120]}", file=sys.stderr)
    rows = rank(cfg, arts, today, vol)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"date": today.isoformat(), "source": source, "rows": rows, "related": related}, ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    DOC.write_text(render(rows, today, source, related), encoding="utf-8")
    if TOPICS.exists():
        topics = promote_topics(rows, json.loads(TOPICS.read_text(encoding="utf-8")))
        TOPICS.write_text(json.dumps(topics, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    top = [r["q"] for r in rows if not r["covered"]][:5]
    print(f"검색어 레이더 {today}: {source}\n위쪽 5개(아직 글 없음): {', '.join(top)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

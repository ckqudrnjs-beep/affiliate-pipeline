"""삼촌 글 근거 꾸러미 (2026-12-15, BK '유명한 잡지나 저널이나 학술지 … 토대로 재정립, 출처는 넣어야 되고, 여기 사이트 정말 괜찮다').

글을 쓰기 전에, 앞으로 쓸 주제(data/article_topics.json 의 안 쓴 주제 중 search 칸이 있는 것 몇 개)마다
- 논문: OpenAlex(무료 공개 학술 색인)에서 영어 질의(config/search_keywords.json 의 en)로 찾고, 인용 수·출판사로 거른 뒤
  DOI 가 실제로 있는지 doi.org 핸들 API 로 확인한다. 초록(있으면)을 같이 저장해 글이 초록에 있는 내용만 쓰게 한다.
- 공식 자료: config/official_sources.json 의 기관 주소가 실제로 열리는지 확인한다.
결과는 data/sources/packs.json (검색어 → 꾸러미). 글은 이 꾸러미 안의 자료만 sources 칸에 적을 수 있다(articles.validate).
가짜 인용을 기계로 막는 것이 목적이다: 꾸러미에 없는 주소, 확인 안 된 주소는 글에 못 들어간다.

    python -m pipeline.sources            # 안 쓴 주제 앞쪽 4개
    python -m pipeline.sources "난방비 아끼는 법"
"""
from __future__ import annotations

import datetime as dt
import re
import json
import pathlib
import sys
import time
import urllib.parse
import urllib.request

KEYWORDS = pathlib.Path("config/search_keywords.json")
OFFICIAL = pathlib.Path("config/official_sources.json")
TOPICS = pathlib.Path("data/article_topics.json")
PACKS = pathlib.Path("data/sources/packs.json")
OPENALEX = "https://api.openalex.org/works"
KST = dt.timezone(dt.timedelta(hours=9))
UA = {"User-Agent": "don3chon-sources/1.0 (+https://don3chon.com)"}
AHEAD = 4          # 주제 목록·레이더 표 앞쪽 몇 개씩 미리 모을지
PAPERS = 3         # 꾸러미에 넣을 논문 수 (글쓴이가 초록을 읽고 맞는 것만 고른다)
MAX_AGE_DAYS = 30  # 이보다 오래된 꾸러미는 다시 모은다

# 이름 있는 학술 출판사·기관. 여기에 없으면 인용 30회 이상일 때만 받는다(돈 받고 아무거나 싣는 저널 거르기).
REPUTABLE = ("Elsevier", "Springer", "Wiley", "Taylor & Francis", "SAGE", "Oxford University Press", "Cambridge University Press",
             "Public Library of Science", "Nature Portfolio", "American Economic Association", "National Bureau of Economic Research",
             "MDPI", "IOP Publishing", "Emerald", "University of Chicago Press", "MIT Press", "American Psychological Association",
             "Institute of Electrical and Electronics Engineers", "BMJ", "JAMA", "Frontiers Media", "Annual Reviews", "INFORMS",
             "Bank of Korea", "Korea Energy Economics Institute", "Korean Economic Association")
BLOCK = ("IOSR", "Scientific Research Publishing", "Advances in Business Research", "International Journal of Research", "IJRASET", "IRJMETS", "International Research Journal", "Journal of Emerging Technologies",
         "International Journal of Scientific", "International Journal of Innovative", "International Journal of Engineering Research")
MIN_CITED = 15
MIN_CITED_UNKNOWN = 100


def today_kst() -> dt.date:
    return dt.datetime.now(KST).date()


def _get(url: str, timeout: int = 25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()


def abstract(inv: dict | None, limit: int = 1500) -> str:
    """OpenAlex 는 초록을 '낱말 → 자리' 로 준다. 원래 문장으로 되돌린다."""
    if not inv:
        return ""
    pos = sorted((p, w) for w, ps in inv.items() for p in ps)
    text = " ".join(w for _, w in pos)
    return text[:limit] + ("…" if len(text) > limit else "")


def quality_ok(w: dict) -> bool:
    src = (w.get("primary_location") or {}).get("source") or {}
    venue = src.get("display_name") or ""
    host = src.get("host_organization_name") or ""
    if not w.get("doi") or not venue or any(b.lower() in venue.lower() for b in BLOCK):
        return False
    if w.get("is_retracted"):
        return False
    cited = w.get("cited_by_count", 0)
    known = any(r.lower() in (host + " " + venue).lower() for r in REPUTABLE)
    if any(b.lower() in host.lower() for b in BLOCK):
        return False
    if known:
        return cited >= MIN_CITED or (bool(src.get("is_in_doaj")) and cited >= 5)
    return cited >= MIN_CITED_UNKNOWN  # 모르는 곳: 인용 100회부터 ('유명한 학술지' 요청, DOAJ 만으로는 안 받음)


STOP = {"and", "the", "of", "for", "in", "on", "with", "household", "households", "residential", "consumer", "behavior", "behaviour",
        # 흔해서 제목 핵심어로 세지 않는 말 (감독관 12/15: electric·space 로 우주 추진 논문이 붙음)
        "energy", "electric", "electricity", "power", "consumption", "use", "cost", "costs", "spending", "children", "parents",
        "safety", "food", "space", "winter", "summer", "cold", "money", "home", "indoor", "family"}


def _stem(w: str) -> str:
    w = w.lower().strip(".,:;()")
    return w[:6]


def relevance(w: dict, en: str) -> float:
    """질의 낱말(흔한 말 빼고) 중 제목+초록에 나오는 비율. 제목에 하나도 없으면 0 (타이어 공기압 → 폐타이어 재활용 같은 엉뚱한 글 거르기)."""
    words = [_stem(x) for x in en.split() if x.lower() not in STOP and len(x) > 2]
    if not words:
        return 0.0
    title = {_stem(x) for x in (w.get("title") or "").split()}
    if len(title & set(words)) < min(2, len(set(words))):  # 제목에 핵심어 2개 이상 (battery·cold 한 낱말로 엉뚱한 글이 붙지 않게)
        return 0.0
    body = title | {_stem(x) for x in abstract(w.get("abstract_inverted_index"), 10 ** 6).split()}
    return sum(x in body for x in words) / len(words)


MIN_RELEVANCE = 0.5


def _has(text: str, m: str) -> bool:
    """낱말 경계로 맞춘다: 'car' 는 car·cars 만('carbon' 은 아님). 끝에 * 를 붙이면 앞부분 맞춤('freez*' → freezing)."""
    m = m.lower()
    pat = re.escape(m[:-1]) if m.endswith("*") else re.escape(m) + r"(?:s|es)?(?![a-z])"
    return re.search(r"(?<![a-z])" + pat, text) is not None


def must_ok(w: dict, must: list[list[str]]) -> bool:
    """검색어별 필수 낱말 묶음(config 의 must). 첫 묶음(주제 명사)은 제목에, 나머지는 제목·초록에 묶음마다 하나 이상."""
    if not must:
        return True
    title = (w.get("title") or "").lower()
    text = title + " " + abstract(w.get("abstract_inverted_index"), 10 ** 6).lower()
    return any(_has(title, m) for m in must[0]) and all(any(_has(text, m) for m in grp) for grp in must[1:])


def doi_exists(doi_url: str) -> bool:
    doi = doi_url.split("doi.org/", 1)[-1]
    try:
        _, body = _get("https://doi.org/api/handles/" + urllib.parse.quote(doi, safe="/"))
        return json.loads(body).get("responseCode") == 1
    except Exception:
        return False


def url_ok(url: str) -> bool:
    try:
        st, _ = _get(url)
        return st < 400
    except Exception:
        return False


def find_papers(en: str, n: int = PAPERS, check=doi_exists, fetch=None, must: list[list[str]] | None = None) -> list[dict]:
    q = urllib.parse.urlencode({
        "search": en, "per-page": "50",
        "filter": "publication_year:>2009,type:article|review,has_abstract:true,is_retracted:false",
        "select": "doi,title,publication_year,cited_by_count,primary_location,abstract_inverted_index,authorships,is_retracted,open_access"})
    data = (fetch or (lambda u: json.loads(_get(u)[1])))(f"{OPENALEX}?{q}")
    out = []
    for w in data.get("results", []):
        if (len(out) >= n or not quality_ok(w) or relevance(w, en) < MIN_RELEVANCE or not must_ok(w, must)
                or _has((w.get("title") or "").lower(), "forecast*")):  # 수요 예측 모델 논문은 살림 글 근거로 못 씀
            continue
        if not check(w["doi"]):
            continue
        src = (w.get("primary_location") or {}).get("source") or {}
        names = [a.get("author", {}).get("display_name", "") for a in (w.get("authorships") or [])][:3]
        out.append({"kind": "paper", "title": w.get("title", ""), "venue": src.get("display_name", ""),
                    "publisher": src.get("host_organization_name") or "", "year": w.get("publication_year"),
                    "authors": names, "cited_by": w.get("cited_by_count", 0), "url": w["doi"],
                    "open_url": (w.get("open_access") or {}).get("oa_url") or "",
                    "abstract": abstract(w.get("abstract_inverted_index"))})
    return out


def build_pack(kw: dict, official: dict, today: dt.date, check=doi_exists, ok=url_ok, fetch=None) -> dict:
    papers = find_papers(kw["en"], check=check, fetch=fetch, must=kw.get("must")) if kw.get("en") else []
    offs = [{"kind": "official", **o} for o in official.get(kw.get("tag", ""), []) if ok(o["url"])]
    return {"search": kw["q"], "checked": today.isoformat(), "en": kw.get("en", ""), "papers": papers, "official": offs}


def pack_urls(pack: dict) -> set[str]:
    return {s["url"] for s in pack.get("papers", []) + pack.get("official", [])}


def load_packs(path: pathlib.Path = PACKS) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def merge(old: dict | None, new: dict, cited: set[str] = frozenset()) -> dict:
    """다시 모을 때 옛 자료는 글이 이미 인용한 주소만 남긴다(올린 글의 검사·참고 목록이 깨지지 않게).
    인용 안 된 옛 자료는 새 기준(거름 강화·철회 등)으로 다시 모은 결과로 바꾼다."""
    if not old:
        return new
    out = dict(new)
    for key in ("papers", "official"):
        seen = {s["url"] for s in new.get(key, [])}
        out[key] = new.get(key, []) + [s for s in old.get(key, []) if s["url"] not in seen and s["url"] in cited]
    return out


def cited_urls(d: str = "data/articles") -> set[str]:
    out = set()
    for f in pathlib.Path(d).glob("*.json"):
        try:
            out |= {s.get("url", "") for s in json.loads(f.read_text(encoding="utf-8")).get("sources") or []}
        except (OSError, ValueError):
            pass
    return out


RADAR = pathlib.Path("data/seo/keywords.json")


def targets(topics: list[dict], kws: dict[str, dict], radar: list[dict] | None = None, n: int = AHEAD) -> list[dict]:
    """주제 목록의 안 쓴 앞쪽 n개 + 레이더 표 위쪽(아직 글 없는) n개. 예약 글이 표 위쪽에서 고를 수도 있어서 둘 다 모은다."""
    qs = [t["search"] for t in topics if not t.get("done") and t.get("search") in kws][:n]
    qs += [r["q"] for r in (radar or []) if not r.get("covered") and not r.get("source") and r["q"] in kws][:n]  # 세금은 자동 글이 건너뛸 수 있어 빼고 그다음
    return [kws[q] for q in dict.fromkeys(qs)]


def main(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    today = today_kst()
    kws = {k["q"]: k for k in json.loads(KEYWORDS.read_text(encoding="utf-8"))["keywords"]}
    official = json.loads(OFFICIAL.read_text(encoding="utf-8"))["tags"]
    radar = json.loads(RADAR.read_text(encoding="utf-8")).get("rows", []) if RADAR.exists() else []
    todo = [kws[a] for a in argv if a in kws] if argv else targets(json.loads(TOPICS.read_text(encoding="utf-8")), kws, radar)
    packs = load_packs()
    cited = cited_urls()
    for kw in todo:
        old = packs.get(kw["q"])
        if old and not argv and (today - dt.date.fromisoformat(old["checked"])).days < MAX_AGE_DAYS and old.get("papers"):
            print(f"{kw['q']}: {old['checked']} 꾸러미 그대로")
            continue
        try:
            packs[kw["q"]] = merge(packs.get(kw["q"]), build_pack(kw, official, today), cited)
        except Exception as e:  # 한 주제가 실패해도 나머지는 모은다
            print(f"{kw['q']}: 실패 {type(e).__name__} {str(e)[:100]}", file=sys.stderr)
            continue
        p = packs[kw["q"]]
        print(f"{kw['q']}: 논문 {len(p['papers'])}편, 공식 {len(p['official'])}곳")
        time.sleep(1)
    PACKS.parent.mkdir(parents=True, exist_ok=True)
    PACKS.write_text(json.dumps(packs, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

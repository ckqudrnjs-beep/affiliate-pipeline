"""삼촌의 글: data/articles/<slug>.json → guide.html, guide/<slug>.html.

검색 질문에 답하는 글이 중심이다(답과 계산이 80% 이상). 상품 카드는 글 끝에 1~2개만, [광고] 표기 후에 붙인다.
본문은 간단한 표기만 지원한다: '## 소제목', '- 목록', '| 표 |', **굵게**, [글자](사이트 안 경로).
"""
from __future__ import annotations

import datetime as dt
import html
import json
import pathlib
import re
from . import blog as BL

MIN_BODY = 600  # 얇은 글(thin content) 방지: 본문이 이보다 짧으면 싣지 않는다

CSS = """
.article{max-width:720px}.article h2{font:500 24px/1.4 var(--display);margin:44px 0 12px}
.article p,.article li{font-size:17px;line-height:1.85}.article ul{padding-left:20px}
.article table{border-collapse:collapse;width:100%;margin:16px 0;font-size:15px;font-variant-numeric:tabular-nums}
.article th,.article td{word-break:keep-all;border-bottom:1px solid var(--line);padding:10px 8px;text-align:left}.article th{font-weight:600}
.article .meta{color:var(--muted);font-size:14px}
.article .tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:16px 0}.article .tw table{margin:0}
.article .tw table.wide{min-width:600px}.article .tw td,.article .tw th{overflow-wrap:normal}
.article .tw table.wide{border-collapse:separate;border-spacing:0}
.article .tw table.wide th:first-child,.article .tw table.wide td:first-child{position:sticky;left:0;background:var(--bg);z-index:1;max-width:140px;box-shadow:1px 0 0 var(--line)}
.alist{list-style:none;padding:0;margin:0}.alist li{border-bottom:1px solid var(--line);padding:22px 0}
.naverbox ul{list-style:none;padding:0}.naverbox li{border-bottom:1px solid var(--line);padding:14px 0}
.naverbox li a{font-weight:600}.naverbox li span{display:block;color:var(--muted);font-size:15px;margin-top:4px}
.alist a{color:inherit;text-decoration:none}.alist b{font:500 21px/1.45 var(--display);display:block}.alist span{color:var(--muted);font-size:15px}
"""


def today_kst() -> str:
    return (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=9)).date().isoformat()


def load(data_dir: str = "data") -> list[dict]:
    out = []
    for f in sorted(pathlib.Path(data_dir, "articles").glob("*.json")):
        a = json.loads(f.read_text(encoding="utf-8"))
        if a.get("status", "published") != "published" or len(a.get("body", "")) < MIN_BODY:
            continue
        if a.get("scheduled") and a["date"] > today_kst():  # 예약 글: 그날 첫 빌드(매일 05:50 시세 커밋)부터 보인다
            continue
        out.append(a)
    return sorted(out, key=lambda a: a["date"], reverse=True)


def has_affiliate(a: dict) -> bool:
    """상품 카드나 본문 속 상품 페이지 링크(p/…)가 있으면 제휴 글 → 페이지 맨 위에 [광고] 띠를 붙인다."""
    return bool(a.get("products") or a.get("naver")) or "](p/" in a.get("body", "")


def _inline(t: str, root: str) -> str:
    t = html.escape(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    # 링크는 사이트 안 경로만 (외부 링크·제휴 링크를 본문에 숨기지 않는다)
    return re.sub(r"\[(.+?)\]\(((?!https?:|//)[\w./#?=&-]+)\)", lambda m: f'<a href="{root}{m.group(2)}">{m.group(1)}</a>', t)


def render(body: str, root: str = "../") -> str:
    out, lst, tbl = [], [], []

    def flush():
        if lst:
            out.append("<ul>" + "".join(f"<li>{x}</li>" for x in lst) + "</ul>"); lst.clear()
        if tbl:
            head, *rows = tbl
            # 휴대폰에서 칸이 많은 표가 글자 단위로 쪼개지지 않게: 감싸서 가로로 밀어 보게 한다
            wide = f' class="wide" style="min-width:{len(head) * 110}px"' if len(head) >= 5 else ""
            out.append(f'<div class="tw"><table{wide}><thead><tr>' + "".join(f"<th>{c}</th>" for c in head) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>"); tbl.clear()
    for line in body.splitlines():
        s = line.strip()
        if s.startswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if not all(set(c) <= set("-: ") for c in cells):
                tbl.append([_inline(c, root) for c in cells])
            continue
        if s.startswith("- "):
            lst.append(_inline(s[2:], root)); continue
        flush()
        if s.startswith("## "):
            out.append(f"<h2>{_inline(s[3:], root)}</h2>")
        elif s:
            out.append(f"<p>{_inline(s, root)}</p>")
    flush()
    return "\n".join(out)


NAVER_DISCLOSURE = "이 포스팅은 네이버 쇼핑 커넥트 활동의 일환으로, 판매 발생 시 수수료를 제공받습니다."


def load_naver(path: str = "data/naver_products.json") -> list[dict]:
    f = pathlib.Path(path)
    return json.loads(f.read_text(encoding="utf-8")).get("items", []) if f.exists() else []


def naver_for(a: dict, items: list[dict]) -> list[dict]:
    """글에 붙일 네이버 상품(최대 2개). 글에 naver 목록이 있으면 그것만, 없으면 제목·키워드로 고른다."""
    by_id = {i["id"]: i for i in items}
    if "naver" in a:
        return [by_id[x] for x in a["naver"][:2] if x in by_id]
    text = a.get("title", "") + " " + " ".join(a.get("keywords", []))
    return [i for i in items if any(m in text for m in i.get("match", []))][:2]


def naver_box(picks: list[dict]) -> str:
    """국내 구매 칸. 알리 카드와 섞지 않고, 가격 숫자 없이 고른 이유만 적는다. 링크는 받은 그대로, 클릭할 때만 연결."""
    if not picks:
        return ""
    e = html.escape
    li = "".join(f'<li><a href="{e(i["url"])}" target="_blank" rel="sponsored nofollow noopener">{e(i["name"])}</a>'
                 f'<span>{e(i["why"])}</span></li>' for i in picks)
    return (f'<section class="naverbox"><h2>국내에서 바로 산다면</h2><p class="ad">{NAVER_DISCLOSURE}</p>'
            f'<p class="small">인증·A/S·빠른 배송이 중요한 물건은 국내 판매처를 권해요. 가격은 판매처에서 확인하세요.</p><ul>{li}</ul></section>')


CARD_AD = "[광고] 아래 상품은 제휴 링크로 연결됩니다. 구매 시 돈 줍는 삼촌이 일정액의 수수료를 받습니다."


def page_body(a: dict, cards: str, naver: str = "") -> str:
    e = html.escape
    d = dt.date.fromisoformat(a["date"])
    ad = (f'<h2>삼촌이 고른 물건</h2><p class="ad">{CARD_AD}</p>'
          f'<div class="grid">{cards}</div>') if cards else ""
    return (f'<article class="article"><p class="small"><a href="../guide.html">삼촌의 글</a></p><h1>{e(a["title"])}</h1>'
            f'<p class="meta">{d.year}년 {d.month}월 {d.day}일 · <a href="../about.html">돈 줍는 삼촌</a></p><p class="lede">{e(a["desc"])}</p>'
            f'{BL.photo_block(a)}{render(a["body"])}{refs_html(a)}{ad}{naver}{BL.author_box()}</article>')


def refs_html(a: dict) -> str:
    """글 끝 '삼촌이 참고한 자료'. 표시 내용은 근거 꾸러미(확인된 자료)에서 가져온다: 글이 제목·저널을 바꿔 적어도 원래대로 나온다."""
    srcs = allowed_sources(a)
    if not srcs:
        return ""
    e = html.escape
    p = pack_for(a.get("search", ""))
    by_url = {s["url"]: s for s in p.get("papers", []) + p.get("official", [])}
    items = []
    for s in srcs:
        r = by_url.get(s.get("url", ""), {})
        if r.get("kind") == "paper":
            who = ", ".join(r.get("authors", [])[:2]) + (" 외" if len(r.get("authors", [])) > 2 else "")
            text = f'{e(who)} ({r.get("year")}). {e(r.get("title", ""))}. <i>{e(r.get("venue", ""))}</i>'
        elif r:
            text = e(r.get("name", ""))
        else:
            continue
        note = f' · {e(s["note"])}' if s.get("note") else ""
        items.append(f'<li><a href="{e(s["url"])}" rel="noopener" target="_blank">{text}</a>{note}</li>')
    return f'<section class="refs"><h2>삼촌이 참고한 자료</h2><ol>{"".join(items)}</ol></section>' if items else ""


def list_body(arts: list[dict]) -> str:
    e = html.escape
    items = "".join(f'<li><a href="guide/{a["slug"]}.html"><b>{e(a["title"])}</b><span>{e(a["desc"])}</span></a></li>' for a in arts)
    return f'<h1>삼촌의 글</h1><p class="lede">사기 전에, 쓰기 전에 궁금한 것을 계산으로 답합니다.</p><ul class="alist" style="margin-top:20px">{items}</ul>'


def home_block(arts: list[dict], n: int = 3) -> str:
    if not arts:
        return ""
    e = html.escape
    items = "".join(f'<li><a href="guide/{a["slug"]}.html"><b>{e(a["title"])}</b><span>{e(a["desc"])}</span></a></li>' for a in arts[:n])
    return (f'<section id="guide"><div class="sechead"><h2>삼촌의 글</h2><a href="guide.html" class="small">전체 보기<span class="sr"> (삼촌의 글)</span></a></div>'
            f'<ul class="alist">{items}</ul></section>')


def ld(a: dict, base: str) -> dict:
    return {"@context": "https://schema.org", "@type": "Article", "headline": a["title"], "description": a["desc"],
            "datePublished": a["date"], "dateModified": a.get("updated", a["date"]), "inLanguage": "ko",
            "author": {"@type": "Organization", "name": "돈 줍는 삼촌"}, "mainEntityOfPage": f"{base}/guide/{a['slug']}.html",
            **({"citation": [s["url"] for s in allowed_sources(a)]} if allowed_sources(a) else {})}


BANNED = ("직접 써 봤", "직접 사용해 보니", "써 보니 효과", "실사용 후기", "내돈내산", "최저가 보장", "무조건", "100% 효과", "완치", "치료", "부작용 없", "역대급 할인", "지금 안 사면")


def validate(a: dict, product_slugs: set[str], calc_slugs: set[str], article_slugs: set[str]) -> list[str]:
    """자동 작성 글이 바로 올라가도 되는지 검사한다. 빈 목록이면 통과."""
    err = []
    for k in ("slug", "date", "title", "desc", "body"):
        if not a.get(k):
            err.append(f"{k} 없음")
    body = a.get("body", "")
    if len(body) < MIN_BODY:
        err.append(f"본문 {len(body)}자 (최소 {MIN_BODY})")
    if body.count("## ") < 2:
        err.append("소제목 2개 이상 필요")
    if re.search(r"https?://", body):
        err.append("본문에 외부 링크 금지")
    for w in BANNED:
        if w in body or w in a.get("title", ""):
            err.append(f"금지 표현: {w}")
    for path in re.findall(r"\]\(([^)]+)\)", body):
        m = re.fullmatch(r"(calc|p|guide)/([\w-]+)\.html(#[\w-]*)?", path)
        ok = m and (m.group(2) in {"calc": calc_slugs, "p": product_slugs, "guide": article_slugs}[m.group(1)])
        if not ok:
            err.append(f"없는 내부 링크: {path}")
    if len(a.get("naver", [])) > 2:
        err.append("네이버 상품은 2개까지")
    if len(a.get("products", [])) > 2:
        err.append("상품은 2개까지")
    for s in a.get("products", []):
        if s not in product_slugs:
            err.append(f"없는 상품: {s}")
    if a.get("date", "") >= HUMAN_RULES_FROM and (a.get("products") or a.get("naver") or "](p/" in body):
        err.append("2026-12-15 이후 글은 제휴 없음: products·naver 비우고 본문 상품 링크(p/) 빼기")
    if max(a.get("date", ""), a.get("updated", "")) >= HUMAN_RULES_FROM:
        err += human_problems(body)
    if a.get("date", "") >= SEARCH_RULES_FROM:
        q = a.get("search", "")
        if not q:
            err.append("search 칸(고른 검색어) 없음: docs/KEYWORD_RADAR.md 에서 고르기")
        elif not 0 <= a.get("title", "").find(q) <= 10 or q not in a.get("desc", ""):
            err.append(f"검색어 '{q}'를 제목 맨 앞쪽(10자 안에서 시작)과 desc 에 그대로 넣기")
        err += tax_problems(a, q)
    err += source_problems(a)  # sources 를 적었으면 날짜와 상관없이 꾸러미 안이어야
    if a.get("date", "") >= ASSUME_RULE_FROM and WON.search(a.get("title", "")):
        t = a.get("title", "")
        if max(a.get("date", ""), a.get("updated", "")) >= VAGUE_RULE_FROM:
            ok = title_condition_ok(t)
        else:
            ok = bool(ASSUME_MARK.search(t))
        if not ok:
            err.append("제목의 금액에 가정 조건이 없음: '7~8월 빼고 401kWh면 약 ○원'·'(월 1,200km·휘발유 1,850원 기준)'처럼 "
                       "숫자나 구체적인 조건을 적거나 제목에서 숫자를 빼기. '(계산기 기준)'·'(위 가정)'처럼 무엇을 가정했는지 "
                       "안 보이는 말은 조건으로 치지 않음")
    if max(a.get("date", ""), a.get("updated", "")) >= DESC_RULE_FROM:
        err += desc_condition_problems(a)
    return err


# 정책 검사 2026-12-26(해외여행 전압 플러그 글): 제목 검사(title_condition_ok)는 금액 낀 제목만 봐서, desc 가 가정 계산(열선 저항 일정)의
# 결론을 '열이 거의 안 나는 이유를 계산으로 보여'처럼 확정해 말한 것을 못 잡았다. desc 엔 금액이 없어서 금액 검사도 비켜 갔다.
# 본문이 '가정'한 계산을 쓰고 desc 가 그 계산을 말하면, desc 에도 '가정'을 적어야 한다(숫자나 '기준'만으로는 통과 안 함: 그 desc 는 220V 같은 숫자가 있었다).
DESC_RULE_FROM = "2026-12-26"
_DESC_CALC = re.compile(r"계산|따져\s?보|셈해")


def desc_condition_problems(a: dict) -> list[str]:
    """desc 가 본문의 가정 계산 결과를 확정처럼 말하면 문제. 빈 목록이면 통과."""
    d, body = a.get("desc", ""), a.get("body", "")
    if re.search(r"가정(?!용)", body) and _DESC_CALC.search(d) and not re.search(r"가정(?!용)", d):
        return ["desc 가 본문의 가정 계산을 말하는데 '가정'이 없음: '○○로 가정해 계산하면'처럼 desc 에도 가정을 밝히고, "
                "결론을 '~하는 이유'처럼 확정하지 말기"]
    return []


# 사람 냄새 나는 글 (BK 2026-12-14 '삼촌은 어필리에이트 상관없이 애드센스를 위해 글을 올려, AI 글이 아닌 사람 냄새가 나는 것으로').
# AI 티 표현 목록은 epoko77-ai/im-not-ai · NomaDamas/k-skill korean-humanizer(둘 다 MIT)의 분류(S1 결정적 패턴)에서 우리 글에 맞는 것만 골랐다.
# 12/14까지 글을 재 보니 문구보다 겉모습이 문제였다: 굵은 글씨 평균 12번(최대 35), 목록·표가 거의 매 글, 1인칭(저는·제가)이 0~1번.
HUMAN_RULES_FROM = "2026-12-15"
SEARCH_RULES_FROM = "2026-12-18"  # 검색어 레이더로 주제 고르기 (BK 12/14 '가장 핫한 키워드를 추려서 검색어에 노출')
AI_TELLS = ("—", "–", "결론적으로", "요약하면", "정리하자면", "시사하는 바", "주목할 만", "본질적으로", "핵심적으로", "에 있어서",
            "되어지", "보여지", "도움이 되셨", "도움이 되었으면", "알아보겠습니다", "알아볼게요", "살펴보겠습니다", "살펴볼게요",
            "총정리", "꿀팁", "완벽 가이드", "완벽 정리", "다양한", "것이 중요합니다", "것이 좋습니다", "지금이야말로", "할 때입니다",
            "좋은 질문", "반은 맞아요", "에 대해 알아", "이 글에서는", "바랍니다", "많은 분들", "필수적", "효과적인")
AI_TELL_LIMITS = {"통해": 1, "에 대해": 1, "또한": 1, "따라서": 1, "즉,": 1, "습니다": 3}  # 삼촌은 ~해요체, 합쇼체는 거의 안 씀
MAX_BOLD, MAX_LIST, MAX_TABLE, MIN_FIRST_PERSON = 4, 8, 2, 3
# 앞 글자가 한글이면 세지 않는다(문제가·공제가·요금제가 안의 "제가"를 1인칭으로 세던 오탐, 12/14 감독관)
FIRST_PERSON = re.compile(r"(?<![가-힣])(?:저는|제가|저라면|저도|제 생각|제 경우|삼촌[은이])")


_SOURCES: dict[str, str] | None = None


def source_keywords(path: pathlib.Path = pathlib.Path(__file__).resolve().parents[2] / "config/search_keywords.json") -> dict[str, str]:
    """세금·지원금처럼 해마다 숫자가 바뀌는 검색어 → 확인할 공식 안내 (config 의 source 칸)."""
    global _SOURCES
    if _SOURCES is None:
        try:
            _SOURCES = {k["q"]: k["source"] for k in json.loads(path.read_text(encoding="utf-8"))["keywords"] if k.get("source")}
        except (OSError, ValueError, KeyError):
            _SOURCES = {}
    return _SOURCES


TAX_WORDS = ("연말정산", "자동차세", "재산세", "소득세", "장려금", "건강보험")
TAX_ORG = re.compile(r"국세청|홈택스|위택스|건강보험공단|복지로|행정안전부")


def tax_problems(a: dict, q: str) -> list[str]:
    """세금·지원금 글: 해마다 바뀌는 숫자라 그 해 공식 안내를 확인했다는 표기가 있어야 한다(config 에 없는 검색어도 낱말로 잡음)."""
    srcs = source_keywords()
    if not srcs:
        return ["config/search_keywords.json 을 못 읽어 세금 검사를 할 수 없음"]
    if not (q in srcs or any(w in q or w in a.get("title", "") for w in TAX_WORDS)):
        return []
    y = int(a.get("date", "2026")[:4])
    years = {int(m) for m in re.findall(r"(20\d\d)년(?:\s*\d{1,2}월)?\s*기준", a.get("body", ""))}
    body = a.get("body", "")
    if not years & {y, y - 1} or not TAX_ORG.search(body) or "확인" not in body:
        src = srcs.get(q, "국세청·홈택스·위택스 공식 안내")
        return [f"세금·지원금 글 '{q}': 해마다 바뀌는 숫자라 {src}를 열어 확인하고 본문에 '{y}년 기준(○월 ○일 ○○ 안내 확인)'처럼 적기. "
                "확인 못 하면 숫자를 빼거나 다른 검색어로"]
    return []


SOURCES_RULES_FROM = "2026-12-18"  # 근거 꾸러미 출처 (BK 12/15 '유명한 잡지나 저널이나 학술지 … 출처는 넣어야 되고')
_PACKS: dict | None = None


def pack_for(q: str, path: pathlib.Path = pathlib.Path(__file__).resolve().parents[2] / "data/sources/packs.json") -> dict:
    global _PACKS
    if _PACKS is None:
        try:
            _PACKS = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            _PACKS = {}
    return _PACKS.get(q, {}) if q else {}


def _flat(t: str) -> str:
    return re.sub(r"\s+", " ", t).strip().lower()


def allowed_sources(a: dict) -> list[dict]:
    """글의 sources 중 꾸러미에서 확인된 것만 (참고 목록·JSON-LD 에 쓰는 것)."""
    p = pack_for(a.get("search", ""))
    ok = {s["url"] for s in p.get("papers", []) + p.get("official", [])}
    return [s for s in a.get("sources") or [] if s.get("url") in ok]


def source_problems(a: dict) -> list[str]:
    """꾸러미(data/sources/packs.json)의 확인된 자료만 인용한다. 논문은 초록 안 구절(evidence)을 그대로 적어 초록 밖 주장을 막는다.
    다시 모을 때도 글이 인용한 주소는 남기므로(pipeline.sources.merge) 이미 올린 글도 계속 통과한다."""
    srcs, err = a.get("sources") or [], []
    pack = pack_for(a.get("search", ""))
    allowed = {s["url"]: s for s in pack.get("papers", []) + pack.get("official", [])}
    for s in srcs:  # sources 를 적었으면 날짜와 상관없이 꾸러미 안이어야 한다
        u = s.get("url", "")
        r = allowed.get(u)
        if r is None:
            err.append(f"꾸러미에 없는 출처(가짜 인용 방지): {u or '(주소 없음)'}")
            continue
        if not s.get("cite") or len(s["cite"]) < 4 or s["cite"] not in a.get("body", ""):
            err.append(f"출처 {u}: cite(본문에서 부르는 이름, 4자 이상, 예 'PLOS ONE 2019년 논문')를 적고 본문에서 그 이름 그대로 쓰기")
        if r.get("kind") == "paper":
            ev = _flat(s.get("evidence", ""))
            if len(ev) < 20 or ev not in _flat(r.get("abstract", "")):
                err.append(f"논문 {u}: evidence 에 글이 기댄 초록 영어 구절(20자 이상)을 그대로 옮겨 적기 (초록 밖 주장 막기)")
    if a.get("date", "") < SOURCES_RULES_FROM or not allowed:
        return err
    if not srcs and not a.get("no_source_reason"):
        err.append(f"sources 1~5개 필요: data/sources/packs.json 의 '{a['search']}' 꾸러미에서 글에 실제로 맞는 것만. 맞는 게 없으면 no_source_reason 에 이유 한 줄")
    if len(srcs) > 5:
        err.append("sources 는 5개까지")
    return err


def search_dup_problems(arts: list[dict]) -> list[str]:
    """같은 검색어로 글이 두 편이면 서로 검색 순위를 깎는다. 레이더 표는 월요일에만 바뀌므로 여기서 막는다."""
    seen, err = {}, []
    for a in arts:
        q = a.get("search")
        if q and q in seen:
            err.append(f"{a.get('slug')}: 검색어 '{q}'는 이미 {seen[q]} 글이 씀, 다른 검색어 고르기")
        elif q:
            seen[q] = a.get("slug")
    return err


def human_problems(body: str) -> list[str]:
    """AI 티(정해진 표현·굵은 글씨·목록 범벅·1인칭 없음)를 찾는다. 빈 목록이면 통과."""
    err = [f"AI 티 표현: '{w}'" for w in AI_TELLS if w in body]
    err += [f"'{w}' {body.count(w)}번 (최대 {n})" for w, n in AI_TELL_LIMITS.items() if body.count(w) > n]
    if body.count("**") // 2 > MAX_BOLD:
        err.append(f"굵은 글씨 {body.count('**') // 2}곳 (최대 {MAX_BOLD})")
    bullets = len(re.findall(r"^\s*[-*+] ", body, re.M))
    if bullets > MAX_LIST:
        err.append(f"목록 줄 {bullets}개 (최대 {MAX_LIST}, 나머지는 문장으로)")
    tables = len(re.findall(r"^\|[-:| ]+\|$", body, re.M))
    if tables > MAX_TABLE:
        err.append(f"표 {tables}개 (최대 {MAX_TABLE})")
    if any(re.search(r"：|:(?!\d)", h) for h in re.findall(r"^## (.+)$", body, re.M)):
        err.append("소제목에 'A: B' 꼴 금지")
    if len(FIRST_PERSON.findall(body)) < MIN_FIRST_PERSON:
        err.append(f"1인칭(저는·제가·저라면 등) {len(FIRST_PERSON.findall(body))}번 (최소 {MIN_FIRST_PERSON}): 삼촌이 직접 계산·확인·판단한 대목을 쓰기")
    return err


# 이틀에 1편 (2026-11-29 BK '자동 글은 2일에 1편으로 퀄리티 높고 사람이 쓴 것처럼 정성 들여서')
CADENCE_FROM = "2026-12-01"


def cadence_problems(arts: list[dict]) -> list[str]:
    """CADENCE_FROM 이후 글은 바로 앞 글과 2일 이상 떨어져야 한다. 빈 목록이면 통과."""
    ds = sorted(dt.date.fromisoformat(a["date"]) for a in arts if a.get("date"))
    return [f"{b} 글이 {a} 글과 {(b - a).days}일 차이 (이틀에 1편)" for a, b in zip(ds, ds[1:])
            if b.isoformat() >= CADENCE_FROM and (b - a).days < 2]


# 가정 계산 숫자를 제목에 실제 결과처럼 쓰지 않기 (정책 검사 2026-11-27 공기청정기, 11/28 장거리 운전 글)
ASSUME_RULE_FROM = "2026-11-28"
WON = re.compile(r"\d[\d,.]*\s*(?:만|천)?\s*원")
ASSUME_MARK = re.compile(r"가정(?!용)|기준|[면]\s|[면][)·,]|[면]$")
# 12/17 정책 검사(전기요금 400kWh 글): '(계산기 기준)'이 위 검사를 통과했지만 실제 가정(7~8월 제외·주택용 저압·부가세·기금 포함)은 숨겼다.
# 빈 말 목록으로 막으면 '(이 계산기 기준)'처럼 계속 새어서(감독관 3회), 거꾸로 조건 표시(가정·기준·~면) 바로 앞 같은 마디에
# 숫자(금액 말고)나 구체적인 조건 낱말이 있어야만 조건으로 친다. 12/17 이후 쓰거나 고친 글부터.
VAGUE_RULE_FROM = "2026-12-17"
_COND_MARK = re.compile(r"가정(?!용)|기준|면(?=[\s)\]）·,?!]|$)")
_COND_SPLIT = re.compile(r"[(\[（【,，?!\-–—|:]")
_COND_WORD = re.compile(r"\d|주택용|저압|고압|부가세|기금|가구|혼자|맞벌이|하루|매일|주말|평일|겨울|여름|봄|가을|강풍|약풍|수면|휘발유|경유|LPG|아파트|원룸|빌라|중앙난방|개별난방|심야|할증|식구|해지|가입")


def title_condition_ok(title: str) -> bool:
    """제목에 '무엇을 가정했는지' 보이는 조건이 하나라도 있으면 True."""
    t = WON.sub("#", title)  # 결과 금액 자체는 조건이 아니다
    for m in _COND_MARK.finditer(t):
        before = t[:m.start()]
        o = max(before.rfind(c) for c in "([（【")
        if o > max(before.rfind(c) for c in ")]）】"):  # 괄호 안이면 그 괄호 속 전체가 한 마디
            seg = before[o + 1:]
        else:
            seg = _COND_SPLIT.split(before)[-1][-16:]
        if _COND_WORD.search(seg):
            return True
    return False


# 자동 글이 서로 비슷해 보이지 않게 (2026-11-20 BK, 애드센스 심사 중 "비슷한 글 반복" 방지)
SIMILAR_MAX = 0.18          # 두 글 본문의 4글자 조각 겹침 비율(자카드) 상한. 11/20 손질 후 최대 0.14
SAME_SENTENCE_MIN = 25      # 이 길이 이상 똑같은 문장이 두 글에 있으면 안 된다
STYLE_RULES_FROM = "2026-11-21"  # 아래 도입·말버릇 규칙은 이 날짜 이후 글부터
CATCHPHRASES = ("저도 처음엔", "결론부터", "먼저 답부터", "먼저 결론", "요금만 보면",
                "솔직히", "처음 헷갈린", "저도 단정", "줄은 몰랐", "제가 보기엔", "손이 멈춘")  # 12/14: 1인칭 말버릇도 최근 3편에 한 번

# 글 모양 돌려 쓰기 (2026-11-28 BK "동일한 틀의 글 양식 때문에 애드센스가… 다양한 조합으로"). 24편이 모두 소제목 5~9개·목록·표·
# "오늘 할 일 하나" 끝맺음으로 굳어 있었다. 이 날짜 이후 글은 shape 를 적고, 최근 3편과 다른 모양을 쓴다.
SHAPE_RULES_FROM = "2026-11-29"
SHAPES = ("짧은답", "긴가이드", "질문모음", "에세이", "세집비교", "따라하기")
ENDING_RE = re.compile(r"오늘.*(하나|한 가지)|한 줄로 정리|결국")  # 이런 끝 소제목은 최근 5편에 한 번만


def _grams(t: str, n: int = 4) -> set[str]:
    t = re.sub(r"\s+", "", t)
    return {t[i:i + n] for i in range(len(t) - n + 1)}


def _sentences(t: str) -> set[str]:
    out = set()
    for s in re.split(r"(?<=[.!?])\s+|\n", t):
        s = s.strip(" -|*#")
        if len(s) >= SAME_SENTENCE_MIN:
            out.add(s)
    return out


def _first_heading(body: str) -> str:
    m = re.search(r"^## (.+)$", body, re.M)
    return m.group(1).strip() if m else ""


def _last_heading(body: str) -> str:
    hs = re.findall(r"^## (.+)$", body, re.M)
    return hs[-1].strip() if hs else ""


def shape_problems(a: dict) -> list[str]:
    """shape 에 맞는 겉모습인지(표·목록·소제목 수·길이). 빈 목록이면 통과."""
    b, sh = a.get("body", ""), a.get("shape", "")
    hs = re.findall(r"^## (.+)$", b, re.M)
    tables = len(re.findall(r"^\|[-:| ]+\|$", b, re.M))
    lists = len(re.findall(r"^\s*[-*+] ", b, re.M))
    steps = len(re.findall(r"^\d+\. ", b, re.M))
    bad = {
        "짧은답": (not (1300 if a.get("date", "") >= HUMAN_RULES_FROM else 800) <= len(b) <= 2200 or tables > 0 or len(hs) > 3, "1,300~2,200자(12/14까지 글은 800자부터), 표 없음, 소제목 3개 이하"),
        "긴가이드": (len(b) < 3000 or tables < 1, "3,000자 이상, 표 1개 이상"),
        "질문모음": (len(hs) < 5 or sum(h.endswith("?") for h in hs) < len(hs) - 1, "소제목 5개 이상, (마지막 하나 빼고) 모두 질문형"),
        "에세이": (len(hs) > 2 or lists > 0 or tables > 0, "소제목 2개 이하, 목록·표 없음"),
        "세집비교": (tables < 1 or not all(x in b for x in ("A집", "B집", "C집")), "A집·B집·C집 사례 + 표 1개 이상"),
        "따라하기": (steps < 4, "번호 단계(1. 2. …) 4개 이상"),
    }
    if a.get("date", "") >= HUMAN_RULES_FROM and sh != "짧은답" and len(b) < 1500:
        return [f"본문 {len(b)}자: 짧은답 말고는 1,500자부터 (12/15~)"]
    if sh not in bad:
        return [f"shape '{sh}' 없음 (가능: {', '.join(SHAPES)})"]
    return [f"shape '{sh}' 조건 안 맞음: {bad[sh][1]}"] if bad[sh][0] else []


def similarity_problems(arts: list[dict]) -> list[str]:
    """글끼리 너무 닮았는지 검사한다. 빈 목록이면 통과."""
    err = []
    arts = sorted(arts, key=lambda a: (a.get("date", ""), a.get("slug", "")))
    err += search_dup_problems(arts)
    grams = [_grams(a.get("body", "")) for a in arts]
    sents = [_sentences(a.get("body", "")) for a in arts]
    for i in range(len(arts)):
        for j in range(i + 1, len(arts)):
            u = grams[i] | grams[j]
            r = len(grams[i] & grams[j]) / len(u) if u else 0
            if r >= SIMILAR_MAX:
                err.append(f"{arts[i]['slug']} ↔ {arts[j]['slug']} 본문 겹침 {r:.2f} (상한 {SIMILAR_MAX})")
            for s in sents[i] & sents[j]:
                err.append(f"{arts[i]['slug']} ↔ {arts[j]['slug']} 같은 문장: {s[:40]}")
    for k, a in enumerate(arts):
        if a.get("date", "") < STYLE_RULES_FROM:
            continue
        prev = arts[max(0, k - 3):k]
        head = _first_heading(a.get("body", ""))
        for p in prev:
            if head[:4] and head[:4] == _first_heading(p.get("body", ""))[:4]:
                err.append(f"{a['slug']}: 첫 소제목 시작이 최근 글({p['slug']})과 같음")
        for w in CATCHPHRASES:
            if w in a.get("body", "") and any(w in p.get("body", "") for p in prev):
                err.append(f"{a['slug']}: 말버릇 '{w}'를 최근 3편 안에서 또 씀")
        tail = _last_heading(a.get("body", ""))
        for p in arts[max(0, k - 5):k]:
            pt = _last_heading(p.get("body", ""))
            if tail.replace(" ", "")[:4] and tail.replace(" ", "")[:4] == pt.replace(" ", "")[:4]:
                err.append(f"{a['slug']}: 끝 소제목 시작이 최근 5편({p['slug']})과 같음")
            elif ENDING_RE.search(tail) and ENDING_RE.search(pt):
                err.append(f"{a['slug']}: '오늘 할 일 하나'류 끝맺음을 최근 5편({p['slug']})에서 이미 씀")
        if a.get("date", "") >= SHAPE_RULES_FROM:
            err += [f"{a['slug']}: {e}" for e in shape_problems(a)]
            for p in prev:
                if p.get("shape") and p.get("shape") == a.get("shape"):
                    err.append(f"{a['slug']}: 글 모양 '{a.get('shape')}'을 최근 3편({p['slug']})에서 이미 씀")
            if a.get("products") and any(p.get("products") for p in arts[max(0, k - 2):k] if p.get("date", "") >= SHAPE_RULES_FROM):
                err.append(f"{a['slug']}: 상품 카드는 3편에 1편만 (최근 2편에 이미 있음)")
    return err

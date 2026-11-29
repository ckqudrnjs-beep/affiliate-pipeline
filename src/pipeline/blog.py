"""don3chon 홈을 '사람이 쓰는 블로그'처럼 (2026-11-29 BK '사이트가 정보가 너무 과한가?? … 카테고리 별로 글만 있더라고').

- 홈 = 글쓴이 소개 + 분류 칩 + 새 글 + 분류별 최신 글 + 맨 아래 작은 '살림 도구'(계산기·무료 자료, #calcs 앵커 유지).
- 시세·퀴즈·소식·가격 기록·삼촌의 선택은 홈에서 빼고 바닥글 '더 보기'로 (주소는 그대로).
- 글 분류는 글 파일의 cat 값이 우선, 없으면 제목·주소 낱말로 정한다. 새 분류를 만드는 게 아니라 기존 글을 묶어 보여 주는 것.
- 사진: 글 파일에 photo {src, alt, caption} (src 는 static/photos/ 아래) 가 있고 그 파일이 실제로 있으면 글 맨 위와 홈 목록에 보인다. BK 사진 또는 출처가 기록된 무료 사진(data/photo_sources.json, static/photos/CREDITS.md)만, 캡션에 출처.
  없으면 아무것도 안 그린다(빈 자리 표시를 공개 사이트에 띄우지 않음).
"""
from __future__ import annotations

import datetime as dt
import html
import pathlib

# (키, 이름, 한 줄 설명, 판정 낱말) — 순서대로 먼저 맞는 분류
CATS = [
    ("money", "돈 관리", "연말정산·카드·가계부처럼 한 해 살림 돈을 정리하는 글", ("연말정산", "공제", "가계부", "고정비", "적금", "월급", "year-end")),
    ("direct", "해외 직구", "알리 직구 관세·부가세·합배송·고장 났을 때", ("알리", "직구", "관세", "통관", "ali-", "overseas")),
    ("heat", "난방·전기요금", "보일러·히터·전기장판·가습기, 겨울 고지서 계산", ("전기요금", "난방", "보일러", "히터", "온풍기", "전기장판", "전기요", "매트", "가습", "제습", "결로", "습도", "공기청정기", "고지서")),
    ("life", "겨울 살림·차", "겨울 집 점검, 차 시동·귀성길·차박, 여행 짐", ()),
]
CAT_NAME = {k: n for k, n, _, _ in CATS}

AUTHOR_LINE = "고지서와 영수증을 들여다보며 \"이거 하면 한 달에 얼마 더 나가지?\"를 계산해 보는 사람이에요. 한 사람이 혼자 쓰고 고칩니다."

CSS = """
.bloghead{display:grid;grid-template-columns:auto minmax(0,1fr);gap:20px;align-items:center;padding:40px 0 8px}
.bloghead img{width:76px;height:76px;border-radius:50%;object-fit:cover;background:var(--img);border:1px solid var(--line)}
.bloghead h1{font:500 30px/1.3 var(--display);margin:0 0 4px}
.bloghead p{margin:0;color:var(--muted);font-size:15px;max-width:60ch}
.bloghead .freeln{margin-top:8px;font-size:15px;color:var(--ink)}
.bloghead .freeln a{color:var(--green);font-weight:600}
@media (max-width:640px){.bloghead{grid-template-columns:56px minmax(0,1fr);gap:14px;align-items:start;padding-top:28px}.bloghead img{width:56px;height:56px}.bloghead h1{font-size:23px}}
.blogcats{display:flex;gap:8px;overflow-x:auto;padding:18px 0 4px;margin:0;scrollbar-width:none}
.blogcats a{flex:none;font-size:14px;text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:7px 14px;background:var(--card)}
.blogcats a:hover,.blogcats a:focus-visible{border-color:var(--green);color:var(--green)}
.posts{list-style:none;margin:0;padding:0}
.posts li{border-bottom:1px solid var(--line)}
.posts a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px;align-items:center;padding:18px 0;color:inherit;text-decoration:none}
.posts b{font:500 19px/1.45 var(--display);display:block}
.posts span.d{display:block;color:var(--muted);font-size:14px;margin-top:4px}
.posts span.x{display:block;color:var(--muted);font-size:15px;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.posts img{width:112px;height:84px;object-fit:cover;background:var(--img);border-radius:4px}
.posts a:hover b,.posts a:focus-visible b{color:var(--green);text-decoration:underline}
.posts li.lead a{grid-template-columns:minmax(0,1fr);padding-top:4px}
.posts li.lead img{width:100%;height:auto;aspect-ratio:16/9;border-radius:6px}
.posts li.lead b{font-size:25px;line-height:1.4}
@media (min-width:821px){.posts li.lead a:has(img){grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:32px}}
@media (max-width:640px){.posts img{width:84px;height:64px}.posts b{font-size:17px}.posts li.lead b{font-size:21px}}
.catgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px}
@media (max-width:820px){.catgrid{grid-template-columns:minmax(0,1fr)}}
.catgrid .sechead{margin:44px 0 6px}
.catgrid .sechead h2{font-size:22px}
.catgrid .more{display:inline-block;font-size:14px;color:var(--green);padding:12px 0}
.tools2{border-top:1px solid var(--ink);margin-top:56px;padding-top:18px}
.tools2 h2{font-size:22px;margin-bottom:6px}
.tools2 ul{list-style:none;padding:0;margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 24px}
.tools2 li{border-bottom:1px solid var(--line)}.tools2 li a{display:block;padding:11px 0;font-size:15px;color:inherit;text-decoration:none}
.tools2 li a:hover{color:var(--green);text-decoration:underline}
.tools2 li.free a{color:var(--green);font-weight:600}
.author{display:grid;grid-template-columns:56px minmax(0,1fr);gap:14px;align-items:center;border:1px solid var(--line);background:var(--card);padding:16px 18px;margin:36px 0 0}
.author img{width:56px;height:56px;border-radius:50%;object-fit:cover;background:var(--img)}
.author p{margin:0;font-size:15px;color:var(--muted)}.author b{color:var(--ink)}
.article figure.photo{margin:24px 0}.article figure.photo img{width:100%;height:auto;border-radius:6px;background:var(--img)}
.article figure.photo figcaption{font-size:14px;color:var(--muted);margin-top:6px}
.catlist h2{font-size:24px}
footer .more2{font-size:14px;color:var(--muted);margin-bottom:4px}
"""


def cat_of(a: dict) -> str:
    if a.get("cat") in CAT_NAME:
        return a["cat"]
    text = a.get("title", "") + " " + a.get("slug", "")
    for k, _, _, words in CATS:
        if any(w in text for w in words):
            return k
    return "life"


def avatar(root: str = "", static_dir: str = "static") -> str:
    """BK 사진(static/photos/author.jpg)이 있으면 그것, 없으면 동전이 그림."""
    return f"{root}photos/author.jpg" if pathlib.Path(static_dir, "photos", "author.jpg").exists() else f"{root}free/dongjeoni.png"


def has_photo(a: dict, static_dir: str = "static") -> bool:
    """photo.src 파일이 static/ 에 실제로 있을 때만 사진을 그린다 (사진은 Actions fetch-photos 가 나중에 받아 올 수 있음)."""
    src = (a.get("photo") or {}).get("src", "")
    return bool(src) and pathlib.Path(static_dir, src).is_file()


def _date(a: dict) -> str:
    d = dt.date.fromisoformat(a["date"])
    return f"{d.year}.{d.month:02d}.{d.day:02d}"


def _item(a: dict, root: str = "", lead: bool = False, desc: bool = True) -> str:
    e = html.escape
    ph = a.get("photo") or {}
    img = f'<img src="{root}{e(ph["src"])}" alt="{e(ph.get("alt", ""))}" loading="lazy">' if has_photo(a) else ""
    x = f'<span class="x">{e(a["desc"])}</span>' if desc else ""
    text = f'<div><b>{e(a["title"])}</b>{x}<span class="d">{CAT_NAME[cat_of(a)]} · {_date(a)}</span></div>'
    inner = (img + text) if lead else (text + img)
    return f'<li{" class=lead" if lead else ""}><a href="{root}guide/{a["slug"]}.html">{inner}</a></li>'


def home_body(arts: list[dict], tools: list[tuple[str, str]], recipes: list[dict] | None = None) -> str:
    """tools: [(경로, 이름)] 계산기·무료 자료 (홈 맨 아래, #calcs). recipes: 레시피 목록(최근 4개만 이름으로)."""
    e = html.escape
    by = {k: [a for a in arts if cat_of(a) == k] for k, *_ in CATS}
    chips = '<a href="guide.html">전체 글</a>' + "".join(
        f'<a href="#cat-{k}">{n}</a>' for k, n, *_ in CATS if by[k]) + ('<a href="recipe.html">레시피</a>' if recipes else "")
    head = f"""<section class="bloghead"><img src="{avatar()}" alt="돈 줍는 삼촌" width="76" height="76">
<div><h1>돈 줍는 삼촌의 살림 노트</h1><p>{e(AUTHOR_LINE)}</p>
<p class="freeln">무료로 받아 가세요: <a href="free.html">동전이 가계부 · 공과금 기록장 · 연말정산 준비표</a></p></div></section>
<nav class="blogcats" aria-label="글 분류">{chips}</nav>"""
    new = "".join(_item(a, lead=(i == 0)) for i, a in enumerate(arts[:5]))
    new = f'<section id="guide"><div class="sechead"><h2>새 글</h2><a href="guide.html" class="small">글 모두 보기</a></div><ul class="posts">{new}</ul></section>'
    shown = {a["slug"] for a in arts[:5]}
    cats = ""
    for k, n, _, _ in CATS:
        rest = [a for a in by[k] if a["slug"] not in shown][:4] or by[k][:4]
        if not rest:
            continue
        li = "".join(_item(a, desc=False) for a in rest)
        cats += (f'<section id="cat-{k}"><div class="sechead"><h2>{n}</h2><span>{len(by[k])}편</span></div>'
                 f'<ul class="posts">{li}</ul><a class="more" href="guide.html#{k}">{n} 글 모두 보기 →</a></section>')
    if recipes:
        li = "".join(f'<li><a href="recipe/{r["slug"]}.html"><div><b>{e(r["name"])}</b><span class="d">1인분 원가 레시피</span></div></a></li>'
                     for r in sorted(recipes, key=lambda r: r.get("date", ""), reverse=True)[:4])
        cats += (f'<section id="cat-recipe"><div class="sechead"><h2>레시피</h2><span>{len(recipes)}편</span></div>'
                 f'<ul class="posts">{li}</ul><a class="more" href="recipe.html">레시피 모두 보기 →</a></section>')
    tl = "".join(f'<li{" class=free" if u.startswith("free") else ""}><a href="{e(u)}">{e(t)}</a></li>' for u, t in tools)
    tools_sec = f'<section id="calcs" class="tools2"><h2>살림 도구</h2><p class="small">글에서 쓴 계산을 우리 집 숫자로 해 볼 수 있어요. 무료 · 회원가입 없음.</p><ul>{tl}</ul></section>'
    return f'{head}{new}<div class="catgrid">{cats}</div>{tools_sec}'


def guide_list(arts: list[dict]) -> str:
    """guide.html: 분류별로 묶은 전체 글 (앵커 #money 등)."""
    e = html.escape
    chips = "".join(f'<a href="#{k}">{n}</a>' for k, n, *_ in CATS if any(cat_of(a) == k for a in arts))
    out = f'<h1>삼촌의 글</h1><p class="lede">사기 전에, 쓰기 전에 궁금한 것을 계산으로 답합니다.</p><nav class="blogcats" aria-label="글 분류">{chips}</nav>'
    for k, n, d, _ in CATS:
        xs = [a for a in arts if cat_of(a) == k]
        if xs:
            out += (f'<section id="{k}" class="catlist"><div class="sechead"><h2>{n}</h2><span>{len(xs)}편</span></div>'
                    f'<p class="small">{e(d)}</p><ul class="posts">{"".join(_item(a, root="") for a in xs)}</ul></section>')
    return out


def photo_block(a: dict, root: str = "../") -> str:
    ph = a.get("photo") or {}
    if not has_photo(a):
        return ""
    e = html.escape
    cap = f'<figcaption>{e(ph["caption"])}</figcaption>' if ph.get("caption") else ""
    return f'<figure class="photo"><img src="{root}{e(ph["src"])}" alt="{e(ph.get("alt", ""))}" loading="lazy">{cap}</figure>'


def author_box(root: str = "../") -> str:
    return (f'<aside class="author"><img src="{avatar(root)}" alt="" width="56" height="56">'
            f'<p><b>글쓴이 · 돈 줍는 삼촌</b><br>{html.escape(AUTHOR_LINE)} <a href="{root}about.html">소개 보기</a></p></aside>')

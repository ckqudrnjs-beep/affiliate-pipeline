"""'돈 줍는 삼촌' 상품 계산 사이트 정적 생성기 (2026-11-08, PLAN.md C안).

config/site_products.csv → site/ (index.html, 카테고리, 상품별 페이지).
상품마다 '알리가 vs 쿠팡가' 차액·기다림 값·한 달 비용을 계산하고, 사람이 쓴 한 줄 판단(note)을 붙인다.
note가 비어 있는 상품은 얇은 자동 페이지가 되므로 만들지 않는다.
"""
from __future__ import annotations

import csv
import datetime as dt
import html
import json
import pathlib
import re
import sys

from .calcs import CALC_CSS, CALCS, COMMON_JS
from . import ali_codes as AC
from . import affil as AF
from . import photo_studio as PS
from . import fixed_cost as FC
from . import free_sheets as FS
from .compliance import ALLOWED_LINK_HOSTS
from . import news as N
from . import report as R
from . import daily as DY
from . import articles as A
from . import blog as BL
from . import prices as PR
from . import questions as Q
from . import recipes as RC
from . import shopping as SH
from . import seo as S
from urllib.parse import urlparse

BRAND = "돈 줍는 삼촌"
SEO_CSS = """.related{margin-top:36px}.related h2{font:500 22px/1.4 var(--display);margin:0 0 6px}
.trycalc p{font-size:16px}.qhead{font:500 18px/1.4 var(--display);margin:28px 0 8px}
.qlist{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:4px 18px}
.qlist li{border-bottom:1px solid var(--line);padding:10px 0}.qlist a{color:inherit;text-decoration:none;font-size:15px}
.qlist a:hover,.qlist a:focus-visible{color:var(--green);text-decoration:underline}
.article h3{font-size:17px;margin:22px 0 4px}
"""
CATEGORIES = {"clean": "청소", "heat": "겨울 난방", "living": "생활·조명", "humidify": "겨울 가습",
              "kitchen": "주방", "digital": "IT·디지털", "goods": "생활 잡화", "car": "자동차", "humidity": "습도 관리", "tools": "공구"}
# 쿠팡 파트너스 공식 권장 문구를 그대로 쓴다 ("포스팅" 대신 바꾸지 않음)
DISCLOSURE = ("이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. "
              "알리익스프레스 어필리에이트 링크도 포함되어 있어 구매 시 일정액의 수수료를 제공받습니다.")
COUPANG_LINE, ALI_LINE = DISCLOSURE.split(". ", 1)
COUPANG_LINE += "."


def disclosure_for(body: str) -> str:
    """페이지에 실제로 있는 제휴사만 적는다 (2026-11-22 애드센스 점검: 쿠팡 링크만 있는 레시피에 알리 문구가 붙어 있었음).
    어느 쪽 링크인지 알 수 없으면(내부 상품 링크만 있는 글 등) 두 문장을 모두 적는다."""
    cp, ali = "coupang.com" in body, "aliexpress" in body
    if cp and not ali:
        return COUPANG_LINE
    if ali and not cp:
        return "이 페이지에는 알리익스프레스 어필리에이트 링크가 포함되어 있어 구매 시 일정액의 수수료를 제공받습니다."
    return DISCLOSURE


MIN_NOTE = 40
# 상품 정리 규칙 (docs/PRODUCTS_AUTO.md): 철 지난 계절 상품은 잠시 내렸다가 철이 오면 자동으로 다시 올린다
NEW_DAYS = 14  # 새로 들어온 물건: 등록(addedDate) 후 14일 동안만 홈 칸·NEW 표시. 상품 자체는 남는다.
SEASON_MONTHS = {"heat": {10, 11, 12, 1, 2, 3}, "humidify": {10, 11, 12, 1, 2, 3}}
_cfg_path = pathlib.Path("config/site.json")
CFG = json.loads(_cfg_path.read_text(encoding="utf-8")) if _cfg_path.exists() else {}
# 애드센스 심사: 제휴 링크 위주의 짧은 상품 페이지는 검색 색인·사이트맵에서 빼고 광고도 넣지 않는다 (config 로 끌 수 있음)
PRODUCT_NOINDEX = bool(CFG.get("productNoindex", True))
# 2026-12-16 BK(카드 '410(삭제)으로 바꾸기'): 제휴를 접어(12/14) 쓸모없는 상품 페이지 p/·가격알림 소식·상품 모음은 만들지 않고
# _worker.js 가 410(영구 삭제)으로 응답한다. 구글이 빨리 잊고 심사관이 얇은 쪽을 못 보게(GSC 색인 13/391 진단).
PRODUCTS_GONE = bool(CFG.get("productsGone", True))
BASE = CFG.get("baseUrl", "https://don3chon.com").rstrip("/")  # 판단 글이 이보다 짧으면 페이지를 만들지 않는다


def low_label(p: dict) -> str:
    n = int(p.get("lowDays") or 30)
    if not AF.ON:  # 기록을 멈춘 뒤라 '최근'이 오늘 기준으로 읽히지 않게
        return "알리 12/13까지 30일 중 최저가" if n >= 30 else f"알리 기록 {n}일 중 최저가"
    return "알리 최근 30일 최저가" if n >= 30 else f"알리 기록 {n}일 중 최저가"


TELEGRAM_URL = "https://t.me/don3chon_deal"
# 2026-11-22 BK '구독 좋아요 올릴 방안': 사이트에서 유튜브로 가는 길이 없었다 → 글 끝 한 줄 + 바닥글 링크.
# ?sub_confirmation=1 은 유튜브 공식 '구독 확인 창' 주소 (누르면 구독 여부를 이용자가 직접 고름).
YOUTUBE_URL = "https://www.youtube.com/@don3chon?sub_confirmation=1"


def yt_box() -> str:
    """글 끝 유튜브 한 줄. 광고 영역·주소는 건드리지 않는 일반 링크."""
    return (f'<aside class="ytbox"><p><b>동전이 만화로도 봐요</b> · 강아지 동전이가 우리 집 살림을 뒤집어 놓는 짧은 만화, '
            f'이틀에 한 편 저녁 7시에 올라와요.</p><a class="btn" href="{YOUTUBE_URL}" target="_blank" rel="noopener">유튜브에서 보기</a></aside>')


def tg_box() -> str:
    """텔레그램 가격 알림 구독 버튼 (BK OK 2026-11-13). 채널 글에는 제휴 링크가 있으므로 그 사실을 함께 적는다.
    2026-12-14 제휴 접음: 알림(제휴 링크 글)을 멈췄으므로 버튼도 내보내지 않는다."""
    if not AF.ON:
        return ""
    return (f'<aside class="tgbox"><p><b>가격 내려가면 알려 드릴까요?</b><br>'
            f'삼촌이 소개한 물건이 최근 기록 중 최저가로 내려가면 텔레그램으로 하루 최대 3개만 보내 드려요.</p>'
            f'<a class="btn" href="{TELEGRAM_URL}" target="_blank" rel="noopener">텔레그램으로 알림 받기</a>'
            f'<p class="small">알림 글에는 알리익스프레스 제휴 링크가 들어가며, 구매 시 수수료를 받을 수 있어요.</p></aside>')


def won(n: int) -> str:
    return f"{n:,}원"


CHANGE_PCT = 10


def price_history(data_dir: str = "data") -> dict[str, list[tuple[str, int]]]:
    hist: dict[str, list[tuple[str, int]]] = {}
    for f in sorted(pathlib.Path(data_dir, "prices").glob("*.csv")):
        with open(f, encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                if row.get("aliPrice"):
                    hist.setdefault(row["slug"], []).append((row["date"], int(row["aliPrice"])))
    for v in hist.values():
        v.sort()
    return hist


def in_season(d: dict, today: dt.date | None = None) -> bool:
    months = SEASON_MONTHS.get(d.get("category", ""))
    return not months or (today or dt.date.today()).month in months


def retired(data_dir: str = "data", today: dt.date | None = None) -> list[dict]:
    """사이트에서 내린 상품(판매 종료·가격 급등·철 지남). 주소는 남겨 안내 페이지를 만든다(글 속 링크가 깨지지 않게)."""
    out = []
    for f in sorted(pathlib.Path(data_dir, "products").glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        st = d.get("status", "active")
        if (st == "active" and in_season(d, today)) or st == "hidden":  # hidden: 브랜드·가품 위험으로 뺀 상품은 흔적도 남기지 않는다
            continue
        why = {"ended": "판매가 끝났어요", "paused": "가격이 많이 올라 잠시 내렸어요"}.get(st, "철이 지나 잠시 내렸어요")
        out.append(d | {"why": why})
    return out


def load(path="config/site_products.csv", allow_examples: bool = False, data_dir: str = "data") -> list[dict]:
    with open(path, encoding="utf-8") as f:
        rows = [r for r in csv.DictReader(f) if r.get("slug") and not r["slug"].startswith("#")]
    # 상품 원장: data/products/<slug>.json (상품당 파일 하나, 변경 이력은 Git). 판매 종료(status != active)는 뺀다.
    for f in sorted(pathlib.Path(data_dir, "products").glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        if d.get("status", "active") == "active" and in_season(d):
            rows.append({k: (v if isinstance(v, dict) else str(v)) for k, v in d.items()})  # aliCode 는 dict 그대로
    hist = price_history(data_dir)
    out = []
    for r in rows:
        h = hist.get(r["slug"])
        if h:  # 가장 최근 기록 가격으로 갱신하고, 최근 30일 최저가를 붙인다
            base, base_date = r.get("aliPrice"), r.get("priceDate")
            r["aliPrice"], r["priceDate"] = str(h[-1][1]), h[-1][0]
            if base and base.isdigit() and int(base) > 0:  # 소개 당시 가격과 10% 넘게 달라지면 표시
                ch = round((h[-1][1] - int(base)) / int(base) * 100)
                if abs(ch) >= CHANGE_PCT:
                    r["change"], r["basePrice"], r["baseDate"] = str(ch), base, base_date or ""
            last30 = [pr for d, pr in h if dt.date.fromisoformat(d) >= dt.date.fromisoformat(h[-1][0]) - dt.timedelta(days=30)]
            if len(last30) >= 7:
                r["low30"] = str(min(last30))
                # 기록이 30일이 안 되면 '최근 30일'이라고 쓰지 않는다 (실제 기록 기간을 적는다)
                first = min(dt.date.fromisoformat(d) for d, _ in h if dt.date.fromisoformat(d) >= dt.date.fromisoformat(h[-1][0]) - dt.timedelta(days=30))
                r["lowDays"] = str((dt.date.fromisoformat(h[-1][0]) - first).days + 1)
        # 예시 줄(가짜 가격·링크)은 실제 사이트에 내보내지 않는다 (쿠팡 약관 8조 2항 19호, 표시광고법)
        if any("EXAMPLE" in (r.get(k) or "") for k in ("aliUrl", "coupangUrl")) and not allow_examples:
            print(f"건너뜀(예시 데이터): {r['slug']}", file=sys.stderr)
            continue
        if len((r.get("note") or "").strip()) < MIN_NOTE:
            print(f"건너뜀(판단 글 부족): {r['slug']}", file=sys.stderr)
            continue
        if not AF.ON:  # 2026-12-14 제휴 접음: 구매 링크·할인코드를 아예 싣지 않는다 (가격 계산 기록만 남김)
            r["aliUrl"] = r["coupangUrl"] = ""
            r.pop("aliCode", None)
        for k in ("aliUrl", "coupangUrl"):
            host = urlparse(r.get(k) or "").hostname or ""
            if r.get(k) and host not in ALLOWED_LINK_HOSTS:
                raise ValueError(f"{r['slug']}: 허용되지 않은 링크 도메인 {host}")
        out.append(r | calc(r))
    return out


def calc(r: dict) -> dict:
    ali = int(r["aliPrice"])
    days, life = int(r.get("shipDays") or 10), max(int(r.get("lifeMonths") or 12), 1)
    if not str(r.get("coupangPrice") or "").strip():  # 쿠팡 비교 전: 알리 단독 소개
        return {"solo": True, "diff": 0, "ratio": 0, "perDay": 0, "wait": days, "monthAli": ali // life, "monthCp": 0,
                "aliWins": True, "verdict": "알리 단독 소개"}
    cp = int(r["coupangPrice"])
    diff = cp - ali
    ratio = round(diff / (cp if diff >= 0 else ali) * 100) if cp and ali else 0  # 비싼 쪽 대비 %
    wait = max(days - 1, 1)  # 쿠팡 로켓배송 하루 기준
    per_day = diff // wait
    ali_wins = diff >= 5000 and ratio >= 25
    return {"diff": diff, "ratio": ratio, "perDay": per_day, "wait": wait,
            "monthAli": ali // life, "monthCp": cp // life, "aliWins": ali_wins,
            "verdict": (("급하지 않으면 알리" if ali_wins else "쿠팡이 낫다") if AF.ON else frozen_verdict(diff)), "solo": False}


def frozen_verdict(diff: int) -> str:
    """제휴를 접은 뒤의 결론: 권유 없이 차액 부호 그대로 기록일 사실만 적는다."""
    if diff > 0:
        return "기록일 기준 알리가 더 낮았음"
    if diff < 0:
        return "기록일 기준 쿠팡이 더 낮았음"
    return "기록일 기준 두 곳 가격이 같았음"


CSS = """
/* 큐레이션 매장: 미색 바탕·먹색 글자·깊은 초록 하나. 명조 제목, 넓은 여백, 큰 상품 사진 */
:root{--bg:#f7f6f2;--card:#ffffff;--ink:#1b1c1a;--muted:#6b6d66;--line:#e2e0d8;--green:#1f4d3a;--greenbg:#eef2ee;
--coin:#1f4d3a;--coin-ink:#ffffff;--hero:#f7f6f2;--hero-ink:#1b1c1a;--shadow:none;--img:#ecebe5;
--display:"Noto Serif KR","AppleMyungjo","Batang",serif;--body:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;--mono:"Noto Sans KR","Apple SD Gothic Neo",sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141513;--card:#1b1c1a;--ink:#ecebe6;--muted:#a3a59d;--line:#2d2f2b;--green:#8fc2a6;--greenbg:#1f2a24;--coin:#8fc2a6;--coin-ink:#10140f;--hero:#141513;--hero-ink:#ecebe6;--img:#23251f;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#141513;--card:#1b1c1a;--ink:#ecebe6;--muted:#a3a59d;--line:#2d2f2b;--green:#8fc2a6;--greenbg:#1f2a24;--coin:#8fc2a6;--coin-ink:#10140f;--hero:#141513;--hero-ink:#ecebe6;--img:#23251f;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.75 var(--body);word-break:keep-all;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased;letter-spacing:-.01em}
a{color:var(--ink)}
.wrap{max-width:1080px;margin:0 auto;padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}
main.wrap{padding-block:8px 80px}
/* 쿠팡 가이드(공지 160): 상단 표시는 본문보다 크거나 눈에 띄는 색. 본문 16px과 같은 크기 + 초록 강조 */
.adbar{font-size:16px;font-weight:600;color:var(--green);background:var(--greenbg);border-bottom:1px solid var(--line);line-height:1.6}
.adbar .wrap{padding-block:8px}
.tgbox{border:1px solid var(--line);background:var(--greenbg);padding:16px 18px;margin:32px 0}
.ytbox{border:1px solid var(--line);padding:14px 18px;margin:0 0 32px}.ytbox p{margin:0 0 10px}.tgbox p{margin:0 0 12px}.tgbox .small{margin:12px 0 0;color:var(--muted)}
header.top{border-bottom:1px solid var(--line);background:var(--bg)}
header.top .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-block:22px}
.logo{font:600 22px/1 var(--display);color:var(--ink);text-decoration:none;letter-spacing:-.02em}
.logo small{display:block;font:500 10px/1 var(--body);letter-spacing:.32em;color:var(--muted);margin-top:6px}
nav.menu{display:flex;gap:26px}nav.menu a{font-size:14px;color:var(--muted);text-decoration:none}
nav.menu a:hover{color:var(--ink)}
.logo,nav.menu a{white-space:nowrap}
@media (max-width:640px){header.top .wrap{flex-wrap:wrap;gap:4px;padding-block:16px 4px}nav.menu{width:100%;gap:20px;overflow-x:auto}nav.menu a{font-size:14px}}
.hero .wrap{padding-block:72px 56px;text-align:left}
@media (max-width:640px){.hero .wrap{padding-block:44px 36px}}
.eyebrow{font-size:12px;letter-spacing:.24em;color:var(--green);font-weight:600;margin:0 0 14px}
.hero h1{font:500 clamp(34px,6vw,60px)/1.18 var(--display);margin:0;letter-spacing:-.03em;text-wrap:balance}
.hero p{margin:20px 0 0;color:var(--muted);max-width:44ch;font-size:17px}
h1{font:500 36px/1.3 var(--display);margin:40px 0 10px;text-wrap:balance;letter-spacing:-.02em}
h2{font:500 28px/1.3 var(--display);margin:0;letter-spacing:-.02em;text-wrap:balance}
.sechead{display:flex;justify-content:space-between;align-items:end;gap:16px;border-top:1px solid var(--ink);padding-top:18px;margin:56px 0 28px}
.sechead span{font-size:13px;color:var(--muted)}
.sechead a{padding:10px 0}
nav.menu a{padding:10px 0}
footer a{display:inline-block;padding:8px 0}
.lede{color:var(--muted);max-width:62ch;margin:0}
.refs{margin-top:28px;font-size:.88rem;color:var(--muted)}.article .refs h2{font-size:1rem;margin:0 0 6px}.refs ol{padding-left:1.2em}.refs li{margin:4px 0;word-break:break-word}
.picks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px 28px}
@media (max-width:860px){.picks{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.picks{grid-template-columns:minmax(0,1fr)}}
.pick{display:flex;flex-direction:column;gap:10px;color:inherit;text-decoration:none}
.pick.lead{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:40px;align-items:center}
@media (max-width:720px){.pick.lead{grid-template-columns:minmax(0,1fr);gap:16px}}
.ph{aspect-ratio:4/3;max-width:100%;background:var(--img);display:grid;place-items:center;overflow:hidden;position:relative}
.ph img,.ph video{width:100%;height:100%;object-fit:contain;transition:transform .6s}
.pick:hover .ph img{transform:scale(1.03)}
.ph em{font:500 15px var(--display);font-style:normal;color:var(--muted);padding:20px;text-align:center}
@media (max-width:520px){.sechead span{display:none}}
.cat{font-size:12px;letter-spacing:.18em;color:var(--muted)}
.pick .nm{font:500 21px/1.4 var(--display);letter-spacing:-.02em}
.pick.lead .nm{font-size:clamp(26px,3.4vw,36px)}
.why{color:var(--muted);font-size:15px;margin:0}
.price{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;font-variant-numeric:tabular-nums;border-top:1px solid var(--line);padding-top:10px}
.price b{font-weight:600}.chg{font-size:12px;font-weight:600;padding:1px 8px;border:1px solid currentColor}.chg.down{color:var(--green)}.chg.up{color:#8a4b2a}.price .v{color:var(--green);font-weight:600}
.picks.compact{grid-template-columns:repeat(4,minmax(0,1fr));gap:32px 20px}
@media (max-width:960px){.picks.compact{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:720px){.picks.compact{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px}}
.picks.compact .why,.picks.compact .cat{display:none}.picks.compact .nm{font-size:17px}.picks.compact .price{font-size:13px;gap:8px}
.chips{display:flex;gap:8px;margin:0 0 8px;position:sticky;top:0;z-index:5;background:var(--bg);padding:10px 0;overflow-x:auto;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}.chips a{flex:none;white-space:nowrap;padding:8px 14px;border:1px solid var(--line);color:inherit;text-decoration:none;font-size:14px;background:var(--bg)}.chips a:hover{border-color:var(--ink)}.chips a[aria-current=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.catgroup{padding-top:28px;scroll-margin-top:64px}.catgroup h3{font:500 20px/1.4 var(--display);margin:0 0 16px;padding-bottom:10px;border-bottom:1px solid var(--line)}
/* 모바일 홈: 섹션 접고 펴기. 내용은 HTML에 그대로 있고(검색·광고 크롤러가 읽음) 화면에서만 접는다. JS가 없으면 모두 펼쳐진 채로 보인다. */
.foldbtn{display:none}
@media (max-width:720px){
.fold>.sechead{cursor:pointer;margin:0;padding:16px 0;align-items:center;border-top:1px solid var(--line);-webkit-tap-highlight-color:transparent}
.fold:first-of-type>.sechead,section.fold#picks>.sechead{border-top-color:var(--ink)}
.fold>.sechead h2{font-size:21px;flex:1;min-width:0}
.fold>.sechead span:not(.foldbtn){display:none}
#all.fold>.sechead span:not(.foldbtn){display:inline;font-size:12px;white-space:nowrap}
.fold>.sechead>a.small{display:none}
.fold .foldbtn{display:grid;place-items:center;flex:none;width:32px;height:32px;border:1px solid var(--line);border-radius:50%;background:none;transition:transform .2s}
.fold .foldbtn::before{content:"";width:8px;height:8px;border-right:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);transform:translateY(-2px) rotate(45deg)}
.fold.open>.sechead .foldbtn{transform:rotate(180deg)}
section.fold:not(.open)>:not(.sechead){display:none}
.fold.open>.sechead{margin-bottom:20px}
.fold.open>.sechead>a.small{display:inline}
.fold.open{padding-bottom:12px}
.catgroup.fold>h3{cursor:pointer;display:flex;justify-content:space-between;align-items:center;margin:0;padding:14px 0;font-size:18px}
.catgroup.fold{padding-top:0}
.catgroup.fold>h3 .foldbtn{width:28px;height:28px}
.catgroup.fold.open>h3{margin-bottom:16px}
.catgroup.fold.open>h3 .foldbtn{transform:rotate(180deg)}
.catgroup.fold:not(.open)>:not(h3){display:none}
}
.more{font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:4px}
.principles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}
@media (max-width:720px){.principles{grid-template-columns:minmax(0,1fr)}}
.principles div{border-top:1px solid var(--line);padding-top:16px}
.principles b{font:500 19px/1.4 var(--display);display:block;margin-bottom:6px}
.principles p{margin:0;color:var(--muted);font-size:15px}
.toolrow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line);background:var(--card)}
@media (max-width:720px){.toolrow{grid-template-columns:minmax(0,1fr)}}
.toolrow a{display:flex;flex-direction:column;gap:4px;padding:22px 24px;text-decoration:none;color:var(--ink);border-right:1px solid var(--line)}
.toolrow a:last-child{border-right:0}
@media (max-width:720px){.toolrow a{border-right:0;border-bottom:1px solid var(--line)}.toolrow a:last-child{border-bottom:0}}
.toolrow a b{font:500 18px/1.4 var(--display)}.toolrow a span{font-size:14px;color:var(--muted)}
.toolrow a:hover b{text-decoration:underline;text-underline-offset:4px}
.item{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid var(--line);padding:18px;color:inherit;text-decoration:none}
.item:hover{border-color:var(--ink)}.item .nm{font:500 18px/1.4 var(--display)}
.row{display:flex;justify-content:space-between;font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums}
.bar{display:none}.save{font-size:14px;color:var(--green);font-weight:600}
.pill{align-self:flex-start;font-size:11px;letter-spacing:.12em;font-weight:600;color:var(--green)}
.pill.cp{color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin-top:16px}
.receipt{background:var(--card);border:1px solid var(--line);padding:22px 24px;font-size:15px;line-height:2.1;font-variant-numeric:tabular-nums;max-width:560px}
.receipt div{display:flex;justify-content:space-between;gap:12px}.receipt .sum{border-top:1px solid var(--ink);margin-top:8px;padding-top:8px;color:var(--green);font-weight:600}
.verdict{font:500 26px/1.35 var(--display);margin:28px 0 6px}.verdict span{color:var(--green)}
.note{max-width:62ch}
.newtag{display:inline-block;font-size:11px;letter-spacing:.06em;padding:1px 6px;border-radius:4px;background:var(--green);color:var(--coin-ink);margin-right:4px}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 6px}
.btn{padding:14px 26px;text-decoration:none;font-weight:600;font-size:15px;border:1px solid var(--ink);color:var(--ink)}
.btn.main{background:var(--ink);color:var(--bg)}
.btn:focus-visible,.pick:focus-visible,.toolrow a:focus-visible{outline:2px solid var(--green);outline-offset:4px}
.small{font-size:13px;color:var(--muted)}
.ad{font-size:16px;font-weight:600;color:var(--green);border-left:3px solid var(--green);padding:4px 12px}
nav.cats{display:none}
footer{border-top:1px solid var(--line);font-size:13px;color:var(--muted)}
footer .wrap{padding-block:32px 48px}
.adfit{display:flex;justify-content:center;margin:32px 0 0}
footer .foot{margin-bottom:8px;color:var(--ink)}
@media (prefers-reduced-motion:reduce){.ph img{transition:none}}
.sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
"""
# 웹폰트 CSS 는 화면 그리기를 막지 않게 늦게 붙인다 (2026-11-16 모바일 속도: 이 CSS 가 첫 화면을 2~3초 막았음).
# 글꼴·굵기는 그대로라 다 받은 뒤 모습은 같다. 받기 전 잠깐은 기기 기본 글꼴(--display/--body 의 대체 글꼴).
FONT_URL = "https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500;600&family=Noto+Sans+KR:wght@400;500;600&display=swap"
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         f'<link rel="preload" as="style" href="{FONT_URL}"><link rel="stylesheet" href="{FONT_URL}" media="print" onload="this.media=\'all\'">'
         f'<noscript><link rel="stylesheet" href="{FONT_URL}"></noscript>')

ICONS = {
    "electric": '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    "aliexpress": '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
    "heater": '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 3-5 5-5 8 0 4 3 7 7 7z"/></svg>',
}


# 상품 영상: PC는 마우스를 올린 카드만, 모바일은 화면 가운데 카드만 재생 (전부 동시에 움직이지 않게)
VIDEO_JS = """(()=>{const vs=[...document.querySelectorAll('.ph video')];if(!vs.length)return;
const pio=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){const v=x.target;v.poster=v.dataset.poster||'';pio.unobserve(v)}}),{rootMargin:'600px 0px'});
vs.forEach(v=>v.dataset.poster&&pio.observe(v));
const play=v=>{v.play().catch(()=>{})},stop=v=>{v.pause();v.load()};
if(matchMedia('(hover:hover)').matches){vs.forEach(v=>{const c=v.closest('.pick')||v.parentNode;
c.addEventListener('mouseenter',()=>play(v));c.addEventListener('mouseleave',()=>stop(v))});return}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const io=new IntersectionObserver(es=>es.forEach(x=>x.isIntersecting?play(x.target):stop(x.target)),{rootMargin:'-40% 0px -40% 0px'});
vs.forEach(v=>io.observe(v))})()"""


def adsense_client() -> str:
    """config/site.json 의 adsensePublisherId (pub-… 또는 ca-pub-…) → ca-pub-… . 비어 있으면 광고 코드를 넣지 않는다."""
    pid = (CFG.get("adsensePublisherId") or "").strip()
    if not re.fullmatch(r"(ca-)?pub-\d{10,20}", pid):
        return ""
    return pid if pid.startswith("ca-") else "ca-" + pid


def adfit_slot(ads: bool) -> str:
    """config/site.json 의 adfitUnit (카카오 애드핏 광고 단위 ID, DAN-…) 이 있으면 본문 아래 배너 1개. 상품 페이지(ads=False)는 제외."""
    unit = (CFG.get("adfitUnit") or "").strip()
    if not ads or not re.fullmatch(r"DAN-[A-Za-z0-9]{6,40}", unit):
        return ""
    return (f'<div class="adfit"><ins class="kakao_ad_area" style="display:none" data-ad-unit="{unit}" data-ad-width="320" data-ad-height="100"></ins>'
            '<script async src="https://t1.daumcdn.net/kas/static/ba.min.js"></script></div>')


def page(title: str, desc: str, body: str, root: str = "", path: str = "", ld: dict | None = None, hero: str = "",
         ads: bool = True, noindex: bool = False, og: str = "og/default.png", crumbs: list[tuple[str, str]] | None = None,
         affiliate: bool = False) -> str:
    """ads=False: 애드센스 코드 제외(상품 페이지). noindex=True: 검색 색인 제외(제휴 위주 얇은 페이지)."""
    e = html.escape
    client = adsense_client()
    url = f"{BASE}/{path}"
    # 값 하나 또는 목록 (네이버에 https·http 두 사이트를 따로 등록하면 확인 값이 둘이다)
    meta = "".join(f'<meta name="{n}" content="{e(v)}">' for n, k in
                   (("google-site-verification", "googleSiteVerification"), ("naver-site-verification", "naverSiteVerification"))
                   for v in ([CFG[k]] if isinstance(CFG.get(k), str) else CFG.get(k) or []) if v)
    ld = ld or {"@context": "https://schema.org", "@type": "WebPage", "name": title, "description": desc, "url": url}
    lds = [ld] + ([S.crumbs(BASE, crumbs)] if crumbs else [])
    # 대가성 문구 띠: 제휴 링크(rel=sponsored)가 있는 페이지와 상품 페이지에만 (홈은 2026-11-16 BK 확인 후 상품 칸 옆 한 줄로 대체) (2026-11-16, 애드센스 심사 대비 — 계산기·소개처럼 링크 없는 페이지가 광고 페이지처럼 보이지 않게)
    # affiliate=True: 상품 카드·상품 페이지 링크가 있는 글 (2026-11-21: 네이버 상자가 없는 글은 [광고]가 글 끝에만 있었음 → 맨 위에도)
    if not AF.ON:  # 2026-12-14 제휴 접음: 남은 rel=sponsored 링크는 글자만 남기고, [광고] 띠도 붙이지 않는다
        body = AF.strip(body)
    adbar = (f'<div class="adbar"><div class="wrap">[광고] {disclosure_for(body)}</div></div>'
             if AF.ON and (affiliate or "sponsored" in body or path.startswith("p/")) else "")
    # 바닥글의 가격·제휴 안내도 대가성 띠와 같은 조건일 때만 (2026-11-16: 계산기·퀴즈까지 제휴 사이트처럼 보이지 않게)
    foot_note = ("가격은 표시한 날짜 기준이며 바뀔 수 있습니다. 구매 전 판매 페이지에서 최종 가격·배송일을 확인하세요."
                 f"<br>{BRAND} · 제휴 링크로 구매하셔도 가격은 같습니다." if adbar else f"{BRAND} · 생활비를 숫자로 계산해 보는 개인 사이트")
    og_type = "article" if ld.get("@type") in ("Article", "Recipe") else "website"  # 글·레시피는 article (2026-11-17 SEO 점검)
    head = (f'<link rel="canonical" href="{url}"><meta property="og:type" content="{og_type}"><meta property="og:site_name" content="{BRAND}">'
            f'<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">'
            f'<meta property="og:locale" content="ko_KR"><meta property="og:image" content="{BASE}/{og}"><meta property="og:image:width" content="1200">'
            f'<meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">{meta}'
            + (f'<meta name="google-adsense-account" content="{client}">' if client else "")
            + ('<meta name="robots" content="noindex,follow">' if noindex else "")
            + (f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={client}" crossorigin="anonymous"></script>' if client and ads else "")
            + "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in lds))
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)}</title>
<meta name="description" content="{e(desc)}">{head}<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#1f4d3a">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="alternate" type="application/rss+xml" title="{BRAND}" href="/feed.xml">{FONTS}<style>{CSS}{CALC_CSS}{SEO_CSS}{N.NEWS_CSS}{N.ARCHIVE_CSS}{A.CSS}{PR.CSS}{R.CSS}{RC.CSS}{DY.CSS}{SH.CSS}{BL.CSS}</style></head><body>
{adbar}
<header class="top"><div class="wrap"><a class="logo" href="{root}index.html">돈 줍는 삼촌<small>DON3CHON</small></a>
<nav class="menu"><a href="{root}guide.html">글</a><a href="{root}index.html#calcs">계산기</a><a href="{root}free.html">무료 자료</a><a href="{root}recipe.html">레시피</a><a href="{root}about.html">소개</a></nav></div></header>
{hero}<main class="wrap">{body.replace('<!--ADFIT-->', adfit_slot(ads)) if '<!--ADFIT-->' in body else body + adfit_slot(ads)}</main>
<footer><div class="wrap"><nav class="foot more2" aria-label="더 보기">더 보기 · <a href="{root}quiz.html">오늘의 얼마게</a> · <a href="{root}report.html">물가 리포트</a> · <a href="{root}shopping.html">장보기 리스트</a> · <a href="{root}news.html">소식</a> · <a href="{root}faq.html">질문</a> · <a href="{root}prices.html">가격 기록</a> · <a href="{root}items.html">삼촌의 선택</a></nav><nav class="foot"><a href="{root}about.html">소개</a> · <a href="{root}contact.html">문의</a> · <a href="{root}terms.html">이용약관</a> · <a href="{root}privacy.html">개인정보처리방침</a> · <a href="{YOUTUBE_URL}" target="_blank" rel="noopener">유튜브</a> · <a href="https://5raksil.com/">5락실 (무료 미니게임·공략)</a></nav>{foot_note}</div></footer>
<script>{VIDEO_JS};{VISIT_JS}</script>
</body></html>"""


def media(p: dict, root: str = "") -> str:
    """10초 이내 사용 영상(videoUrl)이 있으면 마우스를 올린(모바일: 화면 가운데) 카드만 소리 없이 재생, 없으면 사진, 둘 다 없으면 이름."""
    e = html.escape
    img = e(p.get("imageUrl") or "")
    # 2026-12-14 제휴 접음: 상품 영상에는 '광고 · 알리익스프레스 제휴 링크' 글자가 박혀 있어 사진만 쓴다
    if p.get("videoUrl") and AF.ON:
        v = p["videoUrl"] if p["videoUrl"].startswith("http") else root + p["videoUrl"]
        return (f'<video src="{e(v)}" data-poster="{img}" muted loop playsinline preload="none" '
                f'aria-label="{e(p["name"])} 사용 영상"></video>')
    return f'<img src="{img}" alt="{e(p["name"])}" loading="lazy">' if img else f'<em>{e(p["name"])}</em>'


def change_badge(p: dict) -> str:
    if not p.get("change"):
        return ""
    c = int(p["change"])
    if not AF.ON:  # 기록을 멈춘 뒤라 과거형으로만 적는다
        return (f'<span class="chg down">12/13 기록이 소개 때보다 {-c}% 낮았음</span>' if c < 0
                else f'<span class="chg up">12/13 기록이 소개 때보다 {c}% 높았음</span>')
    return (f'<span class="chg down">소개 때보다 {-c}% 내렸어요</span>' if c < 0
            else f'<span class="chg up">소개 때보다 {c}% 올랐어요</span>')


def price_line(p: dict) -> str:
    if p.get("solo"):
        return f'<span class="price"><span>알리 <b>{won(int(p["aliPrice"]))}</b></span><span class="v">해외 배송</span>{change_badge(p)}</span>'
    return (f'<span class="price"><span>알리 <b>{won(int(p["aliPrice"]))}</b></span><span>쿠팡 <b>{won(int(p["coupangPrice"]))}</b></span>'
            f'<span class="v">{p["verdict"]}</span></span>')


def is_new(p: dict, today: dt.date | None = None) -> bool:
    try:
        return ((today or dt.date.today()) - dt.date.fromisoformat(p.get("addedDate") or "")).days < NEW_DAYS
    except ValueError:
        return False


def pick(p: dict, lead: bool = False) -> str:
    e = html.escape
    d = dt.date.fromisoformat(p["priceDate"])
    return f"""<a class="pick{' lead' if lead else ''}" href="p/{p['slug']}.html"><div class="ph">{media(p)}</div><div style="display:flex;flex-direction:column;gap:10px">
<span class="cat">{'<b class="newtag">NEW</b> ' if is_new(p) else ''}{e(CATEGORIES.get(p['category'], ''))}</span>{_badge(p)}<span class="nm">{e(p['name'])}</span><p class="why">{e(p['note'])}</p>
{price_line(p)}
<span class="small">{d.month}월 {d.day}일 기준{'' if p.get('solo') else ' · 기능이 비슷한 제품 비교'}</span><span class="more">{'자세히 보기' if p.get('solo') else '계산 보기'}</span></div></a>"""


# 2026-12-14 제휴 접음: 알리 가격 기록(제휴 API)도 12/13 에서 멈춰서 '지금 살까?' 판정·배지를 내보내지 않는다
STOP_NOTE = '<p class="small">알리 가격 기록은 2026년 12월 13일까지 했어요. 아래 숫자는 그날까지의 기록이에요.</p>'


def _badge(p: dict) -> str:
    return PR.badge(HIST.get(p["slug"])) if AF.ON else ""


def card(p: dict, root: str = "") -> str:
    e = html.escape
    if p.get("solo"):
        return f"""<a class="item" href="{root}p/{p['slug']}.html">{_badge(p)}<span class="nm">{e(p['name'])}</span>
<span class="row"><span>알리 {won(int(p['aliPrice']))}</span><span>해외 배송</span></span></a>"""
    pill = ('<span class="pill">급하지 않으면 알리</span>' if p["aliWins"] else '<span class="pill cp">쿠팡이 낫다</span>') if AF.ON else ''
    return f"""<a class="item" href="{root}p/{p['slug']}.html">{pill}{_badge(p)}<span class="nm">{e(p['name'])}</span>
<span class="row"><span>알리 {won(int(p['aliPrice']))}</span><span>쿠팡 {won(int(p['coupangPrice']))}</span></span>
<span class="bar"><span style="width:{max(0, min(p['ratio'], 100))}%"></span></span>
<span class="save">{'알리' if p['diff'] >= 0 else '쿠팡'} 쪽이 {won(abs(p['diff']))} 낮음 ({abs(p['ratio'])}%)</span></a>"""


def product_page(p: dict) -> str:
    e = html.escape
    d = dt.date.fromisoformat(p["priceDate"])
    when = f"{d.month}월 {d.day}일 기준"
    cd = dt.date.fromisoformat(p.get("coupangPriceDate") or p["priceDate"])
    cpwhen = f"{cd.month}월 {cd.day}일 기준 (쿠팡 가격은 수시로 바뀝니다)"
    cat = CATEGORIES.get(p["category"], p["category"])
    first, second = (("aliUrl", "알리에서 보기"), ("coupangUrl", "쿠팡에서 보기")) if p["aliWins"] else (("coupangUrl", "쿠팡에서 보기"), ("aliUrl", "알리에서 보기"))
    btns = "".join(f'<a class="btn{" main" if i == 0 else ""}" href="{e(p[k])}" rel="sponsored nofollow noopener" target="_blank">{t}</a>'
                   for i, (k, t) in enumerate((first, second)) if p.get(k))
    if p.get("solo"):
        head = f"""<h1>{e(p['name'])}</h1>
<p class="lede">{when} 알리익스프레스 가격입니다.</p>
<div class="ph" style="max-width:560px;margin-top:24px">{media(p, "../")}</div>
{PR.buy_box(HIST.get(p["slug"])) if AF.ON else STOP_NOTE}
<h2 style="margin-top:32px">삼촌의 계산</h2>
<div class="receipt">
<div><span>알리 (해외 배송)</span><span>{won(int(p['aliPrice']))}</span></div>
{f'<div><span>소개 당시 가격 ({p["baseDate"]})</span><span>{won(int(p["basePrice"]))} · {change_badge(p)}</span></div>' if p.get("change") else ''}
{f'<div><span>{low_label(p)}</span><span>{won(int(p["low30"]))}</span></div>' if p.get("low30") else ''}
<div class="sum"><span>{p.get('lifeMonths') or 12}개월 쓰면 한 달에</span><span>{won(p['monthAli'])}</span></div>
</div>"""
    else:
        head = None
    if head:
        top = f'<p class="small"><a class="backall" href="../items.html#all-{p["category"]}">← {e(cat)} 물건 모두 보기</a></p>\n' + head + "\n"
    else:
        top = f"""<p class="small"><a class="backall" href="../items.html#all-{p['category']}">← {e(cat)} 물건 모두 보기</a></p>
<h1>{e(p['name'])}, 알리 vs 쿠팡 얼마 차이?</h1>
<p class="lede">알리 {when}, 쿠팡 {cpwhen}. 기능이 비슷한 제품의 알리익스프레스 가격과 쿠팡 가격을 나란히 두고 계산했습니다. 같은 제품이 아니므로 사양·구성은 판매 페이지에서 확인하세요.</p>
<div class="ph" style="max-width:560px;margin-top:24px">{media(p, "../")}</div>
{PR.buy_box(HIST.get(p["slug"])) if AF.ON else STOP_NOTE}
<h2 style="margin-top:32px">삼촌의 계산</h2>
<div class="receipt">
<div><span>쿠팡{f' · {e(p["coupangName"])}' if p.get("coupangName") else ''}</span><span>{won(int(p['coupangPrice']))}</span></div>
<div><span>알리 (배송 약 {p['shipDays']}일)</span><span>{won(int(p['aliPrice']))}</span></div>
<div class="sum"><span>차액</span><span>{'같음' if p['diff'] == 0 else ('알리가' if p['diff'] > 0 else '쿠팡이') + ' ' + won(abs(p['diff'])) + ' 쌈 (' + str(abs(p['ratio'])) + '%)'}</span></div>
{f'<div><span>{low_label(p)}</span><span>{won(int(p["low30"]))}</span></div>' if p.get("low30") else ''}
{'' if not AF.ON else (f'<div><span>하루 더 기다릴 때마다 (쿠팡 하루 배송 가정)</span><span>{won(p["perDay"])} 절약</span></div>' if p['diff'] > 0 else '<div><span>기다릴 이유</span><span>없음 (쿠팡이 더 쌈)</span></div>')}
<div><span>{p['lifeMonths']}개월 쓰면 한 달에</span><span>알리 {won(p['monthAli'])} / 쿠팡 {won(p['monthCp'])}</span></div>
</div>
<p class="verdict">결론: <span>{p['verdict']}</span></p>
"""
    if not btns:  # 2026-12-14 제휴 접음: 구매 링크 없음
        ad_line = '<p class="small">이 페이지는 가격 계산 기록이에요. 구매 링크는 넣지 않습니다. 최신 가격은 판매처에서 확인하세요.</p>'
    else:
        cb = AC.box(p.get("aliCode")) if p.get("aliUrl") else ""
        ad_line = (f'<p class="ad">[광고] 아래 할인코드와 버튼은 제휴용입니다. 코드나 버튼으로 구매 시 {BRAND}이 일정액의 수수료를 받습니다.</p>' + cb
                   if cb else f'<p class="ad">[광고] 아래 버튼은 제휴 링크입니다. 구매 시 {BRAND}이 일정액의 수수료를 받습니다.</p>')
    body = top + PR.product_block(HIST.get(p["slug"])) + f"""<p class="note">{e(p['note'])}</p>
<p class="small">구매 전 확인: {e(p['check'])}</p>
{ad_line}
<div class="btns">{btns}</div>
{tg_box()}
<p><button type="button" class="zzim" id="zzimbtn" aria-pressed="false" data-item="{e(json.dumps({"slug": p["slug"], "name": p["name"], "price": int(p["aliPrice"]), "date": p["priceDate"]}, ensure_ascii=False))}">찜하기</button></p>
<script>{N.PRODUCT_JS}{BACK_JS}</script>"""
    if head:  # 알리 단독
        return page(f"{p['name']} 가격·한 달 비용 | {BRAND}", f"{p['name']} 알리 {won(int(p['aliPrice']))} ({when}). {p['note'][:80]}",
                    body, root="../", path=f"p/{p['slug']}.html", ads=False, noindex=PRODUCT_NOINDEX)
    return page(f"{p['name']} 알리 vs 쿠팡 가격 계산 | {BRAND}",
                f"{p['name']} 알리 {won(int(p['aliPrice']))}, 쿠팡 {won(int(p['coupangPrice']))}. 차액 {won(abs(p['diff']))}, 결론: {p['verdict']}.",
                body, root="../", path=f"p/{p['slug']}.html", ads=False, noindex=PRODUCT_NOINDEX)


BACK_JS = r"""(function(){var a=document.querySelector('a.backall');if(!a)return;
a.addEventListener('click',function(e){try{var r=new URL(document.referrer);
if(r.origin===location.origin&&/\/items(\.html)?$/.test(r.pathname)&&history.length>1){e.preventDefault();history.back();}}catch(x){}});})();"""


# 모바일(720px 이하) 홈에서만 섹션을 접는다. 첫 화면엔 "오늘의 생활 시세"(시세+퀴즈)만 펼침.
# 메뉴의 #picks·#calcs 같은 주소로 들어오면 그 섹션을 펼친다. 상태는 저장하지 않는다.
FOLD_JS = r"""(function(){
var mq=window.matchMedia('(max-width:720px)');if(!mq.matches)return;
function setup(el,head,open){el.classList.add('fold');if(open)el.classList.add('open');
var b=document.createElement('span');b.className='foldbtn';b.setAttribute('aria-hidden','true');head.appendChild(b);
head.setAttribute('role','button');head.setAttribute('tabindex','0');head.setAttribute('aria-expanded',open?'true':'false');
function t(e){if(e&&e.target.closest('a'))return;var o=el.classList.toggle('open');head.setAttribute('aria-expanded',o?'true':'false');}
head.addEventListener('click',t);head.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();t();}});}
document.querySelectorAll('main>section').forEach(function(s){var h=s.querySelector(':scope>.sechead');if(h&&!s.hidden)setup(s,h,s.id==='today'||s.id==='calcs');});
function openTo(id){var el=id&&document.getElementById(id);if(!el)return;
for(var n=el;n;n=n.parentElement){if(n.classList&&n.classList.contains('fold')&&!n.classList.contains('open')){n.classList.add('open');var h=n.querySelector(':scope>.sechead,:scope>h3');if(h)h.setAttribute('aria-expanded','true');}}
el.scrollIntoView();}
openTo(decodeURIComponent(location.hash.slice(1)));
window.addEventListener('hashchange',function(){openTo(decodeURIComponent(location.hash.slice(1)));});
})();"""


# "모든 물건": 분야 버튼은 화면 위에 붙어 따라오고, 누르면 그 분야만 보여 준다.
# 상품을 보러 갔다가 돌아오면(뒤로 가기·분야 링크) 고른 분야와 보던 위치로 돌아온다.
ALL_JS = r"""(function(){
var all=document.getElementById('all');if(!all)return;
var bar=all.querySelector('.chips'),groups=all.querySelectorAll('.catgroup');
function show(cat,scroll){groups.forEach(function(g){g.hidden=!!cat&&g.id!==cat;});
bar.querySelectorAll('a').forEach(function(a){var on=a.dataset.cat===(cat||'');a.setAttribute('aria-current',on?'true':'false');if(on)bar.scrollLeft=a.offsetLeft-bar.clientWidth/2+a.offsetWidth/2;});
if(all.classList.contains('fold'))all.classList.add('open');
history.replaceState(null,'',cat?'#all-'+cat:'#all');
if(scroll)window.scrollTo(0,all.getBoundingClientRect().top+window.scrollY-8);}
bar.addEventListener('click',function(e){var a=e.target.closest('a[data-cat]');if(!a)return;e.preventDefault();show(a.dataset.cat,true);});
all.addEventListener('click',function(e){if(!e.target.closest('a.pick'))return;
try{sessionStorage.setItem('allPos',JSON.stringify({cat:(location.hash.match(/^#all-(.+)$/)||[])[1]||'',y:window.scrollY}));}catch(x){}});
function restore(){var h=decodeURIComponent(location.hash.slice(1)),saved=null;
try{saved=JSON.parse(sessionStorage.getItem('allPos')||'null');sessionStorage.removeItem('allPos');}catch(x){}
var m=h.match(/^all-(.+)$/),cat=m?m[1]:(document.getElementById(h)&&document.getElementById(h).classList.contains('catgroup')?h:null);
if(saved&&(h==='all'||m||!h)){show(saved.cat,false);window.scrollTo(0,saved.y);return;}
if(cat||h==='all')show(cat||'',true);}
restore();window.addEventListener('pageshow',function(e){if(e.persisted)restore();});
})();"""


def retired_page(d: dict, products: list[dict]) -> str:
    """내린 상품 안내: 제휴 링크 없음, 검색 색인 제외, 같은 분야 상품으로 안내."""
    e = html.escape
    same = [p for p in products if p["category"] == d.get("category")][:4] or products[:4]
    body = f"""<section class="wrap" style="padding:40px 0"><h1>{e(d['name'])}</h1>
<p class="lede">{e(d['why'])}. 이 상품은 지금 사이트에서 소개하지 않습니다.</p>
<h2 style="margin-top:32px">대신 볼 만한 물건</h2><div class="grid">{"".join(card(p, "../") for p in same)}</div>
<p style="margin-top:24px"><a href="../index.html">전체 목록 보기</a> · <a href="../prices.html">가격 기록</a></p></section>"""
    return page(f"{d['name']} | {BRAND}", f"{d['name']}: {d['why']}.", body, root="../", path=f"p/{d['slug']}.html", ads=False, noindex=True)


def items_page(products: list[dict]) -> str:
    """모든 물건(분야별). 제휴 상품 목록이라 상품 페이지처럼 색인 제외 + 애드센스 코드 없음 (2026-11-20)."""
    e = html.escape
    ranked = sorted(products, key=lambda p: (not p.get("videoUrl"), -p["diff"]))
    cats = [c for c in CATEGORIES if any(p["category"] == c for p in products)]
    chips = '<a href="#all" data-cat="" aria-current="true">전체</a>' + "".join(
        f'<a href="#all-{c}" data-cat="{c}">{e(CATEGORIES[c])}</a>' for c in cats)
    groups = "".join(f'<div class="catgroup" id="{c}"><h3>{e(CATEGORIES[c])}</h3><div class="picks compact">'
                     + "".join(pick(p) for p in ranked if p["category"] == c) + "</div></div>" for c in cats)
    prices = json.dumps({p["slug"]: int(p["aliPrice"]) for p in products})
    body = f"""<p class="small"><a href="index.html">← 홈</a></p>
<section id="all"><div class="sechead"><h1>모든 물건</h1><span>{len(products)}개 · 분야별</span></div>
{'<p class="small">[광고] 상품을 누르면 쿠팡 파트너스·알리익스프레스 제휴 링크가 있는 페이지로 이동하며, 구매 시 돈 줍는 삼촌이 일정액의 수수료를 받습니다.</p>' if AF.ON else '<p class="small">가격을 계산해 본 기록이에요. 구매 링크는 없습니다.</p>'}
<nav class="chips" aria-label="분야">{chips}</nav>{groups}</section>
<script>window.PRICES={prices};{N.HOME_JS}</script>
<script>{ALL_JS}</script>"""
    return page(f"모든 물건 | {BRAND}", f"돈 줍는 삼촌이 알리·쿠팡 가격을 계산해 본 물건 {len(products)}개를 분야별로 모았어요.", body,
                path="items.html", ads=False, noindex=True)


def index_page(products: list[dict], days: list[dict] | None = None) -> str:
    """홈 = 블로그형 (2026-11-29 BK '사이트가 정보가 너무 과한가?? … 카테고리 별로 글만'). 자세한 규칙은 blog.py.
    시세·퀴즈·소식·상품 모음은 홈에서 빼고 바닥글 '더 보기'로 옮김(주소 그대로). 계산기·무료 자료는 맨 아래 #calcs 에 이름만."""
    tools = [(f"calc/{c['slug']}.html", c["title"]) for c in CALCS]
    tools += [(f"calc/{PS.SLUG}.html", PS.TITLE), (f"calc/{FC.SLUG}.html", FC.TITLE), ("free.html", "무료 시트: 동전이 가계부 · 공과금 기록장 · 연말정산 준비표")]
    body = BL.home_body(A.load(), tools, RC.load()) + "<!--ADFIT-->"
    return page(f"{BRAND} | 살림 돈 계산 노트", "전기요금·난방비·해외 직구 세금·연말정산처럼 살림하며 궁금한 돈 문제를 한 사람이 직접 계산해 정리하는 블로그예요.", body,
                ld={"@context": "https://schema.org", "@type": "WebSite", "name": BRAND, "url": BASE + "/", "inLanguage": "ko"})


def link_list(title: str, items: list[tuple[str, str, str]]) -> str:
    """[(경로, 제목, 설명)] → 관련 링크 목록. 경로는 페이지 기준 상대 경로."""
    if not items:
        return ""
    e = html.escape
    li = "".join(f'<li><a href="{e(u)}"><b>{e(t)}</b><span>{e(d)}</span></a></li>' for u, t, d in items)
    return f'<section class="related"><h2>{e(title)}</h2><ul class="alist">{li}</ul></section>'


def calc_widget(c: dict, values: dict | None = None) -> str:
    """계산기 폼+결과. values 가 있으면 그 값으로 미리 채운다(주소 ?값 이 있으면 그게 우선)."""
    ids = ",".join(f"'{i}'" for i in c["ids"])
    pre = f"const pre={json.dumps(values or {})};for(const k in pre){{const el=$('#'+k);if(el)el.value=pre[k];}}" if values else ""
    return f"""<div class="calc"><form id="f" onsubmit="event.preventDefault()">{c['form']}</form>
<div><div class="receipt" id="out" aria-live="polite"></div><p class="cmp" id="cmp"></p>
<button type="button" id="share">결과 링크 복사</button><p class="small" id="shareMsg"></p></div></div>
<script>{COMMON_JS}{c['js']}
{pre}const ids=[{ids}];readQS(ids);bindShare(ids);$('#f').addEventListener('input',run);run();</script>"""


# 계산기별 근사치 안내 (2026-11-16 애드센스 점검: 퇴직금·월급 계산기에 '세관 부과액' 문구가 붙어 있던 것을 페이지에 맞게)
CALC_NOTE_DEFAULT = "요금·세율은 2025~2026년 공개 기준으로 만든 근사치입니다. 실제 금액과 다를 수 있습니다."
_ELEC = "전기요금은 2025~2026년 한전 주택용 요금표(누진제) 기준으로 만든 근사치입니다. 실제 고지서와 다를 수 있습니다."
CALC_NOTE = {
    "aliexpress": "환율·관세·부가세율은 2025~2026년 공개 기준으로 만든 근사치입니다. 실제 세관 부과액과 다를 수 있습니다.",
    "electric": _ELEC, "heater": _ELEC,
    "heating": "가스요금은 서울도시가스 2026-11-01 주택용 단가표, 절약률은 정책브리핑(2017) '1도 낮추면 난방비 7%' 안내로 만든 어림값입니다. 지역·주택마다 실제 고지서와 다를 수 있습니다.", "humidifier": _ELEC, "standby": _ELEC,
    "salary": "4대 보험료율·소득세는 2025~2026년 공개 기준으로 만든 근사치입니다. 실제 급여명세서와 다를 수 있습니다.",
    "hourly": "2027년 최저시급(고용노동부 2026.8.5 고시)과 월 209시간 환산 방식으로 만든 세전 근사치입니다. 실제 근무일수·수당에 따라 다를 수 있습니다.",
    "severance": "법정 퇴직금 공식으로 계산한 세전 금액입니다. 회사 규정·퇴직연금 형태에 따라 실제 지급액은 다를 수 있습니다.",
    "installment": "이자율·이자소득세(15.4%)는 2025~2026년 공개 기준으로 만든 근사치입니다. 실제 만기 수령액은 은행 안내를 확인하세요.",
}


def calc_page(c: dict, products: list[dict], arts: list[dict] | None = None, qs: list[dict] | None = None) -> str:
    e = html.escape
    rel = "".join(card(p, "../") for p in products if c["category"] and p["category"] == c["category"])[:20000]
    rel = f'<h2>관련 상품 계산</h2><div class="grid">{rel}</div>' if rel and not PRODUCTS_GONE else ""
    qlinks = link_list("계산해 본 질문", [(f"../q/{q['slug']}.html", q["h1"], q["title"]) for q in (qs or []) if c["slug"] in (Q.calc_of(q), Q.cluster(q))])
    alinks = link_list("관련 글", [(f"../guide/{a['slug']}.html", a["title"], a["desc"]) for a in (arts or []) if S.article_cluster(a) == c["slug"]][:5])
    body = f"""<p class="small"><a href="../index.html#calcs">계산기 모음</a></p>
<h1>{e(c['h1'])}</h1><p class="lede">{e(c['lede'])}</p>
{calc_widget(c)}
{c['body']}
<p class="small">{CALC_NOTE.get(c['slug'], CALC_NOTE_DEFAULT)}</p>
{qlinks}{alinks}
{rel}"""
    return page(f"{c['title']} | {BRAND}", c["lede"], body, root="../", path=f"calc/{c['slug']}.html",
                og=S.og_path("calc", c["slug"]), crumbs=[("계산기", "index.html#calcs"), (c["title"], f"calc/{c['slug']}.html")],
                ld={"@context": "https://schema.org", "@type": "WebApplication", "name": c["title"], "url": f"{BASE}/calc/{c['slug']}.html",
                    "applicationCategory": "UtilitiesApplication", "operatingSystem": "Web", "inLanguage": "ko",
                    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}})


# 순 방문자 수(2026-11-15 BK): 정적 사이트라 서버가 없어서 5락실 서버(/api/visit)에 브라우저당 하루 1번 빈 신호를 보낸다.
# 서버는 Origin(don3chon.com)을 보고 돈삼촌 표에 따로 센다. IP는 날짜+비밀값 해시로 하루만, 다음 날 날짜별 숫자만 남김. 숫자는 5락실 /admin 에서 본다.
VISIT_JS = r"""(function(){try{if(location.hostname!=='don3chon.com'||location.pathname.indexOf('/admin')===0||navigator.webdriver)return;
var d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);if(localStorage.getItem('d3_vday')===d)return;
setTimeout(function(){try{if(document.visibilityState==='hidden')return;localStorage.setItem('d3_vday',d);fetch('https://5raksil.com/api/visit',{method:'POST',mode:'no-cors',keepalive:true,credentials:'omit'}).catch(function(){})}catch(e){}},1500)}catch(e){}})();"""

# 돈삼촌 관리자 페이지(/admin.html, 2026-11-15 BK): 링크 없음·noindex·사이트맵 제외. 비밀번호는 5락실 관리자와 같은 ADMIN_KEY(이 탭에만 잠깐 보관).
# 숫자는 5락실 서버 https://5raksil.com/api/vstats 에서 읽는다(읽기 전용, 틀린 비밀번호 IP당 하루 5번).
ADMIN_BODY = """<h1>관리자</h1><p class="small">돈 줍는 삼촌 순 방문자 수. 같은 IP는 하루 1명(봇 제외, 원본 IP 저장 안 함). 7일·30일은 날마다 센 순 방문자를 더한 값이에요(이틀 온 사람은 2명).</p>
<form id="af" class="adm"><label>관리자 비밀번호 <input type="password" id="ak" autocomplete="off"></label> <button type="submit">보기</button> <button type="button" id="aout">이 탭에서 지우기</button></form>
<p id="am" class="small"></p><div id="avs" class="avs"></div><div id="avd" class="avd" aria-hidden="true"></div><ol id="avl" class="avl"></ol>"""
ADMIN_CSS = """.adm{margin:14px 0}.adm input{font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:8px;max-width:100%}.adm button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid var(--green);background:var(--green);color:#fff;cursor:pointer}.adm button[type=button]{background:none;color:var(--green)}
.avs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.avs span{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:8px 12px}.avs b{font-size:20px;color:var(--green)}
.avd{display:flex;align-items:flex-end;gap:2px;height:120px;margin:12px 0;border-bottom:1px solid var(--line)}.avd i{flex:1;background:var(--green);opacity:.75;border-radius:3px 3px 0 0;min-height:2px}.avd i:last-child{opacity:1;background:#c9a227}
.avl{columns:2;font-size:14px;color:var(--muted);padding-left:20px}"""
ADMIN_JS = r"""(function(){var $=function(i){return document.getElementById(i)},ak=$('ak');try{ak.value=sessionStorage.getItem('d3_admk')||''}catch(e){}
var f=function(n){return Number(n).toLocaleString('ko-KR')};
async function load(){if(!ak.value)return;$('am').textContent='불러오는 중…';var r,j={};
 try{r=await fetch('https://5raksil.com/api/vstats',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:'{}',credentials:'omit'});j=await r.json()}catch(e){$('am').textContent='불러오지 못했어요. 잠시 뒤 다시 해 주세요.';return}
 if(!r.ok){$('am').textContent=j.msg||('오류 '+r.status);return}
 try{sessionStorage.setItem('d3_admk',ak.value)}catch(e){}
 $('am').textContent='집계 시작 '+j.since+' · 지금 기준(한국 시간)';
 $('avs').innerHTML='<span>오늘 <b>'+f(j.today)+'</b>명</span><span>어제 <b>'+f(j.yday)+'</b>명</span><span>최근 7일 <b>'+f(j.d7)+'</b>명 <small>(하루 평균 '+f(Math.round(j.d7/7))+')</small></span><span>최근 30일 <b>'+f(j.d30)+'</b>명</span>';
 var m={};j.days.forEach(function(x){m[x.day]=x.n});var ds=[];for(var i=29;i>=0;i--){var d=new Date(Date.now()+9*3600e3-i*864e5).toISOString().slice(0,10);ds.push([d,m[d]||0])}
 var mx=Math.max.apply(null,[1].concat(ds.map(function(x){return x[1]})));
 $('avd').innerHTML=ds.map(function(x){return '<i style="height:'+Math.round(x[1]/mx*100)+'%" title="'+x[0].slice(5)+' '+x[1]+'명"></i>'}).join('');
 $('avl').innerHTML=ds.slice().reverse().map(function(x){return '<li>'+x[0].slice(5).replace('-','/')+' '+f(x[1])+'명</li>'}).join('')}
$('af').onsubmit=function(e){e.preventDefault();load()};
$('aout').onclick=function(){ak.value='';try{sessionStorage.removeItem('d3_admk')}catch(e){}$('avs').innerHTML=$('avd').innerHTML=$('avl').innerHTML='';$('am').textContent='이 탭에서 비밀번호를 지웠어요.'};
load()})();"""

PRIVACY = """<h1>개인정보처리방침</h1>
<p class="small">시행일: 2026년 12월 14일 (쇼핑몰 제휴 링크와 텔레그램 가격 알림 중단 반영)</p>
<h2>1. 수집하는 개인정보</h2>
<p class="note">돈 줍는 삼촌(don3chon.com, 이하 '사이트')은 회원가입·댓글·결제 기능이 없으며 이름·전화번호 같은 개인정보를 직접 수집하지 않습니다. 계산기에 넣은 값과 '찜하기' 목록은 이용자의 브라우저(localStorage)에만 저장되고 서버로 전송되지 않습니다.</p>
<h2>2. 쿠키와 광고</h2>
<p class="note">이 사이트는 Google AdSense와 카카오 애드핏 광고를 게재할 수 있습니다. Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 보여 줄 수 있습니다. Google은 광고 쿠키를 사용해 이용자에게 맞춤 광고를 제공합니다.</p>
<p class="note">이 사이트는 카카오 애드핏 광고도 게재할 수 있으며, 카카오도 광고 제공을 위해 쿠키 등 행태정보를 사용할 수 있습니다. 카카오의 맞춤형 광고는 <a href="https://info.ad.daum.net/optout.html" rel="noopener" target="_blank">카카오 광고 설정</a>에서 끌 수 있습니다.</p>
<p class="note">맞춤 광고는 <a href="https://adssettings.google.com" rel="noopener" target="_blank">Google 광고 설정</a>에서 끌 수 있고, 제3자 사업자의 맞춤 광고 쿠키는 <a href="https://www.aboutads.info/choices/" rel="noopener" target="_blank">aboutads.info</a>에서 끌 수 있습니다. Google이 데이터를 사용하는 방식은 <a href="https://policies.google.com/technologies/partner-sites?hl=ko" rel="noopener" target="_blank">Google 파트너 사이트 정책</a>에서 볼 수 있습니다. 브라우저 설정에서 쿠키를 차단할 수도 있습니다.</p>
<h2>3. 제휴 링크</h2>
<p class="note">사이트에는 쇼핑몰 제휴 링크가 없습니다(2026년 12월 14일부터). 판매처 링크를 눌러도 운영자가 받는 수수료는 없습니다.</p>
<h2>4. 방문 통계</h2>
<p class="note">사이트는 Cloudflare Web Analytics로 방문 수를 집계합니다. 이 도구는 쿠키를 쓰지 않고 개인을 식별하지 않는 형태로 페이지 조회 수만 셉니다.</p>
<p class="note">하루 방문자 수를 알기 위해 브라우저마다 하루 한 번 운영자의 집계 서버(5raksil.com)에 빈 신호를 보냅니다. 서버는 접속 IP 주소를 날짜·비밀값과 함께 되돌릴 수 없는 해시값으로 바꿔 그날 하루만 보관하고, 다음 날에는 날짜별 방문자 숫자만 남기고 해시값을 삭제합니다. 원래 IP 주소는 저장하지 않습니다. 브라우저에는 오늘 이미 집계됐는지 표시하는 날짜만 저장됩니다.</p>
<h2>5. 텔레그램 가격 알림</h2>
<p class="note">가격 알림은 2026년 12월 14일부터 보내지 않습니다. 그전에는 누구나 볼 수 있는 텔레그램 공개 채널(t.me/don3chon_deal)로 보냈습니다. 구독(채널 참여)과 해지(채널 나가기)는 텔레그램 앱에서 이용자가 직접 하며, 운영자는 구독자의 이름·전화번호·텔레그램 계정 정보를 따로 받거나 저장하지 않습니다. 채널 이용에는 <a href="https://telegram.org/privacy" rel="noopener" target="_blank">텔레그램 개인정보처리방침</a>이 적용됩니다.</p>
<h2>6. 문의</h2>
<p class="note">개인정보 관련 문의는 <a href="contact.html">문의 페이지</a>의 연락처로 보내 주세요. 이 방침이 바뀌면 이 페이지에 시행일과 함께 알립니다.</p>"""

ABOUT = """<h1>돈 줍는 삼촌 소개</h1>
<p class="lede">사기 전에 한 번 계산해 보는 살림 사이트입니다.</p>
<h2>어떤 사이트인가요</h2>
<p class="note">'돈 줍는 삼촌'은 가전 전기요금, 해외 직구 세금, 난방비처럼 물건을 사기 전에 궁금한 것을 숫자로 풀어 보는 개인 사이트입니다. 같은 돈을 써도 덜 새게 쓰는 방법을 조카에게 알려 주듯 쉽게 적는 것이 목표예요.</p>
<h2>여기서 할 수 있는 것</h2>
<ul class="note">
<li><a href="index.html#calcs">무료 계산기</a>: 전기요금, 난방비(보일러 온도·외출 모드), 알리 직구 실제가, 난방기기 비교, 대기전력, 가습기 종류별 요금</li>
<li><a href="guide.html">삼촌의 글</a>: 생활비·가전·직구에 관한 계산 글</li>
<li><a href="quiz.html">오늘의 얼마게</a>: 하루 한 문제, 생활 물가 숫자 맞히기</li>
<li><a href="report.html">물가 리포트</a>: 기름값·환율·장바구니 시세를 공공 자료로 정리</li>
<li><a href="prices.html">알리 가격 기록</a>: 소개한 물건의 가격을 2026년 12월 13일까지 매일 기록한 그래프</li>
<li><a href="news.html">삼촌 소식</a>: 날짜별 살림 소식</li>
<li><a href="items.html">삼촌의 선택</a>: 가격을 계산해 보고 고른 물건</li>
</ul>
<h2>글을 쓰는 원칙</h2>
<ul class="note">
<li>숫자는 출처(한전 요금표, 관세청 기준, 판매 페이지 가격)와 기준 날짜를 함께 적습니다.</li>
<li>직접 써 보지 않은 물건을 써 본 것처럼 쓰지 않습니다.</li>
<li>가격은 바뀌므로 구매 전 판매 페이지에서 최종 가격을 확인하도록 안내합니다.</li>
<li>틀린 숫자를 알려 주시면 확인 후 고치고, 고친 날짜를 글에 적어 둡니다.</li>
<li>의약품·건강 효능처럼 전문 판단이 필요한 내용은 다루지 않습니다.</li>
</ul>
<h2>광고와 제휴</h2>
<p class="note">사이트 운영비는 광고로 충당합니다. 쇼핑몰 제휴 링크는 넣지 않으며, 물건 이름이 나와도 판매처와 대가 관계가 없습니다.</p>
<h2>운영자</h2>
<p class="note">돈 줍는 삼촌은 한 사람이 혼자 운영하는 사이트입니다. 고지서와 영수증을 들여다보며 "이거 사면 한 달에 얼마 더 나가지?"를 따져 보는 습관을 글과 계산기로 옮기고 있어요. 유튜브·인스타그램에서도 같은 이름으로 활동합니다.</p>
<h2>계산과 수정 원칙</h2>
<p class="note">전기요금은 한국전력 주택용 저압 요금표, 직구 세금은 관세청 기준, 장바구니 가격은 표시한 날짜의 흔한 가격대를 씁니다. 계산 방법은 각 계산기 아래에 적어 두었어요. 숫자가 틀렸거나 기준이 바뀐 것을 알려 주시면 확인 후 고치고, 고친 날짜를 글에 남깁니다. 문의는 <a href="contact.html">문의 페이지</a>로 보내 주세요.</p>"""


TERMS = """<h1>이용약관</h1>
<p class="lede">시행일: 2026-12-14 (쇼핑몰 제휴 링크 중단 반영)</p>
<h2>1. 목적</h2><p class="note">이 약관은 돈 줍는 삼촌(https://don3chon.com, 이하 '사이트')이 제공하는 계산기, 글, 물가 리포트, 퀴즈, 가격 기록 서비스의 이용 조건을 정합니다.</p>
<h2>2. 서비스</h2><p class="note">모든 서비스는 무료이며 회원 가입 없이 이용합니다. 계산기와 글의 숫자는 공개된 요금표·공공 자료·판매 페이지 가격을 기준 날짜와 함께 정리한 참고 정보입니다. 서비스 내용은 예고 없이 바뀌거나 중단될 수 있습니다.</p>
<h2>3. 정보의 한계</h2><p class="note">요금 체계, 세율, 상품 가격은 수시로 바뀝니다. 계산 결과는 입력값과 기준 날짜에 따른 추정치이므로, 실제 청구액·세금·결제 금액은 해당 기관이나 판매처에서 최종 확인해 주세요. 사이트는 이 정보를 근거로 한 결정의 결과에 대해 고의나 중대한 과실이 없는 한 책임지지 않습니다.</p>
<h2>4. 광고</h2><p class="note">사이트에는 제3자 광고가 있으며, 쇼핑몰 제휴 링크는 넣지 않습니다. 사이트는 물건을 직접 팔지 않으므로 주문·배송·환불은 해당 쇼핑몰의 약관과 고객센터를 따릅니다.</p>
<h2>5. 금지 행위</h2><ul class="note"><li>자동 프로그램으로 페이지를 대량 수집하거나 서버에 부담을 주는 행위</li><li>광고를 반복해서 누르는 등 부정한 클릭</li><li>사이트의 글·표·이미지를 출처 없이 복제·배포하는 행위</li></ul>
<h2>6. 저작권</h2><p class="note">사이트의 글, 계산 방식, 표, 이미지는 운영자에게 저작권이 있습니다. 출처(링크)를 밝힌 짧은 인용과 공유는 자유롭게 하셔도 됩니다.</p>
<h2>7. 문의</h2><p class="note">약관에 관한 문의는 <a href="contact.html">문의 페이지</a>로 보내 주세요. 약관이 바뀌면 이 페이지에 시행일과 함께 알립니다.</p>"""


def contact_body() -> str:
    email = (CFG.get("contactEmail") or "").strip()
    line = (f'<a href="mailto:{html.escape(email)}">{html.escape(email)}</a>' if email else "이메일 주소 준비 중")
    return f"""<h1>문의</h1>
<p class="lede">글 내용의 오류, 계산기 문제, 제휴·광고 문의를 받습니다.</p>
<h2>이메일</h2>
<p class="note">{line}</p>
<p class="note">보통 2~3일 안에 답장드립니다. 잘못된 숫자나 바뀐 가격을 알려 주시면 확인 후 글을 고치고 고친 날짜를 적어 둡니다.</p>
<h2>참고</h2>
<p class="note">이 사이트는 물건을 직접 팔지 않습니다. 주문·배송·환불은 구매하신 쇼핑몰(쿠팡, 알리익스프레스, 네이버) 고객센터로 문의해 주세요.</p>"""


def hidden_slugs(data_dir: str = "data") -> set[str]:
    """브랜드·가품 위험으로 뺀 상품(status hidden). 페이지가 없으니 이 상품을 가리키는 소식도 숨긴다."""
    out = set()
    for f in pathlib.Path(data_dir, "products").glob("*.json"):
        d = json.loads(f.read_text(encoding="utf-8"))
        if d.get("status") == "hidden":
            out.add(d.get("slug") or f.stem)
    return out


def visible_news(news: list[dict], hidden: set[str] | None = None) -> list[dict]:
    """숨긴 상품으로 연결되는 소식은 뺀다 (2026-11-26 주간 링크 점검이 찾은 깨진 링크: 미지아 차량 청소기)."""
    hidden = hidden_slugs() if hidden is None else hidden
    return [n for n in news if not any(n.get("link") == f"p/{h}.html" for h in hidden)]


def thin_news(n: dict) -> bool:
    """자동 '가격 내림' 알림(drop-…)은 상품 한 줄짜리라 애드센스 심사에서 얇은 제휴 페이지로 보인다 → 색인·사이트맵·광고 제외."""
    return str(n.get("id", "")).startswith("drop-") or len(n.get("body", "")) < 300  # 본문 300자 미만 소식도 얇다(2026-11-16)


HIST: dict = {}


def build(out="site", src="config/site_products.csv", allow_examples: bool = False) -> int:
    products = load(src, allow_examples)
    HIST.clear(); HIST.update(price_history())
    o = pathlib.Path(out)
    (o / "p").mkdir(parents=True, exist_ok=True)
    (o / "calc").mkdir(exist_ok=True)
    arts = A.load()
    qs = Q.load()
    calc_by = {c["slug"]: c for c in CALCS}
    for c in CALCS:
        (o / "calc" / f"{c['slug']}.html").write_text(calc_page(c, products, arts, qs), encoding="utf-8")
    # 사진 정리기(제휴 링크 없음 → 광고 띠 없음, 색인·사이트맵 포함)
    (o / "calc" / f"{PS.SLUG}.html").write_text(page(f"{PS.TITLE} | {BRAND}", PS.DESC, PS.body(CALCS), root="../", path=f"calc/{PS.SLUG}.html",
        og=S.og_path("calc", PS.SLUG), crumbs=[("계산기", "index.html#calcs"), (PS.TITLE, f"calc/{PS.SLUG}.html")],
        ld={"@context": "https://schema.org", "@type": "WebApplication", "name": PS.TITLE, "url": f"{BASE}/calc/{PS.SLUG}.html",
            "applicationCategory": "MultimediaApplication", "operatingSystem": "Web", "inLanguage": "ko", "description": PS.DESC,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}), encoding="utf-8")
    (o / "calc" / f"{FC.SLUG}.html").write_text(page(f"{FC.TITLE} | {BRAND}", FC.DESC, FC.body(CALCS), root="../", path=f"calc/{FC.SLUG}.html",
        og=S.og_path("calc", FC.SLUG), crumbs=[("계산기", "index.html#calcs"), (FC.TITLE, f"calc/{FC.SLUG}.html")],
        ld={"@context": "https://schema.org", "@type": "WebApplication", "name": FC.TITLE, "url": f"{BASE}/calc/{FC.SLUG}.html",
            "applicationCategory": "FinanceApplication", "operatingSystem": "Web", "inLanguage": "ko", "description": FC.DESC,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}), encoding="utf-8")
    # 무료 시트 (2026-11-29 BK '기브앤테이크'): 조건 없는 내려받기, 제휴 링크 없음
    (o / "free").mkdir(exist_ok=True)
    (o / "free.html").write_text(page(f"{FS.HUB_TITLE} | {BRAND}", FS.HUB_DESC, FS.hub_body(YOUTUBE_URL), path="free.html",
        crumbs=[(FS.HUB_TITLE, "free.html")]), encoding="utf-8")
    # /free/ (끝 빗금) 로 들어와도 목록이 보이게 (11/29 BK '무료자료 페이지가 안보여': /free/ 가 홈으로 떨어졌음). 대표 주소는 /free
    (o / "free" / "index.html").write_text(page(f"{FS.HUB_TITLE} | {BRAND}", FS.HUB_DESC, FS.hub_body(YOUTUBE_URL, here=""), root="../",
        path="free.html", crumbs=[(FS.HUB_TITLE, "free.html")]), encoding="utf-8")
    for fs in FS.SHEETS:
        (o / "free" / f"{fs['slug']}.html").write_text(page(f"{fs['title']} | {BRAND}", fs["desc"], FS.sheet_body(fs, YOUTUBE_URL), root="../",
            path=f"free/{fs['slug']}.html", crumbs=[(FS.HUB_TITLE, "free.html"), (fs["name"], f"free/{fs['slug']}.html")],
            ld={"@context": "https://schema.org", "@type": "DigitalDocument", "name": fs["name"], "description": fs["desc"],
                "url": f"{BASE}/free/{fs['slug']}.html", "inLanguage": "ko", "encodingFormat": "application/pdf" if fs.get("kind") == "pdf" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "isAccessibleForFree": True}), encoding="utf-8")
    (o / "q").mkdir(exist_ok=True)
    for q in qs:
        c = calc_by[Q.calc_of(q)]
        cl = Q.cluster(q)
        rel = link_list("같이 보면 좋은 글", [(f"../guide/{a['slug']}.html", a["title"], a["desc"]) for a in arts if S.article_cluster(a) == cl][:3]
                        + [(f"../q/{x['slug']}.html", x["h1"], x["title"]) for x in qs if x is not q and Q.cluster(x) == cl][:3])
        (o / "q" / f"{q['slug']}.html").write_text(page(f"{q['title']} | {BRAND}", Q.computed(q)["desc"],
            Q.body(q, c, calc_widget(c, Q.preset(q)), rel), root="../", path=f"q/{q['slug']}.html", ld=Q.faq_ld(q),
            og=S.og_path("q", q["slug"]), crumbs=[("계산기", "index.html#calcs"), (c["title"], f"calc/{c['slug']}.html"), (q["h1"], f"q/{q['slug']}.html")]),
            encoding="utf-8")
    (o / "privacy.html").write_text(page(f"개인정보처리방침 | {BRAND}", "돈 줍는 삼촌이 수집하는 정보(방문 통계·광고 쿠키), 맞춤 광고 끄는 법과 문의처를 안내합니다.", PRIVACY, path="privacy.html"), encoding="utf-8")
    (o / "prices.html").write_text(page(f"알리 가격 기록 | {BRAND}", ("삼촌이 소개한 물건의 알리익스프레스 가격을 매일 기록해 최저가·최고가 그래프로 보여 주고, 지금 사도 되는지 판정합니다." if AF.ON else "삼촌이 소개한 물건의 알리익스프레스 가격을 2026년 12월 13일까지 매일 기록한 그래프예요."),
        PR.page_body(products, HIST) + tg_box(), path="prices.html"), encoding="utf-8")
    (o / "admin.html").write_text(page(f"관리자 | {BRAND}", "관리자 전용", f"<style>{ADMIN_CSS}</style>{ADMIN_BODY}<script>{ADMIN_JS}</script>", path="admin.html", ads=False, noindex=True), encoding="utf-8")
    (o / "about.html").write_text(page(f"소개 | {BRAND}", "돈 줍는 삼촌은 사기 전에 한 번 계산해 보는 살림 사이트입니다. 운영 원칙과 광고 안내.", ABOUT, path="about.html"), encoding="utf-8")
    (o / "terms.html").write_text(page(f"이용약관 | {BRAND}", "돈 줍는 삼촌 이용약관: 서비스 범위, 정보의 한계, 광고, 금지 행위, 저작권.", TERMS, path="terms.html"), encoding="utf-8")
    (o / "contact.html").write_text(page(f"문의 | {BRAND}", "돈 줍는 삼촌에 글 오류, 계산기 숫자 문제, 제안·제휴 문의를 보내는 방법을 안내합니다.", contact_body(), path="contact.html"), encoding="utf-8")
    client = adsense_client()
    if client:  # ads.txt: 게시자 ID 가 있을 때만
        (o / "ads.txt").write_text(f"google.com, {client.removeprefix('ca-')}, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
    days = DY.load_all()
    (o / "index.html").write_text(index_page(products, days), encoding="utf-8")
    if not PRODUCTS_GONE:
        (o / "items.html").write_text(items_page(products), encoding="utf-8")
    (o / "quiz.html").write_text(page(f"오늘의 얼마게 | {BRAND}", "하루 한 문제, 생활 속 숫자 맞히기. 레시피 원가·전기요금·기름값·환율로 물가 감각을 키우고 출석 도장을 모아요.",
        DY.quiz_body(days[0] if days else None) + DY.data_script(days[0] if days else None, days, BASE), path="quiz.html", ads=False, noindex=True), encoding="utf-8")  # 2026-11-24: 퀴즈는 글이 짧아 색인 제외
    for p in products if not PRODUCTS_GONE else []:
        (o / "p" / f"{p['slug']}.html").write_text(product_page(p), encoding="utf-8")
    live = {p["slug"] for p in products}
    for d in retired() if not PRODUCTS_GONE else []:
        if d["slug"] not in live:
            (o / "p" / f"{d['slug']}.html").write_text(retired_page(d, products), encoding="utf-8")
    news = visible_news(N.load_json("data/news.json"))
    gone_news = [n["id"] for n in news if PRODUCTS_GONE and thin_news(n)]
    news = [n for n in news if n["id"] not in set(gone_news)]
    if news:
        (o / "news.html").write_text(page(f"삼촌 소식 | {BRAND}", "알리 가격 내림, 새 계산기·글, 공식 세일 일정처럼 계산해서 아끼는 살림 소식을 날짜별·분류별로 모았습니다.",
            N.archive_body(news), path="news.html", noindex=all(thin_news(n) for n in news)), encoding="utf-8")  # 2026-12-16: 목록이 색인 제외 소식뿐이면 목록도 색인 제외
    (o / "news").mkdir(exist_ok=True)
    for n in news:
        (o / "news" / f"{n['id']}.html").write_text(page(f"{n['title']} | {BRAND}", n["body"][:150], N.news_page_body(n), root="../",
            path=f"news/{n['id']}.html", ld={"@context": "https://schema.org", "@type": "Article", "headline": n["title"],
            "datePublished": n["date"], "inLanguage": "ko", "author": {"@type": "Organization", "name": BRAND}},
            crumbs=[("삼촌 소식", "news.html"), (n["title"], f"news/{n['id']}.html")],
            ads=not thin_news(n), noindex=thin_news(n)), encoding="utf-8")
    by_slug = {p["slug"]: p for p in products}
    (o / "guide").mkdir(exist_ok=True)
    (o / "guide.html").write_text(page(f"삼촌의 글 | {BRAND}", "가전 전기요금, 알리 직구 관세, 난방비처럼 사기 전·쓰기 전에 궁금한 것을 실제 숫자 계산으로 답하는 생활 글 모음입니다.",
        BL.guide_list(arts), path="guide.html"), encoding="utf-8")
    naver = A.load_naver()
    for a in arts:
        cards = "".join(card(by_slug[s], "../") for s in a.get("products", [])[:2] if s in by_slug) if AF.ON else ""
        nv = A.naver_box(A.naver_for(a, naver)) if AF.ON else ""
        cl = S.article_cluster(a)
        more = ""
        if cl:
            c = calc_by[cl]
            more += (f'<section class="related trycalc"><h2>우리 집 숫자로 계산해 보기</h2><p><a href="../calc/{cl}.html"><b>{html.escape(c["title"])}</b></a>'
                     f' · 고지서 사용량만 넣으면 바로 나와요.</p></section>')
        more += FS.sheet_box(FS.ARTICLE_SHEETS.get(a["slug"], ""))
        same = [x for x in arts if x is not a and S.article_cluster(x) == cl] if cl else []
        others = same + [x for x in arts if x is not a and x not in same]
        more += link_list("같이 보면 좋은 글", [(f"{x['slug']}.html", x["title"], x["desc"]) for x in others[:3]]
                          + [(f"../q/{q['slug']}.html", q["h1"], q["title"]) for q in qs if cl and Q.cluster(q) == cl][:2])
        (o / "guide" / f"{a['slug']}.html").write_text(page(f"{a['title']} | {BRAND}", a["desc"], A.page_body(a, cards, nv) + tg_box() + more + yt_box(), root="../",
            path=f"guide/{a['slug']}.html", ld=A.ld(a, BASE), og=S.og_path("guide", a["slug"]),
            crumbs=[("삼촌의 글", "guide.html"), (a["title"], f"guide/{a['slug']}.html")], affiliate=AF.ON and A.has_affiliate(a)), encoding="utf-8")
    reps = R.load_all()
    (o / "report").mkdir(exist_ok=True)
    (o / "report.html").write_text(page(f"주간 생활물가 리포트 | {BRAND}", "휘발유·경유 가격, 장바구니 농산물 물가, 달러 환율을 공공 데이터로 매주 월요일 정리하고 지난주와 비교합니다.",
        R.list_body(reps), path="report.html", ads=False, noindex=True), encoding="utf-8")
    # 2026-11-24 애드센스 거절 후: 주간 리포트는 공공 데이터 숫자 표 위주(본문 700~900자)라 색인·광고·사이트맵에서 뺀다. 메뉴 링크는 그대로.
    for r in reps:
        (o / "report" / f"{r['date']}.html").write_text(page(f"{R.title(r)} | {BRAND}", " ".join(r["lines"])[:150], R.body(r), root="../",
            path=f"report/{r['date']}.html", ads=False, noindex=True, ld={"@context": "https://schema.org", "@type": "Article", "headline": R.title(r),
            "datePublished": r["date"], "inLanguage": "ko", "author": {"@type": "Organization", "name": BRAND}},
            crumbs=[("물가 리포트", "report.html"), (R.title(r), f"report/{r['date']}.html")]), encoding="utf-8")
    faq = N.load_json("data/faq.json")
    (o / "faq.html").write_text(page(f"자주 묻는 질문 | {BRAND}", "가격 기준, 알리 직구 관세·부가세, 가전 전기요금 누진제 계산에 대해 자주 묻는 질문과 답을 모았습니다.",
        N.faq_body(faq), path="faq.html", ld=N.faq_ld(faq)), encoding="utf-8")
    pantry = RC.load_pantry()
    recs = RC.load(pantry=pantry)
    for r in recs:
        if err := RC.validate(r, pantry):
            raise ValueError(f"레시피 {r['slug']}: {err}")
    (o / "recipe").mkdir(exist_ok=True)
    (o / "recipe.html").write_text(page(f"1인분 원가 레시피 | {BRAND}", "김치찌개·제육볶음 같은 한 그릇과 연말 홈파티 메뉴를 재료비로 계산하고 배달보다 얼마나 아끼는지 정리했어요.",
        RC.list_body(recs, pantry), path="recipe.html"), encoding="utf-8")
    # 이번 주 장보기 리스트: 최신 리포트 시세 + 레시피. 리포트가 커밋되면 자동으로 바뀐다. 제휴 링크 없음 (2026-11-17)
    shop_r = SH.latest(reps)
    shop_t = f"이번 주 장보기 리스트 ({SH.week_label(shop_r['date'])})" if shop_r else "이번 주 장보기 리스트"
    (o / "shopping.html").write_text(page(f"{shop_t} | {BRAND}", SH.DESC, SH.body(reps, recs), path="shopping.html", noindex=not shop_r,
        crumbs=[("물가 리포트", "report.html"), ("이번 주 장보기 리스트", "shopping.html")]), encoding="utf-8")
    for r in recs:
        og = S.og_path("recipe", r["slug"])
        others = [x for x in recs if x is not r]
        (o / "recipe" / f"{r['slug']}.html").write_text(page(f"{RC.title(r)} | {BRAND}", RC.desc(r), RC.page_body(r, others), root="../",
            path=f"recipe/{r['slug']}.html", ld=RC.ld(r, BASE, og), og=og,
            crumbs=[("1인분 원가 레시피", "recipe.html"), (f"{r['name']} {RC.yield_label(r)}", f"recipe/{r['slug']}.html")]), encoding="utf-8")
    (o / "feed.xml").write_text(S.feed(BASE, BRAND, [n for n in news if not thin_news(n)], arts, recs), encoding="utf-8")  # 색인 제외(얇은) 소식은 RSS에도 안 넣는다(2026-11-17)
    (o / "manifest.webmanifest").write_text(json.dumps(N.MANIFEST, ensure_ascii=False), encoding="utf-8")
    # 아이콘은 static/ 에 미리 만들어 둔다 (Cloudflare 빌드 환경에는 Pillow 가 없다)
    for f in pathlib.Path("static").rglob("*"):  # 하위 폴더(video/ 등)도 그대로 복사
        if f.is_file():
            t = o / f.relative_to("static")
            t.parent.mkdir(parents=True, exist_ok=True)
            t.write_bytes(f.read_bytes())
    today = dt.date.today().isoformat()
    SITE_PAGES = "2026-11-15"  # 소개·문의·개인정보·계산기 틀을 마지막으로 고친 날 (고치면 같이 바꾼다)
    adate = {a["slug"]: a.get("updated", a["date"]) for a in arts}
    newest_a = max(adate.values(), default=SITE_PAGES)
    newest_n = max((n["date"] for n in news), default=SITE_PAGES)
    entries = ([("", today), ("guide.html", newest_a), ("prices.html", today), ("faq.html", SITE_PAGES)]
               + [(f"guide/{s_}.html", d) for s_, d in adate.items()]
               + ([("news.html", newest_n)] if any(not thin_news(n) for n in news) else [])
               + [(f"news/{n['id']}.html", n["date"]) for n in news if not thin_news(n)]
               + ([("shopping.html", shop_r["date"])] if shop_r else [])
               + [(f"calc/{c['slug']}.html", max(SITE_PAGES, newest_a)) for c in CALCS] + [(f"calc/{PS.SLUG}.html", "2026-11-16"), (f"calc/{FC.SLUG}.html", "2026-11-16")]
               + [("free.html", "2026-11-29")] + [(f"free/{fs['slug']}.html", "2026-11-29") for fs in FS.SHEETS]
               + [(f"q/{q['slug']}.html", q.get("updated", SITE_PAGES)) for q in qs]
               + ([("recipe.html", max(max(r["date"], r["priceDate"]) for r in recs))] if recs else [])
               + [(f"recipe/{r['slug']}.html", max(r.get("updated", r["date"]), r["priceDate"])) for r in recs]
               + ([] if PRODUCT_NOINDEX else [(f"p/{p['slug']}.html", today) for p in products])
               + [("about.html", SITE_PAGES), ("contact.html", SITE_PAGES), ("terms.html", SITE_PAGES), ("privacy.html", SITE_PAGES)])
    (o / "sitemap.xml").write_text(S.sitemap(BASE, entries), encoding="utf-8")
    S.clean_urls(o, BASE)
    if PRODUCTS_GONE:
        write_gone(o, gone_news, hubs=not news)
    (o / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    return len(products)


GONE_PAGE = ("<!doctype html><html lang=\"ko\"><head><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\">"
             "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>없어진 페이지 | 돈 줍는 삼촌</title></head>"
             "<body style=\"font-family:sans-serif;max-width:560px;margin:60px auto;padding:0 16px;line-height:1.7\">"
             "<h1>{h}</h1><p>{p}</p><p><a href=\"/guide\">삼촌의 글</a> · <a href=\"/#calcs\">계산기</a> · <a href=\"/free\">무료 자료</a> · <a href=\"/\">처음으로</a></p></body></html>")


def write_gone(o: pathlib.Path, gone_news: list[str], hubs: bool) -> None:
    """410 응답(_worker.js, /p/*·/news* 에만 _routes.json 으로 실행) + 404.html + 남은 페이지의 죽은 링크 풀기."""
    import re
    paths = ["/p/*", "/items", "/items.html"] + (["/news", "/news.html"] if hubs else []) + (["/news/*"] if gone_news else [])
    (o / "_routes.json").write_text(json.dumps({"version": 1, "include": paths, "exclude": []}), encoding="utf-8")
    gone = GONE_PAGE.format(h="이 페이지는 없어졌어요", p="상품 소개와 가격 알림은 2026년 12월에 정리했어요. 아래에서 계산 글과 계산기를 보세요.")
    (o / "_worker.js").write_text(
        "// 2026-12-16 BK: 정리한 상품·가격알림 페이지는 410(영구 삭제). 만드는 곳: src/pipeline/site.py write_gone\n"
        f"const NEWS = new Set({json.dumps(gone_news)});\nconst HUBS = {json.dumps(hubs)};\nconst BODY = {json.dumps(gone, ensure_ascii=False)};\n"
        "export default { async fetch(req, env) {\n"
        "  const p = new URL(req.url).pathname.replace(/\\.html$/, '').replace(/\\/$/, '');\n"
        "  const g = p.startsWith('/p/') || p === '/items' || (HUBS && p === '/news') || (p.startsWith('/news/') && NEWS.has(p.slice(6)));\n"
        "  if (g) return new Response(BODY, { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });\n"
        "  return env.ASSETS.fetch(req);\n} };\n", encoding="utf-8")
    (o / "404.html").write_text(GONE_PAGE.format(h="페이지를 찾을 수 없어요", p="주소가 바뀌었거나 없는 페이지예요."), encoding="utf-8")
    dead = re.compile(r'<a\b[^>]*href="(?:\.\./|/|https://don3chon\.com/)?(?:p/[^"]*|items(?:\.html)?' + (r'|news(?:\.html)?' if hubs else '')
                      + (r'|news/(?:' + "|".join(map(re.escape, gone_news)) + r')(?:\.html)?' if gone_news else '') + r')"[^>]*>(.*?)</a>', re.S)
    hub = r'(?:\.\./|/)?(?:items' + (r'|news' if hubs else '') + r')(?:\.html)?'
    hub_li = re.compile(r'<li><a href="' + hub + r'">[^<]*</a>[^<]*</li>\n?')  # 소개 페이지 목록 줄
    hub_foot = re.compile(r' · <a href="(?:\.\./|/)?[^"]*?' + hub + r'">[^<]*</a>')  # 바닥글 '더 보기'
    for f in o.rglob("*.html"):
        t = f.read_text(encoding="utf-8")
        t2 = dead.sub(lambda m: m.group(1), hub_foot.sub("", hub_li.sub("", t)))
        if t2 != t:
            f.write_text(t2, encoding="utf-8")


if __name__ == "__main__":
    print(f"{build(*sys.argv[1:])}개 상품 페이지 생성")

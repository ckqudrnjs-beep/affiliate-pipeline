"""제휴 링크 켜기/끄기 스위치 (config/site.json 의 "affiliate").

2026-12-14: 제휴(쿠팡·알리·네이버·링크프라이스) 수익을 접기로 해서 false.
false 면 사이트 어디에도 제휴 링크·할인코드·[광고] 대가성 문구를 내보내지 않는다. 페이지 주소는 그대로 둔다.
"""
from __future__ import annotations

import json
import pathlib
import re

_cfg = pathlib.Path(__file__).resolve().parents[2] / "config" / "site.json"
ON: bool = bool((json.loads(_cfg.read_text(encoding="utf-8")) if _cfg.exists() else {}).get("affiliate", True))

AFFILIATE_HOSTS = ("coupang.com", "coupa.ng", "aliexpress", "naver.me", "smartstore.naver.com",
                   "brandconnect.naver.com", "linkprice.com", "lpweb")
_SPONSORED = re.compile(r'<a\b[^>]*\brel="[^"]*\bsponsored\b[^"]*"[^>]*>(.*?)</a>', re.S)


def strip(html_text: str) -> str:
    """안전망: rel=sponsored 링크는 글자만 남기고 링크를 없앤다."""
    return _SPONSORED.sub(r"\1", html_text)

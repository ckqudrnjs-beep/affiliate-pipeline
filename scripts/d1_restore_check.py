"""백업을 실제로 되살려 보고 지금 서버와 견준다(2026-12-29). d1-restore-check 워크플로에서만 쓴다.

실제 데이터베이스는 읽기만 한다. 로그가 공개라 사람 수·별명·해시·점수는 찍지 않고 맞았는지만 찍는다.
쓰는 법: python3 scripts/d1_restore_check.py 백업.sql 지금.json
  지금.json = wrangler d1 execute --json 의 결과(QUERY 를 그대로 돌린 것)
"""
import json
import sqlite3
import sys

QUERY = ("SELECT h, rev, data, 'p' AS t FROM profiles UNION ALL SELECT h, rev, data, 't' AS t FROM ptrash")


def rows_of(text):
    """wrangler 출력(JSON 앞뒤에 다른 글이 섞일 수 있음)에서 줄 목록."""
    return json.loads(text[text.index("["):text.rindex("]") + 1])[0]["results"]


def isle(data):
    try:
        i = json.loads(data or "{}").get("isle") or {}
    except ValueError:
        return None
    return tuple(int(i.get(k) or 0) for k in ("xp", "lv", "w", "m"))


def compare(old, now):
    """old = 백업의 [(h, rev, data)], now = 지금 서버의 줄. 문제 목록(까닭만, 누구인지는 없음)."""
    live, bad = {r["h"]: r for r in now}, []
    for h, rev, data in old:
        a, r = isle(data), live.get(h)
        if a is None:
            bad.append("백업 속 기록을 읽을 수 없음")
        elif r is None:
            bad.append("백업에는 있는데 지금 서버에 없음")
        elif r["t"] == "p" and r["rev"] == rev and r["data"] != data:
            bad.append("저장 번호가 같은데 내용이 다름")
        elif r["t"] == "p" and any(x < y for x, y in zip(isle(r["data"]) or (0,) * 4, a)):
            bad.append("지금 서버의 경험치·레벨·1위 수가 백업보다 작음")
    return bad


def main(sql, now):
    db = sqlite3.connect(":memory:")
    db.executescript(open(sql, encoding="utf-8").read())
    if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
        print("::error::되살린 데이터베이스가 깨져 있어요")
        return 1
    old = db.execute("SELECT h, rev, data FROM profiles").fetchall()
    if not old:
        print("::error::백업에 프로필이 하나도 없어요")
        return 1
    bad = compare(old, rows_of(open(now, encoding="utf-8").read()))
    for why in sorted(set(bad)):
        print("::error::" + why)
    if not bad:
        print("백업을 되살려 지금 서버와 견줌: 모든 프로필의 경험치·레벨·1위 수·판 수가 맞아요")
    return 1 if bad else 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--query"]:
        print(QUERY)
    else:
        sys.exit(main(*sys.argv[1:3]))

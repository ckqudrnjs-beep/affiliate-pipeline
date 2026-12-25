"""에잇섬 친구 도전장(12/25): 보통 판 링크 ?fs=씨앗&mode=…&r=기록&n=별명 읽기·견주기, 겉 페이지가 정해진 모양만 넘기는지."""
import json
import re
import subprocess
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"
APP = PG / "static" / "duel-app"


def node(code):
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)


def test_link_round_trip_and_compare():
    out = node(f"""
    globalThis.window = {{}}; require({json.dumps(str(APP / "island-daily.js"))}); const D = window.ISLE_DAILY, o = {{}};
    const f = {{ seed: 4000000000, m: "ffa", map: "town", rule: "tide", dmap: "", v: "rain", a: 2, b: 4 }}, p = D.parseDare(D.dareQuery(f, "빠른 수달 12"));
    o.same = ["seed", "m", "map", "rule", "a", "b"].every(k => p[k] === f[k]) && p.nick === "빠른 수달 12" && !p.duel;
    const g = D.parseDare(D.dareQuery({{ seed: 7, m: "duel1", map: "", rule: "", dmap: "roof", v: "", a: 4, b: 2, duel: true }}, "가나")); o.duel = [g.duel, g.dmap, g.a, g.b];
    o.bad = ["", "?fs=0&r=1.1&n=a", "?fs=5000000000&r=1.1&n=a", "?fs=1&r=9.1&n=a", "?fs=1&r=1.8&n=a", "?fs=1&r=1.1", "?fs=1&r=1.1&n=a&mode=<x>", "?fs=1.5&r=1.1&n=a"].map(D.parseDare);
    const fr = {{ a: 2, b: 4 }}, d = {{ duel: true, a: 4, b: 2 }};
    o.cmp = [D.dareCmp({{ a: 1, b: 0 }}, fr), D.dareCmp({{ a: 2, b: 4 }}, fr), D.dareCmp({{ a: 2, b: 3 }}, fr), D.dareCmp({{ a: 3, b: 7 }}, fr), D.dareCmp({{ a: 4, b: 1 }}, d), D.dareCmp({{ a: 4, b: 3 }}, d), D.dareCmp({{ a: 1, b: 4 }}, d)];
    console.log(JSON.stringify(o));""")
    assert out["same"] and out["duel"] == [True, "roof", 4, 2]
    assert out["bad"] == [None] * 8
    assert out["cmp"] == [1, 0, -1, -1, 1, -1, -1]


def test_gate_passes_only_known_shapes():
    """겉 페이지(game.js)의 DARE 줄: 이상한 값은 버리고, 별명 규칙을 통과해야 넘김"""
    js = (PG / "games" / "eightsome" / "game.js").read_text(encoding="utf-8")
    line = re.search(r"const DARE=.*?\}\)\(\);", js, re.S).group(0)
    code = """const run = (search, ok) => { const location = { search }, nickOk = n => ok && !!n; %s return DARE; };
    console.log(JSON.stringify([run("?fs=12&mode=ffa&map=town&rule=&v=day&r=2.4&n=a", true), run("?fs=12&r=2.4&n=a", false), run("?fs=x&r=2.4&n=a", true),
      run("?fs=12&mode=a%%26b&map=%%3Cx&r=2.4&n=a%%26x", true)]));""" % line
    assert node(code) == ["fs=12&mode=ffa&map=town&rule=&v=day&r=2.4&n=a", "", "", "fs=12&map=&rule=&r=2.4&n=a%26x"]


def test_site_toast_stays_small_over_the_game():
    """12/25: 알림(.btoast)이 줄 안에 bottom 을 직접 넣어, 위쪽에 붙인 규칙과 겹치며 화면 높이만큼 길어졌던 것"""
    css = (PG / "games" / "eightsome" / "body.html").read_text(encoding="utf-8")
    assert re.search(r"body:has\(#es-ov\) \.btoast\{[^}]*bottom:auto!important", css)

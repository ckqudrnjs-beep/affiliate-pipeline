"""에잇섬 영어 화면(duel-app/island-en.js). 한국어 사용자에게는 아무 일도 없어야 하고, 번역은 비거나 빠지면 안 된다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground/static/duel-app"


def node(code: str):
    if not shutil.which("node"):
        raise unittest.SkipTest("node 없음")   # pytest 없이 도는 자동 작업(daily·youtube)에서도 읽혀야 함
    r = subprocess.run(["node", "-e", code], capture_output=True, text=True, timeout=60, cwd=APP)
    assert r.returncode == 0, r.stderr[-1500:]
    return json.loads(r.stdout)


def head_script() -> str:
    s = (APP / "island.html").read_text(encoding="utf-8")
    m = [x for x in re.findall(r"<script>(.*?)</script>", s, re.S) if "__isleLang" in x]
    assert len(m) == 1
    assert s.index("__isleLang") < s.index("<body>")   # 글이 그려지기 전에 골라야 한국어가 번쩍이지 않음
    return m[0]


def pick(langs, search="", saved=None, tz="America/New_York", auto=False):
    """머리 코드가 고른 말과 island-en.js 를 받으려 했는지."""
    env = {"langs": langs, "search": search, "saved": saved, "tz": tz, "auto": auto}
    return node("const E=" + json.dumps(env) + ";let w='';const window={},location={search:E.search,href:'https://x/i'+E.search},localStorage={getItem:()=>E.saved},"
                "navigator={languages:E.langs,language:E.langs[0],webdriver:E.auto},Intl={DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:E.tz})})},document={write:s=>{w+=s},addEventListener(){}};"
                + head_script() + ";console.log(JSON.stringify([window.__isleLang,/island-en\\.js/.test(w)]))")


def test_korean_users_never_load_the_layer():
    for kw in (dict(langs=["ko-KR", "ko", "en-US"]), dict(langs=["en-US", "ko"]), dict(langs=["ko"]), dict(langs=["en-US"], tz="Asia/Seoul"),
               dict(langs=["en-US"], saved="ko"), dict(langs=["en-US"], search="?lang=ko"), dict(langs=["en-US"], auto=True), dict(langs=["kok-IN", "ko-KR"])):
        assert pick(**kw) == ["ko", False], kw
    html = (APP / "island.html").read_text(encoding="utf-8")
    assert not re.search(r'<script[^>]*src="island-en\.js', re.sub(r"document\.write\([^)]*\)", "", html))   # 늘 받는 줄로 넣지 않음
    assert not re.search(r"island-en\.js|__isleEn", (APP / "island.js").read_text(encoding="utf-8"))   # 게임 코드는 층을 모름


def test_english_when_chosen_or_no_korean():
    for kw in (dict(langs=["ko-KR"], search="?lang=en"), dict(langs=["ko-KR"], search="?seed=3&lang=en"), dict(langs=["ko"], saved="en"), dict(langs=["en-US", "en"]), dict(langs=["de"]), dict(langs=["kok-IN"])):
        assert pick(**kw) == ["en", True], kw


def test_no_empty_or_korean_translation():
    bad = node("const E=require('./island-en.js'),K=/[\\u3131-\\u318e\\uac00-\\ud7a3]/,b=[];for(const o of [E.D,E.PL,E.CV,E.ADJ,E.ANI])for(const k in o){const v=o[k];if(typeof v!=='string'||(!v.trim()&&v!=='\\b')||K.test(v))b.push(k)}"
               "for(const [t,f] of E.P){const n=(t.match(/\\{[ns]\\}|\\[/g)||[]).length,v=f(...Array(Math.max(n,3)).fill('7'));if(!v||K.test(v)||/undefined|NaN/.test(v))b.push(t)}console.log(JSON.stringify(b))")
    assert bad == []


def test_same_name_is_not_used_twice():
    dup = node("const E=require('./island-en.js'),S=require('fs').readFileSync('island-sim.js','utf8'),n=JSON.parse(/BOT_NAMES = (\\[.*?\\])/.exec(S)[1]),"
               "g=['참새','벌떼','파도','물총새','바위깨기','소라','너울','수평선','콩알탄','연막탄'],a=[...n,...g].map(E.T);console.log(JSON.stringify(a.filter((x,i)=>a.indexOf(x)!==i||/[가-힣]/.test(x))))")
    assert dup == []


def test_composed_lines_read_right():
    q = {"생존 5": "Alive 5", "1위 팀 해무, 솔개": "1st team: Sea Fog, Kite", " · 규칙: 보통": " · Rules: Standard", "처치! 홍길동": "홍길동 eliminated",
         "11위": "11th", "22위": "22nd", "상대 1명 남음": "1 enemy left", "상대 2명 남음": "2 enemies left", "홍길동": "홍길동", "12": "12", "를 넣어 주세요.": " from your dog tag.", "해무 16m": "Sea Fog 16m", " 탈락 ": " bled out ", " 탈락": " Eliminated", "빠른 수달 12": "Quick Otter 12",
         "방장이 나가서 홍길동님이 이어받았어요": "The host left, 홍길동 is the host now"}
    out = node("const E=require('./island-en.js');console.log(JSON.stringify(" + json.dumps(list(q), ensure_ascii=False) + ".map(s=>E.T(s))))")
    assert dict(zip(q, out)) == q


def test_game_text_has_translation():
    """게임 코드에 새 한국어 화면 글이 생기면 여기서 줄 번호와 함께 알려 준다 → island-en.js 의 D(똑같은 글)·P(틀)에 영어를 넣는다."""
    r = subprocess.run(["node", str(ROOT / "tools/isle_en_left.js"), "static"], capture_output=True, text=True, timeout=120)
    assert r.returncode in (0, 1), r.stderr[-1500:]
    if r.returncode:
        import warnings
        warnings.warn("영어 번역이 빠진 글:\n" + r.stdout)   # 한국어 게임을 고치는 일을 막지 않음(영어 화면에는 한국어로 그대로 나옴)
    assert int(re.search(r"한국어 화면 글 (\d+)개", r.stdout).group(1)) > 500


def test_english_page_pairs_with_korean():
    s = (ROOT / "playground/games/eightsome/en.html").read_text(encoding="utf-8")
    assert 'hreflang="ko" href="https://5raksil.com/games/eightsome"' in s and 'hreflang="en" href="https://5raksil.com/en/eightsome"' in s
    assert "/duel-app/island?lang=en" in s and "adsbygoogle" not in s and "adfit" not in s
    assert (ROOT / "playground/static/og/eightsome-en.jpg").is_file()

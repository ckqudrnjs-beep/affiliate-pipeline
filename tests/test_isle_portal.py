"""에잇섬 CrazyGames 제출판(tools/portal/isle_crazygames.py). 만든 폴더에 5락실 주소·서버 호출·절대 경로·네온 듀얼 파일·한글 화면 글이 없고,
크기·파일 수가 한도 안이고, 잠금 코드가 세 군데 들어 있어야 한다. 공개판(playground/static/duel-app)에는 이 층이 들어가지 않는다."""
import gzip
import importlib.util
import json
import os
import re
import shutil
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground/static/duel-app"
TOOL = ROOT / "tools/portal/isle_crazygames.py"
SDK = "https://sdk.crazygames.com/crazygames-sdk-v3.js"
KO = re.compile(r"[\u3131-\u318e\uac00-\ud7a3]")
TEXT = (".js", ".html", ".css", ".json")
_CACHE = {}


def tool():
    spec = importlib.util.spec_from_file_location("isle_crazygames", TOOL)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def built(minify=False):
    """한 번만 만든다. minify=True 는 terser 가 있을 때만."""
    if minify in _CACHE:
        return _CACHE[minify]
    t = tool()
    terser = os.environ.get("ISLE_TERSER") or "/tmp/s3/cg/node/node_modules/.bin/terser"
    if minify and not (shutil.which("node") and os.path.exists(terser)):
        raise unittest.SkipTest("terser 없음")
    d = Path(tempfile.mkdtemp(prefix="isle-cg-"))
    info = t.build(str(d / "build"), str(d / "game.zip"), minify, terser, quiet=True)
    assert info["min"] == minify
    _CACHE[minify] = (d / "build", d / "game.zip", info)
    return _CACHE[minify]


def files(out):
    return sorted(p for p in out.rglob("*") if p.is_file())


def texts(out):
    return [(p, p.read_text(encoding="utf-8")) for p in files(out) if p.suffix in TEXT]


def test_index_on_top_and_only_relative_paths():
    out, z, _ = built()
    h = (out / "index.html").read_text(encoding="utf-8")
    refs = re.findall(r'(?:src|href|srcset)="([^"]+)"', h)
    assert SDK in refs
    for u in refs:
        if u == SDK:
            continue
        assert not u.startswith("/") and "://" not in u and not u.startswith("//"), u
        assert (out / u.split("?")[0]).is_file(), u   # 가리키는 파일이 폴더 안에 있음
    with zipfile.ZipFile(z) as f:
        names = f.namelist()
    assert "index.html" in names and all(not n.startswith("/") and ".." not in n for n in names)
    assert sorted(names) == sorted(str(p.relative_to(out)).replace(os.sep, "/") for p in files(out))


def test_sdk_comes_before_game_code_and_language_is_fixed():
    out, _, _ = built()
    h = (out / "index.html").read_text(encoding="utf-8")
    assert h.count(SDK) == 1 and h.index(SDK) < h.index("<body>")
    for later in ("portal.js", "island-en.js", "island.js", "assets.js", "vendor/three.module.js"):
        assert h.index(SDK) < h.index(later), later
    assert h.index("portal.js") < h.index("island-en.js") < h.index("island-prog.js")
    assert '<html lang="en">' in h and 'window.__isleLang = "en"' in h
    assert "data-lang" not in h and "isleLang\")" not in h          # 말 고르기 코드 없음
    js = (out / "island.js").read_text(encoding="utf-8")
    assert 'class="row lang"' not in js and "data-lang" not in js   # 설정의 말 고르기 줄
    assert 'getElementById("s-foot")' not in (out / "island-en.js").read_text(encoding="utf-8")   # 첫 화면 '한국어' 단추


def test_no_site_links_server_calls_or_outside_scripts():
    for minify in (False, True):
        try:
            out, _, _ = built(minify)
        except unittest.SkipTest:
            continue
        for p, s in texts(out):
            assert not re.search(r"5raksil", s, re.I), p.name
            assert "/api/" not in s, p.name
            assert not re.search(r"""["'`]/(profile|games|en|board|admin|static|api)\b""", s), p.name   # 사이트 안 절대 경로
            for bad in ("requestFullscreen", "orientation.lock", "sendBeacon", "new WebSocket", "window.open(", "adsbygoogle", "kakao", "gstatic", "googletagmanager"):
                assert bad not in s, (p.name, bad)
        js = (out / "island.js").read_text(encoding="utf-8")
        assert not re.search(r'===\s*"KeyC"\s*\|\|\s*\w+\s*===\s*"ControlLeft"', js)   # Ctrl 로 앉기 없음(Ctrl+W)
        h = (out / "index.html").read_text(encoding="utf-8")
        outside = [u for u in re.findall(r"""https?://[^\s"'<>)]+""", h) if "w3.org" not in u]
        assert outside == [SDK], outside
        assert 's-board' not in h and "rot-out" not in h and "/board" not in h


def test_no_neon_duel_or_removed_feature_files():
    out, _, _ = built()
    names = {str(p.relative_to(out)).replace(os.sep, "/") for p in files(out)}
    for gone in ("game.js", "styles.css", "island.html", "island-net.js", "island-id.js", "island-daily.js", "vendor/peerjs.min.js"):
        assert gone not in names, gone
    assert not any(n.endswith(".md") for n in names)
    h = (out / "index.html").read_text(encoding="utf-8")
    assert 'id="btn-start"' in h and "game.js" not in h and "styles.css" not in h   # 맨 위 index.html 은 에잇섬 것
    for gone in ("island-net.js", "island-id.js", "island-daily.js"):
        assert gone not in h
    # 게임 코드가 이름으로 부르는 그림·모델·소리는 폴더 안에 있어야 한다
    for p, s in texts(out):
        if p.suffix != ".js" or p.name == "island-en.js":
            continue
        for m in re.finditer(r"""["'`]((?:models|tex|music|sfx)/[\w./-]+\.(?:glb|jpg|webp|mp3|png))""", s):
            assert (out / m.group(1)).is_file(), (p.name, m.group(1))


def test_no_korean_screen_text_in_the_page():
    if not shutil.which("node"):
        raise unittest.SkipTest("node 없음")
    out, _, info = built()
    h = (out / "index.html").read_text(encoding="utf-8")
    assert info["html_left"] == [], info["html_left"]
    assert not KO.search(h), [h[max(0, m.start() - 30):m.end() + 30] for m in KO.finditer(h)][:5]
    assert not KO.search((out / "island.css").read_text(encoding="utf-8"))
    assert not KO.search((out / "portal.js").read_text(encoding="utf-8").split("\n", 1)[0])


def test_sitelock_in_three_places():
    out, _, _ = built()
    h = (out / "index.html").read_text(encoding="utf-8")
    first = re.search(r"<script>(.*?)</script>", h, re.S).group(1)
    assert "Available only on CrazyGames" in first and "location.hostname" in first and h.index(first) < h.index(SDK)   # 맨 먼저
    rx = re.search(r"if \(/(.+?)/\.test\(location\.hostname\)\) return;", first).group(1)
    ok = re.compile(rx)
    for host in ("crazygames.com", "www.crazygames.com", "games.crazygames.com", "a.b.crazygames.com", "localhost", "127.0.0.1"):
        assert ok.search(host), host
    for host in ("5raksil.com", "evilcrazygames.com", "crazygames.com.evil.net", "crazygames.co", "example.com", "localhost.evil.net", "127.0.0.10", ""):
        assert not ok.search(host), host
    layer = (out / "portal.js").read_text(encoding="utf-8")
    assert "Available only on CrazyGames" in layer and "crazygames" in layer and "createMatch" in layer and "createDuelMatch" in layer
    js = (out / "island.js").read_text(encoding="utf-8")
    m = re.search(r"function\* matchSteps\(seed, net, daily\) \{ if \(!/(.+?)/\.test\(location\.hostname\)\) throw new Error\(\"sitelock\"\);", js)
    assert m and m.group(1) == rx   # 판을 만들 때 한 번 더


def test_size_and_file_count_limits():
    for minify in (False, True):
        try:
            out, z, info = built(minify)
        except unittest.SkipTest:
            continue
        fs = files(out)
        total = sum(p.stat().st_size for p in fs)
        assert info["files"] == len(fs) <= 1500
        assert info["bytes"] == total <= 250 * 1024 * 1024
        assert total <= 40 * 1024 * 1024, total                       # 지금 22MB 안팎. 갑자기 불면 알림
        code = sum(p.stat().st_size for p in fs if p.suffix in (".js", ".css", ".html"))
        assert code <= (5 if minify else 7) * 1024 * 1024, code          # 처음 받는 양(20MB 한도)의 큰 몫인 코드
        assert max(p.stat().st_size for p in fs) <= 2 * 1024 * 1024       # 파일 하나가 너무 크지 않게
        assert z.stat().st_size <= 250 * 1024 * 1024


def test_layer_uses_the_sdk_safely():
    s = (ROOT / "tools/portal/isle_cg_layer.js").read_text(encoding="utf-8")
    for need in ("s.init()", "loadingStart", "loadingStop", "gameplayStart", "gameplayStop", "happytime", "muteAudio", "addSettingsChangeListener",
                 'requestAd("midgame"', "adStarted", "adFinished", "adError", "data.getItem", "data.setItem", "user-select:none"):
        assert need in s, need
    assert "requestFullscreen" not in s and "5raksil" not in s
    # 공개판에는 이 층도 갈고리도 없다
    for p in APP.glob("island*"):
        if p.suffix in (".js", ".html"):
            assert "__ISLE_PORTAL" not in p.read_text(encoding="utf-8") and "crazygames" not in p.read_text(encoding="utf-8").lower(), p.name
    assert not (APP / "portal.js").exists()


def test_build_stops_when_the_game_code_drifts():
    t = tool()
    old = t.PATCH[:]
    try:
        t.PATCH.append(("island.js", "이 글은 본체에 없다 zzz", "", 1))
        with tempfile.TemporaryDirectory() as d:
            try:
                t.build(os.path.join(d, "b"), None, False, None, quiet=True)
            except SystemExit as e:
                assert e.code == 1
            else:
                raise AssertionError("없는 자리를 고치라고 했는데 그냥 지나감")
    finally:
        t.PATCH[:] = old


def test_pickup_notes_are_english():
    """줍기 알림은 조각을 이어 붙인 글이라 빠지기 쉽다(첫 제출판에 '+ 붕대 +1'이 남았음)."""
    if not shutil.which("node"):
        raise unittest.SkipTest("node 없음")
    code = """const e=require(process.argv[1]),m={exports:{}};const src=require('fs').readFileSync(process.argv[2],'utf8');
const pairs=[...src.matchAll(/name: "([가-힣]+)", kind: "([가-힣]+)"/g)].map(x=>x[2]+' '+x[1]).concat([...src.matchAll(/kind: "([가-힣]+)", name: "([가-힣]+)"/g)].map(x=>x[1]+' '+x[2]));
const L=pairs.filter(x=>!x.startsWith('맨손')).map(x=>'+ '+x+' ').concat(['+ 붕대 +1','+ 수류탄 +2','+ 연막탄 +1','+ 가벼운 탄 +36','+ 무거운 탄 +30','+ 산탄 +10','+ 방어 조끼 50']);
console.log(JSON.stringify([pairs.length,L.map(x=>e.T(x))]));"""
    r = subprocess.run(["node", "-e", code, str(APP / "island-en.js"), str(APP / "island-sim.js")], capture_output=True, text=True, check=True)
    n, out = json.loads(r.stdout)
    assert n >= 8, n
    assert not [x for x in out if KO.search(x)], out


def test_no_site_name_inside_models():
    out, _, _ = built()
    for p in files(out):
        b = p.read_bytes()
        b = gzip.decompress(b) if p.suffix == ".gz" else b
        assert b"5raksil" not in b, p.name

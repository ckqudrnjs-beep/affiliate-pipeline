#!/usr/bin/env python3
"""에잇섬 CrazyGames 제출용 폴더와 zip 을 만든다 (12/25).

  python3 tools/portal/isle_crazygames.py [--out /tmp/s3/cg/build] [--zip /tmp/s3/cg/eightsome-crazygames.zip]
                                          [--no-min] [--terser /tmp/s3/cg/node/node_modules/.bin/terser]

 - 5락실 공개판(playground/static/duel-app)은 건드리지 않는다. 복사본에만 아래 PATCH 를 적용한다.
   PATCH 는 찾는 글이 정해진 횟수만큼 없으면 멈춘다(본체가 바뀌면 조용히 틀어지지 않고 여기서 알려 줌).
 - index.html 이 맨 위, 모든 경로는 상대 경로. 바깥 주소는 CrazyGames SDK 하나뿐.
 - 뺀 것: 같이 하기(island-net.js), 병사 등록(island-id.js), 오늘의 섬·친구 도전장(island-daily.js), 게시판, 말 고르기,
   전체 화면·가로 고정 호출, 5락실 통계 전송, 네온 듀얼 전용 파일(game.js, index.html, styles.css), 안 받는 그림.
 - assets.js 는 네온 듀얼과 같이 쓰는 파일인데 에잇섬이 병사·총 모델을 여기서 만든다 → 그대로(줄이기만) 넣는다.
 - terser 가 있으면 JS 를 줄인다(없으면 그대로). node 가 있으면 index.html 의 한국어 글을 미리 영어로 바꾼다.
"""
import argparse, gzip, json, os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "playground", "static", "duel-app")
HERE = os.path.dirname(os.path.abspath(__file__))
SDK = "https://sdk.crazygames.com/crazygames-sdk-v3.js"
HEAD = "/*! (c) 2026 EIGHTSOME. All rights reserved. No copying, modification or redistribution without permission. */"
LOCK_RE = r"/(^|\.)crazygames\.com$|^localhost$|^127\.0\.0\.1$/"
KO = re.compile(r"[\u3131-\u318e\uac00-\ud7a3]")

# 게임이 받는 JS(순서는 island.html 과 같게). island-town/arena 는 island.js 가 필요할 때 받는다.
JS = ["assets.js", "audio.js", "island-prog.js", "island-sim.js", "island-world.js", "island-veh.js", "island-helm.js", "island.js",
      "island-town.js", "island-arena.js", "island-tide.js", "island-tide2.js", "island-door.js", "island-fall.js", "island-en.js"]
MODULES = ["vendor/three.module.js", "vendor/jsm/loaders/GLTFLoader.js", "vendor/jsm/loaders/DRACOLoader.js",
           "vendor/jsm/utils/SkeletonUtils.js", "vendor/jsm/utils/BufferGeometryUtils.js"]
# 넣지 않는 것: 네온 듀얼 전용, 같이 하기용 라이브러리, 글 문서, 게임이 한 번도 받지 않는 그림(요청 기록으로 확인: tools/portal/isle_cg_check.js)
DROP = [r"^game\.js$", r"^index\.html$", r"^styles\.css$", r"^island\.html$", r"^island-(net|id|daily)\.js$", r"^vendor/peerjs\.min\.js$",
        r"\.md$"]
ASSET_DIRS = ["models", "music", "sfx", "tex"]
ASSET_FILES = ["avatar.json", "island.css"]

# (파일, 찾는 글, 바꿀 글, 횟수). 정규식이면 앞에 "re:".
PATCH = [
    # 전체 화면·가로 고정: 포털이 제공
    ("island.js", 'function goFull() { try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) {} }', "function goFull() {}", 1),
    # Ctrl 로 앉기 없앰(Ctrl+W = 창 닫기)
    ("island.js", 'code === "KeyC" || code === "ControlLeft"', 'code === "KeyC"', 1),
    # 5락실 통계 전송 끔
    ("island.js", '${kn("KeyF")}&nbsp;FPS', '${kn("KeyF")}: show FPS', 1),
    ("island.js", 'location.hostname !== "5raksil.com"', "true", 4),
    # 설정의 말 고르기 줄
    ("island.js", 're:<div class="row lang">\\$\\{\\["en", "ko"\\]\\.map\\(.*?\\)\\.join\\(""\\)\\}</div>', "", 1),
    # 잠금 한 번 더: 판 만들기
    ("island.js", "function* matchSteps(seed, net, daily) {", "function* matchSteps(seed, net, daily) { if (!" + LOCK_RE + '.test(location.hostname)) throw new Error("sitelock");', 1),
    # 작은 지도 축척 글자 9px → 11px(포털 글자 크기 기준)
    ("island.js", """g.font = '600 9px "Noto Sans KR", sans-serif'""", """g.font = '600 11px "Noto Sans KR", sans-serif'""", 1),
    # 큰 지도 장소 이름도 화면에서 11px 이상
    ("island.js", "const bf = Math.max(9, Math.round(fpx * 0.82));", "const bf = Math.max(Math.ceil(11 * W / cssW), Math.round(fpx * 0.82));", 1),
    # 첫 물때 휘장: 5락실 공개 기념이라 제출판에서는 주지 않음
    ("island-prog.js", "!p.ft && inFirstTide(nowMs())", "false", 1),
    # 병사 등록·기록 지키기 단추
    ("island-prog.js", "function keepBtn(after) {", "function keepBtn(after) { if (after) return;", 1),
    ("island-prog.js", 'function openKeep() { if (window.ISLE_ID) return window.ISLE_ID.open(); try { (window.top || window).location.href = "/profile"; } catch (er) { location.href = "/profile"; } }', "function openKeep() {}", 1),
    # 영어 층: 한국어 단추·바깥 페이지 링크
    ("island-en.js", 'const f = document.getElementById("s-foot"); if (!f) return;', 'const f = null; if (!f) return;', 1),
    ("island-en.js", 'top.location.href = "/en/eightsome";', "", 1),
    ("island-en.js", 'u.replace(/\\/games\\/eightsome(?=[?#]|$)/, "/en/eightsome")', "u", 1),
    ("island-en.js", '"EIGHTSOME | 5raksil"', '"EIGHTSOME"', 1),
    ("island-en.js", " on 5raksil.", ".", 1),
    ("island-en.js", '"5raksil.com/games/eightsome": "5raksil.com/en/eightsome", ', "", 1),
    ("island-en.js", "5raksil.com/profile", "profile", 1),
    # 안 쓰는 바깥 주소(네온 듀얼용 기본값)
    ("assets.js", '"https://www.gstatic.com/draco/versioned/decoders/1.5.7/"', '"vendor/draco/"', 1),
]


def fail(msg):
    print("isle_crazygames: " + msg, file=sys.stderr)
    sys.exit(1)


def patch_js(name, s):
    s = re.sub(r"\A/\*![^\n]*?\*/", HEAD, s, count=1)
    for f, old, new, n in PATCH:
        if f != name:
            continue
        if old.startswith("re:"):
            s, k = re.subn(old[3:], lambda m: new, s, flags=re.S)
        else:
            k = s.count(old)
            s = s.replace(old, new)
        if k != n:
            fail(f"{name}: 고칠 자리 {n}곳이어야 하는데 {k}곳 ({old[:60]!r}). 본체가 바뀌었으면 PATCH 를 맞춰 주세요.")
    # 5락실 서버 호출 글은 한 글자도 남기지 않는다(위에서 이미 불리지 않게 했고, 여기서는 주소 자체를 못 쓰는 값으로)
    s = re.sub(r"""(["'`])/api/""", r"\1about:blank#", s)
    return s


def make_index():
    h = open(os.path.join(SRC, "island.html"), encoding="utf-8").read()

    def sub(pat, rep, n=1, flags=re.S):
        nonlocal h
        h, k = re.subn(pat, lambda m: rep, h, flags=flags)
        if k != n:
            fail(f"island.html: 고칠 자리 {n}곳이어야 하는데 {k}곳 ({pat[:60]!r})")

    h = re.sub(r"<!--.*?-->", "", h, flags=re.S)
    sub(r'<html lang="ko">', '<html lang="en">')
    sub(r"<title>.*?</title>", "<title>EIGHTSOME</title>")
    lock = ('<script>(function () { if (' + LOCK_RE + '.test(location.hostname)) return; try { window.stop(); } catch (e) {} '
            'document.documentElement.innerHTML = \'<head><meta charset="utf-8"><title>EIGHTSOME</title></head><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1b22;color:#fff;font:600 20px system-ui,sans-serif">Available only on CrazyGames</body>\'; '
            'throw new Error("sitelock"); })();</script>')
    head = (lock + f'\n  <script src="{SDK}"></script>\n  <script src="portal.js"></script>\n'
            '  <script>window.__isleLang = "en";</script>\n  <script src="island-en.js"></script>')
    sub(r'<script>\(function \(\) \{ var l = "ko";.*?\}\)\(\);</script>', head)
    sub(r'\s*<a id="s-board".*?</a>', "")
    sub(r'<button id="rot-out".*?</button>', "")
    sub(r'\s*<script>try \{ const P = window\.parent, b = document\.getElementById\("rot-out"\);.*?</script>', "")
    sub(r'\s*<script defer src="island-(?:id|daily|net)\.js[^"]*"></script>', "", 3)
    h = re.sub(r"\n\s*\n", "\n", h)
    # 절대 경로·바깥 주소가 남았는지(SDK 하나만 허용)
    for m in re.finditer(r'(?:src|href|srcset)="([^"]+)"', h):
        u = m.group(1)
        if u != SDK and (u.startswith("/") or "://" in u or u.startswith("//")):
            fail("index.html 에 상대 경로가 아닌 주소: " + u)
    return h


def minify(path, terser, module):
    cmd = [terser, path, "-c", "-m", "--comments", "/^!|@license|@preserve/", "-o", path]
    if module:
        cmd.insert(2, "--module")
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        fail(f"terser 실패 {path}: {r.stderr[:300]}")


def build(out, zip_path=None, do_min=True, terser=None, quiet=False):
    say = (lambda *a: None) if quiet else print
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    drop = [re.compile(p) for p in DROP]
    node = shutil.which("node")
    if terser is None:
        terser = os.environ.get("ISLE_TERSER") or "/tmp/s3/cg/node/node_modules/.bin/terser"
    can_min = bool(do_min and node and terser and os.path.exists(terser))

    for name in JS:
        s = patch_js(name, open(os.path.join(SRC, name), encoding="utf-8").read())
        open(os.path.join(out, name), "w", encoding="utf-8").write(s)
    shutil.copyfile(os.path.join(HERE, "isle_cg_layer.js"), os.path.join(out, "portal.js"))
    for rel in MODULES:
        os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
        shutil.copyfile(os.path.join(SRC, rel), os.path.join(out, rel))
    for rel in ASSET_FILES:
        shutil.copyfile(os.path.join(SRC, rel), os.path.join(out, rel))
    for d in ASSET_DIRS:
        for base, _, files in os.walk(os.path.join(SRC, d)):
            for f in files:
                rel = os.path.relpath(os.path.join(base, f), SRC).replace(os.sep, "/")
                if any(p.search(rel) for p in drop):
                    continue
                os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
                shutil.copyfile(os.path.join(SRC, rel), os.path.join(out, rel))
    # CSS: 설명 글(한국어) 빼기
    css_p = os.path.join(out, "island.css")
    css = re.sub(r"/\*.*?\*/", "", open(css_p, encoding="utf-8").read(), flags=re.S)
    css = re.sub(r"\n\s*\n+", "\n", css)
    open(css_p, "w", encoding="utf-8").write(css)

    idx = os.path.join(out, "index.html")
    open(idx, "w", encoding="utf-8").write(make_index())
    left = []
    if node:
        r = subprocess.run([node, os.path.join(HERE, "isle_cg_html.js"), idx, os.path.join(out, "island-en.js")], capture_output=True, text=True)
        if r.returncode != 0:
            fail("index.html 영어 바꾸기 실패: " + r.stderr[:300])
        left = [x for x in r.stdout.splitlines() if x.strip()]
    # 조작 안내의 "F FPS" → 다른 줄과 같은 꼴
    h = open(idx, encoding="utf-8").read()
    h2 = re.sub(r"F(?:&nbsp;|\u00a0| )FPS", "F: show FPS", h)
    if h2 == h:
        fail("index.html: 'F FPS' 자리를 못 찾음")
    open(idx, "w", encoding="utf-8").write(h2)
    # 안쪽 메모·만든 곳 이름 지우기(길이는 그대로 두어 glb 칸이 안 틀어짐)
    av = json.load(open(os.path.join(out, "avatar.json"), encoding="utf-8"))
    av.pop("_note", None)
    json.dump(av, open(os.path.join(out, "avatar.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for base, _, fs in os.walk(os.path.join(out, "models")):
        for f in fs:
            p = os.path.join(base, f)
            b = open(p, "rb").read()
            gz = f.endswith(".gz")
            raw = gzip.decompress(b) if gz else b
            if b"5raksil" in raw:
                raw = raw.replace(b"5raksil", b"isle   ")
                open(p, "wb").write(gzip.compress(raw, 9, mtime=0) if gz else raw)
    if can_min:
        for name in JS + ["portal.js"]:
            minify(os.path.join(out, name), terser, False)
        for rel in MODULES:
            minify(os.path.join(out, rel), terser, True)

    files = []
    for base, _, fs in os.walk(out):
        for f in fs:
            p = os.path.join(base, f)
            files.append((os.path.relpath(p, out).replace(os.sep, "/"), os.path.getsize(p)))
    files.sort()
    total = sum(n for _, n in files)
    if zip_path:
        os.makedirs(os.path.dirname(os.path.abspath(zip_path)), exist_ok=True)
        if os.path.exists(zip_path):
            os.remove(zip_path)
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for rel, _ in files:
                z.write(os.path.join(out, rel), rel)
    info = {"out": out, "zip": zip_path, "files": len(files), "bytes": total, "min": can_min, "node": bool(node), "html_left": left,
            "zip_bytes": os.path.getsize(zip_path) if zip_path else 0}
    say(f"제출 폴더 {out}: 파일 {len(files)}개, {total / 1048576:.2f}MB, JS 줄임 {'함' if can_min else '안 함'}"
        + (f", zip {info['zip_bytes'] / 1048576:.2f}MB ({zip_path})" if zip_path else ""))
    if left:
        say("index.html 에 못 바꾼 한국어:", left)
    return info


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/tmp/s3/cg/build")
    ap.add_argument("--zip", default="/tmp/s3/cg/eightsome-crazygames.zip")
    ap.add_argument("--no-min", action="store_true")
    ap.add_argument("--no-zip", action="store_true")
    ap.add_argument("--terser", default=None)
    a = ap.parse_args()
    build(a.out, None if a.no_zip else a.zip, not a.no_min, a.terser)

"""약한 기기 순간 끊김·첫 로딩(12/25). 되돌아가면 바로 알 수 있게:
 - 눌러 둔 모델(.glb.gz)이 원래 .glb 와 같은지, 받는 코드가 깨진 짝을 거르는지
 - 물건 훑기(봇·자동 줍기)의 차례·결과가 예전 for-of 와 같은지
 - 그리는 도중 자리 배치를 강제로 다시 하게 만드는 읽기가 없는지, 올리는 양을 쓴 만큼만 표시하는지
 - 약한 기기의 판 만들기가 잘게 나뉘고, 화면에 처음 나올 모양·무늬를 미리 올리는지"""
import importlib.util
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground/static/duel-app"
JS = (APP / "island.js").read_text(encoding="utf-8")
WORLD = (APP / "island-world.js").read_text(encoding="utf-8")
SIM = (APP / "island-sim.js").read_text(encoding="utf-8")
CSS = (APP / "island.css").read_text(encoding="utf-8")
NODE = shutil.which("node")


def body(src, head):
    """head 로 시작하는 함수 한 덩이(중괄호 짝 맞추기, 글자열 안 중괄호는 ${} 짝이라 어긋나지 않음)"""
    i = src.index(head)
    j = src.index("{", i + len(head) - 1)
    d = 0
    for k in range(j, len(src)):
        d += (src[k] == "{") - (src[k] == "}")
        if d == 0:
            return src[i:k + 1]
    raise AssertionError(head)


def node(code):
    if not NODE:
        raise unittest.SkipTest("node 없음")   # pytest 없이 도는 자동 작업(daily·youtube)에서도 읽혀야 함
    r = subprocess.run([NODE, "-e", code], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr[-800:]
    return json.loads(r.stdout.strip().splitlines()[-1])


def test_gz_models_match_originals():
    spec = importlib.util.spec_from_file_location("gz", ROOT / "tools/isle_gz_models.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    assert len(m.names()) >= 11
    assert m.main(check=True) == []


def test_gz_reader_accepts_gz_and_raw_and_rejects_rest():
    code = body(JS, "async function gzRead(u) {") + """
    const zlib = require("zlib"), raw = Buffer.concat([Buffer.from("glTF"), Buffer.alloc(5000, 7)]);
    const cases = { gz: zlib.gzipSync(raw), raw, html: Buffer.from("<!doctype html>"), cut: zlib.gzipSync(raw).subarray(0, 30) };
    global.fetch = async u => u === "none" ? new Response("", { status: 404 }) : new Response(cases[u]);
    (async () => { const out = {}; for (const u of ["gz", "raw", "html", "cut", "none"]) { try { out[u] = Buffer.from(await gzRead(u)).equals(raw); } catch (e) { out[u] = "err"; } } console.log(JSON.stringify(out)); })();"""
    assert node(code) == {"gz": True, "raw": True, "html": "err", "cut": "err", "none": "err"}
    assert "() => load.call(this, url, ok, prog, err)" in body(JS, "function gzModels() {")   # 실패하면 원래 파일


def test_gz_url_keeps_cache_tag():
    code = 'const gzOK = true;' + re.search(r"const GZ_MODELS = \[.*?\];", JS).group(0) + body(JS, "function gzUrl(u) {") + """
    console.log(JSON.stringify([gzUrl("models/guns.glb?v=1"), gzUrl("models/acc.glb"), gzUrl("tex/a.jpg?v=2"), gzUrl("models/town/street.glb?v=3")]));"""
    assert node(code) == ["models/guns.glb.gz?v=1", "models/acc.glb.gz", "tex/a.jpg?v=2", "models/town/street.glb?v=3"]


def test_pickup_scan_same_result_as_before():
    """자동 줍기·가장 가까운 물건: 훑는 도중 물건이 늘어나는 경우(총 바꾸기)까지 예전 for-of 와 같은 차례·같은 결과"""
    code = """
    const wants = (f, p) => p.k > f.n % 3, picked = []; let out = null;
    const pickUp = (st, f, p) => { out.push(p.id); p.taken = true; f.n++; if (p.id % 5 === 0) st.pickups.push({ id: 1000 + p.id, x: f.x + 0.6, z: f.z + 0.6, y: f.y, k: 2, kind: "weapon" }); };
    """ + body(SIM, "function autoPick(st, f) {") + body(SIM, "function nearestPickup(st, f, maxD, filter, upOK) {") + """
    function oldAuto(st, f) { for (const p of st.pickups) { if (p.taken) continue; const pdx = p.x - f.x, pdz = p.z - f.z; if (pdx > 1.9 || pdx < -1.9 || pdz > 1.9 || pdz < -1.9) continue; const d = Math.hypot(pdx, pdz);
      if (d > 1.9 || Math.abs(p.y - f.y) > 2.2) continue; if (p.kind !== "weapon") { if (d < 1.5 && wants(f, p)) pickUp(st, f, p); } else if (wants(f, p) && d < 1.6) pickUp(st, f, p); } }
    function oldNear(st, f, maxD, filter) { let best = null, bd = maxD; for (const p of st.pickups) { if (p.taken) continue; const dx = p.x - f.x, dz = p.z - f.z; if (dx >= bd || dx <= -bd || dz >= bd || dz <= -bd) continue; if (filter && !filter(p)) continue;
      const d = Math.hypot(dx, dz); if (d < bd && Math.abs(p.y - f.y) < 3) { bd = d; best = p; } } return best; }
    let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; let same = 0, hits = 0;
    for (let t = 0; t < 300; t++) {
      const mk = () => ({ pickups: L.map(p => ({ ...p })), world: { rooms: [] } }), L = Array.from({ length: 60 }, (_, id) => ({ id, x: R() * 8, z: R() * 8, y: R() * 3, k: (R() * 4) | 0, kind: R() < 0.4 ? "weapon" : "ammo", taken: R() < 0.1 }));
      const run = (fn, near) => { out = []; const st = mk(), f = { x: 4, y: 1, z: 4, n: t }; fn(st, f); const b = near(st, f, 5, p => p.kind === "weapon"); return JSON.stringify([out, b && b.id, st.pickups.length]); };
      const a = run(autoPick, nearestPickup), b = run(oldAuto, oldNear); if (a === b) same++; if (out.length) hits++;
    }
    console.log(JSON.stringify([same, hits > 100]));"""
    assert node(code) == [300, True]
    for h in ("function autoPick(st, f) {", "function nearestPickup(st, f, maxD, filter, upOK) {"):
        assert "of st.pickups" not in body(SIM, h)


def test_no_forced_layout_while_drawing():
    """장면 맨 앞(uiMeasure)에서 잰 값만 쓴다. 그리는 도중에 크기를 물으면 약한 폰에서 자리 배치를 그 자리에서 다시 계산"""
    asks = re.compile(r"offsetWidth|innerWidth|innerHeight|getBoundingClientRect")
    for h in ("function hitMarker(kind) {", "function updateCompass() {", "function project(x, y, z) {", "function updateHud(dt) {", "function updatePickups(t) {", "function farIcoAdd(m, u, d) {", "function nearIcoDraw(pk, mt, t) {"):
        assert not asks.search(body(JS, h)), h
        assert "clientWidth" not in body(JS, h), h
    f = body(JS, "function updateFighters(dt) {")
    for m in re.finditer(r"[^\n]*getBoundingClientRect[^\n]*", f):
        assert "tagList.length" in m.group(0)   # 이름표가 있을 때(팀전)만
    code = """
    let innerWidth = 740, innerHeight = 340; const el = { minimap: { clientWidth: 124 }, compass: { clientWidth: 240 } }, $ = id => el[id];
    """ + re.search(r"  let VW = innerWidth[^\n]*", JS).group(0) + body(JS, "function uiMeasure() {") + """
    uiMeasure(); const a = [VW, VH, mapCss, compCss]; el.compass.clientWidth = 300; uiMeasure(); const b = compCss; for (let i = 0; i < 31; i++) uiMeasure(); console.log(JSON.stringify([a, b, compCss]));"""
    assert node(code) == [[740, 340, 124, 240], 240, 300]   # 처음엔 바로, 그 뒤엔 30장에 한 번
    fr = body(JS, "function frame(now) {")
    assert fr.index("uiMeasure()") < re.search(r"updateHud[,(]", fr).start()
    # 맞힘 표시: 두 벌을 번갈아 쓰는 움직임이 같은 모양
    for a, b in (("hmPop", "hmPopB"), ("hmPopK", "hmPopKB"), ("hmRing", "hmRingB")):
        g = [re.search(rf"@keyframes {n} (\{{.*?\}} \}})", CSS).group(1) for n in (a, b)]
        assert g[0] == g[1]


def test_upload_only_used_part():
    code = body(JS, "function upN(a, n) {") + """
    const mk = () => ({ itemSize: 16, r: [], needsUpdate: false, clearUpdateRanges() { this.r = []; }, addUpdateRange(s, c) { this.r.push([s, c]); } }), a = mk(), b = mk();
    upN(a, 3); upN(a, 5); upN(b, 0); upN(null, 4); console.log(JSON.stringify([a.r, a.needsUpdate, b.needsUpdate]));"""
    assert node(code) == [[[0, 80]], True, False]
    p = body(JS, "function updatePickups(t) {")
    assert "needsUpdate = true" not in p and p.count("upN(") >= 7


def test_world_build_is_sliced():
    assert "function* buildSteps(world, opts)" in WORLD and "buildSteps" in WORLD[WORLD.rindex("window.ISLE_WORLD"):]
    assert body(WORLD, "function* buildSteps(world, opts) {").count("yield") >= 8
    m = body(JS, "function* matchSteps(seed, net, daily) {")
    for part in ("yield* W3.buildSteps(", "yield* gunWarm()", "yield* pickWarmSteps()", "yield* nadeSteps()"):
        assert part in m, part
    assert "for (const _ of matchSteps(seed, net, daily));" in body(JS, "function newMatch(seed, net, daily) {")   # 좋은 기기는 같은 일을 한 번에


def test_lean_primes_before_match():
    p = body(JS, "function leanPrime(k, of) {")
    for part in ("BOT_GUN_TPL", "nadeModel(", "vmCache", "userData.geos", "fx.casings.geos", "lowGeo("):
        assert part in p, part
    assert '"geos", { value: geos, enumerable: false }' in WORLD
    e = body(JS, "function enterMatch() {")
    assert e.index("queuePrime()") < e.index("warmRest()")


def test_loading_bar_alive_while_page_is_stuck():
    """막대 위 빛은 transform 만 움직임 → 스크립트가 굳어도 그리기 쪽 실이 계속 움직인다"""
    k = re.search(r"@keyframes goLive \{(.*?)\}\s*\}", CSS).group(1)
    assert "transform" in k and "left" not in k and "width" not in k
    assert re.search(r"#loading-go \.bar::after \{[^}]*animation: goLive", CSS)


def test_lean_prime_restores_swapped_shapes():
    """같은 땅 조각이 거리별 모양 셋으로 이어서 들어와도 셋 다 한 번씩 그리고, 끝나면 원래 모양으로 돌아온다"""
    p, k = body(JS, "function primePass(items) {"), body(JS, "function leanPrime(k, of) {")
    assert "items = primePass(items)" in k
    head = p[p.index("const shown"):p.index("const hid")]
    code = """
    const PRIME = 9, camera = { add() {}, remove() {} }, drawn = [];
    const mk = n => ({ isMesh: true, geometry: n + "0", n }), A = mk("a"), B = mk("b");
    function primePass(items) { %s drawn.push(...L.map(o => o.geometry)); for (const [o, g] of swp) o.geometry = g; return again; }
    for (let items = [A, [A, "a1"], [A, "a2"], [B, "b1"], B]; items.length;) items = primePass(items);
    console.log(JSON.stringify([drawn.sort(), A.geometry, B.geometry]));""" % head
    assert node(code) == [["a0", "a1", "a2", "b0", "b1"], "a0", "b0"]


def test_code_warm_is_a_throwaway_match():
    """로딩 중 연습 결투는 진짜 판을 건드리지 않고(st·player 안 씀), 나온 자국은 지우고, 약한 기기에서만 한 번"""
    c = body(JS, "function* warmCode() {")
    assert "if (codeWarm) return; codeWarm = true;" in c and "clearFx();" in c
    assert not re.search(r"\bst\b|\bplayer\b", c)
    assert c.count("yield") >= 3
    m = body(JS, "function* matchSteps(seed, net, daily) {")
    assert m.count("warmCode()") == 1 and re.search(r"if \(LEAN\) \{[^\n]*yield\* warmCode\(\); \}", m)


def test_code_warm_does_not_change_real_match():
    """연습 결투를 먼저 돌려도 다음 판의 결과가 한 치도 안 달라짐"""
    code = """
    const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
    function run(pre) {
      let s = 5; const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      const w = {}, g = { console, Math: M, performance: { now: () => 0 }, Date, window: w }; g.globalThis = g; vm.createContext(g);
      vm.runInContext(fs.readFileSync(D + 'island-sim.js', 'utf8'), g);
      const S = w.ISLE_SIM || g.ISLE_SIM, go = (st, n, h) => { const I = st.fighters[0].input; for (let i = 0; i < n; i++) { I.mz = -1; I.yaw = i * 0.02; I.fire = i % 3 === 0; S.step(st, 1 / 60); st.events.length = 0; if (h) h.update(st.fighters.map(f => [f.x, f.y, f.z, f.hp].join()).join()); } };
      if (pre) go(S.createMatch(1, { mode: 'duel1', dmap: 'roof' }), 360);
      s = 7; const h = crypto.createHash('md5'); go(S.createMatch(7, { mode: 'ffa' }), 900, h); return h.digest('hex');
    }
    console.log(JSON.stringify([run(false), run(true)]));"""
    a, b = node("const D = %s;" % json.dumps(str(APP) + "/") + code)
    assert a == b


def test_models_arriving_while_building_are_not_lost():
    """나눠 짓는 도중(아직 장면에 안 붙음) 소품·가구 모델이 오면 버리지 않고 다 지은 뒤 바꿈. 버린 판이면 기다리다 그만둠"""
    town = (APP / "island-town.js").read_text(encoding="utf-8")
    assert "if (!root.parent) return" not in town and "if (!k || !root.parent) return" not in WORLD
    assert "onRoot(root, () => {" in body(WORLD, "function kitApply(root, opts, swaps, adds) {")
    assert "N.buildSteps ? yield* N.buildSteps(...A) : N.build(...A)" in WORLD
    t = body(town, "function* buildSteps(world, opts, helpers) {")
    assert t.count("yield") >= 12 and "later(root" in t and "making = false" in t
    fn = body(WORLD, "function onRoot(root, f, n = 0) {")
    code = """
    const q = []; const setTimeout = f => q.push(f); let hit = 0;
    %s
    const a = { userData: { making: true }, parent: null }, b = { userData: { making: true }, parent: null }, c = { userData: {}, parent: null }, d = { userData: {}, parent: {} };
    onRoot(a, () => hit += 1); onRoot(b, () => hit += 10); onRoot(c, () => hit += 100); onRoot(d, () => hit += 1000);
    q.shift()(); a.parent = {}; for (let i = 0; i < 5000 && q.length; i++) q.shift()();
    console.log(JSON.stringify([hit, q.length]));""" % fn
    assert node(code) == [1001, 0]


def test_fog_base_set_for_every_match():
    """화질 단계별 안개(먼 물체 가림)가 첫 화면을 그렸는지와 상관없이 모든 판에 걸림"""
    m = body(JS, "function* matchSteps(seed, net, daily) {")
    assert "vis.fogBase = vis.fog.density;" in m
    assert "vis.fogBase * (vis.fogQ || 1)" in body(JS, "function enterMatch() {")
    assert "window.__isleWarm = () => soft ? null : warmShaders();" in JS   # 나눠 짓는 중엔 한 덩이 번역을 끼워 넣지 않음

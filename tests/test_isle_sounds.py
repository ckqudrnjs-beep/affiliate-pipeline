"""에잇섬 녹음 소리(12/27 BK '딸깍딸깍 구슬 소리 같은 유치한 소리는 모두 바꿔 줘'): 표·파일·출처가 맞고, 옛 전자음을 다시 부르지 않음."""
import json
import re
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"
AUDIO = (APP / "audio.js").read_text(encoding="utf-8")
JS = (APP / "island.js").read_text(encoding="utf-8")
VEH = (APP / "island-veh.js").read_text(encoding="utf-8")
TOOL = (ROOT / "tools" / "isle_snd_pack.py").read_text(encoding="utf-8")
TABLE = json.loads(re.search(r"  const FOL_T = (\{.*?\});", AUDIO).group(1))
BLOCK = AUDIO[AUDIO.index("  const FOL_K = {"):AUDIO.index("  return {\n    rec: REC,")]

RUN = r"""
const fs = require("fs"), made = [];
const par = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, setValueCurveAtTime() {} });
const node = kind => new Proxy({ kind }, { get: (t, k) => k in t ? t[k] : k === "connect" || k === "disconnect" || k === "stop" || k === "addEventListener" ? () => t : k === "start" ? (at, off, dur) => { made.push([kind, t.buffer && t.buffer.name, off, dur]); } : (t[k] = par()), set: (t, k, v) => { t[k] = v; return true; } });
const buf = (ch, n, sr) => { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { length: n, sampleRate: sr, duration: n / sr, numberOfChannels: ch, getChannelData: i => d[i] }; };
class AC { constructor() { this.currentTime = 1; this.sampleRate = 8000; this.state = "running"; this.destination = node("out"); this.listener = node("ear"); } resume() { return Promise.resolve(); } addEventListener() {} createBuffer(c, n, sr) { return buf(c, n, sr); }
  decodeAudioData() { const b = buf(1, 32000, 32000); b.name = "foley"; b.getChannelData(0)[1920] = 0.9; return Promise.resolve(b); } }
for (const k of ["Gain", "BufferSource", "BiquadFilter", "Oscillator", "StereoPanner", "Convolver", "DynamicsCompressor", "WaveShaper", "Delay", "Analyser", "Panner", "ConstantSource"]) AC.prototype["create" + k] = () => node(k);
global.window = global; window.AudioContext = AC; window.OfflineAudioContext = AC; global.localStorage = { getItem: () => null, setItem() {} };
global.document = { addEventListener() {}, hidden: false, createElement: () => ({}) }; window.addEventListener = () => {}; global.location = { href: "http://x/", search: "" };
let net = false, now = 1e5; performance.now = () => now; global.fetch = () => net ? Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }) : Promise.reject(new Error("끊김"));
(0, eval)(fs.readFileSync(process.argv[1], "utf8"));
const A = window.FPS_AUDIO, R = A.rec, bad = [];
const CALLS = { hit: [[false, false, false], [true, false, false], [false, true, false], [false, false, true]], armorBreak: [[]], kill: [[false], [true]], hurt: [[25, false], [60, true]], hitCar: [[]], casing: [["stone", 1, 0], ["soft", 1, 0], ["wood", 1, 0]], hull: [["stone"], ["soft"]],
  step: [["stone", 0], ["soft", 6, 20, 0.4, 0.5, true], ["wood", 25, 20], ["water", 3, 14]], land: [[], [1.2]], dry: [[]], lock: [[]], pick: [["ammo"], ["vest"], ["weapon"], ["med"], ["frag"]], heal: [[false], [true]], swap: [[]], horn: [[]], drum: [[0], [1], [2], [3]], cook: [[true], [false]],
  nade: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [3, 60]], smoke: [[6, 0.2]], whiz: [[0.4, 0.8]], oarHit: [[1, 0], [2, 5]], arrow: [["body", 3], ["ground", 3], ["wood", 3], ["metal", 3], ["water", 3]], range: [["jar", 1, 1, 0], ["plate", 1, 1, 0], ["buoy"], ["thud"], ["flop"], ["gong"]], door: [["jeep", 0], ["moto", 3]] };
const go = () => { const n = {}; for (const k in CALLS) { if (typeof R[k] !== "function") { bad.push(k + " 없음"); continue; } n[k] = CALLS[k].map(a => { made.length = 0; try { R[k](...a); } catch (e) { bad.push(k + ": " + e.message); } return made.filter(m => m[1] === "foley").length + ":" + made.length; }); } return n; };
(async () => {
  A.unlockAudio && A.unlockAudio(); await R.warm(); const off = go(), was = R.ready();
  net = true; const soon = await R.warm(); now += 7000; const ok = await R.warm(), on = go();
  made.length = 0; for (const k of process.argv[2].split(",")) R.foley(k); const fol = made.filter(m => m[1] === "foley");
  A.toggle(); const muted = go();
  console.log(JSON.stringify({ was, soon, ok, off, on, fol: fol.length, first: fol[0], muted, bad, fns: Object.keys(R) }));
})();
"""


class SoundPack(unittest.TestCase):
    def test_table_matches_recipe(self):
        r = subprocess.run([sys.executable, str(ROOT / "tools" / "isle_snd_pack.py"), "--check"], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        end = 0.05
        for k, v in TABLE.items():
            for t, d, g in v:
                self.assertGreaterEqual(t, end, f"{k} 조각이 앞 조각과 겹침")
                self.assertTrue(0.03 < d < 3 and 0.05 < g < 3, (k, t, d, g))
                end = t + d
        self.assertLess(end, 40)

    def test_file_is_small_and_same_version(self):
        self.assertLess((APP / "sfx" / "foley.mp3").stat().st_size, 330_000)      # 약한 폰: 첫 판 앞에 받는 양
        v = set(re.findall(r"sfx/foley\.mp3\?v=(\d+)", AUDIO + JS))
        self.assertEqual(len(v), 1, "audio.js 와 미리 받기 목록의 번호가 다름(두 번 받게 됨)")
        self.assertEqual(len(re.findall(r"sfx/foley\.mp3\?v=", AUDIO)), 1)
        self.assertIn('"sfx/foley.mp3?v=', JS[JS.index("const PRE_ALL = ["):][:400])

    def test_every_source_is_credited(self):
        c = (APP / "sfx" / "CREDITS.md").read_text(encoding="utf-8")
        for i in set(re.findall(r"fs\((\d+)\)", TOOL)):
            self.assertIn(f"freesound.org/s/{i}/", c, i)
        for used, slug in (("K+", "50-rpg-sound-effects"), ("B+", "75-cc0-breaking-falling-hit-sfx"), ("V+", "100-cc0-sfx-2"), ("P+", "punch"), ("M+", "impact"), ("G+", "shotgun-reload-sound-effects"), ("(E3,", "equipment-clicks-iii"),
                           ("(AR,", "gun-reload-sounds"), ("(HG,", "handgun-reload-sound-effect"), ("clipload2", "gun-reload-sound-effects"), ("thud3", "metal-impact-sounds"), ("splash1", "water-splash-and-sand-footsteps")):
            self.assertIn(used, TOOL)
            self.assertIn(f"opengameart.org/content/{slug} ", c, slug)
        self.assertNotIn("@", c)      # 만든이 칸에 메일 주소를 남기지 않음
        self.assertEqual(c.count("| **CC0 1.0** |"), len(re.findall(r"^\| .*https://", c, re.M)) - 1)

    def test_names_exist(self):
        used = set(re.findall(r'fol\("(\w+)"', BLOCK)) | set(re.findall(r'\["([a-z]\w*)", 0?\.\d', BLOCK))
        self.assertGreater(len(used), 45)
        self.assertEqual(used - set(TABLE), set())
        keys = set(re.findall(r"(\w+): \[\"\w+\", 0\.", BLOCK[:BLOCK.index("};")]))
        self.assertEqual(set(re.findall(r'folSnd\("(\w+)"\)', JS)) - keys, set())
        self.assertTrue({"sb0", "sb1", "sb2", "sb3", "slide", "magOut", "magIn", "bolt", "shell", "pump", "cylOpen", "cylClose", "brass", "rounds"} <= keys)


class NoToySounds(unittest.TestCase):
    def test_old_beeps_are_not_called(self):
        for k in ("hitTickIsle", "killTickIsle", "armorHit", "A.hitIsle", "A.killIsle", "A.hit(", "A.kill(", "lowAmmo", "roundWin", "A.casing", "A.foley(", "boltIsle(", "stepSurf(", "dryFire(", "rangeSnd(", "arrowHitIsle(", "cookTick", "nadeHit", "SFX.pin", "SFX.pickup", "SFX.heal", "SFX.tick", "SFX.zone", "SFX.hurt"):
            self.assertNotIn(k, JS, k)
        self.assertIn("A.rec.door(kind, dist)) return;", VEH)

    def test_shell_casings_stay_rare(self):      # 연사 때 구슬처럼 줄줄이 울리던 것
        self.assertIn('if (!c || !masterGain || (surf !== "stone" && surf !== "wood")) return;', BLOCK)
        self.assertRegex(BLOCK, r"FOL\.cas = t \+ 0\.3 ")

    def test_footsteps_keep_the_same_reach(self):      # 공정: 남의 발소리는 전과 같은 거리에서 같은 비율로 작아짐
        self.assertIn("if (dist && dist > range) return;", BLOCK)
        self.assertIn("Math.max(0, 1 - dist / range) * 0.9", BLOCK)

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_works_before_and_after_the_file_arrives(self):
        keys = "magOut,magIn,bolt,slide,boltOpen,shell,pump,cylOpen,cylClose,brass,rounds,pin,lever,tape,arrowOut,reach,sb0,sb1,sb2,sb3"
        r = subprocess.run(["node", "-e", RUN, str(APP / "audio.js"), keys], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["bad"], [])
        self.assertEqual((o["was"], o["soon"], o["ok"]), (False, False, True))      # 끊겼다 이어지면 6초 뒤 다시 받음
        self.assertEqual(o["fol"], len(keys.split(",")))
        self.assertAlmostEqual(o["first"][2], TABLE["magout"][0][0] + 0.06 - 0.05 - 0.002, delta=0.35)      # 앞 빈칸(0.01초)만큼 밀린 자리
        n = lambda t: [int(x) for x in t.split(":")]
        for k in ("hit", "step", "kill", "pick", "nade", "arrow", "land", "dry", "drum", "heal", "door"):      # 파일이 오면 녹음, 오기 전엔 녹음 없이도 소리가 남
            self.assertTrue(all(n(x)[0] == 0 for x in o["off"][k]), k)
            self.assertGreater(n(o["on"][k][0])[0], 0, k)
        for k in ("hit", "step", "kill", "land", "drum"):
            self.assertGreater(n(o["off"][k][0])[1], 0, k + " 이 파일 없이는 안 남")
        self.assertEqual(o["on"]["step"][2], "0:0")      # 20m 밖 발소리
        self.assertEqual(o["on"]["casing"][1], "0:0")      # 모래 위 탄피
        self.assertTrue(all(x == "0:0" for v in o["muted"].values() for x in v), o["muted"])      # 소리 끄기


if __name__ == "__main__":
    unittest.main()

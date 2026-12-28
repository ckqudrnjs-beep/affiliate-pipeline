"""12/27 BK '수류탄, 연막, 섬광탄을 사용할 때 가이드 라인이 나오는 것은 없애줘', '뛰면서 던지면 더 멀리 나가는 것 적용 되었나'.

날아갈 길 점선과 떨어질 자리 고리를 없앴다. 거리는 보는 높낮이와 내 몸 빠르기로만 정해진다:
제자리 25m · 걸으며 31m · 달리며 35~37m(가벼운 총일수록 멀리) · 뒷걸음 19m · 솟는 순간에 던지면 +4m.
"""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "playground/static/duel-app"
ISL = (D / "island.js").read_text(encoding="utf-8")
JS = r"""
globalThis.window = globalThis; require(process.argv[1] + "/island-sim.js"); const S = globalThis.ISLE_SIM, out = {};
const st = S.createMatch(5, { mode: "range", human: true }), f = st.fighters[0]; S.step(st, 1 / 60); st.pickups.forEach(p => { p.taken = true; });
const home = [f.x, f.y, f.z];
// 평평한 땅에 처음 떨어지는 자리까지의 거리(공기 저항 없음: 게임 식 그대로)
const flat = (g, gy) => { const h = g.y - gy, t = (g.vy + Math.sqrt(g.vy * g.vy + 40 * h)) / 20; return Math.hypot(g.vx, g.vz) * t; };
function thr(w, o, kind = "throw") { let best = 0;
  for (let p = 0.4; p <= 0.72; p += 0.02) { const I = f.input;
    f.x = home[0]; f.y = home[1]; f.z = home[2]; f.vx = f.vy = f.vz = 0; f.onGround = true; f.fallT = 0; f.stamina = 100; f.throwCd = 0; f.frags = f.smokes = f.flashes = 1; st.grenades.length = 0;
    f.slots = [w ? { w, tier: 0, mag: 5 } : null, null]; f.cur = 0;
    for (let i = 0; i < 60; i++) { I.mx = 0; I.mz = o.mz || 0; I.yaw = 0; I.pitch = p; I.sprint = !!o.sprint; I.jump = false; I.throw = I.smoke = I.flash = false; S.step(st, 1 / 60); st.events.length = 0; }
    if (o.jump != null) { I.jump = true; S.step(st, 1 / 60); I.jump = false; for (let i = 0; i < o.jump; i++) S.step(st, 1 / 60); st.events.length = 0; }
    I[kind] = true; S.step(st, 1 / 60); I[kind] = false; const e = st.events.find(e => e.type === "throw"); st.events.length = 0; if (!e) continue;
    best = Math.max(best, flat(e.g, home[1])); }
  return +best.toFixed(1); }
out.stand = thr("rifle", {}); out.walk = thr("rifle", { mz: -1 }); out.back = thr("rifle", { mz: 1 });
out.sprint = [null, "pistol", "rifle", "sniper", "lmg"].map(w => thr(w, { mz: -1, sprint: 1 }));
out.jump = [0, 10, 25].map(n => thr("rifle", { jump: n })); out.jumpSprint = thr("rifle", { mz: -1, sprint: 1, jump: 0 });
out.smoke = thr("rifle", {}, "smoke"); out.flash = thr("rifle", {}, "flash");
out.path = typeof S.fragPath;
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Throw(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(D)], capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr[-800:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_standing_walking_backing(self):
        self.assertAlmostEqual(self.o["stand"], 24.7, delta=0.6)
        self.assertAlmostEqual(self.o["walk"], 30.7, delta=0.8)
        self.assertAlmostEqual(self.o["back"], 19.1, delta=0.8)

    def test_running_goes_farther_lighter_gun_farthest(self):
        s = self.o["sprint"]   # 맨손 · 권총 · 소총 · 저격총 · 경기관총
        self.assertEqual(s, sorted(s, reverse=True))
        self.assertAlmostEqual(s[0], 37.5, delta=0.8)
        self.assertAlmostEqual(s[2], 36.5, delta=0.8)
        self.assertAlmostEqual(s[4], 35.3, delta=0.8)
        self.assertGreater(s[4], self.o["walk"] + 3)

    def test_jump_helps_only_while_rising(self):
        j0, j10, j25 = self.o["jump"]
        self.assertAlmostEqual(j0, 28.7, delta=0.7)       # 솟기 시작할 때 가장 멀리
        self.assertLess(j10, j0)
        self.assertLess(j25, self.o["stand"] + 1.0)      # 내려올 때는 높이만큼만(빠르기는 안 실림)
        self.assertAlmostEqual(self.o["jumpSprint"], 41.8, delta=1.0)

    def test_smoke_and_flash_fly_the_same(self):
        self.assertEqual(self.o["smoke"], self.o["stand"])
        self.assertEqual(self.o["flash"], self.o["stand"])

    def test_no_guide_line_left(self):
        for t in ("makeFragVis", "fragVis", "S.fragPath(", "fragRing", "fragDots"):
            self.assertNotIn(t, ISL, t)
        self.assertIn('id="fragaim"', (D / "island.html").read_text(encoding="utf-8"))   # 남은 초(익히기)와 처음 세 번의 도움말은 그대로

    def test_guide_says_how_far(self):
        g = (ROOT / "playground/guides/eightsome.md").read_text(encoding="utf-8")
        for t in ("25m", "31m", "35~37m", "19m"):
            self.assertIn(t, g)


if __name__ == "__main__":
    unittest.main()

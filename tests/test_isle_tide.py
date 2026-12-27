"""에잇섬 밀물전 4대4(2026-12-27, 새 맵 셋: 모래언덕 마을·절벽 계단마을·멈춘 조선소).
맵마다 시작 자리·길 점·봇 길이 서로 이어지는지, 두 편 자리가 똑같은 모양인지, 물이 정해진 때에 오르고
깊은 물에서 몸이 떠오르는지, 봇끼리 한 판이 물에 몰살되지 않고 끝나는지 본다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"
MAPS = ("dune", "cliff", "yard")

JS = r"""
const fs = require("fs"); global.window = {}; eval(fs.readFileSync(process.argv[1] + "/island-sim.js", "utf8"));
const S = window.ISLE_SIM, m = process.argv[2], out = {};
const st = S.createMatch(77, { mode: "tide4", dmap: m }), w = st.world, dm = S.duelMapOf(st), nv = w.nav;
out.mode = [st.mode, w.tide, st.fighters.length, st.teamSize];
// 길 그물: 시작 자리에서 걸어서 갈 수 있는 점
const near = (x, y, z) => { let b = -1, bd = 3; for (let i = 0; i < nv.n; i++) { if (!nv.ok[i] || Math.abs(nv.y[i] - y) > 1.1) continue; const d = Math.hypot(nv.x[i] - x, nv.z[i] - z); if (d < bd) { bd = d; b = i; } } return b; };
out.missing = dm.way.concat(...dm.lanes).filter(p => near(p[0], p[2], p[1]) < 0 && near(p[0], p[1], p[2]) < 0).length;
// 두 편 시작 자리는 거울상
const A = st.fighters.filter(f => f.team === 0), B = st.fighters.filter(f => f.team === 1);
out.mirror = A.every((a, i) => Math.abs(a.x + B[i].x) < 0.01 && Math.abs(a.z - B[i].z) < 0.01 && Math.abs(a.y - B[i].y) < 0.25);
// 처음부터 서로 보이지 않음
const sees = (a, b) => [0.6, 1.1, 1.62, 1.8].some(h => { const dx = b.x - a.x, dy = b.y + h - a.y - 1.62, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); return !S.castRay(st, a.x, a.y + 1.62, a.z, dx / d, dy / d, dz / d, d - 0.05, -1, false).hit; });
out.see = A.some(a => B.some(b => sees(a, b))); out.self = sees(A[0], A[1]) || sees(A[0], A[2]);   // self = 재는 법이 살아 있는지
// 물: 30초 간격으로 오르기만 하고, 마지막에도 양쪽에 설 땅이 남음
const L = []; for (let t = 0; t <= 150; t += 5) L.push(S.tideLevel(dm, t)); out.rise = L.every((v, i) => !i || v >= L[i - 1] - 1e-6); out.top = L[L.length - 1];
let dry = [0, 0], all = 0; for (let i = 0; i < nv.n; i++) if (nv.ok[i]) { all++; if (nv.y[i] > out.top - 0.5) dry[nv.x[i] < 0 ? 0 : 1]++; } out.dry = dry.map(v => v / all);
// 깊은 물에서는 떠오름(발이 물 위에서 1.35m 넘게 잠기지 않음), 총은 못 쏨
for (const f of st.fighters) f.isBot = false; while (st.duel.stage !== "fight") S.step(st, 1 / 60);
const lo = dm.way.reduce((a, b) => b[2] < a[2] ? b : a), f = st.fighters[0]; f.x = lo[0]; f.z = lo[1]; f.y = lo[2]; st.duel.rt = dm.tide[1][0];
let sunk = 0, shots = 0, swam = 0; for (let i = 0; i < 60 * 26; i++) { f.hp = 100; f.input.fire = f.swim; S.step(st, 1 / 60); for (const e of st.events.splice(0)) { if (e.type === "swim" && e.f === 0) swam++; if (e.type === "shot" && e.f === 0) shots++; } if (w.sea - f.y > 1.35) sunk++; }
out.swim = { sunk, shots, swam }; for (let i = 0; i < 60 * 5; i++) S.step(st, 1 / 60); out.tired = f.hp < 100;
// 물에서 뛰기를 계속 눌러도 못 쏘고 지침(12/27 시험관)
{ f.hp = 100; f.swimT = 0; f.swim = false; const c = S.duelMapOf(st).way.slice().sort((a, b) => a[2] - b[2])[0]; f.x = c[0]; f.z = c[1]; f.y = c[2]; let n = 0; for (let i = 0; i < 60 * 14; i++) { f.input.fire = true; f.input.jump = i % 30 < 15; S.step(st, 1 / 60); for (const e of st.events.splice(0)) if (e.type === "shot" && e.f === 0 && i > 90) n++; } out.jump = { n, hp: f.hp }; f.input.fire = f.input.jump = false; }
// 봇끼리 한 판
const g = S.createMatch(5, { mode: "tide4", dmap: m }), p = g.fighters[0]; p.isBot = true; p.ai = S._newAI(g.R); let tide = 0, kills = 0;
for (let n = 0; !g.over && n < 60 * 900; n++) { S.step(g, 1 / 60); for (const e of g.events.splice(0)) if (e.type === "kill" || e.type === "death") { kills++; if (e.how === "zone") tide++; } }
out.bot = { over: g.over, rounds: g.duel.rounds.length, score: g.duel.score.slice(), kills, tide };
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleTideMaps(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ps = {m: subprocess.Popen(["node", "-e", JS, str(APP), m], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for m in MAPS}
        cls.o = {}
        for m, p in ps.items():
            out, err = p.communicate(timeout=240)
            if p.returncode:
                raise AssertionError(m + err[-1500:])
            cls.o[m] = json.loads(out)

    def test_four_on_four_and_ways_reachable(self):
        for m in MAPS:
            with self.subTest(m):
                o = self.o[m]
                self.assertEqual(o["mode"], ["tide4", m, 8, 4])
                self.assertEqual(o["missing"], 0)
                self.assertTrue(o["mirror"])
                self.assertFalse(o["see"])
                self.assertTrue(o["self"])

    def test_water_rises_and_leaves_ground_for_both_sides(self):
        for m in MAPS:
            with self.subTest(m):
                o = self.o[m]
                self.assertTrue(o["rise"])
                self.assertGreater(min(o["dry"]), 0.02)
                self.assertAlmostEqual(o["dry"][0], o["dry"][1], delta=0.03)

    def test_deep_water_floats_you_and_stops_shooting(self):
        for m in MAPS:
            with self.subTest(m):
                o = self.o[m]
                self.assertEqual((o["swim"]["sunk"], o["swim"]["shots"]), (0, 0))
                self.assertGreaterEqual(o["swim"]["swam"], 1)
                self.assertTrue(o["tired"])
                self.assertEqual(o["jump"]["n"], 0)
                self.assertLess(o["jump"]["hp"], 100)

    def test_bot_match_finishes_first_to_3(self):
        for m in MAPS:
            with self.subTest(m):
                b = self.o[m]["bot"]
                self.assertTrue(b["over"])
                self.assertLessEqual(b["rounds"], 5)
                self.assertEqual(max(b["score"]), 3)


class IsleTideWiring(unittest.TestCase):
    """같이 하기 방·기록·화면 글이 새 방식을 빠뜨리지 않는지(글자로 확인)."""

    def setUp(self):
        self.t = {n: (APP / n).read_text(encoding="utf-8") for n in ("island-net.js", "island.js", "island-sim.js", "island-prog.js", "island-daily.js", "island-en.js")}

    def test_names_match_everywhere(self):
        sim = dict(re.findall(r'id: "(dune|cliff|yard)", name: "([^"]+)"', self.t["island-sim.js"]))
        net = re.search(r"TMAP_NAME = \{(.*?)\}", self.t["island-net.js"]).group(1)
        self.assertEqual({k: v for k, v in re.findall(r'(\w+): "([^"]+)"', net) if k != "rnd"}, sim)
        for v in sim.values():
            self.assertIn(f'"{v}":', self.t["island-en.js"])

    def test_room_knows_mode(self):
        n = self.t["island-net.js"]
        self.assertIn('m === "tide4"', re.search(r"const isDuelM = .*", n).group(0))
        self.assertIn("setSea(st.world", re.search(r"function guestStep\(dt\) \{(.*?)\n  \}", n, re.S).group(1))
        self.assertIn('m.mode === "tide4"', self.t["island-prog.js"])
        self.assertIn("duel|tide", self.t["island-daily.js"])

    def test_leaving_after_death_becomes_bot(self):
        n = self.t["island-net.js"]
        self.assertIn("if (f && (f.alive || st.duel)) {", n)
        self.assertIn("if ((f.alive || st.duel) && !f.isBot)", n)

    def test_what_you_see_is_what_stops_bullets(self):
        """그린 모양과 총알이 막히는 모양이 같은지(배 계단은 막혀 보이는데 지나가고, 자루 끝·나무 계단 밑은 뚫려 보이는데 막히던 것)."""
        tool = ROOT / "tools" / "isle_tide_match.mjs"
        ps = {m: subprocess.Popen(["node", str(tool), m], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for m in MAPS}
        for m, p in ps.items():
            out, err = p.communicate(timeout=120)
            self.assertEqual(p.returncode, 0, m + err[-800:])
            d = json.loads(out)
            self.assertGreater(d["rays"], 10000, m)
            self.assertLess(d["bad"], d["rays"] * 0.004, m)
            self.assertEqual([o for o in d["out"] if o["bad"] > 3 and o["bad"] / o["all"] > 0.15], [], m)

    def test_textures_have_licence(self):
        names = {re.sub(r"_[dnr]_.*", "", p.name) for p in (APP / "tex/tide").glob("*.jpg")}
        lic = (APP / "tex/tide/LICENSE.md").read_text(encoding="utf-8")
        self.assertEqual([x for x in names if f"`{x}_" not in lic], [])


if __name__ == "__main__":
    unittest.main()

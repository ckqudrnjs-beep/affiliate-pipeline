"""에잇섬 병사 움직임(2026-12-29 BK '캐릭터 모션 사실감과 부자연스러움 개선 여지 있나?')."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
JS = (APP / "island.js").read_text(encoding="utf-8")

RUN = r"""
const F = require(process.argv[1]), N = F.N, S = {};
const pose = () => { const P = new Float64Array(54), s = (i, x, y, z) => { P[i*3] = x; P[i*3+1] = y; P[i*3+2] = z; };
  s(N.hip, 0, .98, 0); s(N.neck, 0, 1.48, -.02); s(N.head, 0, 1.62, .04); s(N.back, 0, 1.3, -.22);
  for (const [a, e, h, p, k, n, t, x] of [[N.sL, N.eL, N.hL, N.pL, N.kL, N.aL, N.tL, 1], [N.sR, N.eR, N.hR, N.pR, N.kR, N.aR, N.tR, -1]]) {
    s(a, .17*x, 1.42, -.02); s(e, .26*x, 1.17, .05); s(h, .1*x, 1.2, .3); s(p, .09*x, .93, 0); s(k, .11*x, .52, .04); s(n, .12*x, .1, -.02); s(t, .13*x, .03, .11); } return P; };
const d = (p, a, b) => Math.hypot(p[a*3]-p[b*3], p[a*3+1]-p[b*3+1], p[a*3+2]-p[b*3+2]);
const go = (fps, o) => { const r = F.make(pose(), { ground: () => 0, seed: 3, ...o }); let n = 0; while (!r.done && n < fps * 5) { r.step(1 / fps); n++; } return r; };
const B = (z, o) => ({ hit: { part: "body", side: 1, x: 0, y: .03, z, k: 1.8 }, ...o });
const C = { front: B(-1), back: B(1), run: B(1, { vz: 6 }), runshot: B(-1, { vz: 6 }), head: { hit: { part: "head", side: 1, x: 0, y: .1, z: -1, k: 3 } }, leg: { vz: 5, hit: { part: "leg", side: 1, x: 0, y: .03, z: -1, k: 1.8 } }, blast: { hit: { part: "blast", side: 1, x: .7, y: .62, z: .7, k: 4 } }, none: {}, tower: B(1, { vz: 3, ground: () => -24 }) };
const P0 = pose();
const v3 = (p, a, b) => [0, 1, 2].map(k => p[b*3+k] - p[a*3+k]), ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, (u[0]*v[0] + u[1]*v[1] + u[2]*v[2]) / Math.hypot(...u) / Math.hypot(...v)))) * 57.3;
{ let sd = 1; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, J = { twist: [], neck: [], span: [], hip: [], t: [] };   // 아무렇게나 200번: 허리·목이 꺾이거나 공처럼 뭉치지 않는지
  for (let i = 0; i < 200; i++) { const a = R() * 6.28, r = go(60, { seed: i, vz: [0, 0, 3, 6][i % 4] * .8, hit: { part: ["body", "body", "head", "leg"][Math.floor(R() * 4)], side: R() < .5 ? 1 : -1, x: Math.sin(a), y: .03, z: Math.cos(a), k: 1.8 + R() * 1.4 } }), p = r.p, u = v3(p, N.hip, N.neck);
    let s = 0; for (let x = 0; x < 18; x++) for (let y = 0; y < x; y++) s = Math.max(s, d(p, x, y));
    J.twist.push(ang(v3(p, N.pR, N.pL), v3(p, N.sR, N.sL))); J.neck.push(ang(u, v3(p, N.neck, N.head))); J.span.push(-s); J.hip.push(p[1]); J.t.push(r.t); }
  globalThis.FZ = {}; for (const k in J) { J[k].sort((a, b) => a - b); FZ[k] = [J[k][189], J[k][199]]; } }
for (const k in C) { const r = go(60, C[k]), p = r.p, q = go(30, C[k]).p; const h = i => p[i*3+1] + (k === 'tower' ? 24 : 0);
  S[k] = { t: r.t, done: r.done, nan: [...p].some(Number.isNaN), z: p[N.neck*3+2], move: Math.hypot(p[0], p[2]), top: Math.max(...Object.values(N).map(h)), hands: Math.max(h(N.hL), h(N.hR)), low: Math.min(...Object.values(N).map(h)),
    bone: Math.max(...[[N.kL, N.aL], [N.kR, N.aR], [N.eL, N.hL], [N.eR, N.hR]].map(([a, b]) => Math.abs(d(p, a, b) / d(P0, a, b) - 1))), fps: Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]) }; }
console.log(JSON.stringify({ S, FZ }));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Fall(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        out = subprocess.run(["node", "-e", RUN, str(APP / "island-fall.js")], capture_output=True, text=True, timeout=60)
        assert out.returncode == 0, out.stderr
        o = json.loads(out.stdout)
        cls.r, cls.fz = o["S"], o["FZ"]

    def test_lies_down(self):
        for k, v in self.r.items():
            with self.subTest(k):
                self.assertFalse(v["nan"])
                self.assertTrue(v["done"])
                self.assertLess(v["t"], 6 if k == "tower" else 3.3)
                self.assertLess(v["top"], 0.55, "땅에 누움")
                self.assertLess(v["hands"], 0.35, "팔이 하늘로 들린 채 멎지 않음")
                self.assertGreater(v["low"], 0.0, "땅에 안 묻힘")

    def test_bones_keep_length(self):
        for k, v in self.r.items():
            self.assertLess(v["bone"], 0.06, k)

    def test_joints_stay_human(self):
        """감독관 1차(12/29): 허리가 120도 돌아가고 목이 150도 꺾인 채 멎던 것."""
        f = self.fz
        self.assertLess(f["twist"][1], 62)
        self.assertLess(f["neck"][1], 70)
        self.assertLess(f["span"][0], -1.05, "200번 가운데 95%는 몸이 펴짐")
        self.assertLess(f["hip"][0], 0.2)
        self.assertLess(f["t"][1], 3.3)

    def test_direction(self):
        self.assertLess(self.r["front"]["z"], -0.2)   # 앞에서 맞으면 뒤로
        self.assertGreater(self.r["back"]["z"], 0.2)   # 뒤에서 맞으면 앞으로
        self.assertGreater(self.r["run"]["move"], 0.8)   # 뛰던 힘
        self.assertLess(self.r["run"]["move"], 4.0)

    def test_same_on_slow_screens(self):
        for k, v in self.r.items():
            self.assertLess(v["fps"], 0.05, k)   # 초당 30장이든 60장이든 같은 모양


STAIR = RUN[:RUN.index("const C = {")] + r"""
global.window = global; require(process.argv[2]); const W = global.ISLE_SIM, w = W.createMatch(5, { noDrop: true, map: "town" }).world, X = 24.971, Z = -82.68;
let sd = 5, bad = 0, gap = 0, late = 0; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 150; i++) { const P = pose(), th = R() * 6.28, c = Math.cos(th), s = Math.sin(th), ox = X + (R() - .5) * 1.4, oz = Z + (R() - .5) * 1.4, y0 = W.groundAt(w, ox, oz, 4.55), a = R() * 6.28;
  for (let k = 0; k < 18; k++) { const x = P[k*3], z = P[k*3+2]; P[k*3] = ox + x*c + z*s; P[k*3+2] = oz - x*s + z*c; P[k*3+1] += y0 + .01; }
  const g = (x, z, y) => W.groundAt(w, x, z, y - .45), r = F.make(P, { seed: i, vx: 3 * s, vz: 3 * c, hit: { part: ["body", "head", "leg"][i % 3], side: 1, x: Math.sin(a), y: .03, z: Math.cos(a), k: 1.8 }, ground: g });
  while (!r.done && r.t < 10) r.step(1 / 60); const p = r.p; if (p[4] - p[1] > .4 || p[1] - p[4] > .4) bad++; if (p[1] - g(p[0], p[2], p[1]) > .5) gap++; if (!r.done || r.t > 9.1) late++; }
console.log(JSON.stringify([bad, gap, late]));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Stairs(unittest.TestCase):
    def test_no_one_hangs_from_a_step(self):
        """소금장터 계단에서 손이 윗단에 걸려 선 채 매달려 멎던 것(감독관 2차)."""
        out = subprocess.run(["node", "-e", STAIR, str(APP / "island-fall.js"), str(APP / "island-sim.js")], capture_output=True, text=True, timeout=90)
        self.assertEqual(out.returncode, 0, out.stderr[-800:])
        bad, gap, late = json.loads(out.stdout)
        self.assertLessEqual(bad, 2)
        self.assertLessEqual(gap, 1)
        self.assertEqual(late, 0)


class Wiring(unittest.TestCase):
    def test_feet_forget_when_unseen(self):
        """화면 밖에서 자리를 옮긴 병사가 다시 보일 때 발이 옛 자리로 끌려가 떠 보이던 것."""
        self.assertIn("if (!inView) { if (rig.unseen) rig.unseen();", JS)
        self.assertRegex(JS, r"k\.w > 0\.01 && Math\.hypot\(k\.x - x, k\.z - z\) < 0\.75")

    def test_sim_exports(self):
        """벽에 닿은 몸이 부르는 셈이 규칙 파일에서 실제로 나와야 함(빠지면 벽 옆에서 쓰러질 때 화면이 멎음)."""
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        names = set(re.findall(r"\bS0\.(\w+)\(", JS))
        self.assertTrue({"groundAt", "collidersNear", "pushOut", "topAt"} <= names)
        tail = sim[sim.rindex("const API") if "const API" in sim else len(sim) - 6000:]
        for n in names:
            self.assertRegex(tail, r"\b%s\b" % n)

    def test_no_drift(self):
        body = JS[JS.index("function pointBone(bone, G"):][:900]
        self.assertIn(".normalize()", body[body.index("bone.quaternion.copy"):])   # 이어 돌릴 때 오차가 쌓여 팔이 늘어나지 않게

    def test_file_shipped(self):
        self.assertIn("island-fall.js?v=", JS)
        tool = (APP.parents[2] / "tools" / "portal" / "isle_crazygames.py").read_text(encoding="utf-8")
        self.assertIn("island-fall.js", tool)

    def test_old_death_clip_stays_as_fallback(self):
        kill = JS[JS.index('case "kill": {'):][:1500]
        self.assertIn("playDeath", kill)


if __name__ == "__main__":
    unittest.main()

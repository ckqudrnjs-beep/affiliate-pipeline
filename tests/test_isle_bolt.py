"""에잇섬 저격총 노리쇠(12/26 BK): 손목이 꺾이지 않고, 쏜 뒤 탄피 '팅' 대신 노리쇠 '찰칵'. 바위 총알 모양 = 그린 모양(허공에 총알 자국이 남던 것)."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

APP = pathlib.Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
JS = (APP / "island.js").read_text(encoding="utf-8")
WORLD = (APP / "island-world.js").read_text(encoding="utf-8")
AUDIO = (APP / "audio.js").read_text(encoding="utf-8")

RUN = r"""
global.window = global; require(process.argv[1]); const S = global.ISLE_SIM, R = S.rng(4), out = { bad: 0, far: 0, hit: 0 };
const s = 2.4, sq = 0.7, sy = s * sq * 1.2, rot = 0.8, x = 10, y = 3, z = -6, c = { sh: S.rockShape(x, y, z, s, sq, rot) }, F = S.rockForm(c.sh[0].v);
for (let k = 0; k < 400; k++) {
  const a = R() * 6.28, d = 6, ox = x + Math.cos(a) * d, oz = z + Math.sin(a) * d, oy = y + 1 + R() * 2, tx = x + (R() - 0.5) * 3, ty = y + R() * 1.6, tz = z + (R() - 0.5) * 3;
  const l = Math.hypot(tx - ox, ty - oy, tz - oz), dx = (tx - ox) / l, dy = (ty - oy) / l, dz = (tz - oz) / l, t = S.rayShot(c, ox, oy, oz, dx, dy, dz, 20);
  if (t < 0) continue; out.hit++;
  // 그린 바위는 삼각형 320개라 매끈한 식보다 많게는 20cm 안쪽이 평평함(브라우저에서 그린 면과 비교하면 99%가 1cm 안)
  // 맞은 자리를 바위 안 좌표로 되돌려 그린 겉면(rockForm)까지 거리를 잼
  const px = ox + dx * t - x, pz = oz + dz * t - z, cr = Math.cos(rot), sr = Math.sin(rot), q = [(px * cr - pz * sr) / s, (oy + dy * t - y + 0.35 * s) / sy - 0.35, (px * sr + pz * cr) / s];
  if (q[1] < -0.28) continue; const r = Math.hypot(...q), gap = Math.abs(r - F.f(q[0] / r, q[1] / r, q[2] / r)) * s; if (gap > 0.26) out.bad++; out.sum = (out.sum || 0) + gap; out.far = Math.max(out.far, gap);
}
console.log(JSON.stringify(out));
"""


class Bolt(unittest.TestCase):
    def test_wrist(self):
        self.assertLessEqual(float(re.search(r"BOLT_WR = ([\d.]+)", JS).group(1)), 0.35)
        self.assertEqual(JS.count("R.wr = BOLT_WR"), 2)   # 한 발마다 + 장전

    def test_sound(self):
        self.assertIn('W.cycle === "bolt" && A.boltIsle ? "sniperIsle" : W.audio', JS)
        self.assertNotIn('A.casing(W.cycle === "pump" ? "shell" : "brass"', JS)
        self.assertEqual(len(re.findall(r"\[0\.\d+, [0-3]\]", re.search(r"BOLT_CUE = (.*);", JS).group(1))), 4)
        self.assertIn("boltIsle: playBolt", AUDIO)
        self.assertRegex(AUDIO, r'sniper: +\{[^\n]*"clunk"')   # 네온 듀얼 저격 소리는 그대로

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_rock_same_as_drawn(self):
        self.assertIn("ISLE_SIM.rockForm(seed - 31).f", WORLD)
        self.assertEqual(WORLD.count("ISLE_SIM.rockVar(p.x, p.z) === v"), 2)   # 낮은 화질도 같은 두 모양
        o = json.loads(subprocess.run(["node", "-e", RUN, str(APP / "island-sim.js")], capture_output=True, text=True, check=True).stdout)
        self.assertGreater(o["hit"], 150)
        self.assertEqual(o["bad"], 0, o)
        self.assertLess(o["sum"] / o["hit"], 0.06, o)   # 옛 타원체는 가운데값만 0.14


    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_every_rock_has_its_shape(self):   # 12/26 감독관: 바위 굴 기둥이 원기둥이라 허공에서 총알이 막히던 것
        run = """global.window = global; require(process.argv[1]); const S = global.ISLE_SIM; let bad = 0, cave = 0;
for (let k = 1; k <= 6; k++) for (const c of S.createMatch(k, { mode: "ffa" }).world.colliders) if (c.tag === "rock") { if (!c.sh) bad++; else if (c.sh.length && c.sh[0].v > 1) cave++; }
let eye = 0, seen = 0;   // 뒤 바위 속에 눈이 들어가는 자리(몸 반지름 0.36)
for (let k = 1; k <= 6; k++) { const w = S.createMatch(k, { mode: "ffa" }).world, R = w.colliders.filter(c => c.tag === "rock" && c.sh && c.sh.length && c.sh[0].v === 18)[0]; if (!R) continue; const e = R.sh[0];
  for (let x = -6; x <= 6; x += 0.2) for (let z = -5; z <= 5; z += 0.2) { const X = e.x + x, Z = e.z + z, y = S.heightAt(w, X, Z) + 1.62; if (S.rayShot(R, X, y, Z, 1, 0, 0, 0.01) !== 0) continue; seen++; if (!w.colliders.some(c => c.tag === "rock" && c.t === "cyl" && !c.nm && Math.hypot(c.x - X, c.z - Z) < c.r + 0.36)) eye++; } }
console.log(JSON.stringify([bad, cave, eye, seen]));"""
        r = subprocess.run(["node", "-e", run, str(APP / "island-sim.js")], capture_output=True, text=True, timeout=120)
        bad, cave, eye, seen = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(bad, 0)
        self.assertGreater(cave, 0)
        self.assertEqual(cave % 5, 0)
        self.assertGreater(seen, 100)
        self.assertEqual(eye, 0)
        for a in ("scale.set(2.2, 4.5, 2.2); r.position.set(fx * s * 3.4, -0.7", "scale.set(5.8, 1.8, 3.2)", "scale.set(4, 2.4, 3.5)", "scale.set(4.5, 5.8, 3)", "far ? 1 : 3"):
            self.assertIn(a, WORLD)   # 그림 수치를 바꾸면 island-sim.js caveRock 도 같이

if __name__ == "__main__":
    unittest.main()

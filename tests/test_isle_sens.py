"""에잇섬 폰 감도: 설정 창을 넘기다가 감도가 바뀌지 않게, 자이로가 폰을 똑바로 세워도 안 튀게 (12/25 테스터 보고)."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

JS = Path(__file__).resolve().parents[1] / "playground/static/duel-app/island.js"


class Sens(unittest.TestCase):
    def setUp(self):
        self.js = JS.read_text(encoding="utf-8")

    def test_vertical_swipe_restores_value(self):
        self.assertIn("else rgBack();", self.js)
        self.assertIn("if (rg && rg.v && rg.el === e.target) { e.target.value = rg.val; return; }", self.js)

    def test_reset_button_is_at_the_top_once(self):
        self.assertEqual(self.js.count('data-reset="1"'), 1)
        self.assertRegex(self.js, r'<h3>설정<span class="h3b"><button data-reset="1">')

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_gyro_look_has_no_jump_when_upright(self):
        fn = re.search(r"  function gyroLook\(a, b, g\) \{.*?\n  \}\n", self.js, re.S).group(0)
        # 가로로 든 폰을 -80도에서 +80도까지 올림: 똑바로 서는 곳에서 센서 각도는 (100,0,-90) → (280,180,90) 으로 뒤집힘
        run = fn + """
const o = []; for (let e = -80; e <= 80; e += 2) o.push(e <= 0 ? gyroLook(100, 0, -90 - e) : gyroLook(280, 180, 90 - e));
console.log(JSON.stringify([o, gyroLook(100, 0, -60), gyroLook(120, 0, -60)]));"""
        out, a, b = json.loads(subprocess.run(["node", "-e", run], capture_output=True, text=True, check=True).stdout)
        steps = [q[1] - p[1] for p, q in zip(out, out[1:])]
        self.assertTrue(all(abs(abs(s) - 2) < 1e-6 for s in steps), steps)
        self.assertTrue(all(s * steps[0] > 0 for s in steps))
        self.assertLess(max(abs(p[0] - out[0][0]) for p in out), 1e-6)
        self.assertAlmostEqual((b[0] - a[0]) % 360, 20, places=6)


if __name__ == "__main__":
    unittest.main()

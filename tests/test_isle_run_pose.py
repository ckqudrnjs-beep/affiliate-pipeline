"""에잇섬 뛰는 자세(2026-12-25 BK '뛸 때 보조무기가 비틀어진다 · 주무기도 그렇다', '저격총은 뒤로 걸고 다니다가 장전·조준할 때 앞으로')."""
import re
import unittest
from pathlib import Path

JS = (Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app" / "island.js").read_text(encoding="utf-8")


class RunPose(unittest.TestCase):
    def test_no_twist(self):
        rows = re.findall(r"\[([-\d., ]+)\]", re.search(r"const RUN_POSE = \[(.*)\];", JS).group(1))
        self.assertEqual(len(rows), 2)   # 주무기, 권총
        for r in rows:
            v = [float(x) for x in r.strip("[]").split(",")]
            self.assertLessEqual(abs(v[4]), 0.03, "옆으로 꺾임은 2도 안 (12/26 BK: 6도도 왼쪽으로 꺾여 보임)")
            self.assertLessEqual(abs(v[5]), 0.04, "비스듬히 기울임은 2도 안")
        self.assertNotIn("sprintK", JS)   # 한 번에 꺾던 옛 길

    def test_eased(self):
        self.assertRegex(JS, r"runK \+= \(want - runK\) \* \(1 - Math\.exp\(-dt")

    def test_sniper_comes_forward(self):
        ok = re.search(r"const slingOk = f => (.*);", JS).group(1)
        for k in ("f.sprint", "!f.ads", "!(f.reloadT > 0)", "!(f.healT > 0)", "f.input.fire"):
            self.assertIn(k, ok)
        shot = JS[JS.index('case "shot": {'):][:500]
        self.assertIn("setViewModel(e.w)", shot)   # 멘 채 쏘면 그 순간 앞으로


if __name__ == "__main__":
    unittest.main()

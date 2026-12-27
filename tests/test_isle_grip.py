"""에잇섬 1인칭 왼손(island.js LEFT_GRIP, 2026-12-22): 긴 총마다 표면에 맞춘 값이 있는지, 사람 손이 할 수 있는 각도인지."""
import json
import math
import re
import unittest
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
SHORT = {"fist", "pistol", "revolver", "autopistol", "bow", "oar"}   # 두 손으로 감싸는 권총류와 활·노는 따로 잡음


class LeftGrip(unittest.TestCase):
    def setUp(self):
        js = (APP / "island.js").read_text(encoding="utf-8")
        body = re.search(r"const LEFT_GRIP = \{\n(.*?)\n  \};", js, re.S).group(1)
        self.grip = {m.group(1): json.loads(re.sub(r"(\w+):", r'"\1":', m.group(2)))
                     for m in re.finditer(r"^    (\w+): (\{.*\}),$", body, re.M)}

    def test_every_long_gun_has_its_own_grip(self):
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        guns = set(re.findall(r'^    (\w+): +\{ id: "\1", name:', sim.split("const WEAPONS = {")[1].split("const THROW")[0], re.M))
        self.assertEqual(set(self.grip), guns - SHORT)

    def test_hand_is_possible(self):
        for gun, g in self.grip.items():
            with self.subTest(gun=gun):
                self.assertEqual([len(j) for j in g["f"]], [3, 3, 3, 3])
                self.assertTrue(all(-0.4 <= a <= 1.75 for j in g["f"] for a in j))
                for k in ("al", "pa"):
                    self.assertAlmostEqual(math.hypot(*g[k]), 1, places=2)
                self.assertAlmostEqual(sum(a * b for a, b in zip(g["al"], g["pa"])), 0, places=2)   # 손가락 방향과 손바닥은 직각


if __name__ == "__main__":
    unittest.main()

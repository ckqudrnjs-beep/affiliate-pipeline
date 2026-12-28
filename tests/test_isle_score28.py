"""에잇섬 12/28 다시 채점에서 깎인 곳이 되돌아오지 않게 지킴(그림 값)."""
import re
import unittest
from pathlib import Path

APP = Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"


def read(name):
    return (APP / name).read_text(encoding="utf-8")


class Score28Test(unittest.TestCase):
    def test_backlit_soldier_fill_only_on_dark_faces(self):
        js = read("island.js")
        glsl = js[js.index("const RIM_GLSL"):].split("\n", 1)[0]
        self.assertIn("1.0 - smoothstep(0.0, 0.11,", glsl)
        self.assertIn("uRimC / max(uRimC.g, 0.01)", glsl)  # 날씨 배수를 곱하면 비·새벽에 병사가 스스로 빛남

    def test_yard_ground_is_grass_with_texture(self):
        sim = read("island-sim.js")
        yard = sim[sim.index('id: "yard"'):][:900]
        self.assertIn("grass: 1", yard)
        self.assertIn("gnd_grass_c_512.jpg", read("island-tide.js"))
        self.assertTrue((APP / "tex" / "gnd_grass_c_512.jpg").exists())

    def test_kill_text_has_no_band(self):
        rule = re.search(r"#center-msg\.kill\s*\{([^}]*)\}", read("island.css"))
        self.assertIsNotNone(rule)
        self.assertIn("background: none", rule.group(1))

    def test_phone_smooth_edges_only_when_player_picks_high(self):
        js = read("island.js")
        self.assertIn('if (Q.mode === "high" && (navigator.hardwareConcurrency || 0) >= 8 && (navigator.deviceMemory || 0) >= 4) return 1;', js)
        self.assertIn("AA_PHONE && AA_PHONE !== 1 ? 5 : 4", js)


if __name__ == "__main__":
    unittest.main()

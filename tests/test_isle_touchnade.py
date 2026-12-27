"""12/27 휴대폰에서 섬광탄이 안 던져지던 고장: 던지기·연막·섬광 단추는 모두 손을 뗐을 때(touchend) 던지는 처리가 있어야 하고,
화면이 빠른 기기에서 계산 칸이 0인 화면을 만나도 누른 것이 사라지면 안 된다."""
import re
import unittest
from pathlib import Path

JS = (Path(__file__).resolve().parents[1] / "playground/static/duel-app/island.js").read_text(encoding="utf-8")


class TouchNade(unittest.TestCase):
    def test_every_throw_button_releases(self):
        m = re.search(r'for \(const k of \[("smoke", "flash")\]\) \{(.*?)\n      \} \}', JS, re.S)
        self.assertTrue(m, "연막·섬광 단추를 같은 길로 묶은 곳이 없음")
        for ev in ("touchstart", "touchend", "touchcancel"):
            self.assertIn(f'b.addEventListener("{ev}"', m.group(2))

    def test_request_survives_empty_step(self):
        line = next(x for x in JS.splitlines() if "if (i.smoke) smokeReq = true;" in x)
        self.assertIn("if (i.flash) flashReq = true;", line)


if __name__ == "__main__":
    unittest.main()

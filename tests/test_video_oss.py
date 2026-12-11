import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("raksil_hook", pathlib.Path("tools/video-oss/raksil_hook.py"))
rh = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rh)


class BeatsTest(unittest.TestCase):
    def test_streak_and_miss_use_real_numbers(self):
        tl = [{"f": i * 15, "combo": c, "floors": i} for i, c in enumerate([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 1, 2])]
        beats, punches, miss = rh.beats_from(tl, rh.GAMES["tower"], 8.0)
        self.assertEqual(miss, 6.5)
        texts = [b["text"] for b in beats]
        self.assertIn("아…", texts)
        self.assertIn("12연속에서 끝", texts)
        self.assertTrue(all(b["t"] > 2.3 for b in beats))  # 훅과 안 겹침
        self.assertEqual(len(punches), len([b for b in beats if not b.get("soft") and "끝" not in b["text"]]))

    def test_no_miss(self):
        tl = [{"f": i * 15, "combo": i, "floors": i} for i, _ in enumerate(range(12))]
        _, _, miss = rh.beats_from(tl, rh.GAMES["tower"], 6.0)
        self.assertIsNone(miss)


spec2 = importlib.util.spec_from_file_location("raksil_play", pathlib.Path("tools/video-oss/raksil_play.py"))
rp = importlib.util.module_from_spec(spec2)
spec2.loader.exec_module(rp)


class PlayTest(unittest.TestCase):
    def test_stats_are_real_values_in_window(self):
        tl = [{"f": 0, "floors": 0, "combo": 0}, {"f": 30, "floors": 3, "combo": 3}, {"f": 90, "floors": 5, "combo": 0}]
        st = rp.stats_for("tower", tl, 0.5, 5)
        self.assertEqual(st, [{"t": 0.5, "text": "3층 · 퍼펙트 ×3"}, {"t": 2.5, "text": "5층"}])

    @unittest.skipUnless(importlib.util.find_spec("numpy"), "numpy 없음")
    def test_mouth_closed_in_silence(self):
        import numpy as np
        sr = rp.SR
        buf = np.zeros(sr * 2, dtype=np.float32)
        buf[sr:] = 0.5 * np.sin(2 * np.pi * 200 * np.arange(sr) / sr)
        op, rd = rp.mouth_track(buf, 60)
        self.assertEqual(max(op[:28]), 0)
        self.assertGreater(max(op[32:]), 0.5)


if __name__ == "__main__":
    unittest.main()

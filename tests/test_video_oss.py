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


if __name__ == "__main__":
    unittest.main()

"""쇼츠 올리기 전 점검표 (pipeline.shorts_check) — BK 12/10 '쇼츠 시청자 이탈이 없게' 기획안. 판정·로그 읽기만(영상 없이)."""
import importlib.util
import shutil
import unittest

from pipeline import shorts_check as c

NEED_RENDER = unittest.skipUnless(importlib.util.find_spec("numpy") and importlib.util.find_spec("PIL") and shutil.which("ffmpeg"),
                                  "numpy·PIL·ffmpeg 없음")


class Judge(unittest.TestCase):
    def test_pass(self):
        r = c.judge(13.0, [], 0.0, 0.05)
        self.assertTrue(r["ok"]); self.assertEqual(r["fails"], [])

    def test_too_long_blocks(self):
        r = c.judge(30.0, [], 0.0, 0.05)
        self.assertFalse(r["ok"]); self.assertIn("length", r["fails"])

    def test_warnings_do_not_block(self):
        r = c.judge(14.0, [2.6], 1.2, 0.4)
        self.assertTrue(r["ok"])
        self.assertEqual(set(r["fails"]), {"no_freeze", "sound_start", "seam"})

    def test_logs(self):
        log = "[freezedetect] lavfi.freezedetect.freeze_duration: 2.5\n[silencedetect] silence_start: 0\n[silencedetect] silence_end: 0.8 | silence_duration: 0.8"
        self.assertEqual(c.freezes(log), [2.5])
        self.assertEqual(c.first_sound(log, 10.0), 0.8)
        self.assertEqual(c.first_sound("", 10.0), 0.0)


@NEED_RENDER
class Real(unittest.TestCase):
    def test_loop_clip(self):
        import subprocess, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp()); f = d / "t.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=s=180x320:r=30:d=3", "-f", "lavfi",
                        "-i", "sine=f=440:d=3", "-shortest", "-pix_fmt", "yuv420p", str(f)], check=True)
        r = c.check(f)
        self.assertTrue(r["ok"]); self.assertAlmostEqual(r["secs"], 3.0, delta=0.2)

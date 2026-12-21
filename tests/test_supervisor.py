import importlib.util
import pathlib
import shutil
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("supervisor_frames", ROOT / "tools" / "supervisor_frames.py")
sf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sf)

NEED_FFMPEG = unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe") and importlib.util.find_spec("PIL"), "ffmpeg·PIL 없음")


class Points(unittest.TestCase):
    def test_short_video_keeps_first_three_seconds_and_end(self):
        pts = sf.points(12.0)
        for t in (0.0, 0.5, 1.0, 2.0, 3.0, 6.0, 11.5, 11.95):
            self.assertIn(t, pts)

    def test_points_never_past_end(self):
        self.assertTrue(all(t < 1.2 for t in sf.points(1.2)))


class AgentFile(unittest.TestCase):
    def test_supervisor_agent_has_checklists(self):
        text = (ROOT / ".claude" / "agents" / "supervisor.md").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("---\nname: supervisor\n"))
        for must in ("### A. 쇼츠", "### B. 롱폼", "### C. 게임 수정", "### D. 사이트", "감독관 판정:", "3회"):
            self.assertIn(must, text)

    def test_game_critic_agent_and_loop_doc(self):
        text = (ROOT / ".claude" / "agents" / "game-critic.md").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("---\nname: game-critic\n"))
        for must in ("직접 플레이", "모든 모드", "블라인드", "게임 비평:"):
            self.assertIn(must, text)
        self.assertIn("## 8. 만드는 동안 항목마다", (ROOT / "docs" / "GAME_QUALITY.md").read_text(encoding="utf-8"))
        for f in ("AGENTS.md", "docs/DIRECTION.md", "docs/SKY_AGENT_GUIDE.md"):
            self.assertIn("game-critic", (ROOT / f).read_text(encoding="utf-8"))

    def test_expert_prompts_doc(self):
        text = (ROOT / "docs" / "EXPERT_PROMPTS.md").read_text(encoding="utf-8")
        for must in ("Claude-of-Duty", "golden-line", "papercraft", "codex-plugin-cc", "### 4-1.", "### 4-3. 회귀 판정관", "### 4-5. 주인 결정 블록"):
            self.assertIn(must, text)
        for f in ("AGENTS.md", "docs/DIRECTION.md", "docs/GAME_QUALITY.md"):
            self.assertIn("EXPERT_PROMPTS.md", (ROOT / f).read_text(encoding="utf-8"))

    def test_rule_in_agents_and_direction(self):
        self.assertIn("감독관", (ROOT / "AGENTS.md").read_text(encoding="utf-8"))
        self.assertIn("감독관", (ROOT / "docs" / "DIRECTION.md").read_text(encoding="utf-8"))


@NEED_FFMPEG
class Frames(unittest.TestCase):
    def test_extracts_frames_sheets_and_check(self):
        with tempfile.TemporaryDirectory() as d:
            vid = pathlib.Path(d) / "v.mp4"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc=size=360x640:rate=30:duration=5",
                            "-f", "lavfi", "-i", "sine=frequency=440:duration=5", "-shortest", "-pix_fmt", "yuv420p", str(vid)],
                           check=True)
            rep = sf.run(vid, pathlib.Path(d) / "out")
            self.assertAlmostEqual(rep["secs"], 5.0, delta=0.2)
            for name in ("sheet_start.jpg", "sheet_all.jpg", "seam.jpg", "f_000.0s.jpg"):
                self.assertIn(name, rep["frames"])
            self.assertIn("shorts_check", rep)
            self.assertTrue((pathlib.Path(d) / "out" / "check.json").exists())


if __name__ == "__main__":
    unittest.main()

"""바람한수(12/27): 규칙 네 가지가 게임 파일에서 그대로 도는지, 소개 글에 뺀 규칙이 남지 않았는지."""
import json
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGE = ROOT / "playground" / "games" / "baramhansu"
APP = ROOT / "playground" / "static" / "baram-app" / "index.html"


class Baramhansu(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_rules(self):
        r = subprocess.run(["node", str(ROOT / "tools" / "baram_sim.js"), "check"], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_daily_puzzles(self):
        """오늘의 한 수: 날마다 셋(한 수·두 수·세 수), 문제마다 첫 수 답이 하나뿐이고 정한 수 안에 풀린다."""
        bank = json.loads((APP.parent / "puzzles.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(bank), 180)
        flat = [q for day in bank for q in day]
        self.assertEqual(len(flat), len(set(flat)))
        self.assertTrue(all([q[0] for q in day] == ["1", "2", "3"] for day in bank))
        r = subprocess.run(["node", str(ROOT / "tools" / "baram_puzzle.js"), "check"], capture_output=True, text=True, timeout=300)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_daily_score_limit_matches_server(self):
        app = APP.read_text(encoding="utf-8")
        self.assertIn("DAYPT = 1000", app)
        self.assertIn("Math.max(0, 200 - Math.floor(q.el / 1000))", app)
        self.assertIn("baramhansu: 3600", (ROOT / "playground" / "functions" / "api" / "score.js").read_text(encoding="utf-8"))

    def test_no_removed_rules_in_text(self):
        text = "".join((PAGE / n).read_text(encoding="utf-8") for n in ("body.html", "meta.json"))
        for word in ("바람돌", "맞부딪", "몰래", "돌풍", "숨김", "큰바람"):
            self.assertNotIn(word, text)

    def test_app_hooks_for_page(self):
        app, page = APP.read_text(encoding="utf-8"), (PAGE / "game.js").read_text(encoding="utf-8")
        self.assertIn("inMatch", app)
        self.assertIn("window.__pgBusy", page)
        for hook in ("mode: ()", "again: ()"):
            self.assertIn(hook, app)


if __name__ == "__main__":
    unittest.main()

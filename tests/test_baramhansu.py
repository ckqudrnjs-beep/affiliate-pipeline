"""바람한수(12/27): 규칙 네 가지가 게임 파일에서 그대로 도는지, 소개 글에 뺀 규칙이 남지 않았는지."""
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

    def test_no_removed_rules_in_text(self):
        text = "".join((PAGE / n).read_text(encoding="utf-8") for n in ("body.html", "meta.json"))
        for word in ("바람돌", "맞부딪", "몰래", "돌풍", "숨김", "큰바람"):
            self.assertNotIn(word, text)

    def test_app_hooks_for_page(self):
        app, page = APP.read_text(encoding="utf-8"), (PAGE / "game.js").read_text(encoding="utf-8")
        self.assertIn("inMatch", app)
        self.assertIn("window.__pgBusy", page)


if __name__ == "__main__":
    unittest.main()

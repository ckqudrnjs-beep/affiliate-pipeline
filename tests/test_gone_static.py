"""돈삼촌의 지운 주소는 서버 함수 없이 404.html 로 답한다 (BK 2027-01-01, Cloudflare 무료 한도)."""
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from pipeline import site


class GoneStaticTest(unittest.TestCase):
    def test_no_worker_and_dead_links_removed(self):
        with tempfile.TemporaryDirectory() as d:
            o = pathlib.Path(d)
            (o / "a.html").write_text('<p><a href="/p/x">물건</a> <a href="/news/n1">소식</a> <a href="/guide">글</a></p>', encoding="utf-8")
            site.write_gone(o, ["n1"], hubs=True)
            self.assertEqual((o / "a.html").read_text(encoding="utf-8"), '<p>물건 소식 <a href="/guide">글</a></p>')
            self.assertFalse((o / "_worker.js").exists() or (o / "_routes.json").exists())
            self.assertIn("noindex", (o / "404.html").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()

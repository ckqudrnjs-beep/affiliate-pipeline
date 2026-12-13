"""5락실 서비스 종료 게임 공지 (BK 2026-12-13).

옛 주소가 404 가 되지 않게 공지 페이지만 남기고, 검색·광고·목록·서버 점수에서는 빠져야 한다.
"""
import importlib.util
import re
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("pg_build_notice", ROOT / "playground" / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)


def links(html: str) -> set[str]:
    return set(re.findall(r'href="(/(?:games|guide)/[\w-]+)"', html))


class RetiredTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name)
        pg.build(cls.out, upto=date(2026, 12, 13))

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def read(self, rel: str) -> str:
        return (self.out / rel).read_text(encoding="utf-8")

    def test_files_are_gone(self):
        pgdir = ROOT / "playground"
        for slug in pg.RETIRED:
            self.assertFalse((pgdir / "games" / slug).exists(), slug)
            self.assertFalse((pgdir / "guides" / f"{slug}.md").exists(), slug)
            self.assertFalse(any(d["g"] == slug for d in pg.GAME_ITEMS + pg.DESIGNS + pg.THEMES), slug)
            self.assertNotIn(slug, pg.DESIGN_GAMES)

    def test_old_addresses_show_notice_only(self):
        for slug, name in pg.RETIRED.items():
            for path in (f"games/{slug}.html", f"guide/{slug}.html"):
                html = self.read(path)
                self.assertIn(f"{name}{pg.josa(name)} 서비스를 종료했어요", html, path)
                self.assertIn('<a class="btn" href="/">', html, path)
                self.assertIn('<meta name="robots" content="noindex', html, path)
                self.assertNotIn("adsbygoogle", html, path)
                self.assertNotIn('class="ad"', html, path)
                self.assertNotIn("VideoGame", html, path)
                self.assertNotIn("<canvas", html, path)

    def test_josa(self):
        self.assertEqual([pg.josa(n) for n in ("봉투 꽉!", "한 상 콤보", "동전탑", "네온 사격장")], ["은", "는", "은", "은"])

    def test_not_in_sitemap_feed_or_lists(self):
        sm, feed = self.read("sitemap.xml"), self.read("feed.xml")
        for slug, name in pg.RETIRED.items():
            self.assertNotIn(f"/games/{slug}<", sm)
            self.assertNotIn(f"/guide/{slug}<", sm)
            self.assertNotIn(f"/guide/{slug}<", feed)
            for page in ("index.html", "games.html", "guide.html", "rank.html", "about.html", "bonus.html"):
                html = self.read(page)
                self.assertNotIn(name, html, f"{page}: {name}")
                self.assertNotIn(f"/games/{slug}\"", html, f"{page}: {slug}")

    def test_no_page_links_to_retired(self):
        gone = {f"/{k}/{s}" for s in pg.RETIRED for k in ("games", "guide")}
        for f in self.out.rglob("*.html"):
            bad = links(f.read_text(encoding="utf-8")) & gone
            self.assertFalse(bad, f"{f.relative_to(self.out)} → {bad}")

    def test_server_rejects_scores(self):
        js = (ROOT / "playground" / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        mx = re.search(r"const MAX = \{(.*?)\};", js, re.S).group(1)
        for slug in pg.RETIRED:
            self.assertNotRegex(mx, rf"\b{slug}:")
        self.assertIn("!(game in MAX)", js)  # MAX 에 없는 게임은 400


if __name__ == "__main__":
    unittest.main()

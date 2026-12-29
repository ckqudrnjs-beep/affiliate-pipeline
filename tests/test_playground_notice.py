"""5락실 서비스 종료 게임 공지 + 잠시 내린 게임(meta.json "down") 공지 (BK 2026-12-13).

옛 주소가 404 가 되지 않게 공지 페이지만 남기고, 검색·광고·목록·서버 점수에서는 빠져야 한다.
down 시험은 지금 어떤 게임이 내려가 있는지와 상관없이 돌게, 멀쩡한 게임 하나(tower)를 시험 안에서만 내려 본다.
"""
import importlib.util
import json
import os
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
                self.assertIn(f'<a class="btn" href="{pg.RETIRED_TO[slug][1] if slug in pg.RETIRED_TO else "/"}">', html, path)
                self.assertIn('<meta name="robots" content="noindex', html, path)
                self.assertNotIn("adsbygoogle", html, path)
                self.assertNotIn('class="ad"', html, path)
                self.assertNotIn("VideoGame", html, path)
                self.assertNotIn("<canvas", html, path)

    def test_duel_goes_to_eightsome(self):
        # BK 2026-12-26 '내리고 에잇섬 연습장 만들기': 본체 폴더는 에잇섬이 쓰니 남기고, 듀얼 본체 주소만 안내로 넘긴다
        self.assertIn('href="/games/eightsome"', self.read("games/duel.html"))
        app = self.read("duel-app/index.html")
        self.assertIn('top.location.replace("/games/duel")', app)
        self.assertLess(len(app), 1000)
        self.assertTrue((self.out / "duel-app/island.html").exists())
        for rel in ("index.html", "games.html", "sitemap.xml", "guide.html", "bonus.html"):
            self.assertNotIn("/games/duel", self.read(rel), rel)

    def test_teotbat_is_gone_for_testers_too(self):
        # BK 2026-12-29 '우선 보이지는 않게 해주세요 테스터에게도': 테스터 칸은 켜져도 이름·주소가 없어야 하고, 본체 파일도 사이트에 없어야 한다
        self.assertEqual(sorted(str(f.relative_to(self.out)) for f in self.out.rglob("*teotbat*")), ["games/teotbat.html", "guide/teotbat.html"])
        for f in self.out.rglob("*.html"):
            if f.name != "teotbat.html":
                html = f.read_text(encoding="utf-8")
                self.assertNotIn("할머니 텃밭", html, f.name)
                self.assertNotIn("teotbat", html, f.name)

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
                self.assertNotIn(name, re.sub(r"<script.*?</script>", "", html, flags=re.S), f"{page}: {name}")  # 코인을 돌려줄 때 뜨는 알림 글(스크립트 안)은 뺀다
                self.assertNotIn(f"/games/{slug}\"", html, f"{page}: {slug}")

    def test_no_page_links_to_retired(self):
        gone = {f"/{k}/{s}" for s in pg.RETIRED for k in ("games", "guide")}
        for f in self.out.rglob("*.html"):
            bad = links(f.read_text(encoding="utf-8")) & gone
            self.assertFalse(bad, f"{f.relative_to(self.out)} → {bad}")

    def test_no_live_link_to_down_games(self):
        """지금 내려가 있는 게임(meta.json "down")으로 가는 링크·이름이 다른 페이지(손으로 쓴 공략 본문 포함)에 남아 있지 않다."""
        downs = {} if pg.show_down() else {g["slug"]: g["name"] for g in pg.load_games() if g.get("down")}
        gone = {f"/{k}/{s}" for s in downs for k in ("games", "guide")}
        for f in self.out.rglob("*.html"):
            bad = links(f.read_text(encoding="utf-8")) & gone
            self.assertFalse(bad, f"{f.relative_to(self.out)} → {bad}")
        sm = self.read("sitemap.xml")
        for slug, name in downs.items():
            self.assertNotIn(f"/games/{slug}<", sm)
            self.assertIn(pg.DOWN_TEXT, self.read(f"games/{slug}.html"))
            for page in ("index.html", "games.html", "guide.html", "rank.html", "about.html"):
                self.assertNotIn(name, self.read(page), f"{page}: {name}")

    def test_server_rejects_scores(self):
        js = (ROOT / "playground" / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        mx = re.search(r"const MAX = \{(.*?)\};", js, re.S).group(1)
        for slug in pg.RETIRED:
            self.assertNotRegex(mx, rf"\b{slug}:")
        self.assertIn("!(game in MAX)", js)  # MAX 에 없는 게임은 400


class DownTest(unittest.TestCase):
    """meta.json "down": true → 공지만, 목록·순위·공략·사이트맵·상점에서 빠짐. PG_SHOW_DOWN=1 이면 무시."""
    SLUG = "tower"  # 순위·공략·스킨·업적이 모두 있고, 손으로 쓴 안내 문구에는 이름이 안 나오는 게임

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.down, cls.show = Path(cls.tmp.name) / "down", Path(cls.tmp.name) / "show"
        real, old = pg.load_games, os.environ.pop("PG_SHOW_DOWN", None)

        def fake():
            gs = real()
            for g in gs:
                if g["slug"] == cls.SLUG:
                    g["down"] = True
            return gs
        pg.load_games = fake
        try:
            cls.game = next(g for g in fake() if g["slug"] == cls.SLUG)
            pg.build(cls.down, upto=date(2026, 12, 13))
            os.environ["PG_SHOW_DOWN"] = "1"
            pg.build(cls.show, upto=date(2026, 12, 13))
        finally:
            pg.load_games = real
            os.environ.pop("PG_SHOW_DOWN", None)
            if old is not None:
                os.environ["PG_SHOW_DOWN"] = old
            pg.DOWN_NOW.clear()

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_notice_instead_of_game(self):
        name = self.game["name"]
        for path in (f"games/{self.SLUG}.html", f"guide/{self.SLUG}.html"):
            html = (self.down / path).read_text(encoding="utf-8")
            self.assertIn(pg.DOWN_TEXT, html, path)
            self.assertIn(f"{name}{pg.josa(name)} 잠시 쉬어요", html, path)
            self.assertIn('<a class="btn" href="/">', html, path)
            self.assertIn('<meta name="robots" content="noindex', html, path)
            self.assertNotIn("adsbygoogle", html, path)
            self.assertNotIn("VideoGame", html, path)
            self.assertNotIn("rankbox", html, path)

    def test_removed_from_lists_rank_sitemap_shop(self):
        name = self.game["name"]
        self.assertNotIn(f"/games/{self.SLUG}<", (self.down / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertNotIn(f"/guide/{self.SLUG}<", (self.down / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertNotIn(f"/guide/{self.SLUG}<", (self.down / "feed.xml").read_text(encoding="utf-8"))
        for page in ("index.html", "games.html", "guide.html", "rank.html", "about.html", "bonus.html", "profile.html"):
            html = (self.down / page).read_text(encoding="utf-8")
            self.assertNotIn(name, html, page)
            self.assertNotIn(f'"g": "{self.SLUG}"', html, page)  # 상점 자료(GITEMS)에서도 빠짐
        gone = {f"/games/{self.SLUG}", f"/guide/{self.SLUG}"}
        for f in self.down.rglob("*.html"):
            if f.parent.name == "guide":  # 손으로 쓴 공략 본문의 링크는 아래 RetiredTest.test_no_live_link_to_down_games 가 실제 상태로 본다
                continue
            self.assertFalse(links(f.read_text(encoding="utf-8")) & gone, str(f.relative_to(self.down)))

    def test_other_games_untouched(self):
        for slug in ("spot", "dodge"):
            html = (self.down / "games" / f"{slug}.html").read_text(encoding="utf-8")
            self.assertIn("VideoGame", html)
            self.assertNotIn(pg.DOWN_TEXT, html)
            self.assertNotIn(self.game["name"], html)

    def test_show_down_env_builds_real_game(self):
        html = (self.show / "games" / f"{self.SLUG}.html").read_text(encoding="utf-8")
        self.assertIn("VideoGame", html)
        self.assertIn("rankbox", html)
        self.assertNotIn(pg.DOWN_TEXT, html)
        self.assertIn(f"/games/{self.SLUG}<", (self.show / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertIn(self.game["name"], (self.show / "index.html").read_text(encoding="utf-8"))
        self.assertIn(f'"g": "{self.SLUG}"', (self.show / "bonus.html").read_text(encoding="utf-8"))

    def test_hidden_unchanged(self):
        """테스터 전용(hidden)은 예전처럼 게임 페이지가 noindex 로 나온다(공지 아님)."""
        hid = [g for g in pg.load_games() if g.get("hidden") and not g.get("down")]
        for g in hid:
            html = (self.down / "games" / f"{g['slug']}.html").read_text(encoding="utf-8")
            self.assertIn("VideoGame", html)
            self.assertIn('content="noindex', html)
            self.assertNotIn(pg.DOWN_TEXT, html)

    def test_repo_down_games_keep_files(self):
        """지금 내려가 있는 게임: 파일은 그대로(되돌리기 = 표시 한 줄 지우기)."""
        for d in sorted((ROOT / "playground" / "games").iterdir()):
            m = json.loads((d / "meta.json").read_text(encoding="utf-8")) if (d / "meta.json").exists() else {}
            if m.get("down"):
                self.assertIs(m["down"], True, d.name)
                for f in ("body.html", "game.js"):
                    self.assertTrue((d / f).exists(), f"{d.name}/{f}")
                self.assertNotIn(d.name, pg.RETIRED)

    def test_shorts_skip_down_games(self):
        import sys
        sys.path.insert(0, str(ROOT / "src"))
        from pipeline import raksil_longform as lf
        with tempfile.TemporaryDirectory() as t:
            root = Path(t)
            for slug, meta in (("a", {"name": "가"}), ("b", {"name": "나", "down": True})):
                (root / slug).mkdir()
                (root / slug / "meta.json").write_text(json.dumps(meta), encoding="utf-8")
            self.assertEqual([g["slug"] for g in lf.eligible({"a": {"final": "1"}, "b": {"final": "1"}}, root)], ["a"])


if __name__ == "__main__":
    unittest.main()

import importlib.util
import json
import re
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("pg_build", ROOT / "playground" / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)


class PlaygroundTest(unittest.TestCase):
    def test_build_all_questions(self):
        with tempfile.TemporaryDirectory() as d:
            r = pg.build(Path(d), upto=date(2030, 1, 1))
            self.assertGreaterEqual(r["questions"], 21)
            for name in ("feed", "index", "archive", "rank", "games/spot", "games/dodge", "games/stop", "games/chosung", "games/reaction", "games/majority", "privacy"):
                self.assertTrue((Path(d) / (f"{name}.xml" if name == "feed" else f"{name}.html")).exists(), name)
            self.assertNotIn(".html", (Path(d) / "sitemap.xml").read_text(encoding="utf-8"))
            self.assertTrue((Path(d) / "og.png").exists())
            self.assertIn('"VideoGame"', (Path(d) / "games" / "spot.html").read_text(encoding="utf-8"))

    def test_symbol_only_buttons_keep_their_symbol(self):
        """2026-12-28: 버튼 앞 이모지를 빼면서 ✕ 하나뿐인 나가기 단추까지 비워, 통통·하늘 탑에서 빈 네모로 보였다."""
        self.assertEqual(pg.strip_head_emoji('<button id="x" aria-label="나가기">✕</button>'), '<button id="x" aria-label="나가기">✕</button>')
        self.assertEqual(pg.strip_head_emoji("<button>🎁 받기</button><h2>✨ 새 소식</h2>"), "<button>받기</button><h2>새 소식</h2>")
        for g in ("tongtong", "tower"):
            body = (ROOT / "playground" / "games" / g / "body.html").read_text(encoding="utf-8")
            self.assertRegex(pg.strip_head_emoji(body), r'aria-label="나가기">✕</button>')

    def test_fullscreen_games_drop_the_site_border(self):
        """2026-12-28: 사이트 새 디자인이 게임 상자에 두른 1px 줄(!important)이 통통·하늘 탑의 전체 화면에도 남아, 노는 내내 화면 둘레에 가는 줄이 보였다."""
        box = 'html:not(.lsm) main [class*="-cab"]'
        self.assertIn(box + ".on{border:0!important}", pg.CSS)
        self.assertLess(pg.CSS.index(box + ","), pg.CSS.index(box + ".on{"))  # 두르는 줄보다 뒤에 와야 이긴다

    def test_shorts_questions_pages(self):
        """11/29: 쇼츠에 나온 질문은 하루 상한과 따로 /q/<날짜>-9 페이지가 생기고 홈 맨 위에 보인다."""
        qs = pg.load_questions(json.loads((ROOT / "playground" / "config.json").read_text(encoding="utf-8")), date(2030, 1, 1))
        sq = [q for q in qs if q.get("short")]
        self.assertTrue(sq)
        with tempfile.TemporaryDirectory() as d:
            pg.build(Path(d), upto=date(2026, 11, 29))
            html = (Path(d) / "q" / "20261129-9.html").read_text(encoding="utf-8")
            self.assertIn("친구가 빌려 간 책을 안 돌려줘요. 너라면?", html)
            self.assertIn("쇼츠에 나온 질문", (Path(d) / "archive.html").read_text(encoding="utf-8"))

    def test_nick_lists_match_score_function(self):
        js = (ROOT / "playground" / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        for w in pg.ADJ + pg.ANI:
            self.assertIn(f'"{w}"', js)
        for g in pg.load_games():
            if g.get("ranked"):
                self.assertIn(f"{g['slug']}:", js)

    def test_score_rows_per_person_and_cache_purge(self):
        # 2026-12-06 BK '기록 저장·순위 반영이 안 된다': 같은 IP 여러 사람이 한 줄을 같이 쓰던 문제, 최근 7일 순위 2분 캐시 문제
        js = (ROOT / "playground" / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        self.assertIn('${ip}|${game}|${day}|${nick}|', js)  # 익명 = IP+별명
        self.assertIn('"p" + ph.slice(0, 31)', js)  # 프로필 = 프로필 열쇠
        mw = (ROOT / "playground" / "functions" / "api" / "_middleware.js").read_text(encoding="utf-8")
        self.assertIn('caches.default.delete', mw)
        self.assertIn('"&week=1"', mw)
        self.assertIn("const k=await post(score);if(k)kept(score);", pg.RANK_JS)
        self.assertIn("function kept(v){try{const b='nr_best_'+G+'_'+KST;", pg.RANK_JS)

    def test_future_questions_hidden(self):
        with tempfile.TemporaryDirectory() as d:
            r = pg.build(Path(d), upto=date(2026, 11, 12))
            self.assertEqual(r["today"], "2026-11-12")
            self.assertFalse((Path(d) / "q" / "20261113-1.html").exists())

    def test_validate_blocks_conflict_topics(self):
        q = {"id": "20261112-1", "date": "2026-11-12", "a": "정치 얘기 하기", "b": "안 하기", "note": "테스트"}
        self.assertTrue(any("금지어" in e for e in pg.validate_question(q)))
        q = {"id": "20261113-1", "date": "2026-11-12", "a": "가", "b": "나나", "note": "x"}
        self.assertTrue(pg.validate_question(q))

    def _build(self, cfg_over=None, stats=None):
        import json as _j
        orig = (ROOT / "playground" / "config.json").read_text(encoding="utf-8")
        cfg = _j.loads(orig); cfg.update(cfg_over or {})
        d = tempfile.mkdtemp()
        import shutil as _sh; self.addCleanup(_sh.rmtree, d, True)  # 12/7: 지우지 않아 /tmp가 50GB 찼음
        pg.build(Path(d), upto=date(2030, 1, 1), stats=stats, cfg=cfg)
        return Path(d)

    def test_app_files_never_mix_old_and_new(self):
        # 2026-12-26 BK '초급중급고급 선택? 안나와': 새 index.html 에 브라우저가 4시간 들고 있던 옛 js 가 섞였다 → 본체 폴더의 js·css 주소에는 모두 내용 해시가 있어야 한다
        import re
        d = self._build()
        for app in ("jaengban-app", "equity-app", "duel-app", "binggeul-app", "dollshop-app", "cubeduel-app"):
            bad = [(f.name, m) for f in (d / app).glob("*.html")
                   for m in re.findall(r'<(?:script|link)[^>]*?(?:src|href)="([^"?]+\.(?:js|css))"', f.read_text(encoding="utf-8")) if "vendor/" not in m]
            self.assertEqual(bad, [], app)
        for name, least in (("jaengban-app", 20), ("binggeul-app", 10)):
            app = d / name
            js = [f for f in app.rglob("*.js") if "vendor" not in f.parts]
            refs = [m for f in js for m in re.findall(r"""(?:from|^import)\s*['"](\.{1,2}/[^'"]+)['"]""", f.read_text(encoding="utf-8"), re.M) if "vendor/" not in m]
            self.assertGreater(len(refs), least, name)
            vers = {r.partition("?v=")[2] for r in refs} | set(re.findall(r'main\.js\?v=(\w+)', (app / "index.html").read_text(encoding="utf-8")))
            self.assertEqual(len(vers), 1, name); self.assertNotIn("", vers)
        # 파일 하나만 바뀌어도 묶음 전체 주소가 바뀐다
        with tempfile.TemporaryDirectory() as t:
            (Path(t) / "a.js").write_text("import { b } from './b.js';", encoding="utf-8"); (Path(t) / "b.js").write_text("export const b = 1;", encoding="utf-8")
            v1 = pg.stamp_app(Path(t)); (Path(t) / "a.js").write_text("import { b } from './b.js';", encoding="utf-8"); (Path(t) / "b.js").write_text("export const b = 2;", encoding="utf-8")
            self.assertNotEqual(v1, pg.stamp_app(Path(t)))

    def test_every_page_sends_visit_beacon(self):
        # 2026-11-16: /en/sky(레딧 유입)가 page()를 안 거쳐 방문자 신호가 빠져 있었다 → 모든 공개 HTML에 있어야 한다
        d = self._build()
        # equity-app/ = 바닥부터 60일 본체(12/11, /games/bottom60 안 창). duel-app/ = 에잇섬 본체(/games/eightsome 안 창)와 내린 네온 듀얼 안내 한 줄(12/26). 방문 신호는 바깥 게임 페이지가 보낸다(12/5). dollshop-app/ = 얼음! 인형가게 본체(12/28, /games/dollshop 안 창). baram-app/ = 바람한수 본체(12/15, /games/baramhansu 안 창). jaengban-app/ = 쟁반 드리프트 본체(12/25, /games/jaengban 안 창). binggeul-app/ = 빙글 탑 본체(12/27, /games/binggeul 안 창). cubeduel-app/ = 큐브 맞짱 본체(1/2, /games/cubeduel 안 창).
        miss = [str(f.relative_to(d)) for f in d.rglob("*.html") if "nr_vday" not in f.read_text(encoding="utf-8") and not str(f.relative_to(d)).startswith(("duel-app/", "equity-app/", "baram-app/", "jaengban-app/", "binggeul-app/", "dollshop-app/", "cubeduel-app/"))]
        self.assertEqual(miss, [])
        self.assertIn('var VH="5raksil.com"', (d / "en" / "sky.html").read_text(encoding="utf-8"))

    def test_ads_hidden_without_ids(self):
        d = self._build({"adsensePublisherId": "", "adsenseSlot": "", "adfitUnit": "", "adfitUnitPc": ""})
        for f in ("index.html", "games/spot.html", "q/20261112-1.html"):
            t = (d / f).read_text(encoding="utf-8")
            self.assertNotIn('class="ad"', t); self.assertNotIn("<!--AD-->", t); self.assertNotIn("daumcdn", t)
        self.assertFalse((d / "ads.txt").exists())

    def test_adfit_then_adsense(self):
        d = self._build({"adfitUnit": "DAN-test1", "adfitUnitPc": "DAN-test2"})
        t = (d / "games" / "spot.html").read_text(encoding="utf-8")
        self.assertIn('data-m="DAN-test1"', t); self.assertIn("daumcdn.net/kas/static/ba.min.js", t); self.assertIn("<small>광고</small>", t)
        d = self._build({"adsensePublisherId": "ca-pub-123", "adsenseSlot": "999", "adfitUnit": "DAN-test1"})
        t = (d / "games" / "spot.html").read_text(encoding="utf-8")
        self.assertIn('data-ad-client="ca-pub-123"', t); self.assertIn('data-ad-slot="999"', t); self.assertNotIn("ca-ca-", t)
        self.assertIn("pub-123, DIRECT", (d / "ads.txt").read_text(encoding="utf-8"))
        # 관리자·게시판·프로필(내용 없는 화면·사용자 글)엔 광고 코드 없음 (2026-11-20)
        # 2026-12-04 애드센스 거절 후: 같은 틀의 질문 페이지·얇은 화면(rank·archive·bonus)도 광고 코드 없음
        for f in ("admin.html", "board.html", "profile.html", "q/20261112-1.html", "rank.html", "archive.html", "bonus.html"):
            t = (d / f).read_text(encoding="utf-8")
            self.assertNotIn("adsbygoogle", t, f); self.assertNotIn('class="ad"', t, f)

    def test_stats_and_report(self):
        qs = pg.load_questions({"questionsPerDay": 3}, date(2030, 1, 1))
        stats = {q["id"]: {"a": 20 + i, "b": 15 + 3 * i, "r1": 4} for i, q in enumerate(qs[:8])}
        d = self._build(stats=stats)
        t = (d / "q" / f"{qs[0]['id']}.html").read_text(encoding="utf-8")
        self.assertIn("35명이 투표했어요", t)
        self.assertIn("다음 밸런스게임", t)
        r = (d / "report.html").read_text(encoding="utf-8")
        self.assertIn("가장 팽팽했던 질문", r)
        self.assertIn("/report", (d / "sitemap.xml").read_text(encoding="utf-8"))
        d = self._build(stats={qs[0]["id"]: {"a": 3, "b": 1}})
        self.assertFalse((d / "report.html").exists())
        self.assertNotIn("명이 투표했어요", (d / "q" / f"{qs[0]['id']}.html").read_text(encoding="utf-8"))

    def test_guides_built_linked_indexed(self):
        d = self._build()
        sm = (d / "sitemap.xml").read_text(encoding="utf-8")
        gdir = ROOT / "playground" / "guides"
        down = set() if pg.show_down() else {g["slug"] for g in pg.load_games() if g.get("down")}
        hidden = {g["slug"] for g in pg.load_games() if g.get("hidden") and g["slug"] not in down}
        hub = (d / "guide.html").read_text(encoding="utf-8")
        for f in gdir.glob("*.md"):
            game = (re.search(r"^game:\s*(\S+)", f.read_text(encoding="utf-8"), re.M) or [None, None])[1]
            if game in hidden:  # 테스터 전용 게임의 공략은 정식 공개 전까지 어디에도 안 나온다(2026-12-27)
                self.assertFalse((d / "guide" / f"{f.stem}.html").exists(), f.stem)
                for where in (sm, hub, (d / "feed.xml").read_text(encoding="utf-8"), (d / "games" / f"{game}.html").read_text(encoding="utf-8")):
                    self.assertNotIn(f"/guide/{f.stem}", where)
                continue
            page = (d / "guide" / f"{f.stem}.html").read_text(encoding="utf-8")
            if game in down:  # 잠시 내린 게임(meta.json "down", BK 12/13)의 공략은 '고치는 중' 공지만(noindex, 사이트맵 제외)
                self.assertIn(pg.DOWN_TEXT, page)
                self.assertIn("noindex", page)
                self.assertNotIn(f"/guide/{f.stem}</loc>", sm)
                continue
            self.assertNotIn("noindex", page)
            self.assertIn(f"/guide/{f.stem}</loc>", sm)
            self.assertIn('"@type": "Article"', page)
        self.assertIn("/guide</loc>", sm)
        game = (d / "games" / "dodge.html").read_text(encoding="utf-8")
        self.assertIn('href="/guide/dodge"', game)
        self.assertIn('href="/guide"', (d / "index.html").read_text(encoding="utf-8"))

    def test_guide_markdown_and_near_duplicate_block(self):
        html, toc = pg.md_html("## 가\n문단 **굵게** [링크](/games)\n\n- 하나\n- 둘\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n> 팁")
        self.assertEqual(toc, [("s1", "가")])
        for part in ("<b>굵게</b>", '<a href="/games">링크</a>', "<ul", "<table", 'class="gtip"'):
            self.assertIn(part, html)
        self.assertNotIn("<script", pg.md_html("<script>x</script>")[0])
        a = {"slug": "a", "title": "A", "text": "같은 문장이 계속 반복되는 공략 글입니다. " * 30}
        b = {"slug": "b", "title": "B", "text": "같은 문장이 계속 반복되는 공략 글입니다. " * 29 + "끝"}
        with self.assertRaises(ValueError):
            pg.guide_check([a, b])



class GamesPickTest(unittest.TestCase):
    """/guide/pick '장르별로 고르는 법' 글(2026-12-15): 목록에 없는 게임 문장은 빠지고, 조사는 이름에 맞게."""

    def test_drops_missing_games_and_fixes_josa(self):
        games = [g for g in pg.load_games() if not g.get("hidden") and not g.get("unlisted") and g["slug"] != "tower"]
        html = pg.games_pick(games)
        self.assertIn('id="pick"', html)
        self.assertNotIn("/games/tower", html)
        self.assertNotIn("하늘 탑 쌓기", html)
        self.assertNotIn("{", html)
        self.assertIn('반응속도 측정</a>은', html)
        self.assertIn('딱 멈춰!</a>는', html)
        for g in games:
            self.assertIn(f'href="/games/{g["slug"]}"', html, g["slug"])  # 보이는 게임은 모두 한 번씩 소개


if __name__ == "__main__":
    unittest.main()

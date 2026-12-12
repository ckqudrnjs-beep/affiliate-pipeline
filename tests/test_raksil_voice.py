"""5락실 해설 음성 (pipeline.raksil_voice): 사건 뽑기·대본 검사·규칙 대본. 음성·영상 만들기는 검사하지 않는다."""
import unittest

from pipeline import raksil_voice as v

TL = [{"f": i * 15, "floors": i, "score": i * 20, "combo": i if i < 6 else 0, "mode": "play"} for i in range(60)]
TL += [{"f": 900 + i * 15, "floors": 60, "score": 1200, "combo": 0, "mode": "over"} for i in range(10)]


class Moments(unittest.TestCase):
    def test_start_end_last(self):
        ev = v.moments(TL)
        kinds = [e["kind"] for e in ev]
        self.assertEqual(kinds[0], "start")
        self.assertEqual(kinds[-1], "last")
        self.assertEqual(kinds.count("end"), 1)
        self.assertTrue(all(ev[i]["t"] <= ev[i + 1]["t"] for i in range(len(ev) - 1)))

    def test_window_is_relative(self):
        ev = v.moments(TL, start=300, end=600)
        self.assertEqual(ev[0]["t"], 0.0)
        self.assertLessEqual(ev[-1]["t"], 10.0)

    def test_thinned(self):
        ev = v.moments(TL)
        mids = [e for e in ev if e["kind"] not in ("start", "end", "last")]
        self.assertTrue(all(b["t"] - a["t"] >= 1.2 for a, b in zip(mids, mids[1:])))


class Danger(unittest.TestCase):
    def test_width_squeeze_marks_danger_once_per_level(self):
        tl = [{"f": i * 15, "floors": i, "score": i, "width": 200 - i * 5, "mode": "play"} for i in range(38)]
        ev = v.moments(tl)
        d = [e for e in ev if e["kind"] == "danger"]
        self.assertEqual([e["left"] <= 0.5 for e in d], [True, True])
        self.assertLessEqual(d[1]["left"], 0.25)


class Check(unittest.TestCase):
    def test_drops_made_up_numbers_and_banned(self):
        allowed = v.numbers_in(TL)
        lines = [{"t": 0, "text": "시작해요!"}, {"t": 3, "text": "벌써 12층이에요!"}, {"t": 6, "text": "999층 신기록!"},
                 {"t": 9, "text": "지금 할인 중이에요"}, {"t": 12, "text": "5락실에서 무료로 해 봐요."}]
        out = [x["text"] for x in v.check_script(lines, 20, allowed)]
        self.assertIn("벌써 12층이에요!", out)
        self.assertNotIn("999층 신기록!", out)
        self.assertNotIn("지금 할인 중이에요", out)
        self.assertIn("5락실에서 무료로 해 봐요.", out)

    def test_marks_allowed(self):
        ev = [{"t": 1, "kind": "score", "mark": 3800, "state": {}}]
        self.assertIn(3800, v.numbers_in([], ev))

    def test_too_close_lines_dropped(self):
        out = v.check_script([{"t": 0, "text": "가요"}, {"t": 0.3, "text": "와"}, {"t": 2, "text": "좋아요"}], 10, set())
        self.assertEqual([x["text"] for x in out], ["가요", "좋아요"])


class Speakable(unittest.TestCase):
    def test_numbers_read_in_korean(self):
        self.assertEqual(v.speakable("41층에서 끝!"), "사십일 층에서 끝!")
        self.assertEqual(v.speakable("3,871점"), "삼천팔백칠십일 점")
        self.assertEqual(v.speakable("별 3개, 4번째 봉투"), "별 세 개, 네 번째 봉투")
        self.assertEqual(v.speakable("5락실에서 무료"), "오락실에서 무료")
        self.assertNotRegex(v.speakable("1,200원과 20번째와 675점"), r"\d")


class Schedule(unittest.TestCase):
    def test_pick_skips_wrong_day_done_day_and_game_team_game(self):
        import datetime as dt
        mon, tue = dt.date(2026, 12, 7), dt.date(2026, 12, 8)
        cfg = {"days": [0, 2, 4]}
        self.assertIsNone(v.pick_game(tue, cfg, {}, {}))
        self.assertIsNone(v.pick_game(mon, cfg, {"2026-12-07": {"slug": "tower"}}, {}))
        first = v.pick_game(mon, cfg, {}, {})
        self.assertIn(first, v.candidates())
        self.assertNotEqual(v.pick_game(mon, cfg, {}, {f"2026-12-07-special-{first}": {}}), first)

    def test_least_recent_first(self):
        import datetime as dt
        games = v.candidates()
        log = {f"2026-11-{10 + i:02d}": {"slug": g} for i, g in enumerate(games[:-1])}
        self.assertEqual(v.pick_game(dt.date(2026, 12, 7), {"days": [0]}, log, {}), games[-1])

    def test_meta(self):
        import datetime as dt
        m = v.short_meta({"slug": "tower", "name": "하늘 탑 쌓기"}, dt.date(2026, 12, 7), "", 36)
        self.assertLessEqual(len(m["title"]), 100)
        self.assertIn("#shorts", m["title"])
        self.assertIn("?s=yt-voice-tower", m["description"])
        self.assertIn("AI 음성", m["description"])


if __name__ == "__main__":
    unittest.main()


class Hidden(unittest.TestCase):
    def test_width_number_not_allowed(self):
        allowed = v.numbers_in([{"f": 0, "floors": 41, "width": 42}])
        self.assertIn(41, allowed)
        self.assertNotIn(42, allowed)


class Games(unittest.TestCase):
    def test_config_games_order_first(self):
        import datetime as dt
        games = v.candidates()
        if "tower" not in games or "dodge" not in games:
            self.skipTest("tower/dodge 없음")
        cfg = {"days": [0], "games": ["tower", "dodge"]}
        mon = dt.date(2026, 12, 14)
        self.assertEqual(v.pick_game(mon, cfg, {}, {}), "tower")
        self.assertEqual(v.pick_game(mon, cfg, {"2026-12-09": {"slug": "tower"}}, {}), "dodge")


class Loop(unittest.TestCase):
    """BK 12/10 '시청률 200% 이상, 이탈 거의 없게' → 반복형 쇼츠."""

    def test_config_loop_on_and_short(self):
        import json, pathlib
        cfg = json.loads(pathlib.Path("config/raksil_voice.json").read_text(encoding="utf-8"))
        self.assertTrue(cfg.get("loop"))
        self.assertLessEqual(v.LOOP_SECS, 15.0)

    def test_loop_prompt_bridges_end_to_start(self):
        self.assertIn("처음", v.SYSTEM_LOOP)
        self.assertNotIn("5raksil.com", v.SYSTEM_LOOP)

    def test_no_site_on_screen_or_voice(self):
        """BK 12/11 '재미 먼저, 사이트 유입은 따라오는 결과': 화면·말에 주소·권유 없음, 주소는 설명란에만."""
        from pipeline import raksil_shorts as rs
        self.assertFalse(v.SITE_ON_SCREEN)
        self.assertFalse(rs.SITE_ON_SCREEN)
        self.assertNotIn("5raksil.com", v.LOOP_SUB)
        for sp in (v.SYSTEM, v.SYSTEM_SHORT, v.SYSTEM_LOOP):
            self.assertNotIn("5락실에서 무료로 해 볼 수 있어요", sp)
            self.assertNotIn("5raksil.com", sp)

    def test_loop_has_hook_question(self):
        """BK 12/10 이탈 기획안: 1초 안에 볼 이유(질문) — 반복형도 hook 을 쓴다."""
        self.assertIn("hook", v.SYSTEM_LOOP)
        self.assertLessEqual(v.SEAM, 0.5)

    def test_face_track_big_start_tense_on_danger(self):
        """BK 12/10 '초반에 표정을 크게, 어려워질 때마다 긴장하는 얼굴' — 너무 잦지 않게(2.5초 간격, 긴장 3번까지)."""
        ev = [{"t": t, "kind": "danger"} for t in (1.5, 2.0, 4.5, 7.5, 10.0)] + [{"t": 12.0, "kind": "end"}]
        segs = v.face_track(ev, 13.0)
        self.assertEqual(segs[0][2], "shock"); self.assertGreater(segs[0][3], segs[1][3])
        self.assertEqual(sum(s[2] == "tense" for s in segs), 3)
        self.assertEqual(segs[-1][2] if segs[-1][2] != "idle" else segs[-2][2], "shock")
        self.assertAlmostEqual(segs[-1][1], 13.0)

class Gap7(unittest.TestCase):
    """BK 12/10 '한 게임은 7일 이상 간격' (해설·특별편 모두)."""

    def test_recent_games_window(self):
        import datetime as dt
        log = {"2026-12-09": {"slug": "tower"}, "2026-12-01": {"slug": "dodge"}}
        up = {"2026-12-10-special-sky-voice": {}, "2026-12-10": {}}
        self.assertEqual(v.recent_games(dt.date(2026, 12, 11), log, up), {"tower", "sky"})
        self.assertEqual(v.recent_games(dt.date(2026, 12, 16), log, up), {"sky"})   # 12/9 + 7일 = 12/16 다시 가능

    def test_pick_skips_game_within_7_days(self):
        import datetime as dt
        games = v.candidates()
        if "tower" not in games or "dodge" not in games:
            self.skipTest("tower/dodge 없음")
        cfg = {"days": [0, 2, 4], "games": ["tower", "dodge"]}
        log = {"2026-12-09": {"slug": "tower"}, "2026-12-11": {"slug": "dodge"}}
        self.assertIsNone(v.pick_game(dt.date(2026, 12, 14), cfg, log, {}))   # 둘 다 7일 안 → 쉼
        self.assertEqual(v.pick_game(dt.date(2026, 12, 16), cfg, log, {}), "tower")


class AllGames(unittest.TestCase):
    """BK 12/10 '오락실 모든게임에 대하여 루틴하게 쇼츠로' → 월~금, 특별편 예약일 앞뒤 7일은 그 게임 쉼."""

    def test_reserve_blocks_game_near_special_day(self):
        import datetime as dt
        games = v.candidates()
        if "tower" not in games or "dodge" not in games:
            self.skipTest("tower/dodge 없음")
        cfg = {"days": [0, 1, 2, 3, 4], "games": ["tower", "dodge"], "reserve": {"2026-12-17": "tower"}}
        self.assertEqual(v.pick_game(dt.date(2026, 12, 15), cfg, {}, {}), "dodge")
        self.assertEqual(v.pick_game(dt.date(2026, 12, 24), cfg, {"2026-12-15": {"slug": "dodge"}}, {}), "tower")

    def test_loop_window_ends_after_peak(self):
        import json, pathlib, tempfile
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d)
            for i in range(900):
                (p / f"f{i:05d}.jpg").write_bytes(b"")
            tl = [{"f": f, "best": (1000 if f >= 600 else 200)} for f in range(0, 900, 15)]
            (p / "info.json").write_text(json.dumps({"timeline": tl}), encoding="utf-8")
            start, secs = v.loop_window(p)
            self.assertEqual(start + int(secs * v.FPS), 600 + int(2.5 * v.FPS))
            self.assertLessEqual(secs, 13.0)


class SearchTitle(unittest.TestCase):
    """BK 12/12 '제목을 검색에 걸리도록': 제목은 검색어(게임 종류)로 시작, 게임 이름은 뒤에."""

    def test_title_starts_with_search_word(self):
        import datetime as dt
        g = v.game_info("dodge")
        self.assertEqual(g["search"], "피하기 게임")
        t = v.short_meta(g, dt.date(2026, 12, 14), "4분 버티기, 될까?", 13)["title"]
        self.assertTrue(t.startswith("피하기 게임"), t)
        self.assertIn("별똥별 피하기", t)
        self.assertNotIn("5raksil", t)
        t2 = v.short_meta(g, dt.date(2026, 12, 14), "피하기 게임 4분 버티기", 13)["title"]
        self.assertFalse(t2.startswith("피하기 게임 피하기 게임"), t2)

    def test_search_fallback_from_meta(self):
        self.assertEqual(v.search_kw("x", {"title": "이름 - 무료 고리 잡기 게임 (PC)"}), "고리 잡기 게임")
        self.assertEqual(v.search_kw("x", {"title": "이름만"}), "웹게임")

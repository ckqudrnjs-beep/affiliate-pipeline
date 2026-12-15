"""5락실 해설 음성 (pipeline.raksil_voice): 사건 뽑기·대본 검사·규칙 대본. 음성·영상 만들기는 검사하지 않는다."""
import unittest
import json
import os
from unittest import mock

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


class ElevenLabsVoiceTest(unittest.TestCase):
    """BK 12/14 'BK 음성으로': 일레븐랩스 복제 목소리 — 남의 목소리·크레딧 초과·목소리 섞임을 막는지."""

    def setUp(self):
        from pipeline import raksil_voice as rv
        self.rv = rv
        rv._EL.clear()

    def test_provider_switch(self):
        rv = self.rv
        with mock.patch.dict(os.environ, {"RAKSIL_TTS": ""}):
            self.assertEqual(rv.tts_provider({"tts": "elevenlabs"}), "elevenlabs")
            self.assertEqual(rv.tts_provider({}), "supertonic")
        with mock.patch.dict(os.environ, {"RAKSIL_TTS": "elevenlabs"}):
            self.assertEqual(rv.tts_provider({}), "elevenlabs")

    def test_no_key_raises(self):
        with mock.patch.dict(os.environ, {"ELEVENLABS_API_KEY": ""}):
            with self.assertRaises(RuntimeError):
                self.rv.el_voice_id()

    def test_rejects_non_cloned_voice(self):
        """복제 목소리 id 인데 계정 목소리가 복제가 아니면 거부."""
        rv = self.rv
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": rv.EL_BK_CLONE}), \
                mock.patch.object(rv, "_el_req", return_value=json.dumps({"category": "premade", "name": "BK"}).encode()):
            with self.assertRaises(RuntimeError):
                rv.el_voice_id()

    def test_blocked_other_bk_voice(self):
        """BK 12/15: 라이브러리의 남의 'BK' 목소리는 쓰지 않는다."""
        rv = self.rv
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": "SFInKhIIY31K73WTFBOX"}), mock.patch.object(rv, "_el_req") as req:
            with self.assertRaises(RuntimeError):
                rv.el_voice_id()
            req.assert_not_called()

    def test_pinned_bk_voice(self):
        rv = self.rv
        calls = []
        def fake(method, path, body=None, accept=""):
            calls.append(path)
            return json.dumps({"category": "cloned", "name": "BK 음성"}).encode()
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": rv.EL_BK_CLONE}), mock.patch.object(rv, "_el_req", side_effect=fake):
            self.assertEqual(rv.el_voice_id(), "c4Zy6P9rjUunLZzqHlFD")
        self.assertEqual(calls, ["/voices/c4Zy6P9rjUunLZzqHlFD"])

    def test_library_voice_from_config(self):
        """BK 12/15 '일레븐랩스 음성 몇 개를 가져오자': 설정 el_voice(라이브러리 목소리)를 쓴다. BK 1인칭 대본·설명은 안 씀."""
        rv = self.rv
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": ""}), \
                mock.patch.object(rv, "_load", return_value={"el_voice": "mgugV8tLa3KQE4mfYTw5", "tts": "elevenlabs"}), \
                mock.patch.object(rv, "_el_req", return_value=json.dumps({"category": "professional", "name": "Mike"}).encode()):
            self.assertEqual(rv.el_voice_id(), "mgugV8tLa3KQE4mfYTw5")
            self.assertFalse(rv.el_is_bk())

    def test_backup_voice_when_main_down(self):
        """BK 12/15: 대표 Mike 가 내려가거나 실패하면 예비 Joon."""
        rv = self.rv
        rv._EL.pop("voice", None)
        cfg = {"el_voice": "mgugV8tLa3KQE4mfYTw5", "el_voice_backup": "bhH6z2isuapS6ely1oMG", "tts": "elevenlabs"}

        def req(method, path, *a, **k):
            if "mgugV8" in path:
                raise OSError("404 voice_not_found")
            return json.dumps({"category": "professional", "name": "Joon"}).encode()
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": ""}), \
                mock.patch.object(rv, "_load", return_value=cfg), mock.patch.object(rv, "_el_req", side_effect=req):
            self.assertEqual(rv.el_voice_id(), "bhH6z2isuapS6ely1oMG")
        rv._EL.pop("voice", None)
        with mock.patch.dict(os.environ, {"ELEVENLABS_VOICE_ID": ""}), mock.patch.object(rv, "_load", return_value=cfg), \
                mock.patch.object(rv, "_el_req", side_effect=OSError("down")):
            with self.assertRaises(RuntimeError):
                rv.el_voice_id()
        rv._EL.pop("voice", None)

    def test_fixed_settings_from_config(self):
        """BK 12/15 '설정값을 config 에 고정': el_model·el_settings 가 있으면 그대로."""
        rv = self.rv
        cfg = {"el_model": "eleven_v3", "el_settings": {"stability": 0.5, "similarity_boost": 0.8}}
        with mock.patch.dict(os.environ, {"ELEVENLABS_PRESET": ""}), mock.patch.object(rv, "_load", return_value=cfg):
            self.assertEqual(rv.el_preset(), ("eleven_v3", {"stability": 0.5, "similarity_boost": 0.8}))

    def test_credit_check(self):
        rv = self.rv
        rv._EL["voice"] = "x"
        sub = json.dumps({"character_limit": 30000, "character_count": 29000}).encode()
        with mock.patch.object(rv, "_el_req", return_value=sub):
            with self.assertRaises(RuntimeError):   # 남은 1000 < 예비 2000
                rv.el_check(200)
        sub = json.dumps({"character_limit": 30000, "character_count": 1000}).encode()
        with mock.patch.object(rv, "_el_req", return_value=sub):
            rv.el_check(200)
        self.assertEqual(rv._EL["budget"], 29000 - rv.EL_RESERVE)

    def test_maker_prompt_used_and_disclosure(self):
        rv = self.rv
        self.assertIn("만든 사람", rv.SYSTEM_MAKER)
        self.assertIn("숫자 읽기", rv.SYSTEM_MAKER)
        g = {"slug": "tower", "name": "하늘 탑 쌓기", "search": "탑 쌓기 게임"}
        import datetime as dt
        with mock.patch.dict(os.environ, {"RAKSIL_TTS": "elevenlabs", "ELEVENLABS_VOICE_ID": rv.EL_BK_CLONE}):
            d = rv.short_meta(g, dt.date(2026, 12, 14), "", 13)["description"]
        self.assertIn("BK의 목소리를 AI로 복제", d)
        with mock.patch.dict(os.environ, {"RAKSIL_TTS": "elevenlabs", "ELEVENLABS_VOICE_ID": "mgugV8tLa3KQE4mfYTw5"}):
            d = rv.short_meta(g, dt.date(2026, 12, 14), "", 13)["description"]
        self.assertNotIn("BK의 목소리", d)
        self.assertIn("AI 음성", d)


class IntroStyleTest(unittest.TestCase):
    """BK 12/14 01:13 유튜버 소개형 + 생생한 목소리 설정."""

    def test_intro_prompt_and_presets(self):
        from pipeline import raksil_voice as rv
        self.assertIn("오늘은", rv.SYSTEM_INTRO)
        with mock.patch.dict(os.environ, {"RAKSIL_STYLE": "intro"}):
            self.assertEqual(rv.script_style({}), "intro")
        with mock.patch.dict(os.environ, {"ELEVENLABS_PRESET": "v3"}):
            self.assertEqual(rv.el_preset()[0], "eleven_v3")
        with mock.patch.dict(os.environ, {"ELEVENLABS_PRESET": "lively"}):
            self.assertLess(rv.el_preset()[1]["stability"], rv.EL_SETTINGS["stability"])

    def test_tags_stripped_from_captions(self):
        from pipeline import raksil_voice as rv
        self.assertEqual(rv.TAG.sub("", "[excited] 자, 오늘은 탑 쌓기!").strip(), "자, 오늘은 탑 쌓기!")


class Test2Weeks(unittest.TestCase):
    """BK 12/15 '계획대로 만들어서 올리자' 2주 시험: 위기 7~10초·맞히기 한 줄·같은 소리."""

    def test_band_drops_before_result_card(self):
        """감독관 12/15 3회: 결과 카드(판 끝 약 1초 뒤)를 띠가 가리지 않게 판 끝 0.5초 뒤 내림."""
        info = {"timeline": [{"f": 800, "mode": "play"}, {"f": 930, "mode": "over"}]}
        self.assertAlmostEqual(v.band_drop(info, 789, 7.0), (930 - 789) / v.FPS + 0.5, places=2)
        self.assertEqual(v.band_drop({"timeline": []}, 0, 7.0), 5.5)

    def test_guess_prompt_rules(self):
        self.assertIn("맞히기", v.SYSTEM_GUESS)
        self.assertIn("7~10초", v.SYSTEM_GUESS)
        self.assertIn("pin", v.SCHEMA["properties"])
        for bad in ("구독 부탁", "주소"):
            self.assertIn(bad, v.SYSTEM_GUESS)   # 금지 목록에 있음

    def test_guess_mode_switch(self):
        self.assertTrue(v.guess_mode({"style": "guess"}))
        self.assertFalse(v.guess_mode({}))

    @unittest.skipUnless(__import__('importlib').util.find_spec('numpy'), 'numpy 없음 (가벼운 CI)')
    def test_coin_and_outro_sounds(self):
        import numpy as np
        a = np.zeros(int(9 * v.SR), dtype=np.float32)
        b = v.add_outro(v.add_coin(a), 9 - 0.62)
        self.assertGreater(np.abs(b[: int(0.3 * v.SR)]).max(), 0.05)          # 0초에 동전 소리
        self.assertGreater(np.abs(b[int(8.5 * v.SR):]).max(), 0.02)           # 끝에 같은 끝 소리
        self.assertLess(np.abs(b[int(3 * v.SR): int(6 * v.SR)]).max(), 1e-6)  # 가운데는 그대로
        self.assertEqual(len(b), len(a))
        self.assertTrue(np.array_equal(v.add_coin(a), v.add_coin(a)))         # 매번 같은 소리

    def test_crisis_window_7_to_10s(self):
        import tempfile, pathlib
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            n = 900
            for i in range(n):
                (d / f"f{i:05d}.jpg").write_bytes(b"")
            tl = [{"f": f, "lives": 3 if f < 600 else 1, "mode": "play" if f < 750 else "over"} for f in range(0, n, 15)]
            (d / "info.json").write_text(json.dumps({"timeline": tl}), encoding="utf-8")
            start, secs = v.crisis_window(d)
            self.assertGreaterEqual(secs, 7.0)
            self.assertLessEqual(secs, 10.0)
            self.assertLessEqual(start + int(secs * v.FPS), n)


class TestAdSeries(unittest.TestCase):
    """BK 12/15 22:12~22:16 '그 시절 오락실 #N': 추억 카피 → 실제 플레이 → 대충이 '당장 오락실로 와!'."""

    def test_episode_numbers_follow_log(self):
        from pipeline import raksil_ad as a
        n, ep = a.episode({}, {})
        self.assertEqual((n, ep["copy"]), (1, "100원이 전부였던 시절"))
        n, ep = a.episode({"2026-12-16": {"series": 1}, "2026-12-14": {"id": "x"}}, {})
        self.assertEqual((n, ep["copy"]), (2, "형들 뒤에서 구경만 했지"))

    def test_meta_title_search_number_series_no_promo_on_screen(self):
        from pipeline import raksil_ad as a
        m = a.ad_meta({"slug": "tower", "name": "하늘 탑 쌓기", "search": "탑쌓기 게임"}, 1, "38층")
        self.assertTrue(m["title"].startswith("옛날 오락실 감성 탑쌓기 게임 38층"))
        self.assertIn("그 시절 오락실 #1", m["title"])
        self.assertIn(a.PIN, m["description"])
        self.assertEqual(a.SHOUT_CAP, "당장 5락실로 와!")
        self.assertNotIn("무료", a.SHOUT + a.SHOUT_CAP + a.SLOGAN)

    def test_ad_mode_from_config(self):
        from pipeline import raksil_ad as a
        with mock.patch.dict(os.environ, {"RAKSIL_STYLE": ""}):
            self.assertTrue(a.ad_mode({"style": "ad"}))
            self.assertFalse(a.ad_mode({"style": "guess"}))

    def test_copy_splits_to_two_lines(self):
        from pipeline import raksil_ad as a
        self.assertEqual(a._split("100원이 전부였던 시절"), ["100원이", "전부였던 시절"])
        self.assertEqual(a._split("엄마 몰래"), ["엄마 몰래"])


class TestToon(unittest.TestCase):
    """BK 12/15 23:32 '오락실 쇼츠 병맛 만화': 동전 아재 3편."""

    def test_lines_fit_episode_and_end_shout(self):
        from pipeline import raksil_toon as T
        for ep, (_, total, kw, hook) in T.EPS.items():
            lines = T.LINES[ep]
            self.assertTrue(all(t + d <= total + 0.01 for t, _, _, d in lines), ep)
            self.assertIn(T.SHOUT, lines[-1][2])
            self.assertTrue(T.meta(ep, {"slug": "tower", "name": "하늘 탑 쌓기"})["title"].startswith(kw))
            self.assertNotIn("http", " ".join(x[2] for x in lines))

    @unittest.skipUnless(__import__("importlib").util.find_spec("numpy"), "numpy")
    def test_sfx_track_silence_before_reversal(self):
        from pipeline import raksil_toon as T
        for ep in T.EPS:
            a = T.sfx_track(ep, T.EPS[ep][1])
            for t0, t1 in T.SILENT[ep]:
                self.assertEqual(float(abs(a[int(t0 * T.SR):int(t1 * T.SR)]).max()), 0.0)

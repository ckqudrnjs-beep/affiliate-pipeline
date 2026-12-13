import datetime as dt
import json
import pathlib
import tempfile
import importlib.util
import unittest

from pipeline import raksil_games as rg

G = [{"slug": "spot", "name": "틀린그림", "short": "", "order": 1},
     {"slug": "stop", "name": "딱 멈춰!", "short": "", "order": 2},
     {"slug": "dodge", "name": "별똥별 피하기", "short": "", "order": 3}]
MON, THU, SAT = dt.date(2026, 11, 16), dt.date(2026, 11, 19), dt.date(2026, 11, 21)


class T(unittest.TestCase):
    def setUp(self):  # 옛 규칙 시험은 Kling 형식 꺼진 상태로 (실제 config/raksil_kling.json 과 무관하게)
        self._load = rg.rk.load
        rg.rk.load = lambda *a, **k: {}

    def tearDown(self):
        rg.rk.load = self._load

    def test_kling_slot_mon_wed_fri_after_new_intro(self):
        """BK 11/21 '1 리액션 컷 + 2 상황극': Kling 이 켜져 있으면 월·수·금은 Kling 게임 쇼츠, 신작 소개가 있으면 그게 먼저."""
        rg.rk.load = self._load
        if not rg.rk.load().get("on"):
            self.skipTest("Kling 꺼짐")
        games = [dict(g, slug=s, name=s) for g, s in zip(G * 2, ["dodge", "tower", "survivor"])]
        done = {"2026-11-01-game-tower-new": {}, "2026-11-01-game-survivor-new": {}}
        what, slug, kind = rg.plan(MON, games, done)
        self.assertEqual((what, kind), ("game", "kling"))
        self.assertEqual(rg.plan(dt.date(2026, 11, 17), games, done, rotation=False), ("none", None, None))  # 화요일
        newg = games + [{"slug": "brandnew", "name": "새 게임", "short": "", "order": 0}]
        self.assertEqual(rg.plan(MON, newg, done), ("game", "brandnew", "new"))

    def test_discover_reads_meta(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d)
            for slug, order in (("b", 2), ("a", 1)):
                (p / slug).mkdir()
                (p / slug / "meta.json").write_text(json.dumps({"name": slug.upper(), "order": order}), encoding="utf-8")
            (p / "x").mkdir()
            (p / "x" / "meta.json").write_text("{bad", encoding="utf-8")
            self.assertEqual([g["slug"] for g in rg.discover(p)], ["a", "b"])
            # 테스터 전용(hidden)·잠시 내린 게임(down, BK 12/13)은 쇼츠 대상이 아니다
            for slug, flag in (("h", "hidden"), ("d", "down")):
                (p / slug).mkdir()
                (p / slug / "meta.json").write_text(json.dumps({"name": slug, "order": 0, flag: True}), encoding="utf-8")
            self.assertEqual([g["slug"] for g in rg.discover(p)], ["a", "b"])

    def test_rotation_off_only_new_games(self):
        games = G + [{"slug": "tower", "name": "하늘 탑 쌓기", "short": "", "order": 9}]
        self.assertEqual(rg.plan(MON, G, {}, rotation=False), ("none", None, None))
        self.assertEqual(rg.plan(THU, G, {}, rotation=False), ("none", None, None))
        self.assertEqual(rg.plan(THU, games, {}, rotation=False), ("game", "tower", "new"))
        self.assertFalse(rg.rotation_on(pathlib.Path("/nonexistent.json")))

    def test_challenge_hook_with_score(self):
        g = G[0]
        self.assertEqual(rg.hook_of(g, SAT, 1240), "1,240점 넘을 수 있어?")
        self.assertIn(rg.hook_of(g, SAT, None), rg.HOOKS)
        self.assertIn(rg.hook_of(g, SAT, 0), rg.HOOKS)

    def test_old_games_no_intro(self):
        self.assertEqual(rg.plan(SAT, G, {}), ("none", None, None))
        self.assertEqual(rg.plan(MON, G, {}), ("none", None, None))  # 월 네온 사격장은 12/13 게임 종료로 없앰

    def test_new_game_intro_first_any_day(self):
        games = G + [{"slug": "tower", "name": "하늘 탑 쌓기", "short": "", "order": 9}]
        self.assertEqual(rg.plan(SAT, games, {}), ("game", "tower", "new"))
        self.assertEqual(rg.plan(MON, games, {}), ("game", "tower", "new"))
        log = {"2026-11-21-game-tower-new": {"qid": "x"}}
        self.assertEqual(rg.plan(MON, games, log), ("none", None, None))

    def test_thursday_rotation_least_recent(self):
        self.assertEqual(rg.plan(THU, G, {}), ("game", "spot", "play"))
        log = {"2026-11-12-game-spot": {}, "2026-11-05-game-dodge": {}, "2026-11-14-game-stop": {}}
        self.assertEqual(rg.plan(THU, G, log), ("game", "dodge", "play"))
        log["2026-11-13-game-dodge"] = {}
        self.assertEqual(rg.plan(THU, G, log), ("game", "spot", "play"))

    def test_hold(self):
        games = G + [{"slug": "tower", "name": "하늘 탑 쌓기", "short": "", "order": 9}]
        self.assertEqual(rg.plan(SAT, games, {}, hold=True), ("none", None, None))
        self.assertEqual(rg.plan(THU, games, {}, hold=True), ("none", None, None))
        self.assertEqual(rg.plan(MON, games, {}, hold=True), ("none", None, None))
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "h.json"
            self.assertFalse(rg.hold_new(p))
            p.write_text('{"hold_new": true}', encoding="utf-8")
            self.assertTrue(rg.hold_new(p))

    def test_history_ignores_old_range_keys(self):
        """옛 사격장 쇼츠 기록("<날짜>-range")은 역사 기록으로 남아 있지만 로테이션 계산에는 안 쓴다(12/13 게임 종료)."""
        h = rg.history({"2026-11-16-range": {}, "2026-11-13": {}, "2026-11-20-game-tower-new": {}})
        self.assertEqual(h, {"tower": "2026-11-20"})

    def test_texts(self):
        g = {"slug": "tower", "name": "하늘 탑 쌓기", "short": "블록 쌓기", "order": 1}
        self.assertIn("[신작]", rg.title_of(g, "new"))
        self.assertLessEqual(len(rg.title_of(g, "play")), 100)
        d = rg.description_of(g, "new", True)
        self.assertIn("https://5raksil.com/games/tower", d)
        self.assertIn("AI 음성", d)

    # 2026-11-16 별사탕 합치기 밑부분 잘림 → 업로드 전 화면 검사
    def test_check_record_cut(self):
        self.assertEqual(rg.check_record({"cut": 0, "cut_end": 0.004}), [])
        self.assertTrue(rg.check_record({"cut": 0.16}))  # 그날 별사탕: 775px 중 123px 잘림
        self.assertTrue(rg.check_record({"cut": 0, "cut_end": 0.05}))

    # Pillow 는 쇼츠·인스타 워크플로에만 설치된다 → 거기서 돌고, 가벼운 워크플로(curate 등)에서는 건너뜀
    @unittest.skipUnless(importlib.util.find_spec("PIL"), "Pillow 없음")
    def test_layout_in_safe_area(self):
        for size in ((912, 1550), (1080, 1920), (1080, 1080), (1920, 1080), (300, 2000)):
            self.assertEqual(rg.check_layout(size), [], size)
        self.assertLessEqual(rg.BOX[3], rg.SAFE[3])
        self.assertLess(rg.SUB_Y + 60, rg.BOX[1])

    def test_sample_times_skip_hook(self):
        ts = rg.sample_times(390)
        self.assertEqual(len(ts), 4)
        self.assertGreaterEqual(min(ts), int(3.2 * rg.FPS))
        self.assertLess(max(ts), 390)
        self.assertEqual(rg.sample_times(60), [])


    def test_quality_gate_hooks(self):
        """품질 게이트: 미달이면 지적대로 후킹·첫 대사를 다시 짜고, 끝까지 미달이면 최후 기준, 그 아래면 쉼. 채점 불가면 그대로."""
        from pipeline import raksil_games as rg, raksil_shorts as rs
        g = {"slug": "x", "name": "별빛 요격대", "short": "별을 쏘는 게임"}
        good = {"fresh": 9, "insight": 3, "afterglow": 3, "joy": 8, "addictive": 8, "copy": 8, "layout": 8, "note": ""}
        low = {**good, "copy": 4, "note": "후킹이 막연함"}
        old = (rs.judge, rg.replan_hook)
        try:
            seen, asked = [], []
            rs.judge = lambda kind, brief: (seen.append(brief), good if len(seen) == 2 else low)[1]
            rg.replan_hook = lambda g, kind, sc, hist, fresh: (asked.append((sc["note"], fresh)), ("별 10개 연속 가능?", "별빛 요격대, 별 10개 연속!"))[1]
            hook, say, why, sc = rg.gate(g, "new", dt.date(2026, 11, 21), "1,240점 넘을 수 있어?", ["a", "b"])
            self.assertEqual((hook, say, why), ("별 10개 연속 가능?", ["별빛 요격대, 별 10개 연속!", "b"], ""))
            self.assertEqual(asked, [("후킹이 막연함", False)])
            self.assertEqual(sc, good)
            rs.judge = lambda kind, brief: low
            rg.replan_hook = lambda *a: None  # 다시 짜기 불가 → 문구 은행
            hook, say, why, sc = rg.gate(g, "new", dt.date(2026, 11, 21), "1,240점 넘을 수 있어?", ["a", "b"])
            self.assertIn("최후 기준", why)
            mid = {**good, "joy": 7, "fresh": 7, "addictive": 7, "copy": 7, "layout": 7}
            rs.judge = lambda kind, brief: mid
            hook, say, why, sc = rg.gate(g, "new", dt.date(2026, 11, 21), "h", ["a", "b"])
            self.assertEqual(why, "")
            self.assertTrue(sc["soft"])  # 통과선 아래지만 최후 기준 이상 → 진행
            rs.judge = lambda kind, brief: None
            self.assertEqual(rg.gate(g, "new", dt.date(2026, 11, 21), "h", ["a"]), ("h", ["a"], "", None))
        finally:
            rs.judge, rg.replan_hook = old

    def test_quality_gate_hooks_batch(self):
        """다시 짜기가 낸 여러 안을 차례로 모두 채점하고, 묶음이 끝나야 다시 짠다."""
        from pipeline import raksil_games as rg, raksil_shorts as rs
        g = {"slug": "x", "name": "하늘 탑 쌓기", "short": "블록 쌓기"}
        good = {"fresh": 9, "insight": 3, "afterglow": 3, "joy": 8, "addictive": 8, "copy": 8, "layout": 8, "note": ""}
        low = {**good, "copy": 4, "note": "막연"}
        old = (rs.judge, rg.replan_hook)
        try:
            seen, asked = [], []
            rs.judge = lambda kind, brief: (seen.append(brief), good if len(seen) == 4 else low)[1]
            rg.replan_hook = lambda g, kind, sc, hist, fresh: (asked.append(1), [(f"후킹{k}", f"탑 대사{k}") for k in range(3)])[1]
            hook, say, why, sc = rg.gate(g, "new", dt.date(2026, 11, 22), "처음", ["a", "b"])
            self.assertEqual((hook, why), ("후킹2", ""))
            self.assertEqual(len(asked), 1)
        finally:
            rs.judge, rg.replan_hook = old


if __name__ == "__main__":
    unittest.main()

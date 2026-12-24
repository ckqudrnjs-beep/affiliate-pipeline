"""주간 성과판(pipeline.scoreboard) 묶기·제안 (2026-11-20)."""
import unittest

from pipeline import scoreboard as s


class ScoreboardTest(unittest.TestCase):
    def test_groups(self):
        self.assertEqual(s.uncle_group("ep-2026-11-20-skit-q", {"ep-2026-11-20-skit-q": "toon"}), "캐릭터 영상(toon)")
        self.assertIn("종료", s.uncle_group("ep-2026-11-14-skit-quiz-a", {}))
        self.assertEqual(s.raksil_group("2026-11-19", "a vs b"), "밸런스게임")
        self.assertEqual(s.raksil_group("2026-11-19-game-bag-new", "[신작] 봉투"), "게임 소개")
        self.assertIn("특별편", s.raksil_group("2026-12-05-special-duel", "총싸움 #shorts"))
        self.assertEqual(s.page_kind("https://don3chon.com/calc/heater"), "calc")
        self.assertEqual(s.page_kind("https://5raksil.com/"), "홈")

    def test_raksil_video_groups(self):
        g = s.raksil_video_group
        self.assertEqual(g("FPS 만들면 (무료 웹게임 개발일지 5일째)"), s.DEVLOG_LONG)
        self.assertEqual(g("에잇섬 오늘 문 열었어요 #shorts"), s.DEVLOG_SHORT)
        self.assertIn("동전 아재", g("탑쌓기 게임 #shorts", "toon"))
        self.assertIn("광고형", g("합치기 게임 | 그 시절 오락실 #2 #shorts", "ad"))
        self.assertEqual(g("5락실 주간 챌린지 #1", long=True), "다른 게임 롱폼 (종료)")
        ids = s.raksil_ids()
        self.assertEqual(ids["NsPBGzIZWg8"], s.DEVLOG_LONG)
        self.assertEqual(ids["ISf_J18Aqbw"], s.DEVLOG_SHORT)

    def test_suggest_skips_ended_and_flags_low_high(self):
        yt = {"5raksil": {"A": [{"views": 1000}, {"views": 1000}], "B": [{"views": 10}, {"views": 10}],
                          "C": [{"views": 300}, {"views": 300}]},
              "uncle": {"x (예전 형식, 종료)": [{"views": 0}, {"views": 0}], "캐릭터 영상(toon)": [{"views": 100}]}}
        tips = "\n".join(s.suggest(yt))
        self.assertIn("'A'", tips)
        self.assertIn("키우기", tips)
        self.assertIn("'B'", tips)
        self.assertNotIn("종료", tips)

    def test_render_runs_on_repo_data(self):
        text = s.render(__import__("datetime").date(2026, 11, 23), s.youtube_groups(), s.search_groups(), s.api_cost(), [])
        self.assertIn("주간 성과판", text)


if __name__ == "__main__":
    unittest.main()

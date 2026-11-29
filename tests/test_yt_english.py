import os
import unittest
from unittest import mock

from pipeline import yt_english as E


class TestYtEnglish(unittest.TestCase):
    def test_split_lyrics_keeps_korean_lyrics(self):
        head, tail = E.split_lyrics("매일 처음처럼 — BEEKAY SONGS\n\n🎤 가사 Lyrics\n\n오늘도 처음처럼\n\n#KPOP")
        self.assertNotIn("오늘도", head)
        self.assertTrue(tail.startswith("🎤 Lyrics (Korean)"))
        self.assertIn("오늘도 처음처럼", tail)
        self.assertEqual(E.split_lyrics("설명만")[1], "")

    def test_valid(self):
        src = "몽글이 밸런스게임\n설치 없이 바로: https://5raksil.com\n#shorts"
        ok = {"title": "Would you rather go out in pajamas or upset a friend?",
              "description": "Mongle's balance game\nPlay now, no install: https://5raksil.com\n#shorts"}
        self.assertEqual(E.valid("잠옷 외출 vs 서운함", src, ok), [])
        self.assertTrue(any("링크" in b for b in E.valid("t", src, {**ok, "description": "no link #shorts"})))
        self.assertTrue(E.valid("t", src, {**ok, "title": "잠옷 외출 vs 서운함 한글 그대로"}))
        self.assertTrue(E.valid("t", src, {**ok, "title": "x" * 101}))
        self.assertTrue(E.valid("t", src, {**ok, "title": "A <b> B"}))
        self.assertTrue(any("#shorts" in b for b in E.valid("t", src, {**ok, "description": "https://5raksil.com"})))

    def test_update_body_keeps_korean_snippet(self):
        sn = {"title": "잠옷 외출 vs 서운함", "description": "한국어 설명", "tags": ["5락실"], "categoryId": "24",
              "channelId": "UCx", "thumbnails": {}}
        b = E.update_body("vid1", sn, {"title": "EN", "description": "EN desc"}, {"ja": {"title": "JA", "description": ""}})
        self.assertEqual(b["snippet"]["title"], "잠옷 외출 vs 서운함")  # 한국어 제목 그대로
        self.assertEqual(b["snippet"]["tags"], ["5락실"])
        self.assertEqual(b["snippet"]["defaultLanguage"], "ko")
        self.assertNotIn("channelId", b["snippet"])
        self.assertEqual(b["localizations"]["en"]["title"], "EN")
        self.assertIn("ja", b["localizations"])  # 다른 언어 번역은 지우지 않음

    def test_disabled_without_key_never_calls_api(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": ""}), \
                mock.patch("pipeline.youtube.api") as api:
            self.assertFalse(E.after_upload("tok", "vid", {"title": "t", "description": "d"}, "raksil"))
            api.assert_not_called()
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "k", "YT_ENGLISH": "0"}):
            self.assertIsNone(E.translate("raksil", "t", "d"))

    def test_after_upload_swallows_errors(self):
        with mock.patch.object(E, "translate", return_value={"title": "EN", "description": "d"}), \
                mock.patch("pipeline.youtube.api", side_effect=RuntimeError("403")):
            self.assertFalse(E.after_upload("tok", "vid", {"title": "t", "description": "d"}, "music"))

    def test_translate_appends_lyrics_and_rejects_bad(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "k", "YT_ENGLISH": "1"}), \
                mock.patch("pipeline.claude_jobs.ask", return_value={"title": "Like the First Time | BEEKAY SONGS",
                                                                     "description": "Original song https://youtu.be/abc"}):
            out = E.translate("music", "매일 처음처럼 | BEEKAY SONGS",
                              "원곡 https://youtu.be/abc\n\n🎤 가사 Lyrics\n\n오늘도\n\n#KPOP")
            self.assertIn("🎤 Lyrics (Korean)", out["description"])
            self.assertIn("오늘도", out["description"])
            bad = E.translate("music", "t", "원곡 https://youtu.be/zzz")
            self.assertIsNone(bad)  # 링크가 빠지면 붙이지 않음

    def test_missing(self):
        items = [{"id": "a", "localizations": {"en": {}}}, {"id": "b"}, {"id": "c", "localizations": {"ja": {}}}]
        self.assertEqual([i["id"] for i in E.missing(items)], ["b", "c"])

    def test_job_cap(self):
        from pipeline import claude_jobs as cj
        self.assertIn("english", cj.JOB_CAP)


if __name__ == "__main__":
    unittest.main()

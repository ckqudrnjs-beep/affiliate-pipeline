"""상태 점검의 자동 글 공백 계산 (2026-12-03 67시간 오경보: 예약 글은 커밋 없이 날짜가 되면 보인다)."""
import datetime as dt
import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import health_check as h  # noqa: E402


class ArticleGapTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = pathlib.Path(self.tmp.name)
        for slug, date, extra in [("a", "2026-11-30", {}), ("b", "2026-12-02", {"scheduled": True}),
                                  ("c", "2026-12-04", {"scheduled": True}), ("d", "2026-12-03", {"status": "draft"})]:
            (root / f"{slug}.json").write_text(json.dumps({"slug": slug, "date": date, **extra}), encoding="utf-8")
        self.folder = str(root)  # 절대 경로라 저장소 경로와 합쳐도 그대로 쓴다

    def tearDown(self):
        self.tmp.cleanup()

    def at(self, s):
        return h.latest_live_article(dt.datetime.fromisoformat(s), self.folder)

    def test_scheduled_article_counts_from_its_date_not_commit(self):
        self.assertEqual(self.at("2026-12-02T23:05:00+00:00").date(), dt.date(2026, 12, 2))  # 12/03 08:05 KST

    def test_future_and_draft_ignored(self):
        self.assertEqual(self.at("2026-12-03T10:00:00+00:00").date(), dt.date(2026, 12, 2))  # 12/03 19:00 KST
        self.assertEqual(self.at("2026-12-03T15:00:00+00:00").date(), dt.date(2026, 12, 4))  # 12/04 00:00 KST

    def test_real_repo_has_live_article(self):
        self.assertIsNotNone(h.latest_live_article(dt.datetime.now(dt.timezone.utc)))


if __name__ == "__main__":
    unittest.main()


class RepeatFailureTest(unittest.TestCase):
    """12/17: 12/16 Dependabot 실패가 고친 뒤에도 다음 날 점검에서 또 알려짐 → 직전 점검 뒤 실패만 알린다."""

    def setUp(self):
        self.orig = h.gh
        self.fail_at = "2026-12-16T06:58:03Z"

        def fake(path):
            if path.startswith("actions/workflows/health.yml/runs"):
                return {"workflow_runs": [{"id": 999, "conclusion": None, "created_at": "2026-12-17T07:35:28Z"},
                                          {"id": 1, "conclusion": "success", "created_at": "2026-12-16T12:43:34Z"}]}
            if path.startswith("actions/workflows?"):
                return {"workflows": [{"id": 7, "name": "Dependabot Updates", "state": "active"}]}
            return {"workflow_runs": [{"conclusion": "failure", "created_at": self.fail_at, "html_url": "u"}]}
        h.gh = fake
        self.now = dt.datetime(2026, 12, 17, 7, 36, tzinfo=dt.timezone.utc)

    def tearDown(self):
        h.gh = self.orig

    def test_already_reported_failure_not_repeated(self):
        self.assertEqual(h.check_workflows(self.now), [])

    def test_new_failure_after_last_check_reported(self):
        self.fail_at = "2026-12-17T01:00:00Z"
        self.assertEqual(len(h.check_workflows(self.now)), 1)

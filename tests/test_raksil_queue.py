import datetime as dt
import json
import os
import pathlib
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from pipeline import raksil_voice as v  # noqa: E402


class QueuedTest(unittest.TestCase):
    """병맛 예약: 그날로 예약해 다시 올린 편(샘플 장부 for_date)이 config id 보다 먼저, 지워진 영상이면 그날 쉼."""

    def run_queued(self, samples, items):
        d = pathlib.Path(tempfile.mkdtemp())
        cfg, log, sl = d / "c.json", d / "l.json", d / "s.json"
        cfg.write_text(json.dumps({"time": [12, 30], "queue": {"2026-12-18": {"id": "OLD", "slug": "dodge", "title": "t #2"}}}))
        sl.write_text(json.dumps(samples))
        calls = []

        def api(tok, method, url, body=None):
            calls.append((method, url, body))
            return {"items": items} if method == "GET" else {}
        with mock.patch.object(v, "CFG", cfg), mock.patch.object(v, "LOG", log), mock.patch.object(v, "SAMPLE_LOG", sl), \
                mock.patch.object(v, "_yt_token", return_value="tok"), mock.patch("pipeline.youtube.api", api), \
                mock.patch.dict(os.environ, {"RAKSIL_YT_ENABLED": "true"}), \
                mock.patch("pipeline.claude_jobs.notify", lambda m: None, create=True):
            rc = v.publish_queued(dt.date(2026, 12, 18))
        return rc, calls, (json.loads(log.read_text()) if log.exists() else {})

    def test_fresh_upload_wins(self):
        rc, calls, log = self.run_queued({"a": {"id": "NEW", "for_date": "2026-12-18"}}, [{"snippet": {"title": "x"}, "status": {}}])
        self.assertEqual(rc, 0)
        self.assertIn("id=NEW", calls[0][1])
        self.assertEqual(log["2026-12-18"]["id"], "NEW")

    def test_deleted_video_skips_day(self):
        rc, calls, log = self.run_queued({}, [])
        self.assertEqual(rc, 1)
        self.assertEqual([c[0] for c in calls], ["GET"])
        self.assertEqual(log, {})


if __name__ == "__main__":
    unittest.main()

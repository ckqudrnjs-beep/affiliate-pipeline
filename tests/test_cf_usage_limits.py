"""사용량 알림 기준 = 무료 요금제 하루 한도 (BK 2027-01-01 Workers Paid 해지)."""
import datetime as dt
import importlib.util
import pathlib
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cf_usage_alert", ROOT / "scripts/cf_usage_alert.py")
cf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cf)


class CfUsageTest(unittest.TestCase):
    def test_free_daily_limits(self):
        self.assertEqual({k: v[1] for k, v in cf.LIMITS.items()},
                         {"req": 100_000, "read": 5_000_000, "write": 100_000, "do_req": 100_000, "do_gbs": 13_000})

    def test_note_has_no_upgrade_ask(self):
        self.assertNotIn("Plans", cf.NOTE)
        self.assertIn("오전 9시", cf.NOTE)

    def test_usage_sums_and_survives_missing_breakdown(self):
        def gql(token, q, v):
            if "scriptName" in q:
                return None
            if "FunctionsInvocations" in q or "workersInvocations" in q:
                return {"viewer": {"accounts": [{"x": [{"sum": {"requests": 5}}]}]}}
            return None
        with mock.patch.object(cf, "gql", gql):
            u = cf.usage("t", "a", dt.datetime(2026, 12, 26, tzinfo=dt.timezone.utc))
        self.assertEqual(u["req"], 10)
        self.assertIsNone(u["read"])


if __name__ == "__main__":
    unittest.main()

"""사용량 알림 기준 = Workers Paid 한 달 포함량 ÷ 30 (BK 12/24 유료 전환, 12/26 잘못 온 알림)."""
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
    def test_no_alarm_at_70k(self):
        self.assertLess(70_239 * 100 / cf.LIMITS["req"][1], 70)
        self.assertGreater(cf.LIMITS["do_req"][1], 30_000)

    def test_note_has_no_upgrade_ask(self):
        self.assertNotIn("Plans", cf.NOTE)
        self.assertNotIn("무료 한도", cf.NOTE)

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

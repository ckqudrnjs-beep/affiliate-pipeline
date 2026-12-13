import datetime as dt
import json
import pathlib
import tempfile
import unittest
from unittest import mock

from pipeline import claude_jobs as C, cost_review as R


class CostReviewTest(unittest.TestCase):
    def test_credit_by_cycle(self):
        # 11/15 회차 = Max 100달러, 12/15 회차부터 울트라 200달러 (config/paid_services.json)
        self.assertEqual(C.credit_usd(dt.date(2026, 12, 13)), 100)
        self.assertEqual(C.credit_usd(dt.date(2026, 12, 20)), 200)
        self.assertEqual(C.cap_usd(dt.date(2026, 12, 13)), 95)
        with mock.patch.dict("os.environ", {"CLAUDE_CYCLE_CREDIT": "150"}):
            self.assertEqual(C.cap_usd(dt.date(2026, 12, 20)), 145)

    def test_budget_uses_cycle_cap(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(C, "USAGE_DIR", pathlib.Path(d)):
            day = dt.date(2026, 12, 20)
            C.record(day, "fix", C.OPUS, {"input_tokens": 0, "output_tokens": 5_000_000})  # 100달러
            C.check_budget(day, "polish", 50)  # 200달러 회차라 아직 됨
            with self.assertRaises(C.BudgetError):
                C.check_budget(day, "polish", 96)

    def test_ultra_verdict(self):
        w = lambda d, p, hit=False: {"week_of": d, "weekly_pct": p, "hit_limit": hit}
        self.assertEqual(R.ultra_verdict([w("2026-12-14", 30)], 0, dt.date(2026, 12, 20))["verdict"], "판단 보류")
        self.assertEqual(R.ultra_verdict([w("2026-12-14", 30), w("2026-12-21", 70)], 0, dt.date(2026, 12, 28))["verdict"], "유지")
        self.assertEqual(R.ultra_verdict([w("2026-12-14", 35), w("2026-12-21", 38)], 0, dt.date(2026, 12, 28))["verdict"], "하향 추천(Max)")
        self.assertEqual(R.ultra_verdict([w("2026-12-14", 20), w("2026-12-21", 30, True)], 0, dt.date(2026, 12, 28))["verdict"], "유지")
        v = R.ultra_verdict([], 180, dt.date(2026, 12, 28))
        self.assertEqual((v["credit_back"], v["extra_usd"]), (80, 20))

    def test_report_runs(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(C, "USAGE_DIR", pathlib.Path(d)):
            day = dt.date(2027, 1, 10)
            C.record(day, "toon", C.OPUS, {"input_tokens": 0, "output_tokens": 100_000})
            out = R.report(day)
        self.assertIn("API 크레딧", out)
        self.assertIn("200달러 중", out)
        self.assertIn("사라짐", out)  # 거의 안 써서 남는 돈 경고


if __name__ == "__main__":
    unittest.main()

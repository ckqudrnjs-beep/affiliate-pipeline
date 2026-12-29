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
        # 12/13 BK Console: 12/15 회차 = Max 100(1/11 만료) + 울트라 105.05(1/13 만료), 쓸 기한은 이른 쪽
        self.assertAlmostEqual(C.credit_usd(dt.date(2026, 12, 20)), 205.05)
        self.assertEqual(C.spend_by(dt.date(2026, 12, 20)), dt.date(2027, 1, 10))  # 1/11 오후 만료 → 전날까지
        self.assertEqual(C.spend_by(dt.date(2026, 12, 13)), dt.date(2026, 12, 13))  # 12/14 09:00 만료
        # 확인 안 된(confirmed=false) 금액은 상한에 안 씀
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "p.json"
            f.write_text(json.dumps({"claude_api_credit": [{"from": "2026-11-15", "usd": 100}, {"from": "2026-12-15", "usd": 300, "confirmed": False}]}))
            with mock.patch.object(C, "PAID", f):
                self.assertEqual(C.credit_usd(dt.date(2026, 12, 20)), 100)
        self.assertEqual(C.cap_usd(dt.date(2026, 12, 13)), 95)
        paid = json.loads(R.PAID.read_text(encoding="utf-8"))
        self.assertEqual(paid["api_cycle_day"], C.CYCLE_DAY)  # 회차 시작일이 코드와 같아야 장부가 맞음
        with mock.patch.dict("os.environ", {"CLAUDE_CYCLE_CREDIT": "150"}):
            self.assertEqual(C.cap_usd(dt.date(2026, 12, 20)), 145)

    def test_budget_uses_cycle_cap(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(C, "USAGE_DIR", pathlib.Path(d)), \
                mock.patch.dict("os.environ", {"CLAUDE_CYCLE_CREDIT": "200"}):
            day = dt.date(2026, 12, 20)
            C.record(day, "fix", C.OPUS, {"input_tokens": 0, "output_tokens": 5_000_000})  # 100달러
            C.check_budget(day, "polish", 50)  # 200달러 회차라 아직 됨
            with self.assertRaises(C.BudgetError):
                C.check_budget(day, "polish", 96)

    def test_ultra_verdict(self):
        w = lambda d, p, hit=False: {"week_of": (dt.date.fromisoformat(d) - dt.timedelta(days=6)).isoformat(), "seen": d, "weekly_pct": p, "hit_limit": hit}
        self.assertEqual(R.ultra_verdict([w("2027-01-18", 30)], 0, dt.date(2027, 1, 19))["verdict"], "판단 보류 → 기본은 유지")
        self.assertEqual(R.ultra_verdict([w("2027-01-18", 30), w("2027-01-25", 70)], 0, dt.date(2027, 1, 26))["verdict"], "유지")
        self.assertEqual(R.ultra_verdict([w("2027-01-18", 35), w("2027-01-25", 38)], 0, dt.date(2027, 1, 26))["verdict"], "하향 추천(Max)")
        self.assertEqual(R.ultra_verdict([w("2027-01-18", 20), w("2027-01-25", 30, True)], 0, dt.date(2027, 1, 26))["verdict"], "유지")
        five = [w("2027-01-18", 20), {**w("2027-01-25", 30), "hit_5h": True}]
        self.assertEqual(R.ultra_verdict(five, 0, dt.date(2027, 1, 26))["verdict"], "유지")  # Max 는 5시간 한도가 있음
        self.assertEqual(R.ultra_verdict([{**w("2027-01-11", 3), "judge": False}, w("2027-01-18", 30)], 0, dt.date(2027, 1, 19))["verdict"], "판단 보류 → 기본은 유지")
        # Duet 기간(1/9 까지)·초기화 직후(수요일) 화면은 판정에 안 씀
        self.assertTrue(R.ultra_verdict([w("2026-12-21", 10), w("2026-12-28", 10)], 0, dt.date(2027, 1, 5))["verdict"].startswith("판단 보류"))
        self.assertTrue(R.ultra_verdict([w("2027-01-20", 10), w("2027-01-27", 10)], 0, dt.date(2027, 1, 28))["verdict"].startswith("판단 보류"))
        self.assertTrue(R.ultra_verdict([w("2027-01-19", 0), w("2027-01-26", 0)], 0, dt.date(2027, 1, 27))["verdict"].startswith("판단 보류"))  # 화요일 = 초기화 뒤
        self.assertTrue(R.ultra_verdict([w("2027-01-11", 10), w("2027-01-18", 10)], 0, dt.date(2027, 1, 19))["verdict"].startswith("판단 보류"))  # 1/11 주는 Duet 낀 주
        v = R.ultra_verdict([], 180, dt.date(2027, 1, 26))
        self.assertEqual((v["credit_back"], v["extra_usd"]), (80, 20))

    def test_report_runs(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(C, "USAGE_DIR", pathlib.Path(d)), \
                mock.patch.dict("os.environ", {"CLAUDE_CYCLE_CREDIT": "200"}):
            early = dt.date(2026, 12, 20)
            C.record(early, "toon", C.OPUS, {"input_tokens": 0, "output_tokens": 100_000})
            out_early = R.report(early)
            out = R.report(dt.date(2027, 1, 10))
        self.assertIn("200달러 중", out)
        self.assertIn("⚠️", out)  # 회차 끝 5일 전, 거의 안 써서 남는 돈 경고
        self.assertIn("동전이 대본", out)  # 한국어 이름
        self.assertNotIn("⚠️", out_early)  # 회차 초반엔 경고로 BK 시간을 잡아먹지 않음
        self.assertIn("앞으로 Pro 로 바꾼다", out)  # 12/29 BK 가 Pro 로 정함 → 울트라 판정 대신 변경 안내
        self.assertNotIn("울트라 유지 판단", out)

    def test_fable_warn(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(R, "USAGE_LOG", pathlib.Path(d) / "u.json"):
            (pathlib.Path(d) / "u.json").write_text(json.dumps([{"week_of": "2026-12-15", "seen": "2026-12-18", "fable_pct": 72}]))
            self.assertIn("Fable 칸 72%", R.report(dt.date(2026, 12, 18)))

    def test_pro_has_no_api_credit(self):
        # BK 12/29 앞으로 Pro: 1/15 회차부터 크레딧 0 → API 작업은 호출 전에 건너뜀
        with mock.patch.dict("os.environ", {"CLAUDE_CYCLE_CREDIT": ""}), tempfile.TemporaryDirectory() as d, \
                mock.patch.object(C, "USAGE_DIR", pathlib.Path(d)):
            self.assertEqual(C.cap_usd(dt.date(2027, 1, 20)), 0)
            with self.assertRaises(C.BudgetError):
                C.check_budget(dt.date(2027, 1, 20), "english", 0.03)

    def test_job_names_korean(self):
        for job in C.JOB_CAP:
            self.assertIn(job, R.JOB_KO)

    def test_claude_budget_cap_is_max(self):
        # BK 12/13: Claude 구독은 Max(월 100달러)까지가 한도, 나머지는 5만원 규칙
        base = {"krw_per_usd": 1450, "budget_krw_month": 50000, "claude_cap_usd_month": 100}
        ultra = {**base, "subscriptions": [{"name": "Claude 울트라", "usd_month": 200}, {"name": "Meshy Pro", "krw_month": 31756}]}
        lines = R.budget_lines(ultra)
        self.assertEqual(len(lines), 1)
        self.assertIn("Max", lines[0])
        maxp = {**base, "subscriptions": [{"name": "Claude Max", "usd_month": 100}, {"name": "Meshy Pro", "krw_month": 31756}]}
        self.assertEqual(R.budget_lines(maxp), [])
        many = {**maxp, "subscriptions": maxp["subscriptions"] + [{"name": "X", "krw_month": 30000}]}
        self.assertIn("Meshy", R.budget_lines(many)[0])

    def test_elevenlabs_lines(self):
        # BK 12/17: ElevenLabs 크레딧 아껴 쓰기 — 남은 양·하루 몫·쇼츠 편수, 70% 경고, 초기화 지나면 새 기록
        paid = {"credits": [{"name": "ElevenLabs 크레딧", "monthly": 40000, "next_reset": "2027-01-14",
                             "per_short_cap": 800, "month_cap": 30000, "warn_pct": 70}]}
        log = [{"seen": "2026-12-17", "used": 8356, "limit": 40000, "reset": "2027-01-14"}]
        lines = R.eleven_lines(paid, log, dt.date(2026, 12, 17))
        self.assertIn("21,644", lines[0])   # 30,000 - 8,356
        self.assertIn("쇼츠 약 27편", lines[0])
        self.assertEqual(len(lines), 1)
        hi = [{**log[0], "used": 29000}]
        self.assertTrue(any("70%" in x for x in R.eleven_lines(paid, hi, dt.date(2026, 12, 17))))
        self.assertIn("초기화가 지남", R.eleven_lines(paid, log, dt.date(2027, 1, 15))[0])
        self.assertTrue(any("4일" in x for x in R.eleven_lines(paid, log, dt.date(2026, 12, 22))))
        self.assertEqual(R.eleven_lines({}, log, dt.date(2026, 12, 17)), [])


if __name__ == "__main__":
    unittest.main()

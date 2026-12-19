import datetime as dt
import json
import pathlib
import unittest

from pipeline import shorts_radar as S


class ShortsRadarTest(unittest.TestCase):
    def test_config_valid(self):
        cfg = json.loads(pathlib.Path(__file__).resolve().parent.parent.joinpath("config/uncle_shorts_topics.json").read_text(encoding="utf-8"))
        ids = [t["id"] for t in cfg["topics"]]
        self.assertEqual(len(ids), len(set(ids)))
        for t in cfg["topics"]:
            self.assertTrue(t["keywords"])
            if not t.get("done"):
                self.assertTrue(t["sources"] and all(s["quote"] and s["url"].startswith("https://") for s in t["sources"]), t["id"])

    def test_rank_volume_rise_and_done_last(self):
        cfg = {"topics": [{"id": "a", "hook": "A", "keywords": ["가"], "peak": []},
                          {"id": "b", "hook": "B", "keywords": ["나", "다"], "peak": []},
                          {"id": "c", "hook": "C", "keywords": ["라"], "peak": [], "done": "ep"}]}
        d = dt.date(2026, 12, 18)
        rows = S.rank(cfg, d, {"가": 1000, "나": 500, "다": 600, "라": 99999}, {"a": 1000, "b": 500})
        self.assertEqual([r["id"] for r in rows], ["b", "a", "c"])  # b: 1100 & rising; done last
        self.assertEqual(rows[0]["top_keyword"], "다")
        self.assertEqual(rows[0]["rise"], 1.0)
        self.assertEqual([r["id"] for r in S.rank(cfg, d, None, {})][:1], ["a"])
        self.assertIn("B", S.render(rows, d, "t"))


class RisingTest(unittest.TestCase):
    def test_rising_new_and_growth(self):
        now = {"2027 최저시급": 5000, "청년적금": 3000, "월급날": 500, "연금": 2000}
        before = {"청년적금": 1000, "연금": 2500, "월급날": 100}
        r = S.rising(now, before)
        self.assertEqual([x["q"] for x in r], ["2027 최저시급", "청년적금"])  # 새로 > +200%; 줄어든 말·1천 미만 빠짐
        self.assertEqual(r[0]["change"], "새로")
        self.assertEqual(r[1]["change"], "+200%")
        self.assertEqual([x["q"] for x in S.rising(now, {})][:1], ["2027 최저시급"])  # 첫 주는 검색 수 순
        self.assertIn("급상승", S.render([], dt.date(2026, 12, 21), "t", r))

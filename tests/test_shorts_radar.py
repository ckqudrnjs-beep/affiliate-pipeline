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

import datetime as dt
import json
import pathlib
import unittest

from pipeline import keyword_radar as K


class KeywordRadarTest(unittest.TestCase):
    def test_config_in_scope_and_valid(self):
        cfg = json.loads(pathlib.Path(__file__).resolve().parent.parent.joinpath("config/search_keywords.json").read_text(encoding="utf-8"))
        qs = [k["q"] for k in cfg["keywords"]]
        self.assertEqual(len(qs), len(set(qs)))
        for k in cfg["keywords"]:
            self.assertTrue(k["peak"] and all(1 <= m <= 12 for m in k["peak"]), k)

    def test_season_prefers_coming_months(self):
        d = dt.date(2026, 12, 14)
        self.assertEqual(K.season_score([12], d), 1.0)
        self.assertEqual(K.season_score([1], d), 0.8)
        self.assertEqual(K.season_score([2], d), 0.4)
        self.assertEqual(K.season_score([7], d), 0.0)

    def test_rank_by_volume_and_covered_last(self):
        cfg = {"keywords": [{"q": "작은말", "peak": [12]}, {"q": "큰말", "peak": [7]}, {"q": "전기요금 누진제", "peak": [12]}]}
        arts = [{"slug": "e", "title": "전기요금 누진제, 400kWh에서", "keywords": []}]
        d = dt.date(2026, 12, 14)
        rows = K.rank(cfg, arts, d, {"작은말": 300, "큰말": 50000, "전기요금 누진제": 9000})
        self.assertEqual([r["q"] for r in rows], ["큰말", "작은말", "전기요금 누진제"])  # 이미 쓴 글은 맨 뒤
        self.assertEqual(rows[-1]["covered"], "e")
        self.assertEqual([r["q"] for r in K.rank(cfg, arts, d, None)][:1], ["작은말"])  # 키 없으면 계절 달력
        self.assertIn("큰말", K.render(rows, d, "테스트", [{"q": "연관", "volume": 1200}]))

    def test_volumes_parses_api(self):
        calls = []
        def fake(path, query, *a):
            calls.append(query)
            return {"keywordList": [{"relKeyword": "자동차세연납", "monthlyPcQcCnt": 1000, "monthlyMobileQcCnt": "< 10"},
                                    {"relKeyword": "자동차세", "monthlyPcQcCnt": 20, "monthlyMobileQcCnt": 30}]}
        orig, K._ad_get = K._ad_get, fake
        try:
            K.time.sleep = lambda s: None
            vol, rel = K.volumes(["자동차세 연납"], "k", "s", "c")
        finally:
            K._ad_get = orig
        self.assertEqual(vol["자동차세 연납"], 1005)
        self.assertEqual(rel, [{"q": "자동차세", "volume": 50}])
        self.assertIn("%EC%9E%90%EB%8F%99%EC%B0%A8%EC%84%B8%EC%97%B0%EB%82%A9", calls[0])  # 띄어쓰기 빼고 보냄

    def test_promote_topics_puts_keywords_first(self):
        rows = [{"q": "자동차세 연납", "covered": ""}, {"q": "가계부", "covered": ""}, {"q": "전기요금 누진제", "covered": "e"}]
        topics = [{"q": "옛 글", "done": True}, {"q": "대기전력 한 달 전기요금", "done": False},
                  {"q": "자동차세 연납 1월에 하면 얼마", "done": False, "draft": "x"}]
        out = K.promote_topics(rows, topics)
        todo = [t for t in out if not t["done"]]
        self.assertEqual([t.get("search") for t in todo[:2]], ["자동차세 연납", "가계부"])
        self.assertEqual(todo[0]["draft"], "x")                 # 있던 질문을 그대로 올림
        self.assertEqual(todo[1]["from"], "radar")              # 없으면 새로 만듦
        self.assertEqual(len(out), 4)

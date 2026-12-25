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
        # 다음 주: 순위에서 빠진 레이더 주제는 지우고, 남은 주제의 순위 표시도 지운다
        out2 = K.promote_topics([{"q": "자동차세 연납", "covered": ""}], out, n=1)
        self.assertNotIn("가계부", [t.get("search") for t in out2])
        self.assertEqual([t.get("rank") for t in out2 if not t["done"]], [1, None])

    def test_covered_uses_title_or_search_only(self):
        arts = [{"slug": "g", "title": "귀성길 준비, 4시간 운전이면", "keywords": ["귀성길 운전 준비", "겨울 타이어 공기압"]},
                {"slug": "s", "title": "다른 제목", "search": "수도 동파", "keywords": []}]
        self.assertEqual(K.covered("겨울 타이어 공기압", arts), "")
        self.assertEqual(K.covered("수도 동파", arts), "s")
        self.assertEqual(K.covered("귀성길 준비", arts), "g")
        real = K.load_articles()
        for q, slug in (("난방비 아끼는 법", "winter-heating-bill-saving-habits"), ("온풍기 전기세", "heater-electric-bill"),
                        ("겨울 타이어 공기압", None), ("보조배터리 기내 반입", None)):
            got = K.covered(q, real)
            self.assertEqual(got, slug or "", (q, got))  # None = 곁가지 키워드로만 나온 글은 '이미 씀' 아님
        self.assertEqual(K.covered("결로 없애는 법", [], "veranda-condensation-diary"), "veranda-condensation-diary")

    def test_tax_keywords_not_promoted(self):
        rows = [{"q": "자동차세 납부 기간", "covered": "", "source": "위택스"}, {"q": "가계부 쓰는 법", "covered": ""}]
        out = K.promote_topics(rows, [])
        self.assertEqual([t["search"] for t in out], ["가계부 쓰는 법"])
        self.assertTrue(out[0]["q"].endswith("?"))

    def test_volume_cap_and_competition(self):
        cfg = {"keywords": [{"q": "큰말", "peak": [12]}, {"q": "중간말", "peak": [12]}]}
        K.COMP.update({"큰말": "높음", "중간말": "낮음"})
        rows = K.rank(cfg, [], dt.date(2026, 12, 14), {"큰말": 500000, "중간말": 20000})
        self.assertEqual(rows[0]["q"], "중간말")  # 50만 회라도 3만에서 멈추고 경쟁 높음은 깎임
        K.COMP.clear()

    def test_tax_keywords_have_source(self):
        cfg = json.loads(pathlib.Path(__file__).resolve().parent.parent.joinpath("config/search_keywords.json").read_text(encoding="utf-8"))
        src = {k["q"] for k in cfg["keywords"] if k.get("source")}
        for k in cfg["keywords"]:
            if any(w in k["q"] for w in ("연말정산", "자동차세", "재산세", "소득세", "장려금", "건강보험")):
                self.assertIn(k["q"], src)
            self.assertNotIn("광군제", k["q"])

    def test_ask_only_prints(self):
        """고른 말만 재기(--ask): 표만 만들고 순위 파일은 그대로. 키가 없으면 1로 끝남"""
        import os
        from unittest import mock
        with mock.patch.object(K, "volumes", return_value=({"총게임": 900, "웹게임 추천": 1200}, [{"q": "플래시게임", "volume": 5000}])), \
             mock.patch.object(K, "OUT") as o, mock.patch.object(K, "DOC") as d, mock.patch.dict(os.environ, {n: "x" for n in ("NAVER_AD_API_KEY", "NAVER_AD_SECRET", "NAVER_AD_CUSTOMER_ID")}):
            t = K.ask(["총게임", "웹게임 추천"], "a", "b", "c")
            self.assertEqual(K.main(["--ask", "총게임, 웹게임 추천"]), 0)
            o.write_text.assert_not_called(); d.write_text.assert_not_called()
        self.assertLess(t.index("웹게임 추천"), t.index("총게임"))
        self.assertIn("| (연관) 플래시게임 | 5,000 |", t)
        with mock.patch.dict(os.environ, {n: "" for n in ("NAVER_AD_API_KEY", "NAVER_AD_SECRET", "NAVER_AD_CUSTOMER_ID")}):
            self.assertEqual(K.main(["--ask", "총게임"]), 1)

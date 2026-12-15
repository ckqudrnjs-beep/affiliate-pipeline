import datetime as dt
import json
import pathlib
import unittest

from pipeline import articles, sources as S

ROOT = pathlib.Path(__file__).resolve().parent.parent


def work(title, venue="PLoS ONE", host="Public Library of Science", cited=50, doi="https://doi.org/10.1/x", abstract="thermostat heating energy savings"):
    return {"title": title, "doi": doi, "publication_year": 2019, "cited_by_count": cited,
            "primary_location": {"source": {"display_name": venue, "host_organization_name": host, "is_in_doaj": True}},
            "abstract_inverted_index": {w: [i] for i, w in enumerate(abstract.split())},
            "authorships": [{"author": {"display_name": n}} for n in ("A Kim", "B Lee", "C Park")]}


class SourcesTest(unittest.TestCase):
    def test_config_has_en_and_tag(self):
        kws = json.loads((ROOT / "config/search_keywords.json").read_text(encoding="utf-8"))["keywords"]
        tags = json.loads((ROOT / "config/official_sources.json").read_text(encoding="utf-8"))["tags"]
        for k in kws:
            self.assertTrue(k.get("en"), k["q"])
            self.assertIn(k.get("tag"), tags, k["q"])
        for lst in tags.values():
            for o in lst:
                self.assertTrue(o["url"].startswith("https://"), o)

    def test_abstract_and_quality(self):
        self.assertEqual(S.abstract({"b": [1], "a": [0]}), "a b")
        self.assertTrue(S.quality_ok(work("Thermostat heating")))
        self.assertFalse(S.quality_ok(work("x", venue="International Journal of Research in X", host="")))  # 막는 저널
        self.assertFalse(S.quality_ok(work("x", host="Unknown Press", cited=12)))                            # 모르는 곳은 100회 또는 DOAJ+15회
        self.assertFalse(S.quality_ok({**work("x"), "doi": None}))

    def test_relevance_drops_off_topic(self):
        en = "tire pressure cold temperature fuel economy safety"
        self.assertEqual(S.relevance(work("Recycling waste tires into rubber", abstract="rubber recycling"), en), 0.0)
        self.assertGreaterEqual(S.relevance(work("Tire pressure and fuel economy in cold temperature",
                                                 abstract="tire pressure cold temperature fuel economy safety"), en), 0.5)

    def test_find_papers_checks_doi(self):
        data = {"results": [work("Programmable thermostat heating energy savings", doi="https://doi.org/10.1/a"),
                            work("Thermostat heating energy savings study", doi="https://doi.org/10.1/b")]}
        got = S.find_papers("thermostat heating energy savings", fetch=lambda u: data, check=lambda d: d.endswith("/a"))
        self.assertEqual([p["url"] for p in got], ["https://doi.org/10.1/a"])  # DOI 없는 것은 뺌
        self.assertEqual(got[0]["authors"][:2], ["A Kim", "B Lee"])
        pack = S.build_pack({"q": "난방비 아끼는 법", "en": "thermostat heating energy savings", "tag": "energy"},
                            {"energy": [{"name": "한국에너지공단", "url": "https://ok"}, {"name": "죽은 곳", "url": "https://dead"}]},
                            dt.date(2026, 12, 15), check=lambda d: True, ok=lambda u: u == "https://ok", fetch=lambda u: data)
        self.assertEqual([o["name"] for o in pack["official"]], ["한국에너지공단"])  # 안 열리는 주소는 뺌
        self.assertEqual(len(S.pack_urls(pack)), 3)

    def test_off_topic_pairs_dropped(self):  # 감독관 12/15 실측에서 붙었던 엉뚱한 논문
        kws = {k["q"]: k for k in json.loads((ROOT / "config/search_keywords.json").read_text(encoding="utf-8"))["keywords"]}
        bad = {"온풍기 전기세": ("Plasma-based space electric propulsion", "electric propulsion space plasma power"),
               "김장 비용": ("Antifungal lactic acid bacteria from kimchi", "kimchi lactic acid bacteria antifungal food"),
               "보조배터리 기내 반입": ("Battery safety for large-scale storage systems", "lithium battery safety grid storage"),
               "입학 준비 비용": ("Test scores in Indian schools", "school test scores India students"),
               "명절 용돈": ("Cash transfers in Niger", "cash transfer program Niger households"),
               "자동차 배터리 방전": ("Lithium-ion battery fast charging review", "lithium ion fast charging electric vehicle")}
        for q, (title, abs_) in bad.items():
            data = {"results": [work(title, abstract=abs_)]}
            self.assertEqual(S.find_papers(kws[q]["en"], fetch=lambda u, d=data: d, check=lambda d: True, must=kws[q].get("must")), [], q)
        self.assertFalse(S.quality_ok(work("x", venue="IOSR Journal of Business and Management", host="IOSR", cited=60)))
        self.assertFalse(S.quality_ok(work("x", venue="Psychology", host="Scientific Research Publishing", cited=60)))

    def test_must_and_merge_and_targets(self):
        w = work("Lithium-ion battery fast charging review", abstract="lithium ion battery fast charging")
        self.assertFalse(S.must_ok(w, [["aircraft", "flight"]]))
        self.assertTrue(S.must_ok(work("Power bank fires on aircraft", abstract="cabin flight battery"), [["aircraft", "flight"]]))
        old = {"papers": [{"url": "u1"}, {"url": "bad"}], "official": [{"url": "o1"}]}
        m = S.merge(old, {"papers": [{"url": "u2"}], "official": []}, cited={"u1", "o1"})
        self.assertEqual({p["url"] for p in m["papers"]}, {"u1", "u2"})   # 글이 인용한 옛 자료만 남기고, 나머지는 새로 모은 것
        self.assertEqual(m["official"], [{"url": "o1"}])
        kws = {"a": {"q": "a"}, "b": {"q": "b"}, "c": {"q": "c"}, "t": {"q": "t"}}
        got = S.targets([{"search": "a", "done": False}, {"search": "b", "done": True}], kws,
                        [{"q": "t", "covered": "", "source": "위택스"}, {"q": "c", "covered": ""}, {"q": "a", "covered": ""}, {"q": "b", "covered": "x"}])
        self.assertEqual([k["q"] for k in got], ["a", "c"])

    def test_validate_sources_only_from_pack(self):
        pack = {"search": "가계부 쓰는 법", "papers": [{"kind": "paper", "url": "https://doi.org/10.1/a", "title": "T", "venue": "V",
                                                     "year": 2019, "authors": ["A", "B", "C"],
                                                     "abstract": "Households that tracked expenses   weekly saved more than those who did not."}],
                "official": [{"kind": "official", "name": "통계청 KOSIS", "url": "https://kosis.kr/"}]}
        orig = articles._PACKS
        articles._PACKS = {"가계부 쓰는 법": pack}
        try:
            body = "PLOS ONE 2019년 논문을 읽어 보니 … 통계청 KOSIS 에서 확인해 보니 …"
            paper = {"url": "https://doi.org/10.1/a", "cite": "PLOS ONE 2019년 논문", "evidence": "tracked expenses weekly saved more"}
            a = {"date": "2026-12-18", "search": "가계부 쓰는 법", "body": body,
                 "sources": [paper, {"url": "https://kosis.kr/", "cite": "통계청 KOSIS"}]}
            self.assertEqual(articles.source_problems(a), [])
            self.assertEqual(articles.source_problems({**a, "sources": [paper]}), [])                           # 1개도 됨
            fake = {**a, "sources": a["sources"] + [{"url": "https://doi.org/10.9/fake", "cite": "통계청 KOSIS"}]}
            self.assertTrue(any("꾸러미에 없는" in e for e in articles.source_problems(fake)))                   # 가짜 인용
            self.assertTrue(any("꾸러미에 없는" in e for e in articles.source_problems({**fake, "date": "2026-12-01"})))  # 옛 날짜도
            self.assertTrue(articles.source_problems({**a, "body": "출처 이름 없음"}))                           # 본문에서 불러야
            bad_ev = {**paper, "evidence": "tracking expenses doubles savings for everyone"}
            self.assertTrue(any("evidence" in e for e in articles.source_problems({**a, "sources": [bad_ev]})))  # 초록 밖 주장
            self.assertTrue(articles.source_problems({**a, "sources": []}))                                      # 꾸러미 있으면 출처 필요
            self.assertEqual(articles.source_problems({**a, "sources": [], "no_source_reason": "맞는 자료 없음"}), [])
            self.assertEqual(articles.source_problems({**a, "date": "2026-12-17", "sources": []}), [])          # 옛 글
            self.assertEqual(articles.source_problems({**a, "search": "꾸러미 없는 말", "sources": []}), [])     # 꾸러미 없으면 예전대로
            h = articles.refs_html(fake)
            self.assertIn("삼촌이 참고한 자료", h)
            self.assertIn("A, B 외 (2019). T. <i>V</i>", h)
            self.assertNotIn("fake", h)
            ld = articles.ld(fake | {"slug": "s", "title": "t", "desc": "d"}, "https://x")
            self.assertEqual(ld["citation"], ["https://doi.org/10.1/a", "https://kosis.kr/"])                 # 확인 안 된 주소는 안 나감
        finally:
            articles._PACKS = orig

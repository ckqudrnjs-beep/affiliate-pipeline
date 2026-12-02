import datetime as dt
import pathlib
import unittest

from pipeline import youtube as yt

KST = yt.KST


class YoutubeTest(unittest.TestCase):
    def test_queue_passes_compliance_and_files_exist(self):
        for row in yt.load_queue():
            desc = yt.build_description(row)
            self.assertEqual(yt.check(row, desc), [], row["slug"])
            self.assertTrue((yt.MEDIA / f"{row['slug']}.mp4").exists(), row["slug"])

    def test_check_rejects_missing_disclosure(self):
        row = {"title": "딸깍 스탠드", "intro": "x", "price_date": "11/9"}
        self.assertIn("제목이 [광고]로 시작하지 않음", yt.check(row, yt.build_description(row)))
        self.assertTrue(yt.check({"title": "[광고] a"}, "설명\n광고"))

    def test_first_slot_is_tomorrow_evening(self):
        now = dt.datetime(2026, 11, 9, 10, 0, tzinfo=KST)
        self.assertEqual(yt.next_slot({}, now, 2), dt.datetime(2026, 11, 10, 19, 0, tzinfo=KST))

    def test_slots_are_spaced(self):
        now = dt.datetime(2026, 11, 10, 10, 0, tzinfo=KST)
        log = {"a": {"publish_at": "2026-11-10T19:00:00+09:00"}}
        self.assertEqual(yt.next_slot(log, now, 2), dt.datetime(2026, 11, 12, 19, 0, tzinfo=KST))

    def test_slot_after_publish_now_is_next_evening(self):
        now = dt.datetime(2026, 11, 11, 19, 50, tzinfo=KST)
        log = {"a": {"publish_at": "2026-11-11T19:48:00+09:00"}}
        self.assertEqual(yt.next_slot(log, now, 1), dt.datetime(2026, 11, 12, 19, 0, tzinfo=KST))

    def test_pick_skips_uploaded(self):
        q = [{"slug": "a"}, {"slug": "b"}]
        self.assertEqual(yt.pick(q, {"a": {}})["slug"], "b")
        self.assertIsNone(yt.pick(q, {"a": {}, "b": {}}))

    def test_body_is_private_scheduled(self):
        row = yt.load_queue()[0]
        body = yt.video_body(row, yt.build_description(row), dt.datetime(2026, 11, 10, 19, 0, tzinfo=KST))
        self.assertEqual(body["status"]["privacyStatus"], "private")
        self.assertEqual(body["status"]["publishAt"], "2026-11-10T10:00:00Z")
        self.assertFalse(body["status"]["selfDeclaredMadeForKids"])


if __name__ == "__main__":
    unittest.main()


class SyntheticTest(unittest.TestCase):
    def test_synthetic_row(self):
        row = {"title": "[광고] x", "intro": "y", "price_date": "11/11", "synthetic": "1"}
        body = yt.video_body(row, yt.build_description(row), None)
        self.assertTrue(body["status"]["containsSyntheticMedia"])
        self.assertIn("가상 인물", yt.build_description(row))
        self.assertFalse(yt.is_synthetic({"synthetic": None}))


class PaidPromotionGuardTest(unittest.TestCase):
    def test_not_published_when_paid_promotion_cannot_be_set(self):
        calls = []

        def fake_api(token, method, url, body=None):
            calls.append((method, url))
            if method == "PUT":
                raise RuntimeError("forbidden")
            return {"items": [{"status": {"privacyStatus": "private"}, "paidProductPlacementDetails": {"hasPaidProductPlacement": False}}]}

        orig = yt.api
        yt.api = fake_api
        try:
            self.assertFalse(yt.guard("t", "vid", None))
        finally:
            yt.api = orig
        self.assertFalse(any("part=status" in u for m, u in calls if m == "PUT"))

    def test_published_only_after_verified(self):
        state = {"paid": False, "status": None}

        def fake_api(token, method, url, body=None):
            if method == "PUT" and "paidProductPlacementDetails" in url:
                state["paid"] = True
            elif method == "PUT":
                state["status"] = body["status"]
            return {"items": [{"status": {"privacyStatus": "private", "embeddable": True},
                               "paidProductPlacementDetails": {"hasPaidProductPlacement": state["paid"]}}]}

        orig = yt.api
        yt.api = fake_api
        try:
            self.assertTrue(yt.guard("t", "vid", None))
        finally:
            yt.api = orig
        self.assertEqual(state["status"]["privacyStatus"], "public")


class QualityGateTest(unittest.TestCase):  # BK 2026-11-20 "품질이 떨어지는 ... 안하느니 못해"
    def test_gate(self):
        s = {"date": "2026-11-24", "kind": "short"}
        self.assertFalse(yt.quality_ok(s, {}))                       # 실사 안전망 편 → 안 올림
        self.assertTrue(yt.quality_ok(s, {"style": "toon"}))
        self.assertTrue(yt.quality_ok(s, {"engine": "hyperframes"}))
        self.assertTrue(yt.quality_ok(s, {"quality_ok": True}))
        self.assertTrue(yt.quality_ok({**s, "format": "toon"}, {}))  # 새 동전이 만화 (meta 에 style 없음, 12/2 누락)
        self.assertFalse(yt.quality_ok({**s, "format": "toon"}, {"quality_ok": False}))
        self.assertFalse(yt.quality_ok(s, {"style": "toon", "quality_ok": False}))
        self.assertTrue(yt.quality_ok({"date": "2026-11-22", "kind": "short"}, {}))  # 게이트 전 편
        self.assertFalse(yt.quality_ok({"date": "2026-11-22", "kind": "short"}, {"style": "toon", "quality_ok": False}))  # 사람이 막은 편은 게이트 전에도

    def test_due_rows_skips(self):
        now = dt.datetime(2026, 11, 23, 10, tzinfo=yt.KST)
        q = [{"slug": "a", "date": "2026-11-24", "quality_ok": False}, {"slug": "b", "date": "2026-11-24", "quality_ok": True}]
        self.assertEqual([r["slug"] for r, _ in yt.due_rows(q, {}, now, 1, 2)], ["b"])

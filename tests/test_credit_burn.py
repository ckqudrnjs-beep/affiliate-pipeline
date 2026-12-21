import pathlib
import datetime as dt
import importlib.util
import unittest

from pipeline import credit_burn as B, claude_jobs as cj, episodes, recipes


class CreditBurnTest(unittest.TestCase):
    def test_jobs_have_caps(self):
        for job in [*B.JOBS, "toon"]:
            self.assertIn(job, cj.JOB_CAP)
        # 12/17: 작업별 상한 합은 묶음을 돌리는 회차(12/15 회차, 205달러) 상한 안. 회차 전체 상한(cap_usd)이 따로 막는다
        self.assertLessEqual(sum(cj.JOB_CAP[j] for j in B.JOBS), cj.cap_usd(dt.date(2026, 12, 20)))

    def test_req_params_json_schema(self):
        p = B.Req("x", "sys", "user", B.ART).params()
        self.assertEqual(p["output_config"]["format"]["type"], "json_schema")
        self.assertNotIn("betas", p)

    def test_recipe_extra_sections(self):
        r = {"mistakes": ["불이 세면 타요"], "storage": ["냉동 2주"], "faq": [["몇 인분?", "1인분이에요"]]}
        h = recipes.extra_sections(r)
        self.assertIn("자주 하는 실수", h)
        self.assertIn("<h3>몇 인분?</h3>", h)
        self.assertEqual(recipes.extra_sections({}), "")

    def test_info_short_target(self):
        info = episodes.info_short(dt.date(2026, 11, 28), dt.date(2026, 12, 8))
        self.assertEqual(info["date"], "2026-12-08")

    def test_custom_ids_valid(self):
        # 11/29 thin 이 'r:<slug>' 로 400 (배치 custom_id 는 ^[a-zA-Z0-9_-]{1,64}$)
        import inspect, re
        src = inspect.getsource(B)
        self.assertNotRegex(src, r'Req\(f"[a-z]+:')
        for slug in ("beef-radish-soup", "settop-box-standby-power"):
            self.assertRegex(f"q-{slug}", r"^[a-zA-Z0-9_-]{1,64}$")

    def test_results_reads_batch(self):
        # 11/29 thin: _results 안에서 없는 이름(reqs)을 써서 돈 낸 배치를 못 읽었다
        import types
        from unittest import mock
        msg = types.SimpleNamespace(stop_reason="end_turn", usage={"input_tokens": 10, "output_tokens": 10},
                                    content=[types.SimpleNamespace(type="text", text='{"x": 1}')])
        ok = types.SimpleNamespace(custom_id="a", result=types.SimpleNamespace(type="succeeded", message=msg))
        client = types.SimpleNamespace(beta=types.SimpleNamespace(messages=types.SimpleNamespace(
            batches=types.SimpleNamespace(results=lambda bid: [ok]))))
        with mock.patch.object(cj, "record", return_value=0.0) as rec, mock.patch.object(cj, "spent", return_value=0.0):
            out = B._results(client, "thin", "b1", {"a": B.Req("a", "s", "u", B.ART)}, dt.date(2026, 11, 29))
        self.assertEqual(out, {"a": {"x": 1}})
        rec.assert_called_once()
        with mock.patch.object(cj, "record") as rec, mock.patch.object(cj, "spent", return_value=0.0):
            B._results(client, "thin", "b1", {"a": B.Req("a", "s", "u", B.ART)}, dt.date(2026, 11, 29), record=False)
        rec.assert_not_called()

    def test_polish_does_not_shrink(self):
        import inspect
        self.assertNotIn("1,200~2,400", inspect.getsource(cj.polish))

    def test_econ_writes_candidates_only(self):
        # 12/17 econ: 후보 폴더에만 쓰고 방송 목록(episodes/)은 그대로, 출처 죽은 주소·검사 문제를 _draft 에 남김
        import json, pathlib, shutil, tempfile
        from unittest import mock
        real = B.ROOT
        with tempfile.TemporaryDirectory() as d:
            root = pathlib.Path(d)
            shutil.copytree(real / "tools/uncle_econ", root / "tools/uncle_econ",
                            ignore=shutil.ignore_patterns("candidates"))
            before = sorted(p.name for p in (root / "tools/uncle_econ/episodes").glob("*.json"))
            ep = json.loads((real / "tools/uncle_econ/episodes/03-nine.json").read_text(encoding="utf-8"))
            calls = []

            def fake(job, reqs, need_each):
                calls.append([r.cid for r in reqs])
                if reqs[0].cid == "topics":
                    return {"topics": {"topics": [{"slug": "tip", "band": "팁", "object": "☕", "hook": "h", "principle": "p", "source_hint": "s"}]}}
                if reqs[0].cid.startswith("e") and len(calls) == 2:
                    return {"e00": {"episode_json": json.dumps(ep, ensure_ascii=False), "notes": ""}}
                return {"e00": {"fun": 8, "accuracy": 7, "source_fit": 6, "hook": 7, "problems": [], "keep": "쓴다"}}

            with mock.patch.object(B, "ROOT", root), mock.patch.object(B, "ask_many", side_effect=fake), \
                 mock.patch.object(B, "_url_ok", side_effect=lambda u: "chicagobooth" not in u), \
                 mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0):
                self.assertEqual(B.econ(dt.date(2026, 12, 17)), 0)
            self.assertEqual(sorted(p.name for p in (root / "tools/uncle_econ/episodes").glob("*.json")), before)
            nxt = max(json.loads(p.read_text(encoding="utf-8"))["no"] for p in (root / "tools/uncle_econ/episodes").glob("*.json")) + 1
            name = f"{nxt:02d}-tip"   # 방송 목록에 편이 늘면 다음 번호도 바뀐다(12/18 #10 추가로 고정 '10-tip' 이 깨짐)
            out = json.loads((root / f"tools/uncle_econ/candidates/{name}.json").read_text(encoding="utf-8"))
            self.assertEqual(out["id"], f"econ-{name}")
            self.assertEqual(out["_draft"]["dead_sources"], ["https://www.chicagobooth.edu/review/yours-only-1999"])
            self.assertIn(f"{name}.json", (root / "tools/uncle_econ/candidates/README.md").read_text(encoding="utf-8"))
            self.assertTrue(all(p.startswith("tools/uncle_econ/candidates/") for p in pr.call_args[0][3]))

    def test_url_ok_doi_uses_handle_api(self):
        import io, json, urllib.error
        from unittest import mock
        seen = []

        class R(io.BytesIO):
            status = 200
            def __enter__(self): return self
            def __exit__(self, *a): return False

        def op(req, timeout=0):
            seen.append(req.full_url)
            if "api/handles" in req.full_url:
                return R(json.dumps({"responseCode": 1}).encode())
            raise urllib.error.HTTPError(req.full_url, 403 if "blocked" in req.full_url else 404, "x", {}, None)

        with mock.patch("urllib.request.urlopen", side_effect=op):
            self.assertTrue(B._url_ok("https://doi.org/10.1023/A:1023581927405"))
            self.assertIn("https://doi.org/api/handles/10.1023/A:1023581927405", seen)
            self.assertTrue(B._url_ok("https://blocked.example/x"))   # 봇 막음 = 있는 주소로 침
            self.assertFalse(B._url_ok("https://gone.example/x"))
            self.assertFalse(B._url_ok(""))

    @unittest.skipUnless(importlib.util.find_spec("PIL"), "PIL 없음(가벼운 daily 테스트)")
    def test_gamecrit_two_eyes_and_report(self):
        # 12/17 gamecrit: 게임마다 두 눈, 화면 3장 미만이면 빠짐, 보고서 하나만 PR
        import pathlib, tempfile
        from unittest import mock
        from PIL import Image
        with tempfile.TemporaryDirectory() as d:
            shots = pathlib.Path(d)
            for t in ("pc-0", "pc-1", "pc-2", "phone-0", "phone-1"):
                (shots / "tower").mkdir(exist_ok=True)
                Image.new("RGB", (1280, 720), "purple").save(shots / "tower" / f"{t}.png")
            (shots / "dodge").mkdir()
            Image.new("RGB", (64, 64)).save(shots / "dodge" / "pc-0.png")
            got = {}

            def fake(job, reqs, need_each):
                got["ids"] = [r.cid for r in reqs]
                got["imgs"] = sum(1 for b in reqs[0].user if b["type"] == "image")
                sc = {k: 6 for k in B.CRIT_KO}
                return {r.cid: {"scores": sc, "verdict": "v", "compare": "c", "fixes": [{"level": "높음", "area": "첫 화면", "issue": "i", "fix": "f"}]} for r in reqs}

            out = pathlib.Path(d) / "out"
            with mock.patch.dict("os.environ", {"CRIT_GAMES": "tower,dodge"}), mock.patch.object(B, "_shots", return_value=shots), \
                 mock.patch.object(B, "ask_many", side_effect=fake), mock.patch.object(B, "ROOT", B.ROOT), \
                 mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0), \
                 mock.patch("pathlib.Path.write_text") as wt:
                self.assertEqual(B.gamecrit(dt.date(2026, 12, 17)), 0)
            self.assertEqual(sorted(got["ids"]), ["tower--rank", "tower--teen"])
            self.assertEqual(got["imgs"], 5)
            self.assertEqual(pr.call_args[0][3], ["docs/reviews/5raksil-games-critic-2026-12-17.md"])
            text = wt.call_args[0][0]
            self.assertIn("빠진 게임: dodge", text)
            self.assertIn("| 높음 |", text)

    def test_b60cards_fix_then_drop(self):
        # 12/17 b60cards: 틀린 카드는 고쳐 쓰고, 끝까지 틀리면 버리고, 그 카드에 기대던 뒤 카드도 버린다
        import json, pathlib, shutil, subprocess, tempfile
        from unittest import mock
        if not shutil.which("node"):
            self.skipTest("node 없음")
        good = ('{ id: "ch2x_money_tax", extra: true, act: 4, minDay: 92, place: "bank", card: "bank", titleKo: "오월의 고지서", '
                'descKo: "종합소득세 신고 마감이 다음 주다. 작년에 받은 일당이 홈택스에 그대로 떠 있다. 상담은 돈이 들고, 혼자 하면 틀릴 수도 있다.", '
                'choices: [ { labelKo: "세무사에게 맡긴다 (₩50,000)", reqCash: 50000, cash: -50000, fx: function (s) { if (rand() < 0.5) { cash(s, 80000); return "환급 +₩80,000"; } men(s, -2); return "낼 만큼 냈다. 정신 -2"; } }, '
                '{ labelKo: "혼자 신고한다 (AP 3)", ap: 3, fx: function (s) { if (rand() < 0.4 + (s.judgment || 0) * 0.02) { men(s, 3); return "맞게 냈다. 정신 +3"; } setF(s, "c2x_money_penalty"); men(s, -5); return "칸 하나를 잘못 골랐다. 정신 -5"; } } ] }')
        follow = ('{ id: "ch2x_money_letter", extra: true, act: 4, minDay: 100, card: "legal", reqFlags: ["c2x_money_penalty"], titleKo: "가산세 안내문", '
                  'descKo: "세무서에서 우편이 왔다. 신고가 틀려 가산세가 붙었다고 한다. 지금 내면 조금 깎아 준다는 줄이 아래에 작게 적혀 있다.", '
                  'choices: [ { labelKo: "바로 낸다 (₩30,000)", reqCash: 30000, cash: -30000, men: -3, fx: function (s) { return "냈다. 속이 쓰리다. 정신 -3"; } }, '
                  '{ labelKo: "버틴다", fx: function (s) { if (rand() < 0.5) { s.debt = (s.debt || 0) + 80000; men(s, -2); return "불어났다. 빚 +₩80,000, 정신 -2"; } return "아직 조용하다."; } } ] }')
        broken = '{ id: "ch2x_money_bad", extra: true, act: 9 '   # 문법 오류, 고쳐도 계속 틀림
        calls = []

        def fake(job, reqs, need_each):
            calls.append([r.cid for r in reqs])
            if reqs[0].cid == "f0":
                return {f"f{i}": {"cards": [{"id": "ch2x_money_tax", "js": good}, {"id": "ch2x_money_letter", "js": follow}, {"id": "ch2x_money_bad", "js": broken}]} if i == 8 else {"cards": []} for i in range(len(reqs))}
            return {r.cid: {"js": broken, "changed": ""} for r in reqs}

        with tempfile.TemporaryDirectory() as d, mock.patch.object(B, "B60_DIR", d), mock.patch.object(B, "ask_many", side_effect=fake), \
                mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0):
            self.assertEqual(B.b60cards(dt.date(2026, 12, 17)), 0)
            out = pathlib.Path(d)
            money = (out / "ch2_more_money.js").read_text(encoding="utf-8")
            self.assertIn("ch2x_money_tax", money)
            self.assertNotIn("ch2x_money_bad", money)
            self.assertIn("ch2x_money_letter", money)   # 세우는 카드가 살아 있으면 뒤 카드도 남는다
            self.assertIn("ch2x_money_bad", (out / "README.md").read_text(encoding="utf-8"))
            self.assertEqual(len([c for c in calls if not c[0].startswith("h")]), 3)   # 생성 1 + 고쳐 쓰기 2 (빈 파일 반씩 다시 청하기는 따로)
            r = subprocess.run(["node", str(B.ROOT / "tools/bottom60_lint.js"), "--ch2", d], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stdout[-600:])   # 남은 초안은 2장 검사 통과
            self.assertTrue(pr.called)

        # 세우는 카드(tax)가 끝까지 틀리면, 그 플래그에 기대던 뒤 카드(letter)도 버려지고 남은 게 없으면 PR 안 엶
        bad_tax = good.replace('titleKo: "오월의 고지서"', 'titleKo: "아주아주아주아주아주아주긴제목입니다"')

        def fake2(job, reqs, need_each):
            if reqs[0].cid == "f0":
                return {f"f{i}": {"cards": [{"id": "ch2x_money_tax", "js": bad_tax}, {"id": "ch2x_money_letter", "js": follow}]} if i == 8 else {"cards": []} for i in range(len(reqs))}
            return {r.cid: {"js": bad_tax.replace("ch2x_money_tax", "ch2x_money_other"), "changed": ""} for r in reqs}   # id 를 바꾼 고침 → 버림

        with tempfile.TemporaryDirectory() as d, mock.patch.object(B, "B60_DIR", d), mock.patch.object(B, "ask_many", side_effect=fake2), \
                mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0):
            self.assertEqual(B.b60cards(dt.date(2026, 12, 17)), 1)
            readme = (pathlib.Path(d) / "README.md").read_text(encoding="utf-8")
            self.assertIn("ch2x_money_tax", readme)
            self.assertIn("ch2x_money_letter", readme)
            pr.assert_not_called()

        # 접두사가 틀린 플래그(zz_)를 세우는 카드: 오류가 그 카드에 붙어 버려지고, 나머지로 PR 은 열린다
        wrong = good.replace('"c2x_money_penalty"', '"zz_money_penalty"').replace("ch2x_money_tax", "ch2x_money_wrong").replace("오월의 고지서", "유월의 고지서")

        def fake3(job, reqs, need_each):
            if reqs[0].cid == "f0":
                return {f"f{i}": {"cards": [{"id": "ch2x_money_tax", "js": good}, {"id": "ch2x_money_letter", "js": follow}, {"id": "ch2x_money_wrong", "js": wrong}]} if i == 8 else {"cards": []} for i in range(len(reqs))}
            return {r.cid: {"js": wrong, "changed": ""} for r in reqs}

        with tempfile.TemporaryDirectory() as d, mock.patch.object(B, "B60_DIR", d), mock.patch.object(B, "ask_many", side_effect=fake3), \
                mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0):
            self.assertEqual(B.b60cards(dt.date(2026, 12, 17)), 0)
            money = (pathlib.Path(d) / "ch2_more_money.js").read_text(encoding="utf-8")
            self.assertNotIn("ch2x_money_wrong", money)
            self.assertIn("ch2x_money_letter", money)
            self.assertTrue(pr.called)

    def test_b60cards_empty_file_retried_in_halves(self):
        # 12/18: ch2_core 가 max_tokens 로 통째 빠지면 1·2막 / 3·4막 반씩 한 번 더 청한다
        import json, shutil, tempfile
        from unittest import mock
        if not shutil.which("node"):
            self.skipTest("node 없음")
        src = pathlib.Path(__file__).read_text(encoding="utf-8")
        import re
        good = eval("(" + re.search(r"good = \((.*?)\)\n        follow", src, re.S).group(1) + ")")
        follow = eval("(" + re.search(r"follow = \((.*?)\)\n        broken", src, re.S).group(1) + ")")
        calls = []

        def fake(job, reqs, need_each):
            calls.append([r.cid for r in reqs])
            if reqs[0].cid == "f0":
                return {f"f{i}": {"cards": []} for i in range(len(reqs))}   # 전부 빔(f0 = 줄기 포함)
            if reqs[0].cid.startswith("h"):
                out = {}
                if "h8-0" in [r.cid for r in reqs]:
                    out["h8-0"] = {"cards": [{"id": "ch2x_money_tax", "js": good}]}
                    out["h8-1"] = {"cards": [{"id": "ch2x_money_letter", "js": follow}]}
                return out
            return {}

        with tempfile.TemporaryDirectory() as d, mock.patch.object(B, "B60_DIR", d), mock.patch.object(B, "ask_many", side_effect=fake), \
                mock.patch.object(cj, "open_pr") as pr, mock.patch.object(cj, "spent", return_value=0.0):
            B.b60cards(dt.date(2026, 12, 18))
            self.assertEqual(len(calls[1]), 2 * len(B.B60_FILES))   # 빈 파일마다 반 두 개
            self.assertIn("h0-0", calls[1])
            money = (pathlib.Path(d) / "ch2_more_money.js").read_text(encoding="utf-8")
            self.assertIn("ch2x_money_tax", money)
            self.assertIn("ch2x_money_letter", money)

    def test_ask_many_no_batch_after_run_cap(self):
        from unittest import mock
        with mock.patch.object(B, "_T0", B.time.monotonic() - (B.RUN_MIN + 1) * 60), mock.patch.object(B, "_REUSE", {}), \
                mock.patch.dict("sys.modules", {"anthropic": mock.MagicMock()}), mock.patch.object(cj, "check_budget") as cb:
            with self.assertRaises(cj.BudgetError):
                B.ask_many("b60cards", [B.Req("a", "s", "u", None)], need_each=0.1)
            cb.assert_not_called()


if __name__ == "__main__":
    unittest.main()

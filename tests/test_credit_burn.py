import datetime as dt
import unittest

from pipeline import credit_burn as B, claude_jobs as cj, episodes, recipes


class CreditBurnTest(unittest.TestCase):
    def test_jobs_have_caps(self):
        for job in [*B.JOBS, "toon"]:
            self.assertIn(job, cj.JOB_CAP)
        self.assertLessEqual(sum(cj.JOB_CAP[j] for j in B.JOBS), cj.CAP_USD)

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
            out = json.loads((root / "tools/uncle_econ/candidates/10-tip.json").read_text(encoding="utf-8"))
            self.assertEqual(out["id"], "econ-10-tip")
            self.assertEqual(out["_draft"]["dead_sources"], ["https://www.chicagobooth.edu/review/yours-only-1999"])
            self.assertIn("10-tip.json", (root / "tools/uncle_econ/candidates/README.md").read_text(encoding="utf-8"))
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
                sc = {k: 6 for k in B.CRIT["properties"]["scores"]["properties"]}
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


if __name__ == "__main__":
    unittest.main()

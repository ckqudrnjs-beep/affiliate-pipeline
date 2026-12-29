import datetime as dt
import pathlib
import re
import subprocess
import tempfile
import unittest
from unittest import mock

from pipeline import bughunt as H, claude_jobs as cj, credit_burn as B

F = {"level": "중간", "file": "a.js", "line": "3", "quote": "x()", "title": "비밀제목", "trigger": "t", "result": "r", "fix": "f", "symbols": ["seal"]}

D = dt.date(2026, 12, 28)


class BughuntTest(unittest.TestCase):
    def test_chunks_cover_every_line(self):
        for g in ("island", "server", "raid", "common", "islandsim"):
            ps = H.files(H.GROUPS[g][1])
            seen = {p: set() for p in ps}
            for c in H.chunks(ps):
                self.assertLess(len(c.encode()), H.CHUNK * 1.02)
                cur = None
                for line in c.split("\n"):
                    m = re.match(r"=== (\S+) \(\d+~\d+줄", line)
                    if m:
                        cur = m.group(1)
                    elif re.match(r"\d+\|", line):
                        seen[cur].add(int(line.split("|")[0]))
            for p in ps:
                self.assertEqual(seen[p], set(range(1, len((H.ROOT / p).read_text(encoding="utf-8").split("\n")) + 1)), p)

    def test_ids_and_budget(self):
        us = H.units()
        reqs = H.find_reqs(us)
        for r in reqs:
            self.assertRegex(r.cid, r"^[a-zA-Z0-9_-]{1,64}$")
        self.assertLess(H.est(sum(len(r.user.encode()) for r in reqs), len(reqs)), 35.0)

    def _run(self, out_of, n_units=6, lost=(), paid=0.0):
        """실제 장부 계산으로 끝까지 돌린다. out_of(cid) = 출력 토큰."""
        waves, sealed, led = [], {}, [{"job": "bughunt", "usd": paid}] if paid else []

        def ask(job, reqs, need_each):
            if cj.spent(D, job) + need_each * len(reqs) > cj.JOB_CAP[job]:
                raise AssertionError("상한 넘는 묶음")
            waves.append([(r.cid, r.effort) for r in reqs])
            res = {}
            for r in reqs:
                out = min(out_of(r.cid), r.max_tokens)
                led.append({"job": job, "usd": cj.cost(r.model, {"input_tokens": len(r.user.encode()) / 1.6, "output_tokens": out}) / 2})
                if out >= r.max_tokens or (r.cid in lost and r.effort == "high"):
                    continue
                k = r.cid.split("--")[0]
                res[r.cid] = ({"checks": [{"id": f"{k}-phone-1", "verdict": "confirmed", "level": "높음", "why": "w", "fix": "g"},
                                          {"id": f"{k}-rules-1", "verdict": "refuted", "level": "낮음", "why": "w", "fix": "g"}]}
                              if r.cid.endswith("check") else {"findings": [dict(F)]})
            return res
        us = dict(list(H.units().items())[:n_units])
        with mock.patch.object(H, "units", return_value=us), mock.patch.object(B, "ask_many", ask), \
                mock.patch.object(H, "seal", lambda n, t: sealed.__setitem__(n, t)), mock.patch.object(cj, "load_ledger", lambda d: led), \
                mock.patch.object(cj, "cap_usd", return_value=170.0):
            code = H.run(D)
        return code, waves, sealed, sum(x["usd"] for x in led) - paid

    def test_run_find_retry_check(self):
        code, waves, sealed, _ = self._run(lambda c: 9000, 2, lost=("island-0--phone",))
        self.assertEqual(code, 0)
        self.assertIn("refuted 2", sealed["report"])
        self.assertIn(("island-0--phone", "medium"), waves[1])
        self.assertIn("confirmed 2", sealed["report"])
        self.assertNotIn("confirmed 2", sealed["found"])

    def test_never_over_cap(self):
        for out in (5000, 14000, 30000, 64000):  # 첫 실행에 쓴 29.9037 뒤에서 시작 → 이번 실행은 35달러를 못 넘는다
            code, waves, sealed, usd = self._run(lambda c: out, 99, paid=29.9037)
            self.assertLessEqual(usd, 35.0, out)
            self.assertEqual(waves[0][0][0], "island-0--phone")
            if out <= 14000:
                self.assertTrue(any(c.endswith("--check") for w in waves for c, _ in w))

    def test_reuse_any_order_skips_paid(self):
        with mock.patch.object(H, "reused", return_value={"island-0--phone": {"findings": [dict(F)]}}):
            _, waves, sealed, _ = self._run(lambda c: 9000, 1)
        self.assertNotIn("island-0--phone", [c for w in waves for c, _ in w])

    def test_error_stops_and_keeps_found(self):
        def boom(cid):
            if cid.endswith("--check"):
                raise OSError("x")
            return 9000
        try:
            code, waves, sealed, _ = self._run(boom, 1)
            self.assertEqual((code, H.BROKEN), (0, [1]))
            self.assertIn("안 따짐 2", sealed["report"])
        finally:
            H.BROKEN.clear()

    def test_related_has_defs_and_uses(self):
        u = H.units()["raid-0"]
        r = H.related(u, [{"symbols": ["submitScore", "Bonus.played"]}])
        self.assertIn("playground/build.py", r)
        self.assertLessEqual(len(r.encode()), 41_000)

    def test_seal_roundtrip_no_plain(self):
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", d / "k.pem", "-out", d / "c.pem", "-days", "2",
                            "-subj", "/CN=t"], check=True, capture_output=True)
            text = "비밀제목 " * 5000
            with mock.patch.object(H, "OUT", d / "o"), mock.patch.object(H, "CERT", d / "c.pem"):
                p = H.seal("x", text)
            self.assertNotIn("비밀제목".encode(), p.read_bytes())
            got = subprocess.run(["openssl", "cms", "-decrypt", "-inform", "DER", "-in", p, "-inkey", d / "k.pem"], check=True, capture_output=True)
            self.assertEqual(got.stdout.decode(), text)

    def test_cert_in_repo_not_key(self):
        t = H.CERT.read_text()
        self.assertIn("BEGIN CERTIFICATE", t)
        self.assertNotIn("PRIVATE KEY", t)


if __name__ == "__main__":
    unittest.main()

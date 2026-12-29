"""백업 되돌리기 연습 도구: 맞으면 조용히 통과, 사라지거나 줄면 잡는다. 로그에 사람 정보가 안 나온다."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import d1_restore_check as D  # noqa: E402


def data(xp, w=1):
    return json.dumps({"isle": {"xp": xp, "lv": 4, "w": w, "m": 9}})


class RestoreCheck(unittest.TestCase):
    def run_it(self, live):
        sql = ("PRAGMA defer_foreign_keys=TRUE;\nCREATE TABLE profiles (h TEXT PRIMARY KEY, nick TEXT, data TEXT, rev INTEGER, updated TEXT);\n"
               f"INSERT INTO profiles VALUES('aaa','비밀별명','{data(900)}',3,'2026-12-28');\n")
        with tempfile.TemporaryDirectory() as t:
            a, b = Path(t, "a.sql"), Path(t, "b.json")
            a.write_text(sql, encoding="utf-8")
            b.write_text("안내\n" + json.dumps([{"results": live}]), encoding="utf-8")
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = D.main(str(a), str(b))
        self.assertNotIn("비밀별명", out.getvalue())
        self.assertNotIn("aaa", out.getvalue())
        return code

    def test_same_or_grown_is_fine(self):
        self.assertEqual(self.run_it([{"h": "aaa", "rev": 3, "data": data(900), "t": "p"}]), 0)
        self.assertEqual(self.run_it([{"h": "aaa", "rev": 5, "data": data(1200, 2), "t": "p"}]), 0)
        self.assertEqual(self.run_it([{"h": "aaa", "rev": 3, "data": "", "t": "t"}]), 0)

    def test_lost_or_smaller_is_caught(self):
        self.assertEqual(self.run_it([]), 1)
        self.assertEqual(self.run_it([{"h": "aaa", "rev": 5, "data": data(100), "t": "p"}]), 1)
        self.assertEqual(self.run_it([{"h": "aaa", "rev": 3, "data": data(901), "t": "p"}]), 1)

    def test_tool_only_reads(self):
        self.assertTrue(D.QUERY.startswith("SELECT"))
        y = (ROOT / ".github/workflows/d1-restore-check.yml").read_text(encoding="utf-8")
        self.assertNotIn("upload-artifact", y)
        self.assertNotIn("--file", y)


if __name__ == "__main__":
    unittest.main()

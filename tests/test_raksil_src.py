"""5락실 들어온 경로 세기(playground/functions/api/src.js, 2026-12-05 BK '유입 먼저 시험 2주'): 진짜 SQLite(node:sqlite)로 D1 흉내.
같은 사람·같은 키는 하루 1번, 정해진 모양의 키만, 다른 사이트·봇은 안 셈. 홈 도전 코드 칸은 2026-12-26 에 뺐다(다시 안 들어오게 본다)."""
import json
import re
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const src = await import(process.argv[1]);
const sq = new DatabaseSync(":memory:");
const db = { prepare(q){ let a=[]; const o={ bind(...v){a=v;return o;},
  async first(){ return sq.prepare(q).get(...a) ?? null; }, async all(){ return {results: sq.prepare(q).all(...a)}; },
  async run(){ const r=sq.prepare(q).run(...a); return {meta:{changes:Number(r.changes)}}; } }; return o; },
  async batch(L){ for (const s of L) await s.run(); } };
const env = { DB: db, VOTE_SALT: "s" };
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari";
const hit = async (k, ip, o, ua) => (await src.onRequestPost({request: new Request("https://5raksil.com/api/src?k=" + encodeURIComponent(k), {method:"POST",
  headers: {"user-agent": ua || UA, "cf-connecting-ip": ip, "origin": o || "https://5raksil.com"}}), env})).status;
const out = {};
out.st = await hit("r:yt", "1.1.1.1");
await hit("r:yt", "1.1.1.1");            // 같은 사람 같은 키 = 1번
await hit("r:yt", "2.2.2.2");
await hit("c:DUEL", "1.1.1.1");
await hit("s:yt-ch", "3.3.3.3");
await hit("r:evil", "4.4.4.4");          // 모양이 다른 키
await hit("c:duel", "4.4.4.4");          // 코드는 대문자만
await hit("s:<x>", "4.4.4.4");
await hit("p:home", "7.7.7.7"); await hit("a:kakao", "7.7.7.7");   // 첫 페이지 갈래·앱 갈래(2026-12-09)
await hit("p:admin", "7.7.7.7"); await hit("a:Mozilla", "7.7.7.7"); // 정해진 갈래만
await hit("r:yt", "5.5.5.5", "https://evil.example");
await hit("r:yt", "6.6.6.6", null, "Googlebot/2.1 (+http://www.google.com/bot.html)");
out.stats = await src.srcStats(db);
console.log(JSON.stringify(out));
"""


def _node_sqlite():
    if not shutil.which("node"):
        return False
    return subprocess.run(["node", "-e", "require('node:sqlite')"], capture_output=True).returncode == 0


@unittest.skipUnless(_node_sqlite(), "node:sqlite 없음")
class SrcCounter(unittest.TestCase):
    def test_counts(self):
        p = (PG / "functions/api/src.js").as_uri()
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, p], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout)
        self.assertEqual(o["st"], 204)
        self.assertEqual(o["stats"]["tot"], {"r:yt": 2, "c:DUEL": 1, "s:yt-ch": 1, "p:home": 1, "a:kakao": 1})


class CodeBoxGone(unittest.TestCase):
    def test_home_has_no_code_box(self):
        """2026-12-26 BK '쇼츠 도전 코드 홈페이지에서 빼줘 이전 이벤트': 칸이 다시 들어오지 않게 막는다."""
        src = (PG / "build.py").read_text(encoding="utf-8")
        self.assertNotIn("def code_box", src)
        self.assertNotIn('id=\\"code\\"', src)
        self.assertFalse((PG / "data/codes.json").exists())


if __name__ == "__main__":
    unittest.main()

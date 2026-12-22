"""에잇섬 기기별 속도 기록(playground/functions/api/skyfunnel.js k=iperf, 2026-12-22 BK '보급형 폰은 어렵겠지'):
진짜 SQLite(node:sqlite)로 D1 흉내를 내서, 숫자 구간만 쌓이고 이상한 값·봇·다른 사이트 요청은 버려지는지,
게임 쪽(island.js)이 보내는 주소가 서버가 받는 꼴과 맞는지 본다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const fn = await import(process.argv[1]);
const sq = new DatabaseSync(":memory:");
const db = { prepare(q){ let a=[]; const o={ bind(...v){a=v;return o;},
  async first(){ return sq.prepare(q).get(...a) ?? null; }, async all(){ return {results: sq.prepare(q).all(...a)}; },
  async run(){ const r=sq.prepare(q).run(...a); return {meta:{changes:Number(r.changes)}}; } }; return o; } };
const env = { DB: db };
const UA = "Mozilla/5.0 (Linux; Android 14; SM-A156N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const hit = async (qs, o, ua) => (await fn.onRequestPost({request: new Request("https://5raksil.com/api/skyfunnel?" + qs, {method:"POST",
  headers: {"user-agent": ua || UA, "origin": o || "https://5raksil.com", "cf-connecting-ip": "9.9.9.9"}}), env})).status;
const out = {};
out.st = await hit("k=iperf&dv=m&cl=lo4&gm=i&q=a4c&e=r&fa=20&fl=lt20");
await hit("k=iperf&dv=m&cl=lo4&gm=i&q=a4c&e=r&fa=20&fl=lt20");          // 같은 꼴 두 번 = 2
await hit("k=iperf&dv=m&cl=mid&gm=d&q=a2&e=q&fa=45&fl=30");             // 판 중간에 나감
await hit("k=iperf&dv=d&cl=norm&gm=t&q=u0&e=r&fa=55&fl=55");            // 컴퓨터 최상
await hit("k=iperf&dv=x&cl=mid&gm=i&q=a2&e=r&fa=45&fl=30");             // 이상한 기기
await hit("k=iperf&dv=m&cl=SM-A156N&gm=i&q=a2&e=r&fa=45&fl=30");        // 기기 이름 같은 값은 버림
await hit("k=iperf&dv=m&cl=mid&gm=i&q=a9&e=r&fa=45&fl=30");             // 없는 화질 단계
await hit("k=iperf&dv=m&cl=mid&gm=i&q=a2&e=r&fa=47&fl=30");             // 구간이 아닌 숫자(평균)는 그 줄만 버림
await hit("k=iperf&dv=m&cl=mid&gm=i&q=a2&e=r&fa=45&fl=30", "https://evil.example");
await hit("k=iperf&dv=m&cl=mid&gm=i&q=a2&e=r&fa=45&fl=30", null, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)");
out.rows = sq.prepare("SELECT dv, cl, gm, q, e, kind, b, n FROM isle_perf ORDER BY dv, cl, gm, q, e, kind, b").all();
out.cols = sq.prepare("PRAGMA table_info(isle_perf)").all().map((c) => c.name);
console.log(JSON.stringify(out));
"""


def _node_sqlite():
    if not shutil.which("node"):
        return False
    r = subprocess.run(["node", "-e", "require('node:sqlite')"], capture_output=True)
    return r.returncode == 0


@unittest.skipUnless(_node_sqlite(), "node:sqlite 없음")
class IslePerfCounter(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        p = (PG / "functions/api/skyfunnel.js").as_uri()
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, p], capture_output=True, text=True, check=True)
        cls.o = json.loads(r.stdout)

    def test_counts_only_valid_buckets(self):
        self.assertEqual(self.o["st"], 204)
        rows = {(r["dv"], r["cl"], r["gm"], r["q"], r["e"], r["kind"], r["b"]): r["n"] for r in self.o["rows"]}
        self.assertEqual(rows, {
            ("d", "norm", "t", "u0", "r", "avg", "55"): 1,
            ("d", "norm", "t", "u0", "r", "low", "55"): 1,
            ("m", "lo4", "i", "a4c", "r", "avg", "20"): 2,
            ("m", "lo4", "i", "a4c", "r", "low", "lt20"): 2,
            ("m", "mid", "d", "a2", "q", "avg", "45"): 1,
            ("m", "mid", "d", "a2", "q", "low", "30"): 1,
            ("m", "mid", "i", "a2", "r", "low", "30"): 1,   # 평균 구간이 틀린 요청: 느린 1% 줄만 남음
        })

    def test_no_personal_columns(self):
        self.assertEqual(self.o["cols"], ["day", "dv", "cl", "gm", "q", "e", "kind", "b", "n"])


class IslePerfClient(unittest.TestCase):
    """게임이 만드는 값이 서버 정규식 안에 드는지(글자로 확인)."""

    def setUp(self):
        self.js = (PG / "static/duel-app/island.js").read_text(encoding="utf-8")
        self.fn = (PG / "functions/api/skyfunnel.js").read_text(encoding="utf-8")

    def test_client_values_match_server(self):
        m = re.search(r"function pfClass\(\) \{(.*?)\n  \}", self.js, re.S)
        self.assertIsNotNone(m)
        cls = set(re.findall(r'"([a-z0-9]+)"', m.group(1)))
        srv = re.search(r"/\^\(([a-z0-9|]+)\)\$/\.test\(cl\)", self.fn)
        self.assertIsNotNone(srv)
        self.assertEqual(cls, set(srv.group(1).split("|")))
        bk = re.search(r"function pfBk\(f\) \{(.*?)\}", self.js)
        self.assertEqual(set(re.findall(r'"([a-z0-9]+)"', bk.group(1))), {"lt20", "20", "30", "45", "55"})

    def test_not_sent_from_tests_or_other_hosts(self):
        m = re.search(r"function pfSend\(end\) \{(.*?)\n  \}", self.js, re.S)
        self.assertIn("navigator.webdriver", m.group(1))
        self.assertIn('location.hostname !== "5raksil.com"', m.group(1))


if __name__ == "__main__":
    unittest.main()

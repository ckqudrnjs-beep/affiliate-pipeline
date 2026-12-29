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
await hit("k=iperf&dv=m&cl=hi&gm=t&q=a2&e=r&fa=55&fl=45&fm=1");          // 가장 길게 굳은 한 장
await hit("k=iperf&dv=m&cl=hi&gm=t&q=a2&e=r&fa=55&fl=45&fm=7");          // 없는 구간은 그 줄만 버림
await hit("k=iev&dv=d&cl=norm&gm=i&q=a0&e=11&x=dead&b=now");             // 열한 판 넘게 하다 굳은 채 끝남
await hit("k=iev&dv=d&cl=norm&gm=i&q=a0&e=2&x=rz&b=stall");
await hit("k=iev&dv=d&cl=norm&gm=i&q=a0&e=2&x=rz&b=<script>");
await hit("k=iev&dv=d&cl=norm&gm=i&q=a0&e=7&x=gl&b=1");
await hit("k=ivis&dv=m&cl=mid&gm=w&q=a2&e=play&r=2&b=5");                // 머문 시간: 폰, 밀물전 판 중에 나감, 2~3판, 5~15분
await hit("k=ivis&dv=m&cl=mid&gm=w&q=a2&e=play&r=2&b=5");
await hit("k=ivis&dv=m&cl=mid&gm=w&q=a2&e=play&r=3&b=5");                // 구간이 아닌 판 수
await hit("k=ivis&dv=m&cl=mid&gm=w&q=a2&e=play&r=2&b=7");                // 구간이 아닌 시간
await hit("k=ivis&dv=m&cl=mid&gm=w&q=a2&e=BK&r=2&b=5");                  // 이름 같은 값은 버림
await hit("k=ikill&dv=m&cl=mid&gm=w&q=a2&lv=p&af=1&n=12&t=5&v=1");       // 처치 견주기: 폰, 사람과, 자동 사격 켬, 12처치 5분
await hit("k=ikill&dv=m&cl=mid&gm=w&q=a2&lv=p&af=1&n=31&t=5&v=1");       // 30 넘는 처치 수
await hit("k=ikill&dv=m&cl=mid&gm=w&q=a2&lv=p&af=1&n=3&t=5");            // 조정 차례가 없음
await hit("k=ikill&dv=m&cl=mid&gm=w&q=a2&lv=BK&af=1&n=1&t=5&v=1");
await hit("k=ikill&dv=m&cl=mid&gm=w&q=a2&lv=1&af=1&n=1&t=31&v=1");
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
            ("d", "norm", "i", "a0", "11", "dead", "now"): 1,
            ("d", "norm", "i", "a0", "2", "rz", "stall"): 1,
            ("m", "mid", "w", "2", "play", "stay", "5"): 2,
            ("m", "mid", "w", "p", "1", "kl1", "12"): 1,
            ("m", "mid", "w", "p", "1", "km1", "5"): 1,
            ("m", "hi", "t", "a2", "r", "avg", "55"): 2,
            ("m", "hi", "t", "a2", "r", "low", "45"): 2,
            ("m", "hi", "t", "a2", "r", "hit", "1"): 1,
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

    def test_freeze_values_match_server(self):
        srv = re.search(r"\(rz-\(([a-z|]+)\)", self.fn).group(1).split("|")
        used = set(re.findall(r'selfRestart\("([a-z]+)"', self.js)) - {"fresh"}
        self.assertEqual(used, set(srv))
        self.assertIn("navigator.webdriver", re.search(r"function pfEvent\(.*?\n  \}", self.js, re.S).group(0))

    def test_visit_values_match_server(self):
        srv = self.fn.split('k === "ivis"')[1].split("return none();")[0]
        where = re.search(r"function visWhere\(\) \{(.*?)\n  \}", self.js, re.S).group(1)
        used = set(re.findall(r'(?:return|\?|:) "([a-z]+)"', where))
        self.assertEqual(used, set(re.search(r"\(load\|([a-z|]+)\)", srv).group(1).split("|")) | {"load"})
        url = re.search(r"function visUrl\(\) \{(.*?)\n  \}", self.js, re.S).group(1)
        rounds, mins = url.split('"&r="')[1].split('"&b="')
        self.assertEqual(set(re.findall(r'"(\d+)"', rounds)), set("01248"))
        self.assertEqual(set(re.findall(r'"(\d+)"', mins)), {"0", "05", "2", "5", "15", "40"})
        self.assertIn("navigator.webdriver", re.search(r"function visSend\(u\) \{.*", self.js).group(0))

    def test_not_sent_from_tests_or_other_hosts(self):
        m = re.search(r"function pfSend\(end\) \{(.*?)\n  \}", self.js, re.S)
        self.assertIn("navigator.webdriver", m.group(1))
        self.assertIn('location.hostname !== "5raksil.com"', m.group(1))


# 폰 자동 해상도(island.js phoneRes·autoQuality)를 글자 그대로 떼어 와 가짜 그림 간격으로 돌린다. 비용(ms) = b + k·pr² + 단계별
SIM_JS = r"""
const fs = require("fs"), src = fs.readFileSync(process.argv[1], "utf8");
const grab = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error("없음: " + a); return src.slice(i, j); };
const head = grab("  const Q_PR = MOBILE", "  const PF = {"), top = grab("  const RES_TOP", "  Q.rs = resStart()"), base = grab("  const basePR", "  function applyPR"),
  lvf = grab("  function setLv(", "  // 12/17 PC 최상: 중간"), auto = grab("  function setRes(", "  function baseFov()");
function run({ aa = false, start = 2, mode = "auto", cap = 0, hz = 60, secs = 240, cost, store = {} }) {
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } }; let t = 0; const ev = [];
  const S = new Function("window", "localStorage", "document", "AA_PHONE", "log", `const MOBILE = true, inMatch = true;${head}\nQ.lv=${start};Q.mode="${mode}";Q.cap=${cap};${top}\nQ.rs=resStart();${base}
    function applyPR(){log();} function applyQuality(){log();} function ultraWatch(){}\n${lvf}\n${auto}\nreturn {Q,autoQuality,pr:()=>basePR()*Q.drs};`)({ devicePixelRatio: 3 }, ls, { hidden: false }, aa, () => ev.push(t));
  const p0 = S.pr(); let slow = 0, pk = 0, r = 9; const at = {}, pr3 = new Set();
  while (t < secs) {
    r = r * 16807 % 2147483647; const v = 1000 / hz, ms = cost(S.pr(), S.Q.lv, t) * (0.93 + 0.14 * r / 2147483647);
    const dt = Math.max(Math.ceil(ms / v - 0.02) * v, S.Q.cap ? 33.3 : 0) / 1000; t += dt; S.autoQuality(dt); if (dt > 1 / 54) slow += dt; pk = Math.max(pk, S.pr());
    if (S.Q.lv >= 3) pr3.add(+S.pr().toFixed(3)); at[Math.floor(t)] = +S.pr().toFixed(3);
  }
  return { p0, end: +S.pr().toFixed(3), lv: S.Q.lv, cap: S.Q.cap, rs: S.Q.rs, pk, n: ev.length, gap: Math.min(...ev.slice(1).map((x, i) => x - ev[i]), 99), slow: slow / t, at, pr3: [...pr3], store };
}
const c = (b, k) => (pr, lv) => b + k * pr * pr + [2.2, 1, 0, -1.5, -3][lv];
const mid = run({ cost: c(7, 5.2) });
console.log(JSON.stringify({
  strong: run({ aa: true, cost: c(6, 2.4) }), mid, midNext: run({ cost: c(7, 5.2), store: { ...mid.store } }), hz120: run({ aa: true, hz: 120, cost: c(4, 1.9) }),
  weak: run({ start: 3, cost: c(16, 4) }), worst: run({ cost: c(26, 6) }), capped: run({ start: 4, cap: 30, cost: c(26, 6) }), kids: run({ mode: "min", cap: 30, cost: c(5, 1) }),
  heat: run({ aa: true, secs: 420, cost: (pr, lv, t) => c(6, 2.4)(pr, lv) * (t < 90 ? 1 : t < 200 ? 1 + (t - 90) / 110 * 0.75 : 1.2) }),
}));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IslePhoneResolution(unittest.TestCase):
    """폰은 해상도를 먼저 올리고 먼저 내린다. 오르내림이 눈에 띄게 되풀이되면 안 되고, 가장 약한 길(3·4단계·아주 낮음)은 그대로여야 한다."""

    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", SIM_JS, str(PG / "static/duel-app/island.js")], capture_output=True, text=True, timeout=120)
        if r.returncode:
            raise AssertionError(r.stderr[-1500:])
        cls.o = json.loads(r.stdout)

    def test_strong_phone_reaches_top(self):
        s = self.o["strong"]
        self.assertEqual((s["p0"], s["end"], s["lv"]), (1.2, 1.75, 0))
        self.assertLessEqual(s["n"], 6)
        self.assertGreaterEqual(s["gap"], 3.9)
        self.assertEqual(s["slow"], 0)

    def test_mid_phone_settles_once(self):
        m = self.o["mid"]
        self.assertEqual(m["p0"], 0.9)
        self.assertEqual(m["end"], 1.2)
        self.assertLessEqual(m["n"], 5)          # 실패한 칸을 한 판에 되풀이하지 않음
        self.assertLess(m["slow"], 0.02)
        self.assertEqual(self.o["midNext"]["p0"], 1.2)   # 다음 판은 버틴 해상도에서 시작

    def test_fast_screen_keeps_smoothness(self):
        h = self.o["hz120"]
        self.assertGreater(h["end"], 1.3)
        self.assertLessEqual(h["n"], 8)
        self.assertEqual(h["slow"], 0)

    def test_heat_gives_resolution_back_first(self):
        h = self.o["heat"]
        self.assertEqual(h["pk"], 1.75)
        self.assertLess(h["at"]["150"], 1.3)
        self.assertGreater(h["at"]["419"], 1.3)  # 식으면 다시 또렷
        self.assertLess(h["slow"], 0.05)

    def test_weakest_path_unchanged(self):
        for k in ("weak", "worst", "capped"):
            self.assertEqual([p for p in self.o[k]["pr3"] if p > 0.8], [], k)
        self.assertEqual((self.o["worst"]["lv"], self.o["worst"]["cap"]), (4, 30))
        self.assertEqual((self.o["capped"]["n"], self.o["capped"]["end"]), (0, 0.8))
        self.assertEqual((self.o["kids"]["n"], self.o["kids"]["rs"]), (0, 0))


if __name__ == "__main__":
    unittest.main()

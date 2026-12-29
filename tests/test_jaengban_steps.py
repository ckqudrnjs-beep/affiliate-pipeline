"""쟁반 드리프트 첫 판 단계 세기(playground/functions/api/skyfunnel.js k=jb, 2026-12-29):
게임(count.js)이 보내는 단계 이름을 서버가 모두 받고, 이상한 값·봇·다른 사이트는 버리는지 본다."""
import json
import subprocess
import unittest

from tests.test_isle_perf import JS, PG, _node_sqlite

HEAD = JS.split("const out = {};")[0]
BODY = r"""
globalThis.matchMedia = () => ({ matches: true }); globalThis.location = { hostname: "5raksil.com" };
Object.defineProperty(globalThis, "navigator", { value: { webdriver: false }, configurable: true });
globalThis.localStorage = { getItem: () => null }; const urls = []; globalThis.fetch = async (u) => { urls.push(u); };
const c = await import(process.argv[2]);
for (const s of ["load", "title", "go", "drift", "drift", "lap", "fin", "again"]) c.step(s);
for (let i = 0; i < 400; i++) c.frames(i % 50 ? 1 / 60 : .06); c.step(c.frames());
for (const u of urls) await hit(u.split("?")[1]);
await hit("k=jb&dv=m&f=n&s=BK"); await hit("k=jb&dv=x&f=n&s=go"); await hit("k=jb&dv=m&f=z&s=go"); await hit("k=jb&dv=m&f=n&s=f47");
await hit("k=jb&dv=m&f=n&s=go", "https://evil.example"); await hit("k=jb&dv=m&f=n&s=go", null, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)");
console.log(JSON.stringify({ urls, rows: sq.prepare("SELECT dv, f, step, n FROM jb_step ORDER BY step").all(), cols: sq.prepare("PRAGMA table_info(jb_step)").all().map((x) => x.name) }));
"""


@unittest.skipUnless(_node_sqlite(), "node:sqlite 없음")
class JaengbanSteps(unittest.TestCase):
    def test_steps(self):
        r = subprocess.run(["node", "--input-type=module", "-e", HEAD + BODY, (PG / "functions/api/skyfunnel.js").as_uri(),
                            (PG / "static/jaengban-app/count.js").as_uri()], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-1500:])
        o = json.loads(r.stdout)
        got = {x["step"]: x["n"] for x in o["rows"]}
        self.assertEqual(got, {k: 1 for k in ("load", "title", "ld3", "go", "drift", "lap", "fin", "again", "f55", "j1")})
        self.assertEqual(len(o["urls"]), len(got))
        self.assertEqual(o["cols"], ["day", "dv", "f", "step", "n"])   # 사람·기기를 알아볼 칸이 없다


if __name__ == "__main__":
    unittest.main()

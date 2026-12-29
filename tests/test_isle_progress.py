"""에잇섬 경험치 기록 지키기(2026-12-15 BK '데이터가 날아가면 게임과 사이트는 망하는겁니다').

서버(functions/api/profile.js clean·mergeIsle·put), 사이트 Profile.adopt 합치기(build.py MI), 게임(island-prog.js) 저장이
경험치를 절대 줄이지 않는지 node 로 돌려 본다. 기준 docs/EIGHTSOME_PROGRESS.md 7장."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

SERVER_JS = r"""
const m = await import(process.argv[1]);
const out = {};
const good = { v: 1, xp: 5000, lv: 9, st: 2, t3: 1, w: 3, m: 40, eq: { suit: "desert", tag: "rookie" }, d: 20261215, dw: 1, t: 100 };
out.kept = m.clean({ coins: 3, isle: good }).isle;
out.bad = m.clean({ isle: { xp: "999999999", eq: { suit: "<script>", gun: "x".repeat(40), helmet: 5 }, junk: "y".repeat(20000) } }).isle;
out.huge = m.clean({ isle: { xp: 1e15, w: -5 } }).isle;
out.arr = m.clean({ isle: [1, 2] }).isle === undefined;
out.none = m.clean({ coins: 1 }).isle === undefined;
out.size = JSON.stringify(m.clean({ isle: { ...good, extra: "z".repeat(50000) } })).length;
// put: 서버에 xp 5000, 옛 기기가 xp 100 으로 덮어쓰려 함 → 서버는 5000 유지, 꾸미기는 나중 것(t 큰 쪽)
const rows = { h: { nick: "🐱 테스터", data: JSON.stringify({ coins: 1, isle: good }), rev: 3, updated: "2026-12-01" } };
const DB = { prepare(sql) { return { bind(...a) { return {
  first: async () => { if (/FROM profiles WHERE h/.test(sql)) return rows.h; if (/FROM ptries/.test(sql)) return null; return null; },
  run: async () => { if (/^UPDATE profiles SET nick = \?, data = \?/.test(sql)) { rows.h = { ...rows.h, nick: a[0], data: a[1], rev: a[2], updated: a[3] }; } return { meta: { changes: 1 } }; } }; } }; },
  batch: async () => [] };
const stale = { v: 1, xp: 100, lv: 1, st: 0, t3: 0, w: 0, m: 2, eq: { suit: "forest" }, d: 20261210, dw: 0, t: 999 };
const req = body => ({ request: { json: async () => body, headers: { get: () => "1.2.3.4" } }, env: { DB, VOTE_SALT: "s" } });
const code = "ABCDEFGHJKLM";
rows.h.h = "x";
const orig = DB.prepare;
const r = await m.onRequestPost(req({ a: "put", code, nick: "🐱 테스터", data: { coins: 1, isle: stale }, rev: 3 }));
out.putStatus = r.status;
out.after = JSON.parse(rows.h.data).isle;
const r2 = await m.onRequestPost(req({ a: "put", code, nick: "🐱 테스터", data: { coins: 2 }, rev: 4 }));
out.noIsleKeeps = JSON.parse(rows.h.data).isle;
out.futureT = m.cleanIsle({ xp: 1, t: 9e12 }).t <= Date.now() + 864e5 + 1000;
out.merge = m.mergeIsle({ xp: 10, w: 5, m: 9, t: 1, eq: { suit: "snow" } }, { xp: 20, w: 1, m: 3, t: 0, eq: { suit: "desert" } });
console.log(JSON.stringify(out));
"""

CLIENT_JS = r"""
const fs = require("fs");
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.window = { addEventListener() {} }; global.addEventListener = () => {};
global.document = { readyState: "complete", getElementById: () => null };
const src = fs.readFileSync(process.argv[1], "utf8");
const boot = () => { delete window.ISLE_PROG; eval(src); return window.ISLE_PROG; };
const out = {};
store.nr_bonus = JSON.stringify({ coins: 7, own: { "a:koala": 1 } });
let P = boot();
P.award({ surv: 200, place: 1, places: 8, win: true, kills: 3 });
const x1 = P.get().xp;
out.x1 = x1;
out.nr = JSON.parse(store.nr_bonus);   // 코인 등 다른 칸은 그대로, isle 추가
// 사이트가 서버에서 더 큰 기록을 받아 nr_bonus.isle 에 씀 → 게임이 다시 읽으면 큰 쪽
const nb = JSON.parse(store.nr_bonus); nb.isle = { ...nb.isle, xp: 9000, w: 9, m: 50, t: 1 }; store.nr_bonus = JSON.stringify(nb);
P = boot(); out.adoptBig = P.get().xp;
// 옛(작은) 기록이 nr_bonus 에 들어와도 줄지 않음
const nb2 = JSON.parse(store.nr_bonus); nb2.isle = { ...nb2.isle, xp: 10, t: Date.now() + 1e6 }; store.nr_bonus = JSON.stringify(nb2);
P = boot(); P.award({ surv: 10, place: 8, places: 8 }); out.noDrop = P.get().xp;
// 게임 저장(isleProg)이 깨짐 + nr_bonus 도 깨짐 → 사본(isleProgBak)으로 복구
const before = P.get().xp;
store.isleProg = "{broken"; store.nr_bonus = "nope";
P = boot(); out.fromBak = P.get().xp === before; out.bakLen = JSON.parse(store.isleProgBak).length;
out.nrUntouched = store.nr_bonus === "nope";   // 깨진 꾸러미는 덮어쓰지 않음(코인 보호)
out.addNeg = P.addXp(-500).xp === before;
// 한 기기에서 다른 사람 복구 코드로 바꿔 불러옴(코드 A → B): A 의 게임 쪽 저장·사본은 B 에 섞이지 않음
store.nr_pcode = "AAAAAAAAAAAA"; store.nr_bonus = JSON.stringify({ coins: 1 });
P = boot(); P.award({ surv: 200, place: 1, places: 8, win: true });
const aXp = P.get().xp;
store.nr_pcode = "BBBBBBBBBBBB"; store.nr_bonus = JSON.stringify({ coins: 2, isle: { xp: 5, w: 0, m: 1, t: 1 } });
P = boot(); out.switchB = P.get().xp; out.aXp = aXp;
store.nr_pcode = "AAAAAAAAAAAA"; store.nr_bonus = JSON.stringify({ coins: 1, isle: { xp: aXp, w: 1, m: 1, t: 2 } });
P = boot(); out.backA = P.get().xp;
// 사이트 Profile 합치기(build.py MI)
const bsrc = fs.readFileSync(process.argv[2], "utf8");
const mi = bsrc.match(/const MI=(.*?);\n\/\/ 5락실 꾸러미/s)[1];
const MI = eval("(" + mi + ")");
out.mi = MI({ xp: 50, w: 2, m: 5, t: 9, eq: { suit: "snow" } }, { xp: 10, w: 7, m: 1, t: 1, eq: { suit: "desert" } });
out.miNoLocal = MI(undefined, { xp: 3 });
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleProgress(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", SERVER_JS, (PG / "functions/api/profile.js").as_uri()], capture_output=True, text=True, check=True)
        cls.s = json.loads(r.stdout)
        r = subprocess.run(["node", "-e", CLIENT_JS, str(PG / "static/duel-app/island-prog.js"), str(PG / "build.py")], capture_output=True, text=True, check=True)
        cls.c = json.loads(r.stdout)

    def test_clean_keeps_isle(self):
        k = self.s["kept"]
        self.assertEqual((k["xp"], k["w"], k["m"], k["eq"]), (5000, 3, 40, {"suit": "desert", "tag": "rookie"}))

    def test_clean_strips_invalid(self):
        b = self.s["bad"]
        self.assertEqual(b["xp"], 0)  # 글자 숫자는 0
        self.assertEqual(b["eq"], {})  # 이상한 id·긴 id·숫자는 버림
        self.assertNotIn("junk", b)
        self.assertEqual((self.s["huge"]["xp"], self.s["huge"]["w"]), (5000000, 0))
        self.assertTrue(self.s["arr"] and self.s["none"])
        self.assertLess(self.s["size"], 1000)  # 모르는 칸은 빠져 작게

    def test_server_put_never_lowers_xp(self):
        self.assertEqual(self.s["putStatus"], 200)
        a = self.s["after"]
        self.assertEqual((a["xp"], a["w"], a["m"]), (5000, 3, 40))
        self.assertEqual(a["eq"], {"suit": "forest"})  # 꾸미기는 나중에 고른 것
        self.assertEqual(self.s["noIsleKeeps"]["xp"], 5000)  # isle 없이 저장해도 서버 기록 유지
        m = self.s["merge"]
        self.assertEqual((m["xp"], m["w"], m["m"], m["eq"]), (20, 5, 9, {"suit": "snow"}))

    def test_game_save_monotonic_and_backup(self):
        c = self.c
        self.assertGreater(c["x1"], 0)
        self.assertEqual(c["nr"]["coins"], 9)   # 있던 7개 + 레벨 2 보상 2개(12/26)
        self.assertEqual(c["nr"]["own"], {"a:koala": 1})
        self.assertEqual(c["nr"]["isle"]["xp"], c["x1"])
        self.assertEqual(c["adoptBig"], 9000)
        self.assertGreaterEqual(c["noDrop"], 9000)
        self.assertTrue(c["fromBak"])
        self.assertLessEqual(c["bakLen"], 3)
        self.assertTrue(c["nrUntouched"])
        self.assertTrue(c["addNeg"])

    def test_profile_switch_no_cross_merge(self):
        self.assertEqual(self.c["switchB"], 5)
        self.assertGreater(self.c["aXp"], 5)
        self.assertEqual(self.c["backA"], self.c["aXp"])

    def test_future_clock_clamped(self):
        self.assertTrue(self.s["futureT"])

    def test_site_adopt_merge(self):
        self.assertEqual(self.c["mi"]["xp"], 50)
        self.assertEqual(self.c["mi"]["w"], 7)
        self.assertEqual(self.c["mi"]["eq"], {"suit": "snow"})
        self.assertEqual(self.c["miNoLocal"]["xp"], 3)

    def test_docs_rule_rows_match_code(self):
        src = (PG / "static/duel-app/island-prog.js").read_text(encoding="utf-8")
        ids = re.findall(r'\{ id: "([a-z0-9]+)", kind:', src)
        doc = (ROOT / "docs/EIGHTSOME_PROGRESS.md").read_text(encoding="utf-8")
        for i in ids:
            self.assertIn(f"| {i} |", doc)


if __name__ == "__main__":
    unittest.main()

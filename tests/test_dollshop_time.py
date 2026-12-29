"""5락실 「얼음! 인형가게」 판마다 가장 빠른 시간(2026-12-29).

같은 조작은 어디서나 같은 판이 되는지, 서버(functions/api/dsrun.js)가 다시 돌려 확인한 시간만 남는지, 별과 시간이 프로필에 합쳐져 안 사라지는지 본다.
서버 쪽은 node:sqlite(22.5+)로 D1 을 흉내 내 실제 SQL 을 실행한다. tests/fixtures/dollshop_runs.json = 자동 손이 사탕을 전부 들고 나온 판의 조작 기록(판마다 셋, 넷째는 사탕을 남긴 판).
"""
import importlib.util
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"
APP = PG / "static" / "dollshop-app"


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / name)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


MAIN_JS = r"""
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const root = process.argv[1], at = p => import(pathToFileURL(root + "/" + p).href), out = {};
const RUNS = JSON.parse(fs.readFileSync(root + "/tests/fixtures/dollshop_runs.json", "utf8"));
// Math 의 삼각함수 끝자리가 엔진마다 달라도 같은 판이어야 함: 일부러 흔들어 놓고 규칙을 불러온다
const shake = f => (...a) => { const v = f(...a); return v * (1 + (Math.random() - .5) * 1e-13); };
for (const k of ["sin", "cos", "tan", "atan2", "atan", "hypot", "pow", "exp", "log"]) Math[k] = shake(Math[k]);
Math.random = () => .123;
const S = await at("playground/static/dollshop-app/sim.js"), L = await at("playground/static/dollshop-app/levels.js");
const len = r => r.reduce((s, x, i) => i % 2 ? s : s + x, 0);
out.runs = []; for (const n in RUNS) for (const r of RUNS[n]) { const g = S.replay(+n, r), h = S.replay(+n, r); out.runs.push([g.win, g.stars, g.k === len(r), g.k === h.k, g.at.length === g.total + 1]); }
// 판에서 적은 기록을 다시 돌리면 그 판
{ const g = S.newGame(1), src = RUNS[1][1]; g.rec = []; for (let i = 0; i < src.length; i += 2) for (let j = 0; j < src[i]; j++) { S.step(g, S.inOf(src[i + 1]), 1 / 60); g.ev.length = 0; } out.rerec = JSON.stringify(g.rec) === JSON.stringify(src); }
out.recOk = [[], [1], [0, 5], [1, 8450], [1.5, 2], [36001, 5], "x", null].map(x => S.recOk(x)); out.seeds = L.SEEDS; out.target = L.TARGET; out.levels = L.LEVELS.length;
let DatabaseSync = null; try { ({ DatabaseSync } = await import("node:sqlite")); } catch { /* 옛 node */ }
out.sqlite = !!DatabaseSync;
if (DatabaseSync) {
  const Real = Date; let now = Real.UTC(2026, 11, 30, 3); globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  const srv = await at("playground/functions/api/dsrun.js"), db = new DatabaseSync(":memory:"); db.exec(fs.readFileSync(root + "/playground/schema.sql", "utf8"));
  const mk = (sql, args) => ({ bind: (...a) => mk(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
  const env = { VOTE_SALT: "s", DB: { prepare: sql => mk(sql, []), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } } };
  const V = S.RULES, send = async (body, ip = "1.1.1.1", raw) => { now += 1000; const r = await srv.onRequestPost({ request: new Request("https://x/api/dsrun", { method: "POST", headers: { "cf-connecting-ip": ip }, body: raw ?? JSON.stringify({ v: V, ...body }) }), env }); return { s: r.status, j: await r.json() }; };
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
  const prof = async (code, nick) => { const h = await sha(code + "|s"); db.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, '{}', 1, '2026-12-30')").run(h, nick); return h; };
  const A = "ABCDEFGHJKLM", B = "NPQRSTUVWXYZ", C = "HJKLMNPQRSTU", ha = await prof(A, "🐱 섬지기"), hb = await prof(B, "🐶 밤톨이"), hc = await prof(C, "🐰 새봄이"), n = () => db.prepare("SELECT COUNT(*) AS n FROM dsruns").get().n;
  const R1 = RUNS[1].slice(0, 3).sort((a, b) => len(b) - len(a)), slow = R1[0], fast = R1.at(-1), T = out.T = { slow: len(slow), fast: len(fast), mid: len(R1[1]) };
  const cut = slow.slice(0, -4), tail = [...slow, 30, slow.at(-1)], still = [600, 4224]; /* 가만히 */
  T.bad = []; for (const [b, raw] of [[{ a: "x" }], [{ a: "run", n: 0, rec: slow }], [{ a: "run", n: 41, rec: slow }], [{ a: "run", n: 1.5, rec: slow }], [{ a: "run", n: 1, rec: [1] }], [{ a: "run", n: 1, rec: cut }], [{ a: "run", n: 1, rec: tail }], [{ a: "run", n: 1, rec: still }], [{ a: "run", n: 2, rec: slow }], [{ a: "run", n: 1, rec: RUNS[1][3] }], [{ a: "run", n: 1, rec: slow, v: V + 1 }], [{ a: "near", n: 1, k: "5" }], [null, "{"], [null, "null"]]) T.bad.push((await send({ ...b, code: A }, "1.1.1.1", raw)).s);
  T.big = (await send(null, "1.1.1.1", "가".repeat(srv.MAXBODY + 1))).s; T.afterBad = n();
  T.lie = (await send({ a: "run", n: 1, rec: slow, k: 60, code: A })).j; T.lieRow = db.prepare("SELECT board, k, nick FROM dsruns").all().map(r => ({ ...r }));   // 걸음 수를 작게 속여 보내도 다시 돌린 값만
  T.guest = (await send({ a: "run", n: 1, rec: fast })).j; T.afterGuest = n();
  T.second = (await send({ a: "run", n: 1, rec: fast, code: B }, "2.2.2.2")).j;
  T.first = (await send({ a: "near", n: 1, k: T.slow, code: A })).j; T.beatFar = (await send({ a: "beat", code: A })).j.beat; T.beatNone = [(await send({ a: "beat", code: B })).j.beat, (await send({ a: "beat" })).j.beat];
  T.same = (await send({ a: "run", n: 1, rec: fast, code: C })).j;   // 같은 시간이면 먼저 남긴 사람이 위
  T.worse = (await send({ a: "run", n: 1, rec: slow, code: B })).j.mine; T.better = (await send({ a: "run", n: 1, rec: R1[1], code: A })).j;
  T.beatOld = (await send({ a: "beat", code: A })).j.beat; db.prepare("DELETE FROM dsruns WHERE h = ?").run(hc); await send({ a: "run", n: 1, rec: fast, code: C }); T.beat = (await send({ a: "beat", code: A })).j.beat;
  T.leak = /rec|"h"|[0-9a-f]{32}/.test(JSON.stringify(T.better) + JSON.stringify(T.second));
  db.prepare("DELETE FROM profiles WHERE h = ?").run(hb); T.gone = (await send({ a: "near", n: 1, k: T.slow, code: A })).j; await prof(B, "🐶 밤톨이"); T.back = (await send({ a: "near", n: 1, k: T.slow, code: A })).j.others;
  db.prepare("INSERT INTO testers (h, nick, t, hide) VALUES (?, 'x', 'x', 1)").run(hb); T.hidden = (await send({ a: "near", n: 1, k: T.slow, code: A })).j.others; T.place = srv.PLACE;   // 테스터 전용 자리에서는 순위 제외 테스터도 서로 보임
  db.exec("CREATE TABLE IF NOT EXISTS bans (h TEXT PRIMARY KEY, nick TEXT, until TEXT NOT NULL, reason TEXT)"); db.prepare("INSERT INTO bans (h, nick, until) VALUES (?, 'x', '2999-01-01')").run(hc); T.ban = [(await send({ a: "run", n: 2, rec: RUNS[2][0], code: C }, "3.3.3.3")).j.saved, db.prepare("SELECT COUNT(*) AS n FROM dsruns WHERE board LIKE '%.2'").get().n];
  db.prepare("UPDATE stries SET n = ? WHERE h = ?").run(srv.RUNS, ha.slice(0, 32)); T.limit = (await send({ a: "run", n: 2, rec: RUNS[2][0], code: A })).s;
  db.prepare("INSERT INTO ptrash (h, day, nick, data, rev) VALUES (?, '2026-12-30', '', '', 3)").run(hb); await srv.sweep(env.DB); T.purged = db.prepare("SELECT COUNT(*) AS n FROM dsruns WHERE h = ?").get(hb).n;
}
console.log(JSON.stringify(out));
"""


SAVE_JS = r"""
import { pathToFileURL } from "node:url";
const SV = pathToFileURL(process.argv[1]).href, out = {}; let st = {}, cap = 1e9, block = false;
globalThis.localStorage = { getItem(k) { if (block) throw 1; return k in st ? st[k] : null; }, setItem(k, v) { const n = { ...st, [k]: String(v) }; if (block || JSON.stringify(n).length > cap) throw 1; st = n; }, get length() { return Object.keys(st).length; }, key: i => Object.keys(st)[i] };
globalThis.window = {}; window.parent = window; let i = 0; const open = () => import(SV + "?" + i++), stars = S => S.starsOf(S.load());
block = true; let S = await open(); S.migrate(); S.edit(o => S.setStar(o, 1, 3)); out.blocked = stars(S)[1] === 3;
block = false; st = { nr_pcode: "X" }; out.other = !stars(S)[1];
st = { ds_stars: '{"2":2}' }; cap = JSON.stringify(st).length + 30; S = await open(); S.migrate(); out.full = !st.ds_moved && stars(S)[2] === 2;
cap = 1e9; S = await open(); S.migrate(); out.later = st.ds_moved === "1" && stars(S)[2] === 2;
st = { ds_stars: '{"5":3}', ds_own: "OLD", nr_pcode: "NEW" }; S = await open(); S.migrate(); out.brother = !stars(S)[5] && !st.ds_moved;
st.nr_pcode = "OLD"; S = await open(); S.migrate(); out.owner = stars(S)[5] === 3;
st = {}; cap = 10; S = await open(); S.edit(o => S.setStar(o, 3, 3)); const kept = stars(S)[3] === 3 && !Object.keys(st).length; cap = 1e9; const now = Date.now; Date.now = () => now() + 9000; S.load(); Date.now = now; S = await open(); out.refill = kept && stars(S)[3] === 3;
console.log(JSON.stringify(out));
"""

RANK_JS = r"""
import { pathToFileURL } from "node:url";
const st = {}, out = {}; let me = "A", go;
globalThis.location = { hash: "" }; globalThis.localStorage = { getItem: k => st[k] ?? null, setItem(k, v) { st[k] = String(v); } };
globalThis.window = { parent: { dsRank: { who: () => me, call: () => new Promise(f => { go = () => f({ s: 200, j: { others: 1, rank: 2, up: { nick: "B", k: 696 } } }); }) } } };
const R = await import(pathToFileURL(process.argv[1]).href);
let p = R.send(1, 700, [1, 2]); me = "B"; go(); await p; out.late = !R.rv(1);
me = "A"; p = R.near(1, 700); go(); await p; out.mine = R.rv(1).up.k === 696;
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class DollshopTimeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "--input-type=module", "-e", MAIN_JS, str(ROOT)], capture_output=True, text=True, timeout=120)
        if r.returncode:
            raise AssertionError(r.stderr[-3000:])
        cls.m = json.loads(r.stdout.strip().splitlines()[-1])

    def test_same_inputs_same_run_on_any_engine(self):
        self.assertEqual(len(self.m["runs"]), 20)
        for i, x in enumerate(self.m["runs"]):
            self.assertEqual(x[1] == 3, i % 4 < 3, "넷째는 사탕을 남긴 판")
            self.assertEqual(x[:1] + x[2:4], [True, True, True])
            self.assertTrue(x[4] or i % 4 == 3, "사탕마다 집은 때")
        self.assertTrue(self.m["rerec"], "적은 기록을 다시 돌리며 또 적어도 같은 기록")
        self.assertEqual(self.m["recOk"], [False] * 8)
        src = re.sub(r"//[^\n]*|/\*.*?\*/", "", (APP / "sim.js").read_text(encoding="utf-8"), flags=re.S)
        self.assertIsNone(re.search(r"Math\.(random|sin|cos|tan|atan2?|hypot|pow|exp|log)\b|\*\*", src), "규칙에는 엔진마다 끝자리가 다른 함수를 안 씀")

    def test_save_survives_blocked_or_full_storage(self):
        """저장소가 막히거나 가득 차도 이번 창에서는 별이 남고, 다른 프로필로 옛 별이 들어가지 않음."""
        r = subprocess.run(["node", "--input-type=module", "-e", SAVE_JS, str(PG / "static/dollshop-app/save.js")], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        got = json.loads(r.stdout)
        self.assertEqual([k for k, v in got.items() if not v], [])
        self.assertEqual(len(got), 7)

    def test_late_answer_is_not_given_to_next_profile(self):
        """기록을 보낸 뒤 프로필을 바꾸면, 늦게 온 답(바로 위 사람)이 다음 사람 것이 되지 않음(자기 자신이 상대로 나오던 버그)."""
        r = subprocess.run(["node", "--input-type=module", "-e", RANK_JS, str(PG / "static/dollshop-app/rank.js")], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        self.assertEqual(json.loads(r.stdout), {"late": True, "mine": True})

    def test_restart_clears_split_text(self):
        """앞 판의 '빠름·늦음' 글이 다시 시작한 판에 남지 않음."""
        t = (PG / "static/dollshop-app/main.js").read_text(encoding="utf-8")
        f = t[t.index("function start(n)"):]
        self.assertIn("splT = 0; $('clks').className = 'gone'", f[:f.index("build(n)")])

    def test_forget_marks_owner_of_old_stars(self):
        """코드를 지우기 전에 옛 별의 주인을 적어야 다음 사람 프로필로 안 섞임."""
        t = (PG / "build.py").read_text(encoding="utf-8")
        f = t[t.index(" forget(force){"):][:600]
        self.assertLess(f.index("dsMark(P.code())"), f.index("drop()"))

    def test_seeds_and_targets_shape(self):
        m = self.m
        self.assertEqual((len(m["seeds"]), len(m["target"]), m["levels"]), (40, 40, 40))
        for i, t in enumerate(m["target"], 1):
            self.assertTrue(1 <= len(t) <= 3, i)
            self.assertTrue(all(a - b >= 1 for a, b in zip(t, t[1:])), f"{i}판 목표는 갈수록 빨라짐 {t}")
            self.assertTrue(all(5 <= x <= 90 and x * 2 == int(x * 2) for x in t), i)

    def server(self):
        if not self.m["sqlite"]:
            self.skipTest("node:sqlite 없음(node 22.5 이상에서 돎)")
        return self.m["T"]

    def test_server_keeps_only_replayed_times(self):
        t = self.server()
        self.assertEqual(t["bad"], [400] * 14)
        self.assertEqual((t["big"], t["afterBad"]), (413, 0))
        self.assertEqual(t["lieRow"], [{"board": f"{t['place']}1.1", "k": t["slow"], "nick": "🐱 섬지기"}])
        self.assertEqual((t["lie"]["mine"], t["lie"]["rank"], t["lie"]["others"], t["lie"]["up"]), (t["slow"], 1, 0, None))
        self.assertFalse(t["leak"], "남의 조작 기록과 열쇠는 안 돌려줌")

    def test_guest_sees_rival_but_is_not_stored(self):
        t = self.server()
        self.assertEqual((t["guest"]["saved"], t["guest"]["need"], t["guest"]["rank"], t["guest"]["others"], t["afterGuest"]), (False, "profile", 1, 1, 1))

    def test_one_person_above(self):
        t = self.server()
        self.assertEqual((t["second"]["rank"], t["second"]["up"]), (1, None))
        self.assertEqual((t["first"]["rank"], t["first"]["up"]), (2, {"nick": "🐶 밤톨이", "k": t["fast"]}))
        self.assertEqual((t["beatFar"], t["beatOld"]), (None, None), "5초 넘게 벌어졌거나 내 기록보다 먼저 있던 기록은 첫 화면에 안 나옴")
        self.assertEqual(t["beat"], {"n": 1, "nick": "🐰 새봄이", "d": t["mid"] - t["fast"]})
        self.assertEqual(t["beatNone"], [None, None])
        self.assertEqual((t["same"]["rank"], t["same"]["up"]["nick"]), (2, "🐶 밤톨이"))
        self.assertEqual((t["worse"], t["better"]["mine"], t["better"]["rank"]), (t["fast"], t["mid"], 3))

    def test_deleted_banned_limited(self):
        t = self.server()
        self.assertEqual((t["gone"]["others"], t["back"], t["hidden"]), (1, 2, 2))
        self.assertEqual((t["ban"], t["limit"], t["purged"]), ([True, 0], 429, 0))

    def test_tables_and_reissue(self):
        src = (PG / "functions/api/dsrun.js").read_text(encoding="utf-8")
        schema = (PG / "schema.sql").read_text(encoding="utf-8")
        for ddl in re.findall(r'"(CREATE (?:TABLE|INDEX) IF NOT EXISTS dsruns[^"]+)"', src):
            self.assertIn(ddl + ";", schema)
        self.assertIn("UPDATE OR IGNORE dsruns SET h = ?", (PG / "functions/api/admin.js").read_text(encoding="utf-8"), "복구 코드를 새로 줘도 시간이 따라감")
        self.assertTrue(json.loads((PG / "games/dollshop/meta.json").read_text(encoding="utf-8")).get("hidden") == ('PLACE = "t"' in src), "모두에게 공개할 때는 자리를 p 로 바꿔 빈 순위에서 시작")

    def test_profile_bag_merges_same_way_on_device_and_server(self):
        b = load("playground/build.py")
        pre = re.search(r'PRE = """(.*?)"""', (ROOT / "tests/test_binggeul.py").read_text(encoding="utf-8"), re.S)[1]
        a = {"v": 1, "s": "3201", "x": 2, "h": "05", "d": {"20261228": 700, "20261229": 900}, "b": {"1": "0oa00t055", "2": "0zz"  "00t"}}
        pairs = [[None, None], [a, None], [None, a],
                 [a, {"v": 1, "s": "13", "x": 0, "h": "42", "d": {"20261228": 800}, "b": {"1": "0o900t055", "2": "10000t", "40": "1zz00t"}}],
                 [a, {"v": 2, "s": "1", "x": 5, "h": "", "d": {}, "b": {"1": "0zz00t"}}],
                 [{"v": 1, "s": "", "x": 0, "h": "", "d": {str(20261201 + i): i + 1 for i in range(14)}, "b": {}}, {"v": 1, "s": "2", "x": 0, "h": "", "d": {str(20261210 + i): 2 for i in range(14)}, "b": {}}]]
        js = pre + b.BONUS_JS + b.PROFILE_JS + """
import(process.argv[1]).then(S=>{const o=[];for(const [a,c] of JSON.parse(process.argv[2])){const A=a&&S.cleanDs(a),C=c&&S.cleanDs(c),d=Profile.mergeAll(Object.assign({coins:1},A&&{ds:A}),Object.assign({coins:1},C&&{ds:C}),{coins:1}).ds;o.push([S.mergeDs(A,C)||null,S.mergeDs(C,A)||null,d||null])}
o.push(S.cleanDs({v:-3,s:"9",x:-1,h:"8",d:{x:3,"20261229":7},b:{"0":"0zz00t","41":"0zz00t","3":"0zz","4":"00100t","5":"0ZZ00t"}})||null,S.cleanDs([1])||null);console.log(JSON.stringify(o))})"""
        r = subprocess.run(["node", "-e", js, (PG / "functions/api/profile.js").as_uri(), json.dumps(pairs)], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        for i, (x, y, d) in enumerate(o[:-2]):
            self.assertEqual(x, y, i)
            self.assertEqual(x, d, i)
        self.assertEqual(o[3][0], {"v": 1, "s": "3301", "x": 2, "h": "47", "d": {"20261228": 800, "20261229": 900}, "b": {"1": "0o900t055", "2": "0zz00t", "40": "1zz00t"}})
        self.assertEqual((o[4][0]["v"], o[4][0]["s"], o[4][0]["b"]), (2, "3201", {"1": "0zz00t"}), "규칙이 바뀌면 별은 남고 시간은 새 규칙 것만")
        self.assertEqual((len(o[5][0]["d"]), min(o[5][0]["d"])), (14, "20261210"))
        self.assertEqual((o[-2]["d"], o[-2]["b"], o[-1]), ({"20261229": 7}, {}, None))


if __name__ == "__main__":
    unittest.main()

"""쟁반 드리프트 맵 기록 지키기(2026-12-29): 이 기기 기록 → 프로필 꾸러미(nr_bonus.jb) → 서버.
서버(profile.js), 사이트(build.py PROFILE_JS 의 mergeJb), 게임(keep.js)이 같은 규칙으로 '더 좋은 쪽'을 남기는지 node 로 본다."""
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "playground"))
import build  # noqa: E402

JS = r"""
const m = await import(process.argv[1]), k = await import(process.argv[2]), pjs = (await import("node:fs")).readFileSync(0, "utf8"), out = {};
const A = { v: 1, c: { jang: [5, 60.5, 20.1, 20.2, 20.2], sea: [1, 90] }, top: 1, dash: 0, dy: { 20800: ["jang", 61], 20810: ["jang", 60.5] }, st: 7 }, B = { v: 1, c: { jang: [9, 63], roof: [2, 70.25] }, top: 0, dash: 1, dy: { 20810: ["jang", 63], 20811: ["roof", 70.25] }, st: 2 };
out.kept = m.clean({ jb: A }).jb; out.merged = m.mergeJb(A, B); out.back = m.mergeJb(B, A);
out.bad = [[1], "x", { c: [] }, { c: { jang: "x" } }, { c: { "../x": [1, 60] } }, { c: { jang: [0, 3] } }].map(x => m.cleanJb(x) === undefined);
out.badRec = m.mergeJb(A, { c: { jang: [1, 1] } }).c.jang[1];
const own = {}; for (let i = 0; i < 500; i++) own["d:game" + i + ":skinname" + i] = 1;
const full = m.clean({ coins: 5, own }), pad = 16000 - JSON.stringify(full).length; out.room = pad;
globalThis.window = globalThis; const st = {}; globalThis.localStorage = { getItem: x => x in st ? st[x] : null, setItem(x, v) { st[x] = String(v); }, removeItem(x) { delete st[x]; } };
globalThis.addEventListener = () => {}; globalThis.dispatchEvent = () => {}; globalThis.document = { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] }; globalThis.location = { pathname: "/" };
(0, eval)(pjs); const P = globalThis.Profile;
out.same = JSON.stringify([P.mergeJb(A, B), P.mergeJb(B, A)]) === JSON.stringify([out.merged, out.back]);
// 두 기기가 엇갈려 저장: 이 기기가 새로 세운 기록과 서버 기록이 다 남는다
out.all = P.mergeAll({ coins: 3, jb: A }, { coins: 3, jb: B }, { coins: 3, jb: { v: 1, c: { jang: [4, 63] }, top: 0, dash: 0 } }).jb;
// 게임: 꾸러미에서 받아 오기
const mk = (o, c) => ({ o, last: 0, dy: {}, st: 0, dash: 0, top: -1, c: Object.assign({ jang: { n: 0, rec: 0, laps: [] }, roof: { n: 0, rec: 0, laps: [] } }, c) });
const D = k.pull(mk("", { jang: { n: 7, rec: 60.50004, laps: [] } }), out.merged); out.pull = [D.c.jang.n, D.c.jang.rec, D.c.roof.rec, D.top, D.dash];
out.pack = m.cleanJb(k.pack(D)); out.packSame = JSON.stringify(out.pack) === JSON.stringify(k.pack(D));
const set = (a, v) => { st[a] = v; }, get = a => localStorage.getItem(a);
st.nr_pcode = "ABCD-EFGH-JKLM"; const me = k.owner(get); out.tagSame = me === P.tbTag("ABCDEFGHJKLM");
out.mine = k.foreign(mk(me, {}), me, set); out.other = k.foreign(mk("zzz", {}), me, set) && !!st.jb_keep_zzz; out.fresh = k.foreign(mk("", {}), me, set);
delete st.nr_pcode; st.nr_pown = "ABCD-EFGH-JKLM"; out.deleted = k.owner(get) === me; delete st.nr_pown; out.left = k.owner(get);
// 서버 저장: 옛 기기가 느린 기록으로 덮어써도 빠른 기록이 남는다
const row = { nick: "🐱 테스터", data: JSON.stringify({ coins: 1, jb: A }), rev: 3, updated: "2026-12-01" };
const DB = { prepare(q) { return { bind(...a) { return { first: async () => (/FROM profiles WHERE h/.test(q) ? row : null), run: async () => { if (/^UPDATE profiles SET nick = \?, data = \?/.test(q)) Object.assign(row, { data: a[1], rev: a[2], updated: a[3] }); return { meta: { changes: 1 } }; } }; } }; }, batch: async () => [] };
const put = data => m.onRequestPost({ request: { json: async () => ({ a: "put", code: "ABCDEFGHJKLM", nick: "🐱 테스터", data, rev: row.rev }), headers: { get: () => "1.2.3.4" } }, env: { DB, VOTE_SALT: "s" } });
await put({ coins: 1, jb: B }); out.db = JSON.parse(row.data).jb; await put({ coins: 2 }); out.dbNone = JSON.parse(row.data).jb;
// 장부는 40일까지만, 도장 수는 줄지 않는다
const many = {}; for (let i = 0; i < 60; i++) many[20700 + i] = ["jang", 60]; const L = m.cleanJb({ c: A.c, dy: many, st: 3 }); out.forty = [Object.keys(L.dy).length, Object.keys(L.dy)[0], L.st]; out.badDay = m.cleanJb({ c: A.c, dy: { x: ["jang", 60], 20800: ["../", 60], 20801: ["jang", "1"] } }).dy === undefined;
// 프로필을 지우고 떠나면 맵 기록에 옛 주인 표시가 남아, 다음 사람 게임이 치워 둔다
globalThis.fetch = async (u, q) => { const a = JSON.parse(q.body).a; return { ok: true, status: 200, json: async () => a === 'get' ? { data: {}, rev: 9 } : { ok: true, rev: 9 } }; }; globalThis.confirm = () => true;
st.nr_pcode = "ABCD-EFGH-JKLM"; st.nr_nick = "🐱 테스터"; st.jb_rec3 = JSON.stringify({ c: { jang: { n: 1, rec: 60, laps: [] } } }); out.byeR = await P.forget(true); out.bye = [st.nr_pcode === undefined, JSON.parse(st.jb_rec3).o === me];
const od = await import(process.argv[3]), gh = await import(process.argv[4]), road = await import(process.argv[5]), sim = await import(process.argv[6]), fs = await import("node:fs");
out.turn = [od.dayNo(Date.parse("2026-12-29T14:59:59Z")) + 1 === od.dayNo(Date.parse("2026-12-29T15:00:00Z")), od.dateOf(od.dayNo(Date.parse("2026-12-29T15:00:00Z"))), new Set(Array.from({ length: 10 }, (_, i) => od.mapOf(20800 + i, 10))).size];
out.past = od.past({ 20790: ["jang", 62], 20800: ["jang", 61], 20805: ["sea", 90], 20810: ["jang", 60] }, 20810, "jang");
// 연습 그림자: 길 모양과 짝이 맞고, 등급 기준 안쪽이고, 달린 자리가 길 위다
out.gh = sim.COURSES.map(co => { const j = JSON.parse(fs.readFileSync(new URL("gh/" + co.id + ".json", process.argv[2]))), T = sim.buildTrack(co); return j.g === road.roadSig(co) && j.v.length === 4 && j.v.every(([t, e], q) => { const p = gh.decode(e), c = road.cutOf(co, q + 1); let far = 0; for (let i = 0; i < p.length; i += 40) { let b = 1e9; for (let n = 0; n < T.N; n += 2) b = Math.min(b, Math.hypot(p[i] / 20 - T.x[n], p[i + 1] / 20 - T.z[n]) - T.w[n]); far = Math.max(far, b); } return t <= c && t > c * .98 && Math.abs(p.length / 4 / 10 - t) < .3 && far < 1.5; }) ? "" : co.id; }).join("");
console.log(JSON.stringify(out)); process.exit(0);
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class JaengbanKeep(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        pg = ROOT / "playground"
        r = subprocess.run(["node", "--input-type=module", "-e", JS, (pg / "functions/api/profile.js").as_uri(), *[(pg / "static/jaengban-app" / f).as_uri() for f in ("keep.js", "order.js", "ghosts.js", "road.js", "sim.js")]],
                           input=build.PROFILE_JS, capture_output=True, text=True, timeout=60)
        assert r.returncode == 0, r.stderr
        cls.o = json.loads(r.stdout)

    def test_server(self):
        o = self.o
        self.assertEqual(o["kept"]["c"]["jang"], [5, 60.5, 20.1, 20.2, 20.2])
        self.assertEqual(o["merged"], {"v": 1, "c": {"jang": [9, 60.5, 20.1, 20.2, 20.2], "sea": [1, 90], "roof": [2, 70.25]}, "top": 1, "dash": 1,
                                       "dy": {"20800": ["jang", 61], "20810": ["jang", 60.5], "20811": ["roof", 70.25]}, "st": 7})
        self.assertEqual(o["back"]["c"], o["merged"]["c"])
        self.assertTrue(all(o["bad"]), o["bad"])
        self.assertEqual(o["badRec"], 60.5)
        self.assertEqual(o["db"], o["merged"])
        self.assertEqual(o["dbNone"], o["merged"])

    def test_site_same_rule(self):
        self.assertTrue(self.o["same"])
        self.assertEqual(self.o["all"]["c"], self.o["merged"]["c"])

    def test_daily(self):
        o = self.o
        self.assertEqual(o["forty"], [40, "20720", 60])
        self.assertTrue(o["badDay"])
        self.assertEqual(o["turn"], [True, "12/30", 10])
        self.assertEqual(o["past"], {"d": 20800, "t": 61})
        self.assertEqual(o["gh"], "", "길을 고쳤으면 node tools/jaengban/ghosts.mjs 로 연습 그림자를 다시 만든다")

    def test_game(self):
        o = self.o
        self.assertEqual(o["pull"], [9, 60.50004, 70.25, 1, 1])  # 사실상 같은 기록은 이 기기 값 그대로(그림자 짝)
        self.assertTrue(o["packSame"])
        self.assertTrue(o["tagSame"])
        self.assertEqual(o["bye"], [True, True], o["byeR"])
        self.assertEqual([o["mine"], o["other"], o["fresh"], o["deleted"], o["left"]], [False, True, False, True, ""])


if __name__ == "__main__":
    unittest.main()

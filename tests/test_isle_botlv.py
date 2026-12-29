"""에잇섬 봇 단계 새내기·보통·고수(2026-12-27 BK '1번 해줘').

보통 = 예전 봇 그대로인지, 단계가 이겨야만 열리는지, 단계별 기록이 어디서 합쳐도 줄지 않는지, 오늘의 섬·같이 하기에는 안 들어가는지 본다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"
APP = PG / "static/duel-app"

PROG_JS = r"""
import fs from "node:fs";
const srv = await import(process.argv[1]), D = process.argv[2] + "/", store = {}, out = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.document = { readyState: "complete", getElementById: () => null };
const src = fs.readFileSync(D + "island-prog.js", "utf8"), boot = () => { delete globalThis.ISLE_PROG; (0, eval)(src); return globalThis.ISLE_PROG; }, wipe = () => { for (const k in store) delete store[k]; };
const op = P => [0, 1, 2].map(l => P.botOpen(l)), W = (lv, win, kills = 2) => ({ lv, surv: 100, place: win ? 1 : 4, places: 8, win, kills });
let P = boot();
out.fresh = [op(P), P.botPick(), P.botPick(1), P.botPick(2)];
out.lose = [P.award(W(0, false)).bl.open, op(P)];
const r0 = P.award(W(0, true, 4)).bl; out.win0 = [r0.open, r0.g0, r0.g1, r0.k, op(P), P.botPick()];
P = boot(); out.stay = [P.botPick(), op(P)];   // 새로 열려도 고르기 전에는 지금 단계
out.go = P.botPick(1); const r1 = P.award(W(1, true)).bl; out.win1 = [r1.open, op(P), P.botPick(2)];
out.again = P.award(W(1, true)).bl.open;
for (let i = 0; i < 3; i++) P.award(W(1, true)); out.silver = P.botGrade(P.get().bl.w[1]);
out.daily = [P.award({ surv: 100, place: 1, places: 8, win: true, kills: 9 }).bl, P.get().bl];
// 이 기능 전부터 하던 사람: 이긴 적이 있으면 보통부터, 없으면 새내기부터
wipe(); store.isleProg = JSON.stringify({ v: 1, xp: 900, w: 1, n: 9 }); P = boot(); out.old = [op(P), P.botPick(), P.award(W(1, true)).bl.open];
wipe(); store.isleProg = JSON.stringify({ v: 1, xp: 900, w: 0, n: 9 }); P = boot(); out.oldNoWin = [op(P), P.botPick()];
wipe(); P = boot(); const a0 = P.award(W(0, true, 0)).bl; out.afk = [a0.open, a0.w, op(P)];
wipe(); P = boot(); out.skip = [P.award(W(2, true)).bl.open, op(P), P.botPick()];
wipe(); P = boot(); P.award(W(0, true)); P.award(W(1, true)); P.award(W(1, true)); { const q = JSON.parse(store.isleProg); delete q.bl; store.isleProg = JSON.stringify(q); const n = JSON.parse(store.nr_bonus); delete n.isle.bl; store.nr_bonus = JSON.stringify(n); delete store.isleProgBak; } P = boot(); out.oldTab = [P.get().bl.w[1], op(P)];
// 망가진 값
wipe(); store.isleBotLv = "2"; store.isleProg = JSON.stringify({ v: 1, xp: 10, bl: { n: "x", w: [-3, 1e12, null], k: [500] } }); P = boot(); out.odd = [P.get().bl, P.botPick()];
wipe(); store.isleBotLv = "2"; P = boot(); out.locked = P.botPick();
// 합치기 셋(게임·서버·사이트)이 같은 답, 한쪽이 작거나 없어도 줄지 않음
const A = { v: 1, xp: 50, w: 3, m: 9, t: 9, bl: { n: [5, 1, 0], w: [2, 0, 0], k: [3, 7, 0] } }, B = { v: 1, xp: 90, w: 1, m: 4, t: 1, bl: { n: [1, 8, 2], w: [1, 1, 0], k: [6, 2, 1] } }, want = { n: [5, 8, 2], w: [2, 1, 0], k: [6, 7, 1] };
const b = fs.readFileSync(process.argv[3], "utf8"), MI = (0, eval)("(" + b.match(/const MI=(.*?);\n\/\/ 5락실 꾸러미/s)[1] + ")");
const G = (a, c) => P.toIsle(P.merge(P.fromIsle(a), P.fromIsle(c))).bl; out.want = want;
out.merge = [G(A, B), srv.mergeIsle(A, B).bl, MI(A, B).bl, srv.mergeIsle(B, A).bl, MI(B, A).bl];
const N = { v: 1, xp: 9999, w: 9, m: 9, t: 99 }; out.half = [G(A, N), srv.mergeIsle(A, N).bl, MI(N, A).bl]; out.halfWant = A.bl;
out.none = ["bl" in srv.mergeIsle(N, N), "bl" in MI(N, N), "bl" in P.toIsle(P.fromIsle(N))]; out.evil = srv.cleanIsle({ xp: 1, bl: { n: ["9", 1e99, -1], w: "x", k: [1e9, 0, 0], z: 1 } }).bl;
console.log(JSON.stringify(out));
"""

SIM_JS = r"""
const D = process.argv[1] + "/", w = process.argv[2]; global.window = global;
for (const f of ["island-town.js", "island-arena.js", "island-tide.js", "island-sim.js"]) try { require(D + f); } catch (e) { if (f.includes("sim")) throw e; }
const S = global.ISLE_SIM;
if (w === "same") {   // 보통(1) = 단계 없음(같이 하기·오늘의 섬): 90초 뒤 자리·체력까지 똑같음
  const run = (m, lv) => { const st = S.createMatch(77, m === "ffa" ? { mode: m } : { mode: m, dmap: "roof" }); if (lv != null) st.lv = lv; for (let i = 0; i < 60 * (m === "ffa" ? 70 : 25); i++) { S.step(st, 1 / 60); st.events.length = 0; } return st.fighters.map(f => [f.x, f.z, f.yaw, f.hp]); };
  console.log(JSON.stringify(["ffa", "duel1"].map(m => JSON.stringify(run(m)) === JSON.stringify(run(m, 1)))));
} else {   // 가만히 선 사람을 봇 하나가 5초 쏠 때 준 피해: 새내기 < 보통 < 고수
  const t = [0, 0, 0]; for (let l = 0; l < 3; l++) for (let s = 1; s <= 14; s++) { const st = S.createMatch(s * 91, { mode: "duel1", dmap: "roof" }); st.lv = l; const p = st.fighters[0]; let hp = 0;
    for (let i = 0; i < 60 * 22; i++) { const a = p.hp + (p.armor || 0); S.step(st, 1 / 60); hp += Math.max(0, a - p.hp - (p.armor || 0)); st.events.length = 0; if (p.alive) { p.hp = 100; } } t[l] += hp; }
  console.log(JSON.stringify(t));
}
"""


@unittest.skipUnless(shutil.which("node"), "node 필요")
class IsleBotLevel(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", PROG_JS, (PG / "functions/api/profile.js").as_uri(), str(APP), str(PG / "build.py")], capture_output=True, text=True, timeout=60)
        assert r.returncode == 0, r.stderr[-2000:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_unlock_by_winning(self):
        o = self.o
        self.assertEqual(o["fresh"], [[True, False, False], 0, 0, 0])
        self.assertEqual(o["lose"], [0, [True, False, False]])
        self.assertEqual(o["win0"], [1, 0, 1, 4, [True, True, False], 0])
        self.assertEqual(o["stay"], [0, [True, True, False]])
        self.assertEqual(o["go"], 1)
        self.assertEqual(o["win1"], [2, [True, True, True], 2])
        self.assertEqual(o["again"], 0)
        self.assertEqual(o["silver"], 2)
        self.assertEqual(o["locked"], 0)

    def test_players_from_before(self):
        self.assertEqual(self.o["old"], [[True, True, False], 1, 2])
        self.assertEqual(self.o["oldNoWin"], [[True, True, False], 1])   # 전부터 하던 사람은 못 이겼어도 보통이 열려 있음(예전과 같은 봇)
        self.assertEqual(self.o["afk"], [0, 0, [True, False, False]])   # 가만히 서 있다 이긴 판은 이긴 판으로 안 셈
        self.assertEqual(self.o["skip"], [2, [True, True, True], 0])   # 새 사람이 고수 도전장을 이김: 열림을 알리되 다음 판이 말없이 어려워지지 않음
        self.assertEqual(self.o["oldTab"], [2, [True, True, True]])   # 단계를 모르는 옛 탭이 저장을 덮어써도 기록이 남음

    def test_other_matches_not_counted(self):
        self.assertIsNone(self.o["daily"][0])
        self.assertEqual(self.o["daily"][1], {"n": [2, 5, 0], "w": [1, 5, 0], "k": [4, 2, 0]})
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertRegex(js, r"function applyLv\(\) \{\s*if \(!st \|\| st\._net \|\| st\._daily \|\| st\.range")
        self.assertRegex(js, r"botRec = \(\) => \(st\._net \|\| st\._daily")

    def test_records_never_shrink(self):
        o = self.o
        for m in o["merge"]:
            self.assertEqual(m, o["want"])
        for m in o["half"]:
            self.assertEqual(m, o["halfWant"])
        self.assertEqual(o["none"], [False, False, False])
        self.assertEqual(o["odd"][0], {"n": [0, 0, 0], "w": [0, 1000000, 0], "k": [99, 0, 0]})
        self.assertEqual(o["evil"], {"n": [0, 1000000, 0], "w": [0, 0, 0], "k": [99, 0, 0]})

    def test_strength(self):
        ps = [subprocess.Popen(["node", "-e", SIM_JS, str(APP), w], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for w in ("same", "dmg")]
        a, b = (p.communicate(timeout=120) for p in ps)
        self.assertEqual(json.loads(a[0] or "null"), [True, True], a[1][-800:])
        t = json.loads(b[0] or "null")
        self.assertLess(t[0] * 1.2, t[1], t)
        self.assertLess(t[1] * 1.2, t[2], t)

    def test_english(self):
        en = (APP / "island-en.js").read_text(encoding="utf-8")
        for w in ("새내기", "고수", "봇 단계", "보통으로 하기", "고수로 하기"):
            self.assertIn(f'"{w}": "', en)
        self.assertFalse(re.search(r"[\U0001F300-\U0001FAFF]", (APP / "island-prog.js").read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()

"""할머니 텃밭 기록 지키기(2026-12-25, BK 12/24 '기록이 사라지면 다시는 안 찾아와').

서버(functions/api/profile.js cleanTb·mergeTb·put)가 텃밭 저장 사본(nr_bonus.tb)을
① 받아 두고 ② 옛 기기가 덮어써도 진행도가 뒤로 가지 않게 하며 ③ 사본 때문에 프로필 전체 저장이 거절되지 않는지 node 로 본다.
게임 쪽(static/js/teotbat.js)의 저장 고르기(이 기기 → 하루 시작 백업 → 프로필 사본)도 함께 본다."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

SERVER_JS = r"""
const m = await import(process.argv[1]);
const out = {};
const full = o => JSON.stringify({ v: 1, plots: [{ s: 0 }], inv: {}, coins: 0, scene: "field", ...o });
const s5 = full({ day: 5 }), s2 = full({ day: 2 });
out.kept = m.clean({ coins: 1, tb: { v: 1, p: 5012, t: 10, s: s5 } }).tb;
out.badStr = m.clean({ tb: { v: 1, p: 1, t: 1, s: 5 } }).tb === undefined;
out.tooLong = m.clean({ tb: { v: 1, p: 1, t: 1, s: "x".repeat(6001) } }).tb === undefined;
out.arr = m.clean({ tb: [1] }).tb === undefined;
// 프로필이 거의 꽉 찼을 때: 사본만 빠지고 나머지는 저장된다
const own = {}; for (let i = 0; i < 500; i++) own["d:game" + i + ":skinname" + i] = 1;
const big = m.clean({ coins: 5, own, tb: { v: 1, p: 1, t: 1, s: "y".repeat(5990) } });
out.bigOk = !!big && big.coins === 5 && big.tb === undefined;
out.merge = m.mergeTb({ v: 1, p: 5012, t: 1, s: s5 }, { v: 1, p: 2003, t: 99, s: s2 }).p;
const sA = full({ day: 1, n: 1 }), sB = full({ day: 1, n: 2 });
out.mergeTie = m.mergeTb({ v: 1, p: 10, t: 1, s: sA }, { v: 1, p: 10, t: 2, s: sB }).s === sB;
// (새) 깨진 사본이 p 만 크다고 좋은 사본을 이기면 안 됨
out.mergeBroken = m.mergeTb({ v: 1, p: 3005, t: 1, s: full({ day: 3 }) }, { v: 1, p: 9000000, t: 9, s: "{broken" }).p;
// (새, 시험관 2) 날짜만 있는 빈 사본은 진짜 저장을 못 이긴다
out.mergeEmpty = m.mergeTb({ v: 1, p: 3005, t: 1, s: full({ day: 3 }) }, { v: 1, p: 9499, t: 9, s: JSON.stringify({ day: 9 }) }).p;
out.cleanBroken = m.cleanTb({ v: 1, p: 1, t: 1, s: "{broken" }) === undefined && m.cleanTb({ v: 1, p: 1, t: 1, s: "[1]" }) === undefined;
out.pCapped = m.cleanTb({ v: 1, p: 9000000, t: 1, s: s2 }).p;
const rows = { h: { nick: "🐱 테스터", data: JSON.stringify({ coins: 1, tb: { v: 1, p: 5012, t: 10, s: s5 } }), rev: 3, updated: "2026-12-01" } };
const DB = { prepare(sql) { return { bind(...a) { return {
  first: async () => { if (/FROM profiles WHERE h/.test(sql)) return rows.h; return null; },
  run: async () => { if (/^UPDATE profiles SET nick = \?, data = \?/.test(sql)) { rows.h = { ...rows.h, nick: a[0], data: a[1], rev: a[2], updated: a[3] }; } return { meta: { changes: 1 } }; } }; } }; },
  batch: async () => [] };
const req = body => ({ request: { json: async () => body, headers: { get: () => "1.2.3.4" } }, env: { DB, VOTE_SALT: "s" } });
await m.onRequestPost(req({ a: "put", code: "ABCDEFGHJKLM", nick: "🐱 테스터", data: { coins: 1, tb: { v: 1, p: 2003, t: 999, s: s2 } }, rev: 3 }));
out.afterStale = JSON.parse(rows.h.data).tb.p;
await m.onRequestPost(req({ a: "put", code: "ABCDEFGHJKLM", nick: "🐱 테스터", data: { coins: 2 }, rev: 4 }));
out.afterNone = (JSON.parse(rows.h.data).tb || {}).p;
console.log(JSON.stringify(out));
"""

CLIENT_JS = r"""
const fs = require("fs");
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.window = global; global.addEventListener = () => {}; global.document = { addEventListener() {} }; global.location = { hash: "" };
global.matchMedia = () => ({ matches: false }); global.dispatchEvent = () => {}; global.Event = function () {};
window.TBArt = { P: {}, PEOPLE: {}, MAG: {}, CROP: {}, BUNDLE: {}, ICON: {}, TILE: {}, SND: {}, hash: () => 0 };
eval(fs.readFileSync(process.argv[1], "utf8"));
const T = window.TeotbatGame._test, out = {};
const a = T.fresh(); a.day = 4; a.n = 10;
const b = T.fresh(); b.day = 2; b.n = 50;
out.freshValid = T.valid(T.fresh());
// 1) 이 기기 저장만
store.tb_save_v1 = JSON.stringify(a); out.main = T.loadSave().s.day;
// 2) 저장이 깨짐 → 백업
store.tb_save_v1 = "{깨짐"; store.tb_bak_v1 = JSON.stringify(b); const r2 = T.loadSave(); out.bak = [r2.s.day, r2.why];
out.brokenKept = Object.keys(store).some(k => k.startsWith("tb_broken_"));
// 3) 새 기기(이 기기 저장 없음) + 프로필 사본 → 프로필에서 되살림
delete store.tb_save_v1; delete store.tb_bak_v1; store.nr_bonus = JSON.stringify({ coins: 3, tb: { v: 1, p: 4010, t: 1, s: JSON.stringify(a) } });
const r3 = T.loadSave(); out.prof = [r3.s.day, r3.why];
// 4) 이 기기가 더 앞서 있으면 이 기기 것
const c = T.fresh(); c.day = 6; store.tb_save_v1 = JSON.stringify(c); out.localAhead = T.loadSave().s.day;
// (새) 탭 두 개: 옛 탭(B, 둘째 날)이 새 탭(A, 다섯째 날)이 쓴 기록을 덮지 못함
for (const k of Object.keys(store)) delete store[k];
const A = T.fresh(); A.day = 5; A.n = 30; A.t = 111; store.tb_save_v1 = JSON.stringify(A);
store.nr_bonus = JSON.stringify({ tb: { v: 1, p: T.prog(A), t: 111, s: JSON.stringify(A) } });
const B = T.fresh(); B.day = 2; B.n = 5; B.t = 50; T.set(B); T.lastT(50);
T.save(); T.mirror();
out.tabs = [JSON.parse(store.tb_save_v1).day, T.stale(), JSON.parse(JSON.parse(store.nr_bonus).tb.s).day];
// (새) 깊은 검사: plots 칸 null, ev null, coins 글자, 모르는 장면, 장터인데 mk 없음 → 모두 깨진 저장
const bad = [o => { o.plots = o.plots.map(() => null); }, o => { o.ev = null; }, o => { o.coins = "abc"; }, o => { o.scene = "zzz"; }, o => { o.scene = "market"; o.mk = null; }];
out.deep = bad.map(f => { const o = T.fresh(); f(o); return T.valid(o); });
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class T(unittest.TestCase):
    def test_server_keeps_and_never_rewinds(self):
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", SERVER_JS, (PG / "functions/api/profile.js").as_uri()], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["kept"]["p"], 5012)
        self.assertTrue(o["badStr"] and o["tooLong"] and o["arr"])
        self.assertTrue(o["bigOk"], "사본 때문에 프로필 저장이 거절되면 안 됨")
        self.assertEqual(o["merge"], 5012)
        self.assertTrue(o["mergeTie"])
        self.assertEqual(o["mergeBroken"], 3005, "깨진 사본이 좋은 사본을 이기면 안 됨")
        self.assertEqual(o["mergeEmpty"], 3005, "(시험관 2-4) 날짜만 있는 빈 사본이 진짜 저장을 이기면 안 됨")
        self.assertTrue(o["cleanBroken"])
        self.assertEqual(o["pCapped"], 3499, "p 는 s 의 날짜로 올릴 수 있는 만큼만")
        self.assertEqual(o["afterStale"], 5012, "옛 기기의 2일째 사본이 5일째 기록을 덮으면 안 됨")
        self.assertEqual(o["afterNone"], 5012, "사본 없는 저장이 와도 서버 사본은 남아야 함")

    def test_client_picks_best_save(self):
        r = subprocess.run(["node", "-e", CLIENT_JS, str(PG / "static/js/teotbat.js")], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertTrue(o["freshValid"])
        self.assertEqual(o["main"], 4)
        self.assertEqual(o["bak"], [2, "bak"])
        self.assertTrue(o["brokenKept"], "깨진 원본도 지우지 않고 따로 남김")
        self.assertEqual(o["prof"], [4, "profile"])
        self.assertEqual(o["localAhead"], 6)
        self.assertEqual(o["tabs"][0], 5, "옛 탭이 새 진행을 덮으면 안 됨")
        self.assertTrue(o["tabs"][1], "옛 탭은 저장을 멈춰야 함")
        self.assertEqual(o["tabs"][2], 5, "프로필 사본도 줄면 안 됨")
        self.assertEqual(o["deep"], [False] * 5)

    def test_day_cap_survives_clock_change(self):
        """(새) 기기 날짜를 하루 앞/뒤로 돌려도 하루 3일 제한이 다시 풀리지 않는다"""
        js = CLIENT_JS.split("const T = window.TeotbatGame._test, out = {};")[0] + r"""
const T = window.TeotbatGame._test, out = {}; const realNow = Date.now;
const at = d => { Date.now = () => Date.parse(d + "T03:00:00Z"); };
at("2026-12-25"); const s = T.fresh(); s.rc = 3; T.set(s);
out.capToday = T.capped();
at("2026-12-24"); T.markReal(); out.capBack = T.capped();       // 하루 전으로
at("2026-12-25"); T.markReal(); out.capReturn = T.capped();     // 원래 날로
at("2026-12-26"); out.newDay = T.markReal(); out.capNext = T.capped();   // 진짜 다음 날
Date.now = realNow; console.log(JSON.stringify(out));
"""
        r = subprocess.run(["node", "-e", js, str(PG / "static/js/teotbat.js")], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertTrue(o["capToday"] and o["capBack"] and o["capReturn"], o)
        self.assertTrue(o["newDay"] and not o["capNext"], o)

    def test_clock_forward_then_back_never_locks(self):
        """(시험관 2-1) 기기 날짜를 크게 앞으로 돌렸다 되돌려도 다음 실제 날엔 다시 풀린다(아무도 잠기지 않음)"""
        js = CLIENT_JS.split("const T = window.TeotbatGame._test, out = {};")[0] + r"""
const T = window.TeotbatGame._test, out = {}; const realNow = Date.now;
const at = d => { Date.now = () => Date.parse(d + "T03:00:00Z"); };
at("2026-12-25"); const s = T.fresh(); s.rc = 3; T.set(s);
at("2028-01-29"); out.fwdNew = T.markReal(); s.rc = 3;             // 400일 뒤로 → 풀림, 다시 3일 함
at("2026-12-25"); T.markReal(); out.capBackToday = T.capped();     // 되돌린 그날은 안 풀림
at("2026-12-26"); out.nextNew = T.markReal(); out.capNext = T.capped();   // 다음 실제 날엔 풀림
at("2026-12-27"); s.rc = 3; out.small = T.markReal();                       // 그다음 날도 정상
Date.now = realNow; console.log(JSON.stringify(out));
"""
        r = subprocess.run(["node", "-e", js, str(PG / "static/js/teotbat.js")], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertTrue(o["fwdNew"] and o["capBackToday"], o)
        self.assertTrue(o["nextNew"] and not o["capNext"] and o["small"], o)

    def test_market_regressions_in_source(self):
        """(시험관 2-2·2-3) '누구 줄까' 더블탭 null 막기, 장 도중 새로고침 때 덤 기록·판 수도 장 시작으로 — 소스에 남아 있는지
        (실제 동작은 브라우저 스크립트로 확인: 제작-6차 보고)"""
        src = (PG / "static/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("const mm=modal;if(!mm||mm.k!=='who')return;", src)
        self.assertIn("S.dum=JSON.parse(S.mk.dum0)", src)
        self.assertIn("S.mk.earned=0;S.mk.served=0;", src)
        self.assertIn("dum0:JSON.stringify(S.dum||{})", src)

    def test_day8_contest_in_source(self):
        """(기획 장날 2차 결정) 8일째 '두 무리 마지막 한 단' — 두 번, 한 단만 맡아 두고, 진 쪽은 기쁘게 바꾸며 실패 문구가 없다"""
        src = (PG / "static/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("contest:last?pid:''", src)
        self.assertIn("m.cres={pid:c.contest,t}", src)
        self.assertIn("' 할게요~'", src)
        self.assertIn("&&!g.sw", src)
        self.assertIn("ats=d===8?[3,9,13,26,30,50,58]", src)

    def test_round6_in_source(self):
        """(비평 라운드 5) 빈 가게면 다음 손님 당김, 장 사진 주인공·공책으로, 괭이 손맛, 사장님 약속"""
        src = (PG / "static/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("if(m.er>1.2&&m.q.length", src)
        self.assertIn("m.q.forEach(o=>o.at-=dd)", src)
        self.assertIn("HP.note={x:bx-23,y:by+6}", src)
        self.assertIn("for(let k=0;k<12;k++)FX.push", src)
        self.assertIn("'톡',P.white,12", src)
        self.assertIn("다음 장 냉이, 꼭 맡아 둘게요!", src)
        self.assertIn("function belowLife()", src)
        # 한 줄 주석이 뒤 코드를 삼키지 않았는지(라운드 6에서 한 번 생긴 실수)
        for line in src.splitlines():
            if "//" in line and "m.prevN=n" in line:
                self.assertLess(line.index("m.prevN=n"), line.index("//"))
        self.assertIn("if(S.day===3){", src)


if __name__ == "__main__":
    unittest.main()

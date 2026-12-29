"""할머니 텃밭 기록 지키기(2026-12-25, BK 12/24 '기록이 사라지면 다시는 안 찾아와').

서버(functions/api/profile.js cleanTb·mergeTb·put)가 텃밭 저장 사본(nr_bonus.tb)을
① 받아 두고 ② 옛 기기가 덮어써도 진행도가 뒤로 가지 않게 하며 ③ 사본 때문에 프로필 전체 저장이 거절되지 않는지 node 로 본다.
게임 쪽(shelf/teotbat/js/teotbat.js)의 저장 고르기(이 기기 → 하루 시작 백업 → 프로필 사본)도 함께 본다."""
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
const full = o => JSON.stringify({ v: 1, plots: Array.from({ length: 12 }, () => ({ s: 0, g: 0, c: "" })), inv: {}, coins: 0, scene: "field", ...o });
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
// (시험관 3-3) 손으로 만든 사본: 밭 [1]·모르는 장면·모르는 장터 단계는 못 받는다, 사진 단계 장터 저장은 받는다
out.handmade = [JSON.stringify({ day: 9, plots: [1], inv: {}, coins: 0, scene: "x" }), full({ day: 9, scene: "x" }), full({ day: 9, plots: [1] }), full({ day: 9, scene: "market", mk: { ph: "zz" } })].map(s => m.cleanTb({ v: 1, p: 9499, t: 9, s }) === undefined);
out.mergeHandmade = m.mergeTb({ v: 1, p: 3005, t: 1, s: full({ day: 3 }) }, { v: 1, p: 9499, t: 9, s: JSON.stringify({ day: 9, plots: [1], inv: {}, coins: 0, scene: "x" }) }).p;
out.photoOk = !!m.cleanTb({ v: 1, p: 8010, t: 1, s: full({ day: 8, scene: "market", mk: { ph: "photo", front: [] } }) });
// (v2) 24일판
const f2 = o => full({ v: 2, pick: {}, rel: {}, cook: {}, seat: {}, memo: [], due: [], sign: 0, ...o }), p18 = Array.from({ length: 18 }, () => ({ s: 0, g: 0, c: "" }));
out.v2 = [f2({ day: 10 }), f2({ day: 24, plots: p18 }), f2({ day: 25 }), full({ day: 10 }), full({ day: 2, plots: p18 }), full({ v: 2, day: 2 }), full({ day: 8, scene: "rest" }), f2({ day: 8, scene: "rest" })].map(s => !!m.cleanTb({ v: 2, p: 1, t: 1, s }));
const hk = { know: ["elder", "father"], hand: { 5: "naengi" }, hook: { d: 12, n: { junho: 2 }, q: [[13, "junho", 1]], f: 1 }, ex: { tw: 1, sh: "hoe", lo: { tag: [14, "mikyung"] } } }, hs = f2({ day: 12, ...hk }), hc = { v: 2, p: 12005, t: 5, s: hs };
out.hands = [m.clean({ tb: hc }).tb.s === hs, m.mergeTb(hc, { v: 2, p: 11005, t: 99, s: f2({ day: 11 }) }).s === hs, m.mergeTb({ v: 2, p: 11005, t: 99, s: f2({ day: 11 }) }, hc).s === hs];
out.handsBad = [{ know: {} }, { hand: [] }, { hook: [1] }, { hook: "x" }, { hand: null }, { ex: [] }, { ex: 3 }].map(b => m.cleanTb({ v: 2, p: 1, t: 1, s: f2({ day: 12, ...b }) }) === undefined);
const v1c = { v: 1, p: 8010, t: 1, s: full({ day: 8 }) }, v2c = { v: 2, p: 1003, t: 9, s: f2({ day: 1 }) }, mm = [m.mergeTb(v1c, v2c), m.mergeTb(v2c, v1c), m.mergeTb(m.mergeTb(v1c, v2c), { v: 2, p: 10005, t: 9, s: f2({ day: 10 }) })];
out.v2merge = mm.map(x => [x.v, x.p, x.o && x.o.p]);
const gA = { v: 2, p: 3005, t: 1, s: f2({ day: 3, gid: "aaa" }) }, gB = { v: 2, p: 20005, t: 9, s: f2({ day: 20, gid: "bbb" }) }, gA2 = { v: 2, p: 5005, t: 5, s: f2({ day: 5, gid: "aaa" }) };
out.otherGarden = [m.mergeTb(gA, gB).p, m.mergeTb(gB, gA).p, m.mergeTb(gA, gA2).p, m.mergeTb(gA2, gA).p, m.mergeTb(v1c, gB).v, m.mergeTb(undefined, gB).p, m.mergeTb(gA, { v: 2, p: 20005, t: 9, s: f2({ day: 20 }) }).p];
const near = {}; for (let i = 0; i < 330; i++) near["d:game" + i + ":skinname" + i] = 1; const pad = o => f2({ ...o, zz: "x".repeat(4000) });
const nz = m.clean({ coins: 5, own: near, tb: { v: 2, p: 1003, t: 9, s: pad({ day: 1 }), o: { p: 8010, t: 1, s: full({ day: 8, zz: "y".repeat(4000) }) } } });
out.v2room = !!nz && !!nz.tb && nz.tb.v === 2 && nz.tb.o === undefined;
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
store.tb_save_v2 = JSON.stringify(a); out.main = T.loadSave().s.day;
// 2) 저장이 깨짐 → 백업
store.tb_save_v2 = "{깨짐"; store.tb_bak_v2 = JSON.stringify(b); const r2 = T.loadSave(); out.bak = [r2.s.day, r2.why];
out.brokenKept = Object.keys(store).some(k => k.startsWith("tb_broken_"));
// 3) 새 기기(이 기기 저장 없음) + 프로필 사본 → 프로필에서 되살림
delete store.tb_save_v2; delete store.tb_bak_v2; store.nr_bonus = JSON.stringify({ coins: 3, tb: { v: 2, p: 4010, t: 1, s: JSON.stringify(a) } });
const r3 = T.loadSave(); out.prof = [r3.s.day, r3.why];
// 4) 이 기기가 더 앞서 있으면 이 기기 것
const c = T.fresh(); c.day = 6; store.tb_save_v2 = JSON.stringify(c); out.localAhead = T.loadSave().s.day;
// (새) 탭 두 개: 옛 탭(B, 둘째 날)이 새 탭(A, 다섯째 날)이 쓴 기록을 덮지 못함
for (const k of Object.keys(store)) delete store[k];
const A = T.fresh(); A.day = 5; A.n = 30; A.t = 111; store.tb_save_v2 = JSON.stringify(A);
store.nr_bonus = JSON.stringify({ tb: { v: 2, p: T.prog(A), t: 111, s: JSON.stringify(A) } });
const B = T.fresh(); B.day = 2; B.n = 5; B.t = 50; T.set(B); T.lastT(50);
T.save(); T.mirror();
out.tabs = [JSON.parse(store.tb_save_v2).day, T.stale(), JSON.parse(JSON.parse(store.nr_bonus).tb.s).day];
// (새) 깊은 검사: plots 칸 null, ev null, coins 글자, 모르는 장면, 장터인데 mk 없음 → 모두 깨진 저장
const bad = [o => { o.plots = o.plots.map(() => null); }, o => { o.ev = null; }, o => { o.coins = "abc"; }, o => { o.scene = "zzz"; }, o => { o.scene = "market"; o.mk = null; }];
out.deep = bad.map(f => { const o = T.fresh(); f(o); return T.valid(o); });
// (시험관 3-1) 장 사진 3초 사이에 닫힘: 저장이 깨진 것으로 보이면 안 되고, 날·동전 그대로 가게부터
for (const k of Object.keys(store)) delete store[k];
const P8 = T.fresh(); P8.day = 8; P8.coins = 89; P8.scene = "market"; P8.mk = { ph: "photo", front: [], pt: 2 };
out.photoValid = T.valid(P8);
store.tb_save_v2 = JSON.stringify(P8); const rp = T.loadSave(); out.photoLoad = [rp.s.day, rp.s.coins, rp.s.mk.ph, rp.why];
// (v2) 24일판: 10일째·18칸 저장이 멀쩡한 것으로, 25일째·13칸은 깨진 것으로
const D = T.fresh(); D.day = 24; while (D.plots.length < 18) D.plots.push({ ...D.plots[11] }); const D10 = T.fresh(); D10.day = 10;
const D25 = T.fresh(); D25.day = 25; const D13 = T.fresh(); D13.plots.push({ ...D13.plots[0] });
out.days = [D, D10, D25, D13].map(T.valid);
// (v2) 24일째 꽉 찬 저장도 4,500자 아래(프로필 사본 6,000자 한도 안)
for (const p of D.plots) Object.assign(p, { s: 2, c: "spinach", g: 2.6666666666666665, w: 1, q: 3, fr: 1, cv: 1, h: 0, th: 1, tq: 1, lc: 1, pop: 0.38 });
for (let d = 1; d <= 24; d++) { D.pick[d] = 3; D.memo.push(d); D.ev["in" + d] = 1; D.ev["mk" + d] = 1; D.ev["tired" + d] = 1; D.ev["scl" + d] = 1; for (const k of ["m", "f", "b", "k", "sun"]) D.ev[d + k] = 1; }
for (const k of ["sunja", "doyun", "manseok", "mikyeong", "bonggu", "jiyoung", "junho", "jeongho"]) { D.rel[k] = 3; D.seat[k] = 2; }
for (const k of ["namul", "dallae", "soup", "pajeon", "beomuri", "geotjeori"]) D.cook[k] = 2;
for (let k = 0; k < 8; k++) D.due.push([24, 100 + k]);
D.photo = {}; for (const d of [3, 8, 13, 18, 23]) D.photo[d] = { f: Array(12).fill("grandpa"), w: Array(6).fill("sunja"), c: Array(8).fill("bride"), pk: "story" };
for (const k of ["cred", "cblue", "cflower", "hknit", "hred", "fpaint", "fflower"]) D.own[k] = 1;
for (const k of ["spinach", "naengi", "yeolmu", "sangchu", "jjokpa"]) D.inv[k] = [0, 9, 9, 9]; D.today = Array(20).fill("spinach");
D.know = ['elder','baker','gramps','jeon','kid','father','stand','cough','guest','next']; D.hand = { 5: 'naengi', 20: 'ssuk' }; D.ex = { tw: 3, sh: 'button', lo: { rglove: [14, 'junho'], tag: [15, 'junho'], tub: [16, 'mikyung'] } }; D.hook = { d: 21, f: 1, n: { jiyoung: 12, mikyung: 12, junho: 12 }, q: Array.from({ length: 5 }, () => [22, 'jiyoung', 3]) };
T.set(D); T.tidyEv(); out.size = T.ser(D).length; out.same = JSON.stringify(T.parse(T.ser(D)).plots.map(p => [p.s, p.c, p.q, p.w, p.lc])) === JSON.stringify(D.plots.map(p => [p.s, p.c, p.q, p.w, p.lc]));
// (v2) 8일판(v1) 기록: 지우지 않고, 동전과 꾸미기만 옮겨 첫째 날부터
for (const k of Object.keys(store)) delete store[k];
const O = JSON.stringify({ v: 1, n: 40, t: 5, day: 7, coins: 31, own: { cred: 1, hknit: 1 }, eq: { cloth: "cred", hat: "", fence: "" }, plots: [], inv: {}, ev: {}, scene: "rest" });
store.tb_save_v1 = O; const r1 = T.loadSave(); out.v1 = [r1.why, r1.s.day, r1.s.coins, r1.s.own.cred, r1.s.own.hknit, r1.s.eq.cloth, T.valid(r1.s)];
store.nr_bonus = JSON.stringify({ tb: { v: 1, p: 7040, t: 5, s: O } }); T.set(r1.s); T.lastT(0); T.save(); T.mirror(); const tb = JSON.parse(store.nr_bonus).tb;
out.v1kept = [store.tb_save_v1 === O, tb.v, tb.o && tb.o.s === O]; delete store.tb_save_v1; delete store.tb_save_v2; delete store.tb_bak_v2;
r1.s.day = 1; const r4 = T.loadSave(); out.v1again = [r4.why, r4.s.coins];
// (v2) 해는 시계가 아니라 한 일만큼, 노을에서 멈춤
const W = T.fresh(); T.set(W); const f0 = W.f; T.spend(8); const f1 = W.f; T.spend(100); out.sun = [f0, f1, W.f, W.en];
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class T(unittest.TestCase):
    def test_naengi_drawn_where_tapped(self):
        # 냉이 그림이 누르는 자리(herbSpots)를 따라가야 한다: 셋 중 하나라도 ngp 를 안 넘기면 옛 자리에 그려진다
        js = ROOT / "playground" / "shelf" / "teotbat" / "js"
        self.assertIn("ngp:g3.map", (js / "teotbat.js").read_text(encoding="utf-8"))
        self.assertIn("ngp:o.ngp", (js / "teotbat-skin.js").read_text(encoding="utf-8"))
        self.assertIn("(st.ngp || L.ng).forEach", (js / "teotbat-fa-field.js").read_text(encoding="utf-8"))

    def test_server_keeps_and_never_rewinds(self):
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", SERVER_JS, (PG / "functions/api/profile.js").as_uri()], capture_output=True, text=True, check=True)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["kept"]["p"], 5012)
        self.assertTrue(o["badStr"] and o["tooLong"] and o["arr"])
        self.assertTrue(o["bigOk"], "사본 때문에 프로필 저장이 거절되면 안 됨")
        # 이름표(gid)가 다른 텃밭은 더 나아갔어도 서버에 있던 것을 덮지 못한다. 같은 텃밭은 나아간 쪽
        self.assertEqual(o["otherGarden"], [3005, 20005, 5005, 5005, 2, 20005, 3005])
        self.assertEqual(o["merge"], 5012)
        self.assertTrue(o["mergeTie"])
        self.assertEqual(o["mergeBroken"], 3005, "깨진 사본이 좋은 사본을 이기면 안 됨")
        self.assertEqual(o["mergeEmpty"], 3005, "(시험관 2-4) 날짜만 있는 빈 사본이 진짜 저장을 이기면 안 됨")
        self.assertTrue(o["cleanBroken"])
        self.assertEqual(o["pCapped"], 3499, "p 는 s 의 날짜로 올릴 수 있는 만큼만")
        self.assertEqual(o["handmade"], [True] * 4, "(시험관 3-3) 손으로 만든 사본은 받지 않음")
        self.assertEqual(o["mergeHandmade"], 3005)
        self.assertTrue(o["photoOk"], "(시험관 3-1) 사진 단계 장터 사본도 받아야 함")
        self.assertEqual(o["v2"], [True, True, False, False, False, False, True, False])
        self.assertEqual(o["hands"], [True] * 3, "알아본 손님·창문 손·문고리 칸이 다른 기기로 옮길 때 사라지면 안 됨")
        self.assertEqual(o["handsBad"], [True] * 7)
        self.assertEqual(o["v2merge"], [[2, 1003, 8010], [2, 1003, 8010], [2, 10005, 8010]], "v2 가 늘 이기고 8일판은 o 칸에 남음")
        self.assertTrue(o["v2room"], "자리가 모자라면 8일판 사본부터 빠지고 24일판은 남음")
        self.assertEqual(o["afterStale"], 5012, "옛 기기의 2일째 사본이 5일째 기록을 덮으면 안 됨")
        self.assertEqual(o["afterNone"], 5012, "사본 없는 저장이 와도 서버 사본은 남아야 함")

    def test_client_picks_best_save(self):
        r = subprocess.run(["node", "-e", CLIENT_JS, str(PG / "shelf/teotbat/js/teotbat.js")], capture_output=True, text=True, check=True)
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
        self.assertTrue(o["photoValid"])
        self.assertEqual(o["days"], [True, True, False, False], "10일째부터 저장이 깨진 것으로 처리되면 안 됨")
        self.assertTrue(o["same"], "짧게 쓴 밭을 다시 읽으면 그대로")
        self.assertLess(o["size"], 4500, "24일째 저장이 4,500자를 넘으면 안 됨")
        self.assertEqual(o["v1"], ["v1", 1, 31, 1, 1, "cred", True], "8일판의 동전·꾸미기를 옮기고 첫째 날부터")
        self.assertEqual(o["v1kept"], [True, 2, True], "8일판 기록은 지우지 않고 따로 남김")
        self.assertEqual(o["v1again"], ["profile", 31])
        self.assertEqual([o["sun"][0], o["sun"][1], o["sun"][2], o["sun"][3]], [0, 0.25, 1, 0], "해는 한 일만큼(첫날 32칸), 노을에서 멈춤")
        self.assertEqual(o["photoLoad"], [8, 89, "after", ""], "(시험관 3-1) 사진 때 닫아도 8일째·동전 그대로. 2판: 가게 앞의 장 끝 이야기부터 이어짐")

    def test_every_market_phase_is_savable(self):
        """(시험관 3-1) 게임이 쓰는 장터 단계(ph)가 전부 MK_PH 에 있고, 서버 사본 검사(profile.js)와 목록이 같다"""
        import re
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        prof = (PG / "functions/api/profile.js").read_text(encoding="utf-8")
        lst = re.search(r"const MK_PH=\[([^\]]*)\]", src).group(1)
        allowed = re.findall(r"'(\w+)'", lst)
        used = set(re.findall(r"\bph='(\w+)'", src)) | set(re.findall(r"\bph:'(\w+)'", src))
        self.assertTrue(used and used <= set(allowed), (used, allowed))
        self.assertNotIn("['prep','sell','after','shop']", src, "단계 목록을 따로 적지 말 것")
        plst = re.search(r"const TB_MK_PH = \[([^\]]*)\]", prof).group(1)
        self.assertEqual(re.findall(r'"(\w+)"', plst), allowed)
        sc = re.findall(r"'(\w+)'", re.search(r"const SCENES=\[([^\]]*)\]", src).group(1))
        self.assertEqual(re.findall(r'"(\w+)"', re.search(r"const TB_SCENES = \[([^\]]*)\]", prof).group(1)), sc)

    def test_shop_ignores_carried_taps(self):
        """(시험관 3-2) 장 끝 대사를 빠르게 넘기던 손가락이 가게 물건을 사지 않게"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertRegex(src, r"shopM=\(\)=>\(?\{k:'shop',t0:clock")
        self.assertIn("(clock-modal.t0<.6||(ptr.s0??0)<modal.t0)", src)

    def test_no_daily_cap_and_no_clock(self):
        """(기획 2판 5장) 하루 3일 제한과 180초 시계를 없앴다: 옛 시험(기기 날짜 돌리기로 제한 풀기)은 제한과 함께 사라짐.
        하루는 마루에 앉아야만 끝난다"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        for gone in ("capped", "noCap", "rmax", "const DAY=180", "S.f+=dt"):
            self.assertNotIn(gone, src)
        self.assertIn("쉬어도 그대로 있다", src)

    def test_market_regressions_in_source(self):
        """(시험관 2-2·2-3) '누구 줄까' 더블탭 null 막기, 장 도중 새로고침 때 덤 기록·판 수도 장 시작으로 — 소스에 남아 있는지
        (실제 동작은 브라우저 스크립트로 확인: 제작-6차 보고)"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("const mm=modal;if(!mm||mm.k!=='who')return;", src)
        self.assertIn("S.dum=JSON.parse(S.mk.dum0)", src)
        self.assertIn("S.mk.earned=0;S.mk.served=0;", src)
        self.assertIn("dum0:JSON.stringify(S.dum||{})", src)

    def test_day8_contest_in_source(self):
        """(기획 장날 2차 결정) 8일째 '두 무리 마지막 한 단' — 두 번, 한 단만 맡아 두고, 진 쪽은 기쁘게 바꾸며 실패 문구가 없다"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("contest:last?pid:''", src)
        self.assertIn("m.cres={pid:c.contest,t}", src)
        self.assertIn("bk('swap'", src)   # 바꿔 사는 말은 이야기 자료(BARK.swap)
        self.assertIn("&&!g.sw", src)
        self.assertIn("ats=d===8?[3,9,13,26,30,50,58]", src)

    def test_round6_in_source(self):
        """(비평 라운드 5) 빈 가게면 다음 손님 당김, 장 사진 주인공·공책으로, 괭이 손맛, 사장님 약속"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("if(m.er>1.2&&m.q.length", src)
        self.assertIn("m.q.forEach(o=>o.at-=dd)", src)
        self.assertIn("HP.note={x:x0-p*2+B.w/2", src)
        self.assertIn("for(let k=0;k<12;k++)FX.push", src)
        self.assertIn("'톡',P.white,12", src)
        self.assertIn("mk1('bossno')", src)   # 냉이가 없을 때 말은 이야기 자료(d3_bossno)
        self.assertIn("function drawFarm(M", src)
        # 한 줄 주석이 뒤 코드를 삼키지 않았는지(라운드 6에서 한 번 생긴 실수)
        for line in src.splitlines():
            if "//" in line and "m.prevN=n" in line:
                self.assertLess(line.index("m.prevN=n"), line.index("//"))
        self.assertIn("if(S.day===3){", src)

    def test_round7_in_source(self):
        """(비평 라운드 6) 누구 줄까 몫을 장 시작부터 맡아 둠, 8일 까치·순자 덤, 글자 겹침 막기, 된장국 그림"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("if(m.q.some(o=>o.pick)){const h=SELL.filter(t=>inv(t)>0&&t!=='naengi');m.resv=", src)
        self.assertIn("m.magDone=S.day!==3&&S.day!==8;", src)
        self.assertNotIn("sunja8", src)   # 2판 8일엔 순자 덤 대신 말씨 손님
        self.assertIn("m.gh===t?1:0", src)   # 말씨 손님 몫 한 단은 맡아 둔다
        self.assertIn("y-=12;", src)
        self.assertIn("function gukbap(){// 냉이된장국 한 그릇: 둥근 뚝배기", src)
        self.assertIn("botDum=!!(o&&o.dum)", src)
        self.assertIn("if(c&&c.pick&&m&&m.resv===t){", src)
        self.assertIn("&&c.who!=='boss'&&!c.pick&&", src)

    def test_round8_pairs_reserved_in_source(self):
        """(비평 라운드 7) 8일째 두 무리 짝 몫을 장 시작부터 맡아 두고, 짝 손님은 고를 때까지 기다려 준다"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        self.assertIn("function nextPair()", src)
        self.assertIn(" nextPair();\n", src)
        self.assertIn("if(!(c.contest&&!(m.cdone||{})[c.contest])&&!DLG.length&&!modal&&!(S.day===3&&!m.st.served))c.pat-=dt;", src)
        self.assertIn("[pid]=1;nextPair();", src)
        self.assertIn("mk1('magpie',go)", src)   # 까치 말은 이야기 자료(d3_magpie)


    def test_story_text_is_not_in_code(self):
        """(2판) 이야기 글은 teotbat-story.js 한 곳에만. 일찍 마쳐도 그날 꼭 볼 장면은 마치기 전에, 나머지는 저녁에(3회차: tests/test_teotbat_evening.py)"""
        src = (PG / "shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        for w in ("say('sunja'", "say('boss'", "say('kid'", "say('phone'"):
            self.assertNotIn(w, src)
        self.assertIn("nx({slot:'eve'}", src)
        self.assertIn('const u=mustNow();if(u){mustGo(u);return}', src)
        self.assertIn("nx({slot:'night'}", src)

    def test_round9_polish_in_source(self):
        src = (ROOT / "playground/shelf/teotbat/js/teotbat.js").read_text(encoding="utf-8")
        assert "&&!DLG.length&&!modal&&!(S.day===3&&!m.st.served))c.pat-=dt;" in src  # 말풍선·창이 떠 있으면 기다림이 줄지 않는다
        assert "'두 분 중 누구 줄까?'" in src
        assert "'이건 맡아 둔 거예요~'" in src
        assert "ST().line(S,'rest'" in src and "경로당" in src  # 남은 채소는 자료의 rest 줄을 말하는 사람이 가져간다


if __name__ == "__main__":
    unittest.main()

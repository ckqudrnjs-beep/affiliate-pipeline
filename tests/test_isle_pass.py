"""에잇섬: 개발자·테스터는 코인 없이(1/1 BK '개발자는 코인 제약없이 사용 테스터도 코인제약없이'). 지갑은 그대로, 보통 사람은 전과 같음."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "playground" / "static"

JS = r"""
const fs = require("fs"), vm = require("vm"), S = process.argv[1] + "/", out = {};
function boot(store, srv) {   // 사이트에서 게임을 한 번 켬. srv: 서버 답(null = 끊김)
  const w = { calls: [], console, setTimeout, clearTimeout, setInterval() {}, clearInterval() {}, Date, Math, JSON, URLSearchParams, Event: class {}, addEventListener() {}, location: { hostname: "5raksil.com", search: "" } };
  w.window = w.parent = w.self = w; w.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  w.fetch = async (u, o) => { const b = JSON.parse(o.body); w.calls.push(b.a); if (!srv) throw 1; return { ok: true, json: async () => srv(b) }; };
  w.document = { readyState: "complete", getElementById: () => null, createElement: () => ({}), head: { appendChild: s => { vm.runInContext(fs.readFileSync(S + "js/tester.js", "utf8"), w); s.onload(); } } };
  vm.createContext(w); for (const f of ["island-town.js", "island-arena.js", "island-sim.js", "island-prog.js"]) vm.runInContext(fs.readFileSync(S + "duel-app/" + f, "utf8"), w);
  return w;
}
const YES = b => (b.a === "tester" ? { tester: true } : { dev: false }), NO = () => ({ tester: false, dev: false }), DEV = b => (b.a === "dev" ? { dev: b.t === "tok" } : { tester: false });
const wait = () => new Promise(r => setTimeout(r, 20)), nr = s => JSON.parse(s.nr_bonus), yesterday = s => { s.nr_tester = (s.nr_tester || "").replace(/^[^|]*/, "2026-01-01"); };
const see = P => ({ coin: P.ITEMS.filter(i => i.coin).every(i => P.isOpen(i)), lv: P.ITEMS.filter(i => !i.coin && i.lv > 1).some(i => P.isOpen(i)), gun: P.ownsGun("lmg"), eq: P.get().eq.suit });
(async () => {
  let s = { nr_bonus: JSON.stringify({ coins: 7 }) }, w = boot(s, YES); await wait(); out.guest = [see(w.ISLE_PROG), w.calls.length, w.ISLE_PROG.equip("suit", "holosuit")];
  s = { nr_pcode: "ABCD", nr_bonus: JSON.stringify({ coins: 7 }) }; w = boot(s, NO); await wait(); out.plain = [see(w.ISLE_PROG), w.ISLE_PROG.buy("gun", "lmg")];
  s = { nr_pcode: "ABCD", nr_bonus: JSON.stringify({ coins: 7, own: { "g:eightsome:skin:holohelm": 1 } }) }; w = boot(s, YES); await wait(); let P = w.ISLE_PROG;
  out.tester = [see(P), P.equip("suit", "holosuit"), P.equip("helmet", "holohelm"), P.buy("gun", "lmg"), P.buy("skin", "holosuit"), nr(s).coins, Object.keys(nr(s).own).length];
  out.noCode = !JSON.stringify(s.isle_free).includes("ABCD");
  yesterday(s); w = boot(s, null); out.at0 = see(w.ISLE_PROG); await wait(); out.offline = see(w.ISLE_PROG);   // 다음 날 켜는 순간에도 · 인터넷이 끊겨도 입던 옷 그대로
  const s2 = { ...s, nr_pcode: "OTHER", nr_bonus: JSON.stringify({ coins: 1 }) }; w = boot(s2, NO); out.other = see(w.ISLE_PROG);   // 같은 기기의 다른 사람
  yesterday(s); w = boot(s, NO); await wait(); P = w.ISLE_PROG; out.off = [see(P), P.get().eq.helmet, nr(s).coins, s.isle_free || ""];   // 테스터 해제: 산 것은 남음
  s = { nr_dev: "tok", nr_bonus: JSON.stringify({ coins: 0, isle: { v: 1, xp: 50, t: 9, eq: { suit: "holosuit" } } }) }; w = boot(s, DEV); await wait(); out.dev = see(w.ISLE_PROG);   // 새 기기: 프로필에서 입던 것 되살림
  P = w.ISLE_PROG; P.award({ surv: 60, place: 3, places: 8, kills: 1 }); out.devMatch = [P.get().eq.suit, nr(s).isle.eq.suit]; w = boot(s, null); await wait(); out.devAgain = see(w.ISLE_PROG);   // 한 판 뒤 · 다시 켜도
  s = { nr_pcode: "ABCD", nr_bonus: JSON.stringify({ coins: 0, isle: { v: 1, xp: 3000, t: 9, eq: { suit: "holosuit" } } }) }; w = boot(s, YES); await wait(); out.levels = [see(w.ISLE_PROG).eq, nr(s).coins > 0];   // 밀린 레벨 코인이 있는 새 기기
  s = { nr_pcode: "AAAA", nr_bonus: JSON.stringify({ coins: 0 }) }; w = boot(s, b => ({ tester: b.code === "AAAA" })); s.nr_pcode = "BBBB"; await wait(); out.swap = [see(w.ISLE_PROG).coin, s.isle_free || ""];   // 묻는 사이 보통 사람으로 바뀜
  s = { nr_pcode: "BBBB", nr_bonus: JSON.stringify({ coins: 0 }) }; w = boot(s, b => ({ tester: b.code === "AAAA" })); s.nr_pcode = "AAAA"; await wait(); out.swap2 = see(w.ISLE_PROG).coin;
  s = { nr_dev: "tok", nr_bonus: JSON.stringify({ coins: 0 }) }; w = boot(s, DEV); await wait(); P = w.ISLE_PROG; P.equip("suit", "holosuit"); delete s.nr_dev; await P.checkPass(); out.logout = see(P);   // 켜 둔 채 로그아웃
  console.log(JSON.stringify(out));
})();
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class TesterPass(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(STATIC)], capture_output=True, text=True, timeout=60)
        if r.returncode:
            raise AssertionError(r.stderr[-1500:])
        cls.o = json.loads(r.stdout)

    def test_everyone_else_still_pays(self):
        for k in ("guest", "plain"):
            self.assertEqual((self.o[k][0]["coin"], self.o[k][0]["gun"]), (False, False), k)
        self.assertEqual(self.o["guest"][1:], [0, False])   # 프로필이 없으면 서버에 묻지도 않음
        self.assertEqual(self.o["plain"][1], "poor")
        self.assertFalse(self.o["other"]["coin"], "같은 기기의 다른 프로필은 못 씀")

    def test_tester_uses_everything_without_coins(self):
        see, suit, helm, gun, skin, coins, own = self.o["tester"]
        self.assertEqual((see["coin"], see["gun"], see["lv"]), (True, True, False))   # 레벨로 여는 것은 그대로
        self.assertEqual((suit, helm, gun, skin), (True, True, "have", "have"))
        self.assertEqual((coins, own), (7, 1), "코인도 산 표시도 안 바뀜")
        self.assertTrue(self.o["noCode"], "복구 코드를 또 적지 않음")

    def test_clothes_stay_on_next_day_and_offline(self):
        for k in ("at0", "offline"):
            self.assertEqual((self.o[k]["coin"], self.o[k]["eq"]), (True, "holosuit"), k)

    def test_ended_tester_keeps_only_what_was_bought(self):
        see, helm, coins, left = self.o["off"]
        self.assertEqual((see["coin"], see["eq"], helm, coins, left), (False, None, "holohelm", 7, ""))

    def test_developer_device(self):
        self.assertEqual((self.o["dev"]["coin"], self.o["dev"]["eq"]), (True, "holosuit"))
        self.assertEqual((self.o["logout"]["coin"], self.o["logout"]["eq"]), (False, None))

    def test_clothes_from_another_device_survive_a_match(self):
        self.assertEqual(self.o["devMatch"], ["holosuit", "holosuit"])
        self.assertEqual(self.o["devAgain"]["eq"], "holosuit")
        self.assertEqual(self.o["levels"], ["holosuit", True])

    def test_answer_never_lands_on_the_next_profile(self):
        self.assertEqual(self.o["swap"], [False, ""])
        self.assertTrue(self.o["swap2"])


if __name__ == "__main__":
    unittest.main()

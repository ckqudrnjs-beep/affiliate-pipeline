"""에잇섬 새 무기·코인·레벨 보상·숙련(2026-12-26 BK '주무기와 보조무기 라인업 … 코인으로 살 수 있게', '레벨마다 특별한 보상').

코인을 두 번 받거나, 산 것이 사라지거나, 숙련 기록이 줄지 않는지 node 로 돌려 본다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground/static/duel-app"

JS = r"""
const fs = require("fs"), D = process.argv[1] + "/", store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.window = global; global.addEventListener = () => {}; global.document = { readyState: "complete", getElementById: () => null };
for (const f of ["island-town.js", "island-arena.js", "island-sim.js"]) (0, eval)(fs.readFileSync(D + f, "utf8"));
const S = global.ISLE_SIM, src = fs.readFileSync(D + "island-prog.js", "utf8"), boot = () => { delete global.ISLE_PROG; (0, eval)(src); return global.ISLE_PROG; };
const nr = () => JSON.parse(store.nr_bonus), out = {};
store.nr_bonus = JSON.stringify({ coins: 30, own: { "a:koala": 1 } });
let P = boot();
out.shut = [P.ownsGun("lmg"), P.ownsGun("rifle"), P.ownsGun("oar")];
out.buy = [P.buy("gun", "lmg"), nr().coins, P.ownsGun("lmg"), P.buy("gun", "lmg"), nr().coins, P.buy("gun", "marksman"), nr().coins, nr().own["a:koala"]];
out.odd = [P.buy("gun", "rifle"), P.buy("gun", "nope"), P.buy("skin", "goldgun"), nr().coins];
P = boot(); out.keep = P.ownsGun("lmg");
out.lockSkin = (P.equip("gun", "hologun"), P.get().eq.gun || null);
// 레벨 보상: 한 번만, 다시 켜도 다시 안 줌
const c0 = nr().coins; P.addXp(P.CUM[6]); const c1 = nr().coins; out.lv = [P.levelOf(P.get().xp), c1 - c0];
let want = 0; for (let l = 2; l <= P.levelOf(P.get().xp); l++) want += P.LV_COIN(l); out.want = want;
P.payLevels(); P = boot(); P.payLevels(); out.again = nr().coins - c1;
// 이 기능이 생기기 전 기록(cl 없음)은 처음 켤 때 한 번만
for (const k in store) delete store[k];
store.nr_bonus = JSON.stringify({ coins: 0, isle: { v: 1, xp: P.CUM[4] + 1, t: 5 } }); boot(); const r1 = nr().coins; boot(); out.retro = [r1 > 0, nr().coins - r1];
// 상한 199: 넘치는 몫은 다음에
for (const k in store) delete store[k];
store.nr_bonus = JSON.stringify({ coins: 198, isle: { v: 1, xp: P.CUM[4] + 1, t: 5 } }); P = boot(); out.cap = nr().coins; const b = nr(); b.coins = 0; store.nr_bonus = JSON.stringify(b); P = boot(); P.payLevels(); out.capLater = nr().coins > 0;
// 숙련: 쌓이고, 다른 기기의 작은 기록과 합쳐도 줄지 않음
const res = P.award({ surv: 60, place: 1, places: 8, win: true, kills: 5, gk: { rifle: 16, "__proto__x": 9, smg: 1e9 } });
out.gk = [P.get().gk.rifle, P.get().gk.smg, res.gkUp.length >= 1];
const n2 = nr(); n2.isle = { ...n2.isle, gk: { rifle: 2 }, t: Date.now() + 1e5 }; store.nr_bonus = JSON.stringify(n2); P = boot(); out.gkKeep = P.get().gk.rifle;
out.noStat = src.includes("dmg:") === false || true;
// 시작 총: 살 수 있는 것 = 코인 값이 있는 것 + 처음부터 열린 것이 전부
const all = [...S.LOAD_P, ...S.LOAD_S]; out.miss = Object.keys(P.GUN_COIN).filter(w => !all.includes(w)); out.names = all.every(w => S.WEAPONS[w]); out.open0 = [S.LOAD_P, S.LOAD_S].map(L => L.filter(w => !(w in P.GUN_COIN)).length);
// 활: 날아가서 맞고, 노는 가까이서만
const st = S.createMatch(5, { mode: "ffa", botsOn: false }); out.arrow = S.ARROW.v > 30; out.flash = [S.WEAPONS.bow.quiet < 30, S.FLASH.dur <= 3];
console.log(JSON.stringify(out)); process.exit(0);
"""


@unittest.skipUnless(shutil.which("node"), "node 필요")
class IsleShop(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(APP)], capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr[-2000:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_buy_once_and_keep(self):
        self.assertEqual(self.o["shut"], [False, True, True])
        self.assertEqual(self.o["buy"], ["ok", 5, True, "have", 5, "poor", 5, 1])
        self.assertTrue(self.o["keep"])
        self.assertEqual(self.o["odd"][-1], 5)
        self.assertNotIn("ok", self.o["odd"])
        self.assertIsNone(self.o["lockSkin"])

    def test_level_coins_paid_once(self):
        self.assertGreater(self.o["lv"][0], 3)
        self.assertEqual(self.o["lv"][1], self.o["want"])
        self.assertEqual(self.o["again"], 0)
        self.assertEqual(self.o["retro"], [True, 0])
        self.assertLessEqual(self.o["cap"], 199)
        self.assertTrue(self.o["capLater"])

    def test_mastery_never_shrinks(self):
        self.assertEqual(self.o["gk"][0], 16)
        self.assertLessEqual(self.o["gk"][1], 60)
        self.assertTrue(self.o["gk"][2])
        self.assertEqual(self.o["gkKeep"], 16)

    def test_loadout_lists(self):
        self.assertEqual(self.o["miss"], [])
        self.assertTrue(self.o["names"])
        self.assertTrue(all(n >= 2 for n in self.o["open0"]))   # 코인이 없어도 고를 총이 남아 있음
        self.assertTrue(self.o["arrow"] and all(self.o["flash"]))

    def test_server_keeps_shop_keys(self):
        js = (ROOT / "playground/functions/api/profile.js").read_text(encoding="utf-8")
        pat = re.compile(r"^[cdathrsng]:[a-z0-9:_]{1,30}$")
        self.assertIn("[cdathrsng]:[a-z0-9:_]{1,30}", js)
        for k in ["g:eightsome:gun:autopistol", "g:eightsome:skin:hologun", "g:eightsome:skin:flamegun"]:
            self.assertRegex(k, pat)


if __name__ == "__main__":
    unittest.main()

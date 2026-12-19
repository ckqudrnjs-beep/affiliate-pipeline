"""에잇섬 결투장 모드(duel1·duel2) 시뮬레이션 및 기록 테스트."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DUEL_DIR = ROOT / "playground" / "static" / "duel-app"

SIM_TEST_JS = r"""
const fs = require("fs");
const vm = require("vm");
const src = fs.readFileSync(process.argv[1], "utf8");
const ctx = { window: {}, Math, Float32Array, Int32Array, Uint8Array, Map, Set, Object, Array, Number, String, Boolean, JSON, console };
ctx.globalThis = ctx;
vm.runInNewContext(src, ctx);
const S = ctx.window.ISLE_SIM;

function playBots(seed, mode, dmap) {
  const opts = { mode };
  if (dmap) opts.dmap = dmap;
  const st = S.createMatch(seed, opts);
  const initCount = st.fighters.length;
  const initPickups = st.pickups.length;
  const initArmor = st.fighters.map(f => f.armor);
  const initR = st.zone.r;
  const initY = st.fighters[0].y;
  const mapId = st.duel.map;
  const f0 = st.fighters[0];
  f0.isBot = true;
  f0.ai = S._newAI(st.R);
  f0.ai.state = "duel"; f0.ai.lx = f0.x; f0.ai.lz = f0.z; f0.ai.yaw = f0.yaw;
  while (!st.over && st.time < 900) {
    S.step(st, 1 / 20);
    st.events.length = 0;
  }
  return {
    over: st.over,
    mapId,
    initCount,
    initPickups,
    initArmor,
    initR,
    initY,
    score: st.duel.score.slice(),
    winTeam: st.winTeam,
    rounds: st.duel.rounds.length,
    time: st.time,
  };
}

const d1 = playBots(3, "duel1");
const d1b = playBots(3, "duel1");
const d2 = playBots(5, "duel2");
const roof1 = playBots(2, "duel1", "roof");
const roof2 = playBots(4, "duel2", "roof");
const bath1 = playBots(2, "duel1", "bath");
const bath2 = playBots(4, "duel2", "bath");
const rnd1 = playBots(7, "duel1", "rnd");
console.log(JSON.stringify({ d1, d1b, d2, roof1, roof2, bath1, bath2, rnd1 }));
"""

PROG_TEST_JS = r"""
const fs = require("fs");
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.window = { addEventListener() {} };
global.addEventListener = () => {};
global.document = { readyState: "complete", getElementById: () => null };
eval(fs.readFileSync(process.argv[1], "utf8"));
const P = window.ISLE_PROG;
const resWin = P.award({ duel: true, mode: "duel1", duelWins: 4, duelOpp: 2, win: true, surv: 180, kills: 4, dmg: 600, dev: "pc" });
const resLoss = P.award({ duel: true, mode: "duel2", duelWins: 2, duelOpp: 4, win: false, surv: 200, kills: 3, dmg: 400, dev: "phone" });
for (let i = 0; i < 60; i++) P.award({ duel: true, mode: "duel1", duelWins: 4, duelOpp: 1, win: true, surv: 150, kills: 4, dmg: 500, dev: "pc" });
const hist = P.duelHist();
console.log(JSON.stringify({
  winLines: resWin.lines.map(l => l.id),
  winTotal: resWin.total,
  lossLines: resLoss.lines.map(l => l.id),
  lossTotal: resLoss.total,
  histLen: hist.length,
  sample: hist[0],
  last: hist[hist.length - 1],
}));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleDuelTest(unittest.TestCase):
    def test_duel1_and_duel2_bot_matches_finish_first_to_4(self):
        r = subprocess.run(
            ["node", "-e", SIM_TEST_JS, str(DUEL_DIR / "island-sim.js")],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(r.stdout)
        d1, d1b, d2 = out["d1"], out["d1b"], out["d2"]
        # duel1: 2명, 줍는 물건 없음, 방탄 50, 밀물 38m, 먼저 4점 승, 결정적
        self.assertTrue(d1["over"])
        self.assertEqual(d1["initCount"], 2)
        self.assertEqual(d1["initPickups"], 0)
        self.assertEqual(d1["initArmor"], [50, 50])
        self.assertEqual(d1["initR"], 38)
        self.assertEqual(max(d1["score"]), 4)
        self.assertEqual(d1["winTeam"], 0 if d1["score"][0] == 4 else 1)
        self.assertEqual((d1["score"], d1["time"]), (d1b["score"], d1b["time"]))
        # duel2: 4명, 먼저 4점 승
        self.assertTrue(d2["over"])
        self.assertEqual(d2["initCount"], 4)
        self.assertEqual(d2["initPickups"], 0)
        self.assertEqual(max(d2["score"]), 4)
        self.assertEqual(d2["winTeam"], 0 if d2["score"][0] == 4 else 1)
        # 새 결투장 맵 2종(학교 옥상·목욕탕) + 랜덤 모두 4승 정상 종료
        for key, exp_map, exp_n, exp_y in [
            ("roof1", "roof", 2, 14.0),
            ("roof2", "roof", 4, 14.0),
            ("bath1", "bath", 2, 2.0),
            ("bath2", "bath", 4, 2.0),
        ]:
            m = out[key]
            self.assertTrue(m["over"], key)
            self.assertEqual(m["mapId"], exp_map)
            self.assertEqual(m["initCount"], exp_n)
            self.assertEqual(m["initPickups"], 0)
            self.assertAlmostEqual(m["initY"], exp_y, places=1)
            self.assertEqual(max(m["score"]), 4)
            self.assertEqual(m["winTeam"], 0 if m["score"][0] == 4 else 1)
        self.assertTrue(out["rnd1"]["over"])
        self.assertIn(out["rnd1"]["mapId"], ("square", "roof", "bath"))

    def test_duel_xp_and_history_cap_50(self):
        r = subprocess.run(
            ["node", "-e", PROG_TEST_JS, str(DUEL_DIR / "island-prog.js")],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(r.stdout)
        self.assertIn("duelRound", out["winLines"])
        self.assertIn("win", out["winLines"])
        self.assertIn("duelRound", out["lossLines"])
        self.assertGreater(out["winTotal"], out["lossTotal"])
        self.assertLessEqual(out["winTotal"], 350)  # MATCH_CAP 300 + 오늘 첫 승 보너스 50
        self.assertEqual(out["histLen"], 50)
        self.assertEqual(set(out["last"].keys()), {"mode", "win", "score", "device", "date"})


if __name__ == "__main__":
    unittest.main()

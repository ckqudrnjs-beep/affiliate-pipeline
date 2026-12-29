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

LOS_TEST_JS = SIM_TEST_JS.split("function playBots")[0] + r"""
// 시작 자리(와 3m 안 걸음 자리)에서 상대 시작 자리가 보이는지: 서기·앉기 눈높이 x 무릎~머리 높이
const near = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return c.t === "cyl" ? Math.hypot(dx, dz) < c.r + 0.38 : Math.abs(dx * c.cos - dz * c.sin) < c.hw + 0.38 && Math.abs(dx * c.sin + dz * c.cos) < c.hd + 0.38; };
const out = [];
for (const map of S.DUEL_MAP_IDS) for (const mode of ["duel1", "duel2"]) {
  const st = S.createMatch(3, { mode, dmap: map }), dm = S.duelMapOf(st), sp = mode === "duel2" ? dm.sp2 : dm.sp1, g = dm.g;
  const blocked = (x, z) => st.world.colliders.some(c => !c.nm && !c.vo && c.y1 > g + 0.55 && c.y0 < g + 1.8 && near(c, x, z));
  const sees = (a, b) => [1.62, 1.15].some(eh => [0.6, 1.1, 1.62, 1.8].some(h => [-0.3, 0, 0.3].some(w => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), px = -(b[1] - a[1]) / L, pz = (b[0] - a[0]) / L;
    const dx = b[0] + px * w - a[0], dy = h - eh, dz = b[1] + pz * w - a[1], d = Math.hypot(dx, dy, dz);
    return !S.castRay(st, a[0], g + eh, a[1], dx / d, dy / d, dz / d, d - 0.05, -1, false).hit;
  })));
  const walk = (p, R) => { const s = 0.5, seen = new Set(["0,0"]), q = [[0, 0, 0]], res = []; while (q.length) { const [i, j, d] = q.shift(); res.push([p[0] + i * s, p[1] + j * s]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = (i + a) + "," + (j + b), nd = d + s * Math.hypot(a, b); if (nd > R || seen.has(k) || blocked(p[0] + (i + a) * s, p[1] + (j + b) * s)) continue; seen.add(k); q.push([i + a, j + b, nd]); } } return res; };
  let start = 0, step3 = 0, bad = 0;
  for (const side of [0, 1]) for (const a of sp[side]) {
    if (blocked(a[0], a[1])) bad++;
    for (const b of sp[1 - side]) { if (sees(a, b)) start++; for (const p of walk(a, 3)) if (sees(p, b)) step3++; }
  }
  out.push({ map, mode, start, step3, bad });
}
console.log(JSON.stringify(out));
"""

ROOF_TEST_JS = SIM_TEST_JS.split("function playBots")[0] + r"""
// 옥상: 부딪히는 것이 모두 가운데 기준 180도 짝이 있는지 + 봇 거점·시작 자리가 막히지 않았는지
const st = S.createMatch(3, { mode: "duel1", dmap: "roof" }), dm = S.duelMapOf(st), C = st.world.colliders;
const key = c => [c.t, c.t === "cyl" ? c.r : [c.hw, c.hd], c.y0, c.y1].flat().map(v => typeof v === "number" ? v.toFixed(3) : v).join();
const alone = C.filter(c => !C.some(o => key(o) === key(c) && Math.hypot(o.x + c.x, o.z + c.z) < 0.01)).length;
const near = (c, x, z, r) => { const dx = x - c.x, dz = z - c.z; return c.t === "cyl" ? Math.hypot(dx, dz) < c.r + r : Math.abs(dx) < c.hw + r && Math.abs(dz) < c.hd + r; };
const hit = (x, z) => C.some(c => !c.nm && !c.vo && c.y1 > dm.g + 0.55 && c.y0 < dm.g + 1.8 && near(c, x, z, 0.5));
const bad = dm.way.concat(...dm.sp1, ...dm.sp2).filter(p => hit(p[0], p[1])).length;
// 총알 모양이 부딪힘 상자보다 튀어나오지 않는지(허공에 막힘 방지)
let out = 0;
for (const c of C) for (const q of c.sh || []) if (q.t === "box" && c.t === "box" && (q.x - q.hw < c.x - c.hw - 0.05 || q.x + q.hw > c.x + c.hw + 0.05 || q.z - q.hd < c.z - c.hd - 0.05 || q.z + q.hd > c.z + c.hd + 0.05 || q.y1 > c.y1 + 0.01)) out++;
const kinds = {}; for (const it of st.world.arena.items) kinds[it.k] = (kinds[it.k] || 0) + 1;
console.log(JSON.stringify({ alone, bad, out, kinds }));
"""

MARKET_TEST_JS = r"""
global.window = global;
const S = require(process.argv[1]) || window.ISLE_SIM, K = S && S.createMatch ? S : window.ISLE_SIM;
const st = K.createMatch(3, { mode: "duel1", dmap: "square" }), w = st.world, dm = K.duelMapOf(st), IT = ["saltstack", "jars", "cart"], its = w.town.it.filter(o => IT.includes(o.k)), kinds = {};
for (const o of its) kinds[o.k] = (kinds[o.k] || 0) + 1;
let alone = 0, bad = 0, out = 0;
for (const o of its) if (!its.some(q => q.k === o.k && Math.abs(q.x + o.x) < 1e-6 && Math.abs(q.z + 30 + o.z) < 1e-6)) alone++;
const near = w.colliders.filter(c => its.some(o => Math.hypot(c.x - o.x, c.z - o.z) < 1.6 && c.sh));
const D = (c, x, z) => { const dx = x - c.x, dz = z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos; return Math.hypot(Math.max(0, Math.abs(lx) - c.hw), Math.max(0, Math.abs(lz) - c.hd)); };
for (const c of near) for (const p of [...dm.way, ...dm.sp1.flat(), ...dm.sp2.flat()]) if (D(c, p[0], p[1]) < 1.0) bad++;
for (const c of near) for (const q of c.sh) if (q.y1 > c.y1 + 0.1) out++;
const big = K.createMatch(3, { map: "town" }).world.town.it.filter(o => IT.includes(o.k)).length;
console.log(JSON.stringify({ kinds, n: near.length, alone, bad, out, big }));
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


WAY_TEST_JS = SIM_TEST_JS.split("function playBots")[0] + r"""
// 12/25 봇이 길 모서리에 서지 않고 여러 길로 다니는지 · 못 본 상대의 자리를 모르는지
const lane = (map, z) => map === "bath" ? (z < -11.8 ? 0 : z < 9.5 ? 1 : 2) : (z < -4.3 ? 0 : z <= 4.3 ? 1 : 2);
const out = { ways: {}, blind: [] };
for (const map of ["roof", "bath"]) {
  let idle = 0, hunt = 0; const cross = [0, 0, 0];
  // 12/27 총 무게(느린 총을 든 봇)가 생긴 뒤 목욕탕 먼 쪽 길로 넘어가는 몫이 17% → 10%로 줄었고(20판 평균. 길은 여전히 고르게 뽑지만 싸움 소리를 먼저 듣고 그쪽으로 감),
  //   판마다 0~27번으로 들쭉날쭉해 8판으로는 값이 흔들림 → 목욕탕은 16판을 봄
  const G = map === "bath" ? 16 : 8;
  for (let g = 0; g < G; g++) {
    const st = S.createMatch(g * 7919 + 5, { mode: "duel2", dmap: map }), p = st.fighters[0]; p.ai = S._newAI(S.rng(g + 9)); p.isBot = true;
    let H = st.fighters.map(() => []), X = H.map(() => null), lr = 0, n = 0;
    while (!st.over && n < 60 * 500) {
      S.step(st, 1 / 60); n++; st.events.length = 0; const d = st.duel;
      if (d.round !== lr) { lr = d.round; H = st.fighters.map(() => []); X = st.fighters.map(f => f.x); }
      if (d.stage !== "fight") continue;
      st.fighters.forEach((f, i) => {
        if (!f.alive) return;
        if (X[i] != null && X[i] * f.x < 0 && d.rt < 25) cross[lane(map, f.z)]++; X[i] = f.x;
        if (n % 12) return; const h = H[i]; h.push([f.x, f.z]); if (h.length > 10) h.shift();
        if (f.ai.state === "fight" || h.length < 10) return; hunt++;
        if (h.every(q => Math.hypot(q[0] - f.x, q[1] - f.z) < 0.6)) idle++;
      });
    }
  }
  const sum = cross[0] + cross[1] + cross[2];
  out.ways[map] = { idle: idle / hunt, share: cross.map(c => c / sum), hunt };
}
// 사람(0번)이 상자 뒤 다른 자리에 가만히 있을 때: 봇이 고르는 곳이 같아야 함(진짜 자리를 쓰면 달라짐)
for (const map of ["roof", "bath", "square"]) for (let g = 0; g < 6; g++) {
  const pick = off => { const st = S.createMatch(40 + g, { mode: "duel1", dmap: map }), p = st.fighters[0], b = st.fighters[1], L = [];
    while (st.duel.stage !== "fight") S.step(st, 1 / 60);
    const z0 = p.z;   // 보거나 듣기 전까지만 비교
    for (let i = 0; i < 600 && !b.ai.lastSeen && !b.ai.heard; i++) { p.z = z0 + off; p.vx = p.vz = 0; S.step(st, 1 / 60); L.push(b.ai.duelPt ? b.ai.duelPt.map(v => +v.toFixed(2)).join() : ""); }
    return L; };
  const a = pick(-4), c = pick(5), n = Math.min(a.length, c.length) - 1;
  if (n > 120) out.blind.push(a.slice(0, n).join("|") === c.slice(0, n).join("|") && a[n - 1].length > 0);
}
console.log(JSON.stringify(out));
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

    def test_starts_do_not_see_each_other(self):
        # 12/24 BK '시작과 동시에 저격이 조준하고 있다가': 세 맵·1대1·2대2 모두 시작 자리끼리, 3m 걸어 나간 자리에서도 안 보임
        r = subprocess.run(
            ["node", "-e", LOS_TEST_JS, str(DUEL_DIR / "island-sim.js")],
            capture_output=True, text=True, check=True,
        )
        rows = json.loads(r.stdout)
        self.assertEqual(len(rows), 6)
        for m in rows:
            self.assertEqual((m["start"], m["step3"], m["bad"]), (0, 0, 0), m)

    def test_bots_keep_moving_and_use_every_way(self):
        # 12/25: 옥상 옛 계단실 모서리·목욕탕 사우나 구석에서 서던 것(2초 제자리 1.3~1.9%), 거의 가운데 길로만 다니던 것(목욕탕 79%)
        r = subprocess.run(
            ["node", "-e", WAY_TEST_JS, str(DUEL_DIR / "island-sim.js")],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(r.stdout)
        for k, w in out["ways"].items():
            self.assertGreater(w["hunt"], 1000, k)
            self.assertLess(w["idle"], 0.008, k)
            self.assertGreater(min(w["share"]), 0.05, (k, w["share"]))   # 12/27: 0.08 → 0.05(총 무게 뒤 목욕탕 20판 평균 10% · 54% · 35%). 한 길에 몰리는지는 아래 0.72 가 봄
            self.assertLess(max(w["share"]), 0.72, (k, w["share"]))
        self.assertGreaterEqual(len(out["blind"]), 6)
        self.assertTrue(all(out["blind"]), out["blind"])   # 못 본 상대의 진짜 자리를 쓰지 않음

    def test_roof_cover_is_symmetric_and_paths_open(self):
        # 12/25 옥상 가운데 살림(쉼터·태양광·책걸상·환기 상자): 양쪽 엄폐가 같고 봇 거점을 막지 않음
        r = subprocess.run(
            ["node", "-e", ROOF_TEST_JS, str(DUEL_DIR / "island-sim.js")],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(r.stdout)
        self.assertEqual((out["alone"], out["bad"], out["out"]), (0, 0, 0), out)
        for k in ("garden", "gardenbox", "solar", "deskpile", "ventbox"):
            self.assertEqual(out["kinds"].get(k), 2, k)

    def test_market_day_goods_are_symmetric_and_only_in_duel(self):
        # 12/25 느티나무 마당 장날 물건: 마당 가운데를 점으로 마주 봄, 길점·시작 자리를 안 막음, 큰 판 소금장터는 그대로
        r = subprocess.run(
            ["node", "-e", MARKET_TEST_JS, str(DUEL_DIR / "island-sim.js")],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(r.stdout)
        self.assertEqual((out["alone"], out["bad"], out["out"], out["big"]), (0, 0, 0, 0), out)
        self.assertEqual(out["kinds"], {"saltstack": 2, "jars": 2, "cart": 2})
        self.assertEqual(out["n"], 8)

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

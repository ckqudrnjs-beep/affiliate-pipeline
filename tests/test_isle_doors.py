"""에잇섬: 집 나무 문을 밀고 여닫고 총·수류탄으로 부순다(12/27 BK '맵에서 문이 있으면 열거나 총으로 부술 수 있나?').

모든 문은 걸어서·뛰어서 지나갈 수 있어야 하고(끼이면 안 됨), 닫힌 문은 봇의 눈을 가리고,
총알은 약해지며 뚫고, 어느 총이든 몇 발이면 부서지고, 새 라운드에는 다시 닫혀 있어야 한다.
"""
import json
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"

JS = r"""
global.window = global; require(process.argv[1] + "/island-sim.js"); const S = global.ISLE_SIM, out = {};
const mk = o => { const st = S.createMatch(5, Object.assign({ noDrop: true }, o)); st.fighters.forEach((f, i) => { if (i) f.alive = false; }); if (st.duel) st.duel.stage = "fight"; if (st.world.tide) S.setSea(st.world, -9); return st; };
const put = (st, D, side, d) => { const f = st.fighters[0]; f.x = D.cx + D.nx * side * d; f.z = D.cz + D.nz * side * d; f.y = S.groundAt(st.world, f.x, f.z, D.y0 + 0.4); f.vx = f.vy = f.vz = 0; f.onGround = true; f.alive = true; f.hp = 100; f.fallT = 0; f.pitch = 0; f.yaw = Math.atan2(D.nx * side, D.nz * side); return f; };
const walk = (st, D, side, inp, n = 240) => { const f = put(st, D, side, 2.2); let k = 0; for (; k < n; k++) { Object.assign(f.input, S.blankInput(), { mz: -1, yaw: f.yaw }, inp); S.moveFighter(st, f, 1 / 60); S.stepDoors(st, 1 / 60); if (((f.x - D.cx) * D.nx + (f.z - D.cz) * D.nz) * side < -0.9) break; } return k; };
for (const [name, o] of [["isle", {}], ["town", { map: "town" }], ["dune", { mode: "tide4", dmap: "dune" }], ["cliff", { mode: "tide4", dmap: "cliff" }]]) {
  const st = mk(o), L = st.world.doors, r = out[name] = { n: L.length, off: L.filter(D => D.off).length, slow: 0, late: 0, shut0: L.every(D => D.a === 0 && !D.br) };
  for (const D of L) for (const side of [1, -1]) for (const inp of [{}, { sprint: true }]) { S.resetDoors(st.world); const k = walk(st, D, side, inp); if (k >= 240) r.slow++; else if (k > 70) r.late++; }
}
{ // 여닫기, 시야, 발수, 라운드 되돌리기
  const st = mk({ map: "town" }), D = st.world.doors[3], f = put(st, D, 1, 1.4), use = () => S.doorFirst(st, f) && S.doorUse(st, f), run = n => { for (let i = 0; i < n; i++) S.stepDoors(st, 1 / 60); };
  const see = () => { const r = S.castRay(st, D.cx + D.nx * 2, D.y0 + 1.3, D.cz + D.nz * 2, -D.nx, 0, -D.nz, 3, -1, false); return !(r.hit && r.hit.c && r.hit.c.dr === D.i); };
  S.resetDoors(st.world); st.events.length = 0; const a = { aim: !!S.doorAim(st, f), see0: see() };
  f.alive = false; a.deadOff = !S.doorAim(st, f); f.alive = true; st.duel = { stage: "prep" }; a.prepOff = !S.doorAim(st, f); st.duel = null;
  a.use1 = use(); run(60); a.open = Math.abs(D.a) > 1.2; a.away = Math.sign(D.a) === Math.sign(D.aMin); a.see1 = see();
  // 열린 문짝을 보고 다시 닫기
  f.yaw = Math.atan2(-(D.c.x - f.x), -(D.c.z - f.z)); a.use2 = use(); run(150); a.shut = D.a === 0; a.ev = st.events.filter(e => /^door/.test(e.type)).map(e => e.type + (e.h || "")).join();
  a.hits = {}; for (const w of ["pistol", "smg", "rifle", "shotgun", "sniper", "lmg"]) {   // 진짜 판 계산으로 쏴서 몇 발(방아쇠)에 부서지나
    const s2 = S.createMatch(5, { noDrop: true, map: "town" }), d2 = s2.world.doors[3]; s2.fighters.forEach((o, i) => { if (i) { o.isBot = false; o.ai = null; o.x = o.z = 300; } });
    const g = put(s2, d2, 1, 1.6); g.slots[0] = { w, mag: 60, tier: 0 }; g.cur = 0; let n = 0;
    for (let k = 0; k < 900 && !d2.br; k++) { Object.assign(g.input, S.blankInput(), { yaw: g.yaw, pitch: 0, fire: k % 4 < 2 }); S.step(s2, 1 / 60); n += s2.events.filter(e => e.type === "shot" && e.f === 0).length; s2.events.length = 0; }
    a.hits[w] = d2.br ? n : 99; }
  S.resetDoors(st.world); a.reset = !D.br && D.a === 0 && D.c.y1 > D.c.y0 && D.c.y0 > -50;
  S.doorBreak(st, D, f, 1, 0); a.gone = see() && D.c.y1 < -50;
  // 닫히는 길에 사람이 서 있으면 끼이지 않고 다시 열림
  S.resetDoors(st.world); D.a = D.t = D.aMax; S.doorPose(D); f.x = D.cx; f.z = D.cz; f.y = D.y0; S.doorSet(st, D, 0, 7, f, "n"); run(120); a.held = Math.abs(D.a) > 1; out.use = a;
}
{ // E 를 계속 누르고 있어도 문은 한 번만 움직이고, 누른 채로 옆의 총을 줍지도 않음. 뗐다 누르면 그때 주움
  const st = S.createMatch(5, { noDrop: true, map: "town" }), D = st.world.doors[3]; st.fighters.forEach((o, i) => { if (i) { o.isBot = false; o.ai = null; o.x = o.z = 300; } });
  const f = put(st, D, 1, 1.4), ev = []; f.slots[0] = { w: "rifle", mag: 9, tier: 0 }; f.slots[1] = { w: "pistol", mag: 9, tier: 0 }; f.cur = 0; st.pickups.push({ id: 9999, kind: "weapon", w: "smg", tier: 0, x: f.x, y: f.y, z: f.z });
  const go = (n, use) => { for (let k = 0; k < n; k++) { Object.assign(f.input, S.blankInput(), { yaw: f.yaw, use, enter: use }); S.step(st, 1 / 60); for (const e of st.events) if (/^door/.test(e.type)) ev.push(e.type); st.events.length = 0; } return ev.length; };
  out.hold = { one: go(90, true), gun: f.slots[0].w, same: go(10, false), press: go(1, true) && f.slots[0].w };
}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 필요")
class Doors(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        p = subprocess.run(["node", "-e", JS, str(APP)], capture_output=True, text=True, timeout=120)
        if p.returncode:
            raise AssertionError(p.stderr[-1500:])
        cls.d = json.loads(p.stdout.strip().splitlines()[-1])

    def test_every_door_starts_shut_and_lets_people_through(self):
        for m, n in (("isle", 10), ("town", 50), ("dune", 10), ("cliff", 20)):
            r = self.d[m]
            self.assertGreaterEqual(r["n"], n, m)
            self.assertEqual((r["off"], r["slow"], r["late"], r["shut0"]), (0, 0, 0, True), f"{m}: {r}")

    def test_use_opens_away_and_closes(self):
        a = self.d["use"]
        for k in ("aim", "use1", "open", "away", "see1", "use2", "shut", "reset", "gone", "held", "deadOff", "prepOff"):
            self.assertTrue(a[k], f"{k}: {a}")
        self.assertFalse(a["see0"], "닫힌 문은 시야를 가려야 함")

    def test_holding_the_key_moves_it_once(self):
        self.assertEqual(self.d["hold"], {"one": 1, "gun": "rifle", "same": 1, "press": "smg"})

    def test_a_few_shots_break_it(self):
        for w, n in self.d["use"]["hits"].items():
            self.assertTrue(1 <= n <= 12, f"{w}: {n}발")


class Drawn(unittest.TestCase):
    def test_moving_leaf_is_the_only_leaf(self):
        town = (APP / "island-town.js").read_text(encoding="utf-8")
        self.assertNotIn("바깥으로 150° 열려", town)
        self.assertIn("if (it.dr != null) return;", (APP / "island-tide2.js").read_text(encoding="utf-8"))
        isl = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn("ISLE_DOOR.build(st.world", isl)
        self.assertLess(isl.index("(door = S.doorAim(st, f))"), isl.index("else if (inV || (vNear"), "문을 보고 있으면 안내도 문이 먼저(E 와 같은 차례)")
        self.assertIn('case "door": case "doorShut": case "doorBrk"', isl)
        self.assertIn("c.dr == null", (APP / "island-tide.js").read_text(encoding="utf-8"), "창 덧문은 문짝을 벽으로 세지 않음(열린 문과 겹침)")

    def test_low_ground_does_not_rise_into_rooms(self):
        w = (APP / "island-world.js").read_text(encoding="utf-8")
        self.assertIn("if (s > 1) hotQuads(xs, zs, hot);", w, "성긴 땅이 집 바닥 위로 솟는 네모는 촘촘히 그려야 함")
        self.assertIn("if (hot.has(b * nx + a)) continue;", w)
        self.assertIn("if (QL0) for (let b = 0; b < zs.length - 1; b++)", w, "가장 약한 화질: 성긴 면이 눈높이 위로 올라가는 비탈도 촘촘히")


if __name__ == "__main__":
    unittest.main()

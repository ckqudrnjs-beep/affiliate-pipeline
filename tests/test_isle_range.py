"""에잇섬 사격장(12/26 BK): 과녁·45초 도전 규칙, 다치지 않음, 실제 총 피해와 같은 '몇 발' 표, 다른 방식에 영향 없음."""
import json
import pathlib
import shutil
import subprocess
import unittest

APP = pathlib.Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
JS = (APP / "island.js").read_text(encoding="utf-8")
AUDIO = (APP / "audio.js").read_text(encoding="utf-8")

RUN = r"""
global.window = global; require(process.argv[1]); const S = global.ISLE_SIM, o = {};
const st = S.createMatch(5, { mode: "range", human: true }), me = st.fighters[0], T = st.world.range;
const run = (n, f) => { for (let i = 0; i < n * 30; i++) { f && f(i); S.step(st, 1 / 30, { 0: { mx: 0, mz: 0, yaw: me.yaw || 0, pitch: 0 } }); } };
run(1); o.mode = st.mode; o.dum = st.fighters.filter(f => f.dummy).length; o.guns = new Set(st.pickups.filter(p => p.bench).map(p => p.w)).size; o.all = Object.keys(S.WEAPONS).filter(w => S.WEAPONS[w].mag > 0).length;
S.applyDamage(st, null, me, 60, { w: "rifle" }); o.hp = me.hp;
const q = st.fighters[1], h0 = q.hp; S.applyDamage(st, me, q, 40, { w: "rifle", x: q.x, y: q.y + 1, z: q.z }); o.hurt = h0 - q.hp;
S.applyDamage(st, me, q, 200, { w: "rifle", x: q.x, y: q.y + 1, z: q.z }); o.down = !q.alive; run(6); o.up = q.alive; o.over = !!st.over;
S.rangeRun(st); o.ready = st.range.run.stage; run(3.3); o.go = st.range.run.stage; run(60); o.last = st.range.lastRun && st.range.lastRun.score; o.end = !st.range.run;
o.drop = ["pistol", "rifle", "sniper"].map(w => [S.shotsToDrop(w, 20, "head"), S.shotsToDrop(w, 20, "body"), S.shotsToDrop(w, 20, "leg")]);
o.shot = [13, 20, 45].map(d => S.shotsToDrop("shotgun", d, "body"));
o.calc = ["pistol", "rifle", "sniper"].map(w => Math.ceil(100 / S.WEAPONS[w].dmg - 1e-6));
const a = S.createMatch(5, { mode: "ffa", human: true }); o.ffa = !a.range && !a.world.range && a.fighters.every(f => !f.dummy);
console.log(JSON.stringify(o));
"""


class Range(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_rules(self):
        r = subprocess.run(["node", "-e", RUN, str(APP / "island-sim.js")], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr[-600:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual((o["mode"], o["dum"], o["hp"], o["over"]), ("range", 7, 100, False))
        self.assertEqual(o["guns"], o["all"])            # 탁자에 총 전부
        self.assertEqual(o["hurt"], 40)
        self.assertTrue(o["down"] and o["up"])          # 쓰러졌다 다시 일어섬
        self.assertEqual((o["ready"], o["go"], o["end"], o["last"]), ("ready", "go", True, 0))
        for d, b in zip(o["drop"], o["calc"]):
            self.assertLessEqual(d[0], d[1])
            self.assertLessEqual(d[1], d[2])
            self.assertGreaterEqual(d[1], b)
        self.assertTrue(3 <= o["shot"][0] <= 4 and 7 <= o["shot"][1] <= 9 and o["shot"][2] > 12, o["shot"])   # 산탄은 퍼져서 빗나가는 알까지 셈(실제로 쏴 잰 값 3·8·안 쓰러짐)
        self.assertTrue(o["ffa"])

    def test_wiring(self):
        for k in ("jar", "plate", "gong", "thud", "flop", "buoy"):
            self.assertRegex(AUDIO, rf"RG_SND = \{{[^}}]*{k}:")
        self.assertIn("function rangeEvent(e, A) {\n", JS)
        self.assertIn("(st && st.range)) return;\n    const c = coachLoad(); c.n++;", JS)   # 연습장은 첫 판 도우미 횟수를 안 씀


if __name__ == "__main__":
    unittest.main()

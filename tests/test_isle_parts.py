"""에잇섬 세 부위 데미지(12/26 BK): 머리 = 총마다, 몸통 = 그대로, 다리 = 0.8배. 쓰러진 사람·탈것에 탄 사람은 다리를 따로 안 봄."""
import json
import pathlib
import shutil
import subprocess
import unittest

APP = pathlib.Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
SIM = (APP / "island-sim.js").read_text(encoding="utf-8")
JS = (APP / "island.js").read_text(encoding="utf-8")

RUN = r"""
global.window = global; require(process.argv[1]); const S = global.ISLE_SIM;
const st = S.createMatch(7, { mode: "duel1", dmap: "square" }), a = st.fighters[0], b = st.fighters[1], out = {};
b.x = 0; b.z = 0; b.y = 50; b.yaw = 0; b.lean = 0;
const at = y => { const h = S.castRay(st, 0, 50 + y, 6, 0, 0, -1, 20, a.id, true).hit; return !h || h.kind !== "fighter" ? "-" : h.head ? "머리" : h.leg ? "다리" : "몸통"; };
b.crouch = false; out.stand = [0.1, 0.6, 1.0, 1.3, 1.62].map(at);
b.crouch = true; out.crouch = [0.1, 0.4, 0.7, 1.02].map(at); b.crouch = false;
b.downed = true; out.down = [0.1, 0.3].map(at); b.downed = false;
b.veh = 0; out.veh = [0.1, 0.6, 1.0].map(at); b.veh = -1;
out.leg = S.LEG_MUL; console.log(JSON.stringify(out));
"""


class Parts(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_zones(self):
        o = json.loads(subprocess.run(["node", "-e", RUN, str(APP / "island-sim.js")], capture_output=True, text=True, check=True).stdout)
        self.assertEqual(o["stand"], ["다리", "다리", "몸통", "몸통", "머리"])
        self.assertEqual(o["crouch"], ["다리", "다리", "몸통", "머리"])
        self.assertNotIn("다리", o["down"] + o["veh"])
        self.assertEqual(o["leg"], 0.8)

    def test_told_to_player(self):
        self.assertIn("(머리 ${heads} · 다리 ${legs})", JS)
        self.assertIn('e.leg ? " leg"', JS)
        en = (APP / "island-en.js").read_text(encoding="utf-8")
        self.assertIn("(머리 {n} · 다리 {n})", en)
        self.assertIn("{n}발 맞음 (다리 {n})", en)


if __name__ == "__main__":
    unittest.main()

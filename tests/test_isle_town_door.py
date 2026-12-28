"""에잇섬: 들어가는 집의 문 구멍은 비어 있어야 한다(12/28).

소금장터 집 54채에서 열린 문짝의 총알 상자가 그림과 반대쪽, 곧 문 앞 허공에 있었다.
문으로 쏜 총알이 35% 약해지고, 봇과 휴대폰 자동 사격은 문 너머를 못 봤다.
문짝은 그려진 자리에서만 막아야 한다. 12/28 여닫는 문이 생긴 뒤로는 문짝을 떼면 구멍이 비고, 닫으면 문짝이 막는다.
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
for (const map of ["town", "island"]) {
  const st = S.createMatch(5, { noDrop: true, map: map === "town" ? "town" : undefined }), w = st.world; for (const D of w.doors) S.doorBreak(st, D, null, 0, 0);   // 문짝을 뗀 구멍은 비어 있어야 함
  const none = { world: w, fighters: [], vehicles: [], smokes: [] };
  let blocked = 0, leaf = 0, doors = 0;
  for (const r of w.rooms) {
    const dx = r.out[0] - r.inn[0], dz = r.out[1] - r.inn[1], l = Math.hypot(dx, dz);
    if ([-0.45, -0.2, 0, 0.2, 0.45].some(u => S.castRay(none, r.inn[0] + r.cos * u, r.fy + 1.2, r.inn[1] - r.sin * u, dx / l, 0, dz / l, l, -1, false).hit)) blocked++;
  }
  S.resetDoors(w);
  for (const c of w.colliders) if (c.tag === "wooddoor") {   // 문짝 자리에 대고 쏘면 문짝이 맞음
    doors++; const nx = c.sin, nz = c.cos;
    for (const s of [1, -1]) { const q = S.castRay(none, c.x + nx * s * 0.3, (c.y0 + c.y1) / 2, c.z + nz * s * 0.3, -nx * s, 0, -nz * s, 0.5, -1, false); if (q.hit && q.hit.c === c) { leaf++; break; } }
  }
  out[map] = { rooms: w.rooms.length, blocked, doors, leaf };
}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 필요")
class TownDoor(unittest.TestCase):
    def test_doorways_are_open_and_the_leaf_is_solid(self):
        p = subprocess.run(["node", "-e", JS, str(APP)], capture_output=True, text=True, timeout=120)
        self.assertEqual(p.returncode, 0, p.stderr[-800:])
        d = json.loads(p.stdout.strip().splitlines()[-1])
        for m in ("town", "island"):
            self.assertGreater(d[m]["rooms"], 10, m)
            self.assertEqual(d[m]["blocked"], 0, f"{m}: 문 앞 허공이 막힌 집 {d[m]['blocked']}채")
            self.assertGreater(d[m]["doors"], 10, m)
            self.assertEqual(d[m]["leaf"], d[m]["doors"], m)


if __name__ == "__main__":
    unittest.main()

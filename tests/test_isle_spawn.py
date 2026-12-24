"""12/24 BK '일직선이 아닌 은폐된 곳에서 시작': 섬·소금장터 시작 자리가 서로 안 보이고 가림 옆인지."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

SIM = Path(__file__).resolve().parents[1] / "playground/static/duel-app/island-sim.js"
JS = r"""
global.window = {};
let S = require(process.argv[1]); if (!S || !S.createMatch) S = window.ISLE_SIM;
const out = [];
for (const map of ["", "town"]) for (const mode of ["ffa", "duo"]) {
  let near = 0, open = 0, blind = 0;
  for (let k = 1; k <= 6; k++) {
    const st = S.createMatch(k * 131, { mode, map, noDrop: true, noVehicles: true }), F = st.fighters;
    const sees = (a, b, y, h) => { const dx = b.x - a.x, dy = b.y + h - a.y - y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); return !S.castRay(st, a.x, a.y + y, a.z, dx / d, dy / d, dz / d, d - 0.4, -1, false).hit; };
    for (const a of F) {
      for (const b of F) if (a.team !== b.team && Math.hypot(a.x - b.x, a.z - b.z) < 90 && (sees(a, b, 1.62, 1.0) || sees(a, b, 1.62, 1.6))) near++;
      let c = 0;
      for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8; if (S.castRay(st, a.x, a.y + 1, a.z, Math.sin(t), 0, Math.cos(t), 6, -1, false).hit) c++; }
      if (c < 3) open++;
      if (!st.teamMode && !st.pickups.some(p => p.kind === "weapon" && Math.hypot(p.x - a.x, p.z - a.z) < 10)) blind++;
    }
  }
  out.push({ map: map || "island", mode, near, open, blind });
}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleSpawnTest(unittest.TestCase):
    def test_starts_hidden_and_covered(self):
        r = subprocess.run(["node", "-e", JS, str(SIM)], capture_output=True, text=True, check=True)
        for m in json.loads(r.stdout):
            self.assertLessEqual(m["near"], 2, m)   # 90m 안에서 서로 보이는 시작(48자리 중)
            self.assertLessEqual(m["open"], 2, m)   # 6m 안에 몸 가릴 것이 거의 없는 시작
            self.assertEqual(m["blind"], 0, m)      # 옆에 첫 무기


if __name__ == "__main__":
    unittest.main()

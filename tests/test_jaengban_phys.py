"""쟁반 드리프트 물리(playground/static/jaengban-app/phys.js, 2026-12-29):
첫 화면에서 곧바로 맵을 바꿔도 엔진 준비는 한 번만 하고, 엔진이 말썽을 부려도 판이 이어지는지 본다."""
import json
import pathlib
import shutil
import subprocess
import tempfile
import unittest

APP = pathlib.Path(__file__).resolve().parents[1] / "playground/static/jaengban-app"
FAKE = """
globalThis.inits = 0; globalThis.worlds = 0;
export async function init() { globalThis.inits++; await new Promise((r) => setTimeout(r, globalThis.inits === 1 ? 60 : 5)); }
export class World { constructor() { globalThis.worlds++; throw new Error("세계를 못 만듦"); } }
"""
RUN = """
import { makePhys } from "./phys.js";
const T = { L: 100, corners: [], isl: [], obs: [], ramp: [], patch: [], coin: [], mov: [], bumps: [], pt: () => ({ x: 0, y: 0, z: 0, h: 0 }), at: () => 0, gy: () => 0 };
const a = makePhys(T, []); const p = a.load(); a.free(); const b = makePhys(T, []); const q = b.load();
const r = await Promise.all([p, q]);
const R = { ev: [], deb: [], karts: null }; b.reset(R); b.step(R); b.step({ ev: [], deb: [], karts: [] });
console.log(JSON.stringify({ inits, worlds, r, on: b.on() }));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class JaengbanPhys(unittest.TestCase):
    def test_engine_once(self):
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            (d / "vendor").mkdir()
            (d / "package.json").write_text('{"type":"module"}')
            shutil.copy(APP / "phys.js", d / "phys.js")
            (d / "vendor/rapier.js").write_text(FAKE, encoding="utf-8")
            (d / "run.js").write_text(RUN, encoding="utf-8")
            r = subprocess.run(["node", "run.js"], cwd=d, capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-1500:])
        o = json.loads(r.stdout)
        self.assertEqual(o["inits"], 1)   # 두 번이면 뒤에 끝난 쪽이 쓰고 있던 세계를 깨뜨린다
        self.assertEqual(o["worlds"], 1)  # 그만 쓰는 맵은 세계를 만들지 않는다
        self.assertEqual(o["r"], [False, False])
        self.assertFalse(o["on"])


if __name__ == "__main__":
    unittest.main()

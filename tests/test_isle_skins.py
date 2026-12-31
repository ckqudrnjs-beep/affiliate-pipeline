"""에잇섬 꾸미기 새 무늬·헬멧 모양·투척물 칸(12/27 BK '이전 스킨 헬멧 등 과거 버전 스킨들도', '섬광 수류탄 연막에도 스킨을')."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"
API = ROOT / "playground" / "functions" / "api"

JS = r"""
const fs = require("fs"), D = process.argv[1] + "/"; global.window = global; global.addEventListener = () => {};
global.document = { readyState: "complete", getElementById: () => null }; const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem() {} };
for (const f of ["island-town.js", "island-arena.js", "island-sim.js", "island-prog.js", "island-helm.js"]) (0, eval)(fs.readFileSync(D + f, "utf8"));
const P = ISLE_PROG, H = ISLE_HELM, o = { slots: P.SLOTS.map(s => s[0]), items: P.ITEMS, helm: {} };
for (const id in H.SPEC) for (const lite of [false, true]) {
  const g = H.build(id, lite), n = g.pos.length / 3; let far = 0, inward = 0;
  for (let i = 0; i < n; i++) { const x = g.pos[i * 3] + 0.5, y = g.pos[i * 3 + 1] - 10.2, z = g.pos[i * 3 + 2] - 0.7; far = Math.max(far, Math.hypot(x, y, z)); }
  for (let t = 0; t < (lite ? 33 : 57) - 1; t++) { const [a, b, c] = g.idx.slice(t * 6 + 6 * ((lite ? 32 : 56) * 4), t * 6 + 6 * ((lite ? 32 : 56) * 4) + 3).map(i => g.pos.slice(i * 3, i * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (N[0] * (a[0] + 0.5) + N[1] * (a[1] - 10.2) + N[2] * (a[2] - 0.7) < 0) inward++; }
  o.helm[id + (lite ? ":lite" : "")] = { tri: g.idx.length / 3, bad: [g.pos, g.nor, g.uv, g.col, g.hm].some(a => a.some(v => !isFinite(v))), far, inward, tex: H.SPEC[id].tex || "" };
}
const longest = P.SLOTS.map(([s]) => P.ITEMS.filter(i => i.slot === s).map(i => i.id).sort((a, b) => b.length - a.length)[0]).join(".");
o.code = longest.length; o.back = Object.keys(P.parseCos(longest)); o.old = Object.keys(P.parseCos(longest.split(".").slice(0, 4).join(".")));
console.log(JSON.stringify(o));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Skins(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(APP)], capture_output=True, text=True, timeout=60)
        assert r.returncode == 0, r.stderr[-800:]
        cls.d = json.loads(r.stdout)

    def test_every_helmet_has_a_clean_shape(self):
        ids = [i["id"] for i in self.d["items"] if i["slot"] == "helmet"]
        self.assertEqual(sorted(ids), sorted(k for k in self.d["helm"] if ":" not in k))
        for k, h in self.d["helm"].items():
            self.assertFalse(h["bad"], k)
            self.assertEqual(h["inward"], 0, f"{k}: 겉면이 뒤집힘")   # 뒤집히면 헬멧이 까맣게 비어 보임
            self.assertLess(h["far"], 20.5, f"{k}: 맞는 자리보다 너무 커 보임")   # 머리 뼈 칸(약 1cm)
            self.assertLess(h["tri"], 2600 if ":lite" in k else 5600, k)
            if h["tex"]:
                self.assertTrue((APP / "tex" / "pat" / f"{h['tex']}_512.jpg").exists(), k)

    def test_new_slots_last_and_code_fits(self):
        self.assertEqual(self.d["slots"], ["suit", "helmet", "gun", "tag", "nade", "char"])   # 새 칸은 맨 뒤(옛 판의 코드와 순서가 같음)
        self.assertLessEqual(self.d["code"], 80)
        self.assertEqual(self.d["back"], ["suit", "helmet", "gun", "tag", "nade", "char"])
        self.assertEqual(self.d["old"], ["suit", "helmet", "gun", "tag"])
        for i in self.d["items"]:
            self.assertRegex(i["id"], r"^[a-z0-9]{1,12}$")

    def test_nade_skin_changes_only_the_shell(self):   # 공정: 무늬 값에 연기·섬광·피해가 끼어들지 않음
        for i in self.d["items"]:
            if i["slot"] == "nade":
                self.assertLessEqual(set(i), {"id", "slot", "lv", "coin", "name", "a", "b", "c", "col", "star", "tex", "fin"})
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        self.assertFalse("cosOf" in sim or "parseCos" in sim, "판 규칙은 겉모습을 모름")

    def test_owner_travels_and_servers_keep_the_slot(self):
        net = (APP / "island-net.js").read_text(encoding="utf-8")
        self.assertIn("g.kind === \"smoke\" ? 1 : 2, g.by]", net)
        self.assertIn("0, g.by]", net)
        self.assertEqual(len(re.findall(r"by: g\[5\]", net)), 2)
        for f in ("admin.js", "profile.js"):
            self.assertIn('["suit", "helmet", "gun", "tag", "nade", "char"]', (API / f).read_text(encoding="utf-8"), f)

    def test_long_guns_use_one_shape_everywhere(self):   # 12/27: 꾸미기·병사 손의 총에 탄창·조준경이 따로 떠 있던 것
        js = (APP / "island.js").read_text(encoding="utf-8")
        i = js.index("const SAME_GUN = {")
        body = js[i:js.index("\n  };", i)]
        for g in ("rifle", "carbine", "shotgun", "battle", "sniper"):
            self.assertIn(g + ": { e:", body)
        self.assertIn("!CODE_ONLY[wid] && !SAME_GUN[wid]", js)

    def test_enemy_names_hidden_while_watching_mates(self):
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn("!!spectate && !(st.teamMode && !st.over) && p.ok", js)

    def test_ground_items_sit_above_their_glow(self):   # 12/27: 얇은 총이 바닥 빛 판에 잠겨 토막 나 보이던 것
        js = (APP / "island.js").read_text(encoding="utf-8")
        world = (APP / "island-world.js").read_text(encoding="utf-8")
        lift = float(re.search(r"it\.position\.y = p\.bench \? 0 : ([\d.]+)", js).group(1))
        ring = float(re.search(r"ring\.position\.y = ([\d.]+); ring\.renderOrder = 1", world).group(1))
        self.assertGreaterEqual(lift, ring)


if __name__ == "__main__":
    unittest.main()

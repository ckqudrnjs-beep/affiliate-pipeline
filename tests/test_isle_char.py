"""에잇섬 캐릭터 어부·정비공(12/31 BK '캐릭터 2개를 추가'): 내려받는 크기, 맞는 자리 같음, 저장 칸, 정비공 여는 날."""
import json
import re
import shutil
import struct
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"
API = ROOT / "playground" / "functions" / "api"

JS = r"""
const fs = require("fs"), D = process.argv[1] + "/"; global.window = global; global.addEventListener = () => {}; global.location = { hostname: "localhost", search: "?now=" + process.argv[2] };
global.document = { readyState: "complete", getElementById: () => null }; const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem() {} };
for (const f of ["island-town.js", "island-arena.js", "island-sim.js", "island-prog.js"]) (0, eval)(fs.readFileSync(D + f, "utf8"));
const P = ISLE_PROG, g = id => P.ITEMS.find(i => i.id === id), o = {};
o.open = ["fisher", "mechanic"].map(i => P.isOpen(g(i), 0)); P.equip("char", "fisher"); o.eq1 = P.cosCode(); P.equip("char", "mechanic"); o.eq2 = P.cosCode();
o.back = Object.keys(P.parseCos(".....fisher")); o.mine = (P.parseCos(".....fisher").char || {}).id; o.junk = Object.keys(P.parseCos(".....tiger"));
console.log(JSON.stringify(o));
"""


def glb(name):
    b = (APP / "models" / "island" / name).read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n]), len(b)


@unittest.skipUnless(shutil.which("node"), "node 없음")
class CharRules(unittest.TestCase):
    def run_at(self, now):
        r = subprocess.run(["node", "-e", JS, str(APP), now], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        return json.loads(r.stdout)

    def test_both_open_right_away(self):
        d = self.run_at("2027-01-01T00:00:00Z")   # 1/1 BK '정비공도 올려' '바로'
        self.assertEqual(d["open"], [True, True])
        self.assertTrue(d["eq2"].endswith("mechanic"))

    def test_code_goes_to_other_players(self):
        d = self.run_at("2027-01-02T00:00:00Z")
        self.assertEqual((d["back"], d["mine"], d["junk"]), (["char"], "fisher", []))


class CharModels(unittest.TestCase):
    def test_small_enough_and_same_shader(self):
        soldier = (APP / "models" / "island" / "soldier-m.glb").stat().st_size
        for c in ("fisher", "mechanic"):
            j, size = glb(f"char-{c}.glb")
            self.assertLess(size, soldier * 0.75, c)
            self.assertLess((APP / "models" / "island" / f"char-{c}.glb.gz").stat().st_size, 260_000, c)
            self.assertFalse(j["materials"][0].get("extensions"), "덧붙은 재질이 있으면 셰이더를 새로 번역해 판 중에 멈칫함")
            p = j["meshes"][0]["primitives"][0]
            self.assertLessEqual(j["accessors"][p["indices"]]["count"] / 3, 8600, c)
            names = {n.get("name", "").replace("mixamorig:", "") for n in (j["nodes"][i] for i in j["skins"][0]["joints"])}
            self.assertEqual(len(names), 22)
            self.assertTrue({"Hips", "Spine2", "Head", "LeftHand", "RightHand", "LeftFoot", "RightFoot"} <= names)

    def test_rules_do_not_know_the_character(self):   # 맞는 자리·빠르기는 병사와 똑같음
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        for w in ("fisher", "mechanic", "charKey", "cosOf"):
            self.assertNotIn(w, sim)

    def test_only_needed_characters_are_downloaded(self):
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertRegex(js, r"const charWeak = \(\) => MOBILE && \(navigator\.deviceMemory \|\| 8\) <= 2 \|\| BOOT\.crashed")
        self.assertIn("(fv.visible && inFront(fv.f))) continue;", js)   # 눈앞에서 갑자기 바뀌지 않음
        self.assertEqual(len(re.findall(r"char-(?:fisher|mechanic)\.glb\?v=", js)), 2)   # 표에만 있고 미리 받는 목록에는 없음

    def test_patterns_follow_the_raincoat(self):   # 우비 옆구리에 소매 띠가 찍히던 것
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn("ch ? (ch.fx === 2 ? 2 : 1.25) : 1", js)
        self.assertIn("step(uSkMsk, 1.0);", js)   # 등에 뜨는 불꽃은 병사만(정비공 엉덩이에 네모난 불꽃이 찍히던 것)
        self.assertIn("if (uSkMsk > 1.5) {", js)

    def test_driver_holds_the_wheel_and_vest_fits(self):   # 어부 손이 지프 차체를 뚫던 것, 방탄복이 몸에서 뜨던 것
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn('if (mode === "drive" && wh) {', js)
        self.assertIn("sitBones(G, T, rig.sit, rig.char ? {", js)
        self.assertIn('-0.125, ch ? charKey(fCos) : "")', js)
        self.assertIn("if (ch && rig.vest) try { skinVest(", js)   # 뛸 때 가슴이 비틀리면 방탄복이 벌어지고 우비를 뚫던 것
        self.assertIn("if (ch) chestHold(H.one ? 0 : -0.3);", js)   # 총 들고 뛸 때 왼 윗팔이 우비 속으로 묻히던 것

    def test_tiles_are_shot_after_the_models_arrive(self):   # 꾸미기 칸의 어부·정비공이 병사로 찍히던 것
        t = (APP.parents[2] / "tools" / "isle_eq_thumbs.js").read_text(encoding="utf-8")
        self.assertLess(t.index("charWait("), t.index("__islePreview.open("))
        self.assertIn("if (miss.length) throw", t)

    def test_far_body_keeps_its_picture(self):   # 멀리서(약한 폰은 18m 부터) 옷 그림이 줄무늬로 깨지던 것
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn("if (g.userData.keepUV) {", js)
        self.assertIn("ref.geometry.userData.keepUV = 1;", js)

    def test_failed_download_is_told_and_retried(self):
        js, prog, en = ((APP / f).read_text(encoding="utf-8") for f in ("island.js", "island-prog.js", "island-en.js"))
        self.assertIn("if (mk && !charGot[mk]) loadChar(mk)", js)
        for t in ("이 기기에서는 가벼운 병사로 보여요", "못 받았어요 · 다음 판에 다시 받아요", "받는 중이에요"):
            self.assertIn(t, prog)
            self.assertIn(f'"{t}":', en)

    def test_servers_keep_the_slot(self):
        for f in ("admin.js", "profile.js"):
            self.assertIn('"nade", "char"]', (API / f).read_text(encoding="utf-8"), f)


if __name__ == "__main__":
    unittest.main()

"""에잇섬 겉모습 고침(2026-12-25)이 도로 풀리지 않는지: 폰 단추 자리, 대문 가로 화면, 병사 얼굴·완장·장비."""
import itertools
import json
import re
import subprocess
import unittest
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"
APP = PG / "static" / "duel-app"


class PhoneButtonTests(unittest.TestCase):
    def test_right_buttons_keep_apart_and_leave_the_gun_open(self):
        css = (APP / "island.css").read_text(encoding="utf-8")
        B = {}
        for k in ("fire", "ads", "jump", "swap", "reload", "crouch"):
            m = re.search(rf"^#tb-{k} \{{ right: (\d+)px; bottom: (\d+)px; width: (\d+)px;", css, re.M)
            self.assertTrue(m, k)
            r, b, w = map(int, m.groups())
            B[k] = (r + w / 2, b + w / 2, w / 2)
        for a, b in itertools.combinations(B, 2):
            (x1, y1, r1), (x2, y2, r2) = B[a], B[b]
            self.assertGreaterEqual(((x1 - x2) ** 2 + (y1 - y2) ** 2) ** 0.5, r1 + r2 + 1, f"{a}-{b} 단추가 겹침")
        # 총 몸통 자리: 화면 오른쪽 끝에서 180px 안쪽, 아래 110px 에는 단추가 없어야 함
        for k, (x, y, r) in B.items():
            self.assertFalse(x + r > 180 and y - r < 110, f"{k} 단추가 총 몸통을 가림")


class GateTests(unittest.TestCase):
    def test_landscape_phone_button_is_beside_the_picture(self):
        body = (PG / "games" / "eightsome" / "body.html").read_text(encoding="utf-8")
        m = re.search(r"@media \(max-height:480px\) and \(orientation:landscape\)\{(.*?)\}\}", body, re.S)
        self.assertTrue(m)
        q = m.group(1)
        img = float(re.search(r"\.es-cab img\{width:(\d+)%", q).group(1))
        right, width = re.search(r"\.es-go\{right:(\d+)%;.*?width:(\d+)%", q + "}").groups()
        self.assertLessEqual(img + float(right) + float(width), 100, "들어가기 단추가 병사 그림 위로 올라옴")


class SoldierLookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.js = (APP / "island.js").read_text(encoding="utf-8")

    def test_face_and_band_are_painted_in_the_body_material(self):
        js = self.js
        self.assertIn("vec3 sbFace(vec3 o, float al, float h)", js)
        self.assertIn("o = mix(o, sbFace(o, al, h), fr)", js)
        self.assertIn("diffuseColor.rgb = sbBand(", js)
        glsl = js[js.index("const SB_GLSL"):js.index("function soldierFormUni")]
        for a, b in re.findall(r"smoothstep\((-?\d+\.\d+), (-?\d+\.\d+),", glsl):
            self.assertLess(float(a), float(b), "smoothstep 은 앞 수가 작아야 함")

    def test_kit_shares_one_material(self):
        js = self.js
        self.assertEqual(js.count("return (_kitMat = new THREE.MeshStandardMaterial("), 1)
        for old in ("_vestMat", "_packMat", "_hipMat", "MESHY_BAND"):
            self.assertNotIn(old, js)

    def test_my_fallen_body_never_fills_the_death_view(self):
        """쓰러진 직후 사진기가 내 머리 속에서 제 몸을 내려다봐 옷·팔 안쪽이 화면을 덮던 것(2026-12-25)."""
        js = self.js
        a = js.index("  function updateCamera(dt, t) {")
        dead = js[a:js.index("} else if (f.alive && f.veh >= 0", a)]
        self.assertIn("selfRig.group.visible = selfClear(selfRig, camera.position)", dead)
        self.assertNotIn("camera.lookAt", dead)
        self.assertIn("fall: near ? DIE_FALL : 0", dead)
        # 가로로 든 폰: 탈락 안내 상자가 가운데의 몸을 가리지 않게 옆으로
        css = (APP / "island.css").read_text(encoding="utf-8")
        self.assertRegex(css, r"orientation: landscape\) \{ body\.mob #death-recap \{ left: auto; right:")
        # 몸 뼈 가운데 하나라도 가까우면 안 그림
        fn = js[js.index("  const DIE_FALL"):js.index("  function updateCamera(dt, t) {")]
        prog = """
class V { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  setFromMatrixPosition(m){return this.set(m.x,m.y,m.z);} add(o){this.x+=o.x;this.y+=o.y;this.z+=o.z;return this;}
  multiplyScalar(k){this.x*=k;this.y*=k;this.z*=k;return this;} distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z);} }
const THREE = { Vector3: V };
""" + fn + """
const bones = [["mixamorigHead",0,0.2,1.7],["mixamorigHips",0,0.2,0.8],["mixamorigLeftHand",0.9,0.1,1.2],["mixamorigLeftFoot",0.2,0.1,0]].map(b => ({ isBone: true, name: b[0], matrixWorld: { x: b[1], y: b[2], z: b[3] } }));
const rig = { group: { position: new V(0,0,0), traverse(f) { bones.forEach(f); }, updateMatrixWorld() {} } };
const at = (x,y,z) => selfClear(rig, new V(x,y,z));
console.log(JSON.stringify([at(0,1.62,0), at(0,0.45,0), at(0,1,2.6), at(1.8,0.8,1.6), at(0,4,-6), at(3,2.5,1), +selfMid(rig).z.toFixed(3)]));
"""
        out = subprocess.run(["node", "-e", prog], capture_output=True, text=True, timeout=30)
        self.assertEqual(out.returncode, 0, out.stderr[-400:])
        self.assertEqual(json.loads(out.stdout), [False, False, False, False, True, True, 0.925])


if __name__ == "__main__":
    unittest.main()

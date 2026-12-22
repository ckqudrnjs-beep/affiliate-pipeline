"""에잇섬 병사 다시 칠하기 도구(tools/isle_soldier_bake.js, 2026-12-22)의 GLB 다시 쓰기.

색 그림만 바꾸고 메시·뼈·양자화 바이트는 그대로인지 node 로 확인한다(브라우저·GPU 안 씀, 1초 안팎).
굽기 자체(Playwright + WebGL)는 여기서 돌리지 않는다. 결과 숫자는 tools/isle_soldier_bake.md."""
import json
import shutil
import struct
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GLB = ROOT / "playground" / "static" / "duel-app" / "models" / "island" / "soldier-m.glb"
JS = r"""
const { rewriteGlb } = require(process.argv[1]);
const img = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(1001, 7), Buffer.from([0xff, 0xd9])]);   // 길이가 4의 배수가 아닌 가짜 JPEG
console.log(JSON.stringify(rewriteGlb(process.argv[2], process.argv[3], img, "image/jpeg")));
"""


def chunks(path):
    b = Path(path).read_bytes()
    magic, ver, total = struct.unpack("<III", b[:12])
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bl = struct.unpack("<I", b[20 + jl:24 + jl])[0]
    return magic, ver, total, len(b), j, b[28 + jl:28 + jl + bl]


@unittest.skipUnless(shutil.which("node") and GLB.exists(), "node 또는 병사 모델 없음")
class RewriteGlb(unittest.TestCase):
    def test_only_image_changes(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "out.glb"
            r = subprocess.run(["node", "-e", JS, str(ROOT / "tools" / "isle_soldier_bake.js"), str(GLB), str(out)],
                               capture_output=True, text=True, timeout=50)
            self.assertEqual(r.returncode, 0, r.stderr)
            info = json.loads(r.stdout)
            m0, v0, t0, n0, j0, b0 = chunks(GLB)
            m1, v1, t1, n1, j1, b1 = chunks(out)
            self.assertEqual((m1, v1), (0x46546C67, 2))
            self.assertEqual(t1, n1)                      # 머리말의 전체 길이 = 실제 파일 길이
            self.assertEqual(n1 % 4, 0)
            self.assertEqual(j1["buffers"][0]["byteLength"], len(b1))
            iv = j0["images"][0]["bufferView"]
            self.assertEqual(info["sameViews"], len(j0["bufferViews"]) - 1)
            for i, (a, c) in enumerate(zip(j0["bufferViews"], j1["bufferViews"])):
                if i == iv:
                    self.assertEqual(c["byteLength"], 1007)
                    self.assertEqual(c["byteOffset"] % 4, 0)
                    continue
                sa = b0[a.get("byteOffset", 0):a.get("byteOffset", 0) + a["byteLength"]]
                sc = b1[c.get("byteOffset", 0):c.get("byteOffset", 0) + c["byteLength"]]
                self.assertEqual(sa, sc, f"bufferView {i}")
            # 그림 bufferView 와 buffer 길이 말고 JSON 은 그대로
            for j in (j0, j1):
                j["bufferViews"][iv] = None
                j["buffers"][0]["byteLength"] = 0
            self.assertEqual((j0["images"][0].pop("mimeType"), j1["images"][0].pop("mimeType")), ("image/webp", "image/jpeg"))   # 지금 모델은 무늬 자리표를 넣은 WebP
            self.assertEqual(j0, j1)


if __name__ == "__main__":
    unittest.main()

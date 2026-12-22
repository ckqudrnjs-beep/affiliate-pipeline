"""에잇섬 꾸미기 보관함(2026-12-17 BK '꾸미기 스킨 … 캐릭터 모양으로 예쁘게'): 처음 열 때도 3D 카드 그림이 나오는지.

정적 검사(언제나): openEquip 이 3D 준비(try3d)를 칸 그리기(paintEquip)보다 먼저 하는지, 군복마다 무늬(pat)가 셰이더 표에 있는지.
브라우저 검사(playwright 가 있을 때만): 새 페이지에서 한 번 열고 canvas.th.ok 카드를 셈(tools/isle_locker_check.js)."""
import functools
import http.server
import os
import re
import shutil
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground" / "static" / "duel-app"
PW = os.environ.get("PW", "/opt/node-tools/node_modules/playwright")


class LockerStatic(unittest.TestCase):
    def test_3d_decided_before_first_paint(self):
        js = (APP / "island-prog.js").read_text(encoding="utf-8")
        body = js[js.index("function openEquip()"):js.index("function try3d()")]
        self.assertIn("try3d()", body)
        self.assertLess(body.index("try3d()"), body.rindex("paintEquip()"), "3D 를 정한 뒤 칸을 그려야 처음부터 실제 그림 카드")

    def test_every_suit_pattern_known(self):
        prog = (APP / "island-prog.js").read_text(encoding="utf-8")
        isle = (APP / "island.js").read_text(encoding="utf-8")
        pats = set(re.findall(r'(\w+): \d', re.search(r"const SKIN_PAT = \{([^}]*)\}", isle).group(1)))
        suits = re.findall(r'slot: "suit".*?pat: "(\w+)"', prog)
        self.assertEqual(len(suits), 13)   # 12/22 갈대밭·갯바위·귤밭 추가
        for p in suits:
            self.assertIn(p, pats)
        self.assertIn("window.__islePreview", isle)
        # 사진 무늬 군복(pat photo)은 그림 파일이 실제로 있어야 함
        tex = re.findall(r'pat: "photo", tex: "(\w+)"', prog)
        self.assertEqual(len(tex), 5)
        for n in tex:
            self.assertTrue((APP / "tex" / "pat" / f"{n}_512.jpg").exists(), n)

    def test_rank_marks(self):
        prog = (APP / "island-prog.js").read_text(encoding="utf-8")
        lv = [int(v) for v in re.findall(r'\[(\d+), "', re.search(r"RANKS = (\[\[.*?\]\])", prog).group(1))]
        self.assertEqual(lv, [1, 5, 12, 20, 30])   # BK 12/22 레벨 표시로 먼저 쓰기
        for i in range(1, 6):
            self.assertTrue((APP / "tex" / "ui" / f"rank{i}.webp").exists())

    def test_lean_reflection_stub(self):   # 12/23: 빈 글로 바꾸면 PMREM 흐림 셰이더가 번역 실패
        isle = (APP / "island.js").read_text(encoding="utf-8")
        c = isle[isle.index("C.cube_uv_reflection_fragment = "):][:500]
        self.assertIn("bilinearCubeUV", c)
        self.assertIn("textureCubeUV", c)


@unittest.skipUnless(shutil.which("node") and Path(PW).exists(), "node+playwright 없음")
class LockerBrowser(unittest.TestCase):
    def test_first_open_shows_3d_cards(self):
        self._open("")

    def test_first_open_on_weak_device(self):   # 12/23: 약한 기기(lean)는 첫 화면 3D 가 없어 보관함이 비어 있던 것
        self._open("&lean=1")

    def _open(self, q):
        h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(APP))
        h.log_message = lambda *a, **k: None
        with socketserver.TCPServer(("127.0.0.1", 0), h) as srv:
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                r = subprocess.run(["node", str(ROOT / "tools" / "isle_locker_check.js")], env={**os.environ, "PORT": str(srv.server_address[1]), "Q": q},
                                   capture_output=True, text=True, timeout=600)
            finally:
                srv.shutdown()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()

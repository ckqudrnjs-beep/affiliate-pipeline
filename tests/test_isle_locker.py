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
        body = js[js.index("function openEquip(slot, w)"):js.index("function try3d()")]
        self.assertIn("try3d()", body)
        self.assertLess(body.index("try3d()"), body.rindex("paintEquip()"), "3D 를 정한 뒤 칸을 그려야 처음부터 실제 그림 카드")

    def test_stage_never_blank_while_preparing(self):   # 12/25 감독관 2차: 3D 를 준비하는 몇 초 동안 병사가 사라지던 것
        js = (APP / "island-prog.js").read_text(encoding="utf-8")
        body = js[js.index("function try3d()"):js.index("function sizePrev()")]
        self.assertLess(body.index("pr.then("), body.index("eqLive = true"), "3D 가 준비된 뒤에만 미리 찍은 그림을 치움")
        self.assertLess(body.index("eqLive = true"), body.index("sizePrev()"))
        self.assertIn("seq !== eqSeq", body)   # 준비 중 닫으면 다음에 처음부터
        self.assertIn("if (!eqLive) drawFlat();", js)

    def test_card_sheet_covers_every_item(self):   # 12/25 BK '꾸미기 칸이 한동안 안 뜬다': 미리 찍은 한 장에 모든 물건이 있어야 그 자리에서 안 그림
        js = (APP / "island-prog.js").read_text(encoding="utf-8")
        eqt = re.search(r'const EQT = \{ px: (\d+), cols: (\d+), src: "([^"?]+)\?v=[^"]+", keys: "([^"]+)"', js)
        keys = eqt.group(4).split(" ")
        items = re.findall(r'\{ id: "(\w+)", slot: "(suit|helmet|gun|nade|char)"', js)
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        L = {k: re.findall(r'"(\w+)"', re.search(k + r"_IDS = \[([^\]]*)\]", sim).group(1)) for k in ("PRIMARY", "SECONDARY")}
        want = [f"wpn:{w}" for w in L["PRIMARY"] + ["bow"] + L["SECONDARY"] + ["oar"]]
        want += [f"{s}:{i}" for s in ("suit", "helmet", "gun", "nade", "char") for i in [""] + [a for a, b in items if b == s]]
        self.assertEqual(keys, want, "물건이 바뀌면 tools/isle_eq_thumbs.js 로 그림을 다시 찍기")
        sheet = APP / eqt.group(3)
        self.assertTrue(sheet.exists())
        self.assertLess(sheet.stat().st_size, 300_000)   # 12/27 투척물 9칸 더함
        b = sheet.read_bytes()   # webp(VP8) 가로·세로
        i = b.index(b"\x9d\x01\x2a") + 3
        w, h = int.from_bytes(b[i:i + 2], "little") & 0x3FFF, int.from_bytes(b[i + 2:i + 4], "little") & 0x3FFF
        px, cols = int(eqt.group(1)), int(eqt.group(2))
        self.assertEqual((w, h), (px * cols, px * -(-len(keys) // cols)))

    def test_every_suit_pattern_known(self):
        prog = (APP / "island-prog.js").read_text(encoding="utf-8")
        isle = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn("window.__islePreview", isle)
        self.assertEqual(len(re.findall(r'slot: "suit"', prog)), 18)   # 12/27 한 벌 무늬 다섯(단청·도깨비불·홀로그램·자개·불씨 숯) 더함
        # 12/27: 군복은 모두 그림 무늬, 그림 파일과 '오기 전 평균 색'이 실제로 있어야 함
        avg = re.search(r"const PAT_AVG = \{([^}]*)\}", isle).group(1)
        for line in re.findall(r'\{ id: "\w+", slot: "(?:suit|nade)".*', prog):
            n = re.search(r'tex: "(\w+)"', line)
            if not n and re.search(r'fx: "(\w+)"', line):   # 도깨비불·홀로그램 군복은 그림 없이 셈으로만 그림
                continue
            self.assertTrue(n, line[:60])
            self.assertTrue((APP / "tex" / "pat" / f"{n.group(1)}_512.jpg").exists(), n.group(1))
            self.assertIn(n.group(1) + ":", avg)

    def test_five_sets_are_whole(self):   # 12/27 BK '헬멧, 군복을 단청, 도깨비불, 홀로그램, 자개, 불씨숯 세트를 만들어줘': 총 무늬마다 군복·헬멧이 짝으로 있고, 화면 셈과 설명이 다 있어야 함
        prog, isle, helm, en = ((APP / f).read_text(encoding="utf-8") for f in ("island-prog.js", "island.js", "island-helm.js", "island-en.js"))
        fxs = dict(re.findall(r"(\w+): (\d)", re.search(r"const SKFX = \{([^}]*)\}", isle).group(1)))
        sets = {"dan": ("dansuit", "danhelm", "dancheonggun", "단청"), "flame": ("flamesuit", "flamehelm", "flamegun", "도깨비불"), "holo": ("holosuit", "holohelm", "hologun", "홀로그램"),
                "jagae": ("jagaesuit", "jagaehelm", "jagaegun", "자개"), "ember": ("embersuit", "emberhelm", "embergun", "불씨 숯")}
        self.assertEqual(sorted(fxs), sorted(sets))
        names = re.search(r"const FX_NAME = \{([^}]*)\}", prog).group(1)
        for fx, (suit, hat, gun, ko) in sets.items():
            row = {i: re.search(r'\{ id: "' + i + r'", slot: "(\w+)", lv: (\d+),(?: coin: (\d+),)? name: "([^"]+)".*', prog) for i in (suit, hat, gun)}
            for i, slot in ((suit, "suit"), (hat, "helmet"), (gun, "gun")):
                self.assertTrue(row[i], i)
                self.assertEqual(row[i].group(1), slot)
                self.assertTrue(row[i].group(4).startswith(ko), row[i].group(4))
                self.assertIn(f'"{row[i].group(4)}": "', en)   # 영어 화면에도 이름이 있음
            self.assertIn(f'fx: "{fx}"', row[suit].group(0))
            self.assertRegex(helm, hat + r': \{[^}]*fx: "' + fx + '"')
            self.assertIn(fx + ': "', names)
            self.assertIn(hat + ': "', re.search(r"const HELM_NAME = \{([^}]*)\}", prog).group(1))
            self.assertEqual({bool(r.group(3)) for r in row.values()}, {fx in ("flame", "holo")}, "한 벌은 여는 길(코인/레벨)이 같아야 함")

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

    def test_weapon_window(self):   # 1/1 BK '보조무기 설정이 안되는것 같아'
        self._open("", "isle_weapon_check.js")

    def _open(self, q, tool="isle_locker_check.js"):
        h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(APP))
        h.log_message = lambda *a, **k: None
        with socketserver.TCPServer(("127.0.0.1", 0), h) as srv:
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                r = subprocess.run(["node", str(ROOT / "tools" / tool)], env={**os.environ, "PORT": str(srv.server_address[1]), "Q": q},
                                   capture_output=True, text=True, timeout=600)
            finally:
                srv.shutdown()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()

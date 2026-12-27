"""5락실 「얼음! 인형가게」(slug dollshop) 지킬 것 (2026-12-28).

- 본체 JS: 한 줄 문장 안의 `//` 주석이 뒤 코드를 삼키지 않는지(tools/dollshop/comment_trap.mjs 와 같은 검사), 저작권 머리말
- 판 자료: 40판, 장소 4곳, 문 여는 사탕 수가 놓인 사탕 수를 넘지 않음
- 사이트: 테스터 전용(meta.json "hidden")인 동안 전체 상점·공략에는 안 나오고, 게임 페이지 상점에만 차림이 그림으로 나옴
- 상점 그림: 기본 모습과 차림마다 webp 한 장, 4만 바이트 미만
"""
import importlib.util
import json
import pathlib
import re
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PG = ROOT / "playground"
APP = PG / "static" / "dollshop-app"
SHOP = PG / "static" / "img" / "shop"


def _build():
    spec = importlib.util.spec_from_file_location("pg_build_dollshop", PG / "build.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def comment_traps(text: str) -> list:
    """코드 뒤에 붙은 `//` 주석 안에 코드처럼 보이는 것이 있으면(문장이 주석에 먹힘) 줄 번호와 주석을 돌려준다."""
    out = []
    for n, ln in enumerate(text.split("\n"), 1):
        q, k, j = None, -1, 0
        while j < len(ln):
            c = ln[j]
            if q:
                if c == "\\":
                    j += 1
                elif c == q:
                    q = None
            elif c in "\"'`":
                q = c
            elif c == "/" and ln[j + 1:j + 2] == "/" and ln[j - 1:j] != ":":
                k = j
                break
            j += 1
        if k < 0 or not ln[:k].strip():
            continue
        cm = ln[k + 2:]
        if re.search(r"[;{}]|\)\s*\w+\s*[=(]|\bif \(|=>", cm):
            out.append((n, cm[:120]))
    return out


class DollshopTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.b = _build()
        cls.meta = json.loads((PG / "games" / "dollshop" / "meta.json").read_text(encoding="utf-8"))

    def test_app_js_has_no_comment_trap_and_has_banner(self):
        files = sorted(APP.glob("*.js"))
        self.assertGreaterEqual(len(files), 5)
        for f in files:
            t = f.read_text(encoding="utf-8")
            self.assertEqual(comment_traps(t), [], f"{f.name}: 한 줄 문장 안 // 주석이 뒤 코드를 삼켜요")
            self.assertTrue(t.lstrip().startswith("/*! © 2026 5락실"), f"{f.name}: 저작권 머리말(AGENTS 0장 20)")

    def test_comment_trap_checker_catches_a_trap(self):
        self.assertTrue(comment_traps("const a = 1; // 설명 if (a) { b(); }"))
        self.assertEqual(comment_traps("const u = 'http://x'; // 그냥 설명"), [])
        self.assertEqual(comment_traps("// 줄 전체가 주석이면 괜찮음 { a(); }"), [])

    def test_levels_shape(self):
        t = (APP / "levels.js").read_text(encoding="utf-8")
        for th in ("ware", "mall", "attic"):
            self.assertEqual(len(re.findall(rf"\bth: '{th}'", t)), 10, th)
        # 가게는 판 10개 + 오늘의 가게 + 첫 화면 무대
        self.assertEqual(len(re.findall(r"\bth: 'shop'", t)), 12, "가게 10판 + 오늘의 가게 + 첫 화면")

    def test_meta_is_tester_only_ranked_with_poster(self):
        m = self.meta
        self.assertTrue(m.get("hidden"), "공개로 바꿀 때는 이 검사와 문서(DIRECTION·공략)를 같이 고쳐요")
        self.assertTrue(m.get("ranked"))
        self.assertTrue(m.get("ownfs"))
        self.assertIn("run", m.get("poster", {}), "ownfs 게임은 포스터 찍는 법이 있어야 해요(AGENTS 0장 8)")

    def test_skin_ladder_and_shop_pictures(self):
        ds = [d for d in self.b.DESIGNS if d["g"] == "dollshop"]
        self.assertEqual(sorted(d["id"] for d in ds), ["bow", "cape", "muffler", "pack"])
        self.assertEqual([d["id"] for d in ds if d.get("leg")], ["cape"])
        for i in ["base"] + [d["id"] for d in ds]:
            p = SHOP / f"dollshop-d-{i}.webp"
            self.assertTrue(p.exists(), p.name)
            self.assertLess(p.stat().st_size, 40000, f"{p.name}: 상점 그림은 4만 바이트 미만")
            self.assertEqual(p.read_bytes()[8:12], b"WEBP", p.name)

    def test_site_pages_while_hidden(self):
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            self.b.build(d)
            page = (d / "games" / "dollshop.html").read_text(encoding="utf-8")
            self.assertIn("noindex", page)
            self.assertIn('"id": "bow"', page, "게임 페이지 상점에는 이 게임 차림이 있어야 해요")
            self.assertIn('"pic": 1', page, "차림 그림 표시(pic)가 상점 자료에 들어가야 해요")
            self.assertIn('PICB=["dollshop"]', page)
            self.assertTrue((d / "img" / "shop" / "dollshop-d-cape.webp").exists())
            bonus = (d / "bonus.html").read_text(encoding="utf-8")
            self.assertNotIn('"g": "dollshop"', bonus, "테스터 전용 게임의 차림은 전체 상점에 안 나와요")
            home = (d / "index.html").read_text(encoding="utf-8")
            box = home.find('id="trialbox" hidden')
            self.assertGreater(box, 0, "테스터 전용 칸은 기본으로 숨겨져 있어야 해요")
            self.assertEqual([m.start() > box for m in re.finditer(r'href="/games/dollshop"', home)], [True], "첫 화면에는 테스터 전용 칸에만 나와요")
            self.assertFalse((d / "guide" / "dollshop.html").exists(), "공략은 공개할 때 같이 나가요")
            sm = (d / "sitemap.xml").read_text(encoding="utf-8")
            self.assertNotIn("dollshop", sm)
            hd = (d / "_headers").read_text(encoding="utf-8")
            self.assertRegex(hd, r"/dollshop-app/\*\n\s+X-Robots-Tag: noindex")


if __name__ == "__main__":
    unittest.main()

"""5락실 「얼음! 인형가게」(slug dollshop) 지킬 것 (2026-12-28).

- 본체 JS: 한 줄 문장 안의 `//` 주석이 뒤 코드를 삼키지 않는지(tools/dollshop/comment_trap.mjs 와 같은 검사), 저작권 머리말
- 판 자료: 40판, 장소 4곳
- 규칙(12/28 기획 2판, node 가 있을 때): 별은 이고 나간 사탕 수(1판 3·4·5), 들키면 문 개수를 넘긴 금빛 사탕만 없어짐, 빛이 오기 전에 멈춰 있던 인형은 안 들킴 (tools/dollshop/rules_check.mjs)
- 화면: 사탕 칸(#pips)·화면 끝 사탕 표시(#carw)가 있고 옛 '문 N개' 글(#need)은 없음, 결과 창을 덮지 않게 알림은 오른쪽 위
- 사이트: 테스터 전용(meta.json "hidden")인 동안 전체 상점·공략에는 안 나오고, 게임 페이지 상점에만 차림이 그림으로 나옴
- 상점 그림: 기본 모습과 차림마다 webp 한 장, 4만 바이트 미만
"""
import importlib.util
import json
import pathlib
import re
import shutil
import subprocess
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

    def _node_dir(self, d):
        """sim.js·levels.js 를 node 가 읽는 .mjs 로 옮겨 둔다(tools/dollshop/sync.sh 와 같은 일)."""
        sim = (APP / "sim.js").read_text(encoding="utf-8")
        self.assertIn("'./levels.js'", sim)
        (d / "sim.mjs").write_text(sim.replace("'./levels.js'", "'./levels.mjs'"), encoding="utf-8")
        shutil.copy(APP / "levels.js", d / "levels.mjs")

    def _guide_rows(self):
        guide = (PG / "guides" / "dollshop.md").read_text(encoding="utf-8")
        rows = {}
        for name in ("사탕", "문이 열리는 개수", "별 2개"):
            rows[name] = [int(x) for ln in guide.split("\n") if ln.startswith(f"| {name} |") for x in re.findall(r"\d+", ln[len(name) + 4:])]
            self.assertEqual(len(rows[name]), 40, f"공략 글 '{name}' 줄은 판 40개여야 해요")
        return [(rows["문이 열리는 개수"][i], rows["별 2개"][i], rows["사탕"][i]) for i in range(40)]

    @unittest.skipUnless(shutil.which("node"), "node 필요")
    def test_rules_star_gold_and_still_is_safe(self):
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            self._node_dir(d)
            shutil.copy(ROOT / "tools" / "dollshop" / "rules_check.mjs", d / "rules_check.mjs")
            r = subprocess.run(["node", "rules_check.mjs"], cwd=d, capture_output=True, text=True, timeout=300)
            self.assertEqual(r.returncode, 0, (r.stdout + r.stderr)[-1500:])
            self.assertIn("규칙 검사 통과", r.stdout)

    @unittest.skipUnless(shutil.which("node"), "node 필요")
    def test_guide_tables_match_game(self):
        # 규칙이나 문 개수를 바꾸고 공략 글 표를 안 고치는 일을 막는다
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            self._node_dir(d)
            (d / "t.mjs").write_text(
                "import * as S from './sim.mjs';const o=[];for(let n=1;n<=40;n++){const g=S.newGame(n,7);o.push([g.need,g.star2,g.total]);}"
                "console.log(JSON.stringify(o));", encoding="utf-8")
            r = subprocess.run(["node", "t.mjs"], cwd=d, capture_output=True, text=True, timeout=60)
            self.assertEqual(r.returncode, 0, r.stderr[-800:])
            game = [tuple(x) for x in json.loads(r.stdout)]
        self.assertEqual(game[0], (3, 4, 5), "1판은 사탕 5개, 문 3개, 별 2개 4개")
        for n, (g, w) in enumerate(zip(game, self._guide_rows()), 1):
            self.assertEqual(g, w, f"{n}판: 게임 (문·별2·사탕) {g} ≠ 공략 글 {w}")

    def test_guide_tables_shape(self):
        for n, (need, s2, tot) in enumerate(self._guide_rows(), 1):
            self.assertTrue(1 <= need < s2 <= tot, f"{n}판 {need}/{s2}/{tot}")
        g = (PG / "guides" / "dollshop.md").read_text(encoding="utf-8")
        self.assertNotIn("한 번도 안 들켜야", g, "별은 들킨 횟수가 아니라 이고 나간 사탕 수로 정해요(12/28)")

    def test_hud_shows_candy_slots_not_text(self):
        t = (APP / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="pips"', t, "왼쪽 위 사탕 칸(별 문턱이 보이는 칸)")
        self.assertIn('id="carw"', t, "사탕이 화면에 안 보일 때 화면 끝 사탕 표시")
        self.assertNotIn('id="need"', t, "'문 N개' 글 대신 칸으로 보여요")
        self.assertIn('id="redo"', t, "멈춤 창의 '다시 하기'(금빛 사탕을 먹혀 별 3개를 놓친 판을 바로 다시)")
        m = (APP / "main.js").read_text(encoding="utf-8")
        self.assertIn("twoTap($('redo')", m, "판을 버리는 단추는 두 번 눌러야 해요(AGENTS 0장 21)")
        g = (PG / "games" / "dollshop" / "game.js").read_text(encoding="utf-8")
        self.assertIn("window.__toastTop=true", g, "코인 알림이 결과 창 단추를 덮지 않게 오른쪽 위에 띄워요")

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

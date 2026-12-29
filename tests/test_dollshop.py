"""5락실 「얼음! 인형가게」(slug dollshop) 지킬 것 (2026-12-28).

- 본체 JS: 한 줄 문장 안의 `//` 주석이 뒤 코드를 삼키지 않는지(tools/dollshop/comment_trap.mjs 와 같은 검사), 저작권 머리말
- 판 자료: 40판, 장소 4곳
- 규칙(12/28 기획 2판, node 가 있을 때): 별은 이고 나간 사탕 수(1판 3·4·5), 들키면 문 개수를 넘긴 금빛 사탕만 없어짐, 빛이 오기 전에 멈춰 있던 인형은 안 들킴 (tools/dollshop/rules_check.mjs)
- 화면: 사탕 칸(#pips)·화면 끝 사탕 표시(#carw)가 있고 옛 '문 N개' 글(#need)은 없음, 결과 창을 덮지 않게 알림은 오른쪽 위
- 노린 순간(12/28 기획자 목표 확인): 화면 끝 문 표시에 별 3칸이 있고 인형·사탕 탑을 가리지 않음, 주인이 삼킬 때마다 큰 별이 하나씩 깨짐, 시간이 0인 프레임에 주인 고개가 돌아가지 않음, 장소마다 바닥 꾸밈이 다름
- 비평 4라운드(12/28)에서 고친 것: 벽 카메라 바로 밑, 금빛 고리와 한 줄 안내, 사탕 많은 판의 칸, 나가는 장면 뒤 결과 창, 화면 끝 표시 겹침, 휴대폰 가로 화면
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

    def test_dolls_are_not_one_recoloured_body(self):
        # 12/28 BK: 색만 다른 인형 12종이 가장 'AI 티'가 났음. 몸매·목에 두른 것·표정이 종류마다 달라야 함
        o = (APP / "models.js").read_text(encoding="utf-8")
        kinds = set(re.findall(r"kind: '(\w+)'", o))
        self.assertEqual(len(kinds), 11)
        build = dict(re.findall(r"(\w+): (\[[\d., ]+\])", o[o.index("const BUILD = {"):o.index("const FORM = {")]))
        self.assertEqual(set(build), kinds, "종류마다 몸매 숫자")
        self.assertEqual(len(set(build.values())), len(kinds), "같은 몸매가 둘 이상이면 안 돼요")
        form = o[o.index("const FORM = {"):o.index("function chestCloth(")]
        self.assertEqual(set(re.findall(r"^  (\w+): \{ b:", form, re.M)), kinds, "종류마다 몸통·머리·주둥이·눈 모양")
        self.assertGreaterEqual(len(set(re.findall(r"eye: '(\w*)'", form))), 6, "눈이 다 같은 단추 눈이면 한 얼굴로 보여요")
        neck = o[o.index("function neckwear("):o.index("export function makeBearDoll(")]
        self.assertGreaterEqual(len(set(re.findall(r"K === '(\w+)'", neck))), 9, "목에 두른 것도 저마다 달라야 해요")

    def test_aimed_moments_stay_visible(self):
        # 12/28 기획자 목표 확인에서 고친 것이 다시 빠지지 않게(사진으로 확인한 것을 글자로 지킴)
        t = (APP / "index.html").read_text(encoding="utf-8")
        self.assertRegex(t, r'id="darw"[^>]*>.*?<u><s></s><s></s><s></s></u><b></b></div>', "화면 끝 문 표시에 별 3칸(문 위 간판이 화면 밖일 때도 지금 별이 보이게)")
        self.assertIn("#msg .st3", t, "들킨 장면의 큰 별 줄")
        m = (APP / "main.js").read_text(encoding="utf-8")
        for name, why in (("function st3Html(", "들킨 글 아래 큰 별 3개"), ("function st3Bite(", "주인이 삼킬 때마다 별이 하나씩 깨짐"),
                          ("const leftNow = ", "위쪽 칸·문 표시가 큰 별보다 먼저 결과를 알려 주지 않게, 삼킬 때마다 줄어듦"),
                          ("da._side", "문 표시가 인형과 사탕 탑을 가리지 않게 비켜 감(방금 얹은 금빛 사탕이 가렸음)"),
                          ("const front = ", "들킨 장면에서 앞 가구가 화면을 덮지 않는 자리를 고름")):
            self.assertIn(name, m, why)
        self.assertGreaterEqual(m.count("leftNow()"), 4, "위쪽 사탕 수·칸, 문 위 간판, 화면 끝 문 표시가 모두 같은 수를 봐야 해요")
        o = (APP / "models.js").read_text(encoding="utf-8")
        self.assertIn("if (!(dt > 0) && u.posed) return;", o, "시간이 0인 프레임에는 주인 뼈를 다시 돌리지 않음(고개가 계속 돌아가 얼굴이 사라졌음)")
        r = (APP / "room.js").read_text(encoding="utf-8")
        ks = re.search(r"KS = \{ shop: \[([\d, ]+)\], mall: \[([\d, ]+)\], ware: \[([\d, ]+)\], attic: \[([\d, ]+)\] \}", r)
        self.assertTrue(ks, "장소마다 바닥 꾸밈 종류 표")
        sets = [set(g.replace(" ", "").split(",")) for g in ks.groups()]
        for i, a in enumerate(sets):
            self.assertGreaterEqual(len(a), 3, "장소마다 바닥 꾸밈 3가지 이상")
            for b in sets[i + 1:]:
                self.assertLessEqual(len(a & b), 1, "장소끼리 바닥 꾸밈이 거의 겹치지 않아야 다른 곳으로 보여요(비평 3라운드)")
        self.assertIn("got.length >= (w > 21 ? 2 : 1)", r, "큰 깔개는 방마다 한두 장만(무늬가 바닥을 덮으면 어수선해 보임, 12/28 BK '클로드로 만들었구나 라는 생각이 들게 하지 말아줘')")
        self.assertIn("spot.length >= (w > 21 ? 3 : 2)", r, "바닥 작은 꾸밈은 두세 개까지")
        for fn in ("function mallRug(", "function atticRug("):
            self.assertIn(fn, r, "백화점·다락방 깔개는 가게와 다른 무늬")

    def test_qa1_fixes_stay(self):
        """시험관 1차(12/28): 끝난 순간 저장, 깨진 저장값, 그래픽 메모리, 자정, 누른 채 끝난 판."""
        m = (APP / "main.js").read_text(encoding="utf-8")
        for want in ("case 'end': bank();", "if (G && G.over) { showResult(); return; }", "o.shadow.dispose()", "o.skeleton.dispose()",
                     "PP.submitScore(G.score, dayStr(D))", "!e.repeat && mode === 'res'", "if (paused) { dropInput();", "LS.set('rkok'", "if (joy) return;"):
            self.assertIn(want, m)
        b = (ROOT / "playground" / "build.py").read_text(encoding="utf-8")
        self.assertIn("submitScore=async function(score,day)", b)  # 페이지를 연 채 자정을 넘긴 새 판은 새 날짜로

    def test_supervisor1_fixes_stay(self):
        """감독관 1차(12/28): 문 표시가 첫 사탕을 가림, 찢어진 상자 윗면, 동전처럼 보이던 목숨, 뒷모습에 삐죽 나온 눈."""
        m = (APP / "main.js").read_text(encoding="utf-8")
        for want in ("G.n === 1 && !G.open && p.carry === 0", "classList.toggle('thin', da._f > 0)", "bu.brow.forEach"):
            self.assertIn(want, m)
        self.assertIn("name === 'cardboard_box_01'", (APP / "models.js").read_text(encoding="utf-8"))
        self.assertNotIn("#ffcd3c 60%", (APP / "index.html").read_text(encoding="utf-8"))

    def test_round6_fixes_stay(self):
        """비평 6라운드(12/28): 전체 보기가 바로 날아가지 않음, 나가는 인형이 보임, 말풍선·표시가 글과 칸을 피함."""
        m = (APP / "main.js").read_text(encoding="utf-8")
        for want in ("V.peek.t >= .75", "ghostOn(false); document.body.classList.add('leave')", "V.exit.t / .3", "V.shadowBlob.visible = false;", "집자마자 손을 떼</b> 보세요.", "for (const r of hudR()) fx.push("):
            self.assertIn(want, m)

    def test_round4_fixes_stay(self):
        # 12/28 비평 4라운드에서 고쳐 화면으로 확인한 것이 다시 빠지지 않게 글자로 지킴
        t = (APP / "index.html").read_text(encoding="utf-8")
        m = (APP / "main.js").read_text(encoding="utf-8")
        s = (APP / "sim.js").read_text(encoding="utf-8")
        self.assertIn("if (d < .2 && !L.cam) return true;", s, "벽 카메라 바로 밑은 빛이 닿는 쪽만 들켜요(늘 들키던 억울한 자리였음)")
        for name, why in (
                ("V.shadowBlob.children[1]", "금빛 사탕을 이면 발밑에 금빛 고리(너그러움이 줄어든 것이 보이게)"),
                ("'gtip'", "금빛 사탕을 인 채 들킨 뒤의 한 줄 안내(두 번까지)"),
                ("const cp = G.total > 10;", "사탕이 10개를 넘는 판은 가는 칸 대신 별 3개와 '별 셋까지 N'"),
                ("V.exitRes && T >= 1.3", "문으로 뛰어 나가는 장면이 끝난 뒤에 결과 창이 떠요"),
                ("slide = (x, y, v, sg) =>", "화면 끝 주인 얼굴 표시는 문·사탕 표시를 지나 빈 자리까지 미끄러져 가요(겹친 채 끝나지 않게)"),
                ("hT = Math.max(1.2, Math.min(3.6, 1.12 + .25 * p.carry))", "주인을 같이 담을 때 머리 위 사탕 탑이 화면 위로 잘리지 않게"),
                ("Math.min(1, dq / 5)", "5 m 안에서 곰을 비추는 빛은 가까울수록 줄임"),
                ("SOFT.value = n || edge ? 1 : ", "빛이 곰에 닿으면 색 지키기를 켬"),
                ("cm.stencilFunc = THREE.NotEqualStencilFunc", "빛줄기를 곰 위에 덧칠하지 않게")):
            self.assertIn(name, m, why)
        self.assertIn("return softLit(m); };", (APP / "models.js").read_text(encoding="utf-8"),
                      "손전등 빛을 정면으로 받아도 인형 색이 하얗게 타지 않게")
        self.assertIn('id="face"', t, "의심 막대 앞의 주인 얼굴")
        for css, why in (
                ("#susw{top:calc(60px + var(--st));left:auto;right:calc(12px + var(--sr))", "휴대폰 가로: 의심 막대는 오른쪽 둘째 줄(사탕 칸을 덮지 않게)"),
                ("#tip.dn,.touch #tip.dn{top:auto;bottom:", "휴대폰 가로: 안내 글이 곰을 덮으면 아래로"),
                ("#res .p,#res.day .p{width:min(640px,94vw);columns:2", "휴대폰 가로: 결과 창은 두 단(단추가 화면 밖으로 안 나가게)"),
                (".bub.side:after{left:auto;right:-13px", "휴대폰 가로: 주인 말풍선은 얼굴 옆으로")):
            self.assertIn(css, t, why)

    def test_round16_fixes_stay(self):
        """12/29: 멈춤 창 단추·안내 글 시간·별 저장·진열칸"""
        m = (APP / "main.js").read_text(encoding="utf-8")
        t = (APP / "index.html").read_text(encoding="utf-8")
        for name, why in (
                ("if (btn.id === 'tomenu') { showResult(); return; } bank();", "오늘의 가게 도중 다시 하기·나가기는 점수만 남기고 바로 그 일을 해요"),
                ("events(dt, dt * (slow ? .25 : 1))", "안내 글과 발소리 간격은 화면 주사율과 상관없어요"),
                ("tipHold -= dt;", "안내 글은 실제 시간으로 줄어요"),
                ("|| G.bk || !(G.daily || G.win)) return; syncStars();", "다른 탭에서 받은 별을 덮어쓰지 않아요"),
                ("return n > 2; }", "몸이 거의 다 보이면 흰 원을 안 띄워요"),
                ("&& !fb && !e.repeat && mode === 'res'", "단추에 초점이 있으면 Enter 는 그 단추를 눌러요"),
                ("if (!SHOPA?.bear || !OWNA)", "그림 묶음을 못 받으면 '여는 중'에 멈추지 않고 다시 열기를 보여줘요"),
                ("if (mode === 'res') { if (portrait)", "들킨 장면은 결과 창에 안 가리게 비켜요")):
            self.assertIn(name, m, why)
        self.assertNotIn("tipHold -= DT", m)
        # 12/29 두 번째 점검
        self.assertIn("다른 브라우저로 열어 주세요", m, "3D 를 못 켜는 기기에는 안내가 나와요")
        self.assertIn("1 - Math.pow(.78, dt * 60)", m, "가구 구멍은 실제 시간으로 열려요")
        self.assertNotIn("st.caught * CFG.dailyLose", m, "결과 창은 실제로 깎인 초를 보여줘요")
        au = (APP / "audio.js").read_text(encoding="utf-8")
        self.assertIn("AC.state !== 'running'", au, "전화 뒤에도 소리를 다시 켜요")
        self.assertIn("if (q.at < now()) q.at = now()", au, "밀린 음을 한꺼번에 울리지 않아요")
        k = (APP / "models.js").read_text(encoding="utf-8")
        self.assertLess(k.index("denim = T('denim')"), k.index("await Promise.all(PEND)"), "인형 무늬까지 다 받은 뒤에 첫 사진을 찍어요")
        self.assertEqual(t.count('<img alt="">'), 3, "첫 화면 진열칸 세 개에 물건 사진 자리")
        self.assertIn('id="resd"', t, "결과 창 위에 서는 내 인형")
        self.assertIn(".catch(", (ROOT / "playground/games/dollshop/game.js").read_text(encoding="utf-8").split("nrTester()")[1][:260])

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
            self.assertRegex(page, r'SPB=\[[^\]]*"dollshop-d"', "기본 차림도 이모지 대신 그림")
            self.assertTrue((d / "img" / "shop" / "dollshop-d-cape.webp").exists())
            bonus = (d / "bonus.html").read_text(encoding="utf-8")
            self.assertNotIn('"g": "dollshop"', bonus, "테스터 전용 게임의 차림은 전체 상점에 안 나와요")
            self.assertNotIn("dollshop-d", bonus, "기본 그림 이름도 다른 페이지에는 안 나와요")
            self.assertIn('"g": "dollshop"', (d / "admin.html").read_text(encoding="utf-8"), "관리자 화면에서는 테스터에게 줄 수 있어요")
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

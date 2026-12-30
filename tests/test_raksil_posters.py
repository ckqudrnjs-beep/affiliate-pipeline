"""5락실 포스터 자동 갱신 규칙 (2026-11-15 BK). 새 게임도 포스터 조리법을 꼭 갖게 한다."""
import importlib.util
import json
import pathlib
import re
import shutil
import subprocess
import unittest

PG = pathlib.Path(__file__).resolve().parent.parent / "playground"


def _load(name):
    spec = importlib.util.spec_from_file_location(name, PG / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class T(unittest.TestCase):
    def test_cabinet_games_have_poster_recipe(self):
        for d in sorted((PG / "games").iterdir()):
            body = (d / "body.html").read_text(encoding="utf-8")
            meta = json.loads((d / "meta.json").read_text(encoding="utf-8"))
            uses_poster = re.search(r"/img/[\w-]+-poster\.jpg", body)
            if uses_poster or meta.get("ownfs"):  # 전체 화면 게임(시작 전 화면이 있는 게임)
                r = meta.get("poster")
                self.assertTrue(r and r.get("run"), f"{d.name}: meta.json 에 poster 조리법(run)이 필요해요 (playground/posters.py)")
                self.assertTrue((PG / "static/img" / f"{d.name}-poster.jpg").exists(), f"{d.name}: 포스터 없음 → python playground/posters.py {d.name}")
            if uses_poster:
                self.assertIn(f"/img/{d.name}-poster.jpg", body)
                self.assertNotIn("-poster.jpg?v=", body, f"{d.name}: ?v= 는 build.py 가 자동으로 붙여요")

    def test_build_busts_image_cache(self):
        b = _load("build")
        out = b.bust_imgs('<img src="/img/raid-poster.jpg?v=2"><img src="/img/none.jpg">')
        self.assertRegex(out, r'/img/raid-poster\.jpg\?v=[0-9a-f]{8}"')
        self.assertIn('"/img/none.jpg"', out)

    def test_manifest_hash_changes_with_game_code(self):
        p = _load("posters")
        games = p.poster_games()
        self.assertIn("dodge", games)
        h = p.src_hash("dodge", games["dodge"])
        m2 = dict(games["dodge"], poster=dict(games["dodge"]["poster"], wait=1))
        self.assertNotEqual(h, p.src_hash("dodge", m2))
        self.assertIn(PG / "static/js/dodge.js", p.sources("dodge"))
        self.assertIn(PG / "static/js/mongle-art.js", p.sources("mongle"))

    def test_season_posters(self):
        """시작 전 화면이 포스터인 게임은 계절 옷을 입은 포스터 넷도 갖는다(2026-12-30). 다시 찍기: python playground/posters.py"""
        p, b = _load("posters"), _load("build")
        games = p.poster_games()
        have = p.season_games(games)
        self.assertEqual(have, ["dodge", "mongle"])
        for g in have:
            for n in p.SEASONS:
                f = PG / "static/img" / f"{g}-poster-{n}.jpg"
                self.assertTrue(f.exists(), f"{f.name} 없음 → python playground/posters.py {g}@{n}")
                self.assertLess(f.stat().st_size, 260_000, f"{f.name}: 시작 전 화면에서 바로 받는 그림")
        self.assertEqual([n for n, _ in b.SEASONS], list(p.SEASONS), "달 → 계절 차례가 같아야 한다")

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_season_poster_script(self):
        """한국 달로 고르고, 끈 사람과 그림을 못 받은 사람은 원래 포스터. 계절 그림이 하나라도 없으면 옛 모습 그대로"""
        b = _load("build")
        tag = '<div><img src="/img/dodge-poster.jpg?v=0a" alt="가" width="1280" height="720"><button>시작</button></div>'
        self.assertEqual(b.season_poster(tag, "raid"), tag)
        real, b.static_ver = b.static_ver, lambda rel: "" if rel.endswith("none.jpg") else "1b2c"
        try:
            out = b.season_poster(tag, "dodge")
        finally:
            b.static_ver = real
        self.assertIn("<noscript>" + tag[5:tag.index("<button")] + "</noscript>", out)
        self.assertEqual(len(re.findall(r'<img src="', out.split("<noscript>")[0])), 0, "두 장을 받지 않는다")
        js = re.search(r"<script>(.*?)</script>", out)[1]
        run = """const D=Date;const go=(t,nr)=>{const img={a:{'data-src':'/img/dodge-poster.jpg?v=0a'},getAttribute(k){return this.a[k]??null},set src(v){this.a.src=v},get src(){return this.a.src}};const L={};
        const now=D.parse(t);global.Date=class extends D{constructor(...a){a.length?super(...a):super(now)}static now(){return now}};global.localStorage={getItem:()=>{if(nr==='boom')throw 1;return nr}};
        global.document={currentScript:{previousElementSibling:img}};global.addEventListener=(k,f)=>L[k]=f;eval(process.argv[1]);const first=img.src;img.onerror();const bad=img.src;img.onerror();return [first,bad,img.src]};
        console.log(JSON.stringify([go('2027-02-28T23:59:00+09:00',null),go('2027-03-01T00:01:00+09:00','{}'),go('2027-06-01T00:01:00+09:00','{"ssn":1}'),go('2028-09-01T00:01:00+09:00','{}'),go('2027-12-01T00:01:00+09:00','{}'),go('2027-07-01T00:00:00+09:00','{"ssn":0}'),go('2027-07-01T00:00:00+09:00','boom'),go('2027-07-01T00:00:00+09:00','{{')]))"""
        got = json.loads(subprocess.run(["node", "-e", run, js], capture_output=True, text=True, check=True).stdout)
        old = "/img/dodge-poster.jpg?v=0a"
        self.assertEqual([g[0] for g in got], [f"/img/dodge-poster-{n}.jpg?v=1b2c" for n in ("winter", "spring", "summer", "autumn", "winter")] + [old] * 3)
        self.assertTrue(all(g[1:] == [old, old] for g in got))


if __name__ == "__main__":
    unittest.main()

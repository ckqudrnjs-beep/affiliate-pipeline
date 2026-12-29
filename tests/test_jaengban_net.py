"""쟁반 드리프트 '같이 하기' 통신 시험: 가짜 방 서버와 가짜 시계로 여러 명을 흉내 내어 3바퀴를 끝까지 달린다(tests/jaengban_net_sim.mjs). 패키지 없음, node 없으면 건너뜀."""
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "playground" / "static" / "jaengban-app"
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node 없음")
class JaengbanNetTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as d:
            for f in ("sim.js", "net.js", "maps.js"):
                shutil.copy(APP / f, d)
            (Path(d) / "package.json").write_text('{"type":"module"}', encoding="utf-8")
            r = subprocess.run([NODE, str(ROOT / "tests" / "jaengban_net_sim.mjs"), d], capture_output=True, text=True, encoding="utf-8", timeout=180)
        if r.returncode:
            raise AssertionError(r.stderr[-2000:])
        cls.o = json.loads(r.stdout)

    def test_race_same_result_and_smooth(self):
        for name, v in self.o["race"].items():
            with self.subTest(name):
                self.assertTrue(v["ok"] and v["same"] and v["seats"], v)
                self.assertLess(v["perSec"], 12)          # 한 사람이 1초에 보내는 통 수(서버 값)
                self.assertLess(v["clock"], 0.05)         # 창마다 경기 시계 차이(초)
                self.assertEqual(v["see"]["back"], 0)     # 남의 카트가 뒤로 튀지 않음
                self.assertLess(v["see"]["maxStep"], 1.2) # 한 걸음(1/60초)에 1.2m 넘게 순간이동하지 않음(가장 빠른 카트가 0.63)
                self.assertLess(v["see"]["dev99"], 0.2)
                self.assertLess(v["see"]["now50"], 2)     # 바로 그 순간 주인 화면의 자리와 다른 거리 가운데값(m)
                self.assertEqual(*v["spill"])             # 쏟은 일이 남의 화면에도 같은 수로 보임

    def test_room(self):
        o = self.o["room"]
        self.assertEqual(o["in"], [True] * 4 + [False])
        self.assertTrue(o["moved"] and o["on"] and o["same"] and o["again"] and o["same2"] and o["reopen"], o)
        self.assertFalse(o["guest"] or o["late"], o)
        self.assertEqual(o["first"].index("나"), o["second"].index("나"))
        self.assertEqual(o["first"].index("라"), o["second"].index("라"))

    def test_leave_and_away(self):
        o = self.o["leave"]
        self.assertTrue(o["took"] and o["runs"] and o["all"] and o["host"] and o["cut"], o)
        self.assertLess(o["maxStep"], 1.2)
        self.assertEqual(o["gone"], 2)
        a = self.o["away"]
        self.assertTrue(all(a[k] for k in ("took", "back", "ai", "aiBack", "wait", "dead", "alive", "done", "same")), a)
        self.assertGreater(a["moved"], 100)

    def test_finish_seen_after_coming_back(self):
        for n, v in self.o["finhid"].items():
            with self.subTest(n):
                self.assertEqual(v, {"e": True, "over": False, "knows": True, "end": True, "same": True})

    def test_course(self):
        o = self.o["course"]
        self.assertEqual((o["join"], o["lobby"], o["run"]), ([2, 2], [0, 0], [2, 2, True]), o)
        self.assertEqual((o["still"], o["next"], o["run2"]), ([2, 2], 0, [0, 0, True]), o)
        self.assertFalse(o["guest"] or o["bad"] or o["mid"], o)
        self.assertTrue(o["ok"] and o["same"] and o["walls"], o)
        self.assertLess(o["lead"], 0.1)

    def test_bad_messages(self):
        o = self.o["bad"]
        self.assertTrue(o["on"] and o["ok"] and o["same"], o)
        self.assertFalse(o["fin"], o)
        self.assertNotRegex(o["name"], r"[<>\"'&]")

    def test_maps_do_not_fold(self):
        """굽이 점을 바꾸면 길이 접힐 수 있다. 접힌 맵은 buildTrack 이 오류를 낸다."""
        with tempfile.TemporaryDirectory() as d:
            for f in ("sim.js", "maps.js"):
                shutil.copy(APP / f, d)
            (Path(d) / "package.json").write_text('{"type":"module"}', encoding="utf-8")
            (Path(d) / "t.mjs").write_text("import{COURSES,buildTrack}from './sim.js';console.log(COURSES.map(c=>buildTrack(c)).filter(T=>T.x.every((v,i)=>{const j=(i+1)%T.N;return Math.hypot(T.x[j]-v,T.z[j]-T.z[i])<T.ds*1.5&&Math.sin(T.h[i])*(T.x[j]-v)+Math.cos(T.h[i])*(T.z[j]-T.z[i])>0})).length)", encoding="utf-8")
            r = subprocess.run([NODE, str(Path(d) / "t.mjs")], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.stdout.strip(), "10", r.stderr[-600:])

    def test_server_contract(self):
        net, srv = (APP / "net.js").read_text(encoding="utf-8"), (ROOT / "coop" / "src" / "index.js").read_text(encoding="utf-8")
        self.assertRegex(srv, r"const MAX = 4\b")
        ver = re.search(r"VER = '(\w+)'", net).group(1)
        self.assertNotEqual(ver, "isle")
        self.assertLessEqual(len(ver), 12)


if __name__ == "__main__":
    unittest.main()

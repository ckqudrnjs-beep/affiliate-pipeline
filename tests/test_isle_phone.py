"""12/27 휴대폰으로 사람과 겨룰 때의 두 가지(BK '테스터가 휴대폰 자동사격이 좋지 않다고 한다', '상대방이 사람 과녁 모양처럼 움직이던데').

1) 자동 사격: 단발 총도 이어 쏘고, 조준이 달리는 상대를 65%쯤 따라가고(몸통만, 터치 전용), 눈이 부신 동안은 쉰다.
2) 먼 병사: 약한 기기도 18m 밖을 통 모양이 아닌 가벼운 병사로 그리고(통은 100m 밖만), 조준경으로 당겨 보면 자세한 모습.
브라우저 검사(playwright 가 있을 때만): tools/isle_autofire_check.js · tools/isle_far_soldier.js
"""
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "playground/static/duel-app"
ISL = (APP / "island.js").read_text(encoding="utf-8")
PW = os.environ.get("PW", "/opt/node-tools/node_modules/playwright")


def fn(name):   # island.js 에서 함수 하나의 글(다음 함수 선언 앞까지)
    i = ISL.index(f"  function {name}(")
    j = ISL.index("\n  function ", i + 10)
    return ISL[i:j]


class AutoFireStatic(unittest.TestCase):
    def test_single_shot_guns_keep_firing(self):   # 방아쇠를 당긴 채로는 한 발뿐이라, 쏠 수 있을 때마다 뗐다 다시 당김
        s = fn("autoFireNow")
        self.assertIn("if (W && !W.auto) {", s)
        self.assertIn("Math.max(140, 60000 / W.rpm + 45)", s)
        self.assertIn("af = now - afTap < AF_TAP;", s)
        self.assertNotIn("fireCd", s)   # 같이 하기 손님은 방장의 fireCd 를 늦게 받아 그 값으로 재면 안 나감
        self.assertRegex(ISL, r"const AF_TAP = (\d+);")
        self.assertGreaterEqual(int(re.search(r"const AF_TAP = (\d+);", ISL).group(1)), 60)   # 20번/초 보내기(50ms)에 묻히지 않는 길이

    def test_no_shot_or_pull_while_holding_a_grenade(self):   # 12/28 시험관: 휴대폰 '던지기'를 누르고 있는 동안 총이 나가고 조준이 적을 따라감
        self.assertIn("|| fragHeld || fragAim ||", fn("shouldAutoFire"))
        self.assertIn("player.downed || fragAim ||", fn("aimAssist"))

    def test_first_pull_waits_for_the_new_gun(self):   # 꺼내는 중에 당기면 한 박자를 통째로 버림(저격총 첫 발 1.4초)
        self.assertIn("S.drawT(S.WEAPONS[vmId])", fn("autoFireNow"))
        self.assertIn("now >= afHold", fn("autoFireNow"))

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_first_shot_waits_like_a_person(self):   # 12/29 BK '폰에서 자동조준이 너무 게임을 쉽게 하는것 아닐까?': 스치면 안 나가고, 머물면 0.15초(저격총도 같음, 1/1 BK '폰 저격총 반응을 좀 더 빠르게') 뒤, 이어 쏘는 중에는 안 기다림
        a = ISL.index("  const AF_WAIT = "); b = ISL.index("  const AF_NOSCOPE")
        js = ISL[a:b] + """
let t = 1000; const out = {};
const go = (on, ms, wait, step, id) => { let first = null; if (id != null) afId = id; const t0 = t; while (t - t0 < ms) { if (afReady(on, t, wait) && first === null) first = t - t0; t += step; } return first; };
go(false, 700, AF_WAIT, 16);
out.skim = go(true, 120, AF_WAIT, 16, 1); go(false, 700, AF_WAIT, 16);
out.stay = go(true, 400, AF_WAIT, 16, 1); go(false, 200, AF_WAIT, 16);
out.back = go(true, 100, AF_WAIT, 16, 1); go(false, 200, AF_WAIT, 16);
out.other = go(true, 400, AF_WAIT, 16, 2); go(false, 700, AF_WAIT, 16);
out.two = go(true, 64, AF_WAIT, 16, 1); go(false, 64, AF_WAIT, 16); out.two = go(true, 64, AF_WAIT, 16, 2); go(false, 700, AF_WAIT, 16);
out.scope = go(true, 500, AF_WAIT_SC, 16, 1); go(false, 700, AF_WAIT, 16);
out.slow = go(true, 900, AF_WAIT, 125, 1);
console.log(JSON.stringify(out));"""
        o = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
        self.assertIsNone(o["skim"])
        self.assertTrue(150 <= o["stay"] <= 170, o)
        self.assertEqual(o["back"], 0)
        self.assertTrue(150 <= o["other"] <= 170, o)   # 다른 적이면 다시 기다림
        self.assertIsNone(o["two"])   # 두 적을 짧게 이어 스쳐도 안 나감
        self.assertTrue(150 <= o["scope"] <= 170, o)
        self.assertEqual(o["slow"], 250)   # 초당 8장인 폰에서도 나감
        self.assertIn("afReady(on, performance.now(), bow ? 0 :", fn("autoFireNow"))
        self.assertIn("return tfAuto ? af : true;", fn("holdFire"))   # 직접 누른 첫 발은 안 기다림

    def test_touch_only_and_never_while_blind(self):
        s = fn("shouldAutoFire")
        self.assertIn("if (!TOUCH || !SENS.autoFire", s)
        self.assertIn("if (player.blindT > 0.3) return false;", s)
        self.assertIn("r.hit.target._mate", s)   # 같은 편에게는 안 쏨
        self.assertIn("S.smokeBlocks(", s)        # 연기 너머로는 안 쏨

    def test_sniper_waits_for_the_scope(self):   # 조준경을 안 켜면 총알이 4도나 퍼짐: 멀리 스친 적에게 탄이 저절로 나가지 않게
        self.assertIn("if (W.scope && !player.ads && r.t > AF_NOSCOPE) return false;", fn("shouldAutoFire"))
        self.assertRegex(ISL, r"const AF_NOSCOPE = 10;")
        self.assertIn("저격총 수평선은 조준경을 켰을 때만 저절로 나가요(10m 안에서는 안 켜도 나가요)", (ROOT / "playground/guides/eightsome.md").read_text(encoding="utf-8"))

    def test_tracking_assist_rules(self):
        s = fn("aimAssist")
        self.assertIn("if (!TOUCH || !player.alive || player.downed || fragAim || player.blindT > 0.3 || !(pull || now - afOnAt < 120))", s)   # 터치 전용 · 손가락을 움직이거나 자동 사격 중일 때만
        self.assertIn("const ty = o.y + (o.downed ? 0.42 : o.crouch ? 0.78 : 1.12);", s)   # 12/19 BK: 머리 조준 보정 금지(몸통 중심만)
        self.assertNotIn("head", s.lower().replace("// ", ""))
        self.assertIn("S.canSee(st, player, o)", s)   # 벽 뒤 적은 따라가지 않음
        self.assertIn("Math.max(-0.06, Math.min(0.06, v))", s)   # 한 그림에 3.4도까지만(순간 이동한 상대를 따라 홱 돌지 않게)
        k = float(re.search(r"let TRACK_K = ([\d.]+)", ISL).group(1))
        self.assertGreaterEqual(k, 0.5)
        self.assertLessEqual(k, 0.7)   # 다 따라가면(1) 손으로 겨눌 것이 없음: PC 정조준(초당 7발 맞음)의 절반쯤만 나오게


class FarSoldierStatic(unittest.TestCase):
    def test_tube_only_past_100m(self):
        self.assertIn("const PROXY_FROM = 100;", ISL)
        self.assertIn("botLod(rig, farBot, dEff > PROXY_FROM)", ISL)
        self.assertIn("useProxy = far && proxy && isLowDev()", ISL)   # 좋은 기기는 통 모양을 아예 안 씀

    def test_distance_is_divided_by_zoom(self):   # 조준경으로 당겨 본 병사가 통·가벼운 모습으로 남지 않게
        self.assertIn("dEff = dist / zmNow", ISL)
        self.assertRegex(ISL, r"farBot = dEff > \(isLowDev\(\) \? 18 : LIGHT \? 25 : 35\)")

    def test_far_gun_is_one_mesh_on_weak_devices(self):
        s = fn("gunLod")
        self.assertIn("const one = far && isLowDev();", s)
        self.assertIn("o.userData._oneHid = 1;", s)    # 합친 덩이를 보일 때 숨긴 것만
        self.assertIn("else if (o.userData._oneHid) { o.visible = true; o.userData._oneHid = 0; }", s)   # 가까워지면 다시 보임
        g = fn("gunOne")
        self.assertIn("!o.material.transparent", g)    # 유리(조준경 렌즈)는 안 합침
        self.assertIn("m.castShadow = false;", g)


@unittest.skipUnless(shutil.which("node") and Path(PW).exists(), "node+playwright 없음")
class PhoneBrowser(unittest.TestCase):
    def test_auto_fire_against_a_moving_player(self):
        self._run("isle_autofire_check.js")

    def test_far_soldiers_look_like_soldiers(self):
        self._run("isle_far_soldier.js")

    def _run(self, tool):
        h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(APP))
        h.log_message = lambda *a, **k: None
        with socketserver.TCPServer(("127.0.0.1", 0), h) as srv:
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                r = subprocess.run(["node", str(ROOT / "tools" / tool)], env={**os.environ, "PORT": str(srv.server_address[1])}, capture_output=True, text=True, timeout=600)
            finally:
                srv.shutdown()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()

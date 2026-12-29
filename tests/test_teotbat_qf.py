"""할머니 텃밭 시험관 2판 2회 회귀(2026-12-25).

23일 잔치 중 새로고침 → '장 열기' 단추가 뜨고 누르면 손님 없는 장에서 멈추던 것(심각도 9) 등."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = ROOT / "playground/shelf/teotbat/js"
SRC = (JS / "teotbat.js").read_text(encoding="utf8")


def fn(name):
    m = re.search(r"^function " + name + r"\(.*$", SRC, re.M)
    assert m, name
    return m.group(0)


def restore(mk, sc):
    """게임의 goMarketRestore 를 그대로 떼어 돌린다(이어 하기 때 장을 처음으로 돌리는 곳)."""
    js = ("const S=%s,SELL=[],cust=[1],inv=()=>0,meStall=()=>{},seedWalkers=()=>{};%s;goMarketRestore();console.log(JSON.stringify(S.mk))"
          % (json.dumps({"mk": mk, "ev": {"sc": sc}, "scene": "market"}), fn("goMarketRestore")))
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


class Source(unittest.TestCase):
    def test_feast_has_no_open_button(self):
        # 잔치(kind 'feast')의 준비 단계에는 '장 열기' 판을 그리지 않고, 눌려도 느린 장(openSlow)으로 가지 않는다
        self.assertIn("if(m.ph==='prep'){if(!m.k0||m.kind==='feast')return;", SRC)
        self.assertTrue(re.search(r"function openMarket\(\)\{const m=S\.mk;if\(m\.kind==='feast'\)return;", SRC))
        # 잔치는 pump 가 mk0 이야기를 다 본 뒤 feastGo 로만 이어 간다
        self.assertIn("if(m.kind==='feast'){feastGo();return}", SRC)

    def test_close_resize_and_blocked_save_in_source(self):
        play = (JS / "teotbat-play.js").read_text(encoding="utf8")
        # 휴대폰 X: 창을 바로 지우지 않고 빈 막을 잠깐 둔다(뒤따르는 click 이 사이트 링크로 안 떨어지게). 저장은 그 앞에서
        c = SRC[SRC.index("function close()"):SRC.index("function loop(")]
        self.assertNotIn("ov.remove()", c)
        self.assertIn("setTimeout(()=>o.remove(),", c)
        self.assertLess(c.index("save()"), c.index("o.remove()"))
        # 손놀이 중 화면 돌리기: resize 때 새 크기로 다시 편다
        self.assertIn("layout();playTurn(L0);", SRC)
        self.assertIn("TBPlay.open(q.id,c,", fn("playTurn"))
        # 저장 자리가 없고 주인도 바뀐 때(lock)에도 저장 막힘 안내를 한 번 띄우고, '다시 시도'는 자리를 다시 확인한다
        self.assertIn("if(lock){saveErr++;if(!noSv)noSv=1;return}", SRC)
        self.assertIn("'다시 시도',()=>{if(lock)settle();save();", SRC)
        # 자리 펴는 동안 대고 있던 손가락은 놀이가 열리면 누른 것으로
        self.assertIn("o.hd=[x,y];return}", play)
        self.assertIn("o.down(h[0],h[1])", play)


    def test_shop_waits_for_market_picture(self):
        # 저장에서 가게로 바로 열 때: 장터 그림이 올 때까지 가게 창을 안 띄우고(창 뒤에 밭이 보이던 것), 오면 pump 가 연다
        self.assertIn("if(ph==='shop'){if(!shopWait())modal=shopM()}", SRC)
        self.assertIn("else if(m.ph==='shop'&&!shopWait())modal=shopM()", SRC)
        self.assertIn("const shopWait=()=>!!(NK.wait&&NK.wait())", SRC)


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Restore(unittest.TestCase):
    def test_feast_resume_keeps_yard(self):
        base = {"ph": "sell", "kind": "feast", "k0": 1, "front": [], "t": 3}
        # 문을 연(2316) 뒤: 마당 그대로, 덜어 주던 그릇도 그대로
        m = restore(dict(base, fe=2, tk={"sunja": "namul"}), [2301, 2316])
        self.assertEqual((m["ph"], m["fe"], m["tk"]), ("prep", 2, {"sunja": "namul"}))
        self.assertEqual(restore(dict(base, fe=1), [2316])["fe"], 1)
        # 문 열기 이야기 도중(아직 안 본 것): 장터에서 그 이야기부터 다시
        self.assertNotIn("fe", restore(dict(base, fe=1), [2301, 2315]))
        # 다른 장날에는 fe 가 남지 않는다
        self.assertNotIn("fe", restore({"ph": "sell", "kind": "rain", "fe": 1, "front": []}, [2316]))

    def test_market_story_marks_reset_on_resume(self):
        # 13·18일: 장 이야기 표시(s3·sg·hf·hm·mo)도 장 처음으로 → 보다 만 이야기가 사진 뒤가 아니라 제때 다시 나온다
        m = restore({"ph": "sell", "kind": "order", "s3": 1, "sg": 1, "hf": 1, "hm": 3, "mo": 1, "k0": 1, "front": []}, [])
        self.assertFalse(any(k in m for k in ("s3", "sg", "hf", "hm", "mo")))
        self.assertEqual((m["k0"], m["ph"]), (1, "prep"))


if __name__ == "__main__":
    unittest.main()

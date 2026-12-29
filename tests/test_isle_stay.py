"""에잇섬 12/29 '남게 하기' 묶음: 바로 새 판, 한 번에 기록 지키기, 밀물전 봇 길 찾기 나누기, 느린 까닭 기록."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "playground"
APP = ROOT / "static" / "duel-app"

JS = """
global.window=global;const fs=require('fs');let s=fs.readFileSync(process.argv[1],'utf8');
s=s.replace('function navPath3(','function navPath3(...a){globalThis.NP=(globalThis.NP||0)+1;return navPath3_(...a)}\\n  function navPath3_(');
(0,eval)(s);const S=window.ISLE_SIM,R={np:0,moved:0};
const st=S.createMatch(3,{mode:'tide4',dmap:'dune'});const p0=st.fighters.map(f=>[f.x,f.z]);
for(let i=0;i<20*60;i++){globalThis.NP=0;st.fighters[0].hp=100;S.step(st,1/60);st.events.length=0;if(i>6*60)R.np=Math.max(R.np,globalThis.NP);
 if(i===12*60)R.moved=st.fighters.filter((f,k)=>k&&Math.hypot(f.x-p0[k][0],f.z-p0[k][1])>4).length;}
console.log(JSON.stringify(R));
"""


def read(name):
    return (APP / name).read_text(encoding="utf-8")


def fn(src, head):
    i = src.index(head)
    d, j = 0, src.index("{", i)
    for k in range(j, len(src)):
        d += {"{": 1, "}": -1}.get(src[k], 0)
        if not d:
            return src[i:k + 1]
    raise AssertionError(head)


class StayTest(unittest.TestCase):
    def test_quick_again_awards_before_new_match(self):
        q = fn(read("island.js"), "function quickAgain(")
        self.assertLess(q.index("tryAward(true)"), q.index('btn-again'))
        self.assertIn('pfSend("r")', q)
        self.assertLess(q.index("b.disabled = false"), q.index("b.click()"))

    def test_quick_again_only_solo(self):
        s = read("island.js")
        c = s[s.index("const canQuick ="):].split("\n", 1)[0]
        for w in ("!st.range", "!st.duel", "!st.over", "!st._daily", "ISLE_NET", "!dare()"):
            self.assertIn(w, c)

    def test_reason_words_have_english(self):
        en = read("island-en.js")
        for w in ("바로 새 판", "이 기록 지키기"):
            self.assertIn(f'"{w}"', en)

    def test_auto_nick_lists(self):
        s = read("island-id.js")
        for name in ("AUTO", "AUTO_EN"):
            m = re.search(r"const %s = \[(.*?)\];" % name, s)
            names = re.findall(r'"([^"]+)"', m.group(1))
            self.assertEqual(len(names), 12)
            self.assertLessEqual(max(map(len, names)), 6, "숫자 네 자리를 붙여 10자를 넘으면 서버가 안 받음")

    def test_slow_reason_is_bucket_only(self):
        self.assertIn('"&fy="', read("island.js"))
        api = (ROOT / "functions" / "api" / "skyfunnel.js").read_text(encoding="utf-8")
        self.assertIn('/^(ok|cpu|gpu|mix)$/.test(u.get("fy")', api)

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_tide_bots_take_turns(self):
        r = subprocess.run(["node", "-e", JS, str(APP / "island-sim.js")], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr[-1500:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertLessEqual(o["np"], 4)
        self.assertGreaterEqual(o["moved"], 5)


if __name__ == "__main__":
    unittest.main()

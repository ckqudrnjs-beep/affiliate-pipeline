"""12/27 BK '총마다 무게감이 캐릭터 속도에 영향을 주는 것이 필요하지 않나': 손에 든 총이 무거울수록 걸음·달리기가 느리고 꺼내 드는 데 오래 걸린다.
소총(3.8kg)이 기준(예전 빠르기 그대로)이고, 사람·봇 모두 같은 식을 쓴다."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "playground/static/duel-app"
JS = r"""
globalThis.window=globalThis;require(process.argv[1]+"/island-sim.js");const S=globalThis.ISLE_SIM,out={};
const mk=(w,w2)=>{const st=S.createMatch(5,{mode:"range",human:true}),f=st.fighters[0];S.step(st,1/60);f.slots=[w?{w,tier:0,mag:5}:null,w2?{w:w2,tier:0,mag:12}:(w?{w:"pistol",tier:0,mag:12}:null)];f.cur=0;return [st,f]};
// 16 방향 가운데 막히지 않는 쪽으로 1.3초 달린 뒤의 빠르기(m/s)
const run=(w,o={})=>{let best=0;for(let d=0;d<16;d++){const [st,f]=mk(w),I=f.input,a=[];for(let i=0;i<80;i++){I.mx=0;I.mz=-1;I.yaw=d*Math.PI/8;I.pitch=0;I.sprint=!o.walk;I.walk=!!o.quiet;S.step(st,1/60);st.events.length=0;if(i>40)a.push(f.moveSpd)}best=Math.max(best,Math.min(...a))}return +best.toFixed(2)};
out.sprint={};for(const w of [null,"pistol","smg","rifle","shotgun","sniper","lmg"])out.sprint[w||"fist"]=run(w);
out.walk=[run("pistol",{walk:1}),run("lmg",{walk:1})];out.quiet=[run("pistol",{walk:1,quiet:1}),run("lmg",{walk:1,quiet:1})];
out.noKg=Object.values(S.WEAPONS).filter(w=>!(w.kg>=0)).map(w=>w.id);out.heft=Object.values(S.WEAPONS).map(w=>[w.kg,+S.heft(w).toFixed(4)]);
out.drawT=["fist","pistol","rifle","lmg"].map(w=>+S.drawT(S.WEAPONS[w]).toFixed(3));
{const [st,f]=mk("lmg");const h0=S.heftOf(f);f.downed=true;const h1=S.heftOf(f);f.downed=false;f.healT=1;const h2=S.heftOf(f);f.healT=0;f.veh=0;const h3=S.heftOf(f);out.off=[+h0.toFixed(3),h1,h2,h3]}
// 바꿔 들고 첫 발이 나갈 때까지(초)
const swap=(w,w2)=>{const [st,f]=mk(w,w2),I=f.input;for(let i=0;i<30;i++){S.step(st,1/60);st.events.length=0}I.slot=1;S.step(st,1/60);I.slot=-1;st.events.length=0;let n=1;I.fire=true;while(n<200){S.step(st,1/60);n++;if(st.events.some(e=>e.type==="shot"))break;st.events.length=0;I.fire=!I.fire||S.WEAPONS[w2].auto}return +(n/60).toFixed(2)};
out.swap=[swap("rifle","pistol"),swap("rifle","sniper"),swap("pistol","lmg")];
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Weight(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(D)], capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr[-800:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_every_weapon_has_a_weight(self):
        self.assertEqual(self.o["noKg"], [])
        for kg, h in self.o["heft"]:   # 무거울수록 느림, 소총이 1
            self.assertAlmostEqual(h, 1 + (3.8 - kg) * 0.026, places=4)

    def test_sprint_speed_by_gun(self):
        want = {"fist": 8.13, "pistol": 7.94, "smg": 7.59, "rifle": 7.40, "shotgun": 7.38, "sniper": 6.78, "lmg": 6.40}   # 공략 글의 숫자와 같아야 함
        for w, v in want.items():
            self.assertAlmostEqual(self.o["sprint"][w], v, delta=0.05, msg=w)
        s = [self.o["sprint"][w] for w in want]
        self.assertEqual(s, sorted(s, reverse=True))
        self.assertLess(s[0] / s[-1], 1.3)   # 가장 가벼운 것과 무거운 것의 차이는 30% 안(무거운 총이 못 쓸 물건이 되지 않게)

    def test_walk_and_quiet_walk_scale_the_same(self):
        r = (1 + (3.8 - 9) * 0.026) / (1 + (3.8 - 1) * 0.026)   # 경기관총 ÷ 권총
        self.assertAlmostEqual(self.o["walk"][1] / self.o["walk"][0], r, delta=0.01)
        self.assertAlmostEqual(self.o["quiet"][1] / self.o["quiet"][0], r, delta=0.01)
        self.assertLess(self.o["quiet"][0], self.o["walk"][0])

    def test_no_weight_when_not_carrying(self):   # 쓰러짐·붕대 감기·탈것에서는 걸음 박자·흔들림에 무게를 안 검
        self.assertEqual(self.o["off"], [0.865, 1, 1, 1])

    def test_heavier_guns_come_up_later(self):
        self.assertEqual(self.o["drawT"], [0.22, 0.242, 0.304, 0.418])
        a, b, c = self.o["swap"]
        self.assertLess(a, b)
        self.assertLess(b, c)
        self.assertLess(c, 0.5)

    def test_gun_card_shows_it(self):
        s = (D / "island-prog.js").read_text(encoding="utf-8")
        self.assertIn('["이동", c1((SIM().heft(W) - 0.8) / 0.3)]', s)
        self.assertIn("<small>${W.kg}kg</small>", s)
        self.assertIn('"이동": "Mobility"', (D / "island-en.js").read_text(encoding="utf-8"))

    def test_guide_numbers_match(self):
        g = (ROOT / "playground/guides/eightsome.md").read_text(encoding="utf-8")
        for t in ("7.9", "7.4", "6.8", "6.4"):
            self.assertIn(t, g)


if __name__ == "__main__":
    unittest.main()

"""12/27 활 당기기: 누르는 동안 당기고 놓으면 나감, 덜 당기면 느리고 약함, 장전·무기 바꾸기·물에 빠짐은 저절로 쏘지 않음, 멀수록 약함."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "playground/static/duel-app"
JS = r"""
globalThis.window=globalThis;require(process.argv[1]+"/island-sim.js");const S=globalThis.ISLE_SIM,out={};
const mk=()=>{const st=S.createMatch(5,{mode:"ffa",botsOn:false}),f=st.fighters[0];f.isBot=false;f.fallT=0;f.slots=[{w:"bow",tier:0,mag:1},{w:"pistol",tier:0,mag:12}];f.cur=0;f.ammo.arrow=5;f.onGround=true;return [st,f]};
const run=(st,f,n,fire)=>{let a=[];for(let i=0;i<n;i++){f.input.fire=fire;S.step(st,1/60);a.push(...st.events.filter(e=>e.type==="arrow"));st.events.length=0}return a};
const v=e=>Math.hypot(e.vx,e.vy,e.vz);
{const [st,f]=mk();out.held=run(st,f,120,true).length;const a=run(st,f,2,false);out.full=[a.length,Math.round(v(a[0]))]}
{const [st,f]=mk();run(st,f,3,true);const a=run(st,f,2,false);out.tap=[a.length,Math.round(v(a[0]))];out.again=run(st,f,30,false).length}
{const [st,f]=mk();run(st,f,40,true);f.input.slot=1;const a=run(st,f,1,true);f.input.slot=-1;out.swap=a.length+run(st,f,1,false).length;out.drawAfterSwap=f.drawT}
{const [st,f]=mk();run(st,f,1,true);run(st,f,2,false);const n=run(st,f,200,true).length;out.keepHold=[n,f.slots[0].mag,f.drawT>=S.ARROW.draw-1e-6]}
{const [st,f]=mk();run(st,f,60,true);f.input.undraw=true;const a=run(st,f,2,false);f.input.undraw=false;out.undraw=[a.length,f.slots[0].mag,run(st,f,5,false).length]}
{const [st,f]=mk(),v=st.vehicles.find(x=>x.kind==="jeep");run(st,f,60,true);v.seats=v.seats.map(()=>-1);S.enterVehicle(st,f,v);f.input.fire=true;out.drive=[f.seat,run(st,f,3,true).length+run(st,f,3,false).length]}
{const st=S.createMatch(5,{mode:"squad4",botsOn:false}),f=st.fighters[0];f.isBot=false;f.fallT=0;f.slots=[{w:"bow",tier:0,mag:1},null];f.cur=0;f.onGround=true;run(st,f,60,true);f.downed=true;f.hp=50;run(st,f,30,true);f.downed=false;out.revive=run(st,f,3,false).length}
{const st=S.createMatch(7,{mode:"duel1"}),g=st.fighters[0],b=st.fighters[1];g.isBot=false;const V=[];for(let i=0;i<60*90&&!st.over;i++){g.hp=100;if(!b.slots[0]||b.slots[0].w!=="bow")b.slots=[{w:"bow",tier:0,mag:1},null];b.cur=0;b.ammo.arrow=9;b.hp=100;S.step(st,1/60);for(const e of st.events)if(e.type==="arrow"&&e.f===1)V.push(v(e));st.events.length=0}V.sort((x,y)=>x-y);out.bot=[V.length,Math.round(V[0]||0)]}
out.fall=[20,60,100,130].map(d=>Math.round(S.WEAPONS.bow.dmg*S.fallMul(S.WEAPONS.bow,d)));
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Bow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(D)], capture_output=True, text=True, timeout=60)
        assert r.returncode == 0, r.stderr[-800:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_hold_then_release(self):
        self.assertEqual(self.o["held"], 0)
        self.assertEqual(self.o["full"][0], 1)
        self.assertGreaterEqual(self.o["full"][1], 115)

    def test_quick_tap_is_weak_and_single(self):
        self.assertEqual(self.o["tap"][0], 1)
        self.assertLess(self.o["tap"][1], 65)
        self.assertEqual(self.o["again"], 0)

    def test_swap_cancels(self):
        self.assertEqual(self.o["swap"], 0)
        self.assertEqual(self.o["drawAfterSwap"], 0)

    def test_holding_through_reload_draws_next(self):
        self.assertEqual(self.o["keepHold"], [0, 1, True])

    def test_leaving_the_draw_never_shoots(self):   # 창 벗어남·전화·수류탄 고르기(undraw), 운전석 타기, 쓰러졌다 부활
        self.assertEqual(self.o["undraw"], [0, 1, 0])
        self.assertEqual(self.o["drive"], [0, 0])
        self.assertEqual(self.o["revive"], 0)

    def test_bot_taking_over_draws_fully(self):
        self.assertGreater(self.o["bot"][0], 3)
        self.assertGreaterEqual(self.o["bot"][1], 100)

    def test_client_sends_undraw_and_short_clicks(self):
        net, js = (D / "island-net.js").read_text(encoding="utf-8"), (D / "island.js").read_text(encoding="utf-8")
        self.assertIn("I.fire || !!g.one.fire", net)      # 한 장보다 짧은 손님 클릭도 방장에서 한 발
        self.assertIn("pend.b & ~1) | 65536", net)
        self.assertIn('b.addEventListener("touchcancel"', js)
        self.assertIn("touch.fire = false; bowOff = true", js.split("function clearKeys()")[1][:200])

    def test_damage_drops_with_distance(self):
        f = self.o["fall"]
        self.assertTrue(f[0] > f[1] > f[2] > f[3] >= 55, f)


if __name__ == "__main__":
    unittest.main()

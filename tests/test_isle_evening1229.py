"""에잇섬 12/29 저녁 묶음: 작은 규칙과 입력 처리가 되돌아오지 않게 지킴."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "playground"
APP = ROOT / "static" / "duel-app"

JS = """
global.window=global;require(process.argv[1]);const S=window.ISLE_SIM,R={};
function blast(dHuman,dBot,mode){const st=S.createMatch(5,{mode:mode||'ffa',noDrop:true}),a=st.fighters[0],b=st.fighters[1];
 for(const f of st.fighters)if(f!==a&&f!==b){f.alive=false;}
 st.aliveCount=2;const gx=0,gz=0,gy=S.groundAt(st.world,0,0,60)+0.2;
 for(const [f,d] of [[a,dHuman],[b,dBot]]){f.fallT=0;f.armor=0;f.hp=8;f.x=gx+(f===a?d:-d);f.z=gz;f.y=S.groundAt(st.world,f.x,f.z,60);f.veh=-1;}
 st.grenades=[{id:1,by:0,x:gx,y:gy+0.5,z:gz,vx:0,vy:0,vz:0,t:0.001,kind:'frag'}];S.step(st,1/60);
 return [st.over,st.winner,st.fighters[0].alive,st.fighters[1].alive,st.events.filter(e=>e.type==='end').length];}
R.far0=blast(3,1);R.far1=blast(1,3);
R.snipe=0;R.seen=0;
for(let seed=1;seed<13;seed++){const st=S.createMatch(seed,{mode:'ffa',rule:'snipe'}),P=st.pickups;for(let i=0;i<P.length-1;i++){const p=P[i],q=P[i+1];
 if(p.kind==='weapon'&&q.kind==='ammo'&&S.WEAPONS[p.w].ammo&&Math.hypot(p.x-q.x,p.z-q.z)<1.4){R.seen++;if(S.WEAPONS[p.w].ammo!==q.ammo)R.snipe++;}}}
console.log(JSON.stringify(R));
"""


def read(name):
    return (APP / name).read_text(encoding="utf-8")


@unittest.skipUnless(shutil.which("node"), "node 없음")
class BlastTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(APP / "island-sim.js")], capture_output=True, text=True, timeout=120)
        if r.returncode:
            raise AssertionError(r.stderr[-1500:])
        cls.r = json.loads(r.stdout.strip().splitlines()[-1])

    def test_last_two_in_one_blast_go_by_distance(self):
        self.assertEqual(self.r["far0"], [True, 0, True, False, 1])
        self.assertEqual(self.r["far1"], [True, 1, False, True, 1])

    def test_sniper_rule_guns_come_with_their_ammo(self):
        self.assertGreater(self.r["seen"], 50)
        self.assertEqual(self.r["snipe"], 0)


class InputTest(unittest.TestCase):
    def test_leaving_the_window_lets_go_of_a_throw(self):
        self.assertRegex(read("island.js"), r"function clearKeys\(\) \{ if \(fragAim\) fragAimEnd\(false\);")

    def test_turning_the_phone_resets_the_stick(self):
        s = read("island.js")
        self.assertRegex(s, r"orientation: portrait\)\"\)[^\n]*stickOff\(\)")
        self.assertRegex(s, r"stickOff = \(\) => \{[^\n]*touch\.sprint = false")

    def test_quiet_guest_stands_still(self):
        s = read("island-net.js")
        self.assertIn("g.at = performance.now()", s)
        self.assertRegex(s, r"g\.at > INP_OLD\) \{ i\.mx = i\.mz = 0; i\.fire = i\.sprint = i\.revive = false; i\.lean = 0; i\.undraw = true")

    def test_daily_record_is_kept_until_the_server_answers(self):
        s = read("island-daily.js")
        body = s[s.index("async function submit(run)"):]
        self.assertLess(body.index("pend(run.day, run.f"), body.index("await post("))
        retry = s[s.index("async function retryPend"):s.index("async function submit")]
        self.assertLess(retry.index("await post("), retry.index("unpend("))

    def test_sound_wakes_on_every_kind_of_touch(self):
        s = read("island-veh.js")
        for ev in ("pointerup", "touchend", "click"):
            self.assertRegex(s, rf'"{ev}"[^\n]*addEventListener\(ev, unlock')

    def test_back_button_asks_like_the_close_button(self):
        s = (ROOT / "games" / "eightsome" / "game.js").read_text(encoding="utf-8")
        self.assertRegex(s, r"addEventListener\('popstate'[^\n]*x\.onclick\(\)")
        self.assertIn("mark();full(ov)", s)

    def test_english_win_count_comes_before_place(self):
        s = read("island-en.js")
        self.assertLess(s.index('"1위 {n}번"'), s.index('"{n}위 {s}"'))
        self.assertTrue(re.search(r"두발 산탄총\|배 젓는 노", s))


if __name__ == "__main__":
    unittest.main()

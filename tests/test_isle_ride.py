"""에잇섬 탈것 주행감(12/22 BK '서서히 가속되면서 자동차·모터사이클 게임처럼') 점검.
시뮬레이션만 node 로 돌려 가속·브레이크·미끄러짐·누움·친구 화면 어긋남을 숫자로 본다."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

SIM = Path(__file__).resolve().parents[1] / "playground/static/duel-app/island-sim.js"
JS = r"""
const fs=require('fs'),vm=require('vm'),w={};
vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),{window:w,Math,performance:{now:()=>0},console,location:{search:''},navigator:{},localStorage:{getItem(){}},URLSearchParams,setTimeout});
const S=w.ISLE_SIM,out={};
const mk=()=>{const st=S.createMatch({seed:7,mode:'ffa'});return st;};
const st=mk(),W=st.world;let home=null;
for(const r of W.roads)for(const q of r.pts){const sl=S.slopeAt(W,q[0],q[1]);if(S.heightAt(W,q[0],q[1])>1.5&&!S.blockedAt(W,q[0],q[1],6)&&(!home||sl<home.sl))home={x:q[0],z:q[1],sl};}
for(const kind of ['jeep','moto']){
  const v=st.vehicles.find(q=>q.kind===kind),f=st.fighters[0],o={};f.fallT=0;for(const q of st.vehicles)if(q!==v){q.x=q.z=9999;}
  v.seats[0]=0;f.veh=v.id;f.seat=0;
  const put=()=>{v.x=home.x;v.z=home.z;};
  const reset=sp=>{put();Object.assign(v,{v:sp,yaw:0,steer:0,lat:0,th:0,gear:0,brk:0,shT:0,stk:null,nudgeT:0});};
  const go=(mz,mx,hand)=>{Object.assign(f.input,{mz,mx,hand:!!hand,jump:false});v.stk=null;S.driveVehicle(st,v,1/60);put();};
  reset(0);let a1=0;o.t={};for(let i=1;i<=60*16;i++){const p=v.v;go(-1,0);if(i===3)a1=(v.v-p)*60;if(i===60)o.a60=(v.v-p)*60;for(const k of [5,14,20])if(!o.t[k]&&v.v>=k)o.t[k]=i/60;}
  o.a1=a1;o.top=v.v;o.gears=v.gear;
  reset(20);let n=0;while(v.v>0.2&&n<900){go(1,0);n++;}o.brake=n/60;
  reset(18);for(let i=0;i<45;i++)go(-1,-1);o.lat=Math.abs(v.lat);o.lean=S.leanOf(v);o.yaw=v.yaw;S.placeOccupants(st,v);o.side=(f.x-v.x)*Math.cos(v.yaw)-(f.z-v.z)*Math.sin(v.yaw);
  reset(18);for(let i=0;i<45;i++)go(-1,-1,true);o.slide=Math.abs(v.lat);
  reset(18);for(let i=0;i<60*3;i++)go(0,0,true);o.stop=v.v;
  v.seats[0]=-1;f.veh=f.seat=-1;out[kind]=o;
}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class RideTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(SIM)], capture_output=True, text=True, check=True, timeout=60)
        cls.d = json.loads(r.stdout)

    def test_speed_builds_up_gradually(self):
        for k, (lo, hi) in {"jeep": (2.8, 4.2), "moto": (2.0, 3.0)}.items():
            d = self.d[k]
            self.assertLess(d["a1"], d["a60"], k + ": 밟자마자가 아니라 점점 힘이 붙음")
            self.assertTrue(lo < d["t"]["14"] < hi, (k, d["t"]))
            self.assertGreater(d["t"]["20"] - d["t"]["14"], (d["t"]["14"] - d["t"]["5"]) * 0.6, k + ": 빠를수록 더디게")
        self.assertGreater(self.d["moto"]["top"], self.d["jeep"]["top"] + 4)
        self.assertLess(self.d["moto"]["t"]["14"], self.d["jeep"]["t"]["14"])

    def test_brake_and_hold_stop(self):
        for k in ("jeep", "moto"):
            self.assertLess(self.d[k]["brake"], 1.9)
            self.assertAlmostEqual(self.d[k]["stop"], 0, delta=0.2)

    def test_corner_grip_and_slide(self):
        for k in ("jeep", "moto"):
            d = self.d[k]
            self.assertGreater(d["yaw"], 0.2)            # 왼쪽으로 꺾임
            self.assertLess(d["lat"], 2.5)               # 보통은 바퀴가 붙잡음
            self.assertGreater(d["slide"], d["lat"] * 2)  # 멈춤 누르고 꺾으면 미끄러짐

    def test_moto_leans_inside_and_rider_follows(self):
        d = self.d["moto"]
        self.assertTrue(0.15 < d["lean"] <= 0.3, d["lean"])
        self.assertLess(d["side"], -0.18)   # 탄 사람(맞는 자리)도 왼쪽으로 옮겨짐
        self.assertEqual(self.d["jeep"]["lean"], 0)


if __name__ == "__main__":
    unittest.main()

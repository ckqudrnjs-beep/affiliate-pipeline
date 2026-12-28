"""네온 레이드: 창(탭)을 두 개 열어 두어도 산 것·모은 것이 남기(2026-12-28, 몽글숲에서 나온 버그를 다른 게임에도 고친 것).
진짜 raid.js 의 저장 부분만 떼어 가짜 저장소 위에서 돌린다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "playground" / "static" / "js" / "raid.js"

RUN = r"""
const vm=require('vm'),fs=require('fs'),src=fs.readFileSync(process.argv[1],'utf8');
const a=src.indexOf('let raw0 = null;'),b=src.indexOf('\n',src.indexOf('function addGear('));if(a<0||b<a)throw 'raid.js 저장 부분을 못 찾음';
const LS={},out={};
function tab(){const w={localStorage:{getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)}}};vm.createContext(w);
  vm.runInContext("const CLS=['knight','fairy','mage','archer','voodoo'],CL={},PET_NEED=[0,1,5,10],clamp=(v,a,b)=>v<a?a:v>b?b:v;"+src.slice(a,b)+';this.R={SV,sync,save,addGear}',w);return w.R}
const now=()=>JSON.parse(LS.raid_save);
// 한 창에서 산 것(골드·겉모습)과 다른 창에서 주운 장비·경험치가 둘 다 남는다
LS.raid_save=JSON.stringify({v:1,mats:{jelly:2,stone:3,gold:5000}});
let A=tab(),B=tab();
A.sync();A.SV.mats.gold-=1200;A.SV.sk.own.c_gold=1;A.save();
B.SV.dex.m.bat=4;                         // 판 도중 잡은 수(아직 저장 전)
B.sync();const q=B.addGear('w',2,1);B.save();
B.sync();B.SV.mats.gold+=300;B.save();
A.sync();A.SV.pet.k='kong';A.save();
let s=now();out.both=[s.mats.gold,s.sk.own.c_gold,s.gear.length,s.eq.w===q.id,s.pet.k,s.dex.m.bat,s.mats.stone];
// 두 창에서 하나씩 주운 장비의 번호가 겹치지 않는다
A.sync();A.addGear('a',1,1);A.save();B.sync();B.addGear('r',1,1);B.save();s=now();out.ids=new Set(s.gear.map(g=>g.id)).size+'/'+s.gear.length;
// 깨진 저장은 새로 시작하고, 열어 둔 창은 들고 있던 것을 지킨다
LS.raid_save='{"v":1,"mats":';A.sync();out.keep=A.SV.mats.gold;A.save();out.back=now().mats.gold;
for(const x of ['"abc"','[]','7','null','{']){LS.raid_save=x;const t=tab();t.sync();t.SV.mats.gold+=5;t.save();out['b'+x]=now().mats&&now().mats.gold}
console.log(JSON.stringify(out));
"""


class RaidSave(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_two_windows_keep_everything(self):
        r = subprocess.run(["node", "-e", RUN, str(SRC)], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-900:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["both"], [4100, 1, 1, True, "kong", 4, 3], "두 창에서 한 일이 모두 남는다")
        self.assertEqual(o["ids"], "3/3")
        self.assertEqual([o["keep"], o["back"]], [4100, 4100])
        for k in ('b"abc"', "b[]", "b7", "bnull", "b{"):
            self.assertEqual(o[k], 5, k)

    def test_every_save_accepts_the_other_window_first(self):
        lines = SRC.read_text(encoding="utf-8").splitlines()
        spots = [i for i, s in enumerate(lines) if re.search(r"(?<![.\w])save\(\)", s) and "function save()" not in s and not s.lstrip().startswith("//")]
        self.assertGreater(len(spots), 12)
        for i in spots:
            near = "\n".join(lines[max(0, i - 24):i + 1])
            before = near[:near.rfind("save()")]
            self.assertIn("sync();", before, f"raid.js {i + 1}번째 줄: save() 앞에 sync() 가 없음")


if __name__ == "__main__":
    unittest.main()

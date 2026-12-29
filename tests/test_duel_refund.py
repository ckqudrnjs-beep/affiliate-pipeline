"""내린 네온 듀얼 꾸미기 값 돌려주기(BK 2026-12-26 카드). 산 것만, 하나에 한 번, 코인 상한을 넘기지 않고, 못 준 것은 다음에 마저 준다."""
import importlib.util
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("pg_build_refund", ROOT / "playground" / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)

PRE = """
const LS={};globalThis.localStorage={getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)}};
const el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}});
globalThis.window=globalThis;globalThis.location={pathname:"/",origin:""};globalThis.addEventListener=()=>{};globalThis.dispatchEvent=()=>{};
globalThis.document={readyState:"loading",body:el(),createElement:el,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
"""
RUN = """
const set=o=>localStorage.setItem("nr_bonus",JSON.stringify(o)),get=()=>JSON.parse(localStorage.getItem("nr_bonus"));
const all=Object.fromEntries(DBACK.map(([k])=>["g:duel:"+k,1])),sum=DBACK.reduce((a,b)=>a+b[1],0),out={sum};Bonus.toast=()=>{};
set({coins:3,own:{"g:duel:xh:gold":1,"g:duel:tr:lime":1,"g:dodge:ch:ufo":1}});out.a=[Bonus.duelBack(),Bonus.duelBack(),get().coins,Object.keys(get().own).length];
set({coins:7,own:{"g:dodge:ch:ufo":1}});out.none=[Bonus.duelBack(),get().coins];
set({coins:190,own:all});let paid=0,n=0;for(;n<40;n++){const g=Bonus.duelBack(),b=get();paid+=g;if(b.coins>199)out.over=1;b.coins=0;set(b);if(!g&&n)break}
out.full=paid;
// 두 기기가 서로 모르고 각각 환불받은 뒤 합침: 한 번 치만. 한쪽만 받았으면 그대로. 그 사이 다른 기기에서 번 코인 2개는 남음
const base={coins:10,days:1,streak:1,own:{"g:duel:xh:gold":1,"g:duel:tr:lime":1},ach:{}},one=x=>{set(Object.assign({},base,x));Bonus.duelBack();return get()};
out.two=[Profile.mergeAll(one({}),one({}),base).coins,Profile.mergeAll(one({}),one({coins:12}),base).coins,Profile.mergeAll(one({}),base,base).coins,Profile.mergeAll(base,one({}),base).coins];
// 다른 기기에서 코인이 늘어 합치면 상한을 넘는 때: 넘는 환불은 물렀다가 코인을 쓴 뒤 마저 받음(모두 합쳐 398)
{const B0={coins:100,days:1,streak:1,own:all,ach:{}},Sv=Object.assign({},B0,{coins:190});set(B0);Bonus.duelBack();const m=Profile.mergeAll(get(),Sv,B0);let got=m.coins-190;m.coins=0;set(m);for(let k=0;k<40;k++){const g=Bonus.duelBack();got+=g;const b=get();b.coins=0;set(b);if(!g)break}out.late=[m.coins<=199,got]}console.log(JSON.stringify(out));process.exit(0);
"""


class DuelRefund(unittest.TestCase):
    def test_price_list_kept(self):
        self.assertEqual(len(pg.DUEL_BACK), 43)
        self.assertEqual(sum(p for _, p in pg.DUEL_BACK), 398)
        self.assertEqual(len({k for k, _ in pg.DUEL_BACK}), 43)

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_once_and_capped(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + RUN], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["a"], [17, 0, 20, 3])
        self.assertEqual(o["none"], [0, 7])
        self.assertEqual(o["full"], o["sum"])
        self.assertNotIn("over", o)
        self.assertEqual(o["late"], [True, o["sum"]])
        self.assertEqual(o["two"], [27, 29, 27, 27])


if __name__ == "__main__":
    unittest.main()

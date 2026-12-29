"""할머니 텃밭: 저녁은 장면 둘까지, 못 본 장면은 다음 날 낮으로 한 번만, 장날 전에는 빠짐 없이."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = ROOT / "playground/shelf/teotbat/js"

SIM = r"""
const fs=require('fs'),Q=require(%(story)s),src=fs.readFileSync(%(game)s,'utf8');
const a=src.indexOf('const EVE={'),b=src.indexOf('// 마치기 전에 꼭 볼 장면');
const MARKET=d=>d%%5===3,ST=()=>Q;let S;
const {nx}=new Function('MARKET','ST','getS',src.slice(a,b).replace(/\bS\b(?!\w)/g,'getS()')+';return {nx}')(MARKET,ST,()=>S);
const out=[];
for(let run=0;run<60;run++){
 S=Q.fresh();let r=run+1;const rnd=n=>{r=(r*1103515245+12345)&0x7fffffff;return r%%n};
 const play=(s,late)=>{const p=s.steps[s.steps.length-1];
  if(p&&p.k==='pick')S=Q.choose(S,s.id,p.ui==='multi'?[1,2,3]:run<3?Math.min(p.opts.length,run+1):1+rnd(p.opts.length)).S;S=Q.finish(S,s.id).S;return s.id};
 for(;;){const d=S.day,rec={run,d,eve:[],kept:[],mkt:[]},D=Q._.BY;let s;
  rec.carried=S.due.filter(x=>x[0]<=d&&Q._.NO[x[1]].d<d).map(x=>Q._.NO[x[1]].id);
  if(MARKET(d)){for(const c of [{slot:'morning'},{slot:'mk0'},...((Q.market(S)||{}).on||[]).map(on=>({slot:'mk1',on})),{slot:'mk2'}])while(s=Q.next(S,c))rec.mkt.push(play(s));
   while(s=Q.next(S,{slot:'night'}))rec.eve.push(play(s))}
  else{while(s=nx({slot:'morning'},k=>k!=='K'))play(s);
   while(s=nx({slot:'day',f:1,at:'kitchen'},k=>k==='D'||k==='K'))rec.kept.push(play(s));   // 밭일부터 끝내고 꼭 볼 것만
   while(s=nx({slot:'eve'},k=>k!=='C'))rec.eve.push(play(s));while(s=nx({slot:'night'},k=>k!=='C'))rec.eve.push(play(s))}
  rec.left=Q._.SC.filter(e=>e.d===d&&e.must&&!S.ev.sc.includes(e.n)&&(!e.due||S.due.some(x=>x[1]===e.n))).map(e=>e.id);
  out.push(rec);const n=Q.nextDay(S);if(n.end)break;S=n.S}}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Evening(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        code = SIM % {"story": json.dumps(str(JS / "teotbat-story.js")), "game": json.dumps(str(JS / "teotbat.js"))}
        r = subprocess.run(["node", "-e", code], capture_output=True, text=True, timeout=60)
        assert r.returncode == 0, r.stderr[-1500:]
        cls.days = json.loads(r.stdout)

    def test_evening_has_at_most_two_scenes(self):
        days = self.days
        assert {d["d"] for d in days} == set(range(1, 25))
        for d in days:
            assert len(d["eve"]) <= 2, d


    def test_nothing_is_left_before_market_day(self):
        days = self.days
        for d in days:
            if d["d"] % 5 == 3:
                assert d["carried"] == [], d


    def test_carry_only_once(self):
        days = self.days
        for d in days:
            for i in d["left"]:
                assert int(re.match(r"d(\d+)_", i)[1]) == d["d"]
            for i in d["carried"]:
                assert int(re.match(r"d(\d+)_", i)[1]) == d["d"] - 1, d
                assert i in d["kept"], d


    def test_carried_scenes_are_known(self):
        days = self.days
        carried = {i for d in days for i in d["carried"]}
        assert "d5_egg" in carried and "d11_nose" in carried and "d16_friends" in carried


if __name__ == "__main__":
    unittest.main()

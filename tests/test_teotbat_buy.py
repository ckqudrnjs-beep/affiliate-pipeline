"""할머니 텃밭 동전 쓸 곳(3회차 1번): 값·한 번만 사기·저장 칸이 어느 기기에서도 남는지, 그리고 시험관 저장 지적 둘(모르는 작물·막힌 저장)."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = ROOT / "playground/shelf/teotbat/js"
SRC = (JS / "teotbat.js").read_text(encoding="utf-8")

BUY = r"""
const B=require(process.argv[1]),o={};
o.big=B.BIG.map(x=>x.id);o.food=B.FOOD.map(x=>x.id);
const S={day:7,coins:50};o.early=B.buy(S,'bench');S.day=8;o.lampEarly=B.buy(S,'lamp');
o.ok=[B.buy(S,'bench'),S.coins,S.buy.bench];o.twice=[B.buy(S,'bench'),S.coins];
S.coins=3;o.poor=[B.buy(S,'seat'),S.coins,B.has(S,'seat')];
B.hold(S,'seat');o.hold=S.buy.hold;S.coins=99;B.buy(S,'seat');o.unhold=S.buy.hold;
o.foodDays=[17,18,22,23].map(d=>B.foods({day:d}).length);S.day=22;S.coins=3;o.tofu=[B.buy(S,'tofu'),S.coins,B.left(S).map(x=>x.id)];
o.valid=[undefined,{},S.buy,{hold:'lamp'}].map(B.valid);o.bad=[null,[],1,{bench:0},{bench:25},{bench:'8'},{zz:3},{hold:'tofu'},{lamp:1.5}].map(B.valid);
o.lines=Object.values(B.LINES).flat();console.log(JSON.stringify(o));
"""

GOAL = r"""
const B=require(process.argv[1]),o={},g=S=>{const q=B.goal(S);return q?[q.id,q.f]:null};
o.early=g({day:7,coins:9});const S={day:9,coins:7,buy:{}};o.auto=g(S);o.held=g({day:9,coins:7,buy:{hold:'seat'}});o.full=g({day:9,coins:99,buy:{}});o.keys=Object.keys(S).sort();
o.done=g({day:10,coins:5,buy:{bench:8,seat:9}});
o.tomMissing=[];for(let d=1;d<=23;d++)if(!B.tom(d))o.tomMissing.push(d);o.findMissing=[];for(let d=10;d<=22;d++)if(!B.find(d))o.findMissing.push(d);
o.texts=[];for(let d=1;d<=24;d++){if(B.tom(d))o.texts.push(B.tom(d));if(B.find(d))o.texts.push(B.find(d).t)}o.texts.push(...Object.values(B.WHY));for(const f of [0,.4,.7,1])o.texts.push(B.goalSay({n:'긴 의자',f}));
console.log(JSON.stringify(o));
"""

GAME = r"""
const fs=require('fs'),store={};let block=false;
global.localStorage={getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{if(block)throw new Error('QuotaExceededError');store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.window=global;global.addEventListener=()=>{};global.document={addEventListener(){}};global.location={hash:''};
global.matchMedia=()=>({matches:false});global.dispatchEvent=()=>{};global.Event=function(){};
window.TBArt={P:{},PEOPLE:{},MAG:{},CROP:{},BUNDLE:{},ICON:{},TILE:{},SND:{},hash:()=>0};
eval(fs.readFileSync(process.argv[1],'utf8'));eval(fs.readFileSync(process.argv[2],'utf8'));
const T=window.TeotbatGame._test,o={},mk=f=>{const s=T.fresh();s.day=12;f(s);return s},load=s=>{for(const k in store)delete store[k];store.tb_save_v2=JSON.stringify(s);store.tb_bak_v2=JSON.stringify(mk(b=>{b.day=11}));const r=T.loadSave();return [r.s.day,r.why||'']};
o.buy=T.valid(mk(s=>{s.buy={bench:8,hold:'lamp'}}));o.bad=[{bench:99},[],{hold:'x'}].map(b=>T.valid(mk(s=>{s.buy=b})));
o.ser=T.parse(T.ser(mk(s=>{s.buy={bench:8,hold:'lamp'}}))).buy;
// (가) 모르는 작물, ng 없음: 열리고, 그 칸만 고쳐지고, 나머지는 그대로
o.crop=load(mk(s=>{s.coins=17;Object.assign(s.plots[3],{s:2,c:'banana',g:1})}));const g=T.loadSave().s;o.cropFix=[g.plots[3].s,g.plots[3].c,g.coins,T.valid(g)];
o.ng=load(mk(s=>{delete s.ng}));o.ngFix=T.loadSave().s.ng;o.ng2=load(mk(s=>{s.ng=[1,'x']}));
o.rawBad=[T.valid(mk(s=>{Object.assign(s.plots[3],{s:2,c:'banana'})})),T.valid(mk(s=>{delete s.ng}))];
console.log(JSON.stringify(o));
"""

SERVER = r"""
const m=await import(process.argv[1]);const p=()=>Array.from({length:18},()=>({s:0,g:0,c:''}));
const f=o=>JSON.stringify({v:2,plots:p(),inv:{},coins:0,scene:'field',pick:{},rel:{},cook:{},seat:{},memo:[],due:[],sign:0,day:12,...o}),c=(s,p)=>({v:2,p,t:5,s});
const good=f({buy:{bench:8,hold:'lamp'}}),old=f({day:11});
console.log(JSON.stringify({clean:m.cleanTb(c(good,12005)).s===good,merge:[m.mergeTb(c(good,12005),c(old,11005)).s===good,m.mergeTb(c(old,11005),c(good,12005)).s===good],bad:[[],3,null].map(b=>m.cleanTb(c(f({buy:b}),1))===undefined)}));
"""


def node(code, *args, module=False):
    r = subprocess.run(["node", "--no-warnings", *(["--input-type=module"] if module else []), "-e", code, *map(str, args)], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr[-1500:]
    return json.loads(r.stdout.strip().splitlines()[-1])


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Buy(unittest.TestCase):
    def test_buy_rules(self):
        o = node(BUY, JS / "teotbat-buy.js")
        assert o["big"] == ["bench", "lamp", "seat"] and o["food"] == ["tofu", "oil", "tteok"]
        assert not o["early"] and not o["lampEarly"], "아직 안 걸린 것은 살 수 없음"
        assert o["ok"] == [True, 36, 8] and o["twice"] == [False, 36], "한 번만 삼"
        assert o["poor"] == [False, 3, False], "모자라면 아무 일도 없음"
        assert o["hold"] == "seat" and o.get("unhold") is None
        assert o["foodDays"] == [0, 3, 3, 0] and o["tofu"] == [True, 0, ["oil", "tteok"]]
        assert o["valid"] == [True] * 4 and o["bad"] == [False] * 9


    def test_goal_from_saved_fields_and_daily_lines(self):
        """모으는 목표(공책 주머니)는 저장된 칸(day·coins·buy)에서만 셈하고, 밤 공책 '내일 볼 것'·밭의 작은 발견이 날마다 있고 숫자·재촉이 없다."""
        o = node(GOAL, JS / "teotbat-buy.js")
        assert o["early"] is None, "가게에 큰 것이 걸리기 전에는 목표가 없음"
        assert o["auto"] == ["bench", 0.5] and o["held"][0] == "seat", "맡아 둔 것이 먼저, 없으면 가장 가까운 것"
        assert o["full"] == ["bench", 1] and o["done"] is None and o["keys"] == ["buy", "coins", "day"], "저장 칸을 새로 만들지 않음"
        assert o["tomMissing"] == [] and o["findMissing"] == [], (o["tomMissing"], o["findMissing"])
        for t in o["texts"]:
            assert not re.search(r"\d|동전|서둘|빨리|놓치|늦으면|못 사", t), t

    def test_no_price_or_numbers_outside_shop(self):
        for t in node(BUY, JS / "teotbat-buy.js")["lines"]:
            assert not re.search(r"\d|동전|비싸|싸게|못 사", t), t


    def test_game_save_keeps_buy_and_mends(self):
        o = node(GAME, JS / "teotbat-buy.js", JS / "teotbat.js")
        assert o["buy"] and o["bad"] == [False] * 3 and o["ser"] == {"bench": 8, "hold": "lamp"}
        assert o["crop"][0] == 12 and o["cropFix"] == [1, "", 17, True], "모르는 작물 한 칸 때문에 하루를 잃으면 안 됨"
        assert o["ng"][0] == 12 and o["ngFix"] == [1, 1, 1] and o["ng2"][0] == 12
        assert o["rawBad"] == [False, False]


    def test_server_keeps_buy(self):
        o = node(SERVER, (ROOT / "playground/functions/api/profile.js").as_uri(), module=True)
        assert o == {"clean": True, "merge": [True, True], "bad": [True] * 3}


    def test_blocked_storage_is_told_once(self):
        assert "if(!noSv)noSv=1" in SRC and "noSv===1&&S.scene!=='title'){noSv=2" in SRC
        assert "이 기기에 저장이 안 되고 있어요" in SRC and "다시 시도" in SRC


if __name__ == "__main__":
    unittest.main()

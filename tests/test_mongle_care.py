"""몽글숲 아지트: 오늘 돌보기 도장·보상, 두 번 눌러도 값은 한 번, 창 두 개로 열어도 산 것이 남기
(2026-12-28 버그 찾기 검수에서 나온 네 가지. 셋은 그전부터 사이트에 있던 것), 2027년 계절 옷과 화분. 기록 docs/MONGLE.md.
진짜 게임 코드(mongle-art.js, mongle.js)를 가짜 브라우저 위에서 돌린다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"
JS = PG / "static" / "js"

RIG = r"""
const fs=require('fs'),vm=require('vm'),[ART,GAME,...SKIN]=process.argv.slice(1).map(f=>fs.readFileSync(f,'utf8'));
const LS={};let NOW=Date.parse('2026-12-28T12:00:00+09:00'),coins=60;
// 그림판: 그리기는 모두 아무 일도 안 하고, 자리는 그대로(변환 없음)
const g2=()=>{const s={};return new Proxy({},{set:(t,k,v)=>{s[k]=v;return true},get:(t,k)=>k in s?s[k]:k==='measureText'?x=>({width:String(x).length*8}):k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{}})};
const el=()=>{const L={};return {style:{},dataset:{},hidden:false,width:390,height:844,appendChild(){},getContext:g2,addEventListener:(k,f)=>{L[k]=f},fire:(k,x,y)=>L[k]({preventDefault(){},clientX:x,clientY:y}),getBoundingClientRect:()=>({left:0,top:0,width:390,height:844})}};
function tab(){ // 창 하나. 저장(localStorage)과 코인은 창끼리 같이 쓴다
  const made=[],doc={hidden:false,documentElement:el(),body:el(),head:el(),createElement:()=>{const e=el();made.push(e);return e},querySelector:()=>null,addEventListener(){}};
  class D extends Date{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}}
  const w={document:doc,location:{hash:'#mgdebug'},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance:{now:()=>NOW},setTimeout(){},Image:class{},Date:D,console,localStorage:{getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}}};
  w.window=w;vm.createContext(w);vm.runInContext(ART,w);vm.runInContext(GAME,w);for(const s of SKIN)vm.runInContext(s,w);
  w.MongleGame.boot({bonus:{coins:()=>coins,state:()=>({own:{}}),spend:n=>coins<n?false:(coins-=n,true)}}).open();
  const cv=made.find(e=>e.fire&&e.getContext&&made.indexOf(e)>0&&(()=>{try{e.fire('pointercancel');return 1}catch(x){return 0}})()),m=w.__mg;
  return {m,sv:()=>JSON.parse(LS.mg_save_v1),tap:(x,y)=>cv.fire('pointerdown',x,y),run:s=>{for(let i=0;i<s*60;i++){NOW+=1000/60;m.frame()}}};
}
const put=o=>{coins=60;LS.mg_save_v1=JSON.stringify(Object.assign({v:1,born:1,lv:6,xp:0,full:80,mood:80,ts:NOW,acorn:500,free1:1,inv:{honey:1,herb:1,berry:1,mush:0,star:0}},o))};
"""

RUN = RIG + r"""
const day='2026-12-28',care=o=>Object.assign({d:day,pat:0,feed:0,walk:0,cook:0,deco:0,done:0},o),out={};
// 1) 돌보기 다섯 가지: 무엇을 마지막에 해도 도장·도토리 50, 도장이 사라진 뒤 경험치 30
put({care:care({feed:1,walk:1,cook:1,deco:1})});let t=tab();t.run(.1);t.m.pat();let v=t.sv();out.patLast=[v.care.done,v.acorn,t.m.st().stamp>=0];t.run(6);v=t.sv();out.patAfter=[t.m.st().stamp,v.xp];
put({care:care({pat:3,walk:1,cook:1,deco:1})});t=tab();t.run(.1);t.m.feed();v=t.sv();out.feedLast=[v.care.done,v.acorn,t.m.st().stamp>=0];t.run(6);out.feedAfter=[t.m.st().stamp,t.sv().xp];
// 도장이 떠 있을 때 닫고 새로 열어도 경험치를 받는다
put({care:care({feed:1,walk:1,cook:1,deco:1})});t=tab();t.run(.1);t.m.pat();t=tab();t.run(.5);t.run(1);out.reload=[t.sv().xp,t.sv().acorn];
// 산책 다녀온 창을 띄운 채 새로 열어도 경험치를 받는다
put({walk:{c:0,s:0,e:1,bonus:0,card:0,low:0}});t=tab();t.run(.1);t.m.claimWalk();out.walk=[t.m.st().modal,t.sv().xp];t=tab();t.run(.5);out.walkAfter=t.sv().xp>0;
// 2) 한 장면 안에 두 번 눌러도 값은 한 번
put({});t=tab();t.m.tab('grow');t.run(.1);t.tap(150,500);t.tap(160,505);out.color=[60-coins,t.sv().pal];
t.tap(80,655);t.tap(90,660);v=t.sv();out.wear=[500-v.acorn,v.wearOn.scarf];
put({inv:{honey:1,herb:1,berry:0,mush:0,star:0}});t=tab();t.m.tab('cook');t.run(.1);t.tap(57,535);t.tap(60,540);t.run(.1);t.tap(240,687);t.run(2);v=t.sv();out.cook=[v.cooks,v.inv.honey];
// 3) 창 두 개: 한쪽에서 산 것이 다른 쪽을 만져도 남는다
put({});const A=tab(),B=tab();A.run(.1);B.run(.1);A.m.tab('grow');A.run(.1);A.tap(150,500);A.tap(80,655);A.tap(320,352);const a=A.sv();B.tap(212,590);v=B.sv();out.pats=v.pats;out.tabs=[v.palOwn.peach,v.wear.scarf,v.acorn===a.acorn,coins];
console.log(JSON.stringify(out));
"""

# 계절 옷과 화분 자리 소품(2027년 5/17, 7/26, 10/18, 11/29): 목록·자리·두 번 누르기·하는 짓
SEASON = RIG + r"""
const out={},open=(d,o)=>{NOW=Date.parse(d+'T12:00:00+09:00');put(o||{});const t=tab();t.run(.1);return t},list=(d,o)=>open(d,o).m.list();
out.before=list('2027-05-16');out.may=list('2027-05-17');out.dec=list('2027-12-27');out.gift=list('2027-01-01',{wear:{duck:1},decoOwn:{'pot:tree':1}});
// 옛 저장(화분 칸이 없음)·모르는 화분·안 산 화분은 초록 화분, 산 화분은 그 화분
const pot=(p,o)=>list('2027-12-27',Object.assign({deco:Object.assign({wall:'peach',curtain:'pink',rug:'mint',cushion:'pink'},p&&{pot:p})},o)).potK;
out.pot=[pot(),pot('zzz'),pot('tree'),pot('tree',{decoOwn:{'pot:tree':1}})];
// 머리 하나 + 몸 하나. 성장 탭 옷 칸: 가운데 x 67·152·238·323, 넘기기 단추 (348, 593)
const all={scarf:1,hat:1,hanbok:1,berry:1,duck:1,acorn:1,deer:1};let t=open('2027-12-27',{wear:all});t.m.tab('grow');t.run(.1);
const tp=(x,y)=>{t.tap(x,y);t.run(.2);return t.m.list().on.join('+')};out.slot=[tp(152,655),tp(67,655),tp(323,655),tp(348,593),tp(67,655),tp(238,655),tp(238,655)];
// 화분을 두 손가락으로 눌러도 값은 한 번(딸기 화분 110)
t=open('2027-05-18');t.m.modal({k:'deco',t:0});t.run(.6);t.tap(327,207);t.run(.1);t.tap(270,280);t.tap(275,284);let v=t.sv();out.buy=[500-v.acorn,v.deco.pot,t.m.list().potK];
// 하는 짓: 옷마다, 몸이 다른 다섯 모습마다, 낮과 밤에 끝까지 돌아도 멈추지 않는다. 다른 탭에서도 그려진다
let n=0;for(const [lv,branch] of [[3,''],[8,''],[12,'heart'],[12,'power'],[12,'wise']])for(const k of ['hanbok','berry','duck','acorn','deer'])for(const h of lv===8?['T12:00','T21:00']:['T12:00']){
  NOW=Date.parse('2027-12-24'+h+':00+09:00');put({lv,branch,wear:all,wearOn:{[k]:true,[k==='duck'||k==='hanbok'?'deer':'duck']:true},decoOwn:{'pot:berry':1,'pot:fan':1,'pot:maple':1,'pot:tree':1},deco:{pot:['berry','fan','maple','tree'][n%4]}});
  t=tab();t.run(.1);t.m.act(k);t.run(2.3);for(const q of ['walk','cook','dex','grow']){t.m.tab(q);t.run(.05)}t.m.act(k);t.run(2.3);n++}
out.acts=n;console.log(JSON.stringify(out));
"""


class MongleCare(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_care_stamp_buying_and_two_windows(self):
        r = subprocess.run(["node", "-e", RUN, str(JS / "mongle-art.js"), str(JS / "mongle.js")], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr[-1200:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["patLast"], [1, 550, True], "쓰다듬기를 마지막에 해도 완료 도장과 도토리 50")
        self.assertEqual(o["patAfter"], [-1, 32], "도장은 4.4초 뒤 사라지고 경험치 30(쓰다듬기 2 따로)")
        self.assertEqual(o["feedLast"], [1, 545, True])
        self.assertEqual(o["feedAfter"], [-1, 35])
        self.assertEqual(o["reload"], [32, 550], "도장 도중에 닫아도 경험치를 잃지 않는다")
        self.assertEqual(o["walk"], ["back", 0])
        self.assertTrue(o["walkAfter"], "산책 창을 띄운 채 닫아도 경험치를 잃지 않는다")
        self.assertEqual(o["color"], [3, "peach"], "색을 두 손가락으로 눌러도 코인은 한 번만")
        self.assertEqual(o["wear"], [80, True], "옷을 두 손가락으로 눌러도 도토리는 한 번만, 산 옷은 입은 채")
        self.assertEqual(o["cook"], [1, 0], "재료가 0개 아래로 내려가지 않는다")
        self.assertEqual(o["pats"], 1, "다른 창에서 쓰다듬은 것도 저장된다")
        self.assertEqual(o["tabs"], [1, 1, True, 56], "창 두 개로 열어도 산 것이 남는다")

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_season_clothes_and_pots(self):
        skins = sorted(map(str, (JS / "skin").glob("mongle-pot-*.js")))
        self.assertEqual(len(skins), 4)
        r = subprocess.run(["node", "-e", SEASON, str(JS / "mongle-art.js"), str(JS / "mongle.js"), *skins], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr[-1200:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual((o["before"]["w"], o["before"]["pot"]), (["scarf", "hat", "hanbok"], ["plant"]), "여는 날 전에는 안 보인다")
        self.assertEqual((o["may"]["w"], o["may"]["pot"]), (["berry", "scarf", "hat", "hanbok"], ["plant", "berry"]), "여는 날부터 새 옷이 맨 앞")
        self.assertEqual((sorted(o["dec"]["w"]), o["dec"]["pot"]), (sorted(["scarf", "hat", "hanbok", "berry", "duck", "acorn", "deer"]), ["plant", "berry", "fan", "maple", "tree"]))
        self.assertIn("duck", o["gift"]["w"], "미리 받은 것은 여는 날 전에도 보인다")
        self.assertEqual(o["gift"]["pot"], ["plant", "tree"])
        self.assertEqual(o["pot"], ["plant", "plant", "plant", "tree"])
        self.assertEqual(o["slot"], ["hat", "scarf+hat", "scarf+berry", "scarf+berry", "berry+duck", "duck+deer", "duck"], "머리 하나, 몸 하나")
        self.assertEqual(o["buy"], [110, "berry", "berry"], "화분도 값은 한 번만, 산 것이 바로 놓인다")
        self.assertEqual(o["acts"], 30)


# 줄 주석(//) 끝에 코드가 붙으면 그 코드는 영영 돌지 않는다(도장이 안 사라지던 까닭)
SWALLOWED = re.compile(r"\b(?:if|for|while) ?\([^가-힣]*?\) ?\{ [^가-힣]*?;")


class SwallowedCode(unittest.TestCase):
    def test_no_code_behind_a_line_comment(self):
        bad = []
        files = [p for p in list(JS.glob("*.js")) + list((PG / "games").glob("*/game.js")) if not p.name.endswith(".min.js")]
        self.assertGreater(len(files), 30)
        for p in files:
            for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
                for m in re.finditer(r"(?<![:'\"`\\/])//(?!/)", line):
                    if SWALLOWED.search(line, m.end()):
                        bad.append(f"{p.relative_to(PG)}:{n} {line[m.start():m.start() + 120]}")
                        break
        self.assertEqual(bad, [])


if __name__ == "__main__":
    unittest.main()

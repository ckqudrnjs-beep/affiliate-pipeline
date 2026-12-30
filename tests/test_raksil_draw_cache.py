"""5락실 게임의 '그려 둔 그림' 창고와 장면 시간(2026-12-28 시험관 지적을 고친 것).
게임을 가볍게 하려고 그림을 한 번만 그려 두고 쓰는데, 비우거나 화면 크기가 바뀔 때 네 가지가 틀어졌다.
게임 코드에서 그 부분만 떼어 가짜 캔버스 위에서 돌린다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"


def src(path):
    return (PG / path).read_text(encoding="utf-8")


def cut(text, start, end):
    """start 로 시작하는 줄부터 end 로 시작하는 줄 앞까지."""
    a = text.index("\n" + start) + 1
    return text[a:text.index("\n" + end, a)]


def node(code, *parts):
    r = subprocess.run(["node", "-e", code], input=json.dumps(parts), capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise AssertionError(r.stderr[-1500:])
    return json.loads(r.stdout)


# 가짜 캔버스: 무엇으로 채웠는지(tag)와 옮겨 그린 비율만 기억한다
FAKE = r"""
const vm=require('vm'),P=JSON.parse(require('fs').readFileSync(0,'utf8'));let made=[];
const mk=()=>{const c={width:0,height:0,tag:'',bend:1,getContext:()=>new Proxy({},{get:(o,k)=>k==='real'?()=>{c.tag='진짜'}:k==='drawImage'?(s,...a)=>{if(a.length===8){const r=(a[6]/a[2])/(a[7]/a[3]);c.bend=Math.max(c.bend,r,1/r)}else if(a.length===4){const r=(a[2]/s.width)/(a[3]/s.height);c.bend=Math.max(c.bend,r,1/r)}c.tag=c.tag||'옮김'}:k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})};made.push(c);return c};
const live=()=>made.filter(c=>c.width>0).length;
"""

RUNNER = FAKE + r"""
let now=0,on=false;const w={cab:{classList:{contains:()=>on}},performance:{now:()=>now},document:{createElement:mk},Math};vm.createContext(w);
vm.runInContext('let T=10,DPR=2,W=358,H=201;'+P[0]+';this.size=(a,b)=>{W=a;H=b;T=b/12};this.frame=()=>{HP=0;HN=1;if(HT&&performance.now()-HT>2000){HO={};HT=0}};this.wait=()=>HP;this.old=()=>Object.keys(HO).length;this.hk=(id,a,b,f,s)=>hkc(id,a,b,f,s)',w);
const IDS=['산','숲','집'],size=()=>{const [a,b]=w._s;return [a*1.4,b*.45]},real=g=>g.real();
const set=(a,b)=>{w._s=[a,b];w.size(a,b)},draw=()=>IDS.map(i=>{const [a,b]=size();return w.hk(i,a,b,real)}),tags=q=>q.map(c=>c.tag+(c._t?'*':'')).join(' '),out={};
// 첫 화면은 멈춘 그림 한 장이라 바로 제대로 그린다
set(358,201);out.title=tags(draw());
// 시작하면 세로 전체 화면: 옛 그림을 잠깐 쓰되 찌그러뜨리지 않고, 크기가 0.15초 그대로면 한 장면에 하나씩 제대로 그린다
on=true;set(390,844);w.frame();let q=draw();out.start=tags(q);out.bend=Math.max(...q.map(c=>c.bend));out.waiting=w.wait()>0;
now+=50;w.frame();out.soon=tags(draw());now+=150;out.steps=[];for(let k=0;k<4;k++){w.frame();out.steps.push(tags(draw()));now+=16}w.frame();draw();out.done=w.wait();
// 돌리면 가로: 더 넓어진 그림도 찌그러지지 않는다
set(844,390);w.frame();q=draw();out.turn=Math.max(...q.map(c=>c.bend));out.turnTags=tags(q);
// 다른 그림을 재료로 쓰는 그림은 재료까지 제대로 그린 것으로 만든다(잠깐 쓰는 것으로 만들면 흐린 채로 굳는다)
now+=200;w.frame();let inner='';w.hk('마을',100,50,g=>{inner=w.hk('산',...size(),real).tag;g.real()});out.inner=inner;
// 2초 뒤에는 옛 그림을 놓아준다
now+=2100;w.frame();out.old=w.old();
// 나가면 다시 바로 그린다
on=false;set(358,201);out.exit=tags(draw());
console.log(JSON.stringify(out));
"""

TOWER = FAKE + r"""
const w={document:{createElement:mk},Math,Map};vm.createContext(w);
vm.runInContext('let W=1920,H=1080,S0=2,S=2,dpr=1,cx={drawImage(){}};'+P[0]+';this.size=a=>{W=a};this.strip=(i,h)=>wide(i,h,()=>{});this.n=()=>Object.keys(PIC.m).length',w);
const lay=()=>['v0','v1','땅'].map(i=>w.strip(i,40).width);const a=lay(),n=w.n(),c0=live();
for(let x=1910;x>=1300;x-=10){w.size(x);lay()}for(let x=1310;x<=1920;x+=10){w.size(x);lay()}
console.log(JSON.stringify({same:JSON.stringify(a)===JSON.stringify(lay()),n0:n,n1:w.n(),live0:c0,live1:live(),empty:lay().some(v=>!v)}));
"""

CANDY = FAKE + r"""
const w={document:{createElement:mk},Math,Set};vm.createContext(w);const mkS=(r)=>{const c=mk();c.width=c.height=r*2;return c};w.mk=mkS;
vm.runInContext(`let D='marble',S=4,dpr=1,sprKey='',spr={},gls={},rims=null,ORB=null,NEB={},LOWQ=false,tm=0,OWD=null;const OWN={},LEGF=6,RAD=[2,3,4,5,6,7,8,9,10,11,12],design=()=>D,drawPiece=()=>{},drawGloss=()=>{},rim=()=>{},bumps=()=>{},twk=()=>{},rimOn=()=>{};`+P[1]+P[0]+`;this.wear=d=>{D=d;sprKey='';sprites()};this.pic=b=>{fno++;bud=99;return pcOf(b)}`,w);
const B=[0,3,3,10].map((t,i)=>({t,a:i})),out={};const all=()=>B.map(b=>w.pic(b).width);
// 배경이나 소리만 바꿔도 상점은 '다시 그려'라고 부른다: 모양이 그대로여도 그림은 모두 새로 만들어진다
w.wear('marble');out.first=all();w.wear('marble');out.same=all();w.wear('galaxy');out.galaxy=all();w.wear('marble');out.back=all();
out.own=new Set(B.map(b=>w.pic(b))).size;console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class DrawCache(unittest.TestCase):
    def test_runner_redraws_little_by_little_after_a_resize(self):
        s = src("games/tongtong/game.js")
        r = node(RUNNER, cut(s, "let HK={k:''}", "const q2="))
        self.assertEqual(r["title"], "진짜 진짜 진짜", "첫 화면은 바로 제대로 그려야 한다")
        self.assertEqual(r["start"], "옮김* 옮김* 옮김*", "크기가 바뀐 순간 전부 다시 그리면 느린 휴대폰이 1초 멈춘다")
        self.assertTrue(r["waiting"], "잠깐 쓰는 그림이 남아 있으면 출발을 기다린다")
        self.assertLess(r["bend"], 1.5, "옛 그림이 길쭉하게 찌그러진다")
        self.assertLess(r["turn"], 1.5, "돌렸을 때 옛 그림이 납작하게 찌그러진다")
        self.assertEqual(r["soon"], "옮김* 옮김* 옮김*", "크기가 아직 바뀌는 중에 다시 그리면 또 버린다")
        self.assertEqual(r["steps"][:3], ["진짜 옮김* 옮김*", "진짜 진짜 옮김*", "진짜 진짜 진짜"], "한 장면에 하나씩")
        self.assertEqual(r["done"], 0)
        self.assertEqual(r["inner"], "진짜", "재료로 쓰는 그림은 제대로 그린 것이어야 한다")
        self.assertEqual(r["old"], 0, "옛 그림은 2초 뒤에 놓아준다")
        self.assertEqual(r["exit"], "진짜 진짜 진짜")

    def test_tower_keeps_one_picture_per_width(self):
        s = src("games/tower/game.js")
        r = node(TOWER, cut(s, "const PIC={", "// 붙이기: pic") + "\nconst FIT=new Map();")
        self.assertTrue(r["same"])
        self.assertFalse(r["empty"], "비운 그림을 그대로 쓰면 땅이 사라진다")
        self.assertEqual(r["n1"], r["n0"], "창을 끄는 동안 너비마다 한 장씩 쌓이면 메모리가 2GB까지 는다")
        self.assertEqual(r["live1"], r["live0"])
        self.assertNotRegex(s, r"pic\([^(),]*\bW\b", "너비가 들어간 이름표는 pic 이 아니라 wide 로")

    def test_starcandy_never_reuses_an_emptied_picture(self):
        s = src("games/starcandy/game.js")
        r = node(CANDY, cut(s, "function sprites(){", "// 무지개 테:"), cut(s, "let PC=[]", "// 줄지어 놓는"))
        for k, v in r.items():
            if k != "own":
                self.assertTrue(all(v), f"{k}: 배경이나 모양을 바꿨다 되돌리면 별이 빈 그림이 된다 {v}")
        self.assertEqual(r["own"], 4, "별 네 개가 그림을 따로 가진다")


class FrameTime(unittest.TestCase):
    def test_time_never_runs_backwards(self):
        """시작 준비가 길면 첫 장면의 시각이 '마지막 시각'보다 앞서 시간이 음수가 된다.
        그러면 줄어들어야 할 섬광이 거꾸로 켜져 시작할 때마다 화면이 뿌옇게 번쩍였다."""
        files = ["games/tongtong/game.js", "games/tower/game.js", "games/starcandy/game.js"] + [f"static/js/{n}.js" for n in ("dodge", "survivor", "starlight", "raid", "mongle", "cheer")]
        for f in files:
            hits = [m for m in re.finditer(r"\((?:now|t)\s*-\s*last\)\s*/\s*1000|now-last\)", src(f))]
            self.assertTrue(hits, f"{f}: 장면 시간을 재는 줄을 못 찾음")
            for m in hits:
                line = src(f)[max(0, m.start() - 70):m.end()]
                self.assertIn("Math.max(0", line, f"{f}: 장면 시간이 음수가 될 수 있다 → {line[-60:]}")


if __name__ == "__main__":
    unittest.main()

"""5락실 상점: 미리 만들어 둔 꾸미기가 정한 날(한국 0시)에 저절로 열리는지, 이달의 한정 아바타가 빠진 달 없이 이어지는지
(2026-12-27 BK '작업 다 해놔요'). 기준 docs/GAME_QUALITY.md 5장."""
import datetime as dt
import importlib.util
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"
spec = importlib.util.spec_from_file_location("pg_build_open", PG / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)

DATED = [("d", d) for d in pg.DESIGNS] + [("h", d) for d in pg.THEMES] + [("g:" + d["k"], d) for d in pg.GAME_ITEMS]
DATED = [(k, d) for k, d in DATED if d.get("from")]

# 진짜 상점 코드(BONUS_JS)를 가짜 브라우저 + 가짜 시계 위에서 돌린다
PRE = r"""
const RD=Date;let NOW=0;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const at=(d,t)=>{NOW=RD.parse(d+"T"+t+":00+09:00")},shift=(d,n)=>new RD(RD.parse(d+"T00:00:00Z")+n*864e5).toISOString().slice(0,10);at("2026-12-01","12:00");
const LS={};globalThis.localStorage={getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)}};
const el=()=>({style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}});
globalThis.window=globalThis;globalThis.location={pathname:"/",origin:""};globalThis.addEventListener=()=>{};globalThis.dispatchEvent=()=>{};
const HL={};globalThis.document={readyState:"loading",body:el(),documentElement:el(),createElement:el,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(k,f){(HL[k]=HL[k]||[]).push(f)}};
"""
RUN = r"""
globalThis.NRS=Object.fromEntries(DESIGNS.map(d=>[d.g+"-d-"+d.id,d]).concat(THEMES.map(d=>[d.g+"-h-"+d.id,d]),GITEMS.map(d=>[d.g+"-"+d.k+"-"+d.id,d])).filter(r=>r[1].js).map(r=>[r[0],1])); // 파일 하나짜리 꾸미기는 이미 받은 것으로
const set=o=>localStorage.setItem("nr_bonus",JSON.stringify(o)),get=()=>JSON.parse(localStorage.getItem("nr_bonus")),out={rows:[],shop:{}};let said="";Bonus.toast=t=>{said=t};Bonus.guard=()=>{};
const rows=DESIGNS.map(d=>["d",d]).concat(THEMES.map(d=>["h",d]),GITEMS.map(d=>["g:"+d.k,d])).filter(r=>r[1].from);
const own=(k,d)=>k[0]==="g"?"g:"+d.g+":"+d.k+":"+d.id:k+":"+d.g+":"+d.id;
const pick=(k,d)=>k==="d"?Bonus.setDesign(d.g,d.id):k==="h"?Bonus.setTheme(d.g,d.id):Bonus.setGitem(d.g,d.k,d.id);
const now=(k,d)=>k==="d"?Bonus.design(d.g):k==="h"?Bonus.theme(d.g):Bonus.gitem(d.g,d.k);
const shop=g=>{const body={innerHTML:"",querySelectorAll:()=>[]},sm=el();sm.insertBefore=()=>{};Bonus.gshop({dataset:{g},querySelector:q=>q==="summary"?sm:q===".gsb"?body:{textContent:""}});return body.innerHTML};
for(const [k,d] of rows){const r={id:own(k,d)};
 at(shift(d.from,-1),"23:59");set({coins:199,own:{}});r.early=pick(k,d);r.said=said;r.kept=get().coins;r.hid=!shop(d.g).includes(">"+d.name+"<");
 set({coins:0,own:{[own(k,d)]:1}});r.gift=pick(k,d)&&now(k,d)===d.id&&shop(d.g).includes(">"+d.name+"<");
 at(d.from,"00:00");set({coins:199,own:{}});r.shown=shop(d.g).includes(">"+d.name+"<")&&shop(d.g).includes("NEW");r.bought=pick(k,d);{const g=(get().mis||{}).got||{};r.paid=199-get().coins+(g.u?1:0)===d.p}r.on=now(k,d)===d.id;   // 그날 미션이 '꾸미기 하나 바꿔 보기'면 🪙1 이 바로 돌아온다
 at(shift(d.from,14),"12:00");const h=shop(d.g);r.old=h.includes(">"+d.name+"<")&&!new RegExp("NEW</i><b>(<i>전설</i> )?"+d.name+"<").test(h);
 out.rows.push(r)}
// 카드 순서(기본, 새것, 싼 것부터, 전설 맨 뒤)와 조건이 있는 칭호
at("2027-01-11","12:00");set({coins:199,own:{}});out.order=[...shop("tower").matchAll(/data-gs="d\|(\w+)"/g)].map(m=>m[1]);
const ti=o=>{set({coins:199,days:1,own:o});Bonus.title();return ["author","collector","regular","rookie"].map(i=>Bonus.hasTitle(TITLES.find(t=>t.id===i)))};out.ti=[ti({}),ti({"t:author":1})];
// 이달의 한정 아바타: 그 달에만 살 수 있고, 산 것은 계속 내 것
out.lim=AVLIM.map(a=>{const m=a[3],r=[];at(m+"-01","00:00");set({coins:199,own:{}});r.push(Bonus.buyLim(a[1]));at(shift(m+"-01",-1),"23:59");set({coins:199,own:{}});r.push(Bonus.buyLim(a[1]));return r});
console.log(JSON.stringify(out));
"""

# 저장이 깨져 있어도(배열·글자·숫자) 산 것이 저장에 남아야 한다. 배열에 담은 것은 JSON 으로 쓸 때 사라진다
BROKEN = r"""
const out=[];Bonus.toast=()=>{};Bonus.guard=()=>{};at("2026-12-28","12:00");
for(const raw of ['[]','"abc"','123','null','true','{oops','{"own":[]}','{"coins":60,"own":[],"des":[],"ach":[],"th":[],"gi":[]}','{"coins":60,"own":"x","des":3,"th":"q","gi":7,"ach":false}']){
 LS.nr_bonus=raw;const ci=Bonus.checkin(),s=JSON.parse(LS.nr_bonus);s.coins=60;LS.nr_bonus=JSON.stringify(s);
 const did=[Bonus.setDesign("tongtong","frog"),Bonus.setTheme("tongtong","sunset"),Bonus.setGitem("dodge","ch","cat")],k=JSON.parse(LS.nr_bonus);
 out.push([raw,ci,did.every(Boolean),Bonus.design("tongtong"),Bonus.theme("tongtong"),Bonus.gitem("dodge","ch"),Object.keys(k.own).length,k.coins<60,Bonus.done(),Bonus.checkin()])}
console.log(JSON.stringify(out));
"""

# 상점 그림을 못 받았을 때(연결이 끊김, 올리는 순간 옛 판이 답함): 새 주소로 한 번 더 받고, 그래도 안 되면 카드에는 그 아이템의 이모지, 접힌 줄의 작은 그림은 빼기만
NOPIC = r"""
const out=[],late=[];globalThis.setTimeout=f=>{late.push(f);return 0};
for(const [src,ic,card,kind] of [["/img/shop/a.webp","X",1,0],["/img/shop/a.webp","X",0,1],["/img/shop/a.webp","",0,0],["/img/other.webp","X",1,1]]){const log=[],box=n=>({classList:{remove:c=>log.push(n+"-"+c),add:c=>log.push(n+"+"+c)}}),a=box("card"),b=box("kind");
 const t={tagName:"IMG",src,dataset:ic?{ic}:{},closest:q=>q===".pc"&&card?a:q===".gsk"&&kind?b:null,remove(){log.push("gone")},replaceWith(n){log.push("emoji "+n.textContent)}},fail=()=>{for(const f of HL.error||[])f({target:t})};
 fail();const first=log.join();for(const f of late.splice(0))f();const again=/a\.webp&r=\d+$/.test(t.src);fail();out.push([first,again,log.join()])}
at("2027-02-01","12:00");localStorage.setItem("nr_bonus",JSON.stringify({coins:199,own:{}}));Bonus.done();const bad=[];let n=0;
for(const g of new Set(DESIGNS.concat(THEMES,GITEMS).map(d=>d.g))){const body={innerHTML:"",querySelectorAll:()=>[]},sm=el();sm.insertBefore=()=>{};Bonus.gshop({dataset:{g},querySelector:q=>q==="summary"?sm:q===".gsb"?body:{textContent:""}});
 for(const m of body.innerHTML.matchAll(/<img[^>]*\/img\/shop\/[^>]*>/g)){n++;if(!/data-ic="[^"]+"/.test(m[0]))bad.push(m[0])}}
console.log(JSON.stringify([out,n,bad]));
"""

# 파일 하나짜리 꾸미기(계절 꾸미기): 고른 사람만, 한 번만 받고, 다 받기 전·못 받았을 때는 기본 모습
PART = r"""
const SC=[],EV=[],out={};document.head={appendChild(t){SC.push(t)}};globalThis.dispatchEvent=e=>{EV.push(e.type||e)};globalThis.Event=class{constructor(t){this.type=t}};globalThis.CustomEvent=globalThis.Event;
const D=[["d",DESIGNS],["h",THEMES],["g",GITEMS]].map(([k,L])=>[k,L.find(d=>d.js)]);at("2027-12-30","12:00");
for(const [k,d] of D){const kk=k==="g"?d.k:k,n=d.g+"-"+kk+"-"+d.id,ask=raw=>k==="d"?Bonus.design(d.g,raw):k==="h"?Bonus.theme(d.g,raw):Bonus.gitem(d.g,d.k,raw),r=out[n]={};
 SC.length=0;localStorage.setItem("nr_bonus",JSON.stringify({coins:199,own:{}}));Bonus.done();r.none=ask();r.quiet=SC.length;
 localStorage.setItem("nr_bonus",JSON.stringify({coins:199,own:{[k==="g"?"g:"+d.g+":"+kk+":"+d.id:k+":"+d.g+":"+d.id]:1},des:k==="d"?{[d.g]:d.id}:{},th:k==="h"?{[d.g]:d.id}:{},gi:k==="g"?{[d.g+":"+kk]:d.id}:{}}));
 r.chosen=ask(1)===d.id;r.raw=SC.length;r.before=[ask(),ask()];r.once=SC.length;r.src=SC[0].src;SC[0].remove=()=>{};
 SC[0].onerror();r.still=ask();r.again=SC.length;SC[1].remove=()=>{};SC[1].onload();/* 엉뚱한 글이 200 으로 옴 */r.wrong=ask();r.third=SC.length;
 EV.length=0;NRS[n]=()=>({});SC[2].onload();r.look=EV.includes("bonus-look");r.after=ask()===d.id;r.end=SC.length}
console.log(JSON.stringify(out));
"""
# 계절 옷(아무것도 고르지 않은 사람의 기본 모습이 3·6·9·12월 1일에 저절로 바뀜): 한국 달만 보고 해마다 되풀이, 그 계절 파일 하나만, 끄면 옛 모습
LOOK = r"""
const SC=[],EV=[],out={};document.head={appendChild(t){SC.push(t)}};globalThis.dispatchEvent=e=>{EV.push(e.type||e)};globalThis.Event=class{constructor(t){this.type=t}};globalThis.CustomEvent=globalThis.Event;
const put=o=>{localStorage.setItem("nr_bonus",JSON.stringify(o))},get=()=>JSON.parse(localStorage.getItem("nr_bonus"));Bonus.toast=()=>{};
out.days=[2027,2028,2033].map(y=>[["01-01","00:00"],[y%4?"02-28":"02-29","23:59"],["03-01","00:00"],["05-31","23:59"],["06-01","00:00"],["08-31","23:59"],["09-01","00:00"],["11-30","23:59"],["12-01","00:00"],["12-31","23:59"]].map(([d,t])=>{at(y+"-"+d,t);return Bonus.season("starcandy",1)}).join(" "));
at("2027-01-15","12:00");put({coins:3});out.raw=[Bonus.season("starcandy",1),SC.length];out.first=[Bonus.season("starcandy"),Bonus.season("starcandy"),SC.length,SC[0].src];
NRS["starcandy-s-winter"]=()=>({});SC[0].onload();out.after=[Bonus.season("starcandy"),EV.includes("bonus-look"),SC.length];
out.none=[Bonus.season("eightsome"),Bonus.season("tongtong"),Bonus.season("numpuzzle"),SC.length];
Bonus.setSeason(0);out.off=[Bonus.season("starcandy"),Bonus.season("starcandy",1),get().ssn,get().coins];Bonus.setSeason(1);out.on=[Bonus.season("starcandy"),get().ssn];
out.merge=[[{coins:3,ssn:0},{coins:3},{coins:3}],[{coins:3,ssn:1},{coins:3,ssn:0},{coins:3,ssn:0}],[{coins:3},{coins:3,ssn:0},{coins:3}]].map(a=>Profile.mergeAll(...a).ssn);
const shop=(g,all)=>{const body={innerHTML:"",querySelectorAll:()=>[]},sm=el();sm.insertBefore=()=>{};Bonus.gshop({dataset:{g},closest:()=>all?{}:null,querySelector:q=>q==="summary"?sm:q===".gsb"?body:{textContent:""}});return body.innerHTML};
out.line=[/지금은 겨울이에요\. <button[^>]*data-ssn="0">끄기/.test(shop("starcandy")),/data-ssn/.test(shop("starcandy",1)),/starcandy-h-base-winter\.webp/.test(shop("starcandy")),/기본 배경 · 겨울/.test(shop("starcandy"))];
Bonus.setSeason(0);out.lineOff=[/data-ssn="1">켜기/.test(shop("starcandy")),/-base-winter/.test(shop("starcandy"))];
out.quiet=["tongtong","tower","survivor","numpuzzle"].map(g=>/data-ssn|-base-/.test(shop(g)));
out.games=SSN.map(n=>n.split("-")).reduce((o,[g,s])=>{(o[g]=o[g]||[]).push(s);return o},{});
console.log(JSON.stringify(out));
"""
HEAD = "/*! © 2026 5락실 (5raksil.com). All rights reserved."
SEASON = json.loads((PG / "season.json").read_text(encoding="utf-8"))


class SeasonItems(unittest.TestCase):
    """2027년 계절 꾸미기(BK 2026-12-29 '계절마다 스킨 미리 만들어놔줘요'). 달력·규격 docs/SHOP_CALENDAR.md."""

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_file_comes_only_for_the_chosen_one(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + PART], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(len(o), 3)
        for n, x in o.items():
            with self.subTest(n):
                base = "" if n.split("-")[1] not in "dh" else "base"
                self.assertEqual((x["none"], x["quiet"]), (base, 0), "고르지 않은 사람은 아무것도 받지 않는다")
                self.assertEqual((x["chosen"], x["raw"]), (True, 0), "상점이 '쓰는 중'을 그릴 때는 받지 않는다")
                self.assertEqual((x["before"], x["once"]), ([base, base], 1), "오기 전에는 기본 모습, 부르기는 한 번")
                self.assertEqual(x["src"], f"/js/skin/{n}.js?v={pg.skin_ver()}")
                self.assertEqual((x["still"], x["again"]), (base, 2), "못 받으면 다음에 물을 때 다시")
                self.assertEqual((x["wrong"], x["third"]), (base, 3), "엉뚱한 글이 와도 다시")
                self.assertEqual((x["look"], x["after"], x["end"]), (True, True, 3), "오면 알리고 그 모습")

    @staticmethod
    def dressed():
        """계절 옷이 있는 게임(퀴즈 판 셋은 panel 하나)"""
        return sorted({n.rsplit("-", 1)[0] for n in pg.season_looks()})

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_default_look_changes_with_the_season(self):
        """BK 2026-12-29 '계절에 맞춰 … 자동으로 설정 적용으로 향후 요청 없이': 고르지 않은 사람의 기본 모습만, 해마다, 손대지 않아도."""
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + LOOK], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["days"], ["winter winter spring spring summer summer autumn autumn winter winter"] * 3, "3·6·9·12월 1일 0시(한국), 어느 해나")
        self.assertEqual(o["raw"], ["winter", 0], "상점이 이름만 물을 때는 받지 않는다")
        self.assertEqual(o["first"], ["", "", 1, f"/js/skin/starcandy-s-winter.js?v={pg.skin_ver()}"], "그 계절 것 하나만 한 번, 오기 전에는 옛 기본 모습")
        self.assertEqual(o["after"], ["winter", True, 1])
        self.assertEqual(o["none"], ["", "", "", 1], "계절 옷이 없는 게임은 아무것도 받지 않는다")
        self.assertEqual(o["quiet"], [False] * 4, "계절 옷이 없는 게임 상점에는 끄는 줄도 계절 그림도 없다")
        self.assertEqual((o["off"], o["on"]), (["", "", 0, 3], ["winter", 1]), "끄고 켜기")
        self.assertEqual(o["merge"], [0, 1, 0], "껐다 켠 것이 다른 기기와 합쳐도 남는다")
        self.assertEqual((o["line"], o["lineOff"]), ([True, False, True, True], [True, False]), "게임 상점의 끄는 줄과 계절 그림(전체 상점에는 줄이 없다)")
        self.assertEqual({g: sorted(s) for g, s in o["games"].items()}, {g: sorted(s for s, _ in pg.SEASONS) for g in self.dressed()}, "네 계절이 다 있어야 한다")

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_head_fetches_the_same_file_early(self):
        """게임 화면 머리의 미리 받기(skin_preload)는 Bonus 가 곧 청할 바로 그 주소여야 한다(다르면 두 번 받는다). 느린 통신에서 옛 모습이 2초쯤 보이던 것."""
        cases = [("starcandy", {}, ["starcandy-s-winter"]), ("starcandy", None, ["starcandy-s-winter"]), ("starcandy", {"ssn": 0}, []),
                 ("starcandy", {"des": {"starcandy": "nut"}}, ["starcandy-d-nut", "starcandy-s-winter"]),
                 ("starcandy", {"des": {"starcandy": "gem"}, "th": {"starcandy": "cherry"}}, ["starcandy-h-cherry"]),
                 ("starcandy", {"des": {"starcandy": "base"}, "th": {"starcandy": "cherry"}}, ["starcandy-h-cherry", "starcandy-s-winter"]),
                 ("stop", {"gi": {"stop:bar": "pencil", "stop:fx": "star", "lasso:ln": "bulb"}, "ssn": 0}, ["stop-bar-pencil"]),
                 # 계절 옷이 아직 없는 게임: 고른 꾸미기만
                 ("tongtong", {}, []), ("tongtong", {"des": {"tongtong": "chick"}}, ["tongtong-d-chick"]), ("tower", {"ssn": 1}, []), ("majority", {}, [])]
        src = [[pg.skin_preload(f"games/{g}").removeprefix("<script>").removesuffix("</script>"), o] for g, o, _ in cases]
        js = "const out=[];for(const [f,o] of " + json.dumps(src) + "){const L=[];document.createElement=()=>({});document.head={appendChild:t=>L.push(t.rel+' '+t.as+' '+t.href)};at('2027-01-15','12:00');localStorage.setItem('nr_bonus',o===null?'':JSON.stringify(o));(0,eval)(f);out.push(L)}console.log(JSON.stringify(out))"
        r = subprocess.run(["node", "-e", PRE + js], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        for (g, o, want), got in zip(cases, json.loads(r.stdout.strip().splitlines()[-1])):
            self.assertEqual(got, [f"preload script /js/skin/{n}.js?v={pg.skin_ver()}" for n in want], (g, o))
        self.assertEqual([pg.skin_preload(p) for p in ("games/eightsome", "games/sky", "games/numpuzzle", "bonus", "games", "")], [""] * 6)
        html = pg.page(json.loads((PG / "config.json").read_text(encoding="utf-8")), path="games/tongtong", title="t", desc="d", body="")
        self.assertLess(html.index("l.rel='preload'"), html.index('rel="stylesheet"'), "글꼴 모양표 뒤에 있으면 그것을 다 받을 때까지 기다린다")

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_server_keeps_the_season_switch(self):
        js = "import(process.argv[1]).then(m=>console.log(JSON.stringify([0,1,undefined,5,'0',null].map(v=>m.clean({coins:1,ssn:v}).ssn??null))))"
        r = subprocess.run(["node", "--input-type=module", "-e", js, (PG / "functions" / "api" / "profile.js").as_uri()], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        self.assertEqual(json.loads(r.stdout), [0, 1, None, None, None, None])

    def test_season_cards_have_pictures(self):
        """상점 '기본' 카드의 계절 그림(build.py SEASON_KINDS, 찍기 shopshots.py)"""
        self.assertLessEqual(set(pg.SEASON_KINDS), set(self.dressed()) | set(pg.SEASON_SHARED))
        want = {f"{g}-{k}-base-{s}" for g, ks in pg.SEASON_KINDS.items() for k in ks for s, _ in pg.SEASONS}
        self.assertEqual(sorted(want ^ {p.stem for p in pg.SHOP_PICS.glob("*-base-*.webp")}), [], "python playground/shopshots.py")

    def test_every_two_weeks_all_year(self):
        days = sorted({dt.date.fromisoformat(d["from"]) for d in SEASON})
        self.assertEqual(days[0], dt.date(2027, 2, 8))
        self.assertGreaterEqual(days[-1], dt.date(2027, 12, 27))
        for a, b in zip(days, days[1:]):
            self.assertEqual((b - a).days, 14, f"{a} 다음이 {b}: 두 주마다")
        self.assertTrue(all(d.weekday() == 0 for d in days), "월요일")

    def test_files_match_the_table(self):
        want = {f"{d['g']}-{d['k']}-{d['id']}" for d in SEASON if d["k"] != "cheer" and d["g"] != "numpuzzle"}
        want |= {f"mongle-pot-{i}" for i in re.findall(r"'pot:([a-z0-9]+)'", (PG / "static" / "js" / "mongle.js").read_text(encoding="utf-8"))}  # 몽글숲 화분은 날짜가 mongle.js 에
        want |= {f"{g}-s-{s}" for g in self.dressed() for s, _ in pg.SEASONS}  # 계절 옷은 넷이 한 벌
        have = {p.stem: p for p in pg.SKIN_JS.glob("*")}
        self.assertEqual(sorted(want - set(have)), [], "그림 파일이 없는 꾸미기")
        self.assertEqual(sorted(set(have) - want), [], "주인 없는 그림 파일")
        for n, p in have.items():
            s = p.read_text(encoding="utf-8")
            self.assertTrue(s.startswith(HEAD), f"{n}: 첫 줄에 저작권 줄")
            self.assertIn(f"['{n}']", s, f"{n}: 자기 이름으로 적어야 한다")
            self.assertLess(len(s.encode()), 20_000 if n.startswith(("tongtong-s-", "tower-s-", "survivor-s-")) else 15_000 if "-s-" in n else 32_000 if "-h-" in n else 20_000 if n.startswith(("starcandy-d-", "reaction-pad-")) else 16_000,
                            f"{n}: 파일 하나 16KB(배경은 32KB, 그림이 열하나인 별사탕은 20KB, 모두가 받는 계절 옷은 15KB, 물건 가짓수가 많은 통통·하늘 탑·생존자는 20KB) 아래로")
        self.assertIn("js", {k for d in pg.DESIGNS + pg.THEMES + pg.GAME_ITEMS for k in d})

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_files_say_who_they_are(self):
        """브라우저에 그대로 넣었을 때 오류 없이 자기 이름 하나만 적는다. 무거운 그림은 setTimeout 으로 나중에 조금씩 굽도록 예약만 할 수 있다."""
        js = "const fs=require('fs'),d=process.argv[1],bad=[];globalThis.setTimeout=()=>0;for(const f of fs.readdirSync(d)){globalThis.window={};try{(0,eval)(fs.readFileSync(d+'/'+f,'utf8'))}catch(e){bad.push(f+': '+e.message);continue}const k=Object.keys(window.NRS||{});if(k.length!==1||k[0]!==f.slice(0,-3)||typeof window.NRS[k[0]]!=='function'||Object.keys(window).length!==1)bad.push(f+': '+k)}console.log(JSON.stringify(bad))"
        r = subprocess.run(["node", "-e", js, str(pg.SKIN_JS)], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        self.assertEqual(json.loads(r.stdout), [])

    def test_countdown_loops_stop(self):
        """`while(n--)` 는 n 이 소수면 0을 건너뛰어 영영 돈다(시루떡 탑이 탭을 멈춤, 2026-12-29). 꾸미기 파일의 세는 고리는 `n-->0`."""
        js = [*pg.SKIN_JS.glob("*.js"), PG / "static" / "js" / "cheer.js", PG / "static" / "js" / "np-tiles.js"]
        bad = [f"{p.stem}: {m[0]}" for p in js for m in re.finditer(r"while\(\s*\w+--\s*\)|for\([^;]*;\s*\w+--\s*;", p.read_text(encoding="utf-8"))]
        self.assertEqual(bad, [], "n-->0 으로")

    def test_shared_drawings_are_in_the_shared_files(self):
        """축하는 cheer.js, 숫자 타일은 np-tiles.js 에 그려져 있어야 한다."""
        ch = (PG / "static" / "js" / "cheer.js").read_text(encoding="utf-8")
        np = (PG / "static" / "js" / "np-tiles.js").read_text(encoding="utf-8")
        for d in SEASON:
            if d["k"] == "cheer":
                self.assertRegex(ch, rf"\b{d['id']}\b", d["name"])
            elif d["g"] == "numpuzzle":
                self.assertRegex(np, rf"\b{d['id']}\b", d["name"])


class ShopOpen(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_missing_pictures_fall_back_to_the_emoji(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + NOPIC], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        out, n, bad = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(out, [["", True, "emoji X,card-pc"], ["", True, "emoji X,kind+em"], ["", True, "gone"], ["", False, ""]])
        self.assertGreater(n, 60)
        self.assertEqual(bad, [], "카드 그림에는 못 받을 때 쓸 이모지(data-ic)가 있어야 한다")
        self.assertIn("t.tagName==='IMG'&&/\\/img\\/shop\\//.test(t.src)", pg.SKY_EN_BONUS_JS)

    def test_dates_are_real_days(self):
        for _, d in DATED:
            self.assertEqual(dt.date.fromisoformat(d["from"]).isoformat(), d["from"], d)

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_opens_by_itself_on_the_day(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + RUN], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(len(o["rows"]), len(DATED))
        for x in o["rows"]:
            with self.subTest(x["id"]):
                self.assertFalse(x["early"], "여는 날 전에는 못 산다")
                self.assertIn("에 열려요", x["said"])
                self.assertEqual(x["kept"], 199, "못 산 때는 코인이 그대로")
                self.assertTrue(x["hid"], "여는 날 전에는 상점에 안 보인다")
                self.assertTrue(x["gift"], "관리자에게 미리 받은 것은 그 전에도 쓴다")
                self.assertTrue(x["shown"], "여는 날 0시(한국)부터 NEW 와 함께 보인다")
                self.assertTrue(x["bought"] and x["paid"] and x["on"], "여는 날부터 제값에 사서 쓴다")
                self.assertTrue(x["old"], "14일이 지나면 NEW 가 사라지고 계속 판다")
        tw = [d for d in pg.DESIGNS if d["g"] == "tower"]
        new = [d["id"] for d in tw if d.get("from") == "2027-01-11"]
        self.assertEqual(o["order"][:1 + len(new)], ["base"] + new, "기본 다음에 새로 들어온 것")
        self.assertEqual(o["order"][-1], next(d["id"] for d in tw if d.get("leg")), "전설은 맨 뒤")
        self.assertEqual(o["ti"], [[False] * 4, [True, False, False, False]], "출제자는 받은 사람만, 수집왕은 30종을 모은 사람만")
        for a, (inside, before) in zip(pg.AV_LIMITED, o["lim"]):
            self.assertTrue(inside, f"{a}: 그 달에는 살 수 있다")
            self.assertFalse(before, f"{a}: 전달에는 못 산다")

    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_broken_save_still_keeps_what_you_buy(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + BROKEN], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        rows = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(len(rows), 9)
        for raw, ci, did, d, h, g, n, paid, done, again in rows:
            self.assertEqual((ci, did, d, h, g, n, paid, done, again), (1, True, "frog", "sunset", "cat", 3, True, True, -1), raw)

    def test_limited_avatars_have_no_gap(self):
        ms = [a[3] for a in pg.AV_LIMITED]
        y, m = map(int, ms[0].split("-"))
        self.assertEqual(ms, [f"{y + (m - 1 + i) // 12}-{(m - 1 + i) % 12 + 1:02d}" for i in range(len(ms))], "빠진 달이나 겹친 달이 없어야 한다")
        js = (PG / "lib" / "nick.js").read_text(encoding="utf-8")
        free = re.search(r"AVATARS = \[(.*?)\.\.\.", js, re.S).group(1)
        em = re.findall(r'"([^"]+)"', free) + [a[0] for a in pg.AV_SHOP] + [a[0] for a in pg.AV_LIMITED]
        self.assertEqual(len(em), len(set(em)), "같은 아바타가 두 번 나오면 안 된다")
        ids = [a[1] for a in pg.AV_SHOP + pg.AV_LIMITED]
        self.assertEqual(len(ids), len(set(ids)))

    def test_mongle_dates(self):
        """몽글숲은 게임 안 도토리 상점이라 여는 날이 mongle.js 의 OPEN 에 있다."""
        js = (PG / "static" / "js" / "mongle.js").read_text(encoding="utf-8")
        op = dict(re.findall(r"'((?:w|x|pot):[a-z0-9]+)'\s*:\s*'(\d{4}-\d\d-\d\d)'", re.search(r"OPEN = \{(.*?)\}", js, re.S).group(1)))
        self.assertTrue(op)
        have = {f"{i['k']}:{i['id']}" for i in json.loads((PG / "games" / "mongle" / "items.json").read_text(encoding="utf-8"))["items"]}
        for k, d in op.items():
            self.assertEqual(dt.date.fromisoformat(d).isoformat(), d)
            self.assertIn(k, have, f"{k}: 관리자 지급 목록(items.json)에도 있어야 한다")

    def test_shop_pictures_belong_to_items(self):
        """상점 그림(shopshots.py): 없어진 꾸미기의 그림이 남아 있거나 너무 큰 파일이 없어야 한다."""
        rows = [(d["g"], "d", d["id"]) for d in pg.DESIGNS] + [(d["g"], "h", d["id"]) for d in pg.THEMES] + [(d["g"], d["k"], d["id"]) for d in pg.GAME_ITEMS] + [("all", "r", d["id"]) for d in pg.TRAILS]
        ok = {f"{g}-{k}-{i}" for g, k, i in rows} | {f"{g}-{k}-base" for g, k, _ in rows}
        ok |= {f"{g}-{k}-base-{s}" for g, ks in pg.SEASON_KINDS.items() for k in ks for s, _ in pg.SEASONS}  # 계절 옷을 입은 기본 모습
        for p in pg.SHOP_PICS.glob("*.webp"):
            self.assertIn(p.stem, ok, f"{p.name}: 이 꾸미기가 없어요")
            self.assertLess(p.stat().st_size, 40_000, f"{p.name}: 한 장 40KB 아래로")

    def test_puzzle_theme_script_is_fetched_once(self):
        """숫자 퍼즐: 미리 받는 주소(body.html)와 부르는 주소(game.js)가 같아야 두 번 받지 않는다."""
        g = next(g for g in pg.load_games() if g["slug"] == "numpuzzle")
        u = "'/js/np-tiles.js?v=" + pg.static_ver("js/np-tiles.js") + "'"
        self.assertIn("l.href=" + u, g["body"])
        self.assertIn("t.src=" + u, g["js"])

    def items(self):
        """(그림 이름, 꾸미기) 전부. 그림 이름 = <게임|all>-<종류>-<id>"""
        return ([(f"{d['g']}-d-{d['id']}", d) for d in pg.DESIGNS] + [(f"{d['g']}-h-{d['id']}", d) for d in pg.THEMES]
                + [(f"{d['g']}-{d['k']}-{d['id']}", d) for d in pg.GAME_ITEMS] + [(f"all-r-{d['id']}", d) for d in pg.TRAILS])

    def test_every_item_can_be_seen_before_buying(self):
        """사는 창은 큰 그림(img/shop/big)을 보여 준다: 꾸미기마다 작은 그림과 큰 그림이 짝으로 있어야 한다."""
        big = {p.stem: p for p in (pg.SHOP_PICS / "big").glob("*.webp")}
        want = {n for n, _ in self.items()}
        self.assertEqual(sorted(want - set(big)), [], "큰 그림이 없는 꾸미기: python playground/shopshots.py")
        self.assertEqual(sorted(want - {p.stem for p in pg.SHOP_PICS.glob("*.webp")}), [], "작은 그림이 없는 꾸미기")
        self.assertEqual(sorted(set(big) - want), [], "주인 없는 큰 그림")
        for p in big.values():
            self.assertLess(p.stat().st_size, 70_000, f"{p.name}: 한 장 70KB 아래로")

    def test_every_item_has_one_line(self):
        """사는 창의 한 줄 설명: static/js/shop-say.json(축하는 cheer-<id> 하나를 같이 씀), 전설은 DESIGNS 의 say."""
        say = json.loads((PG / "static" / "js" / "shop-say.json").read_text(encoding="utf-8"))
        used = set()
        for n, d in self.items():
            if d.get("say"):
                continue
            k = n if n in say else re.sub(r"^[^-]+-cheer", "cheer", n)
            self.assertIn(k, say, f"{n}({d['name']}): shop-say.json 에 한 줄이 없어요")
            used.add(k)
        self.assertEqual(sorted(set(say) - used), [], "주인 없는 설명")
        for k, t in say.items():
            self.assertLessEqual(len(t), 70, f"{k}: 휴대폰에서 세 줄을 넘지 않게")
            self.assertRegex(t, r"[요!]\.?$|요\.$", f"{k}: 문장은 '~요.'로 끝나게")
            self.assertNotRegex(t, r"[<>—→]", k)

    def test_no_foreign_icons(self):
        """우리 옛것으로 만든 꾸미기와 한정 아바타에 일본 도깨비·성·등·설 소나무 장식 같은 이모지를 붙이지 않는다."""
        bad = set("\U0001F479\U0001F47A\U0001F3EF\U0001F3EE\U0001F38D\U0001F38E\U0001F38F\U0001F38B\U0001F38C\u26E9")
        for n, d in self.items():
            self.assertFalse(bad & set(d["icon"]), n)
        for a in pg.AV_SHOP + pg.AV_LIMITED:
            self.assertFalse(bad & set(a[0]), a[1])

    def test_shared_items_only_where_they_work(self):
        """게임 안 상점에 보이는 같이 쓰는 것(꼬리 r, 소리 s, 네온 색 c)은 그 게임 코드가 실제로 쓰는 것이어야 한다."""
        src = {g: (PG / "games" / g / "game.js").read_text(encoding="utf-8") + (p.read_text(encoding="utf-8") if (p := PG / "static" / "js" / f"{g}.js").is_file() else "") for g in pg.GSHOP_SHARED}
        for g, letters in pg.GSHOP_SHARED.items():
            for c, call in (("r", ".trail()"), ("s", ".sound()"), ("c", ".skin()")):
                self.assertEqual(c in letters, call in src[g], f"{g}: Bonus{call}")


if __name__ == "__main__":
    unittest.main()

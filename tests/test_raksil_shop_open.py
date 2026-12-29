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

# 상점 그림을 못 받았을 때(연결이 끊김): 카드에는 그 아이템의 이모지, 접힌 줄의 작은 그림은 빼기만
NOPIC = r"""
const out=[];
for(const [src,ic,card,kind] of [["/img/shop/a.webp","X",1,0],["/img/shop/a.webp","X",0,1],["/img/shop/a.webp","",0,0],["/img/other.webp","X",1,1]]){const log=[],box=n=>({classList:{remove:c=>log.push(n+"-"+c),add:c=>log.push(n+"+"+c)}}),a=box("card"),b=box("kind");
 const t={tagName:"IMG",src,dataset:ic?{ic}:{},closest:q=>q===".pc"&&card?a:q===".gsk"&&kind?b:null,remove(){log.push("gone")},replaceWith(n){log.push("emoji "+n.textContent)}};for(const f of HL.error||[])f({target:t});out.push(log.join())}
at("2027-02-01","12:00");localStorage.setItem("nr_bonus",JSON.stringify({coins:199,own:{}}));Bonus.done();const bad=[];let n=0;
for(const g of new Set(DESIGNS.concat(THEMES,GITEMS).map(d=>d.g))){const body={innerHTML:"",querySelectorAll:()=>[]},sm=el();sm.insertBefore=()=>{};Bonus.gshop({dataset:{g},querySelector:q=>q==="summary"?sm:q===".gsb"?body:{textContent:""}});
 for(const m of body.innerHTML.matchAll(/<img[^>]*\/img\/shop\/[^>]*>/g)){n++;if(!/data-ic="[^"]+"/.test(m[0]))bad.push(m[0])}}
console.log(JSON.stringify([out,n,bad]));
"""


class ShopOpen(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_missing_pictures_fall_back_to_the_emoji(self):
        r = subprocess.run(["node", "-e", PRE + pg.BONUS_JS + pg.PROFILE_JS + NOPIC], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        out, n, bad = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(out, ["emoji X,card-pc", "emoji X,kind+em", "gone", ""])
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
        op = dict(re.findall(r"'([wx]:[a-z0-9]+)'\s*:\s*'(\d{4}-\d\d-\d\d)'", re.search(r"OPEN = \{(.*?)\}", js, re.S).group(1)))
        self.assertTrue(op)
        have = {f"{i['k']}:{i['id']}" for i in json.loads((PG / "games" / "mongle" / "items.json").read_text(encoding="utf-8"))["items"]}
        for k, d in op.items():
            self.assertEqual(dt.date.fromisoformat(d).isoformat(), d)
            self.assertIn(k, have, f"{k}: 관리자 지급 목록(items.json)에도 있어야 한다")

    def test_shop_pictures_belong_to_items(self):
        """상점 그림(shopshots.py): 없어진 꾸미기의 그림이 남아 있거나 너무 큰 파일이 없어야 한다."""
        rows = [(d["g"], "d", d["id"]) for d in pg.DESIGNS] + [(d["g"], "h", d["id"]) for d in pg.THEMES] + [(d["g"], d["k"], d["id"]) for d in pg.GAME_ITEMS] + [("all", "r", d["id"]) for d in pg.TRAILS]
        ok = {f"{g}-{k}-{i}" for g, k, i in rows} | {f"{g}-{k}-base" for g, k, _ in rows}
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

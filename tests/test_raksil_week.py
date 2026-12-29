"""5락실 이번 주 도장판·아바타 테두리·바뀐 미션(2026-12-29): 하루 빠져도 이어지고, 두 기기에서 두 번 받지 않고, 서버·기기 합치기 규칙이 같다."""
import json
import subprocess
import unittest

from tests.test_binggeul import PG, PRE, load_build

CLOCK = """
const Real=Date;let now=Real.UTC(2026,11,28,3);globalThis.Date=class extends Real{constructor(...a){if(a.length)super(...a);else super(now)}static now(){return now}};
"""


def node(js, *args):
    r = subprocess.run(["node", "-e", js, *args], capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise AssertionError(r.stderr[-1200:])
    return json.loads(r.stdout.strip().splitlines()[-1])


class WeekBoard(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        b = load_build()
        cls.b, cls.js = b, PRE + CLOCK + b.BONUS_JS + b.PROFILE_JS + """
const D=n=>{now=Real.UTC(2026,11,28+n,3)};
Bonus.toast=()=>{};Bonus.guard=()=>{};document.documentElement=el();
// 오늘 미션 셋을 모두 하는 손
const all=()=>{Bonus.checkin();for(const g of ['eightsome','eightsome','tower','dodge','stop'])Bonus.played(g,{win:1});Bonus.mlist().forEach(it=>{if(it[2]==='g')for(let i=0;i<it[4];i++)Bonus.played(it[3])});Bonus.mission('v');Bonus.mission('r');Bonus.mission('u')};
const st=()=>JSON.parse(LS.nr_bonus),set=o=>{LS.nr_bonus=JSON.stringify(o)};
"""

    def test_missed_day_keeps_stamps_and_pays_once(self):
        o = node(self.js + """
const o=[];D(0);Bonus.render();o.push(LS.nr_bonus===undefined);Bonus.checkin();o.push(Bonus.wk().n);Bonus.render();Bonus.render();o.push(Bonus.wk().n);
D(3);all();o.push(Bonus.wk().n,st().wk.r,st().streak);const c=st().coins;Bonus.render();Bonus.played('tower');o.push(st().coins-c);
D(4);all();D(5);all();D(6);all();const w=st().wk;o.push(Bonus.wk().n,w.r,w.f,Bonus.frame());Bonus.render();o.push(st().wk.f.length);
D(7);o.push(Bonus.wk().n);all();o.push(Bonus.wk().n,st().wk.w,st().wk.f,Bonus.frame());console.log(JSON.stringify(o))""")
        self.assertEqual(o, [True, 1, 1, 5, 1, 1, 0, 17, 3, [20261228], 1, 1, 0, 4, 20270104, [20261228], 1])

    def test_full_wallet_waits_until_spent(self):
        o = node(self.js + """
D(0);set({coins:199,days:3,streak:1,last:'2026-12-20',own:{},ach:{},wk:{w:20261228,d:[0,0,0,0,0,0,0],r:0,f:[]}});D(1);set(Object.assign(st(),{wk:{w:20261228,d:[15,0,0,0,0,0,0],r:0,f:[]}}));Bonus.checkin();
const a=[st().coins,st().wk.r];Bonus.spend(5);console.log(JSON.stringify([...a,st().coins,st().wk.r]))""")
        self.assertEqual(o, [199, 0, 196, 1])

    def test_two_devices_do_not_pay_twice(self):
        o = node(self.js + """
const W=(d,r,f)=>({w:20261228,d,r,f:f||[]}),base={coins:10,wk:W([15,0,0,0,0,0,0],0)};
const A={coins:12,wk:W([15,8,0,0,0,0,0],1)},C={coins:14,wk:W([15,8,2,0,0,0,0],1)};
console.log(JSON.stringify([Profile.mergeAll(A,C,base),Profile.mergeAll({coins:12,wk:W([15,8,0,0,0,0,0],1)},{coins:10,wk:W([15,1,0,0,0,0,0],0)},base)]))""")
        self.assertEqual((o[0]["coins"], o[0]["wk"]["d"], o[0]["wk"]["r"]), (14, [15, 8, 2, 0, 0, 0, 0], 1))
        self.assertEqual((o[1]["coins"], o[1]["wk"]["d"], o[1]["wk"]["r"]), (12, [15, 9, 0, 0, 0, 0, 0], 1))

    def test_same_reward_on_two_devices_counts_once(self):
        o = node(self.js + """
const T='2026-12-28',b={coins:10,last:'2026-12-27',streak:2,ach:{},mis:{d:'2026-12-27',got:{p:1}}},M=(l,s)=>Profile.mergeAll(l,s,b).coins,m=g=>({d:T,got:g});
console.log(JSON.stringify([
 M({coins:11,last:T,streak:3,ach:{}},{coins:11,last:T,streak:3,ach:{}}),
 M({coins:14,last:T,streak:3,ach:{ftower:1},mis:m({i1:1,p:1})},{coins:13,last:T,streak:3,ach:{ftower:1},mis:m({p:1})}),
 M({coins:11,last:T,streak:3,ach:{}},{coins:11,last:'2026-12-27',streak:2,ach:{ftower:1}}),
 M({coins:1,last:T,streak:3,ach:{}},{coins:11,last:T,streak:3,ach:{}}),
 Profile.mergeAll({coins:199,last:T,streak:3,ach:{}},{coins:199,last:T,streak:3,ach:{}},{coins:199,last:'2026-12-27',streak:2,ach:{}}).coins]))""")
        self.assertEqual(o, [11, 14, 12, 2, 199], "같은 출석·첫 플레이·미션은 한 번만, 다른 보상은 둘 다, 이미 쓴 코인·가득 찬 지갑에서는 빼앗지 않는다")

    def test_same_merge_on_device_and_server(self):
        E = [0] * 7
        pairs = [[None, None], [{"w": 20261228, "d": [15] + E[1:], "r": 1, "f": []}, None],
                 [{"w": 20261228, "d": [15, 1] + E[2:], "r": 1, "f": [20261228]}, {"w": 20261228, "d": [8, 10] + E[2:], "r": 2, "f": []}],
                 [{"w": 20261228, "d": [15] * 7, "r": 3, "f": [20261228]}, {"w": 20270104, "d": [8] + E[1:], "r": 0, "f": []}],
                 [{"w": 0, "d": E, "r": 0, "f": [20261228]}, {"w": 20270104, "d": [8] + E[1:], "r": 0, "f": [20270104]}]]
        o = node(self.js.replace("import(", "import(") + """
D(8);import(process.argv[1]).then(S=>{const o=[];for(const [a,c] of JSON.parse(process.argv[2])){const A=a&&S.cleanWk(a),C=c&&S.cleanWk(c);o.push([S.mergeWk(A,C)||null,S.mergeWk(C,A)||null,Profile.mergeAll(Object.assign({coins:1},A&&{wk:A}),Object.assign({coins:1},C&&{wk:C}),{coins:1}).wk||null])}
o.push(S.cleanWk({w:20270111,d:[15,15,15,15,15,15,15],r:3,f:[20270111,20270105,20200106,'x',20261228]}),S.cleanWk({w:20261228,d:[99,-1,'a'],r:9}),S.cleanWk([])||null);
const c=S.clean({coins:5,last:'2027-01-05',fr:2,mis:{d:'2027-01-05',u:1,got:{u:1,i3:1,zz:1}},wk:{w:20270104,d:[15],r:0,f:[]}});o.push([c.fr,c.mis.u,c.mis.got,c.wk.w,'fr' in JSON.parse(JSON.stringify(S.clean({fr:9})))]);console.log(JSON.stringify(o))})""",
                 (PG / "functions/api/profile.js").as_uri(), json.dumps(pairs))
        for i, (x, y, d) in enumerate(o[:-4]):
            self.assertEqual(x, y, i)
            self.assertEqual(x, d, i)
        self.assertEqual((o[2][0]["d"][1], o[2][0]["r"], o[2][0]["f"]), (11, 2, [20261228]))
        self.assertEqual((o[3][0]["w"], o[3][0]["r"], o[3][0]["f"]), (20270104, 0, [20261228]))
        self.assertEqual(o[4][0]["f"], [20261228, 20270104])
        self.assertEqual(o[5], {"w": 0, "d": E, "r": 0, "f": [20261228]}, "아직 안 온 주·월요일이 아닌 날은 버린다")
        self.assertEqual(o[6], {"w": 20261228, "d": [15] + E[1:], "r": 3, "f": []})
        self.assertIsNone(o[7])
        self.assertEqual(o[8], [2, 1, {"u": 1, "i3": 1}, 20270104, False])

    def test_isle_mission_and_frames(self):
        o = node(self.js + """
const o=[],t=e=>{set({});Bonus.played('eightsome',e);return !!(st().mis.t||{}).eightsome};
o.push(t({place:3,places:8}),t({place:4,places:8}),t({place:2,places:2}),t({place:1,places:2,win:true}),t({duel:true,place:2,places:2}),t({duel:true,win:true,place:1,places:2}),t());
o.push([0,1,2,3,6,10,50].map(n=>Bonus.frOf(n)),Bonus.frOf(3,0),Bonus.frOf(3,4),Bonus.frOf(10,1),Bonus.frOf(1,null));console.log(JSON.stringify(o))""")
        self.assertEqual(o, [True, False, False, True, False, True, False, [0, 1, 1, 2, 3, 4, 4], 0, 2, 1, 1])


if __name__ == "__main__":
    unittest.main()

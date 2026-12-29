"""에잇섬 12/29 묶음: 고친 규칙과 화면 자리가 되돌아오지 않게 지킴."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "playground"
APP = ROOT / "static" / "duel-app"

JS = """
global.window=global;require(process.argv[1]);const S=window.ISLE_SIM,R={};
let n=0,out=0;
for(const seed of [5,7]){const st=S.createMatch(seed,{mode:'ffa'}),w=st.world;
 for(let k=1;k<7;k++){const r=w.rooms[k*2],f=st.fighters[k];f.fallT=0;f.x=r.x;f.z=r.z;f.y=r.fy;f.slots[0]={w:'rifle',tier:0,mag:10};
  const c=st.pickups.length;S.applyDamage(st,null,f,500,{});for(const p of st.pickups.slice(c)){n++;if(S.roomAt(w,p.x,p.z,0)!==r.i)out++;}}}
R.drops=n;R.outside=out;
{let into=0,left=0,m=0;for(const map of ['','town'])for(const seed of [5,7]){const st=S.createMatch(seed,{mode:'ffa',map}),w=st.world;   // 바깥벽에 붙어 쓰러진 사람 / 방 구석에서 쓰러진 사람
 for(const r of w.rooms.slice(0,14))for(const off of [0.62,-0.5]){const lz=r.hd+off,x=r.x+lz*r.sin,z=r.z+lz*r.cos,y=S.groundAt(w,x,z,r.fy+0.4);if(Math.abs(y-r.fy)>1)continue;
  const from=S.roomAt(w,x,z,0),f=st.fighters[3];Object.assign(f,{x,z,y,fallT:0,alive:true,hp:100,armor:0,placement:0});f.slots=[{w:'rifle',tier:0,mag:10},{w:'pistol',tier:0,mag:5},null];f.ammo.heavy=30;st.over=false;st.aliveCount=8;
  const c=st.pickups.length;S.applyDamage(st,null,f,500,{});for(const p of st.pickups.slice(c)){m++;const to=S.roomAt(w,p.x,p.z,0);if(from<0&&to>=0)into++;if(from>=0&&to!==from)left++;}}}
R.wall=[m,into,left];}
{const st=S.createMatch(5,{mode:'ffa'}),a=st.fighters[0],b=st.fighters[1];a.fallT=b.fallT=0;S.applyDamage(st,a,a,20,{});R.self=a.dmgDone;S.applyDamage(st,a,b,20,{});R.other=a.dmgDone;}
{const st=S.createMatch(5,{mode:'ffa',humans:['a<b>"c\\'`&','<>']});R.names=[st.fighters[0].name,st.fighters[1].name];}
{const a=S.createMatch(77,{mode:'ffa'}),b=S.createMatch(77,{mode:'ffa'}),n=a.pickups.length;S.firstMatch(a);
 R.diff=a.pickups.filter((p,i)=>JSON.stringify(p)!==JSON.stringify(b.pickups[i])).length;R.same=n===b.pickups.length&&a.pickups.length===n;
 const f=a.fighters[0];f.y=S.heightAt(a.world,f.x,f.z);const g=S.nearestPickup(a,f,90,q=>q.kind==='weapon');R.gun=g.w;S.pickUp(a,f,g);R.ammo=f.ammo[S.WEAPONS.smg.ammo];
 const f2=b.fighters[0];f2.y=f.y;const g2=S.nearestPickup(b,f2,90,q=>q.kind==='weapon');S.pickUp(b,f2,g2);R.ammo3=f2.ammo[S.WEAPONS[g2.w].ammo]||0;}
{require(process.argv[2]);const D=window.ISLE_DAILY,L=[{nick:'🦊 달빛여우',score:7310},{nick:'🦦 파란수달',score:6210},{nick:'새벽펭귄',score:4210}];
 R.what=[7310,6610,4210,10].map(D.whatOf);R.owner=D.ownerOf(L,'x');R.empty=D.ownerOf([],'x');R.fail=D.ownerOf(null,'x');
 R.up=D.rivalOf(L,'새벽펭귄');R.none=D.rivalOf(L,'없는사람');R.top=D.rivalOf(L,L[0].nick);R.zero=D.rivalOf([],'x');
 R.roundtrip=[];for(let p=1;p<=8;p++)for(let k=0;k<=(p===1?7:Math.min(6,9-p));k++){const w=D.whatOf(D.scoreOf(p,k,200,50));if(w!==p+'위, 처치 '+k+'명')R.roundtrip.push([p,k,w]);}}
console.log(JSON.stringify(R));
"""


def read(name):
    return (APP / name).read_text(encoding="utf-8")


def css_rule(css, sel):
    m = re.search(r"^" + re.escape(sel) + r" \{([^}]*)\}", css, re.M)
    return {k: float(v) for k, v in re.findall(r"(right|bottom|width|height): (\d+)px", m.group(1))}


@unittest.skipUnless(shutil.which("node"), "node 없음")
class SimTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        out = subprocess.run(["node", "-e", JS, str(APP / "island-sim.js"), str(APP / "island-daily.js")], capture_output=True, text=True, timeout=120)
        if out.returncode:
            raise AssertionError(out.stderr[-2000:])
        cls.r = json.loads(out.stdout.strip().splitlines()[-1])

    def test_items_dropped_in_a_house_stay_in_the_room(self):
        self.assertGreater(self.r["drops"], 6)
        self.assertEqual(self.r["outside"], 0)

    def test_items_do_not_pass_through_the_house_wall(self):
        n, into, left = self.r["wall"]
        self.assertGreater(n, 60)
        self.assertEqual((into, left), (0, 0))

    def test_tap_to_skip_never_presses_a_result_button(self):
        js = read("island.js")
        self.assertIn("downT < resT || performance.now() - resT < 600", js)
        self.assertRegex(js, r'"pointerup", e => \{ if \(skipId != null')

    def test_low_phone_map_leaves_room_for_the_buttons(self):
        css = read("island.css")
        maps = {int(h): int(w) for h, w in re.findall(r"max-height: (\d+)px\) \{ body\.mob:not\(\.mapbig\) #minimap \{ width: (\d+)px", css)}
        top = 8  # 지도 위 여백
        for vh in (300, 312, 320, 331, 340):
            size = min([w for h, w in maps.items() if vh <= h] or [124])
            for sel in ("#tb-swap", "#tb-ads"):
                r = css_rule(css, sel)
                self.assertGreaterEqual(vh - r["bottom"] - r["height"], top + size - 1, (vh, sel))

    def test_falling_people_hang_from_the_chute(self):
        js = read("island.js")
        self.assertIn('else if (f.fallT > 0) anim = "idle"', js)
        self.assertIn("hangBones(G, T, rig.hang", js)

    def test_daily_run_does_not_use_up_the_first_two_matches(self):
        js = read("island.js")
        self.assertIn("coachLoad().s < 2", js)
        self.assertIn("st._fn = ++h.s", js)

    def test_own_damage_is_not_counted_as_dealt(self):
        self.assertEqual(self.r["self"], 0)
        self.assertGreater(self.r["other"], 0)

    def test_player_names_are_plain_text(self):
        for name in self.r["names"]:
            self.assertTrue(name)
            self.assertNotRegex(name, r"[<>&\"'`]")

    def test_first_match_helps_only_with_the_first_gun(self):
        self.assertEqual(self.r["gun"], "smg")
        self.assertGreaterEqual(self.r["ammo"], 112)
        self.assertTrue(self.r["same"])
        self.assertLessEqual(self.r["diff"], 2)  # 총 하나와 그 옆 탄 하나만 바뀜
        self.assertLess(self.r["ammo3"], 112)

    def test_owner_and_rival_come_from_real_records(self):
        r = self.r
        self.assertEqual(r["what"], ["1위, 처치 1명", "2위, 처치 6명", "4위, 처치 2명", "8위, 처치 0명"])
        self.assertEqual(r["roundtrip"], [])
        self.assertEqual((r["owner"]["name"], r["owner"]["me"]), ("달빛여우", False))
        self.assertEqual(r["empty"]["name"], "")
        self.assertIsNone(r["fail"])  # 못 불러오면 '빈자리'라고도 하지 않음
        self.assertEqual(r["up"]["nick"], "파란수달")
        self.assertEqual(r["none"]["nick"], "새벽펭귄")
        self.assertTrue(r["top"]["own"])
        self.assertIsNone(r["zero"])


class SourceTest(unittest.TestCase):
    def test_driver_input_is_cleared_before_throws(self):
        sim = read("island-sim.js")
        lines = [x for x in sim.splitlines() if "f.seat === 0) { inp.fire = false; inp.throw = false" in x]
        self.assertEqual(len(lines), 1)

    def test_today_uses_korean_date(self):
        self.assertIn("Date.now() + 9 * 3600e3", read("island-prog.js"))

    def test_last_match_counts_when_closed(self):
        js = (ROOT / "games" / "eightsome" / "game.js").read_text(encoding="utf-8")
        close = js[js.index("function close()"):].split("\n", 1)[0]
        self.assertLess(close.index("CHK()"), close.index("ov.remove()"))

    def test_everyone_falls_under_a_canopy(self):
        js = read("island.js")
        self.assertIn("updateChutes(dt);", js)
        self.assertRegex(js, r"fighterVis\.length = 0; emptyRigBin\(\); dropChutes\(\);")  # 새 판에서 지난 판 천이 안 남게


class PhoneButtonTest(unittest.TestCase):
    """폰 740×340 기준. 손에 든 총 몸통은 오른쪽 끝에서 155px 안으로, 바닥에서 70px 위로 안 들어온다."""

    NAMES = ["#tb-fire", "#tb-ads", "#tb-jump", "#tb-crouch", "#tb-swap", "#tb-reload", "#tb-use"]

    def test_no_overlap_and_gun_is_clear(self):
        css = read("island.css")
        box = {n: css_rule(css, n) for n in self.NAMES}
        c = {n: (b["right"] + b["width"] / 2, b["bottom"] + b["height"] / 2, b["width"] / 2) for n, b in box.items()}
        for i, a in enumerate(self.NAMES):
            self.assertGreaterEqual(box[a]["width"], 48)
            for b in self.NAMES[i + 1:]:
                d = ((c[a][0] - c[b][0]) ** 2 + (c[a][1] - c[b][1]) ** 2) ** 0.5
                self.assertGreaterEqual(d + 0.5, c[a][2] + c[b][2], (a, b))
        for n in self.NAMES:
            if box[n]["bottom"] < 70:
                self.assertLess(box[n]["right"] + box[n]["width"], 80, n)


if __name__ == "__main__":
    unittest.main()

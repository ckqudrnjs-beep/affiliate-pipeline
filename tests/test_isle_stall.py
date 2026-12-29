"""에잇섬 '판 도중 멈춰서 새로고침' 막기(2026-12-25).
- 앞 판의 늦은 결과 창이 새 판을 건드리지 않는가, 같은 단추를 두 번 눌러도 판이 갈리지 않는가
- 그림 한 장의 어느 칸이 고장 나도 그리기까지 가는가, 고장 난 사건이 되풀이되지 않는가
- 끝나지 않을 수 있는 각도 되풀이가 남아 있지 않은가
- 봇 하나의 판단이 고장 나도 판이 계속 가는가, 험한 입력으로 여러 판을 돌려도 오류·NaN·안 끝나는 판이 없는가"""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

DUEL = Path(__file__).resolve().parents[1] / "playground" / "static" / "duel-app"
JS = (DUEL / "island.js").read_text(encoding="utf-8")
NET = (DUEL / "island-net.js").read_text(encoding="utf-8")


def node(src, *a, timeout=280):
    r = subprocess.run(["node", "-e", src, *map(str, a)], capture_output=True, text=True, timeout=timeout)
    if r.returncode:
        raise AssertionError(r.stderr[-2000:])
    return json.loads(r.stdout.strip().splitlines()[-1])


def func(name, src=JS):
    """들여쓰기 두 칸짜리 함수 하나를 통째로(한 줄짜리면 그 줄만)."""
    i = src.index(f"\n  function {name}(") + 1
    line = src[i:src.index("\n", i)]
    if line.rstrip().endswith("}") or re.search(r"\}\s*(//.*)?$", line):
        return line
    return src[i:src.index("\n  }", i) + 4]


class Flow(unittest.TestCase):
    def test_late_result_only_for_its_own_match(self):
        self.assertNotIn("setTimeout(showResult", JS)
        self.assertRegex(JS, r"const end = st; st\._shownEnd = true; setTimeout\(\(\) => \{ if \(st === end && started && !inMatch\)")
        self.assertIn("resultShown = false;", func("enterMatch"))

    def test_again_button_ignores_repeat_clicks(self):
        i = JS.index('$("btn-again").addEventListener("click"')
        h = JS[i:i + 1200]
        self.assertLess(h.index("if (againT || startingMatch) return;"), h.index("newMatch("))
        self.assertIn("againT = setTimeout(() => { againT = 0;", h)

    def test_new_match_is_never_left_paused(self):
        # 새 판은 멈춘 채 만들어지고 enterMatch 만 풂 → 만들 때 '판 중'을 꺼야 startPlay 가 그냥 돌아가지 않음(같이 하기에서 창을 가린 사이 끝난 판 → 한 판 더)
        self.assertRegex(func("startPlay"), r"startingMatch \|\| inMatch\) return;")
        self.assertRegex(JS, r"st\.paused = true; inMatch = false;")
        self.assertIn("st.paused = false;", func("enterMatch"))

    def test_watchdog_covers_missing_result_and_stuck_pause(self):
        t = func("rescueTick")
        self.assertIn('part("결과", showResult)', t)
        self.assertIn("RZ.pz >= 4", t)


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Guards(unittest.TestCase):
    def test_soldier_bodies_are_freed_when_dropped(self):
        # 라운드 사이 새 몸·운전석 몸: 장면에서 빼기만 하고 기하·뼈 그림을 안 지워 판을 이어 할수록 쌓였음
        for ln in JS.splitlines():
            if re.search(r"scene\.remove\((?:fv\.rig|selfRig|winRig|driveRig)\.group\)", ln) and "setCos(" not in ln:
                self.assertRegex(ln, r"disposeFighterMats\(|rigBin\.push\(", ln.strip()[:120])
        # 라운드 사이에는 한 라운드 뒤에 지움: 바로 지우면 셰이더까지 버려져 새 몸에서 다시 번역(판 도중 멈칫)
        d = func("duelResetRoundVis")
        self.assertLess(d.index("emptyRigBin();"), d.index("rigBin.push("))
        self.assertIn("emptyRigBin();", func("matchSteps", JS.replace("function* ", "function ")))

    def test_frame_always_reaches_render(self):
        f = func("frame")
        tail = f[f.index("hurtFlash = Math.max"):]
        # 그리기 앞의 큰 칸은 모두 막이 안에서 부름
        for name in ["updateCamera", "updateFragAim", "updateFighters", "updatePickups", "updateFx", "updateHud", "drawMinimap", "updateCompass"]:
            self.assertNotRegex(tail, rf"(?<![\w\", ]){name}\(", name)
            self.assertRegex(tail, rf'(?:part|hardPart)\("[^"]+", {name}\b', name)
        self.assertIn('hardPart("그리기", render)', tail)
        self.assertIn('hardPart("판 계산", simStep)', f)
        self.assertTrue(f.rstrip().endswith("return true;\n  }"))

    def test_loop_counts_only_whole_frames(self):
        src = "const window={reportError(){}},RZ={err:0},PF={},st=null;let rafNo=0,plan=[],i=0,boot=[];const requestAnimationFrame=()=>{},bbMark=()=>{},riRestore=()=>{},selfRestart=w=>boot.push([w,i]);"
        src += "const OOPS = { n: 0, by: Object.create(null), first: '', bad: false };" + func("oops") + "\n" + func("part") + "\n" + func("hardPart") + "\n"
        src += "function frame(){const p=plan[i%plan.length];if(p==='skip')return;if(p==='hard')hardPart('그리기',()=>{throw new Error('x')});if(p==='soft')part('지도',()=>{throw new Error('y')});if(p==='throw')throw new Error('z');return true}\n"
        src += func("loop") + "\nconst run=(p,n)=>{plan=p;boot=[];RZ.err=0;for(i=0;i<n;i++)loop(0);return boot.length};"
        src += "console.log(JSON.stringify([run(['hard'],60),run(['hard','skip'],120),run(['throw'],60),run(['soft'],200),run(['hard','ok'],200),OOPS.first]))"
        # 큰 고장은 40장 연달아면 한 번 다시 엶(건너뛴 장이 끼어도). 작은 고장·가끔 나는 고장은 판을 버리지 않음
        self.assertEqual(node(src), [1, 1, 1, 0, 0, "그리기: x"])

    def test_near_pickups_show_on_slow_frames(self):
        # 느린 장(22fps 아래)마다 물건 놓기를 통째로 건너뛰어, 느린 폰에서는 눈앞의 총도 안 보일 수 있었음
        self.assertIn('part("물건 놓기", streamPickups, realDt >= 0.045);', JS)
        self.assertRegex(func("streamPickups"), r"rBuild = ld \|\| slow \? \d+")

    def test_town_pickups_follow_painted_ground(self):
        # 소금장터 바닥 그림(island-town.js)이 계산 땅과 다른 높이면 물건·그늘·등급 빛도 같이 옮겨야 함(안 그러면 마당에서 총 밑 빛이 사라짐)
        town = (DUEL / "island-town.js").read_text(encoding="utf-8")
        lift = func("paveLift")
        for mark, key in [("T.blocks", 'flat("pavers", r, G + 0.06'), ("T.yards", 'flat("yard", y.r, G + 0.075'), ("T.al", 'flat("yard", a.r, G + 0.075'), ("T.lots", 'r, G + 0.085'), ("T.streets", 'flat("asphalt", r, G - 0.04')]:
            self.assertIn(key, town); self.assertIn(mark, lift)
            self.assertIn(("-" if " - " in key else "") + key.split()[-1], lift)

    def test_broken_event_is_dropped_not_repeated(self):
        b = func("processEvents")
        self.assertIn("for (const e of st.events.splice(0)) { try {", b)
        self.assertIn('catch (err) { oops("사건 " + e.type, err, false); }', b)

    def test_angles_fold_in_one_step(self):
        for name, s in (("island.js", JS), ("island-net.js", NET)):
            self.assertNotRegex(s, r"while \(\w+ ?> ?(Math\.PI|180)\)", name)
        w = func("angWrap")
        out = node(w + "\nconst a=[0,3,-3,4,-4,7,-7,100,-100].map(v=>{const r=angWrap(v);return Math.abs(r)<=Math.PI+1e-9&&Math.abs(Math.sin(r)-Math.sin(v))<1e-9&&Math.abs(Math.cos(r)-Math.cos(v))<1e-9});console.log(JSON.stringify([a.every(Boolean),Math.abs(angWrap(1e300))<=Math.PI,angWrap(Infinity),angWrap(NaN)]))")
        self.assertEqual(out, [True, True, 0, 0])

    def test_hang_watcher(self):
        """다른 일꾼: 판을 하는 중 6초 넘게 소식이 없으면 어느 칸인지 적고, 풀리면 '풀림'을 덧붙임. 잠들었다 깬 컴퓨터·가린 창은 세지 않음."""
        code = re.search(r"const src = `(.+?)`;", func("bbStart"), re.S).group(1)
        src = "const code=" + json.dumps(code) + r""";
let T=0,tick,box={},log=[];const store={get:k=>{const r={result:box[k]};Promise.resolve().then(()=>r.onsuccess&&r.onsuccess());return r},put:(v,k)=>{box[k]=v},delete:k=>{delete box[k]}};
const g={performance:{now:()=>T},indexedDB:{open(){const r={result:{transaction:()=>({objectStore:()=>store}),createObjectStore(){}}};setTimeout(()=>r.onsuccess(),0);return r}},setInterval:f=>{tick=f},postMessage:m=>log.push(m),Date};
const send=new Function(...Object.keys(g),code+';return d=>onmessage({data:d})').call(null,...Object.values(g));
setTimeout(()=>{const run=n=>{for(let i=0;i<n;i++){T+=1000;tick()}};const out=[];
 run(3);send({on:true,info:'3판째 섬 40초'});send('step');run(5);out.push(box.last||null);run(3);out.push(box.last&&[box.last.k,box.last.info,box.last.s>=6]);
 send('rest');out.push(box.last.back);box={};T+=60000;tick();run(3);out.push(box.last||null);send({on:false,info:''});run(20);out.push(box.last||null);console.log(JSON.stringify(out))},20);"""
        self.assertEqual(node(src), [None, ["step", "3판째 섬 40초", True], 1, None, None])


SOAK = r"""
global.window=global;const D=process.argv[1]+'/';for(const f of ['island-town.js','island-arena.js','island-sim.js'])try{require(D+f)}catch(e){if(f.includes('sim'))throw e}
const S=ISLE_SIM,out={bad:[],open:[],err:0,ev:0};
const C=[['ffa','',''],['duo','town','tide'],['squad4','','snipe'],['duel1','','','roof'],['duel2','','','bath'],['ffa','town','']];
C.forEach(([mode,map,rule,dmap],g)=>{const st=S.createMatch(9001+g*77,{mode,map,rule,dmap,botsOn:true,loadout:['rifle.pistol']});let q=g*31+7;const R=()=>{q=(q*1664525+1013904223)%4294967296;return q/4294967296};
 const p=st.fighters[0];let n=0,I=S.blankInput();while(!st.over&&n<60*(dmap?900:700)){if(n%20===0){I=S.blankInput();I.mx=R()*2-1;I.mz=1;I.yaw=(R()*2-1)*(R()<.05?1e6:7);I.pitch=R()*3-1.5;for(const k of ['fire','jump','use','reload','throw','smoke','enter','sprint','crouch'])I[k]=R()<.3;I.slot=R()*6|0;if(!dmap&&p.alive&&p.veh<0&&st.vehicles.length&&R()<.1){const v=st.vehicles[R()*st.vehicles.length|0];p.x=v.x+1.5;p.z=v.z}}
  Object.assign(p.input,I);S.step(st,1/60);n++;out.ev=Math.max(out.ev,st.events.length);if(n%5===0)st.events.length=0;
  if(n%300===0)for(const f of st.fighters)if(!isFinite(f.x+f.y+f.z+f.hp+f.yaw))out.bad.push([mode,n,f.id])}
 if(!st.over)out.open.push(mode+map+rule);out.err+=st._botErr||0});
// 봇 하나가 고장 나도 판은 끝까지
{const st=S.createMatch(5,{mode:'ffa',botsOn:true,noDrop:true}),b=st.fighters[3];Object.defineProperty(b.ai,'state',{get(){throw new Error('고장')},set(){}});const ce=console.error;let said=0;console.error=()=>{said++};window.reportError=null;for(let i=0;i<120;i++){S.step(st,1/60);st.events.length=0}console.error=ce;out.broke=[st._botErr>50,said,+st.time.toFixed(1),st.fighters.filter(f=>f.isBot&&f!==b&&(f.moveSpd>0||f.fallT>0)).length>0]}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Soak(unittest.TestCase):
    def test_rough_play_never_breaks_the_match(self):
        o = node(SOAK, DUEL)
        self.assertEqual(o["bad"], [])
        self.assertEqual(o["open"], [])
        self.assertEqual(o["err"], 0)
        self.assertLess(o["ev"], 800)
        self.assertEqual(o["broke"], [True, 1, 2.0, True])


if __name__ == "__main__":
    unittest.main()

"""5락실 순위: 서버가 바빠도 오늘 낸 기록이 사라지지 않기(2026-12-28 시험관 지적을 고친 것).
진짜 순위 코드(COMMON_JS + RANK_JS)를 가짜 브라우저와 가짜 서버 위에서 돌린다."""
import importlib.util
import json
import shutil
import subprocess
import unittest
from pathlib import Path

PG = Path(__file__).resolve().parents[1] / "playground"
spec = importlib.util.spec_from_file_location("pg_build_rank", PG / "build.py")
pg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pg)

RUN = r"""
const vm=require('vm'),src=require('fs').readFileSync(0,'utf8'),LS={},out={};
// 서버: 'ok' 받음 · 'busy' 503 · 'cut' 연결 끊김 · 'no' 점수를 안 받음(400) · 'wait' 답이 늦음(풀어 줄 때까지)
let mode='ok',sent=[],hold=[];
const ans=(status,j)=>({ok:status===200,status,json:async()=>j});
function serve(url,o){if(!o||o.method!=='POST')return Promise.resolve(ans(200,[]));const s=JSON.parse(o.body).score;sent.push(s);
  if(mode==='cut')return Promise.reject(new Error('cut'));if(mode==='wait')return new Promise(r=>hold.push(()=>r(ans(200,{ok:1}))));
  return Promise.resolve(mode==='ok'?ans(200,{ok:1}):mode==='no'?ans(400,{msg:'x'}):ans(503,{}))}
function open(prof){const el=()=>({style:{},dataset:{},textContent:'',innerHTML:''}),ids={};
  const w={console,setTimeout,setInterval:()=>0,URLSearchParams,TITLES:[],NCOLORS:[],profileNickOk:()=>false,fetch:serve,addEventListener(){},location:{pathname:'/games/tower',search:'',origin:''},
    localStorage:{getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}},
    document:{addEventListener(){},getElementById:i=>ids[i]||(ids[i]=el()),querySelectorAll:()=>[],querySelector:()=>null}};
  w.window=w;if(prof)w.Profile={code:()=>prof};vm.createContext(w);vm.runInContext(src+';this.day=KST;this.top=()=>dayBest("tower")',w);return w}
const tick=()=>new Promise(r=>setTimeout(r,5)),pend=()=>LS.nr_pend_tower?JSON.parse(LS.nr_pend_tower).s:0,clear=()=>{for(const k in LS)delete LS[k];sent=[];hold=[]};
(async()=>{
  // 서버가 바쁜 날: 높은 기록 뒤에 낮은 기록을 내도 '오늘 최고'는 높은 쪽
  for(const m of ['busy','cut']){clear();mode=m;const w=open();await tick();await w.submitScore(5731.9);await w.submitScore(785);out[m]=[pend(),w.top(),LS['nr_best_tower_'+w.day]||0];
    // 다시 열어도 아직 바쁘면 그대로 기다린다
    const w2=open();await tick();out[m].push(pend(),w2.top());
    // 서버가 살아나면 올리고, 기다리던 것을 지우고, '오늘 최고'로 남긴다
    mode='ok';sent=[];const w3=open();await tick();out[m].push(sent.join(),pend(),+LS['nr_best_tower_'+w3.day],w3.top());}
  // 올리는 사이에 창을 닫으면(답이 오기 전) 기록은 아직 이 기기에 있다
  clear();mode='busy';let w=open();await tick();await w.submitScore(900);mode='wait';open();await tick();out.closed=pend();
  // 실패한 뒤 같은 창에서 다시 올려 성공하면 기다리던 기록은 지운다(다음에 열 때 또 보내지 않게)
  clear();mode='busy';{const x=open();await tick();await x.submitScore(900);mode='ok';await x.submitScore(950);const p1=pend();sent=[];open();await tick();out.again=[p1,sent.join()]}
  // 못 올린 높은 기록은 같은 화면에서 낮은 점수가 올라갈 때 같이 올라간다
  clear();mode='busy';{const x=open();await tick();await x.submitScore(5000);mode='ok';sent=[];await x.submitScore(800);out.same=[sent.join(),pend(),+LS['nr_best_tower_'+x.day]]}
  // 올리는 도중(답이 오기 전)에도 기록은 이 기기에 적혀 있다
  clear();mode='wait';{const x=open();await tick();x.submitScore(700);await tick();out.early=pend()}
  // 기다리던 기록을 올리는 사이에 더 높은 기록을 냈는데 그건 못 올렸다면, 앞 답이 와도 높은 기록은 남는다
  clear();mode='busy';w=open();await tick();await w.submitScore(900);mode='wait';w=open();await tick();const go=hold.pop();mode='busy';await w.submitScore(1500);go();await tick();out.higher=[pend(),+LS['nr_best_tower_'+w.day],w.top()];
  // 서버가 안 받는 점수(400)는 계속 다시 보내지 않는다
  clear();mode='busy';w=open();await tick();await w.submitScore(900);mode='no';open();await tick();sent=[];open();await tick();out.refused=[pend(),sent.length];
  // 어제 못 올린 기록은 오늘 판에 섞이지 않는다
  clear();mode='ok';LS.nr_pend_tower=JSON.stringify({d:'2026-01-01',s:9999});w=open();await tick();out.old=[pend(),w.top(),sent.length];
  // 깨진 저장이어도 게임이 멈추지 않고 새 기록을 받는다
  out.broken=[];for(const x of ['{oops','null','7','[]','"a"']){clear();LS.nr_pend_tower=x;mode='busy';w=open();await tick();await w.submitScore(300);out.broken.push([pend(),w.top()])}
  // 보통 날: 한 번만 올리고, 더 낮은 점수는 보내지 않는다
  clear();mode='ok';w=open();await tick();await w.submitScore(700);await w.submitScore(650);await w.submitScore(701);out.normal=[sent.join(),pend(),w.top()];
  console.log(JSON.stringify(out));
})();
"""


class RankKeep(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node 없음")
    def test_records_survive_a_busy_server(self):
        r = subprocess.run(["node", "-e", RUN], input=pg.COMMON_JS + pg.RANK_JS, capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-900:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        for m in ("busy", "cut"):
            self.assertEqual(o[m], [5731, 5731, 0, 5731, 5731, "5731", 0, 5731, 5731], m)
        self.assertEqual(o["closed"], 900, "서버가 받았다고 답하기 전에는 지우지 않는다")
        self.assertEqual(o["again"], [0, ""], "다시 올려 성공한 뒤에는 대기 기록이 남지 않는다")
        self.assertEqual(o["same"], ["800,5000", 0, 5000], "대기 중인 높은 기록도 같이 올린다")
        self.assertEqual(o["early"], 700, "답이 오기 전에 창을 닫아도 남도록 먼저 적는다")
        self.assertEqual(o["higher"], [1500, 900, 1500])
        self.assertEqual(o["refused"], [0, 0])
        self.assertEqual(o["old"], [0, 0, 0])
        self.assertEqual(o["broken"], [[300, 300]] * 5)
        self.assertEqual(o["normal"], ["700,701", 0, 701])

    def test_games_with_their_own_best_line_use_it(self):
        """첫 화면이나 끝 화면에 '오늘 최고'를 스스로 쓰는 게임은 못 올린 기록까지 보는 dayBest 를 쓴다."""
        for p in [*PG.glob("games/*/game.js"), *PG.glob("static/js/*.js")]:
            s = p.read_text(encoding="utf-8")
            self.assertNotIn("getItem('nr_best_", s, f"{p.name}: nr_best_ 를 직접 읽지 말고 dayBest('<게임>')")


if __name__ == "__main__":
    unittest.main()

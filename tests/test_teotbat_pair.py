"""할머니 텃밭 파 옆자리(3회차 3번): 10일부터, 같은 줄 바로 옆만, 한 칸에 짝 하나, 값과 자람은 그대로."""
import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = ROOT / "playground/static/js"

CODE = r"""
const fs=require('fs');global.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
global.window=global;global.addEventListener=()=>{};global.document={addEventListener(){}};global.location={hash:''};
global.matchMedia=()=>({matches:false});global.dispatchEvent=()=>{};global.Event=function(){};
window.TBArt={P:{},PEOPLE:{},MAG:{},CROP:{},BUNDLE:{},ICON:{},TILE:{},SND:{},hash:()=>0};
eval(fs.readFileSync(process.argv[1],'utf8'));const T=window.TeotbatGame._test,o={},C={j:'jjokpa',y:'yeolmu',s:'sangchu',g:'gamja'};
const F=t=>[...t.replace(/ /g,'')].map(k=>k==='.'?{s:1,c:'',g:0}:{s:2,c:C[k],g:1}),P=(t,d,c)=>T.pairs(F(t),d,i=>i<12?4:(c||3));
o.basic=P('jy.. .... ....',10);o.early=P('jy.. .... ....',9);o.both=P('yjs. .... ....',10);o.wrap=P('...j y... ....',10);o.down=P('j... y... ....',10);
o.none=P('jj.. yy.. gj..',10);o.two=P('jyj. .... ....',10);o.bed=P('.... .... ...j y.. ...',12);o.third=P('.... .... .... .js ...',12);
const S=T.fresh();S.day=12;Object.assign(S.plots[0],{s:2,c:'jjokpa',g:4,q:3});Object.assign(S.plots[1],{s:2,c:'sangchu',g:3,q:2,lc:0});T.set(S);T.pull(0);T.pull(1);
o.inv=[S.inv.jjokpa,S.inv.sangchu,S.plots[0].s,S.plots[1].c,S.plots[1].g,T.valid(S)];console.log(JSON.stringify(o));
"""


@pytest.mark.skipif(not shutil.which("node"), reason="node 없음")
def test_pairs():
    r = subprocess.run(["node", "-e", CODE, str(JS / "teotbat.js")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr[-800:]
    o = json.loads(r.stdout)
    assert o["basic"] == {"0": 1, "1": 0} and o["early"] == {}
    assert o["both"] == {"0": 1, "1": 0}, "한 칸에 짝 하나"
    assert o["wrap"] == {} and o["down"] == {} and o["none"] == {} and o["bed"] == {}
    assert o["two"] == {"0": 1, "1": 0} and o["third"] == {"13": 14, "14": 13}
    assert o["inv"] == [[0, 0, 0, 1], [0, 0, 1, 0], 1, "sangchu", 2, True], "값·품질·상추 두 번째 거두기는 그대로"


def test_field_draws_lean_and_sync_keeps_it():
    f, t = (JS / "teotbat-fa-field.js").read_text(encoding="utf-8"), (ROOT / "tools/teotbat_art_sync.py").read_text(encoding="utf-8")
    assert "p.lean * (p.st * 4 + sw)" in f and "p.lean * (p.st * 4 + sw)" in t

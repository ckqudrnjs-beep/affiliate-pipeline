import sys, html
import os, importlib
P=importlib.import_module(os.environ.get('PIN_DATA','data')).P
from mock import MOCK
CSS='''*{box-sizing:border-box;margin:0;padding:0}body{width:1000px;height:1500px;font-family:Inter,sans-serif;overflow:hidden}
.pin{width:1000px;height:1500px;padding:70px 72px;position:relative;overflow:hidden;display:flex;flex-direction:column}
.dark{background:#142338;color:#fff}.light{background:#e8eee9;color:#14202e}
.pin.decks.dark{background:#171c1a}
.top{display:flex;justify-content:space-between;font-size:22px;font-weight:600}.top .b{display:flex;align-items:center;gap:10px}.top .b i{width:22px;height:22px;border-radius:6px;background:#2fbf6c;display:inline-block}
.top .dl{color:#2fbf6c}.dark .top .dl{color:#5fe39a}
.eye{margin-top:70px;font-size:24px;letter-spacing:3px;font-weight:700;color:#1f8a4c}.dark .eye{color:#5fe39a}
h1{font-family:"Inter Display",Inter;font-weight:800;font-size:84px;line-height:1.02;letter-spacing:-2px;margin-top:22px}
.sub{font-size:32px;line-height:1.35;margin-top:26px;opacity:.82;max-width:820px}
.stage{flex:1;position:relative;margin-top:50px}
.stage .wrap{position:absolute;left:0;right:0;top:0;transform-origin:top left}
.zoom .stage .wrap{transform:scale(1.55);left:-60px;top:-20px}
.foot{display:flex;gap:14px;margin-top:30px;position:relative;z-index:2}.foot span{background:#2fbf6c;color:#0b2416;font-weight:700;font-size:24px;padding:12px 22px;border-radius:40px}
.foot span.g{background:#14202e;color:#fff}
.list{margin-top:60px;display:flex;flex-direction:column;gap:26px}.list div{display:flex;gap:24px;align-items:center;font-size:40px;font-weight:600}
.list div i{flex:none;width:58px;height:58px;border-radius:50%;background:#2fbf6c;color:#0b2416;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800}
.peek{position:absolute;left:120px;right:-120px;top:50px;transform:rotate(-4deg);opacity:.95}
.sheet{background:#fff;color:#14202e;border-radius:18px;padding:34px;box-shadow:0 30px 60px rgba(0,0,0,.28);font-size:18px}
.sheet.dark{background:#22282a;color:#fff}
.st{font-weight:800;font-size:30px;display:flex;justify-content:space-between;align-items:baseline}.st span{font-size:18px;font-weight:600;opacity:.55}
.ss{font-size:17px;opacity:.6;margin:8px 0 18px}
.hr{display:flex;align-items:center;gap:3px;margin:3px 0}.hr b{width:44px;font-size:14px;opacity:.6}.hr i{width:21px;height:21px;border-radius:4px;display:block}
.legend{display:flex;gap:6px;align-items:center;font-size:14px;opacity:.7;margin-top:14px;justify-content:flex-end}.legend i{width:16px;height:16px;border-radius:3px;display:block}
table.cal{width:100%;border-collapse:collapse;margin-top:18px;table-layout:fixed}.cal th{background:#14202e;color:#fff;font-size:15px;padding:8px}.cal td{border:1px solid #dfe5e1;height:108px;vertical-align:top;padding:6px}
.cal td.x{background:#f4f6f5}.cal u{text-decoration:none;font-weight:700;font-size:15px;display:block;margin-bottom:5px}.cal em{display:block;font-style:normal;font-size:12px;font-weight:600;padding:3px 5px;border-radius:4px;margin-top:3px}
.gr{display:grid;grid-template-columns:330px 1fr 60px 110px;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid #eef1ef;font-size:19px}
.bar{height:14px;background:#eef1ef;border-radius:8px;overflow:hidden}.bar i{display:block;height:100%;background:#1f8a4c}
.gr em{font-style:normal;font-size:15px;font-weight:700;padding:5px 8px;border-radius:6px;text-align:center}
.qs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:20px}.q{background:#e3f3e8;border-radius:10px;padding:14px}.q b{display:block;font-size:24px;color:#1f8a4c}.q span{font-size:15px;opacity:.7}
.kps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0}.kp{background:#f1f5f2;border-radius:10px;padding:14px}.kp span{display:block;font-size:14px;opacity:.6}.kp b{font-size:28px}
.bars{display:flex;align-items:flex-end;gap:14px;height:230px;border-bottom:2px solid #dfe5e1}.bars i{flex:1;background:#1f8a4c;border-radius:5px 5px 0 0;display:block}
.mo{display:flex;justify-content:space-around;font-size:14px;opacity:.6;margin-top:8px;word-spacing:30px}
.dks{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}.dk{border-radius:12px;padding:22px;height:200px;position:relative}.dk small{font-size:13px;letter-spacing:2px;opacity:.7}.dk b{display:block;font-size:30px;margin:6px 0 16px}
.dk span{display:block;height:10px;background:rgba(255,255,255,.35);border-radius:5px;margin-top:9px;width:85%}.dkm{position:absolute;right:20px;bottom:20px;display:flex;gap:8px}.dkm i{width:44px;height:30px;background:rgba(255,255,255,.25);border-radius:5px;display:block}
.dk.more{background:#e7c14d;color:#1b1b1b;display:flex;align-items:center}.dk.more b{font-size:28px}
.inv .ih{display:flex;justify-content:space-between}.inv .ih small{display:block;font-size:15px;opacity:.6}.inv .ih b{font-size:24px}.inv .it{font-size:40px;font-weight:800;color:#1f8a4c;text-align:right}
.ib{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:26px 0;background:#f1f5f2;padding:16px;border-radius:10px}.ib small{display:block;font-size:14px;opacity:.6}.ib b{font-size:19px}
.itab{width:100%;border-collapse:collapse;font-size:19px}.itab th{text-align:left;border-bottom:2px solid #14202e;padding:10px 0}.itab td{padding:14px 0;border-bottom:1px solid #eef1ef}.itab td:last-child,.itab th:last-child{text-align:right}
.itot{text-align:right;font-size:22px;margin-top:16px}.itot b{font-size:32px;margin-left:16px}
.trk{display:flex;gap:12px;margin-top:24px}.trk span{padding:10px 16px;border-radius:8px;font-weight:700;font-size:17px}.paid{background:#e3f3e8;color:#1f8a4c}.due{background:#fff4d6;color:#9a6b00}.over{background:#fbe4e1;color:#c2412f}
'''+open('render_css.txt').read()
def page(p,pin):
    mock=MOCK[pin.get("mock",p["mock"])]()
    v=pin["v"]; th=pin["theme"]
    head=f'<div class="top"><div class="b"><i></i>Saved Hours Co.</div><div class="dl">Instant download</div></div><div class="eye">{pin["eye"]}</div>{("<h1>"+html.escape(pin["h"])+"</h1>") if pin.get("h") else ""}'
    if v=="big":
        body=f'<div class="bignum"><b>{html.escape(pin["num"])}</b><span>{html.escape(pin["numlabel"])}</span></div><div class="stage"><div class="peek">{mock}</div></div>'
    elif v=="tips":
        items="".join(f'<div class="tip"><small>TIP {n+1}</small>{html.escape(x)}</div>' for n,x in enumerate(pin["items"]))
        body=f'<div class="tips">{items}</div>'
    elif v=="vs":
        a="".join(f'<li>{html.escape(x)}</li>' for x in pin["before"]); b="".join(f'<li>{html.escape(x)}</li>' for x in pin["after"])
        body=f'<div class="vsbox"><div class="bf"><small>BEFORE</small><ul>{a}</ul></div><div class="af"><small>WITH THE TEMPLATE</small><ul>{b}</ul></div></div><div class="stage"><div class="peek">{mock}</div></div>'
    elif v in("inside","steps"):
        items="".join(f'<div><i>{"✓" if v=="inside" else n+1}</i>{html.escape(x)}</div>' for n,x in enumerate(pin["items"]))
        body=f'<div class="list">{items}</div><div class="stage"><div class="peek">{mock}</div></div>'
    else:
        body=f'<div class="sub">{html.escape(pin["sub"])}</div><div class="stage"><div class="wrap">{mock}</div></div>'
    foot=f'<div class="foot"><span>{p["app"]}</span><span class="g">2027</span><span class="g">Instant download</span></div>'
    return f'<html><head><meta charset=utf-8><style>{CSS}</style></head><body><div class="pin {th} {v} {p["mock"]}">{head}{body}{foot}</div></body></html>'
out=sys.argv[1]; import os,json
os.makedirs(out+"/html",exist_ok=True); names=[]
for p in P:
    for i,pin in enumerate(p["pins"],1):
        n=f'{p["key"]}-{i}-{pin["v"]}'; names.append(n)
        open(f"{out}/html/{n}.html","w").write(page(p,pin))
json.dump(names,open(out+"/names.json","w"))

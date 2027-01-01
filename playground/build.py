"""밸런스게임 놀이터 정적 사이트 생성기.

실행(playground 폴더에서): python build.py dist
Cloudflare Pages: 루트 디렉터리 playground, 빌드 명령 `python build.py dist`, 출력 dist.
"""
from __future__ import annotations

import hashlib
import html
import json
import os
import urllib.request
from urllib.parse import urlparse
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
KST = timezone(timedelta(hours=9))
QID = re.compile(r"^\d{8}-\d$")
# 자동 생성 질문 금지어: 갈등·혐오·정치·성적·참사·실존 인물 비하를 막는 최소한의 안전장치.
BANNED = ("정치", "대통령", "국회", "정당", "남자는", "여자는", "남녀", "페미", "지역감정", "전라도", "경상도", "종교", "교회", "절에", "섹스", "야한", "자살",
          "참사", "사망", "죽", "살인", "혐오", "장애", "흑인", "백인", "조선족", "외국인 노동자")
EMOJI = [("r1", "😂"), ("r2", "🤔"), ("r3", "😱"), ("r4", "👍")]
STAT_MIN = 20    # 질문 페이지에 집계 문장을 붙이는 최소 투표 수(적은 숫자로 단정하지 않기)
REPORT_MIN = 30  # 리포트에 넣는 최소 투표 수
REPORT_NEED = 5  # 리포트 페이지를 만드는 최소 질문 수(내용이 빈약하면 만들지 않음)


def esc(s: str) -> str:
    return html.escape(str(s), quote=True)


def today() -> date:
    return datetime.now(KST).date()


def validate_question(q: dict) -> list[str]:
    e = []
    if not QID.match(q.get("id", "")):
        e.append("id 형식")
    for k in ("a", "b", "note", "date"):
        if not q.get(k):
            e.append(f"{k} 없음")
    if e:
        return e
    if q["id"][:8] != q["date"].replace("-", ""):
        e.append("id 날짜와 date 불일치")
    if not (2 <= len(q["a"]) <= 40 and 2 <= len(q["b"]) <= 40):
        e.append("선택지 길이 2~40자")
    text = q["a"] + q["b"] + q["note"]
    bad = [w for w in BANNED if w in text]
    if bad:
        e.append("금지어: " + ",".join(bad))
    return e


def load_questions(cfg: dict, upto: date | None = None) -> list[dict]:
    qs = json.loads((HERE / "data" / "questions.json").read_text(encoding="utf-8"))
    seen_ids, seen_pairs = set(), set()
    per_day: dict[str, int] = {}
    for q in qs:
        errs = validate_question(q)
        if errs:
            raise ValueError(f"{q.get('id')}: {', '.join(errs)}")
        pair = frozenset((re.sub(r"\s", "", q["a"]), re.sub(r"\s", "", q["b"])))
        if q["id"] in seen_ids or pair in seen_pairs:
            raise ValueError(f"{q['id']}: 중복 질문")
        seen_ids.add(q["id"]); seen_pairs.add(pair)
        per_day[q["date"]] = per_day.get(q["date"], 0) + 1
        if per_day[q["date"]] > cfg["questionsPerDay"]:
            raise ValueError(f"{q['date']}: 하루 질문 상한 초과")
    upto = upto or today()
    # 쇼츠에 나온 질문(BK 11/29 '밸런스 투표를 사이트로'): 품질 게이트가 다시 짠 쇼츠 질문은 사이트 질문과 달라
    # 쇼츠를 보고 온 사람이 같은 질문에 투표할 곳이 없었다 → 쇼츠 업로드가 data/shorts_questions.json 에 남기면 /q/<날짜>-9 페이지가 생긴다.
    # 하루 상한에서 빼고, 틀린 줄·중복은 사이트 빌드를 깨지 않게 건너뛴다.
    sp = HERE / "data" / "shorts_questions.json"
    for q in (json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else []):
        pair = frozenset((re.sub(r"\s", "", q.get("a", "")), re.sub(r"\s", "", q.get("b", ""))))
        if validate_question(q) or q["id"] in seen_ids or pair in seen_pairs:
            print(f"쇼츠 질문 건너뜀: {q.get('id')}", file=sys.stderr)
            continue
        seen_ids.add(q["id"]); seen_pairs.add(pair)
        qs.append({**q, "short": True})
    return sorted([q for q in qs if date.fromisoformat(q["date"]) <= upto], key=lambda q: q["id"], reverse=True)


CSS = """
.shsheet{position:fixed;inset:0;background:#0009;display:flex;align-items:flex-end;justify-content:center;z-index:2147483646}.shsheet>div{background:#fff;color:#111;width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:16px;display:grid;gap:8px}.shsheet button{font:inherit;font-weight:700;padding:13px;border-radius:12px;border:0;background:#f1f1f4;color:#111;cursor:pointer}.shsheet button[data-k=k]{background:#fee500}
.challenge{background:linear-gradient(90deg,#ff5a5f,#ff9f43);color:#fff;border-radius:14px;padding:12px 14px;margin:10px 0 14px;font-size:15px;line-height:1.5}.challenge b{font-size:17px}
:root{--bg:#0d0f14;--bg2:#161a25;--card:#141824;--card2:#181d2a;--ink:#eef0f6;--muted:#8d93a7;--line:#232838;--a:#ff4d6d;--b:#5cc8ff;--y:#ffd23f;--g:#3ddc84;--soft:#1c2131;--btn:#ffd23f;--btn-ink:#1a1300;--px:"Press Start 2P",monospace;--sans:"Pretendard Variable","Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;--hd:var(--sans)}
*{box-sizing:border-box}html{background:var(--bg)}
main p b,main li b{font-weight:600}
body{margin:0;word-break:keep-all;color:var(--ink);font:16px/1.65 var(--sans);background:var(--bg);min-height:100vh}
[hidden]{display:none!important}
a{color:var(--b)}.wrap{max-width:760px;margin:0 auto;padding:0 16px}header .wrap,footer .wrap,main.wide{max-width:1240px;padding:0 24px}@media(max-width:600px){header .wrap,footer .wrap,main.wide{padding:0 16px}}
header{position:sticky;top:0;z-index:40;background:#0d0f14e0;backdrop-filter:blur(12px);border-bottom:1px solid #1c2030}
header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px;gap:10px}
.logo{font-family:var(--sans);font-weight:900;font-size:25px;text-decoration:none;color:#fff;letter-spacing:-.5px;line-height:1;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center}
.logo span{font-size:28px;color:var(--a);margin-right:1px}
nav{display:flex;gap:6px;align-items:center}nav a{text-decoration:none;color:#b3b9cb;font-size:14px;font-weight:600;padding:8px 12px;border:1px solid transparent;border-radius:10px;background:transparent}
nav a:hover{color:#fff;background:#1a1e2b}
h1{font-family:var(--hd);font-weight:800;font-size:30px;letter-spacing:-.5px;line-height:1.25;margin:26px 0 8px;color:#fff}
h2{font-family:var(--hd);font-weight:800;font-size:22px;letter-spacing:-.4px;margin:36px 0 12px;color:#fff;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
h2 small{font-family:var(--sans);font-size:14px;font-weight:400}
.sec{display:flex;align-items:baseline;gap:10px;margin:38px 0 12px}.sec h2{margin:0}
.tag{font-family:inherit;font-size:12px;font-weight:700;letter-spacing:0;color:var(--muted);border:1px solid var(--line);padding:3px 10px;border-radius:999px;vertical-align:middle}
.lead{color:var(--muted);margin:0 0 16px}.muted{color:var(--muted)}
/* hero (2026-12-24 BK A안 게임 스토어형) */
.hero{position:relative;margin:24px 0 0;border-radius:20px;overflow:hidden;min-height:440px;display:grid;grid-template-columns:1fr 300px;background:#12151d}
.hero .hbg{position:absolute;inset:0;background-size:cover;background-position:center 35%}
.hero .hbg:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,12,16,.92) 0%,rgba(10,12,16,.55) 45%,rgba(10,12,16,0) 72%),linear-gradient(0deg,rgba(10,12,16,.7),transparent 40%)}
.hc{position:relative;padding:44px 48px;display:flex;flex-direction:column;justify-content:flex-end;gap:14px}
.hchips{display:flex;gap:8px;flex-wrap:wrap}.hchip{font-size:13px;font-weight:700;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.14);backdrop-filter:blur(6px);color:#fff}.hchip.new{background:var(--a)}
.hero h1{margin:0;font-size:64px;font-weight:900;letter-spacing:-2px;line-height:1.05;color:#fff}
.hero p{margin:0;max-width:460px;color:#d3d7e4;font-size:17px;line-height:1.55}
.hbtn{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}
.hside{position:relative;padding:20px 20px 20px 0;display:flex;flex-direction:column;gap:10px;justify-content:center}
.hmini{display:flex;gap:12px;align-items:center;padding:8px;border-radius:14px;background:rgba(14,16,22,.62);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.07);color:#fff;text-decoration:none}
.hmini:hover{border-color:rgba(255,255,255,.25)}.hmini img{width:96px;height:54px;object-fit:cover;border-radius:9px;flex:none}.hmini b{display:block;font-size:15px;font-weight:700}.hmini small{display:block;color:#9aa0b4;font-size:12px;line-height:1.4;margin-top:2px}
.hero>*,.codebox>*{min-width:0}@media(max-width:760px){.hero{grid-template-columns:minmax(0,1fr);min-height:0;border-radius:16px;margin-top:12px}.hero .hbg{background-position:60% 30%}.hero .hbg:after{background:linear-gradient(0deg,rgba(10,12,16,.96) 32%,rgba(10,12,16,.1) 78%)}
.hc{padding:190px 18px 16px}.hero h1{font-size:44px}.hero p{font-size:15px}.hbtn .btn{flex:1;justify-content:center;padding:12px 12px;font-size:15px;white-space:nowrap}.hside{flex-direction:row;justify-content:flex-start;overflow-x:auto;padding:0 18px 18px;gap:8px;scrollbar-width:none}.hmini{flex:0 0 auto}.hmini img{width:64px;height:36px}.hmini small{display:none}}
/* 오늘 띠: 출석·미션·코인 */
.todaybar{display:grid;grid-template-columns:auto 1fr minmax(220px,320px);gap:20px;align-items:center;margin:16px 0 0;padding:14px 18px;border-radius:16px;background:var(--card);border:1px solid #1e2333}.todaybar:empty{display:none}
.tb-ck{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:120px}.tb-ck small{color:var(--muted);font-size:12px}.tb-btn{padding:10px 18px;font-size:15px}.tb-ok{color:var(--g);font-weight:800}
.tb-mis,.tb-coin{color:var(--ink);text-decoration:none;min-width:0;min-height:44px}.tb-h{font-weight:700;font-size:15px}.tb-h{display:flex;align-items:baseline;gap:6px}.tb-h b{color:var(--y)}.tb-w{margin-left:auto;color:var(--muted);font-weight:400;font-size:13px}.tb-bar{display:block;height:6px;border-radius:99px;background:#232838;margin:7px 0;overflow:hidden}.tb-bar i{display:block;height:100%;background:var(--y);border-radius:99px}
.tb-l{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-mi{margin-right:14px;display:inline-flex;align-items:flex-start;gap:5px}.tb-l .cb{width:16px;height:16px;margin-top:2px}
nav a{min-height:44px;display:inline-flex;align-items:center}html:not(.lsm) main [class*="-cab"],html:not(.lsm) main .qz,html:not(.lsm) main .np,html:not(.lsm) main .mj,main .nl-stage,main .pxc .preview-box{border:1px solid var(--line)!important;box-shadow:none!important}html:not(.lsm) main [class*="-cab"].on{border:0!important}main .nl-footbar{border:1px solid var(--line)!important}.tb-coin{border-left:1px solid #232838;padding-left:20px}#vs{scroll-margin-top:84px}.tb-coin>b{font-size:18px;font-weight:800;color:var(--y);display:flex;align-items:center;gap:6px}.tb-coin small{display:block;color:var(--muted);font-size:13px;margin-top:2px;line-height:1.5}.tb-coin small b{color:var(--ink);font-weight:700}
@media(max-width:760px){.todaybar{grid-template-columns:auto minmax(0,1fr);gap:12px 14px;padding:12px 14px}.tb-ck{min-width:0}.tb-coin{grid-column:1/-1;border-left:0;padding-left:0;border-top:1px solid #232838;padding-top:10px;display:flex;align-items:center;gap:10px}.tb-coin small{margin:0}.tb-l{white-space:normal}.tb-mi{display:flex;margin:3px 0}.tb-ck{grid-column:1/-1;flex-direction:row;justify-content:space-between}.tb-btn{flex:1;justify-content:center}.tb-ck small{margin-left:10px}.tb-mis{grid-column:1/-1}}
/* 오늘의 도전 */
.secx{display:flex;align-items:baseline;gap:12px;margin:44px 0 16px}.secx h2{margin:0}.secx span{color:#747b90;font-size:14px}.secx a{margin-left:auto;color:#9aa0b4;font-weight:600;font-size:14px;text-decoration:none;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center;margin-top:-12px;margin-bottom:-12px}
.daily{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.dc{display:flex;gap:14px;align-items:center;padding:12px;border-radius:16px;background:var(--card);border:1px solid #1e2333;color:var(--ink);text-decoration:none;min-width:0}.dc:hover{border-color:#353c52}
.dc img{width:120px;height:68px;border-radius:10px;object-fit:cover;flex:none}.dc b{display:block;font-size:16px;font-weight:700}.dc .me{color:var(--muted);font-size:13px;margin-top:2px}.dc .top{margin-left:auto;text-align:right;flex:none}.dc .top em{font-style:normal;font-weight:900;font-size:19px;color:var(--y);display:block;line-height:1.2}.dc .top small{color:#6d7488;font-size:12px}.dc .top em.none{color:var(--muted);font-size:15px;font-weight:700}
@media(max-width:760px){.daily{grid-template-columns:1fr;gap:10px}.dc img{width:88px;height:50px}.secx span{display:none}.secx{margin-top:34px}}
.gtabs{display:flex;gap:8px;margin:0 0 18px;overflow-x:auto;scrollbar-width:none}.gtabs button{font:inherit;font-size:14px;font-weight:700;white-space:nowrap;min-height:44px;padding:8px 16px;border-radius:999px;background:var(--bg2);color:#9aa0b4;border:1px solid var(--line);cursor:pointer}.gtabs button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}

.cta{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.big,.btn{display:inline-flex;align-items:center;gap:8px;font:inherit;font-family:var(--hd);font-size:17px;font-weight:800;text-decoration:none;border:0;border-radius:14px;padding:13px 24px;background:var(--btn);color:var(--btn-ink);cursor:pointer;transition:transform .08s,filter .12s}.big:hover,.btn:hover{filter:brightness(1.06)}
.big:active,.btn:active{transform:translateY(2px)}
.btn.ghost{background:rgba(255,255,255,.12);color:#fff;backdrop-filter:blur(6px)}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
/* game cards (2026-12-24 A안: 큰 게임 사진 + 아래 이름, 색 테두리 없음) */
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:20px 16px}
.grid a{position:relative;display:flex;flex-direction:column;text-decoration:none;color:var(--ink);min-width:0}
.ui-i{vertical-align:-.32em;flex:none}.ui-p{vertical-align:-.12em}
.grid a .scr{display:flex;align-items:center;justify-content:center;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:radial-gradient(circle at 50% 40%,#232a3d,#12151d 75%);transition:transform .15s,box-shadow .15s}
.grid a:hover .scr{transform:translateY(-3px);box-shadow:0 10px 24px #0008}
.grid a .scr.pic img{width:100%;height:100%;object-fit:cover;display:block}
.ic{font-size:44px;display:block}
.grid a b{display:block;font-family:var(--hd);font-weight:700;font-size:16px;line-height:1.3;margin:10px 0 2px;color:#fff}
.grid a small{display:block;color:#80879b;font-size:13px;line-height:1.45}
.grid a .play{display:none}
.genre{font-family:var(--hd);font-weight:800;font-size:19px;margin:30px 0 14px;color:#fff}.genre small{color:#8d93a7;font-size:14px;font-weight:600;margin-left:4px}
.grid a .rk{position:absolute;top:9px;left:9px;z-index:1;font-family:var(--sans);font-size:12px;font-weight:800;line-height:1.2;background:rgba(10,12,16,.78);color:var(--y);padding:4px 9px;border-radius:999px;backdrop-filter:blur(4px)}
@media(max-width:600px){.grid{grid-template-columns:1fr 1fr;gap:16px 12px}.grid a b{font-size:15px}.grid a small{font-size:12px}}
/* balance cards */
.codebox form{display:flex;gap:8px;margin-top:6px}.codebox input{flex:1;min-width:0;font:inherit;font-size:17px;letter-spacing:2px;text-transform:uppercase;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink)}.codebox h2{margin:0 0 4px;font-size:18px}.codebox .btn{padding:10px 20px}
.q,.card{background:var(--card);border:1px solid #1e2333;border-radius:18px;padding:18px;margin:14px 0}
.q .no{font-family:var(--hd);font-weight:800;font-size:15px;color:var(--y)}
.vs{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:stretch;margin:12px 0}
.vs button{font:inherit;font-family:var(--hd);font-size:18px;font-weight:700;line-height:1.35;border:2px solid;border-radius:14px;padding:16px 10px;cursor:pointer;min-height:92px;position:relative;overflow:hidden;color:#fff;transition:transform .08s,box-shadow .12s}
.vs button.a{border-color:#ff4d6d88;background:#ff4d6d14}
.vs button.b{border-color:#5cc8ff88;background:#5cc8ff14}
.vs button:hover{transform:translateY(-2px)}.vs button:active{transform:translateY(3px)}
.vs button.a:hover,.vs button.a.mine{border-color:var(--a);background:#ff4d6d33}
.vs button.b:hover,.vs button.b.mine{border-color:var(--b);background:#5cc8ff33}
.vs button.mine:after{content:"내 선택";position:absolute;top:4px;left:50%;transform:translateX(-50%);font-family:var(--hd);font-size:12px;line-height:1.2;white-space:nowrap;color:var(--y)}
.vs .x{align-self:center;font-family:var(--hd);font-weight:900;font-size:18px;color:var(--muted)}
.bar{display:none;height:12px;border-radius:999px;background:var(--b);overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:var(--a);transition:width .6s cubic-bezier(.2,.9,.3,1.2)}
.done .bar{display:block}.pct{display:none;justify-content:space-between;font-family:var(--hd);font-size:16px;margin-top:8px}.done .pct{display:flex}.pct .pa{color:var(--a)}.pct .pb{color:var(--b)}
.note{color:var(--muted);font-size:14px;margin:10px 0 0}.re{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.re button,.share{min-height:44px;display:inline-flex;align-items:center;gap:4px;font:inherit;font-size:14px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);border-radius:999px;padding:5px 12px;cursor:pointer}
.re button:hover,.share:hover{border-color:var(--y)}
.more{display:inline-flex;align-items:center;min-height:44px;margin:0;font-weight:700;color:var(--b);text-decoration:none}
/* ads & stats */
.ad{margin:30px 0;text-align:center}.ad>small{display:block;font-size:12px;color:var(--muted);letter-spacing:1px;margin-bottom:4px}
.stat{background:var(--card);border:1px solid #1e2333;border-radius:14px;padding:12px 14px;margin:14px 0;font-size:15px}.stat small{display:block;color:var(--muted);font-size:12px;margin-top:4px}
.next{display:flex;justify-content:flex-end;margin:6px 0 0}
.ytbox{border:1px solid #1e2333;background:var(--card);border-radius:14px;padding:12px 16px;margin:14px 0;font-size:15px}.ytbox a{font-weight:700}
/* in-game */
input.ans{font:inherit;font-size:18px;width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink)}
input.ans:focus{outline:none;border-color:var(--b);box-shadow:0 0 0 3px #5cc8ff33}
.cho{font-family:var(--hd);font-weight:900;font-size:48px;letter-spacing:10px;text-align:center;margin:12px 0;color:var(--y)}
.pad{height:220px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-family:var(--hd);font-weight:800;font-size:24px;cursor:pointer;user-select:none;background:var(--card);border:1px solid var(--line)}
.spot{display:grid;grid-template-columns:1fr;gap:10px;margin:10px 0}@media(min-width:700px){.spot{grid-template-columns:1fr 1fr}}
.spot svg{border-radius:10px;border:2px solid #000}
ul.list{padding-left:20px}ul.list li{margin:5px 0}ul.list li::marker{color:var(--a)}ol.list li::marker{font-family:var(--hd);font-size:15px;color:var(--y)}
canvas{box-shadow:0 0 0 1px #000}
footer{margin-top:64px;padding:28px 0 34px;border-top:1px solid #1c2030;background:#0a0c10;color:var(--muted);font-size:13px}footer a{display:inline-flex;align-items:center;min-height:44px;margin:0 14px 0 0;color:var(--ink)}@media (max-width:360px){header .wrap{height:auto;min-height:60px;padding-top:6px;padding-bottom:6px}nav{flex-wrap:wrap;row-gap:4px;justify-content:flex-end}}
footer .gameover{font-family:var(--sans);font-weight:900;font-size:18px;color:#fff;margin:0 0 12px}footer .gameover span{color:var(--a)}
@media (max-width:420px){.logo{font-size:24px}.logo span{font-size:18px}nav a{padding:5px 7px;font-size:12px}.vs button{font-size:16px}}
"""

VOTE_JS = """
const API='/api/vote';const KEY='bn_votes';let mine={};try{mine=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(mine))}catch(e){}}
function paint(el,c){const a=c.a||0,b=c.b||0,t=a+b;const pa=t?Math.round(a/t*100):50;el.classList.add('done');el.querySelector('.bar i').style.width=pa+'%';
el.querySelector('.pa').textContent=pa+'% ('+a+')';el.querySelector('.pb').textContent=(100-pa)+'% ('+b+')';
el.querySelectorAll('.re button[data-r]').forEach(x=>{x.querySelector('span').textContent=c[x.dataset.r]||''});
const m=mine[el.dataset.q];if(m)el.querySelector('.'+m).classList.add('mine')}
async function load(){const els=[...document.querySelectorAll('.q[data-q]')];if(!els.length)return;
let data={};try{data=await (await fetch(API+'?ids='+els.map(e=>e.dataset.q).join(','))).json()}catch(e){}
els.forEach(el=>{const c=data[el.dataset.q]||{};if(mine[el.dataset.q])paint(el,c);else el.querySelectorAll('.re button[data-r]').forEach(x=>{x.querySelector('span').textContent=c[x.dataset.r]||''});el._c=c});for(const v of pq())await send(v[0],v[1])}
const PQ='bn_votes_q',pq=()=>{try{const a=JSON.parse(localStorage.getItem(PQ)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},pw=a=>{try{a.length?localStorage.setItem(PQ,JSON.stringify(a.slice(-20))):localStorage.removeItem(PQ)}catch(e){}};
/* 못 보낸 표는 적어 두었다가 다음에 페이지를 열 때 다시 보낸다(같은 날 두 번 세는 일은 서버가 막음) */
async function send(qid,opt){const x=pq().filter(v=>v[0]!==qid||v[1]!==opt);let ok=false;try{const r=await fetch(API,{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({qid,opt})});ok=r.ok||(r.status>=400&&r.status<500)}catch(e){}pw(ok?x:x.concat([[qid,opt]]))}
document.addEventListener('click',e=>{const btn=e.target.closest('.vs button');if(btn){const el=btn.closest('.q'),q=el.dataset.q;if(mine[q])return;const opt=btn.classList.contains('a')?'a':'b';
mine[q]=opt;save();if(window.Bonus)Bonus.mission('v');const c=Object.assign({a:0,b:0},el._c||{});c[opt]++;paint(el,c);send(q,opt);return}
const r=e.target.closest('.re button[data-r]');if(r){const el=r.closest('.q'),k=el.dataset.q+':'+r.dataset.r;if(mine[k])return;mine[k]=1;save();const s=r.querySelector('span');s.textContent=(+s.textContent||0)+1;send(el.dataset.q,r.dataset.r);return}
const sh=e.target.closest('.share');if(sh){const url=location.origin+sh.dataset.url;const t=sh.dataset.t;shareLink(t,url,t+'\\n'+url)}});
load();
"""


def static_ver(rel: str) -> str:
    """static/ 안 파일 내용 해시 8자리(없으면 ''). 그림·스크립트 주소 뒤 ?v= 에 붙여 폰이 예전 파일을 계속 쓰지 않게 한다."""
    f = HERE / "static" / rel.lstrip("/")
    return __import__("hashlib").md5(f.read_bytes()).hexdigest()[:8] if f.is_file() else ""


def stamp_app(d: Path) -> str:
    """따로 도는 게임 본체 폴더(out 안 사본)의 js·css 주소에 내용 해시 ?v= 를 붙인다(BK 12/26: 새 화면 + 브라우저에 4시간 남은 옛 js 가 섞여 코스 고르기가 안 보임).
    파일 하나만 바뀌어도 묶음 전체 주소가 바뀌어 옛 파일과 섞이지 않는다. 이미 ?v= 가 있거나 이 폴더 밖(/duel-app/…)·vendor 는 그대로 둔다."""
    import re
    js = sorted(f for f in d.rglob("*") if f.suffix in (".js", ".css") and "vendor" not in f.relative_to(d).parts)
    h = __import__("hashlib").md5()
    for f in js:
        h.update(f.relative_to(d).as_posix().encode() + f.read_bytes())
    ver = h.hexdigest()[:8]
    mine = {f.resolve() for f in js}

    def tag(f, rx):
        def rep(m):
            return f"{m[1]}{m[2]}?v={ver}{m[3]}" if (f.parent / m[2]).resolve() in mine else m[0]
        f.write_text(re.sub(rx, rep, f.read_text(encoding="utf-8")), encoding="utf-8")
    for f in (f for f in js if f.suffix == ".js"):
        tag(f, r"""(?m)((?:\bfrom|^import)\s*['"])(\.{1,2}/[^'"?]+\.js)(['"])""")
    for f in d.glob("*.html"):
        tag(f, r"""(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^":?]+\.(?:js|css))(")""")
    return ver


def bust_imgs(html: str) -> str:
    """게임 본문의 /img/·/og/ 그림 주소에 내용 해시를 붙인다(BK 11/15: 포스터를 새로 찍어도 옛 그림이 보이지 않게). 예전 수동 ?v=2 같은 것은 바꿔 씀."""
    def rep(m):
        v = static_ver(m.group(1))
        return m.group(1) + (f"?v={v}" if v else "")
    return re.sub(r"(/(?:img|og)/[\w./-]+\.(?:jpg|jpeg|png|webp))(?:\?v=\w+)?(?=['\"])", rep, html)


def season_poster(html: str, slug: str) -> str:
    """시작 전 그림도 계절마다(2026-12-30, 계절 옷): static/img/<slug>-poster-<계절>.jpg 넷이 다 있으면 지금 계절(한국 달) 것 하나만 받는다.
    게임 상점에서 계절 옷을 끈 사람(nr_bonus.ssn 0)과 그림을 못 받은 때는 원래 포스터. 스크립트가 없는 로봇은 noscript 의 원래 포스터를 본다."""
    names = [s for s, _ in SEASONS]
    vs = [static_ver(f"img/{slug}-poster-{s}.jpg") for s in names]
    if not all(vs):
        return html
    js = ("<script>(function(i){var b=i.getAttribute('data-src'),S=" + json.dumps([f"-{n}.jpg?v={v}" for n, v in zip(names, vs)]) + ","
          "f=function(){var u=b;try{if(JSON.parse(localStorage.getItem('nr_bonus')||'{}').ssn!==0)u=b.split('.jpg')[0]+S[Math.floor((new Date(Date.now()+324e5).getUTCMonth()+1)%12/3)]}catch(e){}if(i.getAttribute('src')!==u)i.src=u};"
          "i.onerror=function(){if(i.getAttribute('src')!==b)i.src=b};f();addEventListener('bonus-look',f)})(document.currentScript.previousElementSibling)</script>")
    return re.sub(rf'<img src="(/img/{slug}-poster\.jpg[^"]*)"([^>]*)>', lambda m: f'<img data-src="{m[1]}"{m[2]}>{js}<noscript>{m[0]}</noscript>', html, count=1)


def load_games() -> list[dict]:
    games = []
    for d in sorted((HERE / "games").iterdir()):
        if not (d / "meta.json").exists():
            continue
        g = json.loads((d / "meta.json").read_text(encoding="utf-8"))
        g["slug"] = d.name
        g["body"] = (d / "body.html").read_text(encoding="utf-8")
        g["body"] = season_poster(bust_imgs(g["body"]), d.name)
        g["js"] = (d / "game.js").read_text(encoding="utf-8")
        # 게임 스크립트 주소에 내용 해시를 붙여 폰·앱 브라우저가 예전 파일을 계속 쓰지 않게 (BK 11/14: 배포 후에도 예전 네온 레이드가 보임)
        for k in ("js", "body"):
            g[k] = re.sub(r"(/js/[\w-]+\.js)(?=['\"])", lambda m: m.group(1) + (f"?v={static_ver(m.group(1))}" if static_ver(m.group(1)) else ""), g[k])
        for k in ("name", "short", "title", "description"):
            if not g.get(k):
                raise ValueError(f"{d.name}: {k} 없음")
        if len(re.sub(r"<[^>]+>", "", g["body"])) < 300:
            raise ValueError(f"{d.name}: 규칙·설명 글 300자 미만")
        if re.search(r"https?://", g["js"]):
            raise ValueError(f"{d.name}: 외부 주소 금지")
        games.append(g)
    # 새 게임이 맨 위(BK 11/14): meta.json "added"(KST, YYYY-MM-DDTHH:MM) 최신순. 같은 시각이면 order·이름순.
    # "added"가 없는 새 게임은 지금 시각으로 보고 맨 위에 둔다(새 게임을 만들 때 "added"를 꼭 넣을 것).
    now = datetime.now(KST).strftime("%Y-%m-%dT%H:%M")
    games = sorted(games, key=lambda g: (g.get("order", 99), g["slug"]))
    return sorted(games, key=lambda g: g.get("added") or now, reverse=True)


# ── 공략·가이드 글(2026-11-16 BK: 애드센스 승인용 "글 깊이"). guides/<slug>.md, 앞머리(--- … ---) + 마크다운 일부.
# 게임마다 직접 코드를 읽어 확인한 숫자(점수 공식·속도·판정 폭)로 쓴다. 틀에 단어만 바꿔 끼운 글은 빌드에서 막는다(아래 guide_check).
GUIDE_MIN_CHARS = 1800   # 태그 뺀 본문 글자 수 하한
GUIDE_MIN_H2 = 4
GUIDE_MAX_SIM = 0.25     # 두 글의 5글자 조각 겹침(자카드) 상한: 넘으면 거의 같은 글로 보고 빌드 실패


def _inline(t: str) -> str:
    t = esc(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    return re.sub(r"\[([^\]]+)\]\((/[^)\s]*|https://[^)\s]+)\)", r'<a href="\2">\1</a>', t)


def md_html(md: str) -> tuple[str, list[tuple[str, str]]]:
    """## 소제목, ### 작은 제목, - 목록, 1. 번호 목록, > 팁 상자, | 표 |, 빈 줄 = 문단. (html, [(id, 소제목)])"""
    out, toc, buf, kind = [], [], [], None

    def flush():
        nonlocal buf, kind
        if not buf:
            return
        if kind == "p":
            out.append("<p>" + _inline(" ".join(buf)) + "</p>")
        elif kind in ("ul", "ol"):
            out.append(f'<{kind} class="list">' + "".join(f"<li>{_inline(x)}</li>" for x in buf) + f"</{kind}>")
        elif kind == "tip":
            out.append('<div class="gtip">' + _inline(" ".join(buf)) + "</div>")
        elif kind == "table":
            rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in buf if not re.fullmatch(r"\|?[\s:|-]+\|?", r.strip())]
            out.append('<div class="gtw"><table class="gt"><thead><tr>' + "".join(f"<th>{_inline(c)}</th>" for c in rows[0]) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{_inline(c)}</td>" for c in r) + "</tr>" for r in rows[1:]) + "</tbody></table></div>")
        buf, kind = [], None

    for line in md.strip().splitlines():
        s = line.rstrip()
        k, v = (None, None)
        if not s.strip():
            flush(); continue
        if s.startswith("## "):
            flush(); hid = f"s{len(toc) + 1}"; toc.append((hid, s[3:].strip())); out.append(f'<h2 id="{hid}">{_inline(s[3:].strip())}</h2>'); continue
        if s.startswith("### "):
            flush(); out.append(f"<h3>{_inline(s[4:].strip())}</h3>"); continue
        if s.startswith("- "):
            k, v = "ul", s[2:]
        elif re.match(r"\d+\. ", s):
            k, v = "ol", s.split(". ", 1)[1]
        elif s.startswith("> "):
            k, v = "tip", s[2:]
        elif s.lstrip().startswith("|"):
            k, v = "table", s
        else:
            k, v = "p", s.strip()
        if kind != k:
            flush(); kind = k
        buf.append(v)
    flush()
    return "\n".join(out), toc


def load_guides(games: list[dict]) -> list[dict]:
    gdir = HERE / "guides"
    if not gdir.exists():
        return []
    slugs = {g["slug"] for g in games}
    out = []
    for f in sorted(gdir.glob("*.md")):
        raw = f.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
        if not m:
            raise ValueError(f"guides/{f.name}: 앞머리(--- … ---) 없음")
        meta = dict(re.match(r"(\w+):\s*(.*)", ln).groups() for ln in m.group(1).splitlines() if ln.strip())
        for k in ("title", "description", "updated"):
            if not meta.get(k):
                raise ValueError(f"guides/{f.name}: {k} 없음")
        if meta.get("game") and meta["game"] not in slugs:
            raise ValueError(f"guides/{f.name}: 없는 게임 {meta['game']}")
        # 다른 회사 게임 공략(2026-11-29 BK '로블록스 마인크래프트 등 메이저 게임'): ext = 플랫폼 이름(로블록스·마인크래프트 …). game 과 같이 쓰지 않는다.
        if meta.get("ext") and meta.get("game"):
            raise ValueError(f"guides/{f.name}: ext 와 game 은 같이 쓸 수 없음")
        body, toc = md_html(m.group(2))
        text = re.sub(r"<[^>]+>", "", body)
        if len(text) < GUIDE_MIN_CHARS:
            raise ValueError(f"guides/{f.name}: 본문 {len(text)}자, {GUIDE_MIN_CHARS}자 이상 필요")
        if len(toc) < GUIDE_MIN_H2:
            raise ValueError(f"guides/{f.name}: 소제목(##) {len(toc)}개, {GUIDE_MIN_H2}개 이상 필요")
        out.append({**meta, "slug": f.stem, "body": body, "toc": toc, "text": text})
    guide_check(out)
    return sorted(out, key=lambda x: (x["updated"], x["slug"]), reverse=True)


def guide_check(gs: list[dict]) -> None:
    """거의 같은 글(틀에 이름만 바꾼 글) 막기: 공백 뺀 5글자 조각 집합의 겹침 비율."""
    sh = {}
    for g in gs:
        t = re.sub(r"\s+", "", g["text"])
        sh[g["slug"]] = {t[i:i + 5] for i in range(len(t) - 4)}
    titles = [g["title"] for g in gs]
    if len(set(titles)) != len(titles):
        raise ValueError("guides: 같은 제목의 글이 있음")
    keys = list(sh)
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            j = len(sh[a] & sh[b]) / max(1, len(sh[a] | sh[b]))
            if j > GUIDE_MAX_SIM:
                raise ValueError(f"guides: {a} 와 {b} 가 너무 비슷함({j:.2f})")


GUIDE_CSS = (".rk-i{display:none}@media (max-width:420px){.rk-i{display:inline}.rk-t{display:none}nav{gap:3px!important}nav a{padding:5px 6px!important}}.gmeta{color:var(--muted);font-size:13px;margin:-6px 0 14px}.gtoc{background:var(--bg2);border:2px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 18px}"
             ".gtoc b{font-size:13px;color:var(--y)}.gtoc ol{margin:6px 0 0;padding-left:20px}.gtoc a{color:var(--ink)}"
             ".gbody h2{margin-top:28px}.gbody h3{margin:18px 0 6px;font-size:17px}.gbody p{line-height:1.75}"
             ".gtip{border-left:4px solid var(--y);background:#ffd23f12;border-radius:8px;padding:10px 12px;margin:12px 0;line-height:1.7}"
             ".gtw{overflow-x:auto;margin:12px 0}.gt{border-collapse:collapse;width:100%;font-size:14px}.gt th,.gt td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}.gt th{background:var(--bg2);color:var(--y);white-space:nowrap}"
             ".gplay{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0}.glist{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));padding:0;list-style:none}"
             ".glist a{display:block;height:100%;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid #1e2333;border-radius:14px;padding:14px 16px}.glist a:hover{border-color:#353c52}"
             ".glist b{display:block;margin-bottom:4px}.glist .gimg{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin:0 0 10px}.glist small{color:var(--muted);line-height:1.5;display:block}.gcard{display:block;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:18px 0}.gcard b{color:var(--y)}.gcard b{color:var(--y)}")


def _gimg(slug) -> str:
    src = _card_img(slug) if slug else ""
    return f'<img class="gimg" src="{src}" alt="" width="1280" height="720" loading="lazy">' if src else ""


def guide_cards(gs: list[dict], games_by: dict) -> str:
    return '<ul class="glist">' + "".join(
        f'<li><a href="/guide/{g["slug"]}">{_gimg(g.get("game")) if g.get("game") in games_by else ""}<b>{esc(g["title"])}</b><small>{esc(g["description"])}</small></a></li>' for g in gs) + "</ul>"


def games_pick(listed: list[dict]) -> str:
    """/guide/pick '무슨 게임부터 해 볼까? 장르별로 고르는 법' 글(2026-12-15 검색 노출, 12/25 BK 요청으로 /games 아래에서 메뉴 '공략' 안 페이지로 옮김). games_pick.json 문장마다 게임 하나.
    목록에 없는 게임(내린·숨긴·unlisted)의 문장은 빼서, 사라진 게임 이름·링크가 남지 않게 한다."""
    f = HERE / "games_pick.json"
    if not f.exists():
        return ""
    d = json.loads(f.read_text(encoding="utf-8"))
    by = {g["slug"]: g for g in listed}
    out = f'<section class="gabout" id="pick"><h1>{esc(d["title"])}</h1><p>{esc(d["intro"])}</p>'
    for sec in d["sections"]:
        lines = []
        for slug, t in sec["items"]:
            g = by.get(slug)
            if not g:
                continue
            nm = g["name"]
            t = esc(t).replace("{a}{는}", "{a}" + josa(nm)).replace("{a}{가}", "{a}" + josa(nm, "이", "가"))
            lines.append(t.replace("{a}", f'<a href="/games/{slug}">{esc(nm)}</a>'))
        if lines:
            out += f'<h2>{esc(sec["h"])}</h2><p>{esc(sec["lead"])} {" ".join(lines)}</p>' + _grid([by[x] for x, _ in sec["items"] if x in by])
    return out + f'<p>{esc(d["outro"])}</p></section>'


# 게임이 GENRE_MIN개 이상이면 홈·게임 목록을 장르별로 나눈다(BK 11/14). meta.json "genre" 값.
GENRE_MIN = 15
GENRES = [("action", "액션·슈팅"), ("brain", "퍼즐·두뇌"), ("timing", "타이밍·리듬")]
ETC_LABEL = "키우기·만들기"  # 위 셋에 안 드는 게임(몽글숲 아지트, 게이머 면허증 등)


def game_grid(games: list[dict]) -> str:
    if len(games) >= GENRE_MIN:
        known = [k for k, _ in GENRES]
        out = ""
        for k, label in GENRES + [("etc", ETC_LABEL)]:
            part = [g for g in games if (g.get("genre") if g.get("genre") in known else "etc") == k]
            if part:
                out += f'<h3 class="genre" id="g-{k}">{label}</h3>' + _grid(part)
        return out
    return _grid(games)


def trial_box(hidden: list[dict]) -> str:
    """테스터 전용 체험판 칸(BK 11/14). 평소엔 숨김, 테스터 프로필·개발자(관리자 로그인한 기기)에게만 /js/tester.js 확인 후 보인다."""
    if not hidden:
        return ""
    return ('<div id="trialbox" hidden style="margin-bottom:22px"><div class="sec"><h2>🧪 테스터 전용 체험판</h2><span class="tag">TEST</span></div>'
            '<p class="muted">테스터·개발자에게만 보이는 칸이에요. 아직 다른 사람에겐 안 보여요.</p>' + _grid(hidden) + '</div>'
            '<script>(function(){try{if(!localStorage.getItem(\'nr_pcode\')&&!localStorage.getItem(\'nr_dev\'))return}catch(e){return}'
            'var s=document.createElement(\'script\');s.src=\'/js/tester.js\';s.onload=function(){nrTester().then(function(ok){if(ok)document.getElementById(\'trialbox\').hidden=false})};document.head.appendChild(s)})()</script>')


# 2026-12-15 BK: 위쪽 이모지 아이콘이 'AI 슬롭' 같다 → 굵기가 같은 선 아이콘 한 벌(코드로 그림, 0원). 새 아이콘도 이 모양을 따른다.
UI_ICON = {
    "scale": '<svg width="1.4em" height="1.4em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-i"><path d="M12 4v15M7 20h10M5 7.5h14"/><path d="M5 7.5l-2.6 6a2.8 2.3 0 0 0 5.2 0L5 7.5zM19 7.5l-2.6 6a2.8 2.3 0 0 0 5.2 0L19 7.5z"/></svg>',
    "trophy": '<svg width="1.4em" height="1.4em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-i"><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0V4z"/><path d="M7.5 6H5a2.5 2.5 0 0 0 2.6 3.6M16.5 6H19a2.5 2.5 0 0 1-2.6 3.6M12 13.5V17M8.5 20h7M9.5 17h5"/></svg>',
    "person": '<svg width="1.4em" height="1.4em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-i"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.6-3.6 3.3-5.6 7-5.6s6.4 2 7 5.6"/></svg>',
    "coin": '<svg width="1.3em" height="1.3em" viewBox="0 0 24 24" aria-hidden="true" class="ui-i"><circle cx="12" cy="12" r="9" fill="#ffd23f"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#c98a0b" stroke-width="1.6"/><path d="M9.6 9.2a3.4 3.4 0 0 1 2.4-.9" stroke="#fff6c8" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>',
    "play": '<svg width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true" class="ui-i ui-p"><path d="M8 5.2v13.6a1.2 1.2 0 0 0 1.8 1l10.4-6.8a1.2 1.2 0 0 0 0-2L9.8 4.2A1.2 1.2 0 0 0 8 5.2z" fill="currentColor"/></svg>',
    "share": '<svg width="1.4em" height="1.4em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-i"><path d="M12 15V4M8 7.5L12 3.6l4 3.9"/><path d="M7 10.5H6a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-1"/></svg>',
}


def _card_img(slug: str) -> str:
    """카드에 쓸 실제 게임 화면: 포스터(posters.py) 먼저, 없으면 게임판 사진(scripts/game_cards.js). 없으면 ''."""
    for rel in (f"img/{slug}-poster.jpg", f"img/cards/{slug}.jpg"):
        if (HERE / "static" / rel).is_file():
            return f"/{rel}?v={static_ver(rel)}"
    return ""


def _card_pic(g: dict) -> str:
    """게임 카드 그림: 실제 게임 화면이 있으면 그것, 없으면 예전 이모지."""
    src = _card_img(g["slug"])
    if src:
        return f'<img src="{src}" alt="" loading="lazy" decoding="async" width="1280" height="720">'
    return f'<span class="ic">{g.get("icon", "🎮")}</span>'


def _grid(games: list[dict]) -> str:
    cards = "".join(f'<a href="/games/{g["slug"]}">{"<span class=rk>순위전</span>" if g.get("ranked") else "<span class=rk>체험판</span>" if g.get("beta") else ""}<span class="scr{" pic" if _card_img(g["slug"]) else ""}">{_card_pic(g)}</span><b>{esc(g["name"])}</b><small>{esc(g["short"])}</small><span class="play"><span>PLAY</span><span>▶</span></span></a>' for i, g in enumerate(games))
    return f'<div class="grid">{cards}</div>'



def _hero_img(slug: str) -> str:
    """첫 화면 큰 그림: 게임별 key 그림(img/<slug>-key.jpg)이 있으면 그것, 없으면 포스터·게임판 사진."""
    rel = f"img/{slug}-key.jpg"
    if (HERE / "static" / rel).is_file():
        return f"/{rel}?v={static_ver(rel)}"
    return _card_img(slug)


def home_hero(cfg: dict, listed: list[dict]) -> str:
    """홈 맨 위 대표 게임(2026-12-24 BK A안). config.json "featured": 첫 번째가 큰 그림, 나머지는 옆 목록.
    글은 config 의 hero 문장 → 없으면 meta.json short. 목록에 없는 게임(내린·숨긴)은 건너뛴다."""
    by = {g["slug"]: g for g in listed}
    feat = [f for f in cfg.get("featured", []) if f.get("slug") in by and _hero_img(f["slug"])]
    if not feat:
        feat = [{"slug": g["slug"]} for g in listed if _hero_img(g["slug"])][:4]
    if not feat:
        return ""
    f0, g0 = feat[0], by[feat[0]["slug"]]
    chips = "".join(f'<span class="hchip{" new" if i == 0 and f0.get("new") else ""}">{esc(t)}</span>' for i, t in enumerate(f0.get("tags", [])))
    side = "".join(f'<a class="hmini" href="/games/{f["slug"]}"><img src="{_card_img(f["slug"]) or _hero_img(f["slug"])}" alt="" width="1280" height="720" loading="lazy"><span><b>{esc(by[f["slug"]]["name"])}</b><small>{esc(f.get("text_short") or by[f["slug"]]["short"])}</small></span></a>'
                   for f in feat[1:4])
    share = (f'<a class="btn ghost" href="#" data-pre="1" data-u="/games/{g0["slug"]}" data-t="{esc("5락실 " + g0["name"])}" data-d="{esc(g0["short"] + " · 가입 없이 무료, 같이 해 볼래?")}">{UI_ICON["share"]} 친구에게 공유</a>')
    return (f'<section class="hero"><div class="hbg" style="background-image:url({_hero_img(g0["slug"])})"></div>'
            f'<div class="hc">{"<div class=hchips>" + chips + "</div>" if chips else ""}<h1>{esc(g0["name"])}</h1><p>{esc(f0.get("text") or g0["short"])}</p>'
            f'<div class="hbtn"><a class="btn" href="/games/{g0["slug"]}">{UI_ICON["play"]} 바로 플레이</a>{share}</div></div>'
            f'<div class="hside">{side}</div></section>')



TODAY_JS = """(function(){var el=document.getElementById('todaybar');if(!el||!window.Bonus)return;
function d(){var B=window.Bonus,st=B.state(),done=B.done(),m=B.mis(),ks=Object.keys(typeof MIS==='object'?MIS:{}),got=ks.filter(function(k){return m.got&&m.got[k]}).length,c=st.coins,own=st.own||{};
var nx=null;try{(AVSHOP||[]).forEach(function(a){if(!own['a:'+a[1]]&&!a[3]&&(!nx||a[2]<nx[2]))nx=a})}catch(e){}
var hint=nx?(c>=nx[2]?'지금 코인으로 '+nx[0]+' 아바타를 살 수 있어요':nx[2]-c+'개만 더 모으면 '+nx[0]+' 아바타'):'코인으로 스킨·이어하기를 살 수 있어요';if(B.goalHtml)try{hint=B.goalHtml()||hint}catch(e){}
var ML=null;if(B.mlist&&B.mprog)try{ML=B.mlist().map(function(it){var p=B.mprog(it,m);return {t:it[1],ok:p[0]>=p[1]}})}catch(e){ML=null}
if(!ML)ML=ks.map(function(k){return {t:MIS[k],ok:!!(m.got&&m.got[k])}});got=ML.filter(function(x){return x.ok}).length;
el.innerHTML='<div class="tb-ck">'+(done?'<b class="tb-ok">출석 완료</b><small>연속 '+st.streak+'일</small>':'<button type="button" class="btn tb-btn">오늘 출석하기</button><small>코인 +1</small>')+'</div>'
+'<a class="tb-mis" href="/bonus"><span class="tb-h">오늘의 미션 <b>'+got+'/'+ML.length+'</b>'+(B.wk?'<small class="tb-w">이번 주 도장 '+B.wk().n+'개</small>':'')+'</span><span class="tb-bar"><i style="width:'+(ML.length?got/ML.length*100:0)+'%"></i></span><span class="tb-l">'+ML.map(function(x){return '<span class="tb-mi"><i class="cb'+(x.ok?' on':'')+'"></i>'+x.t+'</span>'}).join('')+'</span></a>'
+'<a class="tb-coin" href="/bonus"><b>'+COINI+' '+c+'</b><small>'+hint+'</small></a>';
var b=el.querySelector('.tb-btn');if(b)b.onclick=function(){var g=B.checkin();B.toast(g>0?'출석 완료! 코인 +'+g:g<0?'오늘 출석은 이미 했어요':'코인이 가득 찼어요. 출석 일수는 올라가요!');if(g<0)d()}}
d();addEventListener('bonus-save',function(){setTimeout(d,0)});addEventListener('storage',function(e){if(e.key==='nr_bonus')setTimeout(d,0)})})()"""


def today_bar() -> str:
    """홈 '오늘' 띠(2026-12-24, 코인 순환 계획 스레드 요청): 출석 + 오늘의 미션 진행(MIS 에서 읽음, 글자 고정 안 함) + 내 코인 + 다음 목표 한 줄."""
    return '<div class="todaybar" id="todaybar"></div>'


DAILY_JS = """(function(){var L=window.DAILY||[],el=document.getElementById('daily');if(!el||!L.length)return;
var K=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),n=Math.floor(Date.parse(K)/864e5),pick=[];
for(var i=0;i<Math.min(3,L.length);i++)pick.push(L[(n+i*Math.max(1,Math.floor(L.length/3)))%L.length]);
var me='';try{me=(window.Profile&&Profile.nick&&Profile.nick())||localStorage.getItem('nr_nick')||''}catch(e){}
el.innerHTML=pick.map(function(g,i){return '<a class="dc" href="/games/'+g.s+'"><img src="'+g.i+'" alt="" width="1280" height="720" loading="lazy"><span><b>'+g.n+'</b><span class="me" id="dm'+i+'">오늘 판 도전하기</span></span><span class="top"><em id="dt'+i+'">-</em><small>오늘 1위</small></span></a>'}).join('');
pick.forEach(function(g,i){fetch('/api/score?game='+g.s+'&day='+K).then(function(r){return r.json()}).then(function(r){if(!Array.isArray(r))return;
var t=document.getElementById('dt'+i),m=document.getElementById('dm'+i);if(!r.length){t.textContent='비어 있음';t.className='none';m.textContent='첫 1위가 되어 보세요';return}
t.textContent=r[0].score.toLocaleString()+'점';var k=-1;r.forEach(function(x,j){if(k<0&&me&&x.nick===me)k=j});m.textContent=k>=0?'내 순위 '+(k+1)+'위':(r.length+'명 도전 중')}).catch(function(){})})})()"""


def daily_box(listed: list[dict]) -> str:
    """'오늘의 도전' 3칸(2026-12-24 A안). 순위 게임 중 날짜마다 3개를 돌아가며 보여 주고, 1위 점수는 /api/score 실제 기록만(없으면 '비어 있음')."""
    ranked = [{"s": g["slug"], "n": g["name"], "i": _card_img(g["slug"])} for g in listed if g.get("ranked") and _card_img(g["slug"])]
    if not ranked:
        return ""
    data = json.dumps(ranked, ensure_ascii=False).replace("</", "<\\/")
    return ('<div class="secx"><h2>오늘의 도전</h2><span>매일 모두 같은 판 · 0시에 새로</span><a href="/rank">순위 전체 보기 ›</a></div>'
            f'<div class="daily" id="daily"></div><script>window.DAILY={data};{DAILY_JS}</script>')


TABS_JS = """(function(){var t=document.getElementById('gtabs');if(!t)return;t.onclick=function(e){var b=e.target.closest('button');if(!b)return;
t.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});var k=b.dataset.k;
document.querySelectorAll('.gsec').forEach(function(a){a.hidden=!(k==='all'||a.dataset.g===k)})}})()"""


def genre_sections(games: list[dict]) -> str:
    """홈·/games 게임 목록: 종류별 제목으로 나눠 보여 주고(2026-12-25 BK '첫 화면은 게임만 구분해서'), 위 단추는 한 종류만 보기. 링크는 모두 HTML 에 있다."""
    known = [k for k, _ in GENRES]
    parts = []
    for k, label in GENRES + [("etc", ETC_LABEL)]:
        part = [g for g in games if (g.get("genre") if g.get("genre") in known else "etc") == k]
        if part:
            parts.append((k, label, part))
    btn = '<button type="button" data-k="all" class="on" aria-pressed="true">전체</button>' + "".join(
        f'<button type="button" data-k="{k}" aria-pressed="false">{esc(l)}</button>' for k, l, _ in parts)
    secs = "".join(f'<section class="gsec" data-g="{k}"><h3 class="genre" id="g-{k}">{esc(l)} <small>{len(p)}</small></h3>{_grid(p)}</section>' for k, l, p in parts)
    return f'<div class="gtabs" id="gtabs">{btn}</div>{secs}<script>{TABS_JS}</script>'

# 서비스를 종료한 게임(BK 2026-12-13 "아예 오락실에서 삭제"): 게임·공략·그림 파일은 지웠다. 옛 주소 /games/<slug>(.html)·/guide/<slug> 가
# 404 가 되지 않게 그 자리에 '서비스 종료' 공지 페이지만 만든다. noindex(= 광고 코드 없음, page() 규칙) → 사이트맵·RSS·IndexNow 에 안 들어간다.
# 그 게임 스킨·업적 키(g:<slug>:…)는 브라우저에 남아도 어디서도 읽지 않는다. 서버는 score.js MAX 에 없어 점수 제출을 거절한다.
RETIRED = {"bag": "봉투 꽉!", "hansang": "한 상 콤보", "pusher": "동전탑", "range": "네온 사격장", "duel": "네온 듀얼",
           "teotbat": "할머니 텃밭"}  # 텃밭(BK 2026-12-29)은 테스터에게도 안 보인다. 그림·코드는 다시 쓰려고 shelf/teotbat/ 에 두고 사이트에는 안 나간다
RETIRED_TEXT = "더 좋은 게임에 집중하려고 이 게임은 내렸어요. 그동안 즐겨 주셔서 고마워요."
# 이어서 할 곳이 있는 게임: (안내 글, 단추 주소, 단추 글). 네온 듀얼 = BK 2026-12-26 카드 '내리고 에잇섬 연습장 만들기'(12/13 '내리지 말고 질을 올린다'의 예외).
# 본체 폴더 static/duel-app/ 은 에잇섬이 같이 쓰므로 지우지 않는다. 듀얼 본체 주소(duel-app/index.html)는 build() 가 이 안내로 넘긴다.
RETIRED_TO = {"duel": ("총싸움은 이제 에잇섬에서 해요. 에잇섬 첫 화면의 '사격장'에서 총 열두 자루를 골라 쏴 볼 수 있고, 1대1 결투와 4대4도 있어요. 네온 듀얼 꾸미기에 쓴 코인은 돌려 드려요.", "/games/eightsome", "에잇섬 하러 가기")}


def josa(word: str, a: str = "은", b: str = "는") -> str:
    """마지막 한글 글자에 받침이 있으면 a, 없으면 b."""
    for ch in reversed(word):
        if "가" <= ch <= "힣":
            return a if (ord(ch) - 0xAC00) % 28 else b
    return b


def notice_body(icon: str, h1: str, text: str, href: str = "/", label: str = "▶ 다른 게임 하러 가기") -> str:
    """게임 대신 보여 주는 공지(서비스 종료·고치는 중). class gnotice = 게임 열림 집계(GAMEPLAY_JS)에서 빼는 표시."""
    return (f'<div class="card gnotice" style="text-align:center;padding:30px 18px;margin-top:22px">'
            f'<h1 style="margin:8px 0 10px">{esc(h1)}</h1><p class="lead">{esc(text)}</p>'
            '<p style="margin:18px 0 4px"><a class="btn" href="' + href + '">' + esc(label) + "</a></p></div>")


# 자동 별명: 자유 입력이 없어서 욕설 관리가 필요 없다. functions/api/score.js 와 같은 목록.
ADJ = ["빠른", "느긋한", "용감한", "졸린", "배고픈", "신난", "수줍은", "똑똑한", "엉뚱한", "반짝이는", "조용한", "씩씩한", "날쌘", "포근한", "명랑한", "꼼꼼한"]
ANI = ["수달", "고양이", "강아지", "판다", "펭귄", "다람쥐", "여우", "너구리", "부엉이", "고래", "토끼", "햄스터", "거북이", "사슴", "오리", "곰"]


# 가로 화면 = 게임만 꽉 차게(BK 11/14). 휴대폰(터치)에서 가로로 돌리면 머리글·설명·규칙을 숨기고 게임 부분만 화면에 채운다.
# 화면 회전은 '사용자 동작'이 아니라서 브라우저가 전체 화면 요청을 막는다. 그래서 가로 상태에서 처음 누를 때 전체 화면을 요청한다.
# 아이폰 사파리는 일반 페이지 전체 화면 API가 없어서 CSS로 화면 채우기만 한다(주소창은 사파리가 알아서 줄임).
# 자체 전체 화면이 있는 게임(meta.json "ownfs": true)은 건드리지 않는다.
LAND_CSS = """html.lsm header,html.lsm footer,html.lsm .lsx{display:none!important}html.lsm main.wrap{max-width:none;padding:6px 10px 10px}html.lsm main.wrap>.lsp{margin-top:0;margin-bottom:8px}
html.lsm .challenge{display:none}.lsbar{display:none}html.lsm .lsbar{display:flex;justify-content:flex-end;gap:6px;margin:0 0 8px}html.lsm .lsbar button{font:inherit;font-size:13px;font-weight:700;border:1px solid var(--line);background:#0c0620cc;color:var(--ink);border-radius:999px;padding:6px 10px;cursor:pointer;min-height:44px;min-width:44px}
html.lsm #dg{width:min(100%,calc((100dvh - 40px) / 1.2))!important;margin:0 auto}html.lsm .pad{height:min(220px,calc(100dvh - 120px))}"""
LAND_JS = r"""(function(){const T=matchMedia('(pointer: coarse)'),L=matchMedia('(orientation: landscape)'),H=document.documentElement,d=document;
const m=d.querySelector('main.wrap');if(!m)return;let play=false;
// 게임 부분 = 제목·설명·공유 버튼 다음부터, 상점·순위·규칙 제목·광고 전까지.
for(const e of m.children){if(e.id==='gshop'||e.id==='rankbox'||e.tagName==='H2'||e.classList.contains('ad'))play=null;
 if(play&&e.tagName!=='SCRIPT')e.classList.add('lsp');else e.classList.add('lsx');if(play===false&&e.classList.contains('preshare'))play=true}
if(!m.querySelector('.lsp'))return;
const bar=d.createElement('div');bar.className='lsbar';bar.innerHTML='<button type="button" data-k="f">⛶ 전체 화면</button><button type="button" data-k="x">✕ 원래 화면</button>';const ps=m.querySelectorAll('.lsp');ps[ps.length-1].after(bar);
let off=false,up=0;const fs=()=>d.fullscreenElement||d.webkitFullscreenElement;
function full(){if(fs())return;const r=H.requestFullscreen||H.webkitRequestFullscreen;if(!r)return;try{const p=r.call(H,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}catch(e){}}
const fb=bar.querySelector('[data-k=f]');function fbtn(){fb.hidden=!(H.requestFullscreen||H.webkitRequestFullscreen)||!!fs()}
function apply(){const on=T.matches&&L.matches&&!off;if(on===H.classList.contains('lsm'))return;H.classList.toggle('lsm',on);fbtn();
 if(on)scrollTo(0,0);else if(fs()){try{(d.exitFullscreen||d.webkitExitFullscreen).call(d)}catch(e){}}setTimeout(()=>dispatchEvent(new Event('resize')),60)}
L.addEventListener?L.addEventListener('change',()=>{off=false;apply()}):L.addListener(()=>{off=false;apply()});apply();
// 가로 상태의 첫 터치에서 주소창까지 숨기는 진짜 전체 화면으로(안드로이드 크롬·삼성 인터넷).
d.addEventListener('pointerdown',e=>{if(H.classList.contains('lsm')&&!bar.contains(e.target))full()},true);
bar.addEventListener('click',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k==='f'){up=1;full()}if(k==='x'){off=true;apply()}});
// 단추는 게임 아래쪽에 있다: 내려가서 누른 채로 두면 게임 윗부분(점수·단계)이 화면 밖에 남는다(2026-12-30)
d.addEventListener('fullscreenchange',()=>{const t=up&&fs();up=0;fbtn();if(t)scrollTo(0,0);setTimeout(()=>{if(t&&fs())scrollTo(0,0);dispatchEvent(new Event('resize'))},60)})})();"""

COMMON_JS = (
    "let KST=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);"
    "function seeded(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}"
    "return function(){h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}"
    # 이 게임의 오늘 최고: 서버가 받은 것(nr_best_)과 아직 못 올려 이 기기에 둔 것(nr_pend_) 가운데 높은 쪽(2026-12-28 시험관: 서버가 바쁜 날 다음 판에 '오늘 최고'가 더 낮게 나옴)
    "function dayBest(g){let b=0;try{b=+localStorage.getItem('nr_best_'+g+'_'+KST)||0;const p=JSON.parse(localStorage.getItem('nr_pend_'+g)||'null');if(p&&p.d===KST&&p.s>b)b=+p.s||b}catch(e){}return b}"
    "function shareText(t){const m=t.match(/https?:\\/\\/\\S+$/);shareLink(t.split('\\n')[0],m?m[0]:location.href,t)}"
    f"const ADJ={json.dumps(ADJ, ensure_ascii=False)},ANI={json.dumps(ANI, ensure_ascii=False)};"
    "function nickOk(n){const p=String(n||'').split(' ');return (p.length===3&&ADJ.includes(p[0])&&ANI.includes(p[1])&&/^\\d{1,2}$/.test(p[2]))||profileNickOk(n)}"
    "function challengeUrl(score){return location.origin+location.pathname+'?c='+Math.floor(score)+'&n='+encodeURIComponent(myNick())+'&d='+KST}"
    "addEventListener('DOMContentLoaded',()=>{const q=new URLSearchParams(location.search),c=parseInt(q.get('c'),10),n=q.get('n'),d=q.get('d');"
    "if(!(c>0)||!nickOk(n)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(d||''))return;const h=document.querySelector('main h1');if(!h)return;"
    "const b=document.createElement('div');b.className='challenge';const t=document.createElement('b');t.textContent=n+'님의 '+(d===KST?'오늘':d.slice(5).replace('-','/'))+' 기록 '+c.toLocaleString()+'점';"
    "b.append('🔥 ',t,document.createElement('br'),d===KST?'같은 판으로 이겨 보세요!':'오늘 판으로 도전해 보세요!');h.after(b)});"
    "let NK0=null;function myNick(){let n=NK0;try{n=localStorage.getItem('nr_nick')||n}catch(e){}if(!n||!(/^\\S+ \\S+ \\d{1,2}$/.test(n)||profileNickOk(n))){n=ADJ[Math.floor(Math.random()*ADJ.length)]+' '+ANI[Math.floor(Math.random()*ANI.length)]+' '+Math.floor(Math.random()*100);try{localStorage.setItem('nr_nick',n)}catch(e){NK0=n}}return n}"
)

RANK_HTML = """<div class="card" id="rankbox"><h2 style="margin-top:0">도전 순위</h2><p class="muted">오늘은 모두 같은 판이에요. 내 별명: <b id="mynick"></b> <button class="share" type="button" id="renick">별명·프로필 설정</button></p><p class="re"><button class="share" type="button" data-w="0" style="font-weight:800">오늘</button> <button class="share" type="button" data-w="1">최근 7일 (프로필)</button></p><ol id="rk" class="list"><li class="muted">불러오는 중…</li></ol><p class="muted rnote">오늘 순위는 매일 0시(한국 시간)에 새로 시작해요. <b>프로필을 만든 사람의 기록은 7일 동안 보관</b>돼서 \'최근 7일\' 순위와 내 프로필에서 볼 수 있어요. 자동 별명 기록은 그날만 보여요.</p><p><a href="/rank">전체 순위 보기 →</a></p><p class="mkp" hidden><a class="btn" href="/profile">별명 정하고 순위 올리기</a></p></div>"""

RANK_JS = """
function ttl(id){const t=id&&TITLES.find(x=>x.id===id);return t?' <span class="ttl">「'+t.name+'」</span>':''}
function nck(x){const c=x.nc&&NCOLORS.find(k=>k.id===x.nc),lv=x.wf&&window.Bonus?Bonus.frOf(x.wf,x.fr):0,sp=x.nick.indexOf(' ');if(lv&&sp>0)return '<span class="fr fr'+lv+'">'+x.nick.slice(0,sp)+'</span> '+nck({nick:x.nick.slice(sp+1),nc:x.nc});return c?'<span style="color:'+c.c+';font-weight:800;text-shadow:0 0 8px '+c.c+'88">'+x.nick+'</span>':x.nick}
(function(){const G=location.pathname.split('/').pop();const $r=id=>document.getElementById(id);$r('mynick').textContent=myNick();
$r('renick').onclick=()=>{location.href='/profile'};
let W=0;document.querySelectorAll('#rankbox [data-w]').forEach(b=>b.onclick=()=>{W=+b.dataset.w;document.querySelectorAll('#rankbox [data-w]').forEach(x=>x.style.fontWeight=x===b?'800':'400');load()});
let lsq=0;async function load(f){const sq=++lsq;try{const r=await (await fetch('/api/score?game='+G+'&day='+KST+(W?'&week=1':'')+(f?'&f='+Date.now():''))).json();if(sq!==lsq)return;const me=myNick();
if(!Array.isArray(r)){$r('rk').innerHTML='<li class="muted">'+(r&&r.msg||'순위를 잠시 불러올 수 없어요.')+' 게임은 그대로 할 수 있어요.</li>';return}
$r('rk').innerHTML=r.length?r.map(x=>'<li'+(x.nick===me?' style="font-weight:800"':'')+'>'+nck(x)+ttl(x.ti)+(x.t?' <small class="tag">테스터</small>':'')+' · '+x.score.toLocaleString()+'점</li>').join(''):(W?'<li class="muted">최근 7일 프로필 기록이 아직 없어요. 프로필을 만들고 도전해 보세요!</li>':'<li class="muted">아직 기록이 없어요. 첫 기록의 주인공이 되어 보세요!</li>')}catch(e){$r('rk').innerHTML='<li class="muted">순위를 불러오지 못했어요.</li>'}}
// 탭을 켜 둔 채 날이 바뀜: 끝낸 판 점수는 오늘 날짜로 올리고(어제 날짜는 서버가 안 받음), 판 중이 아닐 때 새로 불러와 오늘 판·오늘 순위로 맞춘다
const kNow=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10),K0=kNow();let lastIn=Date.now();
['pointerdown','keydown'].forEach(n=>addEventListener(n,()=>{lastIn=Date.now()},true));
function dayRoll(){if(kNow()===K0)return;const f=window.__pgBusy;if(typeof f!=='function')return;let b=1;try{b=f()}catch(e){}if(b)return;if(document.hidden||Date.now()-lastIn>30000)location.reload()}
setInterval(dayRoll,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastIn=0;dayRoll();lastIn=Date.now()}});
window.submitScore=async function(score,day){if(/^\\d{4}-\\d\\d-\\d\\d$/.test(day||''))KST=day;else if(kNow()!==KST)KST=kNow();score=Math.floor(score);try{window.nrPlay&&nrPlay(G,score)}catch(e){}if(window.Bonus)Bonus.played(G);let best=0;try{best=+localStorage.getItem('nr_best_'+G+'_'+KST)||0}catch(e){}
if(score<=best){load();return}
// 서버가 받은 뒤에만 '오늘 최고'로 적는다(2026-12-06): 먼저 적어 두면 올리기가 실패했을 때 그 기록이 다시는 안 올라갔다
pend(score);/* 먼저 이 기기에 적어 둔다: 올리는 사이에 창을 닫아도 다음에 다시 올라가게 */const k=await post(score);if(k)kept(score);if(k===1){let o=null;try{o=JSON.parse(localStorage.getItem('nr_pend_'+G)||'null')}catch(e){}if(o&&o.d===KST&&o.s>score){const k2=await post(o.s);if(k2)kept(o.s)}/* 전에 못 올린 더 높은 기록도 지금 같이 */if(window.Bonus&&score>0)Bonus.mission('r');load(1)}else if(k===2)load();else{$r('rk').innerHTML='<li class="muted">지금은 순위 서버가 바빠요. 기록 '+score.toLocaleString()+'점은 이 기기에 저장해 두고 다음에 다시 올릴게요.</li>'}return k};
// 트래픽 폭주 대비(2026-11-14): 서버가 바쁘면(503·429·연결 실패) 기록을 이 기기에 두었다가, 같은 날 다음에 이 게임을 열면 한 번 더 올린다.
async function post(score){try{const r=await fetch('/api/score',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({game:G,day:KST,score,nick:myNick(),code:(window.Profile&&Profile.code())||undefined})});
const j=await r.json().catch(()=>({}));const k=r.ok&&j.ok?1:r.status===400?2:0;if(k&&window.Profile&&Profile.code())try{localStorage.setItem('nr_bp_'+G,bpk())}catch(e){}return k}catch(e){return 0}}
// 프로필을 이은 날(2026-12-25 '냄새나는토끼 기록 저장 안 됨'): 프로필 없이 먼저 올린 오늘 최고 기록은 이 기기 최고(nr_best_)라서 다시 안 보내져 프로필 기록·7일 순위에 빠졌다.
// 그래서 프로필이 있고 오늘 이 프로필로 이 게임 기록을 아직 안 보냈으면, 게임을 열 때 이 기기 오늘 최고를 복구 코드와 함께 한 번 보낸다(서버가 같은 별명 익명 줄을 프로필 줄로 옮김).
function bpk(){return KST+'|'+String((window.Profile&&Profile.code())||'').slice(-4)}
// 같은 날 이미 대기 중인 더 높은 기록은 낮은 점수로 덮지 않는다(2026-12-15 시험관: 5,731점 실패 뒤 785점 실패 → 785 로 덮여 높은 기록이 사라짐)
function pend(score){try{let o=null;try{o=JSON.parse(localStorage.getItem('nr_pend_'+G)||'null')}catch(e){}if(o&&o.d===KST&&o.s>score)score=o.s;localStorage.setItem('nr_pend_'+G,JSON.stringify({d:KST,s:score}))}catch(e){}}
// 대기 기록은 서버가 받은 뒤에만 지운다(2026-12-28): 먼저 지우면 올리는 사이에 창을 닫았을 때 그 기록이 사라진다. 받으면 '오늘 최고'로도 적는다
function kept(v){try{const b='nr_best_'+G+'_'+KST;if(v>(+localStorage.getItem(b)||0))localStorage.setItem(b,v);const o=JSON.parse(localStorage.getItem('nr_pend_'+G)||'null');if(!o||o.d!==KST||!(o.s>v))localStorage.removeItem('nr_pend_'+G)}catch(e){}}
(async function(){let p=null;try{p=JSON.parse(localStorage.getItem('nr_pend_'+G)||'null');if(p&&(p.d!==KST||!(p.s>0)))localStorage.removeItem('nr_pend_'+G)}catch(e){}
if(p&&p.d===KST&&p.s>0){const k=await post(p.s);if(k)kept(p.s);if(k===1){if(window.Bonus)Bonus.mission('r');return load(1)}}
let b0=0,mk='';try{b0=+localStorage.getItem('nr_best_'+G+'_'+KST)||0;mk=localStorage.getItem('nr_bp_'+G)||''}catch(e){}
if(b0>0&&window.Profile&&Profile.code()&&mk!==bpk()){const k=await post(b0);if(k===1)return load(1)}load()})()})();
"""

RANK_PAGE_JS = """
function ttl(id){const t=id&&TITLES.find(x=>x.id===id);return t?' <span class="ttl">「'+t.name+'」</span>':''}
function nck(x){const c=x.nc&&NCOLORS.find(k=>k.id===x.nc),lv=x.wf&&window.Bonus?Bonus.frOf(x.wf,x.fr):0,sp=x.nick.indexOf(' ');if(lv&&sp>0)return '<span class="fr fr'+lv+'">'+x.nick.slice(0,sp)+'</span> '+nck({nick:x.nick.slice(sp+1),nc:x.nc});return c?'<span style="color:'+c.c+';font-weight:800;text-shadow:0 0 8px '+c.c+'88">'+x.nick+'</span>':x.nick}
let cur=document.querySelector('[data-g]').dataset.g,W=0,rseq=0;const me=myNick();
document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{W=+b.dataset.w;document.querySelectorAll('[data-w]').forEach(x=>x.style.fontWeight=x===b?'800':'400');show(cur)});
async function show(g){cur=g;document.querySelectorAll('[data-g]').forEach(b=>b.style.fontWeight=b.dataset.g===g?'800':'400');
const sq=++rseq;try{const r=await (await fetch('/api/score?game='+g+'&day='+KST+(W?'&week=1':''))).json();if(sq!==rseq)return;if(!Array.isArray(r)){document.getElementById('rk').innerHTML='<li class="muted">'+(r&&r.msg||'순위를 잠시 불러올 수 없어요.')+'</li>';return}document.getElementById('rk').innerHTML=r.length?r.map(x=>'<li'+(x.nick===me?' style="font-weight:800"':'')+'>'+nck(x)+ttl(x.ti)+(x.t?' <small class="tag">테스터</small>':'')+' · '+x.score.toLocaleString()+'점</li>').join(''):'<li class="muted">아직 기록이 없어요.</li>'}catch(e){}}
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>show(b.dataset.g));show(cur);
"""


def crumbs(cfg: dict, trail: list[tuple[str, str]]) -> dict:
    base = cfg["baseUrl"].rstrip("/")
    items = [("홈", "")] + trail
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": f"{base}/{p}"} for i, (n, p) in enumerate(items)]}


def pub_id(cfg: dict) -> str:
    """adsensePublisherId 는 pub-… 또는 ca-pub-… 둘 다 허용 → pub-…"""
    p = (cfg.get("adsensePublisherId") or "").strip()
    return p[3:] if p.startswith("ca-") else p


def ad_slot(cfg: dict) -> str:
    """본문 광고 1칸. ID가 하나도 없으면 빈 문자열(자리도 안 생김).
    애드센스 승인 후 adsenseSlot(디스플레이 광고 단위 번호)이 있으면 애드센스, 없으면 카카오 애드핏(adfitUnit 모바일 320x100, adfitUnitPc 728x90)."""
    pub, slot = pub_id(cfg), (cfg.get("adsenseSlot") or "").strip()
    if pub and slot:
        return (f'<div class="ad"><small>광고</small><ins class="adsbygoogle" style="display:block" data-ad-client="ca-{esc(pub)}" data-ad-slot="{esc(slot)}" '
                'data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>')
    m, pc = (cfg.get("adfitUnit") or "").strip(), (cfg.get("adfitUnitPc") or "").strip()
    if m or pc:
        return f'<div class="ad" data-m="{esc(m)}" data-p="{esc(pc)}"><small>광고</small></div>'
    return ""


# 애드핏: 화면 폭에 맞는 단위 하나만 넣는다(숨겨 둔 광고로 노출을 부풀리지 않음).
ADFIT_JS = """
(function(){var s=document.querySelectorAll('.ad[data-m]');if(!s.length)return;var w=innerWidth>=760,n=0;
s.forEach(function(d){var u=w?(d.dataset.p||d.dataset.m):d.dataset.m;if(!u){d.remove();return}var big=w&&u===d.dataset.p;var i=document.createElement('ins');i.className='kakao_ad_area';i.style.display='none';
i.setAttribute('data-ad-unit',u);i.setAttribute('data-ad-width',big?'728':'320');i.setAttribute('data-ad-height',big?'90':'100');d.appendChild(i);n++});
if(n){var j=document.createElement('script');j.async=true;j.src='//t1.daumcdn.net/kas/static/ba.min.js';document.body.appendChild(j)}})();
"""


def fetch_stats(base: str, ids: list[str], timeout: float = 6) -> dict:
    """빌드할 때 실제 투표 집계(/api/vote 공개 GET)를 가져온다. 실패하면 있는 만큼만(없으면 {}) → 집계 문장 없이 빌드."""
    out: dict = {}
    for i in range(0, len(ids), 30):
        url = f"{base.rstrip('/')}/api/vote?ids=" + ",".join(ids[i:i + 30])
        try:
            req = urllib.request.Request(url, headers={"user-agent": "5raksil-build/1.0"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = json.loads(r.read().decode("utf-8"))
            out.update({k: v for k, v in data.items() if isinstance(v, dict)})
        except Exception as e:  # 사이트가 아직 없거나 네트워크 차단: 집계 없이 진행
            print(f"집계 가져오기 실패({e.__class__.__name__}), 집계 없이 빌드")
            break
    return out


def summary(q: dict, c: dict | None) -> dict | None:
    """실제 숫자로만 만든 결과 요약. 표가 적으면 None."""
    if not c:
        return None
    a, b = int(c.get("a", 0)), int(c.get("b", 0))
    t = a + b
    if t < STAT_MIN:
        return None
    pa = round(a * 100 / t)
    pb = 100 - pa
    lead = q["a"] if a >= b else q["b"]
    gap = abs(pa - pb)
    if gap <= 10:
        phrase = "거의 반반으로 갈렸어요"
    elif gap <= 30:
        phrase = f"‘{lead}’ 쪽이 조금 앞섰어요"
    else:
        phrase = f"‘{lead}’ 쪽으로 크게 기울었어요"
    rs = [(int(c.get(k, 0)), e) for k, e in EMOJI]
    top = max(rs)
    return {"t": t, "pa": pa, "pb": pb, "gap": gap, "phrase": phrase, "react": top[1] if top[0] >= 3 else "", "rn": top[0], "q": q}


def stat_html(s: dict, asof: date) -> str:
    q = s["q"]
    react = f" 가장 많이 눌린 반응은 {s['react']}예요." if s["react"] else ""
    return (f'<div class="stat">📊 지금까지 {s["t"]:,}명이 투표했어요. ‘{esc(q["a"])}’ {s["pa"]}% · ‘{esc(q["b"])}’ {s["pb"]}%로 {esc(s["phrase"])}.{react}'
            f'<small>{asof.month}월 {asof.day}일 집계 기준. 투표하면 지금 결과가 바로 보여요.</small></div>')

# 공유: 카카오 키(KAKAO_JS_KEY, Cloudflare 변수)가 있으면 "카카오톡 / 다른 앱" 선택 창, 없으면 기기 공유창·복사.
SHARE_JS = """
function shareOk(){if(window.Bonus)Bonus.ach('share')}
function plainShare(text){if(navigator.share)navigator.share({text}).then(shareOk).catch(()=>{});else if(navigator.clipboard){navigator.clipboard.writeText(text).then(()=>{shareOk();alert('링크를 복사했어요. 친구에게 붙여 넣어 보세요!')}).catch(()=>{})}}
function shareLink(title,url,text){if(text.indexOf(url)<0)text+='\\n'+url;if(!(window.Kakao&&Kakao.isInitialized&&Kakao.isInitialized())){plainShare(text);return}
const m=url.match(/\\/q\\/(\\d{8}-\\d)/);const og=document.querySelector('meta[property="og:image"]');const img=m?location.origin+'/og/q/'+m[1]+'.png':(og?og.content:location.origin+'/og.png');
const box=document.createElement('div');box.className='shsheet';box.innerHTML='<div><b>공유하기</b><button type="button" data-k="k">💬 카카오톡</button><button type="button" data-k="o">📤 다른 앱 · 링크 복사 (첫 공유 🪙+2)</button><button type="button" data-k="x">닫기</button></div>';
box.onclick=e=>{const k=e.target.dataset&&e.target.dataset.k;if(e.target===box||k==='x'){box.remove();return}if(!k)return;box.remove();
if(k==='k'){try{Kakao.Share.sendDefault({objectType:'feed',content:{title:title.slice(0,80),description:(text.split('\\n').slice(1,3).join(' ').replace(url,'').trim().slice(0,80)||'가입 없이 바로 하는 무료 게임')+' · '+location.host.replace('www.',''),imageUrl:img,link:{mobileWebUrl:url,webUrl:url}},buttons:[{title:'나도 하러 가기',link:{mobileWebUrl:url,webUrl:url}}]})}catch(err){plainShare(text)}}else plainShare(text)};['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup'].forEach(t=>box.addEventListener(t,e=>e.stopPropagation()));(document.fullscreenElement||document.webkitFullscreenElement||document.body).appendChild(box)}
"""


# 출석체크 보너스(2026-11-13 BK): 모든 게임은 코인 없이 무료로 끝까지 할 수 있고, 출석은 '덤'만 준다.
# 코인은 출석·게임 업적·결과 공유로만 생긴다(광고 클릭·시청과 무관, 판매·현금 교환 없음). 기록은 이 브라우저 localStorage 에만.
# 코인 사용: 이어하기(한 판 1번) + 스킨 사기(BK: 화려할수록 비싸게). 스킨은 겉모습만, 점수·판정 영향 없음.
BONUS_MAX_COINS = 199  # 2026-11-14 코인 쓰임 확대로 60 → 199
SKINS = [  # 모든 게임 공통 '내 네온 색'. p = 코인 가격. c = [밝은 색, 기본 색, 어두운 색]
    {"id": "cy", "name": "네온 청록", "p": 0, "c": ["#e9fdff", "#22d3ee", "#0e7490"]},
    {"id": "pk", "name": "체리 핑크", "p": 2, "c": ["#ffe9f3", "#ff3d9a", "#9d174d"]},
    {"id": "gr", "name": "오로라 그린", "p": 3, "c": ["#ecfdf5", "#3ddc84", "#15803d"]},
    {"id": "or", "name": "선셋 오렌지", "p": 3, "c": ["#fff1e6", "#ff8a3d", "#9a3412"]},
    {"id": "pu", "name": "보랏빛 성운", "p": 4, "c": ["#f5edff", "#b06bff", "#6b21a8"]},
    {"id": "gd", "name": "황금", "p": 5, "c": ["#fffbe6", "#ffd23f", "#a16207"]},
]
# 디자인 스킨: 캐릭터 모양 자체가 바뀜. 화려할수록 비싸다.
DESIGNS = [
    {"g": "starlight", "id": "cat", "name": "냥냥 요격기", "icon": "🐱", "p": 6},
    {"g": "starlight", "id": "ufo", "name": "원반 UFO", "icon": "🛸", "p": 8},
    {"g": "starlight", "id": "dragon", "name": "드래곤 파이터", "icon": "🐉", "p": 12},
    {"g": "starlight", "id": "kite", "name": "방패연", "icon": "🪁", "p": 11, "from": "2026-12-28"},
    {"g": "starlight", "id": "aurora", "name": "오로라 세라프", "icon": "🌈", "p": 50, "leg": 1, "say": "여섯 날개 깃마다 오로라 빛이 흐르고, 지나온 자리에 오로라 커튼이 남아요."},
    {"g": "tongtong", "id": "cat", "name": "냥이 통통", "icon": "🐱", "p": 5},
    {"g": "tongtong", "id": "frog", "name": "개구리 통통", "icon": "🐸", "p": 7},
    {"g": "tongtong", "id": "astro", "name": "우주인 통통", "icon": "🧑‍🚀", "p": 10},
    {"g": "tongtong", "id": "whale", "name": "별고래", "icon": "🐋", "p": 50, "leg": 1, "say": "은하를 품은 고래예요. 별고리가 돌고, 달린 자리에 은하수가 남아요."},
    {"g": "tongtong", "id": "sheep", "name": "구름 양", "icon": "🐑", "p": 11, "from": "2026-12-28"},  # 새해 세트(2027 양띠 해)
    {"g": "survivor", "id": "cat", "name": "냥이 루미", "icon": "🐱", "p": 5},
    {"g": "survivor", "id": "robot", "name": "로봇 루미", "icon": "🤖", "p": 8},
    {"g": "survivor", "id": "ghost", "name": "유령 루미", "icon": "👻", "p": 12},
    {"g": "survivor", "id": "dokkaebi", "name": "꼬마 도깨비", "icon": "🪄", "p": 12, "from": "2026-12-28"},
    {"g": "survivor", "id": "phoenix", "name": "불사조 루미", "icon": "🔥", "p": 50, "leg": 1, "say": "겹겹이 단 불깃 날개에 꽁지깃 셋이 따라 흐르고, 지나온 자리에 불길이 남아요."},
    {"g": "tower", "id": "cake", "name": "케이크 탑", "icon": "🍰", "p": 5},
    {"g": "tower", "id": "brick", "name": "벽돌 성", "icon": "🧱", "p": 7},
    {"g": "tower", "id": "ice", "name": "얼음 궁전", "icon": "🧊", "p": 10},
    {"g": "tower", "id": "crystal", "name": "무지개 크리스털 탑", "icon": "💎", "p": 50, "leg": 1, "say": "층마다 색이 도는 깎은 보석 탑이에요. 딱 맞게 쌓은 층에는 보석 띠가 둘러져요."},
    {"g": "tower", "id": "honey", "name": "꿀벌집 탑", "icon": "🍯", "p": 9},  # 12/7 격주
    {"g": "tower", "id": "giwa", "name": "기와 탑", "icon": "🏠", "p": 11, "from": "2027-01-11"},
    {"g": "starcandy", "id": "marble", "name": "구슬 사탕", "icon": "🔮", "p": 5},
    {"g": "starcandy", "id": "planet", "name": "젤리 행성", "icon": "🪐", "p": 8},
    {"g": "starcandy", "id": "gem", "name": "보석 별", "icon": "💎", "p": 12},
    {"g": "starcandy", "id": "galaxy", "name": "은하수 별사탕", "icon": "🌌", "p": 50, "leg": 1, "say": "사탕마다 나선 은하가 들어 있어요. 무지개 테두리가 돌고, 작은 별 두 개가 맴돌아요."},
    # 얼음! 인형가게(12/28): 곰인형이 입는 차림. 어떤 인형을 골라도 입고, 겉모습만 바뀐다(dollshop-app/models.js dressBear)
    {"g": "dollshop", "id": "bow", "name": "물방울 리본", "icon": "🎀", "p": 5},
    {"g": "dollshop", "id": "pack", "name": "꼬마 배낭", "icon": "🎒", "p": 8},
    {"g": "dollshop", "id": "muffler", "name": "사탕 줄무늬 목도리", "icon": "🧣", "p": 11},
    {"g": "dollshop", "id": "cape", "name": "별빛 망토", "icon": "🌟", "p": 50, "leg": 1, "say": "밤하늘을 담은 벨벳 망토예요. 금빛 별이 은은하게 빛나고, 걸으면 뒤로 펄럭여요."},
    # 큐브 맞짱(1/2): 총 마감. 1인칭 손에 든 총의 색만 바뀐다(cubeduel-app/main.js FINISH)
    {"g": "cubeduel", "id": "mint", "name": "박하 마감", "icon": "🟩", "p": 5},
    {"g": "cubeduel", "id": "sunset", "name": "노을 마감", "icon": "🟧", "p": 8},
    {"g": "cubeduel", "id": "brick", "name": "벽돌 마감", "icon": "🟥", "p": 11},
    {"g": "cubeduel", "id": "galaxy", "name": "은하 마감", "icon": "🌌", "p": 50, "leg": 1, "say": "남색 몸통에 금빛 손잡이를 단 총 마감이에요. 어떤 무기를 들어도 같은 색으로 맞춰져요."},
    # 빙글 탑(12/29): 층 옆벽·바닥·테두리·난간·꿀단지를 한 벌로 갈아입는다. 겉모습만(binggeul-app/skins.js)
    {"g": "binggeul", "id": "jang", "name": "장독대 탑", "icon": "🏺", "p": 5},
    {"g": "binggeul", "id": "book", "name": "헌책 탑", "icon": "📚", "p": 8},
    {"g": "binggeul", "id": "knit", "name": "뜨개 탑", "icon": "🧶", "p": 11},
    {"g": "binggeul", "id": "jagae", "name": "자개 탑", "icon": "🐚", "p": 50, "leg": 1, "say": "층을 돌릴 때마다 자개 빛깔이 달라져요."},
]
# 게임 이름, 기본 모습 이름, 그림이 없을 때 이모지, 상점에서 부르는 종류 이름
DESIGN_GAMES = {"starlight": ["별빛 요격대", "NX-7 기본", "✈️", "내 비행기"], "tongtong": ["통통 네온런", "통통이 기본", "🔵", "캐릭터"], "tower": ["하늘 탑 쌓기", "네온 빌딩 기본", "🏢", "탑 모양"], "survivor": ["네온 생존자", "루미 기본", "🧿", "캐릭터"], "starcandy": ["별사탕 합치기", "네온 별사탕", "🍬", "별사탕 모양"], "dollshop": ["얼음! 인형가게", "기본 목도리", "🧸", "차림"], "binggeul": ["빙글 탑", "돌 탑", "🍯", "탑 옷"], "cubeduel": ["큐브 맞짱", "기본 마감", "🔫", "총 마감"]}
# 업적·공유 보너스 코인(각 1번만): sl5 별빛 5단계, tt500 통통 500m, share 결과 공유 (rg4 사격장 4단계는 12/13 게임 종료로 뺌. 이미 받은 코인은 그대로)
ACH = {"sl5": ["별빛 요격대 STAGE 5 도달", 3], "tt500": ["통통 네온런 500m 도달", 3], "tw30": ["하늘 탑 쌓기 30층 도달", 3], "sv3": ["네온 생존자 3분 생존", 3], "share": ["게임 결과 친구에게 공유하기", 2]}
ACH["np5"] = ["오늘의 숫자 퍼즐 5판 모두 힌트 없이 풀기", 3]  # 2026-11-14 숫자 퍼즐
ACH["sc8"] = ["별사탕 합치기 무지개별 만들기", 3]  # 2026-11-14 별사탕 합치기
ACH["prof"] = ["별명(프로필) 만들어 코인·기록 지키기", 3]  # 2026-12-24 기록 지키기(BK '기록을 최우선으로 보호')
ACH["bg5"] = ["빙글 탑 꼬마 왕 처음 막기", 3]  # 2026-12-29 빙글 탑 5단계를 넘김(출석 1 + 첫 판 1 + 이것 3 = 첫날 장독대 탑)
# 코인 쓰임 1단계(BK 2026-11-14 "코인을 모아야 하는 이유"): 오늘의 미션·첫 플레이 보너스·아바타 30종·칭호·출석 보호권·통통 이어하기
# 하루에 버는 양 ≈ 출석 1 + 미션 3 + 다 깨면 1 = 🪙5. 쓰는 곳은 모두 꾸미기·편의(점수·능력 영향 없음).
MISSIONS = {"p": "게임 2가지 해 보기", "v": "밸런스 질문 1개 투표하기", "r": "순위 게임에서 오늘 기록 남기기"}  # 옛 고정 미션(12/24 전). 아래 칸 나누기로 바뀜
# 매일 바뀌는 오늘의 미션(BK 2026-12-24 '출석→미션→코인 순환', '사람들이 들어와서 재밌게 즐길 수 있는 사이트'):
# 날짜로 자동으로 3개를 고른다(사람 손 0). 1칸 = 에잇섬(주력 게임), 2칸 = 사이트 활동, 3칸 = 게임 하나. 보상은 그대로 하나에 🪙1 + 셋 다 🪙1.
# [id, 글, 종류, 대상, 횟수] 종류: g=그 게임 n판, k=서로 다른 게임 n가지, t=에잇섬에서 이기거나 n등 안, v=투표, r=순위 기록, u=꾸미기 바꾸기(산 것·무료 아바타 모두). id 는 서버 profile.js 의 got 규칙과 맞춘다.
MIS_ISLE = [["i1", "에잇섬 한 판 하기", "g", "eightsome", 1], ["i2", "에잇섬 두 판 하기", "g", "eightsome", 2], ["i3", "에잇섬에서 이기거나 3등 안에 들기", "t", "eightsome", 3]]
# i3(12/29): 에잇섬 game.js 가 판 끝에 넘기는 {win, duel, place, places} 로 센다. 4대4·결투는 팀이 둘뿐이라 이긴 판만, 나머지는 3등 안.
MIS_SITE = [["p", "게임 2가지 해 보기", "k", "", 2], ["q", "게임 3가지 해 보기", "k", "", 3], ["v", "밸런스 질문 1개 투표하기", "v", "", 1], ["r", "순위 게임에서 오늘 기록 남기기", "r", "", 1], ["u", "아바타나 꾸미기 하나 바꿔 보기", "u", "", 1]]
# 주의: 탑쌓기는 한 판에 played 가 두 번(game.js + submitScore) 불려 판 수가 2씩 오른다 → 게임 칸에 "n판" 미션을 넣기 전에 고칠 것
MIS_GAMES = ["tower", "starcandy", "tongtong", "starlight", "dodge", "stop", "numpuzzle", "chosung", "spot", "lasso", "reaction", "majority"]  # 판 끝에 Bonus.played/submitScore 를 부르는 게임만

# 이번 주 도장판(2026-12-29, BK '방문자 수 상관없이 운영 개선해요'): 월~일(한국 시간). 하루 도장 4개까지(출석 1 + 미션 3). 하루 빠져도 지워지지 않고 월요일에 새로 시작.
# 왜: 7일 연속 출석 칸은 하루만 빠져도 1일로 돌아가 거의 아무도 못 채웠고(12/29 실제 기록: 13·14일 출석한 두 사람의 연속은 1·3일), 코인이 가득 찬 사람은 미션을 할 이유가 없었다.
# [도장 수, 코인]. 마지막 칸을 채우면 '완성한 주' 하나. 일주일에 최대 🪙10.
WEEK_TIERS = [[5, 2], [10, 3], [16, 5]]
# 아바타 테두리: 도장판을 완성한 주 수로만 받는다(코인으로 안 팜). 최근 7일 순위·프로필·머리띠 아바타에 보인다. [완성한 주, 이름]
FRAMES = [[1, "초록 테"], [3, "파란 테"], [6, "보라 테"], [10, "무지개 테"]]


def mission_pool(skip=frozenset()) -> dict:
    games = []
    for g in MIS_GAMES:
        f = HERE / "games" / g / "meta.json"
        if g in skip or not f.exists():
            continue
        m = json.loads(f.read_text(encoding="utf-8"))
        if m.get("down") or m.get("hidden"):
            continue
        games.append(["g" + g, f"{m['name']} 한 판 하기", "g", g, 1])
    return {"isle": MIS_ISLE, "site": MIS_SITE, "game": games}


def game_names(skip=frozenset()) -> dict:
    """꾸미기가 있는 게임 이름(다음 목표·사는 창 문구용)"""
    out = {}
    for g in sorted({d["g"] for d in DESIGNS + THEMES + GAME_ITEMS} - set(skip)):
        f = HERE / "games" / g / "meta.json"
        if f.exists():
            out[g] = json.loads(f.read_text(encoding="utf-8"))["name"]
    return out
AV_SHOP = json.loads(re.sub(r",\s*]", "]", re.search(r"AV_SHOP = (\[.*?\n\]);", (HERE / "lib" / "nick.js").read_text(encoding="utf-8"), re.S).group(1)))
AV_TIER = [[3, "일반"], [8, "희귀"], [20, "전설"]]
TITLES = [  # 칭호: 프로필·최근 7일 순위에 이름 옆으로 보여요. p=코인, days=누적 출석 조건(무료)
    {"id": "rookie", "name": "새내기 오락꾼", "p": 5},
    {"id": "owl", "name": "밤샘 게이머", "p": 8},
    {"id": "sniper", "name": "백발백중", "p": 10},
    {"id": "jumper", "name": "점프 장인", "p": 10},
    {"id": "ace", "name": "별빛 에이스", "p": 15},
    {"id": "regular", "name": "개근상", "p": 0, "days": 30},
    {"id": "legend", "name": "오락실 전설", "p": 30},
    {"id": "collector", "name": "수집왕", "p": 0, "av": 1},  # 상점 아바타 30종을 모두 모으면 무료 + 프로필 금테
    {"id": "author", "name": "출제자", "p": 0, "by": 1},  # 제안한 밸런스 질문이 채택되면 관리자가 줌
]
SHIELD_PRICE, SHIELD_MAX = 3, 2
# 코인 쓰임 2단계(BK 2026-11-14): 게임 테마·꼬리 효과·사운드 팩·별명 색·이달의 한정·질문 제안·수집왕. 모두 꾸미기, 점수 영향 없음.
AV_LIMITED = json.loads(re.search(r"AV_LIMITED = (\[.*?\]);", (HERE / "lib" / "nick.js").read_text(encoding="utf-8")).group(1))
THEMES = [  # 게임 배경 테마. own 키 h:<게임>:<id>
    {"g": "starlight", "id": "ice", "name": "얼음 성운", "icon": "🧊", "p": 10},
    {"g": "starlight", "id": "nova", "name": "붉은 초신성", "icon": "🔥", "p": 15},
    {"g": "starlight", "id": "candy", "name": "사탕 은하", "icon": "🍬", "p": 20},
    {"g": "starlight", "id": "pond", "name": "은하수 연못", "icon": "🐟", "p": 18, "from": "2026-12-28"},
    {"g": "tongtong", "id": "sunset", "name": "노을", "icon": "🌇", "p": 10},
    {"g": "tongtong", "id": "jungle", "name": "네온정글", "icon": "🌴", "p": 15},
    {"g": "tongtong", "id": "snow", "name": "눈 오는 밤", "icon": "⛄", "p": 20},
    {"g": "tongtong", "id": "hanok", "name": "한옥 달밤", "icon": "🌕", "p": 18, "from": "2026-12-28"},  # 새해 세트
    {"g": "starcandy", "id": "berry", "name": "딸기 우유 병", "icon": "🍓", "p": 10},
    {"g": "starcandy", "id": "sea", "name": "바닷속 병", "icon": "🫧", "p": 15},
    {"g": "starcandy", "id": "snow", "name": "눈꽃 병", "icon": "❄️", "p": 20},
    {"g": "starcandy", "id": "sunset", "name": "노을 병", "icon": "🌇", "p": 10},  # 12/21 격주
    {"g": "starcandy", "id": "firefly", "name": "반딧불 숲 병", "icon": "✨", "p": 12},
    {"g": "survivor", "id": "desert", "name": "신기루 사막", "icon": "🏜️", "p": 10},
    {"g": "survivor", "id": "deep", "name": "심해 네온", "icon": "🌊", "p": 15},
    {"g": "survivor", "id": "sakura", "name": "벚꽃 밤", "icon": "🌸", "p": 20},
    {"g": "survivor", "id": "palace", "name": "궁궐 앞마당", "icon": "👑", "p": 18, "from": "2026-12-28"},
    {"g": "tower", "id": "sunset", "name": "노을 하늘", "icon": "🌇", "p": 10},
    {"g": "tower", "id": "blossom", "name": "벚꽃 하늘", "icon": "🌸", "p": 15},
    {"g": "tower", "id": "aurora", "name": "오로라 밤", "icon": "🌌", "p": 20},
    {"g": "tower", "id": "snow", "name": "눈 오는 밤", "icon": "🌨️", "p": 12},  # 12/7 격주
    {"g": "tower", "id": "lantern", "name": "풍등 밤하늘", "icon": "🕯️", "p": 18, "from": "2027-01-11"},
]
# 오늘의 숫자 퍼즐 미니 상점(게임 안 탭, BK 11/14): 타일 테마. 코인은 사이트 공통. own 키 h:numpuzzle:<id>
THEMES += [
    {"g": "numpuzzle", "id": "candy", "name": "사탕 타일", "icon": "🍬", "p": 6},
    {"g": "numpuzzle", "id": "wood", "name": "나무 블록", "icon": "🪵", "p": 8},
    {"g": "numpuzzle", "id": "chalk", "name": "분필 칠판", "icon": "📝", "p": 10},
    {"g": "numpuzzle", "id": "gold", "name": "황금 타일", "icon": "👑", "p": 15},
    {"g": "numpuzzle", "id": "sea", "name": "바다 조약돌", "icon": "🐚", "p": 8},  # 12/7 격주
    {"g": "numpuzzle", "id": "snow", "name": "눈꽃 타일", "icon": "❄️", "p": 10},
]
TRAILS = [  # 꼬리 효과(별빛·통통·생존자·하늘 탑 공통). own 키 r:<id>
    {"id": "spark", "name": "반짝이", "icon": "✨", "p": 4},
    {"id": "heart", "name": "하트", "icon": "💗", "p": 6},
    {"id": "star", "name": "별가루", "icon": "⭐", "p": 8},
    {"id": "rainbow", "name": "무지개", "icon": "🌈", "p": 10},
]
SOUNDS = [{"id": "chip", "name": "8비트 칩튠", "icon": "👾", "p": 6}]  # 효과음·음악 음색을 네모파로. own 키 s:<id>
NCOLORS = [  # 최근 7일 순위의 별명 색. own 키 n:<id>
    {"id": "gold", "name": "황금", "c": "#ffd23f", "p": 15},
    {"id": "pink", "name": "체리", "c": "#ff5fa8", "p": 15},
    {"id": "mint", "name": "민트", "c": "#3ddc84", "p": 15},
    {"id": "sky", "name": "하늘", "c": "#5ab8ff", "p": 15},
    {"id": "violet", "name": "보라", "c": "#c08bff", "p": 15},
]
QPROP_PRICE = 10
# 게임별 미니 상점(BK 2026-11-14): 코인은 사이트 전체 하나, 각 게임 화면에는 그 게임 아이템만. 게임 성격에 맞는 꾸미기(점수·판정 영향 없음).
# own 키 g:<게임>:<종류>:<id>, 고른 것은 nr_bonus.gi["<게임>:<종류>"]
GAME_ITEMS = [
    {"g": "dodge", "k": "ch", "kn": "내 캐릭터", "id": "ufo", "name": "미니 UFO", "icon": "🛸", "p": 5},
    {"g": "dodge", "k": "ch", "kn": "내 캐릭터", "id": "cat", "name": "우주 고양이", "icon": "🐱", "p": 8},
    {"g": "dodge", "k": "ch", "kn": "내 캐릭터", "id": "astro", "name": "꼬마 우주인", "icon": "🧑‍🚀", "p": 12},
    {"g": "dodge", "k": "rk", "kn": "별똥별 모양", "id": "ice", "name": "얼음 운석", "icon": "🧊", "p": 6},
    {"g": "dodge", "k": "rk", "kn": "별똥별 모양", "id": "candy", "name": "사탕 별똥별", "icon": "🍬", "p": 9},
    {"g": "stop", "k": "bar", "kn": "막대", "id": "gold", "name": "황금 막대", "icon": "🟨", "p": 4},
    {"g": "stop", "k": "bar", "kn": "막대", "id": "rainbow", "name": "무지개 막대", "icon": "🌈", "p": 7},
    {"g": "stop", "k": "fx", "kn": "성공 효과", "id": "star", "name": "별 터짐", "icon": "⭐", "p": 5},
    {"g": "stop", "k": "fx", "kn": "성공 효과", "id": "heart", "name": "하트 뿅", "icon": "💗", "p": 6},
    {"g": "reaction", "k": "pad", "kn": "신호 모양", "id": "ocean", "name": "바다 신호", "icon": "🌊", "p": 4},
    {"g": "reaction", "k": "pad", "kn": "신호 모양", "id": "candy", "name": "사탕 신호", "icon": "🍭", "p": 6},
    {"g": "reaction", "k": "cheer", "kn": "끝났을 때 축하", "id": "confetti", "name": "꽃가루", "icon": "🎉", "p": 4},
    # 2026-11-23 격주 새 아이템(별똥별·딱 멈춰·반응속도)
    {"g": "dodge", "k": "ch", "kn": "내 캐릭터", "id": "bee", "name": "네온 꿀벌", "icon": "🐝", "p": 10},
    {"g": "dodge", "k": "rk", "kn": "별똥별 모양", "id": "ring", "name": "고리 행성", "icon": "🪐", "p": 8},
    # 2027-01-25 설날 세트(별똥별·딱 멈춰·반응속도, 몽글숲 설빔은 게임 안 도토리 상점)
    {"g": "dodge", "k": "ch", "kn": "내 캐릭터", "id": "magpie", "name": "설날 까치", "icon": "🐦", "p": 11, "from": "2027-01-25"},
    {"g": "dodge", "k": "rk", "kn": "별똥별 모양", "id": "dokk", "name": "도깨비불", "icon": "🔥", "p": 10, "from": "2027-01-25"},
    {"g": "stop", "k": "bar", "kn": "막대", "id": "yut", "name": "윷가락 막대", "icon": "🪵", "p": 9, "from": "2027-01-25"},
    {"g": "stop", "k": "fx", "kn": "성공 효과", "id": "pouch", "name": "복주머니 팡", "icon": "🧧", "p": 9, "from": "2027-01-25"},
    {"g": "reaction", "k": "pad", "kn": "신호 모양", "id": "tiger", "name": "잠자는 호랑이", "icon": "🐯", "p": 12, "from": "2027-01-25"},
    {"g": "reaction", "k": "cheer", "kn": "끝났을 때 축하", "id": "kite", "name": "연날리기", "icon": "🪁", "p": 8, "from": "2027-01-25"},
    {"g": "stop", "k": "bar", "kn": "막대", "id": "ice", "name": "얼음 막대", "icon": "🧊", "p": 5},
    {"g": "stop", "k": "fx", "kn": "성공 효과", "id": "spark", "name": "불꽃 팡팡", "icon": "🎆", "p": 6},
    {"g": "reaction", "k": "pad", "kn": "신호 모양", "id": "sunset", "name": "노을 신호", "icon": "🌅", "p": 5},
    {"g": "reaction", "k": "cheer", "kn": "끝났을 때 축하", "id": "stars", "name": "별 비", "icon": "🌟", "p": 6},
    {"g": "spot", "k": "cheer", "kn": "다 찾았을 때 축하", "id": "confetti", "name": "꽃가루", "icon": "🎉", "p": 4},
    {"g": "spot", "k": "cheer", "kn": "다 찾았을 때 축하", "id": "hearts", "name": "하트 비", "icon": "💗", "p": 6},
    {"g": "spot", "k": "cheer", "kn": "다 찾았을 때 축하", "id": "loupe", "name": "돋보기 비", "icon": "🔍", "p": 5},  # 12/21 격주
    {"g": "spot", "k": "cheer", "kn": "다 찾았을 때 축하", "id": "stars", "name": "별 비", "icon": "🌟", "p": 6},
    {"g": "chosung", "k": "cheer", "kn": "끝났을 때 축하", "id": "confetti", "name": "꽃가루", "icon": "🎉", "p": 4},
    {"g": "chosung", "k": "cheer", "kn": "끝났을 때 축하", "id": "stars", "name": "별 비", "icon": "⭐", "p": 6},
    {"g": "chosung", "k": "cheer", "kn": "끝났을 때 축하", "id": "snow", "name": "눈송이", "icon": "❄️", "p": 5},  # 12/7 격주
    {"g": "chosung", "k": "cheer", "kn": "끝났을 때 축하", "id": "letters", "name": "한글 비", "icon": "🔤", "p": 7},
    {"g": "majority", "k": "cheer", "kn": "끝났을 때 축하", "id": "confetti", "name": "꽃가루", "icon": "🎉", "p": 4},
    {"g": "majority", "k": "cheer", "kn": "끝났을 때 축하", "id": "hearts", "name": "하트 비", "icon": "💗", "p": 6},
    {"g": "majority", "k": "cheer", "kn": "끝났을 때 축하", "id": "votes", "name": "O·X 비", "icon": "⭕", "p": 5},  # 12/21 격주
    {"g": "majority", "k": "cheer", "kn": "끝났을 때 축하", "id": "snow", "name": "눈송이", "icon": "❄️", "p": 5},
    # 게이머 면허증(도구, 2026-11-16): 카드 테두리. 기본·체리 핑크는 무료(코드 안), 아래 둘만 코인
    {"g": "pixelcard", "k": "fr", "kn": "카드 테두리", "id": "aurora", "name": "오로라 그린", "icon": "🟢", "p": 4},
    {"g": "pixelcard", "k": "fr", "kn": "카드 테두리", "id": "gold", "name": "황금 홀로그램", "icon": "👑", "p": 8},
    {"g": "pixelcard", "k": "fr", "kn": "카드 테두리", "id": "nacre", "name": "나전칠기", "icon": "🐚", "p": 12, "from": "2027-01-11"},
    # 네온 올가미(2026-11-16 BK "새 게임이 올라오면 스킨도"): 올가미 선 3종 + 잡을 때 효과 2종. 겉모습만
    {"g": "lasso", "k": "ln", "kn": "올가미 선", "id": "fire", "name": "불꽃 올가미", "icon": "🔥", "p": 5},
    {"g": "lasso", "k": "ln", "kn": "올가미 선", "id": "candy", "name": "사탕 줄무늬", "icon": "🍭", "p": 8},
    {"g": "lasso", "k": "ln", "kn": "올가미 선", "id": "rainbow", "name": "무지개 올가미", "icon": "🌈", "p": 12},
    {"g": "lasso", "k": "ln", "kn": "올가미 선", "id": "vine", "name": "매화 덩굴", "icon": "🌸", "p": 10, "from": "2027-01-11"},
    {"g": "lasso", "k": "fx", "kn": "잡을 때 효과", "id": "star", "name": "별 터짐", "icon": "⭐", "p": 6},
    {"g": "lasso", "k": "fx", "kn": "잡을 때 효과", "id": "heart", "name": "하트 뿅", "icon": "💗", "p": 9},
    {"g": "lasso", "k": "fx", "kn": "잡을 때 효과", "id": "fwk", "name": "밤하늘 폭죽", "icon": "🎆", "p": 11, "from": "2027-01-11"},
    # 끊어진 하늘(2026-11-16 BK): 발밑 오라 3종 + 걸음 흔적 2종. 모든 직업 공통, 겉모습만(능력 영향 없음)
    {"g": "sky", "k": "au", "kn": "발밑 오라", "id": "wind", "name": "바람 고리", "icon": "🌀", "p": 6},
    {"g": "sky", "k": "au", "kn": "발밑 오라", "id": "bloom", "name": "꽃잎 고리", "icon": "🌸", "p": 9},
    {"g": "sky", "k": "au", "kn": "발밑 오라", "id": "sun", "name": "황금 햇무리", "icon": "☀️", "p": 14},
    {"g": "sky", "k": "tr", "kn": "걸음 흔적", "id": "feather", "name": "깃털 흔적", "icon": "🪶", "p": 6},
    {"g": "sky", "k": "tr", "kn": "걸음 흔적", "id": "star", "name": "별가루 흔적", "icon": "⭐", "p": 10},
]

# 계절 꾸미기(BK 2026-12-29 '계절마다 스킨 미리 만들어놔줘요'): 2027-02-08 ~ 12-27, 2주마다. 표는 season.json 하나, 까닭은 docs/SHOP_CALENDAR.md.
# 그림은 꾸미기 하나에 파일 하나(static/js/skin/<게임>-<종류>-<id>.js)이고, 고른 사람의 그 게임 화면에서만 불러온다("js":1 → 아래 B.part).
# 끝났을 때 축하(cheer.js)와 숫자 타일(np-tiles.js)은 원래 산 사람에게만 불러오는 파일이라 거기에 그려 둔다.
SKIN_JS = HERE / "static" / "js" / "skin"


def season_items() -> None:
    kn = {(d["g"], d["k"]): d["kn"] for d in GAME_ITEMS}
    for d in json.loads((HERE / "season.json").read_text(encoding="utf-8")):
        k = d["k"]
        if k != "cheer" and d["g"] != "numpuzzle":
            d["js"] = 1
        if k in "dh":
            (DESIGNS if k == "d" else THEMES).append({x: v for x, v in d.items() if x != "k"})
        else:
            GAME_ITEMS.append({"g": d["g"], "k": k, "kn": kn[d["g"], k], **{x: v for x, v in d.items() if x not in ("g", "k")}})


season_items()


def skin_ver() -> str:
    """꾸미기 파일 묶음(static/js/skin)의 내용 해시. 하나라도 바뀌면 주소 뒤 ?v= 가 바뀐다"""
    h = hashlib.sha256()
    for p in sorted(SKIN_JS.glob("*.js")) if SKIN_JS.is_dir() else []:
        h.update(p.name.encode() + p.read_bytes())
    return h.hexdigest()[:8]


# 계절 옷(BK 2026-12-29 '통통네온런 포함 계절에 맞춰 스킨 변경 가능한가 자동으로 설정 적용으로 향후 요청 없이'): 아무것도 고르지 않은 사람의 기본 모습만
# 3·6·9·12월 1일(한국 0시)에 저절로 바뀐다. 연도를 보지 않으니 해마다 되풀이된다. 산 꾸미기를 쓰는 사람의 것은 그대로다.
# 그림은 static/js/skin/<게임>-s-<계절>.js 이고, 그 계절 것 하나만 받는다(Bonus.season). 규칙은 docs/SHOP_CALENDAR.md 6장.
SEASONS = [["winter", "겨울"], ["spring", "봄"], ["summer", "여름"], ["autumn", "가을"]]   # 12·1·2월, 3·4·5월, 6·7·8월, 9·10·11월


# 계절 옷이 바꾸는 칸(상점 '기본' 카드에 계절 그림이 나오는 것): static/img/shop/<게임>-<종류>-base-<계절>.webp
# 계절 옷이 아직 없는 아홉 게임(통통·하늘 탑·생존자·별빛·틀린그림·면허증·퀴즈 판 셋)은 파일을 넣을 때 여기에 더한다: tongtong·tower·survivor·starlight ["d","h"], pixelcard ["fr"], numpuzzle ["h"]
SEASON_KINDS = {"starcandy": ["h"], "reaction": ["pad"]}
# 퀴즈 판 셋은 한 벌(panel-s-<계절>.js)을 같이 입는다
SEASON_SHARED = {"numpuzzle": "panel", "chosung": "panel", "majority": "panel"}


def skin_preload(path: str) -> str:
    """게임 화면 머리에서 이 사람이 볼 꾸미기 파일(고른 것, 안 골랐으면 계절 옷)을 미리 받는다(2026-12-30 비평: 느린 통신에서 옛 기본 모습이 2초쯤 보이다 한꺼번에 갈아입었다).
    글꼴·상점 그림보다 먼저 오게 앞줄에 세우는 것뿐이고, 무엇을 입힐지는 그대로 Bonus 가 정한다. 여기서 틀리거나 막혀도 Bonus.part 가 다시 받는다."""
    g = path.removeprefix("games/")
    if g == path or not SKIN_JS.is_dir():
        return ""
    own = sorted(p.stem[len(g) + 1:] for p in SKIN_JS.glob(f"{g}-*.js") if not p.stem.startswith((f"{g}-s-", "mongle-")))
    look = SEASON_SHARED.get(g, g)
    look = look if (SKIN_JS / f"{look}-s-{SEASONS[0][0]}.js").exists() else ""
    if not own and not look:
        return ""
    return ("<script>(function(g,F,P,v){try{var s=JSON.parse(localStorage.getItem('nr_bonus')||'{}'),D=(s.des||{})[g],H=(s.th||{})[g],L=['d-'+D,'h-'+H],k;"
            "for(k in s.gi||{})if(k.split(':')[0]===g)L.push(k.split(':')[1]+'-'+s.gi[k]);"
            "L=L.filter(function(x){return F.indexOf(x)>-1}).map(function(x){return g+'-'+x});"
            "if(P&&s.ssn!==0&&!(D&&H&&D!=='base'&&H!=='base'))L.push(P+'-s-'+" + json.dumps([n for n, _ in SEASONS]) + "[Math.floor((new Date(Date.now()+324e5).getUTCMonth()+1)%12/3)]);"
            "L.forEach(function(n){var l=document.createElement('link');l.rel='preload';l.as='script';l.href='/js/skin/'+n+'.js?v='+v;document.head.appendChild(l)})}catch(e){}})"
            f"({json.dumps(g)},{json.dumps(own)},{json.dumps(look)},{json.dumps(skin_ver())})</script>")


def season_looks(skip=frozenset()) -> list[str]:
    """계절 옷 파일이 있는 것: ["tongtong-winter", …]"""
    if not SKIN_JS.is_dir():
        return []
    return sorted(p.stem.replace("-s-", "-") for p in SKIN_JS.glob("*-s-*.js") if p.stem.split("-")[0] not in skip)


# 네온 듀얼 코인 돌려주기(BK 2026-12-26 카드): 내리기 전 가격표. 브라우저의 Bonus 가 산 것(own 열쇠)마다 한 번씩 돌려준다.
# 돌려준 표시는 ach 의 nd<번호> 라서 순서를 바꾸거나 지우면 안 된다. 코인 상한에 걸리면 남은 것은 코인을 쓴 뒤 다음에 열 때 돌려준다.
DUEL_BACK = [
    ["xh:gold", 5], ["xh:pink", 7], ["xh:lime", 9], ["tr:gold", 8], ["tr:pink", 10], ["tr:lime", 12],
    ["av_c:olive", 4], ["av_c:slate", 4], ["av_c:mocha", 4], ["av_c:teal", 6], ["av_c:mustard", 6], ["av_c:black", 8],
    ["av_c:lilac", 8], ["av_c:chrome", 30], ["av_c:gold", 50], ["av_h:helmet", 6], ["av_h:beanie", 4], ["av_h:headset", 8],
    ["av_h:beret", 8], ["av_h:cowboy", 12], ["av_h:crown", 50], ["av_f:goggles", 5], ["av_f:visor", 8], ["av_f:mask", 6],
    ["av_f:shades", 4], ["av_b:pack", 6], ["av_b:jetpack", 15], ["av_b:cape", 12], ["av_b:radio", 10], ["av_a:khaki", 3],
    ["av_a:tan", 3], ["av_a:white", 3], ["av_a:orange", 5], ["av_a:yellow", 5], ["av_a:purple", 6], ["av_a:gold", 12],
    ["av_e:grin", 3], ["av_e:happy", 4], ["av_e:angry", 4], ["av_e:cool", 5], ["av_e:wink", 6], ["av_e:cat", 6],
    ["av_e:star", 8],
]
# 관리자 지급용 '게임 안 아이템'(BK 11/14): 게임 안 화폐(골드·도토리)로 사는 꾸미기. 미니 상점(코인)에는 안 나오고 /admin 에만.
# 새 게임은 games/<slug>/items.json {"items":[{k,kn,id,name,icon}]} 만 두면 관리자 페이지에 자동으로 생긴다.
# own 키 g:<slug>:<k>:<id> (id 는 영문 소문자·숫자만). 게임은 Bonus.state().own 에 이 키가 있으면 가진 것으로 친다.
def load_grant_items(gdir: Path) -> list[dict]:
    out = []
    for f in sorted(gdir.glob("*/items.json")):
        slug = f.parent.name
        js = ""
        for src in [f.parent / "game.js", HERE / "static" / "js" / f"{slug}.js"]:
            if src.exists():
                js += src.read_text(encoding="utf-8")
        spec = json.loads(f.read_text(encoding="utf-8"))
        for src in spec.get("src", []):  # 본체가 다른 폴더에 있는 게임(에잇섬 = static/duel-app, 바람한수 = static/baram-app)
            js += (HERE / src).read_text(encoding="utf-8")
        flat = re.sub(r"[^a-z0-9]", "", js)
        for it in spec["items"]:
            assert re.fullmatch(r"[a-z0-9]{1,12}", it["id"]) and re.fullmatch(r"[a-z0-9]{1,8}", it["k"]) and len(f"{slug}:{it['k']}:{it['id']}") <= 30, f"{f}: 잘못된 id/k {it}"
            assert it["id"] in flat, f"{f}: 게임 코드에 없는 아이템 id {it['id']}"
            out.append(dict(it, g=slug))
    return out
# 여러 게임이 같이 쓰는 꾸미기: r 꼬리 효과, s 사운드 팩, c 네온 색. 게임 코드가 Bonus.trail()/sound()/skin() 을 쓰는 만큼만 그 게임 상점에 보인다
GSHOP_SHARED = {"starlight": "rsc", "tongtong": "rsc", "survivor": "rsc", "tower": "rsc", "starcandy": "sc"}


def shared_text(skip=frozenset()) -> tuple[str, str]:
    """출석 화면의 꼬리 효과·사운드 팩 안내. 게임 이름을 직접 적지 않고 여기서 만들어, 잠시 내린(down) 게임은 저절로 빠진다."""
    names = game_names(skip)
    who = [t for g, t in (("starlight", "별빛 요격대 우주선"), ("tongtong", "통통이"), ("survivor", "네온 생존자 루미")) if g in names]
    trail = [f"{', '.join(who)} 뒤를 따라와요."] if who else []
    if "tower" in names:
        trail.append(f"{names['tower']}에서는 층을 쌓을 때마다 나와요.")
    return " ".join(trail), "·".join(names[g] for g, v in GSHOP_SHARED.items() if "s" in v and g in names) + "의 소리가 옛날 오락기처럼 바뀌어요."


# 업적 → 그 업적을 따는 게임. 잠시 내린(down) 게임의 업적은 내려가 있는 동안 출석 화면 목록에서 뺀다(이미 받은 코인·기록은 그대로).
ACH_GAME = {"sl5": "starlight", "tt500": "tongtong", "tw30": "tower", "sv3": "survivor", "np5": "numpuzzle", "sc8": "starcandy", "bg5": "binggeul"}


# 상점 그림(2026-12-27): 실제 게임 화면에서 찍은 작은 사진. shopshots.py 가 만든다. 파일이 없으면 이모지가 대신 보인다.
SHOP_PICS = HERE / "static" / "img" / "shop"


def shop_pic(g: str, k: str, i: str) -> Path:
    return SHOP_PICS / f"{g}-{k}-{i}.webp"


def shop_pic_count(g: str) -> int:
    """그 게임에서 지금 상점에 보이고 그림이 있는 꾸미기 수"""
    day = datetime.now(KST).date().isoformat()
    rows = [(d, "d") for d in DESIGNS] + [(d, "h") for d in THEMES] + [(d, d["k"]) for d in GAME_ITEMS]
    return sum(d["g"] == g and d.get("from", "") <= day and shop_pic(g, k, d["id"]).exists() for d, k in rows)


def shop_ver() -> str:
    """상점 그림 묶음 전체(카드용 + 사는 창의 큰 그림)의 내용 해시. 하나라도 바뀌면 주소 뒤 ?v= 가 바뀐다"""
    h = hashlib.sha256()
    for p in sorted(SHOP_PICS.rglob("*.webp")) if SHOP_PICS.is_dir() else []:
        h.update(p.name.encode() + p.read_bytes())
    return h.hexdigest()[:8]


def bonus_data(skip=frozenset()) -> str:
    """상점·출석 자료(JS 상수). skip = 잠시 내린 게임 slug: 그 게임 스킨·테마·아이템·업적을 목록에서만 뺀다.
    브라우저에 저장된 보유 키(nr_bonus.own)·고른 스킨은 건드리지 않으므로 게임을 다시 올리면 그대로 돌아온다."""
    def keep(rows):
        return [d for d in rows if d["g"] not in skip]
    def pics(rows, kind=""):  # 상점 그림이 있는 것만 "pic":1
        return [dict(d, pic=1) if shop_pic(d["g"], kind or d["k"], d["id"]).exists() else d for d in keep(rows)]
    base = sorted(p.stem[:-5] for p in SHOP_PICS.glob("*-base.webp") if p.stem.split("-")[0] not in skip) if SHOP_PICS.is_dir() else []
    # 기본 카드의 계절 그림: static/img/shop/<게임>-<종류>-base-<계절>.webp
    base4 = sorted(p.stem for p in SHOP_PICS.glob("*-base-*.webp") if p.stem.split("-")[0] not in skip) if SHOP_PICS.is_dir() else []
    dgames = {g: v for g, v in DESIGN_GAMES.items() if g not in skip}
    ach = {k: v for k, v in ACH.items() if ACH_GAME.get(k) not in skip}
    return (
        f"const SKINS={json.dumps(SKINS, ensure_ascii=False)},BONUS_MAX={BONUS_MAX_COINS},DESIGNS={json.dumps(pics(DESIGNS, 'd'), ensure_ascii=False)},DGAMES={json.dumps(dgames, ensure_ascii=False)},ACH={json.dumps(ach, ensure_ascii=False)},"
        f"MISP={json.dumps(mission_pool(skip), ensure_ascii=False)},COINI_B={json.dumps(UI_ICON['coin'])},GNM={json.dumps(game_names(skip), ensure_ascii=False)},WKT={json.dumps(WEEK_TIERS)},FRAMES={json.dumps(FRAMES, ensure_ascii=False)},AVSHOP={json.dumps(AV_SHOP, ensure_ascii=False)},AVTIER={json.dumps(AV_TIER, ensure_ascii=False)},TITLES={json.dumps(TITLES, ensure_ascii=False)},SHIELD=[{SHIELD_PRICE},{SHIELD_MAX}],"
        f"AVLIM={json.dumps(AV_LIMITED, ensure_ascii=False)},THEMES={json.dumps(pics(THEMES, 'h'), ensure_ascii=False)},TRAILS={json.dumps([dict(d, pic=1) if shop_pic('all', 'r', d['id']).exists() else d for d in TRAILS], ensure_ascii=False)},SOUNDS={json.dumps(SOUNDS, ensure_ascii=False)},NCOLORS={json.dumps(NCOLORS, ensure_ascii=False)},QPROP={QPROP_PRICE},"
        f"GITEMS={json.dumps(pics(GAME_ITEMS), ensure_ascii=False)},SPB={json.dumps(base)},SPS={json.dumps(base4)},SSNM={json.dumps(SEASONS, ensure_ascii=False)},SSN={json.dumps(season_looks(skip))},SSG={json.dumps(SEASON_SHARED)},SPV={json.dumps(shop_ver())},SKJ={json.dumps(skin_ver())},CHEER_JS={json.dumps('/js/cheer.js?v=' + static_ver('js/cheer.js'))},TRAIL_JS={json.dumps('/js/trail.js?v=' + static_ver('js/trail.js'))},SAYS_JS={json.dumps('/js/shop-say.json?v=' + static_ver('js/shop-say.json'))},GSHARED={json.dumps({g: v for g, v in GSHOP_SHARED.items() if g not in skip})},DBACK={json.dumps(DUEL_BACK)};")


BONUS_CODE = (
    r"""
window.Bonus=(function(){const K='nr_bonus',day=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);let s={};
const ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};/* 저장이 배열·글자·숫자로 깨져 있으면 빈 칸으로 읽는다: 배열에 담은 것은 저장할 때 사라진다 */
let MEM=null;/* 저장이 막힌 브라우저: 이 창에서만이라도 이어지게 */function ld(){try{s=JSON.parse(MEM||localStorage.getItem(K)||'{}')}catch(e){s={}}s=ob(s);s.coins=Math.max(0,Math.min(BONUS_MAX,+s.coins||0));s.days=+s.days||0;s.streak=+s.streak||0;s.ach=ob(s.ach);s.des=ob(s.des);s.own=ob(s.own);for(const k of ['th','gi'])if(s[k])s[k]=ob(s[k]);s.shield=Math.max(0,Math.min(SHIELD[1],+s.shield||0));return s}
function sv(){const j=JSON.stringify(s);try{localStorage.setItem(K,j);MEM=null}catch(e){MEM=j}try{dispatchEvent(new Event('bonus-save'))}catch(e){}}
function lk(){try{dispatchEvent(new Event('bonus-look'))}catch(e){}}/* 고른 꾸미기가 바뀜: 게임이 첫 화면을 다시 그린다 */
function yday(){return new Date(Date.parse(day()+'T00:00:00Z')-864e5).toISOString().slice(0,10)}
const NOWG={pixelcard:'지금 만드는 카드에 바로 둘렀어요.',numpuzzle:'숫자 타일이 지금 바로 바뀌었어요.',stop:'지금 바로 바뀌었어요.',lasso:'지금 바로 바뀌었어요.',starcandy:'지금 바로 바뀌었어요.'};/* 고르면 그 자리에서 바뀌는 게임(나머지는 다음 판부터) */
const hk=g=>g==='numpuzzle'?'숫자 타일':'배경';/* THEMES 를 그 게임에서 부르는 이름 */
function add(n){const b=s.coins;s.coins=Math.min(BONUS_MAX,s.coins+n);return s.coins-b}
const own=(k,p)=>p<=0||!!s.own[k];
// 여는 날(2026-12-27, BK '작업 다 해놔요'): from 이 있는 꾸미기는 그날 0시(한국)부터 상점에 보이고 살 수 있다. 미리 받은 것(관리자 지급)은 그 전에도 쓴다. 연 뒤 14일은 NEW
const opn=d=>!d.from||d.from<=day(),isNew=d=>!!d.from&&opn(d)&&(Date.parse(day())-Date.parse(d.from))/864e5<14,see=(d,k)=>opn(d)||!!s.own[k],mdk=t=>+t.slice(5,7)+'월 '+(+t.slice(8,10))+'일';
// 상점 카드 순서: 새로 들어온 것, 싼 것부터, 전설은 맨 뒤
const ord=L=>[...L].sort((a,b)=>isNew(b)-isNew(a)||!!a.leg-!!b.leg||a.p-b.p);
const shut=(d,k)=>{if(see(d,k))return false;B.toast('🔒 '+mdk(d.from)+'에 열려요');return true};
const kd=d=>'d:'+d.g+':'+d.id,kh=d=>'h:'+d.g+':'+d.id,kg=d=>'g:'+d.g+':'+d.k+':'+d.id;
// 그 꾸미기(r 꼬리, s 소리)를 같이 쓰는 게임 이름들(내려가 있는 게임은 자료에서 이미 빠져 있다)
const shn=c=>Object.keys(GSHARED).filter(g=>GSHARED[g].includes(c)&&GNM[g]).map(g=>GNM[g]).join(', ');
const B={state:()=>Object.assign({},ld()),done:()=>ld().last===day(),coins:()=>ld().coins,
 checkin(){ld();if(s.last===day()){B.render();return -1}let keep=s.last===yday();/* -1 = 오늘 이미 함(다른 창에서) */
  if(!keep&&s.last&&s.shield>0){const miss=Math.round((Date.parse(day())-Date.parse(s.last))/864e5)-1;if(miss>0&&miss<=s.shield){s.shield-=miss;keep=true;setTimeout(()=>B.toast('🛡️ 출석 보호권 '+miss+'개로 연속 출석을 지켰어요!'),2700)}}
  s.streak=keep?s.streak+1:1;s.days++;s.last=day();const g=add(s.streak%7===0?2:1);sv();B.render();return g},
 spend(n){n=n||1;ld();if(s.coins<n)return false;s.coins-=n;sv();B.render();return true},
 ach(k){ld();if(s.ach[k]||!ACH[k])return;s.ach[k]=1;const g=add(ACH[k][1]);sv();B.toast('🏅 '+ACH[k][0]+'! 🪙 +'+g);B.render()},
 buy(k,p,name){ld();if(own(k,p))return true;if(s.coins<p){B.toast('🪙 코인이 '+(p-s.coins)+'개 모자라요');return false}s.coins-=p;s.own[k]=1;sv();if(!B._hush)B.toast('✨ '+name+' 획득! (🪙 -'+p+')');return true},
 skin(){ld();return SKINS.find(k=>k.id===s.skin&&own('c:'+k.id,k.p))||SKINS[0]},
 setSkin(id){ld();const k=SKINS.find(x=>x.id===id);if(!k||!B.buy('c:'+k.id,k.p,k.name))return false;s.skin=id;sv();lk();B.mission('u');B.render();return true},
 ds(v){ld();if(v){s.ds=v;sv()}return s.ds||null},/* 얼음! 인형가게 별·시간(게임이 읽고 쓴다) */
 bg(v){ld();if(v){s.bg=v;sv()}return s.bg||null},bgKept(){try{return JSON.parse(localStorage.getItem('nr_bonus')||'{}').bg||null}catch(e){return null}},/* 빙글 탑 리본·출석 도장(게임이 읽고 쓴다) */
 // 꾸미기 하나에 파일 하나(계절 꾸미기, build.py season.json): 고른 사람의 그 게임 화면에서만 /js/skin/<이름>.js 를 받는다. 다 받기 전에는 기본 모습이라고 답하고(받는 동안에도 놀 수 있게), 받으면 bonus-look 으로 알린다.
 // 못 받거나 엉뚱한 글이 오면(이 사이트는 없는 주소에도 첫 화면을 200 으로 준다) 다음에 물을 때(다음 판) 다시 받는다, 아홉 번까지. 받은 파일은 window.NRS['<게임>-<종류>-<id>'] 에 자기를 적는다
 part(n){const R=window.NRS=window.NRS||{},P=B._pt=B._pt||{},k=P[n]||0;if(R[n])return true;if(k<1&&k>-9){P[n]=1;const t=document.createElement('script'),no=()=>{P[n]=k-1;t.remove()};t.src='/js/skin/'+n+'.js?v='+SKJ;t.onload=()=>{R[n]?lk():no()};t.onerror=no;document.head.appendChild(t)}return false},
 // 계절 옷(BK 2026-12-29 '계절에 맞춰 … 자동으로 설정 적용으로 향후 요청 없이'): 아무것도 고르지 않은 사람의 기본 모습이 입는 옷. 'winter'·'spring'·'summer'·'autumn', 아직 못 받았거나 없거나 껐으면 ''.
 // 한국 달만 보니 해마다 저절로 되풀이된다. 산 꾸미기를 쓰는 자리에는 게임이 부르지 않는다. raw=1 은 파일을 받지 않고 이름만
 ssn:()=>SSNM[Math.floor(+day().slice(5,7)%12/3)],
 season(g,raw){ld();g=SSG[g]||g;const n=B.ssn()[0];return s.ssn!==0&&SSN.includes(g+'-'+n)&&(raw||B.part(g+'-s-'+n))?n:''},
 setSeason(v){ld();s.ssn=v?1:0;sv();lk();B.render()},
 // raw=1: 상점처럼 '무엇을 골랐나'만 볼 때(파일을 받지 않는다)
 design(g,raw){ld();const d=DESIGNS.find(x=>x.g===g&&x.id===s.des[g]);return d&&own('d:'+g+':'+d.id,d.p)&&(raw||!d.js||B.part(g+'-d-'+d.id))?d.id:'base'},
 setDesign(g,id){ld();if(id!=='base'){const d=DESIGNS.find(x=>x.g===g&&x.id===id);if(!d||shut(d,kd(d))||!B.buy('d:'+g+':'+id,d.p,d.name))return false}s.des[g]=id;sv();lk();B.mission('u');B.render();return true},
 mis(){if(!s.mis||s.mis.d!==day())s.mis={d:day(),p:{},c:{},t:{},v:0,r:0,got:{}};const m=s.mis;m.p=m.p||{};m.c=m.c||{};m.t=m.t||{};m.got=m.got||{};return m},
 // 오늘의 미션 3개(12/24): 날짜로 자동 선택(1칸 에잇섬·2칸 사이트·3칸 게임). 같은 날이면 어느 기기든 같은 3개
 // 날짜 번호로 돌림: 에잇섬 3일, 사이트 4일, 게임 칸은 7칸씩 건너뛰며 모든 게임을 고르게(이틀 연속 같은 게임 없음)
 mlist(d){const n=Math.floor(Date.parse((d||day())+'T00:00:00Z')/864e5),P=MISP,at=(L,i)=>L[((i%L.length)+L.length)%L.length];
  return [at(P.isle,n),at(P.site,n),P.game.length?at(P.game,n*7):null].filter(Boolean)},
 mprog(it,m){const [,,k,a,n]=it,v=k==='g'?(m.c[a]||0):k==='k'?Object.keys(m.p).length:k==='t'?(m.t[a]?1:0):k==='v'?(m.v?1:0):k==='u'?(m.u?1:0):(m.r?1:0),mx=k==='t'?1:n;return [Math.min(v,mx),mx]},
 // 하나에 🪙1, 셋 다 하면 🪙1 더. k='v' 투표, 'r' 순위 기록(옛 호출 그대로)
 mission(k){ld();const m=B.mis();if(k==='v')m.v=1;if(k==='r')m.r=1;if(k==='u')m.u=1;const L=B.mlist();let g=0,t=[],all=true;
  for(const it of L){const [c,n]=B.mprog(it,m);if(c<n){all=false;continue}if(!m.got[it[0]]){m.got[it[0]]=1;g+=add(1);t.push(it[1])}}
  if(t.length&&all&&!m.got.all){m.got.all=1;g+=add(1);t.push('오늘의 미션 모두 완료 보너스')}
  sv();if(t.length){const w=B.wkPay(1);B.toast('🎯 미션 '+(t.length>1&&typeof window.__toastTop==='number'?t.length+'개 완료!':'완료! '+t.join(' · '))+(g?' 🪙 +'+g:' (코인이 가득 찼어요)')+(w||typeof window.__toastTop==='number'?'':' · 이번 주 도장 '+B.wk().n+'개'));if(w)B.toast(w);B.render()}},
 // 미션을 하러 가는 곳
 mhref:it=>it[2]==='g'||it[2]==='t'?'/games/'+it[3]:it[2]==='v'?'/archive#vs':it[2]==='r'?'/rank':it[2]==='u'?(Object.keys(s.own).length?'/bonus#deco':'/profile'):'/games',
 // 이번 주 도장판(12/29): s.wk = {w 월요일 yyyymmdd, d 요일마다 도장(비트 1·2·4 = 미션 칸, 8 = 출석), r 받은 코인 단계 수, f 완성한 주(월요일) 목록}
 // 오늘 도장은 출석·미션 기록에서 다시 읽으므로 여러 번 불러도 같다. 합치기 규칙 = PROFILE_JS MW = 서버 profile.js mergeWk
 wk(){const t=Date.parse(day()+'T00:00:00Z'),i=(new Date(t).getUTCDay()+6)%7,w=+new Date(t-i*864e5).toISOString().slice(0,10).replace(/-/g,''),o=ob(s.wk),old=o.w===w,d=Array.isArray(o.d)&&old?o.d:[];
  const k={w,d:[0,1,2,3,4,5,6].map(j=>(+d[j]||0)&15),r:old?Math.min(WKT.length,+o.r||0):0,f:Array.isArray(o.f)?o.f:[]};
  if(s.last===day())k.d[i]|=8;if(s.mis&&s.mis.d===day()){const g=ob(s.mis.got);B.mlist().forEach((it,j)=>{if(g[it[0]])k.d[i]|=1<<j})}
  const cnt=b=>(b&1)+(b>>1&1)+(b>>2&1)+(b>>3&1);return {k,i,c:k.d.map(cnt),n:k.d.reduce((a,b)=>a+cnt(b),0)}},
 // 도장 수에 닿은 코인을 준다. 코인이 가득 차 안 들어가면 표시만 남겨 두고, 이번 주 안에 코인을 쓰면 마저 준다
 wkPay(q){const {k,n}=B.wk(),was=JSON.stringify(s.wk||null),top=WKT[WKT.length-1][0];let g=0,msg='';while(k.r<WKT.length&&n>=WKT[k.r][0]&&s.coins+WKT[k.r][1]<=BONUS_MAX){s.coins+=WKT[k.r][1];g+=WKT[k.r][1];k.r++}
  if(n>=top&&!k.f.includes(k.w)){k.f=[...k.f,k.w].slice(-104);const f=FRAMES.findIndex(x=>x[0]===k.f.length);if(f>=0&&s.fr)s.fr=f+1;msg='이번 주 도장판 완성!'+(g?' 🪙 +'+g:'')+(f>=0?(g?' · ':' ')+'아바타 '+FRAMES[f][1]+'를 받았어요':'')}else if(g)msg='이번 주 도장 '+n+'개! 🪙 +'+g;
  if(!n&&!k.f.length&&!s.wk)return '';s.wk=k;if(JSON.stringify(k)!==was)sv();if(msg&&k.f.length)setTimeout(()=>window.Profile&&Profile.render());if(msg&&!q)B.toast(msg);return msg},
 // 아바타 테두리 단계(0 = 없음). s.fr 이 없으면 받은 것 중 가장 높은 것, 0 이면 끈 것
 frOf:(n,fr)=>{const mx=FRAMES.filter(x=>(+n||0)>=x[0]).length;return fr===undefined||fr===null?mx:Math.min(mx,+fr||0)},
 frame(){ld();return B.frOf((ob(s.wk).f||[]).length,s.fr)},
 setFrame(v){ld();const n=(ob(s.wk).f||[]).length;if(v&&n<FRAMES[v-1][0]){B.toast('도장판을 '+FRAMES[v-1][0]+'주 완성하면 받아요 (지금 '+n+'주)');return false}s.fr=v;sv();B.mission('u');B.render();window.Profile&&Profile.render();return true},
 // 게임 한 판이 끝날 때 부른다: 게임마다 첫 판 🪙1(한 번만) + 오늘의 미션 판 수. e = 에잇섬이 넘기는 판 결과 {duel, place, ...}
 played(g,e){g=String(g||location.pathname.split('/').pop()).replace(/[^a-z0-9]/g,'').slice(0,11);if(!g)return;ld();try{window.nrPlay&&nrPlay(g)}catch(x){}
  if(!s.ach['f'+g]){s.ach['f'+g]=1;const n=add(1);sv();B.toast('이 게임 첫 플레이 보너스! 🪙 +'+n);B.render()}
  const m=B.mis();m.p[g]=1;m.c[g]=Math.min(99,(m.c[g]||0)+1);if(e&&!e.duel&&+e.places>3&&+e.place>=1&&+e.place<=3||e&&e.win)m.t[g]=1;sv();B.mission('p');B.cheer(g)},
 // 내린 네온 듀얼: 산 꾸미기 값을 하나에 한 번씩 돌려준다(상한에 안 들어가는 것은 다음에)
 duelBack(){ld();let g=0,left=0;DBACK.forEach(([k,p],i)=>{if(!s.own['g:duel:'+k]||s.ach['nd'+i])return;if(s.coins+p>BONUS_MAX){left++;return}s.coins+=p;s.ach['nd'+i]=1;g+=p});if(!g)return 0;sv();B.toast('네온 듀얼 꾸미기 값 🪙 '+g+'개를 돌려 드렸어요'+(left?'. 남은 것은 코인을 쓰면 마저 드려요':''));return g},
 buyShield(){ld();if(s.shield>=SHIELD[1]){B.toast('보호권은 '+SHIELD[1]+'개까지 가질 수 있어요');return false}if(s.coins<SHIELD[0]){B.toast('🪙 코인이 '+(SHIELD[0]-s.coins)+'개 모자라요');return false}
  s.coins-=SHIELD[0];s.shield++;sv();if(!B._hush)B.toast('🛡️ 출석 보호권 획득! (🪙 -'+SHIELD[0]+')');B.render();return true},
 buyAv(id){ld();const a=AVSHOP.find(x=>x[1]===id);if(!a)return false;if(a[3]&&!s.ach[a[3]]){B.toast('🔒 먼저 업적을 달성해야 살 수 있어요'+(ACH[a[3]]?': '+ACH[a[3]][0]:''));return false}
  const ok=B.buy('a:'+id,a[2],'아바타 '+a[0]);if(ok)B.render();return ok},
 useAv(e){const P=window.Profile,n=P&&P.nick();if(n){P.setNick(e,n.slice(n.indexOf(' ')+1));B.toast('✅ 아바타를 '+e+' 로 바꿨어요');B.mission('u');B.render()}else location.href='/profile'},
 title(){ld();const t=TITLES.find(x=>x.id===s.title);return t&&B.hasTitle(t)?t:null},
 hasTitle(t){return t.days?s.days>=t.days:t.av?B.allAv():t.by?!!s.own['t:'+t.id]:own('t:'+t.id,t.p)},
 allAv(){return AVSHOP.every(a=>s.own['a:'+a[1]])},
 setTitle(id){ld();if(id){const t=TITLES.find(x=>x.id===id);if(!t)return false;if(t.days&&s.days<t.days){B.toast('🔒 누적 출석 '+t.days+'일이 되면 받아요 (지금 '+s.days+'일)');return false}
  if(t.av&&!B.allAv()){B.toast('🔒 상점 아바타 30종을 모두 모으면 받아요');return false}if(t.by&&!s.own['t:'+t.id]){B.toast('🔒 제안한 밸런스 질문이 채택되면 받아요');return false}
  if(!t.days&&!t.av&&!B.buy('t:'+id,t.p,'칭호 「'+t.name+'」'))return false}s.title=id||undefined;sv();B.mission('u');B.render();return true},
 // 2단계: 테마·꼬리·사운드·별명 색·한정 아바타
 theme(g,raw){ld();const t=(s.th||{})[g],d=THEMES.find(x=>x.g===g&&x.id===t);return d&&own('h:'+g+':'+d.id,d.p)&&(raw||!d.js||B.part(g+'-h-'+d.id))?d.id:'base'},
 setTheme(g,id){ld();if(id!=='base'){const d=THEMES.find(x=>x.g===g&&x.id===id);if(!d||shut(d,kh(d))||!B.buy('h:'+g+':'+id,d.p,'테마 '+d.name))return false}s.th=s.th||{};s.th[g]=id;sv();lk();B.mission('u');B.render();return true},
 pick(L,pre,key,id){ld();if(id){const d=L.find(x=>x.id===id);if(!d||!B.buy(pre+id,d.p,d.name))return false}s[key]=id||undefined;sv();lk();B.mission('u');B.render();return true},
 // 꼬리 효과: 고른 사람에게만 그림 모듈(static/js/trail.js → window.NRTrail)을 불러 준다. 불러오기 전에는 게임이 기본 꼬리를 그린다
 trail(){ld();const d=TRAILS.find(x=>x.id===s.trail),id=d&&own('r:'+d.id,d.p)?d.id:'';if(id&&!window.NRTrail&&!B._trl){B._trl=1;const t=document.createElement('script');t.src=TRAIL_JS;t.onerror=()=>{B._trl=0};document.head.appendChild(t)}return id},
 sound(){ld();const d=SOUNDS.find(x=>x.id===s.snd);return d&&own('s:'+d.id,d.p)?d.id:''},
 ncolor(){ld();const d=NCOLORS.find(x=>x.id===s.nc);return d&&own('n:'+d.id,d.p)?d:null},
 month:()=>day().slice(0,7),
 // 게임별 아이템: gitem('dodge','ch') → 고른 id(산 것만) 또는 ''
 gitem(g,k,raw){ld();const id=(s.gi||{})[g+':'+k],d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===id);return d&&own('g:'+g+':'+k+':'+id,d.p)&&(raw||!d.js||B.part(g+'-'+k+'-'+id))?id:''},
 setGitem(g,k,id){ld();if(id){const d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===id);if(!d||shut(d,kg(d))||!B.buy('g:'+g+':'+k+':'+id,d.p,d.name))return false}s.gi=s.gi||{};if(id)s.gi[g+':'+k]=id;else delete s.gi[g+':'+k];sv();lk();B.mission('u');B.render();return true},
 // 게임 안에 자기 고르기 칸이 있는 곳(면허증 테두리)이 쓴다: 여는 날 전이면 false(미리 받은 것은 true)
 seeG(g,k,id){ld();const d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===id);return !d||see(d,kg(d))},
 // 끝났을 때 축하: 산 사람에게만 그림 모듈(static/js/cheer.js)을 불러 3~4초 보여 준다. 12/27 이모지 → 코드로 그린 그림
 cheer(g){const id=B.gitem(g,'cheer');if(!id)return;const go=()=>window.NRCheer&&NRCheer(id);if(window.NRCheer)return go();const t=document.createElement('script');t.src=CHEER_JS;t.onload=go;document.head.appendChild(t)},
 // 상점 그림: static/img/shop/<게임>-<종류>-<id>.webp(shopshots.py 가 실제 게임 화면에서 찍음). 없으면 이모지
 pic:(n,ic)=>n?`<img data-ic="${ic}" src="/img/shop/${n}.webp?v=${SPV}" alt="" width="288" height="216" loading="lazy" decoding="async">`:`<span>${ic}</span>`,
 // 상점 카드 하나(미니 상점·전체 상점 같이): at=데이터 속성, pn=그림 이름, nu=새것(산 뒤에는 안 붙임), leg=전설(한 줄 전체), p=값(모자라면 흐리게)
 card:(at,sel,ok,pn,ic,nu,nm,sub,leg,p)=>`<button type="button" ${at} class="${[sel&&'sel',!ok&&'lock',pn&&'pc',leg&&'leg',!ok&&s.coins<p&&'poor'].filter(Boolean).join(' ')}">${B.pic(pn,ic)}${nu&&!ok?'<i class="nw">NEW</i>':''}<b>${leg?'<i>전설</i> ':''}${nm}</b>${sub}</button>`,
 // 카드 아래 한 줄: 사용 중 / 고르기(가진 것) / 값(모자라면 몇 개 더. 코인이 0이면 값과 같은 수라 뺀다)
 tag:(ok,sel,p)=>sel?'사용 중':ok?'고르기':`<span class="pr">🪙 ${p}</span>${s.coins&&s.coins<p?` <span class="mo">· ${p-s.coins}개 더</span>`:''}`,
 pnm:(d,k)=>d.pic?(d.g||'all')+'-'+k+'-'+d.id:'',bpn:(g,k)=>{const q=g+'-'+k+'-base',n=B.season(g,1);return n&&SPS.includes(q+'-'+n)?q+'-'+n:SPB.includes(g+'-'+k)?q:''},
 // 기본 카드 이름 뒤에 붙는 말: 이 칸의 기본 모습이 지금 계절 옷을 입고 있으면 ' · 겨울'
 bsn:(g,k)=>/-base-/.test(B.bpn(g,k))?' · '+B.ssn()[1]:'',
 // 계절 옷 켜고 끄는 한 줄(모든 게임 같이): 게임마다의 미니 상점과 출석 화면의 '게임별 꾸미기'에 나온다
 sln:all=>s.ssn===0?'<p class="ssn">계절마다 바뀌는 기본 모습을 <span>꺼 두었어요. <button type="button" data-ssn="1">켜기</button></span></p>':`<p class="ssn">${all?'기본 모습이 계절마다 바뀌는 게임이 있어요.':'기본 모습은 계절마다 바뀌어요.'} <span>지금은 ${B.ssn()[1]}이에요. <button type="button" data-ssn="0">끄기</button></span></p>`,
 sbn(el){el.querySelectorAll('[data-ssn]').forEach(b=>b.onclick=()=>{const v=+b.dataset.ssn,M=['계절 옷을 벗겼어요. 늘 같은 기본 모습으로 나와요','기본 모습이 계절마다 바뀌어요!'];B.setSeason(v);B._tq=(B._tq||[]).filter(t=>!M.includes(t));/* 전체 화면에서 빠르게 눌러도 마지막 것만 알린다 */B.toast(M[v],1)})},
 // 게임 화면 안 미니 상점(<details class="gshop" data-g>): 그 게임 아이템만 보여 주고 판다
 gshop(el){const g=el.dataset.g,all=!!el.closest&&!!el.closest('#bonuspage');let h='';
  const grp=(t,items,cur,key)=>{h+=`<h4>${t}</h4><div class="gsi">`+items.map(([id,ic,nm,p,ok,nu,pn,lg,say])=>B.card(`data-gs="${key}|${id}"`,cur===id,ok,pn,ic,nu,nm,(lg&&say?`<small class="say">${say}</small>`:'')+`<small>${B.tag(ok,cur===id,p)}</small>`,lg,p)).join('')+'</div>'};
  // 한 묶음 = 기본 + ord(새로 들어온 것, 싼 것, 전설 순서). 아직 안 열린 것은 숨김(미리 받은 것만 보임)
  const rows=(L,key,k)=>ord(L.filter(d=>see(d,key(d)))).map(d=>[d.id,d.icon,d.name,d.p,own(key(d),d.p),isNew(d),B.pnm(d,k),d.leg,d.say]),bpic=k=>B.bpn(g,k);
  const DL=DESIGNS.filter(d=>d.g===g),TL=THEMES.filter(d=>d.g===g),GL=GITEMS.filter(d=>d.g===g);
  if(DGAMES[g])grp(DGAMES[g][3],[['base',DGAMES[g][2],DGAMES[g][1]+B.bsn(g,'d'),0,1,0,bpic('d')]].concat(rows(DL,kd,'d')),B.design(g,1),'d');
  if(TL.some(d=>see(d,kh(d))))grp(hk(g),[['base','🌃','기본 '+hk(g).slice(-2)+B.bsn(g,'h'),0,1,0,bpic('h')]].concat(rows(TL,kh,'h')),B.theme(g,1),'h');
  for(const k of [...new Set(GL.map(d=>d.k))]){const L=GL.filter(d=>d.k===k);if(L.some(d=>see(d,kg(d))))grp(L[0].kn,[['','⚪',k==='cheer'?'없음':'기본'+B.bsn(g,k),0,1,0,bpic(k)]].concat(rows(L,kg,k)),B.gitem(g,k,1),'g:'+k)}
  // 여러 게임이 같이 쓰는 것은 게임 화면에서만(출석 화면에는 따로 칸이 있다)
  const sh=!all&&GSHARED[g]||'';if(sh.includes('r'))grp('꼬리 효과 (여러 게임 같이)',[['','💨','끄기',0,1,0,B.bpn('all','r')]].concat(TRAILS.map(d=>[d.id,d.icon,d.name,d.p,own('r:'+d.id,d.p),0,B.pnm(d,'r')])),B.trail(),'r');
  if(sh.includes('s'))grp('사운드 팩 (여러 게임 같이)',[['','🔊','기본 소리',0,1]].concat(SOUNDS.map(d=>[d.id,d.icon,d.name,d.p,own('s:'+d.id,d.p)])),B.sound(),'s');
  if(sh.includes('c')){const sk=B.skin();grp('네온 색 (모든 게임 같이)',SKINS.map(k=>[k.id,`<i class="sw" style="--c:${k.c[1]}"></i>`,k.name,k.p,own('c:'+k.id,k.p)]),sk.id,'c')}
  // 이 게임의 새 꾸미기 수(아직 안 산 것)를 접힌 줄에, 다음 여는 날을 맨 아래에
  const AL=DL.map(d=>[d,kd(d),'d']).concat(TL.map(d=>[d,kh(d),'h']),GL.map(d=>[d,kg(d),d.k])),nn=AL.filter(([d,k])=>isNew(d)&&!s.own[k]).length,nxd=AL.map(([d])=>d.from).filter(f=>f&&f>day()).sort()[0],sm=el.querySelector('summary');
  let nb=sm.querySelector('.nw');if(nn&&!nb){nb=document.createElement('i');nb.className='nw';sm.insertBefore(nb,sm.querySelector('small'))}if(nb){nb.hidden=!nn;nb.textContent='새 꾸미기 '+nn}
  if(nxd)h+=`<p class="nxd">${mdk(nxd)}에 새 꾸미기 ${AL.filter(([d])=>d.from===nxd).length}개가 열려요.</p>`;
  // 계절 옷 켜고 끄기(모든 게임 같이)
  if(!all&&SSN.includes((SSG[g]||g)+'-'+B.ssn()[0]))h+=B.sln();
  if(!h)return;const body=el.querySelector('.gsb'),[t1,t2]=B.today(),tn=t1+t2;
  // 코인이 하나도 없어도 막다른 길이 아니게: 오늘 더 모을 수 있는 만큼을 먼저 알려 준다
  body.innerHTML=(all?'':`<p class="ern">${tn?`오늘 <b>🪙 ${tn}개</b>를 더 모을 수 있어요 (${[t1&&'출석 '+t1,t2&&'미션 '+t2].filter(Boolean).join(' · ')}).`:'오늘 모을 코인은 다 모았어요. 내일 또 와요.'} <a href="/bonus">${tn?'모으러 가기':'전체 상점'} →</a></p>`)+h+(all?'':'<p class="muted">모두 겉모습·소리만 바뀌는 꾸미기예요. 점수·판정은 그대로예요. '+(NOWG[g]?'고르면 바로 바뀌어요.':'다음 판부터 적용돼요.')+'</p><p class="all"><a href="/bonus">전체 상점 보기 (아바타·칭호) →</a></p>');
  const cb=sm.querySelector('b'),gn=sm.querySelector('.gn'),T=AL.filter(([d,k])=>see(d,k));if(cb)cb.textContent=s.coins;if(gn)gn.textContent=`${T.length}종 중 ${T.filter(([d,k])=>s.own[k]).length}종 가짐`;
  // 접힌 줄의 작은 그림: 안 산 새것, 안 산 것 가운데 비싼 것부터
  const pv=sm.querySelector('.pv');if(pv){const n=pv.dataset.n||5,L=T.filter(([d])=>d.pic).sort((x,y)=>!!s.own[x[1]]-!!s.own[y[1]]||isNew(y[0])-isNew(x[0])||y[0].p-x[0].p).slice(0,n);pv.innerHTML=L.map(([d,,k])=>`<img src="/img/shop/${B.pnm(d,k)}.webp?v=${SPV}" alt="" width="288" height="216" loading="lazy" decoding="async">`).join('')}
  B.sbn(body);
  body.querySelectorAll('[data-gs]').forEach(b=>b.onclick=e=>{e.preventDefault();const [key,id]=b.dataset.gs.split('|');B.tap(key,g,id,`.gshop[data-g="${g}"] [data-gs="${key}|${id}"]`)})},
 // 아이템마다 한 줄 소개(static/js/shop-say.json, 열쇠 = 그림 이름, 축하는 게임이 달라도 cheer-<id> 하나). 상점을 펼칠 때 한 번만 불러온다. 전설은 카드에도 보이므로 DESIGNS 의 say
 says(){return B._says=B._says||(window.fetch?fetch(SAYS_JS):Promise.reject()).then(r=>r.ok?r.json():{}).catch(()=>{B._says=null;return {}})},
 // 오늘 아직 더 모을 수 있는 코인 [출석, 미션]
 today(){ld();const m=B.mis(),n=B.mlist().filter(it=>!m.got[it[0]]).length,st=s.last===yday()?s.streak+1:1;return [s.last===day()?0:st%7===0?2:1,n?n+1:0]},
 // 카드 하나를 눌렀을 때: 가진 것이면 바로 바꾸고, 안 가진 것이면 사는 창을 연다. key = d 스킨, h 배경, r 꼬리, s 소리, c 네온 색, n 별명 색, g:<종류> 게임 아이템
 tap(key,g,id,back){ld();const k=key[0]==='g'?key.slice(2):'',L=k?GITEMS:{d:DESIGNS,h:THEMES,r:TRAILS,s:SOUNDS,c:SKINS,n:NCOLORS}[key],d=L.find(x=>x.id===id&&(!x.g||x.g===g)&&(!k||x.k===k)),ky=!d?'':key==='d'?kd(d):key==='h'?kh(d):k?kg(d):key+':'+id;
  const set=()=>key==='d'?B.setDesign(g,id):key==='h'?B.setTheme(g,id):key==='r'?B.pick(TRAILS,'r:','trail',id):key==='s'?B.pick(SOUNDS,'s:','snd',id):key==='n'?B.pick(NCOLORS,'n:','nc',id):key==='c'?B.setSkin(id):B.setGitem(g,k,id);
  if(!d||own(ky,d.p)){if(set()){B.toast(key==='n'?(id?'별명 색을 바꿨어요! 최근 7일 순위에 보여요':'별명 색을 껐어요'):NOWG[g]&&/^[dhg]/.test(key)?'바꿨어요!':'바꿨어요! 다음 판부터 적용돼요',1);if(k==='cheer')B.cheer(g)}return}
  if(shut(d,ky))return;
  const gn=GNM[g]||'',kn=key==='d'?DGAMES[g][3]:key==='h'?hk(g):k?d.kn:{r:'꼬리 효과',s:'사운드 팩',c:'내 네온 색',n:'별명 색'}[key];
  B.ask({p:d.p,nm:d.name,fix:!!d.say,sub:(d.g&&gn?gn+' · ':'')+kn,pn:B.pnm(d,k||key),leg:d.leg,go:set,g,back,cheer:k==='cheer',nk:key==='n',snd:key==='s',done:{n:"'최근 7일' 순위에서 이 색으로 보여요.",s:'다음 판부터 이 소리로 들려요.',r:'다음 판부터 이 꼬리가 따라와요.',c:'다음 판부터 이 색이 내 기본 색이에요.'}[key]||d.g&&NOWG[g]||'',play:g==='pixelcard'?'카드 보러 가기':'한 판 하러 가기',
   ic:key==='c'?`<i class="sw" style="--c:${d.c[1]}"></i>`:key==='n'?`<b style="color:${d.c}">${(window.Profile&&Profile.nick&&Profile.nick()||'내 별명').replace(/[<>&]/g,'')}</b>`:d.icon,
   say:d.say||(k==='cheer'?'한 판이 끝날 때마다 화면 가득 축하해 줘요.':{r:shn('r')+'에서 나와요.',s:shn('s')+'의 소리가 옛날 오락기처럼 바뀌어요.',c:'모든 게임에서 내 기본 색이 돼요.',n:"'최근 7일' 순위에서 내 별명이 이 색으로 보여요."}[key]||'겉모습만 바뀌어요. 점수와 판정은 그대로예요.')})},
 // 사는 창(상점 비평 12/27): 큰 그림과 값을 먼저 보고 산다. 산 순간은 같은 창에서 축하한다(그림이 튀고, 코인이 내려가고, 게임 소리가 켜져 있으면 짧은 소리)
 // o = {p 값, nm 이름, sub 종류, pn 그림 이름, ic 그림이 없을 때, leg 전설, say 한 줄, go 사고 고르기(성공 true), g 게임, back 닫은 뒤 돌아갈 카드, use [글, 함수] 산 뒤 첫 단추, nk 별명이 있어야 보이는 것, snd 들어 보기 단추}
 // 뒤로 가기는 창만 닫는다(비평 12/28): 열 때 방문 기록 한 칸을 더하고, 닫으면 그 칸을 뺀 뒤에 다음 일(f: 다른 화면으로 가기, 맨 위로)을 한다. B._bk = 그 칸을 빼는 중
 ask(o){if(B._bk){B._bk.f=()=>B.ask(o);return}ld();if(B._sc!==s.coins)B.render();if(B._ask)B._ask(2);const d=document.createElement('div'),R=document.documentElement,H=window.history,c0=s.coins,poor=c0<o.p,onb=!!document.getElementById('bonuspage'),q=x=>d.querySelector(x),still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,[t1,t2]=B.today(),nn=o.nk&&!(window.Profile&&Profile.nick&&Profile.nick());let got=0,hp=0;if(nn)o.use=['별명 만들기',()=>{location.href='/profile'}];
  d.className='gsk'+(o.leg?' leg':'')+(o.pn?'':' em')+(o.snd?' snd':'');d.tabIndex=-1;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','gsk-t');d.setAttribute('aria-describedby','gsk-d');
  d.innerHTML=`<div class="gsk-b"><button type="button" class="gsk-x" aria-label="닫기">✕</button><div class="gsk-p">${o.pn?`<img data-ic="${o.ic}" src="/img/shop/big/${o.pn}.webp?v=${SPV}" alt="" width="560" height="420">`:`<span${/^<b/.test(o.ic)?' class="tx"':''}>${o.ic}</span>`}<i class="ring"></i>${o.snd?'<button type="button" class="gsk-l">들어 보기</button>':''}</div>`
   +`<div class="gsk-t"><p class="gsk-s">${o.sub}</p><h3 id="gsk-t">${o.leg?'<i>전설</i> ':''}${o.nm}</h3><p class="gsk-d" id="gsk-d">${o.say||''}${nn?` <b>별명부터 만들어야 보여요${s.ach.prof?'':'(처음 만들면 🪙 +3)'}.</b>`:''}</p><p class="gsk-c">내 코인 🪙 <b>${c0}</b>${poor?` <span>${o.p-c0}개만 더 모으면 살 수 있어요</span>`:` <span>사면 ${c0-o.p}개 남아요</span>`}</p>`
   +(poor?`<p class="gsk-m"><i style="width:${Math.round(c0/o.p*100)}%"></i></p><p class="gsk-h">${t1+t2?`오늘 더 모을 수 있는 코인: ${[t1&&'출석 '+t1+'개',t2&&'미션 '+t2+'개'].filter(Boolean).join(', ')}`:'오늘 모을 코인은 다 모았어요. 내일 0시에 새 미션이 열려요.'}</p>`:'')
   +`<div class="gsk-a"><button type="button" class="gsk-n">닫기</button>${poor?(t1+t2?`<a class="gsk-y" href="/bonus">코인 모으러 가기</a>`:''):`<button type="button" class="gsk-y"><span class="pr">🪙 ${o.p}</span> 사기</button>`}</div></div></div>`;
  const pop=()=>{removeEventListener('popstate',pop);const k=B._bk;B._bk=null;setTimeout(()=>{try{H.scrollRestoration='auto'}catch(e){}if(k&&k.f)k.f()});shut(1)},
   shut=v=>{if(B._ask!==shut)return;B._ask=null;const aq=B._aq;B._aq=null;if(aq&&B._go)try{sessionStorage.setItem('nr_tq',JSON.stringify(aq))}catch(e){}else if(aq)setTimeout(()=>aq.forEach(a=>B.toast(...a)),80);const f=typeof v==='function'?v:0;if(v===2)removeEventListener('popstate',pop);else if(v!==1&&hp){const k=B._bk={f};H.back();setTimeout(()=>{if(B._bk===k)pop()},600)}else if(f)setTimeout(f);
   d.remove();R.classList.remove('gsk-on');const c=o.back&&document.querySelector(o.back);if(c){try{c.focus({preventScroll:true})}catch(e){}if(got&&!still){c.classList.add('got');setTimeout(()=>c.classList.remove('got'),700)}}},
   away=a=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const u=a.href;o.back='';B._go=1;setTimeout(()=>{B._go=0},900);shut(()=>{location.href=u})},
   top=()=>scrollTo({top:0,behavior:still?'auto':'smooth'});B._ask=shut;
  const tO=performance.now();d.addEventListener('click',e=>{if(performance.now()-tO<400){e.preventDefault();e.stopImmediatePropagation()}},true);/* 카드를 두 번 톡톡 눌러도 둘째 누르기가 '사기'나 바탕에 닿지 않게 */
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.gsk-x,.gsk-n'))shut()});if(o.snd)q('.gsk-l').onclick=()=>B.hear();
  for(const v of ['keydown','keyup','pointerdown','touchstart','mousedown'])d.addEventListener(v,e=>e.stopPropagation(),{passive:true});/* 뒤에 있는 게임이 같이 눌리지 않게 */
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){shut();return}if(e.key!=='Tab')return;const F=[...d.querySelectorAll('button,a')],i=F.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===F.length-1){e.preventDefault();F[e.shiftKey?F.length-1:0].focus()}});
  const y=q('.gsk-y');
  if(poor){if(y&&onb)y.onclick=e=>{e.preventDefault();shut(top)};else if(y)away(y)}
  else y.onclick=()=>{if(got)return;B._hush=1;let ok;try{ok=o.go()}finally{B._hush=0}if(!ok){shut();return}got=1;const c1=B.coins();
   d.classList.add('got');const D=q('.gsk-d');D.style.minHeight=D.offsetHeight+'px';/* 글이 짧아져도 단추 자리는 그대로 */q('.gsk-s').textContent='내 것이 됐어요!';D.textContent=nn?'별명을 만들면 바로 보여요.':o.done||(o.cheer?'한 판이 끝나면 이렇게 축하해 줘요.':o.g?'다음 판부터 이 모습으로 나와요.':'다음 판부터 적용돼요.');q('.gsk-c span:last-child').remove();
   const n=q('.gsk-c b'),t0=performance.now(),rl=()=>{const k=still?1:Math.min(1,(performance.now()-t0)/520);n.textContent=Math.round(c0+(c1-c0)*k);if(k<1&&d.isConnected)requestAnimationFrame(rl)};rl();
   const a=q('.gsk-a'),go=o.use?`<button type="button" class="gsk-y">${o.use[0]}</button>`:o.g?(onb?`<a class="gsk-y" href="/games/${o.g}">${o.play}</a>`:`<button type="button" class="gsk-y">${o.play}</button>`):'';
   a.innerHTML=`<button type="button" class="gsk-n">${go?'더 볼래요':'좋아요'}</button>`+go;a.style.pointerEvents='none';setTimeout(()=>{a.style.pointerEvents=''},700);/* '사기'를 두 번 눌러도 새 단추가 눌리지 않게 */
   const y2=q('.gsk-y');if(y2&&y2.tagName==='A')away(y2);else if(y2)y2.onclick=()=>{o.back='';shut(o.use?o.use[1]:top)};
   if(!still){const P=q('.gsk-p');const N=o.leg?26:18;for(let i=0;i<N;i++){const e=document.createElement('i');e.className='sp';e.style.cssText=`--a:${i*360/N+Math.random()*14}deg;--r:${120+Math.random()*110}px;--s:${12+Math.random()*16}px;animation-delay:${Math.random()*120}ms${i%3?'':';background:#fff'}`;P.appendChild(e)}setTimeout(()=>P.querySelectorAll('.sp').forEach(e=>e.remove()),1300)}
   try{navigator.vibrate&&navigator.vibrate(o.leg?[18,40,30]:18)}catch(e){}B.ding(o.leg);if(o.cheer)setTimeout(()=>B.cheer(o.g),350);d.focus({preventScroll:true})};
  R.style.setProperty('--sbw',Math.max(0,innerWidth-R.clientWidth)+'px');R.classList.add('gsk-on');(document.fullscreenElement||document.body).appendChild(d);try{B.coinify(d)}catch(e){}d.focus({preventScroll:true});
  try{H.scrollRestoration='manual';if(!(H.state&&H.state.gsk))H.pushState({gsk:1,y:Math.round(scrollY)},'');hp=1;addEventListener('popstate',pop)}catch(e){try{H.scrollRestoration='auto'}catch(x){}}
  if(o.pn&&!o.fix)B.says().then(m=>{const t=m[o.pn]||m[o.pn.replace(/^[^-]+-cheer/,'cheer')];if(t&&!got&&d.isConnected)q('.gsk-d').textContent=t})},
 askAv(a,sub,go,back,say){B.ask({p:a[2],nm:'아바타 '+a[0],sub,ic:a[0],leg:a[2]>=20,say:say||'순위와 게시판에서 별명 앞에 보여요. 한 번 사면 계속 내 것이에요.',done:'지금 바로 바꿔 쓸 수 있어요.',go,back,nk:1,use:['바로 쓰기',()=>B.useAv(a[0])]})},
 // 산 순간 짧은 소리: 게임 화면에서, 그 게임 소리를 꺼 두지 않았을 때만(출석 화면은 조용히)
 tone(L,type,vol){try{const C=window.AudioContext||window.webkitAudioContext,A=B._ac=B._ac||new C();if(A.state==='suspended')A.resume();const t=A.currentTime+.02;for(const [f,at,n] of L){const o=A.createOscillator(),v=A.createGain(),a=t+at;o.type=type;o.frequency.value=f;v.gain.setValueAtTime(.0001,a);v.gain.exponentialRampToValueAtTime(vol,a+.012);v.gain.exponentialRampToValueAtTime(.0001,a+n);o.connect(v);v.connect(A.destination);o.start(a);o.stop(a+n+.05)}}catch(e){}},
 // 사운드 팩 들어 보기: 게임들이 8비트 칩튠일 때 쓰는 네모파로 짧은 가락 한 번
 hear(){const n=performance.now();if(n<(B._hr||0))return;B._hr=n+1050;/* 연타해도 가락이 겹치지 않게 */B.tone([[523.3,0,.1],[659.3,.1,.1],[784,.2,.1],[1046.5,.3,.2],[784,.5,.1],[1046.5,.6,.1],[1318.5,.7,.34]],'square',.045)},
 ding(leg){const g=(location.pathname.match(/^\/games\/(\w+)/)||[])[1],m={starlight:'sl_mute',tongtong:'tt_mute',survivor:'sv_mute',starcandy:'sc_mute',tower:'nr_tw_mute',dodge:'dg_mute',sky:'sky_mute'}[g];if(!g)return;try{if(m&&localStorage.getItem(m)==='1')return}catch(e){}B.tone((leg?[659.3,830.6,987.8,1318.5]:[880,1318.5]).map((f,i)=>[f,i*.085,i===(leg?3:1)?.5:.2]),'triangle',.07)},
 // 코인 표시 하나로(디자인 A안 12/25): 글 속 🪙 이모지를 머리말과 같은 원 아이콘으로. 캔버스 안 글자는 못 바꿈
 coinify(root){if(!root||!root.ownerDocument&&root!==document)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.indexOf('🪙')<0||/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(n.parentNode.nodeName)?2:1}),L=[];while(w.nextNode())L.push(w.currentNode);
  for(const n of L){const f=document.createDocumentFragment();n.nodeValue.split('🪙').forEach((t,i)=>{if(i){const sp=document.createElement('span');sp.className='coin-i';sp.innerHTML=COINI_B;f.appendChild(sp)}if(t)f.appendChild(document.createTextNode(t))});n.parentNode.replaceChild(f,n)}},
 // 다음 목표(12/24): 아직 없는 꾸미기 중 가장 싼 것. [이름, 값] 또는 null
 goal(){ld();const L=[],nk=window.Profile&&Profile.nick&&Profile.nick();if(!nk){DESIGNS.forEach(d=>{if(opn(d)&&!s.own['d:'+d.g+':'+d.id])L.push([(GNM[d.g]?GNM[d.g]+' ':'')+'스킨 '+d.name,d.p])});THEMES.forEach(d=>{if(opn(d)&&!s.own['h:'+d.g+':'+d.id])L.push([(GNM[d.g]?GNM[d.g]+' ':'')+hk(d.g)+' '+d.name,d.p])})}
  if(nk)AVSHOP.forEach(a=>{if(!s.own['a:'+a[1]]&&!(a[3]&&!s.ach[a[3]]))L.push(['아바타 '+a[0],a[2]])});if(nk)TITLES.forEach(t=>{if(t.p>0&&!t.by&&!s.own['t:'+t.id])L.push(['칭호 「'+t.name+'」',t.p])});
  TRAILS.forEach(t=>{if(!s.own['r:'+t.id])L.push(['꼬리 효과 '+t.icon+' '+t.name,t.p])});if(nk)NCOLORS.forEach(t=>{if(!s.own['n:'+t.id])L.push(['별명 색 '+t.name,t.p])});
  if(!L.length)return null;L.sort((a,b)=>a[1]-b[1]);const ok=L.filter(x=>x[1]<=s.coins);return ok.length?[ok[ok.length-1][0],ok[ok.length-1][1],1]:[L[0][0],L[0][1],0]},
 goalHtml(){const g=B.goal();return g?(g[2]?`지금 바로 살 수 있어요: <b>${g[0]}</b> <span style="white-space:nowrap">(🪙 ${g[1]})</span>`:`🪙 <b>${g[1]-s.coins}</b>개만 더 모으면 <b>${g[0]}</b>`):''},
 // 기록 지키기(12/24, BK '기록을 최우선으로 보호해야 돼'): 프로필 없이 코인 5개 넘게 모았거나 산 꾸미기가 있으면, 게임 밖 화면에서 한 번 안내(닫으면 7일 뒤 한 번 더, 최대 2번)
 guard(){if(B._gd)return;const P=window.Profile;if(!P||!P.code)return;B._g0=B._g0||{c:s.coins,no:Object.keys(s.own).length};if(document.querySelector('.btoast')){clearTimeout(B._gt);B._gt=setTimeout(()=>B.guard(),3000);return}if(P.code()){B._gd=1;if(!s.ach.prof)B.ach('prof');return}
  const g0=B._g0=B._g0||{c:s.coins,no:Object.keys(s.own).length},no=g0.no;if(g0.c<5&&!no){B._gd=1;return}/* 페이지를 처음 열 때만 본다: 이 화면에서 미션을 깨 5개를 넘는 순간 토스트와 겹치지 않게 */if(/^\/(games|profile|admin|en)(\/|$)/.test(location.pathname))return;
  const pp=s.pp||{};if((pp.n||0)>=2||(pp.d&&Date.parse(day())-Date.parse(pp.d)<7*864e5))return;B._gd=1;
  const d=document.createElement('div');d.className='bguard';d.setAttribute('role','dialog');
  d.innerHTML=`<b>${no?'모은 코인과 꾸미기가':'모은 코인이'} 지금 이 기기에만 있어요</b><span>별명을 만들고 복구 코드를 적어 두면, 브라우저 기록을 지우거나 폰을 바꿔도 이어져요. <span style="white-space:nowrap">처음 만들면 🪙 +3</span></span><span class="bg-b"><a href="/profile">별명 만들기</a><button type="button">나중에</button></span>`;
  const nw=document.querySelector('#bonuspage .newin');/* 상점 화면에서는 새 꾸미기를 덮지 않게 그 바로 아래 자리에 */
  d.querySelector('button').onclick=()=>{ld();s.pp={n:(pp.n||0)+1,d:day()};sv();d.remove();document.body.classList.remove('has-bguard')};if(nw){d.classList.add('inl');nw.after(d)}else{document.body.appendChild(d);document.body.classList.add('has-bguard')}try{B.coinify(d)}catch(e){}},
 buyLim(id){ld();const a=AVLIM.find(x=>x[1]===id);if(!a)return false;if(!s.own['a:'+id]&&a[3]!==B.month()){B.toast('이 한정 아바타는 '+a[3].slice(5).replace(/^0/,'')+'월에만 살 수 있어요');return false}const ok=B.buy('a:'+id,a[2],'한정 아바타 '+a[0]);if(ok)B.render();return ok},
 render(){ld();B.wkPay();B._sc=s.coins;const done=s.last===day(),sk=B.skin();
  document.querySelectorAll('.att').forEach(a=>{a.classList.toggle('new',!done);a.querySelector('b').textContent=s.coins});
  document.querySelectorAll('.bonus-mini').forEach(el=>{const g=el.dataset.g,dd=g&&DESIGNS.find(x=>x.g===g&&x.id===B.design(g,1)),sw=el.dataset.skin?` · 스킨 ${dd?dd.icon+' '+dd.name:(DGAMES[g]?DGAMES[g][2]+' 기본':'')} <span class="sw" style="--c:${sk.c[1]}"></span> ${sk.name}`:'';
   const m=B.mis(),L=B.mlist(),nx=L.filter(it=>!m.got[it[0]]),here=location.pathname.split('/').pop(),n1=nx.find(it=>it[3]===here)||nx[0];
   el.innerHTML=done?`${el.dataset.m?'':`✅ 오늘 출석 완료 · 🪙 <b>${s.coins}</b>개${sw}<br>`}오늘의 미션 <b>${L.length-nx.length}/${L.length}</b>${n1?` · 다음은 ${n1[3]===here?`<b>${n1[1]}</b>`:`<a href="${B.mhref(n1)}">${n1[1]}</a>`}`:' · 오늘 미션을 다 했어요'} · <a href="/bonus">이번 주 도장 ${B.wk().n}개</a>`
   :`오늘 출석하면 🪙 코인 +1 <small>(${el.dataset.use||'이어하기·스킨 사기에 써요'})</small> <button type="button" class="ck">출석하기</button>`;
   const b=el.querySelector('.ck');if(b)b.onclick=()=>{const g=B.checkin();B.toast(g>0?`🪙 +${g} 출석 완료! (연속 ${s.streak}일)`:g<0?'오늘 출석은 이미 했어요':'코인이 가득 찼어요(최대 '+BONUS_MAX+'개). 출석 일수는 올라가요!')}});
  document.querySelectorAll('.gshop').forEach(el=>B.gshop(el));
  const pg=document.getElementById('bonuspage');if(pg)B.page(pg);B.guard();try{B.coinify(document.querySelector('main')||document.body)}catch(e){}},
 toast(t,x){if(B._ask){(B._aq=B._aq||[]).push([t,x]);return}/* 사는 창이 떠 있는 동안은 단추를 가리지 않게 모아 두었다가 닫힌 뒤에 */if([...document.querySelectorAll('.btoast')].some(e=>(e.dataset.t||e.textContent)===t)||(B._tq||[]).includes(t))return;// 같은 알림은 한 번만(게임 끝 알림 겹침, 탑쌓기 비평 12/12)
  // 게임 전체 화면에서는 알림을 쌓지 않고 하나씩 차례로(게임 끝 제목·버튼 가림 방지, 탑쌓기 비평 라운드 3)
  const gm=document.fullscreenElement||document.documentElement.style.overflow==='hidden'||document.body.style.overflow==='hidden';
  // window.__toastHold=true 인 동안(판 진행 중)은 큐에만 쌓고, false 가 된 뒤 1.5초부터 하나씩(별똥별 비평 r1). __toastBottom=px 로 아래 여백(통통 r2)
  // 게임 중 알림은 1.5초 뒤에(죽음·결과 연출이 먼저 보이게), 화면 아래쪽(결과 제목·버튼 아래)에 하나씩. 통통 비평 r1 지적 6
  if(gm&&!B._tgo){(B._tq=B._tq||[]).push(t);B._tqRun();return}
  const d=document.createElement('div');d.className='btoast';d.textContent=t;d.dataset.t=t;if(x)d.dataset.x=1;try{B.coinify(d)}catch(e){}if(x)document.querySelectorAll('.btoast').forEach(e=>{if(e.dataset.x)e.remove()});/* 고르기 알림은 앞의 것을 바꿔 끼움 */const H=[...document.querySelectorAll('.btoast')].reduce((a,e)=>Math.max(a,e._e||0),0);/* 떠 있는 알림의 바깥쪽 끝부터(12/29) */if(window.__toastTop){d.style.bottom='auto';const tn=typeof window.__toastTop==='number';/* 숫자면 그 높이(px)에 한 줄로: 머리띠 위에 겹쳐 게임 판을 안 가림(숫자 퍼즐) */d.style.top=(gm?8:tn?window.__toastTop+H:70+H)+'px';d.style.left='auto';d.style.right='8px';d.style.transform='none';d.style.maxWidth=gm?'40%':tn?'78%':'46%';d.style.fontSize=gm?'12px':'13px';d.style.padding=gm?'5px 9px':tn?'4px 10px':'6px 10px';if(tn&&!gm){d.style.whiteSpace='nowrap';d.style.maxWidth='96%';d.style.fontSize='12px'}d.style.pointerEvents='none'}/* __toastTop: 전체 화면이 아니어도 머리띠 아래로(딱 멈춰: 아래 '다시 도전' 버튼 안 가리게) */else if(gm){d.style.bottom=window.__toastBottom?'calc('+(+window.__toastBottom)+'px + env(safe-area-inset-bottom))':'max(14px, env(safe-area-inset-bottom))';d.style.pointerEvents='none';d.style.fontSize='15px';d.style.maxWidth='min(300px, 90vw)'}else d.style.bottom=(24+H)+'px';(document.fullscreenElement||document.body).appendChild(d);d._e=H+(d.offsetHeight||48)+8;setTimeout(()=>d.remove(),2600)},
 _tqRun(){if(B._tqT)return;let t0=Date.now();B._tqT=setInterval(()=>{if(window.__toastHold){t0=Date.now();return}if(Date.now()-t0<1500||document.querySelector('.btoast'))return;const n=(B._tq||[]).shift();if(n){B._tgo=1;B.toast(n);B._tgo=0}if(!(B._tq||[]).length){clearInterval(B._tqT);B._tqT=0}},150)},
 page(pg){const done=s.last===day(),st=done?s.streak:(s.last===yday()?s.streak:0),W=B.wk(),top=WKT[WKT.length-1][0],nt=WKT.find(x=>W.n<x[0]),left=(6-W.i)*4+4-W.c[W.i],fw=W.k.f.length,wait=WKT.slice(W.k.r).filter(x=>W.n>=x[0]).reduce((a,x)=>a+x[1],0);
  pg.querySelector('.stamps').innerHTML='월화수목금토일'.split('').map((nm,j)=>`<li class="${W.c[j]===4?'on':''}${j===W.i?' now':''}${j>W.i?' fu':''}" aria-label="${nm}요일 도장 ${W.c[j]}개"><small>${j===W.i?'오늘':nm}</small><span class="wd">${[8,1,2,4].map(b=>`<i class="${W.k.d[j]&b?'on':''}"></i>`).join('')}</span></li>`).join('');
  pg.querySelector('.wkb').innerHTML=`<p class="wkh"><b>이번 주 도장 ${W.n}개</b><small>${wait?`코인 자리가 모자라요. 이번 주 안에 코인을 쓰면 🪙 ${wait}개를 마저 드려요`:!nt?'도장판을 완성했어요!':left<nt[0]-W.n?'월요일에 새 도장판이 열려요':`${nt[0]-W.n}개 더 모으면 🪙 ${nt[1]}개`}</small></p><div class="wkr"><i style="width:${Math.min(100,W.n/top*100)}%"></i>${WKT.map((x,j)=>`<span class="${j<W.k.r?'on':''}" style="left:${x[0]/top*100}%"></span>`).join('')}</div><div class="wkl">${WKT.map(x=>`<span style="left:${x[0]/top*100}%">${x[0]}개<b>🪙 ${x[1]}</b></span>`).join('')}</div>`;
  pg.querySelector('.bst').innerHTML=`보유 코인 <b>🪙 ${s.coins}</b> · 연속 <b>${st}일</b> · 누적 <b>${s.days}일</b><br><small>${B.goalHtml()}</small>`;
  const fr=B.frame(),nf=FRAMES.find(x=>fw<x[0]),me=(window.Profile&&Profile.nick()||'🐱').split(' ')[0];pg.querySelector('.frs').innerHTML=[0,1,2,3,4].map(v=>{const F=FRAMES[v-1],ok=!v||fw>=F[0];return `<button type="button" data-fr="${v}" class="${fr===v?'sel':ok?'':'lock'}"><span class="fr${v?' fr'+v:''}">${me}</span><b>${v?F[1]:'없음'}</b><small>${fr===v?'사용 중':ok?'고르기':F[0]+'주 완성'}</small></button>`}).join('');
  pg.querySelector('.frn').textContent=nf?`지금까지 ${fw}주 완성했어요. ${nf[0]-fw}주 더 완성하면 ${nf[1]}를 받아요.`:`지금까지 ${fw}주 완성했어요. 테두리를 모두 받았어요.`;
  pg.querySelectorAll('[data-fr]').forEach(b=>b.onclick=()=>{const v=+b.dataset.fr;if(B.setFrame(v))B.toast(!v?'아바타 테두리를 껐어요':window.Profile&&Profile.code()?'아바타 테두리를 바꿨어요! 최근 7일 순위에도 보여요':'아바타 테두리를 바꿨어요! 복구 코드를 만들면 순위에도 보여요',1)});
  const ck=pg.querySelector('.bigck');ck.disabled=done;ck.textContent=done?'오늘 출석 완료! 내일 또 와요':'오늘 출석하기';
  ck.onclick=()=>{const g=B.checkin();B.toast(g>0?`🪙 +${g} 출석 완료!`:g<0?'오늘 출석은 이미 했어요':'코인이 가득 찼어요. 출석 일수는 올라가요!')};
  const tag=B.tag,cls=(sel,ok,p)=>[sel&&'sel',!ok&&'lock',!ok&&s.coins<p&&'poor'].filter(Boolean).join(' ');
  const cur=B.skin();pg.querySelector('.colors').innerHTML=SKINS.map(k=>{const ok=own('c:'+k.id,k.p);return `<button type="button" data-s="${k.id}" class="${cls(k.id===cur.id,ok,k.p)}"><span class="sw" style="--c:${k.c[1]}"></span><b>${k.name}</b><small>${tag(ok,k.id===cur.id,k.p)}</small></button>`}).join('');
  pg.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>B.tap('c','',b.dataset.s,`#bonuspage [data-s="${b.dataset.s}"]`));
  pg.querySelector('.achs').innerHTML=Object.entries(ACH).map(([k,[t,n]])=>`<li><i class="cb${s.ach[k]?' on':''}"></i> ${t} <b>🪙 +${n}</b></li>`).join('');
  const m=B.mis(),ML=B.mlist(),nd=m.got.all?ML.length:ML.filter(it=>m.got[it[0]]).length,mh=B.mhref;
  pg.querySelector('.miss').innerHTML=ML.map(it=>{const [c,n]=B.mprog(it,m),ok=!!m.got[it[0]];return `<li class="${ok?'ok':''}"><i class="cb${ok?' on':''}"></i> ${ok?it[1]:`<a href="${mh(it)}">${it[1]}</a>`} <small>${c}/${n}</small> <b>🪙 +1</b></li>`}).join('')
   +`<li class="${m.got.all?'ok':''}">셋 다 하면 보너스 <small>${nd}/${ML.length}</small> <b>🪙 +1</b></li>`;
  const FP=window.FPG||{};const fp=pg.querySelector('.fps');if(fp)fp.innerHTML=Object.keys(FP).map(g=>`<a href="/games/${g}" class="${s.ach['f'+g]?'ok':''}">${FP[g][0]}</a>`).join('');
  const myAv=(window.Profile&&Profile.nick()||'').split(' ')[0],na=AVSHOP.filter(a=>s.own['a:'+a[1]]).length;
  pg.querySelector('.avn').textContent=na+' / '+AVSHOP.length;
  pg.querySelector('.avshop').innerHTML=AVTIER.map(([p,tn])=>`<h3>${tn} <small>🪙 ${p}</small></h3><div class="avg">`+AVSHOP.filter(a=>a[2]===p).map(a=>{const ok=!!s.own['a:'+a[1]],lk=a[3]&&!s.ach[a[3]];
   return `<button type="button" data-av="${a[1]}" class="${ok?'own':lk?'lock':''}${p>=20?' leg':''}${a[0]===myAv?' sel':''}" title="${lk&&ACH[a[3]]?'업적: '+ACH[a[3]][0]:''}"><span>${a[0]}</span><small>${a[0]===myAv?'사용 중':ok?'쓰기':lk?'🔒 업적':'<i class="pr">🪙 '+p+'</i>'}</small></button>`}).join('')+'</div>').join('');
  pg.querySelectorAll('[data-av]').forEach(b=>b.onclick=()=>{const a=AVSHOP.find(x=>x[1]===b.dataset.av);if(s.own['a:'+a[1]])B.useAv(a[0]);else if(a[3]&&!s.ach[a[3]])B.buyAv(a[1]);else B.askAv(a,AVTIER.find(x=>x[0]===a[2])[1]+' 아바타',()=>B.buyAv(a[1]),`[data-av="${a[1]}"]`)});
  const ct=B.title();pg.querySelector('.titles').innerHTML=`<button type="button" data-ti="" class="${ct?'':'sel'}"><b>칭호 없음</b><small>${ct?'고르기':'사용 중'}</small></button>`+TITLES.map(t=>{const ok=B.hasTitle(t),sel=ct&&ct.id===t.id;
   return `<button type="button" data-ti="${t.id}" class="${cls(sel,ok,t.p||999)}"><b>「${t.name}」</b><small>${sel?'사용 중':ok?'고르기':t.days?'누적 출석 '+t.days+'일 (지금 '+s.days+'일)':t.av?'아바타 30종 모으면 받아요':t.by?'제안한 질문이 뽑히면 받아요':tag(false,false,t.p)}</small></button>`}).join('');
  pg.querySelectorAll('[data-ti]').forEach(b=>b.onclick=()=>{const id=b.dataset.ti,t=TITLES.find(x=>x.id===id);if(t&&t.p>0&&!B.hasTitle(t)){const nk=(window.Profile&&Profile.nick&&Profile.nick()||'내 별명').replace(/[<>&]/g,'');B.ask({p:t.p,nm:'「'+t.name+'」',sub:'칭호',ic:`<b>${nk} <em>${t.name}</em></b>`,say:"프로필과 '최근 7일' 순위에서 별명 옆에 보여요.",done:'프로필과 순위에서 별명 옆에 바로 보여요.',nk:1,go:()=>B.setTitle(id),back:`[data-ti="${id}"]`});return}if(B.setTitle(id))B.toast(id?'칭호를 달았어요! 프로필·최근 7일 순위에 보여요':'칭호를 뗐어요',1)});
  const sh=pg.querySelector('.shield');sh.innerHTML=`<span class="di">🛡️</span><b>출석 보호권 <small>보유 ${s.shield}/${SHIELD[1]}</small></b><small>${s.shield>=SHIELD[1]?'가득 찼어요':`<span class="pr">🪙 ${SHIELD[0]}</span> 사기`}</small>`;sh.onclick=()=>s.shield>=SHIELD[1]?B.buyShield():B.ask({p:SHIELD[0],nm:'출석 보호권',sub:'편의 아이템',ic:'🛡️',say:'출석을 하루 빼먹어도 연속 출석이 이어져요. 빠진 날에 저절로 써요.',done:'하루 빠져도 연속 출석을 지켜 줄게요.',go:()=>B.buyShield(),back:'.shield'});
  const lim=AVLIM.filter(a=>a[3]===B.month()||s.own['a:'+a[1]]);pg.querySelector('.avlim').innerHTML=lim.length?lim.map(a=>{const ok=!!s.own['a:'+a[1]];return `<button type="button" data-lim="${a[1]}" class="${ok?'own ':''}leg${a[0]===myAv?' sel':''}"><span>${a[0]}</span><small>${a[0]===myAv?'사용 중':ok?'쓰기':'<i class="pr">🪙 '+a[2]+'</i>'}</small></button>`}).join(''):'<p class="muted">이번 달 한정 아바타는 준비 중이에요.</p>';const nl=AVLIM.find(a=>a[3]>B.month()),nle=pg.querySelector('.avnx');if(nle){nle.hidden=!nl;if(nl)nle.innerHTML=`다음은 <b>${nl[0]}</b> ${+nl[3].slice(5)}월 1일에 열려요.`}
  pg.querySelectorAll('[data-lim]').forEach(b=>b.onclick=()=>{const a=AVLIM.find(x=>x[1]===b.dataset.lim);if(s.own['a:'+a[1]])B.useAv(a[0]);else B.askAv(a,+a[3].slice(5)+'월 한정 아바타',()=>B.buyLim(a[1]),`[data-lim="${a[1]}"]`,+a[3].slice(5)+'월에만 살 수 있어요. 산 뒤에는 계속 내 것이에요.')});
  const all=B.allAv();pg.querySelector('.coll').innerHTML=all?'👑 <b>아바타 30종 완성!</b> 칭호 「수집왕」과 프로필 금테를 받았어요.':`👑 상점 아바타 <b>${na}/30</b> 모으면 칭호 「수집왕」 + 프로필 금테 (남은 ${30-na}종)`;
  const opt=(L,pre,cur,attr,ic,b0)=>`<button type="button" data-${attr}="" class="${cur?'':'sel'}"><span class="di">${ic}</span><b>${b0}</b><small>${cur?'고르기':'사용 중'}</small></button>`+L.map(d=>{const ok=own(pre+d.id,d.p),sel=cur===d.id;return `<button type="button" data-${attr}="${d.id}" class="${cls(sel,ok,d.p)}"><span class="di"${d.c?` style="color:${d.c}"`:''}>${d.c?'●':d.icon}</span><b${d.c?` style="color:${d.c}"`:''}>${d.name}</b><small>${tag(ok,sel,d.p)}</small></button>`}).join('');
  const tr=B.trail();pg.querySelector('.trails').innerHTML=B.card('data-tr=""',!tr,1,B.bpn('all','r'),'💨',0,'끄기',`<small>${tr?'고르기':'사용 중'}</small>`)+TRAILS.map(d=>{const ok=own('r:'+d.id,d.p);return B.card(`data-tr="${d.id}"`,tr===d.id,ok,B.pnm(d,'r'),d.icon,0,d.name,`<small>${tag(ok,tr===d.id,d.p)}</small>`,0,d.p)}).join('');pg.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>B.tap('r','',b.dataset.tr,`[data-tr="${b.dataset.tr}"]`));
  pg.querySelector('.sounds').innerHTML=opt(SOUNDS,'s:',B.sound(),'sd','🔊','기본 소리');pg.querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>B.tap('s','',b.dataset.sd,`[data-sd="${b.dataset.sd}"]`));
  const nc=B.ncolor();pg.querySelector('.ncols').innerHTML=opt(NCOLORS,'n:',nc&&nc.id,'nc','⚪','기본 색');pg.querySelectorAll('[data-nc]').forEach(b=>b.onclick=()=>B.tap('n','',b.dataset.nc,`[data-nc="${b.dataset.nc}"]`));
  // 새로 들어온 꾸미기(12/27): 연 지 14일 안 된 것을 모든 게임에서 모아 맨 위쪽에. 없으면 칸 전체를 숨김
  B.says();const nwx=pg.querySelector('.newin');if(nwx){const FN=g=>(window.FPG&&FPG[g]||[GNM[g]||g])[0],A=DESIGNS.map(d=>['d',d,kd(d),DGAMES[d.g]?DGAMES[d.g][3]:'스킨']).concat(THEMES.map(d=>['h',d,kh(d),hk(d.g)]),GITEMS.map(d=>['g:'+d.k,d,kg(d),d.kn])),NL=A.filter(a=>isNew(a[1])),nx=A.map(a=>a[1].from).filter(f=>f&&f>day()).sort()[0],NG=nx?[...new Set(A.filter(a=>a[1].from===nx).map(a=>FN(a[1].g)))]:[];
   nwx.hidden=!NL.length&&!nx;
   nwx.innerHTML='<h2>새로 들어온 꾸미기</h2>'+(NL.length?'<div class="gsi">'+NL.map(([key,d,k,kn])=>{const ok=!!s.own[k],on=key==='d'?B.design(d.g,1)===d.id:key==='h'?B.theme(d.g,1)===d.id:B.gitem(d.g,d.k,1)===d.id,pn=B.pnm(d,key.split(':').pop());return B.card(`data-nw="${key}|${d.g}|${d.id}"`,on,ok,pn,d.icon,1,d.name,`<small>${FN(d.g)} · ${kn}</small><small>${tag(ok,on,d.p)}</small>`,0,d.p)}).join('')+'</div>':'')+(nx?`<p class="muted">다음 새 꾸미기는 <b>${mdk(nx)}</b>에 열려요 (${NG.join(', ')}).</p>`:'');
   nwx.querySelectorAll('[data-nw]').forEach(b=>b.onclick=()=>{const [key,g,id]=b.dataset.nw.split('|');B.tap(key,g,id,`[data-nw="${b.dataset.nw}"]`)})}
  // 게임별 꾸미기: 꾸미기가 있는 모든 게임을 한 줄씩(새로 들어온 게임 먼저, 많은 게임 먼저). 접힌 줄에도 그림이 보인다
  const sx=pg.querySelector('.ssnl');if(sx){sx.innerHTML=SSN.length?B.sln(1):'';B.sbn(sx)}
  const gsx=pg.querySelector('.gshops');if(gsx&&!gsx.dataset.init){gsx.dataset.init=1;const IT=DESIGNS.concat(THEMES,GITEMS),nof=g=>IT.filter(d=>d.g===g&&isNew(d)).length,cnt=g=>IT.filter(d=>d.g===g&&opn(d)).length;gsx.innerHTML=[...new Set(IT.map(d=>d.g))].filter(g=>GNM[g]&&cnt(g)).sort((a,b)=>nof(b)-nof(a)||cnt(b)-cnt(a)).map(g=>`<details class="gshop" data-g="${g}"><summary>${GNM[g]} <small class="gn"></small><span class="pv" data-n="5"></span></summary><div class="gsb"></div></details>`).join('');gsx.querySelectorAll('.gshop').forEach(el=>B.gshop(el))}
  const qp=pg.querySelector('.qprop');if(qp&&!qp.dataset.init){qp.dataset.init=1;qp.querySelector('button').onclick=async()=>{const a=qp.querySelector('[name=qa]').value.trim(),b2=qp.querySelector('[name=qb]').value.trim(),m=qp.querySelector('.qmsg');
   const code=window.Profile&&Profile.code();if(!code){m.textContent='질문 제안은 프로필(복구 코드)이 있어야 해요.';return}if(a.length<2||b2.length<2){m.textContent='A·B 둘 다 2자 이상 써 주세요.';return}
   if(!B.spend(QPROP)){m.textContent='🪙 코인이 '+QPROP+'개 있어야 해요.';return}m.textContent='보내는 중…';let j={};
   // 답만 끊겼을 수 있으니 한 번 더 물어본다(서버는 오늘 받은 같은 글이면 '받았어요'로 답함)
   for(let t=0;t<2&&j._ok===undefined;t++){if(t)await new Promise(r=>setTimeout(r,1500));try{const r=await fetch('/api/qprop',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,a,b:b2})});j=await r.json();j._ok=r.ok}catch(e){}}
   if(j._ok){m.textContent='✅ 제안했어요! 채택되면 칭호 「출제자」와 🪙 '+QPROP+'개를 돌려받아요.';qp.querySelector('[name=qa]').value='';qp.querySelector('[name=qb]').value=''}else{ld();add(QPROP);sv();B.render();m.textContent=(j.msg||'지금은 보낼 수 없어요.')+' (코인은 돌려 드렸어요)'}}}}};
document.addEventListener('toggle',e=>{const t=e.target;if(t.open&&t.classList&&t.classList.contains('gshop'))B.says()},true);
// 상점 그림을 못 받으면(연결이 끊김, 새 판을 올리는 순간 옛 판이 답함) 1.5초 뒤 주소를 조금 바꿔 한 번 더 받고, 그래도 안 되면 깨진 그림 대신 그 아이템의 이모지로. 접힌 줄의 작은 그림은 빼기만 한다
document.addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG'||!/\/img\/shop\//.test(t.src))return;
 if(!t.dataset.re){t.dataset.re=1;const u=t.src;setTimeout(()=>{t.src=u+'&r='+Date.now()},1500);return}const c=t.closest('.pc'),k=t.closest('.gsk'),ic=t.dataset.ic;if(!ic){t.remove();return}const n=document.createElement('span');n.textContent=ic;t.replaceWith(n);if(c)c.classList.remove('pc');if(k)k.classList.add('em')},true);
// 게임 화면을 열자마자 고른 꾸미기 파일부터 받기 시작한다: 시작을 누를 때쯤이면 이미 와 있게
{const g=(location.pathname.match(/^\/games\/(\w+)/)||[])[1];if(g)try{B.design(g);B.theme(g);const q=[DGAMES[g]&&B.design(g,1),THEMES.some(d=>d.g===g)&&B.theme(g,1)].filter(Boolean);if(!q.length||q.includes('base'))B.season(g);for(const k of new Set(GITEMS.filter(d=>d.g===g&&d.js).map(d=>d.k)))B.gitem(g,k)}catch(e){}}
document.addEventListener('DOMContentLoaded',()=>{B.duelBack();B.render();try{const q=JSON.parse(sessionStorage.getItem('nr_tq')||'[]');sessionStorage.removeItem('nr_tq');q.forEach(a=>B.toast(a[0],a[1]))}catch(e){}});if(document.readyState!=='loading'){B.duelBack();B.render()}
// 사는 창을 연 채 새로고침하거나 다른 곳에 갔다 오면 창 때문에 더한 방문 기록 한 칸이 남는다: 그 칸을 조용히 빼고 보던 자리로 돌려놓는다(뒤로 가기 한 번에 앞 화면으로)
try{const H=window.history,left=()=>H.state&&H.state.gsk&&!B._ask;if(left()){const go=()=>{if(!left())return;const y=+H.state.y||0,k=B._bk={},fin=()=>{removeEventListener('popstate',fin);if(B._bk!==k)return;B._bk=null;try{H.scrollRestoration='auto'}catch(e){}if(k.f)k.f()};
 addEventListener('popstate',fin);setTimeout(fin,600);H.back();if(y&&scrollY<4)scrollTo(0,y)};if(document.readyState==='complete')setTimeout(go);else addEventListener('load',()=>setTimeout(go))}}catch(e){}
// 창을 켜 둔 채 0시(한국)를 넘기면 출석 단추·미션·도장판을 새 날로 바꾼다(12/29). 판이 도는 중이면 다음 번에
{let d0=day();const nd=()=>{if(day()===d0||window.__toastHold||B._ask||document.visibilityState==='hidden')return;d0=day();B.render();try{dispatchEvent(new Event('bonus-save'))}catch(e){}};document.addEventListener('visibilitychange',nd);addEventListener('pageshow',nd);if(typeof document.hidden==='boolean')setInterval(nd,30000)}
// 다른 창(탭)에서 코인을 쓰거나 모으면 이 창의 코인 수·출석 단추도 바로 맞춘다(판이 도는 중이면 끝난 뒤에)
{let w=0;const up=()=>{clearTimeout(w);if(window.__toastHold)w=setTimeout(up,2000);else B.render()};addEventListener('storage',e=>{if(e.key===K)up()})}
// 판이 시작되는 순간(__toastHold false→true) 떠 있는 게임 화면 알림은 바로 지우고 큐 앞에 다시 넣는다(판 중 알림 금지, 통통 비평 r3 지적 5)
{let th=!!window.__toastHold;try{Object.defineProperty(window,'__toastHold',{configurable:true,get:()=>th,set:v=>{v=!!v;if(v&&!th){const ds=[...document.querySelectorAll('.btoast')].filter(d=>d.style.pointerEvents==='none');if(ds.length){B._tq=B._tq||[];for(const d of ds.reverse()){const t=d.dataset.t||d.textContent;if(!d.dataset.x&&!B._tq.includes(t))B._tq.unshift(t);d.remove()}B._tqRun()}}th=v}})}catch(e){}}
// 판 도중 머리띠(로고·메뉴) 링크는 두 번 탭(BK 12/15 카드, AGENTS 0장 21): 게임이 window.__pgBusy=()=>판 진행 중 을 두면, 첫 탭은 링크 글자만 2초 '한 번 더!'(크기 고정, 분홍 테·주황 글자), 2초 안 두 번째 탭에 이동. 새 창·수정키 클릭은 그대로
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('header a[href]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;let busy=window.__pgBusy;try{busy=typeof busy==='function'?busy():!!busy}catch(er){busy=false}if(!busy){if(a._tt)ttOff(a);return}if(a._tt){ttOff(a);return}e.preventDefault();e.stopPropagation();document.querySelectorAll('header a').forEach(x=>{if(x._tt)ttOff(x)});const r=a.getBoundingClientRect(),cs=getComputedStyle(a);a._tt={html:a.innerHTML,css:a.style.cssText,ti:a.getAttribute('title')};a.style.boxSizing='border-box';a.style.width=a.style.minWidth=a.style.maxWidth=r.width+'px';a.style.height=r.height+'px';a.style.overflow='hidden';a.style.whiteSpace='normal';a.style.wordBreak='keep-all';a.style.display='inline-flex';a.style.alignItems='center';a.style.justifyContent='center';a.style.textAlign='center';a.style.color='#ffb36b';a.style.outline='2px solid #ff4fa3';a.style.outlineOffset='-2px';a.style.borderRadius='8px';a.setAttribute('title','한 번 더 누르면 이동 (지금 판은 끝나요)');const two=r.width<64&&r.height>=26,one=r.width<64&&!two;/* 좁고 높은 칸은 두 줄, 낮은 칸(로고)은 한 줄 12px 촘촘히 */a.innerHTML=two?'한 번<br>더!':'한 번 더!';const im=(k,v)=>a.style.setProperty(k,v,'important');/* .logo 처럼 !important 글자 크기를 이기려고 */im('font-size',(two||one?12:Math.max(12,Math.min(parseFloat(cs.fontSize)||13,14)))+'px');im('line-height',two?'11.5px':'1.2');im('letter-spacing',one?'-.5px':'normal');im('white-space',one||!two?'nowrap':'normal');if(two||one)im('padding','0');if(!document.getElementById('pg-tt-css')){const st=document.createElement('style');st.id='pg-tt-css';st.textContent='header a.pg-tt::before,header a.pg-tt::after,header a.pg-tt *::before,header a.pg-tt *::after{display:none!important}';document.head.appendChild(st)}a.classList.add('pg-tt');/* 출석 빨간 점 등 덧그림 숨김 */a._tt.tm=setTimeout(()=>ttOff(a),2000)},true);
function ttOff(a){if(!a._tt)return;clearTimeout(a._tt.tm);a.classList.remove('pg-tt');a.innerHTML=a._tt.html;a.style.cssText=a._tt.css;if(a._tt.ti==null)a.removeAttribute('title');else a.setAttribute('title',a._tt.ti);a._tt=null;try{B.render()}catch(er){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pre]');if(!b)return;e.preventDefault();const u=location.origin+(b.dataset.u||location.pathname);shareLink(b.dataset.t,u,b.dataset.t+'\n'+b.dataset.d+'\n'+u)});
return B})();
"""
)
BONUS_JS = bonus_data() + BONUS_CODE

BONUS_CSS = """
.leg:not(.gsk){border-color:#ffd23f88!important;border-style:solid!important;background:#221e12!important}.leg b i{font-style:normal;font-size:.75em;background:#ffd23f;color:#120a2a;border-radius:6px;padding:1px 5px}
nav a.att{position:relative;color:var(--y);border-color:var(--line);display:flex;align-items:center;gap:5px;background:var(--bg2)}nav a.att em{font-style:normal;color:var(--ink);font-weight:800}@media (max-width:620px){nav a.att em{font-size:0}nav a.att em::after{content:"상점";font-size:12px}}@media (max-width:420px){nav a.att{gap:2px;padding:5px 6px}}nav a.att b{font-weight:800}nav a.att.new::after{content:"";position:absolute;top:-5px;right:0;width:10px;height:10px;border-radius:50%;background:var(--a);box-shadow:0 0 8px var(--a)}
.bonus-mini{margin:10px 0;padding:10px 14px;border:1px solid #1e2333;border-radius:14px;background:var(--card);font-size:14px;line-height:1.6}.bonus-mini:empty{display:none}.bonus-mini a:last-child{white-space:nowrap}.bonus-mini small{color:var(--muted);font-size:12px}
.bonus-mini .ck{margin-left:4px;font:inherit;font-weight:800;font-size:13px;padding:8px 14px;min-height:44px;border-radius:10px;border:0;background:var(--y);color:#1a0f00;cursor:pointer}
.sw{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--c);vertical-align:-2px}
.btoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#1c2131;color:#fff;border:1px solid #353c52;border-radius:12px;padding:10px 16px;font-weight:700;box-shadow:0 10px 30px #0009;width:max-content;max-width:min(92vw,380px);box-sizing:border-box;text-align:center;word-break:keep-all;overflow-wrap:anywhere}
.bguard.inl{position:static;transform:none;width:auto;margin:14px 0;box-shadow:none}body.has-bguard .btoast{translate:0 -150px}body.has-bguard{padding-bottom:170px}
.stc{display:inline-flex;align-items:center;gap:1px;white-space:nowrap}.stc .coin-i svg{width:.95em;height:.95em}
.coin-i{display:inline-flex;vertical-align:-0.2em;line-height:0}.coin-i svg{width:1.05em;height:1.05em}
.bguard{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;width:min(440px,calc(100vw - 24px));box-sizing:border-box;background:#1c2131;color:#fff;border:1px solid #ffd23f88;border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px #0008;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.5;word-break:keep-all}.bguard span{color:#d8d2f0;font-size:13px}.bguard .bg-b{display:flex;gap:8px;justify-content:flex-end;margin-top:2px}.bguard a{background:var(--y);color:#1a0f00;font-weight:800;border-radius:9px;padding:7px 14px;text-decoration:none}.bguard button{font:inherit;background:none;border:1px solid #ffffff44;color:#ccc;border-radius:9px;padding:6px 12px;cursor:pointer}
#bonuspage .stamps{list-style:none;padding:0;margin:14px 0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
#bonuspage .stamps li{min-width:0;overflow:hidden;aspect-ratio:1;border:1px solid var(--line);border-radius:12px;background:var(--bg2);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:15px;line-height:1.2;white-space:nowrap}
#bonuspage .stamps li small{font-size:12px;color:var(--muted)}#bonuspage .stamps li.on{border-color:var(--y);background:#ffd23f1a}#bonuspage .stamps li.now{border-color:var(--ink)}#bonuspage .stamps li.now small{color:var(--ink);font-weight:700}#bonuspage .stamps li.fu{opacity:.55}#bonuspage .stamps li{aspect-ratio:auto;min-height:66px;padding:6px 0}
.wd{display:grid;grid-template-columns:repeat(2,9px);gap:4px;margin-top:5px}.wd i{width:9px;height:9px;border-radius:50%;background:#2b3145}.wd i.on{background:var(--y)}
.wkb{margin:0 0 18px}.wkh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;margin:0 0 10px}.wkh small{color:var(--muted);font-size:13px}.wkr{position:relative;height:8px;border-radius:99px;background:#2b3145;margin:0 12px}.wkr>i{display:block;height:100%;border-radius:99px;background:var(--y)}.wkr>span{position:absolute;top:-4px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--card);border:2px solid #4a5168;box-sizing:border-box}.wkr>span.on{background:var(--y);border-color:var(--y)}.wkl{position:relative;height:40px;margin:8px 12px 0}.wkl>span{position:absolute;transform:translateX(-50%);text-align:center;font-size:12px;color:var(--muted);white-space:nowrap;line-height:1.5}.wkl>span:last-child{transform:translateX(calc(-100% + 12px));text-align:right}.wkl b{display:block;color:var(--y);font-size:13px}
.fr{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:1.75em;height:1.75em;border-radius:50%;border:2px solid transparent;line-height:1;vertical-align:middle;font-style:normal}.fr1{border-color:#3ddc84}.fr2{border-color:#4aa8ff}.fr3{border-color:#b07cff}.fr4{background:linear-gradient(var(--card),var(--card)) padding-box,conic-gradient(#ff5d6c,#ffb03a,#ffe14d,#3ddc84,#4aa8ff,#b07cff,#ff5d6c) border-box}
.frs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:10px 0 6px}.frs button{font:inherit;color:var(--ink);background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px 2px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;min-width:0}.frs .fr{font-size:22px;border-width:3px}.frs b{font-size:13px;white-space:nowrap}@media(max-width:380px){.frs b{font-size:12px;letter-spacing:-.6px}}.frs small{font-size:12px;color:var(--muted)}.frs .sel{border-color:var(--y)}.frs .lock b{color:var(--muted)}
#bonuspage .bigck{display:block;width:100%;font:inherit;font-size:19px;font-weight:800;padding:14px;border-radius:14px;border:0;background:var(--y);color:#1a0f00;cursor:pointer}
#bonuspage .bigck:disabled{background:var(--soft);color:var(--muted);box-shadow:none;cursor:default}
#bonuspage .skins{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#bonuspage .skins button{font:inherit;text-align:left;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer}
#bonuspage .skins button .sw{grid-row:span 2;width:26px;height:26px}#bonuspage .skins button small{color:var(--muted);font-size:12px}
#bonuspage .di{grid-row:span 2;font-size:26px;line-height:1;width:30px;text-align:center}#bonuspage h3{margin:18px 0 8px;font-size:15px;color:#fff}
#bonuspage .skins button.poor{opacity:.66}#bonuspage .skins button .pr{color:var(--y);font-weight:800}#bonuspage .skins button .mo{color:#ff9db0}
#bonuspage .skins button.sel{border-color:var(--y);box-shadow:0 0 0 1px var(--y)}#bonuspage .skins button.sel small{color:var(--y);font-weight:800}#bonuspage .skins button:disabled{opacity:.5;cursor:default}
#bonuspage .miss{list-style:none;padding:0;margin:8px 0}#bonuspage .miss li{display:flex;gap:6px;align-items:center;padding:9px 10px;margin:5px 0;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}#bonuspage .miss li small{color:var(--muted)}#bonuspage .miss li b{margin-left:auto;color:var(--y);white-space:nowrap}#bonuspage .miss li small{white-space:nowrap}#bonuspage .miss li.ok{border-color:#3ddc8488;opacity:.8}.cb{flex:none;display:inline-block;position:relative;width:20px;height:20px;border-radius:50%;border:2px solid #4a5168;background:transparent;vertical-align:-4px}.cb.on{background:var(--g);border-color:var(--g)}.cb.on:after{content:"";position:absolute;left:5px;top:1.5px;width:5px;height:9px;border:solid #0c0620;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
#bonuspage .fps{display:flex;flex-wrap:wrap;gap:6px}#bonuspage .fps a{font-size:13px;padding:5px 12px;min-height:44px;display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none}#bonuspage .fps a.ok{border-style:solid;border-color:#3ddc8488;color:var(--muted)}
#bonuspage .avg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}#bonuspage .avg button{font:inherit;display:flex;flex-direction:column;align-items:center;padding:8px 2px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer}
#bonuspage .avg button>span{font-size:28px;line-height:1.2}#bonuspage .avg button .pr{font-style:normal;font-weight:800;color:var(--y)}#bonuspage .avg button small{font-size:12px;color:var(--muted);white-space:nowrap}#bonuspage .avg button.lock>span{filter:grayscale(1);opacity:.45}#bonuspage .avg button.own small{color:#3ddc84}#bonuspage .avg button.sel{border-color:var(--y)!important;box-shadow:0 0 0 1px var(--y)}#bonuspage .avg button.sel small{color:var(--y);font-weight:800}
#bonuspage .titles button{grid-template-columns:1fr}#bonuspage .shield{font:inherit;text-align:left;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer;width:100%;max-width:340px}#bonuspage .shield small{color:var(--muted);font-size:12px}#bonuspage .shield .pr{color:var(--y);font-weight:800}
.ttl{font-size:.78em;color:var(--y);font-weight:700}
/* 상점(2026-12-27 비평): 접힌 줄에도 그림 다섯 장, 카드는 가진 것 ✓ · 쓰는 것 노란 테 · 모자란 것 흐리게, 전설은 한 줄 전체 */
.gshop{margin:12px 0;border:1px solid #1e2333;border-radius:14px;background:var(--card);padding:0 14px;scroll-margin-top:76px}
.gshop summary{cursor:pointer;padding:12px 0;font-weight:800;color:var(--y);list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.gshop summary::-webkit-details-marker{display:none}.gshop summary small{color:var(--muted);font-weight:400;white-space:nowrap}
.gshop summary::after{content:"";width:8px;height:8px;margin:0 5px 0 auto;border:solid var(--muted);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}.gshop[open] summary::after{transform:translateY(2px) rotate(225deg)}
.gshop .pv{order:2;flex:0 0 100%;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;max-width:560px}.gshop .pv>*{display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:8px;border:1px solid #2a3044;background:#0b0e18}.gshop[open] .pv{display:none}
.gsb{padding-bottom:12px}.gsb>p{font-size:13px;margin:10px 0 0}.gsb>.ern{margin:0;line-height:1.6}.gsb .ern b{color:var(--y)}.gsb .ern a{white-space:nowrap}.gsb .nxd{color:var(--ink)}.ssn{color:var(--muted);line-height:1.7}.ssn span{white-space:nowrap}.ssn button{position:relative;font:inherit;font-weight:700;color:var(--ink);background:none;border:1px solid var(--line);border-radius:999px;min-height:32px;padding:3px 13px;margin-left:4px;cursor:pointer;white-space:nowrap}.ssn button::after{content:"";position:absolute;inset:-7px -6px}.gsb .all{margin:0}.gsb .all a{display:inline-flex;align-items:center;min-height:44px}
.gshop h4{margin:16px 0 8px;font-size:15px;color:var(--ink)}.gsi{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.gsi button{position:relative;font:inherit;display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 4px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer;text-align:center;transition:transform .12s,border-color .12s}
.gsi button>span{font-size:24px;line-height:1.2}.gsi button .sw{width:22px;height:22px}.gsi button b{font-size:13px;line-height:1.35;word-break:keep-all}.gsi button small{font-size:12px;line-height:1.5;color:var(--muted)}.gsi button>small:last-child{margin-top:auto;white-space:nowrap}.gsi button .pr{color:var(--y);font-weight:800;font-size:14px}.gsi button .mo{color:#ff9db0}
.gsi button.pc{padding:0 0 8px}.gsi button.pc img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;background:#0b0e18;margin-bottom:5px;border-radius:11px 11px 0 0}
.gsi button.poor:not(.leg) img,.gsi button.poor>span{filter:saturate(.8) brightness(.88)}.gsi button.poor .pr{color:#c9b25a}
.gsi button.pc:not(.lock)::after{content:"";position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;background:#3ddc84 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2304170c' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/15px no-repeat;box-shadow:0 1px 6px #000a}.gsi button.pc.sel::after{background-color:var(--y)}
.gsi button.sel{border-color:var(--y)!important;box-shadow:0 0 0 1px var(--y)}.gsi button.sel>small:last-child{color:var(--y);font-weight:800}
.nw{font-style:normal;font-weight:800;font-size:12px;line-height:1.5;padding:1px 8px;border-radius:999px;background:#ff4fa3;color:#fff;white-space:nowrap}.gsi .nw{position:absolute;top:-8px;left:-4px;z-index:1;padding:0 7px;box-shadow:0 1px 6px #0009}.gsi button.leg .nw{top:6px;left:auto;right:6px}
.gsi button.leg.pc{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,10fr) minmax(0,11fr);grid-template-rows:1fr auto auto auto 1fr;column-gap:14px;justify-items:start;text-align:left;padding:0 12px 0 0;overflow:hidden;background:linear-gradient(115deg,#3a2e0e,#1d1910 72%)!important}.gsi button.leg.pc img{grid-row:1/-1;height:100%;margin:0;border-radius:0}.gsi button.leg.pc b{grid-row:2;font-size:15px;line-height:1.45}.gsi button.leg.pc .say{grid-row:3;color:#d9cfae;word-break:keep-all;text-align:left}.gsi button.leg.pc>small:last-child{grid-row:4;margin-top:4px}.gsi button.leg.pc::after{right:auto;left:6px}
@media(hover:hover){.gsi button:hover{border-color:#5a6480;transform:translateY(-2px)}}.gsi button:active{transform:scale(.97)}
@media(min-width:700px){.gsi{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.gsi button b{font-size:14px}.gsi button.leg.pc{grid-template-columns:minmax(0,300px) minmax(0,1fr);column-gap:22px}.gsi button.leg.pc b{font-size:18px}.gsi button.leg.pc .say{font-size:14px}}
#bonuspage .newin .gsi{margin:8px 0}#bonuspage .gshops .gshop{background:var(--bg2)}#bonuspage .gshops .gsi button{background:var(--card)}@media(max-width:560px){#bonuspage .gsi{grid-template-columns:repeat(3,1fr);gap:6px}}
/* 사는 창 */
html.gsk-on{overflow:hidden;padding-right:var(--sbw,0)}
.gsk{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:flex-end;justify-content:center;background:#04060bcc;overscroll-behavior:contain;outline:0;color:#fff;word-break:keep-all}
.gsk-b{position:relative;box-sizing:border-box;width:100%;max-width:440px;max-height:100vh;max-height:100dvh;overflow:auto;background:#171b29;border:1px solid #353c52;border-width:1px 1px 0;border-radius:20px 20px 0 0;padding-bottom:max(16px,env(safe-area-inset-bottom));box-shadow:0 -18px 60px #000c}
.gsk-p{position:relative;background:#0b0e18;border-radius:19px 19px 0 0}.gsk-p img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:19px 19px 0 0}.gsk.em .gsk-p{height:168px;display:flex;align-items:center;justify-content:center;background:radial-gradient(70% 90% at 50% 45%,#2f3860,#0f1322)}.gsk.em .gsk-p>span{font-size:84px;line-height:1}.gsk.em .gsk-p>span.tx{font-size:26px;line-height:1.3}.gsk.em .gsk-p em{font-style:normal;font-size:.75em;color:var(--y)}.gsk.em .gsk-p .sw{width:88px;height:88px;box-shadow:0 0 40px var(--c),inset 0 -10px 22px #0006,inset 0 8px 16px #fff6}
.gsk-x{position:absolute;top:10px;right:10px;z-index:3;width:44px;height:44px;border-radius:50%;border:1px solid #ffffff33;background:#0009;color:#fff;font-size:17px;line-height:1;cursor:pointer}
.gsk-t{padding:14px 18px 0}.gsk p{margin:0}.gsk p.gsk-s{font-size:13px;line-height:22px;color:#aeb4c8}.gsk h3{margin:1px 0 4px;font-size:22px;line-height:1.35;color:#fff}.gsk h3 i{font-style:normal;font-size:13px;vertical-align:3px;background:var(--y);color:#120a2a;border-radius:7px;padding:2px 8px}.gsk p.gsk-d{font-size:14.5px;line-height:1.55;color:#d5d9e8;margin-bottom:12px}.gsk-d b{color:var(--y);font-weight:700}
.gsk-l{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:2;min-height:40px;padding:0 18px;display:flex;align-items:center;gap:8px;border-radius:999px;border:1px solid #ffffff44;background:#0009;color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.gsk.snd .gsk-p{box-sizing:border-box;height:184px;padding-bottom:44px}.gsk-l::before{content:"";border:solid transparent;border-width:6px 0 6px 10px;border-left-color:var(--y)}
.gsk p.gsk-c{font-size:15px;margin-bottom:12px}.gsk-c b{color:var(--y);font-size:17px;font-variant-numeric:tabular-nums}.gsk-c>span:last-child:not(.coin-i){color:#aeb4c8;margin-left:6px;font-size:14px}
.gsk p.gsk-m{height:8px;border-radius:99px;background:#2a3044;overflow:hidden;margin-bottom:8px}.gsk-m i{display:block;height:100%;border-radius:99px;background:var(--y)}.gsk p.gsk-h{font-size:13.5px;color:#aeb4c8;margin-bottom:14px}
.gsk-a{display:flex;gap:10px}.gsk-a>*{font:inherit;box-sizing:border-box;min-height:52px;border-radius:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;text-decoration:none;font-weight:800}.gsk-n{flex:1;background:#262c40;color:#fff;border:1px solid #3a4260;font-size:15px}.gsk-y{flex:2;background:var(--y);color:#1a0f00!important;border:0;font-size:17px}.gsk-y .pr{display:inline-flex;align-items:center;gap:4px}.gsk-y .coin-i{border-radius:50%;box-shadow:inset 0 0 0 2.4px #7a4a00;background:#fff0a8}
.gsk.leg .gsk-b{border-color:#ffd23f99;background:linear-gradient(180deg,#171b29 40%,#2c2412)}
.gsk .ring{position:absolute;inset:0;border-radius:19px 19px 0 0;pointer-events:none;opacity:0;box-shadow:inset 0 0 0 3px var(--y),inset 0 0 60px #ffd23f88}.gsk .sp{position:absolute;left:50%;top:50%;z-index:2;width:var(--s);height:var(--s);background:var(--y);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);pointer-events:none;opacity:0}
.gsk.got p.gsk-s{color:#3ddc84;font-weight:800;font-size:15px}.gsk.got .ring{opacity:.8}
@media(min-width:700px){.gsk{align-items:center}.gsk-b{border-width:1px;border-radius:20px}}
@media(max-height:560px) and (min-width:560px){.gsk{align-items:center}.gsk-b{max-width:700px;display:grid;grid-template-columns:minmax(0,46%) 1fr;border-width:1px;border-radius:20px;padding-bottom:0}.gsk-t{padding:14px 18px;align-self:center}.gsk-p img{height:100%}.gsk.em .gsk-p{height:auto;min-height:168px}.gsk-p,.gsk-p img,.gsk .ring{border-radius:19px 0 0 19px}.gsk-t h3{padding-right:46px}}
@keyframes gskf{from{opacity:0}}@keyframes gsku{from{transform:translateY(60px);opacity:.3}}@keyframes got{0%{transform:scale(.9)}45%{transform:scale(1.06)}100%{transform:none}}@keyframes gskr{0%{opacity:0;transform:scale(.94)}35%{opacity:1}100%{opacity:.8;transform:none}}@keyframes gsks{0%{transform:translate(-50%,-50%) rotate(var(--a)) translateX(40px) scale(.2);opacity:0}18%{opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--a)) translateX(var(--r)) rotate(120deg) scale(1);opacity:0}}@keyframes legs{0%,62%{transform:translateX(-120%)}100%{transform:translateX(260%)}}
@media(prefers-reduced-motion:no-preference){.gsk{animation:gskf .16s}.gsk-b{animation:gsku .26s cubic-bezier(.2,.9,.3,1)}.gsk.got .gsk-p img,.gsk.got .gsk-p>span{animation:got .5s cubic-bezier(.2,1.5,.4,1)}.gsk.got .ring{animation:gskr .7s ease-out}.gsk .sp{animation:gsks 1s cubic-bezier(.1,.7,.3,1) both}.gsi button.got,#bonuspage .avg button.got,#bonuspage .skins button.got{animation:got .45s cubic-bezier(.2,1.4,.4,1);box-shadow:0 0 0 2px var(--y),0 0 26px #ffd23f99;z-index:2}.gsi button.leg.pc::before,.gsk.leg .gsk-p::after{content:"";position:absolute;top:0;bottom:0;left:0;width:22%;z-index:1;background:linear-gradient(100deg,#fff0,#ffffff38,#fff0);animation:legs 4.6s ease-in-out infinite;pointer-events:none}.gsk.leg .gsk-p{overflow:hidden}.gsk.leg.got .gsk-p{overflow:visible}.gsk.leg.got .gsk-p::after{display:none}}

#bonuspage .coll{margin:10px 0;padding:10px 14px;border:1px solid #1e2333;background:var(--bg2);border-radius:12px;font-size:14px}#bonuspage .avlim{margin-top:6px}
#bonuspage .qprop{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#bonuspage .qprop input{flex:1 1 120px;min-width:0;font:inherit;padding:9px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);color:var(--ink)}#bonuspage .qprop .qmsg{flex-basis:100%;margin:4px 0 0}
"""

BONUS_BODY = f"""<h1>출석체크 · 코인 상점</h1><p class="lead">출석하고 오늘의 미션을 깨면 🪙 코인이 모여요(하루 🪙 5개쯤, 이번 주 도장판을 채우면 더). 코인으로 <b>아바타·칭호·스킨</b>을 모으고 이어하기·출석 보호권에 써요. <b>모든 게임은 코인 없이도 처음부터 끝까지 무료</b>예요.</p>
<p><a href="/profile">내 프로필·복구 코드 (다른 기기에서 이어 하기) →</a></p><div class="card" id="bonuspage"><p class="bst"></p><button type="button" class="bigck">📅 오늘 출석하기</button><h2>이번 주 도장판</h2><p class="muted">출석하면 1개, 미션 하나에 1개. 하루에 4개까지 찍혀요. 하루 빠져도 지워지지 않고, 월요일 0시에 새로 시작해요.</p><ol class="stamps"></ol><div class="wkb"></div>
<h2>🎯 오늘의 미션</h2><p class="muted">매일 0시(한국 시간)에 새 미션 3개로 바뀌어요. 하나 깰 때마다 🪙 1개, 셋 다 깨면 🪙 1개 더.</p><ul class="miss"></ul>
<h2>아바타 테두리</h2><p class="muted">이번 주 도장을 16개 모으면 한 주 완성이에요. 완성한 주가 쌓이면 테두리를 받아요. 코인으로는 살 수 없어요. 복구 코드를 만든 사람은 '최근 7일' 순위에서도 아바타에 둘러져요.</p><div class="frs"></div><p class="muted frn"></p>
<div class="newin" hidden></div>
<h2>첫 플레이 보너스</h2><p class="muted">아직 안 해 본 게임을 한 판 끝까지 하면 게임마다 🪙 1개(한 번씩).</p><div class="fps"></div>
<h2 id="deco">🎮 게임별 꾸미기</h2><p class="muted">캐릭터·배경·효과를 게임마다 바꿔요. 겉모습만 바뀌고 점수·능력·맞는 범위·난이도는 그대로예요. 한 번 사면 계속 내 것이에요.</p><div class="ssnl"></div><div class="gshops"></div>
<h2>💫 꼬리 효과</h2><p class="muted">@@TRAIL@@</p><div class="gsi trails"></div>
<h2>🎵 사운드 팩</h2><p class="muted">@@SOUND@@</p><div class="skins sounds"></div>
<h2>🎨 내 네온 색</h2><p class="muted">모든 게임에서 내 기본 캐릭터에 입힐 색이에요.</p><div class="skins colors"></div>
<h2>🧑 아바타 수집 <small class="avn"></small></h2><p class="muted">순위·게시판에서 별명 앞에 보이는 아바타예요. 사면 계속 내 것이고, 누르면 바로 바꿔 써요(프로필 별명이 있어야 해요). 🪐⚡ 는 업적을 먼저 달성해야 살 수 있어요.</p><div class="avshop"></div>
<h2>🗓️ 이달의 한정 아바타</h2><p class="muted">그 달에만 살 수 있어요. 한 번 사면 달이 바뀌어도 계속 내 것이에요.</p><div class="avg avlim"></div><p class="muted avnx" hidden></p><p class="coll"></p>
<h2>🏷️ 칭호</h2><p class="muted">프로필과 '최근 7일' 순위에서 별명 옆에 보여요. 하나만 달 수 있고 언제든 바꿀 수 있어요.</p><div class="skins titles"></div>
<h2>🖍️ 별명 색</h2><p class="muted">'최근 7일' 순위에서 내 별명이 이 색으로 빛나요(프로필이 있어야 보여요).</p><div class="skins ncols"></div>
<h2>🛡️ 편의 아이템</h2><p class="muted">출석을 하루 빼먹어도 보호권이 있으면 연속 출석이 이어져요(빠진 날 하루에 1개씩 자동 사용, 최대 {SHIELD_MAX}개 보관).</p><button type="button" class="shield"></button>
<h2>💡 밸런스 질문 제안</h2><p class="muted">🪙 {QPROP_PRICE}개로 밸런스게임 질문을 제안해요. 관리자가 골라서 채택하면 사이트에 올라가고, 칭호 「출제자」와 🪙 {QPROP_PRICE}개를 돌려받아요. 프로필이 있어야 하고 하루 1번이에요. 욕설·개인정보·광고는 바로 걸러져요.</p>
<div class="qprop"><input name="qa" maxlength="30" placeholder="A (예: 평생 여름)"> <b>vs</b> <input name="qb" maxlength="30" placeholder="B (예: 평생 겨울)"> <button type="button" class="share">🪙 {QPROP_PRICE} 제안하기</button><p class="qmsg muted"></p></div>
<h2>🏅 업적 보너스 코인</h2><p class="muted">한 번씩만 받아요.</p><ul class="list achs"></ul></div>
<h2>코인은 어디에 쓰나요?</h2><ul class="list"><li><b>아바타 30종</b>: 일반 🪙 3 · 희귀 🪙 8 · 전설 🪙 20. 전설 둘(🪐⚡)은 업적 달성이 먼저예요.</li><li><b>칭호</b>: 🪙 5~30. '개근상'은 누적 출석 30일, '수집왕'은 아바타 30종 완성, '출제자'는 질문 채택으로 무료.</li><li><b>이달의 한정 아바타</b> 🪙 12 · <b>게임 배경 테마</b> 🪙 10~20 · <b>꼬리 효과</b> 🪙 4~10 · <b>사운드 팩</b> 🪙 6 · <b>별명 색</b> 🪙 15 · <b>질문 제안</b> 🪙 {QPROP_PRICE}.</li><li><b>스킨</b>: 디자인·색을 🪙 2~50개로 사요.</li><li><b>이어하기</b>: 별빛 요격대는 🪙 1개, 통통 네온런은 🪙 3개로 죽은 곳 바로 앞에서 이어 달리기. 모두 한 판에 한 번만.</li><li><b>출석 보호권</b>: 🪙 {SHIELD_PRICE}개. 빼먹은 날 연속 출석을 지켜 줘요.</li><li>코인으로 사는 건 모두 <b>꾸미기와 편의</b>예요. 점수·능력·판정에는 아무 영향이 없어서 코인이 없어도 똑같이 1등 할 수 있어요.</li></ul>
<h2>출석 규칙</h2><ul class="list"><li>한국 시간 0시가 지나면 다시 출석할 수 있어요. 하루 1번, 🪙 1개. <b>7일 연속</b>이면 그날은 🪙 2개.</li><li><b>이번 주 도장판</b>: 월요일부터 일요일까지 도장 5개에 🪙 2개, 10개에 🪙 3개, 16개에 🪙 5개를 더 받아요. 하루 빠져도 모은 도장은 그대로예요.</li><li>코인은 최대 {BONUS_MAX_COINS}개까지 모여요. 하루 빠지면(보호권이 없으면) 연속 일수만 1일부터 다시 세요.</li><li>코인은 <b>돈으로 살 수 없고, 팔거나 현금·상품으로 바꾸거나 다른 사람에게 줄 수 없으며, 광고를 보거나 누르는 것과도 아무 관계가 없어요.</b> 출석·미션·업적·공유로만 생겨요.</li><li>기록(코인·산 물건)은 이 기기의 브라우저에 저장돼요. <a href="/profile">프로필 복구 코드</a>를 만들면 다른 폰·PC에서도 이어 써요. 코드 없이 브라우저 기록(사이트 데이터)을 지우면 처음부터예요.</li></ul>
<p><a class="btn" href="/games">게임하러 가기</a></p>"""

# 2026-12-24 A안(감독관): 소제목 앞 이모지는 빼고 보인다(내용·아바타 그림은 그대로).
BONUS_BODY = re.sub(r"(<h2[^>]*>)[^\w<가-힣]+\s", r"\1", BONUS_BODY)

# 가입 없는 프로필(2026-11-13 BK): 별명·아바타 + 복구 코드로 다른 기기에서 코인·스킨·출석·별명을 이어 쓴다. 개인정보 없음.
NICK_JS = re.sub(r"^export ", "", (HERE / "lib" / "nick.js").read_text(encoding="utf-8"), flags=re.M)
PROFILE_JS = NICK_JS + r"""
window.Profile=(function(){const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}};
// keepalive: 판이 끝나자마자 창을 닫아도 저장 요청은 끝까지 간다(12/24). 브라우저는 keepalive 본문이 64KB 를 넘으면 요청을 바로 거절하므로, 큰 저장(한글 3바이트로 쳐서 2만 자)은 보통 요청으로 보낸다(12/29)
const api=async b=>{const bd=JSON.stringify(b),r=await fetch('/api/profile',{method:'POST',credentials:'same-origin',keepalive:(b.a==='put'||b.a==='guest')&&bd.length<20000,headers:{'content-type':'application/json'},body:bd,signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(15000):undefined});let j={};try{j=await r.json()}catch(e){}j._s=r.status;return j};
const data=()=>{try{return JSON.parse(localStorage.getItem('nr_bonus')||'{}')}catch(e){return {}}};
// 에잇섬 기록(nr_bonus.isle) 합치기(2026-12-15 BK '데이터가 날아가면 망한다'): 경험치·1위·판 수는 큰 쪽, 꾸미기는 나중 것. 서버 profile.js mergeIsle 과 같은 규칙. 첫 물때 배지(ft, 12/21)는 한쪽에만 있어도 남음
const MI=(a,b)=>{const o=x=>x&&typeof x==='object'&&!Array.isArray(x);if(!o(a))return o(b)?b:undefined;if(!o(b))return a;const n=v=>+v||0,hi=n(b.xp)>n(a.xp)||(n(b.xp)===n(a.xp)&&n(b.t)>=n(a.t))?b:a,nw=n(b.t)>=n(a.t)?b:a,gk=Object.assign({},o(a.gk)?a.gk:{}),cl=Math.max(n(a.cl),n(b.cl)),bl=o(a.bl)||o(b.bl)?{}:null;if(bl)for(const c of['n','w','k'])bl[c]=[0,1,2].map(j=>Math.max(n(((a.bl||{})[c]||[])[j]),n(((b.bl||{})[c]||[])[j])));if(o(b.gk))for(const k in b.gk)gk[k]=Math.max(n(gk[k]),n(b.gk[k]));return Object.assign({},hi,{xp:Math.max(n(a.xp),n(b.xp)),lv:Math.max(n(a.lv),n(b.lv))||1,w:Math.max(n(a.w),n(b.w)),m:Math.max(n(a.m),n(b.m)),eq:Object.assign({},nw.eq||{}),t:Math.max(n(a.t),n(b.t))},a.ft||b.ft?{ft:1}:{},Object.keys(gk).length?{gk}:{},cl?{cl}:{},bl?{bl}:{})};
// 5락실 꾸러미 합치기(2026-12-25): 두 기기가 엇갈려 저장하면(409) 전에는 서버 것으로 통째로 덮어 그 사이 받은 코인·산 꾸미기·미션이 사라졌다.
// 세 갈래: L 이 기기, S 서버, B 마지막으로 서버와 맞춘 모습(nr_pbase). 산 것·업적은 이 기기에서 새로 얻은 것만 서버 것에 더하고(관리자가 뺀 것은 안 살아남), 코인·보호권은 이 기기에서 바뀐 만큼만 더한다. B 를 모르면 합집합·큰 쪽
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),same=(a,b)=>ST(a)===ST(b),ST=x=>isO(x)?'{'+Object.keys(x).filter(k=>x[k]!==undefined&&!(isO(x[k])&&!Object.keys(x[k]).length)).sort().map(k=>k+':'+ST(x[k])).join()+'}':JSON.stringify(x);
// 네온 듀얼 환불(12/26)을 두 기기가 서로 모르고 각각 받았으면 한 번 치를 뺀다(돌려준 표시 ach.nd<번호> 가 양쪽에 새로 생김)
const ND=(L,S,b)=>{const a=x=>isO(x.ach)?x.ach:{},l=a(L),s=a(S),p=a(b);return (typeof DBACK==='undefined'?[]:DBACK).reduce((t,d,i)=>t+(l['nd'+i]&&s['nd'+i]&&!p['nd'+i]?d[1]:0),0)};
// 쟁반 드리프트 맵 기록(nr_bonus.jb, 2026-12-29) 합치기: 맵마다 빠른 기록·큰 판 수. 서버 profile.js mergeJb 와 같은 규칙
const MJ=(a,b)=>{const ok=x=>isO(x)&&isO(x.c);if(!ok(a))return ok(b)?b:undefined;if(!ok(b))return a;const n=v=>+v||0,c=Object.assign({},a.c);for(const k in b.c){const p=c[k],q=b.c[k];if(!Array.isArray(q))continue;if(!Array.isArray(p)){c[k]=q;continue}c[k]=[Math.max(n(p[0]),n(q[0]))].concat((n(q[1])&&(!n(p[1])||n(q[1])<n(p[1]))?q:p).slice(1))}const dy={};for(const q of[a,b])if(isO(q.dy))for(const d in q.dy){const v=q.dy[d];if(Array.isArray(v)&&(!dy[d]||v[0]===dy[d][0]&&n(v[1])<n(dy[d][1])))dy[d]=v}const K=Object.keys(dy).sort();for(const d of K.slice(0,-40))delete dy[d];return Object.assign({v:1,c,top:Math.max(+a.top,+b.top)||0,dash:a.dash||b.dash?1:0},K.length?{dy,st:Math.max(n(a.st),n(b.st),K.length)}:{})};
// 빙글 탑 리본(nr_bonus.bg) 합치기: 받은 수·주는 큰 쪽, 날짜 도장은 합집합. 서버 profile.js mergeBg 와 같은 규칙
const MG=(a,b)=>{const ok=x=>x&&typeof x==='object'&&!Array.isArray(x);if(!ok(a))return ok(b)?b:undefined;if(!ok(b))return a;const n=v=>+v||0,d=Object.assign({},ok(a.d)?a.d:{}),e=ok(b.d)?b.d:{};for(const k in e)d[k]=Math.max(n(d[k]),n(e[k]));const o={};Object.keys(d).sort().slice(-21).forEach(k=>o[k]=d[k]);const W=x=>Array.isArray(x.w)?[...new Set(x.w.filter(v=>v>2e7&&v<1e8))].sort((p,q)=>p-q).slice(-104):[],a1=W(a),b1=W(b),cut=Math.max(a1.length>103?a1[0]:0,b1.length>103?b1[0]:0),A=a1.filter(v=>v>=cut),C=b1.filter(v=>v>=cut),w=[...new Set([...A,...C])].sort((p,q)=>p-q);return {n:Math.max(n(a.n)-A.length,n(b.n)-C.length)+w.length,wk:Math.max(n(a.wk),n(b.wk)),w:w.slice(-104),d:o}};
// 얼음! 인형가게 기록(nr_bonus.ds) 합치기: 별·점수는 큰 쪽, 숙제는 합집합, 시간은 빠른 쪽(규칙 번호가 다르면 새 규칙 것). 서버 profile.js mergeDs 와 같은 규칙
const MD=(a,b)=>{if(!isO(a))return isO(b)?b:undefined;if(!isO(b))return a;const n=v=>+v||0,T=v=>typeof v==='string'?v:'',O=v=>isO(v)?v:{},Z=(p,q,f)=>Array.from({length:Math.max(p.length,q.length)},(_,i)=>f(+(p[i]||0),+(q[i]||0))).join(''),d=Object.assign({},O(a.d)),e=O(b.d),D={};for(const k in e)d[k]=Math.max(n(d[k]),n(e[k]));Object.keys(d).sort().slice(-14).forEach(k=>D[k]=d[k]);
 const va=n(a.v)||1,vb=n(b.v)||1,R=Object.assign({},O((va>=vb?a:b).b)),q=va===vb?O(b.b):{};for(const k in q)if(!R[k]||q[k]<R[k])R[k]=q[k];return {v:Math.max(va,vb),s:Z(T(a.s),T(b.s),Math.max),x:Math.max(n(a.x),n(b.x)),h:Z(T(a.h),T(b.h),(p,q)=>p|q),d:D,b:R}};
// 이번 주 도장판(nr_bonus.wk) 합치기: 같은 주면 도장은 합집합, 받은 단계는 큰 쪽. 다른 주면 새 주. 완성한 주(f)는 언제나 합집합. 서버 profile.js mergeWk 와 같은 규칙
const MW=(a,b)=>{if(!isO(a))return isO(b)?b:undefined;if(!isO(b))return a;const n=v=>+v||0,F=x=>Array.isArray(x.f)?x.f:[],D=x=>Array.isArray(x.d)?x.d:[],f=[...new Set([...F(a),...F(b)])].sort((p,q)=>p-q).slice(-104),h=n(b.w)>n(a.w)?b:a,o=h===a?b:a;
 return n(a.w)===n(b.w)?{w:n(a.w),d:[0,1,2,3,4,5,6].map(i=>(n(D(a)[i])|n(D(b)[i]))&15),r:Math.max(n(a.r),n(b.r)),f}:{w:n(h.w),d:[0,1,2,3,4,5,6].map(i=>n(D(h)[i])&15),r:n(h.r),f}};
// 두 기기가 같은 보상(출석·미션·첫 플레이·업적·도장 단계)을 따로 받았으면 겹친 몫을 한 번 뺀다(12/28 버그 찾기 'common'). 두 쪽이 실제로 늘어난 만큼까지만 뺀다: 가득 차서 못 받았거나 이미 쓴 코인을 빼앗지 않게
const WD=(L,S,B)=>{const N=v=>+v||0,O=v=>isO(v)?v:{},l=O(L.wk),s=O(S.wk),b=O(B.wk),la=O(L.ach),sa=O(S.ach),ba=O(B.ach),lm=O(L.mis),sm=O(S.mis),bm=O(B.mis);let c=0;
 if(L.last&&L.last===S.last&&L.last!==B.last)c+=N(L.streak)%7===0&&N(S.streak)%7===0?2:1;
 if(lm.d&&lm.d===sm.d)for(const k in O(lm.got))if(O(sm.got)[k]&&!(bm.d===lm.d&&O(bm.got)[k]))c++;
 for(const k in la)if(sa[k]&&!ba[k]&&!/^nd\d/.test(k))c+=typeof ACH!=='undefined'&&ACH[k]?ACH[k][1]:k[0]==='f'?1:0;
 if(l.w&&l.w===s.w&&typeof WKT!=='undefined'){const r0=b.w===l.w?N(b.r):0;c+=WKT.slice(r0,Math.max(r0,Math.min(N(l.r),N(s.r)))).reduce((a,x)=>a+x[1],0)}
 const nd=ND(L,S,B);return Math.max(0,Math.min(c,N(L.coins)-N(B.coins)-nd,N(S.coins)-N(B.coins)-nd))};
const MB=(L,S,B)=>{L=isO(L)?L:{};S=isO(S)?S:{};const N=v=>+v||0,b=isO(B)?B:null,o=Object.assign({},S);
 for(const k of Object.keys(L)){const l=L[k],s=S[k],p=b?b[k]:undefined;if(k==='isle'||k==='tb'||k==='bg'||k==='ds'||k==='wk'||k==='jb'||k==='days'||k==='streak'||k==='last'||(same(l,s)&&!(b&&(k==='coins'||k==='shield'))))continue;
  if(k==='coins')o[k]=b?Math.max(0,Math.min(199,N(s)+N(l)-N(p)-ND(L,S,b)-WD(L,S,b))):Math.max(N(l),N(s));
  else if(k==='shield')o[k]=b?Math.max(0,Math.min(2,N(s)+N(l)-N(p))):Math.max(N(l),N(s));
  else if(k==='mis'&&isO(l)){if(!isO(s)||String(l.d||'')>String(s.d||''))o[k]=l;else if(l.d===s.d){const m=o[k]=Object.assign({},s);for(const i in l)m[i]=isO(l[i])?Object.assign({},s[i],l[i]):typeof l[i]==='number'?Math.max(N(s[i]),l[i]):s[i]===undefined?l[i]:s[i]}}
  else if(isO(l)){const m=o[k]=Object.assign({},s),q=isO(p)?p:{};for(const i in l)if(!same(l[i],q[i])&&(b||m[i]===undefined))m[i]=l[i]}
  else if(b?!same(l,p):s===undefined)o[k]=l}
 // 환불을 더해 상한 199를 넘으면, 이 기기에서 새로 받은 환불을 넘는 만큼 물러 다음에 다시 받게 한다(표시만 남고 코인이 사라지지 않게)
 if(b&&isO(o.ach)&&typeof DBACK!=='undefined'){let c=N(S.coins)+N(L.coins)-N(b.coins)-ND(L,S,b)-WD(L,S,b);const la=isO(L.ach)?L.ach:{},sa=isO(S.ach)?S.ach:{},ba=isO(b.ach)?b.ach:{};if(c>199){DBACK.forEach((d,i)=>{const n='nd'+i;if(c>199&&la[n]&&!sa[n]&&!ba[n]){delete o.ach[n];c-=d[1]}});o.coins=Math.max(0,Math.min(199,c))}}
 const ll=String(L.last||''),sl=String(S.last||'');if(L.days!==undefined||S.days!==undefined)o.days=Math.max(N(L.days),N(S.days));if(ll>=sl&&ll){o.last=L.last;o.streak=ll===sl?Math.max(N(L.streak),N(S.streak)):N(L.streak)}
 const mi=MI(L.isle,S.isle);if(mi)o.isle=mi;const mg=MG(L.bg,S.bg);if(mg)o.bg=mg;const md=MD(L.ds,S.ds);if(md)o.ds=md;const mw=MW(L.wk,S.wk);if(mw)o.wk=mw;if(L.tb){const x={tb:S.tb};TBA(L.tb,x);if(x.tb)o.tb=x.tb}const jb=MJ(L.jb,S.jb);if(jb)o.jb=jb;return o};
const J=k=>{try{return JSON.parse(LS(k)||'null')}catch(e){return null}};
// 보냈지만 답을 아직(또는 끝내) 못 받은 모습들(nr_ppend, 16개까지). 저장마다 짧은 이름(sid)을 붙이고 서버는 받아 적은 이름을 q 에 남긴다
// → 서버 것이 어느 모습까지 담고 있는지 알 수 있어서, 답이 끊긴 저장의 코인이 두 번 더해지거나 두 번 빠지지 않는다
const noq=x=>{const o=Object.assign({},x);delete o.q;return o};
const baseOf=S=>{const w=J('nr_ppend'),W=Array.isArray(w)?w:[],q=Array.isArray(S.q)?S.q:[];for(let i=q.length;i--;){const m=W.find(x=>x&&x.i===q[i]);if(m)return m.d}
 const z=LS('nr_psent');if(z){try{return JSON.parse(z.slice(z.indexOf('|')+1)||'{}')}catch(e){}}return J('nr_pbase')};   // nr_psent 먼저: 옛 화면(12/24 이전)을 연 탭은 nr_pbase 를 안 고친다
const put=(c,n)=>{const d=data(),i=(Date.now().toString(36)+Math.random().toString(36).slice(2)).slice(-6)+Math.random().toString(36).slice(2,6),w=J('nr_ppend');const l=(Array.isArray(w)?w:[]).concat({i,d});if(l.length>16)l.splice(1,1);/* 가장 오래된 것은 남긴다 */LS('nr_ppend',JSON.stringify(l));return {a:'put',code:c,nick:n,data:d,sid:i,rev:+LS('nr_prev')||0}};
let t=0,tries=0,agn=0,chain=Promise.resolve();
// 농장 게임 사본(nr_bonus.tb) 합치기(2026-12-25 시험관): 더 나아간 쪽, 24일판이 8일판을 늘 이기고 8일판은 o 칸에. 서버 profile.js mergeTb 와 같은 규칙. 다른 농장(gid)이 밀려나면 그 사본은 이 기기 tb_keep_ 칸에 남긴다
const TBT=c=>{let h=5381;for(const x of String(c))h=(Math.imul(h,33)^x.charCodeAt(0))>>>0;return h.toString(36)},TBC=c=>TBT(String(c).toUpperCase().replace(/[^A-Z0-9]/g,'')),TBG=x=>{try{return JSON.parse(x.s).gid||''}catch(e){return ''}},TBK=x=>LS('tb_keep_'+TBT(x.s),JSON.stringify(x));
const MT=(a,b)=>{const ok=x=>x&&typeof x==='object'&&typeof x.s==='string';if(!ok(a))return ok(b)?b:undefined;if(!ok(b))return a;const n=v=>+v||0,nw=(x,y)=>!x?y:!y?x:n(y.p)>n(x.p)||(n(y.p)===n(x.p)&&n(y.t)>=n(x.t))?y:x,m=n(a.v)!==n(b.v)?(n(a.v)>n(b.v)?a:b):nw(a,b);if(n(m.v)<2)return m;const od=x=>n(x.v)<2?{p:x.p,t:x.t,s:x.s}:x.o,o=nw(od(a),od(b)),r={v:m.v,p:m.p,t:m.t,s:m.s};if(o)r.o=o;return r};
// 다른 사람 코드로 바꿔 불러올 때: 이 기기 농장 저장에 먼저 주인을 적고(tb_own, 게임이 열릴 때 따로 치움), 앞사람 사본은 남겨 두고 꾸러미에서 뺀다
const JBO=(c,f)=>{try{const D=JSON.parse(LS('jb_rec3')||'null');if(c&&D&&D.c&&(f||!D.o)){D.o=TBC(c);LS('jb_rec3',JSON.stringify(D))}}catch(e){}},TBM=c=>{JBO(c);if(c&&!LS('tb_own')&&(LS('tb_save_v2')||LS('tb_bak_v2')||LS('tb_save_v1')||LS('tb_bak_v1')))LS('tb_own',TBC(c))},TBO=(pv,c)=>{TBM(pv);const m=LS('tb_own');if(!((pv&&TBC(pv)!==TBC(c))||(m&&m!==TBC(c))))return;const d=data();if(d.tb){if(typeof d.tb.s==='string')TBK(d.tb);delete d.tb;LS('nr_bonus',JSON.stringify(d))}};
const TBA=(l,S)=>{const g=l&&S.tb?TBG(l):'',h=g?TBG(S.tb):'';if(g&&h&&g!==h){if(typeof l.s==='string')TBK(l);return false}/* 이 기기 농장과 서버 농장이 서로 다른 농장이면 서버 것을 따르고 이 기기 것은 남겨 둔다(남의 코드를 불러와도 그 사람 서버 기록을 덮지 않음) */const m=MT(l,S.tb);if(!m)return false;if(l&&S.tb&&l.s!==S.tb.s&&TBG(l)!==TBG(S.tb))TBK(m.s===l.s?S.tb:l);const up=!S.tb||m.s!==S.tb.s||(!!m.o&&!S.tb.o);S.tb=m;return up};
// 서버와 주고받는 일은 한 번에 하나만(12/25 감독관: 저장이 도는 중에 다른 사람 코드로 바꾸면 기록이 섞이던 것). 다른 탭과도 순서를 지키게 navigator.locks, 없는 브라우저는 이 창 안에서만
const line=fn=>{const L=typeof navigator!=='undefined'&&navigator.locks;if(!L||typeof AbortController==='undefined'){const p=chain.then(fn,fn);chain=p.catch(()=>{});return p}
 let on=0;const a=new AbortController(),k=setTimeout(()=>a.abort(),40000);return L.request('nr-prof',{signal:a.signal},()=>{on=1;clearTimeout(k);return fn()}).catch(e=>{if(on)throw e;return fn()})};
const NET={error:'net',msg:'인터넷 연결을 확인하고 다시 해 주세요.'},job=fn=>line(fn).catch(()=>Object.assign({},NET));
// 기록 보호(12/24 BK '기록을 최우선으로'): 저장이 실패하면 조금 뒤 다시(5·20·60·180초). 서버에 줄이 없어졌다고 코드를 버리지 않고 같은 코드로 다시 세운다(heal)
const again=()=>{if(tries<4)P.sync([5000,20000,60000,180000][tries++])};
const sent=sig=>{LS('nr_psent',sig);LS('nr_pbase',sig.slice(sig.indexOf('|')+1)||'{}');LS('nr_ppend',null)};
const KEYS=['nr_pcode','nr_prev','nr_psent','nr_pgone','nr_pbase','nr_ppend'],drop=keep=>KEYS.forEach(k=>{if(!keep||!/base|pend/.test(k))LS(k,null)}),fmt=c=>{const x=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return x.slice(0,4)+'-'+x.slice(4,8)+'-'+x.slice(8)};
const bye=async()=>{LS('nr_bye','1');try{const j=await api({a:'bye'});if(j.ok)LS('nr_bye',null)}catch(e){}};
// 다른 기기에서 지운 프로필(deleted)·관리자가 새 코드를 준 프로필(moved). 이 기기의 기록이 마지막 한 벌일 수 있으니 말없이 버리지 않고 프로필 페이지에서 되살릴지 묻는다
const gone=j=>{if(j.error==='deleted'&&j.back){if(!LS('nr_pgone')&&window.Bonus&&location.pathname!=='/profile')Bonus.toast('다른 기기에서 지운 프로필이에요. 프로필 페이지에서 되살릴 수 있어요');LS('nr_pgone',JSON.stringify(j.back))}
 else if(j.error==='deleted'||j.error==='moved'){LS('nr_pown',j.to?'to:'+j.to:LS('nr_pcode'));TBM(LS('nr_pcode'));drop(!!j.to);bye();if(window.Bonus)Bonus.toast(j.msg)}else return false;P.render();return true};
// 돌려주는 값: again 다시 세움 · gone · fail(조금 뒤 다시. 0.5초마다 되풀이하지 않게)
const lost=async()=>{const n=P.nick(),c=P.code();if(!n||!c)return 'off';const raw=LS('nr_bonus')||'',j=await api({a:'heal',code:c,nick:n,data:data()});if(P.code()!==c)return 'off';if(j.rev){if(j.healed){LS('nr_nick',j.nick);LS('nr_prev',String(j.rev));sent(j.nick+'|'+raw);P.render()}else P.adopt(j);return 'again'}return gone(j)?'gone':'fail'};
// 저장 한 번(줄 안에서만 부른다). 코드·별명·보낸 모습을 한 덩어리로 묶고, 답은 그 코드가 아직 이 기기의 코드일 때만 받아 적는다. ok 저장됨 · again 합쳤으니 한 번 더 · gone 서버에 없음 · off 코드 없음 · fail
const send=async()=>{const c=P.code(),n=P.nick();if(!c)return 'off';if(!n||LS('nr_pgone')){const j=await api({a:'get',code:c});if(P.code()!==c)return 'off';if(j.data){P.adopt(j);if(P.nick())return 'again';clearTimeout(t);t=0;return 'bad'}return gone(j)?'gone':'fail'}   /* 별명만 없어졌거나, 지운 프로필을 다른 기기가 되살렸을 수 있음 */
 const sig=n+'|'+(LS('nr_bonus')||'');if(sig===LS('nr_psent'))return 'ok';
 const j=await api(put(c,n));if(P.code()!==c)return 'off';
 if(j.rev&&!j.data){LS('nr_prev',String(j.rev));sent(sig);return 'ok'}
 if(j._s===409&&j.data){P.adopt(j);if(j.taken&&window.Bonus)Bonus.toast('이미 누가 쓰는 별명이라 예전 별명으로 돌아갔어요');return 'again'}
 if(j.error==='nocode')return lost();
 return gone(j)?'gone':j._s>=500||j._s===429?'fail':'bad'};
// 다 올리고, 서버에 정말 있는지 다시 물어본다(코드를 지우거나 다른 코드로 바꾸기 전)
const flush=async()=>{for(let i=0;;i++){const r=await send();if(r==='ok'||r==='off')break;if(r!=='again'||i>3)return r==='gone'?r:'fail'}
 const c=P.code();if(!c)return 'gone';const j=await api({a:'get',code:c});if(j.data){if(!(j.rev<(+LS('nr_prev')||0)))return 'ok';P.adopt(j);for(let i=0;i<4;i++){const r=await send();if(r!=='again')return r==='ok'?r:'fail'}return 'fail'}if(j.error==='nocode'){const r=await lost();return r==='gone'?r:P.saved()?'ok':'fail'}return gone(j)?'gone':'fail'};
const GONE={error:'gone',msg:'이 기기의 기록은 지금 서버에 없어요(지운 프로필이거나 복구 코드가 새로 나왔어요). 계속하면 이 기기의 기록이 완전히 사라져요.'};
const leave=async force=>{if(!P.code())return null;const r=await flush().catch(()=>'fail');return r==='ok'||(r==='gone'&&force)?null:r==='gone'?Object.assign({},GONE):{error:'save',msg:'지금 기록을 서버에 저장하지 못해서 그대로 두었어요. 인터넷을 확인하고 다시 해 주세요.'}};
// 이 기기 기록의 주인(nr_pown): 프로필을 지우거나 코드가 새로 나온 뒤에도 이 기기에 남은 기록이 누구 것인지. 다른 사람 코드를 불러오면 섞지 않고 비운다(비우기 전에 묻는다). 'to:…' = 새로 나온 코드의 프로필(id)과 같은 사람
const has=()=>{const d=data();return !!(d.isle&&+d.isle.xp>0||+d.coins>0||d.own&&Object.keys(d.own).length||isO(d.jb)&&isO(d.jb.c)&&Object.keys(d.jb.c).length||isO(d.ds)&&(+d.ds.s>0||isO(d.ds.d)&&Object.keys(d.ds.d).length))};
const orphan=(c,id)=>{const o=LS('nr_pown');return !P.code()&&!!o&&o!==c&&o!=='to:'+id&&has()};
const own=(c,id)=>{const o=LS('nr_pown')||LS('nr_pcode'),me=!!id&&o==='to:'+id;if(me){LS('tb_own',TBC(c));JBO(c,1)}TBO(LS('nr_pcode')||(me?null:o),c);if(o!==c){drop(me);if(o&&!me){LS('nr_bonus','{}');dsMark(o)}}LS('nr_pown',null);LS('nr_pgone',null);LS('nr_pcode',c)};
// 인형가게의 옛 별(ds_stars·ds_dstar)을 아직 프로필로 안 옮긴 기기에서 코드가 바뀌면 그 별이 누구 것인지 적어 둔다
const dsMark=c=>{if(c&&(LS('ds_stars')||LS('ds_dstar'))&&!LS('ds_moved')&&!LS('ds_own'))LS('ds_own',c)};
const swap=(a,code,force)=>job(async()=>{clearTimeout(t);t=0;const c=fmt(code);if(P.code()!==c){const e=await leave(force);if(e){P.sync();return e}}const j=await api({a,code:c});if(!j.data){P.sync();return j}if(!force&&orphan(c,j.id)){await bye();return Object.assign({},GONE)}/* get 이 심은 그 사람 쿠키를 지운다. 안 그러면 취소 뒤 새로 만들 때 그 프로필에 붙는다 */own(c,j.id);P.adopt(j);return j});
// 프로필이 없는 사람: 에잇섬 기록을 서버가 주는 쿠키에도 한 벌(사파리는 7일 안 오면 localStorage 를 지움)
let gsent='';const guest=async()=>{if(P.code())return;const i=data().isle;if(!i||!(+i.xp>0))return;const g=JSON.stringify(i);if(g===gsent)return;gsent=g;try{await api({a:'guest',isle:i})}catch(e){gsent=''}};
const P={code:()=>LS('nr_pcode'),nick:()=>{const n=LS('nr_nick');return profileNickOk(n)?n:null},
 setNick(av,name){const n=av+' '+name;if(!profileNickOk(n))return false;LS('nr_nick',n);P.sync(0);return true},
 // 서버 rev 가 이 기기가 받은 것보다 낮으면 서버가 옛 백업으로 되돌려졌거나 다시 세워진 것: 맞춘 기준을 버리고 합집합·큰 쪽으로 합친다(덮지 않음. 그새 다른 기기가 산 것도 남게)
 adopt(j){let up=false;LS('nr_pgone',null);if(j.rev&&j.rev<(+LS('nr_prev')||0))['nr_psent','nr_pbase','nr_ppend'].forEach(k=>LS(k,null));if(j.data){const S=noq(j.data),m=noq(MB(data(),S,baseOf(j.data)));up=!same(m,S);LS('nr_pbase',JSON.stringify(S));LS('nr_ppend',null);LS('nr_bonus',JSON.stringify(m))}if(j.nick)LS('nr_nick',j.nick);if(j.rev)LS('nr_prev',String(j.rev));if(j.data&&j.nick)LS('nr_psent',up?null:j.nick+'|'+(LS('nr_bonus')||''));if(up)P.sync(2000);if(window.Bonus)Bonus.render();P.render()},mergeIsle:MI,mergeAll:MB,mergeJb:MJ,mergeTb:MT,tbTag:TBC,
 // 새로 만들기. 이 브라우저의 쿠키에 살아 있는 프로필이 있으면 서버가 그것을 돌려준다(have) → 새로 만들지 않고 이어 쓴다(back:true)
 create(){if(!P.nick())return Promise.resolve({error:'nick'});clearTimeout(t);t=0;return job(async()=>{if(P.code()){P.sync(0);return {code:P.code(),nick:P.nick()}}if(LS('nr_bye')||LS('nr_pown')){await bye();if(LS('nr_bye'))return Object.assign({},NET)}const n=P.nick(),raw=LS('nr_bonus')||'',j=await api({a:'new',v:2,nick:n,data:data()});if(j.code){drop();LS('nr_pown',null);LS('nr_pcode',j.code);if(window.Bonus)setTimeout(()=>Bonus.ach('prof'),0);if(!j.have){LS('nr_prev',String(j.rev));sent(n+'|'+raw)}if(j.data)P.adopt(j);if(j.have)j.back=true}P.render();dispatchEvent(new Event('profile-saved'));return j})},
 // 다른 코드로 바꾸기: 지금 기록을 서버에 올린 것을 확인한 뒤에만. error 'gone' 이면 이 기기의 기록이 마지막 한 벌이니 사람에게 묻고 force 로 다시 부른다
 load(code,force){return swap('get',code,force)},
 undel(code,force){return swap('undel',code,force)},
 del(){return job(async()=>{const c=P.code();if(!c)return {};clearTimeout(t);t=0;const j=await api({a:'del',code:c});if(j.ok||/^(nocode|deleted|moved)$/.test(j.error)){TBM(c);drop();LS('nr_pown',c)}P.render();return j})},
 // 이 기기에서 코드 지우기: 서버에 다 올린 것을 확인한 뒤, 다음 사람과 섞이지 않게 이 기기의 기록까지 비운다
 forget(force){return job(async()=>{clearTimeout(t);t=0;const e=await leave(force);if(e){P.sync();return e}clearTimeout(t);t=0;TBM(P.code());dsMark(P.code());drop();['nr_pown','nr_nick','isleProg','isleProgBak','isleDuelHist','isleTag'].forEach(k=>LS(k,null));LS('nr_bonus','{}');await bye();if(window.Bonus)Bonus.render();P.render();return {ok:true}})},
 gone(){return P.code()?J('nr_pgone'):null},
 saved(){return !!P.code()&&!!P.nick()&&P.nick()+'|'+(LS('nr_bonus')||'')===LS('nr_psent')},
 sync(ms){clearTimeout(t);t=setTimeout(()=>{t=0;line(async()=>{if(!P.code())return guest();const r=await send();if(r==='ok')tries=0;else if(r==='fail')again();else if(r==='again'){if(++agn>5){agn=0;again()}else P.sync(500)}if(r!=='again')agn=0}).catch(again).then(()=>dispatchEvent(new Event('profile-saved')))},ms===undefined?1500:ms)},
 // 코드가 없을 때: 이 브라우저에 서버가 둔 쿠키가 있으면 프로필(또는 프로필 없는 사람의 에잇섬 기록)을 되살린다. 에잇섬·프로필·출석·게시판 페이지에서 방문마다 한 번만 묻는다
 back(){if(P.code()||!/^\/(games\/eightsome|profile|bonus|board)/.test(location.pathname))return;try{if(sessionStorage.getItem('nr_ck'))return;sessionStorage.setItem('nr_ck','1')}catch(e){}
  return job(async()=>{if(P.code())return;if(LS('nr_bye'))return bye();const j=await api({a:'ck'});if(P.code())return;if(j.code&&j.data){if(orphan(j.code,''))return;own(j.code);P.adopt(j);if(window.Bonus)Bonus.toast('저장해 둔 기록을 되살렸어요 · '+j.nick)}
   else if(j.isle){const d=data(),m=MI(d.isle,j.isle);if(m&&(!d.isle||(+m.xp||0)>(+d.isle.xp||0))){d.isle=m;LS('nr_bonus',JSON.stringify(d));if(window.Bonus)Bonus.toast('에잇섬 기록을 되살렸어요')}}})},
 pull(){if(!P.code())return P.back();let l=0;try{l=+sessionStorage.getItem('nr_pget')||0}catch(e){}if(Date.now()-l<6e5)return;try{sessionStorage.setItem('nr_pget',String(Date.now()))}catch(e){}
  return job(async()=>{const c=P.code();if(!c)return;const j=await api({a:'get',code:c});if(P.code()!==c)return;if(j.rev&&(j.rev!==(+LS('nr_prev')||0)||LS('nr_pgone')))P.adopt(j);else if(j.error==='nocode')await lost();else if(gone(j)){}else if(j.rev)P.sync(3000)})},
 render(){const n=P.nick();document.querySelectorAll('a.me').forEach(a=>{a.classList.toggle('new',!n);{const i=a.querySelector('i');const fr=n&&window.Bonus&&Bonus.frame?Bonus.frame():0;i.className=fr?'fr fr'+fr:'';if(n)i.textContent=n.split(' ')[0];else if(!i.querySelector('svg'))i.innerHTML=PERSON_SVG}a.querySelector('b').textContent=n?n.slice(n.indexOf(' ')+1):'프로필 만들기'});
  document.querySelectorAll('.mkp').forEach(e=>e.hidden=!!n);const pg=document.getElementById('profpage');if(pg&&P.page)P.page(pg)}};
P.render();
addEventListener('bonus-save',()=>P.sync());
addEventListener('pagehide',()=>{if(t){clearTimeout(t);t=0;const c=P.code(),n=P.nick();if(c&&n){if(!LS('nr_pgone')&&n+'|'+(LS('nr_bonus')||'')!==LS('nr_psent'))api(put(c,n)).catch(()=>{})}else if(!c)guest()}});
addEventListener('online',()=>{tries=0;P.sync(500)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&t)P.sync(0)});/* 아이폰은 앱 전환 때 pagehide 가 안 온다 */
document.addEventListener('DOMContentLoaded',()=>{P.pull();P.render()});
return P})();
"""
PROFILE_JS = PROFILE_JS.replace("PERSON_SVG", json.dumps(UI_ICON["person"]))  # 프로필 없을 때 머리띠 사람 아이콘(이모지 대신)

# 관리자 페이지(/admin, 링크 없음·noindex). 비밀번호는 Cloudflare 비밀 변수 ADMIN_KEY, 이 브라우저 탭에만 잠깐 보관.
# 2026-11-14 BK: 아이템을 '사이트 공통 상점'과 '게임별 상점'으로 나눠 지급·장착, 묶음마다 전부 체크. 첫 화면 요약 추가.
ADMIN_BODY = """<h1>🔧 관리자</h1><p class="lead">프로필을 찾아 코인·아이템을 주고(상점별로 묶여 있어요), 테스터 지정·순위 제외·복구 코드 재발급을 해요. 바꾼 내용은 그 기기에서 사이트를 <b>새 탭으로 열거나 10분 뒤</b> 적용돼요.</p>
<div class="card adm"><label>관리자 비밀번호 <input type="password" id="ak" autocomplete="off"></label> <button class="share" type="button" id="aout">🔒 이 탭에서 비밀번호 지우기</button>
<div id="ast" class="ast"></div>
<form id="af"><input id="aq" placeholder="별명 일부 또는 복구 코드" maxlength="20"> <button class="share" type="submit">찾기</button> <button class="share" type="button" id="atst">🧪 테스터 모두 보기</button></form><p id="am" class="muted"></p><div id="al"></div></div>
<div class="card"><h2>📈 순 방문자 수</h2><p class="muted">같은 IP는 하루 1명으로 세요(봇 제외, 원본 IP 저장 안 함). 7일·30일은 날마다 센 순 방문자를 더한 값이에요(이틀 온 사람은 2명).</p><div id="avs" class="ast"></div><div id="avd" class="avd"></div></div>
<div class="card"><h2>🪜 끊어진 하늘 첫 길 (시작한 날 묶음)</h2><p class="muted">새 캐릭터를 시작한 날·들어온 경로별로, 그 사람들이 어느 단계까지 갔는지(숫자만). start 시작 · kill 첫 처치 · quest 첫 의뢰 받음 · qdone 첫 의뢰 끝냄 · tut 첫 안내 끝 · lv5 · boss 1장 보스 · ret 다음 날 이후 다시 옴 · lv10·lv20 · c2~c7 그 장에 닿음 · clear 7장 끝 · ret3·ret7 3일·7일 뒤 다시 옴(2026-12-07 추가). 2026-12-06부터.</p><button class="share" type="button" id="afun">불러오기</button><div id="afut" class="agt"></div><p class="muted">프레임(한 판에 한 번, 3분 넘게 한 판만): 기기 m 휴대폰 · d 컴퓨터, all 평균 · low 1% 최저 · boss 보스전 평균. 구간 lt30 30 미만 · 30 30~44 · 45 45~54 · 55 55 이상. 2026-12-07부터.</p><div id="afup" class="agt"></div></div>
<div class="card"><h2>📱 에잇섬 기기별 속도</h2><p class="muted">한 판에 한 번, 숫자 구간만(사람을 알아볼 값 없음). 기기 m 휴대폰 · d 컴퓨터. 급: 휴대폰 lo2 메모리 2GB 이하 · lo4 4GB 이하 또는 코어 4개 이하 · mid 중급 · hi 8GB+8코어 · unk 모름(아이폰 등) / 컴퓨터 old 옛 내장그래픽 · light 가벼운 섬 · norm. 맵 i 섬 · t 소금장터 · d 결투장 · w 밀물전. 처치 표는 같은 맵·같은 상대로 휴대폰과 컴퓨터가 모두 100판 넘게 모인 뒤에 견주기(적으면 우연히 벌어짐). 끝 r 결과 화면까지 · q 판 중간에 나감. 구간 lt20 20 미만 · 20 20~29 · 30 30~44 · 45 45~54 · 55 55 이상(평균 / 느린 1%). 화질 a 자동 · m 직접 고름 · u 최상 + 단계 0(높음)~4(가장 낮음) + c 30fps 고정. 최근 날짜를 모두 더한 숫자. 2026-12-22부터.</p><button class="share" type="button" id="aipf">불러오기</button><div id="aipt" class="agt"></div><div id="aipq" class="agt"></div></div>
<div class="card"><h2>🧭 들어온 경로 (유입 시험)</h2><p class="muted">같은 사람·같은 항목은 하루 1번. <b>r:</b> 어디서 왔나(yt 유튜브·search 검색·sns·direct 주소 직접·other), <b>s:</b> 링크 꼬리표(?s=), <b>c:</b> 홈에 넣은 쇼츠 도전 코드(12/26에 칸을 뺌, 옛 숫자만), <b>p:</b> 처음 들어온 페이지 갈래(home 홈·games 게임·q 투표·guide 공략·en 영어판·etc), <b>a:</b> 어떤 앱으로 열었나(yt 유튜브 앱·kakao 카톡·naver 네이버 앱·insta·fb·inapp 기타 앱·mobile 휴대폰 브라우저·pc 컴퓨터, 2026-12-09부터). 최근 21일.</p><button class="share" type="button" id="asrc">불러오기</button><div id="asrs" class="ast"></div><div id="asrt" class="agt"></div></div>
<div class="card"><h2>🎮 게임별 이용자</h2><p class="muted">게임마다 따로 세요. <b>이용자</b> = 그 게임을 연 사람(같은 IP 하루 1명), <b>플레이</b> = 한 판 이상 끝낸 사람, <b>판 수</b> = 끝낸 판 합계(한 사람 하루 300판까지). 7일·30일·전체는 날마다 센 숫자를 더한 값이고, 관리자 기기와 봇은 빼요. 게임 이름을 누르면 날짜별 기록이 나와요.</p><p class="re" id="agp"><button class="share" type="button" data-p="0" style="font-weight:800">오늘</button> <button class="share" type="button" data-p="1">어제</button> <button class="share" type="button" data-p="7">최근 7일</button> <button class="share" type="button" data-p="30">최근 30일</button> <button class="share" type="button" data-p="-1">전체</button> <span id="agsince" class="muted"></span></p><div class="agt"><table id="agtab"></table></div><div id="agday"></div></div>
<div class="card"><h2>🪪 아이디별 게임 기록</h2><p class="muted">프로필(별명)을 만든 사람만 남아요. 날마다 게임별 판 수·최고 점수를 지우지 않고 쌓아요(프로필 없는 사람은 위 숫자로만). 별명을 누르면 그 사람의 날짜별 기록이 나와요.</p><p class="re"><select id="apg"><option value="">전체 게임</option></select> <select id="apd"><option value="7">최근 7일</option><option value="30" selected>최근 30일</option><option value="0">전체</option></select> <button class="share" type="button" id="apgo">불러오기</button></p><div class="agt"><table id="aptab"></table></div><div id="apday"></div></div>
<div class="card"><h2>👥 별명 목록</h2><p class="muted">최근 사용 순. 별명을 누르면 위에서 바로 관리할 수 있어요. 복구 코드 원본은 보안상 저장하지 않아요. 잃어버린 사람에게는 '새 복구 코드 발급'을 눌러 새 코드를 주세요.</p><button class="share" type="button" id="alst">불러오기</button> <span id="atot" class="muted"></span><ol id="aplist" class="list"></ol><button class="share" type="button" id="amore" hidden>더 보기</button></div>
<div class="card"><h2>최근 관리자 작업</h2><button class="share" type="button" id="alog">불러오기</button><ol id="alist" class="list"></ol></div>"""
ADMIN_CSS = """#alist small{word-break:break-all}.adm label{display:inline-block;margin-bottom:10px}.adm input{font:inherit;padding:8px 10px;border-radius:9px;border:2px solid #ffffff33;background:#0b0620;color:#fff;max-width:100%}
.ap{border:2px solid #ffffff22;border-radius:12px;padding:12px;margin:10px 0}.ap h3{margin:0 0 6px}.ap .row{margin:8px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ap .own{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.ap .own label{display:inline-flex;gap:4px;margin:0;padding:4px 8px;border:1px solid #ffffff33;border-radius:8px;font-size:13px;cursor:pointer}.ap .own label.on{border-color:#3ddc84;background:#3ddc8414}
.ap select{font:inherit;padding:6px;border-radius:8px;background:#0b0620;color:#fff;max-width:100%}
.ap details.sh{border:1px solid #ffffff26;border-radius:10px;margin:8px 0;padding:6px 10px;background:#ffffff05}.ap details.sh>summary{cursor:pointer;font-weight:800;padding:4px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ap .grp{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:14px}.ap .grp b{color:#ffd23f}.ap .eq{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px;margin:2px 0 6px}
.ap .abar{padding:8px 0;border-bottom:1px solid #ffffff22}.ap .cnt{font-size:12px;color:var(--muted);font-weight:400}
.avd{display:flex;align-items:flex-end;gap:2px;height:90px;margin-top:6px}.avd i{flex:1;background:#3ddc84;border-radius:3px 3px 0 0;min-height:2px;position:relative}.avd i:last-child{background:#ffd23f}
.agt{overflow-x:auto}.agt table{border-collapse:collapse;width:100%;font-size:14px}.agt th,.agt td{padding:6px 8px;border-bottom:1px solid #ffffff1f;text-align:right;white-space:nowrap}.agt th:first-child,.agt td:first-child{text-align:left}.agt td button{all:unset;cursor:pointer;color:#7cc8ff;text-decoration:underline}.agt tr.sum td{font-weight:800;border-top:2px solid #ffffff44}
.ast{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.ast span{border:1px solid #ffffff33;border-radius:10px;padding:6px 10px;font-size:13px}.ast span.warn{border-color:#ff8fb1;color:#ff8fb1}
.ahelp{border-color:#ff8fb166}.hcnt{font-size:13px;font-family:inherit;color:#1a0f00;background:var(--y);border-radius:999px;padding:2px 10px;vertical-align:middle}.hcnt:empty{display:none}
.hgd{border:1px solid #ffffff26;border-radius:12px;padding:8px 12px;margin:8px 0;background:#ffffff06}.hgd summary{cursor:pointer;font-weight:800}
.hp.wait{border-color:#ffd23f88}.hp .tag.hw{background:#ff8fb122;color:#ff8fb1}.hcs{margin:8px 0}.hc{border:1px dashed #ffffff33;border-radius:12px;padding:10px;margin:6px 0;background:#0b062066}
.hk{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;font-size:13px}.hk span{border:1px solid #ffffff2a;border-radius:999px;padding:3px 9px}.hp textarea{width:100%;box-sizing:border-box;min-height:70px;background:#0b0620;color:#fff;border:2px solid #ffffff33;border-radius:10px;padding:8px;font:inherit}"""
ADMIN_JS = r"""(function(){const $=i=>document.getElementById(i),ak=$('ak');try{ak.value=sessionStorage.getItem('nr_admk')||''}catch(e){}
const api=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)$('am').textContent=j.msg||('오류 '+r.status);return r.ok?j:null};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function stats(){if(!ak.value)return;const j=await api({a:'stats'});if(!j)return;visits();api({a:'devtoken'}).then(d=>{if(d&&d.t)try{localStorage.setItem('nr_dev',d.t);localStorage.removeItem('nr_tester')}catch(e){}});const w=(n,t)=>`<span${n?' class="warn"':''}>${t} <b>${n}</b></span>`;
 $('ast').innerHTML=`<span>프로필 <b>${j.profiles}</b>명</span><span>오늘 저장 <b>${j.today}</b>명</span><span>테스터 <b>${j.testers}</b></span>`+w(j.autohid,'🚨 신고로 숨겨진 글')+w(j.secret,'🔒 답변 안 한 비밀글')+w(j.help,'🛟 답변 안 한 문의·복구')+w(j.isle||0,'에잇섬 게시판 답 기다림')+w(j.qprops,'💡 대기 중 질문 제안')+`<span>글쓰기 제한 <b>${j.bans}</b>명</span>`}
ak.onchange=()=>{try{sessionStorage.setItem('nr_admk',ak.value)}catch(e){}stats()};
async function srcs(){const j=await api({a:'src'});if(!j)return;const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
$('asrs').innerHTML=Object.entries(j.tot).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<span>'+e(k)+' <b>'+n+'</b></span>').join('')||'<span>아직 없음</span>';
const ks=Object.keys(j.tot).sort(),days=[...new Set(j.rows.map(r=>r.day))];$('asrt').innerHTML=ks.length?'<table><tr><th>날짜</th>'+ks.map(k=>'<th>'+e(k)+'</th>').join('')+'</tr>'+days.map(d=>'<tr><td>'+d+'</td>'+ks.map(k=>{const r=j.rows.find(x=>x.day===d&&x.k===k);return'<td>'+(r?r.n:'')+'</td>'}).join('')+'</tr>').join('')+'</table>':''}
$('asrc').onclick=srcs;
async function funnel(){const j=await api({a:'skyfunnel'});if(!j)return;const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),S=['start','kill','quest','qdone','tut','lv5','boss','ret','lv10','c2','c3','lv20','c4','c5','c6','c7','clear','ret3','ret7'],G={};
for(const r of j.coh||[]){const k=r.cohort+' · '+r.src;(G[k]=G[k]||{})[r.step]=r.n}
const ks=Object.keys(G).sort().reverse();$('afut').innerHTML=ks.length?'<table><tr><th>시작한 날 · 경로</th>'+S.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+ks.map(k=>'<tr><td>'+e(k)+'</td>'+S.map(x=>{const n=G[k][x]||0,b=G[k].start||0;return'<td>'+(n?n+(b&&x!=='start'?' <small>'+Math.round(n*100/b)+'%</small>':''):'')+'</td>'}).join('')+'</tr>').join('')+'</table>':'<p class="muted">아직 없음</p>';const P={};for(const r of j.perf||[]){const k=r.day+' · '+r.dv+' · '+r.kind;(P[k]=P[k]||{})[r.b]=r.n}const pk=Object.keys(P).sort().reverse(),PB=['lt30','30','45','55'];$('afup').innerHTML=pk.length?'<table><tr><th>날 · 기기 · 종류</th>'+PB.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+pk.map(k=>'<tr><td>'+e(k)+'</td>'+PB.map(x=>'<td>'+(P[k][x]||'')+'</td>').join('')+'</tr>').join('')+'</table>':'<p class="muted">프레임 기록 아직 없음</p>'}
$('afun').onclick=funnel;
async function isleperf(){const j=await api({a:'isleperf'});if(!j)return;const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),B=['lt20','20','30','45','55'],P={},QQ={},qs={},EV={},H=['0','025','1','3'],EN={'rz-gl':'그래픽이 끊겨 스스로 다시 엶','rz-load':'로딩에 갇혀 다시 엶','rz-raf':'그림이 안 넘어가 다시 엶','rz-err':'오류가 되풀이돼 다시 엶','rz-stall':'판 시간이 안 가 다시 엶','gl-1':'그래픽 끊김','dead-now':'굳은 채 닫고 3분 안에 다시 옴','dead-old':'굳은 채 닫음'};const KL={},SY={},WH={load:'로딩 중',start:'첫 화면',lob:'같이 하기 방',play:'판 중',dead:'탈락 뒤 관전',res:'결과 화면',rng:'사격장'},TB=['0','05','2','5','15','40'];for(const r of j.rows||[]){if(r.kind==='stay'){const k=r.day+' · '+(r.dv==='m'?'휴대폰':'컴퓨터')+' · '+({0:'0판',1:'1판',2:'2~3판',4:'4~7판',8:'8판 이상'}[r.q]||r.q)+' · 나간 곳 '+(WH[r.e]||r.e),o=SY[k]=SY[k]||{};o[r.b]=(o[r.b]||0)+r.n;continue}if(/^(rz|gl|dead)$/.test(r.kind)){const k=r.day+' · '+r.dv+' · '+r.cl+' · '+r.gm+' · '+r.e+'판째부터 · '+(EN[r.kind+'-'+r.b]||r.kind);EV[k]=(EV[k]||0)+r.n;continue}const k=r.dv+' · '+r.cl+' · '+r.gm+' · '+r.e,o=P[k]=P[k]||{};o[r.kind+r.b]=(o[r.kind+r.b]||0)+r.n;if(r.kind==='avg'){const k2=r.dv+' · '+r.cl,o2=QQ[k2]=QQ[k2]||{};o2[r.q]=(o2[r.q]||0)+r.n;qs[r.q]=1}}const pk=Object.keys(P).sort(),qk=Object.keys(QQ).sort(),ql=Object.keys(qs).sort();$('aipt').innerHTML=pk.length?'<table><tr><th>기기 · 급 · 맵 · 끝</th>'+B.map(x=>'<th>평균 '+x+'</th>').join('')+B.map(x=>'<th>느린1% '+x+'</th>').join('')+H.map((x,i)=>'<th>가장 긴 멈춤 '+['0.25초 미만','1초 미만','3초 미만','3초 이상'][i]+'</th>').join('')+'</tr>'+pk.map(k=>'<tr><td>'+e(k)+'</td>'+B.map(x=>'<td>'+(P[k]['avg'+x]||'')+'</td>').join('')+B.map(x=>'<td>'+(P[k]['low'+x]||'')+'</td>').join('')+H.map(x=>'<td>'+(P[k]['hit'+x]||'')+'</td>').join('')+'</tr>').join('')+'</table>':'<p class="muted">아직 없음</p>';$('aipq').innerHTML=qk.length?'<table><tr><th>기기 · 급 / 끝난 화질</th>'+ql.map(x=>'<th>'+e(x)+'</th>').join('')+'</tr>'+qk.map(k=>'<tr><td>'+e(k)+'</td>'+ql.map(x=>'<td>'+(QQ[k][x]||'')+'</td>').join('')+'</tr>').join('')+'</table>':'';const sk=Object.keys(SY).sort().reverse().slice(0,80);$('aipq').innerHTML+='<h4>머문 시간과 나간 곳(이름 없는 숫자)</h4>'+(sk.length?'<table><tr><th>날짜 · 기기 · 판 수 · 나간 곳</th>'+['30초 미만','2분 미만','5분 미만','15분 미만','40분 미만','40분 이상'].map(x=>'<th>'+x+'</th>').join('')+'</tr>'+sk.map(k=>'<tr><td>'+e(k)+'</td>'+TB.map(x=>'<td>'+(SY[k][x]||'')+'</td>').join('')+'</tr>').join('')+'</table>':'<p class="muted">아직 없음</p>');for(const r of j.kills||[]){const k=r.v+'차 · '+({w:'밀물전',d:'결투장',t:'소금장터',i:'섬'}[r.gm]||r.gm)+' · 상대 '+({p:'사람',0:'봇 쉬움',1:'봇 보통',2:'봇 어려움',e:'첫 판들의 봇'}[r.q]||'모름')+' · '+(r.dv==='m'?'휴대폰':'컴퓨터')+({1:' 자동 사격 켬',0:' 자동 사격 끔'}[r.e]||''),o=KL[k]=KL[k]||{g:0,k:0,m:0};if(r.k==='kl'){o.g+=r.g;o.k+=r.t}else o.m+=r.t}const kk=Object.keys(KL).sort();$('aipq').innerHTML+='<h4>휴대폰과 컴퓨터의 처치</h4>'+(kk.length?'<table><tr><th>조정 차례 · 맵 · 상대 · 기기</th><th>판</th><th>한 판 처치</th><th>1분 처치</th></tr>'+kk.map(k=>'<tr><td>'+e(k)+'</td><td>'+KL[k].g+'</td><td>'+(KL[k].k/Math.max(1,KL[k].g)).toFixed(1)+'</td><td>'+(KL[k].m?(KL[k].k/KL[k].m).toFixed(2):'')+'</td></tr>').join('')+'</table>':'<p class="muted">아직 없음</p>');const ek=Object.keys(EV).sort().reverse().slice(0,60);$('aipq').innerHTML+='<h4>멈춤·끊김</h4>'+(ek.length?'<table><tr><th>날짜 · 기기 · 급 · 맵 · 몇 판째 · 무슨 일</th><th>수</th></tr>'+ek.map(k=>'<tr><td>'+e(k)+'</td><td>'+EV[k]+'</td></tr>').join('')+'</table>':'<p class="muted">아직 없음</p>')}
$('aipf').onclick=isleperf;
async function visits(){if(!ak.value)return;visit1('','');games();pgames()}
// 게임별 이용자(2026-12-05 BK): play.js gameStats 의 날짜·게임별 숫자를 기간별로 더해 표로. 게임 이름은 window.AGN(빌드 때 게임 목록)
let GS=null,GP=0;async function games(){const j=await api({a:'games'});if(!j)return;GS=j;$('agsince').textContent='집계 시작 '+j.since;gshow()}
function gshow(){if(!GS)return;const f=n=>Number(n||0).toLocaleString('ko-KR'),T=GS.today,ago=n=>new Date(Date.parse(T+'T00:00:00Z')-n*864e5).toISOString().slice(0,10);
 const ok=GP===0?r=>r.day===T:GP===1?r=>r.day===ago(1):GP>0?r=>r.day>ago(GP):r=>true,m={},tot={users:0,players:0,plays:0};
 for(const g of Object.keys(window.AGN||{}))m[g]={g,users:0,players:0,plays:0};
 for(const r of GS.rows){if(!ok(r))continue;const x=m[r.game]||(m[r.game]={g:r.game,users:0,players:0,plays:0});for(const k of ['users','players','plays']){x[k]+=r[k];tot[k]+=r[k]}}
 const nm=g=>{const a=(window.AGN||{})[g];return a?a[1]+' '+esc(a[0]):'❔ '+esc(g)},L=Object.values(m).sort((a,b)=>b.users-a.users||b.plays-a.plays||((window.AGN||{})[a.g]||[0,0,99])[2]-((window.AGN||{})[b.g]||[0,0,99])[2]);
 $('agtab').innerHTML='<tr><th>게임</th><th>이용자</th><th>플레이</th><th>판 수</th></tr>'+L.map(x=>`<tr><td><button type="button" data-g="${esc(x.g)}">${nm(x.g)}</button></td><td>${f(x.users)}</td><td>${f(x.players)}</td><td>${f(x.plays)}</td></tr>`).join('')+`<tr class="sum"><td>합계</td><td>${f(tot.users)}</td><td>${f(tot.players)}</td><td>${f(tot.plays)}</td></tr>`;
 $('agtab').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>gday(b.dataset.g))}
function gday(g){const f=n=>Number(n||0).toLocaleString('ko-KR'),R=GS.rows.filter(r=>r.game===g).sort((a,b)=>a.day<b.day?1:-1),a=(window.AGN||{})[g];
 $('agday').innerHTML='<h3>'+(a?a[1]+' '+esc(a[0]):esc(g))+' 날짜별</h3>'+(R.length?'<div class="agt"><table><tr><th>날짜</th><th>이용자</th><th>플레이</th><th>판 수</th></tr>'+R.slice(0,90).map(r=>`<tr><td>${esc(r.day)}${r.day===GS.today?' (오늘)':''}</td><td>${f(r.users)}</td><td>${f(r.players)}</td><td>${f(r.plays)}</td></tr>`).join('')+'</table></div>':'<p class="muted">아직 기록이 없어요.</p>')}
// 아이디(프로필 별명)별 게임 기록(2026-12-05 BK): play.js pgame
{const sel=$('apg'),A=window.AGN||{};Object.keys(A).sort((a,b)=>A[a][2]-A[b][2]).forEach(g=>{const o=document.createElement('option');o.value=g;o.textContent=A[g][1]+' '+A[g][0];sel.append(o)})}
const pgname=g=>{const a=(window.AGN||{})[g];return a?a[1]+' '+esc(a[0]):'❔ '+esc(g)};
async function pgames(){const g=$('apg').value,j=await api({a:'pgames',game:g,days:+$('apd').value});if(!j)return;const f=n=>Number(n||0).toLocaleString('ko-KR');$('apday').innerHTML='';
 $('aptab').innerHTML=j.list.length?'<tr><th>별명</th><th>판 수</th>'+(g?'<th>최고 점수</th>':'<th>게임 수</th>')+'<th>한 날</th><th>처음</th><th>마지막</th></tr>'+j.list.map(r=>`<tr><td><button type="button" data-h="${esc(r.h)}">${esc(r.nick)}</button></td><td>${f(r.n)}</td><td>${g?f(r.best):f(r.games)}</td><td>${f(r.days)}</td><td>${esc(r.first)}</td><td>${esc(r.last)}</td></tr>`).join(''):'<tr><td class="muted">이 기간 기록이 없어요.</td></tr>';
 $('aptab').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>pday(b.dataset.h))}
async function pday(h){const j=await api({a:'pgames',ph:h});if(!j)return;const f=n=>Number(n||0).toLocaleString('ko-KR');
 $('apday').innerHTML='<h3>'+esc((j.list[0]||{}).nick||'')+' 날짜별</h3><div class="agt"><table><tr><th>날짜</th><th>게임</th><th>판 수</th><th>최고 점수</th></tr>'+j.list.map(r=>`<tr><td>${esc(r.day)}</td><td>${pgname(r.game)}</td><td>${f(r.n)}</td><td>${f(r.best)}</td></tr>`).join('')+'</table></div>'}
$('apgo').onclick=pgames;
document.querySelectorAll('#agp [data-p]').forEach(b=>b.onclick=()=>{GP=+b.dataset.p;document.querySelectorAll('#agp [data-p]').forEach(x=>x.style.fontWeight=x===b?'800':'400');gshow()});
async function visit1(site,sf){const j=await api(site?{a:'visits',site}:{a:'visits'});if(!j)return;const f=n=>Number(n).toLocaleString('ko-KR');
 $('avs'+sf).innerHTML=`<span>오늘 <b>${f(j.today)}</b>명</span><span>어제 <b>${f(j.yday)}</b>명</span><span>최근 7일 <b>${f(j.d7)}</b>명 <small class="muted">(하루 평균 ${f(Math.round(j.d7/7))})</small></span><span>최근 30일 <b>${f(j.d30)}</b>명</span><span class="muted">집계 시작 ${esc(j.since)}</span>`;
 const mx=Math.max(1,...j.days.map(r=>r.n)),m=new Map(j.days.map(r=>[r.day,r.n])),ds=[];for(let i=29;i>=0;i--){const d=new Date(Date.now()+9*3600e3-i*864e5).toISOString().slice(0,10);ds.push([d,m.get(d)||0])}
 $('avd'+sf).innerHTML=ds.map(([d,n])=>`<i style="height:${Math.round(n/mx*100)}%" title="${d.slice(5)} ${n}명"></i>`).join('')}
$('aout').onclick=()=>{ak.value='';try{sessionStorage.removeItem('nr_admk');localStorage.removeItem('nr_dev');localStorage.removeItem('nr_tester')}catch(e){}$('al').innerHTML='';$('ast').innerHTML='';$('am').textContent='이 탭에서 비밀번호를 지웠어요.'};
// 상점 구조: 사이트 공통(출석·코인 상점) + 게임마다 그 게임 상점. eq = 장착 칸 [저장 필드, 키, 기본값 이름]
const AGN=window.AGN||{},gname=g=>AGN[g]?AGN[g][1]+' '+AGN[g][0]:((window.AHG||{})[g]||g);
const SHOPS=[{id:'site',name:'🌐 사이트 공통 상점 (출석·코인 상점)',groups:[
 {name:'🎨 내 네온 색 (모든 게임)',items:SKINS.filter(k=>k.p>0).map(k=>['c:'+k.id,k.name]),eq:['skin','',SKINS[0].name,SKINS.map(k=>[k.id,k.name]),'cy']},
 {name:'🙂 아바타 (프로필 화면에서 직접 골라요)',items:AVSHOP.concat(AVLIM).map(a=>['a:'+a[1],a[0]+' '+a[1]+(a[3]&&/^\d{4}-\d\d$/.test(a[3])?' ('+a[3]+' 한정)':'')])},
 {name:'🏷️ 칭호',items:TITLES.map(t=>['t:'+t.id,t.name+(t.days?' (출석 '+t.days+'일 무료)':t.av?' (아바타 30종 무료)':t.by?' (질문 채택)':'')]),eq:['title','','없음',TITLES.map(t=>[t.id,t.name])]},
 {name:'💫 꼬리 효과 (별빛·통통·생존자·하늘 탑)',items:TRAILS.map(d=>['r:'+d.id,d.icon+' '+d.name]),eq:['trail','','없음',TRAILS.map(d=>[d.id,d.icon+' '+d.name])]},
 {name:'🔊 사운드 팩',items:SOUNDS.map(d=>['s:'+d.id,d.icon+' '+d.name]),eq:['snd','','기본',SOUNDS.map(d=>[d.id,d.icon+' '+d.name])]},
 {name:'🖍️ 별명 색 (최근 7일 순위)',items:NCOLORS.map(d=>['n:'+d.id,d.name]),eq:['nc','','기본',NCOLORS.map(d=>[d.id,d.name])]}]}];
const AGI=window.AGI||[],gs=[...new Set(DESIGNS.map(d=>d.g).concat(THEMES.map(d=>d.g),GITEMS.map(d=>d.g),AGI.map(d=>d.g)))].sort((a,b)=>((AGN[a]||[])[2]||99)-((AGN[b]||[])[2]||99));
const soon=d=>d.from&&d.from>new Date(Date.now()+9*3600e3).toISOString().slice(0,10)?' ('+d.from.slice(5).replace('-','/')+' 열림)':'';// 아직 상점에 안 열린 것
gs.forEach(g=>{const groups=[],ds=DESIGNS.filter(d=>d.g===g),ts=THEMES.filter(d=>d.g===g);
 if(ds.length)groups.push({name:'🧍 캐릭터 디자인',items:ds.map(d=>['d:'+g+':'+d.id,d.icon+' '+d.name+(d.leg?' (전설)':'')+soon(d)]),eq:['des',g,(DGAMES[g]||['','기본'])[1],ds.map(d=>[d.id,d.icon+' '+d.name]),'base']});
 if(ts.length)groups.push({name:'🖼️ 배경 테마',items:ts.map(d=>['h:'+g+':'+d.id,d.icon+' '+d.name+soon(d)]),eq:['th',g,'기본',ts.map(d=>[d.id,d.icon+' '+d.name]),'base']});
 [...new Set(GITEMS.filter(d=>d.g===g).map(d=>d.k))].forEach(k=>{const it=GITEMS.filter(d=>d.g===g&&d.k===k);groups.push({name:'✨ '+it[0].kn,items:it.map(d=>['g:'+g+':'+k+':'+d.id,d.icon+' '+d.name+soon(d)]),eq:['gi',g+':'+k,'기본',it.map(d=>[d.id,d.icon+' '+d.name]),'']})});
 // slot 이 있으면(에잇섬 군복·헬멧·총 무늬·칭호) 지금 입는 것도 여기서 고른다: 프로필 isle.eq
 [...new Set(AGI.filter(d=>d.g===g).map(d=>d.k+'|'+d.kn))].forEach(q=>{const it=AGI.filter(d=>d.g===g&&d.k+'|'+d.kn===q),k=it[0].k,nm=d=>(d.icon?d.icon+' ':'')+d.name,sl=it[0].slot;groups.push({name:'🎁 '+it[0].kn+(sl||g==='eightsome'?'':' (게임 안 상점)'),items:it.map(d=>['g:'+g+':'+k+':'+d.id,nm(d)]),eq:sl?['ie',sl,'기본',it.map(d=>[d.id,nm(d)]),'']:null})});
 SHOPS.push({id:g,name:'🎮 '+gname(g)+' 상점',groups})});
const ALLK=SHOPS.flatMap(s=>s.groups.flatMap(gr=>gr.items.map(i=>i[0])));
const OPEN=new Set(['site']);// 저장 뒤에도 펼쳐 둔 상점 유지
const cur=(d,eq)=>{if(eq[0]==='ie')return ((d.isle||{}).eq||{})[eq[1]]||'';const v=eq[1]?(d[eq[0]]||{})[eq[1]]:d[eq[0]];return v==null||v===''?(eq[4]==null?'':eq[4]):v};
function card(it){const d=it.data||{},own=d.own||{};const el=document.createElement('div');el.className='ap';el.dataset.h=it.h;
 const have=ks=>ks.filter(k=>own[k]).length;
 const grpHtml=(s,gi,gr)=>{const ks=gr.items.map(i=>i[0]),sel=gr.eq?`<div class="eq">장착 중: <select data-eq="${gr.eq[0]}" data-k="${gr.eq[1]}"><option value="${gr.eq[4]==null?'':gr.eq[4]}">${esc(gr.eq[2])}</option>${gr.eq[3].filter(o=>!(gr.eq[0]==='skin'&&o[0]==='cy')).map(o=>`<option value="${o[0]}"${cur(d,gr.eq)===o[0]?' selected':''}>${esc(o[1])}</option>`).join('')}</select></div>`:'';
  return `<div class="grp"><label><input type="checkbox" class="ga" data-s="${s.id}-${gi}"> <b>${esc(gr.name)}</b> 전부</label> <span class="cnt">${have(ks)}/${ks.length} 보유</span></div><div class="own" data-s="${s.id}-${gi}">${gr.items.map(([k,n])=>`<label${own[k]?' class="on"':''}><input type="checkbox" value="${k}"${own[k]?' checked':''}>${esc(n)}</label>`).join('')}</div>${sel}`};
 el.innerHTML=`<h3>${esc(it.nick)} ${it.tester?'<span class="tag">테스터</span>':''}${it.hide?' <span class="tag">순위 제외</span>':''}</h3><small class="muted">🪙 ${d.coins||0} · 출석 ${d.days||0}일 · 아이템 ${have(ALLK)}/${ALLK.length} · 마지막 저장 ${esc(it.updated)}</small>
 <div class="row">코인 <input type="number" class="co" min="0" max="${BONUS_MAX}" value="${d.coins||0}" style="width:80px"> <button class="share" data-x="c10">+10</button><button class="share" data-x="cmax">최대(${BONUS_MAX})</button> <button class="share" data-x="coins">코인 저장</button></div>
 <div class="abar row"><button class="share" data-x="all">✅ 모든 상점 전부 체크</button><button class="share" data-x="none">⬜ 전부 해제</button><button class="share" data-x="save" style="font-weight:800">💾 아이템·장착 저장</button></div>
 <p class="muted" style="font-size:13px;margin:4px 0">상점마다 펼쳐서 줄 아이템을 체크하고, '장착 중'에서 바로 쓸 것을 고른 뒤 <b>💾 저장</b>을 누르세요. 장착한 아이템은 체크 안 해도 자동으로 줘요. 체크를 끄면 회수돼요.</p>
 ${SHOPS.map(s=>{const ks=s.groups.flatMap(gr=>gr.items.map(i=>i[0]));return `<details class="sh" data-d="${s.id}"${OPEN.has(s.id)?' open':''}><summary>${esc(s.name)} <span class="cnt">${have(ks)}/${ks.length} 보유</span> <label onclick="event.stopPropagation()"><input type="checkbox" class="sa" data-s="${s.id}"> 이 상점 전부</label></summary><div data-shop="${s.id}">${s.groups.map((gr,gi)=>grpHtml(s,gi,gr)).join('')}</div></details>`}).join('')}
 <div class="row"><button class="share" data-x="reissue">🔑 새 복구 코드 발급</button></div><div class="nc"></div>
 <div class="row"><button class="share" data-x="tester">${it.tester?'테스터 해제':'테스터로 지정'}</button> <button class="share" data-x="hide">${it.hide?'순위 제외 끄기 (지금: 순위에서 빠짐)':'순위 제외 켜기 (지금: 순위에 보임)'}</button></div>`;
 const boxes=()=>[...el.querySelectorAll('.own input')];
 const sync=()=>{el.querySelectorAll('.own label').forEach(l=>l.classList.toggle('on',l.firstChild.checked));
  el.querySelectorAll('.ga').forEach(g=>{const cs=[...el.querySelectorAll('.own[data-s="'+g.dataset.s+'"] input')],n=cs.filter(c=>c.checked).length;g.checked=n===cs.length;g.indeterminate=n>0&&n<cs.length});
  el.querySelectorAll('.sa').forEach(g=>{const cs=[...el.querySelectorAll('[data-shop="'+g.dataset.s+'"] .own input')],n=cs.filter(c=>c.checked).length;g.checked=n===cs.length;g.indeterminate=n>0&&n<cs.length})};
 el.addEventListener('change',e=>{const t=e.target;
  if(t.classList.contains('ga'))el.querySelectorAll('.own[data-s="'+t.dataset.s+'"] input').forEach(c=>c.checked=t.checked);
  if(t.classList.contains('sa'))el.querySelectorAll('[data-shop="'+t.dataset.s+'"] .own input').forEach(c=>c.checked=t.checked);
  sync()});
 sync();el.querySelectorAll('details.sh').forEach(dd=>dd.ontoggle=()=>{if(dd.open)OPEN.add(dd.dataset.d);else OPEN.delete(dd.dataset.d)});
 const done=j=>{if(j&&j.item){el.replaceWith(card(j.item));$('am').textContent='저장했어요. 그 기기에서 사이트를 새 탭으로 열면(또는 10분 뒤) 적용돼요.';stats()}};
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const x=b.dataset.x,co=el.querySelector('.co');
  if(x==='all'||x==='none'){boxes().forEach(c=>c.checked=x==='all');el.querySelectorAll('details.sh').forEach(dd=>dd.open=true);sync();$('am').textContent=x==='all'?'모두 체크했어요. 💾 저장을 눌러야 지급돼요.':'모두 해제했어요. 💾 저장하면 회수돼요.';return}
  if(x==='c10'){co.value=Math.min(BONUS_MAX,(+co.value||0)+10);return}
  if(x==='cmax'){co.value=BONUS_MAX;return}
  if(x==='coins')return done(await api({a:'set',h:it.h,coins:+co.value}));
  if(x==='save'){const cs=boxes(),body={a:'set',h:it.h,own:cs.filter(c=>c.checked&&!c.defaultChecked).map(c=>c.value),unown:cs.filter(c=>!c.checked&&c.defaultChecked).map(c=>c.value),des:{},th:{},gi:{},ie:{}};/* 카드를 연 뒤 관리자가 바꾼 칸만 보낸다: 그사이 그 사람이 산 것·갈아입은 것을 되돌리지 않게 */
   const pre={skin:'c:',title:'t:',trail:'r:',snd:'s:',nc:'n:'};
   el.querySelectorAll('select[data-eq]').forEach(s=>{const f=s.dataset.eq,k=s.dataset.k,v=s.value;if(f==='ie'&&v===(((d.isle||{}).eq||{})[k]||''))return;if(v===([...s.options].find(o=>o.defaultSelected)||s.options[0]).value)return;/* 안 바꾼 칸은 그 사람이 방금 갈아입은 것을 덮지 않게 보내지 않음 */if(k)body[f][k]=v;else body[f]=v;
    let need=null;if(v&&v!=='base'&&!(f==='skin'&&v==='cy'))need=f==='des'?'d:'+k+':'+v:f==='th'?'h:'+k+':'+v:f==='gi'?'g:'+k+':'+v:f==='ie'?'g:eightsome:skin:'+v:pre[f]+v;
    if(need&&body.own.indexOf(need)<0){body.own.push(need);body.unown=body.unown.filter(u=>u!==need)}});
   return done(await api(body))}
  if(x==='reissue'){if(!confirm(it.nick+' 프로필의 옛 복구 코드는 바로 쓸 수 없게 돼요. 새 코드를 발급할까요?'))return;const j=await api({a:'reissue',h:it.h});if(j&&j.item){const n=card(j.item);el.replaceWith(n);n.querySelector('.nc').innerHTML='<p style="font:700 20px monospace;color:#ffd23f;border:2px solid #ffd23f;border-radius:10px;padding:8px 12px">새 복구 코드<br><b style="font-size:24px">'+esc(j.code)+'</b></p><p class="muted">이 화면을 닫으면 다시 볼 수 없어요. 비밀글 답변으로 전해 주세요.</p>';$('am').textContent='새 코드를 발급했어요.'}return}
  if(x==='tester')return done(await api({a:'tester',h:it.h,on:!it.tester}));
  if(x==='hide')return done(await api({a:'hide',h:it.h,on:!it.hide}))});
 return el}
$('af').onsubmit=async e=>{e.preventDefault();$('am').textContent='찾는 중…';$('al').innerHTML='';const j=await api({a:'find',q:$('aq').value});if(!j)return;$('am').textContent=j.list.length?j.list.length+'개 찾았어요':'찾은 프로필이 없어요';if(j.list.length>1)bulk(j.list,'찾은 사람');j.list.forEach(it=>$('al').appendChild(card(it)))};
// 12/6 BK '테스터에게 코인·스킨 일괄 적용': 보이는 사람 전원에게 한 번에(코인 / 모든 아이템 지급·회수)
const skeys=s=>s.groups.flatMap(gr=>gr.items.map(i=>i[0]));
function bulk(list,label){if(!list.length)return;const el=document.createElement('div');el.className='ap';el.style.borderColor='#ffd23f';
 el.innerHTML=`<h3>👥 ${esc(label)} ${list.length}명 한 번에</h3><p class="muted" style="margin:4px 0">${list.map(it=>esc(it.nick)).join(', ')}</p>
 <div class="row">코인 <input type="number" class="co" min="0" max="${BONUS_MAX}" value="${BONUS_MAX}" style="width:80px"> <button class="share" data-b="coins">🪙 모두 이 코인으로</button></div>
 <div class="row"><select class="bs" aria-label="줄 상점"><option value="">모든 상점 (${ALLK.length}개)</option>${SHOPS.map(s=>`<option value="${s.id}">${esc(s.name)} (${skeys(s).length}개)</option>`).join('')}</select> <button class="share" data-b="all" style="font-weight:800">✅ 고른 상점 전부 지급</button> <button class="share" data-b="none">⬜ 고른 상점 전부 회수</button></div><p class="bm muted"></p>`;
 el.querySelectorAll('[data-b]').forEach(b=>b.onclick=async()=>{const x=b.dataset.b,co=+el.querySelector('.co').value||0,sh=SHOPS.find(s=>s.id===el.querySelector('.bs').value),KS=sh?skeys(sh):ALLK,sn=sh?sh.name:'모든 상점';
  const what=x==='coins'?'코인을 '+co+'개로':x==='all'?sn+' 아이템('+KS.length+'개)을 지급':sn+' 아이템('+KS.length+'개)을 회수';
  if(!confirm(list.length+'명 모두 '+what+' 할까요?'))return;
  el.querySelectorAll('button').forEach(z=>z.disabled=true);let ok=0;
  for(const it of list){const body=x==='coins'?{a:'set',h:it.h,coins:co}:x==='all'?{a:'set',h:it.h,own:KS}:{a:'set',h:it.h,unown:KS,des:{},th:{},gi:{}};
   if(x==='none'&&sh&&sh.id!=='site'){const d=it.data||{},G=sh.id;if((d.des||{})[G])body.des[G]='base';if((d.th||{})[G])body.th[G]='base';Object.keys(d.gi||{}).forEach(k=>{if(k.startsWith(G+':'))body.gi[k]=''})}
   else if(x==='none'&&sh)['skin','trail','snd','nc','title'].forEach(f=>body[f]='');
   else if(x==='none'){const d=it.data||{};Object.keys(d.des||{}).forEach(k=>body.des[k]='base');Object.keys(d.th||{}).forEach(k=>body.th[k]='base');Object.keys(d.gi||{}).forEach(k=>body.gi[k]='');['skin','trail','snd','nc','title'].forEach(f=>body[f]='')}
   const j=await api(body);if(j&&j.item){ok++;const c=$('al').querySelector('[data-h="'+it.h+'"]');if(c)c.replaceWith(card(j.item));Object.assign(it,j.item)}
   el.querySelector('.bm').textContent=ok+'/'+list.length+'명 저장…'}
  el.querySelector('.bm').textContent=ok+'/'+list.length+'명 저장했어요. 그 기기에서 사이트를 새 탭으로 열면(또는 10분 뒤) 적용돼요.';el.querySelectorAll('button').forEach(z=>z.disabled=false);stats()});
 $('al').appendChild(el)}
$('atst').onclick=async()=>{$('am').textContent='찾는 중…';$('al').innerHTML='';const j=await api({a:'testers'});if(!j)return;$('am').textContent=j.list.length?'테스터 '+j.list.length+'명':'테스터가 없어요';bulk(j.list,'테스터');j.list.forEach(it=>$('al').appendChild(card(it)))};
let pg=0;const lst=async more=>{if(!more){pg=0;$('aplist').innerHTML=''}const j=await api({a:'list',page:pg});if(!j)return;$('atot').textContent='전체 '+j.total+'명';j.list.forEach(r=>{const li=document.createElement('li');li.innerHTML='<a href="#">'+esc(r.nick)+'</a> <small class="muted">🪙'+r.coins+' · 출석 '+r.days+'일 · 마지막 '+esc(r.updated)+(r.tester?' · 테스터':'')+(r.hide?' · 순위 제외':'')+'</small>';li.querySelector('a').onclick=e=>{e.preventDefault();findOne(r.h)};$('aplist').appendChild(li)});$('amore').hidden=!j.more;pg++};
const findOne=async h=>{const j=await api({a:'get',h});if(j&&j.item){$('al').innerHTML='';$('al').appendChild(card(j.item));scrollTo(0,0)}};
$('alst').onclick=()=>lst(false);$('amore').onclick=()=>lst(true);
$('alog').onclick=async()=>{const j=await api({a:'log'});if(j)$('alist').innerHTML=j.list.map(r=>`<li>${esc(r.t)} · ${esc(r.act)} · ${esc(r.nick)} <small class="muted">${esc(r.detail)}</small></li>`).join('')||'<li>아직 없어요</li>'};
stats()})();"""

# 게시판(/board) + 이용 지침(/board-rules). 서버 functions/api/board.js, 관리 /admin
BOARD_RULES = """<h1>📜 게시판 이용 지침</h1><p class="lead">5락실 게시판은 게임 공략, 기록 뽐내기, 게임 만들기 팁, 건의·오류 제보·프로필 문의를 위한 곳이에요. 모두가 편하게 쓰도록 아래 지침을 꼭 지켜 주세요.</p>
<div class="card"><h2>금지 행위</h2><ul class="list">
<li>욕설·비하·혐오·성적인 표현, 특정인을 괴롭히거나 저격하는 글</li>
<li>운영자·다른 이용자 사칭</li>
<li>전화번호·이메일·주소·학교·계좌 등 <b>개인정보</b>(내 것이든 남의 것이든)</li>
<li>광고·홍보·외부 링크·오픈채팅 주소, 같은 글 반복(도배)</li>
<li>복구 코드를 공개 글에 쓰는 것(다른 사람이 내 프로필을 가져갈 수 있어요)</li>
<li>코인·스킨 거래, 현금·물건과 바꾸자는 글(코인은 사고팔 수 없어요)</li>
<li>불법·위험한 행동을 권하거나 저작권을 침해하는 글(다른 사이트 글·영상을 통째로 옮겨 오기 포함)</li>
<li>핵·매크로·버그 악용 방법, 계정·아이템 거래(다른 게임 포함)</li></ul></div>
<div class="card"><h2>어린이 이용자를 위한 약속</h2><ul class="list">
<li>5락실은 이메일·전화번호·이름을 받지 않아요. 별명과 복구 코드만으로 글을 써요.</li>
<li>내 얼굴, 학교, 사는 곳, 다른 게임 아이디처럼 나를 알아볼 수 있는 정보는 쓰지 마세요.</li>
<li>게시판에서 만난 사람이 다른 곳(메신저·게임)으로 오라고 하면 따라가지 말고 [신고]를 눌러 주세요.</li></ul></div>
<div class="card"><h2>제재</h2><ul class="list">
<li>욕설·링크·개인정보는 글을 올릴 때 자동으로 막혀요.</li>
<li>서로 다른 3명이 신고하면 글이 <b>자동으로 숨겨지고</b> 관리자가 확인해요.</li>
<li>위반 정도에 따라 <b>글 숨김·삭제 → 7일 글쓰기 제한 → 영구 제한</b>. 심한 경우 바로 영구 제한해요.</li>
<li>프로필 하나로 하루 5개까지 글을, 40개까지 댓글을 쓸 수 있어요. 같은 글을 두 번 올릴 수 없어요.</li></ul></div>
<div class="card"><h2>에잇섬 게시판</h2><ul class="list">
<li><a href="/board/eightsome">에잇섬 게시판</a>은 공지, 질문, 버그 신고, 건의 칸으로 나뉘어요. 공지는 운영자만 써요.</li>
<li>댓글에도 위 규칙이 똑같이 적용돼요. 댓글도 서로 다른 3명이 신고하면 자동으로 숨겨져요.</li>
<li>버그 신고의 기기 정보는 쓴 사람과 운영자만 볼 수 있고, 보내지 않아도 돼요.</li>
<li>핵이나 버그 악용 방법을 적지 말고, 찾은 버그는 비밀글로 알려 주세요.</li></ul></div>
<div class="card"><h2>🛟 문의·복구 칸</h2><ul class="list">
<li>프로필·코인·기록이 이상할 때, 복구 코드를 잃어버렸을 때 쓰는 칸이에요. 이 칸의 글은 <b>모두 비밀글</b>(쓴 사람과 관리자만)이에요.</li>
<li>별명, 게임, 언제쯤, 무슨 일이 있었는지 적어 주세요. 전화번호·이메일·진짜 이름·학교는 적지 마세요. <b>복구 코드는 글에 쓰지 마세요</b>. 관리자는 복구 코드를 절대 묻지 않아요.</li>
<li><b>코드를 잃어버려 프로필을 못 연다면</b> <a href="/board?c=help#hreq">복구 요청</a>을 보내세요(로그인 없이, 하루 3번까지). 받은 <b>접수번호와 확인 문구</b>를 적어 두면 '내 요청 보기'에서 답변을 볼 수 있어요. 확인 문구는 한 번만 보여 줘요.</li>
<li>관리자가 잃어버린 별명의 기록(출석 날 수·코인·스킨·마지막으로 한 날·게임)과 적어 준 내용을 맞춰 보고, 맞으면 <b>새 복구 코드</b>를 답변으로 드려요. 예전 코드는 그때부터 쓸 수 없어요. 맞지 않으면 더 물어볼 수 있어요.</li>
<li>남의 별명으로 복구 요청을 보내는 건 금지예요. 확인되면 요청을 지우고 글쓰기를 제한해요.</li></ul></div>
<div class="card"><h2>권리 침해 신고·삭제 요청</h2><p>내 권리를 침해하는 글은 글의 [신고] 버튼이나 <a href="/contact">문의</a> 메일로 알려 주세요. 확인 후 바로 숨기고 처리해요(정보통신망법상 임시조치).</p></div>"""
BOARD_BODY = """<h1>💬 게시판</h1><p class="lead">공략 나누기·기록 뽐내기·게임 만들기 팁·건의와 문의. 글을 쓰기 전에 <a href="/board-rules"><b>이용 지침</b></a>을 꼭 읽어 주세요. 지침을 어기면 글이 숨겨지고 글쓰기가 제한돼요.</p>
<div class="card"><h2>📌 공지</h2><ul class="list"><li><b>네온 듀얼 종료:</b> 총싸움은 <a href="/games/eightsome">에잇섬</a>으로 모았어요. 에잇섬 첫 화면에 새로 생긴 사격장에서 총을 마음껏 쏴 볼 수 있어요. 네온 듀얼 꾸미기에 쓴 코인은 사이트에 들어오시면 돌려 드려요.</li><li><b>12월 13일 게임 정리:</b> 봉투 꽉!·한 상 콤보·동전탑·네온 사격장은 서비스를 종료했어요. 남은 게임은 하나씩 더 좋게 고쳐 가고 있어요. 모아 둔 코인과 다른 게임 스킨은 그대로예요.</li><li><b>순위 기록 보관:</b> 오늘 순위는 매일 0시(한국 시간)에 새로 시작해요. <b>프로필을 만든 사람의 기록은 7일 동안 보관</b>되고, <a href="/rank">순위</a>의 '최근 7일' 탭과 <a href="/profile">내 프로필</a>에서 볼 수 있어요. 자동 별명 기록은 그날만 보여요.</li><li>프로필을 만들기 전의 기록은 보관되지 않아요. 기록을 남기고 싶다면 먼저 프로필을 만들어 주세요.</li></ul></div>
<div class="card" id="bv" hidden></div>
<div class="card" id="bw"><h2>✏️ 글쓰기</h2><div id="bwf"></div></div>
<p><a class="btn" href="/board/eightsome">에잇섬 게시판 바로 가기</a></p>
<div class="btabs" id="btabs"></div>
<div id="bhelp" hidden><div class="card hguide"><h2>🛟 문의·복구 칸 안내</h2><ul class="list">
<li>이 칸의 글은 <b>모두 비밀글</b>이에요. 쓴 사람과 관리자만 볼 수 있어요.</li>
<li><b>이렇게 써 주세요:</b> 내 별명, 어떤 게임에서, 언제쯤, 무슨 일이 있었는지(예: '에잇섬 레벨이 사라졌어요', '코인이 줄었어요').</li>
<li><b>쓰면 안 돼요:</b> 전화번호·이메일·진짜 이름·학교·사는 곳. 관리자는 이런 걸 묻지 않아요.</li>
<li><b>복구 코드는 글에 절대 쓰지 마세요.</b> 관리자는 복구 코드를 묻지 않아요. 코드를 달라는 사람이 있으면 가짜예요.</li>
<li>프로필이 있으면 위 ✏️ 글쓰기에서 '🛟 문의·복구'를 골라 쓰면 돼요. <b>코드를 잃어버려 프로필을 못 연다면</b> 아래 복구 요청을 보내 주세요.</li></ul></div>
<div class="card hreq" id="hreq"><h2>🔑 복구 요청 <small class="muted">코드를 잃어버렸어요</small></h2><p class="muted">로그인 없이 보낼 수 있어요. 관리자가 예전 기록과 맞춰 보고, 맞으면 <b>새 복구 코드</b>를 답변으로 드려요. 하루 3번까지 보낼 수 있어요.</p>
<div class="bf" id="hrf"><label>잃어버린 별명 <input type="text" id="hn" maxlength="12" placeholder="예: 냥이왕" autocomplete="off"></label>
<label>주로 한 게임 <select id="hg"></select></label>
<label>마지막으로 한 날(대략) <select id="hl"><option value="today">오늘·어제</option><option value="week" selected>이번 주</option><option value="month">이번 달</option><option value="old">한 달보다 전</option><option value="idk">잘 모르겠어요</option></select></label>
<label>에잇섬 레벨·가진 스킨·코인 정도 <input type="text" id="hp" maxlength="80" placeholder="예: 에잇섬 7레벨, 우주인 스킨, 코인 40개쯤" autocomplete="off"></label>
<label>어떻게 잃어버렸나요? <select id="hw"><option value="newdev">기기를 바꿨어요</option><option value="wiped">기록·앱을 지웠어요</option><option value="browser">다른 브라우저·시크릿 창</option><option value="nonote">코드를 적어 두지 않았어요</option><option value="etc">기타</option></select></label>
<p class="muted">전화번호·이메일·진짜 이름은 적지 마세요. 적어도 올라가지 않아요.</p><button class="btn" type="button" id="hgo">복구 요청 보내기</button> <span class="bmsg" id="hm"></span></div>
<div class="hok" id="hok" hidden></div></div>
<div class="card" id="htk"><h2>📮 내 요청 보기</h2><p class="muted">복구 요청을 보낸 뒤 받은 <b>접수번호</b>와 <b>확인 문구</b>를 넣으면 관리자 답변을 볼 수 있어요.</p><div class="bf row2"><input type="text" id="ti" inputmode="numeric" maxlength="8" placeholder="접수번호" autocomplete="off"><input type="text" id="tp" maxlength="7" placeholder="확인 문구 6자" autocomplete="off" autocapitalize="characters"><button class="btn" type="button" id="tgo">보기</button></div><p id="tmine" class="muted"></p><div id="tv"></div></div></div>
<div class="card"><h2>글 목록</h2><ol id="bl" class="list blist"></ol><button class="share" type="button" id="bmore" hidden>더 보기</button></div>"""
BOARD_CSS = """.blist li{display:flex;gap:6px;flex-wrap:wrap;align-items:baseline}.blist a{font-weight:700}.blist small{color:var(--muted)}
#bwf input[type=text],#bwf textarea,.bf input[type=text],.bf select{width:100%;box-sizing:border-box;font:inherit;padding:9px 11px;border-radius:10px;border:2px solid #ffffff33;background:#0b0620;color:#fff;margin:4px 0}
#bwf textarea{min-height:120px}#bwf label{display:block;margin:6px 0;font-size:14px}.bbody{white-space:pre-wrap;word-break:break-word;line-height:1.7}.brep{margin-top:12px;padding:10px 12px;border-left:4px solid var(--y);background:#ffd23f12;border-radius:8px;white-space:pre-wrap}
.bmsg{color:#ff8fb1;font-size:14px}.btabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 -4px}.btabs button{font:inherit;font-size:14px;padding:6px 11px;border-radius:999px;border:2px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer}.btabs button.on{border-color:var(--y);color:var(--y)}.bcat{font-size:12px;color:var(--y)}#bwf select{font:inherit;padding:7px 9px;border-radius:10px;background:#0b0620;color:#fff;border:2px solid #ffffff33;margin:4px 0}
.bf label{display:block;margin:8px 0;font-size:14px;font-weight:700}.bf select{padding:9px 11px}.bf .muted{font-weight:400}.bf.row2{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.bf.row2 input{flex:1 1 120px;width:auto;margin:0}
.hguide{border-color:#ff8fb166;background:linear-gradient(180deg,#ff3d7f14,transparent)}.hreq{border-color:#ffd23f55}.hok{margin-top:12px;padding:14px;border-radius:14px;background:#3ddc8414;border:2px solid #3ddc8466;line-height:1.7}
.hok .hcode{display:inline-block;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Noto Sans Mono",monospace;font-weight:700;font-size:20px;letter-spacing:2px;color:var(--y);background:#0b0620;border-radius:10px;padding:8px 12px;margin:4px 0}.btabs button.hb{border-color:#ff8fb188}.btabs button.hb.on{border-color:var(--y)}"""
BOARD_JS = r"""(function(){const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const code=()=>window.Profile&&Profile.code(),post=async b=>{let r;try{r=await fetch('/api/board',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})}catch(e){return {msg:'인터넷 연결을 확인해 주세요.',_s:0}}let j={};try{j=await r.json()}catch(e){}j._s=r.status;return j};
if(/^isle/.test(new URLSearchParams(location.search).get('c')||''))location.replace('/board/eightsome'+location.search);
const CAT={help:'🛟 문의·복구','':'전체',guide:'📖 공략',brag:'🏆 뽐내기',make:'🛠️ 게임 만들기 팁',free:'💬 자유'};let cat=(new URLSearchParams(location.search).get('c')||'');if(!(cat in CAT))cat='';
function tabs(){$('btabs').innerHTML=Object.keys(CAT).map(k=>`<button type="button" data-t="${k}" class="${k===cat?'on':''}${k==='help'?' hb':''}">${CAT[k]}</button>`).join('');$('bhelp').hidden=cat!=='help';$('btabs').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{cat=b.dataset.t;history.replaceState(null,'',cat?'?c='+cat:'/board');tabs();list();const s=$('bc');if(s&&cat){s.value=cat;s.onchange&&s.onchange()}})}
let pg=0,lseq=0;async function list(more){const sq=++lseq;if(!more){pg=0;$('bl').innerHTML=''}$('bmore').disabled=true;try{const j=await (await fetch('/api/board?page='+pg+(cat?'&cat='+cat:''))).json();if(sq!==lseq)return;$('bmore').disabled=false;
 $('bl').insertAdjacentHTML('beforeend',j.list.map(p=>`<li>${cat?'':`<span class="bcat">${CAT[p.cat]||''}</span>`}<a href="?p=${p.id}" data-p="${p.id}">${esc(p.title)}</a>${p.replied?' <span class="tag">답변</span>':''} <small>${esc(p.nick)} · ${esc(p.created)}</small></li>`).join('')||(more?'':'<li class="muted">아직 글이 없어요. 첫 글을 남겨 보세요!</li>'));$('bmore').hidden=!j.more;pg++}catch(e){if(sq!==lseq)return;$('bmore').disabled=false;$('bl').innerHTML='<li class="muted">목록을 불러오지 못했어요.</li>'}}
async function view(id){const v=$('bv');const j=await post({a:'read',id,code:code()});v.hidden=false;
 if(!j.id){v.innerHTML='<p class="muted">'+esc(j.msg||'글을 볼 수 없어요.')+'</p>';return}
 v.innerHTML=`<h2>${j.secret?'🔒 ':''}${esc(j.title)}</h2><small class="muted">${esc(j.nick)} · ${esc(j.created)}</small><p class="bbody">${esc(j.body)}</p>${j.reply?`<div class="brep"><b>🔧 관리자 답변</b> <small class="muted">${esc(j.replied_at||'')}</small>\n${esc(j.reply)}</div>`:''}
 <p><button class="share" type="button" data-r="1">🚨 신고</button> ${j.mine?'<button class="share" type="button" data-d="1">삭제</button>':''} <button class="share" type="button" data-c="1">닫기</button></p><p class="bmsg"></p>`;
 v.querySelector('[data-r]').onclick=async()=>{if(!confirm('이용 지침을 어긴 글로 신고할까요?'))return;const r=await post({a:'report',id});v.querySelector('.bmsg').textContent=r.msg||'신고했어요.'};
 const d=v.querySelector('[data-d]');if(d)d.onclick=async()=>{if(!confirm('이 글을 지울까요?'))return;const r=await post({a:'del',id,code:code()});if(!r.ok){v.querySelector('.bmsg').textContent=r.msg||'지우지 못했어요. 잠시 뒤 다시 해 주세요.';return}v.hidden=true;history.replaceState(null,'','/board');list()};
 v.querySelector('[data-c]').onclick=()=>{v.hidden=true;history.replaceState(null,'','/board')};scrollTo(0,0)}
function form(){const f=$('bwf'),c=code(),n=window.Profile&&Profile.nick();
 if(!c||!n){f.innerHTML='<p>글을 쓰려면 <b>프로필(별명 + 복구 코드)</b>이 있어야 해요.</p><p><a class="btn" href="/profile">👤 프로필 만들기</a></p><p class="muted">복구 코드를 잃어버렸나요? → <a href="/board?c=help#hreq"><b>🛟 복구 요청</b></a> (로그인 없이 보낼 수 있어요)</p>';return}
 f.innerHTML=`<p class="muted">작성자: <b>${esc(n)}</b></p><select id="bc" aria-label="게시판 칸"><option value="help">🛟 문의·복구 (늘 비밀글)</option><option value="guide">📖 공략</option><option value="brag">🏆 뽐내기 (점수·기록 자랑)</option><option value="make">🛠️ 게임 만들기 팁</option><option value="free">💬 자유</option></select><input type="text" id="bt" maxlength="40" placeholder="제목 (2~40자)"><textarea id="bb" maxlength="1000" placeholder="내용 (2~1000자). 개인정보·링크·욕설은 올라가지 않아요."></textarea>
 <label><input type="checkbox" id="bs"> 🔒 비밀글 (나와 관리자만 보기 · 복구 코드 문의는 꼭 비밀글로)</label><label><input type="checkbox" id="ba"> <a href="/board-rules" target="_blank">이용 지침</a>을 읽었고 지킬게요</label><button class="btn" type="button" id="bgo">올리기</button> <span class="bmsg" id="bm"></span>`;
 $('bc').onchange=()=>{const h=$('bc').value==='help';$('bs').disabled=h;if(h)$('bs').checked=true};$('bc').value=cat==='help'?'help':'guide';$('bc').onchange();
 $('bgo').onclick=async()=>{if(!$('ba').checked){$('bm').textContent='이용 지침 동의에 체크해 주세요.';return}$('bgo').disabled=true;
  const j=await post({a:'write',code:c,title:$('bt').value,body:$('bb').value,secret:$('bs').checked,cat:$('bc').value});$('bgo').disabled=false;
  if(j.ok){$('bt').value='';$('bb').value='';$('bm').textContent='올렸어요!';list();if(j.id)view(j.id)}else $('bm').textContent=j.msg||'올리지 못했어요.'}}
$('bl').onclick=e=>{const a=e.target.closest('[data-p]');if(!a)return;e.preventDefault();history.replaceState(null,'','?p='+a.dataset.p);view(+a.dataset.p)};$('bmore').onclick=()=>list(true);
// 문의·복구: 프로필 없는 복구 요청 + 접수번호·확인 문구로 내 요청 보기. 받은 번호·문구는 이 기기에도 적어 둔다(nr_helpreq)
const HK='nr_helpreq',mine=()=>{try{return JSON.parse(localStorage.getItem(HK)||'[]')}catch(e){return[]}};
$('hg').innerHTML=(window.BGN||[]).map(g=>`<option value="${esc(g[0])}">${esc(g[1])}</option>`).join('')+'<option value="etc">기타·여러 게임</option>';
function showMine(){const m=mine();$('tmine').innerHTML=m.length?'이 기기에서 보낸 요청: '+m.map(x=>`<button type="button" class="share" data-tk="${x.id}|${esc(x.p)}">#${x.id}</button>`).join(' '):'';$('tmine').querySelectorAll('[data-tk]').forEach(b=>b.onclick=()=>{const[i,p]=b.dataset.tk.split('|');$('ti').value=i;$('tp').value=p;ticket()})}
$('hgo').onclick=async()=>{const g=$('hg');$('hgo').disabled=true;$('hm').textContent='';
 const j=await post({a:'req',nick:$('hn').value,game:g.value,gname:g.options[g.selectedIndex]?g.options[g.selectedIndex].text:'',last:$('hl').value,prog:$('hp').value,why:$('hw').value});$('hgo').disabled=false;
 if(!j.ok){$('hm').textContent=j.msg||'보내지 못했어요.';return}
 try{const m=mine().filter(x=>x.id!==j.id);m.unshift({id:j.id,p:j.phrase});localStorage.setItem(HK,JSON.stringify(m.slice(0,5)))}catch(e){}
 $('hrf').hidden=true;const o=$('hok');o.hidden=false;o.innerHTML=`<b>✅ 복구 요청을 받았어요!</b><br>접수번호 <span class="hcode">#${j.id}</span><br>확인 문구 <span class="hcode">${esc(j.phrase)}</span><br><b>이 두 개를 종이에 적거나 화면을 찍어 두세요.</b> 확인 문구는 지금 한 번만 보여요(이 기기에도 적어 뒀어요). 관리자가 확인하면 아래 '내 요청 보기'에서 답변을 볼 수 있어요.`;$('ti').value=j.id;$('tp').value=j.phrase;showMine()};
async function ticket(){const id=+$('ti').value.replace(/\D/g,''),p=$('tp').value.trim(),v=$('tv');if(!id||!p){v.innerHTML='<p class="bmsg">접수번호와 확인 문구를 넣어 주세요.</p>';return}
 const j=await post({a:'ticket',id,phrase:p});if(!j.id){v.innerHTML='<p class="bmsg">'+esc(j.msg||'찾지 못했어요.')+'</p>';return}
 const code=/[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/.test(j.reply||'');
 v.innerHTML=`<h3>#${j.id} ${esc(j.title)}</h3><small class="muted">${esc(j.created)}</small><p class="bbody">${esc(j.body)}</p>`+(j.reply?`<div class="brep"><b>🔧 관리자 답변</b> <small class="muted">${esc(j.replied_at||'')}</small>\n${esc(j.reply)}</div>${code?'<p><a class="btn" href="/profile">👤 프로필에서 코드 넣기</a> <button class="share" type="button" id="tdn">✅ 코드 받아 적었어요 (답변에서 지우기)</button></p>':''}`:'<p class="muted">⏳ 아직 답변이 없어요. 관리자가 확인하면 여기에 답변이 보여요.</p>');
 const d=$('tdn');if(d)d.onclick=async()=>{if(!confirm('새 복구 코드를 종이·사진으로 남겼나요? 지우면 다시 볼 수 없어요.'))return;await post({a:'tdone',id,phrase:p});ticket()}}
$('tgo').onclick=ticket;showMine();
form();tabs();{const s=$('bc');if(s&&cat){s.value=cat;s.onchange&&s.onchange()}}list();if(cat==='help'&&location.hash==='#hreq')setTimeout(()=>$('hreq').scrollIntoView(),50);const q=+new URLSearchParams(location.search).get('p');if(q)view(q)})();"""
ADMIN_SKYFB = """<div class="card"><h2>🪁 끊어진 하늘 의견</h2><p class="muted">게임 안 「의견 보내기」로 온 의견이에요. 장·섬·레벨·직업·기기가 같이 와요. 차단하면 그 사람(프로필, 익명이면 그 기기)은 의견·게시판·순위·서버 저장이 모두 막혀요.</p><div class="row"><select id="fch" style="background:#0b0620;color:#fff;border:2px solid #ffffff33;border-radius:9px;padding:6px"><option value="0">모든 장</option><option value="1">1장</option><option value="2">2장</option><option value="3">3장</option><option value="4">4장</option><option value="5">5장</option><option value="6">6장</option><option value="7">7장</option><option value="8">떠도는 섬</option></select><select id="ftg" style="background:#0b0620;color:#fff;border:2px solid #ffffff33;border-radius:9px;padding:6px"><option value="">모든 태그</option><option value="bug">버그</option><option value="hard">너무 어려움</option><option value="easy">너무 쉬움</option><option value="dull">지루함</option><option value="good">좋아요</option><option value="idea">제안</option></select><button class="share" type="button" id="fbl">불러오기</button></div><div id="fbs"></div><div id="fba"></div><button class="share" type="button" id="fbm" hidden>더 보기</button></div>"""
ADMIN_SKYFB_JS = r"""(function(){const $=i=>document.getElementById(i),ak=$('ak'),esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)alert(j.msg||('오류 '+r.status));return r.ok?j:null};
const TN={bug:'🐞버그',hard:'😵어려움',easy:'😴쉬움',dull:'🥱지루함',good:'😍좋아요',idea:'💡제안'},CN={warden:'방패지기',drifter:'떠돌이 검객',windcaller:'바람술사',trapper:'덫사냥꾼',ringer:'종지기'},WN={end:'장 끝',boss:'보스 뒤',die:'쓰러짐',lv:'레벨',menu:'메뉴'};
let pg=0;async function load(more){if(!more){pg=0;$('fba').innerHTML=''}const j=await api({a:'skyfb',page:pg,ch:+$('fch').value,tag:$('ftg').value});if(!j)return;pg++;$('fbm').hidden=!j.more;
 if(!more)$('fbs').innerHTML=j.sum.length?'<table style="width:100%;font-size:13px;margin:8px 0"><tr><th>장</th><th>의견</th><th>별점</th><th>버그</th><th>어려움</th><th>지루함</th></tr>'+j.sum.map(r=>`<tr style="text-align:center"><td>${r.ch===8?'떠도는 섬':r.ch+'장'}</td><td>${r.n}</td><td>${r.star}</td><td>${r.bug}</td><td>${r.hard}</td><td>${r.dull}</td></tr>`).join('')+'</table>':'<p class="muted">아직 의견이 없어요.</p>';
 j.list.forEach(f=>{const c=f.ctx||{},el=document.createElement('div');el.className='ap';el.innerHTML=`<h3>#${f.id} ${'★'.repeat(f.star)}${'☆'.repeat(5-f.star)} ${(f.tags||'').split(',').filter(Boolean).map(t=>TN[t]||t).join(' ')} ${f.hidden?'<span class="tag">숨김</span>':''}</h3><small class="muted">${esc(f.nick)}${f.anon?'(기기)':''} · ${esc(f.created)} · ${c.ch===8?'떠도는 섬':c.ch+'장'} ${esc(c.isle)} · ${c.lv}레벨 ${esc(CN[c.cls]||c.cls)} · ${['보통','먹구름','폭풍'][c.diff||0]} · ${Math.round((c.play||0)/60)}분 · ${c.dev==='pc'?'PC':'폰'} · ${esc(WN[c.why]||c.why)}${f.post?' · 게시판 #'+f.post:''}${f.ban?' · <b>제한 ~'+esc(f.ban)+'</b>':''}</small><p class="bbody">${esc(f.text)}</p>
 <div class="row"><button class="share" data-x="hide">${f.hidden?'다시 보이기':'숨기기'}</button><button class="share" data-x="b7">7일 차단</button><button class="share" data-x="b0">영구 차단</button><button class="share" data-x="ub">차단 풀기</button></div>`;
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const x=b.dataset.x;let r;
  if(x==='hide')r=await api({a:'fbhide',id:f.id,on:!f.hidden});
  else{if(!confirm(esc(f.nick)+(x==='ub'?' 님 차단을 풀까요?':x==='b7'?' 님을 7일 차단할까요? (의견·게시판·순위·서버 저장)':' 님을 영구 차단할까요? 이 사람 의견도 모두 숨겨요.')))return;r=await api({a:'fbban',id:f.id,days:x==='ub'?0:x==='b7'?7:9999,hideAll:x==='b0'})}
  if(r)load()});$('fba').appendChild(el)})}
$('fbl').onclick=()=>load();$('fbm').onclick=()=>load(true);$('fch').onchange=$('ftg').onchange=()=>load()})();"""

# 문의·복구(2026-12-15 BK '복구 요청 관리할 게시판'): 답변 안 한 것 먼저, 주장한 별명의 프로필 요약으로 본인 확인 → 새 코드는 그 글 비밀 답변에만
ADMIN_HELP = """<div class="card ahelp"><h2>🛟 문의·복구 <span class="hcnt" id="hcnt"></span></h2><p class="muted">게시판 '문의·복구' 칸 글이에요(늘 비밀글). <b>복구 요청</b>은 코드를 잃어버린 사람이 로그인 없이 보낸 것이고, 접수번호+확인 문구를 가진 사람만 답변을 봐요.</p>
<details class="hgd"><summary>🔎 확인 질문 가이드 (새 코드 주기 전에 꼭)</summary><ul class="list">
<li><b>맞춰 보기:</b> 적어 준 게임·마지막 날·코인·스킨·레벨을 아래 프로필 요약(출석 날 수, 코인, 스킨 수, 마지막 저장, 게임별 판 수)과 비교해요. 두세 가지가 대충 맞으면 발급해요.</li>
<li><b>조심:</b> 같은 이름 프로필이 <b>오늘·어제도 저장</b>됐는데 '오래전에 잃어버렸다'고 하면, 주인이 아직 쓰고 있을 수 있어요. 발급하면 주인 코드가 바로 무효가 돼요.</li>
<li><b>애매하면 더 물어보기:</b> 답변에 '처음 고른 아바타는?', '가장 많이 한 게임 두 개는?', '산 칭호·스킨 이름 하나?'처럼 기록으로 확인할 수 있는 것만 물어요. 전화번호·이메일·진짜 이름·학교·복구 코드는 <b>절대 묻지 않아요</b>.</li>
<li>에잇섬 레벨·경험치는 프로필 요약에 보여요(12/15부터 서버에 같이 저장). 그 전에 한 기록이나 프로필 없이 한 기록은 '레벨 기록 없음'일 수 있어서, 그땐 에잇섬 판 수·마지막 날로 봐요.</li>
<li>새 코드는 그 글의 비밀 답변에만 들어가고, 관리자 작업 기록에는 남지 않아요. 요청한 사람이 받아 적으면 답변에서 지울 수 있어요.</li></ul></details>
<button class="share" type="button" id="hpl">불러오기</button><div id="hpa"></div><button class="share" type="button" id="hpm" hidden>더 보기</button></div>"""
ADMIN_HELP_JS = r"""(function(){const $=i=>document.getElementById(i),ak=$('ak'),esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)alert(j.msg||('오류 '+r.status));return r.ok?j:null};
const GN=g=>(window.AHG||{})[g]||g;
const cand=(c,p)=>`<div class="hc"><b>${esc(c.nick)}</b> <small class="muted">${c.isle?'🏝️ 에잇섬 '+(c.isle.lv?c.isle.lv+'레벨 · ':'')+c.isle.xp+'xp':'🏝️ 에잇섬 레벨 기록 없음'}</small>
 <div class="hk"><span>출석 <b>${c.days}</b>일</span><span>연속 ${c.streak}</span><span>🪙 <b>${c.coins}</b></span><span>스킨 ${c.skins} · 아이템 ${c.items}</span><span>마지막 저장 <b>${esc(c.updated)}</b></span>${c.last?`<span>마지막 출석 ${esc(c.last)}</span>`:''}</div>
 <div class="hk">${c.games.length?c.games.map(g=>`<span>${esc(GN(g.game))} ${g.n}판 <small>${esc(g.first)}~${esc(g.last)}</small></span>`).join(''):'<span class="muted">게임 판 기록 없음</span>'}</div>
 <button class="share" type="button" data-iss="${esc(c.h)}">🔑 이 별명 새 복구 코드 발급 → 답변에 넣기</button></div>`;
let pg=0;async function load(more){if(!more){pg=0;$('hpa').innerHTML=''}const j=await api({a:'help',page:pg});if(!j)return;pg++;$('hpm').hidden=!j.more;$('hcnt').textContent=j.open?'답변 기다림 '+j.open:'';
 if(!j.list.length&&!more)$('hpa').innerHTML='<p class="muted">아직 문의·복구 글이 없어요.</p>';
 j.list.forEach(p=>{const el=document.createElement('div');el.className='ap hp'+(p.reply?'':' wait');
  el.innerHTML=`<h3>#${p.id} ${p.req?'<span class="tag">🔑 복구 요청 · 프로필 없음</span>':'<span class="tag">프로필 글</span>'} ${p.reply?'<span class="tag">답변함</span>':'<span class="tag hw">⏳ 답변 기다림</span>'} ${esc(p.title)}</h3><small class="muted">${esc(p.req?'주장한 별명: '+p.claim:p.nick)} · ${esc(p.created)}${p.hidden?' · 숨김':''}</small><p class="bbody">${esc(p.body)}</p>
  <div class="hcs"><b>${p.req?'이 이름의 프로필':'쓴 사람·같은 이름 프로필'}</b> ${p.cand.length?'':'<span class="tag hw">⚠️ 이 이름의 프로필이 없어요 (이름을 다시 물어보세요)</span>'}${p.cand.map(c=>cand(c,p)).join('')}</div>
  <textarea class="rp" maxlength="1000" placeholder="답변(요청한 사람만 봐요). 더 물어볼 게 있으면 여기에 써요.">${esc(p.reply||'')}</textarea>
  <div class="row"><button class="share" data-x="reply">✏️ 답변 저장</button><button class="share" data-x="hide">${p.hidden?'다시 보이기':'숨기기'}</button><button class="share" data-x="del">삭제</button></div>`;
  el.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const x=b.dataset.x;let r;
   if(x==='reply')r=await api({a:'reply',id:p.id,text:el.querySelector('.rp').value});
   if(x==='hide')r=await api({a:'phide',id:p.id,on:!p.hidden});
   if(x==='del'){if(!confirm('글 #'+p.id+'을 지울까요?'))return;r=await api({a:'pdel',id:p.id})}
   if(r)load()});
  el.querySelectorAll('[data-iss]').forEach(b=>b.onclick=async()=>{const c=p.cand.find(c=>c.h===b.dataset.iss);if(!confirm((c?c.nick:'')+' 프로필에 새 복구 코드를 만들까요?\n\n• 확인 질문 가이드대로 맞춰 봤나요?\n• 옛 코드는 바로 무효가 돼요(지금 쓰는 기기도 다시 넣어야 해요).\n• 새 코드는 글 #'+p.id+' 비밀 답변에만 들어가요.'))return;
   const pre=el.querySelector('.rp').value.trim(),r=await api({a:'helpissue',id:p.id,h:b.dataset.iss,text:p.reply&&pre===p.reply?'':pre});if(r){alert(r.msg);load()}});
  $('hpa').appendChild(el)})}
$('hpl').onclick=()=>load();$('hpm').onclick=()=>load(true);if(ak.value)load()})();"""

ADMIN_BOARD = """<div class="card" id="aisle"><h2>에잇섬 유저 현황</h2><p class="muted">병사 등록(프로필)을 하고 경험치가 있는 사람만 보여요. 등록 안 한 사람은 위 '게임별 이용자' 숫자에만 있어요. 별명의 '기록 사본'을 누르면 날짜별로 되돌릴 수 있어요(되돌리기 직전 모습도 남아요).</p><button class="share" type="button" id="iul">불러오기</button> <button class="share" type="button" id="iut">지운 프로필(30일)</button><div id="ius" class="ast"></div><div id="iua" class="agt"></div><button class="share" type="button" id="ium" hidden>더 보기</button><div id="iuh"></div></div>
<div class="card" id="anote"><h2>에잇섬 공지 쓰기</h2><input id="ant" maxlength="40" placeholder="제목" style="width:100%;box-sizing:border-box;font:inherit;padding:9px;border-radius:9px;border:2px solid #ffffff33;background:#0b0620;color:#fff"><textarea id="anb" maxlength="2000" placeholder="내용" style="width:100%;box-sizing:border-box;min-height:90px;margin:6px 0;font:inherit;padding:9px;border-radius:9px;border:2px solid #ffffff33;background:#0b0620;color:#fff"></textarea><label><input type="checkbox" id="anp" checked> 맨 위에 고정</label> <button class="share" type="button" id="ang">올리기</button> <span id="anm" class="muted"></span></div>
<div class="card"><h2>💬 게시판 관리</h2><p class="muted">자동 숨김(신고 3번) 글이 맨 위에 와요. 비밀글 내용도 여기서 보여요. 텔레그램에서 '게시판', '답 번호 내용'으로도 볼 수 있어요.</p><select id="bpg" style="font:inherit;padding:6px;border-radius:8px;background:#0b0620;color:#fff"><option value="isle1">에잇섬: 답 기다리는 글</option><option value="isle">에잇섬: 전체</option><option value="">5락실 전체</option></select> <button class="share" type="button" id="bpl">불러오기</button><div id="bpa"></div><button class="share" type="button" id="bpm" hidden>더 보기</button></div>"""
ADMIN_Q = """<div class="card"><h2>💡 질문 제안</h2><p class="muted">사용자가 🪙10으로 제안한 밸런스 질문이에요. 채택하면 그 사람에게 칭호 「출제자」와 🪙10을 돌려줘요. 사이트에 올리는 건 질문 목록에 따로 넣어야 해요(채택한 질문을 알려 주시면 넣어 드려요).</p><button class="share" type="button" id="aql">불러오기</button><div id="aqa"></div></div>"""
ADMIN_Q_JS = r"""(function(){const $=i=>document.getElementById(i),ak=$('ak'),esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)alert(j.msg||('오류 '+r.status));return r.ok?j:null};
async function load(){const j=await api({a:'qprops'});if(!j)return;$('aqa').innerHTML=j.list.length?j.list.map(q=>`<div class="ap"><b>${esc(q.a)}</b> vs <b>${esc(q.b)}</b><br><small class="muted">${esc(q.nick)} · ${esc(q.created)} · ${q.st===1?'✅ 채택':q.st===2?'반려':'대기'}</small>${q.st?'':`<div class="row"><button class="share" data-qa="${q.id}">채택</button><button class="share" data-qr="${q.id}">반려</button></div>`}</div>`).join(''):'<p class="muted">아직 제안이 없어요.</p>';
 $('aqa').querySelectorAll('[data-qa],[data-qr]').forEach(b=>b.onclick=async()=>{const ad=!!b.dataset.qa;if(!confirm(ad?'이 질문을 채택할까요?':'반려할까요?'))return;const r=await api({a:ad?'qadopt':'qreject',id:+(b.dataset.qa||b.dataset.qr)});if(r){if(r.msg)alert(r.msg);load()}})}
$('aql').onclick=load})();"""
ADMIN_BOARD_JS = r"""(function(){const $=i=>document.getElementById(i),ak=$('ak'),esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async b=>{const r=await fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':ak.value},body:JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){}if(!r.ok)alert(j.msg||('오류 '+r.status));return r.ok?j:null};
const CN={isleq:'질문',islebug:'버그',isleidea:'건의',islenote:'공지'};let pg=0;const st=p=>p.hidden===2?'<span class="tag">신고로 자동 숨김</span>':p.hidden?'<span class="tag">숨김</span>':'';
async function load(more){if(!more){pg=0;$('bpa').innerHTML=''}const G=$('bpg').value,j=await api({a:'posts',page:pg,grp:G?'isle':'',open:G==='isle1'});if(!j)return;if(!pg&&!j.list.length)$('bpa').innerHTML='<p class="muted">없어요.</p>';pg++;$('bpm').hidden=!j.more;
 j.list.forEach(p=>{const el=document.createElement('div');el.className='ap';el.innerHTML=`<h3>#${p.id} ${CN[p.cat]?'<small>['+CN[p.cat]+']</small> ':''}${p.secret?'🔒 ':''}${esc(p.title)} ${st(p)}${p.done?' <span class="tag">해결됨</span>':''}${p.pin?' <span class="tag">고정</span>':''}</h3><small class="muted">${esc(p.nick)} · ${esc(p.created)} · 신고 ${p.reports}${p.up?' · 나도 '+p.up:''}${p.ban?' · <b>글쓰기 제한 ~'+esc(p.ban)+'</b>':''}</small><p class="bbody">${esc(p.body)}</p>${p.info?'<p class="muted" style="font-size:13px">기기: '+esc(p.info)+'</p>':''}${(p.cms||[]).map(c=>`<div style="border-left:3px solid #ffffff33;padding:4px 10px;margin:6px 0"><small class="muted">${esc(c.nick)} · ${esc(c.created)} · 신고 ${c.reports}${c.hidden?' · 숨김':''}${c.ban?' · 제한 ~'+esc(c.ban):''}</small><br>${esc(c.body)}<br><button class="share" data-c="${c.id}" data-k="chide" data-on="${c.hidden?0:1}">${c.hidden?'보이기':'숨기기'}</button> <button class="share" data-c="${c.id}" data-k="cdel">삭제</button> <button class="share" data-c="${c.id}" data-k="cban">7일 제한</button></div>`).join('')}
 <textarea class="rp" maxlength="1000" placeholder="관리자 답변(비밀글이면 작성자만 봐요)" style="width:100%;box-sizing:border-box;min-height:60px;background:#0b0620;color:#fff;border:2px solid #ffffff33;border-radius:9px;padding:8px">${esc(p.reply||'')}</textarea>
 <div class="row"><button class="share" data-x="reply">답변 저장</button>${CN[p.cat]?`<button class="share" data-x="done">${p.done?'해결 취소':'해결됨'}</button><button class="share" data-x="pin">${p.pin?'고정 풀기':'맨 위 고정'}</button>`:''}<button class="share" data-x="hide">${p.hidden?'다시 보이기':'숨기기'}</button><button class="share" data-x="del">삭제</button><button class="share" data-x="b7">7일 제한</button><button class="share" data-x="b0">영구 제한</button><button class="share" data-x="ub">제한 풀기</button></div>`;
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const x=b.dataset.x;let r;
  if(x==='reply')r=await api({a:'reply',id:p.id,text:el.querySelector('.rp').value});
  if(x==='hide')r=await api({a:'phide',id:p.id,on:!p.hidden});
  if(x==='done')r=await api({a:'pdone',id:p.id,on:!p.done});if(x==='pin')r=await api({a:'pin',id:p.id,on:!p.pin});
  if(x==='del'){if(!confirm('글 #'+p.id+'을 지울까요?'))return;r=await api({a:'pdel',id:p.id})}
  if(x==='b7'||x==='b0'||x==='ub'){if(!confirm(esc(p.nick)+' 님의 글쓰기를 '+(x==='ub'?'풀까요?':x==='b7'?'7일 제한할까요?':'영구 제한할까요?')))return;r=await api({a:'ban',id:p.id,days:x==='ub'?0:x==='b7'?7:9999})}
  if(r)load()});
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{const k=b.dataset.k;if(k!=='chide'&&!confirm(k==='cdel'?'댓글을 지울까요?':'이 사람의 글쓰기를 7일 제한할까요?'))return;if(await api({a:k,id:+b.dataset.c,on:b.dataset.on==='1',days:7}))load()});$('bpa').appendChild(el)})}
$('bpl').onclick=$('bpg').onchange=()=>load();$('bpm').onclick=()=>load(true);
$('ang').onclick=async()=>{if(!confirm('에잇섬 게시판에 공지를 올릴까요?'))return;const r=await api({a:'notice',title:$('ant').value,body:$('anb').value,pin:$('anp').checked});if(r){$('ant').value=$('anb').value='';$('anm').textContent='올렸어요(#'+r.id+')'}};
// 에잇섬 유저 현황 + 기록 사본으로 되돌리기
let ip=0;async function users(more){if(!more)ip=0;const j=await api({a:'isle',page:ip});if(!j)return;ip++;$('ium').hidden=!j.more;const s=j.sum||{},k=j.keep||{};
 $('ius').innerHTML=`<span>등록 병사 <b>${s.n||0}</b>명</span><span>오늘 <b>${s.today||0}</b></span><span>최근 7일 <b>${s.d7||0}</b></span><span>끝낸 판 합계 <b>${s.m||0}</b></span><span>사본이 있는 사람 <b>${k.k||0}</b>${k.kd?' (마지막 '+esc(k.kd)+')':''}</span><span>휴지통 <b>${k.t||0}</b></span>`+(j.lv||[]).map(l=>`<span>레벨 ${l.lv}: ${l.n}명</span>`).join('');
 const rows=j.list.map(u=>`<tr><td>${esc(u.nick)}</td><td>${u.lv}</td><td>${u.xp}</td><td>${u.m}</td><td>${u.w}</td><td>${esc(u.updated)}</td><td><button data-h="${u.h}" data-n="${esc(u.nick)}">기록 사본</button></td></tr>`).join('');
 if(more)$('iua').querySelector('table').insertAdjacentHTML('beforeend',rows);else $('iua').innerHTML=rows?'<table><tr><th>별명</th><th>레벨</th><th>경험치</th><th>판</th><th>1위</th><th>마지막 저장</th><th></th></tr>'+rows+'</table>':'<p class="muted">아직 없어요.</p>'}
async function hist(h,n){const j=await api({a:'phist',h});if(!j)return;const f=x=>x.isle?`레벨 ${x.isle.lv} · 경험치 ${x.isle.xp} · ${x.isle.m}판`:'에잇섬 기록 없음';$('iuh').innerHTML=`<div class="ap"><h3>${esc(n)} 기록 사본</h3>`+(j.list.length?j.list.map(x=>`<div class="row"><span>${esc(x.day)} ${x.why==='day'?'첫 저장 전':'관리자 작업 전'} · ${f(x)} · 코인 ${x.coins} · 물건 ${x.items}</span><button class="share" data-d="${esc(x.day)}" data-w="${esc(x.why)}">이때로 되돌리기</button></div>`).join(''):'<p class="muted">아직 사본이 없어요. 하루 첫 저장 때마다 그 전날 모습이 한 벌씩 남아요.</p>')+'</div>';
 $('iuh').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm(n+' 님의 기록을 '+b.dataset.d+' 모습으로 되돌릴까요? 에잇섬 레벨은 그 사람 기기에 더 높은 기록이 있으면 높은 쪽이 남아요.'))return;const r=await api({a:'prestore',h,day:b.dataset.d,why:b.dataset.w});if(r){alert('되돌렸어요.');hist(h,n)}})}
$('iul').onclick=()=>users();$('ium').onclick=()=>users(true);$('iua').onclick=e=>{const b=e.target.closest('[data-h]');if(b)hist(b.dataset.h,b.dataset.n)};
$('iut').onclick=async()=>{const j=await api({a:'trash'});if(!j)return;$('iuh').innerHTML='<div class="ap"><h3>지운 프로필(30일 안)</h3>'+(j.list.map(x=>`<div class="row"><span>${esc(x.nick)} · ${esc(x.day)}에 지움${x.lv?' · 레벨 '+x.lv:''}</span><button class="share" data-u="${x.h}">되살리기</button></div>`).join('')||'<p class="muted">없어요.</p>')+'</div>';$('iuh').querySelectorAll('[data-u]').forEach(b=>b.onclick=async()=>{if(!confirm('되살릴까요?'))return;const r=await api({a:'untrash',h:b.dataset.u});if(r){alert(r.msg);$('iut').onclick()}})}})();"""

# 내 최근 7일 기록(프로필 있는 사람만 서버에 7일 보관, functions/api/score.js pscores)
MYREC_BODY = """<div class="card" id="myrec"><h2>내 최근 7일 기록</h2><p class="muted">프로필이 있는 상태로 세운 순위 게임 기록이 7일 동안 보관돼요. 8일이 지난 기록은 자동으로 지워져요.</p><div id="mrl" class="muted">불러오는 중…</div></div>"""
MYREC_JS = r"""(async function(){const el=document.getElementById('mrl');const c=window.Profile&&Profile.code();if(!c){el.innerHTML='프로필을 만들면 이때부터 기록이 7일 동안 보관돼요.';return}
try{const r=await fetch('/api/score',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a:'mine',code:c})});const j=await r.json();const L=j.list||[];
if(!L.length){el.innerHTML='아직 보관된 기록이 없어요. 순위 게임을 해 보세요!';return}const by={};L.forEach(x=>(by[x.game]=by[x.game]||[]).push(x));
el.innerHTML=Object.keys(by).filter(g=>GN[g]).map(g=>{const a=by[g],best=Math.max(...a.map(x=>x.score));return '<p style="margin:10px 0 4px;color:var(--ink)"><b>'+(GN[g]||g)+'</b> · 7일 최고 <b>'+best.toLocaleString()+'점</b></p><small>'+a.map(x=>x.day.slice(5)+' '+x.score.toLocaleString()+'점').join(' · ')+'</small>'}).join('')}catch(e){el.textContent='기록을 불러오지 못했어요.'}})();"""

PROFILE_PAGE_JS = r"""
Profile.page=function(pg){if(pg._busy)return;const own=(window.Bonus&&Bonus.state().own)||{},n=Profile.nick(),code=Profile.code();
 const cur=n?n.split(' ')[0]:'🐱',name=n?n.slice(n.indexOf(' ')+1):'';
 pg.querySelector('.pv').innerHTML=`<span class="pav${window.Bonus&&Bonus.allAv()?' gold':''}">${n?(window.Bonus&&Bonus.frame()?'<span class="fr fr'+Bonus.frame()+'">'+cur+'</span>':cur):'<i class="pnone"></i>'}</span><b>${n?name:'아직 별명이 없어요'}${n&&window.Bonus&&Bonus.title()?' <span class="ttl">「'+Bonus.title().name+'」</span>':''}</b><small>${n?(window.Bonus&&Bonus.frame()&&!code?'복구 코드를 만들면 순위에도 테두리가 보여요':'순위에 이렇게 보여요'):'지금은 자동 별명: '+myNick()}</small>`;
 const sel=pg.dataset.av||cur;pg.dataset.av=sel;
 const mo=window.Bonus?Bonus.month():'',gone=a=>{const l=AV_LIMITED.find(x=>x[0]===a);return l&&l[3]!==mo&&!own['a:'+l[1]]&&a!==cur};// 지금 살 수 없는 달의 한정 아바타는 고르는 칸에서 뺀다
 pg.querySelector('.avs').innerHTML=AVATARS.filter(a=>!gone(a)).map(a=>{const lk=AVATAR_LOCK[a]&&!own[AVATAR_LOCK[a]];return `<button type="button" data-a="${a}" class="${a===sel?'sel':''}"${lk?' disabled title="코인 상점(출석체크)에서 사면 열려요" style="filter:grayscale(1);opacity:.35"':''}>${a}</button>`}).join('');
 pg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{pg.dataset.av=b.dataset.a;Profile.page(pg);if(b.dataset.a===cur&&n)return;Bonus.toast(n?'아래 저장을 누르면 '+b.dataset.a+' 로 바뀌어요':'별명을 쓰고 저장하면 '+b.dataset.a+' 로 바뀌어요',1);if(!n)pg.querySelector('.nm').scrollIntoView({block:'center',behavior:'smooth'})});
 const inp=pg.querySelector('.nm');if(!inp.dataset.init){inp.value=name;inp.dataset.init=1}
 const msg=pg.querySelector('.nmsg'),chk=()=>{const v=inp.value.trim();msg.textContent=!v?'한글·영문·숫자 2~10자':nameOk(v)?'✅ 쓸 수 있어요':'❌ 2~10자 한글·영문·숫자만, 욕설·운영자 사칭 금지';return nameOk(v)};inp.oninput=chk;chk();
 pg.querySelector('.save').onclick=async()=>{if(!chk())return;const v=inp.value.trim();
  try{const r=await fetch('/api/profile',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a:'nick',nick:pg.dataset.av+' '+v,code:Profile.code()||''})});let j={};try{j=await r.json()}catch(e){}if(j.taken){msg.textContent='❌ 이미 누가 쓰는 이름이에요. 다른 이름을 골라 주세요';return}if(!r.ok||j.ok===false){msg.textContent='❌ '+(j.msg||'이 이름은 쓸 수 없어요. 다른 이름을 골라 주세요');return}}catch(e){const av0=(Profile.nick()||'').split(' ')[0];Profile.setNick(pg.dataset.av,v);Bonus.toast('이 기기에만 저장했어요. 인터넷이 될 때 한 번 더 저장해 주세요');if(av0!==pg.dataset.av)Bonus.mission('u');Profile.page(pg);return}
  const av0=(Profile.nick()||'').split(' ')[0];Profile.setNick(pg.dataset.av,v);document.querySelectorAll('.btoast').forEach(e=>e.remove());Bonus.toast('✅ 저장했어요! 순위에 새 별명으로 올라가요');if(av0!==pg.dataset.av)Bonus.mission('u');Profile.page(pg)};
 const cb=pg.querySelector('.codebox');
 cb.innerHTML=code?`<p>내 복구 코드</p><div class="code">${pg.dataset.show?code:code.slice(0,4)+'-••••-••••'}</div><div class="row"><button type="button" class="share" data-c="show">${pg.dataset.show?'가리기':'보기'}</button><button type="button" class="share" data-c="copy">복사</button></div><p class="muted">이 코드만 있으면 다른 폰·PC에서 코인·스킨·출석·별명을 그대로 이어 써요. <b>이 코드가 열쇠라서</b> 메모장이나 사진으로 저장해 두세요. 잃어버리면 아래 '복구 요청'으로 확인을 거쳐야 해요. 남에게 알려 주지 마세요.</p>`
  :`<p class="muted">복구 코드를 만들면 기록이 서버에도 저장돼서 폰을 바꾸거나 다른 기기에서도 이어 할 수 있어요. 이메일·전화번호는 받지 않아요.</p><button type="button" class="btn" data-c="new">복구 코드 만들기</button>`;
 cb.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{const k=b.dataset.c;
  if(k==='show'){pg.dataset.show=pg.dataset.show?'':'1';Profile.page(pg)}
  else if(k==='copy'){try{await navigator.clipboard.writeText(code);Bonus.toast('복사했어요. 안전한 곳에 붙여 넣어 두세요')}catch(e){pg.dataset.show='1';Profile.page(pg)}}
  else if(k==='new'){if(!Profile.nick()){Bonus.toast('먼저 별명을 정하고 저장해 주세요');return}pg._busy=1;b.textContent='만드는 중…';const j=await Profile.create();pg._busy=0;
   if(j.code){pg.dataset.show='1';if(j.back){pg.dataset.av='';inp.dataset.init=''}Bonus.toast(j.back?'이 브라우저에 저장돼 있던 '+j.nick+' 기록을 되살렸어요':'복구 코드가 생겼어요! 꼭 적어 두세요')}else Bonus.toast(j.msg||'지금은 만들 수 없어요. 잠시 뒤 다시 해 주세요');Profile.page(pg)}});
 pg.querySelector('.ld').onclick=async()=>{const v=pg.querySelector('.lc').value.trim();if(v.replace(/[^A-Za-z0-9]/g,'').length!==12){Bonus.toast('복구 코드 12자리를 넣어 주세요');return}
  if(!confirmBox('이 기기의 코인·스킨 기록이 불러온 기록으로 바뀌어요. 계속할까요?'))return;let fc=false,j=await Profile.load(v);if(j.error==='gone'){if(!confirmBox(j.msg+' 그래도 불러올까요?'))return;fc=true;j=await Profile.load(v,true)}if(j.error==='deleted'&&j.back&&confirmBox('지운 프로필이에요: '+j.back.nick+(j.back.lv?' (에잇섬 Lv '+j.back.lv+')':'')+'. 되살릴까요?')){j=await Profile.undel(v,fc);if(j.error==='gone'&&confirmBox(j.msg+' 그래도 되살릴까요?'))j=await Profile.undel(v,true)}Bonus.toast(j.data?'✅ 불러왔어요! 반가워요 '+j.nick:(j.msg||'불러오지 못했어요'));pg.dataset.av='';inp.dataset.init='';Profile.page(pg)};
 const dz=pg.querySelector('.dz');dz.hidden=!code;
 pg.querySelector('.fg').onclick=()=>{const fb=pg.querySelector('.fg');if(confirmBox('이 기기에서 복구 코드와 기록을 지워요. 서버에는 그대로 남아서 코드를 넣으면 돌아와요. 코드를 적어 두셨나요?')){fb.disabled=true;fb.textContent='서버에 저장됐는지 확인하는 중';Profile.forget().then(j=>j.error==='gone'&&confirmBox(j.msg+' 그래도 지울까요?')?Profile.forget(true):j).then(j=>{fb.disabled=false;fb.textContent='이 기기에서 코드 지우기';Bonus.toast(j.ok?'이 기기에서 지웠어요':j.msg);if(j.ok){pg.dataset.av='';inp.dataset.init=''}Profile.page(pg)})}};
 const gn=Profile.gone();if(gn){const g=document.createElement('div');g.innerHTML='<p><b>다른 기기에서 지운 프로필이에요.</b> 30일 안에는 되살릴 수 있고, 이 기기의 기록도 함께 이어져요.</p><button type="button" class="btn">되살리기</button>';g.querySelector('button').onclick=async()=>{const j=await Profile.undel(code);Bonus.toast(j.data?'되살렸어요':(j.msg||'지금은 되살리지 못했어요. 잠시 뒤 다시 해 주세요'));Profile.page(pg)};g.className='pgn';pg.querySelectorAll('.pgn').forEach(x=>x.remove());pg.prepend(g)}else pg.querySelectorAll('.pgn').forEach(x=>x.remove());
 pg.querySelector('.dl').onclick=async()=>{if(!confirmBox('서버에 저장된 내 프로필을 지워요. 순위에서 바로 사라지고, 30일 안에 같은 복구 코드를 넣으면 되살릴 수 있어요. 30일이 지나면 완전히 지워져요. 계속할까요?'))return;const j=await Profile.del();Bonus.toast(j.ok?'프로필을 지웠어요':(j.msg||'지우지 못했어요'))};
};
function confirmBox(t){return window.confirm(t)}
(function(){const m=location.hash.match(/^#k=([A-Za-z0-9-]{12,14})$/);if(!m)return;history.replaceState(null,'',location.pathname);const v=m[1].toUpperCase();
document.addEventListener('DOMContentLoaded',()=>{const c=(Profile.code()||'').replace(/-/g,'');if(c===v.replace(/-/g,'')){Bonus.toast('이미 이 기기에 연결된 프로필이에요');return}const i=document.querySelector('#profpage .lc');if(!i)return;i.value=v;i.scrollIntoView({block:'center'});if(!c)document.querySelector('#profpage .ld').click();else Bonus.toast("'불러오기'를 누르면 이 코드의 프로필로 바뀌어요")})})();
"""

PROFILE_BODY = """<h1>내 프로필</h1><p class="lead">가입 없이 별명과 아바타를 정하고, <b>복구 코드</b> 하나로 다른 기기에서도 코인·스킨·출석 기록을 이어 써요.</p>
<div class="card" id="profpage"><div class="pv"></div>
<h2>아바타</h2><div class="avs"></div><p class="muted">🔒 잠긴 아바타는 <a href="/bonus">코인 상점</a>에서 사거나 그 디자인 스킨을 사면 열려요. 아바타 30종을 모아 보세요!</p>
<h2>별명</h2><input class="nm" maxlength="10" placeholder="예: 냥이왕" autocomplete="off"><p class="nmsg muted"></p><button type="button" class="btn save">💾 저장</button>
<h2>복구 코드</h2><div class="codebox"></div>
<h2>다른 기기 기록 불러오기</h2><input class="lc" maxlength="16" placeholder="ABCD-EFGH-JKLM" autocomplete="off" autocapitalize="characters"><button type="button" class="btn ghost ld">불러오기</button>
<p class="lost">🛟 코드를 잃어버렸나요? → <a href="/board?c=help#hreq"><b>복구 요청</b></a> <small class="muted">(로그인 없이 보내면 관리자가 확인하고 새 코드를 드려요)</small></p>
<div class="dz"><h2>관리</h2><button type="button" class="share fg">이 기기에서 코드 지우기</button> <button type="button" class="share dl">서버의 내 프로필 삭제</button></div></div>
<h2>알아 두세요</h2><ul class="list"><li>이메일·전화번호·이름 같은 개인정보는 받지 않아요. 서버에는 별명, 아바타, 코인·스킨·출석 기록과 복구 코드를 알아볼 수 없게 바꾼 값(해시)만 저장돼요.</li><li>복구 코드가 곧 열쇠예요. 잃어버리면 '복구 요청'으로 확인을 거쳐야 새 코드를 받을 수 있고, 남이 알면 내 기록을 불러갈 수 있어요.</li><li>틀린 코드를 하루 60번 넘게 넣으면 그날은 더 넣을 수 없어요.</li><li>별명은 한글·영문·숫자 2~10자. 욕설, 운영자 사칭 단어는 쓸 수 없어요.</li><li>1년 동안 한 번도 쓰지 않은 프로필은 자동으로 지워져요(에잇섬 기록이 있으면 3년). 언제든 위 '서버의 내 프로필 삭제'로 직접 지울 수 있고, 지운 뒤 30일 안에는 복구 코드로 되살릴 수 있어요.</li></ul>"""

PROFILE_CSS = """
nav a.me{display:flex;align-items:center;gap:5px;max-width:150px;border-color:var(--line);background:var(--bg2);color:#fff}nav a.me i{font-style:normal}nav a.me b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}nav a.me.new{color:#fff;background:var(--a);border-color:var(--a)}
@media (max-width:620px){nav a.me b{display:none}nav a.me.new b{display:inline}nav a.me.new b{font-size:0}nav a.me.new b::after{content:'프로필';font-size:12px}}@media (max-width:420px){nav .hs{display:none}nav{gap:4px}}nav a{white-space:nowrap}@media (min-width:421px) and (max-width:540px){.rk-i{display:inline}.rk-t{display:none}nav{gap:4px!important}nav a{padding:5px 7px!important;font-size:12px}nav a.att{gap:2px;padding:5px 6px!important}}@media (max-width:380px){nav a{padding:5px 5px!important;font-size:12px!important}.logo{font-size:21px!important}.logo span{font-size:16px!important}header .wrap{gap:6px}nav{gap:3px}}
/* 머리띠 누름 영역(12/15): 보이는 알약은 그대로 두고 ::before 로 높이 44px, 알약 폭은 44px 이상. 좁은 폭은 '상점'·'프로필' 글자를 빼서 한 줄에(뜻은 aria-label·🪙·👤 로) */
header .logo,nav a{position:relative}header .logo::before,nav a::before{content:"";position:absolute;left:0;right:0;top:50%;height:44px;margin-top:-22px}header .logo{display:inline-block;min-width:44px}nav a{min-width:44px;text-align:center;justify-content:center}
@media (max-width:420px){nav a.att em{display:none}}@media (max-width:420px){nav a.me.new b{display:none}nav{gap:3px!important}}@media (max-width:360px){header .wrap{padding:8px;gap:4px!important}nav{gap:16px 2px!important}nav a{display:flex;align-items:center;height:28px}}
.preshare{margin:4px 0 14px}.preshare small{margin-left:4px}
.mkp{margin:6px 0 0}.mkp .btn{display:inline-block}
#profpage .pv{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0 0}#profpage .pav{font-size:56px;line-height:1.1}.pav .pnone{display:inline-block;position:relative;width:76px;height:76px;border-radius:50%;background:radial-gradient(circle at 50% 36%,#8f80c9 0 15px,transparent 16px),radial-gradient(ellipse 30px 22px at 50% 92%,#8f80c9 99%,transparent 100%),#2a1d58;box-shadow:inset 0 0 0 2px #3a2b6e,0 0 18px #22d3ee22;overflow:hidden;vertical-align:middle}#profpage .pav.gold{border:3px solid #ffd23f;border-radius:50%;padding:4px 10px;box-shadow:0 0 18px #ffd23f99,inset 0 0 12px #ffd23f55}#profpage .pv b{font-size:22px}#profpage .pv small{color:var(--muted)}
#profpage .avs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}#profpage .avs button{font-size:26px;aspect-ratio:1;border-radius:12px;border:2px solid var(--line);background:var(--bg2);cursor:pointer;padding:0}
#profpage .avs button.sel{border-color:var(--y);box-shadow:none}#profpage .avs button:disabled{opacity:.45;cursor:default;font-size:18px}
#profpage input{width:100%;font:inherit;font-size:18px;padding:12px;border-radius:12px;border:2px solid var(--line);background:var(--bg2);color:var(--ink);margin-bottom:6px}
#profpage .code{font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Noto Sans Mono",monospace;font-weight:700;font-size:20px;letter-spacing:2px;color:var(--y);text-align:center;padding:14px;border:2px dashed var(--y);border-radius:12px;margin:6px 0;word-break:break-all}
#profpage .row{display:flex;gap:8px;justify-content:center}#profpage .btn{border:0;cursor:pointer;font:inherit;font-weight:800}#profpage .ld{margin-top:4px}
"""

# 순 방문자 수(2026-11-15 BK, 관리자 페이지에서만 봄): 브라우저마다 하루 1번 /api/visit 에 빈 신호. 서버는 IP를 날짜+비밀값으로 해시해 하루 1명만 센다.
# 진짜 주소(5raksil.com)에서만, 관리자 페이지·자동화 브라우저(navigator.webdriver)는 빼고, 페이지가 1.5초 이상 열려 있을 때만 보낸다.
VISIT_JS = r"""(function(){try{if(location.hostname!==VH||location.pathname.indexOf('/admin')===0||navigator.webdriver)return;
const d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);if(localStorage.getItem('nr_vday')===d)return;
setTimeout(function(){try{if(document.visibilityState==='hidden')return;localStorage.setItem('nr_vday',d);fetch('/api/visit',{method:'POST',keepalive:true}).catch(function(){})}catch(e){}},1500)}catch(e){}})();"""
# 들어온 경로(2026-12-05 BK '유입 먼저 시험 2주', functions/api/src.js, /admin 에서만 봄): 탭마다 첫 페이지에서 어디서 왔는지(유튜브·검색·SNS·직접·기타)만 보낸다(주소는 안 보냄).
# 주소에 ?s=꼬리표 가 있으면 s:꼬리표 (c:코드는 12/26에 뺀 홈 도전 코드 칸의 옛 키). 서버가 같은 사람·같은 키를 하루 1번만 센다.
# 2026-12-09 BK(방문자 26명 이유): 다른 사이트에서 들어온 첫 페이지 갈래 p:(home·games·q·guide·en·etc)와 앱 갈래 a:(yt 유튜브 앱·kakao·naver·insta·fb·inapp 기타 앱 안 브라우저·mobile·pc)도 보낸다. 주소·기기 정보 원문은 안 보냄.
SRC_JS = r"""(function(){try{if(location.hostname!==VH||location.pathname.indexOf('/admin')===0||navigator.webdriver)return;
const send=function(k){fetch('/api/src?k='+encodeURIComponent(k),{method:'POST',keepalive:true}).catch(function(){})};window.nrSrc=send;
const q=new URLSearchParams(location.search).get('s');if(q&&/^[a-z0-9-]{1,24}$/.test(q)){send('s:'+q);try{localStorage.setItem('nr_src1','s-'+q)}catch(e){}}
if(!sessionStorage.getItem('nr_ref')){sessionStorage.setItem('nr_ref','1');let r='direct';const h=document.referrer?new URL(document.referrer).hostname:'';
if(h===location.hostname)r='';else if(h)r=/(^|\.)(youtube\.com|youtu\.be)$/.test(h)?'yt':/google\.|naver\.|daum\.|bing\.|search|yahoo|duckduckgo/.test(h)?'search':/instagram|facebook|threads|tiktok|(^|\.)t\.co$|twitter|(^|\.)x\.com$|kakao|pinterest|reddit|telegram/.test(h)?'sns':'other';
if(r){send('r:'+r);try{if(!localStorage.getItem('nr_src1')||r!=='direct')localStorage.setItem('nr_src1',r)}catch(e){}
const P=location.pathname,u=navigator.userAgent;send('p:'+(P==='/'?'home':/^\/games\//.test(P)?'games':/^\/q\//.test(P)?'q':/^\/guide/.test(P)?'guide':/^\/en(\/|$)/.test(P)?'en':'etc'));
send('a:'+(/YouTube|com\.google\.android\.youtube/i.test(u)?'yt':/KAKAOTALK/i.test(u)?'kakao':/NAVER\(inapp|NAVER/.test(u)?'naver':/Instagram/i.test(u)?'insta':/FBAN|FBAV|FB_IAB/.test(u)?'fb':/; wv\)|Line\//.test(u)?'inapp':/Mobi|Android|iPhone/.test(u)?'mobile':'pc'))}}}catch(e){}})();"""
# 게임별 이용자 수 누적(2026-12-05 BK, /admin 에서만 봄, functions/api/play.js): /games/<slug>(영어판 /en/<slug>) 를 1.5초 이상 연 사람 = 게임마다 하루 1번 k=o,
# 한 판 끝(Bonus.played, submitScore 는 점수도) = k=p. 같은 판에 둘 다 부르면 0.5초 안에 묶어 1판으로, 프로필이 있으면 본문에 복구 코드·점수(아이디별 기록, play.js pgame). 게임 목록을 따로 적지 않아서 새 게임도 자동으로 센다. 관리자 기기(nr_dev)·자동화 브라우저는 안 센다.
GAMEPLAY_JS = r"""(function(){const ok=function(){try{return location.hostname===VH&&!navigator.webdriver&&!localStorage.getItem('nr_dev')}catch(e){return false}},L={};
const send=function(g,k,b){fetch('/api/play?k='+k+'&g='+g,b?{method:'POST',keepalive:true,headers:{'content-type':'text/plain'},body:b}:{method:'POST',keepalive:true}).catch(function(){})},Q={};
window.nrPlay=function(g,sc){try{g=String(g||'');if(!/^[a-z0-9]{2,11}$/.test(g)||!ok())return;sc=Math.max(0,Math.floor(+sc||0));if(Q[g]){if(sc>Q[g].s)Q[g].s=sc;return}
const t=Date.now();if(L[g]&&t-L[g]<3000)return;Q[g]={s:sc};setTimeout(function(){try{L[g]=Date.now();const s=Q[g].s;delete Q[g];const c=window.Profile&&Profile.code&&Profile.code();send(g,'p',c?JSON.stringify({c:c,s:s}):null)}catch(e){}},500)}catch(e){}};
try{const m=location.pathname.match(/^\/(?:games|en)\/([a-z0-9]{2,11})\/?$/);if(!m||!ok()||document.querySelector('.gnotice'))return;const g=m[1],d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
if(localStorage.getItem('nr_gday_'+g)===d)return;setTimeout(function(){try{if(document.visibilityState==='hidden')return;localStorage.setItem('nr_gday_'+g,d);send(g,'o')}catch(e){}},1500)}catch(e){}})();"""


# 잠시 내린 게임(BK 2026-12-13 "수준 미달 게임은 내려주세요"): meta.json "down": true.
# 파일은 그대로 두고, 홈·게임 목록·순위·공략·추천·사이트맵에서 빼고 /games/<slug>·/guide/<slug> 에는 '고치는 중' 공지만 보여 준다(noindex, 광고 없음).
# 표시를 지우면 원래대로 돌아온다. hidden(테스터 전용)·unlisted(목록에서만 뺌)와는 별개. 주소에 붙이는 우회(?preview 등)는 없다.
# 로컬 검수: 환경변수 PG_SHOW_DOWN=1 로 빌드하면 down 을 무시하고 정상 게임으로 만든다(배포 빌드에는 쓰지 않는다).
DOWN_NOW: set[str] = set()  # build() 가 이번 빌드에서 내려가 있는 게임 slug 를 채운다 → page() 가 상점 자료에서 뺀다
# 테스터 전용(hidden) 게임 가운데 꾸미기가 있는 것(12/28 얼음! 인형가게): 그 게임 페이지의 '이 게임 상점'에서만 보이고,
# 공개 상점(/bonus)과 다른 페이지에는 안 나온다(아직 못 하는 게임의 스킨이 보이지 않게). 공개하면(hidden 을 빼면) 저절로 모든 곳에 나온다.
# 관리자 화면(/admin)에는 테스터에게 줄 수 있게 나온다.
HIDDEN_SHOP: set[str] = set()
_SHOP_JS: dict[frozenset, str] = {}


def shop_js(path: str) -> str:
    """이 페이지에 넣을 상점 자료+코드. 내린 게임과, 다른 페이지에서는 테스터 전용 게임의 꾸미기를 뺀다."""
    m = re.fullmatch(r"games/([\w-]+)", path)  # 게임 페이지 주소는 games/<slug>
    skip = frozenset(DOWN_NOW | (set() if path == "admin" else HIDDEN_SHOP - {m.group(1) if m else ""}))
    if not skip:
        return BONUS_JS
    if skip not in _SHOP_JS:
        _SHOP_JS[skip] = bonus_data(skip) + BONUS_CODE
    return _SHOP_JS[skip]
DOWN_TEXT = "더 좋게 고치는 중이에요. 곧 다시 열어요."


def show_down() -> bool:
    return os.environ.get("PG_SHOW_DOWN", "").strip() == "1"


# 영어판 짝(2026-11-16 BK: 레딧 영어권 유입). 한국어 경로 → 영어 경로. build() 가 실제로 만든 것만 채운다.
EN_ALT: dict[str, str] = {}

# 끊어진 하늘 영어판 아이템 이름(겉모습만, 사는 법·가격·열쇠는 GAME_ITEMS 와 같다)
SKY_ITEM_EN = {"au": "Aura", "tr": "Footstep trail", "wind": "Wind Ring", "bloom": "Petal Ring", "sun": "Golden Halo", "feather": "Feather Trail", "star": "Stardust Trail"}

# 영어판 /en/sky 용 작은 코인 지갑: 한국어판 Bonus 와 같은 저장(localStorage nr_bonus)·같은 열쇠(g:sky:au:wind, gi["sky:au"])를 쓰므로 코인과 산 스킨이 공유된다.
# 받는 법: 하루 출석 🪙1(7일째 🪙2, 연속 출석·보호권 규칙도 한국어판과 같음) + 이 게임 첫 플레이 🪙1. 현금·뽑기·거래 없음.
SKY_EN_BONUS_JS = r"""
window.Bonus=(function(){const K='nr_bonus',day=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);let s={};
const ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
let MEM=null;/* 저장이 막힌 브라우저: 이 창에서만이라도 이어지게 */function ld(){try{s=JSON.parse(MEM||localStorage.getItem(K)||'{}')}catch(e){s={}}s=ob(s);s.coins=Math.max(0,Math.min(BONUS_MAX,+s.coins||0));s.days=+s.days||0;s.streak=+s.streak||0;s.ach=ob(s.ach);s.own=ob(s.own);if(s.gi)s.gi=ob(s.gi);s.shield=Math.max(0,Math.min(SHIELD[1],+s.shield||0));return s}
function sv(){const j=JSON.stringify(s);try{localStorage.setItem(K,j);MEM=null}catch(e){MEM=j}}
function add(n){const b=s.coins;s.coins=Math.min(BONUS_MAX,s.coins+n);return s.coins-b}
const own=(k,p)=>p<=0||!!s.own[k],yday=()=>new Date(Date.parse(day()+'T00:00:00Z')-864e5).toISOString().slice(0,10);
const B={coins:()=>ld().coins,done:()=>ld().last===day(),
 checkin(){ld();if(s.last===day())return -1;let keep=s.last===yday();
  if(!keep&&s.last&&s.shield>0){const miss=Math.round((Date.parse(day())-Date.parse(s.last))/864e5)-1;if(miss>0&&miss<=s.shield){s.shield-=miss;keep=true}}
  s.streak=keep?s.streak+1:1;s.days++;s.last=day();const g=add(s.streak%7===0?2:1);sv();B.toast('🎁 Daily check-in! 🪙 +'+g+' (streak '+s.streak+')');B.render();return g},
 spend(n){n=n||1;ld();if(s.coins<n)return false;s.coins-=n;sv();B.render();return true},
 played(g){try{window.nrPlay&&nrPlay(g)}catch(e){}ld();if(s.ach['f'+g])return;s.ach['f'+g]=1;const n=add(1);sv();B.toast('🎮 First play bonus! 🪙 +'+n);B.render()},
 gitem(g,k){ld();const id=(s.gi||{})[g+':'+k],d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===id);return d&&own('g:'+g+':'+k+':'+id,d.p)?id:''},
 setGitem(g,k,id){ld();if(id){const d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===id);if(!d)return false;if(!own('g:'+g+':'+k+':'+id,d.p)){if(s.coins<d.p){B.toast('🪙 '+(d.p-s.coins)+' more coins needed');return false}s.coins-=d.p;s.own['g:'+g+':'+k+':'+id]=1;B.toast('✨ Got '+d.en+'! (🪙 -'+d.p+')')}}
  s.gi=s.gi||{};if(id)s.gi[g+':'+k]=id;else delete s.gi[g+':'+k];sv();B.render();return true},
 toast(t){document.querySelectorAll('.btoast').forEach(e=>e.remove());const d=document.createElement('div');d.className='btoast';d.textContent=t;(document.fullscreenElement||document.body).appendChild(d);setTimeout(()=>d.remove(),2600)},
 render(){ld();document.querySelectorAll('.gsc').forEach(e=>e.textContent=s.coins);const el=document.getElementById('gshop');if(!el)return;const g=el.dataset.g,ks=[...new Set(GITEMS.filter(d=>d.g===g).map(d=>d.k))];
  let h='<p class="muted">Cosmetic only: no effect on stats or hits. Coins are free: 🪙1 for each daily check-in (🪙2 every 7th day in a row) and 🪙1 for your first play. Coins and cosmetics are shared with the Korean site in this browser. No real money.</p>';
  h+=B.done()?'<p class="muted">✅ Checked in today. Come back tomorrow for another coin.</p>':'<p><button type="button" class="gsb-b p" data-ci="1">🎁 Daily check-in: 🪙 +1</button></p>';
  for(const k of ks){const L=GITEMS.filter(d=>d.g===g&&d.k===k),cur=B.gitem(g,k);h+='<h4>'+L[0].kn+'</h4><div class="gsi">'+[{id:'',icon:'⚪',en:'Default',p:0}].concat(L).map(d=>{const o=!d.id||own('g:'+g+':'+k+':'+d.id,d.p),sel=cur===d.id,am=!o&&B._arm===k+'|'+d.id;
   return '<button type="button" data-k="'+k+'" data-i="'+d.id+'" class="'+(sel?'sel':o?'':am?'lock arm':s.coins<d.p?'lock poor':'lock')+'"><img src="/img/shop/sky-'+k+'-'+(d.id||'base')+'.webp?v='+SPV+'" alt="" width="288" height="216" loading="lazy"><b>'+d.en+'</b><small>'+(sel?'In use':o?'Use':am?'<span class="pr">Buy for 🪙 '+d.p+'?<br>Tap again</span>':'<span class="pr">🪙 '+d.p+'</span>'+(s.coins&&s.coins<d.p?' · '+(d.p-s.coins)+' more':''))+'</small></button>'}).join('')+'</div>'}
  el.querySelector('.gsb').innerHTML=h}};
// 한 번 누르면 'Buy for 6? Tap again' 으로 바뀌고, 5초 안에 한 번 더 눌러야 산다(두 번 톡톡 친 것은 한 번으로 본다)
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&/\/img\/shop\//.test(t.src)){if(t.dataset.re)return t.remove();t.dataset.re=1;const u=t.src;setTimeout(()=>{t.src=u+'&r='+Date.now()},1500)}},true);
document.addEventListener('click',e=>{const t=e.target.closest('#gshop button');if(!t)return;if(t.dataset.ci){B.checkin();return}const g=document.getElementById('gshop').dataset.g,k=t.dataset.k,i=t.dataset.i,d=GITEMS.find(x=>x.g===g&&x.k===k&&x.id===i),a=k+'|'+i;ld();
 if(d&&!own('g:'+g+':'+k+':'+i,d.p)&&s.coins>=d.p){if(B._arm!==a){B._arm=a;B._at=Date.now();clearTimeout(B._am);B._am=setTimeout(()=>{B._arm='';B.render()},5000);B.render();return}if(Date.now()-B._at<400)return}
 clearTimeout(B._am);B._arm='';B.setGitem(g,k,i)});
B.render();return B})();
"""

SKY_EN_SHOP_CSS = (".gshop{margin:14px 0;border:2px solid #e8b05a;border-radius:14px;background:var(--card);padding:0 12px}.gshop summary{cursor:pointer;padding:11px 0;font-weight:800;list-style:none}.gshop summary::-webkit-details-marker{display:none}.gshop summary small{color:var(--mute);font-weight:400}"
                   ".gshop h4{margin:10px 0 6px;font-size:14px}.gshop .gsi{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;margin-bottom:10px}"
                   ".gshop .gsi button,.gsb-b{font:inherit;display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 4px;border-radius:12px;border:2px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;text-align:center}"
                   ".gsb-b{display:inline-block;padding:8px 14px;font-weight:700;border-color:#e8b05a}.gshop .gsi button{padding:0 0 8px}.gshop .gsi button img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:10px 10px 0 0;margin-bottom:4px}.gshop .gsi button b{font-size:12.5px}.gshop .gsi button small{font-size:12px;color:var(--mute)}.gshop .gsi button .pr{color:#b0702a;font-weight:800}"
                   ".gshop .gsi button.poor img{filter:saturate(.8) brightness(.9)}.gshop .gsi button.arm{border-color:#e8b05a;background:#e8b05a26}.gshop .gsi button.sel{border-color:#e8b05a;box-shadow:0 0 10px #e8b05a66}"
                   ".btoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#3a2e22;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:99999;box-shadow:0 4px 16px #0006;width:max-content;max-width:90vw;box-sizing:border-box;text-align:center}"
                   ".gshop .pv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:8px;max-width:560px}.gshop .pv img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:8px}.gshop[open] .pv{display:none}"
                   ".gcard{display:block;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:14px 0}.gcard b{color:var(--acc)}"
                   ".gtoc{background:var(--card);border:1.5px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 18px}.gtoc ol{margin:6px 0 0;padding-left:20px}.gtoc a{color:var(--ink)}"
                   ".gbody h3{margin:18px 0 6px;font-size:17px}.gbody p{line-height:1.75}.gtip{border-left:4px solid #e8b05a;background:#e8b05a1a;border-radius:8px;padding:10px 12px;margin:12px 0;line-height:1.7}"
                   ".gtw{overflow-x:auto;margin:12px 0}.gt{border-collapse:collapse;width:100%;font-size:14px}.gt th,.gt td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}.gt th{background:var(--card);white-space:nowrap}"
                   ".btn{display:inline-block;background:var(--acc);color:#fff;text-decoration:none;font-weight:800;padding:10px 18px;border-radius:12px}")


def load_en_guides() -> list[dict]:
    """guides/en/<slug>.md: 한국어 공략의 영어판(같은 앞머리, ko: 짝 한국어 공략 slug). 한국어 공략과 같은 깊이 기준(얇은 페이지 금지)."""
    out = []
    for f in sorted((HERE / "guides" / "en").glob("*.md")) if (HERE / "guides" / "en").exists() else []:
        m = re.match(r"---\n(.*?)\n---\n(.*)", f.read_text(encoding="utf-8"), re.S)
        if not m:
            raise ValueError(f"guides/en/{f.name}: 앞머리 없음")
        meta = dict(re.match(r"(\w+):\s*(.*)", ln).groups() for ln in m.group(1).splitlines() if ln.strip())
        body, toc = md_html(m.group(2))
        text = re.sub(r"<[^>]+>", "", body)
        if len(text) < GUIDE_MIN_CHARS * 2 or len(toc) < GUIDE_MIN_H2:  # 영어는 같은 내용이 한글보다 글자 수가 2배쯤 많다
            raise ValueError(f"guides/en/{f.name}: 본문 {len(text)}자·소제목 {len(toc)}개 — 너무 얇음")
        out.append({**meta, "slug": f.stem, "body": body, "toc": toc})
    return out


# 내용 없는 화면(관리자·로그인 성격)과 사용자 글 화면에는 애드센스 코드를 넣지 않는다(애드센스 정책: 게시자 콘텐츠 없는 화면 광고 금지, 2026-11-20).
NO_ADS_PATHS = {"admin", "board", "profile", "rank", "archive", "bonus"}
# 2026-12-04 애드센스 거절 후: 하루 한 문제씩 자동으로 생기는 밸런스 질문 페이지(q/*, 78개·본문 거의 같은 틀)와
# 순위·목록·출석 화면은 게시자 글이 적어 광고 코드를 뺀다. 페이지·주소는 그대로(이미 noindex).
# 2026-12-12: 검색 제외(noindex) 페이지는 모두 광고 코드 없음 (board-rules·새 게임 bottom60에 남아 있던 것 정리).
def no_ads(path: str) -> bool:
    return path in NO_ADS_PATHS or path.startswith("q/")


_EMO = "[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF]\uFE0F?"
_HEAD_EMO = re.compile(r"(<(?:h1|h2|h3|h4|summary)\b[^>]*>|<button(?![^>]*data-r=)[^>]*>)\s*(?:" + _EMO + r"\s*)+")


def strip_head_emoji(html: str) -> str:
    """제목·접는 상자 제목·버튼 맨 앞 이모지를 뺀다(2026-12-24 A안 감독관: 'AI 슬롭'·이모지 남발). 반응 단추(data-r)는 그대로.
    기호 하나뿐인 단추(✕ 나가기, 🔊)는 남긴다(2026-12-28: 통통·하늘 탑의 나가기 단추가 빈 네모로 보이던 것)."""
    return _HEAD_EMO.sub(lambda m: m[0] if m.string.startswith("</", m.end()) else m[1], html)


def page(cfg, *, path, title, desc, body, script="", noindex=False, jsonld=None, og=None, wide=False):
    url = cfg["baseUrl"].rstrip("/") + "/" + path
    head = ""
    kkey = (os.environ.get("KAKAO_JS_KEY") or cfg.get("kakaoJsKey", "")).strip()
    kakao = ""
    if re.fullmatch(r"[0-9a-f]{32}", kkey):
        kakao = ('<script src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js" crossorigin="anonymous"></script>'
                 f'<script>try{{Kakao.init("{kkey}")}}catch(e){{}}</script>')
    pub = pub_id(cfg) if not (no_ads(path) or noindex) else ""
    if pub:
        head += (f'<meta name="google-adsense-account" content="ca-{pub}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{pub}" crossorigin="anonymous"></script>')
    verify = ""  # 검색엔진 확인 태그는 <head> 맨 앞에 둔다(긴 CSS 뒤에 있으면 일부 봇이 못 읽음).
    for tag in cfg.get("naverSiteVerification", []):
        verify += f'<meta name="naver-site-verification" content="{esc(tag)}">'
    if cfg.get("googleSiteVerification"):
        verify += f'<meta name="google-site-verification" content="{esc(cfg["googleSiteVerification"])}">'
    if noindex:
        head += '<meta name="robots" content="noindex,follow">'
    if path in EN_ALT:  # 영어판이 있는 페이지는 한·영 hreflang 짝(영어판 쪽도 같은 짝을 단다)
        b0 = cfg["baseUrl"].rstrip("/")
        head += f'<link rel="alternate" hreflang="ko" href="{esc(url)}"><link rel="alternate" hreflang="en" href="{esc(b0 + "/" + EN_ALT[path])}">'
    for x in jsonld or []:
        head += '<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace("</", "<\\/") + "</script>"
    ad = ad_slot(cfg) if not (no_ads(path) or noindex) else ""
    body = strip_head_emoji(body.replace("<!--AD-->", ad))
    yt_foot = f'<a href="{esc(yt_url(cfg))}" target="_blank" rel="noopener">유튜브</a>' if yt_url(cfg) else ""
    if 'class="ad" data-m=' in body:
        script += ADFIT_JS
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8">{verify}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{esc(url)}">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{esc(url)}"><meta property="og:site_name" content="{esc(cfg['siteName'])}"><meta property="og:type" content="website"><meta property="og:image" content="{esc(cfg['baseUrl'].rstrip('/'))}/{esc(og or 'og.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="ko_KR"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0d0f14">
{skin_preload(path)}<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="alternate" type="application/rss+xml" title="{esc(cfg['siteName'])}" href="/feed.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="/fonts/pretendard/pretendard.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Black+Han+Sans&family=Press+Start+2P&display=swap"><style>{CSS}{GUIDE_CSS}{BONUS_CSS}{PROFILE_CSS}{ADMIN_CSS if path == 'admin' else ''}{BOARD_CSS if path in ('board', 'admin') else ''}</style>{head}</head><body>
<header><div class="wrap"><a class="logo" href="/"><span>5</span>락실</a><nav><a href="/games">게임</a><a href="/guide">공략<span class="hs">·추천</span></a><a href="/archive" aria-label="밸런스게임"><span class="rk-i">{UI_ICON['scale']}</span><span class="rk-t">밸런스<span class="hs">게임</span></span></a><a href="/rank" aria-label="순위"><span class="rk-i">{UI_ICON['trophy']}</span><span class="rk-t">순위</span></a><a class="me" href="/profile" aria-label="내 프로필"><i>{UI_ICON['person']}</i><b>프로필 만들기</b></a><a class="att" href="/bonus" aria-label="출석체크·코인 상점, 보유 코인"><em>출석·상점</em>{UI_ICON['coin']}<b>0</b></a></nav></div></header>
<main class="wrap{" wide" if wide else ""}">{body}</main>
<footer><div class="wrap"><p class="gameover"><span>5</span>락실</p><a href="/about">소개</a><a href="/board">게시판</a><a href="/contact">문의</a><a href="/terms">이용약관</a><a href="/privacy">개인정보처리방침</a>{yt_foot}<p>투표는 익명입니다. 이름·로그인 없이 참여하며, 개인을 알아볼 수 있는 정보는 저장하지 않습니다.</p></div></footer>
<script>{SHARE_JS}{shop_js(path)}{PROFILE_JS}{script}</script><script>var VH={json.dumps(urlparse(cfg["baseUrl"]).hostname)};{VISIT_JS}{SRC_JS}{GAMEPLAY_JS}</script>{kakao}</body></html>"""


def yt_url(cfg: dict) -> str:
    """유튜브 채널 구독 확인 창 주소 (2026-11-22 BK '구독 좋아요 올릴 방안'). config 에 없으면 빈 문자열 → 링크 안 붙임."""
    u = (cfg.get("youtubeUrl") or "").strip()
    return u + "?sub_confirmation=1" if u.startswith("https://www.youtube.com/") else ""


def yt_box(cfg: dict) -> str:
    """질문 페이지 투표 아래 한 줄: 몽글이 쇼츠로 이어 주기."""
    u = yt_url(cfg)
    return (f'<p class="ytbox">5락실 유튜브에서 게임 영상도 볼 수 있어요. '
            f'<a href="{esc(u)}" target="_blank" rel="noopener">5락실 유튜브 보기 ▶</a></p>') if u else ""


def qcard(q, n=None, link=True):
    num = f'<div class="no">{esc(n)}</div>' if n else ""
    title = f'{q["a"]} vs {q["b"]}'
    re_btns = "".join(f'<button type="button" data-r="{k}">{e} <span></span></button>' for k, e in EMOJI)
    more = f' <a class="more" href="/q/{q["id"]}">결과 자세히 →</a>' if link else ""
    return f"""<div class="q" data-q="{q['id']}">{num}<div class="vs"><button class="a" type="button">{esc(q['a'])}</button><span class="x">VS</span><button class="b" type="button">{esc(q['b'])}</button></div>
<div class="bar"><i></i></div><div class="pct"><span class="pa"></span><span class="pb"></span></div>
<p class="note">{esc(q['note'])}{more}</p><div class="re">{re_btns}<button class="share" type="button" data-url="/q/{q['id']}" data-t="{esc(title)}">공유</button></div></div>"""


def build(out: Path, upto: date | None = None, stats: dict | None = None, cfg: dict | None = None) -> dict:
    cfg = cfg or json.loads((HERE / "config.json").read_text(encoding="utf-8"))
    qs = load_questions(cfg, upto)
    if not qs:
        raise ValueError("공개할 질문 없음")
    out.mkdir(parents=True, exist_ok=True)
    (out / "q").mkdir(exist_ok=True)
    (out / "games").mkdir(exist_ok=True)
    latest = max(q["date"] for q in qs if not q.get("short")) if any(not q.get("short") for q in qs) else qs[0]["date"]
    todays = sorted([q for q in qs if q["date"] == latest and not q.get("short")], key=lambda q: q["id"])
    short_q = next((q for q in qs if q.get("short") and q["date"] >= (date.fromisoformat(latest) - timedelta(days=1)).isoformat()), None)
    d = date.fromisoformat(latest)
    pages = []
    stats = stats or {}
    asof = today()
    sums = {q["id"]: s for q in qs if (s := summary(q, stats.get(q["id"])))}
    rpt = [s for s in sums.values() if s["t"] >= REPORT_MIN]
    has_report = len(rpt) >= REPORT_NEED

    def write(path, title, desc, body, script="", noindex=False, jsonld=None, og=None, wide=False):
        (out / f"{path or 'index'}.html").write_text(page(cfg, path=path, title=title, desc=desc, body=body, script=script, noindex=noindex, jsonld=jsonld, og=og, wide=wide), encoding="utf-8")
        if not noindex:
            pages.append(path)

    cards = "".join(qcard(q, f"오늘의 질문 {i + 1}") for i, q in enumerate(todays))
    if short_q:  # 쇼츠 보고 주소 치고 들어온 사람이 바로 찾게 맨 위에
        cards = qcard(short_q, "📺 쇼츠에 나온 질문") + cards
    everygame = load_games()
    # meta.json "down": true = 잠시 내린 게임(BK 12/13). 아래에서 공지 페이지만 만들고 나머지 모든 목록에서 뺀다. PG_SHOW_DOWN=1 이면 무시.
    downs = [] if show_down() else [g for g in everygame if g.get("down")]
    DOWN_NOW.clear()
    DOWN_NOW.update(g["slug"] for g in downs)
    allgames = [g for g in everygame if g["slug"] not in DOWN_NOW]
    shop_slugs = {d["g"] for d in DESIGNS + THEMES + GAME_ITEMS} | set(DESIGN_GAMES) | set(GSHOP_SHARED)
    HIDDEN_SHOP.clear()
    HIDDEN_SHOP.update(g["slug"] for g in allgames if g.get("hidden") and g["slug"] in shop_slugs)
    _SHOP_JS.clear()
    # meta.json "hidden": true = 테스터 전용 체험판(BK 11/14 네온 레이드). 목록·순위 탭·사이트맵에서 빼고 페이지만 noindex로 만든다.
    games = [g for g in allgames if not g.get("hidden")]
    # meta.json "unlisted": true = 홈·게임 목록 칸에서만 뺀다(BK 12/10 인기 없는 게임 정리). 페이지·주소·사이트맵·검색은 그대로.
    listed = [g for g in games if not g.get("unlisted")]
    grid = game_grid(listed)
    trial = trial_box([g for g in allgames if g.get("hidden")])
    guides = load_guides(everygame)  # 내린 게임 공략도 글 검사(길이·겹침)는 그대로 한다
    down_guides = [x for x in guides if x.get("game") in DOWN_NOW]
    # 테스터 전용(hidden) 게임의 공략은 글 검사만 하고 공개하지 않는다(2026-12-27 빙글 탑). hidden 을 떼면 저절로 올라간다
    held = DOWN_NOW | {g["slug"] for g in allgames if g.get("hidden")}
    guides = [x for x in guides if x.get("game") not in held]
    en_guides = load_en_guides()
    EN_ALT.clear()
    if (HERE / "games/sky/en.html").exists() and (HERE / "static/js/sky-en.js").exists():
        EN_ALT["games/sky"] = "en/sky"
        for eg in en_guides:
            if eg.get("ko") and any(x["slug"] == eg["ko"] for x in guides):
                EN_ALT[f"guide/{eg['ko']}"] = f"en/guide/{eg['slug']}"
    if (HERE / "games/eightsome/en.html").exists() and any(g["slug"] == "eightsome" and not g.get("hidden") for g in games):
        EN_ALT["games/eightsome"] = "en/eightsome"
    games_by = {g["slug"]: g for g in allgames}
    gguide = {x["game"]: x for x in guides if x.get("game")}
    write("", f"{cfg['siteName']} | 설치 없는 무료 웹게임·미니게임·밸런스게임", cfg["description"],
          home_hero(cfg, listed) + today_bar() + daily_box(listed) +
          f"<div class=\"secx\" id=\"games\"><h2>모든 게임</h2><span>{len(listed)}개 · 설치 없이 바로</span><a href=\"/games\">게임 목록 ›</a></div>{trial}{genre_sections(listed)}"
          "<!--AD-->"
          # 2026-12-25 BK '첫 화면은 게임만': 공략 목록은 /guide, 밸런스게임은 /archive 메뉴로. 옛 주소 /#vs·/#guides 는 그쪽으로 넘긴다
          "", "(function(){var u={'#vs':'/archive#vs','#guides':'/guide'}[location.hash];if(u)location.replace(u)})();var COINI=" + json.dumps(UI_ICON["coin"]) + ";" + TODAY_JS,
          jsonld=[{"@context": "https://schema.org", "@type": "WebSite", "name": cfg["siteName"], "alternateName": "오락실", "url": cfg["baseUrl"].rstrip("/") + "/"}], wide=True)

    for i, q in enumerate(qs):
        title = f"{q['a']} vs {q['b']} | 밸런스게임"
        nxt = qs[(i + 1) % len(qs)]
        st = stat_html(sums[q["id"]], asof) if q["id"] in sums else ""
        desc = f"밸런스게임: {q['a']} vs {q['b']}. 투표하고 사람들의 선택 비율을 확인하세요. {q['note']}"[:150]
        others = "".join(f'<li><a href="/q/{x["id"]}">{esc(x["a"])} vs {esc(x["b"])}</a></li>' for x in qs if x["id"] != q["id"])
        others = "<ul class=\"list\">" + "".join(others.split("</li>")[:6]) + "</ul>" if others else ""
        lead = f"{q['date']} 5락실 유튜브 쇼츠에 나온 밸런스게임" if q.get("short") else f"{q['date']} 밸런스게임"
        h1 = (f"{esc(q['situation'])}{',' if q['situation'].endswith('때') else '.'} 너라면?") if q.get("situation") else f"{esc(q['a'])} vs {esc(q['b'])}"
        if q.get("situation"):
            title = f"{q['situation']} | {q['a']} vs {q['b']}"
        write(f"q/{q['id']}", title, desc,
              f"<h1>{h1}</h1><p class=\"lead\">{lead}</p>{qcard(q, link=False)}{st}{yt_box(cfg)}"
              f"<p class=\"next\"><a class=\"btn\" href=\"/q/{nxt['id']}\">다음 밸런스게임 ▶</a></p><!--AD--><h2>다른 질문</h2>{others}<h2>오락실 게임</h2>{grid}", VOTE_JS,
              jsonld=[crumbs(cfg, [("밸런스게임", "archive"), (f"{q['a']} vs {q['b']}", f"q/{q['id']}")])],
              og=f"og/q/{q['id']}.png" if (HERE / "static" / "og" / "q" / f"{q['id']}.png").exists() else None,
              noindex=True)  # 질문 한 줄 + 해설 1~2문장이라 애드센스·애드핏 심사에서 얇은 페이지로 보인다(2026-11-16). 공유·직접 방문은 그대로.

    rows = "".join(f'<li>{q["date"][5:].replace("-", "/")} · <a href="/q/{q["id"]}">{esc(q["a"])} vs {esc(q["b"])}</a></li>' for q in qs)
    vs = f"<div class=\"secx\" id=\"vs\"><h2>오늘의 밸런스게임</h2><span>{d.month}월 {d.day}일 · 하나만 고르면 결과가 보여요</span></div>{cards}{yt_box(cfg)}"
    write("archive", f"밸런스게임 질문 모음 | {cfg['siteName']}", "5락실에 올라온 밸런스게임 질문 전체. 지금 투표해도 결과에 반영됩니다.",
          f"<h1>밸런스게임 모음</h1><p class=\"lead\">하나만 고르면 사람들의 선택 비율이 보여요. 총 {len(qs)}개.</p>{vs}<h2>전체 질문</h2>{'<p><a href="/report">📊 밸런스게임 결과 리포트 보기 →</a></p>' if has_report else ''}<ul class=\"list\">{rows}</ul><!--AD-->", VOTE_JS, noindex=True)  # 질문 목록뿐이고 각 질문 페이지도 noindex(2026-11-16)

    # 2026-12-15 검색 노출: 게임 목록 제목을 사람들이 치는 말('무료 웹게임', '브라우저 게임')로, 장르별 고르는 법 글은 12/25 /guide/pick 으로 옮김(BK)
    pick = games_pick(listed)
    pick_a = '<p style="margin:0 0 8px"><a href="/guide/pick" style="display:inline-flex;min-height:44px;align-items:center">무슨 게임부터 할지 고르기 ›</a></p>' if pick else ""
    write("games", f"무료 웹게임 모음 - 설치 없이 바로 하는 브라우저 미니게임 | {cfg['siteName']}",
          "설치·가입 없이 브라우저에서 바로 하는 무료 웹게임 모음. 3D 총싸움(FPS), 액션 RPG, 우주 슈팅, 자동 공격 생존 게임부터 탑쌓기·틀린그림찾기·초성 퀴즈·숫자 퍼즐·반응속도 테스트까지 PC와 휴대폰에서 모두 됩니다.",
          f"<h1>무료 웹게임 모음</h1><p class=\"lead\">설치도 가입도 없이 브라우저에서 바로. '순위전' 표시가 있는 게임은 매일 모두 같은 판으로 도전 순위를 겨뤄요.</p>{pick_a}{trial}{genre_sections(listed)}", "if(location.hash==='#pick')location.replace('/guide/pick')", wide=True)

    inject = {
        "WORDS": json.loads((HERE / "data" / "chosung_words.json").read_text(encoding="utf-8")),
        "POOL": [{"id": q["id"], "a": q["a"], "b": q["b"]} for q in qs if q["date"] < latest][:30],
    }
    for g in allgames:
        pre = "".join(f"const {k}={json.dumps(inject[k], ensure_ascii=False)};" for k in g.get("inject", []))
        body = g["body"]
        # 시작 전 공유(BK 11/13): 하기 전에도 친구에게 보낼 수 있게. 선택 사항, 공유해야 시작되는 것 아님.
        pshare = (f'<p class="preshare"><button type="button" class="share" data-pre="1" data-t="{esc("5락실 " + g["name"])}" '
               f'data-d="{esc(g["short"] + " · 가입 없이 무료, 같이 해 볼래?")}">{UI_ICON["share"]} 친구에게 이 게임 공유</button> <small class="muted">첫 공유 🪙+2</small></p>')
        if g.get("hidden"):  # 테스터 전용은 받은 친구가 열 수 없으니 공유 단추를 빼 둔다(12/25)
            pshare = ""
        m = re.search(r'<h1>.*?</h1>(\s*<p class="lead">.*?</p>)?', body, re.S)
        body = body[:m.end()] + pshare + body[m.end():] if m else pshare + body
        if any(d["g"] == g["slug"] for d in GAME_ITEMS) or g["slug"] in GSHOP_SHARED or g["slug"] in DESIGN_GAMES or any(t["g"] == g["slug"] for t in THEMES):  # 게임별 미니 상점(그 게임 아이템만). DESIGNS·THEMES 만 있는 새 게임도 자동
            n = min(5, shop_pic_count(g["slug"]))  # 접힌 줄의 작은 그림 자리(화면이 밀리지 않게 미리 비워 둔다)
            pv = f'<span class="pv" data-n="{n}">{"<i></i>" * n}</span>' if n else ""
            gs = f'<details id="gshop" class="gshop" data-g="{g["slug"]}"><summary>이 게임 상점 <small>보유 🪙 <b>0</b></small>{pv}</summary><div class="gsb"></div></details>'
            body = body.replace("<!--RANK-->", gs + "<!--RANK-->") if "<!--RANK-->" in body else body + gs
        if "bonus-mini" not in body and not g.get("hidden"):  # 다음 미션·이번 주 도장 한 줄(12/29): 한 판 끝나고 다음 할 일로 이어지게. 자리(한 줄 이상)는 미리 비워 둔다
            mini = '<div class="bonus-mini" data-m="1" data-use="아바타·스킨 꾸미기에 써요">오늘의 미션</div>'
            at = body.find('<details id="gshop"')
            at = at if at >= 0 else body.find("<!--RANK-->")
            at = at if at >= 0 else body.find("<h2")
            body = body[:at] + mini + body[at:] if at >= 0 else body + mini
        about = HERE / "games" / g["slug"] / "about.html"
        if about.exists():  # 게임 소개 글(2026-11-22 애드센스: 캔버스 위주 게임 페이지에 읽을 글 보강)
            body += about.read_text(encoding="utf-8")
        if g["slug"] in gguide:  # 공략 글로 이어지는 카드(규칙 아래)
            gd = gguide[g["slug"]]
            body += f'<a class="gcard" href="/guide/{gd["slug"]}"><b>{esc(gd["title"])}</b><br><small class="muted">{esc(gd["description"])}</small></a>'
        body += "<!--AD-->"  # 규칙·순위 아래(조작 버튼과 멀리)
        script = pre + COMMON_JS + g["js"]
        if not g.get("ownfs"):
            body = f"<style>{LAND_CSS}</style>" + body
            script += LAND_JS
        if g.get("ranked"):
            body = body.replace("<!--RANK-->", RANK_HTML)
            script += RANK_JS
        write(f"games/{g['slug']}", f"{g['title']} | {cfg['siteName']}", g["description"], body, script,
              jsonld=[{"@context": "https://schema.org", "@type": "VideoGame", "name": g["name"], "description": g["description"], "url": f"{cfg['baseUrl'].rstrip('/')}/games/{g['slug']}",
                       "gamePlatform": "Web browser", "applicationCategory": "Game", "operatingSystem": "All", "inLanguage": "ko", "isAccessibleForFree": True,
                       "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}},
                      crumbs(cfg, [("게임", "games"), (g["name"], f"games/{g['slug']}")])], noindex=bool(g.get("hidden")),
              og=f"{g['og']}?v={static_ver(g['og'])}" if g.get("og") and (HERE / "static" / g["og"]).exists() else None)

    (out / "guide").mkdir(exist_ok=True)
    for g in downs:  # 잠시 내린 게임: 게임·공략 주소에 '고치는 중' 공지만
        for path in [f"games/{g['slug']}"] + [f"guide/{x['slug']}" for x in down_guides if x["game"] == g["slug"]]:
            write(path, f"{g['name']} 고치는 중 | {cfg['siteName']}", f"{g['name']}{josa(g['name'])} 더 좋게 고치는 중이에요. 곧 다시 열어요.",
                  notice_body("🛠️", f"{g['name']}{josa(g['name'])} 잠시 쉬어요", DOWN_TEXT), noindex=True)
    for slug, name in RETIRED.items():  # 서비스 종료 게임: 옛 게임·공략 주소에 공지만
        if any(g["slug"] == slug for g in everygame):
            raise ValueError(f"{slug}: RETIRED(서비스 종료) 목록에 있는데 games/{slug} 폴더가 있음")
        for path in (f"games/{slug}", f"guide/{slug}"):
            write(path, f"{name} 서비스 종료 안내 | {cfg['siteName']}", f"{name}{josa(name)} 서비스를 종료했어요. " + ("총싸움은 에잇섬에서 이어서 즐겨 보세요." if slug in RETIRED_TO else "5락실의 다른 무료 게임을 즐겨 보세요."),
                  notice_body("🕹️", f"{name}{josa(name)} 서비스를 종료했어요", *RETIRED_TO.get(slug, (RETIRED_TEXT,))), noindex=True)

    if pick:
        write("guide/pick", f"무료 웹게임 추천: 장르별로 고르는 법 | {cfg['siteName']}", "설치 없이 바로 하는 무료 웹게임을 쉬는 시간 1~3분용, 머리 쓰는 퍼즐, 액션·슈팅, 오래 하는 RPG·키우기로 나눠 어떤 게임부터 하면 좋을지 골라 드려요.",
              pick + '<p><a href="/guide">공략 전체 보기 →</a></p><!--AD-->', jsonld=[crumbs(cfg, [("공략", "guide"), ("게임 고르는 법", "guide/pick")])])
    if guides:
        base_u = cfg["baseUrl"].rstrip("/")
        hub = ('<h1>공략·추천</h1><p class="lead">5락실 게임을 직접 만든 사람이 게임 코드에 들어 있는 실제 규칙(점수 계산, 속도가 빨라지는 방식, 판정 범위)을 바탕으로 쓴 공략입니다. '
               '처음 하는 분은 각 글의 앞부분만 읽어도 충분하고, 순위를 노린다면 뒤쪽 요령과 숫자 표를 참고하세요.</p>')
        if pick:
            hub += '<a class="gcard" href="/guide/pick"><b>무슨 게임부터 해 볼까? 장르별로 고르는 법</b><br><small class="muted">쉬는 시간 1~3분, 퍼즐, 액션, 오래 하는 게임으로 나눠 골라 드려요.</small></a>'
        known = [k for k, _ in GENRES]
        for k, label in GENRES + [("etc", ETC_LABEL)]:
            part = [x for x in guides if x.get("game") in games_by and (games_by[x["game"]].get("genre") if games_by[x["game"]].get("genre") in known else "etc") == k]
            if part:
                hub += f'<h2>{label}</h2>' + guide_cards(part, games_by)
        ext = [x for x in guides if x.get("ext")]
        if ext:
            hub += ('<h2>다른 게임 공략 (로블록스·마인크래프트 등)</h2><p class="muted">요즘 많이 하는 게임을 처음 하는 분 눈높이로 정리한 비공식 공략이에요. '
                    '각 게임 회사와는 관계없고, 업데이트로 내용이 바뀌면 글도 고쳐요.</p>' + guide_cards(ext, games_by))
        rest = [x for x in guides if x.get("game") not in games_by and not x.get("ext")]
        if rest:
            hub += "<!--AD--><h2>📚 5락실 이야기·기초 안내</h2>" + guide_cards(rest, games_by)
        else:
            hub += "<!--AD-->"
        write("guide", f"게임 공략·가이드 | {cfg['siteName']}", f"{cfg['siteName']} 무료 미니게임 공략 모음: 점수 계산법, 단계별 속도, 순위 올리는 요령을 게임마다 정리했어요.", hub,
              jsonld=[crumbs(cfg, [("공략", "guide")])])
        for x in guides:
            g = games_by.get(x.get("game"))
            toc = '<div class="gtoc" role="navigation" aria-label="목차"><b>목차</b><ol>' + "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t in x["toc"]) + "</ol></div>"
            body = x["body"]
            h2s = [m.start() for m in re.finditer(r"<h2 ", body)]
            if len(h2s) >= 3:  # 광고는 글 중간(세 번째 소제목 앞) 한 곳 + 끝
                body = body[:h2s[2]] + "<!--AD-->" + body[h2s[2]:]
            play = (f'<p class="gplay"><a class="btn" href="/games/{g["slug"]}">▶ {esc(g["name"])} 하러 가기</a><small class="muted">가입 없이 무료{" · 매일 0시 새 판" if (g.get("ranked") or g.get("daily")) else ""}</small></p>' if g else "")  # 순위판·매일 문제가 없는 도구형(픽셀 카드·반응속도·다수결)엔 '새 판'을 붙이지 않음
            if x.get("ext"):  # 다른 게임 공략: 같은 종류 공략 먼저, 그다음 5락실 공략
                rel = ([y for y in guides if y["slug"] != x["slug"] and y.get("ext")] + [y for y in guides if y.get("game") in games_by])[:4]
                play = ('<p class="gcard">ℹ️ 이 글은 5락실이 공개된 정보를 서로 맞춰 보고 정리한 <b>비공식 공략</b>이에요. '
                        f'{esc(x["ext"])}와 게임 개발사와는 관계가 없고, 게임 이름은 어떤 게임인지 알려 드리려고만 썼어요. 로고·공식 그림은 쓰지 않아요.</p>')
            else:
                rel = [y for y in guides if y["slug"] != x["slug"] and (not g or games_by.get(y.get("game"), {}).get("genre") == g.get("genre"))][:4] or [y for y in guides if y["slug"] != x["slug"]][:4]
            u = x["updated"]
            page_body = (f'<h1>{esc(x["title"])}</h1><p class="gmeta">5락실 운영자 · {u[:4]}년 {int(u[5:7])}월 {int(u[8:10])}일 업데이트</p>'
                         f'<p class="lead">{esc(x["description"])}</p>{play}{toc}<div class="gbody">{body}</div>{play}'
                         + (f'<h2>다른 공략</h2>{guide_cards(rel, games_by)}' if rel else "") + '<p><a href="/guide">공략 전체 보기 →</a></p>')
            trail = [("공략", "guide"), (x["title"], f"guide/{x['slug']}")]
            write(f"guide/{x['slug']}", f"{x['title']} | {cfg['siteName']}", x["description"], page_body,
                  jsonld=[{"@context": "https://schema.org", "@type": "Article", "headline": x["title"], "description": x["description"], "inLanguage": "ko",
                           "datePublished": x.get("published", u), "dateModified": u, "author": {"@type": "Organization", "name": cfg["siteName"], "url": base_u + "/about"},
                           "publisher": {"@type": "Organization", "name": cfg["siteName"]}, "mainEntityOfPage": f"{base_u}/guide/{x['slug']}",
                           **({"about": {"@type": "VideoGame", "name": g["name"], "url": f"{base_u}/games/{g['slug']}"}} if g else {})},
                          crumbs(cfg, trail)],
                  og=f"{g['og']}?v={static_ver(g['og'])}" if g and g.get("og") and (HERE / "static" / g["og"]).exists() else None)

    ranked = [g for g in games if g.get("ranked")]
    tabs = "".join(f'<button class="share" type="button" data-g="{g["slug"]}">{esc(g["name"])}</button>' for g in ranked)
    write("rank", f"도전 순위 | {cfg['siteName']}", "5락실 오늘의 도전 순위. 매일 모두 같은 판으로 겨루는 미니게임 기록 TOP 10.",
          f"<h1>🏆 도전 순위</h1><p class=\"lead\">매일 0시(한국 시간)에 새 판이 열리고 오늘 순위가 새로 시작돼요. <b>프로필을 만든 사람의 기록은 7일 동안 보관</b>돼서 '최근 7일' 순위와 <a href=\"/profile\">내 프로필</a>에서 볼 수 있어요. 자동 별명 기록은 그날만 보여요.</p><div class=\"re\">{tabs}</div><p class=\"re\"><button class=\"share\" type=\"button\" data-w=\"0\" style=\"font-weight:800\">오늘</button> <button class=\"share\" type=\"button\" data-w=\"1\">최근 7일 (프로필)</button></p><div class=\"card\"><ol id=\"rk\" class=\"list\"></ol></div>",
          COMMON_JS + RANK_PAGE_JS, noindex=True)  # 숫자만 JS로 채우는 순위표라 글이 거의 없다(2026-11-16)

    gnames = json.dumps({g["slug"]: g["name"] for g in ranked}, ensure_ascii=False)
    write("profile", f"내 프로필 | {cfg['siteName']}", "5락실 프로필. 가입 없이 별명·아바타를 정하고 복구 코드로 다른 기기에서도 코인·스킨을 이어 써요.",
          PROFILE_BODY + MYREC_BODY, COMMON_JS + PROFILE_PAGE_JS + f"const GN={gnames};" + MYREC_JS, noindex=True)
    trail_txt, sound_txt = shared_text(DOWN_NOW)  # 내려가 있는 게임은 안내 문구에서도 뺀다
    bonus_body = BONUS_BODY.replace("@@TRAIL@@", trail_txt).replace("@@SOUND@@", sound_txt)
    write("bonus", f"출석체크·코인 상점 | {cfg['siteName']}", "5락실 출석체크·오늘의 미션. 코인을 모아 아바타·칭호·스킨을 모으고 이어하기에 써요. 게임은 모두 무료.",
          bonus_body, "window.FPG=" + json.dumps({g["slug"]: [g["name"], g.get("icon", "🎮")] for g in games}, ensure_ascii=False) + ";", noindex=True)
    write("admin", f"관리자 | {cfg['siteName']}", "관리자 전용", ADMIN_BODY.replace('<div class="card"><h2>📈', ADMIN_HELP + '<div class="card"><h2>📈', 1) + ADMIN_SKYFB + ADMIN_Q + ADMIN_BOARD, "window.AHG=" + json.dumps({g["slug"]: g["name"] for g in everygame}, ensure_ascii=False) + ";window.AGN=" + json.dumps({g["slug"]: [g["name"], g.get("icon", "🎮"), i] for i, g in enumerate([g for g in everygame if not g.get("hidden")])}, ensure_ascii=False) + ";" + "window.AGI=" + json.dumps(load_grant_items(HERE / "games"), ensure_ascii=False) + ";" + ADMIN_JS + ADMIN_HELP_JS + ADMIN_SKYFB_JS + ADMIN_Q_JS + ADMIN_BOARD_JS, noindex=True)
    # 복구 요청 '주로 한 게임' 고르기: 에잇섬(BK 12/15 '가장 관심도가 높을 것 같은 게임')을 맨 앞에, 나머지는 보이는 게임
    help_games = [g for g in everygame if g["slug"] == "eightsome"] + [g for g in games if g["slug"] != "eightsome"]
    write("board", f"게시판 | {cfg['siteName']}", "5락실 게시판. 게임 이야기, 건의, 오류 제보, 프로필 문의·복구 요청.", BOARD_BODY,
          "window.BGN=" + json.dumps([[g["slug"], g["name"]] for g in help_games], ensure_ascii=False) + ";" + BOARD_JS, noindex=True)
    # 에잇섬 게시판(2026-12-24 BK): 공지·질문·버그 신고·건의 + 댓글 + 자주 묻는 것. 화면 파일은 playground/isleboard/
    isle = next((g for g in games if g["slug"] == "eightsome"), None)
    if isle:
        (out / "board").mkdir(exist_ok=True)
        write("board/eightsome", f"에잇섬 게시판 - 질문·버그 신고·건의 | {cfg['siteName']}", "에잇섬 자주 묻는 것과 질문, 버그 신고, 건의. 기록 되찾기, 실행이 안 될 때, 끊길 때 해결 방법.",
              (HERE / "isleboard" / "body.html").read_text(encoding="utf-8"), (HERE / "isleboard" / "board.js").read_text(encoding="utf-8"), noindex=True,
              og=f"{isle['og']}?v={static_ver(isle['og'])}" if isle.get("og") and (HERE / "static" / isle["og"]).exists() else None)
    write("board-rules", f"게시판 이용 지침 | {cfg['siteName']}", "5락실 게시판 이용 지침과 제재 기준.", BOARD_RULES, noindex=True)

    if has_report:
        def li(x, extra=""):
            q = x["q"]
            return f'<li><a href="/q/{q["id"]}">{esc(q["a"])} vs {esc(q["b"])}</a> · {x["pa"]}% : {x["pb"]}% ({x["t"]:,}표){extra}</li>'
        close = sorted(rpt, key=lambda x: (x["gap"], -x["t"]))[:5]
        far = sorted(rpt, key=lambda x: (-x["gap"], -x["t"]))[:5]
        hot = sorted(rpt, key=lambda x: -x["t"])[:5]
        total = sum(x["t"] for x in sums.values())
        c0, f0 = close[0], far[0]
        parts = [f"<h1>📊 밸런스게임 결과 리포트</h1><p class=\"lead\">{asof.month}월 {asof.day}일 기준, {cfg['siteName']}에 올라온 밸런스게임 {len(qs)}개에 모두 {total:,}표가 모였어요. "
                 f"투표 {REPORT_MIN}표 이상인 질문 {len(rpt)}개만 골라 실제 숫자 그대로 정리했어요(매일 자동 갱신).</p>",
                 f"<div class=\"stat\">가장 팽팽했던 질문은 ‘{esc(c0['q']['a'])} vs {esc(c0['q']['b'])}’로 {c0['pa']}% 대 {c0['pb']}%였고, "
                 f"가장 한쪽으로 쏠린 질문은 ‘{esc(f0['q']['a'])} vs {esc(f0['q']['b'])}’로 {f0['pa']}% 대 {f0['pb']}%였어요.</div>",
                 "<h2>⚖️ 가장 팽팽했던 질문</h2><ol class=\"list\">" + "".join(li(x) for x in close) + "</ol>", "<!--AD-->",
                 "<h2>🏳️ 한쪽으로 쏠린 질문</h2><ol class=\"list\">" + "".join(li(x) for x in far) + "</ol>",
                 "<h2>🔥 가장 많이 투표한 질문</h2><ol class=\"list\">" + "".join(li(x) for x in hot) + "</ol>"]
        for k, e in EMOJI:
            top = max(rpt, key=lambda x: int(stats[x["q"]["id"]].get(k, 0)))
            n = int(stats[top["q"]["id"]].get(k, 0))
            if n >= 3:
                parts.append(f"<p>{e} 반응을 가장 많이 받은 질문: <a href=\"/q/{top['q']['id']}\">{esc(top['q']['a'])} vs {esc(top['q']['b'])}</a> ({n:,}번)</p>")
        parts.append("<p class=\"muted\">같은 사람이 같은 질문에 하루 한 번만 투표할 수 있어요. 숫자를 사람이 고치지 않습니다.</p><p><a href=\"/archive\">밸런스게임 전체 보기 →</a></p>")
        write("report", f"밸런스게임 결과 리포트 | {cfg['siteName']}", f"밸런스게임 실제 투표 결과 정리: 가장 팽팽했던 질문, 한쪽으로 쏠린 질문, 가장 많이 투표한 질문. {asof.month}월 {asof.day}일 기준 자동 갱신.", "".join(parts))

    email = cfg["contactEmail"]
    gl = "".join(f'<li><a href="/games/{g["slug"]}">{esc(g["name"])}</a>: {esc(g["short"])}</li>' for g in games)
    write("about", f"소개 | {cfg['siteName']}", f"{cfg['siteName']} 소개: 직접 만든 무료 미니게임 {len(games)}종과 매일 새 밸런스게임. 운영 원칙과 운영자 안내.",
          f"<h1>소개</h1><p class=\"lead\">{esc(cfg['siteName'])}은 가입 없이 바로 즐기는 무료 웹 오락실입니다. 매일 0시(한국 시간)에 새 판이 열리고, 모두 같은 판으로 도전 순위를 겨룹니다.</p>"
          f"<h2>무엇을 할 수 있나요</h2><ul class=\"list\"><li><a href=\"/guide\">공략·가이드</a>: 게임별 점수 계산법과 요령을 정리한 글</li><li><a href=\"/archive\">밸런스게임</a>: 매일 질문 {cfg['questionsPerDay']}개, 익명 투표 후 실제 선택 비율 확인</li>{gl}</ul>"
          "<h2>운영 원칙</h2><ul class=\"list\"><li>모든 게임은 이 사이트에서 직접 만든 오리지널 게임입니다. 다른 회사 게임의 이름·그림·음악을 가져오지 않습니다.</li>"
          "<li>밸런스게임 질문은 일상·음식·여행·상상 같은 가벼운 주제만 다룹니다. 정치·성별·지역·종교 갈등, 실존 인물 비하, 성적인 내용, 사고·참사는 올리지 않습니다.</li>"
          "<li>투표 비율과 순위는 실제 기록 그대로 보여 줍니다. 숫자를 사람이 고치거나 가짜 투표를 넣지 않습니다.</li>"
          "<li>회원 가입이 없고 이름·연락처를 받지 않습니다. 순위에는 자동으로 붙는 별명만 나옵니다.</li>"
          "<li>광고가 들어가더라도 게임 조작 화면과 떨어진 곳에만 두고 ‘광고’라고 표시합니다.</li></ul>"
          f"<h2>운영자</h2><p>{esc(cfg['siteName'])}은 생활 정보 사이트 <a href=\"https://don3chon.com\">돈 줍는 삼촌</a>을 운영하는 사람이 함께 운영합니다. "
          "오류 제보와 건의는 <a href=\"/contact\">문의</a> 또는 <a href=\"/board\">게시판</a>으로 받습니다. 이용 규칙은 <a href=\"/terms\">이용약관</a>에 있습니다.</p>")
    write("contact", f"문의 | {cfg['siteName']}", f"{cfg['siteName']} 문의: 오류 제보, 밸런스게임 질문 제안, 게시물 신고, 광고·제휴 문의 방법.",
          f"<h1>문의</h1><p class=\"lead\">메일 또는 게시판으로 보내 주세요. 보통 2~3일 안에 답장합니다.</p>"
          f"<div class=\"card\"><p style=\"margin:0\">📮 <a href=\"mailto:{esc(email)}\">{esc(email)}</a></p></div>"
          "<h2>이런 내용을 받아요</h2><ul class=\"list\"><li><b>오류 제보</b>: 게임 이름, 사용 기기(휴대폰/PC), 브라우저, 어떤 상황에서 멈췄는지 적어 주시면 빨리 고칠 수 있어요.</li>"
          "<li><b>밸런스게임 질문 제안</b>: 두 선택지와 한 줄 설명. 운영 원칙에 맞는 질문만 올립니다.</li>"
          "<li><b>게시물·별명 신고</b>: 해당 페이지 주소와 이유. 확인 즉시 숨기거나 지웁니다.</li>"
          "<li><b>광고·제휴 문의</b>: 회사명과 내용.</li></ul>"
          "<p class=\"muted\">개인정보 관련 요청(기록 삭제 등)도 같은 메일로 받습니다. 자세한 내용은 <a href=\"/privacy\">개인정보처리방침</a>을 봐 주세요.</p>")
    write("terms", f"이용약관 | {cfg['siteName']}", f"{cfg['siteName']} 이용약관: 게임·투표·순위·게시판 이용 규칙과 금지 행위.",
          f"<h1>이용약관</h1><p>시행일: {cfg['privacyDate']}</p>"
          f"<h2>1. 목적</h2><p>이 약관은 {esc(cfg['siteName'])}({esc(cfg['baseUrl'])})이 제공하는 무료 미니게임, 밸런스게임 투표, 도전 순위, 게시판 서비스의 이용 규칙을 정합니다.</p>"
          "<h2>2. 서비스</h2><p>모든 서비스는 무료이며 가입 없이 이용합니다. 게임과 질문은 예고 없이 추가·변경·종료될 수 있습니다. 매일 0시(한국 시간)에 오늘의 판과 순위가 새로 시작됩니다.</p>"
          "<h2>3. 금지 행위</h2><ul class=\"list\"><li>자동 프로그램·매크로로 투표하거나 점수를 올리는 행위</li><li>점수 기록을 조작하거나 서버에 비정상적인 요청을 보내는 행위</li>"
          "<li>게시판에 욕설·비방·음란물·광고·개인정보를 올리는 행위</li><li>사이트 운영을 방해하는 행위</li></ul>"
          "<p>위 행위가 확인되면 해당 기록·게시물을 알리지 않고 지우거나 이용을 제한할 수 있습니다.</p>"
          "<h2>4. 게시물</h2><p>게시판 글의 책임은 작성자에게 있습니다. 운영 원칙이나 법에 어긋나는 글, 신고가 쌓인 글은 숨기거나 삭제할 수 있습니다.</p>"
          "<h2>5. 광고</h2><p>사이트에는 제3자 광고가 표시될 수 있으며 ‘광고’라고 구분해 표시합니다. 광고 속 상품·서비스에 대한 책임은 해당 광고주에게 있습니다.</p>"
          "<h2>6. 저작권</h2><p>사이트의 게임(프로그램 코드 포함), 캐릭터, 그림, 글은 운영자의 저작물입니다. 운영자의 허락 없이 복제·수정·재배포하거나, 다른 사이트·앱·게임 포털에 올리거나, 판매·상업적으로 이용하는 것을 금지합니다. 소스 코드가 GitHub 등에 공개되어 있어도 같습니다. 일부 음악·효과음·3D 모델·글꼴·라이브러리는 각 원작자의 라이선스(CC0·SIL OFL·MIT 등)를 따르며, 이 조항은 그 라이선스를 바꾸지 않습니다. 결과 화면·플레이 영상 공유와 링크 공유는 자유롭게 하셔도 됩니다. 허락 문의는 <a href=\"/contact\">문의 페이지</a>로 받습니다.</p>"
          "<h2>7. 책임의 한계</h2><p>무료 서비스 특성상 기록 유실이나 일시 중단이 생길 수 있으며, 고의나 중대한 과실이 없는 한 이에 대한 책임을 지지 않습니다.</p>"
          f"<h2>8. 문의</h2><p><a href=\"mailto:{esc(email)}\">{esc(email)}</a> · <a href=\"/contact\">문의 페이지</a></p>")
    write("privacy", f"개인정보처리방침 | {cfg['siteName']}", f"{cfg['siteName']} 개인정보처리방침",
          f"<h1>개인정보처리방침</h1><p>시행일: {cfg['privacyDate']}</p><h2>1. 수집하는 정보</h2><p>회원 가입이 없고 이름·연락처를 받지 않습니다. 투표와 반응 버튼을 누르면 '어떤 질문에 어느 쪽을 골랐는지'만 숫자로 집계합니다.</p>"
          "<h2>2. 중복 투표 방지</h2><p>같은 사람의 중복 투표를 막기 위해 접속 IP 주소를 비밀값과 함께 되돌릴 수 없는 해시값으로 바꿔 최대 2일 동안 보관한 뒤 자동 삭제합니다. 원래 IP 주소는 저장하지 않습니다. 이용자의 브라우저에는 이미 투표한 질문 목록이 저장됩니다(브라우저에서 언제든 삭제 가능).</p>"
          "<h2>3. 방문자 수 집계</h2><p>하루 방문자 수를 알기 위해 접속 IP 주소를 날짜·비밀값과 함께 되돌릴 수 없는 해시값으로 바꿔 그날 하루만 보관하고, 다음 날에는 날짜별 방문자 숫자만 남기고 해시값을 삭제합니다. 원래 IP 주소는 저장하지 않으며, 날짜가 바뀌면 같은 사람인지 알 수 없습니다. 게임별 이용자 수와 플레이 횟수도 같은 방식(게임·날짜·비밀값을 넣은 해시를 그날 하루만 보관한 뒤 게임별 날짜별 숫자만 남김)으로 집계합니다. 어디에서 들어왔는지(유튜브·검색·SNS·직접 입력 같은 갈래, 링크 꼬리표, 처음 연 페이지 갈래(홈·게임·투표·공략 등), 어떤 앱이나 기기 종류로 열었는지(유튜브 앱·카카오톡·휴대폰·컴퓨터 같은 갈래))도 같은 방식으로 하루 한 번만 세고 날짜별 숫자만 남깁니다. 들어온 페이지 주소 자체와 브라우저 정보 원문은 보내지 않습니다. 빙글 탑은 한 판의 종류(오늘의 탑·주간 리그·끝없는 탑), 끝난 단계와 걸린 초, 끝난 까닭(졌음·다 막음·도중에 나감), 그 기기에서 몇 번째 판인지(첫 판·둘째·3~5번째·6번째 이상)를 사람과 이어지지 않는 날짜별 숫자로만 더하며, IP·해시·별명은 받지 않습니다. 끊어진 하늘은 새로 시작한 사람이 어디까지 진행하는지(시작·첫 처치·첫 임무·5레벨 등 단계) 알기 위해 단계별 날짜별 숫자와, 시작한 날·처음 들어온 갈래(유튜브·검색·SNS·직접·기타·링크 꼬리표)별 단계 숫자만 1씩 올리며, IP·해시·이름 등 사람을 알아볼 값은 저장하지 않습니다(같은 브라우저는 단계마다 한 번만 보내도록 브라우저에 표시와 시작한 날·들어온 갈래만 남깁니다). 또한 3분 넘게 한 판에서 한 번, 기기 종류(휴대폰·컴퓨터)와 화면 움직임 빠르기 구간(초당 장면 수)만 날짜별 숫자로 1씩 올립니다. 에잇섬은 어떤 기기에서 얼마나 매끄럽게 돌아가는지 알기 위해 한 판에 한 번, 기기 종류(휴대폰·컴퓨터)·기기 성능 구간(메모리와 코어 수 구간)·맵·화질 단계·화면 움직임 빠르기 구간을 날짜별 숫자로 1씩 올립니다. 휴대폰과 컴퓨터의 난이도를 견주기 위해 판마다 처치 수·싸운 시간(분)·상대 종류(사람·봇 단계)·자동 사격을 켰는지도 같은 방식으로 세고, 머문 시간 구간·판 수 구간·마지막에 보던 화면·처음 두 판의 첫 처치 시간 구간·멈춤이 생겼는지도 셉니다. 어느 것에도 기기 이름·IP·해시 등 사람이나 기기를 알아볼 값은 저장하지 않습니다. 쟁반 드리프트는 처음 하는 사람이 어디까지 가는지 알기 위해 단계(열기·출발·첫 바퀴·완주 등)와 여는 데 걸린 시간·화면 움직임 빠르기 구간을, 기기 종류(휴대폰·컴퓨터)와 전에 달려 본 적이 있는지만 나누어 날짜별 숫자로 1씩 올리며, IP·해시·이름 등 사람을 알아볼 값은 저장하지 않습니다. 프로필(별명)을 만든 이용자는 게임 기록 관리를 위해 프로필 별명·날짜·게임·판 수·최고 점수(판마다 시간을 겨루는 게임은 걸린 시간과, 그 시간이 맞는지 확인하는 조작 기록도 함께)를 프로필이 있는 동안 보관하며, 프로필을 삭제하면 순위에서는 바로 사라지고 나머지는 실수로 지운 경우를 위해 30일 동안 보관한 뒤 완전히 삭제됩니다(복구 코드 원문은 저장하지 않으며, 같은 코드가 다시 쓰이지 않게 되돌릴 수 없는 해시값만 남깁니다). 기록이 잘못 바뀌었을 때 되돌리려고 프로필 내용의 사본을 하루 한 벌씩 최대 60일 보관합니다. 1년 동안 쓰지 않은 프로필(에잇섬 기록이 있으면 3년)은 같은 절차로 자동 삭제됩니다. 브라우저가 저장 내용을 스스로 지웠을 때 기록을 되살리기 위해 이용자의 브라우저에 복구 코드 또는 에잇섬 기록을 담은 쿠키를 하나 저장하며(이 사이트의 기록 복구에만 쓰고 광고나 추적에는 쓰지 않음), 프로필 화면의 ‘이 기기에서 코드 지우기’로 지울 수 있습니다. 이용자의 브라우저에는 오늘 이미 집계됐는지 표시하는 날짜만 저장됩니다.</p><p>게시판에 글이나 댓글을 쓰면 별명·내용·시각을 글을 지울 때까지 보관하고, 운영자가 빨리 답하도록 새 글의 번호·별명·제목·내용 일부를 운영자의 텔레그램으로 보냅니다(비밀글은 번호와 별명만). 에잇섬 버그 신고는 이용자가 끄지 않으면 보내기 전에 보여 드린 기기 정보(운영체제·브라우저·화면 크기·메모리·그래픽 장치 이름·마지막 판의 빠르기)를 글에 붙이며, 쓴 사람과 운영자만 볼 수 있습니다. 사고에 대비한 전체 백업은 암호화해 매일 만들고 90일 뒤 지웁니다.</p>"
          "<h2>4. 광고와 쿠키</h2><p>이 사이트는 Google 애드센스, 카카오 애드핏 등 제3자 광고를 게재할 수 있으며, 광고 영역에는 ‘광고’라고 표시합니다. Google을 포함한 제3자 공급업체는 쿠키를 사용하여 이용자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 게재합니다. "
          "맞춤 광고는 <a href=\"https://adssettings.google.com\" rel=\"nofollow\">Google 광고 설정</a>에서 끌 수 있고, <a href=\"https://www.aboutads.info\" rel=\"nofollow\">aboutads.info</a>에서 제3자 쿠키 사용을 거부할 수 있습니다.</p>"
          f"<h2>5. 문의</h2><p><a href=\"mailto:{esc(email)}\">{esc(email)}</a></p>")

    base = cfg["baseUrl"].rstrip("/")
    lm = today().isoformat()
    sm = "".join(f"<url><loc>{base}/{p}</loc><lastmod>{(p[2:6] + '-' + p[6:8] + '-' + p[8:10]) if p.startswith('q/') else lm}</lastmod></url>" for p in pages)
    # RSS = 공략 글(색인되는 페이지). 질문 페이지는 noindex 라 넣지 않는다(2026-11-16, 색인 빠르게).
    def _rfc(d):
        return datetime.fromisoformat(d[:10]).replace(tzinfo=KST).strftime('%a, %d %b %Y 00:00:00 +0900')
    items = "".join(f"<item><title>{esc(g['title'])}</title><link>{base}/guide/{g['slug']}</link><guid>{base}/guide/{g['slug']}</guid>"
                    f"<pubDate>{_rfc(g['updated'])}</pubDate><description>{esc(g['description'])}</description></item>" for g in guides[:50])
    (out / "feed.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>{esc(cfg["siteName"])} 게임 공략</title><link>{base}/</link>'
                                  f'<description>{esc(cfg["description"])}</description><language>ko</language>{items}</channel></rss>', encoding="utf-8")
    import shutil
    shutil.copytree(HERE / "static", out, dirs_exist_ok=True)
    # 내린 네온 듀얼 본체(12/26): 원본은 저장소에 두고, 사이트에는 안내로 넘기는 한 줄만
    (out / "duel-app" / "index.html").write_text('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex"><title>네온 듀얼 서비스 종료 안내</title><script>top.location.replace("/games/duel")</script><p>네온 듀얼은 서비스를 종료했어요. <a href="/games/eightsome" target="_top">에잇섬 하러 가기</a></p></html>', encoding="utf-8")
    for f in ("look.html", "look.js"):  # 빙글 탑 그림 확인용 개발 화면은 사이트에 안 올린다
        (out / "binggeul-app" / f).unlink(missing_ok=True)
    for app in ("jaengban-app", "equity-app", "binggeul-app", "dollshop-app", "cubeduel-app"):  # baram-app 은 한 파일이라 해당 없음, duel-app 은 손으로 ?v= 를 올림
        if (out / app).is_dir():
            stamp_app(out / app)
    # 끊어진 하늘 영어판(레딧 베타, BK 11/15): games/sky/en.html → /en/sky (번역 결과물 static/js/sky-en.js 는 src3d/sky/i18n/build-en.mjs 로 만들어 커밋)
    if (HERE / "games/sky/en.html").exists() and (HERE / "static/js/sky-en.js").exists():
        # 영어 제목 포스터·공유 미리보기가 있으면 그걸 쓴다(레딧 미리보기에 한글 제목이 뜨지 않게, posters.py 가 sky@en 으로 찍음)
        sky_poster = "img/sky-en-poster.jpg" if (HERE / "static/img/sky-en-poster.jpg").exists() else "img/sky-poster.jpg"
        sky_og = "og/sky-en.jpg" if (HERE / "static/og/sky-en.jpg").exists() else "og/sky.jpg"
        (out / "en").mkdir(exist_ok=True)
        v = lambda rel: (f"?v={static_ver(rel)}" if static_ver(rel) else "")
        en_style = re.search(r"<style>(.*?)</style>", (HERE / "games/sky/en.html").read_text(encoding="utf-8"), re.S).group(1)
        sky_eg = next((eg for eg in en_guides if eg.get("game") == "sky" and f"guide/{eg.get('ko')}" in EN_ALT), None)
        # 영어 공략 /en/guide/<slug> (2026-11-16 BK): 한국어 공략의 영어판, hreflang 짝. 광고 없이 en.html 과 같은 모양.
        for eg in en_guides:
            if f"guide/{eg.get('ko')}" not in EN_ALT:
                continue
            (out / "en" / "guide").mkdir(parents=True, exist_ok=True)
            u_en, u_ko = f"{base}/en/guide/{eg['slug']}", f"{base}/guide/{eg['ko']}"
            toc = '<div class="gtoc" role="navigation" aria-label="Contents"><b>Contents</b><ol>' + "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t in eg["toc"]) + "</ol></div>"
            play = '<p><a class="btn" href="/en/sky">▶ Play Broken Sky free</a> <small class="muted">In your browser, no install, no sign-up</small></p>'
            u = eg["updated"]
            ld = {"@context": "https://schema.org", "@type": "Article", "headline": eg["title"], "description": eg["description"], "inLanguage": "en",
                  "datePublished": eg.get("published", u), "dateModified": u, "author": {"@type": "Organization", "name": "5raksil", "url": base + "/about"},
                  "publisher": {"@type": "Organization", "name": "5raksil"}, "mainEntityOfPage": u_en, "about": {"@type": "VideoGame", "name": "Broken Sky", "url": base + "/en/sky"}}
            ld_s, ud = json.dumps(ld, ensure_ascii=False).replace("</", "<\\/"), date.fromisoformat(u)
            (out / "en" / "guide" / f"{eg['slug']}.html").write_text(
                f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                f'<title>{esc(eg["title"])} | 5raksil</title><meta name="description" content="{esc(eg["description"])}"><link rel="canonical" href="{u_en}">'
                f'<link rel="alternate" hreflang="en" href="{u_en}"><link rel="alternate" hreflang="ko" href="{u_ko}">'
                f'<meta property="og:title" content="{esc(eg["title"])}"><meta property="og:description" content="{esc(eg["description"])}"><meta property="og:url" content="{u_en}"><meta property="og:type" content="article">'
                f'<meta property="og:image" content="{base}/{sky_og}{v(sky_og)}"><meta property="og:locale" content="en_US"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/apple-touch-icon.png">'
                f'<script type="application/ld+json">{ld_s}</script><style>{en_style}{SKY_EN_SHOP_CSS}</style></head><body><main>'
                f'<header><a href="/en/sky">← Broken Sky</a><a href="/guide/{eg["ko"]}" hreflang="ko">한국어</a></header>'
                f'<h1>{esc(eg["title"])}</h1><p class="muted">By the 5raksil developer · updated {ud:%B} {ud.day}, {ud.year}</p>'
                f'<p class="lead">{esc(eg["description"])}</p>{play}{toc}<div class="gbody">{eg["body"]}</div>{play}</main>'
                f'<script>var VH={json.dumps(urlparse(cfg["baseUrl"]).hostname)};{VISIT_JS}{SRC_JS}{GAMEPLAY_JS}</script></body></html>', encoding="utf-8")
            sm += f"<url><loc>{u_en}</loc><lastmod>{lm}</lastmod></url>"
        gcard = (f'<a class="gcard" href="/en/guide/{sky_eg["slug"]}"><b>{esc(sky_eg["title"])}</b><br><small class="muted">{esc(sky_eg["description"])}</small></a>' if sky_eg else "")
        sky_items = [{**d, "en": SKY_ITEM_EN.get(d["id"], d["name"]), "kn": SKY_ITEM_EN.get(d["k"], d["kn"])} for d in GAME_ITEMS if d["g"] == "sky"]
        spv = shop_ver()
        sky_pv = "".join(f'<img src="/img/shop/sky-{d["k"]}-{d["id"]}.webp?v={spv}" alt="" width="288" height="216" loading="lazy">' for d in sky_items[:5])
        shop = (f'<details id="gshop" class="gshop" data-g="sky"><summary>🛒 Cosmetics shop for this game <small>· 🪙 <b class="gsc">0</b> · tap to open</small><span class="pv">{sky_pv}</span></summary><div class="gsb"></div></details>'
                if sky_items else "")
        en_shop = (f"<script>const BONUS_MAX={BONUS_MAX_COINS},SHIELD=[{SHIELD_PRICE},{SHIELD_MAX}],SPV={json.dumps(spv)},GITEMS={json.dumps(sky_items, ensure_ascii=False)};{SKY_EN_BONUS_JS}</script>" if sky_items else "")
        (out / "en" / "sky.html").write_text((HERE / "games/sky/en.html").read_text(encoding="utf-8").replace("</style>", SKY_EN_SHOP_CSS + "</style>", 1)
                                         .replace("<!--SHOP-->", shop).replace("<!--GUIDE-->", gcard).replace("<!--BONUSJS-->", en_shop).replace("{{SKYV}}", v("js/sky-en.js")).replace("/img/sky-poster.jpg{{POSTERV}}", f"/{sky_poster}{v(sky_poster)}").replace("/og/sky.jpg{{OGV}}", f"/{sky_og}{v(sky_og)}")
                                         # 순 방문자 신호(11/16): 이 페이지는 page()를 안 거쳐서 빠져 있었다 → 레딧 유입이 관리자 방문자 수에 안 잡혔음
                                         .replace("</body>", f'<script>var VH={json.dumps(urlparse(cfg["baseUrl"]).hostname)};{VISIT_JS}{SRC_JS}{GAMEPLAY_JS}</script></body>', 1), encoding="utf-8")
        sm += f"<url><loc>{base}/en/sky</loc><lastmod>{lm}</lastmod></url>"
    # 에잇섬 영어 대문(12/25): games/eightsome/en.html → /en/eightsome. 본체는 같은 파일에 ?lang=en(글만 영어로 바꾸는 층 duel-app/island-en.js). 광고 없음
    if "games/eightsome" in EN_ALT:
        (out / "en").mkdir(exist_ok=True)
        v = lambda rel: (f"?v={static_ver(rel)}" if static_ver(rel) else "")
        (out / "en" / "eightsome.html").write_text((HERE / "games/eightsome/en.html").read_text(encoding="utf-8")
                                                   .replace("{{OGV}}", v("og/eightsome-en.jpg")).replace("{{KEYV}}", v("img/eightsome-key.jpg")).replace("<!--PROFILEJS-->", f"<script>{PROFILE_JS}</script>")
                                                   .replace("</body>", f'<script>var VH={json.dumps(urlparse(cfg["baseUrl"]).hostname)};{VISIT_JS}{SRC_JS}{GAMEPLAY_JS}</script></body>', 1), encoding="utf-8")
        sm += f"<url><loc>{base}/en/eightsome</loc><lastmod>{lm}</lastmod></url>"
    (out / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{sm}</urlset>', encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: {base}/sitemap.xml\n", encoding="utf-8")
    (out / "favicon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0c0620"/><rect x="2" y="2" width="28" height="28" rx="7" fill="none" stroke="#ff3d7f" stroke-width="2"/><path d="M10 8h12v4h-8v3h6l2 2v6l-2 2H10v-4h8v-3h-8z" fill="#ffd23f"/></svg>', encoding="utf-8")
    if pub := cfg.get("adsensePublisherId", "").strip():
        (out / "ads.txt").write_text(f"google.com, {pub}, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
    return {"questions": len(qs), "today": latest, "pages": len(pages)}


if __name__ == "__main__":
    _cfg = json.loads((HERE / "config.json").read_text(encoding="utf-8"))
    _ids = [q["id"] for q in load_questions(_cfg)]
    _stats = {} if os.environ.get("PG_NO_STATS") else fetch_stats(_cfg["baseUrl"], _ids)
    r = build(Path(sys.argv[1] if len(sys.argv) > 1 else "dist"), stats=_stats)
    print(f"놀이터: 질문 {r['questions']}개, 오늘 {r['today']}, 페이지 {r['pages']}개")

"""5락실 게임 코드 버그 찾기 (BK 12/28 카드 '버그 찾기 20~35달러', 1/10 에 사라질 API 크레딧).

1) 게임 코드를 약 20만 바이트 조각으로 나눠 줄 번호를 붙이고, 조각마다 다른 눈(손님이 겪는 고장 / 저장·기록·통신)이 읽는다.
2) 찾은 것은 다른 눈이 같은 조각 + 관련 함수 정의를 놓고 다시 따져 confirmed / plausible / refuted 를 매긴다.
결과에는 기록 조작 구멍처럼 고치기 전에 알려지면 안 되는 내용이 있을 수 있고 저장소·실행 기록은 공개라서,
PR 을 열지 않고 config/bughunt_cert.pem 으로 잠근 파일(/tmp/bughunt/*.cms)만 남긴다. 화면 출력에도 내용은 찍지 않는다.
python -m pipeline.bughunt plan : 돈을 쓰지 않고 조각 수와 예상 비용만 본다.
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

from . import claude_jobs as cj
from . import credit_burn as B
from .claude_jobs import OPUS, ROOT, S, arr, obj

JOB = "bughunt"
OUT = pathlib.Path("/tmp/bughunt")
CERT = ROOT / "config/bughunt_cert.pem"
CHUNK = 200_000        # 한 조각 바이트
OVERLAP = 60           # 큰 파일을 자를 때 겹치는 줄 수
FIND_MAX, CHECK_MAX = 64000, 32000  # 잘리면 통째로 버리니 찾기는 넉넉하게(쓴 만큼만 낸다)
CHECK_KEEP = 12.0      # 따지기 몫으로 먼저 떼어 두는 돈(달러)
OUT_GUESS = 14000      # 미리 보기에 쓰는 요청당 출력 토큰(생각 포함) 어림
PG = "playground/"
DUEL, APP = PG + "static/duel-app/", PG + "static/"

# 이름: (한 줄 설명, 파일들, 눈들)
GROUPS: dict[str, tuple[str, list[str], str]] = {
    "island": ("에잇섬: 8인 섬 총싸움(공개, 주력). 화면·조작·규칙 본체", [DUEL + "island.js"], "phone rules"),
    "islandsim": ("에잇섬: 규칙 계산·봇·온라인·성장·일일·탈것·문·투구·사격장",
                  [DUEL + f"island-{x}.js" for x in ("sim", "net", "prog", "daily", "id", "veh", "door", "helm", "range")] + [DUEL + "island.html", DUEL + "audio.js", DUEL + "island-en.js"]
                  + [PG + "games/eightsome/game.js", PG + "games/eightsome/body.html", PG + "isleboard/board.js"], "phone rules"),
    "islandmap": ("에잇섬: 맵 지형·충돌·밀물", [DUEL + f"island-{x}.js" for x in ("world", "town", "arena", "tide", "tide2")] + [DUEL + "assets.js"], "rules"),
    "common": ("5락실 모든 게임이 같이 쓰는 저장·코인·기록 코드(window.Profile, window.Bonus, submitScore). 사이트를 굽는 파이썬 파일이라 JS 가 "
               "문자열 안에 있고 역슬래시가 두 번 보인다(고장 아님)", [PG + "build.py", APP + "js/tester.js"], "phone flow"),
    "server": ("5락실 서버(Cloudflare Pages Functions + D1): 기록·프로필·코인·게시판·온라인 방",
               ["coop/src/index.js", PG + "lib/*.js", PG + "functions/api/*.js", PG + "functions/api/coop/isle/*.js"], "flow rules"),
    "jaengban": ("쟁반 드리프트: 카트 레이싱(테스터 전용)",
                 [APP + f"jaengban-app/{x}.js" for x in ("main", "sim", "phys", "net", "room", "events", "maps", "props", "world", "stuff", "fx")]
                 + [APP + "jaengban-app/index.html", PG + "games/jaengban/game.js"], "phone rules"),
    "dollshop": ("얼음! 인형가게: 정리 퍼즐(테스터 전용)",
                 [APP + f"dollshop-app/{x}.js" for x in ("main", "sim", "levels", "room", "audio")] + [APP + "dollshop-app/index.html", PG + "games/dollshop/game.js"], "phone rules"),
    "binggeul": ("빙글 탑: 돌리는 타워 디펜스(테스터 전용)",
                 [APP + f"binggeul-app/{x}.js" for x in ("main", "sim", "rank", "ui", "world", "stage", "fx", "audio")]
                 + [APP + "binggeul-app/index.html", PG + "games/binggeul/game.js"], "phone rules"),
    "baram": ("바람한수: 턴제 대결(테스터 전용)", [APP + "baram-app/index.html", PG + "games/baramhansu/game.js"], "phone rules"),
    "bottom60": ("바닥부터 60일: 인생 시뮬레이션(테스터 전용)",
                 [APP + f"equity-app/{x}.js" for x in ("game", "life", "town", "neighbors", "cards", "scene")] + [PG + "games/bottom60/game.js"], "rules"),
    "raid": ("네온 레이드(공개)", [APP + "js/raid.js", PG + "games/raid/*.js", PG + "games/raid/body.html"], "phone rules"),
    "survivor": ("네온 생존자(공개)", [APP + "js/survivor.js", PG + "games/survivor/*.js", PG + "games/survivor/body.html"], "phone rules"),
    "starlight": ("별빛 요격대(공개)", [APP + "js/starlight.js", PG + "games/starlight/*.js", PG + "games/starlight/body.html"], "phone rules"),
    "mongle": ("몽글숲 아지트(공개)", [APP + "js/mongle.js", PG + "games/mongle/*.js", PG + "games/mongle/body.html"], "phone rules"),
    "lasso": ("네온 올가미(공개)", [PG + "games/lasso/game.js", PG + "games/lasso/body.html"], "phone rules"),
    "small1": ("작은 게임들(공개): 별똥별 피하기, 통통 네온런, 하늘 탑 쌓기",
               [APP + "js/dodge.js"] + [PG + f"games/{g}/{f}" for g in ("dodge", "tongtong", "tower") for f in ("game.js", "body.html")], "phone rules"),
    "small2": ("작은 게임들(공개): 틀린그림찾기, 별사탕 합치기, 딱 멈춰, 초성 퀴즈, 숫자 퍼즐, 반응속도, 다수결, 게이머 면허증(사진을 도트로)",
               [PG + f"games/{g}/{f}" for g in ("spot", "starcandy", "stop", "chosung", "numpuzzle", "reaction", "majority", "pixelcard")
                for f in ("game.js", "body.html")], "phone rules"),
}
ORDER = ["island", "islandsim", "common", "server", "raid", "survivor", "starlight", "mongle", "lasso", "small1", "small2",
         "jaengban", "dollshop", "binggeul", "baram", "bottom60"]  # 돈이 모자라면 뒤부터 빠진다. 맵 지형(islandmap)은 두 번째 실행에서 뺌
SHARED = ["playground/lib/*.js", "playground/functions/api/*.js", "playground/functions/api/coop/isle/*.js", "coop/src/index.js", "playground/build.py"]

BASE = ("너는 웹게임 코드를 읽고 실제 고장을 찾는 시험관이다. 아이와 어른이 휴대폰·PC 브라우저에서 하는 무료 게임이다. "
        "주석은 만든 사람의 의도다. 주석에 일부러 그랬다고 적힌 것은 고장이 아니다. "
        "코드에서 끝까지 따라가 확인한 고장만 쓴다. 취향, 코드 정리, 이름, 성능 짐작, 오지 않을 상황은 쓰지 않는다. "
        "이 조각 밖의 코드에 달린 일이면 trigger 에 무엇을 가정했는지 쓴다. 확실한 것이 없으면 빈 목록을 낸다. "
        "코드가 조각으로 잘려 정의가 안 보이는 것은 고장이 아니다. ")
# 첫 실행(12/28)의 눈은 'play'(손님이 겪는 고장)와 'data'(기록·통신)였다. 두 번째(12/29, BK '오늘 해요')는 다른 눈으로 봐서 새 고장을 찾는다.
AGAIN = "이번에는 넓게 훑지 말고 아래 눈 하나로 깊게 본다. 이 눈으로 찾은 것이면 멈춤·저장 깨짐도 쓰고, 이 눈과 상관없는 것은 쓰지 않는다. "
EYES = {
    "phone": AGAIN + "너의 눈: 휴대폰과 환경. 손가락 둘 이상·손 떼기 빠짐(touchcancel), 화면 돌리기·주소창·노치·키보드로 크기 바뀜, 아이폰 소리 잠김, "
             "전화·앱 전환 뒤 돌아옴, 느린 폰(초당 20장)과 120Hz 화면에서 속도·판정이 달라짐, 저장 칸을 못 쓰는 브라우저, WebGL 끊김, 작은 화면에서 못 누르는 단추.",
    "rules": AGAIN + "너의 눈: 규칙과 조합. 같은 순간 두 일이 겹침(죽음과 성공, 보상과 나가기), 아이템·기술·모드 조합에서만 틀리는 계산, 설명 글의 숫자와 실제 숫자가 다름, "
             "봇·적이 막히거나 노는 자리, 끝 값(0, 최대, 마지막 단계)에서 틀림, 쉬운 꼼수로 점수·코인이 끝없이 오름.",
    "flow": AGAIN + "너의 눈: 순서와 실패. 같은 요청 둘이 동시에 옴(읽고 고쳐 쓰는 사이 끼어듦), 중간에 실패했을 때 반만 남는 기록, 다시 보내기로 두 번 적힘, "
            "서버가 늦거나 틀린 모양으로 답할 때, 새 판이 올라간 뒤에도 옛 화면·옛 저장 모양으로 오는 값, 며칠 쌓인 자료에서만 틀리는 셈.",
}
FIND_SYS = ("findings 는 심한 순서로 최대 12개. level: 높음(게임이 끊기거나 기록·코인을 잃거나 남의 것을 건드림) / 중간(자주 보이는 틀린 동작) / 낮음. "
            "file 과 line 은 받은 코드에 붙은 것 그대로. quote 는 문제 줄을 글자 그대로 한두 줄. "
            "trigger 는 어떤 순서로 하면 나는지, result 는 손님이 보는 것, fix 는 최소로 고치는 법. "
            "symbols 는 다시 확인할 때 봐야 할 함수·변수 이름 최대 5개. 한국어, 짧은 문장.")
FIND = obj({"findings": arr(obj({"level": S, "file": S, "line": S, "quote": S, "title": S, "trigger": S, "result": S, "fix": S, "symbols": arr(S)}))})
CHECK_SYS = ("다른 시험관이 낸 고장 목록이 맞는지 따진다. 틀렸다는 증거부터 찾는다(이미 막는 코드, 부르는 쪽의 조건, 주석에 적힌 의도, 도달할 수 없는 상태). "
             "같은 고장이 두 번 있으면 하나만 남기고 나머지는 duplicate. verdict: confirmed(코드로 끝까지 따라가 확인) / plausible(이 코드만으로는 못 정함) / refuted / duplicate. "
             "조각이 잘려 정의가 안 보인다는 이유뿐이면 refuted. level 은 높음/중간/낮음으로 다시 매긴다. why 는 판단 근거 줄을 짚어 두세 문장, fix 는 고칠 법(더 나은 법이 있으면 바꾼다). 받은 id 마다 하나씩. 한국어.")
CHECK = obj({"checks": arr(obj({"id": S, "verdict": S, "level": S, "why": S, "fix": S}))})


def files(pats: list[str]) -> list[str]:
    out = []
    for p in pats:
        got = sorted(x.relative_to(ROOT).as_posix() for x in ROOT.glob(p) if x.is_file())
        if not got:
            raise FileNotFoundError(p)
        out += [x for x in got if x not in out]
    return out


def _part(path: str, lines: list[str], a: int, b: int) -> str:
    return f"=== {path} ({a + 1}~{b}줄 / 전체 {len(lines)}줄)\n" + "\n".join(f"{i + 1}|{lines[i]}" for i in range(a, b))


def chunks(paths: list[str], size: int = CHUNK) -> list[str]:
    """파일들을 size 바이트 안쪽 조각으로. 작은 파일은 묶고, 큰 파일은 줄에서 자르며 조금 겹친다."""
    out, cur, n = [], [], 0
    for p in paths:
        lines = (ROOT / p).read_text(encoding="utf-8").split("\n")
        w = [len(x.encode()) + len(str(i + 1)) + 2 for i, x in enumerate(lines)]
        if n and n + sum(w) > size:
            out.append("\n\n".join(cur))
            cur, n = [], 0
        a = 0
        while True:
            b, m = a, 0
            while b < len(lines) and (m + w[b] <= size or b == a):
                m += w[b]
                b += 1
            if b >= len(lines):
                cur.append(_part(p, lines, a, b))
                n += m
                break
            out.append(_part(p, lines, a, b))
            a = max(b - OVERLAP, a + 1)
    if cur:
        out.append("\n\n".join(cur))
    return out


def units() -> dict[str, dict]:
    out = {}
    for g in ORDER:
        about, pats, eyes = GROUPS[g]
        ps = files(pats)
        for i, t in enumerate(chunks(ps)):
            out[f"{g}-{i}"] = {"group": g, "about": about, "text": t, "eyes": eyes.split(), "paths": ps}
    return out


def est(size: int, reqs: int, out: int = OUT_GUESS, per_tok: float = 2.8) -> float:
    """배치 값(50%) 어림. size = 입력 바이트."""
    pin, pout, _ = cj.PRICES[OPUS]
    return (size / per_tok * pin + reqs * out * pout) / 1e6 * 0.5


def worst(r: B.Req) -> float:
    """이 요청이 낼 수 있는 가장 큰 돈: 출력 한도를 다 쓰고 입력도 넉넉히(1.5바이트=1토큰, 12/28 실제는 1.6~1.85)."""
    return est(len(r.system.encode()) + len(r.user.encode()) + 2000, 1, r.max_tokens, 1.5)


def find_reqs(us: dict[str, dict]) -> list[B.Req]:
    return [B.Req(f"{k}--{e}", BASE + EYES[e] + "\n" + FIND_SYS, f"게임: {u['about']}\n\n{u['text']}", FIND, max_tokens=FIND_MAX)
            for k, u in us.items() for e in u["eyes"]]


BROKEN: list[int] = []  # 묶음 오류가 나면 채워진다 → 새 묶음을 안 보낸다


def waves(today: dt.date, reqs: list[B.Req], keep: float, retry: bool, have: dict[str, dict]) -> dict[str, dict]:
    """앞에서부터 '전부 최악이어도 남은 상한 안'인 만큼씩 나눠 보낸다 → 상한은 절대 안 넘는다.
    keep: 남겨 둘 돈. 다음 묶음은 지금까지 나온 실제 평균 값으로 keep 을 지킬 만큼만. retry: 답이 없던 것은 덜 깊게 한 번 더(맨 뒤)."""
    res = {r.cid: have[r.cid] for r in reqs if r.cid in have}
    queue, again, sent, base = [r for r in reqs if r.cid not in res], set(), 0, cj.spent(today, JOB)
    while queue and not BROKEN:
        left = min(cj.JOB_CAP[JOB] - cj.spent(today, JOB), cj.cap_usd(today) - cj.spent(today)) - 0.01
        used = cj.spent(today, JOB) - base
        avg = used / sent if sent else None
        take, bad, exp = [], 0.0, 0.0
        for r in queue:
            bad += worst(r)
            exp += avg if avg else est(len(r.user.encode()), 1)
            if bad > left or exp > left - keep:
                break
            take.append(r)
        if not take:
            print(f"[{JOB}] 상한 때문에 {len(queue)}개는 안 보냄")
            break
        try:
            got = B.ask_many(JOB, take, need_each=sum(map(worst, take)) / len(take))
        except cj.BudgetError as e:
            print(e)
            break
        except Exception as e:  # 돈 낸 결과를 잠가 남기려고 멈추기만 한다. 끝나지 않은 배치의 돈을 모르니 더 보내지 않는다
            print(f"[{JOB}] 묶음 오류 {type(e).__name__} → 여기까지 (reuse 로 이어 돌리기)")
            BROKEN.append(1)
            break
        sent += len(take)
        res |= got
        queue = queue[len(take):]
        for r in take:
            if retry and r.cid not in got and r.cid not in again:
                again.add(r.cid)
                r.effort = "medium"
                queue.append(r)
    return res


def reused(today: dt.date) -> dict[str, dict]:
    """REUSE_BUGHUNT 에 적은 배치들을 순서와 상관없이 cid 로 모두 읽는다. 장부에 없던 배치면 그 돈도 적는다."""
    ids = B._REUSE.pop(JOB, [])
    if not ids:
        return {}
    import anthropic
    client, by, out = anthropic.Anthropic(), {}, {}
    for k, u in units().items():
        by |= {f"{k}--{e}": B.Req(f"{k}--{e}", "", "", {}) for e in [*u["eyes"], "check"]}
    known = {r.get("bid") for r in cj.load_ledger(today)}
    for bid in ids:
        out |= B._results(client, JOB, bid, by, today, record=bid not in known)
    return out


_LINES: dict[str, list[str]] = {}


def _lines(p: str) -> list[str]:
    if p not in _LINES:
        _LINES[p] = (ROOT / p).read_text(encoding="utf-8").split("\n")
    return _LINES[p]


def related(u: dict, fs: list[dict], cap: int = 40_000) -> str:
    """찾은 것에 나온 이름의 정의(2곳)와 쓰는 줄(4곳)을 같은 게임 전체·서버·공용 코드에서 모은다(조각 밖을 못 봐 틀리는 일을 줄임)."""
    names = [n for n in dict.fromkeys(re.sub(r"\(.*", "", x).split(".")[-1].strip() for f in fs for x in f["symbols"][:5]) if re.fullmatch(r"[\w$]{3,}", n)]
    paths = list(u["paths"])
    if u["group"].startswith("island"):
        paths += files(GROUPS["island"][1]) + files(GROUPS["islandsim"][1])
    paths = list(dict.fromkeys(paths + files(SHARED)))
    out, n, seen = [], 0, set()

    def add(p: str, i: int, up: int, down: int) -> bool:
        nonlocal n
        lines = _lines(p)
        t = _part(p, lines, max(0, i - up), min(len(lines), i + down))
        if len(t.encode()) > 6000:
            t = t.encode()[:6000].decode("utf-8", "ignore")
        if n + len(t.encode()) > cap:
            return False
        out.append(t)
        n += len(t.encode())
        return True
    for name in names[:30]:
        x = re.escape(name)
        defs = re.compile(rf"(function\s+{x}\b|\b{x}\s*[=:]\s*(async\s*)?(function|\(|[\w$]+\s*=>)|(const|let|var)\s+{x}\b|^\s*(async\s+)?{x}\s*\([^)]*\)\s*\{{)")
        word, nd, nu = re.compile(rf"(?<![\w$]){x}(?![\w$])"), 0, 0
        for p in paths:
            for i, line in enumerate(_lines(p)):
                if name not in line or not word.search(line) or (p, i // 8) in seen or f"\n{i + 1}|{line}" in u["text"]:
                    continue
                d = bool(defs.search(line))
                if (d and nd >= 2) or (not d and nu >= 4):
                    continue
                if not add(p, i, 2 if d else 3, 30 if d else 4):
                    return "\n\n".join(out)
                seen.add((p, i // 8))
                nd, nu = nd + d, nu + (not d)
    return "\n\n".join(out)


def check_reqs(us: dict[str, dict], found: dict[str, list[dict]]) -> list[B.Req]:
    reqs = []
    for k, fs in found.items():
        body = json.dumps([{x: f[x] for x in ("id", "level", "file", "line", "quote", "title", "trigger", "result", "fix")} for f in fs], ensure_ascii=False, indent=1)
        reqs.append(B.Req(f"{k}--check", BASE.split("코드에서 끝까지")[0] + CHECK_SYS,
                          f"게임: {us[k]['about']}\n\n{us[k]['text']}\n\n[조각 밖 관련 코드]\n{related(us[k], fs) or '없음'}\n\n[따질 목록]\n{body}",
                          CHECK, effort="medium", max_tokens=CHECK_MAX))
    return reqs


def seal(name: str, text: str) -> pathlib.Path:
    """공개 인증서로 잠가 /tmp/bughunt/<name>.cms 로. 평문은 디스크에 남기지 않는다."""
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / f"{name}.cms"
    subprocess.run(["openssl", "cms", "-encrypt", "-aes256", "-binary", "-outform", "DER", "-out", str(p), str(CERT)],
                   input=text.encode(), check=True, capture_output=True)
    if p.stat().st_size < len(text.encode()):
        raise RuntimeError("잠근 파일이 원문보다 작음")
    return p


def report(us: dict[str, dict], found: dict[str, list[dict]], checks: dict[str, dict], missing: list[str], today: dt.date) -> str:
    rank = {"confirmed": 0, "plausible": 1, "안 따짐": 2, "refuted": 3, "duplicate": 4}
    lv = {"높음": 0, "중간": 1, "낮음": 2}
    rows = []
    for k, fs in found.items():
        for f in fs:
            c = checks.get(f["id"], {})
            v = c.get("verdict") if c.get("verdict") in rank else "안 따짐"
            rows.append({**f, "group": us[k]["group"], "verdict": v, "level": c.get("level") or f["level"], "why": c.get("why", ""), "fix": c.get("fix") or f["fix"]})
    rows.sort(key=lambda r: (rank[r["verdict"]], lv.get(r["level"], 3), r["group"]))
    n = {v: sum(r["verdict"] == v for r in rows) for v in rank}
    out = [f"# 5락실 게임 코드 버그 찾기 {today.isoformat()}", "",
           "공개 저장소·공개 글에 올리지 말 것(고치기 전 구멍이 들어 있을 수 있음).", "",
           "판정: " + ", ".join(f"{v} {c}" for v, c in n.items()) + (f". 답을 못 받은 조각: {', '.join(missing)}" if missing else "")]
    seen = {u["group"] for u in us.values()}
    for g, (about, _, _) in GROUPS.items():
        mine = [r for r in rows if r["group"] == g and rank[r["verdict"]] < 3]
        out += ["", f"## {about}", ""] + (["찾은 것 없음" if g in seen else "이번에 안 봄"] if not mine else [])
        for r in mine:
            out += [f"### [{r['level']} · {r['verdict']}] {r['title']}", f"- 자리: `{r['file']}:{r['line']}`", f"- 줄: `{' '.join(r['quote'].split())[:300]}`",
                    f"- 언제: {r['trigger']}", f"- 결과: {r['result']}", f"- 확인: {r['why']}", f"- 고침: {r['fix']}", ""]
    return "\n".join(out) + "\n\n<!--JSON\n" + json.dumps(rows, ensure_ascii=False) + "\n-->\n"


def run(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    seal("test", "잠금 시험")  # 돈을 쓰기 전에 잠글 수 있는지부터
    us, have = units(), reused(today)
    reqs = find_reqs(us)
    res = waves(today, reqs, CHECK_KEEP, True, have)
    if not res:
        print("찾기 결과 0개")
        return 1
    missing = [r.cid for r in reqs if r.cid not in res]
    found: dict[str, list[dict]] = {}
    for r in reqs:
        k, eye = r.cid.split("--")
        for i, f in enumerate(res.get(r.cid, {}).get("findings", [])[:12]):
            found.setdefault(k, []).append({**f, "id": f"{k}-{eye}-{i + 1}"})  # 눈별 번호: 이어 돌려도 옛 판정이 다른 고장에 안 붙는다
    seal("found", report(us, found, {}, missing, today))  # 따지기가 실패해도 돈 낸 결과는 남는다
    # 심한 것이 많은 조각부터(같으면 ORDER 순). 남은 상한 안에 들어가는 만큼만 따진다
    creqs = sorted(check_reqs(us, found), key=lambda r: -sum(f["level"] == "높음" for f in found[r.cid.split("--")[0]]))
    checks = {c["id"]: c for x in waves(today, creqs, 0.0, False, have).values() for c in x.get("checks", [])}
    seal("report", report(us, found, checks, missing, today))
    print(f"[{JOB}] 조각 {len(us)}개, 후보 {sum(map(len, found.values()))}개, 따진 것 {len(checks)}개, ${cj.spent(today, JOB)} → 잠근 보고서만 남김")
    return 0


if __name__ == "__main__":
    _u = units()
    _r = find_reqs(_u)
    for _k, _v in _u.items():
        print(_k, len(_v["text"].encode()), _v["eyes"])
    _e = est(sum(len(x.user.encode()) for x in _r), len(_r))
    print(f"조각 {len(_u)} · 찾기 요청 {len(_r)} · 찾기 약 ${_e:.1f} · 따지기 약 ${est(sum(len(v['text'].encode()) + 45000 for v in _u.values()), len(_u)):.1f}")
    sys.exit(0)

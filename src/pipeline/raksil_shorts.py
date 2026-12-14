"""5락실 채널 쇼츠: 오늘의 밸런스게임 자동 제작 + 자동 업로드 (2026-11-13 BK 요청).

- 질문: playground/data/questions.json 에서 오늘(KST) 날짜의 첫 질문.
- 어제 질문의 실제 투표 수(https://5raksil.com/api/vote)가 20표 이상이면 결과 공개 장면을 넣는다(실제 숫자만).
- 화면: 사이트와 같은 네온 오락실 스타일, 1080x1920. 위쪽 검은 제목 띠 두 줄(11/20). 2026-11-20 1안(BK 선택): 첫 1초 몽글이가 두 선택지 사이에서 고민 →
  3·2·1 → 반전(실제 투표 % 막대 > 몽글이의 선택) → 'B를 고른 나:' 반응 컷, 약 10초 + 공통 엔딩 2.6초.
- 2026-11-20 BK "네 바꿔야돼요": 위 틀(3초 선택)을 포함해 화면 구성이 다른 형식 5가지를 5일 한 바퀴로 돌린다
  (FORMATS: 갈림길·스피드 3연속·몽글이 vs 너·어제 결과→오늘·3초 선택). 모두 약 10초 + 공통 엔딩.
- 목소리: Supertonic(무료) 여자 목소리. 설치가 안 된 환경이면 효과음만 넣는다.
- 업로드: 5락실 채널에 바로 '공개'. 상품·협찬이 없으므로 유료 프로모션 아님(광고 문구 없음).
  AI 음성을 쓰면 설명란에 "내레이션: AI 음성"과 containsSyntheticMedia=True.
- 안전장치: RAKSIL_YT_ENABLED=true 가 아니면 만들기만 하고 올리지 않는다. 같은 날짜는 두 번 올리지 않는다.
- 인증: YT_CLIENT_ID / YT_CLIENT_SECRET (돈삼촌과 같은 OAuth 앱) + RAKSIL_YT_REFRESH_TOKEN (5락실 채널로 발급).
  GitHub Secrets 에서만 읽고 로그에 찍지 않는다. 발급 방법: docs/RAKSIL_YOUTUBE.md

실행: PYTHONPATH=src python -m pipeline.raksil_shorts [render|upload] [YYYY-MM-DD]
"""
from __future__ import annotations

import datetime as dt
import json
import math
import os
import pathlib
import random
import subprocess
import sys
import urllib.request
from . import ko_check
from .copy_rules import SPOKEN_RULE, plan_issues

KST = dt.timezone(dt.timedelta(hours=9))
W, H, FPS, SR = 1080, 1920, 30, 44100
# BK 12/11 '재미·감동·공감 먼저, 사이트 유입은 따라오는 결과' → 5락실 쇼츠 화면에 사이트 주소·'설치 없이 무료' 같은 권유 글씨 없음.
# 주소는 설명란·고정 댓글에만. 엔딩(raksil_ending)·게임 쇼츠(raksil_games) 끝 카드가 이 값을 본다. 다시 켜기 전 DIRECTION.md 먼저.
SITE_ON_SCREEN = False
QUESTIONS = pathlib.Path("playground/data/questions.json")
# 쇼츠에 나온(다시 짠) 질문 → 사이트 /q/<날짜>-9 투표 페이지 (BK 11/29 '밸런스 투표를 사이트로'). playground/build.py 가 읽는다.
SHORTS_QUESTIONS = pathlib.Path("playground/data/shorts_questions.json")
OUT = pathlib.Path("media/raksil")
LOG = pathlib.Path("data/youtube/raksil_uploaded.json")
# 그날 편을 BK 가 정한 문구로 고쳐 다시 만들 때 (11/25 BK '쇼츠를 바꿔야되자나'): 날짜별 질문·상황·띠·몽글이 선택·형식 고정, 채점 없이.
# replace 에 예약돼 있던 옛 편 id 가 있으면 새 편을 올린 뒤 옛 편을 비공개로 돌린다(예약 취소, 지우지는 않음).
FIX = pathlib.Path("config/raksil_fix.json")
SITE = "https://5raksil.com"
MIN_VOTES = 20
VOICE = os.environ.get("RAKSIL_VOICE", "F1")

BG, BG2 = (12, 6, 32), (42, 15, 85)
PINK, CYAN, YEL, WHITE, MUTED = (255, 61, 127), (34, 211, 238), (255, 210, 63), (244, 240, 255), (169, 159, 201)
TAGS = ["밸런스게임", "5락실", "너라면", "밸런스게임질문", "양자택일", "shorts"]


# ---------- 데이터 ----------
def load_questions(path: pathlib.Path = QUESTIONS) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))


# 2026-11-20 분석: 생활 공감 질문(월급·음식·카톡·주말)은 약 1,100회, 식상한 고전(부먹찍먹 221)·특정 게임 질문
# (포트나이트 vs 로블록스 249)은 약했다 → 쇼츠에는 그날 질문 중 생활 공감 질문을 고른다(사이트 질문은 그대로).
GAME_WORDS = ("게임", "배그", "마크", "마인크래프트", "포트나이트", "로블록스", "롤 ", "리그 오브", "오버워치", "발로란트",
              "메이플", "피파", "스팀", "닌텐도", "플스", "스위치", "모바일 게임")
STALE = ("부먹", "찍먹", "민초", "짜장", "짬뽕", "물냉", "비냉", "탕수육")
SHORT_LEN = 44  # A+B 글자 수가 이보다 길면 첫 1초에 다 못 읽는다


def shorts_penalty(q: dict) -> tuple[int, int]:
    t = f"{q.get('a', '')} {q.get('b', '')}"
    bad = int(any(w in t for w in GAME_WORDS)) + int(any(w in t for w in STALE))
    return bad, int(len(q.get("a", "")) + len(q.get("b", "")) > SHORT_LEN)


def pick_question(qs: list[dict], day: dt.date, for_shorts: bool = False) -> dict | None:
    today = sorted((q for q in qs if q.get("date") == day.isoformat()), key=lambda q: q["id"])
    if for_shorts and today:
        return min(today, key=lambda q: (shorts_penalty(q), q["id"]))
    return today[0] if today else None


def fetch_votes(qid: str) -> dict | None:
    try:
        req = urllib.request.Request(f"{SITE}/api/vote?ids={qid}", headers={"User-Agent": "5raksil-shorts"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.load(r).get(qid)
    except Exception as e:  # 집계를 못 읽으면 결과 장면만 빼고 계속
        print(f"투표 수 조회 실패: {e}", file=sys.stderr)
        return None


def comment_votes(day: dt.date, q: dict | None, log: pathlib.Path | None = None) -> dict | None:
    """그날 밸런스 쇼츠의 유튜브 공개 댓글을 읽어(읽기만) Claude 가 A/B 로 센다 (BK 11/20 '오락실 쇼츠도 빌드업').
    사이트 투표와 합쳐 MIN_VOTES 를 넘으면 진짜 % 막대가 나온다. 키·기록이 없거나 실패하면 None."""
    if not q:
        return None
    try:
        up = json.loads((log or LOG).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    ent = up.get(day.isoformat()) or {}
    vid = ent.get("id")
    if not vid or ent.get("format") == "quick":  # 3연속 편 댓글('AAB')은 한 질문의 A/B 표가 아님
        return None
    try:
        from . import claude_jobs as cj, toon_series
        r = toon_series.tally(cj, q["a"], q["b"], toon_series.fetch_comments(vid), job="raksil")
    except Exception as e:
        print(f"댓글 투표 건너뜀: {e}", file=sys.stderr)
        return None
    return {"a": r["a"], "b": r["b"]} if r["a"] + r["b"] else None


def merge_votes(*vs: dict | None) -> dict | None:
    got = [v for v in vs if v]
    if not got:
        return None
    return {"a": sum(int(v.get("a", 0)) for v in got), "b": sum(int(v.get("b", 0)) for v in got)}


def result_of(q: dict | None, votes: dict | None) -> dict | None:
    """어제 결과. 실제 표가 MIN_VOTES 이상일 때만."""
    if not q or not votes:
        return None
    a, b = int(votes.get("a", 0)), int(votes.get("b", 0))
    if a + b < MIN_VOTES:
        return None
    pa = round(a * 100 / (a + b))
    return {"a": q["a"], "b": q["b"], "pa": pa, "pb": 100 - pa, "n": a + b}


def winner(res: dict) -> tuple[str, int]:
    return (res["a"], res["pa"]) if res["pa"] >= res["pb"] else (res["b"], res["pb"])


# 2026-11-20 BK: "사람들이 투표를 잘 안 남겨서 % 결과가 안 나올 것" → D1 확인 결과 질문당 1~3표.
# 반전은 '몽글이의 선택 + 엉뚱한 이유'(캐릭터 의견, 통계 아님)로 하고, 실제 투표가 20표 넘는 날만 %를 보여 준다.
WHY_MAX = 20
BANNED_WHY = ("http", "#", "구독", "좋아요", "광고", "할인", "특가", "%", "퍼센트")
MONGLE_SYS = """너는 유튜브 쇼츠 '5락실 밸런스게임'의 마스코트 몽글이(동글동글한 새싹 요정, 귀엽고 엉뚱함)다.
오늘 질문 A/B 중 하나를 고르고, 피식 웃게 되는 엉뚱하지만 공감 가는 이유를 한 줄로 말한다.
규칙: 이유는 공백 포함 20자 이하 한국어 반말, 숫자·통계·퍼센트 금지(몽글이 개인 의견일 뿐), 특정 사람·브랜드·게임 이름 금지,
비하·혐오·선정·위험한 행동 금지, 이모지·해시태그 금지. 예) A "이불 밖은 위험하니까", B "브런치는 사진이 반이야"."""
# 11/21 BK 알림(8번 다시 짜도 최고 21/40, 가장 약한 칸 = 중독성): 기획안 안에 중독성 장치가 없었다(대사 틀은 고정, 끝은 '댓글로 A? B?').
# → 질문마다 맞춘 '꼬리 한 줄'(마지막 컷 글자 + 음성)을 몽글이 선택과 같이 짠다. 시리즈 예고처럼 지킬 수 없는 약속은 쓰지 않는다.
TAIL_MAX = 16
TAIL_CAP = 1.8  # 꼬리 한 줄 음성 최대 초 (넘으면 빠르게)
TAIL_SYS = """

[꼬리 한 줄 tail] 마지막 컷('너는 어느 쪽?' 아래)에 크게 뜨고 몽글이가 읽는 한 줄. 공백 포함 16자 이하 반말.
11/24 BK '추천 방향으로'(쇼츠가 시험 단계에서 멈춤 — 공유 0·댓글 0): 꼬리 한 줄은 '이 선택을 할 것 같은 친구·가족'을 떠올리게 해서
보내거나 댓글에 부르고 싶게 하는 질문으로 쓴다(예: 졸업사진 질문 → '이거 B 고를 친구 있지?', 늦잠 질문 → '알람 다섯 번 끄는 그 친구 불러',
여행 질문 → '즉흥파 친구한테 보내 봐'). 어느 쪽을 떠올릴지 구체적인 장면 하나를 붙이면 더 좋다. 몽글이 이유의 농담을 받아쳐도 좋다(반복 개그).
금지: 구독·좋아요·'댓글 안 쓰면' 같은 협박·보상 약속, '내일 2탄'처럼 지킬 수 없는 예고, 숫자 통계·퍼센트."""


BAND_SYS = """\n\n[제목 띠] 화면 맨 위 검은 띠에 들어갈 두 줄 제목 후보 3개도 낸다(BK 11/20, 5락실 분야 잘 된 쇼츠 패턴).
top(흰 줄) = 보는 사람에게 거는 도전·궁금증, accent(노란 줄) = 무엇인지·결론. 각 12자 이하, 숫자·퍼센트·가짜 통계 금지
("한국인 99%" "상위 10%" 같은 말 금지), 지능·외모 비하 금지, 광고 말 금지. 오늘 질문에 맞춰 구체적으로.
예) top "고민 없이 고르면" accent "찐 어른 인정" / top "친구랑 꼭 갈리는" accent "라면 vs 치킨".
제목 패턴(BK 11/21 결정): ① 지시어로 숨기기 환영 — 답을 다 말하지 않고 '이거' '이 질문'으로 궁금증 남기기
(예: top "비 오는 날" accent "우산 없이 vs 우산 둘" / top "수업 중 소리 나면" accent "꽥 vs 야옹"). ② 숫자는 실제 시간만(예: "3초 안에 고르면"),
통계·%·순위·남의 조회수·돈 금액은 금지. ③ "~하지 마세요" "몰랐으면 손해" 같은 손실 회피·금기 경고는 쓰지 않는다.
④ (11/21·11/22 편집장이 두 번 다 '막연함'으로 문구 3점 → 그날 쉼) "성격 나옴" "성격 드러남" "어느 쪽 인간" "너의 유형" 같은
성격 판정 말은 쓰지 않는다. 노란 줄에는 오늘 질문의 구체적인 낱말·장면(우산, 알람, 라면 국물 처럼)이 꼭 하나 들어간다.
⑤ (11/25 BK '미용실 거울 앞에서 괜찮아요 vs 다시요 — 문장이 명확하지 않아') 선택지만 봐서는 무슨 상황인지 모른다.
선택지에 상황이 다 들어 있지 않으면 흰 줄(top, 14자 이하)이 '무슨 일이 생겼는지'를 한 번에 알 수 있는 한 문장으로 말한다.
장소·순간만 말하면 안 된다(✗ '미용실 거울 앞에서' → ○ '미용실 머리가 망했을 때', ✗ '단톡방에서' → ○ '단톡에 내 눈 감은 사진').
노란 줄을 선택지 줄임말로 채울 때(예 '괜찮아요 vs 다시요')는 더더욱 흰 줄이 상황을 말해야 한다.
(11/26 BK '이게 무슨 말이야?' — ✗ top '3초 안에 고르면' + accent '잠옷 외출 vs 서운함': 도전 말 + 줄임말은 아무 상황도 안 알려 준다.
줄임말 노란 줄이면 흰 줄은 도전 말 대신 상황 한 문장, 예 ○ '친구가 밤에 지금 나오래' + '잠옷 외출 vs 거절'.)
⑥ (11/28) 노란 줄이 'A vs B' 꼴이면 20자까지 써도 된다 — 글자 수를 맞추려고 뜻이 흐린 줄임말을 만들지 말고 무엇을 하는지 풀어 쓴다
(✗ '몰래 vs 나눠 먹기' → ○ '혼자 끓이기 vs 깨워서 반 나누기').
각 후보에 click(0~10, 스크롤을 멈추고 누를 확률을 깐깐하게) 점수를 매긴다."""


# BK 11/27 '전체적으로 쇼츠의 자막이 문장이 자연스럽지 않아' (docs/SHORTS_BANK.md 0장 9~12). 5락실 선택지·상황·띠·이유·꼬리 한 줄 전부.
COPY_SYS = ("\n\n[문장 — 화면 글자 전부: 선택지·상황·제목 띠·몽글이 이유·꼬리 한 줄]\n"
            "처음 보는 사람이 한 줄만 읽어도 뜻이 통하는 평범한 요즘 말. 몽글이 말은 친구한테 하는 반말 그대로(소설 내레이션 '~다' 금지). "
            "선택지 A·B 는 같은 꼴('~하기 vs ~하기')로, 줄이다 조사·어미가 빠지지 않게('그 자리서 다시 해 달라기' ✗ → '다시 해 달라고 하기').\n"
            + SPOKEN_RULE.replace("'~요'·'~네'·'~지' 처럼 말로 끝낸다", "말로 끝낸다(몽글이는 반말)"))


def mongle_memory(n: int = 5, log: pathlib.Path | None = None) -> str:
    """몽글이의 지난 선택 n개 (BK 11/20 '빌드업'): 캐릭터 성격이 이어지고 가끔 지난 선택을 받아치게. 업로드 기록에서 읽는다."""
    try:
        up = json.loads((log or LOG).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return ""
    rows = []
    for k in sorted(up, reverse=True):
        v = up[k]
        if isinstance(v, dict) and isinstance(v.get("pick"), dict) and v.get("a") and v.get("b"):
            side = v["a"] if v["pick"].get("pick") == "a" else v["b"]
            rows.append(f"{k[:10]} '{v['a']} vs {v['b']}' → {side} (\"{v['pick'].get('why', '')}\")")
        if len(rows) >= n:
            break
    if not rows:
        return ""
    return ("[몽글이의 지난 선택 — 성격이 이어지게. 같은 이유·같은 말투 반복 금지, 어울리면 지난 선택을 살짝 받아치는 농담(예: '어제는 라면 골랐지만')]\n"
            + "\n".join(rows) + "\n\n")


def gate_lessons(n: int = 3, log: pathlib.Path | None = None) -> str:
    """최근 '최후 기준'으로 올린 편의 편집장 지적 n개 (BK 12/13: 텔레그램 대신 다음 기획에 반영). 업로드 기록의 gate 칸."""
    try:
        up = json.loads((log or LOG).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return ""
    rows = []
    for k in sorted(up, reverse=True):
        g = up[k].get("gate") if isinstance(up[k], dict) else None
        if isinstance(g, dict) and g.get("soft") and g.get("note"):
            rows.append(f"{k[:10]} ({g.get('score', '?')}/40): {str(g['note'])[:300]}")
        if len(rows) >= n:
            break
    if not rows:
        return ""
    return "[지난 편 편집장 지적 — 통과선을 못 넘은 이유. 같은 약점을 되풀이하지 말 것]\n" + "\n".join(rows) + "\n\n"


def bk_notify(meta: dict, msg: str) -> None:
    """밸런스 쇼츠 알림은 텔레그램으로 안 보낸다 (BK 12/13 '밸런스게임 댓글은 텔레그램으로 주지마' + '⚠ 같은 글도 오지 않게,
    자체적으로 판단해서 올려줘'). Actions 요약·로그에만 남긴다. 게임 쇼츠(kind '게임')는 그대로 텔레그램."""
    if meta.get("kind", "밸런스") != "게임":
        print(f"(텔레그램 안 보냄 — 밸런스 쇼츠) {msg}")
        return
    try:
        from .claude_jobs import notify
        notify(msg)
    except Exception as e:  # noqa: BLE001
        print(f"텔레그램 알림 실패: {e}", file=sys.stderr)


def mongle_plan(q: dict, feedback: str = "") -> tuple[dict | None, dict | None]:
    """Claude API 한 번으로 (몽글이의 선택, 제목 띠). 키가 없거나 실패면 (None, None) → 띠는 문구 은행에서."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return None, None
    try:
        from . import claude_jobs as cj
        from .yt_early import lessons_prompt
        rules = lessons_prompt("5락실 밸런스")  # 공개 2시간 반응 → 다음 편 규칙 (PR #283)
        rules += mongle_memory()
        rules += gate_lessons()  # BK 12/13: 경고 알림 대신 지난 지적을 다음 기획에
        recent = recent_bands()
        if recent:  # 반복 양산 막기: 직전 3편 띠와 같은 말·같은 틀 금지 (BK 11/20)
            rules += "직전 3편 제목 띠(같은 말·같은 문장 틀 금지, 완전히 다른 각도로): " + " / ".join(recent) + "\n\n"
        bands = cj.arr(cj.obj({"top": cj.S, "accent": cj.S, "click": {"type": "integer"}}))
        if feedback:  # 품질 게이트에서 떨어진 이유 → 다시 짜기 (BK 11/20 '안 하느니 못해')
            rules += "[편집장 지적 — 이번엔 이것을 고쳐서]\n" + feedback + "\n\n"
        r = cj.ask("raksil", MONGLE_SYS + TAIL_SYS + BAND_SYS + COPY_SYS, (rules + f"A: {q['a']}\nB: {q['b']}").strip(), model=cj.SONNET,
                   effort="low", max_tokens=3000, need=0.03,
                   schema=cj.obj({"pick": {"type": "string", "enum": ["a", "b"]}, "why": cj.S, "tail": cj.S, "bands": bands}))
    except Exception as e:  # 예산·네트워크·거절 → 반전 없이 '정답은 없다'
        print(f"몽글이의 선택 실패: {e}", file=sys.stderr)
        return None, None
    return clean_pick(r), best_band(r.get("bands") if isinstance(r, dict) else None, recent_bands())


def mongle_pick(q: dict) -> dict | None:
    """몽글이의 선택 {pick: a|b, why}만. 키가 없거나 실패·규칙 위반이면 None."""
    return mongle_plan(q)[0]


def clean_pick(r) -> dict | None:
    if not isinstance(r, dict) or r.get("pick") not in ("a", "b"):
        return None
    why = ko_check.fix(" ".join(str(r.get("why", "")).split()).strip(" .!"))
    if not why or len(why) > WHY_MAX or any(w in why for w in BANNED_WHY):
        return None
    out = {"pick": r["pick"], "why": why}
    tail = clean_tail(r.get("tail"))
    if tail:
        out["tail"] = tail
    return out


def clean_tail(t) -> str:
    """꼬리 한 줄 검사 (TAIL_SYS). 규칙에 안 맞으면 빈 문자열 → 마지막 컷은 원래대로 '댓글로 A? B?'."""
    t = ko_check.fix(" ".join(str(t or "").split()).strip(" ."))
    if not t or len(t) > TAIL_MAX or any(w in t for w in BANNED_WHY + ("2탄", "다음 편", "내일은", "안 쓰면", "안 달면")):
        return ""
    return t


def script(q: dict, res: dict | None, pick: dict | None = None) -> list[str]:
    """장면별 대사 (빈 문자열 = 대사 없음). 2026-11-20 1안: 질문 → 3·2·1 → 반전. 구독 한 줄은 공통 엔딩이 맡는다.
    반전 우선순위: 실제 투표 20표 이상 > 몽글이의 선택 > 정답은 없다."""
    # 11/20 길이 상한: 선택지 글자는 화면에 있으니 반전 대사는 '에이/비'로 짧게, 긴 질문은 '너라면?' 생략.
    say = {"a": "에이", "b": "비"}
    if res:
        win, pct = winner(res)
        mid = f"어제는 {pct}퍼센트가 {say['a' if win == res['a'] else 'b']}! 너는?"
    elif pick:
        mid = f"몽글이는 {say[pick['pick']]}! {pick['why']}."
    else:
        mid = "정답은 없어! 댓글로 에이, 비!"
    n = len(q["a"]) + len(q["b"])
    if n > LONG_Q:  # 아주 긴 질문은 화면 글자에 맡기고 짧게 (다 읽으면 5초가 넘음)
        first = "에이야, 비야? 3초 안에 골라!"
    else:
        first = f"{q['a']}? 아니면 {q['b']}?" + ("" if n > 24 else " 너라면?")  # 11/21 편집장: '대.' 가 어색 → 자연스러운 말
    return [first, "", mid]


def _fit(parts: list[str], tags: list[str], limit: int = 100) -> str:
    """앞 조각은 그대로 두고, 100자를 넘으면 해시태그부터 뺀다. 글자 중간에서 자르지 않는다."""
    body = " ".join(p for p in parts if p)
    for k in range(len(tags), -1, -1):
        t = " ".join([body] + tags[:k])
        if len(t) <= limit:
            return t
    cut = body[:limit - 1]
    return (cut[:cut.rfind(" ")] if " " in cut else cut).rstrip(" ,|") + "…"


def title_of(q: dict, band: dict | None = None, fmt: str = "classic") -> str:
    """처음 보는 사람이 제목만 읽어도 무슨 상황의 무슨 선택인지 바로 알게 (BK 11/26 '이게 무슨 말이야?' — '3초 안에 고르면 잠옷 외출 vs 서운함').
    - 상황(situation)이 있으면 '상황 | A vs B' (11/25 결정: 질문엔 상황이 드러나야 함).
    - 띠 문구는 화면용이라 노란 줄이 선택지 줄임말('잠옷 외출 vs 서운함')이면 제목에 안 쓴다. 도전형 띠('고민 없이 고르면 찐 어른 인정')는 11/20 결정대로 앞에 둔다.
    - 선택지 A·B 는 줄이지 않고 그대로 쓴다. 100자를 넘으면 해시태그 → 띠 순서로 빼고, 그래도 넘을 때만 낱말 단위로 자른다.
    - 스피드 3연속 편은 '밸런스게임 3연속' 을 앞에."""
    ab = f"{q['a']} vs {q['b']}"
    sit = (q.get("situation") or "").strip().rstrip(".!? ")
    hook = ""
    if sit:
        hook = sit + " |"
    elif band and band.get("top") and " vs " not in band.get("accent", "") and "vs" not in band.get("top", ""):
        hook = f"{band['top']} {band.get('accent', '')}".strip() + " |"
    lead = "밸런스게임 3연속 |" if fmt == "quick" else ""
    tail = "" if hook else "너라면?"
    tags = ["#밸런스게임", "#shorts"]
    t = _fit([lead, hook, ab, tail], tags)
    if len(" ".join(x for x in [lead, hook, ab, tail] if x)) > 100 and hook and not sit:  # 띠 도전 문구 때문에 선택지가 잘리면 띠를 뺀다
        t = _fit([lead, ab, "너라면?"], tags)
    return t


def ask_line(situation: str) -> str:
    """상황 한 문장 + '너라면?' (11/25). '~때' 로 끝나면 쉼표, 아니면 마침표."""
    s = situation.strip().rstrip(".!?")
    return f"{s}, 너라면?" if s.endswith("때") else f"{s}. 너라면?"


def site_id_for(day: dt.date, path: pathlib.Path | None = None) -> str:
    """쇼츠 질문 사이트 id: <날짜>-9 (사이트 질문은 -1~-3). 이미 있으면 -8, -7 …"""
    try:
        have = {x.get("id") for x in json.loads((path or SHORTS_QUESTIONS).read_text(encoding="utf-8"))}
    except (OSError, ValueError):
        have = set()
    for n in range(9, 3, -1):
        if (i := f"{day:%Y%m%d}-{n}") not in have:
            return i
    return f"{day:%Y%m%d}-4"


def site_entry(meta: dict) -> dict:
    """playground/data/shorts_questions.json 한 줄 (build.py validate_question 형식)."""
    sit = (meta.get("situation") or "").strip().rstrip(".!? ")
    note = (f"{sit}. " if sit else "") + "5락실 쇼츠에 나온 질문이에요. 고르면 사람들의 선택 비율이 바로 보여요."
    return {"id": meta["site_id"], "date": meta["date"], "a": meta["a"], "b": meta["b"], "note": note, **({"situation": sit} if sit else {})}


def add_site_question(meta: dict, path: pathlib.Path | None = None) -> bool:
    """올린 뒤 쇼츠 질문을 사이트 질문 파일에 덧붙인다. 같은 id 가 있으면 그대로."""
    path = path or SHORTS_QUESTIONS
    if not meta.get("site_id"):
        return False
    try:
        rows = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        rows = []
    if any(r.get("id") == meta["site_id"] for r in rows):
        return False
    rows.append(site_entry(meta))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return True


def vote_url(q: dict) -> str | None:
    """쇼츠 질문과 같은 질문의 사이트 투표 주소. 다시 짠 질문인데 사이트 페이지가 없으면 None."""
    if q.get("site_id"):
        return f"{SITE}/q/{q['site_id']}"
    return None if q.get("rewritten") else f"{SITE}/q/{q['id']}"


def description_of(q: dict, res: dict | None, ai_voice: bool, pick: dict | None = None, more: list | None = None) -> str:
    head = [f"{i + 1}. {x['a']} vs {x['b']}" for i, x in enumerate(more)] if more else [f"오늘의 밸런스게임: {q['a']} vs {q['b']}"]
    if q.get("situation") and not more:  # 11/25: 무슨 상황인지 먼저
        head = [f"{ask_line(q['situation'])}"] + head
    lines = head + ["",
             (f"▶ 투표하고 실시간 결과 보기: {vote_url(q)}" if vote_url(q) else f"▶ 매일 새 밸런스게임 투표: {SITE}"),
             f"▶ 매일 새 질문·틀린그림찾기·초성퀴즈: {SITE}",
             "▶ 매일 17시 새 밸런스게임은 구독으로",
             "▶ 댓글로 AAB 처럼 세 개 다 골라 주세요" if more else "▶ 댓글로 A / B 남기면 내일 쇼츠 결과에 같이 세요", ""]
    if res:
        lines += [f"어제 결과({res['n']}표): {res['a']} {res['pa']}% / {res['b']} {res['pb']}%", ""]
    elif pick:
        lines += [f"몽글이의 선택: {q[pick['pick']]} (\"{pick['why']}\", 몽글이 개인 의견) 너는?", ""]
    if ai_voice:
        lines.append("내레이션: AI 음성")
    lines.append("#밸런스게임 #너라면 #5락실")
    return "\n".join(lines)


# ---------- 그림 ----------
def font(size: int):
    from PIL import ImageFont
    for f in (os.environ.get("RAKSIL_FONT", ""), "/usr/share/fonts/truetype/blackhansans/BlackHanSans-Regular.ttf",
              "/usr/share/fonts/truetype/nanum/NanumGothicExtraBold.ttf"):
        if f and pathlib.Path(f).exists():
            return ImageFont.truetype(f, size)
    from .shorts import font as f2
    return f2(size)


def wrap(dr, s: str, f, maxw: int) -> list[str]:
    words, lines, cur = s.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if dr.textlength(t, font=f) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    out = []
    for ln in lines:  # 띄어쓰기 없는 긴 줄은 글자 단위로
        while dr.textlength(ln, font=f) > maxw and len(ln) > 1:
            k = len(ln)
            while k > 1 and dr.textlength(ln[:k], font=f) > maxw:
                k -= 1
            out.append(ln[:k])
            ln = ln[k:]
        out.append(ln)
    return out


def fit(dr, s: str, maxw: int, maxh: int, start: int = 130) -> tuple:
    size = start
    while size > 40:
        f = font(size)
        ls = wrap(dr, s, f, maxw)
        if len(ls) * size * 1.2 <= maxh:
            return f, ls, size
        size -= 6
    f = font(40)
    return f, wrap(dr, s, f, maxw)[:4], 40


def no_middot(s: str) -> str:
    """Black Han Sans 에는 가운뎃점(·) 글자가 없어 빈칸으로 나온다 (2026-11-20 확인) → 쉼표로."""
    return s.replace(" · ", ", ").replace("·", ", ")


def glow_text(img, xy_center, lines: list[str], f, size: int, color, glow: int = 18, stroke: int = 0):
    """네온 글씨: 흐린 빛 + 본 글씨."""
    from PIL import Image, ImageDraw, ImageFilter
    lines = [no_middot(ln) for ln in lines]
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(layer)
    cx, cy = xy_center
    lh = size * 1.2
    y0 = cy - lh * len(lines) / 2
    for i, ln in enumerate(lines):
        x = cx - dr.textlength(ln, font=f) / 2
        dr.text((x, y0 + i * lh), ln, font=f, fill=color + (255,), stroke_width=stroke, stroke_fill=color + (255,))
    blur = layer.filter(ImageFilter.GaussianBlur(glow))
    img.alpha_composite(blur)
    img.alpha_composite(blur)
    top = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d2 = ImageDraw.Draw(top)
    for i, ln in enumerate(lines):
        x = cx - d2.textlength(ln, font=f) / 2
        d2.text((x, y0 + i * lh), ln, font=f, fill=(255, 255, 255, 255) if color != WHITE else color + (255,),
                stroke_width=2, stroke_fill=color + (255,))
    img.alpha_composite(top)


# ---------- 제목 띠 (2026-11-20 BK: 5락실 분야 잘 된 쇼츠 패턴) ----------
# 위쪽 검은 띠 + 두 줄 제목(흰 줄 = 보는 사람에게 거는 도전, 노란 줄 = 무엇인지). 처음부터 반응 컷까지 깔고 엔딩엔 없다.
# 가짜 통계 금지: "한국인 99%는" 같은 숫자는 실제 투표(20표 이상)가 없으면 쓰지 않는다 → 숫자·% 없는 도전형만.
BAND_H, BAND_SIZE, BAND_MAX = 330, 100, 12
BAND_TOP_MAX = 14  # 11/25: 흰 줄이 상황 한 문장을 맡는다 → 2자 여유 (draw_band 가 폭에 맞춰 글자를 줄임)
# 11/28: 노란 줄 'A vs B' 를 12자에 맞추려다 '몰래 vs 나눠 먹기' 같은 줄임말이 돼 편집장이 문구 감점(11/28 27점).
# 'vs' 꼴 노란 줄은 풀어 쓸 수 있게 20자까지 (draw_band 가 두 줄을 같은 크기로 줄여 화면 폭에 맞춘다, 20자 ≈ 76px)
BAND_VS_MAX = 20
JUA = pathlib.Path(__file__).resolve().parents[2] / "config/fonts/Jua-Regular.ttf"  # 삼촌 띠와 같은 주아체
BAND_BANK = [("3초 안에 고르면", "결단력 인정"), ("친구랑 꼭 갈리는", "밸런스게임"), ("의외로 정답이", "둘로 나뉜다"),
             ("고민 없이 고르면", "찐 어른 인정"), ("댓글 싸움 나는", "밸런스게임"),
             ("1초 만에 고르면", "눈치 백단"), ("둘 다 싫으면", "댓글로 항의"),
             ("이거 고르는 사람", "따로 있다")]
# 11/21 BK 결정: 지시어로 숨기기 채택, 숫자는 실제 시간·게임 기록만, 손실 회피·금기 경고는 안 씀.
BANNED_BAND = BANNED_WHY + ("상위", "천재", "지능", "아이큐", "IQ", "한국인", "99", "1등",
                             "하지 마세요", "하지마세요", "몰랐으면", "손해", "날릴 뻔", "만원", "억",
                             "성격", "인간 유형", "어느 쪽 인간", "유형 나옴")  # 11/22 막연한 성격 판정 띠 → 문구 3점·쉼


def band_font(size: int):
    from PIL import ImageFont
    return ImageFont.truetype(str(JUA), size) if JUA.exists() else font(size)


def real_numbers_only(t: str) -> bool:
    """숫자는 실제 시간(N초)만 허용 (BK 11/21: 가짜 통계·%·금액 금지). 게임 기록 점수는 raksil_games 가 기록에서 직접 넣는다."""
    import re
    return not any(c.isdigit() for c in re.sub(r"\d{1,2}초", "", t))


def clean_band(b) -> dict | None:
    """Claude 가 낸 띠 문구 검사: 두 줄 다 있고, 12자 이하, 숫자·통계·광고·지능 비하 없이."""
    if not isinstance(b, dict):
        return None
    top, acc = (ko_check.fix(" ".join(str(b.get(k, "")).split()).strip(" .")) for k in ("top", "accent"))
    for t, mx in ((top, BAND_TOP_MAX), (acc, BAND_VS_MAX if " vs " in acc else BAND_MAX)):
        if not t or len(t) > mx or any(w in t for w in BANNED_BAND) or not real_numbers_only(t):
            return None
    return {"top": top, "accent": acc}


def best_band(cands, recent: list[str] | None = None) -> dict | None:
    """후보 중 규칙을 지키고 직전 3편 띠와 겹치지 않는 것 가운데 클릭 점수(click 0~10)가 가장 높은 것."""
    ok = [(c.get("click", 0) if isinstance(c.get("click", 0), (int, float)) else 0, i, clean_band(c))
          for i, c in enumerate(cands or []) if isinstance(c, dict)]
    ok = [x for x in ok if x[2] and fresh_band(x[2], recent or [])]
    return max(ok, key=lambda x: (x[0], -x[1]))[2] if ok else None


def recent_bands(n: int = 3, log: pathlib.Path | None = None) -> list[str]:
    """직전 n편 밸런스 쇼츠 제목 앞의 띠 문구('흰 줄 노란 줄'). 같은 말·같은 틀 반복 금지용."""
    try:
        up = json.loads((log or LOG).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    out = []
    for k in sorted(up, reverse=True):
        v = up[k] if isinstance(up[k], dict) else {}
        t = v.get("title", "")
        if "-game-" in k or "meme" in k:
            continue
        if isinstance(v.get("band"), dict):
            out.append(f"{v['band'].get('top', '')} {v['band'].get('accent', '')}".strip())
        elif " | " in t:  # 11/26 전 기록: 제목 앞 띠 ('밸런스게임 3연속 |' 머리는 건너뜀)
            out.append(t.replace("밸런스게임 3연속 | ", "", 1).split(" | ")[0].strip())
        else:
            continue
        if len(out) >= n:
            break
    return out


def fresh_band(b: dict | None, recent: list[str]) -> bool:
    """직전 편 띠와 흰 줄·노란 줄 어느 쪽도 같지 않아야 한다."""
    if not b:
        return False
    return not any(b["top"] in r or b["accent"] in r for r in recent)


def bank_band(day: dt.date, recent: list[str] | None = None) -> dict:
    recent = recent or []
    for k in range(len(BAND_BANK)):
        top, acc = BAND_BANK[(day.toordinal() + k) % len(BAND_BANK)]
        if fresh_band({"top": top, "accent": acc}, recent):
            return {"top": top, "accent": acc}
    top, acc = BAND_BANK[day.toordinal() % len(BAND_BANK)]
    return {"top": top, "accent": acc}


def draw_band(img, band: dict | None) -> int:
    """화면 맨 위 검은 띠 + 흰 줄·노란 줄. 띠 아래 y 를 돌려준다(띠 없으면 0)."""
    if not band:
        return 0
    from PIL import ImageDraw
    rows = [(no_middot(band.get("top", "")).strip(), (255, 255, 255)), (no_middot(band.get("accent", "")).strip(), YEL)]
    rows = [r for r in rows if r[0]]
    if not rows:
        return 0
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, BAND_H], fill=(0, 0, 0, 255))
    size = BAND_SIZE
    while size > 60 and max(d.textlength(t, font=band_font(size)) for t, _ in rows) > W - 80:
        size -= 4
    f = band_font(size)
    gap = size + 22
    y = BAND_H / 2 + 18 - gap * (len(rows) - 1) / 2  # 위 검색 아이콘 자리만큼 조금 아래로
    for t, col in rows:
        d.text((W / 2, y), t, font=f, fill=col, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
        y += gap
    return BAND_H


# 반복 양산 막기 (BK 11/20 "비슷한 틀로 찍어낸 영상이 걸러지는 거라면…"): 배경은 날마다 돌려 써서 직전 3편과 겹치지 않게.
# (위 그라데이션, 아래 그라데이션, 바닥 격자 색, 별 배치 씨앗). 글자·선택지 색은 채널 표시라 그대로.
THEMES = [((12, 6, 32), (42, 15, 85), (255, 79, 163), 5),     # 보라 밤 (원래)
          ((4, 22, 30), (8, 70, 82), (60, 230, 210), 11),     # 청록 바다
          ((34, 8, 14), (110, 34, 30), (255, 170, 60), 17),   # 노을
          ((6, 12, 40), (20, 40, 120), (120, 160, 255), 23)]  # 파란 우주
_THEME = THEMES[0]


def theme_for(day: dt.date) -> tuple:
    return THEMES[day.toordinal() % len(THEMES)]


# 2026-11-22 BK "유튜브 앱 첫 화면에서 글자가 잘린다": 홈 피드 미리보기는 가운데를 기준으로 위아래를 잘라 보여 줘서
# 맨 위(y 0~330) 제목 띠가 잘렸다. → 장면 내용(원래 y 0~SAFE_SRC_H)을 SAFE_K 배로 줄여 y SAFE_TOP 부터 그린다.
# 배경(그라데이션·별·격자)만 화면 전체에 깔고, 제목 띠는 폭 전체 검은 띠로 이어 그린다. 형식·문구는 그대로(PR #343).
# 결과 안전 구역: 위 SAFE_TOP(홈 피드 4:5 자르기·위 아이콘 아래) ~ 아래 약 1570(제목·채널 이름 위), 오른쪽 버튼 자리 비움.
SAFE_TOP, SAFE_K, SAFE_SRC_H = 290, 0.83, 1540
_LAYER = False  # True 면 background() 가 투명 바탕을 돌려준다(내용만 그려서 to_safe 로 옮김)


def safe_box() -> tuple[int, int, int, int]:
    """줄인 내용이 놓이는 자리 (x0, y0, x1, y1)."""
    w, h = round(W * SAFE_K), round(SAFE_SRC_H * SAFE_K)
    x0 = (W - w) // 2
    return x0, SAFE_TOP, x0 + w, SAFE_TOP + h


def to_safe(content, under):
    """투명 바탕에 그린 장면(content)을 줄여 안전 구역에 놓는다. under = 화면 전체 배경."""
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = safe_box()
    src = content.crop((0, 0, W, SAFE_SRC_H)).resize((x1 - x0, y1 - y0), Image.LANCZOS)
    img = under.copy()
    if content.getpixel((4, 4))[3] == 255 and content.getpixel((4, 4))[:3] == (0, 0, 0):  # 제목 띠가 있으면 폭 전체로
        ImageDraw.Draw(img).rectangle([0, y0, W, y0 + round(BAND_H * SAFE_K) - 1], fill=(0, 0, 0, 255))
    img.alpha_composite(src, (x0, y0))
    return img


def background(seed: int = 5):
    from PIL import Image, ImageDraw
    if _LAYER:
        return Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bg, bg2, grid, s0 = _THEME
    img = Image.new("RGBA", (W, H), bg + (255,))
    dr = ImageDraw.Draw(img)
    for y in range(H):  # 위→아래 그라데이션 (날마다 다른 색)
        k = math.sin(math.pi * y / H) * 0.9
        c = tuple(int(bg[i] + (bg2[i] - bg[i]) * k) for i in range(3))
        dr.line([(0, y), (W, y)], fill=c + (255,))
    rnd = random.Random(seed + s0)
    for _ in range(90):
        x, y, r = rnd.randrange(W), rnd.randrange(int(H * 0.75)), rnd.choice([1, 2, 2, 3])
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, rnd.randrange(90, 200)))
    # 아래 원근 격자
    hz = int(H * 0.80)
    for i in range(-14, 15):
        dr.line([(W / 2 + i * 40, hz), (W / 2 + i * 260, H)], fill=grid + (90,), width=2)
    y, step = hz, 8
    while y < H:
        dr.line([(0, y), (W, y)], fill=grid + (90,), width=2)
        step *= 1.35
        y += int(step)
    return img


def header(img, sub: str = "오늘의 밸런스게임"):
    from PIL import ImageDraw
    dr = ImageDraw.Draw(img)
    f = font(64)
    w5, wr = dr.textlength("5", font=f), dr.textlength("락실", font=f)
    x = W / 2 - (w5 + wr + 8) / 2
    glow_text(img, (x + w5 / 2, 120), ["5"], f, 64, PINK, glow=10)
    glow_text(img, (x + w5 + 8 + wr / 2, 120), ["락실"], f, 64, CYAN, glow=10)
    glow_text(img, (W / 2, 215), [sub], font(48), 48, YEL, glow=8)


def panel(img, box, color, label: str, text: str):
    """선택지 칸: 왼쪽 큰 동그라미 번호(A/B) + 오른쪽 선택지 글자 (2026-11-20 번호 붙은 선택지 패턴)."""
    from PIL import ImageDraw
    x0, y0, x1, y1 = box
    dr = ImageDraw.Draw(img)
    dr.rounded_rectangle(box, radius=40, fill=tuple(int(c * 0.22) for c in color) + (255,), outline=color + (255,), width=8)
    cy, r = (y0 + y1) / 2, 62
    dr.ellipse((x0 + 40, cy - r, x0 + 40 + 2 * r, cy + r), fill=color + (255,))
    f = font(92)
    dr.text((x0 + 40 + r, cy + 4), label, font=f, fill=BG + (255,), anchor="mm")
    tx0 = x0 + 40 + 2 * r + 30
    f, ls, size = fit(dr, text, x1 - tx0 - 40, y1 - y0 - 50, PANEL_TEXT)
    glow_text(img, ((tx0 + x1 - 30) / 2, cy), ls, f, size, color, glow=14)


# 2026-11-20 1안: 몽글이가 두 선택지 사이에서 고민(첫 1초) → 3·2·1 → 반전 → 'B를 고른 나:' 반응 컷.
# 몽글이·말풍선·글자는 쇼츠 오른쪽 버튼(x≥900)과 아래 제목 자리(y≥1540)를 피한다. 위는 제목 띠(BAND_H).
# 2026-11-21: 11/20 편 계속 시청 15.8%(예전 45~64%) → 첫 0.5초에 질문이 크게 보이도록 칸을 키우고(띠 아래~995,
# 오른쪽 버튼 자리 y≥1000 은 비움) 글자 시작 크기 130, 몽글이는 작게(1.35→0.85) 아래로.
PANEL_A, PANEL_B = (40, 350, W - 40, 660), (40, 690, W - 40, 995)
VS_Y = 675
PANEL_TEXT = 130
MG_X, MG_FLOOR, MG_K = 400, 1530, 0.85
MG_TOP = MG_FLOOR - int(395 * MG_K)  # 몽글이 머리 꼭대기 근처
REACT_D = 1.4  # 반응 컷 길이(초, BGM 이 있으면 박자에 맞춤)
# 길이 상한 (11/20 긴 질문 편 18.9초 → 엔딩 빼고 약 10초): 질문 음성 3.4초·반전 음성 2.6초를 넘으면 빠르게 읽는다.
VOICE_CAP, MAX_SPEED = (3.4, 2.6), 1.45
LONG_Q = 34  # A+B 글자 수가 이보다 길면 질문은 소리 내 읽지 않는다


def question_card(q: dict, band: dict | None = None):
    img = background()
    if not draw_band(img, band):
        header(img)
    panel(img, PANEL_A, PINK, "A", q["a"])
    panel(img, PANEL_B, CYAN, "B", q["b"])
    return img


def vs_layer(scale: float):
    from PIL import Image
    s = max(10, int(110 * scale))
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    glow_text(img, (W / 2, VS_Y), ["VS"], font(s), s, YEL, glow=16)
    return img


def twist_card(res: dict | None, q: dict | None = None, pick: dict | None = None, band: dict | None = None):
    """반전 장면 바탕: 실제 투표 결과(20표 이상) > 몽글이의 선택 > '정답은 없다'."""
    from PIL import ImageDraw
    img = background(7)
    if not draw_band(img, band):
        header(img)
    dr = ImageDraw.Draw(img)
    if not res and q and pick:
        col = PINK if pick["pick"] == "a" else CYAN
        glow_text(img, (W / 2, 420), ["몽글이의 선택은?"], font(72), 72, YEL, glow=8)
        panel(img, (60, 490, W - 60, 730), col, pick["pick"].upper(), q[pick["pick"]])
        f, ls, size = fit(dr, f"\"{pick['why']}\"", W - 160, 150, 76)
        glow_text(img, (W / 2, 820), ls, f, size, WHITE, glow=8)
        glow_text(img, (W / 2, 950), ["너는? 댓글로 A, B!"], font(66), 66, CYAN, glow=10)
    elif res:
        glow_text(img, (W / 2, 410), [f"어제 질문 실제 투표 ({res['n']}표)"], font(56), 56, MUTED, glow=4)
    if not res and not (q and pick):
        glow_text(img, (W / 2, 500), ["정답은 없다!"], font(120), 120, PINK, glow=18)
        glow_text(img, (W / 2, 730), ["댓글로", "A? B?"], font(110), 110, CYAN, glow=14)
    glow_text(img, (MG_X + 320, MG_FLOOR - 230), ["투표는", "오락실 닷컴"], font(56), 56, YEL, glow=8)
    return img


def twist_layer(res: dict, k: float):
    """결과 % 막대 (실제 투표 20표 이상일 때만): 두 막대가 0에서 차오르고, 이긴 쪽이 쾅."""
    from PIL import Image, ImageDraw
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    x0, x1 = 60, W - 60
    for i, (lab, txt, pct, col) in enumerate((("A", res["a"], res["pa"], PINK), ("B", res["b"], res["pb"], CYAN))):
        y0 = 470 + i * 200
        y1 = y0 + 160
        dr.rounded_rectangle((x0, y0, x1, y1), radius=30, fill=tuple(int(c * 0.18) for c in col) + (255,), outline=col + (255,), width=6)
        fw = int((x1 - x0) * pct / 100 * k)
        if fw > 40:
            dr.rounded_rectangle((x0, y0, x0 + fw, y1), radius=30, fill=col + (200,))
        f, ls, size = fit(dr, f"{lab}. {txt}", x1 - x0 - 300, 120, 70)
        dr.text((x0 + 40, (y0 + y1) / 2), ls[0], font=f, fill=WHITE + (255,), anchor="lm", stroke_width=4, stroke_fill=BG + (255,))
        glow_text(img, (x1 - 120, (y0 + y1) / 2), [f"{round(pct * k)}%"], font(84), 84, YEL, glow=8)
    if k >= 1:
        win, _ = winner(res)
        col = PINK if win == res["a"] else CYAN
        f, ls, size = fit(dr, win + " 승!", W - 160, 110, 84)
        glow_text(img, (W / 2, 900), ls, f, size, col, glow=14)
    return img


def react_side(res: dict | None, pick: dict | None, day: dt.date) -> tuple[str, str]:
    """'B를 고른 나:' 반응 컷의 쪽과 표정: 실제 투표면 진 쪽(소수파, 깜짝), 몽글이 선택이면 그 쪽(신남)."""
    if res:
        return ("b" if res["pa"] >= res["pb"] else "a"), "shock"
    if pick:
        return pick["pick"], "happy"
    return ("a" if day.toordinal() % 2 else "b"), "happy"


def react_layer(q: dict, side: str, k: float):
    """반응 컷: 위 내용을 어둡게 덮고 'B를 고른 나:' + 선택지 이름. 몽글이는 그 위에 따로 그린다."""
    from PIL import Image, ImageDraw
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    dr.rectangle((0, BAND_H, W, min(MG_TOP - 10, 995)), fill=BG + (int(245 * min(1.0, k / 0.15)),))
    col = PINK if side == "a" else CYAN
    s = 150 if k > 0.08 else 170
    glow_text(img, (W / 2, 560), [f"{side.upper()}를 고른 나:"], font(s), s, WHITE, glow=16)
    f, ls, size = fit(dr, q[side], W - 160, 170, 84)
    glow_text(img, (W / 2, 780), ls, f, size, col, glow=12)
    return img


class Mongle:
    """몽글이 꼬마 그림 (raksil_meme 아틀라스 + 얼굴). 표정별로 한 번만 그린다."""

    def __init__(self, day: dt.date):
        from . import raksil_meme as rm
        self.rm, self.atlas = rm, rm._atlas()
        self.pal = rm.PALS[day.toordinal() % len(rm.PALS)]
        self.cache: dict = {}

    def get(self, mood: str, blink: bool = False):
        key = (mood, blink)
        if key not in self.cache:
            self.cache[key] = self.rm.sprite(self.atlas, self.pal, 2, None, mood, MG_K, blink)
        return self.cache[key]

    def draw(self, img, mood: str, dx: float = 0, dy: float = 0, rot: float = 0, flip: bool = False, blink: bool = False):
        from PIL import Image, ImageDraw
        s = self.get(mood, blink)
        if flip:
            s = s.transpose(Image.FLIP_LEFT_RIGHT)
        sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
        sw = s.width * 0.34
        ImageDraw.Draw(sh).ellipse((MG_X + dx - sw, MG_FLOOR - sw * 0.15, MG_X + dx + sw, MG_FLOOR + sw * 0.15), fill=(0, 0, 0, 80))
        img.alpha_composite(sh)
        if rot:
            s = s.rotate(rot, resample=Image.BICUBIC, expand=True)
        self.rm._paste_clip(img, s, int(MG_X + dx - s.width / 2), int(MG_FLOOR + dy - s.height * 0.94))


def sweat(img, t: float):
    """머리 옆 땀방울 두 개가 주르륵."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    for i, (x, ph) in enumerate(((MG_X + 205, 0.0), (MG_X - 220, 0.5))):
        f = (t * 1.4 + ph) % 1.0
        y = MG_TOP + 130 + 120 * f
        r = 16 - 4 * i
        a = int(255 * (1 - f))
        d.polygon([(x, y - r * 2.2), (x - r, y), (x + r, y)], fill=(120, 200, 255, a))
        d.ellipse((x - r, y - r, x + r, y + r), fill=(120, 200, 255, a))


def think(img, t: float, text: str):
    """몽글이 오른쪽 위 생각 말풍선 + 물음표 깜빡."""
    from .raksil_ending import bubble
    bubble(img, MG_X + 190, MG_TOP + 40, text, min(1.0, t / 0.25))
    if int(t * 4) % 2 == 0:
        glow_text(img, (MG_X - 250, MG_TOP + 110), ["?"], font(120), 120, YEL, glow=10)
    if int(t * 4 + 1) % 2 == 0:
        glow_text(img, (MG_X - 170, MG_TOP + 40), ["?"], font(90), 90, PINK, glow=8)


def balance_frame(t: float, starts: list[float], base_q, base_r, res: dict | None, mg: "Mongle", step: float = 0.7,
                  react: tuple | None = None):
    """react = (q, side, mood): 마지막 장면(starts[3]~)을 'B를 고른 나:' 반응 컷으로."""
    sc = max(k for k in range(len(starts)) if starts[k] <= t)
    lt = t - starts[sc]
    if sc == 0:  # 첫 1초부터: 두 선택지 + 몽글이가 고개를 좌우로 돌리며 땀 삐질
        img = base_q.copy()
        img.alpha_composite(vs_layer(round(0.6 + 0.4 * min(1, lt / 0.3) + 0.05 * math.sin(lt * 6), 2)))
        look = int(lt / 0.45) % 2 == 1
        mg.draw(img, "shock" if lt < 0.9 else "neutral", dx=-14 if look else 14, rot=7 if look else -7, flip=look,
                blink=(lt % 1.6) > 1.5)
        sweat(img, lt)
        think(img, lt, "어쩌지...")
    elif sc == 1:  # 3·2·1: 몽글이 덜덜
        img = base_q.copy()
        num = 3 - min(2, int(lt / step))  # step = 숫자 하나 길이 (BGM 박자에 맞춤)
        img.alpha_composite(countdown_layer(num, (lt % step) / step))
        mg.draw(img, "shock", dx=10 * math.sin(lt * 55), rot=3 * math.sin(lt * 41))
        sweat(img, lt)
    elif sc == 2 or not react:  # 반전: 막대가 차오르면 몽글이 깜짝 점프
        img = base_r.copy()
        k = min(1.0, lt / 0.8) if res else 1.0
        if res:
            img.alpha_composite(twist_layer(res, round(k, 2)))
        hop = abs(math.sin(math.pi * min(1.0, max(0.0, lt - 0.8) / 0.45))) if lt > 0.8 else 0.0
        mood = ("shock" if res and winner(res)[1] >= 65 else "happy") if lt > 0.8 or not res else "neutral"
        mg.draw(img, mood, dy=-120 * hop, rot=6 * math.sin(lt * 9))
    else:  # 반응 컷: 'B를 고른 나:' + 몽글이 (신남이면 통통 뛰고, 깜짝이면 덜덜)
        q, side, mood = react
        img = base_r.copy()
        if res:
            img.alpha_composite(twist_layer(res, 1.0))
        img.alpha_composite(react_layer(q, side, round(min(1.0, lt), 2)))
        if mood == "happy":
            mg.draw(img, "happy", dy=-90 * abs(math.sin(lt * 7)), rot=8 * math.sin(lt * 7), flip=int(lt * 3.5) % 2 == 1)
        else:
            mg.draw(img, "shock", dx=12 * math.sin(lt * 55), rot=4 * math.sin(lt * 41))
            sweat(img, lt)
    return img


def countdown_layer(n: int, frac: float):
    from PIL import Image, ImageDraw
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    r = 120
    cx, cy = W / 2, VS_Y
    dr.ellipse((cx - r, cy - r, cx + r, cy + r), fill=BG + (235,), outline=YEL + (255,), width=10)
    dr.arc((cx - r - 16, cy - r - 16, cx + r + 16, cy + r + 16), -90, -90 + 360 * (1 - frac), fill=PINK + (255,), width=14)
    glow_text(img, (cx, cy - 10), [str(n)], font(150), 150, YEL, glow=10)
    return img


# ---------- 소리 ----------
def tts(lines: list[str], caps: list[float] | None = None, speed: float = 1.05):
    """대사 → (클립 리스트, 성공 여부). supertonic 이 없으면 무음.
    caps = 줄별 최대 초: 넘으면 그 줄만 빠르게(최대 MAX_SPEED) 다시 읽는다 (11/20 긴 질문 18.9초 편 후)."""
    import numpy as np
    try:
        from supertonic import TTS
        from .uncle import resample
        t = TTS()
        style = t.get_voice_style(VOICE)
        out = []
        for s in lines:
            if not s.strip():
                out.append(np.zeros(1, dtype=np.float32))
                continue
            cap = caps[len(out)] if caps and len(out) < len(caps) else None
            sp = speed
            for _ in range(3):
                wav, _ = t.synthesize(s, voice_style=style, lang="ko", total_steps=32, speed=sp)
                clip = resample(wav.reshape(-1).astype(np.float32), t.sample_rate)
                if not cap or len(clip) / SR <= cap or sp >= MAX_SPEED:
                    break
                sp = min(MAX_SPEED, sp * len(clip) / SR / cap * 1.03)
            out.append(clip)
        return out, True
    except Exception as e:
        print(f"음성 없이 진행: {e}", file=sys.stderr)
        return [np.zeros(1, dtype=np.float32) for _ in lines], False


def tone(freq: float, dur: float, vol: float = 0.25, kind: str = "square"):
    import numpy as np
    t = np.arange(int(SR * dur)) / SR
    w = np.sign(np.sin(2 * np.pi * freq * t)) if kind == "square" else np.sin(2 * np.pi * freq * t)
    env = np.exp(-t * 10)
    return (w * env * vol).astype(np.float32)


def place(buf, clip, at: float):
    i = int(at * SR)
    j = min(len(buf), i + len(clip))
    if j > i:
        buf[i:j] += clip[: j - i]


# ---------- 형식 돌리기 (BK 11/20 "네 바꿔야돼요") ----------
# 매일 같은 틀에 질문만 바뀌면 유튜브가 '반복·양산 콘텐츠'로 볼 수 있다 → 화면 구성 자체가 다른 5가지 형식을 날마다 돌린다.
# 5일에 한 바퀴라 어떤 형식도 직전 4편과 겹치지 않는다(주 7일에 5형식을 요일로 고정하면 3일 간격 겹침이 생김).
# 형식이 조건(몽글이 선택·오늘 질문 3개·어제 정보)을 못 채우면 다음 형식으로, 직전 3편과 같은 형식은 건너뛴다.
FORMATS = ["split", "quick", "versus", "result", "classic"]
FORMAT_NAMES = {"split": "몽글이 갈림길", "quick": "스피드 3연속", "versus": "몽글이 vs 너",
                "result": "어제 결과 → 오늘", "classic": "3초 선택"}
FORMAT_START = dt.date(2026, 11, 21)  # 11/21(토) 갈림길부터


def scheduled_format(day: dt.date) -> str:
    return FORMATS[(day - FORMAT_START).days % len(FORMATS)]


def recent_formats(n: int = 3, log: pathlib.Path | None = None) -> list[str]:
    """직전 n편 밸런스 쇼츠 형식 (기록에 없으면 classic = 11/20 까지의 틀)."""
    try:
        up = json.loads((log or LOG).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    out = []
    for k in sorted(up, reverse=True):
        v = up[k]
        if "-game-" in k or "meme" in k or not isinstance(v, dict):
            continue
        if v.get("format") == "skip":
            continue
        out.append(v.get("format", "classic"))
        if len(out) >= n:
            break
    return out


def choose_format(day: dt.date, ok: dict, recent: list[str] | None = None) -> str:
    """오늘 차례 형식부터 돌며, 조건이 되고(ok) 직전 3편과 안 겹치는 첫 형식. 다 막히면 조건 되는 첫 형식, 끝은 classic."""
    force = os.environ.get("RAKSIL_FORMAT", "").strip()
    if force in FORMATS and ok.get(force, force == "classic"):
        return force
    i = FORMATS.index(scheduled_format(day))
    order = FORMATS[i:] + FORMATS[:i]
    good = [f for f in order if ok.get(f, f == "classic")]
    fresh = [f for f in good if f not in (recent or [])]
    return (fresh or good or ["classic"])[0]


def yesterday_entry(yday: dt.date, log: pathlib.Path | None = None) -> dict | None:
    try:
        v = json.loads((log or LOG).read_text(encoding="utf-8")).get(yday.isoformat())
    except (OSError, ValueError):
        return None
    return v if isinstance(v, dict) else None


def fmt_script(fmt: str, q: dict, res: dict | None, pick: dict | None, prev: dict | None = None) -> list[str]:
    """형식별 장면 대사 (빈 문자열 = 대사 없음). classic 은 script() 그대로."""
    say = {"a": "에이", "b": "비"}
    if fmt == "classic":
        return script(q, res, pick) + [""]
    if fmt == "split":  # 마지막 컷 '너는 어느 쪽?' + 꼬리 한 줄(있으면 몽글이가 읽는다)
        return script(q, res, pick) + [(pick or {}).get("tail", "") if not res else ""]
    if fmt == "versus":
        return ["몽글이는 벌써 골랐어. 너도 골라!", "", f"몽글이는 {say[pick['pick']]}! {pick['why']}.", ""]
    if fmt == "result":
        if res:
            win, pct = winner(res)
            first = f"어제 결과! {pct}퍼센트가 {say['a' if win == res['a'] else 'b']}!"
        else:
            why = str(prev["pick"].get("why") or "").strip(" .!")  # 11/28: 이유 없이 'A!'만 → 편집장 '웃음 비었다'
            first = f"어제 몽글이는 {say[prev['pick']['pick']]}! {why}!" if why else f"어제 몽글이는 {say[prev['pick']['pick']]}! 너희는?"
        n = len(q["a"]) + len(q["b"])
        third = "그럼 오늘은? 댓글로 골라 줘!" if n > LONG_Q else f"오늘은? {q['a']}? 아니면 {q['b']}?"
        return [first, "", third, ""]
    if fmt == "quick":
        return ["밸런스게임 3연속! 바로 골라!", "", "", "", ""]
    raise ValueError(fmt)


# --- 그림 도우미 ---
def _box(img, box, color, k: float = 0.22, width: int = 8, radius: int = 40):
    from PIL import ImageDraw
    ImageDraw.Draw(img).rounded_rectangle(box, radius=radius, fill=tuple(int(c * k) for c in color) + (255,),
                                          outline=color + (255,), width=width)


def _label(img, cx: float, cy: float, color, label: str, r: int = 58):
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=color + (255,))
    d.text((cx, cy + 4), label, font=font(int(r * 1.45)), fill=BG + (255,), anchor="mm")


def _text_in(img, box, text: str, color, start: int = 96, glow: int = 12):
    from PIL import ImageDraw
    x0, y0, x1, y1 = box
    f, ls, size = fit(ImageDraw.Draw(img), text, x1 - x0, y1 - y0, start)
    glow_text(img, ((x0 + x1) / 2, (y0 + y1) / 2), ls, f, size, color, glow=glow)


def _dim(img, box, a: int = 170):
    from PIL import Image, ImageDraw
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(ov).rounded_rectangle(box, radius=40, fill=(0, 0, 0, a))
    img.alpha_composite(ov)


def _overlay(img, a: int = 235):
    from PIL import Image, ImageDraw
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(ov).rectangle((0, BAND_H, W, min(MG_TOP - 10, 995)), fill=BG + (a,))
    img.alpha_composite(ov)


def _bubble_at(img, x: float, y: float, text: str, k: float = 1.0):
    from .raksil_ending import bubble
    bubble(img, x, y, text, k)


# --- 1) 몽글이 갈림길: 화면을 좌우로 갈라 몽글이가 이쪽저쪽 기웃 → 한쪽으로 뛰어감 → 그쪽에 불 ---
HALF_A, HALF_B = (30, BAND_H + 30, W // 2 - 8, 995), (W // 2 + 8, BAND_H + 30, W - 30, 995)  # 11/21 위아래로 키움
SPLIT_DX = {"a": -150, "b": 230, "mid": 140}  # 몽글이 위치 (오른쪽 버튼 자리 x≥900 을 피함)


def split_card(q: dict, band: dict | None):
    img = background(3)
    if not draw_band(img, band):
        header(img)
    for side, box, col in (("a", HALF_A, PINK), ("b", HALF_B, CYAN)):
        _split_side(img, side, box, col, q[side])
    return img


def _split_side(img, side: str, box, col, text: str, compact: bool = False):
    """갈림길 한쪽 칸. compact 면 질문을 칸 위쪽(~430)에만 써서 아래에 PICK·이유·투표 막대 자리를 남긴다."""
    _box(img, box, col)
    _label(img, (box[0] + box[2]) / 2, box[1] + 90, col, side.upper())
    _text_in(img, (box[0] + 22, box[1] + 165, box[2] - 22, box[1] + 430 if compact else box[3] - 30), text, col, 120)


def split_frame(t: float, starts: list[float], ctx: dict):
    sc = max(k for k in range(len(starts)) if starts[k] <= t)
    lt = t - starts[sc]
    q, res, pick, mg = ctx["q"], ctx["res"], ctx["pick"], ctx["mg"]
    img = ctx["base"].copy()
    if sc == 0:  # 가운데서 좌우 두리번 + 땀
        look = int(lt / 0.45) % 2 == 1
        mg.draw(img, "shock" if lt < 0.8 else "neutral", dx=SPLIT_DX["mid"], rot=7 if look else -7, flip=look)
        _bubble_at(img, MG_X + SPLIT_DX["mid"] - 120, MG_TOP - 10, "어느 쪽?", min(1.0, lt / 0.25))
    elif sc == 1:  # A 쪽으로 살금 → 고개 젓고 → B 쪽으로 → 다시 가운데
        half = (starts[2] - starts[1]) / 2
        side = "a" if lt < half else "b"
        k = min(1.0, (lt % half) / (half * 0.45))
        dx = SPLIT_DX["mid"] + (SPLIT_DX[side] - SPLIT_DX["mid"]) * (1 - (1 - k) ** 3)
        _dim(img, HALF_B if side == "a" else HALF_A, 120)
        mg.draw(img, "neutral" if k < 1 else "shock", dx=dx, dy=-30 * abs(math.sin(lt * 14)), flip=side == "b",
                rot=5 * math.sin(lt * 14))
        _bubble_at(img, MG_X + dx - 60, MG_TOP - 10, f"{side.upper()}면...", min(1.0, k * 2))
    elif sc == 2:  # 결정: 고른 쪽에 불, 다른 쪽 어둡게 (실제 투표면 양쪽 세로 막대)
        for side, box, col in (("a", HALF_A, PINK), ("b", HALF_B, CYAN)):
            _split_side(img, side, box, col, q[side], compact=True)  # 11/21 칸이 커져 아래 글과 겹치지 않게 질문을 위로
        if res:
            kk = min(1.0, lt / 0.8)
            for side, box, col in (("a", HALF_A, PINK), ("b", HALF_B, CYAN)):
                pct = res["p" + side]
                from PIL import ImageDraw
                h = int((box[3] - box[1] - 470) * pct / 100 * kk)  # 질문 글자(위쪽 ~430) 아래에서만 차오른다
                ImageDraw.Draw(img).rounded_rectangle((box[0] + 20, box[3] - 20 - h, box[2] - 20, box[3] - 20), radius=30,
                                                      fill=col + (110,))
                glow_text(img, ((box[0] + box[2]) / 2, box[3] - 110), [f"{round(pct * kk)}%"], font(110), 110, YEL, glow=10)
            if kk >= 1:
                glow_text(img, (W / 2 - 60, 1045), [f"실제 투표 {res['n']}표"], font(52), 52, WHITE, glow=6)
            win_side = "a" if res["pa"] >= res["pb"] else "b"
            mood = "shock" if winner(res)[1] >= 65 else "happy"
        elif pick:
            win_side, mood = pick["pick"], "happy"
            _dim(img, HALF_B if win_side == "a" else HALF_A, 190)
            box = HALF_A if win_side == "a" else HALF_B
            glow_text(img, ((box[0] + box[2]) / 2, box[1] + 460), ["몽글이 PICK"], font(64), 64, YEL, glow=10)
            _text_in(img, (box[0] + 30, box[1] + 500, box[2] - 30, box[3] - 20), f"\"{pick['why']}\"", WHITE, 56, 6)
        else:
            win_side, mood = ("a" if int(lt * 3) % 2 else "b"), "happy"
            glow_text(img, (W / 2, 960), ["정답은 없다!"], font(110), 110, PINK, glow=16)
        go = min(1.0, lt / 0.35)
        dx = SPLIT_DX["mid"] + (SPLIT_DX[win_side] - SPLIT_DX["mid"]) * go
        hop = abs(math.sin(math.pi * min(1.0, max(0.0, lt - 0.35) / 0.45))) if lt > 0.35 else 0.0
        mg.draw(img, mood, dx=dx, dy=-120 * hop, rot=6 * math.sin(lt * 9), flip=win_side == "b")
    else:  # 너는?
        _overlay(img, int(235 * min(1.0, lt / 0.15)))
        glow_text(img, (W / 2, 560), ["너는", "어느 쪽?"], font(150), 150, WHITE, glow=16)
        tail = (pick or {}).get("tail", "") if not res else ""
        if tail:  # 꼬리 한 줄 (11/21): 질문에 맞춘 댓글 부르는 한 줄
            _text_in(img, (90, 790, W - 90, 1010), tail, CYAN, 96, 12)
        else:
            glow_text(img, (W / 2, 880), ["댓글로 A? B?"], font(96), 96, CYAN, glow=12)
        mg.draw(img, "happy", dx=SPLIT_DX["mid"], dy=-90 * abs(math.sin(lt * 7)), rot=8 * math.sin(lt * 7),
                flip=int(lt * 3.5) % 2 == 1)
    return img


# --- 2) 몽글이 vs 너: 몽글이가 먼저 골라 뒤집어 둔 카드 → 3·2·1 → 카드 뒤집기 → '같으면 찌찌뽕' ---
CHIP_A, CHIP_B = (50, BAND_H + 30, W // 2 - 10, BAND_H + 250), (W // 2 + 10, BAND_H + 30, W - 50, BAND_H + 250)
CARD = (180, 660, 870, 1110)


def versus_card(q: dict, band: dict | None):
    img = background(9)
    if not draw_band(img, band):
        header(img)
    for side, box, col in (("a", CHIP_A, PINK), ("b", CHIP_B, CYAN)):
        _box(img, box, col, width=6, radius=30)
        _label(img, box[0] + 60, (box[1] + box[3]) / 2, col, side.upper(), 40)
        _text_in(img, (box[0] + 115, box[1] + 20, box[2] - 20, box[3] - 20), q[side], col, 64, 8)
    glow_text(img, (W / 2, 615), ["몽글이는 이미 골랐다"], font(64), 64, YEL, glow=8)
    return img


def _card(img, k: float, face, shake: float = 0.0, mark: str = "?"):
    """뒤집기 카드. k = 가로 폭 비율(0~1), face = None(뒷면 '?') 또는 (side, text, why)."""
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = CARD
    cx = (x0 + x1) / 2 + shake
    hw = (x1 - x0) / 2 * max(0.02, k)
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    col = YEL if face is None else (PINK if face[0] == "a" else CYAN)
    _box(lay, (int(cx - hw), y0, int(cx + hw), y1), col, 0.25 if face else 0.18, 10)
    if k > 0.6:
        if face is None:
            glow_text(lay, (cx, (y0 + y1) / 2), [mark], font(300), 300, YEL if mark == "?" else PINK, glow=18)
        else:
            side, text, why = face
            _label(lay, cx, y0 + 90, col, side.upper(), 56)
            _text_in(lay, (cx - hw + 40, y0 + 160, cx + hw - 40, y0 + 330), text, col, 84)
            _text_in(lay, (cx - hw + 40, y0 + 340, cx + hw - 40, y1 - 20), f"\"{why}\"", WHITE, 56, 6)
    img.alpha_composite(lay)


def versus_frame(t: float, starts: list[float], ctx: dict):
    sc = max(k for k in range(len(starts)) if starts[k] <= t)
    lt = t - starts[sc]
    q, pick, mg, step = ctx["q"], ctx["pick"], ctx["mg"], ctx["step"]
    img = ctx["base"].copy()
    face = (pick["pick"], q[pick["pick"]], pick["why"])
    if sc == 0:
        _card(img, 1.0, None, 6 * math.sin(lt * 5))
        mg.draw(img, "happy", dx=-180, dy=-20 * abs(math.sin(lt * 4)), rot=4 * math.sin(lt * 4))
        _bubble_at(img, MG_X - 30, MG_TOP + 20, "맞혀 봐!", min(1.0, lt / 0.25))
    elif sc == 1:  # 카드 위에 3·2·1 (덜덜)
        num = 3 - min(2, int(lt / step))
        _card(img, 1.0, None, 14 * math.sin(lt * 50), str(num))
        mg.draw(img, "shock", dx=-180 + 10 * math.sin(lt * 55), rot=3 * math.sin(lt * 41))
    elif sc == 2:  # 뒤집기
        k = abs(math.cos(math.pi * min(1.0, lt / 0.4)))
        _card(img, k, None if lt < 0.2 else face)
        if lt > 0.4:
            from PIL import ImageDraw
            other = CHIP_B if pick["pick"] == "a" else CHIP_A
            _dim(img, other, 190)
        hop = abs(math.sin(math.pi * min(1.0, max(0.0, lt - 0.4) / 0.45))) if lt > 0.4 else 0.0
        mg.draw(img, "happy" if lt > 0.4 else "neutral", dx=-180, dy=-120 * hop, rot=6 * math.sin(lt * 9))
    else:
        _card(img, 1.0, face)
        _overlay(img, int(220 * min(1.0, lt / 0.15)))
        glow_text(img, (W / 2, 560), ["몽글이랑", "같으면?"], font(140), 140, WHITE, glow=16)
        glow_text(img, (W / 2, 880), ["댓글에 찌찌뽕!"], font(100), 100, PINK, glow=12)
        mg.draw(img, "happy", dx=-100, dy=-90 * abs(math.sin(lt * 7)), rot=8 * math.sin(lt * 7), flip=int(lt * 3.5) % 2 == 1)
    return img


# --- 3) 어제 결과 → 오늘: 전광판에 어제 질문 결과(실제 20표 이상만 %) → 휙 → 오늘 질문 나란히 → '내일 발표!' ---
BOARD = (50, BAND_H + 30, W - 50, 985)
SQ_A, SQ_B = (50, 470, W // 2 - 10, 985), (W // 2 + 10, 470, W - 50, 985)


def board_card(yq: dict, res: dict | None, prev_pick: dict | None, band: dict | None):
    from PIL import ImageDraw
    img = background(13)
    if not draw_band(img, band):
        header(img)
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = BOARD
    d.rounded_rectangle(BOARD, radius=30, fill=(8, 6, 14, 255), outline=YEL + (255,), width=6)
    for x in range(x0 + 30, x1 - 20, 40):  # 전광판 전구
        for y in (y0 + 14, y1 - 14):
            d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=YEL + (200,))
    glow_text(img, (W / 2, y0 + 62), [f"어제 실제 투표 {res['n']}표" if res else "어제의 밸런스게임"], font(64), 64, YEL, glow=10)
    if not res:  # 몽글이 선택만 (통계 아님)
        side = prev_pick["pick"]
        why = str(prev_pick.get("why") or "").strip(" .!")
        top, hgt, gap = (120, 165, 185) if why else (130, 190, 215)  # 이유 줄 자리만큼 칸을 조금 줄인다
        for i, s in enumerate(("a", "b")):
            col = PINK if s == "a" else CYAN
            box = (x0 + 30, y0 + top + i * gap, x1 - 30, y0 + top + hgt + i * gap)
            _box(img, box, col, 0.22 if s == side else 0.08, 6 if s == side else 3, 30)
            _label(img, box[0] + 70, (box[1] + box[3]) / 2, col, s.upper(), 46)
            _text_in(img, (box[0] + 140, box[1] + 20, box[2] - 30, box[3] - 20), yq[s], col if s == side else MUTED, 76, 8)
            if s != side:
                _dim(img, box, 120)
        if why:  # 11/28: 어제 고른 이유 한 줄 (기록에 남은 실제 이유)
            glow_text(img, (W / 2, y0 + 510), [f"몽글이는 {side.upper()}!"], font(62), 62, WHITE, glow=8)
            _, ls, size = fit(ImageDraw.Draw(img), f"“{why}”", x1 - x0 - 80, 76, 62)
            glow_text(img, (W / 2, y0 + 578), ls[:1], font(size), size, YEL, glow=8)
        else:
            glow_text(img, (W / 2, y0 + 575), [f"몽글이는 {side.upper()}! 너희는?"], font(68), 68, WHITE, glow=8)
    return img


def today_card(q: dict, band: dict | None):
    img = background(15)
    if not draw_band(img, band):
        header(img)
    glow_text(img, (W / 2, 410), ["그럼 오늘은?"], font(80), 80, YEL, glow=10)
    for side, box, col in (("a", SQ_A, PINK), ("b", SQ_B, CYAN)):
        _box(img, box, col)
        _label(img, (box[0] + box[2]) / 2, box[1] + 90, col, side.upper())
        _text_in(img, (box[0] + 30, box[1] + 170, box[2] - 30, box[3] - 30), q[side], col, 88)
    return img


def result_frame(t: float, starts: list[float], ctx: dict):
    sc = max(k for k in range(len(starts)) if starts[k] <= t)
    lt = t - starts[sc]
    res, mg = ctx["res"], ctx["mg"]
    if sc == 0:
        img = ctx["board"].copy()
        if res:
            lay = twist_layer(res, round(min(1.0, lt / 0.8), 2))
            img.alpha_composite(lay)
        mg.draw(img, "happy" if lt > 0.8 else "neutral", dx=-150, dy=-40 * abs(math.sin(lt * 6)))
    elif sc == 1:  # 휙: 전광판이 위로, 오늘 카드가 아래에서
        from PIL import Image
        k = min(1.0, lt / max(0.01, starts[2] - starts[1]))
        e = 1 - (1 - k) ** 3
        img = ctx["today"].copy()
        old = ctx["board"].copy()
        if res:
            old.alpha_composite(twist_layer(res, 1.0))
        sh = int(-H * e)
        strip = Image.new("RGBA", img.size, (0, 0, 0, 0))
        strip.paste(old.crop(BOARD), (BOARD[0], BOARD[1] + sh))
        img.alpha_composite(strip)
        mg.draw(img, "shock", dx=-150)
    elif sc == 2:
        img = ctx["today"].copy()
        look = int(lt / 0.45) % 2 == 1
        mg.draw(img, "neutral", dx=-150, rot=7 if look else -7, flip=look)
    else:
        img = ctx["today"].copy()
        _overlay(img, int(230 * min(1.0, lt / 0.15)))
        glow_text(img, (W / 2, 560), ["댓글로", "골라 줘!"], font(140), 140, WHITE, glow=16)
        glow_text(img, (W / 2, 880), ["결과는 내일 발표!"], font(90), 90, YEL, glow=12)
        mg.draw(img, "happy", dx=-100, dy=-90 * abs(math.sin(lt * 7)), rot=8 * math.sin(lt * 7))
    return img


# --- 4) 스피드 3연속: 오늘 질문 3개를 2초대씩 빠르게, 아래 시간 막대가 줄어든다 → 'AAB 처럼 댓글로' ---
QUICK_A, QUICK_B = (50, 470, W // 2 - 10, 980), (W // 2 + 10, 470, W - 50, 980)


def quick_card(q: dict, i: int, band: dict | None, plain: bool = False):
    img = background(17 + i)
    if not draw_band(img, band):
        header(img)
    if plain:  # 카드가 미끄러져 들어올 때 깔리는 빈 바탕
        return img
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((W / 2 - 110, 365, W / 2 + 110, 445), radius=40, fill=YEL + (255,))
    d.text((W / 2, 407), f"{i + 1} / 3", font=font(60), fill=BG + (255,), anchor="mm")
    for side, box, col in (("a", QUICK_A, PINK), ("b", QUICK_B, CYAN)):
        _box(img, box, col)
        _label(img, (box[0] + box[2]) / 2, box[1] + 85, col, side.upper(), 52)
        _text_in(img, (box[0] + 30, box[1] + 160, box[2] - 30, box[3] - 30), q[side], col, 86)
    return img


def quick_title():
    img = background(19)
    glow_text(img, (W / 2, 140), ["5락실"], font(70), 70, PINK, glow=10)
    glow_text(img, (W / 2, 560), ["스피드", "밸런스게임"], font(150), 150, WHITE, glow=16)
    glow_text(img, (W / 2, 880), ["3연속!"], font(170), 170, YEL, glow=18)
    return img


def quick_frame(t: float, starts: list[float], ctx: dict):
    sc = max(k for k in range(len(starts)) if starts[k] <= t)
    lt = t - starts[sc]
    mg = ctx["mg"]
    if sc == 0:
        img = ctx["title"].copy()
        mg.draw(img, "shock", dx=-100, dy=-60 * abs(math.sin(lt * 9)))
        return img
    if sc <= 3:
        from PIL import Image, ImageDraw
        img = ctx["cards"][sc - 1].copy()
        dur = starts[sc + 1] - starts[sc]
        slide = 1 - min(1.0, lt / 0.18)
        if slide > 0:  # 오른쪽에서 휙
            moved = Image.new("RGBA", img.size, (0, 0, 0, 0))
            moved.paste(img.crop((0, BAND_H + 20, W, 995)), (int(W * slide * 0.6), BAND_H + 20))
            img = ctx["plains"][sc - 1].copy()
            img.alpha_composite(moved)
        left = max(0.0, 1 - lt / dur)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle((60, 1010, 840, 1050), radius=20, fill=(40, 30, 70, 255))
        if left > 0.02:
            d.rounded_rectangle((60, 1010, 60 + int(780 * left), 1050), radius=20, fill=(PINK if left < 0.35 else YEL) + (255,))
        mg.draw(img, "shock" if left < 0.35 else "neutral", dx=-150 + 8 * math.sin(lt * 30) * (left < 0.35))
        return img
    img = ctx["cards"][2].copy()
    _overlay(img, int(235 * min(1.0, lt / 0.15)))
    glow_text(img, (W / 2, 560), ["몇 개 A야?"], font(150), 150, WHITE, glow=16)
    glow_text(img, (W / 2, 840), ["댓글로 AAB 처럼!"], font(92), 92, CYAN, glow=12)
    mg.draw(img, "happy", dx=-100, dy=-90 * abs(math.sin(lt * 7)), rot=8 * math.sin(lt * 7))
    return img


def fmt_durations(fmt: str, clips: list, tr: dict | None) -> tuple[list[float], float]:
    """장면 길이 (BGM 이 있으면 박자에 맞춤). 돌려주는 값 = (장면 길이들, 3·2·1 한 칸 길이)."""
    from . import bgm
    step = 0.7
    if tr:
        b = bgm.beat(tr)
        step = round(b * max(1, round(0.7 / b)), 3)
    sn = (lambda x: bgm.snap(x, tr, 1, "up")) if tr else (lambda x: x)
    v = [len(c) / SR for c in clips]
    if fmt in ("classic", "split", "versus"):
        d = [max(2.6, v[0] + 0.4), 3 * step, max(2.8, v[2] + 0.5), max(REACT_D, v[3] + 0.4 if len(v) > 3 else 0)]
        return [sn(d[0]), d[1], sn(d[2]), sn(d[3])], step
    if fmt == "result":
        d = [max(2.6, v[0] + 0.4), 0.5, max(2.6, v[2] + 0.4), 1.6]
        return [sn(d[0]), d[1], sn(d[2]), sn(d[3])], step
    if fmt == "quick":
        d = [max(1.0, v[0] + 0.2), 2.0, 2.0, 2.0, 1.5]
        return [sn(x) for x in d], step
    raise ValueError(fmt)


def fmt_sfx(fmt: str, starts: list[float], step: float) -> list[tuple]:
    """(소리, 시각) 목록."""
    import numpy as np
    ding = np.concatenate([tone(523, 0.08), tone(659, 0.08), tone(784, 0.08), tone(1046, 0.2)])
    pop = np.concatenate([tone(1175, 0.05, 0.2), tone(880, 0.05, 0.2), tone(1175, 0.12, 0.2)])
    boing = np.concatenate([tone(988, 0.06), tone(740, 0.12)])
    out = [(boing, 0.0)]
    if fmt in ("classic", "versus"):
        out += [(tone(660, 0.1, 0.2), starts[1] + i * step) for i in range(3)]
        out += [(ding, starts[2]), (pop, starts[3])]
    elif fmt == "split":
        n = int((starts[2] - starts[1]) / 0.18)
        out += [(tone(440 + 110 * (i % 2), 0.05, 0.12, "sine"), starts[1] + i * 0.18) for i in range(n)]  # 콩콩 발소리
        out += [(ding, starts[2]), (pop, starts[3])]
    elif fmt == "result":
        out += [(tone(330 + 30 * (i % 3), 0.06, 0.15), i * 0.09) for i in range(8)]  # 두구두구
        out += [(np.concatenate([tone(f, 0.03, 0.12, "sine") for f in range(1400, 400, -100)]), starts[1])]  # 휙
        out += [(ding, starts[2]), (pop, starts[3])]
    elif fmt == "quick":
        for k in (1, 2, 3):
            out += [(np.concatenate([tone(880, 0.05), tone(1320, 0.08)]), starts[k])]
            out += [(tone(1500, 0.03, 0.1), starts[k] + 1.1 + i * 0.3) for i in range(3)]  # 째깍
        out += [(pop, starts[4])]
    return out


# ---------- 품질 게이트 (BK 11/20 밤) ----------
# "뻔한 것이 없는 것, 아니면 인사이트를 주는 것, 사람들의 여운에 남는 것, 어쩔 때는 한없이 즐거운 것", "그리고 중독성",
# "품질이 떨어지는 문구 그리고 영상과 구도는 안하느니 못해" → 렌더 전에 편집장 채점, 통과선 아래면 다시 짜고, 그래도 아래면
# 그날은 올리지 않고 텔레그램으로 알렸다 → 11/21 BK "기획안을 바꿔야지 스킵하면 안돼": 지적대로 기획안(질문까지)을 고쳐 다시. 결(뻔하지 않음·인사이트·여운·즐거움)은 넷 중 가장 강한 하나만 보면 된다.
GATE_FLOOR, GATE_MIN = 32, 6    # 4칸 × 10점 중 32점(평균 8), 한 칸이라도 6 미만이면 탈락
# BK 11/21 01:31 "아니 기획안을 바꿔야지 스킵하면 안돼": 미달이면 편집장 지적대로 기획안(질문 자체·몽글이 이유·띠)을 고쳐 다시 만든다.
# 같은 소재로 고친 안이 GATE_FRESH_AFTER 번 연속 미달이면 소재를 통째로 바꾼 새 기획. 채점은 최대 GATE_TRIES 번.
GATE_TRIES, GATE_FRESH_AFTER = 12, 2  # 11/22: 다시 짜기 1번 = 안 REPLAN_N 개 → 채점 12번 ≈ 묶음 4개
# 최후: 다 미달이어도 최고안이 GATE_SOFT 점 이상·한 칸도 GATE_SOFT_MIN 미만이 없으면 그 안으로 올리고 알림. 그 아래면 그날만 쉼.
# BK 11/24 07:08 KST 카드 '25점 이상이면 올리기': 밸런스는 25점(11/23·24 이틀 연속 25~27점으로 쉬어 매일 흐름이 끊김). 게임 쇼츠는 28 그대로.
GATE_SOFT, GATE_SOFT_MIN = 25, 5
GATE_SOFT_GAME = 28
BIG_MIN_TEXT = 80                              # classic·split 은 칸이 커진 만큼 이보다 작으면 다른 형식으로
MIN_TEXT = 56                                  # 선택지 글자가 이보다 작아지면 그 형식에는 질문이 너무 길다(구도 탈락)
GATE_SYS = """너는 한국 유튜브 쇼츠 편집장이다. 5락실 채널의 10초짜리 밸런스게임 쇼츠(마스코트 몽글이) 한 편의 기획을 냉정하게 1~10점 채점한다.
채널 기준(BK): 품질이 떨어지는 문구·영상·구도는 안 하느니 못하다. 한 편은 아래 결 중 적어도 하나가 강해야 하고, 중독성이 있어야 한다.
- fresh(뻔하지 않음): 흔한 밸런스 질문(부먹찍먹·민초 류)·뻔한 반응이 아니고, 이 형식으로 보니 새롭다.
- insight(인사이트): 고르는 순간 '나 이런 사람이구나' 하고 알게 되는 포인트가 있다.
- afterglow(여운): 다 보고 나서 친구·가족에게 물어보고 싶은 잔상이 남는다.
- joy(한없이 즐거움): 몽글이 반응·이유가 피식이 아니라 진짜 웃기다.
- addictive(중독성): 댓글을 달고 싶고, 다음 편·다시 보기를 부르는 장치(시리즈·반복 개그·내일 발표·루프)가 산다.
- copy(문구): 제목 띠 두 줄·몽글이 대사가 가볍지 않고 자연스러운 한국어. 낚시·가짜 통계·말장난 남발·막연한 말이면 3점 이하.
  모든 화면 글자를 소리 내어 읽듯 확인한다: 친구한테 실제로 입으로 할 말이 아니면(소설 내레이션 '~다', 비유, 조사·어미 빠짐, 줄여 쓴 말) copy 5점 이하, brief 에 '[코드 문장 점검에 걸림]' 줄이 있으면 copy 3점 이하(BK 11/27 '자막이 문장이 자연스럽지 않아').
  선택지 A·B 는 처음 보는 사람이 설명 없이 한 번에 뜻을 알아야 한다. 줄여 쓰다 뜻이 흐려진 말·어색한 조합(예: '흩어진 다들 다시 부르기', 11/24 BK '뭔 말이야?')이 하나라도 있으면 copy 3점 이하.
  제목 띠 흰 줄과 선택지만 보고 '무슨 일이 생긴 상황인지'를 한 번에 알 수 없으면(장소만 있고 사건이 없음, 예: 11/25 '미용실 거울 앞에서 / 괜찮아요 vs 다시요' — 머리가 망했다는 말이 없음, BK '문장이 명확하지 않아') copy 3점 이하.
- layout(구도): 이 형식의 화면에 질문 길이·내용이 어울리고 첫 1초에 다 읽힌다.
점수 눈금(모든 칸 같은 기준, 11/21 — 눈금이 없어 매번 16~23점에 몰리고 지적이 회차마다 뒤집혔다):
3 이하 = 올리면 채널에 손해(어색·낚시·틀린 말), 5 = 흠은 없지만 밋밋, 7 = 이 채널 평균보다 볼 만함,
8 = 스크롤을 멈추고 끝까지 보게 되는 수준(채널 통과선), 10 = 같은 분야 상위 쇼츠급. 10초 길이·고정 엔딩 같은 형식 자체로는 깎지 않는다.
기획안에서 고칠 수 있는 것은 질문(A·B)·몽글이 이유·꼬리 한 줄·제목 띠뿐이다(화면 틀·공통 엔딩은 고정). 시리즈 예고 같은 지킬 수 없는 약속은 감점.
실제 반응 기준점(11/24 analytics, 이 채널 실제 조회수 — 눈금을 여기에 맞춘다. 11/22~24 편집장 점수가 25~27점에 몰려 3일 연속 쉼):
- 조회 1,000회 이상 = 이 채널 상위 → 질문 결은 8점으로 본다: '월급 2배인데 주 6일 근무 vs 지금 월급에 주 4일 근무'(1,298회),
  '평생 한 가지 음식만 무제한 vs 매일 다른 음식인데 하루 한 끼'(1,124회), '카톡 답장 1분 안에 하는 친구 vs 하루 지나서 길게 답하는 친구'(1,059회).
  공통점: 내 생활에 바로 대입되고, 얻는 것과 잃는 것이 맞바뀌어 사람마다 갈린다. 화려한 반전이 없어도 이 정도면 통과선이다.
- 조회 100회 이하 = 3~5점: '여행 계획은 시간 단위로 꼼꼼히 vs 여행은 발길 닿는 대로 즉흥'(24회, 성격 테스트처럼 답이 정해져 있음).
지적이 회차마다 바뀌지 않게, 위 상위 편 수준이면 감점 이유를 새로 찾지 말고 8점을 준다.
note 에는 가장 약한 점을 고치는 구체적인 지시 한두 문장(질문·이유·꼬리 한 줄·띠 중 무엇을 어떻게 바꿀지)."""
GATE_SCHEMA_PROPS = ("fresh", "insight", "afterglow", "joy", "addictive", "copy", "layout")


def gate_parts(sc: dict) -> list[int]:
    """[결 넷 중 최고, 중독성, 문구, 구도]."""
    def v(k):
        x = sc.get(k, 0)
        return int(x) if isinstance(x, (int, float)) else 0
    return [max(v(k) for k in ("fresh", "insight", "afterglow", "joy")), v("addictive"), v("copy"), v("layout")]


def gate_total(sc: dict) -> tuple[int, bool]:
    """(점수, 통과). 점수 = 결 넷 중 최고 + 중독성 + 문구 + 구도 (40점 만점)."""
    parts = gate_parts(sc)
    return sum(parts), sum(parts) >= GATE_FLOOR and min(parts) >= GATE_MIN


def gate_soft(sc: dict, floor: int | None = None) -> bool:
    """최후 기준: 통과선은 못 넘었지만 올려도 되는 최고안인지 (floor 기본 GATE_SOFT, 한 칸도 GATE_SOFT_MIN 미만 없음)."""
    parts = gate_parts(sc)
    return sum(parts) >= (GATE_SOFT if floor is None else floor) and min(parts) >= GATE_SOFT_MIN


Q_MAX = 16  # 다시 짠 질문의 선택지 글자 수 상한 (공백 포함) — 화면 칸 검사(layout_ok)도 따로 거친다
COMMON_Q = ("부먹", "찍먹", "민초", "짜장", "짬뽕", "물복", "딱복", "깻잎", "탕수육", "피자 끝", "평생 라면", "평생 치킨")
REPLAN_SYS = """너는 5락실 유튜브 쇼츠 '밸런스게임'의 기획자다. 편집장이 통과선 아래로 떨어뜨린 기획안을 다시 짠다 (BK: 스킵 말고 기획안을 바꿔라).
질문(선택지 A·B) 자체부터 고칠 수 있다. 편집장 지적을 하나도 빠짐없이 반영하고, 이전 시도에서 지적된 점을 되풀이하지 않는다.
좋은 밸런스 질문: 둘 다 끌리거나 둘 다 괴로워서 진짜 고민된다, 구체적인 장면이 떠오른다(조건·상황을 붙인다), 고르는 순간 '나 이런 사람이네'가 보인다,
친구·가족에게 물어보고 싶어진다.
모든 안에 반드시 (BK 11/22 '넣어'): ① 상황 조건 하나(예: 출근길, 회의 중, 첫 데이트, 단체사진 찍을 때)를 질문 안에 넣고,
   그 상황을 situation 에 '무슨 일이 생겼는지' 처음 보는 사람이 한 번에 아는 평범한 한 문장(8~30자)으로 쓴다
   (11/25 BK: '미용실 거울 앞에서 괜찮아요 vs 다시요'는 머리가 망했다는 말이 없어 무슨 질문인지 모름 →
   ○ '미용실에서 머리를 잘랐는데 마음에 안 들어요'). 선택지 A·B 는 situation 과 같이 읽어 자연스러워야 하고,
   제목 띠 흰 줄은 이 상황을 14자 이하로 줄인 말이어야 한다(장소만 ✗),
② 고르는 기준이 사람마다 갈리게 한다 — A와 B가 잃는 것이 서로 달라야 한다(예: 시간 vs 체면, 편함 vs 남 눈치, 지금 vs 나중). 둘 다 그냥 불편한 비교는 안 된다. 흔한 질문(부먹찍먹·민초·짜장짬뽕·물복딱복·깻잎 논쟁·피자 끝 빵 류) 금지.
규칙: 선택지 A·B 는 처음 보는 사람이 한 번에 뜻을 아는 평범한 말로(짧게 줄이려다 뜻이 흐려지면 안 됨, 예: '흩어진 다들 다시 부르기' ✗ → '다 같이 다시 찍자고 부르기'). 각각 공백 포함 4~16자 한국어, 길이감 비슷하게, 'A'·'B'·물음표 없이 명사구나 짧은 동사구. 숫자는 일상 단위(5분·3층)만, 통계·퍼센트 금지.
특정 사람·브랜드·게임 이름, 비하·혐오·선정·위험한 행동, 돈 자랑 금지. 초등학생부터 어른까지 볼 수 있게.
몽글이(동글동글한 새싹 요정, 귀엽고 엉뚱함)의 선택과 이유(공백 포함 20자 이하 반말, 막연한 말 말고 엉뚱하고 구체적인 한 줄 — 예 '끝 빵은 피자의 손잡이잖아'),
제목 띠 후보 3개도 같이 낸다(아래 규칙)."""


def clean_q(a, b) -> tuple[str, str] | None:
    a, b = (ko_check.fix(" ".join(str(x or "").split()).strip(" .?!")) for x in (a, b))
    if not a or not b or a == b or max(len(a), len(b)) > Q_MAX or min(len(a), len(b)) < 2:
        return None
    if any(w in a + b for w in BANNED_WHY + ("vs", "VS")):
        return None
    return a, b


REPLAN_N = 3
# 11/27: 다시 짜기(Opus)가 회차·하루 예산을 다 써 채점(Sonnet, 1번 ≈ 1센트)할 돈이 없어 쉬는 일이 없게.
# 다시 짜기는 이 호출 뒤에도 묶음 채점 몫(REPLAN_RESERVE)이 남을 때만, 회차에 JUDGE_RESERVE 가 남을 때만 한다.
REPLAN_NEED, REPLAN_RESERVE, JUDGE_RESERVE = 0.12, 0.05, 1.0


def replan_budget_ok() -> bool:
    """회차 끝까지 매일 채점할 돈(JUDGE_RESERVE)을 남기고도 다시 짜기를 할 수 있나."""
    from . import claude_jobs as cj
    d = cj.today_kst()
    return cj.JOB_CAP["raksil"] - cj.spent(d, "raksil") - REPLAN_NEED >= JUDGE_RESERVE
SITUATION_MAX = 30


def clean_situation(t) -> str:
    """상황 한 문장 (11/25): 비었거나 너무 길거나 금지어면 빈 문자열."""
    t = ko_check.fix(" ".join(str(t or "").split()).strip(" "))
    if len(t) < 4 or len(t) > SITUATION_MAX or any(w in t for w in BANNED_WHY):
        return ""
    return t


def replan(q: dict, sc: dict, history: list[dict], fresh: bool) -> list[tuple[dict, dict | None, dict | None]] | None:
    """편집장 지적(sc.note·점수)과 지난 시도로 기획안을 새로 짠다 → [(고친 질문, 몽글이 선택, 제목 띠)] 최대 REPLAN_N 개. 실패면 None.
    fresh=False 는 같은 소재를 지적대로 고치기, True 는 소재를 바꾼 새 질문. 질문 id 는 그대로(그날 기록·중복 검사용)."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return None
    try:
        from . import claude_jobs as cj
        mode = ("[새 기획] 지금 소재로는 더 고쳐도 안 된다. 소재를 완전히 바꾼 새 밸런스 질문을 만든다. 아래 지난 시도들과 소재·말투가 겹치면 안 된다."
                if fresh else "[고치기] 같은 소재는 살리되 편집장 지적대로 질문(조건·상황을 붙여 고민되게)·몽글이 이유·띠를 고친다.")
        past = "\n".join(f"- {h['a']} vs {h['b']} / 띠 '{h.get('band', '')}' / 이유 '{h.get('why', '')}' / 꼬리 '{h.get('tail', '')}'"
                         f" → {h['score']}/40, 지적: {h['note']}"
                         for h in history[-5:])
        recent = recent_bands()
        user = (f"{mode}\n\n지금 기획: A '{q['a']}' vs B '{q['b']}'\n편집장 점수: "
                + json.dumps({k: sc.get(k) for k in GATE_SCHEMA_PROPS}, ensure_ascii=False)
                + f"\n편집장 지적: {sc.get('note', '')}\n\n지난 시도(되풀이 금지):\n{past}\n\n"
                + (f"직전 3편 제목 띠(같은 말·같은 틀 금지): {' / '.join(recent)}\n" if recent else "")
                + mongle_memory())
        bands = cj.arr(cj.obj({"top": cj.S, "accent": cj.S, "click": {"type": "integer"}}))
        # 11/22: Sonnet·1600 토큰으로 8번 고쳐도 최고 21~25/40 → 다시 짜기는 Opus, 생각할 자리도 넉넉히(잘리면 다시 짜기 실패)
        # 11/22 (BK '짜는 방식 바꾸기'): 하나씩 고치면 편집장이 매번 다른 데를 지적해 25~26점에서 맴돈다
        # → 한 번에 서로 다른 안 REPLAN_N 개를 내고 모두 채점해 가장 나은 안을 다음 바탕으로
        user += f"\n\n서로 확실히 다른 안 {REPLAN_N}개를 plans 에 낸다(질문 소재·각도가 서로 달라야 한다)."
        plan_schema = cj.obj({"a": cj.S, "b": cj.S, "situation": cj.S, "pick": {"type": "string", "enum": ["a", "b"]}, "why": cj.S,
                              "tail": cj.S, "bands": bands})
        if not replan_budget_ok():
            raise cj.BudgetError(f"회차 남은 돈이 채점 몫 {JUDGE_RESERVE}달러뿐이라 다시 짜기 안 함")
        r = cj.ask("raksil", REPLAN_SYS + TAIL_SYS + BAND_SYS + COPY_SYS, user.strip(), model=cj.OPUS, effort="medium", max_tokens=16000,
                   need=REPLAN_NEED, reserve=REPLAN_RESERVE, schema=cj.obj({"plans": cj.arr(plan_schema)}))
    except Exception as e:
        print(f"기획안 다시 짜기 실패: {e}", file=sys.stderr)
        return None
    out, seen = [], set()
    for p in (r.get("plans") or [] if isinstance(r, dict) else [])[:REPLAN_N]:
        ab = clean_q(p.get("a"), p.get("b")) if isinstance(p, dict) else None
        if not ab or ab in seen or (fresh and any(w in ab[0] + ab[1] for w in COMMON_Q)):
            continue
        seen.add(ab)
        sit = clean_situation(p.get("situation"))
        out.append(({**q, "a": ab[0], "b": ab[1], "rewritten": True, **({"situation": sit} if sit else {})}, clean_pick(p),
                    best_band(p.get("bands"), recent_bands())))
    return out or None


def judge(kind: str, brief: str) -> dict | None:
    """편집장 채점. 키가 없거나 실패면 None(→ 코드 검사만으로 진행)."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return None
    try:
        from . import claude_jobs as cj
        props = {k: cj.I for k in GATE_SCHEMA_PROPS}
        props["note"] = cj.S
        r = cj.ask("raksil", GATE_SYS, f"[{kind}]\n{brief}", model=cj.SONNET, effort="medium", max_tokens=3000, need=0.02,
                   schema=cj.obj(props))
    except Exception as e:
        if type(e).__name__ == "BudgetError":  # 11/22: 예산 소진인데 채점 없이 올라감 → 채점 못 하면 안 올린다
            print(f"품질 채점 막힘(예산): {e}", file=sys.stderr)
            return {"blocked": str(e)}
        print(f"품질 채점 실패(코드 검사만): {e}", file=sys.stderr)
        return None
    return r if isinstance(r, dict) else None


def text_size(text: str, w: int, h: int, start: int) -> int:
    """그 칸에 들어갈 때의 글자 크기 (fit 과 같은 계산)."""
    from PIL import Image, ImageDraw
    return fit(ImageDraw.Draw(Image.new("RGB", (8, 8))), no_middot(text), w, h, start)[2]


def layout_ok(fmt: str, qs3: list[dict]) -> bool:
    """구도 검사: 그 형식의 칸에서 선택지 글자가 MIN_TEXT 이상으로 들어가는지."""
    boxes = {"classic": (766, 260, PANEL_TEXT), "split": (458, 440, 120), "result": (420, 315, 88), "quick": (420, 320, 86),
             "versus": (620, 170, 84)}
    w, h, st = boxes[fmt]
    least = BIG_MIN_TEXT if fmt in ("classic", "split") else MIN_TEXT  # 11/21 큰 칸 형식은 첫 화면 글자가 커야 의미가 있다
    for q in (qs3 if fmt == "quick" else qs3[:1]):
        for side in ("a", "b"):
            if text_size(q[side], w, h, st) < least:
                return False
    return True


def brief_of(fmt: str, q: dict, band: dict | None, pick: dict | None, lines: list[str], qs3: list[dict] | None = None,
             yq: dict | None = None, prev: dict | None = None) -> str:
    desc = {"split": "화면 좌우 분할, 몽글이가 양쪽 기웃 → 한쪽으로 뛰어가 이유 한 줄 → '너는 어느 쪽?'",
            "quick": "그날 질문 3개를 2초씩 + 줄어드는 시간 막대 → '몇 개 A야? 댓글로 AAB 처럼'",
            "versus": "몽글이가 먼저 골라 뒤집어 둔 카드 → 3·2·1 → 카드 뒤집기(이유 한 줄) → '같으면 댓글에 찌찌뽕'",
            "result": "전광판에 어제 질문 결과(실제 20표 이상만 %, 아니면 몽글이 선택) → 오늘 질문 → '결과는 내일 발표'",
            "classic": "위아래 A/B 칸 + 몽글이 고민 → 3·2·1 → 반전(몽글이 선택·이유) → 'B를 고른 나:' 반응 컷"}[fmt]
    out = [f"형식: {FORMAT_NAMES[fmt]} — {desc}",
           f"제목 띠: 흰 줄 '{(band or {}).get('top', '')}' / 노란 줄 '{(band or {}).get('accent', '')}'"]
    if q.get("situation"):
        out.append(f"상황(게시물 글·설명란에 쓰임): '{q['situation']}'")
    for i, x in enumerate(qs3 if fmt == "quick" and qs3 else [q]):
        out.append(f"질문{i + 1 if fmt == 'quick' else ''}: A '{x['a']}' vs B '{x['b']}'")
    if pick:
        out.append(f"몽글이의 선택: {pick['pick'].upper()} — 이유 '{pick['why']}'")
    if fmt == "result" and yq:  # 11/28: 편집장이 어제 질문을 몰라 '어제 A' 이유를 오늘 라면 질문으로 지어냄
        out.append(f"전광판 어제 질문: A '{yq['a']}' vs B '{yq['b']}'")
        pp = (prev or {}).get("pick") or {}
        if pp.get("pick") in ("a", "b"):
            out.append(f"전광판 어제 몽글이 선택(기록 그대로, 못 바꿈): {pp['pick'].upper()} — 이유 '{pp.get('why', '')}'")
        out.append("오늘 질문은 '결과는 내일 발표' 형식이라 몽글이 선택·이유를 일부러 안 보여 준다(형식 고정, 감점·지적 대상 아님)")
    if fmt == "split":
        out.append(f"꼬리 한 줄(마지막 컷 글자+음성): '{(pick or {}).get('tail', '')}'" if (pick or {}).get("tail")
                   else "꼬리 한 줄: 없음(마지막 컷은 '댓글로 A? B?')")
    # 음성용 '에이'·'비' 는 화면 글자로는 A·B (11/21 채점에서 '비!'를 오타로 감점)
    shown = [x.replace("는 에이!", "는 A!").replace("는 비!", "는 B!").replace("가 에이!", "가 A!").replace("가 비!", "가 B!") for x in lines]
    out.append("대사(화면 자막 기준): " + " / ".join(x for x in shown if x))
    texts = [(band or {}).get("top", ""), (band or {}).get("accent", ""), q.get("situation", ""), q.get("a", ""), q.get("b", ""),
             (pick or {}).get("why", ""), (pick or {}).get("tail", "")]
    bad = plan_issues(texts)
    if bad:  # BK 11/27 문장 점검: 코드가 확실히 잡은 어색한 줄 → 편집장 copy 3점 이하
        out.append("[코드 문장 점검에 걸림] " + " / ".join(bad))
    if fmt == "quick" and qs3 and len(qs3) > 1:
        out.append("질문2·3: 그날 사이트 질문으로 고정(이번 기획에서 못 바꿈) — 감점·지적하지 말 것")
    out.append("고정 장치(채점·지적 대상 아님): 형식 틀 대사('바로 골라!', '너라면?', '너는 어느 쪽?' 등), "
               "공통 엔딩(몽글이 손 흔들기, '매일 새 게임과 새 질문'), 설명란 '댓글로 A / B 남기면 다음 결과편에 같이 센다'(실제로 셈)")
    return "\n".join(out)


def day_fix(day: dt.date, path: pathlib.Path | None = None) -> dict | None:
    try:
        f = json.loads((path or FIX).read_text(encoding="utf-8")).get(day.isoformat())
    except (OSError, ValueError):
        return None
    if not isinstance(f, dict) or not clean_q(f.get("a"), f.get("b")) or f.get("format") not in FORMAT_NAMES:
        return None
    return f


# ---------- 만들기 ----------
def render(day: dt.date, out_dir: pathlib.Path = OUT) -> dict | None:
    import numpy as np
    qs = load_questions()
    extra = os.environ.get("RAKSIL_QID", "").strip()  # 추가 1편: 질문 id 지정 (바로 공개, 날짜 기록과 따로)
    q = next((x for x in qs if x["id"] == extra), None) if extra else pick_question(qs, day, for_shorts=True)
    if q and extra:
        day = dt.date.fromisoformat(q["date"])
    if not q:
        print(f"{day} 질문 없음")
        return None
    yq = pick_question(qs, day - dt.timedelta(days=1), for_shorts=True)
    yday = day - dt.timedelta(days=1)  # 어제 결과 = 사이트 투표 + 어제 쇼츠 댓글 투표 (실제 표만, 합쳐서 20표 이상일 때)
    prev = yesterday_entry(yday)
    site_votes = fetch_votes(yq["id"]) if yq else None
    if yq and prev and prev.get("a") and (prev.get("a"), prev.get("b")) != (yq["a"], yq["b"]):
        # 어제 쇼츠는 다시 짠 질문 → 사이트 질문 표는 다른 질문이라 빼고, 쇼츠 질문 페이지(site_qid, 11/29~) 표 + 댓글 표
        yq, site_votes = {**yq, "a": prev["a"], "b": prev["b"]}, (fetch_votes(prev["site_qid"]) if prev.get("site_qid") else None)
    res = result_of(yq, merge_votes(site_votes, comment_votes(yday, yq)))
    global _THEME, _LAYER
    _THEME = theme_for(day)
    prev = prev if prev and isinstance(prev.get("pick"), dict) and prev["pick"].get("pick") in ("a", "b") and yq else None
    day_qs = sorted((x for x in qs if x.get("date") == day.isoformat()), key=lambda x: (shorts_penalty(x), x["id"]))
    # 품질 게이트 (BK 11/20 밤 "안 하느니 못해" + 11/21 "기획안을 바꿔야지 스킵하면 안돼"):
    # 기획 → 채점 → 미달이면 편집장 지적대로 기획안(질문까지)을 고쳐 다시, 같은 소재가 연속 미달이면 새 소재로. 채점 최대 GATE_TRIES 번.
    # 끝까지 미달이면 최고안이 GATE_SOFT 이상일 때 그 안으로, 그 아래면 그날만 쉰다. 키가 없거나 채점이 안 되면 구도(코드) 검사만.
    tries, best, plan, hist, streak = 0, None, None, [], 0
    # 다시 짜기가 안 될 때(API 실패) 쓸 그날의 다른 질문. 흔한 질문(COMMON_Q)은 어차피 '뻔함'으로 떨어지니 뺀다 (11/21 피자 끝 빵 2번 낭비)
    pool = [] if extra else [x for x in day_qs if x["id"] != q["id"] and not any(w in x["a"] + x["b"] for w in COMMON_Q)]
    qq = q
    no_quick = False  # 3연속은 다시 짜기가 질문1만 바꿀 수 있어(질문2·3·틀 대사는 그날 고정) 한 번 미달이면 다른 형식으로 (11/22 8번 21점)
    fix = None if extra else day_fix(day)
    if fix:  # BK 가 정한 문구로 고친 편: 질문·상황·띠·선택·형식 그대로, 채점·다시 짜기 없이
        a, b = clean_q(fix["a"], fix["b"])
        qq = {**q, "a": a, "b": b, "rewritten": True, **({"situation": clean_situation(fix.get("situation"))} if fix.get("situation") else {})}
        pick, band, fmt = (None if res else clean_pick(fix.get("pick"))), clean_band(fix.get("band")), fix["format"]
        today3 = [qq] + [x for x in day_qs if x["id"] != q["id"]][:2]
        plan = (qq, today3, pick, band, fmt, fmt_script(fmt, qq, res, pick, prev), {"fixed": fix.get("why", "BK 문구 고침")})
        print(f"BK 고친 편: {qq.get('situation', '')} / {a} vs {b} ({fmt})")
    else:
        pick, band = mongle_plan(qq)
    blocked = ""
    queue, batch = [], []  # 다시 짜기가 한 번에 낸 안들(채점 대기), 이번 묶음 채점 결과
    for _ in range(GATE_TRIES * 2):  # 구도 탈락(채점 없이 다시 짜기)까지 포함한 안전 상한
        if tries >= GATE_TRIES or plan:
            break
        today3 = [qq] + [x for x in day_qs if x["id"] != qq["id"]][:2]
        pick = None if res else pick
        band = band or bank_band(day, recent_bands())  # 제목 띠: Claude 후보 중 클릭 점수 1등, 없으면 문구 은행
        # 형식 돌리기 (BK 11/20): 오늘 차례 형식 → 조건(+구도) 안 되면 다음, 직전 3편 형식은 건너뜀
        ok = {"classic": True, "split": True, "versus": bool(pick), "quick": len(today3) >= 3 and not no_quick,
              "result": bool(yq and (res or prev))}
        ok = {f: v and layout_ok(f, today3 if f == "quick" else [qq]) for f, v in ok.items()}
        sc = None
        if any(ok.values()):
            fmt = choose_format(day, ok, recent_formats())
            if fmt in ("quick", "result"):
                pick = None  # 화면에 몽글이 선택이 안 나오는 형식 → 기억에도 안 남김
            lines = fmt_script(fmt, qq, res, pick, prev)
            cand = (qq, today3, pick, band, fmt, lines)
            sc = judge("5락실 밸런스 쇼츠", brief_of(fmt, qq, band, pick, lines, today3, yq, prev))
            if sc and sc.get("blocked"):
                blocked = sc["blocked"]
                break
            if sc is None:  # 채점 불가 → 구도 검사 통과한 것으로 진행
                plan = cand
                break
            tries += 1
            total, passed = gate_total(sc)
            print(f"품질 채점 {tries}: {qq['a']} vs {qq['b']} {total}/40 {'통과' if passed else '미달'} — {sc.get('note', '')}")
            if not best or total > best[0]:
                best = (total, sc, cand)
            if passed:
                plan = cand + (sc,)
                break
            no_quick = no_quick or fmt == "quick"
        else:  # 어느 형식 칸에도 글자가 안 들어감 → 짧게 다시 짜기
            total = 0
            sc = {"layout": 1, "note": "선택지가 길어 화면 칸에 안 들어간다. 선택지를 각 10자 안팎으로 짧고 또렷하게."}
        hist.append({"a": qq["a"], "b": qq["b"], "band": f"{(band or {}).get('top', '')} / {(band or {}).get('accent', '')}",
                     "why": (pick or {}).get("why", ""), "tail": (pick or {}).get("tail", ""), "score": total, "note": str(sc.get("note", ""))[:300]})
        batch.append((total, qq, sc))
        if queue:  # 한 번에 짠 여러 안 중 아직 채점 안 한 안부터 (BK 11/22 '짜는 방식 바꾸기')
            qq, pick, band = queue.pop(0)
            print(f"같이 짠 다른 안: {qq['a']} vs {qq['b']}")
            continue
        streak += 1
        fresh = streak >= GATE_FRESH_AFTER
        _, base_q, base_sc = max(batch, key=lambda t: t[0])  # 이번 묶음의 최고안을 바탕으로 다시 짠다
        batch = []
        nxt = replan(base_q, base_sc, hist, fresh)
        nxt = nxt if isinstance(nxt, list) else [nxt] if nxt else []
        if nxt:
            (qq, pick, band), queue = nxt[0], nxt[1:]
            streak = 0 if fresh else streak
            print(f"기획안 {'새 소재로' if fresh else '고쳐서'} 다시 ({len(nxt)}안): " + " / ".join(f"{c[0]['a']} vs {c[0]['b']}" for c in nxt))
        elif pool:  # 다시 짜기 실패 → 그날의 다른 질문
            qq, streak = pool.pop(0), 0
            pick, band = mongle_plan(qq)
        else:
            pick, band = mongle_plan(qq, str(sc.get("note", ""))[:300])
    if not plan and best and gate_soft(best[1]):  # 최후: 통과선 아래지만 올릴 만한 최고안 → 올리고 알림
        plan = best[2] + ({**best[1], "soft": True},)
        print(f"통과선 아래 최고안으로 진행: {best[0]}/40")
    if not plan and blocked:
        why = f"채점 예산이 막혀 채점 없이 올리지 않음 — {blocked}"
    if not plan:
        why = why if blocked else (f"{tries}번 다시 짜도 최고 {best[0]}/40점 < 최후 기준 {GATE_SOFT} — {best[1].get('note', '')}" if best
               else "어느 기획안도 형식 칸에 글자가 들어가지 않음(구도)")
        stem_key = q["id"] if extra else day.isoformat()
        meta = {"date": day.isoformat(), "qid": q["id"], "key": stem_key, "skip": why, **({"budget": True} if blocked else {}),
                "scores": best[1] if best else None, "title": "", "file": ""}
        print(f"품질 게이트 미통과 → 오늘 밸런스 쇼츠 쉼: {why}")
        return meta
    q, today3, pick, band, fmt, lines = plan[:6]
    gate = plan[6] if len(plan) > 6 else None
    caps = {"classic": [VOICE_CAP[0], 0, VOICE_CAP[1]], "split": [VOICE_CAP[0], 0, VOICE_CAP[1], TAIL_CAP],
            "versus": [2.4, 0, VOICE_CAP[1], 0], "result": [3.4, 0, VOICE_CAP[0], 0], "quick": [1.6, 0, 0, 0, 0]}[fmt]  # 11/28 result 첫 줄에 어제 이유
    clips, voiced = tts(lines, caps=caps, speed=1.15)

    # 2026-11-20 1안: 엔딩 빼고 약 10초. BGM 이 있으면 장면 전환·3,2,1 을 박자에 맞춘다 (docs/BGM.md)
    from . import bgm
    tr = bgm.pick("balance", day)
    durs, step = fmt_durations(fmt, clips, tr)
    total = sum(durs)
    starts = [sum(durs[:i]) for i in range(len(durs))]

    audio = np.zeros(int(SR * total) + SR, dtype=np.float32)
    for c, s0 in zip(clips, starts):
        place(audio, c * 0.95, s0 + 0.12)
    for c, at in fmt_sfx(fmt, starts, step):
        place(audio, c, at)
    if not tr:  # BGM 이 없을 때만 합성 베이스
        bass = [110, 110, 147, 131]
        t = 0.0
        while t < total:
            place(audio, tone(bass[int(t * 2) % 4], 0.45, 0.07), t)
            t += 0.5
    audio = np.clip(audio, -1, 1)[: int(SR * total)]

    out_dir.mkdir(parents=True, exist_ok=True)
    stem = f"{day.isoformat()}-balance" + (f"-{q['id'][-1]}" if extra else "")
    wav = out_dir / f"{stem}.wav"
    mp4 = out_dir / f"{stem}.mp4"
    import wave
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((audio * 32767).astype("<i2").tobytes())

    _LAYER = False
    under = background()  # 화면 전체 배경 (오늘 테마)
    _LAYER = True  # 이 아래 장면 카드는 투명 바탕에 그려 안전 구역으로 옮긴다 (11/22 홈 피드 잘림)
    mg = Mongle(day)
    ctx = {"q": q, "res": res, "pick": pick, "mg": mg, "step": step}
    if fmt == "classic":
        base_q, base_r = question_card(q, band), twist_card(res, q, pick, band)
        side, mood = react_side(res, pick, day)
        react = ({"a": res["a"], "b": res["b"]} if res else q, side, mood)
        frame = lambda t: balance_frame(t, starts, base_q, base_r, res, mg, step, react)  # noqa: E731
    elif fmt == "split":
        ctx["base"] = split_card(q, band)
        frame = lambda t: split_frame(t, starts, ctx)  # noqa: E731
    elif fmt == "versus":
        ctx["base"] = versus_card(q, band)
        frame = lambda t: versus_frame(t, starts, ctx)  # noqa: E731
    elif fmt == "result":
        ctx["board"], ctx["today"] = board_card(yq, res, prev and prev["pick"], band), today_card(q, band)
        frame = lambda t: result_frame(t, starts, ctx)  # noqa: E731
    else:
        ctx["title"], ctx["cards"] = quick_title(), [quick_card(x, i, band) for i, x in enumerate(today3)]
        ctx["plains"] = [quick_card(x, i, band, True) for i, x in enumerate(today3)]
        frame = lambda t: quick_frame(t, starts, ctx)  # noqa: E731
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset", "medium",
                           "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest",
                           "-movflags", "+faststart", str(mp4)], stdin=subprocess.PIPE)
    try:
        for i in range(int(total * FPS)):
            ff.stdin.write(to_safe(frame(i / FPS), under).convert("RGB").tobytes())
    finally:
        _LAYER = False
    ff.stdin.close()
    if ff.wait() != 0:
        raise RuntimeError("ffmpeg 실패")
    wav.unlink()
    from .raksil_ending import REASON_BALANCE, append as add_ending  # 2026-11-20 BK: 몽글이 구독·좋아요 엔딩
    total += add_ending(mp4, day, REASON_BALANCE)  # 11/22: 이유 = 올라오는 시각
    bgm.mix(mp4, tr)
    if q.get("rewritten") and fmt != "quick":  # 11/29: 다시 짠 질문도 사이트에 같은 질문 투표 페이지 (3연속은 질문 3개라 첫 화면)
        q = {**q, "site_id": site_id_for(day)}
    meta = {"date": day.isoformat(), "qid": q["id"], "a": q["a"], "b": q["b"], "bgm": tr["slug"] if tr else None, "file": str(mp4), "title": title_of(q, band, fmt), "band": band,
            "description": description_of(q, res, voiced, pick, today3 if fmt == "quick" else None), "pick": pick, "format": fmt, "gate": gate, "rewritten": bool(q.get("rewritten")), "situation": q.get("situation", ""), "voiced": voiced, "result": res, "key": q["id"] if extra else day.isoformat(), "seconds": round(total, 1),
            **({"site_id": q["site_id"]} if q.get("site_id") else {}),
            **({"replace": fix["replace"]} if fix and fix.get("replace") else {})}
    (out_dir / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=1))
    return meta


# ---------- 올리기 ----------
PUBLISH_HOUR = 17  # KST, BK 2026-11-13: 매일 오후 5시 공개


def publish_time(meta: dict, now: dt.datetime) -> dt.datetime | None:
    """그날 17:00 KST 전이면 그 시각 예약, 지났으면 None(바로 공개)."""
    at = dt.datetime.combine(dt.date.fromisoformat(meta["date"]), dt.time(meta.get("hour", PUBLISH_HOUR)), KST)
    return at if now < at - dt.timedelta(minutes=2) else None


def video_body(meta: dict, publish_at: dt.datetime | None = None) -> dict:
    status = {"privacyStatus": "public"} if publish_at is None else {
        "privacyStatus": "private",  # publishAt 은 private 일 때만
        "publishAt": publish_at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    return {
        "snippet": {"title": meta["title"], "description": meta["description"], "tags": meta.get("tags", TAGS),
                    "categoryId": meta.get("category", "24"), "defaultLanguage": "ko", "defaultAudioLanguage": "ko"},
        "status": {**status, "selfDeclaredMadeForKids": False,
                   "containsSyntheticMedia": bool(meta.get("voiced") or meta.get("synthetic")), "embeddable": True},
    }


def upload_meta(meta: dict) -> int:
    from .youtube import access_token, summary, upload
    log = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    key = meta.get("key", meta["date"])
    if key in log or any(v.get("qid") == meta["qid"] and not v.get("skipped") for v in log.values()):  # 쉰 기록은 같은 질문 재도전을 막지 않음
        summary(f"{key} 이미 올림")
        return 0
    if meta.get("skip"):  # 품질 게이트 미통과 → 그날은 쉬고 BK 에게 알림, 예비 실행이 또 만들지 않게 기록
        msg = (f"⏸ 5락실 {meta.get('kind', '밸런스')} 쇼츠 {key} 는 채점할 예산이 없어 쉬었어요(점수 때문이 아님). 예비 실행·다음 실행이 다시 시도해요.\n{meta['skip']}"
               if meta.get("budget") else
               f"⏸ 5락실 {meta.get('kind', '밸런스')} 쇼츠 {key} 는 기획안을 여러 번 다시 짜도 최후 기준 아래라 쉬었어요.\n{meta['skip']}")
        summary(msg)
        bk_notify(meta, msg)
        # 게임·예산으로 쉰 날은 기록하지 않음 → 예비 실행·다음 차례가 다시 시도 (11/27: 예산 쉼이 기록돼 그날 다시 못 만듦)
        if meta.get("kind") != "게임" and not meta.get("budget"):
            log[key] = {"skipped": True, "qid": meta["qid"], "format": "skip", "reason": meta["skip"][:300]}
            LOG.parent.mkdir(parents=True, exist_ok=True)
            LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
        return 0
    if os.environ.get("RAKSIL_YT_ENABLED", "").lower() != "true":
        summary(f"dry-run (RAKSIL_YT_ENABLED 꺼짐): {meta['title']}")
        return 0
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        summary("5락실 유튜브 비밀값이 없어 업로드하지 않음 (docs/RAKSIL_YOUTUBE.md)")
        return 1
    tok = access_token(os.environ["YT_CLIENT_ID"], os.environ["YT_CLIENT_SECRET"], os.environ["RAKSIL_YT_REFRESH_TOKEN"])
    sched = meta.get("schedule", meta.get("key", meta["date"]) == meta["date"])
    at = publish_time(meta, dt.datetime.now(KST)) if sched else None
    body = video_body(meta, at)
    r = upload(tok, body, pathlib.Path(meta["file"]))
    from .yt_english import after_upload  # 영어 제목·설명 (BK 11/29, 실패해도 업로드는 그대로)
    after_upload(tok, r["id"], body["snippet"], "raksil")
    log[key] = {"id": r["id"], "qid": meta["qid"], "title": meta["title"],
                "a": meta.get("a", ""), "b": meta.get("b", ""), "pick": meta.get("pick"),
                "format": meta.get("format", "classic")}  # 몽글이 기억 (mongle_memory)
    if isinstance(meta.get("band"), dict):  # 11/26: 제목에 띠가 안 들어가는 편도 있어 띠 겹침 검사는 이 칸을 읽음 (recent_bands)
        log[key]["band"] = {k: meta["band"].get(k, "") for k in ("top", "accent")}
    if isinstance(meta.get("gate"), dict):  # BK 12/13: 편집장 지적을 기록 → 다음 기획(gate_lessons)이 읽음
        log[key]["gate"] = {"score": gate_total(meta["gate"])[0], "soft": bool(meta["gate"].get("soft")),
                            "note": str(meta["gate"].get("note", ""))[:400]}
    if meta.get("kling"):  # Kling 게임 쇼츠: 직전 3편 클립 겹침 금지 (raksil_kling.recent_ids)
        log[key]["kling"] = meta["kling"]
    if meta.get("site_id"):  # 11/29: 쇼츠 질문 사이트 투표 페이지 (다음 날 결과·첫 댓글 링크가 이 id 를 씀)
        log[key]["site_qid"] = meta["site_id"]
        add_site_question(meta)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    when = f"{at:%H:%M} 공개 예약" if at else "바로 공개"
    if meta.get("replace"):  # 11/25 BK 고친 편: 예약돼 있던 옛 편은 비공개로(예약 취소)
        hide_old(tok, meta["replace"], log, key)
    summary(f"5락실 쇼츠 업로드 ({when}): https://youtu.be/{r['id']} ({meta['title']})")
    try:  # 쇼츠 '관련 동영상' = 최근 토요일 주간 롱폼 (API 로 못 정함 → BK 가 스튜디오에서, BK 11/23)
        from .yt_extras import latest, related_line
        from .yt_extras import pin_line
        rel = related_line(*latest(pathlib.Path("data/youtube/raksil_longform.json")))
        vu = vote_url({**meta, "id": meta.get("qid", "")}) if meta.get("a") and meta.get("format") != "quick" else None
        pin = ("A / B 중 너는? 댓글로 남기면 내일 쇼츠 결과에 같이 세요 🙌" if meta.get("a") else "직접 해 보면 더 재밌어요 🎮") \
            + (f"\n실시간 투표 결과: {vu}" if vu else f"\n설치 없이 바로: {SITE}")
        bk_notify(meta, f"🎮 5락실 쇼츠 {key} 업로드: https://youtu.be/{r['id']}{rel}{pin_line(pin)}")
    except Exception as e:  # noqa: BLE001
        print(f"관련 동영상 알림 실패: {e}", file=sys.stderr)
    if at:  # 게시물 '먼저 보기' 글, 댓글로 A/B (BK 11/23 '구독할 이유'): 텔레그램으로 → BK 붙여넣기
        from . import community_posts
        sent = community_posts.raksil(meta, at)
        if sent is not None:
            summary("📣 게시물 먼저 보기 글 " + ("텔레그램 전송" if sent else "전송 실패"))
    if isinstance(meta.get("gate"), dict) and meta["gate"].get("soft"):  # 최후 기준으로 올린 편 → BK 가 알 수 있게
        msg = (f"⚠️ 5락실 {meta.get('kind', '밸런스')} 쇼츠 {key}: 기획안을 여러 번 다시 짜도 통과선({GATE_FLOOR}/40)을 못 넘어 "
               f"최고안({gate_total(meta['gate'])[0]}/40)으로 올렸어요. 지적: {meta['gate'].get('note', '')[:200]}\nhttps://youtu.be/{r['id']}")
        summary(msg)
        bk_notify(meta, msg)
    return 0


def hide_old(tok: str, vid: str, log: dict, key: str) -> bool:
    """옛 편을 비공개로 돌린다(예약 공개 취소). 지우지 않는다 — 되돌리려면 스튜디오에서 공개로."""
    from .youtube import VIDEOS_URL, api, get_video, summary
    try:
        st = get_video(tok, vid)["status"]
        keep = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids",
                                   "containsSyntheticMedia") if k in st}
        api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {**keep, "privacyStatus": "private"}})
        ok = get_video(tok, vid)["status"].get("privacyStatus") == "private" and not get_video(tok, vid)["status"].get("publishAt")
    except Exception as e:  # noqa: BLE001
        detail = e.read().decode("utf-8", "replace")[:300] if hasattr(e, "read") else str(e)
        print(f"옛 편 비공개 실패: {detail}", file=sys.stderr)
        ok = False
    msg = (f"옛 편 https://youtu.be/{vid} 비공개로 돌림(예약 취소)" if ok
           else f"⚠️ 옛 편 https://youtu.be/{vid} 비공개 실패 → 스튜디오에서 삭제/비공개 필요: https://studio.youtube.com/video/{vid}/edit")
    summary(msg)
    for v in log.values():
        if isinstance(v, dict) and v.get("id") == vid:
            v["hidden"] = (v.get("hidden", "") + " / " if v.get("hidden") else "") + ("API 로 비공개" if ok else "비공개 실패")
    if not ok:
        try:
            from .claude_jobs import notify
            notify(msg)
        except Exception as e:  # noqa: BLE001
            print(f"텔레그램 알림 실패: {e}", file=sys.stderr)
    return ok


def retitle(vid: str, title: str, log_path: pathlib.Path | None = None) -> int:
    """올린 영상의 제목만 바꾼다 (BK 11/26 '수정해' — 지우지 않고 제목만). 설명·태그·카테고리는 그대로 두고 기록의 제목도 고친다.
    11/27 (BK '네' — 삼촌 기름 편 설명란 첫 줄 '~느냐'): 환경변수 DESC_FIRST 가 있으면 설명란 첫 줄만 그 문장으로 바꾼다.
    제목을 비우면 제목은 그대로 둔다."""
    from .youtube import VIDEOS_URL, access_token, api, summary
    title = " ".join(title.split())
    first = " ".join(os.environ.get("DESC_FIRST", "").split())
    if not vid or not (title or first) or len(title) > 100 or any(c in title + first for c in "<>"):
        print(f"영상 id 없음, 제목·설명 첫 줄 둘 다 비었음, 100자 넘음 또는 꺾쇠 포함: {title!r} {first!r}", file=sys.stderr)
        return 1
    # 11/26 삼촌 기름 편도 같은 길로 (BK '제목이 이상하지 않나?'): CHANNEL=삼촌 이면 삼촌 토큰·기록(uploaded.json, video_id 칸)
    uncle = os.environ.get("CHANNEL", "5락실") == "삼촌"
    tok = access_token(os.environ["YT_CLIENT_ID"], os.environ["YT_CLIENT_SECRET"],
                       os.environ["YT_REFRESH_TOKEN" if uncle else "RAKSIL_YT_REFRESH_TOKEN"])
    if uncle and log_path is None:
        from .youtube import LOG as UNCLE_LOG
        log_path = UNCLE_LOG
    sn = ((api(tok, "GET", f"{VIDEOS_URL}?part=snippet&id={vid}").get("items") or [{}])[0]).get("snippet")
    if not sn:
        print(f"영상 {vid} 를 이 채널에서 못 찾음", file=sys.stderr)
        return 1
    old = sn.get("title", "")
    title = title or old
    keep = {k: sn[k] for k in ("description", "tags", "categoryId", "defaultLanguage", "defaultAudioLanguage") if k in sn}
    old_first = (keep.get("description") or "").split("\n", 1)[0]
    if first:
        keep["description"] = first + ("\n" + keep["description"].split("\n", 1)[1] if "\n" in keep.get("description", "") else "")
    api(tok, "PUT", f"{VIDEOS_URL}?part=snippet", {"id": vid, "snippet": {**keep, "title": title}})
    p = log_path or LOG
    try:
        log = json.loads(p.read_text(encoding="utf-8"))
        for v in log.values():
            if isinstance(v, dict) and vid in (v.get("id"), v.get("video_id")):
                if title != old:
                    v["title"], v["title_old"] = title, old
                if first:
                    v["desc_first"], v["desc_first_old"] = first, old_first
        p.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    except (OSError, ValueError):
        pass
    summary(f"제목 바꿈 https://youtu.be/{vid}\n전: {old}\n후: {title}"
            + (f"\n설명란 첫 줄 전: {old_first}\n후: {first}" if first else ""))
    return 0


def main(argv: list[str]) -> int:
    cmd = argv[1] if len(argv) > 1 else "render"
    if cmd == "retitle":
        return retitle(argv[2], argv[3] if len(argv) > 3 else "")
    day = dt.date.fromisoformat(argv[2]) if len(argv) > 2 else dt.datetime.now(KST).date()
    if cmd == "upload" and not os.environ.get("RAKSIL_QID", "").strip():
        try:  # 16:47 예비 실행: 이미 올렸거나 품질 게이트로 쉰 날이면 다시 기획·채점하지 않는다
            if day.isoformat() in json.loads(LOG.read_text(encoding="utf-8")):
                print(f"{day} 이미 처리됨")
                return 0
        except (OSError, ValueError):
            pass
    meta = render(day)
    if not meta:
        return 0
    return upload_meta(meta) if cmd == "upload" else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

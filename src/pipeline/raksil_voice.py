"""5락실 게임 해설 음성 (BK 2026-12-05 '오락실 게임 녹화해서 진행에 대하여 생생하게 음성을 입혀서 롱폼과 쇼츠').

실제 봇 녹화(scripts/game_rec.js) + 0.5초마다 읽은 진행 기록(info.json timeline: 점수·레벨·별 등)
→ 사건(레벨 업·아이템·아슬아슬·게임 끝·점수 고비) 뽑기 → 해설 대본(시각별 한 줄씩) → Supertonic 음성(무료, BK 카드 12/5)
→ 쇼츠(9:16, 자막+끝 카드)와 주간 롱폼(raksil_longform 이 라운드마다 부름)에 입힌다.

- 대본: Claude(Sonnet)가 장면 사진 몇 장 + 사건 목록을 보고 '이 게임이 왜 재밌는지' 위트 있는 분석 해설로 쓴다(BK 12/5, 중계 아님).
  편당 약 2~3센트, claude_jobs 작업 'raksilvoice' 상한. 키가 없거나 실패·검사 탈락이면 해설 없이(롱폼은 BGM만, 쇼츠는 안 만듦).
- 발음(BK 12/5 '대본대로, 뭉개지 말고'): 숫자는 한글 읽기로 바꿔 읽히고(speakable), 속도 고정, 줄마다 받아쓰기(faster-whisper)로
  대본과 비교해 다르면 그 줄을 뺀다.
- 숫자는 진행 기록에 있는 실제 값만 말한다(check_script 가 기록에 없는 숫자가 든 줄을 뺀다).
- 말투: 입말 '~요'(docs/SHORTS_BANK.md 0장), 짧게. 욕·과장 효과·남 비하 없음. 판매·제휴 문구 없음.
- 음성은 AI(Supertonic) → 설명란에 'AI 음성 해설' 표시(docs/RAKSIL_YOUTUBE.md).
- BK 12/14 '쇼츠를 BK 음성으로'(일레븐랩스 Starter 결제, 목소리 복제 이름 'BK'): config tts=elevenlabs 또는 RAKSIL_TTS=elevenlabs 면
  BK 복제 목소리(ELEVENLABS_API_KEY, 비밀값)로 읽고, 대본은 '만든 사람이 자기 게임을 보며 반응하는 이야기형'(SYSTEM_MAKER).
  키가 없거나 이번 달 크레딧이 모자라면 다른 목소리로 바꾸지 않고 그날은 쉰다(목소리가 섞이면 안 됨). 유튜브 '합성 콘텐츠' 표시는 켠다.

실행: PYTHONPATH=src python -m pipeline.raksil_voice short <녹화폴더> <slug> [출력.mp4] [대본.json]
"""
from __future__ import annotations

import base64
import io
import json
import os
import pathlib
import re
import subprocess
import sys

SR = 44100
FPS = 30
VOICE = os.environ.get("RAKSIL_COMMENT_VOICE", "M2")
# BK 12/5 '대본대로 읽고 발음을 뭉개면 안 돼': 빨리 감기 없음(고정 속도). 시간이 모자라면 줄을 빼지 줄여 읽지 않는다.
SPEED = 1.05
CPS = 5.8              # 이 속도에서 1초에 읽는 글자 수(대략, 띄어쓰기 빼고)
ASR_MIN = 0.82         # 받아쓰기와 대본이 이만큼 안 같으면(글자 비율) 그 줄은 뺀다
REC_CFG = pathlib.Path("config/raksil_rec.json")
GAMES = pathlib.Path("playground/games")
FONT = pathlib.Path("config/fonts/BlackHanSans-Regular.ttf")
JUA = pathlib.Path("config/fonts/Jua-Regular.ttf")
BGM = pathlib.Path("media/bgm/raksil")
YEL, WHITE, CYAN, PINK = (255, 214, 64), (255, 255, 255), (80, 230, 255), (255, 90, 190)


# ---------- 진행 기록 → 사건 ----------
def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def moments(timeline: list[dict], start: int = 0, end: int | None = None, fps: int = FPS) -> list[dict]:
    """timeline(0.5초 간격) 에서 해설할 만한 사건만. t = 구간 시작부터의 초."""
    rows = [r for r in timeline if r.get("f", 0) >= start and (end is None or r.get("f", 0) <= end)]
    if not rows:
        return []
    out: list[dict] = []
    t = lambda r: round((r.get("f", 0) - start) / fps, 1)  # noqa: E731
    first = rows[0]
    out.append({"t": 0.0, "kind": "start", "state": _brief(first)})
    score0 = first.get("score") if _num(first.get("score")) else None
    step = None
    if score0 is not None and _num(rows[-1].get("score")):
        span = rows[-1]["score"] - score0
        step = _nice_step(span / 4) if span > 0 else None
    prev, last_mark = first, (score0 // step * step if step and score0 is not None else None)
    base = {k: v for k, v in first.items() if _num(v) and v > 0 and k not in ("f", "score", "sec", "combo", "near")}
    squeezed: dict = {}
    for r in rows[1:]:
        for k, b in base.items():  # 위기: 폭·체력 같은 값이 처음의 절반, 4분의 1 아래로 (BK 12/7 '순간 반응')
            v = r.get(k)
            for lvl in (0.5, 0.25):
                if _num(v) and 0 < v <= b * lvl and squeezed.get(k, 1) > lvl:
                    squeezed[k] = lvl
                    out.append({"t": t(r), "kind": "danger", "key": k, "left": round(v / b, 2), "state": _brief(r)})
        for k, v in r.items():
            if k in ("f", "score", "sec", "mode") or not _num(v) or not _num(prev.get(k)):
                continue
            if v > prev[k]:
                out.append({"t": t(r), "kind": "up", "key": k, "from": prev[k], "to": v, "state": _brief(r)})
            elif v < prev[k] and k in ("lives", "hp", "life", "heart"):
                out.append({"t": t(r), "kind": "down", "key": k, "from": prev[k], "to": v, "state": _brief(r)})
        if step and _num(r.get("score")) and last_mark is not None and r["score"] >= last_mark + step:
            last_mark = r["score"] // step * step
            out.append({"t": t(r), "kind": "score", "mark": int(last_mark), "state": _brief(r)})
        if r.get("mode") != prev.get("mode") and r.get("mode") in ("dying", "over", "clear", "win", "lose") \
                and not any(e["kind"] == "end" for e in out):
            out.append({"t": t(r), "kind": "end", "mode": r["mode"], "state": _brief(r)})
        prev = r
    out.append({"t": t(rows[-1]), "kind": "last", "state": _brief(rows[-1])})
    return _thin(out)


def _brief(r: dict) -> dict:
    return {k: v for k, v in r.items() if k != "f"}


def _nice_step(x: float) -> int:
    for s in (10, 20, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 50000, 100000):
        if s >= x * 0.8:
            return s
    return 100000


def _thin(ev: list[dict], gap: float = 1.2) -> list[dict]:
    """같은 시각 근처 사건이 몰리면 중요한 것만 (끝 > 감소 > 레벨 > 아이템 > 점수 고비)."""
    pri = {"end": 0, "down": 1, "danger": 1, "start": 1, "last": 2, "up": 3, "score": 4}
    keep: list[dict] = []
    for e in sorted(ev, key=lambda e: (e["t"], pri.get(e["kind"], 9))):
        if keep and e["t"] - keep[-1]["t"] < gap and e["kind"] not in ("end", "last"):
            if pri.get(e["kind"], 9) < pri.get(keep[-1]["kind"], 9) and keep[-1]["kind"] not in ("start", "end", "last"):
                keep[-1] = e
            continue
        keep.append(e)
    return keep


HIDDEN_KEYS = ("width",)   # 화면에 안 보이는 내부 값 (BK 12/9 수요일 편 '폭이 사십이에요' — 보는 사람은 모르는 숫자)


def numbers_in(timeline: list[dict], ev: list[dict] | None = None) -> set[int]:
    """말해도 되는 숫자: 화면에 보이는 진행 기록 값 + 점수 고비(mark, 예: '3,800점 넘었어요')."""
    s: set[int] = set()
    for r in timeline:
        for k, v in r.items():
            if k != "f" and k not in HIDDEN_KEYS and _num(v):
                s.add(int(v))
    for e in ev or []:
        if _num(e.get("mark")):
            s.add(int(e["mark"]))
    return s


# ---------- 대본 ----------
SYSTEM = """너는 한국 유튜브 게임 채널 '5락실'의 해설자야. 무료 웹게임을 자동 플레이(봇)한 실제 녹화 위에 음성 해설을 입힌다.
해설의 목적 (BK 12/5): 진행 상황 중계가 아니라, **이 게임의 어떤 요소가 왜 재밌는지**를 깊이 있게 분석하되 위트 있게 풀어 준다.
- 화면에서 지금 벌어지는 장면을 '증거'로 써서 게임 설계를 설명한다. 예) 블록이 잘려 나가는 순간 → '실수가 그대로 다음 층의 난이도가 되는 구조'.
  다룰 거리: 핵심 규칙 하나가 만드는 긴장, 위험과 보상의 줄다리기, 실력이 보이는 순간, '한 판 더'를 부르는 장치, 손맛(소리·화면 흔들림), 난이도가 오르는 방식.
- 위트: 일상 비유, 가벼운 자기 고백, 짧은 반전 한마디. 억지 유행어·과한 감탄은 빼고 한 편에 웃음 포인트 두세 번이면 충분하다.
- 입말 '~요'체. 한 줄은 짧은 한두 문장. 각 줄은 주어진 시각(t, 초)에 말이 시작되고, 그 장면과 맞아야 한다.
- 시간: 줄 사이 간격 안에 다 읽혀야 한다. 글자 수(띄어쓰기 제외) ≤ (다음 줄 시각 - 이 줄 시각) × 5.5. 빨리 읽지 않으니 짧게 쓴다.
- 숫자는 꼭 필요할 때만, 사건 목록에 있는 실제 값만 숫자로 쓴다. 없는 기록·순위·'역대 최고'는 지어내지 않는다.
- 영어 대신 한글로(PERFECT → 퍼펙트). 기호(·, →, ~)는 쓰지 않는다.
- 화면 사진에 보이지 않는 것은 말하지 않는다. 자동 플레이라는 점을 속이지 않는다('제가 손으로' 금지, '우리 봇'은 괜찮다).
- 금지: 욕설, 비하, 과장 효과, 구독·좋아요를 조건으로 한 보상, 판매·제휴·가격 문구.
- 첫 줄(t=0)은 3초 안에 끝나는 질문형 훅(이 게임의 재미 비밀을 궁금하게), 마지막 줄은 위트 있는 한 줄 정리. 사이트 권유·주소 말은 넣지 않는다(BK 12/11: 채널은 재미 먼저, 주소는 설명란에만).
- 같은 표현을 되풀이하지 않는다."""

# BK 12/7: 첫 해설 쇼츠(봉투 꽉!, 분석형)가 '인기 없다' → 쇼츠는 '순간 반응' 위주로. 롱폼은 위 분석형 그대로.
# 중계(점수 읽기)로 돌아가는 게 아니라, 결정적 순간에 맞춘 짧은 반응 + 끝에 '왜 한 판 더 하게 되는지' 분석 한 줄.
SYSTEM_SHORT = """너는 한국 유튜브 게임 채널 '5락실'의 쇼츠 해설자야. 무료 웹게임을 자동 플레이(봇)한 실제 녹화 위에 음성을 입힌다.
이 쇼츠는 '같이 보는 친구'처럼 순간에 반응하는 영상이다. 차분한 설명 영상이 아니다.
- 영상은 맨 앞에 절정 장면(판이 끝나는 순간)을 1.6초 먼저 보여 주고, 처음부터 다시 플레이가 나온다.
  hook: 그 절정 장면 위에 하는 첫마디. 12자 이내, 보는 사람이 끝까지 보게 만드는 한마디(예: '이거, 버틸 수 있을까요?').
- lines: 플레이 구간(t=0 부터) 대사. 사건 목록의 위기(danger)·감소(down)·끝(end) 시각에 반응을 정확히 맞춘다(그 t 또는 0.3초 전).
  반응은 진짜 말로(예: '어, 이제 진짜 좁아졌어요!', '여기서 버티면 기적이에요'). '어어어', '헐' 같은 소리만 있는 말은 쓰지 않는다(음성 검사에서 빠짐).
  위기 전의 조용한 구간에는 긴장을 쌓는 한마디(무엇을 조심해야 하는지)를 짧게.
  끝(end) 바로 뒤 마지막 줄은 분석 한 문장: 이 게임이 왜 '한 판 더'를 부르는지, 위트 있게. 사이트 권유·주소 말은 넣지 않는다(BK 12/11: 채널은 재미 먼저, 주소는 설명란에만).
  첫 줄은 t=0.8 이후(hook 다음).
- 입말 '~요'체, 한 줄은 한 문장. 글자 수(띄어쓰기 제외) ≤ (다음 줄 시각 - 이 줄 시각) × 5.5. 빨리 읽지 않으니 짧게.
- 숫자는 사건 목록에 있는 실제 값 중 화면에 보이는 것(층·점수 등)만. 폭(width) 같은 내부 값은 숫자로 말하지 않는다. 없는 기록·순위·'역대 최고'는 지어내지 않는다. 영어 대신 한글, 기호(·, →, ~) 금지.
- 화면에 보이지 않는 것은 말하지 않는다. 자동 플레이라는 점을 속이지 않는다('제가 손으로' 금지, '우리 봇'은 괜찮다).
- 금지: 욕설, 비하, 과장 효과, 구독·좋아요 조건 보상, 판매·제휴·가격 문구. 같은 표현 되풀이 금지."""
SYSTEM_LOOP = """너는 한국 유튜브 게임 채널 '5락실'의 쇼츠 해설자야. 무료 웹게임을 자동 플레이(봇)한 실제 녹화 위에 음성을 입힌다.
이 쇼츠는 끝나면 바로 처음으로 돌아가 다시 재생되는 '반복 쇼츠'다(목표: 평균 시청률 200% 이상, 넘기는 사람 거의 없게).
- 영상은 첫 프레임부터 플레이 한가운데다. 인사·소개·'오늘은' 같은 말 금지.
- hook: 0초부터 화면 위 띠에 크게 뜨는 문구(쇼츠의 섬네일 글자 역할), 4~8자. 지나가다 눌러 보게 하는 궁금증: 결과·위기·숫자 중 하나(예: '몇 층까지?', '4분 버틸까?', '천 미터?'). 끝까지 보면 답이 나와야 하고(답은 끝 장면에만), 화면에 실제로 일어나는 일만. 제목 되풀이·게임 이름·주소·홍보 금지. (BK 12/12 '섬네일 문구는 그냥 보다가 눌러 보게')
- 첫 줄(t=0.2~0.5): 화면에 보이는 순간에 바로 반응하거나 궁금증을 던지는 말. 12자 이내. hook 과 같은 말은 피한다.
- 가운데 줄: 사건 목록의 위기(danger)·감소(down)·끝(end) 시각에 반응을 정확히 맞춘다(그 t 또는 0.3초 전). 진짜 말로, 짧게.
- 마지막 줄: 끝(end) 바로 뒤, 다시 처음 장면으로 이어지게 하는 한마디. 질문이나 '한 번 더'를 부르는 말(예: '다음 판은 버틸까요?'). 다시 보면 첫 줄과 자연스럽게 이어져야 한다.
- 모두 3~4줄. 한 줄은 한 문장 12자 안팎. 줄 사이는 2.3초 이상 띄운다(음성이 한 줄에 2초쯤 걸림).
- 입말 '~요'체. 끝 인사·구독 부탁·사이트 권유 말은 넣지 않는다(주소는 설명란에만, BK 12/11).
- 숫자는 사건 목록에 있는 실제 값 중 화면에 보이는 것만. 폭(width) 같은 내부 값은 숫자로 말하지 않는다. 없는 기록·순위는 지어내지 않는다. 영어 대신 한글, 기호(·, →, ~) 금지.
- 화면에 보이지 않는 것은 말하지 않는다. 자동 플레이라는 점을 속이지 않는다('제가 손으로' 금지, '우리 봇'은 괜찮다).
- 금지: 욕설, 비하, 과장 효과, 구독·좋아요 조건 보상, 판매·제휴·가격 문구. 같은 표현 되풀이 금지."""
# BK 12/14 '쇼츠를 BK 음성으로' + 'AI 티' 계획(스레드 cmsg_…6QFTqd): 숫자 읽는 중계가 아니라, 게임을 만든 사람이
# 자기 게임을 봇이 하는 걸 보며 반응하는 이야기. 목소리가 진짜 BK(복제)라 '만든 사람' 1인칭이 사실과 맞는다.
SYSTEM_MAKER = """너는 무료 웹게임 사이트 '5락실'의 게임들을 혼자 만든 사람(BK)이다. 자기가 만든 게임을 봇이 자동 플레이한 실제 녹화를 보며, 친구한테 말하듯 반응한다. 네 목소리로 녹음된다.
이 쇼츠는 끝나면 바로 처음으로 돌아가 다시 재생되는 '반복 쇼츠'다(목표: 평균 시청률 200% 이상).
- 핵심: 숫자 읽기·중계 금지('20층 넘었어요', '점수 삼천' 같은 줄 금지). 화면에서 벌어지는 상황에 감정으로 반응하고, 짧은 이야기 흐름(기대 → 위기 → 결과)이 생기게.
- 만든 사람만 할 수 있는 말을 한 줄 넣는다: 이 장면을 왜 이렇게 만들었는지, 만들 때 노린 것, 봇이 예상과 다르게 움직일 때의 솔직한 반응. 단, 화면에 보이는 것에만 근거하고 지어낸 개발 일화·숫자는 금지.
- 영상은 첫 프레임부터 플레이 한가운데다. 인사·소개·'오늘은' 금지.
- hook: 0초부터 화면 위 띠에 뜨는 문구, 4~8자 궁금증(결과·위기 중 하나, 예: '여기서 버틸까?'). 답은 끝 장면에서만. 게임 이름·주소·홍보 금지.
- 첫 줄(t=0.2~0.5): 화면 순간에 바로 반응, 12자 이내, hook 과 다른 말.
- 가운데 줄: 사건 목록의 위기(danger)·감소(down)·끝(end) 시각에 맞춰(그 t 또는 0.3초 전) 진짜 말로 반응.
- 마지막 줄: 끝(end) 바로 뒤, 다시 처음으로 이어지게 하는 한마디(질문이나 '한 번 더').
- 모두 3~4줄, 한 줄 한 문장 12자 안팎, 줄 사이 2.3초 이상. 입말 '~요'체, 과장된 방송 말투 말고 담백하게.
- 자동 플레이(봇)를 속이지 않는다: '제가 지금 하는' 금지, '봇이', '얘가' 는 괜찮다.
- 숫자는 꼭 필요할 때만, 사건 목록의 실제 값 중 화면에 보이는 것만. 영어 대신 한글, 기호(·, →, ~) 금지.
- 금지: 구독·좋아요 조건 보상, 사이트 권유·주소, 판매·제휴·가격 문구, 욕설, 비하. 같은 표현 되풀이 금지."""
# BK 12/14 01:13 '자 오늘은 무슨무슨 게임을 해 보겠습니다 … 재미있게 게임 소개를 하는 유튜버처럼'. 반복형(인사 금지)보다 이 말을 우선.
SYSTEM_INTRO = """너는 한국 게임 유튜버이자 무료 웹게임 사이트 '5락실' 게임들을 직접 만든 사람(BK)이다. 쇼츠 한 편에서 오늘의 게임 하나를 신나게 소개하며 봇이 자동 플레이한 실제 녹화를 같이 본다. 네 목소리로 녹음된다.
- 말투: 에너지 있는 게임 유튜버. 밝고 리듬감 있게, 하지만 과장된 고함·억지 텐션은 금지. 입말 '~요/~죠'체.
- 구성(이 순서):
  hook: 맨 앞 절정 장면 위 첫마디, 12자 이내 (예: '이거 몇 층까지 갈까요?').
  1) 인사+오늘의 게임 (t=0.8 무렵): '자, 오늘은 ○○ 해 볼게요!'처럼 게임 이름을 또렷하게.
  2) 이 게임이 뭔지 한 줄: 무엇을 하는 게임인지 아주 쉽게(화면에 보이는 대로).
  3) 플레이 중 반응 2~4줄: 사건 목록의 위기(danger)·감소(down)·끝(end) 시각에 맞춰(그 t 또는 0.3초 전). 숫자 읽기 중계 금지, 상황과 감정으로.
  4) 만든 사람 한마디 1줄: 이 장면을 왜 이렇게 만들었는지(화면 근거만, 지어낸 일화·숫자 금지).
  5) 끝(end) 뒤 마무리 1줄: 결과에 대한 반응 + '여러분은 몇 층까지 갈 것 같아요?' 같은 댓글 질문.
- 한 줄은 한 문장, 줄 사이 2.3초 이상. 자동 플레이(봇)를 속이지 않는다('제가 지금 하는' 금지, '봇이'는 괜찮다).
- 숫자는 꼭 필요할 때만, 사건 목록의 실제 값 중 화면에 보이는 것만. 영어 대신 한글(감정 태그 제외), 기호(·, →, ~) 금지.
- 금지: 구독·좋아요 조건 보상, 사이트 권유·주소, 판매·제휴·가격 문구, 욕설, 비하. 같은 표현 되풀이 금지."""
# BK 12/15 '계획대로 만들어서 올리자'(1천 벽 진단: 모든 쇼츠가 약 1,0xx회에서 멈춤, 평균 시청 62%, 공유 거의 0)
# → 2주 시험(12/16~12/29): A 위기 한 순간 7~10초 반복, B 맞히기 한 줄 + 고정 댓글 질문, 같은 소리(동전 시작·같은 목소리·같은 끝 소리).
SYSTEM_GUESS = """너는 한국 유튜브 게임 채널 '5락실'의 쇼츠 해설자야. 무료 웹게임을 자동 플레이(봇)한 실제 녹화 위에 음성을 입힌다.
이 쇼츠는 7~10초짜리 '반복 쇼츠'다. 아슬아슬한 순간·실패·기록 한 순간만 보여 주고, 끝나면 바로 처음으로 돌아간다.
- 영상은 첫 프레임부터 위기 장면이다. 인사·소개·'오늘은' 금지.
- hook: 0초부터 끝까지 화면 위 띠에 뜨는 '맞히기' 한 줄, 4~8자. 보는 사람이 결과를 맞혀 보게(예: '너라면 몇 층?', '살아남을까?', '몇 미터 갈까?'). 답은 끝 장면에서만 보인다. 게임 이름·주소·홍보·구독 부탁 금지.
- pin: 고정 댓글로 달 질문 한 줄(40자 이내). 맞히기를 댓글로 답하게(예: '몇 층에서 무너졌을까요? 숫자로 맞혀 보세요'). 구독·좋아요 부탁, 보상 약속, 주소 금지.
- 해설은 2~3줄. 첫 줄(t=0.1~0.4)은 화면의 위기에 바로 반응(10자 안팎). 가운데는 사건 목록의 위기(danger)·끝(end) 시각에 맞춰. 마지막 줄은 끝 바로 뒤, 다시 처음으로 이어지는 한마디(질문이나 '한 번 더').
- 한 줄은 한 문장 10자 안팎, 줄 사이 2.2초 이상. 입말 '~요'체, 숫자 읽는 중계 금지(상황과 감정으로).
- 숫자는 꼭 필요할 때만, 사건 목록의 실제 값 중 화면에 보이는 것만. 영어 대신 한글, 기호(·, →, ~) 금지.
- 화면에 보이지 않는 것은 말하지 않는다. 자동 플레이(봇)를 속이지 않는다('제가 손으로' 금지, '봇이'는 괜찮다).
- 금지: 욕설, 비하, 과장 효과, 구독·좋아요 조건 보상, 사이트 권유·주소, 판매·제휴·가격 문구. 같은 표현 되풀이 금지."""
V3_TAGS = "\n- 이 음성 모델은 줄 맨 앞의 영어 감정 태그를 연기로 읽는다. 필요한 줄에만 하나씩: [excited] [laughs] [surprised] [curious] [sighs]. 태그는 자막에 안 나온다."
FACES = False     # BK 12/10 리액션 얼굴(몽글이). BK 12/10 14:32 "몽글이는 나중에 활용하자" → 지금은 끔, 쓸 때 True
FACE_DIR = pathlib.Path("media/mongle_faces")   # shock/tense/idle.png — BK 가 고른 표정 그림(5락실 스레드)을 두면 그걸 씀
FACE_LEFT, FACE_BOTTOM, FACE_MAX_W = 24, 1370, 360   # 왼쪽 아래(오른쪽은 유튜브 버튼), 자막(y 1420) 위, 폭 1/3 — 게임 쇼츠와 같이 씀
LOOP_SECS = 13.0   # BK 12/10 '시청률 200% 이상, 이탈 거의 없게' → 15초 안 반복형
# BK 12/11 '재미·감동·공감 먼저, 사이트 유입은 목적이 아니라 따라오는 결과' → 영상 화면·말에 사이트 주소·권유 없음.
# 주소는 설명란·고정 댓글에만 (short_meta 설명란은 그대로). 다시 켜려면 SITE_ON_SCREEN = True (DIRECTION.md 먼저).
SITE_ON_SCREEN = False
LOOP_SUB = "AI 해설과 함께 보는 한 판"   # 반복형 제목 띠 아래 작은 글씨 (12/10 엔 주소였음)
LOOP_SUB_MAKER = "만든 사람이 직접 보는 한 판"   # BK 목소리일 때 (BK 12/14)
TEASE = 1.6   # 맨 앞 절정 미리보기 길이(초)
CTA = "5raksil.com에서 무료로 바로 해 보세요."   # 끝 카드 위 말 (speakable: 오락실 닷컴) — SITE_ON_SCREEN 일 때만

SCHEMA = {"type": "object", "properties": {
    "title": {"type": "string"},
    "hook": {"type": "string"},
    "pin": {"type": "string"},
    "lines": {"type": "array", "items": {
        "type": "object", "properties": {"t": {"type": "number"}, "text": {"type": "string"}},
        "required": ["t", "text"], "additionalProperties": False}}}, "required": ["title", "lines"], "additionalProperties": False}
LAST: dict = {}   # 마지막 AI 대본의 제목 (쇼츠 제목에 씀)


def _jpeg_b64(path: pathlib.Path, w: int = 360) -> str:
    from PIL import Image
    im = Image.open(path).convert("RGB")
    im.thumbnail((w, w * 2))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=70)
    return base64.b64encode(buf.getvalue()).decode()


def keyframes(rec: pathlib.Path, ev: list[dict], start: int, n: int = 6) -> list[tuple[float, pathlib.Path]]:
    frames = sorted(rec.glob("f*.jpg"))
    if not frames:
        return []
    pick = ev if len(ev) <= n else [ev[round(i * (len(ev) - 1) / (n - 1))] for i in range(n)]
    out = []
    for e in pick:
        i = min(len(frames) - 1, start + int(e["t"] * FPS) + 8)
        out.append((e["t"], frames[i]))
    return out


def ai_script(game: dict, ev: list[dict], secs: float, rec: pathlib.Path, start: int, kind: str) -> list[dict] | None:
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return None
    from . import claude_jobs as cj
    content: list[dict] = []
    for t, p in keyframes(rec, ev, start):
        content.append({"type": "text", "text": f"[화면 t={t}초]"})
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": _jpeg_b64(p)}})
    n_lines = 3 if guess_mode() and kind == "loop" else 4 if kind == "loop" else max(4, min(10, int(secs / 4.5)))
    content.append({"type": "text", "text": (
        f"게임: {game['name']}\n설명: {game.get('about', '')}\n영상 종류: {'반복 쇼츠(끝이 처음으로 이어짐)' if kind == 'loop' else '쇼츠(세로, 짧게)' if kind == 'short' else '롱폼 한 라운드'}\n"
        f"구간 길이: {secs:.1f}초 (마지막 줄은 {max(0.0, secs - 4.0):.1f}초 전에 시작, 모든 줄 글자 수 합계 {int(secs * 4.3)}자 이하)\n"
        f"사건 목록(실제 진행 기록, t=초): {json.dumps(ev, ensure_ascii=False)}\n"
        f"해설 {n_lines - 1 if kind == 'loop' else n_lines - 2}~{n_lines}줄. t 오름차순.\n" + ("hook 도 쓴다.\n" if kind in ("short", "loop") else "") +
        f"title: 쇼츠 제목용 한 줄(30자 이내). 검색에 걸리게(BK 12/12): 반드시 '{game.get('search', '웹게임')}'로 시작하고, 사건 목록의 실제 숫자 하나(층·초·점수·미터 등)를 넣어 궁금하게. "
        "게임 이름·캐릭터 이름으로 시작하지 않는다(아무도 모르는 이름은 검색 안 됨). 낚시·과장·숫자 지어내기 금지.")})
    try:
        system = SYSTEM_LOOP if kind == "loop" else SYSTEM_SHORT if kind == "short" else SYSTEM
        if kind == "loop" and guess_mode():   # BK 12/15 2주 시험: 맞히기 한 줄 + 위기 한 순간
            system = SYSTEM_GUESS
        elif kind in ("loop", "short") and tts_provider() == "elevenlabs" and el_is_bk():   # 'BK 음성'(복제)일 때만 만든 사람 1인칭
            system = SYSTEM_INTRO if script_style() == "intro" else SYSTEM_MAKER
        if kind in ("loop", "short") and tts_provider() == "elevenlabs" and el_preset()[0] == "eleven_v3":
            system += V3_TAGS
        out = cj.ask("raksilvoice", system, content, model=cj.SONNET, effort="low", schema=SCHEMA, max_tokens=3000, need=0.05)
        LAST.clear(); LAST["title"] = str(out.get("title", "")).strip(); LAST["hook"] = str(out.get("hook", "")).strip()
        LAST["pin"] = str(out.get("pin", "")).strip()
        return out.get("lines") or None
    except Exception as e:  # noqa: BLE001
        print(f"AI 대본 실패 → 규칙 대본: {e}", file=sys.stderr)
        return None


def check_script(lines: list[dict], secs: float, allowed: set[int]) -> list[dict]:
    """시각 정리 + 기록에 없는 숫자 줄 빼기 + 금지어 빼기 + 간격에 비해 너무 긴 줄 빼기."""
    bad = re.compile(r"구독하면|좋아요 누르면|최저가|할인|쿠폰|제휴|구매|씨발|병신|역대 최고|세계 기록")
    out: list[dict] = []
    for ln in sorted(lines, key=lambda x: float(x.get("t", 0))):
        text = str(ln.get("text", "")).strip()
        t = max(0.0, min(float(ln.get("t", 0)), secs - 1.0))
        if not text or bad.search(text):
            continue
        nums = {int(x.replace(",", "")) for x in re.findall(r"\d[\d,]*", text)}
        if nums - allowed - {5}:  # '5락실'의 5
            print(f"기록에 없는 숫자라 뺌: {text}", file=sys.stderr)
            continue
        if out and t - out[-1]["t"] < 0.8:
            continue
        out.append({"t": round(t, 2), "text": text})
    keep = []
    for i, ln in enumerate(out):  # 다음 줄 전에 다 못 읽을 만큼 길면 뺀다 (마지막 줄은 남은 시간 기준)
        room = (out[i + 1]["t"] if i + 1 < len(out) else secs) - ln["t"]
        if len(speakable(TAG.sub("", ln["text"])).replace(" ", "")) <= room * CPS + 6 or i == len(out) - 1:
            keep.append(ln)
    return keep


def script_for(game: dict, rec: pathlib.Path, start: int, secs: float, kind: str = "short") -> list[dict]:
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    tl = info.get("timeline") or []
    end = start + int(secs * FPS)
    ev = moments(tl, start, end)
    allowed = numbers_in([r for r in tl if start <= r.get("f", 0) <= end], ev) | {int(secs)}
    # BK 12/5: 중계가 아니라 '왜 재밌는지' 분석 해설 → 규칙 대본(중계)으로 대신하지 않는다. AI 대본이 없으면 해설 없이 간다.
    lines = ai_script(game, ev, secs, rec, start, kind)
    lines = check_script(lines, secs, allowed) if lines else []
    return lines if len(lines) >= (2 if guess_mode() and kind == "loop" else 3) else []


# ---------- 숫자 읽기 (BK 12/5 '세 자리 숫자를 읽을 줄 모르면 빼야') ----------
# Supertonic 은 '41층'을 '42층'처럼, 빨리 읽으면 '35층'을 '3호층'처럼 읽었다 → 숫자는 한글로 바꿔 읽힌다(자막은 숫자 그대로).
_SINO = "영일이삼사오육칠팔구"
_NATIVE = {1: "한", 2: "두", 3: "세", 4: "네", 5: "다섯", 6: "여섯", 7: "일곱", 8: "여덟", 9: "아홉", 10: "열", 20: "스무"}
_NATIVE_TENS = {10: "열", 20: "스물", 30: "서른", 40: "마흔", 50: "쉰", 60: "예순", 70: "일흔", 80: "여든", 90: "아흔"}
NATIVE_COUNTERS = ("개", "번째", "번", "명", "판", "마리", "살", "가지", "칸", "줄", "시간")


def sino(n: int) -> str:
    if n == 0:
        return "영"
    out = ""
    for unit_v, unit in ((10 ** 8, "억"), (10 ** 4, "만")):
        if n >= unit_v:
            q, n = divmod(n, unit_v)
            out += ("" if q == 1 and unit == "만" else sino(q)) + unit + " "
    for unit_v, unit in ((1000, "천"), (100, "백"), (10, "십")):
        if n >= unit_v:
            q, n = divmod(n, unit_v)
            out += ("" if q == 1 else _SINO[q]) + unit
    if n:
        out += _SINO[n]
    return out.strip()


def native(n: int) -> str | None:
    if not 1 <= n <= 99:
        return None
    if n == 20:
        return "스무"
    t, o = n // 10 * 10, n % 10
    return (_NATIVE_TENS.get(t, "") if t else "") + (_NATIVE.get(o, "") if o else "")


def speakable(text: str) -> str:
    """자막 글 → 읽을 글. '5락실'→'오락실', 숫자→한글(개·번째 등은 고유어), 기호 정리."""
    t = re.sub(r"5\s*락실", "오락실", text)
    t = t.replace("5raksil.com", "오락실 닷컴").replace("%", " 퍼센트")

    def one(m):
        n = int(m.group(1).replace(",", ""))
        after = text_after = m.string[m.end():]
        if any(after.lstrip().startswith(c) for c in NATIVE_COUNTERS) and native(n):
            return native(n) + " "
        return sino(n) + (" " if text_after[:1] not in (" ", "") else "")
    t = re.sub(r"(\d[\d,]*)", one, t)
    return re.sub(r"\s+", " ", t).strip()


# ---------- 받아쓰기 검사 ----------
_ASR = None


def _asr():
    global _ASR
    if _ASR is None:
        from faster_whisper import WhisperModel
        _ASR = WhisperModel(os.environ.get("RAKSIL_ASR_MODEL", "small"), device="cpu", compute_type="int8")
    return _ASR


def _norm(s: str) -> str:
    s = speakable(s)
    return re.sub(r"[^가-힣a-z]", "", s.lower())


def heard_ok(clip, text: str) -> tuple[bool, str]:
    """음성을 다시 받아써서 대본과 비교. 받아쓰기 도구가 없으면 통과(경고)."""
    import difflib
    import numpy as np
    try:
        m = _asr()
    except Exception as e:  # noqa: BLE001
        print(f"받아쓰기 검사 못 함: {e}", file=sys.stderr)
        return True, ""
    x = np.interp(np.linspace(0, len(clip) - 1, int(len(clip) * 16000 / SR)), np.arange(len(clip)), clip).astype(np.float32)
    segs, _ = m.transcribe(x, language="ko", beam_size=5, initial_prompt=text)
    heard = "".join(sg.text for sg in segs).strip()
    a, b = _norm(text), _norm(heard)
    r = difflib.SequenceMatcher(None, a, b).ratio() if a else 1.0
    nums_ok = all(d in b for d in re.findall(r"[일이삼사오육칠팔구십백천만]{2,}", a))  # 숫자 읽기는 꼭 맞아야
    return (r >= ASR_MIN and nums_ok), heard


# ---------- 일레븐랩스 (BK 12/14 'BK 음성으로') ----------
EL_API = "https://api.elevenlabs.io/v1"
# BK 복제 목소리 'BK 음성'(category cloned). 라이브러리에 남의 'BK' 목소리가 따로 있으니 이름 'BK' 로 찾으면 안 됨(12/14 확인).
EL_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", "c4Zy6P9rjUunLZzqHlFD")
EL_VOICE_NAME = "BK 음성"
EL_MODEL = os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2")   # 복제 목소리가 가장 안정적인 모델 (v3 는 시험용)
EL_RESERVE = 2000      # 이번 달 남은 크레딧이 이보다 적으면 쓰지 않는다 (Starter 월 3만 크레딧, 글자 1개 ≈ 1크레딧)
EL_SETTINGS = {"stability": 0.45, "similarity_boost": 0.85, "style": 0.25, "use_speaker_boost": True}
# BK 12/14 01:13 '내 목소리 집중 안 된다' → 더 생생한 설정 두 가지를 비교한다 (ELEVENLABS_PRESET).
EL_PRESETS = {
    "calm": ("eleven_multilingual_v2", EL_SETTINGS),
    "lively": ("eleven_multilingual_v2", {"stability": 0.28, "similarity_boost": 0.8, "style": 0.65, "use_speaker_boost": True, "speed": 1.1}),
    "v3": ("eleven_v3", {"stability": 0.0, "similarity_boost": 0.8, "use_speaker_boost": True}),   # v3 는 감정 태그([excited] 등)를 읽어 표현
}
TAG = re.compile(r"\[[a-zA-Z ]{2,40}\]\s*")   # v3 감정 태그: 소리로만 쓰고 자막·받아쓰기 비교에서는 뺀다


EL_BK_CLONE = "c4Zy6P9rjUunLZzqHlFD"     # 'BK 음성'(BK 복제). 이 목소리일 때만 '만든 사람' 1인칭 대본
EL_BLOCKED = {"SFInKhIIY31K73WTFBOX"}   # 라이브러리의 남의 'BK' 목소리 — 쓰지 않는다 (BK 12/15)


def el_cfg_voice() -> str:
    """설정 el_voice(BK 12/15 '일레븐랩스의 음성 몇 개를 가져오자' → 라이브러리 목소리 중 BK 가 고른 것). 없으면 환경값/복제 목소리."""
    return os.environ.get("ELEVENLABS_VOICE_ID") or str(_load(CFG, {}).get("el_voice") or "") or EL_VOICE_ID


def el_is_bk() -> bool:
    return el_cfg_voice() == EL_BK_CLONE


def el_preset() -> tuple[str, dict]:
    """(모델, 설정). 설정 el_model·el_settings 가 있으면 그대로 고정(BK 12/15 '편마다 같은 사람처럼'), 없으면 이름 붙은 설정."""
    cfg = _load(CFG, {})
    name = (os.environ.get("ELEVENLABS_PRESET", "") or str(cfg.get("el_preset") or "")).strip().lower()
    if not os.environ.get("ELEVENLABS_PRESET") and cfg.get("el_model") and isinstance(cfg.get("el_settings"), dict):
        return str(cfg["el_model"]), dict(cfg["el_settings"])
    if name in EL_PRESETS:
        return EL_PRESETS[name]
    return EL_MODEL, EL_SETTINGS
_EL: dict = {}


def tts_provider(cfg: dict | None = None) -> str:
    v = os.environ.get("RAKSIL_TTS") or (cfg if cfg is not None else _load(CFG, {})).get("tts") or "supertonic"
    return "elevenlabs" if str(v).lower().startswith("eleven") else "supertonic"


def script_style(cfg: dict | None = None) -> str:
    """intro = 유튜버 소개형(BK 12/14 01:13, 30~40초, 반복형 아님) / 그 밖 = 설정 그대로."""
    return (os.environ.get("RAKSIL_STYLE") or (cfg if cfg is not None else _load(CFG, {})).get("style") or "").strip().lower()


def _el_req(method: str, path: str, body: dict | None = None, accept: str = "application/json") -> bytes:
    import urllib.request
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise RuntimeError("ELEVENLABS_API_KEY 없음 (GitHub 비밀값)")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(EL_API + path, data=data, method=method,
                                 headers={"xi-api-key": key, "Accept": accept, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def el_voice_id() -> str:
    """BK 복제 목소리 id. 처음 한 번 계정에 있는지·복제 목소리인지 확인한다(남의 목소리로 읽으면 안 됨)."""
    if "voice" not in _EL:
        main = el_cfg_voice()
        backup = "" if os.environ.get("ELEVENLABS_VOICE_ID") else str(_load(CFG, {}).get("el_voice_backup") or "")
        err = None
        for vid in [x for x in (main, backup) if x]:   # BK 12/15: 대표 목소리가 내려가거나 실패할 때만 예비 (한 편 안에서는 안 섞음)
            if vid in EL_BLOCKED:
                raise RuntimeError(f"목소리 {vid} 는 쓰지 않기로 한 목소리 (BK 12/15)")
            try:
                v = json.loads(_el_req("GET", f"/voices/{vid}"))
            except RuntimeError:
                raise
            except Exception as e:  # noqa: BLE001  목소리가 라이브러리에서 내려감·접근 불가
                err = e
                print(f"일레븐랩스 목소리 {vid[:6]}… 못 씀({type(e).__name__}) → 예비로", file=sys.stderr)
                continue
            if vid == EL_BK_CLONE and v.get("category") not in ("cloned", "professional"):
                raise RuntimeError(f"목소리 {vid} 가 BK 복제 목소리가 아님 (category={v.get('category')}, name={v.get('name')})")
            print(f"일레븐랩스 목소리: {v.get('name')} ({v.get('category')}){' — 예비' if vid != main else ''}")
            _EL["voice"] = vid
            break
        else:
            raise RuntimeError(f"일레븐랩스 목소리를 못 씀: {err}")
    return _EL["voice"]


def el_left() -> int:
    """이번 달 남은 크레딧 (일레븐랩스가 알려 주는 실제 값)."""
    sub = json.loads(_el_req("GET", "/user/subscription"))
    return int(sub.get("character_limit", 0)) - int(sub.get("character_count", 0))


def el_check(need: int) -> None:
    """만들기 전에: 키·목소리·남은 크레딧 확인. 모자라면 RuntimeError(그날 쉼)."""
    # BK 12/17 '11랩스 크레딧은 아껴 써야 돼': 공개 일정에 없는 시제품·확인용 샘플에는 쓰지 않는다
    # (공개 날짜가 잡힌 편은 RAKSIL_EL_SCHEDULED=1, BK 가 따로 허락하면 config el_samples=true)
    if (os.environ.get("RAKSIL_VOICE_SAMPLE") == "1" and os.environ.get("RAKSIL_EL_SCHEDULED") != "1"
            and not _load(CFG, {}).get("el_samples", False)):
        raise RuntimeError("일레븐랩스: 공개 일정 없는 샘플에는 쓰지 않음 (BK 12/17)")
    vid = el_voice_id()
    left = el_left()
    print(f"일레븐랩스: 목소리 {vid[:6]}…, 남은 크레딧 {left}, 이번 편 최대 약 {need}")
    if left - need < EL_RESERVE:
        raise RuntimeError(f"일레븐랩스 크레딧 부족(남은 {left}, 필요 {need}+예비 {EL_RESERVE})")
    _EL["budget"] = left - EL_RESERVE


def el_synth(text: str):
    """한 줄 → float32(44.1kHz). mp3 로 받아 ffmpeg 로 푼다(Starter 요금제는 mp3)."""
    import numpy as np
    spent = _EL.get("spent", 0) + len(text)
    if "budget" in _EL and spent > _EL["budget"]:
        raise RuntimeError("일레븐랩스 이번 편 예산 넘음")
    mp3 = _el_req("POST", f"/text-to-speech/{el_voice_id()}?output_format=mp3_44100_128",
                  {"text": text, "model_id": el_preset()[0], "voice_settings": el_preset()[1]}, accept="audio/mpeg")
    _EL["spent"] = spent
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", str(SR), "pipe:1"],
                         input=mp3, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


# ---------- 음성 ----------
_TTS = None


def _tts():
    global _TTS
    if _TTS is None:
        from supertonic import TTS
        t = TTS()
        _TTS = (t, t.get_voice_style(VOICE))
    return _TTS


def say(text: str):
    """한 줄 → float32(44.1kHz) 또는 None(받아쓰기가 대본과 달라 뺌). 속도는 고정, 세 번까지 만들어 본다(같은 글도 매번 조금 다르게 나옴)."""
    import numpy as np
    from .uncle import resample
    if tts_provider() == "elevenlabs":   # BK 목소리: 크레딧이 드니 두 번까지만, 실패해도 다른 목소리로 바꾸지 않는다
        plain = TAG.sub("", text).strip()
        spoken = speakable(text if el_preset()[0] == "eleven_v3" else plain)
        for _ in range(2):
            clip = el_synth(spoken)
            ok, heard = heard_ok(clip, plain)
            if ok:
                return clip
            print(f"발음 검사 탈락(일레븐랩스): '{text}' → '{heard}'", file=sys.stderr)
        return None
    spoken = speakable(TAG.sub("", text))
    t, style = _tts()
    for steps in (32, 48, 32):
        wav, _ = t.synthesize(spoken, voice_style=style, lang="ko", total_steps=steps, speed=SPEED)
        clip = resample(wav.reshape(-1).astype(np.float32), t.sample_rate)
        ok, heard = heard_ok(clip, text)
        if ok:
            return clip
        print(f"발음 검사 탈락({steps}): '{text}' → '{heard}'", file=sys.stderr)
    return None


def voice_track(lines: list[dict], total: float):
    """대본 → (음성 배열, 실제 시작·끝이 적힌 줄). 앞 줄이 길면 다음 줄을 조금 미룬다."""
    import numpy as np
    buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
    placed, cur = [], 0.0
    for k, ln in enumerate(lines):
        at = max(ln["t"], cur + 0.25) if placed else ln["t"]
        if at > ln["t"] + 2.0 and k < len(lines) - 1:  # 앞 줄이 길어 2초 넘게 밀리면 장면과 어긋나므로 뺀다 (마지막 정리 줄은 남김)
            print(f"시간 부족으로 뺌: {ln['text']}", file=sys.stderr)
            continue
        clip = say(ln["text"])
        if clip is None:
            continue
        if at + len(clip) / SR > total:
            print(f"영상 끝을 넘어 뺌: {ln['text']}", file=sys.stderr)
            continue
        clip = clip / max(1e-6, float(np.abs(clip).max())) * 0.9
        loud = np.flatnonzero(np.abs(clip) > 0.04)   # 앞 무음 잘라 자막과 소리 시작을 맞춤 (감독관 12/15: 자막이 0.4초 먼저 뜸)
        if len(loud):
            clip = clip[max(0, loud[0] - int(0.03 * SR)):]
        i0 = int(at * SR); j = min(len(buf), i0 + len(clip))
        buf[i0:j] += clip[: j - i0]
        cur = at + len(clip) / SR
        placed.append({"t": round(at, 2), "end": round(min(cur, total), 2), "text": TAG.sub("", ln["text"]).strip()})
    return buf[: int(total * SR)], placed


SEAM = 0.4   # 반복 이음새: 끝 0.4초에 첫 프레임을 서서히 겹침


def add_chime(a, at: float = 0.0, vol: float = 0.22):
    """맑은 짧은 종소리(0.35초)를 at 초에 더한다 — 5락실 반복 쇼츠 소리 상표."""
    import numpy as np
    n = int(0.35 * SR); t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * 1318.5 * t) + 0.6 * np.sin(2 * np.pi * 1975.5 * t)) * np.exp(-t * 11) * vol
    a = a.copy(); i0 = int(at * SR); j = min(len(a), i0 + n)
    a[i0:j] += tone[: j - i0].astype(a.dtype)
    return a


def add_coin(a, at: float = 0.0, vol: float = 0.26):
    """동전 넣는 소리(0.32초): 짧은 '딸깍' + 위로 오르는 두 음. 5락실 쇼츠 첫 소리 (BK 12/15 같은 소리 시험). 직접 만든 소리."""
    import numpy as np
    n = int(0.32 * SR); t = np.arange(n) / SR
    click = np.random.default_rng(7).normal(0, 1, n) * np.exp(-t * 180) * 0.5
    f = np.where(t < 0.09, 880.0, 1396.9)                     # A5 → F6 (두 음)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sign(np.sin(ph)) * 0.35 + np.sin(ph) * 0.65     # 오락실 느낌(반쯤 네모파)
    env = np.where(t < 0.09, np.exp(-t * 18), np.exp(-(t - 0.09) * 9)) * (t > 0.02)
    snd = (click + tone * env) * vol
    a = a.copy(); i0 = int(at * SR); j = min(len(a), i0 + n)
    a[i0:j] += snd[: j - i0].astype(a.dtype)
    return a


def add_outro(a, at: float, vol: float = 0.2):
    """같은 끝 소리(0.5초): 내려오는 세 음 '띠리링'. 반복 이음새 바로 앞."""
    import numpy as np
    out = a.copy()
    for k, fr in enumerate((1568.0, 1318.5, 1046.5)):         # G6 E6 C6
        n = int(0.22 * SR); t = np.arange(n) / SR
        snd = np.sin(2 * np.pi * fr * t) * np.exp(-t * 14) * vol
        i0 = int((at + k * 0.11) * SR); j = min(len(out), i0 + n)
        if i0 < len(out):
            out[i0:j] += snd[: j - i0].astype(out.dtype)
    return out


def guess_mode(cfg: dict | None = None) -> bool:
    """BK 12/15 2주 시험(맞히기 한 줄·위기 7~10초·같은 소리). config style=guess."""
    return (os.environ.get("RAKSIL_STYLE") or (cfg if cfg is not None else _load(CFG, {})).get("style") or "") == "guess"


def face_track(ev: list[dict], total: float) -> list[tuple[float, float, str, float]]:
    """리액션 얼굴(몽글이) 구간 (시작, 끝, 표정, 크기). BK 12/10 '초반에 캐릭터 표정을 크게, 어려워질 때마다 긴장하는 얼굴'.
    0초에 크게 놀란 얼굴(0.9초) → 평소 얼굴은 구석에 작게 → 위기·감소 때 긴장 0.9초 → 판이 끝나면 놀람.
    게임 화면(0초 결과 장면)을 가리지 않게 왼쪽 아래 구석에만 둔다."""
    marks = sorted({round(e["t"], 2): ("shock" if e["kind"] == "end" else "tense")
                    for e in ev if e["kind"] in ("danger", "down", "end") and 0.9 < e["t"] < total - 0.2}.items())
    keep, last = [], -9.0   # 너무 자주 바뀌면 산만 → 2.5초 간격, 긴장은 3번까지(끝 놀람은 항상)
    for t, mood in marks:
        if mood == "shock" or (t - last >= 2.5 and sum(m == "tense" for _, m in keep) < 3):
            keep.append((t, mood)); last = t
    segs, cur = [(0.0, 0.9, "shock", 1.6)], 0.9
    for t, mood in keep:
        if t - 0.15 > cur:
            segs.append((cur, t - 0.15, "idle", 0.62))
        t0 = max(cur, t - 0.15)
        segs.append((t0, min(total, t0 + 0.9), mood, 1.1)); cur = min(total, t0 + 0.9)
    if cur < total:
        segs.append((cur, total, "idle", 0.62))
    return [s for s in segs if s[1] - s[0] > 0.05]


def face_png(mood: str, k: float, path: pathlib.Path, day_pal: int = 0) -> None:
    """1080x1920 투명 그림 왼쪽 아래에 몽글이 얼굴(k=크기). 오른쪽은 유튜브 좋아요·댓글 버튼이 가려서 왼쪽(5락실 스레드 결정 12/10).
    BK 가 고른 표정 그림(FACE_DIR/<표정>.png, 투명 배경)이 있으면 그것을, 없으면 코드 몽글이 그림을 쓴다."""
    from PIL import Image
    own = FACE_DIR / f"{mood}.png"
    if own.exists():
        with Image.open(own) as im:
            src = im.convert("RGBA")
        w = min(FACE_MAX_W, int(230 * k))
        spr = src.resize((w, max(1, round(src.height * w / src.width))), Image.LANCZOS)
    else:
        from . import raksil_meme as rm
        spr = rm.sprite(rm._atlas(), rm.PALS[day_pal % len(rm.PALS)], 2, None, mood, 0.62 * k)
    img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    if spr.width > FACE_MAX_W:
        spr = spr.resize((FACE_MAX_W, round(spr.height * FACE_MAX_W / spr.width)), Image.LANCZOS)
    img.alpha_composite(spr, (FACE_LEFT, FACE_BOTTOM - spr.height))
    img.save(path)


def seam_blend(src: pathlib.Path, dst: pathlib.Path, total: float, seam: float = SEAM) -> None:
    """영상 끝 seam 초 동안 첫 프레임을 서서히 겹친다(끝 → 처음이 한 장면처럼 이어짐)."""
    first = dst.with_name("first.png")
    _ff("-i", src, "-frames:v", "1", first)
    st = max(0.0, total - seam)
    _ff("-i", src, "-loop", "1", "-t", total, "-i", first, "-filter_complex",
        f"[1:v]format=rgba,fade=in:st={st:.2f}:d={seam}:alpha=1[f];[0:v][f]overlay=0:0:enable='gte(t,{st:.2f})'[o]",
        "-map", "[o]", "-t", total, *ENC, dst)


def write_wav(a, path: pathlib.Path) -> None:
    import wave
    import numpy as np
    x = (np.clip(a, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())


# ---------- 그림 ----------
def _font(size: int, jua: bool = False):
    from PIL import ImageFont
    f = JUA if jua else FONT
    if f.exists():
        return ImageFont.truetype(str(f), size)
    from .raksil_shorts import font
    return font(size)


def wrap(text: str, f, width: int) -> list[str]:
    words, out, cur = text.split(), [], ""
    for w in words:
        nxt = (cur + " " + w).strip()
        if cur and f.getlength(nxt) > width:
            out.append(cur); cur = w
        else:
            cur = nxt
    if cur:
        out.append(cur)
    return out


def caption_png(text: str, w: int, h: int, y: int, size: int = 64, box_w: int = 940):
    """화면 크기 투명 그림 + 아래쪽 자막 상자."""
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    f = _font(size, True)
    rows = wrap(text, f, box_w - 60)[:3]
    lh = int(size * 1.25)
    bh = lh * len(rows) + 40
    x0 = (w - box_w) // 2
    dr.rounded_rectangle([x0, y, x0 + box_w, y + bh], 28, fill=(14, 8, 40, 215), outline=CYAN + (255,), width=4)
    for k, s in enumerate(rows):
        dr.text((w // 2, y + 20 + lh * k + lh // 2), s, font=f, fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
    return im


def short_top(title: str, sub: str):
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    if not sub:   # BK 12/15 '글 띠 최소': 맞히기 한 줄만 얇은 띠로
        dr.rectangle([0, 360, 1080, 480], fill=(10, 6, 30, 170))   # 게임 층수·점수 표시(위 300px) 아래 (감독관 12/15)
        dr.text((540, 420), title, font=_font(84), fill=YEL, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
        return im
    dr.rectangle([0, 150, 1080, 390], fill=(10, 6, 30, 190))
    dr.text((540, 230), title, font=_font(84), fill=YEL, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    dr.text((540, 330), sub, font=_font(48, True), fill=CYAN, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
    return im


def short_foot(site: str = "", label_y: int = 1880):
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    if site:  # 반복형(끝 카드 없음): 주소를 자막 아래 띠로 처음부터 끝까지 (BK 12/10)
        f = _font(40, True)
        w = dr.textlength(site, font=f) + 56
        dr.rounded_rectangle([540 - w / 2, 1530, 540 + w / 2, 1600], 35, fill=(12, 6, 32, 210), outline=(255, 210, 70, 255), width=3)
        dr.text((540, 1565), site, font=f, fill=(255, 220, 90), anchor="mm")
    label = "자동 플레이 실제 화면  |  AI 음성"
    f = _font(39 if label_y < 1800 else 30, True)   # 감독관 12/15 4회: 휴대폰에서 작음 → 1.3배
    if label_y < 1800:   # 게임 화면 위에 놓일 때는 반투명 바탕 (감독관 12/15: 대비 약함)
        w = dr.textlength(label, font=f) / 2 + 30
        dr.rounded_rectangle([540 - w, label_y - 30, 540 + w, label_y + 30], 28, fill=(10, 6, 30, 160))
    dr.text((540, label_y), label, font=f, fill=(200, 200, 230), anchor="mm", stroke_width=2, stroke_fill=(0, 0, 0))
    return im


def end_card(name: str, result: str):
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (1080, 1920)); dr = ImageDraw.Draw(im)
    for y in range(1920):
        k = y / 1920
        dr.line([(0, y), (1080, y)], fill=(int(14 + 30 * k), int(8 + 6 * k), int(34 + 40 * k)))
    dr.text((540, 640), name, font=_font(96), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    if result:
        dr.text((540, 790), result, font=_font(120), fill=YEL, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    dr.text((540, 1000), "이 기록, 넘을 수 있어요?", font=_font(64, True), fill=WHITE, anchor="mm")
    if SITE_ON_SCREEN:   # BK 12/11: 화면에 사이트 주소·권유 없음
        dr.text((540, 1180), "5락실에서 무료", font=_font(110), fill=PINK, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
        dr.text((540, 1330), "5raksil.com", font=_font(96, True), fill=CYAN, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
        dr.text((540, 1440), "설치 없이 바로 플레이", font=_font(52, True), fill=(220, 220, 240), anchor="mm")
    return im


# ---------- 조립 ----------
def _ff(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


ENC = ["-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p"]


def overlay_chain(base: str, n_first: int, cues: list[dict], tag: str = "c") -> tuple[str, str]:
    """[base] 위에 자막 그림(입력 n_first..)을 시각별로 얹는 filter 문자열."""
    parts, cur = [], base
    for k, c in enumerate(cues):
        nxt = f"{tag}{k}"
        parts.append(f"[{cur}][{n_first + k}:v]overlay=0:0:enable='between(t,{c['t']:.2f},{c['end'] + 0.25:.2f})'[{nxt}]")
        cur = nxt
    return ";".join(parts), cur


def pick_bgm(seed: str) -> pathlib.Path | None:
    tracks = sorted(BGM.glob("*.mp3"))
    if not tracks:
        return None
    return tracks[sum(map(ord, seed)) % len(tracks)]


def mix_audio(voice_wav: pathlib.Path, total: float, out: pathlib.Path, bgm: pathlib.Path | None, bgm_vol: float = 0.16,
              fade: bool = True) -> None:
    """음성 + 작게 깔리는 BGM(음성이 나올 때 더 줄어듦)."""
    if bgm is None:
        _ff("-i", voice_wav, "-af", f"apad,atrim=0:{total}", "-ar", SR, out)
        return
    _ff("-i", voice_wav, "-stream_loop", "-1", "-i", bgm, "-filter_complex",
        f"[1:a]atrim=0:{total},volume={bgm_vol}" + (f",afade=t=out:st={max(0, total - 2)}:d=2" if fade else "") + ",aformat=channel_layouts=stereo[b];"
        f"[0:a]apad,atrim=0:{total},aformat=channel_layouts=stereo,asplit[v][sc];"
        "[b][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[bd];"
        "[v][bd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]",
        "-map", "[a]", "-ar", SR, out)


def climax_t(rec: pathlib.Path, start: int, secs: float) -> float | None:
    """절정(판이 끝나는 순간, 없으면 마지막 위기) 시각 — 구간 시작부터의 초."""
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    ev = moments(info.get("timeline") or [], start, start + int(secs * FPS))
    end = [e["t"] for e in ev if e["kind"] == "end"]
    danger = [e["t"] for e in ev if e["kind"] in ("danger", "down")]
    return end[0] if end else (danger[-1] if danger else None)


def render_short(rec: pathlib.Path, game: dict, out: pathlib.Path, lines: list[dict] | None = None,
                 start: int = 0, secs: float | None = None, end_secs: float = 3.5, hook: str | None = None,
                 tease_at: float | None = None, loop: bool = False) -> dict:
    """세로 쇼츠: [절정 미리보기 1.6초 + hook] + 실제 녹화(1080x1920) + 위 제목 띠 + 자막 + 끝 카드. 음성 = 반응 해설 + 작은 BGM."""
    from PIL import Image
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    frames = sorted(rec.glob("f*.jpg"))
    secs = secs or min(45.0, (len(frames) - start) / FPS)
    if not lines:
        lines = script_for(game, rec, start, secs, "loop" if loop else "short")
        hook = hook if hook is not None else LAST.get("hook", "")
    tmp = out.parent / (out.stem + "-parts"); tmp.mkdir(parents=True, exist_ok=True)
    if not lines:
        raise RuntimeError("해설 대본 없음 (AI 대본 실패) → 이 쇼츠는 만들지 않음")
    # BK 12/10 '시청률 200% 이상': loop = 미리보기·끝 카드·끝 말 없이 마지막 장면이 첫 장면으로 이어지는 반복형
    cl = None if loop else (tease_at if tease_at is not None else climax_t(rec, start, secs)) if hook else None
    tease = TEASE if cl is not None else 0.0
    tease_f = start + max(0, int((cl - 1.2) * FPS)) if cl is not None else start
    if tease:  # 미리보기 위 첫마디 + 플레이 대사는 그만큼 뒤로
        lines = [{"t": 0.05, "text": hook}] + [{"t": round(ln["t"] + tease, 2), "text": ln["text"]} for ln in lines]
    # BK 12/9 '사이트 방문이 2명뿐' → 끝 카드 위에서 사이트 주소를 말로도 또렷하게 (자막은 끝 카드가 대신)
    if loop:
        end_secs = 0.0
    elif SITE_ON_SCREEN:
        lines = lines + [{"t": round(tease + secs + 0.3, 2), "text": CTA}]
    total = tease + secs + end_secs
    if tts_provider() == "elevenlabs":   # 크레딧·키·목소리 먼저 확인 (모자라면 그날 쉼, 다른 목소리로 안 바꿈)
        el_check(2 * sum(len(speakable(ln["text"])) for ln in lines))
    voice, cues = voice_track(lines, total + (0.0 if loop else 3.0))  # 마지막 정리 한마디는 끝 카드 위로 이어져도 된다(끝 카드를 그만큼 늘림)
    if cues and not loop and cues[-1]["end"] + 0.6 > total:
        end_secs += cues[-1]["end"] + 0.6 - total
        total = tease + secs + end_secs
    voice = voice[: int(total * SR)]
    if loop and guess_mode():   # BK 12/15: 같은 시작(동전)·같은 끝 소리
        voice = add_outro(add_coin(voice), max(0.0, total - 0.62))
    elif loop:   # 소리 상표: 반복마다 0초에 같은 짧은 종소리(채널을 소리로 기억, 0초부터 소리)
        voice = add_chime(voice)
    write_wav(voice, tmp / "voice.wav")
    top = tmp / "top.png"
    # 반복형: 위 띠 큰 글씨 = 0초부터 보이는 질문(hook, 12자 안팎) — 기획안 '1초 안에 볼 이유 약속'. 없으면 게임 이름
    band = (hook or "").strip() if loop and hook and len(hook.strip()) <= 16 else ""
    short_top(band or game.get("short_title") or game["name"], "" if guess_mode() and loop else game.get("short_sub", "AI 해설과 함께 보는 한 판")).save(top)
    foot = tmp / "foot.png"
    # 가로·정사각 화면(끊어진 하늘·네온 듀얼, 12/9)은 게임이 가운데 띠에만 있으니 자막은 게임 아래, 제목 띠는 끝까지
    with Image.open(frames[start]) as im0:
        fw, fh = im0.size
    gh = min(1920, round(1080 * fh / fw))
    wide = gh <= 1300
    short_foot("", 1390 if (loop and guess_mode() and not wide) else 1880).save(foot)   # 2주 시험: 쇼츠 아래 제목 UI 에 안 가리게 자막 바로 위   # BK 12/11: 아래 주소 글씨 없음 (주소는 설명란에만)
    cap_y = (960 + gh // 2 + 40) if wide else 1420
    caps = []
    for k, c in enumerate(cues):
        p = tmp / f"cap{k:02d}.png"; caption_png(c["text"], 1080, 1920, cap_y).save(p); caps.append(p)
    last = info.get("timeline", [{}])[-1] if info.get("timeline") else {}
    res = f"{int(last['score']):,}{game.get('score_unit', '점')}" if _num(last.get("score")) else ""
    ec = tmp / "end.png"; end_card(game["name"], res).save(ec)
    # 제목 띠는 플레이 시작 뒤 3초까지만 (게임 위쪽 층수·점수 표시를 가리지 않게), 아래 'AI 음성' 표시는 끝까지
    faces = []
    if loop and FACES:   # 리액션 얼굴: 자막 그림들 뒤 입력으로 붙임
        ev = moments(info.get("timeline") or [], start, start + int(secs * FPS))
        for j, (t0, t1, mood, k) in enumerate(face_track(ev, secs)):
            fp = tmp / f"face{j:02d}.png"
            try:
                face_png(mood, k, fp, start)
            except Exception as e:  # noqa: BLE001  (몽글이 그림이 없으면 얼굴 없이)
                print(f"리액션 얼굴 없이: {e}", file=sys.stderr); faces = []; break
            faces.append({"t": t0, "end": t1 - 0.25, "p": fp})
    chain, cur = overlay_chain("v2", 3, cues)
    if faces:
        fchain, cur = overlay_chain(cur, 3 + len(caps), faces, "fc")
        chain = (chain + ";" + fchain) if chain else fchain
    n_tease = 3 + len(caps) + len(faces)
    src = "[0:v]trim=0:{s},setpts=PTS-STARTPTS[m0];".format(s=secs)
    if tease:
        src += (f"[{n_tease}:v]trim=0:{tease},setpts=PTS-STARTPTS,eq=saturation=1.25:contrast=1.08[t0];"
                "[t0][m0]concat=n=2:v=1:a=0[m1];")
    else:
        src += "[m0]null[m1];"
    flt = (src + "[m1]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x0c0620,setsar=1[v0];"
           + (f"[v0][1:v]overlay=x=0:y='if(lt(t,{band_drop(info, start, secs):.2f}),0,230)'[v1];" if loop and guess_mode() else "[v0][1:v]overlay=0:0[v1];" if wide else f"[v0][1:v]overlay=0:0:enable='between(t,{tease:.2f},{tease + 3.0:.2f})'[v1];")
           + "[v1][2:v]overlay=0:0[v2]"
           + (";" + chain if chain else ""))
    play = tmp / "play.mp4"
    tease_in = ["-framerate", FPS, "-start_number", tease_f, "-i", rec / "f%05d.jpg"] if tease else []
    _ff("-framerate", FPS, "-start_number", start, "-i", rec / "f%05d.jpg", "-loop", "1", "-i", top, "-loop", "1", "-i", foot,
        *sum((["-loop", "1", "-i", p] for p in caps), []), *sum((["-loop", "1", "-i", f["p"]] for f in faces), []), *tease_in,
        "-filter_complex", flt + f";[{cur}]trim=0:{tease + secs}[o]", "-map", "[o]", "-t", tease + secs, *ENC, play)
    endv = tmp / "end.mp4"
    if not loop:
        _ff("-loop", "1", "-i", ec, "-t", end_secs, "-vf", "fps=30,fade=in:0:6", *ENC, endv)
    lst = tmp / "list.txt"; lst.write_text(f"file '{play.resolve()}'\nfile '{endv.resolve()}'\n", encoding="utf-8")
    video = tmp / "video.mp4"
    if loop and guess_mode():   # 감독관 12/15: 겹쳐 녹이면 끝·첫 장면 잔상(탑 두 개) → 결과를 보여 준 뒤 그대로 끊음
        video = play
    elif loop:   # 끝 0.4초에 첫 프레임을 겹쳐 반복 이음새가 튀지 않게 (게임 쇼츠 반복형과 같은 방식)
        video = tmp / "video.mp4"
        seam_blend(play, video, tease + secs)
    else:
        _ff("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video)
    audio = tmp / "audio.wav"; mix_audio(tmp / "voice.wav", total, audio, pick_bgm(game["slug"]))
    _ff("-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out)
    meta = {"slug": game["slug"], "file": str(out), "secs": round(total, 1), "lines": cues, "result": res, "tease": tease}
    if loop:   # 올리기 전 점검표(길이·멈춤·이음새·0초 소리) — 기록만, 길이 초과면 아래 daily 에서 올리지 않음
        try:
            from .shorts_check import check
            meta["check"] = check(out)
        except Exception as e:  # noqa: BLE001
            print(f"점검표 검사 실패(올리기는 계속): {e}", file=sys.stderr)
    (tmp / "script.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    return meta


def game_info(slug: str) -> dict:
    rec = json.loads(REC_CFG.read_text(encoding="utf-8")).get(slug, {})
    meta = json.loads((GAMES / slug / "meta.json").read_text(encoding="utf-8"))
    return {"slug": slug, "name": meta["name"], "about": rec.get("about") or meta.get("description", ""),
            "unit": rec.get("final_unit", "점"), "score_unit": rec.get("score_unit", "점"),
            "search": search_kw(slug, meta)}


def search_kw(slug: str, meta: dict) -> str:
    """제목 맨 앞 검색어(BK 12/12 '제목을 검색에 걸리도록'): config search → meta title ' - ' 뒤 '무료 ○○ 게임'에서 '무료'·괄호 뺀 것."""
    kw = (_load(CFG, {}).get("search") or {}).get(slug)
    if kw:
        return kw
    tail = meta.get("title", "").split(" - ", 1)[-1]
    tail = " ".join(re.sub(r"\(.*?\)", "", tail).replace("무료", "").split())
    return tail if tail.endswith("게임") else "웹게임"


# ---------- 정기 해설 쇼츠 ----------
CFG = pathlib.Path("config/raksil_voice.json")
LOG = pathlib.Path("data/youtube/raksil_voice.json")
# 샘플(RAKSIL_VOICE_SAMPLE=1, BK 확인용): 늘 비공개, 기록은 따로 → 7일 간격·그날 편 계산에 안 섞임
SAMPLE_LOG = pathlib.Path("data/youtube/raksil_voice_samples.json")
UPLOADED = pathlib.Path("data/youtube/raksil_uploaded.json")   # 매일 밸런스·특별편(게임 팀) 기록
KST_H = 9


def _load(p: pathlib.Path, d):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return d


def candidates() -> list[str]:
    """해설 녹화가 되는 게임 (probe 가 있고 숨김 아님)."""
    rec = _load(REC_CFG, {})
    out = []
    for slug, r in sorted(rec.items()):
        if slug.startswith("_") or not isinstance(r, dict) or not r.get("probe"):
            continue
        meta = _load(GAMES / slug / "meta.json", {})
        if meta.get("name") and not meta.get("hidden") and not meta.get("unlisted") and not meta.get("down"):   # BK 12/10 숨긴 게임(unlisted)·12/13 잠시 내린 게임(down)은 해설 안 함
            out.append(slug)
    return out


GAP_DAYS = 7   # BK 12/10 '탑쌓기를 왜 월수금 3일이나 해 한 게임은 7일 이상 간격을 둬'


def recent_games(day, log: dict, uploaded: dict, gap: int = GAP_DAYS) -> set[str]:
    """day 기준 gap 일 안에 해설 쇼츠·특별편으로 나간 게임 (특별편 키: 'YYYY-MM-DD-special-<게임>[-…]')."""
    import datetime as dt
    out = set()
    for k, v in log.items():
        try:
            if 0 <= (day - dt.date.fromisoformat(k[:10])).days < gap and v.get("slug"):
                out.add(v["slug"])
        except ValueError:
            pass
    for k in uploaded:
        if "-special-" not in k:
            continue
        try:
            if 0 <= (day - dt.date.fromisoformat(k[:10])).days < gap:
                out.add(k.split("-special-", 1)[1].split("-")[0])
        except ValueError:
            pass
    return out


def pick_game(day, cfg: dict, log: dict, uploaded: dict) -> str | None:
    import datetime as dt
    """요일이 맞으면 가장 오래 안 나온 게임. 7일 안에 해설·특별편으로 나간 게임은 건너뛴다(BK 12/10)."""
    if day.weekday() not in cfg.get("days", [0, 2, 4]) or day.isoformat() in log:
        return None
    recent = recent_games(day, log, uploaded)   # BK 12/10 '한 게임은 7일 이상 간격' (특별편 포함)
    hold = {**(cfg.get("reserve") or {}), **{d: q.get("slug") for d, q in (cfg.get("queue") or {}).items() if isinstance(q, dict)}}
    for d, g in hold.items():   # 특별편·병맛 예약일 앞뒤 7일은 그 게임을 자동으로 안 고름
        try:
            if abs((day - dt.date.fromisoformat(d)).days) < GAP_DAYS:
                recent.add(g)
        except ValueError:
            pass
    used = [v.get("slug") for k, v in sorted(log.items())]
    pool = candidates()
    order = [g for g in cfg.get("games", []) if g in pool] or pool   # BK 12/7: 화면이 센 게임만 (config games 순서)
    games = [g for g in order if g not in recent]
    if not games:
        return None
    return sorted(games, key=lambda g: (max((i for i, u in enumerate(used) if u == g), default=-1), order.index(g)))[0]


def band_drop(info: dict, start: int, secs: float) -> float:
    """맞히기 띠를 아래로 내릴 시각(초). 감독관 12/15 3회: 결과 카드는 판 끝(mode) 약 1초 뒤 뜸 → 판 끝 0.5초 뒤에 내림.
    판 끝이 구간에 없으면 끝 1.5초 전."""
    over = next((r["f"] for r in info.get("timeline") or []
                 if r.get("mode") in ("dying", "over", "clear", "win", "lose") and start <= r["f"] < start + secs * FPS), None)
    t = (over - start) / FPS + 0.5 if over is not None else secs - 1.5
    return round(min(max(0.5, t), secs - 0.3), 2)


def crisis_window(rec: pathlib.Path, lo: float = 7.0, hi: float = 10.0, tail: float = 2.3) -> tuple[int, float]:
    """BK 12/15 2주 시험 A: 아슬아슬·실패·기록 한 순간만 7~10초, 첫 프레임부터 위기.
    끝 = 가장 센 순간(loop_window 와 같은 기준) + tail. 시작 = 그 앞 7~10초 안의 가장 이른 위기(danger/down) 순간, 없으면 끝-8.5초."""
    start0, secs0 = loop_window(rec, secs=hi, tail=tail)
    end = start0 + int(secs0 * FPS)
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    ev = moments(info.get("timeline") or [], max(0, end - int(hi * FPS)), end)
    base = max(0, end - int(hi * FPS))
    cands = [base + int(e["t"] * FPS) for e in ev if e["kind"] in ("danger", "down")]
    cands = [f for f in cands if lo * FPS <= end - f <= hi * FPS]
    # 감독관 12/15: 0초가 평범한 장면이었음 → 7초 이상 남기는 가장 늦은 위기에서 시작(더 아슬아슬한 쪽)
    start = (max(cands) - int(0.2 * FPS)) if cands else end - int(lo * FPS)
    start = max(0, start)
    if (end - start) < lo * FPS:
        end = start + int(lo * FPS)
    return start, round((end - start) / FPS, 2)


def loop_window(rec: pathlib.Path, secs: float = LOOP_SECS, tail: float = 2.5) -> tuple[int, float]:
    """반복형(13초) 구간: 가장 센 순간 + 2.5초에서 끝나게. 판 끝(mode) → 최고 기록(best) 가장 크게 오른 때 → 적 체력(foe) 가장 크게 깎인 때.
    아무것도 없으면 window() (움직임이 끝나는 곳). 끊어진 하늘·네온 듀얼처럼 판이 안 끝나는 게임용 (BK 12/10 모든 게임 루틴 쇼츠)."""
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    tl = info.get("timeline") or []
    n = len(sorted(rec.glob("f*.jpg")))
    peak = next((r["f"] for r in tl if r.get("mode") in ("dying", "over", "clear", "win", "lose")), None)
    for key, sign in (("best", 1), ("foe", -1)):
        if peak is not None:
            break
        jumps = [((r.get(key) - p.get(key)) * sign, r["f"]) for p, r in zip(tl, tl[1:])
                 if _num(r.get(key)) and _num(p.get(key)) and (r[key] - p[key]) * sign > 0]
        if jumps:
            peak = max(jumps)[1]
    if peak is None or n == 0:
        return window(rec, secs, 75)
    end = min(n, peak + int(tail * FPS))
    start = max(0, end - int(secs * FPS))
    if start == 0:   # 센 순간이 앞쪽이면 뒤를 채워 길이를 맞춤
        end = min(n, int(secs * FPS))
    return start, round((end - start) / FPS, 2)


def window(rec: pathlib.Path, longest: float = 42.0, tail: int = 45) -> tuple[int, float]:
    """움직임이 끝난 뒤 1.5초까지, 최대 longest 초. 판이 끝나는 장면(무너짐·충돌)이 들어가게 끝에서부터 자른다."""
    from .raksil_longform import motion_end
    frames = sorted(rec.glob("f*.jpg"))
    end = min(len(frames), motion_end(frames) + tail)
    secs = min(longest, end / FPS)
    return max(0, end - int(secs * FPS)), round(secs, 2)


def short_meta(game: dict, day, title: str, secs: float) -> dict:
    kw = game.get("search") or "웹게임"
    hook = title or f"{kw}, 왜 자꾸 한 판 더 하게 될까?"
    if not hook.replace(" ", "").startswith(kw.replace(" ", "")):   # BK 12/12: 제목은 검색어로 시작
        hook = f"{kw} {hook}"
    tag = f"yt-voice-{game['slug']}"[:24]
    url = f"https://5raksil.com/games/{game['slug']}?s={tag}"
    return {
        "title": f"{hook} | 무료 웹게임 {game['name']} #shorts"[:100],
        "description": "\n".join([
            f"5락실 '{game['name']}'의 재미 비밀을 실제 플레이 화면으로 풀어 봤어요.",
            "설치·가입 없이 PC와 휴대폰에서 바로 할 수 있어요.", "", f"▶ 바로 하기: {url}", "",
            ("게임 화면은 자동 플레이(봇) 실제 녹화예요. 해설은 게임을 만든 BK의 목소리를 AI로 복제해 읽었어요."
             if tts_provider() == "elevenlabs" and el_is_bk() else
             "게임 화면은 자동 플레이(봇) 실제 녹화이고, 해설은 AI 음성이에요. 말하는 숫자는 그 판의 실제 기록이에요."), "",
            f"#5락실 #웹게임 #무료게임 #{game['name'].replace(' ', '')}"]),
        "tags": [kw, "5락실", game["name"], "웹게임", "무료게임", "게임해설", "브라우저게임", "shorts"],
    }


def publish_at(day, cfg: dict):
    import datetime as dt
    h, m = cfg.get("time", [12, 30])
    return dt.datetime.combine(day, dt.time(h, m), dt.timezone(dt.timedelta(hours=KST_H)))


def upload_short(day, slug: str, video: pathlib.Path, meta: dict, lines: list, cfg: dict) -> int:
    """visibility: private = 비공개(BK 확인용, 처음 2편) / schedule = 그날 12:30 공개 예약."""
    import datetime as dt
    from .youtube import access_token, summary, upload
    sample = os.environ.get("RAKSIL_VOICE_SAMPLE") == "1"
    log_path = SAMPLE_LOG if sample else LOG
    if sample:   # 샘플은 비공개(BK 확인용). 병맛 편은 날짜를 주면 그날 공개 예약으로 바로 (BK 12/16 비공개 정리 뒤)
        cfg = {**cfg, "visibility": "schedule" if cfg.get("sample_schedule") else "private", "on": True}
    log = _load(log_path, {})
    if day.isoformat() in log and not sample:
        summary(f"해설 쇼츠 {day} 이미 올림"); return 0
    if os.environ.get("RAKSIL_YT_ENABLED", "").lower() != "true" or not cfg.get("on"):
        summary(f"해설 쇼츠 dry-run: {meta['title']}"); return 0
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        summary("5락실 유튜브 비밀값 없음 → 해설 쇼츠 업로드 안 함"); return 1
    tok = access_token(*(os.environ[k] for k in need))
    vis = cfg.get("visibility", "private")
    at = publish_at(day, cfg)
    status = {"privacyStatus": "private"}
    if vis == "schedule" and at > dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=10):
        status["publishAt"] = at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    elif vis == "schedule":
        status = {"privacyStatus": "public"}
    body = {"snippet": {"title": meta["title"], "description": meta["description"], "tags": meta["tags"],
                        "categoryId": "20", "defaultLanguage": "ko", "defaultAudioLanguage": "ko"},
            "status": {**status, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True, "embeddable": True}}
    r = upload(tok, body, video)
    try:
        from .yt_english import after_upload
        after_upload(tok, r["id"], body["snippet"], "raksil")
    except Exception as e:  # noqa: BLE001
        print(f"영어 제목 실패: {e}", file=sys.stderr)
    key = f"{day.isoformat()}-{slug}-{r['id']}" if sample else day.isoformat()
    log[key] = {"id": r["id"], "slug": slug, "title": meta["title"], "visibility": vis, "lines": [c["text"] for c in lines],
                "tts": tts_provider(), **({"comment": LAST["pin"]} if LAST.get("pin") else {}),
                **({"series": LAST["series"]} if LAST.get("series") else {}),
                **({"for_date": day.isoformat()} if sample and vis == "schedule" else {})}
    log_path.parent.mkdir(parents=True, exist_ok=True)
    log_path.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    when = f"{at:%m/%d %H:%M} 공개 예약" if "publishAt" in status else ("바로 공개" if status["privacyStatus"] == "public" else "비공개(BK 확인용)")
    msg = f"🎙 5락실 해설 쇼츠 업로드 ({when}): https://youtu.be/{r['id']} ({meta['title']})"
    summary(msg)
    try:
        from .claude_jobs import notify
        notify(msg)
    except Exception as e:  # noqa: BLE001
        print(f"텔레그램 알림 실패: {e}", file=sys.stderr)
    return 0


def publish_now(vid: str) -> int:
    """BK '올려' 뒤 비공개로 올린 편을 공개로 바꾼다 (raksil-voice-shorts 손 실행 publish 입력)."""
    from .youtube import VIDEOS_URL, access_token, api, get_video, summary
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        summary("5락실 유튜브 비밀값 없음 → 공개 전환 안 함"); return 1
    tok = access_token(*(os.environ[k] for k in need))
    st = get_video(tok, vid)["status"]
    keep = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids",
                               "containsSyntheticMedia") if k in st}
    api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {**keep, "privacyStatus": "public"}})
    ok = get_video(tok, vid)["status"].get("privacyStatus") == "public"
    log = _load(LOG, {})
    for v in log.values():
        if isinstance(v, dict) and v.get("id") == vid and ok:
            v["visibility"] = "public"
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    summary(f"해설 쇼츠 https://youtu.be/{vid} " + ("공개로 바꿈" if ok else "공개 전환 실패"))
    return 0 if ok else 1


def _yt_token():
    from .youtube import access_token
    need = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "RAKSIL_YT_REFRESH_TOKEN")
    if not all(os.environ.get(k) for k in need):
        return None
    return access_token(*(os.environ[k] for k in need))


def publish_queued(day) -> int:
    """config queue[날짜] = {id, slug, title}: 미리 비공개로 올린 편(병맛 동전 아재)을 그날 time 에 공개 예약하고 장부에 남긴다
    (7일 간격·고정 댓글이 다른 편과 똑같이 적용). BK 12/16 07:35 카드 '둘 다 번갈아 공개'."""
    import datetime as dt
    from .youtube import VIDEOS_URL, api, summary
    cfg = _load(CFG, {})
    q = (cfg.get("queue") or {}).get(day.isoformat())
    log = _load(LOG, {})
    if not q or day.isoformat() in log:
        summary(f"병맛 예약 {day}: 없음 또는 이미 올림"); return 0
    if os.environ.get("RAKSIL_YT_ENABLED", "").lower() != "true":
        summary(f"병맛 예약 dry-run: {q}"); return 0
    tok = _yt_token()
    if not tok:
        summary("5락실 유튜브 비밀값 없음 → 병맛 예약 안 함"); return 1
    # 그날로 예약해 올린 새 편이 샘플 장부에 있으면 그것을 쓴다 (config id 를 병합 없이 바꾸려고, 12/16 BK 비공개 삭제)
    fresh = [e["id"] for e in _load(SAMPLE_LOG, {}).values() if isinstance(e, dict) and e.get("for_date") == day.isoformat()]
    vid = fresh[-1] if fresh else q["id"]
    cur = (api(tok, "GET", f"{VIDEOS_URL}?part=snippet,status&id={vid}").get("items") or [{}])[0]
    sn, st = cur.get("snippet") or {}, cur.get("status") or {}
    if not cur:
        summary(f"병맛 예약 {day}: 영상 {vid} 없음(지워짐?) → 그날 쉼"); return 1
    if q.get("title") and sn:
        api(tok, "PUT", f"{VIDEOS_URL}?part=snippet", {"id": vid, "snippet": {
            "title": q["title"], "description": sn.get("description", ""), "tags": sn.get("tags", []),
            "categoryId": sn.get("categoryId", "20"), "defaultLanguage": sn.get("defaultLanguage", "ko"),
            "defaultAudioLanguage": sn.get("defaultAudioLanguage", "ko")}})
    at = publish_at(day, cfg)
    keep = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids",
                               "containsSyntheticMedia") if k in st}
    if at > dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=10):
        status = {**keep, "privacyStatus": "private", "publishAt": at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    else:
        status = {**keep, "privacyStatus": "public"}
    api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": status})
    from . import raksil_toon
    log[day.isoformat()] = {"id": vid, "slug": q.get("slug"), "title": q.get("title") or sn.get("title", ""),
                            "visibility": "schedule", "lines": [], "tts": "elevenlabs", "series": q.get("series", "toon"),
                            "comment": q.get("pin") or raksil_toon.PIN}   # 편마다 댓글 거리 (BK 12/17 댓글·공유 목표)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    when = f"{at:%m/%d %H:%M} 공개 예약" if "publishAt" in status else "바로 공개"
    msg = f"🎙 5락실 병맛 쇼츠 ({when}): https://youtu.be/{vid} ({log[day.isoformat()]['title']})"
    summary(msg)
    try:
        from .claude_jobs import notify
        notify(msg)
    except Exception as e:  # noqa: BLE001
        print(f"텔레그램 알림 실패: {e}", file=sys.stderr)
    return 0


def hold_video(vid: str) -> int:
    """공개 예약된 편을 비공개로 되돌리고(예약 취소) 장부에서 뺀다 → 그날 다시 계획됨. 지우지 않음(되돌릴 수 있음)."""
    from .youtube import VIDEOS_URL, api, get_video, summary
    tok = _yt_token()
    if not tok:
        summary("5락실 유튜브 비밀값 없음 → 보류 안 함"); return 1
    st = get_video(tok, vid)["status"]
    keep = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids",
                               "containsSyntheticMedia") if k in st}
    # 비공개 상태에서는 publishAt 을 빼도(None 이든 키를 빼든) 유튜브가 예약을 남김(12/20 두 번 확인).
    # publishAt 은 비공개에만 붙으므로 잠깐 '일부 공개'로 바꿔 예약을 지우고 곧바로 비공개로 되돌림(링크 없는 사람은 못 봄, 몇 초).
    if st.get("publishAt"):
        api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {**keep, "privacyStatus": "unlisted"}})
    res = api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {**keep, "privacyStatus": "private"}})
    st = res.get("status") or get_video(tok, vid)["status"]   # 다시 읽기는 캐시라 옛 예약이 보일 수 있어 PUT 응답으로 확인 (12/16)
    print(f"보류 뒤 상태: {st.get('privacyStatus')} / 예약 {st.get('publishAt')}")
    ok = st.get("privacyStatus") == "private" and not st.get("publishAt")
    log = _load(LOG, {})
    held = {k: v for k, v in log.items() if isinstance(v, dict) and v.get("id") == vid}
    for k in held:
        log.pop(k)
    HELD.write_text(json.dumps(sorted(held), ensure_ascii=False), encoding="utf-8")   # 워크플로 '업로드 기록 저장'이 main 장부에서도 뺌
    print(f"보류한 장부 칸: {held}")
    LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    summary(f"해설 쇼츠 https://youtu.be/{vid} " + ("비공개로 보류(예약 취소)" if ok else "보류 실패"))
    return 0 if ok else 1


HELD = pathlib.Path("/tmp/raksil_held_keys.json")


def move_video(vid: str, day) -> int:
    """예약된 병맛 편을 다른 날 12:30 으로 옮긴다 (BK 12/16 '게임은 겹치지 않게 순환식으로'). 제목·설명의 '동전 아재 #N' 도 그날 queue 제목에 맞춤."""
    import datetime as dt
    from .youtube import VIDEOS_URL, api, summary
    tok = _yt_token()
    if not tok:
        summary("5락실 유튜브 비밀값 없음 → 옮기지 않음"); return 1
    q = (_load(CFG, {}).get("queue") or {}).get(day.isoformat()) or {}
    cur = (api(tok, "GET", f"{VIDEOS_URL}?part=snippet,status&id={vid}").get("items") or [{}])[0]
    if not cur:
        summary(f"병맛 편 옮김 실패: {vid} 없음"); return 1
    sn, st = cur["snippet"], cur["status"]
    if q.get("title"):
        n = re.search(r"동전 아재 #(\d+)", q["title"])
        desc = re.sub(r"동전 아재 #\d+", f"동전 아재 #{n.group(1)}", sn.get("description", "")) if n else sn.get("description", "")
        api(tok, "PUT", f"{VIDEOS_URL}?part=snippet", {"id": vid, "snippet": {
            "title": q["title"], "description": desc, "tags": sn.get("tags", []), "categoryId": sn.get("categoryId", "20"),
            "defaultLanguage": sn.get("defaultLanguage", "ko"), "defaultAudioLanguage": sn.get("defaultAudioLanguage", "ko")}})
    at = publish_at(day, _load(CFG, {}))
    keep = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids",
                               "containsSyntheticMedia") if k in st}
    want = at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    res = api(tok, "PUT", f"{VIDEOS_URL}?part=status", {"id": vid, "status": {
        **keep, "privacyStatus": "private", "publishAt": want}})
    got = (res.get("status") or {}).get("publishAt", "")   # 다시 읽기는 캐시라 옛 시각이 나올 수 있어 PUT 응답으로 확인
    msg = f"병맛 편 옮김: https://youtu.be/{vid} → {got} (원함 {want}) ({q.get('title', '')})"
    summary(msg)
    try:   # 처음 올릴 때 텔레그램 알림이 갔으니, 옮긴 날짜도 알려서 헷갈리지 않게 (BK 12/16)
        from .claude_jobs import notify
        notify(f"📅 5락실 예약 날짜 바뀜 ({day} 12:30): https://youtu.be/{vid}\n{q.get('title', '')}")
    except Exception as e:  # noqa: BLE001
        print(f"알림 못 보냄: {e}", file=sys.stderr)
    return 0 if got[:16] == want[:16] else 1


def main(argv: list[str]) -> int:
    import datetime as dt
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=KST_H))).date()
    if len(argv) >= 2 and argv[1] == "plan":   # → 'game: <slug>' 또는 'none'
        day = dt.date.fromisoformat(argv[2]) if len(argv) > 2 and argv[2] else today
        cfg = _load(CFG, {})
        q = (cfg.get("queue") or {}).get(day.isoformat())
        if cfg.get("on") and q and day.isoformat() not in _load(LOG, {}):   # BK 12/16 07:35 카드 '둘 다 번갈아': 병맛 편은 미리 올린 비공개를 그날 공개
            print(f"queued: {q['id']}"); return 0
        g = pick_game(day, cfg, _load(LOG, {}), _load(UPLOADED, {})) if cfg.get("on") else None
        if cfg.get("auto_until") and day.isoformat() > cfg["auto_until"]:   # BK 12/18: 12/26부터 개발일지 쇼츠(큐)만, 자동 광고형 멈춤
            g = None
        print(f"game: {g}" if g else "none")
        return 0
    if len(argv) >= 4 and argv[1] == "daily":  # daily <녹화폴더> <slug> [날짜]
        rec, slug = pathlib.Path(argv[2]), argv[3]
        day = dt.date.fromisoformat(argv[4]) if len(argv) > 4 and argv[4] else today
        game = game_info(slug)
        loop = bool(_load(CFG, {}).get("loop"))   # BK 12/10: 반복형(시청률 200%)
        if script_style() == "intro":   # BK 12/14 유튜버 소개형은 반복형이 아님(인사·소개가 들어감)
            loop = False
        start, secs = (crisis_window(rec) if guess_mode() else loop_window(rec)) if loop else window(rec)   # 반복형: 가장 센 순간 + 2.5초(마지막 한마디 자리)
        from . import raksil_ad
        if raksil_ad.ad_mode():   # BK 12/15 22:12~22:16 '그 시절 오락실 #N' 광고식 + 대충이 "당장 오락실로 와!"
            start, secs = crisis_window(rec)
            n, ep = raksil_ad.episode(_load(LOG, {}))
            out = pathlib.Path(f"media/raksil_voice/{day}-{slug}.mp4"); out.parent.mkdir(parents=True, exist_ok=True)
            try:
                m = raksil_ad.render_ad(rec, game, out, start, secs, ep)
            except RuntimeError as e:
                print(f"해설 쇼츠 쉼: {e}")
                return 0
            if m.get("check") and not m["check"].get("ok"):
                print(f"해설 쇼츠 쉼: 점검표 필수 항목 미달 {m['check'].get('fails')}")
                return 0
            meta = raksil_ad.ad_meta(game, n, f"{int(m['final'])}{game.get('unit', '')}" if _num(m.get("final")) else "")
            LAST["pin"] = raksil_ad.PIN; LAST["series"] = n
            (out.with_suffix(".json")).write_text(json.dumps({**meta, **m}, ensure_ascii=False, indent=1), encoding="utf-8")
            return upload_short(day, slug, out, meta, m["lines"], _load(CFG, {}))
        if loop:
            game["short_sub"] = LOOP_SUB_MAKER if tts_provider() == "elevenlabs" and el_is_bk() else LOOP_SUB
        out = pathlib.Path(f"media/raksil_voice/{day}-{slug}.mp4"); out.parent.mkdir(parents=True, exist_ok=True)
        try:
            m = render_short(rec, game, out, None, start, secs, loop=loop)
        except RuntimeError as e:
            print(f"해설 쇼츠 쉼: {e}")
            return 0
        if m.get("check") and not m["check"].get("ok"):
            print(f"해설 쇼츠 쉼: 점검표 필수 항목 미달 {m['check'].get('fails')}")
            return 0
        meta = short_meta(game, day, LAST.get("title", ""), secs)
        (out.with_suffix(".json")).write_text(json.dumps({**meta, **m}, ensure_ascii=False, indent=1), encoding="utf-8")
        return upload_short(day, slug, out, meta, m["lines"], _load(CFG, {}))
    if len(argv) >= 3 and argv[1] == "publish":  # publish <영상 id> / hold:<영상 id>
        a = argv[2].strip()
        if a.startswith("move:"):   # move:<영상 id>:<날짜>
            import datetime as dt
            _, vid, d = a.split(":", 2)
            return move_video(vid, dt.date.fromisoformat(d))
        return hold_video(a[5:]) if a.startswith("hold:") else publish_now(a)
    if len(argv) >= 2 and argv[1] == "queued":  # queued [날짜] — 그날 예약된 병맛 편 공개 예약
        day = dt.date.fromisoformat(argv[2]) if len(argv) > 2 and argv[2] else today
        rc = publish_queued(day)
        if day.weekday() == 4:   # 금요일에 주말 병맛 편도 미리 처리 → 주말엔 크론이 없어도 기록·고정 댓글이 남음 (12/17)
            q = _load(CFG, {}).get("queue") or {}
            for k in (1, 2):
                d2 = day + dt.timedelta(days=k)
                if d2.isoformat() in q:
                    publish_queued(d2)
        return rc
    if len(argv) >= 4 and argv[1] == "short":
        rec, slug = pathlib.Path(argv[2]), argv[3]
        out = pathlib.Path(argv[4]) if len(argv) > 4 else pathlib.Path(f"media/raksil_voice/{slug}-short.mp4")
        out.parent.mkdir(parents=True, exist_ok=True)
        sc = json.loads(pathlib.Path(argv[5]).read_text(encoding="utf-8")) if len(argv) > 5 else None
        lines, hook = (sc.get("lines"), sc.get("hook")) if isinstance(sc, dict) else (sc, None)
        start, secs = window(rec)
        if isinstance(sc, dict) and sc.get("secs"):
            start, secs = int(sc.get("start", 0)), float(sc["secs"])
        g = game_info(slug)
        if isinstance(sc, dict) and sc.get("sub"):
            g["short_sub"] = sc["sub"]
        meta = render_short(rec, g, out, lines, start, secs, hook=hook,
                            tease_at=sc.get("tease_at") if isinstance(sc, dict) else None,
                            loop=bool(isinstance(sc, dict) and sc.get("loop")))
        print(json.dumps(meta, ensure_ascii=False, indent=1))
        return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

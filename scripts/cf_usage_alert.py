"""5락실 Cloudflare 사용량 알림 (2026-11-14 BK: 트래픽 폭주 대비, 대시보드 대신 알림).

2026-12-24 BK 가 Workers Paid(월 $5)로 바꿈 → 12/26 부터 기준은 '한 달 포함량 ÷ 30'(하루 몫). 넘어도 멈추지 않고 추가 요금이 조금 붙을 수 있다.

3시간마다 GitHub Actions(.github/workflows/cf-usage.yml)가 실행한다.
- 오늘(UTC 0시 = 한국 오전 9시 기준) 사용량을 Cloudflare GraphQL 분석 API로 읽는다:
  Functions 요청, D1 읽기·쓰기, 방 서버 요청·시간. 어느 사이트(스크립트)의 요청인지도 기록에 남긴다.
- 하루 몫의 70%, 90%를 처음 넘을 때 텔레그램 봇이 BK 개인 대화로 알린다(같은 날 같은 단계는 한 번만).
- 5락실 API(/api/vote)가 응답하지 않아도 알린다.
- 텔레그램 설정이 아직 없으면 작업을 '실패'로 끝내서 GitHub가 BK에게 메일을 보내게 한다.

필요한 값(BK가 GitHub Settings > Secrets and variables > Actions 에서 직접 등록, 채팅·파일에 적지 않음):
  Secret CF_API_TOKEN       Cloudflare API 토큰(권한: Account Analytics: Read 하나만)
  Variable CF_ACCOUNT_ID    Cloudflare 계정 ID
  Secret TELEGRAM_BOT_TOKEN (이미 있음)
  Variable TELEGRAM_ADMIN_CHAT_ID  BK 개인 대화 번호(설정 모드로 확인)

설정 모드: python scripts/cf_usage_alert.py --setup
  → 봇에게 최근 /start 를 보낸 개인 대화를 찾아, 그 대화로 '번호'와 확인 메시지를 보낸다.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

# Workers Paid 한 달 포함량(계정 전체, developers.cloudflare.com/workers/platform/pricing 12/26 확인) ÷ 30
LIMITS = {
    "req": ("Functions 요청", 10_000_000 // 30),
    "read": ("D1 읽기(행)", 25_000_000_000 // 30),
    "write": ("D1 쓰기(행)", 50_000_000 // 30),
    # 같이 하기 방 서버(Durable Objects, raid-coop). 웹소켓으로 받은 메시지 20개 = 요청 1회(Cloudflare 요금 규칙).
    # 지표는 실제 개수라 20으로 나눈 값으로 본다.
    "do_req": ("방 서버 요청(메시지÷20)", 1_000_000 // 30),
    "do_gbs": ("방 서버 시간(GB-초)", 400_000 // 30),
}
LEVELS = (90, 70)
SITE = "https://5raksil.com"
STATE = pathlib.Path(os.environ.get("CF_USAGE_STATE", ".cfusage/sent.json"))
NOTE = (
    "월 $5 요금제에 든 양을 30일로 나눈 '하루 몫'과 비교한 값이에요. 넘어도 사이트는 멈추지 않고, "
    "이런 날이 한 달 내내 이어질 때만 추가 요금이 조금 붙어요. 하루 이틀이면 하실 일은 없어요."
)


def http(url: str, data: dict | None = None, headers: dict | None = None, timeout: int = 20) -> tuple[int, str]:
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(url, data=body, headers={"content-type": "application/json", "user-agent": "usage-check", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:  # 연결 실패
        return 0, str(e)


def gql(token: str, query: str, variables: dict) -> dict | None:
    st, txt = http("https://api.cloudflare.com/client/v4/graphql", {"query": query, "variables": variables}, {"authorization": f"Bearer {token}"})
    try:
        j = json.loads(txt)
    except ValueError:
        print(f"GraphQL 응답 오류 {st}: {txt[:200]}")
        return None
    if j.get("errors"):
        print("GraphQL 오류:", json.dumps(j["errors"], ensure_ascii=False)[:400])
    return j.get("data")


def usage(token: str, account: str, now: dt.datetime) -> dict[str, int | None]:
    """오늘(UTC) 사용량. 읽지 못한 항목은 None."""
    start = now.strftime("%Y-%m-%dT00:00:00Z")
    day = now.strftime("%Y-%m-%d")
    out: dict[str, int | None] = {"req": None, "read": None, "write": None, "do_req": None, "do_gbs": None}
    acc = '{ viewer { accounts(filter: {accountTag: $a}) { %s } } }'
    req = 0
    ok = False
    for ds in ("pagesFunctionsInvocationsAdaptiveGroups", "workersInvocationsAdaptive"):
        q = "query($a: string!, $s: Time!) " + acc % f"x: {ds}(limit: 1, filter: {{datetime_geq: $s}}) {{ sum {{ requests }} }}"
        d = gql(token, q, {"a": account, "s": start})
        try:
            rows = d["viewer"]["accounts"][0]["x"]
            req += sum(int(r["sum"]["requests"]) for r in rows)
            ok = True
        except (TypeError, KeyError, IndexError):
            pass
    out["req"] = req if ok else None
    # 어느 사이트·서버의 요청인지(12/26: 하루 4만~7만 건의 출처를 바로 보려고). 기록에만 남기고, 못 읽어도 그냥 지나간다.
    for ds in ("pagesFunctionsInvocationsAdaptiveGroups", "workersInvocationsAdaptive"):
        q = "query($a: string!, $s: Time!) " + acc % f"x: {ds}(limit: 20, filter: {{datetime_geq: $s}}) {{ dimensions {{ scriptName }} sum {{ requests }} }}"
        d = gql(token, q, {"a": account, "s": start})
        try:
            for r in d["viewer"]["accounts"][0]["x"]:
                print(f"  - {r['dimensions']['scriptName']}: {int(r['sum']['requests']):,}")
        except (TypeError, KeyError, IndexError):
            pass
    q = "query($a: string!, $d: Date!) " + acc % "x: d1AnalyticsAdaptiveGroups(limit: 100, filter: {date_geq: $d, date_leq: $d}) { sum { rowsRead rowsWritten } }"
    d = gql(token, q, {"a": account, "d": day})
    try:
        rows = d["viewer"]["accounts"][0]["x"]
        out["read"] = sum(int(r["sum"]["rowsRead"]) for r in rows)
        out["write"] = sum(int(r["sum"]["rowsWritten"]) for r in rows)
    except (TypeError, KeyError, IndexError):
        pass
    # 방 서버(Durable Objects). 휴면 웹소켓이라 받은 메시지가 invocations 의 requests 에 들어간다.
    q = "query($a: string!, $d: Date!) " + acc % "x: durableObjectsInvocationsAdaptiveGroups(limit: 100, filter: {date_geq: $d, date_leq: $d}) { sum { requests } }"
    d = gql(token, q, {"a": account, "d": day})
    try:
        rows = d["viewer"]["accounts"][0]["x"]
        out["do_req"] = -(-sum(int(r["sum"]["requests"]) for r in rows) // 20)
    except (TypeError, KeyError, IndexError, ValueError):
        pass
    # 실행 시간: activeTime(마이크로초) × 128MB. 조용할 땐 휴면이라 거의 0.
    q = "query($a: string!, $d: Date!) " + acc % "x: durableObjectsPeriodicGroups(limit: 100, filter: {date_geq: $d, date_leq: $d}) { sum { activeTime } }"
    d = gql(token, q, {"a": account, "d": day})
    try:
        rows = d["viewer"]["accounts"][0]["x"]
        out["do_gbs"] = round(sum(int(r["sum"]["activeTime"]) for r in rows) / 1e6 * 0.128)
    except (TypeError, KeyError, IndexError, ValueError):
        pass
    return out


def health() -> str | None:
    """5락실 API가 살아 있는지. 문제가 있으면 설명 문구."""
    st, txt = http(f"{SITE}/api/vote?ids=20990101-1")
    if st != 200:
        return f"5락실 서버 기능(API) 응답 {st or '없음'}"
    try:
        json.loads(txt)
    except ValueError:
        return "5락실 서버 기능(API)이 꺼져 있어요(정적 페이지만 나가는 중일 수 있음)"
    return None


def telegram(token: str, chat: str, text: str) -> bool:
    kst_h = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=9)).hour
    quiet = not (20 <= kst_h < 23)  # BK 12/12: 소리는 20~23시(KST)에만, 나머지는 소리 없이 (src/pipeline/api_check.quiet_now 와 같은 규칙)
    st, txt = http(f"https://api.telegram.org/bot{token}/sendMessage",
                   {"chat_id": chat, "text": text, "disable_web_page_preview": True, "disable_notification": quiet})
    if st != 200:
        print("텔레그램 전송 실패:", st, txt[:200])
    return st == 200


def setup(token: str) -> int:
    st, txt = http(f"https://api.telegram.org/bot{token}/getUpdates")
    if st == 409:  # 방문자 조회 웹훅(tg-webhook)이 켜져 있으면 getUpdates 가 막힌다
        print("::error::봇에 방문자 조회 웹훅이 켜져 있어 번호 찾기를 못 해요. Actions tg-webhook 을 delete 로 돌린 뒤 다시 하고, 끝나면 set 으로 다시 켜 주세요.")
        return 1
    try:
        ups = json.loads(txt).get("result", [])
    except ValueError:
        ups = []
    chats = {}
    for u in ups:
        m = u.get("message") or {}
        c = m.get("chat") or {}
        if c.get("type") == "private":
            chats[str(c["id"])] = c.get("first_name") or ""
    if not chats:
        print("::error::봇과의 개인 대화를 못 찾았어요. 텔레그램에서 @don3chon_alert_bot 을 열고 /start 를 보낸 뒤 다시 실행해 주세요.")
        return 1
    for cid in chats:
        telegram(token, cid, f"✅ 5락실 사용량 알림 연결 확인\n이 대화 번호: {cid}\nGitHub 저장소 Settings > Secrets and variables > Actions > Variables 에\nTELEGRAM_ADMIN_CHAT_ID = {cid}\n로 넣어 주세요.")
    print(f"개인 대화 {len(chats)}곳에 번호를 보냈어요.")
    return 0


def main() -> int:
    tg = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat = os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "").strip()
    if "--setup" in sys.argv:
        if not tg:
            print("::error::TELEGRAM_BOT_TOKEN 이 없어요.")
            return 1
        return setup(tg)
    now = dt.datetime.now(dt.timezone.utc)
    day = now.strftime("%Y-%m-%d")
    try:
        state = json.loads(STATE.read_text()) if STATE.exists() else {}
    except ValueError:
        state = {}
    if state.get("day") != day:
        state = {"day": day, "sent": []}

    msgs: list[str] = []
    cf_token, account = os.environ.get("CF_API_TOKEN", ""), os.environ.get("CF_ACCOUNT_ID", "").strip()
    if cf_token and account:
        u = usage(cf_token, account, now)
        for k, (name, limit) in LIMITS.items():
            v = u.get(k)
            if v is None:
                print(f"{name}: 읽지 못함")
                continue
            pct = v * 100 / limit
            print(f"{name}: {v:,} / {limit:,} ({pct:.1f}%)")
            for lv in LEVELS:
                if pct >= lv:
                    tag = f"{k}{lv}"
                    if tag not in state["sent"]:
                        state["sent"] += [f"{k}{x}" for x in LEVELS if x <= lv]
                        msgs.append(f"• {name} {pct:.0f}% ({v:,} / {limit:,})")
                    break
        if all(v is None for v in u.values()) and "readfail" not in state["sent"]:
            state["sent"].append("readfail")
            msgs.append("• 사용량을 읽지 못했어요. Cloudflare API 토큰(Account Analytics: Read)과 CF_ACCOUNT_ID 를 확인해 주세요.")
    else:
        print("CF_API_TOKEN/CF_ACCOUNT_ID 없음 → 사용량 확인은 건너뛰고 서버 응답만 확인")
    bad = health()
    if bad:
        print(bad)
        if "health" not in state["sent"]:
            state["sent"].append("health")
            msgs.append(f"• {bad}. 게임 화면은 그대로 열려요(순위·코인 저장만 멈춤).")

    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state))
    if not msgs:
        print("이상 없음")
        return 0
    kst = (now + dt.timedelta(hours=9)).strftime("%m/%d %H:%M")
    text = f"⚠️ 5락실 사용량 알림 ({kst} KST)\n" + "\n".join(msgs) + "\n\n" + NOTE
    print(text)
    if tg and chat and telegram(tg, chat, text):
        return 0
    # 텔레그램이 아직 없으면 실패로 끝내서 GitHub가 메일로 알리게 한다
    print("::error::" + text.replace("\n", " "))
    return 1


if __name__ == "__main__":
    sys.exit(main())

"""비용 대비 혜택 총괄 점검 (BK 12/13 '낸 비용의 모든 혜택을 최대로, 총괄하면서 지속적으로 피드백').

돈 안 드는 계산만 한다(API 호출 없음). 읽는 것:
  - data/api_usage/<회차 시작일>.json  API 크레딧 장부 (claude_jobs·credit_burn 이 적음)
  - config/paid_services.json         구독·크레딧 목록, 회차별 크레딧 금액(확인된 것만 상한에 씀)
  - data/cost/claude_usage.json        BK 가 본 Settings > Usage 기록 (주간 %, 5시간 한도 걸림, Duet 크레딧)
  - data/cost/elevenlabs_usage.json    점검 때 ElevenLabs account_get_usage 로 본 사용량 (BK 12/17 '아껴 써야 돼')
출력: 한국어 짧은 보고(마크다운). 총괄 에이전트(.claude/agents/cost-overseer.md)가 이걸로 저녁 정리 한 묶음을 쓴다.
기준: docs/COST_OVERSIGHT.md

  python -m pipeline.cost_review            # 오늘 기준 보고
  python -m pipeline.cost_review 2026-12-13 # 날짜 지정
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import sys

from . import claude_jobs as cj

ROOT = cj.ROOT
PAID = ROOT / "config/paid_services.json"
USAGE_LOG = ROOT / "data/cost/claude_usage.json"
ELEVEN_LOG = ROOT / "data/cost/elevenlabs_usage.json"

# 울트라 유지/하향 기준 (docs/COST_OVERSIGHT.md §2). Max 주간 한도 = 울트라의 절반(Pro 5배 vs 10배).
KEEP_PCT = 50      # 울트라 주간 사용량이 이 % 이상인 주가 있으면 Max 로는 그 주에 멈춘다 → 유지
DOWN_PCT = 40      # 2주 연속 이 % 이하(+5시간 한도에 걸릴 만큼 몰아 쓴 날 없음)면 Max 로도 20% 여유 → 하향 후보
WASTE_WARN = 0.10  # 회차 끝에 크레딧의 10% 넘게 남을 것 같으면 알림
WARN_DAYS = 14     # 이 날수 안으로 회차 끝이 오면 ⚠️ (그 전에는 남은 금액만)
URGENT_DAYS = 7    # 이 안이면 '오늘 저녁 쓸 곳 고르기'
JUDGE_WEEKDAYS = (0,)  # 주간 % 는 초기화(화 15:00 KST) 직전인 월요일에 본 것만 판정에 쓴다(BK 는 20시 뒤에만 봐서 화요일 화면은 늘 초기화 뒤 ≈0%)
DUET_UNTIL = "2027-01-09"  # Duet 크레딧이 주간 사용량을 대신 내는 마지막 날(1/8 23:59 PT = 1/9 16:59 KST)
FIRST_JUDGE = "2027-01-18"  # Duet 이 전혀 안 낀 첫 주(1/12 화 초기화~)의 마지막 월요일. 이 날부터 본 화면만 판정
FABLE_WARN = 60    # Fable 칸(주간 한도의 최대 50%)이 이 % 넘으면 어느 스레드를 Opus 로 바꿀지 알림 (12/13 코디네이터·BK 합의)

# BK 가 읽는 이름 (영어 작업 이름 대신)
JOB_KO = {"toon": "동전이 대본", "raksil": "5락실 밸런스 채점", "drafts": "새 글 초안", "fix": "글 고치기", "boost": "글 보강",
          "raksilrev": "5락실 공략 점검", "raksilq": "5락실 밸런스 질문", "polish": "글 손질", "review": "사이트 점검",
          "thin": "얇은 쪽 보강", "english": "영어 제목", "adsense": "애드센스 점검", "early": "쇼츠 2시간 반응",
          "shorts": "쇼츠 분석", "naver": "네이버 초안", "faq": "자주 묻는 질문", "raksilvoice": "5락실 해설 대본",
          "titles": "검색 제목", "check": "정책 검사", "gamecrit": "5락실 게임 비평", "econ": "경제 한 컷 대본", "bughunt": "5락실 코드 버그 찾기", "b60cards": "바닥부터 60일 2장 카드"}


def md(iso: str) -> str:
    d = dt.date.fromisoformat(iso)
    return f"{d.month}/{d.day}"


def _load(p: pathlib.Path, default):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def credit_status(today: dt.date) -> dict:
    rows = cj.load_ledger(today)
    start, end = cj.cycle_start(today), cj.spend_by(today)
    credit = cj.credit_usd(today)
    used = round(sum(r["usd"] for r in rows), 2)
    week = [r for r in rows if r.get("date", "") > (today - dt.timedelta(days=7)).isoformat()]
    per_day = round(sum(r["usd"] for r in week) / 7, 2)
    days_left = (end - today).days + 1  # 오늘 포함(만료는 다음 날 아침)
    forecast = used + per_day * days_left
    raw: dict[str, float] = {}
    for r in rows:
        raw[r["job"]] = raw.get(r["job"], 0) + r["usd"]
    by_job = {k: round(v, 2) for k, v in sorted(raw.items(), key=lambda x: -x[1])}  # 합친 뒤 한 번만 반올림
    return {"start": start.isoformat(), "end": end.isoformat(), "credit": credit, "used": used,
            "left": round(credit - used, 2), "per_day": per_day, "days_left": days_left,
            "waste": round(max(credit - forecast, 0), 2), "by_job": by_job}


def ultra_verdict(log: list[dict], api_used_usd: float, today: dt.date, default: str = "유지") -> dict:
    """주간 사용량 기록 + API 크레딧 사용으로 울트라 유지/하향을 숫자로 판단한다. judge=false 기록은 참고만."""
    def ok(r: dict) -> bool:
        seen = r.get("seen", r["week_of"])
        return (r.get("judge", True) and seen >= FIRST_JUDGE
                and dt.date.fromisoformat(seen).weekday() in JUDGE_WEEKDAYS)
    recent = sorted((r for r in log if ok(r)), key=lambda r: r["week_of"])[-4:]
    pcts = [r["weekly_pct"] for r in recent if r.get("weekly_pct") is not None]
    hit = any(r.get("hit_limit") for r in recent)
    hit_5h = any(r.get("hit_5h") for r in recent)
    # 울트라가 Max 보다 더 내는 100달러 중, 늘어난 API 크레딧(100달러)을 실제로 쓴 만큼은 돌려받은 셈
    credit_back = round(min(max(api_used_usd - 100, 0), 100), 2)
    extra = round(100 - credit_back, 2)
    if len(pcts) < 2 and default.startswith("하향"):
        v, why = f"기본은 {default}", "BK 12/13 '이번만 쓰고 Max 로 낮출 가능성이 높아'. 주간 %가 50% 넘는 주가 나오면 다시 봄"
    elif len(pcts) < 2:
        v = f"판단 보류 → 기본은 {default}"
        why = (f"판정에 쓸 주간 기록이 {len(pcts)}주뿐(2주 필요). {md(DUET_UNTIL)} 까지는 Duet 크레딧이 사용량을 대신 내서 주간 %가 낮게 나오므로 {md(FIRST_JUDGE)}(월) 화면부터 판정"
               if today.isoformat() < FIRST_JUDGE else f"판정에 쓸 주간 기록이 {len(pcts)}주뿐(2주 필요, 월요일 저녁에 본 화면만)")
    elif hit or max(pcts) >= KEEP_PCT:
        v, why = "유지", f"최근 최고 {max(pcts)}% (기준 {KEEP_PCT}%↑ 또는 한도 걸림) → Max 였으면 그 주에 멈춤"
    elif hit_5h:
        v, why = "유지", "주간은 낮지만 몰아 쓴 날 5시간 한도 수준까지 감 → Max 는 5시간 한도가 있어 멈춤"
    elif all(p <= DOWN_PCT for p in pcts[-2:]):
        v, why = "하향 추천(Max)", f"최근 2주 {pcts[-2]}%·{pcts[-1]}% (기준 {DOWN_PCT}%↓), 5시간 한도 걸린 날 없음 → Max 로도 여유"
    else:
        v, why = "유지(경계)", f"최근 {pcts[-1]}%, {DOWN_PCT}~{KEEP_PCT}% 사이 → 한 주 더 봄"
    return {"verdict": v, "why": why, "weeks": recent, "extra_usd": extra, "credit_back": credit_back}


def upcoming(paid: dict, today: dt.date, days: int = 14) -> list[str]:
    out = []
    for s in paid.get("subscriptions", []):
        for key, label in (("next_charge", "다음 결제"), ("decide_by", "유지 결정 마감")):
            if s.get(key):
                d = dt.date.fromisoformat(s[key])
                if key == "next_charge" and s.get("renews_day"):  # 지난 결제일이면 매달 같은 날로 다음 결제일 계산
                    while d < today:
                        d = (d.replace(day=1) + dt.timedelta(days=32)).replace(day=s["renews_day"])
                if 0 <= (d - today).days <= days:
                    out.append(f"{s['name']} {label} {d.month}/{d.day} (D-{(d - today).days})")
    for c in paid.get("credits", []):
        if c.get("until"):
            d = dt.date.fromisoformat(c["until"])
            if 0 <= (d - today).days <= days:
                out.append(f"{c['name']} 끝 {d.month}/{d.day} (D-{(d - today).days})")
    return out


def monthly_krw(paid: dict, claude: bool | None = None) -> int:
    """구독 월 합계(원). claude=True 면 Claude 구독만, False 면 나머지만."""
    rate = paid.get("krw_per_usd", 1450)
    subs = [s for s in paid.get("subscriptions", [])
            if claude is None or s["name"].startswith("Claude") == claude]
    return int(sum(s.get("krw_month") or s.get("usd_month", 0) * rate for s in subs))


def budget_lines(paid: dict) -> list[str]:
    """BK 12/13: Claude 구독은 Max 금액까지가 한도, 나머지 구독은 월 5만원 규칙."""
    rate = paid.get("krw_per_usd", 1450)
    out = []
    cap_usd = paid.get("claude_cap_usd_month", 100)
    claude = monthly_krw(paid, True)
    if claude > cap_usd * rate:
        out.append(f"Claude 구독 월 약 {round(claude / 10000)}만원 → 한도(Max, 월 {cap_usd}달러 약 {round(cap_usd * rate / 10000)}만원)를 넘음. 1/13 결제 전 Max 로.")
    other = monthly_krw(paid, False)
    budget = paid.get("budget_krw_month", 50000)
    if other > budget:
        out.append(f"Claude 밖 구독 월 약 {round(other / 10000)}만원 → 월 {budget // 10000}만원 예산을 넘음. 먼저 Meshy 해지.")
    return out


def eleven_lines(paid: dict, log: list[dict], today: dt.date) -> list[str]:
    """ElevenLabs 크레딧: 남은 양, 다음 초기화까지 하루 몫, 쇼츠 몇 편 남았는지, 한도 넘을 조짐 (BK 12/17)."""
    rule = next((c for c in paid.get("credits", []) if c["name"].startswith("ElevenLabs")), None)
    if not rule:
        return []
    if not log:
        return ["**ElevenLabs** 기록 없음 → 점검 때 account_get_usage 값을 data/cost/elevenlabs_usage.json 에 적기."]
    last = sorted(log, key=lambda r: r["seen"])[-1]
    used, limit = last["used"], last.get("limit", rule["monthly"])
    cap, per = rule.get("month_cap", limit), rule.get("per_short_cap", 800)
    reset = dt.date.fromisoformat(last.get("reset", rule["next_reset"]))
    seen = dt.date.fromisoformat(last["seen"])
    if seen < reset <= today:
        return [f"**ElevenLabs** {md(reset.isoformat())} 초기화가 지남 → 새 사용량 기록 필요(마지막 {md(last['seen'])} {used:,}/{limit:,})."]
    days = max((reset - today).days, 1)
    room = max(cap - used, 0)
    out = [f"**ElevenLabs** {md(last['seen'])} 기록 {used:,}/{limit:,} 사용({round(used * 100 / limit)}%), "
           f"우리 한도 {cap:,}까지 {room:,} 남음 → {md(reset.isoformat())} 초기화까지 하루 {room // days:,}, 쇼츠 약 {room // per}편(편당 {per} 이하)."]
    if used >= limit * rule.get("warn_pct", 70) / 100:
        out.append(f"⚠️ ElevenLabs {rule.get('warn_pct', 70)}% 넘음 → 해설 쇼츠 말고는 음성 생성 멈춤.")
    stale = (today - seen).days >= 4
    if stale:
        out.append("ElevenLabs 기록이 4일 넘음 → 이번 점검에서 account_get_usage 로 새로 적기.")
    return out


def _default(paid: dict) -> str:
    return next((s.get("default_verdict") for s in paid.get("subscriptions", []) if s.get("default_verdict")), "유지")


def report(today: dt.date | None = None) -> str:
    today = today or cj.today_kst()
    paid = _load(PAID, {})
    log = _load(USAGE_LOG, [])
    c = credit_status(today)
    lines = [f"## 비용 총괄 점검 {today.month}/{today.day}", "",
             f"**API 크레딧** {md(c['start'])}~{md(c['end'])} 회차: {c['credit']:.0f}달러 중 {c['used']:.2f}달러 사용, "
             f"{c['left']:.2f}달러 남음 (최근 7일 하루 {c['per_day']:.2f}달러, {md(c['end'])} 지나면 소멸)."]
    top = ", ".join(f"{JOB_KO.get(k, k)} {v:.2f}" for k, v in list(c["by_job"].items())[:4])
    if top:
        lines.append(f"많이 쓴 곳: {top}.")
    if c["days_left"] <= 0:
        lines.append(f"이 회차 남은 {c['left']:.2f}달러는 이미 소멸(Console 만료). 다음 회차부터 다시 셈.")
    elif c["waste"] > c["credit"] * WASTE_WARN and c["days_left"] <= WARN_DAYS:
        msg = f"⚠️ 이 속도면 약 {c['waste']:.2f}달러가 쓰이지 않고 사라짐."
        if c["days_left"] <= URGENT_DAYS:
            msg += " 남은 크레딧 묶음 작업 중 쓸 곳을 오늘 저녁에 고르셔야 함."
        else:
            msg += " 회차 끝 1주 전에 쓸 곳 후보를 올림."
        lines.append(msg)
    pend = [r for r in paid.get("claude_api_credit", []) if not r.get("confirmed", True)]
    for r in pend:
        lines.append(f"확인 필요: {md(r['from'])} 회차부터 크레딧 {r['usd']}달러인지(지금 상한은 확인된 {c['credit']:.0f}달러 기준). "
                     "https://console.anthropic.com/settings/billing 의 Credits 금액·만료일.")
    # Duet 크레딧 (매주 사라짐)
    duet = next((x for x in paid.get("credits", []) if x.get("usd_week")), None)
    last = sorted(log, key=lambda r: r.get("seen", r["week_of"]))[-1] if log else None
    if duet and today.isoformat() <= duet["until"]:
        seen = f"마지막 기록 {md(last.get('seen', last['week_of']))} {last['duet_used_usd']}/{duet['usd_week']}달러" if last and last.get("duet_used_usd") is not None else "기록 없음"
        lines.append(f"**Duet 크레딧** 주 {duet['usd_week']}달러, {duet['resets']} 사라짐, {md(duet['until'])}까지 ({seen}).")
    if last and last.get("fable_pct") is not None:
        f = last["fable_pct"]
        seen_d = last.get("seen", last["week_of"])
        when = md(seen_d) + (" 기록, 오래됨" if seen_d <= (today - dt.timedelta(days=7)).isoformat() else " 기록")
        if f > FABLE_WARN:
            lines.append(f"⚠️ **Fable 칸 {f}%** ({when}, 기준 {FABLE_WARN}%) → 화요일 초기화 전에 멈출 수 있음. 바꿀 순서: 나머지 5락실 게임 → 게임 6개 재검수 스레드를 Opus 로(에잇섬은 Fable 유지). 스레드 화면에서 BK 가 모델을 바꿈.")
        else:
            lines.append(f"Fable 칸 {f}% ({when}, 기준 {FABLE_WARN}% 아래).")
    lines.append("")
    changed = next((x for x in paid.get("subscriptions", []) if x.get("changed")), None)
    sub = next((x for x in paid.get("subscriptions", []) if x.get("decide_by")), None)
    if changed:
        lines.append(f"**Claude 구독:** {changed['changed']}")
    if sub:
        if c["credit"] >= 200:
            u = ultra_verdict(log, c["used"], today, _default(paid))
            lines += [f"**울트라 유지 판단: {u['verdict']}** — {u['why']}.",
                      f"울트라가 Max 보다 더 내는 100달러 중 이번 회차 API 로 돌려받은 몫 {u['credit_back']}달러 → 실질 추가 비용 {u['extra_usd']}달러."]
        else:
            u = ultra_verdict(log, 0, today, _default(paid))
            lines.append(f"**울트라 유지 판단: {u['verdict']}** — {u['why']}.")
            deadline = sub.get("decide_by")
        down = _default(paid).startswith("하향")
        need = 0 if down else max(2 - len(u["weeks"]), 0)
        mondays = None
        if deadline and today.isoformat() <= deadline:
            have = {r.get("seen") for r in u["weeks"]}
            first = max(today, dt.date.fromisoformat(FIRST_JUDGE))
            mondays = sum(1 for i in range((dt.date.fromisoformat(deadline) - first).days + 1)
                          if (first + dt.timedelta(days=i)).weekday() == 0 and (first + dt.timedelta(days=i)).isoformat() not in have)
            if need:
                lines.append(f"울트라 결정 마감 {md(deadline)}까지 판정에 쓸 월요일 화면 {mondays}번 남음({need}번 더 필요).")
        stale = not last or last.get("seen", last["week_of"]) <= (today - dt.timedelta(days=7)).isoformat()
        if down and deadline and today.isoformat() <= deadline:
            lines.append(f"할 일: {md(deadline)}까지 https://claude.ai/settings/billing 에서 Max 로 낮추기. 그 전까지 울트라 한도·Duet 크레딧·API 크레딧을 다 쓰자.")
        elif need and mondays == 0:
            lines.append(f"판정 기록이 모자란 채 마감이 옴 → 기본값({sub.get('default_verdict', '유지')})대로. {sub.get('decide_note', '')}".strip())
        elif stale:
            lines.append("BK 1분: **월요일 저녁** https://claude.ai/settings/usage 화면 한 장(주간 %, Fable 칸, Duet 크레딧, 5시간 한도에 걸린 적 있는지). 월요일 화면만 울트라 판정에 쓰임.")
    elif last is None or last.get("seen", last["week_of"]) <= (today - dt.timedelta(days=7)).isoformat():
        lines.append("BK 1분: 저녁에 https://claude.ai/settings/usage 화면 한 장(주간 %, Fable 칸, Duet 크레딧). 한도에 걸리는지 보려고 씀.")
    eleven = eleven_lines(paid, _load(ELEVEN_LOG, []), today)
    if eleven:
        lines += [""] + eleven
    soon = upcoming(paid, today)
    if soon:
        lines += ["", "**다가오는 결제·결정:** " + " / ".join(soon)]
    over = budget_lines(paid)
    if over:
        lines += ["", "**예산:** " + " / ".join(over)]
    return "\n".join(lines)


def main(argv: list[str]) -> int:
    d = dt.date.fromisoformat(argv[0]) if argv else None
    print(report(d))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

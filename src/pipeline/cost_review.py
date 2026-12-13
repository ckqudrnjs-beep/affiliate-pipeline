"""비용 대비 혜택 총괄 점검 (BK 12/13 '낸 비용의 모든 혜택을 최대로, 총괄하면서 지속적으로 피드백').

돈 안 드는 계산만 한다(API 호출 없음). 읽는 것:
  - data/api_usage/<회차 시작일>.json  API 크레딧 장부 (claude_jobs·credit_burn 이 적음)
  - config/paid_services.json         구독·크레딧 목록, 회차별 크레딧 금액
  - data/cost/claude_usage.json        BK 가 본 Claude 주간 사용량(%) 기록 (Settings > Usage, 1분)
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

# 울트라 유지/하향 기준 (docs/COST_OVERSIGHT.md §2). Max 주간 한도 = 울트라의 절반(Pro 5배 vs 10배).
KEEP_PCT = 50      # 울트라 주간 사용량이 이 % 이상인 주가 있으면 Max 로는 그 주에 멈춘다 → 유지
DOWN_PCT = 40      # 2주 연속 이 % 이하면 Max 로도 20% 여유 → 하향 후보
WASTE_WARN = 0.10  # 회차 끝에 크레딧의 10% 넘게 남을 것 같으면 알림
WARN_DAYS = 14     # 회차 끝 14일 전부터 남는 돈이 크면 묶음 작업 후보를 고르자고 알림 (D-14·D-7)


def _load(p: pathlib.Path, default):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def credit_status(today: dt.date) -> dict:
    rows = cj.load_ledger(today)
    start, end = cj.cycle_start(today), cj.cycle_end(today)
    credit = cj.credit_usd(today)
    used = round(sum(r["usd"] for r in rows), 2)
    week = [r for r in rows if r.get("date", "") > (today - dt.timedelta(days=7)).isoformat()]
    per_day = round(sum(r["usd"] for r in week) / 7, 2)
    days_left = (end - today).days + 1  # 오늘 포함(만료는 다음 날 아침)
    forecast = round(used + per_day * days_left, 2)
    by_job: dict[str, float] = {}
    for r in rows:
        by_job[r["job"]] = round(by_job.get(r["job"], 0) + r["usd"], 2)
    return {"start": start.isoformat(), "end": end.isoformat(), "credit": credit, "used": used,
            "left": round(credit - used, 2), "per_day": per_day, "days_left": days_left,
            "waste": round(max(credit - forecast, 0), 2), "by_job": dict(sorted(by_job.items(), key=lambda x: -x[1]))}


def ultra_verdict(log: list[dict], api_used_usd: float, today: dt.date) -> dict:
    """주간 사용량 기록 + API 크레딧 사용으로 울트라 유지/하향을 숫자로 판단한다."""
    recent = sorted(log, key=lambda r: r["week_of"])[-4:]
    pcts = [r["weekly_pct"] for r in recent if r.get("weekly_pct") is not None]
    hit = any(r.get("hit_limit") for r in recent)
    # 울트라가 Max 보다 더 내는 100달러 중, 늘어난 API 크레딧(100달러)을 실제로 쓴 만큼은 돌려받은 셈
    credit_back = round(min(max(api_used_usd - 100, 0), 100), 2)
    extra = round(100 - credit_back, 2)
    if len(pcts) < 2:
        v, why = "판단 보류", f"주간 사용량 기록이 {len(pcts)}주뿐(2주 필요)"
    elif hit or max(pcts) >= KEEP_PCT:
        v, why = "유지", f"최근 최고 {max(pcts)}% (기준 {KEEP_PCT}%↑ 또는 한도 걸림) → Max 였으면 그 주에 멈춤"
    elif all(p <= DOWN_PCT for p in pcts[-2:]):
        v, why = "하향 추천(Max)", f"최근 2주 {pcts[-2]}%·{pcts[-1]}% (기준 {DOWN_PCT}%↓) → Max 로도 여유"
    else:
        v, why = "유지(경계)", f"최근 {pcts[-1]}%, {DOWN_PCT}~{KEEP_PCT}% 사이 → 한 주 더 봄"
    return {"verdict": v, "why": why, "weeks": recent, "extra_usd": extra, "credit_back": credit_back}


def upcoming(paid: dict, today: dt.date, days: int = 14) -> list[str]:
    out = []
    for s in paid.get("subscriptions", []):
        for key, label in (("next_charge", "다음 결제"), ("decide_by", "유지 결정 마감")):
            if s.get(key):
                d = dt.date.fromisoformat(s[key])
                if 0 <= (d - today).days <= days:
                    out.append(f"{s['name']} {label} {d.month}/{d.day} (D-{(d - today).days})")
    return out


def monthly_krw(paid: dict) -> int:
    rate = paid.get("krw_per_usd", 1450)
    return int(sum(s.get("krw_month") or s.get("usd_month", 0) * rate for s in paid.get("subscriptions", [])))


def report(today: dt.date | None = None) -> str:
    today = today or cj.today_kst()
    paid = _load(PAID, {})
    log = _load(USAGE_LOG, [])
    c = credit_status(today)
    u = ultra_verdict(log, c["used"], today)
    lines = [f"## 비용 총괄 점검 {today.month}/{today.day}", "",
             f"**API 크레딧** {c['start'][5:]}~{c['end'][5:]} 회차: {c['credit']:.0f}달러 중 {c['used']}달러 사용, "
             f"{c['left']}달러 남음 (최근 7일 하루 {c['per_day']}달러, {c['end'][5:].replace('-', '/')} 지나면 소멸)."]
    top = ", ".join(f"{k} {v}" for k, v in list(c["by_job"].items())[:4])
    if top:
        lines.append(f"많이 쓴 곳: {top}.")
    if c["waste"] > c["credit"] * WASTE_WARN:
        msg = f"⚠️ 이 속도면 약 {c['waste']}달러가 쓰이지 않고 사라짐."
        if c["days_left"] <= WARN_DAYS:
            msg += " 묶음 작업(credit-burn) 후보를 오늘 저녁에 고르셔야 함."
        lines.append(msg)
    lines += ["", f"**울트라 유지 판단: {u['verdict']}** — {u['why']}.",
              f"울트라가 Max 보다 더 내는 100달러 중 이번 회차 API 로 돌려받은 몫 {u['credit_back']}달러 → 실질 추가 비용 {u['extra_usd']}달러."]
    if not log or log[-1]["week_of"] < (today - dt.timedelta(days=7)).isoformat():
        lines.append("BK 1분: https://claude.ai/settings/usage 의 '주간' 막대 % 를 숫자로 알려 주세요(한도에 걸렸는지도).")
    soon = upcoming(paid, today)
    if soon:
        lines += ["", "**다가오는 결제·결정:** " + " / ".join(soon)]
    total = monthly_krw(paid)
    budget = paid.get("budget_krw_month", 50000)
    if total > budget:
        lines += ["", f"**예산:** 구독 합계 월 약 {total // 10000}만원 → 'BK 월 5만원' 규칙보다 큼. Claude 구독을 예산 밖으로 볼지 BK 결정 필요."]
    return "\n".join(lines)


def main(argv: list[str]) -> int:
    d = dt.date.fromisoformat(argv[0]) if argv else None
    print(report(d))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

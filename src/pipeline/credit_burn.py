"""남은 Claude API 크레딧으로 한 번만 돌리는 묶음 작업 (2026-11-28 BK '최대한 활용하자, 12월 1일 전에 많이 해놓자').

크레딧 만료는 12/14 09:00 KST(Console)지만 BK 요청대로 12/1 전에 돌린다. 모두 배치(50% 할인)로 한 번에 넣고,
결과는 PR 로만 나온다(BK 가 병합 = 승인). 주소(slug) 변경·삭제 없음(애드센스 심사 중).

작업 (python -m pipeline.credit_burn <작업> [인자]):
  boost    기존 글 24편 보강: 쓰기 → 편집장 검토·고침 2단계, 자동 검사 통과한 것만 → PR
  drafts   12월 새 글 초안 14편 (data/article_drafts/, 발행은 지금처럼 하루 1편 예약 작업이 초안을 다듬어서)
  review   색인 페이지 전체 품질 점검 보고서 (docs/reviews/) — 고치지 않음
  thin     얇은 페이지 보강: 레시피 20편(실수·보관·질문 칸) + 계산기 질문 12편(설명·팁·질문)
  raksilq  5락실 밸런스 질문 12/12~12/31 (하루 3개, 후보 5개 → 채점 → 3개)
  toon     동전이 대본 후보: claude_jobs.toon(target=날짜)  (인자: YYYY-MM-DD)
계획·비용: docs/CLAUDE_API_CREDIT.md '12/1 전 묶음 작업'.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import re
import subprocess
import sys
import time

from . import claude_jobs as cj
from .claude_jobs import OPUS, SONNET, ROOT, S, I, obj, arr

WAIT_MIN = 200       # 배치 한 묶음을 이만큼까지 기다린다 (워크플로 제한 330분 안)
RUN_MIN = 310        # 12/17: 한 작업이 배치를 여러 번 보내도(b60cards·econ 3번) 워크플로 330분 안에 끝나게, 시작부터 이만큼까지만 기다린다
_T0 = time.monotonic()
POLL_SEC = 30
EDITOR_RULES = "docs/ARTICLES_AUTO.md"


class Req:
    def __init__(self, cid: str, system: str, user: str, schema: dict, *, model: str = OPUS, effort: str = "high",
                 max_tokens: int = 32000):
        self.cid, self.system, self.user, self.schema = cid, system, user, schema
        self.model, self.effort, self.max_tokens = model, effort, max_tokens

    def params(self) -> dict:
        return dict(model=self.model, max_tokens=self.max_tokens, system=self.system,
                    messages=[{"role": "user", "content": self.user}],
                    output_config={"effort": self.effort, "format": {"type": "json_schema", "schema": self.schema}})


def ask_many(job: str, reqs: list[Req], need_each: float) -> dict[str, dict]:
    """요청 여러 개를 배치 하나로 넣고 끝날 때까지 기다린다. 성공한 것만 {custom_id: JSON}. 사용 금액은 장부에."""
    import anthropic
    if not reqs:
        return {}
    d = cj.today_kst()
    client = anthropic.Anthropic()
    reuse = _REUSE.get(job, [])
    if reuse:  # 이미 돈을 낸 배치 결과를 다시 읽는다(장부에 다시 적지 않음). REUSE_<JOB>=배치id,배치id (호출 순서대로)
        bid = reuse.pop(0)
        print(f"[{job}] 지난 배치 {bid} 결과 다시 읽기")
        return _results(client, job, bid, {r.cid: r for r in reqs}, d, record=False)
    if time.monotonic() > _T0 + RUN_MIN * 60:  # 실행 시간 상한이 지났으면 새 배치를 만들지 않는다(만들고 곧 취소해도 돈이 샘)
        raise cj.BudgetError(f"[{job}] 실행 {RUN_MIN}분 상한 지남 → 새 배치 안 만듦")
    cj.check_budget(d, job, need_each * len(reqs))
    # 자동 다시 보내기를 끈다: 응답만 끊기면 같은 배치가 두 번 생겨 하나는 장부에 안 남는다
    b = client.with_options(max_retries=0).beta.messages.batches.create(requests=[{"custom_id": r.cid, "params": r.params()} for r in reqs])
    print(f"[{job}] 배치 {b.id} 요청 {len(reqs)}개")
    deadline = min(time.monotonic() + WAIT_MIN * 60, _T0 + RUN_MIN * 60)
    canceled, errs = False, 0
    while True:
        try:
            if client.beta.messages.batches.retrieve(b.id).processing_status == "ended":
                break
            errs = 0
            if time.monotonic() > deadline:
                if canceled:  # 취소하고 10분이 지나도 안 끝남
                    break
                client.beta.messages.batches.cancel(b.id)
                print(f"[{job}] 기다림 상한(배치 {WAIT_MIN}분·실행 {RUN_MIN}분)에 닿아 취소 → 끝난 것만 씀")
                canceled, deadline = True, time.monotonic() + 600
        except anthropic.APIError as e:  # 상태 묻기 통신 오류로 돈 낸 배치를 잃지 않게
            errs += 1
            print(f"[{job}] 상태 확인 오류 {type(e).__name__} ({errs})")
            if errs > 20:
                raise
        time.sleep(POLL_SEC)
    return _results(client, job, b.id, {r.cid: r for r in reqs}, d)


_REUSE = {k[6:].lower(): [x.strip() for x in v.split(",") if x.strip()] for k, v in os.environ.items() if k.startswith("REUSE_")}


def _results(client, job: str, bid: str, by: dict, d: dt.date, record: bool = True) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for e in client.beta.messages.batches.results(bid):
        if e.result.type != "succeeded" or e.custom_id not in by:
            print(f"[{job}] {e.custom_id}: {e.result.type}")
            continue
        m = e.result.message
        usd = cj.record(d, job, by[e.custom_id].model, cj._usage(m), batch=True, bid=bid) if record else 0.0
        if m.stop_reason != "end_turn":
            print(f"[{job}] {e.custom_id}: {m.stop_reason} (${usd}) → 버림")
            continue
        text = "".join(x.text for x in m.content if getattr(x, "type", "") == "text")
        try:
            out[e.custom_id] = json.loads(text)
        except json.JSONDecodeError:
            print(f"[{job}] {e.custom_id}: JSON 아님 → 버림")
    print(f"[{job}] 성공 {len(out)}/{len(by)}, 이번 작업 누적 ${cj.spent(d, job)}")
    return out


def jdump(p, data) -> None:
    p = ROOT / p
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def ctx() -> dict:
    from . import calcs
    arts = {json.loads(f.read_text(encoding="utf-8"))["slug"]: json.loads(f.read_text(encoding="utf-8"))
            for f in sorted((ROOT / "data/articles").glob("*.json"))}
    prods = {}
    for f in (ROOT / "data/products").glob("*.json"):
        p = json.loads(f.read_text(encoding="utf-8"))
        prods[p["slug"]] = p.get("name") or p.get("title") or p["slug"]
    calc = {c["slug"]: c.get("title") or c.get("name") or c["slug"] for c in calcs.CALCS}
    return {"arts": arts, "prods": prods, "calc": calc}


def links_text(c: dict) -> str:
    return ("[본문에서 쓸 수 있는 사이트 안 링크 — 이 목록 밖 주소는 쓰지 않는다]\n"
            + "\n".join(f"- calc/{k}.html ({v})" for k, v in c["calc"].items())
            + "\n" + "\n".join(f"- guide/{k}.html ({a['title']})" for k, a in c["arts"].items())
            + "\n- 상품 p/<slug>.html 은 아래 slug 만: " + ", ".join(sorted(c["prods"])))


ART = obj({"title": S, "desc": S, "body": S, "summary": S})
FIX = obj({"problems": arr(S), "title": S, "desc": S, "body": S})

WRITER_ROLE = ("너는 '돈 줍는 삼촌'(don3chon.com) 편집자다. 애드센스가 '가치가 별로 없는 콘텐츠'로 거절한 뒤라, 독자가 이 글 하나로 "
               "실제 결정을 내릴 수 있을 만큼 쓸모 있는 정보를 더한다. 아래 글 규칙을 그대로 지킨다.\n")
EDITOR_ROLE = ("너는 '돈 줍는 삼촌' 편집장이다. 아래 글 규칙으로 후보 글을 깐깐하게 검토한다: 계산이 사이트 기준(전기요금 규칙)과 맞는지 직접 "
               "다시 계산, 가정 숫자를 가정이라고 썼는지, 제목 금액에 조건이 있는지, 지어낸 체험·후기·별점, 기기 동작 단정, 건강 효능, "
               "같은 말 늘리기, 기계적 표현·말버릇, 목록 밖 링크·외부 링크. problems 에 찾은 문제를 한 줄씩(없으면 빈 목록), "
               "title·desc·body 에는 문제를 모두 고친 최종본을 낸다(문제가 없으면 그대로). 분량은 줄이지 않는다.\n")


def two_pass(job: str, items: list[tuple[str, str]], c: dict, need: float) -> dict[str, dict]:
    """[(id, 쓰기 지시)] → 쓰기(배치) → 편집장 검토·고침(배치). {id: {title, desc, body, summary, problems}}"""
    rules = (ROOT / EDITOR_RULES).read_text(encoding="utf-8")
    base = rules + "\n\n" + cj.ELECTRIC_RULE + "\n\n" + links_text(c)
    first = ask_many(job, [Req(i, WRITER_ROLE + base, u, ART) for i, u in items], need)
    second = ask_many(job, [Req(i, EDITOR_ROLE + base, json.dumps({"후보": {k: r[k] for k in ("title", "desc", "body")}},
                                                                   ensure_ascii=False), FIX)
                            for i, r in first.items()], need * 0.7)
    out = {}
    for i, r in first.items():
        f = second.get(i)
        out[i] = {**r, **({k: f[k] for k in ("title", "desc", "body")} if f and len(f["body"]) >= len(r["body"]) * 0.85 else {}),
                  "problems": (f or {}).get("problems", ["편집장 검토 못 받음"])}
    return out


# ---------- 1. 기존 글 보강 ----------
BOOST_TASK = ("[이번 일] 아래 기존 글을 보강한다. 주소(slug)는 그대로. 본문 목표 3,800~4,800자. 지금 맞는 내용은 살리고, 같은 말 늘리기 대신 "
              "새 정보로 채운다: ① 직접 계산한 표 1개 이상(전기요금은 위 기준으로 실제 계산, 가정은 표 아래 한 줄로), ② 집 크기·사용 시간·"
              "가족 수처럼 상황별 예시 2~3개, ③ 자주 하는 실수 3개 안팎과 바로잡는 법, ④ 오늘 해 볼 확인 순서. 소제목 수·순서·첫 소제목 "
              "방식은 다른 글과 다르게. 다른 글과 겹치는 표·계산은 다시 쓰지 말고 guide 링크로. 제목은 꼭 필요할 때만 고친다(제목 금액엔 "
              "조건). summary 에 무엇을 보강했는지 한 줄.")


def boost(today: dt.date | None = None) -> int:
    from . import articles
    today = today or cj.today_kst()
    c = ctx()
    items = []
    for slug, a in c["arts"].items():
        others = [o["title"] for k, o in c["arts"].items() if k != slug]
        items.append((slug, BOOST_TASK + "\n\n" + json.dumps({"글": {k: a.get(k) for k in ("slug", "title", "desc", "body")},
                                                               "다른 글 제목": others}, ensure_ascii=False)))
    res = two_pass("boost", items, c, need=0.25)
    new = dict(c["arts"])
    for slug, r in res.items():
        new[slug] = {**c["arts"][slug], "title": r["title"], "desc": r["desc"], "body": r["body"], "updated": today.isoformat()}
    changed, notes, skipped = [], [], []
    prods, calc_slugs, art_slugs = set(c["prods"]), set(c["calc"]), set(c["arts"])
    # 하나씩 넣어 보며 검사: 통과한 것만 남긴다(닮음 검사는 이미 받아들인 새 글들과 함께)
    accepted = dict(c["arts"])
    for slug in sorted(res, key=lambda s: -len(new[s]["body"])):
        cand = new[slug]
        if len(cand["body"]) <= len(c["arts"][slug]["body"]):
            skipped.append(f"- `{slug}`: 보강안이 더 짧아 건너뜀")
            continue
        errs = articles.validate(cand, prods, calc_slugs, art_slugs)
        errs += articles.similarity_problems(list({**accepted, slug: cand}.values()))
        if errs:
            skipped.append(f"- `{slug}`: 검사 실패 {errs[:2]}")
            continue
        accepted[slug] = cand
        jdump(f"data/articles/{slug}.json", cand)
        changed.append(f"data/articles/{slug}.json")
        notes.append(f"- `{slug}` {len(c['arts'][slug]['body']):,} → {len(cand['body']):,}자: {res[slug]['summary']}"
                     + (f" (편집장 고침 {len(res[slug]['problems'])}건)" if res[slug]["problems"] else ""))
    if not changed:
        print("보강 통과 0편")
        return 0
    body = (f"남은 API 크레딧으로 기존 글 {len(changed)}편을 보강했어요 (BK 11/28). 주소 그대로, 쓰기 → 편집장 검토 2단계, 자동 검사 통과분만.\n"
            "병합하면 바로 사이트에 반영돼요. 숫자는 편집장이 다시 계산했지만 한두 편 훑어봐 주세요.\n\n" + "\n".join(notes)
            + ("\n\n건너뜀:\n" + "\n".join(skipped) if skipped else "") + f"\n\n비용 ${cj.spent(today, 'boost')}")
    cj.open_pr(f"auto/boost-{today.isoformat()}", f"기존 글 {len(changed)}편 보강 (애드센스 재신청 준비)", body, changed)
    return 0


# ---------- 2. 12월 새 글 초안 ----------
DRAFT_N = int(os.environ.get("DRAFT_N", "14"))  # 12/5 두 번째 묶음: 1월분 15편
DRAFT_LABEL = os.environ.get("DRAFT_LABEL", "12월")
DRAFT_TASK = ("[이번 일] 아래 질문으로 새 글 초안을 쓴다. 형식(format)과 각도(angle)를 따른다. 분량·표·소제목 수는 주어진 shape 의 글 규칙 표를 그대로 따르고(긴가이드면 3,000자 이상), 직접 계산한 표나 단계별 "
              "예시 1개 이상. 제목·desc 는 검색하는 사람이 쓰는 말로. 이미 있는 글과 같은 질문·같은 표를 쓰지 않고, 비슷하면 guide 링크 + 다른 "
              "각도. 날짜에 묶이는 말(오늘, 이번 주)은 쓰지 않는다(발행일이 아직 안 정해짐). summary 에 slug 로 쓸 영문 소문자-하이픈 주소 하나만.")


def drafts(today: dt.date | None = None) -> int:
    from . import articles
    today = today or cj.today_kst()
    c = ctx()
    topics = cj.jload("data/article_topics.json")
    todo = [t for t in topics if not t.get("done") and not t.get("draft")][:DRAFT_N]
    items = [(f"t{i}", DRAFT_TASK + "\n\n" + json.dumps({"질문": t, "shape(겉모습, 글 규칙 표대로)": articles.SHAPES[i % len(articles.SHAPES)], "이미 있는 글 제목": [a["title"] for a in c["arts"].values()]},
                                                       ensure_ascii=False)) for i, t in enumerate(todo)]
    res = two_pass("drafts", items, c, need=0.25)
    prods, calc_slugs = set(c["prods"]), set(c["calc"])
    pool = list(c["arts"].values())
    changed, notes, skipped = [], [], []

    def build(i: int, t: dict, r: dict) -> tuple[dict, list[str]]:
        m = re.search(r"[a-z0-9]+(?:-[a-z0-9]+)+", r["summary"].lower())  # 11/29: 문장이 섞여도 주소 모양만 꺼낸다
        slug = (m.group(0) if m else "")[:60].strip("-") or f"draft-{today:%m%d}-{i}"
        if slug in c["arts"] or (ROOT / f"data/article_drafts/{slug}.json").exists():
            slug = f"{slug[:52]}-{today:%m%d}"
        a = {"slug": slug, "date": (today + dt.timedelta(days=3 + i)).isoformat(), "title": r["title"], "desc": r["desc"],
             "keywords": [], "body": r["body"], "products": [], "status": "draft", "topic": t["q"], "format": t.get("format", ""),
             "drafted": today.isoformat(), "shape": articles.SHAPES[i % len(articles.SHAPES)]}  # PR #435 글 모양 돌려 쓰기
        return a, articles.validate(a, prods, calc_slugs, set(c["arts"])) + articles.similarity_problems(pool + [a])

    # 11/29 첫 실행: 14편 모두 검사에서 떨어졌는데 이유가 안 남았다 → 이유를 찍고, 떨어진 글은 이유를 주고 한 번 더 고친다
    first = {i: build(i, t, res[f"t{i}"]) for i, t in enumerate(todo) if f"t{i}" in res}
    for i, (a, errs) in first.items():
        print(f"[drafts] {a['slug']}: {errs[:3] or '통과'}")
    bad = {i: (a, e) for i, (a, e) in first.items() if e}
    fixed = ask_many("drafts", [Req(f"f{i}", EDITOR_ROLE + (ROOT / EDITOR_RULES).read_text(encoding="utf-8") + "\n\n" + cj.ELECTRIC_RULE
                                   + "\n\n" + links_text(c),
                                   json.dumps({"자동 검사에서 걸린 점(모두 고칠 것)": e, "이 글의 shape(겉모습, 글 규칙 표대로)": a["shape"], "다른 글과 겹치면 그 문장·표를 새로 쓰거나 guide 링크로": True,
                                               "후보": {k: a[k] for k in ("title", "desc", "body")}}, ensure_ascii=False), FIX)
                               for i, (a, e) in bad.items()], need_each=0.2)
    for i, t in enumerate(todo):
        if i not in first:
            continue
        a, errs = first[i]
        if errs and f"f{i}" in fixed:
            f = fixed[f"f{i}"]
            a, errs = build(i, t, {**res[f"t{i}"], "title": f["title"], "desc": f["desc"], "body": f["body"]})
            print(f"[drafts] 고친 뒤 {a['slug']}: {errs[:3] or '통과'}")
        else:
            a, errs = build(i, t, res[f"t{i}"])  # pool 이 늘었으니 다시 검사
        r = {"title": a["title"], "body": a["body"]}
        slug = a["slug"]
        if errs:
            skipped.append(f"- {t['q']}: 검사 실패 {errs[:2]}")
            continue
        pool.append(a)
        jdump(f"data/article_drafts/{slug}.json", a)
        t["draft"] = slug
        changed.append(f"data/article_drafts/{slug}.json")
        notes.append(f"- [{t.get('format', '')}] {r['title']} ({len(r['body']):,}자) → `{slug}`")
    if not changed:
        return 0
    jdump("data/article_topics.json", topics)
    changed.append("data/article_topics.json")
    body = (f"{DRAFT_LABEL} 새 글 초안 {len(changed) - 1}편이에요 (BK 11/28·12/5). **발행은 지금처럼 하루 1편**: 매일 05:00 글 작업이 그날 질문에 초안이 있으면 "
            "그걸로 시작해 숫자·최근 글과 겹침을 다시 보고 올려요(docs/ARTICLES_AUTO.md). 사이트에는 병합해도 아무것도 안 보여요.\n\n"
            + "\n".join(notes) + ("\n\n건너뜀:\n" + "\n".join(skipped) if skipped else "") + f"\n\n비용 ${cj.spent(today, 'drafts')}")
    cj.open_pr(f"auto/drafts-{today.isoformat()}", f"{DRAFT_LABEL} 새 글 초안 {len(changed) - 1}편", body, changed)
    return 0


# ---------- 3. 사이트 전체 품질 점검 ----------
REVIEW = obj({"pages": arr(obj({"path": S, "score": I, "issues": arr(obj({"level": S, "issue": S, "fix": S}))}))})
REVIEW_SYS = ("너는 구글 애드센스 심사관이자 깐깐한 편집장이다. don3chon.com 페이지 본문을 읽고 페이지마다 score(1~10, 독자에게 쓸모 있는 정도)와 "
              "문제를 찾는다. level 은 '높음'(정책 위험·틀린 숫자·지어낸 체험·[광고] 표기 누락·제휴 링크 위주), '중간'(얇은 내용, 같은 말 반복, "
              "가정 숫자를 사실처럼, 다른 페이지와 거의 같음), '낮음'(문장·구성). fix 는 무엇을 어떻게 고칠지 한 줄. 전기요금은 아래 기준으로 직접 "
              "다시 계산해 본다. 문제가 없으면 issues 를 빈 목록으로.\n\n")
CHUNK = 5


def site_pages(out: str = "/tmp/site") -> list[tuple[str, str]]:
    subprocess.run([sys.executable, "-m", "pipeline.site", out], cwd=ROOT, check=True, capture_output=True,
                   env={**os.environ, "PYTHONPATH": str(ROOT / "src")})
    root = __import__("pathlib").Path(out)
    pages = []
    for u in re.findall(r"<loc>([^<]+)</loc>", (root / "sitemap.xml").read_text(encoding="utf-8")):
        path = re.sub(r"^https?://[^/]+/?", "", u)
        f = root / path
        if path == "" or f.is_dir():
            f = f / "index.html"
        if not f.exists():
            f = root / (path + ".html")
        if f.exists():
            h = f.read_text(encoding="utf-8")
            m = re.search(r"(?is)<main.*?</main>", h)
            pages.append((path or "/", cj.page_text(m.group(0) if m else h, limit=7000)))
    return pages


def review(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    pages = site_pages()
    chunks = [pages[i:i + CHUNK] for i in range(0, len(pages), CHUNK)]
    res = ask_many("review", [Req(f"c{n}", REVIEW_SYS + cj.ELECTRIC_RULE + "\n\n" + (ROOT / EDITOR_RULES).read_text(encoding="utf-8"),
                                  json.dumps([{"path": p, "text": t} for p, t in ch], ensure_ascii=False), REVIEW)
                              for n, ch in enumerate(chunks)], need_each=0.15)
    rows = [p for r in res.values() for p in r["pages"]]
    order = {"높음": 0, "중간": 1, "낮음": 2}
    issues = sorted(((order.get(i["level"], 3), p["path"], i) for p in rows for i in p["issues"]), key=lambda x: (x[0], x[1]))
    lines = [f"# don3chon 품질 점검 {today.isoformat()}", "",
             f"색인 페이지 {len(pages)}쪽 중 {len(rows)}쪽 점검 (Opus 5.5, 남은 크레딧 묶음 작업 BK 11/28). 이 보고서는 고치지 않고 목록만 만든다.", "",
             f"- 문제: 높음 {sum(1 for x in issues if x[0] == 0)} · 중간 {sum(1 for x in issues if x[0] == 1)} · 낮음 {sum(1 for x in issues if x[0] == 2)}",
             f"- 평균 점수 {sum(p['score'] for p in rows) / max(1, len(rows)):.1f}/10", "",
             "## 문제 목록", "", "| 정도 | 페이지 | 문제 | 고칠 점 |", "|---|---|---|---|"]
    cell = lambda s: str(s).replace("|", "/").replace("\n", " ")
    lines += [f"| {i['level']} | {p} | {cell(i['issue'])} | {cell(i['fix'])} |" for _, p, i in issues]
    lines += ["", "## 페이지 점수 (낮은 순)", "", "| 점수 | 페이지 |", "|---|---|"]
    lines += [f"| {p['score']} | {p['path']} |" for p in sorted(rows, key=lambda p: p["score"])]
    path = f"docs/reviews/site-quality-{today.isoformat()}.md"
    (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / path).write_text("\n".join(lines) + "\n", encoding="utf-8")
    top = [f"- [{i['level']}] {p}: {i['issue']}" for o, p, i in issues if o == 0][:15]
    cj.open_pr(f"auto/review-{today.isoformat()}", f"don3chon 품질 점검 보고서 {today.isoformat()}",
               f"보고서만 추가해요(사이트 변화 없음). 높음 문제부터:\n\n" + ("\n".join(top) or "- 높음 없음")
               + f"\n\n전체: `{path}` · 비용 ${cj.spent(today, 'review')}", [path])
    return 0


# ---------- 4. 얇은 페이지 보강 ----------
RECIPE_ADD = obj({"intro": S, "mistakes": arr(S), "storage": arr(S), "faq": arr(obj({"q": S, "a": S}))})
QADD = obj({"note": S, "tips": arr(S), "faq": arr(obj({"q": S, "a": S}))})
THIN_SYS = ("너는 '돈 줍는 삼촌' 편집자다. 애드센스 '가치가 별로 없는 콘텐츠' 거절 뒤 얇은 페이지를 보강한다. 친근한 ~해요체. 지어낸 체험·후기·"
            "건강 효능·브랜드 이름·링크 금지. 새 숫자는 주어진 값으로 계산할 수 있는 것만, 확실하지 않으면 숫자 없이 쓴다. 다른 페이지와 같은 "
            "문장을 돌려 쓰지 말고 이 메뉴·이 기기에만 맞는 구체적인 내용으로.\n")


def thin(today: dt.date | None = None) -> int:
    from . import recipes as RC
    today = today or cj.today_kst()
    recs = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in sorted((ROOT / "data/recipes").glob("*.json"))}
    qs = cj.jload("data/calc_questions.json")
    reqs = [Req(f"r-{k}", THIN_SYS + "[레시피] intro 는 지금 내용을 살려 2~4문장으로 다듬고, mistakes 3개(자주 하는 실수와 바로잡는 법), "
                "storage 2~3개(남은 재료·남은 음식 보관과 다음 메뉴로 돌려 쓰기), faq 3개(검색하는 사람이 묻는 말). 재료 양·원가는 바꾸지 않는다.",
                json.dumps({k2: r.get(k2) for k2 in ("name", "intro", "ingredients", "steps", "tips")}, ensure_ascii=False),
                RECIPE_ADD, effort="medium", max_tokens=16000) for k, r in recs.items() if not r.get("mistakes")]
    reqs += [Req(f"q-{q['slug']}", THIN_SYS + cj.ELECTRIC_RULE + "\n[계산기 질문 페이지] note 는 지금 설명을 살려 600~900자로(이 기기 전력이 "
                 "언제 커지고 작아지는지, 계산 가정의 의미, 우리 집에 맞게 바꿔 보는 법), tips 는 지금 것 포함 5개, faq 는 지금 것 포함 5개"
                 "(새 답의 숫자는 params 로 위 기준에 따라 계산한 것만).",
                 json.dumps({k2: q.get(k2) for k2 in ("h1", "name", "kind", "params", "note", "tips", "faq")}, ensure_ascii=False),
                 QADD, effort="high", max_tokens=16000) for q in qs if len(q.get("note", "")) < 600]
    res = ask_many("thin", reqs, need_each=0.08)
    changed, notes = [], []
    for k, r in recs.items():
        a = res.get(f"r-{k}")
        if not a or len(a["mistakes"]) < 2 or len(a["faq"]) < 2:
            continue
        cand = {**r, "intro": a["intro"] or r["intro"], "mistakes": a["mistakes"], "storage": a["storage"],
                "faq": [[f["q"], f["a"]] for f in a["faq"]], "updated": today.isoformat()}
        if "http" in json.dumps(cand, ensure_ascii=False):
            continue
        jdump(f"data/recipes/{k}.json", cand)
        changed.append(f"data/recipes/{k}.json")
        notes.append(f"- 레시피 `{k}`: 실수 {len(a['mistakes'])} · 보관 {len(a['storage'])} · 질문 {len(a['faq'])}")
    qn = 0
    for q in qs:
        a = res.get(f"q-{q['slug']}")
        if not a or len(a["note"]) <= len(q.get("note", "")) or "http" in json.dumps(a, ensure_ascii=False):
            continue
        q.update(note=a["note"], tips=a["tips"] or q["tips"], faq=[[f["q"], f["a"]] for f in a["faq"]] or q["faq"])
        qn += 1
        notes.append(f"- 질문 `q/{q['slug']}`: 설명 {len(a['note'])}자 · 팁 {len(q['tips'])} · 질문 {len(q['faq'])}")
    if qn:
        jdump("data/calc_questions.json", qs)
        changed.append("data/calc_questions.json")
    if not changed:
        return 0
    cj.open_pr(f"auto/thin-{today.isoformat()}", f"얇은 페이지 보강 (레시피·계산기 질문 {len(notes)}쪽)",
               "애드센스 재신청 준비: 1,000~1,900자이던 레시피·계산기 질문 페이지에 실수·보관·자주 묻는 질문을 더했어요(주소 그대로, 원가·가정 값 그대로).\n\n"
               + "\n".join(notes) + f"\n\n비용 ${cj.spent(today, 'thin')}", changed)
    return 0


# ---------- 5. 5락실 밸런스 질문 ----------
RQ = obj({"days": arr(obj({"date": S, "items": arr(obj({"a": S, "b": S, "note": S}))}))})
RQ_PICK = obj({"days": arr(obj({"date": S, "picks": arr(obj({"i": I, "score": I, "why": S}))}))})
RAKSIL_FROM = dt.date.fromisoformat(os.environ.get("RAKSIL_FROM", "2026-12-12"))  # 12/5: 1월분은 2027-01-01~01-31
RAKSIL_TO = dt.date.fromisoformat(os.environ.get("RAKSIL_TO", "2026-12-31"))
PER_DAY, CANDS = 3, 5
RAKSIL_SEASON = os.environ.get("RAKSIL_SEASON", "12월 말 연말·크리스마스·송년회·방학·추위")
# 묶음끼리는 서로의 질문을 못 보므로, 묶음마다 먼저 쓸 소재를 달리 줘서 비슷한 질문이 겹치지 않게 한다 (12/29)
RQ_THEMES = ["출퇴근·교통", "집안일·정리", "먹는 상황(메뉴 이름 논쟁 말고)", "여행·나들이", "잠·아침", "친구·약속", "직장·회의", "상상·초능력",
             "쇼핑·택배", "취미·운동", "연락·휴대폰", "학교·공부", "날씨·계절", "가족·이웃", "돈 쓰는 습관", "기다림·줄 서기", "옷·꾸미기", "실수·민망함"]


def raksilq(today: dt.date | None = None) -> int:
    from . import raksil_shorts as RS
    from .copy_rules import SENTENCE_RULE
    today = today or cj.today_kst()
    path = "playground/data/questions.json"
    qs = cj.jload(path)
    have = {q["date"] for q in qs}
    days = [RAKSIL_FROM + dt.timedelta(days=i) for i in range((RAKSIL_TO - RAKSIL_FROM).days + 1)]
    days = [d for d in days if d.isoformat() not in have]
    if not days:
        print("이미 다 있음")
        return 0
    sample = [{"a": q["a"], "b": q["b"], "note": q.get("note", "")} for q in qs[-15:]]
    used = [f"{q['a']} / {q['b']}" for q in qs]
    sys_w = (RS.REPLAN_SYS.split("몽글이(")[0] + "\n" + SENTENCE_RULE + "\n이번 일: 5락실 사이트·쇼츠의 '오늘의 밸런스게임' 질문을 날짜마다 "
             f"{CANDS}개씩 낸다. 형식은 아래 예시처럼 a·b 에 상황이 들어간 선택지(각 공백 포함 8~22자, a+b 합 44자 이하), note 는 무엇으로 갈리는지 한 "
             "문장(~요). " + RAKSIL_SEASON + " 같은 그 시기 장면은 하루 후보 가운데 하나까지만 쓰고(졸업·이사·명절 같은 소재가 달마다 여러 번 겹쳤음), 나머지는 입력의 '이 묶음에서 먼저 쓸 소재'에서 낸다. 같은 상황을 두 번 쓰지 않는다. 게임 이름·흔한 음식 논쟁 금지.\n"
             "예시: " + json.dumps(sample, ensure_ascii=False))
    blocks = [days[i:i + 5] for i in range(0, len(days), 5)]
    first = ask_many("raksilq", [Req(f"b{n}", sys_w, json.dumps({"dates": [d.isoformat() for d in b], "이 묶음에서 먼저 쓸 소재": [RQ_THEMES[(n * 5 + i) % len(RQ_THEMES)] for i in range(5)],
                                                                  "이미 쓴 질문(겹치지 않게)": used},
                                                                 ensure_ascii=False), RQ) for n, b in enumerate(blocks)], need_each=0.3)
    judge_sys = (sys_w.split("이번 일:")[0] + "\n너는 5락실 편집장이다. 날짜마다 후보를 채점(1~10: 진짜 고민됨·장면이 떠오름·처음 보는 사람도 바로 이해·"
                 f"친구에게 묻고 싶음)하고 가장 좋은 {PER_DAY}개의 번호(i, 0부터)를 고른다. 같은 날 세 질문은 소재가 서로 달라야 한다.")
    second = ask_many("raksilq", [Req(k, judge_sys, json.dumps(v, ensure_ascii=False), RQ_PICK, effort="medium") for k, v in first.items()],
                      need_each=0.1)
    added, notes = [], []
    for k, v in first.items():
        picks = {p["date"]: p["picks"] for p in second.get(k, {}).get("days", [])}
        for day in v["days"]:
            if day["date"] in have or day["date"] not in {d.isoformat() for d in days}:
                continue
            order = [p["i"] for p in sorted(picks.get(day["date"], []), key=lambda p: -p["score"])]
            order += [i for i in range(len(day["items"])) if i not in order]
            n = 0
            for i in order:
                if n >= PER_DAY or i >= len(day["items"]):
                    continue
                it = day["items"][i]
                a, b = " ".join(it["a"].split()), " ".join(it["b"].split())
                q = {"a": a, "b": b}
                if not a or not b or a == b or sum(RS.shorts_penalty(q)) or f"{a} / {b}" in used:
                    continue
                n += 1
                added.append({"id": f"{day['date'].replace('-', '')}-{n}", "date": day["date"], "a": a, "b": b, "note": it["note"].strip()})
                used.append(f"{a} / {b}")
            if n:
                have.add(day["date"])
                notes.append(f"- {day['date']}: " + " · ".join(f"{x['a']} vs {x['b']}" for x in added[-n:]))
    if not added:
        return 0
    added.sort(key=lambda x: x["id"])
    jdump(path, qs + added)
    cj.open_pr(f"auto/raksilq-{today.isoformat()}", f"5락실 밸런스 질문 {added[0]['date']}~{added[-1]['date']} ({len(added)}개)",
               f"남은 크레딧으로 미리 만든 질문이에요(날짜마다 후보 {CANDS}개 → 편집장 채점 → {PER_DAY}개). 사이트는 그날이 돼야 보이고, 쇼츠는 그날 질문에서 골라요.\n\n"
               + "\n".join(notes) + f"\n\n비용 ${cj.spent(today, 'raksilq')}", [path])
    return 0

# ======================================================================
# 12/5 두 번째 묶음 (BK 12/5 '이거 12월 14일 이전에 활용합시다' → 5가지 전부 진행)
# fix(돈삼촌 점검 보고서 고치기) · raksilrev(5락실 점검+공략 고치기) · drafts(1월 초안, DRAFT_N=15)
# raksilq(1월 질문, RAKSIL_FROM/TO) · faq(자주 묻는 질문 보강). 결과는 모두 PR(병합 = 승인), 주소 변경·삭제 없음.
# ======================================================================
REPORT = os.environ.get("REVIEW_REPORT") or "docs/reviews/site-quality-2026-11-29.md"  # 12/15: 새 점검 보고서로 fix 돌릴 때 워크플로 report 입력
_ROW = re.compile(r"^\| (높음|중간|낮음) \| ([^|]+?) \| (.*) \| (.*) \|$")


def report_issues(path: str = REPORT) -> dict[str, list[str]]:
    """점검 보고서 표 → {페이지: ['[정도] 문제 → 고칠 점', ...]} (높음·중간이 하나라도 있는 페이지만)"""
    out: dict[str, list[str]] = {}
    for line in (ROOT / path).read_text(encoding="utf-8").splitlines():
        m = _ROW.match(line.strip())
        if m:
            out.setdefault(m[2].strip(), []).append(f"[{m[1]}] {m[3]} → 고칠 점: {m[4]}")
    return {k: v for k, v in out.items() if any(x.startswith(("[높음]", "[중간]")) for x in v)}


FIX_ROLE = ("너는 '돈 줍는 삼촌'(don3chon.com) 편집장이다. 11/29 품질 점검 보고서에서 이 페이지에 나온 문제를 모두 고친다. 애드센스가 "
            "'가치가 별로 없는 콘텐츠'로 거절했고 12/15 재신청이라 정확성과 독창성이 가장 중요하다.\n"
            "- 보고서 숫자도 틀릴 수 있다: 숫자 지적은 주어진 기준으로 직접 다시 계산해 맞는 값으로 고친다. 가정 숫자는 가정이라고 쓴다.\n"
            "- 지어낸 체험(삼촌·조카가 실제로 한 일, '저도 처음엔', 반응 묘사)은 '예를 들어 ~라면' 같은 가정형·일반 설명으로 바꾼다.\n"
            "- 다른 글과 겹친다는 지적: 겹치는 표·문단은 줄이고 guide 링크 한 줄로, 줄어든 만큼 이 페이지만의 각도로 채운다.\n"
            "- 건강 효능·기기 동작 단정·브랜드 이름·외부 링크 금지. 주소(slug)·내부 링크 형식은 그대로. 분량은 줄이지 않는다.\n"
            "- changes(또는 problems)에 무엇을 고쳤는지 한 줄씩.\n")
RECIPE_FIX = obj({"changes": arr(S), "intro": S, "steps": arr(S), "tips": arr(S), "mistakes": arr(S), "storage": arr(S),
                  "faq": arr(obj({"q": S, "a": S}))})
QFIX = obj({"changes": arr(S), "h1": S, "title": S, "note": S, "tips": arr(S), "faq": arr(obj({"q": S, "a": S}))})


def _tlen(x) -> int:
    return len(json.dumps(x, ensure_ascii=False))


def fix(today: dt.date | None = None) -> int:
    from . import articles
    today = today or cj.today_kst()
    c = ctx()
    issues = report_issues()
    rules = (ROOT / EDITOR_RULES).read_text(encoding="utf-8")
    base = FIX_ROLE + rules + "\n\n" + cj.ELECTRIC_RULE + "\n\n" + links_text(c)
    recs = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in sorted((ROOT / "data/recipes").glob("*.json"))}
    qs = cj.jload("data/calc_questions.json")
    qby = {q["slug"]: q for q in qs}
    reqs, skipped = [], []
    for page, iss in issues.items():
        kind, _, slug = page.partition("/")
        if kind == "guide" and slug in c["arts"]:
            a = c["arts"][slug]
            reqs.append(Req(f"g-{slug}", base, json.dumps({"보고서 문제(모두 고칠 것)": iss, "글": {k: a.get(k) for k in ("slug", "title", "desc", "body")},
                                                          "다른 글 제목": [o["title"] for k, o in c["arts"].items() if k != slug]},
                                                         ensure_ascii=False), FIX, max_tokens=24000))
        elif kind == "recipe" and slug in recs:
            r = recs[slug]
            reqs.append(Req(f"r-{slug}", base + "\n[레시피] 재료 양·원가(ingredients)는 바꿀 수 없다(참고만). 글은 그 원가에 맞춘다.",
                            json.dumps({"보고서 문제(모두 고칠 것)": iss, "레시피": {k: r.get(k) for k in ("name", "ingredients", "intro", "steps", "tips", "mistakes", "storage", "faq")}},
                                       ensure_ascii=False), RECIPE_FIX, max_tokens=16000))
        elif kind == "q" and slug in qby:
            q = qby[slug]
            reqs.append(Req(f"q-{slug}", base + "\n[계산기 질문 페이지] params(계산 가정)는 바꿀 수 없다. 숫자는 params 로 위 기준에 따라 계산한 것만.",
                            json.dumps({"보고서 문제(모두 고칠 것)": iss, "페이지": {k: q.get(k) for k in ("h1", "title", "name", "kind", "params", "note", "tips", "faq")}},
                                       ensure_ascii=False), QFIX, max_tokens=16000))
        else:
            skipped.append(page)
    print(f"[fix] 고칠 페이지 {len(reqs)}개 (데이터 파일 밖: {skipped})")
    res = ask_many("fix", reqs, need_each=0.25)
    changed, notes, failed = [], [], []
    prods, calc_slugs, art_slugs = set(c["prods"]), set(c["calc"]), set(c["arts"])
    accepted = dict(c["arts"])
    for slug, a in c["arts"].items():
        r = res.get(f"g-{slug}")
        if not r:
            continue
        cand = {**a, "title": r["title"], "desc": r["desc"], "body": r["body"], "updated": today.isoformat()}
        errs = [] if len(cand["body"]) >= len(a["body"]) * 0.9 else [f"본문이 줄어듦 {len(a['body'])}→{len(cand['body'])}"]
        errs += articles.validate(cand, prods, calc_slugs, art_slugs)
        errs += articles.similarity_problems(list({**accepted, slug: cand}.values()))
        if errs:
            failed.append(f"- `guide/{slug}`: {errs[:2]}")
            continue
        accepted[slug] = cand
        jdump(f"data/articles/{slug}.json", cand)
        changed.append(f"data/articles/{slug}.json")
        notes.append(f"- `guide/{slug}`: " + "; ".join(r["problems"][:4]))
    for slug, rec in recs.items():
        r = res.get(f"r-{slug}")
        if not r:
            continue
        new = {"intro": r["intro"], "steps": r["steps"], "tips": r["tips"], "mistakes": r["mistakes"], "storage": r["storage"],
               "faq": [[f["q"], f["a"]] for f in r["faq"]]}
        old = {k: rec.get(k) for k in new}
        if "http" in json.dumps(new, ensure_ascii=False) or _tlen(new) < _tlen(old) * 0.9 or not new["steps"] or not new["intro"]:
            failed.append(f"- `recipe/{slug}`: 링크가 생겼거나 내용이 줄어듦")
            continue
        jdump(f"data/recipes/{slug}.json", {**rec, **new, "updated": today.isoformat()})
        changed.append(f"data/recipes/{slug}.json")
        notes.append(f"- `recipe/{slug}`: " + "; ".join(r["changes"][:4]))
    qn = 0
    for q in qs:
        r = res.get(f"q-{q['slug']}")
        if not r:
            continue
        new = {"h1": r["h1"] or q["h1"], "title": r["title"] or q["title"], "note": r["note"], "tips": r["tips"],
               "faq": [[f["q"], f["a"]] for f in r["faq"]]}
        old = {k: q.get(k) for k in new}
        if "http" in json.dumps(new, ensure_ascii=False) or _tlen(new) < _tlen(old) * 0.9 or not new["note"]:
            failed.append(f"- `q/{q['slug']}`: 링크가 생겼거나 내용이 줄어듦")
            continue
        q.update(new)
        qn += 1
        notes.append(f"- `q/{q['slug']}`: " + "; ".join(r["changes"][:4]))
    if qn:
        jdump("data/calc_questions.json", qs)
        changed.append("data/calc_questions.json")
    if not changed:
        print("고친 페이지 0개")
        return 0
    body = (f"11/29 품질 점검 보고서(`{REPORT}`)에서 높음·중간 문제가 나온 페이지 {len(notes)}쪽을 고쳤어요 (BK 12/5 남은 크레딧). "
            "틀린 숫자 다시 계산, 지어낸 경험담 → 가정형, 겹치는 내용 정리. 주소 그대로, 자동 검사 통과분만.\n\n" + "\n".join(notes)
            + ("\n\n못 고침(검사 실패):\n" + "\n".join(failed) if failed else "")
            + ("\n\n데이터 파일 밖이라 손으로 고칠 곳: " + ", ".join(f"`{p}`" for p in skipped) if skipped else "")
            + f"\n\n비용 ${cj.spent(today, 'fix')}")
    cj.open_pr(f"auto/fix-{today.isoformat()}", f"돈삼촌 점검 보고서 문제 {len(notes)}쪽 고치기 (애드센스 재신청 준비)", body, changed)
    return 0


# ---------- 5락실 점검 + 공략 고치기 ----------
RAKSIL_REVIEW_SYS = ("너는 구글 애드센스 심사관이자 깐깐한 편집장이다. 5raksil.com(무료 웹게임·밸런스게임 사이트, 캐릭터 몽글이)은 12/4 애드센스에서 "
                     "'가치가 별로 없는 콘텐츠'로 거절됐다. 페이지 본문을 읽고 페이지마다 score(1~10, 처음 온 사람에게 쓸모·재미가 있는 정도)와 "
                     "문제를 찾는다. level 은 '높음'(정책 위험·틀린 정보·지어낸 후기·내용이 거의 없음·다른 페이지와 사실상 같음), '중간'(얇은 설명, "
                     "같은 말 반복, 다른 페이지와 많이 겹침, 처음 온 사람이 무엇을 하는 곳인지 모름), '낮음'(문장·구성). fix 는 무엇을 어떻게 "
                     "고칠지 한 줄. 문제가 없으면 issues 를 빈 목록으로.\n")
RGUIDE = obj({"problems": arr(S), "title": S, "description": S, "body": S})
RGUIDE_SYS = ("너는 5락실(5raksil.com) 공략 편집장이다. 점검에서 이 공략 글에 나온 문제를 모두 고친다. 게임 안 숫자는 지금 글에 있는 것만 쓰고 "
              "새 숫자를 지어내지 않는다. 지어낸 후기·순위·사람 이야기 금지. 링크는 지금 글에 있는 주소만. 마크다운 형식(## 소제목, 표, > 인용) 유지. "
              "분량은 줄이지 않는다. 친근한 ~요체. problems 에 무엇을 고쳤는지 한 줄씩.\n")


def _front(md: str) -> tuple[dict, str]:
    m = re.match(r"(?s)^---\n(.*?)\n---\n(.*)$", md)
    if not m:
        return {}, md
    meta = {}
    for line in m[1].splitlines():
        k, _, v = line.partition(":")
        meta[k.strip()] = v.strip()
    return meta, m[2]


def raksil_pages(out: str = "/tmp/pgdist") -> list[tuple[str, str]]:
    subprocess.run([sys.executable, "build.py", out], cwd=ROOT / "playground", check=True, capture_output=True,
                   env={**os.environ, "PG_NO_STATS": "1"})
    root = __import__("pathlib").Path(out)
    pages = []
    for u in re.findall(r"<loc>([^<]+)</loc>", (root / "sitemap.xml").read_text(encoding="utf-8")):
        path = re.sub(r"^https?://[^/]+/?", "", u).rstrip("/")
        for f in (root / path / "index.html", root / f"{path}.html", root / "index.html" if not path else root / "_"):
            if f.is_file():
                h = f.read_text(encoding="utf-8")
                m = re.search(r"(?is)<main.*?</main>", h)
                pages.append((path or "/", cj.page_text(m.group(0) if m else h, limit=7000)))
                break
    return pages


def raksilrev(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    pages = raksil_pages()
    chunks = [pages[i:i + 4] for i in range(0, len(pages), 4)]
    res = ask_many("raksilrev", [Req(f"c{n}", RAKSIL_REVIEW_SYS, json.dumps([{"path": p, "text": t} for p, t in ch], ensure_ascii=False), REVIEW)
                                 for n, ch in enumerate(chunks)], need_each=0.15)
    rows = [p for r in res.values() for p in r["pages"]]
    order = {"높음": 0, "중간": 1, "낮음": 2}
    issues = sorted(((order.get(i["level"], 3), p["path"], i) for p in rows for i in p["issues"]), key=lambda x: (x[0], x[1]))
    cell = lambda s: str(s).replace("|", "/").replace("\n", " ")
    lines = [f"# 5락실 품질 점검 {today.isoformat()}", "",
             f"색인 페이지 {len(pages)}쪽 중 {len(rows)}쪽 점검 (Opus 5.5, 남은 크레딧 묶음 작업 BK 12/5). 공략 글(guide/)은 같은 PR 에서 고쳤고, 나머지는 목록만.", "",
             f"- 문제: 높음 {sum(1 for x in issues if x[0] == 0)} · 중간 {sum(1 for x in issues if x[0] == 1)} · 낮음 {sum(1 for x in issues if x[0] == 2)}",
             f"- 평균 점수 {sum(p['score'] for p in rows) / max(1, len(rows)):.1f}/10", "",
             "## 문제 목록", "", "| 정도 | 페이지 | 문제 | 고칠 점 |", "|---|---|---|---|"]
    lines += [f"| {i['level']} | {p} | {cell(i['issue'])} | {cell(i['fix'])} |" for _, p, i in issues]
    lines += ["", "## 페이지 점수 (낮은 순)", "", "| 점수 | 페이지 |", "|---|---|"]
    lines += [f"| {p['score']} | {p['path']} |" for p in sorted(rows, key=lambda p: p["score"])]
    rpath = f"docs/reviews/5raksil-quality-{today.isoformat()}.md"
    (ROOT / rpath).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / rpath).write_text("\n".join(lines) + "\n", encoding="utf-8")
    # 공략 글 중 높음·중간 문제가 있는 것만 고친다
    bypage: dict[str, list[str]] = {}
    for o, p, i in issues:
        bypage.setdefault(p.strip("/"), []).append(f"[{i['level']}] {i['issue']} → 고칠 점: {i['fix']}")
    targets = {}
    for p, iss in bypage.items():
        if p.startswith("guide/") and any(x.startswith(("[높음]", "[중간]")) for x in iss):
            f = ROOT / "playground/guides" / (p.split("/", 1)[1] + ".md")
            if f.exists():
                targets[f] = iss
    fixed = ask_many("raksilrev", [Req(f"g-{f.stem}", RGUIDE_SYS, json.dumps({"점검 문제(모두 고칠 것)": iss, "글": {
        "title": _front(f.read_text(encoding="utf-8"))[0].get("title", ""), "description": _front(f.read_text(encoding="utf-8"))[0].get("description", ""),
        "body": _front(f.read_text(encoding="utf-8"))[1]}}, ensure_ascii=False), RGUIDE, max_tokens=24000) for f, iss in targets.items()], need_each=0.25)
    changed, notes, failed = [rpath], [], []
    for f in targets:
        r = fixed.get(f"g-{f.stem}")
        if not r:
            continue
        meta, body = _front(f.read_text(encoding="utf-8"))
        old_links = set(re.findall(r"\]\(([^)]+)\)", body))
        new_links = set(re.findall(r"\]\(([^)]+)\)", r["body"]))
        if len(r["body"]) < len(body) * 0.9 or not new_links <= old_links or "---" in r["body"].split("\n", 1)[0]:
            failed.append(f"- `{f.stem}`: 분량이 줄었거나 새 링크가 생김")
            continue
        meta.update(title=" ".join(r["title"].split()) or meta.get("title", ""), description=" ".join(r["description"].split()) or meta.get("description", ""),
                    updated=today.isoformat())
        f.write_text("---\n" + "\n".join(f"{k}: {v}" for k, v in meta.items()) + "\n---\n" + r["body"].rstrip() + "\n", encoding="utf-8")
        changed.append(str(f.relative_to(ROOT)))
        notes.append(f"- `guide/{f.stem}` {len(body):,} → {len(r['body']):,}자: " + "; ".join(r["problems"][:3]))
    top = [f"- [{i['level']}] {p}: {i['issue']}" for o, p, i in issues if o == 0][:15]
    cj.open_pr(f"auto/raksilrev-{today.isoformat()}", f"5락실 품질 점검 보고서 + 공략 {len(notes)}편 고치기",
               "12/18 애드센스 재신청 준비 (BK 12/5 남은 크레딧). 보고서 전체는 `" + rpath + "`.\n\n높음 문제:\n" + ("\n".join(top) or "- 없음")
               + "\n\n고친 공략 글:\n" + ("\n".join(notes) or "- 없음") + ("\n\n못 고침:\n" + "\n".join(failed) if failed else "")
               + f"\n\n비용 ${cj.spent(today, 'raksilrev')}", changed)
    return 0


# ---------- 자주 묻는 질문 보강 ----------
FAQ_OUT = obj({"changes": arr(S), "items": arr(obj({"q": S, "a": S, "link": S}))})


def faq(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    c = ctx()
    items = cj.jload("data/faq.json")
    iss = report_issues().get("faq", [])
    ok_links = {f"calc/{k}.html" for k in c["calc"]} | {f"guide/{k}.html" for k in c["arts"]}
    sys_p = (FIX_ROLE + cj.ELECTRIC_RULE + "\n\n" + links_text(c) + "\n[자주 묻는 질문 페이지] 지금 질문은 모두 살리고(문장은 다듬어도 됨) 새 질문을 6~8개 "
             "더해 12~14개로 만든다. 사이트 독자가 실제로 묻는 것(직구 합배송·환율 기준일·누진 구간 확인법·가격 판정 기준·계산기 사용법 등)을 "
             "숫자 예시와 함께, 답은 2~4문장 ~요체. link 는 위 목록의 calc/… 또는 guide/… 주소 하나나 빈 문자열.")
    r = ask_many("faq", [Req("faq", sys_p, json.dumps({"보고서 문제": iss, "지금 질문": items}, ensure_ascii=False), FAQ_OUT)], need_each=0.4).get("faq")
    if not r:
        return 0
    new = []
    for it in r["items"]:
        if not it["q"].strip() or not it["a"].strip() or "http" in it["a"]:
            continue
        d = {"q": it["q"].strip(), "a": it["a"].strip()}
        if it.get("link", "").strip() in ok_links:
            d["link"] = it["link"].strip()
        new.append(d)
    if len(new) < len(items) + 3:
        print(f"질문이 충분히 늘지 않음 {len(items)}→{len(new)}")
        return 0
    jdump("data/faq.json", new)
    cj.open_pr(f"auto/faq-{today.isoformat()}", f"자주 묻는 질문 {len(items)}→{len(new)}개",
               "점검 보고서에서 '질문이 6개뿐이라 얇다'고 나온 /faq 를 보강했어요 (BK 12/5 남은 크레딧).\n\n"
               + "\n".join(f"- {x['q']}" for x in new) + "\n\n" + "\n".join(f"- {x}" for x in r["changes"][:6]) + f"\n\n비용 ${cj.spent(today, 'faq')}",
               ["data/faq.json"])
    return 0



# ---------- 5락실 게임 전체 블라인드 비평 (BK 12/17 'API 크레딧 1~3번 먼저') ----------
# 게임마다 실제 화면 5장(PC 첫 화면·3초·12초, 휴대폰 첫 화면·6초) + 소개·공략 일부를 Opus 에 보여 주고
# 서로 다른 두 눈(장르 1위와 나란히 놓는 비평가 / 처음 들어온 10대)으로 점수와 고칠 목록을 받는다.
# 결과는 docs/reviews/5raksil-games-critic-<날짜>.md 하나(코드는 안 고침) → 게임 품질 대기열(GAME_QUALITY §9) 입력.
CRIT_KO = {"first_look": "첫인상", "readable": "읽힘", "feel": "손맛", "art": "그림", "phone": "휴대폰", "original": "독창성"}
CRIT = obj({"scores": obj({k: I for k in CRIT_KO}),
            "verdict": S, "compare": S,
            "fixes": arr(obj({"level": S, "area": S, "issue": S, "fix": S}))})
CRIT_BASE = ("너는 5락실(5raksil.com, 설치 없는 무료 웹게임 사이트) 게임을 블라인드로 비평한다. 만든 사람 편을 들지 않는다. "
             "화면 5장(PC 1280x720: 시작 전·시작 3초·12초 / 휴대폰 390x844: 시작 전·6초)은 사람이 아무 입력도 하지 않은 채 찍었다. "
             "그래서 액션 게임이 금방 끝난 화면이 보일 수 있다 — 그건 감점하지 말고, 대신 '입력 없이도 무엇을 해야 하는지 보이나'를 본다. 휴대폰 세로에서 '가로로 돌려 주세요'가 뜨는 게임은 일부러 가로 전용이라 그것만으로 감점하지 말고, 그 안내 화면이 친절한지만 본다. "
             "화면에 보이는 것과 소개 글만 근거로 쓴다. 안 보이는 것은 짐작해 단정하지 말고 '화면으로는 확인 못 함'이라고 쓴다. "
             "점수(scores)는 1~10(7 = 장르 상위권 무료 웹게임 수준, 9 = 장르 1위급): first_look 첫인상, readable 화면 읽힘, feel 손맛, art 그림, phone 휴대폰, original 독창성. "
             "info 의 '시작 확인' 이 '시작 안 됨' 이면 화면이 모두 시작 전이다 — 게임 진행 화면을 짐작하지 말고 첫 화면·안내만 평가하고 feel 은 5 로 둔다. 손맛은 화면으로 짐작되는 반응·연출만. "
             "그림 점수에는 'AI 티'(섞인 화풍·번들거림·뜻 없는 글자)를 감점으로 넣는다. "
             "fixes 는 중요한 순서로 5~10개, level 은 높음/중간/낮음, area 는 첫 화면·조작 안내·화면 읽힘·연출·휴대폰·그림·글 중 하나. "
             "고칠 점은 개발자가 바로 손댈 수 있게 구체적으로(어느 화면 어디를 무엇으로). compare 에는 비교한 장르 1위 게임 이름과 한 줄 차이. "
             "verdict 는 한 줄 판정. 한국어, 짧은 문장.")
CRIT_EYES = {"rank": "너의 눈: 이 장르 1위 게임(웹·모바일)과 나란히 놓고 보는 깐깐한 게임 비평가.",
             "teen": "너의 눈: 유튜브 쇼츠를 보다 처음 들어온 14살. 3초 안에 무엇을 하는지 알고 계속하고 싶은지, 휴대폰에서 편한지를 본다."}
CRIT_SKIP = {"pixelcard", "majority"}  # pixelcard = 도구, majority = 서버 /api/vote 가 있어야 화면이 나와 정적 빌드에선 오류 화면뿐(감독관 12/17)


def _shots(slugs: list[str], out: str = "/tmp/gameshots") -> pathlib.Path:
    import http.server
    import threading
    site = pathlib.Path("/tmp/pgshot-site")
    subprocess.run([sys.executable, "build.py", str(site)], cwd=ROOT / "playground", check=True, capture_output=True,
                   env={**os.environ, "PG_NO_STATS": "1", "PG_SHOW_DOWN": "1"})
    h = lambda *a, **k: http.server.SimpleHTTPRequestHandler(*a, directory=str(site), **k)  # noqa: E731
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        subprocess.run(["node", str(ROOT / "scripts/game_shots.js"), f"http://127.0.0.1:{srv.server_address[1]}", out, *slugs],
                       cwd=ROOT, check=False, timeout=60 * 120)
    finally:
        srv.shutdown()
    return pathlib.Path(out)


def _img(png: pathlib.Path) -> dict:
    import base64
    import io
    from PIL import Image
    im = Image.open(png).convert("RGB")
    im.thumbnail((1024, 1024))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=82)
    return {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(b.getvalue()).decode()}}


def _same(a: pathlib.Path, b: pathlib.Path) -> bool:
    """두 화면이 거의 같은가(시작이 안 된 게임 찾기)."""
    from PIL import Image, ImageChops
    x, y = Image.open(a).convert("L").resize((160, 90)), Image.open(b).convert("L").resize((160, 90))
    h = ImageChops.difference(x, y).histogram()
    return sum(n for v, n in enumerate(h) if v > 24) < 160 * 90 * 0.03


def gamecrit(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    games = {}
    for d in sorted((ROOT / "playground/games").iterdir()):
        if (d / "meta.json").is_file() and d.name not in CRIT_SKIP:
            m = json.loads((d / "meta.json").read_text(encoding="utf-8"))
            if not m.get("down"):
                games[d.name] = m
    only = [x for x in os.environ.get("CRIT_GAMES", "").split(",") if x.strip()]
    if only:
        games = {k: v for k, v in games.items() if k in only}
    shots = _shots(list(games))
    reqs, missing = [], []
    for slug, m in games.items():
        pics = [shots / slug / f"{t}.png" for t in ("pc-0", "pc-1", "pc-2", "phone-0", "phone-1")]
        pics = [x for x in pics if x.is_file()]
        if len(pics) < 3:
            missing.append(slug)
            continue
        guide = ROOT / "playground/guides" / f"{slug}.md"
        started = not (len(pics) >= 3 and _same(pics[0], pics[2]))
        info = {"게임": m.get("name") or m.get("title"), "시작 확인": "시작됨" if started else "시작 안 됨(입력 없이 시작 못 함, 화면 모두 시작 전)", "한 줄": m.get("short", ""), "소개": m.get("desc") or m.get("description", ""),
                "테스터 전용(아직 공개 전)": bool(m.get("hidden")),
                "공략 글 앞부분": _front(guide.read_text(encoding="utf-8"))[1][:2500] if guide.is_file() else "",
                "페이지 오류": " | ".join((shots / slug / f"{t}-errors.txt").read_text(encoding="utf-8")
                                       for t in ("pc", "phone") if (shots / slug / f"{t}-errors.txt").is_file()).strip(" |")[:600]}
        content = [{"type": "text", "text": json.dumps(info, ensure_ascii=False)}] + [_img(x) for x in pics]
        for eye, role in CRIT_EYES.items():
            reqs.append(Req(f"{slug}--{eye}", CRIT_BASE + "\n" + role, content, CRIT, max_tokens=12000))
    res = ask_many("gamecrit", reqs, need_each=0.12)
    order = {"높음": 0, "중간": 1, "낮음": 2}
    cell = lambda s: str(s).replace("|", "/").replace("\n", " ")
    rows = []
    for slug, m in games.items():
        got = {e: res.get(f"{slug}--{e}") for e in CRIT_EYES}
        got = {e: r for e, r in got.items() if r}
        if not got:
            continue
        avg = sum(sum(r["scores"].values()) / len(r["scores"]) for r in got.values()) / len(got)
        rows.append((avg, slug, m, got))
    rows.sort(key=lambda x: x[0])
    keys = list(CRIT_KO)
    lines = [f"# 5락실 게임 블라인드 비평 {today.isoformat()}", "",
             f"게임 {len(rows)}개, 게임마다 화면 5장(입력 없음) + 소개·공략 앞부분을 두 눈(장르 1위 비교 비평가 / 처음 온 14살)이 따로 봄. "
             "Opus 5.5 배치, 남은 API 크레딧 묶음 작업(BK 12/17). 코드는 안 고쳤고, 게임 품질 대기열(GAME_QUALITY §9) 입력용.", "",
             "주의: 화면만 본 비평이라 손맛·난이도는 짐작이다. 실제 고침은 게임별 스레드가 직접 플레이하며 비평 루프로 확인한다.", "",
             "## 평균 점수 (낮은 순)", "", "| 게임 | 평균 | " + " | ".join(CRIT_KO[k] for k in keys) + " | 한 줄 |", "|---|---|" + "---|" * len(keys) + "---|"]
    for avg, slug, m, got in rows:
        per = [sum(r["scores"][k] for r in got.values()) / len(got) for k in keys]
        lines.append(f"| {m.get('name', slug)} (`{slug}`) | {avg:.1f} | " + " | ".join(f"{x:.1f}" for x in per)
                     + f" | {cell(next(iter(got.values()))['verdict'])} |")
    for avg, slug, m, got in rows:
        lines += ["", f"## {m.get('name', slug)} (`{slug}`) — 평균 {avg:.1f}", ""]
        for e, r in got.items():
            lines.append(f"- **{ {'rank': '장르 1위 비교', 'teen': '처음 온 14살'}[e] }**: {cell(r['verdict'])} (비교: {cell(r['compare'])})")
        fx = sorted(((order.get(f["level"], 3), e, f) for e, r in got.items() for f in r["fixes"]), key=lambda x: x[0])
        lines += ["", "| 정도 | 눈 | 어디 | 문제 | 고칠 점 |", "|---|---|---|---|---|"]
        lines += [f"| {f['level']} | {e} | {cell(f['area'])} | {cell(f['issue'])} | {cell(f['fix'])} |" for _, e, f in fx]
    if missing:
        lines += ["", "화면을 못 찍어 빠진 게임: " + ", ".join(missing)]
    if not rows:
        print("비평 결과 0개 → PR 안 엶")
        return 1
    rpath = f"docs/reviews/5raksil-games-critic-{today.isoformat()}.md"
    (ROOT / rpath).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / rpath).write_text("\n".join(lines) + "\n", encoding="utf-8")
    low = [f"- {m.get('name', slug)} {avg:.1f}" for avg, slug, m, got in rows[:6]]
    cj.open_pr(f"auto/gamecrit-{today.isoformat()}", f"5락실 게임 {len(rows)}개 블라인드 비평 보고서",
               "남은 API 크레딧 묶음 작업 2번 (BK 12/17 '1~3번 먼저'). 보고서 `" + rpath + "` 하나만 추가(게임 코드 변경 없음).\n\n"
               "점수 낮은 게임:\n" + "\n".join(low) + (f"\n\n화면 못 찍음: {', '.join(missing)}" if missing else "")
               + f"\n\n비용 ${cj.spent(today, 'gamecrit')}", [rpath])
    return 0


# ---------- 삼촌 경제 한 컷 대본 초안 30편 (BK 12/17 'API 크레딧 1~3번 먼저') ----------
# 1) 주제 40개 → 2) 편마다 에피소드 JSON(지금 episodes/*.json 과 같은 모양) → 3) 기계 검사(econ.check·출처 주소 열림)
# → 4) 다른 눈(편집장)이 재미·정확·출처 맞음 채점. 결과는 tools/uncle_econ/candidates/ (방송 목록 episodes/ 에는 안 넣음).
# 출처는 모델이 기억으로 적은 것이라 반드시 사람이 원문과 대조한 뒤에만 episodes/ 로 옮긴다(README 에 적음).
ECON_N = int(os.environ.get("ECON_N", "30"))
ETOPICS = obj({"topics": arr(obj({"slug": S, "band": S, "object": S, "hook": S, "principle": S, "source_hint": S}))})
EP = obj({"episode_json": S, "notes": S})
EJUDGE = obj({"fun": I, "accuracy": I, "source_fit": I, "hook": I, "problems": arr(S), "keep": S})
ECON_RULES = ("[삼촌 경제 한 컷 규칙] 생활 속 물건 하나로 경제 원리 하나를 푸는 약 18초 무음 반복 쇼츠(말풍선·효과음·BGM). "
              "장면 순서 = question(물건+놀라운 질문, l1·l2 두 줄, tag, aside) → bar 2장(숫자 막대, parts=[[비율 0~1, 색 gray/red/green/blue/yellow, 글]], big·small·color·aside) "
              "→ react(bubble 두 줄 + sub '구독, 좋아요 부탁해요!' + faces [['react-surprised.mp4',0.5],['react-laugh.mp4',2.0]]) → term(오늘의 경제 용어) → loop(첫 질문으로 이어지는 한 줄). "
              "dur 은 question 3.2, bar 3.8, react 2.8, term 3.2, loop 1.0. 지루하면 안 된다: 첫 질문은 '어? 정말?' 하게. "
              "숫자는 모두 sources[].claims 안에 같은 글자로 있어야 한다(출처 없는 숫자 금지, 추정·소문 수치 금지, 매출과 이익 구분). "
              "출처는 실제로 있는 논문(doi.org 주소)·정부·공공기관·대학 연구 소개 글만. 기억이 확실하지 않으면 그 숫자를 쓰지 말고 숫자 없는 비교로 바꾼다. "
              "금지: '돈이 샌다', '새는 돈', 금화, 날아가는 동전, 사이트 주소·홍보 문구(영상 안), 상품 광고. "
              "PDF 용: pdf_title(두 줄), summary 3~4개({h, p} 또는 {h, bar, p}, p 는 <b> 강조 가능), today(오늘 해 볼 것 한 줄), "
              "limits(연구의 한계 한두 문장), terms 5개({term, meaning, example}), quiz 3개({q, a}), "
              "description(설명란: 한두 줄 요약 + '\\n\\n📄 오늘 내용 한 장 정리 + 경제 용어 5개 + 3초 퀴즈 (무료 PDF, 누구나): {pdf_url}\\n\\n출처: …\\n이 영상의 삼촌 얼굴은 AI로 만든 이미지입니다.'). "
              "제목(title) 은 '<검색어가 들어간 질문> | 경제 한 컷 #shorts'. 키: id(econ-NN-slug), no, band, site_corner('don3chon.com/free'), object(이모지 하나), title, scenes, sources, pdf_title, summary, today, limits, terms, quiz, description.")


def _url_ok(u: str) -> bool:
    """출처 주소가 실제로 있나. doi 는 doi.org 핸들 API 로(출판사 사이트는 봇을 403 으로 막는 일이 많아서),
    나머지는 열어 보고 401·403·429(봇 막음)는 '있음'으로 친다 — 없는 주소(404·도메인 없음)만 거른다."""
    import urllib.error
    import urllib.request
    m = re.search(r"doi\.org/(10\.[^\s?#]+)", u or "")
    target = f"https://doi.org/api/handles/{m.group(1)}" if m else u
    try:
        req = urllib.request.Request(target, headers={"User-Agent": "Mozilla/5.0 (uncle-econ source check)"})
        with urllib.request.urlopen(req, timeout=20) as r:
            if m:
                return json.loads(r.read().decode()).get("responseCode") == 1
            return r.status < 400
    except urllib.error.HTTPError as e:
        return e.code in (401, 403, 429) and not m
    except Exception:
        return False


def econ(today: dt.date | None = None) -> int:
    import importlib.util
    today = today or cj.today_kst()
    spec = importlib.util.spec_from_file_location("econ", ROOT / "tools/uncle_econ/econ.py")
    E = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(E)
        check = E.check
    except Exception as e:  # 그림 라이브러리가 없어도 검사만은 돌게
        print("econ.py 불러오기 실패, 검사 생략:", e)
        check = lambda ep: []  # noqa: E731
    done = [json.loads(f.read_text(encoding="utf-8")) for f in sorted((ROOT / "tools/uncle_econ/episodes").glob("*.json"))]
    start = max(d["no"] for d in done) + 1
    have = [{"band": d["band"], "title": d["title"]} for d in done]
    t = ask_many("econ", [Req("topics", "너는 경제 교양 쇼츠 기획자다. " + ECON_RULES,
                              json.dumps({"이미 만든 편(겹치지 말 것)": have, "개수": ECON_N + 10,
                                          "요청": "생활 속 물건·장면 하나 + 놀라운 실험·통계 하나로 풀 수 있는 주제. 행동경제학·가격·보험·세금·노동·주거·소비 골고루. "
                                                  "source_hint 에는 근거로 쓸 실제 연구·기관 자료 이름(확실한 것만). slug 는 영어 소문자 한 단어."},
                                         ensure_ascii=False), ETOPICS, max_tokens=16000)], need_each=0.3)
    topics = (t.get("topics") or {}).get("topics", [])[:ECON_N]
    if not topics:
        print("주제를 못 받음")
        return 1
    sample = (ROOT / "tools/uncle_econ/episodes/03-nine.json").read_text(encoding="utf-8")
    reqs = [Req(f"e{i:02d}", "너는 '삼촌 경제 한 컷' 작가다. " + ECON_RULES + "\n\n[보기 에피소드 JSON]\n" + sample,
                json.dumps({"no": start + i, "주제": tp}, ensure_ascii=False), EP, max_tokens=16000) for i, tp in enumerate(topics)]
    res = ask_many("econ", reqs, need_each=0.25)
    out_dir = ROOT / "tools/uncle_econ/candidates"
    out_dir.mkdir(parents=True, exist_ok=True)
    eps, failed, used = {}, [], set()
    for i, tp in enumerate(topics):
        slug = re.sub(r"[^a-z0-9-]", "", str(tp.get("slug", "")).lower())[:30] or f"topic{i}"
        while slug in used:
            slug += "-2"
        used.add(slug)
        tp["slug"] = slug
        r = res.get(f"e{i:02d}")
        if not r:
            failed.append(f"- e{i:02d} {tp.get('band', '')}: 배치 결과 없음(실패·잘림)")
            continue
        try:
            ep = json.loads(r["episode_json"])
            assert isinstance(ep, dict) and isinstance(ep.get("scenes"), list) and isinstance(ep.get("sources"), list)
        except (json.JSONDecodeError, AssertionError):
            failed.append(f"- e{i:02d} {tp.get('band', '')}: episode_json 을 읽지 못함")
            continue
        ep["no"] = start + i
        ep["id"] = f"econ-{start + i:02d}-{slug}"
        errs = []
        try:
            errs = check(ep)
        except Exception as e:
            errs = [f"검사 오류: {e}"]
        urls = [s.get("url", "") for s in ep.get("sources", [])]
        bad = [u for u in urls if not u or not _url_ok(u)]
        eps[f"e{i:02d}"] = (tp, ep, errs, bad)
    judge = ask_many("econ", [Req(k, "너는 '삼촌 경제 한 컷' 편집장이자 깐깐한 팩트체커다. 대본을 1~10으로 채점한다: fun(첫 3초에 '어?' 하게 하는지, 지루하지 않은지), "
                                  "accuracy(경제 원리 설명이 맞는지), source_fit(적힌 연구·자료가 실제로 그런 내용을 말하는지 네가 아는 범위에서; 모르면 5 이하와 그 이유), "
                                  "hook(제목·첫 질문이 검색·클릭을 부르는지). problems 는 고칠 점, keep 은 '쓴다/고쳐 쓴다/버린다' 중 하나와 한 줄 이유. " + ECON_RULES,
                                  json.dumps({"에피소드": ep, "기계 검사 문제": errs, "안 열리는 출처 주소": bad}, ensure_ascii=False), EJUDGE, max_tokens=6000)
                              for k, (tp, ep, errs, bad) in eps.items()], need_each=0.08)
    rows, changed = [], []
    for k, (tp, ep, errs, bad) in eps.items():
        j = judge.get(k) or {}
        ep["_draft"] = {"made": today.isoformat(), "by": "API 묶음 작업(BK 12/17)", "check_errors": errs, "dead_sources": bad,
                        "judge": j, "status": "초안 — 출처 원문 대조 전에는 episodes/ 로 옮기지 않음"}
        f = out_dir / f"{ep['no']:02d}-{tp['slug']}.json"
        f.write_text(json.dumps(ep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        changed.append(str(f.relative_to(ROOT)))
        sc = sum(j.get(x, 0) for x in ("fun", "accuracy", "source_fit", "hook")) / 4 if j else 0
        rows.append((sc, f.name, ep.get("title", ""), j, errs, bad))
    rows.sort(key=lambda x: -x[0])
    cell = lambda s: str(s).replace("|", "/").replace("\n", " ")
    lines = [f"# 경제 한 컷 대본 초안 {today.isoformat()} ({len(rows)}편)", "",
             "남은 API 크레딧 묶음 작업 3번(BK 12/17). **초안이다.** 출처·숫자는 모델이 기억으로 적은 것이라, 쓰기 전에 출처 원문을 열어 claims 의 숫자와 문장을 하나씩 대조하고, "
             "맞으면 `_draft` 를 지우고 `episodes/` 로 옮긴다. 기계 검사 = econ.check(출처 없는 숫자·금지어·용어 3개·첫 장면) + 출처 주소가 열리는지.", "",
             "| 점수 | 파일 | 제목 | 재미 | 정확 | 출처 | 훅 | 판정 | 기계 검사 | 안 열린 출처 |", "|---|---|---|---|---|---|---|---|---|---|"]
    for sc, fn, title, j, errs, bad in rows:
        lines.append(f"| {sc:.1f} | `{fn}` | {cell(title)} | {j.get('fun', '-')} | {j.get('accuracy', '-')} | {j.get('source_fit', '-')} | {j.get('hook', '-')} | "
                     f"{cell(j.get('keep', '-'))} | {len(errs)}건 | {len(bad)}개 |")
    if failed:
        lines += ["", "## 못 만든 편 (돈은 냄)", "", *failed]
    if not rows:
        print("대본 0편 → PR 안 엶\n" + "\n".join(failed))
        return 1
    (out_dir / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    changed.append("tools/uncle_econ/candidates/README.md")
    good = sum(1 for r in rows if r[0] >= 7 and not r[4] and not r[5])
    cj.open_pr(f"auto/econ-{today.isoformat()}", f"경제 한 컷 대본 초안 {len(rows)}편 (후보 폴더, 방송 목록 아님)",
               "남은 API 크레딧 묶음 작업 3번 (BK 12/17 '1~3번 먼저'). `tools/uncle_econ/candidates/` 에만 추가(방송 목록 episodes/ 는 그대로).\n\n"
               f"편집장 점수 7 이상·기계 검사 통과·출처 주소 열림: {good}편. 못 만든 편 {len(failed)}. 표는 `tools/uncle_econ/candidates/README.md`.\n"
               "출처는 원문 대조 전 초안이다(경제 한 컷 스레드가 원문을 열어 확인한 편만 episodes/ 로).\n\n"
               f"비용 ${cj.spent(today, 'econ')}", changed)
    return 0


# ---------- 바닥부터 60일 2장 카드 초안 (BK 12/17 '1~3번 먼저', 기획 docs/BOTTOM60_CH2_BRIEF.md) ----------
# 카드 하나 = JS 객체 글 하나로 받는다(파일째 받으면 한 장만 틀려도 전부 버려야 해서). 순서:
# 1) 파일 11개를 배치 하나로 생성 → 2) 카드마다 문법 검사 + tools/bottom60_lint.js --ch2 → 3) 틀린 카드만 두 번까지 고쳐 쓰기
# → 4) 그래도 틀린 카드와, 그 때문에 이어짐이 끊긴 카드는 버림 → drafts/bottom60/ch2/ (사이트 배포 폴더 밖, 게임에 안 실림).
B60_DIR = "drafts/bottom60/ch2"
B60_FILES = [  # (파일, 장 수, 막 배분, 무엇)
    ("ch2_core.js", 20, "6/5/5/4", "모든 묶음 공통 줄기(id ch2_core_). 1막 첫 카드는 '7년 뒤' 카드로 descKo 를 function(s) 로 써서 c2_from_* 묶음 5개마다 다른 글. 갈림길 ch2_core_fork1(D35)·ch2_core_fork2(D80), 장 목표 카드 포함."),
    ("ch2_from_floor.js", 8, "2/2/2/2", "c2_from_floor(다시 바닥) 묶음 전용 줄기(id ch2_floor_, when 에 has(s,'c2_from_floor')). 4막 2장 중 1장은 '마지막 판'."),
    ("ch2_from_craft.js", 8, "2/2/2/2", "c2_from_craft(길에서 이김) 묶음 전용 줄기(id ch2_craft_). 4막 2장 중 1장은 '마지막 판'."),
    ("ch2_from_steady.js", 8, "2/2/2/2", "c2_from_steady(버틴 사람) 묶음 전용 줄기(id ch2_steady_). 4막 2장 중 1장은 '마지막 판'."),
    ("ch2_from_people.js", 8, "2/2/2/2", "c2_from_people(사람 곁) 묶음 전용 줄기(id ch2_people_). 4막 2장 중 1장은 '마지막 판'."),
    ("ch2_from_home.js", 8, "2/2/2/2", "c2_from_home(고향에서 다시 올라옴) 묶음 전용 줄기(id ch2_home_). 4막 2장 중 1장은 '마지막 판'."),
    ("ch2_more_live.js", 10, "막마다 2~3", "곁가지 '먹고 자고 살림'(id ch2x_live_, extra: true)."),
    ("ch2_more_work.js", 10, "막마다 2~3", "곁가지 '일'(id ch2x_work_, extra: true)."),
    ("ch2_more_money.js", 10, "막마다 2~3", "곁가지 '돈과 제도'(id ch2x_money_, extra: true). 사기 3장(전세 이중계약·대출 중개 수수료·리딩방): must: true 뒤 카드까지 모든 갈래 손해, 도박 말투 없음."),
    ("ch2_more_people.js", 10, "막마다 2~3", "곁가지 '사람'(id ch2x_people_, extra: true)."),
    ("ch2_endings.js", 12, "-", "결말 12개(CH2.endings 에 넣을 { id: 'c2end_…', priority, titleKo, card, when: function(s), epiKo }) = 묶음 5 × (잘됨·버팀) + 다시 바닥 + 합가."),
]
B60_HEAD = """// 바닥부터 60일 인생 모드 2장 「서른둘, 이름값」 초안 — {what}
// API 묶음 작업으로 만든 초안(BK 12/17). 게임에 연결하지 않음. 기획 docs/BOTTOM60_CH2_BRIEF.md, 검사 node tools/bottom60_lint.js --ch2 drafts/bottom60/ch2
var CH2 = (window.CH2 = window.CH2 || { events: [], endings: [] });
(function () {
  var has = function (s, f) { return (s.storyFlags || []).indexOf(f) >= 0; };
  var setF = function (s, f) { s.storyFlags = s.storyFlags || []; if (s.storyFlags.indexOf(f) < 0) s.storyFlags.push(f); };
  var stam = function (s, n) { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  var men = function (s, n) { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  var hyg = function (s, n) { s.hygiene = Math.max(0, Math.min(100, (s.hygiene || 0) + n)); };
  var cash = function (s, n) { s.cash = Math.max(0, (s.cash || 0) + n); };
  var judg = function (s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); };
  var cred = function (s, n) { s.credit = Math.max(0, Math.min(1000, (s.credit || 0) + n)); };
  var rep = function (n) { if (typeof addRep === "function") addRep(n); };
  var tr = function (s, k, n) { s.trust = s.trust || {}; s.trust[k] = Math.max(0, Math.min(100, (s.trust[k] || 0) + n)); };
  var p = function (base, bonus) { return Math.max(0.1, Math.min(0.9, base + bonus)); };
  var kn = function (s, k) { return (s.knowledge && s.knowledge[k]) || 0; };
  var addKn = function (s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; };
  var debtOrPay = function (s, n) { var a = Math.min(s.cash || 0, n), d = n - a; cash(s, -a); if (d > 0) s.debt = (s.debt || 0) + d; return a > 0 ? ("-" + fmtKRW(a) + (d > 0 ? ", 빚 +" + fmtKRW(d) : "")) : ("빚 +" + fmtKRW(d)); };
  void has; void setF; void stam; void men; void hyg; void cash; void judg; void cred; void rep; void tr; void p; void kn; void addKn; void debtOrPay;
"""
B60_CARDS = obj({"cards": arr(obj({"id": S, "js": S}))})
B60_FIX = obj({"js": S, "changed": S})


def _b60_file(fname: str, what: str, cards: list[str]) -> str:
    target = "CH2.endings" if fname == "ch2_endings.js" else "CH2.events"
    return B60_HEAD.replace("{what}", what) + f"\n  {target}.push(\n" + ",\n\n".join("    " + c.strip().rstrip(",") for c in cards) + "\n  );\n})();\n"


def _b60_syntax(js: str) -> str | None:
    """카드 하나가 JS 객체로 읽히는지(node --check). 틀리면 오류 글."""
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write("var __card = (" + js.strip().rstrip(",") + ");\n")
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    pathlib.Path(f.name).unlink(missing_ok=True)
    return None if r.returncode == 0 else (r.stderr.strip().splitlines() or ["문법 오류"])[-1][:300]


def _js_id(js: str) -> str | None:
    m = re.search(r"""\bid\s*:\s*["']([^"']+)["']""", js)
    return m.group(1) if m else None


def _b60_lint(out: pathlib.Path) -> dict:
    """폴더 전체 lint → {카드 id: [오류]} (+ 파일·결말·전체)."""
    jf = out / "_lint.json"
    r = subprocess.run(["node", str(ROOT / "tools/bottom60_lint.js"), "--ch2", str(out)], cwd=ROOT, capture_output=True, text=True,
                       env={**os.environ, "LINT_JSON": str(jf)})
    try:
        d = json.loads(jf.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"__run__": [(r.stdout + r.stderr)[-800:]]}
    jf.unlink(missing_ok=True)
    errs = {c["id"]: c["errors"] for c in d["cards"] if c["errors"]}
    errs.update({e["id"]: e["errors"] for e in d["endings"] if e["errors"]})
    errs.update({f"file:{k}": v for k, v in d["fileErrors"].items() if v})
    if d.get("global"):
        errs["global"] = d["global"]
    return errs


def b60cards(today: dt.date | None = None) -> int:
    today = today or cj.today_kst()
    brief = (ROOT / "docs/BOTTOM60_CH2_BRIEF.md").read_text(encoding="utf-8")
    example = (ROOT / "playground/static/equity-app/content/ch1_more_money.js").read_text(encoding="utf-8")[:24000]
    cards_js = (ROOT / "playground/static/equity-app/cards.js").read_text(encoding="utf-8")
    kinds = sorted(set(re.findall(r"^\s{4}([a-z_]+): \{ ko:", cards_js[cards_js.index("window.CARD_KINDS"):], re.M)) - {"scam", "phone_scam"})
    route_flags = sorted(set(re.findall(r'"(c1r_[a-z_]+)"', "".join(f.read_text(encoding="utf-8") for f in (ROOT / "playground/static/equity-app/content").glob("ch1_route_*.js")))))
    lint_src = (ROOT / "tools/bottom60_lint.js").read_text(encoding="utf-8")
    system = ("너는 '바닥부터 60일' 인생 모드 작가다. 아래 기획서(2장)를 그대로 따르고, 1장 파일을 형식 본보기로 삼아 사건 카드를 쓴다. "
              "카드 하나는 JS 객체 리터럴 글 하나(쉼표·push 없이 { … } 만). 함수는 function (s) { … } 로, 파일 머리의 도우미 "
              "(has setF stam men hyg cash judg cred rep tr p kn addKn debtOrPay, 그리고 전역 rand fmtKRW leanOf)만 쓴다. "
              "검사기(tools/bottom60_lint.js --ch2)를 통과해야 한다: 아래 검사기 코드를 읽고 맞춰라 — 특히 뻔한 답(한 선택지가 모든 수치 평균에서 이김) 금지, "
              "공짜 선택(대가도 나쁜 결과도 없음) 금지, reqCash 면 라벨에 ₩ 금액, 제목 1~14자(1장 제목과 겹치지 않게), 본문 45~190자, 선택지 라벨 30자 이하, "
              "minDay 는 그 막 첫날~끝날-4, reqFlags 는 이 파일 안에서 setF 로 세우는 플래그나 c2_from_* 나 1장 플래그만, 새 플래그는 c2_(줄기)·c2x_(곁가지)로 시작하고 세운 플래그는 반드시 다른 카드가 읽는다, "
              "모든 카드는 s. 수치·플래그를 하나 이상 읽는다. 금지어 정규식도 검사기에 있다. 긴 줄표(—) 쓰지 않는다. 본문에 고정 소지금 금액을 쓰지 않는다. "
              f"카드 그림(card) 은 이 중에서만: {', '.join(kinds)}. 1장 길 플래그(읽기만): {', '.join(route_flags[:60])}.\n\n"
              "[2장 기획서]\n" + brief + "\n\n[1장 본보기 파일 앞부분]\n" + example + "\n\n[검사기 코드]\n" + lint_src)
    reqs = [Req(f"f{i}", system, json.dumps({"파일": fn, "장 수": n, "막 배분": acts, "무엇": what,
                                             "요청": f"이 파일의 카드 {n}장을 cards 에 하나씩. id 는 기획서 3장 접두사."}, ensure_ascii=False),
                B60_CARDS, max_tokens=64000) for i, (fn, n, acts, what) in enumerate(B60_FILES)]
    res = ask_many("b60cards", reqs, need_each=1.0)
    # 12/18: 한 파일이 통째로 비면(12/17 실행에서 ch2_core 20장이 max_tokens 로 잘려 버려짐) 앞뒤 절반(1·2막 / 3·4막)으로 나눠 한 번만 다시 청한다
    missing = [(i, fn, n, what) for i, (fn, n, acts, what) in enumerate(B60_FILES) if not (res.get(f"f{i}") or {}).get("cards")]
    if missing:
        halves = []
        for i, fn, n, what in missing:
            for h, (part, k) in enumerate((("1막·2막 카드만", (n + 1) // 2), ("3막·4막 카드만", n // 2))):
                if fn == "ch2_endings.js":
                    part = ("결말 앞 6개(묶음 floor·craft·steady 의 잘됨·버팀)", "결말 뒤 6개(묶음 people·home 의 잘됨·버팀 + 다시 바닥 + 합가)")[h]
                if fn == "ch2_core.js":  # 두 반쪽이 같은 플래그 이름을 쓰게(앞 반이 세우고 뒤 반이 읽음), 갈림길 id 는 고정
                    part += (". 두 반쪽 공통 약속: 갈림길 id 는 ch2_core_fork1(D35, 앞 반)·ch2_core_fork2(D80, 뒤 반) 그대로. "
                             "fork1 선택은 c2_f1_safe / c2_f1_push / c2_f1_side 중 하나를 세우고, 뒤 반 카드 중 3장 이상이 이 셋을 읽어 결과가 갈린다. "
                             "fork2 선택은 c2_f2_keep / c2_f2_jump 를 세운다. 장 목표는 c2_goal_name(앞 반에서 세움)·c2_goal_keep. 이 밖의 새 플래그는 같은 반 안에서만 세우고 읽는다")
                halves.append((f"h{i}-{h}", fn, k, what, part))
        print("비어 돌아온 파일 → 반씩 다시 청함: " + ", ".join(fn for _, fn, _, _ in missing))
        try:
            more = ask_many("b60cards", [Req(cid, system, json.dumps({"파일": fn, "장 수": k, "무엇": what, "이번 몫": part,
                                                                      "요청": f"이 파일 카드 중 '{part}' {k}장을 cards 에 하나씩. id 는 기획서 3장 접두사, 다른 몫과 겹치지 않게 막 번호를 id 에 넣는다(갈림길 ch2_core_fork1·fork2 는 예외, 그대로)."}, ensure_ascii=False),
                                             B60_CARDS, max_tokens=64000) for cid, fn, k, what, part in halves], need_each=0.6)
        except cj.BudgetError as e:
            print(e)
            more = {}
        for i, fn, n, what in missing:
            got = [c for h in (0, 1) for c in (more.get(f"h{i}-{h}") or {}).get("cards", [])]
            if got:
                res[f"f{i}"] = {"cards": got}
    out = ROOT / B60_DIR
    out.mkdir(parents=True, exist_ok=True)
    files: dict[str, dict[str, str]] = {}  # 파일 → {id: js}
    seen_ids: set[str] = set()
    for i, (fn, n, acts, what) in enumerate(B60_FILES):
        files[fn] = {}
        for c in (res.get(f"f{i}") or {}).get("cards", []):
            # 열쇠는 카드 본문(js) 속 id: 검사기가 그 id 로 오류를 붙이므로, 다르거나 없거나 겹치면 받지 않는다(주인 없는 오류로 멈추지 않게)
            jid = _js_id(c.get("js") or "")
            if not jid or jid != c.get("id") or jid in seen_ids:
                print(f"카드 받지 않음(id 없음·다름·겹침): {c.get('id')} / {jid}")
                continue
            seen_ids.add(jid)
            files[fn][jid] = c["js"]
    made = sum(len(v) for v in files.values())

    def write_all() -> None:
        for f in out.glob("ch2_*.js"):
            f.unlink()
        for i, (fn, n, acts, what) in enumerate(B60_FILES):
            if files[fn]:
                (out / fn).write_text(_b60_file(fn, what, list(files[fn].values())), encoding="utf-8")

    def problems() -> dict[str, list[str]]:
        bad = {}
        for fn, cs in files.items():
            for cid, js in cs.items():
                e = _b60_syntax(js)
                if e:
                    bad[cid] = [f"문법: {e}"]
        if bad:
            return bad
        write_all()
        return _b60_lint(out)

    owner = lambda cid: next((fn for fn, cs in files.items() if cid in cs), None)  # noqa: E731
    fixed_rounds = []
    for rnd in (1, 2):
        bad = {k: v for k, v in problems().items() if owner(k)}
        fixed_rounds.append(len(bad))
        if not bad:
            break
        try:
            fx = ask_many("b60cards", [Req(f"r{rnd}-{n}", system, json.dumps({"고칠 카드": files[owner(cid)][cid], "검사기 오류": errs,
                                                                           "요청": "오류만 고친 카드 하나를 js 에. id 는 그대로, 이야기는 살린다."}, ensure_ascii=False),
                                       B60_FIX, max_tokens=16000) for n, (cid, errs) in enumerate(bad.items())], need_each=0.12)
        except cj.BudgetError as e:  # 상한에 닿으면 고쳐 쓰기를 멈추고, 이미 낸 결과로 버리기 단계로
            print(e)
            break
        for n, (cid, errs) in enumerate(bad.items()):
            r = fx.get(f"r{rnd}-{n}")
            if r and _js_id(r.get("js") or "") == cid:  # id 를 바꾼 고침은 버림(어느 카드인지 놓침)
                files[owner(cid)][cid] = r["js"]
    dropped = []
    for _ in range(30):  # 남은 오류 카드 버리기(버리면 reqFlags 가 끊길 수 있어 다시 봄)
        bad = {k: v for k, v in problems().items() if owner(k)}
        if not bad:
            break
        for cid, errs in bad.items():
            dropped.append(f"- `{cid}`: {errs[0]}")
            files[owner(cid)].pop(cid, None)
    write_all()
    final = {k: v for k, v in _b60_lint(out).items()}
    r = subprocess.run(["node", str(ROOT / "tools/bottom60_lint.js"), "--ch2", str(out)], cwd=ROOT, capture_output=True, text=True)
    events = sum(len(v) for fn, v in files.items() if fn != "ch2_endings.js")
    ends = len(files["ch2_endings.js"])
    rows = [f"| `{fn}` | {n} | {len(files[fn])} |" for fn, n, acts, what in B60_FILES]
    report = "\n".join([f"# 바닥부터 60일 2장 카드 초안 {today.isoformat()}", "",
                        "API 묶음 작업(BK 12/17 '1~3번 먼저'). 기획 `docs/BOTTOM60_CH2_BRIEF.md`. **초안 — 게임에 연결하지 않았다**(사이트 배포 폴더 밖).",
                        f"검사: `node tools/bottom60_lint.js --ch2 {B60_DIR}` → {'통과' if r.returncode == 0 else '오류 남음'}.", "",
                        f"- 만든 카드 {made}장 → 남은 사건 {events}장 + 결말 {ends}개 (고쳐 쓰기 전 오류 카드: " + " → ".join(map(str, fixed_rounds)) + ")",
                        f"- 그만두기 기준(기획서 6장): 통과 80장 미만이면 생성 멈춤 → 지금 {'충족' if events >= 80 else '미달'}", "",
                        "| 파일 | 목표 | 남음 |", "|---|---|---|", *rows, "",
                        "## 버린 카드", "", *(dropped or ["- 없음"]), "",
                        "## 검사기 출력 끝부분", "", "```", r.stdout[-2500:], "```", ""])
    (out / "README.md").write_text(report, encoding="utf-8")
    if r.returncode != 0 or final:
        print("2장 검사 '통과' 아님 → PR 안 엶 (기획서 5장)\n" + r.stdout[-3000:])
        return 1
    if events == 0:
        print("남은 카드 0장 → PR 안 엶")
        return 1
    changed = [os.path.relpath(f, ROOT) for f in sorted(out.glob("*")) if f.is_file()]
    cj.open_pr(f"auto/b60cards-{today.isoformat()}", ("[미달] " if events < 80 else "") + f"바닥부터 60일 2장 카드 초안 {events}장 + 결말 {ends}개 (게임 연결 안 함)",
               "API 묶음 작업 1번 (BK 12/17). `" + B60_DIR + "/` 에만 추가 — 게임·사이트 배포에 안 들어감.\n\n"
               f"lint 2장 모드: {'통과' if r.returncode == 0 else '오류 남음'} · 사건 {events}장 · 결말 {ends}개 · 버린 카드 {len(dropped)}장\n"
               "다음: 감독관 표본 20장 검수(기획서 5장) 뒤 바닥부터 60일 스레드가 이어받음.\n\n"
               f"비용 ${cj.spent(today, 'b60cards')}", changed)
    return 0


def toon(arg: str | None = None) -> int:
    if not arg:
        print("toon 은 날짜(YYYY-MM-DD)가 필요해요")
        return 2
    return cj.toon(target=dt.date.fromisoformat(arg))


def bughunt(today: dt.date | None = None) -> int:
    from .bughunt import run  # 5락실 게임 코드 버그 찾기(BK 12/28). 결과는 잠근 파일로만(공개 저장소)
    return run(today)


JOBS = {"bughunt": bughunt, "boost": boost, "drafts": drafts, "review": review, "thin": thin, "raksilq": raksilq,
        "fix": fix, "raksilrev": raksilrev, "faq": faq, "gamecrit": gamecrit, "econ": econ, "b60cards": b60cards}


def main(argv: list[str]) -> int:
    if not argv or argv[0] not in {*JOBS, "toon"}:
        print("작업: " + ", ".join([*JOBS, "toon"]))
        return 2
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("ANTHROPIC_API_KEY 없음 → 건너뜀")
        return 0
    try:
        return toon(argv[1] if len(argv) > 1 else None) if argv[0] == "toon" else JOBS[argv[0]]()
    except cj.BudgetError as e:
        print(e)
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

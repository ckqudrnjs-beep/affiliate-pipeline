/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 '오늘의 섬'(BK 12/21 랭킹 1단계). 기준 문서: docs/DIRECTION.md 2026-12-21 '에잇섬 오늘의 섬'.
//  · 한국 날짜 "YYYY-MM-DD" → 씨앗 하나(seedOf) → 그날은 모두 같은 섬·물건·봇·밀물 순서·날씨. 혼자 + 봇 7명, 섬 지도, 보통 규칙.
//  · 하루 3번까지 기록(시작할 때 1번을 씀). 다 쓰면 연습으로는 계속 할 수 있지만 순위에 안 올라감. 서버(functions/api/score.js)도 4번째 기록은 안 받음.
//  · 점수 하나(scoreOf): 순위 → 처치 → (1위만) 빠르기 → 남은 체력. 서버가 같은 식으로 다시 계산해 저장.
//  · 순위는 5락실 순위 서버 그대로(/api/score, 게임 열쇠 "isle"): 오늘 TOP 10 · 최근 7일 TOP 10(프로필 있는 사람만).
//  · 자랑 카드(캔버스 그림) + 도전 링크(/games/eightsome?c=점수&n=별명&d=날짜 — 5락실 공용 도전 링크와 같은 모양, 보여 주기만 하고 기록으로는 안 올라감).
// 판(island-sim.js)은 건드리지 않음: 씨앗·날씨만 정해 island.js 의 __isleCore.startDaily 에 넘긴다.
(() => {
  "use strict";
  const GAME = "isle", TRIES = 3, MAX_SCORE = 9389, KEY = "isleDaily", PEND = "isleDailyPend";
  // 자동 별명 목록: functions/api/score.js · build.py 와 같은 목록(5락실 페이지 밖에서 바로 열었을 때만 씀. tests/test_isle_daily.py 가 맞춰 봄)
  const ADJ = ["빠른", "느긋한", "용감한", "졸린", "배고픈", "신난", "수줍은", "똑똑한", "엉뚱한", "반짝이는", "조용한", "씩씩한", "날쌘", "포근한", "명랑한", "꼼꼼한"];
  const ANI = ["수달", "고양이", "강아지", "판다", "펭귄", "다람쥐", "여우", "너구리", "부엉이", "고래", "토끼", "햄스터", "거북이", "사슴", "오리", "곰"];
  const VARS = ["day", "dawn", "sunset", "rain"];   // island.js VAR_IDS 와 같은 순서

  // ───────── 날짜 → 씨앗 ─────────
  const kstDay = ms => new Date((ms == null ? Date.now() : ms) + 9 * 3600e3).toISOString().slice(0, 10);
  // 글자 해시(FNV-1a) 뒤 한 번 더 섞음 → 1 ~ 999,999,937 정수(보통 판 씨앗과 같은 크기). 같은 날짜면 어느 기기에서나 같은 값
  function seedOf(day) {
    const s = "eightsome-daily:" + day; let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return ((h >>> 0) % 999999937) + 1;
  }
  const varOf = seed => VARS[Math.floor(seed / 7) % VARS.length];   // 그날 날씨(보이는 것만)도 씨앗에서

  // ───────── 점수(서버 functions/api/score.js isleScore 와 같은 식) ─────────
  //   1위        = 7000 + 처치×300 + 빠르기×10 + 체력 칸   (처치 0~7 · 빠르기 = 6분(360초)에서 8초 빠를 때마다 1칸, 0~28 · 체력 칸 = 남은 체력÷10, 0~9) → 7,000 ~ 9,389
  //   2~8위(탈락) = (8−순위)×1000 + 처치×100 + 10          (처치는 나보다 먼저 탈락한 사람 수+1 까지만, 많아야 6) → 10 ~ 6,610
  //   순위가 먼저(1위는 어떤 탈락보다 높고, 2위는 어떤 3위보다 높음) → 처치 → (1위만) 빠르기 → 체력. 낮은 칸을 다 채워도 윗칸 한 칸을 못 넘음.
  function scoreOf(place, kills, secs, hp) {
    place = Math.max(1, Math.min(8, Math.floor(+place) || 8)); kills = Math.max(0, Math.floor(+kills) || 0);
    if (place === 1) return 7000 + Math.min(7, kills) * 300 + Math.max(0, Math.min(28, Math.floor((360 - (+secs || 0)) / 8))) * 10 + Math.max(0, Math.min(9, Math.floor((+hp || 0) / 10)));
    return (8 - place) * 1000 + Math.min(6, 9 - place, kills) * 100 + 10;
  }
  // 판 결과 → 서버에 보내는 네 숫자(정수). 1위가 아니면 순위 2 아래·체력 0(마지막 둘이 같이 쓰러진 판 포함)
  function fieldsOf(r) {
    let place = Math.max(1, Math.min(8, Math.floor(+r.place) || 8)); if (!r.win) place = Math.max(2, place);
    const win = place === 1;
    return { place, kills: Math.max(0, Math.min(win ? 7 : 6, Math.floor(+r.kills) || 0)), secs: Math.max(0, Math.min(1200, Math.floor(+r.secs || 0))), hp: win ? Math.max(1, Math.min(100, Math.round(+r.hp || 0))) : 0 };
  }

  // ───────── 도전 링크에서 온 값(보여 주기만) ─────────
  const cleanNick = n => String(n == null ? "" : n).replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
  function parseChallenge(search) {
    try {
      const q = new URLSearchParams(search || ""), c = parseInt(q.get("c"), 10), n = cleanNick(q.get("n")), d = q.get("d") || "";
      if (!(c > 0) || !n || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
      return { score: Math.min(MAX_SCORE, c), nick: n, day: d };
    } catch (e) { return null; }
  }
  const dayLabel = d => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
  const num = n => Number(n || 0).toLocaleString("ko-KR");

  const API = { GAME, TRIES, MAX_SCORE, ADJ, ANI, VARS, kstDay, seedOf, varOf, scoreOf, fieldsOf, cleanNick, parseChallenge };
  window.ISLE_DAILY = API;
  if (typeof document === "undefined") return;   // 시험(node)에서는 계산만

  // ───────── 이 기기 기록(오늘 것만) ─────────
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const LSS = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(+v) || 0));
  function state() {   // { d 날짜, n 쓴 도전 수, best 오늘 올린 최고 점수, rank 그때 순위 }
    const t = kstDay(); let o = null; try { o = JSON.parse(LS(KEY) || "null"); } catch (e) {}
    if (!o || typeof o !== "object" || o.d !== t) o = { d: t };
    return { d: t, n: int(o.n, 0, TRIES), best: int(o.best, 0, MAX_SCORE), rank: int(o.rank, 0, 1e7) };
  }
  function setState(p) { const o = Object.assign(state(), p); LSS(KEY, JSON.stringify(o)); return o; }
  // 별명: 5락실 페이지 안이면 그 페이지의 myNick()(자동 별명 만들기·프로필 별명 검사), 바로 열었으면 같은 규칙으로
  function myNick() {
    try { if (parent !== window && typeof parent.myNick === "function") { const n = parent.myNick(); if (n) return n; } } catch (e) {}
    let n = LS("nr_nick");
    if (!n || !/^\S+ \S+( \d{1,2})?$/.test(n)) { n = ADJ[Math.floor(Math.random() * ADJ.length)] + " " + ANI[Math.floor(Math.random() * ANI.length)] + " " + Math.floor(Math.random() * 100); LSS("nr_nick", n); }
    return n;
  }
  const hasProfile = () => !!(LS("nr_pcode") && LS("nr_nick"));
  const core = () => window.__isleCore;
  const CH = parseChallenge(location.search);

  // ───────── 순위 서버 ─────────
  const memo = {};
  async function fetchList(week, fresh) {
    const day = kstDay(), k = day + "|" + (week ? 1 : 0), m = memo[k];
    if (m && !fresh && Date.now() - m.t < 12000) return m.v;
    let v;
    try {
      const r = await fetch(`/api/score?game=${GAME}&day=${day}${week ? "&week=1" : ""}${fresh ? "&f=" + Date.now() : ""}`);
      const j = await r.json();
      v = Array.isArray(j) ? j.slice(0, 10) : { msg: (j && j.msg) || "순위를 잠시 불러올 수 없어요." };
    } catch (e) { v = { msg: "순위를 불러오지 못했어요." }; }
    if (Array.isArray(v)) memo[k] = { t: Date.now(), v };
    return v;
  }
  // 올리기: 1 = 받음, 2 = 안 받음(값·날짜), 3 = 오늘 3번 다 씀, 0 = 서버가 바쁨(나중에 다시)
  async function post(day, f) {
    try {
      const r = await fetch("/api/score", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ game: GAME, day, score: scoreOf(f.place, f.kills, f.secs, f.hp), nick: myNick(), code: LS("nr_pcode") || undefined, place: f.place, kills: f.kills, secs: f.secs, hp: f.hp }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) return { k: 1, j };
      if (r.status === 429 && j.error === "limit") return { k: 3, j };
      return { k: r.status === 400 ? 2 : 0, j };
    } catch (e) { return { k: 0, j: {} }; }
  }
  function took(j) {   // 서버가 받은 뒤: 오늘 최고·순위·남은 도전을 서버 말대로
    const s = state(), p = {};
    if (j.best > 0) p.best = Math.max(s.best, int(j.best, 0, MAX_SCORE)); else if (j.score > 0) p.best = Math.max(s.best, int(j.score, 0, MAX_SCORE));
    if (j.rank > 0) p.rank = int(j.rank, 1, 1e7);
    if (typeof j.left === "number") p.n = Math.max(s.n, TRIES - int(j.left, 0, TRIES));
    setState(p);
  }
  // 서버가 바빠 못 올린 기록: 이 기기에 두었다가 같은 날 다시 열면 한 번 더(더 높은 점수를 낮은 점수로 덮지 않음)
  function pend(day, f) {
    let o = null; try { o = JSON.parse(LS(PEND) || "null"); } catch (e) {}
    if (o && o.d === day && o.f && scoreOf(o.f.place, o.f.kills, o.f.secs, o.f.hp) >= scoreOf(f.place, f.kills, f.secs, f.hp)) return;
    LSS(PEND, JSON.stringify({ d: day, f }));
  }
  async function retryPend() {
    let o = null; try { o = JSON.parse(LS(PEND) || "null"); } catch (e) {}
    if (!o) return; LSS(PEND, null);
    if (o.d !== kstDay() || !o.f) return;
    const f = fieldsOf({ ...o.f, win: o.f.place === 1 }), r = await post(o.d, f);
    if (r.k === 1) { took(r.j); paint(); } else if (r.k === 3) { setState({ n: TRIES }); paint(); } else if (r.k === 0) pend(o.d, f);
  }

  // ───────── 순위표(시작 화면 창·결과 화면 옆 칸이 같이 씀) ─────────
  function board(host) {
    host.innerHTML = '<div class="dz-tabs" role="tablist"><button type="button" data-w="0" role="tab">오늘 순위</button><button type="button" data-w="1" role="tab">최근 7일</button></div><ol class="dz-list"></ol><div class="dz-me"></div><div class="dz-note"></div>';
    const list = host.querySelector(".dz-list"), meEl = host.querySelector(".dz-me"), note = host.querySelector(".dz-note");
    let W = 0, seq = 0;
    async function load(fresh) {
      const my = ++seq;
      host.querySelectorAll(".dz-tabs button").forEach(b => { const on = +b.dataset.w === W; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      if (!list.children.length) list.innerHTML = '<li class="none">불러오는 중…</li>';
      const v = await fetchList(W, fresh); if (my !== seq) return;
      const me = LS("nr_nick") || "", s = state();
      if (!Array.isArray(v)) list.innerHTML = `<li class="none">${esc(v.msg)} 게임은 그대로 할 수 있어요.</li>`;
      else if (!v.length) list.innerHTML = `<li class="none">${W ? "최근 7일 기록이 아직 없어요." : "아직 기록이 없어요. 첫 기록의 주인공이 되어 보세요!"}</li>`;
      else list.innerHTML = v.map((x, i) => `<li class="${x.nick === me ? "me" : ""}"><i>${i + 1}</i><span>${esc(String(x.nick || "").slice(0, 16))}${x.t ? " <small>테스터</small>" : ""}</span><b>${num(x.score)}</b></li>`).join("");
      const inTop = Array.isArray(v) && v.some(x => x.nick === me);
      meEl.textContent = !W && !inTop && s.best > 0 && s.rank > 0 ? `내 순위 ${num(s.rank)}위 · ${num(s.best)}점 (기록 올린 때)` : "";
      meEl.classList.toggle("hidden", !meEl.textContent);
      note.classList.toggle("inv", !!W && !hasProfile());
      if (W && !hasProfile()) note.innerHTML = '최근 7일 순위에는 프로필이 있는 사람 기록만 남아요. <button type="button" class="dz-keep">별명·기록 지키기</button>';
      else note.textContent = W ? "7일 가운데 가장 높은 점수로 겨뤄요" : "매일 0시(한국 시간)에 새 섬 · 하루 3번까지 기록";
    }
    host.addEventListener("click", e => {
      e.stopPropagation();
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.w != null) { W = +b.dataset.w; list.innerHTML = ""; load(false); }
      if (b.classList.contains("dz-keep")) keep();
    });
    return { load, tab: w => { W = w ? 1 : 0; } };
  }
  // 프로필 만들기는 원래 있던 '별명·기록 지키기' 창(island-prog.js → 5락실 프로필 페이지)으로
  function keep() { const k = $("prog-keep"); if (k) k.click(); else { try { (window.top || window).location.href = "/profile"; } catch (e) { location.href = "/profile"; } } }

  // ───────── 시작 화면: 오늘의 섬 카드 ─────────
  let card = null, top1 = null, top1Day = "";
  function buildCard() {
    const st = $("start"); if (!st || card) return;
    card = document.createElement("div"); card.id = "daily-card";
    card.innerHTML = '<div class="dc-h"><b>오늘의 섬</b><span class="dc-d"></span></div><div class="dc-s">오늘은 모두 같은 섬 · 혼자 + 봇 7명</div><div class="dc-ch hidden"></div>'
      + '<button type="button" id="daily-go" disabled><b>준비 중…</b><small></small></button><div class="dc-top"></div><div class="dc-r"><span class="dc-my"></span><button type="button" id="daily-rank">오늘 순위</button></div>';
    const how = st.querySelector(".how"); if (how) how.insertAdjacentElement("beforebegin", card); else st.appendChild(card);
    card.addEventListener("click", e => {
      e.stopPropagation();
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "daily-go") begin();
      if (b.id === "daily-rank") openPanel();
    });
    paint();
  }
  function paint() {
    if (!card) return;
    const s = state(), left = TRIES - s.n, C = core(), ok = !!(C && C.ready && C.ready() && C.startDaily);
    card.querySelector(".dc-d").textContent = dayLabel(s.d);
    const go = $("daily-go"); go.disabled = !ok;
    go.querySelector("b").textContent = !ok ? "준비 중…" : left > 0 ? "도전하기" : "연습으로 하기";
    go.querySelector("small").textContent = left > 0 ? `오늘 남은 도전 ${left}/${TRIES}` : "오늘 도전을 다 썼어요 · 순위에는 안 올라가요";
    go.classList.toggle("free", left <= 0);
    card.querySelector(".dc-my").textContent = s.best > 0 ? `내 최고 ${num(s.best)}점${s.rank > 0 ? ` · ${num(s.rank)}위` : ""}` : "";
    const ch = card.querySelector(".dc-ch");
    if (CH) {
      ch.textContent = CH.day === s.d ? `${CH.nick}의 기록 ${num(CH.score)}점에 도전` : `${CH.nick}의 도전장 · 오늘의 섬에서 겨뤄 보세요`;
      ch.classList.remove("hidden"); card.classList.add("chal");
    }
    const tp = card.querySelector(".dc-top");
    tp.textContent = top1Day === s.d && top1 ? `오늘 1위 ${String(top1.nick || "").slice(0, 14)} · ${num(top1.score)}점` : "";
    tp.classList.toggle("hidden", !tp.textContent);
    if (ok && top1Day !== s.d) { top1Day = s.d; top1 = null; fetchList(0, false).then(v => { if (Array.isArray(v) && v[0]) { top1 = v[0]; paint(); } }); }
  }
  function note(t) { if (!card) return; const sm = $("daily-go").querySelector("small"); sm.textContent = t; clearTimeout(note.t); note.t = setTimeout(paint, 3500); }
  // 시작: 남은 도전이 있으면 1번을 쓰고 기록 판, 없으면 연습 판(순위에 안 올라감)
  function begin() {
    const C = core(); if (!C || !C.ready || !C.ready() || !C.startDaily) return false;
    if (window.ISLE_NET && window.ISLE_NET.active) { note("방에서 나온 뒤 눌러 주세요"); return false; }
    const day = kstDay(), seed = seedOf(day), s = state(), scored = s.n < TRIES;
    const run = { day, seed, v: varOf(seed), scored, n: scored ? s.n + 1 : 0 };
    if (!C.startDaily(run)) return false;
    if (scored) setState({ n: s.n + 1 });
    closePanel(); closeShare();
    return true;
  }

  // ───────── 시작 화면: 순위 창 ─────────
  let panel = null, panelBoard = null;
  function openPanel() {
    if (!panel) {
      panel = document.createElement("div"); panel.id = "daily-panel"; document.body.appendChild(panel);
      panel.innerHTML = '<div class="dp"><div class="dp-h"><b>오늘의 섬 순위</b><span class="dp-d"></span><button type="button" data-x="1">닫기</button></div><div class="dz-board"></div></div>';
      panelBoard = board(panel.querySelector(".dz-board"));
      panel.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("button"); if (e.target === panel || (b && b.dataset.x)) closePanel(); });
      panel.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") closePanel(); });
    }
    panel.querySelector(".dp-d").textContent = dayLabel(kstDay());
    panel.classList.remove("hidden"); panelBoard.load(false);
  }
  function closePanel() { if (panel) panel.classList.add("hidden"); }

  // ───────── 결과 화면 ─────────
  let rBox = null, rSide = null, rBoard = null, cur = null;
  function ensureResultDom() {
    const R = $("result"); if (!R || rBox) return !!rBox;
    const stats = R.querySelector(".stats"); if (!stats) return false;
    rBox = document.createElement("div"); rBox.id = "r-daily";
    rBox.innerHTML = '<div class="rd-top"><span class="rd-tag"></span><b class="rd-score"></b><span class="rd-rank"></span><button type="button" id="rd-share">자랑하기</button></div><div class="rd-msg"></div>';
    stats.insertAdjacentElement("afterend", rBox);
    rSide = document.createElement("div"); rSide.id = "r-rank";
    rSide.innerHTML = '<div class="rr-h"><b>오늘의 섬 순위</b><span></span></div><div class="dz-board"></div><button type="button" id="rr-share">자랑하기</button>';   // 자랑하기: 넓은 화면은 점수 옆(#rd-share), 휴대폰 가로는 순위 칸 아래(#rr-share)
    R.appendChild(rSide);
    rBoard = board(rSide.querySelector(".dz-board"));
    const share = e => { e.stopPropagation(); if (e.target.closest("#rd-share, #rr-share") && cur && cur.f) openShare(cur); };
    rBox.addEventListener("click", share); rSide.addEventListener("click", share);
    return true;
  }
  const MSG = {
    live: "아직 경기 중 · 판이 끝나면 점수가 나와요",
    free: "연습 판이라 순위에는 안 올라가요 · 내일 0시에 새 섬이 열려요",
    send: "기록을 올리는 중…",
    limit: "오늘 도전 3번을 이미 다 써서 이 판은 순위에 안 올라가요",
    old: "날짜가 바뀌어 이 판은 순위에 안 올라가요 · 새 섬이 열렸어요",
    bad: "이 판은 순위에 올릴 수 없어요",
    wait: "지금은 순위 서버가 바빠요 · 기록은 이 기기에 두었다가 다음에 다시 올릴게요",
  };
  function paintResult() {
    if (!rBox || !cur) return;
    const run = cur, s = state(), left = TRIES - s.n;
    rBox.querySelector(".rd-tag").textContent = `오늘의 섬 · ${dayLabel(run.day)}`;
    rBox.querySelector(".rd-score").textContent = run.f ? `${num(run.score)}점` : "";
    const rk = rBox.querySelector(".rd-rank");
    rk.textContent = run.sent === "ok" && s.rank > 0 ? `오늘 ${num(s.rank)}위` : "";
    rk.classList.toggle("hidden", !rk.textContent);
    $("rd-share").classList.toggle("hidden", !run.f); $("rr-share").classList.toggle("hidden", !run.f);
    rBox.querySelector(".rd-msg").textContent = !run.f ? MSG.live : !run.scored ? MSG.free
      : run.sent === "ok" ? (run.score >= s.best ? "오늘 내 최고 기록이에요" : `기록을 올렸어요 · 오늘 내 최고 ${num(s.best)}점`) + ` · 남은 도전 ${left}/${TRIES}`
      : MSG[run.sent] || MSG.send;
    rSide.querySelector(".rr-h span").textContent = dayLabel(run.day);
    const ag = $("btn-again");
    if (ag) { ag.disabled = false; ag.textContent = left > 0 ? `다시 도전 (${left}번 남음)` : "연습으로 한 번 더"; }
    const ex = $("btn-exit"); if (ex) ex.classList.remove("hidden");
  }
  async function submit(run) {
    run.sent = "send";
    const r = await post(run.day, run.f);
    if (r.k === 1) { run.sent = "ok"; took(r.j); for (const k in memo) delete memo[k]; top1Day = ""; }
    else if (r.k === 3) { run.sent = "limit"; setState({ n: TRIES }); }
    else if (r.k === 2) run.sent = run.day !== kstDay() ? "old" : "bad";
    else { run.sent = "wait"; pend(run.day, run.f); }
    if (cur === run) { paintResult(); if (rBoard && r.k === 1) await rBoard.load(true); }
    paint();
  }
  // island.js showResult 가 부름. info = null(보통 판) 또는 { run, done, win, place, kills, secs, hp }
  function result(info) {
    const R = $("result"); if (!R) return;
    if (!info || !info.run) { R.classList.remove("daily"); cur = null; closeShare(); return; }
    if (!ensureResultDom()) return;
    R.classList.add("daily");
    const run = info.run, first = cur !== run; cur = run;
    if (info.done && !run.f) {   // 판이 끝난 그때 한 번만: 점수 계산 + (기록 판이면) 올리기
      run.f = fieldsOf(info); run.score = scoreOf(run.f.place, run.f.kills, run.f.secs, run.f.hp);
      if (run.scored) submit(run);
    }
    paintResult();
    if (first) { rBoard.tab(0); rBoard.load(false); }
  }
  function again() { if (!begin()) paintResult(); }

  // ───────── 자랑 카드(캔버스) + 도전 링크 ─────────
  function shareLink(run) {
    let base = location.origin + "/games/eightsome";
    try { if (parent !== window && /^\/games\//.test(parent.location.pathname)) base = parent.location.origin + parent.location.pathname; } catch (e) {}
    return `${base}?c=${run.score}&n=${encodeURIComponent(myNick())}&d=${run.day}`;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function drawCard(cv, run) {
    const W = 1080, H = 1080, g = cv.getContext("2d"), s = state(), F = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
    cv.width = W; cv.height = H;
    // 하늘·바다(시작 화면과 같은 색)
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#1b4d6e"); gr.addColorStop(0.36, "#3a7c8c"); gr.addColorStop(0.6, "#e0a070"); gr.addColorStop(0.64, "#1d5a66"); gr.addColorStop(1, "#0c2c38");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(760, 600, 10, 760, 600, 420); gr.addColorStop(0, "rgba(255, 226, 160, .95)"); gr.addColorStop(0.18, "rgba(255, 204, 136, .5)"); gr.addColorStop(1, "rgba(255, 204, 136, 0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, 648);
    // 섬 + 야자 두 그루(그림자 모양)
    g.fillStyle = "#0e3a40"; g.beginPath(); g.moveTo(470, 652); g.bezierCurveTo(600, 560, 760, 548, 880, 590); g.bezierCurveTo(960, 616, 1010, 640, 1050, 652); g.closePath(); g.fill();
    const palm = (x, y, h, lean) => {
      g.strokeStyle = "#0e3a40"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h); g.stroke();
      g.lineWidth = 7; for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.08 + i * 0.17), L = 62; g.beginPath(); g.moveTo(x + lean, y - h); g.quadraticCurveTo(x + lean + Math.cos(a) * L * 0.6, y - h + Math.sin(a) * L * 0.6 - 16, x + lean + Math.cos(a) * L, y - h + Math.sin(a) * L + 14); g.stroke(); }
    };
    palm(690, 578, 120, 26); palm(790, 566, 92, -18);
    // 밀물 물결
    g.strokeStyle = "rgba(63, 224, 197, .55)"; g.lineWidth = 5;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= W; x += 20) { const y = 676 + k * 22 + Math.sin(x / 70 + k * 1.7) * 6; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.globalAlpha = 0.7 - k * 0.2; g.stroke(); }
    g.globalAlpha = 1;
    // 제목
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.font = `900 132px ${F}`; g.fillStyle = "#2a7f86"; g.fillText("에잇섬", 70, 198); g.fillStyle = "#fff8e6"; g.fillText("에잇섬", 70, 190);
    g.font = `800 34px ${F}`; g.fillStyle = "#3fd0c4"; g.fillText("E I G H T S O M E", 76, 244);
    g.font = `800 36px ${F}`; const tag = `오늘의 섬 · ${run.day.replace(/-/g, ".")}`, tw = g.measureText(tag).width;
    g.fillStyle = "rgba(6, 20, 26, .62)"; rr(g, 70, 280, tw + 48, 64, 32); g.fill(); g.fillStyle = "#fff"; g.fillText(tag, 94, 325);
    // 기록 판
    g.fillStyle = "rgba(8, 30, 38, .86)"; rr(g, 60, 700, W - 120, 250, 34); g.fill();
    g.strokeStyle = "rgba(255, 255, 255, .22)"; g.lineWidth = 2; rr(g, 60, 700, W - 120, 250, 34); g.stroke();
    const nick = cleanNick(myNick()) || "섬사람", PG = window.ISLE_PROG, ft = !!(PG && PG.get && PG.get().ft);
    g.font = `800 40px ${F}`; g.fillStyle = "#bff6ea"; g.fillText(nick, 100, 764);
    if (ft) { const nw = g.measureText(nick).width; g.font = `800 26px ${F}`; const w2 = g.measureText("첫 물때").width; g.strokeStyle = "#3fe0c5"; g.lineWidth = 3; rr(g, 118 + nw, 730, w2 + 30, 44, 22); g.stroke(); g.fillStyle = "#9ff3e3"; g.fillText("첫 물때", 133 + nw, 762); }
    g.font = `900 112px ${F}`; g.fillStyle = "#ffd36b"; const sc = num(run.score); g.fillText(sc, 96, 896);
    const sw = g.measureText(sc).width; g.font = `800 46px ${F}`; g.fillStyle = "#fff"; g.fillText("점", 104 + sw, 896);
    const rank = run.sent === "ok" && s.rank > 0 ? s.rank : 0;
    const cells = [[`${run.f.place}위`, "여덟 명 중"], [`${run.f.kills}`, "처치"]]; if (rank) cells.unshift([`${num(rank)}위`, "오늘 순위"]);
    g.textAlign = "center";
    cells.forEach((c, i) => { const cx = W - 96 - (cells.length - 1 - i) * 156 - 70; g.fillStyle = "rgba(255, 255, 255, .08)"; rr(g, cx - 70, 772, 140, 138, 20); g.fill(); g.font = `900 50px ${F}`; g.fillStyle = "#fff"; g.fillText(c[0], cx, 842, 126); g.font = `700 25px ${F}`; g.fillStyle = "rgba(255, 255, 255, .75)"; g.fillText(c[1], cx, 886, 126); });
    // 한마디 + 주소
    g.font = `900 50px ${F}`; g.fillStyle = "#f3e2b8"; g.fillText("같은 섬에서 내 기록 깨 봐", W / 2, 1012);
    g.font = `700 26px ${F}`; g.fillStyle = "rgba(255, 255, 255, .7)"; g.fillText("5raksil.com/games/eightsome", W / 2, 1054);
    g.textAlign = "left";
  }
  let shareEl = null, shareBlob = null, shareRun = null;
  function tip(t) { if (!shareEl) return; const e = shareEl.querySelector(".ds-tip"); e.textContent = t; }
  function copyLink(link) {
    const fb = () => { try { const ta = document.createElement("textarea"); ta.value = link; ta.style.cssText = "position:fixed;left:-99px;top:0;opacity:0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(link).then(() => true, fb); } catch (e) {}
    return Promise.resolve(fb());
  }
  function openShare(run) {
    if (!shareEl) {
      shareEl = document.createElement("div"); shareEl.id = "daily-share"; document.body.appendChild(shareEl);
      shareEl.innerHTML = '<div class="ds"><canvas width="1080" height="1080" aria-label="자랑 카드"></canvas><div class="ds-side"><b>자랑 카드</b><p>친구에게 보내면 오늘 같은 섬에서 내 기록에 도전할 수 있어요.</p><button type="button" data-a="send" class="go">보내기</button><button type="button" data-a="copy">도전 링크 복사</button><button type="button" data-a="x">닫기</button><div class="ds-tip"></div></div></div>';
      shareEl.addEventListener("click", e => {
        e.stopPropagation();
        const b = e.target.closest("button"); if (!b) { if (e.target === shareEl) closeShare(); return; }
        const a = b.dataset.a, run = shareRun; if (a === "x" || !run) return closeShare();
        const link = shareLink(run);
        if (a === "copy") { copyLink(link).then(ok => tip(ok ? "링크를 복사했어요" : link)); return; }
        // 보내기: 그림까지 같이 보낼 수 있으면 공유 창, 안 되면 그림 저장 + 링크 복사
        const name = `eightsome-${run.day}.png`, text = `에잇섬 오늘의 섬 ${num(run.score)}점 · 같은 섬에서 내 기록 깨 봐`;
        let file = null; try { if (shareBlob && typeof File === "function") file = new File([shareBlob], name, { type: "image/png" }); } catch (er) {}
        if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: "에잇섬 오늘의 섬", text, url: link }).then(() => tip("보냈어요"), er => { if (!er || er.name !== "AbortError") save(name, link); });
        } else save(name, link);
      });
      shareEl.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") closeShare(); });
    }
    shareRun = run; shareBlob = null; tip("");
    const cv = shareEl.querySelector("canvas");
    drawCard(cv, run);
    try { cv.toBlob(b => { shareBlob = b; }, "image/png"); } catch (e) {}
    shareEl.classList.remove("hidden");
  }
  function save(name, link) {
    const cv = shareEl.querySelector("canvas");
    const dl = url => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    try { if (shareBlob) { const u = URL.createObjectURL(shareBlob); dl(u); setTimeout(() => URL.revokeObjectURL(u), 4000); } else dl(cv.toDataURL("image/png")); } catch (e) {}
    copyLink(link).then(ok => tip(ok ? "그림을 저장하고 도전 링크를 복사했어요" : "그림을 저장했어요 · " + link));
  }
  function closeShare() { if (shareEl) shareEl.classList.add("hidden"); }

  Object.assign(API, { state, left: () => TRIES - state().n, paint, begin, again, result, openPanel, closePanel, openShare, shareLink, drawCard, myNick, challenge: () => CH });
  const init = () => { buildCard(); setTimeout(retryPend, 2500); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  // 자정이 지나거나 다른 창에서 기록이 바뀌면 카드 숫자를 다시
  addEventListener("storage", e => { if (e.key === KEY || e.key === null) paint(); });
  addEventListener("focus", paint);
})();

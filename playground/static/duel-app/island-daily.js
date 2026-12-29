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
  // ───────── 친구 도전장(보통 판): ?fs=씨앗&mode=방식&map=·rule=·dmap=·v=맵·규칙·날씨&r=a.b&n=별명 ─────────
  // r = 배틀로얄은 등수.처치, 결투는 내 점수.상대 점수. 보여 주기만 하고 어디에도 기록되지 않음(링크를 고쳐도 자랑 글자만 바뀜)
  function parseDare(search) {
    try {
      const q = new URLSearchParams(search || ""), seed = Number(q.get("fs")), r = /^(\d{1,2})\.(\d{1,2})$/.exec(q.get("r") || ""), n = cleanNick(q.get("n")), m = q.get("mode") || "ffa";
      if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295 || !r || !n || !/^[a-z0-9]{2,10}$/.test(m)) return null;
      const duel = /^(duel|tide)/.test(m), a = +r[1], b = +r[2]; if (duel ? a > 9 || b > 9 : a < 1 || a > 8 || b > 7) return null;
      return { seed, lv: /^[02]$/.test(q.get("lv") || "") ? +q.get("lv") : 1, m, map: q.get("map") || "", rule: q.get("rule") || "", dmap: duel ? q.get("dmap") || (m === "tide4" ? "dune" : "square") : "", duel, g: q.get("g") === "1" ? 1 : 0, a, b, nick: n, n: 0, done: false };
    } catch (e) { return null; }
  }
  const dareQuery = (f, nick) => "?fs=" + f.seed + "&mode=" + f.m + "&map=" + f.map + "&rule=" + f.rule + (f.duel ? "&dmap=" + f.dmap : "") + (VARS.includes(f.v) ? "&v=" + f.v : "") + (f.lv === 0 || f.lv === 2 ? "&lv=" + f.lv : "") + (f.g ? "&g=1" : "") + "&r=" + f.a + "." + f.b + "&n=" + encodeURIComponent(nick);
  // 나(me)와 친구(fr): 결투 = 점수 차이, 그 밖 = 등수 먼저, 같으면 처치. 1 이김 · 0 비김 · -1 짐
  const dareCmp = (me, fr) => Math.sign(fr.duel ? (me.a - me.b) - (fr.a - fr.b) : fr.a - me.a || me.b - fr.b);
  const dareText = f => f.duel ? `${f.a} 대 ${f.b}` : `${f.a}위, 처치 ${f.b}명`;

  const dayLabel = d => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
  const num = n => Number(n || 0).toLocaleString("ko-KR");

  // ───────── 섬 주인·맞수(12/29) ─────────
  // 섬 주인 = 최근 7일 순위 1등(프로필 있는 사람만). 맞수 = 내 바로 위 사람, 순위에 내가 없으면 맨 아래 사람, 위에 아무도 없으면 내 7일 최고 기록. 실제 기록만(봇·꾸며 낸 이름 없음), 이득 없음
  const plainName = n => cleanNick(n).replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 12) || "섬사람";
  function whatOf(score) {   // 점수 → "3위, 처치 2명"(scoreOf 를 거꾸로)
    const s = Math.max(0, Math.floor(+score) || 0), p = s >= 7000 ? 1 : 8 - Math.floor(s / 1000), k = p === 1 ? Math.min(7, Math.floor((s - 7000) / 300)) : Math.floor(s % 1000 / 100);
    return `${p}위, 처치 ${k}명`;
  }
  const isMe = (x, me) => !!me && x.nick === me;
  function ownerOf(list, me) { if (!Array.isArray(list)) return null; const x = list[0]; return x ? { name: plainName(x.nick), score: +x.score || 0, me: isMe(x, me) } : { name: "", score: 0, me: false }; }
  function rivalOf(list, me) {
    if (!Array.isArray(list) || !list.length) return null;
    const i = list.findIndex(x => isMe(x, me)), x = i < 0 ? list[list.length - 1] : i > 0 ? list[i - 1] : list[0];
    return i === 0 ? { own: true, nick: "", score: +x.score || 0, what: "최고 " + whatOf(x.score) } : { own: false, nick: plainName(x.nick), score: +x.score || 0, what: "최고 " + whatOf(x.score) };
  }
  function rivalLine(rv, score) {   // 결과 한 줄
    if (!rv) return "";
    if (rv.own) return score > rv.score ? "내 최고 기록을 넘었어요" : "";
    return score > rv.score ? `맞수 ${rv.nick}의 기록을 넘었어요` : score === rv.score ? `맞수 ${rv.nick}님과 같은 점수예요` : `맞수까지 ${num(rv.score - score)}점`;
  }

  const cut = s => { const a = [...s]; return a.length > 9 ? a.slice(0, 8).join("") + "…" : s; };   // 카드 한 줄: 긴 이름을 줄여 점수가 보이게
  const API = { plainName, whatOf, ownerOf, rivalOf, rivalLine, GAME, TRIES, MAX_SCORE, ADJ, ANI, VARS, kstDay, seedOf, varOf, scoreOf, fieldsOf, cleanNick, parseChallenge, parseDare, dareQuery, dareCmp };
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
  const meNick = () => hasProfile() ? LS("nr_nick") : "";
  let week = null, weekDay = "", weekT = 0;   // 최근 7일 순위(못 불러왔으면 null)
  API.owner = () => ownerOf(week, meNick());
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
  async function post(day, f, rid) {
    try {
      const r = await fetch("/api/score", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ game: GAME, day, score: scoreOf(f.place, f.kills, f.secs, f.hp), nick: myNick(), code: LS("nr_pcode") || undefined, place: f.place, kills: f.kills, secs: f.secs, hp: f.hp, rid }) });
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
  function pend(day, f, r) {
    let o = null; try { o = JSON.parse(LS(PEND) || "null"); } catch (e) {}
    if (o && o.d === day && o.f && scoreOf(o.f.place, o.f.kills, o.f.secs, o.f.hp) >= scoreOf(f.place, f.kills, f.secs, f.hp)) return;
    LSS(PEND, JSON.stringify({ d: day, f, r }));
  }
  const unpend = r => { let o = null; try { o = JSON.parse(LS(PEND) || "null"); } catch (e) {} if (o && o.r === r) LSS(PEND, null); };   // 보낸 바로 그 기록만 지움
  let sending = 0;
  const runId = () => { let s = ""; const a = new Uint8Array(12); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 12; i++) a[i] = Math.random() * 256; } for (const x of a) s += (x % 36).toString(36); return s; };   // 판마다 번호: 다시 보내도 서버가 한 번만 셈
  async function retryPend() {
    if (sending) return;
    let o = null; try { o = JSON.parse(LS(PEND) || "null"); } catch (e) {}
    if (!o) return;
    if (o.d !== kstDay() || !o.f) { LSS(PEND, null); return; }
    const f = fieldsOf({ ...o.f, win: o.f.place === 1 }), r = await post(o.d, f, o.r);
    if (r.k) unpend(o.r);
    if (r.k === 1) { took(r.j); paint(); } else if (r.k === 3) { setState({ n: TRIES }); paint(); }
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
  let card = null;
  function buildCard() {
    const st = $("start"); if (!st || card) return;
    card = document.createElement("div"); card.id = "daily-card";
    card.innerHTML = '<div class="dc-h"><b>오늘의 섬</b><span class="dc-d"></span></div><div class="dc-s">오늘은 모두 같은 섬 · 혼자 + 봇 7명</div><div class="dc-ch hidden"></div>'
      + '<button type="button" id="daily-go" disabled><b>준비 중…</b><small></small></button><div class="dc-top"></div><div class="dc-rv"></div><div class="dc-r"><span class="dc-my"></span><button type="button" id="daily-rank">오늘 순위</button></div>';
    ($("s-side") || st).appendChild(card);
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
    const ow = ownerOf(week, meNick()), rv = rivalOf(week, meNick()), rl = card.querySelector(".dc-rv");
    tp.textContent = !ow ? "" : ow.me ? `지금 섬 주인은 나예요 · ${num(ow.score)}점` : ow.name ? `섬 주인 ${cut(ow.name)} · ${num(ow.score)}점` : "섬 주인 자리가 비어 있어요";
    rl.textContent = !rv || CH ? "" : rv.own ? `넘을 기록 · 내 ${rv.what}` : `맞수 ${cut(rv.nick)} · ${rv.what}`; rl.classList.toggle("hidden", !rl.textContent);
    tp.classList.toggle("hidden", !tp.textContent);
    dareMenu();
    if (ok && (weekDay !== s.d || Date.now() - weekT > 600000)) loadWeek(false);
  }
  async function loadWeek(fresh) { weekDay = kstDay(); weekT = Date.now(); const v = await fetchList(1, fresh); if (Array.isArray(v)) { week = v; paint(); } return week; }
  function note(t) { if (!card) return; const sm = $("daily-go").querySelector("small"); sm.textContent = t; clearTimeout(note.t); note.t = setTimeout(paint, 3500); }
  // 시작: 남은 도전이 있으면 1번을 쓰고 기록 판, 없으면 연습 판(순위에 안 올라감)
  function begin() {
    const C = core(); if (!C || !C.ready || !C.ready() || !C.startDaily) return false;
    if (window.ISLE_NET && window.ISLE_NET.active) { note("방에서 나온 뒤 눌러 주세요"); return false; }
    const day = kstDay(), seed = seedOf(day), s = state(), scored = s.n < TRIES;
    const run = { day, seed, v: varOf(seed), scored, n: scored ? s.n + 1 : 0, rv: scored ? rivalOf(week, meNick()) : null, ow: ownerOf(week, meNick()) };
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
    rBox.innerHTML = '<div class="rd-top"><span class="rd-tag"></span><b class="rd-score"></b><span class="rd-rank"></span><button type="button" id="rd-share">자랑하기</button></div><div class="rd-msg"></div><div class="rd-rv hidden"></div><div class="rd-own hidden"></div>';
    stats.insertAdjacentElement("afterend", rBox);
    rSide = document.createElement("div"); rSide.id = "r-rank";
    rSide.innerHTML = '<div class="rr-h"><b>오늘의 섬 순위</b><span></span></div><div class="dz-board"></div><button type="button" id="rr-share">자랑하기</button>';   // 자랑하기: 넓은 화면은 점수 옆(#rd-share), 휴대폰 가로는 순위 칸 아래(#rr-share)
    R.appendChild(rSide);
    rBoard = board(rSide.querySelector(".dz-board"));
    const share = e => { e.stopPropagation(); if (e.target.closest("#rd-share, #rr-share") && cur && cur.f) openShare(cur); };
    rBox.addEventListener("click", e => { if (e.target.closest(".dz-keep")) { e.stopPropagation(); keep(); } });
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
    const rv = rBox.querySelector(".rd-rv"), ob = rBox.querySelector(".rd-own"), W3 = window.ISLE_WORLD;
    rv.textContent = run.f && run.scored ? rivalLine(run.rv, run.score) : ""; rv.classList.toggle("hidden", !rv.textContent);
    ob.classList.toggle("hidden", !run.own);
    if (run.own && run.own !== run.ownShown) {
      run.ownShown = run.own; ob.innerHTML = run.own === "me" ? "<b>이제 내가 섬 주인이에요</b>" : '<span>별명을 등록하면 다음 1등부터 섬 표지판에 이름이 걸려요</span> <button type="button" class="dz-keep">별명·기록 지키기</button>';
      if (run.own === "me" && W3 && W3.drawOwner) { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 208; W3.drawOwner(cv.getContext("2d"), 512, 208, plainName(meNick())); ob.appendChild(cv); }
    }
    rSide.querySelector(".rr-h span").textContent = dayLabel(run.day);
    const ag = $("btn-again");
    if (ag) { ag.disabled = false; ag.textContent = left > 0 ? `다시 도전 (${left}번)` : "연습으로 한 번 더"; }
    const ex = $("btn-exit"); if (ex) ex.classList.remove("hidden");
  }
  async function submit(run) {
    run.sent = "send";
    const rid = runId(); pend(run.day, run.f, rid); sending++;   // 먼저 적어 둠: 답이 오기 전에 창을 닫아도 다음에 다시 올림
    const r = await post(run.day, run.f, rid); sending--;
    if (r.k) unpend(rid);
    if (r.k === 1) { run.sent = "ok"; took(r.j); for (const k in memo) delete memo[k]; await ownCheck(run); }
    else if (r.k === 3) { run.sent = "limit"; setState({ n: TRIES }); }
    else if (r.k === 2) run.sent = run.day !== kstDay() ? "old" : "bad";
    else run.sent = "wait";
    if (cur === run) { paintResult(); if (rBoard && r.k === 1) await rBoard.load(true); }
    paint();
  }
  // 기록이 저장된 뒤 7일 순위를 새로 불러 1등이 나일 때만 '섬 주인'. 프로필 없이 1등 점수면 등록 안내
  async function ownCheck(run) {
    const was = run.ow, v = await fetchList(1, true); if (!Array.isArray(v)) return;
    week = v; weekDay = kstDay(); weekT = Date.now(); const o = ownerOf(v, meNick());
    if (o.me) { if (!(was && was.me) && run.score >= o.score) run.own = "me"; }
    else if (!hasProfile() && run.score > o.score) run.own = "reg";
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
  // 12/22 자랑 카드: 그라데이션 하늘·야자 그림자 → 첫 화면과 같은 정지 그림 + 우리 글자 로고(섬 = 팔각형 ㅇ). 그림이 아직이면 어두운 바탕으로 먼저 그리고, 오면 다시 그림
  const ART = {}; const art = u => { let i = ART[u]; if (!i && typeof Image === "function") { i = ART[u] = new Image(); i.src = u; } return i; }, okImg = i => i && i.complete && i.naturalWidth > 0;
  const LOGO = [["M15.478,31L34.522,31L48,45.064L48,64.936L34.522,79L15.478,79L2,64.936L2,45.064ZM48,55H67M67,4V106M91,0V110", 0], ["M21.064,6.5L40.936,6.5L55,19.1L55,36.9L40.936,49.5L21.064,49.5L7,36.9L7,19.1ZM85,0V60M51,63V77L12,116M51,77L90,116", 114], ["M58,25H84M84,0V60M22.5,75H84V103.2H22.5Z", 227], ["M31,0V20L-3,64M31,20L65,64", 227, 1]];
  function drawLogo(g, x, y, k, col) {
    g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = col; g.lineWidth = 13.5; g.miterLimit = 6; g.lineCap = "butt"; g.lineJoin = "miter";
    for (const [d, dx, feet] of LOGO) { g.save(); g.beginPath(); g.rect(-4, 0, 334, 110); g.clip(); g.translate(dx, 0); if (feet) { g.beginPath(); g.rect(-9, 0, 109, 54); g.clip(); } g.stroke(new Path2D(d)); g.restore(); }
    g.restore();
  }
  function drawCard(cv, run) {
    const W = 1080, H = 1080, g = cv.getContext("2d"), s = state(), F = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
    cv.width = W; cv.height = H; g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.fillStyle = "#0c1518"; g.fillRect(0, 0, W, H);
    const bg = art("tex/menu_m.jpg?v=1"), PH = 800;
    if (okImg(bg)) { const k = PH / bg.naturalHeight, w = bg.naturalWidth * k; g.drawImage(bg, Math.min(0, W * 0.6 - w * 0.68), 0, w, PH); }
    let gr = g.createLinearGradient(0, 330, 0, PH); gr.addColorStop(0, "rgba(12, 21, 24, 0)"); gr.addColorStop(0.75, "rgba(12, 21, 24, .8)"); gr.addColorStop(1, "#0c1518"); g.fillStyle = gr; g.fillRect(0, 330, W, PH - 329);
    gr = g.createLinearGradient(0, 0, 720, 0); gr.addColorStop(0, "rgba(12, 21, 24, .62)"); gr.addColorStop(1, "rgba(12, 21, 24, 0)"); g.fillStyle = gr; g.fillRect(0, 0, W, PH);
    drawLogo(g, 74, 74, 1.12, "#f4f1e8");
    g.font = `600 30px ${F}`; g.fillStyle = "rgba(244, 241, 232, .8)"; g.fillText("오늘의 섬", 72, 262); g.fillText(run.day.replace(/-/g, "."), 72, 302);
    // 별명(+ 첫 물때 휘장)과 점수
    const nick = cleanNick(myNick()) || "섬사람", PG = window.ISLE_PROG, ft = !!(PG && PG.get && PG.get().ft), em = ft ? art("tex/ui/ft.webp") : null, ex = okImg(em) ? 66 : 0;
    if (ex) g.drawImage(em, 70, 588, 56, 64);
    g.font = `700 42px ${F}`; g.fillStyle = "#fff"; g.fillText(nick, 72 + ex, 636, 620);
    if (ft && !ex) { const nw = Math.min(620, g.measureText(nick).width); g.font = `700 26px ${F}`; g.fillStyle = "rgba(244, 241, 232, .8)"; g.fillText("첫 물때", 90 + nw, 634); }
    g.font = `800 168px ${F}`; const sc = num(run.score); g.fillStyle = "#fff"; g.fillText(sc, 64, 806);
    const sw = g.measureText(sc).width; g.font = `700 48px ${F}`; g.fillStyle = "rgba(255, 255, 255, .8)"; g.fillText("점", 76 + sw, 804);
    // 순위·등수·처치: 얇은 줄로 나눈 세 칸
    const rank = run.sent === "ok" && s.rank > 0 ? s.rank : 0, cells = [[`${run.f.place}위`, "여덟 명 중"], [`${run.f.kills}명`, "처치"]]; if (rank) cells.unshift([`${num(rank)}위`, "오늘 순위"]);
    const cw = (W - 144) / cells.length; g.fillStyle = "rgba(255, 255, 255, .26)"; g.fillRect(72, 848, W - 144, 2);
    cells.forEach((c, i) => { const x = 72 + i * cw; if (i) { g.fillStyle = "rgba(255, 255, 255, .26)"; g.fillRect(x, 872, 2, 74); } const tx = x + (i ? 28 : 0); g.font = `600 25px ${F}`; g.fillStyle = "rgba(255, 255, 255, .66)"; g.fillText(c[1], tx, 894); g.font = `800 50px ${F}`; g.fillStyle = "#fff"; g.fillText(c[0], tx, 948, cw - 40); });
    // 한마디 + 주소
    g.fillStyle = "#e8893a"; g.fillRect(0, 984, W, 96);
    g.font = `800 38px ${F}`; g.fillStyle = "#12181a"; g.fillText("같은 섬에서 내 기록 깨 봐", 72, 1046);
    g.font = `600 25px ${F}`; g.textAlign = "right"; g.fillText("5raksil.com/games/eightsome", W - 72, 1043); g.textAlign = "left";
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
    const paintCard = () => { if (shareRun !== run) return; drawCard(cv, run); try { cv.toBlob(b => { shareBlob = b; }, "image/png"); } catch (e) {} };
    paintCard(); for (const i of [art("tex/menu_m.jpg?v=1"), art("tex/ui/ft.webp")]) if (i && !okImg(i)) i.addEventListener("load", paintCard, { once: true });
    shareEl.classList.remove("hidden");
  }
  // ───────── 친구 도전장(보통 판 결과) ─────────
  const DR = parseDare(location.search), DARE_MAX = 3;
  try { const j = JSON.parse(sessionStorage.getItem("isleResume") || "null"); if (DR && j && j.dare && Date.now() - j.t < 120000) { DR.n = j.dare.n | 0; DR.done = !!j.dare.done; } } catch (e) {}   // 몇 판마다 스스로 다시 열려도 이긴 도전장이 되살아나지 않게(island.js selfRestart 가 적음)
  const dareState = () => DR ? { n: DR.n, done: DR.done } : null; let dLine = null, dRow, dBtn = null, dCur = null;
  const dareFor = c => DR && !DR.done && c.m === DR.m && (DR.duel ? c.dmap === DR.dmap : (c.map || "") === DR.map && (c.rule || "") === DR.rule) ? DR : null;
  function dareMenu() {   // 첫 화면: 시작 단추 위 한 줄. 이기거나 세 판을 다 쓰면 사라짐
    const b = $("btn-start"); if (!DR || !b) return;
    if (!dLine) { dLine = document.createElement("div"); dLine.id = "dare-line"; ($("go-row") || b).insertAdjacentElement("beforebegin", dLine); }
    const md = $("mode-desc"); if (md && matchMedia("(max-height: 500px)").matches && md.nextSibling !== dLine) md.insertAdjacentElement("afterend", dLine);   // 폰 가로: 방식 설명 줄 자리(그 줄은 CSS 로 숨김)
    dLine.classList.toggle("hidden", DR.done);
    dLine.innerHTML = `<b></b><span>'봇과 바로 하기'를 누르면 ${DR.m === "tide4" ? "같은 맵이" : DR.duel ? "같은 결투장이" : "같은 섬이"} 열려요</span>`; dLine.firstChild.textContent = `친구(${DR.nick})의 기록 ${dareText(DR)}` + (DR.lv === 1 ? "" : ` · ${DR.lv ? "고수" : "새내기"} 봇`);
  }
  function dareResult(f) {   // island.js showResult 가 부름. f = null 이면(판이 안 끝남·오늘의 섬·같이 하기) 치움
    const st = document.querySelector("#result .stats"); if (!st) return;
    if (!dRow) {
      dRow = document.createElement("div"); dRow.id = "r-dare"; dRow.innerHTML = '<span></span><button type="button">친구에게 도전장 보내기</button>';
      st.insertAdjacentElement("afterend", dRow); dBtn = dRow.lastChild; dBtn.id = "btn-dare"; dBtn.className = "ghost"; dBtn.addEventListener("click", e => { e.stopPropagation(); if (dCur) sendDare(dCur, dBtn); });
    }
    dRow.classList.toggle("hidden", !f); dBtn.classList.toggle("hidden", !f); if (!f) { dCur = null; return; }
    const low = matchMedia("(max-height: 500px)").matches; if (low !== (dBtn.parentNode !== dRow)) { if (low) $("btn-again").insertAdjacentElement("afterend", dBtn); else dRow.appendChild(dBtn); }   // 폰 가로: 단추는 아래 단추 줄로(카드가 넘쳐 '기록 지키기'가 가려지던 것)
    if (dCur && dCur.key === f.key) return;   // 결과가 두 번 불려도(동료 관전 뒤) 한 번만 셈
    dCur = f; const t = dRow.firstChild; t.textContent = ""; dBtn.textContent = dLbl(); dRow.classList.remove("vs");
    if (dareFor(f) && f.seed === DR.seed) {
      const c = dareCmp(f, DR); DR.n++; DR.done = c > 0 || DR.n >= DARE_MAX;
      dRow.classList.add("vs"); t.textContent = `친구(${DR.nick})는 ${dareText(DR)} · ` + (c > 0 ? "내가 이겼어요" : c === 0 ? "비겼어요" : "아직 친구가 앞서요") + (DR.done ? "" : f.m === "tide4" ? " · 다시 하면 같은 맵" : f.duel ? " · 다시 하면 같은 결투장" : " · 다시 하면 같은 섬"); dareMenu();
    } else t.textContent = f.m === "tide4" ? "같은 맵에서 누가 더 잘하나 겨뤄 보세요" : f.duel ? "같은 결투장에서 누가 더 잘하나 겨뤄 보세요" : "같은 섬에서 누가 더 잘하나 겨뤄 보세요";
  }
  const dLbl = () => matchMedia("(max-height: 500px)").matches ? "도전장 보내기" : "친구에게 도전장 보내기";
  function sendDare(f, btn) {
    const link = shareLink({ score: 0, day: "" }).split("?")[0] + dareQuery(f, myNick()), text = f.m === "tide4" ? `에잇섬 밀물전 ${f.a} 대 ${f.b} · 같은 상대와 붙어 봐` : f.duel ? `에잇섬 결투 ${f.a} 대 ${f.b} · 같은 상대와 붙어 봐` : `에잇섬 ${f.a}위, 처치 ${f.b}명 · 같은 섬에서 나를 이겨 봐`;
    const copy = () => copyLink(link).then(ok => { btn.textContent = ok ? "링크를 복사했어요" : "복사가 안 돼요"; setTimeout(() => { btn.textContent = dLbl(); }, 2500); });
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: "에잇섬", text, url: link }).catch(er => { if (!er || er.name !== "AbortError") copy(); }); else copy();
  }

  function save(name, link) {
    const cv = shareEl.querySelector("canvas");
    const dl = url => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    try { if (shareBlob) { const u = URL.createObjectURL(shareBlob); dl(u); setTimeout(() => URL.revokeObjectURL(u), 4000); } else dl(cv.toDataURL("image/png")); } catch (e) {}
    copyLink(link).then(ok => tip(ok ? "그림을 저장하고 도전 링크를 복사했어요" : "그림을 저장했어요 · " + link));
  }
  function closeShare() { if (shareEl) shareEl.classList.add("hidden"); }

  Object.assign(API, { state, left: () => TRIES - state().n, paint, begin, again, result, openPanel, closePanel, openShare, shareLink, drawCard, myNick, challenge: () => CH, dareState, dareFor, dareResult });
  const init = () => { buildCard(); dareMenu(); setTimeout(retryPend, 2500); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  // 자정이 지나거나 다른 창에서 기록이 바뀌면 카드 숫자를 다시
  addEventListener("storage", e => { if (e.key === KEY || e.key === null) paint(); });
  addEventListener("focus", paint);
})();

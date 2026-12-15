/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 경험치·레벨·꾸미기(BK 12/15 '오래 플레이한 사람에게 메리트, 플레이 자체의 메리트는 안 됨').
// 겉모습만 바뀜: 판(island-sim.js)에는 아무것도 넘기지 않는다. 저장은 이 기기 localStorage(isleProg)뿐.
// 규칙·곡선·꾸미기 표의 기준 문서: docs/EIGHTSOME_PROGRESS.md (규칙을 더할 때는 아래 XP_RULES 에 줄을 더하고 VERSION 을 올리고 문서 표에도 한 줄).
(() => {
  "use strict";
  const KEY = "isleProg", VERSION = 1, MAX_LV = 30;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ───────── 경험치 규칙 표(하나뿐) ─────────
  // kind "add" = 더하기(줄마다 cap), 합계는 BASE_CAP 까지 → kind "mult" = 퍼센트 덧붙임(줄마다 cap %) → 판 합계 MATCH_CAP → kind "bonus" = 상한 밖 보너스(줄마다 cap)
  // m = { surv 초, place, places(순위 칸 수: 혼자 8·듀오 4·4대4 2), win, kills, assists, revives, dmg, streak(이번 판 포함 연속 1위), top3(이번 판 포함 연속 윗자리), firstWinToday }
  const XP_RULES = [
    { id: "play", kind: "add", label: "한 판", cap: 20, since: "2026-12-15", calc: m => (m.surv >= 30 ? 20 : 5), doc: "30초 넘게 버티면 20, 아니면 5" },
    { id: "surv", kind: "add", label: "버틴 시간", cap: 90, since: "2026-12-15", calc: m => Math.floor(m.surv / 4), doc: "4초에 1 (6분 = 90)" },
    { id: "place", kind: "add", label: "순위", cap: 56, since: "2026-12-15", calc: m => (m.places > 1 ? Math.round(56 * (m.places - m.place) / (m.places - 1)) : 0), doc: "1위 56 → 꼴찌 0 (칸 수에 맞춰 고르게)" },
    { id: "win", kind: "add", label: "1위", cap: 30, since: "2026-12-15", calc: m => (m.win ? 30 : 0), doc: "혼자 = 마지막 한 사람, 팀전 = 우리 팀 승리" },
    { id: "kill", kind: "add", label: "처치", cap: 96, since: "2026-12-15", calc: m => m.kills * 12, doc: "1명에 12 (8명까지)" },
    { id: "assist", kind: "add", label: "도움", cap: 30, since: "2026-12-15", calc: m => m.assists * 5, doc: "내가 15초 안에 맞힌 적을 남이 처치하면 5" },
    { id: "revive", kind: "add", label: "동료 살리기", cap: 40, since: "2026-12-15", calc: m => m.revives * 10, doc: "팀전에서 쓰러진 동료를 살리면 10" },
    { id: "dmg", kind: "add", label: "준 피해", cap: 20, since: "2026-12-15", calc: m => Math.floor(m.dmg / 30), doc: "피해 30에 1" },
    { id: "streak", kind: "mult", label: m => `연승 ${m.streak}`, cap: 50, since: "2026-12-15", calc: m => (m.win && m.streak >= 2 ? Math.min(50, m.streak * 10) : 0), doc: "1위를 이어 가면 2연승 +20% … 5연승부터 +50%(최대)" },
    { id: "top3", kind: "mult", label: m => `윗자리 ${m.top3}판 연속`, cap: 15, since: "2026-12-15", calc: m => (!m.win && m.top3 >= 3 ? Math.min(15, (m.top3 - 2) * 5) : 0), doc: "1위 아닌 윗자리(혼자 3위·듀오 2위 안)를 3판 넘게 이어 가면 +5%씩, 최대 +15%(연승 보너스와 같이 안 붙음)" },
    { id: "daywin", kind: "bonus", label: "오늘 첫 1위", cap: 50, since: "2026-12-15", calc: m => (m.win && m.firstWinToday ? 50 : 0), doc: "하루 한 번" },
  ];
  const BASE_CAP = 250, MATCH_CAP = 300;

  // ───────── 레벨 곡선 ─────────
  // 다음 레벨까지 = 220 + 52·(레벨-1)^1.12 (10 단위). 보통 한 판 ≈ 120 → 5레벨 ≈ 11판(첫 저녁), 30레벨 ≈ 300판(하루 1시간 3~4주)
  const NEED = [0]; for (let l = 1; l < MAX_LV; l++) NEED[l] = Math.round((220 + 52 * Math.pow(l - 1, 1.12)) / 10) * 10;
  const CUM = [0, 0]; for (let l = 1; l < MAX_LV; l++) CUM[l + 1] = CUM[l] + NEED[l];
  function levelOf(xp) { let l = 1; while (l < MAX_LV && xp >= CUM[l + 1]) l++; return l; }
  function lvInfo(xp) { const lv = levelOf(xp); if (lv >= MAX_LV) return { lv, cur: 0, need: 0, k: 1 }; const cur = xp - CUM[lv], need = NEED[lv]; return { lv, cur, need, k: cur / need }; }

  // ───────── 꾸미기(겉모습만) ─────────
  // suit: 군복 천의 올리브 부분만 새 색(a 바탕·b 얼룩·c 밝은 얼룩), helmet: 헬멧 천 색, gun: 총 폴리머 마감, tag: 같이 하기 이름표 앞 칭호
  const SLOTS = [["suit", "군복"], ["helmet", "헬멧"], ["gun", "총 마감"], ["tag", "칭호"]];
  const ITEMS = [
    { id: "desert", slot: "suit", lv: 2, name: "사막 군복", a: "#9a8257", b: "#6a5434", c: "#b89c6a" },
    { id: "sandhelm", slot: "helmet", lv: 3, name: "모래 헬멧", col: "#9c8558" },
    { id: "sandgun", slot: "gun", lv: 4, name: "모래 마감", col: "#a8905e", amt: 0.85 },
    { id: "rookie", slot: "tag", lv: 5, name: "섬 신병", col: "#9be15d" },
    { id: "forest", slot: "suit", lv: 6, name: "숲 위장복", a: "#536f37", b: "#2c3d21", c: "#7d8a44" },
    { id: "navyhelm", slot: "helmet", lv: 8, name: "남색 헬멧", col: "#33456b" },
    { id: "nightsea", slot: "suit", lv: 10, name: "밤바다 군복", a: "#36527c", b: "#1f2e4a", c: "#5a86b8", star: 1 },
    { id: "tidegun", slot: "gun", lv: 12, name: "청록 마감", col: "#2fa39a", amt: 0.9 },
    { id: "mudflat", slot: "suit", lv: 14, name: "갯벌 군복", a: "#6e6457", b: "#463f36", c: "#8f8572" },
    { id: "hunter", slot: "tag", lv: 16, name: "밀물 사냥꾼", col: "#4cc3ff" },
    { id: "whitehelm", slot: "helmet", lv: 18, name: "흰 헬멧", col: "#d5dade" },
    { id: "snow", slot: "suit", lv: 20, name: "설원 군복", a: "#aab4bf", b: "#5f6b78", c: "#dfe5ea", star: 1 },
    { id: "goldgun", slot: "gun", lv: 24, name: "황금 마감", col: "#d9a62e", amt: 1, metal: 1, star: 1 },
    { id: "ace", slot: "tag", lv: 27, name: "에잇섬 고수", col: "#ffc93c" },
    { id: "sunset", slot: "suit", lv: 30, name: "노을 군복", a: "#b0542f", b: "#5e2a1e", c: "#e39150", star: 1 },
    { id: "legend", slot: "tag", lv: 30, name: "섬의 전설", col: "#ff8a5c", star: 1 },
  ];
  const BY_ID = {}; for (const it of ITEMS) BY_ID[it.id] = it;

  // ───────── 저장(망가져도 버팀) ─────────
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
  function fresh() { return { v: VERSION, xp: 0, eq: { suit: null, helmet: null, gun: null, tag: null }, streak: 0, top3: 0, day: 0, dayWin: 0, n: 0 }; }
  let P = null;
  function load() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { o = null; }
    const p = fresh();
    if (o && typeof o === "object") {
      p.xp = num(o.xp, 0, CUM[MAX_LV] * 20); p.streak = num(o.streak, 0, 999); p.top3 = num(o.top3, 0, 999); p.day = num(o.day, 0, 99999999); p.dayWin = num(o.dayWin, 0, 1); p.n = num(o.n, 0, 1e7);
      const lv = levelOf(p.xp);
      if (o.eq && typeof o.eq === "object") for (const [s] of SLOTS) { const it = BY_ID[o.eq[s]]; if (it && it.slot === s && it.lv <= lv) p.eq[s] = it.id; }
    }
    return (P = p);
  }
  function save() { try { const lv = levelOf(P.xp); localStorage.setItem(KEY, JSON.stringify({ ...P, lv, unlocked: ITEMS.filter(i => i.lv <= lv).map(i => i.id) })); } catch (e) {} }
  function get() { return P || load(); }
  function equip(slot, id) { const p = get(), it = id && BY_ID[id]; if (id && (!it || it.slot !== slot || it.lv > levelOf(p.xp))) return false; p.eq[slot] = id || null; save(); fire(); return true; }
  // 같이 하기: 내 꾸미기를 'suit.helmet.gun.tag' 짧은 글로. 받은 글은 아는 id 만 남김(레벨은 남의 기기라 못 봄 · 겉모습뿐이라 괜찮음)
  function cosCode() { const e = get().eq; return SLOTS.map(([s]) => e[s] || "").join("."); }
  function parseCos(str) { const out = {}; if (typeof str !== "string" || str.length > 80) return out; const a = str.split("."); SLOTS.forEach(([s], i) => { const it = BY_ID[a[i]]; if (it && it.slot === s) out[s] = it; }); return out; }
  function myCos() { const e = get().eq, out = {}; for (const [s] of SLOTS) if (e[s]) out[s] = BY_ID[e[s]]; return out; }
  const listeners = []; function fire() { for (const f of listeners) try { f(myCos()); } catch (e) {} }

  // ───────── 판 끝 정산 ─────────
  function award(m0) {
    const p = get(), d = today();
    if (p.day !== d) { p.day = d; p.dayWin = 0; }
    const m = Object.assign({ surv: 0, place: 8, places: 8, win: false, kills: 0, assists: 0, revives: 0, dmg: 0 }, m0);
    m.surv = Math.max(0, Math.min(3600, +m.surv || 0)); m.place = Math.max(1, Math.min(m.places, m.place | 0 || m.places));
    const upper = m.win || m.place <= Math.max(1, Math.ceil(m.places * 3 / 8));
    m.streak = m.win ? p.streak + 1 : 0; m.top3 = upper ? p.top3 + 1 : 0; m.firstWinToday = m.win && !p.dayWin;
    const lines = []; let base = 0, pct = 0, bonus = 0;
    for (const r of XP_RULES) {
      const v = Math.max(0, Math.min(r.cap, Math.round(r.calc(m) || 0))); if (!v) continue;
      const label = typeof r.label === "function" ? r.label(m) : r.label;
      if (r.kind === "add") { base += v; lines.push({ id: r.id, label, v }); }
      else if (r.kind === "mult") { pct += v; lines.push({ id: r.id, label, pct: v }); }
      else { bonus += v; lines.push({ id: r.id, label, v, bonus: 1 }); }
    }
    const capped = base > BASE_CAP; base = Math.min(BASE_CAP, base);
    let total = Math.min(MATCH_CAP, Math.round(base * (1 + pct / 100)));
    for (const l of lines) if (l.pct) l.v = Math.round(base * l.pct / 100);
    total += bonus;
    const before = p.xp, lv0 = levelOf(before);
    p.xp = before + total; p.streak = m.streak; p.top3 = m.top3; p.n++; if (m.firstWinToday) p.dayWin = 1;
    const lv1 = levelOf(p.xp);
    save();
    return { lines, total, capped, before, after: p.xp, lv0, lv1, streak: m.streak, unlocked: ITEMS.filter(i => i.lv > lv0 && i.lv <= lv1) };
  }
  function addXp(n) { const p = get(), lv0 = levelOf(p.xp); p.xp = Math.max(0, p.xp + (n | 0)); save(); badge(); return { xp: p.xp, lv0, lv: levelOf(p.xp) }; }

  // ───────── 화면: 시작 화면 배지 ─────────
  function badge() {
    const st = $("start"); if (!st) return;
    let b = $("prog-badge");
    if (!b) {
      b = document.createElement("button"); b.id = "prog-badge"; b.type = "button";
      const tag = st.querySelector(".tag"); (tag || st.firstChild).insertAdjacentElement("afterend", b);
      b.addEventListener("click", e => { e.stopPropagation(); openEquip(); });
    }
    const p = get(), I = lvInfo(p.xp), t = p.eq.tag && BY_ID[p.eq.tag];
    b.innerHTML = `<span class="lv">Lv ${I.lv}</span><span class="pb"><i style="width:${(I.k * 100).toFixed(1)}%"></i></span><span class="nx">${I.lv >= MAX_LV ? "최고 레벨" : `${I.cur}/${I.need}`}</span>${t ? `<span class="ti" style="color:${t.col}">${esc(t.name)}</span>` : ""}<span class="eqb">꾸미기</span>`;
  }

  // ───────── 화면: 꾸미기 ─────────
  function swatch(it) {
    if (!it) return "background:#4f5a36";
    if (it.slot === "suit") return `background:radial-gradient(circle at 25% 30%, ${it.b} 0 18%, transparent 19%),radial-gradient(circle at 70% 65%, ${it.b} 0 20%, transparent 21%),radial-gradient(circle at 70% 20%, ${it.c} 0 12%, transparent 13%),radial-gradient(circle at 30% 80%, ${it.c} 0 11%, transparent 12%),${it.a}`;
    if (it.slot === "gun") return `background:linear-gradient(160deg, ${it.col}, #2b2d2f 140%)`;
    return `background:${it.col}`;
  }
  let eqSlot = "suit";
  function drawPreview(cv) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, c = myCos();
    g.clearRect(0, 0, W, H);
    const suit = c.suit || { a: "#5a6338", b: "#3d4427", c: "#7a7d4a" }, helm = c.helmet ? c.helmet.col : "#4c5531", gun = c.gun ? c.gun.col : "#2b2d2f";
    const cx = W / 2;
    // 얼룩무늬 천(같은 씨앗 = 같은 무늬)
    const cloth = (x, y, w, h) => {
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip(); g.fillStyle = suit.a; g.fillRect(x, y, w, h);
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? suit.b : suit.c; g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, 5 + rnd() * 9, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); }
      g.restore();
    };
    cloth(cx - 34, 70, 68, 78);    // 몸
    cloth(cx - 30, 146, 26, 70); cloth(cx + 4, 146, 26, 70);   // 다리
    cloth(cx - 52, 74, 18, 62); cloth(cx + 34, 74, 18, 62);    // 팔
    g.fillStyle = "#1c1e1b"; g.fillRect(cx - 32, 212, 28, 12); g.fillRect(cx + 4, 212, 28, 12);   // 장화
    g.fillStyle = "#e9b98f"; g.beginPath(); g.arc(cx, 52, 18, 0, 7); g.fill();   // 얼굴
    g.fillStyle = helm; g.beginPath(); g.ellipse(cx, 44, 24, 17, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 26, 42, 52, 6);   // 헬멧
    g.fillStyle = "#3fe0c5"; g.fillRect(cx - 52, 86, 18, 6); g.fillRect(cx + 34, 86, 18, 6);   // 완장(팀 색은 그대로)
    g.save(); g.translate(cx + 18, 118); g.rotate(-0.25); g.fillStyle = gun; g.fillRect(-10, -6, 70, 12); g.fillStyle = "#1d2127"; g.fillRect(56, -3, 22, 6); g.fillRect(4, 4, 9, 16); g.restore();   // 총
    if (c.tag) { g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.fillStyle = c.tag.col; g.fillText(c.tag.name, cx, 16); }
  }
  function openEquip() {
    let ov = $("equip");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "equip"; document.body.appendChild(ov);
      ov.addEventListener("click", e => {
        e.stopPropagation();
        const b = e.target.closest("button"); if (!b) { if (e.target === ov) closeEquip(); return; }
        if (b.dataset.x) return closeEquip();
        if (b.dataset.s) { eqSlot = b.dataset.s; return paintEquip(); }
        if (b.dataset.i != null) { if (b.disabled) return; equip(eqSlot, b.dataset.i || null); paintEquip(); badge(); }
      });
      ov.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") closeEquip(); });
    }
    ov.classList.remove("hidden"); paintEquip();
  }
  function closeEquip() { const ov = $("equip"); if (ov) ov.classList.add("hidden"); }
  function paintEquip() {
    const ov = $("equip"), p = get(), I = lvInfo(p.xp), lv = I.lv;
    const list = ITEMS.filter(i => i.slot === eqSlot), cur = p.eq[eqSlot];
    const def = { suit: "기본 올리브", helmet: "기본 헬멧", gun: "기본 검정", tag: "칭호 없음" }[eqSlot];
    ov.innerHTML = `<div class="eqc"><div class="eqh"><b>꾸미기</b><span>Lv ${lv}${lv < MAX_LV ? ` · 다음 레벨까지 ${I.need - I.cur}` : " · 최고 레벨"}</span><button data-x="1" class="eqx" aria-label="닫기">닫기</button></div>
      <div class="eqb"><canvas id="eq-prev" width="160" height="230"></canvas>
      <div class="eqr"><div class="eqt">${SLOTS.map(([s, t]) => `<button data-s="${s}" class="${s === eqSlot ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="eqg"><button data-i="" class="${!cur ? "on" : ""}"><i style="${swatch(null)}"></i><span>${def}</span></button>${list.map(it => { const lock = it.lv > lv; return `<button data-i="${it.id}" class="${cur === it.id ? "on" : ""}${lock ? " lock" : ""}${it.star ? " star" : ""}" ${lock ? "disabled" : ""}><i style="${swatch(it)}"></i><span>${esc(it.name)}</span><small>${lock ? `Lv ${it.lv}에 열림` : cur === it.id ? "입는 중" : `Lv ${it.lv}`}</small></button>`; }).join("")}</div>
      <div class="eqn">겉모습만 바뀌어요 · 능력치·체력·총알은 모두 똑같아요 · 레벨은 판을 끝까지 할수록 올라요</div></div></div></div>`;
    drawPreview($("eq-prev"));
  }

  // ───────── 화면: 결과 카드 경험치 ─────────
  function showResult(res, host) {
    let box = $("r-xp");
    if (!box) { box = document.createElement("div"); box.id = "r-xp"; host.insertAdjacentElement("afterend", box); }
    if (!res) { box.innerHTML = '<div class="xpwait">팀 결과가 나오면 경험치가 들어와요</div>'; return; }
    const i0 = lvInfo(res.before), i1 = lvInfo(res.after), up = res.lv1 > res.lv0;
    box.innerHTML = `<div class="xprow">${res.lines.map(l => `<span class="${l.pct ? "mul" : l.bonus ? "bon" : ""}">${esc(l.label)} <b>+${l.v}${l.pct ? ` (${l.pct}%)` : ""}</b></span>`).join("")}</div>
      <div class="xpbar"><span class="lv">Lv <b>${i0.lv}</b></span><span class="pb"><i style="width:${(i0.k * 100).toFixed(1)}%"></i></span><span class="tot">+${res.total} XP</span></div>
      <div class="xpup hidden"></div>`;
    const bar = box.querySelector(".pb i"), lvb = box.querySelector(".lv b"), upEl = box.querySelector(".xpup");
    // 막대가 차오름: 레벨이 오르면 끝까지 채우고 다음 레벨에서 다시
    let lvNow = i0.lv; const steps = [];
    for (let l = i0.lv; l < i1.lv; l++) steps.push([l, 100]);
    steps.push([i1.lv, i1.k * 100]);
    let si = 0;
    const next = () => {
      if (si >= steps.length) return;
      const [l, w] = steps[si++];
      if (l !== lvNow) { lvNow = l; lvb.textContent = l; bar.style.transition = "none"; bar.style.width = "0%"; void bar.offsetWidth; }
      bar.style.transition = "width .6s ease-out"; bar.style.width = w.toFixed(1) + "%";
      setTimeout(next, 650);
    };
    setTimeout(next, 250);
    if (up) setTimeout(() => {
      upEl.classList.remove("hidden");
      upEl.innerHTML = `<b>레벨 업! Lv ${res.lv1}</b>${res.unlocked.length ? ` · 새 꾸미기: ${res.unlocked.map(i => esc(i.name)).join(", ")} <button type="button" class="xpeq">꾸미기</button>` : ""}`;
      const q = upEl.querySelector(".xpeq"); if (q) q.onclick = e => { e.stopPropagation(); openEquip(); };
    }, 650 * steps.length);
    badge();
  }

  window.ISLE_PROG = { VERSION, XP_RULES, BASE_CAP, MATCH_CAP, NEED, CUM, MAX_LV, ITEMS, SLOTS, levelOf, lvInfo, get, load, equip, cosCode, parseCos, myCos, award, addXp, badge, openEquip, closeEquip, showResult, onChange: f => listeners.push(f) };
  load();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", badge); else badge();
})();

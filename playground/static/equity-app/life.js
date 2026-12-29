/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 인생 모드 1장 「스물다섯, 바닥」 — 120일, 4막, 장 목표 3개, 퀘스트, 동네 장소 사건, 도감, 장 결말
// game.js 뒤에 읽는다. 사건·퀘스트 데이터는 content/ch1_act*.js (window.CH1).
(function () {
  const DAYS = 120;
  const ACTS = [null, { ko: "생존", from: 1 }, { ko: "일", from: 31 }, { ko: "사람", from: 61 }, { ko: "선택", from: 91 }];
  const ACT_INTRO = [null,
    "주머니엔 몇천 원, 잘 곳은 박스 한 장. 겨울이 오기 전에 길에서 벗어나야 한다.",
    "몸은 겨우 실내로 들어왔다. 이제는 '일'이다. 어디서, 누구 밑에서, 얼마를 받고 버틸 것인가.",
    "돈이 조금 돌기 시작하자 사람이 보인다. 엄마, 형, 친구, 그리고 마음이 가는 사람.",
    "마지막 한 달. 이 장이 끝날 때, 나는 어디에 누구와 서 있을까."];
  const PLACES = [
    ["home", "🏠 집"], ["jobcenter", "📋 일자리센터"], ["office", "🏢 사무실"], ["market", "🛒 시장"],
    ["scrapyard", "♻ 고물상"], ["bank", "🏦 은행"], ["community", "🤝 주민센터"], ["hospital", "🏥 병원"],
    ["library", "📚 도서관"], ["cafe", "☕ 카페"], ["park", "🌳 공원"]
  ];
  const PLACE_IDLE = {
    home: "잠깐 누워 숨을 고른다.", jobcenter: "게시판엔 오늘도 비슷한 공고뿐이다.", office: "불 꺼진 사무실 앞을 지나간다.",
    market: "떨이 채소 냄새가 난다.", scrapyard: "김 사장은 저울만 보고 있다.", bank: "번호표만 뽑고 돌아섰다.",
    community: "안내문을 몇 장 챙겼다.", hospital: "대기실 의자에 잠깐 앉았다 나왔다.", library: "창가 자리는 벌써 찼다.",
    cafe: "커피값이 아까워 창밖만 봤다.", park: "벤치에 앉아 사람들 걷는 걸 봤다."
  };
  const GOALS = [
    { id: "g1", ko: "거리 탈출", due: 30, ok: (s) => s.housingId !== "street_box", failKo: "거리를 못 벗어났다. 쉼터와 지인 집을 떠도는 길로 간다.", failFlag: "c1_goal1_fail", okFlag: "c1_goal1_ok" },
    { id: "g2", ko: "첫 정식 일자리 또는 첫 사업", due: 70, ok: (s) => ["c1_contract_signed", "c1_job_office", "c1_stall_owner"].some((f) => (s.storyFlags || []).includes(f)) || (s.storyFlags || []).includes("c1r_job") || (s.ownedAssets || []).length > 0, failKo: "아직 그날 벌어 그날 산다. 일용직 인생이 이어진다.", failFlag: "c1_goal2_fail", okFlag: "c1_goal2_ok" },
    { id: "g3", ko: "내 이름으로 계약한 방", due: 120, ok: (s) => (s.storyFlags || []).includes("c1_lease_signed") || s.day >= 91 && (["oneroom", "officetel", "penthouse"].includes(s.housingId) || !!s.ownHome), failKo: "내 이름의 방은 다음으로 미뤘다.", failFlag: "c1_goal3_fail", okFlag: "c1_goal3_ok" }
  ];
  const data = () => window.CH1 || { events: [], quests: [], endings: [] };
  const S = () => state;
  const has = (f) => (S().storyFlags || []).includes(f);
  const flag = (f) => { if (f && !has(f)) S().storyFlags.push(f); };
  const actOf = (d) => (d >= 91 ? 4 : d >= 61 ? 3 : d >= 31 ? 2 : 1);

  function statVal(key) {
    const s = S();
    if (key in s && typeof s[key] === "number") return s[key];
    if (s.knowledge && key in s.knowledge) return s.knowledge[key];
    if (s.trust && key in s.trust) return s.trust[key];
    if (s.bond && key in s.bond) return s.bond[key];
    return 0;
  }
  function goalMet(g) {
    if (!g) return false;
    const s = S();
    switch (g.kind) {
      case "cash": return s.cash >= g.value;
      case "nw": return calcNetWorth() >= g.value;
      case "flag": return has(g.key);
      case "stat": return statVal(g.key) >= g.value;
      case "housing": {
        const ids = HOUSINGS.map((h) => h.id);
        return ids.indexOf(s.housingId) >= ids.indexOf(g.key);
      }
      default: return false;
    }
  }
  function goalProgress(g) {
    const s = S();
    switch (g.kind) {
      case "cash": return `${fmtKRW(s.cash)} / ${fmtKRW(g.value)}`;
      case "nw": return `${fmtKRW(calcNetWorth())} / ${fmtKRW(g.value)}`;
      case "stat": return `${statVal(g.key)} / ${g.value}`;
      case "flag": return has(g.key) ? "됨" : "아직";
      case "housing": return goalMet(g) ? "됨" : "아직";
      default: return "";
    }
  }
  function applyEffect(eff) {
    if (!eff) return "";
    applyChoice(eff);
    let r = "";
    if (eff.fx) r = eff.fx(S()) || "";
    if (eff.chron) addChronicle(eff.chron);
    return r;
  }
  const qs = () => (S().quests = S().quests || {});

  // 새로 시작할 퀘스트를 연다. 메인 퀘스트는 알림 목록에 담는다.
  function startQuests(notes) {
    const act = actOf(S().day);
    for (const q of data().quests) {
      if (qs()[q.id] || q.act > act) continue;
      if (q.startFlag ? !has(q.startFlag) : q.act !== act) continue;
      qs()[q.id] = { st: "on", d: S().day };
      addLog(`📜 새 ${q.type === "main" ? "큰 줄기" : "인물"} 퀘스트: ${q.titleKo}`, "good");
      if (notes) notes.push(`📜 ${q.type === "main" ? "【큰 줄기】" : `【${q.npc || "인물"}】`} ${q.titleKo}\n${q.descKo}\n기한: D${q.deadline}`);
    }
  }
  // 끝난 퀘스트 처리. 결과 문장 목록을 돌려준다.
  function settleQuests(final, doneOnly) {
    const out = [];
    for (const q of data().quests) {
      const st = qs()[q.id];
      if (!st || st.st !== "on") continue;
      if (goalMet(q.goal)) {
        st.st = "done";
        const r = applyEffect(q.reward);
        flag(q.doneFlag);
        addChronicle(`퀘스트 완료: ${q.titleKo}`);
        out.push(`✅ ${q.titleKo}\n${q.rewardKo || ""}${r ? `\n${r}` : ""}`);
      } else if (!doneOnly && (S().day > q.deadline || (final && S().day >= q.deadline))) {
        st.st = "fail";
        const r = applyEffect(q.fail);
        flag(q.failFlag);
        addChronicle(`퀘스트 실패: ${q.titleKo}`);
        out.push(`❌ ${q.titleKo}\n${q.failKo || ""}${r ? `\n${r}` : ""}`);
      }
    }
    return out;
  }
  function settleGoals(final) {
    const out = [];
    const s = S();
    s.c1goals = s.c1goals || {};
    for (const g of GOALS) {
      if (s.c1goals[g.id]) continue;
      if (g.ok(s)) { s.c1goals[g.id] = "ok"; flag(g.okFlag); addChronicle(`장 목표 달성: ${g.ko} (D${s.day})`); out.push(`🎯 장 목표 달성: ${g.ko}`); }
      else if (s.day > g.due || (final && s.day >= g.due)) { s.c1goals[g.id] = "fail"; flag(g.failFlag); addChronicle(`장 목표 놓침: ${g.ko}`); out.push(`⌛ 장 목표 놓침: ${g.ko}\n${g.failKo}`); }
    }
    return out;
  }

  // 달력: 인생 모드 1일 = 11월 1일
  function dateKo(d) {
    const t = new Date(Date.UTC(2026, 10, 1) + (d - 1) * 86400000);
    return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`;
  }
  // 이야기 감독: 너무 평탄하면 변수를 키우고, 나쁜 일이 몰리면 숨 쉴 틈을 준다
  function director(s) {
    const nw = calcNetWorth();
    s.nwHist = (s.nwHist || []).concat([nw]).slice(-12);
    const h = s.nwHist;
    const base = Math.max(300000, Math.abs(h[0]));
    const calm = s.day - (s.lastShock || 0);
    const drop5 = h.length >= 6 ? (h[h.length - 6] - nw) / Math.max(300000, Math.abs(h[h.length - 6])) : 0;
    const flat = h.length >= 10 && Math.abs(nw - h[0]) / base < 0.15;
    s.shockBoost = 1;
    if (calm >= 10 && flat) s.shockBoost = 3;          // 지루함 → 큰 변수
    else if (calm >= 7 && nw > 3000000 && drop5 < 0) s.shockBoost = 1.6; // 잘 나갈 때 흔들기
    const hard = drop5 > 0.35 || s.mental < 18 || (s.cash < 5000 && s.stamina < 25);
    if (hard) s.shockBoost = 0;
    if (hard && s.day - (s.lastRelief || -99) >= 9) {
      const pool = (data().relief || []).filter((e) => !s.seenEvents.includes(e.id) && (!e.when || e.when(s)));
      if (pool.length) {
        const ev = pool[Math.floor(rand() * pool.length)];
        s.lastRelief = s.day;
        return ev;
      }
    }
    return null;
  }
  function seen(id) {
    const meta = loadMeta();
    meta.dex = meta.dex || [];
    if (!meta.dex.includes(id)) { meta.dex.push(id); saveMeta(meta); return true; }
    return false;
  }

  function enterPlace(pid) {
    const s = S();
    if (s.ap < 1) { addLog("AP가 없어 더 못 돌아다닌다", "bad"); render(); return false; }
    s.ap -= 1;
    s.placeVisits = s.placeVisits || {};
    s.placeVisits[pid] = (s.placeVisits[pid] || 0) + 1;
    const here = data().events.filter((e) => e.place === pid && eventEligible(e));
    const pool = here.filter((e) => !e.extra); // 이야기 줄기 사건이 먼저
    const rnd = mulberry(((s.seed || 1) * 31 + s.day * 7 + s.placeVisits[pid] * 131 + pid.length) >>> 0);
    let ev = null;
    if (pool.length) {
      // 내가 고른 길의 사건이 공통 줄기보다 먼저(같은 장소에 둘 다 기다릴 때)
      const mine = (e) => (/^ch1r_(labor|skill|trade|study)_/.test(e.id) ? 1 : 0);
      pool.sort((a, b) => mine(b) - mine(a) || (b.reqFlags ? 1 : 0) - (a.reqFlags ? 1 : 0) || a.minDay - b.minDay);
      ev = pool[0];
      if (ev.chance && rnd() > ev.chance) { s.seenEvents.push(ev.id); ev = null; }
    }
    // 곁가지 사건(extra): 판마다 다른 것이 나오게 시드로 고른다. 같은 장소에서 연달아 나오지 않게 70%, 하루 3장까지.
    if (!ev) {
      // 감독관 1회 4번: 고를 수 있는 선택지가 하나도 없는 곁가지 카드는 뽑지 않는다(넘기기만 하고 소모되는 것 방지)
      const canPick = (c) => !((c.ap && s.ap < c.ap) || (c.reqCash && s.cash < c.reqCash) || (c.req && !c.req(s)));
      const ex = here.filter((e) => e.extra && (typeof e.choices === "function" ? e.choices(s) : e.choices).some(canPick));
      if (s.exDay !== s.day) { s.exDay = s.day; s.exN = 0; }
      // 인생 길을 고른 뒤에는 곁가지를 줄인다(내 길 이야기가 묻히지 않게): 길 첫 20일은 35%, 그 뒤 55%, '일자리' 곁가지는 1/3
      const onRoute = (s.storyFlags || []).includes("c1r_chosen");
      if (ex.length && s.exN < 3 && rnd() < (onRoute ? (s.day <= 30 ? 0.35 : 0.55) : 0.7)) {
        const w = ex.map((e) => (e.reqFlags ? 3 : 1) * (onRoute && /^ch1x_work_/.test(e.id) ? 0.34 : 1));
        let r = rnd() * w.reduce((x, y) => x + y, 0);
        for (let i = 0; i < ex.length; i++) { r -= w[i]; if (r <= 0) { ev = ex[i]; break; } }
        if (ev) s.exN += 1;
      }
    }
    // 시험관 1회 3번: 카드를 띄운 채 새로고침하면 같은 카드가 또 나왔다 → 본 것으로 적은 뒤 저장(fireEvent 가 적으므로 여기선 한 번만)
    if (ev && !s.seenEvents.includes(ev.id)) s.seenEvents.push(ev.id);
    saveState();
    render();
    if (ev) {
      fireEvent(ev);
      return true;
    }
    const name = (PLACES.find((p) => p[0] === pid) || [pid, pid])[1];
    const dl = (data().daily || {})[pid];
    s.dailyCd = s.dailyCd || {};
    // 다시 나오는 일상 사건: 쉬는 날(cooldown)이 지난 것 중 하나, 60% 확률
    // 이웃: 그 장소에 자주 오는 사람을 만난다
    if (window.Nb) {
      if (!s.nb) Nb.init(s);
      const ne = Nb.atPlace(s, pid);
      if (ne) { fireEvent(ne); return true; }
    }
    // 사건 문법: 틀 + 빈칸으로 만든 그날의 일
    if (window.Grammar && rnd() < 0.5) {
      const ge = Grammar.make(s, pid);
      if (ge) { fireEvent(ge); return true; }
    }
    if (dl && dl.events && rnd() < 0.6) {
      const ok = dl.events.filter((e) => s.day - (s.dailyCd[e.id] || -99) >= (e.cooldown || 8) && (!e.when || e.when(s)));
      if (ok.length) {
        const de = ok[Math.floor(rnd() * ok.length)];
        s.dailyCd[de.id] = s.day;
        fireEvent(de);
        return true;
      }
    }
    const idles = dl && dl.idle && dl.idle.length ? dl.idle : [PLACE_IDLE[pid]];
    const line = idles[Math.floor(rnd() * idles.length)];
    const text = typeof line === "function" ? line(s) : line;
    const btns = [];
    if (dl && dl.action) {
      const a = dl.action;
      btns.push({
        label: a.labelKo,
        disabled: (a.ap && s.ap < a.ap) || (a.reqCash && s.cash < a.reqCash) || (a.req && !a.req(s)),
        onClick: () => {
          const r = applyEffect(a);
          addLog(r || a.msgKo || a.labelKo, "good");
          saveState(); render();
          if (r || a.msgKo) openModal(name, r || a.msgKo, [{ label: "계속", onClick: () => {} }], a.card || "community");
        }
      });
    }
    btns.push({ label: "나간다", onClick: () => {} });
    openModal(name, text + "\n\n(이동 AP 1)", btns, (dl && dl.card) || "community");
    return false;
  }
  function openTown() {
    if (S().mode !== "life") return;
    if (window.Town && typeof Town.open === "function") {
      const placeList = () => PLACES.map(([id, ko]) => ({ id, label: data().events.some((e) => e.place === id && !e.extra && eventEligible(e)) ? `${ko.replace(/^\S+ /, "")} ❗ 무슨 일이 있을 것 같다` : ko.replace(/^\S+ /, "") }));
      Town.open({
        housingId: S().housingId,
        timeOfDay: Math.max(0, Math.min(1, (apMax() - S().ap) / Math.max(1, apMax()))),
        outfitTier: Math.max(0, HOUSINGS.findIndex((h) => h.id === S().housingId)),
        places: placeList(),
        onEnter: (id) => { enterPlace(id); if (Town.set) Town.set({ places: placeList(), timeOfDay: Math.max(0, Math.min(1, (apMax() - S().ap) / Math.max(1, apMax()))) }); },
        onClose: () => render()
      });
      return;
    }
    openModal("🗺 동네", `어디로 갈까? (이동마다 AP 1 · 남은 AP ${S().ap})\n❗ 표시는 무슨 일이 있을 것 같은 곳.`,
      PLACES.map(([id, ko]) => ({
        label: `${ko}${data().events.some((e) => e.place === id && !e.extra && eventEligible(e)) ? " ❗" : ""}`,
        disabled: S().ap < 1,
        onClick: () => enterPlace(id)
      })).concat([{ label: "그만 돌아다닌다", onClick: () => {} }]), "community");
  }
  function openNeighbors() {
    const s = S();
    if (!s.nb) Nb.init(s);
    const L = Nb.list(s) || [];
    const text = L.length ? L.map((n) => `${"♥".repeat(Math.max(0, Math.min(5, Math.round(n.bond || 0))))  || "·"} ${n.name} (${n.job}, ${n.trait}) — ${n.where || ""}${n.worryKo ? `\n   요즘: ${n.worryKo}` : ""}`).join("\n") : "아직 아는 이웃이 없다. 동네를 돌아다녀 보자.";
    openModal(`🏘 아는 이웃 ${L.length}명`, text, [{ label: "닫기", onClick: () => {} }, { label: "📜 퀘스트", onClick: () => openQuestLog() }], "neighbor");
    document.getElementById("modal-desc").classList.add("list-left");
  }
  function openQuestLog() {
    const s = S();
    const lines = [];
    lines.push(`【장 목표】`);
    for (const g of GOALS) {
      const r = (s.c1goals || {})[g.id];
      lines.push(`${r === "ok" ? "✅" : r === "fail" ? "⌛" : "⬜"} ${g.ko} (D${g.due}까지)`);
    }
    const on = data().quests.filter((q) => (qs()[q.id] || {}).st === "on");
    lines.push("", `【진행 중 퀘스트 ${on.length}】`);
    for (const q of on.sort((a, b) => (a.type === "main" ? -1 : 1) - (b.type === "main" ? -1 : 1) || a.deadline - b.deadline)) {
      // 상태를 앞에(☐/✔), 진행 정도는 같은 줄 끝에 — '아직'이 혼자 떨어지지 않게
      const p = goalProgress(q.goal);
      const ok = p === "됨" || goalMet(q.goal);
      // 감독관 1회 6번: 끝난 퀘스트는 '완료 D○', 오늘이 기한이면 '오늘 마감'
      const qst = qs()[q.id], left = Math.max(0, q.deadline - s.day);
      if (ok && !qst.okD) qst.okD = s.day;
      const when = ok ? `완료 D${qst.okD}` : left === 0 ? "오늘 마감" : `남은 ${left}일`;
      lines.push(`${ok ? "✔" : "☐"} ${q.type === "main" ? "★ " : ""}${q.titleKo}${q.npc && q.npc !== "없음" ? ` (${q.npc})` : ""} · ${when}${p && p !== "됨" && p !== "아직" ? ` · ${p}` : ""}`);
    }
    const done = data().quests.filter((q) => (qs()[q.id] || {}).st === "done").length;
    const fail = data().quests.filter((q) => (qs()[q.id] || {}).st === "fail").length;
    const meta = loadMeta();
    const total = data().events.length;
    lines.push("", `끝낸 퀘스트 ${done} · 놓친 퀘스트 ${fail}`, `📇 사건 카드 도감 ${(meta.dex || []).filter((id) => /^ch1[axr]/.test(id)).length}/${total}`);
    openModal(`📜 ${actOf(s.day)}막 「${ACTS[actOf(s.day)].ko}」 · D${s.day}/${DAYS}`, lines.join("\n"), [{ label: "닫기", onClick: () => {} }].concat(window.Nb ? [{ label: "🏘 아는 이웃", onClick: () => openNeighbors() }] : []), "study");
    document.getElementById("modal-desc").classList.add("list-left"); // 목록은 왼쪽 정렬(가운데면 '아직'이 혼자 떨어진다)
  }

  function pickEnding() {
    const list = (data().endings || []).slice().sort((a, b) => (b.priority || 0) - (a.priority || 0));
    for (const e of list) { try { if (!e.when || e.when(S())) return e; } catch (_) {} }
    return { id: "c1end_default", titleKo: "그래도, 스물다섯", card: "park", epiKo: "바닥에서 넉 달을 버텼다. 많이 가진 건 없지만, 처음보다 덜 무섭다." };
  }
  function finish() {
    const s = S();
    if (s.lifeDone) { openModal("1장 끝", "새 인생을 시작하거나 2장을 기다려 주세요.", [{ label: "새 인생", onClick: () => openOriginPicker() }]); return; }
    s.lifeDone = true;
    if (typeof reportPlay === "function") reportPlay();
    // 마지막 날엔 기한이 오늘인 것도 실패로 매긴다
    settleQuests(true); settleGoals(true);
    const end0 = pickEnding();
    // 결말 글이 함수면 지금 상태로 읽고, 고른 인생 길 한 줄을 끝에 붙인다
    const end = Object.assign({}, end0, { titleKo: end0.titleFn ? end0.titleFn(s) : end0.titleKo, epiKo: (typeof end0.epiKo === "function" ? end0.epiKo(s) : end0.epiKo) + (data().routeTailKo ? data().routeTailKo(s, end0) : "") });
    const meta = loadMeta();
    meta.ch1End = meta.ch1End || [];
    const first = !meta.ch1End.includes(end.id);
    if (first) meta.ch1End.push(end.id);
    meta.runs = (meta.runs || 0) + 1;
    saveMeta(meta);
    const nw = calcNetWorth();
    const goalsOk = GOALS.filter((g) => (s.c1goals || {})[g.id] === "ok").length;
    const done = data().quests.filter((q) => (qs()[q.id] || {}).st === "done").length;
    s.runOver = { nw, grade: `1장`, ending: end.titleKo, endingId: end.id };
    addChronicle(`1장 결말: ${end.titleKo}`);
    saveState();
    render();
    if (typeof endQuiet === "function") endQuiet();
    bigMoment("1장 끝", end.titleKo, goalsOk >= 2 ? "boom" : "bust");
    window.__lifeHoldUntil = Date.now() + 1600;
    setTimeout(() => openModal(`1장 「스물다섯, 바닥」 — ${end.titleKo}`,
      `${end.epiKo}\n\n장 목표 ${goalsOk}/3 · 끝낸 퀘스트 ${done}/${data().quests.length}\n순자산 ${fmtKRW(nw)} · ${getHousing().ko}\n1장 결말 ${meta.ch1End.length}/${(data().endings || []).length || 1}${first ? " (새 결말!)" : ""} · 도감 ${(meta.dex || []).filter((id) => /^ch1[axr]/.test(id)).length}/${data().events.length}\n\n다르게 고르면 다른 인생이 나온다.\n(다음 장은 준비 중)`,
      [
        { label: "인생 요약 카드 저장", onClick: () => saveLifeCard() },
        { label: "1장 다시 (다른 선택)", onClick: () => start() },
        { label: "다른 모드", onClick: () => openOriginPicker() }
      ], end.card || "people"), 1500);
  }

  function start(challengeId) {
    startRun("plain", challengeId);
    const s = S();
    s.mode = "life";
    s.demoMode = false;
    s.quests = {};
    s.c1goals = {};
    s.lifeAct = 1;
    if (window.Nb) Nb.init(s);
    s.chronicle.unshift("[D1] 인생 모드 1장 「스물다섯, 바닥」");
    const notes = [];
    startQuests(notes);
    saveState();
    render();
    openModal("1장 「스물다섯, 바닥」 · 1막 생존", `${ACT_INTRO[1]}\n\n장 목표\n① 거리 탈출 (D30)\n② 첫 정식 일자리 또는 첫 사업 (D70)\n③ 내 이름으로 계약한 방 (D120)\n\n🗺 동네 버튼으로 장소를 돌아다니면 사람과 일이 생긴다 (이동 AP 1).${notes.length ? `\n\n${notes[0]}` : ""}`,
      [{ label: "시작한다", onClick: () => {} }], "crisis_cold");
  }

  // 하루가 바뀐 직후. true 면 그날 무작위 사건·충격을 쉰다(알림이 이미 떴으니).
  function dayStart() {
    const s = S();
    const notes = [];
    const act = actOf(s.day);
    if (act !== (s.lifeAct || 1)) {
      s.lifeAct = act;
      addChronicle(`${act}막 「${ACTS[act].ko}」 시작`);
      notes.push(`【${act}막 · ${ACTS[act].ko}】\n${ACT_INTRO[act]}`);
    }
    notes.push(...(s.earlyNotes || []), ...settleGoals(), ...settleQuests());
    s.earlyNotes = [];
    startQuests(notes);
    const relief = director(s);
    saveState();
    render();
    if (!notes.length) {
      // 그날 반드시 떠야 할 길 카드(갈림길·마지막 판)가 기다리면 달력 사건은 하루 미룬다(달력은 3일 창이라 다음 날 뜬다)
      const forcedWaiting = typeof isForcedEvent === "function" && data().events.some((e) => /^ch1r_/.test(e.id) && !e.place && isForcedEvent(e) && eventEligible(e));
      const cal = forcedWaiting ? null : (data().calendar || []).find((e) => e.day <= s.day && e.day >= s.day - 3 && !s.seenEvents.includes(e.id) && (!e.when || e.when(s)));
      let ev = cal || relief;
      if (!ev && window.Nb) { if (!s.nb) Nb.init(s); ev = Nb.tick(s); if (ev) { fireEvent(ev); return true; } }
      if (ev) { s.seenEvents.push(ev.id); if (ev === relief) s.shockBoost = 0; fireEvent(ev); return true; }
      return false;
    }
    if (notes[0].startsWith("【")) { bigMoment(`${act}막`, ACTS[act].ko, "boom"); window.__lifeHoldUntil = Date.now() + 1500; }
    setTimeout(() => openModal(`D${s.day} · ${act}막 「${ACTS[act].ko}」`, notes.join("\n\n"), [{ label: "확인", onClick: () => {} }, { label: "📜 퀘스트 보기", onClick: () => openQuestLog() }], notes[0].startsWith("【") ? "moving" : "study"), notes[0].startsWith("【") ? 1400 : 0);
    return true;
  }
  function afterChoice(ev) {
    if (/^ch1[acxr]/.test(ev.id)) seen(ev.id);
    const notes = [];
    startQuests(notes);
    if (notes.length) spawnFloatText("📜 새 퀘스트", "#ffd45a");
  }
  function pool() {
    const ch = data().events.filter((e) => !e.place);
    return ch.some(eventEligible) ? ch : EVENTS.filter((e) => !e.arc && !/^evt_org_/.test(e.id));
  }
  function hud() {
    const s = S();
    return `📖 ${actOf(s.day)}막 ${ACTS[actOf(s.day)].ko} · ${dateKo(Math.min(s.day, DAYS))} · D${Math.min(s.day, DAYS)}/${DAYS}`;
  }
  let bar = null;
  function renderUi() {
    if (!bar) {
      const end = document.getElementById("btn-end-day");
      if (!end) return;
      bar = document.createElement("div");
      bar.className = "life-bar";
      bar.innerHTML = `<button type="button" class="btn-choice life-town">🗺 동네 <kbd class="pc-only">M</kbd></button><button type="button" class="btn-choice life-quest">📜 퀘스트 <kbd class="pc-only">Q</kbd></button>`;
      end.parentNode.insertBefore(bar, end);
      bar.querySelector(".life-town").addEventListener("click", openTown);
      bar.querySelector(".life-quest").addEventListener("click", openQuestLog);
      const st = document.createElement("style");
      st.textContent = ".life-bar{display:flex;gap:6px;margin-bottom:6px}.life-bar button{flex:1;padding:8px 6px;font-size:14px}.life-bar.hidden{display:none}";
      document.head.appendChild(st);
      document.addEventListener("keydown", (e) => {
        if (S().mode !== "life" || e.target.tagName === "INPUT" || (window.Town && Town.isOpen && Town.isOpen())) return;
        if (!document.getElementById("modal-backdrop").classList.contains("hidden")) return;
        if (e.key === "m" || e.key === "M") openTown();
        if (e.key === "q" || e.key === "Q") openQuestLog();
      });
    }
    bar.classList.toggle("hidden", S().mode !== "life");
  }
  function pickerOption() {
    const meta = loadMeta();
    const n = (meta.ch1End || []).length;
    return { label: `📖 인생 모드 1장 「스물다섯, 바닥」 — 120\u2060일 이야기${n ? ` · 결말 ${n}개 봄` : " (새로움)"}`, onClick: () => start() };
  }
  // 하루 마감 직전(생활비·월세가 빠지기 전)에 다 채운 퀘스트를 완료로 확정한다
  function settleBeforeCosts() { const s = S(); const out = settleQuests(false, true); if (out.length) s.earlyNotes = (s.earlyNotes || []).concat(out); }
  window.Life = { settleBeforeCosts, actOf, pool, dayStart, afterChoice, isOver: () => S().day >= DAYS || !!S().c1EndNow, finish, hud, renderUi, pickerOption, start, openTown, openQuestLog, enterPlace, goals: GOALS };
})();
if (typeof state !== "undefined" && state.mode === "life") render();

// 첫 방문: game.js 가 life.js 보다 먼저 모드 목록을 그려 인생 모드가 빠졌다 → 목록이 떠 있으면 다시 그린다 (비평 1라운드 지적 1).
(function () {
  try {
    const bd = document.getElementById("modal-backdrop");
    const t = document.getElementById("modal-title");
    if (bd && !bd.classList.contains("hidden") && t && /어떤 인생으로|Choose your start/.test(t.textContent) && typeof openOriginPicker === "function") openOriginPicker();
  } catch (e) {}
})();

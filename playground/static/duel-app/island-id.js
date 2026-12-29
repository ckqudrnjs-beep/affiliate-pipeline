// 에잇섬 병사 등록(2026-12-24 BK '기록을 최우선으로 보호 … 프로필 제작을 에잇섬은 따로 만들어 줘도 될 듯').
// 게임 안에서 별명만 정하면 끝. 저장하는 곳은 5락실 프로필과 같다(부모 창 build.py 의 Profile → functions/api/profile.js) → 한 사람 기록이 둘로 갈라지지 않는다.
//  ① 등록 전: 결과 화면마다 '이 기록은 이 브라우저에만 있어요'를 한 줄로 알림  ② 등록하면 인식표(별명·레벨·복구 코드가 적힌 그림)를 바로 저장하게 함
//  ③ 등록 뒤: 결과 화면에 서버에 저장됐는지 그대로 보여 줌(저장 못 했으면 못 했다고)  ④ 다른 기기는 복구 코드로 불러오기, 지운 프로필은 30일 안에 되살리기
// 규칙·보관 기간 기준: docs/EIGHTSOME_PROGRESS.md 7장. 판(island-sim.js)에는 아무것도 넘기지 않는다.
(function () {
  "use strict";
  const $ = id => document.getElementById(id), PG = () => window.ISLE_PROG;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const site = () => { try { return parent !== window && parent.Profile ? parent : null; } catch (e) { return null; } };
  const code = () => { const c = LS("nr_pcode"); return c ? c.replace(/-/g, "").replace(/^(.{4})(.{4})(.{4})$/, "$1-$2-$3") : null; };
  const nickAll = () => { const s = site(); if (s) return s.Profile.nick(); return code() ? LS("nr_nick") : null; };
  const nick = () => { const n = nickAll(); return n ? n.slice(n.indexOf(" ") + 1) : ""; };
  const reg = () => !!(code() && nickAll());
  const gone = () => { const s = site(); return reg() && s && s.Profile.gone ? s.Profile.gone() : null; };   // 다른 기기에서 지운 프로필(30일 안에 되살릴 수 있음)
  const kept = () => LS("isleTag") === code();   // 인식표(복구 코드)를 저장·복사·보내기 중 하나라도 한 사람
  const NICK_RE = /^[가-힣A-Za-z0-9]{2,10}$/;
  const okNick = n => { const s = site(); return NICK_RE.test(n) && (!s || !s.nameOk || s.nameOk(n)); };
  const lv = () => { const p = PG(); return p ? p.lvInfo(p.get().xp).lv : 1; };
  let view = "", msg = "", busy = false, shown = false, draft = "", lost = null, force = "";

  // ───────── 인식표 그림(군번줄 모양 쇠판). 서버에 안 보내고 이 기기에서만 그린다 ─────────
  let tagUrl = "", tagFor = "";
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function drawTag() {
    const W = 1200, H = 720, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), p = PG(), L = lv(), R = p.rankOf(L), F = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    let s = 20261224; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#1b2427"); bg.addColorStop(1, "#0c1315"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "255,255,255" : "0,0,0"},${rnd() * .035})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 26, 1); }
    const X = 90, Y = 74, w = W - 180, h = H - 148, r = 96;
    const shape = d => { g.beginPath(); g.roundRect(X + d, Y + d, w - d * 2, h - d * 2, r - d); };
    // 줄(구슬 사슬)
    const beads = (x0, y0, x1, y1, bend) => { for (let i = 0; i <= 26; i++) { const t = i / 26, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend; const b = g.createRadialGradient(x - 2, y - 3, 1, x, y, 8); b.addColorStop(0, "#e9ece6"); b.addColorStop(.5, "#8b9089"); b.addColorStop(1, "#2b2f2d"); g.fillStyle = b; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } };
    beads(X + 66, H / 2 - 8, -20, 60, 40);
    g.save(); g.shadowColor = "rgba(0,0,0,.65)"; g.shadowBlur = 40; g.shadowOffsetY = 18; shape(0); g.fillStyle = "#8d9288"; g.fill(); g.restore();
    const m = g.createLinearGradient(X, Y, X + w, Y + h); [[0, "#b9bdb2"], [.22, "#8f948a"], [.45, "#a9ada2"], [.62, "#7f847b"], [.85, "#a0a499"], [1, "#6d7269"]].forEach(c => m.addColorStop(c[0], c[1])); shape(0); g.fillStyle = m; g.fill();
    g.save(); shape(0); g.clip();
    for (let i = 0; i < 5200; i++) { const y = Y + rnd() * h; g.fillStyle = `rgba(${rnd() > .52 ? "255,255,250" : "20,24,20"},${rnd() * .07})`; g.fillRect(X + rnd() * w, y, 20 + rnd() * 190, 1); }   // 결
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(35,38,33,${.1 + rnd() * .18})`; g.lineWidth = .8 + rnd(); const x = X + rnd() * w, y = Y + rnd() * h, a = rnd() * 6.3, l = 20 + rnd() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .4); g.stroke(); }   // 긁힘
    g.restore();
    g.lineWidth = 5; g.strokeStyle = "rgba(255,255,250,.5)"; shape(9); g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(30,34,29,.55)"; shape(15); g.stroke();   // 말린 테두리
    g.fillStyle = "#0f1719"; g.beginPath(); g.arc(X + 66, H / 2, 25, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = "rgba(35,38,33,.6)"; g.stroke();
    // 새긴 글자: 아래쪽 밝은 선 + 어두운 글자
    const cut = (t, x, y, font, al, a = .9) => { g.font = font; g.textAlign = al || "left"; g.fillStyle = `rgba(255,255,248,${a * .55})`; g.fillText(t, x + 1.5, y + 2.5); g.fillStyle = `rgba(28,31,26,${a})`; g.fillText(t, x, y); };
    const TX = X + 138;
    cut("에잇섬 병사 인식표", TX, Y + 82, `700 27px ${F}`, "left", .72);
    cut(nick(), TX, Y + 172, `800 82px ${F}`);
    const d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10).replace(/-/g, ".");
    cut(`레벨 ${L} · ${R.name} · ${d}`, TX, Y + 226, `600 30px ${F}`, "left", .78);
    g.strokeStyle = "rgba(28,31,26,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(TX, Y + 262); g.lineTo(X + w - 70, Y + 262); g.stroke();
    cut("복구 코드", TX, Y + 318, `700 28px ${F}`, "left", .72);
    cut(code() || "", TX, Y + 402, '700 76px ui-monospace,"SF Mono",Menlo,Consolas,"Noto Sans Mono",monospace');
    cut("5raksil.com/profile 에 넣으면 기록이 돌아와요", TX, Y + 464, `600 27px ${F}`, "left", .78);
    cut("이 코드가 열쇠예요. 다른 사람에게 보여 주지 마세요.", TX, Y + 504, `600 24px ${F}`, "left", .62);
    const ri = await img(R.img); if (ri) { const ih = 176, iw = ih * ri.naturalWidth / ri.naturalHeight; g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 12; g.shadowOffsetY = 5; g.drawImage(ri, X + w - 88 - iw, Y + 54, iw, ih); g.restore(); }
    return cv;
  }
  async function tag() { const k = [code(), nick(), lv()].join("|"); if (tagFor !== k) { const cv = await drawTag(); tagUrl = cv.toDataURL("image/jpeg", .92); tagFor = k; } return tagUrl; }
  const blob = u => { const b = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: "image/jpeg" }); };
  const mark = () => { LS("isleTag", code()); paintKeep(); };

  // ───────── 창 ─────────
  function box() {
    let ov = $("keep");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "keep"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "병사 등록"); document.body.appendChild(ov);
      ov.addEventListener("mousedown", e => e.stopPropagation());
      ov.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("button"); if (e.target === ov) { if (view !== "tag" || kept()) close(); return; } if (b && b.dataset.a) act(b.dataset.a); });
      for (const t of ["keydown", "keyup", "keypress"]) ov.addEventListener(t, e => { e.stopPropagation(); if (t !== "keydown") return; if (e.key === "Escape") close(); else if (e.key === "Enter" && !e.isComposing && e.target.tagName === "INPUT") { e.preventDefault(); act(view === "load" ? "doload" : view === "ren" ? "doren" : "new"); } });
    }
    return ov;
  }
  function close() { force = ""; const ov = $("keep"); if (ov) ov.classList.add("hidden"); shown = false; msg = ""; lost = null; paintKeep(); }
  function open(v) { view = v || (reg() ? "me" : "new"); msg = ""; lost = null; shown = false; draft = draft || nick(); box().classList.remove("hidden"); paint(); const i = $("keep").querySelector("input"); if (i && !matchMedia("(pointer: coarse)").matches) i.focus(); }
  const btn = (a, t, c) => `<button type="button" data-a="${a}" class="${c || ""}"${busy ? " disabled" : ""}>${t}</button>`;
  function stateLine() {
    const s = site(), p = PG().get(); if (!s) return "";
    const ok = s.Profile.saved && s.Profile.saved();
    return `<p class="kst${ok ? " ok" : ""}">${ok ? "서버에 저장됐어요" : "서버에 저장하는 중이에요. 이 기기에는 이미 저장돼 있어요"} · 레벨 ${lv()} · ${p.n}판 · 1위 ${p.w}번</p>`;
  }
  async function paint() {
    const ov = box(), P = PG(), p = P.get(); let h = "";
    if (!site() && view !== "me") h = `<b>병사 등록</b><p>5락실 에잇섬 페이지에서 열면 등록할 수 있어요.</p><div class="kr">${btn("site", "에잇섬 페이지로 가기", "kgo")}${btn("x", "닫기")}</div>`;
    else if (view === "new") h = `<b>병사 등록</b><p>${p.n > 0 ? `지금까지의 기록(레벨 ${lv()} · ${p.n}판)은 <b>이 브라우저에만</b> 있어요. ` : ""}별명만 정하면 기록이 서버에 저장돼서, 기기를 바꾸거나 브라우저를 지워도 그대로 이어져요.</p>
      <label class="kl">별명<input id="k-nick" maxlength="10" value="${esc(draft)}" placeholder="한글·영문·숫자 2~10자" autocomplete="off" spellcheck="false"></label>
      <p class="km" role="status">${esc(msg)}</p><div class="kr">${btn("new", busy ? "등록하는 중" : "등록하기", "kgo")}${btn("x", "나중에")}</div>
      <p class="kf">이메일이나 전화번호는 받지 않아요. ${btn("load", "이미 등록했어요", "kt")}</p>`;
    else if (view === "tag") h = `<b>기록을 저장했어요</b><p class="knk">별명 <b>${esc(nick())}</b> ${site() ? btn("ren", "바꾸기", "kt") : ""}</p><p>인식표의 <b>복구 코드</b>가 기록을 되찾는 열쇠예요. ${navigator.share ? "그림으로 저장하거나 나에게 보내 두세요." : "그림으로 저장하거나 코드를 적어 두세요."}</p>
      <div class="kimg"><img alt="인식표: 별명 ${esc(nick())}, 복구 코드 ${esc(code())}" src="${await tag()}"></div>
      <p class="km" role="status">${esc(msg)}</p><div class="kr">${btn("save", "그림 저장", "kgo")}${btn("copy", "코드 복사")}${navigator.share ? btn("send", "나에게 보내기") : ""}${btn("x", kept() ? "닫기" : "나중에")}</div>`;
    else if (view === "ren") h = `<b>별명 바꾸기</b><label class="kl">별명<input id="k-nick" maxlength="10" value="${esc(draft || nick())}" placeholder="한글·영문·숫자 2~10자" autocomplete="off" spellcheck="false"></label>
      <p class="km" role="status">${esc(msg)}</p><div class="kr">${btn("doren", busy ? "바꾸는 중" : "바꾸기", "kgo")}${btn("tag", "취소")}</div>`;
    else if (view === "load") h = `<b>기록 불러오기</b><p>인식표에 적힌 <b>복구 코드</b>를 넣어 주세요.${p.n > 0 && !reg() ? ` 이 기기의 기록(레벨 ${lv()})과 합쳐서 높은 쪽이 남아요.` : reg() ? ` 지금 별명 ${esc(nick())} 대신 그 기록으로 바뀌어요.` : ""}</p>
      <label class="kl">복구 코드<input id="k-code" maxlength="16" value="${esc(draft && /^[A-Z0-9-]{9,}$/.test(draft) ? draft : "")}" placeholder="ABCD-EFGH-JKLM" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <p class="km" role="status">${esc(msg)}</p><div class="kr">${lost ? btn("undel", force ? "그래도 되살리기" : "되살리기", "kgo") : btn("doload", busy ? "불러오는 중" : force ? "그래도 불러오기" : "불러오기", "kgo")}${btn("back", "뒤로")}</div>
      <p class="kf">코드를 잃어버렸나요? ${btn("help", "복구 요청 보내기", "kt")}</p>`;
    else if (gone()) h = `<b>${esc(nick())}</b><p>다른 기기에서 지운 프로필이에요. 지금 기록은 <b>이 기기에만</b> 있고, 30일 안에는 되살릴 수 있어요.</p><p class="km" role="status">${esc(msg)}</p><div class="kr">${btn("revive", busy ? "되살리는 중" : "되살리기", "kgo")}${btn("load", "다른 기록 불러오기")}${btn("x", "닫기")}</div>`;
    else h = `<b>${esc(nick())}</b>${stateLine()}${kept() ? "" : '<p class="kw">인식표를 아직 저장하지 않았어요. 브라우저를 지우면 복구 코드가 있어야 되찾을 수 있어요.</p>'}
      <div class="kr">${btn("tag", "인식표 보기", kept() ? "" : "kgo")}${site() ? btn("load", "기록 불러오기") : ""}${site() ? btn("ren", "별명 바꾸기") : ""}${btn("x", "닫기")}</div>`;
    ov.innerHTML = `<div class="kc k-${view}">${h}</div>`;
  }
  // 12/29 한 번에 등록: 별명을 쓰는 칸 없이 바로 서버에 저장하고 인식표를 보여 줌(별명은 거기서 바꿈). 5락실 별명이 이미 있으면 그대로 씀
  const AUTO = ["샛바람", "갈마바람", "높새바람", "윤슬", "물마루", "너럭바위", "솔바람", "달무리", "노을빛", "갯마을", "바람꽃", "새벽별"];
  const AUTO_EN = ["Tern", "Heron", "Puffin", "Osprey", "Cove", "Harbor", "Pebble", "Reef", "Breeze", "Moon", "Coral", "Gull"];
  // 별명은 10자까지: 숫자가 네 자리까지 붙으므로 이름은 6자를 넘기지 말 것
  const autoNick = () => (window.__isleLang === "en" ? AUTO_EN : AUTO)[Math.floor(Math.random() * 12)] + (100 + Math.floor(Math.random() * 9900));
  async function quick() {
    const s = site(); if (busy) return; if (!s || reg()) return open();
    busy = true; paintQuick(); const old = LS("nr_nick"), had = s.Profile.nick(), inRes = document.body.classList.contains("result"); let j = {}, ren = false;
    for (let i = 0; i < 4; i++) {
      ren = !!had && i > 0; try { j = had && i === 0 ? await s.Profile.create() : s.Profile.setNick(had ? had.slice(0, had.indexOf(" ")) : "🎮", autoNick()) ? await s.Profile.create() : {}; } catch (e) { j = {}; }
      if (j.code || !j.taken) break;
    }
    busy = false;
    if (j.code) { try { PG().load(); } catch (e) {} PG().badge(); draft = ""; afterResult(); if (inRes && !document.body.classList.contains("result")) return;   /* 저장을 기다리다 새 판을 시작했으면 판을 가리지 않음 */ open("tag"); if (j.back || ren) { msg = j.back ? "이 브라우저에 저장돼 있던 기록을 찾아서 되살렸어요." : "쓰던 별명은 이미 다른 사람이 쓰고 있어 새 별명을 붙였어요."; paint(); } return; }
    LS("nr_nick", old); afterResult(); if (inRes && !document.body.classList.contains("result")) return; open("new"); msg = j.msg || "지금은 등록하지 못했어요. 기록은 이 기기에 그대로 있으니 잠시 뒤 다시 해 주세요."; paint();
  }
  function paintQuick() { const b = $("r-keep"), t = b && b.querySelector("button"); if (t) { t.disabled = true; t.textContent = "저장하는 중"; } }
  function out(path) { try { window.open(path, "_blank", "noopener"); } catch (e) { location.href = path; } }
  async function act(a) {
    if (busy) return; const s = site(), ov = $("keep"), v = q => { const i = ov.querySelector(q); return i ? i.value.trim() : ""; };
    if (a === "x") return close();
    if (a === "site") { try { (window.top || window).location.href = "/games/eightsome"; } catch (e) { location.href = "/games/eightsome"; } return; }
    if (a === "help") return out("/board?c=help#hreq");
    if (a === "prof") return out("/profile");
    if (a === "load") {
      if (view === "new") draft = v("#k-nick");
      if (reg() && !kept()) { open("tag"); msg = "다른 기록을 불러오면 지금 기록은 이 코드로만 되찾을 수 있어요. 먼저 저장해 주세요."; return paint(); }   // 적어 두지 않은 코드를 덮어쓰지 않게
      return open("load");
    }
    if (a === "back") return open();
    if (a === "tag") return open("tag");
    if (a === "ren") { draft = ""; return open("ren"); }
    if (a === "doren") {
      const n = v("#k-nick"); draft = n; if (n === nick()) return open("tag");
      if (!okNick(n)) { msg = NICK_RE.test(n) ? "쓸 수 없는 말이 들어 있어요. 다른 별명을 골라 주세요." : "한글·영문·숫자로 2~10자를 써 주세요."; return paint(); }
      busy = true; msg = ""; paint(); const all = nickAll() || "🎮 ", av = all.slice(0, all.indexOf(" ")); let j = {};
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
      try { j = await (await s.fetch("/api/profile", { signal: ac.signal, method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: "nick", nick: av + " " + n, code: code() }) })).json(); } catch (e) { j = {}; }
      clearTimeout(tm); busy = false;
      if (!j.ok) { msg = j.taken ? "이미 누가 쓰는 이름이에요. 다른 이름을 골라 주세요." : "지금은 바꾸지 못했어요. 잠시 뒤 다시 해 주세요."; return paint(); }
      s.Profile.setNick(av, n); draft = ""; afterResult(); paintKeep(); return open("tag");
    }
    if (a === "revive") {
      busy = true; msg = ""; paint(); let j = {}; try { j = await s.Profile.undel(code()); } catch (e) { j = {}; } busy = false;
      if (j.data) { try { PG().load(); } catch (e) {} PG().badge(); afterResult(); return open("me"); }
      msg = j.msg || "지금은 되살리지 못했어요. 잠시 뒤 다시 해 주세요."; return paint();
    }
    if (a === "new") {
      const n = v("#k-nick"); draft = n;
      if (!okNick(n)) { msg = NICK_RE.test(n) ? "쓸 수 없는 말이 들어 있어요. 다른 별명을 골라 주세요." : "한글·영문·숫자로 2~10자를 써 주세요."; return paint(); }
      busy = true; msg = ""; paint();
      const old = LS("nr_nick"), av = old && s.Profile.nick() ? old.slice(0, old.indexOf(" ")) : "🎮"; let j = {};
      try { if (s.Profile.setNick(av, n)) j = await s.Profile.create(); } catch (e) { j = {}; }
      busy = false;
      if (j.code) { try { PG().load(); } catch (e) {} PG().badge(); draft = ""; afterResult(); open("tag"); if (j.back) { msg = "이 브라우저에 저장돼 있던 기록을 찾아서 되살렸어요. 별명은 닫은 뒤 바꿀 수 있어요."; paint(); } return; }
      LS("nr_nick", old); msg = j.msg || "지금은 등록하지 못했어요. 기록은 이 기기에 그대로 있으니 잠시 뒤 다시 해 주세요."; return paint();
    }
    if (a === "doload" || a === "undel") {
      const c = v("#k-code").toUpperCase(); draft = c;
      if (c.replace(/[^A-Z0-9]/g, "").length !== 12) { msg = "복구 코드는 12자리예요."; return paint(); }
      busy = true; msg = ""; paint(); let j = {};
      const fc = force === c; force = "";
      try { j = await (a === "undel" ? s.Profile.undel(c, fc) : s.Profile.load(c, fc)); } catch (e) { j = {}; }
      busy = false; lost = null;
      if (j.data) { try { PG().load(); } catch (e) {} PG().badge(); LS("isleTag", code()); draft = ""; afterResult(); return open("me"); }
      if (j.error === "gone") { force = c; if (a === "undel") lost = { nick: "" }; msg = `${j.msg} 그래도 불러올까요?`; }
      else if (j.error === "deleted" && j.back) { if (fc) force = c; lost = j.back; msg = `지운 프로필이에요: ${j.back.nick}${j.back.lv ? ` (레벨 ${j.back.lv})` : ""}. 되살릴까요?`; } else msg = j.msg || "지금은 불러오지 못했어요. 잠시 뒤 다시 해 주세요.";
      return paint();
    }
    if (a === "copy") {
      let ok = false; try { await navigator.clipboard.writeText(code()); ok = true; } catch (e) {}
      msg = ok ? "복사했어요. 메모장이나 나와의 채팅에 붙여 넣어 두세요." : "복사하지 못했어요. 그림을 저장해 주세요."; if (ok) mark(); return paint();
    }
    if (a === "send") { try { await navigator.share({ title: "에잇섬 복구 코드", text: `에잇섬 ${nick()} 복구 코드: ${code()}\nhttps://5raksil.com/profile#k=${code()}` }); mark(); msg = "보냈어요. 다른 사람에게는 보여 주지 마세요."; } catch (e) { if (e && e.name !== "AbortError") msg = "이 브라우저에서는 보내지 못해요. 코드를 복사해 주세요."; } return paint(); }
    if (a === "save") {
      const u = await tag(), b = blob(u), name = `에잇섬-인식표-${nick()}.jpg`;
      try {
        const f = new File([b], name, { type: "image/jpeg" });
        if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });   // 아이폰은 공유 창의 '이미지 저장'이 사진첩에 넣는 길
        else { const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 30000); }
        mark(); msg = "저장했어요. 안 보이면 그림을 길게 눌러 저장하거나 코드를 복사해 주세요.";
      } catch (e) { if (e && e.name !== "AbortError") msg = "저장하지 못했어요. 그림을 길게 눌러 저장하거나 코드를 복사해 주세요."; }
      return paint();
    }
  }

  // ───────── 시작 화면 한 줄·결과 화면 한 줄 ─────────
  function paintKeep() {
    const k = $("prog-keep"); if (!k) return;
    const r = reg(); k.classList.toggle("ok", r && kept() && !gone());
    k.textContent = r && gone() ? `${nick()} · 지운 프로필이에요. 되살리기` : r ? (kept() ? `${nick()} · 기록이 서버에 저장돼요` : `${nick()} · 인식표를 저장해 주세요`) : "병사 등록 · 기록 지키기";
  }
  function afterResult() {
    const x = $("r-xp"); if (!x || !PG()) return; let b = $("r-keep");
    if (!b) { b = document.createElement("div"); b.id = "r-keep"; b.addEventListener("click", e => { const t = e.target.closest("button"); if (t) { e.stopPropagation(); if (t.dataset.v === "new") quick(); else open(t.dataset.v || undefined); } }); }
    if (b.previousElementSibling !== x) x.insertAdjacentElement("afterend", b);
    if (busy) return;
    if (!reg()) b.innerHTML = '<span>이 기록은 아직 이 브라우저에만 있어요</span><button type="button" data-v="new">이 기록 지키기</button>';
    else if (gone()) b.innerHTML = '<span>다른 기기에서 지운 프로필이에요</span><button type="button" data-v="me">되살리기</button>';
    else if (!kept()) b.innerHTML = '<span>복구 코드를 아직 저장하지 않았어요</span><button type="button" data-v="tag">인식표 보기</button>';
    else { const s = site(); b.innerHTML = s && s.Profile.saved ? `<span class="${s.Profile.saved() ? "ok" : ""}">${s.Profile.saved() ? "기록이 서버에 저장됐어요" : "서버에 저장하는 중이에요"}</span>` : ""; }
  }
  { const s = site(); if (s) s.addEventListener("profile-saved", () => { afterResult(); paintKeep(); if (view === "me" && !busy && $("keep") && !$("keep").classList.contains("hidden")) paint(); }); }
  // 저장소를 브라우저가 멋대로 비우지 않게 부탁(허락 창이 뜨는 파이어폭스는 뺌). 한 판을 끝낸 뒤 한 번
  let asked = false;
  function persist() { if (asked) return; asked = true; try { if (navigator.storage && navigator.storage.persist && !/Firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch (e) {} }
  window.ISLE_ID = { open, quick, close, paintKeep, afterResult() { afterResult(); persist(); }, reg, kept, _tag: tag };
  addEventListener("storage", e => { if (["nr_pcode", "nr_nick", "nr_psent", null].includes(e.key)) { paintKeep(); if (document.body.classList.contains("result")) afterResult(); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintKeep); else paintKeep();
})();

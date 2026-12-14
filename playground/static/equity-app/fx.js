/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// ZERO TO EQUITY 소리: 파일 없이 WebAudio 로 만드는 8비트 효과음과 칩튠 배경음.
// window.FX = { coin(amount), step(), boom(), bust(), click(), bgm(on) }
// - AudioContext 는 하나만, 첫 사용자 입력(누르기·키) 뒤에 처음 쓸 때 만든다. 그 전 호출은 소리 없이 넘어간다.
// - bgm(true) 를 입력 전에 부르면 기억해 두었다가 첫 입력 때 시작한다. 여러 번 불러도 한 번만 돈다.
(function () {
  let ac = null, out = null, bgmBus = null, noiseBuf = null;
  let gestured = false, bgmWanted = false, bgmTimer = null, nextT = 0, stepIdx = 0, stepFoot = 0;

  function onGesture() {
    gestured = true;
    if (ac && ac.state === "suspended") ac.resume().catch(() => {});
    if (bgmWanted && !bgmTimer) startBgm();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));

  function ctx() {
    if (!gestured) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        out = ac.createGain();
        out.gain.value = 0.8;
        out.connect(ac.destination);
        bgmBus = ac.createGain();
        bgmBus.gain.value = 0.55;
        bgmBus.connect(out);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (_) { ac = null; return null; }
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function tone(type, f, t, dur, vol, slideTo, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setValueAtTime(vol, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(t, dur, vol, freq, type) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = type || "lowpass";
    f.frequency.value = freq || 1200;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  // 동전: 금액 자릿수만큼 음이 늘어난다(2~8음). 음수는 내려가는 음.
  function coin(amount) {
    if (!ctx()) return;
    const a = Math.abs(Number(amount) || 0);
    const n = Math.max(2, Math.min(8, Math.floor(Math.log10(a + 1))));
    const t = ac.currentTime + 0.01;
    if ((Number(amount) || 0) < 0) {
      const down = [69, 65, 62, 57, 53, 50, 45, 41];
      for (let i = 0; i < Math.min(n, 5); i++) tone("square", hz(down[i]), t + i * 0.08, 0.1, 0.05);
      return;
    }
    const up = [0, 4, 7, 12, 16, 19, 24, 28];
    for (let i = 0; i < n; i++) tone("square", hz(76 + up[i]), t + i * 0.055, i === n - 1 ? 0.22 : 0.07, 0.045);
  }

  function step() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.005;
    stepFoot ^= 1;
    noise(t, 0.05, 0.12, stepFoot ? 700 : 520);
    tone("square", stepFoot ? 110 : 98, t, 0.035, 0.025);
  }

  function click() {
    if (!ctx()) return;
    tone("square", 1320, ac.currentTime + 0.005, 0.03, 0.03);
  }

  function boom() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.01;
    noise(t, 0.35, 0.18, 3000, "highpass");
    const arp = [60, 64, 67, 72, 76, 79, 84];
    arp.forEach((m, i) => tone("square", hz(m), t + i * 0.045, 0.08, 0.045));
    const e = t + arp.length * 0.045;
    [72, 76, 79, 84].forEach((m) => tone("triangle", hz(m), e, 0.6, 0.05));
    tone("square", hz(96), e, 0.4, 0.02);
  }

  function bust() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.01;
    noise(t, 0.6, 0.22, 260);
    tone("square", 440, t, 0.55, 0.05, 90);
    tone("triangle", hz(55), t + 0.35, 0.3, 0.07);
    tone("triangle", hz(52), t + 0.65, 0.5, 0.07, hz(45));
  }

  // ---- 배경음: 8마디(Am F C G Am F G E), 8분음표 64칸, 네모파 멜로디 + 세모파 베이스 ----
  const BPM = 118, EIGHTH = 60 / BPM / 2;
  const MEL = [
    69, 0, 72, 0, 76, 74, 72, 0,
    72, 0, 69, 0, 65, 0, 69, 72,
    67, 0, 72, 0, 76, 0, 79, 76,
    74, 0, 71, 0, 67, 0, 71, 74,
    76, 0, 74, 72, 69, 0, 72, 0,
    77, 0, 76, 74, 72, 0, 69, 0,
    71, 0, 74, 0, 79, 0, 77, 74,
    76, 0, 0, 0, 68, 0, 71, 0
  ];
  const ROOT = [45, 41, 48, 43, 45, 41, 43, 40];

  function schedule() {
    if (!ac) return;
    while (nextT < ac.currentTime + 0.25) {
      const i = stepIdx % 64, bar = (i / 8) | 0;
      const m = MEL[i];
      if (m) tone("square", hz(m), nextT, EIGHTH * 0.85, 0.022, 0, bgmBus);
      const r = ROOT[bar] + (i % 2 ? 12 : 0);
      tone("triangle", hz(r), nextT, EIGHTH * 0.9, 0.06, 0, bgmBus);
      if (i % 4 === 2) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 6000;
        g.gain.setValueAtTime(0.025, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.04);
        s.connect(f); f.connect(g); g.connect(bgmBus); s.start(nextT); s.stop(nextT + 0.05);
      }
      nextT += EIGHTH;
      stepIdx++;
    }
  }

  function startBgm() {
    if (bgmTimer || !ctx()) return;
    nextT = ac.currentTime + 0.08;
    stepIdx = 0;
    schedule();
    bgmTimer = setInterval(schedule, 60);
  }

  function bgm(on) {
    bgmWanted = !!on;
    if (!bgmWanted) {
      if (bgmTimer) clearInterval(bgmTimer);
      bgmTimer = null;
      return;
    }
    if (gestured) startBgm();
  }

  window.FX = { coin, step, boom, bust, click, bgm, get bgmOn() { return !!bgmTimer; } };
})();

// ── 손맛 (비평 1라운드 지적 2): 버튼을 누르면 바로 무엇이 바뀌었는지 보이게 ──
// 누르기 직전 상태를 적어 두고, 행동 처리(그리기 포함)가 끝난 직후 달라진 것을
// 누른 버튼 위에 떠오르는 숫자(돈·체력·위생·정신)로 보여 주고, 바뀐 막대를 0.2초 번쩍인다.
// 버튼은 80ms 동안 살짝 눌린다. 하루 마감·사건 선택도 같은 길로 지나간다.
(function () {
  const C = { gain: "#ffcf4a", loss: "#ff6b6b", stamina: "#6be08a", hygiene: "#6fd3ff", mental: "#c3a8ff", bad: "#ff8a8a" };
  function snap() {
    try {
      if (typeof state === "undefined" || !state) return null;
      return { ref: state, cash: +state.cash || 0, debt: +state.debt || 0, stamina: +state.stamina || 0, hygiene: +state.hygiene || 0, mental: +state.mental || 0 };
    } catch (_) { return null; }
  }
  const won = (n) => "₩" + Math.round(Math.abs(n)).toLocaleString("en-US");
  const ko = () => { try { return typeof lang === "undefined" || lang === "ko"; } catch (_) { return true; } };

  // 2R 비평: 숫자가 버튼 위에 세로로 쌓여 탭·막대를 덮었다 → 능력치는 제 막대 바로 위, 돈은 장면 안 큰 숫자.
  // 여럿이면 가로로 나란히, 0.12초씩 늦게. 글자 뒤 어두운 테두리.
  // 3R 비평 1: 같은 자리에 0.3초 안에 숫자가 또 뜨면 두 번째는 아래로(최소 24px) 내려 뭉개지지 않게
  const recent = [];
  function float(text, color, x, y, i, cls) {
    const el = document.createElement("div");
    el.className = "juice-float" + (cls ? " " + cls : "");
    el.textContent = text;
    el.style.color = color;
    el.style.left = "0px";
    el.style.top = "0px";
    if (i) el.style.animationDelay = (i * 0.12) + "s";
    document.body.appendChild(el);
    const half = el.offsetWidth / 2 + 4;
    const lx = Math.round(Math.max(half, Math.min(window.innerWidth - half, x)));
    const step = Math.max(24, el.offsetHeight + 2);
    const t = performance.now();
    while (recent.length && t - recent[0].t > 300) recent.shift();
    let top = Math.round(Math.max(4, y));
    for (let k = 0; k < 6 && recent.some((r) => Math.abs(r.x - lx) < (r.w + el.offsetWidth) / 2 && Math.abs(r.y - top) < step - 1); k++) top += step;
    recent.push({ x: lx, y: top, w: el.offsetWidth, t });
    el.style.top = top + "px";
    el.style.left = lx + "px";
    setTimeout(() => el.remove(), 900 + (i || 0) * 120);
  }
  const shown = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 8 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight ? r : null; };
  // 능력치 막대: 휴대폰 판(#phone-stats)의 막대가 보이면 그것, 아니면 왼쪽 판 막대
  function statBar(key) {
    const idx = { stamina: 0, hygiene: 1, mental: 2 }[key];
    const ps = shown(document.querySelectorAll("#phone-stats .ps")[idx]);
    if (ps) return ps;
    const b = document.getElementById("bar-" + key);
    return shown(b && b.closest(".axis-card"));
  }
  function flash(el) {
    if (!el) return;
    el.classList.remove("juice-flash");
    void el.offsetWidth;
    el.classList.add("juice-flash");
    setTimeout(() => el.classList.remove("juice-flash"), 220);
  }
  function press(el) {
    if (!el || !el.classList) return;
    el.classList.remove("juice-press");
    void el.offsetWidth;
    el.classList.add("juice-press");
    setTimeout(() => el.classList.remove("juice-press"), 180);
  }

  // 3R 비평 1: 결과로 사건 카드(모달)가 바로 떴으면 숫자를 카드 위에 띄우지 않고 기다렸다가, 카드를 닫은 뒤에 띄운다.
  const pending = [];
  // 감독관 1회 2번: 판이 끝나면 기다리던 숫자를 모두 버린다(끝 도장 위에 안 뜨게)
  let epoch = 0;
  function dropFloats() { epoch++; pending.length = 0; document.querySelectorAll(".juice-float").forEach((e) => e.remove()); }
  const modalUp = () => { const mb = document.getElementById("modal-backdrop"); return !!mb && !mb.classList.contains("hidden"); };
  function flushFloats() {
    if (modalUp() || !pending.length) return;
    const q = pending.splice(0);
    let cur = null;
    try { cur = typeof state === "undefined" ? null : state; } catch (_) {}
    for (const p of q) if (p.a.ref === cur) show(p.b, p.a, p.rect, p.where);
  }
  function after(b, rect, btn, where) {
    const a = snap();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    // 그리기로 버튼이 새로 만들어졌으면 같은 자리의 새 버튼을 누른다
    let nb = btn && btn.isConnected ? btn : null;
    if (!nb) { const hit = document.elementFromPoint(cx, cy); nb = hit && hit.closest ? hit.closest("button") : null; }
    press(nb);
    if (!b || !a || a.ref !== b.ref) return;
    if (modalUp()) { pending.push({ b, a, rect, where }); return; }
    flushFloats();
    show(b, a, rect, where);
  }
  function show(b, a, rect, where) {
    // 4R 비평 1: 카드를 닫는 순간 영수증이 뜨면 돈 숫자가 'D1 정산' 제목을 덮었다 → 영수증 줄이 다 나온 뒤에 띄운다(그때는 영수증을 피해 자리를 잡는다)
    // 감독관 1회 1번: 휴대폰은 영수증이 장면을 거의 다 채운다 → 영수증이 곧 뜨거나 떠 있으면 사라진 뒤에 띄운다(자리 맞추기 대신 겹칠 일을 없앰)
    const rw0 = typeof window.FX_receiptWait === "function" ? window.FX_receiptWait() : 0;
    const rw = window.innerWidth <= 700 && (rw0 > 0 || document.getElementById("receipt")) ? 150 : rw0;
    const ep = epoch;
    if (rw > 0) {
      setTimeout(() => {
        // 감독관 1회 3번: 기다리는 사이 카드가 열렸으면 카드 위에 띄우지 않고 다시 대기열로
        if (ep !== epoch) return;
        if (modalUp()) { pending.push({ b, a, rect, where }); return; }
        let cur = null; try { cur = state; } catch (_) {} if (a.ref === cur) show(b, a, rect, where);
      }, rw);
      return;
    }
    // 감독관 2회 1번: 행동을 빨리 이어 누르면 앞 숫자와 새 숫자가 포개졌다 → 새 결과가 뜨면 앞 숫자는 바로 지운다
    document.querySelectorAll(".juice-float").forEach((e) => e.remove()); recent.length = 0;
    const cx = rect.left + rect.width / 2;
    const k = ko();
    const money = [];
    const dc = a.cash - b.cash, dd = a.debt - b.debt;
    if (dc) money.push([(dc > 0 ? "+" : "-") + won(dc), dc > 0 ? C.gain : C.loss]);
    if (dd) money.push([(k ? "빚 " : "Debt ") + (dd > 0 ? "+" : "-") + won(dd), dd > 0 ? C.loss : C.gain]);
    // 감독관 1회 1번: 같은 클릭의 돈 숫자는 한 줄(현금·빚을 한 덩어리로)
    if (money.length > 1) money.splice(0, money.length, [money.map(([t]) => t).join(" · "), money[0][1]]);
    const stats = [["stamina", k ? "체력" : "STA"], ["hygiene", k ? "위생" : "HYG"], ["mental", k ? "정신" : "MEN"]];
    let n = 0;
    const loose = [];
    // (카드가 떠 있으면 after 가 대기열에 넣으므로 여기선 늘 카드가 닫혀 있다)
    const mc = null;
    const pcPhone = window.innerWidth > 700;
    for (const [key, label] of stats) {
      const d = Math.round(a[key] - b[key]);
      if (!d) continue;
      const txt = `${d > 0 ? "+" : ""}${d}`;
      const r = mc ? null : statBar(key);
      const onPhone = r && r.height < 30; // 휴대폰 판의 얇은 막대
      // 막대 바로 위에 숫자 하나(막대 너비 안). 막대가 안 보이면 아래 한 줄에 이름과 같이
      // PC 휴대폰 판: 위 줄이 시계라 막대 위에 겹쳐서 짧게만 뜬다(3R 비평 7)
      // 4R 비평 6: 막대 가운데에 띄우면 '체력'·'정신' 라벨을 덮었다 → 오른쪽 값 바로 왼쪽(막대 빈 칸)에서 띄운다
      if (r && pcPhone && onPhone) { const em = document.querySelectorAll("#phone-stats .ps")[{ stamina: 0, hygiene: 1, mental: 2 }[key]]?.querySelector("em"); const er = em && em.getBoundingClientRect(); float(txt, d > 0 ? C[key] : C.bad, er && er.width ? er.left - txt.length * 5.5 - 3 : r.right - 30, r.top - 4, n++, "jf-stat jf-low"); }
      else if (r) float(txt, d > 0 ? C[key] : C.bad, r.left + r.width / 2, r.top - 20, n++, "jf-stat");
      else loose.push([`${label} ${txt}`, d > 0 ? C[key] : C.bad]);
      // 바뀐 능력치 막대 번쩍 (왼쪽 판 + 휴대폰 판)
      const bar = document.getElementById("bar-" + key);
      flash(bar && bar.closest(".axis-card"));
      const idx = { stamina: 0, hygiene: 1, mental: 2 }[key];
      flash(document.querySelectorAll("#phone-stats .ps")[idx]);
    }
    if (dc) { flash(document.getElementById("hud-cash")); flash(document.querySelector("#phone-stats .ps.cash")); }
    // 돈: 장면 안 가운데 큰 숫자(빚까지 있으면 가로로 나란히). 장면이 안 보이면 하루 마감 버튼 위
    const sc = mc ? null : shown(document.getElementById("scene"));
    const row = money.concat(sc ? [] : loose);
    if (row.length) {
      let cx0 = cx, y = rect.top - 26;
      if (mc) { cx0 = mc.left + mc.width / 2; y = Math.max(4, mc.top - 30); }
      else if (sc) {
        cx0 = sc.left + sc.width / 2; y = sc.top + Math.max(8, sc.height * 0.22);
        // 정산 영수증이 떠 있으면 그 위로 비켜 띄운다(휴대폰: 영수증이 장면 아래쪽에 있다)
        const rc = shown(document.getElementById("receipt"));
        if (rc && y + 30 > rc.top && y < rc.bottom) y = window.innerWidth > 700 ? rc.bottom + 30 : Math.max(4, rc.top - 32);
      }
      else if (!(rect.width && rect.top > 30)) { const e = document.getElementById("btn-end-day").getBoundingClientRect(); y = e.top - 26; }
      const gap = 14, w = row.map(([t]) => t.length * (sc ? 15 : 12) + gap);
      let x = cx0 - w.reduce((p, q) => p + q, 0) / 2;
      row.forEach(([t, c], i) => { float(t, c, x + w[i] / 2, y, n + i, sc && i < money.length ? "jf-money" : ""); x += w[i]; });
    }
    if (sc && loose.length) loose.forEach(([t, c], i) => float(t, c, sc.left + sc.width / 2 + (i - (loose.length - 1) / 2) * 90, sc.top + sc.height * 0.22 + 40, n + i));
    // 사건 선택: 장면 속 캐릭터도 돈을 받거나 잃는 짧은 동작
    if (where === "choice" && dc && !document.querySelector("#big-moment.calm")) {
      window.FX_ownMoney = true;
      if (window.sceneCoins) window.sceneCoins(dc);
      window.FX_ownMoney = false;
      try { if (typeof sfxEnabled === "undefined" || sfxEnabled) window.FX.coin(dc); } catch (_) {}
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn || btn.disabled) return;
    const where = btn.closest("#modal-actions") ? "choice" : btn.closest("#phone-body, .phone-footer, .town-ov, .modal-card") ? "act" : null;
    if (!where) return;
    // 감독관 1회 1번: 하루 마감 변화(생활비·이자·회복)는 영수증이 보여 준다 → 떠오르는 숫자 없음(버튼 눌림만)
    if (btn.id === "btn-end-day") { setTimeout(() => press(btn), 50); return; }
    const b = snap();
    const rect = btn.getBoundingClientRect();
    window.FX_ownMoney = true; // 이 클릭의 돈 숫자는 fx 가 장면 안에 하나만 띄운다(장면 캔버스 숫자와 겹치지 않게)
    // 50ms 뒤: setTimeout(0) 으로 바로 이어 뜨는 카드도 잡아서(카드가 떴으면 대기열) 숫자가 카드 위에 안 뜨게
    setTimeout(() => { window.FX_ownMoney = false; }, 0);
    setTimeout(() => after(b, rect, btn, where), 50);
  }, true);

  // ── 폰: 아래 휴대폰 판이 장면을 덮지 않게, 판 위쪽을 장면 아래 끝에 맞춘다 (비평 1라운드 지적 1a) ──
  function fitSheet() {
    const root = document.documentElement;
    if (window.innerWidth > 700) { root.style.removeProperty("--sheet-top"); return; }
    const sc = document.getElementById("scene");
    if (!sc) return;
    const sy = window.scrollY || 0;
    const bottom = sc.getBoundingClientRect().bottom + sy;
    const top = Math.round(Math.min(bottom + 6, window.innerHeight - 250));
    root.style.setProperty("--sheet-top", Math.max(120, top) + "px");
  }
  window.addEventListener("resize", fitSheet);
  window.addEventListener("load", fitSheet);
  document.addEventListener("DOMContentLoaded", () => {
    fitSheet();
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => fitSheet());
      for (const id of ["scene"]) { const el = document.getElementById(id); if (el) ro.observe(el); }
      const tb = document.querySelector(".topbar"), hc = document.querySelector(".hero-card");
      if (tb) ro.observe(tb);
      if (hc) ro.observe(hc);
    }
  });
  if (window.FX) { window.FX.fitSheet = fitSheet; window.FX.flushFloats = flushFloats; window.FX.dropFloats = dropFloats; }
})();

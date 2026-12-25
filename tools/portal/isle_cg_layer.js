/*! (c) 2026 EIGHTSOME. All rights reserved. No copying, modification or redistribution without permission. */
// 에잇섬 CrazyGames 제출판에만 끼워 넣는 층(12/25). 5락실 공개판에는 배포되지 않는다(tools/portal/isle_crazygames.py 가 제출 폴더에 portal.js 로 넣음).
//  - 게임 본체는 건드리지 않고 바깥에서 본다: 화면 상태를 0.2초마다 읽어 SDK 에 알리고, '다시 하기'를 가로채 광고 뒤에 넘긴다.
//  - SDK 를 못 받아도(광고 차단) 게임은 그대로 돈다. SDK 호출은 모두 try 안.
//  - 바깥으로 나가는 fetch 를 여기서 막지 않는다(SDK·광고 코드가 같은 창에서 fetch 를 쓴다). 게임 쪽 호출은 만들 때 빼 둔다.
(() => {
  "use strict";
  const W = window, D = document;
  // ───────── 잠금: CrazyGames(와 시험용 localhost)에서만 ─────────
  const hostOk = h => h === "localhost" || h === "127.0.0.1" || h === "crazygames.com" || /\.crazygames\.com$/.test(h);
  const P = W.__ISLE_PORTAL = { id: "crazygames", ok: () => hostOk(location.hostname), sdk: null, env: "", ad: false, sdkMute: false, calls: [] };
  function lock() {
    try { W.stop(); } catch (e) {}
    D.documentElement.innerHTML = '<head><meta charset="utf-8"><title>EIGHTSOME</title></head><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1b22;color:#fff;font:600 20px system-ui,sans-serif">Available only on CrazyGames</body>';
    throw new Error("sitelock");
  }
  if (!P.ok()) lock();
  // 판 계산 쪽에도 한 번 더: island-sim.js 가 ISLE_SIM 을 내놓는 순간 판 만들기를 감싼다
  { let sim; try { Object.defineProperty(W, "ISLE_SIM", { configurable: true, get: () => sim, set(v) { sim = v; try { for (const k of ["createMatch", "createDuelMatch"]) { const f = v && v[k]; if (typeof f === "function") v[k] = function () { if (!hostOk(location.hostname)) lock(); return f.apply(this, arguments); }; } } catch (e) {} } }); } catch (e) {} }

  // ───────── 소리: 모든 소리판의 마지막 연결에 큰 손잡이 하나 ─────────
  const masters = [];
  const quiet = () => P.ad || P.sdkMute;
  try {
    const AN = W.AudioNode && W.AudioNode.prototype, oc = AN && AN.connect;
    if (oc) AN.connect = function (dst) {
      try {
        const c = dst && dst.context;
        if (c && dst === c.destination) {
          let m = masters.find(x => x.c === c);
          if (!m) { const g = c.createGain(); g.gain.value = quiet() ? 0 : 1; oc.call(g, dst); m = { c, g }; masters.push(m); }
          if (this !== m.g) { const a = [].slice.call(arguments); a[0] = m.g; oc.apply(this, a); return dst; }
        }
      } catch (e) {}
      return oc.apply(this, arguments);
    };
  } catch (e) {}
  function applyMute() { const v = quiet() ? 0 : 1; for (const m of masters) { try { m.g.gain.cancelScheduledValues(m.c.currentTime); m.g.gain.setTargetAtTime(v, m.c.currentTime, 0.015); } catch (e) { try { m.g.gain.value = v; } catch (er) {} } } P.muted = !!quiet(); }
  P.applyMute = applyMute;

  // ───────── SDK ─────────
  const call = (name, f) => { try { const r = f(); P.calls.push(name); return r; } catch (e) { P.calls.push(name + "!"); } };
  const sent = { ls: false, le: false, play: false };
  const sdkReady = (async () => {
    try {
      const s = W.CrazyGames && W.CrazyGames.SDK; if (!s || !s.init) return null;
      await Promise.race([s.init(), new Promise((_, no) => setTimeout(() => no(new Error("init timeout")), 12000))]);
      P.calls.push("init"); P.env = String(s.environment || "");
      if (P.env === "disabled") return null;   // CrazyGames 밖: SDK 를 쓰지 않음
      P.sdk = s;
      try { P.sdkMute = !!(s.game.settings && s.game.settings.muteAudio); s.game.addSettingsChangeListener(v => { P.sdkMute = !!(v && v.muteAudio); applyMute(); }); } catch (e) {}
      applyMute(); dataPull(); tick();
      return s;
    } catch (e) { P.calls.push("init!"); return null; }
  })();
  P.ready = sdkReady;

  // ───────── 진행 저장: 브라우저 저장소가 주인, SDK 저장은 사본 ─────────
  // 이 기기에 진행이 없을 때만 SDK 사본을 가져오고, 그 뒤로는 바뀔 때마다 SDK 쪽에 덮어쓴다(레벨이 뒤로 가지 않게 합치지는 않음)
  const DK = "isleProg"; let dLast = null;
  function dataPull() {
    const s = P.sdk; if (!s || !s.data) return;
    try { const mine = localStorage.getItem(DK), far = s.data.getItem(DK); P.calls.push("data.getItem");
      if (!mine && typeof far === "string" && far.length > 2 && far.length < 200000) { JSON.parse(far); localStorage.setItem(DK, far); dLast = far; try { W.dispatchEvent(new StorageEvent("storage", { key: DK, newValue: far })); } catch (e) {} }
    } catch (e) {}
  }
  function dataPush() {
    const s = P.sdk; if (!s || !s.data) return;
    try { const v = localStorage.getItem(DK); if (v && v !== dLast) { dLast = v; s.data.setItem(DK, v); P.calls.push("data.setItem"); } } catch (e) {}
  }

  // ───────── 판 상태 읽기 ─────────
  const el = id => D.getElementById(id), shown = id => { const e = el(id); return !!e && !e.classList.contains("hidden"); };
  function playing() {
    const c = W.__isleCore; if (!c || P.ad || D.hidden) return false;
    const st = c.st(), pl = c.player(); if (!st || !pl || st.paused || st.over || !pl.alive) return false;
    return shown("hud") && !shown("start") && !shown("result") && !shown("loading-go") && !shown("solo-pause") && !el("tap-go");
  }
  function won() { try { const c = W.__isleCore, st = c.st(), pl = c.player(); return !!(st && st.over && (st.teamMode ? st.winTeam === pl.team : st.winner === c.me())); } catch (e) { return false; } }
  let resWas = false;
  function setPlay(on) { const s = P.sdk; if (!s || !sent.le || on === sent.play) return; sent.play = on; call(on ? "gameplayStart" : "gameplayStop", () => on ? s.game.gameplayStart() : s.game.gameplayStop()); }
  function tick() {
    const s = P.sdk; if (!s) return;
    if (!sent.ls) { sent.ls = true; call("loadingStart", () => s.game.loadingStart()); }
    if (!sent.le) { const c = W.__isleCore, b = el("btn-start"); if ((c && c.ready && c.ready()) || (b && !b.disabled) || (c && c.st())) { sent.le = true; call("loadingStop", () => s.game.loadingStop()); } }
    setPlay(playing());
    const res = shown("result"); if (res && !resWas && won()) call("happytime", () => s.game.happytime()); resWas = res;
    dataPush();
  }
  setInterval(tick, 200);
  D.addEventListener("DOMContentLoaded", () => { try { const b = el("btn-start"); if (b) new MutationObserver(tick).observe(b, { attributes: true, attributeFilter: ["disabled"] }); } catch (e) {} });   // 첫 화면이 준비된 바로 그때 loadingStop
  D.addEventListener("visibilitychange", tick);

  // ───────── 광고: '다시 하기'·'재대결' → 광고 → 다음 판 ─────────
  // 기다리는 동안은 투명한 가림막으로 화면을 막는다(그 사이 Leave 를 눌러 첫 화면에서 판이 저절로 시작되던 것)
  let adBusy = false, pass = false, shade = null;
  const block = on => { if (on) { if (!shade) { shade = D.createElement("div"); shade.id = "ad-wait"; shade.style.cssText = "position:fixed;inset:0;z-index:99999;cursor:wait;background:rgba(6,12,15,.35)"; } D.body.appendChild(shade); if (D.activeElement && D.activeElement.blur) D.activeElement.blur(); } else if (shade) shade.remove(); };
  function showAd(done) {
    const s = P.sdk; if (!s || !s.ad || !s.ad.requestAd) { done(); return; }
    let next = false, over = false, t = 0, stp = null, was = false;
    const go = () => { if (next) return; next = true; clearTimeout(t); done(); };
    const hold = () => { P.ad = true; applyMute(); try { stp = W.__isleCore.st(); if (stp) { was = !!stp.paused; stp.paused = true; } } catch (e) {} };
    const free = () => { if (over) return; over = true; clearTimeout(t); P.ad = false; applyMute(); try { if (stp && W.__isleCore.st() === stp) stp.paused = was; } catch (e) {} block(false); go(); };
    setPlay(false); block(true);
    t = setTimeout(() => { block(false); go(); }, 5000);   // 5초 안에 아무 답이 없으면 그냥 다음 판
    call("requestAd", () => s.ad.requestAd("midgame", {
      // 5초가 지나 다음 판이 시작된 뒤에 광고가 늦게 떠도 똑같이 멈추고 소리를 끈다
      adStarted: () => { if (over) return; clearTimeout(t); t = setTimeout(free, 180000); P.calls.push(next ? "adStarted(late)" : "adStarted"); block(true); hold(); },
      adFinished: () => { P.calls.push("adFinished"); free(); },
      adError: () => { P.calls.push("adError"); free(); },
    }));
    if (P.calls[P.calls.length - 1] === "requestAd!") free();
  }
  D.addEventListener("click", e => {
    const b = e.target && e.target.closest && e.target.closest("#btn-again"); if (!b) return;
    if (pass) return;
    if (!P.sdk) return;   // SDK 없음: 평소대로
    e.stopImmediatePropagation(); e.preventDefault();
    if (adBusy || b.disabled) return; adBusy = true;
    showAd(() => { adBusy = false; if (!shown("result")) return; pass = true; try { b.click(); } finally { pass = false; } });
  }, true);

  // ───────── 포털 페이지가 같이 굴러가지 않게: 판 화면 위의 휠, 빈칸·화살표 키 ─────────
  W.addEventListener("wheel", e => { const t = e.target; if (t && (t.id === "c" || (t.closest && t.closest("#hud, #touch")))) e.preventDefault(); }, { passive: false });
  W.addEventListener("keydown", e => { if ((e.code === "Space" || /^Arrow/.test(e.code)) && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.nodeName) || "")) e.preventDefault(); });

  // ───────── 화면: 뺀 것 뒤의 빈칸 맞춤 · 작은 글자 ─────────
  const css = D.createElement("style");
  css.textContent = "html,body{user-select:none;-webkit-user-select:none}#prog-keep,#s-board,#s-lang,#net-box,#rot-out,.row.lang,#r-keep,#r-dare{display:none!important}body.mob .tb{font-size:11px;letter-spacing:-.3px}#touch .tb small{font-size:11px!important;letter-spacing:-.3px}";
  (D.head || D.documentElement).appendChild(css);
})();

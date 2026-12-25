// 에잇섬 CrazyGames 제출판을 브라우저로 돌려 본다: 가짜 SDK 호출 순서, 광고 뒤 다음 판, 소리 끔, 받은 양, 바깥 주소, 작은 글자·남은 한글, 화면 사진.
//  먼저 제출 폴더를 localhost 로 띄운다:  python3 -m http.server 8931 --directory /tmp/s3/cg/build
//  PORT=8931 TAG=pc MODES=ffa:win,squad4:lose,duel1:lose SIZES=907x510,1366x768,1920x1080 node tools/portal/isle_cg_check.js
//  환경값: BGM=1(음악 켬) MAP=town(소금장터) MOB=1(폰 가로) Q=low(화질, 비우면 기기 자동) SDK=fake|block|slow SHOTS=폴더 ADMODE=ok|error|silent LOCK=1(가짜 도메인으로 잠금만 확인)
//  끝값 0 = 문제 없음. 결과는 마지막 줄 JSON.
const { chromium, devices } = require(process.env.PW || "/opt/node22/lib/node_modules/playwright"), fs = require("fs");
const E = process.env, PORT = E.PORT || 8931, TAG = E.TAG || "pc", MOB = E.MOB === "1", Q = E.Q || "", SDKM = E.SDK || "fake", SHOTS = E.SHOTS || "", ADMODE = E.ADMODE || "ok";
const SIZES = (E.SIZES || (MOB ? "800x450" : "907x510")).split(",").map(s => s.split("x").map(Number)), MODES = (E.MODES || "ffa:lose").split(",").map(s => s.split(":"));
const FAKE = `(() => { const L = window.__cgLog = [], t0 = performance.now(), log = (n, x) => L.push([n, Math.round(performance.now() - t0), x || ""]); const ls = [], settings = { muteAudio: false }, store = {};
  window.CrazyGames = { SDK: { environment: "local",
    init: () => { log("init"); return new Promise(r => setTimeout(r, ${SDKM === "slow" ? 7000 : 300})); },
    game: { loadingStart() { log("loadingStart"); }, loadingStop() { log("loadingStop"); }, gameplayStart() { log("gameplayStart"); }, gameplayStop() { log("gameplayStop"); }, happytime() { log("happytime"); },
      get settings() { return settings; }, addSettingsChangeListener(f) { log("addSettingsChangeListener"); ls.push(f); }, removeSettingsChangeListener() {} },
    ad: { requestAd(type, cb) { log("requestAd", type + ":" + Object.keys(cb || {}).sort().join(",")); const m = window.__cgAdMode || "ok"; if (m === "silent") return;
      setTimeout(() => { if (m === "error") { log("ad:error"); cb.adError({ code: "unfilled" }); return; } log("ad:started"); cb.adStarted(); setTimeout(() => { log("ad:finished"); cb.adFinished(); }, 1500); }, 300); } },
    data: { getItem(k) { log("data.getItem", k); return k in store ? store[k] : null; }, setItem(k, v) { log("data.setItem", k); store[k] = String(v); }, removeItem(k) { delete store[k]; }, clear() {} } } };
  window.__cgSet = m => { settings.muteAudio = m; ls.forEach(f => f(settings)); }; })();`;
const T0 = Date.now(), L = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4), TAG, ...a);
const OUT = { tag: TAG, errors: [], outside: [], api: [], bad404: [], small: {}, ko: {}, over: {}, notes: [] };

(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
  if (E.LOCK === "1") {   // 가짜 도메인: 같은 파일을 다른 이름으로 열면 막히는지
    const c = await b.newContext({ viewport: { width: 907, height: 510 } }), p = await c.newPage(); const errs = [];
    p.on("pageerror", e => errs.push(e.message));
    await p.route("**/*", r => { const u = new URL(r.request().url()); if (/crazygames\.com$/.test(u.hostname) && u.hostname === "sdk.crazygames.com") return r.fulfill({ contentType: "application/javascript", body: FAKE }); if (u.hostname === "localhost") return r.continue(); return r.fetch({ url: `http://localhost:${PORT}${u.pathname}${u.search}` }).then(x => r.fulfill({ response: x }), () => r.abort()); });
    const res = {};
    for (const host of (E.HOSTS || "eightsome.example.com,evilcrazygames.com,crazygames.com.evil.net,games.crazygames.com,crazygames.com").split(",")) {
      await p.goto(`http://${host}/index.html`, { waitUntil: "commit", timeout: 30000 }).catch(e => L("goto", host, e.message.slice(0, 80)));
      await p.waitForTimeout(/crazygames\.com$/.test(host) && !/evil/.test(host) ? 9000 : 3500);
      res[host] = await p.evaluate(() => ({ text: document.body ? document.body.innerText.trim().slice(0, 60) : "", sim: !!window.ISLE_SIM, core: !!window.__isleCore, start: !!document.getElementById("btn-start"), scripts: document.scripts.length }));
      L("잠금", host, JSON.stringify(res[host]));
    }
    console.log("JSON " + JSON.stringify({ tag: TAG, lock: res, errs: errs.slice(0, 6) })); await b.close(); return;
  }
  const c = await b.newContext(MOB ? { viewport: { width: SIZES[0][0], height: SIZES[0][1] }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: devices["Pixel 7"].userAgent } : { viewport: { width: SIZES[0][0], height: SIZES[0][1] } });
  await c.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; const rf = Element.prototype.requestFullscreen; window.__fsCalls = 0; Element.prototype.requestFullscreen = function () { window.__fsCalls++; return Promise.resolve(); }; try { if (screen.orientation) screen.orientation.lock = function () { window.__fsCalls++; return Promise.resolve(); }; } catch (e) {} });
  if (E.BGM === "1") await c.addInitScript(() => { try { localStorage.setItem("isleBgm", "1"); } catch (e) {} });
  const p = await c.newPage(); p.setDefaultTimeout(240000);
  p.on("pageerror", e => { OUT.errors.push(e.message.slice(0, 200)); L("오류", e.message.slice(0, 200)); });
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) { OUT.errors.push("console: " + m.text().slice(0, 200)); L("console.error", m.text().slice(0, 200)); } });
  const reqs = []; let firstPlayAt = 0;
  await p.route("https://sdk.crazygames.com/**", r => SDKM === "block" ? r.abort() : r.fulfill({ contentType: "application/javascript", body: FAKE }));
  p.on("request", r => { const u = new URL(r.url()); if (u.protocol === "data:" || u.protocol === "blob:") return; if (u.host !== `localhost:${PORT}` && u.hostname !== "sdk.crazygames.com") OUT.outside.push(r.url().slice(0, 160)); if (/\/api\//.test(u.pathname)) OUT.api.push(r.url().slice(0, 160)); });
  p.on("response", async r => { const u = new URL(r.url()); if (u.host !== `localhost:${PORT}`) return; let n = 0; try { n = (await r.body()).length; } catch (e) { n = +(r.headers()["content-length"] || 0); } reqs.push({ path: u.pathname.slice(1), n, st: r.status(), t: Date.now() }); if (r.status() >= 400) { OUT.bad404.push(u.pathname); L("못 받음", r.status(), u.pathname); } });
  const J = (f, a) => p.evaluate(f, a), sh = async n => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${TAG}_${n}.jpg`, type: "jpeg", quality: 82, timeout: 120000 }).catch(() => L("사진 실패", n)); };
  const cg = () => J(() => (window.__cgLog || []).map(x => x[0] + (x[2] ? "(" + x[2] + ")" : "")));
  // 보이는 글: 11px 미만 · 남은 한글 · 넘침
  const audit = async (where, w, h) => { const r = await J(() => { const KO = /[\u3131-\u318e\uac00-\ud7a3]/, small = new Map(), ko = new Set(), over = new Set(), W = document.createTreeWalker(document.body, 4);
      const vis = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; } const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && q.bottom > 0 && q.right > 0 && q.top < innerHeight && q.left < innerWidth; };
      for (let t; (t = W.nextNode());) { const s = t.data.trim(), e = t.parentElement; if (!s || !e || /^(SCRIPT|STYLE)$/.test(e.nodeName) || !vis(e)) continue; const cs = getComputedStyle(e); let z = 1; for (let x = e; x; x = x.parentElement) { const s2 = getComputedStyle(x); if (s2.zoom && +s2.zoom !== 1) z *= +s2.zoom; const m = /matrix\(([^,]+),/.exec(s2.transform); if (m) z *= Math.abs(+m[1]); }
        const fs = parseFloat(cs.fontSize) * z; const id = (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "") || e.nodeName; const path = (e.parentElement && e.parentElement.id ? "#" + e.parentElement.id + " " : e.parentElement && e.parentElement.parentElement && e.parentElement.parentElement.id ? "#" + e.parentElement.parentElement.id + " " : "") + (id || e.nodeName);
        if (fs < 10.95) small.set(path, fs.toFixed(1) + "px «" + s.slice(0, 18) + "»"); if (KO.test(s)) ko.add(s.slice(0, 40)); }
      for (const e of document.querySelectorAll("#start *, #result .card *, #sens-panel *, #equip *")) { if (!e.offsetWidth || e.children.length || !e.textContent.trim()) continue; const q = e.getBoundingClientRect(); if (!vis(e)) continue; if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline") over.add("넘침 " + (e.id || e.className) + ":" + e.textContent.slice(0, 24)); if (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || q.top < -1) over.add("화면 밖 " + (e.id || e.className || e.nodeName) + ":" + e.textContent.slice(0, 24)); }
      return { small: [...small].map(x => x.join(" ")), ko: [...ko], over: [...over] }; });
    const k = `${where}@${w}x${h}`; if (r.small.length) OUT.small[k] = r.small; if (r.ko.length) OUT.ko[k] = r.ko; if (r.over.length) OUT.over[k] = r.over; L("글자", k, "작음", r.small.length, "한글", r.ko.length, "넘침", r.over.length); };
  const shots = async name => { for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900); await sh(`${name}_${w}x${h}`); await audit(name, w, h); } await p.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] }); await p.waitForTimeout(300); };
  const inMatch = () => p.waitForFunction(() => { const s = window.__isleCore && __isleCore.st(); return s && document.getElementById("start").classList.contains("hidden") && document.getElementById("loading-go").classList.contains("hidden") && !document.getElementById("hud").classList.contains("hidden") && (s.time > 0.3 || (s.duel && s.duel.rt + (3 - s.duel.t) > 0.2)); }, null, { timeout: 240000, polling: 300 });
  const toResult = how => J(async h => { __isle.freeze(true); const S = () => __isleCore.st(), duel = S().duel; for (let k = 0; k < 3000 && !S().over; k++) { const q = __isleCore.player(); if (h === "win") { q.hp = 100; q.armor = 100; S().fighters.forEach(f => { if (f !== q && f.alive && f.team !== q.team) { f.hp = .5; f.armor = 0; } }); } else if (q.alive) { q.armor = 0; q.hp = 0.5; } __isle.advance(h === "win" ? .4 : duel ? 1 : 4); if (!duel && !q.alive && h !== "win" && S().mode === "ffa") break; if (k % 8 === 0) await new Promise(r => setTimeout(r, 0)); } __isle.freeze(false); }, how).then(() => p.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 120000 }));

  const tOpen = Date.now();
  await p.goto(`http://localhost:${PORT}/index.html${Q ? "?q=" + Q : ""}`, { timeout: 120000 });
  await p.waitForSelector("#btn-start:not([disabled])", { timeout: 240000 }); OUT.menuSec = +((Date.now() - tOpen) / 1000).toFixed(1); L("메뉴까지", OUT.menuSec + "초");
  await p.waitForFunction(() => window.__isleCore && (__isleCore.st() || __isleCore.dev().lean), null, { timeout: 150000, polling: 200 }).catch(() => {});
  OUT.dev = await J(() => ({ ...__isleCore.dev(), lang: document.documentElement.lang, modes: [...document.querySelectorAll("#mode-seg button")].map(b => b.textContent.trim()), startBtns: [...document.querySelectorAll("#start button, #start a")].filter(e => e.offsetWidth).map(e => (e.id || "") + ":" + e.textContent.trim().slice(0, 24)), userSelect: getComputedStyle(document.body).userSelect, env: window.__ISLE_PORTAL && __ISLE_PORTAL.env, sdk: !!(window.__ISLE_PORTAL && __ISLE_PORTAL.sdk) }));
  L("기기", JSON.stringify(OUT.dev));
  await p.waitForTimeout(800); await shots("menu");
  // 꾸미기·설정·조작 안내도 한 번씩 열어 글자 확인
  try { await J(() => document.getElementById("prog-badge").click()); await p.waitForTimeout(1500); await sh("equip"); await audit("equip", SIZES[0][0], SIZES[0][1]); await J(() => { const x = document.querySelector("#equip .x, #equip [data-x], #equip button.close"); if (x) x.click(); else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); const q = document.getElementById("equip"); if (q && !q.classList.contains("hidden")) q.classList.add("hidden"); try { __islePreview.close(); } catch (e) {} }); } catch (e) { OUT.notes.push("꾸미기 못 엶 " + e.message.slice(0, 60)); }
  try { await J(() => { const d = document.querySelector("#s-foot details.keys"); if (d) d.open = true; }); await p.waitForTimeout(300); await sh("keys"); await audit("keys", SIZES[0][0], SIZES[0][1]); await J(() => { const d = document.querySelector("#s-foot details.keys"); if (d) d.open = false; }); } catch (e) {}
  if (E.MAP) await J(async v => { const B = document.getElementById("map-btn"); for (let k = 0; k < 8 && localStorage.getItem("isleMap") !== v; k++) { B.click(); await new Promise(r => setTimeout(r, 40)); } }, E.MAP);
  let first = true;
  for (const [mode, how] of MODES) {
    await J(m => { const q = document.querySelector(`#mode-seg [data-m="${m}"]`); if (q) q.click(); }, mode); await p.waitForTimeout(500);
    const t1 = Date.now(); await J(() => document.getElementById("btn-start").click());
    await inMatch(); const sec = +((Date.now() - t1) / 1000).toFixed(1); L(mode, "판 시작까지", sec + "초");
    if (first) { OUT.startSec = sec; await p.waitForFunction(() => (window.__cgLog || []).some(x => x[0] === "gameplayStart"), null, { timeout: 15000, polling: 100 }).catch(() => {}); firstPlayAt = Date.now(); const ini = reqs.filter(r => r.t <= firstPlayAt); OUT.initialBytes = ini.reduce((a, r) => a + r.n, 0); OUT.initialFiles = ini.length; L("처음 받은 양", (OUT.initialBytes / 1048576).toFixed(2) + "MB", ini.length + "개"); }
    await p.waitForTimeout(1500); OUT[mode + "_st"] = await J(() => { const s = __isleCore.st(); return [s.mode, s.map || "", s.fighters.length, !!s.duel].join(" "); });
    if (first) { await shots("play_" + mode);   // 판 안 설정 창
      try { await J(() => document.getElementById("sens-open").click()); await p.waitForTimeout(600); await sh("settings"); await audit("settings", SIZES[0][0], SIZES[0][1]); OUT.langRow = await J(() => !!document.querySelector("#sens-panel [data-lang], .row.lang button")); await J(() => document.getElementById("sens-open").click()); await J(() => { const q = document.getElementById("sens-panel"); if (q && !q.classList.contains("hidden")) { const x = q.querySelector("[data-close], .x, button.close"); if (x) x.click(); } }); await p.waitForTimeout(300); } catch (e) { OUT.notes.push("설정 못 엶 " + e.message.slice(0, 60)); }
      // 소리 끔 따라가기
      if (SDKM !== "block") { const m = await J(async () => { const P = __ISLE_PORTAL, g = () => (P && P.muted); const a = g(); __cgSet(true); await new Promise(r => setTimeout(r, 400)); const b = g(); __cgSet(false); await new Promise(r => setTimeout(r, 400)); return [a, b, g()]; }); OUT.mute = m; L("소리 끔 [처음, SDK 끔, 다시 켬] =", JSON.stringify(m)); }
    } else { await sh("play_" + mode); await audit("play_" + mode, SIZES[0][0], SIZES[0][1]); }
    await toResult(how); await p.waitForTimeout(1800); L(mode, "결과", await J(() => document.getElementById("r-title").textContent + " / " + document.getElementById("r-place").textContent));
    await shots("result_" + mode);
    // 다시 하기 → (가짜) 광고 → 다음 판
    await J(m => { window.__cgAdMode = m; }, ADMODE); const n0 = (await cg()).length, t2 = Date.now();
    await J(() => document.getElementById("btn-again").click());
    if (SDKM !== "block" && ADMODE === "ok") { await p.waitForFunction(() => window.__ISLE_PORTAL.ad, null, { timeout: 8000, polling: 50 }).then(async () => { OUT[mode + "_adMuted"] = await J(() => [__ISLE_PORTAL.muted, !!(__isleCore.st() && __isleCore.st().paused)]); }, () => OUT.notes.push(mode + ": 광고 시작을 못 봄")); }
    await p.waitForFunction(() => document.getElementById("result").classList.contains("hidden"), null, { timeout: 60000 }).catch(() => OUT.errors.push(mode + ": 다시 하기 뒤 결과 화면이 안 닫힘"));
    await inMatch().then(() => L(mode, "다시 하기 → 다음 판", ((Date.now() - t2) / 1000).toFixed(1) + "초"), () => OUT.errors.push(mode + ": 다시 하기 뒤 판이 안 열림"));
    await p.waitForTimeout(700); OUT[mode + "_calls"] = (await cg()).slice(n0); OUT[mode + "_again_muted"] = await J(() => __ISLE_PORTAL.muted);
    // 첫 화면으로: 지고 → 나가기
    if (MODES[MODES.length - 1][0] !== mode) { await toResult("lose"); await p.waitForTimeout(1200); await J(() => { const x = document.getElementById("btn-exit"); if (x && !x.classList.contains("hidden")) x.click(); else __isleCore.toStart(); }); await p.waitForFunction(() => !document.getElementById("start").classList.contains("hidden") && !document.getElementById("btn-start").disabled, null, { timeout: 60000 }); await p.waitForTimeout(800); }
    first = false;
  }
  OUT.miss = await J(() => [...(window.__isleEn ? __isleEn.miss : [])].slice(0, 40));   // 번역층이 못 바꾼 글(지나간 알림까지)
  OUT.calls = await cg(); OUT.callsT = await J(() => (window.__cgLog || []).filter(x => /init|loading|gameplayStart/.test(x[0])).slice(0, 5).map(x => x[0] + "@" + x[1] + "ms"));
  OUT.fsCalls = await J(() => window.__fsCalls); OUT.portalCalls = await J(() => __ISLE_PORTAL.calls.slice(0, 60));
  const by = {}; for (const r of reqs) by[r.path.split("?")[0]] = (by[r.path.split("?")[0]] || 0) + r.n;
  OUT.totalBytes = reqs.reduce((a, r) => a + r.n, 0); OUT.reqFiles = Object.keys(by).length;
  fs.writeFileSync(`${E.LOGDIR || "/tmp/s3/cg"}/req_${TAG}.json`, JSON.stringify({ first: reqs.filter(r => r.t <= firstPlayAt).map(r => [r.path, r.n]), all: by }, null, 1));
  console.log("JSON " + JSON.stringify(OUT)); await b.close(); process.exit(OUT.errors.length || OUT.outside.length || OUT.api.length || OUT.bad404.length ? 1 : 0);
})().catch(e => { console.log("JSON " + JSON.stringify({ ...OUT, fatal: String(e && e.message).slice(0, 400) })); process.exit(2); });

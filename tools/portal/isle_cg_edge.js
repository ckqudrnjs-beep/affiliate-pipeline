// 에잇섬 CrazyGames 제출판의 드문 경우: 늦게 뜬 광고, 기다리는 동안 누르기, 스스로 새로 열기(?rz=1), 줍기 알림·큰 지도·안내 띠.
//  PORT=8942 WHAT=late|leave|rz|pick [MOB=1] [SIZE=907x510] [SHOTS=폴더] node tools/portal/isle_cg_edge.js
const { chromium, devices } = require(process.env.PW || "/opt/node22/lib/node_modules/playwright"), E = process.env, PORT = E.PORT || 8942, WHAT = E.WHAT || "late", MOB = E.MOB === "1", [VW, VH] = (E.SIZE || (MOB ? "800x450" : "907x510")).split("x").map(Number);
const FAKE = `(() => { const L = JSON.parse(sessionStorage.getItem("cgl") || "[]"), log = n => { L.push(n); sessionStorage.setItem("cgl", JSON.stringify(L)); }; const st = {}; const D = ${WHAT === "late" ? 7000 : WHAT === "leave" ? 2500 : 300};
 window.CrazyGames = { SDK: { environment: "local", init: async () => log("init"), game: { loadingStart: () => log("ls"), loadingStop: () => log("le"), gameplayStart: () => log("play"), gameplayStop: () => log("stop"), happytime: () => log("happy"), settings: { muteAudio: false }, addSettingsChangeListener() {} },
 ad: { requestAd(t, c) { log("req"); setTimeout(() => { log("adS"); c.adStarted(); setTimeout(() => { log("adF"); c.adFinished(); }, 2500); }, D); } }, data: { getItem: () => null, setItem() {} } } }; })();`;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
  const c = await b.newContext(MOB ? { viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: devices["Pixel 7"].userAgent } : { viewport: { width: VW, height: VH } });
  await c.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; });
  const p = await c.newPage(), err = []; p.setDefaultTimeout(90000); p.on("pageerror", e => err.push(e.message)); let navs = 0; p.on("framenavigated", f => { if (f === p.mainFrame()) navs++; });
  await p.route("https://sdk.crazygames.com/**", r => r.fulfill({ contentType: "application/javascript", body: FAKE }));
  const J = (f, a) => p.evaluate(f, a), sh = n => E.SHOTS ? p.screenshot({ path: `${E.SHOTS}/${n}.jpg`, type: "jpeg", quality: 85 }) : 0;
  const live = () => p.waitForFunction(() => { const s = window.__isleCore && __isleCore.st(); return s && !s.over && document.getElementById("result").classList.contains("hidden") && document.getElementById("loading-go").classList.contains("hidden") && s.time > .2; }, null, { polling: 200 });
  const state = () => J(() => { const P = __ISLE_PORTAL, s = window.__isleCore && __isleCore.st(); return { ad: P.ad, muted: !!P.muted, paused: !!(s && s.paused), over: !!(s && s.over), shade: !!document.getElementById("ad-wait"), start: !document.getElementById("start").classList.contains("hidden"), t: s && +s.time.toFixed(1) }; });
  const die = () => J(async () => { __isle.freeze(true); const s = __isleCore.st(); for (let k = 0; k < 900 && !s.over; k++) { const q = __isleCore.player(); if (q.alive) { q.armor = 0; q.hp = .5; } __isle.advance(4); if (!q.alive) break; } __isle.freeze(false); }).then(() => p.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"))).then(() => p.waitForTimeout(700));
  const out = { WHAT };
  await p.goto(`http://localhost:${PORT}/index.html?q=low${WHAT === "rz" ? "&rz=1" : ""}`); await p.waitForSelector("#btn-start:not([disabled])");
  await J(() => document.getElementById("btn-start").click()); await live();
  if (WHAT === "pick") {
    await p.waitForTimeout(400); await sh(`edge_coach_${VW}`);
    out.coach = await J(() => { const r = q => { const e = document.querySelector(q); if (!e || !e.offsetWidth) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }; return { coach: r("#coach"), map: r("#minimap"), top: r("#topright"), txt: (document.getElementById("coach") || {}).innerText }; });
    out.feed = await J(async () => { __isle.botsOff(); const s = __isleCore.st(), seen = {}, F = document.getElementById("feed"), list = (s.pickups || []).filter(q => !q.taken); const kinds = {}; for (const q of list) { const k = q.kind + (q.w || q.ammo || ""); if (!kinds[k]) kinds[k] = q; }
      for (const k in kinds) { const q = kinds[k]; __isle.teleport(q.x, q.z, q.x + 1, q.z); await new Promise(r => setTimeout(r, 500)); [...F.children].forEach(x => { seen[x.textContent] = 1; }); } return { kinds: Object.keys(kinds), seen: Object.keys(seen) }; });
    await sh(`edge_feed_${VW}`);
    await J(() => { const m = document.getElementById("minimap"); }); await p.keyboard.press("KeyM"); await p.waitForTimeout(1200); await sh(`edge_map_${VW}`);
    out.miss = await J(() => [...__isleEn.miss]);
  } else {
    await die(); const box = await J(() => { const x = document.getElementById("btn-exit").getBoundingClientRect(); return [x.x + x.width / 2, x.y + x.height / 2]; });
    await J(() => document.getElementById("btn-again").click()); out.waiting = await state();
    if (WHAT === "leave") { await p.mouse.click(box[0], box[1]); await p.waitForTimeout(500); out.afterLeave = await state(); await p.waitForTimeout(6500); await live(); out.end = await state(); }
    if (WHAT === "late") { await p.waitForTimeout(8300); out.lateAd = await state(); await sh("edge_late"); await p.waitForTimeout(4500); await live(); out.end = await state(); }
    if (WHAT === "rz") { await p.waitForSelector("#tap-go"); out.navs = navs; await sh("edge_rz"); out.beforeTap = await state(); await p.mouse.click(VW / 2, VH / 2); await live(); await p.waitForTimeout(1500); out.end = await state(); }
    out.log = await J(() => JSON.parse(sessionStorage.getItem("cgl")));
  }
  out.err = err; console.log(JSON.stringify(out)); await b.close();
})().catch(e => { console.log("FAIL", WHAT, e.message.slice(0, 300)); process.exit(2); });

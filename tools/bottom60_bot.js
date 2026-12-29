#!/usr/bin/env node
// 바닥부터 60일 — 인생 모드 1장을 끝까지 돌려 보는 자동 플레이 (오류·새 카드 노출 수 확인)
// 쓰는 법: node tools/bottom60_bot.js [판 수=3] [하루 장소 방문 수=4]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "playground", "static", "equity-app");
const RUNS = +process.argv[2] || 3, VISITS = +process.argv[3] || 4;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/+/, "") || "index.html");
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/index.html`;
  const br = await chromium.launch();
  let bad = 0;
  const allSeen = new Set();
  for (let run = 0; run < RUNS; run++) {
    const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on("pageerror", (e) => errs.push("pageerror " + e.message));
    pg.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|Failed to load resource/.test(m.text())) errs.push("console " + m.text()); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.Life && window.CH1);
    const out = await pg.evaluate(async ({ run, VISITS }) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      let sd = 1000 + run * 77; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      const titles = [], stuck = [];
      const clear = async (tag) => { // 떠 있는 카드를 아무 선택이나 눌러 닫는다
        for (let i = 0; i < 12; i++) {
          const bd = document.getElementById("modal-backdrop");
          if (bd.classList.contains("hidden")) return;
          const t = document.getElementById("modal-title").textContent;
          const btns = [...document.querySelectorAll("#modal-actions button")].filter((b) => !b.disabled);
          if (!btns.length) { stuck.push(`${tag}: 누를 버튼 없음 "${t}"`); bd.classList.add("hidden"); return; }
          const safe = btns.filter((b) => !/저장|새 인생|다른 모드|다시|퀘스트|이웃/.test(b.textContent));
          titles.push(t);
          (safe.length ? safe : btns)[Math.floor(R() * (safe.length ? safe.length : btns.length))].click();
          await sleep(0);
        }
        stuck.push(`${tag}: 카드가 12번 눌러도 안 닫힘`);
      };
      Life.start();
      await clear("start");
      const P = ["home", "jobcenter", "office", "market", "scrapyard", "bank", "community", "hospital", "library", "cafe", "park"];
      let guard = 0;
      while (state.day < 120 && guard++ < 400) {
        const d = state.day;
        await clear("morning");
        for (let v = 0; v < VISITS && state.ap > 2; v++) { Life.enterPlace(P[Math.floor(R() * P.length)]); await clear("place"); }
        // 일해서 돈 벌기: 휴대폰 판의 행동 버튼을 몇 번 누른다
        for (let k = 0; k < 4; k++) {
          const acts = [...document.querySelectorAll("#phone-body button")].filter((b) => !b.disabled && b.offsetParent && !/이사|대출|매입|구매|고용|보험|상환/.test(b.textContent));
          if (!acts.length || state.ap < 2) break;
          acts[Math.floor(R() * acts.length)].click(); await sleep(0); await clear("act");
        }
        if (window.Town && Town.isOpen && Town.isOpen()) Town.close();
        document.getElementById("btn-end-day").click();
        await sleep(1500 > 0 ? 5 : 0);
        await clear("night");
        if (state.day === d) { await sleep(1600); await clear("night2"); if (state.day === d) { document.getElementById("btn-end-day").click(); await sleep(5); await clear("night3"); } }
      }
      const day = state.day;
      document.getElementById("btn-end-day").click();
      await sleep(1800);
      const endTitle = document.getElementById("modal-title").textContent;
      const seenX = state.seenEvents.filter((id) => /^ch1x_/.test(id));
      const seenA = state.seenEvents.filter((id) => /^ch1a/.test(id));
      const nums = ["cash", "debt", "stamina", "mental", "hygiene", "judgment", "credit", "reputation"].map((k) => [k, state[k]]);
      return { day, endTitle, x: [...new Set(seenX)], a: new Set(seenA).size, total: CH1.events.length, totalX: CH1.events.filter((e) => e.extra).length, stuck, nan: nums.filter(([, v]) => typeof v !== "number" || Number.isNaN(v)), cash: state.cash, housing: state.housingId, flagsX: state.storyFlags.filter((f) => /^c1x_/.test(f)).length };
    }, { run, VISITS });
    out.x.forEach((id) => allSeen.add(id));
    console.log(`판 ${run + 1}: D${out.day} · ${out.endTitle} · 줄기 카드 ${out.a} · 새 카드 ${out.x.length}/${out.totalX} · 새 플래그 ${out.flagsX} · ${out.housing} ₩${out.cash}`);
    for (const e of [...errs, ...out.stuck, ...out.nan.map((n) => "NaN " + n[0])]) { console.log("  ✗ " + e); bad++; }
    if (out.day < 120) { console.log("  ✗ 120일까지 못 감"); bad++; }
    await ctx.close();
  }
  console.log(`\n${RUNS}판에서 한 번이라도 나온 새 카드 ${allSeen.size}개`);
  await br.close(); srv.close();
  if (bad) { console.log(`오류 ${bad}`); process.exit(1); }
  console.log("오류 0");
})();

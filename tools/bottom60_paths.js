#!/usr/bin/env node
// 바닥부터 60일 — 인생 모드 1장 '갈라짐 통계'. 테스터 대신 성격이 다른 자동 플레이어 수백 판을 돌려
// 선택에 따라 이야기·결말이 실제로 갈리는지 숫자로 본다.
// 쓰는 법: node tools/bottom60_paths.js [씨앗 수=1] [동시 실행=6] [--quick]
//   플레이어 = 길(4) × 40일 갈림(a·b·left) × 80일 갈림(allin·keep·home) × 성향(바른·요령·무작위) = 108가지 + 아무거나 누르는 사람 12
// 기준(모두 맞아야 통과):
//   1 결말 16개 이상이 한 번 이상 나온다          2 가장 흔한 결말이 전체의 25% 이하
//   3 길이 다르면 30일까지 본 줄기 카드가 절반 이상 다르다(겹침 ≤ 0.5)   4 120일까지도 겹침 ≤ 0.6
//   5 같은 길 안에서도 결말이 3개 이상 갈린다      6 아무거나 누르는 사람들만으로도 결말 5개 이상
//   7 오류·막힘 0
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "playground", "static", "equity-app");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const SEEDS = +args[0] || 1, PAR = +args[1] || 6, QUICK = process.argv.includes("--quick");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };

const ROUTES = ["labor", "skill", "trade", "study"];
const LEANS = { good: { h: 1, t: 1, s: 1 }, slick: { h: -1, t: -1, s: -1 }, any: null };
const plans = [];
for (let sd = 0; sd < SEEDS; sd++) {
  for (const route of ROUTES) for (const f2 of ["a", "b", "left"]) for (const f3 of ["allin", "keep", "home"]) for (const lean of Object.keys(LEANS)) {
    if (QUICK && !(lean === "good" || (lean === "slick" && f3 === "allin"))) continue;
    plans.push({ name: `${route}/${f2}/${f3}/${lean}`, route, f2, f3, lean, seed: 5000 + sd * 977 + plans.length * 13 });
  }
  for (let i = 0; i < (QUICK ? 4 : 12); i++) plans.push({ name: `random#${i}`, route: null, f2: null, f3: null, lean: "any", seed: 90000 + sd * 31 + i * 7, random: true });
}

async function play(pg, plan) {
  return pg.evaluate(async (plan) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let sd = plan.seed >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const LEAN = { good: { h: 1, t: 1, s: 1 }, slick: { h: -1, t: -1, s: -1 }, any: null }[plan.lean];
    const stuck = []; let cur = null;
    const orig = window.fireEvent;
    const fired = [];
    window.fireEvent = function (c) { cur = c; fired.push([state.day, c.id]); return orig(c); };
    const want = new Set([plan.route && "c1r_" + plan.route, plan.route && plan.f2 && `c1r_${plan.route}_${plan.f2}`, plan.f3 && "c1r_" + plan.f3].filter(Boolean));
    const d30 = { done: false, ids: [] };
    const score = (c) => {
      if (!c) return R();
      let v = R() * 0.9;
      if (!plan.random && (c.setFlags || []).some((f) => want.has(f))) v += 100;
      if (LEAN) {
        const l = Object.assign({}, c.lean || {});
        if (c.integ) l.h = (l.h || 0) + (c.integ > 0 ? 1 : -1);
        for (const k in l) v += LEAN[k] * l[k];
      }
      return v;
    };
    const clear = async (tag) => {
      for (let i = 0; i < 14; i++) {
        const bd = document.getElementById("modal-backdrop");
        if (bd.classList.contains("hidden")) return;
        const btns = [...document.querySelectorAll("#modal-actions button")].filter((b) => !b.disabled && !/저장|새 인생|다른 모드|다시 \(|퀘스트|이웃/.test(b.textContent));
        if (!btns.length) { stuck.push(`${tag}: 누를 버튼 없음 "${document.getElementById("modal-title").textContent}"`); bd.classList.add("hidden"); return; }
        const list = cur && (typeof cur.choices === "function" ? cur.choices(state) : cur.choices) || [];
        let best = btns[0], bv = -1e9;
        for (const b of btns) {
          const lab = b.textContent;
          const c = list.find((x) => x.labelKo && lab.indexOf(x.labelKo) === 0);
          const v = score(c);
          if (v > bv) { bv = v; best = b; }
        }
        best.click();
        await sleep(0);
      }
      stuck.push(`${tag}: 카드가 14번 눌러도 안 닫힘 "${document.getElementById("modal-title").textContent}"`);
      document.getElementById("modal-backdrop").classList.add("hidden");
    };
    Life.start();
    state.seed = plan.seed;
    await clear("start");
    const P = ["home", "jobcenter", "office", "market", "scrapyard", "bank", "community", "hospital", "library", "cafe", "park"];
    const JOBS = ["construction", "convenience", "delivery", "scrap", "begging"];
    let guard = 0;
    while (!Life.isOver() && guard++ < 420) {
      const d = state.day;
      await clear("morning");
      if (state.stamina < 35 && state.ap >= 3) { doFreeSurvival("meal"); await clear("meal"); }
      if (state.hygiene < 30 && state.ap >= 3) { doFreeSurvival("wash"); await clear("wash"); }
      // 마음이 바닥이면 사람처럼 쉰다: 할 수 있는 문화 활동 중 싼 것 하나
      if (state.mental < 35 && typeof CULTURE_ACTIVITIES !== "undefined") {
        const c = CULTURE_ACTIVITIES.filter((x) => x.men > 0 && state.ap >= x.ap && state.cash >= x.cost && state.hygiene >= (x.minHyg || 0) && (!x.reqCul || (state.culture || 0) >= x.reqCul) && (!x.reqRep || state.reputation >= x.reqRep)).sort((x, y) => x.cost - y.cost)[0];
        if (c) { doCulture(c.id); await clear("culture"); }
      }
      // 사람처럼: ❗ 뜬 곳(줄기 사건이 기다리는 곳)부터 가고, 남으면 아무 데나 한 곳
      const hot = P.filter((id) => CH1.events.some((e) => e.place === id && !e.extra && eventEligible(e)));
      const go = hot.sort(() => R() - 0.5).slice(0, 3);
      if (go.length < 2) go.push(P[Math.floor(R() * P.length)]);
      for (const pid of go) { if (state.ap <= 3 || Life.isOver()) break; Life.enterPlace(pid); await clear("place"); }
      // 일: 할 수 있는 것 중 벌이가 좋은 것부터 한두 번
      for (let k = 0; k < 2; k++) {
        for (const j of JOBS) { const ap0 = state.ap; if (state.ap < 3 || state.stamina < 30) break; doJob(j); await clear("job"); if (state.ap < ap0) break; }
      }
      if (state.housingId === "street_box" && state.cash >= 260000) { upgradeHousing("goshiwon"); await clear("move"); }
      if (window.Town && Town.isOpen && Town.isOpen()) Town.close();
      if (state.day === 30 && !d30.done) { d30.done = true; d30.ids = state.seenEvents.filter((id) => /^ch1[ar]/.test(id)); }
      if (Life.isOver()) break;
      document.getElementById("btn-end-day").click();
      await sleep(5);
      await clear("night");
      if (state.day === d) { await sleep(1700); await clear("night2"); if (state.day === d && !Life.isOver()) { document.getElementById("btn-end-day").click(); await sleep(5); await clear("night3"); } }
    }
    const day = state.day;
    document.getElementById("btn-end-day").click();
    await sleep(1900);
    const end = (state.runOver || {}).endingId || "(결말 없음)";
    const endTitle = (state.runOver || {}).ending || "";
    window.fireEvent = orig;
    const stem = [...new Set(state.seenEvents.filter((id) => /^ch1[ar]/.test(id)))];
    const nums = ["cash", "debt", "stamina", "mental", "hygiene", "judgment", "credit", "reputation"].filter((k) => typeof state[k] !== "number" || Number.isNaN(state[k]));
    return { day, end, endTitle, stem, d30: d30.ids, stuck, nan: nums, nw: calcNetWorth(), housing: state.housingId, mental: state.mental, stamina: state.stamina, debt: state.debt, fired, lean: state.lean || {},
      flags: state.storyFlags.filter((f) => /^c1r_/.test(f)), goals: Object.values(state.c1goals || {}).filter((v) => v === "ok").length,
      chron: (state.chronicle || []).slice(0, 40) };
  }, plan);
}

const jac = (a, b) => { const A = new Set(a), B = new Set(b); let n = 0; for (const x of A) if (B.has(x)) n++; const u = A.size + B.size - n; return u ? n / u : 0; };
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/+/, "") || "index.html");
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/index.html`;
  const br = await chromium.launch();
  const results = []; let bad = 0; let next = 0;
  const totalEndings = await (async () => { const pg = await (await br.newContext()).newPage(); await pg.goto(url); await pg.waitForFunction(() => window.Life && window.CH1); const e = await pg.evaluate(() => CH1.endings.map((x) => [x.id, x.titleKo])); await pg.context().close(); return e; })();
  const worker = async () => {
    while (next < plans.length) {
      const plan = plans[next++];
      const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
      const pg = await ctx.newPage();
      const errs = [];
      pg.on("pageerror", (e) => errs.push("pageerror " + e.message));
      pg.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|Failed to load resource/.test(m.text())) errs.push("console " + m.text()); });
      await pg.goto(url);
      await pg.waitForFunction(() => window.Life && window.CH1);
      let out;
      try { out = await play(pg, plan); } catch (e) { out = { day: 0, end: "(실행 오류)", stem: [], d30: [], stuck: [String(e.message).slice(0, 200)], nan: [], nw: 0, flags: [], chron: [] }; }
      out.plan = plan; out.errs = [...errs, ...out.stuck, ...out.nan.map((n) => "NaN " + n)];
      if (out.end === "(결말 없음)") out.errs.push("결말 화면이 안 나옴 D" + out.day);
      results.push(out);
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: PAR }, worker));
  await br.close(); srv.close();

  const N = results.length;
  const byEnd = {};
  for (const r of results) (byEnd[r.end] = byEnd[r.end] || []).push(r);
  const title = Object.fromEntries(totalEndings);
  console.log(`\n== 결말 분포 (${N}판, 결말 ${totalEndings.length}개 중 ${Object.keys(byEnd).filter((k) => title[k]).length}개 나옴) ==`);
  for (const [id, rs] of Object.entries(byEnd).sort((a, b) => b[1].length - a[1].length)) console.log(`  ${String(rs.length).padStart(3)}판 ${(rs.length / N * 100).toFixed(0).padStart(3)}%  ${title[id] || id}  (${id})`);
  const never = totalEndings.filter(([id]) => !byEnd[id]);
  if (never.length) console.log("  한 번도 안 나온 결말: " + never.map(([id, t]) => `${t}(${id})`).join(", "));

  const routed = results.filter((r) => r.plan.route);
  const byRoute = {};
  const avg0 = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  for (const r of routed) (byRoute[r.plan.route] = byRoute[r.plan.route] || []).push(r);
  console.log("\n== 길마다 ==");
  let minEndPerRoute = 99;
  for (const rt of ROUTES) {
    const rs = byRoute[rt] || []; const ends = new Set(rs.map((r) => r.end)); minEndPerRoute = Math.min(minEndPerRoute, ends.size);
    const took = rs.filter((r) => r.flags.includes("c1r_" + rt)).length;
    console.log(`  ${rt}: ${rs.length}판 · 그 길로 실제 들어감 ${took} · 결말 ${ends.size}종 · 순자산 가운데값 ₩${med(rs.map((r) => r.nw)).toLocaleString()} · 목표 달성 평균 ${(rs.reduce((a, r) => a + (r.goals || 0), 0) / Math.max(1, rs.length)).toFixed(1)}/3 · 길 카드 평균 ${(rs.reduce((a, r) => a + r.stem.filter((id) => id.startsWith("ch1r_" + rt)).length, 0) / Math.max(1, rs.length)).toFixed(1)}장`);
  }
  // 길 카드 비중: 11~30일에 본 사건 카드 중 내 길 카드 비율, 80~120일에 본 길 카드 수(비평 갈림 1회 1번)
  const isCard = (id) => /^ch1[axr]/.test(id);
  const share = (r, a, b) => { const f = (r.fired || []).filter(([d, id]) => d >= a && d <= b && isCard(id)); return f.length ? f.filter(([, id]) => /^ch1r_/.test(id)).length / f.length : 0; };
  const lateN = (r) => (r.fired || []).filter(([d, id]) => d >= 80 && /^ch1r_/.test(id)).length;
  const sh1 = avg0(routed.map((r) => share(r, 11, 30))), sh2 = avg0(routed.map((r) => share(r, 31, 79))), late = avg0(routed.filter((r) => !r.flags.includes("c1r_home")).map(lateN));
  console.log(`\n== 길 카드 비중 ==\n  11~30일 ${(sh1 * 100).toFixed(0)}% · 31~79일 ${(sh2 * 100).toFixed(0)}% · 80일 뒤 길 카드 평균 ${late.toFixed(1)}장(귀향 뺀 판)`);
  console.log(`  끝날 때 정신 가운데값 ${med(routed.map((r) => r.mental || 0))} · 체력 ${med(routed.map((r) => r.stamina || 0))} · 빚 ${med(routed.map((r) => r.debt || 0)).toLocaleString()}`);
  // 길이 다른 두 판끼리 본 줄기 카드 겹침(자카드). 같은 길끼리와 견준다.
  const pairs = (sel) => { const xs = []; for (let i = 0; i < routed.length; i++) for (let j = i + 1; j < routed.length; j++) { const a = routed[i], b = routed[j]; const same = a.plan.route === b.plan.route; xs.push([same, jac(sel(a), sel(b))]); } return xs; };
  const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const p30 = pairs((r) => r.d30.filter((id) => id !== "ch1r_core_fork1")), p120 = pairs((r) => r.stem);
  const d30diff = avg(p30.filter((x) => !x[0]).map((x) => x[1])), d30same = avg(p30.filter((x) => x[0]).map((x) => x[1]));
  const d120diff = avg(p120.filter((x) => !x[0]).map((x) => x[1])), d120same = avg(p120.filter((x) => x[0]).map((x) => x[1]));
  console.log(`\n== 겹침 (1 = 똑같은 카드, 0 = 하나도 안 겹침) ==\n  30일까지: 다른 길 ${d30diff.toFixed(2)} / 같은 길 ${d30same.toFixed(2)}\n  120일까지: 다른 길 ${d120diff.toFixed(2)} / 같은 길 ${d120same.toFixed(2)}`);
  const rnd = results.filter((r) => r.plan.random); const rndEnds = new Set(rnd.map((r) => r.end)).size;
  for (const r of results) for (const e of r.errs) { console.log(`  ✗ [${r.plan.name}] ${e}`); bad++; }

  const top = Math.max(...Object.values(byEnd).map((x) => x.length)) / N;
  const seen = Object.keys(byEnd).filter((k) => title[k]).length;
  const checks = [
    ["1 결말 16개 이상 나옴", seen >= 16, `${seen}개`],
    ["2 가장 흔한 결말 25% 이하", top <= 0.25, `${(top * 100).toFixed(0)}%`],
    ["3 30일까지 다른 길 겹침 0.5 이하", d30diff <= 0.5, d30diff.toFixed(2)],
    ["4 120일까지 다른 길 겹침 0.6 이하", d120diff <= 0.6, d120diff.toFixed(2)],
    ["5 같은 길 안에서 결말 3종 이상", minEndPerRoute >= 3, `가장 적은 길 ${minEndPerRoute}종`],
    ["6 아무거나 누르는 사람들 결말 5종 이상", rndEnds >= (QUICK ? 2 : 5), `${rndEnds}종 (${rnd.length}판)`],
    ["7 오류·막힘 0", bad === 0, `${bad}건`],
    ["8 11~30일 사건 중 내 길 카드 40% 이상", sh1 >= 0.4, `${(sh1 * 100).toFixed(0)}%`],
    ["9 80일 뒤 길 카드 4장 이상", late >= 4, `${late.toFixed(1)}장`]
  ];
  console.log("\n== 기준 ==");
  for (const [k, ok, v] of checks) console.log(`  ${ok ? "✓" : "✗"} ${k}: ${v}`);
  const outFile = process.env.B60_OUT;
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(results.map((r) => ({ plan: r.plan.name, seed: r.plan.seed, end: r.end, endTitle: r.endTitle, nw: r.nw, day: r.day, flags: r.flags, lean: r.lean, chron: r.chron })), null, 1));
  const fail = checks.filter((c) => !c[1]).length;
  console.log(fail ? `\n불합격 (${fail}개 기준 못 맞춤)` : "\n통과");
  process.exit(fail ? 1 : 0);
})();

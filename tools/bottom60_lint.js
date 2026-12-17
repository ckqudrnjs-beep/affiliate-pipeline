#!/usr/bin/env node
// 바닥부터 60일 — 인생 모드 사건 카드 검사기
// 쓰는 법: node tools/bottom60_lint.js [content 파일 이름 …]   (없으면 ch1_more_*.js 전부)
//         node tools/bottom60_lint.js --ch2 <초안 폴더> [파일 …]   2장 초안 모드(12/17, docs/BOTTOM60_CH2_BRIEF.md 5장):
//           window.CH2 에 넣은 카드(id ch2_/ch2x_, 플래그 c2_/c2x_, 결말 c2end_)를 1장 파일 전부를 깔고 검사. 장소 13곳(+realty, workshop).
//           LINT_JSON=<파일> 이면 카드별 오류를 JSON 으로도 쓴다(묶음 작업이 실패 카드만 다시 쓰게).
// 보는 것: 문법, id 겹침, 막·날짜·장소·카드 그림 값, 선택지 수, '뻔한 답'(한 선택지가 모든 수치에서 이김),
//          공짜 선택지(대가도 운도 없음), 청소년 금지어, fx 실행 오류, 뒤따르는 사건의 플래그가 실제로 세워지는지.
const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "playground", "static", "equity-app");
const CDIR = path.join(DIR, "content");
const BASE = ["ch1_act1.js", "ch1_act2.js", "ch1_act3.js", "ch1_act4.js", "ch1_daily.js", "ch1_calendar.js"];
let args = process.argv.slice(2);
const CH2 = args[0] === "--ch2";
const TDIR = CH2 ? path.resolve(args[1] || ".") : CDIR;
if (CH2) args = args.slice(2);
const targets = args.length ? args.map((a) => path.basename(a))
  : CH2 ? fs.readdirSync(TDIR).filter((f) => /^ch2_.*\.js$/.test(f)).sort()
  : fs.readdirSync(CDIR).filter((f) => /^ch1_(more|route)_.*\.js$/.test(f)).sort();
const ID_RE = CH2 ? /^ch2x?_[a-z0-9_]+$/ : /^ch1[xr]_[a-z0-9_]+$/;
const MAIN_RE = CH2 ? /^ch2_/ : /^ch1r_/;          // 줄기(곁가지 아님) 사건
const FORK_RE = CH2 ? /^ch2_core_fork\d$/ : /^ch1r_.*_fork\d$/;
const NEWFLAG_RE = CH2 ? /^c2x?_/ : /^c1[xr]_/;
const FLAG_SRC = /["'](c[12][a-z0-9]*_[a-z0-9_]+)["']/g;

let seed = 12345;
global.window = global;
global.rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
global.fmtKRW = (n) => "₩" + Math.round(n).toLocaleString("en-US");
let ST = null;
global.addRep = (n) => { if (ST) ST.reputation = Math.max(0, ST.reputation + n); };
global.addChronicle = () => {};
global.addLog = () => {};
global.leanOf = (k, s) => (((s || ST || {}).lean || {})[k] || 0);
global.calcNetWorth = () => (ST ? ST.cash - ST.debt : 0);
global.evRoll = (p, a, am, b, bm) => (rand() < p ? am : bm);
const cardsSrc = fs.readFileSync(path.join(DIR, "cards.js"), "utf8");
const KINDS = new Set([...cardsSrc.slice(cardsSrc.indexOf("window.CARD_KINDS")).matchAll(/^\s{4}([a-z_]+): \{ ko:/gm)].map((m) => m[1]));
const PLACES = new Set(["home", "jobcenter", "office", "market", "scrapyard", "bank", "community", "hospital", "library", "cafe", "park", ...(CH2 ? ["realty", "workshop"] : [])]);
const ACT_RANGE = [null, [1, 30], [31, 60], [61, 90], [91, 120]];
const BANNED = /도박|로또|복권|슬롯|카지노|토토|경마|베팅|화투|고스톱|포커|소주|맥주|막걸리|술집|술자리|한잔|음주|취해|취한|만취|담배|흡연|전자담배|자살|죽고 싶|죽어 버|목을 매|손목을|모텔|야한|섹스|성관계|마약|대마|스킬/;

function load(f, dir = CDIR) { // 파일을 그대로 실행 (브라우저의 <script> 와 같게)
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  (0, eval)(src);
}
const errs = [], warns = [], byId = {};
const E = (id, m) => { errs.push(`✗ ${id}: ${m}`); (byId[id] = byId[id] || []).push(m); };
const W = (id, m) => warns.push(`· ${id}: ${m}`);

const BASE_ALL = CH2 ? [...BASE, ...fs.readdirSync(CDIR).filter((f) => /^ch1_(more|route)_.*\.js$/.test(f)).sort()] : BASE;
for (const f of BASE_ALL) load(f);
const baseIds = new Set(CH1.events.map((e) => e.id));
const baseFlags = new Set();
const collectFlags = (evs, set) => { for (const e of evs) for (const c of (Array.isArray(e.choices) ? e.choices : [])) { (c.setFlags || []).forEach((x) => set.add(x)); const s = String(c.fx || ""); for (const m of s.matchAll(/setF\(s, ["'](c[12][a-z0-9]*_[a-z0-9_]+)["']\)|["'](c[12][a-z0-9]*_[a-z0-9_]+)["']/g)) { const fl = m[1] || m[2]; if (!CH2 || m[1] || /^c1/.test(fl)) set.add(fl); }
  if (CH2) for (const m of s.matchAll(/setF\(\s*s\s*,\s*["']([A-Za-z0-9_]+)["']/g)) set.add(m[1]); } }; // 2장: 접두사가 틀린 setF 도 모아 접두사 검사에 걸리게
collectFlags(CH1.events, baseFlags);
for (const src of BASE_ALL) for (const m of fs.readFileSync(path.join(CDIR, src), "utf8").matchAll(FLAG_SRC)) baseFlags.add(m[1]);
if (CH2) ["floor", "craft", "steady", "people", "home"].forEach((k) => baseFlags.add("c2_from_" + k)); // 1장 결말 묶음(연결 코드가 세움)
const nBase = CH1.events.length;
const fileOf = {};
let news;
if (CH2) {
  global.CH2 = undefined; window.CH2 = undefined;
  for (const f of targets) { const n0 = window.CH2 ? window.CH2.events.length : 0; try { load(f, TDIR); } catch (e) { E(f, "파일 실행 오류 " + e.message); } if (window.CH2) for (const e of window.CH2.events.slice(n0)) fileOf[e.id] = f; }
  news = window.CH2 ? window.CH2.events : [];
} else {
  for (const f of targets) { try { load(f); } catch (e) { E(f, "파일 실행 오류 " + e.message); } }
  news = CH1.events.slice(nBase);
}
const newFlags = new Set();
collectFlags(news, newFlags);

function mkState(day, variant) {
  const rich = variant === 1;
  return { day, cash: rich ? 900000 : 40000, debt: rich ? 0 : 300000, stamina: rich ? 80 : 45, maxStamina: 100, mental: rich ? 75 : 40, hygiene: rich ? 70 : 35,
    judgment: rich ? 12 : 3, credit: rich ? 620 : 420, reputation: rich ? 30 : 5, integ: 0, ap: 12, housingId: rich ? "oneroom" : day < 20 ? "street_box" : "goshiwon",
    knowledge: { economy: rich ? 8 : 1, it: rich ? 5 : 0, media: 0 }, trust: { npc_scrap_boss: rich ? 30 : 5, npc_goshiwon_mgr: rich ? 30 : 5 }, bond: {},
    storyFlags: [...baseFlags, ...newFlags].filter(() => rand() < 0.5), seenEvents: [], ownedAssets: [], placeVisits: {}, dailyCd: {}, quests: {}, chronicle: [], nb: null, seed: 7 };
}
const DIMS = ["cash", "stamina", "mental", "hygiene", "judgment", "credit", "reputation", "integ", "know", "trust", "ap"];
const SCALE = { cash: 1 / 3000, stamina: 1, mental: 1, hygiene: 0.6, judgment: 4, credit: 0.25, reputation: 1.5, integ: 4, know: 4, trust: 0.8, ap: 3 };
function snap(s) { return { cash: s.cash - s.debt, stamina: s.stamina, mental: s.mental, hygiene: s.hygiene, judgment: s.judgment, credit: s.credit, reputation: s.reputation, integ: s.integ, know: s.knowledge.economy + s.knowledge.it + s.knowledge.media, trust: Object.values(s.trust).reduce((a, b) => a + b, 0), ap: s.ap }; }
function applyFixed(s, c) {
  if (c.ap) s.ap -= c.ap; if (c.cash) s.cash = Math.max(0, s.cash + c.cash); if (c.debt) s.debt = Math.max(0, s.debt + c.debt);
  if (c.hyg) s.hygiene += c.hyg; if (c.men) s.mental += c.men; if (c.rep) s.reputation += c.rep; if (c.stam) s.stamina += c.stam;
  if (c.econ) s.knowledge.economy += c.econ; if (c.it) s.knowledge.it += c.it; if (c.media) s.knowledge.media += c.media;
  if (c.judg) s.judgment += c.judg; if (c.cred) s.credit += c.cred; if (c.integ) s.integ += c.integ;
  if (c.trust) for (const [k, v] of Object.entries(c.trust)) s.trust[k] = (s.trust[k] || 0) + v;
}
function evalChoice(e, c) { // 평균 변화 + 가장 나쁜 결과
  const N = 120, mean = {}, worst = {}; DIMS.forEach((d) => { mean[d] = 0; worst[d] = 0; });
  let texts = new Set(), threw = null;
  for (let i = 0; i < N; i++) {
    const day = ACT_RANGE[e.act] ? ACT_RANGE[e.act][0] + (i % 30) : 10;
    const s = mkState(day, i % 2); ST = s;
    s.cash = Math.max(s.cash, (c.reqCash || 0) + 5000);
    const a = snap(s);
    try { applyFixed(s, c); if (c.fx) { const r = c.fx(s); if (r) texts.add(r); if (r !== undefined && r !== "" && typeof r !== "string") threw = "fx 가 글자가 아닌 값을 돌려줌"; } } catch (err) { threw = err.message; break; }
    const b = snap(s);
    for (const d of DIMS) { const dv = (b[d] - a[d]) * SCALE[d]; if (Number.isNaN(dv)) threw = `수치 ${d} 가 NaN`; mean[d] += dv / N; worst[d] = Math.min(worst[d], dv); }
  }
  ST = null;
  return { mean, worst, texts: texts.size, threw };
}

const ids = new Set(baseIds);
const titles = new Map();
if (CH2) for (const e of CH1.events) if (e.titleKo) titles.set(e.titleKo, e.id + "(1장)");
for (const e of news) {
  const id = e.id || "(id 없음)";
  if (!ID_RE.test(id)) E(id, CH2 ? "id 는 ch2_(줄기)·ch2x_(곁가지) 로 시작하는 영문 소문자·숫자·_" : "id 는 ch1x_(곁가지)·ch1r_(길) 로 시작하는 영문 소문자·숫자·_");
  if (ids.has(id)) E(id, "id 겹침"); ids.add(id);
  if (!e.extra && !MAIN_RE.test(id)) E(id, "extra: true 빠짐");
  if (CH2 && e.extra && MAIN_RE.test(id)) E(id, "줄기(ch2_) 사건에 extra: true"); // 길(ch1r_) 사건은 줄기라 extra 가 아니다
  if (![1, 2, 3, 4].includes(e.act)) { E(id, "act 는 1~4"); continue; }
  const [lo, hi] = ACT_RANGE[e.act];
  if (!(e.minDay >= lo && e.minDay <= hi - 4)) E(id, `minDay ${e.minDay} 가 ${e.act}막 범위(${lo}~${hi - 4}) 밖`);
  if (e.place && !PLACES.has(e.place)) E(id, "모르는 장소 " + e.place);
  if (!e.place && !e.reqFlags && !MAIN_RE.test(id)) E(id, "장소 없는 사건은 뒤따르는 사건(reqFlags)만 된다");
  if (!KINDS.has(e.card)) E(id, "모르는 카드 그림 " + e.card);
  if (e.card === "scam" || e.card === "phone_scam") W(id, "카드 그림이 답을 알려 줌(scam) — 다른 그림 권장");
  const title = e.titleKo || "";
  if (!title || title.length > 14) E(id, `제목 길이 ${title.length} (1~14자)`);
  if (titles.has(title)) E(id, `제목 겹침: ${titles.get(title)}`); titles.set(title, id);
  let desc = e.descKo;
  if (typeof desc === "function") { try { ST = mkState(lo + 3, 0); desc = desc(ST); } catch (err) { E(id, "descKo 오류 " + err.message); desc = ""; } }
  if (typeof desc !== "string" || desc.length < 45 || desc.length > 190) E(id, `본문 길이 ${desc ? desc.length : 0} (45~190자)`);
  for (const k of ["when"]) if (e[k]) { try { ST = mkState(lo + 3, 0); e[k](ST); ST = mkState(lo + 3, 1); e[k](ST); } catch (err) { E(id, `${k} 오류 ${err.message}`); } }
  for (const fl of e.reqFlags || []) if (!baseFlags.has(fl) && !newFlags.has(fl)) E(id, `reqFlags '${fl}' 를 세우는 곳이 없다`);
  const ch = e.choices;
  const isFork = FORK_RE.test(id); // 갈림길 카드: 대가는 '고른 길' 자체라 공짜·뻔한 답 검사를 건너뛴다
  if (!Array.isArray(ch) || ch.length < 2 || ch.length > 4) { E(id, `선택지는 2~4개 (지금 ${Array.isArray(ch) ? ch.length : "함수"})`); continue; }
  const all = [title, desc].concat(ch.map((c) => `${c.labelKo} ${c.msgKo || ""} ${String(c.fx || "")}`)).join(" ");
  const bad = all.match(BANNED); if (bad) E(id, `금지어 '${bad[0]}'`);
  if (/—|…{2,}/.test(all)) W(id, "긴 줄표(—) 쓰지 않기");
  const res = ch.map((c) => evalChoice(e, c));
  ch.forEach((c, i) => {
    const r = res[i];
    if (!c.labelKo || c.labelKo.length > 30) E(id, `선택지 ${i + 1} 글자 수 ${c.labelKo ? c.labelKo.length : 0} (30자 이하)`);
    if (r.threw) E(id, `선택지 ${i + 1} 실행 오류: ${r.threw}`);
    if (!c.fx && !c.msgKo) E(id, `선택지 ${i + 1} 결과 문장 없음`);
    const fixedCost = (c.ap > 0) || (c.cash < 0) || (c.stam < 0) || (c.men < 0) || (c.hyg < 0) || (c.rep < 0) || (c.cred < 0) || (c.debt > 0) || (c.integ < 0);
    const anyDown = DIMS.some((d) => r.worst[d] < -0.5);
    if (!fixedCost && !anyDown && !isFork) E(id, `선택지 ${i + 1} '${c.labelKo}' 는 대가도 나쁜 결과도 없다(공짜)`);
    if (c.reqCash && !(c.cash < 0) && !/cash/.test(String(c.fx || ""))) W(id, `선택지 ${i + 1} reqCash 는 있는데 돈이 안 빠짐`);
    if (c.reqCash && !/₩|원/.test(c.labelKo)) E(id, `선택지 ${i + 1} reqCash 가 있는데 라벨에 금액이 없다(이유 없이 잠겨 보임)`);
    if (c.req && !/\(|이상|만|있어야/.test(c.labelKo)) W(id, `선택지 ${i + 1} req 로 잠기는데 라벨에 조건이 안 보인다`);
    if (!c.reqCash && r.worst.cash < -1 && !(c.cash < 0) ) { /* fx 안 차감 */ if (!/Math\.min|s\.cash\s*>=|s\.cash\s*<|debt/.test(String(c.fx))) W(id, `선택지 ${i + 1} fx 에서 돈을 빼는데 reqCash 가 없다(돈 0 이면 공짜)`); }
  });
  // 뻔한 답: 한 선택지가 다른 둘보다 모든 수치 평균에서 같거나 좋고, 하나 이상 확실히 좋다
  for (let i = 0; i < ch.length; i++) {
    let domAll = true;
    for (let j = 0; j < ch.length; j++) {
      if (i === j) continue;
      const a = res[i].mean, b = res[j].mean;
      const ge = DIMS.every((d) => a[d] >= b[d] - 0.75), gt = DIMS.some((d) => a[d] > b[d] + 2);
      const setsF = (c) => (c.setFlags || []).length > 0 || (CH2 && /setF\(/.test(String(c.fx || "")));
      const jFlags = setsF(ch[j]) && !setsF(ch[i]);
      if (!(ge && gt) || jFlags) domAll = false;
    }
    if (domAll && !isFork) E(id, `선택지 ${i + 1} '${ch[i].labelKo}' 가 뻔한 답(모든 수치에서 나머지를 이김)`);
  }
  const tot = res.map((r) => DIMS.reduce((a, d) => a + r.mean[d], 0));
  if (Math.max(...tot) - Math.min(...tot) > 28) W(id, `선택지 기대값 차이가 큼 (${tot.map((x) => x.toFixed(0)).join(" / ")})`);
  if (res.filter((r) => r.texts >= 2).length < 1 && !ch.some((c) => (c.setFlags || []).some((f) => NEWFLAG_RE.test(f)) || /setF\(/.test(String(c.fx || "")))) W(id, "운으로 갈리는 선택도, 나중에 돌아오는 결과(플래그)도 없다");
  const readsState = /s\.(judgment|hygiene|reputation|credit|mental|stamina|knowledge|trust|cash|integ|housingId|storyFlags|debt)|has\(s,|mgr\(s\)|leanOf\(/.test(ch.map((c) => String(c.fx || "") + String(c.req || "")).join(" ") + String(e.when || "") + String(e.descKo)) || (e.reqFlags || []).length > 0;
  if (!readsState) (CH2 ? E : W)(id, "지금 수치·플래그를 읽는 곳이 없다(수치 연결 약함)");
}
// 플래그: 새로 세운 것 중 아무도 안 읽는 것
const allSrc = targets.map((f) => fs.readFileSync(path.join(TDIR, f), "utf8")).join("\n");
for (const fl of newFlags) { if (baseFlags.has(fl)) continue; const n = allSrc.split(`"${fl}"`).length - 1 + (CH2 ? allSrc.split(`'${fl}'`).length - 1 : 0);
  // 2장: 오류를 그 플래그를 세우는 카드에 붙인다(묶음 작업이 그 카드를 고쳐 쓰거나 버릴 수 있게). 이름은 따옴표째로 맞춰 c2_debt 가 c2_debt_big 에 걸리지 않게.
  const setters = () => { const re = new RegExp(`["']${fl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`); return news.filter((e) => (e.choices || []).some((c) => re.test(String(c.fx || "")) || (c.setFlags || []).includes(fl))); };
  if (n < 2) { if (CH2) { for (const e of setters()) E(e.id, `플래그 '${fl}' 를 세우기만 하고 읽는 카드가 없다`); } else W("flag", `'${fl}' 는 세우기만 하고 읽는 곳이 없다`); }
  if (!NEWFLAG_RE.test(fl)) { const msg = CH2 ? `새 플래그 '${fl}' 는 c2_/c2x_ 로 시작` : `새 플래그 '${fl}' 는 c1x_ 로 시작`; const who = CH2 ? setters() : []; if (who.length) for (const e of who) E(e.id, msg); else E("flag", msg); } }
if (CH2) { // 2장: 결말 검사 + 4지선다 비율
  const ends = (window.CH2 && window.CH2.endings) || [];
  for (const en of ends) {
    const id = en.id || "(결말 id 없음)";
    if (!/^c2end_[a-z0-9_]+$/.test(id)) E(id, "결말 id 는 c2end_");
    if (ids.has(id)) E(id, "id 겹침"); ids.add(id);
    if (typeof en.priority !== "number") E(id, "priority 숫자 필요");
    if (!en.titleKo || en.titleKo.length > 16) E(id, "결말 제목 1~16자");
    if (!KINDS.has(en.card)) E(id, "모르는 카드 그림 " + en.card);
    for (const v of [0, 1]) { try { ST = mkState(118, v); if (typeof en.when === "function") en.when(ST); const ep = typeof en.epiKo === "function" ? en.epiKo(ST) : en.epiKo; if (typeof ep !== "string" || ep.length < 30) E(id, "epiKo 30자 이상 글자"); else if (ep.match(BANNED)) E(id, "금지어 " + ep.match(BANNED)[0]); } catch (err) { E(id, "결말 실행 오류 " + err.message); } }
  }
  const four = news.filter((e) => Array.isArray(e.choices) && e.choices.length === 4).length;
  if (news.length >= 10 && four < news.length * 0.2) W("전체", `선택지 4개 카드 ${four}/${news.length} (20% 이상 권장)`);
  if (process.env.LINT_JSON) fs.writeFileSync(process.env.LINT_JSON, JSON.stringify({ cards: news.map((e) => ({ id: e.id, file: fileOf[e.id] || null, errors: byId[e.id || "(id 없음)"] || [] })), endings: ends.map((e) => ({ id: e.id, errors: byId[e.id] || [] })), fileErrors: Object.fromEntries(targets.map((f) => [f, byId[f] || []])), global: byId["flag"] || [] }, null, 1));
}

const nCh = {}, det = news.reduce((n, e) => n + e.choices.filter((c) => !/rand\(/.test(String(c.fx || ""))).length, 0);
for (const e of news) nCh[e.choices.length] = (nCh[e.choices.length] || 0) + 1;
console.log(`선택지 수별 카드: ${Object.entries(nCh).map(([k, v]) => `${k}개 ${v}장`).join(", ")} · 결과가 정해진 선택 ${det}개`);
const tab = {};
for (const e of news) { const k = `${e.act}막`; tab[k] = tab[k] || {}; tab[k][e.place || "(뒤따름)"] = (tab[k][e.place || "(뒤따름)"] || 0) + 1; }
console.log(`새 사건 ${news.length}개 (기존 ${nBase}) · 파일 ${targets.join(", ") || "없음"}`);
for (const k of Object.keys(tab).sort()) console.log(` ${k}: ${Object.entries(tab[k]).map(([p, n]) => `${p} ${n}`).join(", ")}`);
if (warns.length) console.log(`\n주의 ${warns.length}\n` + warns.join("\n"));
if (errs.length) { console.log(`\n오류 ${errs.length}\n` + errs.join("\n")); process.exit(1); }
console.log("\n통과");

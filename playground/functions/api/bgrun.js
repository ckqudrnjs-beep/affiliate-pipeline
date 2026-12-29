// 빙글 탑 순위(2026-12-27). 화면이 보낸 점수는 믿지 않고, 입력 기록을 게임과 같은 규칙(static/binggeul-app/sim.js)으로 처음부터 다시 돌려 나온 점수만 저장한다.
// POST /api/bgrun {a:"top", kind, key, nick?, code?}      → {list:[{nick, score, me, t?}], total, rank?, ghost?, rival?}
// POST /api/bgrun {a:"next", kind, key, score}          → {list:[], rival|null}  판 도중 상대를 넘었을 때 그 위 사람
// POST /api/bgrun {a:"friend", kind:"day", key, score}  → {list:[], friend:{seed, opts, inputs, score}|null}  친구가 보낸 링크의 판(그 점수와 똑같은 줄). 별명은 안 돌려줌. 7일 안의 오늘의 탑만
// POST /api/bgrun {a:"last", kind:"week", key, code}     → {list:[], last:{score, rank, total}|null}  지난주 주간 리그의 내 자리(프로필이 있을 때만)
// POST /api/bgrun {a:"run", kind, key, run, nick, code?, dev?}  → {saved, anon?, need?, list, total, rank?, ghost?}  · 틀린 기록 400, 남의 판 베끼기 409, 하루 확인 횟수 넘음 429
//   run = {v:1, kind, seed, opts:{mod, endless}, score, inputs:[[틱, 0, 층, ±1, 겨눈 줄(-1~5)] 돌리기 | [틱, 3, 층, ±1, 겨눈 줄] 잡으면서 돌리기 | [틱, 1, 층, 자리] 앉히기 | [틱, 2, 1|0, 겨눈 줄] 잡기·놓기, …]}
// - 판 이름(key)·씨앗·조건은 게임과 같은 식(sim.js boardAt)으로 서버가 다시 만든다. 보낸 씨앗·조건이 다르면 400 bad, 이미 닫힌 판이면 400 closed.
//   자정·월요일을 넘겨 끝낸 판은 2시간까지 그 판에, 끝없는 탑은 7일 뒤까지 받는다(나중에 프로필을 만든 사람의 기록을 지키려고). 이름 뒤 숫자 = 규칙 판(RULES)이라 규칙이 바뀌면 옛 기록을 새 규칙으로 돌리지 않는다.
// - 사람 구별·별명·차단·테스터 순위 제외는 score.js 와 같은 규칙. 프로필 = 복구 코드 해시, 없으면 IP+별명(그날만).
//   사이트 규칙 그대로 프로필 없는 기록은 '오늘의 탑'에만 남고, 여러 날 가는 주간·끝없는 탑은 프로필이 있어야 올라간다(need:"profile"). 프로필을 만든 뒤 앱이 다시 보내면(rank.js resend) 그때 올라간다.
// - 오늘의 탑 점수는 확인이 끝난 뒤 사이트의 보통 순위(오늘·최근 7일, scores·pscores)에도 score.js 를 거쳐 같이 넣는다. /api/score 로 직접 올리는 길은 막혀 있다(VERIFIED).
// - 다시 돌리기 비용: 30단계 한 판(약 6만 틱) CPU 0.5초 안쪽, 끝없는 탑은 45분(16.2만 틱)에서 멈춤. Workers Paid 요청당 CPU 기본 30초(docs: developers.cloudflare.com/workers/platform/limits). 무료 요금제(10ms)로 내리면 못 돈다.
//   그래서 이미 저장된 내 최고보다 높다고 한 기록만 돌리고, 하루 횟수를 둔다(RUNS·RUNSIP).
import { replay, finalScore, dayKey, boardAt, kindOf } from "../../static/binggeul-app/sim.js";
import { TIERS, SLOTS } from "../../static/binggeul-app/geo.js";
import { normCode } from "./profile.js";
import { banUntil, ipKey } from "./skyfb.js";
import { IPCAP, ensureTries, kst, nickOk, onRequestPost as scorePost, sha } from "./score.js";
const GAME = "binggeul";
export const MAXBODY = 262144, MAXIN = 12000, MAXTICK = 60 * 60 * 45;   // 본문 크기 · 입력 줄 수(한 번 쓸기 = 두 줄, 45분을 꽉 채운 끝없는 탑도 들어가게) · 틱(sim.js replay 의 끝과 같음)
const NEAR = 6, SAME = 0.6, SAMEROWS = 300;                                          // 베낀 판 찾기: 이만큼(틱) 안에 같은 줄이 터지면 같은 것으로 봄 · 그런 것이 이 비율을 넘으면 베낀 판 · 견줄 기록 수(점수가 가까운 것부터)
export const RUNS = 60, RUNSIP = 400;                                   // 하루 다시 돌리기 횟수: 사람마다 · 같은 IP(통신사 공유 IP 는 여러 사람)
const KEEP_DAY = 8, KEEP_WEEK = 35, COPYMIN = 10, TOP = 10;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export function inputsOk(L) {
  if (!Array.isArray(L) || L.length > MAXIN) return false;
  let last = 0;
  for (const r of L) {
    if (!Array.isArray(r) || !r.every(Number.isInteger)) return false;
    const [t, a, k, d, h] = r, aim = (x) => x >= -1 && x < SLOTS;
    const rot = a === 0 || a === 3;
    if (t < last || t > MAXTICK || r.length !== (rot ? 5 : 4)) return false;
    if (a === 2 ? (k !== 0 && k !== 1) || !aim(d) : k < 0 || k >= TIERS.length) return false;
    if (rot ? (d !== 1 && d !== -1) || !aim(h) : a === 1 ? d < 0 || d >= SLOTS : a !== 2) return false;
    last = t;
  }
  return true;
}
// 이 판(B)의 기록이 맞는 모양인지(다시 돌리기 전 값싼 검사)
export function runOk(run, B) {
  const o = run && run.opts;
  return !!(run && run.v === 1 && run.kind === B.kind && run.seed === B.seed && o && typeof o === "object" && (o.mod || "none") === B.opts.mod && !!o.endless === B.opts.endless
    && Number.isInteger(run.score) && run.score > 0 && inputsOk(run.inputs));
}

// 같은 판을 베꼈나: 입력이 아니라 '언제 어느 줄이 터졌나'(sim.js G.log)를 견준다. 뜻 없는 입력을 끼우거나 돌리기를 다른 돌리기로 바꿔 써도 터진 순서는 그대로이고,
// 정직한 두 사람은 같은 씨앗이어도 거의 안 겹친다(12/28 잰 값: 봇끼리·키만 누른 판과 최대 7%, 똑같이 베낀 판 68~100%). 합동이 몇 번 안 되는 짧은 판은 우연히 같을 수 있어 보지 않는다
export function sameRun(a, b) {
  if (a.length < COPYMIN || b.length < COPYMIN) return false;
  const used = new Set(); let n = 0, j0 = 0;
  for (const [t, m, c] of a) {
    while (j0 < b.length && b[j0][0] < t - NEAR) j0++;
    for (let j = j0; j < b.length && b[j][0] <= t + NEAR; j++) if (!used.has(j) && b[j][1] === m && b[j][2] === c) { used.add(j); n++; break; }
  }
  return n >= Math.max(a.length, b.length) * SAME;
}

// 이미 닫힌 판을 읽기만 할 때: 그 판이 열려 있던 날의 정오로 본 판(규칙 판이 다르면 null). days = 며칠 지난 판까지
export function pastBoard(key, days, now = Date.now()) {
  const m = /^[dw](\d{4})(\d\d)(\d\d)\./.exec(String(key)); if (!m) return null;
  const t0 = Date.UTC(+m[1], m[2] - 1, +m[3]) - 9 * 3600e3;
  return now >= t0 && now < t0 + (days + 1) * 864e5 ? boardAt(key, new Date(t0 + 12 * 3600e3)) : null;
}
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS bgruns (board TEXT NOT NULL, h TEXT NOT NULL, anon INTEGER NOT NULL DEFAULT 0, nick TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, ih TEXT, seed INTEGER NOT NULL, own TEXT NOT NULL DEFAULT '', trace TEXT NOT NULL DEFAULT '[]', inputs TEXT NOT NULL, PRIMARY KEY (board, h))"),
    db.prepare("CREATE INDEX IF NOT EXISTS bgruns_top ON bgruns(board, score DESC, at)"),
    db.prepare("CREATE TABLE IF NOT EXISTS testers (h TEXT PRIMARY KEY, nick TEXT NOT NULL, t TEXT NOT NULL, hide INTEGER NOT NULL DEFAULT 0)"),   // admin.js 와 같은 표
  ]);
  await ensureTries(db);
  ready = true;
}

// 보낸 사람: 복구 코드가 진짜 프로필이면 그 프로필(별명도 서버에 있는 것), 아니면 score.js 와 같은 익명 열쇠(IP+별명+날짜)
async function who(env, request, b, day) {
  const salt = env.VOTE_SALT || "", ip = request.headers.get("cf-connecting-ip") || "0";
  const ih = (await sha(`${ip}|${GAME}|${day}|${salt}`)).slice(0, 32);
  const c = normCode(b.code), ph = c ? await sha(`${c}|${salt}`) : "";
  const pr = ph ? await env.DB.prepare("SELECT nick FROM profiles WHERE h = ?").bind(ph).first() : null;
  if (pr) {
    // 관리자가 복구 코드를 새로 발급하면 h 가 바뀐다: 옛 h 표시(ptrash rev -1, nick = 새 h 앞 16자, admin.js reissueCode)를 보고 옛 기록을 데려온다
    try {
      const { results } = await env.DB.prepare("SELECT h FROM ptrash WHERE rev = -1 AND nick = ?").bind(ph.slice(0, 16)).all();
      for (const r of results || []) await env.DB.prepare("UPDATE OR IGNORE bgruns SET h = ? WHERE h = ?").bind(ph, r.h).run();
    } catch { /* 휴지통 표가 아직 없음 */ }
    return { ip, ih, ph, h: ph, anon: 0, nick: pr.nick };
  }
  const nick = String(b.nick || "");
  return { ip, ih, ph, h: nickOk(nick) ? (await sha(`${ip}|${GAME}|${day}|${nick}|${salt}`)).slice(0, 32) : "", anon: 1, nick };
}

// 순위에 보이는 줄: 테스터 '순위 제외'와 지운 프로필은 빠짐(지웠다 되살리면 기록도 돌아옴)
const FROM = " FROM bgruns r LEFT JOIN profiles p ON p.h = r.h LEFT JOIN testers t ON t.h = r.h WHERE r.board = ? AND COALESCE(t.hide, 0) = 0 AND (r.anon = 1 OR p.h IS NOT NULL)";
async function view(db, B, me) {
  const { results } = await db.prepare("SELECT r.h, COALESCE(p.nick, r.nick) AS nick, r.score, CASE WHEN t.h IS NULL THEN 0 ELSE 1 END AS t" + FROM + ` ORDER BY r.score DESC, r.at LIMIT ${TOP}`).bind(B.list).all();
  const out = { list: (results || []).map((r) => ({ nick: r.nick, score: r.score, me: r.h === me.h, ...(r.t ? { t: 1 } : {}) })) };
  out.total = (await db.prepare("SELECT COUNT(*) AS n" + FROM).bind(B.list).first()).n;
  const mine = me.h ? await db.prepare("SELECT r.score, r.at" + FROM + " AND r.h = ?").bind(B.list, me.h).first() : null;
  if (mine) out.rank = (await db.prepare("SELECT COUNT(*) AS n" + FROM + " AND (r.score > ? OR (r.score = ? AND r.at < ?))").bind(B.list, mine.score, mine.score, mine.at).first()).n + 1;
  const g = await db.prepare("SELECT r.h, COALESCE(p.nick, r.nick) AS nick, r.score, r.inputs" + FROM + " ORDER BY r.score DESC, r.at LIMIT 1").bind(B.board).first();
  // 옆에서 같이 달릴 상대(rival): 내 기록 바로 위 등수. 아직 기록이 없으면 가운데 등수(처음부터 1위와 견주면 따라갈 마음이 안 생김)
  const mb = me.h ? await db.prepare("SELECT r.score, r.at" + FROM + " AND r.h = ?").bind(B.board, me.h).first() : null;
  const ab = " AND (r.score > ? OR (r.score = ? AND r.at < ?))", av = mb ? [mb.score, mb.score, mb.at] : [];
  const cnt = (await db.prepare("SELECT COUNT(*) AS n" + FROM + (mb ? ab : "")).bind(B.board, ...av).first()).n;
  const pos = mb ? cnt : Math.ceil(cnt / 2);   // 그 상대의 등수
  const rv = pos > 0 ? await db.prepare("SELECT COALESCE(p.nick, r.nick) AS nick, r.score, r.inputs" + FROM + ` ORDER BY r.score DESC, r.at LIMIT 1 OFFSET ${pos - 1}`).bind(B.board).first() : null;
  if (rv) out.rival = { nick: rv.nick, seed: B.seed, opts: B.opts, inputs: JSON.parse(rv.inputs), score: rv.score, rank: pos };
  if (g) out.ghost = { nick: g.nick, seed: B.seed, opts: B.opts, inputs: JSON.parse(g.inputs), score: g.score, me: g.h === me.h };
  return out;
}
// 판 도중에 상대를 넘었을 때의 다음 상대: 지금 점수보다 위인 남의 기록 중 다음 단계에서 가장 낮은 것(같은 단계 사람만 남았으면 그 사람)
async function above(db, B, me, score) {
  const step = (Math.floor(score / 100000) + 1) * 100000;
  const r = await db.prepare("SELECT COALESCE(p.nick, r.nick) AS nick, r.score, r.at, r.inputs" + FROM + " AND r.score > ? AND r.h <> ? ORDER BY (r.score >= ?) DESC, r.score, r.at DESC LIMIT 1").bind(B.board, score, me.h, step).first();
  if (!r) return null;
  const rank = (await db.prepare("SELECT COUNT(*) AS n" + FROM + " AND (r.score > ? OR (r.score = ? AND r.at < ?))").bind(B.board, r.score, r.score, r.at).first()).n + 1;
  return { nick: r.nick, seed: B.seed, opts: B.opts, inputs: JSON.parse(r.inputs), score: r.score, rank };
}
const PUT = "INSERT INTO bgruns (board, h, anon, nick, score, at, ih, seed, own, trace, inputs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(board, h) DO UPDATE SET nick = excluded.nick, score = excluded.score, at = excluded.at, ih = excluded.ih, seed = excluded.seed, own = excluded.own, trace = excluded.trace, inputs = excluded.inputs WHERE excluded.score > bgruns.score";

// 하루 다시 돌리기 횟수(에잇섬과 같은 stries 표). 넘으면 false
async function spend(db, me) {
  const day = kst();   // 판 날짜가 아니라 진짜 오늘(늦게 보낸 판도 오늘 횟수로 셈)
  for (const [h, max] of [[me.h.slice(0, 32), RUNS], ["ip" + me.ih.slice(0, 30), RUNSIP]]) {
    const t = await db.prepare("SELECT n FROM stries WHERE day = ? AND game = ? AND h = ?").bind(day, GAME, h).first();
    if (t && t.n >= max) return false;
    await db.prepare("INSERT INTO stries (day, game, h, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, game, h) DO UPDATE SET n = n + 1").bind(day, GAME, h).run();
  }
  return true;
}
// 지난 판 정리. 끝없는 탑 전체 기록(all)은 지우지 않고, 지운 지 30일이 지나 profile.js 가 내용까지 비운 프로필의 줄만 없앤다
export async function sweep(db, now = new Date()) {
  const back = (n) => dayKey(new Date(now.getTime() - n * 864e5));
  await db.batch([
    db.prepare("DELETE FROM bgruns WHERE board GLOB 'd*' AND board < ?").bind("d" + back(KEEP_DAY)),
    db.prepare("DELETE FROM bgruns WHERE board GLOB 'e*' AND board < ?").bind("e" + back(KEEP_DAY)),
    db.prepare("DELETE FROM bgruns WHERE board GLOB 'w*' AND board < ?").bind("w" + back(KEEP_WEEK)),
    db.prepare("DELETE FROM stries WHERE game = ? AND day < ?").bind(GAME, kst()),
  ]);
  try { await db.prepare("DELETE FROM bgruns WHERE anon = 0 AND h IN (SELECT h FROM ptrash WHERE data = '' AND nick = '' AND rev <> -1)").run(); } catch { /* 휴지통 표가 아직 없음 */ }
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (+(request.headers.get("content-length") || 0) > MAXBODY) return json({ error: "big" }, 413);
  const text = await request.text();
  if (text.length > MAXBODY) return json({ error: "big" }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: "bad" }, 400); }
  if (!b || (b.a !== "top" && b.a !== "run" && b.a !== "next" && b.a !== "friend" && b.a !== "last") || ((b.a === "next" || b.a === "friend") && !Number.isSafeInteger(b.score)) || !b.kind || b.kind !== kindOf(b.key)) return json({ error: "bad" }, 400);
  if (b.a === "friend" || b.a === "last") {   // 읽기만: 순위·기록에는 아무 영향이 없다
    const P = b.kind === (b.a === "friend" ? "day" : "week") ? pastBoard(b.key, b.a === "friend" ? 7 : 20) : null;
    if (!P) return json({ error: "closed" }, 400);
    await ensure(env.DB);
    if (b.a === "friend") {
      const r = await env.DB.prepare("SELECT r.score, r.inputs" + FROM + " AND r.score = ? ORDER BY r.at LIMIT 1").bind(P.board, b.score).first();
      return json({ list: [], friend: r ? { seed: P.seed, opts: P.opts, inputs: JSON.parse(r.inputs), score: r.score } : null });
    }
    const me = await who(env, request, b, kst()), r = me.anon ? null : await env.DB.prepare("SELECT r.score, r.at" + FROM + " AND r.h = ?").bind(P.board, me.h).first();
    if (!r) return json({ list: [], last: null });
    const n = await env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN r.score > ? OR (r.score = ? AND r.at < ?) THEN 1 ELSE 0 END), 0) AS up" + FROM).bind(r.score, r.score, r.at, P.board).first();
    return json({ list: [], last: { score: r.score, rank: n.up + 1, total: n.total } });
  }
  const B = boardAt(b.key);
  if (!B) return json({ error: "closed" }, 400);   // 이미 닫힌 판, 옛 규칙 판, 또는 기기 시계가 많이 다름
  // 오늘의 탑은 그 판의 날짜로 사람을 구별하고 저장한다: 자정을 넘겨 끝낸 판이 어제 순위에 그대로 들어가고, 어제 올린 내 줄과 같은 줄이 된다
  const day = B.kind === "day" ? B.board.replace(/^d(\d{4})(\d\d)(\d\d).*$/, "$1-$2-$3") : kst();
  const run = b.run;
  if (b.a === "run" && !runOk(run, B)) return json({ error: "bad" }, 400);
  const db = env.DB;
  await ensure(db);
  const me = await who(env, request, b, day);
  if (b.a === "top") return json(await view(db, B, me));
  if (b.a === "next") return json({ list: [], rival: await above(db, B, me, b.score) });
  if (!me.h) return json({ error: "nick" }, 400);
  // 차단된 사람은 score.js 처럼 조용히 안 올림
  try { if (await banUntil(env, [me.ph, await ipKey(env, me.ip)])) return json({ saved: true, ...(await view(db, B, me)) }); } catch { /* 차단 표 없음 */ }
  const anon = me.anon ? { anon: true } : {};
  if (me.anon && B.kind !== "day") {   // would = 이 점수면 몇 위인가(보낸 사람 화면에만 쓰고 저장하지 않음. 확인 전 점수라 순위표에는 안 들어감)
    const would = (await db.prepare("SELECT COUNT(*) AS n" + FROM + " AND r.score > ?").bind(B.list, run.score).first()).n + 1;
    return json({ saved: false, ...anon, need: "profile", would, ...(await view(db, B, me)) });
  }
  const cur = await db.prepare("SELECT score FROM bgruns WHERE board = ? AND h = ?").bind(B.board, me.h).first();
  if (cur && run.score <= cur.score) return json({ saved: true, ...anon, ...(await view(db, B, me)) });   // 이미 더 좋은 내 기록이 있음 → 다시 돌리지 않음
  if (!(await spend(db, me))) return json({ error: "limit" }, 429);
  const G = replay(B.seed, B.opts, run.inputs, MAXTICK);
  if (!G.over) return json({ error: "unfinished" }, 400);
  const L = run.inputs.filter((r) => r[0] <= G.tick), score = finalScore(G), inputs = JSON.stringify(L), trace = JSON.stringify(G.log);   // 판이 끝난 뒤의 줄은 버림
  // 이 기기만 아는 표(rank.js dev, 순위로는 안 나감): 와이파이에서 올린 판을 다른 인터넷에서 프로필로 옮겨도, 남이 먼저 베껴 보냈어도 본인을 알아본다
  const own = /^[0-9a-f]{32}$/.test(b.dev || "") ? (await sha(`${b.dev}|${GAME}|${env.VOTE_SALT || ""}`)).slice(0, 32) : "";
  // 같은 판이 이미 있으면: 내가 올린 줄(프로필 만들기 전, 또는 지운 프로필)이면 지금의 나로 바꾸고, 남의 줄이면 받지 않는다. 몇 번 안 누른 판은 우연히 같을 수 있어 그냥 둔다
  const old = [];
  if (G.log.length >= COPYMIN) {
    const { results } = await db.prepare("SELECT r.h, r.anon, r.ih, r.own, r.score, r.trace, p.h AS live FROM bgruns r LEFT JOIN profiles p ON p.h = r.h WHERE r.board = ? AND r.h <> ? ORDER BY ABS(r.score - ?) LIMIT ?").bind(B.board, me.h, score, SAMEROWS).all();
    let copy = false;
    for (const r of results || []) {
      if (!sameRun(G.log, JSON.parse(r.trace))) continue;
      const mine = r.own ? r.own === own : r.anon && r.ih === me.ih;
      if (!mine || r.live) copy = true; else if (r.score <= score) old.push(r);
    }
    if (copy && !old.length) return json({ error: "copy" }, 409);
  }
  // 손님으로 올린 뒤 프로필을 만들고(또는 지운 뒤 새로 만들고) 더 좋은 판을 올렸으면 그 기기의 앞 줄은 치운다(한 사람이 두 줄이 되지 않게)
  if (own) { const { results } = await db.prepare("SELECT r.h, r.anon FROM bgruns r LEFT JOIN profiles p ON p.h = r.h WHERE r.board = ? AND r.own = ? AND p.h IS NULL AND r.h <> ? AND r.score <= ?").bind(B.board, own, me.h, score).all(); for (const r of results || []) if (!old.some((o) => o.h === r.h)) old.push(r); }
  if (me.anon && !cur) {   // 같은 IP 에서 별명만 바꿔 도배하지 못하게(score.js 와 같은 수)
    const n = await db.prepare("SELECT COUNT(*) AS n FROM bgruns WHERE board = ? AND anon = 1 AND ih = ?").bind(B.board, me.ih).first();
    if (n && n.n >= IPCAP) return json({ saved: false, ...anon, ...(await view(db, B, me)) });
  }
  if (B.kind === "day") {   // 사이트의 오늘·최근 7일 순위. 먼저 넣어야 중간에 실패해도 앱이 다시 보낼 때 같이 채워진다
    const r = await scorePost({ request: { json: async () => ({ game: GAME, day, nick: me.nick, code: b.code, score }), headers: request.headers }, env, verified: score });
    if (r.status !== 200) return r;
    for (const o of old) await db.prepare("DELETE FROM scores WHERE day = ? AND game = ? AND h = ?").bind(day, GAME, o.anon ? o.h : "p" + o.h.slice(0, 31)).run();   // 프로필 줄 열쇠는 score.js 와 같은 모양
    // _middleware.js 는 /api/score 로 온 기록만 순위 캐시를 비우므로 여기서 같은 주소를 비운다
    if (typeof caches !== "undefined" && waitUntil) {
      const base = new URL(request.url).origin + "/api/score?day=" + day + "&game=" + GAME;
      try { waitUntil(Promise.all([base, base + "&week=1"].map((k) => caches.default.delete(new Request(k, { method: "GET" })).catch(() => false)))); } catch { /* 캐시 실패 = 15초~2분 뒤 저절로 */ }
    }
  }
  const at = Date.now(), put = (board) => db.prepare(PUT).bind(board, me.h, me.anon, me.nick, score, at, me.ih, B.seed, own, trace, inputs);
  await db.batch([
    ...(B.list !== B.board ? [put(B.list)] : []), put(B.board),
    ...old.filter((o) => o.anon).map((o) => db.prepare("DELETE FROM bgruns WHERE board = ? AND h = ?").bind(B.board, o.h)),   // 지운 프로필의 줄은 어차피 안 보이므로 남겨 둔다(되살리면 기록이 돌아오게)
  ]);
  if (Math.random() < 0.02) { try { await sweep(db); } catch { /* 다음에 */ } }
  return json({ saved: true, ...anon, ...(await view(db, B, me)) });
}

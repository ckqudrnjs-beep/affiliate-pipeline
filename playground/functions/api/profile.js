// 가입 없는 프로필 + 복구 코드 (2026-11-13 BK)
// POST /api/profile {a:"new", nick, data}        → {code, rev}   새 복구 코드 발급(서버엔 코드의 해시만 저장)
// POST /api/profile {a:"get", code}              → {nick, data, rev}  다른 기기에서 불러오기
// POST /api/profile {a:"put", code, nick, data, rev} → {rev}     저장(코드 아는 사람만)
// POST /api/profile {a:"del", code}              → {ok}       프로필 삭제
// POST /api/profile {a:"tester", code}           → {tester}   테스터 전용 체험판(네온 레이드·몽글숲) 입장 확인
// POST /api/profile {a:"nick", nick, code?}      → {ok, taken}  별명 미리 확인(이미 다른 프로필이 쓰는 이름이면 taken)
// POST /api/profile {a:"dev", t}                 → {dev}      개발자(관리자) 확인. t = 관리자 페이지 로그인 때 받은 토큰(/api/admin a=devtoken)
// 개인정보(이메일·전화·이름) 없음. 원본 IP 저장 안 함: (IP+날짜+비밀값) 해시로 하루 시도 횟수만 센다.
import { profileNickOk } from "../../lib/nick.js";

const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0·O·1·I 제외, 32자 → 12자리 = 60비트
const LIMIT = { nick: 300, tester: 300, get: 300, new: 5, put: 300, del: 10, bad: 10 }; // IP당 하루 횟수. bad = 틀린 코드 입력. get 은 페이지 열 때마다 동기화로 불려 20 이면 한 집에서 금방 막혀 300(11/14), tester 는 따로 셈
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export const devToken = (k) => sha(`${k}|nr-dev`);
export function normCode(c) {
  const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return s.length === 12 && [...s].every((ch) => ABC.includes(ch)) ? s : null;
}
function newCode() {
  const r = crypto.getRandomValues(new Uint8Array(12));
  return [...r].map((x) => ABC[x & 31]).join("");
}
// 에잇섬 경험치·꾸미기(2026-12-15 BK '데이터가 날아가면 게임과 사이트는 망하는겁니다'). 기준 docs/EIGHTSOME_PROGRESS.md 7장
// {v, xp, lv, st 연승, t3 윗자리 연속, w 1위 수, m 판 수, eq{suit,helmet,gun,tag}, d 날짜 yyyymmdd, dw 오늘 첫 1위 받음, t 마지막 저장 ms, ft 첫 물때 배지(있을 때만 1)}
// ft(2026-12-21): 공개 첫 2주(12/24 18시~1/7 KST)에 한 판이라도 끝낸 사람의 영구 표시. 한 번 붙으면 어느 쪽 기록과 합쳐도 안 떨어진다(없는 사람 기록에는 칸 자체가 없음)
const ISLE_MAX_XP = 5000000;
const int = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
export function cleanIsle(i) {
  if (!i || typeof i !== "object" || Array.isArray(i)) return undefined;
  const eq = {};
  if (i.eq && typeof i.eq === "object") for (const k of ["suit", "helmet", "gun", "tag"]) if (typeof i.eq[k] === "string" && /^[a-z0-9]{1,12}$/.test(i.eq[k])) eq[k] = i.eq[k];
  return { v: int(i.v, 1, 99), xp: int(i.xp, 0, ISLE_MAX_XP), lv: int(i.lv, 1, 99), st: int(i.st, 0, 9999), t3: int(i.t3, 0, 9999), w: int(i.w, 0, 1e6), m: int(i.m, 0, 1e6), eq,
    d: int(i.d, 0, 99991231), dw: i.dw ? 1 : 0, t: int(i.t, 0, Date.now() + 864e5), ...(i.ft ? { ft: 1 } : {}) };   // 시계가 앞선 기기가 꾸미기를 붙잡지 않게 하루 뒤까지만
}
// 두 기기·서버 기록 합치기: 경험치·1위 수·판 수·레벨은 큰 쪽(절대 줄지 않음), 연승·오늘 보너스는 경험치 많은 쪽, 꾸미기는 나중에 고른 쪽, 첫 물때 배지는 한쪽에만 있어도 남음
export function mergeIsle(a, b) {
  a = cleanIsle(a); b = cleanIsle(b);
  if (!a) return b; if (!b) return a;
  const hi = b.xp > a.xp || (b.xp === a.xp && b.t >= a.t) ? b : a, nw = b.t >= a.t ? b : a;
  return { ...hi, xp: Math.max(a.xp, b.xp), lv: Math.max(a.lv, b.lv), w: Math.max(a.w, b.w), m: Math.max(a.m, b.m), eq: { ...nw.eq }, t: Math.max(a.t, b.t), v: Math.max(a.v, b.v), ...(a.ft || b.ft ? { ft: 1 } : {}) };
}
// 할머니 텃밭 저장 사본(2026-12-25, BK 12/24 '기록이 사라지면 다시는 안 찾아와'): {v, p 진행도(게임 안 날*1000+저장 횟수), t 마지막 저장 ms, s 게임 저장 JSON 문자열 6000자 이하}.
// v2(24일판, 12/25): 날 1~24·밭 12칸이나 18칸. 8일판(v1) 사본은 지우지 않고 o 칸({p,t,s})에 따로 남긴다(v2 가 늘 이긴다 — 새 이야기는 1일부터라 p 로 견주면 옛것이 이김).
// 게임이 nr_bonus.tb 에 넣으면 복구 코드로 다른 기기에서 이어 한다. 합칠 때는 진행도 큰 쪽(같으면 나중 것) — 옛 기기가 덮어써도 뒤로 가지 않음.
// 게임(teotbat.js)의 SCENES·MK_PH 와 같아야 한다 — tests/test_teotbat_save.py 가 둘을 맞춰 본다
const TB_SCENES = ["field", "dawn", "market", "night", "end", "title"];
const TB_MK_PH = ["prep", "sell", "after", "photo", "shop"];
export function cleanTb(x) {
  if (!x || typeof x !== "object" || Array.isArray(x) || typeof x.s !== "string" || !x.s || x.s.length > 6000) return undefined;
  // 깨진 사본이 좋은 사본을 이기지 않게(2026-12-25 시험관): s 가 JSON 객체이고 날짜(v1 은 1~9, v2 는 1~24)가 있어야 받고, p 는 s 의 날짜로 올릴 수 있는 만큼만
  let o; try { o = JSON.parse(x.s); } catch { return undefined; }
  if (!o || typeof o !== "object" || Array.isArray(o) || !Number.isInteger(o.day) || o.day < 1 || o.day > (o.v === 2 ? 24 : 9)) return undefined;
  // 모양만 맞는 빈 사본('{"day":9}')이 진짜 저장을 이기지 않게: 게임이 꼭 쓰는 칸(밭·바구니·동전·장면)이 있어야 받는다
  if (!Array.isArray(o.plots) || !o.plots.length || !o.inv || typeof o.inv !== "object" || Array.isArray(o.inv) || !Number.isFinite(o.coins) || typeof o.scene !== "string") return undefined;
  // 손으로 만든 사본(plots:[1], scene:'x')이 진짜 저장을 이기지 않게(2026-12-25 시험관 3차): 밭 12칸이 모두 칸 모양, 장면·장터 단계는 게임이 쓰는 이름만
  if (!(o.plots.length === 12 || (o.v === 2 && o.plots.length === 18)) || !o.plots.every((q) => q && typeof q === "object" && !Array.isArray(q) && Number.isFinite(q.s) && typeof q.c === "string")) return undefined;
  if (o.v === 2 && !(["pick", "rel", "cook", "seat"].every((k) => o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) && Array.isArray(o.memo) && Array.isArray(o.due))) return undefined;
  // 새 손놀림 셋의 칸(없어도 됨, 옛 저장): 알아본 손님 know · 창문 손 hand · 문고리 hook · 장날 재미 2(가지·귀퉁이·떠내려온 물건) ex. s 를 통째로 두니 값은 그대로 따라간다
  if (o.v === 2 && ((o.know !== undefined && !Array.isArray(o.know)) || ["hand", "hook", "ex"].some((k) => o[k] !== undefined && !(o[k] && typeof o[k] === "object" && !Array.isArray(o[k]))))) return undefined;
  if (!(TB_SCENES.includes(o.scene) || (o.v !== 2 && o.scene === "rest")) || o.coins < 0) return undefined;
  if (o.scene === "market" && !(o.mk && typeof o.mk === "object" && TB_MK_PH.includes(o.mk.ph))) return undefined;
  const v = o.v === 2 ? 2 : 1, k1 = v === 2 && x.o && typeof x.o === "object" ? cleanTb({ v: 1, p: x.o.p, t: x.o.t, s: x.o.s }) : undefined;
  return { v, p: Math.min(int(x.p, 0, 1e7), o.day * 1000 + 1499), t: int(x.t, 0, Date.now() + 864e5), s: x.s, ...(k1 && k1.v === 1 ? { o: { p: k1.p, t: k1.t, s: k1.s } } : {}) };
}
export function mergeTb(a, b) {
  a = cleanTb(a); b = cleanTb(b);
  if (!a) return b; if (!b) return a;
  const newer = (x, y) => (!x ? y : !y ? x : y.p > x.p || (y.p === x.p && y.t >= x.t) ? y : x);
  if (a.v === 1 && b.v === 1) return newer(a, b);
  const old = (x) => (x.v === 1 ? { p: x.p, t: x.t, s: x.s } : x.o), o = newer(old(a), old(b)), m = a.v !== b.v ? (a.v === 2 ? a : b) : newer(a, b);
  return { v: 2, p: m.p, t: m.t, s: m.s, ...(o ? { o } : {}) };
}
// 저장 데이터 정리: 알려진 칸만, 숫자 범위 제한, 4KB 이하
export function clean(d) {
  d = d && typeof d === "object" ? d : {};
  const day = /^\d{4}-\d{2}-\d{2}$/.test(d.last || "") ? d.last : undefined;
  // 2026-11-14: 아이템이 120개를 넘어 '전부 지급'이 잘리던 문제 → 보유 목록 500개·전체 16KB까지
  const flags = (o, re, n = 150) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k]) => re.test(k)).slice(0, n).map(([k]) => [k, 1]));
  const out = {
    coins: Math.max(0, Math.min(199, Math.floor(+d.coins || 0))), days: Math.max(0, Math.min(100000, Math.floor(+d.days || 0))),
    streak: Math.max(0, Math.min(100000, Math.floor(+d.streak || 0))), last: day,
    skin: /^[a-z]{1,8}$/.test(d.skin || "") ? d.skin : undefined,
    des: Object.fromEntries(Object.entries(d.des && typeof d.des === "object" ? d.des : {}).filter(([g, v]) => /^[a-z]{1,12}$/.test(g) && /^[a-z]{1,12}$/.test(String(v))).slice(0, 10)),
    own: flags(d.own, /^[cdathrsng]:[a-z0-9:_]{1,30}$/, 500), ach: flags(d.ach, /^[a-z0-9]{1,12}$/),
    // 코인 쓰임 1단계(2026-11-14): 칭호·출석 보호권·오늘의 미션
    title: /^[a-z0-9]{1,12}$/.test(d.title || "") ? d.title : undefined,
    // 2단계: 게임 테마(th)·꼬리 효과(trail)·사운드 팩(snd)·별명 색(nc)
    th: Object.fromEntries(Object.entries(d.th && typeof d.th === "object" ? d.th : {}).filter(([g, v]) => /^[a-z]{1,12}$/.test(g) && /^[a-z]{1,12}$/.test(String(v))).slice(0, 10)),
    trail: /^[a-z]{1,12}$/.test(d.trail || "") ? d.trail : undefined, snd: /^[a-z]{1,12}$/.test(d.snd || "") ? d.snd : undefined,
    nc: /^[a-z]{1,12}$/.test(d.nc || "") ? d.nc : undefined,
    // 게임별 미니 상점에서 고른 아이템 {"range:xh":"gold"}
    gi: Object.fromEntries(Object.entries(d.gi && typeof d.gi === "object" ? d.gi : {}).filter(([k, v]) => /^[a-z0-9]{1,12}:[a-z_]{1,6}$/.test(k) && /^[a-z]{1,12}$/.test(String(v))).slice(0, 40)),
    shield: Math.max(0, Math.min(2, Math.floor(+d.shield || 0))) || undefined,
    mis: d.mis && typeof d.mis === "object" && /^\d{4}-\d{2}-\d{2}$/.test(d.mis.d || "") ? {
      d: d.mis.d, p: flags(d.mis.p, /^[a-z0-9]{1,12}$/), v: d.mis.v ? 1 : 0, r: d.mis.r ? 1 : 0, got: flags(d.mis.got, /^(p|v|r|all)$/),
    } : undefined,
    isle: cleanIsle(d.isle),
    tb: cleanTb(d.tb),
  };
  // 칭호는 산 것(t:) 또는 출석 조건 무료 칭호(개근상 30일)만
  const avs = Object.keys(out.own).filter((k) => k.startsWith("a:")).length;
  if (out.title && !out.own["t:" + out.title] && !(out.title === "regular" && out.days >= 30) && !(out.title === "collector" && avs >= 30)) out.title = undefined;
  if (out.nc && !out.own["n:" + out.nc]) out.nc = undefined; // 별명 색은 산 것만(순위에 보이니까)
  if (out.tb && out.tb.o && JSON.stringify(out).length > 16000) delete out.tb.o;   // 자리가 모자라면 8일판 사본부터 뺀다
  if (out.tb && JSON.stringify(out).length > 16000) delete out.tb;   // 텃밭 사본 때문에 프로필 전체 저장이 거절되지 않게(텃밭 사본만 뺌)
  return JSON.stringify(out).length <= 16000 ? out : null;
}
// 별명 중복 막기(2026-11-29 BK '닉네임 중복 관리'): 아바타는 빼고 이름만, 영문 대소문자 구분 없이 비교.
// 서버에 저장된(복구 코드가 있는) 프로필끼리만 겹침을 본다. 이미 겹쳐 있던 옛 별명은 그대로 두고, 새로 만들거나 이름을 바꿀 때만 검사.
export const nameKey = (n) => { const s = String(n || ""); return s.slice(s.indexOf(" ") + 1).toLowerCase(); };
async function taken(db, nick, h) {
  const r = await db.prepare("SELECT 1 AS t FROM profiles WHERE lower(substr(nick, instr(nick, ' ') + 1)) = ? AND h != ? LIMIT 1").bind(nameKey(nick), h || "").first();
  return !!r;
}
const TAKEN = { error: "nick", taken: true, msg: "이미 누가 쓰는 이름이에요. 다른 이름을 골라 주세요." };
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ptries (h TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL)"),
  ]);
  ready = true;
}
// 하루 횟수 제한. 넘으면 false
async function hit(env, ip, kind, add = 1) {
  const day = kst(), h = (await sha(`${ip}|p|${kind}|${day}|${env.VOTE_SALT || ""}`)).slice(0, 32);
  const r = await env.DB.prepare("SELECT n FROM ptries WHERE h = ?").bind(h).first();
  if (r && r.n >= LIMIT[kind]) return false;
  if (add) await env.DB.prepare("INSERT INTO ptries (h, day, n) VALUES (?, ?, 1) ON CONFLICT(h) DO UPDATE SET n = n + 1").bind(h, day).run();
  return true;
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad" }, 400); }
  if (!env.DB) return json({ error: "nodb" }, 500);
  await ensure(env.DB);
  const a = b && b.a, ip = request.headers.get("cf-connecting-ip") || "0", salt = env.VOTE_SALT || "";
  if (a === "dev") { // 비밀번호 원본이 아니라 그 해시 토큰만 기기에 둔다. ADMIN_KEY 를 바꾸면 모든 토큰 무효
    const k = String(env.ADMIN_KEY || ""), t = String(b.t || "");
    return json({ dev: k.length >= 10 && t.length === 64 && t === (await devToken(k)) });
  }
  if (!["new", "get", "put", "del", "tester", "nick"].includes(a)) return json({ error: "bad" }, 400);
  if (!(await hit(env, ip, "bad", 0))) return json({ error: "limit", msg: "틀린 코드를 너무 많이 넣었어요. 내일 다시 해 주세요." }, 429);
  if (!(await hit(env, ip, a))) return json({ error: "limit", msg: "오늘 요청이 너무 많아요. 내일 다시 해 주세요." }, 429);
  const today = kst();
  if (a === "nick") {
    if (!profileNickOk(b.nick)) return json({ ok: false, taken: false });
    const c = normCode(b.code), me = c ? await sha(`${c}|${salt}`) : "";
    const t = await taken(env.DB, b.nick, me);
    return json({ ok: !t, taken: t });
  }
  if (a === "new") {
    if (!profileNickOk(b.nick)) return json({ error: "nick" }, 400);
    if (await taken(env.DB, b.nick, "")) return json(TAKEN, 409);
    const data = clean(b.data); if (!data) return json({ error: "bad" }, 400);
    for (let i = 0; i < 3; i++) {
      const code = newCode(), h = await sha(`${code}|${salt}`);
      const r = await env.DB.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, ?, 1, ?) ON CONFLICT(h) DO NOTHING").bind(h, b.nick, JSON.stringify(data), today).run();
      if (r.meta && r.meta.changes) {
        // 1년 넘게 안 쓴 프로필 정리(가끔만)
        if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM profiles WHERE updated < date(?, '-365 day')").bind(today).run();
        await env.DB.prepare("DELETE FROM ptries WHERE day < ?").bind(today).run();
        return json({ code: code.slice(0, 4) + "-" + code.slice(4, 8) + "-" + code.slice(8), rev: 1 });
      }
    }
    return json({ error: "retry" }, 500);
  }
  const code = normCode(b.code);
  const h = code && (await sha(`${code}|${salt}`));
  const row = h && (await env.DB.prepare("SELECT nick, data, rev, updated FROM profiles WHERE h = ?").bind(h).first());
  if (!row) { await hit(env, ip, "bad"); return json({ error: "nocode", msg: "그런 복구 코드가 없어요. 다시 확인해 주세요." }, 404); }
  if (a === "get") return json({ nick: row.nick, data: JSON.parse(row.data), rev: row.rev });
  if (a === "tester") { // 테스터 전용 체험판 입장 확인(관리자 페이지에서 테스터로 지정한 프로필만)
    try { const t = await env.DB.prepare("SELECT 1 AS ok FROM testers WHERE h = ?").bind(h).first(); return json({ tester: !!t }); } catch { return json({ tester: false }); }
  }
  if (a === "del") { await env.DB.prepare("DELETE FROM profiles WHERE h = ?").bind(h).run(); try { await env.DB.prepare("DELETE FROM pscores WHERE h = ?").bind(h).run(); } catch { /* 표 없음 */ } try { await env.DB.prepare("DELETE FROM sky_saves WHERE h = ?").bind(h).run(); } catch { /* 표 없음 */ } try { await env.DB.prepare("DELETE FROM pgame WHERE h = ?").bind(h).run(); } catch { /* 표 없음 */ } return json({ ok: true }); }
  // put
  if (!profileNickOk(b.nick)) return json({ error: "nick" }, 400);
  const data = clean(b.data); if (!data) return json({ error: "bad" }, 400);
  { const old = JSON.parse(row.data || "{}"); if (old.isle || data.isle) data.isle = mergeIsle(old.isle, data.isle); if (old.tb || data.tb) data.tb = mergeTb(old.tb, data.tb); }   // 에잇섬 기록은 옛 기기가 덮어써도 줄지 않음(큰 쪽)
  if ((+b.rev || 0) < row.rev) return json({ error: "old", nick: row.nick, data: JSON.parse(row.data), rev: row.rev }, 409); // 다른 기기가 먼저 저장함 → 최신 걸 돌려줌
  // 바뀐 게 없으면 쓰지 않는다(D1 쓰기 절약, 2026-11-14)
  if (b.nick === row.nick && JSON.stringify(data) === row.data && row.updated === today) return json({ rev: row.rev });
  const rev = row.rev + 1;
  if (nameKey(b.nick) !== nameKey(row.nick) && (await taken(env.DB, b.nick, h))) {
    // 다른 사람이 쓰는 이름으로 바꾸려 함 → 기록(data)은 저장하고 별명은 옛 것 그대로, 기기가 옛 별명으로 돌아가게 409
    await env.DB.prepare("UPDATE profiles SET data = ?, rev = ?, updated = ? WHERE h = ?").bind(JSON.stringify(data), rev, today, h).run();
    return json({ error: "old", taken: true, msg: TAKEN.msg, nick: row.nick, data, rev }, 409);
  }
  if (Math.random() < 0.01) await env.DB.prepare("DELETE FROM ptries WHERE day < ?").bind(today).run();
  await env.DB.prepare("UPDATE profiles SET nick = ?, data = ?, rev = ?, updated = ? WHERE h = ?").bind(b.nick, JSON.stringify(data), rev, today, h).run();
  if (b.nick !== row.nick) { try { await env.DB.prepare("UPDATE testers SET nick = ? WHERE h = ?").bind(b.nick, h).run(); } catch { /* testers 표 없음 = 테스터 없음 */ } }
  return json({ rev });
}

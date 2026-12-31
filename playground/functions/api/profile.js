// 가입 없는 프로필 + 복구 코드 (2026-11-13 BK)
// POST /api/profile {a:"new", nick, data}        → {code, rev}   새 복구 코드 발급(서버엔 코드의 해시만 저장)
// POST /api/profile {a:"get", code}              → {nick, data, rev}  다른 기기에서 불러오기
// POST /api/profile {a:"put", code, nick, data, rev} → {rev}     저장(코드 아는 사람만)
// POST /api/profile {a:"del", code}              → {ok}       프로필 삭제
// POST /api/profile {a:"tester", code}           → {tester}   테스터 전용 체험판(네온 레이드·몽글숲) 입장 확인
// POST /api/profile {a:"nick", nick, code?}      → {ok, taken}  별명 미리 확인(이미 다른 프로필이 쓰는 이름이면 taken)
// POST /api/profile {a:"dev", t}                 → {dev}      개발자(관리자) 확인. t = 관리자 페이지 로그인 때 받은 토큰(/api/admin a=devtoken)
// ── 기록 보호(2026-12-24 BK '기록을 최우선으로 보호해야 돼') 기준 docs/EIGHTSOME_PROGRESS.md 7장 ──
// POST /api/profile {a:"undel", code}            → 지운 지 30일 안의 프로필 되살리기(ptrash)
// POST /api/profile {a:"heal", code, nick, data} → 기기는 코드를 아는데 서버에 줄이 없을 때(서버 쪽 사고) 같은 코드로 다시 만듦. 일부러 지운 프로필(ptrash 에 해시가 남음)은 안 됨
// POST /api/profile {a:"ck"}                      → 이 브라우저에 서버가 둔 쿠키로 되살리기: nrk(프로필 코드) 또는 nrg(프로필 없는 사람의 에잇섬 기록). 쿠키가 없으면 DB 를 안 읽음
// POST /api/profile {a:"guest", isle}             → 프로필 없는 사람의 에잇섬 기록을 쿠키(nrg)에 한 벌 더(DB 안 씀)
// 새 코드 재발급(admin.js reissue)을 받은 프로필의 옛 코드는 410 {error:"moved", to}. to = 새 해시 앞 16자(get 의 id 와 같으면 같은 사람)
// {a:"new", v:2}: 이 브라우저의 쿠키(nrk)에 살아 있는 프로필이 있으면 새로 만들지 않고 그것을 돌려준다 {have:true, code, nick, data, rev}. nrg(프로필 없던 때의 에잇섬 기록)는 새 프로필에 합친다
// POST /api/profile {a:"bye"}                     → 두 쿠키 지우기('이 기기에서 코드 지우기')
// 날마다 사본(phist): 그날 처음 고쳐 쓰기 직전 모습을 하루 한 벌, 60일. 관리자 페이지에서 되돌림(admin.js a=phist/prestore)
// 개인정보(이메일·전화·이름) 없음. 원본 IP 저장 안 함: (IP+날짜+비밀값) 해시로 하루 시도 횟수만 센다.
import { profileNickOk } from "../../lib/nick.js";

const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0·O·1·I 제외, 32자 → 12자리 = 60비트
// IP당 하루 횟수. bad = 틀린 코드 입력. 12/24: 휴대폰 통신사·학교는 여러 사람이 IP 하나를 같이 써서 낮으면 남의 저장이 막힌다 → 넉넉히.
// 저장(put)만은 IP 가 아니라 프로필마다 센다(putp). 코드는 60비트라 60번 시도로는 못 맞힌다.
const LIMIT = { nick: 600, tester: 600, get: 3000, new: 200, putp: 1500, del: 20, undel: 20, heal: 600, ck: 600, bad: 60 };
const KEEP_DEL = 30, KEEP_HIST = 60, KEEP_IDLE = 365, KEEP_IDLE_ISLE = 1095; // 날 수: 지운 프로필 보관 · 날마다 사본 · 안 쓴 프로필 · 에잇섬 기록이 있는 안 쓴 프로필(3년)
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
// {v, xp, lv, st 연승, t3 윗자리 연속, w 1위 수, m 판 수, eq{suit,helmet,gun,tag,nade,char}, d 날짜 yyyymmdd, dw 오늘 첫 1위 받음, t 마지막 저장 ms, ft 첫 물때 배지(있을 때만 1)}
// ft(2026-12-21): 공개 첫 2주(12/24 18시~1/7 KST)에 한 판이라도 끝낸 사람의 영구 표시. 한 번 붙으면 어느 쪽 기록과 합쳐도 안 떨어진다(없는 사람 기록에는 칸 자체가 없음)
const ISLE_MAX_XP = 5000000;
const int = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
// 봇 단계 기록(12/27): bl = { n 판, w 이긴 판, k 최다 처치 } 새내기·보통·고수 세 칸. 칸마다 큰 쪽만 남아 절대 줄지 않음
const cleanBl = (o) => { if (!o || typeof o !== "object" || Array.isArray(o)) return null; const r = {}; let any = 0; for (const c of ["n", "w", "k"]) { const a = Array.isArray(o[c]) ? o[c] : []; r[c] = [0, 1, 2].map((j) => int(a[j], 0, c === "k" ? 99 : 1e6)); any += r[c][0] + r[c][1] + r[c][2]; } return any ? r : null; };
const maxBl = (a, b) => { if (!a) return b; if (!b) return a; const r = {}; for (const c of ["n", "w", "k"]) r[c] = [0, 1, 2].map((j) => Math.max(a[c][j], b[c][j])); return r; };
export function cleanIsle(i) {
  if (!i || typeof i !== "object" || Array.isArray(i)) return undefined;
  const eq = {};
  if (i.eq && typeof i.eq === "object") for (const k of ["suit", "helmet", "gun", "tag", "nade", "char"]) if (typeof i.eq[k] === "string" && /^[a-z0-9]{1,12}$/.test(i.eq[k])) eq[k] = i.eq[k];
  // gk 총별 처치 수(12/26 숙련도), cl 레벨 보상 코인을 어디까지 줬는지(31부터는 별). 있을 때만 칸이 생김
  const gk = {}; if (i.gk && typeof i.gk === "object" && !Array.isArray(i.gk)) for (const k of Object.keys(i.gk).slice(0, 40)) if (/^[a-z]{2,12}$/.test(k)) { const n = int(i.gk[k], 0, 1e6); if (n) gk[k] = n; }
  const cl = int(i.cl, 0, 9999), bl = cleanBl(i.bl);
  return { v: int(i.v, 1, 99), xp: int(i.xp, 0, ISLE_MAX_XP), lv: int(i.lv, 1, 99), st: int(i.st, 0, 9999), t3: int(i.t3, 0, 9999), w: int(i.w, 0, 1e6), m: int(i.m, 0, 1e6), eq,
    d: int(i.d, 0, 99991231), dw: i.dw ? 1 : 0, t: int(i.t, 0, Date.now() + 864e5), ...(i.ft ? { ft: 1 } : {}), ...(Object.keys(gk).length ? { gk } : {}), ...(cl ? { cl } : {}), ...(bl ? { bl } : {}) };   // 시계가 앞선 기기가 꾸미기를 붙잡지 않게 하루 뒤까지만
}
// 두 기기·서버 기록 합치기: 경험치·1위 수·판 수·레벨은 큰 쪽(절대 줄지 않음), 연승·오늘 보너스는 경험치 많은 쪽, 꾸미기는 나중에 고른 쪽, 첫 물때 배지는 한쪽에만 있어도 남음
export function mergeIsle(a, b) {
  a = cleanIsle(a); b = cleanIsle(b);
  if (!a) return b; if (!b) return a;
  const hi = b.xp > a.xp || (b.xp === a.xp && b.t >= a.t) ? b : a, nw = b.t >= a.t ? b : a;
  const gk = { ...a.gk }; for (const k in b.gk) gk[k] = Math.max(gk[k] || 0, b.gk[k]);   // 숙련도도 절대 줄지 않음
  const cl = Math.max(a.cl || 0, b.cl || 0), bl = maxBl(a.bl, b.bl);
  return { ...hi, xp: Math.max(a.xp, b.xp), lv: Math.max(a.lv, b.lv), w: Math.max(a.w, b.w), m: Math.max(a.m, b.m), eq: { ...nw.eq }, t: Math.max(a.t, b.t), v: Math.max(a.v, b.v), ...(a.ft || b.ft ? { ft: 1 } : {}), ...(Object.keys(gk).length ? { gk } : {}), ...(cl ? { cl } : {}), ...(bl ? { bl } : {}) };
}
const SID = /^[a-z0-9]{6,12}$/;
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
  // 새 손놀림 셋의 칸(없어도 됨, 옛 저장): 알아본 손님 know · 창문 손 hand · 문고리 hook · 장날 재미 2(가지·귀퉁이·떠내려온 물건) ex · 동전으로 산 것 buy. s 를 통째로 두니 값은 그대로 따라간다
  if (o.v === 2 && ((o.know !== undefined && !Array.isArray(o.know)) || ["hand", "hook", "ex", "buy"].some((k) => o[k] !== undefined && !(o[k] && typeof o[k] === "object" && !Array.isArray(o[k]))))) return undefined;
  if (!(TB_SCENES.includes(o.scene) || (o.v !== 2 && o.scene === "rest")) || o.coins < 0) return undefined;
  if (o.scene === "market" && !(o.mk && typeof o.mk === "object" && TB_MK_PH.includes(o.mk.ph))) return undefined;
  const v = o.v === 2 ? 2 : 1, k1 = v === 2 && x.o && typeof x.o === "object" ? cleanTb({ v: 1, p: x.o.p, t: x.o.t, s: x.o.s }) : undefined;
  return { v, p: Math.min(int(x.p, 0, 1e7), o.day * 1000 + 1499), t: int(x.t, 0, Date.now() + 864e5), s: x.s, ...(k1 && k1.v === 1 ? { o: { p: k1.p, t: k1.t, s: k1.s } } : {}) };
}
export function mergeTb(a, b) {
  a = cleanTb(a); b = cleanTb(b);
  if (!a) return b; if (!b) return a;
  // a = 서버에 있던 것. 24일판끼리 농장 이름표(gid)가 다르거나 새로 온 쪽에 없으면 다른 텃밭이므로 있던 것을 그대로 둔다(다른 기기·다른 사람의 텃밭이 프로필 기록을 덮지 않게, 12/25)
  const gid = (x) => { try { const g = JSON.parse(x.s).gid; return typeof g === "string" ? g : ""; } catch { return ""; } };
  if (a.v === 2 && b.v === 2 && gid(a) && gid(a) !== gid(b)) return a;
  const newer = (x, y) => (!x ? y : !y ? x : y.p > x.p || (y.p === x.p && y.t >= x.t) ? y : x);
  if (a.v === 1 && b.v === 1) return newer(a, b);
  const old = (x) => (x.v === 1 ? { p: x.p, t: x.t, s: x.s } : x.o), o = newer(old(a), old(b)), m = a.v !== b.v ? (a.v === 2 ? a : b) : newer(a, b);
  return { v: 2, p: m.p, t: m.t, s: m.s, ...(o ? { o } : {}) };
}
// 쟁반 드리프트 맵 기록(2026-12-29): {v, c:{맵:[판 수, 최고 기록(초), 바퀴 기록…]}, top 실력 -1~4, dash}. 합칠 때는 빠른 기록·큰 판 수(절대 나빠지지 않음). 게임 keep.js 와 같은 규칙
function jbDays(a, b) {
  const dy = {};
  for (const q of [a, b]) if (q && q.dy && typeof q.dy === "object" && !Array.isArray(q.dy)) for (const d of Object.keys(q.dy).slice(0, 200)) {
    const v = q.dy[d]; if (!/^\d{5}$/.test(d) || !Array.isArray(v) || !/^[a-z]{2,8}$/.test(String(v[0])) || !(typeof v[1] === "number" && v[1] > 20 && v[1] < 3600)) continue;
    if (!dy[d] || (v[0] === dy[d][0] && v[1] < dy[d][1])) dy[d] = [v[0], Math.round(v[1] * 1e4) / 1e4];
  }
  const K = Object.keys(dy).sort(); for (const d of K.slice(0, -40)) delete dy[d];
  return { dy, st: Math.max(int(a && a.st, 0, 1e5), int(b && b.st, 0, 1e5), K.length) };
}
export function cleanJb(x) {
  if (!x || typeof x !== "object" || Array.isArray(x) || !x.c || typeof x.c !== "object" || Array.isArray(x.c)) return undefined;
  const c = {};
  for (const k of Object.keys(x.c).filter((k) => /^[a-z]{2,8}$/.test(k)).slice(0, 30)) {
    const a = x.c[k]; if (!Array.isArray(a)) continue;
    const n = int(a[0], 0, 1e6), t = a[1], ok = typeof t === "number" && t > 20 && t < 3600, r4 = (v) => Math.round(v * 1e4) / 1e4;
    if (n || ok) c[k] = [n, ok ? r4(t) : 0, ...(ok ? a.slice(2, 7).filter((v) => typeof v === "number" && v > 0 && v < 3600).map(r4) : [])];
  }
  // dy·st 배달 장부: 날 번호마다 [맵, 그날 가장 빠른 기록] 최근 40일, 도장 수
  const { dy, st } = jbDays(x, null);
  return Object.keys(c).length ? { v: 1, c, top: int(x.top, -1, 4), dash: x.dash ? 1 : 0, ...(Object.keys(dy).length ? { dy, st } : {}) } : undefined;
}
export function mergeJb(a, b) {
  a = cleanJb(a); b = cleanJb(b);
  if (!a) return b; if (!b) return a;
  const c = { ...a.c };
  for (const k in b.c) { const p = c[k], q = b.c[k]; if (!p) { c[k] = q; continue; } const w = q[1] && (!p[1] || q[1] < p[1]) ? q : p; c[k] = [Math.max(p[0], q[0]), ...w.slice(1)]; }
  const { dy, st } = jbDays(a, b);
  return { v: 1, c, top: Math.max(a.top, b.top), dash: a.dash || b.dash ? 1 : 0, ...(Object.keys(dy).length ? { dy, st } : {}) };
}
// 빙글 탑 리본(nr_bonus.bg, 2026-12-29): {n 받은 리본 수, w 받은 주(월요일) 목록, wk 마지막으로 받은 주의 월요일, d {날짜: 닿은 단계} 최근 21개}. 합칠 때 줄지 않음: w 는 합집합, n = 목록에 없는 옛 몫(큰 쪽) + 목록 길이, wk 큰 쪽, d 는 합집합(같은 날은 큰 쪽). build.py MG 와 같은 규칙(tests/test_binggeul.py 가 견줌)
export function cleanBg(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined;
  const D = x.d && typeof x.d === "object" && !Array.isArray(x.d) ? x.d : {}, d = {};
  for (const k of Object.keys(D).filter((k) => /^20\d{6}$/.test(k)).sort().slice(-21)) { const v = int(D[k], 0, 999); if (v) d[k] = v; }
  const w = [...new Set((Array.isArray(x.w) ? x.w : []).filter((v) => Number.isInteger(v) && v > 2e7 && v < 1e8))].sort((p, q) => p - q).slice(-104);
  const wk = int(x.wk, 0, 99991231), n = Math.max(int(x.n, 0, 5000), w.length);
  return n || Object.keys(d).length ? { n, wk: wk > 2e7 ? wk : 0, w, d } : undefined;
}
export function mergeBg(a, b) {
  a = cleanBg(a); b = cleanBg(b); if (!a) return b; if (!b) return a;
  const d = { ...a.d }; for (const k in b.d) d[k] = Math.max(d[k] || 0, b.d[k]);
  const cut = Math.max(a.w.length > 103 ? a.w[0] : 0, b.w.length > 103 ? b.w[0] : 0), A = a.w.filter((v) => v >= cut), B = b.w.filter((v) => v >= cut), w = [...new Set([...A, ...B])]; // 목록이 꽉 차 잘려 나간 주는 옛 몫으로 셈(합칠 때마다 늘지 않게)
  return cleanBg({ n: Math.max(a.n - A.length, b.n - B.length) + w.length, wk: Math.max(a.wk, b.wk), w, d });
}
// 이번 주 도장판(nr_bonus.wk, 2026-12-29): {w 월요일 yyyymmdd, d 요일마다 도장 비트(1·2·4 미션 칸, 8 출석), r 받은 코인 단계 0~3, f 완성한 주(월요일) 목록}. 완성한 주는 절대 줄지 않음. build.py MW 와 같은 규칙(tests/test_raksil_week.py 가 견줌)
const MON0 = 20261228;
const monday = () => { const t = Date.parse(kst() + "T00:00:00Z"); return +new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10).replace(/-/g, ""); };
const isMon = (v, max) => { if (!Number.isInteger(v) || v < MON0 || v > max) return false; const s = String(v), t = Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}T00:00:00Z`); return isFinite(t) && new Date(t).getUTCDay() === 1; };
export function cleanWk(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined;
  const max = monday(), ok = isMon(x.w, max), D = ok && Array.isArray(x.d) ? x.d : [];   // 시계가 앞선 기기의 '다음 주' 판은 버린다(진짜 이번 주를 덮지 않게)
  const f = [...new Set((Array.isArray(x.f) ? x.f : []).filter((v) => isMon(v, max)))].sort((p, q) => p - q).slice(-104);
  return ok || f.length ? { w: ok ? x.w : 0, d: [0, 1, 2, 3, 4, 5, 6].map((i) => int(D[i], 0, 15)), r: ok ? int(x.r, 0, 3) : 0, f } : undefined;
}
export function mergeWk(a, b) {
  a = cleanWk(a); b = cleanWk(b); if (!a) return b; if (!b) return a;
  const f = [...new Set([...a.f, ...b.f])], h = b.w > a.w ? b : a;
  return cleanWk(a.w === b.w ? { w: a.w, d: a.d.map((v, i) => v | b.d[i]), r: Math.max(a.r, b.r), f } : { w: h.w, d: h.d, r: h.r, f });
}
// 얼음! 인형가게 기록(nr_bonus.ds, 2026-12-29): {v 규칙 번호, s 판마다 별(0~3) 글자, x 날짜 모르는 옛 숙제 별, h 하루 한 글자 숙제 비트, d {yyyymmdd: 점수} 최근 14일, b {판: 세 글자씩 36진수 걸음 수(첫 칸이 전체 시간)}}. 모양 설명은 static/dollshop-app/save.js.
// 합칠 때 줄지 않음: 별은 큰 쪽, 숙제는 합집합, 점수는 큰 쪽, 시간은 규칙 번호가 새것인 쪽 → 빠른 쪽. build.py MD 와 같은 규칙(tests/test_dollshop.py 가 견줌)
export function cleanDs(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined;
  const O = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), D = O(x.d), B = O(x.b), d = {}, b = {};
  for (const k of Object.keys(D).filter((k) => /^20\d{6}$/.test(k)).sort().slice(-14)) { const v = int(D[k], 0, 9999999); if (v) d[k] = v; }
  for (const k of Object.keys(B)) if (/^([1-9]|[1-3]\d|40)$/.test(k) && typeof B[k] === "string" && B[k].length % 3 === 0 && /^[0-9a-z]{6,120}$/.test(B[k]) && B[k] >= "01o") b[k] = B[k];
  const s = typeof x.s === "string" && /^[0-3]{1,40}$/.test(x.s) ? x.s : "", h = typeof x.h === "string" && /^[0-7]{1,1500}$/.test(x.h) ? x.h : "", n = int(x.x, 0, 200);
  return s || h || n || Object.keys(d).length || Object.keys(b).length ? { v: int(x.v, 1, 999), s, x: n, h, d, b } : undefined;
}
export function mergeDs(a, b) {
  a = cleanDs(a); b = cleanDs(b); if (!a) return b; if (!b) return a;
  const zip = (p, q, f) => Array.from({ length: Math.max(p.length, q.length) }, (_, i) => f(+(p[i] || 0), +(q[i] || 0))).join("");
  const d = { ...a.d }; for (const k in b.d) d[k] = Math.max(d[k] || 0, b.d[k]);
  const R = a.v === b.v ? { ...a.b } : a.v > b.v ? a.b : b.b; if (a.v === b.v) for (const k in b.b) if (!R[k] || b.b[k] < R[k]) R[k] = b.b[k];   // 36진수 세 글자씩이라 글자 순서 = 시간 순서
  return cleanDs({ v: Math.max(a.v, b.v), s: zip(a.s, b.s, Math.max), x: Math.max(a.x, b.x), h: zip(a.h, b.h, (p, q) => p | q), d, b: R });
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
    ssn: d.ssn === 0 || d.ssn === 1 ? d.ssn : undefined,   // 계절 옷(기본 모습이 계절마다 바뀜): 0 = 끔, 1 = 껐다가 다시 켬, 없으면 켜짐
    mis: d.mis && typeof d.mis === "object" && /^\d{4}-\d{2}-\d{2}$/.test(d.mis.d || "") ? {
      d: d.mis.d, p: flags(d.mis.p, /^[a-z0-9]{1,12}$/), v: d.mis.v ? 1 : 0, r: d.mis.r ? 1 : 0, u: d.mis.u ? 1 : undefined,
      // 12/24 매일 바뀌는 미션: 판 수(c), 에잇섬 3등 안(t), 받은 미션 id(i1~i3·p·q·v·r·g<게임>). 이 규칙에서 빠지면 서버에서 불러올 때 같은 미션 코인을 또 받는다
      c: Object.fromEntries(Object.entries(d.mis.c && typeof d.mis.c === "object" ? d.mis.c : {}).filter(([k]) => /^[a-z0-9]{1,12}$/.test(k)).slice(0, 40).map(([k, v]) => [k, Math.max(0, Math.min(99, Math.floor(+v || 0)))])),
      t: flags(d.mis.t, /^[a-z0-9]{1,12}$/, 10), got: flags(d.mis.got, /^(p|q|v|r|u|all|i[1-3]|g[a-z0-9]{1,11})$/),
    } : undefined,
    isle: cleanIsle(d.isle),
    tb: cleanTb(d.tb),
    jb: cleanJb(d.jb),
    bg: cleanBg(d.bg),
    ds: cleanDs(d.ds),
    wk: cleanWk(d.wk),
    fr: Number.isInteger(d.fr) && d.fr >= 0 && d.fr <= 4 ? d.fr : undefined,   // 고른 아바타 테두리(0 = 끔). 받은 단계보다 높으면 순위 화면이 낮춰 그린다
    q: Array.isArray(d.q) ? d.q.filter((x) => SID.test(x)).slice(-30) : undefined,   // 받아 적은 저장들의 이름(put 의 sid). 기기가 보낸 값은 put 에서 버리고 서버 것만 쓴다
  };
  // 칭호는 산 것(t:) 또는 출석 조건 무료 칭호(개근상 30일)만
  const avs = Object.keys(out.own).filter((k) => k.startsWith("a:")).length;
  if (out.title && !out.own["t:" + out.title] && !(out.title === "regular" && out.days >= 30) && !(out.title === "collector" && avs >= 30)) out.title = undefined;
  if (out.nc && !out.own["n:" + out.nc]) out.nc = undefined; // 별명 색은 산 것만(순위에 보이니까)
  if (out.tb && out.tb.o && JSON.stringify(out).length > 16000) delete out.tb.o;   // 자리가 모자라면 8일판 사본부터 뺀다
  if (out.tb && JSON.stringify(out).length > 16000) delete out.tb;   // 텃밭 사본 때문에 프로필 전체 저장이 거절되지 않게(텃밭 사본만 뺌)
  if (out.ds && JSON.stringify(out).length > 16000) for (const k in out.ds.b) out.ds.b[k] = out.ds.b[k].slice(0, 6);   // 인형가게는 사탕마다 견주는 시간만 줄이고 별과 최고 시간은 지킨다
  if (out.jb && JSON.stringify(out).length > 16000) delete out.jb;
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
// ── 사본·휴지통 ──
export async function ensureKeep(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS phist (h TEXT NOT NULL, day TEXT NOT NULL, why TEXT NOT NULL DEFAULT 'day', nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY (h, day, why))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ptrash (h TEXT PRIMARY KEY, day TEXT NOT NULL, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL)"),
  ]);
}
// 고쳐 쓰기 직전 모습 한 벌(같은 날·같은 까닭은 처음 것만). why: day 날마다 · adm… 관리자가 고치기 전
export const snapStmt = (db, h, day, why = "day") => db.prepare("INSERT INTO phist (h, day, why, nick, data, rev) SELECT h, ?, ?, nick, data, rev FROM profiles WHERE h = ? ON CONFLICT DO NOTHING").bind(day, why, h);
const back = (day, n) => new Date(Date.parse(day + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
// 가끔(요청 50번에 1번쯤) 도는 정리: 기한 지난 사본·휴지통·오래 안 쓴 프로필. 안 쓴 프로필도 바로 지우지 않고 휴지통을 거친다
export async function sweep(db, day) {
  await db.batch([
    db.prepare("DELETE FROM ptries WHERE day < ?").bind(day),
    db.prepare("DELETE FROM phist WHERE day < ?").bind(back(day, KEEP_HIST)),
    db.prepare("INSERT INTO ptrash (h, day, nick, data, rev) SELECT h, ?, nick, data, rev FROM profiles WHERE updated < ? AND (updated < ? OR COALESCE(json_extract(data, '$.isle.xp'), 0) = 0) ON CONFLICT(h) DO NOTHING").bind(day, back(day, KEEP_IDLE), back(day, KEEP_IDLE_ISLE)),
    db.prepare("DELETE FROM profiles WHERE h IN (SELECT h FROM ptrash WHERE data != '')"),
  ]);
  // 30일 지난 휴지통: 내용은 완전히 지우고 해시만 남긴다(다른 기기가 일부러 지운 프로필을 되살리지 않게)
  const { results } = await db.prepare("SELECT h FROM ptrash WHERE data != '' AND day < ? LIMIT 50").bind(back(day, KEEP_DEL)).all();
  for (const r of results || []) {
    for (const q of ["DELETE FROM phist WHERE h = ?", "DELETE FROM sky_saves WHERE h = ?", "DELETE FROM pgame WHERE h = ?"]) { try { await db.prepare(q).bind(r.h).run(); } catch { /* 표 없음 */ } }
    await db.prepare("UPDATE ptrash SET nick = '', data = '' WHERE h = ?").bind(r.h).run();
  }
}
// ── 쿠키: 사파리는 7일 동안 안 온 사이트의 localStorage 를 지우지만 서버가 준 쿠키는 남긴다. 스크립트는 못 읽고(HttpOnly) 이 주소로만 온다
const CK = "; Path=/api/profile; HttpOnly; Secure; SameSite=Strict; Max-Age=";
const ckOf = (req, k) => { const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + k + "=([^;]*)")); if (!m) return null; try { return decodeURIComponent(m[1]); } catch { return null; } };
const withCk = (res, set) => { for (const [k, v] of Object.entries(set)) res.headers.append("set-cookie", k + "=" + (v == null ? "" : encodeURIComponent(v)) + CK + (v == null ? 0 : 34560000)); return res; };
const dash = (c) => c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8);
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ptries (h TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL)"),
  ]);
  await ensureKeep(db);
  // 색인(12/29 BK '인원이 폭발적으로 늘어나도?'): 별명 확인과 정리가 표를 처음부터 끝까지 훑던 것. 10만 명에서 별명 확인 84ms → 0.1ms, 정리 208ms → 0.3ms. 못 만들어도 저장은 그대로 됨
  try {
    await db.batch([
      db.prepare("CREATE INDEX IF NOT EXISTS profiles_name ON profiles(lower(substr(nick, instr(nick, ' ') + 1)))"),
      db.prepare("CREATE INDEX IF NOT EXISTS profiles_upd ON profiles(updated)"),
      db.prepare("CREATE INDEX IF NOT EXISTS phist_day ON phist(day)"),
      db.prepare("CREATE INDEX IF NOT EXISTS ptries_day ON ptries(day)"),
    ]);
  } catch { /* 색인은 빠르게 하는 것일 뿐 */ }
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

const guestOf = (req) => { try { return cleanIsle(JSON.parse(ckOf(req, "nrg") || "null")); } catch { return undefined; } };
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
  if (!["new", "get", "put", "del", "tester", "nick", "undel", "heal", "ck", "guest", "bye"].includes(a)) return json({ error: "bad" }, 400);
  if (a === "bye") return withCk(json({ ok: true }), { nrk: null, nrg: null });
  if (a === "guest") { const i = cleanIsle(b.isle); return i && i.xp > 0 ? withCk(json({ ok: true }), { nrg: JSON.stringify(mergeIsle(guestOf(request), i)) }) : json({ ok: false }); }
  const today = kst();
  if (a === "ck") {
    const c = normCode(ckOf(request, "nrk")), g = guestOf(request);
    if (c && (await hit(env, ip, "ck"))) {
      const h = await sha(`${c}|${salt}`), r = await env.DB.prepare("SELECT nick, data, rev FROM profiles WHERE h = ?").bind(h).first();
      if (r) return withCk(json({ code: dash(c), nick: r.nick, data: JSON.parse(r.data), rev: r.rev }), { nrk: c });
    }
    return json(g ? { isle: g } : {});
  }
  if (a !== "put" && a !== "heal" && !(await hit(env, ip, "bad", 0))) return json({ error: "limit", msg: "틀린 코드를 너무 많이 넣었어요. 내일 다시 해 주세요." }, 429);
  if (a !== "put" && !(await hit(env, ip, a))) return json({ error: "limit", msg: "오늘 요청이 너무 많아요. 기록은 이 기기에 그대로 있으니 내일 다시 해 주세요." }, 429);
  if (a === "nick") {
    if (!profileNickOk(b.nick)) return json({ ok: false, taken: false });
    const c = normCode(b.code), me = c ? await sha(`${c}|${salt}`) : "";
    const t = await taken(env.DB, b.nick, me);
    return json({ ok: !t, taken: t });
  }
  if (a === "new") {
    if (!profileNickOk(b.nick)) return json({ error: "nick" }, 400);
    // 브라우저 저장이 지워진 사람이 새 별명을 만들면 옛 기록과 끊어지던 것(12/25): 쿠키부터 본다
    const oc = normCode(ckOf(request, "nrk"));
    if (oc) {
      const r = await env.DB.prepare("SELECT nick, data, rev FROM profiles WHERE h = ?").bind(await sha(`${oc}|${salt}`)).first();
      if (r) return b.v === 2 ? withCk(json({ have: true, code: dash(oc), nick: r.nick, data: JSON.parse(r.data), rev: r.rev }), { nrk: oc })
        : json({ error: "have", msg: "이 브라우저에 저장된 프로필이 있어요. 프로필 페이지를 새로 열면 되살아나요." }, 409);
    }
    if (await taken(env.DB, b.nick, "")) return json(TAKEN, 409);
    const data = clean(b.data); if (!data) return json({ error: "bad" }, 400);
    const g = guestOf(request), was = JSON.stringify(data.isle); if (g) data.isle = mergeIsle(g, data.isle);
    for (let i = 0; i < 3; i++) {
      const code = newCode(), h = await sha(`${code}|${salt}`);
      const r = await env.DB.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, ?, 1, ?) ON CONFLICT(h) DO NOTHING").bind(h, b.nick, JSON.stringify(data), today).run();
      if (r.meta && r.meta.changes) {
        try { await sweep(env.DB, today); } catch { /* 정리 실패가 새 프로필을 막지 않음 */ }
        return withCk(json({ code: dash(code), rev: 1, ...(JSON.stringify(data.isle) !== was ? { data, nick: b.nick } : {}) }), { nrk: code, nrg: null });
      }
    }
    return json({ error: "retry" }, 500);
  }
  const code = normCode(b.code);
  const h = code && (await sha(`${code}|${salt}`));
  const row = h && (await env.DB.prepare("SELECT nick, data, rev, updated FROM profiles WHERE h = ?").bind(h).first());
  if (!row) {
    const tr = h && (await env.DB.prepare("SELECT * FROM ptrash WHERE h = ?").bind(h).first());
    if (tr && tr.data) {
      if (a === "undel") {
        const d = JSON.parse(tr.data);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT(h) DO NOTHING").bind(h, tr.nick, tr.data, tr.rev + 1, today),
          env.DB.prepare("DELETE FROM ptrash WHERE h = ?").bind(h),
          snapStmt(env.DB, h, today),
        ]);
        return withCk(json({ nick: tr.nick, data: d, rev: tr.rev + 1 }), { nrk: code, nrg: null });
      }
      let lv = null; try { lv = JSON.parse(tr.data).isle?.lv || null; } catch { /* 없음 */ }
      return json({ error: "deleted", back: { nick: tr.nick, day: tr.day, lv }, msg: `${tr.day}에 지운 프로필이에요. 30일 안에는 되살릴 수 있어요.` }, 410);
    }
    if (tr && tr.rev === -1) return json({ error: "moved", to: tr.nick, msg: "복구 코드가 새로 나와서 이 코드는 더 쓸 수 없어요. 새로 받은 코드를 넣어 주세요." }, 410);
    if (tr) return json({ error: "deleted", msg: "지운 지 30일이 지나 완전히 사라진 프로필이에요." }, 410);
    if (a === "heal") { // 서버에 줄이 없어진 사고: 기기에 남은 코드와 기록으로 같은 프로필을 다시 세운다
      if (!h || !profileNickOk(b.nick)) return json({ error: "nick" }, 400);
      const data = clean(b.data); if (!data) return json({ error: "bad" }, 400);
      let nick = b.nick;
      for (let i = 0; i < 5 && (await taken(env.DB, nick, h)); i++) nick = b.nick.slice(0, b.nick.indexOf(" ") + 9) + String(10 + Math.floor(Math.random() * 90));
      await env.DB.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, ?, 1, ?) ON CONFLICT(h) DO NOTHING").bind(h, nick, JSON.stringify(data), today).run();
      return withCk(json({ healed: true, nick, data, rev: 1 }), { nrk: code, nrg: null });
    }
    if (a !== "put") await hit(env, ip, "bad");   // 저장은 이 기기가 전에 받은 코드라 "틀린 코드"로 세지 않는다(서버 사고 때 같은 IP 사람들이 막히지 않게)
    return json({ error: "nocode", msg: "그런 복구 코드가 없어요. 다시 확인해 주세요." }, 404);
  }
  if (a === "undel" || a === "heal") return withCk(json({ nick: row.nick, data: JSON.parse(row.data), rev: row.rev }), { nrk: code });
  if (a === "get") {
    if (row.updated < back(today, 30)) try { await snapStmt(env.DB, h, today).run(); } catch { /* 사본을 못 남겨도 불러오기는 한다 */ }   // updated 를 오늘로 바꾸면 첫 저장 때 사본을 건너뛰므로 먼저 한 벌
    if (row.updated < back(today, 30)) await env.DB.prepare("UPDATE profiles SET updated = ? WHERE h = ?").bind(today, h).run(); // 바뀐 게 없어 저장을 안 해도 '쓰는 프로필'로 남게
    return withCk(json({ nick: row.nick, data: JSON.parse(row.data), rev: row.rev, id: h.slice(0, 16) }), { nrk: code });
  }
  if (a === "tester") { // 테스터 전용 체험판 입장 확인(관리자 페이지에서 테스터로 지정한 프로필만)
    try { const t = await env.DB.prepare("SELECT 1 AS ok FROM testers WHERE h = ?").bind(h).first(); return json({ tester: !!t }); } catch { return json({ tester: false }); }
  }
  if (a === "del") { // 바로 없애지 않고 30일 휴지통(ptrash)으로. 순위에 보이는 7일 기록은 바로 지운다. 나머지(하늘 저장·판 수)는 sweep 이 30일 뒤 같이 지움
    await env.DB.batch([
      env.DB.prepare("INSERT INTO ptrash (h, day, nick, data, rev) SELECT h, ?, nick, data, rev FROM profiles WHERE h = ? ON CONFLICT(h) DO UPDATE SET day = excluded.day, nick = excluded.nick, data = excluded.data, rev = excluded.rev").bind(today, h),
      env.DB.prepare("DELETE FROM profiles WHERE h = ?").bind(h),
    ]);
    try { await env.DB.prepare("DELETE FROM pscores WHERE h = ?").bind(h).run(); } catch { /* 표 없음 */ }
    return withCk(json({ ok: true, days: KEEP_DEL }), { nrk: null, nrg: null });
  }
  // put
  if (!profileNickOk(b.nick)) return json({ error: "nick" }, 400);
  const data = clean(b.data); if (!data) return json({ error: "bad" }, 400);
  const old = JSON.parse(row.data || "{}"); delete data.q; if (old.q) data.q = old.q;
  { if (old.isle || data.isle) data.isle = mergeIsle(old.isle, data.isle); if (old.tb || data.tb) data.tb = mergeTb(old.tb, data.tb); if (old.bg || data.bg) data.bg = mergeBg(old.bg, data.bg); if (old.ds || data.ds) data.ds = mergeDs(old.ds, data.ds); if (old.wk || data.wk) data.wk = mergeWk(old.wk, data.wk); if (old.jb || data.jb) data.jb = mergeJb(old.jb, data.jb); }   // 에잇섬 기록은 옛 기기가 덮어써도 줄지 않음(큰 쪽)
  if (!(await hit(env, h, "putp"))) return json({ error: "limit", msg: "오늘 저장을 너무 많이 했어요. 기록은 이 기기에 그대로 있어요." }, 429);
  // 쿠키는 보내온 것과 다를 때만 새로 준다: 늦게 도착한 저장의 답이 그새 지운 쿠키(bye)를 되살려 다음 사람에게 앞사람 기록이 뜨던 것(12/25)
  const CKS = { ...(normCode(ckOf(request, "nrk")) === code ? {} : { nrk: code }), ...(ckOf(request, "nrg") ? { nrg: null } : {}) };
  // 그 사이 다른 기기가 저장했으면(rev 가 다르면) 아무것도 쓰지 않는 UPDATE. 쓰기 직전 모습은 그날 첫 한 벌을 phist 에
  const write = async (nick, d) => {
    if (row.updated !== today) { try { await snapStmt(env.DB, h, today).run(); } catch { /* 사본을 못 남겨도 저장은 한다 */ } }
    const { meta } = await env.DB.prepare("UPDATE profiles SET nick = ?, data = ?, rev = ?, updated = ? WHERE h = ? AND rev = ?").bind(nick, JSON.stringify(d), row.rev + 1, today, h, row.rev).run();
    return !meta || meta.changes !== 0;
  };
  const fresh = async () => { const r = (await env.DB.prepare("SELECT nick, data, rev FROM profiles WHERE h = ?").bind(h).first()) || row; return json({ error: "old", nick: r.nick, data: JSON.parse(r.data), rev: r.rev }, 409); };
  if ((+b.rev || 0) !== row.rev) { // 기기 쪽이 더 높으면 서버가 옛 백업으로 되돌려진 것(12/25): 그때도 덮지 않고 돌려줘서 합치게 한다. 낮으면 다른 기기가 먼저 저장함 → 최신 걸 돌려준다. 단 에잇섬 기록은 합친 것을 지금 바로 서버에도 남긴다(기기가 다시 못 올려도 안 잃게)
    const sd = JSON.parse(row.data);
    // 기기 쪽이 높을 때는 쓰지 않는다: 여기서 rev 를 올려 돌려주면 기기가 '되돌려진 서버'인 줄 몰라 옛 기준으로 합친다(5차 검수)
    if ((+b.rev || 0) < row.rev && data.isle && JSON.stringify(data.isle) !== JSON.stringify(sd.isle)) { const d2 = { ...sd, isle: data.isle }; if (!(await write(row.nick, d2))) return fresh(); return withCk(json({ error: "old", nick: row.nick, data: d2, rev: row.rev + 1 }, 409), CKS); }
    return withCk(json({ error: "old", nick: row.nick, data: sd, rev: row.rev }, 409), CKS);
  }
  // 바뀐 게 없으면 쓰지 않는다(D1 쓰기 절약, 2026-11-14)
  if (b.nick === row.nick && JSON.stringify(data) === row.data && row.updated === today) return withCk(json({ rev: row.rev }), CKS);
  const rev = row.rev + 1;
  if (SID.test(b.sid || "")) data.q = [...(old.q || []), b.sid].slice(-30);
  if (nameKey(b.nick) !== nameKey(row.nick) && (await taken(env.DB, b.nick, h))) {
    // 다른 사람이 쓰는 이름으로 바꾸려 함 → 기록(data)은 저장하고 별명은 옛 것 그대로, 기기가 옛 별명으로 돌아가게 409
    if (!(await write(row.nick, data))) return fresh();
    return withCk(json({ error: "old", taken: true, msg: TAKEN.msg, nick: row.nick, data, rev }, 409), CKS);
  }
  if (!(await write(b.nick, data))) return fresh();
  if (Math.random() < 0.02) { try { await sweep(env.DB, today); } catch { /* 정리 실패는 무시 */ } }
  if (b.nick !== row.nick) { try { await env.DB.prepare("UPDATE testers SET nick = ? WHERE h = ?").bind(b.nick, h).run(); } catch { /* testers 표 없음 = 테스터 없음 */ } }
  return withCk(json({ rev }), CKS);
}

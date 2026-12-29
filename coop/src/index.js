// 네온 레이드 협동 방 (2~4명) + 에잇섬 같이 하기 방 (c=isle, 2~8명, BK 12/13). 서버는 메시지만 전달하고 게임 계산은 방장 브라우저가 한다.
// 사이트(Pages Function /api/coop)가 바인딩으로 이 Durable Object 에 웹소켓을 넘긴다. Worker 주소는 공개하지 않음(workers_dev=false).
// 방 1개 = DO 1개(방 코드 이름). 웹소켓 휴면 API 를 써서 조용할 땐 비용이 거의 안 든다.
const MAX = 4, MAX_ISLE = 8, MSG_MAX = 6000;
// 방 인원 상한: 방을 처음 연 사람(방장)이 에잇섬(c=isle)이면 8명, 아니면 4명.
const capOf = (firstCls) => (firstCls === "isle" ? MAX_ISLE : MAX);
// 에잇섬 서버 1~5 (BK 12/15): 방 코드 첫 글자가 서버 번호(1~5). 서버마다 사람 상한 SERVER_CAP.
// 목록은 방 DO 하나를 'isle-dir' 이름으로 써서 모음(새 클래스·이전 없이). 방 DO 는 사람이 들고 날 때·시작할 때만 알리고, 1분마다 살아 있다고 알림(알람).
// 저장은 방 사람 수·대기 여부가 바뀔 때만(살아 있다는 알림은 메모리만). 150초 넘게 소식 없는 방은 목록에서 뺌.
export const SERVERS = 5, SERVER_CAP = 64, BEAT = 60000, STALE = 150000, DIR = "isle-dir";
export const serverOf = (code) => { const s = +String(code || "")[0]; return s >= 1 && s <= SERVERS ? s : 0; };
// 목록 모으기(가짜 저장소로 시험할 수 있게 따로 뺌). st = ctx.storage (get/put/delete/list)
export class Dir {
  constructor(st, now = () => Date.now()) { this.st = st; this.now = now; this.R = null; }
  async load() {
    if (this.R) return;
    this.R = new Map(); const t = this.now();
    for (const [k, v] of await this.st.list({ prefix: "r:" })) this.R.set(k.slice(2), { ...v, t });   // 다시 깨어난 뒤엔 한 번 더 기다려 줌
  }
  prune() { const t = this.now(), gone = []; for (const [c, e] of this.R) if (t - e.t > STALE) { this.R.delete(c); gone.push("r:" + c); } if (gone.length) this.st.delete(gone); }
  humans(s, except) { let n = 0; for (const [c, e] of this.R) if (e.s === s && c !== except) n += e.h; return n; }
  // 알림 {code, h, open, join}: join 이면 서버가 꽉 찼는지 먼저 봄
  async report(b) {
    await this.load(); this.prune();
    const code = String(b.code || ""), s = serverOf(code), h = Math.max(0, b.h | 0), o = !!b.open;
    if (!s || !/^[A-Z0-9]{4,6}$/.test(code)) return { ok: false, error: "code" };
    const old = this.R.get(code);
    if (b.join && this.humans(s, code) + h > SERVER_CAP) return { ok: false, error: "server_full" };
    if (!h) { if (old) { this.R.delete(code); await this.st.delete("r:" + code); } return { ok: true }; }
    const e = { s, h, o, t: this.now() }; this.R.set(code, e);
    if (!old || old.h !== h || old.o !== o) await this.st.put("r:" + code, { s, h, o });   // 바뀐 것만 저장
    return { ok: true };
  }
  async servers() {
    await this.load(); this.prune();
    const out = [];
    for (let s = 1; s <= SERVERS; s++) {
      const rooms = [...this.R].filter(([, e]) => e.s === s).map(([code, e]) => ({ code, humans: e.h, open: e.o && e.h < MAX_ISLE })).sort((a, b) => b.open - a.open || b.humans - a.humans).slice(0, 40);
      out.push({ id: s, humans: this.humans(s), cap: SERVER_CAP, rooms });
    }
    return out;
  }
  // 빠른 입장: 그 서버에서 아직 시작 안 한 방 중 8명 아래로 가장 많이 찬 방(없으면 null → 손님이 새 방을 만듦)
  async quick(s) {
    await this.load(); this.prune();
    if (this.humans(s) >= SERVER_CAP) return { code: null, error: "server_full" };
    let best = null; for (const [c, e] of this.R) if (e.s === s && e.o && e.h < MAX_ISLE && (!best || e.h > best.h)) best = { code: c, h: e.h };
    return { code: best ? best.code : null };
  }
  async fetch(req) {
    const u = new URL(req.url), J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8" } });
    if (u.pathname === "/dir/servers") return J(await this.servers());
    if (u.pathname === "/dir/quick") return J(await this.quick(+u.searchParams.get("s") || 0));
    if (u.pathname === "/dir/report" && req.method === "POST") { let b = {}; try { b = await req.json(); } catch { /* 빈 몸 */ } return J(await this.report(b)); }
    return J({ error: "not found" }, 404);
  }
}

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  peers() { return this.ctx.getWebSockets().map((ws) => ({ ws, a: ws.deserializeAttachment() || {} })).filter((p) => p.a.id); }
  hostId() { const l = this.peers().sort((x, y) => x.a.j - y.a.j); return l.length ? l[0].a.id : null; }
  send(ws, o) { try { ws.send(typeof o === "string" ? o : JSON.stringify(o)); } catch { /* 끊긴 연결 */ } }
  cast(o, except) { const s = JSON.stringify(o); for (const p of this.peers()) if (p.ws !== except) this.send(p.ws, s); }

  // 에잇섬 서버 방이면 목록에 알림. 목록 서버가 안 되면 막지 않고 그냥 통과(놀이가 먼저)
  async report(code, h, open, join) {
    if (!serverOf(code) || !this.env || !this.env.ROOM) return { ok: true };
    try { const r = await this.env.ROOM.get(this.env.ROOM.idFromName(DIR)).fetch("https://dir/dir/report", { method: "POST", body: JSON.stringify({ code, h, open, join }) }); return await r.json(); } catch { return { ok: true }; }
  }
  async isleState() { const l = this.peers(), first = l.length ? l.slice().sort((x, y) => x.a.j - y.a.j)[0].a : null; return { l, isle: !!first && first.cls === "isle" && !!first.rc, code: first && first.rc }; }
  async alarm() {   // 1분마다 '아직 있음'(사람이 있는 동안만 다시 맞춤)
    const { l, isle, code } = await this.isleState(); if (!isle || !l.length) return;
    await this.report(code, l.length, !(await this.ctx.storage.get("started")), false);
    await this.ctx.storage.setAlarm(Date.now() + BEAT);
  }

  async fetch(req) {
    if (new URL(req.url).pathname.startsWith("/dir/")) return (this.dir || (this.dir = new Dir(this.ctx.storage))).fetch(req);
    if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    const u = new URL(req.url), list = this.peers();
    const name = String(u.searchParams.get("n") || "").replace(/[<>&"'`]/g, "").trim().slice(0, 16) || "모험가", cls = String(u.searchParams.get("c") || "knight").slice(0, 12);
    const started = (await this.ctx.storage.get("started")) && list.length > 0;
    const first = list.length ? list.slice().sort((x, y) => x.a.j - y.a.j)[0].a.cls : cls;
    if (list.length >= capOf(first)) return new Response(JSON.stringify({ error: "full" }), { status: 409 });
    if (started) return new Response(JSON.stringify({ error: "started" }), { status: 409 });
    if (!list.length) await this.ctx.storage.delete("started");
    const rc = (u.pathname.match(/^\/room\/([A-Z0-9]{4,6})$/) || [])[1] || "", isle = first === "isle" && serverOf(rc);
    if (isle) {   // 서버 사람 상한(방 8명 상한은 위에서)
      const r = await this.report(rc, list.length + 1, true, true);
      if (r && r.ok === false && r.error === "server_full") return new Response(JSON.stringify({ error: "server_full" }), { status: 409 });
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + BEAT);
      if (this.peers().length >= MAX_ISLE || (await this.ctx.storage.get("started"))) { const n = this.peers().length; await this.report(rc, n, n > 0 && !(await this.ctx.storage.get("started")), false); return new Response(JSON.stringify({ error: "full" }), { status: 409 }); }   // 기다리는 사이 다른 사람이 먼저 들어옴(사람 수는 진짜 수로 다시 알림)
    }
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    const id = crypto.randomUUID().slice(0, 8), a = { id, name, cls, j: Date.now() }; if (isle) a.rc = rc;
    this.ctx.acceptWebSocket(server); server.serializeAttachment(a);
    const host = this.hostId();
    this.send(server, { k: "hello", id, host, peers: this.peers().filter((p) => p.ws !== server).map((p) => ({ id: p.a.id, name: p.a.name, cls: p.a.cls })) });
    this.cast({ k: "join", id, name, cls, host }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > MSG_MAX) return;
    const a = ws.deserializeAttachment() || {}; if (!a.id) return;
    let o; try { o = JSON.parse(msg); } catch { return; }
    if (!o || typeof o.k !== "string") return;
    if (o.k === "cls") { a.cls = String(o.c || "knight").slice(0, 12); ws.serializeAttachment(a); }
    if (o.k === "start") { if (this.hostId() !== a.id) return; const was = await this.ctx.storage.get("started"); await this.ctx.storage.put("started", 1); if (a.rc && !was) this.report(a.rc, this.peers().length, false, false); }   // 시작 알림은 기다리지 않음(판 시작이 늦지 않게)
    if (o.k === "open" && (a.rc || a.cls === "isle")) { if (this.hostId() !== a.id) return; if (await this.ctx.storage.get("started")) { await this.ctx.storage.delete("started"); if (a.rc) this.report(a.rc, this.peers().length, true, false); } return; }   // 에잇섬 판 끝 → 방장만 방을 다시 '대기'로(새 사람 들어올 수 있음). 레이드 방은 예전 그대로
    if (o.k === "ping") { this.send(ws, { k: "pong", t: o.t }); return; }
    o.f = a.id;
    if (o.to) { const p = this.peers().find((q) => q.a.id === o.to); if (p) this.send(p.ws, o); return; }
    this.cast(o, ws);
  }

  async webSocketClose(ws) { return this.leave(ws); }
  async webSocketError(ws) { return this.leave(ws); }
  async leave(ws) {
    const a = ws.deserializeAttachment() || {}; ws.serializeAttachment({}); try { ws.close(1000, "bye"); } catch { /* 이미 닫힘 */ }
    if (!a.id) return;
    const host = this.hostId(); this.cast({ k: "leave", id: a.id, host });
    if (!host) await this.ctx.storage.delete("started");
    if (a.rc) { const n = this.peers().length; await this.report(a.rc, n, n > 0 && !(await this.ctx.storage.get("started")), false); if (!this.peers().length) await this.ctx.storage.deleteAlarm(); }
  }
}

export default {
  async fetch(req, env) {
    // 사이트 Function 이 바인딩으로만 부른다. 직접 주소로 와도 방 코드 형식만 맞으면 같은 방(공개 주소는 꺼 둠).
    const u = new URL(req.url), m = u.pathname.match(/^\/room\/([A-Z0-9]{4,6})$/);
    if (!m) return new Response("not found", { status: 404 });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  },
};

// 얼음! 인형가게 로컬 검수용: 빌드한 사이트 + 진짜 서버 함수(playground/functions/api/*.js)를 node:sqlite 로 돌린다. 프로필 저장·순위·시간 확인까지 실제 코드 그대로.
//   PG_SHOW_DOWN=1 PG_NO_STATS=1 python playground/build.py /tmp/site
//   node tools/dollshop/serve_site.mjs /tmp/site 8771
// 시험용 갈래: POST /__off {"off":true} 로 /api/ 를 끊긴 것처럼(503) 만든다. 데이터는 이 서버가 켜져 있는 동안만.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite'; import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ROOT = path.resolve(process.argv[2]), PORT = +process.argv[3] || 8771, API = REPO + '/playground/functions/api/';
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(REPO + '/playground/schema.sql', 'utf8'));
const mk = (sql, args) => ({ bind: (...a) => mk(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
const env = { VOTE_SALT: 'local', DB: { prepare: s => mk(s, []), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
let off = false;
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://localhost:' + PORT), send = (c, h, b) => { s.writeHead(c, h); s.end(b); };
  try {
    const parts = []; for await (const c of q) parts.push(c); const body = Buffer.concat(parts);
    if (u.pathname === '/__off') { off = !!JSON.parse(body).off; return send(200, {}, 'ok'); }
    const m = /^\/api\/([a-z0-9]+)$/.exec(u.pathname);
    if (m) {
      if (off) return send(503, {}, '{}'); if (!fs.existsSync(API + m[1] + '.js')) return send(404, {}, '{}');
      const f = (await import(pathToFileURL(API + m[1] + '.js').href))[q.method === 'POST' ? 'onRequestPost' : 'onRequestGet']; if (!f) return send(405, {}, '{}');
      const r = await f({ request: new Request(u, { method: q.method, headers: { ...q.headers, 'cf-connecting-ip': '127.0.0.1' }, ...(q.method === 'POST' ? { body } : {}) }), env, waitUntil() {}, params: {} });
      return send(r.status, { 'content-type': r.headers.get('content-type') || 'application/json' }, Buffer.from(await r.arrayBuffer()));
    }
    let p = path.join(ROOT, decodeURIComponent(u.pathname)); if (!p.startsWith(ROOT)) return send(403, {}, '');
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p += '/index.html'; else if (!path.extname(p)) p += '.html'; if (!fs.existsSync(p)) return send(404, {}, '');
    send(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }, fs.readFileSync(p));
  } catch (e) { console.error(u.pathname, e.message); send(500, {}, '{}'); }
}).listen(PORT, '127.0.0.1');

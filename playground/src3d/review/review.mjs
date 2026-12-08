// 3D 모델 검토기 — 블렌더 없이 게임과 같은 카메라·조명·크기로 모델을 보고 그림을 뽑는다.
// 준비: cd playground/src3d && npm install   (three)
// 쓰기 (playground/src3d 에서):
//   node review/review.mjs serve                         → 브라우저에서 http://localhost:8790/review/ 열기(조정 저장 가능)
//   node review/review.mjs shot  <모델…> [--out a.png]   → 게임 화면 크기 그림 한 장(여러 모델이면 나란히)
//   node review/review.mjs sheet <모델> [--out a.png]    → 8방향 × 모든 동작 한 장
//   node review/review.mjs info  <모델…>                 → 면·점·그림 크기·동작 목록(JSON)
// 모델 = .glb 파일 또는 폴더(Meshy 모양: rig.glb/model.glb + 동작 파일들 idle.glb, run.glb…).
// 선택: --dir 0~7|all(2=앞) --anim 이름|all|- --t .3[,.6] --size pc|phone --cam mid|near|far --zoom 2 --label 이름(모델마다)
//       --adj 조정.json|none(모델마다; 없으면 review/adjust/<이름>.json) --noadj(조정 모두 끔) --bg game|grey|none --mat raw(게임 재질·테두리 끔) --cols n --hd(2배 선명) --free(자유 보기 그림)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const ALLOW = [ROOT, '/mnt/project-files'];
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };

const [cmd = 'help', ...rest] = process.argv.slice(2);
const pos = [], opt = {}, multi = { label: [], adj: [] };
for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (a.startsWith('--')) { const k = a.slice(2), nx = rest[i + 1]; const v = nx == null || nx.startsWith('--') ? true : (i++, nx); if (k in multi) multi[k].push(v); else opt[k] = v; } else pos.push(a); }
if (cmd === 'help' || (cmd !== 'serve' && !pos.length)) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); process.exit(0); }
/* 명령줄 경로(지금 폴더 기준) → 절대 경로. 그 폴더도 읽기 허용 */
const absM = pos.map(p => { const a = path.resolve(p); if (!ALLOW.some(r => a.startsWith(r))) ALLOW.push(fs.statSync(a).isDirectory() ? a : path.dirname(a)); return a; });
const inAllow = p => ALLOW.some(r => p === r || p.startsWith(r + path.sep));
const fsPath = p => path.resolve(ROOT, p);

const srv = http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), bad = (c, t) => { s.writeHead(c, { 'content-type': 'text/plain; charset=utf-8' }); s.end(t); };
  if (u.pathname === '/ls') { const d = fsPath(u.searchParams.get('p') || ''); if (!inAllow(d) || !fs.existsSync(d) || !fs.statSync(d).isDirectory()) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ error: '폴더 없음: ' + d })); }
    s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ dir: d, files: fs.readdirSync(d).map(n => ({ name: n, size: fs.statSync(path.join(d, n)).size })) })); }
  if (u.pathname === '/adjust' && q.method === 'POST') { const k = (u.searchParams.get('k') || '').replace(/[^\w가-힣.-]/g, ''); if (!k) return bad(400, '이름 없음'); let b = ''; q.on('data', c => b += c); q.on('end', () => {
    try { JSON.parse(b); } catch (e) { return bad(400, 'JSON 아님'); } fs.mkdirSync(path.join(HERE, 'adjust'), { recursive: true }); fs.writeFileSync(path.join(HERE, 'adjust', k + '.json'), b); bad(200, 'ok'); }); return; }
  let p = u.pathname === '/f' ? fsPath(u.searchParams.get('p') || '') : path.join(ROOT, decodeURIComponent(u.pathname));
  if (u.pathname.endsWith('/')) p = path.join(p, 'index.html');
  if (!fs.existsSync(p) && p.startsWith(path.join(HERE, 'adjust') + path.sep)) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end('{}'); } /* 조정 파일 없으면 빈 조정 */
  if (!inAllow(p) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return bad(404, '없음');
  s.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'content-length': fs.statSync(p).size }); fs.createReadStream(p).pipe(s);
});
const port = cmd === 'serve' ? +(opt.port || 8790) : 0;
await new Promise(ok => srv.listen(port, ok));
const base = `http://localhost:${srv.address().port}/review/`;
if (cmd === 'serve') { console.log('검토기:', base + (absM.length ? '?' + absM.map(m => 'm=' + encodeURIComponent(m)).join('&') : '')); console.log('끄기: Ctrl+C'); }
else {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const qs = new URLSearchParams(); absM.forEach(m => qs.append('m', m)); multi.label.forEach(l => qs.append('l', l)); multi.adj.forEach(a => qs.append('a', a === 'none' ? 'none' : path.resolve(a)));
  multi.adj.filter(a => a !== 'none').forEach(a => { const d = path.dirname(path.resolve(a)); if (!inAllow(d)) ALLOW.push(d); });
  if (cmd === 'sheet') { qs.set('dir', opt.dir || 'all'); qs.set('anim', opt.anim || 'all'); qs.set('cols', opt.cols || 8); }
  for (const k of ['dir', 'anim', 't', 'size', 'cam', 'zoom', 'bg', 'mat', 'cols', 'w', 'h']) if (opt[k] != null && !(cmd === 'sheet' && ['dir', 'anim', 'cols'].includes(k))) qs.set(k, opt[k]);
  if (opt.noadj) qs.set('noadj', '1'); if (opt.free) qs.set('view', 'free'); qs.set('bare', '1');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: opt.hd ? 2 : 1 });
  pg.on('pageerror', e => console.error('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.error('CON', m.text()); });
  await pg.goto(base + '?' + qs); await pg.waitForFunction('window.DONE', null, { timeout: 180000 });
  const err = await pg.evaluate(() => window.ERR); if (err) { console.error('오류:', err); process.exitCode = 1; }
  else if (cmd === 'info') console.log(JSON.stringify(await pg.evaluate(() => window.STATS), null, 1));
  else {
    const out = path.resolve(opt.out || `review-${Date.now()}.png`); fs.mkdirSync(path.dirname(out), { recursive: true });
    if (opt.free) { await pg.waitForTimeout(800); await pg.locator('#free').screenshot({ path: out }); } else await pg.locator('#sheet').screenshot({ path: out });
    console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + 'KB', '·', await pg.evaluate(() => document.getElementById('msg').textContent));
  }
  await b.close(); srv.close();
}

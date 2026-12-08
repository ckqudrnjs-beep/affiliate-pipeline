// 사용: cd playground/src3d && npm install && node chars/fetch.mjs && node sky/fetch.mjs && node sky/render.mjs [항목…] [--png]
// 결과: ../static/img/sky/*.webp + props.json/npc.json (아틀라스 위치)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..'), OUT = path.resolve(ROOT, '../static/img/sky');
const args = process.argv.slice(2), png = args.includes('--png'), hi = args.includes('--hi'), /* --hi: 날리기 큰 장면용 2배 적 그림 → static/img/sky/hi/<적>.webp */ list = args.filter(a => !a.startsWith('--'));
const HEROK = ['warden', 'drifter', 'windcaller', 'trapper', 'ringer'];
const HIMOB = ['fluff', 'seed', 'keeper', 'mudfluff', 'bogpod', 'rustfluff', 'boltpod', 'scarecrow', 'cogkeeper', 'saltfluff', 'barnpod', 'crab', 'shellsnail', 'barnkeeper', 'mossfluff', 'thornpod', 'rootling', 'rootkeeper', 'stormfluff', 'sparkpod', 'stormling', 'stormkeeper', 'dustfluff', 'stonepod', 'stoneguard', 'stonekeeper', 'galefluff', 'galepod', 'galeling', 'galekeeper']; /* 날릴 수 있는 적(보스·나는 적 빼고) */
const items = list.length ? list : hi ? HIMOB : [...HEROK, 'heads', 'fluff', 'fluffking', 'seed', 'bird', 'keeper', 'mudfluff', 'bogpod', 'heronling', 'heron', 'rustfluff', 'boltpod', 'rustcrow', 'scarecrow', 'cogkeeper', 'creaker', 'saltfluff', 'barnpod', 'gull', 'crab', 'shellsnail', 'sailray', 'barnkeeper', 'rustship', 'mossfluff', 'thornpod', 'mothbird', 'rootling', 'rootkeeper', 'oldtree', 'stormfluff', 'sparkpod', 'stormbird', 'stormling', 'stormkeeper', 'whale', 'dustfluff', 'stonepod', 'ashbird', 'stoneguard', 'stonekeeper', 'gatekeeper', 'galefluff', 'galepod', 'galebird', 'galeling', 'galekeeper', 'windlord', 'npc', 'props', 'icons'];
const ICONS = ['spear', 'spear2', 'staff', 'staff2', 'sword', 'sword2', 'dagger', 'xbow', 'xbow2', 'trapbox', 'hammer', 'hammer2', 'gong', 'shield', 'shield2', 'bell', 'feather', 'hood', 'helm', 'hat', 'armor0', 'armor1', 'armor2', 'inner', 'legs0', 'legs1', 'legs2', 'cloak', 'cloak2', 'gloves', 'belt', 'boots0', 'boots', 'amulet', 'amulet2', 'ear', 'ring', 'ring2', 'sail', 'sail2', 'sail3', 'pot', 'wpot', 'hone', 'glue', 'bhone', 'bglue', 'pure', 'look', 'plank'];
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage(); pg.on('pageerror', e => console.error('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.error('CON', m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/sky/render.html`); await pg.waitForFunction('window.READY', null, { timeout: 60000 });
if (process.env.MPAD) await pg.evaluate(v => { window.MPAD = v; }, +process.env.MPAD); /* r33 */
fs.mkdirSync(OUT, { recursive: true });
for (const it of items) {
  let url;
  if (it === 'props') { const r = await pg.evaluate(() => window.renderProps()); url = r.url; fs.writeFileSync(path.join(OUT, 'props.json'), JSON.stringify(r.meta)); }
  else if (it === 'icons') { const r = await pg.evaluate(k => window.renderIcons(k), ICONS); url = r.url; fs.writeFileSync(path.join(OUT, 'icons.json'), JSON.stringify(r.meta)); }
  else if (it === 'items') { const r = await pg.evaluate(k => window.renderItemIcons(k), JSON.parse(fs.readFileSync(path.join(HERE, 'items.json'), 'utf8'))); url = r.url; fs.writeFileSync(path.join(OUT, 'items.json'), JSON.stringify(r.meta)); }
  else if (it === 'npc') { const r = await pg.evaluate(() => window.renderNPCs()); url = r.url; fs.writeFileSync(path.join(OUT, 'npc.json'), JSON.stringify(r.keys)); }
  else if (it.startsWith('ci_')) { const [k, fr, frac, yaw] = it.slice(3).split(':'); url = await pg.evaluate(([k, o]) => window.renderPortrait(k, o), [k, { fr: fr || undefined, frac: frac ? +frac : undefined, yaw: yaw ? +yaw : undefined }]); const webp = await pg.evaluate(async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', .9); }, url); const f = path.join(OUT, 'ci_' + k + '.webp'); fs.writeFileSync(f, Buffer.from(webp.split(',')[1], 'base64')); console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + 'KB'); continue; } /* r33 초상: ci_<key>[:프레임:허리비율:돌림] */
  else if (it === 'heads') url = await pg.evaluate(k => window.renderHeads(k), HEROK);
  else if (HEROK.includes(it)) url = await pg.evaluate(k => window.renderHero(k), it);
  else if (hi) url = await pg.evaluate(k => window.renderMobHi(k), it);
  else url = await pg.evaluate(k => window.renderMob(k), it);
  if (png) { const f = path.join(HERE, 'sheet-' + it + '.png'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log('png', f); continue; }
  const webp = await pg.evaluate(async ([u, q]) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', q); }, [url, hi ? .8 : .84]);
  const f = path.join(OUT, (hi ? 'hi/' : '') + it + '.webp'); if (hi) fs.mkdirSync(path.join(OUT, 'hi'), { recursive: true }); fs.writeFileSync(f, Buffer.from(webp.split(',')[1], 'base64')); console.log(it, (fs.statSync(f).size / 1024).toFixed(0) + 'KB');
}
await b.close(); srv.close();

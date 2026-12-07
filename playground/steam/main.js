// 끊어진 하늘 데스크톱 껍데기 (시제품, 2026-12-07). 의존성은 아직 설치하지 않음.
// 실행: npm run web (build.py 결과물을 ./web 에) → npm i → npm start
// 게임은 '/js/sky.js' 처럼 절대 경로를 쓰므로 file:// 대신 app:// 규약으로 내보낸다.
const { app, BrowserWindow, protocol, net, ipcMain } = require('electron');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');

const WEB = process.env.SKY_WEB || path.join(__dirname, 'web');      // build.py 결과물
const APP_ID = Number(process.env.SKY_APPID || 480);                // 480 = Valve 시험용 Spacewar. 진짜 AppID 는 등록 뒤
const LANG = process.argv.includes('--lang=en') ? 'en' : 'ko';
const SAVE_KEY = /^sky_(warden|drifter|windcaller|trapper|ringer)$/; // 직업별 저장만 클라우드 대상(설정 sky_opt 는 기기별)

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// ---- 스팀 (없거나 스팀이 안 켜져 있어도 게임은 돈다) ----
let steam = null, client = null;
try { steam = require('@pipelab/steamworks.js'); client = steam.init(APP_ID); } catch (e) { console.warn('[steam] off:', e.message); }

// ---- 저장: localStorage 를 파일로도 남겨 Steam Auto-Cloud 가 가져가게 ----
const saveDir = () => path.join(app.getPath('userData'), 'saves');
ipcMain.on('save:all', e => { const o = {}; try { for (const f of fs.readdirSync(saveDir())) if (f.endsWith('.json')) o[f.slice(0, -5)] = fs.readFileSync(path.join(saveDir(), f), 'utf8'); } catch (_) {} e.returnValue = o; });
ipcMain.on('save:put', (_e, k, v) => { if (!SAVE_KEY.test(k)) return; fs.mkdirSync(saveDir(), { recursive: true });
  const f = path.join(saveDir(), k + '.json'); fs.writeFileSync(f + '.tmp', v); fs.renameSync(f + '.tmp', f); }); // 반쯤 쓴 파일 방지
ipcMain.handle('ach', (_e, id) => { try { return !!(client && client.achievement.activate(String(id))); } catch (_) { return false; } });
ipcMain.handle('fs', (e, on) => { const w = BrowserWindow.fromWebContents(e.sender); w.setFullScreen(on == null ? !w.isFullScreen() : !!on); return w.isFullScreen(); });
ipcMain.on('quit', () => app.quit());

// ---- 사이트 API 는 오프라인 대답으로 막는다(게임 쪽 catch 경로를 탄다) ----
const OFF = { skyrank: { list: [] }, skyfb: { ok: false, offline: 1 }, skysave: { ok: false, offline: 1 } };
function api(name) { if (name === 'skyfunnel') return new Response(null, { status: 204 });
  return new Response(JSON.stringify(OFF[name] || { ok: false, offline: 1 }), { status: OFF[name] ? 200 : 503, headers: { 'content-type': 'application/json' } }); }

app.whenReady().then(() => {
  protocol.handle('app', req => { const u = new URL(req.url), p = decodeURIComponent(u.pathname);
    if (p.startsWith('/api/')) return api(p.slice(5).split('/')[0]);
    if (p === '/' || p === '/index.html') return net.fetch(pathToFileURL(path.join(__dirname, 'index.html')).toString());
    const f = path.normalize(path.join(WEB, p));
    if (!f.startsWith(path.normalize(WEB + path.sep))) return new Response('no', { status: 403 }); // 폴더 밖 금지
    return net.fetch(pathToFileURL(f).toString()); });
  const w = new BrowserWindow({ width: 1280, height: 800, fullscreen: true, backgroundColor: '#0b1020', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));                       // 사이트 링크로 새 창 금지
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) e.preventDefault(); });
  w.loadURL('app://sky/index.html?lang=' + LANG);
});
app.on('window-all-closed', () => app.quit());

// 스팀 오버레이: steamworks.js 안내대로 main.js 끝에서 호출(Chromium 플래그를 켬)
if (steam && steam.electronEnableSteamOverlay) try { steam.electronEnableSteamOverlay(); } catch (_) {}

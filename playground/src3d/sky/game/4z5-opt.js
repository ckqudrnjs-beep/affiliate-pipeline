// 설정 창(12/6 스팀 기준 평가 '설정 메뉴·조작·화면 미통과'): 음량 셋(전체·음악·효과음), 화면 크기(UI), 그래픽 품질, 전체 화면, WASD 이동, 키 바꾸기.
// 설정은 이 기기에만 저장(localStorage 'sky_opt'). 휴대폰·PC 같은 창, 한국어·영어 같은 내용.
const OPT_DEF = { vol: 80, mus: 55, sfx: 85, ui: 100, q: 'hi', wasd: 0, keys: {}, mt: 'rec', fps: 0, cam: 'mid' };
const OPT = Object.assign({}, OPT_DEF);
try { Object.assign(OPT, JSON.parse(localStorage.getItem('sky_opt') || '{}')); } catch (e) {}
if (!OPT.camv) { if (OPT.cam === 'near') OPT.cam = 'mid'; OPT.camv = 1; } /* 12/8: 예전 기본 '가까이'로 저장된 설정은 새 기본 '보통'으로 한 번 옮김 */
// 바꿀 수 있는 창 열기 키(기본값). WASD 이동을 켜면 기술 창 기본 키는 S 대신 T.
const OPT_ACT = [['inv', '가방', 'KeyI'], ['char', '캐릭터', 'KeyC'], ['skill', '기술', 'KeyS'], ['map', '지도', 'KeyM'], ['quest', '할 일', 'KeyJ'], ['board', '게시판', 'KeyB'], ['codex', '도감', 'KeyK']];
let OPT_WAIT = null; // 키 바꾸기: 누를 키를 기다리는 동작
function optSave() { try { localStorage.setItem('sky_opt', JSON.stringify(OPT)); } catch (e) {} }
function optKeyOf(act) { const d = OPT_ACT.find(q => q[0] === act); return OPT.keys[act] || (act === 'skill' && OPT.wasd ? 'KeyT' : d[2]); }
const keyName = c => !c ? '-' : c.replace(/^Key/, '').replace(/^Digit/, '').replace('Arrow', '↑').replace('Tab', 'Tab');
// PKEY·KM(6-ui)을 설정대로 다시 채운다. 지도는 Tab 도 그대로.
function optKeys() { if (typeof PKEY === 'undefined') return; for (const k of Object.keys(PKEY)) delete PKEY[k]; for (const [a] of OPT_ACT) PKEY[optKeyOf(a)] = a; PKEY.Tab = 'map';
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) delete KM[k]; if (OPT.wasd) Object.assign(KM, { KeyW: 'u', KeyA: 'l', KeyS: 'd', KeyD: 'r' }); }
// 소리: A.root(전체) ← A.mus(음악·바람 소리) + A.master(효과음)
function optAudio() { if (!A.ctx || !A.root) return; A.root.gain.value = A.muted ? 0 : .56 * OPT.vol / 100; A.mus.gain.value = OPT.mus / 100; A.master.gain.value = OPT.sfx / 100; }
const optUi = () => clamp(OPT.ui / 100, .7, 1.4);
function optApply() { optKeys(); optAudio(); if (typeof panel !== 'undefined' && panel) panel.style.zoom = optUi() === 1 ? '' : String(optUi()); if (typeof layout === 'function' && typeof ov !== 'undefined' && ov && !ov.hidden) layout(); }
function optRow(lab, inner) { return `<div style="display:flex;align-items:center;gap:6px;padding:2px 0;min-width:0"><div style="flex:0 0 74px;font-size:12px;line-height:1.15">${lab}</div><div style="flex:1;display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap">${inner}</div></div>`; }
function optSlider(k, lo, hi) { return `<input type="range" min="${lo}" max="${hi}" step="5" value="${OPT[k]}" data-o="${k}" style="flex:1;min-width:50px;accent-color:#d9a441"><b style="width:34px;text-align:right;font-size:12px">${OPT[k]}%</b>`; }
function optHtml(X) {
  const fs = !!document.fullscreenElement, B = (a, t, on) => `<button class="sk-b${on ? ' p' : ''}" data-a="o:${a}" style="padding:3px 8px;font-size:12px">${t}</button>`;
  return `<div class="sk-bx" style="max-width:560px">${X}<h3>설정</h3><div class="sk-fit" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 10px"><div class="sk-card"><b>소리</b>${optRow('전체 음량', optSlider('vol', 0, 100))}${optRow('음악·바람', optSlider('mus', 0, 100))}${optRow('효과음', optSlider('sfx', 0, 100))}${optRow('음악', B('mt:rec', '녹음 곡', OPT.mt !== 'syn') + B('mt:syn', '만든 곡', OPT.mt === 'syn'))}${optRow('소리', B('mute', A.muted ? '꺼짐 → 켜기' : '켜짐 → 끄기', !A.muted))}</div><div class="sk-card"><b>화면</b>${optRow('글자·버튼 크기', optSlider('ui', 70, 140))}${optRow('그래픽', B('q:hi', '높음', OPT.q === 'hi') + B('q:lo', '낮음(빠름)', OPT.q === 'lo'))}${optRow('전체 화면', B('fs', fs ? '창으로' : '전체 화면', fs))}${optRow('언어', B('lang:ko', '한국어', LANG === 'ko') + B('lang:en', 'English', LANG === 'en'))}${optRow('카메라', B('cam:near', '가까이', OPT.cam === 'near') + B('cam:mid', '보통', OPT.cam !== 'near' && OPT.cam !== 'far') + B('cam:far', '멀리', OPT.cam === 'far'))}${optRow('프레임 보기', B('fps', OPT.fps ? '켜짐' : '꺼짐', OPT.fps))}</div><div class="sk-card" style="grid-column:1/-1;display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>기록</b>${B('exp', '파일로 내보내기', 0)}${B('imp', '파일에서 가져오기', 0)}<span style="font-size:11.5px;color:#8a7458">${OPT_MSG || '5분마다 뒤 칸 둘에 자동으로 담아 둬요'}</span></div>${TOUCH.on ? '' : `<div class="sk-card" style="grid-column:1/-1"><b>조작</b>${optRow('키보드 이동', B('wasd', OPT.wasd ? 'WASD 켜짐' : 'WASD 꺼짐(화살표만)', OPT.wasd))}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:4px">${OPT_ACT.map(([a, n]) => `<button class="sk-b${OPT_WAIT === a ? ' p' : ''}" data-a="o:key:${a}" style="padding:4px 6px;font-size:12px">${n} <b>${OPT_WAIT === a ? '…' : keyName(optKeyOf(a))}</b></button>`).join('')}${B('keyreset', '키 처음대로', 0)}</div><p class="m" style="font-size:11.5px;color:#8a7458;margin:4px 0 0">${OPT_WAIT ? '바꿀 키를 누르세요 (Esc 취소)' : '버튼을 누르고 원하는 키를 누르면 바뀌어요. 1~4 기술, Q·R 물약, Space 구르기, F 말 걸기는 그대로예요.'}</p></div>`}</div></div>`; }
function optAct(a) {
  if (a === 'mute') { A.muted = !A.muted; try { localStorage.setItem('sky_mute', A.muted ? '1' : '0'); } catch (er) {} }
  else if (a.startsWith('q:')) OPT.q = a.slice(2);
  else if (a.startsWith('mt:')) OPT.mt = a.slice(3);
  else if (a.startsWith('cam:')) OPT.cam = a.slice(4);
  else if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else (ov.requestFullscreen || ov.webkitRequestFullscreen).call(ov); } catch (e) {} setTimeout(() => render(), 300); }
  else if (a === 'wasd') { OPT.wasd = OPT.wasd ? 0 : 1; }
  else if (a === 'fps') { OPT.fps = OPT.fps ? 0 : 1; }
  else if (a.startsWith('key:')) OPT_WAIT = OPT_WAIT === a.slice(4) ? null : a.slice(4);
  else if (a === 'keyreset') { OPT.keys = {}; OPT_WAIT = null; }
  else if (a.startsWith('lang:')) { const to = a.slice(5); if (to === LANG) return; /* 12/7 r14 스팀 체크 '설정 안에서 언어 바꾸기': 저장하고 다른 언어 쪽 페이지로(기록은 같은 곳에 있어 그대로 이어짐) */ try { save(); } catch (e) {} const L = location, path = to === 'en' ? L.pathname.replace(/\/games\/sky/, '/en/sky') : L.pathname.replace(/\/en\/sky/, '/games/sky'); if (path !== L.pathname) L.href = path + L.search + L.hash; return; }
  else if (a === 'exp') saveExport();
  else if (a === 'imp') { saveImport(); return; }
  optSave(); optApply(); render(); }
// 키 바꾸기: 다른 키보다 먼저 받는다(capture). 이미 쓰는 키는 서로 바꿔요.
const OPT_NO = /^(Escape|Space|Digit[1-4]|KeyQ|KeyR|KeyF|KeyE|KeyZ|Tab|Arrow)/;
function optInit() {
  addEventListener('keydown', e => { if (!OPT_WAIT || PANEL !== 'opt') return; e.preventDefault(); e.stopImmediatePropagation(); const c = e.code;
    if (c !== 'Escape' && !OPT_NO.test(c) && !(OPT.wasd && /^Key[WASD]$/.test(c))) { const old = optKeyOf(OPT_WAIT), other = OPT_ACT.find(q => q[0] !== OPT_WAIT && optKeyOf(q[0]) === c); if (other) OPT.keys[other[0]] = old; OPT.keys[OPT_WAIT] = c; }
    OPT_WAIT = null; optSave(); optApply(); render(); }, true);
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.o) return; OPT[t.dataset.o] = +t.value; const b = t.nextElementSibling; if (b) b.textContent = t.value + '%'; optSave(); optAudio(); if (t.dataset.o === 'ui') optApply(); });
  document.addEventListener('fullscreenchange', () => { if (PANEL === 'opt') render(); });
  optApply(); }
// 기록 지키기(12/6 스팀 체크 '저장'): 5분마다 직전 기록을 뒤 칸 둘에 돌려 담아 두고(sky_<직업>_bk1·bk2), 본 기록이 깨지면 뒤 칸에서 되살려요.
// 내보내기는 모든 직업 기록을 파일 하나로, 가져오기는 그 파일을 이 기기에 넣어요.
const BK_T = {};
function bkTick(cls, js) { const now = Date.now(); if (BK_T[cls] && now - BK_T[cls] < 300000) return; BK_T[cls] = now;
  try { const b1 = localStorage.getItem('sky_' + cls + '_bk1'); if (b1) localStorage.setItem('sky_' + cls + '_bk2', b1); localStorage.setItem('sky_' + cls + '_bk1', js); } catch (e) {} }
function bkLoad(cls) { for (const k of ['_bk1', '_bk2']) { try { const s = JSON.parse(localStorage.getItem('sky_' + cls + k) || 'null'); if (s && s.v === 1 && s.cls === cls) { UID = Math.max(UID, s.uid || 1); try { localStorage.setItem('sky_' + cls, JSON.stringify(s)); } catch (e) {} setTimeout(() => { try { say('기록이 깨져서 뒤 칸에 담아 둔 기록으로 되살렸어요', '#ffd166', 1); } catch (e) {} }, 1500); return s; } } catch (e) {} } return null; }
const SAVE_CLS = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
function saveExport() { if (G) save(); const o = { game: 'broken-sky', v: 1, t: Date.now(), saves: {} };
  for (const c of SAVE_CLS) { try { const s = JSON.parse(localStorage.getItem('sky_' + c) || 'null'); if (s && s.v === 1) o.saves[c] = s; } catch (e) {} }
  const n = Object.keys(o.saves).length; if (!n) { say('내보낼 기록이 없어요', '#ffd166', 1); return; }
  const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = `broken-sky-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); OPT_MSG = `기록 ${n}개를 파일로 내보냈어요`; }
let OPT_MSG = '';
function saveImport() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = () => { const file = f.files && f.files[0]; if (!file || file.size > 5e6) return; file.text().then(t => { let o; try { o = JSON.parse(t); } catch (e) { o = null; }
    if (!o || o.game !== 'broken-sky' || !o.saves) { OPT_MSG = '끊어진 하늘 기록 파일이 아니에요'; render(); return; } let n = 0;
    for (const c of SAVE_CLS) { const s = o.saves[c]; if (s && s.v === 1 && s.cls === c) { try { const cur = localStorage.getItem('sky_' + c); if (cur) localStorage.setItem('sky_' + c + '_bk2', cur); localStorage.setItem('sky_' + c, JSON.stringify(s)); n++; } catch (e) {} } }
    OPT_MSG = n ? `기록 ${n}개를 가져왔어요. 처음 화면에서 직업을 고르면 이어져요` : '가져올 기록이 없어요'; if (n && G && o.saves[G.P.cls]) { G = null; title(); return; } render(); }); };
  f.click(); }

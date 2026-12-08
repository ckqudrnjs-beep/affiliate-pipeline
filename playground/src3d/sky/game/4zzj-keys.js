/* ---------- 키 설정 (12/8 BK '키 세팅 화면: 이동·공격·기술 1~4·궁극·구르기·물약·지도/가방/기술/캐릭터, 저장, RPG·하늘길 둘 다, 처음대로') + PC 공격 단추 빼기 ----------
   - 바꾼 키는 localStorage 'sky_keys_v1'. 예전 설정 창의 창 열기 키(OPT.keys)는 처음 한 번 옮겨 담는다.
   - 동작: 키를 누르면 window 캡처 단계에서 '그 동작의 원래 키'(KM·PKEY·6-ui가 듣는 키)로 바꿔 다시 보낸다. 원래 키를 다른 데로 옮겼으면 그 원래 키는 막는다.
     그래서 RPG·하늘길·다른 파일의 키 듣기(4zzf Z 담기 등)가 모두 바뀐 키로 그대로 돈다. Esc는 못 바꿈.
   - 궁극 기술은 새 키(기본 X). 기술 줄 키 글씨·설명 칸·조작법 창·하늘길 첫 싸움 안내에 지금 키를 보여 준다.
   - 창: 메뉴(≡)와 설정 창에서 '키 설정'. 글씨·칸만(class kb3-*), 꾸밈은 UI 쪽.
   - PC: 마우스·키보드를 쓰면 휴대폰 단추 배치(동그란 공격 단추)를 끄고 PC 기술 줄로. 손가락으로 누르면 다시 휴대폰 배치. */
const KB3 = { K: 'sky_keys_v1', map: {}, wait: null, pc: 0, msg: '' };
const KB3A = [
  ['u', '위로 이동', 'ArrowUp'], ['d', '아래로 이동', 'ArrowDown'], ['l', '왼쪽 이동', 'ArrowLeft'], ['r', '오른쪽 이동', 'ArrowRight'],
  ['atk', '일반 공격', 'KeyZ'], ['s0', '기술 1', 'Digit1'], ['s1', '기술 2', 'Digit2'], ['s2', '기술 3', 'Digit3'], ['s3', '기술 4', 'Digit4'], ['ult', '궁극 기술', 'KeyX'],
  ['dodge', '구르기(돛)', 'Space'], ['pot', '민들레 차', 'KeyQ'], ['wpot', '바람 사탕', 'KeyR'], ['use', '말 걸기·쓰기', 'KeyF'],
  ['map', '지도', 'KeyM'], ['inv', '가방', 'KeyI'], ['skill', '기술 창', 'KeyS'], ['char', '캐릭터', 'KeyC'], ['quest', '할 일', 'KeyJ'], ['board', '게시판', 'KeyB'], ['codex', '도감', 'KeyK'] ];
const KB3I = Object.fromEntries(KB3A.map(a => [a[0], a]));
/* 기본 키(WASD를 켜면 이동 W/A/S/D, 기술 창 T) · 원래 키(옛 코드가 듣는 키) */
const kb3Def = a => OPT.wasd && { u: 'KeyW', d: 'KeyS', l: 'KeyA', r: 'KeyD', skill: 'KeyT' }[a] || KB3I[a][2];
const kb3Can = a => KB3I[a][2];
const kb3Key = a => KB3.map[a] || kb3Def(a);
function kb3Name(c) { if (!c) return '-'; return { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' }[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num '); }
function kb3Load() { try { const o = JSON.parse(localStorage.getItem(KB3.K) || 'null'); if (o && o.v === 1) { KB3.map = o.m || {}; return; } } catch (e) {}
  KB3.map = {}; if (OPT.keys) for (const a in OPT.keys) if (KB3I[a] && OPT.keys[a]) KB3.map[a] = OPT.keys[a]; }
function kb3Save() { try { localStorage.setItem(KB3.K, JSON.stringify({ v: 1, m: KB3.map })); } catch (e) {} }
kb3Load();
let KB3P = {}; /* 실제 키 → 동작 */
function kb3Build() { KB3P = {}; for (const [a] of KB3A) KB3P[kb3Key(a)] = a; }
kb3Build();
/* 옛 키 표는 원래 키 그대로(바꾸기는 위 번역이 맡음). 설정 창 글씨용 optKeyOf는 지금 키를 돌려줌 */
{ const f = optKeys; optKeys = function () { const r = f.apply(this, arguments); if (typeof PKEY === 'undefined') return r; for (const [a, , c] of KB3A) if (['inv', 'char', 'skill', 'map', 'quest', 'board', 'codex'].includes(a)) { for (const k in PKEY) if (PKEY[k] === a && k !== 'Tab') delete PKEY[k]; PKEY[c] = a; }
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) delete KM[k]; kb3Build(); return r; }; }
{ const f = optKeyOf; optKeyOf = function (a) { return KB3I[a] ? kb3Key(a) : f.apply(this, arguments); }; }
const KB3FIX = /^(Escape|F\d+|MetaLeft|MetaRight)$/;
function kb3Send(e, code) { const ev = new KeyboardEvent(e.type, { code, key: e.key, repeat: e.repeat, bubbles: true, cancelable: true, shiftKey: e.shiftKey }); ev.__kb3 = 1; window.dispatchEvent(ev); }
function kb3Ult() { if (!G || PANEL || !G.P || G.P.dead) return; const i = G.P.slots.indexOf('ult'); if (i >= 0) castSkill(i); else castUlt(); }
function kb3On(e) { if (e.__kb3 || typeof ov === 'undefined' || !ov || ov.hidden) return; if (e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)) return;
  if (PANEL === 'opt' && OPT_WAIT) return; const c = e.code;
  if (KB3.wait && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); if (c !== 'Escape' && !KB3FIX.test(c)) { const a = KB3.wait, old = kb3Key(a), other = KB3A.find(q => q[0] !== a && kb3Key(q[0]) === c); if (other) KB3.map[other[0]] = old; KB3.map[a] = c; for (const k in KB3.map) if (KB3.map[k] === kb3Def(k)) delete KB3.map[k]; kb3Save(); kb3Build(); KB3.msg = other ? `${KB3I[other[0]][1]} ↔ ${KB3I[a][1]}` : ''; } KB3.wait = null; if (PANEL === 'kb3') render(); return; }
  if (KB3.wait) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (KB3FIX.test(c)) return; const a = KB3P[c];
  if (a === 'ult') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) kb3Ult(); return; }
  if (a) { const can = kb3Can(a); if (can === c) return; e.preventDefault(); e.stopImmediatePropagation(); kb3Send(e, can); return; }
  if (KB3A.some(q => q[2] === c)) { e.preventDefault(); e.stopImmediatePropagation(); } }
addEventListener('keydown', kb3On, true); addEventListener('keyup', kb3On, true);
/* ---- 키 설정 창 ---- */
function kb3Html(X) { const grp = (t, L) => `<div class="kb3-g"><b>${t}</b>${L.map(a => { const q = KB3I[a]; return `<button class="sk-b kb3-k${KB3.wait === a ? ' p' : ''}${KB3.map[a] ? ' ch' : ''}" data-a="kb3:${a}"><span>${q[1]}</span> <b>${KB3.wait === a ? '…' : esc(kb3Name(kb3Key(a)))}</b></button>`; }).join('')}</div>`;
  return `<div class="sk-bx kb3" style="max-width:640px">${X}<h3>키 설정</h3><div class="kb3-grid">${grp('이동', ['u', 'd', 'l', 'r'])}${grp('싸움', ['atk', 's0', 's1', 's2', 's3', 'ult', 'dodge', 'pot', 'wpot', 'use'])}${grp('창 열기', ['map', 'inv', 'skill', 'char', 'quest', 'board', 'codex'])}</div><p class="m kb3-m">${KB3.wait ? '바꿀 키를 누르세요 (Esc 취소)' : KB3.msg ? `서로 바꿨어요: ${esc(KB3.msg)}` : '칸을 고르고 바꿀 키보드 키를 치면 바뀌어요. 이미 쓰는 키면 서로 바꿔요. 마우스 왼쪽 이동·오른쪽 공격은 그대로예요.'}</p><div class="kb3-row"><button class="sk-b" data-a="kb3reset">처음대로</button><button class="sk-b" data-a="kb3wasd">${OPT.wasd ? '이동 기본: W A S D' : '이동 기본: 화살표'}</button><button class="sk-b p" data-a="x">닫기</button></div></div>`; }
const KB3CSS = `.sk-pn .kb3-grid{display:grid;grid-template-columns:1fr 1.6fr 1.4fr;gap:8px}.sk-pn .kb3-g{display:flex;flex-direction:column;gap:4px}.sk-pn .kb3-g>b{font-size:12px;opacity:.8}.sk-pn .kb3-k{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 8px;font-size:12.5px;margin:0}.sk-pn .kb3-k b{min-width:34px;text-align:center}.sk-pn .kb3-k.ch b{color:#ffb547}.sk-pn .kb3-g>b{color:#ffb547;opacity:1!important;font-weight:400}.sk-pn .kb3-m{font-size:12px;margin:6px 0}.sk-pn .kb3-row{display:flex;gap:6px;flex-wrap:wrap}
@media (max-width:700px){.sk-pn .kb3-grid{grid-template-columns:1fr 1fr}}
@media (max-height:460px){.sk-pn .kb3-grid{gap:6px}.sk-pn .kb3-g{gap:2px}html:not(.u9off) .sk-ov .sk-pn .kb3-k{padding:0 8px!important;font-size:11.5px;min-height:0;line-height:1.3;height:21px}html:not(.u9off) .sk-ov .sk-pn .kb3 h3{margin-bottom:4px!important;padding-bottom:4px!important}.sk-pn .kb3-m{font-size:10.5px;margin:3px 0}html:not(.u9off) .sk-ov .sk-pn .kb3-row .sk-b{padding:2px 10px!important}.sk-pn .kb3-g>b{font-size:11px}}`;
{ const f = render; render = function (arg) { if (PANEL === 'kb3') { if (!document.getElementById('kb3css')) { const st = document.createElement('style'); st.id = 'kb3css'; st.textContent = KB3CSS; document.head.appendChild(st); } panel.innerHTML = uiFix(kb3Html('<button class="sk-x" data-a="x" aria-label="닫기">✕</button>')); bindPanel(arg); return; }
  const r = f.apply(this, arguments); try { kb3Post(); } catch (e) { console.warn(e); } return r; }; }
function kb3Post() { const k = PANEL; if (!panel) return;
  if (k === 'menu') { const mg = panel.querySelector('.sk-mg'); if (mg && !mg.querySelector('[data-a="kb3open"]')) mg.insertAdjacentHTML('beforeend', uiFix('<button class="sk-b" data-a="kb3open">키 설정</button>')); }
  if (k === 'opt') { const bx = panel.querySelector('.sk-bx h3'); if (bx && !panel.querySelector('[data-a="kb3open"]')) bx.insertAdjacentHTML('afterend', uiFix('<div class="kb3-opt" style="margin:0 0 6px"><button class="sk-b" data-a="kb3open">키 설정 (이동·공격·기술·궁극·구르기·물약·창)</button></div>'));
    const ob = panel.querySelector('[data-a="o:keyreset"]'), grid = ob && ob.parentElement; if (grid) { const card = grid.parentElement; grid.remove(); const pm = card && card.querySelector('p.m'); if (pm) pm.remove(); if (card && !card.querySelector('.kb3-opt2')) card.insertAdjacentHTML('beforeend', uiFix('<div class="kb3-opt2" style="margin-top:4px"><button class="sk-b" data-a="kb3open">키 설정 열기</button></div>')); } }
  if (k === 'help') { const bx = panel.querySelector('.sk-bx'); if (bx && !panel.querySelector('.kb3-help')) bx.insertAdjacentHTML('beforeend', uiFix(`<div class="sk-card kb3-help"><b>지금 키</b><br>${KB3A.map(q => `${q[1]} <b>${esc(kb3Name(kb3Key(q[0])))}</b>`).join(' · ')}<br><button class="sk-b" data-a="kb3open" style="margin-top:4px">키 설정</button></div>`)); } }
{ const f = bindPanel; bindPanel = function () { f.apply(this, arguments); const o = panel.onclick; panel.onclick = e => { const t = e.target.closest && e.target.closest('[data-a]'), a = t && t.dataset.a;
    if (a === 'kb3open') { KB3.wait = null; KB3.msg = ''; openPanel('kb3'); return; }
    if (a && a.startsWith('kb3:')) { const q = a.slice(4); KB3.wait = KB3.wait === q ? null : q; KB3.msg = ''; render(); return; }
    if (a === 'kb3reset') { KB3.map = {}; KB3.wait = null; KB3.msg = ''; kb3Save(); kb3Build(); render(); return; }
    if (a === 'kb3wasd') { OPT.wasd = OPT.wasd ? 0 : 1; optSave(); optApply(); kb3Build(); render(); return; }
    return o && o.call(panel, e); }; }; }
{ const f = closePanel; closePanel = function () { if (PANEL === 'kb3') KB3.wait = null; return f.apply(this, arguments); }; }
/* ---- 지금 키 보이기: PC 기술 줄 키 글씨 · 설명 칸 ---- */
const KB3CAP = { 1: 's0', 2: 's1', 3: 's2', 4: 's3', Q: 'pot', R: 'wpot', Space: 'dodge' };
{ const f = pcBar; pcBar = function () { KB3.bar = 1; try { return f.apply(this, arguments); } finally { KB3.bar = 0; } }; }
{ const f = keycap; keycap = function (X, Y, t, s, hot) { if (KB3.bar && KB3CAP[t]) t = kb3Name(kb3Key(KB3CAP[t])); return f.call(this, X, Y, t, s, hot); }; }
{ const f = pcTipLines; pcTipLines = function (k) { const L = f.apply(this, arguments); if (!L) return L; const a = /^s\d$/.test(k) ? (G.P.slots[+k[1]] === 'ult' ? 'ult' : k) : k; if (KB3I[a]) { L[1] = `${L[1]} · 키 ${kb3Name(kb3Key(a))}`; } return L; }; }
/* 하늘길 첫 싸움: 조작 안내 한 줄(지금 키) */
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments); if (!RN.sim && RN.S && RN.S.f === 0 && !RN.S.kbTip && !TOUCH.on) { RN.S.kbTip = 1; const mv = OPT.wasd && !KB3.map.u ? 'W A S D' : ['u', 'l', 'd', 'r'].map(a => kb3Name(kb3Key(a))).join(' ');
    later(1.2, () => say(`이동 ${mv} · 공격 ${kb3Name(kb3Key('atk'))}(또는 오른쪽 클릭) · 구르기 ${kb3Name(kb3Key('dodge'))} · 궁극 ${kb3Name(kb3Key('ult'))} · 키 바꾸기는 메뉴 ≡`, '#ffe6a8', 1)); } return r; }; }
/* ---- PC: 마우스·키보드를 쓰면 공격 단추(휴대폰 배치) 끔 ---- */
function kb3Pc(on) { if (DEBUG && /touch/.test(location.hash)) return; if (on === KB3.pc) return; KB3.pc = on; if (on && TOUCH.on) { TOUCH.on = false; TOUCH.pad = null; } }
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') kb3Pc(1); }, true);
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') kb3Pc(1); else if (e.pointerType === 'touch') { KB3.pc = 0; } }, true);
addEventListener('keydown', e => { if (!e.__kb3 && !/^(Shift|Control|Alt|Meta)/.test(e.code)) kb3Pc(1); }, true);
{ const f = layout; layout = function () { const r = f.apply(this, arguments); if (KB3.pc && TOUCH.on && !(DEBUG && /touch/.test(location.hash))) TOUCH.on = false; return r; }; }
/* 그래도 휴대폰 배치가 켜진 채 마우스가 있는 기기(터치 노트북): 동그란 공격 단추만 빼고 기술은 그대로 */
{ const f = btn; btn = function (k) { if (k === 'atk' && KB3.pc && !(DEBUG && /touch/.test(location.hash))) return; return f.apply(this, arguments); }; }
RN3.kb = () => KB3;

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트 '같이 하기' 화면: 빠른 입장·방 만들기·코드로 들어가기, 기다리는 방, 머리 위 별명, 결과표. 통신은 net.js.
import { CFG, COURSES } from './sim.js';
import { S as Snd } from './audio.js';
import { makeNet, cleanName, codeOK, newCode, PUBLIC } from './net.js';

const CSS = `#gos{display:flex;gap:12px;align-items:stretch;pointer-events:auto}#title #gos{margin-top:20px}#title #gos .go{margin:0}.go.sub{background:var(--cream);box-shadow:0 6px 0 #cdb98f,inset 0 0 0 2px #cdb98f}.go.sub:active{box-shadow:0 2px 0 #cdb98f,inset 0 0 0 2px #cdb98f}
#mp{position:fixed;inset:0;z-index:7;display:grid;place-items:center;background:#2b1a1299;padding:10px calc(10px + var(--sr)) calc(10px + var(--sb)) calc(10px + var(--sl));overflow:auto;touch-action:pan-y}
#mp .c{width:min(420px,100%);background:var(--cream);border-radius:18px;box-shadow:0 14px 34px #0006;padding:18px 20px 20px;text-align:center;font-size:18px}
#mp h2{margin:0 0 10px;font-weight:400;font-size:26px}#mp p{word-break:keep-all;margin:8px 0;line-height:1.4;color:#5c4630}#mp .bad{color:var(--red)}
#mp .go{display:block;width:100%;margin-top:12px;font-size:23px;padding:11px 10px 9px}#mp .go.sub{background:#fff;box-shadow:0 5px 0 #cdb98f,inset 0 0 0 2px #e6d6ae}#mp .go small{display:block;font-size:15px;color:#6b5238;margin-top:1px}#mp .go:disabled{opacity:.5}
#mp label{display:flex;align-items:center;gap:10px;font-size:17px;color:#6b5238;white-space:nowrap}
#mp input{min-width:0;flex:1;width:100%;font:20px Do5,sans-serif;color:var(--ink);background:#fff;border:2px solid #cdb98f;border-radius:12px;padding:9px 12px 7px;user-select:text;-webkit-user-select:text;touch-action:auto;outline:0}#mp input:focus{border-color:#b77f06}
#mp .row{display:flex;gap:10px;margin-top:16px;padding-top:14px;border-top:2px dashed #cdb98f}#mp .row .go{width:auto;margin:0;flex:none;font-size:19px;padding:8px 16px 6px;border-radius:12px;box-shadow:0 4px 0 #cdb98f,inset 0 0 0 2px #cdb98f}#mp #mp-code{text-transform:uppercase;letter-spacing:.06em}
#mp .x{margin-top:14px;min-height:44px;border:0;background:none;font:18px Do5,sans-serif;color:#6b5238;text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:6px 18px}
#mp .code{font-size:46px;line-height:1.1;color:var(--red);letter-spacing:.08em;margin:0 0 4px;user-select:text;-webkit-user-select:text}#mp .n{font-size:22px;margin:4px 0 10px;color:var(--ink)}
#mp ul{list-style:none;margin:14px 0 4px;padding:0;text-align:left}#mp li{padding:8px 12px 6px;margin:5px 0;border-radius:10px;background:#fff;font-size:19px;display:flex;justify-content:space-between}#mp li.me{background:#ffe27a}#mp li.no{background:#f3e6c6;color:#8a7350}#mp li i{flex:none;white-space:nowrap;margin-left:8px;font-style:normal;font-size:15px;color:#6b5238}
div.crs{display:flex;gap:8px;margin-top:12px}.crs{align-items:center}.crs b{flex:1;text-align:center;font:400 20px Do5,sans-serif;color:var(--ink)}.crs button{flex:0 0 52px;min-height:44px;border:2px solid #cdb98f;border-radius:12px;background:#fff;font-size:17px;color:var(--ink);cursor:pointer}#mp p.crs{color:var(--ink);font-size:19px;margin:12px 0 0}#bill .crs{text-align:center;margin:8px 0 0;font-size:17px}
@media (orientation:portrait){#title #gos{margin:14px 0 calc(26px + var(--sb));width:min(360px,92vw)}#title #gos .go{flex:1;width:auto;padding-left:6px;padding-right:6px;font-size:clamp(23px,7vw,29px);white-space:nowrap}}
@media (max-height:620px){#mp .c{padding:12px 16px 12px}#mp h2{font-size:22px;margin-bottom:6px}#mp .go{margin-top:9px;font-size:20px;padding:8px 10px 6px}#mp .row{margin-top:12px;padding-top:10px}#mp .x{margin-top:6px}}
.new #gos .go.sub{font-size:19px;padding-left:18px;padding-right:18px}@media (orientation:portrait){#title #gos{flex-wrap:nowrap}.new #title #gos .go.sub{flex:0 0 auto;font-size:18px;padding:0 16px}}
@media (orientation:landscape) and (max-height:480px){#title #gos{margin-top:10px}#mp{padding:6px calc(8px + var(--sr)) 6px calc(8px + var(--sl))}#mp .c{width:min(660px,100%);padding:10px 16px 8px}#mp h2{font-size:20px;margin:0 0 4px}#mp .two{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}#mp .two .go{margin-top:8px}#mp .code{font-size:36px}#mp p{margin:4px 0;font-size:15px}#mp ul{margin:0;display:block}#mp li{padding:5px 10px 3px;margin:4px 0;font-size:16px}#mp .row{margin-top:8px;padding-top:8px}#mp .x{margin-top:0;font-size:16px;min-height:40px}#mp .n{font-size:18px;margin:2px 0 4px}}
.nm{position:fixed;left:0;top:0;pointer-events:none;font-size:17px;line-height:1;color:#fff;-webkit-text-stroke:5px var(--ink);paint-order:stroke fill;white-space:nowrap;will-change:transform}
#nx.sure{width:88px;background:var(--yel)}#nx.sure svg{display:none}#nx.sure span{display:block}
#bill .two2{display:flex;gap:10px}#bill .act :is(.wt,.crs){color:#fff;background:#2b1a12d9;padding:7px 8px 5px;margin:0 0 8px}#bill .two2 .go{flex:1;font-size:22px;padding-left:4px;padding-right:4px}#bill .r span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:8px}#bill .r span:last-child{flex:none}#bill .wt{word-break:keep-all;text-align:center;font-size:17px;line-height:1.35}#mp .c{background:var(--slip);color:var(--prt);border-radius:0;box-shadow:0 3px 9px #0005}#mp p,#mp label,#mp .x{color:var(--prt)}#mp input,#mp li,.crs button{border-radius:0;border-color:var(--rule)}#mp li,#mp li.no{background:none;border-bottom:1.5px solid var(--rule);margin:0}#mp li.me{background:#fff7}#mp .row{border-top:1.5px solid var(--rule)}#mp .row .go{border-radius:4px;box-shadow:none}.go.sub,.go.sub:active,#mp .go.sub{background:var(--ink);color:#fff;box-shadow:none}#mp .go small{color:inherit;opacity:.8}#bill .crs b{color:#fff}`;
const FIRST = ['떡집', '국밥집', '생선가게', '채소가게', '분식집', '방앗간', '반찬가게', '호떡집', '두부가게', '만둣집'], LAST = ['단골', '막내', '알바', '손님', '사촌', '이웃', '배달꾼'];
const OFF = '지금은 같이 하기가 안 돼요. 혼자 하기는 됩니다.';

export function makeRoom(A) {
  const { $ } = A, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, now = () => performance.now() / 1000;
  const N = makeNet({ cb: { room, course: () => N.on ? shownBill && (bk = '', bill()) : lobby(), start, final, gone: s => A.state() !== 'title' && say(s.name + ' 님이 나갔어요'), lost, late: () => fail2('이미 출발한 방이에요. 친구에게 새 방을 만들어 달라고 해 주세요.'), msg, fin: () => bill() } }), cname = c => COURSES[c].name;
  document.head.appendChild(el('style', '', CSS)); const box = el('div', 'off'); box.id = 'mp'; document.body.appendChild(box); box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { if (view === 'menu') close(); } }); box.addEventListener('keyup', e => e.stopPropagation());
  const go = $('go'), gos = el('div'); gos.id = 'gos'; go.replaceWith(gos); const mb = el('button', 'go sub', '같이 하기'); mb.type = 'button'; mb.id = 'go2'; gos.append(go, mb); mb.onclick = () => { mb.blur(); if (A.state() === 'title') menu(); };
  const nx = el('button', 'ib off'); nx.id = 'nx'; nx.type = 'button'; nx.setAttribute('aria-label', '방에서 나가기'); nx.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4H6v16h7M10.5 12H21M17 8l4 4-4 4"/></svg><span>한 번 더!</span>'; $('re').after(nx);
  let sure = 0; nx.onclick = () => { nx.blur(); if (now() < sure || N.final) { sure = 0; nx.classList.remove('sure'); quit(); return; } sure = now() + 2; nx.classList.add('sure'); setTimeout(() => nx.classList.remove('sure'), 2000); };
  let view = '', qEnd = 0, qSeen = 0, qAt = -1, trying = 0, note = '', shownBill = false, billT = 0, ended = false;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* 저장이 막힌 창 */ } return null; }, pick = a => a[Math.floor(Math.random() * a.length)];
  let nick = cleanName(ls('jb_nick')) || cleanName(ls('nr_nick')); if (!nick) { nick = pick(FIRST) + ' ' + pick(LAST); }
  const URLB = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/coop';
  const link = () => 'https://' + (/^(localhost|127\.)/.test(location.hostname) ? '5raksil.com' : location.host) + '/games/jaengban?room=' + N.code;
  const say = t => A.msg(t, '', '');

  // ---------- 화면 조각 ----------
  const btn = (t, f, sub, small) => { const b = el('button', 'go' + (sub ? ' sub' : ''), t); b.type = 'button'; if (small) b.appendChild(el('small', '', small)); b.onclick = () => f(b); return b; }, xb = (t, f) => { const b = el('button', 'x', t); b.type = 'button'; b.onclick = f; return b; };
  const card = (v, ...kids) => { view = v; const c = el('div', 'c'); c.append(...kids.filter(Boolean)); box.replaceChildren(c); box.classList.remove('off'); return c; };
  function close() { view = ''; note = ''; box.classList.add('off'); box.replaceChildren(); }
  function menu(bad) {
    const nl = el('label', '', '별명'), ni = el('input'); ni.id = 'mp-nick'; ni.maxLength = 12; ni.value = nick; ni.autocomplete = 'off'; ni.spellcheck = false; ni.onchange = () => { const v = cleanName(ni.value); if (v) { nick = v; ls('jb_nick', v); } ni.value = nick; }; nl.appendChild(ni);
    const row = el('div', 'row'), ci = el('input'); ci.id = 'mp-code'; ci.maxLength = 6; ci.placeholder = '방 코드 6자'; ci.autocomplete = 'off'; ci.spellcheck = false; ci.setAttribute('autocapitalize', 'characters'); const byCode = () => { ni.onchange(); const c = ci.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!codeOK(c)) { menu('방 코드는 영어와 숫자 6자예요.'); return; } join(c); }; ci.onkeydown = e => { if (e.key === 'Enter') byCode(); }; const cb = btn('들어가기', byCode, 1); row.append(ci, cb);
    const l = el('div'), r = el('div'), two = el('div', 'two'); l.append(nl, btn('빠른 입장', () => { ni.onchange(); quick(0); }, 0, '모르는 사람과 바로 한 판')); r.append(btn('방 만들기', () => { ni.onchange(); make(); }, 1, '친구에게 링크 보내기'), row); two.append(l, r);
    card('menu', el('h2', '', '같이 하기'), bad ? el('p', 'bad', bad) : null, two, xb('닫기', close));
  }
  const wait = t => { card('wait', el('h2', '', '같이 하기'), el('p', '', t), xb('그만두기', () => { trying++; N.leave(); menu(); })); };
  function lobby() {
    const host = N.isHost(), n = N.count(), l = el('div'), r = el('div'), two = el('div', 'two'), ul = el('ul'); const add = (t, i, c) => { const e = el('li', c); e.append(el('span', '', t), el('i', '', i)); ul.appendChild(e); };
    add(N.nick, host && !N.pub ? '나 (방장)' : '나', 'me'); for (const p of [...N.peers.values()].slice(0, 3)) add(p.name, p.id === N.host && !N.pub ? '방장' : ''); for (let i = n; i < 4; i++) add('빈자리', i === n ? '시장 사람이 대신 달려요' : '', 'no');
    if (N.pub) { const c = el('div', 'n'); c.id = 'mp-q'; l.append(c, el('p', '', '더 들어오면 같이 달리고, 없으면 시장 사람들과 달려요.')); }
    else { l.append(el('p', '', '방 코드'), el('div', 'code', N.code)); const s = btn('친구에게 링크 보내기', share, 1); s.id = 'mp-share'; l.append(s); if (host) l.append(btn('배달 출발', () => N.start())); else l.append(el('p', '', '방장이 출발을 누르면 시작해요.')); }
    r.append(courses(), ul); two.append(l, r); A.pick(N.course); const c = card('lobby', el('h2', '', N.pub ? '빠른 입장' : '같이 하는 방'), note ? el('p', 'bad', note) : null, two, xb('나가기', quit)); void c; tickQ();
  }
  // 코스 고르기(방장만). 달리고 난 뒤에는 다음 판 코스를 고른다
  function courses() { const c = N.next ?? N.course; if (N.pub || !N.isHost()) return el('p', 'crs', (N.on ? '다음 맵: ' : '맵: ') + cname(c)); const d = el('div', 'crs'); const go = v => { if (N.pick((c + v + COURSES.length) % COURSES.length)) { if (N.on) { bk = ''; bill(); } else lobby(); } }, ar = (t, v, l) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', l); b.onclick = () => go(v); return b; }; d.append(ar('◀', -1, '앞 맵'), el('b', '', cname(c)), ar('▶', 1, '다음 맵')); return d; }
  async function share(b) {
    const u = link(); if (A.phone && navigator.share) { try { await navigator.share({ title: '쟁반 드리프트', text: '쟁반 드리프트 같이 하자! 방 코드 ' + N.code, url: u }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(u); b.textContent = '링크를 복사했어요'; } catch (e) { const i = el('input'); i.readOnly = true; i.value = u; i.style.marginTop = '12px'; b.replaceWith(i); i.focus(); i.select(); }
  }

  // ---------- 들어가기 ----------
  const probe = async () => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000), r = await fetch('/api/coop?r=JBTEST', { cache: 'no-store', signal: c.signal }); clearTimeout(t); return !!(await r.json()).on; } catch (e) { return false; } };
  const why = async w => w === 'off' ? OFF : w === 'other' ? '이 방에는 들어갈 수 없어요. 새로고침하고 다시 해 보세요.' : w === 'slow' ? '연결이 늦어요. 다시 눌러 주세요.' : await probe() ? '방이 꽉 찼거나 이미 출발했어요. 친구에게 새 방을 만들어 달라고 해 주세요.' : OFF;
  async function join(code, fresh) { const my = ++trying; wait('방에 들어가는 중…'); N.pub = PUBLIC.includes(code); qSeen = now(); qAt = -1; note = ''; N.leave(); N.pick(N.pub ? any() : A.course()); const r = await N.connect(URLB, code, nick); if (my !== trying) return; if (!r.ok) { const t = await why(r.why); if (my === trying) menu(t); return; } if (fresh && !N.isHost()) { make(); } else if (!fresh && !N.pub && N.isHost() && !N.peers.size && !N.on) { note = '이 방에는 아직 아무도 없어요. 코드가 맞는지 봐 주세요.'; lobby(); } }
  const make = () => join(newCode(), true);
  // 빠른 입장: 정해 둔 공개 방을 앞에서부터 두드린다. 꽉 찼거나 달리는 중이면 다음 방
  async function quick(from) {
    const my = ++trying; wait('같이 달릴 사람을 찾는 중…'); note = ''; let slow = 0;
    for (let i = from; i < PUBLIC.length; i++) { N.pub = true; qSeen = now(); qAt = i; N.leave(); N.pick(any()); const r = await N.connect(URLB, PUBLIC[i], nick); if (my !== trying) return; if (r.ok) return; if (r.why === 'slow' && ++slow > 1) break; if (r.why === 'off' || (i === from && !(await probe()))) { if (my === trying) menu(OFF); return; } if (my !== trying) return; }
    menu(slow ? '연결이 늦어요. 다시 눌러 주세요.' : '지금은 방이 다 찼어요. 잠시 뒤에 다시 눌러 주세요.');
  }
  function room(what) {
    if (what === 'join') note = '';
    if (N.on) { if (N.final) bill(); return; } if (N.pub && N.isHost()) { if (what === 'hello') qEnd = now() + 15; else if (what === 'join') qEnd = Math.max(qEnd, now() + 3); else if (!qEnd || qEnd < now() + 3) qEnd = now() + 3; if (N.count() >= 4) qEnd = Math.min(qEnd, now() + 1.5); if (what !== 'hello') tellQ(); } else if (what === 'hello') { qEnd = 0; qSeen = now(); } lobby();
  }
  let qSent = 0; const tellQ = () => { qSent = now(); N.send({ k: 'q', l: Math.max(0, Math.round((qEnd - now()) * 1000)) }); };
  function msg(o) { if (o.k === 'q' && o.f === N.host && Number.isFinite(o.l) && o.l >= 0 && o.l < 6e4) { qSeen = now(); qEnd = now() + o.l / 1000; tickQ(); } }
  function tickQ() { const e = $('mp-q'); if (e) e.textContent = qEnd ? Math.max(1, Math.ceil(qEnd - now())) + '초 뒤 출발' : '곧 출발해요'; }
  setInterval(() => {
    if (view === 'lobby' && N.id && !N.on) { N.ping(); if (N.pub) { tickQ(); if (N.isHost()) { if (now() - qSent > 3 && N.peers.size) tellQ(); if (now() >= qEnd) N.start(); } else if (now() - qSeen > 9) quick(Math.max(0, qAt) + 1); } }
    if (N.on && !N.final && shownBill) bill();
  }, 250);
  function fail2(t) { const p = N.pub, q = qAt; N.leave(); if (p) quick(Math.max(0, q) + 1); else menu(t); }

  // ---------- 달리는 중 ----------
  function start() { bk = ''; close(); shownBill = ended = false; A.start(N.course); $('re').classList.add('off'); nx.classList.remove('off'); $('bill').classList.add('off'); if (document.hidden) { N.hide(); Snd.music(false); } }
  function mine() { ended = true; A.end('배달 도착!'); clearTimeout(billT); billT = setTimeout(() => { shownBill = true; bill(); }, 900); }
  function final() { if (!ended) { ended = true; A.end('여기까지!'); clearTimeout(billT); billT = setTimeout(() => { shownBill = true; bill(); }, 900); } else bill(); }
  function lost(racing) { if (N.on) { if (racing) say('연결이 끊겨 혼자 이어 달려요'); else bill(); return; } const t = '연결이 끊겼어요. 다시 들어와 주세요.'; N.leave(); menu(t); }
  function quit() { trying++; clearTimeout(billT); const was = N.on; N.leave(); shownBill = ended = false; nx.classList.add('off'); for (const e of tag) e.style.display = 'none'; strip(); close(); if (was) A.title(); }
  let run = {}, bk = '', rw = null; // 기다리는 동안 남은 사람이 얼마나 왔는지
  function bill() {
    if (!N.on || !shownBill) return; const rows = N.rows(), F = N.final, key = rows.map(r => [r.seat, !!r.time, r.gone]).join() + !!F; if (!F && key === bk && $('bp').firstChild) { for (const r of rows) if (run[r.seat]) run[r.seat].textContent = r.pc + '% 왔어요'; return; } const keep = !F && bk && rw && rw.isConnected; bk = F ? '' : key; run = {}; const me = rows.find(r => r.me), i = rows.indexOf(me), p = $('bp'), a = el('div', 'slip'), b = el('div', 'act'); const line = (x, y, c) => { const r = el('div', 'r' + (c || '')); r.append(el('span', '', x), y); return r; }, list = () => rows.map((r, j) => line((j + 1) + '등 ' + r.name + (r.hum && r.gone ? ' (나감)' : ''), r.time ? el('span', '', A.fmt(r.time)) : (run[r.seat] = el('i', '', r.pc + '% 왔어요')), r.me ? ' me' : ''));
    if (keep) { rw.replaceChildren(...list()); return; } // 기다리는 동안은 순위 줄만 바꾼다: 누르고 있던 '나가기'가 새 단추로 바뀌면 안 먹는다
    const h2 = el('h2', '', '배달 전표'); h2.append(el('small', '', '같이 하기')); const dl = el('dl'), cell = (t, v, c) => { const d = el('dd', c || ''); d.append(v); dl.append(el('dt', '', t), d); return d; }; cell('배달지', cname(N.course)); const tc = cell('시간', me.time ? A.fmt(me.time) : '-', 'big'); if (F) tc.append(el('span', 'stm in g1', (i + 1) + '등')); cell('쟁반', me.spilled ? me.spilled + '층 쏟음' : '한 층도 안 쏟음'); a.append(h2, dl); const k = N.kart(me.seat), rk = cell('기술', ''), kv = []; for (const [t, v] of [['딱! 부스터', k.bests], ['아슬아슬 부스터', k.supers - k.bests], ['톡 부스터', k.taps], ['그릇으로 맞힌 상대', k.hits]]) if (v > 0) kv.push(t + ' ' + v + '번'); if (kv.length) rk.textContent = kv.join(', '); else { rk.previousSibling.remove(); rk.remove(); } /* 0번인 줄은 안 적는다 */
    rw = el('div'); rw.append(...list()); a.append(rw); const bs = el('div', 'two2');
    if (!F) b.append(el('div', 'wt', '다른 사람이 도착하길 기다려요.')); else if (N.lost) b.append(el('div', 'wt', '연결이 끊겨서 이 방에서는 더 할 수 없어요.'));
    else if (alone()) { b.append(el('div', 'wt', '다른 사람은 모두 나갔어요.')); bs.append(btn(N.pub ? '새 사람 찾기' : '한 판 더', again)); } else if (N.isHost()) { if (!N.pub) b.append(courses()); b.append(el('div', 'wt', '한 판 더 누르면 모두 다시 달려요.')); bs.append(btn('한 판 더', again)); } else { if (N.next !== null && N.next !== N.course) b.append(courses()); b.append(el('div', 'wt', '방장이 한 판 더 누르면 바로 시작해요.')); }
    const q = btn('나가기', quit, 1); bs.append(q); b.append(bs); const pads = el('div', 'pads'); pads.append(a); p.replaceChildren(pads, b); $('hud').classList.add('off'); nx.classList.add('off'); $('bill').classList.remove('off');
  }
  const any = x => { let c; do c = Math.floor(Math.random() * COURSES.length); while (c === x); return c; }; // 모르는 사람과는 판마다 다른 맵
  const alone = () => !N.peers.size;
  function again() { if (!N.final || !shownBill || N.lost) return; if (N.pub && alone()) { quit(); quick(0); return; } if (N.isHost()) { if (N.pub) N.pick(any(N.course)); N.start(); } }

  // ---------- 머리 위 별명(사람만) ----------
  const tag = [0, 1, 2, 3].map(() => { const e = el('div', 'nm'); e.style.display = 'none'; document.body.insertBefore(e, $('hud')); return e; });
  function tags() {
    if (!$('bill').classList.contains('off')) { for (const e of tag) e.style.display = 'none'; return; }
    const { V, R, W, H, cam } = A.view(); cam.updateMatrixWorld(); for (let i = 1; i < 4; i++) { const k = R.karts[i], q = V[i].q, e = tag[i]; let on = k.hum && q[9] > .6; if (on) { const v = V[i].root.position.clone(); v.y += (2.95 + k.n * .34) * CFG.KS; const d = v.distanceTo(cam.position); v.project(cam); const x = (v.x * .5 + .5) * W, y = (.5 - v.y * .5) * H; on = v.z < 1 && d < 36 && Math.abs(k.prog - R.karts[0].prog) < d * 1.5 + 5 && x > 20 && x < W - 20 && y > 4 && y < H; if (on) { if (e.textContent !== k.name) e.textContent = k.name; const s = Math.max(.72, Math.min(1.15, 14 / d)); e.style.opacity = Math.min(1, (36 - d) / 9).toFixed(2); e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%) scale(' + s.toFixed(3) + ')'; } } const dsp = on ? 'block' : 'none'; if (e.style.display !== dsp) e.style.display = dsp; }
  }

  // ---------- 링크로 열었을 때 ----------
  const spots = () => { const l = [window]; try { if (parent !== window && parent.location.origin === location.origin) l.push(parent); } catch (e) { /* 다른 사이트 안 */ } return l; };
  const asked = () => { for (const w of spots()) { const c = (new URLSearchParams(w.location.search).get('room') || '').toUpperCase(); if (codeOK(c)) return c; } return ''; };
  function strip() { for (const w of spots()) try { const u = new URL(w.location.href); if (u.searchParams.has('room')) { u.searchParams.delete('room'); w.history.replaceState(w.history.state, '', u); } } catch (e) { /* 주소를 못 바꿔도 된다 */ } }
  { const c = asked(); if (c) { const t = setInterval(() => { if (A.state() !== 'title') return; clearInterval(t); if (!view) join(c); }, 200); } }
  if (A.debug) { window.__jbMP = { N, quick, make, join, quit, again, menu, view: () => view, code: () => N.code }; }
  return { get on() { return N.on; }, get busy() { return N.on || !!view; }, seat: N.seat, pre: N.pre, post: N.post, left: N.left, hide: N.hide, show: N.show, mine, tags, enter: () => { if (N.on) again(); } };
}

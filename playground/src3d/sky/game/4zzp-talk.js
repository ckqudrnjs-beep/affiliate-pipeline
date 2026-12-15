/* ---------- 대화창 (12/8 BK '한국 온라인 RPG처럼 큰 반신 초상 + 이름표 + 아래 어두운 상자 한두 줄, 누르면 다음, 건너뛰기') ----------
   세계관 문서 '대화창': 나오는 때는 장 첫 마을·목표 사건·보스 등장과 쓰러질 때·하늘길 만남 칸과 층 우두머리. 한 화면에 3줄을 넘기지 않는다.
   - talk(초상키, 줄들[, o]) : 멈추는 대화창. 줄 = '글' 또는 { k: 초상키, t: '글', r: 1(오른쪽) }. o = { name, goal, btns:[{t, a, fn, on}], done, side }
   - talkBubble(초상키, 글[, o]) : 싸움 중 안 멈추는 작은 말풍선(얼굴 + 한 줄, 2.5초쯤).
   - 원래 talk(id, auto)(6-ui.js NPC 창 열기)는 두 번째 인자가 배열이 아니면 그대로. NPC 창은 대화창으로 줄을 먼저 보이고, 마지막 줄에 할 일·단추.
   - 초상: static/img/sky/portraits/<키>.webp (원본 higgsfield-원본/portraits, 바탕 따내기 src3d/sky/portraits-cut.py). 쓸 때 하나씩 불러옴.
   - 시험: #skydebug 에서는 자동으로 뜨는 대화가 꺼져 있다(옛 사진 스크립트가 안 깨지게) → #skydebug-tk 로 켠다. 끄개 __tk.off=1. 타자 효과 __tk.cps=0이면 바로. */
const TK = { off: 0, el: null, bub: null, on: 0, q: [], cps: 62, P: {}, img: {}, seen: new Set() };
const TKN = { storyteller: '이야기꾼 솔바람', hanui: '첫 이음꾼 하늬', guildhead: '이음꾼 조합장', anchorlead: '닻꼽이 우두머리', villagegirl: '마을 아이', 'merchant-eolle': '떠돌이 상인 얼레',
  'boss1-heron': '큰 왜가리', sentinel: '삐걱 파수꾼', 'boss3-airship': '녹슨 비행선', 'boss4-oldtree': '뒤집힌 고목', 'boss5-whale': '구름 고래', 'boss6-gatekeeper': '돌 문지기' };
const TKCH = { chief: ['chief1-deulme', 'chief2-daedeulbo', 'chief3-datjul', 'chief4-gyeousari', 'chief5-ure', 'chief6-dolsoe', 'chief7-haneul'],
  smith: ['smith1-mussoe', 'smith2-pulmu', 'smith3-sogeumsoe', 'smith4-ongi', 'smith5-byeorak', 'smith6-jutchu', 'smith7-baramsoe'] };
/* 말풍선 얼굴 자리(그림 안 머리 위치, background-position) */
const TKFOC = { 'boss1-heron': '22% 6%', 'boss5-whale': '30% 40%', 'boss4-oldtree': '50% 22%', 'boss6-gatekeeper': '48% 4%', sentinel: '42% 30%', 'boss3-airship': '40% 10%', 'merchant-eolle': '40% 12%', hanui: '42% 10%', anchorlead: '45% 6%', windcaller: '40% 8%' };
/* 보스: 등장 카드가 끝난 뒤 말풍선 한 줄 · 쓰러질 때 멈추는 대화 */
const TKBOSS = {
  heron: ['boss1-heron', '여기가 내 마지막 둥지야. 아무도 못 들어와!', ['…바람 냄새가 나. 이제 둥지로 돌아갈 수 있겠어.']],
  creaker: ['sentinel', '날개가 다시 돌 때까지 이 자리를 지키라고 했다. 삐걱.', ['삐걱… 바람이… 모두 언덕 쪽으로… 빨려 들어갔다.', '풍차들이 왜 한쪽만 보고 멈췄는지… 이제 알겠지.']],
  rustship: ['boss3-airship', '밧줄 냄새가 나. 너도 나를 묶으러 왔지?', ['언덕까지 쇠사슬을 실어 날랐어. 하늬 님 부탁이었지.', '이제 그만 묶여 있고 싶어. 그냥 날게 해 줘.']],
  oldtree: ['boss4-oldtree', '바람이 저쪽으로 끌려간 뒤로, 내 뿌리는 쉬지 못했다.', ['내 뿌리를 봐라. 모두 한쪽으로 꺾였지.', '바람이 끌려간 길이다. 그 끝에 언덕이 있다.']],
  whale: ['boss5-whale', '새어 나온 바람은 아직 달아. 나눠 줄 생각 없어.', ['…들리느냐. 내가 삼킨 건 그냥 바람이 아니었다.', '갇힌 큰바람의 목소리였다. 언덕에서 부르고 있어.']],
  gatekeeper: ['boss6-gatekeeper', '이 서고는 그분의 것이다. 돌아가라.', ['그분은 해마다 섬 사이를 재어 적었다.', '마지막 장엔 이렇게 썼지. 「이제 아무도 떠나지 않게 하겠다.」']],
  windlord: ['hanui', '놓아 두면 다들 멀어져. 그걸 또 보라는 거야?', ['…다리가 끊어져도, 너는 또 놓겠구나.', '그럼 됐어. 이제 네가 이어 줘.']] };
/* 보스 등장 뒤 주인공 한마디(직업마다 바람이 멎은 날 잃은 것) */
const TKREP = { warden: '이번엔 아무도 건너편에 두고 오지 않아.', drifter: '내 고향 섬이 어디로 갔는지, 너는 알아?', windcaller: '들려… 네 안에서 갇힌 바람 소리가.',
  trapper: '배고픈 거지? 구름바다로 돌려보내 줄게.', ringer: '종이 울리면 다들 모여. 너도 들어.' };
/* 처음 시작: 이야기꾼 세 마디(저장마다 한 번) */
const TKINTRO = ['왔구나, 이음꾼. 큰바람이 멎은 지 벌써 석 달째야.', '바람이 돌지 않으니 섬이 조금씩 가라앉고, 밑것들이 남은 바람을 먹으러 올라오지.', '녀석들을 섬 끝 너머로 날려 봐. 구름바다에 닿으면 바람으로 풀려. 촌장 들메가 기다리고 있어.'];
/* 하늘길 */
const TKRUN = ['하늘길이 열렸네. 갇힌 큰바람이 새어 나와 잠깐 여는 길이야.', '길은 탈 때마다 모양이 바뀌어. 닫히기 전에 끝까지 가 봐.'];
const TKRUNB = ['오늘도 동쪽 섬이 한 뼘 더 멀어졌다.', '다리를 하나 놓으면, 바람은 둘을 떼어 놓는다.', '바람을 멈추면 아무도 떠나지 않는다. 그것이면 된다.'];
const TKEV = { tinker: ['merchant-eolle', ['이 길에선 장사가 안 돼서 말이야. 대신 연장통을 들고 다니지.']],
  vane: ['storyteller', ['이 바람개비도 언덕 쪽으로 꺾였네. 바람이 끌려간 자리야.']],
  spirit: ['guildhead', ['길 잃은 정령이군. 길을 이어 주는 게 우리 이음꾼 일이지.']],
  cloud: ['anchorlead', ['거기 뛰어들 셈이냐? 묶여 있지 않은 건 다 떨어진다.']] };
const TKL = { skip: '건너뛰기', voice: '하늬의 목소리' };

const tkAuto = () => !TK.off && (!DEBUG || /tk/.test(location.hash)) && !(typeof SHOT !== 'undefined' && SHOT);
const tkSrc = k => IMG + 'portraits/' + k + '.webp?v=__ASSETV__';
function tkImg(k) { if (!k) return null; let im = TK.img[k]; if (!im) { im = TK.img[k] = new Image(); im.decoding = 'async'; im.src = tkSrc(k); } return im; }
function tkName(k) { if (TKN[k]) return TKN[k]; if (typeof CLASSES !== 'undefined' && CLASSES[k]) return CLASSES[k].name; return ''; }
function tkNpcKey(id) { const ch = Math.min(7, Math.max(1, (G && G.Wd && G.Wd.ch) || 1)); if (TKCH[id]) return TKCH[id][ch - 1]; if (id === 'merchant') return 'merchant-eolle'; if (id === 'sage') return 'storyteller'; return null; }
function tkEsc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function tkCss() { if (document.getElementById('tkcss')) return; const st = document.createElement('style'); st.id = 'tkcss';
  const A = '#ffb547', B = '#211d1a', L = '#564c43';
  st.textContent = [
    `.tkw{position:absolute;inset:0;z-index:40;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}`,
    `.tkw::before{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(12,10,8,.72) 0,rgba(12,10,8,.38) 34%,rgba(12,10,8,0) 62%);pointer-events:none}`,
    `.tkw .tkp{position:absolute;bottom:0;height:var(--ph);width:auto;max-width:48%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 0 18px rgba(0,0,0,.35));transition:opacity .22s,transform .22s,filter .2s;opacity:0;pointer-events:none;z-index:2}`,
    `.tkw .tkp.l{left:var(--px);transform:translateX(-26px)}.tkw .tkp.r{right:var(--px);transform:translateX(26px) scaleX(-1)}`,
    `.tkw .tkp.in.l{opacity:1;transform:none}.tkw .tkp.in.r{opacity:1;transform:scaleX(-1)}`,
    `.tkw .tkp.dim{filter:brightness(.42) saturate(.6) drop-shadow(0 0 10px rgba(0,0,0,.3))}`,
    `.tkw .tkb{position:absolute;z-index:3;bottom:var(--bb);left:var(--bl);right:var(--br);min-height:var(--bh);box-sizing:border-box;background:${B};border:1px solid ${L};border-radius:6px;padding:var(--pad);color:#f1e6d4;box-shadow:0 8px 28px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05);transition:opacity .2s}`,
    `.tkw .tkn{position:absolute;top:0;left:var(--nl);transform:translateY(-62%);background:${B};border:1px solid ${A};border-radius:5px;padding:.22em .8em .18em;color:${A};font-size:var(--fn);line-height:1.2;white-space:nowrap;letter-spacing:.02em;box-shadow:0 3px 10px rgba(0,0,0,.4)}`,
    `.tkw.rs .tkn{left:auto;right:var(--nl)}`,
    `.tkw .tkt{font-size:var(--fs);line-height:1.5;margin:.25em 0 0;min-height:3em;max-height:4.6em;overflow:hidden;word-break:keep-all;overflow-wrap:break-word;text-shadow:0 1px 2px rgba(0,0,0,.5)}`,
    `.tkw .tkt i{font-style:normal;opacity:0}`,
    `.tkw .tkg{margin:.45em 0 0;padding:.3em .7em;border-left:3px solid ${A};background:#2f2820;color:#ffd58f;font-size:calc(var(--fs)*.78);line-height:1.35;border-radius:0 4px 4px 0}`,
    `.tkw .tkbt{display:flex;flex-wrap:wrap;gap:.5em;margin-top:.6em;justify-content:flex-end}`,
    `.tkw .tkbt button{font:inherit;font-size:calc(var(--fs)*.78);min-height:2.3em;padding:.35em 1.1em;border-radius:5px;border:1px solid ${L};background:#2c2622;color:#f1e6d4;cursor:pointer}`,
    `.tkw .tkbt button.p{border-color:${A};background:${A};color:#2a1d0c}.tkw .tkbt button:disabled{opacity:.45;cursor:default}`,
    `.tkw .tkbt button:hover:not(:disabled){filter:brightness(1.12)}`,
    `.tkw .tknx{position:absolute;right:.9em;bottom:.45em;color:${A};font-size:calc(var(--fs)*.8);animation:tkbob .9s ease-in-out infinite;pointer-events:none}`,
    `@keyframes tkbob{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}`,
    `.tkw .tksk{position:absolute;z-index:4;bottom:calc(var(--bb) + var(--bhh) - 1.1em);right:calc(var(--br) + 14px);font:inherit;font-size:var(--fk);padding:.35em .95em;min-height:2.2em;border-radius:5px;border:1px solid ${L};background:${B};color:#d9cbb6;cursor:pointer}`,
    `.tkw.rs .tksk{right:auto;left:calc(var(--bl) + 14px)}`,
    `.tkw .tksk:hover{color:${A};border-color:${A}}`,
    `.tkbub{position:absolute;z-index:6;left:var(--ul);top:var(--ut);display:flex;align-items:stretch;max-width:min(52vw,720px);pointer-events:none;opacity:0;transform:translateX(-14px);transition:opacity .25s,transform .25s}`,
    `.tkbub.in{opacity:1;transform:none}`,
    `.tkbub .tkf{flex:none;width:var(--uf);height:var(--uf);border:1px solid ${A};border-radius:6px;background-color:#3a332d;background-repeat:no-repeat;background-size:250% auto;box-shadow:0 4px 14px rgba(0,0,0,.45)}`,
    `.tkbub .tkq{margin-left:6px;background:${B};border:1px solid ${L};border-radius:6px;padding:.4em .8em .45em;color:#f1e6d4;font-size:var(--uq);line-height:1.38;align-self:center;box-shadow:0 4px 14px rgba(0,0,0,.4);word-break:keep-all}`,
    `.tkbub .tkq b{display:block;font-weight:400;color:${A};font-size:.78em;margin-bottom:.1em}`,
  ].join('');
  document.head.appendChild(st); }

/* 크기: PC 1920×1080 ~ 휴대폰 844×390 */
function tkLay(el) { const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight, ph = Math.round(Math.min(ch * (ch < 520 ? .88 : .8), 660)), pw = Math.round(ph * .75), sm = ch < 520;
  const two = el.classList.contains('two'), side = Math.round(pw * (sm ? .72 : .78)), m = Math.round(Math.max(10, cw * .02));
  const s = el.style; s.setProperty('--ph', ph + 'px'); s.setProperty('--px', Math.round(Math.max(0, cw * .015)) + 'px');
  s.setProperty('--bl', side + 'px'); s.setProperty('--br', (two ? side : m) + 'px'); s.setProperty('--bb', Math.round(Math.max(8, ch * .03)) + 'px');
  s.setProperty('--bh', Math.round(sm ? ch * .3 : Math.max(150, ch * .19)) + 'px'); s.setProperty('--pad', sm ? '18px 20px 12px' : `${Math.round(ch * .034)}px ${Math.round(ch * .04)}px ${Math.round(ch * .022)}px`);
  s.setProperty('--fs', (sm ? 17 : Math.round(clamp(ch * .024, 17, 28))) + 'px'); s.setProperty('--fn', (sm ? 15 : Math.round(clamp(ch * .02, 15, 23))) + 'px'); s.setProperty('--nl', (sm ? 14 : 22) + 'px');
  s.setProperty('--fk', (sm ? 13 : Math.round(clamp(ch * .016, 13, 18))) + 'px'); }
function tkBoxH() { const el = TK.el; if (!el) return; const b = el.querySelector('.tkb'); if (b) el.style.setProperty('--bhh', b.offsetHeight + 'px'); }
function tkLayB(el) { const ch = ov.clientHeight || innerHeight, cw = ov.clientWidth || innerWidth, sm = ch < 520, s = el.style;
  s.setProperty('--uf', (sm ? 58 : Math.round(clamp(ch * .11, 64, 124))) + 'px'); s.setProperty('--uq', (sm ? 14 : Math.round(clamp(ch * .022, 15, 25))) + 'px');
  s.setProperty('--ul', Math.round(Math.max(10, cw * .012)) + 'px'); s.setProperty('--ut', Math.round(ch * (sm ? .3 : .27)) + 'px'); }

/* ---- 멈추는 대화창 ---- */
function tkSay(k, lines, o) { o = o || {}; if (!ov || ov.hidden) return; lines = (lines || []).map(l => typeof l === 'string' ? { k, t: l } : Object.assign({ k }, l)).filter(l => l.t);
  if (!lines.length) { if (o.done) o.done(); return; }
  if (TK.on) { TK.q.push([k, lines, o]); return; }
  tkCss(); for (const l of lines) tkImg(l.k);
  TK.on = 1; TK.L = lines; TK.o = o; TK.i = -1; TK.keys = [...new Set(lines.map(l => l.k).filter(Boolean))];
  const el = TK.el = document.createElement('div'); el.className = 'tkw'; if (TK.keys.length > 1) el.classList.add('two');
  const sideOf = kk => { const l = lines.find(q => q.k === kk); return l && l.r ? 'r' : 'l'; };
  el.innerHTML = TK.keys.map(kk => `<img class="tkp ${sideOf(kk)}" data-k="${tkEsc(kk)}" alt="">`).join('') + `<div class="tkb"><div class="tkn"></div><div class="tkt"></div><div class="tkx"></div><div class="tknx">▼</div></div><button class="tksk" type="button">${tkEsc(TKL.skip)} ▸▸</button>`;
  el.querySelectorAll('.tkp').forEach(p => { const im = tkImg(p.dataset.k); p.src = im.src; const sh = () => requestAnimationFrame(() => p.classList.add('in')); if (im.complete && im.naturalWidth) sh(); else { p.onload = sh; p.onerror = () => p.remove(); } });
  el.addEventListener('pointerdown', e => { e.stopPropagation(); });
  el.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); const b = e.target.closest('button'); if (b && b.classList.contains('tksk')) return tkEnd(1); if (b) { const i = +b.dataset.i, B = (TK.o.btns || [])[i]; if (B && !b.disabled) tkEnd(0, B); return; } tkNext(); });
  ov.appendChild(el); tkLay(el); if (typeof chipHide === 'function') chipHide(); tkNext(); }
function tkShow() { const el = TK.el, l = TK.L[TK.i], last = TK.i === TK.L.length - 1, o = TK.o; if (!el || !l) return;
  el.classList.toggle('rs', !!l.r);
  el.querySelectorAll('.tkp').forEach(p => p.classList.toggle('dim', TK.keys.length > 1 && p.dataset.k !== l.k));
  el.querySelector('.tkn').textContent = l.n || (l.k === TK.keys[0] && o.name) || tkName(l.k) || o.name || '';
  el.querySelector('.tkn').style.display = el.querySelector('.tkn').textContent ? '' : 'none';
  const t = el.querySelector('.tkt'), chars = [...l.t]; TK.full = l.t; TK.typing = TK.cps > 0 && chars.length > 1;
  if (TK.typing) { t.innerHTML = chars.map(c => `<i>${tkEsc(c)}</i>`).join(''); TK.t0 = performance.now(); const sp = [...t.children]; const step = () => { if (!TK.typing || TK.el !== el) return; const n = Math.floor((performance.now() - TK.t0) / 1000 * TK.cps) + 1; for (let j = 0; j < Math.min(n, sp.length); j++) sp[j].style.opacity = 1; if (n >= sp.length) tkDone(); else requestAnimationFrame(step); }; requestAnimationFrame(step); }
  else t.textContent = l.t;
  const x2 = el.querySelector('.tkx'); x2.innerHTML = last ? (o.goal ? `<div class="tkg">${tkEsc(o.goal)}</div>` : '') + (o.btns && o.btns.length ? `<div class="tkbt">${o.btns.map((b, i) => `<button type="button" data-i="${i}" class="${b.p ? 'p' : ''}"${b.dis ? ' disabled' : ''}>${tkEsc(b.t)}</button>`).join('')}</div>` : '') : '';
  el.querySelector('.tknx').style.display = TK.typing || last && o.btns && o.btns.length ? 'none' : ''; tkBoxH(); }
function tkDone() { TK.typing = 0; const el = TK.el; if (!el) return; el.querySelector('.tkt').textContent = TK.full; const last = TK.i === TK.L.length - 1; el.querySelector('.tknx').style.display = last && TK.o.btns && TK.o.btns.length ? 'none' : ''; }
function tkNext() { if (!TK.el) return; if (TK.typing) return tkDone(); const last = TK.i === TK.L.length - 1; if (last && TK.o.btns && TK.o.btns.length) return; if (last) return tkEnd(0); TK.i++; tkShow(); }
/* skip=1: 건너뛰기(단추가 있으면 마지막 줄로) · B: 고른 단추 */
function tkEnd(skip, B) { if (!TK.el) return; if (skip && TK.o.btns && TK.o.btns.length && TK.i < TK.L.length - 1) { TK.typing = 0; TK.i = TK.L.length - 1; return tkShow(); }
  const o = TK.o; TK.el.remove(); TK.el = null; TK.on = 0; TK.typing = 0;
  try { if (B && B.fn) B.fn(); else if (o.done) o.done(); } catch (e) { console.warn(e); }
  const n = TK.q.shift(); if (n) setTimeout(() => (typeof n === 'function' ? n() : tkSay(n[0], n[1], n[2])), 120); }

/* ---- 싸움 중 말풍선 ---- */
function tkBubble(k, line, o) { o = o || {}; if (!ov || ov.hidden || !line || typeof SHOT !== 'undefined' && SHOT) return; tkCss();
  const im = tkImg(k), mk = () => { if (TK.bub) TK.bub.remove(); const el = TK.bub = document.createElement('div'); el.className = 'tkbub'; tkLayB(el);
    el.innerHTML = `${im && im.naturalWidth ? `<div class="tkf" style="background-image:url('${im.src}');background-position:${TKFOC[k] || '50% 8%'}"></div>` : ''}<div class="tkq"><b>${tkEsc(o.name || tkName(k))}</b>${tkEsc(line)}</div>`;
    ov.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    const dur = o.dur || clamp(1800 + [...line].length * 45, 2500, 4200); clearTimeout(TK.bt); TK.bt = setTimeout(() => { el.classList.remove('in'); setTimeout(() => { el.remove(); if (TK.bub === el) TK.bub = null; }, 300); }, dur); };
  if (!im || im.complete) mk(); else { let d = 0; const go = () => { if (!d) { d = 1; mk(); } }; im.addEventListener('load', go, { once: true }); im.addEventListener('error', go, { once: true }); setTimeout(go, 700); } }
const talkBubble = (k, line, o) => tkBubble(k, line, o);

/* ---- 멈춤·입력 ---- */
{ const f = update; update = function () { if (TK.on && TK.el) return; return f.apply(this, arguments); }; }
addEventListener('keydown', e => { if (!TK.on || !TK.el) return; const c = e.code; e.stopImmediatePropagation(); if (/^(Shift|Control|Alt|Meta)/.test(c)) return; e.preventDefault(); if (e.repeat) return;
  if (c === 'Escape') return tkEnd(1); if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF' || c === 'KeyE') { const last = TK.i === TK.L.length - 1, bs = TK.o.btns; if (last && bs && bs.length && !TK.typing && c !== 'Space') { const i = bs.findIndex(b => b.p && !b.dis); if (i >= 0) return tkEnd(0, bs[i]); } tkNext(); } }, true);
addEventListener('resize', () => { if (TK.el) { tkLay(TK.el); tkBoxH(); } if (TK.bub) tkLayB(TK.bub); });
{ const f = closePanel; closePanel = function () { if (TK.el && !TK.keep) { TK.q.length = 0; TK.o = {}; tkEnd(0); } return f.apply(this, arguments); }; }

/* ---- NPC 창 → 대화창 ---- */
{ const f = talkBody; talkBody = function (lines, goal) { TK.cap = { lines: (lines || []).slice(), goal: goal || '' }; return f.apply(this, arguments); }; }
{ const f = talk; talk = function (id, auto) { if (Array.isArray(auto)) return tkSay(id, auto, arguments[2]); if (TK.on) { if (!auto) return; TK.q.push(() => talk(id, true)); return; } return f.apply(this, arguments); }; }
{ const f = openPanel; openPanel = function (k, arg) { if (k !== 'talk' || TK.raw || !tkAuto() || !G || G.run || TK.on) return f.apply(this, arguments);
  TK.cap = null; let h = ''; try { h = talkHtml(arg); } catch (e) { return f.apply(this, arguments); } const C = TK.cap; if (!C || !C.lines.length) return f.apply(this, arguments);
  const d = document.createElement('div'); d.innerHTML = h; const btns = [];
  d.querySelectorAll('button.sk-b').forEach(b => { const a = b.dataset.a; if (!a) return; const q = b.dataset.q; btns.push({ t: b.textContent.trim(), p: a !== 'x' && !btns.some(z => z.p), dis: b.disabled, fn: a === 'x' ? null : () => tkFwd(arg, a, q) }); });
  if (PANEL) closePanel();
  tkSay(tkNpcKey(arg), C.lines, { name: NPCDEF[arg] && NPCDEF[arg].n, goal: C.goal, btns, done: () => {} }); }; }
/* 고른 단추는 원래 창을 몰래 열고 같은 단추를 눌러 원래 동작 그대로 */
function tkFwd(id, a, q) { TK.raw = 1; try { openPanel('talk', id); } finally { TK.raw = 0; } const b = [...panel.querySelectorAll('button[data-a="' + a + '"]')].find(z => (z.dataset.q || '') === (q || '')); if (b && !b.disabled) b.click(); }

/* ---- 처음 시작: 이야기꾼 ---- */
{ const f = startGame; startGame = function () { const r = f.apply(this, arguments); setTimeout(tkIntro, 700); return r; }; }
function tkIntro() { if (!G || G.run || !G.P || !tkAuto()) return; const P = G.P; if (P.flags.tkIn) return; P.flags.tkIn = 1;
  if (P.lv > 2 || (G.Wd && G.Wd.ch) !== 1 || P.q.q1) return; tkSay('storyteller', TKINTRO); }

/* ---- 보스 등장 뒤 말풍선 · 쓰러질 때 대화 ---- */
{ const f = biEnd; biEnd = function (C) { const was = C && C.done, r = f.apply(this, arguments); if (!was && C && tkAuto()) { const m = C.m, B = TKBOSS[C.k], P = G && G.P, run = G && G.run;
  const rep = () => { if (G && G.P && !G.P.dead && TKREP[G.P.cls]) tkBubble(G.P.cls, TKREP[G.P.cls]); };
  if (B && (!m || !m.dead)) { tkBubble(B[0], B[1]); TK.rt = setTimeout(rep, 3300); } else if (P && (run || m && m.D && m.D.boss)) rep(); } return r; }; }
function tkWait(fn, t0) { t0 = t0 || performance.now(); if (!G) return; const busy = G.ci || G.trans || TK.on || !G.run && PANEL || G.P && G.P.dead; if (busy && performance.now() - t0 < 9000) return setTimeout(() => tkWait(fn, t0), 300); if (!busy) fn(); }
{ const f = killMob; killMob = function (m) { const was = m && m.dead, r = f.apply(this, arguments);
  try { if (m && !was && m.dead && m.D && m.D.boss && G && !G.run && tkAuto()) { const k = m.D.spr, B = TKBOSS[k], P = G.P; if (B && !P.flags['tkb_' + k]) { P.flags['tkb_' + k] = 1; clearTimeout(TK.rt); setTimeout(() => tkWait(() => tkSay(B[0], B[2])), 1500); } } } catch (e) { console.warn(e); }
  return r; }; }

/* ---- 하늘길: 처음 판 · 만남 칸 · 층 우두머리 ---- */
const tkRunOk = () => tkAuto() && typeof RN !== 'undefined' && RN.on && !RN.sim && !(typeof R3D !== 'undefined' && R3D.bot);
{ const f = rnShow; rnShow = function (k) { const r = f.apply(this, arguments); try { if (!tkRunOk()) return r; const U = RN.ui;
  if (k === 'map' && !TK.runSeen) { TK.runSeen = 1; let s = 0; try { s = localStorage.getItem('sky_tk_run'); localStorage.setItem('sky_tk_run', '1'); } catch (e) {} if (!s) tkSay('storyteller', TKRUN); }
  else if (k === 'event' && U && !U.tk) { const E = U.ev, T = E && TKEV[E.id]; U.tk = 1; if (T) tkSay(T[0], T[1]); } } catch (e) { console.warn(e); } return r; }; }
{ const f = rnClear; rnClear = function () { const R = RN.room, S = RN.S, boss = R && R.k === 'boss' && !R.done, fl = S ? S.f : 0, r = f.apply(this, arguments);
  try { if (boss && tkRunOk()) { const line = TKRUNB[Math.min(2, fl)]; setTimeout(() => tkWait(() => { if (RN.on) tkSay('hanui', [{ t: line, n: TKL.voice }]); }), 900); } } catch (e) { console.warn(e); } return r; }; }

if (DEBUG) setTimeout(() => { window.__tk = Object.assign(TK, { say: tkSay, bubble: tkBubble, intro: () => { if (G && G.P) G.P.flags.tkIn = 0; tkIntro(); }, BOSS: TKBOSS, EV: TKEV }); }, 0);

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 화면·조작·카메라·한 판 흐름. 규칙은 sim.js, 그림은 world.js·models.js, 소리는 audio.js.
import * as THREE from '/duel-app/vendor/three.module.js';
import { CFG, COURSES, buildTrack, newRace as race0, step as step0, results, clamp, wrap, keySteer } from './sim.js';
import { buildWorld, worldSteps, makeAtlas } from './world.js';
import { makeEnv, dishes, kart } from './models.js';
import { pose } from './anim.js';
import { makeFX } from './fx.js';
import { makePhys } from './phys.js';
import { makeProps } from './props.js';
import { makeEvents } from './events.js';
import { RULE } from './maps.js';
import { S as Snd } from './audio.js';
import { makePost } from './look.js';
import { makeRoom } from './room.js';
import { makeGrade } from './grade.js';
import { step as count1, frames } from './count.js';
const mark = s => { if (!NP.on) count1(s); }; // 같이 하기는 완주율에 섞이지 않게 세지 않는다

const $ = id => document.getElementById(id), TAU = Math.PI * 2, HASH = location.hash, DEBUG = /jbdebug/.test(HASH), NOTOWER = /notower/.test(HASH);
const Q = { phone: matchMedia('(pointer: coarse)').matches, shadow: true, pr: 1 }, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (Q.phone) document.body.classList.add('touch');
const GR = makeGrade($, i => pickCourse(i)), KS = CFG.KS; let ci = GR.ci;
// 다시 열 때 한 번만 따르는 맵: 고른 맵(또는 오늘의 맵)을 못 여는 폰이 같은 자리에 갇히지 않게
let okCi = -1; const reopen = i => { try { if (i >= 0) sessionStorage.setItem('jb_first', i); } catch (e) { /* 저장 막힘 */ } location.reload(); };
try { const f = sessionStorage.getItem('jb_first'); if (f !== null) { sessionStorage.removeItem('jb_first'); if (COURSES[+f]) { ci = +f; GR.set(ci); } } } catch (e) { /* 저장 막힘 */ }
let best = GR.best(ci);

const fail = e => { const l = $('load'); if (l) l.innerHTML = '<div class="no">이 기기에서는 3D 화면을 열 수 없어요.<br>다른 브라우저로 열어 보세요.</div>'; throw e; };
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(e); }
$('c').addEventListener('webglcontextlost', () => { hold(); clearTimeout(lostT); lostT = setTimeout(() => { if (gone3d()) stuck(LOST); }, 2500); }); $('c').addEventListener('webglcontextrestored', () => { clearTimeout(lostT); if (!sw && $('sw').classList.contains('no')) { $('sw').classList.remove('no'); $('sw').classList.add('off'); } if (reEnv) reEnv(); if (late) { late = 0; if (state === 'title' && NP.on) start(1); } }); let late = 0;
// 폰이 3D 화면을 거두어 가거나 맵을 못 열었을 때: 아무 말 없이 멈춰 있지 않고 다시 여는 단추를 보인다(화면만 꺼졌으면 그 맵, 맵을 못 열었으면 앞서 열렸던 맵, 첫 화면도 못 갔으면 첫 맵)
let lostT = 0; const gone3d = () => renderer.getContext().isContextLost(), LOST = '화면이 꺼졌어요.'; function stuck(t) { $('sw').className = 'no'; $('swt').innerHTML = t + '<br><button class="go" type="button">다시 열기</button>'; $('swt').querySelector('button').onclick = () => reopen($('load') ? 0 : sw ? okCi : ci); }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 900), cam2 = new THREE.PerspectiveCamera(48, 16 / 9, .1, 900);
let W = 1, H = 1, portrait = false, reEnv = null;
function fit() { W = innerWidth; H = innerHeight; portrait = H > W; const cap = Math.sqrt(3.6e6 / (W * H)); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1, cap) * Q.pr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { fit(); mirB = null; if (state !== 'load') { tall(); draw(1); } });

let T = buildTrack(COURSES[ci]); const DT = 1 / 60;
let R = null, world = null, D = null, V = [], state = 'load', count = 0, time = 0, bot = null, over = false, shake = 0, endT = 0, pip = null, camH = 0, swoop = 0, tNow = 0, retry = false, lastRes = null, rattleT = 0;
const inp = { steer: 0, dir: 0, drift: false, brake: false };
// 같이 하기(room.js·net.js): 켜져 있을 때만 새 판의 자리와 한 걸음 앞뒤에 끼어든다. 혼자 할 때는 아무것도 바꾸지 않는다.
const NP = makeRoom({ $, course: () => want >= 0 ? want : ci, pick: i => pickCourse(i), debug: DEBUG, phone: Q.phone, state: () => state, time: () => time, start: c => { want = -1; if (!sw && !gone3d()) $('sw').classList.add('off'); if (c !== ci) applyCourse(c); start(1); }, msg: (...a) => msg(...a), fmt: t => fmt(t), view: () => ({ V, R, W, H, cam }),
  title() { state = 'title'; retry = false; bandOff(); setup(true); Snd.music(false); for (const i of ['hud', 're', 'bill', 'pause']) $(i).classList.add('off'); $('title').classList.remove('off'); GR.title(); tall(); },
  end(t) { if (state === 'end') return; state = 'end'; vib(40); over = true; endT = time; tip(''); bandOff(); Snd.music(false); Snd.finish(true); msg(t, 'yel'); } });
// 혼자 달릴 때는 언제나 같은 판: 상대도 이벤트도 똑같아서 기록을 견줄 수 있다
const seed = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const newRace = T => { const r = race0(T, NP.on ? Math.random : seed(ci * 977 + 5)); if (NP.on) NP.seat(r); const at = v => r.karts.findIndex(k => k.seat === v.id); V.sort((a, b) => at(a) - at(b)); for (const v of V) { v.root.scale.setScalar(KS); v.root.visible = true; } return r; };
const step = (r, i, dt, b) => { if (NP.on) { NP.pre(dt); if (state === 'count') count = NP.left(); } step0(r, i, dt, b); if (NP.on) NP.post(); };
// 휴대폰 진동(되는 기기만, 소리를 끈 사람에게는 안 한다)
const vib = p => { if (Q.phone && !Snd.muted && !bot && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* 막힌 창 */ } } };

// ---------- 알갱이(연기·국물·불똥) ----------
const FX = makeFX(scene, { low: Q.phone });
const rr = (a, b) => a + Math.random() * (b - a), COL = { steam: [1, 1, 1] };

// ---------- 글자 ----------
let msgT = 0, knT = -9, knN = 0, kcP = 0; const msg = (t, cls = '', sub = '') => { const e = $('msg'); e.className = ''; e.innerHTML = t + (sub ? '<small>' + sub + '</small>' : ''); void e.offsetWidth; e.className = 'pop ' + cls; msgT = time; };
const plus = (t, x, y) => { const e = document.createElement('div'); e.className = 'plus'; e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 950); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const sk = (t, cls = '') => { const e = $('sk'); e.className = ''; e.textContent = t; void e.offsetWidth; e.className = 'pop ' + cls + (R && (R.karts[0].th < -.12 || pip && W > H && W < 1200) ? ' lf' : ''); };
const SAY = { spill: ['와장창!', '아이고 내 국밥!', '뚝배기 날아간다!', '김치 국물 튄다!', '5번 테이블 건데!', '라면 엎었다!'], sup: ['아슬아슬! 슝~', '버텼다! 슝~', '안 쏟았다! 슝~'], bump: ['덜컹! 와장창!'] };
const fmt = t => { t = Math.round(Math.round(t * 1000) / 10) / 100; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }, fmt1 = t => { const m = Math.floor(t / 60), s = Math.floor((t - m * 60) * 10) / 10; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

// ---------- 사건 → 소리·연출 ----------
function events() {
  for (const e of R.ev) {
    const k = e.k, me = k && k.me, v = k && V[k.id];
    if (e.e === 'spill') { FX.spill(k, e.dir);
      if (me) { GR.secs.hit('쟁반을 쏟았어요'); Snd.crash(3); vib([35, 25, 60]); shake = Math.max(shake, .34); if (!(GR.runsAll() < 3 && nS < 2)) plus('쨍그랑!', W * (.5 + e.dir * -.1), H * .42); const y = why(e, k); if (y || time - msgT > .55 || !$('msg').className.includes('red')) msg(e.by === 'bump' ? SAY.bump[0] : pick(SAY.spill), 'red', y); } else if (dist(k) < 26) Snd.crash(0); }
    else if (e.e === 'boost') { if (me) boosted(e, k); v.pop = e.weak ? .2 : e.by === 'tap' ? .5 : 1; if (!e.weak) FX.boost(k, e.sup || e.by === 'dash'); }
    else if (e.e === 'draft') { if (me && !(R.t < (R.airT || 0))) { R.airT = R.t + 14; if (!portrait && !GH) sk('바람 탔다!', 'air'); Snd.air(); } }
    else if (e.e === 'drift') { if (me) { nD++; nowS = -1; mark('drift'); Snd.drift(); vib(8); edge = 0; edge2 = 0; } }
    else if (e.e === 'land') { if (me) { Snd.land(); if (e.air > .4) shake = Math.max(shake, .16); if (state === 'race' && k.rw && e.air > .55 && msN < 4) msQ = R.t + .32; else if (e.rj && k.n > 0 && k.cool <= 0 && state === 'race' && !ltOk && ltN < 2) ltQ = R.t + .32; } v.sq = Math.min(.34, .16 + e.air * .2); FX.land(k, e.air); }
    else if (e.e === 'thud') { if (me && state === 'race') { Snd.thud(); vib(24); shake = Math.max(shake, .24); ltQ = msQ = 0; GR.secs.hit('공중에서 미리 눌렀어요'); sk(++thN < 4 ? '쿵! 닿는 순간에 톡' : '쿵!'); } }
    else if (e.e === 'soon' || e.e === 'on') banner(e.v, e.e === 'on');
    else if (e.e === 'off') { if (evOn === e.v) { evQ = null; $('evb').className = 'now'; } }
    else if (e.e === 'coin') { if (me) { Snd.clink(.16); vib(8); coinHud(k); const p = T.pt(e.c.s, e.c.d); for (let i = 0; i < 7; i++) FX.add({ k: 4, x: p.x, y: .8, z: p.z, vx: Math.sin(k.mh) * k.v * .7 + rr(-3, 3), vy: rr(1, 4), vz: Math.cos(k.mh) * k.v * .7 + rr(-3, 3), g: 9, l: rr(.3, .5), s: .3, a: .9, c: [1, .85, .35] }, p.y); } }
    else if (e.e === 'smash') { const p = T.pt(e.o.s, e.o.d); FX.knock(k, p.x, p.z, 'box'); if (me) { hitT = time; hitW = '물건을 들이받고'; Snd.knock('box', 1); vib(30); shake = Math.max(shake, .26); GR.secs.hit('쌓아 둔 물건을 들이받았어요'); if (e.o.k !== 'burr') msg('쿵! 우당탕', 'red'); } else if (dist(k) < 24) Snd.knock('box', .5); }
    else if (e.e === 'dud') { if (me) sk('헛손질! 천천히', 'air'); }
    else if (e.e === 'crash') { if (me) { hitT = time; hitW = '지나가던 것에 부딪혀'; Snd.bonk(); vib(45); shake = Math.max(shake, .32); msg('쿵! 핑그르르~', 'red'); GR.secs.hit('지나가던 것에 부딪혔어요'); } FX.wall(k, 0, 5); }
    else if (e.e === 'gap') { if (me) { hitT = time; hitW = '지붕 틈에 걸려'; Snd.bonk(); vib(40); shake = Math.max(shake, .3); msg('빨랫줄에 튕!', 'red'); GR.secs.hit('지붕 틈에 빠졌어요'); } FX.land(k); }
    else if (e.e === 'bump') { if (me) { Snd.bump(); shake = Math.max(shake, .22); } }
    else if (e.e === 'scrape') { if (me) { if (e.hard) Snd.wall(3); else Snd.scrape(); vib(e.hard ? 16 : 8); shake = Math.max(shake, e.hard ? .16 : .06); } FX.wall(k, e.sd, e.hard ? 3 : -1.5); }
    else if (e.e === 'wall') { if (me) { k.wlT = R.t; if (e.jar) GR.secs.hit('장독에 스쳤어요'); else if (e.vn > 3.4) GR.secs.hit('벽에 닿았어요'); if (e.jar || e.lost) sk(e.lost ? (e.jar ? '휘청! ' : '') + '덤 ' + e.lost + '개 와르르' : '휘청!'); Snd.wall(e.vn); vib(18); coinHud(k); shake = Math.max(shake, Math.min(.3, e.vn * .03)); } FX.wall(k, e.sd, e.vn); }
    else if (e.e === 'touch') { if (me || e.o.me) { const o = me ? e.o : k; o.seen = R.t; /* 숨긴 뒤차라도 닿는 순간에는 보여 준다 */ Snd.touch(e.j || 1); if (e.j > 1.5) vib(12); shake = Math.max(shake, .08); } }
    else if (e.e === 'slip') { if (me) { GR.secs.hit('그릇을 밟았어요'); Snd.slip(); vib([20, 20, 20]); msg('미끌!', 'red', e.by.me ? '' : e.by.name + ' 그릇을 밟았어요'); shake = Math.max(shake, .25); } else if (e.by.me) mirror(k, k.name + ', 미끌!'); FX.slip(k); }
    else if (e.e === 'pot') { if (me) { hitT = time; hitW = '냄비에 맞고'; Snd.bonk(); vib(45); shake = Math.max(shake, .3); msg('텅! 휘청~', 'red', e.by.name + '네 냄비가 날아왔어요'); } else if (e.by.me) { mirror(k, k.name + ', 냄비 모자!'); } }
    else if (e.e === 'knock') { const d = me ? 0 : dist(k); if (d < 22) Snd.knock(e.t, 1 - d / 24); if (me) { FX.knock(k, e.x, e.z, e.t); vib(16); shake = Math.max(shake, .22); } }
    else if (e.e === 'clink') { const d = Math.hypot(e.x - R.karts[0].x, e.z - R.karts[0].z); if (d < 20) Snd.clink(.07 * (1 - d / 24)); }
    else if (e.e === 'load') { if (me) { if (e.lap > 1) mark('lap'); Snd.load(e.add); msg('<b>' + (e.lap === CFG.LAPS ? '막판 주문! ' : '주문 추가! ') + '<i>' + e.n + '층</i></b>', 'ord', split()); if (e.lap === CFG.LAPS) Snd.music(true, true); } }
    else if (e.e === 'lap') { if (me) mark('lap'); if (me) msg(e.lap + '바퀴', '', split()); }
    else if (e.e === 'finish') { if (me) finish(); }
  }
  R.ev.length = 0;
}
// 부스터 넷을 귀와 눈으로 가른다: 슝(작게) · 아슬아슬(크게) · 딱!(가장 크게) · 톡/출발 대시(카트 옆 작은 글)
function boosted(e, k) {
  if (e.by === 'tap') { Snd.tap(); vib(10); sk('톡!', 'tap'); return; } if (e.by === 'dash') { Snd.boost(true); vib(24); sk('출발 대시!', 'best'); shake = Math.max(shake, .14); return; }
  if (e.sup) nN++;
  if (e.weak) { if ((k.wk = (k.wk || 0) + 1) < 4) sk(e.rh ? '톡은 한 번만!' : '발판 위에서 톡!'); return; } if (e.by === 'pad') { Snd.boost(!!e.hi || e.n > 2); vib(e.hi ? 26 : 14); sk(e.n > 1 ? '이어 밟기 ' + e.n + '!' : e.tp ? '발판 톡!' : '버티며 밟기!', e.n > 1 || e.hi ? 'best' : 'tap'); return; } if (e.by === 'land') { ltQ = msQ = 0; ltOk = 1; Snd.tap(); vib(18); sk('착지 톡!', 'best'); return; } if (e.by === 'coin') { Snd.boost(true); vib(26); sk('꾸러미 부스터!', 'best'); shake = Math.max(shake, .12); return; }
  Snd.boost(e.sup, e.best); vib(e.best ? 40 : e.sup ? 24 : 12); if (!e.sup) { if (!NP.on && GR.runsAll() < 2 && (k.wk2 = (k.wk2 || 0) + 1) < 4) msg('슝!', 'yel', nowS >= 0 ? '' : k.dT > 2 ? '더 세게 꺾으면 슝이 길어져요' : '조금 더 버티면 더 길게'); return; } // 첫 두 판은 작은 부스터도 해냈다고 알려 준다
  const n = k.run, more = n > 2 ? n + '연속 ' + pick(['시장이 술렁술렁', '배달의 달인', '떡집 할매도 기립']) : ''; if (e.best) msg('딱! 슝~', 'best', more || '쓰러지기 직전에 놓았어요'); else msg(n > 1 ? n + '연속 슝~' : pick(time - knT < 1.2 ? SAY.sup.slice(0, 2) : SAY.sup), 'yel', more && ''); shake = Math.max(shake, e.best ? .2 : .1);
}
const LATE = { march: 3.6, train: 3.6 }; let evOn = null, evQ = null, thN = 0, ltQ = 0, ltN = 0, ltOk = 0, airH = 0, msQ = 0, msN = 0; // 행렬과 전철은 눈앞에 올 때 알린다. 게임 시간으로 재서 멈췄다 돌아와도 어긋나지 않는다
function banner(v, on) { evOn = v; if (on === true && LATE[v.k]) { evQ = { t: R.t + LATE[v.k], f: () => banner(v, 1) }; return; } const e = $('evb'); e.innerHTML = '<b>' + (on ? '' : '곧! ') + v.name + '</b><span>' + v.tip + '</span>'; e.className = on ? 'on now' : 'on'; evQ = on ? { t: R.t + 3.2, f: () => { e.className = 'now'; } } : null; if (on) Snd.load(1); else Snd.edge(); }
const coinHud = k => { const l = $('cn').children; for (let i = 0; i < 3; i++) l[i].className = i < (k.coin || 0) ? 'on' : ''; };
const dist = k => Math.hypot(k.x - R.karts[0].x, k.z - R.karts[0].z);
function split() { if (GP) { const d = gapT(); return d === null ? '' : Math.abs(d) < .05 ? par(GH.l) + ' 나란히' : than(GH.l) + Math.abs(d).toFixed(1) + '초 ' + (d < 0 ? '빠름' : '늦음'); } const l = R.karts[0].laps; if (!best || !best.laps || !l.length || best.laps.length < l.length) return ''; const d = l[l.length - 1] - best.laps[l.length - 1]; return Math.abs(d) < .005 ? '내 최고와 같은 빠르기' : '내 최고보다 ' + (d < 0 ? Math.abs(d).toFixed(2) + '초 빠름' : d.toFixed(2) + '초 늦음'); }
// 코스마다 처음 두 판만, 그 코스에서 배우는 기술을 때맞춰 한 줄로: 초급 = 꺾으며 드리프트·아슬아슬할 때 놓기, 중급 = 톡 부스터, 고수 = 딱 놓기
let edge = 0, edge2 = 0, nD = 0, nN = 0, nT = 0, tipT = '', nS = 0, spT = -9, nowS = -1, hitT = -9, hitW = ''; // nD 꺾으며 시작한 드리프트, nN 때맞춰 놓은 번호, nS 쏟은 까닭을 말한 번호: 말한 횟수가 아니라 해낸 횟수를 센다
let tipAt = -9; const HOT = t => t.startsWith('지금') || t.startsWith('손'); function tip(t) { if (t === tipT || (tipT && state === 'race' && !HOT(t) && !(tipT.startsWith('조금') && !R.karts[0].drift) && time - tipAt < .6)) return; tipT = t; tipAt = time; if (t) $('tip').textContent = t; $('tip').className = t ? (HOT(t) ? 'on now' : 'on') : ''; $('dr').classList.toggle('blink', t.startsWith('손') || t.includes(BTN)); }
const BTN = Q.phone ? '드리프트' : '스페이스';
function coach() {
  if (GR.runsAll() > 3 || bot || NOTOWER) return; const k = R.karts[0], q = Math.max(k.peak, Math.abs(k.th)), n = GR.runsAll();
  if (n > 1 && !k.drift && !k.tapped && k.rel < CFG.tapB && nT < 8) { if (!tipT.startsWith('지금')) nT++; tip('지금 톡!'); return; }
  if (k.drift) { const now = k.peak >= CFG.superQ; if (now) { if (nowS < 0 && k.dT > .3 && $('msg').className.includes('yel')) $('msg').className = 'gone'; nowS = k.dT; } if (nN >= 4) { tip(''); return; } tip(k.dT > 2.2 ? '손 떼세요!' : now ? '지금 놓기!' : k.dT < 2 && k.lap < 2 && nN < 3 ? '조금만 더 버티기' : ''); return; }
  if (nN < 3 && (k.lap < 2 || !nN) && nD < 16 && k.v > 14 && k.boost <= 0 && Math.abs(T.angle(k.s + 4, 18)) > .4) { tip('꺾으면서 ' + BTN + '!'); return; }
  if (n > 1 && R.t > .4 && R.t < 3.4) { tip('놓은 뒤 방향 풀고 ' + BTN + ' 톡!'); return; } tip('');
}
// 처음 하는 사람은 왜 쏟았는지 모른다: 첫 세 판 동안 두 번까지 까닭과 할 일을 한 줄로
function why(e, k) { spT = time; if (GR.runsAll() > 2 || NP.on || nS > 1) return ''; const t = time - hitT < .6 ? hitW + ' 쏟았어요' : e.by === 'bump' ? '기운 채로 턱을 넘었어요' : e.by === 'land' ? '기운 채로 내려앉았어요' : k.dT > .9 ? '너무 오래 버텼어요. ‘지금 놓기!’ 때 손을 떼세요' : R.t - (k.wlT || -9) < .3 ? '벽에 부딪혔어요' : k.n > 2 ? '층이 높으면 빨리 기울어요. 더 짧게!' : '너무 세게 꺾었어요. 조금 더 짧게!'; nS++; pip = null; $('mir').style.display = 'none'; return t; }
function mirror(k, t) { if (time - spT < 2.4 && GR.runsAll() < 3 && nS) return;  pip = { k, t: 1.9 }; $('msg').className = 'gone'; $('mt').textContent = t; $('mir').style.display = 'block'; Snd.bonk(); }

// ---------- 한 판 ----------
const swZ = () => { const o = R.karts[0], s = ((o.s % T.L) + T.L) % T.L; return o.y > .1 || T.swell.some(w => s > w.s0 - 14 && s < w.s1 + 6); }; // 너울·뜬다리 위와 공중에서는 거울을 띄우지 않는다
function peek(k) { /* 안 보이는 뒤차가 콩 박았을 때: 옆에서 본 거울 1.1초 + 내 꽁무니에 불꽃 */
  pip = { k, t: 1.1, side: 1 }; $('mt').textContent = k.name + ', 뒤에서 콩!'; $('mir').style.display = 'block';
  const o = R.karts[0], fx = Math.sin(o.mh), fz = Math.cos(o.mh);
  for (let i = 0; i < 9; i++) FX.add({ k: 2, x: o.x - fx * 1.3, y: .5 + Math.random() * .4, z: o.z - fz * 1.3, vx: fx * o.v * .5 + (Math.random() - .5) * 7, vy: 1 + Math.random() * 3, vz: fz * o.v * .5 + (Math.random() - .5) * 7, g: 15, l: .3 + Math.random() * .25, s: .05, st: 7, c: [1, .78, .3] }, o.yg);
}
let ltL = 0, swIn = 0; // 너울·뜬다리에 막 올라탔나(소리 한 번)
let rfC = 0; /* 뜬다리에서 물러선 정도. 새 판은 늘 보통 거리에서 */ function setup(pose) { R = newRace(T); rfC = 0; R.tower = !NOTOWER; GR.secs.reset(); GR.ghost.clear(); gN = 0; GH = !pose && !NP.on ? GR.shade(ci) : null; gS = -9; gQ = 0; gG = null; GP = GH ? path(GH.p) : null; gA = 0; if (pose) GR.warm(ci); nD = nN = nT = nS = 0; spT = -9; tipAt = -9; tip(''); if (pose) (portrait ? [] : [[15, 1.2], [10.2, 4.6], [6.6, 2.4], [3.2, 5]]).forEach(([s, d], i) => { const p = T.pt(s, d); Object.assign(R.karts[i], { x: p.x, z: p.z, yg: p.y, h: p.h + [-.12, .1, -.05, 0][i], mh: p.h + [-.12, .1, -.05, 0][i], s, idx: T.at(s) }); }); V.forEach((v, i) => { v.n = R.karts[i].n; v.tier = []; v.hist = new Float32Array(HN); v.hi = 0; v.c = new Float64Array(NF); v.p = new Float64Array(NF); v.q = new Float64Array(NF); v.snap = true; v.sh = 1; v.sq = v.roll = 0; v.pot.visible = false; }); ringT = 9; knT = -9; knN = kcP = 0; for (const v of V) { v.an = null; v.pop = 0; } FX.clear(); if (PH) PH.reset(R); pip = null; $('mir').style.display = 'none'; over = false; shake = edge = edge2 = 0; camH = R.karts[0].mh; bst = pre = laneX = laneZ = 0; hN = RULE.tiers[0]; camF = 0; camG = R.karts[0].yg; if (world) { world.stuff.reset(); EV.reset(R); } R.karts.forEach((k, i) => pose1(k, V[i], DT)); camSnap = true; camTick(DT); for (const v of V) v.p.set(v.c); acc = 0; }
function start(n) { sfL = sfD = sfN = sfB = sfT = sfO = 0; thN = ltQ = ltN = ltOk = airH = ltL = msQ = msN = 0;
  if (want >= 0) { if (n !== 1) { book = 1; return; } const w = want; want = -1; if (w === ci) $('sw').classList.add('off'); else if (!applyCourse(w)) return; } if (gone3d()) { if (n === 1) late = 1; stuck(LOST); return; } if (n !== 1 && NP.busy) { NP.enter(); return; } if (n === 1) { retry = false; $('pause').classList.add('off'); }
  if (sw) return; mark('go'); GR.shut(); Snd.init(); setup(); state = 'count'; count = retry ? 1.7 : 2.4; swoop = retry ? 0 : 1; lastBeep = 9; $('title').classList.add('off'); $('bill').classList.add('off'); $('hud').classList.remove('off'); $('re').classList.remove('off'); Snd.music(true, false); if (retry) { lastBeep = 3; msg('준비'); Snd.count(false); } const gk = GH && !NP.on ? GH.bot ? 1 : GH.l === '내 최고' ? 2 : 4 : 0; if (gk && !GR.seen(gk)) tip(GH.bot ? '분홍 그림자는 컴퓨터가 달린 기록!' : '파란 그림자는 ' + (gk === 2 ? '내 최고 기록!' : GH.l + '!')); else if (!GR.runsAll()) tip(Q.phone ? '왼손으로 꺾고, 오른손으로 드리프트' : '← → 꺾기, 스페이스 드리프트'); else if (GR.runs(ci) < 3 || !GR.dashed) tip('‘출발!’에 맞춰 ' + BTN + ' 톡!'); else if (GH && !NP.on) tip(GH.bot ? '연습용 그림자 · 컴퓨터가 달린 ' + GH.g + ' 기록' : '함께 달릴 그림자 · ' + GH.l); retry = true; ks.v = 0; camSnap = true; camTick(DT); coinHud(R.karts[0]); evQ = evOn = null; $('evb').className = ''; $('sk').className = '';
}
let lastBeep = 9;
function finish() {
  if (NP.on) { NP.mine(); return; }
  GR.secs.tick(R); state = 'end'; pip = null; $('mir').style.display = 'none'; vib(40); over = true; endT = time; tip(''); evQ = null; $('evb').className = ''; const res = results(R), me = res.find(r => r.me), k = R.karts[0]; lastRes = res; mark(GR.runsAll() ? 'again' : 'fin'); NP.on || mark(frames()); const G = GR.finish(ci, me, k); best = GR.best(ci);
  Snd.music(false); Snd.finish(G.nb || G.up); tip(''); msg('배달 도착!', 'yel');
  $('bp').innerHTML = '<div class="pads">' + G.slip + '</div><div class="act"><button class="go" type="button" id="again">다시 배달' + (Q.phone ? '' : '<small>Enter</small>') + '</button><div class="two">' + (GR.openDay() ? '<button type="button" id="totd">오늘의 주문서</button>' : '') + '<button type="button" id="tocs">다른 맵</button></div>' + (GR.saved() || (GR.runsAll() > 1 && !G.stamp) ? '' : '<p class="hint">5락실 프로필을 만들면 휴대폰을 바꿔도 기록이 남아요</p>') + '</div>';
  setTimeout(() => { if (state !== 'end') return; $('hud').classList.add('off'); $('re').classList.add('off'); $('bill').classList.remove('off'); $('again').onclick = () => start(); $('tocs').onclick = toTitle; if ($('totd')) $('totd').onclick = () => { toTitle(); pickCourse(GR.today()); }; if (G.up) setTimeout(() => Snd.finish(true), 500); }, DEBUG ? 1 : 900);
}
function bandOff() { evQ = evOn = null; $('evb').className = ''; }
function tall() { if (state === 'title' && portrait && world && !world.X.TALL && want < 0 && !sw) applyCourse(ci); } // 가로로 연 PC 창을 세로로 좁히면 머리 위 문·줄을 세로 카메라보다 높게 다시 짓는다
function toTitle() { state = 'title'; retry = false; bandOff(); setup(true); for (const i of ['hud', 're', 'bill', 'pause']) $(i).classList.add('off'); $('title').classList.remove('off'); GR.title(); tall(); }

// ---------- 코스 바꾸기 ----------
// 시장을 코스 길에 맞춰 다시 짓는다. 무늬·하늘 그림은 한 번만 받는다. 짓는 동안(1~2초) 덮개를 보인다
let WG = null, sw = 0, mk = null, EV = null;
// 옛 맵의 모양·그림은 새 맵을 짓기 전에 비운다(약한 폰은 두 맵을 한꺼번에 못 든다). 재질은 새 맵을 한 번 그린 뒤 비워 셰이더를 이어 쓴다
function clearWorld(old) { const M = new Set(); scene.remove(old); old.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map && m.map !== mk.atlas) m.map.dispose(); M.add(m); } if (o.isLight && o.shadow) o.shadow.dispose(); }); requestAnimationFrame(() => requestAnimationFrame(() => M.forEach(m => m.dispose()))); }
function applyCourse(i) {
  sw++; try { ci = i; T = buildTrack(COURSES[i]); best = GR.best(i); GR.set(i); MP = null; if (PH) PH.free(); if (WG) clearWorld(WG); mk(); setup(state === 'title' || state === 'load'); PH.load(); } catch (e) { console.error(e); stuck('맵을 열지 못했어요.'); return false; }
  sw = 0; okCi = i; $('sw').classList.add('off'); return true;
}
let want = -1, book = 0; function pickCourse(i) { book = 0; // book = 맵을 여는 사이에 누른 출발: 열리면 바로 달린다
  if (state !== 'title' || want === i || (i === ci && want < 0)) return; want = i; GR.set(i); $('sw').classList.remove('off'); $('swt').textContent = COURSES[i].name + ' 여는 중…';
  setTimeout(() => { if (want !== i) return; want = -1; if (state !== 'title') return; const go = book; book = 0; if (i === ci) $('sw').classList.add('off'); else if (!applyCourse(i)) return; if (go && !NP.busy) start(); }, 60);
}

// ---------- 조작 ----------
const key = {}, tap = {}, ks = { v: 0 }; const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyX: 'd', ArrowDown: 'b', KeyS: 'b' };
addEventListener('keydown', e => { const fb = document.activeElement; if ((e.code === 'Enter' || (e.code === 'Space' && state === 'title')) && (state === 'title' || state === 'end') && fb && fb.matches('button:focus-visible')) return; /* 탭으로 고른 단추는 그 단추를 누른다 */ const m = KM[e.code]; if (m) { key[m] = 1; if (!e.repeat) tap[m] = 1; e.preventDefault(); } if (e.repeat) return; if (e.code === 'Enter' || (e.code === 'Space' && state === 'title')) { e.preventDefault(); if (state === 'title') start(); else if (state === 'end' && time - endT > .45) start(); else if (state === 'pause') resume(); } if (state === 'title' && !NP.busy && /^(Digit|Numpad)\d$/.test(e.code)) $('cs').children[(+e.code.slice(-1) + 9) % 10].click(); if (state === 'title' && !NP.busy && want < 0 && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) $('cs').children[(ci + (e.code === 'ArrowRight' ? 1 : 9)) % 10].click(); if (e.code === 'KeyR') again(); if (e.code === 'KeyM') mute(); });
addEventListener('keyup', e => { const m = KM[e.code]; if (m) key[m] = 0; });
const clearKeys = () => { for (const k in key) key[k] = tap[k] = 0; pad.id = null; pad.on.clear(); pad.set(0); drT.clear(); $('dr').className = ''; };
// 휴대폰 꺾기: 막대 가운데에서 멀수록 세게. 톡 누르기만 해도 3분의 1은 꺾인다. 끝을 넘겨 끌면 가운데가 손가락을 따라와서 반대로 꺾기가 빠르다.
const pad = { id: null, v: 0, cx: 0, r: 64, on: new Map(), set(v, x = 0) { pad.v = v; $('pl').className = v > 0 ? 'on' : ''; $('pr').className = v < 0 ? 'on' : ''; $('pk').style.transform = 'translateX(' + x.toFixed(1) + 'px)'; $('pk').className = v ? 'on' : ''; } }; const drT = new Set();
{ const p = $('padz'), move = (x, down) => { let d = x - pad.cx; const lim = pad.r + 12; if (Math.abs(d) > lim) { pad.cx = x - Math.sign(d) * lim; d = Math.sign(d) * lim; } const a = Math.abs(d); if (a < 5 && !down) { pad.set(0, d); return; } pad.set((d <= 0 ? 1 : -1) * Math.min(1, .34 + .66 * Math.max(0, a - 5) / (pad.r - 5)), clamp(d, -pad.r, pad.r)); };
  const grab = (id, x) => { const r = $('pad').getBoundingClientRect(); pad.id = id; pad.r = r.width * .31; pad.cx = r.left + r.width / 2; move(x, true); };
  const up = e => { pad.on.delete(e.pointerId); if (pad.id === e.pointerId) { const left = [...pad.on].pop(); if (left) grab(left[0], left[1]); else { pad.id = null; pad.set(0); } } };
  p.addEventListener('pointerdown', e => { e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch (x) { /* 잡기 실패해도 누름은 된다 */ } pad.on.set(e.pointerId, e.clientX); grab(e.pointerId, e.clientX); }); p.addEventListener('pointermove', e => { if (!pad.on.has(e.pointerId)) return; pad.on.set(e.pointerId, e.clientX); if (pad.id === e.pointerId) move(e.clientX); }); p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  const d = $('dr'), z = $('drz'), du = e => { drT.delete(e.pointerId); if (!drT.size) d.classList.remove('on'); }; z.addEventListener('pointerdown', e => { e.preventDefault(); drT.add(e.pointerId); tap.d = 1; d.classList.add('on'); try { z.setPointerCapture(e.pointerId); } catch (x) { /* 위와 같음 */ } }); z.addEventListener('pointerup', du); z.addEventListener('pointercancel', du); }
addEventListener('contextmenu', e => e.preventDefault());
let sure = 0; function again() { if (state === 'end') { if (time - endT > .45) start(); return; } if (state !== 'race' && state !== 'count') return; if (time < sure) { sure = 0; $('re').classList.remove('sure'); start(); return; } sure = time + 2; $('re').classList.add('sure'); setTimeout(() => $('re').classList.remove('sure'), 2000); }
$('re').onclick = () => { again(); $('re').blur(); }; $('go').onclick = () => { if (state === 'title') start(); }; $('sw').onclick = e => { const b = $('go').getBoundingClientRect(); if (want >= 0 && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) book = 1; };
const ICON = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>' };
function mute() { Snd.init(); Snd.toggle(); $('snd').innerHTML = Snd.muted ? ICON.off : ICON.on; } $('snd').onclick = () => { mute(); $('snd').blur(); }; $('snd').innerHTML = Snd.muted ? ICON.off : ICON.on;
let was = ''; function hold() { clearKeys(); if (NP.on) { if (document.hidden) { NP.hide(); Snd.music(false); Snd.frame({ v: 0, boost: 0, th: 0 }, false); } return; } if (state === 'race' || state === 'count') { was = state; state = 'pause'; $('pause').classList.remove('off'); Snd.music(false); Snd.frame({ v: 0, boost: 0, th: 0 }, false); } }
function resume() { if (state !== 'pause') return; if (gone3d()) { stuck(LOST); return; } $('pause').classList.add('off'); state = was; Snd.init(); Snd.music(true, R.karts[0].lap >= 3); }
$('cont').onclick = resume; addEventListener('blur', () => clearKeys()); document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); else { NP.show(); if (NP.on && (state === 'race' || state === 'count')) { Snd.init(); Snd.music(true, R.karts[0].lap >= 3); } } });
for (const e of ['pointerup', 'keydown']) addEventListener(e, () => Snd.init(), true); // 소리는 손을 댄 순간에만 켤 수 있다: 같이 하기는 출발이 손짓이 아니고, 앱을 바꿨다 오면 멈춰 있다
// 게임패드(꽂혀 있을 때만): 왼쪽 막대·십자 = 꺾기, A·오른쪽 방아쇠 = 드리프트, B·왼쪽 방아쇠 = 멈춤, 시작 단추 = 출발
let gpOn = false, gpGo = false; const gp = { s: 0, d: false, b: false }; addEventListener('gamepadconnected', () => { gpOn = true; }); addEventListener('gamepaddisconnected', () => { gpOn = false; gp.s = 0; gp.d = gp.b = false; });
function gamepad() { if (!gpOn) return; let g = null; try { for (const q of navigator.getGamepads()) if (q && q.connected) { g = q; break; } } catch (e) { return; } if (!g) { gp.s = 0; gp.d = gp.b = false; return; } const B = i => { const b = g.buttons[i]; return !!b && (b.pressed || b.value > .4); }, x = g.axes[0] || 0, a = Math.abs(x); gp.s = B(14) ? 1 : B(15) ? -1 : a > .14 ? -Math.sign(x) * Math.pow((Math.min(1, a) - .14) / .86, 1.25) : 0; gp.d = B(0) || B(7) || B(5); gp.b = B(1) || B(6); const go = B(9) || (B(0) && state !== 'race' && state !== 'count'); if (go && !gpGo) { if (state === 'title' || (state === 'end' && time - endT > .45)) start(); else if (state === 'pause') resume(); } gpGo = go; }
function read() { const l = key.l || tap.l, r = key.r || tap.r, k = keySteer(ks, l, r, DT); inp.steer = clamp(k + pad.v + gp.s, -1, 1); inp.dir = l && !r ? 1 : r && !l ? -1 : 0; inp.drift = !!(key.d || tap.d) || drT.size > 0 || gp.d; inp.brake = !!key.b || gp.b; tap.l = tap.r = tap.d = tap.b = 0; }

// ---------- 그리기 ----------
// 규칙은 1초에 60번, 그림은 화면 주사율대로. 걸음마다 '그릴 값'을 적어 두고(앞 걸음 p, 이번 걸음 c) 그 사이를 이어서 그린다(q).
const NF = 11, HN = 16, X = 0, Y = 1, Z = 2, YAW = 3, MH = 4, SL = 5, TH = 6, PT = 7, ST = 8, SHOW = 9, GR2 = 10;
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), mt = new THREE.Matrix4(), hv = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3();
const put = (m, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s, s));
const ex = (r, dt) => 1 - Math.exp(-r * dt), mix = (a, b, u) => a + (b - a) * u, mixA = (a, b, u) => a + wrap(b - a) * u, ez = u => u * u * (3 - 2 * u);
// 한 걸음: 자리·방향·탑 자취(차체와 배달꾼 몸짓은 anim.js 가 그릴 때 만든다)
function pose1(k, v, dt) {
  const c = v.c; v.p.set(c);
  const o0 = R.karts[0]; let near = 1;
  if (!k.me) { // 카메라와 내 카트 사이에 든 뒤차는 화면 아래 구석을 쟁반 탑으로 덮으므로 부드럽게 지운다(뒤차 거울에는 그대로 보인다). 출발 때 카메라가 도는 동안에는 가까운 것만 지우다가 자리를 잡으며 넓힌다
    const cd = Math.hypot(k.x - CC[0], k.z - CC[2]), back = (k.x - o0.x) * Math.sin(camH) + (k.z - o0.z) * Math.cos(camH) < -.4, side = Math.abs((k.x - o0.x) * Math.cos(camH) - (k.z - o0.z) * Math.sin(camH)), nb = portrait ? 6.9 : 5.6, lim = swoop > 0 ? mix(nb, 3.4, ez(swoop)) : nb; let block = state !== 'title' && state !== 'load' && (state === 'end' ? cd < 4.4 : cd < Math.max(3.4, v.sh < .5 ? lim + .5 : lim) || (back && cd < 6.4 && side < 1.5)); if (block && cd > 3.4 && state === 'race' && R.t - (k.seen ?? -9) < .4) { if (back && side < 1.5) { if (!pip && v.sh < .5 && !swZ()) peek(k); } else { block = false; v.sh = Math.max(v.sh, .5); } } v.sh = clamp(v.sh + (block ? -dt : dt) * 7, 0, 1); /* 바로 뒤에서 닿으면 그 차를 그리는 대신(내 카트를 덮는다) 거울과 불꽃으로 알린다 */ near = ez(v.sh); }
  const spin = k.spin > 0 ? (1 - k.spin / .62) * TAU * (k.id % 2 ? 1 : -1) : 0;
  v.hi = (v.hi + 1) % HN; v.hist[v.hi] = k.th;
  if (k.n > v.n) for (let i = v.n; i < k.n; i++) v.tier[i] = { y: 1.15 + (i - v.n) * .6, p: 0, v: 0 }; v.n = k.n;
  for (let i = 0; i < k.n; i++) { const t = v.tier[i]; if (!t || !(t.y > 0 || t.p > 0)) continue; t.p = t.y; if (t.y <= 0) continue; t.v -= 26 * dt; t.y += t.v * dt; if (t.y <= 0) { t.y = 0; if (k.me) Snd.clink(.1); } }
  c[X] = k.x; c[Y] = k.yg + k.y; { const s = ((k.s % T.L) + T.L) % T.L, hd = Math.cos(wrap(k.h - T.h[k.idx])), g = (T.g[k.idx] + (T.rampAt(s + .6, k.d || 0) - T.rampAt(s - .6, k.d || 0)) / 1.2) * hd, w = k.y > .05 ? clamp((k.vy || 0) * .03, -.3, .25) : clamp(g, -.35, .35); v.gr = (v.gr || 0) + (w - (v.gr || 0)) * ex(k.y > .05 ? 5 : 13, dt); c[GR2] = v.gr; } c[Z] = k.z; c[YAW] = k.h + spin; c[MH] = k.mh + spin; c[SL] = k.slip; c[TH] = k.th; c[PT] = k.pitch; c[ST] = k.st; c[SHOW] = near;
  if (v.snap || Math.abs(c[X] - v.p[X]) + Math.abs(c[Z] - v.p[Z]) > 4) { v.p.set(c); v.snap = false; }
}
function blend(v, al) { const a = v.p, b = v.c, q = v.q; for (let i = 0; i < NF; i++) q[i] = a[i] + (b[i] - a[i]) * al; q[YAW] = mixA(a[YAW], b[YAW], al); q[MH] = mixA(a[MH], b[MH], al); }
let AIR = null; function airRing() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgba(34,20,10,.3)'; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,24,12,.5)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 111, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,250,232,.96)'; g.lineWidth = 15; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); const q = new THREE.PlaneGeometry(3.7 * KS, 3.7 * KS); q.rotateX(-Math.PI / 2); const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); o.renderOrder = 4; o.visible = false; scene.add(o); return o; } // 떠 있는 동안 내 카트 밑 길바닥에 그리는 고리: 높이 뜰수록 넓고, 내려앉으며 카트 크기로 조여든다(착지 톡 박자)
let PH = null, PR = null, fdt = 0, BL = null; function blobs() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 8, 32, 32, 32); r.addColorStop(0, 'rgba(40,22,12,.5)'); r.addColorStop(1, 'rgba(40,22,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), q = new THREE.PlaneGeometry(2.7 * KS, 3.4 * KS); q.rotateX(-Math.PI / 2); BL = V.map(() => { const o = new THREE.Mesh(q, m); o.visible = false; scene.add(o); return o; }); }
function drawKart(k, v, al, full) {
  const q = v.q, near = full || k.me ? 1 : q[SHOW], th = q[TH], t0 = tNow; if (!k.me) { v.root.scale.setScalar((.8 + .2 * near) * KS); v.root.visible = near > .45; }
  v.root.position.set(q[X], q[Y], q[Z]); v.root.rotation.set(-Math.atan(q[GR2]), q[YAW], 0, 'YXZ');
  const kv = v.src === k ? v.kv : (v.src = k, v.kv = Object.create(k)); kv.th = th; kv.st = q[ST]; kv.pitch = q[PT]; if (!full && v.root.visible) pose(kv, v, fdt, t0, { title: state === 'title' });
  const a = clamp(Math.abs(th), 0, 1.15), sq = v.an ? clamp(-v.an.sq.x, -.16, .26) : 0;
  if (k.me) { const a = state === 'race' ? clamp((k.y - .1) * 5, 0, 1) : 0; if (a > 0 && !AIR) AIR = airRing(); if (AIR) { AIR.visible = a > 0; if (a > 0) { AIR.position.set(q[X], k.yg + .09, q[Z]); AIR.rotation.set(-Math.atan(T.g[k.idx] * Math.cos(wrap(k.h - T.h[k.idx]))), q[YAW], 0, 'YXZ'); AIR.scale.setScalar(1 + Math.min(1.5, k.y * 1.3)); AIR.material.opacity = a * .9; } } }
  if (BL && !Q.shadow) { const b = BL[k.id]; b.visible = near > .5; b.position.set(q[X], k.yg + .05, q[Z]); b.rotation.set(-Math.atan(q[GR2]), q[YAW], 0, 'YXZ'); }
  v.root.updateMatrixWorld(true);
  // 쟁반 탑: 위층일수록 조금 전 기울기를 따라간다(채찍처럼 휜다). 늦는 정도는 주사율과 상관없다.
  hv.set(0, .47, 0).applyMatrix4(v.head.matrixWorld); if (!R.tower || near <= .45) return;
  put(m0, hv.x, hv.y, hv.z, q[MH] + q[SL] * .3, near * KS);
  const n = k.n, phi = .98 + (7 - n) * .03, rdy = k.drift && k.peak >= CFG.superQ, hot2 = rdy && k.peak >= CFG.bestQ, hot = rdy ? .72 + (hot2 ? .5 : .28) * Math.sin(t0 * (hot2 ? 60 : 26)) : k.drift ? 0 : clamp((a - .8) / .3, 0, .5); let px = 0, py = .02, pz = 0, pa = 0, pp = 0;
  for (let i = 0; i < n; i++) {
    const f = (i + 1) / n, d = Math.min(HN - 2, i * .8 + 1 - al), di = Math.floor(d), h0 = v.hist[(v.hi - di + HN) % HN], h1 = v.hist[(v.hi - di - 1 + HN * 2) % HN], t = h0 + (h1 - h0) * (d - di), jit = Math.max(0, a - .45) * .075, A = clamp(t * phi * Math.pow(f, .75) + (k.wc || 0) * 1.15 * Math.pow(f, 1.5) + Math.sin(t0 * 39 + i * 1.9) * jit, -.95, .95), Pt = clamp(q[PT] * .55 * f, -.4, .4);
    if (i) { px += Math.sin(pa) * .34; py += Math.cos(pa) * .34; pz += Math.sin(pp) * .34; } pa = A; pp = Pt;
    const tr = v.tier[i], dy = Math.abs(Math.sin(t0 * 33 + i)) * jit * .35 + sq * .3 * f + (tr ? mix(tr.p, tr.y, al) : 0);
    m1.multiplyMatrices(m0, put(mt, px, py + dy, pz, 0, 1, Pt, -A)); D.add(0, m1, i + k.seat, hot);
    for (let j = 1; j < 4; j++) { const an = i * .95 + j * 2.094, sl = Math.sin(A) * .13; m2.multiplyMatrices(m1, put(mt, Math.cos(an) * .31 + sl, .015, Math.sin(an) * .31, an + i)); D.add(1 + ((i + j) % 4), m2); }
  }
}
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
function drawDebris(al) { for (const d of R.deb) { const o = d.px !== undefined, x = o ? mix(d.px, d.x, al) : d.x, y = o ? mix(d.py, d.y, al) : d.y, z = o ? mix(d.pz, d.z, al) : d.z; if (state !== 'title' && Math.abs(x - cam.position.x) + Math.abs(y - cam.position.y) + Math.abs(z - cam.position.z) < 3.6) continue; const s = (d.dead ? Math.max(.01, 1 - d.dead / .45) : 1) * 1.2 * KS; if (d.q) { _s.setScalar(s); D.add(d.type, mt.compose(_p.set(x, y, z), qa.fromArray(d.pq).slerp(qb.fromArray(d.q), al), _s), R.karts[d.own].seat + 1); continue; } D.add(d.type, put(mt, x, y, z, o ? mix(d.pa, d.a, al) : d.a, s, d.rest && d.type === 0 ? 0 : o ? mix(d.pb, d.b, al) : d.b), R.karts[d.own].seat + 1); } }
// 내 최고 기록의 그림자: 푸른 유리 같은 카트가 그때 그대로 달린다
let GL = null; const GA = { value: 1 };
const GC = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() } }; let GP = null, gA = 0, gL = '', gS = 9, gQ = 0, gG = null;
// 그림자와 몇 초 차이인가(+ 늦음, - 빠름): 내가 지금 있는 자리를 그림자가 지나간 때와 견준다
function gapT() { if (!GP || !R.go || R.karts[0].fin) return null; const p = R.karts[0].prog - k0, n = GP.length; if (p < 3) return null; while (gQ < n - 1 && GP[gQ + 1] < p) gQ++; while (gQ > 0 && GP[gQ] > p) gQ--; if (gQ >= n - 1) return null; const a = GP[gQ], b = GP[gQ + 1]; return gN / 60 - (gQ + clamp((p - a) / Math.max(.01, b - a), 0, 1)) / 10; }
const par = t => t + (t === '연습용' ? '과' : '와'), than = t => (t === '내 최고' ? '내 최고보다 ' : t + '보다 ');
// 그림자가 출발부터 달린 거리(0.1초마다). '앞질렀다!'를 알리는 데만 쓴다
function path(p) { const n = p.length / 4, o = new Float32Array(n); let i = T.at(R.karts[0].s), a = 0; for (let j = 0; j < n; j++) { const x = p[j * 4] / 20, z = p[j * 4 + 1] / 20; let bd = 1e9, bq = 0; for (let q = -12; q <= 24; q++) { const c = (i + q + T.N) % T.N, d = (x - T.x[c]) ** 2 + (z - T.z[c]) ** 2; if (d < bd) { bd = d; bq = q; } } i = (i + bq + T.N) % T.N; a += j ? bq * T.ds : 0; o[j] = a; } return o; }
function passed() { const k = R.karts[0]; if (!GP || state !== 'race' || gA > (k.lap > 1 ? 5 : 3)) return; /* 마지막 바퀴 역전은 한 번 남겨 둔다 */ const i = Math.floor(gN / 6); if (i < 20 || i >= GP.length) return; const d = k.prog - k0 - GP[i]; if (gA % 2) { if (d > 2.5) { gA++; sk('앞질렀다!'); } } else if (d < (gA ? -3 : -2)) gA++; }
let k0 = 0;
function gName(t, bot) { if (gL === t + bot) return; gL = t + bot; const c = GL.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, 256, 72); g.font = '46px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = bot ? '#6d0f3f' : '#0d2f7a'; g.strokeText(t, 128, 38, 240); g.fillStyle = bot ? '#ffe3ef' : '#d8f2ff'; g.fillText(t, 128, 38, 240); GL.material.map.needsUpdate = true; if (bot) { GC.a.value.set(.62, .02, .3); GC.b.value.set(1, .42, .68); } else { GC.a.value.set(.02, .24, .95); GC.b.value.set(.42, .86, 1); } }
function drawGhost(al) {
  const on = GH && (state === 'race' || state === 'count') && R.go; if (!on) { if (GV) GV.visible = false; return; }
  if (!GV) { const s = V[0], vis = []; GV = new THREE.Group(); const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { a: GA, c1: GC.a, c2: GC.b }, vertexShader: 'varying float r;void main(){vec4 p=modelViewMatrix*vec4(position,1.);r=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float a;uniform vec3 c1,c2;varying float r;void main(){gl_FragColor=vec4(mix(c1,c2,r*r),(.42+.5*r*r)*a);\n#include <colorspace_fragment>\n}' }); s.root.updateMatrixWorld(true); const inv = s.root.matrixWorld.clone().invert(); s.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== s.pot && !s.flames.some(f => f.m === o || f.n === o)) { let g = o.geometry; if (o.isSkinnedMesh) { const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.toArray(a, i * 3); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(o.geometry.index); g.computeVertexNormals(); } const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.matrix.multiplyMatrices(inv, o.matrixWorld); GV.add(q); } }); void vis; GV.scale.setScalar(KS); GV.traverse(o => { o.renderOrder = 4; }); { const c = document.createElement('canvas'); c.width = 256; c.height = 72; GL = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); GL.scale.set(2.5, .7, 1); GL.position.y = 2.75; GL.renderOrder = 8; GV.add(GL); } scene.add(GV); }
  gName(GH.l, GH.bot ? 1 : 0); const G4 = GH.p, f = Math.max(0, (gN - 1 + al) / 6), i = Math.floor(f), u = f - i, n = G4.length / 4; if (i + 1 >= n) { GV.visible = false; return; } const a = i * 4, b = a + 4, x = mix(G4[a], G4[b], u) / 20, z = mix(G4[a + 1], G4[b + 1], u) / 20; GV.position.set(x, mix(G4[a + 2], G4[b + 2], u) / 20, z); GV.rotation.y = mixA(G4[a + 3] / 100, G4[b + 3] / 100, u); const gd = Math.hypot(x - cam.position.x, z - cam.position.z); GA.value = clamp((gd - 7) / 3.5, 0, 1) * clamp((150 - gd) / 40, 0, 1); GL.material.opacity = GA.value; { const m = clamp(gd / 17, 1, 3.2); GL.scale.copy(GL.userData.s || (GL.userData.s = GL.scale.clone())).multiplyScalar(m); } GV.visible = GA.value > .02; // 내 카트와 겹칠 만큼 가까우면 스며들어 사라진다
}
function drawAll(al, full) { D.begin(); for (let i = 0; i < 4; i++) drawKart(R.karts[i], V[i], al, full); drawDebris(al); D.end(); if (PR) PR.draw(al, cam.position); }

// ---------- 카메라 ----------
// 걸음마다 자리(CC)를 정하고 그릴 때 앞 걸음(CP)과 잇는다: 0~2 자리, 3~5 보는 곳, 6 화각, 7 기울기
const CC = new Float64Array(8), CP = new Float64Array(8); let camSnap = true, bst = 0, pre = 0, laneX = 0, laneZ = 0, hN = 3, camF = 0, outX = 0, outZ = 0, camG = 0;
// 가게나 길가 물건 속으로 들어가지 않게 길 안으로 당기는 거리(outX·outZ)
function inLane(k, x, z) { let bi = k.idx, bd = 1e9; for (let q = -40; q <= 40; q += 2) { const i = (k.idx + q + T.N) % T.N, dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } const nx = Math.cos(T.h[bi]), nz = -Math.sin(T.h[bi]), d = (x - T.x[bi]) * nx + (z - T.z[bi]) * nz, o0 = Math.sign(d) * Math.max(0, Math.abs(d) - T.w[bi] - .3); let o = o0; const s = bi * T.ds; for (const i of T.isl) if (s > i.s0 - 2.5 && s < i.s1 + 2.5 && d > i.d0 - 1.1 && d < i.d1 + 1.1) o = k.d > (i.d0 + i.d1) / 2 ? d - i.d1 - 1.1 : d - i.d0 + 1.1; // 중앙 섬 속으로도 안 들어간다
  outX = -nx * o; outZ = -nz * o; }
function camTick(dt) {
  const k = R.karts[0]; CP.set(CC); camG += (k.yg - camG) * ex(9, dt); if (world && world.line) world.line.visible = !(portrait && (state === 'title' || state === 'load'));
  if (state === 'title' || state === 'load') { const a = k.h + Math.sin(time * .22) * .34 + 2.72 + (portrait ? .2 : 0), r = portrait ? 8.6 : 6, side = portrait ? 0 : 3; CC[0] = k.x - Math.sin(a) * r; CC[1] = camG + (portrait ? 2.5 : 1.8); CC[2] = k.z - Math.cos(a) * r; CC[3] = k.x + Math.cos(a) * side; CC[4] = camG + (portrait ? .1 : 1.75); CC[5] = k.z - Math.sin(a) * side; CC[6] = portrait ? 58 : 46; CC[7] = 0; }
  else {
    // 가는 방향을 따라가되 꺾는 쪽을 조금 앞서 보고, 드리프트 땐 차체 옆이 살짝 보이게 가는 방향에 남는다
    camH = wrap(camH + wrap(k.mh + k.w * .13 + k.slip * .16 - camH) * ex(8, dt));
    const along = Math.abs(wrap(k.mh - T.h[k.idx])) < .9 && state === 'race', pt = along ? clamp(T.angle(k.s + 5, 8 + k.v * .7), -1.3, 1.3) * .13 : 0; pre += (pt - pre) * ex(3.2, dt);
    const on = k.boost > 0 && !k.fin, bt = on ? (k.vB > 35 ? 1.3 : .85) : 0; bst += (bt - bst) * ex(bt > bst ? 5 : 2.4, dt); hN += (Math.max(3, k.n) - hN) * ex(1.6, dt);
    let ang = camH, r = (portrait ? 8.4 : 6.9) + bst, y = (portrait ? 4.7 : 3.35) + hN * .16 + bst * .12, f = (portrait ? 74 : 60) + bst * 8.5; const la = camH + pre, ld = portrait ? 5.5 : 6.5; let lx = Math.sin(la) * ld, lz = Math.cos(la) * ld, ly = portrait ? .9 : 1.45, side = 0, u = 0;
    { const s = ((k.s % T.L) + T.L) % T.L, on2 = portrait && state === 'race' && T.swell.some(w => w.k === 'raft' && s > w.s0 - 16 && s < w.s1 - 4) ? 1 : 0; rfC += (on2 - rfC) * ex(2.6, dt); y += rfC * 1.5; r += rfC * 1.9; f += rfC * 5; } // 휴대폰 세로: 뜬다리에서는 물러서서 양옆 강물이 보이게
    if (swoop > 0) { swoop = Math.max(0, swoop - dt / 2.1); u = ez(swoop); ang += u * (portrait ? 3.0 : 2.75); r += portrait ? u * .8 : -u; y = mix(y, 2.1, u); const e = portrait ? Math.pow(1 - u, 5) : 1 - u; lx *= e; lz *= e; ly = mix(ly, 2, u); }
    if (state === 'end') { // 들어온 뒤: 옆으로 돌아 앞모습으로
      const te = time - endT; u = ez(Math.min(1, te / 1.5)); ang += u * (2.5 + te * .2); r = mix(r, portrait ? 8 : 6.8, u); y = mix(y, portrait ? 3.4 : 2.7, u); f = mix(f, portrait ? 62 : 52, u); side = portrait ? 0 : H < 480 ? -3.3 : -2.1; lx = mix(lx, Math.cos(ang) * side, u); lz = mix(lz, -Math.sin(ang) * side, u); ly = mix(ly, portrait ? -1.3 : 1.7, u); }
    const x = k.x - Math.sin(ang) * r, z = k.z - Math.cos(ang) * r; inLane(k, x, z); if (camSnap) { laneX = outX; laneZ = outZ; } laneX += (outX - laneX) * ex(9, dt); laneZ += (outZ - laneZ) * ex(9, dt);
    CC[0] = x + laneX; { const bk = T.yAt(k.s - r) - k.yg, fw = T.yAt(k.s + ld + 4) - k.yg, o = 1 - u; CC[1] = camG + y + k.y * .55 + (state === 'race' ? clamp(bk, -1.2, 2) * .45 * o : 0); ly += camG + k.y * .4 + (state === 'race' ? clamp(fw, -2, 2) * .5 * o : 0); } CC[2] = z + laneZ; CC[3] = k.x + lx; CC[4] = ly; CC[5] = k.z + lz; CC[6] = f; camF += (clamp(-k.w * .014 * (1 - u), -.024, .024) - camF) * ex(6, dt); CC[7] = camF; }
  shake = Math.max(0, shake - dt * 1.25);
  if (camSnap) { CP.set(CC); camSnap = false; }
}
function camera(al) {
  const q = CC, p = CP, sh = CALM ? 0 : shake * shake * .95, t = tNow; cam.position.set(mix(p[0], q[0], al) + Math.sin(t * 67) * sh, mix(p[1], q[1], al) + Math.sin(t * 83 + 1) * sh, mix(p[2], q[2], al) + Math.sin(t * 73 + 2) * sh);
  const f = mix(p[6], q[6], al); if (Math.abs(f - cam.fov) > .001) { cam.fov = f; cam.updateProjectionMatrix(); } cam.lookAt(mix(p[3], q[3], al), mix(p[4], q[4], al), mix(p[5], q[5], al)); const ro = mix(p[7], q[7], al); if (ro) cam.rotateZ(ro);
}
const mapC = $('map'), mx = mapC.getContext('2d'); let MP = null;
function drawMap() {
  if (!MP) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < T.N; i++) { a = Math.min(a, -T.x[i]); b = Math.max(b, -T.x[i]); c = Math.min(c, -T.z[i]); d = Math.max(d, -T.z[i]); } const s = Math.min(200 / (b - a), 232 / (d - c)); MP = { X: x => 12 + (-x - a) * s + (200 - (b - a) * s) / 2, Y: z => 12 + (-z - c) * s + (232 - (d - c) * s) / 2 }; const o = document.createElement('canvas'); o.width = 224; o.height = 256; const q = o.getContext('2d'); q.lineJoin = 'round'; q.lineCap = 'round'; for (const [w, col] of [[8, 'rgba(43,26,18,.55)'], [0, '#fff6df']]) { q.strokeStyle = col; for (let i = 0; i < T.N; i += 4) { const j = (i + 4) % T.N; q.lineWidth = T.w[i] * 2 * s * .92 + w; q.beginPath(); q.moveTo(MP.X(T.x[i]), MP.Y(T.z[i])); q.lineTo(MP.X(T.x[j]), MP.Y(T.z[j])); q.stroke(); } } q.fillStyle = '#d8321f'; q.fillRect(MP.X(T.x[0]) - 10, MP.Y(T.z[0]) - 2, 20, 5); MP.o = o; }
  mx.clearRect(0, 0, 224, 256); mx.fillStyle = 'rgba(43,26,18,.34)'; mx.beginPath(); mx.roundRect ? mx.roundRect(0, 0, 224, 256, 26) : mx.rect(0, 0, 224, 256); mx.fill(); mx.drawImage(MP.o, 0, 0); const cs = ['#d8321f', '#2f79c9', '#e0a512', '#2f9a58']; for (let i = 3; i >= 0; i--) { const k = R.karts[i]; mx.beginPath(); mx.arc(MP.X(k.x), MP.Y(k.z), i ? 7 : 10, 0, TAU); mx.fillStyle = cs[k.seat]; mx.fill(); mx.lineWidth = i ? 2.5 : 4; mx.strokeStyle = i ? '#fff' : '#2b1a12'; mx.stroke(); if (i === 1 && GH && R.go) { const g = Math.min(Math.floor(gN / 6), GH.p.length / 4 - 1) * 4; mx.beginPath(); mx.arc(MP.X(GH.p[g] / 20), MP.Y(GH.p[g + 1] / 20), 9, 0, TAU); mx.fillStyle = GH.bot ? '#ff4f9a' : '#38a8ff'; mx.fill(); mx.lineWidth = 3; mx.strokeStyle = '#fff'; mx.stroke(); } }
}
let gN = 0, GH = null, GV = null, hudN = 0, tmS = -1; function hud() { const k = R.karts[0], c = Math.floor((k.fin || R.t) * 10); if (c !== tmS) { tmS = c; $('tm').textContent = fmt1(k.fin || R.t); } if (hudN++ % 4) return; $('rk').textContent = state === 'count' ? '-' : k.rank; $('lp').textContent = Math.min(CFG.LAPS, Math.max(1, k.lap)) + '/' + CFG.LAPS; if (GP && R.t - gS > .3) { gS = R.t; gG = gapT(); } const gg = GP && gG !== null && !k.fin, t = gg ? Math.abs(gG) < .05 ? par(GH.l) + ' 나란히' : than(GH.l) + Math.abs(gG).toFixed(1) + '초 ' + (gG < 0 ? '빠름' : '늦음') : k.spilled ? '쏟은 쟁반 ' + k.spilled + '층' : '쏟은 쟁반 없음'; if ($('sp').textContent !== t) $('sp').textContent = t; $('tr').className = 'tag' + (gg ? Math.abs(gG) < .05 ? '' : gG < 0 ? ' fst' : ' slw' : k.spilled ? ' hit' : ''); drawMap(); }

// ---------- 돌리기 ----------
let sfD = 0, sfN = 0, sfB = 0, sfT = 0, sfO = 0, sfL = 0; let ringR = 0, sndN = 0, ringT = 9, rdOn = false, ring = null; function tick(dt) { // 게임 시간 한 걸음
  time += dt; if (state === 'count') { count -= dt; const b = Math.ceil(count / .8 - .001); if (b !== lastBeep && b > 0) { lastBeep = b; Snd.count(false); msg(String(Math.min(3, b)), 'cnt'); } if (count <= 0) { state = 'race'; R.go = true; Snd.count(true); msg('출발!', 'yel st'); } }
  if (state === 'race' || state === 'count' || state === 'end') { for (const d of R.deb) { d.px = d.x; d.py = d.y; d.pz = d.z; d.pa = d.a; d.pb = d.b; } read(); step(R, inp, dt, bot); if (R.go && !NP.on) { if (!R.karts[0].fin) GR.ghost.log(R.karts[0], gN); if (!gN) k0 = R.karts[0].prog; gN++; passed(); } if (PH) PH.step(R); events(); if (T.swell.length && state === 'race') { const k = R.karts[0], h = k.y < .3 && T.swAt(((k.s % T.L) + T.L) % T.L, k.d) > .12 ? 1 : 0; if (h && !swIn && $('sk').textContent.startsWith('발판 위')) $('sk').className = ''; if (h && !swIn && k.v > 8) T.swell[0].k === 'raft' ? Snd.deck() : Snd.wash(); swIn = h; } { const k0 = R.karts[0]; if (k0.y <= 0) airH = 0; else if (!airH && k0.y > .2 && k0.air > .1 && state === 'race' && !k0.fin && !ltOk && (ltN < 2 || ltL !== k0.lap)) { airH = 1; ltN++; ltL = k0.lap; sk('닿을 때 톡!', 'air'); } } /* 뜬 동안에 미리 알린다: 내려앉은 뒤에 알리면 이미 늦다 */ if (ltQ && R.t >= ltQ) { if (R.karts[0].y > 0) ltQ = R.t + .1; else { ltQ = 0; if (state === 'race' && !R.karts[0].fin) { ltN++; sk('닿는 순간 드리프트 톡!'); } } } if (msQ && R.t >= msQ) { msQ = 0; if (state === 'race' && !R.karts[0].fin && !(/pop/.test($('sk').className) && $('sk').textContent.startsWith('발판 위'))) { msN++; sk('아깝다! 닿는 순간 톡'); } } /* 높이 떴다가 톡을 놓쳐 느려진 까닭을 알린다 */ /* 바로 다음 뜀틀로 다시 떠 있으면 내려앉을 때까지 미룬다(그 착지가 톡이나 쿵이면 그쪽이 지운다) */ if (evQ && !over && R.t >= evQ.t) { const q = evQ; evQ = null; q.f(); } if (R.go && !over) GR.secs.tick(R); }
  R.karts.forEach((q, i) => pose1(q, V[i], dt)); camTick(dt);
  const k = R.karts[0];
  R.karts.forEach((q, i) => FX.kart(q, dt, { tower: R.tower && state !== 'title', far: !q.me && dist(q) > 24, hid: !q.me && V[i] && V[i].sh < .5, spin: q.spin > 0 ? (1 - q.spin / .62) * TAU * (q.id % 2 ? 1 : -1) : 0 }));
  if (Math.random() < .5 && world.steam.length) { const s = pick(world.steam); if (Math.hypot(s.x - k.x, s.z - k.z) < 60) FX.add({ x: s.x + rr(-.2, .2), y: s.y, z: s.z + rr(-.2, .2), vx: rr(-.2, .2), vy: rr(.7, 1.2), vz: rr(-.2, .2), l: rr(1, 1.7), s: .3, gr: 1.1, a: .34, c: COL.steam }); }
  // 푹신한 지름길: 밟는 소리, 부스터 없이 들어가면 한 번 알려 주고, 부스터로 끝까지 뚫으면 칭찬
  { const on = k.sf === 'soft' && state === 'race' && !(k.y > .12); if (on) { sfD += k.v * dt; sfN += k.v * dt; if (k.boost > 0) sfB += k.v * dt; else sfT += dt; if (sfD > 1.1) { sfD = 0; Snd.soft(T.co.id); } if (sfT > .35 && sfL !== k.lap && sfB < 6) { sfL = k.lap; msg('푹신푹신~', '', '부스터를 켜면 쑥 뚫려요'); } sfO = 0; } else if (sfN > 0 && (sfO += dt) > .25) { if (sfN > 16 && sfB / sfN > .8 && state === 'race') sk('지름길 뚫었다!', 'best'); sfN = sfB = sfT = sfO = 0; } }
  FX.up(dt); if (++sndN % 2 === 0) Snd.frame(R.karts[0], state === 'race');
  // 버티는 구간에 들어서는 순간을 '팅' 소리와 짧은 떨림으로 알린다: 눈으로 탑을 보지 않아도 놓을 때를 안다
  if (state === 'race' && R.tower && k.drift && k.n > 0 && !edge && k.peak >= CFG.superQ) { edge = 1; Snd.edge(); vib(10); ringT = 0; ringR = 0; }
  if (edge && !edge2 && k.drift && k.peak >= CFG.bestQ && state === 'race' && R.tower) { edge2 = 1; Snd.edge(1); vib([8, 14, 8]); ringT = 0; ringR = 1; }
  ringT += dt; const rd = state === 'race' && R.tower && k.drift && k.n > 0 && k.peak >= CFG.superQ; if (rd !== rdOn) { rdOn = rd; $('dr').classList.toggle('now', !!rd); } $('dr').classList.toggle('hot', rd && k.peak >= CFG.bestQ);
  if (state === 'race') { rattleT -= dt; if (rattleT <= 0) { rattleT = .045; const a = Math.abs(k.th); Snd.rattle(a > .3 ? (a - .3) * 1.1 : 0); } }
  // 짧은 사이에 셋 넘게 무너뜨리면 한마디(사건은 띄엄띄엄 오니 개수를 직접 본다)
  const kc = k.kc || 0; if (kc !== kcP) { if (time - knT > .7) knN = Math.min(kcP, kc); knT = time; kcP = kc; } if (state === 'race' && kc - knN >= 3 && time - knT < .5 && time - msgT > .45) { knN = 1e9; msg('우당탕!', 'yel', '시장 물건 ' + kc + '개째'); }
  if (state === 'race') coach(); else if (state === 'count' && count < .02) tip('');
  if (pip) { pip.t -= dt; if (pip.t <= 0) { pip = null; $('mir').style.display = 'none'; } }
}
// 버티는 구간에 들어서는 순간 탑 둘레로 번지는 노란 고리(소리를 꺼도 놓을 때를 안다)
function drawRing(q, k) { if (!ring) { ring = new THREE.Mesh(new THREE.TorusGeometry(1, .045, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, depthWrite: false, toneMapped: false })); ring.frustumCulled = false; scene.add(ring); } const u = ringT / .32; ring.visible = u < 1; if (u >= 1) return; const h = q[Y] + (2.25 + k.n * .34 * .5) * KS; ring.position.set(q[X] + Math.cos(q[MH]) * Math.sin(q[TH]) * k.n * .13, h, q[Z] - Math.sin(q[MH]) * Math.sin(q[TH]) * k.n * .13); ring.material.color.set(ringR ? '#ff4a2a' : '#ffd23a'); ring.scale.setScalar((ringR ? 1.05 : .75) + 1.0 * (1 - (1 - u) * (1 - u))); ring.material.opacity = 1 - u * u; }
let lineOn = -1, mirB = null;
function draw(al) {
  const t1 = time - DT * (1 - al); fdt = clamp(t1 - tNow, 0, .1); tNow = t1; camera(al); D.look(cam.position); for (let i = 0; i < 4; i++) blend(V[i], al); drawAll(al); drawRing(V[0].q, R.karts[0]); drawGhost(al); FX.back.value = DT * (1 - al); const k = R.karts[0], q0 = V[0].q, cx = q0[X] + Math.sin(camH) * 12, cz = q0[Z] + Math.cos(camH) * 12; world.follow(cx, cz, q0[Y]); world.X.time.value = tNow % 3600; world.stuff.draw(R, fdt, al, tNow); EV.update(R, tNow, fdt, cam); world.jump(q0[X], q0[Z], tNow); world.sky.position.set(cam.position.x, 0, cam.position.z);
  const lo = state === 'race' && (k.boost > 0 || k.drOn) ? 1 : 0; if (lo !== lineOn) { lineOn = lo; $('lines').style.opacity = lo ? .5 : 0; } if (lo && !CALM) $('lines').style.transform = 'rotate(' + (Math.floor(tNow * 24) * 37 % 360) + 'deg)';
  FX.m.material.uniforms.k.value = H * renderer.getPixelRatio() * .5 / Math.tan(cam.fov * Math.PI / 360); renderer.setViewport(0, 0, W, H); if (post) post.render(scene, cam); else renderer.render(scene, cam);
  if (pip && !(H <= 480 && W > H && $('evb').classList.contains('on'))) { drawAll(al, 1); const b = mirB || (mirB = $('mir').getBoundingClientRect()), q = V[pip.k.id].q, s = Math.sin(q[MH]), c = Math.cos(q[MH]); if (pip.side) { cam2.position.set(q[X] + s * 2.4 + c * 5.2, q[Y] + 2.6, q[Z] + c * 2.4 - s * 5.2); cam2.lookAt(q[X] + s * 1.2, q[Y] + 1.3, q[Z] + c * 1.2); } else { cam2.position.set(q[X] + s * 5.4 + c * 1.2, q[Y] + 2.5, q[Z] + c * 5.4 - s * 1.2); cam2.lookAt(q[X], q[Y] + 2, q[Z]); } if (cam2.aspect !== b.width / b.height) { cam2.aspect = b.width / b.height; cam2.updateProjectionMatrix(); } const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setScissor(b.left, H - b.bottom, b.width, b.height); renderer.setViewport(b.left, H - b.bottom, b.width, b.height); const te = renderer.toneMappingExposure; if (post && post.on) renderer.toneMappingExposure = te * .84; renderer.render(scene, cam2); renderer.toneMappingExposure = te; renderer.setScissorTest(false); renderer.shadowMap.autoUpdate = au; } else mirB = null;
  if (state === 'race' || state === 'count') hud();
  if (NP.on) NP.tags();
}
let last = 0, acc = 0, fps = 0; function frame(t) {
  requestAnimationFrame(frame); gamepad(); if (manual) { last = t; return; } const raw = (t - last) / 1000 || 0, dt = clamp(raw, 0, NP.on ? .5 : .1); last = t; if (state === 'pause' || state === 'load') { acc = 0; return; }
  if (raw > 0) { if (state === 'race' && !NP.on) frames(raw); fps += (1 / raw - fps) * .05; quality(raw); }
  acc += dt; let n = 0; const most = NP.on ? 30 : 6; while (acc >= DT && n < most) { acc -= DT; tick(DT); n++; } if (n === most) acc = Math.min(acc, DT * .5); draw(acc / DT);
}
// 느린 기기: 그림 크기를 한 번에 9%씩만 줄이고(눈에 잘 안 띈다), 여유가 길게 이어지면 되돌린다. 되돌렸다가 또 느려지면 다음엔 훨씬 오래 기다린다.
const LV = [1, .91, .83, .75, .68, .61, .55]; let lvl = 0, ft = 1 / 60, bad = 0, good = 0, upWait = 9, upT = -99, qWait = 0; try { lvl = clamp(parseInt(sessionStorage.getItem('jb_q'), 10) || 0, 0, LV.length - 1); Q.pr = LV[lvl]; } catch (e) { lvl = 0; }
function setQ(l) { lvl = l; Q.pr = LV[l]; fit(); qWait = 1.2; bad = good = 0; try { sessionStorage.setItem('jb_q', l); } catch (e) { /* 저장 막힘 */ } }
let slow = 0, base = null, lock = false; try { lock = sessionStorage.getItem('jb_ql') === '1'; } catch (e) { /* 저장 막힘 */ }
function quality(raw) {
  if (state !== 'race' && state !== 'count') return;
  if (raw > .25) { if (++slow >= 3 && (lvl < LV.length - 1 || Q.shadow)) { slow = 0; if (post) post.off(); setQ(LV.length - 1); if (Q.shadow) noShadow(); } return; } slow = 0; // 1초에 4장도 못 그리면 한 번에 가장 가볍게
  ft += (Math.min(raw, .08) - ft) * Math.min(1, raw * 2.2); if (qWait > 0) { qWait -= raw; return; }
  if (ft > 1 / 50) { bad += raw; good = 0; } else { bad = Math.max(0, bad - raw * 2); good = ft < 1 / 56 ? good + raw : 0; }
  // 낮춰도 빨라지지 않으면(절전 모드가 30Hz로 묶은 화면 등) 원래 선명도로 되돌리고 더는 건드리지 않는다
  if (base && ft < base.ft * .92) base = null;
  if (bad > 1.6 && !lock) {
    if (base && lvl >= Math.min(LV.length - 1, base.lvl + 3)) { lock = true; if (base.post) post.back(); setQ(base.lvl); base = null; try { sessionStorage.setItem('jb_ql', '1'); } catch (e) { /* 저장 막힘 */ } return; }
    if (!base) base = { ft, lvl, post: !!(post && post.on) };
    if (post && post.on) { post.off(); bad = 0; } else if (lvl < LV.length - 1) { if (time - upT < 8) upWait *= 4; setQ(lvl + (ft > 1 / 34 && lvl < LV.length - 2 ? 2 : 1)); } else if (Q.shadow && ft > 1 / 40) noShadow();
  } else if (good > upWait && lvl > 0) { upT = time; setQ(lvl - 1); }
}
// 그림자 끄기: 빛 설정을 바꾸면 재질을 전부 다시 만들어 멈칫하므로, 그림자 그림만 비우고 발밑 동그라미로 바꾼다
function noShadow() { Q.shadow = false; bad = 0; const L = []; scene.traverse(o => { if (o.castShadow && !o.isLight) L.push(o); }); L.forEach(o => { o.castShadow = false; }); world.light.shadow.needsUpdate = true; renderer.render(scene, cam); world.light.shadow.autoUpdate = false; world.light.shadow.needsUpdate = false; }
// 첫 화면 전에 셰이더·모양·그림을 한 번씩 다 올려 둔다(달리다가 처음 보는 가게 앞에서 멈칫하지 않게)
async function warm() {
  const cull = [], hid = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { cull.push(o); o.frustumCulled = false; } }); for (const v of V) for (const o of [v.pot, ...v.flames.flatMap(f => [f.m, f.n])]) { hid.push(o); }
  tNow = time; camera(1); D.look(cam.position); for (const v of V) blend(v, 1); drawAll(1); hid.forEach(o => { o.visible = true; });
  try { if (renderer.compileAsync) await Promise.race([renderer.compileAsync(scene, cam), new Promise(r => setTimeout(r, 5000))]); if (post) post.render(scene, cam); else renderer.render(scene, cam); } catch (e) { /* 미리 만들기는 실패해도 된다 */ }
  cull.forEach(o => { o.frustumCulled = true; }); hid.forEach(o => { o.visible = false; });
}
let manual = false, post = null;
// 읽어 들이는 막대: 큰 일 사이마다 숨을 돌려(rest) 화면이 움직이게 한다. 쟁반이 한 장씩 쌓인다
const rest = () => new Promise(r => setTimeout(r, 0)), bar = v => { const b = $('lb'); if (!b) return; b.style.transform = 'scaleX(' + v + ')'; };
async function boot() { mark('load'); bar(.05);
  let font = "'Jua5','Apple SD Gothic Neo','Malgun Gothic',sans-serif"; try { await Promise.race([document.fonts.load('40px Jua5', '쟁반'), new Promise(r => setTimeout(r, 4000))]); } catch (e) { font = "'Malgun Gothic',sans-serif"; }
  Q.font = font; bar(.12); await rest(); const atlas = makeAtlas(font); bar(.2); await rest(); let env = makeEnv(renderer); mk = (g, w) => { WG = g || new THREE.Group(); scene.add(WG); world = w || buildWorld(T, WG, atlas, Q); FX.map(T.co.id); scene.fog = WG.fog; scene.background = world.bg ? new THREE.Color(world.bg) : null; { const n = world.setEnv(renderer) || env, old = envW; envW = n; if (old !== n && D) reEnvMap(old, n); } FX.dim.value.set(...world.mood.dust); if (PR) { PH = makePhys(T, KS); PR = makeProps(WG, PH.props, font, envW, Q.phone, T.co.id); } EV = makeEvents({ T, W: world, FX, scene: WG, phone: Q.phone, calm: CALM }); FX.sun.value.copy(world.light.position).sub(world.light.target.position).normalize(); }; mk.atlas = atlas; let envW = env; const reEnvMap = (old, n) => { const f = m => { if (m && m.envMap && (m.envMap === old || m.envMap === env)) { m.envMap = n; m.needsUpdate = true; } }; scene.traverse(o => [].concat(o.material || []).forEach(f)); D.mats.forEach(f); if (scene.environment) scene.environment = n; }; bar(.25); await rest();
  { const g = new THREE.Group(), it = worldSteps(T, g, atlas, Q); let r, t = performance.now(); while (!(r = it.next()).done) if (performance.now() - t > 40) { bar(.25 + .4 * r.value); await rest(); t = performance.now(); } bar(.66); await rest(); mk(g, r.value); } bar(.72); await Promise.race([world.ready, new Promise(r => setTimeout(r, 9000))]); bar(.78); await rest(); envW = world.setEnv(renderer, 1) || env; reEnv = () => { const n = world.setEnv(renderer, 1) || makeEnv(renderer), old = envW; reEnvMap(old, n); env = envW = n; world.light.shadow.needsUpdate = true; }; post = makePost(renderer, Q, world.look); D = dishes(envW, scene); FX.sun.value.copy(world.light.position).sub(world.light.target.position).normalize();
  for (let i = 0; i < 4; i++) { bar(.8 + .02 * i); await rest(); const v = kart(i, envW, atlas); const p = new THREE.Mesh(D.geo[4], D.mats[4]); p.scale.setScalar(2.15); p.rotation.set(Math.PI + .28, 0, .16); p.position.set(0, .5, .08); p.visible = false; p.castShadow = true; v.head.add(p); v.pot = p; scene.add(v.root); V.push(v); }
  PH = makePhys(T, KS); PR = makeProps(WG, PH.props, font, envW, Q.phone, T.co.id);
  blobs(); fit(); setup(true); bar(.9); await rest(); await warm(); bar(1); state = 'title'; setup(true); $('load').remove(); okCi = ci; GR.title(); mark('title'); requestAnimationFrame(t => { last = t; frame(t); }); PH.load();
}
window.__jb = { S: () => ({ over, state, t: R && R.t, me: R && { spilled: R.karts[0].spilled, n: R.karts[0].n, lap: R.karts[0].lap, rank: R.karts[0].rank, th: R.karts[0].th, v: R.karts[0].v }, res: lastRes, best, ci, ghost: !!(GV && GV.visible) }) };
if (DEBUG) Object.defineProperty(window.__jb, 'T', { get: () => T });
if (DEBUG) Object.assign(window.__jb, { PH: () => PH, R: () => R, pip: () => pip, CFG, GR, pick: pickCourse, apply: applyCourse, V: () => V, cam, scene, renderer, start, fps: () => fps, bot: b => { bot = b; }, manual: b => { manual = b; }, q: () => ({ lvl, pr: Q.pr, shadow: Q.shadow, ft }), run(sec, each, vt = 1e9) { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { tick(DT); if (n - i < 150 || R.t > vt) { tNow = time; camera(1); world.stuff.draw(R, DT, 1, time); EV.update(R, time, DT, cam); } if (each && each(R) === true) break; } hudN = 0; draw(1); }, draw: () => draw(1), shot: () => { draw(1); } });
boot().catch(e => { const l = $('load'); // 첫 화면까지 못 간 때: 고른 맵 때문에 늘 못 열리는 폰도 있으니 첫 맵으로 되돌려 다시 연다
  if (l) { l.innerHTML = '<div class="no">게임을 열지 못했어요.<br><button class="go" type="button">다시 열기</button><small>계속 안 되면 다른 브라우저로 열어 보세요.</small></div>'; l.querySelector('button').onclick = () => reopen(0); } console.error(e); });

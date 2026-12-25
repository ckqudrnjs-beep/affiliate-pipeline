/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 화면·조작·카메라·한 판 흐름. 규칙은 sim.js, 그림은 world.js·models.js, 소리는 audio.js.
import * as THREE from '/duel-app/vendor/three.module.js';
import { CFG, buildTrack, newRace, step, results, clamp, wrap } from './sim.js';
import { buildWorld, makeAtlas, compose } from './world.js';
import { makeEnv, dishes, kart } from './models.js';
import { S as Snd } from './audio.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2, HASH = location.hash, DEBUG = /jbdebug/.test(HASH), NOTOWER = /notower/.test(HASH);
const Q = { phone: matchMedia('(pointer: coarse)').matches, shadow: true, pr: 1 };
if (Q.phone) document.body.classList.add('touch');
const LSK = 'jb_best', load = () => { try { const v = JSON.parse(localStorage.getItem(LSK) || 'null'); if (!v || !Number.isFinite(v.rec) || v.rec <= 0) return null; if (!Array.isArray(v.laps)) v.laps = []; return v; } catch (e) { return null; } }, save = v => { try { localStorage.setItem(LSK, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 창에서도 판은 계속된다 */ } };
let best = load();

const fail = e => { const l = $('load'); if (l) l.innerHTML = '<div>이 기기에서는 3D 화면을 열 수 없어요.<br>다른 브라우저로 열어 보세요.</div>'; throw e; };
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(e); }
$('c').addEventListener('webglcontextlost', () => hold());
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 900), cam2 = new THREE.PerspectiveCamera(48, 16 / 9, .1, 900);
let W = 1, H = 1, portrait = false;
function fit() { W = innerWidth; H = innerHeight; portrait = H > W; const cap = Math.sqrt(3.6e6 / (W * H)); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1, cap) * Q.pr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { fit(); if (state !== 'load') draw(.001); });

const T = buildTrack();
let R = null, world = null, D = null, V = [], state = 'load', count = 0, time = 0, bot = null, over = false, shake = 0, endT = 0, pip = null, camH = 0, swoop = 0, retry = false, lastRes = null, rattleT = 0;
const inp = { steer: 0, drift: false, brake: false };

// ---------- 알갱이(연기·국물·불똥) ----------
const FX = (() => {
  const N = 520, p = new Float32Array(N * 3), c = new Float32Array(N * 4), s = new Float32Array(N), P = []; for (let i = 0; i < N; i++) P.push({ l: 0 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 4)); g.setAttribute('size', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 600 } }, vertexShader: 'attribute vec4 col;attribute float size;uniform float k;varying vec4 v;void main(){v=col;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(220.,size*k/max(.1,-q.z));gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec4 v;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;gl_FragColor=vec4(v.rgb,v.a*smoothstep(.5,.34,r));\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; scene.add(m); let q = 0;
  return { m, add(o) { const e = P[q]; q = (q + 1) % N; Object.assign(e, { vx: 0, vy: 0, vz: 0, g: 0, gr: 0, dr: 0, a: 1 }, o); e.m = e.l; }, up(dt) { for (let i = 0; i < N; i++) { const e = P[i]; if (e.l > 0) { e.l -= dt; e.vy -= e.g * dt; const f = 1 - Math.min(1, e.dr * dt); e.vx *= f; e.vz *= f; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.g && e.y < .04) { e.y = .04; e.vx = e.vz = e.vy = 0; } const u = Math.max(0, e.l / e.m); p[i * 3] = e.x; p[i * 3 + 1] = e.y; p[i * 3 + 2] = e.z; s[i] = e.s + e.gr * (1 - u); c[i * 4] = e.c[0]; c[i * 4 + 1] = e.c[1]; c[i * 4 + 2] = e.c[2]; c[i * 4 + 3] = e.a * Math.min(1, u * 1.8); } else s[i] = 0; } for (const k of ['position', 'col', 'size']) g.attributes[k].needsUpdate = true; }, clear() { P.forEach(e => { e.l = 0; }); } };
})();
const rr = (a, b) => a + Math.random() * (b - a), COL = { smoke: [.86, .8, .72], soup: [.86, .2, .05], rice: [1, .97, .88], spark: [1, .82, .35], steam: [1, 1, 1], leaf: [.33, .62, .22] };

// ---------- 글자 ----------
let msgT = 0; const msg = (t, cls = '', sub = '') => { const e = $('msg'); e.className = ''; e.innerHTML = t + (sub ? '<small>' + sub + '</small>' : ''); void e.offsetWidth; e.className = 'pop ' + cls; msgT = time; };
const plus = (t, x, y) => { const e = document.createElement('div'); e.className = 'plus'; e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 950); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const SAY = { spill: ['와장창!', '아이고 내 국밥!', '뚝배기 날아간다!', '김치 국물 튄다!', '5번 테이블 건데!', '라면 엎었다!'], sup: ['아슬아슬! 슝~', '버텼다! 슝~', '안 쏟았다! 슝~'], bump: ['덜컹! 와장창!'] };
const fmt = t => { t = Math.round(t * 100) / 100; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }, fmt1 = t => { const m = Math.floor(t / 60), s = Math.floor((t - m * 60) * 10) / 10; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

// ---------- 사건 → 소리·연출 ----------
function events() {
  for (const e of R.ev) {
    const k = e.k, me = k && k.me, v = k && V[k.id];
    if (e.e === 'spill') { const n = 14; for (let i = 0; i < n; i++) FX.add({ x: k.x + Math.cos(k.h) * e.dir * .7, y: 2.3 + k.n * .34, z: k.z - Math.sin(k.h) * e.dir * .7, vx: Math.sin(k.h) * k.v * .5 + Math.cos(k.h) * e.dir * rr(1, 5) + rr(-1, 1), vy: rr(2, 6), vz: Math.cos(k.h) * k.v * .5 - Math.sin(k.h) * e.dir * rr(1, 5) + rr(-1, 1), g: 16, l: rr(.7, 1.3), s: rr(.08, .2), c: pick([COL.soup, COL.soup, COL.rice, COL.leaf]) });
      if (me) { combo = 0; Snd.crash(3); shake = Math.max(shake, .34); plus('쨍그랑!', W * (.5 + e.dir * -.1), H * .42); if (time - msgT > .55 || !$('msg').className.includes('red')) msg(e.by === 'bump' ? SAY.bump[0] : pick(SAY.spill), 'red'); } else if (dist(k) < 26) Snd.crash(0); }
    else if (e.e === 'boost') { if (me) { Snd.boost(e.sup); if (e.sup) { combo++; msg(combo > 1 ? combo + '연속 슝~' : pick(SAY.sup), 'yel', combo > 2 ? pick(['시장이 술렁술렁', '배달의 달인', '떡집 할매도 기립']) : ''); shake = Math.max(shake, .12); } } v.pop = 1; for (let i = 0; i < (e.sup ? 12 : 7); i++) FX.add({ x: k.x - Math.sin(k.h) * 1.4, y: .5, z: k.z - Math.cos(k.h) * 1.4, vx: Math.sin(k.h) * k.v * .4 + rr(-2, 2), vy: rr(.3, 2), vz: Math.cos(k.h) * k.v * .4 + rr(-2, 2), dr: 2, l: rr(.3, .6), s: .3, gr: 1, a: .7, c: COL.smoke }); }
    else if (e.e === 'drift') { if (me) Snd.drift(); }
    else if (e.e === 'land') { if (me) Snd.land(); v.sq = .22; }
    else if (e.e === 'bump') { if (me) { Snd.bump(); shake = Math.max(shake, .22); } }
    else if (e.e === 'wall') { if (me) { Snd.wall(e.vn); shake = Math.max(shake, Math.min(.4, e.vn * .035)); } for (let i = 0; i < 8; i++) FX.add({ x: k.x + Math.cos(k.h) * e.sd * .8, y: rr(.3, .9), z: k.z - Math.sin(k.h) * e.sd * .8, vx: rr(-3, 3) + Math.sin(k.h) * k.v * .4, vy: rr(1, 4), vz: rr(-3, 3) + Math.cos(k.h) * k.v * .4, g: 14, l: .5, s: .1, c: COL.spark }); }
    else if (e.e === 'touch') { if (me || e.o.me) { Snd.wall(1); shake = Math.max(shake, .1); } }
    else if (e.e === 'slip') { if (me) { Snd.slip(); msg('미끌!', 'red', e.by.me ? '' : e.by.name + ' 그릇을 밟았어요'); shake = Math.max(shake, .25); } else if (e.by.me) mirror(k, k.name + ', 미끌!'); for (let i = 0; i < 6; i++) FX.add({ x: k.x, y: .3, z: k.z, vx: rr(-3, 3), vy: rr(1, 4), vz: rr(-3, 3), g: 12, l: .6, s: .16, c: COL.soup }); }
    else if (e.e === 'pot') { if (me) { Snd.bonk(); shake = Math.max(shake, .3); msg('텅! 휘청~', 'red', e.by.name + '네 냄비가 날아왔어요'); } else if (e.by.me) { mirror(k, k.name + ', 냄비 모자!'); } }
    else if (e.e === 'clink') { const d = Math.hypot(e.x - R.karts[0].x, e.z - R.karts[0].z); if (d < 20) Snd.clink(.07 * (1 - d / 24)); }
    else if (e.e === 'load') { if (me) { Snd.load(e.add); msg(e.lap === 3 ? '막판 주문! ' + e.n + '층!' : '주문 추가! ' + e.n + '층!', '', split()); if (e.lap === 3) Snd.music(true, true); } }
    else if (e.e === 'lap') { if (me) msg(e.lap + '바퀴', '', split()); }
    else if (e.e === 'finish') { if (me) finish(); }
  }
  R.ev.length = 0;
}
const dist = k => Math.hypot(k.x - R.karts[0].x, k.z - R.karts[0].z);
function split() { const l = R.karts[0].laps; if (!best || !best.laps || !l.length || best.laps.length < l.length) return ''; const d = l[l.length - 1] - best.laps[l.length - 1]; return '내 최고보다 ' + (d <= 0 ? Math.abs(d).toFixed(2) + '초 빠름' : d.toFixed(2) + '초 늦음'); }
// 처음 두 판만: 코너 앞에서 드리프트, 기울었을 때 놓기를 한 줄로 알려 준다
let combo = 0, runs = 0, nD = 0, nN = 0, tipT = ''; try { runs = Math.max(0, parseInt(localStorage.getItem('jb_runs'), 10) || 0); } catch (e) { runs = 0; }
function tip(t) { if (t === tipT) return; tipT = t; $('tip').textContent = t; $('tip').className = t ? (t.startsWith('지금') ? 'on now' : 'on') : ''; $('dr').classList.toggle('blink', !!t && !t.startsWith('지금')); }
function coach() { if (runs > 1 || bot || NOTOWER) return; const k = R.karts[0]; if (k.drift) { const q = Math.max(k.peak, Math.abs(k.th)); if ((k.peak >= CFG.superQ + .01 || q > .86) && nN < 4) { if (!tipT.startsWith('지금')) nN++; tip('지금 놓기!'); } else if (q < CFG.superQ) tip(nN < 4 && k.dT < 1.6 ? '조금만 더 버티기' : ''); } else if (nD < 4 && k.v > 14 && k.boost <= 0 && Math.abs(T.angle(k.s + 4, 18)) > .4) { if (!tipT) nD++; tip(Q.phone ? '꺾으면서 드리프트!' : '꺾으면서 스페이스!'); } else tip(''); }
function mirror(k, t) { pip = { k, t: 1.9 }; $('msg').className = 'gone'; $('mt').textContent = t; $('mir').style.display = 'block'; Snd.bonk(); }

// ---------- 한 판 ----------
function setup(pose) { R = newRace(T); R.tower = !NOTOWER; R.ease = runs < 1 ? .07 : runs < 3 ? .025 : 0; nD = nN = combo = 0; tip(''); if (pose) [[15, 1.2], [10.6, 4.1], [9.6, -2.3], [6.2, 1.1]].forEach(([s, d], i) => { const p = T.pt(s, d); Object.assign(R.karts[i], { x: p.x, z: p.z, h: p.h + [-.12, .1, -.05, 0][i], s, idx: T.at(s) }); }); V.forEach((v, i) => { v.n = R.karts[i].n; v.tier = []; v.hist = []; v.pop = 0; v.sq = 0; v.pot.visible = false; }); FX.clear(); pip = null; $('mir').style.display = 'none'; over = false; camH = R.karts[0].h; }
function start() {
  Snd.init(); setup(); state = 'count'; count = retry ? 1.25 : 2.6; swoop = retry ? 0 : 1; lastBeep = 9; $('title').classList.add('off'); $('bill').classList.add('off'); $('hud').classList.remove('off'); $('re').classList.remove('off'); Snd.music(true, false); retry = true;
}
let lastBeep = 9;
function finish() {
  state = 'end'; over = true; endT = time; runs++; tip(''); try { localStorage.setItem('jb_runs', runs); } catch (e) { /* 저장 막힘 */ } const res = results(R), me = res.find(r => r.me), k = R.karts[0]; lastRes = res; const nb = !best || me.rec < best.rec; const old = best; if (nb) { best = { rec: me.rec, time: me.time, spilled: me.spilled, keep: me.keep, laps: [...k.laps] }; save(best); }
  Snd.music(false); Snd.finish(nb || me.spilled < 3); msg('배달 도착!', 'yel');
  const rank = res.indexOf(me) + 1, need = old && !nb ? Math.ceil(me.rec - old.rec + .001) : 0;
  const came = R.karts.filter(q => q.fin && q.fin < me.time).length + 1; const say = !old && nb ? '첫 배달 기록이 생겼어요.' : nb ? '이전 기록보다 ' + (old.rec - me.rec).toFixed(2) + '초 빨라졌어요.' : need && need <= me.spilled ? need + '층만 덜 쏟았으면 최고 기록이었어요.' : '내 최고 기록보다 ' + (me.rec - old.rec).toFixed(2) + '초 늦었어요.';
  const row = (r, i) => '<div class="r' + (r.me ? ' me' : '') + '"><span>' + (i + 1) + '등 ' + r.name + '</span><span>' + fmt(r.rec) + '</span></div>';
  $('bp').innerHTML = '<div><h2>오락 전통시장 배달 영수증</h2><div class="big">' + fmt(me.rec) + '</div>' + (nb ? '<span class="nb">내 최고 기록</span>' : '') + '<div class="keep">' + (me.spilled ? '3바퀴째 7층 중 ' + me.keep + '층 지킴' : '한 층도 안 쏟음') + '</div><div class="r' + (me.spilled ? ' red' : '') + '"><span>쏟은 쟁반</span><span>' + me.spilled + '층</span></div><div class="r"><span>아슬아슬 부스터</span><span>' + k.supers + '번</span></div><div class="r"><span>그릇으로 맞힌 상대</span><span>' + k.hits + '번</span></div></div><div class="b"><hr>' + res.map(row).join('') + '<div class="say">' + say + '</div><button class="go" type="button" id="again">다시 배달' + (Q.phone ? '' : '<small>Enter</small>') + '</button></div>';
  setTimeout(() => { if (state !== 'end') return; $('hud').classList.add('off'); $('re').classList.add('off'); $('bill').classList.remove('off'); $('again').onclick = () => start(); }, DEBUG ? 1 : 1150);
}

// ---------- 조작 ----------
const key = {}; const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyX: 'd', ArrowDown: 'b', KeyS: 'b' };
addEventListener('keydown', e => { const m = KM[e.code]; if (m) { key[m] = 1; e.preventDefault(); } if (e.repeat) return; if (e.code === 'Enter' || (e.code === 'Space' && state === 'title')) { e.preventDefault(); if (state === 'title') start(); else if (state === 'end' && time - endT > .7) start(); else if (state === 'pause') resume(); } if (e.code === 'KeyR') again(); if (e.code === 'KeyM') mute(); });
addEventListener('keyup', e => { const m = KM[e.code]; if (m) key[m] = 0; });
const clearKeys = () => { for (const k in key) key[k] = 0; pad.v = 0; pad.id = null; pad.on.clear(); $('pl').className = $('pr').className = ''; drT = null; $('dr').className = ''; };
const pad = { id: null, v: 0, on: new Map() }; let drT = null;
{ const p = $('pad'), set = e => { const r = p.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2); pad.v = Math.abs(x) < 6 ? pad.v || (x < 0 ? 1 : -1) : x < 0 ? 1 : -1; $('pl').className = pad.v > 0 ? 'on' : ''; $('pr').className = pad.v < 0 ? 'on' : ''; pad.on.set(e.pointerId, pad.v); }, up = e => { pad.on.delete(e.pointerId); if (pad.id === e.pointerId) { const left = [...pad.on].pop(); pad.id = left ? left[0] : null; pad.v = left ? left[1] : 0; $('pl').className = pad.v > 0 ? 'on' : ''; $('pr').className = pad.v < 0 ? 'on' : ''; } };
  p.addEventListener('pointerdown', e => { e.preventDefault(); pad.id = e.pointerId; try { p.setPointerCapture(e.pointerId); } catch (x) { /* 잡기 실패해도 누름은 된다 */ } set(e); }); p.addEventListener('pointermove', e => { if (pad.id === e.pointerId) set(e); }); p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  const d = $('dr'), du = e => { if (drT === e.pointerId) { drT = null; d.className = ''; } }; d.addEventListener('pointerdown', e => { e.preventDefault(); drT = e.pointerId; d.className = 'on'; try { d.setPointerCapture(e.pointerId); } catch (x) { /* 위와 같음 */ } }); d.addEventListener('pointerup', du); d.addEventListener('pointercancel', du); }
addEventListener('contextmenu', e => e.preventDefault());
let sure = 0; function again() { if (state === 'end') { if (time - endT > .7) start(); return; } if (state !== 'race' && state !== 'count') return; if (time < sure) { sure = 0; $('re').classList.remove('sure'); start(); return; } sure = time + 2; $('re').classList.add('sure'); setTimeout(() => $('re').classList.remove('sure'), 2000); }
$('re').onclick = () => { again(); $('re').blur(); }; $('go').onclick = () => { if (state === 'title') start(); };
const ICON = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>', off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>' };
function mute() { Snd.init(); Snd.toggle(); $('snd').innerHTML = Snd.muted ? ICON.off : ICON.on; } $('snd').onclick = () => { mute(); $('snd').blur(); }; $('snd').innerHTML = Snd.muted ? ICON.off : ICON.on;
let was = ''; function hold() { clearKeys(); if (state === 'race' || state === 'count') { was = state; state = 'pause'; $('pause').classList.remove('off'); Snd.music(false); Snd.frame({ v: 0, boost: 0, th: 0 }, false); } }
function resume() { if (state !== 'pause') return; $('pause').classList.add('off'); state = was; Snd.init(); Snd.music(true, R.karts[0].lap >= 3); }
$('cont').onclick = resume; addEventListener('blur', () => clearKeys()); document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); });
function read() { inp.steer = clamp((key.l || 0) - (key.r || 0) + pad.v, -1, 1); inp.drift = !!key.d || drT !== null; inp.brake = !!key.b; }

// ---------- 그리기 ----------
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v3 = new THREE.Vector3(), hv = new THREE.Vector3();
function drawKart(k, v, dt, full) {
  // 내 뒤에 바짝 붙은 카트는 카메라를 가리므로 옅게 지운다(뒤차 거울에는 그대로 보인다)
  const o0 = R.karts[0], cd = k.me ? 99 : Math.hypot(k.x - cam.position.x, k.z - cam.position.z), back = (k.x - o0.x) * Math.sin(camH) + (k.z - o0.z) * Math.cos(camH) < -.4, block = !k.me && !full && state !== 'title' && (state === 'end' ? cd < 4.4 : cd < (back ? 6.6 : 3)); if (!full) v.sh = clamp((v.sh ?? 1) + (block ? -dt : dt) * 9, 0, 1); const near = full || k.me ? 1 : v.sh; if (!k.me) { v.root.scale.setScalar(Math.max(.01, near)); v.root.visible = near > .06; }
  const spin = k.spin > 0 ? (1 - k.spin / .62) * TAU * (k.id % 2 ? 1 : -1) : 0; v.root.position.set(k.x, Math.max(0, k.y), k.z); v.root.rotation.y = k.h + k.slip + spin;
  const roll = clamp(k.w * k.v * .0042, -.16, .16); v.roll += (roll - v.roll) * Math.min(1, dt * 9); v.sq += (0 - v.sq) * Math.min(1, dt * 9); v.pop = Math.max(0, (v.pop || 0) - dt * 2.5);
  v.body.rotation.z = v.roll + Math.sin(time * 41 + k.id) * .004 * Math.min(1, k.v / 10); v.body.rotation.x = clamp(k.pitch * .3, -.2, .12); v.body.position.y = Math.sin(time * 47 + k.id * 2) * .008 - v.sq * .3; v.body.scale.set(1 + v.sq * .35, 1 - v.sq * .5, 1 + v.sq * .35);
  const th = k.th, a = clamp(Math.abs(th), 0, 1.15); v.torso.rotation.z = th * .3; v.torso.rotation.x = clamp(-k.pitch * .2, -.1, .22) + (k.boost > 0 ? .12 : 0); v.head.rotation.z = -th * .16; v.head.rotation.y = k.st * .32 + (k.drift ? k.drift * .12 : 0) + (k.pot > 0 ? Math.sin(time * 16) * .5 : 0); v.armR.rotation.z = -th * .28; v.armR.rotation.x = Math.sin(time * 22) * .05 * a; v.armL.rotation.y = k.st * .3;
  const ws = k.drift ? -k.drift * .3 + k.st * .22 : k.st * .42; v.wheels.forEach((w, i) => { if (i < 2) w.g.rotation.y = ws; w.m.rotation.x += k.v * dt / .3; });
  const on = k.boost > 0 && !k.fin; v.flames.forEach(f => { f.m.visible = f.n.visible = on; if (on) { const L = (k.vB > 35 ? 1.75 : 1.15) * rr(.78, 1.12); f.m.scale.set(1.15, 1.15, L); f.n.scale.set(.55, .55, L * .55); } });
  v.pot.visible = k.pot > 0;
  v.root.updateMatrixWorld(true);
  // 쟁반 탑
  hv.set(0, .47, 0).applyMatrix4(v.head.matrixWorld); v.hist.unshift(th); if (v.hist.length > 14) v.hist.pop();
  if (k.n > v.n) { for (let i = v.n; i < k.n; i++) v.tier[i] = { y: 2.6 + (i - v.n) * 1.25, v: 0 }; } v.n = k.n;
  if (!R.tower || near < .1) return; m0.compose(hv, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k.h + k.slip * .25 + spin, 0)), v3.set(near, near, near));
  const n = k.n, phi = .98 + (7 - n) * .03, hot = clamp((a - .74) / .26, 0, 1); let px = 0, py = .02, pz = 0, pa = 0, pp = 0;
  for (let i = 0; i < n; i++) {
    const f = (i + 1) / n, t = v.hist[Math.min(v.hist.length - 1, Math.floor(i * .7))] || 0, jit = Math.max(0, a - .45) * .075, A = clamp(t * phi * Math.pow(f, .75) + Math.sin(time * 39 + i * 1.9) * jit, -.95, .95), Pt = clamp(k.pitch * .55 * f, -.4, .4);
    if (i) { px += Math.sin(pa) * .34; py += Math.cos(pa) * .34; pz += Math.sin(pp) * .34; } pa = A; pp = Pt;
    let dy = Math.abs(Math.sin(time * 33 + i)) * jit * .35 + v.sq * .3 * f; const tr = v.tier[i]; if (tr && tr.y > 0) { tr.v -= 26 * dt; tr.y += tr.v * dt; if (tr.y <= 0) { tr.y = 0; if (k.me) Snd.clink(.1); } dy += tr.y; }
    m1.multiplyMatrices(m0, compose(px, py + dy, pz, 0, 1, 1, 1, Pt, -A)); D.add(0, m1, i + k.id, hot * (.5 + .5 * Math.sin(time * 30)));
    for (let j = 1; j < 4; j++) { const an = i * .95 + j * 2.094, sl = Math.sin(A) * .13; m2.multiplyMatrices(m1, compose(Math.cos(an) * .31 + sl, .015, Math.sin(an) * .31, an + i)); D.add(1 + ((i + j) % 4), m2); }
  }
}
function drawDebris() { for (const d of R.deb) { if (state !== 'title' && Math.abs(d.x - cam.position.x) + Math.abs(d.y - cam.position.y) + Math.abs(d.z - cam.position.z) < 3.6) continue; const s = d.dead ? Math.max(.01, 1 - d.dead / .45) * 1.2 : 1.2; D.add(d.type, compose(d.x, d.y, d.z, d.a, s, s, s, d.rest && d.type === 0 ? 0 : d.b, 0), d.own + 1); } }
// 카메라가 가게나 길가 물건 속으로 들어가지 않게 길 안으로 당긴다
function inLane(k, x, z) { let bi = k.idx, bd = 1e9; for (let q = -40; q <= 40; q += 2) { const i = (k.idx + q + T.N) % T.N, dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } const nx = Math.cos(T.h[bi]), nz = -Math.sin(T.h[bi]), d = (x - T.x[bi]) * nx + (z - T.z[bi]) * nz, o = Math.sign(d) * Math.max(0, Math.abs(d) - CFG.HW - .3); return [x - nx * o, z - nz * o]; }
function camera(dt) {
  const k = R.karts[0], fwd = v3; let tx, ty, tz, lx, ly, lz, fv = portrait ? 74 : 60;
  if (state === 'title') { const a = k.h + Math.sin(time * .22) * .34 + 2.72 + (portrait ? .2 : 0), r = portrait ? 8.6 : 6.6; tx = k.x + Math.sin(a) * -r; tz = k.z + Math.cos(a) * -r; ty = portrait ? 2.7 : 2.0; const side = portrait ? 0 : 2.0; lx = k.x + Math.cos(a) * side; lz = k.z - Math.sin(a) * side; ly = portrait ? .9 : 1.75; fv = portrait ? 58 : 46; cam.position.set(tx, ty, tz); cam.fov = fv; cam.updateProjectionMatrix(); cam.lookAt(lx, ly, lz); return; }
  if (state === 'end') { const a = k.h + 2.5 + (time - endT) * .22, r = portrait ? 8 : 6.8; tx = k.x - Math.sin(a) * r; tz = k.z - Math.cos(a) * r; [tx, tz] = inLane(k, tx, tz); ty = portrait ? 3.4 : 2.7; const u = Math.min(1, (time - endT) * 1.4), side = portrait ? 0 : -2.1; cam.position.lerp(fwd.set(tx, ty, tz), Math.min(1, dt * (1 + u * 6))); cam.fov += ((portrait ? 62 : 52) - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); cam.lookAt(k.x + Math.cos(a) * side, portrait ? -1.3 : 1.7, k.z - Math.sin(a) * side); return; }
  camH = wrap(camH + wrap(k.h + k.slip * .3 - camH) * Math.min(1, dt * 6)); const s = Math.sin(camH), c = Math.cos(camH), n = Math.max(3, k.n); hN += (n - hN) * Math.min(1, dt * 1.6);
  const dB = clamp((k.v - 25) / 12, 0, 1), dst = (portrait ? 8.2 : 6.9) + dB * .7, hg = (portrait ? 4.7 : 3.5) + hN * .2; tx = k.x - s * dst; tz = k.z - c * dst; ty = hg;
  [tx, tz] = inLane(k, tx, tz);
  lx = k.x + s * (portrait ? 5.5 : 6.5); lz = k.z + c * (portrait ? 5.5 : 6.5); ly = portrait ? .9 : 1.45;
  if (swoop > 0) { swoop = Math.max(0, swoop - dt / 2.1); const u = swoop * swoop * (3 - 2 * swoop), a = camH + u * 2.75, r = dst + u * -1; tx = k.x - Math.sin(a) * r; tz = k.z - Math.cos(a) * r; ty = hg * (1 - u) + 2.1 * u; lx = lx * (1 - u) + k.x * u; lz = lz * (1 - u) + k.z * u; ly = ly * (1 - u) + 2 * u; }
  shake = Math.max(0, shake - dt * 1.1); const sh = shake * shake * 3.2; cam.position.set(tx + rr(-sh, sh), Math.max(1, ty + rr(-sh, sh) + Math.max(0, k.y) * .3), tz + rr(-sh, sh)); cam.up.set(0, 1, 0);
  const tf = fv + (k.boost > 0 ? (k.vB > 35 ? 13 : 9) : 0); cam.fov += (tf - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); cam.lookAt(lx, ly, lz); if (k.drift) cam.rotateZ(k.drift * -.022);
}
let hN = 3;
const mapC = $('map'), mx = mapC.getContext('2d'); let MP = null;
function drawMap() {
  if (!MP) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < T.N; i++) { a = Math.min(a, -T.x[i]); b = Math.max(b, -T.x[i]); c = Math.min(c, -T.z[i]); d = Math.max(d, -T.z[i]); } const s = Math.min(200 / (b - a), 232 / (d - c)); MP = { X: x => 12 + (-x - a) * s + (200 - (b - a) * s) / 2, Y: z => 12 + (-z - c) * s + (232 - (d - c) * s) / 2 }; const o = document.createElement('canvas'); o.width = 224; o.height = 256; const q = o.getContext('2d'); q.lineJoin = 'round'; for (const [w, col] of [[21, 'rgba(43,26,18,.55)'], [12, '#fff6df']]) { q.lineWidth = w; q.strokeStyle = col; q.beginPath(); for (let i = 0; i <= T.N; i += 4) { const j = i % T.N; q[i ? 'lineTo' : 'moveTo'](MP.X(T.x[j]), MP.Y(T.z[j])); } q.closePath(); q.stroke(); } q.fillStyle = '#d8321f'; q.fillRect(MP.X(T.x[0]) - 10, MP.Y(T.z[0]) - 2, 20, 5); MP.o = o; }
  mx.clearRect(0, 0, 224, 256); mx.fillStyle = 'rgba(43,26,18,.34)'; mx.beginPath(); mx.roundRect ? mx.roundRect(0, 0, 224, 256, 26) : mx.rect(0, 0, 224, 256); mx.fill(); mx.drawImage(MP.o, 0, 0); const cs = ['#d8321f', '#2f79c9', '#e0a512', '#2f9a58']; for (let i = 3; i >= 0; i--) { const k = R.karts[i]; mx.beginPath(); mx.arc(MP.X(k.x), MP.Y(k.z), i ? 7 : 10, 0, TAU); mx.fillStyle = cs[i]; mx.fill(); mx.lineWidth = i ? 2.5 : 4; mx.strokeStyle = i ? '#fff' : '#2b1a12'; mx.stroke(); }
}
let hudN = 0; function hud() { const k = R.karts[0]; $('tm').textContent = fmt1(k.fin || R.t); if (hudN++ % 4) return; $('rk').textContent = k.rank; $('lp').textContent = Math.min(3, Math.max(1, k.lap)) + '/3'; const t = k.spilled ? '쏟은 쟁반 ' + k.spilled + '층' : '쏟은 쟁반 없음'; if ($('sp').textContent !== t) $('sp').textContent = t; $('tr').className = 'tag' + (k.spilled ? ' hit' : ''); drawMap(); }

// ---------- 돌리기 ----------
const DT = 1 / 60;
function tick(dt) { // 게임 시간 한 걸음
  time += dt; if (state === 'count') { count -= dt; const b = Math.ceil(count / (retry && swoop <= 0 && count < 1.3 ? .62 : .8)); if (b !== lastBeep && b > 0) { lastBeep = b; Snd.count(false); msg(String(Math.min(3, b))); } if (count <= 0) { state = 'race'; R.go = true; Snd.count(true); msg('출발!', 'yel'); } }
  if (state === 'race' || state === 'count' || state === 'end') { read(); step(R, inp, dt, bot); events(); }
  const k = R.karts[0];
  for (const q of R.karts) { if (q.v < 5) continue; if (q.drift || q.spin > 0) { for (const e of [-1, 1]) if (Math.random() < .55) FX.add({ x: q.x - Math.sin(q.h + q.slip) * .8 + Math.cos(q.h) * e * .75, y: .16, z: q.z - Math.cos(q.h + q.slip) * .8 - Math.sin(q.h) * e * .75, vx: rr(-1, 1), vy: rr(.4, 1.5), vz: rr(-1, 1), dr: 1.5, l: rr(.3, .62), s: .22, gr: .95, a: .5, c: COL.smoke }); } if (R.tower && Math.abs(q.th) > .72 && Math.random() < .3) FX.add({ x: q.x + Math.cos(q.h) * q.th * 1.1, y: 2.4 + q.n * .32, z: q.z - Math.sin(q.h) * q.th * 1.1, vx: Math.sin(q.h) * q.v * .7 + rr(-1, 1), vy: rr(1, 3), vz: Math.cos(q.h) * q.v * .7 + rr(-1, 1), g: 14, l: .7, s: .1, c: pick([COL.soup, COL.rice]) }); }
  if (Math.random() < .5 && world.steam.length) { const s = pick(world.steam); if (Math.hypot(s.x - k.x, s.z - k.z) < 60) FX.add({ x: s.x + rr(-.2, .2), y: s.y, z: s.z + rr(-.2, .2), vx: rr(-.2, .2), vy: rr(.7, 1.2), vz: rr(-.2, .2), l: rr(1, 1.7), s: .3, gr: 1.1, a: .34, c: COL.steam }); }
  FX.up(dt); if (state === 'race') { rattleT -= dt; if (rattleT <= 0) { rattleT = .045; const a = Math.abs(k.th); Snd.rattle(a > .3 ? (a - .3) * 1.1 : 0); } }
  if (state === 'race') coach();
  if (pip) { pip.t -= dt; if (pip.t <= 0) { pip = null; $('mir').style.display = 'none'; } }
}
function draw(dt, skip) {
  D.begin(); R.karts.forEach((k, i) => drawKart(k, V[i], dt)); drawDebris(); D.end(); camera(dt); if (skip) return; const k = R.karts[0]; world.follow(k.x + Math.sin(camH) * 12, k.z + Math.cos(camH) * 12); world.jump(k.x, k.z, time); world.sky.position.set(cam.position.x, 0, cam.position.z);
  $('lines').style.opacity = state === 'race' && k.boost > 0 ? .55 : 0; if (k.boost > 0) $('lines').style.transform = 'rotate(' + (Math.floor(time * 24) * 37 % 360) + 'deg)';
  FX.m.material.uniforms.k.value = H * renderer.getPixelRatio() * .5 / Math.tan(cam.fov * Math.PI / 360) * 1; renderer.setViewport(0, 0, W, H); renderer.render(scene, cam);
  if (pip) { D.begin(); R.karts.forEach((k, i) => drawKart(k, V[i], 0, 1)); drawDebris(); D.end(); const b = $('mir').getBoundingClientRect(), q = pip.k, f = [Math.sin(q.h), Math.cos(q.h)]; cam2.position.set(q.x + f[0] * 5.4 + f[1] * 1.2, 2.5, q.z + f[1] * 5.4 - f[0] * 1.2); cam2.lookAt(q.x, 2.0, q.z); cam2.aspect = b.width / b.height; cam2.updateProjectionMatrix(); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setScissor(b.left, H - b.bottom, b.width, b.height); renderer.setViewport(b.left, H - b.bottom, b.width, b.height); renderer.render(scene, cam2); renderer.setScissorTest(false); renderer.shadowMap.autoUpdate = au; }
  Snd.frame(k, state === 'race'); if (state === 'race' || state === 'count') hud();
}
let last = 0, acc = 0, slow = 0, fps = 0; function frame(t) {
  requestAnimationFrame(frame); if (manual) return; let dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (state === 'pause' || state === 'load') return; acc += dt; let n = 0; while (acc >= DT && n < 6) { tick(DT); acc -= DT; n++; } if (n === 6) acc = 0; draw(Math.max(dt, .001));
  // 느린 기기: 그림 크기부터 줄이고 그다음 그림자를 끈다
  if (dt > 0) { fps += (1 / dt - fps) * .05; if (state === 'race' && fps < 42) { slow += dt; if (slow > 2.5) { slow = 0; if (Q.pr > .6) { Q.pr *= .8; fit(); draw(.001); } else if (Q.shadow) { Q.shadow = false; world.light.castShadow = false; } } } else slow = 0; }
}
let manual = false;
async function boot() {
  let font = "'Jua5','Apple SD Gothic Neo','Malgun Gothic',sans-serif"; try { await Promise.race([document.fonts.load('40px Jua5', '쟁반'), new Promise(r => setTimeout(r, 4000))]); } catch (e) { font = "'Malgun Gothic',sans-serif"; }
  const atlas = makeAtlas(font), env = makeEnv(renderer); world = buildWorld(T, scene, atlas, Q); D = dishes(env, scene);
  for (let i = 0; i < 4; i++) { const v = kart(i, env, atlas); const p = new THREE.Mesh(D.geo[4], D.mats[4]); p.scale.setScalar(2.15); p.rotation.set(Math.PI + .28, 0, .16); p.position.set(0, .5, .08); p.visible = false; p.castShadow = true; v.head.add(p); v.pot = p; scene.add(v.root); V.push(v); }
  fit(); setup(true); state = 'title'; $('load').remove(); requestAnimationFrame(frame);
}
window.__jb = { S: () => ({ over, state, t: R && R.t, me: R && { spilled: R.karts[0].spilled, n: R.karts[0].n, lap: R.karts[0].lap, rank: R.karts[0].rank, th: R.karts[0].th, v: R.karts[0].v }, res: lastRes, best }) };
if (DEBUG) Object.assign(window.__jb, { R: () => R, pip: () => pip, T, CFG, V: () => V, cam, scene, renderer, start, fps: () => fps, bot: b => { bot = b; }, manual: b => { manual = b; }, run(sec, each) { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { tick(DT); if (each && each(R) === true) break; if (i % 2 === 0) draw(DT * 2, true); } hudN = 0; draw(DT); }, draw: () => draw(DT), shot: () => { draw(DT); } });
boot().catch(fail);

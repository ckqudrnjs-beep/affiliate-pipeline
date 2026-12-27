/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑: 화면·조작·한 판 흐름. 규칙은 sim.js(고정 틱), 그림은 world.js·figures.js, 효과 fx.js, 소리 audio.js, 글자 화면 ui.js, 순위 rank.js.
import * as THREE from 'three';
import { QS, LOW } from './env.js';
import { makeStage } from './stage.js';
import { buildWorld } from './world.js';
import * as FIG from './figures.js';
import { TIERS, SLOTS, STEP, slotR, slotA, lineA, pathAt, walkR, baseY, WALK_W, angDiff, ANIMAL_SCALE } from './geo.js';
import * as SIM from './sim.js';
import { makeFX } from './fx.js';
import { S as Snd, unlock, setMuted, isMuted } from './audio.js';
import { makeUI } from './ui.js';
import * as RANK from './rank.js';

const canvas = document.getElementById('c');
const st = makeStage(canvas);
const { renderer, scene, camera } = st;
const W = await buildWorld(scene, renderer);
const FX = makeFX(scene, camera, renderer);
const UI = makeUI();
const store = { get: k => { try { return localStorage.getItem('bg_' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('bg_' + k, v); } catch (e) {} } };

// ── 손 칸에 쓰는 동물 얼굴: 실제 인형을 한 번 찍어 씀(그림체가 섞이지 않게)
function makeIcons() {
  const out = {}, sc = new THREE.Scene(); sc.background = new THREE.Color(0xf3e6c8);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x9a8468, 1.5)); const dl = new THREE.DirectionalLight(0xfff2dd, 2.2); dl.position.set(2, 3, 4); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0.75, 1.15, 2.7); cam.lookAt(0, 0.5, 0);
  const pr = renderer.getPixelRatio(), sh = renderer.shadowMap.enabled; renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.shadowMap.enabled = false;
  for (const k of Object.keys(FIG.KINDS)) { let a; try { a = FIG.makeAnimal(k); } catch (e) { continue; } sc.add(a); a.rotation.y = 0.3; renderer.render(sc, cam); out[k] = canvas.toDataURL('image/jpeg', 0.85); sc.remove(a); }
  renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); st.fit();
  return out;
}
UI.setIcons(makeIcons(), FIG.KINDS);

// ── 게임 상태 ↔ 그림
let G = null, mode = 'title', kind = 'day', paused = false, acc = 0, rec = null, watch = null, pace = null, tut = null, endT = 0, idleFull = 0;
const visRot = TIERS.map(() => 0);               // 그려지는 층 회전(칸 단위, 소수)
const animals = TIERS.map(() => Array(SLOTS).fill(null));
const jellies = new Map();
const V = new THREE.Vector3(), P = {};

// 줄 빛띠(같은 색이 선 줄): 줄마다 층 위에 얇은 빛 판 3장
const lineGlow = [];
for (let m = 0; m < SLOTS; m++) {
  const g = new THREE.Group(); g.rotation.y = -lineA(m); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let k = 0; k < TIERS.length; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), mat); p.rotation.x = -Math.PI / 2; p.position.set(slotR(k) - 0.2, TIERS[k].y + 0.36, 0); p.renderOrder = 3; g.add(p); }
  g.visible = false; lineGlow.push({ g, mat });
}
// 체력 띠: 다친 젤리 머리 위. 한 번에 그림(인스턴스)
const BAR_N = 90, barGeo = new THREE.PlaneGeometry(1, 1);
const bars = new THREE.InstancedMesh(barGeo, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false }), BAR_N * 2);
bars.renderOrder = 6; bars.frustumCulled = false; bars.count = 0; scene.add(bars);
const bM = new THREE.Matrix4(), bQ = new THREE.Quaternion(), bS = new THREE.Vector3(), bC = new THREE.Color();
const C_BG = new THREE.Color(0x2a1a10), C_HP = new THREE.Color(0xff6a3d), C_BOSS = new THREE.Color(0xffc233);

const jType = t => FIG.JELLY[t] ? t : ({ color: 'plain', split: 'fat', armor: 'shield', healer: 'fast', boss2: 'boss', boss2b: 'boss', boss3: 'boss' })[t] || 'plain';
function addAnimal(k, j, c) {
  const a = FIG.makeAnimal(FIG.KINDS[c] ? c : 'red'); const ang = slotA(j, 0), r = slotR(k);
  a.position.set(Math.cos(ang) * r, 0.3, Math.sin(ang) * r); a.rotation.y = Math.PI / 2 - ang; a.userData.c = c; a.userData.pop = 1; a.userData.lv = 0;
  W.rims[k].add(a); animals[k][j] = a; return a;
}
function clearBoard() {
  for (const [, o] of jellies) scene.remove(o); jellies.clear();
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) { if (animals[k][j]) { W.rims[k].remove(animals[k][j]); animals[k][j] = null; } W.setSlot && W.setSlot(k, j, null, 0); }
  bars.count = 0; for (const L of lineGlow) L.g.visible = false;
}
function syncAnimals(t, dt) {
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
    const u = G.slots[k][j]; let a = animals[k][j];
    if (u && (!a || a.userData.c !== u.c)) { if (a) W.rims[k].remove(a); a = addAnimal(k, j, u.c); }
    if (!u) { if (a) { W.rims[k].remove(a); animals[k][j] = null; } continue; }
    if (a.userData.lv !== u.lv) { a.userData.lv = u.lv; FIG.setAnimalLevel && FIG.setAnimalLevel(a, u.lv); a.userData.pop = 1; }
    a.userData.pop = Math.max(0, a.userData.pop - dt * 2.6);
    const pop = a.userData.pop, s = ANIMAL_SCALE * (1 + u.lv * 0.07) * (1 + Math.sin(pop * Math.PI) * 0.3);
    a.scale.setScalar(s);
    FIG.animateAnimal(a, t, u.shot, u.cheer);
  }
}
function syncJellies(t, dt, lead) {
  const seen = new Set(); let nb = 0, boss = null;
  for (const m of G.mobs) {
    if (m.dead) continue; seen.add(m.id);
    const D = SIM.MOB[m.type]; let o = jellies.get(m.id);
    if (!o) {
      o = FIG.makeJelly(jType(m.type)); const want = D.r / (o.userData.size || D.r); if (Math.abs(want - 1) > 0.02) o.scale.setScalar(want);
      o.userData.c = null; o.userData.shell = true; scene.add(o); jellies.set(m.id, o); o.userData.born = 1;
    }
    const still = m.stunT > 0, sp = still ? 0 : m.spd * (m.slowT > 0 ? 1 - m.slow : 1);
    pathAt(m.s + sp * lead, P); o.position.set(P.x, P.y, P.z);
    o.rotation.y += angDiff(Math.PI / 2 - P.dir, o.rotation.y) * Math.min(1, dt * 9);
    const mc = D.rainbow ? m.rainbowC : m.type === 'color' ? m.color : null;
    if (mc && o.userData.c !== mc) { o.userData.c = mc; const hex = FIG.KINDS[mc].color; if (FIG.setJellyColor) FIG.setJellyColor(o, hex); else if (o.userData.mat) o.userData.mat.color.set(hex); }
    if (o.userData.shell && !m.shell && D.shell) { o.userData.shell = false; FIG.setJellyCracked && FIG.setJellyCracked(o, true); }
    FIG.animateJelly(o, t, still ? 0.15 : m.slowT > 0 ? 0.55 : 1, m.hit);
    if (o.userData.born > 0) { o.userData.born = Math.max(0, o.userData.born - dt * 3); }
    if (D.boss && (!boss || m.s > boss.s)) boss = m;
    const f = m.hp / m.max;
    if (f < 0.995 && nb < BAR_N && !D.boss) {
      const w = Math.max(0.8, D.r * 1.7), h = 0.13; V.set(P.x, P.y + D.r * 2.1 + 0.35, P.z);
      bS.set(w + 0.06, h + 0.06, 1); bM.compose(V, camera.quaternion, bS); bars.setMatrixAt(nb * 2, bM); bars.setColorAt(nb * 2, C_BG);
      V.addScaledVector(V.set(1, 0, 0).applyQuaternion(camera.quaternion), 0); // (아래에서 왼쪽 맞춤)
      const left = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      V.set(P.x, P.y + D.r * 2.1 + 0.35, P.z).addScaledVector(left, -(1 - f) * w / 2);
      bS.set(Math.max(0.02, w * f), h, 1); bM.compose(V, camera.quaternion, bS); bars.setMatrixAt(nb * 2 + 1, bM); bars.setColorAt(nb * 2 + 1, C_HP);
      nb++;
    }
  }
  bars.count = nb * 2; if (nb) { bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true; }
  for (const [id, o] of jellies) if (!seen.has(id)) { scene.remove(o); jellies.delete(id); }
  UI.boss(boss ? { name: (FIG.JELLY[boss.type] || FIG.JELLY.boss || {}).name || '왕 말랑이', f: boss.hp / boss.max, weak: SIM.MOB[boss.type].rainbow ? boss.rainbowC : null } : null);
}
const slotWorld = (k, j, out) => { const a = slotA(j, visRot[k]); return out.set(Math.cos(a) * slotR(k), TIERS[k].y + 0.3, Math.sin(a) * slotR(k)); };
const toScreen = v => { V.copy(v).project(camera); return { x: (V.x * 0.5 + 0.5) * innerWidth, y: (-V.y * 0.5 + 0.5) * innerHeight }; };

function handleEvents() {
  for (const e of G.ev) {
    switch (e.e) {
      case 'shot': FX.shot(e); if ((G.tick + e.k * 7 + e.j) % 3 === 0) Snd.shot(e.c); break;
      case 'die': {
        const o = jellies.get(e.id), big = SIM.MOB[e.type].boss; const col = o && o.userData.mat ? o.userData.mat.color.getHex() : 0x7fd36a;
        FX.splat(V.set(e.x, e.y, e.z), col, SIM.MOB[e.type].r); Snd.pop(big || e.type === 'fat');
        if (big) { FX.shake = Math.max(FX.shake, 0.9); UI.toast(e.type === 'boss2' ? '둘로 갈라졌어요!' : '왕 말랑이를 막았어요!', 'gold'); buzz(60); }
        break;
      }
      case 'combo': {
        FX.combo(e.A, e.color, e.n, FIG.KINDS[e.color].light); Snd.combo(e.n); UI.combo(e.n, e.color, e.hits); buzz(e.n >= 3 ? 35 : 18);
        if (tut) tutNext(tut.step < 2 ? 2 : 4);
        idleFull = 0;
        break;
      }
      case 'weak': Snd.weak(); if (!tut) UI.toast('게이지가 차면 터져요', 'dim', 3); break;
      case 'rot': Snd.rot(e.k); buzz(6); break;
      case 'place': { Snd.place(); FX.puff(slotWorld(e.k, e.j, V), FIG.KINDS[e.c].light); if (tut && tut.step === 2) tutNext(3); break; }
      case 'lvup': { Snd.merge(); FX.lvup(slotWorld(e.k, e.j, V), 0xffe08a); UI.toast(e.lv === 2 ? '3단! 다 자랐어요' : '2단으로 자랐어요', 'gold'); break; }
      case 'steal': FX.steal(W.pot.position); Snd.steal(); W.pot.userData.shake = 1; UI.hurt(); buzz(40); break;
      case 'block': if ((G.tick & 3) === 0) Snd.block(); break;
      case 'crack': Snd.block(); break;
      case 'wave': if (e.boss) { Snd.boss(); UI.banner(`${e.n}단계`, { boss: '왕 말랑이가 와요', boss2: '쌍둥이 왕이 와요', boss3: '무지개 왕이 와요' }[e.boss]); } else { Snd.wave(); UI.banner(`${e.n}단계`, NEW_AT[e.n] || ''); } break;
      case 'gift': Snd.gift(); if (e.bonus) UI.toast(e.c === 'purple' ? '보라 부엉이가 왔어요! 어느 색 줄에도 껴요' : '분홍 토끼가 왔어요! 어느 색 줄에도 껴요', 'gold'); break;
      case 'clear': if (e.n % 5 === 0) Snd.clear(); break;
      case 'over': Snd[e.win ? 'clear' : 'over'](); break;
    }
  }
  G.ev.length = 0;
}
const NEW_AT = { 3: '날쌘 말랑이: 빨라요', 4: '방패 말랑이: 지나간 뒤에 때려요', 6: '뚱 말랑이: 튼튼해요', 7: '색깔 말랑이: 같은 색에 약해요', 9: '쌍둥이 말랑이: 터지면 둘', 12: '사탕 갑옷: 합동으로 깨요', 14: '꿀물 말랑이: 둘레를 되살려요' };
const buzz = ms => { try { if (LOW && navigator.vibrate && !isMuted()) navigator.vibrate(ms); } catch (e) {} };

// ── 입력: 층을 잡고 끌면 돌아감(손가락을 그대로 따라오고 놓으면 가까운 칸에 딸깍) / 빈 자리를 톡 누르면 앉힘 / 휠·키보드
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function setRay(cx, cy) { ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
function pick(cx, cy) {   // 누른 곳이 어느 층인가(윗면·옆면 모두)
  setRay(cx, cy); const o = ray.ray.origin, d = ray.ray.direction; let best = -1, bt = Infinity;
  for (let k = 0; k < TIERS.length; k++) {
    const R = k === 0 ? walkR(0) + WALK_W / 2 + 0.4 : TIERS[k].r + 0.15, y0 = baseY(k), y1 = TIERS[k].y + 0.35;
    if (d.y < 0) { const t = (y1 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (t > 0 && x * x + z * z <= R * R && t < bt) { bt = t; best = k; } }
    const a = d.x * d.x + d.z * d.z, b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - R * R, D = b * b - 4 * a * c;
    if (D > 0 && a > 1e-9) { const t = (-b - Math.sqrt(D)) / (2 * a), y = o.y + d.y * t; if (t > 0 && y >= y0 && y <= y1 && t < bt) { bt = t; best = k; } }
  }
  return best;
}
function angleAt(cx, cy, k) { setRay(cx, cy); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -1e-4) return null; const t = (TIERS[k].y + 0.3 - o.y) / d.y; return Math.atan2(o.z + d.z * t, o.x + d.x * t); }
let drag = null, selTier = 1;
const canPlay = () => mode === 'play' && G && !G.over && !paused;
function doRot(k, d) { if (canPlay()) SIM.input(G, { type: 'rot', k, d }); }
canvas.addEventListener('pointerdown', e => {
  unlock(); if (!canPlay() || drag) return;
  const k = pick(e.clientX, e.clientY); if (k < 0) return;
  const a = angleAt(e.clientX, e.clientY, k); if (a === null) return;
  drag = { id: e.pointerId, k, last: a, acc: 0, sent: 0, base: G.rot[k], x: e.clientX, y: e.clientY, moved: 0, t0: performance.now() };
  selTier = k; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
});
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  const a = angleAt(e.clientX, e.clientY, drag.k); if (a === null) return;
  drag.acc += angDiff(a, drag.last); drag.last = a;
  if (drag.moved < 9) return;                    // 여기까지는 '톡'일 수 있음
  const steps = Math.round(drag.acc / STEP);
  while (drag.sent < steps) { doRot(drag.k, 1); drag.sent++; }
  while (drag.sent > steps) { doRot(drag.k, -1); drag.sent--; }
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (e.type === 'pointerup' && d.moved < 9 && performance.now() - d.t0 < 450) tapAt(e.clientX, e.clientY);
};
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', e => { if (!canPlay()) return; const k = pick(e.clientX, e.clientY); if (k < 0) return; e.preventDefault(); selTier = k; doRot(k, e.deltaY > 0 ? 1 : -1); }, { passive: false });
function tapAt(cx, cy) {   // 가장 가까운 자리(화면 거리)
  if (!canPlay()) return;
  let best = null, bd = 1e9; const w = new THREE.Vector3();
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) { const s = toScreen(slotWorld(k, j, w).setY(TIERS[k].y + 0.9)); const d = Math.hypot(s.x - cx, s.y - cy); if (d < bd) { bd = d; best = { k, j }; } }
  if (!best || bd > Math.max(46, innerWidth * 0.075)) return;
  if (G.slots[best.k][best.j]) { if (G.hand.length) UI.toast('빈 자리를 눌러요', 'dim'); return; }
  if (!G.hand.length) { UI.toast(G.placed >= 16 && !G.bonus.length ? '보스를 막으면 새 친구가 와요' : '새 동물이 오면 앉힐 수 있어요', 'dim'); return; }
  SIM.input(G, { type: 'place', k: best.k, j: best.j });
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { if (mode === 'play') togglePause(); return; }
  if (!canPlay()) return;
  if (k === '1' || k === '2' || k === '3') selTier = +k - 1;
  else if (k === 'arrowup' || k === 'w') selTier = Math.min(TIERS.length - 1, selTier + 1);
  else if (k === 'arrowdown' || k === 's') selTier = Math.max(0, selTier - 1);
  else if (k === 'arrowleft' || k === 'a') doRot(selTier, 1);
  else if (k === 'arrowright' || k === 'd') doRot(selTier, -1);
  else return;
  e.preventDefault();
});

// ── 처음 하는 사람 길잡이(세 걸음, 30초 안): ① 가운데 층을 쓸어 여우 둘을 한 줄로 → 합동 ② 새 여우를 꼭대기 층에 톡 ③ 게이지가 차면 꼭대기 층을 쓸어 셋을 한 줄로 → 큰 합동
const lineOf = (k, j) => ((j + G.rot[k]) % SLOTS + SLOTS) % SLOTS, redAt = k => G.slots[k].findIndex(u => u && u.c === 'red');
const stepTo = (from, to) => { let d = ((to - from) % SLOTS + SLOTS) % SLOTS; if (d > SLOTS / 2) d -= SLOTS; return d; };
const anchor = (k, m, w) => { const a = lineA(m); return toScreen(w.set(Math.cos(a) * slotR(k), TIERS[k].y + 1.0, Math.sin(a) * slotR(k))); };
function tutNext(step) { if (!tut) return; tut.step = step; tut.t = 0; if (step >= 4) { store.set('tut', '1'); UI.hint(null); tut = null; } }
function tutUpdate(dt) {
  if (!tut) return; tut.t += dt; tut.all = (tut.all || 0) + dt; const w = new THREE.Vector3();
  if (tut.all > 75 || G.over) return tutNext(4);
  const j0 = redAt(0), j1 = redAt(1), j2 = redAt(2);
  if (tut.step === 0) {
    if (j0 < 0 || j1 < 0) return tutNext(4);
    const m0 = lineOf(0, j0), m1 = lineOf(1, j1), d = stepTo(m1, m0);
    if (d === 0) { UI.hint({ text: '같은 색이 한 줄이면 합동!' }); return; }
    UI.hint({ text: '가운데 층을 쓸어서 여우 둘을 한 줄로!', from: anchor(1, m1, w), to: anchor(1, (m1 + Math.sign(d) + SLOTS) % SLOTS, new THREE.Vector3()) });
  } else if (tut.step === 2) {
    if (j2 >= 0 || !G.hand.length) return tutNext(3);
    if (tut.t < 1.1) { UI.hint({ text: '같은 색이 한 줄이면 합동!' }); return; }
    const m = j0 >= 0 ? lineOf(0, j0) : 0; let tm = (m + 1) % SLOTS; const jj = ((tm - G.rot[2]) % SLOTS + SLOTS) % SLOTS;
    UI.hint({ text: '새 친구를 꼭대기 층 빈 자리에 톡!', at: G.slots[2][jj] ? null : anchor(2, tm, w) });
  } else if (tut.step === 3) {
    if (G.gauge < 1) { UI.hint({ text: '게이지가 차면 또 터뜨릴 수 있어요' }); return; }
    if (j0 < 0 || j2 < 0) { UI.hint({ text: '층을 돌려 같은 색을 한 줄로 맞추면 터져요' }); return; }
    const m = lineOf(0, j0), m2 = lineOf(2, j2), d = stepTo(m2, m);
    if (d === 0) UI.hint({ text: '한 칸 뺐다가 다시 맞추면 또 터져요', from: anchor(2, m2, w), to: anchor(2, (m2 + 1) % SLOTS, new THREE.Vector3()) });
    else UI.hint({ text: '꼭대기 층을 쓸어서 셋을 한 줄로!', from: anchor(2, m2, w), to: anchor(2, (m2 + Math.sign(d) + SLOTS) % SLOTS, new THREE.Vector3()) });
  }
}

// ── 한 판 시작·끝
function startGame(k = 'day') {
  kind = k; clearBoard(); watch = null;
  const first = !store.get('tut') && !QS.has('notut');
  const opts = { mod: k === 'week' ? SIM.weekMod() : 'none', endless: k === 'endless' };
  const seed = k === 'week' ? SIM.weekSeed() : k === 'free' ? (Math.random() * 4e9) >>> 0 : k === 'endless' ? SIM.daySeed() + 300000000 : SIM.daySeed();
  rec = { v: 1, kind: k, seed, opts };
  G = SIM.newGame(seed, opts); acc = 0; mode = 'play'; paused = false; endT = 0;
  for (let i = 0; i < TIERS.length; i++) visRot[i] = 0;
  tut = first ? { step: 0, t: 0 } : null;
  const top = RANK.ghostFor(k, seed);          // 같은 판 1위 기록(있으면 속도 비교)
  pace = top ? { nick: top.nick, G: SIM.newGame(seed, top.opts || opts), list: top.inputs, i: 0 } : null;
  UI.show('hud', { kind: k, mod: SIM.MODS[opts.mod], last: G.last }); UI.pace(null);
}
function startWatch(r) {   // 1위 따라 보기: 같은 씨앗에 기록된 입력을 같은 틱에 넣어 그대로 다시 돌림
  clearBoard(); pace = null; tut = null; UI.hint(null);
  G = SIM.newGame(r.seed, r.opts || {}); watch = { list: r.inputs, i: 0, nick: r.nick, speed: 2 }; mode = 'watch'; paused = false; acc = 0; endT = 0;
  for (let i = 0; i < TIERS.length; i++) visRot[i] = 0;
  UI.show('watch', { nick: r.nick, speed: 2 });
}
function togglePause(v) { if (mode !== 'play') return; paused = v === undefined ? !paused : v; UI.pause(paused); }
function finish() {
  if (mode === 'watch') { mode = 'title'; UI.show('title'); refreshTitle(); return; }
  if (mode !== 'play') return; mode = 'over'; UI.hint(null); UI.boss(null);
  const res = Object.assign({}, rec, { stage: SIM.stageOf(G), last: G.last, score: SIM.finalScore(G), pts: G.score, combos: G.combos, best: G.best, kills: G.kills, secs: Math.round(G.t), win: G.win, honey: G.honey, inputs: G.inputs });
  const mine = RANK.saveLocal(res);
  UI.result(res, mine); UI.setGhost(RANK.ghostFor(kind, rec.seed));
  RANK.submit(res).then(r => { UI.rank(r, res); UI.setGhost(RANK.ghostFor(kind, rec.seed)); }).catch(() => UI.rank(null, res));
}
UI.on('start', k => { unlock(); startGame(k); });
UI.on('pause', () => togglePause());
UI.on('resume', () => togglePause(false));
UI.on('mute', () => { setMuted(!isMuted()); store.set('mute', isMuted() ? '1' : ''); UI.muted(isMuted()); });
UI.on('home', () => { mode = 'title'; clearBoard(); G = null; UI.show('title'); refreshTitle(); });
UI.on('retry', () => startGame(kind));
UI.on('watch', r => { unlock(); if (r && r.inputs) startWatch(r); });
UI.on('speed', () => { if (watch) { watch.speed = watch.speed >= 4 ? 1 : watch.speed * 2; UI.speed(watch.speed); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused && G && !G.over) togglePause(true); });
if (store.get('mute')) { setMuted(true); UI.muted(true); }
function refreshTitle() {
  UI.title({ day: SIM.dayKey(), weekMod: SIM.MODS[SIM.weekMod()], best: RANK.localBest() }); UI.setGhost(RANK.ghostFor('day', SIM.daySeed()));
  RANK.resend(); RANK.top('day').then(r => { UI.titleRank(r); UI.setGhost(RANK.ghostFor('day', SIM.daySeed())); }).catch(() => UI.titleRank(null));
}

// ── 그리기 고리
const clock = new THREE.Clock(); let t = 0;
function simTick() {
  if (mode === 'watch') { while (watch.i < watch.list.length && watch.list[watch.i][0] <= G.tick) SIM.replayInput(G, watch.list[watch.i++]); }
  SIM.step(G);
  if (pace && !pace.G.over) { const g = pace.G; while (pace.i < pace.list.length && pace.list[pace.i][0] <= g.tick) SIM.replayInput(g, pace.list[pace.i++]); SIM.step(g); g.ev.length = 0; }
}
function frame(fix) {
  const dt = fix || Math.min(0.05, clock.getDelta()); t += dt;
  const running = G && ((mode === 'play' && !paused) || mode === 'watch');
  if (running) {
    acc += dt * (mode === 'watch' ? watch.speed : 1);
    let n = 0; while (acc >= SIM.DT && n < 10) { if (!G.over) simTick(); acc -= SIM.DT; n++; }
    if (n >= 10) acc = 0;
    handleEvents(); tutUpdate(dt);
    if (mode === 'play' && !tut && G.gauge >= 1 && G.lines.some(Boolean)) { idleFull += dt; if (idleFull > 4) { idleFull = -6; UI.toast('맞춰 둔 줄은 한 칸 뺐다가 다시 맞추면 터져요', 'dim', 2); } } else if (idleFull > 0) idleFull = 0;
    if (G.over) { if (endT <= 0) endT = 1.3; endT -= dt; if (endT <= 0) { endT = 0; finish(); } }
    if (pace) UI.pace({ nick: pace.nick, his: Math.max(1, pace.G.wave), me: Math.max(1, G.wave), over: pace.G.over, win: pace.G.win });
  }
  // 층 회전 그림: 끄는 동안은 손가락을 그대로, 놓으면 가까운 칸으로
  for (let k = 0; k < TIERS.length; k++) {
    let want = G ? G.rot[k] : visRot[k] + dt * 0.08 * (k % 2 ? -1 : 1);
    if (drag && drag.k === k && drag.moved >= 9) want = drag.base + drag.acc / STEP;
    let d = want - visRot[k]; d = ((d + SLOTS / 2) % SLOTS + SLOTS) % SLOTS - SLOTS / 2;
    visRot[k] += G ? d * Math.min(1, dt * (drag && drag.k === k ? 30 : 16)) : d;
    W.rims[k].rotation.y = -visRot[k] * STEP;
  }
  if (G) {
    syncAnimals(t, dt); syncJellies(t, dt, running && !G.over ? acc : 0);
    // 줄 빛띠 + 자리 빛: 같은 색이 선 줄은 은은하게, 게이지가 차 있으면 또렷하게. 손에 동물이 있으면 빈 자리가 깜박
    const ready = G.gauge >= 1, hand = mode === 'play' && G.hand.length > 0;
    for (let m = 0; m < SLOTS; m++) {
      const c = SIM.comboOf(G, m), L = lineGlow[m]; const want = c ? (c.n >= 3 ? 0.5 : 0.3) : 0;
      L.mat.opacity += (want - L.mat.opacity) * Math.min(1, dt * 8); L.g.visible = L.mat.opacity > 0.01; if (c) L.mat.color.set(FIG.KINDS[c.color].light);
    }
    if (W.setSlot) for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
      const u = G.slots[k][j];
      if (u) W.setSlot(k, j, FIG.KINDS[u.c].color, u.buff > 0 ? (ready ? 0.6 + Math.sin(t * 7) * 0.3 : 0.35) : 0);
      else W.setSlot(k, j, null, hand ? 0.45 + Math.sin(t * 5 + k + j) * 0.3 : 0);
    }
    if (W.pot) { const s = W.pot.userData.shake || 0; W.pot.userData.shake = Math.max(0, s - dt * 2.2); W.pot.rotation.z = Math.sin(t * 42) * 0.07 * s; if (W.honey) W.honey.scale.y = 0.12 + 0.88 * (G.honey / G.honeyMax); }
    if (mode === 'play' || mode === 'watch') UI.hud(G);
  }
  W.update && W.update(t, dt);
  FX.update(dt);
  const sh = FX.shake; camera.position.copy(st.camBase); if (sh > 0.001) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; } camera.lookAt(st.target);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => frame());
UI.show('title'); refreshTitle();

// 사이트 쪽(게임 페이지)과 시험·사진 도구가 쓰는 손잡이(게임에는 영향 없음). busy() = 판을 하는 중(게임 페이지가 '한 번 더!' 확인에 씀)
window.__bg = {
  busy: () => mode === 'play' && !!G && !G.over,
  get G() { return G; }, get mode() { return mode; }, SIM, FIG, W, st, scene, camera, renderer, startGame, startWatch, finish,
  input: a => SIM.input(G, a),
  fast: n => { for (let i = 0; i < n && !G.over; i++) { simTick(); G.ev.length = 0; } },
  load: (record, tick) => { startWatch(record); watch.speed = 0; while (!G.over && G.tick < tick) { simTick(); G.ev.length = 0; } },
  xy: (k, m) => anchor(k, m, new THREE.Vector3()), frames: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt); }, get tut() { return tut && tut.step; },
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries }),
};
if (QS.has('auto')) startGame(QS.get('auto') || 'day');

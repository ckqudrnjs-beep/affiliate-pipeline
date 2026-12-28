// 새 맵(밀물전)의 '보이는 모양'과 '총알이 막히는 모양'이 같은지 재는 검사(12/27 감독: 배 계단·모래자루·나무 계단 밑).
// 막힘 상자마다 네 옆 바깥에서 안쪽으로 짧은 선을 쏘아, 그린 세모에 닿는 거리와 castRay 거리를 견준다. 그림은 화면 없이 만든다.
//   node tools/isle_tide_match.mjs dune|cliff|yard [mobile]   → 어긋난 상자 목록(JSON)
import fs from "fs"; import path from "path"; import { fileURLToPath, pathToFileURL } from "url";
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), "../playground/static/duel-app"), map = process.argv[2], mobile = process.argv[3] === "mobile";
const tmp = process.env.TMPDIR || "/tmp", mod = path.join(tmp, "three-" + process.pid + ".mjs"); fs.copyFileSync(path.join(APP, "vendor/three.module.js"), mod);
const THREE = await import(pathToFileURL(mod)); fs.unlinkSync(mod);
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === "width" || k === "height" ? 64 : k === "data" ? new Uint8ClampedArray(1024 * 1024 * 4) : any(), set: () => true, apply: () => any() });
const el = () => ({ width: 1, height: 1, style: {}, getContext: () => any(), addEventListener() {} });
const win = globalThis.window = { THREE, addEventListener() {}, location: { search: "" }, devicePixelRatio: 1 }; globalThis.document = { createElement: el, createElementNS: el }; globalThis.Image = class { set src(v) {} };
globalThis.CanvasRenderingContext2D = function () {};
for (const f of ["island-sim", "island-arena", "island-tide2", "island-tide"]) (0, eval)(fs.readFileSync(APP + "/" + f + ".js", "utf8"));
const S = win.ISLE_SIM, st = S.createMatch(77, { mode: "tide4", dmap: map }), W = st.world, obj = () => new THREE.Mesh(new THREE.BufferGeometry(), { uniforms: new Proxy({}, { get: (t, k) => t[k] || (t[k] = { value: 0 }) }), fragmentShader: "", vertexShader: "" });
const tm = () => new THREE.MeshBasicMaterial({ transparent: true }), bg = () => new THREE.BufferGeometry();
const V = { sun: [0.5, 0.7, 0.5], fog: ["#fff", 0.004], sky: {}, light: {}, water: {} }, U = () => ({ value: 0 }), H = { VARIANTS: { day: V }, WET_U: U(), ZONE_U: U(), SEA_T: U(), WEATHER_U: new Proxy({}, { get: (t, k) => t[k] || (t[k] = U()) }), heightTexture: () => new THREE.Texture(), makeSky: obj, farScene: () => new THREE.Group(), own: t => t, patch: m => m, lit: m => m, makeWater: obj, pickupMesh: obj, palmMat: tm, leafMat: tm, palm: bg, bush: bg, tree: bg };
for (const D of W.doors || []) S.doorBreak(st, D, null, 0, 0);   // 여닫는 문짝은 island-door.js 가 따로 그림 → 여기서는 떼고 견줌
const g = win.ISLE_TIDE.build(W, { mobile, variant: "day" }, H);
// ── 그린 세모 모으기(천·풀·그림자 속심·붙임 그림 빼고)
const C = 2, cells = new Map(), T = []; g.root.updateMatrixWorld(true);
g.root.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position || o === g.water || o === g.sky) return; const m = o.material; if (!m || m.colorWrite === false || m.transparent || /^(cloth|grass|paint|glow|sign|farw|contact|decal|shcore)$/.test(o.name)) return; const two = m.side === THREE.DoubleSide;
  const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, v = new THREE.Vector3(), at = i => { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z]; };
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]), z0 = Math.min(a[2], b[2], c[2]), z1 = Math.max(a[2], b[2], c[2]); if (x0 > 75 || x1 < -75 || z0 > 75 || z1 < -75 || x1 - x0 > 90) continue; const k = T.push([a, b, c, two]) - 1; for (let q = Math.floor(x0 / C); q <= Math.floor(x1 / C); q++) for (let w = Math.floor(z0 / C); w <= Math.floor(z1 / C); w++) { const key = q * 1000 + w; (cells.get(key) || cells.set(key, []).get(key)).push(k); } } });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function drawn(o, d, max) { let best = Infinity; const seen = new Set(); for (let s = 0; s <= max; s += 0.5) for (const k of cells.get(Math.floor((o[0] + d[0] * s) / C) * 1000 + Math.floor((o[2] + d[2] * s) / C)) || []) { if (seen.has(k)) continue; seen.add(k); const [a, b, c, w] = T[k], e1 = sub(b, a), e2 = sub(c, a), p = cr(d, e2), q = dt(e1, p); if (w ? Math.abs(q) < 1e-9 : q < 1e-9) continue; const t = sub(o, a), u = dt(t, p) / q; if (u < 0 || u > 1) continue; const r = cr(t, e1), v = dt(d, r) / q; if (v < 0 || u + v > 1) continue; const l = dt(e2, r) / q; if (l > 0 && l < best && l <= max) best = l; } return best; }
const inside = (x, y, z) => W.colliders.some(c => !c.vd && Math.abs(x - c.x) < (c.hw || c.r || 0) + 0.02 && Math.abs(z - c.z) < (c.hd || c.r || 0) + 0.02 && y > c.y0 - 0.02 && y < c.y1 + 0.02), out = []; let n = 0;
for (const c of W.colliders) { if (c.t !== "box" || c.vd || c.rot || c.hw < 0.1 && c.hd < 0.1 || c.hid && c.m === "hull") continue; let bad = 0, all = 0, ex = null;
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const L = ax ? c.hw : c.hd, D = ax ? c.hd : c.hw, m = Math.min(12, Math.max(2, Math.ceil(L * 2 / 0.45))); for (let i = 0; i < m; i++) for (const h of [0.17, 0.38, 0.63, 0.87]) { const u = -L + 2 * L * (i + 0.47) / m, y = c.y0 + (c.y1 - c.y0) * h, o = ax ? [c.x + u, y, c.z + sg * (D + 0.6)] : [c.x + sg * (D + 0.6), y, c.z + u], d = ax ? [0, 0, -sg] : [-sg, 0, 0]; if (inside(...o) || y < S.heightAt(W, o[0], o[2]) + 0.12) continue; all++; n++;
    const R = 1.4 + Math.min(2 * D, 2), one = o => { const a = drawn(o, d, R), hh = S.castRay(st, o[0], o[1], o[2], d[0], d[1], d[2], R, -1, false), b = hh.hit ? hh.t : Infinity; return a === b || Math.abs(a - b) <= 0.4 || b < 0.02 ? null : [a, b]; };
    const q = one(o); if (!q || !one([o[0], o[1] + 0.07, o[2]])) continue; const [a, b] = q;   // 자루 사이 골·받침목 틈처럼 가는 틈은 어긋남으로 안 봄
    bad++; if (!ex) ex = [o.map(v => +v.toFixed(2)), d, a === Infinity ? null : +a.toFixed(2), b === Infinity ? null : +b.toFixed(2)]; } }
  if (bad) out.push({ m: c.m, rp: !!c.rp, hid: !!c.hid, x: +c.x.toFixed(2), z: +c.z.toFixed(2), y: [+c.y0.toFixed(2), +c.y1.toFixed(2)], w: [c.hw, c.hd].map(v => +v.toFixed(2)), bad, all, ex }); }
out.sort((a, b) => b.bad / b.all - a.bad / a.all); console.log(JSON.stringify({ tris: T.length, rays: n, bad: out.reduce((s, o) => s + o.bad, 0), out }));

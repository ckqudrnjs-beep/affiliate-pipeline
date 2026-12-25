/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 카트(고무 대야·생선 상자·양은 냄비·채소 소쿠리), 배달꾼, 쟁반과 그릇. 모두 코드로 만든 도형.
import * as THREE from '/duel-app/vendor/three.module.js';
import { Build, G, on, compose } from './world.js';

const I = new THREE.Matrix4();
const lathe = (pts, seg = 18) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); return g; };

// 반사용 하늘(쇠쟁반·냄비가 번쩍이게)
export function makeEnv(renderer) {
  const s = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.55,.42,.30),vec3(1.05,.86,.62),smoothstep(-.35,.05,n.y));c=mix(c,vec3(.55,.78,1.),smoothstep(.05,.7,n.y));gl_FragColor=vec4(c,1.);}' }));
  s.add(sky); const b = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(5), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  b('#fff1d0', -20, 26, 20, 16, 16); b('#ffffff', 24, 18, -10, 10, 20); b('#3a2a20', 0, 4, -30, 60, 12);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, .02); p.dispose(); return rt.texture;
}

// ---------- 그릇 ----------
export function dishes(env, scene, cap = 130) {
  const mk = f => { const b = new Build(); f(on(b, I)); return b.geo(); };
  const L = {
    tray: lathe([[0, -.014], [.53, -.014], [.625, .05], [.632, .068], [.612, .068], [.52, .014], [0, .014]], 26),
    steel: lathe([[0, 0], [.1, 0], [.19, .08], [.215, .175], [.2, .178], [.17, .09], [0, .06]]),
    ttuk: lathe([[0, 0], [.15, 0], [.225, .09], [.24, .17], [.225, .195], [.2, .185], [.19, .12], [0, .1]]),
    plate: lathe([[0, 0], [.11, 0], [.22, .06], [.225, .078], [.11, .03], [0, .03]]),
    pot: lathe([[0, 0], [.19, 0], [.22, .025], [.225, .18], [.236, .186], [.212, .19], [.2, .05], [0, .05]]),
  };
  const geo = [
    mk(o => o.put(L.tray, '#ffffff', 0, 0, 0, 1, 1, 1)),
    mk(o => { o.put(L.steel, '#d7dde2', 0, 0, 0, 1, 1, 1); o.put(G.half, '#fffdf4', 0, .13, 0, .19, .12, .19); for (let i = 0; i < 5; i++) o.put(G.ico, '#2c2320', Math.cos(i * 1.7) * .06, .245, Math.sin(i * 1.7) * .06, .014, .008, .014); }),
    mk(o => { o.put(L.ttuk, '#3a2a25', 0, 0, 0, 1, 1, 1); o.put(G.tube, '#dd4316', 0, .15, 0, .2, .03, .2); for (const [x, z, r] of [[.07, .05, .3], [-.08, .02, 1], [.01, -.09, .6]]) o.box('#fff6e0', x, .18, z, .085, .06, .085, r); for (const [x, z] of [[.02, .02], [-.05, .1], [.1, -.05]]) o.put(G.cyl6, '#4fae3a', x, .185, z, .022, .035, .022); for (const e of [-1, 1]) o.box('#3a2a25', e * .25, .15, 0, .08, .05, .1); }),
    mk(o => { o.put(L.plate, '#fbfbf7', 0, 0, 0, 1, 1, 1); for (const [x, z, s] of [[0, 0, .1], [.08, .03, .075], [-.07, .05, .08], [.01, -.08, .075]]) o.put(G.ico, '#e23a22', x, .085, z, s, s * .8, s, x * 40); o.put(G.ico, '#ffd9a8', .03, .14, .03, .05, .035, .05); o.put(G.ico, '#58a83e', -.05, .13, -.02, .035, .025, .05); }),
    mk(o => { o.put(L.pot, '#f2c22e', 0, 0, 0, 1, 1, 1); o.put(G.tube, '#e9662a', 0, .15, 0, .205, .02, .205); for (let i = 0; i < 6; i++) o.put(G.cyl6, '#ffe08a', Math.cos(i * 1.05) * .09, .17, Math.sin(i * 1.05) * .09, .022, .2, .022, i * 1.05, 1.5708); o.put(G.tube, '#ffffff', .03, .185, .01, .085, .02, .085); o.put(G.half, '#ff9d1c', .03, .19, .01, .04, .035, .04); for (const e of [-1, 1]) { o.box('#d8a21c', e * .27, .15, 0, .09, .03, .13); } }),
  ];
  const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .92, roughness: .2, envMap: env, envMapIntensity: 1 }), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .4, envMap: env, envMapIntensity: .8 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, envMap: env, envMapIntensity: .5 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, envMap: env, envMapIntensity: .7 }), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .3, envMap: env, envMapIntensity: 1 })];
  const im = geo.map((g, i) => { const m = new THREE.InstancedMesh(g, mats[i], cap); m.castShadow = true; m.receiveShadow = i === 0; m.frustumCulled = false; m.count = 0; if (i === 0) for (let j = 0; j < cap; j++) m.setColorAt(j, new THREE.Color('#fff')); scene.add(m); return m; });
  const TC = ['#b4bdc6', '#e8b545', '#b4bdc6', '#d9705c', '#b4bdc6', '#e8b545', '#7fb2d6'].map(c => new THREE.Color(c)), hot = new THREE.Color('#ff6a3a'), tmp = new THREE.Color();
  return { im, geo, mats, begin() { im.forEach(m => { m.count = 0; }); }, add(type, m, tint, heat) { const o = im[type]; if (o.count >= cap) return; o.setMatrixAt(o.count, m); if (type === 0) { tmp.copy(TC[(tint || 0) % 7]); if (heat) tmp.lerp(hot, heat); o.setColorAt(o.count, tmp); } o.count++; }, end() { im.forEach((m, i) => { m.instanceMatrix.needsUpdate = true; if (i === 0) m.instanceColor.needsUpdate = true; }); } };
}

// ---------- 카트와 배달꾼 ----------
const SKIN = '#f5c8a0';
function face(o, brow = '#33261f', o2 = {}) {
  for (const e of [-1, 1]) { o.put(G.sph, '#231a17', e * .13, .02, .335, .045, .062, .03); o.put(G.sph, '#ffffff', e * .13 + .014, .045, .36, .014, .018, .01); o.put(G.sph, '#ef8f7c', e * .215, -.075, .285, .062, .038, .03); o.box(brow, e * .135, .125, .335, .11, .03, .03, 0, 0, e * -.12 * (o2.brow ?? 1)); }
  o.put(G.sph, '#eeb48c', 0, -.03, .372, .04, .035, .035); o.put(G.sph, '#7c2b25', 0, -.135, .325, .058, .046, .03); o.put(G.sph, '#e8776d', 0, -.158, .338, .036, .02, .02);
}
export function kart(id, env, atlas) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: 0, envMap: env, envMapIntensity: .55, alphaHash: id > 0 }), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (B, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(B.geo(), mat); m.castShadow = true; m.receiveShadow = true; m.position.set(x, y, z); p.add(m); return m; };
  const b = new Build(), o = on(b, I), t = new Build(), to = on(t, I), h = new Build(), ho = on(h, I);
  // 밑판·축
  o.box('#4a4b50', 0, .3, 0, 1.05, .14, 1.75); for (const z of [-.7, .72]) o.cyl('#3b3c40', 0, .31, z, .06, 1.55, 0, 1.5708);
  o.box('#5d6168', 0, .5, -1.02, .7, .34, .3); for (const e of [-1, 1]) { o.put(G.tube, '#a9b0b8', e * .24, .56, -1.24, .1, .34, .1, 0, 1.5708); o.put(G.tube, '#26272b', e * .24, .56, -1.415, .075, .02, .075, 0, 1.5708); }
  o.box('#c9ced4', 0, .4, 1.16, 1.2, .16, .1); for (const e of [-1, 1]) o.put(G.sph, '#fff3b0', e * .42, .56, 1.1, .11, .11, .07);
  o.put(G.cyl6, '#8d949c', 0, .95, .66, .03, .5, .03, 0, -.5); o.put(G.cyl6, '#8d949c', 0, 1.17, .56, .028, .72, .028, 0, 0, 1.5708); for (const e of [-1, 1]) o.put(G.cyl6, '#2a2a2e', e * .33, 1.17, .56, .042, .17, .042, 0, 0, 1.5708);
  let shirt = '#fbf4e4', ap = '#2d4f91', sleeve = '#fbf4e4', wheel = '#f3c237';
  if (id === 0) { // 빨간 고무 대야
    const g = lathe([[0, .34], [.62, .34], [.7, .38], [.96, .84], [1.05, .86], [1.07, .93], [1, .96], [.9, .9], [.66, .46], [0, .46]], 22); o.put(g, '#d23a2b', 0, 0, 0, .84, 1, 1.12); for (const [y, r] of [[.52, .8], [.68, .885]]) o.put(new THREE.TorusGeometry(1, .022, 5, 24), '#b02c20', 0, y, 0, r * .845, r * 1.125, 1, 0, 1.5708); }
  else if (id === 1) { // 파란 생선 상자
    shirt = '#f1f4f6'; sleeve = '#f1f4f6'; ap = '#f2b632'; wheel = '#dfe6ea'; o.box('#2f79c9', 0, .42, 0, 1.6, .16, 2.1); for (const e of [-1, 1]) { for (const y of [.62, .84]) { o.box('#2f79c9', e * .8, y, 0, .08, .14, 2.12); o.box('#2f79c9', 0, y, e * 1.03, 1.62, .14, .08); } for (const z of [-1.02, -.35, .35, 1.02]) o.box('#25629f', e * .8, .7, z, .11, .46, .11); } o.box('#eaf7ff', 0, .72, -.74, 1.4, .3, .5); for (let i = 0; i < 4; i++) { o.put(G.ico1, ['#8fb2c6', '#6f93ab', '#a9c4d2', '#7ea2b8'][i], -.48 + i * .32, 1.0, -.8, .11, .34, .08, 0, -.35, (i - 1.5) * .16); o.put(G.cone, '#5d8198', -.48 + i * .32 + (i - 1.5) * -.05, 1.33, -.9, .15, .18, .05, 0, 2.8); } }
  else if (id === 2) { // 노란 양은 냄비
    shirt = '#f7a8bd'; sleeve = '#f7a8bd'; ap = '#fffaf0'; wheel = '#d6433a'; const g = lathe([[0, .34], [.84, .34], [.92, .4], [.95, .9], [1.0, .92], [.99, .98], [.9, .97], [.86, .46], [0, .46]], 24); o.put(g, '#eebd34', 0, 0, 0, .86, 1, 1.1); o.put(new THREE.TorusGeometry(1, .02, 5, 26), '#c8952a', 0, .62, 0, .8, 1.03, 1, 0, 1.5708); for (const e of [-1, 1]) { o.put(new THREE.TorusGeometry(.17, .045, 6, 12, Math.PI), '#c8952a', e * .83, .8, 0, 1, 1, 1, e * 1.5708, 1.5708 * .9); } }
  else { // 초록 채소 소쿠리
    shirt = '#e8913c'; sleeve = '#e8913c'; ap = '#2f7a46'; wheel = '#f4efe0'; const g = lathe([[0, .34], [.66, .34], [.9, .86], [.98, .88], [.98, .95], [.88, .94], [.62, .46], [0, .46]], 14); o.put(g, '#2f9a58', 0, 0, 0, .86, 1, 1.12); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; o.box('#1f7440', Math.sin(a) * .73, .64, Math.cos(a) * .95, .05, .46, .05, a, .35); } for (let i = 0; i < 3; i++) { o.put(G.ico1, '#f3f4df', -.42 + i * .42, .98, -.72, .2, .3, .2, i, -.3); o.put(G.ico, '#6fbf4a', -.42 + i * .42, 1.2, -.8, .22, .2, .2, i * 2); } for (let i = 0; i < 5; i++) o.put(G.cyl6, i % 2 ? '#5cae3f' : '#3f8f35', .6, 1.12 + (i % 3) * .06, -.6 + i * .06, .028, .8, .028, i, -.7); }
  add(b, body);
  // 몸통(앞치마·끈·등 뒤 리본)
  to.put(G.taper, shirt, 0, .33, 0, .36, .78, .3); to.put(G.sph, shirt, 0, .68, 0, .3, .17, .24); to.box(ap, 0, .24, .24, .5, .56, .12); to.box(ap, 0, .3, 0, .7, .09, .61); for (const e of [-1, 1]) { to.box(ap, e * .1, .5, -.245, .07, .5, .05, 0, .12, e * .5); to.put(G.ico1, ap, e * .15, .3, -.34, .14, .09, .05, 0, 0, e * .35); to.box(ap, e * .07, .12, -.33, .07, .26, .03, 0, 0, e * .25); } to.put(G.ico, ap, 0, .3, -.35, .055, .055, .05);
  const torso = new THREE.Group(); torso.position.set(0, .72, -.12); body.add(torso); add(t, torso);
  // 머리
  ho.put(G.sph, SKIN, 0, 0, 0, .37, .36, .36); for (const e of [-1, 1]) ho.put(G.sph, SKIN, e * .36, -.01, -.01, .065, .085, .05);
  if (id === 0) { face(ho); ho.put(G.sph, '#3a2a22', 0, .04, -.045, .385, .365, .36); ho.put(new THREE.TorusGeometry(1, .13, 6, 22), '#ffffff', 0, .13, -.01, .375, .37, .45, 0, 1.5708 - .1); ho.put(new THREE.TorusGeometry(1, .03, 5, 22), '#3f86d8', 0, .15, -.01, .405, .4, .45, 0, 1.5708 - .1); ho.put(G.ico1, '#ffffff', 0, .1, -.42, .08, .07, .06); for (const e of [-1, 1]) ho.box('#ffffff', e * .09, 0, -.45, .09, .2, .03, 0, -.2, e * .5); }
  else if (id === 1) { face(ho, '#231a17', { brow: -1.4 }); ho.put(G.sph, '#231d1b', 0, .02, -.05, .38, .355, .355); ho.put(G.half, '#2563a8', 0, .06, -.01, .4, .33, .4); ho.put(G.tube, '#1d4f88', 0, .08, .33, .27, .035, .2); ho.box('#fff', 0, .2, .375, .2, .12, .03, 0, -.3); }
  else if (id === 2) { face(ho, '#4c3429'); const n = 26; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .5 && y < .55) continue; ho.put(G.ico1, i % 3 ? '#4a332b' : '#5a4036', x * .36, y * .34 + .05, z * .35 - .03, .135, .13, .135); } ho.put(G.ico, '#ff5f8f', .27, .28, .2, .07, .07, .05); }
  else { face(ho, '#2a201c'); ho.put(G.sph, '#241b18', 0, .05, -.05, .385, .37, .36); for (let i = 0; i < 5; i++) ho.put(G.cone, '#241b18', -.18 + i * .09, .29, .22 - Math.abs(i - 2) * .03, .07, .18, .07, 0, 1.1); ho.put(new THREE.TorusGeometry(1, .1, 6, 20), '#35a85a', 0, .12, -.01, .38, .375, .45, 0, 1.5708 - .1); }
  ho.put(new THREE.TorusGeometry(1, .34, 7, 18), '#f1dca0', 0, .385, 0, .2, .2, .2, 0, 1.5708); ho.put(new THREE.TorusGeometry(1, .1, 5, 18), '#d8574a', 0, .43, 0, .2, .2, .2, 0, 1.5708);
  const head = new THREE.Group(); head.position.set(0, 1.0, .02); torso.add(head); add(h, head);
  // 팔: 오른팔은 쟁반을 받치고 왼팔은 손잡이
  const arm = (pts, col) => { const a = new Build(), q = on(a, I); for (let i = 0; i < pts.length - 1; i++) { const p = new THREE.Vector3(...pts[i]), r = new THREE.Vector3(...pts[i + 1]), d = r.clone().sub(p), l = d.length(), m = new THREE.Matrix4().compose(p.clone().add(r).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(i ? .075 : .1, l, i ? .075 : .1)); a.add(G.cyl6, i ? SKIN : col, m); q.put(G.sph, i ? SKIN : col, ...pts[i + 1], i ? .1 : .095, i ? .1 : .095, i ? .1 : .095); } q.put(G.sph, col, ...pts[0], .125, .125, .125); return a; };
  const armR = new THREE.Group(), armL = new THREE.Group(); torso.add(armR, armL); armR.position.set(-.32, .66, 0); armL.position.set(.32, .66, 0);
  add(arm([[0, 0, 0], [-.26, .3, .04], [-.16, .74, .06]], sleeve), armR); add(arm([[0, 0, 0], [.1, -.24, .26], [-.02, -.2, .62]], sleeve), armL);
  // 바퀴
  const wb = new Build(), wo = on(wb, I); wo.put(G.tube, '#2a2a2d', 0, 0, 0, .3, .24, .3, 0, 0, 1.5708); wo.put(G.tube, wheel, 0, 0, 0, .17, .26, .17, 0, 0, 1.5708); wo.put(G.box, '#6b6b70', 0, 0, 0, .275, .07, .3); wo.put(G.box, '#6b6b70', 0, 0, 0, .275, .3, .07); const wg = wb.geo();
  const wheels = [[.76, .72], [-.76, .72], [.76, -.7], [-.76, -.7]].map(([x, z]) => { const g = new THREE.Group(), m = new THREE.Mesh(wg, mat); m.castShadow = true; g.position.set(x, .3, z); g.add(m); root.add(g); return { g, m }; });
  // 부스터 불꽃
  const fg = new THREE.ConeGeometry(.12, 1, 8, 1, true); fg.translate(0, .5, 0); fg.rotateX(-Math.PI / 2); const flames = [-1, 1].map(e => { const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#59b8ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })), n = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(e * .24, .56, -1.4); n.position.copy(m.position); n.scale.set(.5, .5, .55); body.add(m, n); m.visible = n.visible = false; return { m, n }; });
  if (id === 0) { const g = new THREE.PlaneGeometry(.62, .3), uv = atlas.uv.plate, U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: atlas.tex })); m.position.set(0, .74, -1.2); m.rotation.y = Math.PI; m.rotation.x = -.12; body.add(m); }
  return { root, body, torso, head, armR, armL, wheels, flames, tier: [], n: 0, spinA: 0, pot: null, mat, roll: 0, sq: 0 };
}
void compose;

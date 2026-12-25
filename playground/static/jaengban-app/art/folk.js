/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 가게 사람 셋(두건 할머니·모자 아저씨·파마 아주머니)과 나무 갓. 카트 인물과 같은 메셔·재질을 쓴다.
import * as THREE from '/duel-app/vendor/three.module.js';
import { Shape, D, MT, field, mat4 as m4, lathe, pipe, cloth, patch, patterns, uber, vnoise } from './shape.js';

const I4 = m4(), sph = (a, b) => new THREE.SphereGeometry(1, a, b), SH = 1, AP = 2, HA = 3, C = h => new THREE.Color(h), mix = (a, b, t) => C(a).lerp(C(b), Math.max(0, Math.min(1, t)));
const front = (F, x, y) => { let z = .7; for (let i = 0; i < 40; i++) { const d = F(x, y, z); if (d < .001) break; z -= d * .8; } return z; };

// kind 0 두건 할머니 1 모자 아저씨 2 파마 아주머니. 색 칸(slot): 1 윗옷 2 앞치마·모자 3 머리카락, 0 은 제 색
export function folk(kind, low, k = low ? [2.5, 2.6, 2.7][kind] : [1.7, 1.63, 1.8][kind]) {
  const s = new Shape(), G = (g, c, m, mt, slot = 0, o) => s.add(g, c, m || I4, mt, slot, o), W = '#ffffff', skin = ['#efbd97', '#d79c70', '#f4c8a6'][kind], fat = [1.06, 1, 1.1][kind], no = { noAO: 1 };
  // 윗옷: 몸통·어깨·걷어 올린 소매를 한 덩어리로
  const arms = [ // 어깨, 팔꿈치, 손목 (오른쪽, 왼쪽)
    [[[.25, 1.2, 0], [.42, .99, .13], [.13, 1.09, .38]], [[-.25, 1.2, 0], [-.42, .99, .13], [-.13, 1.05, .38]]],
    [[[.28, 1.21, 0], [.52, 1.14, .1], [.6, 1.46, .16]], [[-.28, 1.21, 0], [-.45, .99, .06], [-.33, .97, .33]]],
    [[[.26, 1.2, 0], [.48, 1.04, .14], [.5, 1.3, .3]], [[-.26, 1.2, 0], [-.48, 1.04, .14], [-.5, 1.3, .3]]]][kind];
  const body = [{ d: D.ell(0, .74, 0, .31 * fat, .4, .235 * fat) }, { d: D.ell(0, 1.08, 0, .27, .22, .19), k: .14 }], half = (a, b) => a.map((v, i) => v + (b[i] - v) * .97), bf = field({ f: body });
  s.soft({ f: [...body, ...arms.map(([a, b]) => ({ d: D.cap(a, half(a, b), .108, .094), k: .09 }))], box: [[-.62, .4, -.3], [.62, 1.36, .32]], cell: .083 * k, color: W, mat: MT.cloth, bone: SH, hide: (x, y) => (y < .44 ? -1 : 1) });
  arms.forEach(([a, b, c], j) => { const cuff = b.map((v, i) => v + (c[i] - v) * .06), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(c[0] - b[0], c[1] - b[1], c[2] - b[2]).normalize());
    G(pipe([b, b.map((v, i) => (v + c[i]) / 2 + (i === 1 ? -.004 : 0)), c], .062, low ? 1 : 2, low ? 5 : 7), skin, null, MT.skin); if (!low) G(new THREE.TorusGeometry(.083, .025, 3, 6), '#f4ecdc', new THREE.Matrix4().compose(new THREE.Vector3(...cuff), q, new THREE.Vector3(1, 1, 1)), MT.cloth);
    const up = kind && (kind === 2 || j === 0) ? 1 : 0; G(sph(low ? 4 : 6, low ? 3 : 4), kind === 1 ? '#f3f0e6' : skin, m4(c[0], c[1] + (up ? .05 : 0), c[2] + (up ? 0 : .035), 0, 0, j ? .2 : -.2, .068, up ? .092 : .07, up ? .045 : .075), kind === 1 ? MT.knit : MT.skin);
    if (!low) G(sph(4, 2), kind === 1 ? '#f3f0e6' : skin, m4(c[0] + (j ? .062 : -.062), c[1] + (up ? .05 : .03), c[2] + .02, 0, 0, j ? -.6 : .6, .024, .05, .024), MT.skin); });
  G(new THREE.CylinderGeometry(.302 * fat, .25, .97, low ? 7 : 12, 1, true), ['#6d4f7a', '#39424f', '#7a4a3a'][kind], m4(0, .09, 0, 0, 0, 0, 1, 1, .79), MT.cloth);
  // 앞치마 + 목끈
  G(patch(bf, (u, v) => { const y = .5 + v * .66, a = (u - .5) * (v > .62 ? 1.45 : 2.9); return [Math.sin(a) * .8, y, Math.cos(a) * .8]; }, low ? 2 : 4, low ? 2 : 4, .036), W, null, kind === 1 ? MT.glove : MT.cloth, AP);
  if (!low) G(patch(bf, (u, v) => { const a = (u - .5) * .8; return [Math.sin(a) * .8, .68 + v * .16, Math.cos(a) * .8]; }, 2, 1, .05), '#d4cdbf', null, MT.cloth, AP, no);
  // 목·머리
  const Y = 1.545, hf = [{ d: D.ell(0, Y, 0, .275, .275, .265) }, { d: D.ell(0, Y - .13, .07, .165, .11, .16), k: .1 }]; for (const e of [-1, 1]) hf.push({ d: D.ell(e * .13, Y - .085, .14, .105, .09, .1), k: .08 }); const H0 = field({ f: hf }), hk = field({ f: hf.slice(0, 1) }); hf.push({ d: D.ell(0, Y - .04, front(H0, 0, Y - .04) + .008, kind === 1 ? .05 : .04, .036, .038), k: .03 }); for (const e of [-1, 1]) hf.push({ d: D.ell(e * .28, Y - .02, -.005, .035, .062, .045), k: .02 });
  G(new THREE.CylinderGeometry(.09, .105, .16, low ? 6 : 8, 1, true), mix(skin, '#7a3f24', .12), m4(0, 1.27, .01), MT.skin);
  s.soft({ f: hf, box: [[-.36, Y - .28, -.3], [.36, Y + .3, .36]], cell: .078 * k, color: (x, y, z) => mix(skin, '#ee6b55', .55 * Math.max(0, 1 - Math.min(Math.hypot(x - .155, y - Y + .075, z - .215), Math.hypot(x + .155, y - Y + .075, z - .215)) / .11)), mat: MT.skin, bone: 0, hide: (x, y, z) => (z < -.06 && y > Y - .1 ? -1 : y > Y + .17 ? -1 : 1) });
  const F = field({ f: hf }), fz = (x, y) => front(F, x, y);
  for (const e of [-1, 1]) { const x = e * .102, y = Y + .018, z = fz(x, y), ry = e * .32; G(sph(low ? 5 : 6, low ? 3 : 4), '#201513', m4(x, y, z - .004, 0, ry, 0, .039, kind === 0 ? .046 : .055, .022), MT.gloss, 0, no); G(sph(low ? 3 : 4, 2), W, m4(x - .012, y + .02, z + .015, 0, ry, 0, .014, .017, .008), MT.gloss, 0, no); const by = Y + .1, bz = fz(x, by); G(new THREE.CylinderGeometry(.012, .012, .085, low ? 3 : 4, 1, low), kind === 0 ? '#8d8580' : '#2c211d', m4(x, by, bz + .003, 0, ry, 1.5708 + e * -.05, kind === 1 ? 1.5 : 1), MT.hair, 0, no); }
  { const y = Y - .112, z = fz(0, y); if (kind === 0) G(pipe([[-.06, .018, -.014], [0, -.014, .008], [.06, .018, -.014]], .0085, low ? 2 : 5, 3), '#8a3028', m4(0, y, z), MT.wet, 0, no); else { G(new THREE.SphereGeometry(1, low ? 6 : 8, 3, 0, 6.2832, 1.5708, 1.5708), '#6b1a14', m4(0, y + .018, z - .008, .1, 0, 0, .064, .062, .026), MT.gloss, 0, no); G(new THREE.PlaneGeometry(.1, .016), '#fffdf6', m4(0, y + .012, z + .02, .1), MT.gloss, 0, no); } }
  // 머리카락·쓰개
  const cutF = { d: D.ell(0, Y - .1, .3, .225, .26, .25), k: .02 }, hair = (f, cell) => s.soft({ f, cut: [cutF], box: [[-.42, Y - .3, -.42], [.42, Y + .44, .34]], cell: cell * k, color: (x, y) => mix('#c9c4c0', W, (y - Y + .1) * 2.4), mat: MT.hair, bone: HA, hide: hk, deep: .03 });
  if (kind === 1) { // 짧은 머리 + 챙 모자(앞치마와 같은 색)
    hair([{ d: D.ell(0, Y + .01, -.03, .289, .27, .275) }], .115); G(lathe([[.303, .055], [.31, .1], [.285, .2], [.2, .285], [.08, .32], [0, .325]], low ? 8 : 13), W, m4(0, Y, -.012), MT.cloth, AP); const br = new THREE.CylinderGeometry(1, 1, 1, low ? 7 : 10, 1), P = br.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, x * .235, P.getY(i) * .02 - x * x * .05, z * .19); } br.computeVertexNormals(); G(br, '#cfc8bc', m4(0, Y + .095, .275, .16), MT.cloth, AP); if (!low) G(cloth([[-.1, 1.29, .1], [0, 1.2, .2], [.1, 1.29, .1]], .07, .07, .02, 3, [0, .6, 1]), '#fbf8ee', null, MT.knit);
  } else { const f = [{ d: D.ell(0, Y + .03, -.035, .29, .28, .275) }], n = kind === 2 ? 15 : 9; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + .5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .55 && y < .5) continue; f.push({ d: D.ell(x * .3, Y + .05 + y * .27, z * .29 - .035, .1, .092, .1), k: .02 }); }
    if (kind === 2) { hair(f, low ? .072 : .066); for (const e of [-1, 1]) G(sph(low ? 4 : 5, low ? 2 : 3), W, m4(.235 + e * .055, Y + .225 - e * .03, .17 - e * .04, 0, .9, e * .5, .062, .045, .028), MT.cloth, AP, no); }
    else { // 두건: 이마를 덮고 뒤로 묶은 천. 앞치마 색에 흰 테
      hair([{ d: D.ell(0, Y - .02, -.02, .292, .25, .27) }], .12); const kf = [{ d: D.ell(0, Y + .04, -.03, .318, .3, .315) }, { d: D.cap([0, Y - .03, -.27], [0, Y - .1, -.34], .075, .05), k: .08 }]; s.soft({ f: kf, and: [{ d: (x, y, z) => (Y + .075 - y + (z < .1 ? (z - .1) * .62 : 0)) * .85, k: .015 }], box: [[-.4, Y - .2, -.46], [.4, Y + .37, .34]], cell: .082 * k, color: (x, y, z) => (y < Y + .115 + (z < .1 ? (z - .1) * .62 : 0) ? '#fff6e4' : W), mat: MT.cloth, bone: AP, hide: hk, deep: .03 });
      for (const e of [-1, 1]) G(cloth([[0, Y - .09, -.35], [e * .07, Y - .13, -.41], [e * .12, Y - .23, -.43]], .05, .1, .014, low ? 1 : 3), W, null, MT.cloth, AP); }
  }
  s.shade(.8, .055, 1, 0); const g = s.geo(false), sl = new Float32Array(s.v); for (let i = 0; i < s.v; i++) sl[i] = s.si[i * 4]; g.setAttribute('slot', new THREE.BufferAttribute(sl, 1)); return g;
}
export function folkMat() { // 카트와 같은 재질 하나. 사람마다 옷·앞치마·머리 색만 갈아 끼운다
  const m = uber(null, null, patterns(256), { low: true, env: .7 }), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float slot;attribute vec3 iA;attribute vec3 iB;attribute vec3 iC;').replace('#include <color_vertex>', '#include <color_vertex>\nif(slot>2.5)vColor.rgb*=iC;else if(slot>1.5)vColor.rgb*=iB;else if(slot>.5)vColor.rgb*=iA;'); }; m.customProgramCacheKey = () => 'jbfolk'; return m;
}

// 나무 갓: 둥근 덩이를 매끈하게 섞은 속 + 겉에 삐죽 나온 잎. 법선은 갓 한가운데에서 바깥으로. 반지름 약 1
export function crown(seed, low) {
  let q = seed * 7919 + 17; const rn = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, f = [{ d: D.ell(0, .02, 0, .68, .6, .68) }]; for (let i = 0; i < 9; i++) { const y = .85 - (i + .5) / 9 * 1.45, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed * 1.7, k = .3 + rn() * .1; f.push({ d: D.ell(Math.cos(a) * r * .66, y * .56 + .04, Math.sin(a) * r * .66, k, k * .9, k), k: .1 }); }
  const s = new Shape(); s.soft({ f, box: [[-1.15, -.85, -1.15], [1.15, 1.05, 1.15]], cell: low ? .36 : .225, color: '#fff', mat: MT.cloth }); const F = field({ f }), P = s.p, N = [], S = [], I = s.i, core = I.slice(), n0 = s.v;
  const out = (x, y, z) => { const nx = x, ny = y + .25, nz = z, l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l]; }, lit = (x, y, z) => Math.min(1, (.4 + .6 * Math.max(0, Math.min(1, (y + .62) / 1.15))) * (.52 + .5 * Math.max(0, Math.min(1, (Math.hypot(x, y * 1.12, z) - .62) / .33))));
  for (let i = 0; i < n0; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], o = out(x, y, z); N.push(...[0, 1, 2].map(j => o[j] * .72 + s.n[i * 3 + j] * .28)); S.push(lit(x, y, z)); }
  const L = low ? 70 : 240; for (let i = 0; i < L; i++) { const y = 1 - (i + .5) / L * 1.8, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + rn() * .5, d = [Math.cos(a) * r, y, Math.sin(a) * r]; let t = 1.15; for (let j = 0; j < 14; j++) t -= F(d[0] * t, d[1] * t, d[2] * t) * .8; const c = new THREE.Vector3(...d).multiplyScalar(t - .015), n = new THREE.Vector3(...out(c.x, c.y, c.z)), tg = new THREE.Vector3(rn() - .5, rn() - .5, rn() - .5).cross(n).normalize(), sd = new THREE.Vector3().crossVectors(n, tg), w = (low ? 1.5 : 1) * (.1 + rn() * .055), ln = w * 1.9, up = tg.clone().multiplyScalar(.8).addScaledVector(n, .62).normalize(), b = P.length / 3, li = lit(c.x, c.y, c.z) * (.93 + rn() * .3);
    for (const [u, v] of [[0, 0], [-1, .5], [0, 1], [1, .5]]) { const p = c.clone().addScaledVector(sd, u * w * .55).addScaledVector(up, v * ln); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); S.push(Math.min(1.15, li * (.86 + v * .2))); } I.push(b, b + 3, b + 2, b, b + 2, b + 1); }
  // 잎의 앞면이 바깥을 보게
  for (let t = core.length; t < I.length; t += 3) { const v = i => new THREE.Vector3(P[I[t + i] * 3], P[I[t + i] * 3 + 1], P[I[t + i] * 3 + 2]), A = v(0), c = v(1).sub(A).cross(v(2).sub(A)); if (c.dot(new THREE.Vector3(N[I[t] * 3], N[I[t] * 3 + 1], N[I[t] * 3 + 2])) < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.leaf = true; g.userData.shade = S; const half = I.slice(0, core.length + Math.floor((I.length - core.length) / 6 * .55) * 6); g.userData.co = { 0: half, 1: core, 2: core }; return g;
}

/* 3D 모델 검토기: 게임과 같은 '보는 법'(카메라·조명·테두리·재질·화면 크기).
   값은 sky/render.html(스프라이트 굽기)과 sky/game(그리기)에서 옮겨 왔다. 그쪽을 바꾸면 여기도 같이 바꾼다.
   - render.html: EL 30°, PPU 90.5(2배 아틀라스 1단위 px), 하늘빛+풀빛 반구광 1.35, 햇빛 2.5(-4,7,5), 테두리빛 1.2(4,3,-5), ACES 1.05, 테두리 0x24180f 1.025~1.04
   - 5-draw.js/6-ui.js: lay.Z = clamp(min(ch/350, cw/740), .88, 1.5)
   - 4zf-zoom.js CAMZ: 가까이 1.15 / 보통 .95(기본, 12/8) / 멀리 .82
   - 4zz7-r33.js R33W.hero: 주인공 그림 배율 휴대폰 .78 · PC .82
   화면 px(1단위) = PPU × HERO_SC × lay.Z × camZ  (아틀라스 px × HERO_SC 를 Z배 한 좌표로 그림) */
import * as THREE from 'three';

export const EL = Math.PI / 6, PPU = 64 / Math.SQRT2 * 2;
export const CAMZ = { near: 1.15, mid: .95, far: .82 };
export const SCREENS = { pc: { w: 1280, h: 720, hero: .82 }, phone: { w: 844, h: 390, hero: .78 } };
export const layZ = (w, h) => Math.min(1.5, Math.max(.88, Math.min(h / 350, w / 740)));
/* 게임 화면에서 1단위가 몇 px(CSS)로 보이나 */
export const pxPerUnit = (size = 'pc', cam = 'mid') => { const S = SCREENS[size] || SCREENS.pc; return PPU * S.hero * layZ(S.w, S.h) * (CAMZ[cam] || CAMZ.mid); };
export const DIRS = ['오른쪽', '오른쪽 아래', '아래(앞)', '왼쪽 아래', '왼쪽', '왼쪽 위', '위(뒤)', '오른쪽 위'];
/* 화면에서 dir(0=오른쪽, 2=아래, 45°씩) 쪽을 보게 하는 y 회전 — render.html yawFor 와 같음 */
export function yawFor(dir) { const ph = dir * Math.PI / 4, th = Math.atan2(Math.sin(ph) / Math.sin(EL), Math.cos(ph)); return Math.atan2(Math.cos(th), Math.sin(th)); }

export function gameLights(scene) {
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x6a8a4a, 1.35));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.5); sun.position.set(-4, 7, 5); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xbfe4ff, 1.2); rim.position.set(4, 3, -5); scene.add(rim);
}
export function gameRenderer(r) { r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; }

/* 게임 재질(render.html softRim 줄임판): 원래 색 그림 + 거칠기 + 가장자리 빛 + 물들이기·채도·밝기 */
export function gameMat(old, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: old && old.map || null, color: 0xffffff, roughness: o.rough ?? .55, metalness: o.metal ?? .1, side: o.side === 2 ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!(old && old.vertexColors) });
  if (!m.map && old && old.color) m.color.copy(old.color);
  const tc = new THREE.Color(o.tint || '#ffffff'), ta = o.tint ? (o.ta ?? .78) : 0, sat = (o.sat ?? 1).toFixed(3), dark = (o.bright ?? 1).toFixed(3), rimK = (o.rimK ?? .28).toFixed(3);
  m.onBeforeCompile = sh => {
    sh.uniforms.tintC = { value: tc }; sh.uniforms.tintA = { value: ta };
    sh.fragmentShader = 'uniform vec3 tintC; uniform float tintA;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, tintC * (dot(diffuseColor.rgb, vec3(.3,.59,.11)) * 1.35 + .16), tintA);
{ float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)); diffuseColor.rgb = clamp(mix(vec3(l), diffuseColor.rgb, ${sat}) * ${dark}, 0.0, 1.0); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float fr=pow(1.0-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.0);
totalEmissiveRadiance+=vec3(1.0,.96,.88)*fr*${rimK};`);
  };
  m.customProgramCacheKey = () => [o.tint, ta, sat, dark, rimK].join('|');
  return m;
}
/* 게임 테두리: 뒷면만 그린 짙은 갈색 껍데기(법선 쪽으로 부풀림 — 얇은 천도 덜 깨짐) */
export function addOutline(mesh, w = .012) {
  mesh.geometry.computeBoundingSphere(); const W = mesh.geometry.boundingSphere.radius * w;
  const om = new THREE.MeshBasicMaterial({ color: 0x24180f, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  om.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * ' + W.toFixed(5) + ';'); };
  let s; if (mesh.isSkinnedMesh) { s = new THREE.SkinnedMesh(mesh.geometry, om); s.bind(mesh.skeleton, mesh.bindMatrix); } else s = new THREE.Mesh(mesh.geometry, om);
  s.userData.ol = 1; mesh.add(s); return s;
}
/* 게임 카메라(정사영, 위에서 30°): 발(원점)이 화면 (ax, ay) 에, 1단위 = ppu px */
export function gameCam(w, h, ax, ay, ppu) {
  const c = new THREE.OrthographicCamera(-ax / ppu, (w - ax) / ppu, ay / ppu, -(h - ay) / ppu, -50, 50);
  c.position.set(0, Math.sin(EL) * 10, Math.cos(EL) * 10); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c;
}

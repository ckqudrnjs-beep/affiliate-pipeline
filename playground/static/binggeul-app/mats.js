/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 재질 두 가지: 양모 펠트(인형·소품)와 구미 젤리(몬스터). 광택·금속·유리 투과는 쓰지 않는다.
import * as THREE from 'three';
import { LOW } from './env.js';
import { rng } from './sculpt.js';

// 노을·밤에 화면 전체가 물들 때 덜 물드는 것(색을 읽어야 하는 것). stage.js 의 CustomToneMapping 이 본다
export const lit = m => { m.defines = Object.assign(m.defines || {}, { BG_LIT: '' }); return m; };

// 한 장에 세 가지 결: R 엉킨 양모 실, G 설탕 알갱이, B 보풀 점
let GRAIN = null;
export function grain() {
  if (GRAIN) return GRAIN;
  const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); };
  const r = rng(11), a = mk(), b = mk(), d = mk();
  a.fillStyle = '#6a6a6a'; a.fillRect(0, 0, S, S); b.fillStyle = '#000'; b.fillRect(0, 0, S, S); d.fillStyle = '#000'; d.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    const x = r() * S, y = r() * S, l = 10 + r() * 34, w = r() * 6.28, bend = (r() - 0.5) * 2.4, v = 50 + i / 9000 * 90 + r() * 90 | 0;
    a.strokeStyle = `rgba(${v},${v},${v},.6)`; a.lineWidth = 0.7 + r() * 1.3;
    for (const [ox, oy] of [[0, 0], [x > S / 2 ? -S : S, 0], [0, y > S / 2 ? -S : S]]) { a.beginPath(); a.moveTo(x + ox, y + oy); a.quadraticCurveTo(x + ox + Math.cos(w) * l * .5, y + oy + Math.sin(w) * l * .5, x + ox + Math.cos(w + bend) * l, y + oy + Math.sin(w + bend) * l); a.stroke(); }
  }
  for (let i = 0; i < 5200; i++) { const v = 110 + r() * 145 | 0, s = 1.4 + r() * 2.6; b.fillStyle = `rgb(${v},${v},${v})`; b.save(); b.translate(r() * S, r() * S); b.rotate(r() * 3); b.fillRect(-s / 2, -s / 2, s, s); b.restore(); }
  for (let i = 0; i < 15000; i++) { const v = r() * 255 | 0; d.fillStyle = `rgb(${v},${v},${v})`; d.fillRect(r() * S, r() * S, 2, 2); }
  const A = a.getImageData(0, 0, S, S), B = b.getImageData(0, 0, S, S).data, D = d.getImageData(0, 0, S, S).data;
  for (let i = 0; i < A.data.length; i += 4) { A.data[i + 1] = B[i]; A.data[i + 2] = D[i]; }
  a.putImageData(A, 0, 0);
  GRAIN = new THREE.CanvasTexture(a.canvas); GRAIN.wrapS = GRAIN.wrapT = THREE.RepeatWrapping; GRAIN.anisotropy = LOW ? 1 : 4;
  return GRAIN;
}
const uGrain = { get value() { return grain(); } };

const VARY = 'attribute vec2 aX; varying vec3 vOP; varying vec3 vON; varying vec2 vX;';
const TRI = `uniform sampler2D tGrain; varying vec3 vOP; varying vec3 vON; varying vec2 vX;
vec3 tri(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=(w.x+w.y+w.z); return texture2D(tGrain,p.yz).rgb*w.x+texture2D(tGrain,p.zx).rgb*w.y+texture2D(tGrain,p.xy).rgb*w.z; }`;
const BUMP = `{ vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(gH),dFdy(gH))*gB; vec3 r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1)*faceDirection; vec3 gg=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gg); }`;

// 인형 관절: aX.x = 1 머리, 2 꼬리, 3·4 앞발(날개)
const ANIMAL = `uniform vec4 uM; uniform vec3 uPH; uniform vec3 uPT; uniform vec3 uPA;
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);} vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec3 mo(vec3 p){ float k=aX.x; if(k>.5&&k<1.5) p=rx(p-uPH,uM.x)+uPH; else if(k>1.5&&k<2.5) p=rz(p-uPT,uM.y)+uPT; else if(k>2.5&&k<4.5){ float s=k<3.5?1.:-1.; vec3 q=vec3(uPA.x*s,uPA.yz); p=rx(p-q,-uM.z)+q; } p.y*=1.+uM.w; p.xz*=1.-.5*uM.w; return p; }`;
// 젤리 출렁임: aX.x = 9 바닥 웅덩이(안 움직임)
const JELLY = `uniform vec4 uJ; uniform vec4 uK;
vec3 mo(vec3 p){ if(aX.x>8.5) return vec3(p.x*uK.x,p.y,p.z*uK.x); float y=max(p.y,0.); float hd=step(5.5,aX.x); if(hd>.5) y=aX.x<6.5?.6:1.5; p.x+=sin(uJ.x*5.+y*3.2)*uJ.y*y; p.z+=cos(uJ.x*4.3+y*2.6)*uJ.y*y*.8; float b=1.+sin(uJ.x*6.+y*5.)*uJ.y*.45; p.xz*=mix(b,1.,hd); p.xz*=mix(uK.x,1.,hd); p.y=p.y*uK.y+uK.z; return p; }`;

function motion(m, kind, U) { // 그림자용 깊이 재질까지 같은 움직임을 쓰게
  const src = kind === 'a' ? ANIMAL : kind === 'j' ? JELLY : null;
  return sh => { if (!src) return; Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = mo(position);').replace('void main() {', src + '\nvoid main() {'); };
}
export function depthMat(kind, U) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), f = motion(m, kind, U);
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 aX;\n' + sh.vertexShader; f(sh); }; m.customProgramCacheKey = () => 'bgdepth-' + kind; return m;
}

// ── 양모 펠트. o: { kind:'a'|'j'|null, U(움직임 값), scale(결 크기), glow(방석 빛), tint(색 바꾸기), side }
export function felt(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color || 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0, side: o.side || THREE.FrontSide });
  const f = motion(m, o.kind, o.U || {}), S = (o.scale || 1.5).toFixed(2), rim = (o.rim ?? 0.5).toFixed(2);
  m.onBeforeCompile = sh => {
    sh.uniforms.tGrain = uGrain; if (o.tint) sh.uniforms.uTint = { value: o.tint };
    sh.vertexShader = VARY + (o.glow ? 'attribute float aGlow; varying float vGlow;' : '') + '\n' + sh.vertexShader;
    f(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vOP=position; vON=normal; vX=aX;${o.glow ? ' vGlow=aGlow;' : ''}`);
    sh.fragmentShader = TRI + (o.tint ? 'uniform vec3 uTint;' : '') + (o.glow ? 'varying float vGlow;' : '') + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n ${o.tint ? 'if(vX.x>4.5&&vX.x<5.5) diffuseColor.rgb*=uTint;' : ''} float gW=1.-step(.5,vX.y); vec3 gT=tri(vOP*${S},normalize(vON)); float gH=gT.r; diffuseColor.rgb*=mix(1.,.5+gH*.9,gW);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.34, roughness, gW);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${LOW ? '' : `float gB=.03*gW; ${BUMP}`} float gF=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.2)*gW; diffuseColor.rgb+=(diffuseColor.rgb*.9+.05)*gF*${rim};`)
      .replace('#include <emissivemap_fragment>', o.glow ? 'totalEmissiveRadiance += diffuseColor.rgb*vGlow*.9;' : '');
  };
  m.customProgramCacheKey = () => ['felt', o.kind, S, rim, !!o.glow, !!o.tint, LOW].join();
  return o.kind || o.glow ? lit(m) : m;
}
// 보풀 껍질(PC 전용): 겉으로 갈수록 성긴 점만 남겨 솜털 윤곽을 만든다. aX.y = 껍질 높이 0..1
export function fuzz(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), f = motion(m, 'a', U);
  m.onBeforeCompile = sh => {
    sh.uniforms.tGrain = uGrain; sh.vertexShader = VARY + '\n' + sh.vertexShader; f(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vOP=position; vON=normal; vX=aX;');
    sh.fragmentShader = TRI + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 aN=abs(vON); vec2 fu=aN.x>aN.y&&aN.x>aN.z?vOP.yz:aN.y>aN.z?vOP.zx:vOP.xy; float fz=texture2D(tGrain,fu*2.6).b; if(vX.y<.99&&fz<.35+vX.y*.55) discard; diffuseColor.rgb*=1.04+vX.y*.16;`);
  };
  m.customProgramCacheKey = () => 'fuzz'; return lit(m);
}

// ── 구미 젤리 겉살. 가운데는 맑고 가장자리는 진함. 설탕 가루가 묻어 무광.
export function gummy(color, U, rain) {
  const m = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.52, metalness: 0, transparent: true, envMapIntensity: 0.7 });
  const f = motion(m, 'j', U);
  m.onBeforeCompile = sh => {
    sh.uniforms.tGrain = uGrain; sh.uniforms.uRain = rain;
    sh.vertexShader = VARY + '\n' + sh.vertexShader; f(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vOP=position; vON=normal; vX=aX;');
    sh.fragmentShader = TRI + 'uniform float uRain;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `diffuseColor.rgb=mix(diffuseColor.rgb*(uRain>.01&&uRain<.99?mix(vec3(1.),vColor,.3):vColor),vColor,uRain>.99?1.:uRain>.01?mix(uRain,.85,smoothstep(1.22,1.42,vOP.y)):0.); float pud=step(8.5,vX.x); vec3 gT=tri(vOP*.95,normalize(vON)); float gH=gT.g; float sug=smoothstep(.35,.8,gH)*(1.-pud); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+.5,sug*.5);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness,.9,sug);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${LOW ? '' : `{float gB=.02*(1.-pud); ${BUMP}}`} float gV=saturate(dot(normal,normalize(vViewPosition))); float gF=pow(1.-gV,1.6); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(diffuseColor.rgb*.8+.35),gF*.8*(1.-pud)); diffuseColor.a=mix(min(1.,mix(.78,1.12,gF)+sug*.2), .62*vX.y, pud);`)
      .replace('#include <emissivemap_fragment>', `diffuseColor.rgb*=1.-.42*smoothstep(.62,.95,1.-gV)*(1.-pud); float thru=pow(1.-gV,2.)*.08+.12+.2*smoothstep(1.2,0.,vOP.y); totalEmissiveRadiance += diffuseColor.rgb*thru*(1.-pud);`);
  };
  m.customProgramCacheKey = () => 'gummy' + LOW; return lit(m);
}

// 단지 입에서 넘쳐 배를 타고 흐르는 꿀 한 겹: 옆모습(반지름, 높이)을 따라 납작하게 붙고, 줄기마다 길이·굵기가 다르고 끝에 방울이 맺힌다
export function honeyCoat(belly, low) {
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, near = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const P = [[0.8, 1.44], [0.83, 1.57], [0.9, 1.635], [0.97, 1.61], [1.005, 1.54], [0.97, 1.46], [0.89, 1.38], [0.91, 1.3], ...[...belly].reverse().filter(p => p[1] < 1.29)], S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = s => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = Math.min(1, (s - S[i - 1]) / (S[i] - S[i - 1])), a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * t, a[1] + dy * t, -dy / l, dx / l]; };
  const RUN = [[1.22, 0.86, 0.2], [1.74, 0.3, 0.13], [0.62, 0.46, 0.16], [2.5, 0.6, 0.18], [3.5, 0.36, 0.2], [4.35, 0.66, 0.17], [5.35, 0.42, 0.2]], N = low ? 84 : 150, M = low ? 14 : 24, pos = [], idx = [];   // 줄기 [자리, 길이, 굵기]
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let len = 0.5 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7), run = 0; for (const [c, l, w] of RUN) { const q = Math.exp(-((near(a, c) / w) ** 4)); if (q * l > 0.02) { len += l * q; run = Math.max(run, q); } }
    for (let j = 0; j <= M; j++) { const t = j / M, [r, y, nr, ny] = at(len * t), end = Math.sqrt(Math.max(0, 1 - t ** 10)), bead = smooth(0.62, 0.9, t) * run, th = (0.03 + 0.028 * run + 0.05 * bead) * end * (0.7 + 0.3 * smooth(0, 0.12, t)) - 0.012 * (1 - end), k = r + nr * th; pos.push(ca * k, y + ny * th, sa * k); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= M; j++) { const e = N * (M + 1) + j, x = n.getX(j) + n.getX(e), y = n.getY(j) + n.getY(e), z = n.getZ(j) + n.getZ(e), l = Math.hypot(x, y, z) || 1; n.setXYZ(j, x / l, y / l, z / l); n.setXYZ(e, x / l, y / l, z / l); } return g;
}

/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 겉면 재질·하늘·환경 반사·후처리(PC만). 무늬 출처는 tex/LICENSE.md.
import * as THREE from '/duel-app/vendor/three.module.js';

const BASE = new URL('./tex/', import.meta.url).href;
// 겉면 무늬 번호(wall_c 한 장에 4x4칸). 0~10 은 '색 비율'(정점 색에 곱함), 11~15 는 제 색
export const LAY = { paint: 0, plaster: 1, brick: 2, tile: 3, cement: 4, tin: 5, shutter: 6, wood: 7, cloth: 8, grime: 9, skin: 10, apt: 11, boxes: 12, metalbox: 13, win: 14, food: 15 };
// 한 칸이 덮는 길이(미터)
export const SIZE = [2.2, 3, 1.9, 1.7, 3.4, 2.4, 2.2, 1.7, .9, 3.6, .9, 14, 1, 1, 1, 1];

const img = src => new Promise(ok => { const i = new Image(); let done = false; const end = v => { if (!done) { done = true; ok(v); } }; i.onload = () => end(i); i.onerror = () => end(null); setTimeout(() => end(null), 15000); i.src = BASE + src; });

// ---------- 무늬 묶음: 못 받아도 단색으로 열린다 ----------
export function loadLook(q) {
  const arr = (v, f) => { const t = new THREE.DataArrayTexture(new Uint8Array(v), 1, 1, 1); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.name = f; return t; };
  const flat = (v, rep) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };
  const L = { ok: { value: 0 }, wall: { value: arr([128, 128, 128, 255], 'wall') }, wallN: { value: arr([128, 128, 170, 255], 'wallN') }, road: { value: flat([128, 128, 128, 255], true) }, sky: { value: flat([150, 205, 240, 255]) }, skyOk: { value: 0 }, sun: { value: new THREE.Vector3(-.52, .62, .54).normalize() }, time: { value: 0 }, tint: { value: new THREE.Vector4(1, 1, 1, 1) }, haze: { value: new THREE.Vector3() }, sunC: { value: new THREE.Vector3(1, .72, .36) }, lamp: { value: 0 }, pave: { value: 1 }, leaf: { value: 0 }, frost: { value: 0 }, rain: { value: 0 }, gl: { value: 1 }, gap: { value: [new THREE.Vector4(-9, -9, 0, 0), new THREE.Vector4(-9, -9, 0, 0), new THREE.Vector4(-9, -9, 0, 0)] } };
  const cut = (im, u, n) => { // 한 장 → 16겹
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(n * n * 4 * 16), w = im.width / 4; x.translate(0, n); x.scale(1, -1); // v 는 아래에서 위로
    for (let i = 0; i < 16; i++) { x.drawImage(im, (i % 4) * w, Math.floor(i / 4) * w, w, w, 0, 0, n, n); out.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); }
    const t = new THREE.DataArrayTexture(out, n, n, 16); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = q.phone ? 2 : 6; t.needsUpdate = true; const old = u.value; u.value = t; old.dispose(); };
  const pic = (im, u, rep, aniso) => { const t = new THREE.Texture(im); t.wrapS = THREE.RepeatWrapping; t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (rep) t.anisotropy = aniso; else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; const old = u.value; u.value = t; old.dispose(); };
  const safe = f => { try { f(); } catch (e) { /* 무늬가 없어도 단색으로 달린다 */ } };
  L.ready = Promise.all([
    img(q.phone ? 'wall_c_1024.webp' : 'wall_c_2048.webp').then(i => i && safe(() => cut(i, L.wall, i.width / 4))),
    q.phone ? 0 : img('wall_n_2048.webp').then(i => i && safe(() => cut(i, L.wallN, i.width / 4))),
    img(q.phone ? 'road_512.jpg' : 'road_1024.jpg').then(i => i && safe(() => { pic(i, L.road, true, q.phone ? 4 : 12); L.ok.value = 1; })),
    img(q.phone ? 'sky_1024.webp' : 'sky_2048.webp').then(i => i && safe(() => { pic(i, L.sky, false); L.skyOk.value = 1; })),
  ]).then(() => true, () => false);
  return L;
}

const mood = L => ({ uSky: L.sky, uSkyOk: L.skyOk, uSun: L.sun, uTint: L.tint, uHaze: L.haze, uSunC: L.sunC });
const SKY = `uniform vec4 uTint;uniform vec3 uHaze,uSunC;uniform sampler2D uSky;uniform float uSkyOk;uniform vec3 uSun;
vec3 skyAt(vec3 n){float e=asin(clamp(n.y,0.,1.))/1.5707963;vec2 u=vec2(atan(n.z,n.x)/6.2831853+.215,.5);
 vec3 g=mix(vec3(1.,.80,.56),vec3(.30,.62,.90),smoothstep(0.,.3,e));g=mix(g,vec3(.06,.25,.65),smoothstep(.2,.9,e));
 if(uSkyOk>.5){vec3 t=texture2D(uSky,vec2(u.x,clamp(e,.004,.996))).rgb;g=pow(t,vec3(2.2));}g=mix(vec3(dot(g,vec3(.3,.5,.2))),g,uTint.w)*uTint.rgb+uHaze*exp(-e*5.);return g;}`;
export function skyMesh(L, q) { // PC: 밝기 원값을 내고 톤 처리는 다른 재질과 같은 길로. 휴대폰: 화면 색 그대로
  const m = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: !q.phone, uniforms: mood(L), vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;' + SKY + 'void main(){vec3 n=normalize(d);vec3 c=skyAt(n);' + (q.phone ? '' : '{float g=dot(c,vec3(.3,.5,.2));c=max(mix(vec3(g),c,1.6),0.);vec3 t=min(c,vec3(.93));c=((.59*t-.03)*-1.+0.)*0.+(sqrt(max(vec3(0.),(.59*t-.03)*(.59*t-.03)+4.*(2.51-2.43*t)*.14*t))+(.59*t-.03))/(2.*(2.51-2.43*t))*1.36;}') + 'float s=max(dot(n,uSun),0.);c+=uSunC*(pow(s,6.)*.07+pow(s,60.)*.25+pow(s,900.)*3.);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.renderOrder = -1; return m;
}

// 나뭇잎: 세계 자리에서 잎 뭉치를 하나씩 만든다(펴 붙인 무늬처럼 결지지 않는다). 돌려주는 값 = 밝기, 면 기울기
const LEAF = `vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 leaf(vec3 w){vec3 p=w*vec3(6.4,7.6,6.4),b=floor(p-.5);float m=9.,id=0.;vec3 o=vec3(0.);for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2)),h=h3(c),v=p-(c+.5+(h-.5)*.7);float d=dot(v,v);if(d<m){m=d;id=h.y;o=v;}}
 float k=clamp(1.7-length(fwidth(p))*1.3,0.,1.);return vec4(mix(1.,(.72+.52*id)*(1.2-.62*m),k),o*.6*k);}
`;
// ---------- 겉면 재질 하나로 모든 시장 물건 ----------
// 정점 속성 mt = (무늬 번호, 거칠기, 금속, 스스로 빛남) 0~255
export function wallMat(L, q) {
  const m = q.phone ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    s.uniforms.uWall = L.wall; s.uniforms.uWallN = L.wallN; s.uniforms.uLamp = L.lamp; s.uniforms.uGl = L.gl;
    s.vertexShader = 'attribute vec4 mt;attribute vec2 tuv;varying vec4 vM;varying vec2 vT;varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=vec4(mt.x,mt.yzw/255.);vT=tuv;vP=position;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray;uniform sampler2DArray uWall;uniform float uLamp,uGl;varying vec4 vM;varying vec2 vT;varying vec3 vP;vec3 lfN;float lfK;' + LEAF + (q.phone ? '' : 'uniform sampler2DArray uWallN;vec3 nT;'));
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif(gl_FragCoord.w>.22){float nf=(gl_FragCoord.w-.22)*12.5;if(nf>=1.||fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<nf)discard;}float ly=floor(vM.x+.5);vec3 tc=texture(uWall,vec3(vT,ly)).rgb;lfK=step(.97,vM.z);if(lfK>.5){vec4 lf=leaf(vP);tc=vec3(.5);diffuseColor.rgb*=lf.x*mix(vec3(1.),vec3(1.14,1.04,.72),lf.x-.85);lfN=lf.yzw;}diffuseColor.rgb*=tc*tc*4.;' + (q.phone ? '' : 'nT=texture(uWallN,vec3(vT,ly)).rgb;'));
    f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vM.w*(1.6+uLamp*1.4)*uGl+uLamp*vec3(1.,.62,.30)*(1.-smoothstep(1.2,5.2,vP.y))*(.55+.35*sin(vP.x*.42)*sin(vP.z*.42)));');
    if (!q.phone) {
      f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vM.y*(.55+nT.b*.75),.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z*(1.-lfK);');
      f = f.replace('#include <normal_fragment_maps>', `{vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);vec2 s0=dFdx(vT),s1=dFdy(vT);vec3 a1=cross(q1,normal),a0=cross(normal,q0);vec3 T=a1*s0.x+a0*s1.x,B=a1*s0.y+a0*s1.y;float dt=max(dot(T,T),dot(B,B));float k=dt==0.?0.:inversesqrt(dt);vec2 b=(nT.rg-.502)*2.4;normal=normalize(normal-(T*b.x+B*b.y)*k*faceDirection*-1.);}`);
    }
    f = f.replace('#include <lights_fragment_begin>', 'if(lfK>.5)normal=normalize(normal+(viewMatrix*vec4(lfN,0.)).xyz);\n#include <lights_fragment_begin>');
    s.fragmentShader = f;
  };
  return m;
}

// ---------- 길: 보도블록 하나하나 색이 다르고, 물기 밴 곳은 하늘을 비춘다 ----------
// 길 겉면(uPave): 0 밝은 돌+옥색 · 1 붉은 벽돌 · 2 검은 아스팔트 · 3 젖은 시멘트 판 · 4 초록 옥상 바닥 · 5 흙길 · 6 매끈한 창고 바닥 · 7 자전거길 · 8 낙엽 흙길 · 9 바닷가 콘크리트
// 정점 속성 rp = (가운데에서 옆으로, 앞으로), rw = 그 자리의 길 반폭
export function roadMat(L, q, rows, ms = 3.7) {
  const m = q.phone ? new THREE.MeshLambertMaterial({ color: '#ffffff' }) : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, envMapIntensity: .25 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, mood(L), { uRoad: L.road, uTexOk: L.ok, uLamp: L.lamp, uPave: L.pave, uFrost: L.frost, uRain: L.rain, uGap: L.gap, uLeaf: L.leaf, uMs: { value: ms } });
    s.vertexShader = 'attribute vec2 rp;attribute float rw;varying float vW;varying vec2 vR;varying vec3 vWp;varying vec3 vNw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rp;vW=rw;vNw=normal;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vR;varying float vW;varying vec3 vWp;varying vec3 vNw;uniform sampler2D uRoad;uniform float uTexOk,uLamp,uPave,uFrost,uRain,uMs,uLeaf;uniform vec4 uGap[3];${SKY}
float wetK;vec2 rN;vec3 totalYellow=vec3(0.);
float h1(vec2 p){p=mod(p,vec2(97.,${rows}.));vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float h2(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`);
    f = f.replace('#include <map_fragment>', `
 vec2 uv=vec2(vR.x/3.7,vR.y);vec3 rt=texture2D(uRoad,uv).rgb;float det=uTexOk>.5?mix(1.,rt.r*2.,.74):1.;rN=uTexOk>.5?(rt.gb-.502)*1.6:vec2(0.);
 float row=floor(uv.y*16.),off=mod(row,2.)*.5,co=floor(uv.x*8.+off),cx=(co+.5-off)*.4625;float ax=abs(cx),r1=h1(vec2(co+40.,row)),r2=h1(vec2(co+71.,row));
 vec3 c=mix(vec3(.62,.545,.44),vec3(.74,.665,.55),r1);c=mix(c,vec3(.57,.52,.45),step(.84,r2));c=mix(c,vec3(.78,.62,.44),step(.94,r2));
 c=mix(c,mix(vec3(.80,.70,.52),vec3(.87,.77,.59),r1),step(abs(ax-1.62),.24));   // 가운데 밝은 두 줄
 c=mix(c,mix(vec3(.60,.235,.15),vec3(.72,.31,.19),r1),step(4.55,ax));c=mix(c,vec3(.42,.17,.13),step(4.55,ax)*step(.84,r2));
 c=mix(c,mix(vec3(.84,.74,.56),vec3(.90,.80,.62),r1),step(4.1,ax)*step(ax,4.55));
 if(uPave<.5){c=mix(vec3(.80,.77,.70),vec3(.88,.86,.79),r1);c=mix(c,vec3(.72,.71,.68),step(.86,r2));c=mix(c,mix(vec3(.38,.60,.55),vec3(.47,.68,.61),r1),step(4.55,ax));c=mix(c,vec3(.94,.92,.85),step(4.1,ax)*step(ax,4.55));c=mix(c,vec3(.96,.95,.9),step(abs(ax-1.62),.24));}
 else if(uPave>1.5){c=mix(vec3(.335,.325,.35),vec3(.41,.395,.42),r1);c=mix(c,vec3(.27,.265,.30),step(.8,r2));c=mix(c,mix(vec3(.47,.44,.46),vec3(.54,.51,.51),r1),step(4.55,ax));c=mix(c,vec3(.84,.82,.76),step(abs(ax-4.33),.24)*step(.12,r2));c=mix(c,vec3(.95,.74,.18),step(ax,.24)*step(.5,fract(vR.y/1.6)));}
 else if(uPave<1.5)c=mix(c,mix(vec3(dot(c,vec3(.33))),vec3(.62,.44,.36),.6),.38*step(4.55,ax));
 float x=abs(vR.x)+100.-vW,yk=0.,rx=abs(vR.x),ed=vW-rx,m=vR.y*3.7,wetA=0.; // ed = 길 끝까지 남은 거리, m = 앞으로 간 거리(m)
 if(uPave>2.5){det=1.;rN=vec2(0.);const mat2 R1=mat2(.79,.61,-.61,.79),R2=mat2(.31,.95,-.95,.31);float a1=vn(vWp.xz*.9+3.),a2=vn(R1*vWp.xz*3.7),a3=vn(R2*vWp.xz*11.),aa=fwidth(rx)*1.5+.01;
  float slab=min(abs(fract(m/4.)-.5)*0.+min(fract(m/4.),1.-fract(m/4.))*4.,abs(rx-5.2)),jo=1.-smoothstep(.02,.05+aa,slab);
  float line=smoothstep(aa,0.,abs(ed-.62)-.11),dash=smoothstep(aa,0.,rx-.1)*step(.42,fract(m/5.));
  if(uPave<3.5){c=mix(vec3(.60,.65,.69),vec3(.70,.745,.78),a1)*(.92+.12*a3);c*=1.-.32*jo;c=mix(c,vec3(.93,.95,.96),line*.9);wetA=.22;}
  else if(uPave<4.5){float S=vR.y*uMs;for(int i=0;i<3;i++){vec4 g=uGap[i];if(S>g.x&&S<g.y&&vR.x>g.z&&vR.x<g.w)discard;}
   // 지붕마다 다른 색: 초록 방수 · 붉은 벽돌색 · 하늘색 · 크림 · 진초록
   float q=mod(step(110.,S)+step(235.,S)+step(351.,S)+step(469.,S)+step(520.,S),5.);vec3 rf=q<.5?vec3(.25,.55,.38):q<1.5?vec3(.50,.33,.27):q<2.5?vec3(.32,.47,.55):q<3.5?vec3(.74,.64,.46):vec3(.52,.34,.40);
   c=rf*mix(.86,1.12,a1)*(.93+.10*a3);c=mix(c,rf*.7+.2,smoothstep(.72,.86,vn(vWp.xz*.42+9.))*.7);float sm=min(min(abs(S-110.),abs(S-235.)),min(abs(S-351.),min(abs(S-469.),abs(S-520.))));if(sm<.9)c=mix(vec3(.56,.57,.58),vec3(.74,.75,.74),step(.5,fract(rx*.8)))*(sm<.75?1.:.4);c*=1.-.22*(1.-smoothstep(.02,.05+aa,min(fract(m/3.),1.-fract(m/3.))*3.));c=mix(c,vec3(.95,.93,.84),line);}
  else if(uPave<5.5||(uPave>7.5&&uPave<8.5)){float lv=step(7.,uPave);c=mix(mix(vec3(.60,.43,.27),vec3(.76,.58,.38),a1),mix(vec3(.50,.36,.25),vec3(.66,.50,.34),a1),lv)*(.86+.16*a2+.12*a3);
   float rut=exp(-pow((rx-2.2)*1.6,2.))+exp(-pow((rx-6.4)*1.4,2.));c*=1.-(.13+.13*lv)*rut;{float gv=lv*smoothstep(1.3,.3,rx+a2*.9-.2+.5*sin(m*.21));c=mix(c,mix(vec3(.42,.42,.18),vec3(.62,.56,.26),a3),gv*.7);}c=mix(c,mix(vec3(.40,.50,.20),vec3(.55,.60,.26),a2),smoothstep(1.5,.2,ed+a2*1.1-.5)*(1.-lv*.5));if(lv<.5){float gr=smoothstep(.95,.35,rx+a2*.7-.2);c=mix(c,mix(vec3(.34,.47,.16),vec3(.52,.62,.26),a3),gr*.85);}
   {float gk=vn(R1*vWp.xz*17.)*.55+vn(R2*vWp.xz*31.)*.45,gd=vn(R2*vWp.xz*1.3+5.),fa=clamp(1.5-fwidth(rx)*22.,0.,1.)*(1.-.9*min(1.,rut))*(.25+.75*max(smoothstep(2.8,.6,ed),smoothstep(.5,.72,gd)))*(1.-smoothstep(1.5,.7,rx));c=mix(c,c*1.2+.03,smoothstep(.62,.80,gk)*fa);c*=1.-.2*smoothstep(.38,.2,gk)*fa;c*=.95+.10*vn(R1*vWp.xz*43.);c*=1.-.14*smoothstep(.55,.75,vn(vec2(vR.x*2.3,m*.16)+vec2(floor(rx)*3.,0.)));} // 잔자갈과 바퀴에 긁힌 결
   if(lv>.5){for(int k=0;k<2;k++){vec2 g=vWp.xz*(k==0?1.7:2.6)+float(k)*5.3,gi=floor(g),gf=fract(g)-.5;float h=h2(gi+3.),t=h*6.28;vec2 o=gf-(vec2(h2(gi+1.),h2(gi+2.))-.5)*.4;o=vec2(o.x*cos(t)-o.y*sin(t),o.x*sin(t)+o.y*cos(t));float l=smoothstep(.17,.12,length(o*vec2(1.,1.9)));vec3 lc=h<.36?vec3(.80,.22,.08):h<.7?vec3(.93,.55,.10):vec3(.95,.76,.20);c=mix(c,lc,l*step(h2(gi+9.),mix(.2+uLeaf*.35,.95,smoothstep(3.6+uLeaf*3.6,.4+uLeaf*3.2,ed)))*clamp(1.6-fwidth(g.x)*3.,0.,1.));}}}
  else if(uPave<6.5){float S=vR.y*uMs,gq=step(100.,S)*step(S,222.)+step(420.,S)*step(S,522.);c=mix(vec3(.60,.60,.585),vec3(.70,.695,.67),a1)*(.94+.08*a3);
   vec3 ep=mix(mix(vec3(.55,.33,.26),vec3(.62,.39,.31),a1),mix(vec3(.20,.47,.36),vec3(.27,.55,.42),a1),gq)*(.94+.10*a3);float ch=smoothstep(.69,.77,vn(vWp.xz*.8+31.)*.74+a2*.18+a3*.08)*.8;ep=mix(ep,c*.96,ch); // 에폭시 페인트 칠한 가운데 길(초록·벽돌색), 벗겨진 자리는 시멘트
   float mid=smoothstep(aa,0.,rx-5.);c=mix(c,ep,mid);c=mix(c,vec3(.95,.95,.92),smoothstep(aa,0.,abs(rx-5.)-.1)*(1.-ch*.6));{float X1=mod(S,68.);c=mix(c,vec3(.95,.95,.92),step(40.,X1)*step(X1,44.)*step(rx,4.6)*smoothstep(aa,0.,abs(fract(vR.x/1.25)-.5)-.27)*(1.-ch*.7));} // 보행로 줄무늬
   c*=1.-.16*jo;c=mix(c,vec3(.97,.76,.12),line);float hz=step(ed,.45)*step(.5,fract((m+rx)*.9));c=mix(c,mix(vec3(.13),vec3(.97,.76,.12),hz),step(ed,.45));
   float M=mod(m,34.),sx=abs(rx-7.);float ar=(1.-smoothstep(0.,aa,abs(M-8.+sx*1.3)-.7))*step(sx,1.3)+(1.-smoothstep(0.,aa,abs(M-10.6+sx*1.3)-.7))*step(sx,1.3);c=mix(c,vec3(.95,.96,.97),min(1.,ar)*.85*(.7+.3*a2)); // 바닥 화살
   float bx=smoothstep(aa,0.,min(abs(ed-1.2),abs(ed-3.6))-.07)*step(20.,M)*step(M,30.)+step(1.2,ed)*step(ed,3.6)*step(20.,M)*step(M,30.)*smoothstep(aa,0.,abs(mod(M,2.5)-1.25)-.07);c=mix(c,vec3(.98,.55,.12),min(1.,bx)*.8);c*=1.-.34*smoothstep(.66,.8,vn(vec2(rx*1.7+floor(m/40.)*3.,m*.05)))*(.6+.4*a2);wetA=.3;}
  else if(uPave<7.5){float gr=vn(vWp.xz*23.),wr=.7+.3*smoothstep(.2,.6,a2);c=mix(vec3(.37,.365,.46),vec3(.43,.42,.52),a1*.5+.25)*(.9+.12*a3+.12*gr);c=mix(c,mix(vec3(.74,.27,.20),vec3(.82,.34,.24),a1)*(.9+.16*a3),step(ed,3.4));
   float cl=smoothstep(aa,0.,abs(rx-.21)-.075),ll=smoothstep(aa,0.,abs(rx-4.7)-.085)*step(.56,fract((m+1.3)/8.))*step(7.4,ed);c=mix(c,vec3(.99,.79,.22),cl*wr);c=mix(c,vec3(.95,.95,.92),max(smoothstep(aa,0.,abs(ed-3.4)-.1),ll*wr));}
  else{c=mix(vec3(.66,.655,.58),vec3(.77,.76,.67),a1)*(.9+.14*a3);c*=1.-.3*jo;c=mix(c,vec3(.98,.74,.14),smoothstep(aa,0.,abs(rx-.3)-.12));c*=1.-.36*smoothstep(.62,.78,vn(vec2(vR.x*1.5+floor(m/46.)*5.,m*.05)))*(.6+.4*a2);c=mix(c,vec3(.55,.42,.32),.5*smoothstep(.7,.8,vn(vWp.xz*.31+21.)));float Q=mod(m,38.);c=mix(c,vec3(.96,.96,.92),.8*(.6+.4*a2)*smoothstep(aa,0.,abs(length(vec2(rx-5.4,Q-12.))-1.5)-.16));c=mix(c,vec3(.96,.96,.92),.8*(.6+.4*a2)*smoothstep(aa,0.,abs(rx-5.4)-.16)*step(9.6,Q)*step(Q,19.));float bl=step(ed,1.5)*step(.0,ed);c=mix(c,mix(vec3(.93),vec3(.14,.42,.66),step(.5,fract(m/3.))),bl);wetA=.45;}
  if(uPave>3.5&&uPave<8.5&&!(uPave>5.5&&uPave<6.5))wetA=-9.;
 }
 { float t0=uPave<2.5?99.22:1e5,t1=t0+.44;                 // 노란 점자블록 줄
   if(x>t0){vec2 g=vec2((x-t0)/.44,vR.y*8.4);vec2 c2=fract(g*vec2(4.,4.))-.5;float d=length(c2),e=max(fwidth(g.x),fwidth(g.y))*4.;float dot0=smoothstep(.34,.24,d)*clamp(1.4-e*1.3,0.,1.);
     float jo=smoothstep(.035,.0,min(fract(g.y),1.-fract(g.y))*.44)*clamp(1.-e,0.,1.);float k=x<t1&&x>t0?1.:0.;
     vec3 y=mix(vec3(.98,.67,.05),vec3(.90,.56,.05),h1(vec2(floor(g.y),3.)))*(.9+.16*dot0)*(1.-.45*jo);c=mix(mix(vec3(.50,.47,.43),c,0.),y,k);rN=mix(rN*.4,c2*dot0*1.2*vec2(sign(vR.x),1.),k*dot0);det=mix(.62+.38*det,.88+.12*det,k);yk=k;} }
 float n1=vn(vWp.xz*.16),n2=vn(vWp.xz*.55+7.),n3=vn(vWp.xz*2.3);
 c*=.84+.30*n1;c*=1.-.20*smoothstep(.62,.9,n2)*n3;                     // 밟혀 닳은 얼룩
 float edge=smoothstep(98.5,100.1,x);c*=1.-.20*edge*(1.-yk*.8);    // 턱 밑 그늘과 때
 wetK=smoothstep(.63,.74,n1*.62+n2*.34+edge*.16*step(uPave,2.5)+(.55-det*.5)*.22+wetA*.5+uRain*.30);c=mix(c,vec3(.86,.93,.98),uFrost*(.35+.6*smoothstep(.35,.7,vn(vWp.xz*1.3)*.6+vn(vWp.xz*6.)*.4)));wetK=max(wetK*(1.-uFrost*.5),0.);wetK*=(1.-yk)*${q.phone ? '.8' : '1.'};
 c*=mix(det,mix(det,1.,.25)*.62,wetK);c*=vec3(1.09,1.06,1.0);diffuseColor.rgb=c*c*(1.42-.3*c);if(yk>.5)totalYellow=diffuseColor.rgb*.16;`);
    f = f.replace('#include <emissivemap_fragment>', 'float lpS=(fract(vR.y/3.)-.5)*11.1,lpX=vW-abs(vR.x)-2.;float lp=exp(-lpS*lpS/11.-lpX*lpX/16.);totalEmissiveRadiance+=totalYellow+diffuseColor.rgb*(.05+uLamp*vec3(1.,.66,.34)*(.22+1.15*lp));');
    f = f.replace('#include <normal_fragment_maps>', `{vec3 nw=normalize(vNw);vec2 b=rN*mix(1.,.16,wetK);vec3 dx=dFdx(vWp),dy=dFdy(vWp);vec2 a=dFdx(vR),d=dFdy(vR);vec3 tx=normalize(dx*d.y-dy*a.y+vec3(1e-6,0.,0.));tx=sign(a.x*d.y-a.y*d.x)*tx;vec3 tz=vec3(-tx.z,0.,tx.x);tz*=sign(dot(dx,tz)*a.y+dot(dy,tz)*d.y);nw=normalize(nw+(tx*b.x+tz*b.y)*${q.phone ? '.9' : '1.0'});normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`);
    if (!q.phone) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.78,.16,wetK);');
    f = f.replace('#include <opaque_fragment>', `{vec3 V=normalize(cameraPosition-vWp);vec3 N=normalize(vec3(0.,1.,0.)+vec3(rN.x,0.,rN.y)*mix(.35,.05,wetK));vec3 r=reflect(-V,N);r.y=abs(r.y);float F=.03+.97*pow(1.-clamp(dot(N,V),0.,1.),4.);
 vec3 s0=skyAt(r);s0=mix(vec3(dot(s0,vec3(.33))),s0,.55)*vec3(1.,.93,.82);vec3 sk=mix(vec3(.46,.33,.22)*(.6+.8*vn(vWp.xz*.33+3.)),s0,smoothstep(.12,.42,r.y));outgoingLight=mix(outgoingLight,sk,clamp(F*mix(.08,.85,wetK),0.,.5));}
#include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  return m;
}

// ---------- 환경 반사(하늘 + 시장 벽 띠) ----------
export function makeSkyEnv(renderer, L) {
  try {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 20), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: mood(L), vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;' + SKY + 'void main(){vec3 n=normalize(d);vec3 c=skyAt(n)*1.15;float a=atan(n.z,n.x);vec3 w=mix(vec3(.62,.36,.20),vec3(.70,.62,.48),step(.5,fract(a*3.)));w=mix(w,vec3(1.6,1.15,.6),step(.9,fract(a*3.7))*step(n.y,.12));c=mix(w,c,smoothstep(.16,.26,n.y));c=mix(vec3(.34,.27,.20),c,smoothstep(-.05,.02,n.y));c+=vec3(1.,.8,.5)*pow(max(dot(n,uSun),0.),240.)*14.;gl_FragColor=vec4(c,1.);}' }));
    s.add(m); const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, .01); p.dispose(); g.dispose(); m.material.dispose(); return rt.texture;
  } catch (e) { return null; }
}

// ---------- 후처리(PC만): 구석 그늘 + 빛 번짐 + 색보정 ----------
export function makePost(renderer, q, look) {
  if (q.phone) return null;
  // 색보정은 톤 처리 함수 안에 둔다: 후처리를 꺼도 재질이 같은 색보정을 거쳐 화면 색이 바뀌지 않는다
  const ck = 'tonemapping_pars_fragment', plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }'; if (THREE.ShaderChunk[ck].includes(plain)) { THREE.ShaderChunk[ck] = THREE.ShaderChunk[ck].replace(plain, 'vec3 CustomToneMapping( vec3 color ) { vec3 k=ACESFilmicToneMapping(color);float l=dot(k,vec3(.2126,.7152,.0722));k=mix(vec3(l),k,1.16);k=mix(k,k*k*(3.-2.*k),.30);return max(k*mix(vec3(.95,.985,1.05),vec3(1.035,1.0,.955),smoothstep(.0,.6,l)),vec3(0.)); }'); renderer.toneMapping = THREE.CustomToneMapping; }
  try {
    const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
    const H = THREE.HalfFloatType, main = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), rt = t => new THREE.WebGLRenderTarget(4, 4, { type: t || H, depthBuffer: false }), ao = rt(THREE.UnsignedByteType), b1 = rt(), b1t = rt(), b2 = rt(), b2t = rt();
    const mk = (f, u, tm) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: !!tm });
    const mAO = mk(`uniform sampler2D d;uniform vec2 px;uniform vec4 pj;uniform float asp;
vec2 sn(vec2 p){return(floor(p/px+.01)+.5)*px;}
float z(vec2 p){float t=texture2D(d,p).x*2.-1.;return pj.y/(t+pj.x);}
void main(){float r0=texture2D(d,u).x;if(r0>.99999){gl_FragColor=vec4(1.);return;}vec2 U=sn(u);float Z=z(U);vec3 P=vec3((U*2.-1.)*pj.zw*Z,Z);vec3 n=normalize(cross(dFdy(P),dFdx(P)));if(dot(n,P)>0.)n=-n;
 vec2 g=floor(mod(gl_FragCoord.xy,4.));float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,o=0.;float R=.95;vec2 k=R/(pj.zw*Z)*.5;k=min(k,vec2(.14));
 for(int i=0;i<11;i++){float f=(float(i)+.5)/11.,a=a0+float(i)*2.3999632;vec2 q=sn(u+vec2(cos(a),sin(a))*k*f);float zz=z(q);vec3 v=vec3((q*2.-1.)*pj.zw*zz,zz)-P;float l=dot(v,v);o+=max(0.,dot(v,n)-.02*Z*.12-.015)/(l+.02)*smoothstep(R*R*1.6,0.,l);}
 float A=clamp(1.-o/11.*2.1,0.,1.);gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(60.,130.,Z))),1.);}`, { d: { value: null }, px: { value: new THREE.Vector2() }, pj: { value: new THREE.Vector4() }, asp: { value: 1 } });
    const mBr = mk('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(t,u+o*px).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.35,2.4,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    const mBl = mk('uniform sampler2D t;uniform vec2 dr;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+dr*1.38).rgb+texture2D(t,u-dr*1.38).rgb)*.316;c+=(texture2D(t,u+dr*3.23).rgb+texture2D(t,u-dr*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, dr: { value: new THREE.Vector2() } });
    const mCo = mk(`uniform sampler2D t,a,g1,g2;uniform vec2 px;
void main(){vec3 c=texture2D(t,u).rgb;float A=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)A+=texture2D(a,u+(vec2(float(i),float(j))-1.5)*px).r;A/=16.;
 c*=mix(vec3(.30,.20,.17),vec3(1.),A);c+=texture2D(g1,u).rgb*.32+texture2D(g2,u).rgb*.40;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
 vec3 k=gl_FragColor.rgb;vec2 w=u-.5;k*=1.-dot(w,w)*.34;gl_FragColor=vec4(max(k,0.),1.);
#include <colorspace_fragment>
}`, { t: { value: null }, a: { value: null }, g1: { value: null }, g2: { value: null }, px: { value: new THREE.Vector2() } }, true);
    let W = 0, Hh = 0; const sz = new THREE.Vector2(), pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
    const P = {
      on: true,
      render(scene, camera) {
        renderer.info.autoReset = false; renderer.info.reset();
        if (!P.on) { renderer.render(scene, camera); return; }
        renderer.getDrawingBufferSize(sz); if (sz.x !== W || sz.y !== Hh) { W = sz.x; Hh = sz.y; main.setSize(W, Hh); const s = (r, k) => r.setSize(Math.max(1, W / k | 0), Math.max(1, Hh / k | 0)); s(ao, 2); s(b1, 4); s(b1t, 4); s(b2, 12); s(b2t, 12); }
        const au = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
        const e = camera.projectionMatrix.elements; mAO.uniforms.d.value = main.depthTexture; mAO.uniforms.px.value.set(1 / W, 1 / Hh); mAO.uniforms.pj.value.set(e[10], e[14], 1 / e[0], 1 / e[5]); pass(mAO, ao);
        mBr.uniforms.t.value = main.texture; mBr.uniforms.px.value.set(1 / W, 1 / Hh); pass(mBr, b1);
        const blur = (s, t, k) => { mBl.uniforms.t.value = s.texture; mBl.uniforms.dr.value.set(k / s.width, 0); pass(mBl, t); mBl.uniforms.t.value = t.texture; mBl.uniforms.dr.value.set(0, k / s.height); pass(mBl, s); };
        blur(b1, b1t, 1); mBl.uniforms.t.value = b1.texture; mBl.uniforms.dr.value.set(1 / b1.width, 0); pass(mBl, b2); blur(b2, b2t, 1.4);
        const c = mCo.uniforms; c.t.value = main.texture; c.a.value = ao.texture; c.g1.value = b1.texture; c.g2.value = b2.texture; c.px.value.set(1 / ao.width, 1 / ao.height); pass(mCo, null); renderer.shadowMap.autoUpdate = au;
      },
    };
    P.off = () => { if (!P.on) return; P.on = false; renderer.toneMappingExposure *= .94; main.dispose(); }; // 느린 PC: 후처리만 끈다
    P.back = () => { if (P.on) return; P.on = true; W = 0; renderer.toneMappingExposure /= .94; };
    return P;
  } catch (e) { return null; }
}

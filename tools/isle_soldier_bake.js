// 에잇섬 병사 다시 칠하기 2단계: 다시 칠한 정사영 그림들을 모델에 비춰(투영) 색 그림(아틀라스)을 새로 굽는다.
// 1단계 tools/isle_soldier_views.js 가 만든 views.json 과 같은 이름의 그림을 쓴다. 설명·시험 결과: tools/isle_soldier_bake.md
// 쓰는 법: node tools/isle_soldier_bake.js --in <다시 칠한 그림 폴더> [--views views.json] [--out 폴더] [--out-glb 새.glb] [--check]
//   --in        다시 칠한 그림 폴더(front.png 등 일부만 있어도 됨. png/jpg/jpeg/webp, 같은 가로세로 비율이면 해상도는 달라도 됨)
//   --views     views.json (기본: --in 폴더 안의 것)      --glb  원래 GLB(기본: views.json 에 적힌 것)
//   --out       결과 폴더(기본 <in>/baked): atlas-1024.jpg, atlas-2048.png, coverage.png, report.json
//   --out-glb   색 그림만 바꾼 새 GLB 를 이 이름으로 저장(메시·뼈·양자화는 그대로)
//   --no-align  틀 맞추기 끄기(기본 켬: 다시 칠한 그림의 윤곽을 우리 윤곽에 크기+위치로 맞춤)
//   --strength 0..1   원래 색과 섞는 정도(기본 1)        --only head,boots,hands,body  이 부위만 바꿈
//   (front/back/left/right 가 한 장씩 없고 sheet.png 가 있으면 그 한 장을 4칸으로 잘라 씀. --no-sheet 로 끔)
//   --use front,back,…  폴더 안 그림 중 이 이름만 씀       --fill orig|palette  안 덮인 곳: 원래 색(기본) | 덮인 곳에서 배운 색 변화 적용
//   --size 2048  굽는 크기   --pad 16  섬 둘레 채우기(px, 굽는 크기 기준)   --t0 0.003 --t1 0.03  덮임 문턱(가중치 합)
//   --tol 0.006  가림 판정 허용 거리(m)   --crop-priority 8  확대 그림 우선 배수   --quality 0.88
//   --check     원래/새 색 그림으로 8방향을 그려 평균 색 차이를 재고 check-sheet.png(위 = 원래, 아래 = 새) 저장
const fs = require("fs"), path = require("path");
const V = require("./isle_soldier_views.js");

// ---- 브라우저 안 코드(views 도구의 LIB 뒤에 붙음) ----
const BAKE = String.raw`
const UNPACK = "float unD(vec3 c){ return (floor(c.r * 255.0 + 0.5) * 65536.0 + floor(c.g * 255.0 + 0.5) * 256.0 + floor(c.b * 255.0 + 0.5)) / 16777215.0; }";
const BK = window.BK = { imgs: {}, names: [], n: 0 };
const loadImage = async url => { const im = new Image(); im.src = url; await im.decode(); return im; };
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const pixelsOfUrl = async (url, w, h) => { const im = await loadImage(url), c = canvasOf(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };

// 다시 칠한 그림 읽기 + 틀 맞추기. 돌려주는 값: 우리 그림 uv → 다시 칠한 그림 uv = (uv-0.5)*s + 0.5 + (ox, oy)
window.bakeLoad = async (v, url, doAlign, cell) => {
  const im = await loadImage(url), mx = 4096;
  // cell = [칸 번호, 칸 수]: 옆으로 붙인 한 장(sheet)에서 한 칸만 잘라 씀
  const sw = cell ? im.naturalWidth / cell[1] : im.naturalWidth, sx = cell ? sw * cell[0] : 0, sh = im.naturalHeight, k = Math.min(1, mx / Math.max(sw, sh));
  const c = canvasOf(Math.round(sw * k), Math.round(sh * k)), cx = c.getContext("2d");
  cx.fillStyle = "#7f7f7f"; cx.fillRect(0, 0, c.width, c.height); cx.imageSmoothingQuality = "high"; cx.drawImage(im, sx, 0, sw, sh, 0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const out = { w: Math.round(sw), h: sh, aspect: +(sw / sh / (v.width / v.height)).toFixed(4), s: 1, ox: 0, oy: 0, dx: 0, dy: 0, iou0: null, iou: null, aligned: false };
  if (doAlign) {
    const aw = 256, ah = Math.round(aw * v.height / v.width), n = aw * ah;
    const ours = await pixelsOfUrl(window.renderView(v, "mask"), aw, ah);
    const a2 = canvasOf(aw, ah), ax = a2.getContext("2d", { willReadFrequently: true }); ax.imageSmoothingQuality = "high"; ax.drawImage(c, 0, 0, aw, ah);
    const th = ax.getImageData(0, 0, aw, ah).data;
    // 배경색 = 테두리 픽셀의 중앙값. 전경 = 배경색과 충분히 다른 픽셀
    const br = [[], [], []];
    for (let x = 0; x < aw; x++) for (const y of [0, 1, ah - 2, ah - 1]) for (let ch = 0; ch < 3; ch++) br[ch].push(th[(y * aw + x) * 4 + ch]);
    for (let y = 0; y < ah; y++) for (const x of [0, 1, aw - 2, aw - 1]) for (let ch = 0; ch < 3; ch++) br[ch].push(th[(y * aw + x) * 4 + ch]);
    const bg = br.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
    const M = new Uint8Array(n), F = new Uint8Array(n); let nm = 0, nf = 0;
    for (let i = 0; i < n; i++) { M[i] = ours[i * 4] > 127 ? 1 : 0; nm += M[i]; const d = Math.max(Math.abs(th[i * 4] - bg[0]), Math.abs(th[i * 4 + 1] - bg[1]), Math.abs(th[i * 4 + 2] - bg[2])); F[i] = d > 22 ? 1 : 0; nf += F[i]; }
    const iou = (s, tx, ty) => {   // 우리 윤곽 픽셀 (x,y) ↔ 저쪽 픽셀 (s*(x-cx)+cx+tx, s*(y-cy)+cy+ty)
      let it = 0, un = 0; const cxx = aw / 2, cyy = ah / 2;
      for (let y = 0; y < ah; y++) { const fy = Math.round(s * (y + 0.5 - cyy) + cyy + ty - 0.5); for (let x = 0; x < aw; x++) { const fx = Math.round(s * (x + 0.5 - cxx) + cxx + tx - 0.5); const f = fx >= 0 && fx < aw && fy >= 0 && fy < ah ? F[fy * aw + fx] : 0, m = M[y * aw + x]; it += f & m; un += f | m; } }
      return un ? it / un : 0;
    };
    out.iou0 = +iou(1, 0, 0).toFixed(4); out.fg = +(nf / n).toFixed(4); out.maskFrac = +(nm / n).toFixed(4);
    let best = [1, 0, 0], bv = iou(1, 0, 0);
    if (nf > n * 0.01 && nf < n * 0.95) {
      // 거친 탐색(±6% 크기, ±16px) → 좌표 하나씩 줄여 가며 다듬기
      for (const s of [0.94, 0.97, 1, 1.03, 1.06]) for (let tx = -16; tx <= 16; tx += 8) for (let ty = -16; ty <= 16; ty += 8) { const q = iou(s, tx, ty); if (q > bv) { bv = q; best = [s, tx, ty]; } }
      for (const [ds, dt] of [[0.02, 4], [0.01, 2], [0.005, 1], [0.0025, 0.5], [0.001, 0.25]]) {
        for (let it = 0; it < 12; it++) {
          let imp = false;
          for (const d of [[ds, 0, 0], [-ds, 0, 0], [0, dt, 0], [0, -dt, 0], [0, 0, dt], [0, 0, -dt]]) { const c2 = [best[0] + d[0], best[1] + d[1], best[2] + d[2]], q = iou(c2[0], c2[1], c2[2]); if (q > bv + 1e-6) { bv = q; best = c2; imp = true; } }
          if (!imp) break;
        }
      }
      // 윤곽이 충분히 겹칠 때만 믿는다(아니면 그대로 둠)
      if (bv >= 0.8 && bv > out.iou0 + 0.002) { out.s = best[0]; out.ox = best[1] / aw; out.oy = -best[2] / ah; out.dx = +(best[1] / aw * v.width).toFixed(2); out.dy = +(best[2] / ah * v.height).toFixed(2); out.aligned = true; }
    }
    out.iou = +bv.toFixed(4);
  }
  BK.imgs[v.name] = { tex, al: out };
  return out;
};

// 굽기 준비: 아틀라스 크기 버퍼
window.bakeBegin = size => {
  const n = size * size; BK.size = size; BK.n = 0; BK.names = [];
  BK.sumC = new Float32Array(n * 3); BK.sumW = new Float32Array(n); BK.sumN = new Float32Array(n); BK.best = new Uint8Array(n); BK.bestW = new Float32Array(n);
  const REN = window.getRen();
  BK.rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  BK.px = new Uint8Array(n * 4);
  const VS = "attribute vec3 region; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec3 vR; void main(){ vW = position; vN = normal; vUv = uv; vR = region; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }";
  const common = { vertexShader: VS, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending };
  BK.mProj = new THREE.ShaderMaterial(Object.assign({
    uniforms: { uVP: { value: new THREE.Matrix4() }, uDir: { value: new THREE.Vector3() }, uCol: { value: null }, uDep: { value: null }, uPx: { value: new THREE.Vector2() }, uAl: { value: new THREE.Vector3(1, 0, 0) }, uTol: { value: 0 }, uTolE: { value: 0 }, uPow: { value: 4 }, uR: { value: 1.5 } },
    fragmentShader: UNPACK + [
      "uniform mat4 uVP; uniform vec3 uDir; uniform sampler2D uCol; uniform sampler2D uDep; uniform vec2 uPx; uniform vec3 uAl; uniform float uTol; uniform float uTolE; uniform float uPow; uniform float uR;",
      "varying vec3 vW; varying vec3 vN;",
      "void main(){",
      "  float f = dot(normalize(vN), uDir); if (f <= 0.0) discard;",                     // 카메라를 등진 면
      "  vec4 c = uVP * vec4(vW, 1.0); vec3 q = c.xyz / c.w * 0.5 + 0.5;",
      "  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) discard;",          // 그림 밖
      "  float dv = unD(texture2D(uDep, q.xy).rgb);",
      "  if (dv > 0.99999 || abs(dv - q.z) > uTol) discard;",                            // 윤곽 밖이거나 다른 면에 가려짐
      "  float ok = 0.0;",                                                                // 윤곽선·가림 경계 근처는 서서히 뺀다(배경·앞 물체 색이 번져 들어오지 않게)
      "  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; vec2 o = vec2(cos(a), sin(a)) * uPx * uR;",
      "    ok += step(abs(unD(texture2D(uDep, q.xy + o).rgb) - q.z), uTolE) + step(abs(unD(texture2D(uDep, q.xy + o * 2.0).rgb) - q.z), uTolE); }",
      "  float e = smoothstep(0.5, 1.0, ok / 16.0);",
      "  float bd = smoothstep(0.0, 0.05, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)));",   // 그림 가장자리(확대 그림이 잘린 곳)도 서서히
      "  float w = pow(f, uPow) * e * bd;",
      "  vec2 ru = (q.xy - 0.5) * uAl.x + 0.5 + uAl.yz;",
      "  gl_FragColor = vec4(texture2D(uCol, ru, -0.5).rgb, pow(w, 0.25));",
      "}"].join("\n"),
  }, common));
  BK.mOrig = new THREE.ShaderMaterial(Object.assign({ uniforms: { map: { value: window.SOLDIER.tex } }, fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }" }, common));
  BK.mReg = new THREE.ShaderMaterial(Object.assign({ uniforms: { uY: { value: new THREE.Vector2(window.SOLDIER.min[1], window.SOLDIER.max[1]) } }, fragmentShader: "uniform vec2 uY; varying vec3 vW; varying vec3 vR; void main(){ gl_FragColor = vec4(vR.x, (vW.y - uY.x) / (uY.y - uY.x), vR.z, 1.0); }" }, common));
  BK.cam = new THREE.Camera();
};
const atlasPass = mat => {
  const REN = window.getRen(), sc = new THREE.Scene(), me = new THREE.Mesh(window.SOLDIER.geo, mat); me.frustumCulled = false; sc.add(me);
  REN.setRenderTarget(BK.rt); REN.setClearColor(0x000000, 0); REN.clear(); REN.render(sc, BK.cam);
  REN.readRenderTargetPixels(BK.rt, 0, 0, BK.size, BK.size, BK.px); REN.setRenderTarget(null);
  return BK.px;
};
// 그림 한 장을 아틀라스에 비춰 더하기
window.bakeProject = (v, o) => {
  const S = window.SOLDIER, REN = window.getRen(), im = BK.imgs[v.name], DS = 2, dw = v.width * DS, dh = v.height * DS;
  const cam = window.camOf(v), drt = new THREE.WebGLRenderTarget(dw, dh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const sc = new THREE.Scene(), me = new THREE.Mesh(S.geo, window.MATS.depth); me.frustumCulled = false; sc.add(me);
  REN.setRenderTarget(drt); REN.setClearColor(0xffffff, 1); REN.clear(); REN.render(sc, cam); REN.setRenderTarget(null);
  const u = BK.mProj.uniforms, range = v.far - v.near;
  u.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uDir.value.fromArray(v.dir).normalize();
  u.uCol.value = im.tex; u.uDep.value = drt.texture; u.uPx.value.set(1 / v.width, 1 / v.height); u.uAl.value.set(im.al.s, im.al.ox, im.al.oy);
  u.uTol.value = o.tol / range; u.uTolE.value = o.tolE / range; u.uPow.value = o.pow; u.uR.value = o.edge;
  const px = atlasPass(BK.mProj); drt.dispose();
  const n = BK.size * BK.size, prio = v.kind === "crop" ? o.cropPriority : 1, id = ++BK.n; BK.names.push(v.name); let hit = 0;
  for (let i = 0; i < n; i++) {
    const a = px[i * 4 + 3]; if (!a) continue;
    const t = a / 255, w0 = t * t * t * t, w = w0 * prio;
    BK.sumC[i * 3] += px[i * 4] * w; BK.sumC[i * 3 + 1] += px[i * 4 + 1] * w; BK.sumC[i * 3 + 2] += px[i * 4 + 2] * w; BK.sumW[i] += w; BK.sumN[i] += w0;
    if (w > BK.bestW[i]) { BK.bestW[i] = w; BK.best[i] = id; } hit++;
  }
  return hit;
};
const HUES = [[230, 60, 60], [60, 120, 230], [60, 200, 90], [240, 200, 40], [200, 80, 220], [40, 200, 210], [250, 140, 40], [150, 110, 250], [250, 250, 250], [255, 120, 160], [120, 255, 160], [120, 160, 255], [255, 220, 150], [190, 255, 90], [255, 90, 220], [90, 255, 240], [200, 150, 110], [110, 150, 200], [160, 200, 110], [200, 110, 160], [220, 220, 120], [120, 220, 220]];
// 합치기: 덮임 → 원래 색과 섞기 → 섬 둘레 채우기 → 1024 JPEG·굽는 크기 PNG·덮임 그림
window.bakeFinish = async o => {
  const S = window.SOLDIER, size = BK.size, n = size * size, W0 = S.texW, H0 = S.texH, k = size / W0;
  const orig = new Uint8Array(atlasPass(BK.mOrig)), reg = new Uint8Array(atlasPass(BK.mReg));
  // 원래 그림(원래 크기·굽는 크기)
  const c0 = canvasOf(W0, H0), x0 = c0.getContext("2d", { willReadFrequently: true }); x0.drawImage(S.tex.image, 0, 0); const o0 = x0.getImageData(0, 0, W0, H0).data;
  const cu = canvasOf(size, size), xu = cu.getContext("2d", { willReadFrequently: true }); xu.imageSmoothingQuality = "high"; xu.drawImage(S.tex.image, 0, 0, size, size); const up = xu.getImageData(0, 0, size, size);
  const out = up.data, base = new Uint8ClampedArray(out);   // base = 손대지 않았을 때의 값(차이 계산용)
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const only = o.only && o.only.length ? o.only : null;
  const cov = new Float32Array(n); let isl = 0, cHalf = 0, cFull = 0, cAny = 0;
  for (let i = 0; i < n; i++) { if (!orig[i * 4 + 3]) continue; isl++; const c = BK.sumW[i] > 0 ? sm(o.t0, o.t1, BK.sumN[i]) : 0; cov[i] = c; if (c > 0) cAny++; if (c >= 0.5) cHalf++; if (c >= 0.999) cFull++; }
  // 안 덮인 곳 채우기용 색 변화표(--fill palette): 원래 색(16칸씩) → 덮인 곳에서 본 평균 색 변화
  let pal = null;
  if (o.fill === "palette") {
    const NB = 4096, sd = new Float64Array(NB * 3), cnt = new Float64Array(NB);
    for (let i = 0; i < n; i++) { if (cov[i] < 0.9) continue; const b = (orig[i * 4] >> 4) << 8 | (orig[i * 4 + 1] >> 4) << 4 | (orig[i * 4 + 2] >> 4), w = BK.sumW[i]; for (let ch = 0; ch < 3; ch++) sd[b * 3 + ch] += BK.sumC[i * 3 + ch] / w - orig[i * 4 + ch]; cnt[b]++; }
    const okb = []; for (let b = 0; b < NB; b++) if (cnt[b] >= 40) okb.push(b);
    pal = new Float32Array(NB * 3);
    if (okb.length) for (let b = 0; b < NB; b++) {
      let src = b; if (cnt[b] < 40) { let bd = 1e9; for (const q of okb) { const d = ((q >> 8) - (b >> 8)) ** 2 + ((q >> 4 & 15) - (b >> 4 & 15)) ** 2 + ((q & 15) - (b & 15)) ** 2; if (d < bd) { bd = d; src = q; } } }
      for (let ch = 0; ch < 3; ch++) pal[b * 3 + ch] = sd[src * 3 + ch] / cnt[src];
    }
  }
  const valid = new Uint8Array(n); let dsum = 0, dn = 0;
  for (let i = 0; i < n; i++) {
    if (!orig[i * 4 + 3]) continue; valid[i] = 1;
    let rm = 1;
    if (only) { const hd = sm(0.3, 0.7, reg[i * 4] / 255), hn = sm(0.2, 0.6, reg[i * 4 + 2] / 255), bt = 1 - sm(o.bootTop - 0.012, o.bootTop + 0.012, reg[i * 4 + 1] / 255), bd = 1 - Math.max(hd, hn, bt); rm = Math.max(only.includes("head") ? hd : 0, only.includes("hands") ? hn : 0, only.includes("boots") ? bt : 0, only.includes("body") ? bd : 0); }
    const c = cov[i], w = BK.sumW[i], a = o.strength * rm;
    for (let ch = 0; ch < 3; ch++) {
      const og = orig[i * 4 + ch]; let bs = og;
      if (pal) bs = og + pal[((orig[i * 4] >> 4) << 8 | (orig[i * 4 + 1] >> 4) << 4 | (orig[i * 4 + 2] >> 4)) * 3 + ch];
      const tg = c > 0 ? bs + (BK.sumC[i * 3 + ch] / w - bs) * c : bs, val = og + (tg - og) * a;
      out[i * 4 + ch] = val; base[i * 4 + ch] = og;
      if (c >= 0.999) { dsum += Math.abs(val - og); dn++; }
    }
    out[i * 4 + 3] = 255;
  }
  // 섬 둘레 채우기: 빈 칸을 이웃 섬 색의 평균으로 pad 번 넓힌다(밉맵에서 배경색이 섞이지 않게)
  let front = []; const W = size;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (valid[i]) continue; if ((x > 0 && valid[i - 1]) || (x < W - 1 && valid[i + 1]) || (y > 0 && valid[i - W]) || (y < W - 1 && valid[i + W])) front.push(i); }
  for (let it = 0; it < o.pad && front.length; it++) {
    const vals = new Float32Array(front.length * 3), keep = [];
    for (let f = 0; f < front.length; f++) {
      const i = front[f], x = i % W, y = (i - x) / W; let r = 0, g = 0, b = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= W) continue; const j = yy * W + xx; if (!valid[j]) continue; r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; c++; }
      if (c) { vals[f * 3] = r / c; vals[f * 3 + 1] = g / c; vals[f * 3 + 2] = b / c; keep.push(f); }
    }
    const next = new Set();
    for (const f of keep) { const i = front[f]; out[i * 4] = vals[f * 3]; out[i * 4 + 1] = vals[f * 3 + 1]; out[i * 4 + 2] = vals[f * 3 + 2]; valid[i] = 2; }
    for (const f of keep) { const i = front[f], x = i % W, y = (i - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= W) continue; const j = yy * W + xx; if (!valid[j]) next.add(j); } }
    front = [...next];
  }
  xu.putImageData(up, 0, 0);
  const res = { png: cu.toDataURL("image/png") };
  // 원래 크기 그림 = 원래 그림 + (바뀐 양의 k×k 평균) → 손대지 않은 칸은 원래 값 그대로
  const im0 = x0.getImageData(0, 0, W0, H0), d0 = im0.data;
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) for (let ch = 0; ch < 3; ch++) {
    let d = 0; for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) { const j = ((y * k + yy) * size + x * k + xx) * 4 + ch; d += out[j] - base[j]; }
    d0[(y * W0 + x) * 4 + ch] = o0[(y * W0 + x) * 4 + ch] + d / (k * k);
  }
  x0.putImageData(im0, 0, 0);
  res.jpg = c0.toDataURL("image/jpeg", o.quality); res.small = c0.toDataURL("image/png");
  // 덮임 그림: 가장 크게 기여한 그림마다 다른 색, 어두울수록 덜 덮임, 짙은 회색 = 원래 색 그대로, 검정 = 섬 밖
  const cc = canvasOf(size, size), xc = cc.getContext("2d"), ci = xc.createImageData(size, size), cd = ci.data;
  for (let i = 0; i < n; i++) { cd[i * 4 + 3] = 255; if (!orig[i * 4 + 3]) continue; const b = BK.best[i], c = cov[i], h = b ? HUES[(b - 1) % HUES.length] : [0, 0, 0]; for (let ch = 0; ch < 3; ch++) cd[i * 4 + ch] = 45 + (h[ch] - 45) * c; }
  xc.putImageData(ci, 0, 0); res.coverage = cc.toDataURL("image/png");
  // 확인용: 덮임 정도를 색 그림처럼 모델에 입혀 '보이는데 안 덮인 곳'을 셀 수 있게 둔다
  const cdat = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const q = orig[i * 4 + 3] ? Math.round(cov[i] * 255) : 255; cdat[i * 4] = cdat[i * 4 + 1] = cdat[i * 4 + 2] = q; cdat[i * 4 + 3] = 255; }
  BK.covTex = new THREE.DataTexture(cdat, size, size, THREE.RGBAFormat); BK.covTex.minFilter = BK.covTex.magFilter = THREE.NearestFilter; BK.covTex.needsUpdate = true;
  res.stats = { size, islandTexels: isl, islandFrac: +(isl / n).toFixed(4), coveredAny: +(cAny / isl).toFixed(4), coveredHalf: +(cHalf / isl).toFixed(4), coveredFull: +(cFull / isl).toFixed(4), meanAbsDiffOnFullyCovered: dn ? +(dsum / dn).toFixed(3) : null, legend: BK.names.map((nm, i) => ({ view: nm, rgb: HUES[i % HUES.length] })) };
  BK.rt.dispose();
  return res;
};
// 확인: 원래 색 그림과 새 색 그림으로 8방향(22.5도부터 45도씩, 12도 위에서)을 그려 색 차이를 잰다
window.bakeCheck = async (newUrl, o) => {
  const S = window.SOLDIER, im = await loadImage(newUrl), nt = new THREE.Texture(im); nt.flipY = false; nt.colorSpace = THREE.NoColorSpace; nt.generateMipmaps = false; nt.minFilter = THREE.LinearFilter; nt.magFilter = THREE.LinearFilter; nt.needsUpdate = true;
  const c = [0, 1, 2].map(i => (S.min[i] + S.max[i]) / 2), H = S.max[1] - S.min[1], halfH = H / 0.88 / 2, w = o.w, h = o.h, rad = Math.hypot(S.max[0] - S.min[0], H, S.max[2] - S.min[2]) / 2 + 0.05;
  const rows = [], a = [], b = [];
  for (let kk = 0; kk < 8; kk++) {
    const yaw = (o.yaw0 + kk * 45) * Math.PI / 180, el = o.elev * Math.PI / 180, d = [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)];
    const v = { width: w, height: h, eye: [c[0] + d[0] * 5, c[1] + d[1] * 5, c[2] + d[2] * 5], target: c, up: [0, 1, 0], halfW: halfH * w / h, halfH, near: 5 - rad, far: 5 + rad };
    const ua = window.renderView(v, "color"), ub = window.renderView(Object.assign({ tex: nt }, v), "color"), um = window.renderView(v, "mask");
    const pa = await pixelsOfUrl(ua, w, h), pb = await pixelsOfUrl(ub, w, h), pm = await pixelsOfUrl(um, w, h), pc = await pixelsOfUrl(window.renderView(Object.assign({ tex: BK.covTex }, v), "color"), w, h);
    let s = 0, cnt = 0, big = 0, unc = 0; const hist = new Uint32Array(256);
    for (let i = 0; i < w * h; i++) { if (pm[i * 4] < 250) continue; if (pc[i * 4] < 128) unc++; const dd = (Math.abs(pa[i * 4] - pb[i * 4]) + Math.abs(pa[i * 4 + 1] - pb[i * 4 + 1]) + Math.abs(pa[i * 4 + 2] - pb[i * 4 + 2])) / 3; s += dd; cnt++; hist[Math.min(255, Math.round(dd))]++; if (dd > 10) big++; }
    let acc = 0, p99 = 0; for (let q = 0; q < 256; q++) { acc += hist[q]; if (acc >= cnt * 0.99) { p99 = q; break; } }
    rows.push({ yaw: o.yaw0 + kk * 45, mean: +(s / cnt).toFixed(3), p99, over10: +(big / cnt).toFixed(4), uncoveredVisible: +(unc / cnt).toFixed(4), pixels: cnt }); a.push(ua); b.push(ub);
  }
  // 위 줄 = 원래, 아래 줄 = 새 그림
  const cw = 512, ch = Math.round(512 * h / w), sh = canvasOf(cw * 8, ch * 2), sx = sh.getContext("2d"); sx.imageSmoothingQuality = "high";
  for (let i = 0; i < 8; i++) { sx.drawImage(await loadImage(a[i]), i * cw, 0, cw, ch); sx.drawImage(await loadImage(b[i]), i * cw, ch, cw, ch); }
  return { rows, sheet: sh.toDataURL("image/png") };
};
`;

// GLB 안의 색 그림만 바꿔 다시 쓴다. 나머지 바이너리(메시·뼈·동작)는 바이트 그대로, JSON 은 그림 bufferView 의 위치·길이와 buffer 길이만 바뀜
function rewriteGlb(src, dst, imgBytes, mime) {
  const b = fs.readFileSync(src);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("GLB 가 아님");
  const jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString("utf8"));
  const bo = 20 + jl, bl = b.readUInt32LE(bo); if (b.readUInt32LE(bo + 4) !== 0x004e4942) throw new Error("BIN 조각 없음");
  let bin = b.slice(bo + 8, bo + 8 + bl);
  const mat = j.materials && j.materials.find(m => m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture);
  if (!mat) throw new Error("색 그림(baseColorTexture) 없음");
  const img = j.images[j.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source];
  if (img.bufferView === undefined) throw new Error("그림이 GLB 안에 들어 있지 않음(uri)");
  const bv = j.bufferViews[img.bufferView], off = bv.byteOffset || 0, end = off + bv.byteLength;
  const others = j.bufferViews.map((v, i) => i === img.bufferView ? null : Buffer.from(bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)));
  // 옛 그림이 버퍼 맨 끝이면 잘라 내고 그 자리에, 아니면 버퍼 끝에 덧붙임(옛 그림 자리는 안 쓰는 바이트로 남음)
  const atEnd = !j.bufferViews.some((v, i) => i !== img.bufferView && (v.byteOffset || 0) >= off) && end >= j.buffers[0].byteLength - 3;
  let head = atEnd ? bin.slice(0, off) : bin.slice(0, j.buffers[0].byteLength);
  const pad4 = n => (4 - n % 4) % 4;
  head = Buffer.concat([head, Buffer.alloc(pad4(head.length))]);
  const nb = Buffer.concat([head, imgBytes, Buffer.alloc(pad4(imgBytes.length))]);
  bv.byteOffset = head.length; bv.byteLength = imgBytes.length; img.mimeType = mime; j.buffers[0].byteLength = nb.length;
  let js = Buffer.from(JSON.stringify(j), "utf8"); js = Buffer.concat([js, Buffer.alloc(pad4(js.length), 0x20)]);
  const hd = Buffer.alloc(12); hd.writeUInt32LE(0x46546c67, 0); hd.writeUInt32LE(2, 4); hd.writeUInt32LE(12 + 8 + js.length + 8 + nb.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(nb.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(dst, Buffer.concat([hd, jh, js, bh, nb]));
  // 스스로 검사: 다시 읽어 그림 말고 모든 bufferView 가 바이트까지 같은지
  const c = fs.readFileSync(dst), cjl = c.readUInt32LE(12), cj = JSON.parse(c.slice(20, 20 + cjl).toString("utf8")), cb = c.slice(20 + cjl + 8);
  let same = 0;
  cj.bufferViews.forEach((v, i) => { if (i === img.bufferView) return; if (!cb.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength).equals(others[i])) throw new Error("bufferView " + i + " 가 달라짐"); same++; });
  if (!cb.slice(cj.bufferViews[img.bufferView].byteOffset, cj.bufferViews[img.bufferView].byteOffset + imgBytes.length).equals(imgBytes)) throw new Error("그림이 제대로 안 들어감");
  return { bytes: c.length, was: b.length, sameViews: same, image: imgBytes.length, wasImage: end - off, appended: !atEnd };
}

async function main() {
  const o = V.args(process.argv.slice(2), { align: true, strength: "1", size: "2048", pad: "16", t0: "0.003", t1: "0.03", tol: "0.006", "crop-priority": "8", quality: "0.88", fill: "orig", "boot-top": "0.165" });
  if (!o.in) { console.error("쓰는 법: node tools/isle_soldier_bake.js --in <다시 칠한 그림 폴더> [--views views.json] [--out 폴더] [--out-glb 새.glb] [--check]"); process.exit(2); }
  const inDir = path.resolve(o.in), vj = path.resolve(o.views || path.join(inDir, "views.json"));
  const meta = JSON.parse(fs.readFileSync(vj, "utf8"));
  const glb = path.resolve(o.glb || path.join(V.ROOT, meta.glb || "") || V.DEF_GLB);
  const out = path.resolve(o.out || path.join(inDir, "baked")); fs.mkdirSync(out, { recursive: true });
  const use = typeof o.use === "string" ? o.use.split(",").map(s => s.trim()) : null;
  const found = [];
  for (const v of meta.views) {
    if (use && !use.includes(v.name)) continue;
    for (const ext of [".png", ".jpg", ".jpeg", ".webp", ".PNG", ".JPG"]) { const f = path.join(inDir, v.name + ext); if (fs.existsSync(f)) { found.push([v, f]); break; } }
  }
  // 한 장씩 없는 옆모습은 sheet.* (앞·뒤·왼·오를 옆으로 붙인 한 장)에서 잘라 쓴다
  const sh = meta.sheet && [".png", ".jpg", ".jpeg", ".webp"].map(e => path.join(inDir, "sheet" + e)).find(f => fs.existsSync(f));
  if (sh && o.sheet !== false) meta.sheet.order.forEach((n, i) => { const v = meta.views.find(x => x.name === n); if (v && !found.some(f => f[0] === v) && (!use || use.includes(n))) found.push([v, sh, [i, meta.sheet.order.length]]); });
  if (!found.length) { console.error("그림이 없음: " + inDir + " 안에 front.png 같은 이름이 있어야 함"); process.exit(2); }
  const size = +o.size, t0 = Date.now(), B = await V.openPage(V.LIB + BAKE, !!o.verbose), { page } = B, report = { in: inDir, views: vj, glb, options: {}, align: {}, used: [] };
  try {
    const info = await page.evaluate(u => window.loadSoldier(u), B.url(glb));
    if (size % info.texW) throw new Error(`--size 는 원래 색 그림 너비(${info.texW})의 배수여야 함`);
    console.log(`모델 ${path.basename(glb)}: 삼각형 ${info.tris}, 색 그림 ${info.texW}x${info.texH} → ${size} 으로 굽기, 그림 ${found.length}장`);
    for (const [v, f, cell] of found) {
      const a = await page.evaluate(([v, u, al, cell]) => window.bakeLoad(v, u, al, cell), [v, B.url(f), !!o.align, cell || null]);
      if (cell) a.fromSheet = path.basename(f);
      report.align[v.name] = a;
      if (Math.abs(a.aspect - 1) > 0.02) console.log(`  ! ${v.name}: 가로세로 비율이 다름(${a.w}x${a.h}) — 늘어난 채로 맞춤`);
      console.log(`  ${(v.name + (cell ? " (sheet)" : "")).padEnd(22)} ${a.w}x${a.h}  ` + (o.align ? `윤곽 겹침 ${a.iou0} → ${a.iou}` + (a.aligned ? `  (크기 ${(a.s * 100).toFixed(2)}%, 이동 ${a.dx},${a.dy}px)` : "  (맞춤 없음)") : ""));
    }
    await page.evaluate(s => window.bakeBegin(s), size);
    const po = { tol: +o.tol, tolE: Math.max(0.015, +o.tol * 2.5), pow: 4, edge: 1.5, cropPriority: +o["crop-priority"] };
    for (const [v] of found) { const hit = await page.evaluate(([v, po]) => window.bakeProject(v, po), [v, po]); report.used.push({ view: v.name, texels: hit }); }
    const fo = { t0: +o.t0, t1: +o.t1, strength: +o.strength, pad: +o.pad, quality: +o.quality, fill: o.fill, only: typeof o.only === "string" ? o.only.split(",").map(s => s.trim()) : null, bootTop: +o["boot-top"] };
    report.options = Object.assign({ size, align: !!o.align }, po, fo);
    const r = await page.evaluate(fo => window.bakeFinish(fo), fo);
    const jpg = V.b64(r.jpg);
    fs.writeFileSync(path.join(out, `atlas-${info.texW}.jpg`), jpg); fs.writeFileSync(path.join(out, `atlas-${size}.png`), V.b64(r.png)); fs.writeFileSync(path.join(out, "coverage.png"), V.b64(r.coverage));
    report.stats = r.stats;
    console.log(`덮임: 섬 칸의 ${(r.stats.coveredHalf * 100).toFixed(1)}% (절반 이상), ${(r.stats.coveredFull * 100).toFixed(1)}% (완전히), ${(100 - r.stats.coveredAny * 100).toFixed(1)}% 는 원래 색 그대로. 완전히 덮인 칸의 평균 색 변화 ${r.stats.meanAbsDiffOnFullyCovered}/255`);
    if (o["out-glb"]) { const g = rewriteGlb(glb, path.resolve(o["out-glb"]), jpg, "image/jpeg"); report.glb_out = Object.assign({ file: path.resolve(o["out-glb"]) }, g); console.log(`새 GLB: ${o["out-glb"]} (${g.was} → ${g.bytes} 바이트, 그림 ${g.wasImage} → ${g.image}, 그림 말고 bufferView ${g.sameViews}개 바이트 동일)`); }
    if (o.check) {
      const c = await page.evaluate(([u, co]) => window.bakeCheck(u, co), [r.jpg, { w: 768, h: 1152, yaw0: 22.5, elev: 12 }]);
      fs.writeFileSync(path.join(out, "check-sheet.png"), V.b64(c.sheet)); report.check = c.rows;
      console.log("8방향 평균 색 차이(/255, 원래 ↔ 새 JPEG): " + c.rows.map(x => `${x.yaw}°=${x.mean}`).join("  "));
      console.log("  보이는 픽셀 중 안 덮인(원래 색 그대로인) 비율: " + c.rows.map(x => (x.uncoveredVisible * 100).toFixed(1) + "%").join(" "));
      console.log("  99% 지점: " + c.rows.map(x => x.p99).join(" ") + "   10 넘는 픽셀 비율: " + c.rows.map(x => (x.over10 * 100).toFixed(1) + "%").join(" "));
    }
    fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1));
    console.log(`끝: ${out} (${((Date.now() - t0) / 1000).toFixed(0)}초)`);
  } finally { await B.close(); }
}
module.exports = { rewriteGlb };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

// 에잇섬 병사 다시 칠하기 1단계: 병사 GLB 를 기본 자세(동작 없음)로 세워 놓고 정사영(원근 없는) 그림을 뽑는다.
// 그림 생성 서비스로 이 그림들을 다시 칠한 뒤 tools/isle_soldier_bake.js 가 모델 색 그림(아틀라스)에 되입힌다. 설명: tools/isle_soldier_bake.md
// 쓰는 법: node tools/isle_soldier_views.js [--glb 파일] [--out 폴더]
//   --glb  기본 playground/static/duel-app/models/island/soldier-m.glb
//   --out  기본 /tmp/isle-soldier-views
// 나오는 것: front/back/left/right/top/front-left-45/… .png (1024x1536, 조명 없는 원래 색, 배경 #7f7f7f),
//   crop-*.png (1024x1024 확대), sheet.png (앞·뒤·왼·오 4096x1536), sheet-2048.png, views.json (카메라 값),
//   bake/mask-*.png (모델 = 흰색) · bake/depth-*.png (깊이 24비트 RGB)
// 게임 파일은 건드리지 않는다. 설치할 것 없음(Playwright + 저장소 안 three.js).
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "playground/static/duel-app");
const DEF_GLB = path.join(APP, "models/island/soldier-m.glb");

function pw() { try { return require("playwright"); } catch (e) { return require(process.env.PW || "/opt/node-tools/node_modules/playwright"); } }
function args(argv, def) {
  const o = Object.assign({}, def);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]; if (!a.startsWith("--")) continue;
    const k = a.slice(2), n = argv[i + 1];
    if (k.startsWith("no-")) o[k.slice(3)] = false;
    else if (n === undefined || n.startsWith("--")) o[k] = true;
    else { o[k] = n; i++; }
  }
  return o;
}
const MIME = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".glb": "model/gltf-binary" };
// 작은 로컬 서버: /app/* = duel-app(three.js), /f?p=절대경로 = 아무 파일, / = 빈 페이지 + /lib.js
function serve(libJs) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = new URL(q.url, "http://x");
      const send = (code, type, body) => { r.writeHead(code, { "content-type": type, "cache-control": "no-store" }); r.end(body); };
      if (u.pathname === "/") return send(200, "text/html", '<!doctype html><meta charset="utf-8"><script type="importmap">{ "imports": { "three": "/app/vendor/three.module.js" } }</script><body style="margin:0;background:#222"><script type="module" src="/lib.js"></script>');
      if (u.pathname === "/lib.js") return send(200, "text/javascript", libJs);
      let f = null;
      if (u.pathname.startsWith("/app/")) { f = path.join(APP, decodeURIComponent(u.pathname.slice(5))); if (!f.startsWith(APP)) f = null; }
      else if (u.pathname === "/f") f = u.searchParams.get("p");
      if (!f) return send(404, "text/plain", "no");
      fs.readFile(f, (e, b) => e ? send(404, "text/plain", "no") : send(200, MIME[path.extname(f).toLowerCase()] || "application/octet-stream", b));
    });
    s.listen(0, "127.0.0.1", () => res(s));
  });
}
async function openPage(libJs, log) {
  const server = await serve(libJs), port = server.address().port;
  const { chromium } = pw();
  let browser, page;
  for (const opt of [undefined, { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }]) {
    browser = await chromium.launch(opt);
    page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
    page.setDefaultTimeout(600000);
    page.on("pageerror", e => console.error("PAGE ERROR", e.message));
    if (log) page.on("console", m => console.log("  [page]", m.text()));
    await page.goto(`http://127.0.0.1:${port}/`, { timeout: 180000 });
    await page.waitForFunction(() => window.LIB_READY, null, { timeout: 180000 });
    if (await page.evaluate(() => { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); })) break;
    await browser.close(); browser = null;
  }
  if (!browser) throw new Error("WebGL2 를 쓸 수 없음");
  return { page, close: async () => { await browser.close(); server.close(); }, url: p => `http://127.0.0.1:${port}/f?p=${encodeURIComponent(path.resolve(p))}` };
}
const b64 = d => Buffer.from(d.slice(d.indexOf(",") + 1), "base64");

// ---- 브라우저 안에서 도는 공용 코드(두 도구가 같이 씀) ----
const LIB = String.raw`
import * as THREE from "three";
import { GLTFLoader } from "/app/vendor/jsm/loaders/GLTFLoader.js";
window.THREE = THREE;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// GLB → 기본 자세로 굳힌(뼈 변형을 CPU 로 적용한) 보통 메시. position = 세계 좌표, normal = 같은 자리 점을 묶은 부드러운 법선, region = (머리, 장화, 손) 가중치
window.loadSoldier = async url => {
  const g = await new GLTFLoader().loadAsync(url);
  g.scene.updateMatrixWorld(true);
  const meshes = []; g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) throw new Error("no mesh");
  let P = [], U = [], R = [], I = [], base = 0, tex = null; const bones = {};
  const v = V3(), b = V3(), t = V3(), m4 = new THREE.Matrix4();
  for (const o of meshes) {
    const ge = o.geometry, pa = ge.attributes.position, ua = ge.attributes.uv, si = ge.attributes.skinIndex, sw = ge.attributes.skinWeight;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!tex && mat && mat.map) tex = mat.map;
    const sk = o.isSkinnedMesh ? o.skeleton : null;
    let grp = null, mats = null;
    if (sk) {
      grp = sk.bones.map(bn => /head|neck/i.test(bn.name) ? 0 : /foot|toe/i.test(bn.name) ? 1 : /hand/i.test(bn.name) ? 2 : -1);
      mats = sk.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, sk.boneInverses[i]));
      sk.bones.forEach(bn => { bones[bn.name] = bn.getWorldPosition(V3()).toArray(); });
    }
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i); const rg = [0, 0, 0];
      if (sk && si && sw) {
        b.copy(v).applyMatrix4(o.bindMatrix); v.set(0, 0, 0); let ws = 0;
        const ids = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], wts = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)];
        for (let k = 0; k < 4; k++) ws += wts[k];
        for (let k = 0; k < 4; k++) { const w = wts[k] / (ws || 1); if (!w) continue; v.addScaledVector(t.copy(b).applyMatrix4(mats[ids[k]]), w); if (grp[ids[k]] >= 0) rg[grp[ids[k]]] += w; }
        v.applyMatrix4(o.bindMatrixInverse);
      }
      v.applyMatrix4(o.matrixWorld);
      P.push(v.x, v.y, v.z); U.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); R.push(rg[0], rg[1], rg[2]);
    }
    const ix = ge.index; const n = ix ? ix.count : pa.count;
    for (let i = 0; i < n; i++) I.push(base + (ix ? ix.getX(i) : i));
    base += pa.count;
  }
  // 부드러운 법선: UV 이음매로 갈라진 같은 자리 점을 묶어 넓이×각도 가중 평균(게임의 smoothSoldierNormals 와 같은 방식)
  const n = P.length / 3, ids = new Map(), gid = new Uint32Array(n); let ng = 0;
  for (let i = 0; i < n; i++) { const k = P[i * 3].toFixed(5) + "," + P[i * 3 + 1].toFixed(5) + "," + P[i * 3 + 2].toFixed(5); let id = ids.get(k); if (id === undefined) { id = ng++; ids.set(k, id); } gid[i] = id; }
  const acc = new Float32Array(ng * 3), e = new Float32Array(9);
  for (let f = 0; f < I.length; f += 3) {
    const vv = [I[f], I[f + 1], I[f + 2]];
    for (let k = 0; k < 3; k++) { const a = vv[k] * 3, c = vv[(k + 1) % 3] * 3; e[k * 3] = P[c] - P[a]; e[k * 3 + 1] = P[c + 1] - P[a + 1]; e[k * 3 + 2] = P[c + 2] - P[a + 2]; }
    const nx = e[1] * e[5] - e[2] * e[4], ny = e[2] * e[3] - e[0] * e[5], nz = e[0] * e[4] - e[1] * e[3], nl = Math.hypot(nx, ny, nz); if (!(nl > 0)) continue;
    for (let k = 0; k < 3; k++) {
      const a = k * 3, c = ((k + 2) % 3) * 3, la = Math.hypot(e[a], e[a + 1], e[a + 2]), lb = Math.hypot(e[c], e[c + 1], e[c + 2]);
      const ang = la > 0 && lb > 0 ? Math.acos(Math.max(-1, Math.min(1, -(e[a] * e[c] + e[a + 1] * e[c + 1] + e[a + 2] * e[c + 2]) / (la * lb)))) : 0;
      const q = gid[vv[k]] * 3; acc[q] += nx * ang; acc[q + 1] += ny * ang; acc[q + 2] += nz * ang;
    }
  }
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const q = gid[i] * 3, l = Math.hypot(acc[q], acc[q + 1], acc[q + 2]) || 1; N[i * 3] = acc[q] / l; N[i * 3 + 1] = acc[q + 1] / l; N[i * 3 + 2] = acc[q + 2] / l; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute("region", new THREE.Float32BufferAttribute(R, 3));
  geo.setIndex(I); geo.computeBoundingBox();
  if (tex) { tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; }   // 색 변환 없이 그림 값 그대로
  const bb = geo.boundingBox;
  const S = { geo, tex, bones, min: bb.min.toArray(), max: bb.max.toArray(), tris: I.length / 3, verts: n, texW: tex && tex.image ? tex.image.width : 0, texH: tex && tex.image ? tex.image.height : 0 };
  window.SOLDIER = S;
  return { bones, min: S.min, max: S.max, tris: S.tris, verts: S.verts, texW: S.texW, texH: S.texH };
};
// 부위 상자(가중치 0.5 이상인 점들) — 확대 그림 틀 잡기용
window.regionBox = (ri, extra) => {
  const S = window.SOLDIER, p = S.geo.attributes.position, r = S.geo.attributes.region, bx = new THREE.Box3();
  for (let i = 0; i < p.count; i++) { const w = r.getComponent(i, ri); if (w >= 0.5 || (extra && extra(p.getX(i), p.getY(i), p.getZ(i)))) bx.expandByPoint(V3(p.getX(i), p.getY(i), p.getZ(i))); }
  return { min: bx.min.toArray(), max: bx.max.toArray() };
};
const VS = "varying vec2 vUv; varying float vD; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); vD = gl_Position.z / gl_Position.w * 0.5 + 0.5; }";
const PACK = "vec3 packD(float d){ float v = floor(clamp(d, 0.0, 1.0) * 16777215.0 + 0.5); float r = floor(v / 65536.0); float g = floor((v - r * 65536.0) / 256.0); float b = v - r * 65536.0 - g * 256.0; return vec3(r, g, b) / 255.0; }";
window.viewMats = () => ({
  color: new THREE.ShaderMaterial({ uniforms: { map: { value: window.SOLDIER.tex } }, vertexShader: VS, fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }" }),
  mask: new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: "void main(){ gl_FragColor = vec4(1.0); }" }),
  depth: new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: PACK + " varying float vD; void main(){ gl_FragColor = vec4(packD(vD), 1.0); }" }),
});
window.camOf = v => {
  const c = new THREE.OrthographicCamera(-v.halfW, v.halfW, v.halfH, -v.halfH, v.near, v.far);
  c.position.fromArray(v.eye); c.up.fromArray(v.up); c.lookAt(V3().fromArray(v.target)); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  return c;
};
let REN = null, RC = null;
window.getRen = () => { if (!REN) { RC = document.createElement("canvas"); REN = new THREE.WebGLRenderer({ canvas: RC, antialias: true, preserveDrawingBuffer: true, alpha: false }); REN.setPixelRatio(1); window.MATS = window.viewMats(); } return REN; };
// 한 장 그리기. mode = color | mask | depth. color·mask 는 가장자리 부드럽게(MSAA), depth 는 점마다 정확한 값(부드럽게 하지 않음)
window.renderView = (v, mode, bg) => {
  const S = window.SOLDIER, w = v.width, h = v.height;
  window.getRen(); REN.setSize(w, h, false);
  const cam = window.camOf(v), sc = new THREE.Scene(), me = new THREE.Mesh(S.geo, window.MATS[mode]); me.frustumCulled = false; sc.add(me);
  if (mode === "color") window.MATS.color.uniforms.map.value = v.tex || S.tex;   // v.tex = 다른 색 그림으로 그리기(되입힌 결과 확인용)
  if (mode === "depth") {
    const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    REN.setRenderTarget(rt); REN.setClearColor(0xffffff, 1); REN.clear(); REN.render(sc, cam);
    const px = new Uint8Array(w * h * 4); REN.readRenderTargetPixels(rt, 0, 0, w, h, px); REN.setRenderTarget(null); rt.dispose();
    const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; const cx = c2.getContext("2d"), im = cx.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    cx.putImageData(im, 0, 0); return c2.toDataURL("image/png");
  }
  REN.setRenderTarget(null); REN.setClearColor(mode === "mask" ? 0x000000 : (bg === undefined ? 0x7f7f7f : bg), 1); REN.clear(); REN.render(sc, cam);
  return RC.toDataURL("image/png");
};
// 여러 그림을 옆으로 붙인 한 장
window.sheetOf = async (urls, w, h, type, q) => {
  const c = document.createElement("canvas"); c.width = w * urls.length; c.height = h; const cx = c.getContext("2d"); cx.imageSmoothingQuality = "high";
  for (let i = 0; i < urls.length; i++) { const im = new Image(); im.src = urls[i]; await im.decode(); cx.drawImage(im, i * w, 0, w, h); }
  return c.toDataURL(type || "image/png", q);
};
window.LIB_READY = true;
`;

// 카메라 목록 만들기(모델 상자에서 계산). 옆모습은 모두 같은 틀(같은 크기·같은 중심), 확대 그림은 저마다의 틀
function buildViews(info, boxes) {
  const mn = info.min, mx = info.max, c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const H = mx[1] - mn[1], W = 1024, Hh = 1536, FILL = 0.88, DIST = 5;
  const halfH = H / FILL / 2, halfW = halfH * W / Hh;
  const rad = Math.hypot(mx[0] - mn[0], H, mx[2] - mn[2]) / 2 + 0.05;
  const nrm = d => { const l = Math.hypot(d[0], d[1], d[2]); return d.map(x => x / l); };
  const mk = (name, label, d, target, hw, hh, w, h, up, extra) => { d = nrm(d); return Object.assign({ name, file: name + ".png", label, kind: name.startsWith("crop-") ? "crop" : "full", width: w, height: h, dir: d, eye: [target[0] + d[0] * DIST, target[1] + d[1] * DIST, target[2] + d[2] * DIST], target, up: up || [0, 1, 0], halfW: hw, halfH: hh, near: DIST - rad, far: DIST + rad }, extra || {}); };
  const full = (name, label, d) => mk(name, label, d, c, halfW, halfH, W, Hh);
  // 병사는 +Z 를 본다(얼굴이 +Z). 왼쪽 = 병사의 왼쪽(+X) 옆모습
  const views = [
    full("front", "앞", [0, 0, 1]), full("back", "뒤", [0, 0, -1]), full("left", "병사 왼쪽 옆", [1, 0, 0]), full("right", "병사 오른쪽 옆", [-1, 0, 0]),
    full("front-left-45", "앞-왼쪽 45도", [1, 0, 1]), full("front-right-45", "앞-오른쪽 45도", [-1, 0, 1]),
    full("back-left-45", "뒤-왼쪽 45도", [1, 0, -1]), full("back-right-45", "뒤-오른쪽 45도", [-1, 0, -1]),
  ];
  { const hw = (mx[0] - mn[0]) / FILL / 2; views.push(mk("top", "위에서(얼굴이 아래쪽)", [0, 1, 0], c, hw, hw * Hh / W, W, Hh, [0, 0, -1])); }
  const crop = (name, label, d, bx, pad) => {
    d = nrm(d); const up = [0, 1, 0];
    // 상자 8 꼭짓점을 화면 축(오른쪽·위)에 비춰 크기를 잰다
    const r = nrm([up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]), u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
    const bc = [0, 1, 2].map(i => (bx.min[i] + bx.max[i]) / 2); let er = 0, eu = 0;
    for (let k = 0; k < 8; k++) { const p = [0, 1, 2].map(i => (k >> i & 1 ? bx.max[i] : bx.min[i]) - bc[i]); er = Math.max(er, Math.abs(p[0] * r[0] + p[1] * r[1] + p[2] * r[2])); eu = Math.max(eu, Math.abs(p[0] * u[0] + p[1] * u[1] + p[2] * u[2])); }
    const half = Math.max(er, eu) / (pad || 0.8);
    views.push(mk(name, label, d, bc, half, half, 1024, 1024, up));
  };
  crop("crop-head-front", "머리 앞", [0, 0, 1], boxes.head); crop("crop-head-left", "머리 왼쪽 옆", [1, 0, 0], boxes.head);
  crop("crop-head-right", "머리 오른쪽 옆", [-1, 0, 0], boxes.head); crop("crop-head-back", "머리 뒤", [0, 0, -1], boxes.head);
  crop("crop-boots-front", "장화 앞(살짝 위에서)", [0, 0.35, 1], boxes.boots, 0.72); crop("crop-boots-left", "장화 왼쪽 옆", [1, 0.1, 0], boxes.boots, 0.72);
  crop("crop-boots-right", "장화 오른쪽 옆", [-1, 0.1, 0], boxes.boots, 0.72); crop("crop-boots-back", "장화 뒤", [0, 0.1, -1], boxes.boots, 0.72);
  crop("crop-hand-left", "왼손(장갑) 앞", [0.35, 0.35, 1], boxes.handL, 0.7); crop("crop-hand-right", "오른손(장갑) 앞", [-0.35, 0.35, 1], boxes.handR, 0.7);
  crop("crop-hand-left-back", "왼손(장갑) 뒤", [0.35, 0.35, -1], boxes.handL, 0.7); crop("crop-hand-right-back", "오른손(장갑) 뒤", [-0.35, 0.35, -1], boxes.handR, 0.7);
  return views;
}

async function main() {
  const o = args(process.argv.slice(2), { glb: DEF_GLB, out: "/tmp/isle-soldier-views" });
  const out = path.resolve(o.out); fs.mkdirSync(path.join(out, "bake"), { recursive: true });
  const t0 = Date.now(), B = await openPage(LIB, !!o.verbose), { page } = B;
  try {
    const info = await page.evaluate(u => window.loadSoldier(u), B.url(o.glb));
    console.log(`모델: 삼각형 ${info.tris}, 점 ${info.verts}, 색 그림 ${info.texW}x${info.texH}, 상자 ${info.min.map(x => x.toFixed(3))} ~ ${info.max.map(x => x.toFixed(3))}`);
    const H = info.max[1] - info.min[1];
    const boxes = await page.evaluate(([y0, hb]) => ({
      head: window.regionBox(0), boots: window.regionBox(1, (x, y) => y < y0 + hb),
      handL: window.regionBox(2, null), handR: window.regionBox(2, null),
    }), [info.min[1], H * 0.2]);
    // 손은 왼쪽(+X)·오른쪽(-X) 따로
    const hb = boxes.handL, mid = 0;
    boxes.handL = { min: [Math.max(hb.min[0], mid), hb.min[1], hb.min[2]], max: hb.max };
    boxes.handR = { min: hb.min, max: [Math.min(hb.max[0], mid), hb.max[1], hb.max[2]] };
    // 한쪽 손 상자는 손 뼈 자리 주변으로 다시 좁힌다(양손 상자의 y·z 는 같으므로 x 만 손목~손끝)
    for (const [k, re] of [["handL", /^(mixamorig:?)?Left.*Hand/i], ["handR", /^(mixamorig:?)?Right.*Hand/i]]) {
      const bn = Object.keys(info.bones).find(n => re.test(n)); if (!bn) continue;
      const p = info.bones[bn], bx = boxes[k];
      if (k === "handL") bx.min[0] = Math.max(bx.min[0], p[0] - 0.06); else bx.max[0] = Math.min(bx.max[0], p[0] + 0.06);
    }
    const views = buildViews(info, boxes);
    const urls = {};
    for (const v of views) {
      const r = await page.evaluate(v => { const c = window.camOf(v); return { color: window.renderView(v, "color"), mask: window.renderView(v, "mask"), depth: window.renderView(v, "depth"), vm: c.matrixWorldInverse.toArray(), pm: c.projectionMatrix.toArray() }; }, v);
      v.viewMatrix = r.vm; v.projectionMatrix = r.pm; v.mask = "bake/mask-" + v.name + ".png"; v.depth = "bake/depth-" + v.name + ".png";
      fs.writeFileSync(path.join(out, v.file), b64(r.color)); fs.writeFileSync(path.join(out, v.mask), b64(r.mask)); fs.writeFileSync(path.join(out, v.depth), b64(r.depth));
      urls[v.name] = r.color; console.log("  " + v.file + "  (" + v.label + ")");
    }
    const four = ["front", "back", "left", "right"].map(n => urls[n]);
    fs.writeFileSync(path.join(out, "sheet.png"), b64(await page.evaluate(u => window.sheetOf(u, 1024, 1536), four)));
    fs.writeFileSync(path.join(out, "sheet-2048.png"), b64(await page.evaluate(u => window.sheetOf(u, 512, 768), four)));
    const meta = {
      about: "에잇섬 병사 정사영 그림의 카메라 값. tools/isle_soldier_bake.js 가 읽는다. 그림 이름(file)을 바꾸지 말 것.",
      glb: path.relative(ROOT, path.resolve(o.glb)), made: new Date().toISOString(), background: "#7f7f7f", fill: 0.88,
      model: { min: info.min, max: info.max, tris: info.tris, verts: info.verts, atlas: [info.texW, info.texH], facing: "+Z" },
      depth: "bake/depth-*.png: RGB 24비트 = (R*65536+G*256+B)/16777215 = 정규화 깊이(0 = near, 1 = far 또는 배경), 정사영이라 거리와 선형",
      matrices: "viewMatrix·projectionMatrix 는 three.js 의 열 우선(column-major) 16개 값. clip = P * V * 세계 좌표",
      sheet: { file: "sheet.png", order: ["front", "back", "left", "right"], cell: [1024, 1536] },
      views,
    };
    fs.writeFileSync(path.join(out, "views.json"), JSON.stringify(meta, null, 1));
    console.log(`끝: ${out} (그림 ${views.length}장 + sheet, ${((Date.now() - t0) / 1000).toFixed(0)}초)`);
  } finally { await B.close(); }
}
module.exports = { LIB, openPage, args, b64, ROOT, APP, DEF_GLB };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

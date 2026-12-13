// usage: node build.mjs <outfit.gltf> <outfitTex.png> <base.gltf> <skinTex.png> <mannequin.glb> <out.glb> [dropMeshRegex] [simplifyRatio]
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, weld, simplify, quantize, unpartition } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs'; import path from 'path'; import sharp from 'sharp';
const [outfitP, outfitTexP, baseP, skinTexP, mannP, outP, dropRe, ratioS, eyeTexP] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function readNoTex(p) {
  const json = JSON.parse(fs.readFileSync(p, 'utf8'));
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials || []) { const keep = { name: m.name }; Object.keys(m).forEach(k => delete m[k]); Object.assign(m, keep); }
  const resources = {};
  for (const b of json.buffers) resources[b.uri] = new Uint8Array(fs.readFileSync(path.join(path.dirname(p), decodeURIComponent(b.uri))));
  return io.readJSON({ json, resources });
}
const MAP = { root: 'root', pelvis: 'DEF-hips', spine_01: 'DEF-spine001', spine_02: 'DEF-spine002', spine_03: 'DEF-spine003', neck_01: 'DEF-neck', Head: 'DEF-head' };
for (const [s, S2] of [['l', 'L'], ['r', 'R']]) {
  Object.assign(MAP, { ['clavicle_' + s]: 'DEF-shoulder' + S2, ['upperarm_' + s]: 'DEF-upper_arm' + S2, ['lowerarm_' + s]: 'DEF-forearm' + S2, ['hand_' + s]: 'DEF-hand' + S2,
    ['thigh_' + s]: 'DEF-thigh' + S2, ['calf_' + s]: 'DEF-shin' + S2, ['foot_' + s]: 'DEF-foot' + S2, ['ball_' + s]: 'DEF-toe' + S2, ['ball_leaf_' + s]: 'DEF-toe' + S2 });
  for (const f of ['index', 'middle', 'pinky', 'ring']) { for (const i of [1, 2, 3]) MAP[`${f}_0${i}_${s}`] = `DEF-f_${f}0${i}${S2}`; MAP[`${f}_04_leaf_${s}`] = `DEF-f_${f}03${S2}`; }
  for (const i of [1, 2, 3]) MAP[`thumb_0${i}_${s}`] = `DEF-thumb0${i}${S2}`; MAP[`thumb_04_leaf_${s}`] = `DEF-thumb03${S2}`;
}
const outfit = await readNoTex(outfitP), base = await readNoTex(baseP);
const mann = await io.read(mannP);
// 뼈 위치 비교(묶인 자세)
const mj = {}; for (const j of mann.getRoot().listSkins()[0].listJoints()) mj[j.getName().replace(/\./g, '')] = j.getWorldTranslation();
let worst = 0, wn = '', miss = [];
for (const j of outfit.getRoot().listSkins()[0].listJoints()) { const t = MAP[j.getName()]; if (!t || !mj[t]) { miss.push(j.getName()); continue; } if (/leaf/.test(j.getName())) continue; const a = j.getWorldTranslation(), b = mj[t]; const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > worst) { worst = d; wn = j.getName() + ' ' + a.map(x => x.toFixed(3)) + ' vs ' + b.map(x => x.toFixed(3)); } }
console.log('bind joint max diff', worst.toFixed(4), wn, 'unmapped', miss.join(','));
// 뼈 이름을 마네킹 이름으로(끝 뼈는 x_ 접두)
for (const doc of [outfit, base]) for (const j of doc.getRoot().listSkins()[0].listJoints()) j.setName(/leaf/.test(j.getName()) ? 'leaf_' + j.getName() : (MAP[j.getName()] || j.getName()));
// 옷: 뺄 조각
if (dropRe) { const re = new RegExp(dropRe); for (const n of outfit.getRoot().listNodes()) if (n.getMesh() && re.test(n.getName())) { console.log('drop', n.getName()); n.dispose(); } }
// 몸: 머리만(Head·neck 뼈에 가중치 > 0.5 인 점으로 된 삼각형)
for (const n of base.getRoot().listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const skin = n.getSkin(); const jn = skin.listJoints().map(j => j.getName());
  console.log('base mesh', n.getName(), mesh.listPrimitives().map(p => p.getMaterial()?.getName() + ':' + p.getAttribute('POSITION').getCount()).join(' '));
  for (const prim of mesh.listPrimitives()) { const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), P = prim.getAttribute('POSITION'), idx = prim.getIndices(); const n = P.getCount(); const headW = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = J.getElement(i, []), w = W.getElement(i, []); let s = 0, tot = 0; for (let k = 0; k < 4; k++) { tot += w[k]; if (/DEF-head|DEF-neck/.test(jn[j[k]])) s += w[k]; } headW[i] = tot ? s / tot : 0; }
    const src = idx.getArray(), out = []; for (let i = 0; i < src.length; i += 3) { if ((headW[src[i]] + headW[src[i + 1]] + headW[src[i + 2]]) / 3 > 0.5) out.push(src[i], src[i + 1], src[i + 2]); }
    console.log('  head tris', out.length / 3, 'of', src.length / 3);
    if (!out.length) prim.dispose(); else idx.setArray(new Uint32Array(out)); } }
// 옷 안 살(팔 조각의 MI_Regular_Male)은 남김. 안 쓰는 속성 지움
for (const doc of [outfit, base]) for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of ['TEXCOORD_1', 'TEXCOORD_2', 'COLOR_0', 'COLOR_1', 'TANGENT']) if (p.getAttribute(s)) p.setAttribute(s, null);
const doc = outfit; mergeDocuments(doc, base);
const root = doc.getRoot(); const sc = root.listScenes(); for (const n of sc[1].listChildren()) { sc[1].removeChild(n); sc[0].addChild(n); } sc[1].dispose();
// 재질·그림
const buf = root.listBuffers()[0]; for (const a of root.listAccessors()) a.setBuffer(buf); root.listBuffers().slice(1).forEach(b => b.dispose());
const tex = async (p, size, name, q = 82, a = 1, b = 0) => doc.createTexture(name).setMimeType('image/jpeg').setImage(new Uint8Array(await sharp(p).resize(size, size).removeAlpha().linear(a, b).jpeg({ quality: q, mozjpeg: true }).toBuffer()));
// 옷 그림: 밝히고, 풀빛 천을 올리브(전투복 색)로 — 초록이 센 점만 빨강을 올리고 채도를 낮춤
const oliveTex = async (p, size) => { const { data, info } = await sharp(p).resize(size, size).removeAlpha().linear(1.45, 22).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) { const r = data[i], g = data[i + 1], b = data[i + 2]; if (g > r * 1.08 && g > b * 1.08) { const k = Math.min(1, (g - Math.max(r, b)) / 40); const nr = r + (g * 0.86 - r) * k, nb = b + (g * 0.52 - b) * k * 0.6, l = (nr + g + nb) / 3; data[i] = nr + (l - nr) * 0.25; data[i + 1] = g + (l - g) * 0.25 * k; data[i + 2] = nb + (l - nb) * 0.1; } }
  return doc.createTexture('outfit').setMimeType('image/jpeg').setImage(new Uint8Array(await sharp(data, { raw: info }).jpeg({ quality: 82, mozjpeg: true }).toBuffer())); };
const tOut = await oliveTex(outfitTexP, 1024), tSkin = await tex(skinTexP, 512, 'skin', 82, 1.12, 6);
const tEye = eyeTexP ? await tex(eyeTexP, 128, 'eye', 85) : null;
const byName = {};
for (const m of root.listMaterials()) { const n = m.getName(); let keep = byName[n];
  if (!keep) { keep = byName[n] = m; m.setRoughnessFactor(0.9).setMetallicFactor(0);
    if (/Regular_Male|Superhero_Male/i.test(n)) { m.setBaseColorTexture(tSkin).setName('skin'); if (byName.skin) { for (const pr of m.listParents()) if (pr.propertyType === 'Primitive') pr.setMaterial(byName.skin); } else byName.skin = m; }
    else if (/Eye/i.test(n)) (tEye ? m.setBaseColorTexture(tEye) : m.setBaseColorFactor([0.12, 0.09, 0.07, 1])).setRoughnessFactor(0.4).setName('eye');
    else if (/Hair|Brow/i.test(n)) m.setBaseColorFactor([0.16, 0.11, 0.08, 1]).setName('hair');
    else m.setBaseColorTexture(tOut).setName('outfit'); } }
console.log('materials', root.listMaterials().map(m => m.getName()).join(','));
for (const n of root.listNodes()) if (n.getMesh()) for (const pr of n.getMesh().listPrimitives()) { const P = pr.getAttribute('POSITION'), ix = pr.getIndices().getArray(); const mn=[9,9,9], mx=[-9,-9,-9]; for (const i of ix) { const e = P.getElement(i, []); for (let k=0;k<3;k++){ mn[k]=Math.min(mn[k],e[k]); mx[k]=Math.max(mx[k],e[k]); } } console.log(' bbox', n.getName(), pr.getMaterial().getName(), mn.map(x=>x.toFixed(3)).join(' '), '..', mx.map(x=>x.toFixed(3)).join(' ')); }
const ratio = +(ratioS || 1);
await doc.transform(dedup(), unpartition(), weld(), ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 })] : []), prune({ keepAttributes: false }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
for (const n of root.listNodes()) if (n.getMesh()) console.log(' out', n.getName(), n.getMesh().listPrimitives().map(p => p.getMaterial().getName() + ':' + p.getAttribute('POSITION').getCount() + 'v/' + p.getIndices().getCount() / 3 + 't').join(' '));
const glb = await io.writeBinary(doc); fs.writeFileSync(outP, glb); console.log('wrote', outP, glb.length);

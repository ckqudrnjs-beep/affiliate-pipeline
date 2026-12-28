// shop.glb 의 소품을 가볍게(삼각형 줄이기). node slim.mjs in.glb out.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dequantize, weld, simplifyPrimitive, quantize, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [,, IN, OUT] = process.argv;
const RATIO = { wooden_display_shelves_01: .55, drawer_cabinet: .45, rubber_duck_toy: .34, carved_wooden_elephant: .3, baseball_01: .22, wall_clock: .22, Ukulele_01: .3, sungka_board: .16, wicker_basket_01: .3, wooden_crate_01: .3, cardboard_box_01: .3, vintage_flashlight: .3, modern_ceiling_lamp_01: .3 };
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(IN);
await doc.transform(dequantize(), weld());
const tri = m => m.listPrimitives().reduce((s, p) => s + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
const before = {}; for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (m) before[n.getName()] = (before[n.getName()] || 0) + tri(m); }
for (const [name, ratio] of Object.entries(RATIO)) {
  const ms = new Set(); const walk = n => { if (n.getMesh()) ms.add(n.getMesh()); n.listChildren().forEach(walk); };
  doc.getRoot().listNodes().filter(n => n.getName() === name).forEach(walk);
  if (!ms.size) { console.log('없음', name); continue; }
  for (const m of ms) for (const p of m.listPrimitives()) { if (/glass/i.test(p.getMaterial()?.getName() || '')) continue; simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error: /shelves|cabinet/.test(name) ? 0.012 : 0.03, lockBorder: false }); }
}
await doc.transform(prune({ keepAttributes: true }));
await doc.transform(quantize({ pattern: /^(NORMAL|TEXCOORD_0)$/, quantizeNormal: 8, quantizeTexcoord: 16 })); // 자리(POSITION)는 그대로 둠: 게임이 모델 노드의 배율을 다시 정하기 때문
const after = {}; for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (m) after[n.getName()] = (after[n.getName()] || 0) + tri(m); }
let a = 0, b = 0; for (const k of Object.keys(before)) { a += before[k]; b += after[k]; console.log(k.padEnd(28), before[k], '->', after[k]); } console.log('합', a, '->', b);
doc.createExtension(KHRMeshQuantization).setRequired(true);
await io.write(OUT, doc);

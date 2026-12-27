// 에잇섬 꾸미기·총 목록 → playground/games/eightsome/items.json (관리자 /admin 지급 목록). 꾸미기나 코인 총을 더하면 다시 돌린다: node tools/isle_items.mjs [--check]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), D = R + "/playground/static/duel-app/", F = R + "/playground/games/eightsome/items.json";
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.document = { readyState: "complete", getElementById: () => null }; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
for (const f of ["island-town.js", "island-arena.js", "island-sim.js", "island-prog.js"]) (0, eval)(fs.readFileSync(D + f, "utf8"));
const P = globalThis.ISLE_PROG, W = globalThis.ISLE_SIM.WEAPONS, items = [];
for (const w of Object.keys(P.GUN_COIN)) items.push({ k: "gun", kn: "총 (시작 무기로 고를 권리)", id: w, name: `${W[w].name} (코인 ${P.GUN_COIN[w]})`, icon: "" });
for (const [s, t] of P.SLOTS) for (const i of P.ITEMS) if (i.slot === s) items.push({ k: "skin", kn: t, slot: s, id: i.id, name: `${i.name} (${i.coin ? "코인 " + i.coin : "Lv " + i.lv})`, icon: "" });
const out = JSON.stringify({ note: "tools/isle_items.mjs 가 만든다(손으로 고치지 않기). own 키 g:eightsome:gun:<id> · g:eightsome:skin:<id>", src: ["static/duel-app/island-prog.js"], items }, null, 1) + "\n";
if (process.argv.includes("--check")) { const ok = fs.existsSync(F) && fs.readFileSync(F, "utf8") === out; console.log(ok ? "같음" : "다름: node tools/isle_items.mjs 를 돌리세요"); process.exit(ok ? 0 : 1); }
fs.writeFileSync(F, out); console.log(items.length); process.exit(0);

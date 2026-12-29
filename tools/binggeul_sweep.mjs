// 「빙글 탑」 밸런스 재기: 봇 여러 종류를 씨앗 48개씩 나란히 돌려 평균 단계와 비율, 완주 수를 낸다(네 갈래로 나눠 1분 안팎).
// node tools/binggeul_sweep.mjs '{"wait":0.1}' noRot,mash,spin,clack,casual,mid,pro,pro@2c,pro@3c [씨앗 수]
// 첫 칸 = 바꿔 볼 TUNE 값(없으면 '{}'). 이름@2 = 두 칸부터 터뜨림, @3 = 세 칸만, 끝의 c = 꿀 도둑이 있어도 안 서두름.
// 기준(2026-12-28): noRot 은 mid 의 50%, mash·spin·clack 은 mid 의 60% 이하. 씨앗 16개로는 경계를 못 가린다(48개 이상).
import { Worker, isMainThread, parentPort, workerData as w } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { run } from './binggeul_bot.mjs'; import { TUNE } from '../playground/static/binggeul-app/sim.js';
if (!isMainThread) { Object.assign(TUNE, w.ov); parentPort.postMessage(w.seeds.map(s => run(w.m, s, 1500, w.x).stage)); } else {
  const [ov = '{}', modes = 'noRot,mash,spin,clack,casual,mid,pro', n = 48] = process.argv.slice(2), NEED = { 2: [0, 1e9, 5, 2], 3: [0, 1e9, 1e9, 2] }, jobs = [], res = {}, avg = a => a.reduce((p, q) => p + q, 0) / a.length;
  for (const name of modes.split(',')) { const [m, q] = name.split('@'); res[name] = []; const S = Array.from({ length: +n }, (_, i) => 20270101 + i * 11); for (let i = 0; i < S.length; i += 6) jobs.push({ name, d: { m, ov: JSON.parse(ov), x: q ? { need: NEED[q[0]], lv: +q[0], calm: q[1] === 'c' } : {}, seeds: S.slice(i, i + 6) } }); }
  const lane = () => new Promise(done => { const next = () => { const j = jobs.shift(); if (!j) return done(); const k = new Worker(fileURLToPath(import.meta.url), { workerData: j.d }); k.on('message', r => res[j.name].push(...r)); k.on('error', e => { throw e; }); k.on('exit', next); }; next(); });
  await Promise.all([1, 2, 3, 4].map(lane)); console.log('바꾼 값', ov, '· 씨앗', n);
  for (const k in res) { const a = avg(res[k]), of = b => (res[b] ? ` · ${b} 의 ${Math.round(a / avg(res[b]) * 100)}%` : ''); console.log(' ', k.padEnd(9), a.toFixed(1) + of('mid') + of('pro'), '· 완주', res[k].filter(x => x > 30).length + '/' + res[k].length); }
}

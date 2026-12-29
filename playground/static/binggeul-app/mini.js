/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 옆에서 같이 돌아가는 1위(또는 내 최고) 판: 위에서 본 작은 탑. 세 층의 동물 색, 길 위 말랑이, 합동이 터지는 줄이 내 판과 같은 시각으로 움직인다.
// 내 탑 위에 겹쳐 그리면 내 줄과 헷갈려서 작은 그림으로 뺐다. 판에는 영향이 없다(그림만).
import { TIERS, SLOTS, slotR, slotA, walkR, START_A } from './geo.js';
import { weakOf, beamHalf, MOB } from './sim.js';

const S = 96, K = 44 / walkR(0), hex = n => '#' + n.toString(16).padStart(6, '0');
const DECK = ['#a5774a', '#bd8d59', '#d3a670'], TAU = Math.PI * 2;
export function makeMini(cv, KINDS, milk = 0xe8cd98) {
  const c = cv.getContext('2d'); let dpr = 0, fl = 0, fa = 0, fw = 0, fc = '#fff';
  const disc = (r, fill, line) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = 1; c.strokeStyle = line; c.stroke(); } };
  const dot = (a, r, s, fill, line) => { c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, TAU); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = 1.2; c.strokeStyle = line; c.stroke(); } };
  return {
    hit: e => { fl = 1; fa = e.A; fw = beamHalf(e.n, e.lv); fc = hex(KINDS[e.color].light); },
    draw: (G, dt) => {
      const want = Math.min(2, devicePixelRatio || 1); if (want !== dpr) { dpr = want; cv.width = cv.height = S * dpr; }
      c.setTransform(dpr, 0, 0, dpr, S / 2 * dpr, S / 2 * dpr); c.clearRect(-S / 2, -S / 2, S, S);
      disc(47, '#e9d3a6'); disc(47, 'rgba(0,0,0,0)', 'rgba(74,42,16,.35)');
      for (let k = 0; k < TIERS.length; k++) { disc((TIERS[k].r + 0.05) * K, DECK[k], 'rgba(58,32,12,.55)'); if (k < 2) disc((walkR(k + 1) + 0.7) * K, '#e9d3a6'); }
      for (const z of G.M.zones) { const a = START_A + (z[3] + 0.5) * TAU / SLOTS; c.beginPath(); c.arc(0, 0, walkR(z[2]) * K, a - z[4], a + z[4]); c.lineWidth = 5; c.strokeStyle = G.M.hide ? '#6d9440' : '#f2a614'; c.stroke(); }
      if (fl > 0) { c.globalAlpha = Math.min(1, fl * 1.3); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 47, fa - fw, fa + fw); c.closePath(); c.fillStyle = fc; c.fill(); c.globalAlpha = 1; fl = Math.max(0, fl - dt * 1.9); }
      for (const m of G.mobs) { if (m.dead || m.out) continue; const w = weakOf(G, m); dot(m.a, Math.sqrt(m.x * m.x + m.z * m.z) * K, MOB[m.type].boss ? 4 : m.carry ? 2.6 : 1.9, m.carry ? '#ffc52e' : w ? hex(KINDS[w].color) : hex(milk), 'rgba(58,32,12,.6)'); }
      for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) { const u = G.slots[k][j], a = slotA(j, G.rotVis[k]), r = slotR(k) * K; if (u) dot(a, r, 3.7 + u.lv * 0.35, hex(KINDS[u.c].color), '#fff6e2'); else dot(a, r, 1.5, 'rgba(58,32,12,.35)'); }
      disc(4.2, '#f6b21b', '#7a4a25');
      c.beginPath(); c.moveTo(Math.cos(START_A) * 45, Math.sin(START_A) * 45); c.lineTo(Math.cos(START_A) * 48, Math.sin(START_A) * 48); c.lineWidth = 3; c.strokeStyle = 'rgba(74,42,16,.6)'; c.stroke();
    },
  };
}

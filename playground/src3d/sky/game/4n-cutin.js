// 컷인 창: 보스급이 처음 싸움에 들어올 때·화날 때, 내 궁극기 (2026-12-06)
// G.ci = { who: 'boss'|'hero', m, title, sub, col, t, dur } — 보여 주는 동안 hitstop 으로 싸움을 잠깐 멈춘다
function cutIn(o) { G.ci = Object.assign({ t: 0, dur: 1.2 }, o); if (o.freeze) G.hitstop = Math.max(G.hitstop, o.freeze); }
function cutInTick(dt) {
  if (G.ci && G.ci.who === 'bi') biTick(dt); /* 장 보스 등장 장면: 멈춤 중에도 포효·카메라(4zo-look.js) */
  if (G.ci && (G.ci.t += dt) > G.ci.dur) { if (G.ci.who === 'bi') biEnd(G.ci); G.ci = null; }
  if (G.ci) return;
  if (G.t - TOSS.t < .9) return; // 섬 밖으로 날려 보내는 장면을 등장 띠가 덮지 않게 잠깐 미룸
  for (const m of G.mobs) if ((m.D.boss || m.D.mini) && !m.dead && m.st !== 'idle' && !m.introd) { m.introd = 1;
    if (biTry(m)) { G.shake = Math.max(G.shake, 10); G.flash = Math.max(G.flash, .12); sfx('slam'); return; } /* 장 보스 첫 등장: 얼굴·대사 카드(4zo-look.js) */
    cutIn({ who: 'boss', m, title: m.D.n, sub: m.D.boss ? '큰 적이 나타났어요!' : '강한 적이 나타났어요', col: m.D.boss ? '#ff6a4a' : '#c06aff', dur: m.D.boss ? 1.7 : 1.15, freeze: m.D.boss ? 1.3 : .7 });
    G.shake = Math.max(G.shake, m.D.boss ? 12 : 6); G.flash = Math.max(G.flash, .15); sfx('slam'); return; }
  if (G.cut && G.cut.boss && !G.cut.ult) { const m = G.mobs.find(m => (m.D.boss || m.D.mini) && !m.dead && m.st !== 'idle');
    if (m) { cutIn({ who: 'boss', m, title: m.D.n, sub: G.cut.s, col: /^#[0-9a-f]{6}$/i.test(G.cut.c) ? G.cut.c : '#ff6a4a', dur: 1.25, freeze: .55 }); G.cut = null; } }
}

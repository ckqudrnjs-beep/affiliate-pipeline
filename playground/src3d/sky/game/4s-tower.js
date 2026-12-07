// 끝없는 바람탑(BK 12/6 '영구적으로 반영되는 것들로 … 유저 총 게임시간을 늘려줘'): 엔딩 뒤, 층마다 세지는 싸움터 + 이번 주 순위.
// 한 층 = 떠도는 섬(4~7장 땅) 한 곳의 싸움터 섬에서 물결 3번. 5층마다 둥지지기가 이끌고, 10층마다 장 보스. 다 쓰러뜨리면 빛 기둥 → 다음 층.
// 쓰러지면 그 판은 끝(골드는 안 잃음). 기록: P.flags.tw = { wk: 이번 주(KST 월요일), best, at }, P.flags.twMax(모든 주 최고). 서버 순위는 skysave → sky_rank.tw
const TW_WAVES = 3, TW_LV0 = 30;
function twWk(t) { const d = new Date((t || Date.now()) + 9 * 36e5), k = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - k * 864e5).toISOString().slice(0, 10); }
const twOn = () => !!(G && G.Wd.ch === 8 && G.P.roam && G.P.roam.tw);
function twWeek(P) { const T = P.flags.tw; return T && T.wk === twWk() ? T : { wk: twWk(), best: 0, at: 0 }; }
// 시작할 수 있는 층: 1층, 또는 지금까지 최고 층의 절반(5의 배수 다음 층)
function twStarts(P) { const m = P.flags.twMax || 0, c = Math.floor(m / 2 / 5) * 5; return c >= 5 ? [1, c + 1] : [1]; }
function twStart(f) { const P = G.P; if (!endDone(P) || !twStarts(P).includes(f)) return; twGo(f, G.Wd.ch === 8 ? (P.roam && P.roam.from) || 7 : G.Wd.ch); }
function twGo(f, from) { const P = G.P, src = 4 + Math.floor(Math.random() * 4);
  P.roam = { src, seed: (Math.random() * 1e9) | 0, lv: TW_LV0 + f, boss: 1, from, tw: f }; roamSetup(P.roam); goChapter(8); }
// 싸움터: 마을에서 가장 가까운 싸움 섬 가운데
function twArena() { const Wd = G.Wd, T = Wd.islands[Wd.town]; let bk = Wd.fi[0], bd = 1e9;
  for (const k of Wd.fi) { const s = Wd.islands[k], d = hyp(s.cx - T.cx, s.cy - T.cy); if (d < bd) { bd = d; bk = k; } }
  const s = Wd.islands[bk]; let x = s.cx, y = s.cy; for (let i = 0; i < 40 && !walk(Wd, x, y); i++) { x = s.cx + rnd(-2, 2); y = s.cy + rnd(-2, 2); } return { x, y, k: bk }; }
function twSpawn() { const P = G.P, R = P.roam, A = twArena(); G.tw = { w: 0, pk: null, wait: 2.5, gate: null, A, fx: 0 };
  P.x = A.x; P.y = A.y + 2; for (let i = 0; i < 30 && !walk(G.Wd, P.x, P.y); i++) { P.x = A.x + rnd(-1.5, 1.5); P.y = A.y + rnd(-1.5, 1.5); } G.cam = [P.x, P.y];
  setTimeout(() => { if (dgOn()) say(`어둠 굴 ${R.tw}층 · 적을 모두 쓰러뜨리면 다음 층으로 가는 보랏빛 기둥이 생겨요`, '#c9a8ff'); else if (twOn()) say(`바람탑 ${R.tw}층 · 물결 ${TW_WAVES}번을 버티면 위로 가는 빛 기둥이 생겨요`, '#9fe4ff'); }, 900); }
function twWave() { const P = G.P, R = P.roam, f = R.tw, M = CHX[R.src].m, A = G.tw.A, w = ++G.tw.w, last = w === TW_WAVES, L = TW_LV0 + f;
  let pk; const a = Math.random() * TAU, x = A.x + Math.cos(a) * 2.5, y = A.y + Math.sin(a) * 2.5, px = walk(G.Wd, x, y) ? x : A.x, py = walk(G.Wd, x, y) ? y : A.y;
  if (R.dg) pk = Object.assign(dgWave(f, w, last, M), { isl: A.k, x: px, y: py });
  else if (last && f % 10 === 0) pk = { isl: A.k, x: px, y: py, lv: [L + 2, L + 2], kinds: [M.boss], n: 1, boss: 1, nest: 1 };
  else { const n = Math.min(9, 4 + Math.floor(f / 4) + (w - 1)), kinds = pick([[M.a, M.b], [M.c, M.a], [M.d, M.b], [M.a, M.d]]);
    pk = { isl: A.k, x: px, y: py, lv: [L, L + 1], kinds, n, elite: last || Math.random() < .2 + f * .02 ? ri(1, ELITE.length) : 0 }; if (last && f % 5 === 0) pk.lead = M.k; }
  if (!R.dg) twModPack(pk, last); pk.tw = 1; pk.chd = 1; G.packs.push(pk); spawnPack(pk); G.tw.pk = pk;
  const k = 1 + f * .045, kd = 1 + f * .028; for (const m of pk.mobs) { if (R.dg) dgScale(m, f); else { m.hp = m.mhp = Math.round(m.mhp * k * (m.D.chboss ? 1.4 : 1)); m.dmg = m.dmg.map(v => v * kd); twModMob(m); } m.st = 'chase'; m.tw = 1; m.hx = A.x; m.hy = A.y; }
  if (R.dg) { const L2 = last && f === DG_FL && pk.mobs.find(m => m.t === M.k); if (L2) { L2.hp = L2.mhp = Math.round(L2.mhp * 2.5); L2.gk = 1.35; L2.dgBoss = 1; } G.cut = L2 ? { s: `굴지기 ${L2.D.n}`, c: '#c9a8ff', t: 0, boss: 1 } : { s: `어둠 굴 ${f}층 · 물결 ${w}/${TW_WAVES}`, c: '#c9a8ff', t: 0, boss: 0 }; return; }
  G.cut = { s: last && f % 10 === 0 ? `${f}층 · 탑지기 ${M.boss && MOBDEF[M.boss] ? MOBDEF[M.boss].n : ''}` : `${f}층 · 물결 ${w}/${TW_WAVES}`, c: '#9fe4ff', t: 0, boss: last && f % 10 === 0 ? 1 : 0 }; }
function twTick(dt) { if (!twOn() || !G.tw) { if (twOn() && !G.tw) twSpawn(); return; } const T = G.tw, P = G.P;
  if (T.gate) { if ((T.fx -= dt) <= 0) { T.fx = .45; G.fx.push({ k: 'ring', x: T.gate.x, y: T.gate.y, r: 1.1, t: 0, life: .9, c: P.roam.dg ? '#c9a8ff' : '#9fe4ff' }); }
    if (!P.dead && hyp(P.x - T.gate.x, P.y - T.gate.y) < .9) { T.gate = null; sfx('lvl'); if (P.roam.dg) { dgGrab(); if (P.roam.tw >= DG_FL) dgOut(); else dgGo(P.roam.tw + 1, P.roam.dg, P.roam.from, P.roam.cu, P.roam.dd, P.roam.wk); } else twGo(P.roam.tw + 1, P.roam.from); } return; }
  if (T.pk && T.pk.mobs.some(m => !m.dead)) return;
  if (T.pk) { const i = G.packs.indexOf(T.pk); if (i >= 0) G.packs.splice(i, 1); T.pk = null; if (T.w >= TW_WAVES) return twClear(); T.wait = 1.6; }
  if ((T.wait -= dt) <= 0) twWave(); }
function twClear() { const P = G.P, R = P.roam, f = R.tw, Tm = dT(), A = G.tw.A, lv = TW_LV0 + f + Tm.ilv;
  const put = it => { const q = { x: A.x + rnd(-1, 1), y: A.y + rnd(-1, 1), t: 0 }; if (it.gold) q.gold = it.gold; else q.it = it; G.drops.push(q); };
  if (R.dg) { dgClear(f, put); G.tw.gate = { x: A.x, y: A.y }; G.shake = Math.max(G.shake || 0, 6); G.flash = .2; sfx('lvl'); save(); return; }
  put({ gold: Math.round((60 + f * 25) * Tm.gold) }); const n = 1 + (f % 5 === 0 ? 2 : 0) + (f % 10 === 0 ? 1 : 0); for (let i = 0; i < n; i++) put(rollDrop(Math.min(99, lv), P.find + 100 + f * 4 + Tm.find, P.cls));
  if (f % 5 === 0) { put(goods('bhone')); put(goods('bglue')); for (let i = 0; i < (twHas('shard') ? 2 : 1); i++) giveShard({ c: pick(Object.keys(SHARD)), q: Math.min(5, 2 + Math.floor(f / 10)) }); } twPrize(f, Math.min(99, lv), put);
  const W = twWeek(P); if (f > W.best) { W.best = f; W.at = Date.now(); } P.flags.tw = W; const was = P.flags.twMax || 0; P.flags.twMax = Math.max(was, f); wingCheck(P);
  G.tw.gate = { x: A.x, y: A.y }; G.shake = Math.max(G.shake || 0, 6); G.flash = .25; sfx('lvl');
  say(`${f}층을 깼어요!${f > was ? ' 새 최고 기록' : ''} 빛 기둥에 들어가면 ${f + 1}층 · 그만두려면 바람개비 표지에서 돌아가요`, '#ffd166'); save(); }
// 쓰러지면 그 판은 끝: 왔던 장으로 돌아간다(골드는 안 잃음)
function twDead() { if (!twOn()) return false; const P = G.P, f = P.roam.tw, from = P.roam.from || 7; P.dead = 0; P.hp = P.mhp; P.roam.tw = 0;
  if (P.roam.dg) { P.roam.dg = 0; goChapter(from); say(`어둠 굴 ${f}층에서 쓰러졌어요. 장비를 손보고 다시 들어가 보세요`, '#ff9a8a'); return true; }
  goChapter(from); say(`바람탑 ${f}층에서 쓰러졌어요. 이번 주 최고 ${twWeek(G.P).best}층 · 다시 오르려면 바람개비 표지에서`, '#ff9a8a'); return true; }
function twGoals(goals) { if (!G.tw) return; if (G.tw.gate) goals.push([G.tw.gate.x, G.tw.gate.y]); else if (!G.tw.pk) goals.push([G.tw.A.x, G.tw.A.y]);
  else { const L = G.tw.pk.mobs.filter(m => !m.dead); if (L.length && L.length <= 2) for (const m of L) goals.push([m.x, m.y]); } } // 남은 적이 1~2마리면 화살표로 가리킨다(평가 12/6)
function twTrack() { if (!twOn() || !G.tw) return null; const T = G.tw, n = T.pk ? T.pk.mobs.filter(m => !m.dead).length : 0;
  if (G.P.roam.dg) return [G.P.roam.wk ? `이번 주 굴 깊이 ${G.P.roam.dd || 1} · ${G.P.roam.tw}/${DG_FL}층 · Lv ${G.P.roam.dg}` : `어둠 굴 깊이 ${G.P.roam.dd || 1} · ${G.P.roam.tw}/${DG_FL}층 · Lv ${G.P.roam.dg}`, (G.P.roam.wk ? wkTag() : '') + (T.gate ? (G.P.roam.tw >= DG_FL ? '보랏빛 기둥에 들어가면 밖으로' : '보랏빛 기둥에 들어가면 다음 층') : T.pk ? `물결 ${T.w}/${TW_WAVES} · 남은 적 ${n}` : '다음 물결이 와요')]; /* r16 이번 주 규칙을 늘 보이게 */
  return [`끝없는 바람탑 ${G.P.roam.tw}층`, T.gate ? '빛 기둥에 들어가면 다음 층' : T.pk ? `물결 ${T.w}/${TW_WAVES} · 남은 적 ${n}` : '다음 물결이 와요']; }
function twKill(m) { if (m.D.chboss) { G.shake = 12; G.flash = .3; } }
// 바람개비 표지 창: 탑 들어가기
function twHtml() { const P = G.P; if (!endDone(P)) return ''; const W = twWeek(P), st = twStarts(P);
  let h = `<h4 style="margin:10px 0 4px">끝없는 바람탑</h4><p class="m" style="font-size:11.5px;margin:0 0 4px">층마다 적이 세져요. 물결 3번을 버티면 다음 층, 5층마다 둥지지기, 10층마다 탑지기 보스. 쓰러지면 그 판은 끝(골드는 안 잃어요).<br>이번 주 최고 <b style="color:#ffd166">${W.best}층</b> · 지금까지 최고 ${P.flags.twMax || 0}층 · 순위는 매주 월요일에 새로 시작해요</p>` + twModHtml();
  h += st.map(f => `<div class="sk-row"><div class="f"><b>${f}층부터 오르기</b>${f > 1 ? '<br><small>최고 기록의 절반에서 시작</small>' : ''}</div><button class="sk-b g" data-a="twgo" data-i="${f}">오르기</button></div>`).join('');
  return h; }

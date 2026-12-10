// 3단계(12/6 '8점까지'): 새김돌과 새김 말씀 + 자동 팔기.
// 보통·손본 장비에 가끔 홈(1~3개)이 나 있어요. 새김돌을 차례로 넣으면 돌마다 작은 힘이 붙고,
// 정해진 순서로 홈을 다 채우면 「새김 말씀」이 되어 큰 힘이 붙어요. 넣은 돌은 뺄 수 없어요(장비를 분해하면 사라져요).
const RUNE = { sky: ['하늘', '#7fd1ff', '~', { wreg: 10, wind: 4 }], fire: ['불', '#ff8a4a', '▲', { dmgp: 6 }], leaf: ['잎', '#8ad86a', '♣', { hp: 15 }], iron: ['쇠', '#c8c0b0', '■', { ac: 5 }], star: ['별', '#ffe27a', '★', { crit: 3 }], storm: ['폭풍', '#c9a8ff', '✦', { dmgp: 8, aspd: 6, crit: 2 }], deep: ['깊은 굴', '#a05ad8', '◆', { dmgp: 4, res: 4, lifek: 2 }], spire: ['탑', '#7fd1ff', '▲', { aspd: 5, move: 4, windk: 2 }] }; // 탑: 바람탑 5층마다만 // 깊은 굴: 어둠 굴 깊이 3부터만(RUNE_W에 없어요)
const RUNE_W = { fire: 25, sky: 25, leaf: 25, iron: 18, star: 6.6, storm: .4 }; // 폭풍은 아주 드물어요(새김돌 250개에 1개꼴)
for (const k in RUNE) GOODS['rn_' + k] = { n: `${RUNE[k][0]} 새김돌`, ic: 'look', d: `홈이 있는 장비에 넣어요 · ${Object.entries(RUNE[k][3]).map(([a, v]) => afxText(a, v, 'warden')).join(', ')}`, price: 40, rune: k };
// 새김 말씀: 순서대로 홈을 다 채우면(홈 수 = 돌 수). w: 붙는 부위(W 무기·보조, A 방어구, J 장신구)
const RWORD = [
  { id: 'tempest', n: '폭풍 말씀', seq: ['storm', 'fire', 'star'], w: 'W', lv: 30, fx: { dmgp: 45, aspd: 25, crit: 10, wind: 20 } },
  { id: 'blaze', n: '불꽃 말씀', seq: ['fire', 'fire', 'star'], w: 'W', lv: 15, fx: { dmgp: 28, crit: 6, aspd: 10 } },
  { id: 'gale', n: '별바람 말씀', seq: ['star', 'sky', 'fire'], w: 'W', lv: 25, fx: { aspd: 20, crit: 8, wind: 15 } },
  { id: 'forge', n: '쇠불 말씀', seq: ['fire', 'iron'], w: 'W', lv: 6, fx: { dmgp: 15, thorn: 10, kb: 30 } },
  { id: 'rock', n: '바위 말씀', seq: ['iron', 'leaf', 'iron'], w: 'A', lv: 15, fx: { ac: 20, hp: 60, blk: 6 } },
  { id: 'cloud', n: '구름 말씀', seq: ['sky', 'star'], w: 'A', lv: 6, fx: { move: 15, wreg: 30 } },
  { id: 'sprout', n: '새싹 말씀', seq: ['leaf', 'sky'], w: 'J', lv: 6, fx: { hp: 40, lifek: 3 } },
  { id: 'luck', n: '행운 말씀', seq: ['star', 'leaf', 'star'], w: 'J', lv: 15, fx: { find: 40, crit: 4 } },
  { id: 'abyss', n: '굴 말씀', seq: ['deep', 'fire', 'deep'], w: 'W', lv: 20, fx: { dmgp: 35, lifek: 4, crit: 6, res: 10 } },
  { id: 'shade', n: '그림자 말씀', seq: ['deep', 'iron'], w: 'A', lv: 10, fx: { ac: 25, res: 20, thorn: 15 } },
  { id: 'whisper', n: '속삭임 말씀', seq: ['deep', 'star'], w: 'J', lv: 10, fx: { find: 30, crit: 5, lifek: 2 } },
  { id: 'zenith', n: '꼭대기 말씀', seq: ['spire', 'sky', 'spire'], w: 'W', lv: 25, fx: { aspd: 20, dmgp: 25, windk: 4 } },
  { id: 'updraft', n: '오름바람 말씀', seq: ['spire', 'leaf'], w: 'A', lv: 12, fx: { move: 15, hp: 50, res: 10 } }];
const RW_SLOT = s => s === 'weapon' || s === 'off' ? 'W' : s === 'ring' || s === 'amulet' || s === 'ear' ? 'J' : 'A';
// 드롭 때 홈 내기(보통·손본, 18%)
function runeHoles(it) { if (!it || it.g || it.u || it.set || it.r > 1 || Math.random() > .18) return it; const s = BASE[it.b].s, mx = s === 'weapon' || s === 'armor' || s === 'off' ? 3 : s === 'sail' ? 1 : 2; it.so = Array(ri(1, mx)).fill(null); return it; }
function runeWord(it) { if (!it.so || it.so.some(r => !r)) return null; const w = RW_SLOT(BASE[it.b].s); const R = RWORD.find(R => R.w === w && R.seq.length === it.so.length && R.seq.every((r, i) => r === it.so[i])); return R && (it.ilv || 1) >= R.lv ? R : null; }
// 순서는 맞는데 장비 레벨이 모자란 말씀(깨어나지 않음)
function runeSleep(it) { if (!it.so || it.so.some(r => !r)) return null; const w = RW_SLOT(BASE[it.b].s); return RWORD.find(R => R.w === w && R.seq.length === it.so.length && R.seq.every((r, i) => r === it.so[i]) && (it.ilv || 1) < R.lv) || null; }
function runeMods(it, add) { if (!it.so) return; for (const r of it.so) if (r) for (const [k, v] of Object.entries(RUNE[r][3])) add(k, v); const R = runeWord(it); if (R) for (const k in R.fx) add(k, R.fx[k]); }
function runeName(it, n) { const R = runeWord(it); return R ? '「' + R.n + '」 ' + n : n; }
function runeCard(it, P) { if (!it.so) return ''; const R = runeWord(it), L = [];
  L.push(`<div class="h">새김 홈 ${it.so.filter(Boolean).length}/${it.so.length}: ${it.so.map(r => r ? `<b style="color:${RUNE[r][1]}">${RUNE[r][0]}</b>` : '○').join(' ')}</div>`);
  const Z = !R && runeSleep(it); if (Z) L.push(`<div class="m" style="color:#c84a3a">「${Z.n}」은 아이템 레벨 ${Z.lv}부터 깨어나요 (지금 ${it.ilv || 1})</div>`);
  if (R) L.push(`<div class="a">「${R.n}」 ${Object.entries(R.fx).map(([k, v]) => afxText(k, v, P.cls)).join(', ')}</div>`);
  else { const w = RW_SLOT(BASE[it.b].s), can = RWORD.filter(R2 => R2.w === w && R2.seq.length === it.so.length && it.so.every((r, i) => !r || r === R2.seq[i]));
    if (can.length) L.push(`<div class="m">될 수 있는 말씀: ${can.map(R2 => `${R2.n}(${R2.seq.map(r => RUNE[r][0]).join('·')} · Lv ${R2.lv})`).join(' / ')}</div>`); }
  return L.join(''); }
// 가방: 고른 장비에 넣을 수 있는 돌 단추
function runeActs(P, it) { if (!it || it.g || !it.so || !it.so.includes(null)) return ''; let h = ''; for (const k in RUNE) { const n = count('rn_' + k); if (n) h += `<button class="sk-b" data-a="rune" data-r="${k}" style="border-color:${RUNE[k][1]}">${RUNE[k][0]} 새김돌 넣기 (${n})</button>`; } return h || '<p class="m" style="font-size:11.5px;width:100%;margin:2px 4px">새김돌이 생기면 빈 홈에 넣을 수 있어요</p>'; }
function runeInsert(P, it, k) { if (!it || !it.so) return; const i = it.so.indexOf(null); if (i < 0 || !count('rn_' + k)) return; const g = P.inv.find(x => x.g === 'rn_' + k); g.n--; if (g.n <= 0) P.inv.splice(P.inv.indexOf(g), 1);
  it.so[i] = k; sfx('ench'); const R = runeWord(it); if (R) { say(`새김 말씀 「${R.n}」 깨어남!`, '#ffd166'); G.flash = Math.max(G.flash, .15); } else { const Z = runeSleep(it); if (Z) say(`「${Z.n}」 순서는 맞아요 · 아이템 레벨 ${Z.lv}부터 깨어나요`, '#ff9a8a'); } calc(P); save(); }
// 새김돌 떨어뜨리기: 보통 1.2%, 정예 8%, 둥지지기 30%, 보스 1~2개(12/6 평가: 너무 흔함)
function runeDrop(m) { const D = m.D, ch = D.boss ? 1 : D.mini ? .3 : m.elite ? .08 : .012, n = D.boss ? (Math.random() < .35 ? 2 : 1) : Math.random() < ch ? 1 : 0;
  for (let i = 0; i < n; i++) { let r = Math.random() * 100, k = 'fire'; for (const q in RUNE_W) { r -= RUNE_W[q]; if (r < 0) { k = q; break; } } G.drops.push({ x: m.x + rnd(-.6, .6), y: m.y + rnd(-.6, .6), it: goods('rn_' + k), t: 0 }); } }
// 새김돌 그림: 둥근 돌 + 글자
function drawRune(it, X, Y, s, g) { const R = RUNE[GOODS[it.g].rune], cx = X + s / 2, cy = Y + s / 2, r = s * .34; g.save(); g.fillStyle = '#3a3440'; g.strokeStyle = R[1]; g.lineWidth = Math.max(1.5, s * .06);
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = R[1]; g.font = `900 ${Math.round(s * .34)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(R[2], cx, cy + s * .02); g.restore(); }
// 자동 팔기: 0 끔, 1 보통, 2 보통·손본 (홈 있는 장비·전해진·한 벌은 빼요)
const ASELL_N = ['끔', '보통 등급', '보통·손본 등급'];
function asellOk(P, it) { const L = P.flags.asell || 0; return L && !it.g && !it.u && !it.set && !it.so && it.r < L && !it.lk; }
function asellBtn(P) { const L = P.flags.asell || 0; return `<div class="sk-row" style="margin:4px 0"><div class="f"><b>자동 팔기</b> ${ASELL_N[L]}<br><small style="color:#8a7458">고른 등급 이하 장비는 주울 때 분해하지 않고 바로 금화로 (홈 있는 장비는 빼요)</small></div><button class="sk-b" data-a="asell">바꾸기</button></div>`; }

// 꿈의 장비(12/6 4차 평가 '쫓을 장비가 없다'): 손으로 만든 전해진 장비 8개. 수치보다 '노는 방식'을 바꿔요.
// 어둠 굴 깊이 8 이상 마지막 층에서만 나와요(깊이 8 10%, 9 15%, 10 25%). 하늘 도감에 찾은 것/못 찾은 것이 따로 보여요.
const GRAIL = [
  { id: 'g_ember', n: '꺼지지 않는 잿불', base: 'ring1', g: 'ember', fx: [['efire', 30], ['dmgp', 20], ['hp', 60]], story: '첫 이음꾼의 화덕에서 나온 마지막 불씨. 끼고 있으면 손끝에서 늘 불이 인다.', d: '모든 피해가 불이 돼요' },
  { id: 'g_storm', n: '우레 품은 목걸이', base: 'amu1', g: 'storm', fx: [['ebolt', 30], ['crit', 8], ['wind', 30]], story: '번개 둥지 가장 높은 곳에서 벼락을 백 번 맞은 조약돌.', d: '모든 피해가 번개가 되고, 치명타면 늘 번개가 튀어요' },
  { id: 'g_gale', n: '회오리 장화', base: 'boots1', g: 'gale', fx: [['move', 15], ['ewind', 25], ['agi', 10]], story: '발을 디딜 때마다 작은 회오리가 남는 장화. 첫바람 언덕의 목동이 잃어버렸다.', d: '적을 쓰러뜨리면 늘 바람이 터져요' },
  { id: 'g_echo', n: '두 번 우는 귀걸이', base: 'ear1', g: 'echo', fx: [['spi', 12], ['wreg', 40], ['dmgp', 10]], story: '종탑 마을의 마지막 종지기가 남긴 귀걸이. 한 번 울리면 꼭 한 번 더 운다.', d: '모든 기술이 늘 한 번 더 나가요(45% 힘) · 다시 쓰기 +30%' },
  { id: 'g_glass', n: '유리 하늘 투구', base: 'helm2', g: 'glass', fx: [['dmgp', 80], ['crit', 6]], story: '하늘을 얇게 떠서 만든 투구. 세상이 아주 맑게 보이지만, 아주 잘 깨진다.', d: '최대 생명력이 절반이 돼요' },
  { id: 'g_tide', n: '썰물 허리띠', base: 'belt1', g: 'tide', fx: [['wind', 60], ['wreg', 60], ['hp', 40]], story: '가라앉는 옛 도읍의 물시계 줄로 꼰 허리띠. 시간이 빠져나가는 소리가 난다.', d: '기술 다시 쓰기가 거의 없어요 · 바람이 2.5배 들어요' },
  { id: 'g_vamp', n: '붉은 달 장갑', base: 'glove1', g: 'vamp', fx: [['str', 10], ['aspd', 12], ['dmgp', 15]], story: '어둠 굴 가장 깊은 곳 굴지기의 손에 끼워져 있던 장갑.', d: '준 피해의 4%만큼 생명력이 차요' },
  { id: 'g_twin', n: '두 하늘 반지', base: 'ring0', g: 'twin', fx: [['vit', 10], ['res', 15], ['hp', 80]], story: '갈라진 하늘 양쪽을 한 번에 본 사람이 만들었다는 반지.', d: '모든 기술 +2 · 치명타가 사라져요' }];
for (const R of GRAIL) UNIQ.push({ id: R.id, n: R.n, base: R.base, story: R.story, fx: R.fx, lv: 40, gr: R.g });
const GRK = Object.fromEntries(GRAIL.map(R => [R.id, R]));
const gfx = (P, k) => !!(P.gfx && P.gfx[k]);
// calc 끝에서 부른다
function grailCalc(P) { P.gfx = {}; for (const s in P.eq) { const it = P.eq[s]; if (it && it.u && it.id && GRK[it.u]) P.gfx[GRK[it.u].g] = 1; }
  if (P.gfx.glass) P.mhp = Math.max(1, Math.round(P.mhp * .5)); if (P.gfx.twin) { P.skb = P.skb.map(v => v + 2); P.crit = 0; } }
function grailEl(P) { return P.gfx ? P.gfx.ember ? 'fire' : P.gfx.storm ? 'bolt' : null : null; }
function grailText(it) { const R = GRK[it.u]; return R ? `<div class="a" style="color:#ff6a3a">✸ ${R.d}</div>` : ''; }
// 어둠 굴 깊이 8+ 마지막 층
function grailDrop(dd, lv, put) { const ch = dd >= 10 ? .25 : dd >= 9 ? .15 : dd >= 8 ? .1 : 0; if (!ch || Math.random() >= ch) return;
  const R = pick(GRAIL); put(makeItem(R.base, 3, Math.max(lv, 40), { u: R.id })); say(`꿈의 장비 「${R.n}」이(가) 떨어졌어요!`, '#ff6a3a'); G.flash = Math.max(G.flash, .3); sfx('lvl'); }

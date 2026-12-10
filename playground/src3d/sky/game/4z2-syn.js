// 이어지는 시너지(12/6 4차 평가 '시너지가 같은 갈래 +3.5% 하나뿐'): 직업마다 3쌍. 앞 기술에 찍은 점수가 뒤 기술의 한 가지 성질을 키워요.
// 갈래를 넘나들어서 '어느 기술을 얼마나 찍을까'가 달라져요. 장비로 오른 레벨은 세지 않고 찍은 점수만 세요.
// [주는 기술, 받는 기술, 성질, 1점마다]: m 피해%, r 범위%, len 길이%, dur 지속%, jumps 4점마다 +1
const SYN = {
  warden: [['shout', 'bash', 'm', 5], ['hold', 'sweep', 'r', 3], ['pierce', 'flag', 'm', 6]],
  windcaller: [['gust', 'twister', 'dur', 4], ['bolt', 'chain', 'jumps', 1], ['mist', 'gust', 'r', 3]],
  drifter: [['dashcut', 'whirl', 'r', 3], ['mark', 'shadow', 'jumps', 1], ['parry', 'dashcut', 'len', 4]],
  trapper: [['net', 'trap', 'm', 6], ['pshot', 'rain', 'r', 3], ['roll', 'hawk', 'dur', 5]],
  ringer: [['clang', 'wave', 'r', 3], ['toll', 'resound', 'm', 5], ['echo', 'dome', 'dur', 4]] };
const SYN_N = { m: '피해', r: '범위', len: '길이', dur: '지속', jumps: '튀는 수' };
const synAmt = (P, L) => { const n = P.sk[L[0]] || 0; return L[2] === 'jumps' ? Math.floor(n / 4) : n * L[3]; };
// 시전 때 받은 성질을 키운 사본을 돌려준다(원본 SKILLS는 그대로)
function synS(P, s) { const L = (SYN[P.cls] || []).filter(q => q[1] === s.id && P.sk[q[0]]); if (!L.length) return s; const c = Object.assign({}, s);
  for (const q of L) { const v = synAmt(P, q), k = q[2]; if (!v || c[k] == null) continue; c[k] = k === 'jumps' ? c[k] + v : c[k] * (1 + v / 100); } return c; }
function synText(P, s) { const nm = id => (SKILLS[P.cls].find(x => x.id === id) || {}).name || id, L = SYN[P.cls] || [], o = [];
  for (const q of L) if (q[1] === s.id) o.push(`⇠ ${nm(q[0])} ${q[2] === 'jumps' ? '4점마다 튀는 수 +1' : `1점마다 ${SYN_N[q[2]]} +${q[3]}%`} <b>(지금 +${synAmt(P, q)}${q[2] === 'jumps' ? '' : '%'})</b>`);
  for (const q of L) if (q[0] === s.id) o.push(`⇢ ${nm(q[1])}의 ${SYN_N[q[2]]}을(를) 키워요`);
  return o.length ? `<div style="font-size:11.5px;color:#3a7fa8;margin-top:2px">${o.join('<br>')}</div>` : ''; }

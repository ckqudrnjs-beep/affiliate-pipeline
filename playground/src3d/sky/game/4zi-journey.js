/* ---------- 이탈 막기 (BK 12/7 '이어지는 여정에서 중간에 유저 이탈자를 막을 방법') ----------
   1) 여정 판: 7장 길을 우두머리 그림으로 보여 줌(깬 장 ✓, 지금 장, 아직 못 간 장은 실루엣). 장 우두머리를 쓰러뜨리면 저절로 열림.
   2) 막힘 감지: 같은 섬에서 3번 쓰러지면 원인 하나 + 바로 할 일 하나(스탯·스킬 점수, 약한 장비, 차 없음, 아니면 10분 쉽게).
   3) 이어서 하기: 게임을 다시 켜면 '이어서: 🎯 할 일' 한 줄.
   글씨는 적게, 그림·단추 위주. 휴대폰·PC, 한국어·영어 같은 규칙. */
const JR_B = { 1: 'heron', 2: 'creaker', 3: 'rustship', 4: 'oldtree', 5: 'whale', 6: 'gatekeeper', 7: 'windlord' };
const JR_LV = { 1: '1~15', 2: '15~25', 3: '25~34', 4: '34~44', 5: '43~52', 6: '51~59', 7: '58~66' };
const JR_UN = [[6, '⚡', '궁극기'], [10, '🌿', '스킬 두 번째 갈래'], [20, '★', '다른 직업 갈래 빌리기']];
let JR = { t: 0, back: 0 };
const jrDone = (P, c) => !!P.flags[JR_B[c]];
function jrNow() { const P = G.P; let c = 1; while (c < 7 && jrDone(P, c)) c++; return c; }
function jrHtml(X) { if (PCV.sel != null) { const v = pcView(X); if (v) return v; } /* r16 날리기 엽서 크게 보기(4zp) */ const P = G.P, cur = jrNow(), q = questLines()[0];
  const node = c => { const done = jrDone(P, c), on = c === cur, k = JR_B[c], seen = done || on, src = IMG + 'ci_' + k + '.webp?v=__ASSETV__';
    return `<div style="flex:1;min-width:0;text-align:center;opacity:${seen ? 1 : .55}"><div style="position:relative;aspect-ratio:1;border-radius:50%;overflow:hidden;border:3px solid ${on ? '#ffd166' : done ? '#7ac67a' : '#6a5a48'};background:#2a2018"><img src="${src}" style="width:100%;height:100%;object-fit:cover;${seen ? '' : 'filter:brightness(0) opacity(.6)'}">${done ? '<b style="position:absolute;right:2px;bottom:0;font-size:18px">✅</b>' : seen ? '' : '<b style="position:absolute;inset:0;display:grid;place-items:center;font-size:22px;color:#cbb">?</b>'}</div><div style="font-size:11px;margin-top:2px;color:${on ? '#ffd166' : '#cbb89a'}">${c}장</div><div style="font-size:10px;color:#8a7458">${demoLock(c) ? '🔒 스팀' : 'Lv ' + JR_LV[c]}</div></div>`; };
  const un = JR_UN.find(u => P.lv < u[0]);
  let h = `<div class="sk-bx" style="max-width:640px">${X}<h3>🗺 여정</h3><div style="display:flex;gap:6px;align-items:flex-start">${[1, 2, 3, 4, 5, 6, 7].map(node).join('')}</div>`;
  if (q) h += `<p style="margin:10px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700">🎯 ${esc(q[1])}</p>`;
  if (un) h += `<p style="margin:4px 0;color:#cbb89a">${un[1]} ${un[0]}레벨: <b>${un[2]}</b> <small style="color:#8a7458">(지금 ${P.lv})</small></p>`;
  if (cur === 7 && jrDone(P, 7)) h += `<p style="margin:4px 0;color:#cbb89a">🌀 다음 난이도 · 어둠 굴 깊이 · 바람탑</p>`;
  h += runJourney(); /* r23 쌓이는 기록(4zv-run.js): 휴대폰 첫 화면에 들어오게 난이도 사다리 위 */
  { const dc = dClr(P), now = P.diff || 0; /* r15 '난이도 단계가 안 보임': 6단계 사다리를 여정에 늘 보여 줌 */
    h += `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">🌩 난이도 사다리 <small style="color:#8a7458;font-weight:600">7장 우두머리를 깨면 다음 단계가 열려요 · 단계마다 장비 레벨이 올라요</small></div><div style="display:flex;gap:4px">` + DIFFT.map((d, i) => { const op = diffOk(P, i), on = i === now, cl = i <= dc;
      return `<div style="flex:1;min-width:0;text-align:center;padding:4px 2px;border-radius:8px;border:2px solid ${on ? d.c : 'rgba(255,255,255,.12)'};background:${op ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.25)'};opacity:${op ? 1 : .5}"><b style="color:${d.c};font-size:12px">${cl ? '✅ ' : op ? '' : '🔒 '}${d.n}</b><br><small style="color:#cbb89a;font-size:10px">${i ? '장비 +' + d.ilv : '기본'}</small></div>`; }).join('') + '</div>'; }
  h += wkRow(); /* 6→7 '주마다 바뀌는 굴': 여정에서도 바로 */
  h += pcHtml(); /* r16 날리기 엽서 5장 */
  return h + '<div style="margin-top:8px"><button class="sk-b p" data-a="x">계속하기</button></div></div>'; }
/* 막힘 감지: 쓰러질 때 부름 */
function jrDie() { const P = G.P, Wd = G.Wd, k = Wd.isl[Wd.id(Math.floor(P.x), Math.floor(P.y))], s = k >= 0 && Wd.islands[k], key = Wd.ch + ':' + k;
  const D = P.flags.jd || (P.flags.jd = { k: '', n: 0 }); if (D.k === key) D.n++; else { D.k = key; D.n = 1; } D.lv = s && s.lv || P.lv;
  if (D.n >= 3) { D.n = 0; JR.stuck = 3.2; } }
function stuckHtml(X) { const P = G.P, D = P.flags.jd || {}, eq = Object.values(P.eq).filter(it => it && !it.g), il = eq.length ? eq.reduce((a, it) => a + (it.ilv || 0), 0) / eq.length : 0;
  let why, act;
  if (P.pts > 0) { why = `안 쓴 스탯 점수 ${P.pts}점`; act = '<button class="sk-b p" data-a="char">캐릭터 열기</button>'; }
  else if (P.skp > 0) { why = `안 쓴 스킬 점수 ${P.skp}점`; act = '<button class="sk-b p" data-a="skill">기술 열기</button>'; }
  else if (il && il < (D.lv || P.lv) - 4) { why = `장비가 약해요 (장비 ${Math.round(il)} · 이 섬 ${D.lv})`; act = '<button class="sk-b p" data-a="inv">가방 열기</button>'; }
  else if (!count('pot')) { why = '차가 없어요'; act = ''; }
  else { why = `이 섬은 ${D.lv}레벨 · 나는 ${P.lv}레벨`; act = ''; }
  return `<div class="sk-bx" style="max-width:420px;text-align:center">${X}<h3>💡 한 가지만 바꿔 봐요</h3><p style="font-size:15px;font-weight:700;color:#ffd98a">${why}</p><div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">${act}<button class="sk-b g" data-a="ease">🍃 10분 동안 쉽게</button><button class="sk-b" data-a="x">그대로 하기</button></div></div>`; }
function jrEase() { G.P.buf.ease = 600; say('🍃 10분 동안 받는 피해 -30%', '#9fe4ff'); }
function jrTick(dt) { const P = G.P; if (!P || P.dead) return; JR.t += dt;
  if (JR.stuck > 0 && (JR.stuck -= dt) <= 0 && !PANEL) openPanel('stuck');
  const c = G.Wd.ch; if (c <= 7 && jrDone(P, c) && !(P.flags.jrS || {})[c]) { (P.flags.jrS || (P.flags.jrS = {}))[c] = 1; JR.open = 4.5; }
  if (JR.open > 0 && (JR.open -= dt) <= 0) { if (!PANEL) openPanel('jr'); else JR.open = 1; }
  if (!JR.back && JR.t > 2.5) { JR.back = 1; const q = questLines()[0]; if (q && P.lv > 1) say('이어서 · 🎯 ' + q[1], '#ffd98a'); } }

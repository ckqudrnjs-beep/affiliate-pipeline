/* ---------- r37 ④ 하늘 등급: 엔딩 뒤 흩어진 놀거리(난이도·떠도는 섬·바람탑·어둠 굴·이번 주 굴·날리기·하루 의뢰)를 한 줄 사다리로 ----------
   BK 12/8 '컨텐츠가 많아서 돈 주고 살만하고 육성할 만한 맛'. 점검 문서 콘텐츠-육성-점검-1208 §4 ④.
   - 사다리 30칸(LADR). 칸마다 이미 있는 기록(저장 값)을 그대로 읽어 판정 → 새 규칙·수치 바꿈 없음. 순서는 쉬운 것부터.
   - 하늘 등급 = 아래부터 끊기지 않고 이룬 칸 수. '다음 목표'는 아직 못 이룬 가장 아래 칸 하나.
   - 칸마다 보상(받기 단추): 바람 깃털(⑤ 소원 화폐) + 확정 전해진 장비·축복 재료·빛나는 조각·항로 지도 + 5칸마다 칭호·날개 빛깔.
   - 한 줄 안내: 이야기 의뢰가 다 끝나면 화면 오른쪽 할 일 줄과 여정 '🎯'에 '🏅 하늘 등급 N · 다음 목표'.
   - 저장: P.flags.lad {칸 번호: 1}(받은 보상) · P.flags.fth(깃털) · P.flags.ttl(고른 칭호) · P.flags.wtint(날개 빛깔) · P.flags.r37 {wkMax, dq}.
     옛 저장은 값이 없으면 0/빈 것 → 이미 이룬 칸은 바로 '받기'가 켜짐. LADR 순서는 저장 번호라 바꾸지 말고 뒤에 더하기만. */
const R37 = { sel: -1, g: 'all', tq: [], tt: 0, ck: 0, ldP: null, ldT: 0, u: null, acc: null, accT: -99 };
const r37F = P => P.flags.r37 || (P.flags.r37 = {});
const fthN = P => P.flags.fth || 0;
function fthAdd(n, quiet) { const P = G && G.P; if (!P || !n) return; P.flags.fth = fthN(P) + n; if (!quiet) G.txt.push({ x: P.x, y: P.y, z: 2.6, t: 0, s: `🪶 +${n}`, c: '#e8f4ff', small: 1 }); }
const rbSum = P => (P.flags.rb || []).reduce((a, b) => a + (b || 0), 0);
const wkMaxOf = P => Math.max(r37F(P).wkMax || 0, typeof wkWeek === 'function' ? wkWeek(P).best || 0 : 0);
const grailN = () => GRAIL.filter(R => cxSum().uq[R.id]).length;
/* 어디로 가면 되나(한 줄) */
const LADH = { end: '7장 우두머리를 쓰러뜨려요', roam: '바람개비 표지에서 항로 지도를 펼쳐요', tw: '바람개비 표지 → 끝없는 바람탑', dg: '장마다 있는 어둠 굴 입구에서 깊이를 골라요', wk: '바람개비 표지 → 이번 주 어둠 굴',
  diff: '바람개비 표지에서 난이도를 올리고 7장 우두머리를 다시 쓰러뜨려요', toss: '섬 끝에서 마무리하면 멀리 날아가요', dq: '할 일 창 → 하루 의뢰', gr: '어둠 굴 깊이 8 이상 마지막 층' };
/* 사다리 30칸: [아이콘, 짧은 목표, 판정 값, 필요, 안내 키, 보상] · 보상 f 깃털 · u 전해진 장비 · m 축복 숫돌·아교 · s 빛나는 조각 · ch 항로 지도 · t 칭호 · c 날개 빛깔 */
const LADR = [
  { i: '🌅', n: '이야기 끝', v: P => endDone(P) ? 1 : 0, need: 1, h: 'end', rw: { f: 3, ch: 2 } },
  { i: '🏝', n: '떠도는 섬 우두머리', v: rbSum, need: 1, h: 'roam', rw: { f: 3, m: 1 } },
  { i: '🗼', n: '바람탑 5층', v: P => P.flags.twMax || 0, need: 5, h: 'tw', rw: { f: 3, s: 1 } },
  { i: '🕳', n: '어둠 굴 깊이 3', v: P => P.flags.dgD || 0, need: 3, h: 'dg', rw: { f: 3, u: 1 } },
  { i: '🌥', n: '먹구름 끝', v: P => dClr(P) >= 1 ? 1 : 0, need: 1, h: 'diff', rw: { f: 4, t: '구름 위 나그네', c: 'dawn' } },
  { i: '☁️', n: '날리기 150m', v: P => P.flags.tossBest || 0, need: 150, h: 'toss', rw: { f: 4, m: 1 } },
  { i: '🗼', n: '바람탑 10층', v: P => P.flags.twMax || 0, need: 10, h: 'tw', rw: { f: 4, u: 1 } },
  { i: '📅', n: '이번 주 굴 깊이 5', v: wkMaxOf, need: 5, h: 'wk', rw: { f: 4, s: 1 } },
  { i: '🕳', n: '어둠 굴 깊이 5', v: P => P.flags.dgD || 0, need: 5, h: 'dg', rw: { f: 4, m: 1 } },
  { i: '⛈', n: '폭풍 끝', v: P => dClr(P) >= 2 ? 1 : 0, need: 1, h: 'diff', rw: { f: 5, u: 1, t: '폭풍 길잡이' } },
  { i: '🏝', n: '떠도는 우두머리 10번', v: rbSum, need: 10, h: 'roam', rw: { f: 5, ch: 3 } },
  { i: '🗼', n: '바람탑 15층', v: P => P.flags.twMax || 0, need: 15, h: 'tw', rw: { f: 5, s: 1 } },
  { i: '📜', n: '하루 의뢰 20개', v: P => r37F(P).dq || 0, need: 20, h: 'dq', rw: { f: 5, m: 1 } },
  { i: '🕳', n: '어둠 굴 깊이 7', v: P => P.flags.dgD || 0, need: 7, h: 'dg', rw: { f: 5, u: 1 } },
  { i: '⚡', n: '천둥 끝', v: P => dClr(P) >= 3 ? 1 : 0, need: 1, h: 'diff', rw: { f: 6, t: '천둥 사냥꾼', c: 'deep' } },
  { i: '🗼', n: '바람탑 20층', v: P => P.flags.twMax || 0, need: 20, h: 'tw', rw: { f: 6, u: 1 } },
  { i: '📅', n: '이번 주 굴 깊이 10', v: wkMaxOf, need: 10, h: 'wk', rw: { f: 6, s: 1 } },
  { i: '☁️', n: '날리기 250m', v: P => P.flags.tossBest || 0, need: 250, h: 'toss', rw: { f: 6, m: 1 } },
  { i: '🕳', n: '어둠 굴 깊이 8', v: P => P.flags.dgD || 0, need: 8, h: 'dg', rw: { f: 6, u: 1 } },
  { i: '🌪', n: '회오리 끝', v: P => dClr(P) >= 4 ? 1 : 0, need: 1, h: 'diff', rw: { f: 8, u: 1, t: '회오리 지기' } },
  { i: '🗼', n: '바람탑 25층', v: P => P.flags.twMax || 0, need: 25, h: 'tw', rw: { f: 8, u: 1 } },
  { i: '📅', n: '이번 주 굴 깊이 15', v: wkMaxOf, need: 15, h: 'wk', rw: { f: 8, s: 1 } },
  { i: '✸', n: '꿈의 장비 1개', v: () => grailN(), need: 1, h: 'gr', rw: { f: 8, m: 1 } },
  { i: '🕳', n: '어둠 굴 깊이 10', v: P => P.flags.dgD || 0, need: 10, h: 'dg', rw: { f: 8, u: 1 } },
  { i: '🌬', n: '큰바람 끝', v: P => dClr(P) >= 5 ? 1 : 0, need: 1, h: 'diff', rw: { f: 10, u: 1, t: '큰바람 이음꾼', c: 'ember' } },
  { i: '🗼', n: '바람탑 30층', v: P => P.flags.twMax || 0, need: 30, h: 'tw', rw: { f: 10, u: 1 } },
  { i: '📅', n: '이번 주 굴 깊이 20', v: wkMaxOf, need: 20, h: 'wk', rw: { f: 10, s: 1 } },
  { i: '✸', n: '꿈의 장비 4개', v: () => grailN(), need: 4, h: 'gr', rw: { f: 10, u: 1 } },
  { i: '🗼', n: '바람탑 40층', v: P => P.flags.twMax || 0, need: 40, h: 'tw', rw: { f: 12, u: 1 } },
  { i: '🌈', n: '이번 주 굴 깊이 25', v: wkMaxOf, need: 25, h: 'wk', rw: { f: 15, u: 1, t: '하늘 끝 이음꾼', c: 'bloom' } }];
const ladV = (P, i) => { try { return LADR[i].v(P) || 0; } catch (e) { return 0; } };
const ladOk = (P, i) => ladV(P, i) >= LADR[i].need;
function ladRank(P) { let r = 0; while (r < LADR.length && ladOk(P, r)) r++; return r; }
const ladGot = (P, i) => !!(P.flags.lad && P.flags.lad[i]);
const ladClaimN = P => LADR.filter((_, i) => ladOk(P, i) && !ladGot(P, i)).length;
/* 날개 빛깔(겉모습만): 지금 단 날개 위에 물을 들인다. 날개 목록(WINGS) 번호는 건드리지 않음(다른 작업과 저장 번호가 엇갈리지 않게) */
const R37T = [{ k: 'dawn', n: '노을빛', c: '#ff9a6a' }, { k: 'pine', n: '솔잎빛', c: '#4ec878' }, { k: 'deep', n: '새벽 쪽빛', c: '#4a6aff' }, { k: 'snow', n: '눈꽃빛', c: '#eaf6ff' },
  { k: 'sun', n: '햇살빛', c: '#ffd23a' }, { k: 'ember', n: '들불빛', c: '#ff4a2a' }, { k: 'bloom', n: '꽃분홍빛', c: '#ff7ad8' }];
/* 칭호·빛깔 가진 것: 사다리에서 받은 것(이 캐릭터) + 업적(이 기기 모든 직업) */
function r37Titles(P) { const L = []; LADR.forEach((R, i) => { if (R.rw.t && ladGot(P, i)) L.push(['L' + i, R.rw.t]); }); const U = achUnion(); for (const a of ACH) if (a.rw.t && U[a.id]) L.push(['A' + a.id, a.rw.t]); return L; }
function r37Tints(P) { const S = new Set(); LADR.forEach((R, i) => { if (R.rw.c && ladGot(P, i)) S.add(R.rw.c); }); const U = achUnion(); for (const a of ACH) if (a.rw.c && U[a.id]) S.add(a.rw.c); return R37T.filter(t => S.has(t.k)); }
function r37Title(P) { const k = P.flags.ttl; if (!k) return ''; const t = r37Titles(P).find(q => q[0] === k); return t ? t[1] : ''; }
/* 보상 주기: 가방이 차면 발밑에 둠 */
function r37Put(it) { const P = G.P; if (!it) return; if (!it.g) it.id = true; cxSeeUniq(P, it); if (!addInv(it)) { G.drops.push({ x: P.x + rnd(-.5, .5), y: P.y + rnd(-.5, .5), it, t: 0 }); R37.full = 1; } }
const r37Ilv = P => Math.min(99, Math.max(8, P.lv + 2 + dT().ilv));
function rwText(rw) { const L = []; if (rw.f) L.push(`🪶 바람 깃털 ${rw.f}`); if (rw.u) L.push('🎁 ' + '전해진 장비 하나'); if (rw.m) L.push('⚒ ' + '축복 숫돌·축복 아교'); if (rw.s) L.push('◆ ' + '빛나는 바람 조각'); if (rw.ch) L.push(`🗺 항로 지도 ${rw.ch}`);
  if (rw.t) L.push(`🏷 칭호 「${rw.t}」`); if (rw.c) { const T = R37T.find(t => t.k === rw.c); if (T) L.push(`🎨 ${'날개 빛깔'} <b style="color:${T.c};text-shadow:0 0 2px #000">${T.n}</b>`); } return L; }
const rwIcons = rw => (rw.u ? '🎁' : '') + (rw.t ? '🏷' : '') + (rw.c ? '🎨' : '') + (rw.m ? '⚒' : '') + (rw.s ? '◆' : '') + (rw.ch ? '🗺' : '');
function ladClaim(i) { const P = G.P, R = LADR[i]; if (!R || !ladOk(P, i) || ladGot(P, i)) return; const rw = R.rw; (P.flags.lad || (P.flags.lad = {}))[i] = 1; R37.full = 0;
  if (rw.f) fthAdd(rw.f, 1); if (rw.u) r37Put(wishRoll(r37Ilv(P))); if (rw.m) { r37Put(goods('bhone')); r37Put(goods('bglue')); } if (rw.s) giveShard({ c: pick(Object.keys(SHARD)), q: 3 }, 1); if (rw.ch) r37Put(goods('chart', rw.ch));
  if (rw.t && !P.flags.ttl) P.flags.ttl = 'L' + i; sfx('lvl'); save();
  toast(R37.full ? '받았어요 · 가방이 가득해서 발밑에 두었어요' : `받았어요 · ${rwText(rw).join(' · ').replace(/<[^>]+>/g, '')}`); }
/* 다음 목표 줄(할 일 줄·여정): [머리, 설명] */
function ladLine(P) { const r = ladRank(P), c = ladClaimN(P), R = LADR[r];
  return [`🏅 하늘 등급 ${r}/${LADR.length}`, c ? `🎁 받을 보상 ${c}개 · 메뉴 → 하늘 등급` : R ? `다음: ${R.i} ${R.n} (${Math.min(ladV(P, r), R.need)}/${R.need})` : '모든 칸을 이뤘어요!']; }
{ const f = questLines; questLines = function () { const L = f.apply(this, arguments); try { const P = G && G.P; if (P && !L.length && endDone(P)) L.push(ladLine(P)); } catch (e) { console.warn(e); } return L; }; }

/* ---- 창: 하늘 등급 ---- */
function ladHtml(X) { const P = G.P, r = ladRank(P), n = LADR.length, cn = ladClaimN(P); if (R37.sel < 0 || R37.sel >= n) R37.sel = Math.min(r, n - 1);
  const ti = r37Title(P), s = R37.sel, R = LADR[s], v = ladV(P, s), ok = v >= R.need, got = ladGot(P, s), nx = LADR[r];
  const bar = (a, b, c) => `<div class="r37bar"><b style="width:${Math.round(Math.min(1, a / b) * 100)}%;background:${c || '#7ab85a'}"></b></div>`;
  let h = `<div class="sk-bx sk-fit r37w" style="max-width:940px">${X}<h3>🏅 ${'하늘 등급'} <small style="font-size:12px;color:#8a7458">${'엔딩 뒤 놀거리를 한 줄로 · 아래 칸부터 하나씩'}</small></h3><div class="sk-two r37two"><div>`;
  h += `<div class="r37top"><div class="r37rk"><b>${r}</b><small>/${n}</small></div><div style="min-width:0">${ti ? `<div class="r37ti">「${esc(ti)}」</div>` : ''}<div class="r37fth">🪶 ${'바람 깃털'} <b>${fthN(P)}</b></div>${cn ? `<div style="color:#ffd166;font-weight:800;font-size:12px">🎁 ${`받을 보상 ${cn}개`}</div>` : ''}</div></div>`;
  if (!endDone(P)) h += `<div class="r37nx"><b>🌅 ${'7장 우두머리를 쓰러뜨리면 하늘 등급이 시작돼요'}</b><br><small>${'그 뒤로 난이도·바람탑·어둠 굴·이번 주 굴이 이 사다리 하나로 이어져요'}</small></div>`;
  else if (nx) h += `<div class="r37nx"><small>${'다음 목표'}</small><br><b>${nx.i} ${nx.n}</b> <small>${Math.min(ladV(P, r), nx.need)}/${nx.need}</small>${bar(ladV(P, r), nx.need, '#ffd166')}<small>➜ ${LADH[nx.h]}</small></div>`;
  else h += `<div class="r37nx"><b>🌈 ${'모든 칸을 이뤘어요!'}</b></div>`;
  h += `<div class="r37sel"><div><b>${s + 1}. ${R.i} ${R.n}</b> <small>${Math.min(v, R.need)}/${R.need}</small></div>${bar(v, R.need)}<div class="r37rw">${rwText(R.rw).map(t => `<span>${t}</span>`).join('')}</div>`
    + (got ? `<button class="sk-b" disabled>✓ ${'받았어요'}</button>` : `<button class="sk-b g" data-a="r37clm" data-i="${s}" ${ok ? '' : 'disabled'}>${ok ? '보상 받기' : '아직 못 이뤘어요'}</button>`) + `<small class="r37hint">➜ ${LADH[R.h]}</small></div>`;
  h += `<div class="sk-acts" style="margin-top:4px"><button class="sk-b" data-a="r37ach">🎖 ${'업적'}</button><button class="sk-b" data-a="codex">📖 ${'도감 · 소원'}</button></div></div><div>`;
  h += '<div class="r37g">' + LADR.map((L, i) => { const o = ladOk(P, i), g2 = ladGot(P, i), cls = (o ? g2 ? ' ok' : ' clm' : i === r ? ' now' : '') + (i === s ? ' on' : '');
    return `<div class="r37c${cls}" data-a="r37sel" data-i="${i}"><b>${i + 1}</b><span>${L.i}</span><small>${L.n}</small><em>🪶${L.rw.f}${rwIcons(L.rw)}</em>${o && !g2 ? '<i>🎁</i>' : o ? '<i>✓</i>' : ''}</div>`; }).join('') + '</div>';
  return h + '</div></div>' + TOAST + '</div>'; }

/* ---- 날개 빛깔 그리기: 지금 날개 칸을 물들인 그림을 잠깐 끼워 그림 ---- */
function r37TintCv(i, c) { const k = 'r37wt' + i + c; if (IM[k]) return IM[k]; const W = WINGS[i], b = W.base != null ? W.base : i, cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; const g = cv.getContext('2d');
  g.drawImage(IM.wings, (b % 3) * 320, (b / 3 | 0) * 200, 320, 200, 0, 0, 320, 200); g.globalCompositeOperation = 'color'; g.globalAlpha = .75; g.fillStyle = c; g.fillRect(0, 0, 320, 200);
  g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(IM.wings, (b % 3) * 320, (b / 3 | 0) * 200, 320, 200, 0, 0, 320, 200); return IM[k] = cv; }
{ const f = drawWings; drawWings = function (P) { const tk = P && P.flags && P.flags.wtint, T = tk && R37T.find(t => t.k === tk), i = T && IM.wings ? wingNow(P) : -1; if (i < 0) return f.apply(this, arguments);
  const W = WINGS[i], key = 'wingT' + i, o = IM[key], ot = W.tint, ob = W.base; IM[key] = r37TintCv(i, T.c); W.tint = T.c; if (ob == null) W.base = i;
  try { return f.apply(this, arguments); } finally { if (o === undefined) delete IM[key]; else IM[key] = o; W.tint = ot; if (ob == null) delete W.base; } }; }

/* ---- 알림(업적·등급): 화면 위 가운데 작은 띠, 실제 시간으로 2.8초씩 차례로 ---- */
function r37Toast(ic, head, body) { R37.tq.push([ic, head, body]); if (!R37.tt) r37ToastNext(); }
function r37ToastNext() { const q = R37.tq.shift(); let el = document.getElementById('r37t'); if (!q) { R37.tt = 0; if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'r37t'; (typeof ov !== 'undefined' && ov ? ov : document.body).appendChild(el); }
  if (typeof SHOT !== 'undefined' && SHOT) { R37.tt = setTimeout(r37ToastNext, 50); return; }
  el.innerHTML = uiFix(`<i>${q[0]}</i><div><b>${esc(q[1])}</b><small>${q[2]}</small></div>`); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  R37.tt = setTimeout(() => { el.classList.remove('on'); R37.tt = setTimeout(r37ToastNext, 350); }, 2800); }

/* ---- CSS(창 안은 .sk-pn 을 앞에 붙여 어두운 테마를 이김) ---- */
const R37CSS = '#r37t{position:absolute;left:50%;bottom:calc(17% + 12px);transform:translate(-50%,40px);z-index:6;display:flex;gap:8px;align-items:center;max-width:min(92vw,420px);padding:7px 14px 7px 10px;border-radius:12px;background:linear-gradient(#3a2c1e,#2a2016);border:2px solid #e0bb72;box-shadow:0 4px 14px rgba(0,0,0,.45);color:#fff3dc;font:700 13px system-ui;pointer-events:none;opacity:0;transition:transform .35s,opacity .35s}'
  + '#r37t.on{transform:translate(-50%,0);opacity:1}#r37t i{font-style:normal;font-size:24px}#r37t b{display:block;color:#ffd166;font-size:13.5px}#r37t small{display:block;font-weight:600;font-size:11.5px;color:#e8dcc8}@media (min-height:700px) and (min-width:1100px){#r37t{max-width:680px;padding:12px 24px 12px 16px;gap:12px;font-size:19px;border-width:3px}#r37t i{font-size:44px}#r37t b{font-size:23px}#r37t small{font-size:17px}}'
  + '.sk-pn .r37two{grid-template-columns:minmax(250px,1fr) 1.55fr;gap:10px}.sk-pn .r37top{display:flex;gap:10px;align-items:center;margin:0 0 6px}.sk-pn .r37rk{flex:none;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(#ffe7a8,#e0a440);border:3px solid #fff3c8;box-shadow:0 0 10px #ffd16688;color:#5a3a12;line-height:1}.sk-pn .r37rk b{font-size:26px}.sk-pn .r37rk small{font-size:11px;margin-top:-14px}'
  + '.sk-pn .r37ti{color:#ffd98a;font-weight:800;font-size:13px}.sk-pn .r37fth{color:#d8ecff;font-size:12.5px}.sk-pn .r37fth b{color:#fff;font-size:15px}.sk-pn .r37nx{border-radius:10px;padding:6px 9px;margin:0 0 6px;background:rgba(255,209,102,.13);border:1.5px solid #e0bb72;color:#ffe9b8;font-size:13px;line-height:1.35}.sk-pn .r37nx b{font-size:14.5px;color:#fff3dc}.sk-pn .r37nx small{color:#e8d2a8;font-size:11.5px}'
  + '.sk-pn .r37bar{height:7px;border-radius:4px;background:rgba(0,0,0,.35);overflow:hidden;margin:3px 0}.sk-pn .r37bar b{display:block;height:100%;border-radius:4px}.sk-pn .r37sel{border-radius:10px;padding:6px 9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);font-size:12.5px;color:#e8dcc8}.sk-pn .r37sel b{color:#fff3dc}'
  + '.sk-pn .r37rw{display:flex;flex-wrap:wrap;gap:3px 10px;margin:3px 0 2px;font-size:12px}.sk-pn .r37rw span{white-space:nowrap}.sk-pn .r37hint{display:block;color:#cbb89a;font-size:11px;margin-top:1px}.sk-pn .r37sel .sk-b{margin:3px 0 0;padding:5px 12px}'
  + '.sk-pn .r37g{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.sk-pn .r37c{position:relative;border-radius:9px;padding:3px 4px 2px;min-height:52px;cursor:pointer;background:rgba(0,0,0,.28);border:1.5px solid rgba(255,255,255,.14);color:#bfae94;display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.12}'
  + '.sk-pn .r37c b{position:absolute;left:4px;top:2px;font-size:10px;color:#8a7458}.sk-pn .r37c span{font-size:17px;line-height:1.2}.sk-pn .r37c small{font-size:10.5px;font-weight:700;color:inherit}.sk-pn .r37c em{font-style:normal;font-size:9.5px;color:#9fc4e0;margin-top:1px;white-space:nowrap}.sk-pn .r37c i{position:absolute;right:3px;top:1px;font-style:normal;font-size:11px}'
  + '.sk-pn .r37c.ok{background:rgba(122,184,90,.22);border-color:#7ab85a;color:#e8f6dc}.sk-pn .r37c.clm{background:rgba(255,209,102,.22);border-color:#ffd166;color:#fff3dc;box-shadow:0 0 8px #ffd16688}.sk-pn .r37c.now{border-color:#ffd166;border-style:dashed;color:#fff3dc}.sk-pn .r37c.on{outline:2.5px solid #9fe4ff;outline-offset:1px}'
  + '@media (max-height:560px){.sk-pn .r37two{grid-template-columns:minmax(220px,.9fr) 1.6fr;gap:8px}.sk-pn .r37c{min-height:44px;padding:2px 3px 1px}.sk-pn .r37c span{font-size:14px}.sk-pn .r37c small{font-size:9.5px}.sk-pn .r37c em{font-size:8.5px}.sk-pn .r37rk{width:48px;height:48px}.sk-pn .r37rk b{font-size:20px}.sk-pn .r37nx{padding:4px 8px;font-size:12px;margin-bottom:4px}.sk-pn .r37nx b{font-size:13px}.sk-pn .r37top{margin-bottom:4px}.sk-pn .r37sel{padding:4px 8px}.sk-pn .r37rw{font-size:11px}.sk-pn .r37w .sk-acts .sk-b{padding:4px 9px;font-size:12px}.sk-pn .r37sel .sk-b{padding:3px 10px;font-size:12px}.sk-pn .r37hint{display:inline;margin-left:4px}.sk-pn .r37ti{font-size:12px}}'
  + '.sk-pn .r37row{display:flex;gap:8px;align-items:center;margin:4px 0 6px;padding:5px 9px;border-radius:10px;background:rgba(255,209,102,.12);border:1.5px solid #e0bb72;color:#ffe9b8;font-size:12.5px;line-height:1.3}.sk-pn .r37row .f{flex:1;min-width:0}.sk-pn .r37row b{color:#fff3dc}.sk-pn .r37row .sk-b{flex:none;margin:0;padding:5px 10px}.sk-pn .r37tt{display:block;color:#b0702a;font-weight:800;font-size:11.5px}';
function r37Css() { if (document.getElementById('r37css')) return; const st = document.createElement('style'); st.id = 'r37css'; st.textContent = R37CSS + R37CSS2 + R37CSS3; document.head.appendChild(st); }

/* ---- 창 붙이기: render·bindPanel 감싸기 ---- */
const R37X = '<button class="sk-x" data-a="x" aria-label="닫기">✕</button>';
{ const f = render; render = function (arg) { try { r37Css(); } catch (e) {}
    if ((PANEL === 'lad' || PANEL === 'ach') && G && G.P) { panel.innerHTML = uiFix(PANEL === 'lad' ? ladHtml(R37X) : achHtml(R37X)); bindPanel(arg); return; }
    const r = f.apply(this, arguments); try { r37Post(); } catch (e) { console.warn(e); } return r; }; }
{ const f = bindPanel; bindPanel = function () { f.apply(this, arguments); const o = panel.onclick; panel.onclick = e => { const t = e.target.closest && e.target.closest('[data-a]'), a = t && t.dataset.a;
    if (a && a.startsWith('r37') && G && G.P) { r37Act(a, t); return; } return o && o.call(panel, e); }; }; }
function r37Act(a, t) { const P = G.P, i = +t.dataset.i;
  if (a === 'r37lad') { R37.sel = -1; openPanel('lad'); return; }
  if (a === 'r37ach') { openPanel('ach'); return; }
  if (a === 'r37sel') { R37.sel = i; render(); return; }
  if (a === 'r37clm') { ladClaim(i); render(); return; }
  if (a === 'r37g') { R37.g = t.dataset.k; render(); const r = panel.querySelector('.r37two>div:nth-child(2)'); if (r) r.scrollTop = 0; return; }
  if (a === 'r37ttl') { P.flags.ttl = t.dataset.k || ''; render(); return; }
  if (a === 'r37tn') { P.flags.wtint = t.dataset.k || ''; render(); return; }
  if (typeof r37LootAct === 'function') r37LootAct(a, t); }
/* 다른 창에 한 줄씩: 메뉴(단추 둘) · 여정(등급 줄) · 바람개비 표지(등급 줄) · 캐릭터(칭호) */
function ladRowHtml(P) { const L = ladLine(P); return `<div class="r37row"><div class="f"><b>${L[0]}</b><br><small>${L[1]}</small></div><button class="sk-b g" data-a="r37lad">${'보기'}</button></div>`; }
function r37Post() { const P = G && G.P; if (!P || !panel) return; const k = PANEL;
  if (k === 'menu') { const mg = panel.querySelector('.sk-mg'); if (mg && !mg.querySelector('[data-a="r37lad"]')) mg.insertAdjacentHTML('beforeend', uiFix(`<button class="sk-b" data-a="r37lad">🏅 ${'하늘 등급'}</button><button class="sk-b" data-a="r37ach">🎖 ${'업적'}</button>`)); }
  if ((k === 'jr' || k === 'travel') && endDone(P)) { const h3 = panel.querySelector('.sk-bx>h3'); if (h3 && !panel.querySelector('.r37row')) h3.insertAdjacentHTML('afterend', uiFix(ladRowHtml(P))); }
  if (k === 'jr' && !endDone(P)) { const h3 = panel.querySelector('.sk-bx>h3'); if (h3 && !panel.querySelector('.r37row')) h3.insertAdjacentHTML('afterend', uiFix(`<div class="r37row"><div class="f"><small>🎖 ${`업적 ${achCount()}/${ACH.length}`}</small></div><button class="sk-b" data-a="r37ach">${'보기'}</button></div>`)); }
  if (k === 'char') { const ti = r37Title(P), b = panel.querySelector('.sk-doll .bd b'); if (ti && b && !panel.querySelector('.r37tt')) b.insertAdjacentHTML('afterend', `<small class="r37tt">「${esc(ti)}」</small>`); }
  if (k === 'codex' && typeof r37Codex === 'function') r37Codex(); }
/* 단축키: L 하늘 등급 · H 업적(6-ui PKEY 표에 처음 한 번 더함) */
function r37Keys() { if (R37.keys || typeof PKEY === 'undefined') return; R37.keys = 1; if (!PKEY.KeyL) PKEY.KeyL = 'lad'; if (!PKEY.KeyH) PKEY.KeyH = 'ach'; }

/* ---- 매 프레임(여정 틱 앞): 기록 모으기 · 1초마다 업적 판정 · 처음 불러올 때 옛 기록 업적을 조용히 ---- */
{ const f = jrTick; jrTick = function (dt) { try { r37Tick(dt); } catch (e) { console.warn(e); } return f.apply(this, arguments); }; }
function r37Tick(dt) { const P = G.P; if (!P) return; r37Keys(); r37Css();
  if (R37.ldP !== P) { R37.ldP = P; R37.ldT = 0; R37.ck = 0; R37.acc = null; }
  R37.ldT += dt; if (R37.ldT < 3) return;
  if ((R37.ck -= dt) > 0) return; R37.ck = 1;
  const F = r37F(P), wb = typeof wkWeek === 'function' ? wkWeek(P).best || 0 : 0; if (wb > (F.wkMax || 0)) F.wkMax = wb;
  const r = ladRank(P); if (F.rk == null) F.rk = r; else if (r > F.rk) { F.rk = r; if (endDone(P)) { r37Toast('🏅', `하늘 등급 ${r}`, ladClaimN(P) ? `🎁 ${'받을 보상이 있어요 · 메뉴 → 하늘 등급'}` : ''); sfx('lvl'); } }
  achCheck(P.flags.achV !== 1); }

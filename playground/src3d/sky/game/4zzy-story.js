/* 4zzy-story.js — 만남의 선택이 길을 바꿈(12/9 r45 블라인드 '만남은 버프 둘 중 고르기라 이야기가 얕음' + BK '스토리 라인대로').
   만남(4zzo-rgrind.js RGE)에서 고른 답마다 '이야기 실': 바로 다음 싸움 칸 하나의 목표가 그 인물의 부탁으로 바뀌고(지도에 그 이름으로 보임),
   그 칸에 들어가면 인물의 한 줄, 그 층 우두머리 앞에서 맺음 한 줄. 능력치 효과는 그대로 + 이어지는 싸움 하나.
   #skydebug-storyoff 로 끔. */
const STY = { off: /storyoff/.test(location.hash),
  T: { /* 만남 id: [답0, 답1] — k: 목표 종류(4zzo RGO), n: 칸 이름, d: 설명, go: 들어갈 때 한 줄, bs: 우두머리 앞 한 줄 */
    dlme: [{ k: 'knock', n: '씨앗 바람 태우기', d: '적을 섬 밖으로 날리면 씨앗도 함께 날아가요', go: '씨앗은 멀리 갈수록 좋아. 크게 날려 줘!', bs: '들메의 씨앗이 우두머리 둘레에 내려앉았어요' },
      { k: 'pillar', n: '민들레 우물 지키기', d: '마을 우물을 적이 갉아요. 끝까지 지켜 줘요', go: '차값은 우물로 갚아 주게. 저 녀석들이 자꾸 갉아 대.', bs: '우물을 지킨 소식이 바람을 타고 먼저 와 있어요' }],
    sol: [{ k: 'crumble', n: '첫 이음꾼의 다리', d: '이야기 속 무너지는 다리. 금 간 땅으로 적을 몰아요', go: '바로 여기야. 첫 이음꾼이 다리를 끊고 적을 떨어뜨린 곳.', bs: '솔바람: 「이야기의 끝은 네가 쓰는 거야.」' },
      { k: 'knock', n: '길목 비우기', d: '솔바람이 알려 준 길목. 적을 날려 길을 열어요', go: '금화는 받았으니 길도 알려 주지. 저 길목만 비우면 돼.', bs: '솔바람이 알려 준 지름길로 우두머리 앞에 닿았어요' }],
    dae: [{ k: 'gust', n: '다시 도는 풍차 바람', d: '풍차가 돌아 센 바람 띠가 생겼어요. 바람 쪽으로 쳐요', go: '날개가 돈다! 이 바람을 써 먹게.', bs: '풍차 바람이 등을 밀어 줘요' },
      { k: 'herd', n: '기름 냄새 따라온 떼', d: '톱니 기름 냄새에 떼가 몰려와 달아나요. 놓치지 마요', go: '기름 냄새를 맡고 녀석들이 몰려와. 하나도 놓치지 말게!', bs: '대들보: 「톱니는 멈춰도 바람은 안 멈춰.」' }],
    erle: [{ k: 'pillar', n: '얼레의 짐수레 지키기', d: '얼레의 짐수레를 적이 갉아요. 끝까지 지켜요', go: '짐수레 좀 지켜 줘! 녀석들이 물건을 노려.', bs: '얼레의 물건이 희미하게 빛나요' },
      { k: 'knock', n: '얼레가 말한 낭떠러지', d: '얼레가 알려 준 낭떠러지로 적을 날려요', go: '여기 끝이 가팔라. 밀면 그냥 날아가지.', bs: '얼레: 「살아서 다시 와. 외상값 받아야 하니까.」' }],
    datj: [{ k: 'gust', n: '풀린 닻줄 바람길', d: '풀린 배들이 바람길을 열었어요. 바람 쪽으로 쳐요', go: '배들이 풀리니 바람길이 열렸어! 타고 가.', bs: '닻줄: 「지름길 끝에 녀석이 있어. 조심해.」' },
      { k: 'herd', n: '그물 빠져나간 떼', d: '그물에서 빠져나간 떼가 달아나요. 잡아요', go: '그물 구멍으로 녀석들이 빠져나갔어! 잡아 줘.', bs: '고쳐 놓은 그물이 항구를 지켜요' }] } };
function styPick() { const N = rnNodes(), A = rnAvail().filter(n => n.t === 'fight'); if (A.length) return A[Math.floor(rnRand() * A.length)];
  const cur = N[RN.S.at]; return N.find(n => n.t === 'fight' && cur && n.r > cur.r && !(RN.S.path[RN.S.f] || []).includes(n.id)) || null; }
function styApply(e, i) { const t = STY.T[e.id] && STY.T[e.id][i], S = RN.S; if (!t || !S) return ''; const n = styPick(); if (!n) return '';
  n.obj = rgObjFill({ k: t.k }, S.f); n.obj.n = t.n; n.obj.d = t.d; n.obj.who = e.who; n.obj.pk = STY.P && STY.P[e.id]; n.obj.go = t.go; n.obj.st = 1;
  (S.styB || (S.styB = {}))[S.f] = t.bs; if (RN.ui) RN.ui.styN = { n: t.n, d: t.d, k: t.k, go: t.go }; return t.n; }
RGE.forEach(e => e.a.forEach((a, i) => { const f = a[1]; a[1] = function (S) { const r = f.apply(this, arguments); if (STY.off) return r; try { styApply(e, i); /* 다음 싸움은 아래 상자(rnRender)로 보임 */ } catch (err) { console.warn(err); } return r; }; }));
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments); if (STY.off || RN.sim) return r; try { const S = RN.S; if (n && n.obj && n.obj.st && RN.room && RN.room.obj) Object.assign(RN.room.obj, { n: n.obj.n, d: n.obj.d, st: 1 });
    if (n && n.obj && n.obj.st && n.obj.go) later(.6, () => { const k = n.obj.pk; if (k && typeof talkBubble === 'function' && !(typeof SHOT !== 'undefined' && SHOT)) talkBubble(k, `「${n.obj.go}」`, { name: n.obj.who, dur: 4200 }); else say(`${n.obj.who}: 「${n.obj.go}」`, '#cfe8ff'); });
    if (n && n.t === 'boss' && S.styB && S.styB[S.f]) later(3.2, () => say(S.styB[S.f], '#cfe8ff')); } catch (e) { } return r; }; }
if (/skydebug/.test(location.hash)) window.__sty = { show: id => rnShow('event', { ev: RGE.find(e => e.id === id) }), node: () => { const n = rnNodes().find(n => n.obj && n.obj.st); return n && n.id; } };
/* 12/9 r46 '만남은 초상 없는 글 상자', '고른 결과가 안 보임': 왼쪽에 인물 초상(대화창 그림), 답을 고르면 '다음 싸움' 상자(목표 그림·이름·설명) */
STY.P = { dlme: 'chief1-deulme', sol: 'storyteller', dae: 'chief2-daedeulbo', erle: 'merchant-eolle', datj: 'chief3-datjul' }; /* 만남 id로(번역된 이름으로 고르지 않음) */
function styPort(id) { return STY.P[id] || null; }
if (typeof TKFOC !== 'undefined') Object.assign(TKFOC, { storyteller: '50% 64%', 'chief1-deulme': '50% 36%', 'chief2-daedeulbo': '50% 36%', 'chief3-datjul': '50% 36%', 'merchant-eolle': '50% 38%' }); /* 게임 속 3D 초상(4zzs-art ci_*)의 얼굴 자리 */
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments), U = RN.ui; if (STY.off || !U || U.k !== 'event' || !U.ev || !U.ev.story) return r; try { styCss();
    const box = panel.querySelector('.rn'), k = styPort(U.ev.id); if (!box || box.classList.contains('sty')) return r; box.classList.add('sty');
    if (k && typeof tkImg === 'function') { const src = (tkImg(k) || {}).src || tkSrc(k); const bd = document.createElement('div'); bd.className = 'sty-body'; while (box.firstChild) bd.appendChild(box.firstChild); box.appendChild(bd); box.insertAdjacentHTML('afterbegin', `<div class="sty-pic" style="background-image:url('${src}');background-position:${(TKFOC[k] || '50% 30%').replace(/\d+%$/, v => Math.max(0, parseInt(v) - 20) + '%')}"></div>`); }
    if (U.res == null) { const row = box.querySelector('.rn-row'); if (row) row.insertAdjacentHTML('afterend', `<div class="sty-hint">고른 답이 다음 싸움 하나를 바꿔요</div>`); }
    else if (U.styN) { const m = box.querySelector('.rn-msg'); if (m) { m.insertAdjacentHTML('afterend', `<div class="sty-next"><small>다음 싸움</small><b>${rnEsc(U.styN.n)}</b><span>${rnEsc(U.styN.d)}</span><i>${rnEsc(U.ev.who)}: 「${rnEsc(U.styN.go)}」</i></div>`); } }
  } catch (e) { console.warn(e); } return r; }; }
function styCss() { if (document.getElementById('sty-css')) return; const st = document.createElement('style'); st.id = 'sty-css'; st.textContent = `.sk-pn .rn.sty{position:relative;min-height:300px}.sk-pn .rn.sty .sty-body{margin-left:224px}
.sk-pn .rn.sty .sty-pic{pointer-events:none;position:absolute;left:0;top:0;bottom:0;width:214px;background-size:cover;background-color:#2a2420;border-radius:10px 0 0 10px;-webkit-mask-image:linear-gradient(90deg,#000 70%,transparent);mask-image:linear-gradient(90deg,#000 70%,transparent)}
.sk-pn .rn.sty .sty-hint{margin-top:10px;font-size:13px;color:#8fd0ff}
.sk-pn .rn.sty .sty-next{margin:12px 0 4px;padding:10px 14px;border:1.5px solid #8fd0ff;border-radius:9px;background:#1d3348;display:flex;flex-direction:column;gap:3px;max-width:560px}
.sk-pn .rn.sty .sty-next small{font-size:12px;color:#8fd0ff}.sk-pn .rn.sty .sty-next b{font-size:19px;color:#dff1ff}.sk-pn .rn.sty .sty-next span{font-size:13.5px;color:#c9d2db}.sk-pn .rn.sty .sty-next i{font-style:normal;font-size:13px;color:#a9c4dc;margin-top:3px}
@media (max-width:900px){.sk-pn .rn.sty{min-height:0}.sk-pn .rn.sty .sty-body{margin-left:112px}.sk-pn .rn.sty .sty-pic{width:112px}.sk-pn .rn.sty .sty-next b{font-size:15px}}`; document.head.appendChild(st); }

/* ---------- 엔딩 (BK 12/10 '이 게임 엔딩이 있나? 엔딩 만들고 합쳐') ----------
   전에는 7장 마지막 의뢰를 끝내면 글 두 줄짜리 '끝' 창 하나뿐이었다. 웹 정식판(1~7장 전부 무료)에 맞춰 엔딩을 4장면으로 늘린다.
   1) 큰바람이 풀림(제목 그림 바탕)  2) 그 뒤의 섬들(장 우두머리 7개 그림 + 섬마다 한 줄)  3) 당신의 여정(직업 그림·레벨·시간·처치)  4) 만든 곳 + 엔딩 뒤 할 거리.
   여정 창에 '엔딩 다시 보기'. 글은 짧게, 그림 위주. 휴대폰·PC, 한국어·영어 같은 규칙(영어는 i18n/extra.tsv). #skydebug-finoff 이면 예전 창. */
const FIN = { p: 0, off: DEBUG && /finoff/.test(location.hash), bound: 0 };
const FIN_ISL = [
  ['heron', '민들레 섬', '민들레 씨앗이 다시 바람을 타고 이웃 섬까지 날아가요.'],
  ['creaker', '녹슨 풍차 군도', '풍차들이 제 방향으로 돌고, 방앗간에 밀가루 냄새가 돌아왔어요.'],
  ['rustship', '닻 내린 항구', '묶여 있던 비행선들이 돛을 펴고 첫 짐을 싣고 떠났어요.'],
  ['oldtree', '거꾸로 숲', '거꾸로 자라던 나무들이 하늘 쪽으로 새 가지를 내밀어요.'],
  ['whale', '번개 둥지', '번개는 이제 등대 불만 켜고, 둥지는 조용히 잠들었어요.'],
  ['gatekeeper', '가라앉는 옛 도읍', '가라앉던 옛 도읍이 멈춰 섰어요. 종탑이 다시 시간을 알려요.'],
  ['windlord', '첫바람 언덕', '첫 이음꾼은 바람 속으로 흩어지며, 이제 길은 당신 것이라고 말했어요.']];
const finLast = () => !!(G && G.Wd && G.P && G.P.flags.windlord && (G.Wd.ch === 7 || FIN.again));
function finImg(k, sz) { return `<img src="${IMG}ci_${k}.webp?v=__ASSETV__" alt="" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover;border:3px solid #ffd166;background:#2a2018">`; }
function finCss() { if (document.getElementById('fin-css')) return; const st = document.createElement('style'); st.id = 'fin-css';
  st.textContent = '.sk-pn:has(.sk-fin){background:radial-gradient(ellipse at center,rgba(20,14,8,.55),rgba(8,6,4,.92))!important;backdrop-filter:blur(3px)} .sk-fin h3{font-size:22px;color:#ffe2a0;letter-spacing:.5px} .sk-fin p{line-height:1.65}'; document.head.appendChild(st); }
function finDots() { return `<div style="display:flex;gap:6px;justify-content:center;margin:10px 0 2px">${[0, 1, 2, 3].map(i => `<i style="width:8px;height:8px;border-radius:50%;background:${i === FIN.p ? '#ffd166' : 'rgba(255,255,255,.25)'}"></i>`).join('')}</div>`; }
function finNext(t) { return `<button class="sk-b p" data-fin="n">${t}</button>`; }
function finHtml() { const P = G.P, p = FIN.p, box = 'class="sk-bx sk-fin" style="max-width:760px;width:94vw;text-align:center;font-size:15.5px"'; finCss();
  if (p === 0) { const E = CHX[7].end;
    return `<div ${box}><div style="margin:-6px -6px 10px;height:min(300px,38vh);border-radius:12px;background:url(${IMG}title-key.webp?v=__ASSETV__) center 35%/cover;box-shadow:inset 0 -60px 50px -20px rgba(20,14,8,.9)"></div><h3 style="font-size:24px">${E[0]}</h3><p>${E[1]}</p><p>${E[2]}</p>${finDots()}${finNext('그 뒤의 섬들')}</div>`; }
  if (p === 1) return `<div ${box}><h3>그 뒤의 섬들</h3><div style="display:grid;grid-template-columns:1fr;gap:6px;text-align:left;max-height:58vh;overflow:auto">${FIN_ISL.map((r, i) => `<div style="display:flex;gap:10px;align-items:center;padding:4px 6px;border-radius:10px;background:rgba(255,255,255,.04)">${finImg(r[0], 52)}<div style="min-width:0"><b style="color:#ffd98a">${i + 1}장 · ${r[1]}</b><br><small style="color:#e8dcc8">${r[2]}</small></div></div>`).join('')}</div>${finDots()}${finNext('당신의 여정')}</div>`;
  if (p === 2) { const mins = Math.round((P.play || 0) / 60), hh = Math.floor(mins / 60), mm = mins % 60;
    const row = (k, v) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 2px;border-bottom:1px solid rgba(255,255,255,.08)"><span style="color:#cbb89a">${k}</span><b>${v}</b></div>`;
    return `<div ${box}><h3>당신의 여정</h3><div style="display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap">${finImg(P.cls, 110)}<div style="min-width:220px;text-align:left">`
      + row('직업', CLASSES[P.cls].name) + row('도달 레벨', lvT(P.lv)) + row('플레이 시간', LANG === 'en' ? (hh ? hh + 'h ' : '') + mm + 'm' : (hh ? hh + '시간 ' : '') + mm + '분') + row('쓰러뜨린 밑것들', (P.kills || 0).toLocaleString() + '마리') + row('이은 섬', '일곱 섬 모두')
      + `</div></div><p style="margin-top:10px;color:#ffd98a;font-weight:700">끊어진 길을 끝까지 이어 줘서 고마워요, 이음꾼.</p>${finDots()}${finNext('마치며')}</div>`; }
  return `<div ${box}><h3>끊어진 하늘</h3><p style="color:#e8dcc8;margin:2px 0">만든 곳 · 5락실 (5raksil.com)</p><p style="color:#8a7458;font-size:12.5px;margin:2px 0">그림 일부는 AI 도구로 만든 뒤 다듬었어요.</p>`
    + `<div style="margin:12px auto 4px;max-width:420px;text-align:left;padding:8px 12px;border-radius:10px;background:rgba(255,214,120,.1)"><b style="color:#ffd98a">엔딩 뒤에도 바람은 불어요</b><ul style="margin:6px 0 0 18px;padding:0;color:#e8dcc8;font-size:13.5px;line-height:1.6"><li>난이도 「먹구름」: 7장 우두머리를 다시 깨면 다음 단계</li><li>떠도는 섬: 항로 지도 2장을 드렸어요</li><li>바람탑 · 어둠 굴 · 하루 의뢰</li></ul></div>`
    + `${finDots()}<button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }
function finBind() { if (FIN.bound || !panel) return; FIN.bound = 1;
  panel.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-fin]'); if (!t) return; e.stopPropagation(); e.preventDefault();
    if (t.dataset.fin === 'n') { FIN.p = Math.min(3, FIN.p + 1); sfx('ui'); render(); }
    else if (t.dataset.fin === 'again') { FIN.again = 1; openPanel('end'); } }, true); }
{ const end0 = endHtml; endHtml = function () { if (FIN.off || !finLast()) return end0(); finBind(); if (PANEL !== 'end') FIN.p = 0; G.P.flags.finSeen = 1; return finHtml(); }; }
{ const open0 = openPanel; openPanel = function (k, arg) { if (k === 'end') FIN.p = 0; else FIN.again = 0; return open0(k, arg); }; }
{ const jr0 = jrHtml; jrHtml = function (X) { const h = jr0(X); if (FIN.off || !G.P || !G.P.flags.windlord) return h; finBind();
    const i = h.lastIndexOf('<button class="sk-b p" data-a="x">'); if (i < 0) return h; /* 번역 글자로 찾지 않음 */
    return h.slice(0, i) + '<button class="sk-b g" data-fin="again">' + '엔딩 다시 보기' + '</button> ' + h.slice(i); }; }

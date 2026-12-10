/* ---------- 스토어 사진 모드 (12/7 sky-store · 스팀 체크리스트 6 스크린샷)
   디버그(#skydebug)에서만 __sky.shotMode(1)로 켠다. 보통 HUD(생명·바람·기술 칸·작은 지도·할 일)는 그대로 두고
   사진에 남으면 안 되는 것만 안 그린다: 처음 안내 줄(1/4 …), 친구 도전 알약, 날리기 다음 순위 줄('6위까지 12m'),
   의견 보내기 권유·순위 참가 권유 알약(.sk-fbchip), 떠 있는 알림 말풍선. 저장 값은 바꾸지 않는다(끄면 그대로 돌아옴). ---------- */
let SHOT = 0;
function shotMode(on) { SHOT = on ? 1 : 0; ov.classList.toggle('skshot', !!SHOT); if (SHOT) { if (typeof TCH !== 'undefined') TCH.pill = null; if (G) { G.msg = []; } } return SHOT; }
{ const f = tutDraw; tutDraw = function () { if (SHOT) return; return f.apply(this, arguments); }; }
{ const f = tchDraw; tchDraw = function () { if (SHOT) return; return f.apply(this, arguments); }; }
{ const f = tdrHint; tdrHint = function () { if (SHOT) return ''; return f.apply(this, arguments); }; }
/* r26 스토어 03 '보스 위에 흐린 「바람 엮기!」 안내 상자': 사진 모드에선 새 알림(안내·적 설명·도움말)을 아예 안 띄움 */
{ const f = say; say = function () { if (SHOT) return; return f.apply(this, arguments); }; }
{ const f = fbNudge; fbNudge = function () { if (SHOT) return; return f.apply(this, arguments); }; }
{ const f = css; css = function () { const r = f.apply(this, arguments); const st = document.createElement('style'); st.textContent = '.sk-ov.skshot .sk-fbchip{display:none!important}'; document.head.appendChild(st); return r; }; }
/* 순위 참가 권유 알약이 창이 열린 채로 생기면 창 위에 겹쳐 보였음(chipHide는 창 열 때만 부름) → 만들자마자 한 번 더 */
{ const f = rkNudge; rkNudge = function () { const r = f.apply(this, arguments); chipHide(); return r; }; }
/* r22 스토어 01 '창고 이름표가 오른쪽 끝에서 잘리고 위아래 검은 띠': 사진 모드에서만 큰 날리기 장면 동안 영화 띠·마을 이름표(창고·우물)를 안 그림.
   스토어 08: 엽서 창이 열려 있으면 오른쪽 할 일 줄의 날리기 안내(긴 글)가 창 가장자리에 잘려서 사진 모드에선 뺌. 보통 놀이는 그대로 */
{ const f = tmoBars; tmoBars = function () { if (SHOT) return; return f.apply(this, arguments); }; }
{ const f = drawTownMarks; drawTownMarks = function () { if (SHOT && tossMo()) return; return f.apply(this, arguments); }; }
{ const f = tdTrack; tdTrack = function () { if (SHOT && PANEL) return null; return f.apply(this, arguments); }; }

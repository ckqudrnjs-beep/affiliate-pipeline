/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 화면 모서리 표. 지도(누르는 자리·서는 자리)는 그림 배치가 곧 지도라서 붙이는 쪽에 있다:
   밭 farmPc 800×450·farmPhone 440×940 = teotbat-skin.js, 장터 marketPc 800×456·marketPhone 432×936 = teotbat-mkskin.js */
(function(){
'use strict';
// ───────── 화면 모서리 표(장터·밭 공통). 왼쪽 위에서 잰 값, 오른쪽·아래에 붙는 것은 음수
const UI={pc:{day:[8,8],btn:{r:8,y:8,w:26,h:28,gap:3},dock:[8,-8],guests:[-8,-8,132,47,5]},phone:{day:[8,8],btn:{r:8,y:8,w:38,h:36,gap:6},dock:[8,-8],guests:[-8,-8,150,47,5]}};
window.TBMap={T:24,W:48,H:40,UI};
})();

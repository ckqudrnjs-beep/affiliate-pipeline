/* 감독관 1회째 막는 문제(12/13): 쓰러짐 화면에서 '바로 끼기' 장비 알약·순위 알약이 '탭: 다시 일어나기' 위를 덮고,
   누르면 글씨와 달리 다시 일어나기가 실행되던 것. 쓰러져 있는 동안은 떠 있는 알약을 숨기고 새 알약도 만들지 않는다
   (G.upIt 은 그대로 두어 일어난 뒤에 뜬다). */
{ const f = chipHide; chipHide = function () { const r = f.apply(this, arguments); if (G && G.P && G.P.dead) for (const e of ov.querySelectorAll('.sk-upchip,.sk-fbchip')) e.style.visibility = 'hidden'; return r; }; }
{ const f = upChipTick; upChipTick = function () { if (G && G.P && G.P.dead) { chipHide(); return; } return f.apply(this, arguments); }; }

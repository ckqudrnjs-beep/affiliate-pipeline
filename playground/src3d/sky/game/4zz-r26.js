/* ---------- r26 (PC 블라인드 평가 r25: '적 이름판 1080p에서 약 12px' · '정예가 까만 실루엣') ----------
   1) 정예 이름판·역할 이름판 글씨: PC는 화면 HUD 배율(hudK × 설정 글자 크기)을 따라 1920×1080·글자 100%에서 16px(125%면 20px). 휴대폰은 그대로.
      r26NpPx() = PC 화면 글씨 px(휴대폰은 0), r26RoleK() = 지금 그리기 변환에서 역할 이름판 10px 바탕에 곱할 배율.
   2) 정예 표: 체력 막대 왼쪽에 정예 빛깔 작은 왕관(eliteCrown). 몸 밝히기는 4zs-clear.js mobIm, 정예 빛깔 테는 4zq-hero.js eliteRim. */
function r26NpPx() { return TOUCH.on ? 0 : 10.7 * hudK(lay.cw, lay.ch) * optUi(); }
function r26RoleK() { if (TOUCH.on) return 1; const T = x.getTransform(), a = Math.hypot(T.a, T.b) / lay.dpr || 1; return Math.max(1, r26NpPx() / (10 * a)); }
/* (X, Y) = 체력 막대 왼쪽 끝·가운데(그리기 좌표), col = 정예 빛깔 */
function eliteCrown(X, Y, col) { const k = TOUCH.on ? 1 : Math.min(1.5, r26RoleK()), s = 4.6 * k, cx = X - s * 1.25, cy = Y; x.save(); x.lineJoin = 'round'; x.beginPath();
  x.moveTo(cx - s, cy + s * .7); x.lineTo(cx - s, cy - s * .55); x.lineTo(cx - s * .45, cy - s * .05); x.lineTo(cx, cy - s * .9); x.lineTo(cx + s * .45, cy - s * .05); x.lineTo(cx + s, cy - s * .55); x.lineTo(cx + s, cy + s * .7); x.closePath();
  x.fillStyle = col; x.strokeStyle = 'rgba(20,14,10,.9)'; x.lineWidth = 1.6 * k; x.stroke(); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(cx, cy + s * .2, s * .22, 0, TAU); x.fill(); x.restore(); }

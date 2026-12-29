/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 실행 환경 한 곳: 주소 뒤 옵션과 '가벼운 그림(휴대폰)' 판정. ?low=1 이면 PC 에서도 휴대폰 그림으로 확인.
export const QS = new URLSearchParams(location.search);
export const LOW = QS.has('low') || (matchMedia('(pointer: coarse)').matches && !QS.has('high'));

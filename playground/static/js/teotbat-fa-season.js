/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 계절 날짜표 하나: 밭과 장터가 같이 쓴다. art.js 보다 먼저 불러도, 나중에 불러도 된다.
   SEASON.at(날) → { snow 눈 덮임 0~1, frost 가지·지붕 눈 0~1, grow 초록 0~1, dry 누런 풀 0~1, wet 젖은 흙 0~1, bloom 매화 0~1, azalea 진달래·개나리 0~1,
     cherry 벚꽃 0~1, leaf 새잎 0~1, petals 꽃잎 수, drip 낙숫물, weather '' | 'snow' | 'rain', market 장날이면 1, label '초여드레' … } */
(function (G) {
'use strict';
const KEY = {
  1:  { snow: 1,   frost: 1,   grow: 0,   dry: .2, wet: 0,  bloom: 0,   azalea: 0,   cherry: 0,  leaf: 0,   petals: 0,  drip: 0, weather: 'snow' },
  3:  { snow: .8,  frost: .85, grow: 0,   dry: .5, wet: .1, bloom: .1,  azalea: 0,   cherry: 0,  leaf: 0,   petals: 0,  drip: 0, weather: 'snow' },
  8:  { snow: .34, frost: .4,  grow: .22, dry: 1,  wet: .4, bloom: .42, azalea: 0,   cherry: 0,  leaf: 0,   petals: 4,  drip: 1, weather: '' },
  13: { snow: 0,   frost: 0,   grow: .5,  dry: .5, wet: 1,  bloom: .6,  azalea: .3,  cherry: 0,  leaf: .15, petals: 4,  drip: 1, weather: 'rain' },
  18: { snow: 0,   frost: 0,   grow: .8,  dry: .2, wet: .2, bloom: .85, azalea: .7,  cherry: .3, leaf: .5,  petals: 12, drip: 0, weather: '' },
  23: { snow: 0,   frost: 0,   grow: 1,   dry: 0,  wet: 0,  bloom: 1,   azalea: 1,   cherry: 1,  leaf: .9,  petals: 34, drip: 0, weather: '' },
  24: { snow: 0,   frost: 0,   grow: 1,   dry: 0,  wet: 0,  bloom: .9,  azalea: 1,   cherry: 1,  leaf: 1,   petals: 30, drip: 0, weather: '' },
}, D = Object.keys(KEY).map(Number), MARKET = [3, 8, 13, 18, 23];
const dayName = n => { const U = ['', '하루', '이틀', '사흘', '나흘', '닷새', '엿새', '이레', '여드레', '아흐레']; return n === 10 ? '열흘' : n === 20 ? '스무날' : n === 30 ? '그믐' : ['초', '열', '스무'][Math.floor(n / 10)] + U[n % 10]; };
const memo = {};
const at = day => { day = Math.max(1, Math.min(24, Math.round(day))); if (memo[day]) return memo[day]; let i = 0; while (i < D.length - 2 && D[i + 1] <= day) i++; const a = KEY[D[i]], b = KEY[D[i + 1]], q = Math.min(1, (day - D[i]) / (D[i + 1] - D[i])), r = { day, label: dayName(day), market: MARKET.includes(day) ? 1 : 0 }; for (const k in a) r[k] = typeof a[k] === 'number' ? Math.round((a[k] + (b[k] - a[k]) * q) * 100) / 100 : (KEY[day] || {})[k] || (k === 'weather' && day < 4 ? 'snow' : ''); r.petals = Math.round(r.petals); return memo[day] = r; };
G.SEASON = { KEY, at, dayName, MARKET };
})(window);

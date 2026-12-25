/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 큰 인물 대화: 허리까지 그린 사람이 상자 위로 솟는다. ui.js 다음에 읽는다.
   FarmArt.Win.talk(g, 초, 폭, 높이, { who, name, mood, text, t0 말 시작, moodT 표정이 바뀐 때, speed, side, bust }) → [{id:'next',…}]
   bust 0 이면 상자만(그 사람이 이미 크게 화면에 있는 장면: 버스·감자밭).
   side 1 이면 사람이 오른쪽에 선다. 인물 그림은 Portraits.bust, 없으면 예전 Win.dialog 로 넘어간다.
   FarmArt.SCREENS.talk(kind, { bg:'field'|'market'|장면 이름(v 로 갈래), who, mood, text, day }) : 시험 화면 */
(function (G) {
'use strict';
const F = G.FarmArt, { P, C, Px, TXT: T } = F, { rr, cache } = F._, memo = (k, f) => cache[k] || (cache[k] = f());
const NAME = { me: '나', halmae: '할머니', halmae_home: '할머니', sunja: '순자 할머니', manseok: '국밥집 만석', mikyung: '생선 미경', bonggu: '뻥튀기 봉구', doyun: '도윤', jiyoung: '지영', junho: '준호', jeongho: '버스 기사 정호', yawn: '하품하는 청년' };
/* 할머니(halmae)는 전화기가 없는 그림이 기본. 통화 장면에서만 { phone:1 } */
/* 다음 표시: 새싹 */
const next = () => memo('tknx', () => { const s = new Px(15, 13), { rot, cap } = F._; s.part(cap(7, 6, 7, 11, .9, .9), P.leaf, { r: 1 }); s.part(rot(4, 4.4, 3.8, 2.1, .5), P.leaf, { r: 1, base: .7 }); s.part(rot(10.4, 4, 3.8, 2.1, -.5), P.lime, { r: 1, base: .7 }); return s.outline().cv(); });
F.Win.talk = (g, t, vw, vh, o = {}) => { const { who = 'halmae_home', mood = 'normal', text = '', t0 = 0, speed = 26, side = 0 } = o, name = o.name || NAME[who] || '손님', PT = G.Portraits; if (!PT || !PT.bustAt || (o.bust !== 0 && !PT.bust(who, mood, { phone: o.phone }))) return F.Win.dialog(g, t, vw, vh, { ...o, who, name });
  const ph = vh > vw, w = Math.min(vw - 12, 480), solo = o.bust === 0, h = solo ? (ph ? 96 : 72) : ph ? 108 : 92, x = Math.round((vw - w) / 2), y = vh - h - (ph ? 14 : 8), full = F.wrapT(text, w - 36), len = full.reduce((a, l) => a + l.length, 0), n = Math.floor((t - t0) * speed), on = n < len && n >= 0;
  if (!solo) { const b = PT.bustAt(who, mood, t, { phone: o.phone, talking: on, since: t - (o.moodT ?? t0) }), bx = side ? x + w - 176 : x - 6, by = y + 4 - 170 + b.dy;
  g.drawImage(b.c, 0, 0, b.c.width, 172, bx, by, b.c.width, 172); } g.drawImage(F.board(w, h, 0), x, y);
  const tg = F.tag(name); g.drawImage(tg, side ? x + w - 176 - tg.width - 2 : x + 14, y - 8); let c = 0; full.slice(0, 4).forEach((l, i) => { const m = l.slice(0, Math.max(0, n - c)); c += l.length; if (m) F.sayAt(g, m, x + 18, y + 18 + i * 20); }); if (!on && n > 0) g.drawImage(next(), x + w - 25, y + h - 20 + Math.floor(t * 3) % 2); return [{ id: 'next', x, y, w, h }]; };
const SAY = { halmae_home: '아이고, 안 보고도 왔네. 안 보고도 왔어.', halmae: '밥은 먹고 다니나. 땅은 안 도망간다.', sunja: '눈이 침침해서 말이야. 아이고, 됐어 됐어. 나중에 볼란다.', manseok: '국밥은 불 앞을 지키는 사람이 끓이는 거야.', mikyung: '아이고 배야, 그걸 소금으로 알았단 말이지?', bonggu: '귀 막아라, 뻥이오!', doyun: '이거 제가 키웠어요. 진짜예요.', jiyoung: '어제도 두 시간밖에 못 잤어요. 그래도 오니까 좋네요.', junho: '그, 그게 아니라요. 지나가다가 들렀어요.', jeongho: '마지막 차는 천천히 갑니다.', me: '할머니, 저 왔어요.', hatgp: '하늘에서 냉이가 오네. 허허, 모자에 담겼으니 내 거지.', party: '고마워요! 돌떡 나오면 갖다줄게요. 진짜로요!', bride: '애가 감기예요. 뜨끈한 거 먹여야 하는데, 매운 건 울어요.', uncle: '고맙습니다. 창가에 놔 드려야겠어요. 초록색이니까요.', sweet: '고구마 식어요, 식어. 껍질이 툭 터진 게 맛있는 거예요.', yawn: '요새 밥이 모래 같아요. 봄 타나 봐요. 쌉쌀한 거 없어요?' };
F.SCREENS.talk = (kind, o = {}) => { const S = o.bg && !/^(field|market|talk)$/.test(o.bg) && F.SCREENS[o.bg] ? F.SCREENS[o.bg](kind, { v: o.v, clean: 1 }) : o.bg === 'market' ? F.market(kind, { day: +(o.day || 8) }) : F.field(kind, { ...F.fieldDemo(+(o.day || 18)), noUI: 1 }), d = S.draw, who = o.who || 'halmae_home'; S.draw = (g, t, vw, vh, s) => { d.call(S, g, t, vw, vh, s); S.hits = F.Win.talk(g, t, vw, vh, { who, phone: +(o.phone || 0), mood: o.mood || 'smile', text: o.text || SAY[who], t0: +(o.t0 || 0), side: +(o.side || 0) }); }; return S; };
})(window);

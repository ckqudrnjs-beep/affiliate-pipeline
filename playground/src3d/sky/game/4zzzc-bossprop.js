// 12/9 블라인드 3차 '보스가 문·덤불 소품을 파고든다' → 살아 있는 큰 적(우두머리) 몸 둘레 소품은 옅게(0.22). PC·폰 같음. 끄개 BPROP.off
const BPROP = { off: 0 };
{ const f = propFade; propFade = function (o) { const r = f.apply(this, arguments); if (BPROP.off || !G || !G.mobs) return r;
  for (const q of G.mobs) { if (q.dead || !(q.r3B || q.boss || (q.D && (q.D.big || q.D.boss)))) continue; const R = Math.max(2.6, (q.r || 1) * 1.25 + 1.1) + (o.x + o.y > q.x + q.y ? 2 : 0); if (hyp(o.x - q.x, o.y - q.y) < R) return Math.min(r, .22); } /* 보스 앞쪽(화면 아래) 소품은 2칸 더 넓게 */ return r; }; }

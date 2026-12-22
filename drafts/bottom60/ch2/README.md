# 바닥부터 60일 2장 카드 초안 2026-12-18

API 묶음 작업(BK 12/17 '1~3번 먼저'). 기획 `docs/BOTTOM60_CH2_BRIEF.md`. **초안 — 게임에 연결하지 않았다**(사이트 배포 폴더 밖).
검사: `node tools/bottom60_lint.js --ch2 drafts/bottom60/ch2` → 통과.

- 만든 카드 112장 → 남은 사건 100장 + 결말 12개 (고쳐 쓰기 전 오류 카드: 1 → 0)
- 그만두기 기준(기획서 6장): 통과 80장 미만이면 생성 멈춤 → 지금 충족

| 파일 | 목표 | 남음 |
|---|---|---|
| `ch2_core.js` | 20 | 20 |
| `ch2_from_floor.js` | 8 | 8 |
| `ch2_from_craft.js` | 8 | 8 |
| `ch2_from_steady.js` | 8 | 8 |
| `ch2_from_people.js` | 8 | 8 |
| `ch2_from_home.js` | 8 | 8 |
| `ch2_more_live.js` | 10 | 10 |
| `ch2_more_work.js` | 10 | 10 |
| `ch2_more_money.js` | 10 | 10 |
| `ch2_more_people.js` | 10 | 10 |
| `ch2_endings.js` | 12 | 12 |

## 버린 카드

- 없음

## 검사기 출력 끝부분

```
nk 3, realty 1, market 2, home 1, cafe 3, hospital 2, (뒤따름) 3
 3막: realty 5, home 7, cafe 3, office 2, hospital 2, bank 1, market 1, (뒤따름) 2, workshop 2
 4막: office 3, bank 4, workshop 3, home 6, library 1, community 1, park 1, market 1, cafe 2, (뒤따름) 1

주의 41
· ch2_core_a2_name: 선택지 기대값 차이가 큼 (-10 / -30 / -0 / 1)
· ch2_core_a3_rent: 선택지 기대값 차이가 큼 (-163 / -91 / -21)
· ch2_core_a3_ask: 선택지 기대값 차이가 큼 (-59 / -19 / -3 / -1)
· ch2_core_fork2: 선택지 기대값 차이가 큼 (3 / -4 / -120)
· ch2_core_a4_bill: 선택지 기대값 차이가 큼 (-13 / -94 / -37 / 24)
· ch2_craft_unpaid: 선택지 기대값 차이가 큼 (47 / 21 / -4)
· ch2_craft_firsthire: 선택지 기대값 차이가 큼 (-99 / 3 / 7 / -9)
· ch2_craft_crew_defect: 선택지 기대값 차이가 큼 (-49 / -31 / -8)
· ch2_craft_signboard: 선택지 기대값 차이가 큼 (-164 / -73 / 14)
· ch2_craft_poach: 선택지 기대값 차이가 큼 (-63 / -6 / 12 / -2)
· ch2_craft_rumor: 선택지 기대값 차이가 큼 (28 / -11 / 26)
· ch2_craft_default: 선택지 기대값 차이가 큼 (-66 / -55 / 4 / -8)
· ch2_craft_lastround: 선택지 기대값 차이가 큼 (-6 / 19 / 58 / -5)
· ch2_floor_mayday: 선택지 기대값 차이가 큼 (-34 / -14 / -2 / 2)
· ch2_floor_last: 선택지 기대값 차이가 큼 (-5 / 0 / -30 / -7)
· ch2_home_pill: 선택지 기대값 차이가 큼 (-43 / -27 / -45 / -8)
· ch2_home_jar: 선택지 기대값 차이가 큼 (-69 / 3 / 6 / 0)
· ch2_home_omen: 선택지 기대값 차이가 큼 (-35 / -0 / -5)
· ch2_home_mayday: 선택지 기대값 차이가 큼 (-25 / -39 / 8)
· ch2_home_ward: 선택지 기대값 차이가 큼 (-153 / -46 / 18 / -85)
· ch2_home_tax: 선택지 기대값 차이가 큼 (-24 / 7 / -6)
· ch2_home_last: 선택지 기대값 차이가 큼 (-615 / -114 / -60)
· ch2_people_bro_truck: 선택지 기대값 차이가 큼 (7 / -94 / -3 / -5)
· ch2_people_signboard: 선택지 기대값 차이가 큼 (-4 / 63 / 0)
· ch2_people_bro_overdue: 선택지 기대값 차이가 큼 (-257 / -17 / -103 / -17)
· ch2_people_tax: 선택지 기대값 차이가 큼 (-113 / -67 / -81 / -98)
· ch2_people_last: 선택지 기대값 차이가 큼 (-97 / -30 / -62 / -63)
· ch2_steady_buyout: 선택지 기대값 차이가 큼 (-7 / 392 / -23)
· ch2_steady_name: 선택지 기대값 차이가 큼 (-13 / -67 / 20)
· ch2_steady_renew: 선택지 기대값 차이가 큼 (-358 / -264 / 24 / -55)
· ch2_steady_mom: 선택지 기대값 차이가 큼 (-126 / -96 / -149 / -8)
· ch2_steady_tax: 선택지 기대값 차이가 큼 (12 / -13 / -16)
· ch2_steady_last: 선택지 기대값 차이가 큼 (3 / -15 / 23 / -43)
· ch2x_money_loanbroker: 선택지 기대값 차이가 큼 (-47 / -3 / -3 / -32)
· ch2x_money_saving: 선택지 기대값 차이가 큼 (-28 / 23 / -4)
· ch2x_money_reading_paid: 선택지 기대값 차이가 큼 (-94 / -10 / -10)
· ch2x_money_jeonse: 선택지 기대값 차이가 큼 (-100 / -5 / -1 / -32)
· ch2x_money_jeonse_double: 선택지 기대값 차이가 큼 (-68 / -82 / -50)
· ch2x_money_revolving: 선택지 기대값 차이가 큼 (-60 / -12 / -14 / -2)
· ch2x_people_wedding: 선택지 기대값 차이가 큼 (-40 / -26 / -17 / -5)
· ch2x_people_borrow: 선택지 기대값 차이가 큼 (-52 / -32 / -5 / -6)

통과

```

## 12/22 손봄 (감독관 3회)

- 갈림길 `ch2_core_fork2` 에 `must`·`actTo: 4`. 세 갈래가 뒤 카드 숫자와 결말에 닿게 함: 지킨다 → 받을 돈 확률 +0.15, 넓은 방 → 대환 확률 -0.1·이자 더 붙음·장 목표 3(집 한 칸 위)으로 결말 조건에 들어감, 합가 → `c2end_together`(고향 묶음은 엄마를 모시는 글).
- 고친 카드: steady_buyout(위로금 80만, 생활비 빚), x_work_junior_offer(기술 묶음 제외), x_live_fixedcost·x_money_autopay(한 판에 하나), x_work_night(셋째 선택지 글), x_money_jeonse(신용 +5 뺌), steady_renew·home_ward·people_signboard(기대값 맞춤), 날짜·주어 문장 몇 곳.
- 친구 결혼식 하객 카드 2장은 둠(BK 결정은 '내 결혼·자녀 카드 없음').

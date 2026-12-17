# 바닥부터 60일 2장 카드 초안 2026-12-17

API 묶음 작업(BK 12/17 '1~3번 먼저'). 기획 `docs/BOTTOM60_CH2_BRIEF.md`. **초안 — 게임에 연결하지 않았다**(사이트 배포 폴더 밖).
검사: `node tools/bottom60_lint.js --ch2 drafts/bottom60/ch2` → 통과.

- 만든 카드 92장 → 남은 사건 80장 + 결말 12개 (고쳐 쓰기 전 오류 카드: 1 → 0)
- 그만두기 기준(기획서 6장): 통과 80장 미만이면 생성 멈춤 → 지금 충족

| 파일 | 목표 | 남음 |
|---|---|---|
| `ch2_core.js` | 20 | 0 |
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
s, ch2_from_people.js, ch2_from_steady.js, ch2_more_live.js, ch2_more_money.js, ch2_more_people.js, ch2_more_work.js
 1막: workshop 3, home 7, hospital 1, bank 3, jobcenter 1, office 2, realty 1, community 1, cafe 1, market 1, library 1
 2막: workshop 2, realty 1, bank 2, office 4, market 2, home 1, cafe 3, hospital 2, (뒤따름) 3
 3막: cafe 2, office 2, realty 3, home 5, hospital 2, bank 1, market 1, (뒤따름) 2, workshop 2
 4막: office 2, workshop 2, library 1, bank 2, community 1, home 5, park 1, market 1, cafe 2, (뒤따름) 1

주의 36
· ch2_craft_unpaid: 선택지 기대값 차이가 큼 (49 / 21 / -5)
· ch2_craft_firsthire: 선택지 기대값 차이가 큼 (-99 / 3 / 6 / -9)
· ch2_craft_crew_defect: 선택지 기대값 차이가 큼 (-49 / -30 / -7)
· ch2_craft_signboard: 선택지 기대값 차이가 큼 (-164 / -74 / 16)
· ch2_craft_poach: 선택지 기대값 차이가 큼 (-63 / -6 / 13 / -2)
· ch2_craft_rumor: 선택지 기대값 차이가 큼 (28 / -10 / 31)
· ch2_craft_default: 선택지 기대값 차이가 큼 (-67 / -55 / 6 / -8)
· ch2_craft_lastround: 선택지 기대값 차이가 큼 (28 / 19 / 59 / -10)
· ch2_floor_mayday: 선택지 기대값 차이가 큼 (-34 / -14 / -2 / 2)
· ch2_floor_last: 선택지 기대값 차이가 큼 (-6 / -0 / -32 / -7)
· ch2_home_pill: 선택지 기대값 차이가 큼 (-43 / -27 / -43 / -9)
· ch2_home_jar: 선택지 기대값 차이가 큼 (-67 / 4 / 5 / 0)
· ch2_home_omen: 선택지 기대값 차이가 큼 (-35 / -0 / -4)
· ch2_home_mayday: 선택지 기대값 차이가 큼 (-25 / -40 / 8)
· ch2_home_ward: 선택지 기대값 차이가 큼 (-152 / -44 / 20 / -85)
· ch2_home_tax: 선택지 기대값 차이가 큼 (-26 / 4 / -5)
· ch2_home_last: 선택지 기대값 차이가 큼 (-650 / -116 / -64)
· ch2_people_bro_truck: 선택지 기대값 차이가 큼 (7 / -95 / -4 / -5)
· ch2_people_signboard: 선택지 기대값 차이가 큼 (-4 / 63 / -1)
· ch2_people_bro_overdue: 선택지 기대값 차이가 큼 (-257 / -17 / -103 / -17)
· ch2_people_tax: 선택지 기대값 차이가 큼 (-112 / -68 / -77 / -98)
· ch2_people_last: 선택지 기대값 차이가 큼 (-94 / -17 / -66 / -66)
· ch2_steady_buyout: 선택지 기대값 차이가 큼 (-7 / 392 / -23)
· ch2_steady_name: 선택지 기대값 차이가 큼 (-14 / -67 / 23)
· ch2_steady_renew: 선택지 기대값 차이가 큼 (-346 / -267 / 33 / -56)
· ch2_steady_mom: 선택지 기대값 차이가 큼 (-126 / -98 / -149 / -8)
· ch2_steady_tax: 선택지 기대값 차이가 큼 (13 / -12 / -15)
· ch2_steady_last: 선택지 기대값 차이가 큼 (3 / -36 / 24 / -42)
· ch2x_money_loanbroker: 선택지 기대값 차이가 큼 (-50 / -3 / -3 / -26)
· ch2x_money_saving: 선택지 기대값 차이가 큼 (-28 / 23 / -4)
· ch2x_money_reading_paid: 선택지 기대값 차이가 큼 (-99 / -10 / -10)
· ch2x_money_jeonse: 선택지 기대값 차이가 큼 (-100 / -5 / -2 / -32)
· ch2x_money_jeonse_double: 선택지 기대값 차이가 큼 (-68 / -81 / -50)
· ch2x_money_revolving: 선택지 기대값 차이가 큼 (-60 / -12 / -13 / -2)
· ch2x_people_wedding: 선택지 기대값 차이가 큼 (-40 / -27 / -17 / -6)
· ch2x_people_borrow: 선택지 기대값 차이가 큼 (-52 / -32 / -4 / -5)

통과

```

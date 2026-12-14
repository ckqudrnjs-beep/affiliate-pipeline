# 핀터레스트 홍보 (Saved Hours Co. 영어 템플릿)

> 최종 갱신: 2026-12-14 · **계정 삭제 (12/14)**, 그 전 **중단 (12/13)**: 템플릿 판매를 접으면서 핀 홍보도 끝냄. 남은 예약 핀은 BK 가 프로필 '예약됨' 탭에서 전부 삭제(CSV 두 번 올린 중복 포함), API v5 앱 신청 안 함.
> 이전: 2026-11-30 · BK '올려줘' (11/30 15:11 KST)

BK 가 Payhip 에서 파는 영어 디지털 템플릿(Saved Hours Co.)을 핀터레스트로 홍보한다. 공식 방법만 쓴다: 지금은 **CSV 대량 업로드**, 나중에 **Pinterest API v5**.

## 1. 지켜야 할 것
- 같은 이미지 + 같은 링크 반복 금지. 핀마다 이미지·제목·설명이 다르다.
- 하루 2개까지(미국 시간 오전 9시·저녁 8시 = KST 23:00·10:00). 한 번에 몰아 올리지 않는다.
- 핀 문구는 **상품 페이지에 적힌 내용만** 쓴다(슬라이드 수·구성). 이미지 속 숫자(매출·회사명)는 예시 화면이다.
- 링크는 Payhip 상품 주소 + `utm_source=pinterest` (어느 핀에서 왔는지 보기 위함).

## 2. 상품 ↔ 링크
| key | 상품 | 링크 |
|---|---|---|
| calendar | 2027 Social Media Content Calendar (Sheets) | https://payhip.com/b/ERvrC |
| planner | 2027 Freelancer Business Planner (Sheets) | https://payhip.com/b/FI35Z |
| decklib | Deck Library 5종 묶음 | https://payhip.com/b/ksoqA |
| proposal | Freelance Proposal Deck | https://payhip.com/b/lJiv7 |
| pitch | Startup Pitch Deck | https://payhip.com/b/sfz1b |
| kickoff | Project Kickoff Deck | https://payhip.com/b/r5hvf |
| report | Monthly Client Report | https://payhip.com/b/D7pkj |
| webinar | Webinar & Workshop Slides | https://payhip.com/b/LWu1O |

인보이스 템플릿은 Payhip 링크가 없어 1차에서 뺐다 → 2차에 Etsy 링크로 추가.

Etsy (savedhoursstudio, 11/30 등록): report 4627290118, pitch 4627286080, webinar 4627279883, kickoff 4627277309, proposal 4627272755, invoice 4627269780, bundle 4627264529 (`https://savedhoursstudio.etsy.com/listing/<id>`).

## 3. 1차 묶음 (2026-12-01 ~ 12-17, 33핀)
- 이미지: `pinterest/pins/*.jpg` (1000×1500). 만드는 법: `python pinterest/src/render.py <out>` → `node pinterest/src/shot.js <out>`.
- CSV: `pinterest/pins-bulk-upload.csv` (Title, Media URL, Pinterest board, Thumbnail, Description, Link, Publish date, Keywords). 시간은 UTC.
- Media URL 은 main 의 raw.githubusercontent.com 주소라 **main 에 들어간 뒤에만** 업로드가 된다.
- 보드가 없으면 핀터레스트가 만든다. 덱 핀은 `Presentation Templates/<섹션>`.
- BK 업로드: PC 핀터레스트 → 설정 → 콘텐츠 가져오기 → .csv 업로드 (한 번).

## 4. API v5 신청 (완전 자동으로 가는 길)
BK 가 직접 하는 단계(키는 채팅·파일에 남기지 않는다):
1. 비즈니스 계정인지 확인 (설정 → 계정 관리).
2. https://developers.pinterest.com/apps/ → Connect app → 앱 만들기. 이름 예: "Saved Hours Pin Scheduler". 용도 설명 예시(영어):
   "Schedules and publishes Pins of my own digital products from my own Pinterest business account. No access to other users' data."
   웹사이트: Payhip 가게 주소. 리디렉트 URI: `http://localhost:8085/`.
3. 처음엔 Trial 권한(만든 핀이 나만 보임). Standard 권한 신청 시 데모 영상(앱이 핀을 만드는 화면) 필요 → 그때 같이 준비.
4. 승인되면 App ID·Secret 은 GitHub 저장소 Settings → Secrets 에 `PINTEREST_APP_ID`, `PINTEREST_APP_SECRET` 로 BK 가 직접 넣는다. 그 뒤 하루 2핀 자동 게시 워크플로를 만든다(별도 확인 후).
쓰는 권한(scope): `boards:read`, `boards:write`, `pins:read`, `pins:write`.

## 3-2. 2차 묶음 (2026-12-18 ~ 2027-01-03, 33핀)
- BK '핀은 일정 완료 이전에 다시 올려줘'(11/30). 새 각도: 새해 2027, 팁 3개, 비포/애프터, 큰 숫자. 1차와 같은 이미지 없음.
- 인보이스 템플릿 추가(Etsy 4627269780). Etsy 있는 상품은 링크를 Etsy/Payhip 번갈아(33개 중 18개 Etsy). 캘린더·플래너는 Payhip.
- 이미지 `pinterest/pins/b2-*.jpg`, 데이터 `pinterest/src/data2.py` (`PIN_DATA=data2 python render.py <out>`), CSV `pinterest/pins-batch2.csv`.
- **업로드는 한 번만.** 결과 이메일이 '0 Pins'라고 해도 믿지 말고 프로필 '예약됨' 탭으로 확인(11/30: 이메일 0개였지만 실제 두 번 다 예약됨).

## 변경 이력
- 2026-12-12: 2차 33핀(12/18~1/3), Etsy 링크, 인보이스 추가.
- 2026-11-30: 처음 작성. 33핀 + CSV, API 신청 안내.

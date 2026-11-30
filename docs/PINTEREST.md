# 핀터레스트 홍보 (Saved Hours Co. 영어 템플릿)

> 최종 갱신: 2026-11-30 · BK '올려줘' (11/30 15:11 KST)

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

인보이스 템플릿은 Payhip 링크가 없어 1차에서 뺐다(Gumroad 링크 받으면 추가).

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

## 변경 이력
- 2026-11-30: 처음 작성. 33핀 + CSV, API 신청 안내.

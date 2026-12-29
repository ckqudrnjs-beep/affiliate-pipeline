# 5락실 (두 번째 사이트, 5raksil.com 예정)

계획: /mnt/project-files/plan/PLAYGROUND.md (docs 사본 없음, 이 파일이 저장소 기준 안내).

## 구조
- `build.py` → `dist/` 정적 페이지. 게임은 `games/<slug>/` (meta.json, body.html 규칙·설명 300자 이상, game.js). `ranked: true` 면 매일 같은 판 + 순위.
- 게임 순서(BK 11/14): meta.json `"added": "YYYY-MM-DDTHH:MM"`(KST, 공개 시각) 최신순으로 새 게임이 맨 위. 새 게임엔 `added`와 `"genre"`(action·brain·timing) 를 꼭 넣는다. 그리고 **게임 전용 스킨**(DESIGNS·THEMES·GAME_ITEMS 또는 items.json)을 같은 PR 에 넣는다 — 개수·가격은 docs/GAME_QUALITY.md 5장, `tests/test_raksil_skins.py` 가 검사(BK 11/16). 보이는 게임이 15개(`GENRE_MIN`) 이상이면 홈·게임 목록이 장르별 칸으로 나뉜다.
- 가로 화면(휴대폰): 게임 페이지는 가로로 돌리면 머리글·설명·규칙을 숨기고 게임만 꽉 채움(build.py `LAND_JS`), 가로 상태 첫 터치에 전체 화면 요청(안드로이드). 아이폰은 화면 채우기만. 자체 전체 화면이 있는 게임은 meta.json `"ownfs": true` 로 제외(starlight·survivor·tongtong·tower 등).
- **게임 내리기·종료(BK 12/13)**: 잠시 내리려면 meta.json 에 `"down": true` 한 줄(지우면 원래대로), 아예 없앨 때는 파일을 지우고 build.py `RETIRED` 에 이름을 넣는다. 자세한 것은 아래 '게임 내리기'.
- `build.py` 질문은 `data/questions.json`(date가 오늘(KST) 이하인 것만 공개).
- 쇼츠에 나온 질문: `data/shorts_questions.json` (5락실 쇼츠 업로드가 자동으로 덧붙임, id `YYYYMMDD-9`(-8…), 하루 3개 상한과 따로, 틀리거나 중복이면 빌드는 건너뜀). 질문 예약 작업은 이 파일을 건드리지 않는다. 밸런스게임 메뉴(/archive) 맨 위 "📺 쇼츠에 나온 질문"(오늘·어제 것), 페이지 제목은 상황 문장.
- `functions/api/vote.js` 투표·이모지 반응 집계, `functions/api/score.js` 오늘의 도전 순위(자동 별명만; 에잇섬 `isle` 은 서버가 점수를 다시 계산하고 하루 3번까지만 받음 — D1 `stries`, `schema.sql`)(D1 바인딩 `DB`, 비밀값 `VOTE_SALT`).
- `functions/api/bgrun.js` 빙글 탑 순위(12/27): 화면이 보낸 입력 기록을 `static/binggeul-app/sim.js` 로 다시 돌려 확인한 점수만 D1 `bgruns`(처음 호출될 때 자동 생성, `schema.sql`)에 넣는다. 판 이름 `d날짜.1`·`w월요일.1`·`e날짜.1`·`all`(뒤 숫자 = `sim.js` 의 규칙 판 `RULES`). 자정·월요일을 넘겨 끝낸 판은 2시간, 끝없는 탑은 7일까지 받는다(앱이 못 올린 기록을 다시 보냄). 오늘의 탑은 `score.js` 를 거쳐 보통 순위에도 넣고, `/api/score` 로 직접 올리는 길은 막혀 있다(`VERIFIED`). `sim.js` 의 규칙·숫자를 바꾸면 `RULES` 를 1 올린다(그날 순위가 새로 시작되므로 0시 직후에 올린다. 안 올리면 옛 기록을 새 규칙으로 돌려 1위 따라 보기가 어긋난다). 시험 `tests/test_binggeul.py`.
- `schema.sql` D1 테이블. 원본 IP 저장 안 함(해시 2일 보관).

## 글꼴·모양 원칙 (2026-12-24 BK A안 '게임 스토어형'으로 바꿈, 12/15 원칙 대체)
- 바탕: 차분한 어두운 회색(`--bg #0d0f14`, 칸 `--card #141824`, 선 `--line #232838`). 별 무늬·네온 번짐·굵은 색 테두리·깜빡임은 쓰지 않는다. 포인트 색은 빨강(`--a`)과 노란 버튼(`--btn`) 두 개.
- 글꼴: 본문·제목 모두 `--sans` = Pretendard Variable(OFL, `static/fonts/pretendard/` 직접 배포, 글자 조각만 받음) → 시스템 글꼴. `--hd` 도 같은 글꼴(굵기 800). Jua·Black Han Sans 는 캔버스 게임 때문에 구글 글꼴 링크에만 남김. 픽셀 글꼴 `--px` 는 큰 점수 숫자에만.
- 홈 첫 화면: config.json `featured` 첫 게임이 큰 그림(`img/<slug>-key.jpg` → 없으면 포스터), 나머지 3개는 옆 목록. '오늘의 도전'은 순위 게임 3개를 날짜마다 돌리고, 숫자는 `/api/score` 실제 기록만(없으면 '비어 있음'). 홈·게임 목록은 넓은 화면(`main.wide`, 1240px), 글 페이지는 760px.
- **첫 화면은 게임만(BK 12/25 "사이트 아래의 글을 위의 메뉴로 따로 빼놓으면", "첫 화면은 게임만 구분해서")**: 홈·`/games` 는 게임을 종류별 제목(`genre_sections`: 액션·슈팅, 퍼즐·두뇌, 타이밍·리듬, 키우기·만들기)으로 나눠 보여 주고 긴 글은 두지 않는다. '무슨 게임부터 해 볼까' 글은 `/guide/pick`(메뉴 공략·추천), 오늘의 밸런스게임 투표는 `/archive` 위쪽. 옛 주소 `/games#pick`·`/#vs`·`/#guides` 는 새 자리로 넘긴다. '게임별 공략 글' 목록은 공략 허브와 겹쳐 뺐다.
- 게임 카드: 16:9 실제 게임 화면 + 아래 이름·한 줄 설명, '순위전' 딱지는 왼쪽 위 어두운 알약. 포스터에 게임 이름이 그려져 있으니 그림 위에 이름 글자를 겹치지 않는다.
- 모서리: 딱지·알약은 `border-radius:999px`, 카드 14~18px, 테두리는 1px 어두운 선. 체크 표시는 ⬜/✅ 대신 CSS 동그라미(`.cb`). 휴대폰 글자 12px 이상, 누르는 곳 44px 이상.
- 아이콘(2026-12-15 BK '위에 아이콘들이 너무 AI스러워, AI 슬롭'): 머리 메뉴·첫 화면 버튼·공유 버튼은 이모지 대신 build.py `UI_ICON` 선 아이콘 한 벌(24 격자, 선 굵기 2.3, 둥근 끝, `currentColor`). 새 아이콘도 같은 격자·굵기로 그려 `UI_ICON` 에 넣는다. 코인만 노란 동전 그림.
- 게임 목록 카드는 이모지 대신 실제 게임 화면: 포스터(`static/img/<slug>-poster.jpg`) → 없으면 게임판 사진(`static/img/cards/<slug>.jpg`, `scripts/game_cards.js` + `scripts/game_cards_jpg.py` 로 찍음) → 둘 다 없을 때만 meta 의 icon 이모지. 새 게임은 포스터 조리법이나 game_cards.js 조리법을 함께 넣는다. 게임판 모양을 크게 바꾸면 그 게임 카드 사진을 다시 찍는다.
- 머리 메뉴는 320·360·390·425~430·480~500 폭에서 `scrollWidth ≤ clientWidth` 를 재서 확인한다(출석 알림 점이 오른쪽으로 2px 삐져나오던 것 고침).

## Cloudflare Pages 설정 (don3chon과 별도 프로젝트)
- 저장소 affiliate-pipeline, 루트 디렉터리 `playground`, 빌드 명령 `python build.py dist`, 출력 `dist`, 환경변수 PYTHON_VERSION=3.12
- D1 데이터베이스 생성 → schema.sql 실행 → Pages 설정 > Functions > D1 바인딩 이름 `DB`
- 환경변수(암호화) `VOTE_SALT`: 아무 긴 무작위 문자열

## 자동 질문 규칙 (매일 예약 작업은 12/29 끔, 질문은 2027-06-30 까지 채움)
- **지금 상태 (BK 12/29 카드 '추천대로 모두 진행'):** Pro 로 바뀌기 전에 사용량을 줄이려고 매일 21:37 작업을 껐다. 6월 중순에 7월 뒤 질문을 한 번에 채운다(아래 규칙 그대로, 소재가 겹치지 않게 앞 석 달 질문을 먼저 읽기). 그 전에 할 일은 없다.
0. **예약 작업 프롬프트보다 이 규칙이 우선**(BK 11/14 결정): 프롬프트에 '내일과 모레만 확인'이라고 있어도, 실제로는 아래 1번대로 내일~14일 뒤 전체를 확인하고 모자란 날짜를 채운다.
1. **예비 질문 2주치 유지**(BK 11/14: 비거나 모자란 날이 없게 항상 미리 준비): 내일부터 14일 뒤까지 날짜마다 3개씩 있게, 모자란 날짜만 `data/questions.json` 끝에 질문 추가. 관리자가 채택한 사용자 제안 질문이 있으면 아직 공개 전인 날짜의 질문과 바꿔 넣을 수 있음. 형식: id `YYYYMMDD-1..3`, a/b 2~40자, note 1~2문장(두 선택지의 차이를 짚는 중립 해설).
2. 금지: 정치·성별·지역·종교 갈등, 실존 인물·브랜드, 성적 내용, 혐오, 사고·참사, 죽음, 미성년자 대상, 도박. 일상·음식·여행·상상·습관 위주.
   - 예외 '게임 데이'(월·목, 2026-11-13 BK): 그날 3개 중 1개만 유명 게임을 **말로만** 소재로 쓴 질문 허용
     (예: "마크 서바이벌 1년 vs 로블록스 타이쿤 1년", "배그 자기장 안에서 시작 vs 끝까지 파밍"). 게임·회사를 깎아내리지 않고,
     게임 속 대사·고유 캐릭터 이름·슬로건을 그대로 쓰지 않으며, 공식·제휴처럼 보이게 쓰지 않는다. 그림은 og.py 네온 스타일만.
     톤은 10대 후반~직장인(BK 결정 11/13): 월급·출근·자취 같은 어른 상황과 엮고, 초등학생을 겨냥한 말투·주제는 쓰지 않는다.
3. 기존 질문과 같은 선택지 쌍 금지(build.py가 검사). note에도 build.py 금지어 글자가 들어가면 빌드 실패(예: '얼죽아'의 '죽'). `questions.json`은 indent=1, ensure_ascii=False 형식 유지.
4. `cd playground && python og.py` 로 새 질문의 미리보기 이미지(static/og/q/<id>.png)를 만들고, `PYTHONPATH=src python -m unittest discover -s tests` 통과해야만 질문 파일과 이미지를 함께 main에 커밋.
5. 사람이 쓴 척하는 글, 가짜 투표 수 금지. 숫자는 D1 집계만.

## 광고(자동, ID 넣으면 켜짐)
- `config.json`: `adfitUnit`(카카오 애드핏 모바일 320x100 단위 ID, DAN-…), `adfitUnitPc`(PC 728x90), `adsensePublisherId`(pub-…), `adsenseSlot`(애드센스 디스플레이 광고 단위 번호).
- 비어 있으면 광고 자리 자체가 안 생김. 애드센스 슬롯이 있으면 애드센스, 없으면 애드핏. 모든 광고 칸에 ‘광고’ 표시.
- 위치: 홈(게임 목록 아래), 질문 페이지(다음 버튼 아래), 게임 페이지(규칙·순위 아래, 조작 버튼과 멀리), 모음·리포트 중간. 페이지당 1~2개.
- `adsensePublisherId` 넣으면 자동 광고 코드 + `ads.txt` 자동 생성.
- 관리자·게시판·프로필 페이지(`build.py` `NO_ADS_PATHS`)에는 광고 코드·광고 칸을 넣지 않는다. 내용 없는 화면·사용자 글 화면 광고는 애드센스 정책 위반 소지 (2026-11-20).

## 실제 집계 자동 콘텐츠
- 빌드할 때 `https://5raksil.com/api/vote` 공개 집계를 받아 질문 페이지에 결과 문장(20표 이상), `/report` 결과 리포트(30표 이상 질문 5개 이상일 때만) 생성. 실패하면 집계 없이 빌드. 끄기: 환경변수 `PG_NO_STATS=1`.
- (12/29 전) 매일 21:37 질문 추가 푸시 → 재빌드 → 숫자도 매일 갱신.

## 다음
- 유형 테스트 주 1개.

## 공략·가이드 글 (2026-11-16)
- `guides/<slug>.md` → `/guide/<slug>`, 허브 `/guide`, 게임 페이지·홈에 자동 연결, 사이트맵 포함. 규칙·형식·검사 기준은 docs/RAKSIL_GUIDES.md.
- 테스터 전용(`hidden`) 게임의 공략은 글 검사만 하고 짓지 않는다. `hidden` 을 지우면 그 빌드부터 나온다(2026-12-28).

## 게임 내리기 (down) · 서비스 종료 (RETIRED) (2026-12-13 BK)
- **잠시 내리기**: `games/<slug>/meta.json` 에 `"down": true` 를 넣는다. 파일은 지우지 않는다. build.py 가 그 게임을
  홈·게임 목록·순위 탭·공략 허브·추천·소개·사이트맵·RSS·출석 화면(첫 플레이 목록, 게임별 상점, 스킨·테마·업적 목록)에서 빼고,
  `/games/<slug>` 와 그 게임 공략 `/guide/<slug>` 에는 게임 대신 "더 좋게 고치는 중이에요. 곧 다시 열어요." 공지 + '다른 게임 하러 가기' 버튼만 만든다(noindex, 광고 없음).
  표시를 지우면 전부 원래대로 돌아온다. 브라우저에 저장된 코인·보유 스킨은 건드리지 않는다. 쇼츠 자동 녹화(raksil_games·raksil_longform·raksil_voice)와 홍보 썸네일도 down 게임을 건너뛴다.
- `hidden`(테스터 전용: 페이지는 그대로, 테스터 칸에만 보임)·`unlisted`(홈·목록 칸에서만 뺌)와는 다른 표시다. down 은 누구에게도 게임을 보여 주지 않는다. 주소에 붙이는 우회(`?preview` 등)는 만들지 않는다.
- **고치는 동안 확인**: `PG_SHOW_DOWN=1 PG_NO_STATS=1 python build.py /tmp/site` 로 빌드하면 down 을 무시하고 정상 게임으로 나온다(로컬 검수용, Cloudflare 빌드 설정에는 넣지 않는다). `posters.py` 는 이 값으로 빌드해 내린 게임도 포스터를 게임 화면으로 찍는다.
- 내릴 때 같이 볼 것: 손으로 쓴 다른 공략·본문에 그 게임 추천·링크가 남아 있지 않은지(`tests/test_playground_notice.py` 가 링크를 검사), 게시판 공지(`BOARD_BODY` '📌 공지').
- **서비스 종료(삭제)**: 게임 폴더·공략·그림·스킨(DESIGNS·THEMES·GAME_ITEMS)·`functions/api/score.js` MAX·`static/img/posters.json`·`config/raksil_*.json` 항목을 지우고 build.py `RETIRED` 에 `slug: 이름` 을 넣는다. 옛 주소 `/games/<slug>`·`/guide/<slug>` 에 "<이름>은(는) 서비스를 종료했어요" 공지가 만들어져 404 가 되지 않는다(noindex, 광고 없음, 사이트맵 제외). MAX 에서 빠지면 서버가 그 게임 점수 제출을 400 으로 거절한다. D1 `scores` 의 옛 기록은 지우지 않아도 화면 어디에도 안 나온다.
- 2026-12-13 종료: 봉투 꽉!(bag)·한 상 콤보(hansang)·동전탑(pusher)·네온 사격장(range, 3D 원본 `src3d/range`·번들 `static/js/range.js`·쇼츠 녹화 `scripts/range_rec.js`·`pipeline/raksil_range.py` 포함). 내린 게임 없음(BK 12/13 13:06 '내리는게 아니라 품질을 올려야해').
- 2026-12-29 종료: 할머니 텃밭(teotbat, 테스터 전용이던 게임). 그림·코드를 다른 게임에 다시 쓸 수 있어 지우지 않고 `shelf/teotbat/` 로 옮겼다. `shelf/` 는 build.py 가 읽지 않아 사이트에 나가지 않는다. 테스터의 저장(`tb_save_*`, 프로필 `tb` 칸)과 그것을 지키는 코드(`functions/api/profile.js`, build.py `TBA`)는 그대로 둔다. 다시 열려면 `shelf/teotbat/README.md`.

## 리듬 점프 러너 (통통 네온런, 2026-11-13)
- `games/tongtong/` 2D 캔버스 게임(번들 없음, game.js 하나). 그림·음악(웹오디오 합성)·코스 모두 코드로 생성, 외부 파일 없음. 특정 기존 게임의 이름·캐릭터·레벨·음악을 따라 하지 않는다.
- 코스: `seeded('tongtong'+KST)` 로 조각을 이어 붙이고, 조각마다 같은 물리로 탐색(solve)해 **깰 수 있는 코스만** 채택(판정 여유 0.1칸). 128칸(32박)마다 구간 상승: 100→172 BPM, 장애물 종류·간격 강화.
- 점수 = 오늘 최고 거리(m), score.js MAX.tongtong=200000. 테스트: `#ttdebug` → `window.__tt` (bot=true 자동 플레이, fast(n), jumpTo(x)), 디버그 기록은 순위 제출 안 함.
## 우주 슈팅 (별빛 요격대, 2026-11-13)
- 오리지널 세로 슈팅. 기존 유명 게임의 이름·캐릭터·그림·소리·고유 연출(포획 광선 등)은 쓰지 않는다. 기체·적·보스·효과음·배경음 모두 코드로 생성.
- 페이지 `games/starlight/`, 본체 `static/js/starlight.js`(번들 없이 그대로 배포, 페이지 열리고 잠시 뒤 미리 불러와 스프라이트까지 준비). 포스터 `static/img/starlight-poster.jpg`, 공유 이미지 `static/og/starlight.jpg`.
- 매일 같은 판 = `seeded('starlight'+KST+'#'+단계)`. 점수 상한 `functions/api/score.js` MAX.starlight.
- 성능: 픽셀 비율 최대 2, 화면 픽셀 360만 상한, 그림은 미리 그린 스프라이트만 사용. 시작하면 전체화면(아이폰은 화면 꽉 찬 오버레이).
- 2차(BK 11/13 피드백): 적은 전부 위에서 입장(경로 6종, 편대 모양 4종), 신규 적 스플리터·저격 포드, 편대 돌진·호버 사격·루프, 무기 L(관통)·M(유도)·O(보조기)·B(필살기) 캡슐, 필살기 노바 버스트(스페이스/모바일 버튼), 모선 3종 순환(마더 헥스·트윈 캐논·오비트 코어) + 체력 절반에서 2페이즈.
- 졸개 난이도(BK 11/13): 1~10단계는 그대로, 11단계부터 돌진 간격·동시 돌진 수·탄속·편대 사격이 단계마다 조금씩 계속 오름. 13단계~ 드론·해파리 갈래탄, 15·20·25단계마다 돌진 사격 +1, 저격 연사 3→6, 15단계 체력+1, 25단계 +2, 30단계 드론·해파리도 +1. 수치는 starlight.js diff().
- 그래픽(BK 11/13): 배경에 나선 은하 2·고리 행성·가스 행성·성운 2·측면 은하·성단을 미리 그려 13~23초마다 천천히 흘려보냄(연출만). 성운 배경색 3종이 모선 바퀴마다 바뀜. 모선 3종 세밀 묘사 + 실시간 포탑 조준·눈동자·엔진 불꽃·궤도 고리.
- 멈춤(BK 11/13): 손으로 멈추기는 한 판에 1번, 멈춘 동안 화면 가림, 재개 시 3초 카운트다운. 탭 전환·전화 등 자동 멈춤은 횟수에 안 셈.
- 테스트용: 주소 끝 `#sldebug` → `window.__sl` (G(), stage(n), god(true), give('L'), bomb()). 디버그 판은 순위에 안 올라감.

## 출석체크 보너스·스킨 상점 (/bonus, 2026-11-13 BK)
- 원칙: **모든 게임은 코인 없이 끝까지 무료**. 코인은 출석·업적·공유로만 생기고 광고 클릭·시청과 무관, 돈으로 판매·현금 교환 없음(애드센스 정책·게임산업법). 직접 수익화는 유입이 늘면 검토(BK).
- 출석: 하루 1번(KST) 🪙1, 7일 연속째 날 🪙2, 최대 199개. 업적 보너스(각 1번): 별빛 5단계 +3, 통통 500m +3, 결과 공유 +2 (사격장 4단계는 12/13 게임 종료로 뺌). 기록은 localStorage `nr_bonus` 만.
- 전설 디자인(🪙50, 상점에 '전설' 표시): 별빛 '오로라 세라프'(날개 색 순환 12장 미리 그림 + 무지개 꼬리), 통통 '별고래'(별자리 몸·점프 중 별 분수·은하수 꼬리). 코인 최대 199개(build.py `BONUS_MAX_COINS`, functions/api/profile.js `clean()` 과 같이 맞출 것).
- 디자인 스킨별 연출(겉모습만, 위력·범위·시간 동일): 별빛 필살기 `drawNova`(기본 고리 / 냥냥 발자국·하트 / UFO 블랙홀 / 드래곤 불길 / 오로라 무지개 날개), 통통 점프·착지 `skinFx`(냥이 하트·발자국 / 개구리 물결 / 우주인 로켓 연기 / 별고래 별 분수).
- 기록 7일 보관(2026-11-14 BK): 점수 POST에 복구 코드가 같이 오고 별명이 그 프로필 별명이면 D1 `pscores`(h, game, day)에 저장, 7일 지나면 삭제. `/api/score?week=1` 최근 7일 TOP 10(프로필만), `{a:"mine", code}` 내 기록. 순위 상자·/rank에 오늘/최근 7일 탭, /profile에 '내 최근 7일 기록', 게시판 공지. 자동 별명 기록은 그날만.
- 게시판(/board, 지침 /board-rules, noindex, `functions/api/board.js`): 글쓰기는 프로필(복구 코드) 필요, 욕설·링크·오픈채팅·전화·이메일·긴 숫자 자동 차단, 프로필 하루 5개·IP 10개, 서로 다른 3명 신고 시 자동 숨김(hidden=2), 비밀글은 작성자·관리자만. 관리자에서 답변·숨김·삭제·7일/영구 제한. D1 posts, preports, bans 자동 생성. 복구 코드 분실 → 새 프로필로 비밀글 → 관리자 새 코드 발급 후 답변.
- 관리자(/admin, 링크 없음·noindex, `functions/api/admin.js`): Cloudflare Pages 비밀 변수 `ADMIN_KEY`(10자 이상) 없으면 꺼짐. 틀린 비밀번호 IP당 하루 5번. 별명 일부·복구 코드로 프로필 찾기 → 코인 설정, 스킨 열기·적용, 테스터 지정(순위에 '테스터' 표시), '순위 제외'(BK 요청 때만), 별명 목록, 새 복구 코드 발급(옛 코드 즉시 무효, 원본 저장 안 함). 2026-11-14 개편: 첫 화면 요약(`a:"stats"`), '🧪 테스터 모두 보기'(`a:"testers"`), 아이템을 '사이트 공통 상점'과 게임별 상점(디자인·배경 테마·GAME_ITEMS 종류별)으로 묶어 상점/묶음마다 '전부' 체크, '장착 중' 선택(des·th·gi·skin·title·trail·snd·nc), 💾 한 번에 저장(장착한 것은 자동 지급, 체크 해제 = 회수). 새 게임·아이템은 DESIGNS/THEMES/GAME_ITEMS 에 넣으면 자동 표시. 게임 안 화폐(골드·도토리 등)로 사는 꾸미기는 `games/<slug>/items.json` (`{"items":[{k,kn,id,name,icon}]}`, id 영문 소문자·숫자)만 두면 '🎁 (게임 안 상점)' 묶음으로 자동 표시되고, own 키 `g:<slug>:<k>:<id>` 로 지급된다. **새 게임에 살 수 있는 아이템이 있으면 items.json 을 꼭 만들고, 게임 코드에서 `Bonus.state().own` 의 그 키도 가진 것으로 쳐야 한다**(예: raid.js `skOwn`, mongle.js `gOwn`). 빌드가 id 가 게임 코드에 있는지 검사. own/unown 한 번에 500개(예전 40개 제한으로 '전부 체크'가 잘렸음), 프로필 own 500개·16KB. D1 `testers`, `admin_log` 자동 생성. 바꾸면 rev+1 → 그 기기가 사이트를 새로 열 때 받아 감.
- 시작 전 공유: 모든 게임 제목 아래와 홈 첫 화면에 선택형 `📤 친구에게 공유` 버튼(`data-pre`, 공통 `shareLink`). 공유를 강제하지 않음. 실제 공유·복사가 끝났을 때만 첫 공유 🪙+2(카카오 버튼은 코인 없음).
- 코인 사용: 이어하기(별빛 요격대 그 자리 목숨 3, 한 판 1번, 이어한 점수도 순위 반영) + 스킨 사기(BK: 화려할수록 비싸게).
- 코인 쓰임 1단계(2026-11-14, BK "코인을 모아야 하는 이유"): 하루 ≈🪙5 벌이.
  - 오늘의 미션(`Bonus.mission`, KST 매일 초기화): 게임 2가지(`Bonus.played`) · 밸런스 투표 1개 · 순위 기록 1번, 하나에 🪙1 + 셋 다 🪙1.
  - 첫 플레이 보너스: 게임마다 첫 판 🪙1(ach 키 `f<slug>`). 순위 게임은 `submitScore`, 초성·다수결·반응속도는 결과 화면, 통통은 죽을 때 `Bonus.played`.
  - 아바타 30종(`lib/nick.js` `AV_SHOP`): 일반 🪙3·희귀 🪙8·전설 🪙20, 🪐⚡💎 은 sl5·tt500·rg4 업적 먼저. own 키 `a:<id>`. /bonus 에서 사고 누르면 바로 별명 아바타 교체.
  - 칭호(`TITLES`, own 키 `t:<id>`, 🪙5~30, '개근상'은 누적 출석 30일 무료): 프로필·최근 7일 순위에 「칭호」. 서버 `clean()` 이 산 칭호만 남기고, 주간 순위는 `json_extract(profiles.data,'$.title')`.
  - 출석 보호권 🪙3(최대 2개): 빠진 날 수 ≤ 보유 수면 자동 사용, 연속 유지.
  - 통통 이어 달리기 🪙3(한 판 1번): 실제 밟은 땅 중 죽은 곳 2칸 앞 + 검사기(solve) 통과 지점에서 3-2-1 후 재개, 거리 이어서.
- 코인 쓰임 2단계(2026-11-14 BK 승인, 모두 꾸미기):
  - 게임 배경 테마(`THEMES`, own `h:<게임>:<id>`, 🪙10~20): 별빛 얼음 성운·붉은 초신성·사탕 은하(starlight.js `THEME_NEB` 성운·별 색), 통통 노을·네온정글·눈 오는 밤(game.js draw 하늘·해/달·건물·눈). 장애물·적은 그대로.
  - 꼬리 효과(`TRAILS`, own `r:<id>`, 🪙4~10): 반짝이·하트·별가루·무지개. 별빛·통통·생존자·하늘 탑이 `static/js/trail.js`(산 사람에게만 불러옴)를 같이 쓴다. 어느 게임 상점에 보일지는 build.py `GSHOP_SHARED`.
  - 사운드 팩(`SOUNDS`, own `s:chip`, 🪙6): tone() 음색을 네모파(낮은 sine 은 삼각파)로.
  - 별명 색(`NCOLORS`, own `n:<id>`, 🪙15): 최근 7일 순위(`json_extract(data,'$.nc')`). 서버 clean() 이 산 색만 남김.
  - 이달의 한정 아바타(`lib/nick.js` `AV_LIMITED`, 🪙12): 그 달(KST)에만 판매, 산 건 계속. 2026-11 🍁 ~ 2027-12 ⛄ — 이후 달은 추가 필요. /bonus 에 다음 달 아바타를 미리 알려 준다.
  - 수집왕: 상점 아바타 30종 모두 → 칭호 「수집왕」 무료 + 프로필 금테.
  - 질문 제안 🪙10(`functions/api/qprop.js`, D1 `qprops`): 프로필 필요, 하루 1번, badText 검사. 관리자 /admin '질문 제안'에서 채택 → 칭호 「출제자」(own `t:author`) + 🪙10, 반려. 채택 질문은 질문 데이터에 따로 넣어야 함.
- 게임별 미니 상점(2026-11-14 BK): 코인은 하나, 게임 화면마다 `<details class="gshop" data-g>`(build.py 가 아이템 있는 게임에 자동으로 넣음, `Bonus.gshop`). /bonus 에도 '게임별 꾸미기'.
  - `GAME_ITEMS`(own `g:<게임>:<종류>:<id>`, 고른 것 `nr_bonus.gi`): 별똥별 캐릭터·별똥별 모양, 딱 멈춰 막대·성공 효과, 반응속도 신호 모양, 퀴즈형(틀린그림·초성·다수결·반응속도) 끝났을 때 축하(`Bonus.cheer`, played 에서 호출).
  - 별빛·통통 미니 상점은 기존 디자인·배경 테마·꼬리·사운드·네온 색을 그 게임 것만 보여 줌. 새 게임은 `GAME_ITEMS` 에 그 게임 항목을 넣으면 상점이 자동으로 생김.
  - 테스터 전용(`hidden`) 게임의 꾸미기는 그 게임 페이지의 '이 게임 상점'에서만 보인다(build.py `HIDDEN_SHOP`·`shop_js(path)`). /bonus 와 다른 페이지에는 안 나오고, `hidden` 을 지우면 저절로 모든 곳에 나온다(2026-12-28 얼음! 인형가게).
- 여는 날과 상점 그림(2026-12-27): `DESIGNS`·`THEMES`·`GAME_ITEMS` 줄의 `"from":"YYYY-MM-DD"` = 그날 0시(KST)부터 보이고 팔림, 14일 NEW. 카드 그림 `static/img/shop/<게임>-<종류>-<id>.webp`(288×216, 4만 바이트 미만, 스킨의 종류는 `d`, 기본 모습의 id 는 `base`. 사는 창의 큰 그림은 `shop/big/`)는 `python playground/shopshots.py` 가 실제 게임을 띄워 찍는다(찍는 법은 `scripts/shop_shots.js`). 사는 창(`B.ask`)의 한 줄 소개는 `static/js/shop-say.json`. 자세한 것은 docs/GAME_QUALITY.md 5장.
- 스킨(겉모습만, 판정 동일): build.py `DESIGNS`(별빛: 냥냥 요격기 6·원반 UFO 8·드래곤 파이터 12 / 통통: 냥이 5·개구리 7·우주인 10) + `SKINS` 색(0~5). 그림은 starlight.js `shipSprite`, tongtong game.js 그리기 코드.
- 코드: build.py `BONUS_JS`(window.Bonus: checkin/spend/ach/buy/skin/design), `BONUS_CSS`, `BONUS_BODY`. 게임 boot 옵션 `bonus`, `skin`, `design`.

## 가입 없는 프로필 (/profile, 2026-11-13 BK)
- 별명(아바타 이모지 + 한글·영문·숫자 2~10자) + 복구 코드(12자리, 60비트). 코드로 다른 기기에서 코인·스킨·출석·별명 이어 쓰기. 이메일·전화 등 개인정보 없음.
- 서버 `functions/api/profile.js` (new/get/put/del), D1 `profiles`(코드 해시만 저장)·`ptries`(IP 해시 하루 횟수). 테이블은 첫 호출 때 자동 생성(BK 할 일 없음). 틀린 코드 하루 10번 넘으면 차단. 1년 안 쓴 프로필 자동 삭제.
- 별명 규칙·욕설 목록 `lib/nick.js` 하나를 서버(profile.js·score.js)와 화면(build.py가 그대로 넣음)이 같이 쓴다. 순위 별명은 자동 별명 또는 프로필 별명만 허용.
- 동기화: 코인·스킨이 바뀌면 1.5초 뒤 저장(rev 번호로 충돌 시 서버 최신본 채택), 페이지 열 때 10분에 한 번 최신본 확인.

## 오늘의 숫자 퍼즐 (/games/numpuzzle, 2026-11-14)
- 오리지널 하루 1세트 퍼즐: 숫자 4개를 **모두 한 번씩** 써서 목표 수 만들기 × 5판(쉬움→최고 난도). 빼기·나누기는 큰 수→작은 수 자동, 결과는 1 이상 자연수, 나누기는 나누어떨어질 때만.
- 문제: `seeded('numpuzzle'+KST)` 로 매일 자동 생성. 모든 계산 경우를 풀어서(solveAll) 풀이가 있는 목표만 고르고, 풀이 경우 수로 난이도를 맞춤(400일치 생성 검사 통과). 사람이 할 일 없음.
- 점수: 혼자 푼 판 1000·힌트 판 600·포기 0 + 시간 보너스 (600−초)×3. score.js MAX.numpuzzle=7000. 진행·시간은 localStorage `np_d_<날짜>`(새로 고침해도 이어서, 탭을 떠나면 시간 멈춤), 연속 기록 `np_st`.
- 공유: 🟩🟨🟥 + 속도 ⚡🙂🐢 두 줄(답이 새지 않게 숫자·연산 없음). 다 풀면 순위 없는 연습 문제 무한.
- 미니 상점(게임 안 탭): 타일 테마 사탕 6·나무 8·분필 10·황금 15, build.py `THEMES` (g=numpuzzle, own `h:numpuzzle:<id>`), 사이트 공통 코인. 업적 `np5`(5판 모두 힌트 없이) 🪙3.
- 테스트: `#npdebug` → `window.__np` (gen, solveAll, pz(), tap, op, practice), 순위·연속 기록 안 남김.
## 하늘 탑 쌓기 (/games/tower, 2026-11-14 BK)
- 오리지널 원터치 타이밍 탑 쌓기. 2D 캔버스 `games/tower/game.js` 하나(번들 없음). 블록·배경·효과음 모두 코드로 생성, 외부 파일 없음.
- 규칙: 블록이 좌우로 움직이고 누르면 떨어짐. 삐져나온 부분은 잘림, 완전히 빗나가면 끝. 퍼펙트(±5) = 안 잘림, 3연속부터 폭 +8(최대 210). 점수 = 층×10 + 퍼펙트 보너스(연속마다 +5, 최대 +25). score.js MAX.tower=100000.
- 매일 같은 판: `seeded('tower'+KST)`, 층마다 R() 3번(시작 방향·속도 흔들림·바람 층). 20층부터 30% '바람 층'(속도 출렁임). 속도 140→(50층)310→(160층)431 px/s.
- 배경은 높이 따라 노을 도시 → 구름 → 별 → 행성. 10층마다 높이선, 🚩 오늘 최고 층.
- 꾸미기(겉모습만): DESIGNS tower 케이크 탑 5·벽돌 성 7·얼음 궁전 10·전설 무지개 크리스털 탑 50 / THEMES 노을 하늘 10·벚꽃 하늘 15·오로라 밤 20. 기본 블록은 '내 네온 색'(SKINS), 꼬리 효과는 착지 입자, 사운드 팩은 네모파. 업적 ACH tw30(30층) 🪙3.
- 멈춤: 한 판 1번(Ⅱ/P), 멈춘 동안 화면 가림, 3-2-1 재개. 자동 멈춤(탭 전환) 무료. 이어하기 없음(꾸미기 전용 원칙).
- 테스트: `#twdebug` → `window.__tw` (start(), build(n, 오차), setLook(디자인, 테마), dbg.bot=true 자동 플레이, state()). 디버그 판은 순위 제출 안 함.

- 미니 상점: DESIGN_GAMES·DESIGNS·THEMES 에 tower 를 넣어 두었으므로, 게임별 상점(gshop, 별도 PR)이 들어오면 이 게임 페이지에 자동으로 생김. 그 전에는 /bonus 전체 상점에서 살 수 있음.

## 생존 로그라이트 (네온 생존자, 2026-11-14)
- 오리지널 장르 게임(특정 기존 게임의 이름·캐릭터·그림·음악 사용 안 함). 페이지 `games/survivor/`, 본체 `static/js/survivor.js`(번들 없음, 페이지 열리고 미리 불러옴). 포스터 `static/img/survivor-poster.jpg`.
- 매일 같은 판: 적 등장 `seeded('survivor'+KST+'#spawn')`, 드롭 `#drop`, 레벨업 카드 `#c<레벨>`. 고정 스텝(1/60초) 업데이트라 기기 속도와 무관. 점수 상한 `functions/api/score.js` MAX.survivor.
- 3분(180초) 생존 = 클리어(+5,000, 업적 `sv3`), 이후 무한 모드 선택. 이어하기 🪙1·멈춤 1번은 다른 게임과 같은 규칙.
- 꾸미기: build.py DESIGNS·THEMES g="survivor". 게임 안 미니 상점은 임시 `Bonus.mini`(.mini-shop) — 공용 게임 상점(#gshop) 머지되면 제거.
- 테스트용: `#svdebug` → `window.__sv` (bot(true), fast(n), god(true), give('laser',3), step(n), time(t)). 디버그 판은 순위에 안 올라감.
## 별사탕 합치기 (2026-11-14 BK)
- 오리지널 물리 합치기 퍼즐 `games/starcandy/` (번들 없음, game.js 하나). 같은 단계 별사탕 둘이 닿으면 한 단계 위로 합쳐짐, 11단계(별가루 … 무지개별 · 달사탕 · 은하수 사탕). 그림·효과음 모두 코드로 생성. 특정 기존 게임의 과일·캐릭터·상자 그림을 따라 하지 않는다(별사탕·유리병·네온).
- 물리: 베를레 적분 + 위치 보정(1/240초 간격, 4회 반복), 위로 튀는 속도 상한(병 밖으로 튀어 나가지 않게). 넘침선 위에 1.2초 넘게 산 별사탕이 2초 넘게 걸치면 끝.
- 매일 같은 판 = 떨어뜨리는 순서 `seeded('starcandy'+KST)`(작은 5단계 중). 점수 상한 `functions/api/score.js` MAX.starcandy. 업적 `sc8`(무지개별 처음 만들기 🪙3).
- 미니 상점(BK 11/14: 게임 안에서 그 게임 꾸미기만): 게임 아래 '🛍️ 별사탕 미니 상점' 탭(별사탕 모양 / 병 배경). 코인은 사이트 공통 1종(window.Bonus). build.py `DESIGNS` g=starcandy(구슬 사탕 5 · 젤리 행성 8 · 보석 별 12 · 전설 은하수 별사탕 50), `THEMES`(딸기 우유 병 10 · 바닷속 병 15 · 눈꽃 병 20). /bonus 전체 상점에도 같이 보임. 겉모습만, 크기·무게·점수 동일.
- 은하수 단계(BK 11/14 승인): 은하수 사탕 둘이 사라질 때마다 gal+1 → 점수 배수 1+0.1×gal, 넘침선 2씩 내려옴(최대 +10), 떨어지는 별사탕에 큰 단계(박하별) 비중 증가. 병이 넘칠 때까지 무제한.
- 테스트용: `#scdebug` → `window.__sc` (start, drop, aim(x), bot(n), fill([단계…]), settle(n), state()). 디버그 판은 순위 제출 안 함.

## 틀린그림찾기 그림 (2026-11-14 업그레이드)
- BK 피드백 "도형 같아 유치함" → `games/spot/game.js` 가 일러스트 장면을 코드로 직접 그림(외부 이미지·폰트 없음, 저작권 문제 없음). 장면 3종(거실·바닷가·골목) × 시간대(낮·노을·밤), 그라데이션·광택·그림자·소품 20~30개.
- 2차(BK 11/14 "조금 더 현실적으로", 사진은 안 씀): 굵은 외곽선 제거, 빛 방향 음영·접지 그림자(블러)·원근 바닥·창빛·대기 원근·물결 반사·종이 질감·비네트. 그리는 순서·난수 사용은 그대로라 같은 날 문제(차이 위치)는 바뀌지 않음.
- 물체마다 바꿀 수 있는 방식(색·없어짐·크기·좌우 뒤집기·위치·모양)이 정해져 있고, 서로 떨어진 5곳을 골라 차이를 만든다. 같은 방식은 하루 2번까지. 매일 같은 판 = `seeded('spot'+KST)`. 점수 규칙(3000-10/초)은 그대로.
- 테스트: 주소 끝 `#spdebug` → `window.__sp` (O 원본, B 바뀐 그림, diffs, cen()).
- 외부 무료 소스를 쓸 때는 CC0/퍼블릭 도메인 등 상업 이용·수정 허용이 확인된 것만, 출처를 `CREDITS` 파일에 남긴다. 다른 게임 그림, 출처 불명 이미지는 금지.
## 트래픽 폭주 대비 (2026-11-14)
- `functions/api/_middleware.js`: 모든 /api/* 를 감싼다. 순위(GET /api/score: 오늘 15초·7일 2분)·게시판 목록(20초) 엣지 캐시, 주소에 `f=` 가 있으면 새로 읽음(내 기록 올린 직후).
  D1 오류·한도 초과는 503 `{error:"busy", msg}` 로 바꿔 화면이 "잠시 쉬는 중"을 보여 준다. 환경변수 `API_PAUSE=1` 이면 저장(POST)만 멈춤(/api/admin 제외).
- 화면: 순위 저장이 실패하면 `nr_pend_<게임>` 에 두었다가 같은 날 다시 열면 재전송. 기다리는 기록은 서버가 받았다고 답한 뒤에만 지우고(먼저 지우면 올리는 사이에 창을 닫았을 때 사라짐), 게임이 스스로 '오늘 최고'를 보여 줄 때는 `nr_best_` 를 직접 읽지 말고 못 올린 기록까지 보는 `dayBest('<게임>')` 를 쓴다(2026-12-28, `tests/test_raksil_rank_keep.py`). 프로필은 바뀐 게 없으면 저장 요청을 안 보내고(`nr_psent`), 서버가 진짜 `nocode` 라고 할 때만 기기에서 코드를 지운다.
- 새 API를 만들 때: 같은 사람에게 매 판 요청하지 말 것, 오래된 행 삭제는 확률로 가끔, WHERE 조건 열에 색인. 사용량 알림은 `.github/workflows/cf-usage.yml` (plan/SCALING.md 8장).

## 별똥별 피하기 v2 (2026-11-14 디자인 개편)
- 규칙·점수·같은 판은 1판 그대로(별똥별·별 생성 순서와 R() 호출 순서 동일). 고정 프레임 1/60, 경기장 폭 400(높이 560~820, 속도는 높이에 비례).
- 페이지 `games/dodge/` (포스터 `static/img/dodge-poster.jpg`), 본체 `static/js/dodge.js`(번들 없음, 시작 누를 때·잠시 뒤 미리 불러옴), `ownfs`.
- 상점 아이템(내 캐릭터 ufo/cat/astro, 별똥별 모양 ice/candy)은 `Bonus.gitem('dodge',…)` 그대로, 모두 코드로 그린 그림.
- 테스트: `#dgdebug` → `window.__dg` (bot(true), fast(n), god(true), skin('cat','candy'), poster()).
- 그래픽 품질 기준: docs/GAME_QUALITY.md (계획 폴더 plan/GAME_QUALITY.md 와 같음).

## RPG 캐릭터 3D 스프라이트 (네온 레이드, 2026-11-14)
- BK 결정(11/14): 코드로 그린 캐릭터 대신 무료(CC0) 3D 모델을 미리 렌더링한 2.5D 스프라이트를 쓴다. 게임은 2D 캔버스 그대로(three.js 실시간 아님).
- 모델: KayKit Adventurers 1.0 (Kay Lousberg, CC0, 표기 의무 없지만 body.html에 출처 표기). 라이선스 `src3d/chars/LICENSE-KayKit.txt`. 모델 파일은 저장소에 넣지 않고 `node chars/fetch.mjs` 로 받는다.
- 직업별 설정(모델·무기·색·애니메이션 프레임) `src3d/chars/classes.js`. 프레임 이름 = raid.js POSE 키 20개.
- 다시 만들기: `cd src3d && npm install && node chars/fetch.mjs && node chars/render.mjs [직업…]` → `static/img/raid/<직업>.webp`(5x4, 칸 360x320, 발 155,295, 1단위=1.2px). 확인용 `--sheet` 는 chars/sheet-*.png (커밋 안 함).
- 적 3종: KayKit Skeletons(CC0) 뼈를 금속색으로 칠한 '기계 골격'(3x2 칸, 걷기3·준비·휘두르기·맞음). 아이템 `props.webp`(코인·강화석 8방향 회전, 상자·회복 구슬·젤리·나무 상자; 코인·상자는 KayKit Dungeon Remastered CC0, 나머지는 직접 만든 3D 도형). 보스 열차 칸·머리·드론 `boss.webp` 는 직접 만든 3D 도형. 4장 새 적·보스(광고 드론 6프레임, 간판 거미 몸통·다리 마디, 서버 히드라 몸통·머리 2종, 균열 군주 에코 몸·망토·칼) `boss2.webp` 도 직접 만든 3D 부품이고, 게임에서 부품을 2D로 움직인다(다리 늘이기·망토 흔들기·칼 회전). 그림을 못 불러오면 예전 코드 그림으로 그린다. 11/14 동작 프레임 확대: 직업 아틀라스 8x6=48칸(대기 4·달리기 8·공격 자세마다 앞뒤 사이 프레임), 적 4x4=14칸(걷기 8·준비·휘두르기·맞음 2장씩). 필살기는 화면 컷인(띠·캐릭터·이름·집중선) + 발밑 마법진 + 충격파·빛기둥.
- 이펙트(BK 11/14): shadowBlur 대신 색별로 한 번 구운 빛 번짐 스프라이트(`glowTex`, `glw`)를 'lighter' 합성으로 겹친다(폰에서 더 가벼움). 베기 초승달 2겹·끝 빛, 타격 섬광, 적 휘두르기 궤적·준비 경고, 폭탄 위험 원, 보스 레이저·돌진 경고, 불덩이 꼬리, 유성 낙하 꼬리·충격파.
- raid.js `ATL`: 시작할 때 5장 미리 불러오고, 못 불러오면 예전 코드 그림으로 대체. 아틀라스를 바꾸면 `ATL.V` 를 올려 캐시를 깬다.
- 몽글숲 아지트(같은 날): 몽글이 몸(발·몸·팔·새싹/도토리/꽃)을 직접 만든 3D 모델로 렌더(`node chars/render.mjs mongle` → `static/img/mongle/mongle3d.webp`, 팔레트 4 x 모습 5, 칸 400x420, 1단위=3px). 얼굴·표정·옷은 mongle-art.js 2D로 얹는다. 씨앗 단계는 2D 그대로. 늦게 불러오면 `A.on3d` 로 캐시를 다시 그린다.

### 11/14 정식 릴리즈 · 동료 3종 · 꾸미기 30종 (BK)
- 네온 레이드·몽글숲 아지트: 테스터 제한(`hidden`, tester.js 확인) 해제 → 정식. 몽글숲 산책은 실제 시간(30분·2시간·6시간).
- 홈 '네온 레이드 협동' 바로가기 카드 삭제(협동은 게임 안 협동 탭).
- 협동 인원수 난이도: 적 체력만 일반 100/160/220/280%, 보스 100/150/200/250% (raid.js mkEnemy, 호스트 계산). 공격력 그대로.
- 동료 3종(raid.js PETS): 뭉치(균형·수집, 넓은 끌어오기) · 콩불(공격: 찌르기 180%, 주인 공격 +2~5%) · 단단이(방어: 체력 +4~10%, 7초마다 1.5~3% 회복). 레벨 공유, 동료 탭에서 자유 교체.
- 꾸미기 30종(raid.js SKINS): 옷 색 16(픽셀 재채색, 피부·금속 유지) · 오라 8 · 자국 6. 골드로 구매(겉모습 전용, 능력치 없음), 직업별 착용, 미리보기. 협동 상대 화면엔 아직 기본 모습.

### 11/15 전투 공간·적 공격 (BK)
- 바닥(싸우는 곳) FY0 236→204, FY1 344: 위아래 폭 약 1.3배. 배경 그림은 원래 높이(BGH) 그대로 두고 위쪽만 잘림.
- 캐릭터·일반 적 그림과 몸 크기 CS=0.82 (보스는 그대로).
- 적은 모두 오른쪽에서 등장.
- 일반 적 공격(raid.js AKS/eAtk): 정비병 휘두르기·렌치 던지기·돌진, 방패 수리공 휘두르기·바닥 충격파·전기탄, 정비반장 휘두르기·연속 지진·부채꼴 탄·돌진. 돌진은 빨간 줄+화살표 경고(위험 'rush'), 협동은 각자 판정.

## 게임 포스터 자동 갱신 (2026-11-15 BK)
- 전체 화면 게임의 시작 전 포스터 `static/img/<slug>-poster.jpg`(1280x720)와 공유 이미지 `static/og/<slug>.jpg`(1200x630)는 손으로 만들지 않는다. meta.json `"poster"` 조리법(디버그 주소·시작 후 실행할 JS·기다릴 시간)대로 `scripts/game_posters.js` 가 실제 게임 화면을 찍는다.
- `python playground/posters.py` = 바뀐 게임만(`static/img/posters.json` 해시 비교), `--all` 전부, `--check` 확인만. 필요: Pillow, Node + playwright.
- main 에 게임 코드·그림이 바뀌면 Actions `posters` 가 자동으로 다시 찍어 커밋한다.
- build.py 가 게임 본문 그림 주소와 og:image 에 `?v=<내용 해시>` 를 붙여 폰 캐시에 옛 포스터가 남지 않게 한다.
- 규칙·조리법 예시: docs/GAME_QUALITY.md 2-1.

## 순 방문자 수 (관리자 전용, 2026-11-15)
- 모든 페이지 공통 스크립트(build.py `VISIT_JS`)가 브라우저마다 하루 1번 `POST /api/visit` (5raksil.com 주소에서만, /admin·자동화 브라우저 제외, 1.5초 이상 머문 경우).
- 서버 `functions/api/visit.js`: IP를 (날짜+VOTE_SALT)로 해시해 하루 1명만 셈(원본 IP 저장 안 함), UA 봇 제외. 지난날은 `visit_daily` 날짜별 숫자로 접고 해시 삭제.
- 보기: /admin 의 '📈 순 방문자 수'(오늘·어제·최근 7일·30일 + 30일 막대). 7일·30일은 하루 순방문의 합(날짜를 넘는 같은 사람 구분은 개인정보 때문에 하지 않음).
- D1 부담: 새 방문자 1명당 쓰기 1행 + 하루 1번 정리. 하루 수천 명이어도 무료 한도(쓰기 10만 행/일) 안.
- 돈삼촌(don3chon.com)도 같은 /api/visit 로 보낸다(2026-11-15, src/pipeline/site.py `VISIT_JS`). Origin 이 don3chon.com 이면 `d3_visits`/`d3_visit_daily` 에 따로 세고, /admin 에 두 사이트가 나란히 보인다. Origin 이 두 사이트가 아니면 세지 않는다.
- 돈삼촌 관리자(don3chon.com/admin)는 /api/vstats 로 d3 숫자만 읽음(admin.js gate 공유, CORS don3chon.com 만).

## 게임별 이용자 수 누적 (관리자 전용, 2026-12-05)
- 공통 스크립트(build.py `GAMEPLAY_JS`, `VISIT_JS` 바로 뒤): `/games/<slug>`(영어판 `/en/<slug>`)를 1.5초 이상 연 브라우저가 게임마다 하루 1번 `POST /api/play?k=o&g=<slug>`, 한 판이 끝나면(Bonus.played → `nrPlay`) `k=p`(같은 게임 3초 안 중복은 안 보냄). 5raksil.com 에서만, 관리자 기기(localStorage `nr_dev`)·자동화 브라우저 제외.
- 서버 `functions/api/play.js`: (IP+게임+날짜+VOTE_SALT) 해시 16자리와 그 사람 오늘 판 수(최대 300)만 `gplay` 에 그날 하루, 지난날은 `game_daily(day, game, users, players, plays)` 로 접고 해시 삭제. 이 표가 계속 쌓이는 기록(지우지 않음).
- **새 게임은 할 일 없음**: 게임 목록을 서버에 적지 않고 slug(영문 소문자·숫자 2~11자, tests/test_raksil_play.py 가 검사)를 그대로 센다. 이상한 이름은 하루 60개 게임까지만 받음. 판 수는 게임이 판 끝에 `Bonus.played`·`submitScore`·`nrPlay(slug, 점수)` 중 하나를 불러야 잡힌다(이용자 수는 부르지 않아도 잡힘, tests/test_raksil_play.py 가 모든 게임을 검사). 끝이 없는 키우기·RPG(몽글숲 `mongle`, 끊어진 하늘 `sky`)는 게임을 연 번 = 1판, 네온 듀얼은 iframe 본체(static/duel-app/game.js endMatch)가 부모 `nrPlay('duel', 이긴 라운드)` 를 부른다.
- 보기: /admin '🎮 게임별 이용자' — 오늘·어제·최근 7일·30일·전체, 게임 이름을 누르면 날짜별. 7일 이상은 날마다 센 숫자의 합. 숫자는 배포한 날부터(그 전 기록 없음).
- 아이디별 기록(BK 12/5 '아이디 날짜 등' → '프로필 별명별로 남기기'): 프로필이 있는 사람이 판을 끝내면 `k=p` 본문에 `{c: 복구 코드, s: 점수}`(submitScore 가 부르면 점수, Bonus.played 만이면 0; 같은 판 두 호출은 0.5초 안에 묶음). 서버는 코드를 프로필 해시로 바꿔 프로필이 있을 때만 `pgame(h, game, day, nick, n, best)` 에 쌓음(지우지 않음). 프로필 삭제 때 같이 삭제, 복구 코드 재발급 때 h 이동. /admin '🪪 아이디별 게임 기록'(게임·기간 고르기, 별명 누르면 날짜별). 개인정보처리방침 3장에 안내.

### 11/15 보스전 무대·음악·등장 컷 (BK, 정면 대치형 대신 횡스크롤 유지)
- 보스 등장 2.4초 클로즈업(raid.js bossCut): 대화가 끝난 뒤 재생, 보스 이름·설명.
- 보스방 배경(bossArena): 마그나 레일=터널 입구·경고등, 간판 거미=폭풍 옥상·쓰러진 간판·거미줄 케이블, 서버 히드라=서버 코어·케이블, 에코=하늘의 큰 균열·떠 있는 섬. 움직이는 분위기(bossAmb): 불씨, 회전 경고등, 번개, 데이터 비, 떠다니는 파편.
- 보스 곡(BMUS/bossMusic): 보스마다 템포·코드·멜로디·음색이 다르고, 분노(체력 절반) 뒤엔 하이햇·옥타브가 더해짐.
- 수정: 배경 그림 높이를 BGH(236)로 만들어 늘어짐 없앰(11/15 바닥 넓힐 때 생긴 문제).

### 11/15 협동 살리기 (BK)
- 협동에서 쓰러지면 그 자리에 누워 못 움직이고, 다음 방에서도 저절로 일어나지 않음(위치만 같이 옮겨짐).
- 살아 있는 동료가 가까이(REV_R 64) 가서 E 키 또는 💚 살리기 버튼 → 1.5초 제자리 유지(움직이거나 맞으면 취소) → 'rev' 메시지 → 체력 40%로 일어남. 진행 게이지는 양쪽 화면에 보임(me().rv). 모두 쓰러지면 끝(그대로).

### 네온 레이드 난이도·필살기·엔딩 (11/15)
- 난이도 상향: 적 체력·공격력 배율 증가, 공격 후 쉬는 시간 단축.
- 일반 적 필살기(체력 60% 이하에서 1회): grunt 회전 렌치, shield 방패 돌진, elite 폭주 내려찍기. "필살기!" 배너·붉은 오라로 예고.
- 공격 디테일: 투사체 꼬리, 휘두르기 끝 불꽃, 피격 섬광·링.
- 4장 보스 처치 → 대사 뒤 엔딩(균열 닫힘 → 해돋이 옥상 대사 → 크레딧 → THE END). 1.5초 뒤부터 누르면 건너뛰고 기록 화면으로. `startEnding/drawEnding/endMusic`.

## 심사 대비 색인 정리 (2026-11-16)
- 밸런스게임 질문 페이지 `q/<id>` 는 noindex(사이트맵 제외). 질문 한 줄 + 해설 1~2문장이라 애드센스·애드핏 심사에서 얇은 페이지로 보인다. 공유 링크·직접 방문은 그대로.
- 도전 순위 `/rank` 도 noindex(숫자만 JS로 채움).
- 글이 짧던 게임 4개(reaction·stop·majority·chosung) body.html 에 설명 한 단락씩 추가.

## 게이머 면허증·도트 프사 (/games/pixelcard, 2026-11-16)
- BK가 안티그래비티로 만든 도구를 게임 페이지 틀로 옮김(docs/ANTIGRAVITY.md). 순위 없음, genre `etc`. 사진은 캔버스에서만 처리.
- 코인: 저장·공유가 끝났을 때 `Bonus.played('pixelcard')`(첫 플레이 🪙1 + 미션). 테두리 오로라·황금은 GAME_ITEMS `pixelcard/fr` (🪙4·🪙8), 기본·체리 핑크는 무료. 칭호 목록엔 가진 상점 칭호만 + 카드 전용 문구.

## 네온 올가미 (/games/lasso, 2026-11-16)
- BK 안티그래비티 제작 오리지널 게임(선으로 고리를 닫아 안의 코어를 잡기). 2D 캔버스, game.js 하나, 외부 파일 없음.
- 오늘의 판 = 시작 배치 KST 날짜 고정 + 순위(score.js MAX.lasso 5,000,000), 연습 = 순위 없음. 휴대폰 세로 640×750 / 그 밖 800×600(넓이 같음).
- 테스트: `#nldebug` → `window.__nl` (start, loop(점 배열), state, end), 디버그 판은 순위 제출 안 함.


## 색인 강화 (2026-11-16)
- feed.xml = 공략 글(/guide/*) 최신순 50개. q 페이지는 noindex 라 피드에서 뺌.
- don3chon.com 모든 페이지 푸터에 5raksil.com 링크(구글이 돈삼촌 색인 페이지를 통해 5락실 발견).
- BK: GSC URL 검사 → 색인 생성 요청(하루 약 10개), feed.xml 사이트맵 추가 제출, 네이버 서치어드바이저·Bing 웹마스터 등록.
- 네이버 IndexNow (2026-11-22): 서치어드바이저 수집이 11월 중순 5페이지 뒤 멈춰서 추가. 키 파일 `static/51a65e446919aab35804afef44b9a0ad.txt`(공개용, 지우거나 이름 바꾸지 말 것). Actions `indexnow` 가 main 에 게임·공략이 들어오면 배포를 기다렸다가 새·바뀐 주소(사이트맵에 있는 것만)를 네이버·빙에 보낸다. 손으로 전체 보내기: Actions → indexnow → Run workflow → '사이트맵 전체 보내기'. 사이트맵·RSS 는 11/12 서치어드바이저 제출 완료.

## 네온 듀얼 (BK 제작 3D 대전, 2026-12-05 ~ 12/26 서비스 종료)
- **12/26 내림**(BK 카드 '내리고 에잇섬 연습장 만들기'). 게임 페이지·공략·공개방 목록·상점 아이템을 뺐고, 본체 폴더는 에잇섬이 같이 써서 남겼다. 아래는 본체 파일 설명 기록.
- 본체는 BK 원본 그대로 `static/duel-app/`(index.html·game.js·assets.js·audio.js·three.js·PeerJS·models/Mannequin.glb·models/guns.glb). 게임 페이지 `games/duel/` 이 시작 버튼을 누르면 `/duel-app/index.html` 을 전체 화면 안 창(iframe)으로 연다. `/duel-app/*` 은 noindex(_headers), 방문 신호는 바깥 페이지가 보냄.
- 총 모델 `static/duel-app/models/guns.glb`: Quaternius Ultimate Gun Pack(CC0, opengameart.org/content/low-poly-guns-pack)에서 8종(Bullpup_1·AssaultRifle_2·AssaultRifle2_4·SubmachineGun_2·SniperRifle_4·Shotgun_ShortStock·Pistol_5·Revolver_2)을 골라 길이 1·총구 -Z로 맞춰 묶고 weld·quantize(KHR_mesh_quantization)로 줄임. 냉동총·활·칼·주먹·수류탄은 코드 모델.
- 12/11 손맛: 반동 3겹(총 모델 용수철 vm, 보이는 화면 툭 vp, 조준 반동 pitchKick 멈추면 빠른 복귀·연사 좌우 무늬), 화면 후처리 셰이더 renderPost(선명·대비·채도·가장자리·입자, 설정 '🎞 화면 보정' localStorage neon_duel_post_v1, WebGL2만), 소리(audio.js: 총 3벌·연사 꼬리 줄임·저음, hit 몸/머리, kill, whiz 스침, stepAt 상대 발소리, 금속 장전음). pixelfx(Free Pixel Effects Pack, CC0, opengameart.org/content/free-pixel-effects-pack)는 실사풍 3D와 화풍이 섞여 12/11 BK 카드로 듀얼에서 뺌 → 2D 게임에 쓸 후보.
- 캐릭터 모델 `static/duel-app/models/Mannequin.glb`: Quaternius Universal Animation Library(CC0, quaternius.com·itch.io)의 마네킹에서 동작 10개(Idle·Walk·Jog·Sprint·Crouch_Idle·Crouch_Fwd·Pistol_Idle·Hit_Chest·Death01·Jump_Loop)만 남기고 손가락 트랙 정리·quantize(505KB, 원본 45개 중 더 필요하면 scratchpad 아닌 원본 zip 에서 다시 뽑기). 꾸미기 = `static/duel-app/avatar.json` 한 곳(슬롯 av_c 몸 색·av_h 모자·av_f 얼굴·av_b 등·av_a 소품 색·av_e 표정(12/6, assets.js faceTexture 가 캔버스로 그려 머리 앞 곡면에 붙임, 맞으면 hurt·쓰러지면 dead); assets.js `AVATAR`가 읽음, "c.h.f.b.a.e" 번호 문자열을 roster·hello 로 주고받음 → 새 항목은 목록 맨 뒤에만, 순서 바꾸기·지우기 금지; 관절은 팀색, AI 는 회색 `bot`). 12/6 코인 상점: p>0 항목은 build.py `_duel_avatar_items()`가 GAME_ITEMS(g:duel)로 만들어 5락실 게임 상점·/bonus·/admin 에 자동으로 뜸. 게임은 부모 페이지 `Bonus.state().own` / `gitem` / `setGitem` 으로 사고 입음(두 번 눌러 사기), 5락실 밖에서는 무료만. 12/6 소품 3D: `models/acc.glb`(92KB) = Higgsfield Tripo text→3D 색 없는 모양 5개(카우보이·왕관·헬멧·헤드셋·무전기 배낭, 1개 2.5 크레딧, 상업 이용 OK), 노드 이름·자리 맞춤은 assets.js `ACC_FIT`, 소품 색으로 칠함, 못 불러오면 코드 모양. 원본 GLB /mnt/project-files/5raksil-duel/higgsfield-원본/, 합치기 스크립트 scratchpad gconv/mk_acc.mjs(UV 빼기→weld→simplify 0.3→quantize). 제트팩 GLB 는 모양이 엉켜 안 씀. 예전 Soldier.glb(Mixamo 원본)는 뺌.
- 에잇섬(12/13, 테스터 전용 체험판 `games/eightsome/`, meta hidden): 본체는 같은 폴더의 `static/duel-app/island.html`·`island.css`·`island-sim.js`(three.js 없이 판 상태·봇, 나중에 서버 판정용)·`island-world.js`(섬 그림)·`island.js`(화면·입력). 네온 듀얼의 vendor/three·assets.js(guns.glb)·audio.js 를 같이 쓰지만 네온 듀얼 파일은 고치지 않는다. 적 모델 `models/island/soldier.glb`(Quaternius CC0, 출처 `models/island/LICENSE.md`, 만드는 법 `tools/island_char_build.mjs`). 판 수는 게임 페이지 game.js 가 본체 `__isle.state().over` 를 보고 `Bonus.played('eightsome')`. 사진 찍기 `tools/island_shots.js`.
- 에잇섬 **오늘의 섬**(12/21, 순위 1단계): `static/duel-app/island-daily.js`(시작 화면 카드·결과 화면 순위·자랑 카드, 본체와는 `__isleCore.startDaily(run)` / `ISLE_DAILY.result(info)` 로만 이어짐). 씨앗 = `seedOf(KST 날짜)`(FNV-1a 정수 해시, 1~999,999,937), 혼자 + 봇 7명·섬·모두 적, 하루 3번(`localStorage.isleDaily`, 서버는 D1 `stries`). 점수(정수, score.js `MAX.isle` = 9389): 1위 7000 + 처치×300 + 시간(360초에서 8초마다 10, 최대 280) + 체력÷10 / 2~8위 (8−순위)×1000 + 처치×100 + 10. POST `/api/score` `{game:"isle", day, nick, place, kills, secs, hp}` → 서버가 `isleOk`(처치 ≤ 7, 1위는 60초 이상·체력 1 이상, 탈락은 체력 0·처치 ≤ 6)로 거르고 `isleScore` 로 다시 계산해 저장, 답 `{ok, score, best, rank, left}`; 4번째는 429 `{error:"limit"}`. 다른 게임의 POST·GET 은 그대로. '첫 물때' 표시 = 기록 꾸러미 isle 의 `ft:1`(12/25~1/7 KST 에 한 판 끝내면, `island-prog.js`·profile.js `cleanIsle`/`mergeIsle`·build.py `MI` 가 모두 '한쪽에 있으면 있음'). 도전 링크 `/games/eightsome?c=점수&n=별명&d=날짜` 는 게임 페이지 game.js 가 `nickOk`·날짜 모양·점수 상한을 본 뒤 본체 주소에 붙여 넘김(보여 주기만). 시험 `tests/test_isle_daily.py`.
- 사이트 상점 아이템: GAME_ITEMS `duel` 조준점 색(xh)·총알 궤적(tr). 게임 안에서 `window.parent.Bonus.gitem('duel', k)` 로 읽음(duel-app/game.js `SITE_SKIN`).
- 멀티플레이는 PeerJS 공개 중계 서버(방 연결만) + 기기끼리 직접 연결. 다른 사람이 보낸 명단·궤적 값은 모양 확인 후 사용(글자 주입 막기).
- **12/5 부터 이 저장소 사본이 원본(마스터)**(BK: '안티그래비티에서 했던 건데 이리로 가져와서 이 파일 기준으로 수정'). 이후 수정은 `static/duel-app/` 에 바로 한다. 그래도 BK 가 바깥에서 고친 압축 파일을 주면: 직전 BK 판과의 차이만 patch 로 얹고 위 고친 점(가상 무기 이름·escHtml·roster/tracer 검사·SITE_SKIN·--nd-xh·제목/noindex/canonical·라이선스 문구)을 다시 넣는다.
- 순위 없음(점수형이 아니라 승패형).

## 얼음! 인형가게 (/games/dollshop, 2026-12-28, 테스터 전용)
- 밤의 장난감 가게에서 곰인형이 사탕을 머리에 쌓아 문으로 나가는 3D 잠입 게임. 본체 `static/dollshop-app/`(three.js 는 `/duel-app/vendor/` 것을 같이 씀), 게임 페이지 `games/dollshop/` 이 안 창(iframe)으로 연다. `/dollshop-app/*` 은 noindex(_headers).
- 파일: `sim.js`(규칙 엔진, 1/60초 고정 걸음·씨앗 난수라 node 에서도 같은 판) · `levels.js`(판 40개 + 오늘의 가게) · `models.js`(곰·인형 12종·주인·차림) · `toys.js`(진열 장난감 묶음) · `room.js`(방·바닥 물건) · `main.js`(화면·입력·카메라) · `audio.js`.
- 규칙은 하나: 손전등 빛 속에서 움직이면 의심이 오르고 다 차면 들킨다. 사탕을 많이 일수록 느리고 오래 흔들리며, 줍는 소리에 주인이 돌아본다. 문은 사탕 절반쯤(`need`, 판마다 `levels.js` 에서 따로 줄 수 있음)에서 열린다. 숫자는 `sim.js` `CFG`·`THEMES`.
- 별과 금빛 사탕(2026-12-28 기획 2판): 별은 문으로 이고 나간 사탕 수(`starsFor`: 문 개수 1개 · 70% 올림 `star2` 2개 · 전부 3개, 들킨 횟수와 무관). 문이 열린 뒤 바닥에 남은 사탕은 금빛이고, 금빛 사탕을 이고 들키면 문 개수를 넘긴 만큼 주인이 먹어 그 판에서 사라진다(`g.eaten`, 남은 것은 제자리). 금빛 사탕 하나마다 빛을 보고 멈췄을 때 남는 의심이 `greedKeep` 만큼 늘고 억울함 막는 시간이 `greedFair` 만큼 준다. 빛이 오기 전에 멈춰 있던 인형은 몇 개를 이고 있어도 안 들킨다(`tools/dollshop/rules_check.mjs` 가 지킴). 화면: 왼쪽 위 사탕 칸(`#pips`, 별 문턱에 별 칸, 먹힌 것은 ✕), 문 위 별 간판 3칸, 문이나 그 간판이 화면 밖이면 화면 끝 문 표시(`#darw`: 문 그림 + 같은 별 3칸, 닫혀 있으면 남은 사탕 수. 인형과 머리 위 사탕 탑은 가리지 않고 위·아래·옆으로 비켜 감), 사탕이 화면에 하나도 안 보이면 화면 끝 사탕 표시(`#carw`). 들킨 장면: 금빛 사탕이 주인 입으로 날아가 0.3초 물렸다가 '냠!' 하고 사라지고, 그때마다 '들켰다!' 아래 큰 별 줄(`.st3`)의 별이 하나씩 깨진다. 위쪽 칸·문 간판·문 표시도 같은 순간에 줄어든다(`leftNow()`: 규칙은 들킨 순간 지우지만 화면은 삼킬 때마다). 들킨 장면의 자리(`holdSpot`)는 카메라 앞 가구가 화면을 덮지 않는 곳을 고른다. 금빛 사탕을 먹히면 그 판 별 3개가 안 되므로 멈춤 창에 '다시 하기'(`#redo`, 두 번 눌러야 함)를 둠. 멈춘 동안에는 안내 글·말풍선·화면 끝 표시를 숨김.
- 장소마다 바닥이 다르다(`room.js` `rug()`·`deco()`): 가게는 땋은 깔개·장난감 길 놀이판·분필 그림, 백화점은 나침반 별 깔개·금테 긴 깔개·바둑판 깔개·발자국 스티커 길·색종이, 창고는 노란 선·바퀴 자국·포장 딱지, 다락방은 조각보 이불·윷놀이판·옛 신문·옛 사진. 새 장소를 만들면 `KS` 표에 그 장소만의 꾸밈을 3가지 이상 넣는다.
- 순위: 오늘의 가게(KST 날짜 씨앗, 모두 같은 판 90초)만 사이트 순위에 올린다. 인형마다 다른 작은 능력은 판에서만 쓰이고 오늘의 가게는 모두 같은 몸이다.
- 차림 4종(build.py `DESIGNS` g `dollshop`: bow·pack·muffler·cape, 겉모습만): `models.js` `dressBear`. 게임은 `window.parent.Bonus.design('dollshop')` 으로 읽는다.
- 휴대폰: 진열 장난감은 바닥 6m 칸마다 한 덩어리로 묶어 화면 밖 칸을 안 그린다(`toys.js` `ToyBatch`). 놀이 중 초당 27장을 1.5초씩 두 번 잇달아 못 그리면 해상도를 ×0.8 씩, 절반까지 낮춘다(`main.js` `PRS`). 자동 시험(`navigator.webdriver`)에서는 꺼지고 `#dsdebug&adapt` 로 켠다.
- 확인용 주소 `…/dollshop-app/index.html#dsdebug`: `__ds.start(n)`(0 = 오늘의 가게) · `__ds.skip()` · `__ds.god(on)` · `__ds.look(…)` · `__ds.info()`(그리기 수·삼각형·해상도 배율) · `#dsdebug&wear=<id>`(차림 미리 입기) · `__ds.hold(true)` 로 세우고 `__ds.fast(입력, n)` 으로 n걸음씩 넘기면 느린 자동 화면 찍기에서도 원하는 순간을 찍을 수 있다(세운 동안에는 그리기와 안내 글 시간까지 멈춘다. 화면 끝 표시 자리는 그리기가 돌아야 바뀌므로 자리를 볼 때는 `hold(false)` 로 잠깐 풀었다가 찍는다. `__ds.skip()` 뒤에는 100걸음쯤 넘겨야 카메라가 자리를 잡는다) · `__ds.drops()`(날아가는 사탕 목록) · `__ds.scr(x, y, z)`(그 자리의 화면 좌표).
- 도구 `tools/dollshop/`(README): `sync.sh`(브라우저용 js 를 node 용 .mjs 로 복사) · `valid.mjs`(판 검사: 주인·로봇 길이 가구를 지나는지, 사탕·문에 갈 수 있는지) · `stage_rates.mjs`(판마다 처음 하는 손·초보 손 통과율, 씨앗 40개 이상) · `daily_scores.mjs`(오늘의 가게 점수 분포) · `greed_rates.mjs`(별·금빛 사탕 잣대: 손 네 가지의 별과 통과율, 씨앗 20개 이상) · `rules_check.mjs`(별 문턱·들킴 규칙·미리 멈추면 안전) · `guide_numbers.mjs`(공략 글 표 숫자 다시 재기) · `comment_trap.mjs`(한 줄 문장 안 `//` 주석이 뒤 코드를 삼키는 것 찾기) · `serve_local.py`(빌드한 사이트 + 흉내 낸 /api/, 검수용). 숫자를 바꾸면 이 도구로 다시 재고 공략 글 표도 맞춘다.
- 검사 `tests/test_dollshop.py`: 주석 함정, 배너, 판 수, 규칙(node 가 있으면 `rules_check.mjs`), 화면 칸(`#pips`·`#carw`), 노린 순간(문 표시 별 3칸·큰 별 줄·주인 고개·장소별 바닥), meta, 차림 사다리와 그림, 테스터 전용인 동안 홈·상점·공략·사이트맵에 새지 않는지.
- 에셋은 모두 CC0(Poly Haven 가게 모델·무늬, OpenGameArt 곰 몸, Quaternius 뼈대·동작·로봇). 출처는 `THIRD_PARTY_NOTICES.md` 와 `dollshop-app/assets/**/LICENSE.md`.
- 겉모습(2026-12-28 BK '클로드로 만들었구나 라는 생각이 들게 하지 말아줘'): 화면은 문방구 물건(간판 `.sign`·공책 `.nb`·값표 `#tl`·영수증 `#res .p`·건물 `.fl`), 글꼴은 `static/fonts/dollshop-dohyeon.woff2`(단추·숫자)와 `dollshop-yeonsung.woff2`(간판·외침. 게임 글에 쓰인 글자만 들어 있어 **글을 바꾸면 `tools/dollshop/fonts.py` 를 다시 돌림**). 인형 몸매는 models.js `BUILD`, 목에 두른 것은 `neckwear`. 진열 규칙은 toys.js `LINE`·`stockShelf` 와 models.js `tops()`.

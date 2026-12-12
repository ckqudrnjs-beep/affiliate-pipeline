"""무료 자료(동전이 시트) 페이지 (/free.html, /free/<slug>.html, 2026-11-29 BK '기브앤테이크').

삼촌 채널 구독자 유입용으로 먼저 주는 자료. 조건 없이 누구나 내려받고, 끝에 '도움이 됐다면 구독'만 부탁한다
(구독·좋아요를 조건으로 주는 보상은 유튜브 가짜 참여 정책 위반이라 쓰지 않는다). 제휴 링크·상품 카드 없음.
파일: static/free/*.xlsx (원본 생성 스크립트는 project-files/free-sheets/src). 시트는 내 컴퓨터·드라이브에만 저장되고 서버로 아무것도 보내지 않는다.
"""
from __future__ import annotations

import html

HUB_TITLE = "동전이 무료 생활 시트"
HUB_DESC = "동전이 가계부, 공과금·난방비 기록장, 연말정산 카드 미리보기, 52주 저금표, 구독 정리표, 아이 용돈기입장, 명절·경조사 장부, 이사 체크리스트, 차계부, 태블릿용 동전이 캘린더, 삼촌 경제 한 컷 정리 PDF를 무료로 드려요. 회원가입이 없어요."

SHEETS = [
    {
        "slug": "gagyebu",
        "file": "dongjeoni-gagyebu.xlsx",
        "name": "동전이 가계부",
        "title": "동전이 가계부 무료 양식 (엑셀·구글 시트, 1년 누적)",
        "h1": "1년이 한 파일에 쌓이는 동전이 가계부",
        "card": "고정비는 한 번, 지출은 한 줄씩",
        "desc": "고정비는 한 번만 적으면 매달 자동으로 들어가고, 지출을 한 줄씩 적으면 분류별 예산 막대와 월별 요약·연간 그래프가 저절로 채워지는 무료 가계부 양식. 엑셀·구글 시트용.",
        "lede": "통신비·보험·구독료처럼 매달 같은 돈은 한 번만 적어 두세요. 나머지는 쓸 때마다 한 줄씩 적으면, 이번 달 분류별로 예산을 얼마나 썼는지와 1년 흐름이 저절로 정리돼요.",
        "points": [
            "고정비 탭에 한 번 적으면 1월부터 12월까지 월별 요약에 자동으로 들어가요.",
            "이번 달 탭에서 월을 고르면 분류별로 쓴 돈·예산·남은 돈이 막대로 보여요.",
            "월별 요약에 수입·지출·남은 돈·저축률이 12달 나란히 쌓여요.",
            "예산의 90% 아래면 동전이가 꼬리를 흔들고, 넘으면 귀가 축 처져요.",
            "분류 14개와 예산은 설정 탭에서 우리 집에 맞게 바꿀 수 있어요.",
        ],
        "tabs": "시작하기 · 이번 달 · 설정 · 고정비 · 기록 · 월별 요약 · 연간 그래프",
        "imgs": [("gagyebu-month.jpg", "이번 달 탭: 분류별 예산 사용 막대 (예시 숫자)"),
                 ("gagyebu-year.jpg", "월별 요약: 12달 동전이 표정 (예시 숫자)")],
    },
    {
        "slug": "bills",
        "file": "dongjeoni-bills.xlsx",
        "name": "동전이 공과금 기록장",
        "title": "공과금·난방비 기록장 무료 양식 (작년 같은 달 비교, 엑셀·구글 시트)",
        "h1": "작년 이맘때와 비교되는 동전이 공과금 기록장",
        "card": "고지서 숫자만 적으면 작년과 비교",
        "desc": "전기·가스·수도·관리비 고지서 숫자만 매달 적으면 작년 같은 달보다 몇 % 늘었는지, 가스 1㎥당 요금, 겨울별 난방비 비교와 그래프가 저절로 나오는 무료 기록장. 엑셀·구글 시트용.",
        "lede": "고지서가 오면 사용량과 요금만 한 줄에 적어 두세요. 해가 바뀌면 작년 같은 달과 저절로 비교돼서, 올겨울 난방비가 정말 많이 나온 건지 숫자로 보여요.",
        "points": [
            "2025년부터 2030년까지 달마다 한 줄이 미리 만들어져 있어요.",
            "작년 같은 달 합계와 몇 % 늘었는지, 가스 1㎥·전기 1kWh당 요금이 계산돼요.",
            "겨울 비교 탭에서 11월~3월 가스요금을 작년 같은 달끼리 비교해요.",
            "그래프 탭에서 연도를 고르면 그해와 전년 가스요금이 겹쳐 보여요.",
            "겨울 들어가기 전에 볼 난방 점검표 8가지가 들어 있어요.",
        ],
        "tabs": "시작하기 · 기록 · 겨울 비교 · 연도별 · 그래프 · 난방 점검표",
        "imgs": [("bills-record.jpg", "기록 탭: 고지서 숫자를 적으면 회색 칸이 계산돼요 (예시 숫자)"),
                 ("bills-chart.jpg", "그래프 탭: 올해와 작년 가스요금 (예시 숫자)")],
    },
    {
        "slug": "yearend",
        "file": "dongjeoni-yearend.xlsx",
        "name": "동전이 연말정산 카드 미리보기",
        "title": "연말정산 카드 공제 미리보기 무료 양식 (총급여 25% 문턱 계산, 엑셀·구글 시트)",
        "h1": "25% 문턱까지 얼마 남았는지 보는 연말정산 카드 미리보기",
        "card": "카드 사용액만 적으면 문턱과 예상 공제",
        "desc": "총급여와 달마다 결제 수단별 사용액을 적으면 총급여 25% 문턱까지 남은 금액, 연말 예상 합계, 기본 한도 안의 예상 소득공제가 계산되는 무료 양식. 2026년 귀속 기준, 엑셀·구글 시트용.",
        "lede": "카드 명세서의 공제 대상 금액을 신용카드·체크카드·전통시장·대중교통으로 나눠 한 달에 한 줄씩 적어 두세요. 문턱을 넘었는지, 남은 달엔 어느 쪽으로 결제하는 게 나은지 숫자로 보여요.",
        "points": [
            "총급여만 적으면 25% 문턱이 계산되고, 지금까지 쓴 돈과 문턱까지 남은 금액이 나와요.",
            "적은 달의 평균으로 남은 달을 채운 \"연말 예상\" 칸이 있어 12월 결제 방법을 정하기 쉬워요.",
            "문턱은 신용카드 사용액부터 채우는 순서대로, 15%·30%·40% 공제율을 나눠 계산해요.",
            "자녀 수를 고르면 2026년 귀속 기본 한도(자녀 가산 포함) 안의 예상 공제를 보여 줘요.",
            "1월 연말정산 전에 챙길 것 8가지를 담은 12월 체크 탭이 들어 있어요.",
        ],
        "tabs": "시작하기 · 미리보기 · 월별 사용액 · 12월 체크",
        "imgs": [("yearend-preview.jpg", "미리보기 탭: 문턱과 예상 공제 (예시 숫자)", 960, 616),
                 ("yearend-month.jpg", "월별 사용액 탭: 결제 수단별로 한 달에 한 줄 (예시 숫자)", 960, 551)],
        "note": "2026년 귀속 기준 단순 계산이에요. 추가 한도는 계산하지 않고, 최종 금액은 국세청 홈택스 안내가 우선이에요.",
    },
    {
        "slug": "calendar",
        "kind": "pdf",
        "file": "dongjeoni-calendar.pdf",
        "zip": "dongjeoni-calendar-monthly.zip",
        "name": "동전이 캘린더",
        "title": "동전이 태블릿 캘린더 무료 PDF (2026년 12월~2027년 12월, 굿노트·삼성 노트)",
        "h1": "태블릿에 넣어 쓰는 동전이 캘린더 2026.12~2027.12",
        "card": "태블릿 필기 앱용 달력, 달마다 동전이",
        "desc": "굿노트·노타빌리티·삼성 노트에서 손글씨로 쓰는 2026년 12월~2027년 12월 무료 PDF 달력. 연간·월간·주간 페이지, 탭과 날짜를 누르면 이동하고, 달마다 동전이 만화 장면이 들어 있어요.",
        "lede": "필기 앱에 넣고 펜으로 바로 쓰는 13달 달력이에요. 굿노트 같은 앱에서는 오른쪽 탭으로 달을 넘기고, 날짜를 누르면 그 주 페이지로 가요. 공휴일과 대체휴일도 미리 적혀 있어요.",
        "points": [
            "표지, 2027 연간, 13달 월간, 57주 주간 페이지, 스티커 2쪽이 한 파일에 들어 있어요(74쪽).",
            "달마다 계절 색(겨울 하늘, 봄 분홍, 여름 민트, 가을 주황)과 동전이 만화 장면, 계절 그림이 들어가요.", "맨 뒤에 오려 붙여 꾸미는 동전이 스티커 15개가 있어요.",
            "주간 페이지는 요일마다 줄 칸, 이번 주 메모 칸이 있어요.",
            "공휴일·대체휴일이 빨간 글씨로 표시돼요(2026년 11월 기준).",
            "삼성 노트처럼 링크가 안 되는 앱용으로, 넘겨 가며 쓰는 달별 파일(5~6쪽씩)도 따로 받을 수 있어요.",
        ],
        "tabs": "표지 · 연간 · 월간 13쪽 · 주간 57쪽 · 스티커 2쪽",
        "imgs": [("calendar-month.jpg", "월간 페이지: 오른쪽 탭으로 달 이동 (2027년 1월)", 717, 956),
                 ("calendar-week.jpg", "주간 페이지: 요일마다 쓰는 칸", 717, 956)],
        "note": "공휴일은 2026년 11월 기준이에요. 바뀌면 직접 적어 주세요.",
    },
    {
        "slug": "52weeks",
        "file": "dongjeoni-52weeks.xlsx",
        "name": "동전이 52주 저금 챌린지",
        "title": "52주 저금 챌린지 무료 양식 (늘리기·줄이기·같은 금액, 엑셀·구글 시트)",
        "h1": "1년에 138만 원, 동전이 52주 저금 챌린지 표",
        "card": "시작일·방식만 고르면 52주 표 완성",
        "desc": "시작일과 방식(늘리기·줄이기·같은 금액), 단위 금액만 고르면 52주 동안 넣을 돈이 채워지고, 넣은 돈을 적으면 모은 돈·목표까지 남은 돈·진행 막대가 나오는 무료 양식. 엑셀·구글 시트용.",
        "lede": "1주차 1,000원, 2주차 2,000원 … 52주차 52,000원. 이렇게 늘려 가면 1년에 1,378,000원이 모여요. 방식과 단위만 고르면 표가 채워지고, 넣은 돈만 적으면 얼마나 왔는지 보여요.",
        "points": [
            "늘리기·줄이기·같은 금액 세 방식 중 고르면 52주치 넣을 돈이 바로 바뀌어요.",
            "단위 금액은 500원부터 1만 원까지 골라요. 1,000원이면 1년 1,378,000원이에요.",
            "넣은 돈을 적으면 모은 돈, 목표까지 남은 돈, 20칸 진행 막대가 채워져요.",
            "못 넣은 주는 비워 두고 다음 주에 이어 가면 돼요. 동전이가 한마디 해 줘요.",
            "월별 보기 탭에서 달마다 넣을 돈과 실제로 넣은 돈을 비교해요.",
        ],
        "tabs": "시작하기 · 저금표 · 월별 보기",
        "imgs": [("w52-table.jpg", "저금표 탭: 넣은 돈을 적으면 위쪽 요약이 채워져요 (예시 숫자)", 960, 828)],
        "note": "적금·파킹통장 같은 상품은 이 시트와 상관없어요. 상품을 고를 땐 금리와 조건을 꼭 비교해 보세요.",
    },
    {
        "slug": "subscriptions",
        "file": "dongjeoni-subscriptions.xlsx",
        "name": "동전이 구독 정리표",
        "title": "구독 정리표 무료 양식 (정기결제 한눈에, 해지 후보 1년 절약액, 엑셀·구글 시트)",
        "h1": "매달 빠져나가는 돈을 한눈에, 동전이 구독 정리표",
        "card": "안 쓰는 구독 정리하면 1년에 얼마?",
        "desc": "영상·음악·쇼핑 멤버십·앱 구독과 정기결제를 한 줄씩 적으면 한 달·1년 합계, 분류별 합계, 거의 안 쓰는 구독을 정리했을 때 1년에 아끼는 돈이 나오는 무료 양식. 정기결제 찾는 곳 체크리스트 포함.",
        "lede": "카드 명세서, 앱 마켓, 간편결제, 휴대폰 요금에 흩어진 정기결제를 한 장에 모아요. 얼마나 쓰는지만 솔직하게 고르면 정리할 구독과 1년에 아낄 돈이 보여요.",
        "points": [
            "연 결제 구독은 12로 나눠 한 달 몫으로 바꿔 더해요. 잊기 쉬운 1년 결제도 같이 보여요.",
            "\"거의 안 써요\"를 고르면 해지 후보로 빨갛게 표시되고, 정리하면 1년에 아끼는 돈이 나와요.",
            "해지한 날짜를 적으면 합계에서 빠지고 \"이미 아끼는 돈\"으로 옮겨 가요.",
            "영상·음악·쇼핑 멤버십·클라우드 등 분류 10개별로 한 달·1년 합계를 보여 줘요.",
            "카드 앱, 앱 마켓, 간편결제, 휴대폰 요금, 자동이체 등 정기결제 찾는 곳 7가지가 들어 있어요.",
        ],
        "tabs": "시작하기 · 요약 · 구독 목록 · 찾는 곳",
        "imgs": [("subs-summary.jpg", "요약 탭: 한 달·1년 합계와 정리하면 아끼는 돈 (예시 숫자)", 960, 867),
                 ("subs-list.jpg", "구독 목록 탭: 한 줄에 구독 하나 (예시 숫자)", 960, 433)],
    },
    {
        "slug": "allowance",
        "kind": "pdf",
        "file": "dongjeoni-allowance.pdf",
        "dl": "용돈기입장 PDF 받기 (A4, 15쪽)",
        "dlname": "동전이_용돈기입장.pdf",
        "name": "동전이 용돈기입장",
        "title": "아이 용돈기입장 무료 PDF 양식 (A4 인쇄·태블릿, 12달 + 저금 목표)",
        "h1": "아이가 직접 적는 동전이 용돈기입장",
        "card": "인쇄해서 쓰는 12달 용돈기입장",
        "desc": "초등학생이 직접 적는 A4 용돈기입장 무료 PDF. 쓰는 법과 사기 전 3초 질문, 색칠하는 저금 목표 저금통, 연도 없는 12달 페이지(들어온 돈·나간 돈·남은 돈, 이달 정리, 칭찬 도장)가 들어 있어요.",
        "lede": "받은 돈, 쓴 돈, 남은 돈을 아이가 자기 손으로 적는 기입장이에요. 연도가 없어서 언제 시작해도 되고, 달마다 다른 동전이가 기다리고 있어요.",
        "points": [
            "표지, 쓰는 법, 저금 목표, 12달 페이지까지 A4 15쪽이에요.",
            "달 페이지마다 지난달 남은 돈, 18줄 기록 칸, 이달 정리, 칭찬 도장 5칸이 있어요.",
            "\"사기 전에 3초만 생각해요\" 질문 4개로 필요한 것과 갖고 싶은 것을 나눠 봐요.",
            "저금 목표 페이지는 한 칸 금액을 정하고 49칸을 색칠하며 모아요.",
            "연도가 없어서 몇 월에 시작해도 되고, 필요한 달만 골라 인쇄해도 돼요.",
        ],
        "tabs": "표지 · 쓰는 법 · 저금 목표 · 1월~12월",
        "imgs": [("allowance-month.jpg", "달 페이지: 들어온 돈·나간 돈·남은 돈과 이달 정리", 717, 1014),
                 ("allowance-goal.jpg", "저금 목표: 모을 때마다 한 칸씩 색칠해요", 717, 1014)],
        "howto": [
            ("인쇄해서 쓰려면", "A4 용지에 \"실제 크기\"로 인쇄해요. 필요한 달만 골라 인쇄해도 돼요."),
            ("태블릿으로 쓰려면", "굿노트, 노타빌리티, 삼성 노트 같은 필기 앱에 PDF를 가져와 펜으로 써요."),
            ("처음 시작할 때", "아이와 같이 쓰는 법 쪽을 읽고, 이번 달 용돈을 받은 날을 첫 줄에 적어요."),
        ],
        "howto_h2": "이렇게 써요",
        "note": "남은 돈 계산은 아이가 직접 해 보도록 칸만 비워 뒀어요.",
    },
    {
        "slug": "holiday",
        "file": "dongjeoni-holiday.xlsx",
        "name": "동전이 명절·경조사 장부",
        "title": "명절 예산·세뱃돈·경조사 장부 무료 양식 (2027 설, 엑셀·구글 시트)",
        "h1": "설 예산부터 1년 경조사까지, 동전이 명절·경조사 장부",
        "card": "명절 예산·세뱃돈 명단·경조사비",
        "desc": "명절 항목별 예산과 실제 지출, 세뱃돈 명단(이름·나이·금액), 1년 동안 주고받은 경조사비와 사람별 합계를 한 파일에 적는 무료 양식. 2027년 설 연휴(2/6~2/9) 기준, 엑셀·구글 시트용.",
        "lede": "부모님 용돈, 세뱃돈, 선물, 장보기, 교통비를 먼저 정해 두고, 명절이 지나면 실제 쓴 돈을 옆에 적어요. 결혼식·장례식처럼 1년 내내 오는 경조사도 같은 파일에 쌓여요.",
        "points": [
            "명절 예산 탭에 항목별 예산과 실제를 적으면 차이와 합계가 바로 나와요.",
            "세뱃돈 명단에 이름·나이·금액을 적어 두면 합계가 명절 예산으로 저절로 들어가요.",
            "경조사 장부에 날짜·이름·행사·낸 돈·받은 돈을 1년 내내 한 줄씩 적어요.",
            "사람 찾기에 이름을 적으면 그 사람과 주고받은 합계가 나와요.",
            "올해 경조사로 낸 돈과 받은 돈 합계도 위쪽에 보여요.",
        ],
        "tabs": "시작하기 · 명절 예산 · 세뱃돈 명단 · 경조사 장부",
        "imgs": [("holiday-budget.jpg", "명절 예산 탭: 예산과 실제, 차이 (예시 숫자)", 960, 516),
                 ("holiday-ledger.jpg", "경조사 장부 탭: 사람 찾기로 주고받은 합계 (예시 이름·숫자)", 960, 317)],
    },
    {
        "slug": "moving",
        "file": "dongjeoni-moving.xlsx",
        "name": "동전이 이사·전입 체크리스트",
        "title": "이사 체크리스트 무료 양식 (D-30부터 전입신고까지 날짜 자동, 엑셀·구글 시트)",
        "h1": "이사일만 적으면 날짜가 채워지는 동전이 이사 체크리스트",
        "card": "D-30부터 전입신고까지 할 일 20개",
        "desc": "이사하는 날을 적으면 업체 견적(D-30)부터 전입신고(이사 후 14일 안)까지 할 일 20가지의 날짜와 남은 날이 계산되는 무료 체크리스트. 이사 비용 견적·실제 비교표 포함, 엑셀·구글 시트용.",
        "lede": "이사 날짜 하나만 정하면 할 일마다 언제까지 해야 하는지 날짜가 나와요. 끝낸 일을 체크하면 남은 일이 줄어서, 이사 준비가 어디까지 왔는지 한눈에 보여요.",
        "points": [
            "업체 견적, 폐기물 신고, 인터넷 이전, 공과금 정산, 전입신고까지 할 일 20가지가 순서대로 들어 있어요.",
            "이사일을 바꾸면 모든 날짜가 같이 바뀌고, 오늘 기준 남은 날이 보여요.",
            "끝낸 일은 \"완료\", 우리 집에 없는 일은 \"해당 없음\"을 고르면 회색으로 바뀌어요.",
            "날짜가 지난 일은 빨갛게 표시돼요.",
            "이사 비용 탭에서 업체·청소·폐기물·새집 준비 비용을 견적과 실제로 비교해요.",
        ],
        "tabs": "시작하기 · 체크리스트 · 이사 비용",
        "imgs": [("moving-check.jpg", "체크리스트 탭: 이사일 기준 날짜와 남은 날 (예시)", 960, 819)],
        "note": "전입신고는 이사한 날부터 14일 안에 해야 해요. 확정일자 같은 세입자 권리는 계약 조건마다 달라서 정부 안내를 꼭 확인하세요.",
    },
    {
        "slug": "carbook",
        "file": "dongjeoni-carbook.xlsx",
        "name": "동전이 차계부",
        "title": "차계부 무료 양식 (가득 주유 연비·정비 주기·월별 유지비, 엑셀·구글 시트)",
        "h1": "우리 차 1km에 얼마? 동전이 차계부",
        "card": "주유하면 한 줄, 연비와 유지비 자동",
        "desc": "주유할 때마다 주행거리·주유량·금액을 적으면 가득 주유 기준 실제 연비와 리터당 단가가 계산되고, 정비 주기를 적으면 다음 교체까지 남은 거리, 월별 차량 유지비와 1km당 비용이 나오는 무료 차계부. 엑셀·구글 시트용.",
        "lede": "계기판 숫자 말고 실제로 넣은 기름으로 연비를 재요. 엔진오일·타이어 교체 시기, 주차비·보험료까지 모으면 우리 차가 한 달에, 1km에 얼마를 쓰는지 보여요.",
        "points": [
            "가득 주유 두 번 사이의 거리와 주유량으로 실제 연비를 계산해요.",
            "리터당 단가와 평균 연비, 이번 달 주유비가 위쪽에 보여요.",
            "정비 탭에 교체 주기를 적으면 다음 교체 거리와 남은 거리가 나오고, 가까워지면 빨갛게 표시돼요.",
            "주차·통행료·세차·보험·자동차세는 기타 비용 탭에 적어요.",
            "월별 요약 탭에서 연도를 고르면 12달 유지비와 달린 거리, 1km당 비용이 채워져요.",
        ],
        "tabs": "시작하기 · 월별 요약 · 주유 · 정비 · 기타 비용",
        "imgs": [("carbook-month.jpg", "월별 요약 탭: 주유·정비·기타와 1km당 비용 (예시 숫자)", 960, 724),
                 ("carbook-fuel.jpg", "주유 탭: 가득 주유 기준 연비 계산 (예시 숫자)", 960, 370)],
        "note": "교체 주기는 차와 부품마다 달라요. 차량 설명서나 정비소 안내 숫자를 적어 쓰세요.",
    },
    {
        # 삼촌 경제 한 컷 (BK 2026-12-12): 쇼츠마다 한 장 정리 + 경제 용어 PDF. 원본 tools/uncle_econ/episodes/*.json → econ.py
        "slug": "econ-01-popcorn",
        "kind": "pdf",
        "file": "dongsamchon-econ-01-popcorn.pdf",
        "dlname": "돈삼촌_경제한컷_01_팝콘.pdf",
        "dl": "정리 PDF 받기 (2쪽, 무료)",
        "name": "경제 한 컷 #1 팝콘",
        "title": "팝콘 한 통, 극장은 얼마 벌까? 경제 한 컷 정리 PDF (가격차별·경제 용어 5개·퀴즈)",
        "h1": "팝콘 한 통, 극장은 얼마 벌까? 한 장 정리",
        "card": "가격차별을 팝콘으로, 경제 용어 5개",
        "desc": "영화표 15,000원 중 극장 몫과 팝콘 세트 매출을 비교해 '가격차별'을 쉽게 풀고, 가격차별·지불용의·보완재·매출과 이익·부율 경제 용어 5개와 3초 퀴즈를 담은 무료 PDF.",
        "lede": "돈삼촌 유튜브 '경제 한 컷' 1편의 정리본이에요. 1쪽은 숫자와 출처, 2쪽은 오늘 나온 경제 용어 5개와 3초 퀴즈예요. 인쇄해서 아이와 같이 봐도 좋아요.",
        "points": [
            "영화표 한 장에서 극장 몫이 얼마인지 막대로 보여 줘요(세금·기금, 배급사, 극장).",
            "팝콘 세트 매출이 왜 극장에 중요한지, 매출과 이익을 나눠 설명해요.",
            "가격차별, 지불용의, 보완재, 매출과 이익, 수익 배분(부율) 5개 용어를 생활 예와 함께 담았어요.",
            "놀이공원·커피 컵 크기로 풀어 보는 3초 퀴즈와 답이 있어요.",
            "숫자마다 출처(기사·논문)를 적어 두었어요.",
        ],
        "tabs": "1쪽 정리 · 2쪽 경제 용어와 퀴즈",
        "imgs": [("econ-01-page1.jpg", "1쪽: 숫자와 출처로 보는 한 장 정리", 717, 1014),
                 ("econ-01-page2.jpg", "2쪽: 오늘 배운 경제 용어 5개와 3초 퀴즈", 717, 1014)],
        "howto_h2": "이렇게 봐요",
        "howto": [("휴대폰", "받은 PDF를 바로 열어 보면 돼요. 2쪽짜리라 가볍게 넘겨 봐요."),
                  ("인쇄", "A4 두 장이에요. 아이와 같이 퀴즈를 풀어 보거나 공부 노트에 붙여도 좋아요.")],
        "note": "가격과 비율은 극장·시기·영화에 따라 달라요. 투자 권유가 아닌 경제 원리 설명이에요.",
    },
]

CSS = """.freehead{display:flex;gap:18px;align-items:center}.freehead img{width:80px;height:80px;flex:none}
.freegrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:18px 0}
@media (max-width:720px){.freegrid{grid-template-columns:minmax(0,1fr)}}
.freecard{display:block;border:1px solid var(--line);background:var(--card);padding:20px 22px;text-decoration:none;color:var(--ink)}
.freecard b{display:block;font-size:1.1rem;margin-bottom:4px}.freecard span{color:var(--muted,#666);font-size:.95rem}
.freeshots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:18px 0}
.freeshots figure{margin:0}.freeshots img{width:100%;height:auto;border:1px solid var(--line);display:block}
.freeshots figcaption{font-size:.85rem;color:var(--muted,#666);margin-top:6px}
.dlrow{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.dlrow .btn{font-size:1.05rem}
.freesteps li{margin:6px 0}"""

GSHEET_HOWTO = ("휴대폰·구글 시트로 쓰려면: 파일을 구글 드라이브에 올린 뒤 열고 "
                "[파일 → Google 스프레드시트로 저장]을 누르면 내 드라이브에 구글 시트로 저장돼요.")


def sub_ask(youtube_url: str) -> str:
    """구독 부탁 한 줄. 조건 없는 요청만 (보상과 묶지 않는다)."""
    return (f'<aside class="ytbox"><p><b>도움이 됐다면 구독으로 응원해 주세요</b> · 다음 무료 시트도 유튜브 '
            f'"돈 줍는 삼촌"에서 먼저 알려 드려요. 구독하지 않아도 모든 자료는 그대로 무료예요.</p>'
            f'<a class="btn" href="{youtube_url}" target="_blank" rel="noopener">유튜브 보러 가기</a></aside>')


def hub_body(youtube_url: str, here: str = "free/") -> str:
    """here: free.html 에서는 "free/", free/index.html(주소 /free/) 에서는 ""."""
    e = html.escape
    cards = "".join(f'<a class="freecard" href="{here}{s["slug"]}.html"><b>{e(s["name"])}</b><span>{e(s["card"])}</span></a>' for s in SHEETS)
    return f"""<style>{CSS}</style>
<div class="freehead"><img src="{here}dongjeoni.png" alt="동전이" width="80" height="80"><div><h1>{e(HUB_TITLE)}</h1>
<p class="lede">한 번 받아 두면 1년 내내 쌓아 가며 쓰는 살림 자료예요. 엑셀·구글 시트 양식과 인쇄·태블릿용 PDF가 있고, 회원가입도 조건도 없어요.</p></div></div>
<div class="freegrid">{cards}</div>
<p class="small">시트는 내 컴퓨터나 내 드라이브에만 저장돼요. 적은 내용은 돈 줍는 삼촌 서버로 보내지 않아요.</p>
<!--ADFIT-->
{sub_ask(youtube_url)}"""


PDF_HOWTO = [
    ("아이패드 (굿노트·노타빌리티)", "전체 파일(74쪽)을 받아 앱에서 열거나 [공유 → 앱으로 열기]로 가져와요. 오른쪽 탭과 날짜를 누르면 이동해요."),
    ("갤럭시 탭에서 탭 이동까지 쓰려면", "삼성 노트는 PDF 안 링크가 눌리지 않아요. 탭·날짜로 이동하며 쓰고 싶다면 무료로 쓸 수 있는 Xodo나 Flexcil 같은 PDF 필기 앱에 전체 파일을 넣어 쓰세요."),
    ("삼성 노트에서 쓰려면", "달별 파일 묶음을 받아 그달 파일만 가져와요. 한 파일이 월간 1쪽 다음에 1주, 2주 순서로 이어져서 넘기기만 하면 돼요."),
    ("다른 PDF 앱", "PDF 목차(책갈피)에 달과 주가 들어 있어서, 링크가 안 되는 앱에서도 목차로 이동할 수 있어요."),
]


def pdf_body(s: dict, youtube_url: str) -> str:
    e = html.escape
    shots = "".join(f'<figure><img src="{im[0]}" alt="{e(im[1])}" width="{im[2]}" height="{im[3]}" loading="lazy"><figcaption>{e(im[1])}</figcaption></figure>'
                    for im in s["imgs"])
    pts = "".join(f"<li>{e(p)}</li>" for p in s["points"])
    how = "".join(f"<li><b>{e(a)}</b>: {e(b)}</li>" for a, b in s.get("howto", PDF_HOWTO))
    if s.get("zip"):
        dl = (f'<div class="dlrow"><a class="btn" href="{s["file"]}" download="{e(s["name"])}_2026-12_2027-12.pdf">전체 PDF 받기 (굿노트용, 74쪽)</a>\n'
              f'<a class="btn" href="{s["zip"]}" download="{e(s["name"])}_삼성노트_달별.zip">삼성 노트용 달별 파일 받기 (13개 묶음)</a></div>')
    else:
        dl = f'<div class="dlrow"><a class="btn" href="{s["file"]}" download="{e(s["dlname"])}">{e(s["dl"])}</a></div>'

    other = "".join(f'<li><a href="{x["slug"]}.html">{e(x["name"])}</a> · {e(x["card"])}</li>' for x in SHEETS if x is not s)
    return f"""<style>{CSS}</style>
<p class="small"><a href="../free.html">무료 생활 시트</a></p>
<div class="freehead"><img src="dongjeoni.png" alt="동전이" width="80" height="80"><div><h1>{e(s["h1"])}</h1>
<p class="lede">{e(s["lede"])}</p></div></div>
{dl}
<div class="freeshots">{shots}</div>
<h2>{e(s.get("howto_h2", "앱마다 이렇게 써요"))}</h2><ul class="freesteps">{how}</ul>
<h2>이런 게 들어 있어요</h2><ul>{pts}</ul>
<p class="small">{e(s["note"])} 개인이 쓰는 건 자유이고, 다시 팔거나 출처를 지우고 배포하지는 말아 주세요.</p>
<!--ADFIT-->
{sub_ask(youtube_url)}
<section class="related"><h2>다른 무료 시트</h2><ul>{other}</ul></section>"""


def sheet_body(s: dict, youtube_url: str) -> str:
    if s.get("kind") == "pdf":
        return pdf_body(s, youtube_url)
    e = html.escape
    shots = "".join(f'<figure><img src="{im[0]}" alt="{e(im[1])}" width="{im[2] if len(im) > 2 else 720}" height="{im[3] if len(im) > 2 else 880}" loading="lazy"><figcaption>{e(im[1])}</figcaption></figure>'
                    for im in s["imgs"])
    pts = "".join(f"<li>{e(p)}</li>" for p in s["points"])
    other = "".join(f'<li><a href="{x["slug"]}.html">{e(x["name"])}</a> · {e(x["card"])}</li>' for x in SHEETS if x is not s)
    return f"""<style>{CSS}</style>
<p class="small"><a href="../free.html">무료 생활 시트</a></p>
<div class="freehead"><img src="dongjeoni.png" alt="동전이" width="80" height="80"><div><h1>{e(s["h1"])}</h1>
<p class="lede">{e(s["lede"])}</p></div></div>
<div class="dlrow"><a class="btn" href="{s["file"]}" download="{e(s["name"])}.xlsx">엑셀 파일 받기 (무료)</a></div>
<p class="small">{e(GSHEET_HOWTO)}</p>
<div class="freeshots">{shots}</div>
<h2>이런 걸 해 줘요</h2><ul>{pts}</ul>
{f'<p class="small">{e(s["note"])}</p>' if s.get("note") else ""}
<h2>들어 있는 탭</h2><p>{e(s["tabs"])}</p>
<h2>이렇게 써요</h2><ol class="freesteps"><li>파일을 받아 시작하기 탭을 먼저 읽어요.</li>
<li>노란 칸에만 적어요. 회색 칸은 수식이라 저절로 채워져요.</li><li>한 달에 한 번, 또는 쓸 때마다 한 줄씩 적어 두면 1년치가 쌓여요.</li></ol>
<p class="small">시트는 내 컴퓨터나 내 드라이브에만 저장돼요. 적은 내용은 돈 줍는 삼촌 서버로 보내지 않아요. 개인이 쓰는 건 자유이고, 다시 팔거나 출처를 지우고 배포하지는 말아 주세요.</p>
<!--ADFIT-->
{sub_ask(youtube_url)}
<section class="related"><h2>다른 무료 시트</h2><ul>{other}</ul></section>"""


# 정보 글 + 자료 한 쌍 (2026-11-29 BK '인사이트를 줄 수 있는 정보와 관련된 자료를 사이트에'): 글 끝에 그 주제의 무료 시트
ARTICLE_SHEETS = {
    "boiler-away-mode-vs-off": "bills",
    "winter-heating-bill-saving-habits": "bills",
    "december-winter-home-checklist": "bills",
    "year-end-tax-card-25-percent-december": "yearend",
    "52-week-savings-challenge-how-much": "52weeks",
    "find-monthly-subscriptions-card-app": "subscriptions",
    "kids-allowance-book-how-to-start": "allowance",
    "lunar-new-year-budget-2027-questions": "holiday",
    "car-fuel-cost-mileage-three-homes": "carbook",
    "move-in-report-14-days-online": "moving",
}
LEAD = {"bills": "올겨울 가스요금이 작년보다 정말 많이 나왔는지, 고지서 숫자만 적으면 같은 달끼리 비교돼요.",
        "yearend": "우리 집 카드 사용액을 적으면 25% 문턱까지 얼마 남았는지와 예상 공제가 바로 나와요.",
        "52weeks": "방식과 단위만 고르면 52주 표가 채워지고, 넣은 돈을 적으면 모은 돈이 바로 보여요.",
        "subscriptions": "찾은 구독을 한 줄씩 적으면 1년 합계와 정리했을 때 아끼는 돈이 나와요.",
        "allowance": "아이가 직접 적는 12달 용돈기입장이에요. 인쇄하거나 태블릿에 넣어 써요.",
        "holiday": "명절 예산과 세뱃돈 명단, 1년 경조사비를 한 파일에 적어 두면 내년이 쉬워져요.",
        "carbook": "주유할 때마다 한 줄 적으면 실제 연비와 우리 차 1km당 비용이 나와요.",
        "moving": "이사하는 날만 적으면 할 일마다 언제까지인지 날짜가 계산돼요.",
        "gagyebu": "고정비를 줄였다면 매달 얼마가 남는지, 1년 동안 쌓아 가며 확인해 보세요."}


def sheet_box(slug: str, root: str = "../") -> str:
    """정보 글·계산기 끝의 무료 시트 안내 상자. slug 가 없으면 빈 문자열."""
    s = next((x for x in SHEETS if x["slug"] == slug), None)
    if not s:
        return ""
    e = html.escape
    pdf = s.get("kind") == "pdf"
    h2 = "인쇄해서 바로 쓰기" if pdf else "우리 집 숫자로 1년 쌓아 보기"
    fmt = "PDF, 가입 없음" if pdf else "엑셀·구글 시트, 가입 없음"
    return (f'<section class="related freebox"><h2>{h2}</h2><p>{e(LEAD.get(slug, s["card"]))}</p>'
            f'<p><a href="{root}free/{s["slug"]}.html"><b>{e(s["name"])} 무료로 받기</b></a> · {fmt}</p></section>')

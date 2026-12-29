# 얼음! 인형가게 도구

게임 본체는 `playground/static/dollshop-app/` (규칙 sim.js, 판 levels.js). 여기 도구는 node 로 규칙만 돌려 본다(화면 없음).

```
sh tools/dollshop/sync.sh                 # sim.js·levels.js → sim.mjs·levels.mjs (저장소에는 안 올림)
node tools/dollshop/valid.mjs             # 판 검사: 주인·로봇 길이 가구를 지나는지, 사탕·문에 갈 수 있는지
node tools/dollshop/stage_rates.mjs 40    # 판마다 처음 하는 손·초보 손 통과율(씨앗 40개. 40개 아래는 숫자가 흔들림)
node tools/dollshop/daily_scores.mjs 40   # 오늘의 가게 점수 분포(오늘의 도전 문턱·서버 점수 상한을 맞출 때)
node tools/dollshop/greed_rates.mjs 20    # 별·금빛 사탕 규칙 잣대(기획 2판): 생각 없는 손·처음·익숙·고수 손의 별과 통과율을 10판 묶음으로
node tools/dollshop/rules_check.mjs       # 규칙 지킬 것: 별 문턱, 들키면 금빛 사탕만 없어짐, 미리 멈춰 있으면 안 들킴, 벽 카메라 코앞의 빛 밖은 안전(tests/test_dollshop.py 도 돌림)
node tools/dollshop/door_moment.mjs mid 11 40 12 10   # 문이 열린 순간부터 '나감·하나 더·전부'를 같은 상태에서 견줌(손, 첫 판, 끝 판, 씨앗 수, 선택마다 몇 번)
node tools/dollshop/guide_numbers.mjs     # 공략 글 표의 숫자를 지금 규칙으로 다시 잼
node tools/dollshop/comment_trap.mjs playground/static/dollshop-app/*.js   # 한 줄 문장 안의 // 주석이 뒤 코드를 삼켰는지
node tools/dollshop/seeds.mjs              # 판마다 주인 움직임 씨앗 후보 견주기(levels.js SEEDS)
node tools/dollshop/targets.mjs            # 판마다 목표 시간 재기(levels.js TARGET, 초)
node tools/dollshop/serve_site.mjs /tmp/site 8771     # 빌드한 사이트 + 진짜 서버 함수(node:sqlite). 프로필 저장·시간 순위 확인용
python tools/dollshop/serve_local.py /tmp/site 8770   # 빌드한 사이트 + 흉내 낸 /api/ (검수용)
```

- `bot_human.mjs`: 사람 흉내 봇(처음·초보·익숙·고수). 반응 늦음·실수·욕심을 숫자로 가진다.
- `slim_glb.mjs`: 가게 모델(shop.glb) 줄이기. gltf-transform 의 prune 은 `keepAttributes` 없이 쓰면 UV 가 사라진다.
- 손으로 만든 판을 고치면 `valid.mjs` 를 꼭 돌린다. 판 순서를 바꾸면 통과율도 달라지니 `stage_rates.mjs` 를 다시 돌린다.
- `greed_rates.mjs` 는 환경 변수로 숫자를 바꿔 가며 잴 수 있다: `GK`(금빛 사탕 하나마다 남는 의심), `GF`(억울함 막는 시간 줄임), `NEED=19:5,35:7`(판:문 개수), `ROWS=dumb,first,mid,pro`, `B=31`(그 묶음만), `V=1`(판마다). 씨앗 20개로 10판 묶음 평균이 ±0.07 쯤 흔들린다. 6개로 재면 잣대가 맞았다 안 맞았다 한다.
- `door_moment.mjs`: 비평 4라운드의 '문이 열리면 답이 늘 전부' 지적을 재는 도구. 판마다 문이 막 열린 상태를 씨앗 수만큼 만들고, 그 상태에서 세 선택을 여러 번 돌려 평균 별을 견준다. 시간 초과는 별 0개로 센다. 환경 변수 `C=판:사탕번호:x:z,…`(사탕 자리 바꿔 보기), `NEED=판:문 개수,…`, `V=1`(판마다 자세히). 사탕 자리를 여러 개 재 보고 가장 좋은 것을 고르면 운이 섞이니, 고른 자리는 다른 씨앗으로 한 번 더 잰다(씨앗 12개부터).
- 미끼 판(기획 2판 '4라운드 뒤 판정'): 문 개수가 별 2개 문턱 바로 아래, 문 가는 길에 안전한 금빛 하나, 눈에 띄게 위험한 마지막 사탕. 넣는 조건은 익숙한 손의 '전부' 별 3개 30~50%, 고수 30% 이상, 처음 하는 손이 문 열리자 나가면 통과 90% 이상.
- 규칙 숫자(sim.js `CFG`)나 판의 문 개수(levels.js `need`)를 바꾸면: sync.sh → valid → rules_check → greed_rates 20 → stage_rates 40 → guide_numbers 순서로 돌리고 공략 글 표를 맞춘다.
- 규칙이나 판 배치를 고치면 옛 시간과 견줄 수 없으니 sim.js `RULES` 를 1 올리고 seeds → targets 를 다시 돌린다. sim.js 에는 Math.sin 같은 함수를 쓰지 않는다(엔진마다 끝자리가 달라 서버가 다시 돌린 결과가 어긋남).

- `fonts.py`: 게임 글꼴 두 벌을 줄여 만든다. `python tools/dollshop/fonts.py <DoHyeon.ttf> <YeonSung.ttf>` (fonttools·brotli 필요). 연성체는 게임 글에 나오는 글자만 담으므로 글을 바꾼 뒤 다시 돌린다.

## 표지 그림

인형·주인·가게 모습이 바뀌면 `node tools/dollshop/poster_shot.js http://localhost:<포트>`(지은 사이트를 띄운 뒤)로 첫 화면을 새로 찍고 `python playground/posters.py dollshop`을 돌린다. posters.py 만 돌리면 옛 표지를 그대로 다시 찍는다.

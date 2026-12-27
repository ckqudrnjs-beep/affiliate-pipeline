# 얼음! 인형가게 도구

게임 본체는 `playground/static/dollshop-app/` (규칙 sim.js, 판 levels.js). 여기 도구는 node 로 규칙만 돌려 본다(화면 없음).

```
sh tools/dollshop/sync.sh                 # sim.js·levels.js → sim.mjs·levels.mjs (저장소에는 안 올림)
node tools/dollshop/valid.mjs             # 판 검사: 주인·로봇 길이 가구를 지나는지, 사탕·문에 갈 수 있는지
node tools/dollshop/stage_rates.mjs 40    # 판마다 처음 하는 손·초보 손 통과율(씨앗 40개. 40개 아래는 숫자가 흔들림)
node tools/dollshop/daily_scores.mjs 40   # 오늘의 가게 점수 분포(오늘의 도전 문턱·서버 점수 상한을 맞출 때)
node tools/dollshop/greed_rates.mjs 20    # 별·금빛 사탕 규칙 잣대(기획 2판): 생각 없는 손·처음·익숙·고수 손의 별과 통과율을 10판 묶음으로
node tools/dollshop/rules_check.mjs       # 규칙 지킬 것: 별 문턱, 들키면 금빛 사탕만 없어짐, 미리 멈춰 있으면 안 들킴(tests/test_dollshop.py 도 돌림)
node tools/dollshop/guide_numbers.mjs     # 공략 글 표의 숫자를 지금 규칙으로 다시 잼
node tools/dollshop/comment_trap.mjs playground/static/dollshop-app/*.js   # 한 줄 문장 안의 // 주석이 뒤 코드를 삼켰는지
python tools/dollshop/serve_local.py /tmp/site 8770   # 빌드한 사이트 + 흉내 낸 /api/ (검수용)
```

- `bot_human.mjs`: 사람 흉내 봇(처음·초보·익숙·고수). 반응 늦음·실수·욕심을 숫자로 가진다.
- `slim_glb.mjs`: 가게 모델(shop.glb) 줄이기. gltf-transform 의 prune 은 `keepAttributes` 없이 쓰면 UV 가 사라진다.
- 손으로 만든 판을 고치면 `valid.mjs` 를 꼭 돌린다. 판 순서를 바꾸면 통과율도 달라지니 `stage_rates.mjs` 를 다시 돌린다.
- `greed_rates.mjs` 는 환경 변수로 숫자를 바꿔 가며 잴 수 있다: `GK`(금빛 사탕 하나마다 남는 의심), `GF`(억울함 막는 시간 줄임), `NEED=19:5,35:7`(판:문 개수), `ROWS=dumb,first,mid,pro`, `B=31`(그 묶음만), `V=1`(판마다). 씨앗 20개로 10판 묶음 평균이 ±0.07 쯤 흔들린다. 6개로 재면 잣대가 맞았다 안 맞았다 한다.
- 규칙 숫자(sim.js `CFG`)나 판의 문 개수(levels.js `need`)를 바꾸면: sync.sh → valid → rules_check → greed_rates 20 → stage_rates 40 → guide_numbers 순서로 돌리고 공략 글 표를 맞춘다.

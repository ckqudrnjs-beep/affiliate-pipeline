# 얼음! 인형가게 도구

게임 본체는 `playground/static/dollshop-app/` (규칙 sim.js, 판 levels.js). 여기 도구는 node 로 규칙만 돌려 본다(화면 없음).

```
sh tools/dollshop/sync.sh                 # sim.js·levels.js → sim.mjs·levels.mjs (저장소에는 안 올림)
node tools/dollshop/valid.mjs             # 판 검사: 주인·로봇 길이 가구를 지나는지, 사탕·문에 갈 수 있는지
node tools/dollshop/stage_rates.mjs 40    # 판마다 처음 하는 손·초보 손 통과율(씨앗 40개. 40개 아래는 숫자가 흔들림)
node tools/dollshop/daily_scores.mjs 40   # 오늘의 가게 점수 분포(오늘의 도전 문턱·서버 점수 상한을 맞출 때)
node tools/dollshop/comment_trap.mjs playground/static/dollshop-app/*.js   # 한 줄 문장 안의 // 주석이 뒤 코드를 삼켰는지
python tools/dollshop/serve_local.py /tmp/site 8770   # 빌드한 사이트 + 흉내 낸 /api/ (검수용)
```

- `bot_human.mjs`: 사람 흉내 봇(처음·초보·익숙·고수). 반응 늦음·실수·욕심을 숫자로 가진다.
- `slim_glb.mjs`: 가게 모델(shop.glb) 줄이기. gltf-transform 의 prune 은 `keepAttributes` 없이 쓰면 UV 가 사라진다.
- 손으로 만든 판을 고치면 `valid.mjs` 를 꼭 돌린다. 판 순서를 바꾸면 통과율도 달라지니 `stage_rates.mjs` 를 다시 돌린다.

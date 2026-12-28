#!/bin/sh
# 게임 규칙(sim.js)·판(levels.js)을 node 가 읽을 수 있게 .mjs 로 복사한다. 봇·검사 도구를 돌리기 전에 한 번.
H=$(cd "$(dirname "$0")" && pwd); D=$H/../../playground/static/dollshop-app
sed "s#'./levels.js'#'./levels.mjs'#" "$D/sim.js" > "$H/sim.mjs"; cp "$D/levels.js" "$H/levels.mjs"

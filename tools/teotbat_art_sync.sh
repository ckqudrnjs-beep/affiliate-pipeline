#!/bin/sh
# 화가 그림을 게임으로 가져온다: sh tools/teotbat_art_sync.sh [장소 그림 폴더] [장터 그림 폴더] [밭 그림 폴더]
set -e
d=$(dirname "$0"); python3 "$d/teotbat_art_sync.py" "$@"
for f in "$d"/../playground/static/js/teotbat-fa-*.js; do node --check "$f"; done

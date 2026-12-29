# 할머니 텃밭 (2026-12-29 내림)
사이트에 나가지 않는 보관 자리다. `build.py` 는 `shelf/` 를 읽지 않는다. 다른 게임에서 그림·코드를 가져다 쓸 때는 필요한 파일만 옮긴다.

- `page/` 게임 페이지(옛 `games/teotbat/`), `js/` 본체와 그림(옛 `static/js/teotbat*.js`), `teotbat-galmuri11.woff2` 글꼴(OFL, `static/fonts/OFL-Galmuri.md`), `img/teotbat-poster.jpg`, `img/og.jpg`(옛 `static/og/teotbat.jpg`)
- 다시 열 때: 위 파일을 옛 자리로 되돌리고 build.py `RETIRED` 에서 `teotbat` 을 뺀 뒤 `tests/test_teotbat_*.py`·`tools/teotbat_*` 의 경로와 `tests/test_admin_items.py` 목록을 고친다. 열기 전에 BK 확인.
- 저장: 기기 `tb_save_v1`·`tb_save_v2`, 프로필 `tb` 칸은 지우지 않았고 `functions/api/profile.js` 가 계속 지킨다.

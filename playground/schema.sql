-- Cloudflare D1 스키마 (BK가 D1 데이터베이스 생성 후 한 번 실행)
CREATE TABLE IF NOT EXISTS counts (qid TEXT NOT NULL, opt TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (qid, opt));
-- 중복 방지: 원본 IP는 저장하지 않고, (IP+질문+날짜+비밀값) 해시만 하루 동안 둔다.
CREATE TABLE IF NOT EXISTS seen (h TEXT PRIMARY KEY, day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS seen_day ON seen(day);
-- 오늘의 도전 순위: 별명(자동 생성)과 최고 점수만. 하루 지나면 순위 초기화(지난 기록은 7일 뒤 삭제).
CREATE TABLE IF NOT EXISTS scores (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, nick TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER, ih TEXT, PRIMARY KEY (day, game, h));
CREATE INDEX IF NOT EXISTS scores_top ON scores(day, game, score DESC);
-- 가입 없는 프로필(2026-11-13): 복구 코드의 해시만 저장(코드 원문·개인정보 없음). profile.js 가 처음 호출될 때 자동으로 만든다.
CREATE TABLE IF NOT EXISTS profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ptries (h TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL);
-- 프로필 기록 보호(2026-12-24, functions/api/profile.js): phist 날마다 사본(60일) · ptrash 지운 프로필(30일 뒤 해시만 남김)
CREATE TABLE IF NOT EXISTS phist (h TEXT NOT NULL, day TEXT NOT NULL, why TEXT NOT NULL DEFAULT 'day', nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY (h, day, why));
CREATE TABLE IF NOT EXISTS ptrash (h TEXT PRIMARY KEY, day TEXT NOT NULL, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL);
-- 프로필 7일 기록(score.js 가 처음 호출될 때 자동으로 만든다). 게임·날짜 색인: 최근 7일 순위·삭제가 표 전체를 읽지 않게(2026-11-14)
CREATE TABLE IF NOT EXISTS pscores (h TEXT NOT NULL, game TEXT NOT NULL, day TEXT NOT NULL, nick TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER, PRIMARY KEY (h, game, day));
CREATE INDEX IF NOT EXISTS pscores_gd ON pscores(game, day);
-- 에잇섬 '오늘의 섬' 하루 도전 수(2026-12-21, score.js 가 isle 기록을 처음 받을 때 자동으로 만든다): (날짜, 게임, 사람 열쇠)별 받은 기록 수. 3번까지만 받고, 지난날 줄은 가끔 삭제
CREATE TABLE IF NOT EXISTS stries (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, game, h)) WITHOUT ROWID;
-- 끊어진 하늘 기록(프로필 복구 코드 해시별, 직업별) 2026-11-15
CREATE TABLE IF NOT EXISTS sky_saves (h TEXT NOT NULL, cls TEXT NOT NULL, data TEXT NOT NULL, t INTEGER NOT NULL, updated TEXT NOT NULL, PRIMARY KEY (h, cls));
-- 순 방문자 수(2026-11-15, visit.js 가 처음 호출될 때 자동으로 만든다): 오늘 방문자 해시(IP+날짜+비밀값, 앞 16자리)만 하루 두고, 지난날은 날짜별 숫자로 접은 뒤 해시 삭제
CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY (day, h)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS visit_daily (day TEXT PRIMARY KEY, n INTEGER NOT NULL);
-- 게임별 이용자 수 누적(2026-12-05, play.js 가 처음 호출될 때 자동으로 만든다): 오늘 (게임별 해시, 판 수)만 하루 두고, 지난날은 날짜·게임별 숫자로 접은 뒤 해시 삭제
CREATE TABLE IF NOT EXISTS gplay (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, p INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, game, h)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS game_daily (day TEXT NOT NULL, game TEXT NOT NULL, users INTEGER NOT NULL, players INTEGER NOT NULL, plays INTEGER NOT NULL, PRIMARY KEY (day, game)) WITHOUT ROWID;
-- 아이디(프로필 별명)별 게임 기록(2026-12-05): 프로필 해시·게임·날짜별 판 수·최고 점수. 지우지 않음(프로필 삭제 때만 같이 삭제)
CREATE TABLE IF NOT EXISTS pgame (h TEXT NOT NULL, game TEXT NOT NULL, day TEXT NOT NULL, nick TEXT NOT NULL, n INTEGER NOT NULL, best INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (h, game, day)) WITHOUT ROWID;
-- 빙글 탑 기록(2026-12-27, bgrun.js 가 처음 호출될 때 자동으로 만든다): 판(board)마다 사람마다 최고 한 줄 + 그 판의 입력(서버가 다시 돌려 확인한 것).
-- board = d날짜(오늘의 탑) · w월요일(주간 리그) · e날짜(그날 끝없는 탑, 1위 따라 보기용) · all(끝없는 탑 전체 기간, 지우지 않음). h = 프로필 해시(anon 0) 또는 score.js 와 같은 익명 해시(anon 1, 오늘의 탑만)
CREATE TABLE IF NOT EXISTS bgruns (board TEXT NOT NULL, h TEXT NOT NULL, anon INTEGER NOT NULL DEFAULT 0, nick TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, ih TEXT, seed INTEGER NOT NULL, own TEXT NOT NULL DEFAULT '', trace TEXT NOT NULL DEFAULT '[]', inputs TEXT NOT NULL, PRIMARY KEY (board, h));
CREATE INDEX IF NOT EXISTS bgruns_top ON bgruns(board, score DESC, at);
-- 얼음! 인형가게 판마다 가장 빠른 시간(2026-12-29, dsrun.js 가 처음 호출될 때 자동으로 만든다): board = 자리(t 테스터 전용, p 공개) + 규칙 번호 + '.' + 판. k = 걸음(1/60초) 수, rec = 서버가 다시 돌려 확인한 조작 기록. 날짜로 지우지 않음
CREATE TABLE IF NOT EXISTS dsruns (board TEXT NOT NULL, h TEXT NOT NULL, nick TEXT NOT NULL, k INTEGER NOT NULL, at INTEGER NOT NULL, rec TEXT NOT NULL, PRIMARY KEY (board, h));
CREATE INDEX IF NOT EXISTS dsruns_top ON dsruns(board, k, at);
CREATE INDEX IF NOT EXISTS dsruns_h ON dsruns(h);

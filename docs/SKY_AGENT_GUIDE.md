# 끊어진 하늘 에이전트 작업 가이드 (재실수 방지)

BK 12/7 17:26: "8점까지 빠르게, 에이전트 팀이 알아서 효율적으로, 가이드로 재실수 반복 없이."
이 문서는 끊어진 하늘 일을 맡는 모든 에이전트가 **일을 시작하기 전에 읽는다**. 새 실수가 나오면 맨 아래 '실수 기록'에 한 줄 더한다.

## 1. 목표와 판정
- 6항목(전투·전리품·빌드·다시 할 거리·분위기·그래픽) 모두 8점 넘게. 비교 대상은 스팀 '매우 긍정적' 유료 인디 3개(GAME_QUALITY §7).
- 계획: https://claude.ai/artifact/FegckqxK6MxPha1oDMg1RK (1~5단계). 단계가 끝나면 다 키운 캐릭터 사진 + 독립 두 팀으로 다시 채점.

## 2. 꼭 지킬 규칙
- 저장소는 공개다. 비밀값·키·개인정보를 절대 커밋하지 않는다.
- 푸시·배포는 BK가 '올려'라고 할 때만, 그것도 리드(스레드 Claude)만 한다. 에이전트는 자기 브랜치에 커밋만 한다.
- Higgsfield·Meshy 크레딧은 견적을 먼저 내고 BK 승인 뒤에만 쓴다. 에이전트는 크레딧을 쓰지 않는다.
- 저작권: 장르 관습(배치·조작)만 빌리고, 이름·모양·그림은 모두 우리 것.
- 하늘은 낮으로 유지한다(밤 하늘 제안 금지).
- 모든 고침은 어디에나: 휴대폰·PC, 한국어·영어, 다섯 직업, 공략 ko/en 둘 다.
- BK에게 시험용 영상을 만들어 보여 주지 않는다. 확인은 사진 한 장으로.
- 예전 그림을 새 모양의 참고 그림으로 넘기지 않는다(고래 실패: 39크레딧 낭비).
- 웹 체험판은 1~2장만 열린다(4zj-demo.js). 3장 이상 시험은 `P.flags.pre=1`을 먼저 넣는다.

## 3. 코드 규칙
- 게임 코드: `playground/src3d/sky/game/*.js`. 이름순으로 이어 붙여 `static/js/sky.js`가 된다. **새 파일 이름은 `6`보다 앞**(6-ui.js 뒤 파일은 IIFE 밖이라 깨짐). 예: `4zo-xxx.js`.
- 주석은 `/* */`만(빌드가 `//` 뒤 줄을 다룰 때 문제 생긴 적 있음; 기존 줄 끝 `//`는 그대로 둠).
- 화면 글씨를 바꿨다고 그 글씨로 분기하지 않는다(번역되면 깨짐). 상태는 플래그로.
- 저장되는 새 값은 `P.flags.<키>`에 둔다(`snap()`이 flags를 통째로 저장). `P.sp`는 이미 다른 뜻(스킬 점수).
- 다국어: 새 한국어 글씨는 `i18n/extra.tsv`에 `한국어<TAB>English`로. 자리표시는 `⟨0⟩`. 빠진 글씨 찾기: `cd playground/src3d/sky/i18n && node build-en.mjs; git diff missing.txt | grep "^+"; git checkout -q missing.txt`. **missing 0**이어야 끝.
  - 문자열 덧셈(`'정령 ' + n + '단계'`)은 조각마다 번역돼 어색하다 → 템플릿 리터럴로 한 덩어리.
- 스킬 피해 `hitMob(m, dmg, crit, { sk: { id, br: 0 } })` — sk에 `br`이 없으면 elDmg가 깨진다.
- `goChapter()`는 G.god를 풀어 버린다 → 시험에서 기다릴 때마다 god 다시 켜기.
- 캔버스: `continue`로 건너뛸 때 `globalAlpha`를 먼저 1로 되돌린다.
- 흐린(반투명) 글씨를 다른 글씨·막대·주인공 위에 남기지 않는다. 숨길 땐 아예 안 그린다.
- 휴대폰 창(844×390)은 한 화면에 맞아야 한다(.sk-fit). 칸을 줄이지 말고 열을 넓힌다(BK '너무 작지 않나?').

## 4. 빌드·시험
- 빌드(작업 트리 `$WT`, 출력 `$OUT`):
  `cd $WT/playground/src3d/sky && node build.mjs | tail -1 && cd i18n && python3 merge.py >/dev/null && node build-en.mjs | tail -1; git checkout missing.txt; cd $WT/playground && python build.py $OUT`
- 서버: `cd $OUT && nohup python3 -m http.server <포트> &` (리드는 8767을 쓴다. 에이전트는 8770~8779). 죽으면 다시 켠다.
- 디버그: `.../games/sky.html#skydebug`(휴대폰은 `#skydebug-touch`), 영어 `.../en/sky.html`. 시작 버튼 `#sk-go`(ko) / `#go`(en), 그다음 `__sky.start(cls,true)`.
- `__sky` 도구: `G()`, `god(on)`, `tp(x,y)`, `chap(n)`, `panel(k)`, `close()`, `step(n)`, `cast(i)`, `spawn(t,x,y,lv)`, `hit(m,d,c,o)`, `build(lv,en)`(점수 다 쓰고 장비 입힘), `mobdef()`, `drop`, `skList(P)`.
- 사진 시험 예: `/tmp/claude-0/skyshot/r15.js`(다 키운 캐릭터 12장), `fork2.js`, `spirit.js`, `wvlook.js`, `tossr16.js`. 복사해서 포트·출력 경로만 바꿔 쓴다.
- 마을에서는 근접 적이 안 때린다 → 시험은 적 무리가 많은 섬으로 순간이동(가장 붐비는 적 옆).
- 파이썬 시험: `PYTHONPATH=src /tmp/bare/bin/python -m unittest discover -s tests` → OK.
- 실패한 시험만 다시 돌린다. 같은 명령을 5번째 돌리게 되면 멈추고 리드에게 보고.

## 5. 문서
- 바뀐 것은 지시 없이 `docs/GAME_QUALITY.md` 기록 줄, 공략 `playground/guides/sky.md` + `guides/en/sky.md`에 같이 쓴다.
- 커밋 끝 두 줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` / `Claude-Session: https://claude.ai/code/session_01MeQV9pr5iaP8mB5ussc8EK`

## 6. 보고 형식(에이전트 → 리드)
- 커밋 해시, 바꾼 파일, 시험 결과(숫자), 확인 사진 경로, 남은 문제. 추측은 추측이라고 쓴다.

## 7. 실수 기록 (새로 생기면 한 줄씩)
- 보스 피해가 같은 장 보통 적보다 약했다(기울기 0) → 수치를 바꾸면 장별 표로 보통 적과 비교한다(skyshot/bal.js).
- 체력·피해를 한 번에 크게 바꿔 시험 봇이 죽음 → 바꾼 뒤 bossfight.js로 확인.
- 채점 팀이 이미 있는 기능을 '없다'고 함(난이도 6단계) → 채점 전 기능 목록을 같이 준다.
- 쓰러진 시험 영상을 BK에게 보냄 → 사진만.
- 녹음 효과음이 없다고 잘못 말함 → 말하기 전에 파일을 확인한다.
- 첨부 한도(96) 꽉 참 → 사진은 /mnt/project-files 경로로 주고 코디네이터가 붙인다.
- 날리기 숫자가 세어 올라가는 중 사진에 '70m'와 '새 기록 128m'가 같이 찍혀 모순처럼 보임 → 한 화면에 다른 숫자 둘을 같이 두지 않는다.
- 전역 playwright를 다른 폴더에서 부를 땐 `NODE_PATH=/opt/node22/lib/node_modules`. 보통 어둠 굴 쿨다운 DG_CD는 8분. 순위가 걸린 곳에는 도움 버프(막힘 도움 -30% 등)를 끈다.
- 새 스킬을 SKILLS에만 넣고 바람 성질표(WVT, 4zg-weave.js)에 안 넣어 엮기가 안 터짐 → 새 스킬은 WVT · 그림 색 SKC · 소리 SKSFX · extra.tsv 넷 다 넣는다. 스킬 그림 아틀라스는 직업당 6칸(+궁극)이라 7번째부터는 선 그림(s3Icon).
- 느린 장면(G.slowT) 중에는 G.hitstop도 느린 시간으로 줄어 멈춤이 3배 길어짐(0.25초가 0.8초) → 느리게 할 때 멈춤은 0.3배로 넣는다(4zp-tossmo.js). 카메라·줌도 느린 dt를 받으니 실제 시간으로 고쳐 쓴다(4zf camZoomTick).
- 다른 에이전트와 같은 파일(5-draw.js 등)을 덜 건드리려면 내 새 파일에서 함수를 감싼다(`{ const f = hud; hud = function () { ...; return f.apply(this, arguments); }; }`, 4zp-tossmo.js 끝). 함수 선언이라 이름순 뒤 파일 것도 감쌀 수 있다.
- 기술이 만든 화살을 later()로 붙잡으려 함 → 가까운 적은 첫 프레임에 맞고 화살이 사라져 못 잡음. 화살은 고리 안에서 직접 쏘고(G.proj.slice(p0)) 바로 붙잡는다.
- 멈춤(G.hitstop) 동안엔 update가 일찍 끝나 카메라·흔들림 줄기·떠 있는 글씨·적 동작이 모두 멈춘다 → 멈춤 중에 움직여야 할 것은 cutInTick 쪽(biTick처럼)에서 직접 돌린다.
- r16 'Lv56인데 피해가 한 자리' → 시험 도구 `__sky.build`가 레벨만 올리고 스탯 점수를 안 줘서 무기 조건 미달(시작 무기)이었다(고침). 수치가 이상하면 먼저 `P.eq.weapon`·`P.st`를 본다. build 직후 레벨업 빛(`lvl` 효과)이 여러 장 겹치니 사진 전에 `G.fx`에서 빼고 찍는다(skyshot/read.js).
- 더하기('lighter') 그림을 새로 넣을 땐 `lightW(sx, sy, 크기, 알파)`로 알파를 받아 쓴다(5-draw.js 빛 예산). 안 그러면 다 키운 싸움에서 화면이 하얗게 난다.
- 화면 글씨 타이머를 프레임마다 `t += 1/60`로 세면 느린 기기·헤드리스에서 몇 배 오래 남음(r17 '기록 띠가 쉬는 화면에 한참') → 보이는 시간은 `performance.now()` 실제 시간으로 잰다(4zp tmoBanner·tossHud). 주인공을 반투명으로 한 번 더 그리면 '흐린 유령'이 됨 → 주인공은 맨 위에 또렷하게, 가리는 쪽(소품·적)을 옅게(4zq-hero.js HFADE).
- 맡은 포트(8776)를 다른 에이전트의 옛 서버(dist-hollow2)가 잡고 있어서 '전' 사진이 남의 빌드로 찍힘 → 서버 켜기 전에 `readlink /proc/$(pgrep -f "http.server <포트>$")/cwd`로 내 출력 폴더인지 확인하고, 아니면 빈 포트를 쓴다. '전' 사진은 `git stash`로 HEAD를 따로 빌드해 다른 포트에서 찍는다.
- 시험 스크립트의 가짜 순위(fetch 가로채기, at=Date.now()−5e6+i)가 채점 사진에 그대로 나가 '같은 시각 줄'이 버그처럼 보임 → 채점용 사진에 가짜 순위를 쓰면 시각을 줄마다 다르게 하거나 사진 설명에 '시험 자료'라고 적는다.
- 장비 비교가 바람 폭주 중 '공격 -24%'로 틀림 → funMods(버프)는 `P === G.P`일 때만 붙어 `{...P}` 복사본엔 안 붙는다. 비교·점수는 양쪽 다 복사본(gearBase)으로 잰다. 시험에서 연속 처치를 일부러 만들면 폭주가 켜지니 이런 차이가 드러난다.
- 번역 조각 끝의 빈칸('축복 받은 ' → 'Blessed')이 ch/*.en에서 빠지면 영어 이름이 붙어 버림 → 끝 빈칸 있는 조각은 .en에도 끝 빈칸을 둔다.
- 시험에서 `__sky.data().BASES`는 배열이다(id로 찾으려면 Object.fromEntries로 바꿔 쓴다).
- 어두운 테마(4t-rpgui.js)가 `.sk-pn [style*="color:#2e8a3e"]{...!important}`처럼 인라인 색을 덮어써서 크림 칸 위 글씨가 옅어짐(r18 한 벌 줄) → 창 안 색을 고칠 땐 `.sk-pn .내칸` 처럼 `.sk-pn`을 앞에 붙여 이긴다. 가방 비교 칸(gearCmpHtml)은 못 끼는 장비면 안 나오니 시험에서는 낄 수 있는 장비를 골라 `.sk-gc`가 있는지 확인한다(skyshot/ui19.js).
- r18 '7장 가운데 큰 흰 안개'는 효과 찌꺼기가 아니라 밑것 둥지 시든 땅 무늬(blDecal 7장 서리, 흰색 .55 바탕)였다. 보스 둥지는 반지름 5칸이라 화면 절반을 덮음 → 바닥에 까는 무늬는 흰색·옅은 색 바탕을 크게 깔지 말고 작은 조각(웅덩이·알갱이)으로 결을 준다. 원인을 찾을 땐 r 사진 속 무늬 모양(눈송이 등)으로 `grep` 하면 빠르다.
- 반지름 그라데이션을 만든 뒤 `translate`·`scale` 하면 그라데이션도 같이 옮겨져 엉뚱한 자리에 생김(안 보이는 안개) → 옮긴 뒤 (0,0) 기준으로 만든다(4zr-air airFog).
- 굴 사진 속 반투명 낭떠러지 '네모'(뒤 섬 절벽이 앞 섬 바닥 위로 비침)는 r19 전부터 있던 섬 그리기 순서 문제다. 바닥 고칠 때 내 탓으로 착각하지 말고 '전' 사진과 견준다.
- 날리기 큰 장면을 '적을 크게(4.8배)'로 키웠더니 그림 원본 화소보다 2~4배 늘어나 번진 덩어리가 됨(r18) → 그림 배율은 `.5 × 배율 × lay.Z × camZ × dpr`가 원본 화소의 약 1.2배를 넘지 않게. 극적인 맛은 카메라 구도·꼬리로. 빙글 도는 그림 위에서 화면 px를 쓸 땐 `getTransform().a`가 아니라 `Math.hypot(a, b)`로 나눈다(90°에서 a≈0이라 테가 몇 배로 커졌음).
- CSS `zoom`을 준 상자에 `calc(100%/zoom)`을 쓰면 오히려 작아짐(크롬은 % 크기를 확대 뒤 좌표로 잼) → 꽉 채우려면 그냥 `100%`.
- 창 위에 떠 있는 알약(.sk-fbchip, z 5)이 창(.sk-pn, z 3)을 덮음 → `body:has(.sk-pn:not([hidden])) .sk-fbchip{display:none}`.
- 리드가 준 '아직 남은 문제' 사진이 그 고침이 병합되기 전 빌드로 찍힌 것일 수 있다(r20 '3장 회색 알약': agent-place2 사진 10:49, dockPlanks 병합 10:58) → 고치기 전에 사진 시각과 `git log --format='%h %cd'`을 견주고, 지금 HEAD로 '전' 사진을 다시 찍어 문제가 아직 있는지 먼저 본다.
- 파이썬으로 파일 꼬리를 `s[s.index(시작):]`로 통째로 바꾸면 그 뒤 함수(lootArrow)까지 지워져 게임이 안 켜짐(r20) → 바꿀 땐 끝 표시까지 범위를 정하고, 빌드 뒤 `node --check`만 믿지 말고 페이지를 한 번 열어 pageerror를 본다(skyshot/dbg.js).
- 새 창 칸에 짧은 class 이름(`.go`)을 썼더니 영어 페이지(games/sky/en.html)의 `.go` 규칙이 먹어 화면 가운데 크림색 알약이 생김 → 새 class는 파일 머리글자를 붙인다(`.pvgo`, 4zs-pv.js). 영어 페이지에서도 한 번 사진으로 본다.
- 스토어 사진을 ko/en 두 벌 찍을 때 세계(섬 배치)가 실행마다 달라 짝이 안 맞음 → `addInitScript`로 Math.random을 씨앗 PRNG로 바꾸면 같은 섬이 나온다(skyshot/store/shots.js SEED). 순위 칸은 fetch를 빈 목록으로 막아 가짜 이름이 안 나오게.
- 순위 참가 권유 알약(rkNudge)이 창이 열린 채 생기면 창 위에 겹쳐 보였음(chipHide는 창 열 때만) → 4zs-shot.js에서 만들자마자 chipHide. 사진은 `__sky.shotMode(1)`(안내 줄·도전 알약·다음 순위 줄·권유 알약·보스 넘기기 안내 숨김)로 찍는다.
- r20 고해상도 날린 적: 그림 원본이 모자라면 `render.mjs --hi`(4배로 찍어 2배 칸, 필요한 칸만)로 새로 뽑는다(크레딧 0). 작업 트리에는 모델이 없으니 `sky/models`·`chars/models`를 본 저장소 것으로 링크(gitignore). `static/img/sky/` 아래에 폴더를 만들면 build.mjs ASSETV 해시가 폴더를 파일로 읽다 깨졌다(고침: 하위 폴더도 걸어 봄). 시험에서 첫 날리기가 이미 기록이면 큰 장면이 둘 겹쳐 사진이 옛 적을 찍음 → 첫 날리기 전 tossBest를 크게, 둘째 전에 작게. 큰 적을 크게 그리면 카메라 쪽(화면 아래)으로 날 때 주인공 몸을 덮는다 → 방향을 보고 비끼거나 낮게.

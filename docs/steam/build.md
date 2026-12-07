# 끊어진 하늘 데스크톱 빌드 계획 (steam-build, 2026-12-07)

**결론: Electron + 스팀 라이브러리(1안 `@pipelab/steamworks.js`, 2안 `steamworks-ffi-node`)로 간다.** Windows 빌드를 먼저 만들고 스팀덱은 Proton으로 시험한다. 리눅스 전용 빌드는 그다음. 껍데기 시제품은 `playground/steam/`에 있다(의존성 설치 안 함, 실행 시험 아직 안 함).

## 1. 감싸는 도구 비교 (12/7 npm·문서 확인)
| | Electron | Tauri 2 | NW.js |
|---|---|---|---|
| 렌더러 | Chromium 내장. 브라우저판과 같은 화면 | OS 웹뷰. 리눅스·덱은 WebKitGTK라 캔버스·WebGL이 [조용히 느린 경로로 빠질 수 있다고 공식 문서가 경고](https://v2.tauri.app/develop/debug/linux-graphics/) | Chromium 내장 |
| 스팀 연동 | `steamworks.js` 원본은 [0.4.0(2024-08)에서 멈춤](https://www.npmjs.com/package/steamworks.js). 관리 포크 `@pipelab/steamworks.js` 0.12.2(2026-06), FFI 방식 [`steamworks-ffi-node`](https://raw.githubusercontent.com/ArtyProf/steamworks-ffi-node/main/README.md) 0.12.0(2026-12-02, SDK 1.64, 업적·클라우드·오버레이·Steam Input) | JS 라이브러리 없음. [steamworks.js 쪽 답은 Rust(steamworks-rs)로 직접 붙이라는 것](https://www.github.com/ceifa/steamworks.js/issues/71) | `greenworks` 마지막 2022. 위 Node 라이브러리를 쓸 수는 있으나 사례가 적음 |
| 크기 | 큼(100MB대, 확인 필요) | 작음 | 큼 |

고른 이유: 웹판과 같은 Chromium이라 화면·소리·게임패드 동작이 같고, 스팀 연동이 Node 라이브러리로 바로 된다. Tauri의 크기 장점은 덱에서 WebKitGTK 위험이 더 크다. 스팀 호출은 `SkyHost` 다리 한 곳에 모아 두어 라이브러리를 바꾸기 쉽게 한다.

오버레이: steamworks.js는 [`electronEnableSteamOverlay()`를 main.js 끝에서 부르라고 안내](https://www.npmjs.com/package/steamworks.js). Electron 오버레이에는 `--in-process-gpu --disable-direct-composition`이 필요하고 화면을 계속 다시 그려야 붙는다([정리 글](https://github.com/JamesMoulang/electron-steam-notes)). 우리 게임은 requestAnimationFrame을 계속 돌리니 괜찮을 것으로 보지만 실제 시험 필요.

## 2. 고칠 코드 (sky.js / 껍데기)
게임은 `/js/sky.js`·`/img/...` 절대 경로를 쓰므로 `file://`이 안 된다. 껍데기는 `app://` 규약([protocol.handle](https://electronjs.org/docs/latest/api/protocol))으로 build.py 결과물을 내보낸다. 외부 주소는 sky.js에 없다(12/7 grep).

1. **오프라인 API**: 껍데기가 `/api/*`를 가로채 오프라인 답을 준다(시제품 구현). 그래도 sky.js에 `window.SkyHost` 감지를 넣어 데스크톱에서는 ① skyfunnel·perf 전송 끔 ② 오늘의 날리기 순위(skyrank) 숨기거나 내 기록만 ③ 의견 보내기(skyfb)는 스팀 토론장 안내로 바꿈 ④ skysave는 `nr_pcode`가 없으면 이미 안 부름(확인함).
2. **저장 위치 + Steam Cloud**: Electron localStorage는 LevelDB 파일 묶음이라 클라우드 동기화에 맞지 않는다. 직업별 저장 `sky_<직업>`만 `userData/saves/sky_<직업>.json`에 함께 쓰고(임시 파일 → 이름 바꾸기), 시작할 때 `t`가 더 새로운 쪽을 쓴다(시제품 구현). [Auto-Cloud](https://partner.steamgames.com/doc/features/cloud)로 코드 없이 동기화: Windows `WinAppDataRoaming` + `Broken Sky/saves/*.json`, 리눅스는 별도 루트(Electron은 `~/.config` 사용, 확인 필요). 설정 `sky_opt`는 [기기별로 두라는 권고](https://partner.steamgames.com/doc/steamdeck/recommendations)대로 동기화하지 않는다. 백업(`_bk1/_bk2`)·내보내기/가져오기는 그대로 둔다.
3. **업적**: 플래그가 서는 곳에서 `SkyHost.ach(id)` 호출 + 불러올 때 지난 기록으로 한 번에 맞춤(아래 4장).
4. **전체 화면·해상도**: 기본 전체 화면. 설정의 전체 화면 단추는 `SkyHost.fullscreen()`(창 단위)로. [덱 기준](https://partner.steamgames.com/doc/steamdeck/compat): 1280×800 지원, 가장 작은 글자 9px 이상(권장 12px). sky.js에 9px 2곳·10~11px 31곳 → 1280×800에서 크기 키우기.
5. **끝내기**: `onExit` 뒤 '이어하기/게임 끝내기' 메뉴(시제품 구현), 끝낼 때 `save()` 후 종료. 언어 바꾸기는 `/games/sky`로 이동하므로(5154행) `?lang=` 전환으로 바꿔야 한다.
6. **스팀 오버레이**: 열리면 게임 일시정지(오버레이 콜백, 라이브러리 지원 확인 필요). 소리 끊김 확인.
7. **입력 표시**: 지금 안내는 'A(×)' 섞어 씀. 덱 인증은 [쓰는 기기와 맞는 아이콘](https://partner.steamgames.com/doc/steamdeck/compat)을 요구 → 게임패드 id(Xbox/PlayStation/Deck)로 아이콘 세트 고르기, 키보드 쓰면 키 표시로. 글자 입력칸(순위 이름·의견)은 데스크톱에서 빼거나 화면 키보드 API.
8. **기타**: 새 창·사이트 링크 막기(시제품 구현), 코인 지갑(`opts.bonus`) 없이도 돎.

## 3. SteamPipe 저장소(depot)
[공식 업로드 문서](https://partner.steamgames.com/doc/sdk/uploading) 기준. AppID는 등록 뒤(BK).
| depot | OS | 내용 |
|---|---|---|
| Base Content | 모든 OS | `web/`(build.py 결과 중 sky 관련만: js/sky*.js, img/sky*, skymus, 약 36MB) |
| Windows | Windows | Electron 실행 파일·`resources/app.asar`·스팀 네이티브 모듈(asar 밖으로 풀기) |
| Linux (나중) | Linux | Electron 리눅스 빌드 |

- `app_build_<AppID>.vdf` → depot별 `depot_build_*.vdf`(FileMapping, `*.pdb`·`steam_appid.txt` FileExclusion). `SetLive`은 베타 가지 `qa`만(기본 가지는 자동으로 못 올림).
- 실행 옵션: Windows `BrokenSky.exe`. 업로드 계정·steamcmd 로그인은 BK.
- 넥스트 페스트 데모는 따로 빌드(1~2장 잠금) — steam-demo와 맞춤.

## 4. 업적 초안 (20개, 지금 있는 기록으로 판정)
| id | 조건(코드) | id | 조건 |
|---|---|---|---|
| FIRST_KILL | `kills>0` | CH4_BOSS | `wk.oldtree` |
| TUTORIAL | `flags.tut===9` | ENDING | `wk.windlord`(7장 끝판) |
| FIRST_BOSS | `flags.boss` | HARD_END | `wk.windlord2` |
| LV10 / LV30 | `lv>=10/30` | STORM | `flags.stormok`(폭풍 난이도) |
| LV50 / LV60 | `lv>=50/60` | TOWER10 / TOWER25 | `twMax>=10/25` |
| CH1_BOSS | `flags.heron` | FIRST_WING | `flags.wing>=0` |
| CH2_BOSS | `flags.creaker` | UNIQUE | `flags.uq` 첫 이름난 장비 |
| CH3_BOSS | `flags.rustship` | ALL_CLASSES | 5직업 저장 모두 있음 |
| TOSS | `tossBest>=` 기준(정할 것) | PLAYGROUND | `evWin>=1` |
숫자 기준·이름(ko/en)·그림은 steam-store와 정한다. 2·5·6장 보스 플래그는 다시 확인.

## 5. QA 시험표
| 항목 | Win 키보드·마우스 | Win Xbox 패드 | Win PS 패드 | 덱 손에 들고(Proton) | 덱 TV 1080p/4K |
|---|---|---|---|---|---|
| 첫 실행(새 저장)·튜토리얼 | ○ | ○ | ○ | ○ | ○ |
| 창↔전체 화면, 1280×720/800·1080p·1440p·4K·21:9 | ○ | | | 800p | ○ |
| 글자 9px 이상(1280×800) | | | | ○ | |
| 입력 아이콘이 기기와 맞음 | ○ | ○ | ○ | ○ | ○ |
| 저장→끄기→다시 켜기, 강제 종료 뒤 복구 | ○ | | | ○ | |
| 클라우드: PC A→덱→PC B 이어하기, 충돌 창 | ○ | | | ○ | |
| 오프라인(스팀 오프라인 모드·인터넷 끊음) | ○ | | | ○ | |
| 업적 해제·지난 기록 소급 | ○ | | | ○ | |
| 오버레이(Shift+Tab/스팀 단추) 열기·일시정지 | ○ | ○ | | ○ | ○ |
| 성능: 프레임 기록(게임 내 perf), 1% low | ○ | | | ○(배터리 시간도) | ○ |
| 끝내기 메뉴·스팀에서 '중지' | ○ | ○ | | ○ | |

## 6. 다음 할 일
1. `npm i` 후 AppID 480(Spacewar)으로 Windows 실행·오버레이·업적 시험 → 결과 이 문서에.
2. sky.js `SkyHost` 분기(2장 1~7) PR. 3. AppID 나오면 Auto-Cloud·업적 등록(BK 로그인).

## 알려진 문제 / 확인 필요
- 시제품은 `node --check`만 함. 실행 시험 없음.
- Electron 리눅스 빌드를 Steam Runtime 안에서 돌릴 때 문제, Proton에서 Electron 오버레이 동작 — 시험 필요.
- 스팀 네이티브 모듈은 asar 밖에 둬야 함(`steamworks-ffi-node` 문서). 재배포 DLL 라이선스는 steam-rights 확인.

변경 이력: 2026-12-07 처음 작성(steam-build).

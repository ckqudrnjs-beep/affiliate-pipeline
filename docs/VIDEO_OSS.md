# 영상 제작 오픈소스 (2026-12-11 도입)

BK 12/11: "깃허브 핫한 오픈소스, 상업용 문제없는 것 체크해서 우리 프로젝트에 활용" → "6개 사용하고 만들어줘요".
라이선스는 각 저장소 LICENSE 파일 원문으로 확인했다. 고정 커밋·받는 경로: `tools/video-oss/lock.json`.

## 쓰는 6개와 맡은 일

| 도구 | 라이선스 | 맡은 일 |
|---|---|---|
| FFmpeg | LGPL/GPL, 명령으로만 실행(배포 안 함) | 녹화 프레임 → mp4, 효과음·BGM 섞기, -14 LUFS 맞추기, faststart |
| Remotion 4.0.549 | Remotion 무료 라이선스: 개인·직원 3명 이하 회사는 상업용 무료. 렌더 때 `--license-key=free-license` | 녹화 위 연출층(글자·자막·카메라)을 프레임 단위로 렌더 |
| remotion-dev/skills | Remotion 라이선스 | 에이전트용 Remotion 작업 규칙(`.claude/skills/remotion-*`) |
| bang-motion | MIT | 훅 글자: 글자마다 아래에서 올라오며 흐림→선명, 한 단어만 형광펜, 끝에 위로 빠짐. 'PPT 같은 글자' 금지 규칙 |
| herk-edit-kit | MIT (저장소 안 AIS 브랜드 에셋은 사용 금지, 안 받음) | 자막 1~3단어·같은 상자·바로 교체, 모든 장면은 움직인다, 부드러운 탭 소리, 렌더 뒤 점검 순서 |
| video-shotcraft | Apache-2.0 | 카메라 샷 카드(crash-zoom-punch: 고비마다 짧게 확 당김). 제품 홍보 템플릿·CC BY 에셋은 안 씀 |

설치만 하고 아직 안 쓰는 것: claude-animated-shorts (MIT, three.js + Remotion 캐릭터 스토리 쇼츠). 형식이 달라 쓰기 전에 BK 확인.

쓰지 않는 것: OpenMontage(AGPL-3.0, 우리 저장소가 공개라 코드를 섞으면 전파 + 유료 API 중심), anything2explainer·video-talkcraft(PolyForm 비상업, 상업 이용은 작가 허가 필요).

## 우리 규칙이 먼저

외부 스킬 규칙과 부딪히면 우리 규칙을 따른다: 재미 먼저(12/11), 루프 ≥200%·끝 카드 없음(SHORTS_GROWTH.md), 영상 안 사이트 주소·홍보 없음, 숫자는 실제 기록만, 판매·제휴 문구 없음, AI 티 금지.
- herk 규칙 중 '대문자 Montserrat'는 한글에 맞게 Pretendard ExtraBold(OFL)로, 부드러운 말 하나만 고운바탕 명조로 바꿨다.
- bang-motion 은 GSAP·CDN 을 쓰지만 Remotion 안에서는 같은 움직임을 프레임 계산(interpolate)으로 만든다(Remotion 규칙: CSS 애니 금지).
- 게임 화면이 이미 숫자(PERFECT ×N)를 보여 주면 자막은 숫자를 되풀이하지 않고 마음 상태를 말한다.

## 사용법

```bash
bash tools/video-oss/fetch.sh                      # 스킬 받기(고정 커밋)
(cd tools/video-oss/remotion && npm ci)            # Remotion 설치
(cd playground && PG_NO_STATS=1 python build.py /tmp/site) && (cd /tmp/site && python -m http.server 8765 &)
REC_MODE=voice node scripts/game_rec.js http://localhost:8765 tower /tmp/rec/tower 13
python tools/video-oss/raksil_hook.py /tmp/rec/tower out/tower-hook.mp4
```

- 게임별 설정(연속 기록 키, 훅 문구, 자막 말)은 `raksil_hook.py` 의 `GAMES`. 지금은 탑 쌓기만.
- Remotion 은 렌더 브라우저를 remotion.media 에서 받는다. 막힌 곳(작업 컨테이너)은 미리 깔린 Playwright headless shell 을 쓰고, `RAKSIL_BROWSER` 로 바꿀 수 있다.
- free-license 렌더는 Remotion 에 사용 신호를 보낸다(막혀도 렌더는 됨).

## 상태

- 12/11 샘플 1개(탑 쌓기 13초 루프): `/mnt/project-files/video-oss/`. 자동 업로드에는 아직 안 붙임. BK 확인 뒤 해설 쇼츠(raksil_voice) 연출층으로 붙일지 정한다.
- Remotion 5.0 에서 라이선스가 바뀐다고 예고됨 → 버전 올릴 때 remotion-license 스킬로 다시 확인.

## 롱폼 '후드가 직접 한다' (2026-12-11 BK: "캐릭터와 목소리 혹은 목소리로만 오락실 게임을 플레이하는 롱폼, 요소별 상업용 오픈소스 조사·적용, 내일 오전 하나")

요소별 조사 결과(라이선스 원문 확인):

| 요소 | 쓴 것 | 검토만 / 뺀 것 |
|---|---|---|
| 게임 화면 | 우리 봇 녹화 `scripts/game_rec.js` (Playwright, Apache-2.0) | - |
| 목소리 | Supertonic M2 (코드 MIT, 모델 OpenRAIL, BK 12/10 남자 목소리 유지) + faster-whisper(MIT) 발음 검사 | 후보: CosyVoice3(Apache/Apache, 감정 지시), Chatterbox Multilingual(MIT/MIT, 워터마크). 금지: F5-TTS·XTTS·ChatTTS(모델 비상업) |
| 캐릭터 | 우리가 그린 2D 벡터 '후드'(`remotion/src/Avatar.tsx`, 회색 후드 = 기존 롱폼 인물 차림) | Live2D(독점 SDK), Inochi2D(BSD-2, 리깅 작업 필요 → 나중) |
| 입모양 | 음성 파형(크기·0 교차)으로 프레임마다 열림·동그람 계산(우리 코드) | Rhubarb Lip Sync(MIT) — 이 작업 환경에서 실행 막힘, Actions 에서 시험 가능. 말하는 얼굴 생성: MuseTalk(MIT, GPU 필요), EchoMimic(Apache, GPU). 금지: Wav2Lip(라이선스 파일 없음·비상업 안내). LivePortrait(얼굴 검출 InsightFace 모델 비상업)·SadTalker(BFM 얼굴 모델 비상업)는 알려진 조건이라 쓰기 전 원문 재확인 |
| 연출 | Remotion(1인 무료) + bang-motion 제목 + herk 자막 + shotcraft punch-in | - |
| 소리 | FFmpeg: BGM(우리 곡) + 목소리 사이드체인 + 탭/툭 효과음 → -14 LUFS(2번 재서 맞춤) | - |

정직 표시: 플레이는 봇이고 캐릭터는 컴퓨터 그림·AI 음성 → 설명란에 그대로 적는다. 화면·음성에 사이트 주소 없음(설명란만).

만들기: `python tools/video-oss/raksil_play.py tools/video-oss/episodes/play-001.script.json <녹화 상위폴더> out.mp4` (대본 숫자는 녹화 진행 기록 값만).
올리기: 릴리스 `play-001`(video.mp4, thumb.jpg) 또는 작업 브랜치의 `media/play-001/`(Claude 세션은 릴리스를 못 만듦, 입력 media_ref) → 워크플로 `raksil-play-upload`(수동) → 5락실 채널 **비공개**, 기록 `data/youtube/raksil_play.json`(해설 쇼츠 기록과 분리).

### 구독 부탁 (BK 12/11 22:40, 롱폼 필수)
- 구독 장면 = 대본 part `"kind": "subscribe"` 또는 아무 장면에 `"cta": true`. 화면 오른쪽에 빨간 '구독' 버튼 → 커서가 눌러 '구독중' + 알림 종 흔들림(유튜브 로고 없음).
- 두 번 이상: 마지막 판(round) 앞에 한 번, 맨 끝 장면 한 번. 대사에 '구독'이 들어가고, 어딘가에서 BK 문구 "소소하지만 게임을 만들어서 여러분과 오랫동안 공유하고 싶습니다!"(raksil_play.SUB_LINE)를 그대로 말한다.
- 어기거나 구독 대사가 목소리 검사에서 빠지면 raksil_play.py 가 멈춘다. 1화(play-001)는 규칙 전이라 이 검사에 걸린다(다시 만들 일 없음).
- 이미 올린 편 고치기: 에피소드 파일의 제목·설명·태그를 바꾸고 새 썸네일을 작업 브랜치 media/<tag>/thumb.jpg 에 둔 뒤 `raksil-play-upload` 를 update=true, media_ref=<브랜치>로 실행(공개 상태는 그대로). 12/12 BK '공개된것 바꿔줘' → 1화 제목 '탑쌓기 게임 46층 도전! 무료 웹게임 3판 (피하기 게임·합치기 게임)', 썸네일 '46층에서 / 와르르' + '한 칸만 더 갔으면…' + '실제 기록'.
- 제목·썸네일 글자에 캐릭터 이름 '후드'·'후드가 직접 한다'를 쓰지 않는다(BK 12/12 '후드가 누군지 유명하지도 않은데'). 제목 = 사람들이 검색하는 말(게임 종류 + '게임', '무료 웹게임') + 숫자, 썸네일 글자 = 지나가다 눌러 보게 하는 궁금증(BK 12/12 00:36).
- 노출 3종(제목·썸네일·첫 문구) 규칙은 docs/DIRECTION.md 2-0a. upload_play.py 가 제목을 검사(후드 없음·'게임'·숫자·60자 이하).

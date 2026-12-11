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

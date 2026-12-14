# ACE-Step 1.5 배경음악 만들기 (준비, 2026-12-14)

BK 12/14 "에이스 스텝은 일단은 사용을 할 수 있게 준비". Suno Pro 를 대신하지 않는다. Suno 를 해지하거나 게임 배경음악이 많이 필요해질 때 쓰는 **무료 대안**이다.
기준은 [DIRECTION.md](DIRECTION.md), 쇼츠에 섞는 법은 [BGM.md](BGM.md).

## 1. 라이선스 (원문 확인 12/14)
| 대상 | 라이선스 | 확인한 곳 |
|---|---|---|
| 코드 github.com/ACE-Step/ACE-Step-1.5 | **MIT** (상업 이용·수정 가능, 저작권 표시만) | 저장소 LICENSE, pyproject `license = MIT` |
| 모델 huggingface.co/ACE-Step/Ace-Step1.5 (turbo, VAE, 글자 인코더, LM) | **MIT** | 모델 카드 `license: mit` |
| 만든 곡 | **상업 이용 가능** | 모델 카드 "Commercial-Ready: You can strictly use the generated music for commercial purposes". 학습 데이터 = 라이선스 곡 + 저작권 없는 곡 + 합성 데이터라고 밝힘 |

주의: 저작자 면책 문구대로 유명 곡·가수 이름을 넣어 비슷하게 만들지 않는다. 설명란에 AI 음악 표기(우리 AI 표기 규칙 그대로).

## 2. 어디서 돌리나
| 곳 | 되나 | 속도·비용 | 판단 |
|---|---|---|---|
| 우리 작업 환경(클라우드 컨테이너, CPU 4개·램 15GB, GPU 없음) | **된다** | 32초 곡 1개 약 2분 20초(실측) | 가끔 몇 곡 만들기엔 충분. 램을 거의 다 씀(최대 약 14.7GB) |
| GitHub Actions (CPU, GPU 없음) | 어려움 | 기본 러너 램 16GB·모델 약 12GB 내려받기 | 램이 빠듯하고 매번 모델을 받아야 해서 비추천. 곡은 미리 만들어 저장소에 넣는 방식으로 |
| BK PC (NVIDIA 그래픽카드 4GB 이상) | **가장 좋음** | RTX 3090 기준 곡 하나 10초 안쪽 | 추천. 3절 설치 |
| Hugging Face 무료 데모(ZeroGPU A10G) huggingface.co/spaces/ACE-Step/Ace-Step-v1.5 | 된다(브라우저) | 무료, 하루 GPU 시간 제한 | 설치 없이 들어 보기용 |
| acemusic.ai (공식 무료 웹) | 된다 | 무료라고 표기 | 쓰기 전 약관의 상업 이용 조항 확인 필요(아직 안 봄) |

## 3. BK PC 설치 (Windows, NVIDIA)
가장 쉬운 길 = 공식 '포터블 패키지'(파이썬·라이브러리 포함).
1. https://files.acemusic.ai/acemusic/win/ACE-Step-1.5.7z 내려받기 → 압축 풀기(7-Zip). 예: `C:\AI\ACE-Step-1.5`
2. 그 폴더의 `start_gradio_ui.bat` 더블클릭 → 처음엔 모델(약 5~10GB)을 자동으로 받는다.
3. 브라우저에서 http://localhost:7860 → 글로 원하는 곡 묘사, Instrumental 체크, BPM·길이 넣고 생성.
4. 그래픽카드 메모리별 고르기: 6GB 이하 = turbo + LM 끄기, 8~16GB = turbo + LM 0.6B/1.7B, 20GB 이상 = XL turbo.

루프 BGM 을 명령 한 줄로 뽑고 싶으면(포터블 폴더 안 파이썬으로):
```bat
cd C:\AI\ACE-Step-1.5
python_embeded\python.exe C:\경로\affiliate-pipeline\tools\ace-step\bgm_gen.py --acestep-home . ^
  --prompt "cheerful chiptune arcade game music, bouncy bass, no vocals" --bpm 120 --bars 16 --count 3 --out bgm\arcade.wav
```
(포터블 안 파이썬 폴더 이름이 다르면 그 폴더의 python.exe 를 쓴다.)

## 4. 우리 작업 환경에서 실측 (CPU, 2026-12-14)
- 설치: Python 3.12 가상환경(uv) + torch 2.10(PyPI) + requirements 에서 그래픽카드 전용(nano-vllm·flash-attn·triton) 뺀 것.
- 모델: huggingface.co/ACE-Music/Ace-Step1.5 에서 turbo(4.5GB)·VAE·글자 인코더(1.2GB)·LM 1.7B(3.5GB, 안 쓰지만 없으면 자동 다운로드를 시도하다 실패) → `checkpoints/` 에 직접 받음. 자동 다운로드는 ModelScope(중국 서버)부터 시도하는데 막혀 있어서 스크립트가 `prefer_source="huggingface"` 로 고정.
- 결과: 120BPM 16마디(32초) 연주곡 = 생성 약 2분 16초, 90BPM 12마디 = 약 2분 21초. 모델 준비 7초. 박자 분석(librosa) 117/89 BPM ≈ 지정값.
- 걸린 문제 2개(스크립트에 반영): ① CPU 에서 VAE 디코드가 램 부족으로 죽음 → `ACESTEP_VAE_DECODE_CHUNK_SIZE=64`. ② 모델이 곡 마지막 1~2초를 조용히 끝내서 루프 이음새가 꺼짐 → 두 마디 + 4초 더 만들고 연주 중인 부분을 겹침, 너무 조용하면 경고.
- 샘플: 프로젝트 폴더 `ace-step/` (5락실 오락실풍 120BPM, 삼촌 포근한 우쿨렐레 90BPM, 3번 반복 이음새 확인용).

## 5. 루프 BGM 스크립트 `tools/ace-step/bgm_gen.py`
- 가사 없는 연주곡만. 길이는 BPM 마디 수로(`--bars 16` 또는 `--seconds 30`) → 박자 편집(`src/pipeline/bgm.py`)과 맞는다.
- `--loop`(기본): 한 마디 더 만들고 끝을 처음에 0.5초 겹쳐 반복 재생 때 끊김 없음.
- `--lufs -16`(기본): ffmpeg 로 음량 맞춤. `--count 3`: 후보 3곡(seed 바꿈). 옆에 같은 이름 `.json`(프롬프트·seed·BPM·라이선스) 저장.
- LM(언어 모델)은 끄고 DiT 만 쓴다 → 그래픽카드 4GB 로 충분, BPM·조성은 직접 지정.

프롬프트 요령(영어가 잘 먹힘): 장르 + 분위기 + 악기 2~3개 + 'no vocals, loopable background music'. 예
- 5락실 게임: `upbeat chiptune arcade music, 8-bit lead, punchy drums, bouncy bass, no vocals`
- 삼촌 만화(은은): `warm cozy acoustic ukulele and soft pizzicato, gentle, light percussion, no vocals`
- 긴장(보스): `intense synthwave boss battle, driving bass, fast arpeggios, no vocals`

## 6. 저장 규칙
만든 곡 원본 = 프로젝트 폴더 `ace-step/` (+ 같은 이름 json). 쇼츠·게임에 실제로 쓰기로 한 곡만 저장소 `media/bgm/` 에 128kbps 로 넣고 `config/bgm.json`·BGM.md 표에 한 줄 추가(출처 "ACE-Step 1.5, MIT").

## 변경 이력
- 2026-12-14: 처음 작성(라이선스 확인, 설치·실측, 루프 스크립트).

# dollshop-app/assets/doll — 곰인형 모델 / Teddy bear model — CC0 1.0

| 파일 | 원본 | 작가 | 라이선스 | 출처 |
|---|---|---|---|---|
| `bear.glb` | "toy bear lowpoly" (OpenGameArt, 2023-04-03) | NephthysGameDev (https://opengameart.org/users/nephthysgamedev) | **CC0 1.0 Universal** (https://creativecommons.org/publicdomain/zero/1.0/) | https://opengameart.org/content/toy-bear-lowpoly |

원본 페이지의 License(s) 칸은 CC0 하나뿐임(2026-12-27 확인). 표기 의무는 없지만 고마움을 담아 적어 둠.
The source page lists CC0 as the only licence (checked 2026-12-27). Attribution is not required; kept as thanks.

## 바꾼 점 / Changes
- 원본 `bear.dae`(Blender 2.79 Collada, 672 삼각형, 64×28 팔레트 PNG)를 node 스크립트로 읽어 glTF binary 로 다시 씀.
- Z-up → Y-up, 노드 변환 적용, 앞(주둥이 방향) = +z, 원점 = 두 발 가운데 바닥, 키 = 1.0.
- 원본은 앉은 자세: 떨어진 조각(섬) 12개를 나눠 노드로 만들고, 다리 2개를 엉덩이 축으로 돌려 아래로 내리고 몸 아래로 옮김, 뒤로 기운 윗몸을 약 10° 앞으로 세움(선 자세).
- 노드: `bear` > `body`(축 = 엉덩이 바닥) > `head`(축 = 목) > `ear_L/R, eye_L/R, muzzle, nose` ; `body` > `arm_L/R`(축 = 어깨), `leg_L/R`(축 = 엉덩이). L = 곰의 왼쪽(+x). 각 노드 원점이 관절이라 rotation 만 돌리면 팔다리가 흔들림. 뼈(skin)는 없음.
- 팔레트 색: 주황 털 → 따뜻한 황갈색, 밝은 주둥이·귀 안·발바닥 → 크림색(HSV 로 채도·색상 조정). 눈·코 갈색은 그대로. 팔레트는 64×28 PNG 그대로 넣음(JPEG 로 바꾸면 칸 색이 번짐), 필터 NEAREST.
- 목도리는 원본에 없음(게임 코드에서 붙임).

# models/island — 출처와 라이선스

## soldier.glb (에잇섬 기본 캐릭터: 전투복 병사)

두 CC0 팩을 합쳐 만든 파일이다. 둘 다 **Quaternius** (https://quaternius.com) 작품이고 **CC0 1.0 Universal (퍼블릭 도메인)** 이다.

| 부분 | 원본 팩 | 원본 파일 | 받은 곳(재배포 저장소, 원본 팩 폴더·라이선스 글 그대로 들어 있음) |
|---|---|---|---|
| 옷(상의·바지·장화·허리띠·팔) | Modular Character Outfits - Fantasy [Standard] | `Exports/glTF (Godot-Unreal)/Outfits/Male_Ranger.gltf` + `T_Ranger_BaseColor.png` | github.com/Mesh2Motion/mesh2motion-assets `CC0-packs/Quaternius/` (커밋 5f5b2342) |
| 머리(얼굴·눈·눈썹), 손 살색 | Universal Base Characters [Standard] | `Base Characters/Godot - UE/Superhero_Male_FullBody.gltf` + `T_Superhero_Male_Ligh.png`, `T_Eye_Brown.png` | github.com/tomoponz/novel-game-prototype `assets/models/Universal Base Characters[Standard]/` (커밋 c9bcdc68) |

제작자 공식 페이지: https://quaternius.com/packs/universalbasecharacters.html (옷 팩 Readme 가 가리키는 주소), 동작은 같은 제작자의 Universal Animation Library(`../Mannequin.glb`, CC0).

### 라이선스 근거 — 각 팩에 같이 들어 있는 `License_Standard.txt` 원문

```
License:
CC0 1.0 Universal (CC0 1.0)
Public Domain Dedication
https://creativecommons.org/publicdomain/zero/1.0/

Models by @Quaternius
Consider supporting me on Patreon!
https://www.patreon.com/quaternius
```

(두 팩의 `License_Standard.txt` 모두 위 문구가 들어 있다. 2026-12-13 확인.)

### 우리가 바꾼 것 (2026-12-13)

- 옷 팩에서 두건(Head_Hood)·어깨 가죽(Acc_Pauldron)·팔 보호대(Arms_Bracer)를 뺌. 몸 팩에서는 머리·목만 남김.
- 뼈 이름을 마네킹(UAL) 이름으로 바꿈(pelvis → DEF-hips 등). 뼈대 구조·방향은 같고 길이만 몇 cm 다름.
- 옷 그림은 색을 빼고 밝은 회색 주름만 남긴 512 JPEG(천 색은 island.js 가 상의·바지·전투화·탄띠마다 입힘). 장화 조각에는 높이별 점 색(발목 아래 짙게)을 넣음. 노멀·ORM 그림은 뺌.
- 삼각형을 60% 로 줄이고 좌표를 양자화(KHR_mesh_quantization). 파일 약 0.62MB. 만드는 스크립트: tools/island_char_build.mjs
- 헬멧·전투모·조끼·배낭·색 띠는 파일에 없고 island.js 가 코드로 붙인다(실제 나라·부대 표지 없음).

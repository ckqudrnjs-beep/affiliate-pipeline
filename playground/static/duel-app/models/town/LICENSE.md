# models/town — 소금장터 방 가구 / Town furniture — CC0 1.0

에잇섬 지도 '소금장터'(island-town.js) 2층·1층 방 가구 모양. 모두 Poly Haven(https://polyhaven.com) 모델이고 라이선스는 **CC0 1.0 Universal**(퍼블릭 도메인, https://polyhaven.com/license · https://creativecommons.org/publicdomain/zero/1.0/). 표기 의무는 없지만 고마움을 담아 적어 둠.
All models below come from Poly Haven and are licensed **CC0 1.0 Universal**. Downloaded 2026-12-16 (glTF 1K: `.gltf` + `.bin` + diffuse JPEG only).

## 만든 방법 / How the files were made
- `furniture.glb` (≈140KB): 7개 모델의 모양만(자리·법선·무늬 자리). 원본 노드 변환을 적용하고 바닥 가운데를 원점으로 옮김(앞 = +z). 법선 int8·무늬 자리 uint16 로 줄임(KHR_mesh_quantization). 무늬 그림은 넣지 않음(JPEG/KTX 없는 glb). 삼각형 수는 원본 그대로(모두 1k 이하).
- `furniture_atlas.jpg` (2048×1024) · `furniture_atlas_512.jpg` (1024×512): 각 모델의 diffuse 1K 를 512(작은 판 256) 칸으로 줄여 4×2 로 붙임. 무늬 자리는 그 칸으로 옮김. 마지막 칸은 비워 두고 게임에서 깔개·바다 그림·달력을 직접 그려 넣음(우리 그림).
- 노멀·거칠기 그림은 쓰지 않음(게임의 판자 노멀을 약하게 씀).

| glb 이름 | Poly Haven asset | Authors | 삼각형 | Source |
|---|---|---|---|---|
| `wardrobe` (옷장·이불장) | Painted Wooden Cabinet 02 (`painted_wooden_cabinet_02`) | Kirill Sannikov | 966 | https://polyhaven.com/a/painted_wooden_cabinet_02 |
| `stand` (서랍장·TV 받침) | Painted Wooden Nightstand (`painted_wooden_nightstand`) | Kirill Sannikov | 470 | https://polyhaven.com/a/painted_wooden_nightstand |
| `table` (탁자) | Painted Wooden Table (`painted_wooden_table`) | Kirill Sannikov | 600 | https://polyhaven.com/a/painted_wooden_table |
| `chair` (의자) | Painted Wooden Chair 01 (`painted_wooden_chair_01`) | Kuutti Siitonen | 724 | https://polyhaven.com/a/painted_wooden_chair_01 |
| `bookshelf` (책장·가게 선반) | Shelf 01 (`Shelf_01`) | Gabriel Radić | 182 | https://polyhaven.com/a/Shelf_01 |
| `lowtable` (앉은뱅이 상) | Wooden Table 01 (`WoodenTable_01`) | Ethan Place | 952 | https://polyhaven.com/a/WoodenTable_01 |
| `shelves` (작은 선반) | Painted Wooden Shelves (`painted_wooden_shelves`) | Kirill Sannikov | 524 | https://polyhaven.com/a/painted_wooden_shelves |

원본 파일 주소 형식: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/<asset>/<asset>_1k.gltf`, `.../Models/gltf/4k/<asset>/<asset>.bin`, `https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/<asset>/<asset>_diff_1k.jpg`.

## 거리 소품 / Street props — `street.glb`, `street_atlas.jpg`, `street_atlas_512.jpg` (2026-12-17, CC0 1.0)

에잇섬 '소금장터' 광장 좌판 뒤 장사 의자·닫힌 가게 말린 셔터(island-town.js `SM`). 모두 Poly Haven 모델, 라이선스 **CC0 1.0 Universal**(https://polyhaven.com/license). Downloaded 2026-12-17 (glTF 1K: `.gltf` + `.bin` + diffuse JPEG only).
- `street.glb` (≈52KB): 모양만(자리·법선·무늬 자리, KHR_mesh_quantization), 바닥 가운데 = 원점, 앞 = +z. 셔터는 원본의 낙서 재질(graffiti) 조각을 빼고 민 셔터 조각만 씀.
- `street_atlas.jpg` (1024×512, 2×1 칸 512) · `street_atlas_512.jpg` (512×256): 각 모델 diffuse 1K 를 칸 크기로 줄여 붙임.
- 나무 살 의자·가로등·좌판·표지석·가스관·창 둘레·세로 간판은 모델이 아니라 코드로 만든 우리 모양(island-town.js).

| glb 이름 | Poly Haven asset | Authors | 삼각형 | Source |
|---|---|---|---|---|
| `stool` (좌판 뒤 장사 의자) | Painted Wooden Stool (`painted_wooden_stool`) | Kirill Sannikov | 676 | https://polyhaven.com/a/painted_wooden_stool |
| `shutter` (닫힌 가게 셔터) | Rollershutter Door (`rollershutter_door`, 민 셔터 조각만) | MP (Poly Haven) | 552 | https://polyhaven.com/a/rollershutter_door |

원본 파일 주소 형식: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/<asset>/<asset>_1k.gltf` (+ `.bin`, `textures/<asset>_diff_1k.jpg`).

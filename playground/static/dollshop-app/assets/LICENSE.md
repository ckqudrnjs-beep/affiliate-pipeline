# dollshop-app/assets — 얼음! 인형가게 에셋 / Doll shop assets — CC0 1.0

모두 Poly Haven(https://polyhaven.com) 자료이고 라이선스는 **CC0 1.0 Universal**(퍼블릭 도메인, https://polyhaven.com/license · https://creativecommons.org/publicdomain/zero/1.0/). 표기 의무는 없지만 고마움을 담아 적어 둠. 작가 이름은 api.polyhaven.com/info/<id> 에서 옮김. Downloaded 2026-12-27.
All assets below come from Poly Haven and are licensed **CC0 1.0 Universal**.

## 만든 방법 / How the files were made
- `shop.glb` (≈570KB): 16개 모델의 모양만(자리·법선·무늬 자리). glTF 1K 원본(`.gltf` + `.bin` + diffuse/normal JPEG)에서 노드 변환을 적용하고, 모델마다 노드 1개 + 메시 1개(이름 = Poly Haven id)로 묶음. 바닥 가운데 = 원점(바닥 y = 0), 앞 = +z, 실제 미터 크기 그대로. `wooden_display_shelves_01` 만 앞이 +x 여서 y축으로 -90° 돌림. 법선 int8·무늬 자리 uint16(KHR_mesh_quantization), 자리는 float. 재질은 `atlas`(무늬 판) 와 `glass`(유리 조각: 등 갓·손전등 유리·시계 유리) 두 개. 삼각형이 많은 모델은 meshoptimizer 로 줄임(아래 표). 그 뒤 `tools/dollshop/slim_glb.mjs`(gltf-transform simplify)로 한 번 더 줄여 모두 합쳐 약 1.96만 삼각형.
- `shop_atlas.jpg` (2048×2048, 4×4 칸 512) · `shop_atlas_1k.jpg` (1024×1024, 폰용) · `shop_atlas_n.jpg` (1024×1024, OpenGL 노멀): 각 모델 1K 그림을 칸 안쪽(가장자리 6/512 여백, 끝 픽셀 늘려 채움)으로 줄여 붙이고 무늬 자리를 그 칸으로 옮김. three.js 에서 `flipY = false`.
- `tex/*_512.jpg` · `tex/fl_*_c_1k.jpg`: 겉면 무늬 10벌, 1K 원본을 512 로 줄임(장소 바닥 색 4장은 PC 용 1K 도 둠). `_c` 색(sRGB) · `_n` 노멀(OpenGL) · `_r` 거칠기(회색).
- `tex/floor_soft_c_512.jpg`: `floor_planks_c_512.jpg`(Plank Flooring 02) 색을 밝고 부드럽게 고친 것.
- `env.jpg` (1024×512): HDRI 의 Poly Haven 공식 tonemapped JPG 를 줄임(반사·환경광 전용).
- 크기·이름 목록은 `manifest.json`.

## 모델 / Models — `shop.glb`

| glb 이름 | Poly Haven asset | Authors | 크기 w×h×d (m) | 삼각형 원본→glb | Source |
|---|---|---|---|---|---|
| `wooden_display_shelves_01` | Wooden Display Shelves 01 | James Ray Cock | 1.078×1.556×0.372 | 3174→1744 | https://polyhaven.com/a/wooden_display_shelves_01 |
| `Shelf_01` | Shelf 01 | Gabriel Radić | 1.003×2.080×0.257 | 182→182 | https://polyhaven.com/a/Shelf_01 |
| `painted_wooden_shelves` | Painted Wooden Shelves | Kirill Sannikov | 0.511×1.125×0.367 | 524→524 | https://polyhaven.com/a/painted_wooden_shelves |
| `drawer_cabinet` | Drawer Cabinet | Ulan Cabanilla | 1.141×1.881×0.488 | 26406→3905 | https://polyhaven.com/a/drawer_cabinet |
| `WoodenTable_01` | Wooden Table 01 | Ethan Place | 1.800×0.549×0.657 | 952→952 | https://polyhaven.com/a/WoodenTable_01 |
| `rubber_duck_toy` | Rubber Duck Toy | Plat251 | 0.214×0.285×0.300 | 4288→1020 | https://polyhaven.com/a/rubber_duck_toy |
| `cardboard_box_01` | Cardboard Box 01 | Rahul Chaudhary | 0.387×0.341×0.516 | 16952→450 | https://polyhaven.com/a/cardboard_box_01 |
| `wooden_crate_01` | Wooden Crate 01 | James Ray Cock | 0.824×0.349×0.407 | 6576→1024 | https://polyhaven.com/a/wooden_crate_01 |
| `modern_ceiling_lamp_01` | Modern Ceiling Lamp 01 | James Ray Cock | 0.432×0.951×0.432 | 5602→2060 | https://polyhaven.com/a/modern_ceiling_lamp_01 |
| `vintage_flashlight` | Vintage Flashlight | Omar M. El-Safy | 0.096×0.144×0.305 | 10562→930 | https://polyhaven.com/a/vintage_flashlight |
| `wicker_basket_01` | Wicker Basket 01 | Kuutti Siitonen | 0.383×0.117×0.294 | 22276→1892 | https://polyhaven.com/a/wicker_basket_01 |
| `carved_wooden_elephant` | Carved Wooden Elephant | Greg Zaal | 0.109×0.096×0.058 | 2752→824 | https://polyhaven.com/a/carved_wooden_elephant |
| `baseball_01` | Baseball 01 | Rico Cilliers | 0.074×0.075×0.075 | 10848→330 | https://polyhaven.com/a/baseball_01 |
| `wall_clock` | Wall Clock | PierreB3D | 0.320×0.320×0.047 | 3658→1240 | https://polyhaven.com/a/wall_clock |
| `Ukulele_01` | Ukulele 01 | Joseph Burgan | 0.178×0.527×0.051 | 8912→2097 | https://polyhaven.com/a/Ukulele_01 |
| `sungka_board` | Sungka Board | Ulan Cabanilla | 0.140×0.035×0.601 | 7304→400 | https://polyhaven.com/a/sungka_board |

원본 파일 주소 형식: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/<asset>/<asset>_1k.gltf` (+ `.bin`, `textures/<asset>_diff_1k.jpg`, `textures/<asset>_nor_gl_1k.jpg`).

## 겉면 무늬 / Surface textures — `tex/`

원본 파일 주소 형식: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<asset>/<asset>_{diff|nor_gl|rough}_1k.jpg`. 장소 바닥은 게임에서 색을 조금 밝히거나 물들여 씀(room.js 의 tint·gain).

| 파일 | Poly Haven asset | Authors | 실제 크기 | Source |
|---|---|---|---|---|
| `floor_planks_{c,n,r}_512.jpg` (나무 마루) | Plank Flooring 02 (`plank_flooring_02`) | Dario Barresi, Dimitrios Savva | 1.98 m | https://polyhaven.com/a/plank_flooring_02 |
| `wall_plaster_{c,n,r}_512.jpg` (칠한 벽) | Beige Wall 001 (`beige_wall_001`) | Dimitrios Savva, Rico Cilliers | 3.0 m | https://polyhaven.com/a/beige_wall_001 |
| `plush_fur_{c,n,r}_512.jpg` (곰인형 털) | Curly Teddy Natural (`curly_teddy_natural`) | colormass, Rico Cilliers | 0.34 m | https://polyhaven.com/a/curly_teddy_natural |
| `knit_wool_{c,n,r}_512.jpg` (뜨개 목도리) | Knitted Fleece (`knitted_fleece`) | colormass, Rico Cilliers | 0.27 m | https://polyhaven.com/a/knitted_fleece |
| `denim_{c,n,r}_512.jpg` (주인 옷) | Denim Fabric (`denim_fabric`) | Rob Tuytel | 0.10 m | https://polyhaven.com/a/denim_fabric |
| `fl_shop_c_1k.jpg`, `fl_shop_{c,n,r}_512.jpg` (가게 바닥, 헤링본 마루) | Herringbone Parquet (`herringbone_parquet`) | Sergej Majboroda, Jenelle van Heerden | 3.4 m | https://polyhaven.com/a/herringbone_parquet |
| `fl_ware_c_1k.jpg`, `fl_ware_{c,n,r}_512.jpg` (창고 바닥, 닳은 콘크리트) | Concrete Floor Worn 001 (`concrete_floor_worn_001`) | Dimitrios Savva, Rico Cilliers | 3.0 m | https://polyhaven.com/a/concrete_floor_worn_001 |
| `fl_mall_c_1k.jpg`, `fl_mall_{c,n,r}_512.jpg` (백화점 바닥, 타일) | Floor Tiles 06 (`floor_tiles_06`) | Rob Tuytel | 3.0 m | https://polyhaven.com/a/floor_tiles_06 |
| `fl_attic_c_1k.jpg`, `fl_attic_{c,n,r}_512.jpg` (다락방 바닥, 어두운 널마루) | Dark Wooden Planks (`dark_wooden_planks`) | Amal Kumar | 2.0 m | https://polyhaven.com/a/dark_wooden_planks |
| `brick_{c,n}_512.jpg` (창고·다락방 벽돌 벽) | Red Brick 03 (`red_brick_03`) | Rob Tuytel | 1.0 m | https://polyhaven.com/a/red_brick_03 |
| `floor_soft_c_512.jpg` (벽 아래 나무 판) | Plank Flooring 02 (`plank_flooring_02`) 색을 고친 것 | Dario Barresi, Dimitrios Savva | 1.98 m | https://polyhaven.com/a/plank_flooring_02 |

## 환경 그림 / Environment — `env.jpg`

| 파일 | Poly Haven asset | Authors | Source |
|---|---|---|---|
| `env.jpg` (1024×512) | Fireplace (`fireplace`) HDRI — tonemapped JPG 를 줄임 | Greg Zaal | https://polyhaven.com/a/fireplace (file: https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/fireplace.jpg) |

## 다른 폴더 / Other folders
- `doll/` 곰인형 모델(OpenGameArt, CC0) → `doll/LICENSE.md`
- `robot/` 태엽 로봇 모델(Quaternius · Don McCurdy, CC0, three.js 예제) → `robot/LICENSE.md`
- 가게 주인은 이 폴더가 아니라 `/duel-app/models/island/soldier.glb`(몸) 와 `/duel-app/models/Mannequin.glb`(동작)을 같이 씀. 둘 다 Quaternius CC0 이고 출처는 `duel-app/models/island/LICENSE.md`.

License: CC0 1.0 Universal — https://creativecommons.org/publicdomain/zero/1.0/legalcode

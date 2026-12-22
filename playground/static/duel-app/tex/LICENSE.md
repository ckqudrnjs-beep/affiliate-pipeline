# 에잇섬 총·병사 겉면 무늬 / Gun & soldier surface textures — CC0 1.0

에잇섬(island.js) 총 재질이 쓰는 실사 무늬 3장 + 병사 옷감 2장. 모두 Poly Haven(https://polyhaven.com) 자료이고 라이선스는 **CC0 1.0**(퍼블릭 도메인, 표기 의무 없음 — 고마움을 담아 적어 둠).
All files below come from Poly Haven and are licensed **CC0 1.0 Universal** (https://creativecommons.org/publicdomain/zero/1.0/). Downloaded 2026-12-21 as 1K JPEG, then resized to 512 px and repacked/re-encoded (channel packing and contrast/saturation normalisation only).

총 모델에는 UV 가 없어 총 안 좌표로 세 방향에서 입힌다(트라이플래너). 가장 낮은 화질 단계는 512 를 256 으로 줄여 올린다.

병사 옷감 2장(`cloth_*_512.jpg`, 2026-12-22 내려받음)은 병사 몸·1인칭 팔에 같은 방식으로 입힌다(island.js `clothFx3p`·`clothFxArms`). 헬멧은 `gun_metal_512.jpg`, 장화·장갑·피부는 `gun_poly_512.jpg` 를 다시 쓴다.

| 파일 | 내용 | Poly Haven asset | Authors | Source |
|---|---|---|---|---|
| `gun_metal_512.jpg` | 빨강·초록 = 울퉁불퉁(normal, OpenGL, 90° 돌림), 파랑 = 거칠기. 금속(몸통·총열·강철) 긁힘 | Green Metal Rust (`green_metal_rust`) — `nor_gl` + `rough` | Rob Tuytel | https://polyhaven.com/a/green_metal_rust (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/green_metal_rust/) |
| `gun_poly_512.jpg` | 빨강·초록 = 울퉁불퉁(normal, OpenGL), 파랑 = 거칠기. 폴리머·고무(손잡이·개머리) 잔 알갱이 | Leather White (`leather_white`) — `nor_gl` + `rough` | Rob Tuytel | https://polyhaven.com/a/leather_white (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leather_white/) |
| `gun_wood_512.jpg` | 색(diffuse, 채도·대비를 낮춤). 나무 개머리·총열 덮개·펌프·손잡이 판 | Dark Wood (`dark_wood`) — `diff` | Dario Barresi, Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/dark_wood (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/dark_wood/) |
| `cloth_weave_512.jpg` | 빨강·초록 = 울퉁불퉁(normal, OpenGL), 파랑 = 거칠기 × 가림(rough × ao, 대비 고름). 군복·멜빵·1인칭 소매 천 직조. 1K 원본에서 512 조각을 잘라 가장자리를 섞어 이어 붙임(줄이지 않아 올이 살아 있음) | Rough Linen (`rough_linen`) — `nor_gl` + `rough` + `ao` | colormass, Rico Cilliers | https://polyhaven.com/a/rough_linen (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_linen/) |
| `cloth_fold_512.jpg` | 빨강·초록 = 울퉁불퉁(normal, OpenGL), 파랑 = 거칠기 × 가림(rough × ao, 대비 고름). 군복·소매 구김·주름과 닳은 결. 잔 올은 흐리게 걸러 부드러운 주름만 남기고(가우시안 3.5px) 대비를 2.6배 키움 | Denim Fabric 02 (`denmin_fabric_02`) — `nor_gl` + `rough` + `ao` | Rob Tuytel | https://polyhaven.com/a/denmin_fabric_02 (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/denmin_fabric_02/) |

License: CC0 1.0 Universal — https://creativecommons.org/publicdomain/zero/1.0/legalcode

## 에잇섬 땅·바위 겉면 무늬 / Ground & rock surface textures — CC0 1.0

에잇섬(island-world.js) 섬 땅(풀·흙·모래·바위)과 큰 바위가 가까이에서 쓰는 실사 무늬 9장. 모두 Poly Haven(https://polyhaven.com) 자료이고 라이선스는 **CC0 1.0**.
All files below come from Poly Haven and are licensed **CC0 1.0 Universal**. Downloaded 2026-12-22 as 1K JPEG, then resized to 512 px and repacked/re-encoded:
`_c` = diffuse converted to a colour-variation ratio (linear colour ÷ wrap-blurred local mean, stored ×0.5 so 0.5 = no change; multiplied onto the island's own vertex colours), `_n` = normal (`nor_gl`, slightly blurred) in R·G + height (`disp`, large-scale flattened) in B.

가까운 땅(보통 PC 약 36m, 폰 약 24m 안)에만 입히고 멀리는 예전 그림 그대로다. 폰·약한 PC 는 `gnd_lite_512.jpg` + `gnd_rock_c_512.jpg` 두 장만 받고, 가장 낮은 화질 단계는 받지 않는다.

| 파일 | 내용 | Poly Haven asset | Authors | Source |
|---|---|---|---|---|
| `gnd_grass_c_512.jpg`, `gnd_grass_n_512.jpg` | 풀밭 바닥(잔풀·마른 잎). 색 비율 / 울퉁불퉁+높이 | Leafy Grass (`leafy_grass`) — `diff` + `nor_gl` + `disp` | Charlotte Baglioni | https://polyhaven.com/a/leafy_grass (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leafy_grass/) |
| `gnd_dirt_c_512.jpg`, `gnd_dirt_n_512.jpg` | 흙길·다져진 흙·비탈 흙(마른 흙덩이·잔돌). 색 비율(대비 0.6배) / 울퉁불퉁+높이 | Brown Mud Dry (`brown_mud_dry`) — `diff` + `nor_gl` + `disp` | Rob Tuytel | https://polyhaven.com/a/brown_mud_dry (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brown_mud_dry/) |
| `gnd_sand_c_512.jpg`, `gnd_sand_n_512.jpg` | 모래밭(밟힌 모래 결). 색 비율 / 울퉁불퉁+높이 | Playground Sand (`playground_sand`) — `diff` + `nor_gl` + `disp` | eye-candy.xyz | https://polyhaven.com/a/playground_sand (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/playground_sand/) |
| `gnd_rock_c_512.jpg`, `gnd_rock_n_512.jpg` | 봉우리·비탈 바위 땅 + 큰 바위(세 방향 투영). 색 비율 / 울퉁불퉁(1.4배)+높이 | Rock Boulder Dry (`rock_boulder_dry`) — `diff` + `nor_gl` + `disp` | Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/rock_boulder_dry (files: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_boulder_dry/) |
| `gnd_lite_512.jpg` | 폰·약한 PC 용 한 장: 빨강 = 풀, 초록 = 흙, 파랑 = 모래의 밝기 변화 비율(위 `_c` 세 장을 흑백으로 묶음) | Leafy Grass + Brown Mud Dry + Playground Sand — `diff` | Charlotte Baglioni; Rob Tuytel; eye-candy.xyz | (위 세 자료와 같음 / same three assets as above) |

License: CC0 1.0 Universal — https://creativecommons.org/publicdomain/zero/1.0/legalcode

## 12/22 추가: 첫 화면 그림(생성형 AI)

| 파일 | 내용 | 만든 방법 |
|---|---|---|
| `menu.jpg`(PC), `menu_m.jpg`(폰·자랑 카드) | 첫 화면 정지 그림: 빗속 병사, 멀리 등대와 밀물 | 우리가 3D(Blender)로 만든 구도 그림을 BK 가 ChatGPT(GPT 이미지)로 다시 그림, 2026-12-22. 크기·선명도만 손봄 |
| `/img/eightsome-key.jpg`, `/img/eightsome-poster.jpg`, `/og/eightsome.jpg` | 게임 페이지 대문 그림: 병사 셋과 밀물(포스터·공유 그림은 우리 글자 로고를 얹음) | 같음 |

실제 인물·부대 표지·상표는 없다. 원본 PNG 는 저장소 밖(프로젝트 파일 5raksil-island/gpt-원본/)에 보관.

## 12/23 추가: 식물 무늬 / Foliage textures — CC0 1.0

에잇섬(island-world.js) 나무·덤불·귤나무·야자가 쓰는 무늬. 모두 Poly Haven(https://polyhaven.com) 자료이고 라이선스는 **CC0 1.0**. 2026-12-22 내려받아(1K·2K JPEG) 우리가 잎을 한 장씩 오려 가지 뭉치로 다시 엮고, 색은 '평균 대비 비율'만 남겨(색은 게임 안 꼭짓점 색이 정함) 한 장에 모았다. 파일 = 왼쪽 큰 그림 + 오른쪽 줄인 그림(멀리서 잎 덮는 넓이가 그대로이게 미리 구움), 위 절반 = 색, 아래 절반 = 뚫림.
All source files come from Poly Haven (CC0 1.0 Universal). Leaves were cut out, re-composed into branch clusters, normalised to a colour ratio and packed with pre-baked, alpha-coverage-preserving mip levels (top half = colour, bottom half = alpha).

| 파일 | 쓰는 곳 | Poly Haven asset | Authors |
|---|---|---|---|
| `leaf_1024.webp`(PC), `leaf_512.webp`(폰·약한 기기) | 넓은잎 나무·귤나무 잎, 속심 잎 바닥 | Island Tree 01 (`island_tree_01`) — leaves diff + alpha, https://polyhaven.com/a/island_tree_01 | Rob Tuytel, Rico Cilliers |
| (같은 파일) | 둥근 잎 | Searsia Lucida (`searsia_lucida`) — diff + alpha, https://polyhaven.com/a/searsia_lucida | James Ray Cock, Jenelle van Heerden |
| (같은 파일) | 덤불 손바닥 잎 | Pachira Aquatica 01 (`pachira_aquatica_01`) — leaves diff + alpha, https://polyhaven.com/a/pachira_aquatica_01 | Rob Tuytel, Rico Cilliers |
| (같은 파일) | 덤불 길쭉한 큰 잎 | Anthurium Botany 01 (`anthurium_botany_01`) — diff + alpha, https://polyhaven.com/a/anthurium_botany_01 | Rob Tuytel, Rico Cilliers |
| (같은 파일) | 덤불 깃꼴 잎 | Jacaranda Tree (`jacaranda_tree`) — leaves diff + alpha, https://polyhaven.com/a/jacaranda_tree | Rob Tuytel, Rico Cilliers |
| (같은 파일) | 나무껍질 | Bark Willow (`bark_willow`) — diff, https://polyhaven.com/a/bark_willow | Dario Barresi, Dimitrios Savva |
| `palm_1024.webp`(PC), `palm_512.webp`(폰·약한 기기) | 야자 줄기 | Palm Tree Bark (`palm_tree_bark`) — diff, https://polyhaven.com/a/palm_tree_bark | Dimitrios Savva, Rico Cilliers |
| (같은 파일) | 야자 깃꼴 잎 | 우리가 코드로 그림(사진 아님) | 5락실 |

License: CC0 1.0 Universal — https://creativecommons.org/publicdomain/zero/1.0/legalcode

## tex/veh — 탈것·마을 차 겉면 (2026-12-23)

| 파일 | 쓰는 곳 | 출처 |
|---|---|---|
| `veh/{jeep,moto,truck}_c_{1024,512}.webp` | 색(그늘·먼지·흙·벗겨짐 포함). truck 의 알파 = 칠 몫(차마다 다른 색을 곱하는 자리) | 우리 코드로 구움(`tools/isle_veh_*.py`). 외부 사진·무늬 없음 |
| `veh/{jeep,moto,truck}_n_{1024,512}.jpg` | 빨강 = 법선 x, 초록 = 거칠기, 파랑 = 법선 y | 위와 같음 |

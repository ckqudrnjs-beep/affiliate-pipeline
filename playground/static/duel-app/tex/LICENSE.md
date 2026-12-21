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

# Third-party material / 외부 자료

The repository [LICENSE](LICENSE) (all rights reserved) covers only the owner's own work.
The files below were made by other people and keep their **own** licences. Nothing in
LICENSE changes or restricts those licences.

저장소 [LICENSE](LICENSE)(모든 권리 보유)는 소유자가 직접 만든 부분에만 적용됩니다.
아래 자료는 다른 사람이 만든 것으로 **각자의 라이선스**를 그대로 따릅니다.

새 외부 자료를 넣으면 이 표와 그 파일 옆 출처 파일을 함께 고친다(라이선스 원문이 표기를
요구하면 원문도 이 파일이나 옆 파일에 넣는다).

## Code / 코드

| What | Where | Licence |
|---|---|---|
| three.js r160 (+ addons GLTFLoader, DRACOLoader, BufferGeometryUtils, SkeletonUtils) | `playground/static/duel-app/vendor/three.module.js`, `playground/static/duel-app/vendor/jsm/` | MIT (text below) |
| three.js 0.170 (dev tool only, npm) | `playground/src3d/package.json` | MIT (text below) |
| three.js r160 addon `RGBELoader` | `playground/static/binggeul-app/vendor/RGBELoader.js` | MIT (text below) |
| Rapier 0.21.0 (`@dimforge/rapier3d-compat`, Dimforge EURL) — `rapier.js` is the package's `rapier.mjs` with the inlined base64 wasm replaced by a load of `rapier_wasm3d_bg.wasm` | `playground/static/jaengban-app/vendor/` | Apache-2.0 (`LICENSE-RAPIER.txt` in that folder) |
| PeerJS 1.5.x | `playground/static/duel-app/vendor/peerjs.min.js` | MIT (text below) |
| esbuild (dev tool only, npm) | `playground/src3d/package.json` | MIT |
| Agent skills | `.claude/skills/*/` | see the `LICENSE` file in each folder |
| anthropics/skills `frontend-design` @c82f95b (Anthropic), copied unchanged | `.claude/skills/frontend-design/` | Apache-2.0 (`LICENSE.txt` in that folder) |
| Claude Code Game Studios v1.3.0 (Donchitos) — ideas and structure adapted and rewritten in Korean, no files copied whole | `.claude/agents/game-qa.md`, `.claude/agents/game-balance.md`, `tools/game_qa.js`, `docs/game-templates/` | MIT (text below) |
| im-not-ai / Humanize KR (epoko77-ai) and k-skill korean-humanizer (NomaDamas) — Korean AI-tell categories; a short phrase list picked and rewritten, no files copied | `src/pipeline/articles.py` (`AI_TELLS`), `docs/ARTICLES_AUTO.md` | MIT (text below) |

## Fonts / 글꼴 (SIL Open Font License 1.1)

| Font | Where | Licence file |
|---|---|---|
| Galmuri11 (Lee Minseo) | `playground/static/equity-app/fonts/` | `OFL-Galmuri.md` |
| Galmuri11 (Lee Minseo), subset | `playground/shelf/teotbat/teotbat-galmuri11.woff2` | `OFL-Galmuri.md` |
| Jua (Woowahan Brothers), subset | `playground/static/fonts/sky-jua.woff2` | `OFL-Jua.txt` |
| Do Hyeon, Yeon Sung (Woowahan Brothers), subsets | `playground/static/fonts/dollshop-*.woff2`, `jaengban-pen.woff2` | `OFL-dollshop.txt`, `OFL-jaengban.txt`, SIL OFL 1.1 |
| Pretendard Variable 1.3.9 (Kil Hyung-jin), dynamic subset | `playground/static/fonts/pretendard/` | `OFL-Pretendard.txt`, SIL OFL 1.1 |
| Jua, Black Han Sans, Gowun Batang (Google Fonts) | `config/fonts/` | SIL OFL 1.1, https://openfontlicense.org |

## 3D models / 3D 모델 (CC0 1.0)

| What | Where | Credits |
|---|---|---|
| KayKit packs (Kay Lousberg) | `playground/src3d/chars/` | `LICENSE-KayKit*.txt` |
| Quaternius: Universal Animation Library (`Mannequin.glb`), Ultimate Gun Pack (`guns.glb`), Universal Base Characters + Modular Character Outfits (`island/soldier.glb`) | `playground/static/duel-app/models/` | `models/island/LICENSE.md` |

## Textures / 겉면 무늬 (CC0 1.0)

| What | Where | Credits |
|---|---|---|
| Poly Haven textures (11 sets: plaster, brick, concrete, painted planks, corrugated iron, roof tiles, asphalt, pavers, cobblestone, metal shutter, weathered planks), resized JPEG + HDRI `small_harbor_01` (Greg Zaal, tonemapped JPG resized to 1024×512, https://polyhaven.com/a/small_harbor_01) | `playground/static/duel-app/tex/town/` | `tex/town/LICENSE.md` |
| Poly Haven gun surface textures (3: Green Metal Rust — Rob Tuytel; Leather White — Rob Tuytel; Dark Wood — Dario Barresi, Dimitrios Savva, Rico Cilliers), resized to 512 px and channel-packed JPEG (`gun_metal_512.jpg`, `gun_poly_512.jpg`, `gun_wood_512.jpg`) | `playground/static/duel-app/tex/` | `tex/LICENSE.md` |
| Poly Haven soldier cloth textures (2: Rough Linen — colormass, Rico Cilliers; Denim Fabric 02 — Rob Tuytel), cropped/resized to 512 px and channel-packed JPEG (`cloth_weave_512.jpg`, `cloth_fold_512.jpg`) | `playground/static/duel-app/tex/` | `tex/LICENSE.md` |
| Poly Haven ground & rock surface textures (4 sets: Leafy Grass — Charlotte Baglioni; Brown Mud Dry — Rob Tuytel; Playground Sand — eye-candy.xyz; Rock Boulder Dry — Dimitrios Savva, Rico Cilliers), resized to 512 px, colour-ratio and normal+height packed JPEG (`gnd_{grass,dirt,sand,rock}_{c,n}_512.jpg`, `gnd_lite_512.jpg`) | `playground/static/duel-app/tex/` | `tex/LICENSE.md` |
| Poly Haven furniture models (7: Painted Wooden Cabinet 02, Painted Wooden Nightstand, Painted Wooden Table, Painted Wooden Shelves — Kirill Sannikov; Painted Wooden Chair 01 — Kuutti Siitonen; Shelf 01 — Gabriel Radić; Wooden Table 01 — Ethan Place), geometry-only glb + resized diffuse atlas JPEG | `playground/static/duel-app/models/town/` | `models/town/LICENSE.md` |
| Poly Haven street prop models (2: Painted Wooden Stool — Kirill Sannikov; Rollershutter Door — MP), geometry-only glb (`street.glb`) + resized diffuse atlas JPEG (`street_atlas*.jpg`) | `playground/static/duel-app/models/town/` | `models/town/LICENSE.md` |
| Poly Haven market surface textures and sky for 쟁반 드리프트 (plaster, brick, tile, concrete, corrugated metal, wood, fabric, pavers, sky and others; full list with authors in the licence file), repacked and resized WebP/JPEG | `playground/static/jaengban-app/tex/` | `tex/LICENSE.md` |
| Poly Haven toy-shop models for 얼음! 인형가게 (16: Wooden Display Shelves 01, Wooden Crate 01, Modern Ceiling Lamp 01 — James Ray Cock; Shelf 01 — Gabriel Radić; Painted Wooden Shelves — Kirill Sannikov; Drawer Cabinet, Sungka Board — Ulan Cabanilla; Wooden Table 01 — Ethan Place; Rubber Duck Toy — Plat251; Cardboard Box 01 — Rahul Chaudhary; Vintage Flashlight — Omar M. El-Safy; Wicker Basket 01 — Kuutti Siitonen; Carved Wooden Elephant — Greg Zaal; Baseball 01 — Rico Cilliers; Wall Clock — PierreB3D; Ukulele 01 — Joseph Burgan), geometry-only glb (`shop.glb`, some decimated) + resized diffuse/normal atlas JPEG (`shop_atlas*.jpg`) | `playground/static/dollshop-app/assets/` | `assets/LICENSE.md` |
| Poly Haven surface textures for 얼음! 인형가게 (10: Plank Flooring 02 — Dario Barresi, Dimitrios Savva; Beige Wall 001 — Dimitrios Savva, Rico Cilliers; Curly Teddy Natural, Knitted Fleece — colormass, Rico Cilliers; Denim Fabric — Rob Tuytel; Herringbone Parquet — Sergej Majboroda, Jenelle van Heerden; Concrete Floor Worn 001 — Dimitrios Savva, Rico Cilliers; Floor Tiles 06, Red Brick 03 — Rob Tuytel; Dark Wooden Planks — Amal Kumar), resized to 512 px (floor colour also 1024 px) JPEG colour/normal/roughness + HDRI `fireplace` (Greg Zaal, tonemapped JPG resized to 1024×512, https://polyhaven.com/a/fireplace) | `playground/static/dollshop-app/assets/tex/`, `assets/env.jpg` | `assets/LICENSE.md` |
| "toy bear lowpoly" by NephthysGameDev (https://opengameart.org/content/toy-bear-lowpoly) for 얼음! 인형가게 hero — converted Collada → glb, split into head/body/arm/leg nodes, legs re-posed to standing, fur palette recoloured tan | `playground/static/dollshop-app/assets/doll/bear.glb` | CC0 1.0 — `assets/doll/LICENSE.md` |
| RobotExpressive by Tomás Laulhé (Quaternius), modifications by Don McCurdy (from the three.js r160 examples) for the 얼음! 인형가게 wind-up robot, file unchanged; colours and the wind-up key are added in code | `playground/static/dollshop-app/assets/robot/robot.glb` | CC0 1.0 — `assets/robot/LICENSE.md` |
| Poly Haven textures and sky for 빙글 탑 (6 sets: Yellow Stone Wall — Sơn Nguyễn; Cobblestone Floor 08 — Rob Tuytel; Oak Veneer 01 — Jenelle van Heerden; Wood Table — Dimitrios Savva; Farm Soil — Amal Kumar; Curly Teddy Natural — colormass, Rico Cilliers; HDRI Lythwood Room — Greg Zaal), recoloured and resized to 1k / 512 px JPEG, HDR resized to 512×256 | `playground/static/binggeul-app/tex/` | `playground/static/binggeul-app/CREDITS.txt` |

## Music and sound / 음악·소리 (CC0 1.0)

| What | Where | Credits |
|---|---|---|
| 끊어진 하늘 music, sound effects, ambience (OpenGameArt.org) | `playground/static/img/skymus/` | `CREDITS.txt` |
| 에잇섬 music: "War on Water" menu by yd, "Determined Pursuit (Epic Orchestra Loop)" by Emma_MA (OpenGameArt.org) | `playground/static/duel-app/music/` | `CREDITS.md` |
| 빙글 탑 sound effects (rubberduck, bonebrah, artisticdude, fvcalderan) and music ("Cozy Puzzle" In-Game 1, In-Game 2, Jingle Result by MintoDog), all from OpenGameArt.org, cut, mixed and re-encoded | `playground/static/binggeul-app/snd/` | `playground/static/binggeul-app/CREDITS.txt` |

## Photos / 사진

| What | Where | Credits |
|---|---|---|
| Pexels photos (Pexels License) | `static/photos/` | `CREDITS.md` |

## Our own work made with paid tools / 유료 도구로 만든 우리 자료

Art and 3D models generated with paid plans of AI tools (e.g. Higgsfield, Meshy) and music made
with Suno for our videos are **not** third-party open licences: they belong to the owner under each
tool's terms and are covered by [LICENSE](LICENSE).

---

## MIT License — three.js

```
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## MIT License — PeerJS

```
Copyright (c) 2015 Michelle Bu and Eric Zhang, http://peerjs.com

(The MIT License)

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## MIT License — Claude Code Game Studios

Source: https://github.com/Donchitos/Claude-Code-Game-Studios

MIT License

Copyright (c) 2026 Donchitos

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## MIT License — im-not-ai (Humanize KR)

Source: https://github.com/epoko77-ai/im-not-ai

MIT License

Copyright (c) 2026 epoko77-ai

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## MIT License — k-skill (korean-humanizer)

Source: https://github.com/NomaDamas/k-skill

MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

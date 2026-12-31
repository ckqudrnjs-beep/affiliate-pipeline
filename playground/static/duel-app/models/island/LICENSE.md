# models/island — 출처와 라이선스

## soldier-m.glb (에잇섬 기본 캐릭터, 2026-12-13~)

우리(5락실)가 Meshy 로 만든 모델이다(유료 구독으로 생성, 원본 `/mnt/project-files/5raksil-island/meshy-원본/병사-리깅-1213.glb`, 기준 그림 `meshy-기준/병사-A자세.png`). 실제 나라·부대 표지 없음. 웹용으로 줄인 방법: gltf-transform 으로 노멀·탄젠트·노멀 그림·거칠기 그림·동작 2개를 빼고(평면 음영이라 노멀 없이 three.js 가 면 음영으로 그림), 같은 점 합치기 → meshoptimizer 단순화 50%(16.8k→8.4k 삼각형) → 색 그림 1024 JPEG → 양자화(KHR_mesh_quantization, 디코더 필요 없음). 예전 Quaternius 병사(아래 soldier.glb)는 `?char=old` 와 불러오기 실패 때 씀.

2026-12-22: 색 그림만 다시 칠함. 이 모델을 앞·뒤·왼쪽·오른쪽·얼굴 다섯 장으로 찍은 그림을 BK 가 ChatGPT(GPT 이미지)로 다시 그리고(천 결·주름·때·가죽), `tools/isle_soldier_bake.js` 로 모델 색 그림에 되돌려 구움. 네 방향의 색은 앞모습에 맞추고 판 안 밝기가 예전 병사와 비슷하도록 군복 1.24배·살 1.14배로 올림. 메시·뼈·움직임은 그대로.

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

## jeep · moto · truck (.glb = PC, _lite.glb = 폰·약한 기기) — 에잇섬 탈것, 2026-12-23~

- 만든 사람: 5락실. 모양·무늬 모두 **우리 코드로 지은 것**이다(외부 모델·사진 없음, 비용 0). 만드는 스크립트: `tools/isle_veh_lib.py`(공통) + `isle_veh_jeep.py` · `isle_veh_moto.py` · `isle_veh_truck.py`(마을 1톤 트럭 + 승합차).
- 방법: Blender 파이썬 모듈(bpy, GPL 도구. 결과물에는 도구 라이선스가 걸리지 않음)로 낮은 삼각형 모양을 만들고, 철판 틈·볼트·바느질·계기판 같은 잔 부품이 붙은 자세한 모양에서 색·법선·거칠기를 구움(`tex/veh/*`). 좌표는 양자화(KHR_mesh_quantization).
- 다시 만들기: `pip install bpy numpy pillow` → `python tools/isle_veh_jeep.py 1 2048 <폴더>`(PC) / `0 1024`(폰) → `python tools/isle_veh_pack.py <폴더>/jeep1.npz playground/static/duel-app/tex/veh/jeep 1024`(폰은 `jeep0.npz … 512`) → `<폴더>/jeep1.glb` 를 `jeep.glb`, `jeep0.glb` 를 `jeep_lite.glb` 로 복사 → `island-veh.js` 의 `VER` 올림.
- 바퀴 자리·반지름·운전대·핸들·의자 자리와 바깥 크기는 예전 모델과 같게 맞춤(`island-sim.js` 충돌·탑승 자리 그대로).
- 실제 나라·부대 표지·상표·읽히는 글자 없음(번호판 자리는 빈 판).
- 2026-12-13~12-22 에 쓰던 Meshy 지프·오토바이 파일은 뺐다(git 기록에 있음).

## props.glb · props_c_2048.webp(PC) · props_c_1024.webp(폰) · props_n_1024.webp(PC 법선·거칠기) — 에잇섬 배경 소품, 2026-12-24

- 만든 사람: 5락실. 엎어 둔 배·부두 배·뭍에 올린 배·통발·소금 더미·마대·그물·부표·생선 틀·널 더미·전선 드럼·갓등·태양광 판·우물. 모양은 모두 **우리 코드로 지은 것**(외부 모델 없음, 비용 0).
- 색에 쓴 사진 무늬는 이미 저장소에 있는 Poly Haven CC0(`tex/town/*`, `tex/gnd_rock*`)와 우리 나뭇결(`tex/gun_wood_512.jpg`)뿐. 글자·상표 없음.
- 다시 만들기: `python tools/isle_props/build.py <폴더> 2048`(모양 + 그늘 굽기, 약 2분 반) → `python tools/isle_props/paint.py <폴더> <폴더>/out`(색만 고칠 때는 이것만, 약 10초) → `<폴더>/props.glb` 와 `out/props_*.webp` 를 여기로 복사. 미리 보기 `python tools/isle_props/preview.py <폴더> <그림.jpg> [이름,…] [lite]`.

## char-fisher.glb · char-mechanic.glb (2027-01-01)
우리(5락실)가 Meshy 로 만든 모델이다(유료 구독으로 생성). 원본 `/mnt/project-files/5raksil-island/meshy-원본/어부-리깅-1231-2차.glb`·`정비공-리깅-1231.glb`, 기준 그림 `meshy-기준/새캐릭터-*-A자세.png`. 실제 사람·상표·부대 표지 없음. 줄인 방법 = `tools/isle_char_build.mjs`.

# 3D 모델 검토기 (블렌더 대신)

BK 12/8 "블렌더 대신 니가 만들어서 검토할 수 있는 프로그램". 끊어진 하늘에 넣을 3D 모델(Meshy·Higgsfield GLB)을
**게임과 같은 카메라·조명·테두리·화면 크기**로 보고, 그림을 자동으로 뽑아 비교한다. Claude는 헤드리스로, BK는 브라우저로 쓴다.

## 무엇이 게임과 같은가
- 카메라: 정사영, 위에서 30°, 8방향(0=오른쪽, 2=앞, 6=뒤) — `sky/render.html`(스프라이트 굽기)과 같은 식.
- 조명: 하늘빛+풀빛 반구광, 왼쪽 위 햇빛, 뒤쪽 하늘색 테두리빛, ACES 1.05. 게임 재질(가장자리 빛·물들이기)과 짙은 갈색 테두리.
- 크기: 화면 px(1칸) = 90.5 × 주인공 배율(PC .82 · 휴대폰 .78) × 화면 배율 lay.Z × 카메라(보통 .95 · 가까이 1.15 · 멀리 .82).
  PC 1280×720 보통이면 1칸 = 105.8px, 휴대폰 844×390이면 74.7px. 주인공 키는 `defs.js`의 height(보통 1칸).
- 값의 출처는 `look.js` 맨 위에 적어 두었다. 게임 쪽(render.html, 4zf-zoom.js CAMZ, R33W.hero)을 바꾸면 `look.js`도 같이 바꾼다.

## 다른 점(알고 쓸 것)
- 게임은 2배로 구운 스프라이트를 줄여 그린다. 검토기는 화면 크기로 바로 그린다 → 가장자리 선명함은 조금 다르다.
- render.html이 코드로 붙이는 무기(창·방패·지팡이)와 모델별 재질 값(mmat)은 안 붙는다. 모델 자체를 보는 도구다.
- 적·소품은 게임에서 칸에 맞춰 크기를 정하므로 검토기 크기는 대략이다(그림 위에 경고가 뜬다). 조정의 `h`(키, 칸)로 맞춘다.

## 쓰는 법 (playground/src3d 에서, 처음 한 번 `npm install`)
```
node review/review.mjs serve                     # 브라우저: http://localhost:8790/review/  (슬라이더로 조정 → '조정 저장')
node review/review.mjs shot  <모델…> --out a.png # 게임 크기 그림. 여러 모델이면 나란히(비교)
node review/review.mjs sheet <모델> --out a.png  # 8방향 × 모든 동작
node review/review.mjs info  <모델…>             # 면·점·재질·뼈·그림 크기·파일 크기·동작 목록(JSON)
```
- 모델 = `.glb` 파일이나 폴더. 폴더면 몸(rig.glb → model.glb → *animate.glb → *rigged.glb → texture.glb 순)에
  나머지 glb의 동작을 붙인다(파일 이름 = 동작 이름, Meshy 폴더 모양). 뼈 이름이 안 맞는 동작은 빼고 경고한다.
- 동작은 제자리로(엉덩이 앞뒤 이동 지움, render.html과 같게). `inplace=0` 주소값으로 끈다.
- 선택: `--dir 0~7|all|2,6` `--anim 이름|all|-` `--t .3,.7` `--size pc|phone` `--cam mid|near|far` `--zoom 2`
  `--label 이름`(모델마다) `--adj 파일|none`(모델마다) `--noadj` `--bg game|grey|none` `--mat raw`(원래 재질) `--cols n` `--hd` `--free`
- **전후 비교**: 같은 모델 두 번 + `--adj none --adj review/adjust/<이름>.json --label 전 --label 후`.
  새 모델과 옛 모델이면 두 경로를 그냥 나란히 준다.

## 조정 저장
`review/adjust/<모델이름>.json` (모델이름 = 폴더 이름, 파일이면 파일 이름). 값: `scale`(배), `yaw`(도), `y`(칸), `h`(키, 칸),
`tint`(물들일 색), `bright`, `sat`, `rimK`(가장자리 빛), `outline`(테두리 굵기, 0=없음). 있으면 자동으로 읽는다.
게임에 옮길 때는 `sky/defs.js`의 해당 모델 값(mmat sat/dark, myaw, mfitH 등)으로 손으로 옮긴다.

## 경고 기준
- 면 6만 넘음(게임용은 3만 안팎), 그림 2048 넘음, 뼈 이름 안 맞는 동작, 적·소품 크기 대략.

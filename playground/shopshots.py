"""5락실 상점 그림 (2026-12-27): 꾸미기 카드에 이모지 대신 '사면 이렇게 보여요' 하는 실제 게임 그림을 보여 준다.

build.py 의 DESIGNS·THEMES·GAME_ITEMS·TRAILS 에 있는 꾸미기마다 실제 게임을 띄워 그 꾸미기를 켠 모습을 찍고
  static/img/shop/<게임>-<종류>-<id>.webp       (288x216, 한 장 5~15KB: 상점 카드)
  static/img/shop/big/<게임>-<종류>-<id>.webp   (560x420, 한 장 10~50KB: 눌렀을 때 뜨는 사는 창. 기본 모습은 없음)
  static/img/shop/<게임>-<종류>-base-<계절>.webp (계절마다 저절로 바뀌는 기본 모습: build.py SEASON_KINDS, 규칙 docs/SHOP_CALENDAR.md 6장)
로 저장한다. 종류: d=스킨, h=배경 테마, r=꼬리 효과(게임 자리는 all), 나머지는 GAME_ITEMS 의 k. id 'base' = 기본 모습.
파일이 있는 꾸미기만 상점에 그림이 나오고, 없으면 예전처럼 이모지가 보인다(build.py shop_pic).

사용(저장소 루트에서):
  python playground/shopshots.py --check             # 그림이 없는 꾸미기만 출력(바꾸지 않음)
  python playground/shopshots.py                     # 그림이 없는 것만 찍기 (새 꾸미기를 넣은 뒤)
  python playground/shopshots.py tongtong stop-fx    # 게임 또는 게임-종류(또는 게임-종류-id)를 지정해 다시 찍기 (모습을 고친 뒤)
  python playground/shopshots.py --all               # 전부 다시 찍기(약 1분 30초)
새 게임이나 새 종류를 넣으면 scripts/shop_shots.js 에 찍는 방법(조리법)을 하나 더한다.
필요: Pillow, Node + playwright(크로미움)
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
SIZE, BIG = (288, 216), (560, 420)
# 계절 옷을 입은 기본 모습에서 볼거리가 있는 자리(다른 꾸미기는 season.json 의 shot)
SSN_SHOT = {("starcandy", "h", "spring"): [30], ("starcandy", "h", "summer"): [20], ("starcandy", "h", "autumn"): [20], ("starcandy", "h", "winter"): [30],
            **{("survivor", "h", s): [60, -30, 120, 96] for s in ("spring", "summer", "autumn", "winter")}}  # 생존자는 소품과 더미가 함께 잡히는 자리


def jobs() -> list[dict]:
    """상점에 나오는 모든 꾸미기 + 종류마다 기본 모습 하나"""
    import build

    rows = [(d["g"], "d", d["id"]) for d in build.DESIGNS]
    rows += [(d["g"], "h", d["id"]) for d in build.THEMES]
    rows += [(d["g"], d["k"], d["id"]) for d in build.GAME_ITEMS]
    rows += [("all", "r", d["id"]) for d in build.TRAILS]
    rows += [(g, k, "base") for g, k in dict.fromkeys((g, k) for g, k, _ in rows)]
    season = json.loads((HERE / "season.json").read_text(encoding="utf-8"))
    more = {(d["g"], d["k"], d["id"]): {q: d[q] for q in ("shot", "from") if q in d} for d in season}  # 찍는 자리·때
    look = [{"g": g, "k": k, "id": "base", "ssn": s, **({"shot": SSN_SHOT[g, k, s]} if (g, k, s) in SSN_SHOT else {})} for g, ks in build.SEASON_KINDS.items() for k in ks for s, _ in build.SEASONS]
    return [{"g": g, "k": k, "id": i, **more.get((g, k, i), {})} for g, k, i in rows] + look


def pic(j: dict) -> pathlib.Path:
    import build

    return build.shop_pic(j["g"], j["k"], j["id"] + (f"-{j['ssn']}" if j.get("ssn") else ""))


def name(j: dict) -> str:
    return pic(j).stem


def pick(all_jobs: list[dict], want: list[str]) -> list[dict]:
    def hit(j):
        n = name(j)
        return any(n == w or n.startswith(w + "-") for w in want)
    return [j for j in all_jobs if hit(j)]


def save(src: pathlib.Path, dst: pathlib.Path) -> None:
    from PIL import Image, ImageDraw, ImageFilter

    im = Image.open(src).convert("RGB")
    two = src.with_name(src.stem + "@2.png")
    if two.exists():  # 반응속도 신호처럼 두 모습이 있는 것: 왼쪽 위 = 첫째, 오른쪽 아래 = 둘째
        b, (w, h) = Image.open(two).convert("RGB").resize(im.size), im.size
        a, c = (w * 0.64, 0), (w * 0.36, h)  # 나누는 선의 위·아래 끝
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).polygon([a, (w, 0), (w, h), c], fill=255)
        im.paste(b, (0, 0), m)
        ImageDraw.Draw(im).line([a, c], fill="#ffffff", width=max(3, w // 90))
    for size, out, q in [(SIZE, dst, 80)] + ([] if "-base" in dst.stem else [(BIG, big(dst), 82)]):
        out.parent.mkdir(parents=True, exist_ok=True)
        im.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.6, 60, 2)).save(out, "WEBP", quality=q, method=6)


def big(p: pathlib.Path) -> pathlib.Path:
    return p.parent / "big" / p.name


def missing(j: dict) -> bool:
    p = pic(j)
    return not p.exists() or (j["id"] != "base" and not big(p).exists())


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="5락실 상점 그림 찍기")
    ap.add_argument("want", nargs="*", help="게임, 게임-종류, 게임-종류-id")
    ap.add_argument("--all", action="store_true", help="전부 다시 찍기")
    ap.add_argument("--check", action="store_true", help="그림이 없는 꾸미기만 출력")
    ap.add_argument("--base", help="이미 띄운 사이트 주소(없으면 임시로 빌드해서 띄움)")
    a = ap.parse_args(argv)

    every = jobs()
    todo = pick(every, a.want) if a.want else every if a.all else [j for j in every if missing(j)]
    if a.check:
        print(" ".join(map(name, todo)) if todo else "모든 꾸미기에 그림이 있어요")
        return 0
    if not todo:
        print("찍을 것이 없어요" if a.want else "모든 꾸미기에 그림이 있어요")
        return 2 if a.want else 0

    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        srv, base = None, a.base
        if not base:
            from posters import serve

            env = dict(os.environ, PG_NO_STATS="1", PG_SHOW_DOWN="1")
            subprocess.run([sys.executable, str(HERE / "build.py"), str(tmp / "site")], cwd=HERE, env=env, check=True, stdout=subprocess.DEVNULL)
            srv, base = serve(tmp / "site")
        (tmp / "jobs.json").write_text(json.dumps(todo), encoding="utf-8")
        r = subprocess.run(["node", str(ROOT / "scripts" / "shop_shots.js"), base, str(tmp / "shots"), str(tmp / "jobs.json")], cwd=ROOT)
        if srv:
            srv.shutdown()
        miss = []
        for j in todo:
            png = tmp / "shots" / f"{name(j)}.png"
            if png.exists():
                save(png, pic(j))
            else:
                miss.append(name(j))
    print(f"상점 그림 {len(todo) - len(miss)}장" + (f" · 못 찍은 것: {' '.join(miss)}" if miss else ""))
    return 1 if miss or r.returncode else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

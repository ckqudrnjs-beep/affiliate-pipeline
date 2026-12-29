"""static/img/cards/*.png → 960x540 JPEG (가운데를 채워 자름). game_cards.js 다음에 실행."""
import pathlib
from PIL import Image

D = pathlib.Path(__file__).resolve().parent.parent / "playground" / "static" / "img" / "cards"
for f in sorted(D.glob("*.png")):
    im = Image.open(f).convert("RGB")
    W, H = 960, 540
    k = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    if f.stem.endswith(".b"):  # 아래쪽을 남긴다(병에 쌓이는 게임 등)
        y = im.height - H
    out = f.with_name(f.stem.removesuffix(".b") + ".jpg")
    im.crop((x, y, x + W, y + H)).save(out, quality=80, optimize=True, progressive=True)
    f.unlink()
    print("저장", out.name)

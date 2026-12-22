"""에잇섬 병사 3단계: 군복 무늬 자리표를 색 그림의 투명도 칸에 넣는다(12/23).

꾸미기 군복은 '초록이면 옷' 규칙으로 무늬를 입혔는데, 다시 칠한 병사는 초록이 옅어 바지에 무늬가 거의 안 보였다.
그래서 예전(코드로 칠한) 병사 그림에서 옷 자리를 뽑아 새 그림의 알파에 넣고(128=옷 아님, 255=옷, 3단) WebP 로 저장한다.
island.js 의 uSkMsk 가 이 값을 읽고 화면 투명도는 원래대로 되돌린다.
쓰는 법: python3 tools/isle_soldier_mask.py <예전.glb> <isle_soldier_bake 로 만든 새.glb> <저장할.glb>   (numpy, Pillow 필요)"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter


def load(p):
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + n])
    return j, b[20 + n + 8:]


def picture(j, b):
    v = j["bufferViews"][j["images"][0]["bufferView"]]
    o = v.get("byteOffset", 0)
    return Image.open(io.BytesIO(b[o:o + v["byteLength"]])).convert("RGB")


def lin(a):
    x = a / 255.0
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mask(old, new):
    c = lin(np.asarray(old.filter(ImageFilter.MedianFilter(5))).astype(float))
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    cloth = step(0, 0.012, g - r * 0.92) * step(0, 0.012, g - b * 1.15) * (g >= 0.004)
    n = lin(np.asarray(new).astype(float))
    skin = step(1.35, 1.7, n[..., 0] / np.maximum(n[..., 1], 1e-3)) * step(0.12, 0.2, n[..., 0])   # 새 그림에서 살색이 된 곳은 뺌
    m = Image.fromarray((cloth * (1 - skin) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
    a = np.asarray(m).astype(float) / 255
    return Image.fromarray((128 + np.round(a * 3) / 3 * 127).round().astype("uint8"))


def main(old, new, out):
    jo, bo = load(old)
    j, b = load(new)
    if j["images"][0]["mimeType"] != "image/jpeg":
        raise SystemExit("새 glb 에 이미 자리표가 들어 있어요")
    im = picture(j, b)
    im.putalpha(mask(picture(jo, bo).resize(im.size), im))
    f = io.BytesIO()
    im.save(f, "WEBP", quality=88, method=6, exact=True)
    at, buf = j["images"][0]["bufferView"], b""
    for i, v in enumerate(j["bufferViews"]):
        o = v.get("byteOffset", 0)
        d = f.getvalue() if i == at else b[o:o + v["byteLength"]]
        buf += b"\0" * (-len(buf) % 4)
        v["byteOffset"], v["byteLength"] = len(buf), len(d)
        buf += d
    buf += b"\0" * (-len(buf) % 4)
    j["buffers"][0]["byteLength"] = len(buf)
    j["images"][0]["mimeType"] = "image/webp"
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    with open(out, "wb") as h:
        h.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(buf)))
        h.write(struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(buf), b"BIN\0") + buf)


if __name__ == "__main__":
    main(*sys.argv[1:4])

#!/usr/bin/env python3
"""ソコゾラ（地底の 結晶の 町）の 地面の 絵を 作る（public/sprites/field/tex_crystalcave.png・tex_crystalrock.png）。
ふつうの 洞窟の 地面（tex_cave.png）と 岩（tex_rock.png）を あお むらさきに 色を かえ、
小さな 結晶の かけら（あおみどり・うすむらさき）を ちらす。乱数の 種は 固定（何度 作っても 同じ 絵）。
タイルは つなぎめが 出ないよう、かけらは 端で 折り返して 置く。
使い方: python3 tools/pixelize/crystal_tex.py
"""
import pathlib
import random

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field"


def recolor(src: str, dst: str, tint: tuple[float, float, float], lift: tuple[int, int, int], seed: int, shards: int) -> None:
    im = Image.open(ROOT / src).convert("RGBA")
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            lum = (r * 0.3 + g * 0.55 + b * 0.15)
            px[x, y] = (min(255, int(lum * tint[0]) + lift[0]), min(255, int(lum * tint[1]) + lift[1]), min(255, int(lum * tint[2]) + lift[2]), a)
    rng = random.Random(seed)
    cols = [((120, 230, 230), (40, 120, 140)), ((200, 170, 255), (90, 60, 150)), ((170, 220, 255), (60, 90, 160))]
    for _ in range(shards):
        cx, cy = rng.randrange(w), rng.randrange(h)
        hi, lo = cols[rng.randrange(len(cols))]
        hgt = rng.choice([2, 3, 3, 4])
        # ちいさな とがった 結晶（下を 暗く、上を 明るく）
        for dy in range(hgt):
            for dx in range(-(1 if dy == hgt - 1 else 0), 1 + (1 if dy == hgt - 1 else 0)):
                c = hi if dy < hgt - 1 else lo
                px[(cx + dx) % w, (cy + dy) % h] = (*c, 255)
        if rng.random() < 0.3:
            px[cx % w, (cy - 1) % h] = (240, 255, 255, 255)
    im.save(ROOT / dst)


recolor("tex_cave.png", "tex_crystalcave.png", (0.64, 0.66, 0.8), (14, 14, 22), 7, 46)
recolor("tex_rock.png", "tex_crystalrock.png", (0.56, 0.58, 0.74), (10, 10, 20), 11, 70)
print("ok")

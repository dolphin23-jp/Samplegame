#!/usr/bin/env python3
"""天測の塔（tensoku_*）の 床と かべの 絵を コードで 作る（public/sprites/field/tex_tower_*.png、256×256）。
方角の 部屋ごとに 床の 色と もようを かえる（docs/v2/WORLD.md §4.15）:
  tower_dawn  東・朝の 光の 床（うすい 桃いろの 石の 板に 朝日の すじ）
  tower_sun   南・日だまりの 床（あたたかい 赤土いろの 板、ひなたの 四角）
  tower_dusk  西・夕焼けの ステンドグラス（くらい 石に、ステンドグラスを とおった 色の 光）
  tower_star  北・星図の 床（こい 紺に 星と 星座の 線、方位の 目もり）
  tower_brass いんちょうの ま・てんそくぎの ま（白い 石に 真鍮の すじ）
  tower_wall  塔の かべ（くらい 石の れんがに 真鍮の 帯）
1 タイルは 32 ドット（8×8 タイルで 1 枚）。どの 絵も 上下・左右で つながる。乱数の 種は 固定（何度 作っても 同じ 絵）。
使い方: python3 tools/pixelize/tower_tex.py
"""
import math
import pathlib
import random

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field"
S = 256
T = 32


def clamp(v: float) -> int:
    return max(0, min(255, int(round(v))))


def shade(c: tuple[int, int, int], k: float) -> tuple[int, int, int]:
    return (clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k))


def slabs(base: tuple[int, int, int], seed: int, grout: tuple[int, int, int], jitter: float = 0.06) -> Image.Image:
    """石の 板（1 タイル 1 まい）。板ごとに すこし 明るさを かえ、ふちに みぞ、左上に ハイライト"""
    rng = random.Random(seed)
    im = Image.new("RGB", (S, S), base)
    px = im.load()
    for ty in range(S // T):
        for tx in range(S // T):
            k = 1 + rng.uniform(-jitter, jitter)
            for y in range(T):
                for x in range(T):
                    n = rng.uniform(-0.035, 0.035)
                    c = shade(base, k + n)
                    if x == 0 or y == 0:
                        c = grout
                    elif x == 1 or y == 1:
                        c = shade(c, 1.12)
                    elif x == T - 1 or y == T - 1:
                        c = shade(c, 0.86)
                    px[tx * T + x, ty * T + y] = c
    return im


def blend(im: Image.Image, x: int, y: int, c: tuple[int, int, int], a: float) -> None:
    x %= S
    y %= S
    r, g, b = im.getpixel((x, y))
    im.putpixel((x, y), (clamp(r + (c[0] - r) * a), clamp(g + (c[1] - g) * a), clamp(b + (c[2] - b) * a)))


def dawn() -> Image.Image:
    im = slabs((226, 204, 196), 101, (150, 120, 118))
    # 朝日の すじ（ななめ。ひがしから さしこむ）
    for y in range(S):
        for x in range(S):
            v = math.sin((x + y) / S * math.pi * 4)
            if v > 0.55:
                blend(im, x, y, (255, 236, 170), (v - 0.55) * 0.9)
    # 板の まんなかの 小さな 日の 紋（4 まいに 1 まい）
    d = ImageDraw.Draw(im)
    for ty in range(0, S // T, 2):
        for tx in range(0, S // T, 2):
            cx, cy = tx * T + 16, ty * T + 16
            for k in range(8):
                a = k * math.pi / 4
                d.line([cx + math.cos(a) * 4, cy + math.sin(a) * 4, cx + math.cos(a) * 8, cy + math.sin(a) * 8], fill=(232, 176, 120))
            d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(240, 190, 120), outline=(196, 140, 96))
    return im


def sun() -> Image.Image:
    im = slabs((196, 128, 92), 202, (120, 70, 50))
    rng = random.Random(203)
    # ひなたの 四角（窓から さす 光）
    for _ in range(9):
        x0, y0 = rng.randrange(0, S, 16), rng.randrange(0, S, 16)
        w, h = rng.choice([32, 48, 64]), rng.choice([32, 48])
        for y in range(h):
            for x in range(w):
                edge = min(x, y, w - 1 - x, h - 1 - y)
                blend(im, x0 + x, y0 + y, (255, 224, 150), 0.22 if edge > 1 else 0.12)
    # 板の かどの 小さな 真鍮の 鋲
    for ty in range(S // T):
        for tx in range(S // T):
            for (dx, dy) in ((3, 3),):
                im.putpixel((tx * T + dx, ty * T + dy), (240, 200, 110))
                im.putpixel((tx * T + dx + 1, ty * T + dy), (180, 130, 70))
    return im


def dusk() -> Image.Image:
    im = slabs((84, 72, 96), 301, (44, 36, 54), 0.08)
    rng = random.Random(302)
    cols = [(255, 120, 80), (255, 180, 70), (200, 90, 200), (120, 110, 230), (255, 150, 140)]
    # ステンドグラスを とおった 光の ひし形（ななめに ならぶ）
    for i in range(18):
        cx, cy = rng.randrange(S), rng.randrange(S)
        c = cols[i % len(cols)]
        r = rng.choice([10, 12, 14])
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                dist = abs(x) + abs(y)
                if dist <= r:
                    blend(im, cx + x, cy + y, c, 0.5 * (1 - dist / (r + 2)) + 0.12)
    return im


def star() -> Image.Image:
    im = Image.new("RGB", (S, S), (22, 28, 64))
    px = im.load()
    rng = random.Random(401)
    for y in range(S):
        for x in range(S):
            n = rng.uniform(-6, 6)
            px[x, y] = (clamp(22 + n), clamp(28 + n), clamp(64 + n * 1.5))
    d = ImageDraw.Draw(im)
    # 目もりの 線（うすい 金。タイルの さかい）
    for i in range(0, S, T):
        d.line([i, 0, i, S - 1], fill=(48, 56, 96))
        d.line([0, i, S - 1, i], fill=(48, 56, 96))
    # 大きな 円（星図の わく）
    for r in (96, 60):
        d.ellipse([128 - r, 128 - r, 128 + r, 128 + r], outline=(150, 130, 80))
    # 星座（点と 線）
    stars = [(rng.randrange(8, S - 8), rng.randrange(8, S - 8)) for _ in range(18)]
    for i in range(0, 15, 3):
        a, b, c = stars[i], stars[i + 1], stars[i + 2]
        if math.dist(a, b) < 90:
            d.line([a, b], fill=(90, 110, 170))
        if math.dist(b, c) < 90:
            d.line([b, c], fill=(90, 110, 170))
    for (x, y) in stars:
        d.point((x, y), fill=(255, 250, 220))
        for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            d.point((x + dx, y + dy), fill=(200, 200, 160))
    for _ in range(120):
        d.point((rng.randrange(S), rng.randrange(S)), fill=(170, 180, 220))
    return im


def brass() -> Image.Image:
    im = slabs((214, 210, 196), 501, (150, 140, 120), 0.04)
    d = ImageDraw.Draw(im)
    # 真鍮の すじ（4 タイルごと）と まじわる 所の まる
    for i in range(0, S, T * 4):
        d.line([i, 0, i, S - 1], fill=(196, 150, 70))
        d.line([i + 1, 0, i + 1, S - 1], fill=(236, 196, 110))
        d.line([0, i, S - 1, i], fill=(196, 150, 70))
        d.line([0, i + 1, S - 1, i + 1], fill=(236, 196, 110))
    for y in range(0, S, T * 4):
        for x in range(0, S, T * 4):
            for (ox, oy) in ((0, 0), (S, 0), (0, S), (S, S)):
                d.ellipse([x + ox - 5, y + oy - 5, x + ox + 5, y + oy + 5], outline=(170, 120, 60), fill=(230, 190, 100))
    return im


def wall() -> Image.Image:
    im = Image.new("RGB", (S, S), (70, 66, 78))
    px = im.load()
    rng = random.Random(601)
    bh, bw = 16, 32
    for row in range(S // bh):
        off = (bw // 2) * (row % 2)
        for col in range(-1, S // bw + 1):
            k = 1 + rng.uniform(-0.1, 0.1)
            for y in range(bh):
                for x in range(bw):
                    X = (col * bw + off + x) % S
                    Y = row * bh + y
                    c = shade((84, 80, 96), k + rng.uniform(-0.04, 0.04))
                    if x == 0 or y == 0:
                        c = (44, 40, 52)
                    elif y == 1:
                        c = shade(c, 1.15)
                    px[X, Y] = c
    # 真鍮の 帯（上と 下の 2 本）
    for y0 in (0, 128):
        for y in range(4):
            for x in range(S):
                px[x, y0 + y] = (236, 196, 110) if y == 1 else (170, 120, 60)
    return im


def main() -> None:
    for name, fn in (("tower_dawn", dawn), ("tower_sun", sun), ("tower_dusk", dusk), ("tower_star", star), ("tower_brass", brass), ("tower_wall", wall)):
        fn().save(ROOT / f"tex_{name}.png", optimize=True)
        print("tex_" + name)


if __name__ == "__main__":
    main()

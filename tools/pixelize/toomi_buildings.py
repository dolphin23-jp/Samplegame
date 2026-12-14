#!/usr/bin/env python3
"""終章（トオミじま）の 建物の 絵を コードで 作る（public/sprites/field/buildings/<name>.png）。
  toomidai       旧測図隊の 遠見台（ヨハク団の 本拠）。石の 四角い 塔に、しろい まるの はたと はけの あと。6×8 マス
  tensoku_tower  天測の塔（北の はなの さきの こじま）。白い 石の 高い 塔に 真鍮の 帯、てっぺんに 天測儀。6×8 マス（絵は 上へ のびる）
絵は 建物の 足もと（マスの 広さ）の 下に そろえて 描かれる（overworld/fieldRender.ts）。乱数の 種は 固定。
使い方: python3 tools/pixelize/toomi_buildings.py
"""
import pathlib
import random

from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field/buildings"
OUTLINE = (40, 34, 38, 255)


def bricks(d: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, base: tuple[int, int, int], seed: int, bw: int = 16, bh: int = 8) -> None:
    """石の れんが（段ごとに 半分 ずらす）"""
    rng = random.Random(seed)
    d.rectangle([x0, y0, x1, y1], fill=base + (255,))
    for r, y in enumerate(range(y0, y1, bh)):
        off = (bw // 2) if r % 2 else 0
        for x in range(x0 - off, x1, bw):
            k = rng.uniform(0.86, 1.1)
            c = tuple(max(0, min(255, int(v * k))) for v in base)
            d.rectangle([max(x0, x + 1), y + 1, min(x1, x + bw - 1), min(y1, y + bh - 1)], fill=c + (255,))
            d.line([max(x0, x + 1), y + 1, min(x1, x + bw - 2), y + 1], fill=tuple(min(255, v + 24) for v in c) + (255,))
        d.line([x0, y, x1, y], fill=tuple(int(v * 0.6) for v in base) + (255,))


def toomidai() -> Image.Image:
    W, H = 192, 300
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    stone = (150, 142, 128)
    # 土台（ひろい）
    d.rectangle([4, H - 60, W - 5, H - 1], fill=OUTLINE)
    bricks(d, 6, H - 58, W - 7, H - 3, (128, 120, 108), 11)
    # 塔の 体（すこし 細る）
    d.polygon([(28, 70), (W - 29, 70), (W - 21, H - 58), (20, H - 58)], fill=OUTLINE)
    bricks(d, 30, 72, W - 31, H - 60, stone, 12)
    # 左右の 斜めの ふち（台形に 見せる）
    for y in range(72, H - 58):
        k = (y - 72) / (H - 130)
        d.line([22 + int((1 - k) * 8), y, 30 + int((1 - k) * 0), y], fill=(110, 104, 94, 255))
        d.line([W - 31, y, W - 23 - int((1 - k) * 8), y], fill=(96, 90, 82, 255))
    # 見張りの 部屋（上）と 屋根
    d.rectangle([16, 30, W - 17, 76], fill=OUTLINE)
    bricks(d, 18, 32, W - 19, 74, (160, 152, 138), 13)
    for i in range(4):
        x = 30 + i * 38
        d.rectangle([x, 42, x + 18, 64], fill=(30, 36, 48, 255))
        d.rectangle([x + 2, 44, x + 16, 62], fill=(70, 90, 120, 255))
        d.line([x + 9, 44, x + 9, 62], fill=OUTLINE)
    d.polygon([(8, 32), (W // 2, 2), (W - 9, 32)], fill=OUTLINE)
    d.polygon([(14, 30), (W // 2, 6), (W - 15, 30)], fill=(92, 76, 70, 255))
    for i in range(6):
        y = 10 + i * 4
        d.line([W // 2 - (y - 6) * 3, y, W // 2 + (y - 6) * 3, y], fill=(74, 60, 56, 255))
    # 古い とおめがね（屋根の よこ）
    d.line([W - 40, 30, W - 6, 12], fill=OUTLINE, width=6)
    d.line([W - 40, 30, W - 6, 12], fill=(178, 140, 70, 255), width=3)
    # しろい まるの はた（ヨハク団）。旧測図隊の しるしは はけで ぬりつぶし
    d.rectangle([W // 2 - 22, 98, W // 2 + 22, 150], fill=OUTLINE)
    d.rectangle([W // 2 - 20, 100, W // 2 + 20, 148], fill=(238, 236, 230, 255))
    d.ellipse([W // 2 - 12, 112, W // 2 + 12, 136], outline=(120, 120, 124, 255), width=4)
    rng = random.Random(7)
    for _ in range(14):
        x = rng.randint(34, W - 40)
        y = rng.randint(160, H - 80)
        d.line([x, y, x + rng.randint(10, 26), y + rng.randint(-3, 3)], fill=(236, 234, 228, 200), width=3)
    # 入口（下の まんなか）
    cx = W // 2
    d.rectangle([cx - 18, H - 46, cx + 18, H - 1], fill=OUTLINE)
    d.rectangle([cx - 15, H - 43, cx + 15, H - 1], fill=(24, 20, 22, 255))
    d.pieslice([cx - 18, H - 62, cx + 18, H - 28], 180, 360, fill=OUTLINE)
    d.pieslice([cx - 15, H - 59, cx + 15, H - 31], 180, 360, fill=(24, 20, 22, 255))
    # 霧の ランタン
    for x in (cx - 30, cx + 26):
        d.rectangle([x, H - 40, x + 6, H - 30], fill=OUTLINE)
        d.rectangle([x + 1, H - 39, x + 5, H - 31], fill=(200, 230, 240, 255))
    # つたと こけ
    for _ in range(40):
        x = rng.randint(24, W - 26)
        y = rng.randint(80, H - 6)
        d.point([x, y], fill=(86, 122, 70, 255))
        d.point([x + 1, y], fill=(110, 150, 84, 255))
    return im


def tensoku_tower() -> Image.Image:
    W, H = 192, 492
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    white = (214, 210, 198)
    # 土台
    d.rectangle([2, H - 52, W - 3, H - 1], fill=OUTLINE)
    bricks(d, 4, H - 50, W - 5, H - 3, (176, 170, 156), 21, 20, 10)
    # 5 だんの 体（上ほど 細く）
    tiers = [(H - 52, 150, 0), (H - 52 - 96, 136, 1), (H - 52 - 180, 122, 2), (H - 52 - 252, 108, 3), (H - 52 - 312, 94, 4)]
    tops = []
    for bottom, w, i in tiers:
        h = [96, 84, 72, 60, 52][i]
        x0, x1 = W // 2 - w // 2, W // 2 + w // 2
        d.rectangle([x0 - 2, bottom - h - 2, x1 + 2, bottom], fill=OUTLINE)
        bricks(d, x0, bottom - h, x1, bottom - 1, white, 30 + i, 16, 8)
        # 影（右がわ）
        d.rectangle([x1 - 10, bottom - h, x1, bottom - 1], fill=(0, 0, 0, 40))
        # 真鍮の 帯
        d.rectangle([x0 - 4, bottom - h - 6, x1 + 4, bottom - h + 1], fill=OUTLINE)
        d.rectangle([x0 - 3, bottom - h - 5, x1 + 3, bottom - h], fill=(196, 156, 72, 255))
        d.line([x0 - 3, bottom - h - 5, x1 + 3, bottom - h - 5], fill=(240, 210, 130, 255))
        # 方角の まど（だんごとに 色）
        col = [(250, 214, 200), (250, 196, 120), (220, 120, 90), (90, 110, 170), (240, 230, 190)][i]
        for k in (-1, 1):
            cx = W // 2 + k * (w // 4)
            d.rectangle([cx - 7, bottom - h + 14, cx + 7, bottom - h + 36], fill=OUTLINE)
            d.rectangle([cx - 5, bottom - h + 16, cx + 5, bottom - h + 34], fill=col + (255,))
            d.pieslice([cx - 7, bottom - h + 6, cx + 7, bottom - h + 22], 180, 360, fill=OUTLINE)
            d.pieslice([cx - 5, bottom - h + 8, cx + 5, bottom - h + 22], 180, 360, fill=col + (255,))
        tops.append(bottom - h)
    # てっぺんの 天測儀（輪 2 つ）
    top = tops[-1] - 6
    cx = W // 2
    d.ellipse([cx - 30, top - 52, cx + 30, top + 4], outline=OUTLINE, width=6)
    d.ellipse([cx - 30, top - 52, cx + 30, top + 4], outline=(214, 170, 80, 255), width=3)
    d.ellipse([cx - 12, top - 52, cx + 12, top + 4], outline=OUTLINE, width=5)
    d.ellipse([cx - 12, top - 52, cx + 12, top + 4], outline=(240, 200, 110, 255), width=2)
    d.ellipse([cx - 5, top - 29, cx + 5, top - 19], fill=(255, 246, 200, 255), outline=OUTLINE)
    # 入口
    d.rectangle([cx - 20, H - 44, cx + 20, H - 1], fill=OUTLINE)
    d.rectangle([cx - 17, H - 41, cx + 17, H - 1], fill=(64, 46, 34, 255))
    d.line([cx, H - 41, cx, H - 1], fill=OUTLINE)
    d.pieslice([cx - 20, H - 62, cx + 20, H - 24], 180, 360, fill=OUTLINE)
    d.pieslice([cx - 17, H - 59, cx + 17, H - 27], 180, 360, fill=(196, 156, 72, 255))
    # 院の しるし（まんなかに 点の ある コンパス）
    my = H - 52 - 60
    d.ellipse([cx - 12, my - 12, cx + 12, my + 12], outline=OUTLINE, width=4)
    d.ellipse([cx - 11, my - 11, cx + 11, my + 11], outline=(196, 156, 72, 255), width=2)
    d.rectangle([cx - 1, my - 1, cx + 1, my + 1], fill=(196, 156, 72, 255))
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    toomidai().save(OUT / "toomidai.png")
    tensoku_tower().save(OUT / "tensoku_tower.png")
    print("wrote toomidai.png, tensoku_tower.png")


if __name__ == "__main__":
    main()

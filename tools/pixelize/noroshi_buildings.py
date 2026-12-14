#!/usr/bin/env python3
"""ノロシの 建物の 絵を コードで 作る（public/sprites/field/buildings/<name>.png）。
  survey_post  そくずいんの ノロシ ぜんせんじょ: 石の 1 かいに 板ばりの 2 かい、こけらぶきの やね、
               みはりの やぐら（とおめがね）と あいずの はた。6×6 マス、とびらは 左から 3 マスめ（2, 5）
絵の まんなかが とびらの マスの まんなかに そろう（overworld/fieldRender.ts）ので、
とびらが まんなかに ない 建物は 絵の はばを ひろげて あまりを すきとおらせる。乱数の 種は 固定。
使い方: python3 tools/pixelize/noroshi_buildings.py
"""
import pathlib
import random

from PIL import Image, ImageDraw

OUT_DIR = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field/buildings"
OUTLINE = (38, 32, 34, 255)


def rgba(c: tuple[int, ...], k: float = 1.0) -> tuple[int, int, int, int]:
    return (max(0, min(255, int(c[0] * k))), max(0, min(255, int(c[1] * k))), max(0, min(255, int(c[2] * k))), 255)


def stonework(im: Image.Image, x0: int, y0: int, x1: int, y1: int, base: tuple[int, int, int], seed: int) -> None:
    """あらく きった 石（段の 高さ・はばが ばらばら。左上が 明るく、右下が 暗い）"""
    rng = random.Random(seed)
    d = ImageDraw.Draw(im)
    d.rectangle([x0, y0, x1, y1], fill=rgba(base, 0.5))
    y = y0
    while y <= y1:
        h = rng.randint(7, 11)
        x = x0 - rng.randint(0, 12)
        while x <= x1:
            w = rng.randint(10, 22)
            k = rng.uniform(0.84, 1.1)
            a, b = max(x0, x + 1), min(x1, x + w - 1)
            c0, c1 = y + 1, min(y1, y + h - 1)
            if b > a and c1 > c0:
                d.rectangle([a, c0, b, c1], fill=rgba(base, k))
                d.line([a, c0, b - 1, c0], fill=rgba(base, k * 1.18))
                d.line([a, c0, a, c1 - 1], fill=rgba(base, k * 1.1))
                d.line([a + 1, c1, b, c1], fill=rgba(base, k * 0.72))
                d.line([b, c0 + 1, b, c1], fill=rgba(base, k * 0.78))
                for _ in range(2):
                    px, py = rng.randint(a, b), rng.randint(c0, c1)
                    im.putpixel((px, py), rgba(base, k * 0.82))
            x += w
        y += h


def boards(im: Image.Image, x0: int, y0: int, x1: int, y1: int, base: tuple[int, int, int], seed: int) -> None:
    """よこの 板ばり（したみ板。板ごとに すこし 色を かえ、下の ふちに 影）"""
    rng = random.Random(seed)
    d = ImageDraw.Draw(im)
    for y in range(y0, y1 + 1, 6):
        k = rng.uniform(0.88, 1.06)
        d.rectangle([x0, y, x1, min(y1, y + 5)], fill=rgba(base, k))
        d.line([x0, y, x1, y], fill=rgba(base, k * 1.16))
        if y + 5 <= y1:
            d.line([x0, y + 5, x1, y + 5], fill=rgba(base, 0.58))
        # 板の つぎめ
        x = x0 + rng.randint(4, 40)
        while x < x1:
            d.line([x, y + 1, x, min(y1, y + 4)], fill=rgba(base, 0.62))
            x += rng.randint(30, 60)


def shingles(im: Image.Image, poly: list[tuple[int, int]], top: int, bottom: int, base: tuple[int, int, int], seed: int) -> None:
    """やねの こけらぶき（段ごとに ずらした 小さな 板。下の 段ほど 明るい）"""
    rng = random.Random(seed)
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)
    tile = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    row = 0
    for y in range(top, bottom + 1, 5):
        shade = 0.8 + 0.25 * (y - top) / max(1, bottom - top)
        off = 0 if row % 2 == 0 else 5
        for x in range(-10 + off, im.size[0] + 10, 10):
            k = shade * rng.uniform(0.86, 1.1)
            d.rectangle([x, y, x + 9, y + 5], fill=rgba(base, k))
            d.line([x, y + 5, x + 9, y + 5], fill=rgba(base, 0.5))
            d.line([x + 9, y + 1, x + 9, y + 4], fill=rgba(base, 0.62))
            d.line([x, y, x + 8, y], fill=rgba(base, k * 1.14))
            if rng.random() < 0.08:
                d.rectangle([x + 2, y + 1, x + 6, y + 3], fill=rgba((96, 112, 78), rng.uniform(0.8, 1.0)))
        row += 1
    im.paste(tile, (0, 0), mask)


def window(d: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, shutters: bool) -> None:
    d.rectangle([x - 1, y - 1, x + w, y + h], fill=OUTLINE)
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=(64, 82, 104, 255))
    d.rectangle([x + 1, y + 1, x + w - 2, y + h // 2 - 1], fill=(108, 136, 162, 255))
    d.line([x + w // 2, y, x + w // 2, y + h - 1], fill=(92, 66, 44, 255))
    d.line([x, y + h // 2, x + w - 1, y + h // 2], fill=(92, 66, 44, 255))
    d.rectangle([x - 2, y + h, x + w + 1, y + h + 2], fill=(150, 140, 124, 255))
    d.line([x - 2, y + h + 2, x + w + 1, y + h + 2], fill=OUTLINE)
    if shutters:
        for sx in (x - 7, x + w + 1):
            d.rectangle([sx, y - 1, sx + 5, y + h], fill=OUTLINE)
            d.rectangle([sx + 1, y, sx + 4, y + h - 1], fill=(70, 98, 92, 255))
            for yy in range(y + 2, y + h - 1, 3):
                d.line([sx + 1, yy, sx + 4, yy], fill=(48, 70, 66, 255))


def flag(d: ImageDraw.ImageDraw, x: int, y: int, kind: int) -> None:
    """あいずの はた（四角。もようは 4 しゅるい）"""
    red, white, blue, yellow = (188, 62, 46, 255), (236, 230, 214, 255), (52, 86, 150, 255), (222, 176, 62, 255)
    d.rectangle([x - 1, y - 1, x + 7, y + 7], fill=OUTLINE)
    if kind == 0:
        d.rectangle([x, y, x + 6, y + 6], fill=yellow)
        d.rectangle([x + 2, y + 2, x + 4, y + 4], fill=blue)
    elif kind == 1:
        d.rectangle([x, y, x + 6, y + 6], fill=white)
        d.polygon([(x, y), (x + 6, y), (x, y + 6)], fill=red)
    elif kind == 2:
        d.rectangle([x, y, x + 6, y + 6], fill=blue)
        d.line([x + 3, y, x + 3, y + 6], fill=white)
        d.line([x, y + 3, x + 6, y + 3], fill=white)
    else:
        d.rectangle([x, y, x + 6, y + 6], fill=red)
        d.rectangle([x, y, x + 2, y + 6], fill=white)
        d.rectangle([x + 4, y, x + 6, y + 6], fill=white)


def survey_post() -> Image.Image:
    # 足もとは 6×6 マス（192×192）。とびら（左から 3 マスめ）を 絵の まんなかに おくので 左に 32 ドット あまる
    W, H = 224, 262
    L = 32  # 足もとの 左はし
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bottom = H - 4
    # 足もとの 影
    d.ellipse([L + 2, bottom - 8, W - 4, bottom + 3], fill=(20, 26, 22, 90))

    # ---------------- みはりの やぐら（右おく。やねより 先に 描く）
    tx0, tx1 = 158, 206
    d.rectangle([tx0 - 1, 38, tx1 + 1, 132], fill=OUTLINE)
    boards(im, tx0, 40, tx1, 132, (112, 96, 80), 7)
    for x in (tx0, tx1 - 3):
        d.rectangle([x, 40, x + 3, 132], fill=(84, 60, 42, 255))
        d.line([x, 40, x, 132], fill=(120, 88, 60, 255))
    d.line([tx0 + 4, 60, tx1 - 4, 100], fill=(84, 60, 42, 255), width=2)
    d.line([tx1 - 4, 60, tx0 + 4, 100], fill=(84, 60, 42, 255), width=2)
    # みはり台（まどの ある へや）と てすり
    d.rectangle([tx0 - 7, 20, tx1 + 7, 44], fill=OUTLINE)
    d.rectangle([tx0 - 6, 21, tx1 + 6, 43], fill=(96, 72, 50, 255))
    for i in range(3):
        x = tx0 - 2 + i * 18
        d.rectangle([x, 24, x + 12, 36], fill=(40, 44, 54, 255))
        d.rectangle([x + 1, 25, x + 11, 30], fill=(120, 150, 176, 255))
    d.rectangle([tx0 - 10, 42, tx1 + 10, 47], fill=OUTLINE)
    d.rectangle([tx0 - 9, 43, tx1 + 9, 45], fill=(150, 112, 74, 255))
    for x in range(tx0 - 8, tx1 + 10, 6):
        d.line([x, 46, x, 50], fill=(84, 60, 42, 255))
    # やぐらの やね（ちいさな 四角すい）
    d.polygon([(tx0 - 12, 22), ((tx0 + tx1) // 2, 2), (tx1 + 12, 22)], fill=OUTLINE)
    shingles(im, [(tx0 - 10, 21), ((tx0 + tx1) // 2, 4), (tx1 + 10, 21)], 4, 21, (86, 92, 104), 8)
    # とおめがね（まどから 北西の きりの うみへ）
    d.line([tx0 - 2, 32, tx0 - 20, 22], fill=OUTLINE, width=5)
    d.line([tx0 - 2, 32, tx0 - 20, 22], fill=(196, 160, 82, 255), width=3)
    d.rectangle([tx0 - 23, 18, tx0 - 18, 24], fill=OUTLINE)
    d.rectangle([tx0 - 22, 19, tx0 - 19, 23], fill=(150, 116, 56, 255))
    px = (tx0 + tx1) // 2

    # ---------------- やね（こけらぶき。のきは 足もとの はば いっぱい）
    eave = 118
    roof = [(L + 4, eave), (L + 22, 66), (W - 22, 66), (W - 4, eave)]
    d.polygon([(L + 2, eave + 2), (L + 21, 64), (W - 21, 64), (W - 2, eave + 2)], fill=OUTLINE)
    shingles(im, roof, 66, eave, (82, 90, 104), 3)
    d.rectangle([L + 22, 62, W - 22, 67], fill=OUTLINE)
    d.rectangle([L + 23, 63, W - 23, 65], fill=(124, 132, 142, 255))
    # 石の えんとつ（左）
    d.rectangle([L + 34, 44, L + 52, 76], fill=OUTLINE)
    stonework(im, L + 35, 45, L + 51, 75, (132, 126, 116), 9)
    d.rectangle([L + 32, 40, L + 54, 46], fill=OUTLINE)
    d.rectangle([L + 33, 41, L + 53, 44], fill=(150, 144, 132, 255))
    # やぐらの 足（やねを つきぬける）
    d.rectangle([tx0 - 1, 70, tx1 + 1, 118], fill=OUTLINE)
    boards(im, tx0, 70, tx1, 117, (104, 88, 72), 17)
    d.rectangle([tx0, 70, tx0 + 3, 117], fill=(84, 60, 42, 255))
    d.rectangle([tx1 - 3, 70, tx1, 117], fill=(84, 60, 42, 255))

    # あいずの はたの なわ（はたざおの 先 → 左の のき）
    pts = []
    x0, y0, x1, y1 = px, 2, L + 10, eave - 6
    n = 40
    for i in range(n + 1):
        t = i / n
        pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 18 * (4 * t * (1 - t))))
    d.line(pts, fill=(70, 58, 46, 255), width=1)
    for i, k in zip(range(4, n, 5), range(8)):
        fx, fy = pts[i]
        flag(d, int(fx) - 3, int(fy) + 1, k % 4)

    # ---------------- 2 かい（板ばり）
    d.rectangle([L + 8, eave, W - 8, 168], fill=OUTLINE)
    boards(im, L + 9, eave + 1, W - 9, 167, (126, 108, 88), 4)
    # 柱と はり（くらい 木）
    for x in (L + 9, L + 60, W - 60, W - 13):
        d.rectangle([x, eave + 1, x + 4, 167], fill=(78, 56, 40, 255))
        d.line([x, eave + 1, x, 167], fill=(112, 82, 58, 255))
    d.rectangle([L + 9, eave + 1, W - 9, eave + 4], fill=(58, 42, 32, 255))
    for x in (L + 28, W // 2 + 4, W - 44):
        window(d, x - 8, 130, 16, 20, shutters=True)
    # 2 かいの したの はり（石の 上に のる）
    d.rectangle([L + 6, 166, W - 6, 172], fill=OUTLINE)
    d.rectangle([L + 7, 167, W - 7, 170], fill=(102, 74, 52, 255))
    for x in range(L + 12, W - 8, 16):
        d.rectangle([x, 171, x + 3, 175], fill=(78, 56, 40, 255))

    # ---------------- 1 かい（石）
    d.rectangle([L + 6, 172, W - 6, bottom], fill=OUTLINE)
    stonework(im, L + 7, 173, W - 7, bottom - 1, (140, 134, 122), 5)
    # かどの 大きな 石（すみいし）
    for x in (L + 7, W - 19):
        for i, y in enumerate(range(176, bottom - 6, 14)):
            w = 12 if i % 2 == 0 else 8
            xx = x if x < W // 2 else x + 12 - w
            d.rectangle([xx, y, xx + w, y + 12], fill=OUTLINE)
            d.rectangle([xx + 1, y + 1, xx + w - 1, y + 11], fill=(168, 162, 150, 255))
            d.line([xx + 1, y + 1, xx + w - 1, y + 1], fill=(196, 190, 178, 255))
    window(d, L + 30, 192, 16, 18, shutters=False)
    window(d, W - 56, 192, 16, 18, shutters=False)
    # とびら（まるい 石の わく・木の とびら・てつの かなもの）
    cx = W // 2
    d.rectangle([cx - 14, 214, cx + 14, bottom], fill=OUTLINE)
    d.ellipse([cx - 14, 202, cx + 14, 228], fill=OUTLINE)
    d.rectangle([cx - 12, 215, cx + 12, bottom], fill=(172, 166, 152, 255))
    d.ellipse([cx - 12, 204, cx + 12, 226], fill=(172, 166, 152, 255))
    d.rectangle([cx - 9, 216, cx + 9, bottom - 1], fill=(92, 62, 40, 255))
    d.ellipse([cx - 9, 207, cx + 9, 225], fill=(92, 62, 40, 255))
    for x in (cx - 5, cx, cx + 5):
        d.line([x, 209, x, bottom - 1], fill=(66, 44, 30, 255))
    for y in (220, bottom - 9):
        d.line([cx - 9, y, cx + 9, y], fill=(52, 50, 54, 255))
    d.rectangle([cx + 4, 232, cx + 6, 234], fill=(214, 186, 96, 255))
    # 戸口の ふみいし
    d.rectangle([cx - 16, bottom - 2, cx + 16, bottom + 2], fill=OUTLINE)
    d.rectangle([cx - 15, bottom - 1, cx + 15, bottom + 1], fill=(156, 150, 138, 255))
    # 看板（院の しるし: 方位の 星と 地図の 線）
    d.rectangle([cx - 15, 178, cx + 15, 196], fill=OUTLINE)
    d.rectangle([cx - 14, 179, cx + 14, 195], fill=(214, 196, 150, 255))
    d.line([cx - 11, 192, cx - 4, 184, cx + 3, 189, cx + 11, 182], fill=(92, 70, 46, 255))
    d.polygon([(cx, 180), (cx + 2, 187), (cx, 194), (cx - 2, 187)], fill=(52, 86, 150, 255))
    d.polygon([(cx - 6, 187), (cx, 185), (cx + 6, 187), (cx, 189)], fill=(52, 86, 150, 255))
    d.point((cx, 187), fill=(236, 230, 214, 255))
    # 戸口の ランプ
    for lx in (cx - 22, cx + 19):
        d.rectangle([lx, 210, lx + 3, 212], fill=OUTLINE)
        d.rectangle([lx - 1, 213, lx + 4, 220], fill=OUTLINE)
        d.rectangle([lx, 214, lx + 3, 219], fill=(250, 214, 120, 255))
    # 戸口の よこの まき と なわ
    d.rectangle([L + 52, bottom - 14, L + 70, bottom], fill=OUTLINE)
    for i, y in enumerate(range(bottom - 13, bottom, 4)):
        for x in range(L + 53 + (2 if i % 2 else 0), L + 69, 5):
            d.ellipse([x, y, x + 4, y + 3], fill=(150, 108, 70, 255))
            d.point((x + 2, y + 1), fill=(196, 160, 110, 255))
    d.ellipse([W - 62, bottom - 9, W - 44, bottom + 1], fill=OUTLINE)
    for r in (8, 5, 2):
        d.ellipse([W - 53 - r, bottom - 4 - r // 2, W - 53 + r, bottom - 4 + r // 2], outline=(196, 166, 112, 255))
    # はたざお と ながい ふきながし（上に 18 ドット ひろげる）
    out = Image.new("RGBA", (W, H + 18), (0, 0, 0, 0))
    out.alpha_composite(im, (0, 18))
    d = ImageDraw.Draw(out)
    d.rectangle([px - 1, 0, px + 1, 24], fill=OUTLINE)
    d.line([px, 1, px, 23], fill=(176, 156, 124, 255))
    d.polygon([(px + 2, 2), (px + 26, 6), (px + 2, 10)], fill=OUTLINE)
    d.polygon([(px + 2, 3), (px + 23, 6), (px + 2, 9)], fill=(188, 62, 46, 255))
    d.line([(px + 2, 6), (px + 16, 6)], fill=(236, 230, 214, 255))
    return out


def main() -> None:
    im = survey_post()
    im.save(OUT_DIR / "survey_post.png", optimize=True)
    print("survey_post", im.size)


if __name__ == "__main__":
    main()

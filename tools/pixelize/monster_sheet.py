#!/usr/bin/env python3
"""進化の系統ごとに 1 枚で生成したモンスターの絵を、種族ごとの正面・背面スプライトに切り分けてドット化する。

並び（生成のときに指示する）:
  1 種族: 左に正面、右に背面（横に 2 つ）
  2〜3 種族: 上の段に正面（左から進化の順）、下の段に背面（同じ順）

処理:
  1. マゼンタの背景を抜き、少し太らせてから連結成分に分ける（はなれた耳やしっぽも同じ塊にまとめる）
  2. 大きい順に 2×N 個の塊を取り、段（y の大きな隙間）と左右の順で種族・向きに割り当てる
     うまく分かれないときは、等分の格子で切る
  3. 塊ごとに pixelize.py と同じ方法で減色・多数決縮小・輪郭付けをし、
     80×80 の台紙に下寄せで置いて 2 倍（160×160）にする

使い方:
  monster_sheet.py IN.png OUTDIR --ids a,b,c --sizes 56,68,80 [--colors 16] [--debug DEBUG.png]
  -> OUTDIR/a_front.png, OUTDIR/a_back.png, ...
"""
from __future__ import annotations

import argparse
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import pixelize as px  # noqa: E402

CANVAS = 80  # ドットの台紙の大きさ（表示は 2 倍の 160）


def blobs(mask: np.ndarray, grow: int, min_frac: float) -> list[dict]:
    """太らせたマスクの連結成分。元のマスクの画素だけを持つ。"""
    grown = ndimage.binary_dilation(mask, iterations=grow) if grow > 0 else mask
    lab, n = ndimage.label(grown, structure=np.ones((3, 3)))
    lab = np.where(mask, lab, 0)
    areas = ndimage.sum(mask, lab, index=np.arange(1, n + 1)) if n else []
    out = []
    min_area = mask.size * min_frac
    for i, a in enumerate(areas, start=1):
        if a < min_area:
            continue
        ys, xs = np.nonzero(lab == i)
        out.append({"label": i, "area": float(a), "cy": float(ys.mean()), "cx": float(xs.mean()),
                    "box": (int(ys.min()), int(ys.max()) + 1, int(xs.min()), int(xs.max()) + 1)})
    out.sort(key=lambda b: -b["area"])
    return out


def assign(bl: list[dict], n: int, shape: tuple[int, int]) -> list[list[dict]] | None:
    """塊を [正面の列, 背面の列] に割り当てる。うまくいかなければ None。"""
    need = 2 * n
    if len(bl) < need:
        return None
    pick = bl[:need]
    # 残りの小さい塊は、すぐそばにある大きな塊にまとめる（はなれた羽・炎など）。遠いもの（文字など）は捨てる
    def gap(p: dict, e: dict) -> float:
        py0, py1, px0, px1 = p["box"]
        ey0, ey1, ex0, ex1 = e["box"]
        dx = max(0, max(px0, ex0) - min(px1, ex1))
        dy = max(0, max(py0, ey0) - min(py1, ey1))
        return (dx * dx + dy * dy) ** 0.5

    reach = max(24.0, min(shape) * 0.06)
    for e in bl[need:]:
        near = min(pick, key=lambda p: gap(p, e))
        if gap(near, e) <= reach:
            near.setdefault("more", []).append(e["label"])
    if n == 1:
        a, b = sorted(pick, key=lambda p: p["cx"])
        return [[a], [b]]
    ys = sorted(pick, key=lambda p: p["cy"])
    gaps = [ys[i + 1]["cy"] - ys[i]["cy"] for i in range(len(ys) - 1)]
    cut = int(np.argmax(gaps)) + 1
    if cut != n:
        return None
    top = sorted(ys[:n], key=lambda p: p["cx"])
    bottom = sorted(ys[n:], key=lambda p: p["cx"])
    return [top, bottom]


def grid_cells(shape: tuple[int, int], n: int) -> list[list[tuple[int, int, int, int]]]:
    h, w = shape
    if n == 1:
        return [[(0, h, 0, w // 2)], [(0, h, w // 2, w)]]
    return [[(r * h // 2, (r + 1) * h // 2, c * w // n, (c + 1) * w // n) for c in range(n)] for r in range(2)]


def pixel_sprite(rgb: np.ndarray, m: np.ndarray, size: int, colors: int, coverage: float, dark_bias: float) -> Image.Image:
    y0, y1, x0, x1 = px.bbox(m)
    sub_rgb, sub_m = rgb[y0:y1, x0:x1], m[y0:y1, x0:x1]
    idx, pal = px.quantize(sub_rgb, sub_m, colors)
    sprite = px.mode_downscale(idx, pal, size, coverage, dark_bias)
    sprite, pal = px.outline(sprite, pal)
    img = px.to_image(sprite, pal)
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(img, ((CANVAS - size) // 2, CANVAS - size), img)
    return canvas.resize((CANVAS * 2, CANVAS * 2), Image.NEAREST)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("outdir", type=pathlib.Path)
    ap.add_argument("--ids", required=True)
    ap.add_argument("--sizes", default="")
    ap.add_argument("--colors", type=int, default=16)
    ap.add_argument("--coverage", type=float, default=0.4)
    ap.add_argument("--dark-bias", type=float, default=1.6)
    ap.add_argument("--key-threshold", type=float, default=150.0)
    ap.add_argument("--grow", type=int, default=8, help="塊をまとめるために太らせる画素数")
    ap.add_argument("--debug", type=pathlib.Path)
    a = ap.parse_args()

    ids = [s for s in a.ids.split(",") if s]
    n = len(ids)
    sizes = [int(s) for s in a.sizes.split(",")] if a.sizes else [CANVAS] * n
    if len(sizes) != n:
        sys.exit("--sizes の数が --ids と合いません")
    img = Image.open(a.input)
    rgb, mask = px.alpha_mask(img, a.key_threshold)
    mask = ndimage.binary_opening(mask, iterations=1)
    bl = blobs(mask, a.grow, 0.0015)
    rows = assign(bl, n, mask.shape)
    method = "blobs"
    masks: list[list[np.ndarray]] = [[], []]
    if rows is not None:
        grown = ndimage.binary_dilation(mask, iterations=a.grow)
        lab, _ = ndimage.label(grown, structure=np.ones((3, 3)))
        lab = np.where(mask, lab, 0)
        for r in range(2):
            for b in rows[r]:
                labels = [b["label"], *b.get("more", [])]
                masks[r].append(np.isin(lab, labels))
    else:
        method = "grid"
        for r, row in enumerate(grid_cells(mask.shape, n)):
            for (y0, y1, x0, x1) in row:
                m = np.zeros_like(mask)
                m[y0:y1, x0:x1] = mask[y0:y1, x0:x1]
                # 格子の中の最大の塊とその近くだけを残す
                cb = blobs(m, a.grow, 0.0005)
                if cb:
                    grown = ndimage.binary_dilation(m, iterations=a.grow)
                    lab, _ = ndimage.label(grown, structure=np.ones((3, 3)))
                    lab = np.where(m, lab, 0)
                    keep = [b["label"] for b in cb if b["area"] >= cb[0]["area"] * 0.08]
                    m = np.isin(lab, keep)
                masks[r].append(m)
    a.outdir.mkdir(parents=True, exist_ok=True)
    for r, view in enumerate(("front", "back")):
        for i, sid in enumerate(ids):
            m = masks[r][i]
            if m.sum() < 50:
                print(f"{sid}_{view}: 絵が見つかりません", file=sys.stderr)
                continue
            out = a.outdir / f"{sid}_{view}.png"
            pixel_sprite(rgb, m, sizes[i], a.colors, a.coverage, a.dark_bias).save(out)
    print(f"{a.input.name}: {method} {n} 種族 -> {a.outdir}")
    if a.debug:
        dbg = img.convert("RGB").copy()
        d = ImageDraw.Draw(dbg)
        for r in range(2):
            for i, m in enumerate(masks[r]):
                if m.sum() == 0:
                    continue
                y0, y1, x0, x1 = px.bbox(m)
                d.rectangle([x0, y0, x1, y1], outline=(0, 255, 0) if r == 0 else (0, 128, 255), width=4)
                d.text((x0 + 6, y0 + 6), f"{ids[i]} {'F' if r == 0 else 'B'}", fill=(0, 0, 0))
        a.debug.parent.mkdir(parents=True, exist_ok=True)
        dbg.save(a.debug)


if __name__ == "__main__":
    main()

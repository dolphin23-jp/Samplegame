#!/usr/bin/env python3
"""AI が描いた地面のテクスチャ（草・土・水など）を、継ぎ目なく敷き詰められるドット絵に変換する。

処理の流れ:
  1. 大きなムラ（明るい／暗いまだら）を弱める（--flatten）。同じ模様のくり返しが目立たなくなる
  2. 横方向、次に縦方向に「半分ずらした自分自身」とまぜて継ぎ目をなくす。
     まぜる境目はノイズで波打たせ、まっすぐな筋が見えないようにする
  3. 減色（k-means）してから、ブロックごとの多数決で 1/--factor に縮小する

使い方:
  python3 tools/pixelize/texture.py art/field/raw/path_tex_nb21.webp public/sprites/field/tex_path.png \
      --factor 4 --colors 10
"""
from __future__ import annotations

import argparse
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pixelize import kmeans  # noqa: E402
from sheet import assign  # noqa: E402


def smooth_noise(h: int, w: int, cell: int, seed: int) -> np.ndarray:
    """-1..1 のなめらかなノイズ（継ぎ目なし）。"""
    rng = np.random.default_rng(seed)
    g = rng.uniform(-1, 1, (max(2, h // cell), max(2, w // cell)))
    big = ndimage.zoom(np.tile(g, (3, 3)), cell, order=3)
    gh, gw = g.shape[0] * cell, g.shape[1] * cell
    out = big[gh:gh + h, gw:gw + w]
    return out / (np.abs(out).max() + 1e-6)


def make_tileable_axis(a: np.ndarray, axis: int, band: float, seed: int) -> np.ndarray:
    n = a.shape[axis]
    rolled = np.roll(a, n // 2, axis=axis)
    t = np.abs(np.arange(n) - (n - 1) / 2) / (n / 2)  # 中央 0 → 端 1
    other = a.shape[1 - axis]
    noise = smooth_noise(n if axis == 0 else other, other if axis == 0 else n, 24, seed)
    if axis == 0:
        d = t[:, None] + noise * 0.18
    else:
        d = t[None, :] + noise * 0.18
    # d < 0.5 なら元画像、> 0.5 ならずらした画像。境目は band の幅でなめらかにまぜる
    w = np.clip((0.5 - d) / band + 0.5, 0, 1)[..., None]
    return a * w + rolled * (1 - w)


def flatten(a: np.ndarray, sigma: float, strength: float) -> np.ndarray:
    low = ndimage.gaussian_filter(a, sigma=(sigma, sigma, 0), mode="wrap")
    return a - (low - low.mean(axis=(0, 1))) * strength


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("output", type=pathlib.Path)
    ap.add_argument("--factor", type=int, default=4)
    ap.add_argument("--colors", type=int, default=10)
    ap.add_argument("--flatten", type=float, default=40.0, help="ムラ取りのぼかし半径（0 で無効）")
    ap.add_argument("--strength", type=float, default=0.8)
    ap.add_argument("--band", type=float, default=0.08)
    ap.add_argument("--crop", type=int, default=0, help="四辺から切り落とすピクセル数")
    ap.add_argument("--sat", type=float, default=1.0, help="彩度の倍率")
    ap.add_argument("--gain", type=float, default=1.0, help="明るさの倍率")
    a = ap.parse_args()

    img = np.asarray(Image.open(a.input).convert("RGB")).astype(np.float32)
    if a.crop:
        img = img[a.crop:-a.crop, a.crop:-a.crop]
    f = a.factor
    h, w = (img.shape[0] // f) * f, (img.shape[1] // f) * f
    img = img[:h, :w]
    if a.flatten:
        img = flatten(img, a.flatten, a.strength)
    img = make_tileable_axis(img, 1, a.band, 1)
    img = make_tileable_axis(img, 0, a.band, 2)
    if a.sat != 1.0 or a.gain != 1.0:
        grey = img.mean(axis=2, keepdims=True)
        img = (grey + (img - grey) * a.sat) * a.gain
    img = np.clip(img, 0, 255)

    px = img.reshape(-1, 3)
    rng = np.random.default_rng(3)
    pal = kmeans(px[rng.choice(len(px), 50000, replace=False)], a.colors, iters=24)
    idx = assign(px, pal).reshape(h, w)
    # f×f ブロックごとの多数決
    blocks = idx.reshape(h // f, f, w // f, f).transpose(0, 2, 1, 3).reshape(h // f, w // f, f * f)
    counts = np.stack([(blocks == k).sum(-1) for k in range(len(pal))], axis=-1)
    small = np.argmax(counts, axis=-1)
    out = np.clip(pal[small], 0, 255).astype(np.uint8)
    a.output.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, "RGB").save(a.output)
    # 確認用: 2×2 に並べた画像（継ぎ目チェック）
    prev = pathlib.Path("art/field/preview") / (a.output.stem + "_2x2.png")
    prev.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.tile(out, (2, 2, 1)), "RGB").resize((out.shape[1] * 4, out.shape[0] * 4), Image.NEAREST).save(prev)
    print(a.output, out.shape[1], "x", out.shape[0], "colors", len(pal))


if __name__ == "__main__":
    main()

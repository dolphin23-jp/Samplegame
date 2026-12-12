#!/usr/bin/env python3
"""AI 生成画像を、ゲームで使える本物のドット絵スプライトに変換する。

処理の流れ:
  1. 背景を除去する（PNG の透明度、または単色マゼンタのクロマキー）
  2. 左右に並んだ「正面／背面」を空白の列で分割する（--split）
  3. フル解像度のまま k-means で減色する（既定 15 色。透明は別枠）
  4. ブロックごとの多数決で縮小する（暗い色をやや優先し、細い輪郭線を残す）
  5. 透明度を二値化し、シルエットの縁に暗い輪郭線を引き直す

使い方:
  python3 tools/pixelize/pixelize.py IN.png OUT_PREFIX --size 80 --split
  -> OUT_PREFIX_front.png, OUT_PREFIX_back.png（--split なしなら OUT_PREFIX.png）
"""
from __future__ import annotations

import argparse
import pathlib

import numpy as np
from PIL import Image

MAGENTA = np.array([255, 0, 255], dtype=np.float32)


# ---------------------------------------------------------------- background
def alpha_mask(img: Image.Image, key_threshold: float) -> tuple[np.ndarray, np.ndarray]:
    """(H,W,3) の RGB 配列と (H,W) の不透明マスクを返す。"""
    rgba = np.array(img.convert("RGBA")).astype(np.float32)
    rgb, a = rgba[..., :3], rgba[..., 3]
    if (a < 128).mean() > 0.05:  # 本当に透明な部分がある PNG
        mask = a >= 128
    else:  # クロマキー（マゼンタ）
        dist = np.linalg.norm(rgb - MAGENTA, axis=-1)
        # マゼンタっぽい色相も除外する（縁のにじみ対策）
        pinkish = (rgb[..., 0] > 180) & (rgb[..., 2] > 180) & (rgb[..., 1] < 110)
        mask = (dist > key_threshold) & ~pinkish
    return rgb, mask


def remove_specks(mask: np.ndarray, min_area: int) -> np.ndarray:
    """小さな孤立した塊（ノイズ）を取り除く。4近傍の連結成分ラベリング。"""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    keep = np.zeros_like(mask)
    cur = 0
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys, xs):
        if labels[y0, x0]:
            continue
        cur += 1
        stack = [(y0, x0)]
        labels[y0, x0] = cur
        comp = []
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                    labels[ny, nx] = cur
                    stack.append((ny, nx))
        if len(comp) >= min_area:
            cy, cx = zip(*comp)
            keep[list(cy), list(cx)] = True
    return keep


# ---------------------------------------------------------------- split
def split_columns(mask: np.ndarray) -> list[tuple[int, int]]:
    """画像の中央付近にある一番長い空白の列で左右に分割する。"""
    occupied = mask.any(axis=0)
    w = len(occupied)
    best, best_len, run_start = None, 0, None
    for x in range(w + 1):
        empty = x < w and not occupied[x]
        if empty and run_start is None:
            run_start = x
        elif not empty and run_start is not None:
            mid = (run_start + x) / 2
            if 0.25 * w < mid < 0.75 * w and x - run_start > best_len:
                best, best_len = (run_start, x), x - run_start
            run_start = None
    if best is None:
        return [(0, w)]
    cut = (best[0] + best[1]) // 2
    return [(0, cut), (cut, w)]


def bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.nonzero(mask)
    return ys.min(), ys.max() + 1, xs.min(), xs.max() + 1


# ---------------------------------------------------------------- palette
def kmeans(pixels: np.ndarray, k: int, iters: int = 20, seed: int = 0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    # k-means++ 風の初期化
    centers = [pixels[rng.integers(len(pixels))]]
    for _ in range(1, k):
        d = np.min([np.sum((pixels - c) ** 2, axis=1) for c in centers], axis=0)
        centers.append(pixels[rng.choice(len(pixels), p=d / d.sum())])
    centers = np.array(centers, dtype=np.float32)
    for _ in range(iters):
        lab = np.argmin(((pixels[:, None, :] - centers[None]) ** 2).sum(-1), axis=1)
        for i in range(k):
            sel = pixels[lab == i]
            if len(sel):
                centers[i] = sel.mean(0)
    return centers


def quantize(rgb: np.ndarray, mask: np.ndarray, colors: int) -> tuple[np.ndarray, np.ndarray]:
    """不透明画素を colors 色に減色し、(index 配列（透明は -1）, パレット) を返す。"""
    px = rgb[mask]
    sample = px[np.random.default_rng(1).choice(len(px), min(len(px), 40000), replace=False)]
    pal = kmeans(sample, colors)
    idx = np.full(mask.shape, -1, dtype=np.int32)
    # メモリを抑えるため行ごとに最近傍を求める
    flat = np.argmin(((px[:, None, :] - pal[None]) ** 2).sum(-1), axis=1)
    idx[mask] = flat
    return idx, pal


# ---------------------------------------------------------------- downscale
def luma(c: np.ndarray) -> np.ndarray:
    return 0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2]


def mode_downscale(idx: np.ndarray, pal: np.ndarray, size: int, coverage: float, dark_bias: float,
                   height: int | None = None) -> np.ndarray:
    """横 size × 縦 height（省略時は size）のキャンバスに、縦横比を保って収め、中央下寄せで多数決縮小する。透明は -1。"""
    h, w = idx.shape
    hh = height or size
    scale = max(w / (size - 2), h / (hh - 2))  # 1px の余白を残す
    tw, th = max(1, round(w / scale)), max(1, round(h / scale))
    out = np.full((hh, size), -1, dtype=np.int32)
    ox, oy = (size - tw) // 2, hh - th - 1  # 下寄せ（足元をそろえる）
    weights = np.where(luma(pal) < 70, dark_bias, 1.0)
    for ty in range(th):
        y0, y1 = int(ty * scale), max(int((ty + 1) * scale), int(ty * scale) + 1)
        for tx in range(tw):
            x0, x1 = int(tx * scale), max(int((tx + 1) * scale), int(tx * scale) + 1)
            block = idx[y0:y1, x0:x1].ravel()
            opaque = block[block >= 0]
            if len(opaque) < coverage * len(block):
                continue
            counts = np.bincount(opaque, minlength=len(pal)) * weights
            out[oy + ty, ox + tx] = int(np.argmax(counts))
    return out


# ---------------------------------------------------------------- outline
def outline(sprite: np.ndarray, pal: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """シルエットの縁の画素を、その色を暗くした輪郭色に置き換える（セレクティブアウトライン）。"""
    opaque = sprite >= 0
    pad = np.pad(opaque, 1)
    edge = opaque & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    pal = list(map(tuple, pal.astype(np.float32)))
    out = sprite.copy()
    lookup: dict[int, int] = {}
    for y, x in zip(*np.nonzero(edge)):
        i = sprite[y, x]
        if luma(np.array(pal[i])) < 70:
            continue  # すでに暗い
        if i not in lookup:
            dark = tuple(np.array(pal[i]) * 0.35 + np.array([20, 16, 28]) * 0.65)
            pal.append(dark)
            lookup[i] = len(pal) - 1
        out[y, x] = lookup[i]
    return out, np.array(pal, dtype=np.float32)


def to_image(sprite: np.ndarray, pal: np.ndarray) -> Image.Image:
    h, w = sprite.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    op = sprite >= 0
    rgba[op, :3] = np.clip(pal[sprite[op]], 0, 255).astype(np.uint8)
    rgba[op, 3] = 255
    return Image.fromarray(rgba, "RGBA")


def process(path: pathlib.Path, prefix: pathlib.Path, size: int, split: bool, colors: int,
            coverage: float, dark_bias: float, key_threshold: float, do_outline: bool) -> list[pathlib.Path]:
    img = Image.open(path)
    rgb, mask = alpha_mask(img, key_threshold)
    mask = remove_specks(mask, min_area=int(mask.size * 0.0004))
    parts = split_columns(mask) if split else [(0, mask.shape[1])]
    names = ["front", "back"] if len(parts) == 2 else [None]
    written = []
    for (x0, x1), name in zip(parts, names):
        m = mask[:, x0:x1]
        y0, y1, bx0, bx1 = bbox(m)
        sub_rgb, sub_mask = rgb[y0:y1, x0 + bx0:x0 + bx1], m[y0:y1, bx0:bx1]
        idx, pal = quantize(sub_rgb, sub_mask, colors)
        sprite = mode_downscale(idx, pal, size, coverage, dark_bias)
        if do_outline:
            sprite, pal = outline(sprite, pal)
        out = prefix.with_name(prefix.name + (f"_{name}" if name else "") + ".png")
        out.parent.mkdir(parents=True, exist_ok=True)
        to_image(sprite, pal).save(out)
        written.append(out)
    return written


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("prefix", type=pathlib.Path)
    ap.add_argument("--size", type=int, default=80)
    ap.add_argument("--split", action="store_true", help="左右の正面／背面を分割する")
    ap.add_argument("--colors", type=int, default=15)
    ap.add_argument("--coverage", type=float, default=0.4, help="不透明と判定するブロック内の割合")
    ap.add_argument("--dark-bias", type=float, default=1.6, help="暗い色（輪郭）を優先する重み")
    ap.add_argument("--key-threshold", type=float, default=150.0)
    ap.add_argument("--no-outline", action="store_true")
    a = ap.parse_args()
    for f in process(a.input, a.prefix, a.size, a.split, a.colors, a.coverage, a.dark_bias, a.key_threshold, not a.no_outline):
        print(f)


if __name__ == "__main__":
    main()

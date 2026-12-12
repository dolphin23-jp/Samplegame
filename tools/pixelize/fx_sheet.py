#!/usr/bin/env python3
"""AI が描いた技エフェクトのアニメーション（GIF／アニメ WebP／横並びのシート）を、
ゲームで使うドット絵のコマ送りシート public/sprites/fx/<family>.png に変換する。

1 ファミリーの処理
  1. 元画像のコマを読む（アニメ WebP・GIF はそのまま、1 枚絵は --grid で等間隔に切る）
  2. 背景を抜く
       add    : 黒（max(R,G,B) < black）を背景とみなす。出力の背景は不透明の純黒 #000
       normal : PNG/GIF の透明、または key 色（例 "#ff00ff"）からの距離で抜く。出力の背景は透明
  3. tint のファミリーは輝度だけにして（白〜灰）、いちばん明るい色が 255 になるよう伸ばす
  4. 全コマ共通のパレットで減色（k-means、colors 色）。コマごとに色がちらつかない
  5. 全コマを重ねた外接矩形から、正方形の切り出し範囲を決める（anchor: center は中心、
     bottom は下端をそろえる）。全コマ同じ範囲なので、動き（左から右へ流れる等）は保たれる
  6. 1 ドット = 元画像のブロック。ブロック内の多数決で縮小する（背景の票は bg_weight 倍に
     軽くして細い火花や線を残す。normal では暗い色＝輪郭を dark_bias 倍に重くする）
  7. 必要なら輪郭線（outline）、横につながる帯（tile_x）、一定速度の横スクロール（scroll_x）
  8. 最近傍で 2 倍に拡大して横に並べる（1 ドット = 画面の 2px、モンスターと同じ）

設定は tools/pixelize/fx_families.json（ファミリーごとの元画像・大きさ・色数・合成方法など）。
すべて作り直すとき:
  python3 tools/pixelize/fx_sheet.py                 # 全ファミリー + manifest + 一覧 + プレビュー
  python3 tools/pixelize/fx_sheet.py --only slash,beam --no-preview
出力
  public/sprites/fx/<family>.png, public/sprites/fx/manifest.json
  art/fx/contact.png（全コマの一覧）, art/fx/preview/<family>.gif（戦闘画面に重ねた動き）
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageSequence

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pixelize import kmeans  # noqa: E402
from scipy import ndimage  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
CONFIG = ROOT / "tools/pixelize/fx_families.json"
RAW = ROOT / "art/fx/raw"
OUT = ROOT / "public/sprites/fx"
ART = ROOT / "art/fx"

DEFAULTS = {
    "frames": None,        # 使うコマの番号（null なら全部）。同じ番号を繰り返してもよい
    "colors": 12,
    "blend": "add",
    "anchor": "center",
    "tint": False,
    "fps": 12,
    "black": 26,           # add: これより暗い画素は背景
    "key": None,           # normal: "#rrggbb" の背景色（null なら元画像の透明を使う）
    "key_dist": 90,
    "bg_weight": None,     # 背景の票の重み（null なら add 0.45 / normal 0.7）
    "dark_bias": 1.25,     # normal: 暗い色の票の重み
    "pad": 0.04,           # 切り出し範囲の余白（外接矩形に対する割合）
    "region": None,        # [x0, y0, 一辺] を直接指定（元画像の座標）
    "outline": False,      # normal: シルエットの縁に暗い輪郭線を足す
    "tile_x": 0,           # 左右の端 N ドットを行ごとの最頻色にして横につながるようにする
    "scroll_x": None,      # {"frame": i, "step": px} 1 コマを一定速度で横にずらしてループさせる
    "hue": None,           # 色相を回す（度）
    "flip_v": False,
    "flip_h": False,
    "gamma": 1.0,          # tint の輝度カーブ
    "loop": False,         # 帯（beam）など、くり返して使うもの
    "dir": None,           # 絵の中の動きの向き "right" / "left"（相手側から撃つときは左右反転して使う）
    "grid": None,          # 1 枚絵のとき [列, 行]
    "border": 2,           # 元画像の外周 N px は捨てる（GIF の縁に出る線対策）
    "despeckle": 0,        # 面積がこれ未満（元画像の px）の孤立した点を捨てる（透過 GIF のディザのごみ対策）
}


# ---------------------------------------------------------------- 読み込み
def load_frames(path: pathlib.Path, grid: list[int] | None) -> list[np.ndarray]:
    im = Image.open(path)
    if getattr(im, "n_frames", 1) > 1:
        return [np.asarray(f.convert("RGBA")).astype(np.float32) for f in ImageSequence.Iterator(im)]
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    if not grid:
        return [a]
    cols, rows = grid
    h, w = a.shape[0] // rows, a.shape[1] // cols
    return [a[r * h:(r + 1) * h, c * w:(c + 1) * w] for r in range(rows) for c in range(cols)]


def rotate_hue(rgb: np.ndarray, deg: float) -> np.ndarray:
    """RGB の色相を deg 度回す（YIQ 空間の回転。明るさはほぼ保たれる）。"""
    t = np.deg2rad(deg)
    to_yiq = np.array([[0.299, 0.587, 0.114], [0.596, -0.274, -0.322], [0.211, -0.523, 0.312]])
    rot = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]])
    m = np.linalg.inv(to_yiq) @ rot @ to_yiq
    return np.clip(rgb @ m.T, 0, 255)


def masks(frames: list[np.ndarray], c: dict) -> list[np.ndarray]:
    out = []
    for f in frames:
        rgb, a = f[..., :3], f[..., 3]
        if c["blend"] == "add":
            m = (rgb.max(-1) >= c["black"]) & (a >= 128)
        elif c["key"]:
            key = np.array([int(c["key"][i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)
            m = (np.linalg.norm(rgb - key, axis=-1) > c["key_dist"]) & (a >= 128)
        else:
            m = a >= 128
        b = c["border"]
        if b:
            m[:b], m[-b:], m[:, :b], m[:, -b:] = False, False, False, False
        if c["despeckle"]:
            lab, k = ndimage.label(m, structure=np.ones((3, 3)))
            area = np.bincount(lab.ravel(), minlength=k + 1)
            m &= area[lab] >= c["despeckle"]
        out.append(m)
    return out


# ---------------------------------------------------------------- 減色
def luma(c: np.ndarray) -> np.ndarray:
    return 0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2]


def palette(frames: list[np.ndarray], ms: list[np.ndarray], c: dict) -> np.ndarray:
    px = np.concatenate([f[..., :3][m] for f, m in zip(frames, ms)])
    rng = np.random.default_rng(1)
    sample = px[rng.choice(len(px), min(len(px), 50000), replace=False)]
    if c["tint"]:
        y = luma(sample)[:, None].repeat(3, 1)
        pal = kmeans(y, c["colors"], iters=30)
        return pal
    return kmeans(sample, c["colors"], iters=30)


def assign(rgb: np.ndarray, pal: np.ndarray, tint: bool) -> np.ndarray:
    if tint:
        y = luma(rgb)
        return np.argmin(np.abs(y[..., None] - pal[None, None, :, 0]), axis=-1)
    flat = rgb.reshape(-1, 3)
    out = np.empty(len(flat), dtype=np.int32)
    for i in range(0, len(flat), 65536):
        ch = flat[i:i + 65536]
        out[i:i + 65536] = np.argmin(((ch[:, None, :] - pal[None]) ** 2).sum(-1), axis=1)
    return out.reshape(rgb.shape[:2])


# ---------------------------------------------------------------- 切り出し範囲
def region(ms: list[np.ndarray], c: dict) -> tuple[float, float, float]:
    """(x0, y0, 一辺) を元画像の座標で返す。"""
    if c["region"]:
        return tuple(float(v) for v in c["region"])  # type: ignore[return-value]
    union = np.any(ms, axis=0)
    ys, xs = np.nonzero(union)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    side = max(y1 - y0, x1 - x0) * (1 + 2 * c["pad"])
    cx = (x0 + x1) / 2
    if c["anchor"] == "bottom":
        bottom = y1 + (y1 - y0) * c["pad"] * 0.5
        return cx - side / 2, bottom - side, side
    cy = (y0 + y1) / 2
    return cx - side / 2, cy - side / 2, side


def downscale(idx: np.ndarray, pal: np.ndarray, reg: tuple[float, float, float], n: int, c: dict) -> np.ndarray:
    """idx（背景 -1）を n×n に多数決で縮小する。範囲外は背景。"""
    x0, y0, side = reg
    s = side / n
    h, w = idx.shape
    yy, xx = np.mgrid[0:h, 0:w]
    cy = np.floor((yy - y0) / s).astype(int)
    cx = np.floor((xx - x0) / s).astype(int)
    ok = (cy >= 0) & (cy < n) & (cx >= 0) & (cx < n)
    k = len(pal)
    cell = (cy * n + cx)[ok]
    lab = idx[ok] + 1  # 0 = 背景
    bgw = c["bg_weight"] if c["bg_weight"] is not None else (0.45 if c["blend"] == "add" else 0.7)
    wts = np.ones(k + 1)
    wts[0] = bgw
    if c["blend"] == "normal":
        wts[1:] = np.where(luma(pal) < 70, c["dark_bias"], 1.0)
    votes = np.bincount(cell * (k + 1) + lab, minlength=n * n * (k + 1)).reshape(n * n, k + 1).astype(np.float64)
    votes *= wts
    # 元画像の外に出た部分も背景の票として数える（端で色がはみ出さないように）
    area = np.bincount(cell, minlength=n * n)
    votes[:, 0] += (s * s - area).clip(0) * bgw
    return (np.argmax(votes, axis=1) - 1).reshape(n, n)


# ---------------------------------------------------------------- 後処理
def add_outline(spr: np.ndarray, pal: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """透明に接する外側 1 ドットに、隣の色を暗くした輪郭を描く（外側に足す）。"""
    pal = list(pal)
    lookup: dict[int, int] = {}
    op = spr >= 0
    out = spr.copy()
    n = spr.shape[0]
    for y in range(n):
        for x in range(n):
            if op[y, x]:
                continue
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < n and 0 <= xx < n and op[yy, xx]:
                    i = int(spr[yy, xx])
                    if luma(np.array(pal[i])) < 60:
                        out[y, x] = i
                    else:
                        if i not in lookup:
                            pal.append(np.array(pal[i]) * 0.3 + np.array([16, 14, 30]) * 0.7)
                            lookup[i] = len(pal) - 1
                        out[y, x] = lookup[i]
                    break
    return out, np.array(pal, dtype=np.float32)


def tile_x(spr: np.ndarray, edge: int) -> np.ndarray:
    """左右の端を行ごとの最頻色にそろえ、横に並べても継ぎ目が出ないようにする。"""
    out = spr.copy()
    for y in range(spr.shape[0]):
        row = spr[y] + 1
        base = int(np.bincount(row).argmax()) - 1
        out[y, :edge] = base
        out[y, -edge:] = base
    return out


def render(spr: np.ndarray, pal: np.ndarray, blend: str) -> np.ndarray:
    n = spr.shape[0]
    rgba = np.zeros((n, n, 4), dtype=np.uint8)
    rgba[..., 3] = 255 if blend == "add" else 0
    op = spr >= 0
    rgba[op, :3] = np.clip(np.round(pal[spr[op]]), 0, 255).astype(np.uint8)
    rgba[op, 3] = 255
    return rgba


# ---------------------------------------------------------------- 1 ファミリー
def build(name: str, c: dict) -> tuple[list[np.ndarray], dict]:
    frames = load_frames(RAW / c["source"], c["grid"])
    if c["frames"] is not None:
        frames = [frames[i] for i in c["frames"]]
    if c["hue"]:
        frames = [np.dstack([rotate_hue(f[..., :3], c["hue"]), f[..., 3]]) for f in frames]
    if c["flip_v"]:
        frames = [f[::-1].copy() for f in frames]
    if c["flip_h"]:
        frames = [f[:, ::-1].copy() for f in frames]
    ms = masks(frames, c)
    pal = palette(frames, ms, c)
    if c["tint"]:
        top = pal[:, 0].max()
        g = 255 * (pal[:, 0] / top) ** c["gamma"]
        pal_out = np.repeat(g[:, None], 3, 1)
    else:
        pal_out = pal
    reg = region(ms, c)
    n = c["size"]
    sprites = []
    for f, m in zip(frames, ms):
        idx = assign(f[..., :3], pal, c["tint"])
        idx[~m] = -1
        sprites.append(downscale(idx, pal, reg, n, c))
    if c["scroll_x"]:
        base = sprites[c["scroll_x"]["frame"]]
        if c["tile_x"]:
            base = tile_x(base, c["tile_x"])
        step = c["scroll_x"]["step"]
        count = c["scroll_x"].get("count", n // step)
        sprites = [np.roll(base, i * step, axis=1) for i in range(count)]
    elif c["tile_x"]:
        sprites = [tile_x(s, c["tile_x"]) for s in sprites]
    out_pal = pal_out
    if c["outline"]:
        res = []
        for s in sprites:
            s2, p2 = add_outline(s, pal_out)
            res.append((s2, p2))
        # 輪郭色はコマごとに同じ順で足されるとは限らないので、コマごとに描いてから並べる
        imgs = [render(s2, p2, c["blend"]) for s2, p2 in res]
    else:
        imgs = [render(s, out_pal, c["blend"]) for s in sprites]
    entry = {"frame": n * 2, "frames": len(imgs), "fps": c["fps"], "blend": c["blend"],
             "anchor": c["anchor"], "tint": bool(c["tint"])}
    # 追加のヒント（なくても描ける）: peak = いちばん強いコマ（加算は明るさの合計、通常は不透明の画素数）
    strength = [float(luma(im[..., :3].astype(np.float32)).sum()) if c["blend"] == "add"
                else float((im[..., 3] > 0).sum()) for im in imgs]
    entry["peak"] = int(np.argmax(strength))
    if c["dir"]:
        entry["dir"] = c["dir"]
    if c["loop"]:
        entry["loop"] = True
    return imgs, entry


def save_strip(name: str, imgs: list[np.ndarray]) -> pathlib.Path:
    n = imgs[0].shape[0]
    strip = np.concatenate(imgs, axis=1)
    big = strip.repeat(2, 0).repeat(2, 1)
    p = OUT / f"{name}.png"
    Image.fromarray(big, "RGBA").save(p, optimize=True)
    return p


# ---------------------------------------------------------------- 確認用
def over(bg: np.ndarray, fx: np.ndarray, x: int, y: int, blend: str) -> None:
    """bg（H,W,3 float）の (x, y) に fx（h,w,4 uint8）を重ねる。add は加算。"""
    h, w = fx.shape[:2]
    H, W = bg.shape[:2]
    sx0, sy0 = max(0, -x), max(0, -y)
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    f = fx[sy0:sy0 + (y1 - y0), sx0:sx0 + (x1 - x0)].astype(np.float32)
    dst = bg[y0:y1, x0:x1]
    if blend == "add":
        dst += f[..., :3]
    else:
        a = f[..., 3:4] / 255
        dst[:] = dst * (1 - a) + f[..., :3] * a
    np.clip(dst, 0, 255, out=dst)


def contact(results: dict[str, tuple[list[np.ndarray], dict]]) -> None:
    """全ファミリー・全コマの一覧（暗い背景。add は加算で重ねる）。小さいファミリーは 1 段に並べて詰める。"""
    gap, label_h, width = 4, 24, 2160
    items = [(name, imgs, e, e["frame"]) for name, (imgs, e) in results.items()]
    shelves: list[list] = []
    x = width
    for it in items:
        w = len(it[1]) * (it[3] + gap) + 12
        if not shelves or x + w > width:
            shelves.append([])
            x = 0
        shelves[-1].append((x, it))
        x += w
    heights = [max(it[3] for _, it in sh) + label_h + gap for sh in shelves]
    canvas = np.zeros((sum(heights) + gap, width, 3), np.float32)
    canvas[:] = (28, 28, 40)
    labels = []
    y = gap
    for sh, hh in zip(shelves, heights):
        for x0, (name, imgs, e, n) in sh:
            labels.append((x0 + 4, y + 2, f"{name}  {n}px x{e['frames']}  {e['blend']} {e['anchor']}"
                           f"{' tint' if e['tint'] else ''} {e['fps']}fps"))
            for i, im in enumerate(imgs):
                x = x0 + 4 + i * (n + gap)
                canvas[y + label_h:y + label_h + n, x:x + n] = (44, 44, 60)
                over(canvas, im.repeat(2, 0).repeat(2, 1), x, y + label_h, e["blend"])
        y += hh
    img = Image.fromarray(canvas.astype(np.uint8))
    d = ImageDraw.Draw(img)
    font = ImageFont.load_default(size=15)
    for xx, yy, text in labels:
        d.text((xx, yy + 3), text, fill=(235, 235, 245), font=font)
    img.save(ART / "contact.png", optimize=True)


def previews(results: dict[str, tuple[list[np.ndarray], dict]], only: set[str] | None) -> None:
    """戦闘背景の一部とモンスターの上に重ねた GIF（相手側の位置、等倍）。"""
    (ART / "preview").mkdir(parents=True, exist_ok=True)
    bg = np.asarray(Image.open(ROOT / "public/sprites/battle/field.png").convert("RGB")).astype(np.float32)
    mon = np.asarray(Image.open(ROOT / "public/sprites/monsters/ponha_front.png").convert("RGBA"))
    ex, ey = 470, 180  # 相手のモンスターの足元（battleScene の ENEMY）
    crop = (ex - 160, ey - 170, 320, 210)
    base = bg.copy()
    over(base, mon, ex - 80, ey - 160, "normal")
    x0, y0, w, h = crop
    base = base[y0:y0 + h, x0:x0 + w]
    for name, (imgs, e) in results.items():
        if only and name not in only:
            continue
        n = e["frame"]
        frames = []
        for im in imgs + [None, None]:  # 最後に少し間をあけてループ
            f = base.copy()
            if im is not None:
                big = im.repeat(2, 0).repeat(2, 1)
                if e["anchor"] == "bottom":
                    fx, fy = ex - n // 2, ey - n + 4
                else:
                    fx, fy = ex - n // 2, ey - 70 - n // 2
                if e.get("loop") and name == "beam":
                    for k in range(-2, 3):  # 帯は横に並べて見せる
                        over(f, big, fx - x0 + k * n, fy - y0, e["blend"])
                else:
                    over(f, big, fx - x0, fy - y0, e["blend"])
            frames.append(Image.fromarray(f.astype(np.uint8)))
        frames[0].save(ART / "preview" / f"{name}.gif", save_all=True, append_images=frames[1:],
                       duration=int(1000 / e["fps"]), loop=0, optimize=False)


# ---------------------------------------------------------------- main
def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", help="カンマ区切りのファミリー名（manifest と一覧は全ファミリーで作り直す）")
    ap.add_argument("--no-preview", action="store_true")
    a = ap.parse_args()
    cfg = json.loads(CONFIG.read_text())
    only = set(a.only.split(",")) if a.only else None
    OUT.mkdir(parents=True, exist_ok=True)
    results = {}
    for name, spec in cfg.items():
        if name.startswith("_"):
            continue
        c = {**DEFAULTS, **spec}
        imgs, entry = build(name, c)
        results[name] = (imgs, entry)
        if only is None or name in only:
            save_strip(name, imgs)
            print(f"{name:12s} {entry['frame']}px x{entry['frames']:2d}  {entry['blend']:6s} {entry['anchor']:6s}"
                  f"{' tint' if entry['tint'] else ''}")
    manifest = {name: e for name, (_, e) in results.items()}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    contact(results)
    if not a.no_preview:
        previews(results, only)


if __name__ == "__main__":
    main()

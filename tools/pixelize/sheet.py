#!/usr/bin/env python3
"""AI が描いた「素材シート」を、同じ縮尺のドット絵スプライトに切り分ける。

物体モード（既定）
  背景（マゼンタのクロマキー、または PNG の透明）から、つながった塊ごとに物体を切り出す。
  近くにある小さな破片（煙・花びら・草の先など）は --gap ピクセル以内なら同じ物体にまとめる。
  物体は読み順（上の段から、左から右）に並べ、--names で名前を付けられる。

コマモード（--grid 3x4）
  歩行グラフィックのように等間隔に並んだコマを切り出し、--frame 32x48 の枠に置く。
  横位置は頭まわり（上 45%）の中心、縦位置は足元をそろえるので、歩きでガタつかない。
  --fit-frame を つけると、枠から はみだす 部分を 切らずに おさめる（段ごとに ずらす・芯の 外だけ ちぢめる）。

縮尺
  --scale S   元画像の S ピクセルを 1 ドットにする（シート全体で共通）
  --fit-h N   いちばん背の高い物体（コマモードでは全コマの最大）が N ドットになる S を使う
  シート全体で 1 つのパレット（k-means, --colors）を共有するので、色味がそろう。

使い方の例
  python3 tools/pixelize/sheet.py art/field/raw/trees_nb21.webp public/sprites/field/tree_ \
      --fit-h 72 --colors 28 --names round,oak,pine,sakura
  python3 tools/pixelize/sheet.py art/field/raw/player_sheet_gpt.webp public/sprites/field/player \
      --grid 3x4 --frame 32x48 --fit-h 44 --colors 20 --strip
"""
from __future__ import annotations

import argparse
import json
import math
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pixelize import kmeans, luma, outline, to_image  # noqa: E402


# ---------------------------------------------------------------- 背景を抜く
def load_masked(path: pathlib.Path, key: float) -> tuple[np.ndarray, np.ndarray]:
    rgba = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)
    rgb, a = rgba[..., :3], rgba[..., 3]
    if (a < 128).mean() > 0.02:  # 透明背景の PNG（うっすらした光の縁は捨てる）
        return rgb, a >= 128
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # マゼンタとその影（暗い紫）を背景とみなす。ピンクの花（緑成分が多い）は残る
    magentaish = (np.minimum(r, b) - g > key) & (np.abs(r - b) < 90)
    mask = ~magentaish
    # 縁に残った紫のにじみを 2 回はがす（縁の画素だけを見るので、内側のピンクは消えない）
    purple = (np.minimum(r, b) - g > 25) & (np.abs(r - b) < 80)
    for _ in range(2):
        edge = mask & ndimage.binary_dilation(~mask)
        mask &= ~(edge & purple)
    return rgb, mask


def assign(px: np.ndarray, pal: np.ndarray) -> np.ndarray:
    out = np.empty(len(px), dtype=np.int32)
    for i in range(0, len(px), 65536):
        chunk = px[i:i + 65536]
        out[i:i + 65536] = np.argmin(((chunk[:, None, :] - pal[None]) ** 2).sum(-1), axis=1)
    return out


def shared_palette(rgb: np.ndarray, mask: np.ndarray, colors: int) -> tuple[np.ndarray, np.ndarray]:
    px = rgb[mask]
    rng = np.random.default_rng(1)
    sample = px[rng.choice(len(px), min(len(px), 60000), replace=False)]
    pal = kmeans(sample, colors, iters=24)
    idx = np.full(mask.shape, -1, dtype=np.int32)
    idx[mask] = assign(px, pal)
    return idx, pal


def adjust(pal: np.ndarray, sat: float, gain: float) -> np.ndarray:
    """パレットの彩度と明るさを調整する（地面の色と合わせるため）。"""
    grey = pal.mean(axis=1, keepdims=True)
    return np.clip((grey + (pal - grey) * sat) * gain, 0, 255)


# ---------------------------------------------------------------- 縮小（多数決）
def block_mode(idx: np.ndarray, pal: np.ndarray, xs: np.ndarray, ys: np.ndarray,
               coverage: float, dark_bias: float) -> np.ndarray:
    """xs[c], xs[c+1] と ys[r], ys[r+1] で区切ったブロックごとに多数決で 1 色を選ぶ。"""
    h, w = idx.shape
    weights = np.where(luma(pal) < 64, dark_bias, 1.0)
    out = np.full((len(ys) - 1, len(xs) - 1), -1, dtype=np.int32)
    for r in range(len(ys) - 1):
        y0, y1 = int(math.floor(ys[r])), int(math.floor(ys[r + 1]))
        y0, y1 = max(0, y0), min(h, max(y1, y0 + 1))
        if y0 >= y1:
            continue
        for c in range(len(xs) - 1):
            x0, x1 = int(math.floor(xs[c])), int(math.floor(xs[c + 1]))
            x0, x1 = max(0, x0), min(w, max(x1, x0 + 1))
            if x0 >= x1:
                continue
            block = idx[y0:y1, x0:x1].ravel()
            full = (ys[r + 1] - ys[r]) * (xs[c + 1] - xs[c])
            opaque = block[block >= 0]
            if len(opaque) < coverage * full:
                continue
            counts = np.bincount(opaque, minlength=len(pal)) * weights
            out[r, c] = int(np.argmax(counts))
    return out


def tidy(sprite: np.ndarray) -> np.ndarray:
    """1 ドットだけ飛び出した孤立点（上下左右どれとも同色でない透明境界の点）を消す。"""
    s = sprite.copy()
    op = s >= 0
    pad = np.pad(op, 1)
    neighbours = pad[:-2, 1:-1].astype(int) + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]
    s[op & (neighbours <= 0)] = -1
    return s


# ---------------------------------------------------------------- 物体モード
def find_objects(mask: np.ndarray, gap: int, min_area: int) -> list[np.ndarray]:
    grouped, n = ndimage.label(ndimage.binary_dilation(mask, iterations=gap) if gap else mask,
                               structure=np.ones((3, 3)))
    lab = np.where(mask, grouped, 0)
    areas = np.bincount(lab.ravel(), minlength=n + 1)
    objs = []
    for k, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None or areas[k] < min_area:
            continue
        objs.append((sl, k))
    # 読み順: 中心 y で段に分け、段の中は x 順
    def centre(o):
        sl, _ = o
        return ((sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2, sl[0].stop - sl[0].start)
    objs.sort(key=lambda o: centre(o)[0])
    rows: list[list] = []
    med_h = float(np.median([centre(o)[2] for o in objs])) if objs else 0
    for o in objs:
        if rows and centre(o)[0] - centre(rows[-1][0])[0] < 0.5 * med_h:
            rows[-1].append(o)
        else:
            rows.append([o])
    ordered = [o for row in rows for o in sorted(row, key=lambda o: centre(o)[1])]
    return [(sl, lab[sl] == k) for sl, k in ordered]


def cut_object(idx: np.ndarray, pal: np.ndarray, sl, own: np.ndarray, scale: float,
               coverage: float, dark_bias: float) -> np.ndarray:
    sub = np.where(own, idx[sl], -1)
    bh, bw = sub.shape
    tw, th = max(1, math.ceil(bw / scale - 0.15)), max(1, math.ceil(bh / scale - 0.15))
    ox = (tw * scale - bw) / 2  # 横は中央、縦は足元（下端）をそろえる
    xs = np.arange(tw + 1) * scale - ox
    ys = bh - (th - np.arange(th + 1)) * scale
    return block_mode(sub, pal, xs, ys, coverage, dark_bias)


# ---------------------------------------------------------------- コマモード
def cut_grid(idx: np.ndarray, pal: np.ndarray, mask: np.ndarray, cols: int, rows: int, fw: int, fh: int,
             fit_h: int | None, scale: float | None, coverage: float, dark_bias: float,
             foot: int, fit_frame: bool = False, core: float = 7.0) -> tuple[list[np.ndarray], float]:
    H, W = mask.shape
    cw, ch = W / cols, H / rows
    cells = []
    for r in range(rows):
        for c in range(cols):
            y0, y1, x0, x1 = int(r * ch), int((r + 1) * ch), int(c * cw), int((c + 1) * cw)
            m = mask[y0:y1, x0:x1]
            lab, n = ndimage.label(m, structure=np.ones((3, 3)))
            if n == 0:
                cells.append(None)
                continue
            areas = np.bincount(lab.ravel())
            areas[0] = 0
            keep = areas >= max(40, areas.max() * 0.02)
            m = keep[lab]
            ys, xs = np.nonzero(m)
            top, bottom = ys.min(), ys.max() + 1
            upper = ys < top + 0.45 * (bottom - top)
            cx = (xs[upper].min() + xs[upper].max() + 1) / 2
            cells.append(dict(y0=y0, x0=x0, m=m, top=top, bottom=bottom, cx=cx))
    tallest = max(c["bottom"] - c["top"] for c in cells if c)
    s = scale or tallest / fit_h
    # 横の 置きかた（段ごと。同じ 段の コマは 同じ ずらしと ちぢめで、歩きが ガタつかない）
    place = [(0.0, 1.0, 1.0)] * rows  # (ずらし, 左の ちぢめ, 右の ちぢめ)
    if fit_frame:
        half = fw / 2 - 1  # はしの 1 列は あけて おく（切れて いない ことが 見て わかる）
        for r in range(rows):
            row = [c for c in cells[r * cols:(r + 1) * cols] if c]
            if not row:
                continue
            ext_l = max(c["cx"] - np.nonzero(c["m"].any(0))[0].min() for c in row) / s  # 頭の 中心から 左はし（ドット）
            ext_r = max(np.nonzero(c["m"].any(0))[0].max() + 1 - c["cx"] for c in row) / s
            # 1) 横むきの 段（2・3 段め）は 2 ドットまで ずらして 枠に おさめる（荷物や 道具が うしろに 出る 向き）
            d = 0.0
            if r in (1, 2):
                lo, hi = ext_l - half, half - ext_r  # d >= lo かつ d <= hi なら おさまる
                d = min(max(0.0, lo), hi) if lo <= hi else (lo + hi) / 2
                d = max(-2.0, min(2.0, d))
            # 2) まだ はみだす ぶんは、体の 芯（頭の 中心から core ドット）より 外だけを ちぢめる
            kl = min(1.0, (half + d - core) / (ext_l - core)) if ext_l > half + d else 1.0
            kr = min(1.0, (half - d - core) / (ext_r - core)) if ext_r > half - d else 1.0
            place[r] = (d, kl, kr)
    frames = []
    for i, c in enumerate(cells):
        if c is None:
            frames.append(np.full((fh, fw), -1, dtype=np.int32))
            continue
        sub = np.where(c["m"], idx[c["y0"]:c["y0"] + c["m"].shape[0], c["x0"]:c["x0"] + c["m"].shape[1]], -1)
        d, kl, kr = place[i // cols]
        v = np.arange(fw + 1) - fw / 2 - d  # 枠の 区切りの 位置（頭の 中心から、ドット）
        u = np.where(v < -core, -core + (v + core) / kl, np.where(v > core, core + (v - core) / kr, v))
        xs = c["cx"] + u * s
        ys = c["bottom"] - (fh - foot - np.arange(fh + 1)) * s
        frames.append(block_mode(sub, pal, xs, ys, coverage, dark_bias))
    return frames, s


# ---------------------------------------------------------------- 出力
def preview(images: list[Image.Image], labels: list[str], path: pathlib.Path, zoom: int = 3) -> None:
    pad = 8
    widths = [im.width * zoom for im in images]
    height = max(im.height for im in images) * zoom + 18
    sheet = Image.new("RGB", (sum(widths) + pad * (len(images) + 1), height + pad * 2), (88, 140, 72))
    d = ImageDraw.Draw(sheet)
    x = pad
    for im, w, lab in zip(images, widths, labels):
        big = im.resize((im.width * zoom, im.height * zoom), Image.NEAREST)
        sheet.paste(big, (x, pad + height - 18 - big.height), big)
        d.text((x, pad + height - 14), lab, fill=(255, 255, 255))
        x += w + pad
    sheet.save(path)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("prefix", help="出力ファイル名の頭（例: public/sprites/field/tree_）")
    ap.add_argument("--scale", type=float)
    ap.add_argument("--fit-h", type=int)
    ap.add_argument("--colors", type=int, default=24)
    ap.add_argument("--coverage", type=float, default=0.45)
    ap.add_argument("--dark-bias", type=float, default=1.35)
    ap.add_argument("--key", type=float, default=70.0, help="マゼンタ判定のしきい値（min(R,B)-G）")
    ap.add_argument("--gap", type=int, default=10, help="この距離以内の破片を同じ物体にまとめる")
    ap.add_argument("--min-area", type=int, default=1500)
    ap.add_argument("--names", default="", help="物体の名前（読み順、カンマ区切り）")
    ap.add_argument("--only", default="", help="出力する物体の番号（カンマ区切り、0 始まり）")
    ap.add_argument("--no-outline", action="store_true")
    ap.add_argument("--grid", help="コマモード: 列x行（例 3x4）")
    ap.add_argument("--frame", default="32x48", help="コマモードの枠の大きさ")
    ap.add_argument("--foot", type=int, default=1, help="コマモード: 足元の下に空ける行数")
    ap.add_argument("--strip", action="store_true", help="コマモード: 全コマを 1 枚の横長画像にまとめる")
    ap.add_argument("--fit-frame", action="store_true",
                    help="コマモード: 枠から はみだす 帽子・荷物・道具を 切らずに、左右 1 列 あけて おさめる（横むきの 段は 2 ドットまで ずらし、"
                         "それでも はみだす ぶんは 体の 芯より 外だけ 横に ちぢめる。段ごとに 同じ 値）")
    ap.add_argument("--core", type=float, default=7.0, help="--fit-frame で ちぢめない 体の 芯の 半はば（ドット）")
    ap.add_argument("--sat", type=float, default=1.0, help="彩度の倍率")
    ap.add_argument("--gain", type=float, default=1.0, help="明るさの倍率")
    a = ap.parse_args()
    if not a.scale and not a.fit_h:
        ap.error("--scale か --fit-h を指定してください")

    rgb, mask = load_masked(a.input, a.key)
    idx, pal = shared_palette(rgb, mask, a.colors)
    pal = adjust(pal, a.sat, a.gain)
    prefix = pathlib.Path(a.prefix)
    prefix.parent.mkdir(parents=True, exist_ok=True)
    preview_dir = pathlib.Path("art/field/preview")
    preview_dir.mkdir(parents=True, exist_ok=True)

    if a.grid:
        cols, rows = map(int, a.grid.lower().split("x"))
        fw, fh = map(int, a.frame.lower().split("x"))
        frames, s = cut_grid(idx, pal, mask, cols, rows, fw, fh, a.fit_h, a.scale,
                             a.coverage, a.dark_bias, a.foot, a.fit_frame, a.core)
        # すべてのコマで同じ輪郭色を使うため、横に並べてから輪郭を引く
        strip = np.concatenate(frames, axis=1)
        strip = tidy(strip)
        if not a.no_outline:
            strip, pal = outline(strip, pal)
        img = to_image(strip, pal)
        out = prefix.with_suffix(".png")
        if a.strip:
            img.save(out)
            written = [out]
        else:
            written = []
            for i in range(len(frames)):
                p = prefix.with_name(f"{prefix.name}{i}.png")
                img.crop((i * fw, 0, (i + 1) * fw, fh)).save(p)
                written.append(p)
        preview([img], [f"scale {s:.2f}"], preview_dir / f"{prefix.name or 'sheet'}grid.png", zoom=4)
        print(json.dumps({"scale": round(s, 3), "frames": len(frames), "files": [str(p) for p in written]}))
        return

    objs = find_objects(mask, a.gap, a.min_area)
    s = a.scale or max(sl[0].stop - sl[0].start for sl, _ in objs) / a.fit_h
    names = [n for n in a.names.split(",") if n] if a.names else []
    only = {int(i) for i in a.only.split(",") if i != ""} if a.only else None
    images, labels, report = [], [], []
    for i, (sl, own) in enumerate(objs):
        if only is not None and i not in only:
            continue
        sprite = tidy(cut_object(idx, pal, sl, own, s, a.coverage, a.dark_bias))
        p2 = pal
        if not a.no_outline:
            sprite, p2 = outline(sprite, pal)
        img = to_image(sprite, p2)
        name = names[i] if i < len(names) else str(i)
        path = pathlib.Path(f"{a.prefix}{name}.png")
        img.save(path)
        images.append(img)
        labels.append(name)
        report.append({"name": name, "file": str(path), "w": img.width, "h": img.height})
    preview(images, labels, preview_dir / f"{prefix.name or 'sheet'}objects.png")
    print(json.dumps({"scale": round(s, 3), "objects": report}, ensure_ascii=False))


if __name__ == "__main__":
    main()

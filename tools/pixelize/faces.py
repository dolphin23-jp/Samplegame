"""顔絵（会話の 窓の 左の 96×96）を、AI が描いた 表情シート（3 列 × 2 段・同じ人物）から 切り出す。

  python3 tools/pixelize/faces.py art/faces/raw/mh_nagame.webp public/sprites/faces/mh_nagame \
      --names smile,excited,thinking,worried,serious,sheepish

- 1 枚の シートは 1 つの 縮尺・1 つの パレット（k-means）で 切る（表情を かえても 顔の 大きさと 色が ずれない）。
- 縮尺は 胸像の 大きさの 中央値で きめ、頭の まんなかで 横を そろえ、下は 窓の 下に そろえる（胸で 切れる）。
  手を あげた 表情などで はみ出す 所は 切れる。
- --names に '-' を 書いた コマは 書き出さない。出力は <prefix>_<name>.png（RGBA・透明の 背景）。
"""
import argparse
import math
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sheet import assign, block_mode, load_masked, tidy  # noqa: E402
from pixelize import kmeans, outline, to_image  # noqa: E402


def cells(mask: np.ndarray, cols: int, rows: int, min_area: int) -> list[np.ndarray]:
    """マスクを 人ごとに わける（つながった かたまりを、中心の ある マスに あつめる）。読み順"""
    h, w = mask.shape
    lab, n = ndimage.label(ndimage.binary_dilation(mask, iterations=2), structure=np.ones((3, 3)))
    lab = np.where(mask, lab, 0)
    areas = np.bincount(lab.ravel(), minlength=n + 1)
    out = [np.zeros_like(mask) for _ in range(cols * rows)]
    for k, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None or areas[k] < min_area:
            continue
        ys, xs = np.nonzero(lab[sl] == k)
        cy, cx = ys.mean() + sl[0].start, xs.mean() + sl[1].start
        c = min(cols - 1, int(cx / w * cols))
        r = min(rows - 1, int(cy / h * rows))
        out[r * cols + c] |= lab == k
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("prefix")
    ap.add_argument("--names", required=True, help="読み順の 表情の 名前（書き出さない コマは -）")
    ap.add_argument("--grid", default="3x2")
    ap.add_argument("--size", type=int, default=96)
    ap.add_argument("--fill", type=float, default=0.9, help="胸像の 大きさ（中央値）を 窓の 何割に するか")
    ap.add_argument("--zoom", type=float, default=1.0, help="さらに 大きく（>1 で 肩が 切れて 顔が 大きく なる）")
    ap.add_argument("--colors", type=int, default=32)
    ap.add_argument("--coverage", type=float, default=0.5)
    ap.add_argument("--dark-bias", type=float, default=1.15)
    ap.add_argument("--min-area", type=int, default=400)
    ap.add_argument("--key", type=float, default=70.0)
    ap.add_argument("--dy", type=int, default=0, help="下に ずらす ドット（あたまの 上の あきを へらす）")
    ap.add_argument("--alpha", type=int, default=0,
                    help="うすく 色の ついた 背景の シート: この 不透明度より うすい 所を 背景に する（人の 中の 穴は うめる）")
    a = ap.parse_args()
    cols, rows = map(int, a.grid.lower().split("x"))
    names = a.names.split(",")
    rgb, mask = load_masked(pathlib.Path(a.input), a.key)
    if a.alpha:
        alpha = np.asarray(Image.open(a.input).convert("RGBA"))[..., 3]
        mask = ndimage.binary_fill_holes(alpha >= a.alpha)
        mask = ndimage.binary_opening(mask, iterations=2)
    own = cells(mask, cols, rows, a.min_area)
    boxes = []
    for m in own:
        ys, xs = np.nonzero(m)
        if not len(ys):
            sys.exit(f"{a.input}: 空の コマが ある")
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        # 頭の まんなか（上から 45% までの 列の 重心）
        top = m[y0:y0 + int((y1 - y0) * 0.45)]
        hx = np.nonzero(top)[1].mean() + 0 if top.any() else (x0 + x1) / 2
        boxes.append((y0, y1, x0, x1, hx))
    # 縮尺: 胸像の 高さの 中央値（手の はみ出しに ひっぱられない）
    med = float(np.median([y1 - y0 for y0, y1, *_ in boxes]))
    scale = med / (a.size * a.fill) / a.zoom
    px = rgb[mask]
    rng = np.random.default_rng(1)
    pal = kmeans(px[rng.choice(len(px), min(len(px), 80000), replace=False)], a.colors, iters=24)
    idx = np.full(mask.shape, -1, dtype=np.int32)
    idx[mask] = assign(px, pal)
    out = pathlib.Path(a.prefix)
    out.parent.mkdir(parents=True, exist_ok=True)
    report = []
    for name, m, (y0, y1, x0, x1, hx) in zip(names, own, boxes):
        if name == "-":
            continue
        sub = np.where(m, idx, -1)
        n = a.size
        xs = hx + (np.arange(n + 1) - n / 2) * scale
        ys = y1 - (n - np.arange(n + 1) - a.dy) * scale
        sprite = tidy(block_mode(sub, pal, xs, ys, a.coverage, a.dark_bias))
        sprite, pal2 = outline(sprite, pal)
        # 下の 切り口（胸）は 輪郭に しない: 下 1 行は 1 つ上の 行の 色の まま
        sprite[-1] = np.where(sprite[-1] >= 0, np.where(sprite[-2] >= 0, sprite[-2], sprite[-1]), -1)
        img = to_image(sprite, pal2)
        img.save(f"{out}_{name}.png")
        report.append(name)
    print(f"{pathlib.Path(a.input).name}: scale {scale:.2f} → {', '.join(report)}")


if __name__ == "__main__":
    main()

"""歩行シートの 12 体を 見つけて、等間隔の 3×4 マスに 並べ直す（build_more_assets.sh の regrid と 同じ もの。
AI の シートは マスの 幅が そろっていない ことが あり、そのまま --grid で 切ると 隣の コマが はみ出す）。
usage: regrid.py INPUT OUTPUT 3x4 [DILATE]（DILATE: 体を まとめる ふくらまし。既定 4。となりの 体と くっつく シートは 小さく）"""
import sys, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(pathlib.Path("tools/pixelize").resolve()))
from sheet import load_masked  # noqa: E402

src, dst = sys.argv[1], sys.argv[2]
cols, rows = map(int, sys.argv[3].lower().split("x"))
dilate = int(sys.argv[4]) if len(sys.argv) > 4 else 4
rgb, mask = load_masked(pathlib.Path(src), 70.0)
n_want = cols * rows
lab, n = ndimage.label(ndimage.binary_dilation(mask, iterations=dilate) if dilate else mask, structure=np.ones((3, 3)))
lab = np.where(mask, lab, 0)
areas = np.bincount(lab.ravel(), minlength=n + 1)
areas[0] = 0
order = [int(i) for i in np.argsort(areas)[::-1] if areas[i] > 0]
if len(order) < n_want or areas[order[n_want - 1]] < 0.25 * areas[order[0]]:
    sys.exit(f"regrid: {src} に {n_want} 体が見つからない")
main = order[:n_want]
sl = ndimage.find_objects(lab)
box = {k: sl[k - 1] for k in main}
group = {k: k for k in main}
for k in order[n_want:]:  # 小さな破片は、いちばん近い体にくっつける
    s = sl[k - 1]
    cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
    def dist(m):
        b = box[m]
        dy = max(b[0].start - cy, 0, cy - b[0].stop)
        dx = max(b[1].start - cx, 0, cx - b[1].stop)
        return dx * dx + dy * dy
    group[k] = min(main, key=dist)
figs = []
for m in main:
    own = np.isin(lab, [k for k, g in group.items() if g == m])
    ys, xs = np.nonzero(own)
    figs.append(dict(own=own, y0=ys.min(), y1=ys.max() + 1, x0=xs.min(), x1=xs.max() + 1))
figs.sort(key=lambda f: (f["y0"] + f["y1"]) / 2)
grid = [sorted(figs[r * cols:(r + 1) * cols], key=lambda f: (f["x0"] + f["x1"]) / 2) for r in range(rows)]
mw = max(f["x1"] - f["x0"] for f in figs)
mh = max(f["y1"] - f["y0"] for f in figs)
pad = 24
cw, ch = mw + 2 * pad, mh + 2 * pad
out = np.zeros((rows * ch, cols * cw, 4), dtype=np.uint8)
rgba = np.concatenate([np.clip(rgb, 0, 255).astype(np.uint8), (mask * 255).astype(np.uint8)[..., None]], axis=2)
for r, row in enumerate(grid):
    for c, f in enumerate(row):
        sub = rgba[f["y0"]:f["y1"], f["x0"]:f["x1"]].copy()
        sub[~f["own"][f["y0"]:f["y1"], f["x0"]:f["x1"]]] = 0
        h, w = sub.shape[:2]
        oy, ox = r * ch + ch - pad - h, c * cw + (cw - w) // 2
        out[oy:oy + h, ox:ox + w] = np.where(sub[..., 3:] > 0, sub, out[oy:oy + h, ox:ox + w])
Image.fromarray(out, "RGBA").save(dst)

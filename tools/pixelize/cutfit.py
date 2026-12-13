# build_more_assets.sh の cutfit と 同じ もの（ミハテの 人物の 絵 tools/pixelize/build_mihate_cast.sh が 使う）
"""Cut the objects of an AI sheet (magenta / transparent background) into pixel sprites.
Each object gets its OWN k-means palette (so skin tones / small colour areas survive) and either
  --fit-h N          one shared scale for the whole sheet (tallest object = N px), or
  --sizes a=w64,b=h48,c=64x40   a per-object target: width, height or a box to fit into.
usage: cutfit.py INPUT OUT_PREFIX --names a,b,c (--fit-h N | --sizes ...) [--colors K] [--gap G]"""
import argparse, json, math, pathlib, sys
import numpy as np
from scipy import ndimage
sys.path.insert(0, "tools/pixelize")
from sheet import load_masked, assign, find_objects, cut_object, tidy  # noqa: E402
from pixelize import kmeans, outline, to_image  # noqa: E402


def scale_for(spec: str, bw: int, bh: int) -> float:
    if spec.startswith("w"):
        return bw / float(spec[1:])
    if spec.startswith("h"):
        return bh / float(spec[1:])
    w, h = (float(v) for v in spec.lower().split("x"))
    return max(bw / w, bh / h)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("prefix")
    ap.add_argument("--names", required=True)
    ap.add_argument("--fit-h", type=int)
    ap.add_argument("--sizes", default="")
    ap.add_argument("--colors", type=int, default=24)
    ap.add_argument("--gap", type=int, default=10)
    ap.add_argument("--min-area", type=int, default=1500)
    ap.add_argument("--coverage", type=float, default=0.45)
    ap.add_argument("--dark-bias", type=float, default=1.2)
    ap.add_argument("--key", type=float, default=70.0)
    ap.add_argument("--only", default="", help="comma separated names to write (others are skipped)")
    ap.add_argument("--flood", type=float, default=0, help="opaque sheet: remove the border-connected background within this RGB distance")
    a = ap.parse_args()
    names = a.names.split(",")
    sizes = dict(kv.split("=") for kv in a.sizes.split(",") if kv)
    rgb, mask = load_masked(pathlib.Path(a.input), a.key)
    if a.flood:
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        near = np.sqrt(((rgb - np.median(border, axis=0)) ** 2).sum(-1)) < a.flood
        lab, _ = ndimage.label(near)
        edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        mask = ~np.isin(lab, edge[edge > 0])
    objs = find_objects(mask, a.gap, a.min_area)
    if len(objs) != len(names):
        boxes = [(sl[1].start, sl[0].start, sl[1].stop - sl[1].start, sl[0].stop - sl[0].start) for sl, _ in objs]
        sys.exit(f"{a.input}: found {len(objs)} objects, expected {len(names)}: {boxes}")
    shared = max(sl[0].stop - sl[0].start for sl, _ in objs) / a.fit_h if a.fit_h else None
    only = set(a.only.split(",")) if a.only else None
    report = []
    for name, (sl, own) in zip(names, objs):
        if only is not None and name not in only:
            continue
        bh, bw = own.shape
        s = shared or scale_for(sizes[name], bw, bh)
        px = rgb[sl][own]
        rng = np.random.default_rng(1)
        sample = px[rng.choice(len(px), min(len(px), 60000), replace=False)]
        pal = kmeans(sample, a.colors, iters=24)
        idx = np.full(mask.shape, -1, dtype=np.int32)
        sub = idx[sl]
        sub[own] = assign(px, pal)
        sprite = tidy(cut_object(idx, pal, sl, own, s, a.coverage, a.dark_bias))
        sprite, pal2 = outline(sprite, pal)
        img = to_image(sprite, pal2)
        bb = img.getbbox()
        if bb:
            img = img.crop(bb)
        out = pathlib.Path(f"{a.prefix}{name}.png")
        out.parent.mkdir(parents=True, exist_ok=True)
        img.save(out)
        report.append(f"{name} {img.width}x{img.height} s={s:.2f}")
    print(f"{pathlib.Path(a.input).name}: " + "; ".join(report))


if __name__ == "__main__":
    main()

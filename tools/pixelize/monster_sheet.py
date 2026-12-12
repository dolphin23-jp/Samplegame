#!/usr/bin/env python3
"""進化の系統ごとに 1 枚で生成したモンスターの絵を、種族ごとの正面・背面スプライトに切り分けてドット化する。

並び（生成のときに指示する）:
  1 種族: 左に正面、右に背面（横に 2 つ）
  2〜3 種族: 上の段に正面（左から進化の順）、下の段に背面（同じ順）

処理:
  1. マゼンタの背景を抜く。絵の端から端まで走る細い直線（格子の線・枠）は消す
  2. 2〜3 種族なら、上下の段を「絵をいちばん横切らない」曲がった線（シーム）で分ける
  3. 段ごとに、少し太らせたマスクの連結成分（はなれた耳やしっぽもまとめる）を「姿」として数える
     - ちょうど必要な数なら、左から順に割り当てる
     - 多すぎるとき（2 種族なのに 3 列描かれた等）は、左端と右端（3 種族なら真ん中も）を使う
     - 少なすぎるとき（姿どうしが触れている）は、縦のシームで割って数をそろえる
     近くの小さな塊（はなれた羽・炎など）はいちばん近い姿にまとめ、遠いもの（文字など）は捨てる
  4. 塊ごとに pixelize.py と同じ方法で減色・多数決縮小・輪郭付けをし、
     種族ごとの大きさ（サイズクラスの格子。src/data/sizes.ts）の台紙に、縦横比を保ってめいっぱい収め、
     下寄せ・左右中央に置いて 2 倍にする（1 ドット = 画面 2 px）
  あやしいところ（数が合わない・正面と背面の大きさが違いすぎる等）は WARN として出力する。

台紙の大きさ:
  正面   --sizes の N × N（ただし高さは --max-h まで。敵の位置で画面の上に はみ出さないように）
  背面   --back-sizes の N × N（高さは --back-max-h まで）。省略時は --sizes と同じ
  強い個体用の正面 --big-sizes の N（0 なら作らない）-> <id>_front_big.png

使い方:
  monster_sheet.py IN.png OUTDIR --ids a,b,c --sizes 48,60,72 [--back-sizes 60,72,84] [--big-sizes 0,0,84]
                   [--max-h 88] [--back-max-h 108] [--colors 16] [--debug DEBUG.png]
  -> OUTDIR/a_front.png, OUTDIR/a_back.png, ...（c_front_big.png）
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

EIGHT = np.ones((3, 3), dtype=bool)


# ---------------------------------------------------------------- cleanup
def _long_runs(m: np.ndarray, length: int) -> np.ndarray:
    """各行で length 以上つづく True の画素だけを残す。"""
    out = np.zeros_like(m)
    for y in np.nonzero(m.sum(1) >= length)[0]:
        d = np.diff(np.r_[0, m[y].astype(np.int8), 0])
        for s, e in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]):
            if e - s >= length:
                out[y, s:e] = True
    return out


def remove_lines(mask: np.ndarray, rgb: np.ndarray) -> tuple[np.ndarray, int]:
    """格子の線や枠（細くて長い水平・垂直の直線）を消す。消した本数も返す。
    線とみなすのは: 切れ目なく長い / 細い / 両側がほぼ背景 / 色がほぼ一様 のもの。"""
    out = mask.copy()
    removed = 0
    lum = px.luma(rgb)
    for horiz in (True, False):
        m = mask if horiz else mask.T
        lm = lum if horiz else lum.T
        o = out if horiz else out.T  # o は out のビュー
        hh, ww = m.shape
        edge = max(3, int(hh * 0.03))
        # 1 本の切れ目のない長い線だけを見る（ふちに沿う枠は短めでもよい）
        runs = _long_runs(m, int(ww * 0.55))
        runs[:edge] |= _long_runs(m[:edge], int(ww * 0.3))
        runs[-edge:] |= _long_runs(m[-edge:], int(ww * 0.3))
        rows = runs.any(1)
        lab, nb = ndimage.label(rows)
        for b in range(1, nb + 1):
            ys = np.nonzero(lab == b)[0]
            if len(ys) > max(10, hh * 0.015):
                continue  # 太い = 絵の胴体
            cols = runs[ys].any(0)
            sides = [m[y, cols].mean() for y in (ys.min() - 4, ys.max() + 4) if 0 <= y < hh]
            if sides and max(sides) > 0.5:
                continue  # 両側にも絵がつづく = 絵の一部
            if lm[ys][:, cols].std() > 30:
                continue  # 色がまちまち = 絵の一部
            y0, y1 = max(0, ys.min() - 2), min(hh, ys.max() + 3)
            o[y0:y1, cols] = False
            removed += 1
    return out, removed


# ---------------------------------------------------------------- seams
def vseam(cost: np.ndarray, lo: int, hi: int, x_exp: float, lam: float = 1e-4) -> np.ndarray:
    """上から下へ、cost の和が最小になる道（1 行に 1 画素、斜め 1 まで）。x は [lo, hi) に限る。"""
    h, w = cost.shape
    xs = np.arange(w)
    c = cost.astype(np.float64) + lam * np.abs(xs - x_exp)[None, :]
    c[:, :max(0, lo)] = np.inf
    c[:, min(w, hi):] = np.inf
    acc = c[0].copy()
    back = np.zeros((h, w), dtype=np.int8)
    for y in range(1, h):
        st = np.vstack([np.r_[np.inf, acc[:-1]], acc, np.r_[acc[1:], np.inf]])
        k = st.argmin(0)
        acc = st[k, xs] + c[y]
        back[y] = k - 1
    path = np.empty(h, dtype=np.int64)
    x = int(acc.argmin())
    path[-1] = x
    for y in range(h - 1, 0, -1):
        x += int(back[y, x])
        path[y - 1] = x
    return path


def seam_cost(mask: np.ndarray) -> np.ndarray:
    """絵の画素は 1、そのすぐそばは少しだけ高く（すき間の真ん中を通るように）。"""
    near = ndimage.binary_dilation(mask, iterations=6)
    return mask.astype(np.float64) + 0.02 * near


def split_rows(mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """上下の段を分けるシーム。(上の段の領域, 下の段の領域)。"""
    h, w = mask.shape
    ys = vseam(seam_cost(mask).T, int(h * 0.3), int(h * 0.7), h / 2)  # 列ごとの y
    yy = np.arange(h)[:, None]
    top = yy < ys[None, :]
    return top, ~top


def split_cols(mask: np.ndarray, region: np.ndarray, k: int) -> list[np.ndarray]:
    """領域を、縦のシームで k 個に分ける（等分の位置の近くで、絵をいちばん横切らない線）。"""
    h, w = mask.shape
    ys = np.nonzero(region.any(1))[0]
    y0, y1 = ys.min(), ys.max() + 1
    cost = seam_cost(mask & region)[y0:y1]
    cuts = []
    for j in range(1, k):
        xe = j * w / k
        half = 0.4 * w / k
        cuts.append(vseam(cost, int(xe - half), int(xe + half), xe))
    xx = np.arange(w)[None, :]
    parts = []
    prev = np.zeros(y1 - y0, dtype=np.int64)
    for j in range(k):
        nxt = cuts[j] if j < k - 1 else np.full(y1 - y0, w)
        cell = np.zeros_like(region)
        cell[y0:y1] = (xx >= prev[:, None]) & (xx < nxt[:, None])
        parts.append(cell & region)
        prev = nxt
    return parts


# ---------------------------------------------------------------- figures
def components(m: np.ndarray, region: np.ndarray, grow: int, min_area: float) -> tuple[np.ndarray, list[dict]]:
    """太らせたマスク（領域の中だけ）の連結成分。元のマスクの画素だけを持つ。"""
    grown = ndimage.binary_dilation(m, iterations=grow) & region if grow > 0 else m
    lab, n = ndimage.label(grown, structure=EIGHT)
    lab = np.where(m, lab, 0)
    if not n:
        return lab, []
    idx = np.arange(1, n + 1)
    areas = ndimage.sum(m, lab, index=idx)
    boxes = ndimage.find_objects(lab)
    out = []
    for i, a, sl in zip(idx, areas, boxes):
        if sl is None or a < min_area:
            continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        fill = a / max(1, (y1 - y0) * (x1 - x0))
        if fill < 0.05 and (y1 - y0 > m.shape[0] * 0.4 or x1 - x0 > m.shape[1] * 0.4):
            continue  # 中が空の大きな枠
        out.append({"labels": [int(i)], "area": float(a), "box": (y0, y1, x0, x1),
                    "cx": (x0 + x1) / 2, "cy": (y0 + y1) / 2})
    out.sort(key=lambda b: -b["area"])
    return lab, out


def box_gap(p: tuple, e: tuple) -> float:
    py0, py1, px0, px1 = p
    ey0, ey1, ex0, ex1 = e
    dx = max(0, max(px0, ex0) - min(px1, ex1))
    dy = max(0, max(py0, ey0) - min(py1, ey1))
    return (dx * dx + dy * dy) ** 0.5


def merge_box(a: tuple, b: tuple) -> tuple:
    return (min(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3]))


def _v_overlap(box: tuple, majors: list[dict]) -> float:
    """box の高さのうち、姿たちの縦の範囲と重なる割合。"""
    y0 = min(m["box"][0] for m in majors)
    y1 = max(m["box"][1] for m in majors)
    return max(0, min(y1, box[1]) - max(y0, box[0])) / max(1, box[1] - box[0])


def figures_in(comps: list[dict], need: int, reach: float) -> list[dict]:
    """塊を「姿」と「付属物」に分ける。姿を左から順に返す（付属物はいちばん近い姿にまとめる）。"""
    if not comps:
        return []
    majors = [dict(c) for c in comps[:need]]
    small = min(c["area"] for c in majors)
    rest = []
    for c in comps[need:]:
        g = min(box_gap(m["box"], c["box"]) for m in majors)
        same_row = _v_overlap(c["box"], majors) >= 0.5
        if same_row and ((g > reach and c["area"] >= 0.15 * small) or c["area"] >= 0.4 * small):
            majors.append(dict(c))  # 大きめの別の塊 = 余分に描かれた姿
        else:
            rest.append(c)
    for c in rest:
        near = min(majors, key=lambda m: box_gap(m["box"], c["box"]))
        if box_gap(near["box"], c["box"]) <= reach:
            near["labels"] = near["labels"] + c["labels"]
            near["box"] = merge_box(near["box"], c["box"])
            near["area"] += c["area"]
    for m in majors:
        y0, y1, x0, x1 = m["box"]
        m["cx"], m["cy"] = (x0 + x1) / 2, (y0 + y1) / 2
    return sorted(majors, key=lambda m: m["cx"])


def pick(figs: list[dict], need: int) -> list[dict]:
    """余分な姿があるとき、使う姿を選ぶ（左端と右端、3 つなら真ん中も）。"""
    if len(figs) <= need:
        return figs
    if need == 1:
        return [max(figs, key=lambda f: f["area"])]
    big = max(f["area"] for f in figs)
    cand = [f for f in figs if f["area"] >= 0.08 * big]  # ごく小さな塊は姿とみなさない
    cand = cand if len(cand) >= need else figs
    if need == 2:
        return [cand[0], cand[-1]]
    mid = cand[1:-1]
    return [cand[0], mid[len(mid) // 2], cand[-1]]


def row_masks(mask: np.ndarray, region: np.ndarray, need: int, grow: int, reach: float,
              min_area: float, warn: list[str], tag: str) -> list[np.ndarray]:
    """1 段（領域）から need 個の姿のマスクを左から順に返す。"""
    m = mask & region
    lab, comps = components(m, region, grow, min_area)
    figs = figures_in(comps, need, reach)
    if len(figs) > need:
        warn.append(f"{tag}: 姿が {len(figs)} 個（{need} 個のはず）-> 端から選ぶ")
        figs = pick(figs, need)
    if len(figs) == need:
        return [np.isin(lab, f["labels"]) for f in figs]
    # 足りない: 触れている姿をシームで割る
    warn.append(f"{tag}: 姿が {len(figs)} 個（{need} 個のはず）-> シームで割る")
    out = []
    for cell in split_cols(mask, region, need):
        cm = mask & cell
        clab, cc = components(cm, cell, grow, min_area)
        f = figures_in(cc, 1, reach)
        out.append(np.isin(clab, f[0]["labels"]) if f else np.zeros_like(mask))
    return out


# ---------------------------------------------------------------- sprite
def quantized(rgb: np.ndarray, m: np.ndarray, colors: int) -> tuple[np.ndarray, np.ndarray]:
    """姿の範囲だけを切り出して減色する（大きさを変えて何度でも縮小できるように）。"""
    y0, y1, x0, x1 = px.bbox(m)
    return px.quantize(rgb[y0:y1, x0:x1], m[y0:y1, x0:x1], colors)


def pixel_sprite(q: tuple[np.ndarray, np.ndarray], size: int, max_h: int, coverage: float, dark_bias: float) -> Image.Image:
    """size × min(size, max_h) ドットの台紙に、絵をめいっぱい収めて下寄せで置き、2 倍にする。"""
    idx, pal = q
    h = min(size, max_h) if max_h else size
    sprite = px.mode_downscale(idx, pal, size, coverage, dark_bias, height=h)
    sprite, pal = px.outline(sprite, pal)
    return px.to_image(sprite, pal).resize((size * 2, h * 2), Image.NEAREST)


def check(masks: list[list[np.ndarray]], ids: list[str], warn: list[str]) -> None:
    """正面と背面の大きさ、進化の順の大きさを確かめる。"""
    hs = [[(px.bbox(m)[1] - px.bbox(m)[0]) if m.any() else 0 for m in row] for row in masks]
    for i, sid in enumerate(ids):
        f, b = hs[0][i], hs[1][i]
        if f and b and not (0.6 <= f / b <= 1.67):
            warn.append(f"{sid}: 正面と背面の高さが違いすぎる ({f} / {b})")
    for i in range(1, len(ids)):
        if hs[0][i] and hs[0][i - 1] and hs[0][i] < 0.8 * hs[0][i - 1]:
            warn.append(f"{ids[i]}: 前の段階より小さい ({hs[0][i]} < {hs[0][i - 1]})")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("outdir", type=pathlib.Path)
    ap.add_argument("--ids", required=True)
    ap.add_argument("--sizes", required=True, help="正面の台紙の大きさ（ドット。種族ごとにカンマ区切り）")
    ap.add_argument("--back-sizes", default="", help="背面の台紙の大きさ（省略時は --sizes）")
    ap.add_argument("--big-sizes", default="", help="強い個体用の正面（_front_big）の大きさ。0 は作らない")
    ap.add_argument("--max-h", type=int, default=0, help="正面の台紙の高さの上限（ドット。0 は上限なし）")
    ap.add_argument("--back-max-h", type=int, default=0, help="背面の台紙の高さの上限")
    ap.add_argument("--colors", type=int, default=16)
    ap.add_argument("--coverage", type=float, default=0.4)
    ap.add_argument("--dark-bias", type=float, default=1.6)
    ap.add_argument("--key-threshold", type=float, default=150.0)
    ap.add_argument("--grow", type=int, default=8, help="塊をまとめるために太らせる画素数")
    ap.add_argument("--debug", type=pathlib.Path)
    a = ap.parse_args()

    ids = [s for s in a.ids.split(",") if s]
    n = len(ids)
    def size_list(text: str, default: list[int]) -> list[int]:
        v = [int(t) for t in text.split(",") if t] if text else default
        if len(v) != n:
            sys.exit("--sizes / --back-sizes / --big-sizes の数が --ids と合いません")
        return v

    sizes = size_list(a.sizes, [])
    back_sizes = size_list(a.back_sizes, sizes)
    big_sizes = size_list(a.big_sizes, [0] * n)
    img = Image.open(a.input)
    rgb, mask = px.alpha_mask(img, a.key_threshold)
    mask = ndimage.binary_opening(mask, iterations=1)
    mask, nlines = remove_lines(mask, rgb)
    mask = ndimage.binary_opening(mask, iterations=1)
    warn: list[str] = []
    if nlines:
        warn.append(f"格子の線・枠を {nlines} 本消した")
    reach = max(24.0, min(mask.shape) * 0.06)
    min_area = mask.size * 0.0002
    everything = np.ones_like(mask)
    if n == 1:
        pair = row_masks(mask, everything, 2, a.grow, reach, min_area, warn, "front/back")
        masks = [[pair[0]], [pair[1]]]
    else:
        top, bottom = split_rows(mask)
        masks = [row_masks(mask, top, n, a.grow, reach, min_area, warn, "上の段（正面）"),
                 row_masks(mask, bottom, n, a.grow, reach, min_area, warn, "下の段（背面）")]
    check(masks, ids, warn)

    a.outdir.mkdir(parents=True, exist_ok=True)
    for r, view in enumerate(("front", "back")):
        for i, sid in enumerate(ids):
            m = masks[r][i]
            outs = [(f"{sid}_{view}.png", sizes[i] if r == 0 else back_sizes[i], a.max_h if r == 0 else a.back_max_h)]
            if r == 0 and big_sizes[i]:
                outs.append((f"{sid}_front_big.png", big_sizes[i], a.max_h))
            if m.sum() < 50:
                print(f"{sid}_{view}: 絵が見つかりません", file=sys.stderr)
                for name, _, _ in outs:
                    (a.outdir / name).unlink(missing_ok=True)
                continue
            q = quantized(rgb, m, a.colors)
            for name, size, max_h in outs:
                pixel_sprite(q, size, max_h, a.coverage, a.dark_bias).save(a.outdir / name)
    print(f"{a.input.name}: {n} 種族 -> {a.outdir}")
    for w in warn:
        print(f"  WARN {a.input.name}: {w}")
    if a.debug:
        dbg = img.convert("RGB").copy()
        # 抜いた背景を暗くして、使う画素を見やすくする
        arr = np.array(dbg)
        used = np.zeros_like(mask)
        for row in masks:
            for m in row:
                used |= m
        arr[~used] = (arr[~used] * 0.45).astype(np.uint8)
        dbg = Image.fromarray(arr)
        d = ImageDraw.Draw(dbg)
        for r in range(2):
            for i, m in enumerate(masks[r]):
                if m.sum() == 0:
                    continue
                y0, y1, x0, x1 = px.bbox(m)
                d.rectangle([x0, y0, x1, y1], outline=(0, 255, 0) if r == 0 else (0, 128, 255), width=4)
                d.text((x0 + 6, y0 + 6), f"{ids[i]} {'F' if r == 0 else 'B'}", fill=(255, 255, 255))
        a.debug.parent.mkdir(parents=True, exist_ok=True)
        dbg.save(a.debug)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""つれあるき（フィールドで主人公のうしろを歩く 手持ちの先頭）の小さな絵を、戦闘の絵と同じ元画像から作る。

AI で新しく描かない。戦闘の絵を作った 系統ごとの元画像（art/monsters/raw/mon_*.webp ほか）を、
monster_sheet.py と同じ手順（背景を抜く → 姿を切り分ける → 減色 → 多数決で縮小 → 輪郭）で、
フィールドの人と同じ密度（1 ドット = 画面 1 px、人の絵は 32×48）の小さな格子に縮める。
画面で拡大・縮小しないので、ドットは くっきりしたまま。

大きさ（サイズクラス → 台紙の高さ。上下 1 ドットの余白を のぞいた 22〜52 ドットが 絵の高さの上限。
横は 1.25 倍まで広がってよい。src/data/sizes.ts のクラスを使う）:
  XS 24 / S 30 / M 36 / L 42 / XL 48 / XXL 54 （1 マスは 32。主人公の背たけは 約 44）

1 種族 1 枚の横ならびのシート public/sprites/follow/<id>.png（コマの大きさは 種族ごと。幅 = 6 コマ）:
  0 下向き（正面）  1 下向きの一歩（下の方を 1 段つめて ちぢめた絵）
  2 上向き（背面）  3 上向きの一歩
  4 横向き（正面の絵を 左向きに そろえたもの。右向きは 画面で 左右反転）  5 横向きの一歩
足元（いちばん下の不透明な行）は コマの いちばん下。左右は コマの真ん中。

正面の絵は ななめ前を向いている。左右どちらを向いているかは 絵ごとに ちがうので、右を向いている種族を
FRONT_FACES_RIGHT に書いておき（全種族の正面を ならべて 目で見て決めた）、その種族だけ 横向きのコマで 左右反転する。

使い方:
  tools/pixelize/build_follow.sh   （種族と大きさの JSON の書き出し → これ → 確認用の一覧）
  follow_sprites.py tmp/species.json tmp/sizes.json art/monsters/raw public/sprites/follow [--only a,b] [--contact art/monsters/follow_contact.png]
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "tools/gen"))
import monster_sheet as ms  # noqa: E402
import pixelize as px  # noqa: E402
from monster_art import PILOT_RAW, find_raw, job_name, lines_of  # noqa: E402

# サイズクラス → 台紙の高さ（画面 px = ドット）
FOLLOW_H = {"XS": 24, "S": 30, "M": 36, "L": 42, "XL": 48, "XXL": 54}
WIDE = 1.25
FRAMES = 6
# 正面の絵が 右を向いている種族（頭・くちばしが右、しっぽが左）。ほかは 左向きか、ほぼ真正面
FRONT_FACES_RIGHT = {
    "pachahashi", "namihashi", "chunpi", "kanoko", "tsuruhashigi", "tsurugiuo", "tekage", "sebira", "nagakubi",
    "kodairyu", "ankoro", "yamianko", "shinkaiou", "kumotatsu",
    # ミハテ地方（v2）
    "hikoro", "susurou", "hariko", "namibari", "hanekoma", "hitsujigumo", "hitsujigumo_hizakari",
    "hitsujigumo_kosame", "tobiko", "yagori_mihate",
    # ミハテ地方 第 2 幕
    "soriko",
    # 第 1 幕と なかほど（speciesMihateAct1.ts）
    "kagiwake",
    # 第 3 幕と クリア後（speciesMihateAct3.ts）
    "moyamushi", "takaneko", "kokiba", "nagakiba", "hiratsuno", "ishibumi",
}


def figure_masks(raw: pathlib.Path, n: int) -> tuple[np.ndarray, list[list[np.ndarray]], list[str]]:
    """monster_sheet.main と同じ手順で、[正面の段, 背面の段] の姿のマスクを返す。"""
    img = Image.open(raw)
    rgb, mask = px.alpha_mask(img, 150.0)
    mask = ndimage.binary_opening(mask, iterations=1)
    mask, _ = ms.remove_lines(mask, rgb)
    mask = ndimage.binary_opening(mask, iterations=1)
    warn: list[str] = []
    reach = max(24.0, min(mask.shape) * 0.06)
    min_area = mask.size * 0.0002
    if n == 1:
        pair = ms.row_masks(mask, np.ones_like(mask), 2, 8, reach, min_area, warn, "front/back")
        return rgb, [[pair[0]], [pair[1]]], warn
    top, bottom = ms.split_rows(mask)
    return rgb, [ms.row_masks(mask, top, n, 8, reach, min_area, warn, "front"),
                 ms.row_masks(mask, bottom, n, 8, reach, min_area, warn, "back")], warn


def small(rgb: np.ndarray, m: np.ndarray, h: int, w: int, colors: int) -> np.ndarray:
    """姿を h × w の台紙に 縦横比を保って収め（下寄せ）、多数決で縮めて輪郭を付けた RGBA 配列。"""
    idx, pal = ms.quantized(rgb, m, colors)
    sprite = px.mode_downscale(idx, pal, w, 0.42, 2.0, height=h)
    sprite, pal = px.outline(sprite, pal)
    return np.array(px.to_image(sprite, pal))


def squash(a: np.ndarray) -> np.ndarray:
    """一歩のコマ: 姿の下から 3 割あたりの 1 行を抜いて、上を 1 ドット下げる（足元は そのまま）。"""
    rows = np.nonzero(a[..., 3].any(1))[0]
    if len(rows) < 6:
        return a.copy()
    top, bot = rows[0], rows[-1]
    cut = bot - max(1, int((bot - top) * 0.3))
    out = np.zeros_like(a)
    out[cut + 1:] = a[cut + 1:]
    out[top + 1:cut + 1] = a[top:cut]
    return out


def sheet_for(front: np.ndarray, back: np.ndarray, face: str) -> Image.Image:
    """6 コマのシート。コマは 両方の絵が入る いちばん小さい大きさ（足元を下に そろえる）。"""
    side = front[:, ::-1] if face == "right" else front
    frames = [front, squash(front), back, squash(back), side, squash(side)]
    # 中身の範囲（左右は真ん中を保つ。台紙の幅は偶数）
    op = np.zeros(front.shape[:2], dtype=bool)
    for f in frames:
        op |= f[..., 3] > 0
    ys = np.nonzero(op.any(1))[0]
    xs = np.nonzero(op.any(0))[0]
    cx = front.shape[1] // 2
    half = max(cx - xs[0], xs[-1] + 1 - cx)
    x0, x1 = cx - half, cx + half
    fh, fw = ys[-1] + 1 - ys[0], x1 - x0
    out = Image.new("RGBA", (fw * FRAMES, fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(Image.fromarray(np.ascontiguousarray(f[ys[0]:ys[-1] + 1, x0:x1]), "RGBA"), (i * fw, 0))
    return out


def build_line(job: tuple) -> tuple[list[tuple[str, str, str]], list[str]]:
    """1 枚の元画像から、ids のうち want に入っている種族のシートを書き出す。"""
    raw, ids, want, sizes, outdir, colors = job
    rgb, masks, warn = figure_masks(pathlib.Path(raw), len(ids))
    made = []
    for i, sid in enumerate(ids):
        if sid not in want:
            continue
        fm, bm = masks[0][i], masks[1][i]
        if fm.sum() < 50 or bm.sum() < 50:
            warn.append(f"{sid}: 絵が見つかりません")
            continue
        h = FOLLOW_H[sizes[sid]["cls"]]
        w = 2 * int(round(h * WIDE / 2))
        face = "right" if sid in FRONT_FACES_RIGHT else "left"
        front = small(rgb, fm, h, w, colors)
        back = small(rgb, bm, h, w, colors)
        sheet_for(front, back, face).save(pathlib.Path(outdir) / f"{sid}.png")
        made.append((sid, sizes[sid]["cls"], face))
    return made, [f"{pathlib.Path(raw).name}: {w_}" for w_ in warn]


# ---------------------------------------------------------------- 確認用の一覧
def contact(species: list[dict], sizes: dict, outdir: pathlib.Path, out: pathlib.Path, player: pathlib.Path) -> None:
    """全種族を 図鑑の順に 2 倍で並べる（下・一歩・上・左・右）。左端に 1 マスの枠と主人公（大きさの目安）。"""
    z, width, gap = 2, 1600, 8
    pl = Image.open(player).convert("RGBA").crop((32, 0, 64, 48))
    pl = pl.resize((pl.width * z, pl.height * z), Image.NEAREST)
    items = []
    for s in sorted(species, key=lambda s: s["num"]):
        p = outdir / f"{s['id']}.png"
        frames = []
        if p.exists():
            im = Image.open(p).convert("RGBA")
            fw = im.width // FRAMES
            for i in (0, 1, 2, 4):
                frames.append(im.crop((i * fw, 0, (i + 1) * fw, im.height)))
            frames.append(frames[-1].transpose(Image.FLIP_LEFT_RIGHT))
            frames = [f.resize((f.width * z, f.height * z), Image.NEAREST) for f in frames]
        w = 32 * z + 6 + sum(f.width + 4 for f in frames) if frames else 32 * z + 80
        items.append((f"{s['num']:03d} {s['id']} {sizes[s['id']]['cls']}", frames, w))
    rows: list[list] = [[]]
    x = 0
    for it in items:
        if rows[-1] and x + it[2] > width:
            rows.append([])
            x = 0
        rows[-1].append(it)
        x += it[2] + gap
    row_h = 60 * z + 20
    sheet = Image.new("RGBA", (width, len(rows) * row_h + 4), (120, 168, 104, 255))
    d = ImageDraw.Draw(sheet)
    for r, row in enumerate(rows):
        x, top = 4, r * row_h + 2
        base = top + row_h - 6
        for label, frames, w in row:
            d.rectangle([x - 2, top, x + w - 2, base + 3], outline=(90, 130, 80, 255))
            d.text((x + 1, top + 2), label, fill=(16, 24, 16, 255))
            d.rectangle([x, base - 32 * z, x + 32 * z - 1, base - 1], outline=(96, 144, 88, 255))
            sheet.paste(pl, (x, base - 2 * z - pl.height), pl)
            xx = x + 32 * z + 6
            if not frames:
                d.text((xx, top + 40), "MISSING", fill=(200, 0, 0, 255))
            for f in frames:
                cx = xx + f.width // 2
                d.rectangle([cx - 12 * z // 2 - 4, base - 6, cx + 12 * z // 2 + 4, base - 1], fill=(88, 124, 78, 255))
                sheet.paste(f, (xx, base - 3 * z - f.height), f)
                xx += f.width + 4
            x += w + gap
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("species", type=pathlib.Path)
    ap.add_argument("sizes", type=pathlib.Path)
    ap.add_argument("rawdir", type=pathlib.Path)
    ap.add_argument("outdir", type=pathlib.Path)
    ap.add_argument("--only", default="")
    ap.add_argument("--colors", type=int, default=14)
    ap.add_argument("--jobs", type=int, default=4)
    ap.add_argument("--contact", type=pathlib.Path)
    a = ap.parse_args()
    species = json.loads(a.species.read_text())
    sizes = json.loads(a.sizes.read_text())
    only = {s for s in a.only.split(",") if s}
    a.outdir.mkdir(parents=True, exist_ok=True)
    # 分岐する系統は、たねの姿を 最初の 1 枚から取る（build_monsters.sh と同じ）
    taken: set[str] = set()
    jobs = []
    for ln in lines_of(species):
        ids = [s["id"] for s in ln]
        want = [i for i in ids if i not in taken and (not only or i in only)]
        taken.update(ids)
        if not want:
            continue
        raw = find_raw(a.rawdir, job_name(ln))
        if not raw and job_name(ln) in PILOT_RAW:
            raw = ROOT / PILOT_RAW[job_name(ln)]
        if not raw:
            print(f"{job_name(ln)}: 元画像がありません", file=sys.stderr)
            continue
        jobs.append((str(raw), ids, want, sizes, str(a.outdir), a.colors))
    made = []
    with ProcessPoolExecutor(max_workers=a.jobs) as ex:
        for m, warn in ex.map(build_line, jobs):
            made += m
            for w in warn:
                print("  WARN", w)
    faces = {f: sum(1 for _, _, x in made if x == f) for f in ("left", "right")}
    print(f"{len(made)} 種族 -> {a.outdir}（正面の向き: 左 {faces['left']}・右 {faces['right']}）")
    missing = [s["id"] for s in species if not (a.outdir / f"{s['id']}.png").exists()]
    if missing:
        print("絵の無い種族:", ",".join(missing), file=sys.stderr)
    if a.contact:
        contact(species, sizes, a.outdir, a.contact, ROOT / "public/sprites/field/player.png")
        print("一覧 ->", a.contact)


if __name__ == "__main__":
    main()

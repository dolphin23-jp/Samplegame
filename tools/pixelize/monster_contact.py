#!/usr/bin/env python3
"""モンスターの絵の確認用の一覧（art/monsters/contact_*.png）を作る。どれも戦闘と同じ縮尺（1 ドット = 2 px）で、足元をそろえて並べる。

  contact_01〜05.png       図鑑の順に 30 種ずつ。正面・背面（強い個体の正面があれば それも）とクラス
  contact_size_<クラス>.png クラスごとの正面（同じクラスの中で大きさがそろっているか）
  contact_size_lines.png   進化の系統ごとに 1 行（進化で縮まないか）
  contact_size_lineup.png  全種の正面を クラス→高さの順に半分の縮尺で（図鑑ぜんたいで大きさの順が自然か）

使い方: monster_contact.py tmp/species.json tmp/sizes.json public/sprites/monsters art/monsters
"""
from __future__ import annotations

import json
import pathlib
import sys

from PIL import Image, ImageDraw

BG = (180, 200, 180, 255)
GROUND = (150, 172, 150, 255)
ORDER = ["XS", "S", "M", "L", "XL", "XXL"]


def load(p: str) -> object:
    return json.loads(pathlib.Path(p).read_text())


def sprite(d: pathlib.Path, sid: str, view: str, half: bool = False) -> Image.Image | None:
    p = d / f"{sid}_{view}.png"
    if not p.exists():
        return None
    im = Image.open(p).convert("RGBA")
    return im.resize((im.width // 2, im.height // 2), Image.NEAREST) if half else im


def flow(items: list[tuple[str, list[Image.Image]]], width: int, gap: int = 10, label_h: int = 12) -> Image.Image:
    """(ラベル, 絵の列) を左から詰めて並べる。行ごとに足元をそろえ、地面の線を引く。"""
    rows: list[list[tuple[str, list[Image.Image], int]]] = [[]]
    x = 0
    for label, ims in items:
        w = max(sum(i.width for i in ims) + 4 * (len(ims) - 1), 7 * len(label))
        if rows[-1] and x + w > width:
            rows.append([])
            x = 0
        rows[-1].append((label, ims, w))
        x += w + gap
    heights = [max((max((i.height for i in ims), default=0) for _, ims, _ in r), default=0) + label_h + 8 for r in rows]
    sheet = Image.new("RGBA", (width, sum(heights)), BG)
    d = ImageDraw.Draw(sheet)
    y = 0
    for r, rh in zip(rows, heights):
        base = y + rh - 4
        d.rectangle([0, base, width, base + 3], fill=GROUND)
        x = 0
        for label, ims, w in r:
            d.text((x + 2, y + 1), label, fill=(0, 0, 0))
            xx = x
            for im in ims:
                sheet.paste(im, (xx, base - im.height), im)
                xx += im.width + 4
            x += w + gap
        y += rh
    return sheet


def lines_of(species: list[dict]) -> list[list[str]]:
    nxt = {s["id"]: [e.get("to") for e in s.get("evo") or []] for s in species}
    roots = [s["id"] for s in species if not s.get("prevo")]
    out = []

    def walk(path: list[str]) -> None:
        ch = [t for t in nxt.get(path[-1], []) if t]
        if not ch:
            out.append(path)
        for t in ch:
            walk(path + [t])

    for r in roots:
        walk([r])
    return out


def main() -> None:
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    species = load(sys.argv[1])
    sizes = load(sys.argv[2])
    sdir, out = pathlib.Path(sys.argv[3]), pathlib.Path(sys.argv[4])
    out.mkdir(parents=True, exist_ok=True)
    num = {s["id"]: s["num"] for s in species}
    height = {s["id"]: s["dex"]["height"] for s in species}

    def tag(sid: str) -> str:
        return f"{num[sid]:03d} {sid} {sizes[sid]['cls']}"

    # 図鑑の順（正面・背面・強い個体の正面）
    ids = [s["id"] for s in species]
    for page in range(0, len(ids), 30):
        items = []
        for sid in ids[page:page + 30]:
            ims = [im for im in (sprite(sdir, sid, v) for v in ("front", "back", "front_big")) if im]
            items.append((tag(sid), ims))
        p = out / f"contact_{page // 30 + 1:02d}.png"
        flow(items, 2400).save(p)
        print(p)
    # クラスごと
    for c in ORDER:
        items = [(tag(sid), [sprite(sdir, sid, "front")]) for sid in ids if sizes[sid]["cls"] == c]
        items = [(t, [i for i in ims if i]) for t, ims in items]
        if items:
            p = out / f"contact_size_{c}.png"
            flow(items, 2000).save(p)
            print(p)
    # 系統ごと（進化で縮まないか）
    items = []
    for ln in lines_of(species):
        if len(ln) < 2:
            continue
        ims = [im for im in (sprite(sdir, sid, "front") for sid in ln) if im]
        items.append((" > ".join(f"{sid} {sizes[sid]['cls']}" for sid in ln), ims))
    p = out / "contact_size_lines.png"
    flow(items, 2400, gap=24).save(p)
    print(p)
    # 全種を大きさの順に（半分の縮尺）
    order = sorted(ids, key=lambda sid: (ORDER.index(sizes[sid]["cls"]), height[sid], num[sid]))
    items = [(f"{num[sid]:03d}", [sprite(sdir, sid, "front", half=True)]) for sid in order]
    items = [(t, [i for i in ims if i]) for t, ims in items]
    p = out / "contact_size_lineup.png"
    flow(items, 1800, gap=6).save(p)
    print(p)


if __name__ == "__main__":
    main()

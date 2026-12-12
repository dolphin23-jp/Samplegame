#!/usr/bin/env python3
"""TrueType のドットフォントを、ゲーム用の文字画像（アトラス PNG）と対応表 JSON に変換する。

採用フォント: DotGothic16（16 ドットのゴシック体ドットフォント）
  配布元: https://github.com/google/fonts/tree/main/ofl/dotgothic16
  ライセンス: SIL Open Font License 1.1（public/fonts/DotGothic16-OFL.txt）

16px ちょうどで、アンチエイリアスなし（1 ビット）で描くと、ドットが画素にきっちり乗る。
全角は 16 ドット幅、半角は 8 ドット幅。セルは 16×18（ベースラインは上から 15 ドット目）。

使い方: build_font16.py PATH/TO/DotGothic16-Regular.ttf PATH/TO/OFL.txt
出力:   public/fonts/dotgothic16.png, public/fonts/dotgothic16.json, public/fonts/DotGothic16-OFL.txt
"""
import argparse
import json
import pathlib
import shutil

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

SIZE, CELL_W, CELL_H, BASELINE, COLS = 16, 16, 18, 15, 128


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ttf", type=pathlib.Path)
    ap.add_argument("license", type=pathlib.Path)
    ap.add_argument("--out", type=pathlib.Path, default=pathlib.Path("public/fonts"))
    a = ap.parse_args()

    cmap = TTFont(a.ttf).getBestCmap()
    font = ImageFont.truetype(str(a.ttf), SIZE)
    chars, narrow = [], []
    for cp in sorted(cmap):
        if cp < 0x20 or cp > 0xFFFF or 0x7F <= cp < 0xA0:
            continue
        ch = chr(cp)
        adv = font.getlength(ch)
        if adv not in (8, 16):
            continue  # 結合文字など（幅 0）は使わない
        chars.append(ch)
        if adv == 8:
            narrow.append(ch)
    rows = (len(chars) + COLS - 1) // COLS
    atlas = Image.new("1", (COLS * CELL_W, rows * CELL_H), 0)
    d = ImageDraw.Draw(atlas)
    d.fontmode = "1"
    for i, ch in enumerate(chars):
        cx, cy = (i % COLS) * CELL_W, (i // COLS) * CELL_H
        d.text((cx, cy + BASELINE), ch, font=font, fill=1, anchor="ls")
    a.out.mkdir(parents=True, exist_ok=True)
    la = Image.merge("LA", (Image.new("L", atlas.size, 255), atlas.convert("L")))
    la.save(a.out / "dotgothic16.png", optimize=True)
    meta = {"cellW": CELL_W, "cellH": CELL_H, "cols": COLS, "narrowAdvance": 8,
            "chars": "".join(chars), "narrow": "".join(narrow)}
    (a.out / "dotgothic16.json").write_text(json.dumps(meta, ensure_ascii=False))
    shutil.copy(a.license, a.out / "DotGothic16-OFL.txt")
    print(f"{len(chars)} glyphs ({len(narrow)} narrow) -> {a.out}/dotgothic16.png {la.size}")


if __name__ == "__main__":
    main()

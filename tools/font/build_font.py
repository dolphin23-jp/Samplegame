#!/usr/bin/env python3
"""BDF ビットマップフォントを、ゲーム用の文字画像（アトラス PNG）と対応表 JSON に変換する。

採用フォント: k8x12L（8×12 ドット、JIS 第1・第2水準）
  配布元: https://littlelimit.net/k8x12.htm （k8x12_bdf_2021-05-05.zip）
  ライセンス: 自由に利用・複製・再配布可（public/fonts/k8x12-LICENSE.txt）

使い方: build_font.py PATH/TO/k8x12_bdf.zip [--variant k8x12L]
出力:   public/fonts/k8x12.png, public/fonts/k8x12.json
"""
import argparse
import json
import pathlib
import zipfile

from PIL import Image

CELL_W, CELL_H, COLS, ASCENT = 8, 12, 128, 10


def parse_bdf(text: str):
    glyphs = []
    for blk in text.split("STARTCHAR")[1:]:
        enc = dw = bbx = None
        rows, in_bitmap = [], False
        for line in blk.splitlines():
            if line.startswith("ENCODING"):
                enc = int(line.split()[1])
            elif line.startswith("DWIDTH"):
                dw = int(line.split()[1])
            elif line.startswith("BBX"):
                bbx = tuple(map(int, line.split()[1:]))
            elif line.startswith("BITMAP"):
                in_bitmap = True
            elif line.startswith("ENDCHAR"):
                break
            elif in_bitmap:
                rows.append(int(line, 16))
        if enc is not None and enc >= 32:
            glyphs.append((enc, dw, bbx, rows))
    return glyphs


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("zip", type=pathlib.Path)
    ap.add_argument("--variant", default="k8x12L")
    ap.add_argument("--out", type=pathlib.Path, default=pathlib.Path("public/fonts"))
    a = ap.parse_args()

    z = zipfile.ZipFile(a.zip)
    glyphs = parse_bdf(z.read(f"{a.variant}.bdf").decode("latin-1"))
    rows_n = (len(glyphs) + COLS - 1) // COLS
    atlas = Image.new("LA", (COLS * CELL_W, rows_n * CELL_H), (0, 0))
    px = atlas.load()
    chars, narrow = [], []
    for i, (enc, dw, (w, h, xoff, yoff), bitmap) in enumerate(glyphs):
        cx, cy = (i % COLS) * CELL_W, (i // COLS) * CELL_H
        top = ASCENT - (yoff + h)
        for r, bits in enumerate(bitmap):
            for c in range(w):
                if bits & (0x80 << (8 * ((w - 1) // 8))) >> c:
                    x, y = cx + xoff + c, cy + top + r
                    if 0 <= x - cx < CELL_W and 0 <= y - cy < CELL_H:
                        px[x, y] = (255, 255)
        ch = chr(enc)
        chars.append(ch)
        if dw != CELL_W:
            narrow.append(ch)
    a.out.mkdir(parents=True, exist_ok=True)
    atlas.save(a.out / "k8x12.png", optimize=True)
    meta = {"cellW": CELL_W, "cellH": CELL_H, "cols": COLS, "narrowAdvance": 4,
            "chars": "".join(chars), "narrow": "".join(narrow)}
    (a.out / "k8x12.json").write_text(json.dumps(meta, ensure_ascii=False))
    lic = z.read("k8x12.txt")
    try:
        lic_text = lic.decode("utf-8")
    except UnicodeDecodeError:
        lic_text = lic.decode("cp932")
    (a.out / "k8x12-LICENSE.txt").write_text(lic_text)
    print(f"{len(glyphs)} glyphs -> {a.out}/k8x12.png ({atlas.size[0]}x{atlas.size[1]})")


if __name__ == "__main__":
    main()

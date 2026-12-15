"""モンスターの 正面の 絵を 1 枚に まとめる（図鑑ページ用）。
python3 tools/dex/atlas.py <絵の フォルダ> <出力 png> <id ...>  → 列の 数を 出す"""
import os
import sys

from PIL import Image

src, out, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
C, cols = 120, 16
rows = (len(ids) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * C, rows * C), (0, 0, 0, 0))
for i, sid in enumerate(ids):
    p = os.path.join(src, f'{sid}_front.png')
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGBA')
    if im.size != (C, C):
        im = im.resize((C, C), Image.NEAREST)
    sheet.paste(im, ((i % cols) * C, (i // cols) * C))
sheet.save(out, optimize=True)
print(cols)

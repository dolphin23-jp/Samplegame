"""攻略ページの ちずで つかう フィールドの 絵を 1 枚に まとめる（手もとの 版 npm run wiki 用）。
python3 tools/wiki/fieldatlas.py <public/sprites/field> <出力 png> <名前 ...>  → 位置の 表（JSON）を 出す
 - tex_*（地面の 絵 256×256）・建物・置き物・木・草むらは 半分の 大きさ（表の さいごの 数 0.5）
 - chars/*（歩く 絵）は 立ち すがたの 4 コマ（した・ひだり・みぎ・うえ）を そのままの 大きさで
"""
import json
import os
import sys

from PIL import Image

src, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
ROW = [1, 4, 7, 10]  # 立ちの コマ（した・ひだり・みぎ・うえ）
items = []
for n in dict.fromkeys(names):
    p = os.path.join(src, n + '.png')
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGBA')
    base = os.path.basename(n)
    if n.startswith('chars/') or n in ('player', 'npc1'):
        strip = Image.new('RGBA', (128, 48), (0, 0, 0, 0))
        for i, f in enumerate(ROW):
            strip.paste(im.crop((f * 32, 0, f * 32 + 32, 48)), (i * 32, 0))
        items.append((n, strip, 1))
    else:
        k = 0.5
        w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
        # 地面の 絵は なめらかに（ならべても つぎめが 出ない 大きさ）、ドット絵は ぼかさずに
        im = im.resize((w, h), Image.BOX if base.startswith('tex_') else Image.NEAREST)
        items.append((n, im, k))
# 高い じゅんに 棚に つめる
items.sort(key=lambda t: -t[1].height)
W = 1024
x = y = rowh = 0
pos = {}
for n, im, k in items:
    if x + im.width > W:
        x, y, rowh = 0, y + rowh + 1, 0
    pos[n] = (x, y, im.width, im.height, k)
    x += im.width + 1
    rowh = max(rowh, im.height)
sheet = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
for n, im, k in items:
    sheet.paste(im, pos[n][:2])
# webp（ロスレス）なら png より 3わり ほど ちいさい。 絵は かわらない
if out.endswith('.webp'):
    sheet.save(out, lossless=True, method=6)
else:
    sheet.save(out, optimize=True)
print(json.dumps({'size': [W, y + rowh], 'pos': pos}))

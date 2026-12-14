"""Fill transparent holes that are not connected to the image border (building interiors seen through an open front).

usage: python3 tools/pixelize/fillholes.py IN.png OUT.png   (dark back wall at the top of a hole, warm floor at the bottom)
"""
import sys
from collections import deque
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
w, h = im.size
px = im.load()
outside = [[False] * w for _ in range(h)]
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if px[x, y][3] < 128 and not outside[y][x]:
            outside[y][x] = True; q.append((x, y))
for y in range(h):
    for x in (0, w - 1):
        if px[x, y][3] < 128 and not outside[y][x]:
            outside[y][x] = True; q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < w and 0 <= ny < h and not outside[ny][nx] and px[nx, ny][3] < 128:
            outside[ny][nx] = True; q.append((nx, ny))
holes = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] < 128 and not outside[y][x]]
# 穴の 上は 暗い 奥、下は 床の 色（上から 下へ うすく）
ys = [y for _, y in holes] or [0]
y0, y1 = min(ys), max(ys)
top, bottom = (58, 40, 30), (122, 92, 64)
for x, y in holes:
    t = 0 if y1 == y0 else (y - y0) / (y1 - y0)
    c = tuple(round(a + (b - a) * t) for a, b in zip(top, bottom))
    px[x, y] = c + (255,)
im.save(dst)
print(f'filled {len(holes)} px')

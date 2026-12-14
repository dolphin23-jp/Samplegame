"""不透明な 白っぽい 背景で とどいた 歩く 絵の シートを、外側からの 塗りつぶしで 透明に する
（透明を たのんでも ときどき 紙の ような 背景が つく。キャラの 黒い 輪郭で 塗りが とまる）。
usage: keybg.py INPUT OUTPUT [TOL]（TOL: 背景の 色（四隅の 中央値）からの ちがいの 上限。既定 45）"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, dst = sys.argv[1], sys.argv[2]
tol = int(sys.argv[3]) if len(sys.argv) > 3 else 45
im = np.asarray(Image.open(src).convert('RGBA')).astype(np.int32)
rgb = im[..., :3]
corners = np.concatenate([rgb[:20, :20].reshape(-1, 3), rgb[-20:, -20:].reshape(-1, 3),
                          rgb[:20, -20:].reshape(-1, 3), rgb[-20:, :20].reshape(-1, 3)])
d = np.abs(rgb - np.median(corners, axis=0)).max(-1)
lab, n = ndimage.label(d < tol)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
# 腕と 体の あいだ などの とじた すきま（ある ていど 大きい もの）も 背景の 色なら 抜く
inner = [k for k in range(1, n + 1) if k not in edge]
if inner:
    sizes = ndimage.sum(np.ones_like(lab), lab, index=inner)
    bg |= np.isin(lab, [k for k, a in zip(inner, sizes) if a > 400])
bg |= ndimage.binary_dilation(bg) & (d < 60)  # 縁の うすい にじみ
out = im.astype(np.uint8)
out[..., 3] = np.where(bg, 0, 255)
Image.fromarray(out, 'RGBA').save(dst)

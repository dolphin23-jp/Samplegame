#!/usr/bin/env python3
"""ミハテの 区域ごとの 地面の 絵を コードで 作る（public/sprites/field/tex_<name>.png、256×256。MapDef.groundTex で えらぶ）。
  seagrass・seagrass_dark   トオミじま: しおかぜに さらされた はいみどりの しおくさ（tex_grass・tex_grass_dark の 明るさを ぬりかえる）
  flagstone                 トオミじま: すりへった しきいしの みち（目地に こけ・かけた 石）
  shingle                   トオミじま: はいいろの こいしの はま（うみの きし・石垣の すそ）
  dunegrass・dunegrass_dark ミツケじま: 霧の しまの あおみどりの はまくさ
  alpine_moor               あまのふち・イタダキむら: かぜに さらされた きいろっぽい みじかい 草
  alpine_dark               あまのふち・イタダキむら: こけももいろの ひくい 草と ガレ（こいし）の まだら
  stonestep                 あまのふち・イタダキむら: ひらたい 石を しいた だんだんの みち（目地に 草）
  snowpath                  ネユキ: ふみかためた 雪の みち（あしあと・そりの あと・すこし とけた ところ）
どの 絵も 上下・左右で つながる。乱数の 種は 固定（何度 作っても 同じ 絵）。
使い方: python3 tools/pixelize/look_tex.py
"""
import math
import pathlib
import random

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field"
S = 256


def load(name: str) -> np.ndarray:
    return np.asarray(Image.open(ROOT / f"tex_{name}.png").convert("RGB"), dtype=np.float64)


def lum(a: np.ndarray) -> np.ndarray:
    return a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11


def ramp(v: np.ndarray, stops: list[tuple[float, tuple[int, int, int]]]) -> np.ndarray:
    """0〜1 の 値を 色の 段階に（なめらか）"""
    xs = [s[0] for s in stops]
    out = np.zeros(v.shape + (3,))
    for c in range(3):
        out[..., c] = np.interp(v, xs, [s[1][c] for s in stops])
    return out


def normalize(v: np.ndarray) -> np.ndarray:
    lo, hi = np.percentile(v, 2), np.percentile(v, 98)
    return np.clip((v - lo) / max(1e-6, hi - lo), 0, 1)


def tnoise(cell: int, seed: int) -> np.ndarray:
    """つながる 値ノイズ（256 の 周期）"""
    rng = np.random.default_rng(seed)
    n = S // cell
    g = rng.random((n, n))
    ys, xs = np.mgrid[0:S, 0:S] / cell
    x0 = np.floor(xs).astype(int)
    y0 = np.floor(ys).astype(int)
    tx = xs - x0
    ty = ys - y0
    sx = tx * tx * (3 - 2 * tx)
    sy = ty * ty * (3 - 2 * ty)
    a = g[y0 % n, x0 % n]
    b = g[y0 % n, (x0 + 1) % n]
    c = g[(y0 + 1) % n, x0 % n]
    d = g[(y0 + 1) % n, (x0 + 1) % n]
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy


def fbm(seed: int) -> np.ndarray:
    return tnoise(64, seed) * 0.5 + tnoise(32, seed + 1) * 0.25 + tnoise(16, seed + 2) * 0.15 + tnoise(8, seed + 3) * 0.1


def save(name: str, a: np.ndarray) -> None:
    Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8), "RGB").save(ROOT / f"tex_{name}.png", optimize=True)
    print("tex_" + name)


def recolor(src: str, stops: list[tuple[float, tuple[int, int, int]]], seed: int, mottle: float = 0.08) -> np.ndarray:
    """草の 絵の 明るさ（葉の こまかい もよう）を のこして 色だけ ぬりかえる"""
    v = normalize(lum(load(src)))
    v = np.clip(v + (fbm(seed) - 0.5) * mottle * 2, 0, 1)
    return ramp(v, stops)


def voronoi(n: int, seed: int, jitter: float = 1.0) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """つながる ボロノイ（いちばん 近い 点の 番号・1 番目と 2 番目の きょり）。点は 格子に ゆらぎ"""
    rng = random.Random(seed)
    k = int(math.sqrt(n))
    cell = S / k
    pts = []
    for j in range(k):
        for i in range(k):
            pts.append(((i + 0.5 + (rng.random() - 0.5) * jitter) * cell, (j + 0.5 + (rng.random() - 0.5) * jitter) * cell))
    ys, xs = np.mgrid[0:S, 0:S].astype(np.float64)
    d1 = np.full((S, S), 1e9)
    d2 = np.full((S, S), 1e9)
    idx = np.zeros((S, S), dtype=int)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(xs - px)
        dx = np.minimum(dx, S - dx)
        dy = np.abs(ys - py)
        dy = np.minimum(dy, S - dy)
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < d1
        d2 = np.where(closer, d1, np.minimum(d2, d))
        idx = np.where(closer, i, idx)
        d1 = np.where(closer, d, d1)
    return idx, d1, d2


def stones(n: int, seed: int, base: tuple[int, int, int], spread: float, joint: np.ndarray, gap: float,
           missing: float = 0.0, fill: np.ndarray | None = None) -> np.ndarray:
    """石を しいた 地面（ボロノイの へや = 石。さかいは 目地 joint の 色）。左上を 明るく、右下を 暗く"""
    idx, d1, d2 = voronoi(n, seed)
    rng = np.random.default_rng(seed + 7)
    k = 1 + (rng.random(n) - 0.5) * spread * 2
    hue = (rng.random((n, 3)) - 0.5) * 6
    edge = d2 - d1
    stone = edge > gap
    out = np.zeros((S, S, 3))
    grain = (fbm(seed + 3) - 0.5) * 26 + (np.random.default_rng(seed + 5).random((S, S)) - 0.5) * 8
    for c in range(3):
        out[..., c] = base[c] * k[idx] + hue[idx, c] + grain
    # ふちの ハイライトと 影（となりの 目地を みて）
    up = np.roll(~stone, 1, axis=0) | np.roll(~stone, 1, axis=1)
    dn = np.roll(~stone, -1, axis=0) | np.roll(~stone, -1, axis=1)
    hi = stone & up
    lo = stone & dn & ~hi
    out[hi] = out[hi] * 1.14 + 6
    out[lo] = out[lo] * 0.8
    # かけた 石（ない ところは 目地の 色）
    gone = np.zeros((S, S), dtype=bool)
    if missing > 0:
        drop = np.random.default_rng(seed + 9).random(n) < missing
        gone = drop[idx]
    jm = ~stone | gone
    j = joint if fill is None else np.where(gone[..., None], fill, joint)
    out[jm] = j[jm]
    return out


def seagrass() -> None:
    save("seagrass", recolor("grass", [(0, (50, 62, 56)), (0.35, (88, 104, 90)), (0.7, (122, 134, 110)), (1, (164, 168, 136))], 11))
    a = recolor("grass_dark", [(0, (38, 50, 46)), (0.4, (66, 82, 72)), (0.8, (96, 108, 90)), (1, (126, 132, 108))], 12)
    # しおに さらされた こいし
    rng = np.random.default_rng(13)
    for _ in range(160):
        x, y = rng.integers(0, S, 2)
        r = rng.integers(1, 3)
        g = rng.integers(100, 140)
        for dy in range(-r, r + 1):
            for dx in range(-r - 1, r + 2):
                if dx * dx / ((r + 1) ** 2) + dy * dy / (r * r) <= 1:
                    a[(y + dy) % S, (x + dx) % S] = (g + (10 if dy < 0 else -14), g + 2 + (10 if dy < 0 else -14), g - 4 + (10 if dy < 0 else -14))
    save("seagrass_dark", a)


def flagstone() -> None:
    moss = recolor("grass_dark", [(0, (34, 46, 38)), (0.5, (58, 76, 56)), (1, (92, 110, 78))], 21, 0.2)
    a = stones(100, 23, (138, 138, 128), 0.12, moss, 1.6, 0.04)
    # ひびと こけの はん点
    rng = random.Random(24)
    for _ in range(40):
        x, y = rng.randrange(S), rng.randrange(S)
        ang = rng.random() * math.pi
        for t in range(rng.randrange(4, 10)):
            a[int(y + math.sin(ang) * t) % S, int(x + math.cos(ang) * t) % S] *= 0.72
    m = fbm(25)
    spots = (m > 0.62) & (np.random.default_rng(26).random((S, S)) < (m - 0.62) * 3)
    a[spots] = a[spots] * 0.5 + np.array([70, 96, 60]) * 0.5
    save("flagstone", a)


def shingle() -> None:
    joint = ramp(fbm(31), [(0, (52, 50, 48)), (1, (78, 74, 68))])
    a = stones(900, 32, (128, 126, 120), 0.2, joint, 1.2)
    save("shingle", a)


def dunegrass() -> None:
    save("dunegrass", recolor("grass", [(0, (56, 84, 78)), (0.35, (92, 122, 108)), (0.7, (134, 156, 132)), (1, (180, 190, 160))], 41))
    save("dunegrass_dark", recolor("grass_dark", [(0, (40, 62, 62)), (0.4, (66, 94, 88)), (0.8, (100, 126, 108)), (1, (134, 150, 126))], 42))


def alpine_moor() -> None:
    save("alpine_moor", recolor("alpine", [(0, (72, 88, 44)), (0.4, (110, 124, 62)), (0.8, (150, 156, 86)), (1, (184, 180, 112))], 54))


def alpine_dark() -> None:
    a = recolor("grass_dark", [(0, (66, 66, 40)), (0.4, (100, 98, 56)), (0.8, (140, 132, 78)), (1, (172, 160, 100))], 51)
    # ガレ（こいしの まだら）
    joint = a.copy()
    scree = stones(1600, 52, (140, 136, 128), 0.22, joint, 1.0)
    m = fbm(53)
    mask = m > 0.5
    a[mask] = scree[mask]
    save("alpine_dark", a)


def stonestep() -> None:
    grass = recolor("alpine", [(0, (58, 72, 36)), (0.5, (92, 104, 52)), (1, (128, 136, 76))], 61, 0.1)
    a = stones(64, 62, (146, 144, 136), 0.1, grass, 2.2)
    # 石の まんなかの すりへった 明るい ところ
    idx, d1, d2 = voronoi(64, 62)
    worn = (d2 - d1 > 7)
    a[worn] = a[worn] * 1.05 + 4
    save("stonestep", a)


def snowpath() -> None:
    v = fbm(71)
    a = ramp(v, [(0, (172, 182, 200)), (0.5, (194, 202, 218)), (1, (214, 220, 232))])
    rng = np.random.default_rng(72)
    a += (rng.random((S, S, 1)) - 0.5) * 8
    # すこし とけた ところ（はいいろ）
    m = fbm(73)
    slush = m > 0.6
    a[slush] = a[slush] * 0.86 + np.array([128, 126, 124]) * 0.14
    # あしあと（だえんの くぼみ。左右 ならんで）
    r = random.Random(74)
    for _ in range(46):
        x, y = r.randrange(S), r.randrange(S)
        for side in (-1, 1):
            cx, cy = x + side * 4, y + (0 if side < 0 else 7)
            for dy in range(-4, 5):
                for dx in range(-2, 3):
                    if dx * dx / 6.25 + dy * dy / 20.25 <= 1:
                        X, Y = (cx + dx) % S, (cy + dy) % S
                        k = 0.84 if dy > -3 else 0.94
                        a[Y, X] = a[Y, X] * k
                X, Y = (cx) % S, (cy - 5) % S
                a[Y, X] = np.minimum(255, a[Y, X] * 1.06)
    # そりの あと（たての 2 本。たいらな まま ゆるく まがる）
    for x0 in (60, 72, 180, 192):
        for y in range(S):
            x = int(x0 + math.sin(y / S * math.pi * 2) * 6) % S
            a[y, x] *= 0.86
            a[y, (x + 1) % S] = np.minimum(255, a[y, (x + 1) % S] * 1.05)
    save("snowpath", a)


def main() -> None:
    seagrass()
    flagstone()
    shingle()
    dunegrass()
    alpine_moor()
    alpine_dark()
    stonestep()
    snowpath()


if __name__ == "__main__":
    main()

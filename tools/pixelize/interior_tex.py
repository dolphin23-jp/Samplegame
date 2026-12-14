#!/usr/bin/env python3
"""石の 塔・地下の 書庫の 床と かべの 絵を コードで 作る（public/sprites/field/tex_<name>.png、256×256。MapDef.groundTex で えらぶ）。
  beacon_wall   ノロシの のろし台の かべ: あらく きった 石を つんだ かべ（段の 高さが ばらばら、上の ほうは すすけて いる）
  beacon_floor  のろし台の 床: ふるい 板ばり（よこの 板。ふしと くぎ、はしの すりきれ）
  vault_wall    ふうじ しょこの かべ: くらい 青みの きりいしを ぴったり つんだ かべ（しめりの すじ）
  vault_floor   ふうじ しょこの 床: くらい 敷石（四角い 石。ひび・ほこり）
へやの かべの 正面は 絵の 上の 64 ドット（2 マス）が 見える（overworld/ground.ts の wallColor）。
どの 絵も 上下・左右で つながる。乱数の 種は 固定（何度 作っても 同じ 絵）。
使い方: python3 tools/pixelize/interior_tex.py
"""
import pathlib
import random

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2] / "public/sprites/field"
S = 256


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


def split(total: int, lo: int, hi: int, rng: random.Random) -> list[int]:
    """total を lo〜hi の 長さに わける（さいごは のこり。lo より みじかく ならないように 前と まぜる）"""
    out: list[int] = []
    left = total
    while left > 0:
        n = rng.randint(lo, hi)
        if left - n < lo:
            n = left
        out.append(n)
        left -= n
    return out


def masonry(base: tuple[int, int, int], mortar: tuple[int, int, int], heights: list[int], wlo: int, whi: int, seed: int,
            spread: float, rough: float) -> tuple[np.ndarray, np.ndarray]:
    """石を つんだ かべ（段ごとに 石の はばを かえ、ずらして つなぐ）。石の 番号の 地図も かえす"""
    rng = random.Random(seed)
    out = np.zeros((S, S, 3))
    ids = np.full((S, S), -1, dtype=int)
    grain = (fbm(seed + 1) - 0.5) * 30 * rough + (np.random.default_rng(seed + 2).random((S, S)) - 0.5) * 14 * rough
    y = 0
    sid = 0
    for h in heights:
        widths = split(S, wlo, whi, rng)
        off = rng.randrange(S)
        x = off
        for w in widths:
            k = 1 + (rng.random() - 0.5) * spread * 2
            tint = [(rng.random() - 0.5) * 8 for _ in range(3)]
            # 石の かど（角を すこし けずる）
            for yy in range(h):
                for xx in range(w):
                    X = (x + xx) % S
                    Y = y + yy
                    edge_x = min(xx, w - 1 - xx)
                    edge_y = min(yy, h - 1 - yy)
                    if edge_x == 0 or edge_y == 0:
                        continue
                    if edge_x + edge_y <= 2 and rng.random() < 0.7:
                        continue
                    ids[Y, X] = sid
                    c = [base[i] * k + tint[i] + grain[Y, X] for i in range(3)]
                    if yy == 1 or xx == 1:
                        c = [v * 1.12 + 6 for v in c]
                    elif yy == h - 2 or xx == w - 2:
                        c = [v * 0.78 for v in c]
                    out[Y, X] = c
            x += w
            sid += 1
        y += h
    m = ids < 0
    mn = ramp_noise(fbm(seed + 3), mortar)
    out[m] = mn[m]
    return out, ids


def ramp_noise(v: np.ndarray, c: tuple[int, int, int]) -> np.ndarray:
    k = 0.85 + v * 0.3
    return np.stack([c[0] * k, c[1] * k, c[2] * k], axis=-1)


def beacon_wall() -> None:
    rng = random.Random(101)
    heights = split(S, 9, 14, rng)
    a, ids = masonry((126, 114, 98), (38, 32, 28), heights, 14, 34, 102, 0.16, 1.5)
    # 石の おもての でこぼこ（こまかい ノイズを つよく）と かけ
    bump = (tnoise(4, 105) - 0.5) * 22 + (tnoise(8, 106) - 0.5) * 16
    st = ids >= 0
    a[st] += bump[st][:, None]
    chip = st & (np.random.default_rng(107).random((S, S)) < 0.012)
    a[chip] *= 0.6
    # すす（上ほど こい。むらが ある）。かべの 正面は 上の 64 ドットなので、64 ごとに くりかえす
    ys = np.arange(S)[:, None]
    band = (ys % 64) / 64.0
    soot = np.clip((0.55 - band) * 1.4, 0, 1) * (0.5 + fbm(103) * 0.7)
    a = a * (1 - soot[..., None] * 0.35)
    # 石の あいだの こけ（すこしだけ）
    m = (ids < 0) & (fbm(104) > 0.62)
    a[m] = a[m] * 0.6 + np.array([60, 78, 50]) * 0.4
    save("beacon_wall", a)


def planks(base: tuple[int, int, int], seed: int, hgt: int, lo: int, hi: int, wear: float) -> np.ndarray:
    """よこの 板ばり（板の 高さ hgt、ながさ lo〜hi。ふし・くぎ・木目）"""
    rng = random.Random(seed)
    a = np.zeros((S, S, 3))
    xs = np.arange(S)
    for row in range(S // hgt):
        y0 = row * hgt
        lens = split(S, lo, hi, rng)
        x = rng.randrange(S)
        for L in lens:
            k = 1 + (rng.random() - 0.5) * 0.22
            phase = rng.random() * 10
            freq = rng.uniform(0.05, 0.11)
            for yy in range(hgt):
                Y = y0 + yy
                for xx in range(L):
                    X = (x + xx) % S
                    grain = np.sin((xx * freq) + phase + yy * 0.9) * 0.06 + np.sin(xx * 0.31 + yy * 2.1 + phase) * 0.03
                    c = [v * (k + grain) for v in base]
                    if yy == 0:
                        c = [v * 1.14 + 4 for v in c]
                    elif yy == hgt - 1:
                        c = (34, 24, 18)
                    elif yy == hgt - 2:
                        c = [v * 0.8 for v in c]
                    if xx == L - 1:
                        c = (40, 28, 20)
                    a[Y, X] = c
            # くぎ（板の 両はし）
            for xx in (2, L - 4):
                if 0 <= xx < L:
                    X = (x + xx) % S
                    a[y0 + hgt // 2, X] = (56, 46, 40)
                    a[y0 + hgt // 2 - 1, X] = (150, 140, 128)
            # ふし
            if L > 30 and rng.random() < 0.45:
                fx = (x + rng.randrange(6, L - 6)) % S
                fy = y0 + rng.randrange(2, hgt - 3)
                for dx in range(-2, 3):
                    for dy in range(-1, 2):
                        if dx * dx / 6 + dy * dy / 1.5 <= 1:
                            a[(fy + dy) % S, (fx + dx) % S] *= 0.72
            x += L
    # すりきれ（明るく）と しみ（暗く）
    w = fbm(seed + 5)
    a = a * (1 + (w[..., None] - 0.5) * wear)
    return a


def beacon_floor() -> None:
    a = planks((128, 92, 62), 111, 8, 40, 120, 0.18)
    save("beacon_floor", a)


def vault_wall() -> None:
    heights = [16] * 16
    a, ids = masonry((70, 74, 86), (24, 24, 30), heights, 28, 48, 121, 0.08, 0.7)
    # しめりの すじ（たてに ながれる くらい すじ）
    rng = random.Random(122)
    for _ in range(18):
        x = rng.randrange(S)
        y0 = rng.randrange(S)
        L = rng.randrange(20, 60)
        for t in range(L):
            k = 0.7 + 0.3 * t / L
            for dx, kk in ((0, k), (1, (k + 1) / 2)):
                a[(y0 + t) % S, (x + dx) % S] *= kk
    # 上の ほうは くらく
    ys = np.arange(S)[:, None]
    band = (ys % 64) / 64.0
    a = a * (0.78 + band[..., None] * 0.22)
    save("vault_wall", a)


def vault_floor() -> None:
    rng = random.Random(131)
    a = np.zeros((S, S, 3))
    grain = (fbm(132) - 0.5) * 22 + (np.random.default_rng(133).random((S, S)) - 0.5) * 10
    base = (84, 80, 76)
    # 32×32 の 敷石（ところどころ 64×32・32×64 の 大きな 石）
    used = np.zeros((8, 8), dtype=bool)
    for ty in range(8):
        for tx in range(8):
            if used[ty, tx]:
                continue
            w, h = 1, 1
            r = rng.random()
            if r < 0.22 and tx < 7 and not used[ty, tx + 1]:
                w = 2
            elif r < 0.36 and ty < 7 and not used[ty + 1, tx]:
                h = 2
            used[ty:ty + h, tx:tx + w] = True
            k = 1 + (rng.random() - 0.5) * 0.18
            tint = [(rng.random() - 0.5) * 6 for _ in range(3)]
            x0, y0, x1, y1 = tx * 32, ty * 32, tx * 32 + w * 32, ty * 32 + h * 32
            for Y in range(y0, y1):
                for X in range(x0, x1):
                    if X == x0 or Y == y0:
                        c = (30, 28, 30)
                    elif X == x0 + 1 or Y == y0 + 1:
                        c = [(base[i] * k + tint[i] + grain[Y, X]) * 1.12 for i in range(3)]
                    elif X == x1 - 1 or Y == y1 - 1:
                        c = [(base[i] * k + tint[i] + grain[Y, X]) * 0.74 for i in range(3)]
                    else:
                        c = [base[i] * k + tint[i] + grain[Y, X] for i in range(3)]
                    a[Y, X] = c
    # ひび
    for _ in range(26):
        x, y = rng.randrange(S), rng.randrange(S)
        dx, dy = rng.choice([(1, 0), (0, 1), (1, 1), (1, -1)])
        for t in range(rng.randrange(5, 14)):
            if rng.random() < 0.3:
                dx, dy = rng.choice([(1, 0), (0, 1), (1, 1), (1, -1)])
            x, y = (x + dx) % S, (y + dy) % S
            a[y, x] *= 0.55
    # ほこり（すみの ほうに たまった 白っぽい むら）
    dust = fbm(134)
    d = np.clip((dust - 0.55) * 4, 0, 1)[..., None] * 0.12
    a = a * (1 - d) + np.array([150, 144, 132]) * d
    save("vault_floor", a)


def main() -> None:
    beacon_wall()
    beacon_floor()
    vault_wall()
    vault_floor()


if __name__ == "__main__":
    main()

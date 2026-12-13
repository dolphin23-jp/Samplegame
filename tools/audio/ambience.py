#!/usr/bin/env python3
"""環境音（ループ）を作る。public/audio/amb/<id>.m4a と <id>.json（loopStart / loopEnd 秒）を書き出す。

  - 合成（wind_plains・night_insects・campfire・rain_light・cave_drips）: 雑音を 曲の長さ L の 輪（FFT のまま 周期的）で 色づけし、
    ゆっくりした ゆれも L で 一周する 乱数で 作り、虫の 声・はぜる 音・しずくは 時刻を L で 折り返して 置く。
    どこで 切っても 終わりと はじめが つながる（継ぎ目が ない）。乱数の 種は 固定なので、何度 作っても 同じ 音になる。
  - 生成した 音（--clip）: 末尾と 先頭を 等パワーで 重ねて（--xfade 秒）輪にする（雑音のような 音向け）。
  - どちらも、ファイルの 先頭に ループの 終わりの 0.5 秒、末尾に ループの 始めの 0.5 秒を 足す（loopStart = 0.5）。
    AAC は ファイルの 両端で 波形が 乱れるので、ループの 両端を ファイルの 内側に 置く。
  - 音量は 積分ラウドネス --lufs（既定 -28 LUFS。フィールドの BGM -16 より 12 dB 小さい）に 一定の ゲインで そろえる。

使い方:
  ambience.py synth ID [--len 20] [--lufs -28]
  ambience.py clip ID IN.mp3 --start 0.5 --len 16 [--xfade 3] [--lufs -28] [--source NAME] [--model NAME]
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import subprocess
import tempfile

import numpy as np

SR = 44100
PAD = 0.5  # ループの 前後に 足す 秒数
OUT = pathlib.Path(__file__).resolve().parents[2] / "public/audio/amb"


# ---- 輪（長さ n で 周期的）の 道具 ----

def band(n: int, rng: np.random.Generator, lo: float, hi: float, tilt: float = 0.0, ch: int = 2) -> np.ndarray:
    """lo〜hi Hz の 帯域雑音（端は なめらかに 落とす）。tilt はオクターブあたりの dB（負で 高い音ほど 小さい）"""
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) if lo > 0 else 1
    g *= 1 / (1 + (f / hi) ** 4)
    g *= (np.maximum(f, 20) / 1000) ** (tilt / 6.02)
    out = np.stack([np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * g, n) for _ in range(ch)], 1)
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-12)


def filt(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    """輪の まま 帯域を しぼる（x は (n,) か (n, ch)）"""
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = (1 / (1 + (lo / np.maximum(f, 1)) ** 4) if lo > 0 else 1) / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * (g[:, None] if x.ndim == 2 else g), n, axis=0)


def wobble(n: int, rng: np.random.Generator, rate: float) -> np.ndarray:
    """L で 一周する なめらかな ゆれ（0〜1）。rate Hz までの 成分だけ"""
    L = n / SR
    k = max(1, int(rate * L))
    t = np.arange(n) / n
    y = sum(rng.standard_normal() * np.cos(2 * np.pi * (i * t + rng.random())) / i ** 0.5 for i in range(1, k + 1))
    return (y - y.min()) / (y.max() - y.min() + 1e-12)


def per(f: float, n: int) -> float:
    """L で ちょうど 一周する ように まるめた 周波数"""
    L = n / SR
    return max(1, round(f * L)) / L


def put(buf: np.ndarray, ev: np.ndarray, t: int, pan: float = 0.0) -> None:
    """ev（モノラル）を 時刻 t に 足す（L で 折り返す）。pan は -1（左）〜 1（右）"""
    n = len(buf)
    idx = (t + np.arange(len(ev))) % n
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    np.add.at(buf[:, 0], idx, ev * gl)
    np.add.at(buf[:, 1], idx, ev * gr)


# ---- 音ごとの 合成 ----

def wind_plains(n: int, rng: np.random.Generator) -> np.ndarray:
    """草原を 渡る 風: 低い うなり＋ひゅうっという 中域＋草の そよぎ（高域を 速く ゆらす）。突風は L の 中で 2〜3 回"""
    gust = 0.3 + 0.7 * wobble(n, rng, 0.12) ** 1.5
    lag = int(0.4 * SR)
    g2 = np.stack([gust, np.roll(gust, lag)], 1)  # 左右で 少し ずらして 風が 横切るように
    low = band(n, rng, 0, 300, -3) * (0.55 + 0.45 * g2)
    mid = band(n, rng, 250, 1400, -2) * g2 ** 1.6
    # 細い 帯を ゆっくり 入れかえて、風の 音程が 少し ゆれるように
    whistle = sum(band(n, rng, c * 0.85, c * 1.15) * (wobble(n, rng, 0.2) ** 3)[:, None] for c in (520, 700, 930))
    flutter = 0.5 + 0.5 * wobble(n, rng, 7.0)
    rustle = band(n, rng, 2200, 7500, -1) * (g2 ** 2.2) * flutter[:, None]
    return 1.0 * low + 0.8 * mid + 0.12 * whistle * g2 + 0.45 * rustle


def night_insects(n: int, rng: np.random.Generator) -> np.ndarray:
    """夜の 草むらの 虫: 遠くの 鳴き声の ざわめき＋近くの こおろぎ 5 匹（3〜5 回の 細かい 音の まとまりを くり返す）"""
    t = np.arange(n) / SR
    air = band(n, rng, 60, 900, -4) * 0.05
    chorus = band(n, rng, 3600, 5200) * (0.55 + 0.45 * np.sin(2 * np.pi * per(27, n) * t))[:, None] * 0.06
    chorus *= (0.6 + 0.4 * wobble(n, rng, 0.3))[:, None]
    buf = np.zeros((n, 2))
    for _ in range(5):
        f0 = rng.uniform(3900, 5300)
        pulses, pl, gap = rng.integers(3, 6), rng.uniform(0.011, 0.017), rng.uniform(0.009, 0.014)
        period = rng.uniform(0.5, 1.15)
        level, pan = rng.uniform(0.05, 0.16), rng.uniform(-0.8, 0.8)
        m = int(pl * SR)
        tt = np.arange(m) / SR
        pulse = np.sin(np.pi * tt / pl) ** 2 * np.sin(2 * np.pi * f0 * tt * (1 - 0.02 * tt / pl))
        chirp = np.zeros(int((pl + gap) * pulses * SR) + m)
        for p in range(pulses):
            s = int(p * (pl + gap) * SR)
            chirp[s:s + m] += pulse * (1 - 0.12 * p)
        cur = rng.uniform(0, period)
        rest_until = -1.0
        while cur < n / SR:
            if cur > rest_until and rng.random() < 0.04:  # ときどき 少し 休む
                rest_until = cur + rng.uniform(1.5, 4.0)
            if cur > rest_until:
                put(buf, chirp * level * rng.uniform(0.8, 1.1), int(cur * SR), pan)
            cur += period * rng.uniform(0.95, 1.05)
    # 鈴のような 細かい ジー（遠い キリギリスふう）
    rasp = band(n, rng, 6000, 8500) * (np.clip((np.sin(2 * np.pi * per(2.1, n) * t) - 0.6) / 0.4, 0, 1) ** 2)[:, None] * 0.03
    return air + chorus + buf + filt(rasp, 0, 9000)


def campfire(n: int, rng: np.random.Generator) -> np.ndarray:
    """たき火: 低い ごうという 音（炎の 息づき）＋炎の ゆらぎ＋細い しゅう＋ぱちぱち（小さな 粒が 毎秒 十数回、大きな はぜが 毎秒 1 回ほど）"""
    breath = 0.6 + 0.4 * wobble(n, rng, 1.2)
    roar = band(n, rng, 0, 220, -6) * breath[:, None]
    lick = band(n, rng, 200, 900, -3) * (wobble(n, rng, 4.0) ** 2)[:, None]
    hiss = band(n, rng, 2000, 9000) * (0.4 + 0.6 * wobble(n, rng, 0.5))[:, None]
    crack = np.zeros((n, 2))
    L = n / SR
    for _ in range(int(14 * L)):  # 小さな ぱち
        t0 = rng.uniform(0, L)
        for _ in range(rng.integers(1, 5)):
            m = int(rng.uniform(0.0004, 0.0025) * SR) + 2
            ev = rng.standard_normal(m) * np.exp(-np.arange(m) / (m / 4)) * np.exp(rng.normal(-2.2, 0.7))
            put(crack, ev, int((t0 + rng.uniform(0, 0.03)) * SR), rng.uniform(-0.5, 0.5))
    crack = filt(crack, 1500, 8000)
    pops = np.zeros((n, 2))
    for _ in range(int(1.1 * L)):  # 大きな はぜ（低い ぽんと 割れる 音）
        m = int(0.03 * SR)
        tt = np.arange(m) / SR
        ev = np.sin(2 * np.pi * rng.uniform(150, 380) * tt) * np.exp(-tt / 0.006) * 0.6
        ev[:int(0.003 * SR)] += rng.standard_normal(int(0.003 * SR)) * 0.8
        put(pops, ev * np.exp(rng.normal(-1.0, 0.4)), int(rng.uniform(0, L) * SR), rng.uniform(-0.4, 0.4))
    return 0.9 * roar + 0.35 * lick + 0.08 * hiss + 1.6 * crack + 0.9 * filt(pops, 80, 7000)


def rain_light(n: int, rng: np.random.Generator) -> np.ndarray:
    """小雨: 細かい 雨の さあっという 音＋葉や 地面に 当たる しずく＋水たまりの ぽつ（小さな 泡の 音）"""
    bed = band(n, rng, 400, 9000, -1.5) * (0.85 + 0.15 * wobble(n, rng, 0.2))[:, None]
    L = n / SR
    drops = np.zeros((n, 2))
    for _ in range(int(70 * L)):
        m = int(rng.uniform(0.001, 0.004) * SR) + 2
        ev = rng.standard_normal(m) * np.exp(-np.arange(m) / (m / 3)) * np.exp(rng.normal(-2.0, 0.6))
        put(drops, ev, int(rng.uniform(0, L) * SR), rng.uniform(-0.9, 0.9))
    drops = filt(drops, 1500, 9000)
    plinks = np.zeros((n, 2))
    for _ in range(int(3 * L)):
        m = int(0.04 * SR)
        tt = np.arange(m) / SR
        f0 = rng.uniform(1400, 3600)
        ph = 2 * np.pi * np.cumsum(f0 * (1 + rng.uniform(0.1, 0.3) * tt / 0.04)) / SR
        ev = np.sin(ph) * np.exp(-tt / rng.uniform(0.005, 0.012)) * np.exp(rng.normal(-2.6, 0.5))
        put(plinks, ev, int(rng.uniform(0, L) * SR), rng.uniform(-0.8, 0.8))
    drips = np.zeros((n, 2))
    for _ in range(int(0.7 * L)):
        m = int(0.03 * SR)
        tt = np.arange(m) / SR
        ev = np.sin(2 * np.pi * rng.uniform(500, 1100) * tt) * np.exp(-tt / 0.007) * np.exp(rng.normal(-1.8, 0.3))
        put(drips, ev, int(rng.uniform(0, L) * SR), rng.uniform(-0.7, 0.7))
    return 0.25 * bed + 1.2 * drops + 0.8 * plinks + 0.7 * drips


def cave_drips(n: int, rng: np.random.Generator) -> np.ndarray:
    """地底の ほらあな: とても 低い ごうという 空気の うなり＋ぽちゃんと 落ちる しずく（こだまが 2〜3 回 かえる）
    ＋ときどき 遠くで 鳴る 結晶の かすかな りん（高い 音が ゆっくり 消える）"""
    L = n / SR
    air = band(n, rng, 0, 140, -6) * (0.7 + 0.3 * wobble(n, rng, 0.15))[:, None]
    hum = band(n, rng, 300, 900, -3) * (0.5 + 0.5 * wobble(n, rng, 0.3))[:, None]
    drips = np.zeros((n, 2))
    for _ in range(int(1.6 * L)):
        m = int(0.08 * SR)
        tt = np.arange(m) / SR
        f0 = rng.uniform(700, 1600)
        ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.8 * tt / 0.08)) / SR  # ぽちゃん（音が すこし 上がる）
        ev = np.sin(ph) * np.exp(-tt / rng.uniform(0.012, 0.025)) * np.exp(rng.normal(-1.6, 0.4))
        t0 = int(rng.uniform(0, L) * SR)
        pan = rng.uniform(-0.8, 0.8)
        put(drips, ev, t0, pan)
        for k, (d, g) in enumerate(((0.21, 0.35), (0.43, 0.16), (0.68, 0.07))):  # こだま
            put(drips, ev * g, t0 + int(d * SR * rng.uniform(0.9, 1.1)), -pan * (0.6 if k % 2 == 0 else 0.3))
    drips = filt(drips, 300, 6000)
    chime = np.zeros((n, 2))
    for _ in range(max(1, int(0.12 * L))):
        m = int(2.5 * SR)
        tt = np.arange(m) / SR
        f0 = rng.uniform(1800, 3200)
        ev = (np.sin(2 * np.pi * f0 * tt) + 0.4 * np.sin(2 * np.pi * f0 * 2.76 * tt)) * np.exp(-tt / 0.7) * 0.05
        put(chime, ev, int(rng.uniform(0, L) * SR), rng.uniform(-0.6, 0.6))
    return 0.5 * air + 0.05 * hum + 1.0 * drips + 0.8 * chime


SYNTH = {"wind_plains": (wind_plains, 1), "night_insects": (night_insects, 2), "campfire": (campfire, 3), "rain_light": (rain_light, 4),
         "cave_drips": (cave_drips, 5)}


# ---- 書き出し ----

def loudness(path: pathlib.Path) -> tuple[float, float]:
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    tail = err[err.rfind("Summary:"):]
    return (float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail).group(1)),
            float(re.search(r"Peak:\s+(-?[\d.inf]+) dBFS", tail).group(1)))


def encode(loop: np.ndarray, prefix: pathlib.Path, lufs: float, bitrate: str) -> tuple[float, float]:
    """ループ loop（輪）を 前後 0.5 秒 つきで AAC に。ゲインは ループ 2 周ぶんの 積分ラウドネスで 決める"""
    tmp = pathlib.Path(tempfile.mkdtemp()) / "loop.wav"
    pcm = lambda y: subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "2", "-i", "-",
                                    "-c:a", "pcm_f32le", str(tmp)], input=y.astype(np.float64).tobytes(), check=True)
    pcm(np.concatenate([loop, loop]))
    I, _ = loudness(tmp)
    gain = 10 ** ((lufs - I) / 20)
    P = int(PAD * SR)
    y = np.concatenate([loop[-P:], loop, loop[:P]]) * gain
    peak = np.abs(y).max()
    if peak > 0.5:  # 小さな 音なので ふつうは 届かない（-6 dBFS を 上限に）
        y *= 0.5 / peak
        gain *= 0.5 / peak
    prefix.parent.mkdir(parents=True, exist_ok=True)
    enc = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "2", "-i", "-",
                          "-c:a", "aac", "-b:a", bitrate, "-movflags", "+faststart", str(prefix.with_suffix(".m4a"))],
                         input=y.astype(np.float64).tobytes(), capture_output=True)
    if enc.returncode:
        raise SystemExit(enc.stderr.decode())
    tmp.unlink()
    tmp.parent.rmdir()
    return 20 * np.log10(gain), 20 * np.log10(np.abs(y).max())


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["synth", "clip"])
    ap.add_argument("id")
    ap.add_argument("input", nargs="?", type=pathlib.Path)
    ap.add_argument("--len", type=float, default=20.0, help="ループの 長さ（秒）")
    ap.add_argument("--start", type=float, default=0.5, help="clip: ループに 使う 区間の 始め（秒）")
    ap.add_argument("--xfade", type=float, default=3.0, help="clip: 終わりと 始めを 重ねる 長さ（秒）")
    ap.add_argument("--lufs", type=float, default=-28.0)
    ap.add_argument("--bitrate", default="128k")
    ap.add_argument("--source", default=None)
    ap.add_argument("--model", default=None)
    a = ap.parse_args()
    n = int(round(a.len * SR))
    if a.mode == "synth":
        fn, seed = SYNTH[a.id]
        loop = fn(n, np.random.default_rng(seed))
        meta_src = {"source": "tools/audio/ambience.py（合成）", "seed": seed}
    else:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(a.input), "-f", "f64le", "-ar", str(SR), "-ac", "2", "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype=np.float64).reshape(-1, 2)
        s, X = int(a.start * SR), int(a.xfade * SR)
        if s + n + X > len(x):
            raise SystemExit(f"短すぎます: {len(x) / SR:.1f} 秒 < {a.start + a.len + a.xfade:.1f} 秒")
        seg = x[s:s + n + X]
        loop = seg[:n].copy()
        th = np.linspace(0, np.pi / 2, X)[:, None]
        # 等パワー: 始めの X を、ループ終点の あとに 元々 続いていた 音から 始めの 音へ 入れかえる
        loop[:X] = seg[:X] * np.sin(th) + seg[n:n + X] * np.cos(th)
        meta_src = {"source": a.source or a.input.name, "model": a.model, "clipStart": a.start, "xfade": a.xfade}
    gain_db, peak_db = encode(loop, OUT / a.id, a.lufs, a.bitrate)
    meta = {"loopStart": PAD, "loopEnd": round(PAD + n / SR, 6), "sampleRate": SR, "loudnessTarget": a.lufs,
            **{k: v for k, v in meta_src.items() if v is not None}}
    (OUT / f"{a.id}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({**meta, "gainDb": round(gain_db, 2), "peakDb": round(peak_db, 2)}, ensure_ascii=False))


if __name__ == "__main__":
    main()

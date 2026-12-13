#!/usr/bin/env python3
"""昼の曲から夜のアレンジを作る（旋律はそのまま。打楽器を消し、暗く・やわらかく・響きを足す）。

生成 AI は昼の曲を聞いて編曲できないので、昼の曲を楽器ごとの音（ステム）に分けて混ぜ直す。
旋律・和音・テンポ・長さは昼の曲と同じなので、昼と夜で同じ旋律が聞こえ、ループの位置もほぼ同じになる。

1. ステムに分ける（demucs。CPU で 1 曲 約 4 分。ネットワークから重みを落とす）
     python3 -m venv /tmp/venv && /tmp/venv/bin/pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
     /tmp/venv/bin/pip install demucs soundfile
     /tmp/venv/bin/python -m demucs -n htdemucs -o /tmp/stems --float32 art/bgm_raw/mh_niihari.mp3
2. 混ぜ直す（このスクリプト。numpy と scipy だけ）
     python3 tools/audio/night_remix.py /tmp/stems/htdemucs/mh_niihari /tmp/mh_niihari_night.wav
     ffmpeg -i /tmp/mh_niihari_night.wav -c:a libmp3lame -b:a 192k art/bgm_raw/mh_niihari_night.mp3
3. あとは生成した曲と同じ（音量をそろえて loopify。docs/v2/MUSIC.md §4）。昼の曲と同じ --min-loop / --intro-max / --window でよい。

混ぜ方: 旋律と和音（other＋vocals）は 4.2 kHz から上を落とす。ベースは -5 dB、打楽器は -12 dB で 900 Hz から上を落とし、
かすかな拍だけ残す。2.4 秒のホールの響きと、旋律から作った 6 秒の長い響き（夜の空気のようなパッド）を足し、左右を少し広げる。
乱数の種は固定なので、同じステムからは同じ音ができる。
"""
from __future__ import annotations

import subprocess
import sys

import numpy as np
from scipy import signal

SR = 44100


def load(path: str) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ar", str(SR), "-ac", "2", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def filt(x: np.ndarray, kind: str, f, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, f, btype=kind, fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=0)


def db(g: float) -> float:
    return 10 ** (g / 20)


def impulse(rng: np.random.Generator, rt: float, pre: float, lp: float, sec: float) -> np.ndarray:
    """減衰する雑音の残響（rt は 60 dB 減衰までの秒）"""
    n = int(sec * SR)
    t = np.arange(n) / SR
    e = rng.standard_normal((n, 2)) * np.exp(-6.91 * t / rt)[:, None]
    e = filt(e, "low", lp)
    e[: int(pre * SR)] = 0
    return e / np.sqrt((e ** 2).sum(0))


def conv(x: np.ndarray, h: np.ndarray) -> np.ndarray:
    return np.stack([signal.fftconvolve(x[:, c], h[:, c])[: len(x)] for c in range(2)], 1)


def rms(x: np.ndarray) -> float:
    return float(np.sqrt((x ** 2).mean()) + 1e-12)


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("使い方: night_remix.py STEM_DIR OUT.wav（STEM_DIR に other/vocals/bass/drums.wav）")
    stem_dir, out = sys.argv[1:]
    st = {k: load(f"{stem_dir}/{k}.wav") for k in ("other", "vocals", "bass", "drums")}
    mel = filt(st["other"] + st["vocals"], "low", 4200)
    mel = mel * 0.85 + filt(mel, "low", 1800) * 0.15
    bass = filt(st["bass"], "low", 300) * db(-5)
    drum = filt(st["drums"], "low", 900) * db(-12)
    dry = mel + bass + drum
    rng = np.random.default_rng(7)
    hall = conv(dry, impulse(rng, 2.4, 0.025, 5000, 3.5))
    air = conv(filt(mel, "band", [250, 3000]), impulse(rng, 6.0, 0.06, 2500, 8.0))
    y = dry * 0.78 + hall * (rms(dry) / rms(hall)) * 0.231 + air * (rms(dry) / rms(air)) * 0.22
    mid, side = (y[:, 0] + y[:, 1]) / 2, (y[:, 0] - y[:, 1]) / 2 * 1.25
    y = np.stack([mid + side, mid - side], 1)
    y /= np.abs(y).max() * 1.05
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", out],
                   input=y.tobytes(), check=True)


if __name__ == "__main__":
    main()

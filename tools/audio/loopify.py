#!/usr/bin/env python3
"""AI 生成の BGM から、継ぎ目なくループできる区間を自動で見つけ、ゲーム用に書き出す。

考え方:
  - 曲を短いフレームに区切り、各フレームのスペクトル特徴（対数帯域エネルギー＋クロマ）を求める。
  - 「時刻 i の前後」と「時刻 j の前後」が数秒にわたって似ていれば、j に達したら i に戻ってもつながる。
  - フレーム同士の類似度行列を対角線方向に窓で足し合わせ、最もよく一致する (i, j) を探す。
  - 波形の相互相関でサンプル単位まで位置を詰め、j の直前を i の直前とクロスフェードしてクリック音を防ぐ。

出力:
  OUT.m4a（AAC）と、OUT.json（loopStart / loopEnd を秒で記録）

使い方: loopify.py IN.mp3 OUT_PREFIX [--min-loop 30] [--intro-max 20] [--tail-ms 500]
  --tail-ms を付けると、OUT.m4a はループ終点のあとにも少し続く（ゲームは loopEnd で戻るので鳴らない）。
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess

import numpy as np

SR = 44100
A_SR = 22050  # 解析用
FRAME, HOP = 2048, 512


def decode(path: pathlib.Path, sr: int, mono: bool) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ar", str(sr), "-ac", "1" if mono else "2", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    return x if mono else x.reshape(-1, 2)


def features(x: np.ndarray) -> np.ndarray:
    n = 1 + (len(x) - FRAME) // HOP
    win = np.hanning(FRAME).astype(np.float32)
    frames = np.lib.stride_tricks.sliding_window_view(x, FRAME)[::HOP][:n] * win
    mag = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(FRAME, 1 / A_SR)
    # 対数間隔の帯域エネルギー（60Hz〜10kHz、48帯域）
    edges = np.geomspace(60, 10000, 49)
    band = np.stack([mag[:, (freqs >= lo) & (freqs < hi)].sum(1) for lo, hi in zip(edges[:-1], edges[1:])], 1)
    band = np.log1p(band)
    # クロマ（12 音名）
    valid = freqs > 50
    pitch = np.round(12 * np.log2(freqs[valid] / 440.0)).astype(int) % 12
    chroma = np.zeros((n, 12))
    for k in range(12):
        chroma[:, k] = mag[:, valid][:, pitch == k].sum(1)
    chroma /= chroma.sum(1, keepdims=True) + 1e-9
    f = np.concatenate([band / (np.linalg.norm(band, axis=1, keepdims=True) + 1e-9), chroma * 2], 1)
    return f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-9)


def find_loop(f: np.ndarray, min_loop: float, intro_max: float, win_sec: float, tail_guard: float):
    fps = A_SR / HOP
    n = len(f)
    W = int(win_sec * fps)
    sim = f @ f.T
    best = (-1.0, 0, 0)
    min_lag = int(min_loop * fps)
    for lag in range(min_lag, n - W):
        d = np.diagonal(sim, lag)  # d[i] = sim[i, i+lag]
        if len(d) < W:
            break
        score = np.convolve(d, np.ones(W) / W, mode="valid")  # score[k] は窓 [k, k+W) の平均
        # 窓の中心をループ点にする: i = k + W//2, j = i + lag
        ks = np.arange(len(score))
        i = ks + W // 2
        j = i + lag
        ok = (i <= intro_max * fps) & (j <= n - W // 2 - tail_guard * fps) & (i >= 0.5 * fps)
        if not ok.any():
            continue
        s = np.where(ok, score, -1)
        # ループが長いほどわずかに優遇する（同程度の一致なら長い方が飽きにくい）
        s = s + 0.002 * (lag / fps) / 60
        k = int(np.argmax(s))
        if s[k] > best[0]:
            best = (float(s[k]), int(i[k]), int(j[k]))
    return best


def refine(x: np.ndarray, i_s: int, j_s: int, search: int = 1024, half: int = 4096) -> int:
    """j 側をずらして、波形が i 側と最もよく重なる位置を返す。"""
    mono = x.mean(1)
    ref = mono[i_s - half:i_s + half]
    best, best_off = -np.inf, 0
    for off in range(-search, search + 1, 2):
        seg = mono[j_s + off - half:j_s + off + half]
        if len(seg) != len(ref):
            continue
        c = float(np.dot(ref, seg) / (np.linalg.norm(ref) * np.linalg.norm(seg) + 1e-9))
        if c > best:
            best, best_off = c, off
    return j_s + best_off, best


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=pathlib.Path)
    ap.add_argument("prefix", type=pathlib.Path)
    ap.add_argument("--min-loop", type=float, default=30.0)
    ap.add_argument("--intro-max", type=float, default=20.0)
    ap.add_argument("--window", type=float, default=4.0, help="一致を比べる長さ（秒）")
    ap.add_argument("--tail-guard", type=float, default=2.0, help="曲の終わり（フェードなど）を避ける秒数")
    ap.add_argument("--xfade-ms", type=float, default=40.0)
    ap.add_argument("--tail-ms", type=float, default=0.0,
                    help="ループ終点のあとに、始点からの続きをこの長さだけ足す（ミリ秒）。ゲームは loopEnd で戻るので鳴らないが、"
                         "AAC は終わりの急な切れ目で直前の波形が乱れるので、継ぎ目の直前を正しく残すために使う")
    ap.add_argument("--bitrate", default="160k")
    a = ap.parse_args()

    mono = decode(a.input, A_SR, True)
    f = features(mono)
    score, i, j = find_loop(f, a.min_loop, a.intro_max, a.window, a.tail_guard)
    fps = A_SR / HOP
    x = decode(a.input, SR, False)
    i_s, j_s = int(i / fps * SR), int(j / fps * SR)
    j_s, corr = refine(x, i_s, j_s)

    # j の直前 F サンプルを、i の直前 F サンプルとクロスフェードする
    F = int(a.xfade_ms / 1000 * SR)
    out = x[:j_s].copy()
    ramp = np.linspace(0, 1, F, dtype=np.float32)[:, None]
    out[j_s - F:j_s] = x[j_s - F:j_s] * (1 - ramp) + x[i_s - F:i_s] * ramp
    T = int(a.tail_ms / 1000 * SR)
    if T:
        out = np.concatenate([out, x[i_s:i_s + T]])

    a.prefix.parent.mkdir(parents=True, exist_ok=True)
    m4a = a.prefix.with_suffix(".m4a")
    enc = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
         "-c:a", "aac", "-b:a", a.bitrate, "-movflags", "+faststart", str(m4a)],
        input=out.astype(np.float32).tobytes(), capture_output=True)
    if enc.returncode:
        raise SystemExit(enc.stderr.decode())
    meta = {"loopStart": round(i_s / SR, 6), "loopEnd": round(j_s / SR, 6), "sampleRate": SR,
            "loopStartSample": i_s, "loopEndSample": j_s,
            "matchScore": round(score, 4), "waveCorr": round(corr, 4), "source": a.input.name}
    if T:
        meta["tailMs"] = a.tail_ms
    a.prefix.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta))


if __name__ == "__main__":
    main()

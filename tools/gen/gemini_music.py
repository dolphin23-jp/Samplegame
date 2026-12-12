#!/usr/bin/env python3
"""Gemini API（Lyria）で BGM を生成する。使用量を月ごとの台帳に記録し、月の予算を超える前に止める。

台帳は gemini_image.py と共通（tools/gen/usage/gemini-YYYY-MM.jsonl、1 行 1 件の JSON）。
Lyria の単価は不明なので、1 曲 0.5 ドル（--usd-per-track）で仮計上する。

使い方:
  gemini_music.py JOBS.json OUTDIR [--budget 40] [--parallel 4] [--force]
  JOBS.json: [{"name": "town", "prompt": "...", "model": "lyria-3.5"}]   # model は省略可
  出力: OUTDIR/<name>.mp3（応答の音声をそのまま保存）。すでにあるファイルは --force なしでは作り直さない。
API キー: 環境変数 GEMINI_API_KEY（このクラウド環境ではプロキシが自動で付与するので不要）

プロンプトには既存のゲーム・作品・作曲者の名前を入れない（ジャンル・楽器・テンポ・雰囲気だけで書く）。
下の BANNED に当たる語があるジョブは送らずに止める。
"""
from __future__ import annotations

import argparse
import base64
import concurrent.futures as cf
import datetime as dt
import json
import os
import pathlib
import re
import subprocess
import threading
import time

LEDGER_DIR = pathlib.Path(__file__).parent / "usage"
DEFAULT_MODEL = "lyria-3.5"
NOTE = "単価不明のため 1 曲 0.5 ドルで仮計上"
EXT = {"audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg",
       "audio/flac": "flac", "audio/aac": "aac", "audio/mp4": "m4a"}
# 作品名・会社名・作曲者名など（念のための歯止め。小文字で照合）
BANNED = ["pokemon", "pokémon", "nintendo", "game freak", "gamefreak", "zelda", "mario", "final fantasy",
          "dragon quest", "square enix", "chrono", "undertale", "ghibli", "masuda", "ichinose", "uematsu",
          "sugiyama", "kondo", "hisaishi", "mitsuda", "sakimoto", "toby fox"]
lock = threading.Lock()
reserved = 0.0  # 実行中のジョブが確保している額（並列実行で予算を超えないように）


def ledger_path() -> pathlib.Path:
    return LEDGER_DIR / f"gemini-{dt.date.today():%Y-%m}.jsonl"


def month_spent() -> float:
    p = ledger_path()
    if not p.exists():
        return 0.0
    return sum(json.loads(line)["est_usd"] for line in p.read_text().splitlines() if line.strip())


def record(entry: dict) -> None:
    LEDGER_DIR.mkdir(parents=True, exist_ok=True)
    with ledger_path().open("a") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def duration(path: pathlib.Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def call(model: str, prompt: str, tries: int = 3) -> dict:
    """generateContent を呼ぶ。429・5xx は課金されないので、少し待ってやり直す。"""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    key = os.environ.get("GEMINI_API_KEY", "dummy")
    body = {"contents": [{"parts": [{"text": prompt}]}]}
    d: dict = {}
    for k in range(tries):
        try:
            r = subprocess.run(["curl", "-s", "-X", "POST", url, "-H", f"x-goog-api-key: {key}",
                                "-H", "Content-Type: application/json", "--data-binary", "@-"],
                               input=json.dumps(body).encode(), capture_output=True, timeout=900)
        except subprocess.TimeoutExpired:
            # 送信済みなので課金されたかもしれない。やり直さずに返す
            return {"error": {"code": -2, "message": "タイムアウト（900 秒）"}}
        try:
            d = json.loads(r.stdout)
        except json.JSONDecodeError:
            d = {"error": {"code": -1, "message": f"応答を読めません {r.stdout[:200]!r} {r.stderr[:200]!r}"}}
        code = d.get("error", {}).get("code")
        if code in (429, 500, 502, 503, 504, -1) and k + 1 < tries:
            time.sleep(20 * (k + 1))
            continue
        break
    return d


def run(job: dict, out: pathlib.Path, budget: float, usd: float, force: bool) -> str:
    global reserved
    name, model, prompt = job["name"], job.get("model", DEFAULT_MODEL), job["prompt"]
    hit = [w for w in BANNED if re.search(r"\b" + re.escape(w) + r"\b", prompt.lower())]
    if hit:
        return f"{name}: SKIP プロンプトに固有名 {hit} が含まれる"
    if not force and any(out.glob(f"{name}.*")):
        return f"{name}: SKIP すでに {name}.* がある（作り直すときは --force）"
    with lock:
        spent = month_spent()
        if spent + reserved + usd > budget:
            return f"{name}: SKIP 月の予算 ${budget} に達するため中止（使用済み推定 ${spent:.2f}、実行中 ${reserved:.2f}）"
        reserved += usd
    t = time.time()
    try:
        d = call(model, prompt)
        if "candidates" not in d:
            if d.get("error", {}).get("code") == -2:
                # タイムアウトは課金されたか分からないので、安全側で計上する
                with lock:
                    record({"time": dt.datetime.now().isoformat(timespec="seconds"), "model": model, "name": name,
                            "files": [], "usage": {}, "est_usd": usd, "note": NOTE + "（タイムアウト、課金は不明）"})
            # それ以外のエラー応答は課金されない前提で台帳に載せない
            return f"{name}: ERROR {json.dumps(d, ensure_ascii=False)[:400]}"
        saved, texts = [], []
        for p in d["candidates"][0].get("content", {}).get("parts", []):
            if "inlineData" in p:
                mime = p["inlineData"].get("mimeType", "")
                ext = EXT.get(mime.split(";")[0].strip(), "bin")
                f = out / f"{name}{'' if not saved else '_' + str(len(saved))}.{ext}"
                f.write_bytes(base64.b64decode(p["inlineData"]["data"]))
                saved.append(f.name)
            elif "text" in p:
                texts.append(p["text"])
        usage = d.get("usageMetadata", {})
        keys = ("promptTokenCount", "candidatesTokenCount", "thoughtsTokenCount")
        # 応答が返った時点で課金されたものとして、音声が無くても計上する（安全側）
        with lock:
            record({"time": dt.datetime.now().isoformat(timespec="seconds"), "model": model, "name": name,
                    "files": saved, "usage": {k: usage[k] for k in keys if k in usage},
                    "est_usd": usd, "note": NOTE})
        if not saved:
            reason = d["candidates"][0].get("finishReason", "?")
            return f"{name}: ERROR 音声なし finishReason={reason} text={' '.join(texts)[:300]!r}"
        lens = ", ".join(f"{s} {duration(out / s):.1f}s" for s in saved)
        txt = f" text={' '.join(texts)[:200]!r}" if texts else ""
        return f"{name}: ok {lens} 計上 ${usd:.2f} ({time.time() - t:.0f}s){txt}"
    finally:
        with lock:
            reserved -= usd


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("jobs", type=pathlib.Path)
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("--budget", type=float, default=40.0, help="月の予算（米ドル）。台帳の合計がこれを超えるなら送らない")
    ap.add_argument("--usd-per-track", type=float, default=0.5, help="1 曲あたりの仮計上額（米ドル）")
    ap.add_argument("--parallel", type=int, default=4)
    ap.add_argument("--force", action="store_true", help="出力がすでにあっても作り直す")
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    jobs = json.loads(a.jobs.read_text())
    names = [j["name"] for j in jobs]
    if len(set(names)) != len(names):
        raise SystemExit("ジョブ名が重複しています")
    with cf.ThreadPoolExecutor(a.parallel) as ex:
        for msg in ex.map(lambda j: run(j, a.out, a.budget, a.usd_per_track, a.force), jobs):
            print(msg, flush=True)
    print(f"今月の推定使用額: ${month_spent():.2f} / 予算 ${a.budget:.0f}")


if __name__ == "__main__":
    main()

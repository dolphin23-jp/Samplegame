#!/usr/bin/env python3
"""Gemini API で画像を生成する。使用量を月ごとの台帳に記録し、月の予算を超える前に止める。

予算: 月 40 米ドル（Google 側の従量課金。費用は推定値で集計する）。
費用は高めに見積もる（Nano Banana Pro の単価: 画像出力 $120/100万トークン、思考・テキスト出力 $12、入力 $2）。

使い方:
  gemini_image.py JOBS.json OUTDIR [--budget 40]
  JOBS.json: [{"name": "...", "model": "gemini-nano-banana-2.1", "prompt": "...", "aspect": "16:9",
               "refs": ["path/to/ref.png", ...]}]
API キー: 環境変数 GEMINI_API_KEY（このクラウド環境ではプロキシが自動で付与するので不要）
"""
from __future__ import annotations

import argparse
import base64
import concurrent.futures as cf
import datetime as dt
import json
import os
import pathlib
import subprocess
import threading
import time

LEDGER_DIR = pathlib.Path(__file__).parent / "usage"
PRICE = {"image_out": 120e-6, "text_out": 12e-6, "input": 2e-6}  # USD / token（保守的な上限）
lock = threading.Lock()


def ledger_path() -> pathlib.Path:
    return LEDGER_DIR / f"gemini-{dt.date.today():%Y-%m}.jsonl"


def month_spent() -> float:
    p = ledger_path()
    if not p.exists():
        return 0.0
    return sum(json.loads(line)["est_usd"] for line in p.read_text().splitlines() if line.strip())


def estimate(usage: dict) -> float:
    img = sum(d["tokenCount"] for d in usage.get("candidatesTokensDetails", []) if d.get("modality") == "IMAGE")
    out_total = usage.get("candidatesTokenCount", 0) + usage.get("thoughtsTokenCount", 0)
    return img * PRICE["image_out"] + (out_total - img) * PRICE["text_out"] + usage.get("promptTokenCount", 0) * PRICE["input"]


def record(entry: dict) -> None:
    LEDGER_DIR.mkdir(parents=True, exist_ok=True)
    with lock, ledger_path().open("a") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def run(job: dict, out: pathlib.Path, budget: float, per_job_max: float) -> str:
    with lock:
        if month_spent() + per_job_max > budget:
            return f"{job['name']}: SKIP 月の予算 ${budget} に達するため中止（使用済み推定 ${month_spent():.2f}）"
    parts: list[dict] = [{"text": job["prompt"]}]
    for ref in job.get("refs", []):
        data = pathlib.Path(ref).read_bytes()
        parts.append({"inlineData": {"mimeType": "image/png", "data": base64.b64encode(data).decode()}})
    body = {"contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": job.get("aspect", "1:1")}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{job['model']}:generateContent"
    key = os.environ.get("GEMINI_API_KEY", "dummy")
    t = time.time()
    r = subprocess.run(["curl", "-s", "-X", "POST", url, "-H", f"x-goog-api-key: {key}",
                        "-H", "Content-Type: application/json", "--data-binary", "@-"],
                       input=json.dumps(body).encode(), capture_output=True, timeout=600)
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        return f"{job['name']}: ERROR 応答を読めません {r.stdout[:200]!r}"
    if "candidates" not in d:
        return f"{job['name']}: ERROR {json.dumps(d, ensure_ascii=False)[:300]}"
    usage = d.get("usageMetadata", {})
    cost = estimate(usage)
    saved = []
    for p in d["candidates"][0]["content"].get("parts", []):
        if "inlineData" in p:
            ext = "png" if "png" in p["inlineData"]["mimeType"] else "jpg"
            f = out / f"{job['name']}{'' if not saved else '_' + str(len(saved))}.{ext}"
            f.write_bytes(base64.b64decode(p["inlineData"]["data"]))
            saved.append(f.name)
    record({"time": dt.datetime.now().isoformat(timespec="seconds"), "model": job["model"], "name": job["name"],
            "files": saved, "usage": {k: usage.get(k) for k in ("promptTokenCount", "candidatesTokenCount", "thoughtsTokenCount")},
            "est_usd": round(cost, 4)})
    return f"{job['name']}: ok {saved} 推定 ${cost:.3f} ({time.time() - t:.0f}s)"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("jobs", type=pathlib.Path)
    ap.add_argument("out", type=pathlib.Path)
    ap.add_argument("--budget", type=float, default=40.0, help="月の予算（米ドル）")
    ap.add_argument("--per-job-max", type=float, default=0.3, help="1 回あたりの最大見積もり（米ドル、予算チェック用）")
    ap.add_argument("--parallel", type=int, default=4)
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    jobs = json.loads(a.jobs.read_text())
    with cf.ThreadPoolExecutor(a.parallel) as ex:
        for msg in ex.map(lambda j: run(j, a.out, a.budget, a.per_job_max), jobs):
            print(msg, flush=True)
    print(f"今月の推定使用額: ${month_spent():.2f} / 予算 ${a.budget:.0f}")


if __name__ == "__main__":
    main()

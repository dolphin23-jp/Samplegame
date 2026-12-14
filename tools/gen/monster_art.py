#!/usr/bin/env python3
"""モンスターの絵を、進化の系統ごとに 1 枚で生成してスプライトにする段取り。

1. 種族データを JSON にする:   node tools/dev/tsrun.mjs src/data/species.ts SPECIES_LIST tmp/species.json
2. 生成ジョブを作る:           monster_art.py plan tmp/species.json tmp/monster_jobs.json [--only a,b] [--skip-existing]
3. 生成する:                   gemini_image.py tmp/monster_jobs.json art/monsters/raw --budget 30 --per-job-max 0.3 --parallel 4
   （Higgsfield で 作ったときは、結果の URL を monster_art.py fetch results.json art/monsters/raw で 取りこむ）
4. 切り分けてドット化する:      monster_art.py slice tmp/species.json art/monsters/raw public/sprites/monsters --sizes tmp/sizes.json [--only ...]
   （大きさは src/data/sizes.ts のサイズクラス。node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES tmp/sizes.json）
   （確認用の一覧 art/monsters/contact_*.png は tools/pixelize/monster_contact.py で作る）
   ふつうは tools/pixelize/build_monsters.sh で 1〜4 の書き出しと切り出し・一覧までまとめて行う

系統のならび: 1 種族なら左に正面・右に背面。2〜3 種族なら上の段に正面、下の段に背面（左から進化の順）。
分岐する系統は、分岐ごとに別の 1 枚にする（たねの姿は最初の 1 枚から取る）。
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor


ROOT = pathlib.Path(__file__).resolve().parents[2]
MODEL = "gemini-nano-banana-2.1"

STYLE = ("Pixel art battle sprite sheet in the style of early-2000s handheld game sprites: crisp pixel art, "
         "clean 1-pixel dark outline, limited palette of about 16 colors per creature, flat cel shading with light "
         "from the top-left, no anti-aliasing, no blur. Cute, appealing anime-style creature design with clear "
         "readable silhouettes and big expressive eyes where it fits the creature.")
CLEAN = ("Plain solid magenta (#FF00FF) background everywhere. No ground, no shadow, no text, no labels, no numbers, "
         "no border, no frame, no grid lines, no extra objects.")
STAGE_WORD = {
    1: ["the only form"],
    2: ["first stage: small and cute", "evolved stage: bigger, stronger and cooler"],
    3: ["first stage: small and cute", "middle stage: a growing adolescent form",
        "final stage: the biggest, most impressive and powerful form"],
}


def lines_of(species: list[dict]) -> list[list[dict]]:
    """進化の系統（分岐ごと）を、たねから順のリストで返す。"""
    by_id = {s["id"]: s for s in species}
    targets = {}
    for s in species:
        for e in s.get("evo") or []:
            t = e.get("to") or e.get("into") or e.get("species")
            if t in by_id:
                targets.setdefault(s["id"], []).append(t)
    # 進化前が この 一覧に ない 種族（体験版の 系統の 新しい 進化など）は たねとして あつかう
    has_parent = {t for ts in targets.values() for t in ts} | {s["id"] for s in species if s.get("prevo") in by_id}
    roots = [s for s in species if s["id"] not in has_parent]
    out: list[list[dict]] = []

    def walk(path: list[str]) -> None:
        nxt = targets.get(path[-1], [])
        if not nxt:
            out.append([by_id[i] for i in path])
            return
        for t in nxt:
            walk(path + [t])

    for r in sorted(roots, key=lambda s: s["num"]):
        walk([r["id"]])
    # 4 段以上は 3 段ずつに切る（ふつうは無い）
    fixed = []
    for ln in out:
        while len(ln) > 3:
            fixed.append(ln[:3])
            ln = ln[3:]
        fixed.append(ln)
    return fixed


# パイロット（モデルの比較）で作った種族は、系統の 1 枚が無いので、その元画像から切り出す（左に正面・右に背面）
PILOT_RAW = {
    "mon_shiokaze": "art/pilot/raw/shiokaze_hnb21.png",
    "mon_runemask": "art/pilot/raw/runemask_hgpt.png",
}
# 切り出しの格子の上限（src/data/sizes.ts の FRONT_MAX_H / BACK_MAX_H と同じ）
FRONT_MAX_H = 88
BACK_MAX_H = 108


def sizes_for(line: list[dict]) -> list[int]:
    """生成の指示に添える目安（切り出しの大きさは src/data/sizes.ts で決める）。"""
    res = []
    for s in line:
        h = float(s.get("dex", {}).get("height", 1.0))
        size = 54 if h < 0.5 else 62 if h < 1.0 else 72 if h < 1.6 else 78 if h < 2.5 else 80
        if "special" in s.get("habitat", []):  # 伝説・準伝説は大きく
            size = 80
        if res:
            size = max(size, min(80, res[-1] + 8))
        res.append(size)
    return res


def job_name(line: list[dict]) -> str:
    return "mon_" + "_".join(s["id"] for s in line)


def count_rule(n: int) -> str:
    """図の 数を はっきり 書く（3 列めや 同じ 図の 二重描きを ふせぐ）。"""
    return (f"exactly {2 * n} figures in total: {n} in the top row and {n} in the bottom row. Never draw an extra "
            "column, a duplicate figure or two figures in one cell.")


def forms_prompt(line: list[dict]) -> str:
    """同じ 種族の 姿ちがい（formsOf）の 1 枚。大きさと 形は おなじで、色と 小さな 部分だけ かえる。"""
    n = len(line)
    base = line[0]
    forms = " ".join(f"{i + 1}) {s.get('formName', '')}, {'/'.join(s['types'])} type: {s.get('formArt', '').strip()}."
                     for i, s in enumerate(line))
    layout = ("Two views side by side with wide magenta space between them. LEFT: front view facing the viewer "
              "(slight 3/4 front). RIGHT: back view of the same creature seen from behind (slight 3/4 back)."
              if n == 1 else
              f"Layout: {n} columns and 2 rows, {count_rule(n)} TOP ROW: the front view (slight 3/4 front, facing the viewer) of each "
              "form, from left to right. BOTTOM ROW: the back view (seen from behind, slight 3/4 back) of the SAME form "
              "that is directly above it. Every figure is drawn whole, centered in its own cell, never touching or "
              "overlapping another figure, with clear magenta space between all figures.")
    return ("Original creature design for a cute 2D monster-collecting RPG: ONE creature shown in "
            f"{n} alternate form{'s' if n > 1 else ''}. " + STYLE + " " + layout + " All forms are the SAME species: "
            "same body shape, same size, same pose and same face; only the colors and a few small parts change as "
            "described. " + CLEAN + f" The creature, about {base['dex']['height']} m tall: {base['art'].strip()} "
            "The forms: " + forms)


def prompt_for(line: list[dict]) -> str:
    if line[0].get("formsOf"):
        return forms_prompt(line)
    n = len(line)
    words = STAGE_WORD[n]
    desc = []
    for i, s in enumerate(line):
        types = "/".join(s["types"])
        desc.append(f"{i + 1}) {words[i]}, {types} type, about {s['dex']['height']} m tall: {s['art'].strip()}")
    # 体験版の 種族から 進化する 1 枚（prevoArt）: 進化前の 色と 特徴を 引きつぐ（参照の 絵を そえる ことも ある）
    if n == 1 and line[0].get("prevoArt"):
        desc[0] += (" It is the evolved form of this smaller creature (shown in the reference image when one is given): "
                    + line[0]["prevoArt"].strip() + " Keep that creature's colour scheme and signature features so they "
                    "are clearly related, but make this form bigger, stronger and more detailed. Draw only the evolved form.")
    if n == 1:
        return ("Original creature design for a cute 2D monster-collecting RPG. " + STYLE + " "
                "Two views of the SAME creature side by side, both whole and the same size, with wide magenta space "
                "between them. LEFT: front view facing the viewer (slight 3/4 front). RIGHT: back view of the same "
                "creature seen from behind (slight 3/4 back). " + CLEAN + " Creature: " + desc[0])
    return ("Original creature designs for a cute 2D monster-collecting RPG: one evolution family of "
            f"{n} creatures. " + STYLE + f" Layout: {n} columns and 2 rows, {count_rule(n)} TOP ROW: the front view (slight 3/4 "
            "front, facing the viewer) of each creature, from left to right in evolution order. BOTTOM ROW: the back "
            "view (seen from behind, slight 3/4 back) of the SAME creature that is directly above it. Every figure is "
            "drawn whole, centered in its own cell, never touching or overlapping another figure, with clear magenta "
            "space between all figures. Later stages are drawn larger. Keep the family's color scheme and signature "
            "features so they are clearly related. " + CLEAN + " The creatures: " + " ".join(desc))


def aspect_for(n: int) -> str:
    return {1: "3:2", 2: "4:3", 3: "16:9"}[n]


def load(path: pathlib.Path) -> list[dict]:
    return json.loads(path.read_text())


def cmd_plan(a: argparse.Namespace) -> None:
    species = load(a.species)
    only = set(a.only.split(",")) if a.only else None
    jobs = []
    seen: set[str] = set()
    for ln in lines_of(species):
        ids = [s["id"] for s in ln]
        if only and not (only & set(ids)):
            continue
        if a.skip and set(ids) <= set(a.skip.split(",")):
            continue
        if a.skip_existing and all((ROOT / "public/sprites/monsters" / f"{i}_front.png").exists() for i in ids if i not in seen):
            seen.update(ids)
            continue
        seen.update(ids)
        jobs.append({"name": job_name(ln), "model": MODEL, "aspect": aspect_for(len(ln)), "prompt": prompt_for(ln),
                     "ids": ids, "sizes": sizes_for(ln)})
    a.out.write_text(json.dumps(jobs, ensure_ascii=False, indent=1))
    print(f"{len(jobs)} 枚（{sum(len(j['ids']) for j in jobs)} 種族ぶん）-> {a.out}")


def find_raw(rawdir: pathlib.Path, name: str) -> pathlib.Path | None:
    for ext in ("png", "jpg", "jpeg", "webp"):
        p = rawdir / f"{name}.{ext}"
        if p.exists():
            return p
    hits = sorted(rawdir.glob(f"{name}*"))
    return hits[-1] if hits else None


def cmd_slice(a: argparse.Namespace) -> None:
    species = load(a.species)
    msize = load(a.sizes)
    only = set(a.only.split(",")) if a.only else None
    done_ids: set[str] = set()
    made = []
    todo = []
    for ln in lines_of(species):
        ids = [s["id"] for s in ln]
        if only and not (only & set(ids)):
            continue
        raw = find_raw(a.rawdir, job_name(ln))
        if not raw and job_name(ln) in PILOT_RAW:
            raw = ROOT / PILOT_RAW[job_name(ln)]
        if not raw:
            print(f"{job_name(ln)}: 生成画像がありません", file=sys.stderr)
            continue
        todo.append((ln, ids, raw))

    def run(item: tuple) -> subprocess.CompletedProcess:
        ln, ids, raw = item
        tmp = ROOT / "tmp/monster_slices" / job_name(ln)
        for old in tmp.glob("*.png"):
            old.unlink()  # 前回の切り出しを残さない
        dbg = ROOT / "tmp/monster_debug" / f"{job_name(ln)}.png"
        z = [msize[i] for i in ids]
        return subprocess.run([sys.executable, str(ROOT / "tools/pixelize/monster_sheet.py"), str(raw), str(tmp),
                               "--ids", ",".join(ids),
                               "--sizes", ",".join(str(v["front"]) for v in z),
                               "--back-sizes", ",".join(str(v["back"]) for v in z),
                               "--big-sizes", ",".join(str(v["big"]) for v in z),
                               "--max-h", str(FRONT_MAX_H), "--back-max-h", str(BACK_MAX_H),
                               "--debug", str(dbg)],
                              capture_output=True, text=True)

    # 切り出しは並列に。書き出しは元の順（分岐の 1 枚目が、たねの姿を決める）
    with ThreadPoolExecutor(max_workers=a.jobs) as ex:
        results = list(ex.map(run, todo))
    for (ln, ids, raw), r in zip(todo, results):
        tmp = ROOT / "tmp/monster_slices" / job_name(ln)
        print((r.stdout + r.stderr).strip())
        a.outdir.mkdir(parents=True, exist_ok=True)
        for i in ids:
            if i in done_ids and not (only and i in only):
                continue  # 分岐の 2 枚目以降は、たねの姿を上書きしない
            for view in ("front", "back", "front_big"):
                src = tmp / f"{i}_{view}.png"
                if src.exists():
                    (a.outdir / src.name).write_bytes(src.read_bytes())
                elif view == "front_big":
                    (a.outdir / src.name).unlink(missing_ok=True)  # 強い個体でなくなった種族の古い絵
            done_ids.add(i)
            made.append(i)
    print(f"{len(made)} 種族 -> {a.outdir}")


def cmd_fetch(a: argparse.Namespace) -> None:
    """生成サービス（Higgsfield など）の 結果の URL を 元画像（art/monsters/raw/<job>.webp）に 取りこむ。
    results は {"mon_<ids>": {"url": "...", "job_id": "..."}}。jobs_log.json にも 記録する。"""
    from io import BytesIO
    from urllib.request import urlopen

    from PIL import Image

    res = load(a.results)
    log_path = a.rawdir / "jobs_log.json"
    log = json.loads(log_path.read_text()) if log_path.exists() else {}
    for name, r in res.items():
        data = urlopen(r["url"], timeout=120).read()  # noqa: S310
        im = Image.open(BytesIO(data)).convert("RGB")
        out = a.rawdir / f"{name}.webp"
        for old in a.rawdir.glob(f"{name}.*"):
            if old != out:
                old.unlink()
        im.save(out, "WEBP", lossless=True)
        prev = log.get(name, {})
        entry = {"job_id": r["job_id"], "source": a.source}
        if prev.get("job_id") and prev["job_id"] != r["job_id"]:
            entry["previous"] = [*prev.get("previous", []), prev["job_id"]]
            entry["regenerated"] = True
        if r.get("note"):
            entry["note"] = r["note"]
        log[name] = entry
        print(f"{name}: {im.size[0]}x{im.size[1]} -> {out}")
    log_path.write_text(json.dumps(log, ensure_ascii=False, indent=1) + "\n")  # 並びは そのまま（あとから 足した ものは 末尾）


def main() -> None:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("plan")
    p.add_argument("species", type=pathlib.Path)
    p.add_argument("out", type=pathlib.Path)
    p.add_argument("--only")
    p.add_argument("--skip-existing", action="store_true")
    p.add_argument("--skip", default="", help="作らない系統の種族 id（カンマ区切り。すでに絵があるものなど）")
    s = sub.add_parser("slice")
    s.add_argument("species", type=pathlib.Path)
    s.add_argument("rawdir", type=pathlib.Path)
    s.add_argument("outdir", type=pathlib.Path)
    s.add_argument("--sizes", type=pathlib.Path, required=True, help="種族ごとの格子（src/data/sizes.ts の MONSTER_SIZES を JSON にしたもの）")
    s.add_argument("--only")
    s.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2)), help="並列に切り出す数")
    f = sub.add_parser("fetch", help="生成サービスの 結果（URL）を 元画像に 取りこむ")
    f.add_argument("results", type=pathlib.Path)
    f.add_argument("rawdir", type=pathlib.Path)
    f.add_argument("--source", default="higgsfield")
    a = ap.parse_args()
    {"plan": cmd_plan, "slice": cmd_slice, "fetch": cmd_fetch}[a.cmd](a)


if __name__ == "__main__":
    main()

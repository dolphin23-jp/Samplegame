#!/usr/bin/env python3
"""モンスターの絵を、進化の系統ごとに 1 枚で生成してスプライトにする段取り。

1. 種族データを JSON にする:   node tools/dev/tsrun.mjs src/data/species.ts SPECIES_LIST tmp/species.json
2. 生成ジョブを作る:           monster_art.py plan tmp/species.json tmp/monster_jobs.json [--only a,b] [--skip-existing]
3. 生成する:                   gemini_image.py tmp/monster_jobs.json art/monsters/raw --budget 30 --per-job-max 0.3 --parallel 4
4. 切り分けてドット化する:      monster_art.py slice tmp/species.json art/monsters/raw public/sprites/monsters [--only ...]
   （確認用の一覧 art/monsters/contact_*.png も作る）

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

from PIL import Image, ImageDraw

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
    has_parent = {t for ts in targets.values() for t in ts} | {s["id"] for s in species if s.get("prevo")}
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


def sizes_for(line: list[dict]) -> list[int]:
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


def prompt_for(line: list[dict]) -> str:
    n = len(line)
    words = STAGE_WORD[n]
    desc = []
    for i, s in enumerate(line):
        types = "/".join(s["types"])
        desc.append(f"{i + 1}) {words[i]}, {types} type, about {s['dex']['height']} m tall: {s['art'].strip()}")
    if n == 1:
        return ("Original creature design for a cute 2D monster-collecting RPG. " + STYLE + " "
                "Two views of the SAME creature side by side, both whole and the same size, with wide magenta space "
                "between them. LEFT: front view facing the viewer (slight 3/4 front). RIGHT: back view of the same "
                "creature seen from behind (slight 3/4 back). " + CLEAN + " Creature: " + desc[0])
    return ("Original creature designs for a cute 2D monster-collecting RPG: one evolution family of "
            f"{n} creatures. " + STYLE + f" Layout: {n} columns and 2 rows. TOP ROW: the front view (slight 3/4 "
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
    only = set(a.only.split(",")) if a.only else None
    done_ids: set[str] = set()
    made = []
    todo = []
    for ln in lines_of(species):
        ids = [s["id"] for s in ln]
        if only and not (only & set(ids)):
            continue
        raw = find_raw(a.rawdir, job_name(ln))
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
        return subprocess.run([sys.executable, str(ROOT / "tools/pixelize/monster_sheet.py"), str(raw), str(tmp),
                               "--ids", ",".join(ids), "--sizes", ",".join(map(str, sizes_for(ln))), "--debug", str(dbg)],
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
            for view in ("front", "back"):
                src = tmp / f"{i}_{view}.png"
                if src.exists():
                    (a.outdir / src.name).write_bytes(src.read_bytes())
            done_ids.add(i)
            made.append(i)
    contact(species, made, a.outdir)


def contact(species: list[dict], ids: list[str], outdir: pathlib.Path) -> None:
    """確認用の一覧（正面と背面、名前つき）。"""
    if not ids:
        return
    names = {s["id"]: f"{s['num']:03d} {s['id']}" for s in species}
    per = 30
    for page in range(0, len(ids), per):
        chunk = ids[page:page + per]
        cols = 6
        rows = (len(chunk) + cols - 1) // cols
        cw, ch = 2 * 160 + 8, 160 + 18
        sheet = Image.new("RGBA", (cols * cw, rows * ch), (180, 200, 180, 255))
        d = ImageDraw.Draw(sheet)
        for k, i in enumerate(chunk):
            x, y = (k % cols) * cw, (k // cols) * ch
            for j, view in enumerate(("front", "back")):
                p = outdir / f"{i}_{view}.png"
                if p.exists():
                    im = Image.open(p).convert("RGBA")
                    sheet.paste(im, (x + j * 164, y + 16), im)
            d.text((x + 4, y + 2), names.get(i, i), fill=(0, 0, 0))
        out = ROOT / "art/monsters" / f"contact_{page // per + 1:02d}.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(out)
        print(f"一覧: {out}")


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
    s.add_argument("--only")
    s.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2)), help="並列に切り出す数")
    a = ap.parse_args()
    {"plan": cmd_plan, "slice": cmd_slice}[a.cmd](a)


if __name__ == "__main__":
    main()

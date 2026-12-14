#!/usr/bin/env bash
# 追加の絵（歩くキャラ・トレーナー・建物・置き物・地面・戦闘背景）を、AI が描いた元画像（art/**/raw/*.webp）から作り直す。
# 使い方: tools/pixelize/build_more_assets.sh [chars|trainers|buildings|props|tex|battle|all]   （省略時は all）
# 元画像はロスレス WebP。数値を変えて作り直すときは、このファイルを直して実行する。
# 元画像・モデル・プロンプト・費用の一覧は art/README_assets.md、プロンプトの全文は art/*/prompts_*.json。
set -euo pipefail
cd "$(dirname "$0")/../.."
WHAT=${1:-all}
S=tools/pixelize/sheet.py
X=tools/pixelize/texture.py
F=public/sprites/field
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
want() { [ "$WHAT" = all ] || [ "$WHAT" = "$1" ]; }

# ------------------------------------------------------------------ 補助（Python）
# regrid: 歩行シートの 12 体を見つけて、等間隔の 3×4 マスに並べ直す（AI のシートはマスの幅がそろっていないことがあり、
#         そのまま --grid で切ると隣のコマの髪がはみ出したり、コマが欠けたりする）。足元はマスの下端にそろえる。
cat > "$TMP/regrid.py" <<'PY'
import sys, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(pathlib.Path("tools/pixelize").resolve()))
from sheet import load_masked  # noqa: E402

src, dst = sys.argv[1], sys.argv[2]
cols, rows = map(int, sys.argv[3].lower().split("x"))
rgb, mask = load_masked(pathlib.Path(src), 70.0)
n_want = cols * rows
lab, n = ndimage.label(ndimage.binary_dilation(mask, iterations=4), structure=np.ones((3, 3)))
lab = np.where(mask, lab, 0)
areas = np.bincount(lab.ravel(), minlength=n + 1)
areas[0] = 0
order = [int(i) for i in np.argsort(areas)[::-1] if areas[i] > 0]
if len(order) < n_want or areas[order[n_want - 1]] < 0.25 * areas[order[0]]:
    sys.exit(f"regrid: {src} に {n_want} 体が見つからない")
main = order[:n_want]
sl = ndimage.find_objects(lab)
box = {k: sl[k - 1] for k in main}
group = {k: k for k in main}
for k in order[n_want:]:  # 小さな破片は、いちばん近い体にくっつける
    s = sl[k - 1]
    cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
    def dist(m):
        b = box[m]
        dy = max(b[0].start - cy, 0, cy - b[0].stop)
        dx = max(b[1].start - cx, 0, cx - b[1].stop)
        return dx * dx + dy * dy
    group[k] = min(main, key=dist)
figs = []
for m in main:
    own = np.isin(lab, [k for k, g in group.items() if g == m])
    ys, xs = np.nonzero(own)
    figs.append(dict(own=own, y0=ys.min(), y1=ys.max() + 1, x0=xs.min(), x1=xs.max() + 1))
figs.sort(key=lambda f: (f["y0"] + f["y1"]) / 2)
grid = [sorted(figs[r * cols:(r + 1) * cols], key=lambda f: (f["x0"] + f["x1"]) / 2) for r in range(rows)]
mw = max(f["x1"] - f["x0"] for f in figs)
mh = max(f["y1"] - f["y0"] for f in figs)
pad = 24
cw, ch = mw + 2 * pad, mh + 2 * pad
out = np.zeros((rows * ch, cols * cw, 4), dtype=np.uint8)
rgba = np.concatenate([np.clip(rgb, 0, 255).astype(np.uint8), (mask * 255).astype(np.uint8)[..., None]], axis=2)
for r, row in enumerate(grid):
    for c, f in enumerate(row):
        sub = rgba[f["y0"]:f["y1"], f["x0"]:f["x1"]].copy()
        sub[~f["own"][f["y0"]:f["y1"], f["x0"]:f["x1"]]] = 0
        h, w = sub.shape[:2]
        oy, ox = r * ch + ch - pad - h, c * cw + (cw - w) // 2
        out[oy:oy + h, ox:ox + w] = np.where(sub[..., 3:] > 0, sub, out[oy:oy + h, ox:ox + w])
Image.fromarray(out, "RGBA").save(dst)
PY

# ------------------------------------------------------------------ 歩くキャラ（32×48 × 12 コマ、下・左・右・上 × 左足・立ち・右足）
# 名前:背の高さ（ドット。主人公は 44、子どもは低め、大人は高め）[:元画像名（省略時は 名前_gpt）]
# tetsuji と bugkid は 2 枚目を採用（1 枚目 *_v1_gpt.webp は既存作品に似すぎたため不採用。元画像だけ残す）
CHARS="kai:44 tsukumo:46 mama:45 kai_mama:45 hayate:46 hotaru:42 tetsuji:46:tetsuji_v2_gpt raika:44 nagisa:46 kagari:46 miko:43
ryuzen:45 e_hyoka:46 e_gouki:47 e_yami:46 e_hime:45 champion:47 yunagi:47 shigure:46 tsumuji:46 grunt_m:45 grunt_f:45
boy:40 girl:40 man:46 woman:45 oldman:43 oldwoman:41 hiker:46 swimmer_m:45 swimmer_f:44 fisher:45 scientist:45
worker:46 sailor:46 bugkid:39:bugkid_v2_gpt lass:43 ace_m:45 ace_f:45 shrine:46 nurse:45 clerk:45 guard:46 mystic:45 skier:45
mikaze:47"
if want chars; then
  mkdir -p "$F/chars"
  for e in $CHARS; do
    IFS=: read -r n h stem <<< "$e"
    raw=art/chars/raw/${stem:-${n}_gpt}.webp
    [ -f "$raw" ] || { echo "skip $n (元画像なし)"; continue; }
    python3 "$TMP/regrid.py" "$raw" "$TMP/$n.png" 3x4
    python3 $S "$TMP/$n.png" "$F/chars/$n" --grid 3x4 --frame 32x48 --fit-h "$h" --colors 24 --dark-bias 1.15 --strip
  done
fi

# ------------------------------------------------------------------ 補助（Python）その 2
# cutfit: 物体シートを切り分ける。物体ごとに自分のパレット（k-means）を作るので、肌の色や小さな部分の色が残る。
#   --fit-h N … シート全体で 1 つの縮尺（いちばん背の高い物体が N ドット）  --sizes 名前=w64|h48|64x40 … 物体ごとの大きさ
#   --flood T … 背景が透明でもマゼンタでもないシート用（四辺につながった背景色を T 以内の色差で消す）
cat > "$TMP/cutfit.py" <<'PY'
"""Cut the objects of an AI sheet (magenta / transparent background) into pixel sprites.
Each object gets its OWN k-means palette (so skin tones / small colour areas survive) and either
  --fit-h N          one shared scale for the whole sheet (tallest object = N px), or
  --sizes a=w64,b=h48,c=64x40   a per-object target: width, height or a box to fit into.
usage: cutfit.py INPUT OUT_PREFIX --names a,b,c (--fit-h N | --sizes ...) [--colors K] [--gap G]"""
import argparse, json, math, pathlib, sys
import numpy as np
from scipy import ndimage
sys.path.insert(0, "tools/pixelize")
from sheet import load_masked, assign, find_objects, cut_object, tidy  # noqa: E402
from pixelize import kmeans, outline, to_image  # noqa: E402


def scale_for(spec: str, bw: int, bh: int) -> float:
    if spec.startswith("w"):
        return bw / float(spec[1:])
    if spec.startswith("h"):
        return bh / float(spec[1:])
    w, h = (float(v) for v in spec.lower().split("x"))
    return max(bw / w, bh / h)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("prefix")
    ap.add_argument("--names", required=True)
    ap.add_argument("--fit-h", type=int)
    ap.add_argument("--sizes", default="")
    ap.add_argument("--colors", type=int, default=24)
    ap.add_argument("--gap", type=int, default=10)
    ap.add_argument("--min-area", type=int, default=1500)
    ap.add_argument("--coverage", type=float, default=0.45)
    ap.add_argument("--dark-bias", type=float, default=1.2)
    ap.add_argument("--key", type=float, default=70.0)
    ap.add_argument("--only", default="", help="comma separated names to write (others are skipped)")
    ap.add_argument("--flood", type=float, default=0, help="opaque sheet: remove the border-connected background within this RGB distance")
    a = ap.parse_args()
    names = a.names.split(",")
    sizes = dict(kv.split("=") for kv in a.sizes.split(",") if kv)
    rgb, mask = load_masked(pathlib.Path(a.input), a.key)
    if a.flood:
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        near = np.sqrt(((rgb - np.median(border, axis=0)) ** 2).sum(-1)) < a.flood
        lab, _ = ndimage.label(near)
        edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        mask = ~np.isin(lab, edge[edge > 0])
    objs = find_objects(mask, a.gap, a.min_area)
    if len(objs) != len(names):
        boxes = [(sl[1].start, sl[0].start, sl[1].stop - sl[1].start, sl[0].stop - sl[0].start) for sl, _ in objs]
        sys.exit(f"{a.input}: found {len(objs)} objects, expected {len(names)}: {boxes}")
    shared = max(sl[0].stop - sl[0].start for sl, _ in objs) / a.fit_h if a.fit_h else None
    only = set(a.only.split(",")) if a.only else None
    report = []
    for name, (sl, own) in zip(names, objs):
        if only is not None and name not in only:
            continue
        bh, bw = own.shape
        s = shared or scale_for(sizes[name], bw, bh)
        px = rgb[sl][own]
        rng = np.random.default_rng(1)
        sample = px[rng.choice(len(px), min(len(px), 60000), replace=False)]
        pal = kmeans(sample, a.colors, iters=24)
        idx = np.full(mask.shape, -1, dtype=np.int32)
        sub = idx[sl]
        sub[own] = assign(px, pal)
        sprite = tidy(cut_object(idx, pal, sl, own, s, a.coverage, a.dark_bias))
        sprite, pal2 = outline(sprite, pal)
        img = to_image(sprite, pal2)
        bb = img.getbbox()
        if bb:
            img = img.crop(bb)
        out = pathlib.Path(f"{a.prefix}{name}.png")
        out.parent.mkdir(parents=True, exist_ok=True)
        img.save(out)
        report.append(f"{name} {img.width}x{img.height} s={s:.2f}")
    print(f"{pathlib.Path(a.input).name}: " + "; ".join(report))


if __name__ == "__main__":
    main()
PY
# gridtex: もともと周期どおりに描かれた地面（タイル目地・しま模様）を、texture.py の「半分ずらして混ぜる」処理なしで
#          ドット化する（目地や石の色がにじまない）。--blend-x / --blend-y で片方の向きだけ混ぜられる。
cat > "$TMP/gridtex.py" <<'PY'
"""Pixelize a texture whose AI source is ALREADY periodic (tile grids, stripes) without the half-shift blend of
texture.py, so grout lines and slab colours stay intact.  --blend-x / --blend-y apply texture.py's seam blend on
one axis only (e.g. wooden planks: rows are periodic, plank joints are not).
usage: gridtex.py INPUT OUTPUT [--factor 4] [--colors 10] [--gain 1] [--sat 1] [--blend-x] [--blend-y]"""
import argparse, pathlib, sys
import numpy as np
from PIL import Image
sys.path.insert(0, "tools/pixelize")
from texture import make_tileable_axis  # noqa: E402
from pixelize import kmeans  # noqa: E402
from sheet import assign  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("input")
ap.add_argument("output", type=pathlib.Path)
ap.add_argument("--factor", type=int, default=4)
ap.add_argument("--colors", type=int, default=10)
ap.add_argument("--gain", type=float, default=1.0)
ap.add_argument("--sat", type=float, default=1.0)
ap.add_argument("--blend-x", action="store_true")
ap.add_argument("--blend-y", action="store_true")
a = ap.parse_args()
img = np.asarray(Image.open(a.input).convert("RGB")).astype(np.float32)
f = a.factor
h, w = (img.shape[0] // f) * f, (img.shape[1] // f) * f
img = img[:h, :w]
if a.blend_x:
    img = make_tileable_axis(img, 1, 0.08, 1)
if a.blend_y:
    img = make_tileable_axis(img, 0, 0.08, 2)
grey = img.mean(axis=2, keepdims=True)
img = np.clip((grey + (img - grey) * a.sat) * a.gain, 0, 255)
px = img.reshape(-1, 3)
rng = np.random.default_rng(3)
pal = kmeans(px[rng.choice(len(px), 50000, replace=False)], a.colors, iters=24)
idx = assign(px, pal).reshape(h, w)
blocks = idx.reshape(h // f, f, w // f, f).transpose(0, 2, 1, 3).reshape(h // f, w // f, f * f)
counts = np.stack([(blocks == k).sum(-1) for k in range(len(pal))], axis=-1)
out = np.clip(pal[np.argmax(counts, axis=-1)], 0, 255).astype(np.uint8)
a.output.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(out, "RGB").save(a.output)
prev = pathlib.Path("art/field/preview") / (a.output.stem + "_2x2.png")
prev.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(np.tile(out, (2, 2, 1)), "RGB").resize((out.shape[1] * 4, out.shape[0] * 4), Image.NEAREST).save(prev)
print(a.output, out.shape[1], "x", out.shape[0], "colors", len(pal))
PY

# ------------------------------------------------------------------ トレーナー（戦闘用の全身。いちばん背の高い人が 156 ドット）
# 1 枚に 3 人。シートごとに縮尺は共通、パレットは 1 人ずつ（28 色）。p9 は 2 枚目（1 枚目は安全フィルタで生成されず）
TRAINERS="p1:kai,hayate,hotaru p2:raika,nagisa,kagari p3:miko,ryuzen,tetsuji p4:e_hyoka,e_gouki,e_yami
p5:e_hime,champion,yunagi p6:shigure,tsumuji,grunt_m p7:grunt_f,scientist,worker p8:boy,girl,bugkid
p9:hiker,swimmer_m,swimmer_f p10:fisher,sailor,oldman p11:lass,ace_m,ace_f p12:shrine,mystic,skier"
if want trainers; then
  mkdir -p public/sprites/trainers
  for e in $TRAINERS; do
    s=${e%%:*}; names=${e#*:}
    python3 "$TMP/cutfit.py" art/trainers/raw/sheet_${s}_gpt.webp public/sprites/trainers/ --names "$names" --fit-h 156 --colors 28 --gap 3
  done
  python3 "$TMP/cutfit.py" art/trainers/raw/player_back_gpt.webp public/sprites/trainers/ --names player_back --fit-h 156 --colors 28 --gap 3
  # バトル施設の あるじ（1 人だけの 絵）
  python3 "$TMP/cutfit.py" art/trainers/raw/mikaze_gpt.webp public/sprites/trainers/ --names mikaze --fit-h 156 --colors 28 --gap 3
  # クリア後の「そらの おうじゃ」（数年後の 体験版の 主人公）
  python3 "$TMP/cutfit.py" art/trainers/raw/sora_ouja_gpt.webp public/sprites/trainers/ --names sora_ouja --fit-h 156 --colors 28 --gap 3
fi

# ------------------------------------------------------------------ 建物（正面・少し上から。幅 ≒ タイル数×32、高さ ≦ タイル数×32+56）
# 大きさは「幅x高さの枠に収める」。b1 は背景が白く塗られて出てきたので --flood で消す。
# b2 の shop・b3 の tower・b4（city_a/city_b）は不採用（shop の飾り窓に既存作品に似た玉、tower と city は縦長すぎ）→ b8・b9 を使う
# b10 は バトル施設の やかた（2 案の 右）
B=$F/buildings
if want buildings; then
  mkdir -p "$B"
  R=art/buildings/raw
  python3 "$TMP/cutfit.py" $R/sheet_b1_gpt.webp $B/ --names lab,heal --sizes lab=224x216,heal=192x216 --colors 32 --flood 70
  python3 "$TMP/cutfit.py" $R/sheet_b2_gpt.webp $B/ --names shop,cabin,hut_snow --only cabin,hut_snow --sizes cabin=128x184,hut_snow=160x184 --colors 32
  python3 "$TMP/cutfit.py" $R/sheet_b3_gpt.webp $B/ --names trial,tower --only trial --sizes trial=256x248 --colors 32
  python3 "$TMP/cutfit.py" $R/sheet_b5_gpt.webp $B/ --names harbor,lighthouse --sizes harbor=256x184,lighthouse=96x280 --colors 32
  python3 "$TMP/cutfit.py" $R/sheet_b6_gpt.webp $B/ --names shrine,ruin_gate --sizes shrine=192x216,ruin_gate=192x216 --colors 32
  python3 "$TMP/cutfit.py" $R/sheet_b7_gpt.webp $B/ --names tent,gate,cave_mouth --sizes tent=128x152,gate=128x152,cave_mouth=96x152 --colors 32 --gap 2
  python3 "$TMP/cutfit.py" $R/sheet_b8_gpt.webp $B/ --names city_a,city_b --sizes city_a=192x248,city_b=192x248 --colors 32
  python3 "$TMP/cutfit.py" $R/sheet_b9_gpt.webp $B/ --names tower,shop --sizes tower=192x312,shop=160x184 --colors 32
  # バトル施設 かざしるべの やかた（b10 は 2 つの 案。右の 案を つかう。左は つばさの しるしが 試練の 建物に にているので 不採用）
  python3 "$TMP/cutfit.py" $R/sheet_b10_gpt.webp $B/ --names kazashirube_a,kazashirube --only kazashirube --sizes kazashirube=256x248 --colors 32
  # ミハテの ヨツツジの いちば（b11 は 2 つの 案。左の しまの おおやねを つかう。まんなかの 入口の 奥の すきまは fillholes で ぬる）
  python3 "$TMP/cutfit.py" $R/sheet_b11_gpt.webp "$TMP/" --names market,market_b --only market --sizes market=256x184 --colors 32
  python3 tools/pixelize/fillholes.py "$TMP/market.png" $B/market.png
fi

# ------------------------------------------------------------------ 置き物（屋外・屋内。1 つずつパレット 18 色）
# o2 の buoy と statue は不採用（buoy が既存作品の玉に似る、statue は念のため）→ o4 を使う
P=$F/props
if want props; then
  mkdir -p "$P"
  R=art/props/raw
  python3 "$TMP/cutfit.py" $R/sheet_o1_gpt.webp $P/ --colors 18 --names crate,lamp,bench,mailbox,flowerbed,well,sign_board,pc_terminal \
    --sizes crate=h28,lamp=h48,bench=w44,mailbox=h30,flowerbed=w40,well=w40,sign_board=w36,pc_terminal=h40
  python3 "$TMP/cutfit.py" $R/sheet_o2_gpt.webp $P/ --colors 18 --names boat,buoy,anchor,shell,statue,torii,lantern,fountain \
    --only boat,anchor,shell,torii,lantern,fountain --sizes boat=w56,anchor=h32,shell=w20,torii=w64,lantern=h40,fountain=w64
  python3 "$TMP/cutfit.py" $R/sheet_o3_gpt.webp $P/ --colors 18 --names snowman,cart,pickaxe_rack,rune_stone,boulder,cactus \
    --sizes snowman=h34,cart=w44,pickaxe_rack=h36,rune_stone=h40,boulder=w36,cactus=h36
  python3 "$TMP/cutfit.py" $R/sheet_o4_gpt.webp $P/ --colors 18 --names buoy,statue --sizes buoy=h32,statue=h48
  python3 "$TMP/cutfit.py" $R/sheet_i1_gpt.webp $P/ --colors 18 --names bed,table,chair,bookshelf,tv,plant,stove,fridge \
    --sizes bed=h48,table=w48,chair=h30,bookshelf=h48,tv=w32,plant=h36,stove=h40,fridge=h48
  python3 "$TMP/cutfit.py" $R/sheet_i2_gpt.webp $P/ --colors 18 --names sofa,desk,pc,heal_machine,shelf_goods,counter_top,clock,vase \
    --sizes sofa=w56,desk=w48,pc=w28,heal_machine=w48,shelf_goods=h48,counter_top=w64,clock=h32,vase=h26
  python3 "$TMP/cutfit.py" $R/sheet_i3_gpt.webp $P/ --colors 18 --names rug,window,machine,cushion,kotatsu,altar \
    --sizes rug=64x40,window=32x28,machine=h44,cushion=w26,kotatsu=w48,altar=w48
  # 大きな置き物（足もとの広さ w,h を持つ decor で使う）
  python3 "$TMP/cutfit.py" $R/sacred_tree_gpt.webp $P/ --colors 24 --names sacred_tree --sizes sacred_tree=w128
fi

# ------------------------------------------------------------------ 地面（256×256、継ぎ目なし。確認用の 2×2 は art/field/preview/*_2x2.png）
# 目地・しま模様のもの（元画像が 128px 周期でぴったり描かれている）は gridtex、それ以外は texture.py（半分ずらして混ぜる）
# 暗すぎる元画像（cave / dirt / ash）は --gain で明るくする
if want tex; then
  R=art/tex/raw
  python3 "$TMP/gridtex.py" $R/tex_pave_gnb21.webp      $F/tex_pave.png      --colors 12
  python3 "$TMP/gridtex.py" $R/tex_tilef_gnb21.webp     $F/tex_tilef.png     --colors 8
  python3 "$TMP/gridtex.py" $R/tex_ruinfloor_gnb21.webp $F/tex_ruinfloor.png --colors 12
  python3 "$TMP/gridtex.py" $R/tex_iwall_gnb21.webp     $F/tex_iwall.png     --colors 8
  python3 "$TMP/gridtex.py" $R/tex_floor_gnb21.webp     $F/tex_floor.png     --colors 10 --blend-x
  python3 $X $R/tex_sand_gnb21.webp  $F/tex_sand.png  --factor 4 --colors 10
  python3 $X $R/tex_snow_gnb21.webp  $F/tex_snow.png  --factor 4 --colors 8
  python3 $X $R/tex_cave_gnb21.webp  $F/tex_cave.png  --factor 4 --colors 10 --gain 1.8
  python3 $X $R/tex_dirt_gnb21.webp  $F/tex_dirt.png  --factor 4 --colors 10 --gain 2.5
  python3 $X $R/tex_ash_gnb21.webp   $F/tex_ash.png   --factor 4 --colors 7 --gain 2.0 --sat 0.9
  python3 $X $R/tex_rock_gnb21.webp  $F/tex_rock.png  --factor 4 --colors 12
  python3 $X $R/tex_ice_gnb21.webp   $F/tex_ice.png   --factor 4 --colors 10
  python3 $X $R/tex_lava_gnb21.webp  $F/tex_lava.png  --factor 4 --colors 12 --flatten 0
  python3 $X $R/tex_cloud_gnb21.webp $F/tex_cloud.png --factor 4 --colors 10
fi

# ------------------------------------------------------------------ 戦闘背景（640×360）
# 16:9 に切り抜き → 1280×720 → 48 色に減色（k-means）→ 2×2 ごとの多数決で 640×360（同数ならブロック平均に近い色）
cat > "$TMP/bg.py" <<'PY'
import sys, pathlib
import numpy as np
from PIL import Image
sys.path.insert(0, str(pathlib.Path("tools/pixelize").resolve()))
from pixelize import kmeans  # noqa: E402
from sheet import assign  # noqa: E402

src, dst, colors = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert("RGB")
W, H = im.size
nw = round(H * 16 / 9)
if nw <= W:
    im = im.crop(((W - nw) // 2, 0, (W - nw) // 2 + nw, H))
else:
    nh = round(W * 9 / 16)
    im = im.crop((0, (H - nh) // 2, W, (H - nh) // 2 + nh))
big = np.asarray(im.resize((1280, 720), Image.LANCZOS)).astype(np.float32)
px = big.reshape(-1, 3)
rng = np.random.default_rng(5)
pal = kmeans(px[rng.choice(len(px), 60000, replace=False)], colors, iters=20)
idx = assign(px, pal).reshape(720, 1280)
blocks = idx.reshape(360, 2, 640, 2).transpose(0, 2, 1, 3).reshape(360, 640, 4)
counts = np.stack([(blocks == k).sum(-1) for k in range(len(pal))], -1).astype(np.float32)
mean = big.reshape(360, 2, 640, 2, 3).mean((1, 3))
dist = ((mean[..., None, :] - pal[None, None]) ** 2).sum(-1)
small = (counts - dist / (dist.max() + 1) * 0.5).argmax(-1)
Image.fromarray(np.clip(pal[small], 0, 255).astype(np.uint8)).save(dst)
PY
# facility は Higgsfield の nano_banana_2_1 で 描いた（元画像は facility_hnb21.webp）
BGS="field forest cave mountain city beach sea volcano snow ruins sky shrine indoor trial tower night facility"
if want battle; then
  mkdir -p public/sprites/battle
  for n in $BGS; do
    raw=art/battle/raw/${n}_gnb21.webp
    [ -f "$raw" ] || raw=art/battle/raw/${n}_hnb21.webp
    [ -f "$raw" ] || { echo "skip battle $n (元画像なし)"; continue; }
    python3 "$TMP/bg.py" "$raw" "public/sprites/battle/$n.png" 48
    echo "battle $n"
  done
fi

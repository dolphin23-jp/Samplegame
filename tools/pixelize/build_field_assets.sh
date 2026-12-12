#!/usr/bin/env bash
# フィールドの絵（public/sprites/field/）を、AI が描いた元画像（art/field/raw/*.webp）から作り直す。
# 使い方: tools/pixelize/build_field_assets.sh [出力先フォルダ]   （省略時は public/sprites/field）
# 元画像はロスレス WebP。数値を変えて作り直すときは、このファイルを直して実行する。
set -euo pipefail
cd "$(dirname "$0")/../.."
R=art/field/raw
O=${1:-public/sprites/field}
S=tools/pixelize/sheet.py
X=tools/pixelize/texture.py
mkdir -p "$O"

# 物体（シート全体で 1 つのパレットを共有し、縮尺をそろえる）
python3 $S $R/trees_nb21.webp       "$O/tree_"  --fit-h 72 --colors 28 --names round,oak,pine,sakura
python3 $S $R/tallgrass_nb21.webp   "$O/tall_"  --fit-h 38 --colors 20 --gap 6 --gain 1.08 --sat 1.05 --no-outline
python3 $S $R/props_nb21.webp       "$O/prop_"  --scale 6.0 --colors 28 --gap 8 --names rock,bush,sign,stump,flowers,tufts,barrel,firewood
python3 $S $R/houses_front_gpt.webp "$O/house_" --scale 4.0 --colors 32 --gap 1 --names red,blue
python3 $S $R/ruins_front_gpt.webp  "$O/ruin_"  --scale 7.5 --colors 24 --names pillar,broken,wall,block

# 歩くキャラ（3 列 × 4 段のシート → 32×48 の 12 コマを横 1 列に）
python3 $S $R/player_sheet_gpt.webp "$O/player" --grid 3x4 --frame 32x48 --fit-h 44 --colors 20 --strip
python3 $S $R/npc_sheet_gpt.webp    "$O/npc1"   --grid 3x4 --frame 32x48 --fit-h 44 --colors 20 --strip

# 地面のテクスチャ（256×256、上下左右につながる）
python3 $X $R/grass_tex2_nb21.webp "$O/tex_grass.png"      --factor 4 --colors 10 --sat 0.82 --gain 1.0
python3 $X $R/grass_tex_nb21.webp  "$O/tex_grass_dark.png" --factor 4 --colors 10 --sat 0.78 --gain 1.08
python3 $X $R/path_tex_nb21.webp   "$O/tex_path.png"       --factor 4 --colors 10 --sat 0.85
python3 $X $R/water_tex_nb21.webp  "$O/tex_water.png"      --factor 4 --colors 8 --flatten 0

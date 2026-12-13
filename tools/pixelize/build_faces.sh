#!/usr/bin/env bash
# 顔絵（public/sprites/faces/<id>_<表情>.png、96×96）を 表情シート（art/faces/raw/<id>.webp、3 列 × 2 段）から 作り直す。
# 使い方: tools/pixelize/build_faces.sh
# 表情の 名前は 読み順（上の 段の 左から）。src/world/mihate/cast.ts の CAST[...].expr の 値と 同じ 名前に する。
# 元画像・プロンプト・費用は art/README_assets.md の Portraits、プロンプトの 全文は art/faces/prompts_faces.json。
set -euo pipefail
cd "$(dirname "$0")/../.."
P=tools/pixelize/faces.py
R=art/faces/raw
O=public/sprites/faces
FACES="mh_player:normal,smile,surprised,determined,worried,laugh
mh_nagame:smile,excited,thinking,worried,serious,sheepish:--alpha 200 --min-area 3000
mh_kei:smug,annoyed,determined,shocked,sad,smile
mh_hakobe:grin,surprised,pout,worried,sparkle,determined
mh_ito:smile,laugh,serious,nostalgic,worried,surprised
mh_abumi:normal,laugh,serious,determined,angry,worried
mh_kuga:stern,smile,pained,angry,regret,proud
mh_fusen:normal,smile,surprised,worried,serious,laugh
mh_nijimi:grin,laugh,bored,surprised,wink,serious
mh_bokashi:mask,mask_battle,sad_smile,determined,tears,relief"
mkdir -p "$O"
while IFS=: read -r id names opts; do
  # shellcheck disable=SC2086
  python3 $P "$R/${id}.webp" "$O/$id" --names "$names" ${opts:-}
done <<< "$FACES"

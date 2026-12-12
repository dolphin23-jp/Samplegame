#!/usr/bin/env bash
# モンスターの戦闘の絵（public/sprites/monsters/<id>_front.png・_back.png・_front_big.png）を、
# 系統ごとの元画像（art/monsters/raw/mon_*.webp、パイロットの 2 種は art/pilot/raw/）から、サイズクラスの格子で作り直す。
# 大きさは src/data/sizes.ts（クラス・格子・高さの上限）。クラスを直したら これを実行する。
# 使い方: tools/pixelize/build_monsters.sh [種族id,種族id,...]   （省略時は 150 種すべて。系統ごと作り直す）
# 確認用の一覧 art/monsters/contact_*.png も作り直す。切り出しの様子は tmp/monster_debug/*.png
set -euo pipefail
cd "$(dirname "$0")/../.."
ONLY=${1:-}
mkdir -p tmp
node tools/dev/tsrun.mjs src/data/species.ts SPECIES_LIST tmp/species.json
node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES tmp/sizes.json
python3 tools/gen/monster_art.py slice tmp/species.json art/monsters/raw public/sprites/monsters --sizes tmp/sizes.json ${ONLY:+--only "$ONLY"}
python3 tools/pixelize/monster_contact.py tmp/species.json tmp/sizes.json public/sprites/monsters art/monsters

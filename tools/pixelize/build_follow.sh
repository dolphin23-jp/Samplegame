#!/usr/bin/env bash
# つれあるき（フィールドで主人公のうしろを歩く 手持ちの先頭）の小さな絵 public/sprites/follow/<id>.png を、
# 戦闘の絵と同じ元画像（art/monsters/raw/）から作り直す。AI の生成は使わない。
# 大きさは src/data/sizes.ts のサイズクラス。確認用の一覧は art/monsters/follow_contact.png
# 使い方: tools/pixelize/build_follow.sh [種族id,種族id,...]   （省略時は 150 種すべて）
set -euo pipefail
cd "$(dirname "$0")/../.."
ONLY=${1:-}
mkdir -p tmp
node tools/dev/tsrun.mjs src/data/species.ts SPECIES_LIST tmp/species.json
node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES tmp/sizes.json
python3 tools/pixelize/follow_sprites.py tmp/species.json tmp/sizes.json art/monsters/raw public/sprites/follow \
  ${ONLY:+--only "$ONLY"} --contact art/monsters/follow_contact.png

#!/usr/bin/env bash
# ミハテ（本編）の 人物の 絵を、AI が描いた 元画像（art/chars/raw/mh_*.webp・art/trainers/raw/sheet_mh*.webp）から 作り直す。
# 使い方: tools/pixelize/build_mihate_cast.sh [chars|trainers|road|all]   （省略時は all）。顔絵は build_faces.sh
# road は 道の トレーナーの 肩書きの 絵（みならい そくずし・たびの しょうにん など。歩く 絵と 戦闘の 絵）
# 体験版の 絵（build_more_assets.sh）と 同じ 手順・同じ 数値（regrid → sheet.py、cutfit）。
# 元画像・プロンプト・費用は art/README_assets.md の「Mihate cast」、プロンプトの 全文は art/chars/prompts_walk_mihate.json と
# art/trainers/prompts_trainers_mihate.json。
set -euo pipefail
cd "$(dirname "$0")/../.."
WHAT=${1:-all}
want() { [ "$WHAT" = all ] || [ "$WHAT" = "$1" ]; }
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
F=public/sprites/field

# 歩くキャラ（32×48 × 12 コマ）。名前:背の高さ（ドット。子どもは 低め、大人は 高め。クガは 杖の ぶん 高く）[:regrid の ふくらまし]
# mh_yohaku_m は 刷毛と ランタンが となりの コマに とどくので ふくらましを 2 に
CHARS="mh_kei:44 mh_nagame:46 mh_hakobe:41 mh_ito:41 mh_abumi:47 mh_kuga:48 mh_fusen:45 mh_nijimi:47 mh_yohaku_m:45:2 mh_yohaku_f:45
mh_hishi:46 mh_hani:44 mh_yasuri:46 mh_zarame:40 mh_yumeji:48 mh_otogi:40 mh_touge:46
mh_bokashi:45 mh_kasure:48 mh_usuzumi:48 mh_tabi:43 mh_koma:37
mh_kochi:45 mh_hizakari:47 mh_irihi:44 mh_hokushin:47"
if want chars; then
  for e in $CHARS; do
    IFS=: read -r n h dil <<< "$e"
    raw=art/chars/raw/${n}.webp
    [ -f "$raw" ] || { echo "skip $n (元画像なし)"; continue; }
    python3 tools/pixelize/regrid.py "$raw" "$TMP/$n.png" 3x4 ${dil:-4}
    python3 tools/pixelize/sheet.py "$TMP/$n.png" "$F/chars/$n" --grid 3x4 --frame 32x48 --fit-h "$h" --colors 24 --dark-bias 1.15 --strip
  done
  # ミハテの 主人公（体験版の player.png とは 別。帽子の つばの 影で 顔が つぶれるので 明るく・色を 多めに）
  python3 tools/pixelize/regrid.py art/chars/raw/mh_player.webp "$TMP/mh_player.png" 3x4 4
  python3 tools/pixelize/sheet.py "$TMP/mh_player.png" "$F/chars/mh_player" --grid 3x4 --frame 32x48 --fit-h 44 --colors 28 --dark-bias 1.0 --gain 1.2 --sat 1.15 --strip
fi

# トレーナー（戦闘の 全身。いちばん 背の 高い 人が 156 ドット。1 枚に 3 人、パレットは 1 人ずつ 28 色）
TRAINERS="mh1:mh_kei,mh_abumi,mh_nijimi mh2:mh_hakobe,mh_nagame,mh_ito mh3:mh_yohaku_m,mh_yohaku_f,mh_kuga
mh4:mh_hishi,mh_hani,mh_yasuri mh5:mh_zarame,mh_yumeji,mh_otogi mh6:mh_touge,mh_tabi,mh_koma
mh7:mh_bokashi,mh_kasure,mh_usuzumi mh8:mh_kochi,mh_hizakari,mh_irihi"
if want trainers; then
  for e in $TRAINERS; do
    s=${e%%:*}; names=${e#*:}
    python3 tools/pixelize/cutfit.py art/trainers/raw/sheet_${s}.webp public/sprites/trainers/ --names "$names" --fit-h 156 --colors 28 --gap 3
  done
  # 四方守の ホクシン（1 人だけの 絵。ほかの 3 人と おなじ 高さ）
  python3 tools/pixelize/cutfit.py art/trainers/raw/sheet_mh9.webp public/sprites/trainers/ --names mh_hokushin --fit-h 156 --colors 28 --gap 3
  # ミハテの 主人公の 背中（膝から 上。体験版の player_back と 同じ 高さ）
  python3 tools/pixelize/cutfit.py art/trainers/raw/mh_player_back.webp public/sprites/trainers/ --names mh_player_back --fit-h 156 --colors 28 --gap 3
fi

# 道の トレーナーの 肩書きの 絵（WORLD.md §7.2。体験版の 絵の 代わりを なくす）。歩く 絵は 1 人 1 枚、戦闘の 絵は 1 枚に 3〜4 人
# 名前:背の高さ[:regrid の ふくらまし]。--fit-frame で 帽子・荷物・道具が 32 ドットの 枠から はみだす ぶんを 切らずに おさめる
# （横むきの 段は 2 ドットまで ずらし、それでも 出る ぶんは 体の 芯より 外だけ ちぢめる）ので、大人も 46 ドットに できる。
# 2 かいめ（mh_climber から あと）は 体験版の 絵を かりて いた 11 の 肩書き。mh_flowergirl・mh_runner は 白い 背景つきで
# とどいたので keybg.py で 抜いてから 切る
ROAD_CHARS="mh_apprentice_m:43 mh_apprentice_f:44 mh_merchant:46 mh_miner:46 mh_farmer:46 mh_clamdigger:40:2
mh_starreader:45 mh_glider:44 mh_rider:44 mh_reedcutter:45
mh_climber:44 mh_nomad:45 mh_herder:45 mh_islander:46 mh_apothecary:44 mh_smith:45 mh_flowergirl:43 mh_runner:46
mh_musician:42 mh_glider_m:45 mh_boatman:46"
KEYED="mh_flowergirl mh_runner"
ROAD_TRAINERS="mh10:mh_apprentice_m,mh_apprentice_f,mh_merchant,mh_miner mh11:mh_farmer,mh_rider,mh_reedcutter
mh13:mh_climber,mh_nomad,mh_herder,mh_islander mh14:mh_apothecary,mh_smith,mh_flowergirl,mh_runner"
if want road; then
  for e in $ROAD_CHARS; do
    IFS=: read -r n h dil <<< "$e"
    raw=art/chars/raw/${n}.webp
    [ -f "$raw" ] || { echo "skip $n (元画像なし)"; continue; }
    if [[ " $KEYED " == *" $n "* ]]; then python3 tools/pixelize/keybg.py "$raw" "$TMP/${n}_key.png"; raw=$TMP/${n}_key.png; fi
    python3 tools/pixelize/regrid.py "$raw" "$TMP/$n.png" 3x4 ${dil:-4}
    python3 tools/pixelize/sheet.py "$TMP/$n.png" "$F/chars/$n" --grid 3x4 --frame 32x48 --fit-h "$h" --colors 24 --dark-bias 1.15 --strip --fit-frame
  done
  for e in $ROAD_TRAINERS; do
    s=${e%%:*}; names=${e#*:}
    raw=art/trainers/raw/sheet_${s}.webp
    [ -f "$raw" ] || { echo "skip $s (元画像なし)"; continue; }
    python3 tools/pixelize/cutfit.py "$raw" public/sprites/trainers/ --names "$names" --fit-h 156 --colors 28 --gap 3
  done
  # mh12・mh15 は 子ども（しおひがり・がくし）が 大人と 同じ 背に ならないよう、1 人ずつ 高さを きめる
  python3 tools/pixelize/cutfit.py art/trainers/raw/sheet_mh12.webp public/sprites/trainers/ --names mh_clamdigger,mh_starreader,mh_glider \
    --sizes mh_clamdigger=h132,mh_starreader=h154,mh_glider=h156 --colors 28 --gap 3
  python3 tools/pixelize/cutfit.py art/trainers/raw/sheet_mh15.webp public/sprites/trainers/ --names mh_musician,mh_glider_m,mh_boatman \
    --sizes mh_musician=h140,mh_glider_m=h156,mh_boatman=h154 --colors 28 --gap 3
fi

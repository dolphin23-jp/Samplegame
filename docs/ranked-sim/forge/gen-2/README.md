# 型発掘 第2世代

- 生成: 2026-12-20T10:58:33.559Z（tools/dev/meta_forge.mts、開始時コミット 6cfa444a475c829bf33d360a500dd695daff51d9）
- 開始時の 構築数: 1,459（うち 過去の 発掘構築 259）→ 今回 採用 **164** 構築
- この 世代の 試合数: **7,894,819** 試合（screen 4,420,815 / holdout 1,007,188 / variants 1,180,672 / confirm 1,286,144）
- AI の 参照データ: 2,168,256 試合の リーグ（rr×2）

## 方法

1. **候補**: 262 種族 × 1 種族 64 型 前後 ＝ 16,557 型（既存 1304・既存の 変異 9224・ゼロから 生成 6029）。技・特性は 習得可能な ものだけ。
2. **ふるい落とし**: 候補を ホスト構築（その 種族が いる 構築。いなければ 上位構築の 選出されにくい 枠）に 入れて 強制選出し、
   入れかえ前の メンバーを 強制選出した 版と 同じ 相手・先後・シードで 比べる（Δ勝率）。32→96→224→480→992→2016 試合と 段階的に ふやし、
   各段階で 全体の 上位 50%＋種族ごと 上位 2 型を のこす。
3. **再検証**: Δ>0 で のこった 778 型を 新しい シード・別の 相手パネルで 1024 試合ずつ 測りなおし、
   片側 95% 下限が 0 を こえた **480** 型を 「確定型」と した（段階選抜の 水増しを ふくまない 推定）。
4. **新構築**: 確定型を ホスト構築に 組みこんだ 829 構築を、ゲームと 同じ ふだんの 選出で 親構築と 1024 試合ずつ ペア比較。
5. **採用**: 有望な 415 構築を 新しい シードで 2048 試合 再確認し、Δ ≥ +1.0 かつ 片側 95% 下限 > 0 の ものを 採用（親ごとに 最大 2）。
6. 採用構築は src/data/rankedDiscovered.ts に 追記。その あと 全構築の 完全総当たりで レートと AI の 参照データを 更新する。

## 確定型（再検証 Δ の 上位 25）

Δ は 「その 枠の もとの メンバーを 出した とき」との 勝率差（ポイント、±は 95% 信頼区間）。勝率は 強制選出時。

| 種族 | 出自 | 特性 / 持ち物 / 性格 努力値 | 技 | Δ | 勝率 |
|---|---|---|---|---|---|
| ウンリュウ | 既存 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +31.7 ±3.6 | 72.1 |
| ウンリュウ | 変異 | pixilate / battle_vest / いじっぱり {"hp":236,"atk":252,"spd":20} | masshigura hayate_gotoku otenba_rush futamata_shippo | +27.3 ±3.7 | 67.7 |
| ウンリュウ | 変異 | pixilate / battle_vest / いじっぱり {"hp":252,"atk":204,"spa":16,"spd":4,"spe":32} | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +27.2 ±3.8 | 67.6 |
| ウンリュウ | 既存 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku otenba_rush inazuma_gaeri | +25.5 ±3.9 | 65.8 |
| ウンリュウ | 変異 | pixilate / battle_vest / ようき AS | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +21.9 ±3.6 | 62.2 |
| ルーンマスク | 新型 | solid_rock / wide_lens / ずぶとい HB | hitoyasumi yurameku_hidama sakasama_heya fushigina_katamari | +20.1 ±3.4 | 43.7 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい HB | hitoyasumi hibikiwataru_koe yoru_maboroshi yurameku_hidama | +18.8 ±3.7 | 67.2 |
| ツクモビナ | 変異 | disguise / endure_sash / いじっぱり HA | isami_mai otenba_rush urameshi_konbou shinobiyori | +17.5 ±3.3 | 75.5 |
| モチヒメ | 既存 | own_tempo / moss / ずぶとい HB | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +17.5 ±3.4 | 65.9 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい {"hp":204,"def":252,"spa":48,"spd":4} | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +17.4 ±3.4 | 65.8 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい {"hp":228,"def":252,"spd":28} | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +16.6 ±3.4 | 65.0 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい {"hp":204,"def":252,"spd":52} | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +16.6 ±3.5 | 65.0 |
| アシナミ | 変異 | mure_no_kizuna / endure_sash / いじっぱり {"hp":172,"atk":252,"spd":84} | bikkuri_pachin garigari_kajiri hayate_gotoku ooyure | +16.5 ±3.1 | 70.6 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい {"hp":252,"def":236,"spa":16,"spd":4} | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +16.3 ±3.4 | 64.7 |
| ツクモビナ | 既存 | disguise / endure_sash / ようき AS | isami_mai otenba_rush urameshi_konbou shinobiyori | +16.2 ±3.3 | 74.2 |
| ウンリュウ | 既存 | pixilate / one_band / いじっぱり HA | hayate_gotoku masshigura ryuu_tosshin kirakira_kick | +15.1 ±2.7 | 72.5 |
| アシナミ | 変異 | mure_no_kizuna / moss / いじっぱり {"hp":172,"atk":252,"spd":84} | bikkuri_pachin garigari_kajiri hayate_gotoku ooyure | +15.0 ±3.2 | 65.6 |
| タニワタリ | 新型 | rock_head / spike_helmet / わんぱく HB | garigari_kajiri hitoyasumi hayabusa_otoshi dashinuki_attack | +14.6 ±3.3 | 47.7 |
| モチヒメ | 新型 | natural_cure / moss / ひかえめ {"hp":228,"def":236,"spa":16,"spd":28} | yurameku_hidama oiharai_koe obake_dama tsukiyo_iyashi | +14.3 ±3.8 | 62.7 |
| グレンオウ | 既存 | levitate / battle_vest / ひかえめ HC | hoshifuru_ryuu shakunetsu_hou ooyure hayate_gotoku | +13.5 ±3.4 | 71.9 |
| ヌエガミ | 新型 | adaptability / clear_amulet / いじっぱり AS | mochimono_otoshi otenba_rush yamiyo_mai dashinuki_attack | +13.5 ±3.5 | 69.3 |
| ツクモビナ | 変異 | disguise / endure_sash / いじっぱり AS | isami_mai otenba_rush kagenui_no_ya shinobiyori | +13.1 ±3.2 | 71.1 |
| セキヒメ | 変異 | stone_memory / weakness_policy / いじっぱり HA | ishibotoke_noroi kagenui_no_ya obake_dama hitoyasumi | +12.8 ±3.2 | 38.9 |
| ウンリュウ | 変異 | pixilate / one_band / いじっぱり {"hp":252,"atk":140,"spd":116} | hayate_gotoku masshigura ryuu_tosshin kirakira_kick | +12.7 ±2.9 | 70.0 |
| ツクモビナ | 変異 | disguise / endure_sash / ようき AS | isami_mai kagenui_no_ya urameshi_konbou shinobiyori | +12.6 ±3.4 | 70.7 |

## 採用構築（上位 25）

| id | 親構築 | 変更 | 親との Δ（ふだんの 選出） |
|---|---|---|---|
| dsc_g2_0001 | dsc_g1_0072（R1840） | グレンオウ→グレンオウ・チソウリュウ→チソウリュウ・ナギウタ→ナギウタ | +11.8 ±2.6 |
| dsc_g2_0002 | ld_screens_02（R1740） | ギンセツ→ギンセツ | +11.6 ±2.4 |
| dsc_g2_0003 | dsc_g1_0018（R1670） | アキツユ→アキツユ | +11.4 ±2.3 |
| dsc_g2_0004 | ld_crit_contrary_02（R1820） | グレンオウ→グレンオウ | +11.2 ±2.1 |
| dsc_g2_0005 | dsc_g1_0072（R1840） | グレンオウ→グレンオウ・チソウリュウ→チソウリュウ | +11.1 ±2.6 |
| dsc_g2_0006 | ld_new_era_stan_34（R1910） | グレンオウ→グレンオウ | +10.8 ±2.3 |
| dsc_g2_0007 | ld_overload_26（R1710） | エンリュウ→エンリュウ | +10.1 ±2.4 |
| dsc_g2_0008 | tactic_status_parafusion（R1750） | ケンカダコ→ケンカダコ・シオカゼ→シオカゼ | +9.8 ±2.4 |
| dsc_g2_0009 | dsc_g1_0109（R1630） | トンボリュウ→トンボリュウ・テッコウギョ→テッコウギョ | +9.5 ±2.3 |
| dsc_g2_0010 | dsc_g1_0109（R1630） | トンボリュウ→トンボリュウ・テッコウギョ→テッコウギョ・ハクウンセキ→ハクウンセキ | +9.5 ±2.5 |
| dsc_g2_0011 | dsc_g1_0215（R1780） | アカガネ→アカガネ | +9.4 ±2.2 |
| dsc_g2_0012 | sleeper_yamibi_gokousou_tamate（R1750） | ヤミビ→ヤミビ | +8.8 ±1.8 |
| dsc_g2_0013 | dsc_g1_0208（R1760） | アカガネ→アカガネ | +8.8 ±2.2 |
| dsc_g2_0014 | ld_crit_contrary_02（R1820） | グレンオウ→グレンオウ | +8.7 ±2.6 |
| dsc_g2_0015 | ld_screens_02（R1740） | ギンセツ→ギンセツ | +8.2 ±1.8 |
| dsc_g2_0016 | dsc_g1_0074（R1510） | タニワタリ→タニワタリ・ヒケリ→ヒケリ | +8.1 ±2.7 |
| dsc_g2_0017 | ld_crit_contrary_01（R1830） | ツクモビナ→ツクモビナ | +8.1 ±1.7 |
| dsc_g2_0018 | ld_crit_contrary_01（R1830） | ツクモビナ→ツクモビナ | +8.0 ±1.8 |
| dsc_g2_0019 | dsc_g1_0215（R1780） | アカガネ→アカガネ | +8.0 ±2.2 |
| dsc_g2_0020 | tactic_status_parafusion（R1750） | シオカゼ→シオカゼ | +8.0 ±2.4 |
| dsc_g2_0021 | ld_challenger_009（R1550） | ダイキョウ→ダイキョウ・イカリイカ→イカリイカ・カゼブクロ→カゼブクロ | +7.8 ±2.0 |
| dsc_g2_0022 | ld_poison_rust_02（R1580） | ブガクヒメ→ブガクヒメ | +7.6 ±1.9 |
| dsc_g2_0023 | dsc_g1_0035（R1660） | ツキガネ→ツキガネ | +7.6 ±2.1 |
| dsc_g2_0024 | ld_apex_weather_092（R1940） | アケミコ→アケミコ・ヌエガミ→ヌエガミ・オボロムシャ→オボロムシャ | +7.2 ±1.5 |
| dsc_g2_0025 | dsc_g1_0091（R1760） | ミナソコ→ミナソコ | +7.0 ±2.5 |

## ファイル

- sets.csv: 全候補の ふるい・再検証の 結果（validated=1 が 確定型）
- species.csv: 種族ごとの 候補数・確定型数・最良の 確定型
- variants.csv: 新構築の 候補と 判定（admitted_id が 採用構築）
- manifest.json: 設定・試合数・件数

## 注意

- 評価は AI4 同士の 対戦に よる（ゲーム内 CPU と 同じ AI）。AI が 使いこなせない 型（いたずらごころ 補助型など）は 低く 出やすい。
- AI は 相手の 型を 前回リーグの 統計から 読むので、新しい 型には 「読まれない」分の 上乗せが ありうる。
  次の 総当たりで 統計が 更新されると その 分は 消えるので、次世代の 結果で 安定性を 確かめる。
- 再生成: `node tmp/meta_forge.mjs --gen 2`（開始時コミットの データで。シードは 世代番号から 決まる）

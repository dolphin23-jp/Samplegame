# 型発掘 第1世代

- 生成: 2026-12-20T01:59:18.236Z（tools/dev/meta_forge.mts、開始時コミット 81a8dc8942f3b73e11fdc9fad2d3c290f8e4020a）
- 開始時の 構築数: 1,200（うち 過去の 発掘構築 0）→ 今回 採用 **259** 構築（判定 通過 273 のうち、下記の 14 を 除外）
- この 世代の 試合数: **8,520,544** 試合（screen 4,387,027 / holdout 1,005,197 / variants 1,385,472 / confirm 1,742,848）
- AI の 参照データ: 1,438,800 試合の リーグ（rr×2）

## 方法

1. **候補**: 262 種族 × 1 種族 64 型 前後 ＝ 16,684 型（既存 1151・既存の 変異 9349・ゼロから 生成 6184）。技・特性は 習得可能な ものだけ。
2. **ふるい落とし**: 候補を ホスト構築（その 種族が いる 構築。いなければ 上位構築の 選出されにくい 枠）に 入れて 強制選出し、
   入れかえ前の メンバーを 強制選出した 版と 同じ 相手・先後・シードで 比べる（Δ勝率）。32→96→224→480→992→2016 試合と 段階的に ふやし、
   各段階で 全体の 上位 50%＋種族ごと 上位 2 型を のこす。
3. **再検証**: Δ>0 で のこった 786 型を 新しい シード・別の 相手パネルで 1024 試合ずつ 測りなおし、
   片側 95% 下限が 0 を こえた **516** 型を 「確定型」と した（段階選抜の 水増しを ふくまない 推定）。
4. **新構築**: 確定型を ホスト構築に 組みこんだ 1,045 構築を、ゲームと 同じ ふだんの 選出で 親構築と 1024 試合ずつ ペア比較。
5. **採用**: 有望な 610 構築を 新しい シードで 2048 試合 再確認し、Δ ≥ +1.0 かつ 片側 95% 下限 > 0 の ものを 採用（親ごとに 最大 2）。
6. 採用構築は src/data/rankedDiscovered.ts に 追記。その あと 全構築の 完全総当たりで レートと AI の 参照データを 更新する。

## 確定型（再検証 Δ の 上位 25）

Δ は 「その 枠の もとの メンバーを 出した とき」との 勝率差（ポイント、±は 95% 信頼区間）。勝率は 強制選出時。

| 種族 | 出自 | 特性 / 持ち物 / 性格 努力値 | 技 | Δ | 勝率 |
|---|---|---|---|---|---|
| バンジャク | 新型 | solid_rock / weakness_policy / れいせい {"hp":252,"def":196,"spd":60} | kokoro_oonami daichi_unari nijiiro_tobari houseki_beam | +25.1 ±3.6 | 58.6 |
| ウンリュウ | 既存 | pixilate / one_band / いじっぱり HA | hayate_gotoku masshigura ryuu_tosshin kirakira_kick | +24.1 ±3.4 | 76.8 |
| マユドコ | 新型 | scrappy / one_band / いじっぱり HA | nokake ooyure mochimono_otoshi hayate_gotoku | +21.7 ±3.8 | 60.7 |
| ウンリュウ | 既存 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +20.6 ±3.2 | 74.6 |
| ウンリュウ | 変異 | pixilate / power_band / いじっぱり HA | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +19.0 ±3.7 | 71.7 |
| アキツユ | 新型 | steam_veil / battle_vest / ひかえめ HC | yuge_bakuhatsu kuroi_kiri_dama reiki_beam oonami_zabun | +18.7 ±3.3 | 64.0 |
| ライチエ | 新型 | levitate / endure_sash / ひかえめ CS | inazuma_gaeri kokoro_oonami yuki_ooarashi rune_hikari | +17.4 ±3.4 | 53.3 |
| ニシキモリ | 新型 | chlorophyll / weakness_policy / いじっぱり HA | hayate_gotoku subashiko_attack taiboku_otoshi ooyure | +17.0 ±3.2 | 42.0 |
| モチヒメ | 既存 | own_tempo / moss / ずぶとい HB | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +17.0 ±3.1 | 58.2 |
| アキツユ | 新型 | frost_venom / battle_vest / ひかえめ HC | susukinami uminari_ikari suigin_shower shizuku_uchi | +16.9 ±3.5 | 62.2 |
| モチヒメ | 変異 | natural_cure / moss / ずぶとい HB | hitoyasumi yurameku_hidama oozora_nage tsukiyo_iyashi | +16.7 ±3.3 | 57.9 |
| ウンリュウ | 変異 | pixilate / one_band / いじっぱり {"hp":244,"def":132,"spe":132} | hayate_gotoku masshigura gacchiri_guard kirakira_kick | +16.7 ±3.6 | 69.3 |
| トリカブ | 変異 | regenerator / one_band / いじっぱり HA | mochimono_otoshi doku_oonadare sakatedori doku_dango | +14.6 ±3.5 | 58.5 |
| ウンリュウ | 変異 | pixilate / battle_vest / いじっぱり {"hp":252,"def":164,"spd":92} | hayate_gotoku masshigura ryuu_tosshin kirakira_kick | +14.3 ±3.3 | 68.3 |
| マユドコ | 変異 | thick_fat / one_band / いじっぱり HA | chonchon_geri hayate_gotoku mochimono_otoshi zenryoku_randa | +13.9 ±4.0 | 52.9 |
| ウンリュウ | 変異 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku otenba_rush inazuma_gaeri | +13.9 ±3.8 | 67.9 |
| ニシキモリ | 新型 | sap_sipper / battle_vest / ゆうかん {"hp":172,"atk":252,"spd":84} | nokake hayate_gotoku doronko_tackle taiboku_otoshi | +13.8 ±3.2 | 38.8 |
| カゼオリ | 新型 | serene_grace / power_orb / ひかえめ HC | ikazuchi_ya sutezerifu kiri_no_shizuku kogarashi_yaiba | +13.7 ±3.7 | 60.3 |
| ホシリュウ | 新型 | star_charge / throat_spray / ひかえめ HC | tsukiakari_hou homura_ibuki ryuu_todoroki hoshi_no_kakera | +13.6 ±3.4 | 49.6 |
| ライチエ | 新型 | levitate / one_glasses / ひかえめ {"hp":188,"spa":252,"spe":68} | ukishima_no_kage inazuma_gaeri ooikazuchi tsukiakari_hou | +13.0 ±3.9 | 63.1 |
| バンジャク | 新型 | solid_rock / full_berry / ひかえめ {"hp":236,"def":20,"spa":252} | fushigina_katamari inazuma_gaeri mouichido houseki_beam | +12.9 ±3.6 | 46.8 |
| カナボウ | 新型 | intimidate / heavy_boots / わんぱく {"hp":204,"atk":24,"def":252,"spd":4,"spe":24} | sakatedori dosshiri_press dashinuki_attack garigari_kajiri | +12.8 ±3.4 | 38.9 |
| ウンリュウ | 既存 | pixilate / clear_berry / ようき AS | ten_ni_noboru_mai masshigura hayate_gotoku ryuu_tosshin | +12.5 ±3.1 | 65.2 |
| アキツユ | 新型 | frost_venom / moss / おくびょう CS | yuki_ooarashi suigin_shower komorebi_dama uminari_ikari | +12.4 ±3.2 | 54.2 |
| マユドコ | 新型 | scrappy / battle_vest / いじっぱり HA | chonchon_geri hayate_gotoku mochimono_otoshi zenryoku_randa | +12.4 ±4.0 | 62.9 |

## 採用構築（上位 25）

| id | 親構築 | 変更 | 親との Δ（ふだんの 選出） |
|---|---|---|---|
| dsc_g1_0001 | ld_challenger_087（R1490） | ホシビト→ホシビト・ツルギウオ→ツルギウオ・ネブクロ→ネブクロ | +16.5 ±2.5 |
| dsc_g1_0002 | ld_challenger_059（R1350） | ヒバンリュウ→ヒバンリュウ | +16.1 ±2.2 |
| dsc_g1_0003 | ld_challenger_028（R1420） | ハンザキ→ハンザキ・カナトカゲ→カナトカゲ | +14.4 ±2.5 |
| dsc_g1_0004 | ld_challenger_005（R1350） | ニシキモリ→ニシキモリ・ハンザキ→ハンザキ | +13.4 ±2.2 |
| dsc_g1_0005 | ld_challenger_005（R1350） | ニシキモリ→ニシキモリ・ハンザキ→ハンザキ・チカボシ→チカボシ | +12.7 ±2.4 |
| dsc_g1_0006 | ld_challenger_059（R1350） | ノロシガミ→ノロシガミ・ヒバンリュウ→ヒバンリュウ | +12.6 ±2.2 |
| dsc_g1_0007 | ld_challenger_037（R1490） | カナボウ→カナボウ | +12.2 ±2.2 |
| dsc_g1_0008 | ld_challenger_089（R1470） | ミネオロシ→ミネオロシ | +12.1 ±2.5 |
| dsc_g1_0009 | ld_hazard_16（R1690） | イロドリ→イロドリ | +12.1 ±2.7 |
| dsc_g1_0010 | ld_sun_18（R1550） | トリカブ→トリカブ | +11.7 ±2.2 |
| dsc_g1_0011 | ld_challenger_089（R1470） | ミネオロシ→ミネオロシ | +11.5 ±1.9 |
| dsc_g1_0012 | ld_sun_18（R1550） | トリカブ→トリカブ | +11.5 ±2.2 |
| dsc_g1_0013 | ld_challenger_028（R1420） | ハンザキ→ハンザキ | +11.5 ±2.4 |
| dsc_g1_0014 | ld_poison_rust_01（R1700） | ルリバナ→ルリバナ | +10.8 ±2.3 |
| dsc_g1_0015 | ld_hazard_16（R1690） | イロドリ→イロドリ | +10.7 ±2.6 |
| dsc_g1_0016 | ld_new_era_bulk_19（R1760） | ツンドラ→ツンドラ | +10.6 ±2.0 |
| dsc_g1_0017 | ld_terrain_21（R1690） | イロドリ→イロドリ・ギンヒメ→ギンヒメ | +10.5 ±2.1 |
| dsc_g1_0018 | ld_sand_03（R1620） | アキツユ→アキツユ | +10.2 ±2.6 |
| dsc_g1_0019 | ld_web_07（R1690） | サキガケ→サキガケ | +10.2 ±2.4 |
| dsc_g1_0020 | ld_sand_23（R1470） | ハナサカイヌ→ハナサカイヌ | +10.2 ±2.3 |
| dsc_g1_0021 | ld_sand_23（R1470） | ハナサカイヌ→ハナサカイヌ | +10.1 ±2.3 |
| dsc_g1_0022 | ld_poison_rust_03（R1800） | ゴウリキ→ゴウリキ | +9.9 ±2.4 |
| dsc_g1_0023 | ld_apex_offense_085（R1850） | サカマキ→サカマキ | +9.8 ±1.9 |
| dsc_g1_0024 | ld_apex_offense_085（R1850） | サカマキ→サカマキ | +9.7 ±1.9 |
| dsc_g1_0025 | ld_challenger_017（R1490） | カナボウ→カナボウ・ヨミアカリ→ヨミアカリ・ヒカリマイ→ヒカリマイ | +9.7 ±2.3 |

## ファイル

- sets.csv: 全候補の ふるい・再検証の 結果（validated=1 が 確定型）
- species.csv: 種族ごとの 候補数・確定型数・最良の 確定型
- variants.csv: 新構築の 候補と 判定（admitted_id が 採用構築）
- manifest.json: 設定・試合数・件数

## 注意

- 評価は AI4 同士の 対戦に よる（ゲーム内 CPU と 同じ AI）。AI が 使いこなせない 型（いたずらごころ 補助型など）は 低く 出やすい。
- AI は 相手の 型を 前回リーグの 統計から 読むので、新しい 型には 「読まれない」分の 上乗せが ありうる。
  次の 総当たりで 統計が 更新されると その 分は 消えるので、次世代の 結果で 安定性を 確かめる。
- 再生成: `node tmp/meta_forge.mjs --gen 1`（開始時コミットの データで。シードは 世代番号から 決まる）

## league 後の 除外（14 構築）

ゲーム側テスト（tests/ranked.test.ts）の 多様性 条件に かかった 構築を、レート付けなおし 後に 取りのぞいた（ID は 欠番に した ので、ほかの 構築の レートは そのまま 有効）。

- 性格だけが ちがう 完全クローン（テストの 同一判定は 性格を 見ない）: dsc_g1_0012, dsc_g1_0024, dsc_g1_0047, dsc_g1_0058, dsc_g1_0090, dsc_g1_0093, dsc_g1_0127, dsc_g1_0135, dsc_g1_0152, dsc_g1_0176, dsc_g1_0197, dsc_g1_0250, dsc_g1_0252（12 件は 同じ 親の 兄弟構築どうし、dsc_g1_0252 は 既存の ld_challenger_041 と 同一）
- 同じ 6 種族の 構築が 7 つ目に なる もの: dsc_g1_0190（revenge_snow_anti_sun と 同じ 顔ぶれ）

第2世代 以降は meta_forge の 採用段階で 同じ 判定を 行い、はじめから 採用しない。

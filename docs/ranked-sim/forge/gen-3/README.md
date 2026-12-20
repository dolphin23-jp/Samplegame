# 型発掘 第3世代

- 生成: 2026-12-20T20:21:52.630Z（tools/dev/meta_forge.mts、開始時コミット ea8de3eeffb62ed0bcf9689cc7b99bd058d5bfe5）
- 開始時の 構築数: 1,623（うち 過去の 発掘構築 423）→ 今回 採用 **107** 構築
- この 世代の 試合数: **7,430,585** 試合（screen 4,406,317 / holdout 1,000,844 / variants 1,017,856 / confirm 1,005,568）
- AI の 参照データ: 2,632,506 試合の リーグ（rr×2）

## 方法

1. **候補**: 262 種族 × 1 種族 64 型 前後 ＝ 16,442 型（既存 1420・既存の 変異 9078・ゼロから 生成 5944）。技・特性は 習得可能な ものだけ。
2. **ふるい落とし**: 候補を ホスト構築（その 種族が いる 構築。いなければ 上位構築の 選出されにくい 枠）に 入れて 強制選出し、
   入れかえ前の メンバーを 強制選出した 版と 同じ 相手・先後・シードで 比べる（Δ勝率）。32→96→224→480→992→2016 試合と 段階的に ふやし、
   各段階で 全体の 上位 50%＋種族ごと 上位 2 型を のこす。
3. **再検証**: Δ>0 で のこった 773 型を 新しい シード・別の 相手パネルで 1024 試合ずつ 測りなおし、
   片側 95% 下限が 0 を こえた **429** 型を 「確定型」と した（段階選抜の 水増しを ふくまない 推定）。
4. **新構築**: 確定型を ホスト構築に 組みこんだ 702 構築を、ゲームと 同じ ふだんの 選出で 親構築と 1024 試合ずつ ペア比較。
5. **採用**: 有望な 319 構築を 新しい シードで 2048 試合 再確認し、Δ ≥ +1.0 かつ 片側 95% 下限 > 0 の ものを 採用（親ごとに 最大 2）。
6. 採用構築は src/data/rankedDiscovered.ts に 追記。その あと 全構築の 完全総当たりで レートと AI の 参照データを 更新する。

## 確定型（再検証 Δ の 上位 25）

Δ は 「その 枠の もとの メンバーを 出した とき」との 勝率差（ポイント、±は 95% 信頼区間）。勝率は 強制選出時。

| 種族 | 出自 | 特性 / 持ち物 / 性格 努力値 | 技 | Δ | 勝率 |
|---|---|---|---|---|---|
| ウンリュウ | 既存 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku ryuu_tosshin inazuma_gaeri | +15.9 ±3.1 | 71.5 |
| ルーンマスク | 新型 | solid_rock / full_berry / ずぶとい HB | shibire_nami sakasama_heya daichi_unari kokoro_oonami | +15.4 ±3.2 | 33.5 |
| ルーンマスク | 変異 | magic_guard / air_balloon / ずぶとい HB | yurameku_hidama kasanegake_power rune_hikari hitoyasumi | +14.1 ±2.9 | 33.2 |
| バンジャク | 新型 | solid_rock / full_berry / おだやか HD | kokoro_oonami houseki_beam fushigina_katamari sora_souji | +13.9 ±3.4 | 49.6 |
| バンジャク | 変異 | solid_rock / full_berry / おだやか HD | ukiishi_wana kokoro_oonami sutezerifu hitoyasumi | +12.6 ±3.4 | 48.4 |
| モチヒメ | 既存 | own_tempo / moss / ずぶとい HB | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +12.5 ±3.2 | 58.5 |
| ギンヨク | 変異 | tinted_lens / one_scarf / おくびょう {"hp":28,"spa":252,"spe":228} | reiki_beam ookaze_uzu kokoro_oonami shimikomu_reiki | +12.2 ±3.3 | 40.5 |
| オリフネ | 新型 | drizzle / heavy_boots / ひかえめ CS | shiodoki_no_nami yumeiro_hikari tsukiyo_iyashi reiki_beam | +12.2 ±3.3 | 35.4 |
| ギンヨク | 新型 | ice_body / one_scarf / ひかえめ CS | shimikomu_reiki tsumujikaze reiki_beam kokoro_oonami | +12.1 ±3.2 | 40.4 |
| モチヒメ | 変異 | own_tempo / moss / ずぶとい {"hp":244,"def":220,"spe":44} | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +12.0 ±3.3 | 58.0 |
| トコワカ | 変異 | multiscale / endure_sash / ひかえめ HC | ryuu_todoroki inazuma_gaeri yakiharai uraomote_giri | +12.0 ±3.7 | 44.1 |
| モチヒメ | 変異 | own_tempo / full_berry / ずぶとい HB | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +12.0 ±3.1 | 58.7 |
| ヒヨミ | 新型 | star_charge / endure_sash / ひかえめ {"spa":236,"spd":20,"spe":252} | fukai_kokyuu kokoro_oonami shakunetsu_hou homura_ibuki | +11.6 ±4.0 | 69.1 |
| ツチカゼ | 新型 | sand_force / endure_sash / いじっぱり HA | ooyure zusshiri_dive hayate_gotoku masshigura | +11.5 ±2.7 | 49.5 |
| オリフネ | 新型 | natural_cure / super_belt / ひかえめ {"hp":212,"spa":252,"spe":44} | uminari_ikari tsukiakari_hou reiki_beam mouichido | +11.0 ±3.2 | 34.3 |
| ウンリュウ | 変異 | pixilate / battle_vest / いじっぱり {"hp":252,"atk":212,"def":24,"spa":16,"spd":4} | masshigura hayate_gotoku otenba_rush inazuma_gaeri | +11.0 ±3.3 | 66.6 |
| モチヒメ | 変異 | own_tempo / spike_helmet / ずぶとい HB | hitoyasumi moudoku_shizuku yoru_maboroshi yurameku_hidama | +10.9 ±3.3 | 55.3 |
| ルーンマスク | 新型 | solid_rock / charm_psychic / ずぶとい HB | yuragi_nenpa hitoyasumi yurameku_hidama mouichido | +10.9 ±2.9 | 29.0 |
| ナミトビ | 変異 | adaptability / charm_water / ようき AS | mizukiri_yaiba hayabusa_otoshi shibuki_dash kururin_turn | +10.8 ±3.0 | 68.3 |
| ウンリュウ | 既存 | pixilate / battle_vest / いじっぱり HA | masshigura hayate_gotoku otenba_rush inazuma_gaeri | +10.8 ±3.3 | 66.5 |
| ルーンマスク | 変異 | solid_rock / red_card / ずぶとい HB | fukai_kokyuu fushigina_katamari sakasama_heya hitoyasumi | +10.8 ±2.9 | 28.9 |
| カゲリュウ | 新型 | levitate / moss / ようき AS | yuureibune ryuu_tosshin shinobiyori yakeishi_nage | +10.7 ±2.8 | 34.6 |
| オリフネ | 変異 | drizzle / super_belt / ひかえめ HC | uminari_ikari yumeiro_hikari kururin_turn oonami_zabun | +10.5 ±3.2 | 33.8 |
| カゲガタナ | 既存 | technician / battle_vest / いじっぱり HA | hagane_dekopin mochimono_otoshi dashinuki_attack tetsudaku_yari | +10.4 ±2.3 | 56.6 |
| トンボリュウ | 既存 | speed_boost / power_orb / ようき AS | chuuchuu_sui ookabuto_zuki ryuu_tosshin mizukiri_yaiba | +10.3 ±3.3 | 56.1 |

## 採用構築（上位 25）

| id | 親構築 | 変更 | 親との Δ（ふだんの 選出） |
|---|---|---|---|
| dsc_g3_0001 | dsc_g2_0050（R1670） | サンゴヒメ→サンゴヒメ | +11.9 ±2.7 |
| dsc_g3_0002 | dsc_g2_0032（R1420） | キリガ→キリガ・アベコベ→アベコベ | +11.0 ±2.6 |
| dsc_g3_0003 | dsc_g2_0032（R1420） | キリガ→キリガ | +10.2 ±2.6 |
| dsc_g3_0004 | dsc_g1_0057（R1610） | ヨミアカリ→ヨミアカリ・サキガケ→サキガケ | +9.6 ±2.2 |
| dsc_g3_0005 | ld_poison_rust_02（R1580） | ブガクヒメ→ブガクヒメ | +9.6 ±1.9 |
| dsc_g3_0006 | dsc_g2_0047（R1410） | キリガ→キリガ・アベコベ→アベコベ | +9.3 ±2.5 |
| dsc_g3_0007 | dsc_g1_0109（R1620） | テッコウギョ→テッコウギョ | +9.0 ±1.8 |
| dsc_g3_0008 | ld_eject_09（R1440） | カゲリュウ→カゲリュウ | +7.6 ±2.2 |
| dsc_g3_0009 | ld_disrupt_12（R1750） | タマハナビ→タマハナビ | +7.4 ±1.5 |
| dsc_g3_0010 | dsc_g2_0055（R1370） | オオボラ→オオボラ | +7.2 ±2.0 |
| dsc_g3_0011 | dsc_g2_0036（R1850） | モチヒメ→マユドコ | +7.1 ±2.2 |
| dsc_g3_0012 | dsc_g1_0043（R1610） | ルーンマスク→ルーンマスク・ユキワタリ→ユキワタリ | +7.0 ±2.3 |
| dsc_g3_0013 | ld_challenger_007（R1390） | トロッコン→トロッコン・ギンヨク→ギンヨク | +6.9 ±1.6 |
| dsc_g3_0014 | ld_new_era_stan_46（R1900） | ツクモビナ→ツクモビナ | +6.9 ±1.8 |
| dsc_g3_0015 | dsc_g1_0036（R1820） | クモエイ→クモエイ・クワモグ→クワモグ・ツクモビナ→ツクモビナ | +6.9 ±2.4 |
| dsc_g3_0016 | ld_challenger_011（R1350） | ビリスズメ→ビリスズメ | +6.8 ±1.9 |
| dsc_g3_0017 | dsc_g2_0098（R1600） | ニシキモリ→ニシキモリ・ハナサカイヌ→ハナサカイヌ | +6.8 ±2.1 |
| dsc_g3_0018 | anti_offense_unaware_wall（R1470） | ジャオドリ→ジャオドリ | +6.8 ±1.8 |
| dsc_g3_0019 | ld_challenger_007（R1390） | トロッコン→トロッコン | +6.6 ±1.6 |
| dsc_g3_0020 | dsc_g1_0055（R1360） | トロッコン→トロッコン | +6.6 ±1.9 |
| dsc_g3_0021 | ld_eject_09（R1440） | カゲリュウ→カゲリュウ | +6.3 ±2.2 |
| dsc_g3_0022 | anti_offense_unaware_wall（R1470） | ジャオドリ→ジャオドリ | +6.3 ±2.1 |
| dsc_g3_0023 | ld_new_era_stan_46（R1900） | ツクモビナ→ツクモビナ | +5.9 ±1.7 |
| dsc_g3_0024 | dsc_g2_0134（R1350） | オリフネ→オリフネ | +5.9 ±2.5 |
| dsc_g3_0025 | ld_poison_rust_02（R1580） | ブガクヒメ→ブガクヒメ | +5.9 ±1.9 |

## ファイル

- sets.csv: 全候補の ふるい・再検証の 結果（validated=1 が 確定型）
- species.csv: 種族ごとの 候補数・確定型数・最良の 確定型
- variants.csv: 新構築の 候補と 判定（admitted_id が 採用構築）
- manifest.json: 設定・試合数・件数

## 注意

- 評価は AI4 同士の 対戦に よる（ゲーム内 CPU と 同じ AI）。AI が 使いこなせない 型（いたずらごころ 補助型など）は 低く 出やすい。
- AI は 相手の 型を 前回リーグの 統計から 読むので、新しい 型には 「読まれない」分の 上乗せが ありうる。
  次の 総当たりで 統計が 更新されると その 分は 消えるので、次世代の 結果で 安定性を 確かめる。
- 再生成: `node tmp/meta_forge.mjs --gen 3`（開始時コミットの データで。シードは 世代番号から 決まる）

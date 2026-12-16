# 実装計画: つわもの 第2陣（#388〜#393）

> この文書は **実装の 指示書** です。設計と シミュレーションは 終わって います。
> 実装する エージェントは この 文書と `docs/v3/MONSTERS_TSUWAMONO.md`（第1陣 #383〜#387 の 設計メモ）を 読んでから 始めて ください。
> 第1陣の 実装（PR #16、コミット a7e32ab）が 手本です。同じ 形で つくれば よい。

## 0. 前提と まもること

- リポジトリは 公開。名前・技名・特性名・説明文・絵の 指示文・コメント・文書に **既存の ゲームや 作品の 固有名を 書かない**。
  （技・特性は この ゲームの id と 名前だけで 書く）
- 進化しない 単独の 種族。専用技（`exclusive`）は つくらず、かりない（既存の 一般の 技だけ）。
- Gemini / Lyria は 12 月は 使わない。絵は Higgsfield（`nano_banana_2_1`、1 枚 2 クレジット）。
- 作業 ブランチ・コミットの 末尾・PR の 書きかたは リポジトリの いつもの 決まりに したがう。
- 確認は `npx tsc --noEmit`・`npx vitest run`・`npm run build`・`npm run wiki:sim`・`npm run wiki`・`npm run dex`。

## 1. 採用する 6 種（ユーザー承認済み）

| # | id | 名前 | タイプ | H-A-B-C-D-S | 合計 | 特性1 / 特性2 / かくれ | ねらい（区分） |
|---|---|---|---|---|---|---|---|
| 388 | `mochihime` | モチヒメ | ノーマル/フェアリー | 240-10-30-70-135-55 | 540 | natural_cure / regenerator / serene_grace | 受け型（とくしゅ受け） |
| 389 | `himeikazuchi` | ヒメイカヅチ | でんき/フェアリー | 78-55-75-122-100-110 | 540 | volt_absorb / competitive / tinted_lens | 環境上位への メタ |
| 390 | `tsuchihime` | ツチヒメ | じめん/フェアリー | 95-115-95-65-85-95 | 550 | tough_claws / sand_force / regenerator | めずらしい 複合（強い 版） |
| 391 | `arashiwashi` | アラシワシ | みず/ひこう | 95-125-80-60-100-81 | 541 | lightning_rod / moxie / intimidate | 夢の 組み合わせ（みず/ひこう＋かみなりよせ） |
| 392 | `hibasami` | ヒバサミ | むし/はがね | 70-130-100-55-80-65 | 500 | flash_fire / technician / tough_claws | 夢の 組み合わせ（むし/はがね＋ひくらい） |
| 393 | `mizutomoshi` | ミズトモシ | みず/でんき | 70-50-95-92-95-78 | **480** | levitate / static / regenerator | 浮く みず/でんき（強すぎ注意） |

特性の 表示名（既存）: natural_cure もとどおり・regenerator よみがえるからだ・serene_grace めぐりあわせ・volt_absorb でんきぐい・
competitive まけずぎらい・tinted_lens みぬくめ・tough_claws つよいつめさき・sand_force すなのいきおい・lightning_rod かみなりよせ・
moxie いきおいづく・intimidate すごみ・flash_fire ひくらい・technician てだれ・levitate うかぶからだ・static びりびりはだ。
どれも 実装済み（2026-12-16 に 存在を 確認）。

**変えては いけない こと**
- ミズトモシの 種族値（合計 480）。540 では 3 たい 3 の 勝率 73.5% で 2 位に 大差の 1 位、505 でも 67.8% で 1 位だった。
  シミュで 再び 1 位に なったら **上げずに 下げる**（とくこう・すばやさを 2〜4 ずつ）。
- ミナソコ（#385）に くさはみ（sap_sipper）を つけない（弱点ゼロに なり 63→69% で 1 位）。
- テツカマド（ほのお/はがね＋うかぶからだ）・スズイバラ・ウキハス・コガネウサ・イナズマシャモ・ケムリギツネ・ウミトゲ・カベボウズ・
  ユゲガメ・ヒメホムラは **今回は 入れない**（不採用・保留）。

共通の 値（第1陣と 同じ）: `catchRate: 15, expYield: 270, growth: 'slow', rarity: 'rare'`、`evo` なし、`prevo` なし。

## 2. 種族データ（そのまま 書き写して よい 下書き）

新しい ファイル `src/data/speciesTsuwamono2.ts` に `TSUWAMONO2_SPECIES_LIST` と `TSUWAMONO2_DEX`（id の 配列）を つくる。
形は `src/data/speciesTsuwamono.ts` と 同じ。技 id は すべて 既存で、専用技では ない ことを 確認済み。
図鑑の 文は ひらがな・カタカナで、`public/fonts/dotgothic16.json` に ない 字が あれば 言いかえる（テストが 見つける）。

### #388 モチヒメ `mochihime`
- types `['normal','fairy']`、style `'defensive'`、coverage `['ghost','fire']`、habitat `['field']`、evYield `{ hp: 2, spd: 1 }`
- dex: category `もちはだモンスター`、height `1.2`、weight `95.0`
  text: `つきたての もちの ような からだ。 どんな こうげきも ふんわり うけとめて しばらく すると もとの かたちに もどる。`
- learnset: `[1,'yumeiro_hikari'],[20,'hibikiwataru_koe'],[28,'hitoyasumi'],[32,'yoru_maboroshi'],[36,'moudoku_shizuku'],[40,'yurameku_hidama'],[44,'anshin_kane'],[48,'oozora_nage'],[52,'reiki_beam']`
- eggMoves: `nijiiro_tobari, oiharai_koe, hiebie_kiri, wakeaikko, tsukiyo_iyashi`
- art: `A round, soft, squishy creature shaped like a big fresh rice-cake dumpling: plump white body with a faint pink blush, a tiny sleepy smiling face, two short stubby arms, a small sakura-petal ornament on its head, and a long soft ribbon-like tail; pastel white, cream and pale pink palette; gentle, sturdy and calm.`

### #389 ヒメイカヅチ `himeikazuchi`
- types `['electric','fairy']`、style `'special'`、coverage `['ice','grass']`、habitat `['mountain']`、evYield `{ spa: 2, spe: 1 }`
- dex: category `ひめいかづちモンスター`、height `1.1`、weight `18.0`
  text: `かみなりぐもの うえで うまれる。 まえがみの ほしから ちいさな いなずまを とばし あらしの よるを あかるく する。`
- learnset: `[1,'yumeiro_hikari'],[20,'ikazuchi_ya'],[28,'tsukiakari_hou'],[34,'inazuma_gaeri'],[40,'reiki_beam'],[44,'komorebi_dama'],[48,'kokoro_oonami'],[52,'ooikazuchi']`
- eggMoves: `hisohiso_sakusen, tsukiyo_iyashi, akkanbee, torikaekko, nijiiro_tobari`
- art: `A small elegant fairy-like weasel creature with a slim pale-yellow body, a long lightning-bolt-shaped tail with a pink tip, a star-shaped crest on its forehead, large bright violet eyes, and two wispy cloud-like ribbons floating around its shoulders; lemon yellow, white and lilac palette; quick, bright and graceful.`

### #390 ツチヒメ `tsuchihime`
- types `['ground','fairy']`、style `'physical'`、coverage `['rock','fire']`、habitat `['cave']`、evYield `{ atk: 2, spe: 1 }`
- dex: category `つちひめモンスター`、height `1.5`、weight `62.0`
  text: `はなの さく がけに すむ。 つちを けりあげて まう すがたは うつくしいが その けりは いわを まっぷたつに する。`
- learnset: `[1,'kirakira_kick'],[20,'doshin_doshin'],[28,'otenba_rush'],[34,'iwahada_keri'],[40,'ooyure'],[44,'kaen_kobushi'],[48,'togari_iwa'],[52,'isami_mai']`
- eggMoves: `ukiishi_wana, hyouga_otoshi, gake_kuzushi, oiharai_koe, mochimono_otoshi`
- art: `A graceful long-legged hare-like creature with earthy terracotta fur, a skirt-like ring of pink flower petals around its waist, strong powerful hind legs with stone-gray hooves, long ears with flower buds at the tips, and a bold confident expression; terracotta, sand and blossom-pink palette; athletic and elegant.`

### #391 アラシワシ `arashiwashi`
- types `['water','flying']`、style `'physical'`、coverage `['ground','rock']`、habitat `['sea']`、evYield `{ atk: 2, spe: 1 }`
- dex: category `あらしわしモンスター`、height `1.8`、weight `58.0`
  text: `かみなりの なかを わざと とぶ。 おちて くる いなずまを つばさで うけとめて じぶんの ちからに かえて しまう。`
- learnset: `[1,'shibuki_dash'],[20,'sakamaku_taki'],[28,'mizukiri_yaiba'],[34,'hane_tatamu'],[40,'hayabusa_otoshi'],[44,'ooyure'],[48,'togari_iwa'],[52,'ten_ni_noboru_mai']`
- eggMoves: `hyouga_otoshi, mochimono_otoshi, sora_souji, koori_wari_no_tsuno, oiharai_koe`
- art: `A large fierce sea-eagle creature with deep navy and storm-gray feathers, wing edges shaped like curling ocean waves, a white crest that looks like sea spray, a hooked golden beak, sharp golden eyes, and a small lightning-rod-like horn on its head; navy, storm gray, white and gold palette; powerful and wild.`

### #392 ヒバサミ `hibasami`
- types `['bug','steel']`、style `'physical'`、coverage `['dark','fighting']`、habitat `['volcano']`、evYield `{ atk: 2, def: 1 }`
- dex: category `ひばさみモンスター`、height `1.3`、weight `88.0`
  text: `かざんの ちかくで くらす。 ほのおを あびると からが あかく かがやき はさみの ちからが ますます つよく なる。`
- learnset: `[1,'hagane_dekopin'],[20,'batten_giri'],[28,'hirahira_gaeri'],[34,'kanazuchi_uchi'],[40,'isami_mai'],[44,'ookabuto_zuki'],[48,'chikara_kagiri'],[52,'hane_tatamu']`
- eggMoves: `mochimono_otoshi, kaen_kobushi, shunkan_jab, giragira_tsubasa, ukiishi_wana`
- art: `A sturdy beetle-like creature with a dark iron-gray metallic shell that has glowing ember-orange seams, two big forge-tongs-shaped pincers, short thick legs, small determined amber eyes, and little heat-shimmer wisps rising from its back; iron gray, charcoal and ember orange palette; tough and stubborn.`
  （「blade」「sword」などは 誤判定の もとに なったので 使わない）

### #393 ミズトモシ `mizutomoshi`
- types `['water','electric']`、style `'special'`、coverage `['ice','grass']`、habitat `['river']`、evYield `{ spa: 1, def: 1 }`
- dex: category `みずあかりモンスター`、height `0.6`、weight `4.5`
  text: `よるの みずうみの うえに ふわふわ うかぶ。 みずの なかに ある あかりが ゆれると ちいさな いなずまが はしる。`
- learnset: `[1,'inazuma_gaeri'],[20,'oonami_zabun'],[28,'ikazuchi_ya'],[34,'yurameku_hidama'],[40,'reiki_beam'],[44,'wakeaikko'],[48,'torikaekko'],[52,'suiryuu_hou']`
- eggMoves: `ooikazuchi, komorebi_dama, hiebie_kiri, akkanbee, gacchiri_guard`
- art: `A small floating lantern-like creature: a round transparent water-bubble body with a little glowing electric spark core inside, a tiny happy face on the bubble, two short floating fin-like flaps, and a curly antenna with a small light at its tip; it hovers above the ground with no legs; aqua, deep blue and electric yellow palette; cute and mischievous.`

## 3. 手に いれかた（うつろいの遺跡）

第1陣の「つわもの枠」（40 階〜、`TSUWAMONO_FLOOR`）は **そのまま** に する。既存の 乱数を ずらさない ため、第2陣は 別の 枠に する。

- `src/game/utsuroi.ts` に `export const TSUWAMONO2_FLOOR = 50;` を 足す。
- `floorEncounters` の 最後（つわもの枠の あと）に 追加:
  ```ts
  if (floor >= TSUWAMONO2_FLOOR) {
    const tw2 = seededRng(mixSeed(seed, floor, 0x75a1));
    out.push({ species: TSUWAMONO2_DEX[Math.floor(tw2() * TSUWAMONO2_DEX.length)], min: max, max, weight: TSUWAMONO_WEIGHT });
  }
  ```
- 50 階に した 理由: 40 階の 枠と 同じ 階から だと 2 枠に なり、レアの 出る 割合が 一気に 倍に なる。10 階 ずらして 段階を つける。
  50 階が 遠すぎると 感じたら 45 階でも よい（テストの 階を いっしょに かえる）。

## 4. 絵（Higgsfield）

第1陣と 同じ 流れ（`docs/v3/MONSTERS_TSUWAMONO.md` と PR #16 の 手順）。

1. 6 種を `tmp/tw2_species.json` に 書き出し、`python3 tools/gen/monster_art.py plan tmp/tw2_species.json tmp/tw2_jobs.json`。
   単段の 種族なので 3:2 の 1 枚に「左 正面・右 背面、マゼンタ背景」。
2. Higgsfield `generate_image`（model `nano_banana_2_1`、aspect `3:2`、resolution `1k`、`use_unlim: false`）で 6 枚。12 クレジット前後。
   先に 残高を 見る。足りなければ ユーザーに 聞く。
   - `/monsters` の プリセットは 写実むけなので 使わない。
   - 1 枚に 2 体より 多く 描かれたら 指示文に `Exactly TWO figures` を 足して 作りなおす。光の 輪・オーラが 出たら `no glow, no aura`。
3. `monster_art.py fetch results.json art/monsters/raw --source higgsfield`（`art/monsters/raw/jobs_log.json` に 記録）。
4. `node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES tmp/sizes.json` → `monster_art.py slice ... public/sprites/monsters --sizes tmp/sizes.json`。
5. つれあるき: `python3 tools/pixelize/follow_sprites.py tmp/tw2_species.json tmp/sizes.json art/monsters/raw public/sprites/follow`（AI なし）。
6. サイズクラスは 図鑑の 高さから 自動（`src/data/sizes.ts`）。ミズトモシ（0.6）が 小さすぎて 見えにくければ `OVERRIDE` に `'S'` を 足す。

## 5. バトル施設の 型

`src/data/facilityTsuwamono2.ts` に `TSUWAMONO2_FACILITY_SETS`（12 セット）。`src/data/facility.ts` の シングルの 列に
`...TSUWAMONO_FACILITY_SETS` の あとで 広げる。下の 型は シミュで いちばん よかった もの（g = 施設の ランク3以上への 1 たい 1 勝率、t = 上位 30 への 勝率）。

| ランク | 種族 | 特性 | もちもの | せいかく | 努力 | 技 | g / t |
|---|---|---|---|---|---|---|---|
| 5 | mochihime | regenerator | moss | ずぶとい | HB | hitoyasumi, moudoku_shizuku, yoru_maboroshi, yurameku_hidama | 85 / 55 |
| 4 | mochihime | natural_cure | moss | ずぶとい | HB | hitoyasumi, moudoku_shizuku, oozora_nage, anshin_kane | — |
| 5 | himeikazuchi | volt_absorb | one_scarf | おくびょう | CS | ikazuchi_ya, tsukiakari_hou, reiki_beam, komorebi_dama | 71 / 66 |
| 4 | himeikazuchi | competitive | moss | おくびょう | CS | tsukiyo_iyashi, tsukiakari_hou, ikazuchi_ya, reiki_beam | 69 / 55 |
| 5 | tsuchihime | tough_claws | one_scarf | ようき | AS | ooyure, otenba_rush, kaen_kobushi, togari_iwa | 70 / 62 |
| 4 | tsuchihime | tough_claws | power_orb | ようき | AS | isami_mai, ooyure, otenba_rush, togari_iwa | — |
| 5 | arashiwashi | lightning_rod | one_band | ようき | AS | sakamaku_taki, hayabusa_otoshi, ooyure, togari_iwa | 88 / 68 |
| 4 | arashiwashi | lightning_rod | power_orb | ようき | AS | ten_ni_noboru_mai, sakamaku_taki, hayabusa_otoshi, ooyure | 77 / 63 |
| 5 | hibasami | flash_fire | one_band | いじっぱり | HA | hagane_dekopin, hirahira_gaeri, mochimono_otoshi, chikara_kagiri | 81 / 58 |
| 4 | hibasami | flash_fire | moss | いじっぱり | HA | hane_tatamu, ookabuto_zuki, kanazuchi_uchi, chikara_kagiri | 75 / 51 |
| 5 | mizutomoshi | levitate | battle_vest | ひかえめ | HC | ikazuchi_ya, oonami_zabun, inazuma_gaeri, reiki_beam | 65 / 60 |
| 4 | mizutomoshi | levitate | one_scarf | ひかえめ | CS | ikazuchi_ya, oonami_zabun, torikaekko, inazuma_gaeri | 60 / 64 |

技が 覚えられる（レベル技・タマゴ技・わざマシン）かは 既存の 施設テストが しらべる。通らない 技が あれば 同じ 役の 技に かえる。

## 6. 図鑑・攻略サイト

第1陣で 足した 場所に 第2陣を 並べる（新しい 区分は つくらず「つわもの」に まとめる）。

- `tools/dex/tokoharu.ts`: `tok` の 集合と 入手の 表に `TSUWAMONO2_DEX` を 足す。入手の 文は
  where うつろいの いせき（rule）、how `つわもの枠（くさむら）`、note `50かい から（クリアご）。6しゅの うち 1しゅが でる`。
  `tsuwamono` の 配列に 両方の id を 入れる。
- `tools/dex/collect.ts`: `twSet` に 第2陣も 入れる（`tw` フラグ）。
- `tools/dex/index.html`: 注記を「383〜393 は つわもの」に。数の 表示は `tw` で 自動。
- `tools/wiki/guideAuto.ts`: `twList`・`twSets` に 第2陣を 足す（階は 第2陣の 階を 出す）。
- `tools/wiki/collect.ts`: num トークン `tw2Floor: ut.TSUWAMONO2_FLOOR` を 足す。
- `tools/wiki/content/guides.ts` の ガイド `tsuwamono`:
  - 題を `つわもの 11しゅ（たいせんむきの モンスター）` に。
  - 役わりの 節に 6 種の 説明を 足す（下の 文を 使って よい）。
  - チェックリストに `つわもの 第2陣 6しゅ: うつろいの いせき {num:tw2Floor}かいから（{g:tsuwamono}）` を 足す。
  - 「うけループ」の 小節を 足す: モチヒメ＋ミナソコ（{ab:regenerator}・{item:moss}）＋シロガネヅル（{ab:iron_barbs}・{item:moss}）が
    シミュで ランダムな 相手に 勝率 80%。とくしゅは モチヒメ、ぶつりは シロガネヅル、でんき・いわ・はがねは ミナソコが うける。

役わりの 文（下書き）:
- `{sp:mochihime}`: ノーマル・フェアリー。 HPが とても たかく、 とくしゅの わざを うけとめて {move:moudoku_shizuku}と {move:hitoyasumi}で ねばる。 ゴースト・ドラゴンの わざは きかない。 はがね・どくに よわく、 こうげきは ほとんど できない。
- `{sp:himeikazuchi}`: でんき・フェアリー。 ひこう・みず・ドラゴン・あくを まとめて つける。 じゃくてんは じめん・どくの ふたつ。 {ab:volt_absorb}で でんきの わざを うけると HPが もどる。
- `{sp:tsuchihime}`: じめん・フェアリー。 でんきが きかず、 ドラゴン・あくにも つよい。 {ab:tough_claws}の つよい けりで うえから なぐる。 みず・こおり・はがねに よわい。
- `{sp:arashiwashi}`: みず・ひこう。 {ab:lightning_rod}で でんきの わざを すいとるので じゃくてんは いわ だけ。 {move:ten_ni_noboru_mai}で つよく なる。
- `{sp:hibasami}`: むし・はがね。 {ab:flash_fire}で ほのおが きかず、 じゃくてんが ひとつも ない。 そのかわり すばやさは ひくい。
- `{sp:mizutomoshi}`: みず・でんき。 {ab:levitate}で じめんが きかず、 じゃくてんは くさ だけ。 つよすぎないよう のうりょくは ひかえめ。

## 7. テスト

`tests/tsuwamono2.test.ts` を `tests/tsuwamono.test.ts` を 写して つくる。ちがう 点:
- 6 種、図鑑番号 `388 + i`。
- 合計種族値は `<= 574`。下限は ミズトモシ（480）だけ 例外に し、ほかは `>= 500`。
- 49 階には 第2陣の 枠が なく、50 階に ちょうど 1 枠（min = max）。いろいろな シードで 6 種 すべてが 出る。
- 40〜49 階の 第1陣の 枠の 出かたが かわって いない（第1陣の テストが そのまま 通れば よい）。
- 施設の 型が 正しく、`FACILITY_SETS` に 入って いる。

既存テストの 直し:
- `tests/tokoharu.test.ts` の 全種族数を `399 + TSUWAMONO_SPECIES_LIST.length + TSUWAMONO2_SPECIES_LIST.length` に。
- `tests/tsuwamono.test.ts` の 名前の かぶり チェックは 第1陣 以外 すべてと くらべて いるので、第2陣と かぶらなければ そのまま 通る。
- 最終進化の タマゴ技 4 つ以上（frontier テスト）は 上の eggMoves で みたす。
- 6 種の 名前（モチヒメ・ヒメイカヅチ・ツチヒメ・アラシワシ・ヒバサミ・ミズトモシ）は 2026-12-16 時点で ほかと かぶらない ことを 確認済み。

## 8. シミュでの 確認（受け入れ 条件）

1. `npm run wiki:sim`（約 70 秒）で `tools/wiki/strategy/simcache.json` を 作りなおす（`tests/wikiSimCache.test.ts` が 入力の ずれを 見る）。
2. 標準ルールの 順位を 見る。目安（試作での 値・誤差 ±1 ポイント）:

   | 種族 | 試作での 3 たい 3 勝率 |
   |---|---|
   | モチヒメ | 62.6〜62.8% |
   | ヒメイカヅチ | 59〜61.6% |
   | ツチヒメ | 59〜61.5% |
   | アラシワシ | 60.9〜63.5% |
   | ヒバサミ | 60.7〜61.9% |
   | ミズトモシ（480） | 65.2%（2 位） |

3. **合格の 線**: どの 新種も 標準の 1 位に ならない こと、1 位との 差が 2 ポイント より 大きく 上回らない こと。
   超えたら その 種族の いちばん 効いて いる 値（ミズトモシなら とくこう・すばやさ、アラシワシなら こうげき）を 3〜5 下げて やりなおす。
   どれかが 52% を 下回ったら 1 位の 型に 合う 技が 足りて いるかを 見る。
4. 注意: 自動の 型さがしは とつげきチョッキ（battle_vest）の 型を 試さない。ミズトモシの チョッキ型は 施設には 入れるが
   自動の 順位には 出ない（第1陣の ナギウタと 同じ）。

## 9. 仕上げ

- `docs/v3/MONSTERS_TSUWAMONO.md` に「第2陣」の 節を 足す（この 文書の 表と、試作の 不採用理由: ユゲガメ 51%、コガネウサ・
  イナズマシャモ・ケムリギツネは 3 たい 3 で 伸びない、ウミトゲは じめん弱点、カベボウズは AI が てんねんを 生かせない、
  スズイバラ・ウキハス・テツカマド・ヒメホムラは 保留）。
- `npm run wiki` / `npm run dex` で 作りなおし、攻略図鑑と 図鑑の 公開ページを 更新する（くわしくは 第1陣の PR #16）。
- コミット → push → 下書き PR。

## 10. 参考: 試作での 数値の 出どころ

- 試作は 一時的な 作業場所で 行い、リポジトリには 入れて いない。数値は この 文書と `docs/v3/MONSTERS_TSUWAMONO.md` に 写した ものが すべて。
- 条件: 標準ルール（3 たい 3・Lv50）、225 種の プールから ランダムな チームを 組み、1 種あたり 約 2,600 戦。
- チームの 試験（ランダムな 相手 4,000 戦）: モチヒメ＋ミナソコ受け型＋シロガネヅル受け型 80.0%、
  上位 3 体の 攻め（ナギウタ＋サキガケ＋タニワタリ）82.0%。

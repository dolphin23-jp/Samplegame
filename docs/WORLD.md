# 世界の設計（マップ・物語・トレーナー）

> マップを書く人（エージェントを含む）は、まずこれを読む。型は `src/world/types.ts`、絵の名前は `src/world/assets.ts`、
> 地形の文字は `src/overworld/tiles.ts` の `CHARS`、室内のひな形は `src/world/maps/common.ts`、冒頭の見本は `src/world/maps/ch0.ts`。
> 書いたら `npx vitest run tests/world.test.ts` を通す（名前・つながり・着地点・トレーナー・出現表の点検）。

## 1. 地方の形

ソラツギ地方。南西の里山から北へ進み、東の港町から海へ出て島々をめぐり、北東の古都から大遺跡を抜けて、空に浮かぶアマツシマへ渡る。

| 町（そらをとぶの行き先） | id | 地図の位置 townMap | 担当 |
|---|---|---|---|
| さとやまの村 | `satoyama` | (0.18, 0.78) | ch0（済） |
| カザミ市 | `kazami` | (0.22, 0.55) | ch1 |
| コモレビ村 | `komorebi` | (0.36, 0.42) | ch1 |
| カネヤマ町 | `kaneyama` | (0.50, 0.28) | ch1 |
| ミナト市 | `minato` | (0.62, 0.60) | ch2 |
| シオサイ島 | `shiosai` | (0.78, 0.82) | ch2 |
| ホムラ島 | `homura` | (0.90, 0.56) | ch2 |
| ユキミ島 | `yukimi` | (0.86, 0.18) | ch2 |
| 古都ツキミヤ | `tsukimiya` | (0.68, 0.34) | ch3 |
| アマツシマ | `amatsushima` | (0.44, 0.07) | ch3 |

## 2. 章の分担とつなぎ目

| 章 | ファイル | 範囲 |
|---|---|---|
| ch0 | `maps/ch0.ts` | 家・さとやまの村・研究所（済） |
| ch1 | `maps/ch1*.ts`, `trainers/ch1.ts` | 1ばんどうろ〜カザミ市（試練1）〜2ばんどうろ・ささやきの森〜コモレビ村（試練2）〜3ばんどうろ・カネヤマ坑道〜カネヤマ町（試練3） |
| ch2 | `maps/ch2*.ts`, `trainers/ch2.ts` | 4ばんどうろ（川）〜ミナト市（試練4）〜5ばんすいどう〜シオサイ島（試練5）〜6ばんすいどう〜ホムラ島（火山基地・試練6）、ユキミ島（寄り道） |
| ch3 | `maps/ch3*.ts`, `trainers/ch3.ts` | 7ばんすいどう〜古都ツキミヤ（試練7）〜大遺跡（ヨイヤミ団アジト）〜天の橋〜アマツシマ（試練8・首領戦・アマカケル）〜天空の塔（四天・空の王者）〜エンディング、クリア後 |

章をまたぐつなぎ目は **名前つきの入口**（`MapDef.entries` と `Warp.entry`）で結ぶ。相手の章の座標を知らなくてよい。

| つなぎ目 | 出る側が書くワープ | 着く側が書く entries |
|---|---|---|
| さとやまの村 ↔ 1ばんどうろ | ch0: `edges.n = { to: 'route1', offset: 0 }`（幅 32 で、x=14〜17 が道） | ch1: route1 は幅 32、`edges.s = { to: 'satoyama', offset: 0 }`、下の行の x=14〜17 を歩けるようにする |
| カネヤマ町 → 4ばんどうろ | ch1: kaneyama の出口に `{ to: 'route4', entry: 'from_kaneyama', tx: 0, ty: 0 }` | ch2: route4 に `entries.from_kaneyama` |
| 4ばんどうろ → カネヤマ町 | ch2: route4 の出口に `{ to: 'kaneyama', entry: 'from_route4' }` | ch1: kaneyama に `entries.from_route4` |
| ホムラ島 → 7ばんすいどう | ch2: homura の出口（船着き場・水の上）に `{ to: 'sea_route7', entry: 'from_homura' }` | ch3: sea_route7 に `entries.from_homura` |
| 7ばんすいどう → ホムラ島 | ch3: `{ to: 'homura', entry: 'from_route7' }` | ch2: homura に `entries.from_route7` |

- ワープは「マップの端の道のマス」に置き、踏むと移る。着いた先で、すぐ戻らないように着地点はワープの 1 つ内側にする。
- 建物の扉は `building.to/tx/ty`。室内の出口はマット `m`（下へ歩いて踏むと外へ）。着地点はマットの上。
- 端のつながり（edges）は同じ章の中で使ってよい（両側に書き、offset は逆向き）。

## 3. 物語の流れ（フラグは `src/world/story.ts` の FLAGS）

1. **ch0** 旅立ち。博士から最初の 1 匹・図鑑・カプセル 5 個。変数 `starter`（0 くさ / 1 ほのお / 2 みず）。
2. **ch1**
   - 1ばんどうろの北でライバル（カイ）戦 1（`rival1_a/b/c`、Lv5 の 1 匹）。勝ち負けどちらでも進める（canLose）。FLAGS.rival1。
   - カザミ市: 試練1 ひこう **ハヤテ**（証 `b1`）。勝つとまきもの。
   - ささやきの森: **ヨイヤミ団** 初登場（したっぱ 2〜3 人）。森のほこらの「ルーンのかけら」を狙う。追い払うと博士の助手から感謝。
   - コモレビ村: 試練2 むし **ホタル**（`b2`）。
   - カネヤマ坑道: ヨイヤミ団が遺跡の石を掘っている。幹部 **シグレ** が顔を見せて去る（戦わない）。`rune_shard` を手に入れる。
   - カネヤマ町: 試練3 いわ **テツジ**（`b3`）。化石の復元（あれば）。
3. **ch2**
   - 4ばんどうろ: ライバル戦 2。
   - ミナト市: 倉庫をヨイヤミ団が占拠 → 幹部 **ツムジ** 戦。試練4 でんき **ライカ**（`b4`）。試練のあと「うしおボード」（FLAGS.gotTideBoard、道具 `tide_board`）。
   - シオサイ島: 試練5 みず **ナギサ**（`b5`）。「かぜのはね」（`wind_feather`、FLAGS.gotWindFeather）。
   - ホムラ島: 火山のヨイヤミ団基地 → 幹部 **シグレ** 戦 → FLAGS.volcanoBaseCleared。試練6 ほのお **カガリ**（`b6`、基地を止めるまで試練の館は閉まっている）。
   - ユキミ島: 寄り道。こおりのモンスター、強い個体（シンボル）、道具。
4. **ch3**
   - 古都ツキミヤ: 首領 **ユウナギ** が姿を見せる（天の橋の鍵の伝説）。ライバル戦 3。試練7 ゴースト **ミコ**（`b7`）。
   - 大遺跡: ヨイヤミ団アジト（2〜3 階）。幹部 2 人と首領。ユウナギが橋を動かして空へ → FLAGS.bridgeOpen。
   - 天の橋 → アマツシマ: 試練8 ドラゴン **リュウゼン**（`b8`）。空の祭壇で首領ユウナギ戦 → FLAGS.yunagiDefeated。目覚めた **アマカケル** と戦う（シンボル、つかまえられる）。
   - 天空の塔: 8 つの証で入れる。ライバル最終戦 → 四天（こおり **ヒョウカ**、かくとう **ゴウキ**、あく **ヤミ**、フェアリー **ヒメ**）→ 空の王者 **ソラネ** → エンディング（`s.credits()`）→ FLAGS.gameClear、さとやまの村の自分の部屋へ。
   - クリア後: カネヤマ坑道の奥に **ツチノミヤ**（ch1 が FLAGS.gameClear で開く場所を作る）、天の橋に **カケハシ**（ch3）。

## 4. レベルの目安

| 場所 | 野生 | トレーナー | ボス |
|---|---|---|---|
| 1ばんどうろ | 2〜5 | — | ライバル 5 |
| カザミ市まで | 4〜8 | 6〜9 | ハヤテ 12〜14 |
| 森・コモレビ | 9〜14 | 11〜15 | ホタル 17〜19 |
| 坑道・カネヤマ | 14〜19 | 16〜20 | テツジ 22〜24 |
| 4ばんどうろ・ミナト | 20〜25 | 22〜26 | ライバル 25、ツムジ 26、ライカ 27〜29 |
| 5ばんすいどう・シオサイ | 26〜31 | 28〜32 | ナギサ 32〜34 |
| 6ばんすいどう・ホムラ | 31〜36 | 33〜37 | シグレ 36、カガリ 37〜39 |
| ユキミ島 | 33〜40 | 36〜40 | シンボル 42 |
| 7ばんすいどう・ツキミヤ | 36〜41 | 38〜43 | ライバル 41、ミコ 42〜44 |
| 大遺跡 | 40〜45 | 42〜46 | 幹部 45、ユウナギ 47 |
| アマツシマ | 45〜50 | 47〜51 | リュウゼン 50〜52、ユウナギ 53、アマカケル 55 |
| 天空の塔 | — | — | ライバル 58、四天 56〜60、ソラネ 62〜64 |
| クリア後 | 55〜65 | — | ツチノミヤ 70、カケハシ 70 |

- 進化レベルは species.ts の evo を見て、出現レベルと合わせる（進化後の姿はふつう進化レベル以降に出す）。
- 試練の主は 2〜3 匹（序盤）→ 4〜5 匹（終盤）。四天は 5 匹、王者は 6 匹。持ち物・技を工夫する（`moves` を指定）。

## 5. トレーナー

`TrainerDef`（types.ts）。id は `<場所>_<番号>` や `leader_hayate` のように短い英小文字。
`sprite` は戦闘の絵（assets.ts の TRAINER_SPRITES）。マップ上の歩く絵は `TrainerObj.sprite`（NPC_SPRITES）。

| 肩書き（cls） | 戦闘の絵 | 賞金 prize | AI |
|---|---|---|---|
| げんきっこ | boy | 16 | 0〜1 |
| おしゃまさん | girl / lass | 20 | 1 |
| むしあつめ | bugkid | 16 | 1 |
| やまあるき | hiker | 36 | 1 |
| つりずき | fisher | 32 | 1 |
| うみのこ | swimmer_m / swimmer_f | 24 | 1 |
| ふなびと | sailor | 40 | 1 |
| けんきゅうしゃ | scientist | 48 | 2 |
| はたらきもの | worker | 40 | 1 |
| うでききトレーナー | ace_m / ace_f | 60 | 2 |
| おやしろもり | shrine | 48 | 2 |
| うらないし | mystic | 48 | 2 |
| ゆきやまびと | skier | 40 | 1 |
| ごいんきょ | oldman | 40 | 1 |
| ヨイヤミだん したっぱ | grunt_m / grunt_f | 40 | 1 |
| ヨイヤミだん かんぶ | shigure / tsumuji | 80 | 2 |
| ヨイヤミだん しゅりょう | yunagi | 120 | 3 |
| しれんの ぬし | hayate など | 100 | 2（後半 3） |
| してん | e_hyoka など | 120 | 3 |
| そらの おうじゃ | champion | 150 | 3 |
| おさななじみ | kai | 32→100 | 2→3 |

- 曲: ライバル `bgm: 'rival_battle'`（`eyeBgm: 'rival'`）、試練の主・四天 `leader_battle`、ヨイヤミ団 `villain_battle`（`eyeBgm: 'hq'`）、王者 `champion_battle`。ふつうは省略（trainer_battle）。
- ライバル戦は主人公の選んだ 1 匹で 3 通り: `rival1_a/b/c`（`story.ts` の `rivalTrainerId('rival1', s.getVar('starter'))`）。ライバルは主人公の苦手なタイプの最初の 1 匹を育てている。
- `intro` / `lose` / `after` の言葉はオリジナルで、短く人柄が出るように。`{player}` `{rival}` が使える。

## 6. マップの書き方の決まり

- 屋外のマップは 24〜48 マス四方くらい。外周は木（`T`）や崖（`X`）、水（`~`）で囲む。道 `=`、草むら `"`、花 `*`、段差 `v`（下にだけ飛び降りられる）。
- テーマ（theme）で地面と木の見た目が変わる（village, field, forest, mountain, cave, city, beach, sea, volcano, snow, ruins, sky, shrine, indoor）。
- 曲（bgm）: town, city, port, route, route2, forest, cave, sea, island, volcano, snow, ruins, shrine, sky, tower, hq, heal, shop, home, lab, trial。
- 町には いこいのいえ（`healHouse`）と よろずや（`shopHouse`）。民家は `smallHouse`。いこいのいえの建物は `heal`、よろずやは `shop`。
- 試練の館: 建物 `trial` → 室内 `trial<n>`（しかけ＋トレーナー 2〜4 人＋ぬし）。勝ったら `await s.badge('b<n>')`、まきものを 1 つ `give`、フラグ。
- 落ちている道具: `{ kind: 'item', item, flag: 'item_<map>_<n>' }`。隠し道具は `hidden: true`。
- 強い個体（シンボル）: `{ kind: 'symbol', species, level, flag: 'sym_<id>', text }`。各章 2〜4 体（珍しい種族・高め Lv）。
- 出現表は species.ts の habitat と rarity に合わせる。1 つの表は 4〜8 種類、weight の合計は 100 くらい。
- 道をふさぐもの（倒すと消える人・フラグで消える岩）で、物語の順番を守る。水はうしおボード（ch2 の試練4 のあと）まで渡れない場所に置く。
- イベントは `ScriptCtx` の命令だけで書く（say, yesno, choose, give, giveMon, battle, wild, move, face, show, hide, exclaim, warp, heal, badge, fadeOut/In, shake, bgm, jingle …）。会話は 1 回 2 行まで（\n で改行）、全体で短めに。
- 全 150 種のうち、最初の 3 匹と伝説以外の「たね」（prevo が無い種族）は、どこかの出現表・シンボル・もらえるイベントのどれかで手に入るようにする（tests/coverage.test.ts が点検。進化の道具がどこかで手に入るかも見る。章の途中は `WORLD_PARTIAL=1 npx vitest run` で飛ばせる）。

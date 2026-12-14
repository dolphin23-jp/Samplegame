# ミハテ地方 モンスター設計書（v2）

本編（ミハテ地方）で増えるモンスターの設計書。**新種・地方の姿・既存の系統の新しい進化**をあわせて 99（新種 82、地方の姿 17）。体験版ソラツギの 150 と合わせて **249**。
新しい技 80、新しい特性 34 もここで決める。

- 計画のもとは `docs/v2/VISION.md`。物語・世界は別の文書（STORY.md・WORLD）で決まる。ここでは**エリアの名前（ラベル）**だけを使う。
- この表はそのまま `SpeciesData` に書き写せるように作る。決まっていない所は「仕組みへのお願い」（§8）にまとめる。
- 名前・見た目・説明はすべてオリジナル。ふつうの日本語の言葉と音から作る（体験版の ヘノヘノ・ツルハシギ・シマクジラ・アマカケル と同じ考え方）。

## 0. 表の読み方

| 欄 | 中身 |
|---|---|
| id | 小文字のローマ字（snake_case）。体験版の id と重ならない。地方の姿は `<元の id>_mihate`（§8.2） |
| 名前 | カタカナ 6 文字以内。地方の姿は元と同じ名前 |
| タイプ | `SpeciesData.types` の id（`grass/ground` のように 1 つ目/2 つ目） |
| 段階・進化 | `1/3` は 3 段の 1 段目、`単` は進化しない、`伝説`・`準伝説`・`幻` |
| H/A/B/C/D/S | 種族値（HP・こうげき・ぼうぎょ・とくこう・とくぼう・すばやさ）と合計 |
| 特性 | `abilities`（1〜2）と `hidden` を**名前**で書く。★は新しい特性（id は §5 の表）。★のないものは体験版の特性（id は `src/data/abilities.ts` を名前で引く。名前はすべて重ならない） |
| 型 / 技範囲 | `style` と `coverage`（技の自動生成に使う） |
| 専用技 | その系統だけが覚える技（§4）。`EXTRA` で覚えさせる |
| 生息地 | エリアのラベル（時間・天気）。データでは §8.6 のエリア id を使う |
| 希少 | `rarity`（common / uncommon / rare / special） |
| 大きさ | `sizes.ts` のサイズクラス。高さから決まるクラスと違うときは理由つき |
| 乗 | ライドの鞍で乗ったとき専用の乗り姿を作るか（○＝地上、水上＝水の上）。**乗るのに種族の条件はない**（VISION §3）。○の種族は乗り姿の絵を用意する |
| 捕獲/経験/成長 | `catchRate` / `expYield` / `growth` |
| 分類 / 高さ / 重さ | `dex.category` / `dex.height`(m) / `dex.weight`(kg) |
| 図鑑（ひとこと） | 図鑑文のもとになる一行。`dex.text` は体験版と同じく ひらがなと空白で書きおこす |
| 絵の種（英語） | `art`。§7 の決まりで書く |

---

## 1. 設計の方針

### 1.1 内訳

| 区分 | 数 | 中身 |
|---|---|---|
| 御三家 | 9 | 3 系統 × 3 段（くさ・ほのお・みず） |
| 序盤のふつうの種族 | 11 | 鳥 3 段、ねずみ・かげろう・はんみょう・うま 各 2 段 |
| 姿の変わる種族 | 4 | 持ち物・フィールドの天気・潮・時間帯で姿が変わる 4 種（戦闘の途中では変わらない） |
| エリアの系統 | 40 | 各エリアの顔になる系統。600 族（アカツチ系）を含む |
| 既存の系統の新しい進化 | 9 | 体験版の 9 系統に、新しい進化・分岐の進化 |
| 地方の姿（ミハテのすがた） | 17 | 体験版の 17 種（10 系統） |
| 化石・遺跡だけの種族 | 5 | うつろいの遺跡で復元・出会う 5 種 |
| 伝説・準伝説・幻 | 4 | 霧の主・刻みの主・夜空の準伝説・空路の門番 |
| **合計** | **99** | 新種 82 ＋ 地方の姿 17 |

- 体験版の数え方にそろえ、地方の姿は図鑑の番号を増やさない（元の番号のまま姿として持つ）。新種 82 は全国番号 151〜232（§8.1）。

### 1.2 タイプのバランス

数え方：1 つ目のタイプ（主）と 2 つ目のタイプ（副）を別に数え、合計も出す。地方の姿は 1 項目として数える（姿の変わる種族はふだんの姿だけ）。

| タイプ | 新 主 | 新 副 | **新 計** | 新 の割合 | 体験版 主/副/計 | 体験版 の割合 | **合わせて 計** | 合わせて 主 |
|---|---|---|---|---|---|---|---|---|
| ノーマル normal | 10 | 1 | **11** | 6.5% | 12/4/16 | 6.4% | **27** | 22 |
| ほのお fire | 3 | 2 | **5** | 3.0% | 13/5/18 | 7.2% | **23** | 16 |
| みず water | 10 | 5 | **15** | 8.9% | 19/2/21 | 8.4% | **36** | 29 |
| くさ grass | 6 | 1 | **7** | 4.1% | 14/1/15 | 6.0% | **22** | 20 |
| でんき electric | 6 | 1 | **7** | 4.1% | 8/4/12 | 4.8% | **19** | 14 |
| こおり ice | 6 | 7 | **13** | 7.7% | 10/0/10 | 4.0% | **23** | 16 |
| かくとう fighting | 6 | 3 | **9** | 5.3% | 3/10/13 | 5.2% | **22** | 9 |
| どく poison | 9 | 2 | **11** | 6.5% | 2/6/8 | 3.2% | **19** | 11 |
| じめん ground | 7 | 6 | **13** | 7.7% | 8/4/12 | 4.8% | **25** | 15 |
| ひこう flying | 5 | 8 | **13** | 7.7% | 3/18/21 | 8.4% | **34** | 8 |
| エスパー psychic | 2 | 8 | **10** | 5.9% | 4/7/11 | 4.4% | **21** | 6 |
| むし bug | 10 | 1 | **11** | 6.5% | 11/1/12 | 4.8% | **23** | 21 |
| いわ rock | 8 | 1 | **9** | 5.3% | 12/6/18 | 7.2% | **27** | 20 |
| ゴースト ghost | 4 | 5 | **9** | 5.3% | 8/3/11 | 4.4% | **20** | 12 |
| ドラゴン dragon | 3 | 3 | **6** | 3.6% | 5/5/10 | 4.0% | **16** | 8 |
| あく dark | 1 | 5 | **6** | 3.6% | 7/5/12 | 4.8% | **18** | 8 |
| はがね steel | 1 | 5 | **6** | 3.6% | 7/7/14 | 5.6% | **20** | 8 |
| フェアリー fairy | 2 | 6 | **8** | 4.7% | 4/13/17 | 6.8% | **25** | 6 |
| 計 | 99 | 70 | 169 | | 150/101/251 | | 420 | |

（新 99 項目・体験版 150 種・合わせて 249 項目。割合はタイプの枠（主＋副）の中での割合）

考え方と直したところ:

- 体験版で少なかった **どく（8）** をいちばん多く足した（+11）。湿原（どくの試練）を どくの種族で満たせる。
- **はがね・あく・でんき・ドラゴン** は最初の案で新種の中に 3〜5 しかなかったので、次のように直した：
  サキガケ（むし/じめん→むし/**はがね**）、フウシャ（でんき/ひこう→でんき/**はがね**）、ウツシミ（ゴースト/エスパー→ゴースト/**はがね**）、タニワタリ（ひこう/じめん→ひこう/**あく**）、ユキワタリ（こおり/ノーマル→こおり/かくとう）、ホシヨミ（あく/ひこう→あく/**エスパー**）、アマノセキを **でんき/ドラゴン** に。さらに地底湖のナマズの系統（でんき→**でんき/あく**）を足した。
- 体験版で多かった **ほのお・いわ・ひこう** は割合を下げた（ほのお 7.2%→3.0%、いわ 7.2%→5.3%、ひこう 8.4%→7.7%）。新種の中の ほのお は 5 にとどめ（体験版は 18）、ひこうは主のタイプを 5 にして、あとは 2 つ目のタイプに回した。
- **みず** は海と川の多い地方なので、割合をほぼ同じ（8.4%→8.9%）に保った。
- 体験版で 2 つ目のタイプに 1 度も出なかった **こおり** と、峡谷・砂の海の舞台になる **じめん** は、わざと増やした（どちらも 4.0〜4.8%→7.7%）。
- **エスパー・フェアリー・ひこう** は体験版と同じく「2 つ目のタイプとして多い」形。主のタイプとして使う新種も足した（チカボシ、ダイキョウ、ミナワ、オリフネ、ソラウタイ ほか）。
- 合計で見ると、いちばん多い みず（36）と いちばん少ない ドラゴン（16）の比は 2.3 倍で、体験版（いちばん多い みず・ひこう 21、いちばん少ない どく 8 で 2.6 倍）より ならした。ドラゴンは 600 族と伝説に使う「特別なタイプ」なので少なめのままにする。
- 同じ組み合わせは 3 種まで（タイプ 1 つだけの種族は除く）。伝説 2 体（みず/ゴースト、いわ/はがね）は ほかの伝説と組み合わせが重ならない。

### 1.3 種族値の帯

体験版の決まり（DESIGN.md §7）に合わせる。

| 段階 | 体験版の帯 | v2 の値 |
|---|---|---|
| 御三家 1/2/3 段 | 309〜310 / 405 / 525 | 310 / 405 / 525 |
| 3 段の鳥（ピーチク系） | 255 / 390 / 495 | 255 / 390 / 495 |
| 600 族（アカツチ系） | 300 / 420 / 600 | 300 / 420 / 600 |
| 2 段の 1 段目 | 250〜320 | 265〜300 |
| 2 段の 2 段目 | 455〜495 | 455〜500 |
| 進化しない（姿の変わる種族を含む） | 460〜520 | 460〜520 |
| 既存の系統の新しい進化 | （なし） | 480〜530 |
| 化石 1 / 2 段 | 320 / 495 | 320 / 495 |
| 遺跡だけの単体（ウツシミ） | － | 490 |
| 準伝説（ホシヨミ） | 575〜580 | 580 |
| 伝説（ヒトヨジマ・イシブミ） | 680 | 680 / 680 |
| 幻（アマノセキ） | 600 | 600 |
| 地方の姿 | － | 元の種族と同じ合計（280〜500） |

- 新しい進化（体験版の単体が進化するもの）は 525〜530 にして、進化前（470）との差をはっきりさせる。分岐の進化（クジコ・ミゾレコ・キラセキ・オリコ・ヌマピョン・モクモク・ホレワン）は、もう一方の進化先と同じ合計にする。
- 地方の姿は元の種族と**合計を同じにして配分だけ変える**。進化の前後の関係（進化前＜進化後）も元と同じ。
- 姿の変わる種族は、どの姿でも合計が同じ。
- 経験値（expYield）と捕獲率も体験版と同じ帯：御三家 62/142/265・45、ふつうの 1 段目 52〜58・190〜255、最終 220〜230・45、600 族 60/144/270・45、伝説 340・3、準伝説と幻 300・3。

### 1.4 エリアの仕掛けとのつながり

| 仕掛け | エリア | つながる種族 | どうつながるか |
|---|---|---|---|
| 潮の満ち引き | 海辺の開拓村・河口の町・湿原・三角州 | シオマチ、ヤドモチ、ミズゴモリ | シオマチは潮で姿とタイプが変わる。引き潮の干潟でだけ出る種族・出現の多い時間を作る |
| 水位 | 湿原・三角州 | サンショ・ハンザキ（ミハテ）、ヤゴリ・トンボリュウ（ミハテ）、サミダレ | 水位が高い時間はつり・水の中、低い時間は泥の上で出る。雨の日の進化（サミダレ） |
| 風の道・群れ | 大草原 | カザグル・フウシャ、アヤトリ（ミハテ）、ケンカダコ、ヒツジグモ、ハネコマ・アシナミ | 風の道でだけ進化（ケンカダコ）、風の強い日に増える、群れのシンボル（アシナミ）、かぜのわざで強くなる特性（まわりだす） |
| 崖・よじ登り | 赤い峡谷 | ガケコ・ゼッペキ、アカツチ系、タニワタリ、サキガケ | 崖の上の足場にだけいる、上昇気流（晴れ）で強い。ゼッペキは崖を登る乗り姿 |
| 昼と夜で変わる地形・砂あらし・蜃気楼 | 砂の海 | ヨイマチ、ミハリコ・カゲハカリ、スナオヨギ・カナトカゲ、コブコ・シンキロウ、スナグモ、カマクラン（ミハテ） | 時間で姿（ヨイマチ）、時間で強さ（ひどけい・ひかげのはり）、砂あらしで必中・先制のわざ、砂あらしの中での進化（スナグモ）。シンキロウは夜に出て砂の海を渡る乗り姿 |
| 滑る氷・夜のオーロラ | 雪の森 | ソリコ・ユキワタリ、キョッコウ、ボンボリ・ヨミアカリ（ミハテ）、コロリン・ネブクロ（ミハテ）、ユキマメ・ユキエナガ | 雪で先制（こおりすべり）、夜に雪の森で進化（キョッコウ）、オーロラの夜だけ出る、冬眠（とうみん）。ユキワタリは深い雪を渡る乗り姿 |
| 暗やみ・光る結晶 | 地底の洞窟都市 | イトボシ・チカボシ、ピリヒゲ・ヒゲアカリ、モワタケ・ドクガサ（ミハテ）、メイセキ、ドクミ系 | 光る種族は暗い場所で姿が見える（足もとが明るくなる演出）。暗い所で強い特性（ほしあかり）、洞窟都市でだけ進化（メイセキ） |
| 霧・現れたり消えたりする島・時間の扉 | 霧の群島 | ヒトヨジマ、ハネガイ・ミナワ、モヤムシ・キリガ、イチマツ、オリフネ | 霧の日の進化（ミナワ）、霧ですばやさ2倍（きりおよぎ）、霧で威力2倍のわざ。霧の主は霧そのもの |
| 滑空の風・浮き岩 | 天のふち高地 | フワイシ・ハクウンセキ、タカネコ・ミネオロシ、オニッコ・カナボウ（ミハテ）、ソラウタイ | 浮き岩の上にだけいる、かくとうの試練の修行者（ミハテの オニッコ系） |
| 消された場所 | 消された島・各地の空白 | ハケコ・ヌリツブシ | 敵の組織が「消した」場所の白い地面から出る。能力変化を消す特性（はくし） |
| 島と島の間の海 | 海・川 | トビコ・ナミトビ、キタボシ | 波乗り中の出現。キタボシは水上の乗り姿 |
| 二つの空（物語の主題） | 天測の塔・各地の夜 | ホシヨミ、チカボシ、キョッコウ、イシブミ | 夜空（ホシヨミ）と地の底の星空（チカボシ）、オーロラ。星を測って地図を作る測図隊の話につなげる |

### 1.5 めずらしさ

| めずらしさ | 新種 | 地方の姿 | 体験版（参考） |
|---|---|---|---|
| common | 22 | 6 | 38 |
| uncommon | 23 | 6 | 40 |
| rare | 19 | 5 | 48 |
| special | 18 | 0 | 24 |
| 計 | 82 | 17 | 150 |

- common は 1 段目と、エリアの顔になる種族。uncommon は 2 段目と、出る時間・天気がしぼられる種族。rare は最終進化の野生・600 族・強い単体。special は御三家・化石と遺跡だけの種族・伝説。
- 体験版と同じく、ふつうの種族の最終進化は野生では uncommon〜rare にして、出るエリアも後ろの方にする。

### 1.6 時間・天気・場所・道具の条件がいる系統

| 系統 | 条件 | 種類 | 仕組み |
|---|---|---|---|
| ミズゴモリ → ユウカゲ | Lv18 以上で、夕方か夜にレベルアップ | 時間 | 新 |
| コマイ → ブガクヒメ | Lv28 以上で、朝にレベルアップ | 時間 | 新 |
| ハネガイ → ミナワ | Lv30 以上で、霧のときにレベルアップ（霧が入るまでは「霧の群島でレベルアップ」で代える） | 天気（霧） | 新 |
| ヌマピョン → サミダレ | Lv24 以上で、雨のときにレベルアップ（ふつうの Lv24 → スモウガエル より先に調べる） | 天気 | 新 |
| モクモク → スナグモ | Lv36 以上で、砂あらしのときにレベルアップ（Lv36 → ライウン より先） | 天気 | 新 |
| ヤッコダコ → ケンカダコ | 大草原の「風の道」でレベルアップ | 場所 | 新 |
| キラセキ → メイセキ | Lv38 以上で、地底の洞窟都市でレベルアップ（Lv38 → ライセキ より先） | 場所 | 新 |
| ミゾレコ → キョッコウ | 雪の森で、夜にレベルアップ（しもばしらいし → フラッペ はそのまま） | 場所＋時間 | 新 |
| コケシン → イチマツ | なつき度 220 以上で、霧の群島でレベルアップ | なつき＋場所 | 新 |
| ホレワン → カギワケ | さぐりのふりこ を持たせてレベルアップ（なつき → ハナサカイヌ より先） | 持ち物 | 新 |
| クジコ → ダイキョウ | たそがれいし（きらめきいし → ダイキチ はそのまま） | 道具 | 既存 |
| オリコ → オリフネ | しずくいし（なつき → センバヅル はそのまま） | 道具 | 既存 |
| ミハテのボンボリ → ミハテのヨミアカリ | しもばしらいし（元の姿は たそがれいし） | 道具 | 既存 |
| アカツチ → ソウガン → チソウリュウ | Lv30 / Lv55（600 族） | レベル | 既存 |
| コキバ → ナガキバ、ヒラツノ → ヒョウガジカ | 化石から復元。Lv40 | レベル | 既存 |

姿の変わる種族（進化ではない）：ヤドモチ＝持ち物、ヒツジグモ＝フィールドの天気、シオマチ＝潮、ヨイマチ＝時間帯（§2.3）。

- 進化の条件は「レベル＋時間」「レベル＋天気」「レベル＋場所」「持ち物を持ってレベルアップ」「なつき度＋場所」の 5 つの組み合わせが新しい（§8.3）。
- 分岐する系統は、条件つきの進化を先に調べ、条件のないもの（ふつうのレベル進化）を最後に調べる。
- 地方の姿は、地方の姿のまま進化する（ミハテのサンショ → ミハテのハンザキ）。ほかの地方で育ててもミハテの姿のまま。

### 1.7 名前の決まりと確かめたこと

- すべての名前（種族・技・特性・道具）は、ふつうの日本語の言葉や音から作った。体験版の 150 種・216 技・99 特性・道具の名前と重ならないことを機械で確かめた。
- よく知られた作品（携帯機のモンスター育成もの、デジタルのモンスターもの、国民的な RPG のモンスター、妖怪もの、モンスター育成牧場もの、悪魔を仲間にする RPG など）の種族・技・特性・道具・人物の名前（日本語・英語）と重ならないように、思いつく限り照らし合わせた。重なりそうな案（例：妖怪の名前そのもの、有名な RPG のモンスター名、別作品の人物名と同じ言葉）は捨てた。
- 体験版の人物名（ハヤテ・ホタル・ナギサ・ヤミ など）や町の名前は種族名の頭に使わない。
- 実在の生き物の名前そのもの（例：シマエナガ・トビウオ）は使わず、言葉を組み合わせた（ユキエナガ・トビコ）。
- 絵の種（英語）では、実在の動物と形・色・模様だけを書き、ほかの作品やその生き物の名前・「〜風に」という書き方はしない。

---

## 2. 一覧

### 2.1 御三家（9）

海辺の開拓村で測図隊の見習いが受け取る 3 匹。テーマは**測図隊の道具**：くさは「道を開く」（道しるべの石積みを背負う獏）、ほのおは「のろし」（合図のけむりを上げる狼）、みずは「北を指す針」（角が北を向く一角くじら）。種族値は体験版の御三家と同じ 310 / 405 / 525、進化は Lv16 / Lv36。最終進化は 3 体とも乗り姿がある。

#### くさ：メバク系（獏・道しるべ）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mebaku | メバク | grass | 1/3 Lv16→シダバク | 50/55/58/45/52/50 | 310 | みどりのいぶき（隠れ ぶあついけがわ） | physical / ground,normal | － | 海辺の開拓村（最初の3匹） | special | S | － | 45/62/medium_slow |
| shidabaku | シダバク | grass | 2/3 Lv36→コケヤマ | 65/72/78/58/70/62 | 405 | みどりのいぶき（隠れ ぶあついけがわ） | physical / ground,normal | － | （進化のみ） | special | M | － | 45/142/medium_slow |
| kokeyama | コケヤマ | grass/ground | 3/3 － | 95/110/105/70/85/60 | 525 | みどりのいぶき（隠れ ぶあついけがわ） | physical / rock,normal,fighting | michihiraki みちひらき | （進化のみ） | special | L | ○ | 45/265/medium_slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| mebaku | こばくモンスター / 0.5m / 18kg | 夢を食むという獏の子。鼻先の若葉で土のにおいをかぎ分け、測図隊の道案内をする。 | A small round tapir calf with cream-and-moss stripes like a melon, a short trunk ending in a curled leaf sprout, stubby legs and big sleepy eyes. Soft greens and cream; cute. |
| shidabaku | しだのはらモンスター / 1.1m / 95kg | 背中のシダが荷鞍の形に育つ。迷った旅人を背に乗せ、夜でも古い道をたどって帰る。 | A stocky young tapir with fern fronds sprouting along its back like a mane, mossy stripes, a longer trunk with a leaf tip and a pack-saddle shaped bark plate. Fern green, brown and cream; cool. |
| kokeyama | こけやまモンスター / 2.6m / 420kg | 苔むした背に石積みの道しるべを載せて歩く。通った跡は踏み固められ、新しい道になる。 | A massive tapir whose back is a mossy hill carrying a stacked stone cairn and small trees, thick pillar legs with root-like toes, a trunk swinging a leafy tip. Moss green, earth brown and grey stone; majestic. |

#### ほのお：ヒコロ系（狼・のろし）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hikoro | ヒコロ | fire | 1/3 Lv16→ススロウ | 44/58/42/56/45/65 | 310 | ひだねのこころ（隠れ ★あとおい） | mixed / dark,normal | － | 海辺の開拓村（最初の3匹） | special | XS | － | 45/62/medium_slow |
| susurou | ススロウ | fire | 2/3 Lv36→ノロシガミ | 58/76/55/70/58/88 | 405 | ひだねのこころ（隠れ ★あとおい） | mixed / dark,normal | － | （進化のみ） | special | M | － | 45/142/medium_slow |
| noroshigami | ノロシガミ | fire/ghost | 3/3 － | 78/98/70/100/74/105 | 525 | ひだねのこころ（隠れ ★あとおい） | mixed / dark,fighting,ground | noroshiage のろしあげ | （進化のみ） | special | L | ○ | 45/265/medium_slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hikoro | けむりいぬモンスター / 0.4m / 9kg | しっぽの先から細いけむりを上げる子狼。けむりの向きで風を読み、仲間に合図する。 | A small grey-and-ember wolf pup with a curling tail that trails a thin wisp of smoke, ash-tipped ears and bright amber eyes. Ash grey and ember orange; cute. |
| susurou | すすおおかみモンスター / 1.0m / 38kg | 煤けた毛並みのたてがみに残り火をためる。獲物の足あとを何日でも追いかける。 | A lean soot-grey wolf with a ruff of smouldering embers, smoke curling from its tail like a signal plume and dark paw prints that glow. Charcoal, ember orange and pale smoke; cool. |
| noroshigami | のろしモンスター / 1.9m / 110kg | たてがみから立つけむりの柱は遠い島からも見える。迷い人を家まで送り届けるという。 | A tall spectral wolf whose mane and tail rise as a pillar of signal smoke, a faint flame lantern hanging from its collar, eyes glowing gold through the haze. Charcoal, ember orange and ghostly lavender smoke; anime-cool. |

#### みず：ハリコ系（一角くじら・北の星）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hariko | ハリコ | water | 1/3 Lv16→ナミバリ | 52/50/52/56/55/45 | 310 | あおいしぶき（隠れ ゆきはしり） | special / ice,normal | － | 海辺の開拓村（最初の3匹） | special | S | － | 45/62/medium_slow |
| namibari | ナミバリ | water | 2/3 Lv36→キタボシ | 68/62/66/76/70/63 | 405 | あおいしぶき（隠れ ゆきはしり） | special / ice,normal | － | （進化のみ） | special | M | － | 45/142/medium_slow |
| kitaboshi | キタボシ | water/ice | 3/3 － | 90/80/82/108/90/75 | 525 | あおいしぶき（隠れ ゆきはしり） | special / psychic,flying | kitaboshi_shirube きたぼしのしるべ | （進化のみ） | special | L（既定 XL。横に長い体。高さで見る） | 水上 | 45/265/medium_slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hariko | つのくじらモンスター / 0.5m / 12kg | まだ短いらせんの角は、眠るときもいつも北を向いている。 | A chubby baby narwhal with a short spiralled tusk like a compass needle, a white belly, star-shaped freckles on its grey-blue back and tiny flippers. Ice blue, slate and white; cute. |
| namibari | なみばりモンスター / 1.6m / 80kg | 背中のそばかすが星座の形にならぶ。角の先がきらりと光った方角には陸がある。 | A sleek young narwhal with a longer spiral tusk that glints at the tip, freckles forming a constellation along its back, fins edged with frost. Slate blue, white and silver; cool. |
| kitaboshi | きたぼしモンスター / 3.4m / 520kg | 角の先に北の星の光を宿す。霧の海でもこの角だけは方角をまちがえない。 | A great narwhal with a long spiral tusk tipped by a glowing north-star point, a back mapped with star freckles, ice-floe plates on its shoulders and a broad tail. Deep navy, ice white and a gold star; majestic. |

### 2.2 序盤のふつうの種族（11）

海辺の開拓村から大草原までの、どこにでもいる種族。体験版の チュンピ系・コロリン系 と同じ役。

#### ピーチク系（ひばり。ひこう 3 段）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| piichiku | ピーチク | flying | 1/3 Lv14→アゲヒバリ | 40/45/38/40/37/55 | 255 | めざめじょうず / たかのめ（隠れ ★ひばりごえ） | mixed / normal | － | 海辺の開拓村・1番道路・大草原（朝・昼） | common | XS | － | 255/50/medium_slow |
| agehibari | アゲヒバリ | flying | 2/3 Lv32→ソラウタイ | 58/68/55/60/54/95 | 390 | めざめじょうず / たかのめ（隠れ ★ひばりごえ） | mixed / normal | － | 大草原（昼） | uncommon | S | － | 120/122/medium_slow |
| sorautai | ソラウタイ | flying | 3/3 － | 75/80/65/90/70/115 | 495 | めざめじょうず / たかのめ（隠れ ★ひばりごえ） | mixed / normal,fairy | hibari_no_koe ひばりのこえ | 天のふち高地（昼） | rare | M | － | 45/230/medium_slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| piichiku | ひばりモンスター / 0.2m / 0.6kg | 朝いちばんにさえずり始める。開拓村では目ざまし代わりに飼われている。 | A tiny brown-streaked skylark chick with a fluffy crest, a round body and a wide-open beak mid-chirp. Wheat brown, cream and a touch of sky blue; cute. |
| agehibari | あげひばりモンスター / 0.6m / 6kg | 空の一点に止まって鳴き続け、急に草むらへ落ちるように降りて巣を隠す。 | A slim skylark with a raised spiky crest and long wings held up as it hovers, streaked wheat-coloured plumage and a sky-blue throat patch. Wheat brown, cream and sky blue; cool. |
| sorautai | そらうたいモンスター / 1.2m / 22kg | 雲より高く上がって歌う。その声が届く範囲は晴れが続くと言い伝えられる。 | A proud songbird with a tall crest like a conductor's baton, long streaming tail feathers and sound-ripple patterns on its wings, singing high above the grassland. Wheat gold, cream and sky blue; majestic. |

#### カヤネ系（かやねずみ）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kayane | カヤネ | normal | 1/2 Lv22→ホヅミ | 40/50/40/35/40/75 | 280 | にげじょうず / てだれ（隠れ くさはみ） | physical / grass | － | 1番道路・2番道路・大草原（昼・夕） | common | XS | － | 255/52/medium_fast |
| hozumi | ホヅミ | normal/grass | 2/2 － | 70/90/65/55/70/120 | 470 | にげじょうず / てだれ（隠れ くさはみ） | physical / grass,dark,ground | hozue_uchi ほずえうち | 大草原（昼・夕） | uncommon | S | － | 90/170/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| kayane | かやねずみモンスター / 0.2m / 0.4kg | かやの葉を編んだ丸い巣を背負って走る。巣の中には拾った種がぎっしり。 | A tiny harvest mouse with a long gripping tail curled around a grass stem, round ears and a woven grass-ball nest on its back. Straw orange and cream; cute. |
| hozumi | ほずみモンスター / 0.7m / 7kg | たてがみは実った稲穂。秋の大草原を風より速く駆け、穂波にまぎれて消える。 | A nimble field mouse with a mane of golden rice ears, a long tail ending in a tassel of grain, carrying a sickle-shaped leaf on its back. Golden straw, warm brown and green; cool. |

#### ミズゴモリ系（かげろう。夕方の進化）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mizugomori | ミズゴモリ | bug/water | 1/2 Lv18 かつ 夕方か夜→ユウカゲ | 40/35/55/45/50/40 | 265 | まもりのこな / たくさんのめ（隠れ みぬくめ） | special / water | － | 2番道路の川・湿原・三角州（いつでも／つり） | common | XS | － | 230/54/medium_fast |
| yuukage | ユウカゲ | bug/flying | 2/2 － | 60/45/50/100/80/120 | 455 | まもりのこな / たくさんのめ（隠れ みぬくめ） | special / water,psychic | yuugure_no_mure ゆうぐれのむれ | 湿原・三角州・大草原の水辺（夕方のみ） | uncommon | S | － | 90/170/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| mizugomori | みずごもりモンスター / 0.3m / 0.8kg | 川底の石にしがみついて何年も暮らす。夕焼けの日にだけ水面へ浮かんでくる。 | A small aquatic nymph with three feathery tail filaments, leaf-like gills along its sides and big glossy eyes, clinging to a pebble. Pond green, amber and clear blue; cute. |
| yuukage | かげろうモンスター / 0.6m / 0.3kg | 夕暮れの水辺で群れになって舞う。夜明けには姿を消し、次の夕方にまた現れる。 | A delicate mayfly with four translucent sunset-tinted wings, three long trailing tail threads and a slender glowing body, dancing in evening light. Amber, rose and violet dusk; elegant. |

#### ハシリコ系（道を教える虫）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hashiriko | ハシリコ | bug | 1/2 Lv24→サキガケ | 40/60/40/30/40/80 | 290 | にげじょうず / いきごみ（隠れ つよいつめさき） | physical / ground | － | 1番道路・2番道路・赤い峡谷の入口（昼） | common | XS | － | 230/56/medium_fast |
| sakigake | サキガケ | bug/steel | 2/2 － | 65/110/70/40/65/125 | 475 | にげじょうず / いきごみ（隠れ つよいつめさき） | physical / rock,dark | sakibashiri さきばしり | 赤い峡谷・砂の海の岩場（昼） | uncommon | S | － | 60/175/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hashiriko | みちあんないモンスター / 0.2m / 0.5kg | 人の少し先を走っては振り返る。ついていくと、なぜか近道に出る。 | A small metallic beetle with long legs, big curved jaws and iridescent spots, posed mid-dash and glancing back over its shoulder. Metallic green, red and gold spots; cute. |
| sakigake | さきがけモンスター / 0.9m / 18kg | 誰よりも先に新しい土地へ踏みこむ。測図隊は「サキガケの通った道は崩れない」と言う。 | A swift armoured beetle with sickle jaws, long runner's legs, iridescent shell bands and dust trails, always one step ahead on the road. Metallic green, crimson and gold; cool. |

#### ハネコマ系（野生の馬の群れ）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hanekoma | ハネコマ | normal | 1/2 Lv30→アシナミ | 50/60/45/30/40/75 | 300 | にげじょうず / ★むれのきずな（隠れ むこうみず） | physical / ground | － | 大草原（いつでも・群れ） | common | S | － | 190/58/medium_fast |
| ashinami | アシナミ | normal | 2/2 － | 80/100/70/50/65/115 | 480 | にげじょうず / ★むれのきずな（隠れ むこうみず） | physical / ground,fighting,dark | nokake のかけ | 大草原（いつでも・群れ） | uncommon | L | ○ | 45/225/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hanekoma | こうまモンスター / 0.9m / 45kg | 生まれて半日で走りだす。群れの真ん中にいれば、どんな嵐の夜も平気。 | A leggy wild foal with a short wind-tossed mane, a star on its forehead and a fluffy tail, bucking playfully. Chestnut, cream and a green scarf-like mane; cute. |
| ashinami | のうまモンスター / 1.8m / 420kg | 群れ全体が足並みをそろえて駆ける。地鳴りのような足音は遠くの町まで届く。 | A powerful wild horse with a long mane that ripples like wind over grass, a white stripe down its face and a braided tail, galloping. Chestnut, cream and a grass-green mane; cool. |

### 2.3 姿の変わる種族（4）

姿が変わっても合計の種族値は同じ。4 種とも戦闘の途中では姿が変わらない（DESIGN §6.11・VISION の「1 戦に 1 回の変身はなし」に合わせる）。

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| yadomochi | ヤドモチ | water | 単 －（もちもので姿が変わる） | 70/95/110/50/70/65 | 460 | ★すみかえ（隠れ ふんばり） | defensive / normal,ground | － | 海辺の開拓村の浜・河口の町の岸（いつでも） | uncommon | XS | － | 120/165/medium_fast |
| hitsujigumo | ヒツジグモ | normal/flying | 単 －（フィールドの天気で姿が変わる） | 80/50/80/85/85/90 | 470 | ★くもがわり（隠れ ぶあついけがわ） | special / water,fire,ice,electric | mukumuku_gumo むくむくぐも | 大草原（いつでも・天気が変わる日に多い）／各地の空 | rare | M | － | 75/175/medium_fast |
| shiomachi | シオマチ | water/fighting | 単 －（潮で姿が変わる） | 80/105/70/50/65/100 | 470 | ★しおどき（隠れ いじのちから） | physical / ground,rock | dorohane_jump どろはねジャンプ | 湿原・三角州の干潟・河口の町の岸（いつでも） | common | S | － | 150/170/medium_fast |
| yoimachi | ヨイマチ | grass/ground | 単 －（時間帯で姿が変わる） | 75/60/95/95/90/65 | 480 | ★よいまち（隠れ みずのみ） | special / fairy,psychic,rock | yoimachi_no_hana よいまちのはな | 砂の海のオアシス（いつでも／夜は花が開く） | uncommon | S | － | 75/175/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| yadomochi | やどかりモンスター / 0.4m / 9kg | 気に入ったものを家にする。家を替えるたびに、性格まで少し変わる。 | A hermit crab with one big and one small claw peeking from a spiral seashell; alternate homes nearby: a clay pot, a rusty helmet, a coral branch, a corked glass bottle. Sand beige, coral orange and sea teal; cute. |
| hitsujigumo | ひつじぐもモンスター / 1.0m / 0.9kg | 空の色を毛にためこむ。最後にあびた天気の姿で、次の天気まで過ごす。 | A fluffy sheep made of a cumulus cloud with curled ram horns and tiny hooves dangling beneath, drifting in the air; its fleece takes on the sky's colours. White and sky blue; cute. |
| shiomachi | むつごろうモンスター / 0.7m / 14kg | 潮が引くのを待って干潟でとっくみあう。勝った方が胸びれを旗のように立てる。 | A muscular mudskipper with bulging eyes on top of its head, strong pectoral fins like arms in a wrestler's stance and a dorsal fin raised like a flag. Mud brown, teal spots and an orange fin; cute. |
| yoimachi | よいまちモンスター / 0.8m / 30kg | 昼はつぼみを固く閉じて砂に耐える。月が昇ると一晩だけの白い花を咲かせる。 | A round barrel cactus with a sleepy face, sand-coloured spines and a closed pale bud on top that blooms into a huge glowing white moonflower at night. Sage green, sand and moon white; cute. |

**姿の一覧：ヤドモチ**

| 姿 | 条件 | タイプ | H/A/B/C/D/S |
|---|---|---|---|
| かいがらのすがた | もちものなし／ほかの道具 | water | 70/95/110/50/70/65 |
| つぼのすがた | ふるいつぼ | water/ground | 70/105/115/45/60/65 |
| かぶとのすがた | さびたかぶと | water/steel | 70/100/120/40/65/65 |
| さんごのすがた | さんごのえだ | water/fairy | 70/70/95/80/80/65 |
| びんのすがた | ながれびん | water/psychic | 70/65/90/95/75/65 |

**姿の一覧：ヒツジグモ**

| 姿 | 条件 | タイプ | H/A/B/C/D/S |
|---|---|---|---|
| あおぞらのすがた | 晴れ・雨・砂・雪・霧 以外 | normal/flying | 80/50/80/85/85/90 |
| ひざかりのすがた | 強い日ざし | fire/flying | 80/50/80/85/85/90 |
| こさめのすがた | 雨 | water/flying | 80/50/80/85/85/90 |
| すなぼこりのすがた | 砂あらし | ground/flying | 80/50/80/85/85/90 |
| ゆきもよいのすがた | 雪 | ice/flying | 80/50/80/85/85/90 |
| あさぎりのすがた | 霧 | fairy/flying | 80/50/80/85/85/90 |

**姿の一覧：シオマチ**

| 姿 | 条件 | タイプ | H/A/B/C/D/S |
|---|---|---|---|
| みちしおのすがた | 満ち潮（湿原の水位が高い時間） | water/fighting | 80/105/70/50/65/100 |
| ひきしおのすがた | 引き潮（湿原の水位が低い時間） | ground/fighting | 80/105/85/50/70/80 |

**姿の一覧：ヨイマチ**

| 姿 | 条件 | タイプ | H/A/B/C/D/S |
|---|---|---|---|
| つぼみのすがた | 朝・昼 | grass/ground | 75/60/95/95/90/65 |
| はなざかりのすがた | 夕方・夜 | grass/fairy | 75/50/80/115/100/60 |

- ヤドモチの持ち物は戦闘中にうばわれない（特性 すみかえ）。持ち物をはずすと かいがらのすがた に戻る。4 つの道具は浜・遺跡・つり・霧の群島で見つかるようにする（§8.7）。
- ヒツジグモはフィールドの天気をためこむ。天気のないエリア（町・洞窟）では最後の姿のまま。種族値はどの姿でも同じで、タイプと むくむくぐも のタイプだけが変わる。
- シオマチは湿原・海辺で、その時間の潮の姿で出る。手持ちでも、潮のあるエリアで戦闘を始めると その潮の姿になる。
- ヨイマチは戦闘を始めた時間帯で姿が決まる。夜の姿は とくこうが高いフェアリー、昼の姿は かたいじめん。

### 2.4 エリアの系統（40）

エリアごとに、その土地の仕掛けや生き物の暮らしに結びつけた系統（§1.4）。試練のタイプの種族を各エリアに 2〜4 系統置く。

#### 2.4.1 湿原・三角州（どくの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| komai | コマイ | poison | 1/2 Lv28 かつ 朝→ブガクヒメ | 50/35/45/65/60/45 | 300 | ★どくのはなびら / わがみち（隠れ まけずぎらい） | special / fairy,grass | － | 湿原・三角州（朝・昼） | common | XS | － | 190/58/medium_fast |
| bugakuhime | ブガクヒメ | poison/fairy | 2/2 － | 75/50/70/105/100/90 | 490 | ★どくのはなびら / わがみち（隠れ まけずぎらい） | special / grass,psychic | bugaku_no_mai ぶがくのまい | 湿原・三角州の奥（朝） | rare | M | － | 45/225/medium_fast |
| zazenbo | ザゼンボ | grass | 1/2 Lv32→ゴコウソウ | 60/45/60/55/60/20 | 300 | ★はつねつ / ゆるがぬこころ（隠れ わがみち） | special / fire | － | 湿原・三角州・雪の森のふち（朝・夕） | common | XS | － | 190/58/medium_slow |
| gokousou | ゴコウソウ | grass/fire | 2/2 － | 95/60/90/100/105/40 | 490 | ★はつねつ / ゆるがぬこころ（隠れ わがみち） | special / ground,psychic | yukidoke_no_homura ゆきどけのほむら | 湿原・三角州の奥・雪の森（朝） | uncommon | M | － | 45/225/medium_slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| komai | とりかぶとモンスター / 0.4m / 3kg | 花の帽子をかぶって朝露の上で舞う。帽子にさわると手がしびれる。 | A small purple flower sprite shaped like a monkshood bloom, the hooded petal worn as a tall dancer's hat, leaf sleeves held out in a pose. Violet and deep green; cute. |
| bugakuhime | ぶがくモンスター / 1.4m / 12kg | 朝霧の中でひとりで舞う。そでから散る花粉は、薬にも毒にもなる。 | A graceful dancer whose body is a tall cluster of violet monkshood blooms, a petal hood like a court musician's crested headdress, flowing leaf sleeves trailing pollen. Violet, indigo and gold trim; elegant. |
| zazenbo | ざぜんモンスター / 0.4m / 6kg | 頭巾のような葉の中で座ったまま動かない。そのまわりだけ雪がとけている。 | A squat plant creature sitting cross-legged inside a hooded maroon spathe like a monk's robe, a knobbly yellow spadix head and faint warm steam rising. Maroon, mustard and moss green; cute. |
| gokousou | ごこうモンスター / 1.5m / 60kg | 体の熱で後光のように光る。冬の旅人はこのそばで夜を越す。 | A large meditating plant wrapped in a glowing maroon spathe hood shaped like a halo, its spadix glowing like a coal, melting snow and mist around it. Maroon, ember orange and moss green; serene. |

ほかの節の種族：シオマチ（§2.3）、サミダレ（§2.5）、ミハテの サンショ・ハンザキ・ヤゴリ・トンボリュウ（§2.6）、ドクミ系（地底と両方）。

#### 2.4.2 大草原（ノーマルの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kazaguru | カザグル | electric | 1/2 Lv30→フウシャ | 45/35/45/60/45/60 | 290 | びりびりはだ / ★まわりだす（隠れ かみなりよせ） | special / flying,normal | － | 大草原の風の道（昼・風の強い日に多い） | common | S | － | 190/56/medium_fast |
| fuusha | フウシャ | electric/steel | 2/2 － | 70/55/75/105/75/100 | 480 | びりびりはだ / ★まわりだす（隠れ かみなりよせ） | special / flying,steel | mawari_denki まわりでんき | 大草原の丘・天のふち高地（昼） | uncommon | L | － | 45/220/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| kazaguru | かざぐるまモンスター / 0.5m / 2kg | 風を受けて頭の羽根を回すと、体に電気がたまる。無風の日はしょんぼりしている。 | A little pinwheel creature with four paper vanes for a head and a stick-like body with tiny feet, sparks crackling as the vanes spin. Red, yellow and white paper colours; cute. |
| fuusha | ふうしゃモンスター / 2.4m / 65kg | 大きな帆車を回して雷雲を呼ぶ。交易都市の粉ひき小屋に住みつくこともある。 | A tall windmill-like creature with a sail-wheel crown that spins and crackles with electricity, an iron-lattice body with gear joints and wing-shaped canvas sails. Weathered white, iron grey, brick red and electric yellow; cool. |

ほかの節の種族：ピーチク系・カヤネ系・ハネコマ系（§2.2）、ヒツジグモ（§2.3）、ケンカダコ（§2.5）、ミハテの イトマキ・アヤトリ（§2.6）。

#### 2.4.3 赤い峡谷（じめんの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| gakeko | ガケコ | fighting | 1/2 Lv30→ゼッペキ | 50/65/50/30/40/60 | 295 | ★がけのぼり / ふんばり（隠れ いしのひたい） | physical / rock,normal | － | 赤い峡谷（昼） | common | S | － | 190/57/medium_fast |
| zeppeki | ゼッペキ | fighting/rock | 2/2 － | 80/115/90/45/70/90 | 490 | ★がけのぼり / ふんばり（隠れ いしのひたい） | physical / ground,ice | － | 赤い峡谷（昼） | uncommon | M | ○ | 45/225/medium_fast |
| akatsuchi | アカツチ | dragon/ground | 1/3 Lv30→ソウガン | 55/70/60/35/40/40 | 300 | すなのいきおい / ざらざらはだ（隠れ ★ちそうのよろい） | physical / rock,fire | － | 赤い峡谷の奥（いつでも・まれ） | rare | S | － | 45/60/slow |
| sougan | ソウガン | dragon/ground | 2/3 Lv55→チソウリュウ | 70/100/90/45/60/55 | 420 | すなのいきおい / ざらざらはだ（隠れ ★ちそうのよろい） | physical / rock,fire | － | 赤い峡谷の奥・砂の海の岩山（まれ） | rare | M | － | 45/144/slow |
| chisouryuu | チソウリュウ | dragon/ground | 3/3 － | 100/135/120/70/90/85 | 600 | すなのいきおい / ざらざらはだ（隠れ ★ちそうのよろい） | physical / rock,fire,steel | dansou_zure だんそうずれ | （進化のみ） | rare | XL | ○ | 45/270/slow |
| taniwatari | タニワタリ | flying/dark | 単 － | 90/105/80/60/75/110 | 520 | ★のぼりかぜ / たかのめ（隠れ いしのひたい） | physical / rock,dark | － | 赤い峡谷の上空（昼・晴れの日） | rare | L（既定 M。翼を広げる） | － | 45/185/slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| gakeko | がけやぎモンスター / 0.6m / 22kg | ほんのわずかな出っぱりにも立てる。落ちそうで落ちない姿に旅人はひやひやする。 | A sure-footed kid goat with stubby curled horns and split hooves gripping a ledge, a rusty red coat and a determined face. Rust red, sand and charcoal; cute. |
| zeppeki | ぜっぺきモンスター / 1.5m / 110kg | 地層のような角で岩壁を割り、足場を作りながら登る。崖の道はこの足場から生まれた。 | A muscular ibex with huge ridged horns curving back like canyon strata, rocky shoulder plates and hooves that grip sheer walls. Rust red, layered tan and stone grey; cool. |
| akatsuchi | あかつちモンスター / 0.6m / 24kg | 赤土をこねて背中にぬりつける。重ねた土のしまは、生きてきた年の数。 | A small stocky dragon pup of red clay with layered stripes on its back like canyon strata, stubby digging claws and a blunt horn. Rust red, ochre and cream bands; cute. |
| sougan | そうがんモンスター / 1.4m / 160kg | 岩壁に体をこすりつけて新しい層を作る。古い層ははがれ落ち、化石が見つかる。 | A heavy-set dragon with thick layered rock plates of red and ochre, a shovel-like snout horn and powerful digging forelimbs. Rust red, ochre and grey; cool. |
| chisouryuu | ちそうモンスター / 4.5m / 900kg | 体のしまの一本一本が大地の年代記。暴れると峡谷の形が変わってしまう。 | A colossal dragon whose body is banded like a canyon wall in red, ochre and cream strata, fossil-like ridges along its back and massive claws splitting the ground. Rust red, ochre and cream; majestic. |
| taniwatari | たにわたりモンスター / 1.4m / 15kg | 峡谷の上昇気流に乗って一日中ほとんど羽ばたかない。影が通ると小さな者は岩陰へ隠れる。 | A huge condor with a bare red-orange head, a ruff of white feathers, broad canyon-coloured wings with layered patterns and strong talons. Rust, charcoal and a white ruff; majestic. |

ほかの節の種族：サキガケ（§2.2）、ミハテの カゼブクロ（§2.6）、メイセキ（§2.5、分岐は地底で）。

#### 2.4.4 砂の海（はがねの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sunaoyogi | スナオヨギ | ground | 1/2 Lv32→カナトカゲ | 45/55/50/40/40/70 | 300 | すなはしり / ぬけがわり（隠れ すなのいきおい） | physical / steel,rock | － | 砂の海（昼／砂あらしの日に多い） | common | S | － | 190/58/medium_fast |
| kanatokage | カナトカゲ | ground/steel | 2/2 － | 75/100/100/55/70/85 | 485 | すなはしり / ぬけがわり（隠れ すなのいきおい） | physical / rock,dark | satetsu_arashi さてつあらし | 砂の海（いつでも／砂あらし） | uncommon | M | － | 45/220/medium_fast |
| kobuko | コブコ | ground | 1/2 Lv34→シンキロウ | 65/50/55/45/55/30 | 300 | ぶあついけがわ / ★たくわえこぶ（隠れ わがみち） | mixed / normal,ghost | － | 砂の海・高原の交易都市の外れ（昼） | common | S | － | 190/58/medium_slow |
| shinkirou | シンキロウ | ground/ghost | 2/2 － | 100/80/85/90/90/45 | 490 | ぶあついけがわ / ★たくわえこぶ（隠れ わがみち） | mixed / normal,psychic,fire | － | 砂の海（夕方・夜） | uncommon | L | ○ | 45/225/medium_slow |
| mihariko | ミハリコ | normal | 1/2 Lv30→カゲハカリ | 45/50/45/40/50/70 | 300 | たかのめ / ★ひどけい（隠れ めざめじょうず） | physical / steel,ground | － | 砂の海・高原の交易都市の外れ（朝・昼） | common | XS | － | 190/58/medium_fast |
| kagehakari | カゲハカリ | steel/normal | 2/2 － | 75/100/95/50/80/85 | 485 | たかのめ / ★ひどけい（隠れ めざめじょうず） | physical / ground,fighting | hikage_no_hari ひかげのはり | 砂の海（朝・昼） | uncommon | M | － | 45/220/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| sunaoyogi | すなおよぎモンスター / 0.5m / 4kg | 砂の中を魚のように泳ぐ。砂丘の表面にできる波のもようはこの通り道。 | A sleek little sandfish skink with a wedge-shaped snout, tiny tucked legs and glossy scales striped like dunes, half-buried in sand. Sand gold and tan stripes; cute. |
| kanatokage | さてつモンスター / 1.6m / 140kg | 砂鉄を集めてうろこにする。砂あらしの中では体が磁石のように鳴る。 | A long armoured lizard with iron-sand scales that shimmer like magnetic filings, a chisel snout and a tail fin for swimming through dunes. Dark iron grey and sand gold; cool. |
| kobuko | こらくだモンスター / 0.9m / 60kg | こぶに水と、なぜか遠い町の景色をためている。のぞきこむと知らない市場が見える。 | A baby camel with one floppy hump, long eyelashes, knobby knees and a little woven saddle blanket. Sand beige and terracotta; cute. |
| shinkirou | しんきろうモンスター / 2.2m / 480kg | こぶの中のまぼろしの町へ旅人を誘う。乗りこなせば砂の海を迷わず渡れる。 | A tall double-humped camel with translucent humps holding shimmering mirage images of distant towns, ghostly lanterns hanging from its harness. Sand beige, terracotta and pale violet mirage; mysterious. |
| mihariko | みはりモンスター / 0.4m / 1kg | 砂丘の上でまっすぐ立って見張りをする。影の長さで時間を知っている。 | A small meerkat standing bolt upright and alert with a little brass sundial plate on its belly and a thin tail used as a prop. Sand tan, brass and dark eye patches; cute. |
| kagehakari | ひどけいモンスター / 1.3m / 70kg | 胸の日時計で時を刻み、群れの交代を決める。昔の測図隊は時計がわりに連れ歩いた。 | A tall meerkat sentinel in brass armour with a sundial disc on its chest and a gnomon-like crest casting a sharp shadow, holding a measuring staff. Brass, sand tan and dark brown; cool. |

ほかの節の種族：ヨイマチ（§2.3）、スナグモ（§2.5）、ミハテの カマクラン（§2.6）。

#### 2.4.5 雪の森（こおりの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| yukimame | ユキマメ | ice | 1/2 Lv26→ユキエナガ | 40/40/40/55/55/60 | 290 | こおりのはだ / たかのめ（隠れ ゆきはしり） | special / flying,normal | － | 雪の森（朝・昼） | common | XS | － | 190/56/medium_fast |
| yukienaga | ユキエナガ | ice/fairy | 2/2 － | 65/55/60/95/80/120 | 475 | こおりのはだ / たかのめ（隠れ ゆきはしり） | special / flying,normal | － | 雪の森（朝・昼） | uncommon | XS | － | 45/220/medium_fast |
| soriko | ソリコ | ice | 1/2 Lv30→ユキワタリ | 55/60/45/35/45/60 | 300 | ゆきはしり / にげじょうず（隠れ ぶあついけがわ） | physical / normal,fighting | － | 雪の森・雪の森の村（いつでも） | common | S | － | 190/58/medium_fast |
| yukiwatari | ユキワタリ | ice/fighting | 2/2 － | 85/105/75/50/65/105 | 485 | ゆきはしり / にげじょうず（隠れ ぶあついけがわ） | physical / fighting,dark,ground | － | 雪の森（いつでも） | uncommon | M | ○ | 45/225/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| yukimame | ゆきまめモンスター / 0.1m / 0.1kg | 雪玉と見分けがつかない。枝に並んで止まり、おしくらまんじゅうで寒さをしのぐ。 | A tiny round snow-white bird like a fluffy rice cake with black bead eyes, a minuscule beak and a short tail. White, pale grey and black accents; cute. |
| yukienaga | えながモンスター / 0.3m / 0.2kg | 長い尾をなびかせて飛ぶと、あとに細かい雪が舞う。見ると幸運が来るといわれる。 | A fluffy white long-tailed tit with an extra-long tail like a ribbon of falling snow and tiny frost crystals on its wings, perched on a branch. White, frost blue and black; cute. |
| soriko | そりいぬモンスター / 0.5m / 10kg | 小さなそりを引くのが大好き。荷が重いほどうれしそうにしっぽを振る。 | A fluffy husky pup with a harness, a frosty blue-white coat, a curled tail and mismatched eyes and a tiny sled harness strap (drawn without the sled, so the sprite stays readable). White, slate grey and ice blue; cute. |
| yukiwatari | ゆきわたりモンスター / 1.4m / 75kg | 深い雪でも沈まない広い足を持つ。吹雪の夜、はぐれた人を村まで引いて帰る。 | A strong sled dog with a thick mane of frost-tipped fur, harness bells, broad snowshoe paws and a plume tail streaming snow. White, slate grey and a red harness; cool. |

ほかの節の種族：キョッコウ（§2.5）、ミハテの コロリン・ネブクロ・マツリュウ・ボンボリ・ヨミアカリ（§2.6）、ゴコウソウ。

#### 2.4.6 地底の洞窟都市（エスパーの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| itoboshi | イトボシ | bug/psychic | 1/2 Lv30→チカボシ | 45/30/40/65/55/55 | 290 | ★ほしあかり / まもりのこな（隠れ みぬくめ） | special / fairy | － | 地底の洞窟都市（いつでも／暗い所ほど多い） | common | XS | － | 190/56/medium_fast |
| chikaboshi | チカボシ | psychic/bug | 2/2 － | 70/45/70/110/95/95 | 485 | ★ほしあかり / まもりのこな（隠れ みぬくめ） | special / fairy,electric | hoshizora_no_ito ほしぞらのいと | 地底の洞窟都市の大空洞（いつでも） | uncommon | M | － | 45/220/medium_fast |
| dokumi | ドクミ | poison/flying | 1/2 Lv28→ドクミドリ | 40/40/40/55/45/65 | 285 | ★どくみ / たかのめ（隠れ みみせん） | special / normal | － | 地底の洞窟都市の坑道・湿原・三角州（いつでも） | common | XS | － | 190/56/medium_fast |
| dokumidori | ドクミドリ | poison/flying | 2/2 － | 70/60/70/100/80/100 | 480 | ★どくみ / たかのめ（隠れ みみせん） | special / normal,psychic | dokumi_no_saezuri どくみのさえずり | 地底の洞窟都市・湿原・三角州の奥（いつでも） | uncommon | S | － | 45/220/medium_fast |
| pirihige | ピリヒゲ | electric | 1/2 Lv30→ヒゲアカリ | 60/50/45/55/45/35 | 290 | びりびりはだ / ★ほしあかり（隠れ でんきぐい） | mixed / water | － | 地底の洞窟都市の地底湖（いつでも／つり） | common | S | － | 190/56/medium_fast |
| higeakari | ヒゲアカリ | electric/dark | 2/2 － | 100/95/70/90/70/60 | 485 | びりびりはだ / ★ほしあかり（隠れ でんきぐい） | mixed / water,ground | － | 地底の洞窟都市の地底湖（いつでも） | uncommon | L | － | 45/220/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| itoboshi | つちぼしモンスター / 0.3m / 0.5kg | 光るしずくをつけた糸を天井からたらす。洞窟都市の人はそれを「下の星」と呼ぶ。 | A small glowworm larva hanging from silk threads dotted with glowing droplets like tiny stars, with a soft translucent body. Teal glow, dark blue and silver; cute. |
| chikaboshi | ちかぼしモンスター / 1.2m / 8kg | 洞窟の天井いっぱいに光る糸をはり、地の底にもうひとつの星空を作る。 | A glowing moth-like creature that weaves curtains of luminous silk threads into a starry sky on cave ceilings, with wings patterned like constellations. Teal glow, midnight blue and silver; mysterious. |
| dokumi | かなりあモンスター / 0.2m / 0.3kg | 悪い空気をかぐと冠羽の色が変わる。洞窟都市の坑夫は必ず一羽連れて入る。 | A tiny yellow canary with a miner's-lamp feather on its head, a round body and a gas-sensing crest that changes colour. Canary yellow, soot black and lamp orange; cute. |
| dokumidori | どくみモンスター / 0.5m / 1.5kg | 毒に近づくほど羽が緑に変わり、警告の歌を歌う。その歌で何人もの坑夫が救われた。 | A sleek songbird whose yellow plumage shifts to green near poison, a lantern-like crest glowing and a mining-helmet pattern on its head. Canary yellow, toxic green and soot black; cool. |
| pirihige | どうくつなまずモンスター / 0.5m / 8kg | ひげの先で小さな電気を光らせ、まっ暗な地底湖でえさを探す。 | A small blind cave catfish with long whiskers that glow and spark at the tips, a pale bluish body and tiny eyes. Pale slate blue and electric yellow whisker tips; cute. |
| higeakari | ひげあかりモンスター / 1.8m / 95kg | ひげの灯りで地底湖の水路を照らす。洞窟都市の舟人はこの灯りを目印に進む。 | A large dark catfish with a wide grin and four long glowing whiskers crackling with electricity that light up underground lakes, its body patterned like cave stone. Slate black, electric yellow and teal; cool. |

ほかの節の種族：メイセキ（§2.5）、ミハテの モワタケ・ドクガサ（§2.6）。

#### 2.4.7 霧の群島（フェアリーの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hanegai | ハネガイ | water | 1/2 Lv30 かつ 霧の中→ミナワ | 50/30/45/60/60/45 | 290 | みずのころも / ★きりおよぎ（隠れ もとどおり） | special / ice,psychic | － | 霧の群島の入り江（いつでも／霧の日に多い）・寒い海 | common | XS | － | 190/56/fast |
| minawa | ミナワ | fairy/water | 2/2 － | 80/45/70/105/105/80 | 485 | みずのころも / ★きりおよぎ（隠れ もとどおり） | special / ice,psychic | kiri_no_shizuku きりのしずく | 霧の群島（霧の日） | uncommon | S | － | 45/220/fast |
| moyamushi | モヤムシ | bug | 1/2 Lv26→キリガ | 50/40/50/50/55/45 | 290 | まもりのこな / あついころも（隠れ もやよび） | special / fairy | － | 霧の群島の森（朝・夜） | common | XS | － | 190/56/medium_fast |
| kiriga | キリガ | bug/fairy | 2/2 － | 70/50/65/100/90/100 | 475 | まもりのこな / あついころも（隠れ もやよび） | special / psychic,flying | moya_no_rinpun もやのりんぷん | 霧の群島（夜・霧の日） | uncommon | M | － | 45/220/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hanegai | はねがいモンスター / 0.2m / 0.2kg | 透きとおった体に小さな赤い心臓が見える。二枚の羽で霧の海をただよう。 | A tiny translucent sea angel with two wing-like flaps, a glowing orange heart inside its clear body and a little hood. Clear blue, orange and white; cute. |
| minawa | みなわモンスター / 0.9m / 3kg | 霧の中を泳ぐように飛ぶ。通ったあとには小さな泡が光って、しばらく消えない。 | An elegant sea angel with large translucent wing-fins trailing mist, a glowing heart-shaped core and a crown of bubbles, gliding through fog. Pearl white, pale blue and coral pink; ethereal. |
| moyamushi | もやむしモンスター / 0.4m / 1kg | ふわふわの毛から朝もやのような湯気が出る。触るとしっとりぬれる。 | A fuzzy grey caterpillar covered in soft wispy hairs like morning mist, with little stubby legs and dewdrop eyes. Mist grey and pale lilac; cute. |
| kiriga | きりがモンスター / 1.1m / 6kg | 羽ばたくたびに光るりんぷんの霧をまく。この霧に包まれた島は地図から消えるという。 | A large pale moth with wide powdery wings that shed glittering fog, feathery antennae and a fluffy collar. Mist grey, lilac and pearly white; mysterious. |

ほかの節の種族：イチマツ（§2.5）、ヒトヨジマ（§2.8）。

#### 2.4.8 天のふち高地（かくとうの試練）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| takaneko | タカネコ | fighting | 1/2 Lv32→ミネオロシ | 50/70/40/35/40/65 | 300 | ゆるがぬこころ / しなやか（隠れ てだれ） | physical / ice,dark | － | 天のふち高地の岩場（朝・夕） | uncommon | S | － | 120/58/medium_slow |
| mineoroshi | ミネオロシ | fighting | 2/2 － | 75/120/70/55/65/115 | 500 | ゆるがぬこころ / しなやか（隠れ てだれ） | physical / ice,dark,rock | takane_otoshi たかねおとし | 天のふち高地（朝・夕） | rare | M | － | 45/225/medium_slow |
| fuwaishi | フワイシ | rock/fairy | 1/2 Lv36→ハクウンセキ | 50/45/70/55/60/20 | 300 | うかぶからだ / ふんばり（隠れ もとどおり） | defensive / psychic,grass | － | 天のふち高地の浮き岩（いつでも） | common | XS | － | 190/58/slow |
| hakuunseki | ハクウンセキ | rock/fairy | 2/2 － | 80/65/120/80/105/30 | 480 | うかぶからだ / ふんばり（隠れ もとどおり） | defensive / psychic,grass,ground | － | 天のふち高地（いつでも） | uncommon | XL | － | 45/220/slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| takaneko | たかねこモンスター / 0.6m / 18kg | 太いしっぽを抱いて岩陰で眠る。小さくても崖から崖へ跳ぶ脚力はおとなに負けない。 | A fluffy snow leopard cub with a very thick tail, grey rosettes, oversized paws and a fierce little scowl. Smoky grey, white and black rosettes; cute. |
| mineoroshi | ゆきひょうモンスター / 1.5m / 60kg | 峰から吹き下ろす風のように一気に襲いかかる。足あとを残さないので、見た人は少ない。 | A powerful snow leopard with a long plume tail like mountain wind, rosettes forming swirl patterns and wrapped forearms like a martial artist. Smoky grey, white and indigo wraps; cool. |
| fuwaishi | うきいしモンスター / 0.3m / 15kg | 小さな雲を座布団にして浮かぶ石。風が止むと、そのまま眠ってしまう。 | A small floating round stone with a moss tuft on top, two dot eyes and a little cloud underneath it. Pale grey, moss green and white; cute. |
| hakuunseki | うきしまモンスター / 3.2m / 2800kg | 背中に小さな森と滝をのせて浮かぶ。高地の浮き岩の多くは、この一族のぬけがら。 | A large levitating rock island with tiny trees and a waterfall pouring into clouds below, a serene face in the cliff, flanked by orbiting pebbles. White stone, moss green and sky blue; majestic. |

ほかの節の種族：ソラウタイ（§2.2）、ミハテの オニッコ・カナボウ（§2.6）、アマノセキ（§2.8）。

#### 2.4.9 消された島（敵の本拠地）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hakeko | ハケコ | normal/ghost | 1/2 Lv32→ヌリツブシ | 50/50/50/55/50/45 | 300 | ★はくし / ねむらず（隠れ いたずらずき） | special / dark | － | 消された島（いつでも）・各地の「消された場所」 | rare | S | － | 120/58/medium_fast |
| nuritsubushi | ヌリツブシ | normal/ghost | 2/2 － | 80/70/80/105/80/75 | 490 | ★はくし / ねむらず（隠れ いたずらずき） | special / dark,psychic | chizukeshi ちずけし | 消された島（いつでも） | rare | L | － | 45/225/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hakeko | はけモンスター / 0.5m / 2kg | さわった物の色をぬき取ってしまう。消された場所の白い地面から生まれるという。 | A small ghostly paintbrush creature with white bristles for hair, dripping blank white paint that erases what it touches, and hollow eyes. White, pale grey and a black outline; eerie. |
| nuritsubushi | ぬりつぶしモンスター / 1.9m / 30kg | 通ったあとの景色を白くぬりつぶす。地図の空白は、こいつの足あとかもしれない。 | A tall figure made of layered white paint and torn map paper with a broad brush for a tail, leaving blank white patches where it passes. Bone white, ink black and faded sepia map; eerie. |

敵の組織が連れている種族。消された場所（地図の空白）にも出る。

#### 2.4.10 海と川（島と島の間）

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| tobiko | トビコ | water | 1/2 Lv26→ナミトビ | 40/45/40/45/40/70 | 280 | あまおよぎ / たかのめ（隠れ にげじょうず） | physical / flying | － | 海辺の開拓村の沖・島と島の間の海（つり・波乗り） | common | XS | － | 255/52/medium_fast |
| namitobi | ナミトビ | water/flying | 2/2 － | 70/95/65/60/60/120 | 470 | あまおよぎ / たかのめ（隠れ にげじょうず） | physical / flying,ice | － | 島と島の間の海・霧の群島の沖（昼） | uncommon | M | － | 45/220/medium_fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| tobiko | とびうおモンスター / 0.3m / 0.6kg | 波の上をはねて船を追いかける。群れで跳ぶと海面に銀色の橋ができる。 | A tiny flying fish with oversized wing-like pectoral fins, a silver body and bright orange roe-bead eyes, leaping from a wave. Silver blue and orange; cute. |
| namitobi | なみとびモンスター / 1.1m / 12kg | 広げた胸びれで波から波へ何百メートルも滑空する。測図船の先導役。 | A sleek flying fish with huge glider fins spread like wings, a streamlined blue-silver body and a forked tail, skimming over waves. Silver, deep blue and orange; cool. |

ほかの節の種族：キタボシ（水上の乗り姿）、ナミトビ。

### 2.5 既存の系統の新しい進化（9）

体験版の系統に足す進化。元の種族の色・モチーフを引き継ぐ。特性も元の種族のものを基本にし、系統の性格に合わせて 1 つだけ入れかえたものがある（ダイキョウ・オリフネ・イチマツ）。分岐の場合、もう一方の進化先と同じ合計の種族値にする。

| id | 進化前（体験版の id） | 体験版のもう一方の進化 |
|---|---|---|
| kenkadako | yakkodako ヤッコダコ | （なし：体験版では進化しない） |
| daikyou | kujiko クジコ | daikichi（{"item": "shiny_stone"}） |
| kyokkou | mizoreko ミゾレコ | furappe（{"item": "ice_stone"}） |
| meiseki | kiraseki キラセキ | raiseki（{"level": 38}） |
| orifune | oriko オリコ | senbazuru（{"friendship": 220}） |
| samidare | numapyon ヌマピョン | sumougaeru（{"level": 24}） |
| sunagumo | mokumoku モクモク | raiun（{"level": 36}） |
| kagiwake | horewan ホレワン | hanasakainu（{"friendship": 220}） |
| ichimatsu | kokeshin コケシン | （なし：体験版では進化しない） |

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kenkadako | ケンカダコ | flying/fighting | 2/2 ヤッコダコ を 大草原の「風の道」でレベルアップ | 80/115/80/60/75/115 | 525 | ゆるがぬこころ / しなやか（隠れ そらのいき） | physical / rock,dark | takoito_giri たこいとぎり | （進化のみ） | rare | L | － | 45/230/medium_fast |
| daikyou | ダイキョウ | psychic/dark | 2/2 クジコ に たそがれいし | 75/55/70/110/95/80 | 485 | ついているひ / いたずらずき（隠れ ★ふきつ） | special / ghost,normal | fukitsu_na_omikuji ふきつなおみくじ | （進化のみ） | rare | S | － | 45/225/fast |
| kyokkou | キョッコウ | ice/electric | 2/2 ミゾレコ を 雪の森で 夜にレベルアップ | 75/55/70/110/95/80 | 485 | こおりのはだ / わがみち（隠れ ★きょっこう） | special / water,psychic | kyokkou_no_maku きょっこうのまく | （進化のみ） | rare | M | － | 45/225/fast |
| meiseki | メイセキ | rock/psychic | 3/3 キラセキ を 地底の洞窟都市で Lv38以上でレベルアップ | 80/70/110/110/100/30 | 500 | ふんばり / いしのひたい（隠れ すなのいきおい） | mixed / ground,fairy | suishou_no_me すいしょうのめ | （進化のみ） | rare | M | － | 45/230/medium_slow |
| orifune | オリフネ | fairy/water | 2/2 オリコ に しずくいし | 75/60/75/100/95/80 | 485 | もとどおり / たかのめ（隠れ あまおよぎ） | special / flying,ice | － | （進化のみ） | rare | S | － | 45/225/fast |
| samidare | サミダレ | water/poison | 2/2 ヌマピョン を 雨の中で Lv24以上でレベルアップ | 80/85/70/95/70/80 | 480 | あまおよぎ / みずのみ（隠れ あめあがり） | mixed / ground,dark | － | 湿原・三角州（雨の日・まれ） | rare | S | － | 45/220/medium_slow |
| sunagumo | スナグモ | electric/ground | 2/2 モクモク を 砂あらしの中で Lv36以上でレベルアップ | 75/60/85/110/80/80 | 490 | びりびりはだ / うかぶからだ（隠れ すなよび） | special / rock,water | suna_kaminari すなかみなり | （進化のみ） | rare | M | － | 45/225/medium_fast |
| kagiwake | カギワケ | ground/psychic | 2/2 ホレワン に さぐりのふりこ を持たせてレベルアップ | 80/95/75/70/85/80 | 485 | おとしものさがし / にげじょうず（隠れ すなはしり） | mixed / normal,fairy | saguri_no_furiko さぐりのふりこ | （進化のみ） | rare | S | － | 45/225/medium_fast |
| ichimatsu | イチマツ | ghost/fairy | 2/2 コケシン を なつき度220以上で 霧の群島でレベルアップ | 75/65/90/105/100/95 | 530 | わがみち / もとどおり（隠れ おもくるしさ） | special / psychic,fire | － | （進化のみ） | rare | M | － | 45/230/fast |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| kenkadako | けんかだこモンスター / 1.8m / 6kg | 糸にガラスの粉をまとい、空中で相手の糸を切り合う。負け知らずの凧は風の道の主。 | A big fighting kite creature with a fierce painted warrior face on its square body, glass-coated cutting string trailing like a whip, and paper tails. Indigo, vermilion and cream paper; cool. |
| daikyou | だいきょうモンスター / 0.9m / 4kg | 引いた者の悪運をすべて吸いとって黒くなったおみくじ。そばにいると不思議と災難を逃れる。 | A brooding fortune-slip spirit with a black paper body folded like an ill-omen fortune, tied to a dead branch, a single red seal-eye and drifting ink streamers. Black, crimson and aged paper; eerie. |
| kyokkou | きょっこうモンスター / 1.0m / 22kg | オーロラの夜に生まれる。頭からたれるシロップは、ゆらめく光の幕になった。 | A shaved-ice spirit whose syrup has become a shimmering aurora curtain flowing from its crown, a crystalline cup body crackling with sparks. Ice white, aurora green and violet; ethereal. |
| meiseki | めいせきモンスター / 1.3m / 190kg | 割れた背中から紫の結晶がのぞく。額の結晶には、見る者の考えが映るという。 | A crystal geode creature with a cracked-open back revealing glowing amethyst points, a calm third-eye crystal on its brow and stubby stone legs. Stone grey, amethyst violet and a soft glow; mysterious. |
| orifune | おりふねモンスター / 0.8m / 1kg | 川に流した願いの紙舟が姿を変えた。中の灯りが消えないかぎり、どこまでも流れていく。 | A folded paper boat creature with a crane-head prow, a little paper sail and wave-pattern folds, floating calmly with a lantern light inside. Cream paper, indigo wave pattern and a red seal; cute. |
| samidare | どくあめモンスター / 0.8m / 9kg | 長雨の季節だけあざやかな色になる。皮ふの毒は雨に溶けて沼をきれいにする。 | A slender rain frog with vivid warning colours, blue legs, yellow stripes and raindrop-shaped poison glands, holding a leaf umbrella. Electric blue, yellow and black; cool. |
| sunagumo | すなぐもモンスター / 1.5m / 0.3kg | 砂あらしを吸いこんだ雲。中で砂つぶがこすれ合い、赤い稲妻が走る。 | A swirling dust-cloud creature of red sand with lightning crackling inside, two glowing eyes and sand streaming like a tail. Rust red, ochre and electric yellow; cool. |
| kagiwake | さぐりモンスター / 0.9m / 26kg | 長い耳をぴんと立てると、地下の水や埋もれた道を当てる。測図院では一番の働き者。 | A clever dog with long ears like dowsing rods, a pendulum charm swinging from its collar and earth-brown fur with map-like markings. Earth brown, cream and brass; cool. |
| ichimatsu | いれこモンスター / 1.0m / 8kg | 体の中に小さな自分が何体も入っている。一体ずつ外に出て、家族の夢の番をする。 | A set of nesting wooden dolls stacked into one figure, painted checkered kimono, the smaller dolls peeking out and floating around it. Lacquer red, black-and-white checks and pale wood; eerie-cute. |

### 2.6 地方の姿（ミハテのすがた、17）

ソラツギの種族がミハテの土地に合わせて変わった姿。名前は元と同じで、図鑑では「ミハテのすがた」。合計の種族値は元と同じで、配分・タイプ・特性・技の範囲・進化の方法が変わる。

| id（地方の姿） | 元 id | 名前 | タイプ（元） | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sansho_mihate | sansho | サンショ | **poison/water**（元 water） | 1/2 Lv30→ハンザキ（ミハテ） | 60/45/55/50/45/30 | 285 | ★あかはら / あめあがり（隠れ よみがえるからだ） | special / ground | － | 湿原・三角州（雨・夜） | common | S（元と同じ） | 190/56/medium_fast |
| hanzaki_mihate | hanzaki | ハンザキ | **poison/water**（元 water/ground） | 2/2 － | 95/80/85/85/80/60 | 485 | ★あかはら / あめあがり（隠れ よみがえるからだ） | special / ground,dark | － | 湿原・三角州の深み（雨・夜） | rare | M（元と同じ） | 45/225/medium_fast |
| yagori_mihate | yagori | ヤゴリ | **bug/poison**（元 bug） | 1/2 Lv30→トンボリュウ（ミハテ） | 50/60/50/40/45/35 | 280 | あまおよぎ / どくのうぶげ（隠れ ★どくぬま） | physical / water | － | 湿原・三角州（いつでも／つり） | common | XS（元と同じ） | 190/55/medium_slow |
| tonboryu_mihate | tonboryu | トンボリュウ | **poison/dragon**（元 bug/dragon） | 2/2 － | 75/95/70/90/70/90 | 490 | あまおよぎ / どくのうぶげ（隠れ ★どくぬま） | mixed / bug,water | － | 湿原・三角州（昼） | rare | L（元と同じ） | 45/225/medium_slow |
| itomaki_mihate | itomaki | イトマキ | **bug/flying**（元 bug） | 1/2 Lv24→アヤトリ（ミハテ） | 45/50/45/45/40/60 | 285 | むれのちから / たかのめ（隠れ てだれ） | physical / normal | － | 大草原（朝・風の日） | common | XS（元と同じ） | 200/54/medium_fast |
| ayatori_mihate | ayatori | アヤトリ | **bug/flying**（元 bug/dark） | 2/2 － | 65/90/65/85/65/105 | 475 | むれのちから / たかのめ（隠れ てだれ） | mixed / normal,fighting | fuwari_ito ふわりいと | 大草原・天のふち高地（風の日） | uncommon | M（元と同じ） | 45/220/medium_fast |
| kazebukuro_mihate | kazebukuro | カゼブクロ | **ground/flying**（元 flying） | 単 － | 85/100/75/75/60/100 | 495 | ★すなつむじ / わがみち（隠れ すなのいきおい） | physical / rock,dark | － | 赤い峡谷・砂の海（昼・砂あらし） | uncommon | M（元と同じ） | 60/185/medium_fast |
| kamakuran_mihate | kamakuran | カマクラン | **ground/fire**（元 ice/fire） | 単 － | 90/85/105/75/70/45 | 470 | ★ひなたかべ / ぶあついけがわ（隠れ ひくらい） | defensive / rock,normal | － | 砂の海（昼・晴れ） | uncommon | M（元と同じ） | 75/175/medium_fast |
| kororin_mihate | kororin | コロリン | **normal/ice**（元 normal） | 1/2 Lv20→ネブクロ（ミハテ） | 60/48/48/35/45/49 | 285 | ★とうみん / にげじょうず（隠れ ぶあついけがわ） | physical / ice,normal | － | 雪の森（いつでも／冬眠中が多い） | common | XS（元と同じ） | 255/52/medium_fast |
| nebukuro_mihate | nebukuro | ネブクロ | **normal/ice**（元 normal） | 2/2 － | 110/80/85/55/75/50 | 455 | ★とうみん / にげじょうず（隠れ ぶあついけがわ） | physical / ice,fighting | fuyugomori ふゆごもり | 雪の森（いつでも） | uncommon | S（元と同じ） | 45/220/medium_fast |
| matsuryu_mihate | matsuryu | マツリュウ | **ice/dragon**（元 grass/dragon） | 単 － | 90/110/90/90/75/45 | 500 | あついころも / ふんばり（隠れ ゆきはしり） | physical / grass,ground | yuki_oroshi ゆきおろし | 雪の森の奥（いつでも） | rare | M（元と同じ） | 45/190/slow |
| mowatake_mihate | mowatake | モワタケ | **poison/psychic**（元 grass/poison） | 1/2 Lv24→ドクガサ（ミハテ） | 55/40/55/65/55/10 | 280 | ★まどいのほうし / どくのうぶげ（隠れ よみがえるからだ） | special / grass | － | 地底の洞窟都市（いつでも） | common | XS（元と同じ） | 200/55/medium_fast |
| dokugasa_mihate | dokugasa | ドクガサ | **poison/psychic**（元 grass/poison） | 2/2 － | 80/60/80/110/95/45 | 470 | ★まどいのほうし / どくのうぶげ（隠れ よみがえるからだ） | special / grass,dark | － | 地底の洞窟都市（いつでも） | uncommon | M（元と同じ） | 45/220/medium_fast |
| bonbori_mihate | bonbori | ボンボリ | **ghost/ice**（元 ghost/fire） | 1/2 しもばしらいし→ヨミアカリ（ミハテ） | 45/30/45/70/55/45 | 290 | ★ゆきどうろう / ねむらず（隠れ こおりのはだ） | special / fairy,psychic | － | 雪の森（夜） | common | XS（元と同じ） | 190/56/medium_slow |
| yomiakari_mihate | yomiakari | ヨミアカリ | **ghost/ice**（元 ghost/fire） | 2/2 － | 75/50/80/110/95/75 | 485 | ★ゆきどうろう / ねむらず（隠れ こおりのはだ） | special / fairy,psychic | yuki_akari ゆきあかり | 雪の森（夜・オーロラの夜） | rare | M（元と同じ） | 45/225/medium_slow |
| onikko_mihate | onikko | オニッコ | **fighting/psychic**（元 fighting） | 1/2 Lv36→カナボウ（ミハテ） | 60/60/50/50/45/35 | 300 | すごみ / いじのちから（隠れ ★ぎょうじゃ） | mixed / rock | － | 天のふち高地（朝） | uncommon | S（元と同じ） | 120/58/medium_slow |
| kanabou_mihate | kanabou | カナボウ | **fighting/psychic**（元 fighting/dark） | 2/2 － | 95/115/85/75/70/50 | 490 | すごみ / いじのちから（隠れ ★ぎょうじゃ） | mixed / rock,ice | takiutare たきうたれ | 天のふち高地の滝（朝） | rare | L（元と同じ） | 45/225/medium_slow |

| id | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|
| sansho_mihate | お腹が燃えるように赤い。湿原の毒の水でも平気で暮らす。 | A small newt-like salamander with a jet-black back and a flaming red-orange belly, frilly gills and bright yellow eyes. Black, red-orange and yellow; cute. |
| hanzaki_mihate | 湿原の主。赤いお腹を見せると、どんな者も道をゆずる。 | A huge flat salamander with a black warty back, a vivid red underside shown as a warning, and a wide frowning mouth. Black, red-orange and mossy green; cool. |
| yagori_mihate | 湿原の毒の泥にもぐって育つ。あごの先に毒がある。 | A dragonfly nymph with a purple-banded body, an extendable hooked lower jaw dripping toxin and stubby wing buds. Murky purple, olive and yellow; cute. |
| tonboryu_mihate | 毒の霧を羽で起こして飛ぶ。どくのしるべ守の切り札とも言われる。 | A dragon-like dragonfly with four violet wings veined in toxic green, a long segmented tail with a stinger-like tip and a horned head. Violet, toxic green and black; cool. |
| itomaki_mihate | 糸をたこのように風に流して空を旅する。朝の大草原は糸で光る。 | A small fuzzy spider holding up a silk thread like a kite string, floating on the breeze, with a thread-spool pattern on its back. Straw yellow, white and brown; cute. |
| ayatori_mihate | 糸で作った帆を広げ、風の道を何日も飛び続ける。 | A long-legged spider riding a large sail woven from silk threads in cat's-cradle patterns, legs spread like rigging. Straw gold, white and brown; cool. |
| kazebukuro_mihate | 袋に砂を吸いこんで、つむじ風になって峡谷を走る。 | A swirling dust-devil creature with a cloth-bag body full of red sand, a knotted mouth and sand streaming in a tornado tail. Rust red, ochre and beige; cool. |
| kamakuran_mihate | 日干しれんがでできた家。中は昼でもひんやり、夜はぽかぽか。 | A dome-shaped creature made of sun-dried mud bricks with a round doorway mouth, a glowing hearth inside and a palm-leaf awning. Adobe tan, terracotta and ember orange; cute. |
| kororin_mihate | 冬じゅう雪の中で眠る。寝息で雪に小さな穴があく。 | A round dormouse with snow-white fluffy fur, a frosty striped tail curled around itself and sleepy half-closed eyes. White, pale blue and soft grey; cute. |
| nebukuro_mihate | 雪の寝袋にくるまって春を待つ。起こすとすごく不機嫌。 | A plump dormouse wrapped in a quilted snow sleeping bag with frost on its whiskers, a nightcap of icicles and a big yawn. White, ice blue and grey; cute. |
| matsuryu_mihate | 雪をかぶった松の竜。枝をゆすると、ため込んだ雪がなだれのように落ちる。 | A bonsai-like dragon shaped as a snow-laden pine with drooping white branches, icicle whiskers and a gnarled trunk body. Pine green, snow white and bark brown; majestic. |
| mowatake_mihate | 暗がりで青白く光るきのこ。胞子を吸うと、ありもしない道が見える。 | A small glowing mushroom with a bluish bioluminescent cap, spores drifting like sparks and a sleepy face on its stalk. Pale cyan glow, violet and cream; cute. |
| dokugasa_mihate | かさの裏のひだが渦を巻いて光る。見つめると方向がわからなくなる。 | A large luminous mushroom with a spiral-gilled umbrella cap glowing in hypnotic rings, drifting spores and a long veil. Cyan glow, violet and pale cream; mysterious. |
| bonbori_mihate | 雪で作ったぼんぼり。中の青い火は、どんなに吹雪いても消えない。 | A small lantern spirit made of packed snow with a soft blue flame inside, tiny ice-crystal handles and a sleepy face. Snow white and pale blue flame; cute. |
| yomiakari_mihate | 雪の灯ろうに青い魂の火をともす。オーロラの夜、森の道をひとつずつ照らしていく。 | A tall snow-lantern spirit stacked like a stone lantern of ice, blue spirit flames glowing in its windows and frost ribbons trailing. Snow white, ice blue and pale violet; eerie. |
| onikko_mihate | 高地で修行する小鬼。ほら貝をふいて風を呼ぶ。 | A small horned imp in an ascetic's checkered vest and pom-pom sash, holding a conch horn, with bushy brows. Moss green, white and orange pom-poms; cute. |
| kanabou_mihate | 滝に打たれて心をきたえた鬼。錫杖をつくと岩が浮く。 | A tall mountain oni ascetic with a ringed staff, a small black cap, a checkered robe over its muscular frame and calm closed eyes. Moss green, white and gold; cool. |

- 大きさは元の種族の高さのまま（姿が変わっても体の大きさは変えない）。図鑑の高さ・重さは元と同じにするか、重さだけ変える（サンショ・ハンザキは体験版と同じ）。
- 体験版の元の姿もミハテに少しいる（ほかの地方から来たもの）が、図鑑の分布は地方の姿の方を出す。

### 2.7 化石・遺跡だけの種族（5）

- 決めたこと（第 3 幕の 実装）：化石は 道具 `fang_fossil`（きばのかせき → コキバ）・`antler_fossil`（おおつののかせき → ヒラツノ）だけ 入れた（`MIHATE_FOSSILS`。よみがえらせる 場所と 遺跡での 出現は まだ）。

うつろいの遺跡（クリア後のくり返し遊ぶ遺跡）でだけ手に入る。化石は遺跡の中で見つけ、研究所で復元する。

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kokiba | コキバ | rock/dark | 1/2 Lv40→ナガキバ（きばのかせき から復元） | 55/80/65/30/40/50 | 320 | がっしりあご / いしのひたい（隠れ いきおいづく） | physical / ground,fighting | － | うつろいの遺跡（復元） | special | S | － | 45/65/medium_fast |
| nagakiba | ナガキバ | rock/dark | 2/2 － | 85/125/90/45/65/85 | 495 | がっしりあご / いしのひたい（隠れ いきおいづく） | physical / ground,fighting | － | （進化のみ） | special | L | － | 45/225/medium_fast |
| hiratsuno | ヒラツノ | rock/ice | 1/2 Lv40→ヒョウガジカ（おおつののかせき から復元） | 60/60/70/50/55/25 | 320 | こおりのはだ / ふんばり（隠れ ゆきはしり） | mixed / ground,normal | － | うつろいの遺跡（復元） | special | M | － | 45/65/slow |
| hyougajika | ヒョウガジカ | rock/ice | 2/2 － | 90/105/95/80/80/45 | 495 | こおりのはだ / ふんばり（隠れ ゆきはしり） | mixed / ground,normal | － | （進化のみ） | special | L | ○ | 45/225/slow |
| utsushimi | ウツシミ | ghost/steel | 単 － | 70/70/80/100/90/80 | 490 | ★かげうつし（隠れ おもくるしさ） | special / fighting,dark,fire | － | うつろいの遺跡（深い階・まれ） | special | M | － | 30/185/slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| kokiba | こだいねこモンスター / 0.6m / 30kg | 大昔の草原で群れを作った大きなきば。復元すると、ねこのように丸くなって眠る。 | A stocky prehistoric cat cub with two oversized sabre fangs, a rock-plated brow, stubby legs and amber eyes. Stone grey, sandy tan and amber; cute. |
| nagakiba | つるぎばモンスター / 1.8m / 280kg | 石の短刀のようなきばで、氷河の時代を生きのびた。 | A massive sabre-toothed cat with long curved fangs like stone daggers, rock armour plates along its spine and a short bobbed tail. Stone grey, tan and dark stripes; cool. |
| hiratsuno | こだいじかモンスター / 1.0m / 90kg | 平たい角の芽は氷でできている。暖かい所では角がとけて小さくなる。 | A gangly ancient deer calf with stubby palmate antler buds of ice, a rocky hide and frost on its back. Stone grey, ice blue and cream; cute. |
| hyougajika | ひょうがじかモンスター / 2.5m / 600kg | 手のひらのように広い角は氷河の氷。大昔、この背に乗って海の氷を渡った人がいた。 | A giant ice-age elk with enormous palm-shaped antlers made of glacial ice and stone, a shaggy mane and frosty breath. Stone grey, glacier blue and cream; majestic. |
| utsushimi | うつしみモンスター / 1.2m / 5kg | 遺跡に迷いこんだ者の姿を映して真似る。本当の姿を見た者はいない。 | A floating hollow mask-like spirit made of mirrored shards, its surface reflecting whatever stands before it, trailing ribbons of faded ruin patterns. Silver mirror, slate and pale cyan; eerie. |

### 2.8 伝説・準伝説・幻（4）

- 決めたこと（第 3 幕の 実装）：4 種とも レア度 `special`・生息地 `special` で、どの 出現表にも 入れない（出会う 場面は 物語の イベントで 作る）。かんもん は 相手が 交代で 出てきた ときだけ（戦闘の はじめは なし）。いしずえ は 戦闘の はじめの 霧も はらう。ヒトヨジマ・イシブミ は XXL、アマノセキ は XL、ホシヨミ は L で、4 種とも 一段 大きい 正面の 絵（`BIG_FRONT`）を もつ。

霧の主と刻みの主は対になる伝説。霧で島を「隠す」ものと、石に刻んで島を「つなぎ止める」もの。ホシヨミは夜空の星で距離を測る準伝説（クリア後に各地を移動）。アマノセキは空路の門番（幻）。

| id | 名前 | タイプ | 段階・進化 | H/A/B/C/D/S | 計 | 特性（★は新） | 型 / 技範囲 | 専用技 | 生息地（時間・天気） | 希少 | 大きさ | 乗 | 捕獲/経験/成長 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hitoyojima | ヒトヨジマ | water/ghost | 伝説 － | 100/100/110/150/120/100 | 680 | ★あとかたなし（隠れ おもくるしさ） | special / psychic,ice,fairy | shimagakushi_no_kiri しまがくしのきり | 霧の群島の中心「一夜の島」（第3幕のイベント） | special | XXL（既定 XL。伝説） | － | 3/340/slow |
| ishibumi | イシブミ | rock/steel | 伝説 － | 120/150/140/80/110/80 | 680 | ★いしずえ（隠れ ふんばり） | physical / ground,fighting,dragon | chizukizami ちずきざみ | 天測の塔の最上階（最終章のイベント） | special | XXL（既定 XL。伝説） | － | 3/340/slow |
| hoshiyomi | ホシヨミ | dark/psychic | 準伝説 －（クリア後、ミハテを移動する） | 90/80/85/120/110/95 | 580 | ★てんそく（隠れ たかのめ） | special / psychic,ice,fire | yozora_no_shirube よぞらのしるべ | ミハテ各地（夜・晴れ／出会うと逃げ、別の地域へ移る） | special | L | － | 3/300/slow |
| amanoseki | アマノセキ | electric/dragon | 幻 －（配布・特別な条件） | 100/110/100/90/100/100 | 600 | ★かんもん（隠れ おもくるしさ） | mixed / steel,fire,flying | kanmon_raimei かんもんらいめい | 天のふち高地の「空路の関」（クリア後イベント） | special | XL（既定 L。幻。シンボルで待つ） | ○ | 3/300/slow |

| id | 分類 / 高さ / 重さ | 図鑑（ひとこと） | 絵の種（英語） |
|---|---|---|---|
| hitoyojima | きりのぬしモンスター / 12.0m / 3200kg | 【霧の主】吐いた霧で島を包み、一夜のうちに島を海へ隠す。地図にない島はこれが作った幻だという。 | A colossal clam-dragon with a vast pearly shell on its back carrying a misty island of pines, a serpentine body trailing fog and glowing eyes in the haze. Pearl white, sea grey and pale teal; majestic. |
| ishibumi | きざみのぬしモンスター / 9.0m / 4800kg | 【刻みの主】背中の石碑に土地の形を刻みつけ、島を海につなぎ止める。刻まれた場所は二度と消えない。 | A colossal tortoise-dragon carrying a towering stone stele engraved with a glowing map, chisel-shaped iron claws and tail, moss and rope bindings on its shell. Granite grey, iron black and gold engraving; majestic. |
| hoshiyomi | ほしよみモンスター / 2.0m / 52kg | 夜空の星の位置から島々の距離を測るという鳥。昔の測図隊はこの鳥を追って海図を作った。 | A tall night heron with star-speckled indigo plumage, a long crest plume like a comet tail and an astrolabe ring around its neck, standing on one leg. Indigo, silver stars and gold; majestic. |
| amanoseki | そらのせきもりモンスター / 2.4m / 250kg | 【空路の門番】ソラツギへ続く空の道の関所を守る獣。通る者の心を見て、通すか追い返すかを決める。 | A lion-dog gate guardian with bronze dragon scales, a mane of storm clouds, gate-shaped ornaments on its shoulders, a large thunder bell at its chest and lightning-tipped tail tufts. Bronze, cloud white and vermilion; majestic. |

- 【霧の主】ヒトヨジマ：第 3 幕の山場。霧の群島の中心の「一夜の島」で、島ごと現れて消える。特性 あとかたなし で霧を呼ぶ。物語では敵の組織がこの力で島を「消す」。
- 【刻みの主】イシブミ：最後の戦い（天測の塔）。背の石碑に正しい地図を刻み、消された島を海につなぎ止める。特性 いしずえ で霧を晴らし、どかされない。
- ホシヨミ：準伝説。クリア後、夜・晴れの各地を移動する（出会うと逃げる）。物語の担当が「二つの空」の役（夜空の案内役）に使ってよい。
- 【空路の門番】アマノセキ：幻。ソラツギへ続く空路の関所を守る。クリア後のイベント（天のふち高地の「空路の関」）か配布。体験版の空の王（アマカケル）とつながる話にできる。
- 名前の由来（文書の中だけ）：ヒトヨジマ＝一夜で現れて消える島、イシブミ＝石に刻んだ文、ホシヨミ＝星を読む、アマノセキ＝空の関所。

---

## 3. ミハテ図鑑の計画

ミハテ図鑑は **160 項目**：新種 82 ＋ ソラツギの種族 78（そのうち 17 はミハテの姿で出る）。並びは冒険の順（出会う順）で、系統はまとめて並べる。

- ソラツギの種族は **78**（VISION の 50〜80 の上の方）。地方の姿の元（17）、新しい進化を持つ系統（17）、そのエリアにいて自然な種族（44）。
- ソラツギの伝説・準伝説（シマクジラ〜カケハシ）はミハテ図鑑に入れない（全国図鑑で扱う。空路が開いたあとソラツギで会える）。
- 同じエリアの表には、ここにない ソラツギの種族を「まれに迷いこむ」として少し混ぜてもよい（図鑑の完成には数えない）。

| No. | id | 名前 | タイプ | 区分 | エリア |
|---|---|---|---|---|---|
| 001 | mebaku | メバク | grass | 新種 | 海辺の開拓村・沖 |
| 002 | shidabaku | シダバク | grass | 新種 | 海辺の開拓村・沖 |
| 003 | kokeyama | コケヤマ | grass/ground | 新種 | 海辺の開拓村・沖 |
| 004 | hikoro | ヒコロ | fire | 新種 | 海辺の開拓村・沖 |
| 005 | susurou | ススロウ | fire | 新種 | 海辺の開拓村・沖 |
| 006 | noroshigami | ノロシガミ | fire/ghost | 新種 | 海辺の開拓村・沖 |
| 007 | hariko | ハリコ | water | 新種 | 海辺の開拓村・沖 |
| 008 | namibari | ナミバリ | water | 新種 | 海辺の開拓村・沖 |
| 009 | kitaboshi | キタボシ | water/ice | 新種 | 海辺の開拓村・沖 |
| 010 | piichiku | ピーチク | flying | 新種 | 海辺の開拓村・沖 |
| 011 | agehibari | アゲヒバリ | flying | 新種 | 海辺の開拓村・沖 |
| 012 | sorautai | ソラウタイ | flying | 新種 | 海辺の開拓村・沖 |
| 013 | yadomochi | ヤドモチ | water | 新種 | 海辺の開拓村・沖 |
| 014 | tobiko | トビコ | water | 新種 | 海辺の開拓村・沖 |
| 015 | namitobi | ナミトビ | water/flying | 新種 | 海辺の開拓村・沖 |
| 016 | umimou | ウミモウ | water | ソラツギ | 海辺の開拓村・沖 |
| 017 | sangohime | サンゴヒメ | water/fairy | ソラツギ | 海辺の開拓村・沖 |
| 018 | birikura | ビリクラ | electric/poison | ソラツギ | 海辺の開拓村・沖 |
| 019 | dengasa | デンガサ | electric/poison | ソラツギ | 海辺の開拓村・沖 |
| 020 | horafuki | ホラフキ | normal/rock | ソラツギ | 海辺の開拓村・沖 |
| 021 | kayane | カヤネ | normal | 新種 | 1番道路・河口の町・2番道路 |
| 022 | hozumi | ホヅミ | normal/grass | 新種 | 1番道路・河口の町・2番道路 |
| 023 | hashiriko | ハシリコ | bug | 新種 | 1番道路・河口の町・2番道路 |
| 024 | sakigake | サキガケ | bug/steel | 新種 | 1番道路・河口の町・2番道路 |
| 025 | mizugomori | ミズゴモリ | bug/water | 新種 | 1番道路・河口の町・2番道路 |
| 026 | yuukage | ユウカゲ | bug/flying | 新種 | 1番道路・河口の町・2番道路 |
| 027 | horewan | ホレワン | ground | ソラツギ | 1番道路・河口の町・2番道路 |
| 028 | hanasakainu | ハナサカイヌ | ground/fairy | ソラツギ | 1番道路・河口の町・2番道路 |
| 029 | kagiwake | カギワケ | ground/psychic | 新種 | 1番道路・河口の町・2番道路 |
| 030 | karasuke | カラスケ | dark/flying | ソラツギ | 1番道路・河口の町・2番道路 |
| 031 | hauchiwa | ハウチワ | dark/flying | ソラツギ | 1番道路・河口の町・2番道路 |
| 032 | kosodoro | コソドロ | dark | ソラツギ | 1番道路・河口の町・2番道路 |
| 033 | kaitou | カイトウ | dark/normal | ソラツギ | 1番道路・河口の町・2番道路 |
| 034 | oriko | オリコ | fairy | ソラツギ | 1番道路・河口の町・2番道路 |
| 035 | senbazuru | センバヅル | fairy/flying | ソラツギ | 1番道路・河口の町・2番道路 |
| 036 | orifune | オリフネ | fairy/water | 新種 | 1番道路・河口の町・2番道路 |
| 037 | shiomachi | シオマチ | water/fighting | 新種 | 湿原・三角州 |
| 038 | komai | コマイ | poison | 新種 | 湿原・三角州 |
| 039 | bugakuhime | ブガクヒメ | poison/fairy | 新種 | 湿原・三角州 |
| 040 | zazenbo | ザゼンボ | grass | 新種 | 湿原・三角州 |
| 041 | gokousou | ゴコウソウ | grass/fire | 新種 | 湿原・三角州 |
| 042 | sansho_mihate | サンショ | poison/water | ミハテの姿 | 湿原・三角州 |
| 043 | hanzaki_mihate | ハンザキ | poison/water | ミハテの姿 | 湿原・三角州 |
| 044 | yagori_mihate | ヤゴリ | bug/poison | ミハテの姿 | 湿原・三角州 |
| 045 | tonboryu_mihate | トンボリュウ | poison/dragon | ミハテの姿 | 湿原・三角州 |
| 046 | numapyon | ヌマピョン | water | ソラツギ | 湿原・三角州 |
| 047 | sumougaeru | スモウガエル | water/fighting | ソラツギ | 湿原・三角州 |
| 048 | samidare | サミダレ | water/poison | 新種 | 湿原・三角州 |
| 049 | mizusashi | ミズサシ | water/flying | ソラツギ | 湿原・三角州 |
| 050 | dokumi | ドクミ | poison/flying | 新種 | 湿原・三角州 |
| 051 | dokumidori | ドクミドリ | poison/flying | 新種 | 湿原・三角州 |
| 052 | hanekoma | ハネコマ | normal | 新種 | 大草原 |
| 053 | ashinami | アシナミ | normal | 新種 | 大草原 |
| 054 | hitsujigumo | ヒツジグモ | normal/flying | 新種 | 大草原 |
| 055 | kazaguru | カザグル | electric | 新種 | 大草原 |
| 056 | fuusha | フウシャ | electric/steel | 新種 | 大草原 |
| 057 | itomaki_mihate | イトマキ | bug/flying | ミハテの姿 | 大草原 |
| 058 | ayatori_mihate | アヤトリ | bug/flying | ミハテの姿 | 大草原 |
| 059 | yakkodako | ヤッコダコ | flying/fighting | ソラツギ | 大草原 |
| 060 | kenkadako | ケンカダコ | flying/fighting | 新種 | 大草原 |
| 061 | watabo | ワタボウシ | grass | ソラツギ | 大草原 |
| 062 | watagumo | ワタグモ | grass/fairy | ソラツギ | 大草原 |
| 063 | watahime | ワタヒメ | grass/fairy | ソラツギ | 大草原 |
| 064 | pettan | ペッタン | normal | ソラツギ | 大草原 |
| 065 | kineusa | キネウサ | fighting/fairy | ソラツギ | 大草原 |
| 066 | urinbo | ウリンボ | normal | ソラツギ | 大草原 |
| 067 | moushishi | モウシシ | normal/ground | ソラツギ | 大草原 |
| 068 | mokumoku | モクモク | electric | ソラツギ | 大草原 |
| 069 | raiun | ライウン | electric/flying | ソラツギ | 大草原 |
| 070 | sunagumo | スナグモ | electric/ground | 新種 | 大草原 |
| 071 | gakeko | ガケコ | fighting | 新種 | 赤い峡谷 |
| 072 | zeppeki | ゼッペキ | fighting/rock | 新種 | 赤い峡谷 |
| 073 | chibihebi | チビヘビ | poison | ソラツギ | 赤い峡谷 |
| 074 | uwabami | ウワバミ | poison/ground | ソラツギ | 赤い峡谷 |
| 075 | moguta | モグタ | ground | ソラツギ | 赤い峡谷 |
| 076 | kuwamogu | クワモグ | ground/steel | ソラツギ | 赤い峡谷 |
| 077 | jariko | ジャリコ | rock | ソラツギ | 赤い峡谷 |
| 078 | kiraseki | キラセキ | rock | ソラツギ | 赤い峡谷 |
| 079 | raiseki | ライセキ | rock/electric | ソラツギ | 赤い峡谷 |
| 080 | meiseki | メイセキ | rock/psychic | 新種 | 赤い峡谷 |
| 081 | tsuruhashigi | ツルハシギ | rock/flying | ソラツギ | 赤い峡谷 |
| 082 | taniwatari | タニワタリ | flying/dark | 新種 | 赤い峡谷 |
| 083 | kazebukuro_mihate | カゼブクロ | ground/flying | ミハテの姿 | 赤い峡谷 |
| 084 | akatsuchi | アカツチ | dragon/ground | 新種 | 赤い峡谷 |
| 085 | sougan | ソウガン | dragon/ground | 新種 | 赤い峡谷 |
| 086 | chisouryuu | チソウリュウ | dragon/ground | 新種 | 赤い峡谷 |
| 087 | kujiko | クジコ | psychic | ソラツギ | 高原の交易都市のまわり |
| 088 | daikichi | ダイキチ | psychic/fairy | ソラツギ | 高原の交易都市のまわり |
| 089 | daikyou | ダイキョウ | psychic/dark | 新種 | 高原の交易都市のまわり |
| 090 | sunaoyogi | スナオヨギ | ground | 新種 | 砂の海 |
| 091 | kanatokage | カナトカゲ | ground/steel | 新種 | 砂の海 |
| 092 | kobuko | コブコ | ground | 新種 | 砂の海 |
| 093 | shinkirou | シンキロウ | ground/ghost | 新種 | 砂の海 |
| 094 | mihariko | ミハリコ | normal | 新種 | 砂の海 |
| 095 | kagehakari | カゲハカリ | steel/normal | 新種 | 砂の海 |
| 096 | yoimachi | ヨイマチ | grass/ground | 新種 | 砂の海 |
| 097 | kamakuran_mihate | カマクラン | ground/fire | ミハテの姿 | 砂の海 |
| 098 | sumikoro | スミコロ | fire | ソラツギ | 砂の海 |
| 099 | okibi | オキビ | fire/rock | ソラツギ | 砂の海 |
| 100 | yukimame | ユキマメ | ice | 新種 | 雪の森 |
| 101 | yukienaga | ユキエナガ | ice/fairy | 新種 | 雪の森 |
| 102 | soriko | ソリコ | ice | 新種 | 雪の森 |
| 103 | yukiwatari | ユキワタリ | ice/fighting | 新種 | 雪の森 |
| 104 | kororin_mihate | コロリン | normal/ice | ミハテの姿 | 雪の森 |
| 105 | nebukuro_mihate | ネブクロ | normal/ice | ミハテの姿 | 雪の森 |
| 106 | bonbori_mihate | ボンボリ | ghost/ice | ミハテの姿 | 雪の森 |
| 107 | yomiakari_mihate | ヨミアカリ | ghost/ice | ミハテの姿 | 雪の森 |
| 108 | mizoreko | ミゾレコ | ice | ソラツギ | 雪の森 |
| 109 | furappe | フラッペ | ice/fairy | ソラツギ | 雪の森 |
| 110 | kyokkou | キョッコウ | ice/electric | 新種 | 雪の森 |
| 111 | matsuryu_mihate | マツリュウ | ice/dragon | ミハテの姿 | 雪の森 |
| 112 | shimozaru | シモザル | ice | ソラツギ | 雪の森 |
| 113 | fubukimashira | フブキマシラ | ice/fighting | ソラツギ | 雪の森 |
| 114 | fukumochi | フクモチ | ice | ソラツギ | 雪の森 |
| 115 | ginyoku | ギンヨク | ice/flying | ソラツギ | 雪の森 |
| 116 | tsuraragi | ツララギ | ice/steel | ソラツギ | 雪の森 |
| 117 | itoboshi | イトボシ | bug/psychic | 新種 | 地底の洞窟都市 |
| 118 | chikaboshi | チカボシ | psychic/bug | 新種 | 地底の洞窟都市 |
| 119 | pirihige | ピリヒゲ | electric | 新種 | 地底の洞窟都市 |
| 120 | higeakari | ヒゲアカリ | electric/dark | 新種 | 地底の洞窟都市 |
| 121 | mowatake_mihate | モワタケ | poison/psychic | ミハテの姿 | 地底の洞窟都市 |
| 122 | dokugasa_mihate | ドクガサ | poison/psychic | ミハテの姿 | 地底の洞窟都市 |
| 123 | kawahori | カワホリ | ghost/flying | ソラツギ | 地底の洞窟都市 |
| 124 | koumorigasa | コウモリガサ | ghost/flying | ソラツギ | 地底の洞窟都市 |
| 125 | torokkon | トロッコン | steel/rock | ソラツギ | 地底の洞窟都市 |
| 126 | hanegai | ハネガイ | water | 新種 | 霧の群島 |
| 127 | minawa | ミナワ | fairy/water | 新種 | 霧の群島 |
| 128 | moyamushi | モヤムシ | bug | 新種 | 霧の群島 |
| 129 | kiriga | キリガ | bug/fairy | 新種 | 霧の群島 |
| 130 | kokeshin | コケシン | ghost/fairy | ソラツギ | 霧の群島 |
| 131 | ichimatsu | イチマツ | ghost/fairy | 新種 | 霧の群島 |
| 132 | tekage | テカゲ | dark | ソラツギ | 霧の群島 |
| 133 | kageegitsune | カゲエギツネ | dark/ghost | ソラツギ | 霧の群島 |
| 134 | fuuriri | フウリリ | psychic/flying | ソラツギ | 霧の群島 |
| 135 | takaneko | タカネコ | fighting | 新種 | 天のふち高地 |
| 136 | mineoroshi | ミネオロシ | fighting | 新種 | 天のふち高地 |
| 137 | fuwaishi | フワイシ | rock/fairy | 新種 | 天のふち高地 |
| 138 | hakuunseki | ハクウンセキ | rock/fairy | 新種 | 天のふち高地 |
| 139 | onikko_mihate | オニッコ | fighting/psychic | ミハテの姿 | 天のふち高地 |
| 140 | kanabou_mihate | カナボウ | fighting/psychic | ミハテの姿 | 天のふち高地 |
| 141 | momoppa | モモッパ | grass/flying | ソラツギ | 天のふち高地 |
| 142 | hagoromo | ハゴロモ | grass/flying | ソラツギ | 天のふち高地 |
| 143 | konpei | コンペイ | fairy | ソラツギ | 天のふち高地 |
| 144 | kiraboshi | キラボシ | fairy/psychic | ソラツギ | 天のふち高地 |
| 145 | hakeko | ハケコ | normal/ghost | 新種 | 消された島 |
| 146 | nuritsubushi | ヌリツブシ | normal/ghost | 新種 | 消された島 |
| 147 | tsurugiuo | ツルギウオ | water/fighting | ソラツギ | 島と島の間の海 |
| 148 | shiokaze | シオカゼ | water/dragon | ソラツギ | 島と島の間の海 |
| 149 | kokiba | コキバ | rock/dark | 新種 | うつろいの遺跡（クリア後） |
| 150 | nagakiba | ナガキバ | rock/dark | 新種 | うつろいの遺跡（クリア後） |
| 151 | hiratsuno | ヒラツノ | rock/ice | 新種 | うつろいの遺跡（クリア後） |
| 152 | hyougajika | ヒョウガジカ | rock/ice | 新種 | うつろいの遺跡（クリア後） |
| 153 | utsushimi | ウツシミ | ghost/steel | 新種 | うつろいの遺跡（クリア後） |
| 154 | yoroiko | ヨロイコ | ghost | ソラツギ | うつろいの遺跡（クリア後） |
| 155 | karamusha | カラムシャ | ghost/fighting | ソラツギ | うつろいの遺跡（クリア後） |
| 156 | oboromusha | オボロムシャ | ghost/fighting | ソラツギ | うつろいの遺跡（クリア後） |
| 157 | hoshiyomi | ホシヨミ | dark/psychic | 新種 | 伝説・幻 |
| 158 | hitoyojima | ヒトヨジマ | water/ghost | 新種 | 伝説・幻 |
| 159 | ishibumi | イシブミ | rock/steel | 新種 | 伝説・幻 |
| 160 | amanoseki | アマノセキ | electric/dragon | 新種 | 伝説・幻 |

エリアごとの数（新種 ＋ ソラツギの種族）:

| エリア | 新種 | ミハテの姿 | ソラツギ（元の姿） | 計 |
|---|---|---|---|---|
| 海辺の開拓村・沖 | 15 | 0 | 5 | 20 |
| 1番道路・河口の町・2番道路 | 8 | 0 | 8 | 16 |
| 湿原・三角州 | 8 | 4 | 3 | 15 |
| 大草原 | 7 | 2 | 10 | 19 |
| 赤い峡谷 | 7 | 1 | 8 | 16 |
| 高原の交易都市のまわり | 1 | 0 | 2 | 3 |
| 砂の海 | 7 | 1 | 2 | 10 |
| 雪の森 | 5 | 5 | 7 | 17 |
| 地底の洞窟都市 | 4 | 2 | 3 | 9 |
| 霧の群島 | 5 | 0 | 4 | 9 |
| 天のふち高地 | 4 | 2 | 4 | 10 |
| 消された島 | 2 | 0 | 0 | 2 |
| 島と島の間の海 | 0 | 0 | 2 | 2 |
| うつろいの遺跡（クリア後） | 5 | 0 | 3 | 8 |
| 伝説・幻 | 4 | 0 | 0 | 4 |
| 計 | 82 | 17 | 61 | 160 |

ソラツギの種族の数え方：ミハテの姿で出る 17 種も「ソラツギの種族」として数えるので、ソラツギの種族は 78（元の姿 61 ＋ 地方の姿 17）。

---

## 4. 新しい技（80）

- 威力・命中・PP は体験版の技と同じ帯。命中の「－」は必ず当たる（`acc: 0`）。
- 「天気・時間で変わる」わざは、仕組みで 1 つの形にまとめる（§8.4 の `cond`）。霧（fog）の条件は、霧を戦闘の天気として入れるまでは働かない（P3）。
- 「ダブル」はダブル（タッグ戦）用で `doubles: true`。体験版と同じく自動の技の割り当てからは外して `EXTRA` で覚えさせる。
- 「TM候補」○は わざマシン（45 番から）にしたい技。どれを TM にするかは技マシンの配置と合わせて決める。
- 技の名前は 8 文字以内。体験版の 216 技と名前も効果も重ならない（効果が近い体験版の技があるものは、威力・条件・範囲を変えた）。

| id | 名前 | タイプ | 分類 | 威力 | 命中 | PP | 先制 | 範囲 | しるし | 効果 | 覚える種族 | 仕組み | TM・ダブル |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| nokake | のかけ | normal | 物理 | 70 | 100 | 15 | 0 | foe | contact | 当てると自分のすばやさ+1（100%） | アシナミ系・ハネコマ・ユキワタリ・カギワケ | 既存（boostSelf） | － |
| mukumuku_gumo | むくむくぐも | normal | 特殊 | 80 | 100 | 10 | 0 | foe | － | 自分の姿のタイプのわざになる（あおぞら→ノーマル、ひざかり→ほのお、こさめ→みず、すなぼこり→じめん、ゆきもよい→こおり、あさぎり→フェアリー） | ヒツジグモ専用 | 新 special `form_type` | － |
| chizu_wo_hirogeru | ちずをひろげる | normal | 変化 | － | － | 10 | 0 | allySide | － | 5ターン、味方の場のわざの命中が1.3倍 | TM候補・カギワケ・ミハリコ系・ホシヨミ | 新 場の状態 `survey` | ダブル |
| mure_de_kakeru | むれでかける | normal | 変化 | － | － | 10 | 0 | allySide | － | 自分と味方のすばやさ+1 | ハネコマ系・ソリコ系・カヤネ系・ユキマメ系 | 新（味方の場全体に boosts） | ダブル |
| fuyugomori | ふゆごもり | normal | 変化 | － | － | 5 | 0 | self | － | HPと状態異常をすべて治して2ターン眠る。雪の間は1ターンで起きる | ネブクロ（ミハテ）・コロリン（ミハテ）・ザゼンボ系 | 既存 rest＋雪の条件 | － |
| noroshiage | のろしあげ | fire | 特殊 | 70 | 100 | 20 | 0 | foe | － | 当てたあと控えと交代する | ヒコロ系専用 | 既存（「くるりんターン」と同じ処理） | － |
| yakiharai | やきはらい | fire | 特殊 | 80 | 100 | 15 | 0 | foes | － | わかばのにわを消す。消したときは威力1.5倍 | TM候補・ノロシガミ・ゴコウソウ・ほのおタイプ | 新（にわを消す） | ○ |
| kagerou_yurashi | かげろうゆらし | fire | 特殊 | 85 | 85 | 10 | 0 | foe | － | 晴れのときは必ず当たる。30%でこんらん | シンキロウ・カマクラン（ミハテ）・ヨイマチ・ノロシガミ | 既存（weatherAcc sun・confuse） | － |
| yakeishi_nage | やけいしなげ | fire | 物理 | 85 | 100 | 10 | 0 | foe | bullet | 10%でやけど。砂あらしのとき威力1.3倍 | カマクラン（ミハテ）・スナオヨギ系・コブコ系・ゼッペキ・アカツチ系 | 新（天気で威力） | － |
| yukidoke_no_homura | ゆきどけのほむら | fire | 特殊 | 80 | 100 | 10 | 0 | foe | thaw | 雪のとき威力2倍 | ゴコウソウ専用（ザゼンボも覚える） | 新（天気で威力） | － |
| kitaboshi_shirube | きたぼしのしるべ | water | 特殊 | 90 | － | 10 | 0 | foe | － | 必ず当たる（命中・回避の変化も霧も無視） | ハリコ系専用 | 既存（acc 0） | － |
| shiodoki_no_nami | しおどきのなみ | water | 特殊 | 60 | 100 | 15 | 0 | foe | － | 雨のとき威力2倍 | TM候補・シオマチ・サンショ（ミハテ）系・サミダレ・ハリコ系・ハネガイ系 | 新（天気で威力） | ○ |
| doromizu_nagashi | どろみずながし | water | 物理 | 85 | 90 | 10 | 0 | foes | － | 30%で命中-1 | シオマチ・ハンザキ（ミハテ）・サミダレ・コケヤマ・チソウリュウ | 既存 | － |
| koori_wari_no_tsuno | こおりわりのつの | water | 物理 | 80 | 100 | 15 | 0 | foe | contact | 相手の場のかがみのとばり・にじいろのとばりを壊してから攻撃 | ハリコ系・ナミトビ・イカリイカ・ツルギウオ | 新（かべ壊し） | － |
| shiodamari | しおだまり | water | 変化 | － | － | 10 | 0 | allySide | － | 5ターン、味方全員のHPを毎ターン1/16回復 | TM候補・ヤドモチ・ハネガイ系・オリフネ・サンゴヒメ | 新 場の状態 | ダブル |
| michihiraki | みちひらき | grass | 物理 | 85 | 100 | 10 | 0 | foe | contact | 当てたあと自分の場のしかけを取りのぞく | メバク系専用 | 既存（「くるくるはらい」と同じ処理） | － |
| koke_no_futon | こけのふとん | grass | 変化 | － | － | 10 | 0 | self | － | HPを1/2回復。雨のとき2/3、晴れのとき1/4 | メバク系・ザゼンボ系・フワイシ系・マツリュウ（ミハテ）・くさタイプ | 新（weather_heal の雨版） | － |
| susukinami | すすきなみ | grass | 特殊 | 70 | 100 | 15 | 0 | foes | wind | 30%ですばやさ-1 | TM候補・カヤネ系・ヒツジグモ・アヤトリ（ミハテ）・ワタボウシ系 | 既存 | ○ |
| hozue_uchi | ほずえうち | grass | 物理 | 75 | 100 | 15 | 0 | foe | slice | 急所に当たりやすい | ホヅミ専用（カヤネは進化で覚える） | 既存（crit） | － |
| yoimachi_no_hana | よいまちのはな | grass | 特殊 | 90 | 100 | 10 | 0 | foe | － | 朝・昼はくさ、夕方・夜はフェアリーのわざになる | ヨイマチ専用 | 新 special `form_type` | － |
| mawari_denki | まわりでんき | electric | 特殊 | 75 | 100 | 15 | 0 | foe | － | 自分の場に そよかぜマーチ の風が吹いているとき威力2倍 | カザグル系・ヒツジグモ・ライウン | 新（そよかぜマーチの風で威力） | － |
| suna_kaminari | すなかみなり | electric | 特殊 | 90 | 90 | 10 | 0 | foe | － | 砂あらしのときは必ず当たる。10%でまひ | スナグモ専用級・カナトカゲ | 既存（weatherAcc sand） | － |
| inabikari_no_michi | いなびかりのみち | electric | 物理 | 70 | 100 | 15 | 0 | foe | contact | いなずまのにわでは先制+1 | ピリヒゲ系・アマノセキ・ナリダイコ・ライセキ | 新（にわで先制） | － |
| tsunagu_ikazuchi | つなぐいかずち | electric | 特殊 | 70 | 100 | 15 | 0 | foe | － | このターン、先に味方がでんきのわざを使っていたら威力2倍 | TM候補・でんきタイプ | 新（連係） | ダブル |
| kanmon_raimei | かんもんらいめい | electric | 特殊 | 100 | 100 | 5 | 0 | foes | sound | このターンに交代で出てきた相手には威力2倍。20%でまひ | アマノセキ専用 | 新（交代で出たしるし） | － |
| kyokkou_no_maku | きょっこうのまく | ice | 特殊 | 90 | 100 | 10 | 0 | foe | － | 30%でまひ | キョッコウ専用 | 既存 | － |
| yuki_shimaki | ゆきしまき | ice | 特殊 | 70 | 95 | 15 | 0 | foes | wind | 雪のとき威力1.5倍。10%でこおり | TM候補・ユキエナガ・ボンボリ（ミハテ）系・キタボシ・マツリュウ（ミハテ） | 新（天気で威力） | ○ |
| koori_suberi | こおりすべり | ice | 物理 | 60 | 100 | 20 | 0 | foe | contact | 雪のときは先制+1 | ソリコ系・ハリコ系・タカネコ系・ヒョウガジカ・コロリン（ミハテ） | 新（天気で先制） | － |
| yuki_oroshi | ゆきおろし | ice | 物理 | 100 | 90 | 10 | 0 | foe | － | 雪のとき威力2倍になり、そのあと雪がやむ | マツリュウ（ミハテ）専用 | 新 | － |
| iwahada_keri | いわはだけり | fighting | 物理 | 70 | 100 | 20 | 0 | foe | contact | 当てたあと控えと交代する | TM候補・ガケコ系・タカネコ系・ケンカダコ・シオマチ | 既存（「くるりんターン」と同じ処理） | ○ |
| takiutare | たきうたれ | fighting | 変化 | － | － | 10 | 0 | self | － | ぼうぎょ・とくぼう+1。自分のどく・やけど・まひを治す | カナボウ（ミハテ）専用級・オニッコ（ミハテ） | 新（治す＋上げる） | － |
| takane_otoshi | たかねおとし | fighting | 物理 | 90 | 100 | 10 | 0 | foe | contact | 相手がひこうタイプなら威力2倍 | ミネオロシ系専用 | 新（タイプで威力） | － |
| kataguruma | かたぐるま | fighting | 変化 | － | － | 15 | +1 | ally | － | そのターン、味方のわざは必ず当たり、急所ランク+1 | TM候補・かくとうタイプ・アシナミ・ユキワタリ | 新（味方への支え） | ダブル |
| dorohane_jump | どろはねジャンプ | fighting | 物理 | 85 | 90 | 10 | 0 | foe | contact | 30%で命中-1 | シオマチ専用級 | 既存 | － |
| bugaku_no_mai | ぶがくのまい | poison | 変化 | － | － | 20 | 0 | self | － | とくこう・すばやさ+1 | ブガクヒメ専用（コマイは進化で覚える） | 既存（boostSelf） | － |
| numa_no_dokuki | ぬまのどくき | poison | 特殊 | 75 | 100 | 15 | 0 | foes | － | 30%でどく | TM候補・サンショ（ミハテ）系・ヤゴリ（ミハテ）系・サミダレ・コマイ系・ドクミ系・ガンガゼ | 既存 | ○ |
| dokumi_no_saezuri | どくみのさえずり | poison | 特殊 | 70 | 100 | 15 | 0 | foe | sound | 相手がどく・もうどくなら威力2倍 | ドクミ系専用 | 既存（「じわじわどくえき」と同じ処理） | － |
| doku_no_numeri | どくのぬめり | poison | 特殊 | 65 | 100 | 20 | 0 | foe | － | 50%ですばやさ-1 | サンショ（ミハテ）系・サミダレ・ヤゴリ（ミハテ）・モワタケ（ミハテ） | 既存 | － |
| dansou_zure | だんそうずれ | ground | 物理 | 120 | 85 | 5 | 0 | all | quake | 当てたあと自分のすばやさ-1 | アカツチ系専用 | 既存 | － |
| suna_moguri | すなもぐり | ground | 物理 | 60 | 100 | 20 | 0 | foe | contact | 砂あらしのときは先制+1 | スナオヨギ系・アカツチ系・コブコ系・カギワケ・モグタ | 新（天気で先制） | － |
| hibiware_no_chi | ひびわれのち | ground | 変化 | － | － | 20 | 0 | foeSide | － | 相手の場にしかけ。出てきた相手に、じめんの相性で最大HPの1/8のダメージ（浮いている者・ひこうは受けない） | TM候補・アカツチ系・コケヤマ・ゼッペキ・カナトカゲ・イシブミ | 新（しかけ） | ○ |
| dorokabe | どろかべ | ground | 変化 | － | － | 10 | +4 | self | － | そのターンの攻撃を防ぐ。防いだのが接触わざなら相手の命中-1 | TM候補・じめんタイプ・シオマチ | 新（がっちりガード の仲間） | ○ |
| hibari_no_koe | ひばりのこえ | flying | 特殊 | 90 | 100 | 10 | 0 | foe | sound | 30%で相手のとくこう-1 | ピーチク系専用 | 既存 | － |
| takoito_giri | たこいとぎり | flying | 物理 | 85 | 100 | 10 | 0 | foe | slice | 急所に当たりやすい | ケンカダコ専用 | 既存（crit） | － |
| nobori_kiryuu | のぼりきりゅう | flying | 変化 | － | － | 15 | 0 | self | － | すばやさ+1。晴れのときは+2 | タニワタリ・ピーチク系・ナミトビ・ケンカダコ・フウシャ | 新（天気で上がり幅） | － |
| habataki_okuri | はばたきおくり | flying | 変化 | － | － | 15 | +1 | ally | － | 味方のすばやさ+2 | TM候補・ひこうタイプ | 既存（ally に boosts） | ダブル |
| namikiri_kakkuu | なみきりかっくう | flying | 物理 | 80 | 100 | 10 | 0 | foe | contact | 雨のとき威力1.5倍 | ナミトビ系・ミズサシ・キタボシ | 新（天気で威力） | － |
| ukishima_no_kage | うきしまのかげ | psychic | 特殊 | 85 | 100 | 10 | 0 | foe | － | 30%で命中-1（霧のときは60%） | ヒトヨジマ・シンキロウ・ヤドモチ（びん）・キリガ・ミナワ・ウツシミ | 既存＋霧の条件 | － |
| hoshizora_no_ito | ほしぞらのいと | psychic | 特殊 | 70 | 100 | 15 | 0 | foe | － | 50%ですばやさ-1 | イトボシ系専用級 | 既存 | － |
| suishou_no_me | すいしょうのめ | psychic | 特殊 | 80 | 100 | 10 | 0 | foe | － | 急所に当たりやすい。相手の回避の上がりを無視 | メイセキ専用級 | 新（回避の無視） | － |
| saguri_no_furiko | さぐりのふりこ | psychic | 変化 | － | － | 15 | 0 | foe | － | 相手の持ち物を知る。次のターン、自分のわざは必ず当たる | カギワケ専用級 | 新（ねらいをつける） | － |
| kokoro_no_chizu | こころのちず | psychic | 変化 | － | － | 10 | 0 | allySide | － | 5ターン、味方の場の急所ランク+1 | TM候補・エスパータイプ・ホシヨミ | 新 場の状態 | ダブル |
| yuugure_no_mure | ゆうぐれのむれ | bug | 特殊 | 20 | 100 | 15 | 0 | foe | － | 2〜5回当たる。夕方・夜は必ず5回 | ユウカゲ専用（ミズゴモリは進化で覚える） | 新（時間で回数） | － |
| sakibashiri | さきばしり | bug | 物理 | 60 | 100 | 20 | +1 | foe | contact | 先制+1 | ハシリコ系専用級 | 既存（prio） | － |
| moya_no_rinpun | もやのりんぷん | bug | 変化 | － | 100 | 20 | 0 | foes | powder | 相手2体のとくこう-1 | モヤムシ系専用級 | 既存 | － |
| fuwari_ito | ふわりいと | bug | 変化 | － | － | 10 | 0 | self | － | すばやさ+1。3ターンのあいだ じめんのわざを受けない | アヤトリ（ミハテ）系専用級 | 新（浮く状態） | － |
| chizukizami | ちずきざみ | rock | 物理 | 100 | 100 | 10 | 0 | foe | contact | 相手の場のかべ・そよかぜマーチの風を壊してから攻撃。そのあと自分のぼうぎょ+1 | イシブミ専用 | 新（かべ・そよかぜマーチの風を壊す） | － |
| ukiiwa_kuzushi | うきいわくずし | rock | 特殊 | 80 | 100 | 10 | 0 | foes | － | 10%でひるませる | TM候補・フワイシ系・メイセキ・イシブミ・ルーンマスク | 既存 | ○ |
| ishigaki | いしがき | rock | 変化 | － | － | 10 | 0 | allySide | － | 5ターン、味方が受ける範囲わざ（foes・all）のダメージ0.5倍 | TM候補・いわタイプ | 新 場の状態 | ダブル |
| shirube_ishi | しるべいし | rock | 変化 | － | － | 20 | 0 | allySide | － | 5ターン、交代で出てきた味方のすばやさ+1 | TM候補・コケヤマ系・ミハリコ系・カギワケ・ハシリコ系・ゼッペキ | 新 場の状態 | ○ |
| shimagakushi_no_kiri | しまがくしのきり | ghost | 特殊 | 100 | 85 | 5 | 0 | foes | － | 霧のときは必ず当たる。20%で命中-1 | ヒトヨジマ専用 | 既存（weatherAcc＋霧） | － |
| chizukeshi | ちずけし | ghost | 特殊 | 75 | 100 | 10 | 0 | foe | － | 当てたあと両方の場のしかけとかべを消す | ハケコ系専用 | 既存（「そらそうじ」 を攻撃わざに） | － |
| yuki_akari | ゆきあかり | ghost | 特殊 | 80 | 100 | 10 | 0 | foe | － | 雪のとき威力1.5倍。10%でこおり | ボンボリ（ミハテ）系専用級 | 新（天気で威力） | － |
| yuureibune | ゆうれいぶね | ghost | 物理 | 90 | 90 | 10 | 0 | foe | － | ゴーストとみずの両方の相性でダメージを計算 | ヒトヨジマ・オリフネ・シンキロウ・ノロシガミ | 新（2つのタイプ） | － |
| sakeme_no_kiba | さけめのきば | dragon | 物理 | 80 | 100 | 15 | 0 | foe | contact bite | 30%で相手のぼうぎょ-1 | TM候補・アカツチ系・トンボリュウ（ミハテ）・マツリュウ（ミハテ）・ナガキバ | 既存 | ○ |
| tatsu_no_tokinokoe | たつのときのこえ | dragon | 変化 | － | － | 15 | 0 | ally | sound | 味方のこうげき・とくこう+1 | TM候補・ドラゴンタイプ | 既存（ally に boosts） | ダブル |
| chimyaku_no_uneri | ちみゃくのうねり | dragon | 特殊 | 85 | 100 | 10 | 0 | foes | － | 砂あらしのとき威力1.3倍 | アカツチ系・イシブミ・アマノセキ | 新（天気で威力） | － |
| fukitsu_na_omikuji | ふきつなおみくじ | dark | 特殊 | * | 100 | 10 | 0 | foe | － | 威力がランダム（40/70/100/130/160。出やすさ 20/30/25/15/10%） | ダイキョウ専用 | 新 special `random_power` | － |
| kuronuri | くろぬり | dark | 特殊 | 80 | 100 | 15 | 0 | foe | － | 20%で命中-1 | TM候補・ハケコ系・ダイキョウ・ヒゲアカリ・シンキロウ | 既存 | ○ |
| yozora_no_shirube | よぞらのしるべ | dark | 特殊 | 95 | 100 | 10 | 0 | foe | － | 夜のとき威力1.5倍 | ホシヨミ専用 | 新（時間で威力） | － |
| yonaki_no_koe | よなきのこえ | dark | 特殊 | 70 | 100 | 15 | 0 | foes | sound | 30%で相手のこうげき-1 | TM候補・ヒコロ系・コキバ系・ヒゲアカリ・ハケコ系 | 既存 | ○ |
| hikage_no_hari | ひかげのはり | steel | 物理 | 80 | 100 | 10 | 0 | foe | － | 朝・昼のとき威力1.5倍 | カゲハカリ専用 | 新（時間で威力） | － |
| satetsu_arashi | さてつあらし | steel | 特殊 | 90 | 90 | 10 | 0 | foes | － | 砂あらしのときは必ず当たる | スナオヨギ系専用級 | 既存（weatherAcc sand） | － |
| satetsu_no_yoroi | さてつのよろい | steel | 変化 | － | － | 15 | 0 | self | － | ぼうぎょ+1。砂あらしのときは さらに とくぼう+1 | スナオヨギ系・サキガケ・カゲハカリ・フウシャ | 新（天気で上がり幅） | － |
| kanazuchi_uchi | かなづちうち | steel | 物理 | 85 | 100 | 10 | 0 | foe | contact | 20%で相手のぼうぎょ-1 | TM候補・イシブミ・カゲハカリ・カナトカゲ・サキガケ・ゼッペキ | 既存 | ○ |
| kusari_tsunagi | くさりつなぎ | steel | 変化 | － | － | 10 | +3 | ally | － | そのターン、味方が受けるダメージの半分を自分が肩代わりする | TM候補・はがねタイプ・ユキワタリ・コケヤマ | 新（肩代わり） | ダブル |
| kiri_no_shizuku | きりのしずく | fairy | 特殊 | 70 | 100 | 15 | 0 | foe | － | 霧のとき威力2倍 | ハネガイ系・モヤムシ系・ヒツジグモ・イチマツ | 新（霧で威力） | － |
| mamori_no_shimenawa | まもりのしめなわ | fairy | 変化 | － | － | 10 | 0 | allySide | － | 5ターン、味方はひるみ・こんらんにならない | TM候補・フェアリータイプ・イチマツ・アマノセキ | 新 場の状態 | ダブル |
| kiri_no_inori | きりのいのり | fairy | 変化 | － | － | 5 | 0 | field | － | 5ターン霧にする | ヒトヨジマ・モヤムシ系・ハネガイ系・ヒツジグモ（P3でTM候補） | 新 天気 `fog` | － |
| hanetsuki | はねつき | fairy | 物理 | 70 | 100 | 15 | 0 | foe | bullet | 30%で命中-1 | イチマツ・コケシン・オリコ系・フクマネキ・ハケコ系 | 既存 | － |

タイプごとの数：ノーマル 5、ほのお 5、みず 5、くさ 5、でんき 5、こおり 4、かくとう 5、どく 4、じめん 4、ひこう 5、エスパー 5、むし 4、いわ 4、ゴースト 4、ドラゴン 3、あく 4、はがね 5、フェアリー 4（計 80）。ダブル用 11、専用技（専用・専用級）34。

天気・地形・時間とつながる技のまとめ:

| 条件 | 技 |
|---|---|
| 晴れ | かげろうゆらし（必中）、のぼりきりゅう（すばやさ+2）、こけのふとん（回復が減る） |
| 雨 | しおどきのなみ（威力2倍）、なみきりかっくう（1.5倍）、こけのふとん（2/3回復） |
| 砂あらし | すなかみなり・さてつあらし（必中）、すなもぐり（先制）、やけいしなげ・ちみゃくのうねり（1.3倍）、さてつのよろい |
| 雪 | ゆきどけのほむら・ゆきおろし（2倍）、ゆきしまき・ゆきあかり（1.5倍）、こおりすべり（先制）、ふゆごもり |
| 霧（P3） | しまがくしのきり（必中）、きりのしずく（2倍）、うきしまのかげ（命中を下げやすい）、きりのいのり（霧にする） |
| 地形（にわ） | やきはらい（わかばのにわを消して 1.5倍）、いなびかりのみち（いなずまのにわで先制） |
| そよかぜマーチの風 | まわりでんき（2倍）、ちずきざみ（相手の そよかぜマーチ の風を壊す） |
| 時間帯 | ゆうぐれのむれ（夕方・夜は5回）、よぞらのしるべ（夜1.5倍）、ひかげのはり（朝・昼1.5倍）、よいまちのはな（タイプが変わる） |

---

## 5. 新しい特性（34）

「仕組み」の欄：**新**＝戦闘の処理に新しい場所（フック）がいる。**広げる**＝体験版の特性と同じ場所に条件を足せばよい。

| id | 名前 | 効果 | 持つ種族 | 仕組み | 処理の場所（手がかり） |
|---|---|---|---|---|---|
| hibarigoe | ひばりごえ | 音のわざ（sound）の威力1.3倍 | ピーチク系（隠れ） | 広げる | 威力の補正に sound を足す（「てっけん」 の punch と同じ形） |
| mure_no_kizuna | むれのきずな | 味方がひんしになった直後に場に出ると、こうげき・すばやさ+1 | ハネコマ系 | 新 | 「直前に味方が倒れた」しるしを見る、場に出たときの処理 |
| sumikae | すみかえ | 持ち物を失わない（相手のわざで落とされる・うばわれる・入れかえられることがない）。持ち物で姿が変わる | ヤドモチ | 新 | 持ち物の固定＋持ち物による姿 |
| kumogawari | くもがわり | フィールドで最後にあびた天気の姿になる（戦闘中は変わらない）。天気のダメージを受けない | ヒツジグモ | 新 | フィールドの天気で姿を決める処理（連れ歩き・手持ちに入れたとき） |
| shiodoki | しおどき | 潮の満ち引きで姿が変わる（戦闘のはじめに決まる） | シオマチ | 新 | エリアの潮の状態で姿を決める |
| yoimachi | よいまち | 時間帯で姿が変わる（朝・昼＝つぼみ、夕方・夜＝はなざかり。戦闘のはじめに決まる） | ヨイマチ | 新 | 時間帯で姿を決める |
| doku_no_hanabira | どくのはなびら | 攻撃わざを受けると（接触でなくても）30%で相手をどくにする | コマイ系 | 広げる | 攻撃を受けたあとの処理（接触の条件なし） |
| hatsunetsu | はつねつ | こおりのわざを受けるとダメージのかわりにHPを1/4回復。こおり状態にならない | ザゼンボ系 | 広げる | absorbs() に ice を足す＋こおりの無効 |
| gake_nobori | がけのぼり | 場のしかけ（うきいしのわな・いがいがばらまき・どくのとげまき・ひびわれのち）の効果を受けない | ガケコ系 | 広げる | しかけの処理で、この特性を持つ者を除外する |
| noborikaze | のぼりかぜ | 晴れのとき、ひこうのわざの威力1.5倍 | タニワタリ | 広げる | 天気で威力（「すなのいきおい」 と同じ形） |
| chisou_no_yoroi | ちそうのよろい | 効果ばつぐんのわざでダメージを受けると、ぼうぎょ・とくぼう+1 | アカツチ系（隠れ） | 広げる | 攻撃を受けたあとの処理（「もろいよろい」 と同じ場所） |
| mawaridasu | まわりだす | かぜのわざ（wind）を使うか受けると、とくこう+1 | カザグル系 | 新 | wind のわざの前後の処理 |
| hoshiakari | ほしあかり | 夜または洞窟で戦うと、とくこう1.3倍 | イトボシ系・ピリヒゲ系 | 新 | 戦闘の場所・時間を見る（opts.place / 時間帯） |
| hakushi | はくし | 攻撃わざを当てた相手の能力変化をもとに戻す | ハケコ系 | 新 | 攻撃を当てたあとの処理（自分側） |
| kageutsushi | かげうつし | 場に出たとき、相手と同じタイプになる | ウツシミ | 新 | 場に出たときにタイプを書き換える |
| atokata_nashi | あとかたなし | 場に出ると5ターン霧にする。霧のあいだ、効果ばつぐんのダメージ0.75倍 | ヒトヨジマ | 新 | 天気 fog＋ダメージ補正（「うけながし」 の条件つき） |
| ishizue | いしずえ | 場に出たとき霧を晴らす。いれかえさせられず、相手に能力を下げられない | イシブミ | 広げる | 場に出たときの処理＋相手を入れかえさせるわざの無効＋「すきとおるからだ」 と同じ守り |
| tensoku | てんそく | 命中が下がらない。夜はわざの威力1.2倍 | ホシヨミ | 新 | 「たかのめ」 と同じ守り＋時間で威力 |
| kanmon | かんもん | 相手が交代で場に出たとき、その相手のすばやさ-1 | アマノセキ | 新 | 相手が場に出たときの処理 |
| fukitsu | ふきつ | 場に出たとき、相手の上がっている能力をもとに戻す | ダイキョウ（隠れ） | 新 | 場に出たときの処理（「ひえびえのきり」 の片側だけ） |
| kyokkou | きょっこう | 雪のとき、でんき・こおりのわざの威力1.3倍 | キョッコウ（隠れ） | 広げる | 天気で威力（「すなのいきおい」 と同じ形） |
| toumin | とうみん | ねむり状態のあいだ、毎ターンHPが1/8回復 | コロリン（ミハテ）系 | 広げる | ターンの終わりの処理 |
| yukidourou | ゆきどうろう | 雪のとき、とくぼう1.5倍 | ボンボリ（ミハテ）系 | 広げる | 天気で能力（雪の こおりのぼうぎょ と同じ場所） |
| akahara | あかはら | 接触した相手を30%でもうどくにする | サンショ（ミハテ）系 | 広げる | 接触の状態異常（CONTACT の表に足す） |
| dokunuma | どくぬま | 場に出たとき、相手の場に どくのとげまき のとげを1枚まく | ヤゴリ（ミハテ）系（隠れ） | 新 | 場に出たときの処理（とげは「どくのとげまき」と同じもの） |
| madoi_no_houshi | まどいのほうし | 接触した相手を30%でこんらんさせる | モワタケ（ミハテ）系 | 広げる | 接触の処理（こんらん） |
| sunatsumuji | すなつむじ | かぜのわざの威力1.3倍。砂あらしのダメージを受けない | カゼブクロ（ミハテ） | 広げる | wind の威力補正＋砂の無効の表 |
| hinatakabe | ひなたかべ | 晴れのとき、ぼうぎょ1.5倍 | カマクラン（ミハテ） | 広げる | 天気で能力 |
| gyouja | ぎょうじゃ | こんらん・ひるみにならない | オニッコ（ミハテ）系（隠れ） | 広げる | 「わがみち」 と 「ゆるがぬこころ」（ひるみ）を合わせる |
| atooi | あとおい | 相手が交代で出てきたターン、その相手へのわざの威力1.5倍 | ヒコロ系（隠れ） | 新 | 「このターンに出てきた」しるし（kanmon・かんもんらいめい と共通） |
| kiri_oyogi | きりおよぎ | 霧のとき、すばやさ2倍 | ハネガイ系 | 広げる | 天気ですばやさ（あまおよぎと同じ形、fog） |
| hidokei | ひどけい | 朝・昼はこうげき1.2倍、夕方・夜はぼうぎょ1.2倍 | ミハリコ系 | 新 | 時間帯で能力 |
| takuwae_kobu | たくわえこぶ | HPが半分以下になったとき、1回だけHPを1/4回復 | コブコ系 | 広げる | HPが減ったときの処理（きのみと同じ場所） |
| dokumi | どくみ | どくのわざを受けるとダメージのかわりに、とくこう+1 | ドクミ系 | 広げる | absorbs() に poison を足す |

新 16・広げる 18（計 34）。

- 新しいフックは次の 9 つにまとまる：①場に出たとき（相手のタイプを写す・能力を戻す・とげをまく・霧）、②相手が交代で出てきたとき（かんもん・あとおい・かんもんらいめい）、③攻撃を当てたあと（はくし）、④かぜのわざの前後（まわりだす）、⑤直前に味方が倒れたか（むれのきずな）、⑥戦闘の時間帯・場所（ほしあかり・てんそく・ひどけい）、⑦天気 fog（あとかたなし・きりおよぎ・いしずえ）、⑧姿の決定（すみかえ・くもがわり・しおどき・よいまち）、⑨持ち物の固定（すみかえ）。
- のこりは体験版の処理（absorbs()、天気の威力補正、接触の状態異常、ターンの終わり、しかけ）に条件を足すだけ。

---

## 6. P2 縦切りで使う 20 種

範囲：海辺の開拓村（ふるさと）→ 1番道路 → 河口の町（ハブ1）→ 2番道路 → 第 1 幕のエリア **大草原**（ノーマルの試練）。湿原・三角州の入口（干潟）も少し見せ、湿原の 1 段目をそろえておく。
レベルは VISION の試練のエース Lv14 に合わせる（大草原の野生は Lv8〜14）。

| # | id | 名前 | タイプ | 出る所 | 役 | 時間・天気 | Lv | メモ |
|---|---|---|---|---|---|---|---|---|
| 1 | mebaku | メバク | grass | 海辺の開拓村 | 最初の 3 匹 | － | 5 | － |
| 2 | hikoro | ヒコロ | fire | 海辺の開拓村 | 最初の 3 匹 | － | 5 | － |
| 3 | hariko | ハリコ | water | 海辺の開拓村 | 最初の 3 匹 | － | 5 | － |
| 4 | piichiku | ピーチク | flying | 海辺の開拓村・1番道路・大草原 | common | 朝・昼 | 2〜12 | 朝はいちばん多い |
| 5 | yadomochi | ヤドモチ | water | 海辺の開拓村の浜の岩場 | uncommon | いつでも（引き潮で多い） | 3〜6 | かいがらのすがた のみ |
| 6 | kayane | カヤネ | normal | 1番道路・2番道路 | common | 昼・夕 | 3〜9 | － |
| 7 | hashiriko | ハシリコ | bug | 1番道路・2番道路 | common | 昼 | 3〜9 | － |
| 8 | mizugomori | ミズゴモリ | bug/water | 2番道路の川・湿原の入口（浅瀬・つり） | common | いつでも | 5〜12 | － |
| 9 | shiomachi | シオマチ | water/fighting | 河口の町の岸・湿原の入口の干潟 | common | 潮で姿が変わる | 6〜14 | 満ち潮＝みず/かくとう、引き潮＝じめん/かくとう |
| 10 | hanekoma | ハネコマ | normal | 大草原 | common | いつでも（群れで出る） | 8〜13 | 群れのシンボルの中心に アシナミ（Lv16、1 回だけ）を置いてもよい |
| 11 | kazaguru | カザグル | electric | 大草原の風の道 | common | 昼（風の強い日に多い） | 8〜13 | － |
| 12 | itomaki_mihate | イトマキ | bug/flying | 大草原 | common | 朝（風の強い日に多い） | 8〜12 | ミハテの姿 |
| 13 | agehibari | アゲヒバリ | flying | 大草原 | uncommon | 昼 | 12〜14 | － |
| 14 | yuukage | ユウカゲ | bug/flying | 大草原の水辺 | uncommon | 夕方のみ | 12〜14 | 夕方の出現の見本 |
| 15 | hitsujigumo | ヒツジグモ | normal/flying | 大草原 | rare | いつでも（天気が変わる日） | 11〜14 | 姿は あおぞら・こさめ・ひざかり |
| 16 | komai | コマイ | poison | 湿原・三角州の入口 | common | 朝・昼 | 9〜13 | － |
| 17 | tobiko | トビコ★ | water | 海辺の開拓村の桟橋（つり） | common | いつでも | 3〜8 | つりざおを P2 で渡すなら |
| 18 | zazenbo | ザゼンボ★ | grass | 湿原・三角州の入口 | common | 朝・夕 | 9〜13 | － |
| 19 | sansho_mihate | サンショ★ | poison/water | 湿原・三角州の入口 | common | 雨・夜 | 9〜13 | ミハテの姿 |
| 20 | yagori_mihate | ヤゴリ★ | bug/poison | 湿原・三角州の入口（つり） | common | いつでも | 9〜13 | ミハテの姿 |

- 必須は 16 種（★なし）。★の 4 種は余裕があれば入れる（入れない場合も、表の残りで出現表は成り立つ）。
- P2 に入れる仕組み：時間帯（朝・昼・夕・夜）による出現の切り替え、潮による出現と シオマチの姿、風の強い日の出現、ヒツジグモの姿（P2 では「あおぞら」「こさめ」「ひざかり」の 3 つで足りる）、ユウカゲの「夕方に進化」。
- P2 に入れなくてよいもの：霧（fog）、地方の姿の進化（Lv24〜30 で P2 の範囲を越える）、ヤドモチの持ち物の姿（持ち物を P2 で配らないなら かいがらの姿だけ）。
- ソラツギの種族も出現表に混ぜてよい（例：ホレワン・カラスケ・ウミモウ・ビリクラ・ワタボウシ・ペッタン・ウリンボ・ヌマピョン）。図鑑の 15〜20 種には数えない。

---

## 7. 絵の作り方

### 7.1 動きをつける約 40 種

すべての種族はコードで息づかいの動きをつける。下の 40 種は AI の動画からコマを切り出して動かす（VISION §5）。選んだ理由：御三家・伝説・P2 の顔・試練のエース・乗り姿のある種族・姿の変わる種族。

| # | id | 名前 | 選んだ理由 | 動きのねらい |
|---|---|---|---|---|
| 1 | mebaku | メバク | 御三家 | 鼻先の若葉がゆれる・まばたき |
| 2 | shidabaku | シダバク | 御三家 | 背のシダがそよぐ |
| 3 | kokeyama | コケヤマ | 御三家・乗り姿 | 石積みの上の木がゆれる・ゆっくり首をふる |
| 4 | hikoro | ヒコロ | 御三家 | しっぽのけむりが立ちのぼる |
| 5 | susurou | ススロウ | 御三家 | たてがみの残り火が明滅 |
| 6 | noroshigami | ノロシガミ | 御三家・乗り姿 | けむりの柱がうねる・目が光る |
| 7 | hariko | ハリコ | 御三家 | ひれをぱたぱた・角が北へ向き直る |
| 8 | namibari | ナミバリ | 御三家 | 背の星がまたたく |
| 9 | kitaboshi | キタボシ | 御三家・乗り姿 | 角の先の星が脈打つ・尾びれ |
| 10 | piichiku | ピーチク | P2 | 口を開けて鳴く・羽ばたき |
| 11 | kayane | カヤネ | P2 | しっぽで草にぶら下がって揺れる |
| 12 | hashiriko | ハシリコ | P2 | 足ぶみして振り返る |
| 13 | mizugomori | ミズゴモリ | P2 | えらがそよぐ |
| 14 | hanekoma | ハネコマ | P2 | 跳ねる・たてがみ |
| 15 | kazaguru | カザグル | P2 | 羽根が回る・火花 |
| 16 | shiomachi | シオマチ | P2・姿 2 つ | 胸びれで構える・背びれの旗 |
| 17 | komai | コマイ | P2 | 花の帽子で舞う |
| 18 | yadomochi | ヤドモチ | P2・姿 5 つ（ふつうの姿だけ動かす） | はさみを出し入れ |
| 19 | hitsujigumo | ヒツジグモ | P2・姿 6 つ（色だけ変える） | ふわふわ浮き沈み・毛がもくもく |
| 20 | agehibari | アゲヒバリ | P2 | 空中で止まって羽ばたく |
| 21 | sorautai | ソラウタイ | 鳥の最終 | 冠羽と長い尾・歌う |
| 22 | ashinami | アシナミ | ノーマルの試練のエース・乗り姿・群れのぬし | たてがみが風になびく・前足でかく |
| 23 | bugakuhime | ブガクヒメ | どくの試練のエース | そでを返して舞う・花粉 |
| 24 | chisouryuu | チソウリュウ | じめんの試練・600 族・乗り姿 | 地層のしまが脈打つ・息 |
| 25 | kagehakari | カゲハカリ | はがねの試練のエース | 胸の日時計の影が回る |
| 26 | kyokkou | キョッコウ | こおりの試練のエース | オーロラの幕がゆらめく |
| 27 | chikaboshi | チカボシ | エスパーの試練のエース | 光る糸と羽の星座がまたたく |
| 28 | minawa | ミナワ | フェアリーの試練のエース | 羽びれで浮かぶ・泡 |
| 29 | mineoroshi | ミネオロシ | かくとうの試練のエース | しっぽが風のようにうねる・構え |
| 30 | nuritsubushi | ヌリツブシ | 敵の組織の顔 | 白い絵の具がしたたる・地図の紙がめくれる |
| 31 | zeppeki | ゼッペキ | 乗り姿（崖） | 角をふる・ひづめ |
| 32 | shinkirou | シンキロウ | 乗り姿（砂の海） | こぶの中の蜃気楼がゆらぐ |
| 33 | yukiwatari | ユキワタリ | 乗り姿（深い雪） | 首の鈴・雪をふるう |
| 34 | hyougajika | ヒョウガジカ | 乗り姿・化石 | 氷の角がきらめく・白い息 |
| 35 | yoimachi | ヨイマチ | 姿 2 つ | 夜の姿は花が光って開く |
| 36 | kenkadako | ケンカダコ | 大草原の名物 | 糸と紙のしっぽが風にはためく |
| 37 | hitoyojima | ヒトヨジマ | 伝説（霧の主） | 霧が流れる・殻の島の松がゆれる |
| 38 | ishibumi | イシブミ | 伝説（刻みの主） | 石碑の地図の線が光る |
| 39 | hoshiyomi | ホシヨミ | 準伝説 | 冠羽の尾が流れ星のよう・首の輪が回る |
| 40 | amanoseki | アマノセキ | 幻（空路の門番） | 雲のたてがみ・胸の鈴が鳴る |

- P2 で必要なのは 1〜20 番（御三家の 2・3 段目は P2 では進化しなくても、最初に作っておくと見本になる）。
- 動画は 2〜3 秒、正面の絵 1 枚から作り、8〜12 コマに切り出す。体の外形が大きく変わらない動き（息・ゆれ・光・まばたき）にして、ドット化したときに形がくずれないようにする。
- 姿の変わる種族は、ふつうの姿だけ動画から作り、ほかの姿は同じコマに色と部品の差しかえで作る。

### 7.2 絵の種の書き方（体験版と同じ決まり）

- 形：`A [大きさ・体つき] [もとの生き物] with [特徴・モチーフ]. [色]; [雰囲気].` の 1〜2 文、25〜45 語。
- 雰囲気は 1 段目 cute、2 段目 cool、最終 majestic / cool、霊や霧の種族は eerie / mysterious / ethereal から選ぶ。
- 同じ系統は**同じ色の組み合わせとモチーフ**を必ず書く（例：アカツチ系は rust red, ochre, cream bands と「地層のしま」）。進化するほど模様と大きさが増えるようにする。
- 実在の動物・植物・道具は、形と色と模様だけを具体的に書く（例：narwhal, sundial, monkshood）。**ほかの作品・キャラクター・その生き物の名前は書かない**。「in the style of 〜」「like 〜（作品名）」は書かない。全体の画風は `tools/gen/monster_art.py` の共通の指示が決める。
- 文字・記号・数字が絵に入らないよう、地図や石碑の「刻まれたもの」は pattern / engraving と書き、読める文字にしない。
- 地方の姿は、元の種族の絵の種の**形を残してタイプの色と素材を変える**（例：サンショ → 黒い背中と赤い腹）。元と見分けられることを先に確かめる。
- 姿の変わる種族は、姿ごとに 1 枚の系統シートを作る。ふつうの姿の絵の種のあとに「variant: ...」として変える所だけを書く（下の 7.3）。
- 新しい進化（分岐）は、分岐ごとに別のシートにする（`monster_art.py` の決まりどおり、たねの姿は最初の 1 枚から取る）。体験版の進化前の絵の種と色をそろえる。

### 7.3 姿ごとの絵の種（変える所だけ）

| 種族 | 姿 | variant |
|---|---|---|
| ヤドモチ | つぼ | its shell replaced by a small unglazed clay pot with a chipped rim; earthy brown tones |
| ヤドモチ | かぶと | living inside a rusty iron helmet with rivets and a broken crest; rust orange and iron grey |
| ヤドモチ | さんご | wearing a branching pink coral as its house, tiny fish around it; coral pink and white |
| ヤドモチ | びん | living in a corked glass bottle with a rolled paper inside, light refracting; clear green glass and cream |
| ヒツジグモ | ひざかり | fleece glowing warm orange like a sunset cloud, sun-shaped horns |
| ヒツジグモ | こさめ | dark grey rain-cloud fleece dripping raindrops, blue horns |
| ヒツジグモ | すなぼこり | dusty ochre fleece swirling with sand, brown horns |
| ヒツジグモ | ゆきもよい | pale blue-white fleece shedding snowflakes, icy horns |
| ヒツジグモ | あさぎり | thin misty lilac fleece fading at the edges, pearl horns |
| シオマチ | ひきしお | mud-caked skin, fins folded like arms on the mudflat, dorsal flag lowered; darker mud brown |
| ヨイマチ | はなざかり | a large glowing white moonflower fully open on top, petals trailing light, sleepy face now smiling |

### 7.4 乗り姿

乗る絵（ライドの鞍）の専用の姿を作るのは「乗」欄が ○・水上 の 10 種：コケヤマ、ノロシガミ、キタボシ（水上）、アシナミ、ゼッペキ、チソウリュウ、シンキロウ、ユキワタリ、ヒョウガジカ、アマノセキ。
それ以外の種族は共通の乗り姿（先頭の種族の小さい絵を鞍の上に置く）でよい。

---

## 8. 仕組みへのお願い（エンジンの要件）

### 8.1 番号

- `SpeciesData.num` は 1〜150 という注釈を 1〜232 に直す。新種は §2 の並びのとおり 151 から順に振る（並びは §3 のミハテ図鑑の番号とは別）。
- ミハテ図鑑の番号は `src/data/dexMihate.ts` のような別の表（id の並び）で持つ。

### 8.2 地方の姿

VISION のとおり、仕組み担当が「`forms` を広げる」か「別 id」かを決める。この文書では**別 id（`<元の id>_mihate`）をすすめる**。

- 理由：地方の姿はタイプだけでなく特性・技の範囲・進化の先・生息地・図鑑文が変わる。戦闘・技の自動生成・進化・図鑑がすべて id で動いているので、別 id にすると今のコードがそのまま使える。
- そのかわり `SpeciesData` に `regionalOf?: string`（元の id）と `formName?: string`（「ミハテのすがた」）を足し、図鑑では元と同じ番号の別の姿として並べる。`num` は元と同じ。
- 進化の先も地方の姿の id にする（`sansho_mihate` → `hanzaki_mihate`）。
- 絵は `<元の id>_mihate` の系統シートを別に作る。

### 8.3 進化の条件

今の `EvoMethod`（level / item / friendship / levelMove）に、条件を組み合わせられる形を足す：

```ts
| { to: string; level?: number; item?: string; friendship?: number; heldItem?: string;
    time?: ('morning' | 'day' | 'evening' | 'night')[]; weather?: 'rain' | 'sun' | 'sand' | 'snow' | 'fog'; area?: string }
```

- `level` があるときは「その レベル以上でレベルアップしたとき」。`level` がなく `heldItem`・`area`・`time` だけのときは「どのレベルでもレベルアップしたとき」。
- `weather` はフィールドの天気（戦闘の天気ではない）。`area` は §8.6 のエリア id（エリアの 中の 1 か所に しぼる ときは マップの id を 書く。例：ケンカダコは `hatenashi`）。
- `heldItem` で進化したら持ち物はなくなる。
- 分岐は配列の前から調べ、最初に合ったもので進化する。条件つきを前に、ふつうの `level` を最後に並べる（ヌマピョン：雨のサミダレ → Lv24 のスモウガエル）。
- 戦闘のあとの進化のときは、その戦闘があった場所・時間・天気で調べる。
- 決めたこと（第 2 幕の 実装）：`area` は コードの エリア id（`MapDef.area`・`AREA_WEATHER` の キー。雪の森は `snowforest`）。「どの レベルでも」は `{ to, levelUp: true, ...条件 }` の 形にした（持ち物の ホレワン → カギワケ・場所の ヤッコダコ → ケンカダコも これ）。`area` は マップの id でも よい（ヤッコダコ → ケンカダコは ハテナシの はら `hatenashi` で。風の道の 中だけに しぼるのは やめた）。体験版の 種族に 足す 条件つきの 進化（ミゾレコ → キョッコウ）は かならず `area` を つけるので、`area` の ない 体験版の マップでは おきない。
- 決めたこと（第 1 幕の実装）：体験版の種族から本編の種族への分岐（ホレワン・ヌマピョン・ヤッコダコ・キラセキ・クジコ・モクモク・オリコ）には `campaign: 'mihate'` も付け、ミハテの冒険の中だけで働かせる（石・天気の分岐は `area` だけでは体験版で起きてしまうため）。体験版の進化・技・しんかのきせきは今までどおり（ヤッコダコも体験版では進化しない扱い）。ヌマピョンの「雨」は雷雨（storm）も含める。ハネガイ → ミナワはフィールドの霧（fog）で調べる。

### 8.4 技

- **体験版の技の自動割り当てを変えない**ことがいちばん大事。今の `learnsets.ts` は MOVE_LIST 全体から id の種で選ぶので、技を足すと体験版の 150 種の覚える技がずれる。新しい技は `MOVES_V2` のように別の表にし、体験版の種族は今の表だけから選ぶ（または体験版の 150 種の技を一度書き出して固定する）。新種は両方の表から選ぶ。
- 専用技・ダブルの技は自動の割り当てから外し、`EXTRA` で覚えさせる。
- 新しい効果（`special` か、まとめた条件の欄）:
  - 条件つきの威力・先制・必中を 1 つの形で：`cond?: { weather?: Weather | 'fog'; time?: TimeOfDay[]; terrain?: Terrain; sideBreeze?: boolean; targetType?: TypeId; foeSwitchedIn?: boolean }` と `condPower?`（倍率）・`condPrio?`・`condAlwaysHit?`。これで 20 技ほどがまかなえる。
  - `form_type`（使う者の姿のタイプになる：むくむくぐも・よいまちのはな）
  - `random_power`（ふきつなおみくじ）、`dual_type`（ゆうれいぶね：ゴースト＋みず）
  - 決めたこと（第 1 幕の実装）：あとから足した技（`src/data/movesMihateAct1.ts`）は `extraOnly` を付けて自動の割り当てから外し、`EXTRA_V2` で覚えさせる（もうある本編の種族の覚える技がずれないように）。第 2 幕と同じ技（すなかみなり・うきしまのかげ・くろぬり・やけいしなげ・すなもぐり）は第 2 幕の定義を使う。ふきつなおみくじの威力は当たったときに 1 回ひき、AI の見積もりは平均の 90。さぐりのふりこの必中は使ったターンと次のターンの終わりまで。霧の条件（うきしまのかげの 60%・きりおよぎ）は霧が戦闘の天気に入るまで働かない。
  - かべ壊し（こおりわりのつの・ちずきざみ）、地形を消す（やきはらい）、攻撃わざで「そらそうじ」と同じく場を片づける（ちずけし）
  - 場の状態 5 ターン：`survey`（命中1.3倍）・急所+1・範囲わざ半減・毎ターン回復・交代で出た味方のすばやさ+1・ひるみ／こんらんの無効
  - 味方への支え：味方の場全体に能力変化（むれでかける）、肩代わり（くさりつなぎ）、必中＋急所（かたぐるま）、連係（つなぐいかずち）
  - 浮く状態（ふわりいと）、次のわざ必中（さぐりのふりこ）、がっちりガード の仲間（どろかべ）、じめんの相性で効くしかけ（ひびわれのち）、雪で起きる眠り（ふゆごもり）、雪をやませる（ゆきおろし）
- 決めたこと（第 2 幕の 実装）：第 2 幕の 技は 第 2 幕の 種族の 自動の 割り当てにだけ 入れ、それより 前の 本編の 種族の 覚える技を ずらさない（`learnsets.ts`）。ほかの 幕の 種族が おもに 覚えて 第 2 幕も 使う 技（すなかみなり・うきしまのかげ・くろぬり）は `movesMihateShared.ts` に 置いた（ほかの 幕と かさなったら まとめる）。ちずをひろげる・むれでかける・かたぐるま・くさりつなぎ・しるべいし・ひびわれのち は まだ（ダブル・場の 状態・しかけ）。
- 天気 `fog`（霧）を戦闘の天気に入れる（P3）。案：命中 0.9 倍（ゴースト・フェアリーのわざと、必ず当たるわざは除く）、ひだまりほう のような光を溜めるわざは溜めが要る、`sora_souji`（そらそうじ）で晴れる。強い霧のエリアでは戦闘のはじめから霧。入れるまでは、霧を条件にした効果は働かないだけで、ほかの効果はそのまま使える。
- 決めたこと（第 3 幕の 実装・`battle/engine/mihateAct3.ts`）：霧は ほかの 天気と おなじく フィールドの 天気 `fog` から そのまま 戦闘の 天気に する（「強い霧」は わけない。体験版の マップに 霧は ない）。案の とおり 命中 0.9 倍・ためが 要る・そらそうじで 晴れる に くわえ、そらもようボールは フェアリー、霧を のばす 持ち物は ない。きりのいのり・あとかたなしは 5 ターン。かんもんらいめいの「交代で 出てきた 相手」は その ターンに 場に 出た 相手（たおれた あとの くりだしを ふくむ。戦闘の はじめの 相手は ふくまない）。場の 状態 まもりのしめなわ（ひるみ・こんらんの 無効）・こころのちず（急所 +1）は シングルでも 使える。

### 8.5 特性・姿

- §5 の「新」のフック 9 つ。
- 姿の変わる種族：`SpeciesForm` に `key`・`trigger`（`'item' | 'fieldWeather' | 'tide' | 'time'`）・条件・`abilities?`・絵の id を足し、手持ちの個体に今の姿（`formKey`）を持たせる。**4 種とも戦闘の途中では姿が変わらない**（ヤドモチは持ち物を失わない、ほかは戦闘のはじめに決まる）ので、戦闘のコードは「始まったときの姿のタイプと種族値を使う」だけでよい。
  - 持ち物（ヤドモチ）：持たせた・外したときに姿を変える。
  - フィールドの天気（ヒツジグモ）：手持ちにいる状態で、晴れ・雨・砂・雪・霧のエリアに入ったら変わる。天気のないエリアでは変わらない。
  - 潮（シオマチ）：潮のあるエリアでは戦闘のはじめにその時の潮、ほかのエリアでは最後の潮のまま。
  - 時間（ヨイマチ）：戦闘のはじめの時間帯。
  - 決めたこと：ヨイマチの 姿は 出会った とき・戦闘の はじめに 決まる（`fieldFormEnv`）。ほしあかりの「洞窟」は 洞窟の マップでの トレーナー戦も `place: 'cave'` に した。
- 戦闘の情報に `timeOfDay`・`area`・`tide`・フィールドの天気を足す（今は `place` の cave / night だけ）。

### 8.6 生息地・エリア id

`Habitat` は体験版の分類（village / field ...）なので、ミハテではエリアの id を別に持ち、`habitat` は近い分類を入れておく：

| エリアのラベル | エリア id（案） | `Habitat` |
|---|---|---|
| 海辺の開拓村 | `coast_village` | beach |
| 1番道路・2番道路 | `route1` `route2` | field |
| 河口の町 | `estuary_town` | city |
| 湿原・三角州 | `marsh` | river |
| 大草原 | `prairie`（ケンカダコの 進化は マップ `hatenashi`） | field |
| 赤い峡谷 | `red_canyon` | mountain |
| 高原の交易都市 | `plateau_city` | city |
| 砂の海 | `sand_sea` | special（砂漠の分類を足すなら `desert`） |
| 雪の森 | `snow_forest`（コードでは `snowforest`） | snow |
| 地底の洞窟都市 | `undercity` | cave |
| 霧の群島 | `fog_isles` | sea |
| 天のふち高地 | `sky_rim` | sky |
| 消された島 | `erased_isle` | special |
| 天測の塔 | `star_tower` | special |
| うつろいの遺跡 | `utsuroi_ruins` | ruins |
| 海・川 | `sea_lanes` `rivers` | sea / river |

### 8.7 道具

| id（案） | 名前 | 使いみち |
|---|---|---|
| `old_pot` | ふるいつぼ | ヤドモチに持たせると つぼのすがた |
| `rusty_helm` | さびたかぶと | ヤドモチ かぶとのすがた |
| `coral_branch` | さんごのえだ | ヤドモチ さんごのすがた |
| `drift_bottle` | ながれびん | ヤドモチ びんのすがた（中の紙は測図院への手紙という話にできる） |
| `dowsing_pendulum` | さぐりのふりこ | ホレワン に持たせてレベルアップ → カギワケ |
| `fang_fossil` | きばのかせき | 復元 → コキバ |
| `antler_fossil` | おおつののかせき | 復元 → ヒラツノ |

- 化石は体験版と同じく遺跡（うつろいの遺跡）の中で見つかり、研究所で復元する。
- 進化の石は増やさない（ダイキョウ＝たそがれいし、オリフネ＝しずくいし、ミハテのボンボリ＝しもばしらいし）。

### 8.8 そのほか

- `sizes.ts`：OVERRIDE に §2 の「大きさ」欄の理由つきのもの、`BIG_FRONT` に ヒトヨジマ・イシブミ・ホシヨミ・アマノセキ と、大草原の群れのぬし（アシナミ）を足す。
- 連れ歩きの浮く種族（`follower.ts` の HOVER）に足す：ユウカゲ、ヒツジグモ、キリガ、フワイシ、ハクウンセキ、ミナワ、チカボシ、イトボシ、ハケコ、ヌリツブシ、ウツシミ、ダイキョウ、スナグモ、ケンカダコ、オリフネ、ヒトヨジマ。地方の姿は元の設定に従う（ボンボリ・ヨミアカリ・カゼブクロは元から浮く）。
- 鳴き声（`cry`）は体験版と同じく自動で作る。
- 伝説の出会い方（物語と合わせる）：ヒトヨジマ＝第 3 幕の山場（霧の群島）、イシブミ＝最後（天測の塔）、ホシヨミ＝クリア後に各地を移動（夜・晴れに出る）、アマノセキ＝クリア後の空路のイベント（配布にもできる）。準伝説のホシヨミは物語の担当が別の役に使ってもよい。

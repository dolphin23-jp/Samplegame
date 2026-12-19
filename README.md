# ソラツギ モンスターズ 〜 さとやまと そらの しま 〜

2D時代の携帯機モンスター収集RPGの手触りと、現行世代の育成・バトル設計を組み合わせた、完全オリジナルのモンスター収集RPG（個人制作。リポジトリ名は Samplegame）。

- 遊ぶ環境: iPad（GitHub Pages / PWA）
- URL: https://dolphin23-jp.github.io/Samplegame/
- 設計書: [docs/DESIGN.md](docs/DESIGN.md)／世界と物語: [docs/WORLD.md](docs/WORLD.md)／進み具合: [docs/ROADMAP.md](docs/ROADMAP.md)

ソラツギ地方の さとやまの村から旅立ち、8 つの試練、ヨイヤミ団、空に浮かぶアマツシマ、天空の塔の四天と空の王者までを めぐる。150 種のモンスター、101 のマップ、146 人のトレーナー。

## iPad で遊ぶ

1. Safari で上の URL を開く。
2. 共有ボタン →「ホーム画面に追加」。
3. ホーム画面のアイコンから起動すると、全画面で遊べる。
4. オフラインでも遊ぶなら、ホーム画面のアプリで いちど「せってい」→「この ちほうを たんまつに ほぞん」を選ぶ（曲と絵 約 35MB。はじめは 土台の 約 7MB だけを読み込み、ほかは 使うときに 取りにいく）。

操作は画面の十字キーと A／B／START／SELECT。B を押しながら歩くと走る。メニューの項目は直接タップしても選べる。Bluetooth のゲームパッドやキーボード（矢印・Z／X・Enter・Shift）も使える。

## 開発

```sh
npm install
npm run dev      # 開発サーバー
npm test         # 単体テスト（Vitest）
npm run build    # 型チェック＋ビルド（dist/）
node tools/dev/playthrough.mjs ch0   # 本物のキー入力で 序章を通しプレイ（ch1〜ch3 も同様）
```

`main` ブランチに push すると、GitHub Actions がテスト・ビルドして GitHub Pages に配信する。

## ツール

| ツール | 内容 |
|---|---|
| `tools/pixelize/pixelize.py` | 生成したモンスターの画像を、戦闘用（サイズクラスごとに 96〜224px）やシンボル用 48px のドット絵にする |
| `tools/pixelize/sheet.py` | AI が描いた素材シート（木・家・小物・歩行シートなど）を、同じ縮尺・同じパレットのドット絵に切り分ける |
| `tools/pixelize/texture.py` | 地面のテクスチャ（草・土・水）を、継ぎ目なく敷き詰められるドット絵にする |
| `tools/pixelize/build_field_assets.sh` | フィールドの素材（`public/sprites/field/`）を元画像（`art/field/raw/`）からすべて作り直す |
| `tools/audio/loopify.py` | BGM のループ点を検出し、AAC とループ位置の JSON を書き出す |
| `tools/font/build_font16.py` | DotGothic16 フォントを 16 ドットの画像と JSON に変換する |
| `tools/gen/gemini_image.py` | Gemini API で画像を生成する。月40ドルの上限を台帳で管理 |
| `tools/gen/gemini_music.py` | Gemini（Lyria）で BGM を生成する。同じ台帳で予算を管理 |
| `tools/gen/monster_art.py` | 種族データから、進化の系統ごとのモンスター画像の生成ジョブを作り、生成した画像をスプライトに切り分ける |
| `tools/pixelize/monster_sheet.py` | 系統ごとの 1 枚の画像（正面の段・背面の段）を、種族ごとのサイズクラスの大きさのスプライトに切り分けてドット化する |
| `tools/pixelize/build_monsters.sh` | モンスターの戦闘画像（正面・背面・大きい正面）を、`src/data/sizes.ts` のサイズクラスで元画像から作り直し、確認用の一覧シート（`tools/pixelize/monster_contact.py`）も作る |
| `tools/pixelize/build_follow.sh` | つれあるき（主人公の うしろを 歩く 手持ち）の小さな絵（`public/sprites/follow/`）を、戦闘の絵と同じ元画像から作り直し、一覧 `art/monsters/follow_contact.png` も作る（AI の生成は 使わない） |
| `tools/pixelize/build_more_assets.sh` | 人物・トレーナー・建物・小物・地面・戦闘背景を元画像（`art/*/raw/`）から作り直す |
| `tools/dev/mapshot.mjs` | マップ全体を、ゲームの本当の描画で 1 枚の画像に撮る（マップ作りの確認用） |
| `tools/dev/battleshot.mjs` | 野生戦・トレーナー戦を自動で動かして、場面ごとに画面を撮る |
| `tools/dev/followshot.mjs` | つれあるきを 村・家の出入り・段差・なみのり・草むらで 歩かせて 画面を撮り、場所を 確かめる（iPad よこむき） |
| `tools/dev/sizeshot.mjs` | 小さい種族と大きい種族を戦わせた画面を撮る（サイズクラスの確認用。`--ui` で図鑑・てもちなども） |
| `tools/dev/titleshot.mjs` | タイトルの スロットの 画面（つづきから・はじめから〔地方を えらぶ〕・データ）を iPad よこむきで 撮り、タッチと キーで 動くか 確かめる。出力は `tmp/title/` |
| `tools/dev/playthrough.mjs` | 本物のキー入力で通しプレイ（道は当たり判定どおりに探し、会話・選択肢・戦闘は自動）。章ごとの道すじは `tools/dev/pt/ch*.mjs`。出力は `tmp/playthrough/<章>/` |
| `tools/dev/level_curve.mts` | 物語の順に戦ったときの レベルの伸びを ためす（`npx tsx tools/dev/level_curve.mts`、バランス調整用） |
| `tools/dev/bench.mts` | ボスの 勝率を はかる（その時点で ありそうな チームと AI どうしで 何度も 戦わせる。`npx tsx tools/dev/bench.mts`、`ONLY=` `DIFF=` `SHIFT=`、証の 数で かわる 相手は `TIER=n`） |
| `tools/dev/ranked_logs.mjs` | レート戦の 個別対戦ログ（60,000 戦・PSRO 12 王者 2,640 戦）を 再生成し、コミット済みの 集計（`src/data/rankedRatings.ts`・`rankedSimStats.ts`・Wiki の `PSRO_12_MATRIX`）と 1 試合単位で 一致するかを 確かめる（`npm run ranked:logs`。データに 記録された 組み方で 回す: 完全総当たりなら 4 コアで 約 100 分、従来の 60,000 戦なら 約 4 分）。ログは リポジトリに 入れず `tmp/ranked-logs/<コミット>/` に 毎回 作る。形式は そこの `README.md`。`--inputs current` で 今の データを 入力に した 次の 世代の ログ |
| `tools/dev/ranked_variance.mts` / `tools/dev/ranked_probe.mts` | レート戦 AI の ばらつき（同じ 組み合わせの 反復）と、データの 少ない 型の ペア比較（組み込み前と 同じ 相手・シードで 比べる）。結果と 手順は `docs/ranked-sim/` |
| `tools/dev/meta_forge.mts` / `tools/dev/forge_loop.sh` | 超大規模 型発掘: 全最終進化種の 型候補（既存・変異・新型）を 段階的 ふるい落とし→新シードで 再検証→構築に 組みこみ、親構築より 強いと 確かめられた 派生構築を `src/data/rankedDiscovered.ts` に 自動追加し、完全総当たりで 再レーティングする（1 世代 約 1,000 万戦・4 コアで 半日強、再開可能）。記録は `docs/ranked-sim/forge/` |
| `tools/dev/tsrun.mjs` | ゲームのデータ（TypeScript）を JSON に書き出す（ツールから種族データなどを使うため） |

## ライセンス

- フォント DotGothic16（SIL Open Font License 1.1）: `public/fonts/DotGothic16-OFL.txt` を参照。

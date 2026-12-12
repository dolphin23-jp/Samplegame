# Samplegame

2D時代の携帯機モンスター収集RPGの手触りと、現行世代の育成・バトル設計を組み合わせた、完全オリジナルのモンスター収集RPG（個人制作）。

- 遊ぶ環境: iPad（GitHub Pages / PWA）
- URL: https://dolphin23-jp.github.io/Samplegame/
- 設計書: [docs/DESIGN.md](docs/DESIGN.md)

## iPad で遊ぶ

1. Safari で上の URL を開く。
2. 共有ボタン →「ホーム画面に追加」。
3. ホーム画面のアイコンから起動すると、全画面・オフラインで遊べる。

操作は画面の十字キーと A／B／START／SELECT。B を押しながら歩くと走る。メニューの項目は直接タップしても選べる。Bluetooth のゲームパッドやキーボード（矢印・Z／X・Enter・Shift）も使える。

## 開発

```sh
npm install
npm run dev      # 開発サーバー
npm test         # 単体テスト（Vitest）
npm run build    # 型チェック＋ビルド（dist/）
```

`main` ブランチに push すると、GitHub Actions がテスト・ビルドして GitHub Pages に配信する。

## ツール

| ツール | 内容 |
|---|---|
| `tools/pixelize/pixelize.py` | 生成した画像を 80px のドット絵（正面・背面）にする |
| `tools/audio/loopify.py` | BGM のループ点を検出し、AAC とループ位置の JSON を書き出す |
| `tools/font/build_font.py` | k8x12L フォントを画像と JSON に変換する |
| `tools/gen/gemini_image.py` | Gemini API で画像を生成する。月40ドルの上限を台帳で管理 |

## ライセンス

- フォント k8x12L: `public/fonts/k8x12-LICENSE.txt` を参照。

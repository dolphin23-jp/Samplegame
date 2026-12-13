# BGM の元データ（AI 生成）

このフォルダには、生成したままの音声（mp3）を保管する。ゲームが読むのは `public/audio/bgm/<id>.m4a` と `<id>.json`（`loopStart` / `loopEnd` 秒）。
パイロットの 3 曲（route1・route1_lyria・wild_battle）の元データは `art/pilot/bgm_raw/` にある。
本編（ミハテ地方）の曲 `mh_*.mp3` も ここに置く。指示は `jobs_mihate.json`・`jobs_mihate2.json`（Lyria。2 回目の 15 曲は 2 のほう）と `jobs_mihate_higgsfield.json`（ElevenLabs・環境音）、作り方・ループ点・費用は `docs/v2/MUSIC.md`（loopify の `--tail-ms 500` を使う）。夜のアレンジ `mh_*_night.mp3`（plains_night 以外）は生成ではなく昼の曲の混ぜ直し（`tools/audio/night_remix.py`）。

## 作り方

1. **生成**
   - Lyria 3.5（Gemini）: `python3 tools/gen/gemini_music.py art/bgm_raw/jobs_lyria.json art/bgm_raw --budget 22`。プロンプト全文は `jobs_lyria.json`。すでにある `<name>.mp3` は `--force` なしでは作り直さない（お金を二重に使わない）。
   - ElevenLabs Music v2.5（Higgsfield）: `generate_audio_batch`、model `elevenlabs_music_v2_5`、duration 80、`force_instrumental: true`。結果の URL を curl で落とした。
2. **音量をそろえる**（ループ探しの前）。ループ区間のラウドネスを、フィールド曲 -16 LUFS、戦闘曲 -15 LUFS にする。
   一定のゲインをかけ、4 倍オーバーサンプリングしたピークリミッターで -1.5 dBTP 付近に抑える。ffmpeg の `loudnorm` の dynamic モードは使わない（時間とともに音量が変わり、ループのつなぎ目で段差になるため）。
   ```
   ffmpeg -i art/bgm_raw/<id>.mp3 -af "volume=<gain>dB,aresample=176400,alimiter=limit=0.8414:attack=2:release=60:level=disabled:latency=1,aresample=44100" -ac 2 -c:a pcm_f32le <id>.wav
   ```
   `<gain>` は下の表の値。まず曲全体の音量でゲインを決めてループを探し、見つかったループ区間の音量で 0.2 dB 以上ずれていればゲインを直して探し直した。
3. **ループ**: `python3 tools/audio/loopify.py <id>.wav public/audio/bgm/<id> --min-loop M --intro-max I [--window W] --bitrate 128k`。json の `source` は元の mp3 名に直し、`model` と `loudnessTarget` を足した（ゲームは `loopStart` / `loopEnd` だけを読む）。
4. **検査**（loopify の一致度に加えて、自前の確認）
   - loopify の特徴量はフレームごとに正規化されていて**音量の違いを見ない**。そこで、ループ終点のあとに元々続いていた音と、ループ始点のあと（実際に飛ぶ先）の音を 1 秒・4 秒で比べ、音量差を確かめた（下表の「音量差」、4 秒）。
   - 同じ区間どうしで、打楽器の立ち上がり（低域・高域・全帯域）の相互相関をとり、リズムのずれがないこと（0 ms 付近が最大）を確かめた。
   - クリック（継ぎ目の波形の飛び）、ファイルの true peak、ループ区間のラウドネス、ファイルサイズ（1.5 MB 未満）。
   - 一致度が低い・音量差が大きい・リズムがずれる曲は、`--min-loop` / `--intro-max` / `--window` を振って選び直した（曲ごとのメモを参照）。
   - 追加分 2（island〜facility）では、クリックを**ゲームと同じ AAC を復号した波形**で見た。継ぎ目（終点の直前 → 始点）の 1 サンプルの飛びを、ループ区間の中の飛びの上位 1%・0.1% と比べ、6 kHz 以上のエネルギー（3 ms ごと）もループ区間の上位 1% と比べた。既存曲も同じ方法で測り（title 1.22 倍・shrine 1.52 倍・ruins 0.76 倍など）、その範囲に入ることを確かめた。
5. **ゲームでの確認**: 開発サーバーを Playwright で開き、`game.audio.playBgm(id)` のあとに読み込まれた曲（ループ点・長さ）と通信を見て、各 id が代わりの曲ではなく自分のファイルを読むことを確かめた（追加分 2）。

## 費用

- ElevenLabs Music v2.5: 80 秒 × 4 曲 = **46.52 クレジット**（1 曲 11.63）。
- Lyria 3.5: 呼び出し 16 回 × 0.5 ドル = **8.00 ドル**（単価が不明なので 1 曲 0.5 ドルで仮計上、`tools/gen/usage/gemini-2026-12.jsonl`）。うち 1 回は sky の 1 回目で、音声が返らなかった（finishReason=RECITATION、既存の曲に似すぎたとして止められた）。課金されたか分からないので安全側で計上した。
- Lyria 3.5（追加分、volcano・snow・tower・shrine）: 呼び出し 4 回 × 0.5 ドル = **2.00 ドル**。`--budget 17` で実行し、4 曲とも 1 回目で音声が返った（RECITATION なし）。island は、台帳の月合計（ほかの作業の分を含めて約 14.5 ドル）に 5 曲目を足すと 17 ドルを超えるため、ツールが送らずに止めた（課金なし）。この時点の台帳の合計は 16.52 ドル。
- Lyria 3.5（追加分 2、island・port・home・lab・shop・rival・facility）: 呼び出し 9 回 × 0.5 ドル = **4.50 ドル**（7 曲の 1 回目 3.50 ドル＋ shop と home の 2 回目 1.00 ドル）。この作業の上限は 6 ドル（月の合計が 30 ドルを超えるなら止める）で、`--budget 20.03`・`--budget 21.03` で実行した。9 回とも音声が返った（RECITATION なし）。この時点の台帳の合計は **21.02 ドル**。

## 一覧

音量は「ループ区間の積分ラウドネス（LUFS）／ファイルの true peak（dBTP）」。設定は「目標 LUFS / --min-loop / --intro-max」。音量差は「飛ぶ先 − 元々続いていた音」の 4 秒平均（dB）。

| id | 用途 | モデル | 元の長さ | ループ（開始→終了） | ループ長 | 一致度 | 音量差 | リズムのずれ | 音量 | ゲイン | サイズ | 費用 | 設定 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| trainer_battle | トレーナー戦 | ElevenLabs Music v2.5 | 80.0 秒 | 3.16 → 71.29 秒 | 68.1 秒 | 0.994 | +0.0 | 0 ms | -15.0 / -1.6 | -1.24 dB | 1.17 MB | 11.63 cr | -15 / 30 / 20 |
| leader_battle | 試練の主との戦闘 | ElevenLabs Music v2.5 | 80.0 秒 | 7.50 → 72.96 秒 | 65.5 秒 | 0.994 | +0.2 | 0 ms（±1 拍が同点） | -15.0 / -3.6 | -4.74 dB | 1.18 MB | 11.63 cr | -15 / 30 / 20 |
| rival_battle | ライバル戦 | ElevenLabs Music v2.5 | 80.0 秒 | 5.36 → 65.36 秒 | 60.0 秒 | 0.994 | -0.0 | 0 ms | -15.2 / -2.6 | -3.86 dB | 1.07 MB | 11.63 cr | -15 / 30 / 20 |
| champion_battle | チャンピオン戦（雲の上の塔の頂上） | ElevenLabs Music v2.5 | 80.0 秒 | 12.89 → 69.36 秒 | 56.5 秒 | 0.989 | -1.2 | 0 ms | -15.1 / -4.4 | -4.75 dB | 1.13 MB | 11.63 cr | -15 / 30 / 20 |
| title | タイトル | Lyria 3.5 | 90.6 秒 | 8.64 → 78.46 秒 | 69.8 秒 | 0.998 | +0.2 | 0 ms | -15.9 / -4.9 | -4.87 dB | 1.26 MB | 0.5 $ | -16 / 30 / 20 |
| town | 里山の村 | Lyria 3.5 | 89.3 秒 | 31.51 → 71.51 秒 | 40.0 秒 | 0.954 | -0.6 | 0 ms | -16.0 / -5.4 | -5.69 dB | 1.17 MB | 0.5 $ | -16 / 25 / 40 |
| city | 地方都市 | Lyria 3.5 | 97.8 秒 | 27.70 → 88.65 秒 | 61.0 秒 | 0.956 | -0.4 | 0 ms | -16.1 / -3.1 | -4.82 dB | 1.47 MB | 0.5 $ | -16 / 60 / 30 / window 5 |
| heal | 回復施設（休憩所） | Lyria 3.5 | 62.1 秒 | 19.92 → 43.92 秒 | 24.0 秒 | 0.983 | +0.1 | 0 ms | -16.0 / -4.8 | -5.37 dB | 0.73 MB | 0.5 $ | -16 / 20 / 20 |
| trial | 試練の館の中 | Lyria 3.5 | 92.8 秒 | 39.98 → 85.70 秒 | 45.7 秒 | 0.985 | -0.8 | 0 ms | -16.1 / -3.9 | -4.95 dB | 1.42 MB | 0.5 $ | -16 / 40 / 40 |
| forest | 森 | Lyria 3.5 | 98.7 秒 | 13.51 → 86.66 秒 | 73.2 秒 | 0.968 | -0.9 | 0 ms | -16.1 / -4.2 | -4.68 dB | 1.42 MB | 0.5 $ | -16 / 30 / 20 |
| cave | 洞窟・鉱山 | Lyria 3.5 | 98.3 秒 | 2.72 → 48.72 秒 | 46.0 秒 | 0.994 | -0.3 | 0 ms | -16.2 / -4.2 | -4.63 dB | 0.79 MB | 0.5 $ | -16 / 30 / 20 |
| sea | 海（船・なみのり） | Lyria 3.5 | 89.4 秒 | 23.87 → 80.60 秒 | 56.7 秒 | 0.970 | -0.2 | 0 ms | -16.1 / -4.1 | -5.17 dB | 1.32 MB | 0.5 $ | -16 / 40 / 30 |
| villain_battle | 悪の組織との戦闘 | Lyria 3.5 | 92.4 秒 | 19.88 → 61.28 秒 | 41.4 秒 | 0.997 | -0.0 | 0 ms | -15.0 / -2.7 | -2.97 dB | 1.00 MB | 0.5 $ | -15 / 30 / 20 |
| legend_battle | 伝説の天空竜との戦闘 | Lyria 3.5 | 92.2 秒 | 5.41 → 69.41 秒 | 64.0 秒 | 0.973 | +0.7 | 0 ms | -15.3 / -3.0 | -3.30 dB | 1.14 MB | 0.5 $ | -15 / 40 / 10 |
| ruins | 古代の遺跡 | Lyria 3.5 | 94.9 秒 | 13.70 → 58.35 秒 | 44.6 秒 | 0.971 | +0.8 | 0 ms | -15.9 / -4.1 | -4.38 dB | 0.96 MB | 0.5 $ | -16 / 30 / 20 |
| sky | 浮遊大陸 | Lyria 3.5 | 88.4 秒 | 37.78 → 74.70 秒 | 36.9 秒 | 0.975 | +0.3 | 6 ms | -16.1 / -4.8 | -5.10 dB | 1.22 MB | 0.5 $ ×2 | -16 / 30 / 40 |
| hq | 悪の組織のアジト | Lyria 3.5 | 87.9 秒 | 18.85 → 53.76 秒 | 34.9 秒 | 0.984 | -0.1 | 0 ms | -16.1 / -2.0 | -2.12 dB | 0.90 MB | 0.5 $ | -16 / 30 / 20（上限 -3.0 dBFS） |
| ending | エンディング（スタッフロール） | Lyria 3.5 | 119.4 秒 | 0.00 → 117.60 秒 | 117.6 秒 | —（曲全体） | — | — | -16.1 / -2.8 | -4.78 dB | 1.43 MB | 0.5 $ | -16 / 曲全体をループ（96k） |
| route2 | 道路2（中盤の道路） | Lyria 3.5 | 89.9 秒 | 5.94 → 44.58 秒 | 38.6 秒 | 0.978 | -1.1 | 0 ms | -16.1 / -3.5 | -4.10 dB | 0.73 MB | 0.5 $ | -16 / 30 / 20 |
| volcano | 火山の島（悪の組織の基地） | Lyria 3.5 | 94.1 秒 | 29.98 → 69.98 秒 | 40.0 秒 | 0.984 | -0.4 | 0 ms | -15.9 / -3.1 | -3.68 dB | 1.16 MB | 0.5 $ | -16 / 30 / 30 |
| snow | 雪の島の村・雪原 | Lyria 3.5 | 89.1 秒 | 13.49 → 52.41 秒 | 38.9 秒 | 0.968 | -0.1 | 0 ms | -16.0 / -4.1 | -4.24 dB | 0.86 MB | 0.5 $ | -16 / 30 / 20 / window 5 |
| tower | 雲の上の最後の塔 | Lyria 3.5 | 92.0 秒 | 21.64 → 61.64 秒 | 40.0 秒 | 0.995 | +0.1 | 0 ms | -16.1 / -4.4 | -4.60 dB | 1.00 MB | 0.5 $ | -16 / 30 / 30 |
| shrine | 古都（社と灯籠の夕暮れ） | Lyria 3.5 | 93.2 秒 | 28.33 → 66.64 秒 | 38.3 秒 | 0.986 | -0.1 | 0 ms | -16.0 / -3.9 | -4.42 dB | 1.08 MB | 0.5 $ | -16 / 30 / 30 / window 6 |
| island | 島の町（シオサイじま・アマツシマ） | Lyria 3.5 | 96.9 秒 | 26.77 → 66.00 秒 | 39.2 秒 | 0.992 | +0.2 | 0 ms | -16.0 / -4.6 | -4.90 dB | 1.08 MB | 0.5 $ | -16 / 30 / 30 / window 5 |
| port | 港町（ミナトし） | Lyria 3.5 | 91.4 秒 | 26.12 → 68.12 秒 | 42.0 秒 | 0.992 | +0.2 | 0 ms | -16.1 / -2.7 | -3.50 dB | 1.12 MB | 0.5 $ | -16 / 30 / 30 / window 3 |
| home | 主人公の家（シオサイの とうだい も） | Lyria 3.5 | 70.5 秒 | 13.00 → 41.24 秒 | 28.2 秒 | 0.985 | +1.1 | 0 ms | -16.1 / -4.4 | -4.80 dB | 0.67 MB | 0.5 $ ×2 | -16 / 15 / 15 / window 2 |
| lab | 博士の研究所 | Lyria 3.5 | 75.8 秒 | 29.21 → 66.86 秒 | 37.7 秒 | 0.995 | -0.1 | 0 ms | -16.0 / -4.5 | -4.70 dB | 1.10 MB | 0.5 $ | -16 / 30 / 30 |
| shop | よろずや | Lyria 3.5 | 78.4 秒 | 7.96 → 39.69 秒 | 31.7 秒 | 0.991 | +0.2 | 0 ms | -16.0 / -2.5 | -3.30 dB | 0.66 MB | 0.5 $ ×2 | -16 / 25 / 10 |
| rival | ライバルが こちらに気づいたとき（短いループ） | Lyria 3.5 | 53.8 秒 | 5.80 → 31.40 秒 | 25.6 秒 | 0.993 | +0.1 | 0 ms | -16.1 / -3.2 | -4.80 dB | 0.52 MB | 0.5 $ | -16 / 20 / 6 |
| facility | クリア後のバトル施設（まだマップは無い） | Lyria 3.5 | 87.8 秒 | 29.30 → 71.04 秒 | 41.7 秒 | 0.977 | -0.2 | 0 ms | -16.1 / -2.9 | -4.10 dB | 1.18 MB | 0.5 $ | -16 / 40 / 30 / window 3 |

- 共通: loopify の `--tail-guard 2`、クロスフェード 40 ms、AAC 128 kbps（ending だけ 96 kbps）。
- `route1_lyria`（パイロット）は、ほかの曲より約 4 dB 大きく（約 -12 LUFS、+0.5 dBTP で音割れ）、道路1 の聴き比べにも影響するので、**同じループ点のまま** -16 LUFS にそろえて作り直した（`art/pilot/bgm_raw/route1_lyria.mp3` から。ループ点・一致度は元のまま）。route1（-15.6 LUFS）と wild_battle（-16.2 LUFS）はそのまま。

## 曲ごとのメモ

- **town**: 既定の設定（30 / 20）では、1 回目の静かな主題（約 8 秒〜）と 2 回目のにぎやかな主題をつないでしまい、飛ぶ先が 5〜7 dB 小さかった（一致度 0.90）。`--intro-max 40` にして、両方とも同じ編成の区間（31.5 秒〜71.5 秒、96 BPM でちょうど 16 小節）を選んだ。
- **sea**: 既定では一致度 0.95・音量差 約 2 dB。`--min-loop 40 --intro-max 30` で 56.7 秒（26 小節）、音量差 0.9 dB 以内。
- **city**: 既定では 30.5 秒の短いループ。60 秒台の候補のうち、`--window 4`（既定）は 12 ms 早く拍が来る、`--window 2` は飛ぶ先が半拍ずれる、`--window 6/8` は小節の途中（130 拍 = 32.5 小節）でつながるので、拍が 0 ms でそろう `--window 5` を採用（60.95 秒 = 126 BPM で 32 小節）。
  一致度 0.956 は「同じ部分の少し違う編曲」に飛ぶため。より確実につながる短い候補は 25.17 → 55.65 秒（30.5 秒、一致度 0.993、`--min-loop 30 --intro-max 30`）。
- **trial**: 既定の 30.5 秒の代わりに 45.7 秒（24 小節、一致度 0.985）を採用。
- **legend_battle**: 既定の 38.4 秒（一致度 0.994）は飛ぶ先の拍が 12 ms ずれていた。64.0 秒（150 BPM で 40 小節、拍のずれ 0 ms）を採用。
- **sky**: 1 回目のプロンプトは RECITATION で止められた（音声なし）。調・拍子・楽器を変えたプロンプト（F major、6/8 のゆれ、チェレスタとオーボエ）で作り直した。ループは音量差の小さい 37.78 → 74.70 秒（`--intro-max 40`）を採用。
- **hq**: 鋭いピチカートで、AAC にすると true peak が -0.6 dBTP まで上がったので、リミッターの上限を -3.0 dBFS（limit=0.7079）にした。ループ終点の直後で音量が 7 dB 上がるが、これは曲の中の自然な盛り上がり（飛ぶ先も同じく上がる）。
- **ruins**: ループ終点の直後で 6 dB 上がるのも曲どおり（飛ぶ先との差は 1 dB 未満）。
- **ending**: ピアノ独奏から全合奏へ盛り上がって終わる曲で、途中を切り取るループ（一致度 0.93 止まり、音量差 3〜7 dB）だと最後の盛り上がりが聞けない。スタッフロール向けに**曲全体をループ**にした（`loopStart 0`、`loopEnd 117.6` 秒。最後の和音が無音まで減衰したところで切り、冒頭の約 1.4 秒の無音からピアノに戻る）。json は `"loopMode": "whole"`、一致度は null。
- **villain_battle / route2**: ループの長さが拍の数で数えると半端（103.5 拍・80.5 拍）だが、飛ぶ先と元々続く音の打楽器のアクセントは 0 ms でそろっている（曲の途中に生成のくせで半端な小節があり、毎周同じに鳴るだけ）。つなぎ目に問題はない。
- **heal**: 短いループの指定どおり 24.0 秒（80 BPM で 8 小節）。`--min-loop 20`。
- 戦闘曲（ElevenLabs 4 曲）は既定の設定でそのまま良いループが取れた（一致度 0.989〜0.994、小節単位）。
- **volcano**: 冒頭の約 8 秒は静かな導入。既定（30 / 20）は 16.14 → 56.14 秒（一致度 0.965）。`--intro-max 30` の 29.98 → 69.98 秒（120 BPM でちょうど 20 小節）を採用した。一致度 0.984、音量差 -0.4 dB、打楽器の立ち上がりは 0 ms で相関 0.93（低域 0.68・高域 0.81）と候補の中で最も良い。一致度が最も高い 41.98 → 81.98 秒（0.991）は、音量差 -0.7 dB・低域の相関 0.39 なので見送った。ループ区間は曲全体で決めたゲインのまま -15.9 LUFS（0.2 dB 以内）なので、ゲインは直していない。
- **snow**: 3/4 拍子で、実測は約 74 BPM。ループの 38.9 秒は 16 小節。既定（30 / 20）の 14.63 → 53.56 秒は、飛ぶ先の拍が 12 ms ずれていた。`--intro-max 40 --window 3` の 31.14 → 70.06 秒（一致度 0.981）は、全帯域で -6 ms・相関 0.45 と弱く、始点の前 4 秒も 1.2 dB 違う。そこで `--window 5` の 13.49 → 52.41 秒（一致度 0.968）を採用した。全帯域・高域とも 0 ms（相関 0.76・0.60）、音量差 -0.1 dB（最初の 1 秒だけ見ると -0.75 dB）。打楽器のほとんどない静かな曲なので、低域の立ち上がりは相関がとれない（0.3 前後）。
- **tower**: 既定（30 / 20）の 6.04 → 46.04 秒は一致度 0.995 だが、始点の前 4 秒と終点の前 4 秒で音量が 1.6 dB 違う。`--intro-max 30` の 21.64 → 61.64 秒（一致度 0.995）を採用した。前後とも音量差は 0.35 dB 以内、0 ms。約 90 BPM でループは 60 拍（4/4 なら 15 小節）と半端だが、低域・高域・全帯域とも立ち上がりは 0 ms でそろっている（villain_battle / route2 と同じ扱い）。合唱は「言葉のない aah のパッド」として指示したので、共通部分の最初の文を "Instrumental only, no lead vocals or lyrics." に変えた。
- **shrine**: 既定（30 / 20）の 18.04 → 56.35 秒は、飛ぶ先が最初の 1 秒で 3.0 dB 小さく、4 秒では 1.5 dB 大きい。`--window` を振り、28.33 → 66.64 秒（`--intro-max 30 --window 6`）を採用した。一致度 0.986、音量差 -0.1 dB（最初の 1 秒は +0.6 dB）、0 ms。約 75 BPM の 48 拍（4/4 で 12 小節）。
  注意: ゲインを直すと（既定のループ区間に合わせた -4.88 dB → 採用した区間では曲全体の -4.42 dB のまま）、同じ設定でも loopify の選ぶ点が変わる（`--window 5` は -4.88 dB では 28.89 → 67.19 秒・0 ms、-4.42 dB では 29.03 → 67.36 秒・-23 ms）。最終の wav で選び直して確かめた。
  継ぎ目の波形の飛びの比は 1.47 で、ほかの曲（ruins 1.25、title 1.29）より少し大きい。そこで 6 kHz 以上のエネルギーを 3 ms ごとに比べたところ、継ぎ目はループ区間の上位 1% の値の 0.37 倍だった（ruins は 0.98 倍）。クリックではない。

### 追加分 2（マップとイベントで使っているのに曲が無かった id）

- **island**: マップでは シオサイじま と アマツシマ（浮遊大陸の町）が使う（ホムラじま は volcano、ユキミじま は snow）。海の曲 sea（スチールドラムが主旋律、110 BPM）と重ならないように、主旋律をマリンバと親指ピアノ風の音にし、スチールドラムは飾りだけにした。最初の約 24 秒は楽器の少ない静かな主題で、後半より 3〜4 dB 小さい。既定（30 / 20）の 18.41 → 55.35 秒（一致度 0.909）は飛ぶ先が 3.5 dB 小さかったので、`--intro-max 30 --window 5` で楽器のそろった区間どうしをつないだ。68 拍（約 104 BPM）と半端だが、立ち上がりは低域・高域・全帯域とも 0 ms（相関 0.59・0.83・0.85）。
  AAC を復号した継ぎ目の飛びはループ区間の上位 1% の 1.30 倍（上位 0.1% の 0.82 倍）で、既存曲の範囲（title 1.22・shrine 1.52）。6 kHz 以上のエネルギーは上位 1% の 0.10 倍で、クリックではない。
- **port**: 地方都市 city（ポップ、スラップベース）と分けるため、アコーディオン風のリードとシャッフルのリズムにした（港・市場・船の汽笛）。42.0 秒は 120 BPM で 84 拍（21 小節）。0 ms・音量差 0.2 dB 以内。ほかに 17.30 → 57.30 秒（40.0 秒、一致度 0.977、0 ms）も使える。
- **home**: 1 回目を採用。Lyria の区切りは A・B・C・B・C・D で、ループは 1 回目の B＋C（85 BPM で 40 拍 = 10 小節）。2 回目の B が 1 回目より 1 dB ほど小さいので、飛ぶ先の 4 秒平均は +1.1 dB 大きい（最初の 1 秒は +0.2 dB で、継ぎ目での段差はない）。曲の終わりは D（終わりの区切り）なので、2 回目の B＋C をループにはできない。
  2 回目（88 BPM・D major、「最後まで同じ音量と編成で」と指示、home_2）は、一致度 0.950 で拍が 17 ms ずれる、または 0.940 と悪く、採用しなかった（mp3 はリポジトリに入れていない）。
- **lab**: 既定（30 / 20）の 15.60 → 53.12 秒は一致度 0.994 だが、飛ぶ先の拍が 17 ms ずれていた。`--intro-max 30` の 29.21 → 66.86 秒（102 BPM で 64 拍 = 16 小節）は 0 ms、音量差 0.2 dB 以内。
- **shop**: 2 回目を採用。1 回目（112 BPM・E-flat major のスイング）は一致度 0.954〜0.961 止まりで、飛ぶ先の拍が 17〜23 ms ずれる（ずれの小さい候補でも +6 ms・相関 0.35）。2 回目は「軽いスイングのジャズポップを一定の拍で」「最後まで同じ音量と編成で」と指示し（120 BPM・F major）、一致度 0.991、立ち上がりは 0 ms・相関 0.97〜0.98。7.96 → 39.69 秒は 121 BPM で 64 拍（16 小節）。店には短い時間しかいないので、導入の短い候補を選んだ。
- **rival**: ライバルが こちらに気づいたときの曲（`eyeBgm`）と、ライバルが出てくる場面（`s.bgm('rival')`）で鳴る。気づかれたときは曲の頭から鳴るので、頭からすぐ主題が始まるように指示し、ループの始点も 5.80 秒と早くした（`--intro-max 6`）。25.6 秒は 150 BPM でちょうど 16 小節。高域・全帯域の立ち上がりの相関 0.94。
- **facility**: クリア後のバトル施設用（まだどのマップも使っていない。`bgmFallback` は trial）。既定（30 / 20）の 15.91 → 57.65 秒は一致度 0.966・始点の前 4 秒の音量差 -1.4 dB。`--min-loop 40 --intro-max 30 --window 3` の 29.30 → 71.04 秒（138 BPM で 96 拍 = 24 小節、一致度 0.977、0 ms、音量差 0.2 dB 以内）を採用した。短くてよければ 39.82 → 67.65 秒（27.8 秒、一致度 0.991、0 ms）もある。
- **villain**（作らなかった）: ヨイヤミ団の したっぱ が こちらに気づいたときの曲は、トレーナーのデータ（`eyeBgm`）ですでに **hq** になっている。hq は「こそこそした、少しこっけいだが危ない」アジトの曲（F minor・110 BPM、ピチカートとシンセベース）で、頼まれた雰囲気（こそこそ・いたずらっぽい）と同じなので、専用曲は作らず `bgmFallback` を `villain: 'hq'` にした（以前は cave で、カネヤマこうどう の中では同じ曲が頭から鳴り直していた）。`villain` を使うのは、カネヤマこうどう で幹部シグレが出てくる場面の 1 か所だけ。
  hq の頭の約 5 秒は静かなので、気づかれてから戦闘までの数秒だと小さく聞こえる。専用の短い曲が欲しくなったら、`villain` を生成すれば `bgmFallback` は使われなくなる（したっぱ の `eyeBgm` も `villain` に変える）。

## まだ作っていない曲

- マップとイベントで使っている id で、ファイルが無いのは `villain`（上のとおり hq で鳴らす）と `route`（2ばんどうろ。`bgmFallback` で route1 が鳴る）だけ。

## プロンプト

既存の作品・会社・作曲者の名前は入れず、ジャンル・楽器・テンポ・雰囲気だけで書いた。

### ElevenLabs Music v2.5（80 秒、force_instrumental）

- **trainer_battle**: Instrumental battle music for a modern Japanese handheld RPG: a duel against another monster trainer. 155 BPM, 4/4, energetic and driving. Chiptune-orchestral hybrid sound: punchy rock drums with fast hi-hats and snare fills, galloping synth bass, a bright square-wave synth lead doubled by synth brass, fast string ostinato, orchestral hits and timpani accents. Starts instantly at full energy on the main riff, no intro. Section A in E minor with a tense, fast, memorable melody; section B lifts heroically into G major; then the A riff returns. Clean, punchy, polished mix that is never harsh. Steady tempo and energy the whole way through, no breakdown, no ritardando, no fade-out: the last bar stays at full energy as if the music continues, so it can loop seamlessly.
- **leader_battle**: Instrumental boss battle music for a modern Japanese handheld RPG: the showdown against a trial master, the strongest trainer guarding a trial hall. 165 BPM, 4/4, intense and dramatic. Powerful brass stabs and fanfares, overdriven electric guitar riffs, a sawtooth synth lead trading the melody with the guitar, fast synth arpeggios, aggressive drums with double-kick fills, pumping bass, chiptune accents. Opens directly on the full-band main riff with no intro. D minor with chromatic tension and a soaring, heroic bridge, then back to the main riff. Tight, powerful, clean mix, not harsh. Constant tempo and intensity, no breakdown, no fade-out; it ends at full power as if it continues, for seamless looping.
- **rival_battle**: Instrumental battle music for a modern Japanese handheld RPG: a cheerful, cocky rival challenges you again. Upbeat, catchy pop-rock at 160 BPM in A major with playful swagger. A memorable, whistleable synth-lead hook repeated throughout, crunchy power-chord electric guitars, funky slap bass, tight rock drums with handclaps, bright brass stabs, and a chiptune square-wave counter-melody. Starts right away on the hook with no intro; a syncopated, mischievous verse, then a chorus where the hook returns bigger and brighter. Fun, confident and energetic, with a clean, punchy mix. No tempo change, no breakdown, no fade-out; it ends at full energy as if it continues, so it can loop seamlessly.
- **champion_battle**: Instrumental final championship battle music for a modern Japanese handheld RPG, fought at the top of a tower above the clouds. Epic orchestral rock at 170 BPM, climactic and heroic. Full orchestra with soaring strings, heroic horns and trumpets, wordless choir pads, heavy rock drums with double kick, distorted guitar chugs, driving bass, shimmering synth arpeggios, and a bright lead melody with chiptune sparkle. Begins instantly at full power with no intro. C minor with dramatic tension, then a triumphant lift to E-flat major, then back to the main theme. Grand but clean mix, never harsh. Constant tempo and intensity, no breakdown, no fade-out; it ends at full power as if it continues, for seamless looping.

### Lyria 3.5

各プロンプトは「曲ごとの部分」＋「共通の部分」。送った全文は `jobs_lyria.json` にある。

- 共通（フィールド曲）: Instrumental only, no vocals. Modern Japanese handheld-RPG soundtrack style with chiptune-orchestral hybrid timbres; clean, warm, consistent mix, never harsh. Keep one steady tempo. Loop-friendly structure: at most a 2-bar intro, then main theme A, a contrasting section B, then A and B played again; no fade-out and no final ending, so the end can loop back seamlessly. Length about N seconds.
  - tower だけは合唱のパッドを使うので、最初の文を "Instrumental only, no lead vocals or lyrics." にした（ほかは同じ）。
- 共通（戦闘曲 villain_battle・legend_battle）: Instrumental only, no lead vocals or lyrics. Modern Japanese handheld-RPG battle music style with chiptune-orchestral hybrid timbres; punchy, clean mix, never harsh. Starts immediately at full energy with no intro. Keep one steady tempo and full intensity: main theme A, a contrasting section B, then A and B played again; no breakdown, no fade-out and no final ending, so the end can loop back seamlessly. Length about N seconds.
- 共通（短いループ rival）: Instrumental only, no vocals. Modern Japanese handheld-RPG soundtrack style with chiptune-orchestral hybrid timbres; punchy, clean mix, never harsh. Starts immediately on the hook with no intro. Keep one steady tempo and energy: a short 8-bar hook A and an 8-bar answer B, then A and B played again; no breakdown, no fade-out and no final ending, so the end can loop back seamlessly. Length about 45 seconds.

- **title**（N = 90）: Hopeful, grand opening title theme for a game about soaring through the sky and setting out on an adventure with monster companions. Orchestral, 112 BPM, D major. A soaring, memorable main melody on strings and French horns, sparkling glockenspiel and harp glissandi, snare rolls and timpani, warm brass chords, with a subtle bright chiptune arpeggio layered underneath. Uplifting, bright and adventurous, like wind under wings.
- **town**（N = 90）: Gentle music for a peaceful rural village surrounded by rice fields. 95 BPM, G major, warm and nostalgic, like a sunny afternoon breeze. Fingerpicked acoustic guitar, a sweet wooden flute melody, soft hand percussion and shaker, light pizzicato strings, warm bass, and a gentle square-wave chiptune harmony in the background. Relaxed, homey and friendly.
- **city**（N = 90）: Lively music for a bustling regional city. Upbeat pop at 120 BPM in F major, cheerful and confident. Funky slap bass, bright brass stabs, crisp pop drums with handclaps, electric piano chords, a catchy synth lead melody with chiptune flavor, and light string accents. Busy streets, shops and excitement, but clean and not cluttered.
- **heal**（N = 60）: Calm, soothing music for a rest house where travelers and their monster companions recover. 80 BPM, C major, gentle and comforting. A delicate music-box melody, soft warm synth pads, light celesta and harp, very soft bass. Tender, safe and peaceful. Short and simple.
- **trial**（N = 90）: Focused, determined music for the inside of a trial hall where challengers prove their skill. 128 BPM, A minor, steady and purposeful. Crisp marching snare patterns, pulsing synth arpeggios, driving bass, staccato strings, and short brass motifs that build confidence. Tense but encouraging, like a puzzle and a challenge.
- **forest**（N = 90）: Mysterious music for a deep, whispering forest. 100 BPM, E Dorian, curious and a little magical. Marimba and soft mallets, playful woodwinds (clarinet, flute, bassoon), light pizzicato, gentle shakers and wood blocks, airy pads like rustling leaves and dappled sunlight. Wondering and slightly playful rather than scary.
- **cave**（N = 90）: Echoing music for an old mine and cave. 90 BPM, D minor, tense but adventurous. Low sustained strings and a cello ostinato, dripping water-like percussion, plucked bass, echoing mallets, distant soft brass, and a reverb-soaked synth lead. Cautious exploration with a sense of discovery, not horror.
- **sea**（N = 90）: Bright, free music for sailing and surfing across a sparkling tropical sea. 110 BPM, E-flat major, wide and breezy. Steel drums carrying the melody, sweeping strings, light acoustic guitar strums, bouncy bass, conga and shaker groove, and gentle chiptune sparkles like sunlight on waves. Open, joyful and adventurous.
- **villain_battle**（N = 90）: Battle music against a shady villain gang. 155 BPM, C minor, menacing and edgy. Gritty growling synth bass, distorted electric guitar riffs, aggressive rock drums, dark brass stabs, and a sly, sinister synth lead with chiptune bite. Dangerous but catchy.
- **legend_battle**（N = 90）: Battle music against a legendary sky dragon. 150 BPM, B minor, epic and awe-inspiring. Full orchestra with thundering timpani and taiko, powerful low brass, racing strings, a heroic horn melody, a majestic wordless choir pad (aah, no words), rock drums and driving bass underneath. Majestic and overwhelming, like facing a storm.
- **ruins**（N = 90）: Mystic music for ancient ruins with glowing runes. 85 BPM, D minor pentatonic, mysterious and reverent. Koto-like plucked strings, a breathy shakuhachi-like bamboo flute, soft temple bells, deep ambient pads, and a low frame-drum pulse. Ancient secrets and quiet wonder.
- **sky**（N = 90）: Ethereal yet heroic music for a sky island drifting above a sea of clouds, the last stage of a long journey. 100 BPM in F major with a gentle swinging 6/8 lilt. Celesta and harp ripples, a solo oboe and then soaring violins carrying a warm melody, soft horn swells, airy pad synths with a slow filter sweep, light brushed drums and a soft tambourine, and a distant chiptune bell motif. Breezy, luminous and brave.
  - 1 回目（RECITATION で止められた）: Ethereal yet heroic music for a floating continent above the clouds. 105 BPM, A major, airy and majestic. Flowing harp arpeggios, lush high strings, a soft heroic horn melody, airy shimmering synth pads, light chimes, gentle drums. Wide-open sky, wind and sunlight, the feeling of a final journey.
- **hq**（N = 90）: Sneaky, menacing music for a villain gang's secret hideout. 110 BPM, F minor, tense and sly. Sneaky pizzicato strings, dark analog synth bass and pulses, ticking hi-hats, muted brass hits, and an eerie synth lead with chiptune flavor. Infiltration and suspense, a little comical but dangerous.
- **ending**（N = 120）: Emotional, nostalgic credits-roll music for the ending of the adventure. 84 BPM, C major, heartfelt and warm. Gentle solo piano states the main theme, then strings join, then the full orchestra with horns and soft drums carries the melody in a big warm statement, glowing with hope. Memories of a long journey with friends and monster companions.
- **route2**（N = 90）: Adventurous music for a mid-game road between towns. Bright pop-orchestral at 125 BPM, B-flat major, optimistic and energetic. Bouncy pop drums, walking bass, strummed acoustic guitar, a lively string and brass melody, woodwind countermelody, glockenspiel and a light chiptune lead. Momentum and fun on the open road.
- **volcano**（N = 90）: Tense music for a volcanic island. 120 BPM, E minor, hot and dangerous. Thunderous taiko drums, distorted overdriven bass, low brass swells, fast staccato strings, shakers, and a fiery synth lead. Heat, rumbling lava and determination.
- **snow**（N = 90）: Quiet, sparkling music for a small snowy island village and the wide snowfield around it. 72 BPM in a gently swaying 3/4, A major with a wondrous Lydian touch (a raised fourth). An original, tender celesta melody over twinkling glockenspiel and soft chime bells, hushed sustained strings with delicate violin harmonics, slow rippling harp, soft pizzicato bass notes, and a faint airy synth pad like cold wind; a delicate chiptune bell sparkle echoes the melody. Gentle, cold and full of quiet wonder, like snowflakes drifting under a pale winter sky.
- **tower**（N = 90、共通部分の最初の文は no lead vocals or lyrics）: Solemn, majestic music for the final tower rising above the clouds, where the strongest trainers wait at the top. 88 BPM, C minor, grand and reverent with steadily mounting tension. Sustained pipe-organ chords, a soft wordless choir pad (aah, no words), a persistent pulsing low-string ostinato, rolling timpani swells, noble French horn and trombone phrases, and high tremolo violins; a faint bright chiptune arpeggio glints above like light through the clouds. The tension comes from rising harmonies and the relentless ostinato, not from getting louder: keep the volume and instrumentation steady. Not battle music: no rock drums and no fast beat. The weight of the last climb before the final challenge.
- **shrine**（N = 90）: Calm, mysterious music for an old capital of shrines and paper lanterns at dusk. 76 BPM, E minor in a traditional Japanese in-scale (miyako-bushi) mode, a little melancholic and nostalgic. An original, unhurried melody on a breathy shakuhachi-like bamboo flute, answered by koto-like plucked strings with gentle pitch bends, a soft low string pad, and gentle percussion: light wood blocks, a small hand drum, and a distant temple-bell tone every few bars; a faint chiptune echo shadows the melody. Evening light fading over old wooden shrines as the lanterns begin to glow.
- **island**（N = 90）: Bright, breezy music for a small sunny island town with white houses, palm trees and a little harbor where the sea wind never stops. 100 BPM, A major, carefree and a little exotic, with a light, laid-back swing. A cheerful original melody on marimba and a kalimba-like thumb piano, answered by a sweet wooden flute; ukulele-like strummed chords on the off-beats, a light slide-guitar shimmer, soft steel-drum-like accents, a round warm bass, and light hand percussion (bongos, shaker, claves, soft rim clicks), with a gentle pad like a sea breeze and a playful chiptune counter-melody. Warm sand, sunlight on the water and a slow, happy afternoon.
  - 前の版（作らなかった案。sea と似すぎるので書き直した）: Relaxed, bright music for a sunny tropical beach island town. 100 BPM, A major, breezy and carefree with a light, laid-back swing. A cheerful original melody on steel-drum-like mallets, ukulele-like strummed chords, marimba and soft vibraphone accents, a round warm bass, and light percussion (bongos, shaker, claves, soft rim clicks), with a gentle pad like a sea breeze and a playful chiptune counter-melody. Palm trees, warm sand, waves on the shore and a slow, happy afternoon.
- **port**（N = 90）: Bustling, cheerful music for a busy harbor city full of ships, cranes, market stalls and seagulls. 118 BPM, B-flat major, lively and confident with a bouncy shuffle groove. A bright, original sea-shanty-flavored melody on accordion-like reeds and a light trumpet, answered by a cheeky clarinet; brisk acoustic guitar strums, a bouncy upright bass, a shuffling snare with tambourine, glockenspiel sparkles, a chiptune lead doubling the hook, and an occasional low brass swell like a distant ship horn. Salty air, crowds and trade: energetic, busy and friendly.
- **home**（N = 60）: Warm, cozy music for the hero's own house in a small country village, with breakfast on the table and morning sun through the window. 84 BPM, F major, gentle, homey and nostalgic. A simple, tender original melody on a soft felt piano, answered by a mellow clarinet; light fingerpicked nylon-string guitar, a warm round bass, soft brushed percussion, a faint music-box sparkle, and a quiet chiptune harmony in the background. Safe and comforting, the place you always come back to.
  - 2 回目（不採用、N = 75）: Warm, cozy music for the hero's own home in a small country village: a sunny kitchen, the smell of breakfast and a family that always waits for you. 88 BPM, D major, gentle and homey, softly nostalgic. A simple, singable original melody on a warm upright piano, answered by a mellow clarinet and a soft recorder-like flute; gently strummed nylon-string guitar, a round warm bass, a soft brushed snare and a light shaker on a steady beat, a faint music-box sparkle, and a quiet chiptune harmony in the background. Keep the same soft volume and instrumentation all the way through.
- **lab**（N = 75）: Curious, gentle music for a kind professor's research laboratory, full of books, gadgets and softly glowing machines. 104 BPM, C major with playful chromatic touches, inquisitive and warm. A light, bouncy original melody on pizzicato strings and bassoon, answered by flute and celesta; soft marimba and vibraphone, a ticking wood-block pulse like a clock, gentle bubbling synth arpeggios like little experiments, a warm bass, and a cute chiptune blip motif. Discovery and wonder with a hint of humor; calm, never hectic.
- **shop**（2 回目を採用、N = 75）: Light, jazzy music for a small, friendly general store that sells a bit of everything. 120 BPM, F major, a breezy, lightly swung jazz-pop groove on a steady beat, cheerful and a little playful. A catchy, bouncy original melody on vibraphone and a soft muted trumpet, with short clarinet answers; warm electric-piano chords, a round upright bass walking in steady quarter notes, tight brushed drums with a crisp hi-hat on every beat, light finger snaps, and tiny chiptune coin-like sparkles. Keep the same light volume and instrumentation all the way through. Browsing the shelves on a sunny day: easygoing, tidy and welcoming.
  - 1 回目（不採用、N = 60）: Light, jazzy music for a small, friendly general store that sells a bit of everything. 112 BPM, E-flat major, relaxed swing feel, cheerful and a little playful. An original, catchy melody on vibraphone and muted trumpet, warm electric-piano comping, a walking upright bass, brushed drums with a light swing ride cymbal, a few clarinet fills, and tiny chiptune coin-like sparkles. Browsing the shelves on a sunny day: easygoing, tidy and welcoming.
- **rival**（N = 45、共通部分は上の「短いループ」）: Short, energetic theme for the moment a cocky, cheerful rival spots you and runs over to challenge you. 150 BPM, D major, upbeat, cheeky and confident with playful swagger. A catchy, whistleable original hook on a bright square-wave chiptune lead doubled by crunchy electric guitar, punchy pop-rock drums with handclaps, bouncy slap bass, bright brass stabs, and a mischievous, syncopated answer phrase on synth brass.
- **facility**（N = 90）: Competitive, tense and driving music for a post-game battle facility, a sleek arena where the strongest trainers fight streak after streak of battles; it plays in the halls between matches. 136 BPM, F-sharp minor, focused, high-stakes and full of forward momentum. A pulsing sixteenth-note synth bass, tight drums with a steady four-on-the-floor kick, crisp snare and stadium-like claps, chugging muted electric guitar, staccato strings, bold brass stabs, and a sleek synth lead with chiptune edge carrying a determined original melody; rising arpeggios build anticipation. Keep the intensity steady with no breakdown.

/**
 * フィールドの 画面に 出す タッチの ボタンの 置き場所（ゲームの 640×360 の 座標）。右上に 縦に ならべる。
 * ボタンを ふやすときは ここに 足す（tests/fieldButtons.test.ts が 重ならないことと 画面に おさまることを 確かめる）。
 *  - menu: メニュー（せっていの「タッチだけ」の とき）
 *  - ride: のる／おりる（のりくらを もっていて、タッチで あそんでいる とき。overworld/fieldRide.ts）
 */
import { W } from '../engine/screen';

export interface ButtonRect { x: number; y: number; w: number; h: number }

export const FIELD_BUTTONS = {
  menu: { x: W - 84, y: 6, w: 78, h: 32 },
  ride: { x: W - 84, y: 44, w: 78, h: 32 },
} as const satisfies Record<string, ButtonRect>;

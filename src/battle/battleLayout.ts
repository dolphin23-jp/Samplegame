/**
 * バトル画面の 配置（640×360）と、表示の 番号（p = slot * 2 + side）の きまり。
 * 敵は右奥、味方は左手前。x は絵の左右の中央、y は絵の下端（足元）。
 * モンスターの絵の大きさは種族のサイズクラスで変わる（src/data/sizes.ts。96〜224px、どれも 1 ドット = 2px）。
 * - 敵: 足元を足場の中央にそろえる。いちばん大きい絵（高さ 176px）でも画面の上と HP の枠に かからない
 * - 味方: 背面の絵は一段大きく、下の方（ALLY_HIDE の割合）がメッセージ欄に隠れる
 */
import type { Rect } from '../engine/hits';
import { W } from '../engine/screen';
import { MSG_BOX } from '../ui/message';
import type { Side } from './engine/state';

export const ENEMY = { x: 470, y: 180 };
export const ALLY = { x: 172, y: MSG_BOX.y };
export const ALLY_HIDE = 0.1;
/** 足場（だ円）の中心と横の半径 */
export const ENEMY_PLAT = { x: ENEMY.x, y: ENEMY.y - 4, rx: 118 };
export const ALLY_PLAT = { x: ALLY.x, y: 288, rx: 136 };
const INFO_W = 276;
export const ENEMY_BOX = { x: 14, y: 16, w: INFO_W, h: 60 };
export const ALLY_BOX = { x: W - INFO_W - 12, y: 192, w: INFO_W, h: 84 };
/** 技をえらぶときの「もどる」（タップ用。味方の HP の枠と重ならない左はし） */
export const BACK_BTN = { x: MSG_BOX.x, y: MSG_BOX.y - 32, w: 70, h: 30 };
/** ランク戦（見せ合い 6 体あり）の「あいて6たい」確認ボタン（コマンド画面・わざ選択画面） */
export const INTEL_BTN_CMD = { x: MSG_BOX.x, y: MSG_BOX.y - 32, w: 116, h: 30 };
export const INTEL_BTN_MOVES = { x: BACK_BTN.x + BACK_BTN.w + 6, y: MSG_BOX.y - 32, w: 116, h: 30 };
export const CMD_BOX = { x: W - 266, y: MSG_BOX.y, w: 262, h: MSG_BOX.h };
/**
 * ダブルの 配置。絵の 大きさは シングルと 同じ（1 ドット = 2px。拡大縮小は しない）ので、2 体を 横に ならべる。
 * slot 0 が 左、slot 1 が 右。右の 敵・右の 味方は すこし 奥（上）に 立つ。HP の 窓は 小さく 2 つずつ
 * （敵は 左上、味方は 右下。上が slot 0）。
 * 味方の 背中の 絵は 大きい（L〜XXL で 横 192〜224px）ので、2 体の あいだを 184px あけ、シングルより 下の方を 多く
 * メッセージ欄に かくす（D_ALLY_HIDE）。大きい 2 体でも 重なりは 絵の 端だけで、右の 味方の 頭が 相手に かかりにくい。
 */
export const D_ENEMY = [{ x: 404, y: 188 }, { x: 552, y: 174 }];
export const D_ALLY = [{ x: 88, y: MSG_BOX.y }, { x: 272, y: MSG_BOX.y - 8 }];
/** ダブルの 味方の 絵の 下の方が メッセージ欄に かくれる 割合 */
export const D_ALLY_HIDE = 0.16;
export const D_ENEMY_RX = 80;
export const D_ALLY_RX = 92;
export const D_BOX_W = 232;
const D_BOX_H = 44;
/** ダブルの HP の 窓（味方の 下の 窓は メッセージ欄の すぐ上まで） */
export function dBox(side: Side, slot: number): Rect {
  return side === 1
    ? { x: 10, y: 6 + slot * (D_BOX_H + 2), w: D_BOX_W, h: D_BOX_H }
    : { x: W - D_BOX_W - 8, y: MSG_BOX.y - 2 * D_BOX_H - 2 + slot * (D_BOX_H + 2), w: D_BOX_W, h: D_BOX_H };
}
/** 相手の 手持ちの 数（カプセルの 列）の 中心の 高さ（ダブル） */
export const D_BALLS_Y = 6 + 2 * (D_BOX_H + 2) + 8;
/** 奥から 描く 順（表示の 番号） */
export const DRAW_ORDER = [3, 1, 2, 0];
/** ようすの窓を 左右で めぐる 順（あいて → みかた） */
export const INFO_ORDER = [1, 3, 0, 2];
/** 表示の 番号（slot * 2 + side。シングルは side と おなじ） */
export const posOf = (side: Side, slot = 0): number => slot * 2 + side;
export const sideOf = (p: number): Side => (p & 1) as Side;
export const slotOf = (p: number): number => p >> 1;
export const evPos = (e: { side: Side; slot?: number }): number => posOf(e.side, e.slot ?? 0);

/** コマンド（たたかう・バッグ・モンスター・にげる）の ボタン（2×2） */
export function cmdRect(i: number): Rect {
  return { x: CMD_BOX.x + 4 + (i % 2) * 129, y: CMD_BOX.y + 4 + Math.floor(i / 2) * 34, w: 125, h: 32 };
}

/** わざの ボタン（2×2） */
export function moveRect(i: number): Rect {
  return { x: MSG_BOX.x + 4 + (i % 2) * 313, y: MSG_BOX.y + 4 + Math.floor(i / 2) * 34, w: 309, h: 32 };
}

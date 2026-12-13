/**
 * あずかりや（docs/v2/FEATURES.md §7）。いまは セーブに のせる 形だけ。
 */
import type { Monster } from './monster';

export interface DaycareSave {
  /** あずけている モンスター（2 匹まで。1 匹目の 種族の いちばん 前の 進化前が タマゴに なる） */
  mons: Monster[];
  /** タマゴの 判定までの 歩数（256 歩ごと） */
  steps: number;
  /** タマゴが できて 受けとりを まっている */
  egg: boolean;
}

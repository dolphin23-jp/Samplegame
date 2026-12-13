/**
 * お金の きゅうさい（どの 段階でも お金が 尽きて 進めなく ならないように）。
 *  1. 野生の モンスターを たおすと 少し ひろえる（どこでも くりかえし かせげる）。
 *  2. 全滅しても 半分より 多くは おとさない。さいごの 500 リンは のこる。
 *  3. いこいのいえで 1 日 1 回、お金が 少ない・カプセルが 少ない ときに 係の 人が たすけて くれる。
 * むずかしさの 設定に かかわらず 同じ（たたかいの むずかしさと お金の つらさを わける）。
 */
import { ITEMS } from '../data/items';
import type { SaveData } from '../save/save';

/** 野生 1 匹あたり レベル × これ だけ ひろう（おまもりこばん で 2 倍） */
export const WILD_PRIZE_PER_LEVEL = 5;

export function wildPrize(levels: number[], doubled: boolean): number {
  const sum = levels.reduce((a, l) => a + Math.max(1, l) * WILD_PRIZE_PER_LEVEL, 0);
  return doubled ? sum * 2 : sum;
}

/** 全滅で のこる お金（これより 下には へらない） */
export const WHITEOUT_KEEP = 500;

/** 全滅で おとす お金。もとの 式（先頭の レベル × 証の数の 倍率）を、半分と「のこす 500」で おさえる */
export function whiteoutLoss(money: number, topLevel: number, badges: number): number {
  const mult = [8, 16, 24, 36, 48, 64, 80, 100, 120][Math.min(8, Math.max(0, badges))];
  return Math.max(0, Math.min(topLevel * mult, Math.floor(money / 2), money - WHITEOUT_KEEP));
}

/** いこいのいえの たすけで ここまで お金を もどす（証が ふえるほど 物の 値段が 上がるので 少し ふやす） */
export function reliefFloor(badges: number): number {
  return 1500 + 500 * Math.max(0, badges);
}

/** カプセルが これより 少ないとき、ここまで もらえる */
export const RELIEF_CAPSULES_BELOW = 3;
export const RELIEF_CAPSULES_TO = 5;

/** その日に もう たすけて もらったかを おぼえる 変数（save.vars） */
export const RELIEF_DAY_VAR = 'relief_day';

export interface Relief { money: number; capsules: number }

/** モンスターを つかまえる 道具の 数（カプセルの 種類 ぜんぶ） */
export function ballCount(s: SaveData): number {
  return Object.entries(s.bag).reduce((a, [id, n]) => a + (ITEMS[id]?.ball ? n : 0), 0);
}

/**
 * きょう たすけて もらえる もの。day は とけいの 日（ゲームの とけい なら ゲームの 日、ほんものの とけい なら 日付の 番号）。
 * いらない とき・きょう もう もらった ときは null。
 */
export function reliefFor(s: SaveData, day: number): Relief | null {
  if ((s.vars[RELIEF_DAY_VAR] ?? -1) === day + 1) return null; // 0 を「まだ」と 区別するため +1 で しまう
  const floor = reliefFloor(s.badges.length);
  const money = s.money < floor ? floor - s.money : 0;
  const balls = ballCount(s);
  const capsules = balls < RELIEF_CAPSULES_BELOW ? RELIEF_CAPSULES_TO - balls : 0;
  if (money <= 0 && capsules <= 0) return null;
  return { money, capsules };
}

export function markRelief(s: SaveData, day: number): void {
  s.vars[RELIEF_DAY_VAR] = day + 1;
}

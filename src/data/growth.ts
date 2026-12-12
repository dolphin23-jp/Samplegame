/** 成長曲線（レベル n に必要な累計経験値）と、倒したときにもらえる経験値（第 5 世代式のレベル差補正）。 */
import type { Growth } from './schema';

export const MAX_LEVEL = 100;

export function expForLevel(g: Growth, n: number): number {
  if (n <= 1) return 0;
  const n3 = n ** 3;
  switch (g) {
    case 'fast': return Math.floor((4 * n3) / 5);
    case 'medium_fast': return n3;
    case 'medium_slow': return Math.max(0, Math.floor((6 / 5) * n3 - 15 * n * n + 100 * n - 140));
    case 'slow': return Math.floor((5 * n3) / 4);
    case 'erratic':
      if (n <= 50) return Math.floor((n3 * (100 - n)) / 50);
      if (n <= 68) return Math.floor((n3 * (150 - n)) / 100);
      if (n <= 98) return Math.floor((n3 * Math.floor((1911 - 10 * n) / 3)) / 500);
      return Math.floor((n3 * (160 - n)) / 100);
    case 'fluctuating':
      if (n <= 15) return Math.floor((n3 * (Math.floor((n + 1) / 3) + 24)) / 50);
      if (n <= 36) return Math.floor((n3 * (n + 14)) / 50);
      return Math.floor((n3 * (Math.floor(n / 2) + 32)) / 50);
  }
}

/** 経験値の量からレベルを求める */
export function levelForExp(g: Growth, exp: number): number {
  let lv = 1;
  while (lv < MAX_LEVEL && expForLevel(g, lv + 1) <= exp) lv++;
  return lv;
}

/**
 * 倒した相手 1 匹ぶんの経験値（第 5 世代式のレベル差補正）。
 * base: 相手の基礎経験値、foeLv: 相手のレベル、myLv: 自分のレベル、share: 戦っていない仲間は 0.5
 * トレーナー戦の 1.5 倍は つけない（新しい世代と同じ）。がくしゅうのわ が つねに オンでも
 * 試練の主と ほぼ同じレベルで 着くように するため（docs/WORLD.md §4 の レベルの目安と 合わせて ある）。
 */
export function expGain(base: number, foeLv: number, myLv: number, opts: { share?: number; lucky?: boolean } = {}): number {
  const a = (base * foeLv) / 5;
  const scale = Math.pow((2 * foeLv + 10) / (foeLv + myLv + 10), 2.5);
  let exp = Math.floor(a * scale) + 1;
  if (opts.lucky) exp = Math.floor(exp * 1.5);
  if (opts.share !== undefined) exp = Math.max(1, Math.floor(exp * opts.share));
  return exp;
}

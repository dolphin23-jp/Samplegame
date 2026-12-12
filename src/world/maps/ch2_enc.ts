/**
 * 2 章の出現表（species.ts の habitat / rarity と docs/WORLD.md §4 のレベルに合わせる）。
 * 進化後の姿は進化レベル以上にだけ出す。
 */
import type { EncSlot, Encounters } from '../types';

const e = (species: string, min: number, max: number, weight: number): EncSlot => ({ species, min, max, weight });

/** 海の表（5ばん → 6ばん → ユキミで少しずつ強く） */
const sea5: EncSlot[] = [
  e('umimou', 26, 31, 28), e('birikura', 26, 29, 22), e('dengasa', 30, 31, 6), e('gangaze', 27, 31, 16),
  e('ikariika', 27, 31, 14), e('tsurugiuo', 28, 31, 6), e('tamategame', 28, 31, 5), e('shiokaze', 29, 31, 3),
];
const sea6: EncSlot[] = [
  e('dengasa', 31, 36, 22), e('ikariika', 31, 36, 20), e('gangaze', 31, 36, 20), e('tsurugiuo', 32, 36, 12),
  e('tamategame', 32, 36, 8), e('sangohime', 32, 36, 8), e('shiokaze', 32, 36, 6), e('ankoro', 33, 36, 4),
];

export const ENC: Record<string, Encounters> = {
  route4: {
    grass: [
      e('numapyon', 20, 23, 20), e('yagori', 20, 24, 16), e('chikari', 20, 21, 8), e('hikarimai', 22, 25, 12),
      e('tsumujidori', 20, 24, 14), e('birisuzume', 21, 24, 12), e('watagumo', 20, 24, 12), e('mizusashi', 22, 25, 6),
    ],
    water: [e('sansho', 22, 27, 45), e('numapyon', 22, 23, 22), e('sumougaeru', 24, 27, 13), e('mizusashi', 23, 27, 20)],
  },
  minato: {
    grass: [
      e('dontsuku', 20, 24, 22), e('karasuke', 20, 24, 16), e('komaneki', 20, 23, 14), e('kosodoro', 21, 24, 12),
      e('birisuzume', 21, 25, 12), e('oriko', 21, 24, 10), e('yakkodako', 22, 25, 8), e('toudaimori', 23, 25, 6),
    ],
    water: [e('umimou', 24, 28, 35), e('birikura', 24, 28, 30), e('ikariika', 25, 28, 20), e('gangaze', 25, 28, 15)],
  },
  sea_route5: {
    water: sea5,
    grass: [
      e('horafuki', 26, 30, 30), e('birikura', 26, 29, 20), e('umimou', 26, 30, 20), e('pachibi', 26, 30, 15),
      e('gangaze', 27, 30, 10), e('toudaimori', 28, 30, 5),
    ],
  },
  shiosai: {
    grass: [
      e('horafuki', 27, 31, 28), e('umimou', 27, 31, 22), e('pachibi', 27, 31, 18), e('birikura', 27, 29, 14),
      e('toudaimori', 29, 31, 10), e('tamategame', 29, 31, 8),
    ],
    water: sea5,
  },
  sea_route6: { water: sea6 },
  homura: {
    cave: [
      e('sumikoro', 31, 35, 24), e('kokeri', 31, 35, 22), e('pachibi', 31, 34, 18), e('yunohana', 32, 36, 12),
      e('okibi', 32, 36, 10), e('hikeri', 32, 36, 8), e('pokapii', 31, 34, 6),
    ],
    water: sea6,
  },
  volcano_base: {
    cave: [
      e('sumikoro', 32, 35, 25), e('kokeri', 32, 35, 20), e('yunohana', 33, 36, 15), e('okibi', 32, 36, 12),
      e('hikeri', 32, 36, 10), e('kiraseki', 32, 35, 10), e('torokkon', 33, 36, 8),
    ],
  },
  yukimi: {
    grass: [
      e('shimozaru', 33, 37, 22), e('fukumochi', 33, 37, 22), e('mizoreko', 33, 37, 18), e('ginyoku', 34, 38, 10),
      e('tsuraragi', 35, 38, 10), e('kamakuran', 35, 38, 10), e('fubukimashira', 36, 40, 5), e('furappe', 37, 40, 3),
    ],
    water: [
      e('dengasa', 33, 38, 20), e('ikariika', 33, 38, 20), e('gangaze', 33, 38, 18), e('tsurugiuo', 34, 38, 14),
      e('sangohime', 34, 38, 12), e('shiokaze', 35, 38, 8), e('tamategame', 34, 38, 4), e('ankoro', 35, 38, 4),
    ],
  },
  yukimi_cave: {
    cave: [
      e('tsuraragi', 35, 40, 25), e('shimozaru', 35, 39, 15), e('fukumochi', 35, 39, 15), e('mizoreko', 35, 39, 15),
      e('koumorigasa', 35, 39, 10), e('kiraseki', 35, 38, 10), e('ginyoku', 36, 40, 10),
    ],
  },
};

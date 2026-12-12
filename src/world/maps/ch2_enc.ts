/**
 * 2 章の出現表（species.ts の habitat / rarity と docs/WORLD.md §4 のレベルに合わせる）。
 * 進化後の姿は進化レベル以上にだけ出す。
 */
import type { EncSlot, Encounters } from '../types';

const e = (species: string, min: number, max: number, weight: number): EncSlot => ({ species, min, max, weight });

/** 海の表（5ばん → 6ばん → ユキミで少しずつ強く） */
const sea5: EncSlot[] = [
  e('umimou', 31, 31, 14), e('sangohime', 36, 41, 14), e('dengasa', 36, 39, 22), e('dengasa', 40, 41, 6), e('gangaze', 37, 41, 16),
  e('ikariika', 37, 41, 14), e('tsurugiuo', 38, 41, 6), e('tamategame', 38, 41, 5), e('shiokaze', 39, 41, 3),
];
const sea6: EncSlot[] = [
  e('dengasa', 40, 45, 22), e('ikariika', 40, 45, 20), e('gangaze', 40, 45, 20), e('tsurugiuo', 41, 45, 12),
  e('tamategame', 41, 45, 8), e('sangohime', 41, 45, 8), e('shiokaze', 41, 45, 6), e('ankoro', 29, 29, 2), e('yamianko', 42, 45, 2),
];

export const ENC: Record<string, Encounters> = {
  route4: {
    grass: [
      e('sumougaeru', 27, 30, 20), e('yagori', 27, 29, 16), e('hikarimai', 27, 28, 8), e('hikarimai', 29, 32, 12),
      e('tsumujidori', 27, 31, 14), e('birisuzume', 28, 31, 12), e('watagumo', 27, 31, 12), e('mizusashi', 29, 32, 6),
    ],
    water: [e('sansho', 29, 29, 45), e('sumougaeru', 30, 31, 22), e('sumougaeru', 32, 35, 13), e('mizusashi', 31, 35, 20)],
  },
  minato: {
    grass: [
      e('dontsuku', 27, 29, 22), e('karasuke', 27, 29, 16), e('komaneki', 27, 30, 14), e('kosodoro', 28, 29, 12),
      e('birisuzume', 28, 32, 12), e('oriko', 28, 31, 10), e('yakkodako', 29, 32, 8), e('toudaimori', 30, 32, 6),
    ],
    water: [e('umimou', 31, 31, 35), e('birikura', 29, 29, 30), e('ikariika', 34, 37, 20), e('gangaze', 34, 37, 15)],
  },
  sea_route5: {
    water: sea5,
    grass: [
      e('horafuki', 36, 40, 30), e('birikura', 29, 29, 20), e('umimou', 31, 31, 10), e('sangohime', 36, 40, 10), e('pachibi', 31, 31, 7), e('tamahanabi', 36, 40, 8),
      e('gangaze', 37, 40, 10), e('toudaimori', 38, 40, 5),
    ],
  },
  shiosai: {
    grass: [
      e('horafuki', 37, 41, 28), e('umimou', 31, 31, 11), e('sangohime', 37, 41, 11), e('pachibi', 31, 31, 9), e('tamahanabi', 37, 41, 9), e('dengasa', 37, 39, 14),
      e('toudaimori', 39, 41, 10), e('tamategame', 39, 41, 8),
    ],
    water: sea5,
  },
  sea_route6: { water: sea6 },
  homura: {
    cave: [
      e('sumikoro', 31, 31, 24), e('kokeri', 31, 31, 22), e('pachibi', 31, 31, 9), e('tamahanabi', 40, 43, 9), e('yunohana', 41, 45, 12),
      e('okibi', 41, 45, 10), e('hikeri', 41, 45, 8), e('pokapii', 33, 33, 3), e('yuagari', 40, 43, 3),
    ],
    water: sea6,
  },
  volcano_base: {
    cave: [
      e('okibi', 45, 48, 25), e('hikeri', 45, 48, 20), e('yunohana', 46, 49, 15), e('okibi', 45, 49, 12),
      e('hikeri', 45, 49, 10), e('kiraseki', 37, 37, 5), e('raiseki', 45, 48, 5), e('torokkon', 46, 49, 8),
    ],
  },
  yukimi: {
    grass: [
      e('shimozaru', 33, 33, 11), e('fubukimashira', 48, 52, 11), e('fukumochi', 31, 31, 22), e('mizoreko', 48, 52, 18), e('ginyoku', 49, 53, 10),
      e('tsuraragi', 50, 53, 10), e('kamakuran', 50, 53, 10), e('fubukimashira', 51, 55, 5), e('furappe', 52, 55, 3),
    ],
    water: [
      e('dengasa', 48, 53, 20), e('ikariika', 48, 53, 20), e('gangaze', 48, 53, 18), e('tsurugiuo', 49, 53, 14),
      e('sangohime', 49, 53, 12), e('shiokaze', 50, 53, 8), e('tamategame', 49, 53, 4), e('ankoro', 29, 29, 2), e('yamianko', 50, 53, 2),
    ],
  },
  yukimi_cave: {
    cave: [
      e('tsuraragi', 50, 55, 25), e('shimozaru', 33, 33, 7), e('fubukimashira', 50, 54, 8), e('ginyoku', 50, 54, 15), e('mizoreko', 50, 54, 15),
      e('koumorigasa', 50, 54, 10), e('kiraseki', 37, 37, 5), e('raiseki', 50, 53, 5), e('ginyoku', 51, 55, 10),
    ],
  },
};

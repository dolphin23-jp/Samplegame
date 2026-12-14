/**
 * 野生の モンスターが たまに 持っている 道具（ミハテの 旅だけ。docs/v2/FEATURES.md §9）。
 * つかまえると その 道具も ついてくる。図鑑の 調査レベル 4 で「たまに もつ どうぐ」に 出る。
 * 種族ごとの 表は まだ なく、1 つめの タイプで きめる（WILD_ITEM_CHANCE の 確率）。
 */
import type { SpeciesData } from '../data/schema';
import type { TypeId } from '../data/types';

export const WILD_ITEM_CHANCE = 0.05;

const BY_TYPE: Record<TypeId, string> = {
  normal: 'bite_berry', fire: 'cure_frz', water: 'clear_berry', grass: 'full_berry', electric: 'cure_par', ice: 'cure_brn',
  fighting: 'x_atk', poison: 'cure_psn', ground: 'stay_stone', flying: 'x_spe', psychic: 'cure_slp', bug: 'bite_berry',
  rock: 'stay_stone', ghost: 'cure_all', dragon: 'drop_m', dark: 'x_def', steel: 'stay_stone', fairy: 'full_berry',
};

/** その 種族が たまに 持つ 道具 */
export function wildItemOf(s: Pick<SpeciesData, 'types'>): string {
  return BY_TYPE[s.types[0]] ?? 'bite_berry';
}

/** 野生の 1 匹に 持たせる 道具（なければ null） */
export function rollWildItem(s: Pick<SpeciesData, 'types'>, rng: () => number = Math.random): string | null {
  return rng() < WILD_ITEM_CHANCE ? wildItemOf(s) : null;
}

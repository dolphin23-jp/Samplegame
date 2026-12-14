/**
 * クリア後 B の 手持ちの 作りかた（本気の 型）。努力値は 種族の 戦いかた（style）で きめ、技は 書いた 技を 先に、
 * のこりを その レベルで おぼえて いる 技で うめる（いつも 4 つ。書いた 技は tests/postgameB.test.ts が おぼえられるか みる）。
 */
import { SPECIES } from '../../../data/species';
import { movesAtLevel } from '../../../data/learnsets';
import type { TrainerMon } from '../../types';

export interface MonOpts {
  moves?: string[];
  item?: string;
}

/** 本気の 1 匹（努力値 252・252・4、性格は 戦いかた から） */
export function strong(species: string, level: number, o: MonOpts = {}): TrainerMon {
  const s = SPECIES[species];
  const special = s?.style === 'special' || (s && s.style !== 'physical' && s.base[3] > s.base[1]);
  const natural = s ? movesAtLevel(s, level) : [];
  const moves = [...new Set([...(o.moves ?? []), ...natural.slice().reverse()])].slice(0, 4);
  return {
    species, level, moves,
    evs: special ? { hp: 4, spa: 252, spe: 252 } : { hp: 4, atk: 252, spe: 252 },
    nature: special ? 'ひかえめ' : 'いじっぱり',
    ...(o.item ? { item: o.item } : {}),
  };
}

/** ふつうの 1 匹（技は その レベルで おぼえて いる もの） */
export const plain = (species: string, level: number): TrainerMon => ({ species, level });

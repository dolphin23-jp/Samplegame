/** 性格 25 種（名前は一般的な言葉なのでそのまま使う）。up/down が null のものは無補正。 */
import type { StatKey } from './schema';

export interface Nature { id: string; name: string; up: StatKey | null; down: StatKey | null }

const N = (name: string, up: StatKey | null, down: StatKey | null): Nature => ({ id: name, name, up, down });

export const NATURES: Nature[] = [
  N('がんばりや', null, null), N('さみしがり', 'atk', 'def'), N('ゆうかん', 'atk', 'spe'), N('いじっぱり', 'atk', 'spa'), N('やんちゃ', 'atk', 'spd'),
  N('ずぶとい', 'def', 'atk'), N('すなお', null, null), N('のんき', 'def', 'spe'), N('わんぱく', 'def', 'spa'), N('のうてんき', 'def', 'spd'),
  N('おくびょう', 'spe', 'atk'), N('せっかち', 'spe', 'def'), N('まじめ', null, null), N('ようき', 'spe', 'spa'), N('むじゃき', 'spe', 'spd'),
  N('ひかえめ', 'spa', 'atk'), N('おっとり', 'spa', 'def'), N('れいせい', 'spa', 'spe'), N('てれや', null, null), N('うっかりや', 'spa', 'spd'),
  N('おだやか', 'spd', 'atk'), N('おとなしい', 'spd', 'def'), N('なまいき', 'spd', 'spe'), N('しんちょう', 'spd', 'spa'), N('きまぐれ', null, null),
];

export function natureMod(n: Nature, s: StatKey): number {
  return n.up === s ? 1.1 : n.down === s ? 0.9 : 1;
}

export const NATURE_BY_ID: Record<string, Nature> = Object.fromEntries(NATURES.map((n) => [n.id, n]));

/**
 * Q29 わたしぶねの いた の 3 だんめ（docs/v2/STORY.md §7）: わたしの きたの ふち（8,3）に もぐりめんで もぐると
 * かわぞこ（watashi_kawazoko）。そこに わたしぶねの なふだ（fune_nafuda）。依頼は chuuban/quests.ts の Q29。
 */
import type { MapDef } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import type { MapPatch } from '../postgame2/patch';

export const KAWAZOKO = 'watashi_kawazoko';
/** わたしの ふかい ふち（川の 中。うきぐで 行って もぐる） */
export const WATASHI_FUCHI = { x: 8, y: 3 };

function rows(): string[] {
  const g = new Grid(14, 10, 'X');
  g.rect(1, 1, 12, 8, 's');
  for (const [x, y] of [[2, 2], [11, 7], [4, 7], [12, 2], [7, 1]]) g.set(x, y, 'o');
  return g.rows();
}

export const KAWAZOKO_MAP: MapDef = {
  id: KAWAZOKO, name: 'わたしの かわぞこ', theme: 'cave', bgm: 'mh_watashi', underwater: true, area: 'hub1',
  rows: rows(),
  objects: [
    item(KAWAZOKO, 1, 10, 3, 'fune_nafuda'),
    item(KAWAZOKO, 2, 3, 6, 'dive_capsule', { count: 2 }),
    item(KAWAZOKO, 3, 11, 5, 'pp_drop', { hidden: true }),
    prop('boat', 8, 6),
    sign(5, 2, 'ひかりの さす ところで しらべると\nうきあがれる。', { style: 'post' }),
  ],
  entries: { drop: { x: 6, y: 4, facing: 'down' } },
  dives: [{ x: 6, y: 4, to: 'watashi', entry: 'from_kawazoko', up: true }],
};

export const WATASHI_IRAI_PATCHES: MapPatch[] = [
  {
    map: 'watashi',
    cells: [{ ...WATASHI_FUCHI, ch: 'W' }],
    dives: [{ ...WATASHI_FUCHI, to: KAWAZOKO, entry: 'drop' }],
    entries: { from_kawazoko: { ...WATASHI_FUCHI, facing: 'down' } },
  },
];

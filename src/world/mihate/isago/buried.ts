/**
 * うもれた くら（`isago_buried`。12×10。docs/v2/WORLD.md §4.9。Q41）。
 * すなあらしの あとに だけ イサゴの うみの 南東の おかに とびらが でる（isago.ts）。
 * 旧測図隊の にもつ おきば。はいると Q41 の しらべが おわる。
 */
import type { MapDef } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid } from '../hatenashi/grid';
import { IS } from './flags';

const M = 'isago_buried';

function rows(): string[] {
  const g = new Grid(12, 10, 'X');
  g.rect(1, 1, 10, 8, 'p');
  g.rect(4, 9, 2, 1, 'p');
  g.set(1, 1, 's').set(2, 1, 's').set(10, 8, 's').set(9, 8, 's').set(10, 7, 's');
  return g.rows();
}

export const BURIED_ROOM: MapDef = {
  id: M, name: 'うもれた くら', theme: 'ruins', area: 'desert', indoor: true, bgm: 'mh_mystery',
  rows: rows(),
  objects: [
    prop('crate', 2, 3), prop('crate', 3, 3), prop('barrel', 8, 2), prop('crate', 9, 2), prop('shelf_goods', 6, 1, { w: 2 }),
    sign(4, 1, 'はこに ほりこまれた しるし。\nわかれた なかま への にもつ……\n「つぎの しまで あおう」', { style: 'none' }),
    sign(8, 5, 'すなを かぶった ちずの きれはし。\nにしの はての しまに しるしが ある。', { style: 'none' }),
    item(M, 1, 2, 6, 'sun_stone'),
    item(M, 2, 9, 6, 'pp_spring', { hidden: true }),
    item(M, 3, 5, 3, 'high_capsule', { count: 2 }),
  ],
  warps: [
    { x: 4, y: 9, to: 'isago', tx: 64, ty: 80, entry: 'from_buried' },
    { x: 5, y: 9, to: 'isago', tx: 64, ty: 80, entry: 'from_buried' },
  ],
  entries: { from_isago: { x: 4, y: 7, facing: 'up' } },
  onEnter: async (s) => {
    if (s.flag(IS.buriedVisited)) return;
    s.set(IS.buriedVisited);
    await s.say('すなの においが する。\nだれかの にもつ おきば らしい。');
  },
};

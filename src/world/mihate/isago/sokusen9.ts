/**
 * すなぞこみち（`sokusen9`。40×48。docs/v2/WORLD.md §4.9）。イサゴの うみの 南から、すなの 谷を くだって 東へ。
 *  - 北の はし: イサゴの うみ（entry from_sokusen9）／ 東の はし（南より）: ソコゾラの もん（`sokozora_gate` の entry from_sokusen9）
 *  - 谷の かべは すなの いわ。とちゅうの やわらかい すなは のりくら、ひびの いわは いわわりづち（証 4）
 */
import type { MapDef } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';

const W = 40;
const H = 48;
const M = 'sokusen9';
export const S9_NORTH = { x: 19, y: 0 };
export const S9_EAST = { x: 39, y: 40 };

function terrain(): string[] {
  const g = new Grid(W, H, 'X');
  // 谷の そこ（すな）。北の 入口 → 南西へ まがって → 南東の 出口
  g.rect(14, 0, 12, 12, 's');
  g.rect(8, 10, 14, 12, 's');
  g.rect(8, 20, 18, 10, 's');
  g.rect(14, 28, 16, 8, 's');
  g.rect(24, 34, 12, 8, 's');
  g.rect(34, 38, 6, 4, 's');
  // わきみち: 西の くぼみ（やわらかい すな。のりくら）・東の だな（ひびの いわ。いわわりづち）
  g.rect(2, 16, 6, 8, 's').rect(3, 17, 4, 5, 'd');
  g.rect(22, 15, 4, 1, 's').set(26, 15, 'k').rect(27, 12, 9, 6, 's');
  g.paint('g', (x, y) => g.get(x, y) === 's' && smooth(x, y, 4, 951) > 0.62);
  g.paint('"', (x, y) => g.get(x, y) === 's' && smooth(x, y, 4, 952) > 0.66 && noise(x, y, 953) > 0.25);
  // みち
  g.path([[19, 0], [19, 11], [14, 13], [13, 22], [16, 30], [26, 33], [30, 38], [39, 40]], 'g', 2);
  g.rect(18, 0, 3, 2, 'g');
  g.rect(W - 3, 40, 3, 2, 'g');
  return g.rows();
}

export const SOKUSEN9: MapDef = {
  id: M, name: 'すなぞこみち', theme: 'desert', area: 'desert', battleBg: 'desert', bgm: 'mh_route_b',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'wind_plains', volume: 0.8 }],
  rows: terrain(),
  objects: [
    sign(21, 3, 'すなぞこみち\nきた イサゴの うみ ・ ひがし ソコゾラ'),
    sign(37, 38, 'この さき ソコゾラの もん'),
    prop('cactus', 24, 6), prop('cactus', 10, 27), prop('cactus', 33, 36),
    prop('bone_rock', 16, 32, { w: 3, h: 2, text: 'しろい ほねの ような いわ。\nかぜで けずれた ものだ。' }),
    prop('caravan_tent', 21, 23, { w: 2 }), prop('camel_pack', 24, 24),
    { kind: 'npc', x: 22, y: 26, sprite: 'oldman', facing: 'down', move: 'look', script: async (s) => {
      await s.say('この たにを ぬけると ソコゾラ。\nそこの ない そらの くに じゃ。', 'たびの ろうじん');
      await s.say('ほしが ちかい ところ でな。\nよるは とくに きれい じゃよ。', 'たびの ろうじん');
    } },
    { kind: 'trainer', x: 16, y: 8, trainer: 'mh_is_r9_sayu', sprite: 'mh_nomad', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 9, y: 24, trainer: 'mh_is_r9_muro', sprite: 'mh_miner', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 31, y: 36, trainer: 'mh_is_r9_jin', sprite: 'mh_nomad', facing: 'left', sight: 3 },
    item(M, 1, 4, 19, 'high_capsule'),
    item(M, 2, 33, 14, 'drop_l', { hidden: true }),
    item(M, 3, 27, 30, 'repel_m', { hidden: true }),
    item(M, 4, 9, 11, 'good_capsule', { count: 2 }),
    item(M, 5, 26, 40, 'pp_drop', { hidden: true }),
  ],
  warps: [
    { x: S9_NORTH.x, y: 0, to: 'isago', tx: 29, ty: 94, entry: 'from_sokusen9' },
    { x: S9_NORTH.x + 1, y: 0, to: 'isago', tx: 30, ty: 94, entry: 'from_sokusen9' },
    { x: S9_EAST.x, y: S9_EAST.y, to: 'sokozora_gate', tx: 3, ty: 20, entry: 'from_sokusen9' },
    { x: S9_EAST.x, y: S9_EAST.y + 1, to: 'sokozora_gate', tx: 3, ty: 20, entry: 'from_sokusen9' },
  ],
  entries: {
    from_isago: { x: S9_NORTH.x, y: 1, facing: 'down' },
    from_sokozora_gate: { x: S9_EAST.x - 1, y: S9_EAST.y, facing: 'left' },
    from_sokozora: { x: S9_EAST.x - 1, y: S9_EAST.y, facing: 'left' },
  },
  encounters: {
    grass: [
      { species: 'sunaoyogi', min: 29, max: 33, weight: 25 },
      { species: 'kobuko', min: 29, max: 33, weight: 20, time: ['evening', 'night'] },
      { species: 'mihariko', min: 29, max: 32, weight: 20, time: ['morning', 'day'] },
      { species: 'yoimachi', min: 30, max: 33, weight: 15 },
      { species: 'kiraseki', min: 29, max: 32, weight: 15 },
      { species: sp('kazebukuro_mihate', 'kazebukuro'), min: 30, max: 33, weight: 10, weather: ['sand'] },
      { species: 'okibi', min: 31, max: 33, weight: 5, time: ['night'] },
    ],
  },
};

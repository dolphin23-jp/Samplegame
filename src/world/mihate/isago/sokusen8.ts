/**
 * かれのみち（`sokusen8`。48×40。docs/v2/WORLD.md §4.9）。ヨツツジの 西の もんから イサゴの うみへ。
 * 東は かれくさの たかはら、西へ いくほど すなが ふえて いく。みちは 1 本、まわりに 小さな わきみち。
 *  - 東の はし: ヨツツジ（entry from_sokusen8）／ 西の はし: イサゴの うみ（entry from_sokusen8）
 *  - すなわたりの ひと（ながれずなと しんきろうの はなし）
 *  - 道具の いる かくし: よじのぼりづな（がけの 上の だな）
 */
import type { MapDef } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import { routeTalk } from './events';
import { IS } from './flags';

const W = 48;
const H = 40;
const M = 'sokusen8';

function terrain(): string[] {
  const g = new Grid(W, H, '.');
  // 西へ いくほど すな
  g.paint('s', (x, y) => x + smooth(x, y, 5, 801) * 14 < 22);
  g.paint('g', (x, y) => x + smooth(x, y, 5, 802) * 14 >= 20 && x + smooth(x, y, 5, 802) * 14 < 30);
  g.paint(',', (x, y) => x > 28 && smooth(x, y, 4, 803) > 0.55);
  g.paint('"', (x, y) => smooth(x, y, 4, 804) > 0.66 && noise(x, y, 805) > 0.2, '.,gs');
  // まわりの がけと 木
  g.paint('X', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 1 || (d < 3 && smooth(x, y, 3, 806) > 0.55 && x < 30);
  });
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return x >= 30 && (d < 2 || (d < 3 && noise(x, y, 807) > 0.5));
  });
  g.paint('o', (x, y) => noise(x, y, 808) > 0.985, '.,gs');
  // みち（東 → 西）
  g.rect(W - 3, 20, 3, 2, '=');
  g.path([[46, 20], [36, 20], [30, 14], [20, 14], [12, 22], [2, 20]], '=', 2);
  g.rect(0, 20, 3, 2, '=');
  // わきみち（北の いきどまり・南の くぼち）
  g.path([[30, 14], [32, 6], [38, 5]], '=', 1);
  g.rect(36, 3, 6, 4, ',');
  g.path([[20, 15], [18, 26], [24, 32]], 'g', 1);
  g.rect(22, 30, 8, 5, 's');
  // よじのぼりの だな（南西）
  g.rect(4, 28, 8, 8, 'X').rect(6, 29, 4, 3, 's');
  g.set(8, 32, 'Z').set(8, 33, 'Z').set(8, 34, 's').set(8, 35, 's');
  g.rect(7, 35, 3, 2, 's');
  return g.rows();
}

export const SOKUSEN8: MapDef = {
  id: M, name: 'かれのみち', theme: 'desert', area: 'desert', battleBg: 'desert', bgm: 'mh_route_b',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains' }],
  rows: terrain(),
  objects: [
    sign(44, 18, 'かれのみち\nひがし ヨツツジ ・ にし イサゴの うみ'),
    sign(4, 18, 'この さき イサゴの うみ\nながれずなに ちゅうい'),
    { kind: 'npc', id: 'r8_nomad', x: 26, y: 12, sprite: 'hiker', facing: 'down', move: 'look', script: async (s) => {
      if (s.flag(IS.routeTalk)) {
        await s.say('ひるは かげ、 よるは すじ。\nわすれるなよ。', 'すなわたり');
        return;
      }
      await routeTalk(s);
    } },
    prop('caravan_tent', 24, 9, { w: 2 }), prop('camel_pack', 27, 10), prop('cactus', 10, 12), prop('cactus', 16, 26),
    prop('big_rock', 34, 26, { w: 3, h: 2 }), prop('lone_tree', 40, 30),
    { kind: 'trainer', x: 38, y: 17, trainer: 'mh_is_r8_ganji', sprite: 'hiker', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 22, y: 17, trainer: 'mh_is_r8_roku', sprite: 'mh_merchant', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 12, y: 18, trainer: 'mh_is_r8_hama', sprite: 'mh_nomad', facing: 'right', sight: 3 },
    item(M, 1, 40, 4, 'good_capsule', { count: 2 }),
    item(M, 2, 26, 33, 'drop_m'),
    item(M, 3, 45, 6, 'repel_m', { hidden: true }),
    item(M, 4, 28, 31, 'pp_drop', { hidden: true }),
    item(M, 5, 3, 24, 'cure_all', { hidden: true }),
    item(M, 6, 8, 29, 'revive', { hidden: true }),
  ],
  warps: [
    { x: W - 1, y: 20, to: 'yotsutsuji', tx: 1, ty: 29, entry: 'from_sokusen8' },
    { x: W - 1, y: 21, to: 'yotsutsuji', tx: 1, ty: 30, entry: 'from_sokusen8' },
    { x: 0, y: 20, to: 'isago', tx: 94, ty: 40, entry: 'from_sokusen8' },
    { x: 0, y: 21, to: 'isago', tx: 94, ty: 41, entry: 'from_sokusen8' },
  ],
  entries: {
    from_yotsutsuji: { x: W - 2, y: 20, facing: 'left' },
    from_isago: { x: 1, y: 20, facing: 'right' },
  },
  encounters: {
    grass: [
      { species: 'mihariko', min: 27, max: 31, weight: 25, time: ['morning', 'day'] },
      { species: 'sunaoyogi', min: 27, max: 31, weight: 25 },
      { species: 'kobuko', min: 28, max: 31, weight: 20, time: ['evening', 'night'] },
      { species: 'kosodoro', min: 27, max: 30, weight: 10, time: ['night'] },
      { species: 'hashiriko', min: 28, max: 31, weight: 15 },
      { species: sp('kazebukuro_mihate', 'kazebukuro'), min: 29, max: 33, weight: 15, weather: ['sand', 'sun'] },
      { species: 'kamakuran_mihate', min: 30, max: 33, weight: 5, time: ['day'], weather: ['sun'] },
    ],
  },
};

/**
 * てんの いただき（`amanofuchi_peak`。32×48。docs/v2/WORLD.md §4.14）。
 * あまのふちの 頂上の 上の だんから 北へ のぼる 尾根みち。いちばん 上の はしから 北の 雲の うみを みると、
 * カスレを とめた あとは 霧の むこうに 天測の塔の 影（tensoku_far）が 見える（物語 4。STORY.md §3.9 トウゲ）。
 *  - しるべいし 3（尾根の とちゅう）・ふるい 地図（伝承 24。いちばん 上の いわの すきま）
 *  - 2 つの がけ（X）を すきまの 道で のぼる。段差で 下へ ちかみち。いちばん 上の とびだし台から 南へ とぶと 下の だんへ もどれる
 */
import type { GlideDef, MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { fogUntilKasure, oldMapScript, peakViewScript, shirubeScript } from './events';
import { AM } from './flags';
import { HIGHLAND_GROUND, HIGHLAND_LOOK, highlandScenery } from './look';

const W = 32;
const H = 48;
const M = 'amanofuchi_peak';
export const PEAK_ENTRY = { x: 15, y: H - 2 };
/** いちばん 上の ながめの 場所（北を むいて 立つ） */
export const PEAK_TOP = { x: 12, y: 9, w: 9 };
export const PEAK_STONE = { x: 10, y: 25 };
export const PEAK_PAD = { x: 21, y: 12 };

export const PEAK_GLIDES: GlideDef[] = [{ x: PEAK_PAD.x, y: PEAK_PAD.y, facing: 'down', tx: PEAK_PAD.x, ty: 22 }];

function terrain(): string[] {
  const g = new Grid(W, H, 'C');
  g.ellipse(16, 30, 12, 19, '.');
  g.ellipse(16, 13, 8, 5, '.');
  g.rect(14, 40, 4, H - 40, '.');
  g.paint('C', (x, y) => g.get(x, y) === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g.get(x + dx, y + dy) === 'C') && noise(x, y, 1601) > 0.5);
  g.paint('"', (x, y) => smooth(x, y, 3, 1602) > 0.66, '.');
  g.paint('o', (x, y) => noise(x, y, 1603) > 0.95, '.');
  // がけ 2 だん（すきまの 道と、下へ 段差）
  g.rect(3, 33, 26, 1, 'X', '."o').set(9, 33, '=').set(20, 33, 'v');
  g.rect(3, 19, 26, 1, 'X', '."o').set(22, 19, '=').set(12, 19, 'v');
  // 道
  g.rect(15, H - 2, 2, 2, '=');
  g.path([[15, H - 1], [15, 40], [9, 36], [9, 30], [16, 26], [22, 22], [22, 16], [16, 12], [16, PEAK_TOP.y]], '=', 1);
  g.path([[9, 30], [PEAK_STONE.x, PEAK_STONE.y + 1]], '=', 1);
  // いちばん 上は ひらけた いわば
  g.rect(PEAK_TOP.x, PEAK_TOP.y, PEAK_TOP.w, 3, '.', '"o');
  g.set(PEAK_PAD.x, PEAK_PAD.y, 'G').set(PEAK_PAD.x, 22, '.');
  // 北の はしは 雲（その むこうに 塔の 影）
  g.rect(0, 0, W, PEAK_TOP.y, 'C');
  return g.rows();
}

function objects(): MapObj[] {
  return [
    sign(17, H - 3, 'てんの いただき\nあまのふちで いちばん たかい ところ'),
    prop('shirube_stone', PEAK_STONE.x, PEAK_STONE.y, { script: shirubeScript(3) }),
    // ながめ（北を むいて 立つ）。カスレの あとは 霧の むこうに 塔の 影
    { kind: 'trigger', x: PEAK_TOP.x, y: PEAK_TOP.y, w: PEAK_TOP.w, h: 1, hideIf: AM.peakView, script: peakViewScript },
    { kind: 'decor', x: 16, y: 8, sprite: 'tensoku_far', solid: false, showIf: AM.kasureBeaten },
    sign(PEAK_TOP.x - 1, PEAK_TOP.y + 1, 'いただきの はし\nきたの くもの うみを みわたせる。', { style: 'post' }),
    prop('big_rock', 19, 10, { script: oldMapScript }),
    prop('windsock', 13, 11),
    sign(PEAK_PAD.x + 1, PEAK_PAD.y + 1, 'とびだしだい\nみなみの だんへ もどれる。', { style: 'post' }),
    prop('cairn', 8, 37), prop('cairn', 24, 27),
    { kind: 'trainer', x: 12, y: 37, trainer: 'mh_am_t_takane', sprite: 'hiker', facing: 'right', sight: 2 },
    { kind: 'trainer', x: 24, y: 15, trainer: 'mh_am_t_amane', sprite: 'ace_f', facing: 'left', sight: 2 },
    item(M, 1, 26, 29, 'drop_l', { count: 2 }),
    item(M, 2, 6, 24, 'high_capsule', { count: 3 }),
    item(M, 3, 11, 11, 'dusk_stone', { hidden: true, when: { time: ['night'] } }),
    item(M, 4, 22, 40, 'revive', { hidden: true }),
  ];
}

const OBJS = objects();
const ROWS = (() => {
  const g = terrain().map((r) => [...r]);
  for (const o of OBJS) if (o.kind !== 'trigger' && !(o.kind === 'item' && o.hidden) && !(o.kind === 'decor' && !o.solid) && 'o"'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  return g.map((r) => r.join(''));
})();
export const AMANOFUCHI_PEAK: MapDef = {
  id: M, name: 'てんの いただき', theme: 'highland', area: 'highland', battleBg: 'mountain',
  bgm: 'mh_highland',
  ambience: { id: 'wind_plains', volume: 0.7 },
  rows: ROWS,
  objects: OBJS,
  groundTex: HIGHLAND_GROUND,
  look: HIGHLAND_LOOK,
  scenery: highlandScenery(ROWS, 2721),
  glides: PEAK_GLIDES,
  onEnter: fogUntilKasure,
  warps: [
    { x: 15, y: H - 1, to: 'amanofuchi', tx: 66, ty: 1, entry: 'from_peak' },
    { x: 16, y: H - 1, to: 'amanofuchi', tx: 67, ty: 1, entry: 'from_peak' },
  ],
  entries: { from_amanofuchi: { x: PEAK_ENTRY.x, y: PEAK_ENTRY.y, facing: 'up' } },
  encounters: {
    grass: [
      { species: 'mineoroshi', min: 59, max: 62, weight: 10, time: ['morning', 'evening'] },
      { species: 'mineoroshi', min: 58, max: 60, weight: 20 },
      { species: 'hakuunseki', min: 59, max: 62, weight: 20 },
      { species: 'kanabou_mihate', min: 59, max: 62, weight: 10, time: ['morning'] },
      { species: 'sorautai', min: 58, max: 61, weight: 20, time: ['morning', 'day'] },
      { species: 'sorautai', min: 60, max: 62, weight: 5, time: ['day'] },
      { species: 'kiraboshi', min: 60, max: 62, weight: 15, time: ['night'] },
    ],
  },
};

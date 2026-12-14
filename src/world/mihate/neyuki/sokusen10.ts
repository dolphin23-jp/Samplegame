/**
 * しらかばみち（`sokusen10`。40×56。docs/v2/WORLD.md §4.10）。ヨツツジの ひがしの もんから ネユキの もりへ。
 *  - 西（y=27・28）が ヨツツジ、東（y=12・13）が ネユキの もり。しらかばの 林の あいだを のぼる 雪の みち。
 *  - 南の こおった いけ: はじめての すべる 床（いわで とまる。むこうの 道具へ）。
 *  - 南東の おか: しらかばの みはらし（めじるし）。とびだし台（かざうけの ほ・証 6）で 下の たなへ。
 *  - ふかい ゆき（のりくら）・ひびの いわ（いわわりづち・証 4）の おくに かくし。
 */
import type { MapDef, MapObj } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { LM } from './flags';
import { auroraGone } from './events';
import { clearUnder } from './clear';
import { SNOW_GROUND } from './look';

const W = 40;
const H = 56;
const M = 'sokusen10';

/** こおった いけ（北の 岸 y=37 から） */
export const S10_POND = { x: 4, y: 38, w: 12, h: 8 } as const;

function terrain(): string[] {
  const g = new Grid(W, H, 'n');
  g.paint('P', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && noise(x, y, 901) > 0.4) || smooth(x, y, 5, 902) > 0.66;
  });
  g.paint('"', (x, y) => smooth(x, y, 4, 903) > 0.62, 'n');
  g.paint('o', (x, y) => noise(x, y, 904) > 0.985, 'n');
  // 道（西 → 北 → 東）
  g.rect(0, 27, 3, 2, '=');
  g.path([[0, 27], [10, 27], [12, 22], [12, 15], [20, 12], [38, 12]], '=', 2);
  g.rect(W - 2, 12, 2, 2, '=');
  // 道の まわりは ひらけた 雪
  g.paint('n', (x, y) => g.get(x, y) === 'P' && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => g.get(x + dx, y + dy) === '='));
  // 南の こおった いけ（北の 岸から。むこう岸の たなに 道具）
  g.rect(S10_POND.x - 1, S10_POND.y - 2, S10_POND.w + 2, S10_POND.h + 3, 'P');
  g.rect(S10_POND.x, S10_POND.y - 1, S10_POND.w, 1, 'n');
  g.rect(S10_POND.x, S10_POND.y, S10_POND.w, S10_POND.h, 'i');
  for (const [x, y] of [[7, 40], [12, 39], [9, 44], [14, 43], [5, 42]]) g.set(x, y, 'o');
  g.rect(S10_POND.x + 4, S10_POND.y + S10_POND.h, 3, 2, 'n');
  g.path([[10, 28], [10, 36]], '=', 1);
  // 南東の おか（しらかばの みはらし）と とびだし台 → 下の たな
  g.rect(22, 30, 14, 10, 'n', 'P"o');
  g.path([[14, 27], [24, 30]], '=', 1);
  g.rect(22, 40, 14, 2, 'X').rect(28, 40, 2, 1, 'n').set(28, 41, 'G');
  g.rect(24, 42, 10, 8, 'P').rect(25, 44, 6, 4, 'n').rect(26, 48, 3, 1, 'n').set(27, 49, 'v');
  g.rect(24, 50, 10, 3, 'n', 'P"o');
  g.path([[27, 50], [20, 50], [16, 46], [16, 36]], '=', 1);
  // ふかい ゆき（のりくら）
  g.rect(28, 18, 6, 6, 'N').rect(27, 17, 8, 1, 'n');
  // ひびの いわの おく（いわわりづち）
  g.rect(33, 3, 5, 6, 'P').rect(34, 4, 3, 3, 'n').set(35, 7, 'k').set(35, 8, 'n').set(35, 9, 'n').set(35, 10, 'n');
  return g.rows();
}

function objects(): MapObj[] {
  return [
    sign(4, 25, 'しらかばみち\nひがし ネユキの もり ・ にし ヨツツジ'),
    sign(35, 10, 'この さき ネユキの もり\nうすい こおりに ちゅうい'),
    sign(29, 31, 'しらかばの おか。\nしろい みきの むこうに ネユキの もりが ひろがる。', { style: 'none', landmark: LM.shirakabaOka }),
    sign(S10_POND.x + 1, S10_POND.y - 1, 'こおった いけ\nすべりだすと いわか きしまで とまらない！', { style: 'post' }),
    prop('stone_tablet', 30, 32, { text: 'しらかばの おか。\nとびだしだいから したの たなへ とべる。' }),
    prop('bench', 25, 31, { solid: false }),
    prop('sled', 12, 30, { solid: false }), prop('firewood', 7, 24), prop('snowman', 17, 24, { text: 'だれかが つくった ゆきだるま。\nめが どんぐり。' }),
    // しらかば
    ...([[6, 22], [8, 31], [15, 19], [16, 24], [17, 10], [22, 15], [24, 9], [27, 15], [31, 9], [26, 33], [33, 34], [23, 37], [34, 37]] as [number, number][])
      .map(([x, y]) => prop('birch', x, y)),
    // トレーナー（道から すこし はずれた 所）
    { kind: 'trainer', x: 7, y: 30, trainer: 'mh_ne_t_yukio', sprite: 'skier', facing: 'up', sight: 2 },
    { kind: 'trainer', x: 14, y: 17, trainer: 'mh_ne_t_dake', sprite: 'hiker', facing: 'left', sight: 1 },
    { kind: 'trainer', x: 28, y: 35, trainer: 'mh_ne_t_shirane', sprite: 'ace_f', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 26, y: 10, trainer: 'mh_ne_t_kona', sprite: 'boy', facing: 'down', sight: 1 },
    { kind: 'npc', x: 3, y: 29, sprite: 'worker', facing: 'right', move: 'look', script: async (s) => {
      await s.say('ふう、 やっと みちの ゆきかきが\nおわった！', 'ゆきかき');
      await s.say('この さきの もりは こおりだらけ。\nすべって ころぶなよ！', 'ゆきかき');
    } },
    // 道具
    item(M, 1, S10_POND.x + 5, S10_POND.y + S10_POND.h + 1, 'drop_m', { count: 2 }),
    item(M, 2, 30, 20, 'cure_all', { hidden: true }),
    item(M, 3, 35, 5, 'pp_spring', { hidden: true }),
    item(M, 4, 27, 45, 'high_capsule', { count: 2 }),
    item(M, 5, 3, 50, 'repel_m'),
    item(M, 6, 37, 26, 'good_capsule', { hidden: true }),
  ];
}

const DAY = ['morning', 'day'] as const;
const OBJS = objects();
export const SOKUSEN10: MapDef = {
  id: M, name: 'しらかばみち', theme: 'snow', area: 'snowforest', battleBg: 'snow',
  bgm: 'mh_route_b',
  ambience: [{ id: 'wind_plains', weather: ['blizzard'] }, { id: 'wind_plains', volume: 0.4 }],
  rows: clearUnder(terrain(), OBJS),
  groundTex: SNOW_GROUND,
  objects: OBJS,
  onEnter: auroraGone,
  warps: [
    { x: 0, y: 27, to: 'yotsutsuji', tx: 58, ty: 29, entry: 'from_sokusen10' },
    { x: 0, y: 28, to: 'yotsutsuji', tx: 58, ty: 30, entry: 'from_sokusen10' },
    { x: W - 1, y: 12, to: 'neyuki', tx: 1, ty: 44, entry: 'from_sokusen10' },
    { x: W - 1, y: 13, to: 'neyuki', tx: 1, ty: 45, entry: 'from_sokusen10' },
  ],
  entries: {
    from_yotsutsuji: { x: 1, y: 27, facing: 'right' },
    from_neyuki: { x: W - 2, y: 12, facing: 'left' },
  },
  glides: [{ x: 28, y: 41, facing: 'down', tx: 28, ty: 45 }],
  encounters: {
    grass: [
      { species: 'yukimame', min: 24, max: 28, weight: 25, time: [...DAY] },
      { species: 'soriko', min: 24, max: 28, weight: 25 },
      { species: 'kororin_mihate', min: 24, max: 27, weight: 20 },
      { species: 'fukumochi', min: 25, max: 28, weight: 12 },
      { species: 'shimozaru', min: 26, max: 29, weight: 10 },
      { species: 'bonbori_mihate', min: 26, max: 29, weight: 12, time: ['evening', 'night'] },
      { species: 'zazenbo', min: 25, max: 28, weight: 8, time: ['morning', 'evening'] },
      { species: 'mizoreko', min: 27, max: 30, weight: 5, weather: ['snow', 'blizzard'] },
    ],
  },
};

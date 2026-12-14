/**
 * きたのねみち（`sokusen11`。40×64 の 南の ぶん。docs/v2/WORLD.md §4.10）。ネユキの もりの 北から ノロシの まちへ むかう 山道。
 *  - 南（x=19・20）が ネユキの もり。まんなかの がけ（y=30・31）は つた（よじのぼり・証 4）で のぼる。かえりは 東の だんさ。
 *  - 北の はし: きたの とうげの もんと みはり。証 6 と よじのぼりが ないと ここまで 来られない（がけと もりの 北の もん）。
 *    院長の ゆるし（mh_act2_report。chuuban/act2end.ts）までは みはりが とめる。ゆるしの あとは もんが ひらき、
 *    北の はし（x=19・20, y=0）から ノロシ（noroshi の from_sokusen11）へ。
 */
import type { MapDef, MapObj, Script } from '../../types';
import { item, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { auroraGone, northGuardScript } from './events';
import { clearUnder } from './clear';
import { SNOW_GROUND } from './look';

const W = 40;
const H = 64;
const M = 'sokusen11';
/** 院長の 北の ゆるし（chuuban/act2end.ts。MH_FLAGS.act2Report） */
const ACT2_REPORT = 'mh_act2_report';

/** みはりの 前（院長の ゆるしまで ここより 北へは 行けない） */
export const S11_GUARD_LINE = 6;

function terrain(): string[] {
  const g = new Grid(W, H, 'n');
  g.paint('P', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 2 || (d < 3 && noise(x, y, 1101) > 0.4) || smooth(x, y, 5, 1102) > 0.64;
  });
  g.paint('"', (x, y) => smooth(x, y, 4, 1103) > 0.6, 'n');
  g.paint('o', (x, y) => noise(x, y, 1104) > 0.985, 'n');
  // 北へ のびる 道
  g.path([[19, 63], [19, 48], [14, 40], [19, 33], [19, 3]], '=', 2);
  g.paint('n', (x, y) => g.get(x, y) === 'P' && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => g.get(x + dx, y + dy) === '='));
  // まんなかの がけ（つたで のぼる・東の だんさで おりる）
  g.rect(2, 30, W - 4, 2, 'X');
  g.set(19, 30, 'Z').set(19, 31, 'Z');
  g.set(24, 30, 'n').set(24, 31, 'v');
  g.rect(18, 32, 3, 2, '=').rect(18, 28, 3, 2, '=').rect(23, 28, 3, 2, 'n').rect(23, 32, 3, 2, 'n');
  // 北の とうげの もん（院長の ゆるしで ひらく。その 先は ノロシ）
  g.rect(2, 0, W - 4, 4, 'P').rect(17, 0, 6, 4, 'X').rect(19, 0, 2, 4, '=');
  g.rect(15, 4, 10, 4, 'n').rect(19, 4, 2, 4, '=');
  // 西の いわば（よけ道と かくし）
  g.rect(4, 50, 7, 5, 'n', 'P"o').set(6, 52, 'o');
  return g.rows();
}

/** みはりに 話しかけたのと おなじ。北へ 行こうと すると おしもどす */
const guardLine: Script = async (s) => {
  s.face('player', 'up');
  await northGuardScript(s);
  await s.move('player', 'd');
};

function objects(): MapObj[] {
  return [
    sign(22, 58, 'きたのねみち\nきた きたの とうげ ・ みなみ ネユキの もり'),
    sign(22, 34, 'この さき つたの がけ。\nよじのぼりで のぼれる。'),
    sign(16, 9, 'きたの とうげ\nこの さき ノロシ'),
    // 北の もん と みはり
    prop('gate_fence', 19, 4, { text: 'とうげの もん。\nかたく とざされて いる。', hideIf: ACT2_REPORT }),
    prop('gate_fence', 20, 4, { text: 'とうげの もん。\nかたく とざされて いる。', hideIf: ACT2_REPORT }),
    { kind: 'npc', id: 'north_guard', x: 21, y: 5, sprite: 'worker', facing: 'down', move: 'still', script: northGuardScript },
    { kind: 'trigger', x: 15, y: S11_GUARD_LINE, w: 10, h: 1, hideIf: ACT2_REPORT, script: guardLine },
    prop('snow_lantern', 18, 5), prop('firewood', 23, 6), prop('sled', 16, 7, { solid: false }),
    // しらかばと まつ
    ...([[15, 55], [24, 52], [11, 44], [25, 41], [16, 24], [24, 20], [13, 14], [26, 12]] as [number, number][])
      .map(([x, y]) => prop('birch', x, y)),
    // トレーナー
    { kind: 'trainer', x: 22, y: 40, trainer: 'mh_ne_t_hokuto', sprite: 'ace_m', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 16, y: 18, trainer: 'mh_ne_t_nadare', sprite: 'hiker', facing: 'right', sight: 2 },
    { kind: 'npc', x: 22, y: 61, sprite: 'oldman', facing: 'left', move: 'look', script: async (s) => {
      await s.say('この みちは きたの とうげへ\nつづいて おる。', 'やまの じいさん');
      await s.say('がけの つたは よじのぼりが\nないと のぼれんぞ。', 'やまの じいさん');
    } },
    // 道具
    item(M, 1, 7, 51, 'drop_all'),
    item(M, 2, 6, 53, 'high_capsule', { hidden: true }),
    item(M, 3, 24, 28, 'pp_drop'),
    item(M, 4, 30, 22, 'revive', { hidden: true }),
    item(M, 5, 10, 12, 'cure_all'),
  ];
}

const OBJS = objects();
export const SOKUSEN11: MapDef = {
  id: M, name: 'きたのねみち', theme: 'snow', area: 'snowforest', battleBg: 'snow',
  // TODO(bgm): mh_route_c（第3幕の 山道の 曲が できたら さしかえ）
  bgm: 'mh_route_b',
  ambience: [{ id: 'wind_plains', weather: ['blizzard'] }, { id: 'wind_plains', volume: 0.6 }],
  rows: clearUnder(terrain(), OBJS),
  groundTex: SNOW_GROUND,
  objects: OBJS,
  onEnter: auroraGone,
  warps: [
    { x: 19, y: H - 1, to: 'neyuki', tx: 60, ty: 1, entry: 'from_sokusen11' },
    { x: 20, y: H - 1, to: 'neyuki', tx: 61, ty: 1, entry: 'from_sokusen11' },
    // 北の とうげの もんの 先（ノロシ。院長の ゆるしの あと）
    { x: 19, y: 0, to: 'noroshi', tx: 42, ty: 50, entry: 'from_sokusen11' },
    { x: 20, y: 0, to: 'noroshi', tx: 43, ty: 50, entry: 'from_sokusen11' },
  ],
  entries: {
    from_neyuki: { x: 19, y: H - 2, facing: 'up' },
    from_noroshi: { x: 19, y: 1, facing: 'down' },
  },
  encounters: {
    grass: [
      { species: 'fubukimashira', min: 51, max: 55, weight: 22 },
      { species: 'mizoreko', min: 52, max: 56, weight: 20 },
      { species: 'ginyoku', min: 51, max: 54, weight: 18 },
      { species: 'yukiwatari', min: 51, max: 55, weight: 15, time: ['morning', 'day'] },
      { species: 'bonbori_mihate', min: 52, max: 56, weight: 15, time: ['evening', 'night'] },
      { species: 'gokousou', min: 53, max: 57, weight: 10, weather: ['snow', 'blizzard'] },
    ],
  },
};
